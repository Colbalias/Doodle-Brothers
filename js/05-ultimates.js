// ---------------- ULTIMATES ----------------
// slashes/kicks = the poses flashed during the flurry; finalWind/finalStrike = the last big hit;
// final = its damage + knockback; cutscene = play the sliced-in-half walk-away scene.
CHARACTERS.COLBY.ult = { name: 'GOD OF COMBAT', reaperGod: true };   // (bare-handed - a shot-for-shot remake of Combat Gods: see RG)
// Colby's SECOND ultimate (DOWN + ult): GOD SPEED: LIGHTNING BLADE - see updateGodChidoriUlt
CHARACTERS.COLBY.altUlt = {
  name: 'GOD SPEED: LIGHTNING BLADE',
  godChidori: true,
  finalWind: GC_POSE.dash, finalStrike: GC_POSE.dash,     // (his pose on the first frame, before the sequence takes over)
  final: { dmg: 14, base: 560, growth: 6.6, angle: 32 },
};
// Lance: a full-power Kamehameha fired from wherever he is, straight ahead, across the whole stage
const KAME_KO_AT = 130;
CHARACTERS.LANCE.ult = {
  name: 'FINAL KAMEHAMEHA',
  beamUlt: true,             // no grab/flurry - see stepUltBeam
  windTime: 0.6,             // charge-up (Kamehameha charge sound, can't be interrupted) - quick now. AIM it while it charges:
                             // up / left / right (and down in the air). A one-hit KO on anyone already at KAME_KO_AT% or more;
                             // below that it's just a big hit
  beamTime: 1.0,             // how long the beam lasts
  chargeSfx: 'kame',
};
// Lance's SECOND ultimate (hold DOWN as you press ULT): IT'S MY TURN - see updateRushUlt
CHARACTERS.LANCE.altUlt = {
  name: "IT'S MY TURN",
  rush: true,
  finalWind: LANCE_MOVES.jab.wind, finalStrike: LANCE_MOVES.jab.strike,      // the mach-speed dash punch
  flurry: [LANCE_MOVES.jab.strike, LANCE_MOVES.kick1.strike, LANCE_MOVES.jab2.strike, LANCE_MOVES.kick2.strike, LANCE_MOVES.jab3.strike],
  flyKick: LANCE_MOVES.highKick.strike,
  final: { dmg: 14, base: 520, growth: 6.2, angle: 58, ultFinal: true },      // the giant ki ball
};
// Lance's THIRD ultimate (hold UP as you press ULT): FINAL EXPLOSION (Vegeta vs Majin Buu). He throws his head back
// and SCREAMS, his aura swelling white-gold - then everything he has goes off at once: a giant dome of light swallowing
// the WHOLE stage. Like Jigglypuff's Puff Up, where he does it from decides what it reaches:
//   ON THE STAGE (standing on the floor / a platform): it's a dome sitting on the floor - it fills everything above the
//     floor, edge to edge, but anyone hanging on a ledge or below the floor line is safe
//   UNDER THE STAGE (below the floor line): it's a full sphere - it swallows the ledges too (ledge invincibility won't
//     save them) - nowhere to run
// It can't be shielded (Z vanish at the right moment still slips it). Leaves him spent for a moment afterwards.
// HOLD IT: keep holding I and he keeps pouring everything in - up to 6 seconds, the blast getting stronger the longer he
// holds (let go any time after the first second to set it off). Hold it ALL the way and it goes off at full power...
// and takes him with it, like Vegeta (he loses that stock - no Super Saiyan God comeback for a sacrifice).
// THE MUSIC: sounds/battle/lance-final-explosion.mp3 (Vegeta's sacrifice, 1:36 - 1:55 - the mp3 itself is cut) plays from
// the moment he starts. Let go before the full 6 seconds = it goes off, the music stops, he lives. Hold it ALL the way =
// THE SACRIFICE: everything in reach is hit, then the whole match stops for the rest of the music - the light swallows the
// stage, he stands in a pillar of it, slowly burning away into rising sparks - and when it ends, he's gone (that stock).
// THE SPHERE: it grows round him while he holds it - from a small ball out to the stage's LEDGES at full charge - and the
// blast hits whatever's inside it when it goes off. On the stage it's a dome on the floor (the ledges / below are safe);
// from UNDER the stage it's a full sphere - that's how he gets the ledges too.
const FINAL_EXP = { charge: 1.0, maxHold: 6.0, powerMax: 1.7, grow: 0.45, hold: 0.5, spent: 0.7, R: 1500, songLen: 19.0, vol: 1.0, r0: 150,
                    tick: 1.2, tickEvery: 0.2, holdAt: 0.72,   // (the SPHERE itself: anyone inside is TRAPPED - hit again and again, tumbling near its edge, until he lets go)
                    hit: { dmg: 20, base: 560, growth: 6.4, ultFinal: true, xray: 'RIBS' } };
function playFxSong(f) {
  stopFxSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/lance-final-explosion.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(FINAL_EXP.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.fxSong = h;
  return h;
}
function stopFxSong(f) { if (f && f.fxSong) { try { f.fxSong.el.pause(); } catch (e) {} f.fxSong = null; } }
// the blast's hit on everyone in reach (on the stage: a dome on the floor - the ledges / below are safe; from under it: everything)
function finalExpHit(f, a, r, cx, cy) {
  const C = FINAL_EXP;
  for (const t of fighters) {
    if (t === f || allies(f, t) || a.hitSet.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0) continue;
    const onLedge = t.action && t.action.type === 'ledge';
    if (Math.hypot(t.x - cx, (t.y - 50) - cy) > r + 20) continue;
    if (isIntangible(t) && !onLedge && !(t.action && t.action.type === 'fxFrozen')) { t.dodgedFlash = 0.35; continue; }
    a.hitSet.add(t);
    const dx = t.x - cx, dy = (t.y - 50) - cy, dir = Math.sign(dx) || f.face;
    const ang = clamp(Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI, 25, 85);
    if (onLedge) t.action = null;
    t.shielding = false; t.invuln = 0;
    knock(t, { ...C.hit, angle: ang }, dir, (f.ultPower || 1) * (tfStats(f).power || 1) * (a.power || 1), t.x, t.y - 50);
    burst(t.x, t.y - 50, ['#ffffff', '#ffe066', '#ff9ad9'], 20, 0, Math.PI, 700, { grav: 0 });
  }
}
// a KO right now, where he stands (his own Final Explosion took him) - the same as being knocked out, minus the comeback
// THE KO LIST: whoever hit them last (in the last 6 seconds - a clone's hit counts for Colbalias) gets the KO; otherwise it's a self-KO
const KO_CREDIT = 6;
function creditKO(f) {
  if (f.minion) return;
  let k = f.lastHitBy; if (k && k.minion && k.owner) k = k.owner;
  const vi = fighters.indexOf(f);
  if (k && k !== f && fighters.includes(k) && (time - (f.lastHitAt ?? -99) <= KO_CREDIT || (f.lastGroundAt ?? -99) < (f.lastHitAt ?? -99))) {
    k.kills = (k.kills || 0) + 1; k.killsOn = k.killsOn || {}; k.killsOn[vi] = (k.killsOn[vi] || 0) + 1;
  } else f.sds = (f.sds || 0) + 1;
  f.lastHitBy = null;
}
function selfKO(f, wait = false) {                              // (wait: others are going with them - see fsKO)
  creditKO(f); f.lastHitBy = null; f.kos++; f.swapBonus = 0; f.cshot = 0; stopShotCharge(f);
  shake = Math.max(shake, 16); sfx.ko();
  koFlashes.push({ x: f.x, y: f.y - 50, t: 0.6, color: f.color });
  f.respawnTimer = 1.0;
  if (isFinite(f.stocks)) { f.stocks--; if (f.stocks <= 0) { f.out = true; f.respawnTimer = Infinity; if (!wait) checkMatchEnd(); } }
  endTransform(f, true); f.kaioken = false; endTotalConc(f); resetWeapons(f);
  f.action = null;
}
function finalExpReach(f, a) {                                     // how far the sphere reaches right now (by how long he's held it)
  const C = FINAL_EXP, cx = f.x, cy = f.y - 52;
  const rMax = Math.max(Math.hypot(stageL() - cx, STAGE.y - cy), Math.hypot(stageR() - cx, STAGE.y - cy)) + 40;   // (out to the farther ledge)
  a.rMax = rMax;                                                    // (the STAGE size: it never grows past this)
  return lerp(C.r0, rMax, clamp(a.t / C.maxHold, 0, 1));
}
function stepFinalExplosion(f, a, dt, inp) {
  const C = FINAL_EXP;
  f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) { f.vy = 0; f.vx = 0; } a.air = false;
  if (a.under === undefined) { a.under = !f.ground && f.y > STAGE.y + 4; playFxSong(f); }   // (decided the moment he starts: is he below the floor line?) + the music
  const cx = f.x, cy = f.y - 52;
  const holding = inp ? inp.ultHeld : false;
  if (!a.boom && (a.t < C.charge || (holding && a.t < C.maxHold))) {   // THE SCREAM: head back, chest out, his aura swelling white-gold - longer = more
    const k = Math.min(1, a.t / C.charge), hk = clamp((a.t - C.charge) / (C.maxHold - C.charge), 0, 1);   // (hk: how far into the long hold)
    a.r = finalExpReach(f, a); a.charging = true;
    // THE SPHERE IS THE ATTACK: solid light. Anyone inside is CAUGHT - it hits them again and again (chained, they can't
    // fall out or fight back) and holds them tumbling near its edge, until he lets go and it blasts them away
    a.touched = a.touched || new Map();
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.out || t.poofT > 0) continue;
      const onLedge = t.action && t.action.type === 'ledge';
      const dx = t.x - cx, dy = (t.y - 50) - cy, d = Math.hypot(dx, dy);
      if (d > a.r + 20) continue;
      if (isIntangible(t) && !onLedge) continue;                  // (a Z vanish still slips a hit - not the ledge)
      if (onLedge) t.action = null;
      t.shielding = false; t.ground = false;
      if (!t.action || t.action.type !== 'hitstun') t.action = { type: 'hitstun', t: 0, dur: 0.35 };
      else t.action.dur = Math.max(t.action.dur, t.action.t + 0.35);
      const ux = d > 1 ? dx / d : (Math.sign(dx) || f.face), uy = d > 1 ? dy / d : 0;
      const hold = Math.min(a.r * C.holdAt, Math.max(60, d));    // (they're held where they are - pushed out toward the edge, never out of it)
      const tx = cx + ux * hold, ty = Math.min(cy + uy * hold + 50, t.y < STAGE.y + 4 ? STAGE.y - 45 : Infinity);   // (off the floor: held up in it, never landing)
      t.vx = (tx - t.x) * 8 + (Math.random() - 0.5) * 120; t.vy = (ty - t.y) * 8 + (Math.random() - 0.5) * 120; t.y -= 1;
      if ((a.touched.get(t) ?? -9) > a.t - C.tickEvery) continue;
      a.touched.set(t, a.t);
      const dmg = C.tick * (f.ultPower || 1) * (tfStats(f).power || 1);
      t.damage += dmg; t.hitFlash = 0.08;
      if (t.minion && t.owner && t.owner.respawnTimer <= 0) t.owner.damage += dmg * cloneLink(t.owner, t);
      burst(t.x, t.y - 50, ['#ffffff', '#ffe066'], 6, 0, Math.PI, 380, { grav: 0 }); sfx.hit(0.4);
    }
    a.poseOverride = pose({ lean: -0.32 * k - 0.1 * hk + Math.sin(a.t * 70) * (0.02 + 0.05 * hk) * k, bob: -10 * k, armA: [0.45, -0.3], legA: [0.75, 0.55], legB: [-0.75, 0.55] });
    shake = Math.max(shake, 2 + 12 * k + 14 * hk);
    if (hk > 0) {                                                 // (the long hold: it's tearing him apart - white light cracking out of him)
      if (Math.random() < dt * 30 * hk) bolt(cx + (Math.random() - 0.5) * 40, cy + (Math.random() - 0.5) * 80, Math.random() * Math.PI * 2, 30 + 90 * hk, 0.06, '#ffffff');
      f.hitFlash = hk > 0.7 && Math.floor(a.t * 12) % 2 ? 0.05 : f.hitFlash;
      if (Math.random() < dt * 40 * hk) particles.push({ x: cx + (Math.random() - 0.5) * 900 * hk, y: STAGE.y - 2, vx: 0, vy: -300 - Math.random() * 500, life: 0.7, max: 0.7, size: 3 + Math.random() * 6, color: Math.random() < 0.5 ? '#806b5a' : '#fff3a8', type: 'bit', grav: 0 });
    }
    if (Math.random() < dt * (20 + 60 * k)) burst(cx + (Math.random() - 0.5) * 40, cy + (Math.random() - 0.5) * 60, ['#ffffff', '#fff3a8', '#ffe066'], 2, -Math.PI / 2, 1.4, 220 + 300 * k, { grav: -150 });
    if (Math.random() < dt * 14 * k) bolt(cx + (Math.random() - 0.5) * 60, cy + (Math.random() - 0.5) * 90, Math.random() * Math.PI * 2, 40 + 40 * k, 0.06, '#ffffff');
    if ((a.waveT = (a.waveT || 0) - dt) <= 0) { a.waveT = 0.25 - 0.15 * k; auraWaves.push({ x: cx, y: cy, t: 0, dur: 0.4, max: 70 + 80 * k, color: '#fff3a8' }); }
    if (Math.random() < dt * 20 * k) particles.push({ x: cx + (Math.random() - 0.5) * 500, y: (a.under ? cy : STAGE.y) - 2, vx: 0, vy: -200 - Math.random() * 300, life: 0.6, max: 0.6, size: 3 + Math.random() * 4, color: Math.random() < 0.5 ? '#806b5a' : '#ffe066', type: 'bit', grav: 0 });
    return true;
  }
  if (!a.boom) {                                                // EVERYTHING GOES OFF AT ONCE
    a.boom = true; a.hitSet = new Set(); a.boomAt = a.t; a.charging = false; a.rBoom = finalExpReach(f, a);
    a.power = 1 + (C.powerMax - 1) * clamp((a.t - C.charge) / (C.maxHold - C.charge), 0, 1);   // (the longer he held it, the harder it hits)
    a.sacrifice = a.t >= C.maxHold - 0.02;                         // (held ALL the way: it takes him too)
    if (!a.sacrifice) stopFxSong(f);                                 // (let go early: the music stops - the blast still lands)
    else {                                                          // THE SACRIFICE: everyone in reach is hit NOW, then the scene plays out
      finalExpHit(f, a, a.r, cx, cy);
      impactFrame = 0.25; impactAt = { x: cx, y: cy, ang: 0, all: true, focus: true, invert: true };
      shake = 40; camPunch = 1; sfx.huge(); sfx.beam(1); sfx.clash(true);
      for (const t of a.hitSet) { t.fxHeld = { vx: t.vx, vy: t.vy, act: t.action }; t.action = { type: 'fxFrozen', t: 0, by: f }; t.vx = t.vy = 0; }   // (their launch waits for the end)
      f.action = { type: 'fxSac', t: 0, songT: a.t, x: f.x, y: f.y, under: a.under, r: a.r, cam: { x: f.x, y: f.y - 120, z: 0.85, speed: 3 } };
      return true;
    }
    impactFrame = 0.2; impactAt = { x: cx, y: cy, ang: 0, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.2); shake = 34; camPunch = 1; sfx.huge(); sfx.beam(1); sfx.clash(true);
    painTexts.push({ x: cx, y: cy - 110, t: 1.2, max: 1.2, text: 'FINAL EXPLOSION!', big: true });
  }
  const t1 = a.t - a.boomAt;
  const r = Math.min(a.rBoom * (1 + 0.12 * easeOut(clamp(t1 / C.grow, 0, 1))), a.rMax || Infinity);   // (the sphere he built up - bursting a little wider, but never past the stage)
  a.r = r;
  a.poseOverride = pose({ lean: -0.38, bob: -12, armA: [1.0, 0.2], legA: [0.85, 0.5], legB: [-0.85, 0.5] });   // blown wide open
  if (t1 < C.grow + C.hold) {
    shake = Math.max(shake, 18);
    finalExpHit(f, a, r, cx, cy);
    if (Math.random() < dt * 60) {                               // rocks and rubble blown out of the dome
      const an = Math.random() * Math.PI * (a.under ? 2 : 1) + (a.under ? 0 : Math.PI), d = r * (0.6 + 0.4 * Math.random());
      particles.push({ x: cx + Math.cos(an) * d, y: cy + Math.sin(an) * d * (a.under ? 1 : 0.6), vx: Math.cos(an) * 700, vy: Math.sin(an) * 700 - 200, life: 0.7, max: 0.7, size: 4 + Math.random() * 6, color: Math.random() < 0.5 ? '#6b4a3a' : '#a0522d', type: 'bit', grav: 900 });
    }
    return true;
  }
  if (t1 < C.grow + C.hold + C.spent) {                         // spent: hunched over, breathing hard
    a.poseOverride = pose({ lean: 0.4, bob: -16, armA: [0.2, -0.3], legA: [0.7, 0.8], legB: [-0.7, 0.6] });
    return true;
  }
  f.action = { type: 'land', t: 0, dur: 0.05 };
  return true;
}
// THE SACRIFICE (held all the way): the rest of the music. The match is stopped; the light swallows the stage; he stands in
// a pillar of it, burning away into rising sparks. When it's over: he's gone, and everyone the blast caught goes flying.
function stepFxSac(f, a, dt) {
  f.vx = f.vy = 0; f.x = a.x; f.y = a.y;
  a.songT += dt / uiRealRate();
  const C = FINAL_EXP, T = a.songT, k = clamp((T - C.maxHold) / (C.songLen - C.maxHold), 0, 1);
  a.pose = pose({ lean: -0.38 + 0.1 * k, bob: -12 + 6 * k, armA: [1.0 - 0.6 * k, 0.2], legA: [0.85, 0.5], legB: [-0.85, 0.5] });   // arms flung wide, slowly sagging
  const zFit = clamp(H * 0.4 / Math.max(60, a.r || 300), 0.3, 0.85);   // (pulled back far enough to see the WHOLE sphere he's in)
  a.cam.x = a.x; a.cam.y = a.y - 52; a.cam.z = zFit; a.cam.speed = 1.5;   // (held steady - the sphere stays the same size on screen)
  shake = Math.max(shake, 10 * (1 - k));
  if (Math.random() < dt * (30 + 60 * k)) particles.push({ x: a.x + (Math.random() - 0.5) * 50, y: a.y - Math.random() * 110, vx: (Math.random() - 0.5) * 40, vy: -120 - Math.random() * 200, life: 1.2, max: 1.2, size: 2 + Math.random() * 3, color: Math.random() < 0.5 ? '#ffffff' : '#ffe066', type: 'bit', grav: 0 });   // (burning away)
  if (T >= C.songLen) {                                         // gone
    stopFxSong(f);
    for (const t of fighters) if (t.action && t.action.type === 'fxFrozen' && t.action.by === f) {
      const H0 = t.fxHeld || {}; t.action = H0.act && H0.act.type === 'hitstun' ? { ...H0.act, t: 0 } : { type: 'hitstun', t: 0, dur: 0.6 }; t.vx = H0.vx || 0; t.vy = H0.vy || 0; t.ground = false; t.fxHeld = null;
    }
    f.action = null; selfKO(f);
  }
}
function drawFxSac(f) {
  const a = f.action, C = FINAL_EXP, T = a.songT, k = clamp((T - C.maxHold) / (C.songLen - C.maxHold), 0, 1);
  const P = toScreen(a.x, a.y - 52), Z = camZ(), now = performance.now() / 1000;
  sctx.save();
  // the light: blinding at first, then a golden glow over everything, slowly fading out at the end
  const glow = k < 0.08 ? 1 - k / 0.08 * 0.75 : k > 0.8 ? 0.25 * (1 - (k - 0.8) / 0.2) : 0.25;   // (light enough that the sphere still shows)
  sctx.fillStyle = `rgba(255,248,220,${glow})`; sctx.fillRect(-OX, -OY, SW, SH);
  // the pillar of light he stands in
  const pw = (90 + 30 * Math.sin(now * 6)) * Z * (1 - 0.6 * k);
  const g = sctx.createLinearGradient(P.x - pw, 0, P.x + pw, 0);
  g.addColorStop(0, 'rgba(255,224,102,0)'); g.addColorStop(0.5, `rgba(255,255,255,${0.85 * (1 - k * 0.7)})`); g.addColorStop(1, 'rgba(255,224,102,0)');
  sctx.fillStyle = g; sctx.fillRect(P.x - pw, -OY, pw * 2, SH);
  const halo = sctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, 260 * Z);
  halo.addColorStop(0, `rgba(255,255,255,${0.8 * (1 - k)})`); halo.addColorStop(1, 'rgba(255,224,102,0)');
  sctx.globalCompositeOperation = 'lighter'; sctx.fillStyle = halo; sctx.fillRect(-OX, -OY, SW, SH); sctx.globalCompositeOperation = 'source-over';
  const bar = 70; sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);
  sctx.restore();
}
const LANCE_FINAL_EXPLOSION = { startup: 0, active: 99, endlag: 0, armor: true, noClash: true, hitboxes: [], name: 'Final Explosion', finalExp: true,
  wind: pose({}), strike: pose({}), floatWhile: f => !f.ground, step(f, a, dt, inp) { return stepFinalExplosion(f, a, dt, inp); } };
// (drawing, in the world) the dome of light - sitting on the floor if he's on the stage, a full sphere from under it
function drawFinalExplosions() {
  for (const f of fighters) {
    const a = f.action, sac = a && a.type === 'fxSac';
    if (!a || (!sac && (a.type !== 'attack' || !a.move || !a.move.finalExp || (!a.boom && !a.charging)))) continue;
    const C = FINAL_EXP, t1 = a.t - (a.boomAt ?? C.charge), cx = sac ? a.x : f.x, cy = (sac ? a.y : f.y) - 52;
    const now = performance.now() / 1000;
    // (one solid sphere, start to finish - through the whole sacrifice too, only fading in the last moments of the song)
    const kS = sac ? clamp((a.songT - C.maxHold) / (C.songLen - C.maxHold), 0, 1) : 0;
    const fade = sac ? 0.85 * clamp((1 - kS) / 0.1, 0, 1) : a.boom ? clamp(1 - (t1 - C.grow - C.hold) / C.spent, 0, 1) * 0.85 : 0.8;
    const r = (a.r || 0) * (1 + 0.008 * Math.sin(now * 20));   // (full size = the stage's size, and it stays there)
    if (fade <= 0 || r < 2) continue;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`); g.addColorStop(0.55, `rgba(255,246,190,${0.85 * fade})`);
    g.addColorStop(0.85, `rgba(255,214,90,${0.7 * fade})`); g.addColorStop(1, `rgba(255,140,40,${0.4 * fade})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    // the shockwave ring skating round its edge (pinkish, like the reference)
    ctx.globalAlpha = 0.7 * fade; ctx.strokeStyle = '#ffb3e6'; ctx.lineWidth = 10; ctx.shadowColor = '#ff8ad0'; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.02, r * 0.28, -0.12, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
// LANCE: UP + I (transformed) = Final Explosion
CHARACTERS.LANCE.upUlt = { name: 'FINAL EXPLOSION', hunterMove: LANCE_FINAL_EXPLOSION };
// Transformation names (shown on the banner when you transform)
CHARACTERS.LANCE.transformName = 'SUPER SAIYAN';
CHARACTERS.LANCE.transformStats = { power: 1.1, speed: 1.18 };   // Super Saiyan: +10% power (not +20%), +18% speed (not +10%)
CHARACTERS.LANCE.throwKinds = { forward: 'masho', back: 'masho', up: 'godBind', down: 'beamCannon' };
// HAILIE'S UP THROW: straight up above her, to a steady height whatever their % - right into the middle kunai of her UP K (a combo)
CHARACTERS.HAILIE.throwStats = { ...(CHARACTERS.HAILIE.throwStats || {}), up: { dmg: 6, base: 560, growth: 1.2, angle: 90 } };   // (see LANCE'S GRABS)
// Colby: THE SCYTHE CLONE - transforming calls a second Colby, scythe in hand, to help him combo till the meter's gone. That's all
// it is: no buffs of his own (see COLBY'S TRANSFORMATION in 02-moves.js)
CHARACTERS.COLBY.transformName = 'SCYTHE CLONE';
// (PRIMARY LOTUS is no longer an ultimate - it's Colby's COMEBACK: the first time he's knocked out, once a match - see startLotusComeback)
CHARACTERS.COLBY.transformStats = { power: 1, speed: 1 };
CHARACTERS.COLBALIAS.transformStats = { power: 1.3, speed: 1.22 };
CHARACTERS.COLTEN.transformStats = { power: 1.45, speed: 1.1 };      // COLTEN TRANSFORMED: much more damage AND knockback (knockback scales with power) - only while it lasts   // SAGE MODE: hits harder and moves faster than a normal transform (+ the auto dodge - see SAGE)
CHARACTERS.COLBY.look.transformAura = '#8a6bff';
// SCYTHELESS SIDE J - HWOARANG'S FLYING KICKS: three flying spinning kicks, each one carrying him FORWARD off his feet.
// Press J again for the next (the first two keep them close for the next one; the third sends them away).
const HWO_KICK = { speed: 540, hop: [0, 380, 470, 520] };   // (each kick flies a little higher)
const hwoKick = (n) => {
  const last = n === 3, K = { speed: HWO_KICK.speed * (last ? 1.1 : 1), hop: HWO_KICK.hop[n] };
  return {
    name: ['', 'Flying Spin Kick', 'Second Spin Kick', 'Tornado Finisher'][n], startup: n === 1 ? 0.07 : 0.05, active: 0.16, endlag: last ? 0.3 : 0.12, landLag: last ? 0.16 : 0.06,
    combo: last ? undefined : 'hwoKick' + (n + 1), mirrorSpin: 0.045,                     // (the body whips round - a SPINNING kick)
    hitboxes: [{ x: 40, y: -62, r: 32, dmg: last ? 8 : 5, base: last ? 430 : 200, growth: last ? 5.2 : 0.9, angle: last ? 38 : 42 },
               { x: 24, y: -30, r: 28, dmg: last ? 8 : 5, base: last ? 430 : 200, growth: last ? 5.2 : 0.9, angle: last ? 38 : 42 }],   // (big, and low enough to catch them from above)
    wind: pose({ lean: -0.2, bob: -10, legA: [0.9, 1.6], legB: [-0.4, 0.6], armA: [0.8, -1.4], armB: [-0.6, -1.2] }),     // chambering, about to jump
    strike: pose({ lean: -0.35, bob: -14, legA: [1.65, 0.05], legB: [0.5, 1.7], armA: [-0.9, -0.6], armB: [1.2, -0.4] }), // the kick: leg flung out flat
    step(f, a) {
      if (a.phase === 'startup' && !f.ground) f.vy = Math.min(f.vy, 40);                   // (hangs in the air between kicks)
      if (a.phase === 'active' && !a.flew) {                                               // OFF HE GOES: forward + up, every kick
        a.flew = true; f.vx = f.face * K.speed; f.vy = -K.hop; f.ground = false; f.y -= 2; a.air = true;
        burst(f.x - f.face * 10, f.y - 10, ['#ffffff', '#ffd23f'], 6, f.face > 0 ? Math.PI : 0, 0.5, 260, { grav: 0 });
        if (n === 1) dust(f.x, f.y + 2, 6, 1.2);
      }
      return false;
    },
    onHit(f, t) {
      if (!last && t.action && t.action.type === 'hitstun') { t.action.dur = Math.max(t.action.dur, 0.55); t.vx = f.vx * 0.95; t.vy = f.vy * 0.9 - 60; t.ground = false; }   // (carried along WITH him - in reach of the next kick)
      shake = Math.max(shake, last ? 12 : 6);
    } };
};
COLBY_PUNCHES.sideGround = hwoKick(1); COLBY_PUNCHES.hwoKick2 = hwoKick(2); COLBY_PUNCHES.hwoKick3 = hwoKick(3);
// SCYTHELESS NEUTRAL J STRING (the J hits of his 7-hit chain): a spinning jump gut kick > a spinning roundhouse to the
// face that kicks them up a little > (up in the air with them) a gut kick > a high kick that lifts them higher > a MASSIVE
// punch to the gut > a kick to the face - and, with that SAME leg, he spins all the way round and drives it into their
// gut before his foot ever touches down (the finisher). He hangs in the air with them through the juggle.
// lift: where the hit leaves them - null = on the ground, 'level' = level with him in the air, a number = that far above him
const CJ_STRING = [
  { name: 'Spinning Jump Gut Kick', y: -52, hop: 220, spin: true, lift: null, lunge: 300,
    wind: pose({ lean: -0.1, bob: -10, legA: [1.3, 2.0], legB: [-0.3, 0.5], armA: [0.8, -1.5], armB: [-0.5, -1.3] }),
    strike: pose({ lean: -0.4, bob: -16, legA: [1.6, 0.05], legB: [0.6, 1.6], armA: [-0.8, -0.8], armB: [1.0, -0.6] }) },
  { name: 'Spinning Roundhouse', y: -88, hop: 0, spin: true, lift: 45, lunge: 260,
    wind: pose({ lean: 0.1, bob: -6, legB: [1.0, 1.8], legA: [-0.2, 0.3], armA: [-0.8, -1.0], armB: [0.8, -1.2] }),
    strike: pose({ lean: -0.55, bob: -4, legB: [2.2, 0.05], legA: [-0.15, 0.2], armA: [-1.2, -0.4], armB: [1.2, -0.4] }) },
  { name: 'Air Gut Kick', y: -55, hop: 360, spin: false, lift: 'level', lunge: 200,
    wind: pose({ lean: -0.1, legA: [1.5, 2.1], legB: [0.5, 1.4], armA: [0.6, -1.7], armB: [-0.4, -1.5] }),
    strike: pose({ lean: -0.4, legA: [1.6, 0.05], legB: [0.5, 1.5], armA: [-0.6, -1.2], armB: [0.5, -1.7] }) },
  { name: 'Lifting High Kick', y: -104, hop: 300, spin: false, lift: 90, lunge: 180,
    wind: pose({ lean: 0.05, legA: [0.9, 1.6], legB: [0.4, 1.3], armA: [0.8, -1.4], armB: [-0.6, -1.2] }),
    strike: pose({ lean: -0.6, legA: [2.8, 0.05], legB: [0.3, 1.2], armA: [-1.0, -0.5], armB: [1.4, -0.4] }) },
  { name: 'Massive Gut Punch', y: -62, hop: 120, spin: false, lift: 'level', lunge: 220, punch: true,
    wind: pose({ lean: -0.15, bob: -6, armA: [-1.4, -0.7], armB: [0.5, -1.6], legA: [1.0, 1.5], legB: [0.3, 1.2] }),
    strike: pose({ lean: 0.55, bob: -6, armA: [1.65, 0], armB: [-1.2, -0.4], legA: [0.6, 0.9], legB: [-0.4, 1.0] }) },
  { name: 'Face Kick', y: -92, hop: 120, spin: false, lift: 'level', lunge: 180,
    wind: pose({ lean: 0.05, legA: [1.0, 1.8], legB: [0.4, 1.3], armA: [0.8, -1.4], armB: [-0.6, -1.2] }),
    strike: pose({ lean: -0.5, legA: [2.2, 0.05], legB: [0.4, 1.3], armA: [-1.0, -0.5], armB: [1.3, -0.4] }) },
];
const cjPlace = (f, t, lift) => {                               // where a hit of the string leaves them
  if (lift === null) return;
  t.y = f.y - (lift === 'level' ? 0 : lift); t.vy = 0; t.ground = false;
};
// LOCKED IN: through the whole string the one he's juggling is held right in front of him, at the height the last hit
// left them, riding up and down with him - so every hit after the first lands
function cjHold(f) {
  const t = f.cjT;
  if (!t || t.respawnTimer > 0 || !t.action || t.action.type !== 'hitstun' || !t.action.locked) { f.cjT = null; return; }
  t.vx = 0; t.vy = 0; t.x = f.x + f.face * 50;
  if (f.cjLift !== null && f.cjLift !== undefined) { t.y = f.y - (f.cjLift === 'level' ? 0 : f.cjLift); t.ground = false; }
}
CJ_STRING.forEach((C, i) => {
  Object.assign(COLBY_PUNCHES['k' + (i + 1)], {
    name: C.name, startup: 0.03, active: 0.07, endlag: 0.08, lunge: C.lunge, lungeFriction: 0.4, mirrorSpin: C.spin ? 0.035 : undefined,
    hitboxes: [{ x: C.punch ? 50 : 56, y: C.y, r: 28, dmg: C.punch ? 4 : 2.8, base: 110, growth: 0.2, angle: 55 },
               { x: 22, y: C.y + 12, r: 26, dmg: C.punch ? 4 : 2.8, base: 110, growth: 0.2, angle: 55 }],
    wind: C.wind, strike: C.strike,
    floatWhile: f => !f.ground,                                 // (up in the air with them, he hangs there through the juggle)
    step(f, a, dt) {
      if (a.phase === 'active' && !a.hopped) {
        a.hopped = true;
        if (C.hop) { f.vy = -C.hop; f.ground = false; f.y -= 2; a.air = true; }
        if (!f.ground && C.lunge) f.vx = f.face * C.lunge * 0.6;   // (in the air the lunge still carries him in)
      }
      if (!f.ground) f.vy *= Math.exp(-dt * 9);                   // (rises, then hangs)
      if (i > 0) cjHold(f);
      return false;
    },
    onHit(f, t) {
      cjPlace(f, t, C.lift); f.cjT = t; f.cjLift = C.lift;
      if (C.punch) { shake = Math.max(shake, 12); hitstop = Math.max(hitstop, 0.06); burst(t.x, t.y - 50, SWEAT, 8, f.face > 0 ? 0 : Math.PI, 0.6, 300); }
    } });
});
// THE FINISHER (J): the same leg that kicked them in the face whips all the way round - a spinning back kick into the
// gut - and only THEN does his foot come down. Launches them.
COLBY_PUNCHES.kSpin = { name: 'Spinning Gut Finisher', startup: 0.05, active: 0.16, endlag: 0.28, chain: CHAIN_LEN, landLag: 0.12,
  impactOnHit: true, armor: true, electric: true, mirrorSpin: 0.04, lunge: 200, lungeFriction: 0.5,
  hitboxes: [{ x: 54, y: -58, r: 32, dmg: 9, base: 520, growth: 6.2, angle: 32 }, { x: 22, y: -52, r: 28, dmg: 9, base: 520, growth: 6.2, angle: 32 }],
  wind: pose({ lean: -0.3, legA: [2.0, 0.6], legB: [0.4, 1.3], armA: [-1.0, -0.5], armB: [1.3, -0.4] }),          // (the leg still up from the face kick)
  strike: pose({ lean: -0.45, legA: [1.6, 0.05], legB: [0.4, 1.4], armA: [1.2, -0.5], armB: [-1.0, -0.5] }),       // ...whipped round into the gut
  floatWhile: (f, a) => !f.ground && a.phase !== 'end',
  step(f, a, dt) { if (!f.ground && a.phase !== 'end') f.vy *= Math.exp(-dt * 9); if (a.phase !== 'end' && !a.hit.size) cjHold(f); return false; },
  onHit(f) { f.cjT = null; },
  fire(f) { sfx.whoosh(true); } };
// SCYTHELESS UP J - the THUNDER BOLT: shot straight up out of his raised hand, then he STEERS it anywhere with the stick
COLBY_PUNCHES.upGround = { ...COLBY_THUNDER_BOLT, boltUp: true,
  wind: pose({ lean: -0.05, bob: -6, legA: [0.7, 0.6], legB: [-0.6, 0.3], armA: [2.2, -0.6], armB: [2.4, -1.5] }),
  strike: pose({ lean: -0.1, bob: -8, legA: [0.8, 0.7], legB: [-0.7, 0.3], armA: [3.0, -0.05], armB: [2.5, -1.7] }) };   // (hand thrust UP, the other at his temple)
CHARACTERS.COLBY.bareMoves = { ...COLBY_PUNCHES, uair: COLBY_PUNCHES.upGround };  // used while his scythe is thrown (his AIR up J is the Thunder Bolt)
CHARACTERS.COLBY.bareMoves.upGround = CHARACTERS.COLBY.bareMoves.uair = COLBY_CORKSCREW;   // (bare-handed up J, GROUND AND AIR: the CORKSCREW KICK - flipped upside down, drilling straight up)
// SCYTHELESS RUNNING J - STORMFIRE KICK: off the run he throws himself in foot first, skimming low along the floor with his leg
// locked out, fire and blue lightning streaming off his heel. Hits hardest as it starts; skids to a stop at the edge.
const STORMFIRE = { speed: [1180, 820], dur: 0.36, strong: 0.16, colors: ['#ff8a1a', '#ffd23f', '#7fd8ff', '#ffffff'] };
CHARACTERS.COLBY.bareMoves.dashAttack = { name: 'Stormfire Kick', startup: 0.09, active: STORMFIRE.dur, endlag: 0.28, landLag: 0.16, impactOnHit: true, noPush: true,
  hitboxes: [{ x: 46, y: -40, r: 34, dmg: 12, base: 470, growth: 5.6, angle: 40, from: 0, to: STORMFIRE.strong, group: 0 },
             { x: 42, y: -38, r: 29, dmg: 8, base: 360, growth: 4.2, angle: 58, from: STORMFIRE.strong, to: STORMFIRE.dur, group: 0 }],
  wind: pose({ lean: 0.3, bob: -14, legA: [1.5, 1.9], legB: [-0.6, 0.8], armA: [-1.0, -0.9], armB: [0.9, -1.3] }),
  strike: pose({ lean: -0.85, bob: -16, legA: [1.5, 0.02], legB: [0.75, 1.7], armA: [-1.5, -0.2], armB: [0.5, -1.5] }),
  fire(f) { dust(f.x, f.y, 12, 1.9); burst(f.x + f.face * 30, f.y - 34, STORMFIRE.colors, 18, f.face > 0 ? Math.PI : 0, 0.7, 480, { grav: -100 }); sfx.whoosh(true); sfx.blast(); },
  onHit(f, t) {
    burst(t.x, t.y - 50, STORMFIRE.colors, 22, f.face > 0 ? 0 : Math.PI, 0.9, 620, { grav: 0 }); ring(t.x, t.y - 50);
    for (let k = 0; k < 4; k++) bolt(t.x, t.y - 50, Math.random() * Math.PI * 2, 50, 0.12, k % 2 ? '#ffffff' : '#7fd8ff');
  },
  step(f, a, dt) {
    if (a.phase !== 'active') { if (a.phase === 'end' && f.ground && !a.braked) { a.braked = true; f.vx *= 0.45; dust(f.x, f.y, 8, 1.4); } if (a.phase === 'end') stormfireEdge(f); return false; }
    f.vx = f.face * lerp(STORMFIRE.speed[0], STORMFIRE.speed[1], clamp(a.t / STORMFIRE.dur, 0, 1));
    stormfireEdge(f);
    const hx = f.x + f.face * 44, hy = f.y - 36;                          // (his heel)
    for (let k = fkRate(150, dt); k--;) fkEmit(hx - f.face * Math.random() * 50, hy + (Math.random() - 0.5) * 22, -f.face * (160 + Math.random() * 220), -30 - Math.random() * 80, 5 + Math.random() * 6, 0.16 + Math.random() * 0.14);
    if (Math.random() < dt * 34) bolt(hx - f.face * Math.random() * 40, hy, Math.random() * Math.PI * 2, 30 + Math.random() * 24, 0.07, Math.random() < 0.5 ? '#ffffff' : '#7fd8ff');
    if (f.ground && Math.random() < dt * 40) dust(f.x, f.y, 1, 1.1);
    if ((a.gT = (a.gT || 0) - dt) <= 0) { a.gT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#ff8a1a' }); }
    return false;
  } };
function stormfireEdge(f) {                                                // (it never carries him off an edge)
  if (!f.ground || (wideFloor() && !f.onPlatform)) return;
  const S = f.onPlatform || STAGE, e = f.face > 0 ? S.x + S.w - 14 : S.x + 14;
  if ((f.x + f.vx * STEP - e) * f.face > 0 && f.vx * f.face > 0) { f.x = f.face > 0 ? Math.max(Math.min(f.x, e), e - 12) : Math.min(Math.max(f.x, e), e + 12); f.vx = 0; }
}
// THE THUNDER HEADBUTT (Ness's PK Thunder 2): his own Thunder Bolt hits him and he's FIRED off the way it was going,
// head first - a massive flying headbutt. It's his recovery too (and it uses it up).
const THUNDER_HEAD = { speed: 1900, time: 0.42 };
const COLBY_THUNDER_HEAD = { name: 'Thunder Headbutt', startup: 0, active: THUNDER_HEAD.time, endlag: 0.28, landLag: 0.32, noClash: true, electric: true, impactOnHit: true,
  hitboxes: [{ x: 14, y: -56, r: 40, dmg: 15, base: 560, growth: 6.4, angle: 40 }],
  wind: pose({ lean: 1.3, bob: 0, legA: [-0.3, 0.3], legB: [-0.6, 0.4], armA: [-2.0, 0.2], armB: [-2.3, 0.1] }),
  strike: pose({ lean: 1.3, bob: 0, legA: [-0.3, 0.3], legB: [-0.6, 0.4], armA: [-2.0, 0.2], armB: [-2.3, 0.1] }),
  step(f, a, dt) {
    if (a.phase === 'active') {
      f.vx = Math.cos(a.dirAng) * THUNDER_HEAD.speed; f.vy = Math.sin(a.dirAng) * THUNDER_HEAD.speed; f.ground = false;
      if ((a.gT = (a.gT || 0) - dt) <= 0) { a.gT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#7fd8ff' }); }
      if (Math.random() < dt * 40) bolt(f.x, f.y - 50, Math.random() * Math.PI * 2, 30 + Math.random() * 30, 0.06, Math.random() < 0.5 ? '#ffffff' : '#7fd8ff');
    }
    return false;
  } };
function thunderHeadbutt(f, s) {
  if (!f || f.respawnTimer > 0) return;
  const ang = Math.atan2(s.vy, s.vx), c = Math.cos(ang);
  if (Math.abs(c) > 0.15) f.face = c > 0 ? 1 : -1;
  const deg = Math.atan2(-Math.sin(ang), Math.abs(c)) * 180 / Math.PI;   // (they go flying the way he's going)
  const lean = 1.3 * Math.abs(c) + (Math.sin(ang) > 0 ? 1.6 : 0) * (1 - Math.abs(c));   // (head first: forward, up or down)
  const pz = pose({ lean, bob: 0, legA: [-0.3, 0.3], legB: [-0.6, 0.4], armA: [-2.0, 0.2], armB: [-2.3, 0.1] });
  const move = { ...COLBY_THUNDER_HEAD, wind: pz, strike: pz, hitboxes: COLBY_THUNDER_HEAD.hitboxes.map(h => ({ ...h, angle: deg })) };
  f.action = { type: 'attack', key: 'thunderHead', move, btn: 'atk', phase: 'active', t: 0, charge: 0, mult: 1, hit: new Set(), air: true, started: time, startupMul: 1, dirAng: ang };
  f.upSpecialUsed = true; f.ground = false; f.onPlatform = null; f.y -= 2;
  for (let k = 0; k < 8; k++) bolt(f.x, f.y - 50, Math.random() * Math.PI * 2, 50 + Math.random() * 50, 0.16, k % 2 ? '#ffffff' : '#7fd8ff');
  burst(f.x, f.y - 50, ['#ffffff', '#7fd8ff'], 26, 0, Math.PI, 700, { grav: 0 }); ring(f.x, f.y - 50);
  impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: f.x, y: f.y - 50, ang, all: false, focus: true };
  shake = Math.max(shake, 12); sfx.clash(true); sfx.blast();
  painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'THUNDER HEADBUTT!', big: false });
}

// ---------------- JAJANKEN (bare-handed NEUTRAL J) - Gon's rock-paper-scissors ----------------
// Neutral J drops him into the stance: crouched low, fist drawn back, his aura gathering in it ("JAN... KEN...") - the longer
// he holds it, the harder it hits. LEFT / RIGHT in the stance = a big HOP that way (still in the stance). Then:
//   J      = ROCK      - a GIANT punch
//   K      = PAPER     - his aura thrown out of his open palm: a projectile
//   BLOCK  = SCISSORS  - a huge slash rising from below: great range, slices up high - and cuts through anything thrown at him
const JAJAN = { maxCharge: 1.2, chargeBonus: 0.6, hops: 2, hopVx: 820, hopVy: -760, timeout: Infinity,   // (timeout: none - he holds the stance as long as he likes, till he picks one)
                gold: '#ffd23f', orange: '#ff8a1a' };
const JJ_POSE = {
  stance: pose({ lean: 0.45, bob: -24, legA: [1.2, 1.4], legB: [-0.9, 0.4], armA: [-0.9, -1.6], armB: [0.6, -1.2] }),
  rock: pose({ lean: 0.75, bob: -14, legA: [1.25, 0.6], legB: [-1.1, 0.2], armA: [1.6, 0], armB: [-1.0, -0.6] }),
  paperWind: pose({ lean: 0.1, bob: -16, legA: [0.9, 0.9], legB: [-0.8, 0.4], armA: [-0.6, -0.4], armB: [-0.3, -0.6] }),
  paper: pose({ lean: 0.3, bob: -10, legA: [0.9, 0.6], legB: [-0.8, 0.3], armA: [1.55, 0.05], armB: [1.4, -0.3] }),
  scWind: pose({ lean: 0.6, bob: -26, legA: [1.2, 1.5], legB: [-0.8, 0.4], armA: [0.5, 0.1], armB: [-0.9, -0.8] }),
  scissors: pose({ lean: -0.25, bob: -2, legA: [0.6, 0.3], legB: [-0.6, 0.3], armA: [2.8, 0.05], armB: [-1.2, -0.6] }),
};
const jjHand = f => ({ x: f.x - f.face * 18, y: f.y - 46 });
// GON's VOICE: the chant as he drops into the stance (sounds/battle/colby-jajanken.mp3 = 0:29.9-0:34 of the clip - it starts
// right on his voice, no quiet lead-in), then the
// shout on his final input (sounds/battle/colby-jajanken-final.mp3 = from 0:35). The chant stops if he leaves the stance.
// (both loaded up front and cloned to play - a brand-new Audio has to load first, and the start of the chant was lost)
const JJ_SRC = { chant: 'sounds/battle/colby-jajanken.mp3', final: 'sounds/battle/colby-jajanken-final.mp3' }, JJ_EL = {};
function jjEl(k) {
  try { if (!JJ_EL[k]) { JJ_EL[k] = new Audio(JJ_SRC[k]); JJ_EL[k].preload = 'auto'; JJ_EL[k].load(); } return JJ_EL[k].cloneNode(); } catch (e) { return null; }
}
try { jjEl('chant'); jjEl('final'); } catch (e) {}
function playJJ(f, final) {
  stopJJ(f);
  if (!soundOn || f.minion) return;
  const el = jjEl(final ? 'final' : 'chant'); if (!el) return;
  el.preload = 'auto'; el.volume = clamp(1.0 * settings.master * settings.sfx, 0, 1);
  el.play().catch(() => {});
  f.jjSnd = { el, final };
}
function stopJJ(f) { if (f && f.jjSnd) { try { f.jjSnd.el.pause(); } catch (e) {} f.jjSnd = null; } }
function jjStart(f, key, mult, kb = 1) {
  const move = CHARACTERS.COLBY.bareMoves[key];
  f.action = { type: 'attack', key, move, btn: 'atk', phase: 'startup', t: 0, charge: 0, mult, jjKB: kb, hit: new Set(), air: !f.ground, started: time, startupMul: 1 };
}
// THE ENDLESS CHARGE: the stance fills up as before (full at JAJAN.maxCharge) - and then it just KEEPS GOING, slowly. Damage
// and knockback keep climbing for as long as he holds it, with no cap - slow at first, so it doesn't get silly quickly:
// about 15 seconds of charging without being interrupted and it'll KO in one hit (JJ_OVER.full).
const JJ_AIR = { hold: 0.5, fall: 110 };   // the stance started in the air: hangs this long, then falls this slowly (px/s)
const JJ_OVER = { full: 15, dmg: 0.9, kb: 2.4, pow: 1.6, holdScissors: 0.2 };
function jjPower(ct) {
  const k = Math.min(1, ct / JAJAN.maxCharge), u = Math.max(0, ct - JAJAN.maxCharge) / (JJ_OVER.full - JAJAN.maxCharge);
  return { k, u, mult: 1 + JAJAN.chargeBonus * k + JJ_OVER.dmg * u, kb: 1 + JJ_OVER.kb * Math.pow(u, JJ_OVER.pow) };
}
CHARACTERS.COLBY.bareMoves.jajanken = { name: 'Jajanken', startup: 0.05, active: Infinity, endlag: 0.12, landLag: 0.1, noClash: true, hitboxes: [],
  wind: JJ_POSE.stance, strike: JJ_POSE.stance,
  floatWhile(f, a) { return a.phase === 'active' && !!a.airStart && !f.ground && f.vy >= 0; },   // (started in the AIR: he hangs there, then slow-falls - see step)
  fire(f, mult, c, a) { a.ct = 0; a.hops = 0; a.lastD = 0; painTexts.push({ x: f.x, y: f.y - 130, t: 0.6, max: 0.6, text: 'JAN... KEN...', big: false }); sfx.parry(); playJJ(f, false); },
  step(f, a, dt, inp) {
    if (a.phase !== 'active') return false;
    if (a.airStart === undefined) a.airStart = !!a.air && !f.ground;   // (started in the air?)
    // IN THE AIR: held up there for a moment, then a slow, floaty fall - still charging the whole way down (a jump still rises as normal)
    if (a.airStart && !f.ground && f.vy >= 0) { f.vy = a.t < JJ_AIR.hold ? 0 : JJ_AIR.fall; f.vx = approach(f.vx, 0, 900 * dt); }
    a.air = false;                                                // (it's a stance - landing never cancels it, wherever it started)
    a.ct = (a.ct || 0) + dt;                                      // (no cap: see jjPower)
    // COLBY'S MIRROR: it holds the stance for exactly as long as HE does - his charge, not its own
    const oa = f.mirror && f.owner && f.owner.action && f.owner.action.type === 'attack' ? f.owner.action : null, oIn = !!oa && oa.key === 'jajanken' && oa.phase !== 'end';
    if (oIn) a.ct = oa.ct || 0;
    const P = jjPower(a.ct), k = P.k, h = jjHand(f);
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt);
    // the OVERCHARGE: past full it keeps building - a call-out every so often, the aura burning hotter and hotter
    const lvl = Math.floor(P.u * 5);
    if (P.u > 0 && lvl !== a.lvl) { a.lvl = lvl; painTexts.push({ x: f.x, y: f.y - 150, t: 0.7, max: 0.7, text: P.u >= 1 ? 'ONE-HIT KO!' : 'NEN x' + (P.mult * P.kb * 0.62).toFixed(1), big: P.u >= 1 }); if (lvl > 0) { ring(h.x, h.y); sfx.parry(); } }
    if (P.u > 0 && Math.random() < dt * (10 + 40 * Math.min(1.5, P.u))) burst(f.x + (Math.random() - 0.5) * 40, f.y - Math.random() * 90, [JAJAN.gold, JAJAN.orange, '#ffffff'], 1, -Math.PI / 2, 0.6, 200 + 300 * Math.min(1.5, P.u), { grav: -300 });
    // UP (JUMP): straight up, still charging - and a JUMP in the air uses a double jump
    if (inp.jumpTap && a.t > 0.1 && (f.ground || f.airJumps > 0)) {
      if (!f.ground) f.airJumps--;
      f.vy = -(f.ground ? f.stats.jumpVel : (f.stats.doubleJumpVel || f.stats.jumpVel)) * JUMP_SCALE; f.vx = 0; f.ground = false; f.onPlatform = null; f.y -= 2;
      dust(f.x, f.y, 6, 1); sfx.whoosh(false);
    }
    // BLOCK: TAP = a Z VANISH (still charging) - HOLD = SCISSORS
    if (inp.blockTap && a.t > 0.1) { a.blkOn = true; a.blkT = 0; }
    if (a.blkOn) {
      if (inp.blockHeld) a.blkT = (a.blkT || 0) + dt;
      else { a.blkOn = false; if (canAirDodge(f)) { tfVanish(f, inp); f.invuln = Math.max(f.invuln || 0, 0.2); } }
    }
    for (let q = 0; q < 2; q++) if (Math.random() < dt * (30 + 50 * k)) {        // aura POURING INTO the fist from all round him
      const an = Math.random() * Math.PI * 2, d = 60 + Math.random() * 50, life = 0.22;
      particles.push({ x: h.x + Math.cos(an) * d, y: h.y + Math.sin(an) * d, vx: -Math.cos(an) * d / life, vy: -Math.sin(an) * d / life,
                       life, max: life, size: Math.random() < 0.4 ? 3 : 2, color: [JAJAN.gold, JAJAN.orange, '#ffffff'][(Math.random() * 3) | 0], type: 'bit', grav: 0 });
    }
    if (Math.random() < dt * (8 + 20 * k)) burst(h.x, h.y, [JAJAN.gold, JAJAN.orange], 1, -Math.PI / 2, 0.8, 120 + 100 * k, { grav: -200 });   // (and flame licking up off it)
    if ((a.wT = (a.wT || 0) - dt) <= 0) { a.wT = 0.5 - 0.3 * k; auraWaves.push({ x: h.x, y: h.y, t: 0, dur: 0.3, max: 30 + 40 * k, color: JAJAN.gold }); }
    // LEFT / RIGHT: a big hop that way (still in the stance)
    const d = inp.dir || 0;
    if (d && d !== a.lastD && f.ground && a.hops < JAJAN.hops) {
      a.hops++; f.face = d; f.vx = d * JAJAN.hopVx; f.vy = JAJAN.hopVy; f.ground = false; f.onPlatform = null; f.y -= 2;
      dust(f.x, f.y, 10, 1.6); sfx.whoosh(false);
    }
    a.lastD = d;
    const mult = P.mult;
    let pick = null;
    if (f.mirror) {                                               // (the MIRROR throws what he throws, the moment he throws it, charged just as much - and if he's knocked out of the stance, it drops it too)
      if (oa && /^jj(Rock|Paper|Scissors)$/.test(oa.key) && oa.started > a.started) {
        const o = f.owner.controller === 'dummy' && nearestFoe(f); if (o) f.face = Math.sign(o.x - f.x) || f.face;   // (a CPU's: turned to face them, like the CPU itself)
        f.atkBuf = f.spcBuf = f.dodgeBuf = 0; jjStart(f, oa.key, oa.mult, oa.jjKB); return true;
      }
      a.offT = oIn ? 0 : (a.offT || 0) + dt; if (a.offT > 0.3) { a.phase = 'end'; a.t = 0; }
      return true;
    }
    if (a.t > 0.1) pick = inp.atkTap ? 'jjRock' : inp.spcTap ? 'jjPaper' : (a.blkOn && a.blkT >= JJ_OVER.holdScissors) ? 'jjScissors' : null;
    if (!pick && (f.controller === 'dummy' || f.minion) && a.t > (a.aiT || (a.aiT = 0.35 + Math.random() * 0.5))) {   // (the CPU: picks by range)
      const o = nearestFoe(f), dx = o ? Math.abs(o.x - f.x) : 999, dy = o ? o.y - f.y : 0;
      pick = dy < -60 || projectiles.some(q => q.owner !== f && Math.hypot(q.x - f.x, q.y - f.y) < 220) ? 'jjScissors' : dx < 110 ? 'jjRock' : 'jjPaper';
      if (o) f.face = Math.sign(o.x - f.x) || f.face;
    }
    if (pick) { f.atkBuf = f.spcBuf = f.dodgeBuf = 0; jjStart(f, pick, mult, P.kb); playJJ(f, true); painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: pick === 'jjRock' ? 'ROCK!' : pick === 'jjPaper' ? 'PAPER!' : 'SCISSORS!', big: true }); return true; }
    if (a.t > JAJAN.timeout) { a.phase = 'end'; a.t = 0; }
    return true;
  } };
// ROCK CONNECTS: he HOLDS it - fist buried in them, both of them frozen there, the Nen pouring off the punch - for nearly a
// second... then it all goes off at once: a huge golden explosion, and they're sent flying (harder than before)
const JJ_ROCK = { hold: 0.85 };
CHARACTERS.COLBY.bareMoves.jjRock = { name: 'Jajanken: Rock', startup: 0.06, active: 0.16, endlag: 0.32, landLag: 0.14, lunge: 1750, lungeFriction: 0.2, impactOnHit: true, noClash: true,
  hitboxes: [{ x: 54, y: -58, r: 36, dmg: 15, base: 920, growth: 10.4, angle: 38, group: 0 },
             { x: 78, y: -58, r: 46, dmg: 15, base: 920, growth: 10.4, angle: 38, group: 0 }],   // (the NEN ORB round his fist: hits too, further out) - it LAUNCHES
  wind: JJ_POSE.stance, strike: JJ_POSE.rock,
  fire(f) { const x = f.x + f.face * 56, y = f.y - 58; burst(x, y, [JAJAN.gold, JAJAN.orange, '#ffffff'], 30, f.face > 0 ? 0 : Math.PI, 0.7, 700, { grav: 0 }); ring(x, y); shake = Math.max(shake, 10); sfx.huge ? sfx.huge() : sfx.slam(); },
  onHit(f, t, a, h, clean) {
    if (a.hold || t.minion || t.respawnTimer > 0) return;
    a.hold = { v: t, T: JJ_ROCK.hold, at: a.t, vx: t.vx, vy: t.vy, x: t.x, y: t.y };   // (the launch, kept for when it lets go)
    t.vx = t.vy = 0;
    if (t.action && t.action.type === 'hitstun') t.action.dur += JJ_ROCK.hold;
    const x = f.x + f.face * 60, y = f.y - 58;
    impactFrame = Math.max(impactFrame, 0.14); impactAt = { x, y, ang: 0, all: true, focus: true, invert: true };
    shake = Math.max(shake, 18); camPunch = 1;
    burst(x, y, [JAJAN.gold, '#ffffff'], 24, 0, Math.PI, 500, { grav: 0 }); ring(x, y);
    painTexts.push({ x, y: y - 90, t: 0.9, max: 0.9, text: 'ROCK!!', big: true });
  },
  step(f, a, dt) {
    if (!a.hold) jjRockClash(f, a);                              // (the fist on its way: it SMASHES the shots it meets)
    const H = a.hold; if (!H || H.done) return false;
    const v = H.v;
    if (!fighters.includes(v) || v.respawnTimer > 0) { H.done = true; return false; }
    H.T -= dt; a.t = H.at;                                       // (the punch stays frozen at the moment it connected)
    f.vx = f.vy = 0;
    v.x = H.x; v.y = H.y; v.vx = v.vy = 0; v.hitFlash = 0.05;    // (held right there on the fist)
    const x = f.x + f.face * 60, y = f.y - 58;
    shake = Math.max(shake, 4 + 6 * (1 - H.T / JJ_ROCK.hold));
    if (Math.random() < dt * 60) burst(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30, [JAJAN.gold, JAJAN.orange, '#ffffff'], 2, 0, Math.PI, 300, { grav: 0 });   // the Nen crackling off the punch
    if ((H.wT = (H.wT || 0) - dt) <= 0) { H.wT = 0.14; auraWaves.push({ x, y, t: 0, dur: 0.25, max: 60, color: JAJAN.gold }); }
    if (H.T > 0) return true;
    // ...AND IT GOES OFF
    H.done = true; v.vx = H.vx; v.vy = H.vy;
    impactFrame = Math.max(impactFrame, 0.2); impactAt = { x, y, ang: 0, all: true, focus: true, invert: true };
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 32); camPunch = 1;
    burst(x, y, [JAJAN.gold, JAJAN.orange, '#ffffff', '#fff3a8'], 90, 0, Math.PI, 1300, { grav: 0 });
    burst(x, y, [JAJAN.gold, '#ffffff'], 40, f.face > 0 ? 0 : Math.PI, 0.5, 1700, { grav: 0 });   // (the blast out the far side)
    ring(x, y); ring(x, y - 20); ring(x, y + 20);
    auraWaves.push({ x, y, t: 0, dur: 0.5, max: 320, color: JAJAN.gold }); auraWaves.push({ x, y, t: 0, dur: 0.7, max: 200, color: '#ffffff' });
    if (f.ground) { dust(f.x + f.face * 40, f.y, 30, 3); cracks.push({ x: f.x + f.face * 50, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1.6 }); }
    sfx.huge ? sfx.huge() : sfx.slam(); sfx.clash(true); sfx.hit(1);
    return true;
  } };
// ROCK vs PROJECTILES: the Nen orb round his fist CLASHES with any shot it meets - it's smashed apart right there and the
// punch keeps going. A BEAM is stopped dead at his fist (he punches up the length of it). Ultimates are too much for it...
// unless it's charged all the way to ONE-HIT KO, which smashes anything.
function jjRockClash(f, a) {
  const fx = f.x + f.face * 66, fy = f.y - 58, R = 46 + 12 * Math.min(1, ((a.mult || 1) - 1) / JAJAN.chargeBonus), allUlt = (a.jjKB || 1) >= 1 + JJ_OVER.kb - 0.01;
  const pop = (x, y, c) => {
    burst(x, y, [JAJAN.gold, c || '#ffffff', '#ffffff'], 22, 0, Math.PI, 650, { grav: 0 }); ring(x, y);
    particles.push({ x, y, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 26, type: 'impact' });
    hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 8); sfx.clash(false);
    painTexts.push({ x, y: y - 60, t: 0.45, max: 0.45, text: 'CLASH!', big: false });
  };
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const q = projectiles[i];
    if (!q || !q.owner || q.owner === f || allies(f, q.owner) || q.clash || q.stuck || q.kind === 'dragon' || (ultProjectile(q) && !allUlt)) continue;
    if (q.kind === 'beam') {
      if (q.vdir) continue;
      const along = (fx - q.x) * q.dir;
      if (along > 0 && along < q.len + R && Math.abs(fy - q.y) < (q.w || 20) / 2 + R) {
        if (!q.rockCut) pop(q.x + q.dir * along, q.y, q.color);
        q.rockCut = true; q.len = Math.max(0, along - R * 0.6); q.maxLen = Math.min(q.maxLen || q.len, q.len);   // (cut off at his fist)
      }
      continue;
    }
    if (q.x === undefined || q.phase === 'hold') continue;
    if (Math.hypot(q.x - fx, q.y - fy) < R + (q.r || 12)) { pop((q.x + fx) / 2, (q.y + fy) / 2, q.color); if (q.eraser && typeof eraserBlast === 'function') eraserBlast(q); projectiles.splice(i, 1); }
  }
}
CHARACTERS.COLBY.bareMoves.jjPaper = { name: 'Jajanken: Paper', startup: 0.1, active: 0.06, endlag: 0.38, landLag: 0.12, noClash: true, hitboxes: [],
  wind: JJ_POSE.paperWind, strike: JJ_POSE.paper,
  step(f, a, dt) {                                             // the open palm SENDS PROJECTILES BACK (from the push out, for a moment)
    if (a.phase === 'startup' && a.t < a.move.startup * 0.5) return false;
    a.rt = (a.rt || 0) + dt; if (a.rt > 0.36) return false;
    const px = f.x + f.face * 46, py = f.y - 62;
    for (const q of projectiles) {
      if (q.owner === f || (q.owner && allies(f, q.owner)) || q.stuck || q.kind === 'beam' || ultProjectile(q) || q.vx === undefined) continue;
      if (Math.hypot(q.x - px, q.y - py) > 95 + (q.r || 0)) continue;
      const sp = Math.max(700, Math.hypot(q.vx, q.vy || 0)) * 1.15;
      q.vx = f.face * sp; q.vy = 0; q.owner = f; q.mult = powerOf(f); q.hit = new Set(); q.life = Math.max(q.life || 0, 1.0); q.reflected = true; if (q.color) q.color = JAJAN.gold;
      burst(q.x, q.y, [JAJAN.gold, '#ffffff'], 14, f.face > 0 ? 0 : Math.PI, 0.6, 500, { grav: 0 }); ring(q.x, q.y); sfx.parry();
      painTexts.push({ x: q.x, y: q.y - 40, t: 0.5, max: 0.5, text: 'REFLECTED!', big: false });
    }
    return false;
  },
  fire(f, mult, c, a) {
    const m = (a && a.mult) || 1, kb = (a && a.jjKB) || 1, sp = 950;
    projectiles.push({ owner: f, x: f.x + f.face * 46, y: f.y - 62, vx: f.face * sp, vy: 0, r: Math.min(70, 24 + 6 * (m - 1) / JAJAN.chargeBonus), dmg: 8 * m, base: 360 * kb, growth: 4.5 * kb, angle: 35,
                       mult: powerOf(f), life: 0.9, kind: 'orb', color: JAJAN.gold, hit: new Set(), pierce: false, trail: [], grav: 0, trailLen: 10 });
    burst(f.x + f.face * 46, f.y - 62, [JAJAN.gold, '#ffffff'], 16, f.face > 0 ? 0 : Math.PI, 0.5, 500, { grav: 0 }); sfx.blast();
  } };
CHARACTERS.COLBY.bareMoves.jjScissors = { name: 'Jajanken: Scissors', startup: 0.05, active: 0.2, endlag: 0.3, landLag: 0.14, noClash: true, lunge: 1250, lungeFriction: 0.25,
  hitboxes: [{ x: 66, y: -14, r: 34, dmg: 11, base: 470, growth: 6, angle: 80, from: 0, to: 0.07, group: 0 },
             { x: 78, y: -66, r: 38, dmg: 11, base: 470, growth: 6, angle: 80, from: 0.05, to: 0.13, group: 0 },
             { x: 52, y: -124, r: 40, dmg: 11, base: 470, growth: 6, angle: 84, from: 0.11, to: 0.2, group: 0 },
             { x: 112, y: 4, r: 30, dmg: 11, base: 470, growth: 6, angle: 80, from: 0, to: 0.07, group: 0 },        // (the NEN BLADE: the long reach)
             { x: 128, y: -88, r: 32, dmg: 11, base: 470, growth: 6, angle: 80, from: 0.05, to: 0.13, group: 0 },
             { x: 60, y: -178, r: 32, dmg: 11, base: 470, growth: 6, angle: 84, from: 0.11, to: 0.2, group: 0 }],
  wind: JJ_POSE.scWind, strike: JJ_POSE.scissors,
  fire(f) { slashLine(f.x + f.face * 70, f.y - 70, f.face > 0 ? -1.2 : -1.94, 260, 0.2); slashLine(f.x + f.face * 60, f.y - 60, f.face > 0 ? -1.3 : -1.84, 200, 0.16); sfx.cut ? sfx.cut(1) : sfx.whoosh(true); },
  step(f, a, dt) {                                             // ...and it CUTS THROUGH any projectile it meets - and stops it dead
    if (a.phase !== 'active') return false;
    const cx = f.x + f.face * 60, cy = f.y - 70;
    const cut = (x, y) => { burst(x, y, ['#ffffff', JAJAN.gold], 14, 0, Math.PI, 460, { grav: 0 }); slashLine(x, y, Math.random() * Math.PI, 100, 0.12); sfx.cut ? sfx.cut(0.7) : sfx.block(); };
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const q = projectiles[i];
      if (q.owner === f || (q.owner && allies(f, q.owner)) || q.stuck || ultProjectile(q)) continue;   // (an ULTIMATE's shot is too much for it)
      if (q.kind === 'beam') {                                     // a BEAM: cut where it crosses the blade
        const along = q.vdir ? (cy - q.y) * -q.vdir : (cx - q.x) * (q.dir || 1), off = q.vdir ? Math.abs(cx - q.x) : Math.abs(cy - q.y);
        if (off < (q.w || 30) / 2 + 60 && along > -40 && along < (q.len || 0) + 60) { cut(q.vdir ? q.x : cx, q.vdir ? cy : q.y); projectiles.splice(i, 1); }
        continue;
      }
      if (Math.hypot(q.x - cx, q.y - cy) < 120 + (q.r || 0)) { cut(q.x, q.y); projectiles.splice(i, 1); }
    }
    for (const w of scythes) if (w.owner !== f && (w.state === 'fly' || w.state === 'hover') && Math.hypot(w.x - cx, w.y - cy) < 130) {   // a THROWN WEAPON: knocked out of the air
      w.state = 'fall'; w.vx = -(w.vx || 0) * 0.2; w.vy = -200; cut(w.x, w.y);
    }
    return false;
  } };
// COLTEN EMPTY-HANDED (his Dragonslayer thrown and not picked back up): Colby's fists and feet - but a KNIGHT's. Every
// one is MUCH slower to come out and to recover from than Colby's (you'll always see it coming), and hits MUCH harder,
// with a lot more knockback.
const COLTEN_FISTS = { startup: 2.4, endlag: 1.9, dmg: 2.3, base: 1.65, growth: 1.7, minStartup: 0.16, minEndlag: 0.24 };   // (min: never anywhere near Colby's quickest)
function heavyFists(src) {
  const K = COLTEN_FISTS, out = {};
  const hb = hs => hs.map(h => ({ ...h, dmg: Math.round(h.dmg * K.dmg * 10) / 10, base: h.base * K.base, growth: (h.growth || 0) * K.growth }));
  for (const [k, m] of Object.entries(src)) {
    if (!m || typeof m !== 'object') { out[k] = m; continue; }
    const e = { ...m, startup: Math.max(K.minStartup, (m.startup || 0) * K.startup), endlag: Math.max(K.minEndlag, (m.endlag || 0) * K.endlag), heavyFist: true, windUp: true };
    if (m.hitboxes) e.hitboxes = hb(m.hitboxes);
    if (m.chargedHit && m.chargedHit.hitboxes) e.chargedHit = { ...m.chargedHit, hitboxes: hb(m.chargedHit.hitboxes) };
    out[k] = e;
  }
  return out;
}
CHARACTERS.COLTEN.bareMoves = heavyFists(COLBY_PUNCHES);
// ...and his UP J empty-handed: TITAN SWEEP - he drops low and whips one leg all the way round him, a full 360, sweeping
// the floor in front AND behind - whoever it catches is launched way up. Slow to come out, enormous when it lands.
CHARACTERS.COLTEN.bareMoves.upGround = { name: 'Titan Sweep', startup: 0.3, active: 0.34, endlag: 0.5, landLag: 0.32, heavyFist: true, windUp: true,
  hitboxes: [{ x: 74, y: -16, r: 46, dmg: 21, base: 640, growth: 8, angle: 82, from: 0, to: 0.09, group: 0 },
             { x: 30, y: -16, r: 40, dmg: 21, base: 640, growth: 8, angle: 82, from: 0, to: 0.09, group: 0 },
             { x: -74, y: -16, r: 46, dmg: 21, base: 640, growth: 8, angle: 98, from: 0.08, to: 0.26, group: 0 },
             { x: -30, y: -16, r: 40, dmg: 21, base: 640, growth: 8, angle: 98, from: 0.08, to: 0.26, group: 0 },
             { x: 74, y: -16, r: 46, dmg: 21, base: 640, growth: 8, angle: 82, from: 0.25, to: 0.34, group: 0 }],
  wind: pose({ lean: 0.3, bob: -26, legA: [0.9, 1.6], legB: [-0.6, 1.4], armA: [-0.6, -0.4], armB: [-0.8, -0.3] }),          // dropped low, coiled
  strike: pose({ lean: 0.15, bob: -24, legA: [1.5, 0.05], legB: [-0.3, 1.6], armA: [-1.2, -0.2], armB: [1.3, -0.2] }),      // one leg straight out along the floor
  fire(f) { sfx.whoosh(true); sfx.whoosh(false); dust(f.x, f.y, 16, 2.2); shake = Math.max(shake, 6); },
  step(f, a, dt) {
    if (a.phase !== 'active') { a.poseOverride = null; return false; }
    const k = clamp(a.t / a.move.active, 0, 1);
    a.poseOverride = { ...a.move.strike, turnX: Math.cos(k * Math.PI * 2) };   // the leg goes all the way ROUND him
    if (realRandom() < dt * 60) { const ang = k * Math.PI * 2, lx = Math.cos(ang) * 80 * f.face; dust(f.x + lx, f.y, 2, 1.2); }
    return false;
  } };
// COLTEN EMPTY-HANDED = A BOXER. No kicks, no tricks: every move is a PUNCH, and every punch has a LONG reach - the air
// pressure off his fists carries way past his knuckles (the white speed lines show how far it goes). K = the long
// STRAIGHTS (jab, jab, cross...), J = the HOOKS and BODY SHOTS - and they share one string, like Colby's. The string's
// last hit is a HAYMAKER. Built from boxPunch: reach = how far out from him it hits.
const BOXER = { chainBase: 150, chainGrowth: 0.5 };   // (string hits: light knockback, so the string stays together)
const BOX_POSE = {
  guard:    pose({ lean: 0.1, armA: [0.6, -1.8], armB: [0.4, -1.9], legA: [0.5, 0.4], legB: [-0.5, 0.2] }),
  jab:      pose({ lean: 0.25, armA: [1.6, 0], armB: [0.4, -1.9], legA: [0.6, 0.4], legB: [-0.5, 0.15] }),
  cross:    pose({ lean: 0.38, armA: [0.5, -1.9], armB: [1.65, 0], legA: [0.65, 0.4], legB: [-0.6, 0.1] }),
  hook:     pose({ lean: 0.3, armA: [1.25, -0.95], armB: [0.4, -1.9], legA: [0.6, 0.45], legB: [-0.5, 0.2] }),
  body:     pose({ lean: 0.55, bob: -12, armA: [1.25, 0.15], armB: [0.4, -1.8], legA: [0.95, 0.85], legB: [-0.7, 0.3] }),
  upWind:   pose({ bob: -10, lean: 0.4, armA: [-0.4, -2.0], armB: [0.4, -1.8], legA: [0.75, 1.0], legB: [-0.5, 0.4] }),
  upper:    pose({ bob: 2, lean: -0.15, armA: [2.6, 0.3], armB: [0.4, -1.8], legA: [0.3, 0.2], legB: [-0.4, 0.3] }),
  haymWind: pose({ lean: -0.3, bob: -6, armA: [-1.4, -0.6], armB: [0.5, -1.8], legA: [0.5, 0.6], legB: [-0.7, 0.3] }),
  haymaker: pose({ lean: 0.7, bob: -8, armA: [1.7, 0], armB: [-0.9, -0.8], legA: [1.05, 0.5], legB: [-0.95, 0.1] }),
  airWind:  pose({ lean: -0.15, armA: [0.5, -2.0], armB: [0.3, -1.8], legA: [0.8, 1.6], legB: [0.3, 1.2] }),
  airPunch: pose({ lean: 0.45, armA: [1.65, 0], armB: [-0.6, -1.2], legA: [-0.3, 0.4], legB: [-0.6, 0.3] }),
  backFist: pose({ lean: 0.35, armA: [-1.6, -0.1], armB: [0.4, -1.8], legA: [0.6, 1.4], legB: [0.2, 1.1] }),
  hammer:   pose({ lean: 0.4, armA: [0.25, 0], armB: [0.35, 0], legA: [0.6, 1.4], legB: [0.2, 1.1] }),
  hammerUp: pose({ lean: -0.2, armA: [3.0, 0], armB: [2.8, 0], legA: [0.8, 1.7], legB: [0.4, 1.4] }),
};
// the PUNCH'S REACH, shown: white speed lines shooting out to the end of it, and a puff of air where it ends
// (dir: 1 = out in front, -1 = behind him; ang: tilted down (+) / up (-))
function boxFx(f, reach, y, ang = 0, dir = 1) {
  const ux = Math.cos(ang) * f.face * dir, uy = Math.sin(ang);
  const tx = f.x + ux * reach, ty = f.y + y + uy * reach;
  for (let i = 0; i < 3; i++) {
    const j = (Math.random() - 0.5) * 16;
    particles.push({ x: tx - uy * j, y: ty + ux * j, vx: ux * 500, vy: uy * 500, ang: Math.atan2(uy, ux), len: Math.max(40, (reach - 30) * (0.65 + 0.3 * Math.random())), life: 0.1, max: 0.1, type: 'hitline' });
  }
  particles.push({ x: tx, y: ty, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 10, type: 'impact', rot: Math.random() * Math.PI });
}
// one punch: hits all the way from his fist out to `reach` (only once, however much of that line they're in)
function boxPunch(name, o) {
  const reach = o.reach, y = o.y ?? -68, r = o.r ?? 26, ang = o.ang ?? 0, ux = Math.cos(ang), uy = Math.sin(ang), dir = o.back ? -1 : 1;
  const h = { dmg: o.dmg, base: o.base ?? BOXER.chainBase, growth: o.growth ?? BOXER.chainGrowth, angle: o.kbAngle ?? 45, group: 0 };
  const n = Math.max(2, Math.ceil((reach - 24) / (r * 1.4)));          // (a row of hitboxes, fist to the end of the reach)
  const hitboxes = [];
  for (let i = 0; i < n; i++) { const d = 24 + (reach - r - 24) * (i / (n - 1)); hitboxes.push({ x: dir * d * ux, y: y + d * uy, r, ...h }); }
  const m = { name, startup: o.su, active: o.act ?? 0.07, endlag: o.el, landLag: o.landLag ?? 0.1, boxer: true, hitboxes,
    wind: o.wind || BOX_POSE.guard, strike: o.strike || BOX_POSE.jab,
    fire(f) { boxFx(f, reach, y, ang, dir); sfx.whoosh(!!o.big); if (o.big) shake = Math.max(shake, 5); } };
  for (const k of ['chain', 'charge', 'lunge', 'lungeFriction', 'hop', 'spike', 'windUp', 'impactOnHit']) if (o[k] !== undefined) m[k] = o[k];
  return m;
}
// a punch that hits more than once (the air FLURRY)
function boxFlurry(name, o) {
  const m = boxPunch(name, o), per = o.act / o.hits;
  m.hitboxes = [];
  for (let i = 0; i < o.hits; i++) {
    const last = i === o.hits - 1, y = -66 + (i % 2 ? 10 : -10);
    for (const d of [30, o.reach * 0.5, o.reach - 26]) m.hitboxes.push({ x: d, y, r: 28, dmg: last ? o.lastDmg : o.dmg, base: last ? 340 : 60, growth: last ? 4.6 : 0, angle: last ? 40 : 30, group: i, from: i * per, to: (i + 1) * per });
  }
  m.fire = () => {};
  m.step = (f, a) => { if (a.phase === 'active') { const i = Math.floor(a.t / per); if (i !== a.fl && i < o.hits) { a.fl = i; boxFx(f, o.reach, -66 + (i % 2 ? 10 : -10)); sfx.whoosh(false); } } return false; };
  return m;
}
const COLTEN_BOXING = (() => { const B = BOX_POSE; return {
  // ---- K: THE STRAIGHTS (his longest reach) ----
  p1: boxPunch('Jab', { chain: 1, su: 0.06, el: 0.14, reach: 150, dmg: 4, strike: B.jab }),
  p2: boxPunch('Double Jab', { chain: 2, su: 0.06, el: 0.14, reach: 150, dmg: 4, strike: B.jab }),
  p3: boxPunch('Cross', { chain: 3, su: 0.07, el: 0.16, reach: 160, dmg: 6, base: 170, strike: B.cross }),
  p4: boxPunch('Stepping Jab', { chain: 4, su: 0.06, el: 0.14, reach: 160, dmg: 5, strike: B.jab, lunge: 260, lungeFriction: 0.5 }),
  p5: boxPunch('Cross', { chain: 5, su: 0.07, el: 0.16, reach: 160, dmg: 6, base: 170, strike: B.cross }),
  p6: boxPunch('Long Straight', { chain: 6, su: 0.07, el: 0.16, reach: 170, dmg: 7, base: 180, strike: B.cross }),
  pFinish: boxPunch('Knockout Straight', { chain: CHAIN_LEN, su: 0.12, act: 0.08, el: 0.32, reach: 190, r: 30, dmg: 14, base: 520, growth: 7, kbAngle: 35, wind: B.haymWind, strike: B.cross, big: true, windUp: true, impactOnHit: true }),
  // ---- J: THE HOOKS and BODY SHOTS (a bit shorter than the straights - still long) ----
  k1: boxPunch('Lead Hook', { chain: 1, su: 0.07, el: 0.15, reach: 125, r: 30, dmg: 5, strike: B.hook }),
  k2: boxPunch('Rear Hook', { chain: 2, su: 0.07, el: 0.15, reach: 125, r: 30, dmg: 5, strike: B.hook }),
  k3: boxPunch('Liver Shot', { chain: 3, su: 0.08, el: 0.17, reach: 130, y: -44, r: 30, dmg: 7, base: 170, kbAngle: 30, strike: B.body }),
  k4: boxPunch('Lead Uppercut', { chain: 4, su: 0.08, el: 0.17, reach: 110, y: -80, r: 32, dmg: 6, base: 200, kbAngle: 80, wind: B.upWind, strike: B.upper }),
  k5: boxPunch('Overhand Hook', { chain: 5, su: 0.08, el: 0.17, reach: 130, r: 30, dmg: 7, base: 170, strike: B.hook }),
  k6: boxPunch('Body Blow', { chain: 6, su: 0.08, el: 0.17, reach: 130, y: -44, r: 30, dmg: 7, base: 180, kbAngle: 30, strike: B.body }),
  kFinish: boxPunch('HAYMAKER', { chain: CHAIN_LEN, su: 0.16, act: 0.09, el: 0.36, reach: 170, r: 34, dmg: 17, base: 560, growth: 7.6, kbAngle: 40, wind: B.haymWind, strike: B.haymaker, big: true, windUp: true, impactOnHit: true, lunge: 300, lungeFriction: 0.5 }),
  // ---- the rest of J on the ground ----
  sideGround: boxPunch('Lunging Cross', { su: 0.1, act: 0.08, el: 0.26, reach: 160, dmg: 10, base: 380, growth: 5.5, kbAngle: 38, charge: true, lunge: 650, lungeFriction: 0.5, wind: B.haymWind, strike: B.cross }),
  upGround: boxPunch('Uppercut', { su: 0.1, act: 0.1, el: 0.3, reach: 135, y: -55, ang: -0.6, r: 36, dmg: 11, base: 420, growth: 6, kbAngle: 84, charge: true, wind: B.upWind, strike: B.upper }),
  downGround: boxPunch('Low Body Blow', { su: 0.09, act: 0.08, el: 0.26, reach: 145, y: -34, r: 28, dmg: 9, base: 360, growth: 5, kbAngle: 25, charge: true, strike: B.body }),
  dashAttack: boxPunch('Superman Punch', { su: 0.09, act: 0.1, el: 0.3, reach: 160, dmg: 11, base: 420, growth: 5.5, kbAngle: 40, lunge: 750, lungeFriction: 0.4, hop: 200, wind: B.haymWind, strike: B.haymaker }),
  // ---- K on the ground ----
  sideRanged: boxPunch('Bolo Straight', { su: 0.16, act: 0.08, el: 0.36, reach: 220, r: 30, dmg: 15, base: 520, growth: 7.2, kbAngle: 36, charge: true, lunge: 400, lungeFriction: 0.5, wind: B.haymWind, strike: B.haymaker, big: true, windUp: true }),
  downRanged: boxPunch('Shovel Hook', { su: 0.12, act: 0.1, el: 0.3, reach: 130, y: -50, ang: -0.6, r: 32, dmg: 12, base: 400, growth: 5.4, kbAngle: 65, charge: true, wind: B.haymWind, strike: B.upper }),
  // ---- the AIR ----
  nair: boxFlurry('Air Flurry', { su: 0.06, act: 0.28, el: 0.16, hits: 4, reach: 130, dmg: 2.5, lastDmg: 6, strike: B.airPunch, wind: B.airWind }),
  fair: boxPunch('Air Jab', { su: 0.06, act: 0.07, el: 0.16, reach: 145, dmg: 6, base: 260, growth: 4, kbAngle: 40, wind: B.airWind, strike: B.airPunch }),
  bair: boxPunch('Back Fist', { su: 0.07, act: 0.07, el: 0.18, reach: 135, dmg: 8, base: 340, growth: 5.4, kbAngle: 135, back: true, wind: B.airWind, strike: B.backFist }),
  uair: boxPunch('Sky Uppercut', { su: 0.06, act: 0.1, el: 0.18, reach: 125, y: -70, ang: -1.35, r: 32, dmg: 8, base: 320, growth: 5, kbAngle: 86, wind: B.upWind, strike: B.upper }),
  dair: boxPunch('Hammer Fist', { su: 0.12, act: 0.1, el: 0.22, landLag: 0.14, reach: 110, y: -40, ang: 1.4, r: 30, dmg: 10, base: 380, growth: 5.5, kbAngle: -80, spike: true, wind: B.hammerUp, strike: B.hammer }),
  nairR: boxPunch('Spinning Backfist', { su: 0.08, act: 0.1, el: 0.18, reach: 140, r: 32, dmg: 9, base: 360, growth: 5, kbAngle: 45, wind: B.airWind, strike: B.backFist }),
  fairR: boxPunch('Air Cross', { su: 0.09, act: 0.08, el: 0.2, reach: 170, r: 28, dmg: 10, base: 380, growth: 5.6, kbAngle: 38, wind: B.airWind, strike: B.airPunch, big: true }),
  bairR: boxPunch('Turning Straight', { su: 0.1, act: 0.08, el: 0.22, reach: 165, r: 28, dmg: 12, base: 420, growth: 6, kbAngle: 135, back: true, wind: B.airWind, strike: B.backFist, big: true }),
  dairR: boxPunch('Downward Straight', { su: 0.14, act: 0.09, el: 0.24, landLag: 0.14, reach: 140, y: -50, ang: 1.45, r: 30, dmg: 12, base: 400, growth: 5.8, kbAngle: -82, spike: true, wind: B.hammerUp, strike: B.hammer }),
  // ---- UP K: still his recovery (the knight's heavy rising uppercut) ----
  upRanged: CHARACTERS.COLTEN.bareMoves.upRanged,
}; })();
CHARACTERS.COLTEN.bareMoves = COLTEN_BOXING;
// ---------------- COLTEN: SIDE + I (transformed) - ONE PUNCH (One Punch Man) ----------------
//   EYES  (0.35s) - the camera snaps right in on his face: head down, teeth gritted... and his eyes LIGHT UP gold
//   THE SHOT       - cut to THEM: they've turned round and are looking back up behind them... at HIM - ENORMOUS, a looming
//                    dark-red giant filling the sky behind them, white-hot eyes, his fist pulled back and swelling with red
//   ONE PUNCH      - ONE punch: a GIGANTIC glowing red fist bursts out of his and swallows them whole... and THEN they go
//                    flying, the fist rolling on across the stage behind them. A KO punch.
// Locks on to the nearest enemy close enough (ONE_PUNCH.range). Nobody in range: he throws it at the air.
const ONE_PUNCH = { eyes: 0.35, wind: 0.3, engulf: 0.16, after: 0.5, range: 720, gap: 70, vol: 1.0, reachSpeed: 3800, reachMax: 0.25,   // (reach: the opening dash - perfect blockable)   // QUICK: the punch lands ~0.65s in -
                    // and its clip (colten-one-punch.mp3) STARTS ON THE PUNCH: its opening hit is the impact, and it plays on after
                    giant: { size: 5, back: 250, drop: 260 },     // the GIANT Colten behind them: how big, how far back, how far below the shot his feet are
                    fist: { w: 460, travel: 1500, life: 0.45 },   // the giant fist: how big, how far it flies, how long it's on screen
                    // THE LAUNCH: sends them clean out past the side KO line from about 200% (mid-stage) - before they get control back, so
                    // there's no recovering from it. Below that they can still make it back. Anyone LIGHTER than normal weight is treated as
                    // normal weight for this punch (see onePunchHit) - so nobody goes early; the heavies only get their ordinary extra weight
                    hit: { dmg: 22, base: 360, growth: 9, angle: 30, ultFinal: true, xray: 'RIBS' },   // (was 260 + 6.4 x damage: at 200% everyone just recovered)
                    red: '#ff2a1a', gold: '#ffd84a' };
const ONE_PUNCH_POSE = {
  glare: pose({ lean: 0.35, bob: -10, armA: [0.5, -1.7], armB: [0.3, -1.9], legA: [0.8, 0.6], legB: [-0.7, 0.25] }),       // head down, fists up
  wind:  pose({ lean: -0.3, bob: -12, armA: [-1.5, -0.5], armB: [0.6, -1.7], legA: [0.7, 0.7], legB: [-0.9, 0.3] }),       // fist all the way back
  punch: pose({ lean: 0.85, bob: -14, armA: [1.7, 0], armB: [-1.0, -0.7], legA: [1.2, 0.5], legB: [-1.1, 0.1] }),          // thrown
  look:  pose({ lean: -0.4, bob: -10, armA: [2.3, -0.6], armB: [1.4, -1.2], legA: [0.2, 0.25], legB: [-0.55, 0.45] }),      // THEM: turned round, recoiling, looking up at him
};
// where his head / front fist are - the same skeleton maths as drawFigure (f can be a stand-in: x, y, face, look, transformed, sizeMul)
function onePunchBody(f, pz) {
  const look = f.transformed && f.look && f.look.escanorForm ? escLook(f.look) : (f.look || {}), S = (look.scale || 1) * (f.sizeMul || 1), F = f.face;
  const hipY = -(LEG_UP + LEG_LOW - 1) - (pz.bob || 0) * LEG_SCALE;
  const sh = { x: Math.sin(pz.lean || 0) * TORSO * F, y: hipY - Math.cos(pz.lean || 0) * TORSO };
  const [th, bend] = pz.armA || [0, 0], mid = { x: sh.x + Math.sin(th) * 16 * F, y: sh.y + Math.cos(th) * 16 }, a2 = th - bend;
  const hand = { x: mid.x + Math.sin(a2) * 15 * F, y: mid.y + Math.cos(a2) * 15 };
  return { head: { x: f.x + (sh.x + Math.sin(pz.lean || 0) * NECK * F) * S, y: f.y + (sh.y - NECK) * S }, hand: { x: f.x + hand.x * S, y: f.y + hand.y * S }, S };
}
// THE GIANT: him, enormous, looming up behind them (feet way below the shot, head and fist filling the top of it)
function onePunchGiant(f, a) {
  const v = a.v, F = f.face, bx = v ? a.vx0 : f.x + F * ONE_PUNCH.gap, by = v ? a.vy0 : f.y;
  const g = { x: bx - F * ONE_PUNCH.giant.back, y: by + ONE_PUNCH.giant.drop, face: F, transformed: f.transformed, look: f.look, sizeMul: ONE_PUNCH.giant.size };
  return { ...onePunchBody(g, a.pose), g };
}
// the launch for THIS target: anyone lighter than normal weight flies as if they were normal weight (knockback is divided by
// weight - so this just takes the light ones' extra flight back out). The heavier ones are left as they are.
function onePunchHit(v) {
  const w = ((v.stats && v.stats.weight) || 1) * hypeWeight(v), k = Math.min(1, w);   // (heavier than normal: just their ordinary weight - it used to count three times over)
  return { ...ONE_PUNCH.hit, base: ONE_PUNCH.hit.base * k, growth: ONE_PUNCH.hit.growth * k, noGlassJaw: true };   // (Colbalias's glass jaw doesn't apply either)
}
function startColtenOnePunch(f) {
  const foes = fighters.filter(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.out && !t.dead && !(t.poofT > 0) && Math.hypot(t.x - f.x, t.y - f.y) < ONE_PUNCH.range)
    .sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y));
  const v = foes[0] || null;
  if (v) f.face = Math.sign(v.x - f.x) || f.face;
  // THE OPENING: he DASHES at them - nothing's locked in yet. When he reaches them they can PERFECT BLOCK it (it's
  // stopped, and he's left staggered) or dodge through it (he whiffs). Anything else and it connects: the cutscene.
  f.action = { type: 'cOnePunch', t: 0, ph: v ? 'reach' : 'eyes', v, pose: ONE_PUNCH_POSE.punch, eyes: 0, fist: null, cam: null };
  if (!v) { const B = onePunchBody(f, ONE_PUNCH_POSE.glare); f.action.pose = ONE_PUNCH_POSE.glare; f.action.cam = { x: B.head.x, y: B.head.y + 6, z: 2.8, speed: 22 }; }
  f.vx = f.vy = 0;
  sfx.whoosh(true);
}
// the moment he reaches them: perfect blocked / dodged / CONNECTS (true = connected)
function onePunchContact(f, a, v) {
  const F = f.face, hx = f.x + F * 40, hy = f.y - 62;
  if (isIntangible(v) || (v.action && ['air', 'roll', 'spot'].includes(v.action.type))) {          // DODGED: he whiffs, wide open
    painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'MISSED!', big: false });
    f.action = { type: 'land', t: 0, dur: 0.5 }; return false;
  }
  if (v.shielding && v.shieldAge <= PARRY_WINDOW && parryRoll(v)) {                             // PERFECT BLOCKED: stopped dead, and he staggers
    perfectBlockFx(v, hx, hy);
    painTexts.push({ x: v.x, y: v.y - 140, t: 0.7, max: 0.7, text: 'PERFECT BLOCK!', big: true });
    f.vx = -F * 300; f.action = { type: 'hitstun', t: 0, dur: 0.55 };
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 10);
    return false;
  }
  // CONNECTED: they're locked in
  v.action = { type: 'hitstun', t: 0, dur: 9, opBy: f }; v.vx = v.vy = 0; v.shielding = false;
  a.vx0 = v.x; a.vy0 = v.y;
  burst(hx, hy, [ONE_PUNCH.red, '#ffffff'], 14, 0, Math.PI, 420, { grav: 0 }); sfx.hit(0.6); sfx.parry();
  hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 8);
  const B = onePunchBody(f, ONE_PUNCH_POSE.glare);
  a.ph = 'eyes'; a.t = 0; a.pose = ONE_PUNCH_POSE.glare; a.cam = { x: B.head.x, y: B.head.y + 6, z: 2.8, speed: 22 };
  return true;
}
function stepColtenOnePunch(f, a, dt) {
  const P = ONE_PUNCH, F = f.face, pw = powerOf(f) * (f.ultPower || 1);
  f.vx = 0; f.vy = 0;
  let v = a.v;
  if (v && (!fighters.includes(v) || v.respawnTimer > 0 || v.out)) v = a.v = null;
  if (a.ph !== 'reach') f.invuln = Math.max(f.invuln || 0, 0.1);   // (once it's connected: untouchable till it's done)
  if (a.ph === 'reach') {                                         // THE OPENING DASH (they're still free - see onePunchContact)
    if (!v) { f.action = { type: 'land', t: 0, dur: 0.3 }; return; }
    const tx = v.x - F * P.gap, d = tx - f.x, step = P.reachSpeed * dt;
    f.x += Math.abs(d) <= step ? d : Math.sign(d) * step; f.y = v.ground ? v.y : f.y;
    if (Math.random() < 0.7) ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: P.red });
    if (Math.abs(tx - f.x) < 4 || a.t >= P.reachMax) onePunchContact(f, a, v);
    return;
  }
  if (v && a.ph !== 'fly') {                                      // they're held right where they are
    v.vx = v.vy = 0; v.x = a.vx0; v.y = a.vy0; v.shielding = false;
    if (a.ph === 'frame') { v.face = -F; v.action = { type: 'ultVictim', t: 0, pose: ONE_PUNCH_POSE.look, opBy: f }; }   // (turned round, looking back up at him)
    else if (v.action && v.action.type === 'hitstun' && v.action.opBy === f) v.action.t = 0; else v.action = { type: 'hitstun', t: 0, dur: 9, opBy: f };
  }
  if (a.fist) a.fist.t += dt;
  if (a.ph === 'eyes') {                                          // the close-up: his eyes LIGHT UP
    a.pose = ONE_PUNCH_POSE.glare; a.eyes = clamp((a.t - 0.05) / 0.15, 0, 1);
    const B = onePunchBody(f, a.pose); a.cam = { x: B.head.x, y: B.head.y + 6, z: 2.8, speed: 22 };
    if (a.eyes > 0 && !a.lit) { a.lit = true; sfx.clash(false); shake = Math.max(shake, 6); }
    if (a.t >= P.eyes) {
      a.ph = 'frame'; a.t = 0; a.pose = ONE_PUNCH_POSE.wind; sfx.beam(0.6);
      if (v) { f.x = v.x - F * P.gap; f.y = v.y; f.ground = v.ground; f.onPlatform = v.onPlatform || null; }   // (really, he's right behind them)
    }
    return;
  }
  if (a.ph === 'frame') {                                         // THE SHOT: they look back... and he's ENORMOUS
    const cx = v ? a.vx0 : f.x + F * P.gap, cy = v ? a.vy0 : f.y;
    a.cam = { x: cx - F * 40, y: cy - 150, z: 1.25, speed: 18 };
    shake = Math.max(shake, 2 + 8 * clamp(a.t / P.wind, 0, 1));
    if (!a.fist) { if (a.t < P.wind) return; a.punchT = a.t; }
    if (!a.fist) {                                                // ...ONE PUNCH (and the clip kicks in with it)
      playOnePunchSong(f);
      a.pose = ONE_PUNCH_POSE.punch;
      const G = onePunchGiant(f, a);
      a.fist = { x0: G.hand.x, y: G.hand.y, t: 0 };
      painTexts.push({ x: cx, y: cy - 230, t: 1.2, max: 1.2, text: 'ONE PUNCH!', big: true });
      impactFrame = Math.max(impactFrame, 0.2); impactAt = { x: cx, y: cy - 60, ang: 0, all: true, focus: true, invert: true };
      shake = Math.max(shake, 36); camPunch = 1; hitstop = Math.max(hitstop, 0.14);
      sfx.huge ? sfx.huge() : sfx.slam(); sfx.clash(true); sfx.hit(1);
    }
    if (a.t < a.punchT + P.engulf) return;
    a.ph = 'fly'; a.t = 0; a.pose = ONE_PUNCH_POSE.punch;         // the fist has swallowed them whole - NOW they go
    if (v) {
      v.action = null;
      ultHitCtx = true; knock(v, onePunchHit(v), F, pw, v.x, v.y - 55); ultHitCtx = false;
      for (let q = 0; q < 3; q++) auraWaves.push({ x: v.x, y: v.y - 55, t: -q * 0.05, dur: 0.45, max: 140 + 80 * q, color: q === 1 ? '#ffffff' : P.red });
      burst(v.x, v.y - 55, [P.red, '#ffffff', '#ff8a3c'], 50, F > 0 ? 0 : Math.PI, 0.6, 1500, { grav: 0 });
    }
    if (f.ground) dust(f.x + F * 60, f.y, 30, 3);
    return;
  }
  if (a.ph === 'fly') {                                           // the fist rolls on across the stage and fades
    a.cam = null;
    if (a.t >= P.after) { a.fist = null; f.action = { type: 'land', t: 0, dur: 0.3 }; }
  }
}
// (drawn BEHIND the fighters) HIM - drawn here instead of with everyone else: normal size for the close-up, and in THE
// SHOT a looming dark-red GIANT (the world gone dark red round him) with white-hot eyes
function drawColtenOnePunchBack() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'cOnePunch') continue;
    if (a.ph === 'reach') { drawFigure({ ...figureOf(f), noScythe: true, pose: a.pose }); continue; }   // (the opening dash: nothing's locked in yet - just him, no cutscene)
    if (a.ph === 'eyes') { drawFigure({ ...figureOf(f), noScythe: true, pose: a.pose }); continue; }
    const vb = viewBounds(), fade = a.ph === 'fly' ? 1 - clamp(a.t / ONE_PUNCH.after, 0, 1) : 1;
    ctx.fillStyle = sketch ? `rgba(200,40,30,${0.16 * fade})` : `rgba(30,0,0,${0.78 * fade})`; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120);
    if (!sketch) { const cx = (vb.l + vb.r) / 2, cy = (vb.t + vb.b) / 2, g = ctx.createRadialGradient(cx, cy, 40, cx, cy, (vb.r - vb.l) * 0.7); g.addColorStop(0, `rgba(255,40,20,${0.35 * fade})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120); }
    if (a.ph === 'fly') { drawFigure({ ...figureOf(f), noScythe: true, pose: ONE_PUNCH_POSE.punch }); continue; }
    const G = onePunchGiant(f, a);
    drawFigure({ ...figureOf(f), noScythe: true, x: G.g.x, y: G.g.y, sizeMul: G.g.sizeMul, pose: a.pose }, { tint: sketch ? '#b9a8a8' : '#3a0a0a', alpha: 0.92 });
    const r = 2.4 * G.S;                                           // the eyes: white-hot
    for (const d of [-1, 1]) {
      const ex = G.head.x + f.face * (3.5 + d * 3.2) * G.S, ey = G.head.y - 1.5 * G.S;
      ctx.save();
      if (!sketch) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 4); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, 'rgba(255,120,90,0.5)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, r * 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(ex, ey, r * 1.3, r * 0.6, f.face * 0.25, 0, Math.PI * 2); ctx.fill();
      if (sketch) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.restore();
    }
    if (!a.fist) {                                                 // red power swelling in the giant's fist
      const k = clamp(a.t / ONE_PUNCH.wind, 0, 1), rr = (30 + 70 * k) * (1 + 0.08 * Math.sin(time * 40));
      ctx.save();
      if (!sketch) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(G.hand.x, G.hand.y, 0, G.hand.x, G.hand.y, rr * 2); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.3, 'rgba(255,60,30,0.7)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(G.hand.x, G.hand.y, rr * 2, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.strokeStyle = MARKERS[0]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(G.hand.x, G.hand.y, rr * 0.6, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
  }
}
// one GIGANTIC fist (x = its front), facing `dir`, w = its height: a glowing red fist with a blurred arm streaking behind it
function drawGiantFist(x, y, w, dir, al, pal) {   // (pal: another colour scheme - Colby's God of Combat)
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  if (!sketch) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(-w * 0.3, 0, w * 0.2, -w * 0.3, 0, w * 1.6);
    const gl = pal ? pal.glow : [255, 90, 60];
    g.addColorStop(0, `rgba(${gl[0]},${gl[1]},${gl[2]},${0.65 * al})`); g.addColorStop(1, `rgba(${gl[0]},${gl[1]},${gl[2]},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-w * 0.3, 0, w * 1.6, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 14; k++) {                                 // speed lines blowing back off it
      const yy = (hash(k * 7.1) - 0.5) * w * 1.2, len = w * (1.5 + 2 * hash(k + 3));
      ctx.fillStyle = pal ? `rgba(${pal.lines[0]},${pal.lines[1]},${pal.lines[2]},${0.35 * al})` : `rgba(255,${120 + 100 * hash(k)},${80 * hash(k + 9)},${0.35 * al})`; ctx.fillRect(-w * 0.4 - len, yy, len, 3 + 5 * hash(k + 1));
    }
  }
  ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over';
  const col = sketch ? MARKERS[0] : pal ? pal.col : '#e8241a';
  ctx.strokeStyle = sketch ? INK : pal ? pal.edge : '#4a0600'; ctx.lineWidth = Math.max(2, w * 0.03); ctx.lineJoin = 'round';
  const arm = ctx.createLinearGradient(-w * 3, 0, -w * 0.3, 0);   // the forearm, fading into a blur behind
  arm.addColorStop(0, pal ? 'rgba(240,236,230,0)' : 'rgba(232,40,20,0)'); arm.addColorStop(1, col);
  ctx.fillStyle = arm; ctx.fillRect(-w * 3, -w * 0.3, w * 2.75, w * 0.6);
  ctx.fillStyle = col;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w * 0.55, -w * 0.48, w * 0.62, w * 0.96, w * 0.22); else ctx.rect(-w * 0.55, -w * 0.48, w * 0.62, w * 0.96); ctx.fill(); ctx.stroke();   // the fist
  for (let j = 0; j < 4; j++) {                                    // four knuckles, front edge
    const ky = -w * 0.36 + j * w * 0.24;
    ctx.beginPath(); ctx.ellipse(w * 0.02, ky, w * 0.12, w * 0.115, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-w * 0.12, -w * 0.48); ctx.lineTo(-w * 0.12, w * 0.48); ctx.stroke();   // the fold of the fingers
  ctx.beginPath(); ctx.ellipse(-w * 0.32, w * 0.36, w * 0.24, w * 0.11, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // the thumb, under
  if (!sketch) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${0.35 * al})`; ctx.beginPath(); ctx.ellipse(-w * 0.2, -w * 0.1, w * 0.3, w * 0.22, 0, 0, Math.PI * 2); ctx.fill(); }   // white-hot core
  ctx.restore();
}
// (drawn IN FRONT) his glowing eyes in the close-up, and THE FIST (in front of them: it swallows them whole)
function drawColtenOnePunch() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'cOnePunch') continue;
    if (a.ph === 'eyes' && a.eyes > 0) {
      const B = onePunchBody(f, a.pose || ONE_PUNCH_POSE.glare), r = 2.6 * B.S;
      for (const d of [-1, 1]) {
        const ex = B.head.x + f.face * (3.5 + d * 3.2) * B.S, ey = B.head.y - 1.5 * B.S;
        ctx.save();
        if (!sketch) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 5 * a.eyes); g.addColorStop(0, 'rgba(255,240,150,0.95)'); g.addColorStop(1, 'rgba(255,200,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, r * 5 * a.eyes, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = sketch ? '#f29a1f' : ONE_PUNCH.gold; ctx.beginPath(); ctx.arc(ex, ey, r * a.eyes, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    if (a.fist) {                                                  // THE FIST: out of the giant's hand, through them, on across the stage
      const P = ONE_PUNCH.fist, k = clamp(a.fist.t / P.life, 0, 1), e = 1 - Math.pow(1 - k, 3);
      const x = a.fist.x0 + f.face * (P.w * 0.3 + P.travel * e), y = lerp(a.fist.y, (a.v ? a.vy0 : a.fist.y) - 60, Math.min(1, k * 3)), w = P.w * (0.7 + 0.4 * Math.min(1, k * 4));
      drawGiantFist(x, y, w, f.face, 1 - k * k);
    }
  }
}
// ---------------- COLBY: ULTIMATE - GOD OF COMBAT (a shot-for-shot remake of Combat Gods, 5:05 - 5:19) ----------------
// NOTE: the scene itself is now in 3D, in 78-god-of-combat-3d.js (what happens in it, and how it's drawn). What's here is the dash that
// catches them, the launch at the end, and the older flat scene described below, which that file replaces.
// Bare-handed (the scythe is put away for it). He flashes in at the nearest foe (they can still PERFECT BLOCK it, or dodge
// through it) - and if it connects, the whole match stops to watch, timed to the clip's own audio
// (sounds/battle/colby-combat-gods.wav - 5:05 to 5:19.5 of it), seconds in:
//   0 - 1.5    he broods, head down... "I'VE HAD ENOUGH!" (0.23, the first beat) - a cyan flash runs round him - close on his eyes, lit cyan
//   1.5 - 3.05 cut to THEM alone (the first punch lands at 2.11) - he RAMS in out of nowhere; they crumple; they come back swinging, he KICKS them away
//   3.05 - 5.85 the BLITZ: he blasts straight through them, cyan beams tearing across the screen; they swing, he ducks
//              and flips them; a trade of punches; he blinks behind them as a cyan after-image
//   5.85 - 6.85 he glows WHITE (a lens flare) - an inverted frame, a BLACK SPHERE of impact - an orange aura bursts round
//              him - cyan slashes rain down
//   6.85 - 9.1 hard cuts to BLACK (white ink fighters, brush strokes) between shots of them flung through the dark
//   9.1 - 10.06 they're popped up into the air, tumbling, still taking hits - then THE FINAL PUNCH (10.06)
//   THE FINAL PUNCH, from THREE ANGLES - (1) his GIANT FIST driving at the camera; (2) wide, the whole world smearing as he
//              leaps; (3) from the side: fist meets them, a shockwave and a lens flare...
//   11.2 - 12.2 ...and right in on THEIR face as it lands: a negative frame, the skull - then the X-RAY. They're blasted
//              away HORIZONTALLY.
const RG = { range: 760, gap: 70, reachSpeed: 4200, reachMax: 0.24, dash: { wind: 0.1, v: 2100, time: 0.28, r: 58, miss: 0.55 },   // (dash: the DASH CATCH that starts it)
             perHit: 1.5, end: 99, songLen: 14.5,   // (it ends on the final beat)
             hit: { dmg: 16, base: -450, growth: 8, angle: 4, ultFinal: true, noXray: true, noGlassJaw: true, noLuck: true }, heavy: 40, far: 1.31, ring: 0.79, up: [0.79, 0.97],   // (the last hit: FLAT - straight across the stage. From mid-stage it KOs from 180% - the heavyweights (HEAVY_Z) from 220% - counting from when the ult starts. See rgHit)
             src: 'sounds/battle/colby-combat-gods.wav', from: 0, vol: 1.0,   // (the clip's audio, 5:05 - 5:19.5)
             cyan: '#5fe3ff', white: '#eafcff', gold: '#ffd84a', orange: '#ff9a2a',
             words: ['衝撃', '連撃', '破壊', '神速'] };   // (the ink cards' words: IMPACT / BARRAGE / DESTRUCTION / GODSPEED)
const RG_P = {   // him - bare hands
  brood:  pose({ lean: 0.34, bob: -3, armA: [0.15, -0.2], armB: [-0.1, -0.25], legA: [0.25, 0.1], legB: [-0.25, 0.1] }),
  ignite: pose({ lean: 0.12, bob: -10, armA: [0.5, -1.2], armB: [-0.4, -1.3], legA: [0.55, 0.5], legB: [-0.55, 0.5] }),
  ready:  pose({ lean: 0.2, bob: -12, armA: [1.1, -1.6], armB: [0.7, -1.8], legA: [0.8, 0.6], legB: [-0.7, 0.4] }),
  dash:   pose({ lean: 0.95, bob: -14, armA: [1.65, 0], armB: [-1.3, -0.3], legA: [1.3, 0.4], legB: [-1.3, 0.15] }),
  kick:   pose({ lean: -0.4, bob: -6, armA: [-0.7, -1.1], armB: [0.8, -1.4], legA: [1.75, 0.05], legB: [-0.25, 0.35] }),
  duck:   pose({ lean: 0.55, bob: -28, armA: [0.9, -1.6], armB: [0.5, -1.8], legA: [1.1, 1.4], legB: [-0.9, 1.2] }),
  upper:  pose({ lean: -0.2, bob: -8, armA: [2.9, -0.2], armB: [-0.8, -0.8], legA: [0.6, 0.3], legB: [-0.9, 0.2] }),
  punch:  ONE_PUNCH_POSE.punch, wind: ONE_PUNCH_POSE.wind,
  crouch: pose({ lean: 0.45, bob: -26, armA: [1.3, -0.4], armB: [-0.9, -0.5], legA: [1.0, 1.3], legB: [-1.0, 1.1] }),
  kwind:  pose({ lean: -0.15, bob: -10, armA: [0.7, -1.5], armB: [-0.5, -1.4], legA: [1.5, 2.3], legB: [-0.3, 0.3] }),   // (the kick CHAMBERED - knee up, ready to snap out)
  fly:    pose({ lean: 1.15, bob: -8, armA: [1.75, 0], armB: [-1.6, 0.2], legA: [-0.9, 0.4], legB: [-1.3, 0.6] }),
};
const RG_V = {   // them
  stand:  pose({ lean: 0.05, bob: -2, armA: [0.35, -0.5], armB: [-0.25, -0.5], legA: [0.35, 0.1], legB: [-0.35, 0.1] }),
  recoil: pose({ lean: -0.5, bob: -2, armA: [2.4, -0.5], armB: [1.8, -0.9], legA: [0.5, 0.3], legB: [-0.4, 0.6] }),
  arch:   pose({ lean: -0.6, bob: -6, armA: [2.6, -0.3], armB: [2.1, -0.6], legA: [0.6, 0.4], legB: [-0.3, 0.7] }),
  bent:   pose({ lean: 0.75, bob: -10, armA: [0.6, -1.2], armB: [0.2, -1.4], legA: [0.6, 0.9], legB: [-0.5, 0.7] }),
  twist:  pose({ lean: -0.2, bob: -6, armA: [-1.4, 0.6], armB: [2.6, -0.3], legA: [0.9, 0.4], legB: [-0.2, 0.9] }),
  down:   pose({ lean: 1.35, bob: -34, armA: [1.6, 0.3], armB: [1.2, 0.6], legA: [1.4, 1.6], legB: [-0.4, 1.7] }),
  lunge:  pose({ lean: 0.7, bob: -10, armA: [1.7, -0.1], armB: [-0.9, -0.5], legA: [1.2, 0.4], legB: [-1.1, 0.2] }),
  tumble: pose({ lean: -0.5, bob: 0, armA: [2.6, -0.4], armB: [-2.4, 0.5], legA: [1.4, 0.8], legB: [-0.6, 1.2] }),   // (leaned back a little - was -1.25, nearly flat)
};
// HOW THEY TAKE EACH HIT: it depends on WHAT hit them and WHICH SIDE it came from. They SNAP into it in a couple of frames, hang
// on it a moment, then go loose - arms and legs swinging on after the body, dying down - till the next one rips them out of it.
// [lean, armA, armB, legA, legB, spin] - spin: how far the hit turns the whole body over (+ = the way it's going). Never a full flip.
const RG_REACT = {
  front: { punch: [-0.8, [1.5, -0.4], [0.9, -0.7], [0.95, 0.3], [0.25, 0.7], 0.28],      // in the FACE: head and chest whipped back, arms left behind
           dash:  [1.0, [1.95, -0.1], [1.6, -0.15], [1.4, 0.25], [1.05, 0.3], -0.12],     // in the GUT: folded in half round it
           kick:  [0.5, [-1.2, 0.5], [2.4, -0.5], [1.6, 0.9], [-0.9, 1.1], 0.5],          // in the RIBS: thrown sideways, everything flying
           upper: [-1.0, [-0.55, 0.2], [-1.0, 0.1], [0.3, 0.15], [-0.25, 0.4], 0.3],      // on the CHIN: head snapped back, arms trailing under them
           big:   [-0.65, [2.3, 0], [-2.1, 0.1], [1.15, 0.2], [-0.95, 0.4], 0.7] },       // blown wide open
  back:  { punch: [0.4, [-1.7, 0.3], [-2.2, 0.4], [-0.3, 0.9], [-0.9, 1.0], 0.3],         // between the shoulders: chest shoved out, arms dragged behind
           dash:  [-0.7, [2.7, -0.4], [2.1, -0.2], [-0.5, 1.1], [-0.95, 1.2], -0.15],     // in the SPINE: bent backwards round it
           kick:  [0.85, [2.2, -0.2], [-1.5, 0.3], [0.35, 1.4], [-1.1, 0.4], 0.5],        // pitched over forwards
           upper: [-0.45, [-0.8, 0.2], [0.6, -0.2], [0.55, 1.2], [0.1, 1.3], -0.25],      // scooped up off his fist, knees tucked
           big:   [0.55, [-2.3, 0.1], [2.4, 0], [0.7, 0.9], [-1.2, 0.3], 0.65] },
  limp:  { front: [-0.62, [-0.9, 0.25], [1.3, -0.4], [1.0, 0.75], [0.35, 1.05], 0], back: [0.7, [1.3, -0.3], [0.5, -0.2], [0.2, 0.95], [-0.55, 1.2], 0] },   // (hanging loose: slumped back / slumped forward)
};
const rgPoseOf = q => pose({ lean: q[0], bob: -4, armA: q[1], armB: q[2], legA: q[3], legB: q[4], spin: q[5] });
// the reaction `t` s after the hit. dir: the way the hit went; from: the pose they were in when it landed; air: off the floor
function rgReact(kind, side, t, dir, from, air) {
  const X = rgPoseOf(RG_REACT[side][kind]), L = rgPoseOf(RG_REACT.limp[side]);
  if (!air) { L.lean *= 0.45; X.legA = [0.75, 0.45]; X.legB = [-0.6, 0.55]; L.legA = [0.5, 0.35]; L.legB = [-0.5, 0.45]; X.spin *= 0.2; X.bob = -9; }   // (on their feet: they stagger)
  else { X.spin *= 1.15; }
  X.spin *= dir; L.spin = X.spin * 0.6 + (air ? 0.18 * dir : 0);
  const p = lerpPose(X, L, rgSmooth(clamp((t - 0.05) / 0.32, 0, 1)));
  const w = 0.5 * Math.exp(-2.8 * t) * clamp((t - 0.04) / 0.05, 0, 1), sw = (ph, m) => w * m * Math.sin(t * 19 - ph);   // (the limbs swing on past, each a bit behind the last)
  p.lean += sw(0, side === 'front' ? 0.35 : -0.35); p.spin += sw(0.4, 0.2) * dir * (air ? 1 : 0.2);
  p.armA = [p.armA[0] + sw(0.7, 1.3), p.armA[1] + sw(1.5, 0.9)]; p.armB = [p.armB[0] - sw(1.1, 1.3), p.armB[1] + sw(1.9, 0.9)];
  const lk = air ? 1 : 0.35; p.legA = [p.legA[0] + sw(1.3, 0.8 * lk), p.legA[1] + sw(2.1, 0.6 * lk)]; p.legB = [p.legB[0] - sw(1.6, 0.8 * lk), p.legB[1] + sw(2.4, 0.6 * lk)];
  return t < 0.035 && from ? lerpPose(from, p, easeOut(clamp(t / 0.035, 0, 1))) : p;
}
const rgFlipPose = p => { const m = l => [-l[0], -l[1]]; return { ...p, lean: -p.lean, armA: m(p.armA), armB: m(p.armB), legA: m(p.legA), legB: m(p.legB) }; };   // (the same shape, seen from the other facing)
// before the first punch: he was RIGHT THERE... fists coming up, looking about for him - and a flinch as he arrives
function rgWary(T) {
  const up = rgSmooth(clamp((T - 1.5) / 0.25, 0, 1)), fl = rgSmooth(clamp((T - 2.0) / 0.1, 0, 1)), b = Math.sin(T * 13);
  const g = pose({ lean: 0.14 + 0.09 * b, bob: -8 - 2 * b, armA: [0.95 + 0.1 * b, -1.6], armB: [0.55 - 0.1 * b, -1.75], legA: [0.6, 0.45], legB: [-0.55, 0.4] });
  return lerpPose(lerpPose(RG_V.stand, g, up), pose({ lean: -0.35, bob: -12, armA: [1.7, -1.3], armB: [1.3, -1.6], legA: [0.75, 0.5], legB: [-0.4, 0.75] }), fl);
}
// THE SHOTS. x: along the line he attacks in (0 = where they were; he starts on the minus side), y: up off their floor.
// c / v = [x0, y0, x1, y1, pose, face (+1 = facing the way he attacked), (switch at), (2nd pose)]; mv / vmv = the part of
// the shot the move takes; cam = [on ('C' him, 'V' them, 'M' between, 'H' his head, or an x), lift, zoom]; ev = [[at, what]]
const RG_COMBO_AT = 1.82;   // (the combo starts: he's gone - the first punch lands on the first big thump in the audio, 2.11)
const RG_SHOTS = [
  { at: 0.00, c: [-520, 0, -520, 0, 'brood', 1], v: [0, 0, 0, 0, 'stand', -1], cam: ['C', 70, 2.1] },
  { at: 0.23, c: [-520, 0, -520, 0, 'ignite', 1], v: [0, 0, 0, 0, 'stand', -1], cam: ['C', 75, 2.3], outline: 1, caption: 1, ev: [[0, 'ignite']] },   // ("I'VE HAD ENOUGH!" - on the FIRST BEAT of the music, 0.23)
  { at: 1.15, c: [-520, 0, -520, 0, 'ignite', 1], v: [0, 0, 0, 0, 'stand', -1], cam: ['H', 0, 3.1], eyes: 1, ev: [[0.05, 'eyes']] },
  { at: 1.50, c: [-560, 0, -560, 0, 'ready', 1], v: [0, 0, 0, 0, 'wary', -1], cam: ['V', 75, 1.8] },
  { at: RG_COMBO_AT, combo: 1 },                                           // THE COMBO - continuous, every hit on a beat of the music (RG_BEATS)
  { at: 6.02, combo: 1, screen: 'sphere' },
  { at: 6.20, combo: 1, dome: 1 },
  { at: 6.71, combo: 1, screen: 'ink', ink: 0, ev: [[0.38, 'word']] },
  { at: 7.00, combo: 1, dark: 1 },
  { at: 7.42, combo: 1, screen: 'ink', ink: 1, ev: [[0.38, 'word']] },
  { at: 7.67, combo: 1 },
  { at: 8.42, combo: 1, screen: 'ink', ink: 2, ev: [[0.38, 'word']] },
  { at: 8.67, combo: 1, dark: 1 },
  { at: 8.96, combo: 1, screen: 'ink', ink: 3, ev: [[0.38, 'word']] },
  { at: 9.25, combo: 1, aura: 1 },
];
// THE INK CARDS, ANIMATED (see drawReaperGodScreen): each card's strikes - one per hit in the clip that falls inside it -
// and where everyone is at time T. kinds: what he throws on each hit, card by card (punch / kick / upper)
const RG_INK = {
  kinds: [['kick', 'punch'], ['upper'], ['punch', 'punch', 'kick'], ['kick', 'upper']],
  wind: { punch: 'wind', kick: 'kwind', upper: 'crouch' },
  hits(i, at) {                                                     // the onsets from the start of this card to the next shot
    const n = RG_SHOTS.find(q => q.at > at + 0.001), end = n ? n.at : at + 0.3;
    return RG_ONSETS.filter(t => t >= at - 0.001 && t < end - 0.001);
  },
  last(H, T) { let j = -1; while (j + 1 < H.length && H[j + 1] <= T) j++; return j; },
  at(i, H, T, dir, sx, sy) {
    const K = this.kinds[i], j = this.last(H, T), kind = n => K[Math.min(n, K.length - 1)];
    let push = 0, lift = 0;                                         // THEM: shoved back by every hit so far (lifted by the uppercuts)
    for (let q = 0; q <= j; q++) { const e = easeOut(clamp((T - H[q]) / 0.14, 0, 1)); push += 55 * e; if (kind(q) === 'upper') lift += 90 * e; }
    const vx = sx + dir * (70 + push), vy = sy - lift;
    const air = q => q >= 0 && (lift > 0 || kind(q) !== 'punch');
    const was = j > 0 ? rgReact(kind(j - 1), 'front', H[j] - H[j - 1], dir, null, air(j - 1)) : RG_V.stand;
    const vp = j < 0 ? RG_V.stand : rgReact(kind(j), 'front', T - H[j], dir, was, air(j));
    // HIM: on a hit - the strike, right up against them; then winding back for the next one, and SNAPPING into it on its sound
    const gapOf = k => k === 'kick' ? 150 : 128;
    let cp, cx, cy = sy;
    if (j < 0) { cp = RG_P[this.wind[kind(0)]]; cx = vx - dir * (gapOf(kind(0)) + 40); }
    else {
      const k0 = kind(j), tn = H[j + 1], hold = 0.05, t = T - H[j];
      const strike = k0 === 'upper' ? RG_P.upper : RG_P[k0];
      if (tn === undefined || t < hold) {                           // (the follow-through - he keeps driving through them)
        cp = strike; cx = vx - dir * gapOf(k0) + dir * 14 * Math.min(1, t / 0.2); cy = sy - (k0 === 'upper' ? lift * 0.6 : 0);
      } else {
        const k1 = kind(j + 1), u = clamp((t - hold) / Math.max(0.02, tn - H[j] - hold - 0.015), 0, 1), w = RG_P[this.wind[k1]];
        cp = lerpPose(strike, w, easeOut(u)); cx = vx - dir * (gapOf(k1) + 26 * Math.sin(u * Math.PI * 0.5)); cy = sy - (k0 === 'upper' ? lift * 0.6 * (1 - u) : 0);
      }
    }
    return { vx, vy, vp, cx, cy, cp };
  },
};

// THE COMBO: every beat is a hit (or a CLASH - they trade blows first) landing exactly on a hit in the music (found by
// onset analysis of the clip's audio). Between beats he holds his follow-through for a moment, then SPEED-BLITZES along a
// curve round them to arrive on the next beat; they only move when they're hit - and every hit lifts them higher.
// (EVERY hit in the clip's audio from 2.11s to the FINAL PUNCH at 10.06s - an onset analysis of
// sounds/battle/colby-combat-gods.wav)
const RG_ONSETS = [2.11, 2.35, 2.60, 2.72, 2.79, 3.00, 3.17, 3.26, 3.44, 3.80, 3.89, 4.13, 4.31, 4.43, 4.80, 4.96, 5.26, 5.41, 5.55, 5.74, 6.02, 6.35, 6.43,
  6.71, 6.92, 7.02, 7.17, 7.42, 7.67, 7.81, 7.88, 8.34, 8.42, 8.51, 8.59, 8.67, 8.89, 8.96, 9.18, 9.39, 9.46, 9.56, 10.06];
const RG_CLASH = new Set([2.14, 2.60, 3.17]);                     // (the trade at the start: fist meets fist)
const RG_BIG = new Set([4.80, 6.02, 7.67, 8.96]);
const RG_POSES = ['punch', 'kick', 'upper', 'punch', 'dash', 'kick'];
// THE FLURRY (4.96 - 5.55): a run of hits in the clip's audio right after the big one at 4.80 - he stays RIGHT ON THEM for it,
// a punch / uppercut / punch / kick string, no vanishing between them (it used to be a gap where you only heard the hits)
const RG_FLURRY = new Map([[4.96, 'punch'], [5.26, 'upper'], [5.41, 'punch'], [5.55, 'kick']]);
const RG_COMBO = (() => {
  const B = RG_ONSETS.map((t, i) => ({ t, pose: i === 0 ? 'dash' : i === RG_ONSETS.length - 1 ? 'punch' : RG_FLURRY.get(t) || RG_POSES[i % RG_POSES.length], flurry: RG_FLURRY.has(t),
    type: i === RG_ONSETS.length - 1 ? 'final' : t === 6.35 ? 'dome' : RG_CLASH.has(t) ? 'clash' : RG_BIG.has(t) ? 'big' : 'hit' }));
  let x = 0, h = 0, prev = -1;
  B.forEach((b, i) => {
    if (b.t > 3.7) h = Math.min(300, h + (b.type === 'big' ? 20 : b.flurry ? 4 : 8));   // (from the uppercut on, EVERY hit lifts them higher)
    b.vx = x; b.vy = h;
    const dir = b.flurry ? prev : -prev;                            // (he switches sides EVERY hit - in front, behind, in front... - except in the flurry)
    b.dir = dir; b.over = i % 2 === 0;
    // THEM: which way they're turned. On the floor they face him; up in the air they CAN'T keep up - so he hits them in the front,
    // then the back, then the front... till a kick or a big one spins them round
    b.vf = i === 0 || b.t < 3.7 || b.type !== 'hit' || b.pose === 'kick' ? -dir : B[i - 1].vf;
    b.side = b.vf === -dir ? 'front' : 'back';
    b.kind = b.type === 'big' || b.type === 'dome' ? 'big' : b.pose;
    b.elev = [0.15, 0.7, -0.35, 0.45, 0.05, 0.95, -0.2][i % 7];      // (the angle he comes flying in from: level, from above, from below...)
    b.cx = x - dir * (b.type === 'clash' ? 64 : 54);
    b.cy = Math.max(0, h - (b.pose === 'upper' ? 30 : b.pose === 'kick' ? 8 : 0));
    x += dir * (b.type === 'clash' ? 22 : b.flurry ? 14 : b.type === 'hit' || b.type === 'dome' ? 30 : 70);
    x = Math.max(-40, Math.min(320, x)); prev = dir;   // (clamp is not defined yet here)
  });
  return { B, end: { x, y: 360 } };
})();
// THE FINAL PUNCH'S WIND-UP: he reappears `back` px off them, coils for `coil` s (fist drawn back, the ki pouring into it,
// the camera pushing in), then crosses the gap in `snap` s - and the hit: the world frozen for `freeze` s - an IMPACT FRAME
// for `frame` s of it, then a white-out - and shockwaves
const RG_FIN = { back: 210, lift: 16, coil: 0.3, snap: 0.05, freeze: 0.2, frame: 0.1 };
const rgSmooth = k => k * k * (3 - 2 * k);
const rgBez = (p0, p1, p2, u) => (1 - u) * (1 - u) * p0 + 2 * (1 - u) * u * p1 + u * u * p2;
// their pose at time T, `i` = the last hit that landed (from the clock alone - the same on every computer)
function rgVictimPose(i, T, deep = true) {
  const { B } = RG_COMBO, b = B[i], n = B[i + 1], t = T - b.t, air = b.vy > 8;
  let from = null;
  if (deep) { from = i > 0 ? rgVictimPose(i - 1, b.t, false) : rgWary(b.t); if (i > 0 && B[i - 1].vf !== b.vf) from = rgFlipPose(from); }
  let p;
  if (b.type === 'clash') {                                         // fist met fist: their arm's knocked back off it
    p = lerpPose(pose({ lean: -0.4, bob: -6, armA: [2.5, -0.9], armB: [0.3, -1.6], legA: [0.7, 0.3], legB: [-0.5, 0.65] }), RG_V.stand, rgSmooth(clamp((t - 0.05) / 0.3, 0, 1)));
    if (from && t < 0.035) p = lerpPose(from, p, easeOut(t / 0.035));
  } else p = rgReact(b.kind, b.side, t, b.dir, from, air);
  if (n && n.type === 'clash') {                                    // THEY SWING BACK: fist drawn, then thrown to meet his
    const k = clamp(t / (n.t - b.t), 0, 1);
    p = lerpPose(p, ONE_PUNCH_POSE.wind, rgSmooth(clamp((k - 0.25) / 0.35, 0, 1))); p = lerpPose(p, RG_V.lunge, easeOut(clamp((k - 0.68) / 0.27, 0, 1)));
  }
  if (n && n.type === 'final') {                                    // he's coiled right there - they see it coming: curling up, arms dragged up in front of them, shaking
    const c = rgSmooth(clamp((T - (n.t - RG_FIN.coil - RG_FIN.snap)) / 0.22, 0, 1)), sh = 0.06 * c;
    if (c > 0 && b.vf === n.dir) p = rgFlipPose(p);                 // (twisting round to face him, if he's behind them - see rgComboPos)
    p = lerpPose(p, pose({ lean: 0.2 + sh * Math.sin(T * 71), bob: -4, armA: [1.75 + sh * Math.sin(T * 83), -1.5], armB: [1.35 + sh * Math.sin(T * 77 + 1), -1.7], legA: [1.15, 1.5], legB: [0.6, 1.6], spin: -0.12 * n.dir }), c);
  }
  return p;
}
// where everyone is at time T of the combo (x along his attack line, y = height off the floor)
function rgComboPos(T) {
  const { B, end } = RG_COMBO;
  let i = -1; while (i + 1 < B.length && B[i + 1].t <= T) i++;
  const b = B[i], n = B[i + 1], R = {};
  if (i < 0) { R.vx = 0; R.vy = 0; R.vpose = rgWary(T); }
  else {                                                            // THEM: knocked on from the last hit, slowing (or lunging back in to trade)
    const t1 = n ? n.t : b.t + 0.3, k = clamp((T - b.t) / (t1 - b.t), 0, 1), nx = n ? n.vx : end.x, ny = n ? n.vy : end.y;
    const m = n && n.type === 'clash' ? rgSmooth(k) : easeOut(k);
    R.vx = lerp(b.vx, nx, m); R.vy = lerp(b.vy, ny, m);
    R.vpose = rgVictimPose(i, T); R.vface = n && n.type === 'final' && T > n.t - RG_FIN.coil - RG_FIN.snap ? -n.dir : b.vf;
    if (b.type !== 'clash' && n) {                                  // JOLTED: they jump off the hit the way it went (an uppercut: up; and back to the line by the next beat)
      const j = Math.sin(Math.PI * Math.sqrt(k)) * Math.min(1, (t1 - b.t) / 0.25) * (b.kind === 'big' ? 1.6 : 1);
      if (b.pose === 'upper') R.vy += 34 * j; else { R.vx += b.dir * 24 * j; if (R.vy > 8) R.vy += [8, -10, 14][i % 3] * j; }
    }
  }
  // HIM: every hit he CARRIES THROUGH, VANISHES, reappears FAR AWAY (on the other side - level, above, below) and FLIES straight
  // back in at them, landing the next hit right on the beat
  const t0 = i < 0 ? RG_COMBO_AT : b.t;
  if (!n) { R.cx = b.cx; R.cy = b.cy; R.cpose = RG_P[b.pose]; R.cface = b.dir; R.phase = 'follow'; }
  else {
    const d = n.t - t0, follow = i < 0 ? 0 : Math.min(0.06, d * 0.3), fin = n.type === 'final';
    const rush = Math.min(Math.max(0.05, d * 0.55), i < 0 ? 0.24 : 0.16);
    const FIN = RG_FIN, coilX = n.cx - n.dir * FIN.back, coilY = n.cy + FIN.lift, tCoil = n.t - FIN.coil - FIN.snap, tSnap = n.t - FIN.snap;
    const tRush = n.t - rush, dist = Math.max(110, Math.min(400, d * 2600));
    let e = n.elev; if (n.cy + Math.sin(e) * dist < 0) e = Math.asin(Math.max(-1, -n.cy / dist));   // (never from under the floor)
    const fx = i < 0 ? -560 : n.cx - n.dir * Math.cos(e) * dist, fy = i < 0 ? 0 : Math.max(0, n.cy + Math.sin(e) * dist);
    if (i >= 0 && n.flurry) {                                       // THE FLURRY: he stays right on them - a blur of fists, no vanishing
      const u = clamp((T - t0) / d, 0, 1);
      R.cx = lerp(b.cx, n.cx, rgSmooth(u)); R.cy = lerp(b.cy, n.cy, rgSmooth(u));
      R.cpose = u < 0.5 ? RG_P.ready : RG_P[n.pose]; R.cface = n.dir; R.phase = 'follow'; R.moving = true;
    } else if (i >= 0 && fin && T >= tCoil) {                       // THE FINAL PUNCH: he's THERE - coiled, fist drawn back, shaking with it...
      if (T < tSnap) {
        const c = (T - tCoil) / FIN.coil, sh = 1.5 + 4 * c;
        R.cx = coilX - n.dir * 14 * easeOut(c) + (hash(Math.floor(T * 90)) - 0.5) * sh; R.cy = coilY + (hash(Math.floor(T * 90) + 7) - 0.5) * sh;
        R.cpose = c < 0.25 ? lerpPose(RG_P.ready, RG_P.wind, c / 0.25) : RG_P.wind; R.cface = n.dir; R.phase = 'coil'; R.coil = c;
      } else {                                                      // ...then GONE through the space between in a couple of frames
        const u = clamp((T - tSnap) / FIN.snap, 0, 1);
        R.cx = lerp(coilX - n.dir * 14, n.cx, u * u); R.cy = lerp(coilY, n.cy, u);
        R.cpose = u < 0.5 ? RG_P.dash : RG_P[n.pose]; R.cface = n.dir; R.phase = 'snap'; R.moving = true; R.snap = u;
      }
    } else if (i >= 0 && T < t0 + follow) {                         // carrying through the hit
      const u = (T - t0) / follow;
      R.cx = b.cx + b.dir * 70 * easeOut(u); R.cy = b.cy + 10 * u; R.cpose = u < 0.7 ? RG_P[b.pose] : RG_P.dash; R.cface = b.dir; R.phase = 'follow'; R.moving = true;
    } else if (T < tRush) {                                         // GONE (he's elsewhere - too fast to see)
      R.cx = fx; R.cy = fy; R.cpose = RG_P.fly; R.cface = n.dir; R.phase = 'gone'; R.hidden = true;
    } else {                                                        // FLYING IN at them
      const u = clamp((T - tRush) / rush, 0, 1), m = u * 0.75 + u * (2 - u) * 0.25;
      R.cx = lerp(fx, n.cx, m); R.cy = lerp(fy, n.cy, m);
      R.cpose = fin ? (u < 0.55 ? RG_P.fly : u < 0.88 ? RG_P.wind : RG_P[n.pose]) : u < 0.78 ? RG_P.fly : RG_P[n.pose]; R.cface = n.dir; R.phase = 'rush'; R.moving = true;
    }
  }
  if (i < 0) R.vface = -1;                                          // (after that: see b.vf - each hit decides which way they're turned)
  return R;
}
// a beat lands: a HIT (snappy - a flash, a smear, a tiny freeze) or a CLASH (fist meets fist)
function rgBeat(f, a, b, v, pw) {
  const F = a.F, x = a.vx0 + F * (b.vx - b.dir * 22), y = a.gy - b.vy - 55, big = b.type === 'big' || b.type === 'final' || b.type === 'dome';
  a.impacts.push({ x, y, t: 0, life: big ? 0.2 : 0.13, big, clash: b.type === 'clash', r: hash(b.t * 7) * 6 });
  if (b.type === 'clash') {
    burst(x, y, [RG.cyan, '#ff5a3a', '#ffffff'], 16, 0, Math.PI, 650, { grav: 0 });
    sfx.clash(false); shake = Math.max(shake, 10); return;
  }
  v.damage += RG.perHit * pw * (big ? 2 : 1); v.hitFlash = big ? 0.07 : 0.045;   // (a blink - any longer and they're a white blob the whole combo: you couldn't see them react)
  if (rgEchoOf(f)) {                                                  // (THE MIRROR: the same hit from the other side)
    v.damage += RG.perHit * pw * (big ? 2 : 1); const mx = 2 * v.x - x;
    burst(mx, y, ['#ff1a1a', '#ffffff'], big ? 20 : 10, F * b.dir > 0 ? Math.PI : 0, 0.9, big ? 900 : 560, { grav: 0 });
  }
  burst(x, y, [RG.cyan, '#ffffff'], big ? 26 : 12, F * b.dir > 0 ? 0 : Math.PI, 0.9, big ? 950 : 620, { grav: 0 });
  a.arcs.push({ x, y, dir: F * b.dir, t: 0, life: 0.16, r: big ? 90 : 60, rot: b.pose === 'upper' ? -0.9 : 0 });
  sfx.hit(big ? 0.6 : 0.3); shake = Math.max(shake, big ? 22 : 11); if (big) hitstop = Math.max(hitstop, 0.04); camPunch = Math.max(camPunch, big ? 0.9 : 0.45);
  if (b.type === 'dome') rgEvent(f, a, 'dome', v, pw);
  if (b.type === 'final') { a.hideC = false; rgFinish(f, a, v, pw, F * b.dir); }
}
const rgShot = T => { let i = 0; while (i + 1 < RG_SHOTS.length && RG_SHOTS[i + 1].at <= T) i++; return i; };
const rgShotEnd = i => i + 1 < RG_SHOTS.length ? RG_SHOTS[i + 1].at : RG.end;
function playRgSong(f) {
  stopRgSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(RG.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(RG.vol * settings.master * settings.music * 1.6, 0, 1);
  try { el.currentTime = RG.from; } catch (e) {}
  el.addEventListener('loadedmetadata', () => { if (el.currentTime < RG.from - 0.5) el.currentTime = RG.from; }, { once: true });
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.rgSong = h;
  return h;
}
function stopRgSong(f, fade = 0) {
  const h = f && f.rgSong; if (!h) return; f.rgSong = null;
  const el = h.el; if (!el) return;
  if (!fade) { try { el.pause(); } catch (e) {} return; }
  const v0 = el.volume, t0 = performance.now(), ms = fade * 1000;
  const step = () => { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { try { el.pause(); } catch (e) {} return; } el.volume = Math.max(0, v0 * k); requestAnimationFrame(step); }; step();
}
function startReaperGod(f) {           // a DASH CATCH: he blurs forward the way he's facing - catch someone on the way and it starts
  if (f.controller === 'dummy') { const o = nearestFoe(f); if (o) f.face = Math.sign(o.x - f.x) || f.face; }   // (the CPU: at whoever's nearest)
  f.action = { type: 'reaperGod', t: 0, T: 0, ph: 'dash', victim: null, F: f.face, pose: RG_P.wind, freeze: false, cam: null, streaks: [], arcs: [], ev: new Set(), shot: -1 };
  f.vx = f.vy = 0;
  sfx.whoosh(true); if (sfx.vanish) sfx.vanish(0.8);
}
// the moment he reaches them: dodged / PERFECT BLOCKED / connected
function rgContact(f, a, v) {
  const F = f.face, hx = f.x + F * 40, hy = f.y - 60;
  if (isIntangible(v) || (v.action && ['air', 'roll', 'spot'].includes(v.action.type))) {
    painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'MISSED!', big: false });
    f.action = { type: 'land', t: 0, dur: 0.5 }; return false;
  }
  if (v.shielding && v.shieldAge <= PARRY_WINDOW && parryRoll(v)) {
    perfectBlockFx(v, hx, hy);
    painTexts.push({ x: v.x, y: v.y - 140, t: 0.7, max: 0.7, text: 'PERFECT BLOCK!', big: true });
    f.vx = -F * 300; f.action = { type: 'hitstun', t: 0, dur: 0.55 };
    hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 10);
    return false;
  }
  // (the scene runs 560 behind them and 470 ahead - kept inside the blast lines)
  a.vx0 = clamp(v.x, BLAST.left + 760, BLAST.right - 760); a.gy = v.y; a.F = F; a.freeze = true;
  v.shielding = false; v.vx = v.vy = 0; v.action = { type: 'rgVictim', t: 0, by: f, pose: RG_V.stand };
  sfx.hit(0.6);
  a.ph = 'scene'; a.t = 0; a.T = 0; a.beat = -1; a.impacts = [];
  playRgSong(f);
  return true;
}
// the effects that go off at a moment in a shot
function rgEvent(f, a, what, v, pw) {
  const F = a.F, vx = v.x, vy = v.y - 55;
  const hitFx = big => {
    v.damage += RG.perHit * pw * (big ? 2 : 1); v.hitFlash = 0.15;
    burst(vx, vy, [RG.cyan, '#ffffff'], big ? 30 : 12, 0, Math.PI, big ? 1000 : 650, { grav: 0 });
    sfx.hit(big ? 1 : 0.6); shake = Math.max(shake, big ? 20 : 9); hitstop = Math.max(hitstop, big ? 0.06 : 0.03);
    if (big && sfx.huge) sfx.huge();
  };
  switch (what) {
    case 'ignite': sfx.clash(true); shake = Math.max(shake, 8); burst(f.x, f.y - 55, [RG.cyan, '#ffffff'], 26, 0, Math.PI, 500, { grav: 0 }); break;
    case 'eyes': sfx.parry(); break;
    case 'whoosh': sfx.whoosh(true); break;
    case 'vanish': if (sfx.vanish) sfx.vanish(0.8); ghosts.push({ fig: figureOf(f), life: 0.4, max: 0.4, color: RG.cyan }); break;
    case 'thud': sfx.hit(0.4); dust(vx, v.y, 10, 1.5); break;
    case 'hit': hitFx(false); break;
    case 'hitBig': hitFx(true); break;
    case 'ink': v.damage += RG.perHit * pw; sfx.hit(0.8); if (sfx.slash) sfx.slash(0.8); break;
    case 'word': sfx.clash(false); shake = Math.max(shake, 6); break;
    case 'streakC': a.streaks.push({ y: f.y - 55, dir: f.face, t: 0, life: 0.34, w: 18 }); break;
    case 'beamV': a.streaks.push({ y: vy - 10, dir: -F, t: 0, life: 0.45, w: 30 }); sfx.beam ? sfx.beam(0.5) : sfx.whoosh(true); break;
    case 'beamLow': a.streaks.push({ y: a.gy - 25, dir: F, t: 0, life: 0.4, w: 26 }); sfx.whoosh(true); break;
    case 'arc': a.arcs.push({ x: vx, y: vy, dir: f.face, t: 0, life: 0.24, r: 80, rot: -0.3 }); break;
    case 'flareW': a.flare = { x: (f.x + vx) / 2, y: vy, t: 0, life: 0.3, white: true }; sfx.clash(false); break;
    case 'dome': a.domeT = 0; sfx.huge ? sfx.huge() : sfx.slam(); shake = Math.max(shake, 16);
      break;
    case 'diag': for (let q = 0; q < 4; q++) a.streaks.push({ y: vy - 40 + q * 30, dir: F, t: -q * 0.04, life: 0.32, w: 10, ang: -0.55 + q * 0.05, cx: vx }); sfx.whoosh(true); break;
    case 'pop': sfx.hit(0.8); burst(vx, vy + 20, [RG.cyan, '#ffffff'], 18, -Math.PI / 2, 0.5, 700, { grav: 0 }); dust(vx, a.gy, 12, 2); break;
    case 'fist': sfx.hit(1); sfx.huge ? sfx.huge() : sfx.slam(); shake = Math.max(shake, 24); break;
    case 'flareRing':
      a.flare = { x: vx, y: vy, t: 0, life: 0.45 };
      burst(vx, vy, [RG.cyan, '#ffffff', RG.gold], 40, F > 0 ? 0 : Math.PI, 0.7, 1300, { grav: 0 });
      shake = Math.max(shake, 30); hitstop = Math.max(hitstop, 0.08); sfx.hit(1); sfx.clash(true); break;
  }
}
function stepReaperGod(f, a, dt) {
  const P = RG, pw = powerOf(f) * (f.ultPower || 1);
  for (const s of a.streaks) s.t += dt; a.streaks = a.streaks.filter(s => s.t < s.life);
  for (const s of a.arcs) s.t += dt; a.arcs = a.arcs.filter(s => s.t < s.life);
  if (a.impacts) { for (const s of a.impacts) s.t += dt; a.impacts = a.impacts.filter(s => s.t < s.life); }
  if (a.flare) { a.flare.t += dt; if (a.flare.t > a.flare.life) a.flare = null; }
  if (a.domeT !== undefined) a.domeT += dt;
  if (a.ph === 'fly') {                                           // (it's over - he drops, free)
    if (a.imp) a.imp.t += dt;
    a.cam = null; a.pose = a.t < 0.3 ? RG_P.punch : RG_P.crouch;
    if (a.t >= 0.7) f.action = f.ground ? { type: 'land', t: 0, dur: 0.25 } : null;
    return;
  }
  f.vx = 0; f.vy = 0;
  if (a.ph === 'dash') {                                          // THE DASH CATCH
    const D = P.dash, F = f.face;
    if (a.t < D.wind) { a.pose = RG_P.wind; return; }
    a.pose = RG_P.dash;
    let nx = f.x + F * D.v * dt;
    if (f.ground && f.y >= STAGE.y - 1 && (nx < STAGE.x + 12 || nx > STAGE.x + STAGE.w - 12)) nx = clamp(nx, STAGE.x + 12, STAGE.x + STAGE.w - 12);   // (stops at the edge)
    f.x = nx; rgTrail(f, a, 'pc', P.cyan, 0.25);
    const hx = f.x + F * 40, hy = f.y - 60;
    for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || t.halo > 0) continue;
      if (!circleHitsFighter(hx, hy, D.r, t)) continue;
      a.victim = t; f.x = t.x - F * P.gap; if (t.ground) f.y = t.y;
      rgContact(f, a, t); return;                                 // (caught - unless they dodged / perfect-blocked it)
    }
    if (a.t >= D.wind + D.time) { painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'MISSED!', big: false }); f.action = { type: 'land', t: 0, dur: D.miss }; }
    return;
  }
  if (a.ph === 'whiff') {                                         // nobody close enough: one punch at the air
    a.pose = a.t < 0.12 ? RG_P.wind : RG_P.punch;
    if (a.t > 0.45) f.action = { type: 'land', t: 0, dur: 0.3 };
    return;
  }
  let v = a.victim;
  if (v && (!fighters.includes(v) || v.respawnTimer > 0 || v.out)) v = a.victim = null;
  if (a.ph === 'reach') {
    if (!v) { f.action = { type: 'land', t: 0, dur: 0.3 }; return; }
    const F = f.face, tx = v.x - F * P.gap, d = tx - f.x, step = P.reachSpeed * dt;
    f.x += Math.abs(d) <= step ? d : Math.sign(d) * step; f.y = v.ground ? v.y : f.y;
    rgTrail(f, a, 'pc', P.cyan, 0.25);
    if (Math.abs(tx - f.x) < 4 || a.t >= P.reachMax) rgContact(f, a, v);
    return;
  }
  if (!v) { a.freeze = false; stopRgSong(f, 0.5); f.action = { type: 'land', t: 0, dur: 0.3 }; return; }
  // the clock: locked to the clip's audio when it's playing (offline)
  a.T += dt / uiRealRate();
  { const h = f.rgSong; if (h && h.el && !h.el.paused && !netActive()) { const ct = h.el.currentTime - P.from; if (ct > 0.05 && Math.abs(ct - a.T) < 0.6) a.T = ct; } }
  const T = a.T, F = a.F, X = x => a.vx0 + F * x, Y = y => a.gy - y;
  if (T >= P.end) return rgFinish(f, a, v, pw);
  const i = rgShot(T), S = RG_SHOTS[i], t0 = S.at, t1 = rgShotEnd(i), k = clamp((T - t0) / (t1 - t0), 0, 1);
  const seg = (m, kk) => { const [p0, p1] = m || [0, 1], q = clamp((kk - p0) / Math.max(0.001, p1 - p0), 0, 1); return S.ease === 'io' ? q * q * (3 - 2 * q) : easeOut(q); };   // ('io': eased in AND out - the dashes glide)
  const pz = (name, kk) => name === 'wary' ? rgWary(T) : name === 'spin' ? pose({ ...RG_V.tumble, lean: RG_V.tumble.lean - 0.15 * Math.sin(kk * Math.PI) }) : (RG_P[name] || RG_V[name] || RG_V.stand);
  if (S.c) { const c = S.c, m = seg(S.mv, k); f.x = X(lerp(c[0], c[2], m)); f.y = Y(lerp(c[1], c[3], m)); f.face = F * c[5]; a.pose = pz(c[6] !== undefined && k >= c[6] ? c[7] : c[4], k); a.lastC = c; }
  if (S.v) { const c = S.v, m = seg(S.vmv, k); v.x = X(lerp(c[0], c[2], m)); v.y = Y(lerp(c[1], c[3], m)); v.face = F * c[5]; a.vPose = pz(c[6] !== undefined && k >= c[6] ? c[7] : c[4], k); }
  if (S.combo) {                                                  // THE COMBO
    const R = rgComboPos(T);
    f.x = X(R.cx); f.y = Y(R.cy); f.face = F * R.cface; a.pose = R.cpose;
    v.x = X(R.vx); v.y = Y(R.vy); v.face = F * R.vface; a.vPose = { ...R.vpose, spin: (R.vpose.spin || 0) * F, raw: true };   // (raw: already smooth - and the snap of each hit isn't blurred away)
    if (R.phase !== a.cph) {                                        // the VANISH / the REAPPEAR: a flash where he was / where he is
      if (R.phase === 'gone' && a.lastPos) { burst(a.lastPos.x, a.lastPos.y - 55, ['#ffffff', P.cyan], 8, 0, Math.PI, 380, { grav: 0 }); }
      if (R.phase === 'rush') { burst(f.x, f.y - 55, ['#ffffff', P.cyan], 10, 0, Math.PI, 420, { grav: 0 }); if (sfx.vanish) sfx.vanish(0.25); a.pc = null; }
      if (R.phase === 'coil') { burst(f.x, f.y - 55, ['#ffffff', P.cyan], 18, 0, Math.PI, 520, { grav: 0 }); auraWaves.push({ x: f.x, y: f.y - 55, t: 0, dur: 0.25, max: 110, color: P.cyan }); if (sfx.vanish) sfx.vanish(0.5); a.pc = null; }
      if (R.phase === 'snap') { sfx.whoosh(true); a.streaks.push({ y: f.y - 55, dir: F * R.cface, t: 0, life: 0.3, w: 34 }); }
      a.cph = R.phase;
    }
    a.lastPos = { x: f.x, y: f.y };
    if (R.moving) rgTrail(f, a, 'pc', P.cyan, R.phase === 'snap' ? 0.45 : 0.3); else a.pc = null;
    a.coil = R.phase === 'coil' ? R.coil : 0; a.snap = R.phase === 'snap';
    if (R.phase === 'coil') {                                       // the ki POURING into his fist
      const B = onePunchBody(f, a.pose);
      for (let q = 0; q < 3; q++) if (Math.random() < dt * 90) { const ang = Math.random() * Math.PI * 2, d = 60 + Math.random() * 70;
        particles.push({ x: B.hand.x + Math.cos(ang) * d, y: B.hand.y + Math.sin(ang) * d, vx: -Math.cos(ang) * d * 5, vy: -Math.sin(ang) * d * 5, life: 0.2, max: 0.2, size: 2.5, color: Math.random() < 0.6 ? P.cyan : '#ffffff', type: 'bit', grav: 0 }); }
      shake = Math.max(shake, 2 + 5 * R.coil);
    }
    a.hideC = !!R.hidden;
    a.cam = a.coil ? { x: (f.x + v.x) / 2, y: (f.y + v.y) / 2 - 80, z: 1.3 + 0.35 * easeOut(a.coil), speed: 10 }   // (the wind-up: pushing in on the two of them)
          : { x: v.x, y: v.y - 90, z: 1.3, speed: 6 };              // (on THEM - he comes flying in from off round them)
    while (a.ph === 'scene' && a.beat + 1 < RG_COMBO.B.length && RG_COMBO.B[a.beat + 1].t <= T) { a.beat++; rgBeat(f, a, RG_COMBO.B[a.beat], v, pw); }
    if (a.ph !== 'scene') return;                                   // (the final punch landed - it's over)
  } else a.hideC = false;
  if (S.fin) {                                              // THE FINAL PUNCH - they're up at the top of the combo
    const E = RG_COMBO.end;
    v.x = X(E.x); v.y = Y(E.y); v.face = -F; a.vPose = pose({ ...RG_V.tumble, lean: RG_V.tumble.lean - 0.08 * Math.sin(T * 6) });   // (hanging there, leaned back - not spinning)
    f.face = F;
    if (S.fin === 'hold') { f.x = X(E.x - 120); f.y = Y(Math.max(0, E.y - 200)); a.pose = RG_P.wind; }
    else if (S.fin === 'wide') { const m = rgSmooth(k); f.x = X(lerp(E.x - 300, E.x - 20, m)); f.y = Y(lerp(0, E.y - 5, m)); a.pose = RG_P.fly;
      a.cam = { x: X(E.x - 150), y: Y(E.y * 0.55) - 60, z: 0.85, speed: 30 }; }
    else if (S.fin === 'side') { const m = rgSmooth(clamp(k / 0.375, 0, 1)); f.x = X(lerp(E.x - 140, E.x - 38, m)); f.y = Y(lerp(E.y - 20, E.y - 5, m)); a.pose = k < 0.3 ? RG_P.wind : RG_P.punch;
      a.cam = { x: v.x - F * 40, y: v.y - 60, z: 1.5, speed: 30 }; }
  }
  v.vx = v.vy = 0; v.shielding = false;
  if (!v.action || v.action.type !== 'rgVictim') v.action = { type: 'rgVictim', t: 0, by: f };
  v.action.pose = a.vPose || RG_V.stand;
  // THE CAMERA: a hard cut on every new shot (it snaps), then it follows
  if (S.cam) {
    const [on, lift, z] = S.cam;
    let cx, cy;
    if (on === 'H') { const B = onePunchBody(f, a.pose); cx = B.head.x; cy = B.head.y + 6; }
    else { cx = on === 'C' ? f.x : on === 'V' ? v.x : on === 'M' ? (f.x + v.x) / 2 : X(on); cy = (on === 'C' ? f.y : on === 'V' ? v.y : Math.max(f.y, v.y)) - lift; }
    a.cam = { x: cx, y: cy, z, speed: 30 };
    if (a.shot !== i && !S.nocut) { cam.x = cx; cam.y = cy; cam.z = z; }
  }
  if (a.shot !== i) {
    if (!S.cam && a.cam && !(S.combo && a.wasCombo)) { cam.x = a.cam.x; cam.y = a.cam.y; cam.z = a.cam.z; }   // (a cut - except within the combo: it flows)
    a.wasCombo = !!S.combo; a.shot = i; a.evDone = new Set(); if (!S.combo) a.pc = null;
  }
  for (const [at, what] of S.ev || []) if (k >= at && !a.evDone.has(at + what)) { a.evDone.add(at + what); rgEvent(f, a, what, v, pw); }
  a.S = S; a.k = k;
  a.eyes = S.eyes ? clamp(k * 3, 0, 1) : 0;
  if (S.ghostC) rgTrail(f, a, 'pc', P.cyan, 0.3);                // (after-images all along the path - no gaps)
  if (S.ghostV) ghosts.push({ fig: figureOf(v), life: 0.2, max: 0.2, color: '#ffffff' });
  if (S.trailV) { a.streaks = a.streaks.filter(s => !s.trail); a.streaks.push({ y: v.y - 55, dir: Math.sign(S.v[2] - S.v[0]) * F, t: 0.05, life: 0.3, w: 14, trail: true, tx: v.x }); }
  if (S.aura && Math.random() < dt * 60) particles.push({ x: f.x + (Math.random() - 0.5) * 50, y: f.y - Math.random() * 100, vx: 0, vy: -200 - Math.random() * 200, life: 0.3, max: 0.3, size: 2, color: Math.random() < 0.5 ? P.cyan : '#ffffff', type: 'bit', grav: 0 });
}
// AFTER-IMAGES along the whole path since last frame (one every ~22px) - a smooth smear instead of jumps
function rgTrail(f, a, key, color, life) {
  const fig = figureOf(f), p = a[key];
  if (p) { const d = Math.hypot(f.x - p.x, f.y - p.y), n = Math.min(6, Math.floor(d / 22));
    for (let q = 1; q <= n; q++) { const u = q / (n + 1); ghosts.push({ fig: { ...fig, x: lerp(p.x, f.x, u), y: lerp(p.y, f.y, u) }, life: life * (0.6 + 0.4 * u), max: life, color }); } }
  ghosts.push({ fig, life, max: life, color });
  a[key] = { x: f.x, y: f.y };
}
// =====================================================================
//  LANCE JR'S SIDE ULTIMATE (SIDE + ult): ENDLESS KI BLADE (it was Lance's, till he got NIGHT LION, below)
//  A DASH CATCH: he lights a sword (a real handle, a blade of ki) and cuts across them as he dashes. (Dodge it, or PERFECT BLOCK it to repel him.) If it
//  lands, the song starts (sounds/battle/lance-ki-blade.mp3 = the song's 0:51 - 1:16, with 128 half-beats (16 whole bars) cut
//  out of the flurry from 7.59 s, so it's 12.25 s long). On its clock, in REAL seconds:
//    0 - 1.05     THE SLIDE: he shoves them along the floor on the blade - FAST - all the way to the FAR side of the stage
//    1.05 - 2.7   skids to a stop there, holding them up on the blade
//    2.7 - 3.05   swings them over his head - now they're between him and the edge they're going off
//    3.15 - 4.35  Trunks: "THEN THAT'S WHAT I'LL BE" - he powers up with it
//    4.40 - 5.0   the SCREAM: a wide BEAM OF LIGHT bursts up out of him into the heavens (his Super Saiyan rage - looks
//                 only: nothing about him changes), gone as the scream dies out on the drop
//    5.01         ON THE DROP: run through the chest, and driven right across the stage to the edge - the NEAREST one to
//                 where he caught them (or, near the middle, the way he's facing)
//    6.80         cut off the blade: thrown off the stage
//    7.2 - 11.4   a slash on EVERY HALF-BEAT (10 a second). Each one sends a KI SLASH off the blade that reaches them on the
//                 NEXT half-beat - and flies on, catching ANYONE else it touches. Every 8th beat is an accent: a bigger one
//    11.97        one last giant ki slash: it launches everyone caught
//  The match does NOT stop for it. Where everything is comes from the song's clock alone, so it's the same on every computer.
// =====================================================================
const KI_BLADE = { src: 'sounds/battle/lance-ki-blade.mp3', vol: 0.6, len: 12.21, fade: 0.3,
  dash: { wind: 0.16, v: 2300, time: 0.26, r: 60, miss: 0.6 },
  scream: 3.15, stab: 5.01, step: 0.09935,                                      // (scream: Trunks' "THAT'S WHAT I'LL BE" + SCREAM in the song (3.15 - 4.35) - Lance powers up with it: a transformation stance, no transformation)
  beam: { at: 4.40, end: 4.95, out: 0.15, rise: 0.12, w: 250 },              // (the beam of light into the heavens: bursts up WITH the scream (4.40), gone as it dies out on the drop)
  slide: { pull: 0.15, go: 0.08, arrive: 1.05, swing: 2.7, flip: 3.05, far: 150 },   // (the slide to the far side - fast - far: how far in from that edge; pinned there, then the swing over his head)
  cutAt: 18, first: 22, last: 65, final: 70,        // (step: HALF a beat - cutAt / first / last / final are counted in those, from the stab)
  gap: 70, off: 230, up: 70, middle: 90,                                       // (off / up: how far off the stage they're held; middle: "near the middle")
  reach: 1300, waveR: 54, bigR: 84, finalR: 135, catchMax: 0.4,
  dmg: { catch: 3, stab: 5, cut: 4, wave: 0.2, big: 1.2, other: 0.3 },      // (wave / big / other: doubled when the flurry was cut to half as many - the same total)
  koAt: 220,                                                                   // (THE KILL: a sure KO on anyone at this % or more WHEN HE CAUGHT THEM - below it, a launch that doesn't kill)
  end: { dmg: 9, base: 520, growth: 0.5, angle: 42, ultFinal: true },
  endOther: { dmg: 6, base: 560, growth: 0.5, angle: 45, ultHit: true } };
const kbEnd = (h, start) => start >= KI_BLADE.koAt ? { ...h, koAt: 0.001 } : { ...h, noCrit: true };   // (start: their % before any of this ultimate's damage)
const kbBeat = k => KI_BLADE.stab + KI_BLADE.step * k;
const kbBig = k => k % 16 === 2;   // (the song's accents - the 128 half-beats cut out are a whole number of them, so the uncut song's count still lines up)
const KB_P = {   // him (sw: where the blade points, in radians - 0 = straight ahead, up is negative)
  wind:  { ...pose({ lean: -0.15, bob: -10, armA: [-1.1, -0.5], armB: [0.7, -1.2], legA: [0.7, 0.8], legB: [-0.8, 0.4] }), kb: 2.6 },
  dash:  { ...pose({ lean: 0.85, bob: -12, armA: [1.5, 0.1], armB: [-1.2, -0.3], legA: [1.2, 0.5], legB: [-1.2, 0.2] }), kb: -0.15 },
  stand: { ...pose({ lean: 0.02, bob: -2, armA: [0.45, 0.05], armB: [-0.25, -0.35], legA: [0.28, 0.08], legB: [-0.3, 0.06] }), kb: 2.9 },
  draw:  { ...pose({ lean: -0.18, bob: -12, armA: [-0.9, -1.7], armB: [1.1, -0.5], legA: [0.8, 0.9], legB: [-0.8, 0.4] }), kb: Math.PI * 2 - 1.35 },   // (up - the long way round, behind him)
  stab:  { ...pose({ lean: 0.5, bob: -10, armA: [1.5, 0], armB: [-1.0, -0.5], legA: [1.05, 0.6], legB: [-0.95, 0.25] }), kb: Math.PI * 2 },
  giant: { ...pose({ lean: -0.3, bob: -8, armA: [3.5, 0.2], armB: [3.1, -0.1], legA: [0.8, 0.5], legB: [-0.8, 0.4] }), kb: -2.4 },
  power: { ...pose({ lean: -0.2, bob: -14, armA: [0.55, -1.9], armB: [-0.55, -1.9], legA: [0.85, 0.8], legB: [-0.85, 0.8] }), kb: 1.25 },   // POWERING UP: hunched, fists clenched, the blade pointed down at the floor
  over:  { ...pose({ lean: 0.6, bob: -16, armA: [1.1, 0.1], armB: [0.8, -0.2], legA: [1.1, 1.0], legB: [-1.0, 0.4] }), kb: 0.7 },
};
const KB_CUTS = [                                                  // the slashes: [arm from, arm to, blade from, blade to, lean]
  [2.9, 0.9, -2.2, 0.8, 0.4], [0.4, 2.5, 1.2, -1.2, -0.05], [-1.0, 1.9, 2.7, -0.2, 0.3], [2.6, 1.2, -1.9, 0.5, 0.5], [0.2, 2.8, 1.4, -1.5, -0.12], [2.2, 1.3, -2.6, 0.2, 0.25]];
const KB_V = {   // them
  caught: pose({ lean: 0.5, bob: -8, armA: [0.5, -1.1], armB: [0.2, -1.3], legA: [0.5, 0.7], legB: [-0.45, 0.5] }),
  stab:   pose({ lean: -0.45, bob: -4, armA: [1.9, -0.5], armB: [1.4, -0.8], legA: [0.9, 0.3], legB: [0.3, 0.7] }),
  hitA:   pose({ lean: -0.8, bob: -4, armA: [2.5, -0.3], armB: [2.0, -0.6], legA: [0.8, 0.4], legB: [-0.2, 0.8] }),
  hang:   pose({ lean: -0.15, bob: -4, armA: [-0.5, 0.3], armB: [-0.8, 0.3], legA: [0.35, 0.5], legB: [-0.15, 0.6] }),
  hitB:   pose({ lean: 0.5, bob: -6, armA: [-1.2, 0.5], armB: [2.4, -0.4], legA: [0.2, 0.9], legB: [-0.8, 0.5] }),
};
const KI_BLADE_ULT = { name: 'ENDLESS KI BLADE', kiBlade: true };   // (given to him in 36-lance-jr.js)
function playKbSong(f) {
  stopKbSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(KI_BLADE.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(KI_BLADE.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.kbSong = h;
  return h;
}
function stopKbSong(f, fade = 0) {
  const h = f && f.kbSong; if (!h) return; f.kbSong = null;
  const el = h.el; if (!el) return;
  if (!fade) { try { el.pause(); } catch (e) {} return; }
  const v0 = el.volume, t0 = performance.now(), ms = fade * 1000;
  const step = () => { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { try { el.pause(); } catch (e) {} return; } el.volume = Math.max(0, v0 * k); requestAnimationFrame(step); }; step();
}
// ITS OWN SOUNDS (sounds/ki-blade-sfx.js): 'slash' = every slash (10 a second, so each one's cut short and the pitch moves about -
// in a fixed order: never the fight's random numbers), 'big' = the accents (the same sound: deeper, louder, let ring), 'final' = the giant one
let kiSlashBuf = null, kiFinalBuf = null;
const KB_SFX = { slash: { vol: 0.65, len: 0.2, fade: 0.1 }, big: { vol: 0.95, len: 0.54, fade: 0.2 }, final: { vol: 1.0, len: 2.0, fade: 0.3 } };
const KB_RATES = [1, 1.08, 0.95, 1.13, 1.02, 0.91, 1.1];
function kbSfxTo(ac, dest, buf, kind, vol, rate) {
  const K = KB_SFX[kind], t = ac.currentTime, len = Math.min(K.len, buf.duration / rate), s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = rate;
  g.gain.setValueAtTime(K.vol * vol, t); g.gain.setValueAtTime(K.vol * vol, t + Math.max(0, len - K.fade)); g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.connect(g).connect(dest); s.start(t); s.stop(t + len + 0.01);
}
function playKbSfx(kind, vol = 1, rate = 1) {
  if (!soundOn || !actx) return;
  const buf = kind === 'final' ? kiFinalBuf : kiSlashBuf;
  if (buf) kbSfxTo(actx, audioOut(), buf, kind, vol, rate);
  else sfx_.slash(kind === 'slash' ? 0.35 : 1.2);                  // (still loading: the game's own)
}
function startKiBlade(f) {
  const dir = f.lastInp && f.lastInp.dir;
  if (f.controller === 'dummy') { const o = nearestFoe(f); if (o) f.face = Math.sign(o.x - f.x) || f.face; }
  else if (dir) f.face = dir;                                      // (the way he's holding)
  f.flight = null; f.vx = f.vy = 0; f.running = false;
  f.action = { type: 'kiBlade', t: 0, ph: 'dash', victim: null, F: f.face, pose: KB_P.wind, lit: 0, waves: [], arcs: [], caught: [], starts: [], ev: new Set(), cam: null };
  sfx.beam(0.4);
}
// =====================================================================
//  LANCE'S SIDE ULTIMATE (SIDE + ult): NIGHT LION
//  He drops into a crouch and his ki boils up red, line by line, into a LION with him inside it - then he goes, boot first, and
//  the lion goes with him. The lion's head is what hits (dodge it, or PERFECT BLOCK it to repel him). If it lands, on its own
//  clock, in REAL seconds:
//    0 - 0.42      his BOOT goes into their ribs
//    0.42 - 1.15   he drives them along on the end of it, the lion tearing at them all the way
//    1.15 - 1.75   the lion opens its jaws, and at 1.52 they SHUT on them
//    1.75 - 2.62   the whole lion goes up at once
//    2.62          they're launched out of it (and the blast catches anyone else standing close)
//  1 v 1, it's seen through a camera of its own (85-night-lion-3d.js: only the drawing). With anyone else still fighting, or no
//  3D, it plays out on the stage just the same.
// =====================================================================
const NIGHT_LION = { wind: 0.36, v: 2000, time: 0.42, r: 84, ahead: 80, up: 56, rise: 26, miss: 0.6, gap: 66,
  drive: 0.42, jaws: 1.15, bite: 1.52, boom: 1.75, out: 2.62, len: 2.72, far: 420, hits: 8, blast: 220,
  dmg: { catch: 7, drive: 0.9, bite: 9 },
  koAt: 220,                                                                   // (THE KILL: a sure KO on anyone at this % or more WHEN HE CAUGHT THEM - below it, a launch that doesn't kill)
  end: { dmg: 9, base: 520, growth: 0.5, angle: 42, ultFinal: true },
  endOther: { dmg: 6, base: 560, growth: 0.5, angle: 45, ultHit: true } };
const NL_P = {   // him
  wind: pose({ lean: 1.0, bob: -26, armA: [0.75, 0.05], armB: [-1.5, -0.2], legA: [1.25, 1.75], legB: [-0.75, 0.9] }),                // down on his hand, like a sprinter in the blocks
  dig:  pose({ lean: 1.15, bob: -30, armA: [0.65, 0.1], armB: [-1.8, -0.2], legA: [1.4, 2.0], legB: [-0.95, 0.75] }),               // ...and a bit lower, just before he goes
  kick: pose({ lean: -0.85, bob: 0, armA: [-0.95, -0.7], armB: [1.9, -1.3], legA: [1.55, 0], legB: [1.15, 2.3] }),                     // THE KICK: laid back behind his own boot
  push: pose({ lean: -0.7, bob: -2, armA: [-1.5, -0.4], armB: [1.6, -1.2], legA: [1.6, 0.12], legB: [0.9, 2.2] }),
  done: pose({ lean: 0.25, bob: -14, armA: [-0.8, -0.6], armB: [0.8, -0.8], legA: [0.95, 0.9], legB: [-0.8, 0.5] }),
};
const NL_V = {   // them
  fold: pose({ lean: 0.95, bob: -4, armA: [1.7, -0.3], armB: [1.4, -0.4], legA: [1.25, 0.3], legB: [0.9, 0.4] }),                    // bent double round it
  drag: pose({ lean: 0.55, bob: -4, armA: [2.2, -0.2], armB: [1.7, -0.5], legA: [1.0, 0.5], legB: [0.5, 0.7] }),
  hang: pose({ lean: -0.45, bob: -2, armA: [2.4, -0.2], armB: [-1.9, 0.3], legA: [0.7, 0.4], legB: [-0.4, 0.8] }),
};
CHARACTERS.LANCE.sideUlt = { name: 'NIGHT LION', nightLion: true };
const nlEnd = (h, start) => start >= NIGHT_LION.koAt ? { ...h, koAt: 0.001 } : { ...h, noCrit: true };   // (start: their % before any of this ultimate's damage)
// ITS ROAR, made from scratch: a rough low voice, a throat round it that opens and shuts, and breath over the top. (deep: 1 = the usual size, more = bigger)
function sfxLion(vol = 1, len = 0.9, deep = 1) {
  if (!soundOn || !actx) return;
  const ac = actx, t = ac.currentTime, out = ac.createGain(), pre = ac.createGain(), shape = ac.createWaveShaper(), curve = new Float32Array(257);
  for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 3.2);
  shape.curve = curve; pre.gain.value = 0.55;
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.07); out.gain.setValueAtTime(0.5 * vol, t + len * 0.5); out.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [k, g] of [[1, 0.5], [1.012, 0.4], [0.5, 0.55]]) {                                                      // the voice
    const o = ac.createOscillator(), a = ac.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(78 * k / deep, t); o.frequency.exponentialRampToValueAtTime(136 * k / deep, t + len * 0.22); o.frequency.exponentialRampToValueAtTime(58 * k / deep, t + len);
    a.gain.value = g; o.connect(a).connect(pre); o.start(t); o.stop(t + len + 0.02);
  }
  const rough = ac.createGain(), lfo = ac.createOscillator(), amt = ac.createGain();                                // the rattle in it
  rough.gain.value = 0.62; amt.gain.value = 0.38; lfo.type = 'triangle'; lfo.frequency.setValueAtTime(38, t); lfo.frequency.linearRampToValueAtTime(21, t + len);
  lfo.connect(amt).connect(rough.gain); lfo.start(t); lfo.stop(t + len + 0.02);
  if (noiseBuf) { const n = ac.createBufferSource(), a = ac.createGain(); n.buffer = noiseBuf; n.loop = true; a.gain.value = 0.42; n.connect(a).connect(pre); n.start(t); n.stop(t + len + 0.02); }   // the breath
  pre.connect(rough).connect(shape);
  for (const [f0, f1, f2, q, g] of [[300, 640, 260, 2.2, 1.0], [800, 1350, 620, 3, 0.6], [2300, 2900, 1900, 2.5, 0.22]]) {   // the throat and the mouth
    const b = ac.createBiquadFilter(), a = ac.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0 / deep, t); b.frequency.linearRampToValueAtTime(f1 / deep, t + len * 0.25); b.frequency.linearRampToValueAtTime(f2 / deep, t + len);
    a.gain.value = g; shape.connect(b).connect(a).connect(out);
  }
  out.connect(audioOut());
}
function startNightLion(f) {
  const dir = f.lastInp && f.lastInp.dir;
  if (f.controller === 'dummy') { const o = nearestFoe(f); if (o) f.face = Math.sign(o.x - f.x) || f.face; }
  else if (dir) f.face = dir;                                      // (the way he's holding)
  const low = f.ground && f.y >= STAGE.y - 1 && !wideFloor();
  f.flight = null; f.vx = f.vy = 0; f.running = false;
  f.action = { type: 'nightLion', t: 0, ph: 'dash', victim: null, F: f.face, pose: NL_P.wind, lit: 0, y0: f.y, x0: f.x, low, ev: new Set(), cam: null };
  sfx.beam(0.4); sfxLion(0.5, 0.5, 1.3);
}
// ================= FLAME KING: AMATERASU (SIDE + I, transformed) - THE BLACK FLAME =================
// The match stops. Close in on his face: his eye shut... a tear of blood runs down... the eye SNAPS OPEN, its black heart
// swallows the screen - and black fire pours out the way he's facing. Whoever it touches BURNS WITH A BLACK FLAME that never
// goes out - not till they're knocked out - eating away at them the whole time. (locked to its sound: songT)
const AMA = { src: 'sounds/battle/flameking-amaterasu.mp3', vol: 0.9, tear: 0.4, open: 3.66, fire: 3.95, end: 4.6,
              shot: { speed: 1150, range: 1050, r: 36 }, hit: { dmg: 6, base: 170, growth: 0.6, angle: 38 },
              burn: { every: 0.5, dmg: 1.25 } };               // (the burn: 2.5% a second, for as long as they're alive)
const AMA_P = {
  eye:  pose({ lean: 0.05, bob: -4, armA: [-2.4, -1.4], armB: [0.3, 0.2], legA: [0.35, 0.1], legB: [-0.35, 0.1] }),   // a hand up over his face
  cast: pose({ lean: -0.12, bob: -6, armA: [1.3, 0.1], armB: [-0.5, 0.4], legA: [0.6, 0.3], legB: [-0.6, 0.2] }) };
function playAmSong(f) {
  stopAmSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(AMA.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(AMA.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.amSong = h;
  return h;
}
function stopAmSong(f) { const h = f && f.amSong; if (!h) return; f.amSong = null; try { h.el && h.el.pause(); } catch (e) {} }
function startAmaterasu(f) {
  const dir = f.lastInp && f.lastInp.dir;
  if (f.controller === 'dummy' || f.cpu) { const o = nearestFoe(f); if (o && !dir) f.face = Math.sign(o.x - f.x) || f.face; }
  if (dir) f.face = dir;                                           // (the way he's holding)
  f.flight = null; f.vx = f.vy = 0; f.running = false;
  f.action = { type: 'amaterasu', t: 0, songT: 0, freeze: true, F: f.face, pose: AMA_P.eye, ev: new Set() };
  playAmSong(f);
}
function stepAmaterasu(f, a, dt) {
  a.songT += dt / uiRealRate();
  { const h = f.amSong; if (h && h.el && !h.el.paused && !h.el.ended && !netActive()) { const ct = h.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; } }   // (offline: locked to its sound)
  const T = a.songT;
  f.vx = f.vy = 0; f.shielding = false; f.running = false; f.face = a.F;
  a.pose = T < AMA.open ? AMA_P.eye : AMA_P.cast;
  if (T >= AMA.fire && !a.fired) {                                 // THE BLACK FLAME
    a.fired = true; a.freeze = false;
    const sc = (f.look && f.look.scale) || 1, x = f.x + f.face * 30 * sc, y = f.y - 74 * sc;
    projectiles.push({ owner: f, kind: 'amaShot', fkZone: true, x, y, x0: x, vx: f.face * AMA.shot.speed, vy: 0, r: AMA.shot.r * sc, run: 0,
      mult: powerOf(f) * (f.ultPower || 1), life: 3, color: '#000000', hit: new Set(), trail: [] });
    shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.06); sfx.whoosh(true);
  }
  if (T >= AMA.end) f.action = null;
  return true;
}
// catch fire: a black flame that won't leave them till they're knocked out
function amaIgnite(t, by) {
  if (!t.amaBurn) { t.amaBurn = { by, tick: AMA.burn.every }; painTexts.push({ x: t.x, y: t.y - 120, t: 0.9, max: 0.9, text: 'AMATERASU', big: true }); }
  else t.amaBurn.by = by;
}
// TRANSFORMED FLAME KING: wreathed in a blazing aura (drawn in 86-auras-3d.js), and every hit he lands sets them BURNING: FK_TF_BURN.dmg every .every
// seconds for .time seconds (a new hit starts it again)
const FK_TF_BURN = { time: 3, every: 0.5, dmg: 0.6 };
function fkTfIgnite(t, by) {
  if (!t || t === by || t.respawnTimer > 0 || t.shielding) return;
  if (!t.tfBurn) t.tfBurn = { tick: FK_TF_BURN.every };
  t.tfBurn.t = FK_TF_BURN.time; t.tfBurn.by = by;
}
function fkTfStep(f, dt) {
  if (f.ground && f.corkAir) f.corkAir = false;                     // (COLBY: his air Corkscrew Kick's lift comes back when he lands)
  if (f.char === 'FLAMEKING' && f.transformed && !f.minion && f.respawnTimer <= 0 && !f.out) {   // a few embers rising off him (the aura's the fire now: loose flames all over him hid him)
    const sc = (f.look && f.look.scale) || 1;
    for (let n = fkRate(8, dt); n--;) fkEmit(f.x + (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 14) * sc, f.y - Math.random() * 105 * sc, (Math.random() - 0.5) * 50, -150 - Math.random() * 170, 3 + Math.random() * 3, 0.22 + Math.random() * 0.14);
  }
  const B = f.tfBurn; if (!B) return;
  if (f.respawnTimer > 0 || f.out || f.dead || (B.t -= dt) <= 0) { f.tfBurn = null; return; }
  if (Math.random() < dt * 25) fkEmit(f.x + (Math.random() - 0.5) * 30, f.y - Math.random() * 90, (Math.random() - 0.5) * 30, -120 - Math.random() * 90, 4 + Math.random() * 4, 0.2);
  if ((B.tick -= dt) > 0) return;
  B.tick += FK_TF_BURN.every;
  const d = FK_TF_BURN.dmg * (CHAR_DMG.FLAMEKING || 1);
  f.damage += d; f.hitFlash = Math.max(f.hitFlash || 0, 0.03);
  if (B.by && fighters.includes(B.by)) { f.lastHitBy = B.by; f.lastHitAt = time; }
  if (f.minion && f.owner && f.owner.respawnTimer <= 0) f.owner.damage += d * cloneLink(f.owner, f);
}
function amaBurnStep(f, dt) {                                       // (every fighter, every step: the black flame eating away)
  const B = f.amaBurn; if (!B) return;
  if (f.respawnTimer > 0 || f.out || f.dead) { f.amaBurn = null; return; }
  if ((B.tick -= dt) > 0) return;
  B.tick += AMA.burn.every;
  const d = AMA.burn.dmg * (CHAR_DMG.FLAMEKING || 1);
  f.damage += d; f.hitFlash = Math.max(f.hitFlash || 0, 0.03);
  if (B.by && fighters.includes(B.by)) { f.lastHitBy = B.by; f.lastHitAt = time; }
  if (f.minion && f.owner && f.owner.respawnTimer <= 0) f.owner.damage += d * cloneLink(f.owner, f);
}
function updateAmaShot(s, dt) {                                     // true = gone
  const o = s.owner;
  s.x += s.vx * dt; s.y += s.vy * dt; s.run += Math.abs(s.vx) * dt; s.life -= dt;
  s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > 16) s.trail.shift();   // (the black fire it leaves hanging behind it)
  for (const t of fighters) {
    if (t === o || allies(o, t) || s.hit.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.out || t.poofT > 0) continue;
    if (!circleHitsFighter(s.x, s.y, s.r, t)) continue;
    if (isIntangible(t)) { t.dodgedFlash = 0.35; s.hit.add(t); continue; }   // (dodged through it)
    s.hit.add(t);
    ultHitCtx = true; applyHit(t, AMA.hit, Math.sign(s.vx) || 1, s.mult, s.x, s.y, { shot: s }); ultHitCtx = false;
    amaIgnite(t, o);
  }
  return s.life <= 0 || s.run >= AMA.shot.range || s.x < BLAST.left || s.x > BLAST.right;
}
function amaTongue(c, x, y, ang, len, w, seed, now) {               // one lick of BLACK flame (a dark violet rim round it)
  const fl = 0.82 + 0.22 * Math.sin(now * 13 + seed * 2.3) + 0.1 * Math.sin(now * 29 + seed * 5.1);
  c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2);
  const cols = ['rgba(92,26,120,0.45)', '#0d0812', '#000000'];
  for (let i = 0; i < 3; i++) {
    const k = [1.25, 1, 0.55][i], W2 = w * k, L = len * fl * [1.1, 1, 0.6][i], sw = Math.sin(now * 9 + seed * 1.7) * W2 * 0.45;
    c.beginPath(); c.moveTo(-W2 / 2, 0);
    c.bezierCurveTo(-W2 * 0.75, -L * 0.4, -W2 * 0.05 + sw * 0.4, -L * 0.7, sw, -L);
    c.bezierCurveTo(W2 * 0.2 + sw * 0.4, -L * 0.62, W2 * 0.75, -L * 0.36, W2 / 2, 0);
    c.quadraticCurveTo(0, W2 * 0.35, -W2 / 2, 0);
    c.fillStyle = cols[i]; c.fill();
  }
  c.restore();
}
function drawAmaShot(s) {
  const now = performance.now() / 1000, d = Math.sign(s.vx) || 1, r = s.r;
  ctx.save();
  for (let i = 0; i < s.trail.length; i += 2) {                    // the fire left hanging behind it, dying down
    const t = s.trail[i], k = i / s.trail.length; ctx.globalAlpha = 0.25 + 0.6 * k;
    amaTongue(ctx, t.x, t.y + r * 0.3, -Math.PI / 2 + 0.3 * Math.sin(now * 6 + i), r * (0.5 + 0.9 * k), r * (0.5 + 0.4 * k), i * 1.7, now);
  }
  ctx.restore();
  for (let q = 0; q < 9; q++) {                                    // a ragged wedge of black fire, licking back from its head
    const k = q / 8, x = s.x - d * k * r * 2.6, y = s.y + Math.sin(now * 17 + q * 1.9) * r * 0.35 * k;
    amaTongue(ctx, x, y, d > 0 ? Math.PI - 0.25 * Math.sin(now * 8 + q) : 0.25 * Math.sin(now * 8 + q), r * (1.6 - k), r * (1.1 - 0.6 * k), q * 3.1, now);
  }
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
}
function drawAmaBurns() {                                           // the black flame on everyone it's caught
  const now = performance.now() / 1000;
  for (const f of fighters) {
    if (!f.amaBurn || f.respawnTimer > 0 || f.out || f.dead) continue;
    const sc = (figureOf(f).look && figureOf(f).look.scale) || 1, h = 92 * sc;
    ctx.save(); ctx.globalAlpha = 0.85;
    for (let q = 0; q < 11; q++) {
      const u = (q / 10) * 2 - 1, life = (hash(q * 5.9 + f.slot) + now * (0.9 + 0.8 * hash(q * 2.3))) % 1;
      const x = f.x + u * 22 * sc, y = f.y - h * (0.05 + 0.75 * hash(q * 7.7)) - life * 30 * sc;
      amaTongue(ctx, x, y, -Math.PI / 2 + u * 0.35 + 0.2 * Math.sin(now * 5 + q), (26 + 30 * hash(q * 3.7)) * sc * (0.5 + 0.5 * Math.sin(life * Math.PI)), (10 + 8 * hash(q * 8.1)) * sc, q * 2.3 + f.slot, now);
    }
    ctx.restore();
  }
}
// THE CUTSCENE (screen space): the closed eye, the tear of blood, the eye opening - its black heart filling the screen
function drawAmaCut(f) {
  const a = f.action, T = a.songT || 0, sc = sctx, now = performance.now() / 1000;
  sc.save();
  sc.fillStyle = '#070707'; sc.fillRect(-OX, -OY, SW, SH);
  const zoom = 1 + 0.06 * clamp(T / AMA.open, 0, 1), cx = W * 0.5, cy = H * 0.5;
  sc.translate(cx, cy); sc.scale(zoom, zoom); sc.translate(-cx, -cy);
  // his face, right up close: warm skin lit from below by his own fire
  const g = sc.createRadialGradient(cx, cy + 260, 60, cx, cy, 760);
  g.addColorStop(0, '#f6c79a'); g.addColorStop(0.55, '#e8b28a'); g.addColorStop(1, '#5a3424');
  sc.fillStyle = g; sc.fillRect(-OX, -OY + 60, SW, SH - 120);
  sc.fillStyle = '#000'; sc.fillRect(-OX, -OY, SW, OY + 70); sc.fillRect(-OX, H - 70, SW, OY + 70);   // (letterbox)
  // embers drifting up past him
  for (let i = 0; i < 26; i++) { const q = (hash(i * 3.3) + now * (0.15 + 0.2 * hash(i * 1.7))) % 1; sc.fillStyle = i % 3 ? 'rgba(255,140,40,0.8)' : 'rgba(255,220,120,0.9)'; sc.fillRect(hash(i * 9.1) * W, H - 70 - q * (H - 140), 3, 3); }
  // hair / hat-brim shadow across the top, the brow
  sc.fillStyle = '#1a1208'; sc.beginPath(); sc.moveTo(-OX, 70); sc.lineTo(SW, 70); sc.lineTo(SW, 170);
  for (let i = 10; i >= 0; i--) sc.lineTo(W * i / 10, 150 + (i % 2 ? 70 : 10) + 20 * Math.sin(i * 1.7)); sc.closePath(); sc.fill();
  sc.strokeStyle = '#2a1a0e'; sc.lineWidth = 16; sc.lineCap = 'round';
  sc.beginPath(); sc.moveTo(cx - 330, cy - 120); sc.quadraticCurveTo(cx, cy - 175, cx + 330, cy - 95); sc.stroke();
  // THE EYE
  const ex = cx, ey = cy - 10, ew = 300, op = clamp((T - AMA.open) / 0.1, 0, 1);
  sc.strokeStyle = '#1b120c'; sc.lineWidth = 12;
  if (op <= 0) {                                                   // shut
    sc.beginPath(); sc.moveTo(ex - ew, ey); sc.quadraticCurveTo(ex, ey + 70, ex + ew, ey - 10); sc.stroke();
    sc.lineWidth = 5; for (let i = 0; i < 7; i++) { const u = -0.8 + i * 0.27, x = ex + u * ew, y = ey + 35 * (1 - u * u) + 2; sc.beginPath(); sc.moveTo(x, y); sc.lineTo(x - 14, y + 26); sc.stroke(); }   // lashes
    sc.strokeStyle = 'rgba(60,30,20,0.35)'; sc.lineWidth = 3; for (let i = 0; i < 5; i++) { sc.beginPath(); sc.moveTo(ex - 250 + i * 40, ey + 85 + i * 4); sc.lineTo(ex - 210 + i * 40, ey + 92 + i * 4); sc.stroke(); }
  } else {                                                         // SNAPS OPEN
    const hgt = 95 * op;
    sc.save(); sc.beginPath(); sc.moveTo(ex - ew, ey); sc.quadraticCurveTo(ex, ey - hgt * 1.6, ex + ew, ey - 10); sc.quadraticCurveTo(ex, ey + hgt * 1.3, ex - ew, ey); sc.closePath();
    sc.fillStyle = '#f4ece0'; sc.fill(); sc.clip();
    const ir = 120, ig = sc.createRadialGradient(ex, ey, 10, ex, ey, ir);
    ig.addColorStop(0, '#ff3b1a'); ig.addColorStop(0.7, '#b0100a'); ig.addColorStop(1, '#3a0000');
    sc.fillStyle = ig; sc.beginPath(); sc.arc(ex, ey, ir, 0, Math.PI * 2); sc.fill();
    // its black heart: a pinwheel of three black flames round a black core, turning
    const spin = now * 2.2;
    for (let k = 0; k < 3; k++) { const an = spin + k * Math.PI * 2 / 3; amaTongue(sc, ex + Math.cos(an) * 20, ey + Math.sin(an) * 20, an + 1.2, 95, 46, k * 4.1, now); }
    sc.fillStyle = '#000'; sc.beginPath(); sc.arc(ex, ey, 34, 0, Math.PI * 2); sc.fill();
    sc.restore();
    sc.stroke();
  }
  // THE TEAR OF BLOOD (two runs, like the reference: one short, one long)
  const tk = clamp((T - AMA.tear) / 1.6, 0, 1);
  if (tk > 0) for (const [ox, len, w0] of [[-150, 80, 22], [110, 240, 32]]) {
    const L = len * Math.min(1, tk * (ox > 0 ? 1 : 1.4)), x = ex + ox, y0 = ey + 32 + (ox > 0 ? -2 : 18);
    sc.fillStyle = '#6a0a0a'; sc.beginPath(); sc.moveTo(x - w0 / 2, y0); sc.lineTo(x - w0 * 0.35, y0 + L); sc.arc(x, y0 + L, w0 * 0.55, Math.PI, 0, true); sc.lineTo(x + w0 / 2, y0); sc.closePath(); sc.fill();
    sc.fillStyle = 'rgba(255,255,255,0.25)'; sc.fillRect(x - w0 * 0.15, y0 + 6, 3, L * 0.6);
  }
  sc.restore();
  // its black heart SWALLOWS THE SCREEN
  if (T > AMA.open + 0.1) {
    const k = clamp((T - AMA.open - 0.1) / (AMA.fire - AMA.open - 0.15), 0, 1), R = 40 + easeOut(k) * Math.hypot(SW, SH);
    sc.save(); sc.fillStyle = '#000'; sc.beginPath(); sc.arc(W / 2, H / 2 - 10, R, 0, Math.PI * 2); sc.fill(); sc.restore();
  }
}
// is he / are they in the middle of it? (nothing else can touch or move either of them till it's over)
const sceneHeld = f => !!(f && f.action && (f.action.type === 'fallSun' || f.action.type === 'fsVictim' || f.action.type === 'kiBladeVictim' || f.action.type === 'lionVictim' || ((f.action.type === 'kiBlade' || f.action.type === 'nightLion') && f.action.ph === 'scene')));
// where it all happens, worked out once, as he catches them: gy = the floor, D = the way they're taken, edge = where he stops
function kbPlaces(f, v) {
  const ringStage = !!stageDef.ring, pit = !!stageDef.pit, K = KI_BLADE;
  const L = ringStage ? ringL() : stageL(), R = ringStage ? ringR() : stageR(), mid = (L + R) / 2, gy = ringStage ? ringTop() : STAGE.y;
  const vx = clamp(v.x, L + 110, R - 110), D = Math.abs(vx - mid) <= K.middle ? f.face : vx > mid ? 1 : -1;
  // (THE PIT has walls instead of edges, and the wide stages' KO lines are close: they're kept well inside them)
  const lo = pit ? STAGE.x + 60 : BLAST.left + 440, hi = pit ? STAGE.x + STAGE.w - 60 : BLAST.right - 440;
  const out = D > 0 ? Math.min(R + K.off, hi) : Math.max(L - K.off, lo);
  const edge = D > 0 ? Math.min(R - 26, out - K.off - 20) : Math.max(L + 26, out + K.off + 20);   // (where HE ends up)
  return { gy, D, vx, edge, out, sL: L, sR: R };
}
function kbCatch(f, a, v) {                                        // THE CATCH
  const K = KI_BLADE, pw = powerOf(f) * (f.ultPower || 1) * (CHAR_DMG[f.char] || 1);
  stopKameCharge(v); stopShotCharge(v);
  Object.assign(a, kbPlaces(f, v));
  Object.assign(a, { ph: 'scene', t: 0, songT: 0, victim: v, startDmg: v.damage, fx0: f.x, fy0: f.y, vx0: v.x, vy0: v.y, beat: K.first - 1, lastHit: -9, hits: 0 });
  a.far = a.D > 0 ? a.sL + K.slide.far : a.sR - K.slide.far;     // (THE SLIDE: where they're shoved to - the far side from the edge they go off)
  a.vx = a.far + 2 * a.D * K.gap;                                // (...and swung over him: where they are at the drop)
  Object.assign(v, { vx: 0, vy: 0, shielding: false, flight: null, running: false, crouching: false });
  v.action = { type: 'kiBladeVictim', t: 0, by: f, pose: KB_V.caught };
  f.vx = f.vy = 0;
  v.damage += K.dmg.catch * pw; v.hitFlash = 0.12; v.lastHitBy = f; v.lastHitAt = time;
  slashLine(v.x, v.y - 55, a.F > 0 ? -0.25 : Math.PI + 0.25, 280, 0.25);
  burst(v.x, v.y - 55, [kiColorNow(f), '#ffffff'], 26, a.F > 0 ? 0 : Math.PI, 0.8, 800, { grav: 0 });
  hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 14); sfx.cut(0.9);
  playKbSong(f);
}
// a slash off the blade: from his hand, through where they're held, and on past them
function kbWave(f, a, k, kind) {
  const K = KI_BLADE, oy = kind === 'final' ? 0 : [-34, 22, -8, 38, -22, 8][k % 6];
  const x0 = a.edge + a.D * 46, y0 = a.gy - 62 + oy, x1 = a.out, y1 = a.gy - K.up - 50;
  a.waves.push({ k, kind, x0, y0, dx: x1 - x0, dy: y1 - y0, at: kbBeat(k), x: x0, y: y0, ang: Math.atan2(y1 - y0, x1 - x0), tilt: kind === 'final' ? 0 : [-0.5, 0.45, 0.1, -0.25, 0.6, -0.05][k % 6],
                 r: kind === 'final' ? K.finalR : kind === 'big' ? K.bigR : K.waveR, hit: new Set(), done: false });
}
function kbHitVictim(f, a, v, w, pw) {                            // one of them reaches the one he's caught
  const K = KI_BLADE, hx = v.x, hy = v.y - 50, col = kiColorNow(f);
  w.done = true; a.lastHit = a.songT; a.hits++;
  if (w.kind === 'final') { kbFinish(f, a, v, pw); return; }
  const big = w.kind === 'big';
  v.damage += (big ? K.dmg.big : K.dmg.wave) * pw; v.hitFlash = big ? 0.12 : 0.06; v.lastHitBy = f; v.lastHitAt = time;
  slashLine(hx, hy, w.ang + w.tilt + Math.PI / 2, big ? 320 : 170, big ? 0.2 : 0.1);
  burst(hx, hy, [col, '#ffffff'], big ? 30 : 6, w.ang, 0.8, big ? 1150 : 700, { grav: 0 });
  shake = Math.max(shake, big ? 20 : 7);
  if (big) { sfx.hit(0.6); ring(hx, hy); camPunch = Math.max(camPunch, 0.5); auraWaves.push({ x: hx, y: hy, t: 0, dur: 0.3, max: 130, color: col }); }
}
function kbFinish(f, a, v, pw) {                                  // THE LAST ONE: they're launched
  const col = kiColorNow(f), x = v.x, y = v.y - 50;
  a.ended = true; a.launched = v; a.victim = null; a.cam = null; v.action = null;
  knock(v, kbEnd(KI_BLADE.end, a.startDmg), a.D, pw, x, y, { fighter: f }); v.lastHitBy = f; v.lastHitAt = time;
  for (let q = 0; q < 3; q++) auraWaves.push({ x, y, t: -q * 0.05, dur: 0.5, max: 150 + 90 * q, color: q === 1 ? '#ffffff' : col });
  for (const r of [-0.8, 0, 0.8]) slashLine(x, y, Math.PI / 2 + r, 380, 0.3);
  burst(x, y, [col, '#ffffff'], 60, a.D > 0 ? 0 : Math.PI, 0.8, 1400, { grav: 0 });
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x, y, ang: 0, all: false, focus: true };
  hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 30); camPunch = 1;   // (the sound's the final slash's own + the launch's)
}
function stepKiBlade(f, a, dt) {
  const K = KI_BLADE, F = a.F, pw = powerOf(f) * (f.ultPower || 1) * (CHAR_DMG[f.char] || 1), col = kiColorNow(f);
  for (const q of a.arcs) q.t += dt;
  a.arcs = a.arcs.filter(q => q.t < q.life);
  f.vx = f.vy = 0;
  if (a.ph === 'dash') {                                          // ---- THE DASH CATCH ----
    const D = K.dash;
    a.lit = clamp(a.t / D.wind, 0, 1);
    if (a.t < D.wind) { a.pose = KB_P.wind; return; }
    if (!a.ev.has('go')) { a.ev.add('go'); sfx.whoosh(true); playKbSfx('big', 0.9, 1.05); burst(f.x, f.y - 50, [col, '#ffffff'], 16, F > 0 ? Math.PI : 0, 0.5, 600, { grav: 0 }); }
    a.pose = { ...KB_P.dash, raw: true };
    let nx = f.x + F * D.v * dt;
    if (f.ground && f.y >= STAGE.y - 1 && !wideFloor()) nx = clamp(nx, Math.min(f.x, STAGE.x + 12), Math.max(f.x, STAGE.x + STAGE.w - 12));   // (stops at the edge)
    f.x = nx; rgTrail(f, a, 'pc', col, 0.22);
    const hx = f.x + F * 48, hy = f.y - 58;
    ubSweep(f, hx, hy, D.r, K.dmg.cut * 2 * pw, F, a, 'kiBlade');
    for (const t of fighters) {
      if (t === f || a.ev.has(t) || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || t.halo > 0 || isIntangible(t)) continue;
      if (!circleHitsFighter(hx, hy, D.r, t)) continue;
      if (dashUltParried(f, t, hx, hy)) { if (f.action === a) f.action = { type: 'land', t: 0, dur: D.miss }; return; }   // (a perfect block repels it)
      if (t.minion || powerUpLocked(t) || unstoppable(t)) {        // (a clone, or someone who can't be held: just the cut - he carries on)
        a.ev.add(t); applyHit(t, { dmg: 8, base: 300, growth: 3, angle: 40, ultHit: true }, F, powerOf(f) * (f.ultPower || 1), hx, hy, { fighter: f });
        if (f.action !== a) return;
        continue;
      }
      kbCatch(f, a, t); return;
    }
    if (a.t >= D.wind + D.time) { painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'MISSED!', big: false }); f.action = { type: 'land', t: 0, dur: D.miss }; }
    return;
  }
  // ---- ON THE SONG'S CLOCK (locked to the sound itself when it's playing, offline) ----
  a.songT += dt / uiRealRate();
  { const h = f.kbSong; if (h && h.el && !h.el.paused && !h.el.ended && !netActive()) { const ct = h.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; } }
  const T = a.songT, D = a.D, ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  let v = a.victim;
  if (v && (!fighters.includes(v) || v.respawnTimer > 0 || v.out)) v = a.victim = null;
  if (!v && !a.ended) { a.cam = null; stopKbSong(f, 0.5); f.action = { type: 'land', t: 0, dur: 0.3 }; return; }   // (they're gone)
  f.ground = true; f.onPlatform = null; a.lit = 1;
  const cutT = kbBeat(K.cutAt), side = -D * K.gap;
  if (T < K.stab) {                                               // THE SLIDE, the swing, the scream: waiting for the drop
    const S = K.slide, G = K.gap, sx = a.far + D * G;               // (sx: where he stands once they're swung over him)
    let base = KB_P.stand;
    if (T < S.arrive) {                                            // SHOVED along the floor on the blade, to the far side
      const p = easeOut(clamp(T / S.pull, 0, 1)), m = rgSmooth(clamp((T - S.go) / (S.arrive - S.go), 0, 1));
      v.x = lerp(a.vx0, a.far, m); v.y = lerp(a.vy0, a.gy, p);
      f.x = lerp(a.fx0, v.x + D * G, p); f.y = lerp(a.fy0, a.gy, p); f.face = -D; v.face = D;
      const sp = Math.sin(m * Math.PI);
      base = { ...lerpPose(KB_P.stand, KB_P.dash, 0.35 + 0.5 * sp), kb: lerp(KB_P.stand.kb, KB_P.dash.kb, 0.7), raw: true };
      v.action.pose = { ...lerpPose(KB_V.caught, KB_V.hitA, 0.4 + 0.5 * sp), raw: true };
      if (sp > 0.15) {
        rgTrail(f, a, 'pc', col, 0.1);
        if ((a.dustT = (a.dustT || 0) - dt) <= 0) { a.dustT = 0.04; dust(v.x, a.gy, 3, 1.3); dust(f.x, a.gy, 2, 1); }
        if (Math.random() < dt * 40 * sp) particles.push({ x: v.x + D * 10, y: a.gy - 3, vx: D * (200 + Math.random() * 300), vy: -120 - Math.random() * 220, life: 0.35, max: 0.35, size: 2 + Math.random() * 2, color: Math.random() < 0.5 ? col : '#ffffff', type: 'bit', grav: 900 });
        shake = Math.max(shake, 3 + 4 * sp);
      }
    } else if (T < S.swing) {                                      // PINNED at the far side on the blade - skidding to a stop, then held up
      const k = clamp((T - S.arrive) / 0.25, 0, 1), wob = Math.sin(T * 38) * (1 - k * 0.6);
      v.x = a.far + D * 3 * wob; v.y = a.gy - 26 * easeOut(k); f.x = v.x + D * G; f.y = a.gy; f.face = -D; v.face = D;
      base = { ...lerpPose(KB_P.dash, KB_P.stand, easeOut(k)), kb: lerp(KB_P.dash.kb, KB_P.stand.kb, 0.5), raw: true };
      v.action.pose = { ...lerpPose(KB_V.hitA, KB_V.hang, easeOut(k)), raw: true };
      if (ev('skid')) { dust(v.x, a.gy, 10, 1.8); dust(f.x, a.gy, 6, 1.4); shake = Math.max(shake, 14); sfx.hit(0.4); }
      if (Math.random() < dt * 14) particles.push({ x: v.x + (Math.random() - 0.5) * 20, y: v.y - 50, vx: (Math.random() - 0.5) * 120, vy: -80 - Math.random() * 120, life: 0.3, max: 0.3, size: 2 + Math.random() * 2, color: Math.random() < 0.5 ? col : '#ffffff', type: 'bit', grav: 0 });
    } else if (T < S.flip) {                                       // SWUNG over his head - to the other side of him
      const u = easeInOut(clamp((T - S.swing) / (S.flip - S.swing), 0, 1));
      f.x = sx; f.y = a.gy; f.face = u < 0.5 ? -D : D;
      v.x = sx + D * G * lerp(-1, 1, u); v.y = a.gy - Math.sin(u * Math.PI) * 150; v.face = u < 0.5 ? D : -D;
      base = { ...KB_P.giant, raw: true }; v.action.pose = { ...KB_V.hang, raw: true };
      if (ev('swing')) { sfx.whoosh(true); playKbSfx('big', 0.7, 1.1); }
    } else {
      const u = easeOut(clamp((T - S.flip) / 0.1, 0, 1));
      f.x = sx; f.y = a.gy; f.face = D; v.x = a.vx; v.y = lerp(a.gy - 20, a.gy, u); v.face = -D;
      v.action.pose = KB_V.caught;
      if (ev('slam')) { dust(v.x, a.gy, 8, 1.6); shake = Math.max(shake, 12); sfx.hit(0.5); }
    }
    v.ground = v.y >= a.gy - 1; v.onPlatform = null;
    const d = clamp((T - (K.stab - 0.7)) / 0.45, 0, 1);            // (...and the blade drawn back, just before it)
    const pu = clamp((T - K.scream) / 0.3, 0, 1);                  // THE SCREAM: he powers up with it (like a transformation - but he doesn't)
    if (pu > 0) {
      const sh = Math.sin(T * 60) * (1 - d);
      base = { ...lerpPose(KB_P.stand, { ...KB_P.power, lean: KB_P.power.lean + sh * 0.05 }, easeOut(pu)), kb: lerp(KB_P.stand.kb, KB_P.power.kb, easeOut(pu)), raw: true };
      a.lit = 1 + 0.45 * pu * (1 - d);                             // (the blade flares up with him)
      if (d < 1) {
        const cy = f.y - 55;
        shake = Math.max(shake, 6 + 6 * pu);
        if ((a.puWave = (a.puWave ?? 0) - dt) <= 0) { a.puWave = 0.22; auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.5, max: 170, color: col }); }
        if (Math.random() < dt * 40) particles.push({ x: f.x + (Math.random() - 0.5) * 260, y: a.gy - 2, vx: 0, vy: -260 - Math.random() * 420, life: 0.6, max: 0.6, size: 2 + Math.random() * 4, color: Math.random() < 0.5 ? '#806b5a' : '#b4b4bb', type: 'bit', grav: 0 });   // (rocks lifting off the floor)
        if (Math.random() < dt * 50) { const g = Math.random() * Math.PI * 2, r = 40 + Math.random() * 30; particles.push({ x: f.x + Math.cos(g) * r, y: cy + Math.sin(g) * r * 1.4, vx: 0, vy: -500 - Math.random() * 300, life: 0.35, max: 0.35, size: 2 + Math.random() * 2, color: Math.random() < 0.5 ? col : '#ffffff', type: 'bit', grav: 0 }); }
        if (T >= K.beam.at && ev('scream')) { auraWaves.push({ x: f.x, y: cy, t: 0, dur: 0.45, max: 260, color: '#ffffff' }); burst(f.x, cy, [col, '#ffffff'], 30, 0, Math.PI * 2, 700, { grav: 0 }); camPunch = Math.max(camPunch, 0.5); }
      }
    }
    a.pose = d > 0 ? { ...lerpPose(base, KB_P.draw, easeOut(d)), kb: lerp(base.kb, KB_P.draw.kb, easeOut(d)), raw: true } : base;
  } else if (T < cutT) {                                          // THE STAB - driven all the way to the edge on the blade
    f.face = D; v.face = -D;
    const jab = easeOut(clamp((T - K.stab) / 0.08, 0, 1)), go = rgSmooth(clamp((T - K.stab - 0.25) / (cutT - K.stab - 0.35), 0, 1));
    const gap = lerp(K.gap, 50, jab);
    a.pose = { ...lerpPose(KB_P.draw, KB_P.stab, jab), kb: lerp(KB_P.draw.kb, KB_P.stab.kb, jab), raw: true }; v.action.pose = { ...lerpPose(KB_V.caught, KB_V.stab, jab), raw: true };
    v.x = lerp(a.vx, a.edge + D * 50, go); f.x = v.x - D * gap; f.y = v.y = a.gy;
    if (ev('stab')) {
      v.damage += K.dmg.stab * pw; v.hitFlash = 0.2; v.lastHitBy = f; v.lastHitAt = time;
      impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: v.x, y: v.y - 55, ang: 0, all: false, focus: true };
      burst(v.x + D * 14, v.y - 58, [col, '#ffffff'], 46, D > 0 ? 0 : Math.PI, 0.45, 1300, { grav: 0 }); ring(v.x, v.y - 58);
      auraWaves.push({ x: v.x, y: v.y - 58, t: 0, dur: 0.4, max: 190, color: col });
      hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 24); camPunch = 1; sfx.cut(1.2); sfx.huge();
    }
    if (go > 0 && go < 1) { rgTrail(f, a, 'pc', col, 0.16); a.dustT = (a.dustT || 0) - dt; if (a.dustT <= 0) { a.dustT = 0.05; dust(v.x, a.gy, 3, 1.2); } }
  } else {
    // THE FLURRY
    f.x = a.edge; f.y = a.gy; f.face = D; a.pc = null;
    if (ev('cut')) {                                               // cut off the blade: off the stage they go
      v.damage += K.dmg.cut * pw; v.hitFlash = 0.15; v.lastHitBy = f; v.lastHitAt = time;
      slashLine(v.x, v.y - 55, D > 0 ? -0.7 : Math.PI + 0.7, 320, 0.25); burst(v.x, v.y - 55, [col, '#ffffff'], 34, D > 0 ? -0.4 : Math.PI + 0.4, 0.6, 1000, { grav: 0 });
      a.arcs.push({ t: 0, life: 0.2, from: -2.2, to: 0.9, r: 110 });
      hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 18); playKbSfx('big', 1, 0.9);
    }
    const n = Math.floor((T - K.stab) / K.step + 1e-6);             // (the beat it's on)
    while (a.beat < Math.min(n, K.last)) {                         // A SLASH ON EVERY BEAT
      const b = ++a.beat, c = KB_CUTS[b % KB_CUTS.length], big = kbBig(b);
      kbWave(f, a, b, big ? 'big' : 'wave');
      a.arcs.push({ t: 0, life: big ? 0.16 : 0.1, from: c[2], to: c[3], r: big ? 145 : 108 });
      if (big) playKbSfx('big', 1, 0.84); else playKbSfx('slash', b % 2 ? 0.8 : 1, KB_RATES[b % KB_RATES.length]);
    }
    if (n >= K.final && ev('final')) { kbWave(f, a, K.final, 'final'); a.arcs.push({ t: 0, life: 0.3, from: -2.4, to: 0.8, r: 190 }); playKbSfx('final'); shake = Math.max(shake, 16); }
    if (n > K.last && n < K.final) {                               // (the last one: both hands, all of it)
      a.lit = 1 + 1.1 * easeOut(clamp((T - kbBeat(K.last + 1)) / (K.step * 4), 0, 1)); a.pose = KB_P.giant;
    } else if (n >= K.final) { a.lit = 2.1; a.pose = KB_P.over; }
    else if (n < K.first) { const u = easeOut(clamp((T - cutT) / 0.12, 0, 1)); a.pose = { ...lerpPose(KB_P.giant, KB_P.over, u), kb: lerp(-2.2, 0.9, u) }; }
    else {
      const c = KB_CUTS[n % KB_CUTS.length], u = easeOut(clamp((T - kbBeat(n)) / (K.step * 0.6), 0, 1)), s2 = n % 2 ? 0.15 : -0.1;
      a.pose = { ...pose({ lean: c[4], bob: -8, armA: [lerp(c[0], c[1], u), 0.05], armB: [-0.9 + s2, -0.8], legA: [0.85 + s2, 0.6], legB: [-0.85 + s2, 0.3] }), kb: lerp(c[2], c[3], u) };
    }
    a.pose = { ...a.pose, raw: true };
    if (v) {                                                       // where they're held: out past the edge, rocked by every hit
      const k = easeOut(clamp((T - cutT) / (K.step * 4), 0, 1)), rock = Math.max(0, 1 - (T - a.lastHit) / K.step), sg = a.hits % 2 ? 1 : -1;
      v.x = lerp(a.edge + D * 50, a.out, k) + D * 18 * rock; v.y = lerp(a.gy, a.gy - K.up, k) - Math.sin(k * Math.PI) * 50 + sg * 7 * rock;
      v.ground = false; v.onPlatform = null; v.face = -D;
      v.action.pose = { ...lerpPose(KB_V.hang, sg > 0 ? KB_V.hitA : KB_V.hitB, Math.sqrt(rock)), raw: true };   // (snapped back by each hit, going limp before the next)
    }
  }
  if (v) { v.vx = v.vy = 0; v.shielding = false; }
  // THE KI SLASHES: the one he's caught takes each on the beat after it was thrown - anyone else is hit wherever it meets them
  for (const w of a.waves) {
    const u = (T - w.at) / K.step, u0 = w.u || 0; w.u = u; w.x = w.x0 + w.dx * u; w.y = w.y0 + w.dy * u;
    if (!w.done && u >= 1 && a.victim) kbHitVictim(f, a, a.victim, w, pw);
    if (f.action !== a) return;
    const subs = Math.max(1, Math.ceil((u - u0) * Math.hypot(w.dx, w.dy) / (w.r * 0.8)));   // (a long frame can't make it skip over someone)
    for (let q = 1; q <= subs; q++) {
      const uq = lerp(u0, u, q / subs), wx = w.x0 + w.dx * uq, wy = w.y0 + w.dy * uq;
      for (const t of fighters) {
        if (t === f || t === a.victim || w.hit.has(t) || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || t.halo > 0) continue;
        if (w.kind === 'final' && a.ended && t === a.launched) continue;
        if (!circleHitsFighter(wx, wy, w.r, t)) continue;
        w.hit.add(t);
        const fin = w.kind === 'final', big = w.kind === 'big';
        let st = a.starts.find(q => q.t === t);                    // (what % they were on when these started hitting them - a fresh count if they got away)
        if (!st) a.starts.push(st = { t, dmg: t.damage, at: T }); else if (T - st.at > 1 || t.damage < st.dmg) st.dmg = t.damage;
        st.at = T;
        const ok = applyHit(t, fin ? kbEnd(K.endOther, st.dmg) : { dmg: big ? K.dmg.other * 4 : K.dmg.other, base: 60, growth: 0, angle: 20, noStop: true, ultHit: true }, D, powerOf(f) * (f.ultPower || 1), wx, wy, { by: f });
        if (f.action !== a) return;
        if (ok && !fin && t.action && t.action.type === 'hitstun' && !t.action.crit) {        // CAUGHT: held in the stream of them (block or dodge it before it hits)
          let c = a.caught.find(q => q.t === t); if (!c) a.caught.push(c = { t });
          c.x = t.x; c.y = wy + 50; c.until = w.k >= K.last - 2 ? kbBeat(K.final + 4) : T + 0.25;   // (the last few hold them right through the wind-up, for the giant one)
        }
      }
    }
    if (w.u * Math.hypot(w.dx, w.dy) > K.reach) w.gone = true;
  }
  a.waves = a.waves.filter(w => !w.gone);
  // ANYONE ELSE CAUGHT is held right where the slashes hit them for as long as they keep coming (till just past the next beat)
  a.caught = a.caught.filter(c => T < c.until && !a.ended && fighters.includes(c.t) && c.t.respawnTimer <= 0 && c.t.action && c.t.action.type === 'hitstun' && !c.t.action.crit);
  for (const c of a.caught) {
    const t = c.t, ta = t.action; ta.dur = Math.max(ta.dur, (ta.t || 0) + 0.12);
    t.vx = clamp((c.x - t.x) * 8, -300, 300); t.vy = clamp((c.y - t.y) * 8, -300, 300);
  }
  // the camera: in close for the stand-off - but only when it's just the two of them (nobody else is playing on)
  const duel = v && !fighters.some(o => o !== f && o !== v && !o.minion && !o.out && !allies(f, o));
  const beamUp = T >= K.beam.at - 0.3 && T < K.beam.end + K.beam.out;    // (pulled back for the beam: it goes right up off the top)
  a.cam = !duel ? null : T < K.slide.arrive ? { x: (f.x + v.x) / 2, y: a.gy - 80, z: 1.15, speed: 11 }
        : T < K.stab ? { x: (f.x + v.x) / 2, y: a.gy - (beamUp ? 150 : 80), z: beamUp ? 1.1 : 1.3 + 0.2 * (T / K.stab), speed: 4 }
        : T < cutT ? { x: (f.x + v.x) / 2, y: a.gy - 90, z: 1.35, speed: 7 } : { x: (a.edge + a.out) / 2, y: a.gy - 100, z: 1.2, speed: 5 };
  if (T >= K.len) { if (a.victim) kbFinish(f, a, a.victim, pw); stopKbSong(f, K.fade); f.action = { type: 'land', t: 0, dur: 0.35 }; }
}
// (drawn BEHIND the fighters) THE BEAM: a wide column of light bursting up out of him into the heavens, on the scream -
// through the scream - then gone. (Looks only: his rage. Nothing about him changes.)
function drawKiBladeBack() {
  const K = KI_BLADE, B = K.beam;
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'kiBlade' || a.ph !== 'scene' || f.respawnTimer > 0) continue;
    const T = a.songT; if (T < B.at || T > B.end + B.out) continue;
    const up = easeOut(clamp((T - B.at) / B.rise, 0, 1)), out = clamp((B.end + B.out - T) / B.out, 0, 1), al = Math.min(1, out * 1.2);
    const now = performance.now() / 1000, col = kiColorNow(f), x = f.x, y0 = f.y + 6;
    const top = lerp(y0, Math.min(BLAST.top, y0 - 1500) - 1500, up);
    const w = B.w * (0.55 + 0.45 * up) * (0.4 + 0.6 * out) * (1 + 0.06 * Math.sin(now * 45));
    ctx.save();
    if (sketch) { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.globalAlpha = al; ctx.strokeRect(x - w / 2, top, w, y0 - top); ctx.restore(); continue; }
    ctx.globalCompositeOperation = 'lighter';
    for (const [mul, a1] of [[1.9, 0.18], [1.25, 0.4], [0.85, 0.75]]) {   // (the glow round it, the beam, its body)
      const ww = w * mul, g = ctx.createLinearGradient(x - ww / 2, 0, x + ww / 2, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = al * a1; ctx.fillStyle = g; ctx.fillRect(x - ww / 2, top, ww, y0 - top);
    }
    const cw = w * 0.42, g2 = ctx.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0);   // (the white-hot core)
    g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,1)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = al; ctx.fillStyle = g2; ctx.fillRect(x - cw / 2, top, cw, y0 - top);
    ctx.globalAlpha = al * 0.8; ctx.fillStyle = '#ffffff';                    // (light streaming UP it)
    for (let i = 0; i < 14; i++) {
      const sx = x + (hash(i * 3.3) - 0.5) * w * 0.8, len = 60 + 120 * hash(i * 1.7), sp = 1400 + 900 * hash(i * 5.1);
      const sy = y0 - ((now * sp + hash(i * 9.9) * 2000) % 1400);
      if (sy - len > top) ctx.fillRect(sx - 1.5, sy - len, 3, len);
    }
    const fl = ctx.createRadialGradient(x, y0 - 4, 0, x, y0 - 4, w * 1.4);   // (where it leaves the ground)
    fl.addColorStop(0, 'rgba(255,255,255,0.9)'); fl.addColorStop(0.35, col); fl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = al * 0.7; ctx.fillStyle = fl; ctx.save(); ctx.translate(x, y0 - 4); ctx.scale(1, 0.35); ctx.translate(-x, -(y0 - 4));
    ctx.fillRect(x - w * 1.4, y0 - 4 - w * 1.4, w * 2.8, w * 2.8); ctx.restore();
    ctx.restore();
  }
}
// (drawn over the fighters) the blade, the arcs it leaves, and the ki slashes
function kbCrescent(x, y, ang, r, col, al, sk) {                  // one crescent, its belly leading the way
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const shape = (k, d) => { ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * k); ctx.quadraticCurveTo(r * d, 0, -r * 0.55, r * k); ctx.quadraticCurveTo(r * (d - 0.75), 0, -r * 0.55, -r * k); ctx.closePath(); };
  ctx.globalAlpha = al;
  if (sk) { ctx.strokeStyle = col; ctx.lineWidth = 2.5; shape(1, 0.9); ctx.stroke(); }
  else {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = al * 0.35; ctx.fillStyle = col; shape(1.2, 1.15); ctx.fill();
    ctx.globalAlpha = al; shape(1, 0.9); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#ffffff'; shape(0.72, 0.78); ctx.fill();
  }
  ctx.restore();
}
const KB_HILT = { grip: '#1c2b4a', wrap: '#8fb4d8', gold: '#e0ac3c', goldD: '#80591a', front: 11, back: 15 };   // (the HANDLE: how far it runs in front of / behind his fist)
function drawKbHilt(h, g, col) {                                  // a wrapped grip through his fist, a swept gold guard (a ki gem in it), a gold pommel
  const C = KB_HILT;
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(g); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const body = (w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-C.back, 0); ctx.lineTo(C.front, 0); ctx.stroke(); };
  const guard = () => { ctx.beginPath(); ctx.moveTo(C.front - 2, -3.5); ctx.quadraticCurveTo(C.front, -8, C.front + 7, -13); ctx.quadraticCurveTo(C.front + 5, -5, C.front + 5, 0);
    ctx.quadraticCurveTo(C.front + 5, 5, C.front + 7, 13); ctx.quadraticCurveTo(C.front, 8, C.front - 2, 3.5); ctx.closePath(); };
  if (sketch) {
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2; ctx.fillStyle = PAPER;
    ctx.beginPath(); ctx.rect(-C.back, -3, C.back + C.front, 6); ctx.fill(); ctx.stroke(); guard(); ctx.fill(); ctx.stroke();
    for (let x = -C.back + 4; x < C.front - 3; x += 5) { ctx.beginPath(); ctx.moveTo(x, -3); ctx.lineTo(x + 3, 3); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(-C.back - 2, 0, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    body(8.4, '#0a1020'); body(6, C.grip);
    ctx.strokeStyle = C.wrap; ctx.lineWidth = 1.3;
    for (let x = -C.back + 2; x < C.front - 3; x += 5) { ctx.beginPath(); ctx.moveTo(x, -2.8); ctx.lineTo(x + 3.2, 2.8); ctx.stroke(); }
    ctx.fillStyle = C.gold; ctx.strokeStyle = C.goldD; ctx.lineWidth = 1.5;
    guard(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-C.back - 2, 0, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(C.front + 1.5, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawKiBlade() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'kiBlade' || f.respawnTimer > 0 || !a.pose) continue;
    const col = kiColorNow(f), F = f.face, B = onePunchBody(f, f.disp || a.pose), fist = B.hand, at = b => (F > 0 ? b : Math.PI - b);
    const sh = { x: f.x, y: f.y - 62 * B.S };
    for (const q of a.arcs) {                                      // the ARC each cut leaves in the air
      const u = clamp(q.t / q.life, 0, 1), head = lerp(q.from, q.to, easeOut(clamp(u * 2, 0, 1))), tail = lerp(q.from, q.to, u * u);
      const pts = []; for (let i = 0; i <= 12; i++) pts.push(at(lerp(tail, head, i / 12)));
      ctx.save(); ctx.globalAlpha = (1 - u) * 0.75; if (!sketch) ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = col; ctx.beginPath();
      pts.forEach((g, i) => { const x = sh.x + Math.cos(g) * q.r, y = sh.y + Math.sin(g) * q.r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      pts.reverse().forEach((g, i) => { const rr = q.r * (0.5 + 0.5 * (i / 12)); ctx.lineTo(sh.x + Math.cos(g) * rr, sh.y + Math.sin(g) * rr); });
      ctx.closePath(); if (sketch) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke(); } else ctx.fill();
      ctx.restore();
    }
    for (const w of a.waves) {                                     // the KI SLASHES
      const d = (w.u || 0) * Math.hypot(w.dx, w.dy), al = clamp((KI_BLADE.reach - d) / 260, 0, 1);
      if (!sketch) for (const b of [0.05, 0.1]) kbCrescent(w.x - w.dx * b, w.y - w.dy * b, w.ang + w.tilt, w.r * 0.9, col, al * (0.3 - b * 2), false);
      kbCrescent(w.x, w.y, w.ang + w.tilt, w.r, col, al, sketch);
    }
    const g = at(a.pose.kb || 0), len = 92 * a.lit, flick = 1 + 0.05 * Math.sin(time * 70), ux = Math.cos(g), uy = Math.sin(g), wd = 1 + 0.5 * Math.max(0, a.lit - 1);   // THE BLADE (out of the guard)
    const h = { x: fist.x + ux * (KB_HILT.front + 3), y: fist.y + uy * (KB_HILT.front + 3) };
    const blade = (L, w) => { ctx.beginPath(); ctx.moveTo(h.x - uy * w, h.y + ux * w); ctx.lineTo(h.x + ux * L * 0.82 - uy * w, h.y + uy * L * 0.82 + ux * w);
      ctx.lineTo(h.x + ux * L, h.y + uy * L); ctx.lineTo(h.x + ux * L * 0.82 + uy * w, h.y + uy * L * 0.82 - ux * w); ctx.lineTo(h.x + uy * w, h.y - ux * w); ctx.closePath(); };
    ctx.save(); ctx.lineJoin = 'round';
    if (sketch) { ctx.strokeStyle = col; ctx.lineWidth = 2.5; blade(len, 4 * wd); ctx.stroke(); }
    else {
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col;
      ctx.globalAlpha = 0.22; blade(len * 1.06 * flick, 11 * wd); ctx.fill();
      ctx.globalAlpha = 0.5; blade(len * 1.02 * flick, 7 * wd); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; blade(len, 4.6 * wd); ctx.fill();
      ctx.fillStyle = '#ffffff'; blade(len * 0.96, 2.4 * wd); ctx.fill();
      const gl = ctx.createRadialGradient(h.x + ux * 6, h.y + uy * 6, 0, h.x + ux * 6, h.y + uy * 6, 13 * wd); gl.addColorStop(0, 'rgba(255,255,255,0.75)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(h.x + ux * 6, h.y + uy * 6, 13 * wd, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawKbHilt(fist, g, col);
    if (!sketch) { ctx.fillStyle = bodyColorOf(f); ctx.beginPath(); ctx.arc(fist.x, fist.y, 4.6 * B.S, 0, Math.PI * 2); ctx.fill(); }   // (his fist, closed round the grip)
  }
}
// NIGHT LION: how wide a floor there is to drive them along
function nlPlaces(f, v) {
  const ringStage = !!stageDef.ring, L = ringStage ? ringL() : stageL(), R = ringStage ? ringR() : stageR(), gy = ringStage ? ringTop() : STAGE.y;
  return { gy, x1: clamp(clamp(v.x, L + 60, R - 60) + f.face * NIGHT_LION.far, L + 90, R - 90) };
}
function nlCatch(f, a, v) {                                        // THE BOOT LANDS
  const K = NIGHT_LION, F = a.F, pw = powerOf(f) * (f.ultPower || 1) * (CHAR_DMG[f.char] || 1);
  stopKameCharge(v); stopShotCharge(v);
  Object.assign(a, nlPlaces(f, v));
  Object.assign(a, { ph: 'scene', t: 0, songT: 0, victim: v, startDmg: v.damage, vx0: v.x, vy0: v.y, fx0: f.x, fy0: f.y, n: 0, pc: null, freeze: !fighters.some(o => o !== f && o !== v && !o.minion && !o.out && !o.dead && !(o.halo > 0)) });   // (freeze: only the two of them left - the match waits, and it gets its own camera)
  Object.assign(v, { vx: 0, vy: 0, shielding: false, flight: null, running: false, crouching: false });
  v.action = { type: 'lionVictim', t: 0, by: f, pose: NL_V.fold }; v.face = -F;
  f.vx = f.vy = 0;
  v.damage += K.dmg.catch * pw; v.hitFlash = 0.2; v.lastHitBy = f; v.lastHitAt = time;
  burst(v.x, v.y - 55, ['#ff3a1e', '#ffd08a', '#ffffff'], 40, F > 0 ? 0 : Math.PI, 0.7, 1200, { grav: 0 }); ring(v.x, v.y - 55);
  hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 24); camPunch = 1; sfx.huge(); sfx.clash();
}
function nlFinish(f, a, v, pw) {                                  // ...and they come out of the other side of it
  const K = NIGHT_LION, x = v.x, y = v.y - 50;
  a.ended = true; a.victim = null; a.cam = null; a.freeze = false; v.action = null;
  knock(v, nlEnd(K.end, a.startDmg), a.F, pw, x, y, { fighter: f }); v.lastHitBy = f; v.lastHitAt = time;
  for (let q = 0; q < 3; q++) auraWaves.push({ x, y, t: -q * 0.05, dur: 0.5, max: 170 + 90 * q, color: q === 1 ? '#ffe2b0' : '#ff3a1e' });
  burst(x, y, ['#ff3a1e', '#ffb04a', '#ffffff'], 60, a.F > 0 ? 0 : Math.PI, 0.8, 1400, { grav: 0 });
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x, y, ang: 0, all: false, focus: true };
  hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 30); camPunch = 1; sfx.huge();
  for (const t of fighters) {                                      // (anyone else stood in it)
    if (t === f || t === v || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || t.halo > 0 || isIntangible(t) || !circleHitsFighter(x, y, K.blast, t)) continue;
    applyHit(t, nlEnd(K.endOther, t.damage), Math.sign(t.x - x) || a.F, powerOf(f) * (f.ultPower || 1), t.x, t.y - 50, { by: f });
    if (f.action !== a) return;
  }
}
function stepNightLion(f, a, dt) {
  const K = NIGHT_LION, F = a.F, pw = powerOf(f) * (f.ultPower || 1) * (CHAR_DMG[f.char] || 1), ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  f.vx = f.vy = 0;
  if (a.ph === 'dash') {                                          // ---- THE LION, AND THE DASH ----
    f.face = F;
    if (a.t < K.wind) {
      const u = a.t / K.wind; a.lit = u; a.pose = { ...lerpPose(NL_P.wind, NL_P.dig, u), raw: true };
      if (Math.random() < dt * 60) { const g = Math.random() * Math.PI * 2, r = 90 + Math.random() * 60; particles.push({ x: f.x + Math.cos(g) * r, y: f.y - 45 + Math.sin(g) * r * 0.7, vx: -Math.cos(g) * r * 3.4, vy: -Math.sin(g) * r * 2.4, life: 0.26, max: 0.26, size: 2 + Math.random() * 3, color: Math.random() < 0.6 ? '#ff3a1e' : '#ffc0a0', type: 'bit', grav: 0 }); }
      return;
    }
    a.lit = 1;
    if (ev('go')) { sfx.whoosh(true); sfxLion(1, 0.95); burst(f.x, f.y - 40, ['#ff3a1e', '#ffc0a0', '#ffffff'], 26, F > 0 ? Math.PI : 0, 0.7, 800, { grav: 0 }); if (f.ground) dust(f.x, f.y, 10, 1.6); shake = Math.max(shake, 8); f.ground = false; f.onPlatform = null; }
    const u = clamp((a.t - K.wind) / K.time, 0, 1);
    a.pose = { ...lerpPose(NL_P.dig, NL_P.kick, easeOut(clamp(u / 0.16, 0, 1))), raw: true };
    let nx = f.x + F * K.v * dt;
    if (a.low) nx = clamp(nx, Math.min(a.x0, STAGE.x + 12), Math.max(a.x0, STAGE.x + STAGE.w - 12));   // (stops at the edge)
    f.x = nx; f.y = a.y0 - K.rise * easeOut(clamp(u / 0.2, 0, 1)); f.ground = false; rgTrail(f, a, 'pc', '#ff3a1e', 0.2);
    const hx = f.x + F * K.ahead, hy = f.y - K.up;
    ubSweep(f, hx, hy, K.r, 8 * pw, F, a, 'nightLion');
    for (const t of fighters) {
      if (t === f || a.ev.has(t) || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || t.halo > 0 || isIntangible(t)) continue;
      if (!circleHitsFighter(hx, hy, K.r, t)) continue;
      if (dashUltParried(f, t, hx, hy)) { if (f.action === a) f.action = { type: 'land', t: 0, dur: K.miss }; return; }   // (a perfect block repels it)
      if (t.minion || powerUpLocked(t) || unstoppable(t)) {        // (a clone, or someone who can't be held: just the hit - he carries on)
        a.ev.add(t); applyHit(t, { dmg: 8, base: 300, growth: 3, angle: 40, ultHit: true }, F, powerOf(f) * (f.ultPower || 1), hx, hy, { fighter: f });
        if (f.action !== a) return;
        continue;
      }
      nlCatch(f, a, t); return;
    }
    if (u >= 1) { painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'MISSED!', big: false }); f.action = { type: 'land', t: 0, dur: K.miss }; }
    return;
  }
  // ---- IT CONNECTED ----
  a.songT += dt / uiRealRate();
  const T = a.songT; let v = a.victim;
  if (v && (!fighters.includes(v) || v.respawnTimer > 0 || v.out)) v = a.victim = null;
  if (!v && !a.ended) { f.action = { type: 'land', t: 0, dur: 0.3 }; return; }   // (they're gone)
  a.lit = 1; f.face = F; f.onPlatform = null;
  if (v) {
    const hit = (d, flash) => { v.damage += d * pw; v.hitFlash = flash; v.lastHitBy = f; v.lastHitAt = time; };
    const m = rgSmooth(clamp((T - 0.3) / (K.jaws + 0.1 - 0.3), 0, 1)), sink = easeOut(clamp(T / 0.12, 0, 1)), jit = T < K.jaws ? Math.sin(T * 90) * 3 : 0;
    v.x = lerp(a.vx0, a.x1, m); v.y = lerp(a.vy0, a.gy, rgSmooth(clamp(T / 0.7, 0, 1))) - 34 * Math.sin(Math.PI * clamp((T - 0.3) / (K.boom - 0.3), 0, 1));
    f.x = lerp(a.fx0, v.x - F * (K.gap - 12 * sink), clamp(T / 0.08, 0, 1)); f.y = lerp(a.fy0, v.y - 6, clamp(T / 0.1, 0, 1)); v.x += jit; v.face = -F; f.ground = v.ground = false;
    a.pose = { ...lerpPose(NL_P.kick, NL_P.push, clamp((T - 0.3) / 0.5, 0, 1)), raw: true };
    a.pose.lean += 0.05 * Math.sin(T * 21); a.pose.armA = [a.pose.armA[0] + 0.12 * Math.sin(T * 17), a.pose.armA[1]];
    const sh = Math.sin(T * 26); v.action.pose = { ...lerpPose(lerpPose(NL_V.fold, NL_V.drag, 0.5 + 0.5 * sh), NL_V.hang, clamp((T - K.bite) / 0.12, 0, 1)), raw: true };
    if (T >= K.drive && T < K.jaws) {                              // driven along on it
      const n = Math.min(K.hits, 1 + Math.floor((T - K.drive) / (K.jaws - K.drive) * K.hits));
      while (a.n < n) { a.n++; hit(K.dmg.drive, 0.05); burst(v.x, v.y - 55, ['#ff3a1e', '#ffd08a'], 8, F > 0 ? Math.PI : 0, 0.9, 700, { grav: 0 }); shake = Math.max(shake, 9); if (a.n % 2) sfx.hit(0.45); }
      rgTrail(f, a, 'pc', '#ff3a1e', 0.16);
      if ((a.dustT = (a.dustT || 0) - dt) <= 0) { a.dustT = 0.05; if (Math.abs(v.y - a.gy) < 60) dust(v.x, a.gy, 3, 1.2); }
    }
    if (T >= K.drive && ev('roar')) sfx.whoosh(true);
    if (T >= K.jaws && ev('jaws')) sfxLion(1.1, 0.62, 1.1);
    if (T >= K.bite && ev('bite')) { hit(K.dmg.bite, 0.2); shake = Math.max(shake, 26); sfx.slam(); sfx.huge(); burst(v.x, v.y - 55, ['#ff3a1e', '#ffffff'], 34, 0, Math.PI * 2, 900, { grav: 0 }); }
    if (T >= K.boom && ev('boom')) { shake = Math.max(shake, 30); camPunch = 1; sfx.huge(); sfx.beam(0.8); sfxLion(1.2, 1.1, 1.35); for (let q = 0; q < 3; q++) auraWaves.push({ x: v.x, y: v.y - 50, t: -q * 0.12, dur: 0.6, max: 200 + 60 * q, color: q % 2 ? '#ffe2b0' : '#ff3a1e' }); }
    if (T >= K.boom) { shake = Math.max(shake, 8); v.action.pose = { ...NL_V.hang, raw: true }; }
    if (T >= K.out) nlFinish(f, a, v, pw);
    if (f.action !== a) return;
  } else { f.x -= F * 160 * dt; a.pose = { ...lerpPose(NL_P.push, NL_P.done, clamp((T - K.out) / 0.1, 0, 1)), raw: true }; }
  const duel = v && !fighters.some(o => o !== f && o !== v && !o.minion && !o.out && !allies(f, o));   // (the camera: only when it's just the two of them)
  a.cam = !duel ? null : { x: v.x - F * 20, y: v.y - 60, z: T < K.boom ? 1.35 : 1.1, speed: 9 };
  if (T >= K.len) f.action = { type: 'land', t: 0, dur: 0.35 };
}
// THE LION, FLAT (SKETCH and PIXEL mode, or no 3D: 85-night-lion-3d.js draws the real one): a head, jaws and mane in one line round him
function nlFlat(f, a, over) {
  const F = a.F, T = a.songT || 0, scene = a.ph === 'scene', k = scene ? clamp((NIGHT_LION.out - T) / 0.4, 0, 1) : clamp(a.lit || 0, 0, 1), go = scene || a.t > NIGHT_LION.wind, jaw = scene ? (T < NIGHT_LION.jaws ? 0.55 : T < NIGHT_LION.bite ? 0.9 : 0.05) : go ? 0.7 : 0.15 + 0.2 * k;
  if (k <= 0) return;
  ctx.save(); ctx.translate(f.x + F * 8, f.y - 56); ctx.scale(F * (0.7 + 0.3 * k), 0.7 + 0.3 * k); ctx.lineJoin = 'round'; ctx.globalAlpha = k * (over ? 0.28 : 0.8);
  const m = [], n = 13; for (let i = 0; i <= n * 2; i++) { const g = lerp(-1.15, -Math.PI * 2 + 1.0, i / (n * 2)), r = i % 2 ? 84 : 128 + 16 * Math.sin(i * 2.1 + time * 17), q = go ? Math.max(0, -Math.cos(g)) * 90 * (i % 2 ? 0.2 : 1) : 0; m.push([Math.cos(g) * r * 0.85 - 14 - q, Math.sin(g) * r]); }
  ctx.fillStyle = '#c4122a'; ctx.strokeStyle = over ? '#ff3a4e' : '#ffc4b4'; ctx.lineWidth = 3;
  const shape = (P, fill = true) => { ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); if (fill && !sketch) { const g = ctx.globalAlpha; ctx.globalAlpha = g * 0.5; ctx.fill(); ctx.globalAlpha = g; } ctx.stroke(); };
  shape(m);
  shape([[-20, -52], [22, -62], [48, -44], [92, -34], [106, -22], [104, -2], [70, 2], [30, 6], [0, 6]]);                                 // the top of its head
  ctx.save(); ctx.translate(4, 6); ctx.rotate(jaw * 0.8); shape([[0, 0], [34, 8], [84, 4], [90, 20], [62, 34], [10, 28]]); shape([[70, 5], [74, -14], [80, 5]]); ctx.restore();
  shape([[80, 0], [86, 20], [92, 0]]); shape([[56, 2], [60, 14], [65, 2]]);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(30, -40); ctx.lineTo(54, -32); ctx.lineTo(36, -28); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawNightLionBack() { for (const f of fighters) { const a = f.action; if (a && a.type === 'nightLion' && f.respawnTimer <= 0) nlFlat(f, a, false); } }
function drawNightLion() { for (const f of fighters) { const a = f.action; if (a && a.type === 'nightLion' && f.respawnTimer <= 0) nlFlat(f, a, true); } }
// =====================================================================
//  FLAME KING'S COMEBACK: FALLING SUN
//  Knocked out - on ANY stock - with a FULL meter (once a match): he hangs right where he went out, and burns. On the song's
//  clock (sounds/battle/flameking-comeback.mp3 = 0:54 - 1:20 of the song, faded out over the last second), in REAL seconds:
//    0.5 / 1.46 / 2.88   his flame AURA: lit, bigger, then bigger and HOTTER. It burns HIM - and anyone inside it
//    4.16 - 4.94         he dashes at WHOEVER KNOCKED HIM OUT (gone? the nearest enemy) and grabs them. (A Z vanish / roll as he
//                        arrives slips it, a PERFECT BLOCK repels it - and then he burns out alone)
//    5.77                straight up, holding them over his head
//    7.18 - 20.97        THE SKY (everyone else is stopped): higher and higher, brighter and brighter (pulsing on the song's
//                        hits). 16.89 he turns over - 17.47 his jets light and they dive: MACH 1... MACH 10
//    20.97               ON THE DROP (1:15): back on the stage - the sky burning, a second sun up at the top of it
//    21.89               (just the two of them fighting) THE DIVE: the camera tears down with them, cut after cut on the beat,
//                        quicker and quicker. 23.27: his fire goes BLUE
//    24.42               the stage again, lit up blue and dead still... they cross ALL of it in a tenth of a second (24.77)
//    24.88               THE SLAM (1:18.9), in BLUE FLAME - right as the voice falls away. Both of them are KO'd - together (both on their last stock = a DRAW)
//  Where everyone is comes from the song's clock alone, so it's the same on every computer. The fire itself is only drawn.
// =====================================================================
const FSUN = { src: 'sounds/battle/flameking-comeback.mp3', vol: 1.0, len: 25.85, fade: 0.9, margin: 150, boom: 2.6,
  t: { lit: 0.5, big: 1.46, hot: 2.88, dash: 4.16, grab: 4.94, up: 5.77, sky: 7.18, apex: 10.35, flare: 13.02, flip: 16.89, jets: 17.47, stage: 20.97, chase: 21.89, blue: 23.27, ground: 24.42, hit: 24.77, slam: 24.88 },   // (slam: the beat right where the voice falls away - the song's 1:18.9)
  r: [75, 150, 240],                                               // (the aura's reach at each size - what you see is what burns)
  pulses: [10.35, 13.02, 13.37, 13.97, 14.83, 15.83, 16.11, 16.89],
  mach: [17.47, 17.85, 18.31, 18.72, 19.03, 19.34, 19.7, 19.97, 20.28, 20.74],
  shots: [[7.18, 'climb'], [9.07, 'low'], [10.35, 'edge'], [13.02, 'panels'], [14.83, 'sil'], [16.11, 'blaze'], [16.89, 'turn'], [17.47, 'dive'], [18.72, 'head'], [19.34, 'jets'], [19.97, 'inferno']],
  dive: [[21.89, 1.3, 60], [22.35, 1.9, 40], [22.81, 1.05, 130], [23.27, 1.45, 60], [23.73, 2.1, 40], [23.96, 1.1, 120], [24.19, 2.5, 50]],   // (the dive's cuts, on the beat and quicker and quicker: [when, zoom, how far ahead of them it looks])
  every: 0.15, burn: [0.3, 0.5, 0.8], skyBurn: 0.25,
  blast: { r: 420, dmg: 16, base: 560, growth: 3.6, angle: 60, ultHit: true } };
const FS_P = {   // him
  hurt:  { ...pose({ lean: 0.4, bob: -10, armA: [0.6, -1.4], armB: [0.3, -1.6], legA: [0.6, 1.0], legB: [-0.3, 1.1] }) },
  roar:  { ...pose({ lean: -0.28, bob: -4, armA: [1.9, -0.5], armB: [-1.9, 0.5], legA: [0.7, 0.6], legB: [-0.7, 0.6] }) },
  dash:  { ...pose({ lean: 1.1, bob: -8, armA: [1.7, 0], armB: [1.3, 0.1], legA: [-0.8, 0.4], legB: [-1.2, 0.5] }), raw: true },
  hold:  { ...pose({ lean: 0.15, bob: -8, armA: [1.6, -0.3], armB: [1.4, -0.4], legA: [0.8, 0.7], legB: [-0.7, 0.4] }), raw: true },
  lift:  { ...pose({ lean: 0, bob: 0, armA: [2.95, 0.05], armB: [-2.95, -0.05], legA: [0.1, 0.12], legB: [-0.1, 0.1] }), raw: true },
};
const FS_V = {   // them: held, then laid out flat across his hands
  held:  { ...pose({ lean: -0.3, bob: -2, armA: [0.9, -0.8], armB: [-0.6, 0.4], legA: [0.5, 0.6], legB: [-0.2, 0.7] }), raw: true },
  flat:  { ...pose({ lean: -0.1, armA: [2.1, -0.5], armB: [-1.9, 0.5], legA: [0.5, 0.7], legB: [-0.45, 0.5] }), raw: true },
};
const fsOk = (f, o) => !!(o && o !== f && fighters.includes(o) && !o.minion && !o.out && !o.dead && o.respawnTimer <= 0 && !allies(f, o) && !(o.action && o.action.type === 'sgWait'));
function fsFoe(f, by) {                                           // whoever knocked him out - if they're gone, the nearest enemy
  if (by && by.minion && by.owner) by = by.owner;                 // (one of Colbalias's clones did it: him)
  if (fsOk(f, by)) return by;
  let best = null, bd = Infinity;
  for (const o of fighters) if (fsOk(f, o)) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
const fsFall = T => { const t = FSUN.t; return T < t.chase ? 0.06 * clamp((T - t.stage) / (t.chase - t.stage), 0, 1) : T < t.ground ? lerp(0.06, 0.3, Math.pow((T - t.chase) / (t.ground - t.chase), 1.5)) : T < t.hit ? 0.3 : lerp(0.3, 1, clamp((T - t.hit) / (t.slam - t.hit), 0, 1)); };
const fsStage = T => (T < FSUN.t.lit ? -1 : T < FSUN.t.big ? 0 : T < FSUN.t.hot ? 1 : 2);
function fsR(T) {                                                 // how big the aura is (it bursts out to each new size)
  const i = fsStage(T); if (i < 0) return 0;
  const at = [FSUN.t.lit, FSUN.t.big, FSUN.t.hot][i];
  return lerp(i ? FSUN.r[i - 1] : 0, FSUN.r[i], easeOut(clamp((T - at) / 0.35, 0, 1)));
}
function playFsSong(f) {
  stopFsSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(FSUN.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(FSUN.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.fsSong = h;
  el.addEventListener('ended', () => { if (f.fsSong === h) f.fsSong = null; }, { once: true });   // (it plays right out over the explosion)
  return h;
}
function stopFsSong(f, fade = 0) {
  const h = f && f.fsSong; if (!h) return; f.fsSong = null;
  const el = h.el; if (!el) return;
  if (!fade) { try { el.pause(); } catch (e) {} return; }
  const v0 = el.volume, t0 = performance.now(), ms = fade * 1000;
  const step = () => { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { try { el.pause(); } catch (e) {} return; } el.volume = Math.max(0, v0 * k); requestAnimationFrame(step); }; step();
}
function startFallingSun(f) {
  f.fsUsed = true; f.ult = 0; f.ultPower = 1;
  const M = FSUN.margin, pit = !!stageDef.pit, by = f.lastHitBy;
  const x0 = pit ? clamp(f.x, STAGE.x + 60, STAGE.x + STAGE.w - 60) : clamp(f.x, BLAST.left + M, BLAST.right - M), y0 = clamp(f.y, (pit ? PIT.top : BLAST.top) + M, BLAST.bottom - M);
  Object.assign(f, { respawnTimer: 0, shielding: false, flight: null, running: false, vx: 0, vy: 0, x: x0, y: y0, ground: false, onPlatform: null, halo: 0 });
  stopShotCharge(f);
  f.fkStore = 0; f.fsBoom = null;
  f.action = { type: 'fallSun', t: 0, songT: 0, ph: 'charge', freeze: false, ev: new Set(), victim: null, by, foe: fsFoe(f, by), x0, y0, tick: 0, pose: FS_P.hurt, cam: null };
  ultBanner = { t: 1.6, title: 'COMEBACK', name: 'FALLING SUN', color: '#ff8a1a', who: f };
  impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: x0, y: y0 - 50, ang: 0, all: true, focus: true, invert: true };
  shake = Math.max(shake, 12); sfx.blast(); sfx.huge();
  playFsSong(f);
}
// KO'd for real - TOGETHER: nobody's counted as the last one standing until all of them are out (and no comebacks from it)
function fsKO(list) {
  for (const q of list) selfKO(q, true);
  if (list.some(q => q.out)) checkMatchEnd();
}
function fsBurnOut(f, a, what) {                                  // he missed: his own fire takes him
  painTexts.push({ x: f.x, y: f.y - 140, t: 1, max: 1, text: what, big: true });
  burst(f.x, f.y - 50, ['#ffffff', '#ffd23f', '#ff6a14', '#c81e0e'], 60, 0, Math.PI, 900, { grav: -200 });
  for (let k = 0; k < 3; k++) auraWaves.push({ x: f.x, y: f.y - 50, t: -k * 0.06, dur: 0.5, max: 130 + 60 * k, color: k % 2 ? '#ffffff' : '#ff8a1a' });
  sfx.blast(); stopFsSong(f, 0.6);
  f.lastHitBy = a.by; f.lastHitAt = time;                          // (the KO's still whoever knocked him out's)
  fsKO([f]);
}
function fsGrab(f, a, v) {                                        // he's reached them
  const hx = v.x, hy = v.y - 55;
  if (v.shielding && v.shieldAge <= PARRY_WINDOW && parryRoll(v)) { dashUltParried(f, v, hx, hy) || perfectBlockFx(v, hx, hy); f.action = a; return fsBurnOut(f, a, 'REPELLED!'); }
  if (isIntangible(v) || v.halo > 0 || powerUpLocked(v) || unstoppable(v)) { v.dodgedFlash = 0.35; return fsBurnOut(f, a, 'MISSED!'); }
  stopKameCharge(v); stopShotCharge(v);
  const ringStage = !!stageDef.ring, L = ringStage ? ringL() : stageL(), Rr = ringStage ? ringR() : stageR();
  Object.assign(a, { ph: 'held', victim: v, vx0: v.x, vy0: v.y, ix: clamp(v.x, L + 130, Rr - 130), gy: ringStage ? ringTop() : STAGE.y, top: (stageDef.pit ? PIT.top : BLAST.top) + 90 });
  Object.assign(v, { vx: 0, vy: 0, shielding: false, flight: null, running: false, crouching: false, ground: false, onPlatform: null });
  v.action = { type: 'fsVictim', t: 0, by: f, pose: FS_V.held };
  v.lastHitBy = f; v.lastHitAt = time; v.hitFlash = 0.15;
  impactFrame = Math.max(impactFrame, 0.08); impactAt = { x: hx, y: hy, ang: 0, all: false, focus: true };
  burst(hx, hy, ['#ffffff', '#ffd23f', '#ff6a14'], 44, 0, Math.PI, 900, { grav: 0 }); ring(hx, hy);
  hitstop = Math.max(hitstop, 0.1); shake = Math.max(shake, 20); camPunch = 1; sfx.grab(); sfx.blast();
}
function stepFallingSun(f, a, dt) {
  const F = FSUN, t = F.t;
  a.songT += dt / uiRealRate();
  { const h = f.fsSong; if (h && h.el && !h.el.paused && !h.el.ended && !netActive()) { const ct = h.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; } }   // (offline: locked to the song)
  const T = a.songT, st = fsStage(T), ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  f.vx = f.vy = 0; f.ground = false; f.onPlatform = null; f.shielding = false;
  let v = a.victim;
  if (v && !fsOk(f, v)) { a.freeze = false; a.cam = null; return fsBurnOut(f, a, 'BURNED OUT!'); }   // (they're gone: taken out of the match)
  // ---- HIS FIRE BURNS: him, the one he's holding - and (unless everyone's stopped) anyone else inside the aura ----
  if (st >= 0 && (a.tick -= dt) <= 0) {
    a.tick = F.every;
    const d = a.freeze ? F.skyBurn : F.burn[st], rr = fsR(T);
    f.damage += d;
    if (v) { v.damage += d; v.hitFlash = Math.max(v.hitFlash || 0, 0.04); v.lastHitBy = f; v.lastHitAt = time; }
    if (!a.freeze && T < t.sky) for (const o of fighters) {
      if (o === f || o === v || allies(f, o) || o.respawnTimer > 0 || o.out || o.dead || o.poofT > 0 || o.halo > 0 || o.shielding || isIntangible(o)) continue;
      if (Math.hypot(o.x - f.x, (o.y - hurtH(o) / 2) - (f.y - 50)) > rr + o.w / 2) continue;
      o.damage += d; o.hitFlash = Math.max(o.hitFlash || 0, 0.06); o.lastHitBy = f; o.lastHitAt = time;
      burst(o.x, o.y - 45, ['#ffd23f', '#ff6a14'], 4, Math.PI / 2, 0.7, 260, { grav: -300 });
    }
  }
  // (the camera: in on them while it's just the two of them - with more people in it, it only moves in for the slam)
  const duel = !fighters.some(o => o !== f && o !== (v || a.foe) && !o.minion && !o.out && !allies(f, o));
  if (T < t.dash) {                                               // ---- THE AURA ----
    if (!fsOk(f, a.foe)) a.foe = fsFoe(f, a.by);
    f.x = a.x0; f.y = a.y0 - 14 * easeOut(clamp(T / 3, 0, 1)) + Math.sin(T * 3) * 3;
    if (a.foe) f.face = Math.sign(a.foe.x - f.x) || f.face;
    const j = Math.sin(T * 60) * 0.025 * (st + 1);
    a.pose = st < 1 ? { ...FS_P.hurt, lean: FS_P.hurt.lean + j } : { ...FS_P.roar, lean: FS_P.roar.lean + j };
    for (const [k, at] of [['lit', t.lit], ['big', t.big], ['hot', t.hot]]) if (T >= at && ev(k)) {
      const n = fsStage(T) + 1;
      for (let q = 0; q < n + 1; q++) auraWaves.push({ x: f.x, y: f.y - 50, t: -q * 0.06, dur: 0.5, max: F.r[n - 1] * (1 + 0.25 * q), color: q % 2 ? '#ffffff' : n > 2 ? '#ffe066' : '#ff8a1a' });
      burst(f.x, f.y - 50, ['#ffffff', '#ffd23f', '#ff6a14', '#c81e0e'], 24 * n, 0, Math.PI, 500 + 250 * n, { grav: -300 });
      if (n === 3) { impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: f.x, y: f.y - 50, ang: 0, all: false, focus: true }; sfx.huge(); }
      shake = Math.max(shake, 8 + 7 * n); camPunch = 1; sfx.blast();
    }
    shake = Math.max(shake, 1 + 2 * (st + 1));
    a.cam = !duel || !a.foe ? null : { x: f.x, y: f.y - 50, z: 1.15, speed: 3 };
    return;
  }
  if (a.ph === 'charge') {                                        // ---- THE DASH, from wherever he went out ----
    if (!fsOk(f, a.foe)) a.foe = fsFoe(f, a.by);
    const o = a.foe;
    if (!o) { a.cam = null; return fsBurnOut(f, a, 'BURNED OUT!'); }
    if (ev('go')) { a.x0 = f.x; a.y0 = f.y; a.side = Math.sign(o.x - f.x) || f.face; burst(f.x, f.y - 50, ['#ffffff', '#ffd23f', '#ff6a14'], 40, a.side > 0 ? Math.PI : 0, 0.6, 1100, { grav: 0 }); ring(f.x, f.y - 50); shake = Math.max(shake, 22); sfx.whoosh(true); sfx.blast(); }
    const k = clamp((T - t.dash) / (t.grab - t.dash), 0, 1), e = Math.pow(k, 2.2), tx = o.x - a.side * 40;
    const px = f.x, py = f.y;
    f.x = lerp(a.x0, tx, e); f.y = lerp(a.y0, o.y, e); f.face = a.side; a.pose = FS_P.dash;
    a.dir = Math.hypot(f.x - px, f.y - py) > 0.5 ? Math.atan2(f.y - py, f.x - px) : a.dir ?? (a.side > 0 ? 0 : Math.PI);
    rgTrail(f, a, 'pc', '#ff8a1a', 0.22);
    a.cam = duel ? { x: lerp(f.x, o.x, 0.5), y: lerp(f.y, o.y, 0.5) - 60, z: clamp(900 / (Math.abs(f.x - o.x) + Math.abs(f.y - o.y) + 600), 0.55, 1.25), speed: 8 } : null;
    if (k >= 1) fsGrab(f, a, o);
    return;
  }
  const S2 = a.side || 1;
  f.face = S2; v.face = -S2; v.vx = v.vy = 0; v.shielding = false; v.ground = false; v.onPlatform = null; a.pc = T < t.up ? null : a.pc;
  const hold = (x, y, over, down) => {                            // (them: in his grip - then held flat over his head; head down, they're UNDER him)
    const sc = f.look.scale || 1;
    f.x = x; f.y = y;
    if (down) { f.y = y - 104 * sc; v.x = x; v.y = y + 12; } else { v.x = x + S2 * 40 * (1 - over); v.y = y - 46 * sc * over; }
  };
  if (T < t.up) {                                                 // ---- GOT THEM ----
    hold(a.vx0 - S2 * 40, a.vy0, 0); a.pose = FS_P.hold; v.action.pose = FS_V.held;
    shake = Math.max(shake, 5);
    a.cam = duel ? { x: f.x, y: f.y - 60, z: 1.45, speed: 8 } : null;
  } else if (T < t.sky) {                                         // ---- STRAIGHT UP ----
    if (ev('up')) { burst(f.x, f.y, ['#ffffff', '#ffd23f', '#ff6a14'], 60, Math.PI / 2, 0.7, 1300, { grav: 0 }); ring(f.x, f.y); dust(f.x, f.y, 18, 2.4); shake = Math.max(shake, 26); camPunch = 1; sfx.blast(); sfx.whoosh(true); sfx.huge(); }
    const k = (T - t.up) / (t.sky - t.up), over = easeOut(clamp(k / 0.2, 0, 1));
    hold(lerp(a.vx0 - S2 * 40, a.ix, k), lerp(a.vy0, a.top, Math.pow(k, 2.4)), over);
    a.pose = { ...lerpPose(FS_P.hold, FS_P.lift, over), raw: true };
    v.action.pose = { ...FS_V.flat, spin: -S2 * Math.PI / 2 * over, raw: true };
    rgTrail(f, a, 'pc', '#ff8a1a', 0.2);
    a.cam = duel ? { x: f.x, y: f.y - 40, z: 1.1, speed: 14 } : null;
  } else if (T < t.stage) {                                       // ---- THE SKY (drawn by drawFallingSunSky) ----
    a.freeze = true; a.cam = null;
    hold(a.ix, a.top, 1); a.pose = FS_P.lift; v.action.pose = { ...FS_V.flat, spin: -S2 * Math.PI / 2, raw: true };
    for (const q of F.pulses) if (T >= q && ev('p' + q)) { shake = Math.max(shake, 10); sfx.blast(); }
    if (T >= t.jets && ev('jets')) { sfx.beam(1); sfx.huge(); }
    F.mach.forEach((q, i) => { if (T >= q && ev('m' + i)) { shake = Math.max(shake, 8 + 2 * i); if (i) sfx.whoosh(true); if (i === 9) { sfx.huge(); sfx.clash(true); } } });
  } else if (T < t.slam) {                                        // ---- BACK ON THE STAGE: here they come ----
    a.freeze = false;
    const k = (T - t.stage) / (t.slam - t.stage);
    hold(a.ix, lerp(a.top, a.gy, fsFall(T)), 1, true);
    a.pose = { ...FS_P.lift, spin: Math.PI }; v.action.pose = { ...FS_V.flat, spin: -S2 * Math.PI / 2, raw: true };
    a.chase = duel && T >= t.chase && T < t.ground;                // (more people playing: it stays on the stage, so they can see to get out of the way)
    if (T >= t.chase) rgTrail(f, a, 'pc', T < t.blue ? '#ffd23f' : '#6fc6ff', 0.18);
    shake = Math.max(shake, a.chase ? 6 + 12 * k : T < t.ground ? 4 + 8 * k : T < t.hit ? 8 + 22 * (T - t.ground) / (t.hit - t.ground) : 40);
    if (Math.random() < dt * (10 + 50 * k)) dust(a.ix + (Math.random() - 0.5) * 420, a.gy, 1, 0.8 + k);   // (the floor already shaking under it)
    let di = 0; while (di + 1 < F.dive.length && T >= F.dive[di + 1][0]) di++;
    const [dAt, dz, dy] = F.dive[di], jn = Math.floor(T * 60), jq = 5 + 9 * k;
    a.cam = a.chase ? { x: a.ix + (di % 2 ? 26 : -26) + (hash(jn) - 0.5) * jq, y: f.y + dy + (hash(jn + 9) - 0.5) * jq, z: dz * (1 + 0.22 * easeOut(clamp((T - dAt) / 0.45, 0, 1))), speed: 60 }
      : { x: a.ix, y: a.gy - 210, z: duel ? (T < t.ground ? 0.95 : 0.95 - 0.12 * clamp((T - t.ground) / (t.hit - t.ground), 0, 1)) : 0.65, speed: 12 };
    const cut = a.chase ? 'dive' + di : T >= t.ground ? 'cut3' : 'cut1';
    if (a.chase) { cam.x = a.cam.x; cam.y = a.cam.y; cam.z = a.cam.z; }   // (locked to them: no lag at all)
    if (ev(cut)) { if (duel || cut === 'cut1') { cam.x = a.cam.x; cam.y = a.cam.y; cam.z = a.cam.z; } if (cut !== 'cut1') { sfx.whoosh(true); if (di % 2 === 0) sfx.blast(); shake = Math.max(shake, 16 + 2 * di); } }   // (hard cuts)
    if (T >= t.hit && ev('hit')) { sfx.whoosh(true); sfx.beam(1); burst(a.ix, a.gy, ['#ffffff', '#9fe2ff', '#3a9cff'], 30, -Math.PI / 2, 1.5, 900, { grav: 600 }); }
    if (T >= t.blue && ev('blue')) { for (let q = 0; q < 3; q++) auraWaves.push({ x: f.x, y: f.y + 60, t: -q * 0.06, dur: 0.45, max: 200 + 90 * q, color: q % 2 ? '#ffffff' : '#3a9cff' }); burst(f.x, f.y + 60, ['#ffffff', '#9fe2ff', '#3a9cff', '#1a4cf0'], 50, -Math.PI / 2, 1.2, 1100, { grav: 0 }); shake = Math.max(shake, 26); sfx.beam(1); sfx.huge(); }   // (...and it goes BLUE)
  } else fsSlam(f, a, v);
}
function fsSlam(f, a, v) {                                        // ---- THE SLAM: MACH 10, and both of them are gone ----
  const x = a.ix, y = a.gy, B = FSUN.blast;
  f.x = v.x = x; f.y = v.y = y; a.freeze = false; a.cam = null;
  for (const o of fighters) {                                     // (anyone else too close is blown away - they can block or dodge it)
    if (o === f || o === v || allies(f, o) || o.respawnTimer > 0 || o.out || o.dead || o.poofT > 0 || o.halo > 0 || Math.hypot(o.x - x, (o.y - 45) - (y - 45)) > B.r) continue;
    applyHit(o, B, Math.sign(o.x - x) || 1, powerOf(f), o.x, o.y - 45, { by: f });
  }
  f.fsBoom = { x, y, at: time, seed: (x * 7.3) % 100 };
  burst(x, y - 10, ['#ffffff', '#dcf6ff', '#9fe2ff', '#3a9cff', '#1a4cf0'], 120, -Math.PI / 2, 1.5, 1900, { grav: 500 });
  for (let k = 0; k < 5; k++) auraWaves.push({ x, y: y - 20, t: -k * 0.06, dur: 0.7, max: 240 + 120 * k, color: k % 2 ? '#ffffff' : '#3a9cff' });
  for (const q of [0, -40, -90]) ring(x, y + q);
  for (const q of [-170, -60, 60, 170]) { dust(x + q, y, 16, 3.4); cracks.push({ x: x + q * 0.9, y, life: 5, max: 5, seed: (x + q * 3.7) % 1000, size: q * q > 9000 ? 1.4 : 2.4 }); }
  painTexts.push({ x, y: y - 250, t: 1.3, max: 1.3, text: 'MACH 10!', big: true, ult: true });
  impactFrame = Math.max(impactFrame, 0.16); impactAt = { x, y: y - 20, ang: -Math.PI / 2, all: true, focus: true, invert: true };
  hitstop = Math.max(hitstop, 0.22); shake = Math.max(shake, 60); camPunch = 1;
  sfx.slam(); sfx.huge(); sfx.blast(); sfx.clash(true);
  v.lastHitBy = f; v.lastHitAt = time; f.lastHitBy = a.by; f.lastHitAt = time;   // (his KO on them - and the KO on him is still whoever knocked him out's)
  if (v.action && v.action.type === 'fsVictim') v.action = null;
  fsKO([v, f]);
}
// ---- drawing it. heat: 0 = deep red and orange ... 1 = white with a blue edge (the hottest) ----
const FS_BLUE = 2, FS_BLUE_COLS = ['#f2fdff', '#9fe2ff', '#3a9cff', '#1a4cf0', '#0a1c8c'];   // (BLUE FLAME - past white-hot: the slam)
let fsBlueSprites = null;
const fsCols = heat => (heat >= FS_BLUE ? ['#1238d8', '#3aa0ff', '#dcf6ff'] : heat < 0.34 ? ['#b3160a', '#ff5a12', '#ffb63a'] : heat < 0.67 ? ['#e2400e', '#ff9a24', '#fff0a0'] : heat < 0.92 ? ['#ff7a1a', '#ffd860', '#ffffff'] : ['#3f8cff', '#bfe6ff', '#ffffff']);
const fsMix = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), q = sh => Math.round(lerp((x >> sh) & 255, (y >> sh) & 255, k)); return `rgb(${q(16)},${q(8)},${q(0)})`; };
function fsTongue(c, x, y, ang, len, w, heat, seed, now, line) {  // one lick of flame, pointing along ang
  const C = fsCols(heat), fl = 0.82 + 0.22 * Math.sin(now * 13 + seed * 2.3) + 0.1 * Math.sin(now * 29 + seed * 5.1);
  c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2);
  for (let i = 0; i < (line ? 1 : 3); i++) {
    const k = [1, 0.68, 0.36][i], W2 = w * k, L = len * fl * [1, 0.76, 0.5][i], sw = Math.sin(now * 9 + seed * 1.7) * W2 * 0.45;
    c.beginPath(); c.moveTo(-W2 / 2, 0);
    c.bezierCurveTo(-W2 * 0.75, -L * 0.4, -W2 * 0.05 + sw * 0.4, -L * 0.7, sw, -L);
    c.bezierCurveTo(W2 * 0.2 + sw * 0.4, -L * 0.62, W2 * 0.75, -L * 0.36, W2 / 2, 0);
    c.quadraticCurveTo(0, W2 * 0.35, -W2 / 2, 0);
    if (line) { c.strokeStyle = line; c.lineWidth = 2; c.stroke(); } else { c.fillStyle = C[i]; c.fill(); }
  }
  c.restore();
}
function fsBlobs(c, x, y, r, heat, now, up, n, al) {               // soft fire boiling out from the middle (up: blown upward), cooling as it goes
  if (!fkSprites) fkSprites = fkSpriteSet();
  if (!fsBlueSprites) fsBlueSprites = fkSpriteSet(FS_BLUE_COLS);
  const set = heat >= FS_BLUE ? fsBlueSprites : fkSprites; heat = Math.min(heat, 0.8);
  c.save();
  for (let pass = 0; pass < 2; pass++) {
    c.globalCompositeOperation = pass ? 'lighter' : 'source-over';
    for (let i = 0; i < n; i++) {
      const q = (hash(i * 1.37) + now * (0.8 + 0.9 * hash(i * 2.9))) % 1, g = hash(i * 5.3) * Math.PI * 2 + Math.sin(now * 3 + i) * 0.25, d = r * (0.1 + (0.55 + 0.6 * hash(i * 7.1)) * q);
      const px = x + Math.cos(g) * d, py = y + Math.sin(g) * d - up * r * 0.75 * q * q, z = r * (0.2 + 0.24 * hash(i * 3.3)) * (1.15 - 0.75 * q);
      const ci = clamp(Math.floor(q * 4.6 - heat * 1.2 + 1.2), pass ? 0 : 1, 4);
      if (pass && q > 0.62) continue;
      c.globalAlpha = al * Math.min(1, q * 6) * (1 - q) * (pass ? 0.24 : 1.35) * (pass ? 1 : 0.8);
      c.drawImage(set[pass ? Math.max(0, ci - 1) : ci], px - z, py - z * 1.25, z * 2, z * 2.5);
    }
  }
  c.restore();
}
function fsCorona(c, x, y, r, heat, now, up, line) {              // the AURA: a burning ball of fire
  if (r < 2) return;
  const blue = heat >= FS_BLUE, h0 = heat, hot = heat > 0.92, n = Math.round(clamp(r / 5, 18, 46)); heat = Math.min(heat, 1);
  if (!line) {
    const g = c.createRadialGradient(x, y, r * 0.1, x, y, r * 1.6);
    g.addColorStop(0, heat > 0.85 ? 'rgba(255,250,225,0.8)' : 'rgba(255,180,70,0.5)'); g.addColorStop(0.4, hot ? 'rgba(150,215,255,0.5)' : `rgba(255,${Math.round(110 + 90 * heat)},${Math.round(20 + 70 * heat)},0.45)`); g.addColorStop(1, hot ? 'rgba(60,130,255,0)' : 'rgba(255,70,10,0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.6, 0, Math.PI * 2); c.fill(); c.restore();
  }
  c.save();
  for (let i = 0; i < n; i++) {                                    // (the licks: every one its own size, flaring up and dying away)
    const life = (hash(i * 4.3) + now * (0.9 + 0.8 * hash(i * 1.9))) % 1, g = i / n * Math.PI * 2 + (hash(i * 6.1) - 0.5) * 0.5, a2 = Math.atan2(Math.sin(g) - up * 1.1, Math.cos(g)), k = Math.sin(life * Math.PI);
    const R2 = r * (0.3 + 0.35 * hash(i * 2.7)), L = r * (0.2 + 0.62 * hash(i * 3.1)) * (1 + up * 0.7 * Math.max(0, -Math.sin(g))) * (0.35 + 0.65 * k);
    if (!line) c.globalAlpha = 0.25 + 0.5 * k;
    fsTongue(c, x + Math.cos(g) * R2, y + Math.sin(g) * R2 * (1 - 0.15 * up), a2, L, r * (0.07 + 0.11 * hash(i * 8.7)), blue ? h0 : clamp(heat - 0.2 * hash(i * 9.1), 0, 1), i * 1.9, now, line);
  }
  c.restore();
  if (line) return;
  fsBlobs(c, x, y, r, h0, now, up, Math.round(clamp(r / 2.6, 36, 90)), 1);
  const g2 = c.createRadialGradient(x, y, 0, x, y, r * 0.6);
  g2.addColorStop(0, `rgba(${blue ? '225,246,255' : '255,255,245'},${0.12 + 0.36 * heat * heat})`); g2.addColorStop(0.5, hot ? 'rgba(190,232,255,0.5)' : `rgba(255,225,140,${0.12 + 0.2 * heat})`); g2.addColorStop(1, hot ? 'rgba(60,140,255,0)' : 'rgba(255,170,60,0)');
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g2; c.beginPath(); c.arc(x, y, r * 0.6, 0, Math.PI * 2); c.fill(); c.restore();
}
function fsJet(c, x, y, ang, len, w, heat, now, line) {           // an AFTERBURNER: a long hard cone with shock diamonds down the middle of it
  const C = fsCols(heat), L = len * (0.94 + 0.06 * Math.sin(now * 60) + 0.04 * Math.sin(now * 97));
  c.save(); c.translate(x, y); c.rotate(ang);
  const cone = (k, kl) => { c.beginPath(); c.moveTo(0, -w * 0.5 * k); c.quadraticCurveTo(L * kl * 0.25, -w * 0.85 * k, L * kl, 0); c.quadraticCurveTo(L * kl * 0.25, w * 0.85 * k, 0, w * 0.5 * k); c.quadraticCurveTo(-w * 0.75 * k, 0, 0, -w * 0.5 * k); };
  if (line) { c.strokeStyle = line; c.lineWidth = 2; cone(1, 1); c.stroke(); cone(0.5, 0.7); c.stroke(); c.restore(); return; }
  c.globalCompositeOperation = 'lighter';
  const fill = (k, kl, col, al) => { const g = c.createLinearGradient(0, 0, L * kl, 0); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = al; c.fillStyle = g; cone(k, kl); c.fill(); };
  fill(1.9, 1.1, C[0], 0.45); fill(1.25, 1, C[1], 0.8); fill(0.7, 0.8, C[2], 1);
  c.globalAlpha = 0.9; c.fillStyle = '#ffffff';
  for (let i = 1; i <= 5; i++) { const dx = L * 0.11 * i * (1 + 0.02 * Math.sin(now * 80 + i)), q = w * 0.26 * (1 - i * 0.14); c.beginPath(); c.moveTo(dx - q * 1.5, 0); c.lineTo(dx, -q); c.lineTo(dx + q * 1.5, 0); c.lineTo(dx, q); c.closePath(); c.fill(); }
  c.restore();
}
function fsShimmer(c, x, y, w, h, now, al) {                       // HEAT: the air wavering as it rises off the fire
  if (al <= 0.01) return;
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const q = (hash(i * 3.9) + now * (0.3 + 0.25 * hash(i))) % 1, sx = x + (hash(i * 7.3) - 0.5) * w * (1 - 0.35 * q), top = y - h * q, L = h * (0.4 + 0.3 * hash(i * 2));
    c.globalAlpha = al * Math.sin(q * Math.PI) * 0.09; c.strokeStyle = i % 3 ? '#7cc4ff' : '#e8f8ff'; c.lineWidth = 5 + 16 * hash(i * 5);
    c.beginPath();
    for (let k = 0; k <= 14; k++) { const yy = Math.min(y, top + L / 2 - L * k / 14), xx = sx + Math.sin(now * 5 + i * 2 + k * 0.55) * (4 + 9 * q); if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
    c.stroke();
  }
  c.restore();
}
// (in the world, BEHIND the fighters) his aura, his jets, the burning sky and the light on the floor as they come down
function drawFallingSunBack() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'fallSun' || a.freeze || f.respawnTimer > 0) continue;
    const T = a.songT, t = FSUN.t, now = T, line = sketch ? (T > t.blue ? '#1a4cf0' : '#c8401a') : null, sc = f.look.scale || 1;
    if (T < t.stage) {
      const r = fsR(T), heat = [0.1, 0.5, 0.8][Math.max(0, fsStage(T))], cy = f.y - 50 * sc;
      if (a.ph === 'charge' && T >= t.dash) fsJet(ctx, f.x, cy, (a.dir || 0) + Math.PI, 420, 80, heat, now, line);
      if (T >= t.up) { const k = clamp((T - t.up) / 0.4, 0, 1); fsJet(ctx, f.x, f.y, Math.PI / 2, 120 + 620 * k, 46 + 50 * k, 0.85, now, line); }
      fsCorona(ctx, f.x, cy, r, heat, now, T < t.dash ? 0.7 : 0.1, line);
      if (r > 5) { ctx.save(); ctx.globalAlpha = 0.28 + 0.12 * Math.sin(now * 14); ctx.strokeStyle = line || '#ffb02e'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -now * 60;   // (the edge of what burns)
        ctx.beginPath(); ctx.arc(f.x, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    } else {
      const k = clamp((T - t.stage) / (t.slam - t.stage), 0, 1), vb = viewBounds(), pw = 60 + 120 * k, bl = easeInOut(clamp((T - t.blue + 0.08) / 0.16, 0, 1));   // (bl: how BLUE it's burning)
      const rgb = (o, b, al) => `rgba(${o.map((q, n) => Math.round(lerp(q, b[n], bl))).join(',')},${al})`, flame = bl > 0.5 ? FS_BLUE : 0.8;   // (all ORANGE until then - so the blue's a surprise)
      ctx.save();
      if (!sketch) {
        const g = ctx.createLinearGradient(0, vb.t, 0, vb.b); g.addColorStop(0, rgb([255, 120, 20], [20, 90, 255], 0.25 + 0.45 * k)); g.addColorStop(1, rgb([120, 10, 0], [6, 14, 90], 0.1 + 0.3 * k));
        ctx.fillStyle = g; ctx.fillRect(vb.l - 50, vb.t - 50, vb.r - vb.l + 100, vb.b - vb.t + 100);
        ctx.globalCompositeOperation = 'lighter';
        if (a.chase) {                                              // THE DIVE: nothing holds still - the whole world's a blur, ripping upward past them
          const vw = vb.r - vb.l, vh = vb.b - vb.t, d = T - t.chase, go = 2600 * d + 1900 * d * d, hurry = clamp(d / (t.ground - t.chase), 0, 1), wrap = (v0, span) => ((v0 % span) + span) % span;   // (go: how far they've fallen - faster and faster)
          ctx.globalCompositeOperation = 'source-over';
          const sk = ctx.createLinearGradient(0, vb.t, 0, vb.b); sk.addColorStop(0, rgb([255, 190, 90], [120, 215, 255], 1)); sk.addColorStop(0.35, rgb([214, 70, 18], [24, 92, 255], 1)); sk.addColorStop(1, rgb([70, 8, 10], [5, 10, 78], 1));
          ctx.fillStyle = sk; ctx.fillRect(vb.l - 60, vb.t - 60, vw + 120, vh + 120);
          for (let l = 0; l < 2; l++) for (let i = 0; i < 22; i++) {  // (clouds, smeared into long thin streaks)
            const span = vh + 1500, cy = vb.t - 750 + wrap(hash(i * 3.3 + l * 17) * span - go * (0.75 + 0.5 * l), span), cw = vw * (0.004 + 0.02 * hash(i + l * 5)), ch = 320 + 420 * hash(i * 2 + l) + 600 * hurry;
            ctx.globalAlpha = 0.12 + 0.1 * l; ctx.fillStyle = rgb([255, 214, 160], [170, 225, 255], 1); ctx.beginPath(); ctx.ellipse(vb.l + hash(i * 5.9 + l * 31) * vw, cy, cw, ch, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < Math.round(80 + 90 * hurry); i++) {    // (the air: hard white-hot lines, longer and longer)
            const L = (0.25 + 0.9 * hash(i * 1.7)) * vh * (0.45 + 0.9 * hurry), span = vh + L * 2, yy = vb.t - L + wrap(hash(i * 9.1) * span - go * (1.5 + 1.6 * hash(i)), span), q = hash(i * 6.3), near = Math.abs(q - 0.5) * 2;
            ctx.fillStyle = rgb([255, 215, 140], [165, 225, 255], (0.1 + 0.4 * hash(i * 3)) * (0.35 + 0.65 * near)); ctx.fillRect(vb.l + q * vw, yy, (1 + 4.5 * hash(i * 2) * near) * vw / 900, L);
          }
          for (const [at] of FSUN.dive) for (let w = 0; w < 2; w++) { const e2 = T - at - w * 0.07; if (e2 < 0 || e2 > 0.3) continue; const q = e2 / 0.3;   // (a SONIC BOOM on every cut, left behind above them in a blink)
            ctx.globalAlpha = (1 - q) * 0.9; ctx.strokeStyle = rgb([255, 240, 200], [225, 246, 255], 1); ctx.lineWidth = 12 * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(a.ix, f.y + 70 - vh * 0.9 * q * q, 40 + 420 * easeOut(q), 12 + 80 * easeOut(q), 0, 0, Math.PI * 2); ctx.stroke(); }
          ctx.globalAlpha = 1;
        } else {
        const b = ctx.createLinearGradient(a.ix - pw, 0, a.ix + pw, 0); b.addColorStop(0, rgb([255, 150, 40], [40, 120, 255], 0)); b.addColorStop(0.5, rgb([255, 230, 160], [170, 225, 255], 0.2 + 0.5 * k)); b.addColorStop(1, rgb([255, 150, 40], [40, 120, 255], 0));
        ctx.fillStyle = b; ctx.fillRect(a.ix - pw, vb.t - 50, pw * 2, a.gy - vb.t + 50);
        const sy = vb.t + 20, sr = 90 + 260 * k, h = ctx.createRadialGradient(a.ix, sy, 0, a.ix, sy, sr); h.addColorStop(0, '#ffffff'); h.addColorStop(0.25, rgb([255, 225, 130], [130, 210, 255], 0.9)); h.addColorStop(1, rgb([255, 90, 10], [20, 70, 255], 0));
        ctx.fillStyle = h; ctx.beginPath(); ctx.arc(a.ix, sy, sr, 0, Math.PI * 2); ctx.fill();          // (a second sun, up at the top of the sky)
        }
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(now * 24); ctx.strokeStyle = line || (bl > 0.5 ? '#9fe2ff' : '#ffe066'); ctx.lineWidth = 3 + 3 * k;   // (where they'll land)
      ctx.beginPath(); ctx.ellipse(a.ix, a.gy, lerp(300, 110, k), lerp(34, 13, k), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      if (!line && !a.chase) fsShimmer(ctx, a.ix, a.gy, 620, 420, now, bl);
      if (a.chase && sketch) {                                      // (the sketch style: paper, and fast pen strokes ripping upward)
        const vw = vb.r - vb.l, vh = vb.b - vb.t, d = T - t.chase, go = 2600 * d + 1900 * d * d, hurry = clamp(d / (t.ground - t.chase), 0, 1);
        ctx.save(); ctx.fillStyle = PAPER; ctx.fillRect(vb.l - 60, vb.t - 60, vw + 120, vh + 120); ctx.lineCap = 'round'; ctx.strokeStyle = line;
        for (let i = 0; i < Math.round(70 + 70 * hurry); i++) { const L = (0.2 + 0.7 * hash(i * 1.7)) * vh * (0.5 + 0.8 * hurry), span = vh + L * 2, yy = vb.t - L + ((((hash(i * 9.1) * span - go * (1.5 + 1.6 * hash(i))) % span) + span) % span), x = vb.l + hash(i * 6.3) * vw;
          ctx.globalAlpha = 0.2 + 0.5 * hash(i * 3); ctx.lineWidth = (1 + 2.5 * hash(i * 2)) * vw / 1100; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + (hash(i * 5) - 0.5) * 5, yy + L); ctx.stroke(); }
        ctx.restore();
      }
      if (a.chase && a.victim) {
        const col = bl > 0.5 ? '#5cc0ff' : '#ffb63a', gap = 26 + 34 * k;
        for (let i = 6; i >= 1; i--) { const fa = figureOf(f), va = figureOf(a.victim); drawFigure({ ...va, y: va.y - i * gap }, { tint: col, alpha: 0.34 * (1 - i / 7) }); drawFigure({ ...fa, y: fa.y - i * gap }, { tint: col, alpha: 0.34 * (1 - i / 7) }); }
        ctx.save(); if (!line) ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) { const q = 1 + i * 0.2 + 0.05 * Math.sin(now * 70 + i), by = a.victim.y + 26 + i * 9; ctx.globalAlpha = 0.85 - 0.18 * i; ctx.strokeStyle = line || (bl > 0.5 ? ['#ffffff', '#bfeaff', '#4fb0ff', '#1a4cf0'] : ['#ffffff', '#fff0b4', '#ffa030', '#ff4a10'])[i]; ctx.lineWidth = 7 - i * 1.3;
          ctx.beginPath(); ctx.moveTo(f.x - 80 * q, by - 190 * q); ctx.quadraticCurveTo(f.x - 62 * q, by, f.x, by); ctx.quadraticCurveTo(f.x + 62 * q, by, f.x + 80 * q, by - 190 * q); ctx.stroke(); }
        ctx.restore();
      }
      if (T >= t.hit && !line) {                                    // MACH 10: they're one solid bar of light, top to bottom
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [w2, c2, al] of [[150, '#1238d8', 0.6], [92, '#3aa0ff', 0.8], [40, '#ffffff', 1]]) { const bg2 = ctx.createLinearGradient(a.ix - w2, 0, a.ix + w2, 0); bg2.addColorStop(0, c2 + '00'); bg2.addColorStop(0.5, c2); bg2.addColorStop(1, c2 + '00'); ctx.globalAlpha = al; ctx.fillStyle = bg2; ctx.fillRect(a.ix - w2, vb.t - 80, w2 * 2, a.victim.y + 30 - vb.t + 80); }
        ctx.restore();
      }
      if (f.y > vb.t - 500 && T >= t.chase) { fsJet(ctx, f.x, f.y, -Math.PI / 2, a.chase ? 1500 : 900, a.chase ? 74 : 130, flame, now, line); fsCorona(ctx, f.x, f.y + 60, 150, flame, now, 1.6, line); }
    }
  }
}
// (IN FRONT) the fire licking over them - and what the slam leaves: the dome of fire, its pillar, the shockwave along the floor
function drawFallingSun() {
  for (const f of fighters) {
    const a = f.action, line = sketch ? (f.fsBoom ? '#1a4cf0' : '#c8401a') : null;
    if (a && a.type === 'fallSun' && !a.freeze && f.respawnTimer <= 0 && a.songT < FSUN.t.stage && a.songT > FSUN.t.lit) {
      const r = fsR(a.songT), heat = [0.1, 0.5, 0.8][Math.max(0, fsStage(a.songT))];
      if (!line) fsBlobs(ctx, f.x, f.y - 10, r * 0.6, heat, a.songT + 3, 1.6, 16, 0.4);
    }
    const B = f.fsBoom; if (!B) continue;
    const e = time - B.at; if (e < 0 || e > FSUN.boom) continue;
    const u = e / FSUN.boom, grow = easeOut(clamp(e / 0.2, 0, 1)), al = Math.min(1, (1 - u) * 1.8), R2 = 420 * grow, top = viewBounds().t - 60;
    ctx.save();
    if (line) { ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.globalAlpha = al; ctx.beginPath(); ctx.arc(B.x, B.y, R2, Math.PI, Math.PI * 2); ctx.stroke(); }
    else {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al;
      const pw = lerp(240, 40, easeOut(u)), pg = ctx.createLinearGradient(B.x - pw, 0, B.x + pw, 0);          // the PILLAR
      pg.addColorStop(0, 'rgba(10,50,255,0)'); pg.addColorStop(0.28, 'rgba(30,110,255,0.65)'); pg.addColorStop(0.5, 'rgba(235,250,255,0.95)'); pg.addColorStop(0.72, 'rgba(30,110,255,0.65)'); pg.addColorStop(1, 'rgba(10,50,255,0)');
      ctx.fillStyle = pg; ctx.fillRect(B.x - pw, top, pw * 2, B.y - top);
      const dg = ctx.createRadialGradient(B.x, B.y, R2 * 0.1, B.x, B.y, Math.max(1, R2));                     // the DOME
      dg.addColorStop(0, u < 0.2 ? '#ffffff' : 'rgba(150,220,255,0.85)'); dg.addColorStop(0.55, 'rgba(40,130,255,0.5)'); dg.addColorStop(0.92, 'rgba(20,70,255,0.6)'); dg.addColorStop(1, 'rgba(10,20,160,0)');
      ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(B.x, B.y, Math.max(1, R2), Math.PI, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.beginPath(); ctx.rect(B.x - 900, top, 1800, B.y + 3 - top); ctx.clip();
      fsBlobs(ctx, B.x, B.y - 30, 360 * grow * (1 - 0.3 * u), FS_BLUE, e * 1.3 + 2, 1, 80, al * 0.9);       // (blue fire boiling up inside it)
      for (const q of [-1, 1]) fsBlobs(ctx, B.x + q * R2 * 0.55, B.y - 10, 190 * grow * (1 - 0.4 * u), FS_BLUE, e * 1.5 + q + 4, 1.2, 34, al * 0.8);
      ctx.restore();
      fsShimmer(ctx, B.x, B.y, 900, 560, e + 1, al);
    }
    ctx.globalAlpha = al;
    for (let l = 0; l < 2; l++) for (let i = 0; i < 26; i++) {                                              // a ragged WALL of blue flame, all along the floor
      const k = (i + 0.9 * (hash(i * 3.1 + l * 9) - 0.5)) / 25 * 2 - 1, r3 = hash(i * 5.7 + B.seed + l * 13), lick = 0.6 + 0.4 * Math.sin(e * (7 + 5 * r3) + i * 2.1);
      ctx.globalAlpha = al * (l ? 0.95 : 0.5);
      fsTongue(ctx, B.x + k * R2 * (l ? 0.95 : 1.02), B.y + 2, -Math.PI / 2 + k * 0.3 + (r3 - 0.5) * 0.35, (l ? 1 : 1.5) * (40 + 190 * (1 - k * k)) * (1 - u * 0.75) * (0.3 + 0.95 * r3) * lick, (l ? 24 : 40) + 26 * hash(i * 2.3 + l), FS_BLUE, i * 2.7 + l * 5, e, line);
    }
    ctx.globalAlpha = al;
    ctx.strokeStyle = line || '#bfeaff'; ctx.lineWidth = 16 * (1 - clamp(e / 0.4, 0, 1)); if (e < 0.4) { const q = 1500 * easeOut(e / 0.4); ctx.beginPath(); ctx.ellipse(B.x, B.y, q, q * 0.1, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
}
// ---- THE SKY: the whole screen, from 7.18 to 20.97. Higher and higher - brighter and brighter - then straight back down ----
function drawFsWide(f, shot) {
  const a = f.action, c = sctx, T = a.songT, t = FSUN.t, v = a.victim, now = T, X0 = -OX, Y0 = -OY, CX = W / 2;
  if (!v) return;
  const rise = clamp((T - t.sky) / (t.apex - t.sky), 0, 1), dv = clamp((T - t.jets) / (t.stage - t.jets), 0, 1), diving = T >= t.jets;
  const alt = diving ? 1 - Math.pow(dv, 1.6) : easeInOut(rise);                                  // (0 = down in the clouds, 1 = the edge of space)
  const heat = clamp((T - t.sky) / (t.jets - t.sky), 0, 1);
  let pulse = 0; for (const q of FSUN.pulses) if (T >= q) pulse = Math.max(pulse, Math.exp(-(T - q) * 4));
  let mach = 0; FSUN.mach.forEach((q, i) => { if (T >= q) mach = i + 1; });
  const boomT = mach ? T - FSUN.mach[mach - 1] : 9;
  const jit = (diving ? 2 + 1.1 * mach : 1 + 5 * heat * heat) + 10 * pulse, jf = Math.floor(T * 60), jx = (hash(jf) - 0.5) * jit, jy = (hash(jf + 7) - 0.5) * jit;
  c.save();
  // the sky: sunset down low, deep space up high
  const bg = c.createLinearGradient(0, Y0, 0, Y0 + SH);
  bg.addColorStop(0, fsMix('#33285e', '#03040c', alt)); bg.addColorStop(0.55, fsMix('#b4503f', '#0a1030', alt)); bg.addColorStop(1, fsMix('#ffae58', '#24408a', alt));
  c.fillStyle = bg; c.fillRect(X0, Y0, SW, SH);
  c.translate(jx, jy);
  if (alt > 0.25) {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 110; i++) { c.globalAlpha = clamp((alt - 0.25) * 1.4, 0, 1) * (0.35 + 0.65 * hash(i * 1.3)) * (0.7 + 0.3 * Math.sin(now * 3 + i)) * (1 - 0.6 * heat); const z = 0.8 + 1.8 * hash(i * 7.7); c.fillRect(X0 + hash(i * 2.1) * SW, Y0 + hash(i * 4.7) * SH * 0.8, z, z); }
    c.globalAlpha = 1;
    const er = 1500, ey = H + er - 150 * clamp((alt - 0.35) / 0.65, 0, 1) + 60;                       // the curve of the world, its edge lit up
    const eg = c.createRadialGradient(CX, ey, er - 60, CX, ey, er + 70);
    eg.addColorStop(0, '#0f2a5c'); eg.addColorStop(0.42, '#3f86d8'); eg.addColorStop(0.5, '#d8f2ff'); eg.addColorStop(0.56, 'rgba(90,170,255,0.45)'); eg.addColorStop(1, 'rgba(60,120,255,0)');
    c.globalAlpha = clamp((alt - 0.35) / 0.4, 0, 1); c.fillStyle = eg; c.beginPath(); c.arc(CX, ey, er + 70, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  }
  // the clouds, streaming past - DOWN as they climb, UP as they dive
  const scroll = diving ? -5200 * dv * dv * dv - 900 * dv : 2300 * easeOut(rise) + 25 * Math.max(0, T - t.apex), cloudA = clamp(1 - alt * 1.15, 0, 1);
  if (cloudA > 0.01) for (let l = 0; l < 3; l++) for (let i = 0; i < 7; i++) {
    const s0 = [0.5, 0.85, 1.4][l], span = SH + 500, y = Y0 - 250 + (((hash(i * 3.3 + l * 17) * span + scroll * s0) % span) + span) % span, x = X0 + hash(i * 5.9 + l * 31) * SW, q = 70 * s0 * (1 + hash(i + l)), st = diving ? 1 + 1.6 * dv : 1 + 0.5 * (1 - rise);
    c.globalAlpha = cloudA * [0.28, 0.4, 0.5][l];
    c.fillStyle = fsMix('#8a5a78', '#ffe3bd', 0.35 + 0.65 * Math.max(heat, 1 - Math.abs(x - CX) / SW));   // (lit by him)
    for (let b = 0; b < 5; b++) { c.beginPath(); c.ellipse(x + (b - 2) * q * 0.62, y + (hash(b + i) - 0.5) * q * 0.4, q * (0.75 - 0.1 * Math.abs(b - 2)), q * (0.5 - 0.06 * Math.abs(b - 2)) * st, 0, 0, Math.PI * 2); c.fill(); }
  }
  c.globalAlpha = 1;
  // where the two of them are: pushing in as he burns - he turns over, and down they go
  const turn = easeInOut(clamp((T - t.flip) / (t.jets - t.flip), 0, 1)), rot = turn * (Math.PI - 0.16) - 0.1 * (1 - turn) * (1 - rise);
  const z = diving ? lerp(2.5, 1.95, easeOut(clamp(dv * 4, 0, 1))) : shot === 'climb' ? lerp(1.5, 2.3, rise) : shot === 'edge' ? lerp(0.95, 1.2, (T - t.apex) / 2.67) : lerp(2.5, 3.1, clamp((T - 16.11) / 0.78, 0, 1)) * (1 - 0.19 * turn);   // (the edge of space: tiny, and alone up there)
  const gx = CX + (diving ? Math.sin(T * 9) * 5 : Math.sin(T * 1.3) * 8), gy = H / 2 + (T < t.apex ? lerp(170, 0, easeOut(rise)) : diving ? lerp(0, 70, easeOut(clamp(dv * 3, 0, 1))) : Math.sin(T * 1.7) * 6);
  // his LIGHT: rays turning behind him, and a glow that swallows more and more of the sky
  const lr = 260 + 760 * heat * heat + 170 * pulse;
  c.globalCompositeOperation = 'lighter';
  const lg = c.createRadialGradient(gx, gy, 10, gx, gy, lr); lg.addColorStop(0, `rgba(255,${Math.round(190 + 60 * heat)},${Math.round(90 + 130 * heat)},${0.5 + 0.35 * heat})`); lg.addColorStop(0.4, `rgba(255,130,30,${0.22 + 0.25 * heat})`); lg.addColorStop(1, 'rgba(255,60,0,0)');
  c.fillStyle = lg; c.fillRect(X0 - 30, Y0 - 30, SW + 60, SH + 60);
  if (heat > 0.25 && !diving) for (let i = 0; i < 14; i++) {
    const g = i / 14 * Math.PI * 2 + now * 0.22 + hash(i) * 0.3, w2 = 0.04 + 0.05 * hash(i + 3), L = 500 + 600 * heat;
    c.fillStyle = `rgba(255,220,140,${(heat - 0.25) * 0.22 * (0.6 + 0.4 * Math.sin(now * 5 + i * 2)) + 0.16 * pulse})`;
    c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(g - w2) * L, gy + Math.sin(g - w2) * L); c.lineTo(gx + Math.cos(g + w2) * L, gy + Math.sin(g + w2) * L); c.fill();
  }
  // SPEED: lines ripping past (longer and more of them with every Mach number)
  const rush = diving ? 0.35 + 0.065 * mach : 0.5 * (1 - rise);
  if (rush > 0.02) for (let i = 0; i < Math.round(24 + 70 * rush); i++) {
    const L = 60 + 520 * rush * (0.4 + hash(i * 1.7)), span = SH + L * 2, y = Y0 - L + (((hash(i * 9.1) * span + (diving ? -1 : 1) * T * (900 + 4200 * rush) * (0.6 + 0.6 * hash(i))) % span) + span) % span;
    c.fillStyle = `rgba(255,${200 + Math.round(50 * hash(i))},${150 + Math.round(100 * hash(i + 2))},${0.12 + 0.4 * rush * hash(i * 3)})`; c.fillRect(X0 + hash(i * 6.3) * SW, y, 1 + 2.5 * hash(i * 2), L);
  }
  c.globalCompositeOperation = 'source-over';
  // THE TWO OF THEM: him underneath, holding them flat overhead. Turned over, it's them underneath - and his jets on top
  c.translate(gx, gy); c.rotate(rot);
  const cr = (62 + 70 * heat + 26 * pulse) * (z / 2), sc = f.look.scale || 1;
  const jl = diving ? 300 + 62 * mach : T < t.apex ? lerp(420, 150, rise) : 90 + 80 * heat, jw = diving ? 64 + 8 * mach : 44 + 14 * heat, jh = diving ? 0.95 : Math.max(0.45, heat);
  if (diving) for (const q of [-1, 1]) fsJet(c, q * 24 * z, 8 * z, Math.PI / 2 - q * 0.13, jl * 0.72, jw * 0.6, 0.8, now + q);   // (and off his shoulders)
  fsJet(c, 0, 68 * z, Math.PI / 2, jl, jw, jh, now);
  fsCorona(c, 0, 8 * z, cr, heat * 0.98, now, 0);
  if (diving) {                                                   // the air itself catching fire in front of them + a SONIC BOOM ring at each Mach number
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const q = 1 + i * 0.22 + 0.03 * Math.sin(now * 40 + i), by = -58 * z - 16 * i; c.globalAlpha = (0.75 - i * 0.16) * clamp(mach / 4, 0.3, 1); c.strokeStyle = ['#ffffff', '#ffe9a0', '#ffa030', '#ff4a10'][i]; c.lineWidth = 9 - i * 1.6;
      c.beginPath(); c.moveTo(-92 * z * q, 70 * z * q); c.quadraticCurveTo(-72 * z * q, by, 0, by); c.quadraticCurveTo(72 * z * q, by, 92 * z * q, 70 * z * q); c.stroke(); }
    if (boomT < 0.5) { const q = boomT / 0.5; c.globalAlpha = (1 - q) * 0.8; c.strokeStyle = '#ffffff'; c.lineWidth = 14 * (1 - q) + 1; c.beginPath(); c.ellipse(0, -20 * z + 160 * q, 60 * z + 420 * easeOut(q), 14 * z + 70 * easeOut(q), 0, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  }
  const S2 = a.side || 1, tr = Math.sin(now * 70) * 0.03 * (0.3 + heat);
  rgFig({ ...figureOf(v), face: -S2, pose: { ...FS_V.flat, armA: [2.1 + tr * 4, -0.5], spin: -S2 * Math.PI / 2 } }, 0, 14 * z, z);
  rgFig({ ...figureOf(f), face: S2, pose: { ...FS_P.lift, lean: tr } }, 0, 70 * z, z * sc);
  fsBlobs(c, 0, 40 * z, 60 * z, Math.max(0.3, heat), now + 5, diving ? -1.8 : 1.2, 22, 0.42);   // (fire rolling over them both)
  if (heat > 0.5) { const wg = c.createRadialGradient(0, 8 * z, 0, 0, 8 * z, cr * 1.1), k = (heat - 0.5) * 0.9 * (diving ? 0.5 : 1); wg.addColorStop(0, `rgba(255,255,240,${k})`); wg.addColorStop(1, 'rgba(255,240,180,0)');   // (so bright they're almost lost in it)
    c.globalCompositeOperation = 'lighter'; c.fillStyle = wg; c.beginPath(); c.arc(0, 8 * z, cr * 1.1, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function fsShot(T) { let i = 0; while (i + 1 < FSUN.shots.length && T >= FSUN.shots[i + 1][0]) i++; const [at, name] = FSUN.shots[i], end = i + 1 < FSUN.shots.length ? FSUN.shots[i + 1][0] : FSUN.t.stage; return { name, at, k: clamp((T - at) / (end - at), 0, 1), i }; }
// the pair (him holding them flat overhead) at x, y - z big, turned by rot
function fsPair(c, f, v, x, y, z, rot, opts) {
  const S2 = f.action.side || 1;
  c.save(); c.translate(x, y); c.rotate(rot);
  rgFig({ ...figureOf(v), face: -S2, pose: { ...FS_V.flat, spin: -S2 * Math.PI / 2 } }, 0, 14 * z, z, opts);
  rgFig({ ...figureOf(f), face: S2, pose: FS_P.lift }, 0, 70 * z, z * ((f.look && f.look.scale) || 1), opts);
  c.restore();
}
// rough pen strokes ripping through a shot (it IS a doodle)
function fsHatch(c, col, n, seed, ang, len, w) {
  c.save(); c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = -OX + hash(i * 3.7 + seed) * SW, y = -OY + hash(i * 8.3 + seed * 1.7) * SH, L = len * (0.4 + hash(i + seed)), g = ang + (hash(i * 5 + seed) - 0.5) * 0.12;
    c.lineWidth = w * (0.3 + hash(i * 2 + seed)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(g) * L, y + Math.sin(g) * L); c.stroke(); }
  c.restore();
}
const fsFill = (c, col) => { c.fillStyle = col; c.fillRect(-OX - 40, -OY - 40, SW + 80, SH + 80); };
const FS_DRAW = {
  // FROM BELOW: they're already tiny, way up there - and his jet comes roaring down past the camera
  low(c, f, v, S, T) {
    const k = S.k, x = W / 2 + Math.sin(T * 5) * 8, y = lerp(290, 200, k), z = lerp(1.7, 1.05, easeOut(k)), fy = y + 70 * z;
    const g = c.createRadialGradient(x, y, 20, x, y, 820); g.addColorStop(0, '#ffe2a0'); g.addColorStop(0.18, '#c05a5c'); g.addColorStop(0.5, '#3d2f72'); g.addColorStop(1, '#0a0c26'); fsFill(c, g);
    for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2 + hash(i), q = ((hash(i * 3) + T * 0.75) % 1), d = 90 + 900 * q * q, r = 20 + 150 * q; c.globalAlpha = 0.34 * Math.sin(q * Math.PI); c.fillStyle = '#ffd9b0'; c.beginPath(); c.ellipse(x + Math.cos(an) * d, y + Math.sin(an) * d, r * 1.5, r * 0.6, an, 0, Math.PI * 2); c.fill(); }   // (the hole they've punched in the clouds, rushing outward)
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
    for (const [w0, w1, col, al] of [[40, 640, '#b3160a', 0.5], [26, 430, '#ff6a14', 0.7], [14, 230, '#ffd25a', 0.8], [6, 90, '#ffffff', 0.95]]) {
      const wob = Math.sin(T * 40 + w1) * 14, jg = c.createLinearGradient(0, fy, 0, H + OY); jg.addColorStop(0, col); jg.addColorStop(1, col + '55');
      c.globalAlpha = al; c.fillStyle = jg; c.beginPath(); c.moveTo(x - w0 * z / 2, fy); c.quadraticCurveTo(x - w0, fy + 150, x - w1 / 2 + wob, H + OY + 40); c.lineTo(x + w1 / 2 + wob, H + OY + 40); c.quadraticCurveTo(x + w0, fy + 150, x + w0 * z / 2, fy); c.fill();
    }
    for (let i = 0; i < 46; i++) { const q = (hash(i * 2.3) + T * (1.1 + hash(i))) % 1, ex = x + (hash(i * 4.1) - 0.5) * 900 * q; c.globalAlpha = q; c.fillStyle = i % 3 ? '#ffb63a' : '#ffffff'; c.beginPath(); c.arc(ex, fy + (H + 60 - fy) * q * q, 1 + 9 * q * q, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    fsCorona(c, x, y + 8 * z, 70 * z, 0.45, T, 0); fsPair(c, f, v, x, y, z, 0);
  },
  // SPLIT PANELS, like a comic page: him, blazing - and them, with nowhere to go. The gutter between them is on fire
  panels(c, f, v, S, T) {
    const k = S.k, slide = 1 - easeOut(clamp(k / 0.14, 0, 1)), top = W / 2 + 150, bot = W / 2 - 150, S2 = f.action.side || 1;
    const half = (left, paint) => { c.save(); c.translate((left ? -1 : 1) * slide * 900, 0); c.beginPath(); if (left) { c.moveTo(-OX - 40, -OY - 40); c.lineTo(top, -OY - 40); c.lineTo(bot, H + OY + 40); c.lineTo(-OX - 40, H + OY + 40); } else { c.moveTo(W + OX + 40, -OY - 40); c.lineTo(top, -OY - 40); c.lineTo(bot, H + OY + 40); c.lineTo(W + OX + 40, H + OY + 40); } c.closePath(); c.clip(); paint(); c.restore(); };
    fsFill(c, '#120302');
    const close = (fig, pz, face, hx, hy, z, opts) => { const st = { x: 0, y: 0, face, look: fig.look, sizeMul: z / ((fig.look && fig.look.scale) || 1) }, h = onePunchBody(st, pz).head; rgFig({ ...fig, face, pose: pz }, hx - h.x, hy - h.y, z, opts); };
    half(true, () => {
      const g = c.createRadialGradient(330, 400, 30, 330, 400, 780); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.35, '#ffb02e'); g.addColorStop(1, '#a8200a'); fsFill(c, g);
      for (let i = 0; i < 12; i++) fsTongue(c, i * 72 - 60, H + 70, -Math.PI / 2 + 0.16, 360 + 260 * hash(i) + 120 * k, 130, 0.45, i * 2.1, T);
      close(figureOf(f), pose({ lean: 0.14 + Math.sin(T * 50) * 0.008, armA: [-0.7, -0.5], armB: [-1.0, -0.4] }), 1, 330 + 26 * k, 330, 8.5 + 1.2 * k);
      c.save(); c.globalAlpha = 0.6; for (let i = 0; i < 8; i++) fsTongue(c, 40 + i * 92, H + 60, -Math.PI / 2 + 0.1, 220 + 120 * hash(i + 9), 90, 0.7, i * 3.7, T); c.restore();
      fsHatch(c, 'rgba(120,20,0,0.5)', 26, Math.floor(T * 18), -1.35, 170, 5);
    });
    half(false, () => {
      const g = c.createRadialGradient(960, 330, 40, 960, 330, 720); g.addColorStop(0, '#e2541c'); g.addColorStop(0.5, '#6a1408'); g.addColorStop(1, '#160302'); fsFill(c, g);
      close(figureOf(v), pose({ lean: -0.35 + Math.sin(T * 34) * 0.03, armA: [2.3 + Math.sin(T * 21) * 0.2, -0.6], armB: [1.6 + Math.sin(T * 17) * 0.2, -1] }), -1, 960 - 22 * k, 345, 7.6 + 0.8 * k);
      c.save(); c.globalAlpha = 0.75; for (let i = 0; i < 10; i++) fsTongue(c, 540 + i * 86, H + 50, -Math.PI / 2 - 0.16, (150 + 190 * hash(i + 3)) * (0.7 + 0.9 * k), 92, 0.2, i * 2.6, T); c.restore();
      fsHatch(c, 'rgba(255,170,70,0.28)', 26, Math.floor(T * 18) + 5, -1.8, 170, 5);
    });
    c.save(); c.lineCap = 'butt'; c.globalAlpha = 1 - slide;
    for (const [w, col] of [[30, '#0b0201'], [13, '#ff6a14'], [5, '#fff3c0']]) { c.strokeStyle = col; c.lineWidth = w * (1 + 0.15 * Math.sin(T * 30)); c.beginPath(); c.moveTo(top, -OY - 40); c.lineTo(bot, H + OY + 40); c.stroke(); }
    c.restore();
  },
  // BLACK against a SUN that fills the sky - and it's him
  sil(c, f, v, S, T, pulse) {
    const k = S.k, x = W / 2, y = H / 2, r = lerp(190, 300, easeOut(k)) + 46 * pulse;
    const g = c.createRadialGradient(x, y, r * 0.5, x, y, 900); g.addColorStop(0, '#fffbe2'); g.addColorStop(0.32, '#ffc13a'); g.addColorStop(0.62, '#e8480e'); g.addColorStop(1, '#4a0a04'); fsFill(c, g);
    for (let i = 0; i < 22; i++) { const an = i / 22 * Math.PI * 2 - T * 0.35, w2 = 0.035 + 0.05 * hash(i); c.globalAlpha = 0.3 + 0.2 * Math.sin(T * 8 + i) + 0.3 * pulse; c.fillStyle = '#fff2b4'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an - w2) * 1300, y + Math.sin(an - w2) * 1300); c.lineTo(x + Math.cos(an + w2) * 1300, y + Math.sin(an + w2) * 1300); c.fill(); }
    c.globalAlpha = 1;
    for (let i = 0; i < 40; i++) { const an = i / 40 * Math.PI * 2 + T * 0.2; fsTongue(c, x + Math.cos(an) * r * 0.93, y + Math.sin(an) * r * 0.93, an, 60 + 110 * hash(i) + 90 * pulse, 46, 0.5, i * 1.7, T); }
    c.fillStyle = '#fffdf0'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    fsPair(c, f, v, x, y + 6, lerp(2.1, 2.5, k), Math.sin(T * 2) * 0.04, { tint: '#1c0502' });
  },
  // FROM THE GROUND, looking straight up: they're coming right at you
  head(c, f, v, S, T, pulse, mach, boomT) {
    const k = S.k, x = W / 2 + (hash(Math.floor(T * 50)) - 0.5) * 8, y = H / 2 - 10, z = lerp(0.5, 3.3, Math.pow(k, 1.9)), r = 70 + 300 * Math.pow(k, 1.6);
    const g = c.createRadialGradient(x, y, 10, x, y, 900); g.addColorStop(0, '#fff8d8'); g.addColorStop(0.2, '#ffa02e'); g.addColorStop(0.5, '#5c2140'); g.addColorStop(1, '#0b0820'); fsFill(c, g);
    for (let i = 0; i < 6; i++) { const q = (i / 6 + T * 1.5) % 1, R2 = 60 + 900 * q * q; c.globalAlpha = 0.5 * Math.sin(q * Math.PI); c.strokeStyle = '#ffcf9a'; c.lineWidth = 8 + 60 * q; c.beginPath(); c.ellipse(x, y, R2, R2 * 0.82, 0.2, 0, Math.PI * 2); c.stroke(); }   // (cloud after cloud blown open)
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) { const an = hash(i * 3.1) * Math.PI * 2, q = (hash(i * 7.7) + T * 2.6) % 1, d = 100 + 900 * q * q, L = 30 + 260 * q; c.globalAlpha = 0.65 * q; c.strokeStyle = i % 4 ? '#ffd78a' : '#ffffff'; c.lineWidth = 1 + 4 * q; c.beginPath(); c.moveTo(x + Math.cos(an) * d, y + Math.sin(an) * d); c.lineTo(x + Math.cos(an) * (d + L), y + Math.sin(an) * (d + L)); c.stroke(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    fsCorona(c, x, y, r, 0.97, T, 0);
    if (boomT < 0.4) { c.globalAlpha = 1 - boomT / 0.4; c.strokeStyle = '#ffffff'; c.lineWidth = 16 * (1 - boomT / 0.4) + 2; c.beginPath(); c.arc(x, y, r + 800 * easeOut(boomT / 0.4), 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
    fsPair(c, f, v, x, y, z, Math.PI + Math.sin(T * 7) * 0.07);
  },
  // HIS JETS, wide open
  jets(c, f, v, S, T, pulse, mach) {
    const k = S.k, jx = (hash(Math.floor(T * 60)) - 0.5) * 14, x = W / 2 + jx, fy = H - 190 + 34 * k;
    const g = c.createLinearGradient(0, -OY, 0, H + OY); g.addColorStop(0, '#1a4fb0'); g.addColorStop(0.4, '#50245a'); g.addColorStop(1, '#210806'); fsFill(c, g);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) { const q = (hash(i * 4.4) + T * 3.4) % 1; c.globalAlpha = 0.25 + 0.4 * hash(i); c.fillStyle = i % 3 ? '#ffb45a' : '#bfe6ff'; c.fillRect(-OX + hash(i * 6.1) * SW, H + OY - q * (SH + 400), 2 + 3 * hash(i), 140 + 300 * hash(i * 2)); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    for (const q of [-1, 1]) fsJet(c, x + q * 130, fy, -Math.PI / 2 + q * 0.16, 900 + 160 * k, 104 + 26 * k, 0.98, T + q);
    c.save(); c.translate(x, fy); c.rotate(Math.PI); rgFig({ ...figureOf(f), face: f.action.side || 1, pose: { ...FS_P.lift, legA: [0.42, 0.06], legB: [-0.42, -0.06] } }, 0, -20, 8); c.restore();   // (head down: his boots at the top of it, fire pouring out of them)
    for (const q of [-1, 1]) fsBlobs(c, x + q * 130, fy - 10, 120, 0.9, T * 1.6 + q, 1.6, 22, 0.8);
    const cg = c.createRadialGradient(x, fy, 0, x, fy, 420); cg.addColorStop(0, 'rgba(255,255,255,0.25)'); cg.addColorStop(0.4, 'rgba(140,210,255,0.2)'); cg.addColorStop(1, 'rgba(60,140,255,0)');
    c.globalCompositeOperation = 'lighter'; c.fillStyle = cg; c.beginPath(); c.arc(x, fy, 420, 0, Math.PI * 2); c.fill(); c.globalCompositeOperation = 'source-over';
  },
  // ...and there's nothing left but FIRE: the two of them going down in the middle of it, whiter and whiter
  inferno(c, f, v, S, T) {
    const k = S.k, jx = (hash(Math.floor(T * 60)) - 0.5) * 26, jy = (hash(Math.floor(T * 60) + 3) - 0.5) * 26, x = W / 2 + jx, y = H / 2 + 30 + jy;
    const g = c.createRadialGradient(x, y, 30, x, y, 850); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, fsMix('#ffd25a', '#fff6d0', k)); g.addColorStop(1, fsMix('#d8320a', '#ffb63a', k)); fsFill(c, g);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 11; i++) { const span = H + 700, q = ((hash(i * 3 + l * 11) * span + T * (2600 + 700 * l)) % span); const sx = -OX + (i + 0.5 * (l % 2) + 0.6 * (hash(i + l * 7) - 0.5)) * SW / 10, sy = H + 500 - q, L = 380 + 320 * hash(i + l * 3), w2 = (74 - 18 * l) * (0.5 + hash(i * 2 + l));
      for (const [m, col] of [[1, ['#c8260a', '#f25a12', '#ff9a24'][l]], [0.55, ['#ff6a14', '#ffb63a', '#ffe9a0'][l]]]) { c.globalAlpha = 0.75; c.fillStyle = col; c.beginPath(); c.moveTo(sx, sy - L * m); c.bezierCurveTo(sx + w2 * m + Math.sin(T * 20 + i) * 14, sy - L * 0.3, sx + w2 * m, sy + L * 0.3, sx, sy + L * m); c.bezierCurveTo(sx - w2 * m, sy + L * 0.3, sx - w2 * m + Math.sin(T * 20 + i) * 14, sy - L * 0.3, sx, sy - L * m); c.fill(); } }
    c.globalAlpha = 1; fsBlobs(c, x, H + 60, 620, 0.5 + 0.4 * k, T * 1.8, 2.2, 70, 0.8); fsBlobs(c, x, y, 420, 0.8, T * 1.5, 1.4, 50, 0.7);
    fsHatch(c, `rgba(90,12,0,${0.75 - 0.4 * k})`, 60, Math.floor(T * 24), -Math.PI / 2, 360, 9);
    fsJet(c, x, y - 70 * 2.4, -Math.PI / 2, 760, 190, 0.98, T);
    fsCorona(c, x, y, 200 + 70 * k, 0.88, T, 0.6);
    fsPair(c, f, v, x, y, lerp(2.3, 2.8, k), Math.PI + (hash(Math.floor(T * 30)) - 0.5) * 0.08, { tint: fsMix('#240602', '#8a2a0a', k) });
    c.globalAlpha = Math.pow(k, 3) * 0.75; fsFill(c, '#ffffff'); c.globalAlpha = 1;
  },
};
function drawFallingSunSky(f) {
  const a = f.action, c = sctx, T = a.songT, t = FSUN.t, v = a.victim;
  if (!v) return;
  const S = fsShot(T), heat = clamp((T - t.sky) / (t.jets - t.sky), 0, 1);
  let pulse = 0; for (const q of FSUN.pulses) if (T >= q) pulse = Math.max(pulse, Math.exp(-(T - q) * 4));
  let mach = 0; FSUN.mach.forEach((q, i) => { if (T >= q) mach = i + 1; });
  const boomT = mach ? T - FSUN.mach[mach - 1] : 9, jf = Math.floor(T * 60), j = mach * 0.9;
  if (FS_DRAW[S.name]) { c.save(); FS_DRAW[S.name](c, f, v, S, T, pulse, mach, boomT); c.restore(); } else drawFsWide(f, S.name);
  // letterbox, the MACH counter, and the flashes: in, out, and on every cut
  c.save();
  const bar = 58; c.fillStyle = '#000'; c.fillRect(-OX, -OY, SW, bar + OY); c.fillRect(-OX, H - bar, SW, bar + OY);
  if (mach) {
    const size = Math.round((32 + 2.4 * mach) * (1 + 0.28 * Math.exp(-boomT * 9))), mx = W / 2 + 350 + (hash(jf) - 0.5) * j, my = 175 + (hash(jf + 5) - 0.5) * j;
    text('MACH ' + mach, mx + 3, my + 4, size, '#120302', 'center');
    text('MACH ' + mach, mx, my, size, mach === 10 ? (Math.floor(T * 16) % 2 ? '#ffffff' : '#ff3a1a') : fsMix('#ffe066', '#ff7a2a', mach / 10), 'center');
  }
  const fl = Math.max(clamp(1 - (T - t.sky) / 0.4, 0, 1), clamp((T - (t.stage - 0.22)) / 0.22, 0, 1), S.i ? 0.75 * clamp(1 - (T - S.at) / 0.12, 0, 1) : 0, 0.3 * pulse * heat);
  if (fl > 0) { c.globalAlpha = fl; c.fillStyle = '#ffffff'; c.fillRect(-OX, -OY, SW, SH); }
  c.restore();
}
function drawFallingSunFlash(f) {                                 // (over the stage: white as they leave it, and as it comes back)
  const T = f.action.songT, t = FSUN.t, cutAt = T >= t.ground ? t.ground : f.action.chase ? FSUN.dive.reduce((m, q) => (T >= q[0] ? q[0] : m), 0) : 0,
    k = Math.max(clamp((T - (t.sky - 0.25)) / 0.25, 0, 1) * (T < t.sky ? 1 : 0), T >= t.stage ? clamp(1 - (T - t.stage) / 0.35, 0, 1) : 0, cutAt ? 0.5 * clamp(1 - (T - cutAt) / 0.09, 0, 1) : 0);
  if (k > 0) { sctx.save(); sctx.globalAlpha = k; sctx.fillStyle = '#ffffff'; sctx.fillRect(-OX, -OY, SW, SH); sctx.restore(); }
}
// where a figure drawn at screen size S must stand for its FRONT HAND to land at (hx, hy)
function rgHandAt(fig, pz, face, S, hx, hy) {
  const st = { x: 0, y: 0, face, look: fig.look, transformed: fig.transformed, sizeMul: S / ((fig.look && fig.look.scale) || 1) };
  const h = onePunchBody(st, pz).hand; return { x: hx - h.x, y: hy - h.y };
}
function rgGlow(c, x, y, r) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(235,252,255,0.95)'); g.addColorStop(0.35, 'rgba(95,227,255,0.6)'); g.addColorStop(1, 'rgba(95,227,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore(); }
// the end of it: the punch is real - they're blasted away flat, and the X-RAY takes over
// the launch for THIS target: everyone flies as if they were normal weight, so they all go at the same % - and a heavyweight
// flies as if they had RG.heavy % less on them
// (the stages you can't be knocked off sideways - THE PIT's walls, the TIME CHAMBER's linked sides: straight UP there. SKY SANCTUM is far wider: harder. The WRESTLING RING stands up off the floor: softer)
const rgUp = () => !!(stageDef.pit || stageDef.chamber);
function rgHit(v, up) {
  const k = ((v.stats && v.stats.weight) || 1) * hypeWeight(v) * (up ? RG.up[stageDef.pit ? 0 : 1] : stageDef.sanctum ? RG.far : stageDef.ring ? RG.ring : 1), h = RG.hit;
  return { ...h, base: (h.base - (HEAVY_Z.includes(v.char) ? h.growth * RG.heavy : 0)) * k, growth: h.growth * k };
}
function rgFinish(f, a, v, pw, dir) {
  const F = dir || a.F;
  a.ph = 'fly'; a.t = 0; a.freeze = false; a.cam = null; a.S = null;
  v.action = null;
  f.face = F; a.pose = RG_P.punch;
  const echo = !!rgEchoOf(f) || rgUp();
  v.face = -F; v.disp = { ...rgPoseOf(RG_REACT.front.dash), spin: -0.12 * F };   // (folded round his fist while the hit freezes the world)
  ultHitCtx = true; knock(v, echo ? { ...rgHit(v, true), angle: 90 } : rgHit(v), F, pw, v.x, v.y - 55); ultHitCtx = false;   // (with the MIRROR: hit from both sides - straight UP)
  if (echo) v.vx = 0;                                                // (dead VERTICAL - both sides cancel out)
  else { v.vy = 0; v.ground = false; v.y -= 3; if (v.action && v.action.type === 'hitstun') v.action.flat = 0.5; }   // PURELY HORIZONTAL: no lift, no gravity for a moment
  a.streaks.push({ y: v.y - 55, dir: F, t: 0, life: 0.6, w: 30 });
  a.flare = { x: v.x, y: v.y - 55, t: 0, life: 0.5 };
  for (let q = 0; q < 3; q++) auraWaves.push({ x: v.x, y: v.y - 55, t: -q * 0.05, dur: 0.5, max: 160 + 100 * q, color: q === 1 ? '#ffffff' : RG.cyan });
  burst(v.x, v.y - 55, [RG.cyan, '#ffffff', RG.gold], 60, F > 0 ? 0 : Math.PI, 0.35, 1600, { grav: 0 });
  for (let q = 0; q < 8; q++) a.streaks.push({ y: v.y - 55 + (q - 3.5) * 22, dir: F, t: -q * 0.012, life: 0.45, w: 8 + 10 * hash(q * 3.1) });   // (the air torn open behind them)
  dust(v.x, a.gy, 24, 3);
  a.imp = { x: v.x, y: v.y - 55, F, t: 0 };                          // the white-out + shockwaves (rgImpactFrame)
  impactFrame = Math.max(impactFrame, RG_FIN.frame); impactAt = { x: v.x, y: v.y - 55, ang: F > 0 ? 0 : Math.PI, all: true, focus: true };   // the IMPACT FRAME
  shake = Math.max(shake, 60); camPunch = 1; hitstop = Math.max(hitstop, RG_FIN.freeze); sfx.clash(true); sfx.hit(1); if (sfx.huge) sfx.huge();
  const h = f.rgSong; if (h) setTimeout(() => { if (f.rgSong === h) stopRgSong(f, 0.9); }, 500);   // (the hit rings out, then the music fades)
}
// THE FINAL PUNCH LANDS: while the hit freezes the world - the game's IMPACT FRAME, then a white-out with the two of them
// burned into it; once it moves again - shockwave rings tearing outward
function rgImpactFrame(f, a, vb) {
  const I = a.imp, L = vb.l - 80, Tt = vb.t - 80, Wd = vb.r - vb.l + 160, Ht = vb.b - vb.t + 160, v = a.victim;
  ctx.save();
  if (I.t === 0 && hitstop > 0) {                                  // (the black IMPACT FRAME itself is the game's own - see rgFinish - then this:)
    if (!I.h0) I.h0 = hitstop;
    const k = clamp(1 - hitstop / I.h0, 0, 1);                       // a WHITE-OUT, the two of them burned into it in black
    ctx.fillStyle = `rgba(255,255,255,${0.97 - 0.3 * k})`; ctx.fillRect(L, Tt, Wd, Ht);
    drawFigure({ ...figureOf(f), noScythe: true }, { tint: '#0a0a14' });
    if (v) drawFigure({ ...figureOf(v), noScythe: true }, { tint: '#0a0a14' });
  } else if (I.t < 0.45) {
    const k = I.t / 0.45;
    if (I.t < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - I.t / 0.12)})`; ctx.fillRect(L, Tt, Wd, Ht); }
    ctx.globalCompositeOperation = 'lighter';
    for (let q = 0; q < 3; q++) {                                    // SHOCKWAVES
      const kk = clamp(k * 1.4 - q * 0.15, 0, 1); if (kk <= 0 || kk >= 1) continue;
      ctx.strokeStyle = q === 1 ? `rgba(255,255,255,${0.9 * (1 - kk)})` : `rgba(95,227,255,${0.8 * (1 - kk)})`;
      ctx.lineWidth = 14 * (1 - kk) + 2; ctx.beginPath(); ctx.ellipse(I.x, I.y, 60 + 900 * easeOut(kk), (60 + 900 * easeOut(kk)) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (let q = 0; q < 22; q++) {                                   // speed lines bursting out
      const ang = q / 22 * Math.PI * 2 + hash(q) * 0.2, r0 = 80 + 700 * easeOut(k), r1 = r0 + 120 + 200 * hash(q * 3);
      ctx.strokeStyle = `rgba(234,252,255,${0.6 * (1 - k)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(I.x + Math.cos(ang) * r0, I.y + Math.sin(ang) * r0 * 0.7); ctx.lineTo(I.x + Math.cos(ang) * r1, I.y + Math.sin(ang) * r1 * 0.7); ctx.stroke();
    }
  }
  ctx.restore();
}
// (drawn BEHIND the fighters) the mood of each shot: dimmed / flashing blue / pitch dark / smeared
function drawReaperGodBack() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'reaperGod' || a.ph !== 'scene' || !a.S) continue;
    const S = a.S, vb = viewBounds(), L = vb.l - 60, Tt = vb.t - 60, Wd = vb.r - vb.l + 120, Ht = vb.b - vb.t + 120;
    ctx.fillStyle = sketch ? 'rgba(0,0,0,0.06)' : S.dark ? 'rgba(4,6,12,0.82)' : S.tint ? `rgba(20,70,110,${0.45 + 0.2 * (1 - a.k)})` : 'rgba(10,8,14,0.35)';
    ctx.fillRect(L, Tt, Wd, Ht);
    if (S.blur && !sketch) for (let s = 0; s < 30; s++) {          // the world SMEARING past
      const yy = vb.t + hash(s * 4.3) * (vb.b - vb.t), len = 200 + hash(s) * 600, xx = vb.l + ((hash(s * 2.1) * (vb.r - vb.l + len) - a.k * 2600 * a.F) % (vb.r - vb.l + len) + (vb.r - vb.l + len)) % (vb.r - vb.l + len) - len;
      ctx.fillStyle = `rgba(255,${170 + 70 * hash(s + 1)},${60 + 80 * hash(s + 2)},${0.1 + 0.15 * hash(s + 3)})`; ctx.fillRect(xx, yy, len, 2 + 8 * hash(s + 5));
    }
  }
}
// (drawn IN FRONT) his glow / outline / eyes, the orange dome, the light streaks, the smears, the lens flares
function drawReaperGod() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'reaperGod') continue;
    const vb = viewBounds(), S = a.S || {};
    if (a.ph === 'scene' && !sketch) {
      const fig = { ...figureOf(f), noScythe: true };
      if (S.outline) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawFigure(fig, { tint: RG.cyan, alpha: 0.5 + 0.4 * Math.sin(time * 40), outline: 7 }); ctx.restore(); }
      if (S.cyanC) drawFigure(fig, { tint: '#7fe8ff', alpha: 0.85 });
      if (S.whiteC) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(f.x, f.y - 55, 5, f.x, f.y - 55, 150); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,220,180,0.4)'); g.addColorStop(1, 'rgba(255,200,150,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y - 55, 150, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        drawFigure(fig, { tint: '#ffffff', alpha: 0.95 });
      }
      if (S.dome && a.domeT !== undefined) {                       // the ORANGE AURA bursting round him
        const r = 60 + 200 * easeOut(clamp(a.domeT / 0.2, 0, 1)), al = 1 - clamp((a.domeT - 0.15) / 0.3, 0, 1);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(f.x, f.y - 50, r * 0.3, f.x, f.y - 50, r); g.addColorStop(0, `rgba(255,190,90,${0.15 * al})`); g.addColorStop(0.8, `rgba(255,150,40,${0.45 * al})`); g.addColorStop(1, 'rgba(255,120,20,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y - 50, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255,220,150,${0.7 * al})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y - 50, r * 0.95, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      if (a.eyes > 0) {                                            // HIS EYES: lit cyan, glinting
        const B = onePunchBody(f, a.pose), r = 2.4 * B.S;
        for (const d of [-1, 1]) {
          const ex = B.head.x + f.face * (3.5 + d * 3.2) * B.S, ey = B.head.y - 1.5 * B.S;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 3.2 * a.eyes); g.addColorStop(0, 'rgba(235,252,255,0.95)'); g.addColorStop(0.4, 'rgba(95,227,255,0.55)'); g.addColorStop(1, 'rgba(95,227,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, r * 3.2 * a.eyes, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(200,250,255,${0.7 * a.eyes})`; ctx.fillRect(ex - r * 9 * a.eyes, ey - 0.6, r * 18 * a.eyes, 1.2);
          ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = RG.white;
          ctx.beginPath(); ctx.ellipse(ex, ey, r * 1.3 * a.eyes, r * 0.7 * a.eyes, f.face * 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    }
    if (a.ph === 'scene' && a.coil > 0) {                          // THE WIND-UP: the ki gathering in his fist
      const B = onePunchBody(f, a.pose), r = 10 + 34 * a.coil + 4 * Math.sin(time * 60);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(B.hand.x, B.hand.y, 1, B.hand.x, B.hand.y, r); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(95,227,255,0.7)'); g.addColorStop(1, 'rgba(95,227,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(B.hand.x, B.hand.y, r, 0, Math.PI * 2); ctx.fill();
      drawFigure({ ...figureOf(f), noScythe: true }, { tint: RG.cyan, alpha: 0.25 + 0.35 * a.coil, outline: 4 + 4 * a.coil });
      ctx.restore();
    }
    if (a.imp && !sketch) rgImpactFrame(f, a, vb);
    ctx.save(); if (!sketch) ctx.globalCompositeOperation = 'lighter';
    for (const s of a.streaks) {                                   // LIGHT STREAKS
      if (s.t < 0) continue;
      const k = s.t / s.life, al = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85, w = s.w * (1 - 0.5 * k);
      ctx.save();
      if (s.ang) { ctx.translate(s.cx, s.y); ctx.rotate(s.ang * s.dir); ctx.translate(-s.cx, -s.y); }
      let x0 = vb.l - 400, x1 = vb.r + 400;
      if (s.trail) { if (s.dir > 0) { x1 = s.tx; x0 = s.tx - 700; } else { x0 = s.tx; x1 = s.tx + 700; } }
      if (sketch) { ctx.strokeStyle = `rgba(30,30,30,${0.6 * al})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, s.y); ctx.lineTo(x1, s.y); ctx.stroke(); ctx.restore(); continue; }
      const g = ctx.createLinearGradient(x0, 0, x1, 0), head = s.dir > 0 ? 1 : 0;
      g.addColorStop(head ? 0 : 1, 'rgba(95,227,255,0)'); g.addColorStop(0.5, `rgba(95,227,255,${0.55 * al})`); g.addColorStop(head ? 1 : 0, `rgba(160,240,255,${0.9 * al})`);
      ctx.fillStyle = g; ctx.fillRect(x0, s.y - w, x1 - x0, w * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.85 * al})`; ctx.fillRect(x0, s.y - w * 0.18, x1 - x0, w * 0.36);
      ctx.restore();
    }
    for (const s of a.arcs) {                                      // the SMEAR of a strike: a white crescent edged in cyan
      const k = s.t / s.life, al = 1 - k, r = s.r * (0.8 + 0.4 * easeOut(Math.min(1, k * 3)));
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.scale(s.dir, 1);
      const sweep = Math.PI * 1.1 * Math.min(1, k * 4);
      ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2 - 0.3, -Math.PI / 2 - 0.3 + sweep); ctx.arc(r * 0.18, 0, r * 0.84, -Math.PI / 2 - 0.3 + sweep, -Math.PI / 2 - 0.3, true); ctx.closePath();
      ctx.fillStyle = sketch ? `rgba(20,20,20,${al})` : `rgba(235,252,255,${al})`; ctx.fill();
      if (!sketch) { ctx.strokeStyle = `rgba(95,227,255,${0.8 * al})`; ctx.lineWidth = 6; ctx.stroke(); }
      ctx.restore();
    }
    for (const s of a.impacts || []) {                             // each HIT: a sharp star-burst, gone in a blink
      const k = s.t / s.life, R = (s.big ? 150 : 85) * (0.6 + 0.6 * easeOut(k)), al = 1 - k;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r);
      for (let q = 0; q < 10; q++) {
        const an = q / 10 * Math.PI * 2, L = R * (q % 2 ? 0.55 : 1);
        ctx.fillStyle = sketch ? `rgba(20,20,20,${al})` : s.clash ? (q % 2 ? `rgba(255,90,58,${al})` : `rgba(95,227,255,${al})`) : `rgba(255,255,255,${al})`;
        ctx.beginPath(); ctx.moveTo(Math.cos(an - 0.09) * 10, Math.sin(an - 0.09) * 10); ctx.lineTo(Math.cos(an) * L, Math.sin(an) * L); ctx.lineTo(Math.cos(an + 0.09) * 10, Math.sin(an + 0.09) * 10); ctx.fill();
      }
      if (!sketch) { ctx.strokeStyle = `rgba(95,227,255,${0.8 * al})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R * 0.7, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    if (a.flare && !sketch) {                                      // LENS FLARE: a blinding point and a line clean across the screen
      const k = a.flare.t / a.flare.life, al = 1 - k, x = a.flare.x, y = a.flare.y;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 220 * (0.6 + k)); g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(0.3, `rgba(180,245,255,${0.5 * al})`); g.addColorStop(1, 'rgba(95,227,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 220 * (0.6 + k), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.9 * al})`; ctx.fillRect(vb.l - 40, y - 1.5, vb.r - vb.l + 80, 3);
      ctx.fillStyle = `rgba(95,227,255,${0.35 * al})`; ctx.fillRect(vb.l - 40, y - 7, vb.r - vb.l + 80, 14);
      if (!a.flare.white) { ctx.strokeStyle = `rgba(200,245,255,${0.5 * al})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 120 + 260 * k, 0, Math.PI * 2); ctx.stroke(); }
      else { ctx.fillStyle = `rgba(255,255,255,${0.45 * al * al})`; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120); }
    }
    ctx.restore();
  }
}
// ---- the SCREEN shots (over everything): the black-sphere frame, the ink cards, the giant fist, their face, the negative ----
function rgFig(fig, x, y, s, opts) {                              // a figure drawn on the screen at size s
  const kc = ctx, ks = sketch; ctx = sctx; sketch = false;
  drawFigure({ ...fig, x, y, vx: 0, vy: 0, squash: 0, noScythe: true, sizeMul: s / ((fig.look && fig.look.scale) || 1) }, opts || {});
  ctx = kc; sketch = ks;
}
function rgBrush(c, x0, y0, x1, y1, w, k) {                       // one tapered BRUSH STROKE, drawn k of the way along
  const x = lerp(x0, x1, k), y = lerp(y0, y1, k), ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang), ny = Math.cos(ang);
  const mx = lerp(x0, x, 0.55), my = lerp(y0, y, 0.55);
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + nx * w, my + ny * w, x, y); c.quadraticCurveTo(mx - nx * w * 0.35, my - ny * w * 0.35, x0, y0); c.fill();
}
// where a figure drawn at screen size S must stand for its head to land at (hx, hy)
function rgHeadAt(fig, pz, face, S, hx, hy) {
  const st = { x: 0, y: 0, face, look: fig.look, transformed: fig.transformed, sizeMul: S / ((fig.look && fig.look.scale) || 1) };
  const hd = onePunchBody(st, pz).head; return { x: hx - hd.x, y: hy - hd.y };
}
function rgSkull(c, x, y, r) {                                    // (the negative frame: the skull showing through)
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y - r * 0.1, r * 0.8, 0, Math.PI * 2); c.fill();
  c.fillRect(x - r * 0.45, y + r * 0.4, r * 0.9, r * 0.45);
  c.fillStyle = '#000'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(x + d * r * 0.3, y, r * 0.2, r * 0.24, 0, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.moveTo(x, y + r * 0.15); c.lineTo(x - r * 0.08, y + r * 0.33); c.lineTo(x + r * 0.08, y + r * 0.33); c.fill();
  for (let j = -2; j <= 2; j++) c.fillRect(x + j * r * 0.17 - 1.5, y + r * 0.48, 3, r * 0.35);
  c.strokeStyle = '#000'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - r * 0.1, y - r * 0.85); c.lineTo(x + r * 0.05, y - r * 0.5); c.lineTo(x - r * 0.08, y - r * 0.3); c.stroke();   // (the crack)
}
function drawReaperGodScreen(f) {
  const a = f.action, c = sctx, S = a.S, F = a.F, v = a.victim, k = a.k || 0;
  if (!S || !v) return;
  const vf = { ...figureOf(v), noScythe: true }, cf = { ...figureOf(f), noScythe: true };
  c.save();
  if (S.screen === 'sphere') {                                     // INVERTED: a pale frame, a BLACK SPHERE of impact and its line
    const g = c.createLinearGradient(0, -OY, 0, H + OY); g.addColorStop(0, '#f6eeee'); g.addColorStop(1, '#e8dede'); c.fillStyle = g; c.fillRect(-OX, -OY, SW, SH);
    const cx = W / 2 + F * 40, cy = H / 2 + 10;
    c.fillStyle = '#5a1010'; c.beginPath(); c.moveTo(-OX, cy); c.lineTo(cx, cy - 4); c.lineTo(W + OX, cy); c.lineTo(cx, cy + 4); c.fill();
    rgFig({ ...cf, face: F, pose: RG_P.punch }, cx - F * 200, cy + 150, 2.6, { tint: '#9fdcf0', alpha: 0.95 });
    rgFig({ ...vf, face: -F, pose: rgReact('dash', 'front', a.T - S.at, F, RG_V.arch, true) }, cx + F * (150 + 40 * easeOut(k)), cy + 150, 2.6, { tint: '#2a3cff' });
    const r = 58 * (0.8 + 0.3 * easeOut(Math.min(1, k * 3)));
    const sg = c.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.8); sg.addColorStop(0, 'rgba(0,0,0,0.9)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sg; c.beginPath(); c.arc(cx, cy, r * 1.8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#000'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  } else if (S.screen === 'ink') {                                 // BLACK - the two of them as white ink, brush strokes slashing
    const i = S.ink, dir = i % 2 ? -F : F;
    c.fillStyle = '#000'; c.fillRect(-OX, -OY, SW, SH);
    // MOVING, ON THE HITS: every punch / kick in the clip that falls inside this card is a strike landing right on its sound -
    // he winds up and SNAPS into it, they're jolted back (launched by the uppercuts), an ink splash bursts off the contact,
    // the frame punches in - and his after-images trail every move
    const T = a.T, H0 = RG_INK.hits(i, S.at), sx = W / 2, sy = H / 2 + 170;
    const last = RG_INK.last(H0, T), since = last >= 0 ? T - H0[last] : 9;
    const zoom = 1 + 0.06 * Math.max(0, 1 - since / 0.1);
    c.save(); c.translate(sx, H / 2); c.scale(zoom, zoom); c.translate(-sx, -H / 2);
    for (let q = 3; q >= 0; q--) {                                  // (q > 0: his after-images, a hair behind)
      const st = RG_INK.at(i, H0, T - q * 0.028, dir, sx, sy);
      if (q === 0) {
        const jit = since < 0.06 ? (Math.random() - 0.5) * 10 : 0;
        rgFig({ ...vf, face: -dir, pose: st.vp }, st.vx + jit, st.vy + jit * 0.5, 3.2, { tint: '#ffffff' });
      }
      rgFig({ ...cf, face: dir, pose: st.cp }, st.cx, st.cy, 3.0, { tint: q ? RG.cyan : '#ffffff', alpha: q ? 0.32 - q * 0.08 : 1 });
    }
    for (let j = 0; j <= last; j++) {                               // THE IMPACTS: an ink splash off every one
      const u = (T - H0[j]) / 0.16; if (u < 0 || u > 1) continue;
      const st = RG_INK.at(i, H0, H0[j], dir, sx, sy), px = st.vx - dir * 18, py = st.vy - 190, r = 30 + 150 * easeOut(u);
      c.save(); c.globalAlpha = 1 - u; c.strokeStyle = '#ffffff'; c.lineWidth = 10 * (1 - u) + 2;
      c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffffff';
      for (let d = 0; d < 9; d++) {                                 // (spikes of ink, flung out the way the hit went)
        const an = (dir > 0 ? 0 : Math.PI) + (hash(j * 7 + d + i * 13) - 0.5) * 2.4, r1 = r * 0.5, r2 = r * (1.1 + hash(d + j) * 0.9), w = 0.07;
        c.beginPath(); c.moveTo(px + Math.cos(an - w) * r1, py + Math.sin(an - w) * r1); c.lineTo(px + Math.cos(an) * r2, py + Math.sin(an) * r2); c.lineTo(px + Math.cos(an + w) * r1, py + Math.sin(an + w) * r1); c.fill();
      }
      c.restore();
    }
    c.restore();
    if (since < 0.045) { c.fillStyle = `rgba(255,255,255,${0.55 * (1 - since / 0.045)})`; c.fillRect(-OX, -OY, SW, SH); }   // (a white flash on each hit)
    c.fillStyle = '#ffffff';
    const angs = [[0.05, -0.12, 0.1], [-0.7, 0.6], [-0.55, -0.45, -0.6], [0.5, 0.42]][i];
    angs.forEach((an, s) => {
      const sk = clamp((k - 0.1 - s * 0.08) / 0.15, 0, 1); if (sk <= 0) return;
      const len = 560 + hash(i + s * 3) * 300, mx = sx + dir * 20, my = H / 2 + 50 + (s - 1) * 40;
      const dx = Math.cos(an) * len / 2 * dir, dy = Math.sin(an) * len / 2;
      rgBrush(c, mx - dx, my - dy, mx + dx, my + dy, 30 + 22 * hash(i + s), sk);
      if (sk >= 1) for (let d = 0; d < 6; d++) { c.beginPath(); c.arc(mx + dx * (0.6 + hash(d + s) * 0.5), my + dy * (0.6 + hash(d + s) * 0.5) + (hash(d * 3 + i) - 0.5) * 40, 2 + hash(d + i) * 5, 0, Math.PI * 2); c.fill(); }
    });
    if (k >= 0.38) {                                               // ...and the WORD slams in: anime kanji
      const w = RG.words[i], kk = clamp((k - 0.38) / 0.1, 0, 1), sc = 1.7 - 0.7 * easeOut(kk), side = i % 2 ? 1 : -1;
      c.save(); c.translate(W / 2 + side * 330 + (Math.random() - 0.5) * 4, 150 + (Math.random() - 0.5) * 4); c.rotate(-0.12 * side); c.scale(sc, sc); c.globalAlpha = Math.min(1, kk * 2);
      c.font = '900 150px "Yu Mincho", "MS Mincho", "Noto Serif JP", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 22; c.strokeStyle = '#c8101a'; c.strokeText(w, 0, 0);
      c.lineWidth = 8; c.strokeStyle = '#000'; c.strokeText(w, 0, 0);
      c.fillStyle = '#ffffff'; c.fillText(w, 0, 0);
      c.restore();
    }
    if (k < 0.08) { c.fillStyle = `rgba(255,255,255,${1 - k / 0.08})`; c.fillRect(-OX, -OY, SW, SH); }
  } else if (S.screen === 'fist') {                                // (1) his GIANT FIST, driving at the camera
    const g = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.8); g.addColorStop(0, '#5a2410'); g.addColorStop(1, '#140402');
    c.fillStyle = g; c.fillRect(-OX, -OY, SW, SH);
    for (let s = 0; s < 26; s++) {                                 // motion blur
      const yy = hash(s * 4.3) * H, len = 300 + hash(s) * 700, xx = ((hash(s * 2.1) * (W + len) + a.T * 5200 * F) % (W + len) + (W + len)) % (W + len) - len;
      c.fillStyle = `rgba(255,${150 + 80 * hash(s + 1)},${60 + 60 * hash(s + 2)},${0.08 + 0.12 * hash(s + 3)})`; c.fillRect(xx, yy, len, 3 + 10 * hash(s + 5));
    }
    if (k < 0.5) {                                                 // HIM, huge, launching into the punch - them ahead
      const e = easeOut(k / 0.5), P2 = lerpPose(RG_P.wind, RG_P.punch, clamp(k / 0.3, 0, 1)), S2 = 5.5;
      rgFig({ ...vf, face: -F, pose: RG_V.tumble }, W / 2 + F * 320, H / 2 + 110, 2.2, { tint: '#4a0c0c' });
      const bx = W / 2 - F * (520 - 240 * e), by = H + 200;
      for (let q = 4; q >= 1; q--) rgFig({ ...cf, face: F, pose: P2 }, bx - F * q * 55, by, S2, { tint: RG.cyan, alpha: 0.1 + 0.05 * (4 - q) });   // (the smear behind him)
      rgFig({ ...cf, face: F, pose: P2 }, bx, by, S2);
      const hd = onePunchBody({ x: bx, y: by, face: F, look: cf.look, transformed: cf.transformed, sizeMul: S2 / ((cf.look && cf.look.scale) || 1) }, P2);
      rgGlow(c, hd.hand.x, hd.hand.y, 90 + 60 * e);                // (his fist blazing)
      rgGlow(c, hd.head.x + F * 14, hd.head.y - 6, 40);           // (his eyes)
    } else {                                                       // ...closer: his fist driving right into them
      const e = easeOut((k - 0.5) / 0.5), S2 = 8, tx = W / 2 + F * (60 + 120 * e), ty = H / 2 - 10;
      rgFig({ ...vf, face: -F, pose: RG_V.tumble }, tx + F * 60, ty + 190, 3.6, { tint: '#5a0e0e' });
      const at = rgHandAt(cf, RG_P.punch, F, S2, tx, ty);
      for (let q = 3; q >= 1; q--) rgFig({ ...cf, face: F, pose: RG_P.punch }, at.x - F * q * 70, at.y, S2, { tint: RG.cyan, alpha: 0.12 + 0.06 * (3 - q) });
      rgFig({ ...cf, face: F, pose: RG_P.punch }, at.x, at.y, S2);
      rgGlow(c, tx, ty, 140 + 120 * e);
      if (k > 0.85) { c.fillStyle = `rgba(255,255,255,${(k - 0.85) / 0.15})`; c.fillRect(-OX, -OY, SW, SH); }
    }
  } else if (S.screen === 'face' || S.screen === 'neg') {          // (3) right in on THEIR face - then the negative
    const neg = S.screen === 'neg', S2 = 9, hx = W / 2 + F * 140, hy = H / 2 - 10, sh = neg ? (Math.random() - 0.5) * 18 : 0;
    const bg = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, W * 0.75);
    bg.addColorStop(0, neg ? '#ffffff' : '#3a0a08'); bg.addColorStop(1, neg ? '#d0d0d0' : '#050000');
    c.fillStyle = bg; c.fillRect(-OX, -OY, SW, SH);
    if (!neg) { c.save(); if (F < 0) { c.translate(W, 0); c.scale(-1, 1); } const eg = c.createLinearGradient(-OX, 0, W * 0.4, 0); eg.addColorStop(0, 'rgba(60,170,220,0.45)'); eg.addColorStop(1, 'rgba(60,170,220,0)'); c.fillStyle = eg; c.fillRect(-OX, -OY, W * 0.4 + OX, SH); c.restore(); }
    else { c.fillStyle = '#000'; for (let s = 0; s < 60; s++) { const an = s / 60 * Math.PI * 2 + hash(s) * 0.05, r1 = 220 + hash(s + 1) * 120, r2 = 1400, w = 0.006 + hash(s + 2) * 0.014;
      c.beginPath(); c.moveTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1); c.lineTo(hx + Math.cos(an - w) * r2, hy + Math.sin(an - w) * r2); c.lineTo(hx + Math.cos(an + w) * r2, hy + Math.sin(an + w) * r2); c.fill(); } }
    const at = rgHeadAt(vf, RG_V.recoil, -F, S2, hx + sh, hy + sh);
    rgFig({ ...vf, face: -F, pose: RG_V.recoil }, at.x, at.y, S2, { tint: neg ? '#000000' : '#1a0606' });
    const sc = S2 * ((vf.look && vf.look.scale) || 1);
    if (!neg) for (const d of [-1, 1]) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(hx + (-F) * (3.5 + d * 3.2) * sc, hy - 1.5 * sc, 13, 4, 0, 0, Math.PI * 2); c.fill(); }
    else rgSkull(c, hx + sh, hy + sh, 10 * sc);
    const hk = S.hitK || 0.75, e = neg ? 1 : easeOut(clamp(k / hk, 0, 1)), fx = lerp(W / 2 - F * 1100, hx - F * 45, e), fy = hy + 12;   // HIM - his punch arriving
    const ca = rgHandAt(cf, RG_P.punch, F, S2, fx, fy);
    if (!neg) for (let q = 3; q >= 1; q--) rgFig({ ...cf, face: F, pose: RG_P.punch }, ca.x - F * q * 90 * (1 - e * 0.6), ca.y, S2, { tint: RG.cyan, alpha: 0.1 + 0.06 * (3 - q) });
    rgFig({ ...cf, face: F, pose: RG_P.punch }, ca.x, ca.y, S2, neg ? { tint: '#000000' } : undefined);
    if (!neg) rgGlow(c, fx, fy, 70 + 50 * e);
    if (!neg && k >= hk) { c.fillStyle = `rgba(255,255,255,${1 - (k - hk) / Math.max(0.05, 1 - hk)})`; c.fillRect(-OX, -OY, SW, SH); }
  }
  if (!S.screen && S.caption) {                                    // "I'VE HAD ENOUGH!"
    const p = toScreen(f.x + F * 60, f.y - 30);
    c.fillStyle = 'rgba(40,20,10,0.85)'; c.fillRect(p.x - 6, p.y - 30, 330, 42);
    text("I'VE HAD ENOUGH!", p.x + 6, p.y, 24, '#ffd84a', 'left');
  }
  c.restore();
}
function drawGiantFistOn(c, x, y, w, dir, al) { const kc = ctx; ctx = c; drawGiantFist(x, y, w, dir, al, RG_FIST); ctx = kc; }
const RG_FIST = { col: '#f0ece6', edge: '#2a1a14', glow: [95, 227, 255], lines: [190, 245, 255], core: 'rgba(255,255,255,0.45)' };
// ---------------- SEVON: UP + I (transformed) - SAMURAI MEGAZORD (Power Rangers Samurai) ----------------
// (also his COMEBACK: knocked out on his LAST stock with a full meter - see the KO code - and he's back on the stage after)
// The whole match stops to watch:
//   COCKPIT (2.3s) - SPLIT SCREEN: five boxes at once - Sevon in the big one in the middle, his four Rangers (blue, pink,
//                    green, yellow) round him - each box slams in, then all five draw their swords together
//   KANJI   (0.6s) - the cockpit flashes red: 斬 ("SLASH")
//   ZORD    (2.0s) - cut back to the stage: the SAMURAI MEGAZORD rises up out of the background, enormous, behind the whole
//                    stage - its giant sword raised and charging up white-blue. In the last moment the match comes back to
//                    life: that's the window to PERFECT BLOCK it
//   SLASH          - ONE sweep of the sword: a blinding slash right across the entire stage - every opponent it catches is
//                    launched. Then - like every episode's finishing blow - a HUGE EXPLOSION: a wall of fireballs
//                    erupting along the cut and a giant one on everyone it hit, sparks in all five Ranger colours. Then the
//                    Megazord stands there, and fades away.
const MZ = { band: 420, aim: 90, depth: 70,   // (depth: how far the sweep's circle comes toward us / goes behind - its squash)
               // (band: the cut's reach above / below its line - WIDE; aim: how close to a line counts as ON it, for picking where to cut)
             track: 1400, linger: 0.25,   // (track: how fast the cut's height follows them, px/s; linger: how long it stays live on someone who Z vanished as it got there)
             cockpit: 2.3, kanji: 0.6, rise: 0.9, charge: 1.1, free: 0.45, swing: 0.5, after: 2.2, boomAt: 0.12,   // (boomAt: THE EXPLOSION, just after the swing)
             hit: { dmg: 18, base: 260, growth: 4.6, angle: 42, ultFinal: true, xray: 'RIBS' },
             size: 4.3, back: 330, drop: 70,                      // the Megazord: how big, how far behind the stage it stands, how far below the floor its waist is
             rangers: [{ c: '#d8262c', name: 'RED' }, { c: '#e85aa6', name: 'PINK' }, { c: '#2fae4a', name: 'GREEN' }, { c: '#f2c21a', name: 'YELLOW' }],   // (Sevon is the BLUE one, in the middle)
             red: '#d8262c', gold: '#e8b73a', steel: '#c9cfd8', glow: '#bfe8ff' };
const mzT = () => ({ k: MZ.cockpit, j: MZ.cockpit + MZ.kanji, r: MZ.cockpit + MZ.kanji + MZ.rise, s: MZ.cockpit + MZ.kanji + MZ.rise + MZ.charge });
function startMegazord(f, comeback) {
  if (comeback) playMegazordSong(f);                                // (the COMEBACK: GO GO POWER RANGERS)
  f.vx = f.vy = 0; f.shielding = false; f.atkBuf = f.spcBuf = f.jumpBuf = f.grabBuf = f.ultBuf = 0;
  const cx = (stageL() + stageR()) / 2;
  f.action = { type: 'mzUlt', t: 0, ph: 'cockpit', comeback: !!comeback, freeze: true, x0: f.x, y0: f.y, cx, hitSet: new Set(), parried: new Set(),
               cam: { x: cx, y: STAGE.y - 260, z: 0.62, speed: 4 } };
  f.invuln = Math.max(f.invuln || 0, 0.3);
  ultBanner = { t: 1.4, title: comeback ? 'COMEBACK' : 'ULTIMATE', name: 'SAMURAI MEGAZORD', color: MZ.red, who: f };
  sfx.parry(); sfx.whoosh(true);
}
// the CHAIN OF EXPLOSIONS along the cut: one pair every 0.035s, from the middle out to both ends of the stage
function mzBooms(a) {
  const gap = 95;
  while (a.boomX !== undefined && a.boomX + gap <= a.tipX - 960 && a.boomX < stageR() + 260) {   // (they go off once the whole blade has passed)
    a.boomX += gap;
    const bx = a.boomX, by = a.cutY + (Math.random() - 0.5) * 24;
    burst(bx, by, ['#ffffff', MZ.glow, '#ffd23f', '#ff7a2a'], 14, 0, Math.PI, 700, { grav: 200 });
    auraWaves.push({ x: bx, y: by, t: 0, dur: 0.35, max: 70 + Math.random() * 40, color: (a.boomN = (a.boomN || 0) + 1) % 2 ? '#ffd23f' : MZ.glow });
    if (bx > stageL() && bx < stageR()) dust(bx, STAGE.y, 4, 1.8);
    if (a.boomN % 3 === 0) { sfx.hit(0.4); shake = Math.max(shake, 10); }
  }
}
// THE BIG EXPLOSION (Power Rangers style - the monster goes up behind the pose): a wall of fireballs bursting one after another
// along the cut, from the middle out, and a GIANT one (plus a few round it) on everyone the sword hit. Each fireball's sparks
// come out in the five Ranger colours. (The fireballs: mzBlasts, drawn by drawMzBlasts)
const MZ_RANGER = ['#d8262c', '#2a6fe0', '#e85aa6', '#2fae4a', '#f2c21a'];
function mzExplosion(f, a) {
  const y = a.cutY ?? STAGE.y - 70, L = stageL(), R = stageR(), mid = (L + R) / 2, half = (R - L) / 2 + 120;
  for (let d = 0, k = 0; d <= half; d += 230, k++)                 // (the wall: pairs going off from the middle out)
    for (const s of d ? [-1, 1] : [1]) mzBlasts.push({ x: mid + s * d, y: y + ((k * 37 + (s > 0 ? 11 : 29)) % 50) - 25, R: 130 + (k % 2) * 30, t: 0, delay: 0.06 * k + (s > 0 ? 0 : 0.03), life: 1.2 });
  for (const t of a.hitSet) {                                       // (THE BIG ONE: on everyone it hit)
    if (!fighters.includes(t) || t.respawnTimer > 0) continue;
    mzBlasts.push({ x: t.x, y: t.y - 50, R: 260, t: 0, delay: 0.18, life: 1.5, big: true });
    for (let i = 0; i < 3; i++) mzBlasts.push({ x: t.x + (i - 1) * 120, y: t.y - 60 + (i % 2) * 70, R: 150, t: 0, delay: 0.3 + i * 0.08, life: 1.2 });
  }
  shake = Math.max(shake, 30); camPunch = 1; sfx.huge ? sfx.huge() : sfx.slam(); sfx.slam();
}
function updateMzBlasts(dt) {
  for (let i = mzBlasts.length - 1; i >= 0; i--) {
    const b = mzBlasts[i], was = b.t; b.t += dt;
    if (was < b.delay && b.t >= b.delay) {                         // (it goes off: Ranger-coloured sparks, a shockwave, a boom)
      burst(b.x, b.y, MZ_RANGER, b.big ? 50 : 18, 0, Math.PI, b.big ? 1300 : 800, { grav: 300 });
      burst(b.x, b.y, ['#ffffff', '#ffd23f', '#ff7a2a'], b.big ? 30 : 10, 0, Math.PI, b.big ? 900 : 500, { grav: 0 });
      auraWaves.push({ x: b.x, y: b.y, t: 0, dur: 0.45, max: b.R * 1.6, color: '#ffd23f' });
      shake = Math.max(shake, b.big ? 30 : 14);
      if (b.big) { sfx.slam(); sfx.huge ? sfx.huge() : sfx.slam(); } else if ((i & 3) === 0) sfx.hit(0.6);
    }
    if (b.t >= b.delay + b.life) mzBlasts.splice(i, 1);
  }
}
function drawMzBlasts() {
  for (const b of mzBlasts) {
    if (b.t < b.delay) continue;
    const k = (b.t - b.delay) / b.life, grow = easeOut(clamp(k * 2.4, 0, 1)), r = b.R * (0.3 + 0.7 * grow) * (1 + 0.15 * k);
    const al = k < 0.45 ? 1 : clamp(1 - (k - 0.45) / 0.55, 0, 1);
    ctx.save();
    // the smoke rolling off it (dark, behind the fire), rising as it goes
    ctx.globalAlpha = al * 0.75;
    for (let j = 0; j < 9; j++) {
      const g = j / 9 * Math.PI * 2 + b.x * 0.01, pr = r * (0.38 + 0.12 * ((j * 7) % 3));
      ctx.fillStyle = sketch ? 'rgba(40,40,40,0.5)' : j % 2 ? '#4a3a36' : '#2e2624';
      ctx.beginPath(); ctx.arc(b.x + Math.cos(g) * r * 0.78, b.y + Math.sin(g) * r * 0.62 - k * 60, pr, 0, Math.PI * 2); ctx.fill();
    }
    // the fireball: red rim -> orange -> yellow -> a white-hot middle (it burns down from white to red as it goes)
    if (sketch) { ctx.globalAlpha = al; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); for (let j = 0; j <= 16; j++) { const g = j / 16 * Math.PI * 2, rr = r * (j % 2 ? 0.8 : 1); ctx.lineTo(b.x + Math.cos(g) * rr, b.y + Math.sin(g) * rr); } ctx.fill(); ctx.stroke(); }
    else {
      const hot = clamp(1 - k * 1.6, 0, 1), gr = ctx.createRadialGradient(b.x, b.y - r * 0.1, 0, b.x, b.y, r);
      gr.addColorStop(0, hot > 0.3 ? '#ffffff' : '#ffe27a'); gr.addColorStop(0.3, '#ffd23f'); gr.addColorStop(0.62, '#ff7a1a'); gr.addColorStop(0.88, '#d8262c'); gr.addColorStop(1, 'rgba(120,20,10,0)');
      ctx.globalAlpha = al; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * 0.35 * hot; ctx.fillStyle = '#ffb040';
      ctx.beginPath(); ctx.arc(b.x, b.y, r * 1.35, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
// WHERE IT CUTS: the height that lines up the MOST opponents (each one counts if they're within MZ.aim of the line). A tie
// goes to the line nearest the middle of the stage; nobody about = the middle of the stage. Kept on screen.
// lead = seconds ahead: it aims where they're GOING to be (someone in the air carries on rising / falls - and lands on the stage)
const mzLeadY = (t, lead) => {
  if (!lead || t.ground) return t.y;
  let y = t.y + (t.vy || 0) * lead + 0.5 * GRAVITY * lead * lead;
  if (t.y <= STAGE.y + 2 && t.x > stageL() && t.x < stageR()) y = Math.min(y, STAGE.y);   // (over the stage: they land on it)
  return y;
};
function mzAimY(f, lead = 0) {
  const mid = STAGE.y - 70, foes = fighters.filter(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.out && !t.dead && !t.minion);
  const Y = t => mzLeadY(t, lead) - 40;
  let best = mid, bestN = 0;
  for (const c of foes) {
    const y = Y(c), n = foes.filter(t => Math.abs(Y(t) - y) <= MZ.aim).length;
    if (n > bestN || (n === bestN && Math.abs(y - mid) < Math.abs(best - mid))) { best = y; bestN = n; }
  }
  if (bestN > 1) {                                                // (centre it on the group it's lining up)
    const grp = foes.filter(t => Math.abs(Y(t) - best) <= MZ.aim); best = grp.reduce((s, t) => s + Y(t), 0) / grp.length;
  }
  return clamp(best, BLAST.top + 220, STAGE.y + 120);
}
// where the giant horizontal blade's TIP is during the swing (sweeping left -> right through the middle of the stage)
// THE HORIZONTAL SWEEP: the blade swings round the Megazord on a FLAT CIRCLE at the cut's height - seen from the front that's
// a wide, squashed ellipse (radius R across, MZ.depth deep). phi = where the blade points on it: PI = out to its LEFT,
// PI/2 = straight at us (in FRONT of the stage), 0 = out to its RIGHT. Wound up behind it, then swept round the front.
const mzEase = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const mzR = () => (stageR() - stageL()) / 2 + 380;
function mzPhi(a) {
  const T = mzT(), w0 = T.s - 0.35;
  if (a.t < w0) return null;                                        // (still raised overhead - drawn on the body)
  if (a.t < T.s) return Math.PI + 0.85 * (1 - easeOut((a.t - w0) / 0.35));   // the WIND-UP: brought down and drawn back behind it, to its left
  if (a.t < T.s + MZ.swing) return Math.PI * (1 - mzEase((a.t - T.s) / MZ.swing));   // THE SWEEP: round the front, left to right
  return -0.12;                                                     // (held out to its right - the follow-through)
}
function stepMegazord(f, a, dt) {
  const T = mzT(); f.vx = f.vy = 0; f.invuln = Math.max(f.invuln || 0, 0.1);
  if (a.comeback) { f.x = a.cx; f.y = STAGE.y - 60; } else { f.x = a.x0; f.y = a.y0; }   // (he's IN the Megazord - kept safe where he was)
  a.cam = { x: a.cx, y: STAGE.y - 340, z: 0.6, speed: a.t < T.j ? 30 : 4 };
  const once = k => (a[k] ? false : (a[k] = true));
  if (a.t < T.k) { a.ph = 'cockpit'; for (let i = 0; i < 5; i++) if (a.t >= 0.12 + i * 0.22 && once('box' + i)) sfx.block(); if (a.t >= 1.45 && once('draw')) { sfx.whoosh(true); sfx.parry(); } return; }
  if (a.t < T.j) { a.ph = 'kanji'; if (once('kanji')) { sfx.clash(true); shake = Math.max(shake, 10); } return; }
  if (a.t < T.s) {
    a.ph = a.t < T.r ? 'rise' : 'charge';
    if (once('rise')) { sfx.slam(); sfx.huge ? sfx.huge() : sfx.slam(); }
    shake = Math.max(shake, a.ph === 'rise' ? 14 : 4 + 6 * clamp((a.t - T.r) / MZ.charge, 0, 1));
    if (a.ph === 'rise' && Math.random() < dt * 40) dust(a.cx + (Math.random() - 0.5) * 900, STAGE.y, 3, 2.5);
    a.freeze = a.t < T.s - MZ.free;                              // (the last moment before the swing: everyone's free - PERFECT BLOCK it)
    if (a.t >= T.s - 0.35) {                                      // (the wind-up brings the blade down to where it'll cut - and it FOLLOWS them: aimed where they'll be when it swings)
      const want = mzAimY(f, T.s - a.t + 0.15);
      a.cutY = a.cutY === undefined ? want : a.cutY + clamp(want - a.cutY, -MZ.track * dt, MZ.track * dt);
    }
    if (!a.freeze && once('tell')) { painTexts.push({ x: a.cx, y: STAGE.y - 330, t: 0.7, max: 0.7, text: 'SAMURAI SLASH!', big: true }); sfx.beam(0.8); sfx.parry(); }   // (+ the GLINT on the blade: the cue to PERFECT BLOCK)
    return;
  }
  if (a.t < T.s + MZ.swing) {                                    // THE SLASH: one HORIZONTAL cut, right through the middle of the stage
    a.ph = 'swing'; a.freeze = false;
    const k = (a.t - T.s) / MZ.swing;
    if (once('cut')) { a.cutT = time; a.cutY = a.cutY ?? mzAimY(f, 0.15); a.boomX = stageL() - 400; a.checked = new Set(); a.dodgeAt = new Map(); sfx.huge ? sfx.huge() : sfx.slam(); sfx.beam(1); shake = Math.max(shake, 20); }
    { const want = mzAimY(f, 0.08); a.cutY += clamp(want - a.cutY, -MZ.track * dt, MZ.track * dt); }   // (still following them through the swing - nobody drops out from under it)
    a.tipX = a.cx + mzR() * Math.cos(mzPhi(a));                     // (where the blade's tip is across the stage right now)
    const pw = powerOf(f) * (f.ultPower || 1);
    for (const t of fighters) {                                  // WIDE: everyone on (or over, or just under) the stage - cut the moment the blade reaches them
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.halo > 0 || a.checked.has(t)) continue;
      if (t.x > a.tipX || Math.abs(t.y - 40 - a.cutY) > MZ.band) continue;
      if (isIntangible(t)) {                                     // a Z vanish as it reaches them: the cut LINGERS a moment - only a long one gets through it
        if (!a.dodgeAt.has(t)) { a.dodgeAt.set(t, a.t); t.dodgedFlash = 0.35; }
        if (a.t - a.dodgeAt.get(t) > MZ.linger) a.checked.add(t);
        continue;
      }
      a.checked.add(t);
      if (t.shielding && t.shieldAge <= PARRY_WINDOW + 0.12 && parryRoll(t)) { a.parried.add(t); perfectBlockFx(t, t.x, t.y - 55); painTexts.push({ x: t.x, y: t.y - 150, t: 0.7, max: 0.7, text: 'PERFECT BLOCK!', big: true }); continue; }   // (PERFECT BLOCKED as it reached them: it splashes off)
      if (t.minion) { killMinion(t, true); continue; }
      t.action = null;
      ultHitCtx = true; knock(t, MZ.hit, 1, pw, t.x, t.y - 55); ultHitCtx = false;   // (carried on the way the blade's going)
      a.hitSet.add(t);
      impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: t.x, y: t.y - 55, ang: 0, all: false, focus: true, invert: true };
      hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 26); camPunch = 1;
      burst(t.x, t.y - 55, [MZ.glow, '#ffffff', MZ.red], 30, 0, Math.PI, 900, { grav: 0 }); sfx.clash(true); sfx.hit(1);
    }
    if (k >= 0.5 && once('mid')) { impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: a.cx, y: a.cutY, ang: 0, all: true, focus: true, invert: true }; shake = Math.max(shake, 34); }
    mzBooms(a);
    return;
  }
  if (a.cutT !== undefined) { a.tipX = Math.max(a.tipX || 0, stageR() + 520) + 2200 * dt; mzBooms(a); }   // (the blade carries on off the stage - the booms run on after it)
  if (a.t >= T.s + MZ.swing + MZ.boomAt && once('boom')) mzExplosion(f, a);   // THE EXPLOSION
  if (a.t < T.s + MZ.swing + MZ.after) { a.ph = 'after'; if (Math.random() < dt * 20) for (const t of a.hitSet) if (fighters.includes(t) && t.respawnTimer <= 0) burst(t.x, t.y - 50, ['#ffd23f', '#ff5a1a', '#ffffff'], 6, 0, Math.PI, 500, { grav: 0 }); return; }
  // DONE: back in the fight (the comeback: dropped back onto the middle of the stage)
  if (a.comeback) { Object.assign(f, { x: a.cx, y: STAGE.y, ground: true, onPlatform: null, respawnTimer: 0 }); f.invuln = Math.max(f.invuln || 0, 1.5); }
  burst(f.x, f.y - 50, [MZ.red, '#ffffff', MZ.gold], 30, 0, Math.PI, 500, { grav: 0 }); ring(f.x, f.y - 50);
  f.action = { type: 'land', t: 0, dur: 0.2 };
}
// ---- the MEGAZORD itself (world space, behind the stage) ----
// Built round its waist (0,0), up = -y, in "zord units" (x MZ.size). LAYERED like the real one: armoured legs with knee
// guards, a skirt of overlapping tasset plates, a sculpted chest over a black ribbed core and the gold disc, three-deep
// sode shoulder plates, a black kabuto with a flared neck guard, a silver face plate with burning eyes and the gold
// kuwagata crest - two banners on its back - and a GIANT katana: wrapped grip, oval guard, a long steel blade with a glowing
// edge line (hamon).
const MZ_SWORD = { pivot: [56, -86], from: 104, to: 360 };          // (shoulder pivot; the blade runs from..to along the arm)
function mzSwordTip(x, y, S, ang, r = MZ_SWORD.to) {                // a point along the blade (r) in world space
  const px = x + MZ_SWORD.pivot[0] * S, py = y + MZ_SWORD.pivot[1] * S;
  return { x: px - Math.sin(ang) * r * S, y: py + Math.cos(ang) * r * S, px, py };
}
function drawMegazordBody(x, y, S, swordAng, glowK, alpha, glint = 0, noArm = false) {
  const sk = sketch, ink = sk ? INK : '#140f12';
  ctx.save(); ctx.translate(x, y); ctx.scale(S, S); ctx.globalAlpha = alpha; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const LW = 1.6 / S * 1.6;
  // a plate: shaded top->bottom (light -> dark), inked edge
  const plate = (pts, c1, c2, stroke = ink, lw = LW) => {
    ctx.beginPath(); pts.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](px, py)); ctx.closePath();
    if (sk) ctx.fillStyle = '#ffffff';
    else if (c2) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; }
    else ctx.fillStyle = c1;
    ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const line = (pts, col = ink, lw = LW * 0.8) => { ctx.beginPath(); pts.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](px, py)); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); };
  const disc = (cx, cy, r, c1, c2) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); if (sk) ctx.fillStyle = '#ffffff'; else { const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; } ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = LW; ctx.stroke(); };
  const RED = ['#ff4a4a', '#9c1218'], RED2 = ['#e8323a', '#7a0c12'], BLK = ['#4a4652', '#16141a'], GLD = ['#ffe58a', '#b07a12'], STL = ['#f4f7fb', '#8e98a8'];
  if (!noArm && swordAng < -2.3) swordArm();                      // (raised up behind its head: BEHIND it)
  // BANNERS on its back (behind everything)
  for (const s of [-1, 1]) {
    line([[s * 22, -96], [s * 30, -205]], sk ? ink : '#2a2228', LW * 2.2);
    plate([[s * 30, -205], [s * 30 + s * 34, -200], [s * 30 + s * 30, -150], [s * 30, -156]], sk ? '#fff' : '#1e1a20', sk ? null : '#0c0a0e');
    plate([[s * 30, -195], [s * 30 + s * 26, -191], [s * 30 + s * 23, -165], [s * 30, -168]], RED[0], RED[1], null);
  }
  // LEGS (mostly behind the stage) - thighs, knee guards
  for (const s of [-1, 1]) {
    plate([[s * 10, 0], [s * 36, 0], [s * 40, 72], [s * 14, 72]], BLK[0], BLK[1]);
    plate([[s * 8, 30], [s * 42, 30], [s * 44, 52], [s * 6, 52]], RED[0], RED[1]);
    plate([[s * 12, 46], [s * 38, 46], [s * 34, 60], [s * 16, 60]], GLD[0], GLD[1]);
  }
  // the BACK ARM (left) - down at its side, a gauntlet and a fist
  plate([[-60, -88], [-44, -88], [-46, -40], [-62, -40]], BLK[0], BLK[1]);
  disc(-53, -44, 7, '#6a6672', '#1a181e');
  plate([[-64, -40], [-42, -40], [-44, -10], [-66, -10]], RED2[0], RED2[1]);
  plate([[-65, -18], [-43, -18], [-43, -12], [-65, -12]], GLD[0], GLD[1], null);
  plate([[-64, -10], [-44, -10], [-45, 4], [-63, 4]], BLK[0], BLK[1]);
  // TORSO: a black ribbed core...
  plate([[-36, -96], [36, -96], [30, -6], [-30, -6]], BLK[0], BLK[1]);
  for (let k = 0; k < 4; k++) line([[-22, -36 + k * 7], [22, -36 + k * 7]], sk ? ink : '#5c5866', LW * 0.7);
  // ...under a sculpted red chest plate (two halves, a centre ridge), gold-trimmed collar
  plate([[-44, -98], [-2, -98], [-2, -44], [-30, -40], [-40, -62]], RED[0], RED[1]);
  plate([[44, -98], [2, -98], [2, -44], [30, -40], [40, -62]], RED[0], RED[1]);
  line([[0, -98], [0, -42]], sk ? ink : '#5a0a10', LW * 1.2);
  plate([[-46, -100], [46, -100], [40, -90], [-40, -90]], GLD[0], GLD[1]);
  plate([[-16, -106], [16, -106], [14, -98], [-14, -98]], BLK[0], BLK[1]);           // (the neck)
  disc(0, -66, 17, GLD[0], GLD[1]); disc(0, -66, 11, RED[0], RED[1]);                // the chest disc
  if (!sk) { ctx.save(); ctx.fillStyle = '#ffd84a'; ctx.font = 'bold 14px "Yu Mincho", "MS Mincho", serif'; ctx.textAlign = 'center'; ctx.fillText('侍', 0, -61); ctx.restore(); }
  // the BELT and a SKIRT of tasset plates (three layers each side, overlapping)
  plate([[-34, -10], [34, -10], [34, 0], [-34, 0]], BLK[0], BLK[1]);
  disc(0, -5, 5, GLD[0], GLD[1]);
  for (const s of [-1, 1]) for (let k = 2; k >= 0; k--) {
    const ox = s * (8 + k * 9);
    plate([[ox, -2], [ox + s * 20, -2], [ox + s * 24, 26 - k * 3], [ox + s * 2, 28 - k * 3]], k % 2 ? RED2[0] : RED[0], k % 2 ? RED2[1] : RED[1]);
    line([[ox + s * 1, 22 - k * 3], [ox + s * 23, 20 - k * 3]], sk ? ink : GLD[1], LW);
  }
  // SODE: three-deep shoulder plates each side, gold rims
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const dy = k * 11, w = 38 + k * 4;
    plate([[s * 30, -104 + dy], [s * (30 + w), -98 + dy], [s * (34 + w), -80 + dy], [s * 38, -84 + dy]], k === 0 ? RED[0] : RED2[0], k === 0 ? RED[1] : RED2[1]);
    line([[s * (36), -86 + dy], [s * (33 + w), -82 + dy]], sk ? ink : GLD[0], LW * 1.3);
  }
  // HEAD: the neck guard (shikoro) flaring out, the black kabuto bowl with a gold rim, the silver face plate
  for (let k = 0; k < 3; k++) plate([[-22 - k * 5, -118 + k * 5], [22 + k * 5, -118 + k * 5], [26 + k * 6, -112 + k * 5], [-26 - k * 6, -112 + k * 5]], BLK[0], BLK[1]);
  plate([[-15, -104], [15, -104], [13, -126], [-13, -126]], STL[0], STL[1]);
  plate([[-11, -120], [11, -120], [10, -115], [-10, -115]], '#111', null, null);       // the visor slit
  if (!sk) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const ex of [-5, 5]) { const g = ctx.createRadialGradient(ex, -117.5, 0, ex, -117.5, 7); g.addColorStop(0, 'rgba(255,240,140,1)'); g.addColorStop(1, 'rgba(255,180,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, -117.5, 7, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  for (let k = 0; k < 3; k++) line([[-6, -110 + k * 3], [6, -110 + k * 3]], sk ? ink : '#6a7280', LW * 0.6);   // (the mouth vents)
  plate([[-22, -124], [22, -124], [18, -142], [0, -150], [-18, -142]], BLK[0], BLK[1]);
  plate([[-23, -126], [23, -126], [22, -122], [-22, -122]], GLD[0], GLD[1], null);
  // the KUWAGATA crest - two great gold horns and a red jewel
  plate([[-3, -142], [-34, -178], [-24, -182], [0, -152]], GLD[0], GLD[1]); plate([[3, -142], [34, -178], [24, -182], [0, -152]], GLD[0], GLD[1]);
  plate([[0, -158], [5, -150], [0, -142], [-5, -150]], '#ff3040', '#8a0010');
  if (!noArm && !(swordAng < -2.3)) swordArm();                   // (swung down: in FRONT of it)
  ctx.restore();
  function swordArm() {
  // THE SWORD ARM (right) - pivots at the shoulder; the giant katana along it
  ctx.save(); ctx.translate(MZ_SWORD.pivot[0], MZ_SWORD.pivot[1]); ctx.rotate(swordAng);
  plate([[-9, 0], [9, 0], [8, 40], [-8, 40]], BLK[0], BLK[1]); disc(0, 40, 7, '#6a6672', '#1a181e');
  plate([[-11, 42], [11, 42], [10, 68], [-10, 68]], RED2[0], RED2[1]); plate([[-11, 60], [11, 60], [11, 66], [-11, 66]], GLD[0], GLD[1], null);
  plate([[-12, 66], [12, 66], [12, 82], [-12, 82]], BLK[0], BLK[1]);                // the fist round the grip
  plate([[-4.5, 60], [4.5, 60], [4.5, 98], [-4.5, 98]], '#3a0e0c', '#1a0605');      // the grip...
  if (!sk) for (let k = 0; k < 6; k++) line([[-4.5, 84 + k * 2.5], [4.5, 86 + k * 2.5]], '#c8a060', LW * 0.6);   // ...diamond-wrapped
  ctx.beginPath(); ctx.ellipse(0, 100, 14, 4, 0, 0, Math.PI * 2); ctx.fillStyle = sk ? '#fff' : GLD[1]; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = LW; ctx.stroke();   // the oval tsuba
  const B = [[-6, 104], [6, 104], [5, MZ_SWORD.to - 30], [0, MZ_SWORD.to], [-5, MZ_SWORD.to - 30]];
  if (!sk && glowK > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = MZ.glow; ctx.shadowBlur = 40 * glowK; plate([[-9, 104], [9, 104], [8, MZ_SWORD.to - 26], [0, MZ_SWORD.to + 8], [-8, MZ_SWORD.to - 26]], `rgba(160,220,255,${0.55 * glowK})`, null, null); ctx.restore(); }
  plate(B, STL[0], STL[1]);                                                          // THE BLADE
  line([[2.5, 108], [2, MZ_SWORD.to - 34]], sk ? ink : `rgba(120,200,255,${0.5 + 0.5 * glowK})`, LW * 1.4);   // the hamon - the glowing edge line
  if (!sk && glint > 0) {                                           // THE GLINT: the tell - block NOW
    const gy = 104 + (MZ_SWORD.to - 104) * (1 - glint * 0.8);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffffff';
    const r = 26 * Math.sin(glint * Math.PI);
    ctx.beginPath(); ctx.moveTo(0, gy - r * 2.2); ctx.lineTo(r * 0.25, gy - r * 0.25); ctx.lineTo(r * 2.2, gy); ctx.lineTo(r * 0.25, gy + r * 0.25); ctx.lineTo(0, gy + r * 2.2); ctx.lineTo(-r * 0.25, gy + r * 0.25); ctx.lineTo(-r * 2.2, gy); ctx.lineTo(-r * 0.25, gy - r * 0.25); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  }
}
// the sword's angle at time t (raised -> the sweep -> held out)
const MZ_UP = -3.7, MZ_LEFT = 1.0, MZ_DOWN = -1.0;   // (raised behind its head -> held out low to its LEFT -> swept across to the RIGHT)
function mzSwordAng(a) {
  const T = mzT(), w0 = T.s - 0.3;
  if (a.t < w0) return MZ_UP + 0.06 * Math.sin(a.t * 3);
  if (a.t < T.s) { const k = easeOut((a.t - w0) / 0.3); return lerp(MZ_UP, MZ_LEFT - 2 * Math.PI, k); }   // (brought down over to its left - the wind-up; -5.28 is the same as 1.0, the short way round)
  if (a.t < T.s + MZ.swing) { const k = (a.t - T.s) / MZ.swing; return lerp(MZ_LEFT, MZ_DOWN, k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); }
  return MZ_DOWN;
}
function mzPos(a) {
  const T = mzT(), rise = a.t < T.r ? easeOut(clamp((a.t - T.j) / MZ.rise, 0, 1)) : 1;
  return { x: a.cx, y: STAGE.y + MZ.drop + (1 - rise) * 560 };
}
// Some stages are covered in big scenery (the SKYSCRAPER's tower, the GLACIER's mountains, the ship's sails, the palace...):
// standing behind ALL of it hid the whole Megazord - all you saw was its arm and sword. On those it stands in front of the
// scenery instead: the floor still hides its legs, and the platforms are drawn back over it so you can see where to stand.
const mzInFront = () => !sketch && !!(stageDef.tower || stageDef.arctic || stageDef.ship || stageDef.chamber || stageDef.ring || stageDef.pit);
function drawMegazordOverScenery() {
  const f = fighters.find(q => q.action && q.action.type === 'mzUlt'); if (!f || f.action.t < mzT().j) return;
  const vb = viewBounds();
  ctx.save(); ctx.beginPath(); ctx.rect(vb.l - 80, vb.t - 80, vb.r - vb.l + 160, STAGE.y - vb.t + 80); ctx.clip();
  drawMegazordBack();
  ctx.restore();
  for (const p of PLATFORMS) {
    ctx.fillStyle = '#17141f'; ctx.fillRect(p.x - 2, p.y - 2, p.w + 4, 15);
    ctx.fillStyle = '#4c4658'; ctx.fillRect(p.x, p.y, p.w, 11);
    ctx.fillStyle = '#d9d3e6'; ctx.fillRect(p.x, p.y, p.w, 3);
  }
}
function drawMegazordBack() {
  const f = fighters.find(q => q.action && q.action.type === 'mzUlt'); if (!f) return;
  const a = f.action, T = mzT(); if (a.t < T.j) return;
  const S = MZ.size, M = mzPos(a);
  const fade = a.ph === 'after' ? 1 - clamp((a.t - T.s - MZ.swing - 0.7) / (MZ.after - 0.7), 0, 1) : 1;
  const glowK = a.t < T.r ? 0 : clamp((a.t - T.r) / MZ.charge, 0, 1);
  const glint = a.t >= T.s - MZ.free && a.t < T.s - MZ.free + 0.3 ? (a.t - (T.s - MZ.free)) / 0.3 : 0;
  if (!sketch) { const vb = viewBounds(); ctx.fillStyle = `rgba(8,4,18,${0.42 * fade})`; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120); }   // (the world dims round it)
  const phi = mzPhi(a);
  drawMegazordBody(M.x, M.y, S, mzSwordAng(a), glowK, 0.97 * fade, glint, phi !== null);   // (the sweep's begun: the arm + sword are drawn by drawMzArm)
  if (phi !== null && Math.sin(phi) < 0) drawMzArm(a, phi, M, fade);   // (wound up BEHIND it: behind the stage too)
}
// the GIANT HORIZONTAL BLADE: a steel katana as long as half the stage, edge glowing, sweeping across at the middle of it
// THE SWORD ARM in the sweep: from its shoulder down to the hand at the cut's height, and the GIANT KATANA out from the hand
// along the circle to its tip - in the Megazord's own hand the whole time
function drawMzArm(a, phi, M, al = 1) {
  const S = MZ.size, R = mzR(), cy = a.cutY !== undefined ? a.cutY : STAGE.y - 70, c = Math.cos(phi), sn = Math.sin(phi), sk = sketch;
  const sh = { x: M.x + MZ_SWORD.pivot[0] * S, y: M.y + MZ_SWORD.pivot[1] * S };
  const hand = { x: M.x + 78 * S * c, y: cy + 22 * S * sn - 6 * S };            // (the hand, out at the cut's height)
  const elbow = { x: lerp(sh.x, hand.x, 0.5) + 26 * S * Math.sign(c || 1), y: lerp(sh.y, hand.y, 0.5) - 8 * S };
  const tip = { x: M.x + R * c, y: cy + MZ.depth * sn };
  const near = Math.max(0, sn);                                     // (swinging toward us: a touch thicker - it's closer)
  ctx.save(); ctx.globalAlpha = al; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const seg = (p, q, w, col, edge) => { ctx.strokeStyle = sk ? INK : edge; ctx.lineWidth = w + 6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.strokeStyle = sk ? '#ffffff' : col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
  // THE BLADE: from the guard to the tip - steel, a glowing edge line, the long point
  const dx = tip.x - hand.x, dy = tip.y - hand.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, px = -uy, py = ux;
  const bw = (16 + 10 * near) * S / 4.3;
  if (!sk) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(150,215,255,0.45)'; ctx.lineWidth = bw * 3.2; ctx.beginPath(); ctx.moveTo(hand.x + ux * 20, hand.y + uy * 20); ctx.lineTo(tip.x, tip.y); ctx.stroke(); ctx.restore(); }
  ctx.beginPath();
  ctx.moveTo(hand.x + ux * 18 + px * bw / 2, hand.y + uy * 18 + py * bw / 2);
  ctx.lineTo(tip.x - ux * 90 + px * bw / 2, tip.y - uy * 90 + py * bw / 2);
  ctx.quadraticCurveTo(tip.x - ux * 15 + px * bw / 2, tip.y - uy * 15 + py * bw / 2, tip.x, tip.y);
  ctx.lineTo(hand.x + ux * 18 - px * bw / 2, hand.y + uy * 18 - py * bw / 2); ctx.closePath();
  if (sk) ctx.fillStyle = '#ffffff'; else { const g = ctx.createLinearGradient(hand.x + px * bw, hand.y + py * bw, hand.x - px * bw, hand.y - py * bw); g.addColorStop(0, '#f6f9fd'); g.addColorStop(0.55, '#c9d3e0'); g.addColorStop(1, '#7e8a9c'); ctx.fillStyle = g; }
  ctx.fill(); ctx.strokeStyle = sk ? INK : '#262b36'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = sk ? MARKERS[1] : 'rgba(120,200,255,0.95)'; ctx.lineWidth = 3;      // the hamon
  ctx.beginPath(); ctx.moveTo(hand.x + ux * 30 - px * bw * 0.2, hand.y + uy * 30 - py * bw * 0.2); ctx.lineTo(tip.x - ux * 100 - px * bw * 0.2, tip.y - uy * 100 - py * bw * 0.2); ctx.stroke();
  // the oval guard at the hand
  ctx.fillStyle = sk ? '#ffffff' : '#b07a12'; ctx.beginPath(); ctx.ellipse(hand.x + ux * 16, hand.y + uy * 16, 7 * S, 18 * S / 4.3 * 3, Math.atan2(uy, ux), 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = sk ? INK : '#3a2a08'; ctx.lineWidth = 2; ctx.stroke();
  // THE ARM: upper arm (black mech) and the red forearm guard, the fist round the grip
  seg(sh, elbow, 17 * S, '#2e2a34', '#120f16');
  ctx.fillStyle = sk ? '#ffffff' : '#5a5664'; ctx.beginPath(); ctx.arc(elbow.x, elbow.y, 8 * S, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = sk ? INK : '#120f16'; ctx.lineWidth = 3; ctx.stroke();
  seg(elbow, hand, 20 * S, '#c8202a', '#5a0a10');
  if (!sk) { ctx.strokeStyle = '#e8b73a'; ctx.lineWidth = 5 * S; ctx.lineCap = 'butt'; const k = 0.78; ctx.beginPath(); ctx.moveTo(lerp(elbow.x, hand.x, k), lerp(elbow.y, hand.y, k) - 0.01); ctx.lineTo(lerp(elbow.x, hand.x, k + 0.06), lerp(elbow.y, hand.y, k + 0.06)); ctx.stroke(); ctx.lineCap = 'round'; }
  ctx.fillStyle = sk ? '#ffffff' : '#2a2630'; ctx.beginPath(); ctx.arc(hand.x, hand.y, 12 * S, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = sk ? INK : '#0e0c10'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
// (IN FRONT of everyone) THE SWEEP: its trail - an arc of light round the FRONT of the circle the blade's swinging on (from
// where it started, out at its left, round to where the blade is now), flaring as the blade finishes - and the arm + sword
function drawMegazordFront() {
  const f = fighters.find(q => q.action && q.action.type === 'mzUlt'); if (!f) return;
  const a = f.action, T = mzT(), phi = mzPhi(a); if (phi === null) return;
  const M = mzPos(a), R = mzR(), cy = a.cutY !== undefined ? a.cutY : STAGE.y - 70;
  const fade = a.ph === 'after' ? 1 - clamp((a.t - T.s - MZ.swing - 0.7) / (MZ.after - 0.7), 0, 1) : 1;
  if (a.t >= T.s) {                                                 // THE TRAIL (once the sweep's on)
    const end = Math.PI, start = Math.max(0, Math.min(Math.PI, phi));
    const after = Math.max(0, a.t - T.s - MZ.swing), al = after > 0 ? Math.max(0, 1 - after / 0.8) : 1, flare = after > 0 ? 1 + 1.6 * Math.max(0, 1 - after / 0.3) : 1;
    if (end > start + 0.01 && al > 0) {
      ctx.save(); if (!sketch) ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const [col, w, a0] of (sketch ? [[MARKERS[1], 20, 0.5], ['#ffffff', 7, 1]] : [['rgba(70,150,255,1)', 70, 0.28], ['rgba(160,220,255,1)', 32, 0.55], ['rgba(255,255,255,1)', 9, 1]])) {
        ctx.globalAlpha = a0 * al; ctx.strokeStyle = col; ctx.lineWidth = w * flare;
        ctx.beginPath(); ctx.ellipse(M.x, cy, R, MZ.depth, 0, start, end, false); ctx.stroke();
      }
      // streaks peeling back off the leading edge
      if (!sketch && a.t < T.s + MZ.swing) for (let k = 0; k < 10; k++) {
        const q = Math.min(Math.PI, start + 0.04 + hash(k * 2.7) * 0.5), x = M.x + R * Math.cos(q), y = cy + MZ.depth * Math.sin(q) + (hash(k + 5) - 0.5) * 40;
        ctx.globalAlpha = 0.5; ctx.fillStyle = '#e6f6ff'; ctx.fillRect(x - 120 - 180 * hash(k + 1), y, 120 + 180 * hash(k + 1), 2 + 2 * hash(k + 3));
      }
      ctx.restore();
    }
  }
  if (Math.sin(phi) >= 0) drawMzArm(a, phi, M, fade);              // (sweeping round the FRONT: in front of everyone)
}
// ---- THE COCKPIT (screen space, over everything): five boxes at once ----
// the Ranger suit look - SEVON'S OWN BLUE RANGER skin (whatever skin he's fighting in, the cockpit shows him as a Ranger)
function mzRangerLook() {
  const list = altList('SEVON'), i = list.findIndex(A => A.name === 'BLUE RANGER');
  return i >= 0 ? lookFor('SEVON', i + 1) : { ...CHARACTERS.SEVON.look, body: '#1f55d6', haori: false, flameHair: false, ranger: true };
}
function drawMegazordCockpit(f) {
  const a = f.action, t = a.t, T = mzT();
  const c = sctx;
  c.save();
  c.fillStyle = '#0b0b10'; c.fillRect(-OX, -OY, SW, SH);
  // boxes: the big middle one (Sevon) + four round it - each slams in, in turn
  const BX = [{ x: 40, y: 40, w: 380, h: 300, r: 0 }, { x: W - 420, y: 40, w: 380, h: 300, r: 1 }, { x: 40, y: H - 340, w: 380, h: 300, r: 2 }, { x: W - 420, y: H - 340, w: 380, h: 300, r: 3 }];
  const mid = { x: W / 2 - 250, y: H / 2 - 200, w: 500, h: 400 };
  const kanji = a.ph === 'kanji';
  const drawBox = (b, col, k, who) => {
    if (k <= 0) return;
    const s = 0.6 + 0.4 * easeOut(Math.min(1, k)), cx = b.x + b.w / 2, cy = b.y + b.h / 2, w = b.w * s, h = b.h * s;
    c.save(); c.globalAlpha = Math.min(1, k * 1.5);
    c.beginPath(); c.rect(cx - w / 2, cy - h / 2, w, h); c.clip();
    const g = c.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);   // the cockpit: grey panels, light streaks
    g.addColorStop(0, '#3a3c44'); g.addColorStop(0.5, '#7c7f88'); g.addColorStop(1, '#2a2b31'); c.fillStyle = g; c.fillRect(cx - w / 2, cy - h / 2, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 10;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(cx, cy + h * 0.9, w * (0.35 + 0.18 * i), Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    // the Ranger: in the FULL RANGER SUIT (the one Sevon's Blue Ranger skin wears), drawn big - a samurai stance with the
    // katana held ready, then on the draw: the blade raised high in both hands
    const drawn = t >= 1.45 || kanji;
    const P = drawn ? pose({ lean: -0.12, bob: -6, armA: [2.75, 0.35], armB: [2.45, 0.55], legA: [0.75, 0.6], legB: [-0.7, 0.35], sw: 3.0 })
                    : pose({ lean: 0.18, bob: -12, armA: [0.95, -1.1], armB: [0.7, -1.3], legA: [0.85, 0.75], legB: [-0.75, 0.3], sw: 2.3 });
    const fx = cx + (who ? 0 : 0), fy = cy + h * 0.44, sc = h / 128;
    const keepCtx = ctx, keepSk = sketch; ctx = c; sketch = false;
    const RL = mzRangerLook(), look = who ? RL : { ...RL, body: col }, bodyC = look.body;
    const base = who ? figureOf(who) : { vx: 0, vy: 0, squash: 0, ink: '#1b1b1b', transformed: false };
    drawFigure({ ...base, x: fx, y: fy, vx: 0, vy: 0, face: 1, pose: P, look, color: bodyC, sizeMul: sc / ((look.scale) || 1), transformed: false, noScythe: false }, { outline: 0 });
    ctx = keepCtx; sketch = keepSk;
    c.restore();
    c.save(); c.globalAlpha = Math.min(1, k * 1.5); c.strokeStyle = col; c.lineWidth = 8; c.strokeRect(cx - w / 2, cy - h / 2, w, h); c.restore();   // the coloured frame
  };
  MZ.rangers.forEach((R, i) => drawBox(BX[i], R.c, (t - 0.12 - i * 0.22) / 0.2, null));
  drawBox(mid, MZ.red, (t - 1.0) / 0.25, f);                       // SEVON - the big one in the middle, last
  if (t >= 1.45) { c.globalAlpha = clamp((t - 1.45) / 0.3, 0, 1); text('SAMURAI MEGAZORD', W / 2, H - 22, 22, '#ffd23f', 'center'); c.globalAlpha = 1; }
  if (kanji) {                                                     // 斬 - SLASH
    const k = (t - T.k) / MZ.kanji;
    c.fillStyle = `rgba(200,20,20,${0.55 * (1 - k * 0.5)})`; c.fillRect(-OX, -OY, SW, SH);
    c.save(); c.translate(W / 2, H / 2 + 60); c.scale(1 + 0.2 * k, 1 + 0.2 * k);
    c.font = 'bold 300px "Yu Mincho", "MS Mincho", "Noto Serif JP", serif'; c.textAlign = 'center';
    c.lineWidth = 14; c.strokeStyle = '#ffd23f'; c.strokeText('斬', 0, 0); c.fillStyle = '#c8101a'; c.fillText('斬', 0, 0);
    c.restore();
  }
  c.restore();
}
// ---------------- COLBY: GRAB ULTIMATE - HAKAI (Beerus erases Zamasu, Dragon Ball Super) ----------------
// ULT while he has hold of someone. The whole match stops to watch - cut down to JUST the soundbite: "HAKAI" and the
// blast (sounds/battle/colby-hakai.mp4, 0:18.2 - 0:21.8), seconds in:
//   0 - 0.45    he grabs them - and the OPEN PALM comes up in front of their face
//   0.45 - 1.2  close up on his eyes, glowing violet: "HAKAI."
//   1.2 - 1.5   the ball of HAKAI in his palm - INTO them on the boom (0:19.7): swallowed in violet light
//   1.6 - 2.6   they come apart - from the feet up, into drifting violet motes...
//   2.6 - 3.6   ...the motes drift away, and he stands there, calm, hands behind his back.
// It takes the STOCK of anyone already at HAKAI.kill% or more. Anyone below it RESISTS: the erasing stops at their feet,
// they flicker back - and the Hakai BLOWS them away instead (decent knockback), and the scene ends there.
const HAKAI = { kill: 215, len: 3.6, hold: 0.15, palm: 0.45, eyes: 1.2, orb: 1.5, erase: 2.6, drift: 3.0,
                gather: 0.2, push: 0.1,                                // (orb: gathers for 0.2s, then is pushed into them on the boom)
                eyesIn: 0.08, eyesFade: 0.2, dis: 1.0,                 // (the eye glow comes on / how long the erasing takes)
                resistAt: 1.9, launchAt: 2.2, endEarly: 2.7,          // (below the kill %: they shake it off, and are launched)
                hit: { dmg: 18, base: 380, growth: 3.6, angle: 40, ultFinal: true, xray: 'SKULL' },   // (below the kill %: DECENT knockback - not a KO move)
                src: 'sounds/battle/colby-hakai.mp4', from: 18.2, vol: 1.0,
                purple: '#b45cff', violet: '#7a2cff', glow: '#f2d8ff' };
const HAKAI_POSE = {
  hold:  pose({ lean: 0.08, bob: -4, armA: [1.45, -0.15], armB: [0.2, -0.5], legA: [0.45, 0.3], legB: [-0.45, 0.3] }),   // holding them up by the collar
  palm:  pose({ lean: 0.04, bob: -4, armA: [1.68, 0.02], armB: [0.15, -0.4], legA: [0.45, 0.3], legB: [-0.45, 0.3] }),   // open palm, at their face
  calm:  pose({ lean: -0.06, bob: -2, armA: [-0.45, 0.9], armB: [-0.55, 0.8], legA: [0.3, 0.2], legB: [-0.3, 0.2] }),    // hands behind his back
  vHeld: pose({ lean: -0.3, bob: 2, armA: [2.3, -0.6], armB: [1.9, -0.4], legA: [0.25, 0.2], legB: [-0.15, 0.25] }),     // them: held, struggling
  vFear: pose({ lean: -0.4, bob: 0, armA: [2.6, -0.3], armB: [2.2, -0.6], legA: [0.2, 0.1], legB: [-0.2, 0.15] }),
};
function playHakaiSong(f) {
  stopHakaiSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(HAKAI.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(HAKAI.vol * settings.master * settings.music * 1.6, 0, 1);
  try { el.currentTime = HAKAI.from; } catch (e) {}
  el.addEventListener('loadedmetadata', () => { if (el.currentTime < HAKAI.from - 0.5) el.currentTime = HAKAI.from; }, { once: true });
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.hkSong = h;
  return h;
}
function stopHakaiSong(f, fade = 0) {
  const h = f && f.hkSong; if (!h) return; f.hkSong = null;
  const el = h.el; if (!el) return;
  if (!fade) { try { el.pause(); } catch (e) {} return; }
  const v0 = el.volume, t0 = performance.now(), ms = fade * 1000;
  const step = () => { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { try { el.pause(); } catch (e) {} return; } el.volume = Math.max(0, v0 * k); requestAnimationFrame(step); }; step();
}
function startHakai(f, v) {
  f.ultPower = 0.5 + 0.5 * clamp((f.ult || 0) / ULT_MAX, 0, 1); f.ult = 0;
  f.ultBuf = 0; f.atkBuf = f.spcBuf = f.grabBuf = 0; f.shielding = false; f.ultNerfT = ULT_NERF.time;
  f.vx = f.vy = v.vx = v.vy = 0; v.shielding = false;
  const vx = f.x + f.face * 62, vy = f.y;
  f.action = { type: 'hakai', t: 0, songT: 0, victim: v, kill: (v.damage || 0) >= (ultBallMode() ? UB_ULT.hakaiKill : HAKAI.kill), fx: f.x, fy: f.y, vx, vy, motes: [], ev: new Set(), pose: HAKAI_POSE.hold, cam: { x: (f.x + vx) / 2, y: f.y - 70, z: 1.7, speed: 6 } };
  v.action = { type: 'hakaiVictim', t: 0, by: f, pose: HAKAI_POSE.vHeld };
  ultBanner = { t: 1.3, name: 'HAKAI', color: HAKAI.purple, who: f };
  hitstop = Math.max(hitstop, 0.15); shake = Math.max(shake, 6);
  playHakaiSong(f);
}
function stepHakai(f, a, dt) {
  a.songT += dt / uiRealRate();
  { const h = f.hkSong; if (h && h.el && !h.el.paused && !netActive()) { const ct = h.el.currentTime - HAKAI.from; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; } }   // (offline: locked to the clip)
  const H = HAKAI, T = a.songT, v = a.victim, F = f.face, ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  Object.assign(f, { x: a.fx, y: a.fy, vx: 0, vy: 0 });
  const vAlive = v && fighters.includes(v) && v.respawnTimer <= 0;
  if (vAlive && !a.launched) { Object.assign(v, { x: a.vx, y: a.vy, vx: 0, vy: 0 }); if (!v.action || v.action.type !== 'hakaiVictim') v.action = { type: 'hakaiVictim', t: 0, by: f, pose: HAKAI_POSE.vHeld }; }
  const head = onePunchBody(f, HAKAI_POSE.palm).head, hand = titleHand({ x: f.x, y: f.y, s: 1, face: F }, HAKAI_POSE.palm, f.look || {}, 'a');
  a.hand = { x: hand.x + F * 6, y: hand.y };
  // THE SHOTS (the camera) and his pose
  if (T < H.hold) { a.pose = HAKAI_POSE.hold; a.cam = { x: (f.x + a.vx) / 2, y: f.y - 70, z: 1.7, speed: 14 }; }
  else if (T < H.palm) { a.pose = HAKAI_POSE.palm; a.cam = { x: (f.x + a.vx) / 2 + F * 15, y: f.y - 90, z: 2.3, speed: 14 }; if (ev('palm')) sfx.whoosh(false); }
  else if (T < H.eyes) { a.pose = HAKAI_POSE.palm; a.cam = { x: head.x, y: head.y + 4, z: 3.2, speed: 20 }; a.eyes = clamp((T - H.palm - H.eyesIn) / H.eyesFade, 0, 1); if (a.eyes > 0 && ev('eyes')) { sfx.parry(); shake = Math.max(shake, 4); } }
  else if (T < H.orb) { a.pose = HAKAI_POSE.palm; a.cam = { x: (f.x + a.vx) / 2, y: f.y - 75, z: 2.0, speed: 18 }; }
  else if (T < H.erase) { a.pose = HAKAI_POSE.palm; a.cam = { x: a.vx, y: a.vy - 60, z: 2.3, speed: 10 }; }
  else if (T < H.drift) { a.pose = HAKAI_POSE.palm; a.cam = { x: a.hand.x, y: a.hand.y - 10, z: 2.1, speed: 8 }; }
  else { a.pose = HAKAI_POSE.calm; a.cam = { x: f.x + F * 40, y: f.y - 80, z: 1.1, speed: 6 }; }
  if (vAlive && v.action && v.action.type === 'hakaiVictim') v.action.pose = T < H.palm ? HAKAI_POSE.vHeld : HAKAI_POSE.vFear;
  // THE HAKAI BALL: gathers in his palm... and goes INTO them
  if (T >= H.eyes && T < H.orb) {
    const k = clamp((T - H.eyes) / H.gather, 0, 1), p = clamp((T - H.eyes - H.gather) / H.push, 0, 1);
    a.orb = { x: lerp(a.hand.x + F * 14, a.vx, easeOut(p)), y: lerp(a.hand.y, a.vy - 60, easeOut(p)), r: 4 + 22 * easeOut(k) * (1 - 0.3 * p) };
    if (Math.random() < dt * 60) { const an = Math.random() * Math.PI * 2, d = 40 + Math.random() * 30; particles.push({ x: a.orb.x + Math.cos(an) * d, y: a.orb.y + Math.sin(an) * d, vx: -Math.cos(an) * d * 4, vy: -Math.sin(an) * d * 4, life: 0.25, max: 0.25, size: 2, color: Math.random() < 0.5 ? HAKAI.purple : HAKAI.glow, type: 'bit', grav: 0 }); }
    if (p >= 1 && ev('engulf')) {                                  // IN: they're swallowed in violet light
      impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: a.vx, y: a.vy - 60, ang: 0, all: true, focus: true, invert: true };
      shake = Math.max(shake, 14); hitstop = Math.max(hitstop, 0.08); sfx.huge ? sfx.huge() : sfx.slam(); sfx.beam(0.6);
      if (vAlive) { v.damage += 8 * (f.ultPower || 1) * powerOf(f); v.hitFlash = 0.2; }
      for (let q = 0; q < 3; q++) auraWaves.push({ x: a.vx, y: a.vy - 60, t: -q * 0.06, dur: 0.5, max: 70 + 40 * q, color: q === 1 ? '#ffffff' : HAKAI.purple });
    }
  } else a.orb = null;
  a.engulf = T >= H.eyes + H.gather + H.push && T < H.drift ? 1 : 0;
  // THE ERASING: from the feet up, into violet motes (a.dis = how much of them is gone, 0..1)
  if (T >= H.orb) {
    const stopAt = a.kill ? 1 : 0.18;
    a.dis = Math.min(stopAt, clamp((T - H.orb) / H.dis, 0, 1));
    if (vAlive && !a.launched && Math.random() < dt * (a.kill ? 200 : 80)) {
      const hh = hurtH(v), yl = a.vy - hh * a.dis;
      for (let q = 0; q < 2; q++) a.motes.push({ x: a.vx + (Math.random() - 0.5) * 34, y: yl + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 30 + F * 10, vy: -20 - Math.random() * 50, t: 0, life: 2.5 + Math.random() * 2, r: 1.5 + Math.random() * 2.5 });
    }
    if (a.kill && T >= H.erase && ev('gone')) { a.gone = true; sfx.parry(); }
  }
  for (const m of a.motes) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vy -= 6 * dt; m.vx += F * 8 * dt; }   // (drifting up and away past his hand)
  a.motes = a.motes.filter(m => m.t < m.life);
  // BELOW THE KILL %: they RESIST - it stops at their feet, they flicker back... and it BLOWS them away
  if (!a.kill && vAlive) {
    if (T >= H.resistAt && ev('resist')) { painTexts.push({ x: a.vx, y: a.vy - 160, t: 0.8, max: 0.8, text: 'RESISTED!', big: true }); sfx.clash(true); shake = Math.max(shake, 10); }
    if (T >= H.launchAt && ev('launch')) {
      a.launched = true; v.action = null; a.dis = 0;
      ultHitCtx = true; knock(v, H.hit, F, (f.ultPower || 1) * powerOf(f), v.x, v.y - 55); ultHitCtx = false;
      impactFrame = Math.max(impactFrame, 0.16); impactAt = { x: v.x, y: v.y - 55, ang: 0, all: true, focus: true, invert: true };
      shake = Math.max(shake, 26); camPunch = 1; hitstop = Math.max(hitstop, 0.12);
      burst(v.x, v.y - 55, [HAKAI.purple, HAKAI.glow, '#ffffff'], 50, F > 0 ? 0 : Math.PI, 0.8, 1100, { grav: 0 }); sfx.huge ? sfx.huge() : sfx.slam(); sfx.hit(1);
    }
    if (T >= H.endEarly) return hakaiEnd(f, a, 0.8);
  }
  if (T >= H.len) return hakaiEnd(f, a, 0.4);
}
function hakaiEnd(f, a, fade) {
  const v = a.victim;
  stopHakaiSong(f, fade);
  if (a.kill && v && fighters.includes(v) && v.respawnTimer <= 0) {   // ERASED: the stock is gone (off the edge of everything)
    v.action = null; v.x = BLAST.right + 400; v.y = STAGE.y - 200; v.vx = v.vy = 0; v.lastHitBy = f; v.lastHitAt = time;
  }
  f.action = { type: 'land', t: 0, dur: 0.3 };
  if (f.transformed) { endTransform(f); f.ult = 0; }
}
// (drawn IN FRONT) the violet world, his eyes, the Hakai ball, the victim coming apart, and the motes
function drawHakai() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'hakai') continue;
    const T = a.songT, H = HAKAI, v = a.victim, F = f.face;
    if (a.eyes > 0 && T < H.eyes) {                                  // HIS EYES - violet
      const B = onePunchBody(f, a.pose), r = 2.2 * B.S;
      for (const d of [-1, 1]) {
        const ex = B.head.x + F * (3.5 + d * 3.2) * B.S, ey = B.head.y - 1.5 * B.S;
        ctx.save();
        if (!sketch) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 5 * a.eyes); g.addColorStop(0, 'rgba(240,210,255,0.95)'); g.addColorStop(1, 'rgba(150,60,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, r * 5 * a.eyes, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = sketch ? MARKERS[4] : H.purple; ctx.beginPath(); ctx.ellipse(ex, ey, r * 1.3 * a.eyes, r * 0.55 * a.eyes, 0, 0, Math.PI * 2); ctx.fill();   // (narrowed)
        ctx.restore();
      }
    }
    if (a.orb) {                                                      // THE HAKAI BALL
      const o = a.orb, R = o.r * (1 + 0.08 * Math.sin(time * 30));
      ctx.save();
      if (!sketch) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, R * 2.6); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.3, 'rgba(190,110,255,0.85)'); g.addColorStop(1, 'rgba(120,40,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, R * 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = sketch ? '#ffffff' : H.glow; ctx.beginPath(); ctx.arc(o.x, o.y, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sketch ? MARKERS[4] : H.violet; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { const a0 = time * 10 + k * 2.1; ctx.beginPath(); ctx.arc(o.x, o.y, R * (0.5 + 0.18 * k), a0, a0 + 2.2); ctx.stroke(); }
      ctx.restore();
    }
    // THEM: swallowed in violet light, coming apart from the feet up (drawn here - see drawFighter)
    if (v && fighters.includes(v) && v.respawnTimer <= 0 && v.action && v.action.type === 'hakaiVictim' && !a.gone) {
      const hh = hurtH(v), dis = a.dis || 0, cut = v.y - hh * dis - (dis > 0 ? 6 : 0);
      ctx.save();
      ctx.beginPath(); ctx.rect(v.x - 400, v.y - 600, 800, cut - (v.y - 600) + (dis > 0 ? 0 : 400)); ctx.clip();   // (only what's still THERE)
      const fig = figureOf(v);
      if (a.engulf) { drawFigure(fig, { tint: sketch ? '#9a7ab8' : '#e8d4ff', alpha: 0.95 }); if (!sketch) { ctx.globalCompositeOperation = 'lighter'; drawFigure(fig, { tint: H.purple, alpha: 0.35 + 0.2 * Math.sin(time * 20), outline: 6 }); } }
      else drawFigure(fig);
      ctx.restore();
      if (a.engulf && !sketch) {                                      // the violet glow round them
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(v.x, v.y - hh / 2, 6, v.x, v.y - hh / 2, hh); g.addColorStop(0, 'rgba(200,140,255,0.45)'); g.addColorStop(1, 'rgba(120,40,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.x, v.y - hh / 2, hh, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    // the MOTES - what's left of them, drifting away
    ctx.save(); if (!sketch) ctx.globalCompositeOperation = 'lighter';
    for (const m of a.motes) { const al = Math.min(1, m.t / 0.2) * (1 - m.t / m.life); ctx.globalAlpha = al; ctx.fillStyle = sketch ? MARKERS[4] : (m.r > 3 ? H.glow : H.purple); ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
// (drawn BEHIND everyone) the world going dim violet while the Hakai's in them
function drawHakaiBack() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'hakai') continue;
    const T = a.songT, k = T < HAKAI.eyes ? 0 : T < HAKAI.eyes + 0.15 ? (T - HAKAI.eyes) / 0.15 : T < HAKAI.drift ? 1 : Math.max(0, 1 - (T - HAKAI.drift) / 0.5);
    if (k <= 0) continue;
    const vb = viewBounds(); ctx.fillStyle = sketch ? `rgba(150,90,200,${0.12 * k})` : `rgba(20,6,40,${0.55 * k})`; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120);
  }
}
// AIDEN'S TAUNTS - three little skits (see HEEL_TAUNT / heelTauntStep / drawHeelTauntProps):
//   UP   : RUM BARREL - hops up onto a barrel of rum, lights a cigar... puffs - and the smoke pours straight out of his
//          ribcage (he's a SKELETON). Realises, hops down, flicks the cigar at the barrel: KA-BOOM.
//   SIDE : ANCHOR SALUTE - slams a ship's anchor into the deck beside him and throws a sharp salute: "SHOW ME YER MOVES!"
//   DOWN : FALLING APART - a huge four-arm flex with a big hearty "HAR HAR HAR!"... then he collapses into a pile of
//          bones, and they rattle and clatter back together.
CHARACTERS.AIDEN.taunts = { 1: '', 2: '', 3: '' };
CHARACTERS.AIDEN.tauntDur = { 1: 2.45, 2: 1.6, 3: 2.8 };
const HEEL_TAUNT = {
  barrel: { up: 0.2, onTop: 0.5, light: 0.9, puff: 1.25, realize: 1.5, hopOff: 1.75, toss: 1.95, boom: 2.12, h: 44 },
  anchor: { slam: 0.3, salute: 0.42 },
  bones: { flexEnd: 0.95, fall: 1.25, pile: 1.75, back: 2.25 },
};
CHARACTERS.AIDEN.tauntStep = heelTauntStep;
function heelTauntStep(f, a, dt) {
  const T = a.t, F = a.face0, once = k => !(a.ev || (a.ev = new Set())).has(k) && a.ev.add(k);
  f.face = F; f.vx = 0;
  if (a.kind === 1) {                                              // ---- RUM BARREL ----
    const B = HEEL_TAUNT.barrel;
    a.bx = a.bx ?? clamp(a.x0 + F * 36, (f.onPlatform || STAGE).x + 30, (f.onPlatform || STAGE).x + (f.onPlatform || STAGE).w - 30);
    if (T >= 0.02 && once('pop')) { dust(a.bx, f.y, 8, 1.4); sfx.slam(); }
    if (T < B.up) f.x = a.x0;
    else if (T < B.onTop) { const k = (T - B.up) / (B.onTop - B.up); f.x = lerp(a.x0, a.bx, k); if (once('hop')) sfx.whoosh(false); }
    else if (T < B.hopOff) f.x = a.bx;
    else if (T < B.toss) { const k = (T - B.hopOff) / (B.toss - B.hopOff); f.x = lerp(a.bx, a.bx - F * 70, k); if (once('hopOff')) sfx.whoosh(false); }
    else f.x = a.bx - F * 70;
    if (T >= B.light && once('match')) { if (soundOn && actx) noise('highpass', 3500, 0.8, 0.12, 0.25); sfx.blast(); }   // *scratch* - the match
    if (T >= B.puff && T < B.realize && Math.random() < dt * 40) {     // the smoke comes out of his RIBS (and his eye socket)
      const hy = f.y - HEEL_TAUNT.barrel.h * 1.25 - 70 - Math.random() * 20;
      particles.push({ x: f.x + (Math.random() - 0.5) * 22, y: hy, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 40, life: 0.9, max: 0.9, size: 3 + Math.random() * 3, color: Math.random() < 0.5 ? '#bdbdbd' : '#8e8e8e', type: 'bit', grav: -60 });
    }
    if (T >= B.puff + 0.12 && once('huh')) painTexts.push({ x: f.x, y: f.y - 200, t: 0.7, max: 0.7, text: '...?!', big: false });
    if (T >= B.toss && once('toss')) a.cig = { x: f.x + F * 16, y: f.y - 100, vx: F * 260, vy: -260 };
    if (a.cig) { a.cig.vy += 1400 * dt; a.cig.x += a.cig.vx * dt; a.cig.y += a.cig.vy * dt; }
    if (T >= B.boom && once('boom')) {                             // KA-BOOM
      a.cig = null; a.boomed = true;
      const x = a.bx, y = f.y - 22;
      for (let k = 0; k < 4; k++) burst(x + (k - 1.5) * 12, y, FIRE, 18, Math.PI / 2, 1.3, 520 + k * 80, { grav: -300 });
      burst(x, y, ['#6b3d1f', '#8a5a2e', '#3b200e'], 18, Math.PI / 2, 1.4, 600, { grav: 1400 });   // barrel staves
      ring(x, y); ring(x, y - 30); dust(x, f.y, 16, 2.4);
      shake = Math.max(shake, 18); sfx.huge(); sfx.slam();
      painTexts.push({ x, y: f.y - 120, t: 0.8, max: 0.8, text: 'KA-BOOM!', big: true });
    }
  } else if (a.kind === 2) {                                       // ---- ANCHOR SALUTE ----
    const A = HEEL_TAUNT.anchor;
    a.ax = a.ax ?? f.x + F * 44;
    if (T >= A.slam && once('slam')) { dust(a.ax, f.y, 14, 2); ring(a.ax, f.y - 6); shake = Math.max(shake, 10); sfx.slam(); cracks.push({ x: a.ax, y: f.y, life: 1.6, max: 1.6, seed: Math.random() * 1000, size: 0.9 }); }
    if (T >= A.salute && once('line')) painTexts.push({ x: f.x, y: f.y - 150, t: 0.9, max: 0.9, text: 'SHOW ME YER MOVES!', big: true });
  } else {                                                         // ---- FALLING APART ----
    const S = HEEL_TAUNT.bones;
    if (T >= 0.1 && once('har')) painTexts.push({ x: f.x, y: f.y - 160, t: 0.9, max: 0.9, text: 'HAR HAR HAR!', big: true });
    a.bones = T >= S.flexEnd && T < S.back;
    if (T >= S.flexEnd && once('fall') && soundOn && actx) { for (let k = 0; k < 6; k++) noise('bandpass', 2400 + k * 300, 4, 0.03, 0.22, k * 0.05); }    // clatter...
    if (T >= S.pile && once('rattle') && soundOn && actx) { for (let k = 0; k < 6; k++) noise('bandpass', 2600 + k * 250, 4, 0.03, 0.2, k * 0.06); }
    if (T >= S.back && once('back')) { burst(f.x, f.y - 60, FIRE, 16, Math.PI / 2, 1.2, 360, { grav: -250 }); ring(f.x, f.y - 50); sfx.parry(); painTexts.push({ x: f.x, y: f.y - 160, t: 0.6, max: 0.6, text: 'HAR!', big: false }); }
  }
}
// The props + the bone pile (world space; drawn in drawFighter before his body)
function drawHeelTauntProps(p, a, front = false) {
  const F = a.face0, T = a.t;
  if (front) { if (a.kind === 1) drawHeelCigar(p, a); return; }   // (in FRONT of him: the cigar in his teeth)
  if (a.kind === 1) {
    const B = HEEL_TAUNT.barrel;
    if (a.bx !== undefined && !a.boomed) {                         // the RUM BARREL
      const k = clamp(T / B.up, 0, 1), h = B.h * easeOut(k), x = a.bx, y = p.y, w = 34;
      ctx.save();
      ctx.fillStyle = sketch ? '#e8d6b0' : '#7a4a22';
      ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x - w / 2 - 6, y - h / 2, x - w / 2, y - h); ctx.lineTo(x + w / 2, y - h);
      ctx.quadraticCurveTo(x + w / 2 + 6, y - h / 2, x + w / 2, y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = sketch ? '#1b1b1b' : '#2b2b30'; ctx.lineWidth = 3;               // iron hoops
      for (const f of [0.2, 0.8]) { ctx.beginPath(); ctx.moveTo(x - w / 2 - 3, y - h * f); ctx.lineTo(x + w / 2 + 3, y - h * f); ctx.stroke(); }
      if (!sketch) { ctx.strokeStyle = '#4e2b14'; ctx.lineWidth = 1; for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 2); ctx.lineTo(x + dx, y - h + 2); ctx.stroke(); } }
      if (h > 20) { ctx.fillStyle = sketch ? '#1b1b1b' : '#f2efe6'; ctx.font = `11px ${MARKER_FONT}`; ctx.textAlign = 'center'; ctx.fillText('RUM', x, y - h * 0.42); ctx.textAlign = 'left'; }
      ctx.restore();
    }
  } else if (a.kind === 2) {
    drawHeelAnchorProp(p, a);
  }
}
function drawHeelCigar(p, a) {
  const F = a.face0, T = a.t, B = HEEL_TAUNT.barrel;
  {
    // the CIGAR: in his teeth (lit from the match on), then flying at the barrel
    const lit = T >= B.light;
    let cx = null, cy = null, ang = 0;
    if (a.cig) { cx = a.cig.x; cy = a.cig.y; ang = Math.atan2(a.cig.vy, a.cig.vx); }
    else if (T >= B.light - 0.25 && T < B.toss) { const M = heelMouth(p); cx = M.x; cy = M.y; ang = F > 0 ? 0.15 : Math.PI - 0.15; }   // clenched in his teeth
    if (cx !== null) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.fillStyle = '#6b3d1f'; ctx.fillRect(-2, -2, 13, 4);
      if (lit) { ctx.fillStyle = Math.floor(time * 12) % 2 ? '#ff7a1a' : '#ffd23f'; ctx.fillRect(11, -2, 3, 4); }
      ctx.restore();
      if (lit && Math.random() < 0.3) particles.push({ x: cx + Math.cos(ang) * 13, y: cy, vx: 0, vy: -30, life: 0.5, max: 0.5, size: 2, color: '#bdbdbd', type: 'bit', grav: -40 });
    }
  }
}
function drawHeelAnchorProp(p, a) {
  const F = a.face0, T = a.t;
  {
    const A = HEEL_TAUNT.anchor;
    if (a.ax !== undefined) {
      if (T < A.slam) {                                            // hauled up overhead...
        const k = T / A.slam;
        drawAnchorAt(lerp(p.x - F * 4, a.ax, k * k), p.y - lerp(124, 84, k * k), lerp(-Math.PI / 2, Math.PI / 2, Math.min(1, k * 1.2)) * (F > 0 ? 1 : 1), 1, 0.9);
      } else {                                                     // ...SLAMMED into the deck, standing upright
        const out = T > a.dur - 0.2 ? (T - (a.dur - 0.2)) / 0.2 : 0;
        drawAnchorAt(a.ax, p.y - 80, Math.PI / 2, 1 - out, 0.9);
      }
    }
  }
}
// A SIDE-PROFILE SKULL (Captain Heel), like an anatomy drawing: a big rounded cranium set back, the face jutting
// forward under a brow ridge - a deep eye socket, the nasal hole, a row of teeth - the lower jaw angling down and
// forward to the chin, and a neck of stacked vertebrae under it. (f = which way he faces; main = the bone colour.)
function drawSkullProfile(head, shoulder, f, main, opts, look) {
  const X = dx => head.x + f * dx, Y = dy => head.y + dy;
  const tint = !!opts.tint, dark = sketch ? '#1b1b1b' : '#1a1511', o = (opts.outline || 0) / 2;
  // the NECK: three vertebrae from his shoulders up to the base of the skull (behind the jaw)
  const base = { x: X(-2.5), y: Y(8) };
  ctx.strokeStyle = main; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {                                                         // (slim - tapering a little toward the skull)
    const u0 = k / 3 + 0.08, u1 = (k + 1) / 3 - 0.08;
    const ax = lerp(shoulder.x, base.x, u0), ay = lerp(shoulder.y, base.y, u0), bx = lerp(shoulder.x, base.x, u1), by = lerp(shoulder.y, base.y, u1);
    ctx.lineWidth = 3.8 - k * 0.4 + o; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    const mx = (ax + bx) / 2, my = (ay + by) / 2;                                       // the little spur off the back of each one
    ctx.lineWidth = 1.6 + o; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx - f * 3, my + 1); ctx.stroke();
  }
  // the CRANIUM (the big rounded back of the skull)
  ctx.fillStyle = main;
  ctx.beginPath(); ctx.ellipse(X(-2), Y(-3), 13 + o, 12 + o, 0, 0, Math.PI * 2); ctx.fill();
  // the FACE and JAW, jutting forward and down
  ctx.beginPath();
  ctx.moveTo(X(3), Y(-11 - o));                                  // forehead
  ctx.quadraticCurveTo(X(11 + o), Y(-10), X(11.5 + o), Y(-4));   // brow ridge
  ctx.lineTo(X(10.2 + o), Y(-2.2));                              // (the dip under the brow - the socket's edge)
  ctx.lineTo(X(13.8 + o), Y(2.8));                               // down the nose to its tip
  ctx.lineTo(X(12.6 + o), Y(4.8));
  ctx.lineTo(X(13.2 + o), Y(7.4));                               // upper teeth
  ctx.lineTo(X(12.6 + o), Y(9));                                 // lower teeth
  ctx.quadraticCurveTo(X(13.4 + o), Y(12.2 + o), X(10), Y(12.8 + o));   // the chin
  ctx.lineTo(X(2), Y(11.6 + o));                                 // under the jaw...
  ctx.lineTo(X(-1.8 - o), Y(9 + o));                             // ...to the jaw's corner
  ctx.lineTo(X(-2.2 - o), Y(3));                                 // and up to the hinge
  ctx.closePath(); ctx.fill();
  if (tint) return;
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(X(6.6), Y(-2), 4.6, 4.3, 0, 0, Math.PI * 2); ctx.fill();          // the eye socket (under his eyepatch)
  ctx.beginPath(); ctx.moveTo(X(11.6), Y(0.6)); ctx.lineTo(X(12.9), Y(4.7)); ctx.lineTo(X(10.2), Y(4.4)); ctx.closePath(); ctx.fill();   // nasal hole
  ctx.beginPath(); ctx.arc(X(-2.8), Y(4.6), 1.3, 0, Math.PI * 2); ctx.fill();                      // ear hole
  // TEETH: a bite line and the gaps between them, upper and lower
  ctx.fillRect(Math.min(X(5), X(13)), Y(7.3), 8, 1.1);
  ctx.strokeStyle = dark; ctx.lineWidth = 0.9; ctx.lineCap = 'butt';
  for (let k = 0; k < 5; k++) { const x = X(5.6 + k * 1.6); ctx.beginPath(); ctx.moveTo(x, Y(5.6)); ctx.lineTo(x, Y(9.4)); ctx.stroke(); }
  // shading + cracks across the cranium (like the drawing)
  if (!sketch) {
    const boneC = look.body || '#e8e2cf';
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.beginPath(); ctx.ellipse(X(-7), Y(1), 7.5, 7, 0, 0, Math.PI * 2); ctx.fill();               // the shadowed back of the skull
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(X(1), Y(-10), 6, 2.6, f * -0.3, 0, Math.PI * 2); ctx.fill();       // shine on the dome
    ctx.strokeStyle = shade(boneC, 0.55); ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(X(-4), Y(-14.5)); ctx.lineTo(X(-1.5), Y(-11)); ctx.lineTo(X(-3.5), Y(-8)); ctx.lineTo(X(-1), Y(-5.5)); ctx.stroke();   // cracks
    ctx.beginPath(); ctx.moveTo(X(-11.5), Y(-6)); ctx.lineTo(X(-8.5), Y(-4)); ctx.lineTo(X(-9.5), Y(-1)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(10.5), Y(-4)); ctx.quadraticCurveTo(X(7), Y(-7.5), X(3), Y(-5)); ctx.stroke();   // the brow ridge's edge
  }
}
// where his MOUTH is right now (from the pose he's drawn in - the same maths as drawFigure)
function heelMouth(p) {
  const pz = p.disp || p.pose || NEUTRAL_POSE, f = p.face, sc = (p.look && p.look.scale) || 1;
  const hipY = -(LEG_UP + LEG_LOW - 1) - (pz.bob || 0) * LEG_SCALE;
  const shx = Math.sin(pz.lean || 0) * TORSO * f, shy = hipY - Math.cos(pz.lean || 0) * TORSO;
  const hx = shx + Math.sin(pz.lean || 0) * NECK * f, hy = shy - NECK;
  return { x: p.x + (hx + f * 7) * sc, y: p.y + (hy + 7) * sc };
}
// FALLING APART: his bones, from where they are on his body to a heap on the floor, and back again
const BONE_PARTS = [   // [kind, x, y, angle, length]  (x is forward, y up from his feet; scaled by his size)
  ['skull', 2, -104, 0, 0], ['ribs', 0, -76, 0, 0], ['pelvis', 0, -52, 0, 0],
  ['bone', 14, -78, 0.9, 20], ['bone', 26, -64, 0.6, 18], ['bone', -14, -78, -0.9, 20], ['bone', -26, -64, -0.6, 18],   // upper arms
  ['bone', 12, -66, 1.2, 16], ['bone', -12, -66, -1.2, 16],                                                             // lower arms
  ['bone', 8, -38, 1.45, 24], ['bone', 10, -14, 1.6, 24], ['bone', -8, -38, 1.7, 24], ['bone', -10, -14, 1.5, 24],    // legs
];
function drawBonePile(p, a) {
  const S = HEEL_TAUNT.bones, T = a.t, F = a.face0, sc = (p.look && p.look.scale) || 1;
  const bone = sketch ? PAPER : (p.look.body || '#e8e2cf'), edge = sketch ? '#1b1b1b' : '#8f8670';
  let k;                                                           // 0 = standing whole, 1 = in a heap
  if (T < S.fall) k = easeIn2((T - S.flexEnd) / (S.fall - S.flexEnd));
  else if (T < S.pile) k = 1;
  else k = 1 - easeOut((T - S.pile) / (S.back - S.pile));
  const rattle = T >= S.pile - 0.15 && T < S.pile + 0.1 ? Math.sin(time * 70) * 2 : 0;
  ctx.save(); ctx.lineCap = 'round';
  BONE_PARTS.forEach(([kind, bx, by, ang, len], i) => {
    const sx = p.x + bx * F * sc, sy = p.y + by * sc;
    const tx = p.x + (hash(i * 3.7) - 0.5) * 70 * sc, ty = p.y - (kind === 'skull' ? 9 : kind === 'ribs' ? 10 : 4) * sc;
    const ta = (hash(i * 9.1) - 0.5) * 3 + Math.PI / 2;
    const x = lerp(sx, tx, k) + (k > 0 && k < 1 ? 0 : rattle * hash(i)), y = lerp(sy, ty, k) - Math.sin(k * Math.PI) * 18 * sc;
    const th = lerp(ang * F, ta, k) + Math.sin(k * Math.PI) * (hash(i) - 0.5) * 6;
    ctx.save(); ctx.translate(x, y); ctx.rotate(th);
    ctx.fillStyle = bone; ctx.strokeStyle = edge; ctx.lineWidth = 1.2;
    if (kind === 'bone') {
      const L = len * sc / 2;
      ctx.lineWidth = 4 * sc; ctx.strokeStyle = bone; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
      for (const e of [-L, L]) { ctx.beginPath(); ctx.arc(e, -1.6 * sc, 2.4 * sc, 0, Math.PI * 2); ctx.arc(e, 1.6 * sc, 2.4 * sc, 0, Math.PI * 2); ctx.fill(); }   // knobbly ends
    } else if (kind === 'ribs') {
      ctx.rotate(-th + lerp(0, ta - Math.PI / 2, k));
      ctx.lineWidth = 3 * sc; ctx.strokeStyle = bone;
      ctx.beginPath(); ctx.moveTo(0, -14 * sc); ctx.lineTo(0, 12 * sc); ctx.stroke();                       // spine
      for (let r = 0; r < 4; r++) { ctx.beginPath(); ctx.ellipse(0, (-10 + r * 6) * sc, (11 - r) * sc, 3 * sc, 0, 0, Math.PI); ctx.stroke(); }   // ribs
    } else if (kind === 'pelvis') {
      ctx.beginPath(); ctx.ellipse(0, 0, 10 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {                                                       // the skull - still in his hat
      ctx.rotate(-th + lerp(0, (hash(5) - 0.5) * 1.2, k));
      ctx.beginPath(); ctx.arc(0, 0, 11 * sc, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a1511';
      ctx.beginPath(); ctx.arc(F * 4 * sc, -1 * sc, 2.6 * sc, 0, Math.PI * 2); ctx.arc(-F * 2 * sc, -1 * sc, 2.4 * sc, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-4 * sc, 5 * sc, 8 * sc, 1.6 * sc);
      ctx.fillStyle = sketch ? '#1b1b1b' : '#141215';                                                           // his hat
      ctx.beginPath(); ctx.moveTo(-17 * sc, -8 * sc); ctx.quadraticCurveTo(0, -30 * sc, 17 * sc, -8 * sc); ctx.quadraticCurveTo(0, -3 * sc, -17 * sc, -8 * sc); ctx.fill();
      if (!sketch) { ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.moveTo(-6 * sc, 7 * sc); ctx.quadraticCurveTo(0, 19 * sc, 6 * sc, 7 * sc); ctx.fill(); }   // the black beard
    }
    ctx.restore();
  });
  ctx.restore();
}
const easeIn2 = k => clamp(k, 0, 1) * clamp(k, 0, 1);
CHARACTERS.AIDEN.tauntPoses = {
  // UP: RUM BARREL (see heelTauntStep for where he is)
  1: (p, a, w) => {
    const B = HEEL_TAUNT.barrel, T = a.t, onB = HEEL_TAUNT.barrel.h / LEG_SCALE;   // (bob that lifts him onto the barrel)
    if (T < B.up) return pose({ lean: 0.1, bob: -8, legA: [0.6, 0.6], legB: [-0.5, 0.3], armA: [0.6, -0.8], armB: [-0.5, -0.8] });
    if (T < B.onTop) { const k = (T - B.up) / (B.onTop - B.up); return { ...pose({ lean: 0.2, bob: onB * k + Math.sin(k * Math.PI) * 26, legA: [1.3, 1.9], legB: [0.6, 1.5], armA: [2.4, 0.2], armB: [-2.2, 0.2] }), raw: true }; }
    if (T < B.light) return pose({ lean: -0.05, bob: onB, legA: [0.35, 0.2], legB: [-0.35, 0.15], armA: [2.1, 2.2], armB: [1.9, 2.4], armC: [-0.5, -1.4], armD: [0.5, -1.4] });   // cigar to his teeth, cupping the match
    if (T < B.puff) return pose({ lean: -0.15, bob: onB, legA: [0.35, 0.2], legB: [-0.35, 0.15], armA: [2.1, 2.2], armB: [-0.4, -1.5], armC: [-0.5, -1.4], armD: [0.5, -1.4] });  // a big puff...
    if (T < B.realize) return pose({ lean: 0.45, bob: onB - 4, legA: [0.4, 0.3], legB: [-0.4, 0.2], armA: [0.9, -1.2], armB: [-0.9, 1.2], armC: [0.6, -0.8], armD: [-0.6, 0.8] });   // ...looks down at his own ribs
    if (T < B.hopOff) return pose({ lean: 0.1, bob: onB, legA: [0.35, 0.2], legB: [-0.35, 0.15], armA: [1.3, 0.4], armB: [-1.3, -0.4], armC: [0.9, 0.3], armD: [-0.9, -0.3] });   // shrug - "huh."
    if (T < B.toss) { const k = (T - B.hopOff) / (B.toss - B.hopOff); return { ...pose({ lean: -0.3, bob: onB * (1 - k) + Math.sin(k * Math.PI) * 22, legA: [0.9, 1.5], legB: [0.4, 1.2], armA: [2.8, 0.2], armB: [-2.4, 0.2] }), raw: true }; }   // hops off backwards
    if (T < HEEL_TAUNT.barrel.boom) return pose({ lean: 0.4, bob: -6, legA: [0.8, 0.6], legB: [-0.7, 0.3], armA: [1.4, 0], armB: [-0.8, -0.6] });   // FLICK
    return pose({ lean: -0.35, bob: -4 + w * 2, legA: [0.5, 0.3], legB: [-0.5, 0.2], armA: [2.5, -1.7], armB: [2.2, -1.8], armC: [1.4, -2.0], armD: [1.1, -2.1] });   // flexes in the blast
  },
  // SIDE: ANCHOR SALUTE - the anchor slammed in beside him, one hand snapped to his brow, the other on his hip, the
  // lower hands resting on the anchor
  2: (p, a, w) => {
    if (a.t < HEEL_TAUNT.anchor.slam) return pose({ lean: -0.35 + a.t, bob: -8, legA: [0.7, 0.5], legB: [-0.6, 0.3], armA: [2.9, 0.3], armB: [2.7, 0.3], armC: [2.5, 0.4], armD: [2.3, 0.4] });
    if (a.t < HEEL_TAUNT.anchor.salute) return pose({ lean: 0.45, bob: -16, legA: [0.9, 0.8], legB: [-0.8, 0.3], armA: [1.3, 0.2], armB: [1.1, 0.3], armC: [1.0, 0.3], armD: [0.9, 0.3] });
    return pose({ lean: -0.1, bob: -4, legA: [0.55, 0.25], legB: [-0.5, 0.15],
                  armA: [2.0, -1.9], armB: [-0.55, -1.55], armC: [1.25, 0.25], armD: [1.05, 0.35] });   // (A: elbow up and out, hand snapped back to his brim)
  },
  // DOWN: the huge flex (then he falls to bits - drawBonePile - and pops back together)
  3: (p, a, w) => {
    const S = HEEL_TAUNT.bones;
    if (a.t < S.flexEnd) { const laugh = Math.sin(a.t * 30) * 2; return pose({ lean: -0.25, bob: -6 + laugh, legA: [0.6, 0.4], legB: [-0.6, 0.3], armA: [2.5, -1.7], armB: [2.2, -1.8], armC: [1.4, -2.0], armD: [1.1, -2.1] }); }
    return pose({ lean: 0.05, bob: -2, legA: [0.45, 0.2], legB: [-0.45, 0.1], armA: [1.2, 2.5], armB: [1.0, 2.6], armC: [1.0, 2.2], armD: [0.8, 2.3] });   // back together, arms crossed
  },
};
CHARACTERS.AIDEN.oldTauntPoses = {
  // UP: King's victory pose - stands tall and thrusts one fist straight up at the sky, the other arms flexed
  1: (p, a, w) => pose({ lean: -0.18, bob: -2, legA: [0.45, 0.2], legB: [-0.45, 0.1],
                        armA: [3.1, 0.05], armB: [-1.57, 1.57], armC: [1.4, -1.5], armD: [-1.4, 1.5] }),
  // SIDE: King's JAGUAR stance - sunk low on bent knees, leaning in, all four hands up and clawed like a big cat
  // about to pounce, rocking side to side ("come here")
  2: (p, a, w) => pose({ lean: 0.45, bob: -22 + w * 3, legA: [1.0, 1.3], legB: [-0.85, 0.9],
                        armA: [1.9 + w * 0.15, 1.0], armB: [1.5 - w * 0.15, 1.1], armC: [1.3, 0.9], armD: [1.0, 1.0] }),
  // DOWN: arms CROSSED - standing proud and unimpressed, all four arms folded across his chest
  3: (p, a, w) => pose({ lean: -0.08, bob: -2, legA: [0.42, 0.15], legB: [-0.42, 0.1],
                        armA: [1.2, 2.5], armB: [1.0, 2.6], armC: [1.0, 2.2], armD: [0.8, 2.3] }),
};
CHARACTERS.AIDEN.ult = {
  name: 'PIRATE SHIP SLAM',
  ship: true,                          // its own action - see stepShipUlt (the old Moonsault is updateWrestleUlt, unused)
  final: { dmg: 22, base: 620, growth: 7, angle: 65 },     // everyone on the ground under the ship
};
truckHit(CHARACTERS.AIDEN.ult.final);
// His SECOND ultimate: press ULT while he has hold of someone (any grab or throw) - see updateDeckUlt
CHARACTERS.AIDEN.grabUlt = {
  name: "DEAD MAN'S DECK MATCH",
  deck: true,
  final: { dmg: 6, base: 640, growth: 7.2, angle: 60 },      // blasted away as they land back on the stage
};
for (const h of [CROSS_CHOP.held, CROSS_CHOP.near, CROSS_CHOP.drop, TURNBUCKLE.hit]) truckHit(h);   // (he hits like a truck)
// Colbalias: LEGION OF HELL - he and his shadow clones tear into them from every side at once, then he
// erupts upward through them in a pillar of hellfire
// Colbalias: 100-TYPE GUANYIN BODHISATTVA (Netero, Hunter x Hunter) - a colossal hundred-armed demon
// statue rises up behind him and its hands batter the opponent from every direction, then ZERO HAND:
// it clasps its hands and blasts a giant beam out of its mouth. See updateStatueUlt.
CHARACTERS.COLBALIAS.grabUlt = { name: 'TSUKUYOMI', tsukuyomi: true };
CHARACTERS.COLBY.grabUlt = { name: 'HAKAI', hakai: true };         // (ULT while he has hold of someone - see HAKAI)   // (ULT while he has hold of someone - see TSUKUYOMI)
CHARACTERS.COLBALIAS.ult = {
  name: '100-TYPE GUANYIN BODHISATTVA',
  statue: true,
  finalWind: pose({ lean: -0.1, bob: -8, legA: [0.75, 0.6], legB: [-0.6, 0.2], armA: [1.25, -2.3], armB: [1.05, -2.35] }),   // hands pressed together in prayer
  finalStrike: pose({ lean: -0.1, bob: -8, legA: [0.75, 0.6], legB: [-0.6, 0.2], armA: [1.25, -2.3], armB: [1.05, -2.35] }),
  // It locks on by itself (no lunge to land), so the launch is only DECENT - not a KO at mid percents...
  // ...but at 220% or more (counting the ult's own damage) it's a GUARANTEED KO.
  final: { dmg: 16, base: 340, growth: 3.6, angle: 30, koAt: 220 },
};
// Colbalias's SECOND ultimate (hold DOWN as you press ULT): HUNDRED CLONE RUSH - see updateLegionUlt
// final = the dash punch to the back of the head: huge launch, and PURELY HORIZONTAL (angle 0, and no gravity for a moment)
CHARACTERS.COLBALIAS.altUlt = {
  name: 'SHADOW CLONE RUSH',
  legion: true,
  finalWind: handSign, finalStrike: handSign,      // (his pose on the first frame, before the sequence takes over)
  final: { dmg: 6, base: 760, growth: 7.5, angle: 0 },
};

// ---------------- (OLD) COLBALIAS'S COMEBACK: TENGAI SHINSEI (two giant meteors) - no longer used ----------------
// Knocked out on his LAST stock with a FULL meter (once a match): he's back in the MIDDLE of the stage, untouchable, and
// speaks (sounds/battle/colbalias-comeback.wav, 5.25s) - the fight goes on round him. As he speaks their paths light up in the
// sky; when he's done, TWO GIANT METEORS come in at a slant, one from each side, and meet in the middle of the stage.
// They're low in the middle and high at the sides: the only ways out are OFF the stage (below it) or UP through the
// MIDDLE, over where they meet. Anyone they touch is hit once, hard.
const MADCB = { src: 'sounds/battle/colbalias-comeback.wav', vol: 1.0, warn: 3.75, voice: 5.8, fly: 1.6, end: 8.3,   // (GAME time: the game runs at 1.1x - voice 5.8 = the 5.25s clip's end)
                r: 260, out: 800, startUp: 640, endDown: 90,          // (from 800px past each edge, 640 up - to the middle, 90 into the floor: ~210px up over the middle is safe)
                hit: { dmg: 30, base: 480, growth: 5.5, angle: 35, ultHit: true, ultFinal: true } };
const madMeteors = [];
const MAD_P = {
  stand: pose({ lean: 0.02, bob: 0, armA: [0.25, 0.35], armB: [-0.2, 0.35], legA: [0.22, 0.02], legB: [-0.22, 0.02] }),
  raise: pose({ lean: -0.06, bob: -2, armA: [Math.PI - 0.12, 0.05], armB: [0.3, 0.45], legA: [0.3, 0.05], legB: [-0.3, 0.05] }),
  kneel: pose({ lean: 0.35, bob: -24, armA: [1.15, -1.55], armB: [0.95, -1.35], legA: [1.1, 1.8], legB: [-0.4, 1.9] }),     // (hands together: summoning)
  point: pose({ lean: 0.08, bob: -3, armA: [1.55, 0.02], armB: [-0.25, 0.4], legA: [0.42, 0.08], legB: [-0.38, 0.06] }) };   // (sending them in)
// the hand signs he summons them with: [armA, armB] - hands together at his chest, flicking from one sign to the next
const MAD_SIGNS = [[[1.15, -1.55], [0.95, -1.35]], [[0.6, -2.2], [0.5, -2.0]], [[1.4, -1.0], [1.2, -1.4]], [[0.9, -2.0], [1.3, -0.9]], [[1.6, -0.6], [0.7, -1.9]], [[0.75, -1.8], [0.95, -1.7]]];
function madSignPose(T, body) {
  const step = 0.28, n = Math.floor(T / step), u = clamp((T - n * step) / 0.09, 0, 1), e = u * u * (3 - 2 * u);
  const A = MAD_SIGNS[n % MAD_SIGNS.length], B = MAD_SIGNS[(n + 1) % MAD_SIGNS.length], P = MAD_SIGNS[(n + MAD_SIGNS.length - 1) % MAD_SIGNS.length];
  const ar = (i, j) => lerp(P[i][j], A[i][j], e);
  return pose({ ...body, armA: [ar(0, 0), ar(0, 1)], armB: [ar(1, 0), ar(1, 1)] });
}
function playMadSong(f) {
  stopMadSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(MAD_ARMY.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(MAD_ARMY.vol * settings.master * settings.music * 1.8, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.madSong = h;
  el.addEventListener('ended', () => { if (f.madSong === h) f.madSong = null; }, { once: true });   // (the battle music comes back when it's done)
  return h;
}
function stopMadSong(f) { const h = f && f.madSong; if (!h) return; f.madSong = null; try { h.el && h.el.pause(); } catch (e) {} }
const madMid = () => stageDef.ring ? (ringL() + ringR()) / 2 : (stageL() + stageR()) / 2;
// ---------------- COLBALIAS'S COMEBACK: THE ENDLESS ARMY (the Combat Gods remake, 2:55 - 3:59.4) ----------------
// Knocked out on his LAST stock with ONE full bar (once a match): a SCRIPTED scene, the same every time, to
// sounds/battle/colbalias-army.mp3 (64.4s). The world turns to a flat HELLFIRE DIMENSION - just him, whoever knocked him
// out (LOCKED into it) and his army. Seconds into the song (song time, like Colby's Last Stand):
//   0 - 3       he's kneeling, hands together      3  a PILLAR of red light - his clones pour out of it
//   6 - 9.4     them, walking up to it       9.4  the army CHARGES       11.5 - 14.5 them, powering up
//   14.5 - 64   THE FIGHT: the clones never stop coming, from both sides, and they take every one apart - ON THE BEAT:
//               every blow lands on a hit in the song (MA_ON: found off the audio), the next clone already swinging
//               before the last one's landed. Now and then one gets through (it hurts).
//   47.5 - 49   surrounded in the air by five of them... lightning... 49.04 a DOME of cyan light blows them away
//   57.3        dragged down under three of them...  58.06 ...and they burst out of the pile
//   60.95       TIME STOPS: the last of them, charging in a row, hang there in mid-stride - and they walk through the lot at full speed, a
//               blow to each, on the beat (MA_LINE). Nobody falls. 63.27: the last blow, time comes back - and they ALL go, one after another
//   64.4        the army's gone, the dimension's gone, and the match goes on
// Colbalias is untouchable through all of it, and so are they. The army's clones are PUPPETS (not fighters).
const MAD_ARMY = { src: 'sounds/battle/colbalias-army.mp3', vol: 1.0, end: 64.4, dmgK: 3.4, crowd: 16, ring: 6, pillarW: 64, cyan: '#5fe3ff' };
// every hit in the song from 14.4s on: [time, how hard (0-1)] - found off the audio
const MA_ON = [[14.45, 0.18], [14.59, 0.33], [14.73, 0.22], [14.87, 0.17], [15.02, 0.26], [15.16, 0.29], [15.45, 0.20], [15.59, 0.22], [15.73, 0.27], [16.01, 0.17], [16.16, 0.22], [16.28, 0.33], [16.59, 0.14], [16.73, 0.19], [16.87, 0.21], [17.01, 0.15], [17.16, 0.20], [17.30, 0.24], [17.44, 0.31], [17.72, 0.25], [17.87, 0.24], [18.01, 0.25], [18.30, 0.24], [18.56, 0.39], [19.01, 0.16], [19.30, 0.19], [19.44, 0.16], [19.70, 0.23], [20.28, 0.15], [20.55, 0.32], [20.86, 0.30], [20.98, 0.18], [21.20, 0.40], [21.38, 0.35], [21.67, 0.41], [21.81, 0.41], [21.99, 0.18], [22.37, 0.66], [22.53, 0.18], [23.36, 0.60], [23.54, 0.41], [23.66, 0.26], [24.03, 0.40], [24.33, 0.19], [24.53, 0.34], [24.70, 0.24], [25.08, 0.23], [25.25, 0.58], [25.39, 0.30], [25.51, 0.21], [25.70, 0.19], [25.87, 0.28], [26.07, 0.30], [26.19, 0.23], [26.33, 0.53], [26.45, 0.44], [26.78, 1.00], [27.02, 0.35], [27.15, 0.33], [27.51, 0.27], [27.82, 0.31], [27.99, 0.56], [28.12, 0.18], [28.65, 0.33], [28.83, 0.36], [28.95, 0.15], [29.11, 0.30], [29.44, 0.38], [29.61, 0.44], [29.80, 0.23], [29.92, 0.21], [30.19, 0.29], [30.40, 0.27], [31.05, 0.46], [31.29, 0.21], [31.61, 0.88], [31.84, 0.71], [32.18, 0.56], [32.38, 0.17], [32.78, 0.24], [32.92, 0.18], [33.31, 0.30], [33.45, 0.34], [33.62, 0.47], [33.86, 0.35], [33.99, 0.54], [34.24, 0.57], [34.42, 0.49], [34.65, 0.44], [34.92, 0.46], [35.33, 0.51], [35.53, 0.29], [35.74, 0.26], [36.09, 0.24], [36.46, 0.56], [36.59, 0.33], [36.81, 0.25], [36.95, 0.42], [37.32, 0.81], [37.45, 0.50], [37.58, 0.26], [37.82, 0.62], [38.02, 0.27], [38.20, 0.37], [38.33, 0.14], [38.45, 0.65], [38.69, 0.71], [38.94, 0.19], [39.60, 0.40], [39.73, 0.27], [39.88, 0.26], [40.04, 0.32], [40.32, 0.63], [40.53, 0.63], [40.83, 0.23], [41.05, 0.15], [41.23, 0.28], [41.35, 0.22], [41.54, 0.20], [41.68, 0.46], [41.93, 0.24], [42.15, 0.24], [42.36, 0.46], [42.64, 0.24], [42.97, 0.27], [43.09, 0.47], [43.27, 0.48], [43.57, 0.57], [43.98, 0.45], [44.13, 0.43], [44.27, 0.21], [44.53, 0.59], [44.82, 0.60], [44.98, 0.37], [45.31, 0.51], [45.47, 0.22], [45.61, 0.47], [45.78, 0.16], [46.11, 0.47], [46.26, 0.15], [46.50, 0.28], [46.74, 0.18], [46.90, 0.17], [47.03, 0.33], [47.24, 0.25], [47.61, 0.21], [47.75, 0.46], [47.89, 0.15], [48.18, 0.33], [48.32, 0.37], [48.46, 0.21], [48.75, 0.22], [48.89, 0.19], [49.04, 0.32], [49.36, 0.33], [49.53, 0.31], [49.67, 0.17], [49.86, 0.43], [50.16, 0.24], [50.44, 0.61], [50.75, 0.40], [50.99, 0.18], [51.12, 0.20], [51.52, 0.25], [51.86, 0.48], [52.08, 0.18], [52.27, 0.65], [52.46, 0.40], [52.66, 0.41], [53.06, 0.31], [53.37, 0.36], [53.49, 0.23], [53.63, 0.27], [53.85, 0.15], [54.05, 0.29], [54.17, 0.18], [54.40, 0.34], [54.52, 0.32], [54.73, 0.45], [54.88, 0.24], [55.11, 0.41], [55.30, 0.39], [55.66, 0.48], [56.03, 0.36], [56.24, 0.59], [56.46, 0.19], [56.70, 0.50], [56.94, 0.50], [57.16, 0.29], [57.31, 0.39], [57.55, 0.25], [57.77, 0.39], [58.06, 0.36], [58.27, 0.30], [58.41, 0.30], [58.59, 0.35], [58.88, 0.21], [59.07, 0.34], [59.34, 0.23], [59.56, 0.35], [59.73, 0.37], [60.13, 0.32], [60.28, 0.22], [60.58, 0.31], [60.95, 0.67], [61.27, 0.53], [61.52, 0.61], [61.65, 0.19], [61.81, 0.59], [62.06, 0.36], [62.40, 0.53], [62.69, 0.63], [63.27, 0.61], [63.50, 0.23], [63.70, 0.69], [64.09, 0.45], [64.22, 0.16]];
// THE FIGHT, built off MA_ON - a blow on every beat: [time, side (+1 = from the army's side, -1 = the far side), their pose
//   before it, the blow, what happens to the clone ('fly' / 'up' / 'flip' over them / 'slam' into the floor / 'burst'),
//   the % it costs THEM (when it isn't 0, the clone lands one first - and they answer it 0.2s later), 'big']
const MA_EX = (() => {
  const h = x => { const v = Math.sin(x) * 43758.5453; return v - Math.floor(v); };
  const out = [], skip = [[46.6, 49.2], [56.6, 58.2], [60.9, 64.4]];
  const SM = [['jab', 'guard', 'fly'], ['cross', 'crouch', 'fly'], ['knee', 'push', 'slam'], ['kick', 'guard', 'fly'], ['jab', 'crouch', 'up'], ['stomp', 'push', 'slam'], ['cross', 'guard', 'fly'], ['kick', 'fly', 'fly']];
  const BG = [['fin', 'coil', 'burst'], ['upkick', 'crouch', 'up'], ['kick', 'fly', 'flip'], ['fin', 'guard', 'fly'], ['upkick', 'fly', 'up'], ['kick', 'push', 'burst']];
  const CH = ['jab', 'cross', 'knee', 'jab', 'cross'];
  // what kind of exchange: 'n' they take it apart / 'hurt' the clone lands one first / 'blk' they block it, then answer /
  // 'trade' both land at once / 'chain' a COMBO on one clone, beat after beat / 'dbl' one from each side, kicked away together
  let last = -9, i = 0, run = 0, ps = 1, chainLeft = 0, chainIdx = -1, seq = [], grabIdx = -1, side0 = 1;
  for (const [t, s] of MA_ON) {
    if (t < 20.5 || skip.some(([a, b]) => t >= a && t < b) || t - last < 0.17) continue;   // (nothing till both runs are done)
    const big = s >= 0.5, r = h(i * 3.17 + 2), r2 = h(i * 5.71 + 3);
    if (seq.length) {                                              // (the rest of a grab: slam it, or swing it, then throw it)
      if (seq[0][0] === 'gslam' && t - out[grabIdx][0] < 0.6) continue;   // (time for the lift and the full swing round)
      const [ty, mv] = seq.shift(); let sd = side0;
      if (ty !== 'gslam') { sd = h(i * 9.13 + 4) < 0.5 ? 1 : -1; }
      out.push([t, sd, 'lift', mv, ty === 'gslam' || mv === 'smash' ? 'slam' : 'fly', 0, 'big', ty, grabIdx]);
      last = t + 0.05; i++; continue;
    }
    if (chainLeft > 0) {                                           // (the next blow of the combo - same clone)
      const prev = out[chainIdx], fin = chainLeft === 1, m = fin ? (big ? BG[i % BG.length] : ['kick', 'guard', 'fly']) : [CH[i % CH.length], 'guard', 'stag'];
      out.push([t, prev[1], m[1], m[0], fin ? m[2] : 'stag', 0, big ? 'big' : '', 'chain', chainIdx]);
      chainIdx = out.length - 1; chainLeft--; last = t; i++; continue;
    }
    let side = h(i * 7.31 + 1) < 0.5 ? 1 : -1; run = side === ps ? run + 1 : 0; if (run >= 2) { side = -side; run = 0; } ps = side;
    let type = 'n';
    if (big && r2 < 0.2) type = 'dbl';
    else if (!big && r < 0.17) type = 'hurt';
    else if (!big && r < 0.3) type = 'blk';
    else if (!big && r < 0.37) type = 'trade';
    else if (!big && r2 > 0.72) type = 'chain';
    else if (!big && r2 < 0.15 && t < 58.4 && !skip.some(([a]) => a > t && a < t + 2.6)) type = r2 < 0.08 ? 'grab' : 'weapon';   // (a GRAB - never running into a set piece)
    if (type === 'dbl') { for (const sd of [1, -1]) out.push([t, sd, 'crouch', 'split', 'fly', 0, 'big', 'dbl', -1]); }
    else if (type === 'grab' || type === 'weapon') {
      out.push([t, side, 'guard', 'grab', 'held', 0, '', 'grab', -1]); grabIdx = out.length - 1; side0 = side;
      seq = type === 'grab' ? [['gslam', 'slamdown']] : [['swing', 'swing'], ['swing', 'smash'], ['toss', 'fin']];   // (a slam - or two swings of it, then thrown)
    }
    else if (type === 'chain') { out.push([t, side, 'guard', CH[i % CH.length], 'stag', 0, '', 'chain', -1]); chainIdx = out.length - 1; chainLeft = r2 > 0.86 ? 3 : 2; }
    else { const m = big ? BG[i % BG.length] : SM[i % SM.length]; out.push([t, side, m[1], m[0], m[2], type === 'hurt' || type === 'trade' ? 3 : 0, big ? 'big' : '', type, -1]); }
    last = t + (type === 'hurt' || type === 'blk' ? 0.2 : 0); i++;
  }
  return out;
})();
MAD_ARMY.dmgK = 60 / (MA_EX.reduce((n, e) => n + e[5], 0) + 6);   // (whatever the mix: 60% all told)
// ---- HOW THEY FIGHT: every blow is a whole MOVEMENT, not a pose - [drawn right back, landed, through it], one running into the next:
// where one blow finishes is where the next one's wound up from (a cross pulls the other fist back to the hip - and that's the next punch).
// limb: what lands it. off: how far they throw themselves into it [winding, landing]. hop: off the floor [winding, landing]. back: their BACK is to it.
const MA_P = (lean, bob, legA, legB, armA, armB) => pose({ lean, bob, legA, legB, armA, armB });
const MA_G = MA_P(0.22, -13, [0.78, 0.75], [-0.62, 0.7], [1.05, -1.75], [0.6, -1.95]);
const MA_MOVES = {
  straight: { limb: 'hA', fold: 1.9, off: [-16, 30], w: MA_P(-0.3, -17, [0.7, 0.35], [-0.5, 1.15], [-1.5, -0.6], [1.3, -1.0]), s: MA_P(0.68, -15, [1.2, 1.0], [-1.08, 0.08], [1.58, 0], [-1.1, -1.9]), f: MA_P(0.8, -16, [1.2, 1.1], [-1.0, 0.2], [1.1, -0.55], [-1.3, -1.7]) },
  over:     { limb: 'hA', off: [-18, 28], w: MA_P(-0.42, -14, [0.85, 0.6], [-0.45, 1.0], [4.05, 0.55], [1.45, -0.7]), s: MA_P(0.8, -19, [1.25, 1.15], [-1.1, 0.1], [1.42, 0], [-1.0, -1.7]), f: MA_P(1.0, -22, [1.25, 1.3], [-1.0, 0.25], [0.45, -0.3], [-1.35, -1.5]) },
  elbow:    { limb: 'hA', off: [-10, 38], w: MA_P(-0.12, -18, [0.6, 0.6], [-0.6, 1.0], [-1.5, -2.2], [1.2, -1.5]), s: MA_P(0.6, -16, [1.15, 1.05], [-1.0, 0.1], [1.72, -2.55], [-0.9, -1.8]), f: MA_P(0.7, -18, [1.1, 1.1], [-0.9, 0.3], [2.1, -2.3], [-1.3, -1.7]) },
  upper:    { limb: 'hA', off: [-8, 26], hop: [0, 16], w: MA_P(0.55, -31, [1.15, 1.85], [-0.55, 1.75], [-1.25, -0.7], [1.2, -1.7]), s: MA_P(-0.2, 1, [0.4, 0.15], [-0.5, 0.1], [2.55, -0.2], [-0.7, -1.7]), f: MA_P(-0.35, -2, [0.45, 0.4], [-0.5, 0.35], [2.95, -0.35], [-0.9, -1.5]) },
  hay:      { limb: 'hA', fold: 2.1, off: [-30, 40], w: MA_P(-0.55, -20, [1.25, 1.35], [-0.42, 1.25], [-1.62, -0.12], [1.55, -0.35]), s: MA_P(0.92, -22, [1.42, 1.1], [-1.32, 0.04], [1.6, 0], [-1.6, -0.9]), f: MA_P(1.12, -25, [1.4, 1.3], [-1.2, 0.15], [0.75, -0.25], [-1.75, -0.8]) },
  knee:     { limb: 'kA', off: [-12, 32], hop: [0, 24], w: MA_P(0.5, -18, [-0.95, 1.25], [0.55, 0.9], [1.65, -0.35], [1.5, -0.45]), s: MA_P(-0.22, 0, [2.0, 2.25], [-0.35, 0.1], [0.35, -0.9], [0.15, -0.9]), f: MA_P(0.05, -6, [1.5, 1.7], [-0.4, 0.4], [0.7, -1.4], [0.4, -1.5]) },
  side:     { limb: 'fA', off: [-10, 14], w: MA_P(0.12, -8, [1.95, 2.45], [-0.12, 0.35], [1.1, -1.8], [0.5, -1.9]), s: MA_P(-0.68, -5, [1.62, 0], [-0.32, 0.12], [-0.75, -0.5], [0.95, -1.4]), f: MA_P(-0.25, -7, [1.65, 1.5], [-0.2, 0.3], [0.2, -1.2], [0.8, -1.6]) },
  round:    { limb: 'fA', off: [-14, 14], w: MA_P(0.35, -14, [-1.2, 1.35], [0.5, 0.65], [1.35, -1.1], [-0.55, -1.4]), s: MA_P(-0.52, -4, [1.85, 0.04], [-0.3, 0.12], [-1.55, -0.15], [1.2, -1.6]), f: MA_P(-0.15, -8, [1.35, 0.9], [-0.35, 0.4], [-1.0, -0.6], [1.0, -1.6]) },
  back:     { limb: 'fA', off: [-8, 12], back: true, w: MA_P(0.45, -14, [1.55, 2.3], [0.2, 0.55], [0.9, -2.0], [0.7, -2.0]), s: MA_P(1.0, -6, [-1.62, 0.04], [0.34, 0.3], [0.9, -1.5], [0.5, -1.7]), f: MA_P(0.6, -10, [-1.1, 0.9], [0.4, 0.5], [0.7, -1.7], [0.4, -1.7]) },
  up:       { limb: 'fA', off: [-8, 16], hop: [0, 12], w: MA_P(0.5, -27, [-1.05, 1.5], [0.75, 1.5], [1.1, -1.2], [-0.5, -1.0]), s: MA_P(-0.85, 2, [2.72, 0.03], [-0.22, 0.06], [-1.7, -0.1], [0.75, -1.1]), f: MA_P(-0.5, -4, [2.2, 0.6], [-0.3, 0.3], [-1.2, -0.4], [0.8, -1.4]) },
  flash:    { limb: 'fA', off: [-6, 18], hop: [0, 62], flip: -1, w: MA_P(0.6, -32, [-0.7, 1.6], [0.9, 1.9], [-0.9, -0.5], [-0.7, -0.6]), s: MA_P(-0.7, 0, [2.4, 0.04], [0.4, 0.7], [-1.5, -0.1], [-1.2, -0.2]), f: MA_P(-0.2, -14, [1.5, 1.2], [0.8, 1.6], [-0.9, -0.5], [0.8, -1.0]) },
  axe:      { limb: 'fA', off: [-6, 24], hop: [18, 0], w: MA_P(-0.5, 0, [2.85, 0.08], [-0.2, 0.15], [-0.7, -0.8], [0.9, -1.3]), s: MA_P(0.45, -14, [1.02, 0.04], [-0.75, 0.55], [-1.2, -0.4], [0.9, -1.4]), f: MA_P(0.6, -19, [0.85, 0.75], [-0.85, 0.6], [-0.9, -0.8], [0.9, -1.6]) },
  split:    { limb: 'both', off: [0, 0], hop: [10, 36], w: MA_P(0.2, -30, [1.35, 2.3], [-0.7, 2.2], [0.7, -2.0], [0.3, -2.0]), s: MA_P(0, -14, [1.58, 0.02], [-1.58, 0.02], [1.35, -0.2], [-1.35, -0.2]), f: MA_P(0.1, -18, [1.0, 1.0], [-0.9, 1.0], [0.9, -0.9], [-0.6, -0.9]) },
  grab:     { limb: '', off: [-14, 24], w: MA_P(-0.1, -18, [0.7, 0.8], [-0.6, 0.9], [-0.7, -1.7], [-0.4, -1.8]), s: MA_P(0.5, -12, [1.0, 0.8], [-0.9, 0.2], [1.5, -0.2], [1.35, -0.3]), f: MA_P(-0.1, -14, [0.7, 0.6], [-0.6, 0.5], [2.4, -0.1], [2.2, -0.1]) },
};
const MA_KIT = { jab: ['straight', 'elbow', 'straight'], cross: ['over', 'straight', 'upper'], knee: ['knee'], kick: ['round', 'side', 'back'], upkick: ['up', 'flash'], stomp: ['axe'], fin: ['hay'], split: ['split'], grab: ['grab'] };
const maSwap = p => ({ ...p, legA: p.legB, legB: p.legA, armA: p.armB, armB: p.armA });   // (the same blow, off the other side)
const maTurned = p => ({ ...p, lean: -p.lean, legA: [-p.legA[0], -p.legA[1]], legB: [-p.legB[0], -p.legB[1]], armA: [-p.armA[0], -p.armA[1]], armB: [-p.armB[0], -p.armB[1]] });   // (the same body, now facing the other way: so a turn's a TURN, not a flip)
const maNear = (x, to) => x + Math.PI * 2 * Math.round((to - x) / (Math.PI * 2));
// between two poses: ub the body and legs, ua the arms (the hips go first - the fist comes after). whip: the long way round, just as it's written
function maMix(p, q, ub, ua, whip, turning) {
  const L = (x, y, u) => [lerp(whip ? x[0] : maNear(x[0], y[0]), y[0], u), lerp(x[1], y[1], turning ? Math.min(1, u * 2.4) : u)];   // (turning: knees and elbows come round the right way first)
  return { ...q, lean: lerp(p.lean, q.lean, ub), bob: lerp(p.bob, q.bob, ub), legA: L(p.legA, q.legA, ub), legB: L(p.legB, q.legB, ub), armA: L(p.armA, q.armA, ua), armB: L(p.armB, q.armB, ua) };
}
// the whole fight as one line of keys: [t, pose, which way they face, off, hop, how it gets there ('mv' / 'snap' / 'thru'), flip]
const MA_FIGHT = {};                                         // (worked out the first time it's needed: one for two fists, one for LANCE - he's only got the one arm)
const maFight = v => { const one = !!(v && v.look && v.look.oneArm); return MA_FIGHT[one] || (MA_FIGHT[one] = maKeys(one)); };
function maKeys(one) {
  const K = [], blows = [], h = x => { const v = Math.sin(x) * 43758.5453; return v - Math.floor(v); }, key = (t, p, face, off, hop, by, flip = 0) => { if (!K.length || t > K[K.length - 1].t + 0.004) K.push({ t, p, face, off, hop, by, flip }); };
  const far = (p, q) => ['legA', 'legB'].reduce((n, k) => n + Math.abs(p[k][0] - q[k][0]) + 0.4 * Math.abs(p[k][1] - q[k][1]), 0);
  const EV = []; for (const e of MA_EX) if (!EV.length || e[0] > EV[EV.length - 1][0]) EV.push(e);   // ('dbl': one blow, two clones)
  let end = 20.3, lastP = '', wasMv = '', hits = {}; key(20.0, MA_G, 1, 0, 0, 'mv');
  EV.forEach((e, i) => {
    const [t, sd, pre, mv, , , kind, type] = e, late = type === 'hurt' || type === 'blk', H = late ? t + 0.2 : t, nx = EV[i + 1] ? EV[i + 1][0] - H : 9, big = kind === 'big';
    if (['gslam', 'swing', 'toss'].includes(type)) { key(H, MA_G, sd, 0, 0, 'mv'); end = H + 0.1; return; }   // (a clone in their hands: that's its own thing)
    if (late) {                                                    // (it gets to them first: rocked back by it - or they catch it on their forearms)
      key(Math.max(end, t - 0.05), MA_G, sd, 0, 0, 'mv');
      key(t + 0.045, type === 'hurt' ? MA_P(-0.6, -9, [0.75, 0.6], [-0.35, 0.8], [0.2, -0.7], [-0.9, -0.6]) : MA_P(-0.1, -21, [0.8, 1.05], [-0.7, 1.1], [1.35, -2.0], [1.15, -2.1]), sd, type === 'hurt' ? -30 : -16, 0, 'thru'); end = t + 0.05;
    }
    const kit = MA_KIT[mv] || MA_KIT.jab; let n = kit[(hits[mv] = (hits[mv] === undefined ? -1 : hits[mv]) + 1) % kit.length]; if (H - end < 0.13 && (n === 'back' || n === 'flash')) n = n === 'back' ? 'side' : 'up';   // (no time to turn round)
    if (n === wasMv && n === 'straight') n = 'over'; wasMv = n;
    const M = MA_MOVES[n], was = K[K.length - 1]; let { w, s, f } = M, limb = M.limb, sw;
    if (limb === 'hA') { sw = !one && lastP === 'hA'; lastP = sw ? 'hB' : 'hA'; }                    // (fists: always the other one - if there IS one)
    else sw = far(was.p, maSwap(w)) < far(was.p, w);
    if (sw && limb !== 'both') { w = maSwap(w); s = maSwap(s); f = maSwap(f); limb = limb.replace('A', 'B'); }
    const fc = M.back ? -sd : sd, room = H - end, snap = Math.min(big ? 0.075 : 0.06, room * 0.4), sit = Math.min(big ? 0.12 : 0.07, room * 0.22), lead = big ? 0.42 : 0.3;
    if (room > lead + 0.12) { key(end + Math.min(0.15, room - lead), MA_G, sd, 0, 0, 'mv'); key(H - lead, MA_G, sd, 0, 0, 'mv'); }   // (time to breathe: back to a guard, on their toes)
    const leap = pre === 'fly' && room > 0.24, hp = M.hop || [0, 0];
    key(H - snap - sit, w, fc, sd * M.off[0], hp[0] + (leap ? 58 : 0), 'mv', leap && room > 0.34 && !M.flip && !M.back ? 1 : 0);   // DRAWN BACK - all the way...
    key(H - snap, maMix(s, w, 1.07, 1.07, true), fc, sd * M.off[0] * 1.15, hp[0] + (leap ? 62 : 0), 'mv');                          // ...and a hair further
    key(H, s, fc, sd * M.off[1], hp[1] + (leap ? 34 : 0), 'snap'); if (M.fold) { K[K.length - 1].fold = M.fold; K[K.length - 1].arm = limb === 'hB' ? 'armB' : 'armA'; }                                                                  // and it LANDS
    key(H + Math.min(0.045, nx * 0.15), maMix(s, f, 0.18, 0.1, true), fc, sd * M.off[1] * 1.06, hp[1] + (leap ? 28 : 0), 'thru');     // (held a moment, so it's SEEN)
    end = H + Math.min(big ? 0.15 : 0.13, nx * 0.36); key(end, f, fc, sd * M.off[1] * 0.7, 0, 'thru', M.flip || 0);                      // right through it
    if (limb) blows.push({ t: H, snap, limb, big, sd });
  });
  key(end + 0.25, MA_G, K[K.length - 1].face, 0, 0, 'mv'); return { K, blows };
}
// THEM, at any moment of the fight (just off the clock - so it's the same online, and on a replay): the pose, the way they face (+1 the army's side), how far along and up
function maBody(T, v) {
  const MA_KEYS = maFight(v).K; let lo = 0, hi = MA_KEYS.length - 1; if (T >= MA_KEYS[hi].t) lo = hi; else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (MA_KEYS[m].t <= T) lo = m; else hi = m; }
  const p = MA_KEYS[lo], q = MA_KEYS[lo + 1] || p, u = q === p ? 1 : clamp((T - p.t) / (q.t - p.t), 0, 1), sm = u * u * (3 - 2 * u);
  const ub = q.by === 'snap' ? u ** 1.3 : q.by === 'thru' ? 1 - (1 - u) ** 2 : sm, ua = q.by === 'snap' ? u ** 2.3 : q.by === 'thru' ? 1 - (1 - u) ** 2 : u * sm * 0.35 + sm * 0.65;
  const from = p.face === q.face ? p.p : maTurned(p.p), o = maMix(from, q.p, ub, ua, q.by === 'snap', p.face !== q.face), g = p.p === MA_G && q.p === MA_G ? Math.sin(Math.PI * u) : 0;
  if (q.fold) o[q.arm] = [o[q.arm][0], o[q.arm][1] - q.fold * Math.sin(Math.PI * clamp(ua, 0, 1))];   // (the elbow drives it: the fist comes STRAIGHT through from behind the shoulder)
  if (g) { o.bob += 3.2 * Math.sin(T * 15) * g; o.lean += 0.05 * Math.sin(T * 7.5) * g; o.armA = [o.armA[0] + 0.12 * Math.sin(T * 7.5) * g, o.armA[1]]; o.armB = [o.armB[0] - 0.12 * Math.sin(T * 7.5) * g, o.armB[1]]; }   // (up on their toes)
  return { pose: o, face: q.face, off: lerp(p.off, q.off, ub), hop: Math.max(0, lerp(p.hop, q.hop, sm)), turn: q.flip * Math.PI * 2 * sm * q.face };
}
// TIME STOPPED: a blow to each of them, on the beat (the first is what stops it, the last is what starts it again) - and how each one takes it:
// [when, the blow, how far off the floor it lifts them, how far round, how it folds them up]
const MA_SLOW = { on: 60.95, off: 63.27, rate: 0.045, gap: 82, rip: 0.06 };
const MA_HITS = [[60.95, 'kick', 26, -0.7, 'stag'], [61.27, 'cross', 10, -0.45, 'stag'], [61.52, 'knee', 34, 0.55, 'crouch'], [61.81, 'upkick', 74, -1.3, 'tumble'],
  [62.06, 'jab', 8, -0.35, 'stag'], [62.4, 'kick', 40, 1.5, 'tumble'], [62.69, 'upkick', 88, -1.7, 'tumble'], [63.27, 'fin', 30, -0.9, 'stag']];
const MA_LINE = MA_HITS.map(h => h[0]);
// the camera: [from, what it's on ('c' him / 'v' them / 'army' the front of it / 'mid'), zoom]
const MA_CAM = [[0, 'c', 2.2], [3.0, 'c', 1.2], [4.4, 'army0', 1.0], [6.0, 'v', 2.2], [9.4, 'army', 1.3], [11.5, 'v', 2.4], [14.5, 'army', 1.1], [16.6, 'v', 1.3], [18.4, 'front', 0.6], [19.6, 'v', 1.4], [46.5, 'v', 1.8],
  [49.1, 'v', 1.2], [50.0, 'v', 1.4], [60.3, 'v', 1.25], [60.95, 'v', 1.85], [63.2, 'v', 1.05]];
const madPups = [];
const maClampV = (a, x) => a.D < 0 ? clamp(x, Math.max(BLAST.left + 340, a.x + 220), BLAST.right - 340) : clamp(x, BLAST.left + 340, Math.min(BLAST.right - 340, a.x - 220));   // (never on top of him - nor near a blast line)
// how each clone comes in - no two in a row alike: [the approach, how high they leap, how close they stop, the blow they throw, spin on the way in]
const MA_STY = [
  { n: 'dash',  hop: 0,   d: 50, pre: 'run',    hit: 'cross',  spin: 0 },
  { n: 'leap',  hop: 120, d: 58, pre: 'fly',    hit: 'kick',   spin: 0 },
  { n: 'slide', hop: 0,   d: 44, pre: 'crouch', hit: 'upkick', spin: 0, low: 1 },
  { n: 'spin',  hop: 40,  d: 60, pre: 'kick',   hit: 'kick',   spin: 2 },
  { n: 'dive',  hop: 170, d: 46, pre: 'fly',    hit: 'jab',    spin: 0, dive: 1 },
  { n: 'flip',  hop: 150, d: 52, pre: 'tumble', hit: 'stomp',  spin: -1 },
  { n: 'knee',  hop: 60,  d: 42, pre: 'run',    hit: 'knee',   spin: 0 },
  { n: 'rush',  hop: 0,   d: 54, pre: 'push',   hit: 'fin',    spin: 0 }];
const MA_GAP = { army: 4840, them: 2800 };   // (how far out he summons them / how far out THEY start - from the middle of the stage, where they meet)
// a clone set piece's lead-up: running in along the floor (t0 -> t1) to gx, then leaping (t1 -> t2) to (fx, fy)
function maApproach(p, T, t0, t1, t2, gy, gx, fx, fy, pose) {
  if (T < t1) { const u = clamp((T - t0) / (t1 - t0), 0, 1); p.x = lerp(p.sx0, gx, u); p.y = gy; p.face = Math.sign(gx - p.sx0) || p.face; p.action.pose = maRun(p, p.stride || 16); }
  else if (T < t2) { const u = clamp((T - t1) / (t2 - t1), 0, 1), e = 1 - (1 - u) * (1 - u); p.x = lerp(gx, fx, u); p.y = lerp(gy, fy, e) - 50 * Math.sin(u * Math.PI); p.action.pose = CG_POSE.fly; }
  else { p.x = fx; p.y = fy; p.action.pose = pose; }
}
// the clones nearest them in the ring (or fresh ones, running in from off in the dimension)
function maTake(a, n, sides) {
  const pool = madPups.filter(p => p.ring && (p.st === 'wait' || p.st === 'run')).sort((p, q) => Math.abs(p.x - a.vx) - Math.abs(q.x - a.vx)), out = [];
  for (let k = 0; k < n; k++) {
    const want = sides[k] * a.D; let i = pool.findIndex(p => Math.sign(p.x - a.vx) === want), p;
    if (i < 0) i = pool.length ? 0 : -1;
    if (i >= 0) p = pool.splice(i, 1)[0]; else p = madPup(a.f, a, clamp(a.vx + want * 700, BLAST.left + 60, BLAST.right - 60), -want);
    p.ring = 0; p.st = 'set'; p.sx0 = p.x; out.push(p);
  }
  return out;
}   // (how far THEY come to meet the army)
const MA_STEP = { smash: 30, grab: 10, slamdown: 30, swing: 34, split: 0, jab: 40, cross: 60, knee: 50, kick: 95, upkick: 60, stomp: 35, fin: 140 };   // (how far each blow carries them)
const LIE_DY = LEG_UP + LEG_LOW - 4;
// THE HELLFIRE DIMENSION isn't on the stage at all: its script places the two of them, far out past the sides - so no wall,
// ring or linked side may move them. (THE PIT, the RING and the TIME CHAMBER used to pull whoever was in the later seat back
// onto the real stage every step: gone from the scene, with just the Time Chamber's white shimmer left where they should be.)
const inMadScene = f => !!(f && f.action && (f.action.type === 'madCb' || f.action.type === 'madVictim'));
// (who's locked into it: whoever knocked him out, if they're still in it - else the nearest of them)
function madFoe(f) {
  let k = f.madBy; if (k && k.minion && k.owner) k = k.owner;
  const ok = o => o && o !== f && fighters.includes(o) && !o.minion && !o.out && !o.dead && o.respawnTimer <= 0 && !allies(f, o);
  if (ok(k)) return k;
  return fighters.slice(0, REAL_FIGHTERS).filter(ok).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0] || null;
}
const maRun = (p, k = 16) => { const w = Math.sin(p.anim * k); return CG_P(0.6, -6, [1.1 * w, 0.6], [-1.1 * w, 0.5], [-0.9 * w, -0.6], [0.9 * w, -0.6]); };
const maWalk = p => { const w = Math.sin(p.anim * 9); return CG_P(0.08, -3, [0.45 * w, 0.25], [-0.45 * w, 0.25], [-0.3 * w, -0.3], [0.3 * w, -0.3]); };
function madPup(f, a, x, face) {                                   // one of the army
  const p = makeFighter({ name: 'CLONE', color: '#5a0a0a', energy: '#ff1a1a', x, controller: 'minion', char: 'COLBALIAS' });
  p.minion = true; p.owner = f; p.pup = true;
  p.look = f.arcadeBoss ? colbVariantLook(colbVariantAt(f, a.made)) : { ...f.look, bossAura: null, smoke: false, demonMeter: false };
  RB.statics.add(p.look);                                          // (online: a look never changes, so the rewind saves share it)   // (the BONUS BOSS: his army comes from every universe)
  Object.assign(p, { x, y: a.gy, face, vx: 0, vy: 0, halo: 0, invuln: 0, respawnTimer: 0, ground: true, anim: hash(madPups.length + a.made) * 6, seed: hash(a.made * 1.7) * 6 });
  p.action = { type: 'madPup', pose: CG_POSE.stand };
  p.st = 'wait'; p.tx = x; p.spd = 0; a.made++;
  madPups.push(p); return p;
}
function madPupFx(p, blood) {
  if (blood) { burst(p.x, p.y - 50, ['#1a0000', '#7a0b0b', '#ff1a1a', '#ffffff'], 24, 0, Math.PI, 600, { grav: 500 }); if (gore) burst(p.x, p.y - 50, BLOOD, 12, -Math.PI / 2, 1.4, 520, { grav: 900, stain: true }); }
  else burst(p.x, p.y - 10, ['#3a0000', '#6e6e78'], 8, -Math.PI / 2, 1, 160, { grav: -80 });
}
function madFate(a, p, fate, dir) {                                // (dir: away from them)
  p.side = dir;
  if (fate === 'burst') { madPupFx(p, true); p.st = 'gone'; return; }
  if (fate === 'slam') { p.st = 'lie'; p.lieT = 0; dust(p.x, a.gy, 14, 2.5); shake = Math.max(shake, 10); return; }
  p.st = 'air'; p.spinA = 0; p.spinV = dir * (fate === 'flip' ? -9 : 7); p.y -= 2;
  p.bounced = false;
  if (fate === 'fly') { p.vx = dir * 1250; p.vy = -650; }
  else if (fate === 'up') { p.vx = dir * 300; p.vy = -1500; }
  else { p.vx = -dir * 700; p.vy = -1100; p.side = -dir; }       // ('flip': thrown right over them)
}
function madPupsStep(a, dt, T, slow = 1) {                         // (slow: time's stopped for all of them - but the ones the script's posing)
  const gy = a.gy, real = dt;
  for (let i = madPups.length - 1; i >= 0; i--) {
    const p = madPups[i]; dt = p.st === 'hold' ? real : real * slow; p.anim += dt;
    if (p.st === 'walk' || p.st === 'run') {
      const d = p.tx - p.x, sp = p.spd * dt;
      if (Math.abs(d) <= sp) { p.x = p.tx; p.st = 'wait'; } else { p.x += Math.sign(d) * sp; p.face = Math.sign(d) || p.face; }
      p.action.pose = p.st === 'run' ? maRun(p, p.stride || 16) : p.st === 'walk' ? maWalk(p) : p.action.pose; p.y = gy;
    }
    if (p.st === 'wait' && p.ring && T >= 20.4) { const want = maSlot(a, p.ring, p.slot || 0); if (Math.abs(want - p.x) > 28) { p.st = 'run'; p.spd = 460; p.tx = want; } }   // (keeping round them as the fight moves)
    if (p.st === 'wait') { const b = Math.sin(p.anim * 7 + p.seed); p.action.pose = CG_P(0.2, -8 + 2 * b, [0.7, 0.5], [-0.6, 0.4], [1.0 + 0.2 * b, -1.5], [0.6, -1.7]); p.y = gy; p.face = Math.sign(a.vx - p.x) || p.face; }
    else if (p.st === 'in') {                                      // coming in at them
      const u = clamp((T - p.t0) / Math.max(0.05, p.t1 - p.t0), 0, 1);
      const S = p.sty || MA_STY[0], e = S.dive ? u * u : u;
      p.tx = a.vx + (p.inDir || 0) * (S.d + (p.room || 0)); p.x = lerp(p.x0, p.tx, e); p.face = Math.sign(a.vx - p.x) || p.face;
      p.y = gy - (S.dive ? S.hop * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (1 - u) * 2 : (p.hop || 0) * Math.sin(u * Math.PI)) + (S.low && u > 0.4 ? 14 : 0);
      let q = u < 0.85 ? (S.pre === 'run' ? maRun(p, p.stride || 16) : CG_POSE[S.pre] || maRun(p)) : CG_POSE[S.hit] || CG_POSE.cross;
      if (S.spin && u < 0.85) q = { ...q, spin: S.spin * Math.PI * 2 * u * (p.face || 1) };
      p.action.pose = q;
      if (u > 0.3 && Math.random() < dt * 25) ghosts.push({ fig: figureOf(p), life: 0.14, max: 0.14, color: '#ff1a1a' });
    } else if (p.st === 'strike') { p.x = lerp(p.x, a.vx + (p.inDir || 0) * ((p.sty || MA_STY[0]).d + 6), 1 - Math.exp(-dt * 30)); p.action.pose = CG_POSE[(p.sty || MA_STY[0]).hit] || CG_POSE.cross; p.y = gy; }
    else if (p.st === 'reel') {                                    // (rocked by a combo - the next blow's coming)
      p.reelT += dt; p.y = gy; const rk = Math.exp(-p.reelT * 9); p.action.pose = maMix(CG_P(-0.15, -14, [0.7, 0.9], [-0.55, 0.8], [0.3, -0.6], [0.1, -0.8]), CG_P(-0.85, -8, [0.95, 0.5], [-0.3, 0.6], [1.5, 0.3], [-1.6, 0.4]), rk, rk); p.face = Math.sign(a.vx - p.x) || p.face;
      if (p.reelT > 1.2) madFate(a, p, 'fly', -p.face);
    }
    else if (p.st === 'hold') {                                    // (set pieces: placed by the script)
      p.action.pose = p.holdPose || CG_POSE.fly;
    } else if (p.st === 'air') {
      p.vy += 2600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.spinA += p.spinV * dt;
      p.action.pose = { ...CG_POSE.tumble, spin: p.spinA };
      if (Math.random() < dt * 30) ghosts.push({ fig: figureOf(p), life: 0.18, max: 0.18, color: '#ff1a1a' });   // (a trail behind them)
      if (p.y >= gy && p.vy > 0) {
        p.y = gy; dust(p.x, gy, 10, 2);
        if (!p.bounced && Math.abs(p.vx) > 400) { p.bounced = true; p.vy = -p.vy * 0.35; p.vx *= 0.5; }   // (they BOUNCE)
        else { p.st = 'lie'; p.lieT = 0; }
      }
    }
    if (p.st === 'lie') { p.lieT += dt; p.action.pose = { ...CG_POSE.lie, spin: (p.side || 1) * Math.PI / 2 }; p.y = gy + LIE_DY; if (p.lieT > 3) { madPupFx(p, false); p.st = 'gone'; } }
    if (p.st === 'gone') { madPups.splice(i, 1); continue; }
    tickPose(p, dt);
  }
}
const maWaiting = (a, s) => madPups.filter(p => (p.st === 'wait' || p.st === 'run') && p.ring === s);
function maFillRing(a, T) {                                        // keep the ring round them topped up - more keep coming out of the pillar
  for (const s of [1, -1]) {
    const W = maWaiting(a, s).length + madPups.filter(p => p.st === 'run' && p.ring === s).length;
    if (W >= MAD_ARMY.ring || (a.fillAt && T < a.fillAt[s])) continue;
    a.fillAt = a.fillAt || {}; a.fillAt[s] = T + 0.12;
    const wx = s * a.D, x0 = clamp(a.vx + wx * 820, BLAST.left + 60, BLAST.right - 60);   // (running in out of the dimension, both sides, nonstop)
    const p = madPup(a.f, a, x0, -wx); p.ring = s; p.slot = W; p.st = 'run'; p.spd = 620; p.tx = maSlot(a, s, W);
  }
}
const maSlot = (a, s, n) => clamp(a.vx + s * a.D * (140 + n * 40 + hash(a.made) * 12), BLAST.left + 120, BLAST.right - 120);   // (CLOSE - the next one's always right there)
function startMadComeback(f) {
  f.madCbUsed = true; f.ultPower = 1; f.madBy = f.lastHitBy;          // (its bar was spent on the KO - see the KO code)
  const v = madFoe(f), L = stageL(), R = stageR(), mid = (L + R) / 2, gy = STAGE.y;
  const D = f.x < mid ? -1 : 1;                                        // (he's back on the side he went out on - the army's side)
  const M = mid, cb = M + D * MA_GAP.army, px = cb + D * 90, vx0 = M - D * MA_GAP.them;   // (the dimension goes on forever: VERY far apart - they meet in the middle of the stage)
  Object.assign(f, { respawnTimer: 0, shielding: false, vx: 0, vy: 0, x: cb, y: gy, ground: true, onPlatform: null, face: -D });
  f.invuln = Math.max(f.invuln || 0, 0.6);
  madPups.length = 0;
  f.action = { type: 'madCb', t: 0, songT: 0, x: cb, y: gy, gy, D, px, vx: vx0, v, f, ev: new Set(), ex: MA_EX.map(() => ({})), made: 0, pose: MAD_P.kneel,
               cam: { x: cb, y: gy - 60, z: 1.9, speed: 4 }, slashes: [], home: M, M };
  if (v) { v.shielding = false; v.vx = v.vy = 0; v.action = { type: 'madVictim', t: 0, by: f, pose: CG_POSE.stand }; v.x = vx0; v.y = gy; v.ground = true; v.face = D; }
  ultBanner = { t: 1.6, title: 'COMEBACK', name: 'THE ENDLESS ARMY', color: '#ff1a1a', who: f };
  for (let k = 0; k < 3; k++) auraWaves.push({ x: cb, y: gy - 60, t: -k * 0.08, dur: 0.6, max: 160 + k * 80, color: k % 2 ? '#ffffff' : '#7a0b0b' });
  burst(cb, gy - 60, ['#1a0000', '#7a0b0b', '#ff1a1a', '#ffffff'], 46, 0, Math.PI, 760, { grav: 0 }); ring(cb, gy - 40);
  shake = Math.max(shake, 16); sfx.huge ? sfx.huge() : sfx.slam();
  playMadSong(f);
}
function endMadComeback(f, a) {
  for (const p of madPups) madPupFx(p, true);
  madPups.length = 0;
  const v = a && a.v;
  if (v && v.action && v.action.type === 'madVictim') { v.action = null; v.invuln = Math.max(v.invuln || 0, 0.8); v.x = clamp(v.x, stageL() + 60, stageR() - 60); v.y = STAGE.y; v.vx = v.vy = 0; }   // (back on the stage when the dimension's gone)
  if (a) for (let k = 0; k < 3; k++) auraWaves.push({ x: f.x, y: a.gy - 60, t: -k * 0.08, dur: 0.6, max: 200 + k * 120, color: k % 2 ? '#ffffff' : '#ff1a1a' });
  f.action = null; f.invuln = Math.max(f.invuln || 0, 0.6); f.x = clamp(f.x, stageL() + 60, stageR() - 60); f.y = STAGE.y; f.vx = f.vy = 0;
  burst(f.x, f.y - 50, ['#1a0000', '#7a0b0b', '#ff1a1a', '#ffffff'], 30, 0, Math.PI, 600, { grav: 0 });   // (back on the stage)
}
function stepMadCb(f, a, dt) {
  a.songT += dt / uiRealRate();                                    // (song time - kept in step with the song itself, offline)
  if (f.madSong && f.madSong.el && !f.madSong.el.paused && !netActive()) { const ct = f.madSong.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; }
  const T = a.songT, A = MAD_ARMY, gy = a.gy, D = a.D, v = a.v, ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  f.vx = f.vy = 0; f.x = a.x; f.y = gy; f.ground = true; f.shielding = false; f.running = false;
  f.invuln = Math.max(f.invuln || 0, 0.4); f.bleed = null; f.fkStk = null;
  if (!v || !fighters.includes(v) || v.respawnTimer > 0 || v.out) { endMadComeback(f, a); return; }
  if (!v.action || v.action.type !== 'madVictim') v.action = { type: 'madVictim', t: 0, by: f, pose: CG_POSE.guard };
  if (T >= A.end) { endMadComeback(f, a); return; }
  // ---- HIM: kneeling, then up - sending them in
  f.face = Math.sign(v.x - f.x) || -D;
  const sgn = Math.floor(T / 0.28);
  if (T < 3.0) a.pose = madSignPose(T, { lean: 0.35, bob: -24, legA: [1.1, 1.8], legB: [-0.4, 1.9] });        // kneeling, weaving the signs
  else if (T < 3.4) a.pose = MAD_P.raise;                                                                       // (the pillar comes down)
  else if (T < 6.0) a.pose = madSignPose(T, { lean: 0.06, bob: -4, legA: [0.42, 0.1], legB: [-0.38, 0.08] });  // up, still signing as they pour out
  else { const q = { ...MAD_P.point }; q.bob += Math.sin(T * 3) * 1.5; a.pose = q; }
  if (T < 6.0 && (T < 3.0 || T >= 3.4) && a.lastSign !== sgn) {      // (a flicker of red at his hands on every sign)
    a.lastSign = sgn; const hx = f.x + f.face * 16, hy = f.y - (T < 3.0 ? 40 : 62);
    for (let k = 0; k < 5; k++) particles.push({ x: hx, y: hy, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, life: 0.3, max: 0.3, size: 2.5, color: k % 2 ? '#ff1a1a' : '#ffffff', type: 'bit', grav: 0 });
    auraWaves.push({ x: hx, y: hy, t: 0, dur: 0.18, max: 26, color: '#ff3a2a' });
  }
  // ---- THE PILLAR, and the army walking out of it
  if (T >= 3.0 && ev('pillar')) {
    a.pillarAt = T;
    for (let k = 0; k < 3; k++) auraWaves.push({ x: a.px, y: gy - 30, t: -k * 0.07, dur: 0.6, max: 180 + k * 90, color: k % 2 ? '#ffffff' : '#7a0b0b' });
    burst(a.px, gy - 20, ['#1a0000', '#7a0b0b', '#ff1a1a', '#ffffff'], 40, -Math.PI / 2, Math.PI, 700, { grav: 300 });
    shake = Math.max(shake, 22); sfx.slam();
    for (let k = 0; k < 4; k++) { const p = madPup(f, a, a.px - D * k * 6, -D); p.st = 'walk'; p.spd = 120; p.tx = a.px - D * (150 + k * 40); }
  }
  if (T >= 3.4 && T < 6.0 && madPups.length < A.crowd && T >= (a.nextOut || 0)) {
    a.nextOut = T + 0.16; const k = madPups.length;
    const p = madPup(f, a, a.px, -D); p.st = 'walk'; p.spd = 170; p.tx = a.px - D * (110 + (k % 8) * 34 + Math.floor(k / 8) * 17);
  }
  if (T >= 9.4 && ev('charge1')) { const M = a.M, d = Math.max(0, Math.min(...madPups.map(p => Math.abs(p.x - M))) - 260); for (const p of madPups) { p.st = 'run'; p.spd = d / (10.2 * uiRealRate()); p.tx = p.x - D * d; p.stride = 13 + hash(p.seed * 3.3) * 7; } }   // (the LONG run in - both runs in the song, 9.4 to 19.6)
  if (T >= 19.6 && ev('charge2')) {                                // the army fans out on THEIR side - nobody runs past them
    madPups.slice().sort((p, q) => Math.abs(p.x - a.vx) - Math.abs(q.x - a.vx)).forEach((p, i) => { p.ring = 1; p.slot = i; p.st = 'run'; p.spd = 760; p.tx = maSlot(a, 1, i) + (a.M - a.vx); });   // (their places round where THEY'LL stop)
  }
  if (T >= 20.4 && ev('farSide')) for (let k = 0; k < A.ring; k++) {   // ...and the far side BURSTS up out of the floor, already there round them
    const x = maSlot(a, -1, k), p = madPup(f, a, x, D); p.ring = -1; p.slot = k; p.st = 'wait'; p.y = gy;
    burst(x, gy - 30, ['#1a0000', '#7a0b0b', '#ff1a1a'], 10, -Math.PI / 2, 0.8, 420, { grav: 600 });
    auraWaves.push({ x, y: gy - 30, t: -k * 0.02, dur: 0.25, max: 60, color: '#ff1a1a' });
  }
  if (T >= 20.4 && T < 59.6) maFillRing(a, T);   // (after that no more come - it's the last of them)
  if (T >= 20.5 && ev('meet')) a.home = a.vx;
  // ---- THE FIGHT: blow by blow
  for (let i = 0; i < MA_EX.length; i++) {
    const e = MA_EX[i], st = a.ex[i], [t, s, pre, mv, fate, hurt, kind, type, from] = e, wx = s * D, hit = type === 'hurt' || type === 'blk' ? t + 0.2 : t;
    if (T < t - 0.4 || st.done) continue;
    if (!st.p && from >= 0 && a.ex[from].p && a.ex[from].p.st === 'reel') st.p = a.ex[from].p;   // (the combo: the same one, still reeling)
    if (!st.p && type === 'gslam') { if (a.held) st.p = a.held; else if (T >= t) { st.done = true; continue; } else continue; }   // (the one they're holding - once they've caught it)
    if (!st.p) {                                                   // the next one in: out of the ring on that side (or from further off)
      let p = maWaiting(a, s).sort((p1, p2) => Math.abs(p1.x - a.vx) - Math.abs(p2.x - a.vx))[0];
      if (!p) p = madPup(f, a, clamp(a.vx + wx * 640, BLAST.left + 60, BLAST.right - 60), -wx);
      const sty = MA_STY[(i * 3 + (i >> 3)) % MA_STY.length];
      p.ring = 0; p.st = 'in'; p.inDir = wx; p.sty = sty; p.x0 = p.x; p.t0 = T; p.t1 = t - 0.03; p.room = mv === 'knee' ? 14 : 30; p.tx = a.vx + wx * (sty.d + p.room); p.hop = sty.hop;   // (room: they stop at the END of the fist, so you see it land)
      st.p = p;
    }
    const p = st.p;
    if ((type === 'hurt' || type === 'blk' || type === 'trade') && T >= t && !st.hurt) {   // the clone throws one first...
      st.hurt = true; p.st = 'strike';
      if (type === 'blk') {                                        // ...into their guard
        burst(v.x + wx * 18, v.y - 60, ['#ffffff', A.cyan], 10, wx > 0 ? Math.PI : 0, 1.2, 380, { grav: 0 });
        auraWaves.push({ x: v.x + wx * 18, y: v.y - 60, t: 0, dur: 0.15, max: 40, color: A.cyan }); sfx.parry(); shake = Math.max(shake, 5);
        a.vx = maClampV(a, a.vx - wx * 16);
      } else {                                                     // ...and it LANDS
      v.damage += hurt * A.dmgK; v.hitFlash = 0.15; sfx.hit(0.9); shake = Math.max(shake, 8);
      burst(v.x, v.y - 60, ['#ffffff', '#ff1a1a'], 12, wx > 0 ? Math.PI : 0, 1, 420, { grav: 0 });
      if (gore) burst(v.x, v.y - 60, BLOOD, 8, -Math.PI / 2, 1.2, 300, { grav: 900, stain: true });
      if (type !== 'trade') a.vx = maClampV(a, a.vx - wx * 22);   // (knocked back a step)
      }
    }
    if (T >= hit && fate === 'held') {                             // CAUGHT - and up over their head it goes
      st.done = true; p.st = 'held'; a.held = p; a.heldAt = T; a.heldNext = MA_EX.find(x => x[8] === i) || null; a.heldSeq = MA_EX.filter(x => x[8] === i);
      sfx.whoosh(false); shake = Math.max(shake, 6);
      burst(p.x, v.y - 60, ['#ffffff', '#ffd23f'], 8, -Math.PI / 2, 1, 360, { grav: 0 });
      continue;
    }
    if (T >= hit && (type === 'swing' || type === 'toss') && a.held && a.held.st === 'held') {   // ...the one they're holding, USED on the next one
      const W = a.held;
      if (type === 'toss') { madFate(a, W, 'fly', wx); W.vx *= 1.5; W.vy *= 0.6; a.held = null; }   // (and finally hurled right into it)
      st.club = true; const cx = (W.x + p.x) / 2, cy = (W.y + p.y) / 2 - 30;
      for (let q = 0; q < 2; q++) auraWaves.push({ x: cx, y: cy, t: -q * 0.05, dur: 0.32, max: 150 + q * 90, color: q ? '#ff1a1a' : '#ffffff' });
      burst(cx, cy, ['#ffffff', '#ff1a1a', '#ffd23f'], 30, wx > 0 ? 0 : Math.PI, 1.0, 950, { grav: 0 });
      shake = Math.max(shake, 26); camPunch = 1; hitstop = Math.max(hitstop, 0.06); sfx.clash(true);
    }
    if (T >= hit && type === 'gslam') {                            // DRIVEN into the floor
      cracks.push({ x: p.x, y: gy, life: 3, max: 3, seed: T * 13.7 % 1000, size: 2.2 }); dust(p.x, gy, 34, 3.6); sfx.slam(); shake = Math.max(shake, 26); camPunch = 1;
      burst(p.x, gy - 10, ['#1a0000', '#7a0b0b', '#ff9a3a', '#ffffff'], 30, -Math.PI / 2, 1.3, 800, { grav: 900 });
      auraWaves.push({ x: p.x, y: gy - 10, t: 0, dur: 0.3, max: 160, color: '#ff9a3a' }); a.held = null;
    }
    if (T >= hit && fate === 'stag') {                             // a blow of the COMBO: it rocks them, and the next one's coming
      st.done = true; p.st = 'reel'; p.reelT = 0; p.x += wx * 24; p.face = -wx;
      a.vx = maClampV(a, a.vx + wx * 22);
      const hx = a.vx + wx * 70, hy = gy - 56;
      sfx.hit(0.8); shake = Math.max(shake, 7); camPunch = Math.max(camPunch, 0.3);
      burst(hx, hy, ['#ffffff', '#ffd23f'], 10, wx > 0 ? 0 : Math.PI, 0.7, 520, { grav: 0 });
      particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.08, max: 0.08, r: 16, type: 'impact' });
      continue;
    }
    if (T >= hit) {                                                // ...and they take it apart
      st.done = true; madFate(a, p, fate, wx);
      if (st.club && p.st === 'air') { p.vx *= 1.5; p.vy *= 1.2; }   // (hit with a WHOLE CLONE: they go a long way)
      const hx = a.vx + wx * (mv === 'knee' ? 62 : 94), hy = gy - (mv === 'stomp' ? 38 : mv === 'upkick' ? 92 : 54), big = kind === 'big';   // (right where the fist is)
      a.vx = maClampV(a, lerp(a.vx + wx * (MA_STEP[mv] || 40), a.home, 0.22));   // (every blow carries them into it - the fight MOVES - drifting back to the middle between)
      if (big) { hitstop = Math.max(hitstop, 0.05); }   // (a freeze on the BIG ones - the script keeps time with the song through it)
      camPunch = big ? 1 : 0.4; shake = Math.max(shake, big ? 22 : 9);
      sfx.hit(1); if (big) sfx.clash(true);
      burst(hx, hy, ['#ffffff', '#ffd23f', '#ff9a3a'], big ? 26 : 14, wx > 0 ? 0 : Math.PI, big ? 1.1 : 0.8, big ? 900 : 620, { grav: 0 });
      particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.12, max: 0.12, r: big ? 34 : 22, type: 'impact' });
      auraWaves.push({ x: hx, y: hy, t: 0, dur: big ? 0.24 : 0.14, max: big ? 105 : 44, color: '#ffffff' });
      dust(v.x, gy, big ? 10 : 5, big ? 2.5 : 1.5);
      if (big && (a.bigN = (a.bigN || 0) + 1) % 5 === 0) { impactFrame = 0.07; impactAt = { x: hx, y: hy, ang: wx > 0 ? 0 : Math.PI, all: false, focus: true }; }   // (every third big one: an IMPACT FRAME)
      if (kind === 'fire') { burst(hx, v.y - 55, FIRE, 34, wx > 0 ? 0 : Math.PI, 0.9, 760, { grav: -200 }); shake = Math.max(shake, 16); }
      if (kind === 'cut') { a.slashes.push({ t: T, x: hx, y: v.y - 55, dir: wx }); sfx.whoosh(true); }
      if (fate === 'slam' && pre === 'push') dust(p.x, gy, 20, 3);
    }
  }
  // ---- THEM: never still - walking up to it, sprinting in, and every blow carrying them across the stage
  if (a.base === undefined) a.base = a.vx;
  if (T < 20.5) {                                                  // (before the fight: the walk, then the sprint to meet them)
    const u1 = clamp((T - 6.0) / 3.5, 0, 1), u2 = clamp((T - 15.0) / 5.4, 0, 1);
    a.vx = a.base + D * (100 * u1 + (MA_GAP.them - 100) * u2);      // (a flat-out SPRINT - 500 px a second)
  }
  if (a.vd === undefined) a.vd = a.vx;
  const moving = Math.abs(a.vx - a.vd);
  a.vd = lerp(a.vd, a.vx, 1 - Math.exp(-dt * 14));
  const wk = Math.sin(T * 9), rn = Math.sin(T * 16);
  let vp = CG_POSE.stand, vface = D, hop = 0, off = 0, spin = 0, vx;
  if (T >= 6.0 && T < 9.4) vp = CG_P(0.08, -3, [0.45 * wk, 0.25], [-0.45 * wk, 0.25], [-0.3 * wk, -0.3], [0.3 * wk, -0.3]);   // walking up to it
  else if (T >= 9.4 && T < 11.5) vp = CG_POSE.guard;
  else if (T >= 11.5 && T < 14.5) { vp = CG_POSE.charge; if (Math.random() < dt * 30) particles.push({ x: a.vd + (Math.random() - 0.5) * 50, y: gy - Math.random() * 40, vx: 0, vy: -380, life: 0.35, max: 0.35, size: 2.5, color: Math.random() < 0.5 ? '#ffffff' : (v.energy || A.cyan), type: 'bit', grav: 0 }); }
  else if (T >= 14.5 && T < 15.0) vp = CG_P(0.25, -10 + 3 * rn, [0.8, 0.6], [-0.7, 0.4], [1.1, -1.6], [0.7, -1.8]);
  else if (T >= 15.0 && T < 20.5) { vp = CG_P(0.6, -6, [1.1 * rn, 0.6], [-1.1 * rn, 0.5], [-0.9 * rn, -0.6], [0.9 * rn, -0.6]); if (Math.random() < dt * 14) dust(a.vd, gy, 2, 1); }   // SPRINTING in to meet them
  const fighting = T >= 20.35 && T < MA_SLOW.on && !(a.held && a.held.st === 'held');
  if (fighting) {                                                  // THE FIGHT: see MA_KEYS
    const B = maBody(T, v); if (!a.trk) { a.trk = true; a.trkAt = T; }
    vp = B.pose; vface = B.face * D; hop = B.hop; off = B.off * D; if (B.turn) vp = { ...vp, spin: B.turn * D };
    if (T - a.trkAt > 0.1) vp.raw = true;                           // (already smooth - and FAST: nothing's to blur it. But eased into, out of the run or a throw)
    const b = maFight(v).blows.find(x => T >= x.t - x.snap && T < x.t);
    if (b && a.swung !== b.t) { a.swung = b.t; sfx.whoosh(b.big); if (b.big) dust(a.vd, gy, 6, 1.8); }   // (the wind of it going past - and a foot driven into the floor)
  } else { a.trk = false; if (a.held && a.held.st === 'held') { vp = CG_POSE.lift; vface = v.face || D; } }
  vx = a.vd + off;
  if ((moving > 25 || hop > 30) && T >= 17 && Math.random() < dt * 45) ghosts.push({ fig: figureOf(v), life: 0.2, max: 0.2, color: v.energy || '#ffffff' });   // (after-images when they move fast)
  // set pieces
  if (T >= 46.6 && ev('surPick')) { a.sur = maTake(a, 5, [0, 1, 2, 3, 4].map(k => (Math.cos(Math.PI + k / 4 * Math.PI) < 0 ? -1 : 1) * D)); a.sur.forEach((p, k) => { p.ang = Math.PI + (k / 4) * Math.PI; p.d0 = k * 0.07; }); }
  if (a.sur && T >= 46.6 && T < 47.5) {                            // FIVE of them break off and come for them - running in, then up into the air
    const sd = Math.sign(a.sur[Math.floor((T - 46.6) / 0.25) % 5].x - vx) || D;
    vp = CG_POSE.guard; vface = sd;
    for (const p of a.sur) { const cx = vx + Math.cos(p.ang) * 150, cy = gy - 70 + Math.sin(p.ang) * 105; maApproach(p, T, 46.6, 47.05 + p.d0 * 0.5, 47.5, gy, vx + Math.sign(Math.cos(p.ang) || p.x - vx) * 170, cx, cy, CG_POSE.fly); }
  }
  if (T >= 47.5 && T < 49.0) {                                     // SURROUNDED - five of them in the air, all round them
    vp = CG_POSE.charge;
    const u = clamp((T - 47.5) / 1.5, 0, 1);
    for (const p of a.sur || []) if (p.st === 'set') { const R = 150 * (1 - 0.3 * u); p.x = vx + Math.cos(p.ang) * R; p.y = gy - 70 + Math.sin(p.ang) * R * 0.7; p.face = Math.sign(vx - p.x) || 1; p.action.pose = CG_POSE.fly; }
    if (T >= 48.4 && Math.random() < dt * 30) particles.push({ x: vx + (Math.random() - 0.5) * 60, y: gy - Math.random() * 120, vx: 0, vy: -300, life: 0.3, max: 0.3, size: 2.5, color: Math.random() < 0.5 ? '#ffffff' : A.cyan, type: 'bit', grav: 0 });
  }
  if (T >= 49.04 && ev('dome')) {                                   // ...the DOME of cyan light
    for (const p of a.sur || []) if (p.st === 'set') { madFate(a, p, 'fly', Math.sign(p.x - vx) || 1); p.vy = -700; }
    for (let k = 0; k < 4; k++) auraWaves.push({ x: vx, y: gy - 60, t: -k * 0.06, dur: 0.7, max: 260 + k * 140, color: k % 2 ? '#ffffff' : A.cyan });
    burst(vx, gy - 60, ['#ffffff', A.cyan], 60, 0, Math.PI, 1000, { grav: 0 }); shake = Math.max(shake, 30); sfx.huge ? sfx.huge() : sfx.slam();
  }
  if (T >= 54.0 && T < 54.6) { vp = CG_POSE.charge; if (Math.random() < dt * 40) particles.push({ x: vx + (Math.random() - 0.5) * 50, y: gy - Math.random() * 40, vx: 0, vy: -400, life: 0.35, max: 0.35, size: 2.5, color: A.cyan, type: 'bit', grav: 0 }); }
  if (T >= 56.6 && ev('pilePick')) { a.pile = maTake(a, 3, [-1, 1, 1]); a.pileAt = vx; }
  if (a.pile && T >= 56.6 && T < 58.06) {                           // THREE of them charge in together and dive on them...
    const S = [[-1, 'jab', 0], [1, 'cross', 0], [D, 'stomp', -50]];
    a.pile.forEach((p, k) => { const [sd, ps, dy] = S[k], w = k < 2 ? sd * D : sd; maApproach(p, T, 56.6, 56.95 + k * 0.05, 57.3, gy, a.pileAt + w * 160, vx + (k < 2 ? w * 34 : 0), gy + dy, CG_POSE[ps]); if (T >= 57.3) p.face = Math.sign(vx - p.x) || -w; });
    if (T < 57.3) { vp = CG_POSE.guard; vface = Math.sign(a.pile[Math.floor((T - 56.6) / 0.23) % 3].x - vx) || D; }
  }
  if (T >= 57.3 && T < 58.06) {                                     // dragged down under three of them...
    vp = CG_POSE.kneel;
    if (ev('pile')) {
      v.damage += 6 * A.dmgK; v.hitFlash = 0.15; sfx.hit(0.9); shake = Math.max(shake, 10);
    }
  }
  if (T >= 58.06 && ev('break')) {                                  // ...and burst out of the pile
    for (const p of a.pile || []) if (p.st === 'set') { madPupFx(p, true); p.st = 'gone'; }
    burst(vx, gy - 50, ['#1a0000', '#7a0b0b', '#ff1a1a', '#ffffff'], 60, 0, Math.PI, 900, { grav: 400 }); if (gore) burst(vx, gy - 50, BLOOD, 30, -Math.PI / 2, 2, 700, { grav: 900, stain: true });
    for (let k = 0; k < 3; k++) auraWaves.push({ x: vx, y: gy - 50, t: -k * 0.06, dur: 0.5, max: 180 + k * 100, color: k % 2 ? '#ffffff' : '#ff1a1a' });
    shake = Math.max(shake, 28); sfx.slam();
  }
  if (T >= 59.9 && ev('regroup')) {                               // THE LAST OF THEM fall back into a line (the nearest few still come at them first)
    const N = MA_LINE.length, left = MA_EX.filter(e => e[0] >= 59.9).length;
    const pool = madPups.filter(p => p.ring && (p.st === 'wait' || p.st === 'run')).sort((p, q) => Math.abs(p.x - a.vx) - Math.abs(q.x - a.vx));
    const keep = Math.min(left, Math.max(0, pool.length - N)), mine = pool.slice(keep, keep + N);
    for (const p of pool.slice(keep + N)) { madPupFx(p, false); p.st = 'gone'; }
    while (mine.length < N) mine.push(madPup(f, a, clamp(a.vx - D * 1000, BLAST.left + 60, BLAST.right - 60), D));
    for (const p of mine) { p.ring = 0; p.st = 'run'; p.spd = 900; }
    a.lineUp = mine.sort((p, q) => (q.x - p.x) * D);
  }
  if (a.lineUp && !a.line) for (let k = 0; k < a.lineUp.length; k++) {   // (...and CHARGE, one behind another, the whole row of them)
    const p = a.lineUp[k], x = maClampV(a, a.vx - D * (56 + k * MA_SLOW.gap + Math.max(0, MA_SLOW.on - T) * 430));
    p.st = 'run'; p.stride = 14 + (k * 5) % 4; p.spd = T < 60.5 ? 1100 : 1500; p.tx = x;
  }
  const stopped = T >= MA_SLOW.on && T < MA_SLOW.off;
  if (T >= MA_SLOW.on && ev('line')) {                             // TIME STOPS. All of them, just as they were: in mid-stride
    for (const p of a.lineUp) { p.st = 'hold'; p.y = gy; p.face = D; p.fz = p.anim; p.lineDone = false; }
    a.line = { from: a.vx, dir: -D, pups: a.lineUp, xs: a.lineUp.map((p, k) => a.vx - D * (56 + k * MA_SLOW.gap)) };
    sfx.parry(); sfx.whoosh(true);
  }
  if (a.line) {                                // ...and THEY haven't stopped: down the row, a blow to each, on the beat
    const L = a.line, N = MA_LINE.length; let k = MA_LINE.findIndex(t => T < t); if (k < 0) k = N;
    const at = n => L.xs[n] - L.dir * 44, prev = k ? at(k - 1) : L.from, t0 = k ? MA_LINE[k - 1] : MA_SLOW.on, gap = k < N ? MA_LINE[k] - t0 : 1, g = T - t0;
    const dash = k < N ? clamp((T - (MA_LINE[k] - 0.13)) / 0.13, 0, 1) : 0, mv = k ? MA_HITS[k - 1][1] : 'guard'; vface = L.dir; hop = 0; spin = 0;
    vx = k < N ? lerp(prev + L.dir * 8 * Math.min(1, g / 0.12), at(k), easeOut(dash)) : at(N - 1) + L.dir * 90 * easeOut(clamp(g / 0.4, 0, 1));
    if (dash > 0) { vp = CG_POSE.run; if (MA_HITS[k][1] === 'kick') spin = L.dir * Math.PI * 2 * dash; hop = 26 * Math.sin(dash * Math.PI); }   // (through them, to the next)
    else if (g < Math.max(0.14, gap * 0.5) || k === N) { vp = k === N && g > 0.5 ? CG_POSE.guard : CG_POSE[mv]; hop = mv === 'upkick' ? 16 * Math.sin(clamp(g / 0.2, 0, 1) * Math.PI) : 0; }   // (the blow, held: see it)
    else vp = k === N - 1 ? CG_POSE.coil : CG_POSE.guard;           // (wound up for the last one)
    if (spin) vp = { ...vp, spin };
    else if (vp !== CG_POSE.run) vp = { ...vp, lean: vp.lean + 0.05 * Math.sin(T * 13), bob: vp.bob - 2 * Math.abs(Math.sin(T * 9)) };
    a.vx = a.vd = vx;
    if (stopped && Math.random() < dt * (dash > 0 ? 90 : 34)) ghosts.push({ fig: figureOf(v), life: 0.42, max: 0.42, color: A.cyan });
    for (let q = 0; q < N; q++) {
      const p = L.pups[q], [t, , up, rot, fold] = MA_HITS[q];
      if (T >= t && !p.lineDone) {                                 // HIT
        p.lineDone = true; sfx.hit(1); if (q % 2 || q === N - 1) sfx.clash(true); camPunch = 1; shake = Math.max(shake, 12);
      }
      if (p.st !== 'hold') continue;
      const go = MA_SLOW.off + (N - 1 - q) * MA_SLOW.rip, w = (T - MA_SLOW.on) * MA_SLOW.rate;
      if (T >= go) {                                               // ...and time's back. It all lands at once - down the row, one after another
        const dr = L.dir * (q % 3 === 1 ? -1 : 1); p.y -= up;
        madPupFx(p, true);
        if (q % 3 === 2) madFate(a, p, 'burst', dr); else { madFate(a, p, 'fly', dr); p.vx = dr * (850 + 170 * (q % 4)); p.vy = -620 - 260 * (q % 3); p.spinV = dr * (9 + q); }
        shake = Math.max(shake, 20); camPunch = 1; sfx.hit(1); continue;
      }
      if (T < t) { p.x = L.xs[q] + D * w * 260; p.y = gy; p.holdPose = maRun({ anim: p.fz + w * 2.2 }, p.stride || 16); p.face = D; }   // (barely moving at all)
      else { const u = 1 - Math.exp(-(T - t) * 5), n = u * 0.72 + 0.28 * clamp((T - t) / 2.3, 0, 1); p.x = L.xs[q] + L.dir * 26 * n; p.y = gy - up * n; p.holdPose = { ...CG_POSE[fold], spin: -L.dir * rot * n }; }   // (folded up round the blow, and coming off the floor)
    }
    if (T >= MA_SLOW.off && ev('timeback')) { shake = Math.max(shake, 34); sfx.huge ? sfx.huge() : sfx.slam(); sfx.clash(true); dust(vx, gy, 30, 3.5); auraWaves.push({ x: vx, y: gy - 60, t: 0, dur: 0.3, max: 170, color: '#ffffff' });
      for (const p of madPups) if (['wait', 'run', 'walk', 'in', 'strike', 'reel'].includes(p.st)) { madPupFx(p, true); madFate(a, p, 'fly', Math.sign(p.x - vx) || 1); } }   // (and any others still standing: gone with it)
  }
  v.x = vx; v.y = gy - hop; v.vx = v.vy = 0; v.ground = hop <= 0; v.onPlatform = null; v.face = vface; v.shielding = false;
  v.action.pose = vp;
  if (a.held && a.held.st === 'held') {                            // THE CLONE THEY'RE HOLDING - in their hands, wherever their hands go
    const p = a.held, N = a.heldNext, ez = u => u * u * (3 - 2 * u);
    let fc = v.face || D, arm = Math.PI, lean = -0.1, bob = -8, sp = 0, hp = 0;
    const g = clamp((T - a.heldAt) / 0.15, 0, 1); arm = lerp(1.6, Math.PI, ez(g));   // (hauled up over their head)
    if (N && N[7] === 'gslam' && T <= N[0]) {                      // the SPIN SLAM: up, a jump, a full flip with it - and DOWN into the floor
      const k = clamp((T - a.heldAt) / Math.max(0.3, N[0] - a.heldAt), 0, 1);
      if (k < 0.2) { const u = ez(k / 0.2); arm = lerp(1.6, Math.PI, u); bob = lerp(-8, -20, u); lean = 0.25 * u; }
      else {
        const u = (k - 0.2) / 0.8; hp = 170 * Math.sin(Math.PI * u); bob = -6;
        if (k < 0.82) { sp = fc * Math.PI * 2 * ez((k - 0.2) / 0.62); arm = Math.PI; lean = -0.1; }
        else { const w = (k - 0.82) / 0.18; arm = lerp(Math.PI, 0.55, w * w); lean = lerp(-0.1, 0.95, w); bob = lerp(-6, -22, w); }
      }
      if (k > 0.2 && Math.random() < dt * 70) ghosts.push({ fig: figureOf(p), life: 0.16, max: 0.16, color: '#ff1a1a' });
    } else {
      const E = (a.heldSeq || []).find(x => T < x[0] + 0.22);
      if (E && T >= E[0] - 0.26 && E[7] !== 'gslam') {             // THE CLUB: wound right back... and WHIPPED through the next one
        fc = E[1] * D; const pre = T < E[0], k = pre ? clamp((T - (E[0] - 0.26)) / 0.26, 0, 1) : clamp((T - E[0]) / 0.22, 0, 1);
        if (E[3] === 'swing') { arm = pre ? lerp(Math.PI, -2.2, ez(Math.min(1, k * 1.8))) : -2.2; if (pre && k > 0.55) arm = lerp(-2.2, 1.5, ((k - 0.55) / 0.45) ** 2); if (!pre) arm = lerp(1.5, 0.6, k); lean = pre ? lerp(-0.3, 0.6, k * k) : lerp(0.6, 0.3, k); bob = -14; }
        else if (E[3] === 'smash') { arm = pre ? lerp(Math.PI, -2.7, ez(Math.min(1, k * 2))) : 0.5; if (pre && k > 0.5) arm = lerp(-2.7, 0.5, ((k - 0.5) / 0.5) ** 2); lean = pre ? lerp(-0.35, 0.9, k * k) : 0.9; bob = pre ? -10 : -24; hp = pre ? 50 * Math.sin(Math.PI * k) : 0; }
        else { arm = 1.6; sp = pre ? fc * Math.PI * 2 * ez(k) : 0; lean = 0.1; bob = -12; hp = pre ? 30 * Math.sin(Math.PI * k) : 0; }   // (the 360 - and LET GO)
        if (Math.random() < dt * 70) ghosts.push({ fig: figureOf(p), life: 0.14, max: 0.14, color: '#ffffff' });
      }
    }
    const pz = { ...CG_P(lean, bob, [0.85, 0.5], [-0.8, 0.35], [arm, 0.05], [arm - 0.18, 0.08]), spin: sp, raw: true };
    v.face = fc; v.y = gy - hp; v.ground = hp <= 0; v.action.pose = pz;
    const tp = figureTips({ x: v.x, y: v.y, face: fc, look: v.look, disp: pz });
    if (tp) {
      const hx = (tp.hA.x + tp.hB.x) / 2, hy = (tp.hA.y + tp.hB.y) / 2, px0 = v.x, py0 = v.y - 42;
      let dx = hx - px0, dy = hy - py0; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      p.x = hx + dx * 36; p.y = hy + dy * 36 + 38;                 // (held by the legs: its hips just past their hands, head pointing out)
      p.face = fc; p.action.pose = { ...CG_POSE.tumble, spin: Math.atan2(dx, -dy), raw: true };
    }
    if (T - a.heldAt > 3) { madFate(a, p, 'fly', fc); a.held = null; }   // (never held for long)
  }
  madPupsStep(a, dt, T, stopped ? MA_SLOW.rate : 1);
  // ---- the camera
  let c = MA_CAM[0]; for (const k of MA_CAM) if (T >= k[0]) c = k;
  let tx = (f.x + v.x) / 2;
  if (c[1] === 'c') tx = f.x; else if (c[1] === 'v') tx = v.x;
  else if (c[1] === 'army0') tx = f.x - a.D * 300;   // (him and the army pouring out in front of him)
  else if (c[1] === 'front') { const r = madPups.filter(p => p.st === 'run'); if (r.length) tx = (v.x + r.reduce((m, p) => Math.abs(p.x - v.x) < Math.abs(m - v.x) ? p.x : m, r[0].x)) / 2; }
  else if (c[1] === 'army') { const r = madPups.filter(p => p.st === 'run'); if (r.length) tx = r.reduce((m, p) => Math.abs(p.x - v.x) < Math.abs(m - v.x) ? p.x : m, r[0].x); }
  if (a.camKey !== c) { a.camKey = c; if (Math.abs(tx - cam.x) > 900) a.camCut = 3; }   // (a long way to go: CUT there, don't pan)
  const cutNow = a.camCut > 0; if (cutNow) a.camCut--;
  a.cam = { x: tx, y: gy - (c[2] >= 1.8 ? 70 : 110), z: c[2], speed: cutNow ? 2000 : c[1] === 'army' ? 6 : 4 };
}
// BEHIND everyone: the pillar, the dark, and the army
function drawMadPillar() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'madCb' || a.songT === undefined) continue;
    const T = a.songT, A = MAD_ARMY, gy = a.gy;
    drawMadHell(a, T, gy);
    if (a.pillarAt !== undefined) {
      const W = A.pillarW, grow = clamp((T - a.pillarAt) / 0.25, 0, 1), fade = clamp((A.end - T) / 0.8, 0, 1);
      const top = gy - 2400, bot = lerp(top, gy, grow), pulse = 0.85 + 0.15 * Math.sin(T * 9);
      ctx.save(); ctx.globalAlpha = 0.18 * fade * pulse; ctx.fillStyle = '#ff2a1a'; ctx.fillRect(a.px - W * 1.3, top, W * 2.6, bot - top);
      ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = '#7a0b0b'; ctx.fillRect(a.px - W / 2, top, W, bot - top);
      ctx.globalAlpha = 0.6 * fade * pulse; ctx.fillStyle = '#ff3a2a'; ctx.fillRect(a.px - W * 0.1, top, W * 0.2, bot - top);
      ctx.restore();
    }
    const dark = (T >= 47.5 && T < 49.0) || (T >= 57.4 && T < 58.0) ? 0.6 : 0;
    if (dark) { const vb = viewBounds(); ctx.fillStyle = `rgba(0,0,0,${dark})`; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120); }
    for (const p of madPups) drawFighter(p);
  }
}
// THE HELLFIRE DIMENSION: the world's gone - a burning sky, a wall of fire on the horizon, and a flat black floor forever
function drawMadHell(a, T, gy) {
  const k = clamp(T / 0.6, 0, 1) * clamp((MAD_ARMY.end - T) / 0.3, 0, 1);
  if (k <= 0) return;
  const vb = viewBounds(), l = vb.l - 80, r = vb.r + 80, t = vb.t - 80, b = vb.b + 80, hz = gy - 150;
  ctx.save(); ctx.globalAlpha = k;
  let g = ctx.createLinearGradient(0, t, 0, gy);
  g.addColorStop(0, '#0a0000'); g.addColorStop(0.55, '#3a0503'); g.addColorStop(1, '#a3180a');
  ctx.fillStyle = g; ctx.fillRect(l, t, r - l, gy - t);
  // the wall of fire on the horizon (it rolls)
  for (let L = 0; L < 3; L++) {
    const col = ['#5a0804', '#c22a0c', '#ff7a1a'][L], amp = [150, 100, 55][L], sp = [1.3, 2.1, 3.2][L], step = 26;
    ctx.fillStyle = col; ctx.globalAlpha = k * [0.9, 0.75, 0.6][L]; ctx.beginPath(); ctx.moveTo(l, gy);
    for (let x = Math.floor(l / step) * step; x <= r + step; x += step) {
      const n = Math.floor(x / step), f = 0.5 + 0.5 * Math.sin(T * sp * 3 + n * 1.7 + L) * Math.sin(T * sp * 1.3 + n * 0.6);
      ctx.lineTo(x, gy - 20 - amp * (0.35 + 0.65 * f * (0.6 + 0.4 * hash(n * 3.1 + L))));
    }
    ctx.lineTo(r + step, gy); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = k;
  // the floor: flat, black, glowing at the seams
  g = ctx.createLinearGradient(0, gy, 0, b); g.addColorStop(0, '#2a0302'); g.addColorStop(0.15, '#120101'); g.addColorStop(1, '#050000');
  ctx.fillStyle = g; ctx.fillRect(l, gy, r - l, b - gy);
  ctx.strokeStyle = '#ff3a1a'; ctx.lineWidth = 3; ctx.globalAlpha = k * (0.8 + 0.2 * Math.sin(T * 7));
  ctx.beginPath(); ctx.moveTo(l, gy); ctx.lineTo(r, gy); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.globalAlpha = k * 0.35; ctx.beginPath();
  const cx = (vb.l + vb.r) / 2;
  for (let n = -14; n <= 14; n++) { const x = cx + n * 140 - ((cx % 140) + 140) % 140; ctx.moveTo(x, gy); ctx.lineTo(cx + (x - cx) * 3.2, b); }
  for (let n = 1; n <= 4; n++) { const y = gy + (b - gy) * (n * n) / 18; ctx.moveTo(l, y); ctx.lineTo(r, y); }
  ctx.stroke();
  // embers, rising
  for (let i = 0; i < 70; i++) {
    const h1 = hash(i * 1.37 + 0.5), h2 = hash(i * 2.91 + 1.1), life = 2.5 + h2 * 2, u = ((T + h1 * 9) / life) % 1;
    const x = l + h1 * (r - l) + Math.sin(T * 2 + i) * 20, y = gy + 20 - u * (gy - t + 40);
    ctx.globalAlpha = k * (1 - u) * 0.9; ctx.fillStyle = i % 3 ? '#ff8a2a' : '#ffd23f'; ctx.fillRect(x, y, 3 + h2 * 3, 3 + h2 * 3);
  }
  ctx.restore();
}
// IN FRONT: the lightning, the flashes, the cuts and the sword
function drawMadFront() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || a.type !== 'madCb' || a.songT === undefined || !a.v) continue;
    const T = a.songT, A = MAD_ARMY, v = a.v, vb = viewBounds(), full = c => { ctx.fillStyle = c; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120); };
    ctx.save();
    if (T >= 48.4 && T < 49.05) {                                  // the lightning, coming down on them
      ctx.strokeStyle = A.cyan; ctx.lineWidth = 4; ctx.shadowColor = A.cyan; ctx.shadowBlur = 16; ctx.lineCap = 'round';
      for (let b = 0; b < 3; b++) {
        const sd = Math.floor(T * 20) + b * 7; let x = v.x + (hash(sd) - 0.5) * 160, y = vb.t;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 1; k <= 8; k++) { y = lerp(vb.t, v.y - 40, k / 8); x = lerp(x, v.x, 0.25) + (hash(sd + k * 3.3) - 0.5) * 50; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
    if (T >= 49.0 && T < 49.35) { ctx.globalAlpha = 0.55 * (1 - (T - 49.0) / 0.35); full(A.cyan); ctx.globalAlpha = 1; }
    if (T >= MA_SLOW.on && T < MA_SLOW.off + 0.4) {                  // TIME'S STOPPED: the whole world goes cold and blue - and they don't
      const S = MA_SLOW, g = T - S.on, on = T < S.off, L = a.line, D = Math.sign((L && L.dir) || 1), y = a.gy - 58, W = vb.r - vb.l;
      if (on) {
        ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = 0.92; full('#1c9fc4'); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.6; full('#4f8fb8'); ctx.globalCompositeOperation = 'source-over';
        const w = g / 0.45;                                        // (it goes out from them in a ring as it stops)
        if (w < 1) { ctx.strokeStyle = '#ffffff'; for (let k = 0; k < 3; k++) { const r = W * 0.75 * easeOut(clamp(w - k * 0.09, 0, 1)); ctx.globalAlpha = (1 - w) * (0.9 - k * 0.25); ctx.lineWidth = (12 - k * 4) * (1 - w) + 1; ctx.beginPath(); ctx.arc((L ? L.from : v.x), y, Math.max(1, r), 0, Math.PI * 2); ctx.stroke(); } }
        if (g < 0.09) { ctx.globalAlpha = 0.85 * (1 - g / 0.09); full('#eafcff'); }
        ctx.globalAlpha = 1; for (const q of ghosts) drawFigure(q.fig, { alpha: 0.5 * q.life / q.max, tint: q.color });
      }
      if (L) for (let q = 0; q < MA_LINE.length; q++) {            // EVERY BLOW HANGS THERE: a burst off each one of them, still in the air - till time's back
        const t = MA_LINE[q], u = T - t; if (u < 0) continue;
        const go = S.off + (MA_LINE.length - 1 - q) * S.rip; if (T >= go) continue;
        const x = L.xs[q] + D * 6, yy = y - MA_HITS[q][2] * 0.5, big = q === MA_LINE.length - 1 ? 1.7 : 1, r0 = easeOut(clamp(u / 0.09, 0, 1)) * big, hang = 0.34 + 0.66 * Math.max(0, 1 - u / 0.3);
        ctx.globalAlpha = hang; ctx.fillStyle = u < 0.05 ? '#ffffff' : '#c8f6ff';
        ctx.beginPath(); for (let i = 0; i < 22; i++) { const an = i / 22 * Math.PI * 2 + q, r = i % 2 ? 12 * r0 : (34 + 44 * hash(i * 2.7 + q * 9)) * r0; ctx.lineTo(x + Math.cos(an) * r, yy + Math.sin(an) * r); } ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; for (let i = 0; i < 12; i++) { const an = hash(i * 5.1 + q) * Math.PI * 2, r = (50 + 70 * hash(i * 3.3 + q * 4)) * r0 + u * 6, z = 3 + 4 * hash(i + q * 7); ctx.fillRect(x + Math.cos(an) * r - z / 2, yy + Math.sin(an) * r * 0.8 - z / 2, z, z); }
        if (u < 0.22 && q) { const x0 = L.xs[q - 1], k = 1 - u / 0.22; ctx.globalAlpha = k; ctx.fillStyle = A.cyan; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x, yy - 9 * k); ctx.lineTo(x + D * 70, yy); ctx.lineTo(x, yy + 9 * k); ctx.fill(); }   // (the streak of them getting there)
      }
      ctx.globalAlpha = 1; if (on) drawFighter(v);
    }
    if (T >= MA_SLOW.off && T < MA_SLOW.off + 0.16) { const u = (T - MA_SLOW.off) / 0.16; ctx.globalAlpha = 0.75 * (1 - u); full('#8a0000'); ctx.globalAlpha = 1 - u; ctx.fillStyle = '#ffffff'; ctx.fillRect(vb.l - 60, v.y - 62, vb.r - vb.l + 120, 7 * (1 - u) + 1); ctx.globalAlpha = 1; }
    if (a.trk) for (const b of maFight(v).blows) {                          // THE SWING ITSELF: a streak behind the fist (or the foot) that's throwing it
      if (T < b.t - b.snap || T > b.t + 0.1) continue;
      const B0 = maBody(T, v), t1 = Math.min(T, b.t), t0 = b.t - b.snap, N = 12, fade = T > b.t ? 1 - (T - b.t) / 0.1 : 1;
      for (const lim of b.limb === 'both' ? ['fA', 'fB'] : [b.limb.replace('k', 'f')]) {
        const P = []; for (let k = 0; k <= N; k++) { const q = maBody(lerp(t0, t1, k / N), v), tp = figureTips({ x: v.x + (q.off - B0.off) * a.D, y: a.gy - q.hop, face: q.face * a.D, look: v.look, disp: { ...q.pose, spin: q.turn * a.D } }); if (tp) P.push(tp[lim]); }
        for (const [wd, col, al] of [[b.big ? 26 : 16, v.energy || A.cyan, 0.4], [b.big ? 13 : 8, '#ffffff', 0.85]]) {
          ctx.globalAlpha = al * fade; ctx.strokeStyle = col; ctx.lineCap = 'round';
          for (let k = 1; k < P.length; k++) { ctx.lineWidth = wd * (k / N) ** 1.5 * (0.4 + 0.6 * fade) + 0.5; ctx.beginPath(); ctx.moveTo(P[k - 1].x, P[k - 1].y); ctx.lineTo(P[k].x, P[k].y); ctx.stroke(); }
        }
      }
      ctx.globalAlpha = 1;
    }
    for (const s of a.slashes) {                                   // the cuts: white crescents
      const k = (T - s.t) / 0.2; if (k < 0 || k > 1) continue;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7 * (1 - k) + 1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(s.x, s.y, 70 + 20 * k, s.dir > 0 ? -1.3 : Math.PI - 1.3 + 0.0, s.dir > 0 ? 1.1 : Math.PI + 1.1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

function madMeteorHits(M) {                                        // anyone (not his side) inside the rock
  const o = M.owner;
  for (const t of fighters) {
    if (t === o || allies(o, t) || M.hit.has(t) || t.respawnTimer > 0 || t.out || t.dead || t.halo > 0 || isIntangible(t)) continue;
    const dx = Math.max(0, Math.abs(t.x - M.x) - (t.w || 40) / 2), py = clamp(M.y, t.y - hurtH(t), t.y);
    if (Math.hypot(dx, M.y - py) > MADCB.r) continue;
    M.hit.add(t);
    ultHitCtx = true; knock(t, MADCB.hit, M.dir, M.power, t.x, t.y - 55); ultHitCtx = false;
    burst(t.x, t.y - 55, ['#ffffff', '#ffb02e', '#ff5a1a', '#3a2418'], 30, M.dir > 0 ? 0 : Math.PI, 1.2, 900, { grav: 300 });
    shake = Math.max(shake, 26); hitstop = Math.max(hitstop, 0.1); sfx.clash(true);
  }
}
function updateMadMeteors(dt) {
  for (let i = madMeteors.length - 1; i >= 0; i--) {
    const M = madMeteors[i]; M.t += dt;
    if (!fighters.includes(M.owner) && M.t < M.flyAt) { madMeteors.splice(i, 1); continue; }   // (gone before they ever came in)
    if (M.t < M.flyAt) continue;                                   // (the warning: their paths glowing in the sky)
    const u = clamp((M.t - M.flyAt) / MADCB.fly, 0, 1);
    M.x = lerp(M.x0, M.x1, u); M.y = lerp(M.y0, M.y1, u); M.rot += dt * 1.4 * M.dir;
    if (!M.boom) {
      madMeteorHits(M);
      shake = Math.max(shake, 4 + 10 * u);
      if (Math.random() < dt * 40) burst(M.x - M.dir * MADCB.r * 0.6, M.y - MADCB.r * 0.4, ['#ffb02e', '#ff5a1a', '#3a2418', '#1a1010'], 3, Math.atan2(M.y0 - M.y1, M.x0 - M.x1), 0.6, 260, { grav: -60 });
    }
    if (u >= 1 && !M.boom) {                                       // ...and they MEET in the middle of the stage
      M.boom = true; M.boomT = M.t;
      if (M.side < 0) {
        for (let k = 0; k < 4; k++) auraWaves.push({ x: M.x1, y: STAGE.y - 40, t: -k * 0.06, dur: 0.7, max: 300 + k * 160, color: k % 2 ? '#ffffff' : '#ff5a1a' });
        burst(M.x1, STAGE.y - 60, ['#ffffff', '#ffd23f', '#ff5a1a', '#3a2418', '#1a1010'], 90, -Math.PI / 2, Math.PI, 1400, { grav: 600 });
        shake = Math.max(shake, 44); camPunch = 1; hitstop = Math.max(hitstop, 0.12); sfx.clash(true); if (sfx.huge) sfx.huge();
      }
    }
    if (M.boom && M.t - M.boomT > 0.7) madMeteors.splice(i, 1);
  }
}
function drawMadMeteors() {
  if (!madMeteors.length) return;
  const R = MADCB.r;
  ctx.save();
  for (const M of madMeteors) {
    if (M.t < M.flyAt || (!M.boom && M.t < M.flyAt + 0.25)) {     // THE WARNING: the path, burning in the sky
      const k = clamp(M.t / 0.4, 0, 1), pulse = 0.8 + 0.2 * Math.sin(M.t * 14);   // (never fades right out)
      ctx.globalAlpha = 0.1 * k * pulse; ctx.strokeStyle = '#ff2a1a'; ctx.lineCap = 'round';
      ctx.lineWidth = R * 2; ctx.beginPath(); ctx.moveTo(M.x0, M.y0); ctx.lineTo(M.x1, M.y1); ctx.stroke();
      ctx.globalAlpha = 0.7 * k * pulse; ctx.lineWidth = 4; ctx.setLineDash([24, 18]); ctx.lineDashOffset = -M.t * 120 * M.dir;
      ctx.beginPath(); ctx.moveTo(M.x0, M.y0); ctx.lineTo(M.x1, M.y1); ctx.stroke(); ctx.setLineDash([]);
    }
    if (M.t < M.flyAt) continue;
    if (M.boom) {                                                  // the impact: a white-hot flash, fading
      const e = (M.t - M.boomT) / 0.7;
      ctx.globalAlpha = clamp(1 - e, 0, 1); ctx.fillStyle = e < 0.15 ? '#ffffff' : '#ffb02e';
      ctx.beginPath(); ctx.arc(M.x1, STAGE.y - 40, R * (1 + e * 1.2), 0, Math.PI * 2); ctx.fill();
      continue;
    }
    const ang = Math.atan2(M.y1 - M.y0, M.x1 - M.x0);
    for (let q = 6; q >= 1; q--) {                                 // the fire trail
      ctx.globalAlpha = 0.16 * (7 - q) / 6;
      ctx.fillStyle = q > 3 ? '#ff5a1a' : '#ffd23f';
      ctx.beginPath(); ctx.arc(M.x - Math.cos(ang) * q * R * 0.42, M.y - Math.sin(ang) * q * R * 0.42, R * (1.05 - q * 0.07), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#ff7a1a';              // the glow round it
    ctx.beginPath(); ctx.arc(M.x, M.y, R * 1.12, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(M.x, M.y); ctx.rotate(M.rot);
    const g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
    g.addColorStop(0, '#6b4a34'); g.addColorStop(0.7, '#3a2418'); g.addColorStop(1, '#1a0f0a');
    ctx.fillStyle = g; ctx.beginPath();
    for (let j = 0; j < 14; j++) { const th = j / 14 * Math.PI * 2, rr = R * (0.92 + 0.08 * Math.sin(M.seed + j * 2.3)); j ? ctx.lineTo(Math.cos(th) * rr, Math.sin(th) * rr) : ctx.moveTo(Math.cos(th) * rr, Math.sin(th) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';                            // craters
    for (let j = 0; j < 6; j++) { const th = M.seed + j * 1.7, d = R * (0.2 + 0.12 * j); ctx.beginPath(); ctx.arc(Math.cos(th) * d * 0.8, Math.sin(th) * d * 0.8, R * (0.08 + 0.03 * (j % 3)), 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 5; ctx.globalAlpha = 0.85;   // glowing cracks
    for (let j = 0; j < 4; j++) { const th = M.seed * 0.7 + j * 1.6; ctx.beginPath(); ctx.moveTo(Math.cos(th) * R * 0.1, Math.sin(th) * R * 0.1); ctx.lineTo(Math.cos(th + 0.3) * R * 0.5, Math.sin(th + 0.3) * R * 0.5); ctx.lineTo(Math.cos(th - 0.1) * R * 0.85, Math.sin(th - 0.1) * R * 0.85); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}

// ---------------- COLTEN'S ULTIMATE: THE SUN (Escanor's Cruel Sun) ----------------
// He rises SLOWLY into the air, one hand raised, and a little sun forms over it - growing bigger and bigger and bigger for
// the whole of the clip (sounds/battle/colten-sun.mp3 = 3:27 - 3:43 of the song, + a tail) - then he COMPRESSES it down into
// a blinding little star and THROWS it: it hits the ground and the WHOLE floor explodes. The music fades out as it lands.
// He has HYPER ARMOR while he charges it (he takes damage, nothing moves him). When it's over, he's back to normal.
const SUN = { throwAt: 16.55, compress: 15.5, rise: 150, riseT: 12, rMax: 300, rMin: 8,   // (rMax 150 -> 300: it keeps growing - bigger and bigger - right up till he compresses it)
              fall: 0.55, speed: 1500, end: 19.0, fadeOut: 2.4, vol: 1.0,   // (throwAt: ON the hit right after the music cuts out, 3:43.5)
              hit: { dmg: 26, base: 640, growth: 7.5, angle: 72 }, airSafe: 280,
              core: '#fffbe0', mid: '#ffd23f', outer: '#ff8a1a', edge: '#ff3a0a' };
// THE OPENING: before he rises, ONE big lunging cut with the greatsword. Anyone it hits is STOPPED dead - frozen right where
// they are (nothing else can touch them) until the sun comes down: it's thrown straight AT them and can't miss. If the cut
// misses, the ult goes on just the same and the sun hits the floor (the whole-floor explosion, as before).
// THE THROW: the sun HOMES IN on the nearest of them - slow enough, and turning slowly enough, to be dodged (run, jump,
// Z vanish through it). It explodes on whoever it hits, or when it hits the ground.
const SUN_HOME = { speed: 760, turn: 2.4, life: 2.3 };
// THE SUN BURNS: touch it while it's growing and you're SUCKED IN - dragged to its heart and held there, burning (more the
// bigger it's got), right through the compress and the throw - carried inside it into the explosion. A PERFECT BLOCK (or a
// dodge) as it reaches you is the only way not to be taken.
const SUN_BURN = { tick: 0.2, dmg0: 0.3, dmg1: 1.0, pull: 4.5, reach: 18 };
const sunTarget = (f, S) => { let best = null, bd = 1e9;
  for (const t of fighters) { if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0) continue;
    const d = Math.hypot(t.x - S.x, t.y - 45 - S.y); if (d < bd) { bd = d; best = t; } }
  return best; };
const SUN_STRIKE = { time: 0.42, cutAt: 0.12, hitTo: 0.32, lunge: 170, r: 64 };
const SUN_STRIKE_POSE = {
  wind: pose({ lean: -0.3, bob: -10, legA: [0.9, 0.8], legB: [-0.7, 0.3], armA: [2.6, 0.4], armB: [2.4, 0.5], sw: 2.9 }),     // drawn back high
  cut: pose({ lean: 0.55, bob: -14, legA: [1.2, 0.7], legB: [-1.0, 0.1], armA: [1.35, 0.05], armB: [1.2, 0.1], sw: 1.25 }),   // swept through
};
const SUN_POSE = {
  raise: pose({ lean: -0.15, bob: -2, legA: [0.35, 0.5], legB: [-0.3, 0.7], armA: [3.05, 0.05], armB: [-0.6, -0.5] }),        // hand up to the sun
  strain: pose({ lean: -0.25, bob: -4, legA: [0.5, 0.8], legB: [-0.4, 0.9], armA: [3.0, 0.15], armB: [2.7, 0.25] }),         // both hands - compressing it
  throwP: pose({ lean: 0.6, bob: -6, legA: [0.2, 0.9], legB: [-0.9, 0.5], armA: [1.2, 0.05], armB: [-1.4, -0.4] }),          // hurled down at them
};
let sunSongEl = null;
function playSunSong(f) {
  stopSunSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio('sounds/battle/colten-sun.mp3'); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(SUN.vol * settings.master * settings.music * 1.6, 0, 1);
  el.play().catch(() => {});
  const h = { el, at: performance.now() }; f.sunSong = h;
  return h;
}
function stopSunSong(f) { if (f && f.sunSong) { try { f.sunSong.el.pause(); } catch (e) {} f.sunSong = null; } }
const sunR = T => T < SUN.compress ? lerp(SUN.rMin, SUN.rMax, Math.pow(clamp(T / SUN.compress, 0, 1), 1.6))   // (slowly... then BIG)
                : T < SUN.throwAt ? lerp(SUN.rMax, 30, easeOut((T - SUN.compress) / (SUN.throwAt - SUN.compress))) : 30;
const sunAt = (f, T) => { const r = sunR(T); return { x: f.x + f.face * 6, y: f.y - 128 - r, r }; };   // (over his raised hand)
function startCruelSun(f, comeback = false) {
  f.action = { type: 'cruelSun', t: 0, songT: 0, x0: f.x, y0: f.y, ev: new Set(), comeback };
  f.vx = f.vy = 0;
  playSunSong(f);
}
// COLTEN'S COMEBACK: knocked out on his LAST STOCK WITH A FULL METER (once a match) - he never goes out: he's back in the middle of the stage
// and it's THE SUN - and this one's explosion launches with INSANE force (SUN_CB.hit). It can still be PERFECT BLOCKED (the
// opening cut, and the explosion itself - block as it goes off).
const SUN_CB = { hit: { dmg: 30, base: 1500, growth: 10, angle: 38 }, invuln: 1.2 };   // (angle: out toward the edge - straight up barely ever KOs)
function startSunComeback(f) {
  f.sunCbUsed = true; f.ult = 0; f.ultPower = 1;
  const cx = (stageL() + stageR()) / 2;
  Object.assign(f, { respawnTimer: 0, shielding: false, vx: 0, vy: 0, x: cx, y: STAGE.y, ground: true, onPlatform: null });
  f.invuln = Math.max(f.invuln || 0, SUN_CB.invuln);
  ultBanner = { t: 1.4, title: 'COMEBACK', name: 'THE SUN', color: SUN.mid, who: f };
  for (let k = 0; k < 3; k++) auraWaves.push({ x: cx, y: STAGE.y - 60, t: -k * 0.08, dur: 0.6, max: 160 + k * 80, color: k % 2 ? '#ffffff' : SUN.outer });
  burst(cx, STAGE.y - 60, [SUN.core, SUN.mid, SUN.outer, '#ffffff'], 50, 0, Math.PI, 800, { grav: -100 }); shake = Math.max(shake, 16); sfx.huge ? sfx.huge() : sfx.slam();
  startCruelSun(f, true);
}
function stepCruelSun(f, a, dt) {
  a.songT += dt / uiRealRate();
  if (f.sunSong && f.sunSong.el && !f.sunSong.el.paused && !netActive()) { const ct = f.sunSong.el.currentTime; if (ct > 0.05 && Math.abs(ct - a.songT) < 0.6) a.songT = ct; }   // (offline: locked to the song)
  const T = a.songT, ev = k => (a.ev.has(k) ? false : (a.ev.add(k), true));
  a.frozen = a.frozen || [];
  if (T < SUN_STRIKE.time) {                                      // THE OPENING CUT: a lunge, the greatsword swept through
    const K = SUN_STRIKE;
    if (a.sx === undefined) a.sx = a.x0;
    a.pose = T < K.cutAt ? SUN_STRIKE_POSE.wind : SUN_STRIKE_POSE.cut;
    const nx = a.stopX !== undefined ? a.stopX : a.sx + f.face * K.lunge * easeOut(clamp(T / K.hitTo, 0, 1));   // (the lunge stops dead when the cut lands)
    a.x0 = stageDef.ring || wideFloor() ? nx : clamp(nx, STAGE.x + 20, STAGE.x + STAGE.w - 20);
    f.x = a.x0; f.y = a.y0; f.vx = f.vy = 0;
    if (T >= K.cutAt && ev('cut')) { slashLine(f.x + f.face * 70, f.y - 70, f.face > 0 ? 0.35 : Math.PI - 0.35, 260, 0.22); sfx.slash(1.3); sfx.whoosh(true); }
    if (T >= K.cutAt && T <= K.hitTo) {
      const B = bladeSeg(f), hx = f.x + f.face * 90, hy = f.y - 60;
      for (const t of fighters) {
        if (t === f || allies(f, t) || a.frozen.includes(t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || isIntangible(t)) continue;
        if (!circleHitsFighter(hx, hy, K.r, t) && !(B && bladeTouch(B, t))) continue;
        if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) { perfectBlock(t, {}, t.x, t.y - 55); continue; }   // (a PERFECT block still turns it away)
        if (unstoppable(t)) { knock(t, { dmg: 6, base: 0, growth: 0, angle: 45 }, f.face, powerOf(f), t.x, t.y - 55); continue; }   // (can't be stopped)
        t.damage += 6 * powerOf(f); t.hitFlash = 0.12; t.shielding = false;
        t.action = { type: 'sunFrozen', t: 0, by: f, x: t.x, y: t.y };  // STOPPED
        t.vx = t.vy = 0; a.frozen.push(t);
        if (a.stopX === undefined) a.stopX = f.face > 0 ? Math.min(f.x, t.x - 80) : Math.max(f.x, t.x + 80);   // (he stays in front of them)
        hitstop = Math.max(hitstop, 0.18); shake = Math.max(shake, 16); impactFrame = Math.max(impactFrame, 0.08);
        impactAt = { x: t.x, y: t.y - 55, ang: 0, all: false, focus: true };
        burst(t.x, t.y - 55, [SUN.core, SUN.mid, '#ffffff'], 30, 0, Math.PI, 700, { grav: 0 }); ring(t.x, t.y - 55); sfx.clash(true);
        painTexts.push({ x: t.x, y: t.y - 150, t: 1.0, max: 1.0, text: 'STOPPED!', big: true });
      }
    }
    return;
  }
  a.frozen = a.frozen.filter(t => fighters.includes(t) && t.respawnTimer <= 0 && t.action && t.action.type === 'sunFrozen');
  // he rises slowly... and after the throw drifts back down
  const up = T < SUN.throwAt ? SUN.rise * easeInOut(clamp(T / SUN.riseT, 0, 1)) : SUN.rise * (1 - easeInOut(clamp((T - SUN.throwAt - 0.6) / 1.6, 0, 1)));
  f.x = a.x0; f.y = a.y0 - up; f.vx = f.vy = 0; f.ground = up < 1; f.onPlatform = null;
  if (song_fade(f, T)) {}
  const S = sunAt(f, T);
  a.pose = T < SUN.compress ? SUN_POSE.raise : T < SUN.throwAt ? SUN_POSE.strain : SUN_POSE.throwP;
  a.caught = (a.caught || []).filter(t => fighters.includes(t) && t.respawnTimer <= 0 && t.action && t.action.type === 'sunFrozen' && t.action.inSun);
  if (T < SUN.throwAt) {
    const k = clamp(T / SUN.compress, 0, 1);
    sunCatch(f, a, S, dt);                                          // (it SUCKS IN anyone who touches it - and burns them)
    shake = Math.max(shake, 1 + 6 * k * k);
    if (Math.random() < dt * (10 + 40 * k)) burst(S.x + (Math.random() - 0.5) * S.r, S.y + (Math.random() - 0.5) * S.r, [SUN.mid, SUN.outer, '#ffffff'], 1, 0, Math.PI, 120 + 200 * k, { grav: -40 });
    if (k > 0.3 && Math.random() < dt * 10 * k) particles.push({ x: a.x0 + (Math.random() - 0.5) * 600, y: STAGE.y - 2, vx: 0, vy: -100 - Math.random() * 300, life: 0.8, max: 0.8, size: 2 + Math.random() * 3, color: Math.random() < 0.5 ? SUN.outer : SUN.mid, type: 'bit', grav: -100 });   // (the heat lifting off the ground)
    if ((a.waveT = (a.waveT || 0) - dt) <= 0) { a.waveT = 1.2 - 0.9 * k; auraWaves.push({ x: S.x, y: S.y, t: 0, dur: 0.6, max: S.r * 1.6, color: SUN.outer }); }
    if (T >= SUN.compress && ev('compress')) { sfx.parry(); ring(S.x, S.y); }
    if (T >= SUN.compress) shake = Math.max(shake, 10);
    return;
  }
  if (ev('throw')) {                                             // THROWN - it HUNTS the nearest of them (or whoever the cut stopped)
    const v = a.frozen[0]; let o = v || sunTarget(f, S);
    if (o && a.caught.includes(o)) o = fighters.filter(t => t !== f && !allies(f, t) && t.respawnTimer <= 0 && !t.out && !t.dead && !a.caught.includes(t)).sort((p, q) => Math.hypot(p.x - S.x, p.y - S.y) - Math.hypot(q.x - S.x, q.y - S.y))[0] || null;   // (not the ones inside it)
    const tx = o ? o.x : a.x0 + f.face * 200, ty = o ? o.y - 45 : STAGE.y;
    a.shot = { x: S.x, y: S.y, ang: Math.atan2(ty - S.y, tx - S.x), sp: v ? SUN.speed : SUN_HOME.speed, r: 30, t: 0, target: o };
    a.shot.vx = Math.cos(a.shot.ang) * a.shot.sp; a.shot.vy = Math.sin(a.shot.ang) * a.shot.sp;
    if (tx !== S.x) f.face = tx > S.x ? 1 : -1;
    sfx.whoosh(true); sfx.blast();
  }
  const sh = a.shot;
  if (sh && !sh.done) {
    sh.t += dt;
    const v = a.frozen[0];
    let tg = v || sh.target;                                       // (keeps after its target - a new one if they're gone)
    if (!v && (!tg || !fighters.includes(tg) || tg.respawnTimer > 0 || tg.out || tg.dead || a.caught.includes(tg))) { tg = sunTarget(f, sh); if (tg && a.caught.includes(tg)) tg = null; sh.target = tg; }
    for (const c of a.caught) { c.action.x = sh.x; c.action.y = sh.y + 45; }   // (the ones inside it: carried along in it)
    if (tg) {                                                      // TRACKING: it turns after them - but only so fast: you can outrun / outjump it
      const want = Math.atan2(tg.y - 45 - sh.y, tg.x - sh.x);
      let d = want - sh.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      const turn = v ? 20 : SUN_HOME.turn;
      sh.ang += clamp(d, -turn * dt, turn * dt);
    }
    sh.vx = Math.cos(sh.ang) * sh.sp; sh.vy = Math.sin(sh.ang) * sh.sp;
    sh.x += sh.vx * dt; sh.y += sh.vy * dt;
    if (Math.random() < dt * 60) burst(sh.x, sh.y, [SUN.mid, SUN.outer, '#ffffff'], 2, Math.atan2(-sh.vy, -sh.vx), 0.5, 300, { grav: 0 });
    // WHOEVER IT HITS (a Z vanish slips through it) - or the ground - and it explodes
    let hit = v && Math.hypot(sh.x - v.x, sh.y - (v.y - 40)) < 46 ? v : null;
    if (!hit) for (const t of fighters) {
      if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || projPhase(t) || a.caught.includes(t)) continue;
      if (!circleHitsFighter(sh.x, sh.y, sh.r, t)) continue;
      if (isIntangible(t) && !(t.action && t.action.type === 'sunFrozen')) { t.dodgedFlash = 0.35; continue; }
      hit = t; break;
    }
    if (hit || sh.y >= STAGE.y - 4 || sh.t > SUN_HOME.life || T >= SUN.end - 0.05) {
      sh.done = true; sunExplode(f, sh.x, [...a.frozen, ...a.caught, ...(hit && !a.frozen.includes(hit) ? [hit] : [])], hit || a.caught.length ? sh.y : null); a.frozen = []; a.caught = [];   // (the ones inside it: they get ALL of it)
    }
  }
  if (T >= SUN.end) {                                            // over: back down - and back to normal
    stopSunSong(f); f.action = { type: 'land', t: 0, dur: 0.3 }; f.y = a.y0;
    if (f.transformed) { endTransform(f); f.ult = 0; }
  }
}
// THE SUN TAKES THEM: anyone touching it is sucked in (or turns it away with a PERFECT BLOCK) - the ones inside are dragged
// to its heart and BURN, harder the bigger it's grown
function sunCatch(f, a, S, dt) {
  const K = SUN_BURN, grow = clamp(S.r / SUN.rMax, 0, 1);
  a.blockedSun = a.blockedSun || new Map();
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out || t.dead || t.poofT > 0 || t.halo > 0 || a.caught.includes(t) || a.frozen.includes(t)) continue;
    if (Math.hypot(t.x - S.x, (t.y - 45) - S.y) > S.r + K.reach) continue;
    if ((a.blockedSun.get(t) || -9) > time - 0.6) continue;          // (just turned it away: a moment to get clear)
    if (isIntangible(t) || unstoppable(t)) continue;
    if (t.shielding && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) {   // PERFECT BLOCK: turned away - and knocked clear of it
      a.blockedSun.set(t, time); perfectBlock(t, {}, t.x, t.y - 55);
      t.vx = (Math.sign(t.x - S.x) || 1) * 700; t.vy = -300; continue;
    }
    t.shielding = false; t.vx = t.vy = 0;
    t.action = { type: 'sunFrozen', t: 0, by: f, x: t.x, y: t.y, inSun: true };
    a.caught.push(t);
    painTexts.push({ x: t.x, y: t.y - 150, t: 0.9, max: 0.9, text: 'SWALLOWED BY THE SUN!', big: true });
    burst(t.x, t.y - 50, [SUN.core, SUN.mid, '#ffffff'], 24, 0, Math.PI, 600, { grav: 0 }); sfx.hit(0.8); shake = Math.max(shake, 10);
  }
  a.burnT = (a.burnT || 0) - dt;
  const burn = a.burnT <= 0; if (burn) a.burnT = K.tick;
  const pull = 1 - Math.exp(-dt * K.pull);
  for (const t of a.caught) {
    const A = t.action;
    A.x = lerp(A.x, S.x, pull); A.y = lerp(A.y, S.y + 45, pull);  // (dragged into its heart)
    if (burn) {
      const d = (K.dmg0 + (K.dmg1 - K.dmg0) * grow) * powerOf(f);
      t.damage += d; t.hitFlash = 0.06; if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + d * 0.5);
      burst(t.x, t.y - 50, [SUN.mid, SUN.outer, '#ffffff'], 4, 0, Math.PI, 300, { grav: -60 });
    }
  }
}
// the music fades away as it's thrown
function song_fade(f, T) {
  const h = f.sunSong; if (!h || !h.el) return false;
  const k = T < SUN.throwAt ? 1 : clamp(1 - (T - SUN.throwAt) / SUN.fadeOut, 0, 1);
  h.el.volume = clamp(SUN.vol * settings.master * settings.music * 1.6 * k * (soundOn ? 1 : 0), 0, 1);
  return true;
}
// THE WHOLE FLOOR EXPLODES: anyone on the ground (or low over it) anywhere on the stage is caught in it
function sunExplode(f, x, sure = [], airY = null) {
  const gy = STAGE.y;
  if (airY !== null && airY < gy - 80) {                          // it hit someone UP in the air: it bursts right there too
    for (let k = 0; k < 6; k++) burst(x, airY, [SUN.core, SUN.mid, SUN.outer, SUN.edge], 22, Math.random() * Math.PI * 2, 0.8, 900, { grav: -100 });
    for (let k = 0; k < 3; k++) auraWaves.push({ x, y: airY, t: -k * 0.06, dur: 0.6, max: 260 + k * 90, color: k % 2 ? '#ffffff' : SUN.outer });
  }
  impactFrame = Math.max(impactFrame, 0.22); impactAt = { x, y: gy - 60, ang: Math.PI / 2, all: true, focus: true, invert: true };
  shake = 50; camPunch = 1; hitstop = Math.max(hitstop, 0.25); sfx.huge(); sfx.slam(); sfx.blast();
  for (let k = 0; k <= 24; k++) {                                // a sea of fire across the whole floor
    const fx = lerp(STAGE.x - 40, STAGE.x + STAGE.w + 40, k / 24);
    burst(fx, gy - 10, [SUN.core, SUN.mid, SUN.outer, SUN.edge], 14, -Math.PI / 2, 1.2, 700 + Math.random() * 500, { grav: -200 });
    if (k % 4 === 0) cracks.push({ x: fx, y: gy, life: 4, max: 4, seed: fx, size: 1.6 });
  }
  for (let k = 0; k < 4; k++) auraWaves.push({ x, y: gy - 40, t: -k * 0.08, dur: 0.7, max: 500 + k * 140, color: k % 2 ? '#ffffff' : SUN.outer });
  ring(x, gy - 40); dust(x, gy, 60, 5);
  for (const t of sure) if (fighters.includes(t) && t.action && t.action.type === 'sunFrozen') {   // the ones the cut STOPPED: let go - into it
    t.action = null; burst(t.x, t.y - 50, [SUN.core, SUN.mid, SUN.outer], 40, 0, Math.PI, 900, { grav: -100 });
  }
  for (const t of fighters) {
    if (t === f || allies(f, t) || t.respawnTimer > 0 || t.out) continue;
    const onFloor = t.x > STAGE.x - 80 && t.x < STAGE.x + STAGE.w + 80 && t.y >= gy - SUN.airSafe && t.y <= gy + 120;
    if (!onFloor && !sure.includes(t)) continue;                  // (stopped by the cut: it can't miss them, wherever they are)
    const cb = f.action && f.action.comeback;                    // (the COMEBACK's sun: INSANE knockback)
    applyHit(t, { ...(cb ? SUN_CB.hit : SUN.hit), ultFinal: true, xray: 'RIBS' }, Math.sign(t.x - x) || f.face, (f.ultPower || 1) * powerOf(f), t.x, t.y - 50, { fighter: f });
  }
}
function drawCruelSun() {
  for (const f of fighters) {
    const a = f.action; if (!a || a.type !== 'cruelSun' || f.respawnTimer > 0) continue;
    const T = a.songT, sh = a.shot;
    const S = T < SUN.throwAt ? sunAt(f, T) : sh && !sh.done ? { x: sh.x, y: sh.y, r: sh.r } : null;
    if (!S) continue;
    const pulse = 1 + 0.04 * Math.sin(time * 18), r = S.r * pulse, hot = T >= SUN.compress;
    ctx.save();
    if (!sketch) {
      const g = ctx.createRadialGradient(S.x, S.y, 0, S.x, S.y, r * 2.2);
      g.addColorStop(0, 'rgba(255,240,180,0.55)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S.x, S.y, r * 2.2, 0, Math.PI * 2); ctx.fill();   // its glow
      ctx.fillStyle = SUN.edge;                                    // the flames licking off it
      for (let k = 0; k < 14; k++) { const ang = k / 14 * Math.PI * 2 + time * 1.5, len = r * (1.18 + 0.12 * Math.sin(time * 9 + k * 2.3));
        ctx.beginPath(); ctx.moveTo(S.x + Math.cos(ang - 0.15) * r, S.y + Math.sin(ang - 0.15) * r); ctx.lineTo(S.x + Math.cos(ang) * len, S.y + Math.sin(ang) * len); ctx.lineTo(S.x + Math.cos(ang + 0.15) * r, S.y + Math.sin(ang + 0.15) * r); ctx.fill(); }
      const b = ctx.createRadialGradient(S.x - r * 0.25, S.y - r * 0.25, r * 0.1, S.x, S.y, r);
      b.addColorStop(0, hot ? '#ffffff' : SUN.core); b.addColorStop(0.45, SUN.mid); b.addColorStop(0.85, SUN.outer); b.addColorStop(1, SUN.edge);
      ctx.fillStyle = b; ctx.beginPath(); ctx.arc(S.x, S.y, r, 0, Math.PI * 2); ctx.fill();
    } else { ctx.strokeStyle = '#333333'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(S.x, S.y, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
}
CHARACTERS.COLTEN.ultOld = {
  name: "WARLORD'S JUDGMENT",
  greatsword: true,                         // 3 giant swings, all CRITICAL - see updateSwordUlt
  finalWind: COLTEN_GANON.sideGround.wind, finalStrike: COLTEN_GANON.sideGround.strike,
  perSwing: 8,                              // damage per swing (x ult power), + the final launch
  final: { dmg: 8, base: 640, growth: 8, angle: 38 },
};
CHARACTERS.COLTEN.transformName = 'WARLORD';
CHARACTERS.COLTEN.ult = { name: 'ONE PUNCH', cOnePunch: true };       // I (or SIDE + I): the glare, the giant, the fist - see startColtenOnePunch (THE SUN is his COMEBACK only now)
CHARACTERS.COLTEN.taunts = { 1: 'FOR THE EMPEROR!' };
CHARACTERS.COLTEN.tauntDur = { 1: 2.25 };                             // (the whole line)
CHARACTERS.COLTEN.tauntPoses = {                                     // FOR THE EMPEROR!: the chainsword thrust straight up over his head, the other fist down
  1: (p, a, w) => ({ ...pose({ bob: -4 + w, lean: -0.12, legA: [0.6, 0.4], legB: [-0.55, 0.15], armA: [2.5, 0.1], armB: [-0.35, -0.5], sw: 2.85 }), freeB: true, raw: true }),
};                // (that one charges his MORALE meter)
CHARACTERS.COLTEN.throwKinds = { down: 'marineStomp', forward: 'legSlam', back: 'legSlam', up: 'marineUp' };   // (side: LEG SLAM, up: PUNCH PUNCH KICK, down: the STOMP)   // (side throws: the LEG SLAM)
CHARACTERS.SEVON.throwKinds = { ...(CHARACTERS.SEVON.throwKinds || {}), down: 'collarFlip' };   // (Sevon's down throw: the COLLAR FLIP)              // (down throw: the THROAT CRUSH)

// =====================================================================
//  RUNNING SIDE J: everyone's own running attack (side J while RUNNING - any other time, side J is their normal side J).
//  These are NEW moves in their own slot (runAttack) - the old running attacks (dashAttack) are kept as they were.
// =====================================================================
// (who a move has hit so far: a.hit holds 'index:group' keys from hitboxes - and fighters themselves from fxHit)
const hitFighters = a => [...new Set([...a.hit].map(k => typeof k === 'string' ? (/^\d+:/.test(k) ? fighters[+k.split(':')[0]] : null) : k).filter(t => t && t.x !== undefined))];
// COLBY: REAPER ROLL - front flip after front flip with the scythe turning with him: a spinning ball of blade rolling at them
COLBY_MOVES.runAttack = { name: 'Reaper Roll', startup: 0.06, active: 0.5, endlag: 0.22, landLag: 0.12, travel: 760, flip: true, flipTurns: 3,
  hitboxes: [0, 1, 2].map(g => ({ x: 12, y: -50, r: 64, dmg: 3, base: 120, growth: 0, angle: 70, noStop: true, from: g * 0.13, to: g * 0.13 + 0.12, group: g }))
    .concat([{ x: 14, y: -50, r: 66, dmg: 7, base: 430, growth: 5.4, angle: 40, from: 0.39, to: 0.5, group: 3 }]),
  wind: COLBY_MOVES.dashAttack.wind, strike: COLBY_MOVES.dashAttack.strike,
  fire(f) { dust(f.x, f.y, 10, 1.6); sfx.whoosh(true); },
  step(f, a) {
    if (a.phase !== 'active') return false;
    if (Math.floor(a.t / 0.166) !== a.turnN) { a.turnN = Math.floor(a.t / 0.166); sfx.whoosh(false); }
    const sc = (f.look && f.look.scale) || 1;
    if (a.t < 0.39) for (const t of hitFighters(a)) if (t.action && t.action.type === 'hitstun') {   // caught in the ball: carried along in front of the blade
      t.action.dur = Math.max(t.action.dur, t.action.t + 0.16); t.action.locked = true;
      t.vx = f.vx; t.vy = t.ground ? 0 : -30; t.x = f.x + f.face * 46 * sc;
    }
    return false;
  } };

// LANCE: ROCKET HEADBUTT (kid Goku) - he launches himself head-first, flat out, and goes straight THROUGH their gut,
// coming out the other side
LANCE_MOVES.runAttack = { name: 'Rocket Headbutt', startup: 0.08, active: 0.34, endlag: 0.22, landLag: 0.14, travel: 980, hop: 140, hover: true, noPush: true,
  hitboxes: [{ x: 42, y: -50, r: 30, dmg: 11, base: 400, growth: 4.6, angle: 78, group: 0 }],
  wind: pose({ lean: 0.5, bob: -18, legA: [1.0, 1.4], legB: [-0.6, 0.8], armA: [-0.6, -0.4], armB: [-0.8, -0.3] }),            // crouched, about to spring
  strike: pose({ lean: 0, bob: 6, legA: [0.06, 0.02], legB: [-0.06, 0.02], armA: [-0.25, 0.05], armB: [-0.4, 0.05] }),        // straight as an arrow (turned flat - see step)
  fire(f) { dust(f.x, f.y, 10, 1.6); sfx.whoosh(true); },
  step(f, a, dt) {
    if (a.phase === 'active') {
      a.poseOverride = { ...LANCE_MOVES.runAttack.strike, spin: f.face * Math.PI / 2, raw: true };   // FLAT OUT, horizontal, head first like a rocket
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: kiColor(f) }); }
      for (const t of hitFighters(a)) if (!a.thru) {                          // ...straight THROUGH them: he keeps going out the far side
        a.thru = true; a.travel = 1100; burst(t.x, t.y - 50, ['#ffffff', '#ffe066'], 16, f.face > 0 ? 0 : Math.PI, 0.6, 520, { grav: 0 });
        if (gore) burst(t.x + f.face * 14, t.y - 50, BLOOD, 12, f.face > 0 ? 0 : Math.PI, 0.5, 460, { stain: true });
        ring(t.x, t.y - 50); shake = Math.max(shake, 12); hitstop = Math.max(hitstop, 0.07); sfx.slam();
      }
    } else a.poseOverride = null;
    return false;
  } };

// CAPTAIN HEEL: FLYING KNEE - he leaps in off the run, the knee driving up and forward
AIDEN_MOVES.runAttack = { name: 'Flying Knee', startup: 0.1, active: 0.14, endlag: 0.38, landLag: 0.16, lunge: 820, lungeFriction: 0.3, hop: 380,
  hitboxes: [{ x: 36, y: -62, r: 30, dmg: 13, base: 560, growth: 6.2, angle: 50 }],
  wind: pose({ lean: 0.55, bob: -20, legA: [1.1, 1.6], legB: [-0.6, 0.9], armA: [-1.1, -0.6], armB: [-1.4, -0.5], armC: [-1.0, -0.5], armD: [-1.3, -0.4] }),   // dropped LOW, coiled
  strike: pose({ lean: -0.3, bob: -2, legA: [1.85, 2.6], legB: [-0.7, 0.3], armA: [-1.6, -0.6], armB: [-1.9, -0.4], armC: [-1.4, -0.5], armD: [-1.7, -0.3] }),     // the knee DRIVEN up and through, arms flung back
  fire(f) {                                                          // he LAUNCHES off the floor: a crater of dust, a ring, a heavy whoosh
    sfx.whoosh(true); dust(f.x, f.y, 16, 2.2); ring(f.x - f.face * 10, f.y - 4); shake = Math.max(shake, 6);
    burst(f.x - f.face * 12, f.y - 6, ['#cdb79a', '#b4b4bb', '#806b5a'], 12, f.face > 0 ? Math.PI : 0, 0.6, 420, { grav: 900 });
  },
  step(f, a, dt) {
    if (a.phase === 'active') { a.ghostT = (a.ghostT || 0) - dt; if (a.ghostT <= 0) { a.ghostT = 0.025; ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: '#e8e2cf' }); } }
    return false;
  },
  onHit(f, t) {                                                      // ...and it LANDS: freeze, flash, bone-white shockwave
    shake = Math.max(shake, 20); hitstop = Math.max(hitstop, 0.13); impactFrame = Math.max(impactFrame, 0.07);
    impactAt = { x: t.x, y: t.y - 62, ang: 0, all: false, focus: true };
    burst(t.x, t.y - 62, ['#ffffff', '#e8e2cf', '#ffd23f'], 26, f.face > 0 ? 0 : Math.PI, 0.9, 640, { grav: 0 });
    ring(t.x, t.y - 62); ring(t.x, t.y - 62);
    if (gore) burst(t.x, t.y - 62, BLOOD, 10, f.face > 0 ? 0 : Math.PI, 0.6, 460, { stain: true });
    sfx.slam(); sfx.hit(1);
  } };

// COLBALIAS: DEMON FLASH KICK - he plants off the run and BACKFLIPS, the kick sending them straight up over him (right
// where his clones' kick from above comes down)
COLBALIAS_MOVES.runAttack = { name: 'Demon Flash Kick', startup: 0.06, active: 0.3, endlag: 0.2, landLag: 0.14, lunge: 480, lungeFriction: 0.4, hop: 560,
  flip: true, flipDir: -1, flipTurns: 1,
  hitboxes: [{ x: 26, y: -70, r: 34, dmg: 8, base: 560, growth: 1.4, angle: 89, from: 0, to: 0.14 }],
  wind: pose({ bob: -16, lean: 0.35, legA: [1.0, 1.3], legB: [-0.5, 0.9], armA: [-0.8, -0.6], armB: [-1.0, -0.5] }),
  strike: pose({ lean: -0.1, legA: [2.9, 0.05], legB: [-0.3, 0.6], armA: [-1.6, 0], armB: [-1.9, 0] }),
  fire(f) { hellBurst(f.x, f.y - 40, 8, 280); sfx.whoosh(true); },
  onHit(f, t) { devilBolts(t.x, t.y - 50, 3); shake = Math.max(shake, 8); } };

// SEVON: FLASH DRAW - a blindingly fast draw-and-cut off the run, carrying him right past them
SEVON_MOVES.runAttack = { name: 'Flash Draw', startup: 0.04, active: 0.1, endlag: 0.2, lunge: 1080, lungeFriction: 0.3,
  hitboxes: [{ x: 74, y: -58, r: 40, dmg: 9, base: 420, growth: 5.4, angle: 36 }, { x: 30, y: -58, r: 34, dmg: 9, base: 420, growth: 5.4, angle: 36 }],
  wind: SEVON_MOVES.dashAttack.wind, strike: SEVON_MOVES.dashAttack.strike,
  fire(f) { flameSlash(f, 70, -58, 16); sfx.whoosh(true); sfx.slash && sfx.slash(); },
  step(f, a, dt) {
    if (a.phase === 'active') { a.ghostT = (a.ghostT || 0) - dt; if (a.ghostT <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: '#ff7a1a' }); } }
    return false;
  } };

// HUNTER: THE HAYMAKER - he winds the fist ALL the way back behind him... and throws everything into one huge punch with the
// whole length of his arm behind it
HUNTER_MOVES.runAttack = { name: 'Haymaker', startup: 0.17, active: 0.08, endlag: 0.38, landLag: 0.16, lunge: 560, lungeFriction: 0.35, armor: true,
  hitboxes: [hbx(66, -66, 30, { dmg: 16, base: 560, growth: 7, angle: 34 }), hbx(34, -64, 26, { dmg: 16, base: 560, growth: 7, angle: 34 })],
  wind: pose({ lean: -0.35, bob: -8, armA: [-2.5, -0.3], armB: [1.2, -1.4], legA: [0.9, 0.6], legB: [-0.8, 0.3] }),       // the fist wound way back
  strike: pose({ lean: 0.75, bob: -10, armA: [1.6, 0.0], armB: [-1.0, -0.8], legA: [1.1, 0.7], legB: [-1.1, 0.1] }),     // ...and the whole arm thrown out
  fire(f) { sfx.whoosh(true); dust(f.x, f.y, 10, 1.8); },
  onHit(f, t) { shake = Math.max(shake, 18); hitstop = Math.max(hitstop, 0.1); impactFrame = Math.max(impactFrame, 0.06);
    burst(t.x, t.y - 64, ['#ffffff', '#ffe066'], 20, f.face > 0 ? 0 : Math.PI, 0.6, 620, { grav: 0 }); ring(t.x, t.y - 64); sfx.slam(); } };

// HUNTER'S COMBOS: once one of his ground J moves lands, it can be cut short into a DIFFERENT one (each once per chain - see the flow check)
for (const k of ['jab', 'jab2', 'sideGround', 'upGround', 'downGround', 'runAttack', 'dashAttack']) if (HUNTER_MOVES[k]) HUNTER_MOVES[k] = { ...HUNTER_MOVES[k], flow: true };
// HAILIE: TORNADO SPIN (Kunimitsu) - she spins into them, and every press of J spins her again (a hit each turn). Up to SIX
// is perfect - the last turn throws them. Press a SEVENTH time and she's spun herself silly: she falls over, dizzy.
const H_SPIN = { seg: 0.16, max: 7, speed: 260, hit: { dmg: 2.4, base: 90, growth: 0, angle: 70, noStop: true }, fin: { dmg: 6, base: 430, growth: 5.4, angle: 40 }, dizzy: 1.3 };
HAILIE_MOVES.runAttack = { name: 'Tornado Spin', knife: 'own', startup: 0.05, active: 9, endlag: 0.2, landLag: 0.12,
  wind: pose({ lean: 0.3, bob: -10, legA: [1.0, 1.0], legB: [-0.6, 0.4], armA: [-1.2, -0.4], armB: [0.6, -1.4] }),
  strike: pose({ lean: 0.05, bob: -6, legA: [0.3, 0.3], legB: [-0.3, 0.3], armA: [1.57, 0], armB: [-1.4, -0.3] }),
  step(f, a, dt, inp) {
    if (a.phase !== 'active') return false;
    if (a.n === undefined) { a.n = 1; a.segT = 0; a.face0 = f.face; sfx.knife(); }
    if (inp && (inp.atkTap || f.atkBuf > 0 || inp.atkHeld)) { if (a.segT > 0.02 || inp.atkHeld) a.queued = true; f.atkBuf = 0; }   // (TAP it or HOLD it - either keeps her spinning)
    a.segT += dt;
    f.vx = a.face0 * H_SPIN.speed; if (!f.ground) f.vy = Math.min(f.vy, 120);
    const half = a.segT > H_SPIN.seg / 2;
    a.spun = (a.n - 1 + Math.min(1, a.segT / H_SPIN.seg)) * Math.PI * 2;   // (how far round she is: her 3D body turns by this - see d3Tick. The flat drawing flips instead: mirror)
    const sn = Math.sin(a.spun), cs = Math.cos(a.spun), S = HAILIE_MOVES.runAttack.strike;   // her feet step round under her, a step each half turn
    const P = { ...S, lean: S.lean + 0.05 * sn, legA: [0.2 + sn * 0.45, 0.4 + Math.max(0, cs) * 0.9], legB: [-0.1 - sn * 0.45, 0.4 + Math.max(0, -cs) * 0.9] };
    a.poseOverride = { ...lerpPose(HAILIE_MOVES.runAttack.wind, P, a.n > 1 ? 1 : easeOut(clamp(a.segT / 0.06, 0, 1))), mirror: half, raw: true };   // (out of the wind-up smoothly)
    if (half && a.hitN !== a.n) {                                        // one hit a turn (both sides - she's spinning)
      a.hitN = a.n; const g = 's' + a.n, sc = (f.look && f.look.scale) || 1;
      fxHit(f, a, f.x + 40 * sc, f.y - 56 * sc, 40 * sc, H_SPIN.hit, 1, g); fxHit(f, a, f.x - 40 * sc, f.y - 56 * sc, 40 * sc, H_SPIN.hit, -1, g);
      for (const t of (a.hitG && a.hitG[g]) || []) if (t.action && t.action.type === 'hitstun') { t.action.dur = t.action.t + H_SPIN.seg + 0.12; t.action.locked = true; t.vx = a.face0 * H_SPIN.speed; t.vy = t.ground ? 0 : -40; }
      if (a.hitG && a.hitG[g] && a.hitG[g].size) sfx.hit(0.4);
    }
    if (a.segT >= H_SPIN.seg) {
      if (a.queued && a.n < H_SPIN.max) { a.n++; a.segT = 0; a.queued = false; sfx.knife(); return true; }
      a.poseOverride = null; f.face = a.face0;
      if (a.n >= H_SPIN.max) {                                            // SEVEN: dizzy - she falls over
        f.action = { type: 'dizzy', t: 0, dur: H_SPIN.dizzy, fell: true }; f.vx *= 0.3;
        for (let k = 0; k < 5; k++) burst(f.x, f.y - 40, ['#ffffff', '#ffe066'], 1, -Math.PI / 2, 1.4, 160, { grav: 0 });
        return true;
      }
      const sc = (f.look && f.look.scale) || 1;                            // ...stop: the last turn THROWS them
      fxHit(f, a, f.x + a.face0 * 40 * sc, f.y - 56 * sc, 46 * sc, H_SPIN.fin, a.face0, 'fin');
      if (a.hitG && a.hitG.fin && a.hitG.fin.size) { shake = Math.max(shake, 8); sfx.slam(); }
      a.phase = 'end'; a.t = 0; f.vx *= 0.3;
    }
    return true;
  } };

// COLTEN: THE DROP KICK - all that armour, airborne: both boots driven into them with everything behind it
COLTEN_MOVES.runAttack = { name: 'Astartes Drop Kick', startup: 0.12, active: 0.14, endlag: 0.4, landLag: 0.22, lunge: 1080, lungeFriction: 0.24, hop: 300,   // (more forward momentum: he FLIES into it)
  hitboxes: [{ x: 48, y: -46, r: 30, dmg: 13, base: 560, growth: 6.6, angle: 32 }, { x: 22, y: -44, r: 26, dmg: 13, base: 560, growth: 6.6, angle: 32 }],
  wind: pose({ lean: 0.45, bob: -16, legA: [1.0, 1.5], legB: [-0.4, 0.9], armA: [-0.7, -0.5], armB: [-1.0, -0.4], sw: -1.35 }),
  strike: pose({ lean: -0.95, bob: 6, legA: [1.62, 0], legB: [1.5, 0.08], armA: [-2.0, 0.2], armB: [-2.3, 0.2], sw: -2.2 }),
  fire(f) { sfx.whoosh(true); coltenJetFlame(f, 16, 380); dust(f.x, f.y, 12, 2); },
  onHit(f, t) {
    shake = Math.max(shake, 18); hitstop = Math.max(hitstop, 0.11); impactFrame = Math.max(impactFrame, 0.07);
    impactAt = { x: t.x, y: t.y - 46, ang: 0, all: false, focus: true };
    burst(t.x, t.y - 46, ['#ffffff', '#ffd23f', '#cfd8e6'], 22, f.face > 0 ? 0 : Math.PI, 0.7, 640, { grav: 0 }); ring(t.x, t.y - 46); dust(t.x, t.y, 12, 2);
    coltenSwordSfx('kick'); sfx.slam();
  } };

// FLAME KING: ROLLING FIREBALL SPIN - his spinning double fireball, carried forward off the run
FLAMEKING_MOVES.runAttack = { ...FLAMEKING_MOVES.nair, name: 'Rolling Fireball Spin', travel: 640, landLag: 0.12, endlag: 0.18,
  // a BURST forward the moment it comes out (1500), easing off to 600 by the end - ~65% further than the old steady 640
  step(f, a, dt) { if (a.phase === 'active' && !a.skid) a.travel = 600 + 900 * Math.max(0, 1 - a.t / a.move.active); return FLAMEKING_MOVES.nair.step(f, a, dt); } };

// THE OLD MAN: FLYING SCISSOR KICK - off the run he LAUNCHES himself flat out at them, leaning back, legs pedalling like
// scissors: four quick kicks that carry them along in front of him the whole way, then one big boot that sends them flying.
// Covers a LOT of ground (he flies in fast and only eases off a little); it stops at the ledge, it never carries him off.
const OM_SCISSOR = { speed: [1250, 950], kicks: 4, every: 0.075, first: 0.02, fin: 0.36, lift: 62,
  kick: { dmg: 2.5, base: 150, growth: 0.15, angle: 10 }, final: { dmg: 10, base: 440, growth: 5.4, angle: 36 }, colors: ['#ffffff', '#ffe066', '#ffb347'] };
const OM_SC_A = pose({ lean: -0.32, bob: -6, legA: [1.6, 0.04], legB: [0.25, 1.6], armA: [-1.7, -0.25], armB: [-1.25, -0.5] });   // right leg out...
const OM_SC_B = pose({ lean: -0.32, bob: -6, legB: [1.6, 0.04], legA: [0.25, 1.6], armA: [-1.7, -0.25], armB: [-1.25, -0.5] });   // ...left leg out
OLDMAN_MOVES.runAttack = { name: 'Flying Scissor Kick', omPace: 1, startup: 0.05, active: 0.48, endlag: 0.16, landLag: 0.14, lunge: 1300, noPush: true, hitboxes: [],
  wind: pose({ lean: 0.35, bob: -16, legA: [1.0, 1.2], legB: [-0.7, 0.6], armA: [-0.6, -1.2], armB: [0.4, -1.4] }),      // (crouched to spring)
  strike: OM_SC_A,
  fin: pose({ lean: -0.55, bob: -6, legA: [1.45, 0.0], legB: [0.6, 1.7], armA: [-1.9, -0.1], armB: [-1.4, -0.3] }),     // the big last boot
  floatWhile: (f, a) => a.phase === 'active',
  fire(f) { dust(f.x, f.y, 12, 1.8); sfx.whoosh(true); },
  step(f, a, dt) {
    const M = OLDMAN_MOVES.runAttack, P = OM_SCISSOR, sc = (f.look && f.look.scale) || 1;
    if (a.phase !== 'active') {
      a.poseOverride = a.phase === 'end' ? { ...M.fin } : null;
      if (a.phase === 'end') { f.vx *= Math.exp(-dt * 6); omScissorEdge(f); }
      return false;
    }
    if (!a.lifted) { a.lifted = true; a.y0 = f.y; f.ground = false; a.carry = new Set(); }
    f.y = lerp(f.y, a.y0 - P.lift * sc, 1 - Math.exp(-dt * 20)); f.vy = 0; f.ground = false;   // (up off the floor, then FLAT across - he hangs in the air)
    f.vx = f.face * lerp(P.speed[0], P.speed[1], clamp(a.t / M.active, 0, 1));
    omScissorEdge(f);
    const hx = f.x + f.face * 40 * sc, hy = f.y - 44 * sc;                           // (his feet)
    const k = Math.floor((a.t - P.first) / P.every);
    if (a.t < P.fin) {
      a.poseOverride = { ...(k % 2 ? OM_SC_B : OM_SC_A) };
      if (k >= 0 && k < P.kicks && k !== a.lastK) { a.lastK = k; sfx.whoosh(false); }
      if (k >= 0 && k < P.kicks) {
        const before = new Set(a.hit);
        fxHit(f, a, hx, hy, 30 * sc, P.kick, f.face, 'k' + k);
        for (const t of a.hit) if (!before.has(t)) { a.carry.add(t); burst(t.x, t.y - 46, P.colors, 8, f.face > 0 ? 0 : Math.PI, 0.8, 380, { grav: 0 }); }
      }
      for (const t of a.carry) {                                                    // CARRIED: kept just in front of his feet
        if (!fighters.includes(t) || t.respawnTimer > 0 || !(t.action && t.action.type === 'hitstun')) { a.carry.delete(t); continue; }
        t.vx = f.vx; t.vy = f.vy * 0.5;
        const want = f.x + f.face * 46 * sc; if ((want - t.x) * f.face > 0) t.x = lerp(t.x, want, 0.5);
      }
    } else {                                                                        // the LAST BOOT
      a.poseOverride = { ...M.fin };
      if (!a.finned) { a.finned = true; sfx.whoosh(true); }
      if (a.t - P.fin < 0.08) fxHit(f, a, hx + f.face * 6 * sc, hy, 36 * sc, P.final, f.face, 'fin');
      if (a.hitG && a.hitG.fin && a.hitG.fin.size && !a.ouch) { a.ouch = true; M.onHit(f, [...a.hitG.fin][0]); }
    }
    if ((a.gT = (a.gT || 0) - dt) <= 0) { a.gT = 0.035; ghosts.push({ fig: figureOf(f), life: 0.15, max: 0.15, color: '#ffe066' }); }
    if (Math.random() < dt * 30) dust(f.x, f.y, 1, 1.0);
    return false;
  },
  onHit(f, t) { shake = Math.max(shake, 12); hitstop = Math.max(hitstop, 0.09); impactFrame = Math.max(impactFrame, 0.05);
    burst(t.x, t.y - 46, OM_SCISSOR.colors, 18, f.face > 0 ? 0 : Math.PI, 0.7, 560, { grav: 0 }); ring(t.x, t.y - 46); sfx.hit(1); } };
function omScissorEdge(f) {                                                          // (it never flies him off the stage)
  const S = f.onPlatform || STAGE; if (wideFloor() && !f.onPlatform) return;
  if (f.y > S.y + 4 || f.y < S.y - 140) return;                                     // (only while he's down at floor height over it)
  const e = f.face > 0 ? S.x + S.w - 14 : S.x + 14;
  if ((f.x + f.vx * STEP - e) * f.face > 0 && f.vx * f.face > 0) { f.x = f.face > 0 ? Math.min(f.x, e) : Math.max(f.x, e); f.vx = 0; }
}
CHARACTERS.COLTEN.altUlt = { name: 'AIR SUPPORT', cAirStrike: true };   // DOWN + I: a gunship's artillery barrage
CHARACTERS.COLTEN.ultOld2 = CHARACTERS.COLTEN.ultOld;              // DOWN + I: his old one, WARLORD'S JUDGMENT (three giant critical swings)
// Sevon: FIFTH FORM: FLAME TIGER - a lunge; whoever it catches takes a storm of flaming slashes from every side, then he
// charges straight through them as a giant TIGER OF FIRE (see the flameFinal finisher in updateUlt)
// (CUT for now - it was his DOWN + I, to be changed later: DOWN + I is Rengoku, the same as I. Back to .altUlt = back in the game)
CHARACTERS.SEVON.altUltCut = {
  name: 'FIFTH FORM: FLAME TIGER',
  slashes: [SEVON_MOVES.jab.strike, SEVON_MOVES.jab2.strike, SEVON_MOVES.jab3.strike, SEVON_MOVES.fair.strike, SEVON_MOVES.uair.strike, SEVON_MOVES.sideGround.strike],
  kicks: [SEVON_MOVES.dashAttack.strike, SEVON_MOVES.upGround.strike, SEVON_MOVES.downGround.strike],
  finalWind: SEVON_MOVES.unknowingFire.wind, finalStrike: SEVON_MOVES.unknowingFire.strike,
  perHit: 1.0, flameFinal: true, cutscene: false,
  final: { dmg: 12, base: 520, growth: 6.4, angle: 38 },
};
// Sevon's MAIN ultimate: NINTH FORM - RENGOKU (an homage to Rengoku's last stand). His voice line plays ("NINTH FORM...
// RENGOKU!"): he sinks into his stance and breathes in as fire spirals up round him into a great serpent DRAGON OF FLAME -
// then, on the shout, he RUSHES THEM DOWN *as* the dragon: riding at its head, blade out in front, its burning body
// streaming out behind him, weaving after them. When it catches them: the clash - an impact flash and a beat of stillness -
// he drives on through them in its jaws... and it all EXPLODES in a sea of flame that launches them, while he lands
// beyond in his follow-through. Everyone's frozen for the wind-up, but FREE on the shout: SHIELD it (it breaks on the shield,
// which takes a beating), PERFECT-BLOCK it (repelled - he's left staggered) or Z vanish through it.
// (The wind-up runs in REAL seconds so the rush always leaves on the shout in the clip.)
CHARACTERS.SEVON.ult = { name: 'NINTH FORM: RENGOKU', dragon: true };
// Sevon's SIDE ultimate (hold LEFT/RIGHT as you press ULT): FIFTH FORM: FLAME TIGER - he sets his feet and cuts, and a huge
// TIGER OF FIRE bursts out of the swing and bounds straight ahead the way he's facing, jaws wide. Anyone it touches is
// stunned and swept up in its mouth... until it CHOMPS down at the end of its run and sends them flying.
// (Z vanish slips it; a PERFECT block breaks it apart; a plain shield doesn't stop it.)
const TIGER = { wind: 0.34, endlag: 0.42, speed: 1500, range: 660, chomp: 0.14, fade: 0.3, r: 80,
                grab: { dmg: 4, base: 0, growth: 0, angle: 90, noStop: true, ultHit: true },
                final: { dmg: 16, base: 600, growth: 7, angle: 40, ultFinal: true } };
const TIGER_POSE = {
  wind: pose({ lean: -0.25, bob: -18, legA: [1.1, 1.1], legB: [-0.8, 0.4], armA: [2.7, 0.4], armB: [2.5, 0.5], sw: 3.0 }),     // blade drawn back high
  cut: pose({ lean: 0.6, bob: -16, legA: [1.2, 0.8], legB: [-1.0, 0.2], armA: [1.3, 0.05], armB: [1.2, 0.1], sw: 1.2 }),       // swept through
};
const SEVON_TIGER_MOVE = { startup: 0, active: 99, endlag: 0, noClash: true, hitboxes: [], name: 'Fifth Form: Flame Tiger', tigerUlt: true,
  wind: TIGER_POSE.wind, strike: TIGER_POSE.cut, floatWhile: f => !f.ground,
  step(f, a, dt) {
    f.vx = approach(f.vx, 0, FRICTION * 2 * dt); if (!f.ground) f.vy = Math.min(f.vy, 40);
    if (!a.loosed) {
      a.poseOverride = TIGER_POSE.wind;
      if (realRandom() < dt * 50) burst(f.x + (realRandom() - 0.5) * 50, f.y - realRandom() * 90, SEVON_FIRE, 1, -Math.PI / 2, 0.6, 200, { grav: -300 });
      if (a.t >= TIGER.wind) {                                    // THE CUT: out comes the tiger
        a.loosed = true; a.t0 = a.t; a.poseOverride = TIGER_POSE.cut;
        projectiles.push({ owner: f, kind: 'tiger', state: 'run', t: 0, x: f.x + f.face * 70, y: f.y - 62, dir: f.face, vx: f.face * TIGER.speed, vy: 0,
                           r: TIGER.r, trail: [], hit: new Set(), caught: [], dist: 0, mult: (f.ultPower || 1) * powerOf(f) });
        flameSlash(f, 60, -62, 24); ring(f.x + f.face * 70, f.y - 62);
        shake = Math.max(shake, 14); sfx.whoosh(true); sfx.slash && sfx.slash(); sfx.beam(0.6); sfx.huge && sfx.huge();
        burst(f.x + f.face * 70, f.y - 62, SEVON_FIRE, 40, f.face > 0 ? 0 : Math.PI, 0.8, 900, { grav: -200 });
      }
    } else if (a.t - a.t0 >= TIGER.endlag) f.action = null;
    return true;
  } };
CHARACTERS.SEVON.sideUlt = { name: 'FIFTH FORM: FLAME TIGER', hunterMove: SEVON_TIGER_MOVE };
// (the SAMURAI MEGAZORD is his last-stock COMEBACK only now - no longer an UP + I ultimate: see startMegazord)
// returns true when it's gone
function updateTiger(s, dt) {
  const o = s.owner;
  s.t += dt;
  const holdCaught = () => s.caught.forEach((c, i) => {           // held in its jaws, stunned
    if (!fighters.includes(c) || c.respawnTimer > 0) return;
    c.x = s.x + s.dir * (64 - 22 * i); c.y = s.y + 56 - 10 * i; c.vx = c.vy = 0; c.ground = false;
    if (c.action && c.action.type === 'hitstun') { c.action.locked = true; c.action.dur = Math.max(c.action.dur, c.action.t + 0.25); }
  });
  if (s.state === 'run') {
    const step = TIGER.speed * dt;
    s.x += s.dir * step; s.dist += step;
    for (const t of fighters) {
      if (!o || t === o || allies(o, t) || s.hit.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0 || projPhase(t)) continue;
      if (!circleHitsFighter(s.x + s.dir * 20, s.y, TIGER.r, t)) continue;
      s.hit.add(t);
      if (isIntangible(t)) { t.dodgedFlash = 0.35; continue; }                                // Z vanished through it
      if (t.shielding && !t.minion && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) {          // PERFECT BLOCK: it breaks apart on them
        perfectBlock(t, {}, t.x - s.dir * 14, t.y - 55);
        painTexts.push({ x: t.x, y: t.y - 150, t: 0.8, max: 0.8, text: 'REPELLED!', big: true });
        for (let k = 0; k < 6; k++) burst(s.x, s.y, SEVON_FIRE, 16, Math.random() * Math.PI * 2, 0.7, 700, { grav: -200 });
        s.state = 'fade'; s.t = 0; s.caught.forEach(c => { if (c.action && c.action.type === 'hitstun') c.action.locked = false; }); s.caught = [];
        return false;
      }
      if (t.shielding && !t.minion) painTexts.push({ x: t.x, y: t.y - 150, t: 0.7, max: 0.7, text: 'SHIELD PIERCED!', big: true });
      t.shielding = false;
      knock(t, TIGER.grab, s.dir, s.mult, t.x, t.y - 50);                                    // STUNNED - and swept up
      if (t.minion) continue;                                                                 // (clones just get torched)
      s.caught.push(t);
      hitstop = Math.max(hitstop, 0.08); shake = Math.max(shake, 12); sfx.clash(true);
      burst(t.x, t.y - 50, SEVON_FIRE, 30, 0, Math.PI, 700, { grav: -250 });
    }
    holdCaught();
    if (s.dist >= TIGER.range) { s.state = 'chomp'; s.t = 0; }
  } else if (s.state === 'chomp') {                                // the jaws SNAP shut (it slows to a stop as it bites)
    s.x += s.dir * TIGER.speed * 0.25 * dt;
    holdCaught();
    if (s.t >= TIGER.chomp) {
      const bite = [...s.caught];
      for (const t of fighters) {                                   // (anyone right in its mouth as it bites gets it too)
        if (!o || t === o || allies(o, t) || bite.includes(t) || s.hit.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || isIntangible(t) || projPhase(t)) continue;
        if (circleHitsFighter(s.x + s.dir * 30, s.y, TIGER.r * 0.8, t)) bite.push(t);
      }
      for (const t of bite) {
        if (!fighters.includes(t) || t.respawnTimer > 0) continue;
        if (t.action && t.action.type === 'hitstun') t.action.locked = false;
        knock(t, TIGER.final, s.dir, s.mult, s.x, s.y);
      }
      for (let k = 0; k < 8; k++) burst(s.x + s.dir * 30, s.y, SEVON_FIRE, 20, Math.random() * Math.PI * 2, 0.7, 1000, { grav: -200 });
      for (let k = 0; k < 3; k++) auraWaves.push({ x: s.x + s.dir * 30, y: s.y, t: -k * 0.07, dur: 0.6, max: 200 + k * 80, color: k % 2 ? '#ffb02e' : '#ff5a1a' });
      ring(s.x + s.dir * 30, s.y);
      if (bite.length) { impactFrame = Math.max(impactFrame, 0.1); impactAt = { x: s.x + s.dir * 30, y: s.y, ang: 0, all: true, focus: true, fire: true }; camPunch = 1; }
      shake = Math.max(shake, bite.length ? 26 : 12); sfx.clash(true); sfx.huge && sfx.huge();
      s.caught = []; s.state = 'fade'; s.t = 0;
    }
  } else if (s.state === 'fade') {
    s.x += s.dir * 120 * dt;
    if (s.t >= TIGER.fade) return true;
  }
  if (realRandom() < dt * 90) burst(s.x - s.dir * (40 + realRandom() * 140), s.y - 40 + realRandom() * 80, SEVON_FIRE, 1, -Math.PI / 2, 0.8, 200, { grav: -320 });
  return false;
}
// THE FLAME TIGER: a roaring tiger's head made of fire, its body a mane of flame streaming out behind it.
// (Drawn facing right, mirrored when it runs left.) Its jaws are wide while it runs and SNAP shut on the chomp.
function drawTiger(s) {
  const now = time, open = s.state === 'run' ? 1 : s.state === 'chomp' ? 1 - easeOut(clamp(s.t / TIGER.chomp, 0, 1)) : 0;
  const alpha = s.state === 'fade' ? clamp(1 - s.t / TIGER.fade, 0, 1) : 1;
  const sc = 1.45 * (1 + (s.state === 'fade' ? 0.25 * (s.t / TIGER.fade) : 0));
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.dir * sc, sc); ctx.globalAlpha = alpha;
  const ink = sketch ? '#333333' : null;
  const fill = (c) => { ctx.fillStyle = sketch ? '#ffffff' : c; ctx.fill(); if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); } };
  // the BODY: flame streaming back off the head
  if (!sketch) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(-60, 0, 10, -60, 0, 190); g.addColorStop(0, 'rgba(255,200,80,0.55)'); g.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-70, 0, 190, 110, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  for (let i = 0; i < 9; i++) {                                    // tongues of flame, flickering back
    const k = i / 8, y0 = -70 + 140 * k, wob = Math.sin(now * 18 + i * 1.9) * 12, len = 130 + 60 * Math.sin(i * 2.3 + now * 9);
    ctx.beginPath(); ctx.moveTo(-10, y0 * 0.55 - 14); ctx.quadraticCurveTo(-len * 0.5, y0 + wob, -len, y0 * 1.1 + wob * 1.5); ctx.quadraticCurveTo(-len * 0.45, y0 * 0.7 + 14, -10, y0 * 0.55 + 14); ctx.closePath();
    fill(i % 3 === 0 ? '#e0301e' : i % 3 === 1 ? '#ff7a1a' : '#ffb02e');
  }
  // the HEAD
  ctx.beginPath(); ctx.moveTo(-26, -40); ctx.lineTo(-14, -74); ctx.lineTo(4, -46); ctx.closePath(); fill('#ff7a1a');   // ears
  ctx.beginPath(); ctx.moveTo(4, -48); ctx.lineTo(22, -76); ctx.lineTo(34, -44); ctx.closePath(); fill('#ff7a1a');
  if (!sketch) { const hg = ctx.createRadialGradient(10, -16, 6, 0, 0, 60); hg.addColorStop(0, '#fff3b0'); hg.addColorStop(0.45, '#ffb02e'); hg.addColorStop(1, '#ff5a1a'); ctx.fillStyle = hg; }
  ctx.beginPath(); ctx.ellipse(4, -8, 54, 46, 0, 0, Math.PI * 2); if (sketch) fill(); else { ctx.fill(); }
  // the JAWS (pivot at the back of the mouth)
  const ja = 0.55 * open;
  for (const [sgn, ang] of [[-1, -ja], [1, ja]]) {
    ctx.save(); ctx.translate(22, 10); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0, -12 * (sgn < 0 ? 1 : 0)); ctx.lineTo(70, sgn * 2); ctx.lineTo(62, sgn * 22); ctx.lineTo(0, sgn * 24); ctx.closePath(); fill(sgn < 0 ? '#ff9a2a' : '#ff6a1a');
    ctx.fillStyle = sketch ? '#ffffff' : '#fffbe6';                  // FANGS
    for (const fx of [14, 30, 50]) { ctx.beginPath(); ctx.moveTo(fx - 5, sgn * 2); ctx.lineTo(fx, -sgn * (fx === 50 ? 15 : 9)); ctx.lineTo(fx + 5, sgn * 2); ctx.closePath(); ctx.fill(); if (ink) ctx.stroke(); }
    ctx.restore();
  }
  if (!sketch && open > 0.1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,240,180,${0.5 * open})`; ctx.beginPath(); ctx.ellipse(60, 10, 24 * open + 4, 20 * open + 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  // stripes + the EYE
  ctx.strokeStyle = sketch ? '#333333' : '#b3200f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const [x, y] of [[-30, -22], [-22, -38], [-34, -4]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y + 6); ctx.stroke(); }
  ctx.fillStyle = sketch ? '#333333' : '#fffbe6'; ctx.beginPath(); ctx.moveTo(14, -24); ctx.quadraticCurveTo(28, -34, 42, -20); ctx.quadraticCurveTo(28, -18, 14, -24); ctx.fill();
  if (!sketch) { ctx.fillStyle = '#7a1408'; ctx.beginPath(); ctx.ellipse(30, -24, 2.5, 5, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
CHARACTERS.SEVON.look.swordShield = true;
                  // his block: a circle of flaming sword cuts (see drawFighter)
let ninthFormBuf = null;
const NINTH_POSE = {
  stance: pose({ lean: 0.35, bob: -24, legA: [1.15, 1.2], legB: [-0.95, 0.4], armA: [2.6, 0.5], armB: [2.4, 0.6], sw: 3.0 }),   // low, blade raised beside his head
  rush: pose({ lean: 0.85, bob: -10, legA: [0.2, 0.9], legB: [-1.2, 0.5], armA: [1.45, 0.05], armB: [1.35, 0.1], sw: 1.45 }),     // flat out, blade leading
  follow: pose({ lean: 0.6, bob: -20, legA: [1.2, 1.1], legB: [-1.0, 0.3], armA: [0.9, 0.05], armB: [0.8, 0.1], sw: 0.7 }),       // landed, blade swept through
};
const FLAME_DRAGON = {
  summon: 13.5, endlag: 0.55,              // the coil + breath (REAL seconds): the whole voice line plays and the rush leaves ON "...RENGOKU!" at the end / his follow-through
  fill: 7.5,                               // how long his body takes to fill with flame (then he's fully ablaze, breathing fire, till the shout)
  speed: 1500, turn: 10, steer: 18, life: 3.4, r: 72,    // the rush: speed, homing turn rate, PLAYER steering turn rate (rad/s), how long it lasts, bite size
  ease: 0.5,                               // homing: how much it slows into a hard turn (so it comes round ONTO them instead of circling them)
  slip: 0.5,                               // a Z vanish slips it for this long - then he can bring it back round for them
  out: 420, down: 420, up: 760,            // how far past the stage it can fly (off the sides / below the floor / above it)
  carry: 0.5, carrySpeed: 700, tickEvery: 0.1,
  tick: { dmg: 2.4, base: 0, growth: 0, angle: 90, noStop: true, ultHit: true },             // burning while it carries them
  blockChip: 2.6,                          // a BLOCKED rush: shield damage = the explosion's damage x this (about half a full shield)
  parriedLag: 1.1,                         // perfect-blocked: how long he's left staggered after he lands
  final: { dmg: 17, base: 560, growth: 7, angle: 42, ultFinal: true },          // the explosion (14 -> 17. 24, with far stronger homing, took Sevon from 62% to 86% of CPU matches)
  len: 34,                                 // body length (trail points)
};
function spawnFlameDragon(f) {
  projectiles.push({ owner: f, kind: 'dragon', state: 'coil', t: 0, x: f.x, y: f.y - 30, dir: 0, trail: [], hit: new Set(),
                     mult: (f.ultPower || 1) * powerOf(f), r: FLAME_DRAGON.r, rider: f });
}
function startFlameDragon(f) {
  f.action = { type: 'flameDragon', t: 0, songT: 0, phase: 'summon' };
  spawnFlameDragon(f);
  if (f.ninthSnd) stopBuffer(f.ninthSnd, 0.1);
  f.ninthSnd = playBuffer(ninthFormBuf, 1.0);               // "NINTH FORM... RENGOKU!"
  sfx.beam(0.5);
}
// THE OPENING (drawing): like Rengoku letting it go - his whole body FILLS WITH FLAME, rising from his feet to the top of his
// head over the first ~1.6s of the breath, burning brighter as it climbs, flames licking up off the fill line; once he's full
// he stays ablaze (and through the rush), streaming fire upward
function drawNinthBlaze(p, a) {
  const T = a.phase === 'summon' ? (a.songT || 0) : 99;
  const k = clamp(T / FLAME_DRAGON.fill, 0, 1), fig = figureOf(p), now = performance.now() / 1000;
  const top = p.y - (p.h + 26) * easeInOut(k);                      // the fill line, climbing
  ctx.save();
  ctx.beginPath(); ctx.rect(p.x - 160, top, 320, p.y - top + 40); ctx.clip();
  const flick = 0.5 + 0.5 * Math.sin(now * 28);
  drawFigure(fig, { alpha: 0.9, tint: flick > 0.5 ? '#ff7a1a' : '#ff5a1a' });               // flame through his whole body...
  drawFigure(fig, { alpha: 0.55 + 0.3 * k, tint: '#ffe066' });                              // ...white-hot at the core
  ctx.restore();
  if (k < 1) {                                                      // flames licking up off the rising fill line
    for (let i = 0; i < 3; i++) if (realRandom() < 0.8) particles.push({ x: p.x + (realRandom() - 0.5) * 40, y: top + 4, vx: (realRandom() - 0.5) * 40, vy: -160 - realRandom() * 160,
      life: 0.3, max: 0.3, size: 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -200 });
  } else {                                                          // FULLY ablaze: fire streaming up off him
    for (let i = 0; i < 4; i++) if (realRandom() < 0.9) particles.push({ x: p.x + (realRandom() - 0.5) * 46, y: p.y - realRandom() * p.h, vx: (realRandom() - 0.5) * 60, vy: -260 - realRandom() * 220,
      life: 0.35, max: 0.35, size: realRandom() < 0.4 ? 3 : 2, color: SEVON_FIRE[(realRandom() * 4) | 0], type: 'bit', grav: -260 });
    if (realRandom() < 0.25) auraWaves.push({ x: p.x, y: p.y - 50, t: 0, dur: 0.35, max: 90, color: '#ff7a1a' });
  }
}
// (the voice line fades once it's all over)
function endNinthSound(f, fade = 1.6) { if (f && f.ninthSnd) { stopBuffer(f.ninthSnd, fade); f.ninthSnd = null; } }
function stepFlameDragon(f, a, dt) {
  if (a.phase === 'rush') {                                  // riding the dragon: it moves him (see updateDragon)
    f.vx = f.vy = 0; f.ground = false;
    a.pose = NINTH_POSE.rush;
    const dg = projectiles.find(q => q.kind === 'dragon' && q.rider === f);
    if (dg) a.cam = { x: dg.x, y: dg.y - 30, z: dg.state === 'carry' ? 1.25 : 1.05, speed: 7 };   // (the cutscene camera rides with him)
    if (!projectiles.some(q => q.kind === 'dragon' && q.rider === f)) {   // it's done: he lands in his follow-through
      a.phase = 'follow'; a.t = 0; a.pose = NINTH_POSE.follow;
      // ...back ON the stage (the explosion / a steered rush can leave him out past the edge - a cutscene never strands him)
      f.x = clamp(f.x, STAGE.x + 40, STAGE.x + STAGE.w - 40); f.y = STAGE.y; f.ground = true; f.onPlatform = null; f.vx = f.vy = 0;
      ghosts.push({ fig: figureOf(f), life: 0.25, max: 0.25, color: '#ff7a1a' }); dust(f.x, f.y, 16, 2.2);
      f.upSpecialUsed = false; f.airJumps = AIR_JUMPS;      // (free to get home if it ended off the stage)
    }
    return;
  }
  if (a.phase === 'follow') { a.pose = NINTH_POSE.follow; a.cam = null; if (a.t >= (a.parried ? FLAME_DRAGON.parriedLag : FLAME_DRAGON.endlag)) { f.action = null; endNinthSound(f); } return; }
  f.vx = approach(f.vx, 0, FRICTION * dt); if (!f.ground) f.vy = 0;          // he holds his ground (hangs in the air)
  if (a.phase === 'summon') {
    a.songT = (a.songT || 0) + dt / uiRealRate();
    a.pose = NINTH_POSE.stance;
    a.cam = { x: f.x + f.face * 40, y: f.y - 95, z: 1.35 + 0.35 * clamp(a.songT / FLAME_DRAGON.summon, 0, 1), speed: 3 };   // (pushing in on him as he breathes)
    const v = nearestFoe(f), sin = f.controller !== 'dummy' ? f.lastInp : null;
    if (sin && sin.dir) f.face = sin.dir;                                        // (the player turns him round himself...)
    else if (v && v.respawnTimer <= 0) f.face = Math.sign(v.x - f.x) || f.face;   // (...or he faces the nearest enemy)
    const k = a.songT / FLAME_DRAGON.summon;
    shake = Math.max(shake, 2 + 5 * k);
    if (Math.random() < dt * 40) burst(f.x + (Math.random() - 0.5) * 50, f.y - 6, SEVON_FIRE, 2, -Math.PI / 2, 0.5, 260, { grav: -300 });   // fire rising off the floor
    // the BREATH: every ~1.2s a pulse of flame rolls out off him - harder and faster as the shout gets closer
    const every = a.songT > FLAME_DRAGON.summon - 2.5 ? 0.45 : 1.2;
    a.breathT = (a.breathT || 0) - dt / uiRealRate();
    if (a.breathT <= 0) { a.breathT = every; auraWaves.push({ x: f.x, y: f.y - 55, t: 0, dur: 0.6, max: 120 + 140 * k, color: '#ff7a1a' }); if (k > 0.5) ring(f.x, f.y - 55); }
    if (a.songT >= FLAME_DRAGON.summon) {
      a.phase = 'release'; a.t = 0;
      if (!projectiles.some(q => q.kind === 'dragon' && q.rider === f)) spawnFlameDragon(f);   // (whatever happened to it, the dragon is THERE on the shout)
      flameSlash(f, 60, -70, 30); ring(f.x + f.face * 60, f.y - 70);
      shake = Math.max(shake, 14); sfx.whoosh(true); sfx.beam(1);
      impactFrame = Math.max(impactFrame, 0.06); impactAt = { x: f.x + f.face * 60, y: f.y - 70, ang: 0, all: false, focus: true, fire: true };
    }
    return;
  }
  // (waits for the dragon to take off: shots are paused during someone else's cutscene, and this used to run out first)
  if (a.t >= FLAME_DRAGON.endlag && !projectiles.some(q => q.kind === 'dragon' && q.rider === f)) f.action = null;
}
// THE RUSH HITS A SHIELD. A block stops it dead - but the shield takes a beating (a weak one can break). A PERFECT
// block (shield up just as it arrives) repels it outright: full shield, and Sevon lands staggered - an opening.
function dragonBlocked(s, t) {
  const D = FLAME_DRAGON, o = s.owner, dirSign = Math.cos(s.dir) >= 0 ? 1 : -1, hx = t.x - dirSign * 14, hy = t.y - 55;
  if (t.shieldAge <= PARRY_WINDOW && parryRoll(t)) {
    perfectBlock(t, {}, hx, hy);
    if (o && o.action && o.action.type === 'flameDragon') o.action.parried = true;
    painTexts.push({ x: t.x, y: t.y - 150, t: 0.8, max: 0.8, text: 'REPELLED!', big: true });
  } else {
    t.shieldHP -= D.final.dmg * s.mult * SHIELD_DMG_MULT * D.blockChip;
    t.vx += dirSign * 650; t.blockedFlash = 0.35;
    sfx.block(); sfx.clash(true);
    hitstop = Math.max(hitstop, 0.14); shake = Math.max(shake, 14);
    painTexts.push({ x: t.x, y: t.y - 150, t: 0.7, max: 0.7, text: 'BLOCKED!', big: true });
    if (t.shieldHP <= 0) breakShield(t);
  }
  for (let k = 0; k < 6; k++) burst(hx, hy, SEVON_FIRE, 16, Math.random() * Math.PI * 2, 0.7, 700, { grav: -200 });
  ring(hx, hy);
}
// THE ONLY WAYS OUT OF THE RUSH: a PERFECT BLOCK, or a Z VANISH (the dodge button's i-frames, in the air or on the ground).
// A spinning lariat, Hailie's phasing, an armoured move or a counter don't save you. (Anyone who genuinely can't be touched
// right now - just respawned, in a cutscene - isn't hit, but hasn't got away either: it bites the moment they can be.)
const zVanishing = t => !!(t.action && ['air', 'roll', 'spot'].includes(t.action.type) && t.action.t >= t.action.iStart && t.action.t <= t.action.iEnd);
function dragonCantTouch(t) { const ph = t.phaseT; t.phaseT = 0; const no = isIntangible(t); t.phaseT = ph; return no; }
// where it has to head to reach (x, y): straight there - or round the edge of the stage first, if the floor's in the way
function dragonAim(s, x, y) {
  const L = STAGE.x, R = STAGE.x + STAGE.w, top = STAGE.y - 40, m = FLAME_DRAGON.r + 24;
  const overMe = s.x > L - m && s.x < R + m, above = s.y <= top + 1, theyBelow = y > STAGE.y + 12;
  if (above && theyBelow && overMe) return { x: x < (L + R) / 2 ? L - m - 40 : R + m + 40, y: top };   // they're under the edge: out past it
  if (!above && !theyBelow) return overMe ? { x: s.x < (L + R) / 2 ? L - m - 40 : R + m + 40, y: s.y } : { x: s.x, y: top - 60 };   // they're back up top: up past the edge
  return { x, y };
}
// returns true when it's gone
function updateDragon(s, dt) {
  const D = FLAME_DRAGON, o = s.owner;
  s.t += dt;
  if (s.state === 'coil') {
    // it forms round him: spiralling up from his feet to over his head
    if (!o || o.respawnTimer > 0 || !o.action || o.action.type !== 'flameDragon') return true;
    const k = Math.min(1, s.t / D.summon), ang = s.t * 10;
    s.x = o.x + Math.cos(ang) * (55 + 25 * k); s.y = o.y - 25 - k * 120 + Math.sin(ang) * 22;
    if (o.action.phase === 'release') {                       // THE SHOUT: he rushes them down AS the dragon
      s.state = 'fly'; s.t = 0; o.action.phase = 'rush';
      const v = nearestFoe(o);
      s.target = v && v.respawnTimer <= 0 ? v : null;
      // WHERE IT GOES: wherever the player points (any of the 8 ways - behind him too), otherwise straight at the nearest
      // enemy, wherever they are. No facing lock.
      const inp = o.controller !== 'dummy' ? o.lastInp : null;
      const ix = inp ? (inp.dir || 0) : 0, iy = inp ? ((inp.down ? 1 : 0) - (inp.up ? 1 : 0)) : 0;
      const ox = o.x, oy = o.y - 80;
      s.dir = (ix || iy) ? Math.atan2(iy, ix) : s.target ? Math.atan2(s.target.y - 50 - oy, s.target.x - ox) : (o.face > 0 ? 0 : Math.PI);
      s.x = ox + Math.cos(s.dir) * 70; s.y = oy + Math.sin(s.dir) * 70;
      o.face = Math.cos(s.dir) >= 0 ? 1 : -1;
    }
  } else if (s.state === 'fly') {
    if (!s.target || !fighters.includes(s.target) || s.target.respawnTimer > 0 || s.target.out) {   // (they're gone: on to the next one)
      s.target = fighters.filter(q => q !== o && !allies(o, q) && !q.minion && q.respawnTimer <= 0 && !q.out && !q.dead).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0] || null;
    }
    const v = s.target;
    let pace = 1;
    // HE STEERS IT: the player points the stick / keys (8 ways) and the dragon turns that way, hard - full control of
    // where it goes. Let go of the stick (or a CPU) and it homes in on them by itself.
    const inp = s.rider && s.rider.controller !== 'dummy' ? s.rider.lastInp : null;
    const ix = inp ? (inp.dir || 0) : 0, iy = inp ? ((inp.down ? 1 : 0) - (inp.up ? 1 : 0)) : 0;
    if (ix || iy) {
      const want = Math.atan2(iy, ix);
      let d = want - s.dir; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) > 2.3) {                                  // a U-turn: loop through the AIR side (the floor would stop it dead)
        const alt = d - Math.sign(d) * Math.PI * 2;
        if (Math.sin(s.dir + alt / 2) < Math.sin(s.dir + d / 2)) d = alt;
      }
      s.dir += clamp(d, -D.steer * dt, D.steer * dt);
    } else if (v && v.respawnTimer <= 0 && !v.dead) {          // steers after them by itself
      const aim = dragonAim(s, v.x, v.y - 50), want = Math.atan2(aim.y - s.y, aim.x - s.x);
      let d = want - s.dir; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      pace = 1 - D.ease * Math.min(1, Math.abs(d) / 1.4);
      s.dir += clamp(d, -D.turn * dt, D.turn * dt);
    }
    const wasX = s.x, wasY = s.y;
    s.x += Math.cos(s.dir) * D.speed * pace * dt; s.y += Math.sin(s.dir) * D.speed * pace * dt;
    if (s.rider) {                                              // (soft walls: he can't fly himself into a blast zone)
      s.x = clamp(s.x, Math.max(BLAST.left + 160, STAGE.x - D.out), Math.min(BLAST.right - 160, STAGE.x + STAGE.w + D.out));
      s.y = clamp(s.y, Math.max(BLAST.top + 160, STAGE.y - D.up), Math.min(BLAST.bottom - 200, STAGE.y + D.down));
      const L = STAGE.x, R = STAGE.x + STAGE.w, top = STAGE.y - 40, under = STAGE.y + STAGE.h + 60;
      if (s.x > L && s.x < R && s.y > top && s.y < under) {     // THE STAGE IS SOLID: it skims over it, slides along under it, or is turned away at its sides
        if (wasY <= top + 0.5) { s.y = top; s.dir = Math.atan2(Math.min(0, Math.sin(s.dir)), Math.cos(s.dir)); }
        else if (wasY >= under - 0.5) { s.y = under; s.dir = Math.atan2(Math.max(0, Math.sin(s.dir)), Math.cos(s.dir)); }
        else s.x = wasX <= L + 0.5 ? L : R;
      }
    }
    if (Math.random() < dt * 30) ghosts.push({ fig: figureOf(o), life: 0.16, max: 0.16, color: '#ff7a1a' });
    for (const t of fighters) {
      if (t === o || allies(o, t) || s.hit.has(t) || t.respawnTimer > 0 || t.halo > 0 || t.dead || t.poofT > 0) continue;
      if (!circleHitsFighter(s.x, s.y, D.r, t)) continue;
      const slips = s.slips || (s.slips = new Map());
      if (zVanishing(t) && !t.uiFrozen) { t.dodgedFlash = 0.35; slips.set(t, time); continue; }   // slipped it with a Z vanish (not while frozen in a cutscene) - for a moment
      if (time - (slips.get(t) ?? -9) < D.slip) continue;
      if (dragonCantTouch(t) && !t.uiFrozen) continue;
      if (t.shielding && !t.uiFrozen && !t.minion && t.shieldAge <= PARRY_WINDOW && parryRoll(t)) { dragonBlocked(s, t); return true; }   // PERFECT BLOCK only: repelled
      if (t.shielding && !t.uiFrozen && !t.minion) painTexts.push({ x: t.x, y: t.y - 150, t: 0.7, max: 0.7, text: 'SHIELD PIERCED!', big: true });   // (a plain shield doesn't stop it)
      s.hit.add(t);
      if (t.minion) { knock(t, D.final, Math.sign(Math.cos(s.dir)) || 1, s.mult, s.x, s.y); continue; }   // clones just get torched on the way through
      // THE CLASH: a flash and a beat of stillness... then he drives on through them in its jaws
      t.shielding = false;
      if (unstoppable(t)) { knock(t, D.final, Math.sign(Math.cos(s.dir)) || 1, s.mult, s.x, s.y); continue; }   // (can't be carried off: just burned on the way through)
      { const h = t.action && t.action.holder; if (h && h.action && h.action.victim === t) h.action = null; }   // (it rips them out of anyone's hands)
      t.phaseT = 0; t.action = null;                              // (whatever they were doing - armour, a counter, phasing - it's over)
      s.state = 'carry'; s.t = 0; s.victim = t; s.tickT = 0; s.extra = [];
      if (Math.cos(s.dir) * (o.face || 1) < 0.2) s.dir = Math.atan2(-0.25, o.face || 1);   // drives them on, away from where he came from
      hitstop = Math.max(hitstop, 0.22); shake = Math.max(shake, 22); sfx.clash(true); sfx.huge();
      impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: t.x, y: t.y - 55, ang: 0, all: true, focus: true, invert: true, fire: true };
      burst(t.x, t.y - 50, SEVON_FIRE, 50, 0, Math.PI, 800, { grav: -250 }); ring(t.x, t.y - 50);
      break;
    }
    if (s.state === 'fly' && (s.t > D.life || (!s.rider && (s.x < STAGE.x - 260 || s.x > STAGE.x + STAGE.w + 260 || s.y < -700 || s.y > STAGE.y + 200)))) {   // (missed: it burns out - kept near the stage so he's never stranded)
      burst(s.x, s.y, SEVON_FIRE, 30, 0, Math.PI, 500, { grav: -200 });
      return true;
    }
  } else if (s.state === 'carry') {
    const t = s.victim;
    if (!t || t.respawnTimer > 0) return true;
    { let d = Math.atan2(-0.5, Math.cos(s.dir) >= 0 ? 1 : -1) - s.dir;                       // curls up as it goes (the short way round)
      while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      s.dir += d * Math.min(1, dt * 4); }
    s.x += Math.cos(s.dir) * D.carrySpeed * dt; s.y += Math.sin(s.dir) * D.carrySpeed * dt;
    const dirSign = Math.cos(s.dir) >= 0 ? 1 : -1;
    s.tickT -= dt;
    // MORE THAN ONE: anyone else near the jaws when it catches - or that it runs into on the way - is swept up too
    s.extra = s.extra || [];
    for (const e of fighters) {
      if (e === o || e === t || allies(o, e) || s.extra.includes(e) || e.respawnTimer > 0 || e.halo > 0 || e.dead || e.out || e.poofT > 0 || e.minion) continue;
      if ((zVanishing(e) || dragonCantTouch(e)) && !e.uiFrozen) continue;                // (Z vanished through it)
      e.phaseT = 0;
      if (!circleHitsFighter(s.x, s.y + 40, D.r * 1.6, e)) continue;
      s.extra.push(e); e.shielding = false;
      knock(e, D.tick, dirSign, s.mult, e.x, e.y - 50); burst(e.x, e.y - 50, SEVON_FIRE, 20, 0, Math.PI, 600, { grav: -250 }); sfx.clash(false);
    }
    const caught = [t, ...s.extra.filter(e => fighters.includes(e) && e.respawnTimer <= 0)];
    const tick = s.tickT <= 0 && s.t < D.carry;
    if (tick) s.tickT += D.tickEvery;
    caught.forEach((c, i) => {
      if (tick) { knock(c, D.tick, dirSign, s.mult, c.x, c.y - 50); burst(c.x, c.y - 50, SEVON_FIRE, 8, 0, Math.PI, 360, { grav: -250 }); }
      c.x = s.x + Math.cos(s.dir) * (s.rider ? 54 : -6) - Math.cos(s.dir) * 26 * i; c.y = s.y + 46 - 14 * i; c.vx = c.vy = 0; c.ground = false;   // held in its jaws (ahead of him when he's riding it), stacked up
      if (c.action && c.action.type === 'hitstun') c.action.dur = Math.max(c.action.dur, c.action.t + 0.2);
    });
    if (s.t >= D.carry) {                                     // ...and it all EXPLODES in a sea of flame
      knock(t, D.final, dirSign, s.mult, s.x, s.y);
      for (const e of s.extra) if (fighters.includes(e) && e.respawnTimer <= 0) knock(e, D.final, dirSign, s.mult, s.x, s.y);   // (everyone it swept up)
      for (let k = 0; k < 10; k++) burst(s.x, s.y, SEVON_FIRE, 22, Math.random() * Math.PI * 2, 0.7, 1100, { grav: -200 });
      for (let k = 0; k < 4; k++) auraWaves.push({ x: s.x, y: s.y, t: -k * 0.08, dur: 0.7, max: 260 + k * 90, color: k % 2 ? '#ffb02e' : '#ff5a1a' });
      ring(s.x, s.y); ring(s.x, s.y - 30); ring(s.x, s.y + 30);
      impactFrame = Math.max(impactFrame, 0.12); impactAt = { x: s.x, y: s.y, ang: 0, all: true, focus: true, fire: true };
      shake = Math.max(shake, 30); camPunch = 1; sfx.huge();
      if (s.rider) { s.rider.x = s.x + Math.cos(s.dir) * 70; }   // he's come out the far side (then lands on the stage - see stepFlameDragon)
      return true;
    }
  }
  // SEVON RIDES AT ITS HEAD (he IS the dragon's head) while it flies / carries
  if (s.rider && (s.state === 'fly' || s.state === 'carry')) {
    const r = s.rider; r.x = s.x + Math.cos(s.dir) * 8; r.y = s.y + 44; r.vx = r.vy = 0; r.ground = false;
    r.face = Math.cos(s.dir) >= 0 ? 1 : -1;
  }
  // its body follows the head; it sheds fire as it goes
  s.trail.unshift({ x: s.x, y: s.y });
  if (s.trail.length > D.len) s.trail.length = D.len;
  if (Math.random() < dt * 60) { const p = s.trail[(Math.random() * s.trail.length) | 0]; burst(p.x, p.y, SEVON_FIRE, 1, -Math.PI / 2, 0.8, 140, { grav: -260 }); }
  return false;
}
// THE DRAGON: a long serpent of flame - a tapering body with a burning core, flame frills down its back, and a horned head
// with open jaws. (The head is mirrored, never rotated upside down, when it flies left.)
function drawDragon(s) {
  const tr = s.trail, n = tr.length;
  if (n < 2) return;
  const time = performance.now() / 1000;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const width = i => { const k = 1 - i / n; return 6 + 30 * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2); };   // thick near the head, thin tail
  const passes = sketch ? [['#222', 1]] : [['#8a1a08', 1.3], ['#e0301e', 1.1], ['#ff7a1a', 0.85], ['#ffb02e', 0.55], ['#fff3a8', 0.22]];
  for (const [col, m] of passes) {
    ctx.strokeStyle = col;
    for (let i = n - 1; i > 0; i--) {
      ctx.lineWidth = width(i) * m;
      ctx.beginPath(); ctx.moveTo(tr[i].x, tr[i].y); ctx.lineTo(tr[i - 1].x, tr[i - 1].y); ctx.stroke();
    }
  }
  // flame frills along its back
  if (!sketch) for (let i = 3; i < n - 2; i += 3) {
    const a = tr[i], b = tr[i - 1], ang = Math.atan2(b.y - a.y, b.x - a.x), w = width(i);
    const up = Math.cos(ang) >= 0 ? -1 : 1;                // (the "back" stays on top)
    const nx = -Math.sin(ang) * up, ny = Math.cos(ang) * up, fl = 0.8 + 0.4 * Math.sin(time * 30 + i);
    ctx.fillStyle = i % 2 ? '#ff5a1a' : '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(a.x + nx * w * 0.4 - Math.cos(ang) * 8, a.y + ny * w * 0.4 - Math.sin(ang) * 8);
    ctx.lineTo(a.x + nx * w * (0.9 + 0.5 * fl) - Math.cos(ang) * 14, a.y + ny * w * (0.9 + 0.5 * fl) - Math.sin(ang) * 14);
    ctx.lineTo(a.x + nx * w * 0.4 + Math.cos(ang) * 6, a.y + ny * w * 0.4 + Math.sin(ang) * 6);
    ctx.closePath(); ctx.fill();
  }
  // THE HEAD (see-through while Sevon's riding it - he's in there, as the dragon's head)
  if (s.rider && (s.state === 'fly' || s.state === 'carry')) ctx.globalAlpha *= 0.55;
  const h = tr[0], h2 = tr[Math.min(3, n - 1)];
  const ang = Math.atan2(h.y - h2.y, h.x - h2.x), flip = Math.cos(ang) < 0;
  ctx.translate(h.x, h.y); ctx.rotate(ang); if (flip) ctx.scale(1, -1);
  const S = 1.15, jaw = 0.25 + 0.15 * Math.sin(time * 18);
  ctx.scale(S, S);
  // mane of flame behind the head
  if (!sketch) for (let k = 0; k < 5; k++) {
    const fl = 1 + 0.3 * Math.sin(time * 25 + k * 2);
    ctx.fillStyle = k % 2 ? '#ff5a1a' : '#e0301e';
    ctx.beginPath(); ctx.moveTo(-14, -10 + k * 5); ctx.lineTo(-44 * fl - k * 3, -26 + k * 12); ctx.lineTo(-20, -2 + k * 5); ctx.closePath(); ctx.fill();
  }
  // horns
  ctx.strokeStyle = sketch ? '#222' : '#ffe066'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-8, -14); ctx.quadraticCurveTo(-26, -30, -46, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -15); ctx.quadraticCurveTo(-12, -34, -30, -44); ctx.stroke();
  // lower jaw (open)
  ctx.save(); ctx.rotate(jaw);
  ctx.fillStyle = sketch ? '#ddd' : '#e0301e';
  ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(34, 8); ctx.lineTo(30, 15); ctx.lineTo(-8, 14); ctx.closePath(); ctx.fill();
  if (!sketch) { ctx.fillStyle = '#fff3a8'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(6 + k * 7, 7); ctx.lineTo(9 + k * 7, 2); ctx.lineTo(12 + k * 7, 7); ctx.fill(); } }
  ctx.restore();
  // fire in its throat
  if (!sketch) { ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.ellipse(18, 6, 14, 5 + jaw * 10, jaw / 2, 0, Math.PI * 2); ctx.fill(); }
  // skull + upper jaw / snout
  ctx.fillStyle = sketch ? '#eee' : '#ff7a1a';
  ctx.beginPath(); ctx.ellipse(-4, -2, 22, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sketch ? '#eee' : '#ffb02e';
  ctx.beginPath(); ctx.moveTo(-2, -13); ctx.lineTo(40, -6); ctx.lineTo(44, 1); ctx.lineTo(36, 4); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
  if (!sketch) { ctx.fillStyle = '#fff3a8'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(10 + k * 7, 4); ctx.lineTo(13 + k * 7, 10); ctx.lineTo(16 + k * 7, 4); ctx.fill(); } }
  // brow ridge + glowing eye
  ctx.strokeStyle = sketch ? '#222' : '#8a1a08'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(18, -9); ctx.stroke();
  ctx.fillStyle = sketch ? '#222' : '#ffffff'; ctx.beginPath(); ctx.ellipse(11, -5, 4, 2.6, 0.15, 0, Math.PI * 2); ctx.fill();
  if (!sketch) { ctx.fillStyle = '#e0301e'; ctx.beginPath(); ctx.arc(12, -5, 1.5, 0, Math.PI * 2); ctx.fill(); }
  // whiskers trailing back
  ctx.strokeStyle = sketch ? '#222' : '#ffe066'; ctx.lineWidth = 2;
  for (const sy of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(38, sy > 0 ? 3 : -3);
    for (let k = 1; k <= 8; k++) ctx.lineTo(38 - k * 9, (sy > 0 ? 3 : -3) + sy * k * 2.5 + Math.sin(time * 14 + k) * 4);
    ctx.stroke();
  }
  ctx.restore();
}
// SNAPPIER RUNNING ATTACKS (everyone): they come out ~35% faster and recover a bit faster
{
  const done = new Set();
  for (const c of Object.values(CHARACTERS)) {
    const m = c.moves && c.moves.dashAttack;
    if (!m || done.has(m)) continue;
    done.add(m); m.startup *= 0.65; m.endlag *= 0.85;
  }
}
CHARACTERS.STICKMAN.ult = ({
  name: 'OVERDRIVE',
  slashes: [STICKMAN_MOVES.jab.strike, STICKMAN_MOVES.counter.strike, STICKMAN_MOVES.sideGround.strike],
  kicks:   [STICKMAN_MOVES.fair.strike, STICKMAN_MOVES.nair.strike, STICKMAN_MOVES.bair.strike],
  finalWind: STICKMAN_MOVES.upGround.wind, finalStrike: STICKMAN_MOVES.upGround.strike,
  perHit: 1.0, final: { dmg: 12, base: 480, growth: 6, angle: 80 }, cutscene: false,
});
CHARACTERS.HUNTER.ult = { name: 'ERASER CANNON', hunterMove: HUNTER_ERASER };
CHARACTERS.FLAMEKING.sideUlt = { name: 'AMATERASU', amaterasu: true };   // (SIDE + I: the black flame)
// FLAME KING's ULTIMATE (I): PROMINENCE BURN - he plants himself, the fire gathers (aim it like Lance's: up / left / right, and
// down in the air)... and on the roar a HUGE BEAM OF FIRE pours out of him, burning for 2 seconds (its own sound: FK_PB)
CHARACTERS.FLAMEKING.ult = { name: 'PROMINENCE BURN', beamUlt: true, fkBeam: true, windTime: 1.05, beamTime: 3.2 };   // (wind + the 0.4 freeze = FK_PB.fire: he SAYS it, then it pours out - through the whole roar)
const FK_PB = { src: 'sounds/battle/flameking-prominence.mp3', vol: 0.9, fire: 1.45,   // (fire: where in the sound the beam pours out - just after "PROMINENCE... BURN!" (0.2-1.3s); the roar runs to 4.7s)
             tick: { dmg: 0.53, base: 110, growth: 0, noStop: true }, final: { dmg: 12, base: 520, growth: 5.6, ultFinal: true } };
function playPbSong(f, wind) {
  stopPbSong(f);
  if (!soundOn) return null;
  let el; try { el = new Audio(FK_PB.src); } catch (e) { return null; }
  el.preload = 'auto'; el.volume = clamp(FK_PB.vol * settings.master * settings.sfx * 1.4, 0, 1);
  const go = () => { try { el.currentTime = Math.max(0, FK_PB.fire - wind); } catch (e) {} el.play().catch(() => {}); };
  if (el.readyState >= 1) go(); else { el.addEventListener('loadedmetadata', go, { once: true }); el.load(); }
  const h = { el, at: performance.now() }; f.pbSong = h;
  el.addEventListener('ended', () => { if (f.pbSong === h) f.pbSong = null; }, { once: true });   // (done: nothing left holding on to it)
  return h;
}
function stopPbSong(f) { const h = f && f.pbSong; if (!h) return; f.pbSong = null; try { h.el && h.el.pause(); } catch (e) {} }
CHARACTERS.OLDMAN.ult = { name: 'MAX POWER BLITZ',
  slashes: [OLDMAN_MOVES.omTaidoJab.strike, OLDMAN_MOVES.omBackfist.strike, OLDMAN_MOVES.omThunderPalm.strike, OLDMAN_MOVES.sideGround.strike],
  kicks: [OLDMAN_MOVES.omSpinDemon.strike, OLDMAN_MOVES.omFlipKick.strike, OLDMAN_MOVES.downGround.strike],
  finalWind: OLDMAN_MOVES.upGround.wind, finalStrike: OLDMAN_MOVES.upGround.strike,
  perHit: 1.0, final: { dmg: 12, base: 480, growth: 6, angle: 42 }, cutscene: false };
CHARACTERS.HUNTER.altUlt = { name: 'GIGANTIC ROAR', hunterMove: HUNTER_ROAR };
// HAILIE: FLYING RAIJIN - she rings them with kunai, then teleports between them, cutting through them from every side (anyone
// close by gets caught in it too) - and finishes with the knife through their chest: a launch that's PURELY HORIZONTAL
CHARACTERS.HAILIE.ult = { name: 'RAIJIN ZERO', hDome: true, hZero: true };   // (I, transformed: marked kunai, a clone, a golden cloak and a Rasengan from both sides at once. 74-raijin-zero-3d.js)
CHARACTERS.HAILIE.altUlt = { name: 'HALL OF PORTALS', hDome: true };      // (DOWN + I: one very fast kunai; if it lands she's there, and kicks them across the stage into a portal - out into a dome of them, where she cuts through them out of every one. 73-portal-dome-3d.js)
// (KUNAI BARRAGE - a tracking kunai at everyone, then a Rasengan each - has no button for now: { name: 'KUNAI BARRAGE', hKunaiUlt: true } puts it back on one)
CHARACTERS.HAILIE.sideUlt = { name: 'RASENGAN DROP', hRasenDrop: true };   // (SIDE + I: one kunai - she teleports above them and drives a Rasengan down through them)
CHARACTERS.HAILIE.upUlt = { name: 'FLYING RAIJIN', raijin: true, finalWind: H_POSE.stab, finalStrike: H_POSE.chest, final: { dmg: 6, base: 780, growth: 7, angle: 0 } };
CHARACTERS.HAILIE.transformName = 'THE VOICES';
const RAIJIN = { throwT: 0.35, strikes: 14, every: 0.075, R: 170, hitR: 220, dmg: 1.6, final: 0.32 };
function updateRaijinUlt(U, dt) {
  const u = U.user, v = U.target, once = k => !U.events.has(k) && U.events.add(k);
  watchUltBlocks(U);
  u.vx = u.vy = 0; v.vx = v.vy = 0; u.anim += dt; v.anim += dt;
  v.hitFlash = Math.max(0, v.hitFlash - dt); U.jolt = Math.max(0, (U.jolt || 0) - dt);
  if (once('setup')) {
    U.phase = 'throw'; U.t = 0; U.kunais = []; U.n = 0;
    const s = v.onPlatform || ((v.x > STAGE.x && v.x < STAGE.x + STAGE.w) ? STAGE : null);
    if (s && Math.abs(v.y - s.y) < 6) U.baseY = s.y;
    U.cx = U.baseX; U.cy = U.baseY - 55;
    for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2 + 0.2; U.kunais.push({ x: U.cx + Math.cos(ang) * RAIJIN.R, y: U.cy + Math.sin(ang) * RAIJIN.R * 0.75, ang: ang + Math.PI, t0: k * 0.035 }); }
    U.near = fighters.filter(o => o !== u && o !== v && !o.out && o.respawnTimer <= 0 && !allies(u, o) && !isIntangible(o) && Math.hypot(o.x - v.x, o.y - v.y) < RAIJIN.hitR);
    for (const o of U.near) { o.action = { type: 'ultVictim', t: 0, pose: LV.hurtA }; o.vx = o.vy = 0; o.shielding = false; }
    sfx.whoosh(true);
  }
  v.x = U.baseX + (U.jolt > 0 ? (Math.random() - 0.5) * 6 : 0); v.y = U.baseY;
  if (U.phase === 'throw') {                                       // the kunai fanned out round them
    U.userPose = U.t < RAIJIN.throwT / 2 ? H_POSE.throwW : H_POSE.throwS; u.face = Math.sign(v.x - u.x) || u.face;
    U.victimPose = LV.guard;
    if (U.t >= RAIJIN.throwT) { U.phase = 'combo'; U.t = 0; U.next = 0; }
    return;
  }
  if (U.phase === 'combo') {                                       // teleport - cut - teleport - cut...
    U.next -= dt;
    while (U.next <= 0 && U.n < RAIJIN.strikes) {
      U.next += RAIJIN.every;
      const k = U.kunais[(U.n * 3) % U.kunais.length];
      ghosts.push({ fig: figureOf(u), life: 0.2, max: 0.2, color: hPortalColor(u) });
      u.x = k.x; u.y = k.y + 55; u.face = Math.sign(v.x - u.x) || u.face;
      U.userPose = U.n % 2 ? H_POSE.stab : H_POSE.stab2;
      const hit = t => { t.damage += RAIJIN.dmg * U.power; if (!t.transformed) t.ult = Math.min(ULT_MAX, (t.ult || 0) + RAIJIN.dmg * 0.5); t.hitFlash = 0.06; burst(t.x, t.y - 55, [HL.gold, '#ffffff', hPortalColor(u)], 8, 0, Math.PI, 500, { grav: 0 }); };
      hit(v); U.jolt = 0.06;
      for (const o of U.near) if (fighters.includes(o) && o.respawnTimer <= 0) hit(o);
      slashLine(v.x, v.y - 55, Math.atan2((v.y - 55) - k.y, v.x - k.x), 240, 0.12);
      sfx.hit(0.5); sfx.knife(0.8); sfx.vanish(0.4); shake = Math.max(shake, 6); hitstop = Math.max(hitstop, 0.015);
      U.victimPose = U.n % 2 ? LV.hurtA : LV.hurtB; U.n++;
    }
    if (U.n >= RAIJIN.strikes && U.next <= 0) { U.phase = 'final'; U.t = 0; }
    return;
  }
  if (U.phase === 'final') {                                       // right in front of them - and the knife through the chest
    if (once('finalTp')) { ghosts.push({ fig: figureOf(u), life: 0.25, max: 0.25, color: hPortalColor(u) }); u.x = v.x - U.dir * 44; u.y = U.baseY; u.face = U.dir; sfx.vanish(1); }
    U.userPose = U.t < RAIJIN.final * 0.6 ? H_POSE.stab2 : H_POSE.chest;
    if (U.t >= RAIJIN.final) {
      impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: v.x, y: v.y - 60, ang: 0, all: true, focus: true };
      burst(v.x, v.y - 60, [HL.gold, '#ffffff', HL.red], 40, U.dir > 0 ? 0 : Math.PI, 0.5, 900, { grav: 0 }); shake = Math.max(shake, 20); sfx.knife(); sfx.huge ? sfx.huge() : sfx.slam();
      endRaijinUlt(U);
    }
  }
}
function endRaijinUlt(U) {
  const u = U.user, v = U.target;
  for (const o of U.near || []) if (o.action && o.action.type === 'ultVictim') { o.action = null; knock(o, { dmg: 3, base: 420, growth: 3, angle: 0 }, Math.sign(o.x - u.x) || U.dir, U.power, o.x, o.y - 55); }
  ult = null;
  v.action = null; v.x = U.baseX; v.y = U.baseY;
  u.action = { type: 'land', t: 0, dur: 0.3 };
  if (ultFinalParried(U, v, v.x, v.y - 60)) return;                 // (REPELLED: the last stab is perfect-blocked)
  knock(v, { ...U.def.final, ultFinal: true }, U.dir, U.power, v.x, v.y - 60);
  v.vy = 0; v.ground = false; v.y -= 3; if (v.action && v.action.type === 'hitstun') v.action.flat = 0.55;   // PURELY HORIZONTAL
}
function drawRaijin(U) {
  if (!U.kunais || U.phase === 'final') return;
  for (const k of U.kunais) {
    if (U.t < k.t0 && U.phase === 'throw') continue;
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.ang);
    ctx.fillStyle = sketch ? '#333333' : '#c8ccd6'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(0, -4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = sketch ? '#333333' : HL.black; ctx.fillRect(-10, -1.5, 10, 3);
    ctx.strokeStyle = hPortalColor(U.user); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-12, 0, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
CHARACTERS.HUNTER.l3Ult = { name: 'DRAGON FIST', hunterMove: HUNTER_DFIST };   // (his I ult once he's Legendary 3)

