// ---------------- Actions in progress (attacks, dodges, hitstun...) ----------------
function stepAction(f, inp, dt) {
  let a = f.action;
  if (a.holder && a.holder !== f && (a.type === 'grabbed' || a.type === 'thrown' || a.type === 'whipped')) { f.lastHitBy = a.holder; f.lastHitAt = time; }   // (held / thrown: the KO is the thrower's)
  // HELD BY COLTEN'S ONE PUNCH: the moment it isn't running on them any more (he was interrupted, KO'd...), they're let go
  if (a.opBy && !(a.opBy.action && a.opBy.action.type === 'cOnePunch' && a.opBy.action.v === f && fighters.includes(a.opBy))) { f.action = null; return; }
  a.t += dt * (a.type !== 'attack' ? 1
              : f.minion ? (f.owner && f.owner.transformed ? CLONE_RAGE.attackSpeed : 1)   // raging clones attack 30% faster
              : (f.transformed || f.lanceForm || f.ssg ? tfStats(f).speed : 1) *                                     // transformed: attacks play 10% faster
                (f.weaponSpeed && f.weaponSpeed !== 1 && moveUsesScythe(a.move) ? f.weaponSpeed : 1) *
                (f.char === 'COLBY' && !f.minion && f.weapon === 'scythe' && moveUsesScythe(a.move) ? COLBY_SCYTHE_SPEED : 1) *   // (COLBY: his scythe swings 8% faster)
                (f.char === 'OLDMAN' ? a.move.omPace ?? OM_PACE : 1) *                                                          // (THE OLD MAN: the fastest hands in the game - see OM_PACE)
                (f.char === 'SEVON' && !a.move.hunterUlt ? SEVON_PACE : 1) *                                                      // (SEVON: his attacks are slower - see SEVON_PACE)
                (coltenAxe(f) && moveUsesScythe(a.move) && !a.move.bolter ? AXE.speed : 1));   // (COLTEN's POWER AXE: faster swings)   // the rival's weapon (see RIVAL_WIELD)

  // skewered on Colbalias's Red Chidori - but he's not holding them any more (he got hit, KO'd...): they slip off
  if (a.type === 'hitstun' && a.impaled) {
    const ba = a.by && a.by.action, R = ba && ba.rc;
    if (!R || R.v !== f || R.phase !== 'impale' || a.by.respawnTimer > 0) { a.impaled = false; a.locked = false; a.dur = Math.min(a.dur, a.t + 0.2); }
  }
  // the PLASMA PISTOL's full charge knocked them OFF the stage: the stun wears off so they can try to get back
  if (a.type === 'hitstun' && a.offDur && !f.ground && a.t >= a.offDur && (f.x < stageL() || f.x > stageR())) { a.dur = Math.min(a.dur, a.t + 0.1); a.locked = false; a.offDur = 0; }
  if (a.type === 'clash') return stepClash(f, a, dt, inp);
  if (a.type === 'beamClash') return stepBeamClash(f, a, dt, inp);   // (a BEAM CLASH: frozen pushing, power bar duel)
  // Captain Heel: ULT while holding someone (any grab / throw) = DEAD MAN'S DECK MATCH. Works transformed (any meter
  // left) OR straight from a FULL meter without transforming first. (ULT with nobody held = his normal ultimate.)
  if (f.ultBuf > 0 && ultReadyFor(f) && !ult && !f.minion && CHARACTERS[f.char].grabUlt) {
    const v = heldVictim(f);
    if (v) { const ubk = ultBallMode() ? f.ult : null; if (ubk !== null) { f.ultBall = false; f.ult = ULT_MAX; } const G = CHARACTERS[f.char].grabUlt; if (G.hakai) startHakai(f, v); else if (G.tsukuyomi) startTsukuyomi(f, v); else startDeckUlt(f, v);
      if (ubk !== null) { f.ult = ubk; if (G.deck && ult && ult.user === f) ult.power *= UB_ULT.heelDeck; if (G.tsukuyomi) f.ultPower = UB_ULT.dmg; }   // (ULT BALL: Heel's Deck Match hits harder)
      return; }   // (Colby: HAKAI)   // (Colbalias: TSUKUYOMI)
  }
  // HUNTER: ULT while holding someone (a grab or a chain link) = GLACIER GRIND (transformed, or straight from a full meter)
  if (f.ultBuf > 0 && f.look && f.look.rage && !f.minion && !ult && ultReadyFor(f) &&
      (a.type === 'holding' || (a.type === 'attack' && !a.move.noGrabUlt && (a.move.hChain || (a.held && typeof a.held === 'object'))))) {   // (a grab, a chain link - or his side K grabs: Gigantic Buster / Choke. NOT the Broly Express)
    const v = a.type === 'holding' ? a.victim : a.held;
    if (v && v.respawnTimer <= 0) { const ubk = ultBallMode() ? f.ult : null; if (ubk !== null) { f.ultBall = false; f.ult = ULT_MAX; } startHunterGrind(f, v); if (ubk !== null) { f.ult = ubk; f.ultPower = UB_ULT.dmg; } return; }
  }
  if (a.type === 'timeStop') return stepTimeStop(f, a, dt);
  if (a.type === 'ultBeam') return stepUltBeam(f, a, dt, inp);
  if (a.type === 'flameDragon') return stepFlameDragon(f, a, dt);
  if (a.type === 'cruelSun') return stepCruelSun(f, a, dt);       // Colten: THE SUN
  if (a.type === 'uiDash') return stepUiDash(f, a, dt);          // Lance: the Ultra Instinct dash
  if (a.type === 'kiCharge') return stepKiCharge(f, a, inp, dt);   // Lance: holding down K - the ki charge
  if (a.type === 'uiTransform') return stepUiTransform(f, a, dt);
  if (a.type === 'ss1Cut') { const r = stepSs1Cut(f, a, dt); rootMark(f, a); return r; }
  if (a.type === 'tsukuyomi') return stepTsukuyomi(f, a, dt);      // Colbalias: Tsukuyomi
  if (a.type === 'sgCut') { const r = stepSsgCut(f, a, dt); rootMark(f, a); return r; }             // Lance: Super Saiyan God
  if (a.type === 'leeUlt') return stepLeeLotus(f, a, dt);          // Colby: Primary Lotus
  if (a.type === 'hGrindCut') return stepHunterGrindCut(f, a, dt);  // Hunter: Glacier Grind (Broly demolishes Goku)
  if (a.type === 'leeVictim') { if (!a.by.action || a.by.action.type !== 'leeUlt') f.action = null; return; }
  if (a.type === 'madVictim') { if (!a.by.action || a.by.action.type !== 'madCb') f.action = null; else { f.vx = f.vy = 0; } return; }   // (locked into Colbalias's comeback - the scene moves them)
  if (a.type === 'sgWait') { f.vx = f.vy = 0; if (!ult && !fighters.some(o => o !== f && o.action && (['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'shipUlt', 'ultSeq'].includes(o.action.type) || o.action.type === 'fallSun' || ((a.hL3 || a.heel) && ['mzUlt', 'omKameCb', 'cruelSun'].includes(o.action.type)) || (a.fs && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'shipUlt', 'ultSeq', 'mzUlt', 'omKameCb', 'cruelSun', 'kiBlade', 'nightLion', 'reaperGod', 'hakai', 'cOnePunch', 'fallSun'].includes(o.action.type))))) { if (a.lotus) startLotusComeback(f); else if (a.mz) startMegazord(f, true); else if (a.sun) startSunComeback(f); else if (a.heel) startHeelComeback(f); else if (a.om) startOmComeback(f); else if (a.hailie) startHailieComeback(f); else if (a.hL3) startHunterL3Comeback(f); else if (a.fs) startFallingSun(f); else if (a.mad) startMadComeback(f); else { f.sgUsed = false; startSsgCut(f); } } return; }
  if (a.type === 'hCome') return stepHailieComeback(f, a, dt);
  if (a.type === 'hRasenDrop') return stepHailieRasenDrop(f, a, dt);   // Hailie's Rasengan Drop
  if (a.type === 'mzUlt') return stepMegazord(f, a, dt);            // Sevon's Samurai Megazord
  if (a.type === 'hakai') return stepHakai(f, a, dt);               // Colby's HAKAI
  if (a.type === 'omKameCb') return stepOmKameCb(f, a, dt);       // The Old Man's comeback
  if (a.type === 'madCb') return stepMadCb(f, a, dt);              // Colbalias's comeback (the meteors)
  if (a.type === 'cAirStrike') return stepColtenAirStrike(f, a, dt);   // Colten: Air Support
  if (a.type === 'cReload') return stepColtenReload(f, a, dt);     // Colten: reloading the bolter
  if (a.type === 'rgEcho') {                                         // COLBY'S MIRROR in his God of Combat: the other side of every hit
    const o = f.owner, oa = o && o.action; if (!oa || oa.type !== 'reaperGod') { f.action = null; return; }
    const cx = oa.victim ? oa.victim.x : o.x; f.x = 2 * cx - o.x; f.y = o.y; f.face = -o.face; f.vx = f.vy = 0; f.ground = false;
    a.pose = oa.pose; a.hideC = oa.hideC; return;
  }
  if (a.type === 'fallSun') return stepFallingSun(f, a, dt);        // Flame King's comeback: Falling Sun
  if (a.type === 'fsVictim') { if (!a.by || !a.by.action || a.by.action.type !== 'fallSun' || a.by.action.victim !== f) f.action = null; return; }
  if (a.type === 'kiBlade') return stepKiBlade(f, a, dt);           // Lance Jr's Endless Ki Blade
  if (a.type === 'nightLion') return stepNightLion(f, a, dt);           // Lance's Night Lion
  if (a.type === 'amaterasu') return stepAmaterasu(f, a, dt);       // Flame King's Amaterasu
  if (a.type === 'kiBladeVictim') { if (!a.by || !a.by.action || a.by.action.type !== 'kiBlade' || a.by.action.victim !== f) f.action = null; return; }
  if (a.type === 'lionVictim') { if (!a.by || !a.by.action || a.by.action.type !== 'nightLion' || a.by.action.victim !== f) f.action = null; return; }
  if (a.type === 'reaperGod') return stepReaperGod(f, a, dt);       // Colby's Reaper's Judgment
  if (a.type === 'rgVictim') { if (!a.by || !a.by.action || a.by.action.type !== 'reaperGod' || a.by.action.victim !== f) f.action = null; return; }
  if (a.type === 'hakaiVictim') { if (!a.by || !a.by.action || a.by.action.type !== 'hakai' || a.by.action.victim !== f) f.action = null; return; }
  if (a.type === 'cOnePunch') return stepColtenOnePunch(f, a, dt);     // Colten's One Punch   // Hailie's Rasengan Drop
  if (a.type === 'hDome') return stepHailieDome(f, a, dt);           // Hailie's Hall of Portals
  if (a.type === 'hDomeVictim') { if (!a.by.action || a.by.action.type !== 'hDome') f.action = null; return; }
  if (a.type === 'hKunaiUlt') return stepHailieKunaiUlt(f, a, dt);   // Hailie's Kunai Barrage   // Hailie's comeback: out of the portal with a full Rasengan
  if (a.type === 'fxSac') return stepFxSac(f, a, dt);              // Lance: Final Explosion - the sacrifice
  if (a.type === 'sunFrozen') {                                    // STOPPED by Colten's cut: held right there till the sun comes down
    const o = a.by;
    if (!o || !fighters.includes(o) || o.respawnTimer > 0 || !o.action || o.action.type !== 'cruelSun') { f.action = { type: 'hitstun', t: 0, dur: 0.4 }; return; }
    f.x = a.x; f.y = a.y; f.vx = f.vy = 0;
    if (realRandom() < dt * 14) burst(f.x + (realRandom() - 0.5) * 30, f.y - realRandom() * 90, [SUN.mid, '#ffffff'], 1, 0, Math.PI, 60, { grav: 0 });
    return;
  }
  if (a.type === 'fxFrozen') { if (!a.by.action || a.by.action.type !== 'fxSac') { f.action = { type: 'hitstun', t: 0, dur: 0.5 }; } f.vx = f.vy = 0; return; }
  if (a.type === 'sgVictim') { if (!a.by.action || a.by.action.type !== 'sgCut') f.action = null; return; }
  if (a.type === 'tsukuVictim') { if (!a.by.action || a.by.action.type !== 'tsukuyomi') f.action = null; return; }        // Lance: the Super Saiyan moment
  if (a.type === 'hL3Cut') { const r = a.l2 ? stepHunterL2Cut(f, a, dt) : stepHunterL3Cut(f, a, dt, inp); rootMark(f, a); return r; }    // Hunter: the Legendary 3 cutscene
  if (a.type === 'ssj2Cut') { const r = stepSsj2Cut(f, a, dt); rootMark(f, a); return r; }   // Lance: the Super Saiyan 2 cutscene   // Lance: Ultra Instinct awakening + teleport combo   // Sevon: summoning / releasing the Flame Dragon
  if (a.type === 'shipUlt') return stepShipUlt(f, a, dt);
  if (a.type === 'broadside') return stepBroadside(f, a, dt, inp);   // Captain Heel's Broadside Barrage
  if (a.type === 'kiBarrage') return stepKiBarrage(f, a, dt);    // Lance: It's My Turn's ki barrage
  if (a.type === 'ledge') return stepLedge(f, a, inp, dt);       // hanging off the edge of the stage
  if (a.type === 'gazeSwap') return stepGazeSwap(f, a, dt);      // Colbalias swapping places (he moves both of them)
  if (a.type === 'swapped') { if (!a.by.action || a.by.action.type !== 'gazeSwap') f.action = null; return; }
  if (a.type === 'ultStart') stepUltStart(f, a, dt);
  if (a.type === 'flydash') return stepFlyDash(f, a, dt);
  if (a.type === 'odmReel' || a.type === 'odmSpin' || a.type === 'odmLedge') return stepOdm(f, a, dt, inp);   // Sevon's ODM gear: reeling in / the Levi spin
  if (a.type === 'flyRecover') { f.vx *= Math.exp(-dt * 3); }
  if (a.type === 'ultSeq' || a.type === 'ultVictim') return;    // driven by updateUlt
  if (a.type === 'holding') return stepHolding(f, a, inp, dt);
  if (a.type === 'grabbed') return stepGrabbed(f, a, inp, dt);
  if (a.type === 'grab') stepGrab(f, a, dt);
  if (a.type === 'throw') stepThrow(f, a, dt);
  if (a.type === 'thrown') return stepThrown(f, a, dt);
  if (a.type === 'whipped') {                                     // moved by the whip / carried by him
    if (!a.holder.action || a.holder.action.whipVictim !== f) { f.action = null; f.drawZ = 0; return; }
    // (No Z-vanishing OUT of a grab once you're caught - a well-timed Z vanish DODGES it instead: you're intangible
    //  for a moment, and grabs pass straight through you - see canBeGrabbed / isIntangible.)
    return;
  }
  if (a.type === 'impaled') {                                     // on Colby's scythe (Reaper's Aether): he moves them
    const h = a.holder.action;
    if (!h || h.type !== 'attack' || !h.move.aether || !h.ae || !h.ae.victims.includes(f) || a.holder.respawnTimer > 0) { f.action = null; return; }
    // GETTING OFF IT: a Z vanish slips straight off the blade - or MASH (any buttons) to struggle free
    const off = () => { h.ae.victims = h.ae.victims.filter(v => v !== f); f.action = null; ghosts.push({ fig: figureOf(f), life: 0.25, max: 0.25, color: '#ffffff' }); painTexts.push({ x: f.x, y: f.y - 130, t: 0.5, max: 0.5, text: 'BROKE FREE!', big: false }); };
    if (inp.blockTap && canAirDodge(f)) { off(); startDodge(f, inp.dir, inp.down, inp.up); return; }
    if (inp.atkTap || inp.spcTap || inp.jumpTap || inp.grabTap || inp.dirTap) a.mash = (a.mash || 0) + 1;
    if ((a.mash || 0) >= AETHER.mash) { off(); f.vx = -a.holder.face * 260; f.vy = -320; f.ground = false; f.action = { type: 'hitstun', t: 0, dur: 0.12 }; }
    return;
  }

  if (a.type === 'attack') {
    const m = a.move;
    if (f.ground) f.vx = approach(f.vx, 0, FRICTION * dt * (a.phase === 'active' ? (m.lungeFriction || 0.4) : 1));
    else if (inp.dir) f.vx = approach(f.vx, inp.dir * f.stats.airSpeed * hSpd(f), AIR_ACCEL * 0.6 * dt);
    else f.vx = approach(f.vx, 0, AIR_DRAG * dt);

    // Moves with their own custom logic (Alolan Whip, Cross Chop...) - return true = it handled this frame
    if (m.step && m.step(f, a, dt, inp)) return;

    // SAMURAI FLOW (Sevon): once a sword move LANDS, its follow-through can be cut short by a DIFFERENT move -
    // J string > side J > up J > side K..., each move once per chain. (Neutral J during the J string still just
    // carries on the string.)
    if (m.flow && a.hit.size && (a.phase === 'end' || (a.phase === 'active' && a.t > m.active * 0.6)) && (f.atkBuf > 0 || f.spcBuf > 0)) {
      const btn = f.atkBuf > 0 ? 'atk' : 'spc';
      const neutralJ = btn === 'atk' && !inp.dir && !inp.up && !inp.down;
      if (!(neutralJ && m.combo)) {
        const chain = a.flowChain || [a.key], face0 = f.face;
        const key = chooseMove(f, inp, btn);
        if (!chain.includes(key) && f.moveset[key]) {
          startAttack(f, inp, btn);
          if (f.action && f.action.type === 'attack') {
            f.action.flowChain = [...chain, f.action.key];
            ghosts.push({ fig: figureOf(f), life: 0.18, max: 0.18, color: f.char === 'SEVON' ? '#ff7a1a' : '#86e63c' });
            if (f.char === 'SEVON') flameSlash(f, 20, -60, 6); else burst(f.x + f.face * 30, f.y - 60, ['#86e63c', '#ffffff'], 10, 0, Math.PI, 360, { grav: 0 });   // (Hunter: a burst of green ki)
          }
          return;
        }
        f.face = face0;
      }
    }
    // COLBY - TOSS INTO CHIDORI: the moment the scythe leaves his hand, side K cuts the throw's recovery short and goes
    // straight into the (bare-handed) Chidori, while the scythe's still spinning through the air
    if (m.throwScythe && a.key === 'sideRanged' && f.char === 'COLBY' && f.noScythe && a.phase !== 'startup' &&
        f.spcBuf > 0 && inp.dir && !inp.up && !inp.down) {
      f.action = null; startAttack(f, inp, 'spc');
      return;
    }
    // Combo chains: press the same button again during the move to flow into the next one
    if (m.combo && !(m.comboIfHit && !a.hit.size) && (a.phase === 'end' || (a.phase === 'active' && a.t > (m.comboAfter ?? m.active * 0.5)))) {   // (comboAfter: a move whose hit comes late in it)
      const buf = a.btn === 'atk' ? f.atkBuf : f.spcBuf;
      if (buf > 0) {
        f.atkBuf = f.spcBuf = 0;
        const nm = f.moveset[m.combo] || (f.noScythe && CHARACTERS[f.char].bareMoves || {})[m.combo];
        if (!nm) return;                                             // (that string's next move isn't his any more - e.g. he picked his scythe back up)
        f.action = { type: 'attack', key: m.combo, move: nm, btn: a.btn, phase: 'startup', t: 0,
                     charge: 0, mult: 1, hit: new Set(), air: a.air, started: time };
        return;
      }
    }

    // RAPID-FIRE moves (Ki Storm): keep firing while the button is held, up to maxHold seconds
    if (m.rapid && a.phase === 'active') {
      a.fireT = (a.fireT ?? m.rate) - dt;
      if (a.fireT <= 0) { a.fireT = m.rate; m.fire(f, a.mult, 0, a); }
      const heldNow = a.btn === 'atk' ? inp.atkHeld : inp.spcHeld;
      if ((!heldNow && a.t >= m.active) || a.t >= m.maxHold) { a.phase = 'end'; a.t = 0; }
      return;
    }

    // Scythe swings leave a trail of after-images (the swing "smear")
    if (a.phase === 'active' && (m.sweep || m.spinScythe)) {
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.018; ghosts.push({ fig: figureOf(f), life: 0.16, max: 0.16, color: '#b4b4bb' }); }
    }

    if (m.timeStop && a.phase === 'active') stepTimeStopAura(f, a, m);   // Colby's time-stop aura growing out
    // Scythe throw wind-up: the blade rings out (the telegraph - you can hear and see it coming)
    if (m.throwScythe && a.phase === 'startup' && !a.rang && a.t > 0.12) { a.rang = true; sfx.shing(); }
    // Traveling moves (Shuriken Kick): fly forward at a set speed, holding altitude, while active
    if (m.travel && a.phase === 'active') {
      f.vx = f.face * (a.travel || m.travel);
      if (m.rushTrail) {                                   // anime rush: after-images + streaking speed lines behind him
        a.ghostT = (a.ghostT || 0) - dt;
        if (a.ghostT <= 0) { a.ghostT = 0.02; ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: '#ff8a3c' }); }
        if (Math.random() < dt * 60) particles.push({ x: f.x - f.face * (30 + Math.random() * 40), y: f.y - 20 - Math.random() * 80,
          vx: -f.face * 1600, vy: 0, life: 0.12, max: 0.12, size: 2, color: Math.random() < 0.5 ? '#ffffff' : '#ffd23f', type: 'bit', grav: 0 });
        if (f.ground && Math.random() < dt * 40) dust(f.x - f.face * 10, f.y, 2, 1);
      }
      if (m.hover) f.vy = 0;
    }
    // Ground rush skids to a stop at the edge instead of flying off - during the rush AND the slide after it
    if (m.ledgeStop && (a.phase === 'active' || a.phase === 'end') && f.ground && !f.onPlatform) {
      const edge = f.face > 0 ? STAGE.x + STAGE.w - 14 : STAGE.x + 14;
      if ((f.face > 0 && f.x + f.vx * dt > edge) || (f.face < 0 && f.x + f.vx * dt < edge)) {
        f.x = edge; f.vx = 0; a.travel = 0.0001;
        if (!a.skid) { a.skid = true; burst(f.x, f.y, ['#ffd23f', '#ffffff'], 14, f.face > 0 ? Math.PI : 0, 0.6, 400); dust(f.x, f.y, 10, 1.6); }
      }
    }
    // Air Kamehameha: he floats in place while charging and firing, only sinking very slowly
    if (m.airHover && !f.ground && a.phase !== 'end') {
      f.vy = Math.min(f.vy, 30);
      f.vx *= Math.exp(-dt * 6);
    }

    // Tracking dash: glide toward the target during startup (with a faint after-image)
    if (a.track && a.phase === 'startup') {
      f.vx = a.track.dir * a.track.v;
      a.ghostT = (a.ghostT || 0) - dt;
      if (a.ghostT <= 0) { a.ghostT = 0.03; ghosts.push({ fig: figureOf(f), life: 0.12, max: 0.12, color: kiColor(f) }); }
    }

    // held = the button, or (for a ground C-stick move) the right stick still pushed
    const btnHeld = (a.btn === 'atk' ? inp.atkHeld : inp.spcHeld) || (a.cStick && inp.cHeld);
    // BARE-HANDED COLBY: GRAB at any point in his punch/kick string (even with them stunned from it)
    if (f.noScythe && m.chain && f.grabBuf > 0 && f.ground && CHARACTERS[f.char].bareMoves) {
      f.action = null; startGrab(f); f.action.chainGrab = true;
      return;
    }
    // C-STICK COMBO CANCEL: once an attack has HIT someone, a C-stick flick cuts its recovery short
    // and goes straight into the next move (ground or air) - for quick combos
    if (a.phase === 'end' && a.hit.size > 0 && f.cFlick && a.t >= 0.03) {
      const btn = f.cFlick.btn;
      f.action = null; f.atkBuf = f.spcBuf = 0;
      startAttack(f, inp, btn);
      return;
    }
    if (a.phase === 'startup' && a.t >= m.startup * (a.startupMul || 1)) {
      a.t = 0;
      // (ANY grounded C-stick move can be charged: keep the right stick pushed, let go to fire - for every character)
      if ((m.charge || a.cStick) && btnHeld) a.phase = 'charge';
      else beginActive(f, a);
    } else if (a.phase === 'charge') {
      a.charge += dt * (m.chargeRate || 1);            // (some moves charge faster)
      if (!m.chidori && Math.random() < dt * 14) {   // crackling lightning while charging (Chidori draws its own)
        bolt(f.x + (Math.random() - 0.5) * 40, f.y - 10 - Math.random() * 70, Math.random() * Math.PI * 2,
             20 + 40 * (a.charge / MAX_CHARGE), 0.08, Math.random() < 0.5 ? '#ffffff' : f.energy);
      }
      if (f.look && f.look.fireHits) {   // AIDEN: flames gather around him and his fists, more and more as it charges
        const c = clamp(a.charge / MAX_CHARGE, 0, 1);
        if (Math.random() < dt * (30 + 90 * c)) burst(f.x + (Math.random() - 0.5) * 56, f.y - Math.random() * 90, FIRE, 1, Math.PI / 2, 0.5, 120 + 260 * c, { grav: -320 });
        if (Math.random() < dt * (10 + 40 * c)) burst(f.x + f.face * 34, f.y - 60, FIRE, 2, Math.PI / 2, 1.2, 160, { grav: -200 });
        if (c >= 1 && !a.fireFull) { a.fireFull = true; ring(f.x, f.y - 50); burst(f.x, f.y - 50, FIRE, 24, 0, Math.PI, 420, { grav: -200 }); sfx.parry(); }
      }
      if (!m.chidori && Math.random() < dt * 40) {   // charge sparkles pulled toward the fighter
        const ang = Math.random() * Math.PI * 2, d = 50;
        particles.push({ x: f.x + Math.cos(ang) * d, y: f.y - 42 + Math.sin(ang) * d,
          vx: -Math.cos(ang) * d * 5, vy: -Math.sin(ang) * d * 5, life: 0.2, max: 0.2, size: 1,
          color: a.charge >= MAX_CHARGE * 0.95 ? '#ffffff' : f.energy, type: 'bit', grav: 0 });
      }
      // SWEET SPOT moves (Colby's Annihilator): a glint + ring the moment the charge enters the sweet spot,
      // and smoke once it's past it (overcharged = longer recovery)
      if (m.sweetSpot) {
        const cf = a.charge / MAX_CHARGE;
        if (!a.sweetCue && cf >= m.sweetSpot[0]) { a.sweetCue = true; sfx.shing(); ring(f.x + f.face * 30, f.y - 66); }
        if (cf > m.sweetSpot[1] && Math.random() < dt * 30) burst(f.x, f.y - 60, ['#56493f', '#806b5a'], 1, -Math.PI / 2, 0.8, 120, { grav: -120 });
      }
      // OVERCHARGE (Lance's Kamehameha): keep holding past full to build up to 200% - double power and size
      if (m.overcharge && a.charge > MAX_CHARGE) {
        const o = clamp((a.charge - MAX_CHARGE) / OVERCHARGE_TIME, 0, 1);
        shake = Math.max(shake, 2 + 6 * o);
        if (Math.random() < dt * (20 + 40 * o)) bolt(f.x + (Math.random() - 0.5) * 70, f.y - Math.random() * 100, Math.random() * Math.PI * 2,
                                                     50 + 70 * o, 0.07, Math.random() < 0.5 ? '#ffffff' : '#ffd23f');
        if (o >= 1 && !a.overFull) { a.overFull = true; ring(f.x + f.face * 30, f.y - 66); sfx.parry(); }
      }
      const limit = m.overcharge ? MAX_CHARGE + OVERCHARGE_TIME : MAX_CHARGE;
      if (!btnHeld || a.charge >= limit || a.forceRelease) {   // (forceRelease: Lance's Instant Transmission Kamehameha)
        a.cfrac = clamp((a.charge - 0.06) / (MAX_CHARGE - 0.06), 0, 1);
        a.over = m.overcharge ? clamp((a.charge - MAX_CHARGE) / OVERCHARGE_TIME, 0, 1) : 0;
        a.mult = (1 + CHARGE_BONUS * a.cfrac) * (1 + 0.45 * a.over);   // overcharged: up to +45% power (and twice the size) - full x2 was a guaranteed KO
        // FALCON-STYLE: hold the first jab long enough and it turns into a huge lunging power hit
        if (m.chargedHit && a.charge >= m.chargedHit.min) a.powered = true;
        // Sweet spot release: faster flight + extra power. Overcharged: same flight, but stuck afterwards.
        if (m.sweetSpot) {
          const cf = clamp(a.charge / MAX_CHARGE, 0, 1);
          a.travel = m.travel + (m.travelCharge || 0) * cf;
          if (cf >= m.sweetSpot[0] && cf <= m.sweetSpot[1]) {
            a.mult *= 1.15; a.travel *= 1.1;
            painTexts.push({ x: f.x, y: f.y - 120, t: 0.6, max: 0.6, text: 'SWEET SPOT!', big: false });
            impactFrame = Math.max(impactFrame, 0.05); impactAt = { x: f.x + f.face * 30, y: f.y - 66, ang: 0, all: false, focus: true };
          } else if (cf > m.sweetSpot[1]) {
            a.extraLag = m.overLag;
            painTexts.push({ x: f.x, y: f.y - 120, t: 0.6, max: 0.6, text: 'OVERCHARGED!', big: false });
          }
        }
        beginActive(f, a);
      }
    } else if (a.phase === 'active' && a.t >= m.active) {
      a.phase = 'end'; a.t = 0;
      if (m.travel && !m.ledgeStop) f.vx *= 0.2;          // traveling moves brake hard when they end (no sliding off the stage)
    } else if (a.phase === 'end' && a.t >= m.endlag + (m.whiffLag && a.hit.size === 0 ? m.whiffLag : 0) + (a.extraLag || 0)) {   // whiffed / overcharged = stuck longer
      f.action = null;
      // Combo grace window: the next press within COMBO_GRACE seconds still continues the chain
      if (!a.powered) {                       // (a charged power jab ends the string - no combo after it)
        if (m.combo && !(m.comboIfHit && !a.hit.size)) { f.comboKey = m.combo; f.comboBtn = a.btn; f.comboTimer = COMBO_GRACE; }
        // Mixed punch/kick chain (bare-handed Colby): remember which step of the chain we're on
        f.chainStep = m.chain || 0;
        if (m.chain && m.chain < CHAIN_LEN) f.comboTimer = COMBO_GRACE;
      }
    }
    return;
  }

  if (a.type === 'spot') {
    f.vx = approach(f.vx, 0, FRICTION * 2 * dt);
  } else if (a.type === 'roll') {
    f.vx = a.dx * (a.t < a.dur * 0.75 ? a.speed : a.speed * 0.15);
  } else if (a.type === 'air') {
    if (a.dx || a.dy) { const k = Math.exp(-dt * a.decay); f.vx *= k; f.vy *= k; }
    else f.vx *= Math.exp(-dt * 10);
  } else if (a.type === 'hitstun' && a.crit) {
    // CRIT: flies straight out at full speed with a fiery trail, no slowing down
    if (Math.random() < dt * 60) burst(f.x, f.y - 40, ['#ffd23f', '#ff5a3c', '#ffffff'], 2, f.vx > 0 ? Math.PI : 0, 0.4, 200, { grav: 0 });
    if (Math.random() < dt * 30) ghosts.push({ fig: figureOf(f), life: 0.15, max: 0.15, color: '#ffd23f' });
  } else if (a.type === 'hitstun') {
    f.vx *= Math.exp(-dt * LAUNCH_DECAY);
    if (f.vy < 0) f.vy *= Math.exp(-dt * LAUNCH_DECAY * 0.6);
    // Trail of sweat/blood while flying fast
    if (Math.hypot(f.vx, f.vy) > 900 && Math.random() < dt * 30) {
      burst(f.x, f.y - 40, gore ? BLOOD : SWEAT, 1, 0, Math.PI, 80, { stain: gore });
    }
  } else if (a.type === 'dizzy') {
    f.vx = approach(f.vx, 0, FRICTION * dt);
    if (Math.random() < dt * 6) burst(f.x, f.y - f.h - 10, ['#ffd23f'], 1, Math.PI / 2, 0.6, 80, { grav: -50 });
  } else if (a.type === 'land') {
    f.vx = approach(f.vx, 0, FRICTION * dt);
  } else if (a.type === 'taunt') {
    f.vx = approach(f.vx, 0, FRICTION * dt);
    if (!f.ground) { f.action = null; return; }                // knocked off / walked off: taunt over
    // AIDEN'S HYPE: fills up the whole time he's taunting (a full taunt = HYPE.perTaunt), flames rising off him
    if (f.look && f.look.hype) {
      f.hype = Math.min(100, (f.hype || 0) + HYPE.perTaunt * dt / a.dur);
      f.hypePulse = 0.25;
      if (Math.random() < dt * 30 && !a.bones) burst(f.x + (Math.random() - 0.5) * 40, f.y - Math.random() * 80, FIRE, 1, Math.PI / 2, 0.4, 220, { grav: -320 });
    }
    const tStep = CHARACTERS[f.char].tauntStep;                 // (character skits: Captain Heel's barrel / anchor / bones)
    if (tStep) tStep(f, a, dt);
    // AIDEN ONLY: TAUNT CANCEL - any attack, special, grab, jump or dodge cuts the taunt short and comes out
    // straight away. He keeps the HYPE for however much of the taunt he got through.
    if (f.look && f.look.hype && (f.atkBuf > 0 || f.spcBuf > 0 || f.grabBuf > 0 || f.jumpBuf > 0 || f.dodgeBuf > 0 || inp.taunt)) {
      burst(f.x, f.y - 50, FIRE, 6, Math.PI / 2, 1.2, 260, { grav: -250 });
      f.action = null;
      freeControl(f, inp, dt);
      return;
    }
  } else if (a.type === 'parried') {
    f.vx = approach(f.vx, 0, FRICTION * 0.6 * dt);
    if (Math.random() < dt * 8) burst(f.x, f.y - f.h - 6, ['#ffd23f'], 1, Math.PI / 2, 0.8, 90, { grav: -40 });
    // STAGGERED - but not helpless: ONE shield press = a split-second parry stance. Time it right as their punish
    // lands and it's YOUR perfect block (and their opening is gone). Mistime it and you're stuck a little longer.
    if (inp.blockTap && !a.tried && a.t < a.dur - 0.04 && (f.blockGap ?? 99) >= PARRY_SPAM) {
      f.action = { type: 'reparry', t: 0, dur: PARRY.reWindow, rest: Math.max(0.05, a.dur - a.t) + PARRY.rePenalty };
      return;
    }
  } else if (a.type === 'reparry') {                    // the parry stance: a perfect-block window, nothing else
    f.vx = approach(f.vx, 0, FRICTION * dt);
    f.shielding = true; f.shieldAge = 0;
    if (a.t >= a.dur) { f.shielding = false; f.action = { type: 'parried', t: 0, dur: a.rest, tried: true }; }   // too early: still open
    return;
  }

  if (isIntangible(f) && a.type !== 'air') {          // (air vanishes don't leave a trail - you're just gone)
    a.ghostT -= dt;
    if (a.ghostT <= 0) {
      a.ghostT = 0.025;
      ghosts.push({ fig: figureOf(f), life: 0.22, max: 0.22, color: a.level > 0 ? '#52525c' : f.color });
    }
  }

  if (a.t >= a.dur) {
    if (a.type === 'taunt') finishTaunt(f, a);
    if (a.type === 'roll') f.face = -a.dx;
    if (a.type === 'spot' || a.type === 'roll') f.dodgeCool = DODGE_COOLDOWN;
    f.action = null;
    if (a.type === 'air') { burst(f.x, f.y - 45, [f.energy, '#ffffff'], 10, 0, Math.PI, 300, { grav: 0 }); ring(f.x, f.y - 45); }   // reappear
  }
}

// ---------------- Free movement (not attacking/dodging) ----------------
function freeControl(f, inp, dt) {
  const dir = inp.dir;
  if (f.flight) {                                                 // LANCE / HUNTER FLYING: every direction, no gravity
    const S = LANCE_FLIGHT.speed * hSpd(f), ty = ((inp.down ? 1 : 0) - (inp.up ? 1 : 0)) * S;
    f.vx = approach(f.vx, dir * S, LANCE_FLIGHT.accel * dt); f.vy = approach(f.vy, ty, LANCE_FLIGHT.accel * dt);
    if (dir) f.face = dir;
    f.ground = false;
    return;
  }

  // THE RUN KEY (RT / R2 by default - remappable): HOLD it while moving and he RUNS; let go and he's back to walking
  if (inp.runHeld && inp.dir && f.ground && !f.crouching && !(f.action && f.action.type !== 'land')) {
    if (!f.running || f.runDir !== inp.dir) {
      f.running = true; f.runDir = inp.dir; f.face = inp.dir; f.runByStick = false; f.runByKey = true;
      f.vx = inp.dir * Math.max(Math.abs(f.vx), f.stats.runSpeed * hSpd(f) * RUN_MULT * 0.8); dust(f.x - inp.dir * 14, f.y, 6, 1.2);
    }
  } else if (f.runByKey && !inp.runHeld) { f.runByKey = false; f.running = false; }
  // DOUBLE-TAP a direction:
  //   on the ground -> RUN (Naruto run) that way. Lance: double-tap AGAIN while running = Fly Dash.
  //   in the air    -> Fly Dash (characters who can fly)
  if (inp.flyTap) {
    const canFly = f.look && f.look.flyDash && (f.flyCD || 0) <= 0 && (f.ground || !f.flyUsed) &&
                   (f.flight ? (f.flight.dashes || 0) < LANCE_FLIGHT.dashes : (f.dashChain || 0) < FLY_DASH.chain);   // (2 per flight / 2 in a row on foot)
    if (f.ground && !(f.running && f.runDir === inp.flyTap && canFly)) {
      if (!f.running || f.runDir !== inp.flyTap) {
        f.running = true; f.runDir = inp.flyTap; f.face = inp.flyTap; f.runByStick = false;
        f.vx = inp.flyTap * Math.max(Math.abs(f.vx), f.stats.runSpeed * hSpd(f) * RUN_MULT * 0.8);   // burst into the run
        dust(f.x - inp.flyTap * 14, f.y, 9, 1.4);
        sfx.whoosh(false);
      }
    } else if (canFly) {
      f.running = false;
      startFlyDash(f, inp.flyTap);
      return;
    }
  }
  // (CONTROLLER: a light tilt = walk, pushed all the way = the normal JOG. Running is a DOUBLE-TAP, same as the keyboard
  //  - the stick no longer starts a run by itself.)
  // THE RUN: once a double-tap starts it, he keeps RUNNING for as long as you hold a direction - turning round keeps the
  // run going the other way. It only ends when you LET GO (stick back to the middle) - then the next press is a walk
  // again - or crouch, shield, jump, attack, or run out of ground.
  // (A quick switch of direction passes through the middle for a moment - and through a bit of DOWN on a stick: neither ends it.
  //  Only the stick left in the middle for longer than RUN_RELEASE does - or holding straight down to crouch.)
  if (f.running && !f.runByKey && f.ground && inp.dir === -f.runDir) { f.runDir = inp.dir; f.face = inp.dir; }
  f.runIdle = f.running && !inp.dir ? (f.runIdle || 0) + dt : 0;
  if (f.running && ((f.runIdle > RUN_RELEASE && !f.runByKey) || (inp.down && !inp.dir) || inp.blockHeld || !f.ground)) f.running = false;
  f.runOff = 0;

  // ULT BALL mode: holding the ULT BALL (and not transformed) = I is your ULTIMATE. Transformed = no ultimate at all (just
  // the transformation's buffs). Otherwise I still transforms off a full meter, as below.
  if (ultBallMode() && f.ultBuf > 0 && !ult && !f.minion) {
    if (f.ultBall) { useUltBall(f, inp); return; }               // (the ULT BALL first - even transformed, or with a transformation ready)
    if (f.transformed) f.ultBuf = 0;
  }
  // I: full meter = TRANSFORM. Already transformed = ULTIMATE (spends what's left of the meter).
  if (f.look && f.look.doubleUlt) {
    // COLBALIAS - TWO BARS, the normal controls: a bar full = I TRANSFORMS (that bar drains while he's transformed);
    // transformed = I is the ULTIMATE (DOWN = Shadow Clone Rush), using up that bar. Then his second bar can do it all again.
    if (f.ultBuf > 0 && !ult) {
      if (f.transformed && f.ult > (f.tfFloor || 0)) { startUltimate(f, !!inp.down, !!inp.up, !!inp.dir); return; }
      if (!f.transformed && f.ult >= ULT_MAX / 2) startTransform(f);
    }
  } else if (f.ultBuf > 0 && !ult) {                              // (not while someone else's LIVE ultimate - the Guanyin - is on)
    if (f.transformed && f.ult > 0) { startUltimate(f, !!inp.down, !!inp.up, !!inp.dir); return; }   // (holding DOWN = the second ultimate, if they have one)
    if (!f.transformed && f.ult >= ULT_MAX) {
      if (CHARACTERS[f.char].uiTransform) { lanceTransform(f); return; }   // Lance: Super Saiyan -> Super Saiyan 2 -> Ultra Instinct
      startTransform(f);
    }
  }

  // 0) Grab - on the ground (straight out of your shield too) or IN THE AIR
  if (f.grabBuf > 0) {
    if (f.look && f.look.spd && stickCircled(f)) { f.grabBuf = 0; trySPD(f); return; }   // Aiden: 360 + grab = SPINNING PILEDRIVER
    startGrab(f); return;
  }

  // 0) TAUNT (on the ground)
  if (inp.taunt && f.ground && f.squat <= 0) { startTaunt(f, inp.taunt); return; }
  // 1) Attacks
  // SHORT HOP ATTACK: attack + jump pressed at the SAME TIME (within SIMUL_PRESS) = a low short hop, straight
  // into the air attack - so jump attacks combo easily. (Not while holding UP: W + J is still the up attack.)
  const together = Math.abs((f.jumpTapT ?? -9) - (f.atkTapT ?? 9)) <= SIMUL_PRESS;
  if (f.ground && together && (f.atkBuf > 0 || f.spcBuf > 0) && (f.jumpBuf > 0 || f.squat > 0) && !inp.blockHeld && !inp.up) {
    f.jumpBuf = 0; f.squat = 0; f.running = false;
    f.vy = -f.stats.jumpVel * JUMP_SCALE * SHORT_HOP; f.ground = false; f.onPlatform = null; f.y -= 2;
    f.canCutJump = false; f.squash = -0.2;
    dust(f.x, f.y, 6);
    startAttack(f, inp, f.atkBuf > 0 ? 'atk' : 'spc');
    return;
  }
  if ((f.atkBuf > 0 || f.spcBuf > 0) && !(f.ground && inp.blockHeld && f.squat <= 0)) {
    startAttack(f, inp, f.atkBuf > 0 ? 'atk' : 'spc');
    return;
  }

  // 2) Block + direction = dodge, block alone = shield
  const fresh = f.dodgeBuf > 0 || (inp.blockHeld && f.dirBuf > 0);
  if (f.ground && f.squat <= 0) {
    if ((inp.blockHeld || f.dodgeBuf > 0) && (dir || inp.down) && fresh && f.dodgeCool <= 0) {
      startDodge(f, dir, inp.down, inp.up);
      return;
    }
    if (inp.blockHeld && f.jumpBuf <= 0 && f.shieldHP > 0 && f.slide <= 0 && !sniperMode(f)) {   // (SNIPER MODE: no shield - dodge or get out of the way)
      f.shieldAge = f.prevShield ? f.shieldAge + dt : ((inp.blockTap && (f.blockGap ?? 99) >= PARRY_SPAM) || f.controller === 'dummy' ? 0 : 99);   // (a MASHED press: no perfect block)   // how long since the PRESS (for perfect blocks) - a shield that comes up from block being HELD (out of another move...) can't perfect block
      f.shielding = true;
      f.shieldHP -= SHIELD_DRAIN * dt;
      f.vx = approach(f.vx, 0, FRICTION * dt);
      if (f.shieldHP <= 0) breakShield(f);
      return;
    }
  } else if (!f.ground && fresh && canAirDodge(f) && !f.kiTpWait) {
    startDodge(f, dir, inp.down, inp.up);
    return;
  }

  // 3) Move
  if (f.running && f.ground && !dir) {                 // auto-run carries on by itself...
    const S = f.onPlatform || STAGE, ahead = f.x + f.runDir * 40;
    const cpuWide = S === STAGE && wideFloor() && f.controller === 'dummy';   // (a CPU on a flat stage: the floor's edge is way past the KO line)
    if (cpuWide ? (ahead < stageL() || ahead > stageR()) : (ahead < S.x || ahead > S.x + S.w)) f.running = false;     // ...but stops at the edge instead of running off it
    else return freeMove(f, f.runDir, inp, dt);
  }
  freeMove(f, dir, inp, dt);
}
const RUN_RELEASE = 0.15;   // (seconds the stick has to sit in the middle before a double-tap run ends)
function freeMove(f, dir, inp, dt) {
  if ((f.mirror || f.scyClone) && f.ground && dir && !wideFloor()) {                // COLBY's MIRROR: walking, it stops at the LEDGE (it only goes over by jumping)
    const S = f.onPlatform || STAGE, ahead = f.x + dir * 26;
    if (ahead < S.x + 4 || ahead > S.x + S.w - 4) { dir = 0; f.vx = 0; f.x = clamp(f.x, S.x + 6, S.x + S.w - 6); }
  }
  if (dir && f.squat <= 0 && f.ground) f.face = dir;   // you don't turn around in the air (so back airs work)
  const walking = f.ground && inp.walk && !f.running;   // controller stick only tilted a little: walk
  const maxSpeed = f.ground ? f.stats.runSpeed * hSpd(f) * (f.running || (f.minion && !f.mirror) ? RUN_MULT : walking ? WALK_SPEED : WALK_GROUND) : f.stats.airSpeed * hSpd(f);   // (CLONES always RUN - they're on the attack)
  if (f.running && f.ground && Math.random() < dt * 14) dust(f.x - f.face * 10, f.y, 2, 0.6);   // kicking up dust
  // CROUCH: hold down on the ground (not while running). You can still turn around, but not walk.
  f.crouching = f.ground && inp.down && f.squat <= 0 && !f.running;
  if (f.crouching && dir) f.face = dir;
  if (dir && f.slide <= 0 && !f.crouching) {
    if (f.ground && !walking && f.vx * dir < f.stats.runSpeed * hSpd(f) * 0.5) {
      f.vx = dir * f.stats.runSpeed * hSpd(f) * DASH_START;
      dust(f.x - dir * 12, f.y, 5, 0.8);
    }
    f.vx = approach(f.vx, dir * maxSpeed, (f.ground ? GROUND_ACCEL : AIR_ACCEL) * dt);
  } else {
    const fr = f.ground ? FRICTION * (f.slide > 0 ? WAVEDASH_FRICTION : 1) : AIR_DRAG;
    f.vx = approach(f.vx, 0, fr * dt);
  }

  // 4) Jump (short crouch first, then up)
  if (f.squat > 0) {
    f.squat -= dt;
    if (f.squat <= 0) {
      f.vy = -f.stats.jumpVel * JUMP_SCALE; f.ground = false; f.canCutJump = true; f.squash = -0.25;
      dust(f.x, f.y, 8);
      if (!inp.jumpHeld) { f.vy *= 0.5; f.canCutJump = false; }   // short hop
    }
  } else if (f.jumpBuf > 0) {
    if (f.ground) {
      f.jumpBuf = 0;
      f.squat = JUMP_SQUAT;
      f.squash = 0.15;
    } else if (f.airJumps > (f.look && f.look.extraJump ? -f.look.extraJump : 0)) {   // (Hailie: one more)
      f.jumpBuf = 0;
      f.airJumps--;
      f.vy = -f.stats.doubleJumpVel * JUMP_SCALE;
      f.canCutJump = true;
      f.flip = 0.001;
      if (dir) f.vx = dir * f.stats.airSpeed * hSpd(f);
      ring(f.x, f.y);
      if (f.look && f.look.heatRises) {                              // FLAME KING: HEAT RISES - fire bursts out under him on his air jumps
        fkFlames(f.x, f.y, f.airJumps < 0 ? 22 : 10, 0.5, 420);
        if (f.airJumps < 0) painTexts.push({ x: f.x, y: f.y - 120, t: 0.5, max: 0.5, text: 'HEAT RISES', big: false });
      }
    }
  }

  // 5) Drop through a platform
  if (inp.downTap && f.ground && f.onPlatform && !f.onPlatform.solid && f.squat <= 0) {
    f.dropTimer = 0.22;
    f.ground = false;
    f.y += 2;
  }
}

// ---------------- REVIVE (multiplayer stock matches) ----------------
// Knocked out of your last life WITH A FULL ULTIMATE METER, while the match is still going (3+ players, or your team
// is still in it)? Press your ULT button to spend the whole meter and come back with 1 life - at 175% damage.
// (The meter doesn't fill while you're out: you have to go out with it full.)
const REVIVE = { damage: 175, stocks: 1, cpuDelay: 1.5 };
const canRevive = f => f.out && !f.minion && !matchOver && (f.ult || 0) >= ULT_MAX;
function reviveFighter(f) {
  f.out = false; f.outT = 0;
  f.stocks = REVIVE.stocks;
  resetFighter(f, true);                              // back on the respawn platform (with the usual spawn invincibility)
  f.damage = REVIVE.damage; f.ult = 0; f.transformed = false;
  ultBanner = { t: 1.1, title: 'REVIVED', name: charName(f.char), color: f.color, who: f };
  painTexts.push({ x: f.x, y: f.y - 160, t: 1.0, max: 1.0, text: 'REVIVED!', big: true, ult: true });
  lightningStrike(f);
  burst(f.x, f.y - 50, [f.color, '#ffffff', '#ffd23f'], 40, 0, Math.PI, 700, { grav: 0 });
  ring(f.x, f.y - 40); ring(f.x, f.y - 70);
  hitstop = Math.max(hitstop, 0.2); shake = Math.max(shake, 18);
  sfx.parry(); sfx.clash(true);
}

// ---------------- One fighter, one physics step ----------------
// THE PIRATE SHIP's SEA: knocked overboard, you FLOAT. The ship sails on, so the water carries you BACK along her side
// (and off the stern - she sails away without you: get out, or you're gone off the KO line). Fall in ahead of the BOW and she
// RAMS you, again and again, till you get yourself out. Hold DOWN to DIVE - deep enough to swim right under her keel.
// The water's a real moving surface (SEA.h, 77-pirate-ship-3d.js): you bob on its waves, a hard fall plunges you under before you come back up, and
// everybody's splash sends rings out that rock and nudge whoever else is in it.
const SHIP_SEA = { off: 120, float: 62, lift: 26, drag: 4.5, diveDrag: 9, plunge: 620, slope: 260, current: 170, swim: 0.55, dive: 240, ram: { every: 0.4, hit: { dmg: 2.5, base: 210, growth: 0.3, angle: 24 } } };
function shipWater(f, inp, dt, vy0) {                                 // (vy0: how fast they were going up / down before gravity had its say)
  if (f.seaT > time) f.seaT = undefined;                               // (a splash from the match before)
  if (!stageDef.ship || f.respawnTimer > 0) { f.swimming = false; return; }
  const sea = STAGE.y + SHIP_SEA.off, x0 = STAGE.x, x1 = STAGE.x + STAGE.w;
  const a = f.action;
  if (f.y < sea - 2 && !f.swimming) return;
  if (a && ['grabbed', 'holding', 'thrown', 'ultVictim', 'ultSeq', 'whipped', 'sgWait'].includes(a.type)) return;
  const under = f.x > x0 - 14 && f.x < x1 + 14;                          // (right underneath her)
  if (f.y < sea - 2 && !under) { f.swimming = false; return; }          // (jumped back out)
  if (!f.swimming) {                                                   // SPLASH
    f.swimming = true; f.vx *= 0.4; f.vy = vy0 = Math.min(vy0, SHIP_SEA.plunge);
    f.seaT = time; f.seaX = f.x; f.seaS = clamp(vy0 / 50, 5, 17);       // (the faster you hit it, the bigger the splash)
    burst(f.x, sea, ['#ffffff', '#cfe8ff', '#7fb6e8'], 18, -Math.PI / 2, 0.7, 420, { grav: 900 });
    if (Math.random() < 0.5) sfx.whoosh(false);
  }
  f.airJumps = Math.max(f.airJumps || 0, 1);                            // (a kick off the water: you can always jump out)
  const diving = !!inp.down || under;
  if (f.vy < -250 && !under) return;                                    // (just jumped out - let them go)
  const Q = SHIP_SEA, h = SEA.h(f.x, time, f), rise = diving ? 0 : (SEA.h(f.x, time - dt, f) - h) / dt;                           // (the water's height here, and how fast it's moving)
  const ty = diving ? sea + Q.dive : sea - h + Q.float;                 // (floating chest-deep / sinking down)
  f.vy = clamp(vy0 + ((ty - f.y) * Q.lift - (vy0 - rise) * (diving ? Q.diveDrag : Q.drag)) * dt, -240, vy0 > 420 ? vy0 : 420);     // it holds you UP: deeper = harder, and it drags
  if (!diving) f.x += (SEA.h(f.x - 8, time, f) - SEA.h(f.x + 8, time, f)) / 16 * Q.slope * dt;                                    // (sliding down the face of a wave)
  if (!(a && a.type === 'hitstun')) f.vx = approach(f.vx, (inp.dir || 0) * f.stats.airSpeed * SHIP_SEA.swim, 2200 * dt);
  if (!diving) f.x -= SHIP_SEA.current * dt;                            // the current (at the surface): back along her, and off the stern
  if (Math.random() < dt * 6) burst(f.x, diving ? f.y - 70 : sea, ['#cfe8ff', '#ffffff'], 1, -Math.PI / 2, 0.5, 120, { grav: diving ? -300 : 400 });   // (bubbles / ripples)
  if (!under && !diving && f.x > x1 + 10 && f.x < x1 + 340) {           // AHEAD OF THE BOW: rammed, over and over
    f.ramT = (f.ramT || 0) - dt;
    if (f.ramT <= 0) {
      f.ramT = SHIP_SEA.ram.every;
      applyHit(f, SHIP_SEA.ram.hit, 1, 1, f.x - 20, f.y - 40, {});
      f.vx = 520; f.vy = Math.min(f.vy, -160);                          // (shoved on ahead of her - she'll be on them again in a moment)
      burst(f.x - 20, sea - 10, ['#ffffff', '#cfe8ff'], 14, -Math.PI * 0.75, 0.6, 420, { grav: 900 }); shake = Math.max(shake, 5); sfx.hit(0.6);
    }
  } else f.ramT = 0;
}
function drawShipSeaFront() {
  if (fighters.some(inMadScene)) return;                          // (Colbalias's dimension: no sea there)
                                           // (the sea, over anyone in it - a waterline)
  if (!stageDef.ship) return;
  const vb = viewBounds(), sea = STAGE.y + SHIP_SEA.off, L = vb.l - 100, R = vb.r + 100;
  ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#18294a';
  ctx.beginPath(); ctx.moveTo(L, sea + 900);
  for (let x = L; x <= R; x += 24) ctx.lineTo(x, sea - SEA.h(x, time));
  ctx.lineTo(R, sea + 900); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.6; ctx.strokeStyle = 'rgba(200,230,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = L; x <= R; x += 24) ctx.lineTo(x, sea - SEA.h(x, time)); ctx.stroke();
  ctx.restore();
}
function updateFighter(f, inp, dt) {
  if (lanceKin(f) && !f.minion) {                          // LANCE: out of the end of EVERY transformation cutscene with ALL his Z vanishes back
    const cut = !!(f.action && ['ss1Cut', 'ssj2Cut', 'uiTransform', 'sgCut'].includes(f.action.type));
    if (f.lanceInCut && !cut) { f.dodgeCount = 0; f.dodgeRecover = 0; f.airDodges = AIR_DODGES; }
    f.lanceInCut = cut;
  }
  if (f.ground && !(f.action && f.action.type === 'hitstun')) f.lastGroundAt = time;   // (the KO list: a KO counts for the last hitter till they're back on their feet)
  if (f.respawnTimer > 0) {
    if (f.out && !matchOver && !(typeof hb !== 'undefined' && hb && hb.active)) checkMatchEnd();   // (safety net: a KO path that forgot to end the match)
    // OUT of lives, but went out with a FULL ultimate meter and the match is still going: press ULT to come back
    // (CPUs do it by themselves after a moment)
    if (canRevive(f)) {
      f.outT = (f.outT || 0) + dt;
      if (inp.ultTap || (f.controller === 'dummy' && f.outT > REVIVE.cpuDelay)) { reviveFighter(f); return; }
    }
    f.respawnTimer -= dt;
    if (f.respawnTimer <= 0) resetFighter(f, true);
    return;
  }

  fkBurnStep(f);                                                  // (caught in Flame King's FIRE BOLT aura: held there)
  amaBurnStep(f, STEP);
  fkTfStep(f, STEP);                                              // (FLAME KING transformed: his fire aura - and the burn his hits leave)                                           // (AMATERASU: the black flame, eating away at them)
  if (fkBuryStep(f, dt)) return;                                  // (BURIED by Flame King's headbutt: stuck)
  if (f.char === 'COLBY' && !f.minion) scyCloneTick(f, dt);        // (COLBY transformed: his SCYTHE CLONE re-forms if it got knocked out)
  if (f.char === 'COLBY' && !f.minion) colbyMirrorTick(f);         // (COLBY: his MIRROR, while the scythe's on the ground)
  fkAmbient(f, dt);
  if (f.char === 'COLTEN' && f.transformed && coltenMelee(f)) f.meleeAt = time;
  f.lastInp = inp;                                                // (things he controls from afar - e.g. Colby's Thunder Bolt - read it)
  f.jumpBuf  = inp.jumpTap  ? BUFFER : Math.max(0, f.jumpBuf - dt);
  f.dodgeBuf = inp.blockTap ? BUFFER : Math.max(0, f.dodgeBuf - dt);
  if (inp.blockTap) {
    const prev = f.lastBlockTap ?? -99;
    f.blockGap = time - prev;
    // (a CLEAN double tap: neither tap held a direction, and nothing was perfect-blocked since the first one)
    f.blockCleanDbl = !inp.dir && !f.prevBlockDir && !((f.lastParryAt ?? -99) >= prev - 0.05);
    f.prevBlockDir = !!inp.dir; f.lastBlockTap = time;
  }   // (how long since the last press - mashing can't perfect block)
  if (f.char === 'HAILIE' && !f.minion) {                          // HAILIE: double-tap BLOCK = INCORPOREAL (4s); block again = back in
    if (f.phaseT > 0) {
      if (f.damage > (f.phaseDmg ?? f.damage)) f.damage = f.phaseDmg;   // (no damage gets through while she's phased - from ANYTHING)
      if (f.action && ['hitstun', 'grabbed', 'thrown', 'whipped', 'timeStop', 'ultVictim'].includes(f.action.type)) f.action = null;
      f.phaseT -= dt; if (inp.blockTap && f.phaseT < H_PHASE.dur - 0.12) { f.phaseT = 0; f.dodgeBuf = 0; sfx.vanish(0.5); }
    }
    else if (inp.blockTap && f.blockGap < H_PHASE.dbl && f.blockCleanDbl && !(f.action && ['hitstun', 'grabbed', 'thrown', 'ultVictim', 'timeStop'].includes(f.action.type))) {
      f.phaseT = H_PHASE.dur; f.phaseDmg = f.damage; f.shielding = false; f.dodgeBuf = 0; if (f.action && ['spot', 'roll'].includes(f.action.type)) f.action = null;
      ghosts.push({ fig: figureOf(f), life: 0.4, max: 0.4, color: '#b06aff' }); sfx.vanish(1); painTexts.push({ x: f.x, y: f.y - 140, t: 0.5, max: 0.5, text: 'INCORPOREAL', big: false });
    }
  }
  f.dirBuf   = inp.dirTap   ? BUFFER : Math.max(0, f.dirBuf - dt);
  // C-stick flick: remember its direction until the attack actually comes out (it may be buffered)
  if (inp.cFlick) f.cFlick = { ...inp.cFlick, t: C_STICK.buffer };
  else if (inp.atkTap || inp.spcTap) f.cFlick = null;           // a normal button press wins
  else if (f.cFlick && (f.cFlick.t -= dt) <= 0) f.cFlick = null;
  f.atkBuf   = inp.atkTap   ? BUFFER : Math.max(0, f.atkBuf - dt);
  f.spcBuf   = inp.spcTap   ? BUFFER : Math.max(0, f.spcBuf - dt);
  f.grabBuf  = inp.grabTap  ? BUFFER : Math.max(0, (f.grabBuf || 0) - dt);
  if (inp.jumpTap) f.jumpTapT = time;                              // (for short hop attacks: were they pressed together?)
  if (inp.atkTap || inp.spcTap) f.atkTapT = time;
  if (inp.spcTap) f.spcTapT = time;                                // (for catching the rival's thrown weapon)
  if (f.look && f.look.spd) noteStickCircle(f, inp);
  f.ultBuf   = inp.ultTap   ? BUFFER : Math.max(0, (f.ultBuf || 0) - dt);
  tfRefillCheck(f);                                               // (a transformation: Z vanish dots refilled)
  // LANCE + HUNTER: DOUBLE-TAP BLOCK IN THE AIR = FLIGHT (the first tap's Z vanish is cancelled into it, and its dot given back).
  // Flying, double-tap BLOCK again = the AIR DASH straight at them (two per flight).
  // (a CPU Hunter never does: two quick dodges counted as a double tap, so he kept taking off by accident - and you can't attack while flying)
  if (hasFlight(f) && !(f.look.flight && f.controller === 'dummy') && inp.blockTap && !f.ground && f.blockCleanDbl && (f.blockGap ?? 99) < DOUBLE_TAP + 0.05 && !(time - (f.flyTapT ?? -9) < 0.3)) {
    const a = f.action;
    if (!a || a.type === 'air' || a.type === 'land' || a.type === 'kiCharge') {
      f.flyTapT = time; f.dodgeBuf = 0;
      if (a && a.type === 'air') { f.dodgeCount = Math.max(0, (f.dodgeCount || 0) - 1); f.invuln = 0; }
      if (f.flight) {
        if ((f.flight.dashes || 0) >= LANCE_FLIGHT.dashes) {
          if (!f.flight.noDashMsg) { f.flight.noDashMsg = true; painTexts.push({ x: f.x, y: f.y - 140, t: 0.6, max: 0.6, text: 'NO DASHES LEFT', big: false }); }
        } else { const o = nearestFoe(f); f.action = null; f.flyUsed = false; f.flyCD = 0; startFlyDash(f, o ? (Math.sign(o.x - f.x) || f.face) : f.face); }
      } else { f.action = null; if (typeof stopKameCharge === 'function') stopKameCharge(f); startFlight(f); }
    }
  }
  if (f.flight) updateFlight(f, dt);
  if (f.pillarCaught && (f.pillarCaught.t -= dt) <= 0) f.pillarCaught = null;
  if (f.pillarCaught && inp.blockTap && canAirDodge(f) && !f.minion) { pillarEscape(f, inp); return; }   // HUNTER'S L3 PILLAR: Z blinks you out of it (even mid-hitstun)
  const pillarUp = f.action && f.action.type === 'hL3Cut' && f.action.songT > H_L3_CUT.pillar[0] - 0.5 && f.action.songT < H_L3_CUT.pillar[1];   // (HUNTER in his pillar: ROOTED - it can't chase anyone down)
  if ((rootedTf(f) || ninthSummon(f)) && !pillarUp && inp.blockTap && canAirDodge(f)) tfVanish(f, inp);   // (Sevon's Ninth Form wind-up too)   // (transforming: a Z vanish blinks them somewhere better)
  if (f.look && f.look.odm) updateOdm(f, dt, inp);                // Sevon: the ODM hook in flight + the cable
  f.flyCD = Math.max(0, (f.flyCD || 0) - dt);
  if (f.kiMark) { f.kiMark.time -= dt; kiMarkTarget(f); }         // Lance's ki mark wears off
  if (f.kiTpWait && !inp.blockHeld) f.kiTpWait = false;           // (Z let go: the next mark teleport is ready)
  if (f.kaioken) f.damage += kaiokenLv(f).drain * dt;             // Kaioken strain (x1 / x3 / x10 - see KAIOKEN)
  if (f.tc) updateTotalConc(f, dt);                               // Sevon's Total Concentration: strain + flames
  updateBleed(f, dt);                                             // scythe wounds
  updateFkStacks(f, dt);                                          // Flame King's burn stacks
  if (f.cinderT > 0) {                                            // smouldering from one of Aiden's hits: embers rising off them
    f.cinderT -= dt;
    if (Math.random() < dt * 40) cinders(f.x + (Math.random() - 0.5) * 24, f.y - 20 - Math.random() * 60, 1, 20);
  }
  if (f.look && f.look.hype && !f.minion) gainHype(f, dt);
  if (f.look && f.look.hype && !(f.action && f.action.type === 'taunt')) f.hype = Math.max(0, (f.hype || 0) - HYPE.drain * dt);   // Aiden's HYPE slowly drains (not while he's taunting)
  f.hypePulse = Math.max(0, (f.hypePulse || 0) - dt);
  if (f.look && f.look.demonMeter) updateGaze(f, dt);
  if (f.repWarnT > 0) f.repWarnT -= dt;
  if (f.sageCD > 0) f.sageCD = Math.max(0, f.sageCD - dt);       // (Sage Mode's auto dodge coming back)
  if (f.look && (f.look.rage || f.char === 'COLTEN' || f.char === 'OLDMAN') && !f.minion) {   // HUNTER'S FORM ARMOR (one charge every 2s) / COLTEN'S (both back 2s after they're used up)
    const mx = hunterArmorMax(f), form = f.char === 'COLTEN' || f.char === 'OLDMAN' ? (f.transformed ? 1 : 0) : (f.hForm || 0);
    if ((f.hArmorForm || 0) !== form) { f.hArmorForm = form; f.hArmor = mx; f.hArmorT = 0; }   // (a new form / transforming: fully charged; powering down: gone)
    if ((f.hArmor || 0) > mx) f.hArmor = mx;
    if (f.char === 'COLTEN' || f.char === 'OLDMAN') { if (mx > 0 && (f.hArmor || 0) < mx) { f.hArmorT = (f.hArmorT || 0) + dt; if (f.hArmorT >= (f.char === 'OLDMAN' ? OM_ARMOR : COLTEN_ARMOR).refill) { f.hArmor = (f.hArmor || 0) + 1; f.hArmorT = 0; } } }   // (one back every 5s)
    else if ((f.hArmor || 0) < mx) { f.hArmorT = (f.hArmorT || 0) + dt; if (f.hArmorT >= H_FORM_ARMOR.recharge) { f.hArmor = (f.hArmor || 0) + 1; f.hArmorT = 0; } }
  }            // Colbalias's gaze mark wears off
  f.tsCD = Math.max(0, (f.tsCD || 0) - dt);
  f.opening = Math.max(0, (f.opening || 0) - dt);               // the window to punish after a perfect block
  syncKame(f);
  if (f.kiSnd && !(f.action && f.action.type === 'kiCharge')) stopKiChargeSound(f);
  const inUlt = f.action && ['fallSun', 'fsVictim', 'kiBlade', 'kiBladeVictim', 'nightLion', 'lionVictim', 'cruelSun', 'ultStart', 'ultSeq', 'ultBeam', 'flameDragon', 'uiTransform', 'ssj2Cut', 'hL3Cut', 'ss1Cut', 'tsukuyomi', 'hDome', 'tsukuVictim', 'hDomeVictim', 'sgCut', 'sgVictim', 'fxSac', 'fxFrozen', 'leeUlt', 'leeVictim', 'madVictim', 'hGrindCut'].includes(f.action.type);
  if (f.transformed) {                                            // transformed: the meter slowly drains
    if (f.look && f.look.doubleUlt) {                            // Colbalias: only the bar he transformed on drains (same ~14s as anyone's)
      const fl = f.tfFloor || 0;
      if (!inUlt) { f.ult = Math.max(fl, (f.ult || 0) - TRANSFORM.drain / 2 * dt); if (f.ult <= fl) endTransform(f); }
    } else if (!inUlt) {
      f.ult = Math.max(0, (f.ult || 0) - TRANSFORM.drain * dt);
      if (f.ult <= 0) endTransform(f);
    }
  } else f.ult = Math.min(ULT_MAX, (f.ult || 0) + ULT_PASSIVE * dt);   // +1% every 2 seconds

  f.anim += dt;
  f.cloneCD = Math.max(0, (f.cloneCD || 0) - dt); f.sealT = Math.max(0, (f.sealT || 0) - dt); if (f.ground) f.shotAir = 0;
  if (f.look && f.look.smoke && f.respawnTimer <= 0 && Math.random() < dt * 5) {   // cigarette smoke drifting up
    particles.push({ x: f.x + f.face * 22, y: f.y - 100 * (f.look.scale || 1), vx: (Math.random() - 0.5) * 20 - f.vx * 0.1, vy: -40 - Math.random() * 30,
                     life: 0.9, max: 0.9, size: 2, color: Math.random() < 0.5 ? '#9a9aa2' : '#c8c8cf', type: 'bit', grav: -30 });
  }
  if (f.revenge > 0) {                                            // BLAZE MODE: he's on fire until the timer runs out
    f.revengeT -= dt;
    if (f.revengeT <= 0) f.revenge = 0;
    if (Math.random() < dt * 45) burst(f.x + (Math.random() - 0.5) * 40, f.y - Math.random() * 100, FIRE, 1, Math.PI / 2, 0.5, 160, { grav: -320 });
  }
  f.invuln = Math.max(0, f.invuln - dt);
  f.squash = approach(f.squash, 0, dt * 6);
  f.dropTimer = Math.max(0, f.dropTimer - dt);
  f.dodgeCool = Math.max(0, f.dodgeCool - dt);
  if (f.aetherCD > 0) f.aetherCD -= dt;                          // (Colby's Reaper's Aether cooldown)
  f.comboTimer = Math.max(0, (f.comboTimer || 0) - dt);
  f.slide = Math.max(0, f.slide - dt);
  f.dodgedFlash = Math.max(0, f.dodgedFlash - dt);
  f.blockedFlash = Math.max(0, f.blockedFlash - dt);
  f.hitFlash = Math.max(0, f.hitFlash - dt);
  f.parryFlash = Math.max(0, f.parryFlash - dt);
  if (f.flip > 0) { f.flip += dt / FLIP_TIME; if (f.flip >= 1) f.flip = 0; }
  f.runPhase += dt * (10 + Math.abs(f.vx) / 45);

  if (f.ground && f.swapBonus) f.swapBonus = 0;               // (the Demon's Gaze swap bonus: gone once you're back on the stage)
  const dodging = f.action && ['spot', 'roll', 'air'].includes(f.action.type);
  // Blue dodge dots only refill while you're on the ground (so you can't vanish forever in the air)
  const spamming = (f.repCount || 0) >= MOVE_REPEAT.from && time - (f.repAt ?? -9) < MOVE_REPEAT.hold;   // (still SPAMMING the same move: the dots it cost DON'T come back - every spam takes one more)
  if (!dodging && !spamming && f.dodgeCount > 0 && (f.ground || f.halo > 0 || unstoppable(f))) {   // (and through a transformation, wherever they are)
    f.dodgeRecover -= dt;
    if (f.dodgeRecover <= 0) { f.dodgeCount = Math.max(0, f.dodgeCount - 1); f.dodgeRecover = f.dodgeCount > airDodgeMax(f) ? DODGE_RECOVER_TIRED : DODGE_RECOVER; }
  }
  if (!f.shielding) f.shieldHP = Math.min(SHIELD_MAX, f.shieldHP + SHIELD_REGEN * dt);

  // After-image trail when moving fast (the colored "smear" from the animation)
  const spd = Math.hypot(f.vx, f.vy);
  f.trailT -= dt;
  if (spd > 750 && f.trailT <= 0 && !(f.action && ['spot', 'roll', 'air'].includes(f.action.type))) {
    f.trailT = 0.03;
    ghosts.push({ fig: figureOf(f), life: 0.2, max: 0.2, color: bodyColorOf(f) });
  }
  if (spd > 700 && Math.random() < dt * 30) {
    particles.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y - 20 - Math.random() * 60,
      vx: -f.vx * 0.15, vy: -f.vy * 0.15, ax: f.vx, ay: f.vy, life: 0.18, max: 0.18, type: 'streak' });
  }

  // Respawn platform
  if (f.halo > 0) {
    f.halo -= dt;
    if (inp.dir || f.jumpBuf || f.dodgeBuf || inp.down || f.atkBuf || f.spcBuf || f.halo <= 0) f.halo = 0;
    else { f.vx = f.vy = 0; f.ground = true; return; }
  }

  f.prevShield = f.shielding;
  f.shielding = false;
  if (f.action) stepAction(f, inp, dt);
  else freeControl(f, inp, dt);
  if (f.action && f.action.type !== 'land') f.running = false;     // attacking, dodging, getting hit... ends the run
  if (f.action || !f.ground) f.crouching = false;                  // (crouching only while standing free on the ground)

  // Short hop: let go of jump early to jump lower.
  if (!inp.jumpHeld && f.canCutJump && f.vy < 0) { f.vy *= 0.5; f.canCutJump = false; }
  if (f.vy >= 0) f.canCutJump = false;

  // Gravity
  const a = f.action;
  const floating = (f.fkBurn && !f.ground) || (a && (a.type === 'amaterasu' || a.type === 'madCb' || a.type === 'madVictim')) || (f.flight && !(a && a.type === 'hitstun')) || (a && (a.type === 'fallSun' || a.type === 'fsVictim' || a.type === 'kiBlade' || a.type === 'kiBladeVictim' || a.type === 'nightLion' || a.type === 'lionVictim' || a.type === 'cruelSun' || a.type === 'sunFrozen' || a.type === 'hakai' || a.type === 'hakaiVictim' || a.type === 'rgVictim' || a.type === 'omKameCb' || a.type === 'rgEcho' || (a.type === 'reaperGod' && a.ph !== 'fly'))) || a && ((a.type === 'air' && a.t < a.floatTime) || a.type === 'clash' || a.type === 'grabbed' || a.type === 'thrown' || a.type === 'whipped' ||
    (a.type === 'attack' && a.move.floatWhile && a.move.floatWhile(f, a)) ||
    a.type === 'flydash' || a.type === 'ultBeam' || a.type === 'flameDragon' || a.type === 'uiTransform' || a.type === 'ssj2Cut' || a.type === 'hL3Cut' || a.type === 'ss1Cut' || a.type === 'tsukuyomi' || a.type === 'tsukuVictim' || a.type === 'hDome' || a.type === 'hDomeVictim' || a.type === 'sgCut' || a.type === 'sgVictim' || a.type === 'sgWait' || a.type === 'fxSac' || a.type === 'fxFrozen' || a.type === 'leeUlt' || a.type === 'leeVictim' || a.type === 'hGrindCut' || a.type === 'shipUlt' || a.type === 'broadside' || a.type === 'kiBarrage' || a.type === 'impaled' || a.type === 'ledge' || a.type === 'gazeSwap' || a.type === 'swapped' || (a.type === 'hitstun' && a.crit) || a.type === 'timeStop' ||
    (a.type === 'hitstun' && (a.impaled || a.hang || (a.flat && a.t < a.flat))) ||
    (a.type === 'timeStop' && a.bind) ||                                    // held in Lance's God Bind   // skewered on the Red Chidori / launched dead flat (Hundred Clone Rush)
    a.type === 'odmReel' || a.type === 'odmSpin' || a.type === 'odmLedge' ||   // Sevon flying on his ODM gear
    (a.type === 'attack' && a.phase === 'active' && a.move.hover && !f.ground) ||      // Shuriken Kick holds its height
    (a.type === 'attack' && a.phase === 'active' && (a.move.rapid || a.move.beam) && !f.ground));   // hovers while firing ki
  const vyAir = f.vy;
  if (!floating) {
    const inHitstun = a && a.type === 'hitstun';
    // Softer gravity right at the top of a jump: a short "hang" so aerial timing is the same every jump
    const apex = !inHitstun && Math.abs(f.vy) < APEX_BAND ? APEX_GRAVITY : 1;
    const legHang = f.legFloat > 0 && f.vy > -260 ? 0.22 : 1;            // (Colten's LEG SLAM: they hang at the top of the bounce)
    if (f.legFloat > 0) f.legFloat = f.ground ? 0 : f.legFloat - dt;
    f.vy += GRAVITY * (inHitstun ? HITSTUN_GRAVITY : apex) * legHang * dt;
    // No fast fall: pressing down in the air never pulls you toward the floor, so you can go
    // off the side of the stage and spike people with down air without falling to your death.
    if (!inHitstun && !(a && a.type === 'attack' && (a.move.heavenAxe || a.move.fastFall))) f.vy = Math.min(f.vy, MAX_FALL);   // (Heaven's Axe falls faster than normal)
    // Down-air spike: you hang in the air while the spike is out, so you can reach people below the ledge and still get back
    if (a && a.type === 'attack' && a.air && a.move.spike && !a.move.fastFall && a.phase !== 'end') f.vy = Math.min(f.vy, SPIKE_HANG);   // (not a full-send dive)
  }

  shipWater(f, inp, dt, vyAir);                                            // (the PIRATE SHIP's sea)
  const wasGround = f.ground;
  const prevFeet = f.y;
  if (inMadScene(f)) { f.grassT = 0; return; }                 // (Colbalias's comeback: scripted, far off the stage - nothing on it can move them)
  const vyBefore = f.vy;

  // Move X vs the solid stage
  const prevX = f.x;
  f.x += f.vx * dt;
  const hw0 = f.w / 2, holes = stageHoles(), hl = holes.find(h => prevX - hw0 >= h[0] - 0.5 && prevX + hw0 <= h[1] + 0.5) || null;   // (the opening they were in, if any)
  if (holes.length && f.rampOn) {}                                   // (walking a TUNNEL's ramp: the floor's edge over it never shoves you - big fighters just duck under it)
  else if (hl && f.vx !== 0 && f.y > STAGE.y + 30 && f.y - f.h < STAGE.y + STAGE.h &&
      (f.x - hw0 < hl[0] || f.x + hw0 > hl[1])) { f.x = clamp(f.x, hl[0] + hw0, hl[1] - hw0); f.vx = 0; }   // (down the SHAFT: its walls)
  else if (f.vx !== 0 && overlapsStage(f)) {
    // pushed back out the side they came in from - or, if they were already inside the block (e.g. right at a
    // corner), out the NEAREST side. (It used to go by which way they were moving, so moving right just inside the
    // RIGHT edge threw them all the way over to the LEFT ledge.)
    const L = STAGE.x - f.w / 2, R = STAGE.x + STAGE.w + f.w / 2;
    if ((stageDef.pit || wideFloor() || f.y - STAGE.y < 30) && prevX > L && prevX < R) {
      // (only just INSIDE the top of the floor - or on a stage with no sides to fall off: THE PIT / the walk-off stage -
      //  they're popped UP onto it. Shoving them out the side threw them off the end - or, on those stages, BELOW the floor.)
      f.y = STAGE.y; if (f.vy > 0) f.vy = 0; f.ground = true;
    } else {
      if (prevX <= L) f.x = L;
      else if (prevX >= R) f.x = R;
      else f.x = (f.x - L < R - f.x) ? L : R;
      f.vx = 0;
    }
  }

  // Move Y
  f.y += f.vy * dt;
  f.ground = false;
  f.onPlatform = null;
  const overX = f.x + f.w / 2 > STAGE.x && f.x - f.w / 2 < STAGE.x + STAGE.w && !inStageHole(f);   // (not over the SHAFT, if the stage has one)
  if (overX && f.vy >= 0 && prevFeet <= STAGE.y + 1 && f.y >= STAGE.y) { f.y = STAGE.y; f.vy = 0; f.ground = true; }   // (the whole path checked - even a huge spike can't skip through the floor in one frame)
  else if (overlapsStage(f)) {
    if (f.vy >= 0 && prevFeet <= STAGE.y + 1) { f.y = STAGE.y; f.vy = 0; f.ground = true; }
    else if (f.vy < 0 && !stageDef.pit && !wideFloor()) { f.y = STAGE.y + STAGE.h + f.h; f.vy = 0; }
  }
  // THE PIT and the walk-off stage: the floor covers the whole place - there's no "under the stage" there, so anyone who ever
  // ends up below the floor line (any move, any speed) is put straight back on top of it instead of falling forever
  if ((stageDef.pit || wideFloor()) && overX && f.y > STAGE.y) { f.y = STAGE.y; if (f.vy > 0) f.vy = 0; f.ground = true; }
  if (stageDef.ring) ringBoxSides(f, prevX, prevFeet);
  if (stageDef.boxes) stageBoxSides(f, prevX, prevFeet, wasGround);         // (the CASTLE's keep: a solid block standing on the floor)
  if (stageDef.tourney && f.y >= grassY() && f.vy >= 0) { f.y = grassY(); f.vy = 0; f.ground = true; f.onPlatform = null; }   // THE MARTIAL ARENA's grass: a real floor
  // THE ARENA's walls, out past the crowd: nobody walks (or jumps) out of the building - only someone LAUNCHED goes through
  // (LAUNCHED out past a wall = OUT: if the hitstun runs out before they reach the KO line, they're not snapped back inside -
  //  they keep going out the side and are KO'd. Only someone who never got LAUNCHED out there - a teleport, a walk - is held.)
  if (stageDef.arena) {
    const outside = f.x < stageL() || f.x > stageR(), launched = f.action && f.action.type === 'hitstun';
    if (outside && launched) f.launchedOut = true;
    else if (!outside) f.launchedOut = false;
    if (outside && !launched) {
      if (f.launchedOut) { f.x = f.x < stageL() ? BLAST.left - 20 : BLAST.right + 20; }   // (out through the crowd: the KO below takes them)
      else { const x = clamp(f.x, stageL(), stageR()); f.x = x; f.vx = 0; }
    }
  }              // THE RING's apron: a solid wall from the floor up to the mat
  if (!f.ground && f.vy >= 0) {
    for (const pl of PLATFORMS) {
      if (pl.ramp) continue;                                       // (RAMPS: see stageBoxSides)
      if (f.dropTimer > 0 && !pl.solid) continue;
      if (prevFeet <= pl.y + 1 && f.y >= pl.y && f.x > pl.x - 6 && f.x < pl.x + pl.w + 6) {
        if (inp.down && !wasGround && !f.action && !pl.solid) continue;
        f.y = pl.y; f.vy = 0; f.ground = true; f.onPlatform = pl;
        break;
      }
    }
  }

  if (f.ground && f.action && f.action.type === 'roll') {
    const s = f.onPlatform || STAGE;
    f.x = clamp(f.x, s.x + 6, s.x + s.w - 6);
  }

  f.ledgeCD = Math.max(0, (f.ledgeCD || 0) - dt);
  if (!f.ground) tryLedgeGrab(f, inp);                     // LEDGE GRAB: caught the corner of the stage
  if (f.ground) {
    f.airJumps = AIR_JUMPS;
    f.airDodges = AIR_DODGES;
    f.upSpecialUsed = false; f.omFlipTp = false;
    f.ledgeUsed = false;                                   // (ledge invincibility is back)
    if (!wasGround) {
      f.squash = 0.35; dust(f.x, f.y, 10, 1.3); f.flip = 0;
      const act = f.action;
      if (act && act.type === 'air') {                         // wavedash
        f.action = null;
        f.vx = clamp(f.vx, -RUN_SPEED * 1.6, RUN_SPEED * 1.6);
        f.slide = 0.2;
        dust(f.x, f.y, 10, 2);
      } else if (act && act.type === 'hitstun') {
        if (vyBefore > 1100) {                                 // slammed into the ground: bounce
          f.vy = -vyBefore * 0.45; f.ground = false; f.y -= 2;
          shake = Math.max(shake, 8);
          burst(f.x, f.y, ['#cdb79a', '#b4b4bb'], 12, Math.PI / 2, 1.2, 300);
        } else if (!act.locked) f.action = null;                // (EWGF-locked targets stay stunned on landing)
      } else if (act && act.type === 'attack' && act.air && (act.move.airHover || act.move.omCounter || act.move.chargeShot && (act.charging || act.phase === 'startup'))) {   // (the Old Man's counter: the stance carries on when he lands)
        //    // air Kamehameha: keep it going on the ground
        act.air = false;
      } else if (act && act.type === 'attack' && act.air && act.move.slamLand) {   // Heaven's Axe hits the floor: shockwave
        if (act.move.onLand) act.move.onLand(f, act);         // (Sevon's Flame Dive: the eruption)
        shake = Math.max(shake, 16); dust(f.x - 30, f.y, 14, 2.4); dust(f.x + 30, f.y, 14, 2.4); ring(f.x, f.y);
        cracks.push({ x: f.x, y: f.y, life: 3, max: 3, seed: Math.random() * 1000, size: 1.2 }); sfx.slam();
        f.action = { type: 'land', t: 0, dur: act.move.landLag || 0.2 };
      } else if (act && act.type === 'attack' && act.air) {    // landing during an aerial
        f.action = { type: 'land', t: 0, dur: (act.move.landLag || 0.06) + (act.move.whiffLag && act.hit.size === 0 ? act.move.whiffLag : 0) };
      }
    }
    if (Math.abs(f.vx) > 300 && Math.random() < dt * 10) dust(f.x - f.face * 10, f.y, 1, 0.4);
  }

  if (rootedTf(f) && f.action.rootX !== undefined) { f.x = f.action.rootX; f.y = f.action.rootY; f.vx = f.vy = 0; }   // (transforming: nothing moves them)
  if (stageDef.pit) pitWalls(f, dt);                    // THE PIT: the walls (and wall bounces)
  // Blast zones - and on the MARTIAL ARENA, touching the grass (RING OUT)
  if (onGrass(f)) {                                     // ON THE GRASS: the countdown (back up on the ring to stop it)
    const g0 = f.grassT || 0; f.grassT = g0 + dt;
    if (!f.minion && (g0 === 0 || Math.ceil(TOURNEY.grace - g0) !== Math.ceil(TOURNEY.grace - f.grassT)) && f.grassT < TOURNEY.grace)
      painTexts.push({ x: f.x, y: f.y - 150, t: 0.8, max: 0.8, text: 'RING OUT IN ' + Math.ceil(TOURNEY.grace - f.grassT) + '...', big: true });
  } else f.grassT = 0;
  if (stageDef.chamber) chamberWrap(f);                  // (TIME CHAMBER: the sides are linked - out one side, in the other)
  else if (wideFloor() && f.controller === 'dummy' && !f.minion) cpuEdgeStop(f, dt);   // (a CPU never takes itself out past a KO line - see aiStayIn)
  const ringOut = ringedOut(f);
  if (ringOut && !f.minion && !f.ringOutShown) {
    f.ringOutShown = true;
    painTexts.push({ x: f.x, y: grassY() - 150, t: 1.2, max: 1.2, text: 'RING OUT!', big: true, ult: true });
    dust(f.x, grassY(), 18, 2.4); shake = Math.max(shake, 12); sfx.slam();
  }
  if (!ringOut) f.ringOutShown = false;
  if (ringOut || f.x < BLAST.left || f.x > BLAST.right || f.y > BLAST.bottom || f.y < (stageDef.pit ? PIT.top : BLAST.top)) {
    if (f.minion) { killMinion(f, true); return; }      // a clone knocked off the stage just vanishes (no stock)
    if (f.action && (f.action.type === 'madVictim' || f.action.type === 'madCb')) return;   // (Colbalias's hellfire dimension goes on past the blast lines - it's all scripted)
    if (f.action && (['sunFrozen', 'sgCut', 'sgVictim', 'sgWait', 'fxSac', 'fxFrozen', 'leeUlt', 'leeVictim', 'madVictim', 'hGrindCut', 'omKameCb', 'madCb'].includes(f.action.type) || (f.action.type === 'whipped' && f.action.holder && f.action.holder.action && f.action.holder.action.type === 'hGrindCut'))) { f.x = clamp(f.x, BLAST.left + 40, BLAST.right - 40); f.y = clamp(f.y, BLAST.top + 40, BLAST.bottom - 40); return; }   // (in Lance's comeback: it holds them)
    if (sceneHeld(f)) { f.x = clamp(f.x, BLAST.left + 40, BLAST.right - 40); f.y = clamp(f.y, BLAST.top + 40, BLAST.bottom - 40); f.grassT = 0; return; }   // (Lance's Night Lion: nobody goes out till it's over)
    if (f.action && f.action.type === 'hL3Cut' && f.action.comeback) { f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y); f.grassT = 0; return; }   // (Hunter, mid-comeback: can't go out again)
    // COMEBACKS (Colby's Primary Lotus, Lance's Super Saiyan God): ONLY if you're knocked out WITH A FULL ULT METER - and only
    // once a match. Any stock, however you went out. It spends the meter.
    const cbReady = (f.ult || 0) >= ULT_MAX && !f.out;
    if (f.char === 'COLBY' && !f.lotusUsed && cbReady) {   // COLBY: PRIMARY LOTUS
      f.ult = 0;
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq'].includes(o.action.type))) {
        f.lotusUsed = true; f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, lotus: true }; return;
      }
      startLotusComeback(f); return;
    }
    if (f.char === 'FLAMEKING' && !f.fsUsed && cbReady && fsFoe(f, f.lastHitBy)) {   // FLAME KING: FALLING SUN
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'shipUlt', 'ultSeq', 'mzUlt', 'omKameCb', 'cruelSun', 'kiBlade', 'nightLion', 'reaperGod', 'hakai', 'cOnePunch', 'fallSun'].includes(o.action.type))) {
        f.ult = 0; f.fsUsed = true; f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, fs: true }; return;
      }
      startFallingSun(f); return;
    }
    if (f.char === 'HAILIE' && !f.hcbUsed && cbReady) {          // HAILIE: through a portal with a FULL RASENGAN
      f.ult = 0;
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq'].includes(o.action.type))) {
        f.hcbUsed = true; f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, hailie: true }; return;
      }
      startHailieComeback(f); return;
    }
    if (f.char === 'COLTEN' && !f.sunCbUsed && cbReady && f.stocks === 1) {   // COLTEN: on his LAST stock, with a FULL meter - THE SUN ("Who decided that?"): back on the stage, and it launches like nothing else
      f.ult = 0; f.sunCbUsed = true;
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq', 'mzUlt', 'cruelSun'].includes(o.action.type))) {
        f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, sun: true }; return;
      }
      startSunComeback(f); return;
    }
    if (f.char === 'AIDEN' && !f.heelCbUsed && cbReady && (!isFinite(f.stocks) || f.stocks <= 2)) {   // AIDEN: on one of his LAST TWO stocks - CAGE MATCH: PIRATE SHIP SLAM
      f.ult = 0; f.heelCbUsed = true;
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq', 'mzUlt', 'omKameCb', 'cruelSun'].includes(o.action.type))) {
        f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, heel: true }; return;
      }
      startHeelComeback(f); return;
    }
    if (f.char === 'SEVON') f.ultPower = 1;                       // (the COMEBACK isn't an ULT BALL ultimate)
    if (f.char === 'SEVON' && !f.mzUsed && cbReady && f.stocks === 1) {   // SEVON: on his LAST stock - the SAMURAI MEGAZORD, then back on the stage
      f.ult = 0; f.mzUsed = true;
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq', 'mzUlt'].includes(o.action.type))) {
        f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, mz: true }; return;
      }
      startMegazord(f, true); return;
    }
    if (hL3Ready(f) && !f.out && f.stocks <= 2) {                   // HUNTER: on one of his LAST TWO stocks, with a full ULT meter (any form) or a full RAGE meter in LEGENDARY - LEGENDARY SUPER SAIYAN 3
      if (!hL3Rage(f)) f.ult = 0;                                   // (it spends the ult meter - unless the rage paid for it)
      f.l3From = f.hForm || 0;                                      // (the form he grows out of)
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq', 'mzUlt', 'omKameCb', 'cruelSun'].includes(o.action.type))) {
        f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, hL3: true }; return;
      }
      startHunterL3Comeback(f); return;
    }
    if (f.char === 'OLDMAN' && !f.omCbUsed && cbReady && f.stocks === 1) {   // THE OLD MAN: on his LAST stock - MAX POWER KAMEHAMEHA
      f.ult = 0; f.omCbUsed = true;
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq', 'mzUlt', 'omKameCb'].includes(o.action.type))) {
        f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, om: true }; return;
      }
      startOmComeback(f); return;
    }
    if (f.char === 'COLBALIAS' && !f.minion && !f.madCbUsed && (f.ult || 0) >= ULT_MAX / 2 && !f.out && f.stocks === 1) {   // COLBALIAS: on his LAST stock - TENGAI SHINSEI (two giant meteors) - ONE full bar (half his meter) is enough
      f.ult = Math.max(0, f.ult - ULT_MAX / 2); f.madCbUsed = true;   // (it spends that one bar: the other's kept)
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'sgCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq', 'mzUlt', 'omKameCb', 'cruelSun'].includes(o.action.type))) {
        f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0, mad: true }; return;
      }
      startMadComeback(f); return;
    }
    const st0 = gameOptions.stocks > 0 ? gameOptions.stocks : Infinity, lanceStock = !isFinite(f.stocks) || !isFinite(st0) || f.stocks === st0 - 1 || f.stocks === 1;
    if (f.char === 'LANCE' && !f.sgUsed && cbReady && lanceStock) {   // LANCE: SUPER SAIYAN GOD - only on his SECOND or LAST stock
      f.ult = 0;
      if (ult || fighters.some(o => o !== f && o.action && ['tsukuyomi', 'hDome', 'fxSac', 'leeUlt', 'hGrindCut', 'flameDragon', 'fallSun', 'shipUlt', 'ultSeq'].includes(o.action.type))) {
        // (someone's ultimate is still playing: he's HELD at the edge - untouchable - and it starts the moment that's over)
        f.sgUsed = true; f.x = clamp(f.x, BLAST.left + 160, BLAST.right - 160); f.y = clamp(f.y, BLAST.top + 160, STAGE.y + 260);
        f.vx = f.vy = 0; f.action = { type: 'sgWait', t: 0 }; return;
      }
      startSsgCut(f); return;
    }
    creditKO(f);                                        // (the end screen's KO list)
    f.kos++; f.swapBonus = 0;                           // (a KO ends the Demon's Gaze swap bonus too)
    f.cshot = 0; stopShotCharge(f);                     // (a stored Hellfire Shot is lost on a KO)
    shake = 16;
    sfx.ko(); heelSay(f, 'ko');                         // (Captain Heel cries out as he's launched)
    const vb = viewBounds();                         // KO blast at the edge of what the camera sees
    const kx = clamp(f.x, vb.l + 10, vb.r - 10), ky = clamp(f.y - 40, vb.t + 10, vb.b - 10);
    koFlashes.push({ x: kx, y: ky, t: 0.6, color: f.color });
    burst(kx, ky, [f.color, '#ffffff', '#ffd23f'], 40, Math.atan2(-(cam.y - ky), cam.x - kx), 0.5, 900, { grav: 200 });
    f.respawnTimer = 1.0;
    // STOCKS: lose a life. Out of lives = out of the match (never respawns).
    if (isFinite(f.stocks)) {
      f.stocks--;
      if (f.stocks <= 0) { f.out = true; f.respawnTimer = Infinity; checkMatchEnd(); }
    }
    endTransform(f, true);                              // KO'd = you lose your transformation (Lance: his whole form ladder)
    f.kaioken = false;                                  // ...and Kaioken
    endTotalConc(f);                                    // ...and Total Concentration
    resetWeapons(f);                                    // ...and every weapon goes back to its owner (his own to him)
    f.action = null;
  }
}

