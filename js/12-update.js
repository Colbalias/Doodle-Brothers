// ---------------- Main update ----------------
// GRAB DAMAGE (balance, Nov 2026): every bit of damage taken while GRABBED or being THROWN - pummels, every throw, command
// grabs - is scaled down. Captain Heel's a bit more, but his throws still hit the hardest in the game.
const GRAB_DMG = { all: 0.75, AIDEN: 0.95 };
// NO METER FROM BEING ULTED: getting hit by someone's ULTIMATE (any of its hits, its finisher, its cutscene - incl. Lance's
// Ultra Instinct beat-down) never charges your own ult meter. Checked here every frame as a safety net (the ult sequences
// add damage in lots of places), and in knock() for hits marked ultFinal / ultHit.
function beingUlted(f) {
  if (ult && (ult.target === f || (ult.extras && ult.extras.some(e => e.t === f)))) return true;
  const a = f.action;
  if (a && (a.type === 'ultVictim' || a.type === 'kiBladeVictim' || a.type === 'lionVictim' || a.type === 'fsVictim' || a.type === 'thrown' && a.holder && a.holder.action && a.holder.action.type === 'shipUlt')) return true;
  if (projectiles.some(s => s.kind === 'dragon' && s.victim === f)) return true;
  if (projectiles.some(s => s.kind === 'tiger' && s.caught && s.caught.includes(f))) return true;
  if (a && a.type === 'sunFrozen') return true;                   // (stopped by Colten's cut, waiting for the sun)
  if (fighters.some(o => o !== f && o.action && o.action.type === 'attack' && o.action.move && o.action.move.hunterUlt && o.action.whipVictim === f)) return true;   // (Hunter's Glacier Grind)
  return fighters.some(o => o !== f && o.action && ((o.action.type === 'uiTransform' || o.action.type === 'ssj2Cut') && o.action.victim === f ||
                                                    o.action.type === 'kiBarrage' && o.action.target === f));   // (It's My Turn's ki barrage)
}
function hunterRage(f, dt, d0) {
  if (f.action && f.action.type === 'hL3Cut') return;             // (mid-cutscene)
  if ((f.hForm || 0) >= HUNTER_FORMS.length - 1) f.l2Pending = false;   // (LEGENDARY 3 already: the Legendary cutscene must never drop him back a form)
  if (f.l2Pending && f.respawnTimer <= 0 && !f.out && (!f.action || f.action.type === 'land') && !ult) { f.l2Pending = false; startHunterL2Cut(f); return; }
  if (f.l2Pending) return;                                          // (waiting to be free for the Legendary cutscene: the meter holds)
  if (f.stompCD > 0) f.stompCD = Math.max(0, f.stompCD - dt);   // (the Broly Stomp's cooldown)
  if (f.respawnTimer > 0 || f.out) return;                    // (KO'd: the meter waits - and he KEEPS his form through the KO)
  if ((f.hForm || 0) >= HUNTER_FORMS.length - 1) { f.rage = HUNTER_RAGE.max; return; }
  let g = HUNTER_RAGE.passive * dt + Math.max(0, f.damage - (d0 ?? f.damage)) * HUNTER_RAGE.perDmg;   // (always building, a little - faster when he's hurt)
  if (fighters.some(o => o !== f && o.char === 'LANCE' && !o.minion && o.respawnTimer <= 0 && Math.hypot(o.x - f.x, o.y - f.y) < HUNTER_RAGE.lanceR))
    g += HUNTER_RAGE.nearLance * dt;                          // (LANCE: just being near him sets him off)
  g /= 1 + HUNTER_RAGE.formCost * (f.hForm || 0);             // (every form after the first takes longer to reach)
  f.rage = (f.rage || 0) + g;
  if ((f.hForm || 0) === 2) { f.rage = Math.min(HUNTER_RAGE.max, f.rage); return; }   // (LEGENDARY: it fills and HOLDS - Legendary 3 is his last-two-stocks COMEBACK: see hL3Ready)
  if (f.rage >= HUNTER_RAGE.max) { f.rage = 0; hunterFormUp(f); }
}
function hunterFormUp(f) {
  if ((f.hForm || 0) >= 2) return;                                // (LEGENDARY 3 is only ever his COMEBACK)
  if ((f.hForm || 0) + 1 === 2 && !f.minion && !f.l2Seen) { f.l2Pending = true; return; }   // LEGENDARY: its own cutscene too (the first time each match)
  f.hForm = (f.hForm || 0) + 1;
  const F = HUNTER_FORMS[f.hForm], S = hScale(f);
  sfx.hunterForm(f.hForm);                                        // (his transformation sound)
  ultBanner = { t: 1.3, title: 'RAGE', name: F.name, color: F.aura, who: f };
  hitstop = Math.max(hitstop, 0.25); shake = Math.max(shake, 18); camPunch = 1;
  impactFrame = 0.1; impactAt = { x: f.x, y: f.y - 60 * S, ang: 0, all: true, focus: true, invert: f.hForm >= 2 };
  ring(f.x, f.y - 50 * S); ring(f.x, f.y - 90 * S);
  burst(f.x, f.y - 55 * S, [F.aura, '#ffffff', F.hair], 60, 0, Math.PI, 900, { grav: 0 });
  for (let k = 0; k < 6; k++) bolt(f.x, f.y - 60 * S, Math.random() * Math.PI * 2, 90, 0.14, F.aura);
  for (const o of fighters) {                                 // the power-up blows everyone near him back
    if (o === f || allies(f, o) || o.respawnTimer > 0 || isIntangible(o) || (o.action && ['grabbed', 'whipped', 'thrown', 'ultVictim', 'ultSeq'].includes(o.action.type))) continue;
    if (Math.abs(o.x - f.x) < 170 * S / HS && Math.abs(o.y - f.y) < 160) applyHit(o, { dmg: 2, base: 520, growth: 0, angle: 40 }, Math.sign(o.x - f.x) || f.face, 1, o.x, o.y - 50, { fighter: f });
  }
  sfx.huge(); sfx.clash(true); sfx.beam(0.6);
}
function update(dt) {
  simFrame++;
  if (readyT > 0) readyT = Math.max(0, readyT - dt);       // (the start countdown)
  const meter0 = new Map(fighters.map(v => [v, v.ult || 0])), ulted0 = new Set(fighters.filter(beingUlted));
  const dmg0 = new Map(fighters.map(v => [v, v.damage]));
  const held = [];
  for (const v of fighters) { const a = v.action; if (a && (a.type === 'thrown' || a.type === 'grabbed') && a.holder) held.push([v, v.damage, a.holder]); }
  updateSim(dt);
  updateHunterBall(dt);                                     // (HUNTER BALL minigame: the ki blast rally)
  for (const v of fighters) if ((ulted0.has(v) || beingUlted(v)) && meter0.has(v) && (v.ult || 0) > meter0.get(v)) v.ult = meter0.get(v);
  for (const v of fighters) if (v.look && v.look.grows && !v.minion) {   // HUNTER: transformed = bigger still (drawn, hit and reach)
    v.sizeMul = 1 + (v.transformed ? HUNTER_SIZE.tf : 0) + (v.hForm ? (v.hairGrow !== undefined && v.hForm === 3 ? lerp(HUNTER_FORMS[v.l3From ?? 2].size, HUNTER_FORMS[3].size, v.hairGrow) : HUNTER_FORMS[v.hForm].size) : 0);   // (+ his rage forms - Legendary 3 grows in during its cutscene)
    const sc = (v.look.scale || 1) * v.sizeMul; v.w = 26 * sc; v.h = 90 * sc;
  }
  for (const v of fighters) if (v.look && v.look.rage && !v.minion) hunterRage(v, dt, dmg0.get(v));   // HUNTER'S RAGE
  for (const v of fighters) if (v.ultNerfT > 0) {           // AFTER AN ULTIMATE: half meter gain (the clock runs once he's out of his transformation)
    const g = (v.ult || 0) - (meter0.get(v) ?? (v.ult || 0));
    if (g > 0) v.ult -= g * (1 - ULT_NERF.gain);
    if (!v.transformed && !ultRunning()) v.ultNerfT = Math.max(0, v.ultNerfT - dt);
  }
  for (const v of fighters) {                               // PER-CHARACTER METER: slower gain (Hunter) - and none at all once his one transformation this stock is spent
    const U = CHAR_ULT[v.char]; if (!U || v.minion || v.transformed) continue;
    const g = (v.ult || 0) - (meter0.get(v) ?? (v.ult || 0));
    if (U.oncePerStock && v.tfUsedStock) { v.ult = 0; continue; }
    if (g > 0) v.ult -= g * (1 - U.gain);
  }
  for (const [v, d0, h] of held) {
    if (v.damage > d0) v.damage = d0 + (v.damage - d0) * GRAB_DMG.all * (GRAB_DMG[h.char] || 1);
    // a CLONE that got grabbed: when the grab / throw is over (thrown, let go, broke free) it just vanishes -
    // unless Colbalias is TRANSFORMED (raging clones are tougher: they keep fighting)
    if (v.minion && !v.dead && !(v.owner && v.owner.transformed) && !(v.action && (v.action.type === 'thrown' || v.action.type === 'grabbed'))) killMinion(v);
  }
  if (partyMatch() && hitstop > 0) hitstop = Math.min(hitstop * PARTY.freezeK, PARTY.freezeMax);   // (more than a 1v1 - see PARTY)
}
function updateEffects(dt) {
  updateMzBlasts(dt);                                        // (Sevon's Megazord explosion)
  let alive = 0;
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.life -= dt;
    if (p.type === 'bit') {
      const oldY = p.y;
      p.vy += p.grav * dt; p.vx *= 0.995;
      p.x += p.vx * dt; p.y += p.vy * dt;
      // Blood drops that land stain the floor
      if (p.stain && p.vy > 0) {
        let surf = (oldY <= STAGE.y && p.y >= STAGE.y && p.x > STAGE.x && p.x < STAGE.x + STAGE.w) ? STAGE : null;
        if (!surf) for (const s of PLATFORMS) if (oldY <= s.y && p.y >= s.y && p.x > s.x && p.x < s.x + s.w) { surf = s; break; }
        if (surf) {
          stains.push({ x: p.x, y: surf.y, color: p.color, life: 5 + realRandom() * 3, w: p.size });
          if (stains.length > 400) stains.shift();
          p.life = 0;
        }
      }
    } else {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy += 300 * dt;
      if (p.type === 'ring') p.r += 220 * dt;
      if (p.type === 'smoke') { p.vy -= 360 * dt; p.vx *= 0.96; p.vy *= 0.94; p.r += 26 * dt; }   // (smoke: floats up and swells)
      if (p.type === 'impact') p.r += (pixelMode ? 300 : 170) * dt;
      if (p.type === 'hitline') { p.vy -= 300 * dt; p.vx *= 1.04; }   // speed lines fly dead straight (no gravity / drag)
      if (p.type === 'slash' || p.type === 'beamfx') { p.vx = 0; p.vy = 0; }      // slash streaks / ult beam stay put
    }
    if (p.life > 0) particles[alive++] = p;
  }
  particles.length = alive;
  // never more than MAX_PARTICLES sparks / dust on screen: the oldest go first (ult beams etc. are never dropped)
  if (particles.length > MAX_PARTICLES) {
    let drop = particles.length - MAX_PARTICLES, k = 0;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (drop > 0 && (p.type === 'bit' || p.type === 'dust' || p.type === 'streak')) { drop--; continue; }
      particles[k++] = p;
    }
    particles.length = k;
  }
  for (let i = stains.length - 1; i >= 0; i--) { stains[i].life -= dt; if (stains[i].life <= 0) stains.splice(i, 1); }
  for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].life -= dt; if (ghosts[i].life <= 0) ghosts.splice(i, 1); }
  if (typeof updateOmDecoys === 'function') updateOmDecoys(dt);   // (THE OLD MAN's Z vanish smoke doubles - see 37-evil-containment.js)
  for (let i = koFlashes.length - 1; i >= 0; i--) { koFlashes[i].t -= dt; if (koFlashes[i].t <= 0) koFlashes.splice(i, 1); }
  shake = Math.max(0, shake - dt * 30);

  if (clashText) { clashText.t -= dt; if (clashText.t <= 0) clashText = null; }
  if (critText) { critText.t -= dt; if (critText.t <= 0) critText = null; }
  for (let i = cracks.length - 1; i >= 0; i--) { cracks[i].life -= dt; if (cracks[i].life <= 0) cracks.splice(i, 1); }
  for (let i = painTexts.length - 1; i >= 0; i--) { painTexts[i].t -= dt; if (painTexts[i].t <= 0) painTexts.splice(i, 1); }
  if (ultBanner) { ultBanner.t -= dt; if (ultBanner.t <= 0) ultBanner = null; }
}
function updateSim(dt) {
  time += dt;

  if (!RB.resim) updateEffects(dt);                         // (sparks, stains, after-images, texts: not while ROLLBACK replays steps)


  // SAFETY NET: anyone still in an ult's pose ('ultSeq') when no ultimate of theirs is running gets let go (it once left
  // Colbalias frozen for the rest of a match, after another ult took over from his Guanyin)
  for (const f of fighters) if (f.action && f.action.type === 'ultSeq' && !(ult && ult.user === f)) {
    f.ultOrphT = (f.ultOrphT || 0) + dt; if (f.ultOrphT > 0.5) { f.action = null; f.ultOrphT = 0; }
  } else f.ultOrphT = 0;

  // While an ultimate is playing, it runs the show: everything else is paused
  if (ult) {
    const liveU = ult.live;
    ultHitCtx = true; updateUlt(dt); ultHitCtx = false;
    if (!liveU) {
      // (anyone else in the middle of a TRANSFORMATION / comeback / song-timed move keeps going through it - it stays on its music)
      for (const f of fighters.slice()) if (ult && f !== ult.user && f !== ult.target && f.respawnTimer <= 0 && f.action && typeof f.action.songT === 'number' && !(ult.extras || []).some(e => e.t === f)) updateFighter(f, emptyInput(), dt);
      for (const f of fighters) tickPose(f, dt);
      ringNet();
      updateCamera(dt);
      return;
    }
  }

  // Demo / debug toggles - all switched OFF in CLEAN MODE (real matches: nothing on the keyboard can
  // spawn cannons, swap characters, reset the fight etc. by accident)
  if ((sandbox || !gameOptions.cleanHud) && !netActive()) {   // (never online: they'd only happen on one side)
    if (sandbox && tapped('KeyF')) for (const f of fighters) if (!f.minion) f.ult = ULT_MAX;          // SANDBOX: fill every meter
    if (sandbox && tapped('Digit0')) for (const f of fighters) f.damage = 0;                           // SANDBOX: everyone back to 0%
    if (tapped('KeyT')) { cannon.on = !cannon.on; cannon.timer = 1.0; }
    if (tapped('KeyB')) { dummyMode = (dummyMode + 1) % DUMMY_MODES.length; for (const f of fighters) f.cpuLevel = null; }   // B = debug override for every CPU
    if (tapped('KeyH')) showHitboxes = !showHitboxes;
    if (tapped('Digit1')) startDemo('clash');
    if (tapped('Digit2')) startDemo('parry');
    if (tapped('Digit3')) startDemo('ult');
    if (tapped('Digit4')) startDemo('broly');
    if (tapped('KeyM')) timeScale = timeScale < 1 ? 1 : SLOWMO;
    if (tapped('KeyV')) cycleCharacter(fighters[0]);
    if (tapped('KeyN')) cycleCharacter(fighters[1]);
    if (tapped('KeyG')) gore = !gore;
    if (tapped('KeyP')) setArtStyle(ART_STYLES[(ART_STYLES.indexOf(artStyle) + 1) % ART_STYLES.length]);
    if (tapped('KeyR')) { for (const f of fighters) { resetFighter(f, false); f.ult = 0; } projectiles.length = 0; stains.length = 0; ult = null; }
  }
  if (tapped('KeyO')) soundOn = !soundOn;                 // sound on/off always works
  if (demo) {
    demo.t += dt;
    if (demo.t >= (demo.kind === 'broly' ? 2.6 : DEMO_LENGTH)) endDemo();
  }
  // C cycles the on-screen text: controls list -> just a small hint -> CLEAN MODE (nothing) -> controls list
  if (tapped('KeyC') && !netActive() && !sandbox) {
    if (gameOptions.cleanHud) { gameOptions.cleanHud = false; showControls = true; }
    else if (showControls) showControls = false;
    else setCleanMode(true);
    saveOptions();
  }

  updateCannons(dt);

  // LANCE'S ULTRA INSTINCT: the whole match stops to watch - everyone but him and the one he's beating on is frozen
  // (TRANSFORMATIONS - Lance's Super Saiyan / Super Saiyan 2 / Ultra Instinct, Hunter's Legendary / Legendary 3 - DON'T stop the
  //  match any more: they play out while everyone else keeps fighting. Ultra Instinct's victim is held by the scene itself.)
  const uiCut = fighters.find(f => f.action && ((f.action.type === 'leeUlt' && f.action.freeze && !f.action.comeback) || f.action.type === 'hGrindCut' || f.action.type === 'tsukuyomi' || (f.action.type === 'hDome' && f.action.freeze) || f.action.type === 'fxSac' || (f.action.type === 'mzUlt' && f.action.freeze) || f.action.type === 'hakai' || (f.action.type === 'reaperGod' && f.action.freeze) || (f.action.type === 'omKameCb' && f.action.freeze) || (f.action.type === 'fallSun' && f.action.freeze) || (f.action.type === 'amaterasu' && f.action.freeze) || (f.action.type === 'nightLion' && f.action.freeze)));   // (+ Sevon's Megazord, till the slash; + Colby's HAKAI)
  // (Sevon's NINTH FORM no longer stops the match: everyone keeps moving while he breathes in - run, or get ready to block)   // (+ Sevon's NINTH FORM wind-up: a cutscene too - but everyone's FREE again on the shout, to block / dodge the rush)
  const TF_TYPES = ['ss1Cut', 'ssj2Cut', 'hL3Cut', 'uiTransform'];
  const inTransform = f => !!(f.action && (TF_TYPES.includes(f.action.type) || f.action.type === 'sgCut' || (f.action.type === 'leeUlt' && f.action.comeback) || f.action.type === 'flameDragon' || (f.action.type === 'ultVictim' && fighters.some(g => g.action && g.action.type === 'uiTransform' && g.action.victim === f))));
  for (const f of fighters) f.uiFrozen = !!uiCut && f !== uiCut && f !== uiCut.action.victim && !inTransform(f) && !(f.mirror && f.owner === uiCut);   // (Colby's mirror plays his ultimate with him)   // (a transformation keeps going through someone else's ultimate)
  for (const f of fighters.slice()) {
    if (f.uiFrozen) continue;
    if (ult && ult.locked && ult.locked.has(f)) { tickPose(f, dt); continue; }   // (a LIVE ultimate is moving these two itself)
    const inp0 = readyT > 0 && !demo ? emptyInput() : demo && !f.minion ? demoInput(f) : inputFor(f);   // (frozen till the countdown's done)
    if (f.jarred) jarStep(f, dt);
    const inp = f.jarred ? jarInput(f, inp0) : inp0;                // (in the Old Man's jar: a shuffle and one hop)
    ultHitCtx = isUltSource(f);
    updateFighter(f, inp, dt);
    if (f.jarred) jarAfter(f);
    ultHitCtx = false;
    tickPose(f, dt);
    updateSmear(f, dt);                                    // white attack smears
  }
  if (!uiCut) updateMinions(dt);                           // Colbalias's clones: time out / fall apart (paused while UI plays)
  updateCage(dt);                                          // Aiden's steel cage keeps both of them inside

  // Fighters gently push each other apart
  for (let i = 0; i < fighters.length; i++) for (let j = i + 1; j < fighters.length; j++) {
    const a = fighters[i], b = fighters[j];
    if (a.respawnTimer > 0 || b.respawnTimer > 0) continue;
    if (allies(a, b)) continue;                              // Colbalias and his clones walk straight through each other
    // Dodging (Z vanish, roll, spot dodge) phases straight THROUGH the other fighter - no body block
    const phasing = f => f.action && ['air', 'roll', 'spot', 'flydash', 'grab', 'holding', 'grabbed', 'throw', 'thrown'].includes(f.action.type);
    if (phasing(a) || phasing(b) || brAboard(a) || brAboard(b)) continue;
    const dx = b.x - a.x;
    if (Math.abs(dx) < 24 && Math.abs(a.y - b.y) < 40) {
      const push = (24 - Math.abs(dx)) * 0.25 * (dx >= 0 ? 1 : -1);
      a.x -= push; b.x += push;
    }
  }

  // Melee hitboxes
  for (const f of fighters) {
    const a = f.action;
    ultHitCtx = isUltSource(f);                                    // (an ultimate's hits get through a transformation)
    if (!a || a.type !== 'attack' || a.phase !== 'active' || !a.move.hitboxes || f.respawnTimer > 0 || f.uiFrozen) continue;
    const boxes = a.hb || (a.powered && a.move.chargedHit ? a.move.chargedHit.hitboxes : a.move.hitboxes);   // power jab = its own big hitbox (a.hb: a move that aims its hitboxes as it goes - Lance Jr's Spin Attack)
    // THE GREATSWORD HITS WHERE IT'S DRAWN: anyone the blade itself touches is hit too (by the live hitbox nearest the
    // contact) - so the whole length and width of that huge sword counts, all the way through the swing
    const blade = bladeSeg(f), SM0 = f.sizeMul || 1;
    const live = blade ? boxes.filter(h => h.from === undefined || (a.t >= h.from && a.t <= h.to)) : null;
    const bladeBox = t => {                                        // which live hitbox the blade lands this target with
      if (!blade || !live.length) return null;
      const c = bladeTouch(blade, t); if (!c) return null;
      let best = null, bd = 1e9;
      for (const h of live) { const d = Math.hypot(f.x + h.x * f.face * SM0 - c.x, f.y + h.y * SM0 - c.y); if (d < bd) { bd = d; best = h; } }
      return best;
    };
    const rampsOn = !!stageDef.sanctum;                     // (the only stage with ramps)
    hitLoop:
    for (const h of boxes) {
      const SM = f.sizeMul || 1, hx = f.x + h.x * f.face * SM, hy = f.y + h.y * SM + (rampsOn ? rampTilt(f, hx) : 0);   // (Hunter's reach grows with him; on a RAMP it follows the slope)
      const HR = h.r * SM * (f.char === 'AIDEN' && !f.minion ? AIDEN_REACH : 1);       // (CAPTAIN HEEL: a bit bigger hitboxes)
      if (ultBalls.length && (h.from === undefined || (a.t >= h.from && a.t <= h.to))) ubMelee(f, a, h, hx, hy, HR, blade);   // THE ULT BALL
      for (const t of fighters) {
        // Multi-hit moves: each hitbox can have its own time window and "group" (each group hits once)
        if (h.from !== undefined && (a.t < h.from || a.t > h.to)) continue;
        const key = fighters.indexOf(t) + ':' + (h.group || 0);
        if (t === f || a.hit.has(key) || allies(f, t) || t.dead || t.poofT > 0) continue;   // (Colbalias and his clones never hit each other)
        if (!circleHitsFighter(hx, hy, HR, t) && bladeBox(t) !== h) continue;
        if (cloneShielded(f, t)) continue;                    // (Colbalias's clones can't break up his grabs / clashes)
        // Darkest Lariat loses to PHYSICAL attacks: someone in the middle of a J attack is passed over (their hit wins)
        if (a.move.losesToPhysical && h.group !== 5 && t.action && t.action.type === 'attack' && t.action.btn === 'atk' && t.action.phase !== 'end') continue;
        // CLASH: they swung the same button at (almost) the same moment
        const ta = t.action;
        if (ta && ta.type === 'attack' && ta.btn === a.btn && ta.phase !== 'end' && !a.noClash && !ta.noClash && !a.move.noClash && !ta.move.noClash && !a.move.armor && !ta.move.armor &&
            !f.minion && !t.minion &&                         // (clones never start clashes)
            Math.abs((ta.started ?? -9) - (a.started ?? 9)) <= CLASH_WINDOW) {
          startClash(f, t, a.key, ta.key);
          break hitLoop;
        }
        const d0 = t.damage;
        // DEMON METER full (Colbalias): his strong (chargeable) attacks hit 25% harder
        const demonBoost = f.look && f.look.demonMeter && (f.demon || 0) >= 100 && a.move.charge ? DEMON_METER.boost : 1;
        // GROUND CRITICAL (Colby's Cyclone Uppercut, Luigi style): started on the ground, they're on the ground
        // right next to him, and it's the very first instant -> one huge critical punch instead
        const GC = a.move.groundCrit;
        const crit = GC && a.groundStart && a.t <= GC.window && t.ground && Math.abs(t.x - f.x) <= GC.range && !t.shielding;
        const wieldPow = f.weaponPower && f.weaponPower !== 1 && moveUsesScythe(a.move) ? f.weaponPower : 1;   // rival's weapon (Colten + scythe hits harder)
        const ia0 = impactAt;                         // (to tell if this hit made a new impact frame)
        // SCYTHELESS CHARGED PUNCHES (Colby / Colten bare-handed): charging still adds damage, but NOT knockback -
        // a charged punch launches BARE_CHARGE_KB x what the uncharged one would (they were far too strong up close)
        let hh = crit ? { ...GC.hit } : h;
        if (f.noScythe && a.jjKB && !crit) { const kf = (a.mult > 1.001 ? BARE_CHARGE_KB : 1) * a.jjKB / a.mult; hh = { ...hh, base: hh.base * kf, growth: hh.growth * kf }; }   // (JAJANKEN: the overcharge keeps adding knockback)
        else if (f.noScythe && a.mult > 1.001 && !crit) hh = { ...hh, base: hh.base * BARE_CHARGE_KB / a.mult, growth: hh.growth * BARE_CHARGE_KB / a.mult };
        // RADIAL hits (Lance's Aura Burst): knocked straight away from his center - never pulled across him
        let hitDir = a.pushDir || f.face;
        if (a.move.radial) {
          const rdx = t.x - f.x, rdy = (t.y - t.h / 2) - (f.y - 56);
          hitDir = Math.sign(rdx) || f.face;
          let deg = Math.atan2(-rdy, Math.abs(rdx)) * 180 / Math.PI;
          if (deg > -25 && deg < 30) deg = 30;          // (level with him: a little pop, so they're sent off airborne)
          hh = { ...hh, angle: deg };
        }
        if (applyHit(t, hh, hitDir, a.mult * powerOf(f) * demonBoost * wieldPow, hx, hy, { fighter: f })) {   // (pushDir: Colby's blink string keeps driving them one way)
          a.hit.add(key);
          if (t.damage > d0 && moveUsesScythe(a.move) && !f.noScythe) sfx.cut(0.5);   // a blade biting in
          if (crit) {
            sfx.huge();
            for (const hb of boxes) a.hit.add(fighters.indexOf(t) + ':' + (hb.group || 0));   // that's the whole move for them
            painTexts.push({ x: t.x, y: t.y - 140, t: 0.9, max: 0.9, text: 'CRITICAL!', big: true });
            impactFrame = Math.max(impactFrame, 0.14); impactAt = { x: hx, y: hy, ang: Math.PI / 2, all: true, focus: true, invert: true };
            hitstop = Math.max(hitstop, 0.26); shake = Math.max(shake, 24); camPunch = 1; startSlowmo(0.4);
            burst(t.x, t.y - 60, ['#ffffff', '#ffd23f', '#ff8a3c'], 30, Math.PI / 2, 0.5, 800, { grav: -200 });
            ring(t.x, t.y - 60);
            if (sfx.shing) sfx.shing(); sfx.clash(true);                                    // DING
          }
          if (f.look && f.look.demonMeter && t.damage > d0) gainDemon(f);    // landing hits fills D-E-M-O-N
          if (f.strikeClone && f.owner && t.damage > d0) gainDemon(f.owner);  // (his J-string clones' hits count as his)
          if (demonBoost > 1) hellBurst(hx, hy, 20, 550);
          // Colby's TIME meter fills up as he lands hits
          // CAPTAIN HEEL: landing hit after hit WITHOUT getting hit himself pumps up the crowd - more HYPE the longer the streak
          if (f.look && f.look.hype && t.damage > d0 && !t.minion) { f.hypeStreak = (f.hypeStreak || 0) + 1; f.hype = Math.min(100, (f.hype || 0) + 2 + 1.5 * Math.min(f.hypeStreak, 8)); if (f.hypeStreak >= 4 && f.hypeStreak % 4 === 0) painTexts.push({ x: f.x, y: f.y - 150, t: 0.6, max: 0.6, text: f.hypeStreak + ' IN A ROW!', big: false }); }
          if (f.look && f.look.timeStop && t.damage > d0 && !(t.action && t.action.type === 'timeStop')) f.timeMeter = Math.min(100, (f.timeMeter || 0) + TIME_STOP.gain);   // (not off someone frozen in time)
          // a clean hit (not blocked/dodged): some moves drop the game into slow motion when they land
          const clean = t.action && t.action.type === 'hitstun' && t.action.t === 0;
          if (f.scyClone && clean && !t.action.crit) scyCloneSetUp(f, t);   // COLBY'S SCYTHE CLONE: knocked back in front of him
          if (a.move.slowmoHit && clean) startSlowmo(a.move.slowmoHit);
          if (a.move.hitstunBonus && clean && !t.action.crit) t.action.dur += a.move.hitstunBonus;   // stays stunned longer = combo time
          // LOCKED IN (Colby's 7-hit string): they're held right in front of him, stunned until the next hit
          if (a.move.chainLock && clean && !t.action.crit && !a.powered) {
            t.action.dur = Math.max(t.action.dur, 0.5); t.action.locked = true;
            t.vx = 0; if (t.ground) t.vy = 0; else t.vy = Math.min(t.vy, 0) * 0.2;
            if (a.pushDir) t.x += a.pushDir * 22;                 // (blink string: nudged on the original way, wherever he hit from)
            else t.x = f.x + f.face * 50;
          }
          // ELECTRIC: blue-white lightning cracks off every hit
          if (a.move.electric) {
            for (let k = 0; k < 6; k++) bolt(hx, hy, Math.random() * Math.PI * 2, 60 + Math.random() * 60, 0.14, k % 2 ? '#ffffff' : '#7fd8ff');
            for (let k = 0; k < 3; k++) bolt(t.x, t.y - 50, Math.random() * Math.PI * 2, 35 + Math.random() * 30, 0.12, '#bfeaff');   // crackling over their body
            burst(hx, hy, ['#7fd8ff', '#ffffff', '#3aa0ff'], 14, 0, Math.PI, 560, { grav: 0 });
            // the FINISHER (7th hit): a bolt of lightning strikes them from the sky
            if (a.move.chain === CHAIN_LEN) lightningStrike(t);
          }
          // FOUR-ARM CLAMP (Aiden): the lower arms grab hold and yank them in close, stunned a bit
          // longer - sets up the next hit of his combo
          const pin = h.pullIn ?? a.move.pullIn;
          if (pin && clean && !t.action.crit) {
            t.x = f.x + f.face * pin; t.vx *= 0.15;
            if (t.ground) t.vy = Math.max(t.vy, -250);
            t.action.dur += h.holdStun ?? a.move.holdStun ?? 0;
            burst(hx, hy, ['#ffffff', '#ffd23f'], 6, 0, Math.PI, 260, { grav: 0 });
          }
          // BLEED: a clean scythe hit (Colby, scythe in hand) opens a wound - one more stack of bleed
          if (f.look && f.look.bleed && !f.noScythe && a.move.strike && a.move.strike.sc && t.damage > d0 && !t.shielding) addBleed(t);
          else if (coltenBlade(f, a) && t.damage > d0 && !t.shielding) addBleed(t, C_BLEED_MAX);   // COLTEN's chainsword: bleed, stacking to 20
          // FIRE: hits burst into flames (Aiden)
          if (f.look && f.look.fireHits && t.damage > d0) {
            burst(hx, hy, FIRE, 8 + Math.round(h.dmg), Math.PI / 2, 1.4, 380, { grav: -300 });
          }
          // SEVON: in Total Concentration every hit ERUPTS in flame; out of it, his basic (J) hits heal him a little
          if (f.tc && t.damage > d0) {
            burst(hx, hy, SEVON_FIRE, 14 + Math.round(h.dmg * 1.5), -Math.PI / 2, 1.6, 520, { grav: -380 });
            slashLine(hx, hy, Math.random() * Math.PI, 90, 0.1);
          } else if (f.look && f.look.totalConc && !f.minion && a.btn === 'atk' && clean && t.damage > d0 && f.damage > 0) {
            f.damage = Math.max(0, f.damage - TC.heal);
            if (Math.random() < 0.5) painTexts.push({ x: f.x, y: f.y - 140, t: 0.4, max: 0.4, text: '-' + TC.heal + '%', big: false });
          }
          // REVENGE: his powered-up hit lands - the stored power is used up in a huge burst of fire
          if (f.revenge > 0 && t.damage > d0 && !a.move.noRevenge) consumeRevenge(f, hx, hy);
          // HEAVY HITTER (Aiden): EVERY hit lands like a truck - a longer freeze, the screen rocks, a shockwave on the
          // bigger ones, and CINDERS: embers burst off the impact and the spot keeps SMOULDERING on them for a moment
          if (f.look && f.look.heavyHits && t.damage > d0) {
            const D = h.dmg;
            cinders(hx, hy, 8 + Math.round(D * 1.8));
            t.cinderT = Math.max(t.cinderT || 0, 0.45 + D * 0.06);             // (smouldering - see the embers rising off them)
            if (clean) {
              hitstop = Math.max(hitstop, Math.min(0.26, 0.05 + D * 0.009));
              shake = Math.max(shake, Math.min(26, 5 + D * 1.1));
              particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: 0.1, max: 0.1, r: 14 + D * 1.8, type: 'impact' });
              if (D >= 5) ring(hx, hy);                                         // shockwave
              if (D >= 8) { dust(t.x, t.y, 10, 1.8); sfx.hit(Math.min(1, 0.4 + D * 0.04)); }   // (a second, deeper thud)
            }
          }
          if (a.move.onHit) a.move.onHit(f, t, a, h, clean);
          if (a.move.impactOnHit && clean) {                   // impact frame when it connects
            impactFrame = Math.max(impactFrame, 0.09);
            impactAt = { x: hx, y: hy, ang: Math.PI / 2, all: false, focus: true, invert: true };
            hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 14);
            dust(t.x, t.y, 12, 2);
          }
          // AIDEN'S CHARGED HITS: a well-charged hit that lands clean gets a FIRE impact frame
          const cf = a.cfrac ?? (a.mult - 1) / CHARGE_BONUS;
          if (f.look && f.look.fireHits && clean && a.move.charge && cf >= 0.5) {
            impactFrame = Math.max(impactFrame, 0.06 + 0.06 * Math.min(1, cf));
            impactAt = { x: hx, y: hy, ang: Math.PI / 2, all: false, focus: true, fire: true };
            burst(hx, hy, FIRE, 20, Math.PI / 2, Math.PI, 600, { grav: -250 });
          }
          // every impact frame Aiden causes is a FIRE one
          if (f.look && f.look.fireHits && impactAt && impactAt !== ia0) impactAt.fire = true;
        }
        if (f.action !== a) break hitLoop;          // got perfect-blocked: this attack is over
      }
    }
  }

  ultHitCtx = false;                                         // (the melee hitboxes are done)
  const cutNow = uiCut && uiCut.action ? uiCut.action.type : null;   // (the cutscene can END partway through this frame - KO'd, landed...)
  if (!cutNow) updateProjectiles(dt);                      // (frozen while Lance's Ultra Instinct plays)
  else if (cutNow === 'flameDragon') updateProjectiles(dt, 'dragon');   // (Sevon's cutscene: only his dragon moves)
  if (!cutNow) updateFkFire(dt);                            // (Flame King's fire)
  if (!cutNow) updateColtenShips(dt);
  if (!cutNow) updateMadMeteors(dt);                       // (Colbalias's comeback: the meteors)
  if (!cutNow) updateUltBall(dt);                          // (ULT BALL mode)                       // (Colten's gunship)
  ultHitCtx = false;
  updateScythes(dt);
  if (stageDef.chamber && !cutNow) chamberWrapShots();     // (TIME CHAMBER: shots come out of the other side)
  updatePortals(dt);                                       // Hailie's portals
  weaponWatchdog(dt);
  if (!RB.resim) updateAuraWaves(dt);
  updateRopes(dt);
  // THE PIT / the walk-off stage: the floor covers the whole place, so NOBODY ends a frame below it - not even someone a
  // move is carrying or dragging (a grab "down the wall", a throw that dips under the floor...): they're lifted onto it
  if (stageDef.pit || wideFloor()) for (const g of fighters) {
    if (inFloor(g) || g.respawnTimer > 0 || g.y <= STAGE.y || g.x + g.w / 2 <= STAGE.x || g.x - g.w / 2 >= STAGE.x + STAGE.w) continue;
    g.y = STAGE.y; if (g.vy > 0) g.vy = 0;
  }
  ringNet(); updateCamera(dt);
}

