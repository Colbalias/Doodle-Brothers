// ---- the ONLINE SOUND GATE (see gateSound): every sound function wrapped. This runs HERE, after every file has loaded -
// a function declared in a file that loads later would replace its wrapper with the bare function again.
playBuffer = gateSound('buf', playBuffer);               // (voice lines, ult songs...)
playPerfectShield = gateSound('shield', playPerfectShield);
playTeleport = gateSound('teleport', playTeleport);
startUiSong = gateSound('uiSong', startUiSong, (h, [f]) => { if (h && f) f.uiSong = h; });          // (Lance's Ultra Instinct theme)
playSsj2Song = gateSound('ssj2Song', playSsj2Song, (h, [f]) => { if (h && f) f.ssj2Song = h; });
playHunterL3Song = gateSound('l3Song', playHunterL3Song, (h, [f]) => { if (h && f) f.l3Song = h; });
playHunterL2Song = gateSound('l3Song', playHunterL2Song, (h, [f]) => { if (h && f) f.l3Song = h; });   // (Hunter's Legendary song)
playSs1Song = gateSound('ss1Song', playSs1Song, (h, [f]) => { if (h && f) f.ss1Song = h; });
playSsgSong = gateSound('sgSong', playSsgSong, (h, [f]) => { if (h && f) f.sgSong = h; });
playFxSong = gateSound('fxSong', playFxSong, (h, [f]) => { if (h && f) f.fxSong = h; });   // (Lance's Final Explosion song)   // (Lance's Super Saiyan God song)
playGrindSong = gateSound('grindSong', playGrindSong, (h, [f]) => { if (h && f) f.grindSong = h; });   // (Hunter's Glacier Grind)
playOnePunchSong = gateSound('opSong', playOnePunchSong, (h, [f]) => { if (h && f) f.opSong = h; });   // (Colten's One Punch)
playMegazordSong = gateSound('mzSong', playMegazordSong, (h, [f]) => { if (h && f) f.mzSong = h; });   // (Sevon's Megazord comeback)
playHakaiSong = gateSound('hkSong', playHakaiSong, (h, [f]) => { if (h && f) f.hkSong = h; });   // (Colby's HAKAI)
playKbSfx = gateSound('kbSfx', playKbSfx);
playKbSong = gateSound('kbSong', playKbSong, (h, [f]) => { if (h && f) f.kbSong = h; });   // (Lance Jr's ENDLESS KI BLADE)
sfxLion = gateSound('sfxLion', sfxLion);   // (Lance's NIGHT LION: its roar)
playFsSong = gateSound('fsSong', playFsSong, (h, [f]) => { if (h && f) f.fsSong = h; });   // (Flame King's FALLING SUN)
playAmSong = gateSound('amSong', playAmSong, (h, [f]) => { if (h && f) f.amSong = h; });
playPbSong = gateSound('pbSong', playPbSong, (h, [f]) => { if (h && f) f.pbSong = h; });   // (Flame King's PROMINENCE BURN)   // (Flame King's AMATERASU)
playRgSong = gateSound('rgSong', playRgSong, (h, [f]) => { if (h && f) f.rgSong = h; });
playOmSong = gateSound('omSong', playOmSong, (h, [f]) => { if (h && f) f.omSong = h; });
playAsSong = gateSound('asSong', playAsSong, (h, [f]) => { if (h && f) f.asSong = h; });
playMadSong = gateSound('madSong', playMadSong, (h, [f]) => { if (h && f) f.madSong = h; });   // (Colbalias's comeback voice)   // (Colten's AIR SUPPORT call-in)   // (The Old Man's MAX POWER KAMEHAMEHA)   // (Colby's GOD OF COMBAT)
kameRelease = gateSound('kameHa', kameRelease);                    // (Lance's "...HAAA!" + the blast)
kaiokenSfx = gateSound('kaioSnd', kaiokenSfx);                     // ("KAIOKEN!")
playLeeSong = gateSound('leeSong', playLeeSong, (h, [f]) => { if (h && f) f.leeSong = h; });   // (Colby's Primary Lotus)
playTsuSong = gateSound('tsuSong', playTsuSong, (h, [f]) => { if (h && f) f.tsuSong = h; });   // (Colbalias's Tsukuyomi: the Mugen Tsukuyomi clip)
playSharinganSfx = gateSound('sfx.sharingan', playSharinganSfx); playTsuBlade = gateSound('sfx.tsuBlade', playTsuBlade);
playRoarSfx = gateSound('sfx.hroar', playRoarSfx);   // (Hunter's Gigantic Roar clip)   // (Colbalias's Tsukuyomi: the eye opening)   // (Lance's Super Saiyan song)   // (Hunter's Legendary 3 song)    // (Lance's Super Saiyan 2 song)
// ---------------- Main loop (fixed 120 Hz physics) ----------------
const STEP = 1 / 120;
let last = performance.now(), acc = 0;
// A BUG MID-FRAME used to stop the game dead (the loop never got to ask for the next frame). Now it's logged (once per kind)
// and the canvases are put straight (a crash mid-draw can leave a transform / clip / alpha behind) - and the game carries on.
const frameErrSeen = new Set();
function frameError(e, where) {
  const key = where + ':' + (e && e.message);
  if (!frameErrSeen.has(key)) { frameErrSeen.add(key); console.error('[Doodle Brothers] ' + where + ' error (skipped that frame):', e); }
  for (const c of new Set([ctx, sctx, typeof loCtx !== 'undefined' ? loCtx : null])) { if (!c) continue;   // (unwind whatever save()s the crash left open - clips, alpha, blur - then a clean slate)
    try { for (let k = 0; k < 64; k++) c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.filter = 'none'; } catch (_) {} }
}
// STILL LOADING: this loop starts before the files after this one are in (the intros are all in those) - so till everything's
// loaded the screen just stays black. (The home screen and its music used to flash up here, before the intro.)
let booting = document.readyState === 'loading';
document.addEventListener('DOMContentLoaded', () => { booting = false; });   // (the intro starts on this same event - see 23-intro2.js - so nothing's ever drawn in between)
function frame(now) {
  if (booting) {
    last = now; for (const k in pressed) delete pressed[k];
    mouse.click = mouse.moved = mouse.right = false;
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.fillStyle = '#000'; sctx.fillRect(0, 0, canvas.width, canvas.height);
    requestAnimationFrame(frame); return;
  }
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  padsFresh();                                       // (read the controllers once, right now, for this whole frame)
  if (typeof spackSceneTick === 'function') spackSceneTick();   // ("CHOOSE YOUR CHARACTER!" when the select screen opens)
  { const party = scene === 'fight' && partyMatch(); if (party !== !!window.__partyFight) { window.__partyFight = party; fit(); } }
  syncPauseAudio();                                  // paused: the fight's audio freezes, the menu music comes in
  sweepChidoriSounds(); sweepHeldSounds();           // (no loop / song is ever left playing on its own)
  if (scene === 'fight' && hitstop > 0) latchPadTaps();   // (taps during a hit-freeze aren't lost)
  updateMenuMusic(elapsed);                          // menu music: on in menus, fades out for fights
  updateBattleMusic(elapsed);                        // battle music: a random song every fight
  // Menus run at screen rate, outside the fight
  if (scene !== 'fight') {
    menuTime += elapsed;
    if (scene === 'intro') { if (typeof introUpdate === 'function') introUpdate(elapsed); else scene = 'home'; }   // THE INTRO (see 20-intro.js)
    else if (scene === 'select') { if (!window.sbNetOpen) selectUpdate(elapsed); }   // (not while the ONLINE screens are open)
    else if (scene === 'home') homeUpdate(elapsed);
    else if (scene === 'options') optionsUpdate(elapsed);
    else if (scene === 'controls') controlsUpdate(elapsed);
    else if (scene === 'movesets') movesetsUpdate(elapsed);
    else if (scene === 'arcade') arcadeUpdate(elapsed);
    else if (scene === 'minigames') minigamesUpdate(elapsed);
    else if (scene === 'rules') rulesUpdate(elapsed);
    else if (scene === 'hunterball') hunterBallUpdate(elapsed);
    else if (scene === 'chess') chessUpdate(elapsed);   // DOODLE CHESS (see 21-chess.js)
    else if (scene === 'poker') pokerUpdate(elapsed);   // DOODLE HOLD'EM (see 22-poker.js)
    else if (scene === 'blackjack') blackjackUpdate(elapsed);   // DOODLE BLACKJACK + THE SHOP (see 29-wallet-blackjack-shop.js)
    else if (scene === 'shop') shopUpdate(elapsed);
    else if (scene === 'stagevote') stageVoteUpdate(elapsed);
    else if (scene === 'results') resultsUpdate(elapsed);
    for (const k in pressed) delete pressed[k];
    if (scene === 'intro') { if (typeof drawIntro === 'function') drawIntro(); }
    else if (scene === 'select') drawSelect(); else if (scene === 'controls') drawControls();
    else if (scene === 'home') { drawHome(); if (home.phase === 'menu') drawWalletHome(); } else if (scene === 'options') drawOptions();
    else if (scene === 'movesets') drawMovesets();
    else if (scene === 'arcade') drawArcade();
    else if (scene === 'minigames') drawMinigames();
    else if (scene === 'rules') drawRules();
    else if (scene === 'hunterball') drawHunterBallMenu();
    else if (scene === 'chess') drawChess();
    else if (scene === 'poker') drawPoker();
    else if (scene === 'blackjack') drawBlackjack();
    else if (scene === 'shop') drawShop();
    else if (scene === 'stagevote') drawStageVote();
    else if (scene === 'results' && results) drawResults();
    drawUpdateToast(elapsed);
    acc = 0;
    requestAnimationFrame(frame);
    return;
  }
  // Pause toggle (ESC or the controller's MENU button)
  const md = menuDevices(elapsed);
  // A controller that isn't driving anyone presses a button -> it takes over a fighter
  for (const d of md) {
    if (netActive()) break;                          // online: nobody takes over a fighter
    if (watchMode) {                                 // WATCHING CPUs: START (or A on a controller) = WATCH off, and you're in. (B / ESC pause it. Not in ARCADE / HUNTER BALL: those run themselves)
      if (!paused && !(arcade && arcade.active) && !(hb && hb.active) && !(chess && chess.active) && (d.tap.start || (d.dev.startsWith('pad') && d.tap.ok))) {
        watchMode = false; claimFighter(d.dev); d.tap.pause = d.tap.back = false;
        if (d.dev === 'keyboard') for (const k in pressed) delete pressed[k];
      }
      continue;
    }
    if (d.dev.startsWith('pad') && (d.tap.ok || d.tap.back || d.tap.alt || d.tap.start) &&
        !fighters.some(f => f.controller === d.dev)) { claimFighter(d.dev); d.tap.pause = false; }
  }
  if (netActive()) {                                 // online: no pausing (ESC twice = leave the match)
    if (md.some(d => d.tap.pause)) netEscape();
  } else if (md.some(d => d.tap.pause || (watchMode && !paused && d.tap.back))) {   // (watching CPUs: BACK pauses too)
    paused = !paused; pauseSel = 0;
    for (const d of md) if (d.backHeld) pauseBackHold[d.dev] = -1;   // (the press that opened it: ignored till it's let go)
    for (const k in pressed) delete pressed[k];
    mouse.click = mouse.moved = mouse.right = false;
  } else if (paused) {
    pauseUpdate(md);
    for (const k in pressed) delete pressed[k];
  }
  if (paused || scene !== 'fight') {
    if (scene === 'fight') { render(); drawPause(); }
    acc = 0;
    requestAnimationFrame(frame);
    return;
  }
  mouse.click = mouse.moved = mouse.right = false;
  if (matchOver) {                                   // GAME! - let it play out in slow-mo, then the results screen
    matchOver.t += elapsed;
    if (matchOver.t > 2.4) { showResults(); menuTime = 0; requestAnimationFrame(frame); return; }
  }
  const speed = () => GAME_SPEED * timeScale * ((netActive() ? netTurbo : turbo) ? TURBO_SPEED : 1) * (slowmo > 0 ? SLOWMO_HIT_SCALE : 1);
  acc += elapsed * speed() * (netActive() ? netPace() : 1);   // turbo = faster; big hits = slow-mo; online = stay in step with the others
  impactFrame = Math.max(0, impactFrame - elapsed * Math.max(timeScale, 0.25));   // lasts longer in slow-mo
  acc = Math.min(acc, STEP * 24);                    // (never try to catch up more than 0.2s at once)
  while (acc >= STEP) {
    // slow-mo and the x-ray count down per game step (as the real time that step takes), so both
    // players' games always agree on them online
    const realStep = STEP / Math.max(0.01, speed());
    if (netActive()) { if (!netTick(realStep)) { acc = Math.min(acc, STEP); break; } }   // online: waits for the other player's inputs
    else {
      if (hitstop > 0) {
        hitstop -= STEP;              // freeze frame on hits (inputs are kept for after)
        for (const f of fighters) if (f.action && typeof f.action.songT === 'number') f.action.songT += STEP / Math.max(0.01, speed());   // (EVERY move that runs on its song - ultimates, transformations, comebacks - keeps going through the hitstop, so it stays on the music)   // (Colby's Primary Lotus runs on its song - it doesn't pause)
      } else {
        try { update(STEP); } catch (e) { frameError(e, 'update'); }   // (a bug in one frame must never freeze the whole game)
        for (const k in pressed) delete pressed[k];
      }
    }
    if (!(netActive() && netplay.rb)) {             // (ROLLBACK runs these clocks inside its own steps - see rbStepClocks)
      slowmo = Math.max(0, slowmo - realStep);
      if (xray) { xray.t -= realStep; if (xray.t <= 0) xray = null; }
    }
    acc -= STEP;
  }
  if (netActive()) netAfterFrame();
  try { render(); } catch (e) { frameError(e, 'render'); }
  if (netplay) netDrawOverlay();                     // online: "waiting for opponent", ping, desync warning
  drawUpdateToast(elapsed);                          // "update ready" (briefly)
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// =====================================================================
//  ROLLBACK (online): save the WHOLE fight at any step, and put it back exactly. net.js keeps a snapshot for every
//  recent step; when a friend's real button presses turn out different from what we guessed, it loads the snapshot
//  from that step and quietly REPLAYS the steps since (no sounds, no extra sparks) with the right presses.
//  What gets saved: every fighter (and clone), projectiles, thrown weapons, ropes, the running ultimate, the cage,
//  the clocks (time / hit-freeze / slow-mo / x-ray), the camera and the weapon watchdog. Anything that never changes
//  during a fight (moves, looks, poses, stage...) is SHARED between snapshots, not copied.
// =====================================================================
const RB = { resim: false, statics: new WeakSet(), ready: false };
function rbMarkStatic(v, seen = new Set()) {               // everything reachable from the game's fixed tables: never copied
  if (v === null || typeof v !== 'object' || seen.has(v)) return;
  seen.add(v); RB.statics.add(v);
  if (v instanceof Map) { for (const [k, x] of v) { rbMarkStatic(k, seen); rbMarkStatic(x, seen); } return; }
  if (v instanceof Set) { for (const x of v) rbMarkStatic(x, seen); return; }
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== Array.prototype && proto !== null) return;
  for (const k in v) rbMarkStatic(v[k], seen);
}
function rbInit() {
  if (RB.ready) return; RB.ready = true;
  const seen = new Set();
  for (const root of [CHARACTERS, CLONE_STRING, COLTEN_GANON, COLTEN_KATANA_KIT, WEAPONS, LANCE_FORMS, THROWS, THROW_ANIM, STAGE_LIST,
                      CHAR_ALTS, altLooks, profiles, STAGE, PLATFORMS]) rbMarkStatic(root, seen);
}
// a new online match: mark everything that's shared again (movesets that are only built once they're needed weren't there before)
function rbFresh() {
  RB.ready = false; rbInit();
  for (const mv of [coltenAxeMoves(), coltenPSMoves(), coltenFistMoves(), ...fighterPool.map(f => f.moveset)]) rbMarkStatic(mv);
}
function rbClone(v, memo) {
  if (v === null || typeof v !== 'object') return v;       // numbers, strings, functions...
  const m = memo.get(v); if (m !== undefined) return m;
  if (RB.statics.has(v)) return v;
  if (Array.isArray(v)) { const out = new Array(v.length); memo.set(v, out); for (let i = 0; i < v.length; i++) out[i] = rbClone(v[i], memo); return out; }
  if (v instanceof Set) { const out = new Set(); memo.set(v, out); for (const x of v) out.add(rbClone(x, memo)); return out; }
  if (v instanceof Map) { const out = new Map(); memo.set(v, out); for (const [k, x] of v) out.set(rbClone(k, memo), rbClone(x, memo)); return out; }
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return v;   // audio nodes etc.: shared
  const out = {}; memo.set(v, out);
  for (const k in v) out[k] = rbClone(v[k], memo);
  return out;
}
const RB_MORE = () => [madPups, cShips, eraserFloods, cNukes, cTracers, cAxeArcs, madMeteors, omLogs, mzBlasts];
function rbSave() {
  rbInit();
  for (const pl of PLATFORMS) RB.statics.add(pl);          // (platforms are never copied - whoever's standing on one has to still be on THAT one after a rewind)
  const memo = new Map();
  return {
    pool: fighterPool.map(f => rbClone(f, memo)),
    fighters: rbClone(fighters, memo), projectiles: rbClone(projectiles, memo), scythes: rbClone(scythes, memo), ropeFx: rbClone(ropeFx, memo),
    cam: rbClone(cam, memo), weaponLost: rbClone(weaponLost, memo),
    g: rbClone({ time, hitstop, slowmo, xray, lastXray, ult, cage, matchOver, camPunch, ultBanner, simFrame, readyT, ubTimer, ubArmed, ubDoubleT }, memo),
    ultBalls: rbClone(ultBalls, memo),
    // (COLTEN's gunships, the Eraser Cannon's floods and these effects; and the STAGE itself - Heel's cage match moves everyone to the ring)
    more: RB_MORE().map(a => rbClone(a, memo)),
    stage: { def: stageDef, trip: ringTrip ? { ...ringTrip } : null, STAGE: { ...STAGE }, BLAST: { ...BLAST }, plats: PLATFORMS.slice() },
  };
}
const RB_SOUND_SLOTS = ['kiSnd', 'kameSnd', 'shotSnd', 'chidoriSnd', 'uiSong', 'ssj2Song', 'shipSong', 'ninthSnd', 'l3Song', 'ss1Song', 'sgSong', 'fxSong', 'tsuSong', 'leeSong', 'grindSong', 'roarSnd', 'sunSong', 'opSong', 'mzSong', 'hkSong', 'rgSong', 'kbSong', 'fsSong', 'omSong', 'asSong', 'amSong', 'pbSong', 'madSong'];
function rbLoad(S) {
  noteHeldSounds();
  const liveSounds = fighterPool.map(f => RB_SOUND_SLOTS.map(k => f[k]));   // (what's playing right now - kept through the rewind)
  const memo = new Map();
  S.pool.forEach((c, i) => memo.set(c, fighterPool[i]));    // the 4 player fighters stay the SAME objects (the rest of the game holds onto them)
  memo.set(S.fighters, fighters); memo.set(S.projectiles, projectiles); memo.set(S.scythes, scythes); memo.set(S.ropeFx, ropeFx);
  memo.set(S.cam, cam); memo.set(S.weaponLost, weaponLost);
  { const Z = S.stage; stageDef = Z.def; ringTrip = Z.trip ? { ...Z.trip } : null; Object.assign(STAGE, Z.STAGE); Object.assign(BLAST, Z.BLAST); PLATFORMS.length = 0; PLATFORMS.push(...Z.plats); }
  const fill = (live, snap) => { const vals = {}; for (const k in snap) vals[k] = rbClone(snap[k], memo); for (const k of Object.keys(live)) delete live[k]; Object.assign(live, vals); };
  const fillArr = (live, snap) => { const vals = snap.map(x => rbClone(x, memo)); live.length = 0; for (const x of vals) live.push(x); };
  S.pool.forEach((c, i) => fill(fighterPool[i], c));
  fill(cam, S.cam); fill(weaponLost, S.weaponLost);
  fillArr(fighters, S.fighters); fillArr(projectiles, S.projectiles); fillArr(scythes, S.scythes); fillArr(ropeFx, S.ropeFx);
  const g = rbClone(S.g, memo);
  time = g.time; hitstop = g.hitstop; slowmo = g.slowmo; xray = g.xray; lastXray = g.lastXray; ult = g.ult; cage = g.cage;
  matchOver = g.matchOver; camPunch = g.camPunch; ultBanner = g.ultBanner; simFrame = g.simFrame || 0; readyT = g.readyT || 0;
  ubTimer = g.ubTimer || 0; ubArmed = !!g.ubArmed; ubDoubleT = g.ubDoubleT || 0; fillArr(ultBalls, S.ultBalls || []);   // (the ULT BALLS)
  RB_MORE().forEach((a, i) => fillArr(a, S.more[i]));
  heardFrame = -1;
  fighterPool.forEach((f, i) => RB_SOUND_SLOTS.forEach((k, j) => { f[k] = liveSounds[i][j]; }));   // (no loop restarted by a rollback - the per-frame checks stop it if it no longer belongs)                                          // (sound labels count from 0 again for the step being replayed)
}
// replaying steps: silent, and the sparks / after-images / texts they make are thrown away (they were already shown)
function rbReplay(fn) {
  const keep = [particles.length, ghosts.length, painTexts.length, auraWaves.length, stains.length, cracks.length, pitCracks.length, koFlashes.length];
  const snd = soundOn, sh = shake, imp = impactFrame;
  RB.resim = true; RB.soundWas = snd; soundOn = false;
  try { fn(); }
  finally {
    RB.resim = false; soundOn = snd; shake = sh; impactFrame = imp;
    [particles, ghosts, painTexts, auraWaves, stains, cracks, pitCracks, koFlashes].forEach((arr, i) => { if (arr.length > keep[i]) arr.length = keep[i]; });
  }
}
// the clocks the frame loop runs down after each step (slow-mo, x-ray) - rollback runs them inside its own steps
function rbStepClocks() {
  const sp = GAME_SPEED * timeScale * (netTurbo ? TURBO_SPEED : 1) * (slowmo > 0 ? SLOWMO_HIT_SCALE : 1);
  const realStep = STEP / Math.max(0.01, sp);
  slowmo = Math.max(0, slowmo - realStep);
  if (xray) { xray.t -= realStep; if (xray.t <= 0) xray = null; }
}
Object.assign(window, { rbSave, rbLoad, rbReplay, rbStepClocks, rbFresh });