// ---------------- LEDGE GRAB (everyone) ----------------
// Falling (or recovering) past either corner of the main stage = you GRAB THE LEDGE and hang there by your hands.
// Grabbing it gives you your air jumps and your recovery back, and a moment of invincibility (only once until you
// touch the ground again). While hanging:
//   toward the stage = climb up            jump / up = ledge jump (a high jump up off it)
//   attack (J / K)   = climb-up attack      block / dodge = ledge roll onto the stage
//   down / away      = let go               (you also let go by yourself after LEDGE.maxHang seconds)
const LEDGE = { reachX: 64, reachIn: 8, top: 4, bottom: 150, invuln: 0.5, maxHang: 4, regrab: 0.45, climb: 0.22, roll: 0.3 };
function canGrabLedge(f, inp) {
  if (f.minion || f.respawnTimer > 0 || (f.ledgeCD || 0) > 0 || inp.down) return false;
  const a = f.action;
  if (!a) return true;
  if (a.type === 'air' || a.type === 'flyRecover') return true;
  if (a.type === 'attack' && a.move.aether) return !!a.ae && a.ae.phase === 'fall';   // Reaper's Aether: only on the way down
  if (a.type === 'attack') return a.key === 'upRanged' || a.phase === 'end';      // during a recovery move, or as an aerial ends
  return false;
}
function tryLedgeGrab(f, inp) {
  if (stageDef.pit || stageDef.tourney) return;                   // (THE PIT: no ledges - just walls. THE MARTIAL ARENA: no hanging off the ring - hit the grass and you're out)
  if (f.ground || f.vy < -300 && !(f.action && f.action.key === 'upRanged')) return;
  if (!canGrabLedge(f, inp)) return;
  for (const side of [-1, 1]) {                                   // -1 = the left corner, +1 = the right corner
    const ex = side < 0 ? STAGE.x : STAGE.x + STAGE.w;
    const out = (f.x - ex) * side;                                // how far OUTSIDE the edge they are
    if (out < -LEDGE.reachIn || out > LEDGE.reachX) continue;
    if (f.y < STAGE.y + LEDGE.top || f.y > STAGE.y + LEDGE.bottom) continue;
    if (fighters.some(o => o !== f && o.action && o.action.type === 'ledge' && o.action.side === side)) continue;   // someone's already on it
    const fresh = !f.ledgeUsed;                                   // invincible only on the first grab since touching the ground
    f.ledgeUsed = true;
    f.action = { type: 'ledge', t: 0, side, ex, phase: 'hang', heldUp: !!inp.up };   // (still holding up from the recovery: doesn't count)
    f.face = -side; f.vx = f.vy = 0;
    f.airJumps = AIR_JUMPS; f.airDodges = AIR_DODGES; f.upSpecialUsed = false; f.flyUsed = false; f.omFlipTp = false;   // (omFlipTp: the Old Man's up-air teleport, once a jump)
    if (fresh) f.invuln = Math.max(f.invuln || 0, LEDGE.invuln);
    f.shielding = false;
    dust(ex, STAGE.y, 4, 0.6); sfx.grab();
    return;
  }
}
const ledgeHang = (f, a) => { f.x = a.ex + a.side * (f.w / 2 + 3); f.y = STAGE.y + hurtH(f) - 14; f.vx = f.vy = 0; f.ground = false; };
function stepLedge(f, a, inp, dt) {
  const toward = -a.side;                                         // the direction of the stage
  if (a.phase === 'hang') {
    ledgeHang(f, a);
    a.pose = pose({ lean: 0.05 * Math.sin(a.t * 3), legA: [0.15 + 0.05 * Math.sin(a.t * 2), 0.15], legB: [-0.05, 0.25], armA: [3.0, 0.1], armB: [2.85, 0.15] });   // hanging by both hands
    const cpu = f.controller === 'dummy';
    if (a.t < 0.1) return;                                        // (a beat before you can act, so it doesn't happen by accident)
    let act = null;
    if (cpu) act = a.t > 0.3 ? (Math.floor(f.x + time * 7) % 3 === 0 ? 'jump' : 'climb') : null;   // CPUs climb up or ledge-jump
    else if (inp.jumpTap || (inp.up && !a.heldUp)) act = 'jump';
    else if (inp.atkTap || inp.spcTap) act = 'attack';
    else if (inp.blockTap) act = 'roll';
    else if (inp.down || inp.dir === -toward) act = 'drop';
    else if (inp.dir === toward) act = 'climb';
    if (a.t >= LEDGE.maxHang) act = 'drop';
    if (!act) { if (!inp.up) a.heldUp = false; return; }
    if (act === 'drop') { f.action = null; f.ledgeCD = LEDGE.regrab; f.vy = 100; return; }
    if (act === 'jump') {
      f.action = null; f.ledgeCD = LEDGE.regrab; f.ground = false;
      f.y = STAGE.y - 4; f.x = a.ex + a.side * 4; f.vy = -f.stats.jumpVel * 1.02; f.vx = toward * 160;
      dust(a.ex, STAGE.y, 6, 1); sfx.whoosh(false);
      return;
    }
    a.phase = act; a.t = 0; a.x0 = f.x; a.y0 = f.y;
    a.btn = inp.atkTap ? 'atk' : 'spc';
    return;
  }
  // climbing up onto the stage (normal climb / attack / roll all start the same way)
  const k = clamp(a.t / LEDGE.climb, 0, 1);
  const standX = a.ex + toward * 22;
  f.x = lerp(a.x0, standX, k); f.y = lerp(a.y0, STAGE.y, k) - Math.sin(k * Math.PI) * 26; f.vx = f.vy = 0;
  f.face = toward;
  a.pose = pose({ lean: 0.5, bob: -14, legA: [1.2, 1.8], legB: [0.4, 1.2], armA: [1.2, -0.8], armB: [0.8, -1.2] });   // hauling himself up
  if (k < 1) return;
  f.y = STAGE.y; f.ground = true; f.onPlatform = null; f.vx = 0;
  const phase = a.phase;
  f.action = null;
  if (phase === 'attack') startAttack(f, { ...emptyInput(), dir: toward }, a.btn || 'atk');           // climb-up attack
  else if (phase === 'roll') { startDodge(f, toward, false, false); }                               // ledge roll inward
}