// =====================================================================
//  DRAWING (world is drawn on the low-res canvas, in normal 1280x720 units)
// =====================================================================
let time = 0;
const snap = v => pixelMode ? Math.round(v / PIX) * PIX : v;
const PX = () => pixelMode ? PIX : 2;              // size of one "dot" for small effects

// Fixed random shapes so the background doesn't flicker
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const ruinsFar  = Array.from({ length: 70 }, (_, i) => ({ x: i * 20, h: 20 + rnd() * 50, spire: rnd() < 0.15 }));
const ruinsNear = Array.from({ length: 40 }, (_, i) => ({ x: i * 34, h: 10 + rnd() * 40, spire: rnd() < 0.2 }));
const smoke = Array.from({ length: 9 }, () => ({ x: rnd() * W, y: 40 + rnd() * 260, w: 200 + rnd() * 350, s: 6 + rnd() * 14 }));
const ash = Array.from({ length: 60 }, () => ({ x: rnd() * W, y: rnd() * H, s: 15 + rnd() * 30, d: rnd() * 6 }));

// =====================================================================
//  SKETCHBOOK STYLE helpers
// =====================================================================
const PAPER = '#f3efe4';
let sketchStroke = 0;                                   // counts strokes each frame so each one wobbles consistently
const boilFrame = () => Math.floor(time * 8);           // lines re-wobble 8 times a second, like a flipbook
const hash = s => { const v = Math.sin(s) * 43758.5453; return v - Math.floor(v); };
// Nudge a point a little, the same way every time within one boil frame (hand-drawn wobble)
function J(p, amt = 1.6) {
  if (!sketch) return p;
  const s = (sketchStroke++) * 12.9898 + boilFrame() * 78.233;
  return { x: p.x + (hash(s) - 0.5) * 2 * amt, y: p.y + (hash(s * 1.7 + 3.1) - 0.5) * 2 * amt };
}
// A pen stroke through some points: a main line plus a thin, slightly offset second pass
function inkLine(pts) {
  const lw = ctx.lineWidth;
  const P = pts.map(p => J(p));
  ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y);
  for (let i = 1; i < P.length; i++) ctx.lineTo(P[i].x, P[i].y);
  ctx.stroke();
  ctx.save();
  ctx.lineWidth = Math.max(1, lw * 0.22);
  ctx.globalAlpha *= 0.6;
  const Q = pts.map(p => J({ x: p.x + lw * 0.3, y: p.y - lw * 0.2 }, 2.2));
  ctx.beginPath(); ctx.moveTo(Q[0].x, Q[0].y);
  for (let i = 1; i < Q.length; i++) ctx.lineTo(Q[i].x, Q[i].y);
  ctx.stroke();
  ctx.restore();
}
// Each player gets their own pen: P1 black ink, P2/CPU blue ballpoint
function inkOf(p) { return fighters.indexOf(p) === 0 ? '#1b1b1b' : '#1f3a93'; }
// Light colors are invisible on paper, so they become pencil-dark in sketch mode
function sketchColor(c) {
  if (!c || c[0] !== '#' || c.length < 7) return c;
  const n = parseInt(c.slice(1, 7), 16);
  const lum = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
  return lum > 0.55 ? '#2a2a2a' : c;
}