// THE RING (wrestling arena): its sides are a solid wall from the arena floor up to the mat. Someone just under the lip
// (a step up) is popped onto it; anyone lower is stopped at the apron. (Nobody ends up inside the box.)
function ringBoxSides(f, prevX, prevFeet) {
  const top = ringTop(), hw = f.w / 2, L = ringL() - hw, R = ringR() + hw;
  if (f.y <= top + 0.5 || f.x <= L || f.x >= R) return;            // above the mat, or not over the ring
  if (prevFeet <= top + 0.5 || f.y - top < 18) { f.y = top; if (f.vy > 0) f.vy = 0; f.ground = true; f.onPlatform = PLATFORMS.find(q => q.ringBox) || null; return; }
  if (prevX <= L) f.x = L; else if (prevX >= R) f.x = R; else f.x = (f.x - L < R - f.x) ? L : R;
  const stunned = f.action && f.action.type === 'hitstun';
  if (stunned && Math.abs(f.vx) > 300) { f.vx = -f.vx * 0.4; shake = Math.max(shake, 5); dust(f.x, f.y - 30, 6, 1.2); } else f.vx = 0;   // (knocked into the apron: bounces off)
}
// a SOLID BLOCK standing on the main floor (a platform with box: true - its top is where you stand, its sides are walls)
// - or hanging free (block: true, with its own h: top, sides AND underside are all solid)
// RAMPS: the slope's height at x (clamped to its ends) - and the ramp right under (x, feet), within `above` px of it
const rampY = (pl, x) => pl.ramp[0] + (clamp(x, pl.x, pl.x + pl.w) - pl.x) * (pl.ramp[1] - pl.ramp[0]) / pl.w;
function rampAt(x, feet, above = 30) {
  for (const pl of PLATFORMS) if (pl.ramp && x >= pl.x && x <= pl.x + pl.w) { const d = rampY(pl, x) - feet; if (d >= -4 && d <= above) return pl; }
  return null;
}
// a grounded attack on a ramp aims ALONG the slope: a hitbox out in front is lowered (downhill) / raised (uphill) with the ground
// under it - so someone standing a little way down the slope isn't under every swing
function rampTilt(f, hx) {
  const a = f.action; if (!a || (a.air && !(a.move && a.move.hover))) return 0;
  const pl = f.rampOn || rampAt(f.x, f.y, 40); if (!pl) return 0;
  return rampY(pl, hx) - rampY(pl, f.x);
}
function stageBoxSides(f, prevX, prevFeet, wasGround) {
  const hw = f.w / 2;
  // a RAMP (ramp: [top y at its left end, y at its right end]): a sloped floor you walk up and down. While you're walking on
  // it you stick to it (so walking down it doesn't turn into lots of little falls); jump and you leave it.
  let onRamp = false;
  { const a = f.action;                                           // a move that HOVERS low over the ground (Lance's side J) holds its height
    if (a && a.type === 'attack' && a.move && a.move.hover && a.phase === 'active' && !f.ground && f.vy >= 0) {   //  over the SLOPE, not dead level (downhill it flew
      const r0 = rampAt(prevX, prevFeet, 70), r1 = r0 && rampAt(f.x, f.y, 90);           //  clean over them; uphill it 'landed' and stopped)
      if (r0 && r1 === r0) { if (a.rampGap === undefined) a.rampGap = Math.max(4, rampY(r0, prevX) - prevFeet); f.y = rampY(r0, f.x) - a.rampGap; }   // (a set height: pushes don't add up)
    } }
  for (const pl of PLATFORMS) {
    if (!pl.ramp || f.vy < 0) continue;
    const [y0, y1] = pl.ramp;
    const lip = pl.noLip ? 0 : hw - 1;                           // (noLip: its high end meets a block, not a floor's edge)
    if (f.x < pl.x + (y0 < y1 ? lip : 0) || f.x > pl.x + pl.w - (y1 < y0 ? lip : 0)) continue;   // (at its HIGH end it takes over the moment you're off the floor's lip)
    const m = (y1 - y0) / pl.w, sy = y0 + (f.x - pl.x) * m;
    const offEdge = f.vy < 160 && f.y <= sy && sy - f.y <= 12 && !(f.action && f.action.type === 'hitstun');   // (just stepped off a block onto its downhill: no little fall)
    const sticky = (wasGround || offEdge) && Math.abs(f.y - sy) <= 26;   // (walking on it - or walking onto it off the floor. NOT just 'was on it':
                                                                 //  a move that lifts you a little off it - a lunge, a hover - was being
                                                                 //  snapped back down, which counted as LANDING and cancelled the attack)
    if (sticky || (f.y >= sy && prevFeet <= sy + 2 + Math.abs(f.x - prevX) * Math.abs(m))) {
      f.y = sy; f.vy = 0; f.ground = true; f.onPlatform = pl; f.rampOn = pl; onRamp = true; break;
    }
  }
  if (!onRamp) f.rampOn = null;
  for (const pl of PLATFORMS) {
    if (!pl.box && !pl.block) continue;
    const top = pl.y, bot = pl.block ? pl.y + pl.h : STAGE.y, L = pl.x - hw, R = pl.x + pl.w + hw;   // (a BLOCK hangs free: it has an underside too)
    if (f.y <= top + 0.5 || f.x <= L || f.x >= R || f.y - f.h >= bot) continue;   // above it, beside it, or below it
    if (prevFeet <= top + 0.5 || f.y - top < 18) { f.y = top; if (f.vy > 0) f.vy = 0; f.ground = true; f.onPlatform = pl; continue; }
    if (pl.block && prevFeet - f.h >= bot - 1) {                  // (jumped up into its underside: bonk - knocked up into it: bounce back down off it)
      f.y = bot + f.h;
      if (f.action && f.action.type === 'hitstun' && f.vy < -300) { f.vy = -f.vy * 0.45; shake = Math.max(shake, 6); dust(f.x, f.y - f.h, 8, 1.2); }
      else if (f.vy < 0) f.vy = 0;
      continue;
    }
    if (prevX <= L) f.x = L; else if (prevX >= R) f.x = R; else f.x = (f.x - L < R - f.x) ? L : R;
    const stunned = f.action && f.action.type === 'hitstun';
    if (stunned && Math.abs(f.vx) > 300) { f.vx = -f.vx * 0.4; shake = Math.max(shake, 5); dust(f.x, f.y - 30, 6, 1.2); } else f.vx = 0;   // (knocked into the wall: bounces off it)
  }
}
function overlapsStage(f) {
  return f.x + f.w / 2 > STAGE.x && f.x - f.w / 2 < STAGE.x + STAGE.w &&
         f.y > STAGE.y && f.y - f.h < STAGE.y + STAGE.h && !inStageHole(f);
}
// OPENINGS straight down through the main floor (SKY SANCTUM: the ways down to the dungeon). stageDef.holes = [[x0, x1], ...]
// (stage coords - before scaling, unless the stage is laid out absolute). Anyone wholly over one falls straight through;
// anyone half over it is still on the lip.
function stageHoles() {
  const H = stageDef && stageDef.holes; if (!H) return [];
  if (stageDef.absolute) return H;
  const k = stageDef.scale || 1, cx = STAGE_HOME.x + STAGE_HOME.w / 2;
  return H.map(h => [cx + (h[0] - cx) * k, cx + (h[1] - cx) * k]);
}
function inStageHole(f) { const hw = f.w / 2; return stageHoles().some(h => f.x - hw >= h[0] - 0.5 && f.x + hw <= h[1] + 0.5); }