function drawPaper() {
  ctx.fillStyle = PAPER;
  ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);
  // A few faint smudges so the paper isn't perfectly clean
  ctx.fillStyle = 'rgba(120,110,90,0.025)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.ellipse(hash(i * 3.3) * W, 120 + hash(i * 7.1) * 520, 40 + hash(i) * 50, 12 + hash(i * 2) * 14, hash(i * 5) * 3, 0, Math.PI * 2); ctx.fill();
  }
  // Ruled lines + red margin
  ctx.strokeStyle = 'rgba(100,145,200,0.35)';
  ctx.lineWidth = 1.5;
  for (let y = 112; y < H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(205,80,80,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(78, 60); ctx.lineTo(78, H); ctx.stroke();
  // Spiral binding along the top
  for (let x = 30; x < W; x += 42) {
    ctx.fillStyle = '#d8d1bf';
    ctx.beginPath(); ctx.ellipse(x, 40, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#262626'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 3, 42); ctx.bezierCurveTo(x - 8, 10, x + 10, -6, x + 6, 22); ctx.stroke();
  }
  // Pencil-sketched hills on the horizon, with a little hatching
  ctx.strokeStyle = 'rgba(70,70,70,0.32)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 90; x <= W; x += 20) {
    const y = 430 - 60 * (0.5 + 0.3 * Math.sin(x * 0.006 + 1) + 0.2 * Math.sin(x * 0.017 + 3));
    const j = J({ x, y }, 1.2);
    x === 90 ? ctx.moveTo(j.x, j.y) : ctx.lineTo(j.x, j.y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70,70,70,0.16)';
  for (let x = 100; x < W; x += 16) {
    const y = 432 - 60 * (0.5 + 0.3 * Math.sin(x * 0.006 + 1) + 0.2 * Math.sin(x * 0.017 + 3));
    ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x - 10, y + 22); ctx.stroke();
  }
}

function drawStageSketch() {
  if (stageDef.pit) { drawPitStage(true); return; }
  const s = STAGE;
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.w, s.y);
    ctx.lineTo(s.x + s.w - 24, s.y + s.h); ctx.lineTo(s.x + 24, s.y + s.h); ctx.closePath();
  };
  // Pencil hatching inside the stage
  ctx.save();
  outline(); ctx.clip();
  ctx.strokeStyle = 'rgba(60,60,60,0.28)'; ctx.lineWidth = 1.4;
  for (let x = s.x - s.h; x < s.x + s.w; x += 13) { ctx.beginPath(); ctx.moveTo(x, s.y + s.h); ctx.lineTo(x + s.h, s.y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(60,60,60,0.14)';
  for (let x = s.x; x < s.x + s.w + s.h; x += 19) { ctx.beginPath(); ctx.moveTo(x, s.y + s.h); ctx.lineTo(x - s.h, s.y); ctx.stroke(); }
  ctx.restore();
  // Inked outline (wobbly), thicker on top where you stand
  ctx.strokeStyle = '#1e1e1e'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  inkLine([{ x: s.x + s.w, y: s.y }, { x: s.x + s.w - 24, y: s.y + s.h }, { x: s.x + 24, y: s.y + s.h }, { x: s.x, y: s.y }]);
  ctx.lineWidth = 5;
  inkLine([{ x: s.x - 4, y: s.y }, { x: s.x + s.w * 0.5, y: s.y + 1 }, { x: s.x + s.w + 4, y: s.y }]);
  // Floating platforms: two pen lines with a few hatch marks underneath
  for (const p of PLATFORMS) {
    ctx.lineWidth = 4;
    inkLine([{ x: p.x, y: p.y }, { x: p.x + p.w, y: p.y }]);
    ctx.lineWidth = 2;
    inkLine([{ x: p.x + 6, y: p.y + 9 }, { x: p.x + p.w - 6, y: p.y + 9 }]);
    ctx.strokeStyle = 'rgba(40,40,40,0.4)'; ctx.lineWidth = 1.3;
    for (let x = p.x + 10; x < p.x + p.w - 6; x += 9) { ctx.beginPath(); ctx.moveTo(x, p.y + 2); ctx.lineTo(x - 6, p.y + 9); ctx.stroke(); }
    ctx.strokeStyle = '#1e1e1e';
  }
  // Red-ink blood splats left on the floor
  ctx.fillStyle = '#b3261e';
  for (const st of stains) {
    ctx.globalAlpha = Math.min(1, st.life);
    ctx.beginPath(); ctx.arc(st.x, st.y - 1, 1.5 + st.w, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- TIME CHAMBER: the night sky and the aurora, the white void, and the palace with its hourglasses (parallax) ----
function drawChamberPalace(cx, by) {                                 // (the palace on its tiled platform, base at by)
  const P = (pts, fill, stroke) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(cx + x, by + y) : ctx.moveTo(cx + x, by + y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); } };
  const gold = '#e3b23c', goldD = '#b07d1a', wall = '#eef2f8', wallD = '#c8d2e0';
  P([[-380, 0], [380, 0], [360, 14], [-360, 14]], '#dfe8f2', '#b8c6d8');                     // the tiled platform
  ctx.strokeStyle = 'rgba(150,170,195,0.5)'; ctx.lineWidth = 1;
  for (let x = -360; x <= 360; x += 40) { ctx.beginPath(); ctx.moveTo(cx + x, by); ctx.lineTo(cx + x * 0.95, by + 14); ctx.stroke(); }
  for (const sd of [-1, 1]) {                                                              // the WINGS, pink roofs
    P([[sd * 70, 0], [sd * 190, 0], [sd * 190, -44], [sd * 70, -44]].map(([x, y]) => [x, y]), wall, wallD);
    ctx.fillStyle = '#f2a9c9'; ctx.beginPath(); ctx.ellipse(cx + sd * 130, by - 44, 64, 14, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#c97aa0'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#9fb4cc'; for (let k = 0; k < 3; k++) ctx.fillRect(cx + sd * (95 + k * 30) - 8, by - 32, 16, 12);
  }
  P([[-70, 0], [70, 0], [70, -86], [-70, -86]], wall, wallD);                              // the central hall
  ctx.fillStyle = 'rgba(160,225,240,0.55)'; ctx.fillRect(cx - 54, by - 78, 108, 78);          // ...its glass front
  ctx.fillStyle = '#c8d2e0'; for (const x of [-54, -27, 0, 27, 54]) ctx.fillRect(cx + x - 3, by - 80, 6, 80);   // (columns)
  ctx.fillStyle = '#a0522d'; ctx.fillRect(cx - 11, by - 30, 22, 30);                         // the door
  ctx.fillStyle = gold; ctx.beginPath(); ctx.ellipse(cx, by - 86, 78, 64, 0, Math.PI, 0); ctx.fill();   // the GOLDEN DOME
  ctx.strokeStyle = goldD; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,180,0.55)'; ctx.beginPath(); ctx.ellipse(cx - 26, by - 118, 18, 26, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(cx - 5, by - 150); ctx.lineTo(cx, by - 168); ctx.lineTo(cx + 5, by - 150); ctx.fill();   // (finial)
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, by - 104, 13, 0, Math.PI * 2); ctx.fill();   // the CLOCK
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.stroke();
  const ang = time * 0.5; ctx.beginPath(); ctx.moveTo(cx, by - 104); ctx.lineTo(cx + Math.sin(ang) * 9, by - 104 - Math.cos(ang) * 9); ctx.moveTo(cx, by - 104); ctx.lineTo(cx + 6, by - 104); ctx.stroke();
  for (const sd of [-1, 1]) {                                                              // the HOURGLASSES of green sand
    const hx = cx + sd * 255, hb = by;
    ctx.fillStyle = goldD; ctx.fillRect(hx - 26, hb - 12, 52, 12);
    ctx.fillStyle = 'rgba(220,240,255,0.55)'; ctx.strokeStyle = 'rgba(170,200,230,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx - 22, hb - 12); ctx.quadraticCurveTo(hx - 22, hb - 50, hx - 3, hb - 64); ctx.quadraticCurveTo(hx - 22, hb - 80, hx - 22, hb - 116);
    ctx.lineTo(hx + 22, hb - 116); ctx.quadraticCurveTo(hx + 22, hb - 80, hx + 3, hb - 64); ctx.quadraticCurveTo(hx + 22, hb - 50, hx + 22, hb - 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5fd36a'; ctx.beginPath(); ctx.moveTo(hx - 20, hb - 13); ctx.quadraticCurveTo(hx - 20, hb - 40, hx - 10, hb - 46); ctx.lineTo(hx + 10, hb - 46); ctx.quadraticCurveTo(hx + 20, hb - 40, hx + 20, hb - 13); ctx.closePath(); ctx.fill();   // (the sand that's run through)
    ctx.beginPath(); ctx.moveTo(hx - 12, hb - 104); ctx.lineTo(hx + 12, hb - 104); ctx.lineTo(hx + 2, hb - 70); ctx.lineTo(hx - 2, hb - 70); ctx.closePath(); ctx.fill();   // (...what's left)
    ctx.fillStyle = 'rgba(95,211,106,0.8)'; ctx.fillRect(hx - 1, hb - 66, 2, 20);           // (trickling through)
    ctx.fillStyle = gold; ctx.fillRect(hx - 26, hb - 124, 52, 10); ctx.beginPath(); ctx.ellipse(hx, hb - 124, 24, 22, 0, Math.PI, 0); ctx.fill();   // its gold cap
    ctx.beginPath(); ctx.arc(hx, hb - 150, 4, 0, Math.PI * 2); ctx.fill();
    const lx = cx + sd * 330;                                                              // a lamp post, a purple orb
    ctx.fillStyle = goldD; ctx.fillRect(lx - 2, by - 70, 4, 70);
    ctx.fillStyle = '#7a4fd0'; ctx.beginPath(); ctx.arc(lx, by - 76, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,170,255,0.7)'; ctx.beginPath(); ctx.arc(lx - 3, by - 79, 3, 0, Math.PI * 2); ctx.fill();
  }
}
function drawChamberBackground() {
  const hz = 430;                                                    // (the horizon: a white void - just the faintest blue up high)
  const g = ctx.createLinearGradient(0, -OY, 0, hz + 40);
  g.addColorStop(0, '#eef3fb'); g.addColorStop(0.7, '#f8fafe'); g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX, hz + 30, SW, SH);
}   // (the palace itself stands on the floor, far back - drawn with the stage, see drawChamberStage)
// the TIME CHAMBER's floor: dead flat and white, faint tiles, all the way across - past both KO lines
function drawChamberStage() {
  const b3 = (typeof BG3 !== 'undefined' && BG3.drew);                      // (the 3D background has its own palace)
  if (!b3) { const mid = STAGE_HOME.x + STAGE_HOME.w / 2, cx = mid + (cam.x - mid) * 0.55, K = 1.55;   // THE PALACE, far back (it slides a little slower than the floor)
    ctx.save(); ctx.translate(cx, STAGE.y - 6); ctx.scale(K, K); drawChamberPalace(0, 0); ctx.restore(); }
  const s = STAGE, vb = viewBounds(), x0 = Math.max(s.x, Math.floor(vb.l / 64) * 64 - 64), x1 = Math.min(s.x + s.w, vb.r + 64), bot = Math.max(s.y + s.h, vb.b + 20);
  const g = ctx.createLinearGradient(0, s.y, 0, s.y + 260);
  g.addColorStop(0, '#f7f9fd'); g.addColorStop(1, '#dde6f4');
  ctx.fillStyle = g; ctx.fillRect(x0, s.y, x1 - x0, bot - s.y);
  ctx.strokeStyle = 'rgba(170,190,215,0.45)'; ctx.lineWidth = 1;
  for (let x = Math.floor(x0 / 64) * 64; x < x1; x += 64) { ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x, s.y + 40); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x0, s.y + 40); ctx.lineTo(x1, s.y + 40); ctx.stroke();
  if (!b3) { const mid = STAGE_HOME.x + STAGE_HOME.w / 2, cx = mid + (cam.x - mid) * 0.55, K = 1.55;   // (its reflection in the glossy floor)
    ctx.save(); ctx.globalAlpha = 0.12; ctx.translate(cx, s.y + 20 * K); ctx.scale(K, -K); drawChamberPalace(0, 0); ctx.restore(); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, s.y - 1, x1 - x0, 3);                       // (the bright top edge)
  ctx.fillStyle = 'rgba(120,150,190,0.12)'; ctx.fillRect(x0, s.y + 2, x1 - x0, 6);
  // THE LINKED EDGES: a soft shimmering curtain of light at each one (out through one, in through the other), and past
  // them the void just fades out to white
  const top = Math.min(vb.t - 20, s.y - 900);
  for (const [ex, d] of [[CHAMBER.l, -1], [CHAMBER.r, 1]]) {
    ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.fillRect(d < 0 ? Math.min(x0, ex - 4000) : ex, top, 4000, bot - top);
    const wv = 34 + Math.sin(time * 2.2 + d) * 6, cg = ctx.createLinearGradient(ex - wv, 0, ex + wv, 0);
    cg.addColorStop(0, 'rgba(150,205,255,0)'); cg.addColorStop(0.5, 'rgba(150,205,255,0.38)'); cg.addColorStop(1, 'rgba(150,205,255,0)');
    ctx.fillStyle = cg; ctx.fillRect(ex - wv, top, wv * 2, s.y - top + 40);
    ctx.strokeStyle = 'rgba(255,214,110,0.75)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let y = s.y; y > top; y -= 18) ctx.lineTo(ex + Math.sin(y * 0.03 + time * 4) * 4, y);
    ctx.stroke();
  }
}
// ---- CHECKER HILLS: a sunny sky, puffy clouds, a sparkling lake and rolling green hills (parallax with the camera) ----
function drawHillsBackground() {
  const g = ctx.createLinearGradient(0, -OY, 0, 470);
  g.addColorStop(0, '#2f8fe8'); g.addColorStop(0.65, '#7cc8ff'); g.addColorStop(1, '#c9ecff');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  const px = k => -((cam.x - W / 2) * k);                      // (parallax: far things move less)
  // clouds
  for (let i = 0; i < 7; i++) {
    const w = 260 + (i * 97) % 180, x = ((i * 331 + time * (8 + i * 2)) % (SW + 600)) - OX - 300 + px(0.05), y = -OY + 40 + (i * 53) % 170;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const [dx, dy, r] of [[0, 0, 0.18], [0.18, -0.08, 0.22], [0.4, 0, 0.2], [0.58, 0.02, 0.14]]) { ctx.beginPath(); ctx.arc(x + dx * w, y + dy * w, r * w, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(x - 0.1 * w, y, 0.8 * w, 0.12 * w);
  }
  // the lake on the horizon, glinting
  ctx.fillStyle = '#3aa0e8'; ctx.fillRect(-OX, 330, SW, 120);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 26; i++) { const x = ((i * 173 + Math.floor(time * 2) * 37) % SW) - OX, y = 345 + (i * 29) % 90; ctx.fillRect(x + px(0.15) % 60, y, 18 + (i % 3) * 10, 2); }
  // two rows of rolling hills (far ones paler), checkered with darker squares
  for (const [k, base, amp, col, dark, step] of [[0.25, 380, 70, '#5bc25a', '#4aa84a', 230], [0.45, 430, 55, '#3ea83e', '#2f8f32', 300]]) {
    const off = px(k);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-OX, 600);
    for (let x = -OX - 20; x <= -OX + SW + 40; x += 20) ctx.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin((x - off) / step * Math.PI)));
    ctx.lineTo(-OX + SW + 40, 600); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = dark;
    for (let x = Math.floor((-OX - off) / 40) * 40 + off; x < -OX + SW; x += 40) for (let y = base - amp; y < 600; y += 40)
      if ((Math.round((x - off) / 40) + Math.round(y / 40)) % 2 === 0) ctx.fillRect(x, y, 40, 40);
    ctx.restore();
  }
}
// the ground: bright grass on top of checkered earth, all the way across - past both KO lines
function drawHillsStage() {
  const s = STAGE, vb = viewBounds(), x0 = Math.max(s.x, Math.floor(vb.l / 48) * 48 - 48), x1 = Math.min(s.x + s.w, vb.r + 48), bot = Math.max(s.y + s.h, vb.b + 20);
  for (let x = x0; x < x1; x += 48) for (let y = s.y + 16, r = 0; y < bot; y += 48, r++)   // checkered earth
    { ctx.fillStyle = ((Math.round(x / 48) + r) % 2) ? '#c17a2e' : '#8f5420'; ctx.fillRect(x, y, 48, 48); }
  ctx.fillStyle = 'rgba(60,30,8,0.25)'; ctx.fillRect(x0, s.y + 16, x1 - x0, 10);           // (the grass's shadow on the earth)
  ctx.fillStyle = '#3cc23f'; ctx.fillRect(x0, s.y - 2, x1 - x0, 18);                    // the grass...
  ctx.fillStyle = '#2a9a2e';                                                             // ...its scalloped bottom edge
  for (let x = x0; x < x1; x += 16) { ctx.beginPath(); ctx.arc(x + 8, s.y + 16, 8, 0, Math.PI); ctx.fill(); }
  ctx.fillStyle = '#7fe86a'; ctx.fillRect(x0, s.y - 2, x1 - x0, 3);                     // sunlit top
  ctx.fillStyle = '#2a9a2e';                                                             // tufts
  for (let x = x0; x < x1; x += 37) { const h = 5 + (Math.abs(Math.round(x)) % 5); ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x + 3, s.y - h); ctx.lineTo(x + 6, s.y); ctx.fill(); }
}
// ---- SKYSCRAPER: dusk over a city, far below - the skyline sinks away as the camera climbs the tower ----
const towerSky = { stars: Array.from({ length: 70 }, () => ({ x: rnd(), y: rnd(), r: rnd() })),
                   far: Array.from({ length: 34 }, (_, i) => ({ x: i * 62 - 120 + rnd() * 30, w: 40 + rnd() * 50, h: 60 + rnd() * 170, seed: rnd() * 1000 })),
                   near: Array.from({ length: 20 }, (_, i) => ({ x: i * 104 - 160 + rnd() * 40, w: 70 + rnd() * 70, h: 90 + rnd() * 260, seed: rnd() * 1000, spire: rnd() < 0.25 })),
                   clouds: Array.from({ length: 6 }, (_, i) => ({ x: rnd() * 2000, y: rnd(), w: 300 + rnd() * 300, s: 6 + rnd() * 10 })) };