// ...and so is everything THROWN or SHOT: out one side, in the other, still going (a shot gets CHAMBER_LAPS times through before it
// fades). Beams come round too - see updateBeam / drawBeam. (Sevon's Flame Dragon doesn't: he's riding it.)
const CHAMBER_LAPS = 3;
function chamberWrapShots() {
  const L = CHAMBER.l, R = CHAMBER.r, wrap = s => {
    if (s.x >= L && s.x <= R) return false;
    const x0 = s.x, d = s.x < L ? R - L : L - R;
    s.x += d;
    if (s.ox !== undefined) s.ox += d;                             // (the Destructo Disc comes back the way it went: through the side again)
    if (s.trail) s.trail.length = 0;
    for (const x of [x0, s.x]) burst(x, s.y, ['#ffffff', '#bfe6ff', '#ffe28a'], 7, 0, Math.PI, 240, { grav: 0 });
    return true;
  };
  for (const s of projectiles) {
    if (s.kind === 'beam' || s.kind === 'dragon' || s.kind === 'fkBurn' || s.kind === 'fkArc' || s.phase === 'hold' || s.clash || s.stuck || s.scyProxy || !Number.isFinite(s.x)) continue;
    if (wrap(s) && (s.laps = (s.laps || 0) + 1) > CHAMBER_LAPS) s.life = 0;
  }
  for (const s of scythes) if (s.state === 'fly' || s.state === 'hover' || s.state === 'fall') wrap(s);
}
// TIME CHAMBER: the left and right edges are LINKED - go out one side and you come back in the other, still flying the same
// way (the void just goes on and on). There are no side KOs here: the only way out is UP (or down, if you somehow get under).
function chamberWrap(f) {
  const L = CHAMBER.l, R = CHAMBER.r;
  if (f.x >= L && f.x <= R) return;
  const ox = f.x, oy = f.y;
  f.x = f.x < L ? R - (L - f.x) : L + (f.x - R);
  // (the camera comes through with them if everyone's now over this side - the void looks the same either way - so a fight
  //  that crosses the seam together never leaves the screen; otherwise it pulls out to show both sides as usual)
  const rest = fighters.filter(o => o !== f && o.respawnTimer <= 0 && !o.minion);
  if (!f.minion && rest.every(o => Math.abs(o.x - f.x) < 700)) cam.x += f.x - ox;
  for (const [x, y] of [[ox, oy], [f.x, f.y]]) {            // (a shimmer where they left and where they came in)
    ring(x, y - 50); burst(x, y - 50, ['#ffffff', '#bfe6ff', '#ffe28a'], 14, 0, Math.PI, 320, { grav: 0 });
  }
}