function drawTowerBackground() {
  const up = clamp((390 - cam.y) / 1100, -0.3, 1.2);              // (how high up the tower the camera is)
  const g = ctx.createLinearGradient(0, -OY, 0, H + OY);
  g.addColorStop(0, '#0b1030'); g.addColorStop(0.45, '#2a2a5e'); g.addColorStop(0.75, '#a2506a'); g.addColorStop(1, '#f39a5a');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  for (const st of towerSky.stars) {                               // the first stars
    ctx.globalAlpha = 0.25 + 0.5 * st.r * (0.6 + 0.4 * Math.sin(time * 2 + st.x * 40));
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-OX + st.x * SW, -OY + st.y * SH * 0.45, 2, 2);
  }
  ctx.globalAlpha = 1;
  const px = k => -((cam.x - W / 2) * k);
  for (const c of towerSky.clouds) {                               // long thin dusk clouds, drifting
    const x = ((c.x + time * c.s + px(0.04)) % (SW + c.w)) - OX - c.w, y = -OY + 60 + c.y * 220 + up * 120;
    ctx.fillStyle = 'rgba(255,170,150,0.16)'; ctx.fillRect(x, y, c.w, 10); ctx.fillRect(x + 40, y + 10, c.w * 0.6, 6);
  }
  // the city, far below: two layers of skyline that SINK as you climb (the higher you are, the further down they are)
  for (const [L, k, base, col, win] of [[towerSky.far, 0.08, 560, '#3a2a48', 'rgba(255,214,140,0.5)'], [towerSky.near, 0.16, 640, '#1f1830', 'rgba(255,224,150,0.75)']]) {
    const by = base + up * (k > 0.1 ? 420 : 260), off = px(k);
    for (const b of L) {
      const x = b.x + off, top = by - b.h;
      ctx.fillStyle = col; ctx.fillRect(x, top, b.w, SH + OY);
      if (b.spire) ctx.fillRect(x + b.w / 2 - 3, top - 50, 6, 50);
      ctx.fillStyle = win;
      for (let wy = top + 10, r = 0; wy < by + 200 && wy < H + OY; wy += 16, r++) for (let wx = x + 6, c = 0; wx < x + b.w - 8; wx += 12, c++)
        if ((Math.sin(b.seed + r * 7.1 + c * 3.3) + 1) * 0.5 > 0.55) ctx.fillRect(wx, wy, 5, 7);
    }
  }
  ctx.fillStyle = 'rgba(243,154,90,0.18)'; ctx.fillRect(-OX, 520 + up * 300, SW, 60);   // (the haze over the city)
}
// ---- WRESTLING RING: a dark arena - the crowd in the stands, camera flashes, spotlights down on the ring ----
const ringCrowd = Array.from({ length: 140 }, (_, i) => ({ x: (i * 37.3) % 1.0, row: i % 5, s: rnd(), c: rnd() }));
function drawRingBackground() {
  const g = ctx.createLinearGradient(0, -OY, 0, H + OY);
  g.addColorStop(0, '#07070d'); g.addColorStop(0.55, '#141426'); g.addColorStop(1, '#1d1a2e');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  const px = -(cam.x - W / 2) * 0.12;
  for (const c of ringCrowd) {                                    // the stands: rows of heads and shoulders
    const x = -OX + ((c.x * (SW + 200) + px) % (SW + 200)) - 100, y = 300 + c.row * 34 + Math.sin(time * 3 + c.s * 20) * (c.c < 0.3 ? 3 : 1);
    ctx.fillStyle = c.row % 2 ? '#24223a' : '#1c1a30';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 12, y + 6, 24, 30);
    if (c.c > 0.985 - 0.02 * Math.sin(time * 7 + c.s * 50)) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x + 4, y - 2, 3, 0, Math.PI * 2); ctx.fill(); }   // camera flashes
  }
  for (const [x0, col] of [[W * 0.2, 'rgba(255,240,200,0.07)'], [W * 0.5, 'rgba(255,255,255,0.06)'], [W * 0.8, 'rgba(255,240,200,0.07)']]) {   // spotlights
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0 - 20, -OY); ctx.lineTo(x0 + 20, -OY); ctx.lineTo(W / 2 + (x0 - W / 2) * 0.25 + 260, H); ctx.lineTo(W / 2 + (x0 - W / 2) * 0.25 - 260, H); ctx.fill();
  }
  ctx.fillStyle = '#0d0c18'; ctx.fillRect(-OX, 470, SW, 60);       // the barricade
  ctx.fillStyle = '#2a2a44'; ctx.fillRect(-OX, 470, SW, 4);
}
// ---- MARTIAL ARENA: a bright day - blue sky, palms, the HALL behind (tiled roofs, red pillars, banners) and the STANDS
//      packed with a cheering crowd on both sides ----
const tourneyCrowd = Array.from({ length: 240 }, (_, i) => ({ s: rnd(), c: rnd(), k: (rnd() * 6) | 0 }));
const CROWD_COLS = ['#e84a4a', '#f2c94c', '#4a90e2', '#ffffff', '#7bd389', '#f29bd0'];
function drawTourneyBackground() {
  const g = ctx.createLinearGradient(0, -OY, 0, 460);
  g.addColorStop(0, '#3d8ff0'); g.addColorStop(1, '#bfe6ff');
  ctx.fillStyle = g; ctx.fillRect(-OX, -OY, SW, SH);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';                                // clouds
  for (const [x, y, r] of [[160, 90, 34], [210, 80, 44], [260, 95, 30], [900, 60, 38], [960, 50, 50], [1020, 68, 32]]) { ctx.beginPath(); ctx.arc(x - (cam.x - W / 2) * 0.05, y, r, 0, Math.PI * 2); ctx.fill(); }
  const px = -(cam.x - W / 2) * 0.15;
  { const lg = ctx.createLinearGradient(0, 380, 0, grassY()); lg.addColorStop(0, '#5fb04f'); lg.addColorStop(1, '#3f8f38');   // the far lawn - all the way down to the
    ctx.fillStyle = lg; ctx.fillRect(-OX, 380, SW, Math.max(200, grassY() - 380 + 20)); }                             //  ring-out grass, well below the ring
  for (const x of [-40, 120, 1110, 1290]) {                                   // palms
    const bx = x + px * 0.6; ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx, 390); ctx.quadraticCurveTo(bx + 10, 300, bx + 4, 250); ctx.stroke();
    ctx.fillStyle = '#2f8a3a'; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(bx + 4 + Math.cos(a) * 26, 250 + Math.sin(a) * 10, 34, 9, a, 0, Math.PI * 2); ctx.fill(); }
  }
  // THE HALL: a long low hall with a tiled roof, a tall gatehouse in the middle
  const hx = W / 2 + px;
  ctx.fillStyle = '#f1e6c8'; ctx.fillRect(hx - 380, 300, 760, 90);            // walls
  ctx.fillStyle = '#c0392b'; for (let x = hx - 360; x < hx + 370; x += 60) ctx.fillRect(x, 312, 10, 78);   // red pillars
  ctx.fillStyle = '#8a4b2a'; ctx.beginPath(); ctx.moveTo(hx - 420, 304); ctx.lineTo(hx - 340, 262); ctx.lineTo(hx + 340, 262); ctx.lineTo(hx + 420, 304); ctx.closePath(); ctx.fill();   // roof
  ctx.strokeStyle = '#6e3a1f'; ctx.lineWidth = 2; for (let x = hx - 400; x < hx + 400; x += 14) { ctx.beginPath(); ctx.moveTo(x, 304); ctx.lineTo(x + (x - hx) * 0.18, 263); ctx.stroke(); }   // roof tiles
  ctx.fillStyle = '#f1e6c8'; ctx.fillRect(hx - 90, 200, 180, 100);            // the gatehouse
  ctx.fillStyle = '#8a4b2a'; ctx.beginPath(); ctx.moveTo(hx - 130, 206); ctx.lineTo(hx - 70, 160); ctx.lineTo(hx + 70, 160); ctx.lineTo(hx + 130, 206); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8d9a8'; ctx.beginPath(); ctx.moveTo(hx - 20, 160); ctx.lineTo(hx, 136); ctx.lineTo(hx + 20, 160); ctx.closePath(); ctx.fill();   // the roof ornament
  ctx.fillStyle = '#c0392b'; ctx.fillRect(hx - 76, 212, 152, 34);             // the banner over the gate
  ctx.fillStyle = '#f7e9b0'; ctx.font = `22px ${MARKER_FONT}`; ctx.textAlign = 'center'; ctx.fillText('MARTIAL ARENA', hx, 236);
  ctx.fillStyle = '#5a2a14'; ctx.fillRect(hx - 30, 252, 60, 48);              // the doorway
  ctx.fillStyle = '#d9c9a0'; ctx.fillRect(hx - 26, 300, 52, 90);              // the steps down to the ring
  for (let y = 306; y < 390; y += 10) { ctx.fillStyle = y % 20 ? '#c9b98f' : '#e4d6b0'; ctx.fillRect(hx - 26, y, 52, 4); }
  ctx.fillStyle = '#e74c3c'; for (const x of [hx - 260, hx + 260]) { ctx.fillRect(x - 3, 230, 6, 70); ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.arc(x, 226, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e74c3c'; }   // lanterns
  // THE STANDS, both sides: rising rows of a cheering crowd (bobbing, waving, the odd camera flash)
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -OX - 200 : W / 2 + 290 + px * 1.4, x1 = side < 0 ? W / 2 - 290 + px * 1.4 : W + OX + 200;   // (framing the ring from both sides)
    for (let row = 0; row < 7; row++) {
      const y = 330 + row * 22, w = x1 - x0;
      ctx.fillStyle = row % 2 ? '#d6c7a3' : '#c7b38a'; ctx.fillRect(x0, y + 10, w, 14);   // the bench
      for (let i = 0; i < 40; i++) {
        const c = tourneyCrowd[(row * 40 + i) % tourneyCrowd.length], cx = x0 + (i + 0.5) / 40 * w, bob = Math.sin(time * (4 + c.s * 4) + c.c * 20) * (c.c < 0.3 ? 3 : 1);
        ctx.fillStyle = CROWD_COLS[c.k]; ctx.fillRect(cx - 5, y + bob, 10, 12);
        ctx.fillStyle = '#f0c9a0'; ctx.beginPath(); ctx.arc(cx, y - 3 + bob, 4, 0, Math.PI * 2); ctx.fill();
        if (c.c < 0.12) { ctx.fillStyle = CROWD_COLS[c.k]; ctx.fillRect(cx - 8, y - 12 + bob, 3, 10); ctx.fillRect(cx + 5, y - 12 + bob, 3, 10); }   // (arms up)
      }
    }
    ctx.fillStyle = '#b03a2e'; ctx.fillRect(x0, 482, x1 - x0, 12);             // the barrier in front of the stands
  }
}
