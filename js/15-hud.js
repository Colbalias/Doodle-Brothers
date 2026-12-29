// ---------------- HUD (drawn at full resolution with a pixel font) ----------------
function text(str, x, y, size, color, align = 'left', outline = true) {
  if (sketch) {                               // handwritten in pen
    sctx.font = `${Math.round(size * 1.75)}px "Patrick Hand", cursive`;
    sctx.textAlign = align;
    sctx.fillStyle = sketchColor(color);
    sctx.fillText(str, x, y);
    return;
  }
  sctx.font = hudFont(size);
  sctx.textAlign = align;
  if (!pixelMode) {                           // the MARKER: a fat black outline + a drop shadow, like the logo
    if (outline) {
      sctx.lineJoin = 'round'; sctx.lineWidth = Math.max(3, size * 0.45); sctx.strokeStyle = '#0e0c0c';
      sctx.fillStyle = '#0e0c0c'; sctx.fillText(str, x + 2, y + 3); sctx.strokeText(str, x + 2, y + 3); sctx.strokeText(str, x, y);
    }
    sctx.fillStyle = color; sctx.fillText(str, x, y);
    return;
  }
  if (outline) { sctx.fillStyle = '#0e0c0c'; sctx.fillText(str, x + 3, y + 3); }
  sctx.fillStyle = color;
  sctx.fillText(str, x, y);
}

// Ultimate overlays: activation banner, cutscene letterbox, "REAPED." and the fade out
function drawUltHUD() {
  // (the big "ULTIMATE / TRANSFORM / RAGE" title banners are gone - they sat on screen too long)
  if (ult && ult.phase === 'cutscene') {
    const ct = ult.t;
    // Letterbox bars slide in
    const bar = 92 * Math.min(1, ct / 0.35);
    sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);
    // "REAPED." fades in
    if (ct > 2.0) {
      sctx.save();
      sctx.globalAlpha = Math.min(1, (ct - 2.0) / 0.4);
      text('REAPED.', W / 2, H - 30, 26, '#d63a2a', 'center');
      sctx.restore();
    }
    // Fade to black at the end, then the fight resumes
    if (ct > CUT_TIME - 0.6) {
      sctx.fillStyle = `rgba(0,0,0,${Math.min(1, (ct - (CUT_TIME - 0.6)) / 0.45)})`;
      sctx.fillRect(-OX, -OY, SW, SH);
    }
  }
}

const hudK = () => REAL_FIGHTERS > 4 ? Math.min(0.8, (W - 30) / (REAL_FIGHTERS * 250 - 40)) : 1;   // (5-8 fighters: the damage cards shrink to fit)
const hudCardX = i => W / 2 - (REAL_FIGHTERS * 250 - 40) * hudK() / 2 + i * 250 * hudK();   // left edge of player i's damage card
// the button THIS player really presses for an action, from their own controls preset + device (keyboard, controller, GameCube).
// '' = nobody here presses it (a CPU, or someone on another computer online) or it's not set to anything.
function hudBtn(f, act) {
  let dev = f.controller, B = f.binds || bindings;
  if (dev === 'net') { const p = players[fighterPool.indexOf(f)]; if (!p || p.remote || p.cpu) return ''; dev = p.dev; B = profileOf(p.profile); }   // (online: our own seats still know their device)
  const show = l => { const two = l.slice(0, 2).join('/'); return two.length > 7 ? l[0] : two; };   // (two buttons if they're short; long names would run into the next card)
  if (dev === 'keyboard') return show((B.keys[act] || []).map(keyName));
  if (!dev || !dev.startsWith('pad')) return '';
  const gc = padIsGC(+dev.slice(3));
  return show(((gc ? B.gcPad : B.pad)[act] || []).map(n => padBtnName(n, gc)));
}
const hudBtnTag = (f, act) => { const b = hudBtn(f, act); return b ? '  [' + b + ']' : ''; };
function drawHUD() {
  if (ult && ult.phase === 'cutscene') { drawUltHUD(); return; }   // cinematic: hide the HUD
  { const fsF = fighters.find(f => f.action && f.action.type === 'fallSun'); if (fsF) { if (fsF.action.freeze) { drawFallingSunSky(fsF); return; } drawFallingSunFlash(fsF); } }   // Flame King's Falling Sun: the SKY
  { const mzF = fighters.find(f => f.action && f.action.type === 'mzUlt' && (f.action.ph === 'cockpit' || f.action.ph === 'kanji')); if (mzF) { drawMegazordCockpit(mzF); return; } }
  { const rgF = fighters.find(f => f.action && f.action.type === 'reaperGod' && f.action.freeze); if (rgF) { drawReaperGodScreen(rgF); return; } }   // Colby's God of Combat: its screen shots (no HUD while it plays)   // Sevon's Megazord: THE COCKPIT, five boxes
  if (ult && ult.def.deck && ult.t >= DT_.warp * 0.5) {             // the pirate ship: letterbox, the play-by-play, the white flashes
    const U = ult;
    if (U.scene) {
      const bar = 64;
      sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);
      if (U.caption) {
        const big = /SNAP|NUCLEAR/.test(U.caption);
        text(U.caption, W / 2, H - 22, big ? 22 : 14, big ? '#ffd23f' : '#ffffff', 'center');
      }
    }
    if (U.white > 0) { sctx.fillStyle = `rgba(255,255,255,${clamp(U.white, 0, 1)})`; sctx.fillRect(-OX, -OY, SW, SH); }
    if (ultBanner) drawUltHUD();
    return;
  }
  // TRANSFORMATIONS play out during the fight: their screen effects are drawn LIGHT (no letterbox) and the HUD stays up
  for (const tf of fighters) {
    const ty = tf.action && tf.action.type;
    const cb = ty === 'sgCut' || (ty === 'leeUlt' && tf.action.comeback);   // (the COMEBACKS too)
    if (ty !== 'hL3Cut' && ty !== 'ss1Cut' && ty !== 'ssj2Cut' && ty !== 'uiTransform' && !cb) continue;
    liveCutDraw = true; sctx.save(); sctx.globalAlpha = (ty === 'hL3Cut' && !tf.action.l2) ? 1 : cb ? 0.4 : 0.2;   // (kept light: the fight has to stay easy to see)
    if (ty === 'sgCut') drawSsgCut(tf); else if (ty === 'leeUlt') drawLeeCut(tf);
    else if (ty === 'hL3Cut') { if (tf.action.l2) drawHunterL2Cut(tf); else drawHunterL3Cut(tf); }
    else if (ty === 'ss1Cut') drawSs1Cut(tf);
    else if (ty === 'ssj2Cut') {                                     // (Super Saiyan 2, live: HE powers up where he is - the lava tear is in the
      const T2 = tf.action.songT, C2 = SSJ2_CUT;                     //  stage's BACKGROUND (see drawSsj2Backdrop) - here just the burst's flash)
      if (T2 >= C2.burst && T2 < C2.burst + 0.5) { sctx.globalAlpha = 0.55 * (1 - (T2 - C2.burst) / 0.5); sctx.fillStyle = '#ffffff'; sctx.fillRect(-OX, -OY, SW, SH); }
    }
    sctx.restore(); if (ty === 'uiTransform') drawUiBubble();
    liveCutDraw = false;
  }
  const fxF = fighters.find(f => f.action && f.action.type === 'fxSac');
  if (fxF) { drawFxSac(fxF); return; }                               // Lance's Final Explosion - the sacrifice
  const grF = fighters.find(f => f.action && f.action.type === 'hGrindCut');
  if (grF) { drawHGrindCut(grF); if (ultBanner) drawUltHUD(); return; }   // Hunter's Glacier Grind
  const leeF = fighters.find(f => f.action && f.action.type === 'leeUlt' && !f.action.comeback);
  if (leeF) { drawLeeCut(leeF); if (ultBanner) drawUltHUD(); return; }   // Colby's Primary Lotus
  const amaF = fighters.find(f => f.action && f.action.type === 'amaterasu' && f.action.freeze);
  if (amaF) { drawAmaCut(amaF); if (ultBanner) drawUltHUD(); return; }   // Flame King's Amaterasu: the eye
  const domF = fighters.find(f => f.action && f.action.type === 'hDome' && f.action.freeze && !f.action.stage);
  if (domF) { drawHailieDome(domF); return; }                        // Hailie's Hall of Portals (its own scene: nothing of the HUD over it)
  const tsuF = fighters.find(f => f.action && f.action.type === 'tsukuyomi');
  if (tsuF) { drawTsukuyomi(tsuF); if (ultBanner) drawUltHUD(); return; }   // Colbalias's Tsukuyomi: the sharingan, then the genjutsu world
   // Lance's Super Saiyan moment: the blue + the golden beams                       // Hunter's Legendary 3 cutscene: letterbox + the green glow

  if (ult && ult.def.rush && ult.phase === 'talk') {                // Lance's line: cinematic bars + the line as a subtitle
    const k = Math.min(1, ult.t / 0.25), bar = 70 * k;
    sctx.fillStyle = '#000'; sctx.fillRect(-OX, -OY, SW, bar + OY); sctx.fillRect(-OX, H - bar, SW, bar + OY);
    const words = ult.t < RUSH.talk * 0.55 ? 'OK THEN...' : 'OK THEN... GUESS IT\'S MY TURN.';
    if (ult.t > 0.3) text(words, W / 2, H - 28, 14, '#ffd23f', 'center');
    return;
  }
  drawBroadsideHud();                                               // Captain Heel's Broadside Barrage: shots + time left
  // Damage cards (just the two players - not Colbalias's clones)
  fighters.slice(0, REAL_FIGHTERS).forEach((f, i) => {
    const x = hudCardX(i), y = H - 96 + OY + 78 * (1 - hudK());   // (2-6 cards, centered - on the screen's real bottom edge, whatever its shape)
    sctx.save(); sctx.translate(x, y); sctx.scale(hudK(), hudK()); sctx.translate(-x, -y);
    if (sketch) {
      // Sticky note, slightly crooked, with a pen-colored stripe
      sctx.save();
      sctx.translate(x + 105, y + 39); sctx.rotate(i ? 0.025 : -0.02); sctx.translate(-(x + 105), -(y + 39));
      sctx.fillStyle = 'rgba(0,0,0,0.12)'; sctx.fillRect(x + 4, y + 5, 210, 78);
      sctx.fillStyle = '#fff1a3'; sctx.fillRect(x, y, 210, 78);
      sctx.fillStyle = inkOf(f); sctx.fillRect(x + 6, y + 8, 4, 62);
      sctx.restore();
    } else {
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(x, y, 210, 78);
      sctx.fillStyle = '#26211f'; sctx.fillRect(x + 3, y + 3, 204, 72);
      if (matchTeams && f.team !== undefined) { sctx.fillStyle = TEAM_COLORS[f.team].main; sctx.fillRect(x, y - 5, 210, 5); }   // team stripe
      sctx.fillStyle = f.color;   sctx.fillRect(x + 3, y + 3, 12, 72);
    }
    const tag = f.name + ' ' + charName(f.broly ? 'BROLY' : f.char);
    text(tag, x + 26, y + 24, tag.length > 16 ? 6 : tag.length > 12 ? 8 : 10, '#ffffff', 'left', false);
    text('KO ' + f.kos, x + 196, y + 24, 9, '#8f8f98', 'right', false);
    const devTag = f.controller === 'keyboard' ? 'KEYBOARD' : f.controller && f.controller.startsWith('pad') ? (padIsGC(+f.controller.slice(3)) ? 'GC PAD ' + (+f.controller.slice(3) + 1) : padLabel(+f.controller.slice(3), 'PAD')) : 'CPU';
    if (!gameOptions.cleanHud) text(devTag, x + 196, y + 40, 7, '#806b5a', 'right', false);       // which device controls this fighter
    if (f.look && f.look.timeStop) {                      // Colby's TIME meter (lengthens his Time Stop)
      const tm = clamp((f.timeMeter || 0) / 100, 0, 1);
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(x + 110, y + 30, 90, 6);
      sctx.fillStyle = (f.tsCD || 0) > 0 ? '#56493f' : TIME_STOP.color; sctx.fillRect(x + 111, y + 31, 88 * tm, 4);
      text('TIME', x + 106, y + 37, 6, TIME_STOP.color, 'right', false);
    }
    if (f.look && f.look.hype) {                          // Aiden's HYPE meter (fill it by taunting; it drains)
      const hk = hypeK(f), full = hk >= 1, flash = full && Math.floor(performance.now() / 200) % 2, glow = (f.hypePulse || 0) > 0;
      if (glow) { sctx.fillStyle = 'rgba(255,138,26,0.45)'; sctx.fillRect(x + 106, y + 26, 98, 14); }   // glows while it fills
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(x + 110, y + 30, 90, 6);
      sctx.fillStyle = flash || (glow && Math.floor(performance.now() / 70) % 2) ? '#ffffff' : HYPE.color; sctx.fillRect(x + 111, y + 31, 88 * hk, 4);
      text('HYPE', x + 106, y + 37, 6, HYPE.color, 'right', false);
    }
    if (f.look && f.look.rage && !f.minion) {             // Hunter's RAGE meter (and the form he's in)
      const max = (f.hForm || 0) >= HUNTER_FORMS.length - 1, rk = max ? 1 : clamp((f.rage || 0) / HUNTER_RAGE.max, 0, 1);
      const FC = HUNTER_FORMS[f.hForm || 0], flash = (max || hL3Rage(f)) && Math.floor(performance.now() / 200) % 2;   // (flashing = full: his comeback's ready / he's Legendary 3)
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(x + 110, y + 30, 90, 6);
      sctx.fillStyle = flash ? '#ffffff' : (f.hForm ? FC.aura : HUNTER_RAGE.color); sctx.fillRect(x + 111, y + 31, 88 * rk, 4);
      text('RAGE', x + 106, y + 37, 6, HUNTER_RAGE.color, 'right', false);
      if (f.hForm) text(FC.short, x + 196, y + 54, 8, FC.aura, 'right', false);
    }
    if (f.kaioken) text(kaiokenLv(f).name, x + 196, y + 54, 8, Math.floor(performance.now() / 250) % 2 ? KAIOKEN.color : '#ff8a3c', 'right', false);
    if (f.tc) text('TOTAL CONC.', x + 196, y + 54, 8, Math.floor(performance.now() / 250) % 2 ? TC.color : '#ffd23f', 'right', false);
    else if (f.look && f.look.totalConc && f.damage >= TC.maxEnter) text('TOO HURT FOR T.C.', x + 196, y + 54, 8, '#8f8f98', 'right', false);
    if (f.look && f.look.demonMeter) {                     // Colbalias's DEMON meter: each letter lights up as it fills
      const lit = Math.floor((f.demon || 0) / 20), full = (f.demon || 0) >= 100;
      const flash = full && Math.floor(performance.now() / 180) % 2;
      DEMON_METER.letters.split('').forEach((ch, k) => {
        text(ch, x + 122 + k * 15, y + 40, 9, k < lit ? (flash ? '#ffffff' : DEMON_METER.color) : '#3a2a2a', 'center', false);
      });
    }
    const heat = Math.min(1, f.damage / 150);
    const col = heat < 0.33 ? '#ffffff' : heat < 0.66 ? '#f0a818' : heat < 0.9 ? '#d63a2a' : '#7e1c1c';
    const jitter = f.hitFlash > 0 ? (Math.random() - 0.5) * 8 : 0;
    if (f.out && canRevive(f)) {                        // went out with a full meter: they can come back
      const blink = Math.floor(performance.now() / 250) % 2;
      text('OUT', x + 26, y + 64, 26, '#56493f');
      text('ULT = REVIVE', x + 100, y + 66, 9, blink ? '#ffd23f' : '#ffffff', 'left', false);
    }
    else if (f.out) text('OUT', x + 26, y + 64, 26, '#56493f');
    else text(Math.floor(f.damage) + '%', x + 26 + jitter, y + 64 + jitter, 26, f.respawnTimer > 0 ? '#56493f' : col);
    // STOCKS: little head icons for each life left (or "x N" when there are lots)
    if (isFinite(f.stocks)) {
      const n = Math.max(0, f.stocks);
      if (n <= 5) for (let s = 0; s < n; s++) {
        sctx.fillStyle = '#0e0c0c'; sctx.beginPath(); sctx.arc(x + 196 - s * 15, y + 60, 6, 0, Math.PI * 2); sctx.fill();
        sctx.fillStyle = f.color; sctx.beginPath(); sctx.arc(x + 196 - s * 15, y + 60, 5, 0, Math.PI * 2); sctx.fill();
      } else {
        sctx.fillStyle = f.color; sctx.beginPath(); sctx.arc(x + 150, y + 60, 5, 0, Math.PI * 2); sctx.fill();
        text('x' + n, x + 160, y + 65, 10, '#ffffff', 'left', false);
      }
    }
    // Ultimate meter under the card
    const um = clamp((f.ult || 0) / ULT_MAX, 0, 1), full = um >= 1;
    const flash = full && Math.floor(performance.now() / 120) % 2 === 0;
    sctx.fillStyle = sketch ? 'rgba(0,0,0,0.25)' : '#0e0c0c'; sctx.fillRect(x, y + 80, 210, 10);
    if (f.transformed) {                                   // transformed: golden bar draining, I = ultimate
      const blink = Math.floor(performance.now() / 200) % 2 === 0;
      sctx.fillStyle = blink ? '#ffd23f' : '#fff3a8';
      sctx.fillRect(x + 2, y + 82, 206 * um, 6);
      if (!(f.look && f.look.doubleUlt)) text('TRANSFORMED' + hudBtnTag(f, 'ult') + ' ULTIMATE ' + Math.round(50 + 50 * um) + '%', x + 105, y - 8, 9, '#ffd23f', 'center');
    } else {
      sctx.fillStyle = full ? (flash ? '#ffffff' : '#ffd23f') : (sketch ? inkOf(f) : f.energy);
      sctx.fillRect(x + 2, y + 82, 206 * um, 6);
      if (full && !f.out && !(f.look && f.look.doubleUlt)) text('TRANSFORM READY' + hudBtnTag(f, 'ult'), x + 105, y - 8, 9, flash ? '#ffffff' : '#ffd23f', 'center');
    }
    if (f.look && f.look.doubleUlt) {                      // COLBALIAS: TWO ult bars - a notch at the half, and each filled half glows
      for (let b = 0; b < 2; b++) if (um >= (b + 1) / 2) {
        sctx.fillStyle = flash ? '#ffffff' : '#ff2a2a'; sctx.fillRect(x + 2 + b * 103, y + 80, 103, 2);
      }
      // the DIVIDER between charge 1 and charge 2: a bold white line sticking out above and below the bar
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(x + 101, y + 70, 9, 21);
      sctx.fillStyle = sketch ? '#333333' : '#ffffff'; sctx.fillRect(x + 104, y + 70, 3, 21);
      // a diamond for each charge, sitting on top of its half of the bar: lit = ready
      for (let b = 0; b < 2; b++) {
        const lit = um >= (b + 1) / 2, cx = x + 52 + b * 104, cy = y + 74;
        sctx.fillStyle = '#0e0c0c'; sctx.beginPath(); sctx.moveTo(cx, cy - 6); sctx.lineTo(cx + 6, cy); sctx.lineTo(cx, cy + 6); sctx.lineTo(cx - 6, cy); sctx.closePath(); sctx.fill();
        sctx.fillStyle = lit ? (flash ? '#ffffff' : '#ff2a2a') : (sketch ? 'rgba(0,0,0,0.25)' : '#4a1c1c');
        sctx.beginPath(); sctx.moveTo(cx, cy - 4); sctx.lineTo(cx + 4, cy); sctx.lineTo(cx, cy + 4); sctx.lineTo(cx - 4, cy); sctx.closePath(); sctx.fill();
      }
      if (f.out) { /* (nothing) */ }
      else if (f.transformed) {
        const left = clamp(((f.ult || 0) - (f.tfFloor || 0)) / (ULT_MAX / 2), 0, 1);
        text('TRANSFORMED' + hudBtnTag(f, 'ult') + ' ULTIMATE ' + Math.round(50 + 50 * left) + '%' + ((f.tfFloor || 0) > 0 ? '  (+1 BAR)' : ''), x + 105, y - 8, 9, '#ffd23f', 'center');
      } else if (um >= 0.5) text('TRANSFORM READY' + hudBtnTag(f, 'ult') + (um >= 1 ? '  x2' : ''), x + 105, y - 8, 9, flash ? '#ffffff' : '#ffd23f', 'center');
    }
    sctx.restore();
  });

  // Controls (all of this disappears with the CLEAN SCREEN option / C)
  if ((gameOptions.cleanHud && !sandbox) || !SHOW_FIGHT_TEXT) { /* clean screen: no demo/debug text at all */ }
  else if (showControls) {
    const kn = a => keyName(bindings.keys[a][0]);       // shows YOUR current key bindings
    const lines = [
      `MOVE ${kn('left')}/${kn('right')}   JUMP ${kn('jump')}   ${kn('down')} DROP THROUGH PLATFORM`,
      `${kn('attack')} PHYSICAL   ${kn('special')} RANGED   +DIRECTION = NEW MOVE   (XBOX: A / B)`,
      `HOLD ${kn('attack')}/${kn('special')} TO CHARGE (SMASH + RANGED)`,
      `${kn('shield')} BLOCK   +DIRECTION = DODGE  (5 AIR DODGES)   (XBOX: RT / LT)`,
      `${kn('grab')} GRAB (BEATS SHIELDS)  THEN DIRECTION = THROW   (XBOX: RB)    ESC / MENU = PAUSE`,
      `T CANNONS:${cannon.on ? 'ON' : 'OFF'}  B CPU:${DUMMY_MODES[dummyMode]}  H HITBOXES`,
      `G BLOOD:${gore ? 'ON' : 'OFF'}  P STYLE:${artStyle}  R RESET  C HIDE`,
      `V P1 CHARACTER:${fighters[0].char}   N CPU CHARACTER:${fighters[1].char}`,
      `1 CLASH DEMO   2 PERFECT BLOCK DEMO   M SLOW-MO:${timeScale < 1 ? 'ON' : 'OFF'}   O SOUND:${soundOn ? 'ON' : 'OFF'}`,
      `${kn('ult')} TRANSFORM (BAR FULL), ${kn('ult')} AGAIN WHILE TRANSFORMED = ULTIMATE (XBOX: LB)   3 ULTIMATE DEMO   4 BEAM CANNON DEMO`,
    ].concat(sandbox ? ['SANDBOX:  F FILL EVERY METER   0 EVERYONE TO 0%   8 NEXT STAGE   7 NEXT FIGHTER   INFINITE LIVES   ESC TO LEAVE'] : []);
    const top = sketch ? 92 : 26;               // sketch: start below the spiral binding, inside the margin
    lines.forEach((l, i) => text(l, sketch ? 92 : 16, top + i * (sketch ? 24 : 18), 9, '#b4b4bb'));
  } else {
    text('C CONTROLS', sketch ? 92 : 16, sketch ? 92 : 26, 9, '#8f8f98');
  }

  for (const f of fighters) {
    if (f.respawnTimer > 0 || f.minion || brAboard(f)) continue;   // (Captain Heel out on his ship: nothing over the empty spot he left)
    // Where this fighter is on screen (the camera moves and zooms)
    if (clashIsLight(f.action)) continue;                // (mid-clash he's a beam of light: no name tag hopping round after him)
    const S = toScreen(f.x, f.y), sx = Math.round(S.x), sy = Math.round(S.y), fh = f.h * cam.z;
    // Name tag
    const tx = sx, ty = Math.round(sy - fh - 26);
    text(f.name, tx, ty, 9, sketch ? inkOf(f) : f.color, 'center');
    sctx.fillStyle = sketch ? inkOf(f) : f.color;
    sctx.fillRect(tx - 6, ty + 6, 12, 3); sctx.fillRect(tx - 3, ty + 9, 6, 3);

    // Off-screen marker
    if (f.action && (f.action.type === 'fsVictim' || (f.action.type === 'fallSun' && f.action.songT > FSUN.t.up))) continue;   // (Falling Sun: the fire in the sky shows where they are)
    if (f.action && (f.action.type === 'leeVictim' || inMadScene(f) || (f.action.type === 'leeUlt' && f.action.victim))) continue;   // (Colby's comeback: it's kept on the screen - the bubbles only got in its way)
    if (sx < 0 || sx > W || sy - fh < 0 || sy > H) drawOffscreenBubble(f, sx, sy - fh / 2);

    if (f.dodgeCount > 0 || !f.ground) {             // always shown in the air: your Z vanishes left
      // (SPAMMING a move spends his Z VANISHES, even on the ground: show THAT count while it does - Hunter has 3, not the 6 ground dodges)
      const spamDots = f.repWarnT > 0 || ((f.repCount || 0) >= MOVE_REPEAT.from && time - (f.repPaidAt ?? -9) < MOVE_REPEAT.hold + DODGE_RECOVER * airDodgeMax(f));
      const dots = f.ground && !spamDots ? dodgeFree(f) : airDodgeMax(f);   // 4 dodges on the ground, 5 Z vanishes in the air (Colbalias: 6 / 7)
      for (let i = 0; i < dots; i++) {
        sctx.fillStyle = i < dots - f.dodgeCount ? '#a8ecff' : '#56493f';
        sctx.fillRect(sx - (dots * 9 - 3) / 2 + i * 9, sy + 16, 6, 6);   // centered row of dots
      }
      if (f.dodgeCount > dodgeFree(f) && SHOW_FIGHT_TEXT) text('TIRED x' + Math.min(FATIGUE_MAX, f.dodgeCount - dodgeFree(f)), sx, sy + 40, 8, '#c27a12', 'center');
    }
    if (f.shieldHP < SHIELD_MAX) {
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(sx - 27, sy + 4, 54, 9);
      sctx.fillStyle = f.shieldHP < 30 ? '#d63a2a' : '#cdb79a';
      sctx.fillRect(sx - 24, sy + 7, 48 * Math.max(0, f.shieldHP) / SHIELD_MAX, 3);
    }
    const a = f.action;
    if (a && a.type === 'attack' && a.phase === 'charge') {
      const c = clamp(a.charge / MAX_CHARGE, 0, 1);
      sctx.fillStyle = '#0e0c0c'; sctx.fillRect(sx - 27, ty - 30, 54, 9);
      if (a.move.sweetSpot) {
        // SWEET SPOT bar: green zone = release here for max power with no penalty, red = overcharged
        const [s0, s1] = a.move.sweetSpot;
        sctx.fillStyle = 'rgba(123,224,138,0.35)'; sctx.fillRect(sx - 24 + 48 * s0, ty - 29, 48 * (s1 - s0), 7);
        sctx.fillStyle = 'rgba(214,58,42,0.35)'; sctx.fillRect(sx - 24 + 48 * s1, ty - 29, 48 * (1 - s1), 7);
        const inSweet = c >= s0 && c <= s1, over = c > s1;
        sctx.fillStyle = inSweet ? (Math.floor(performance.now() / 60) % 2 ? '#7be08a' : '#ffffff') : over ? '#d63a2a' : f.energy;
        sctx.fillRect(sx - 24, ty - 27, 48 * c, 3);
        if (inSweet && SHOW_FIGHT_TEXT) text('NOW!', sx, ty - 36, 9, '#7be08a', 'center');
        else if (over && SHOW_FIGHT_TEXT) text('TOO MUCH!', sx, ty - 36, 8, '#d63a2a', 'center');
      } else {
        sctx.fillStyle = c >= 0.98 ? '#ffffff' : f.energy;
        sctx.fillRect(sx - 24, ty - 27, 48 * c, 3);
      }
      if (a.move.overcharge && a.charge > MAX_CHARGE) {         // overcharge: a second, gold/red bar fills on top + the %
        const o = clamp((a.charge - MAX_CHARGE) / OVERCHARGE_TIME, 0, 1);
        const blink = Math.floor(performance.now() / 80) % 2 === 0;
        sctx.fillStyle = o >= 1 ? (blink ? '#ffffff' : '#d63a2a') : '#ffd23f';
        sctx.fillRect(sx - 24, ty - 27, 48 * o, 3);
        if (SHOW_FIGHT_TEXT) text(Math.round(100 + 100 * o) + '%', sx, ty - 36, 9, o >= 1 ? '#ff5a3c' : '#ffd23f', 'center');
      }
    }
    const pop = (t, label, color) => {
      if (t > 0 && SHOW_FIGHT_TEXT) text(label, sx, Math.round(sy - fh - 46 - (0.35 - t) * 40), 11, color, 'center');
    };
    pop(f.dodgedFlash, 'DODGED!', '#a8ecff');
    pop(f.blockedFlash, 'BLOCKED!', '#cdb79a');
    if (f.parryFlash > 0 && SHOW_FIGHT_TEXT) {
      const k = f.parryFlash / 0.6;
      text('PERFECT!', sx, Math.round(sy - fh - 50 - (1 - k) * 30), 13 + k * 3, '#ffd23f', 'center');
    }
    if (a && a.type === 'parried' && SHOW_FIGHT_TEXT) { const q = toScreen(f.x - f.face * 26, f.y - f.h - 4); text('?!', q.x, q.y, 12, '#ffd23f', 'center'); }
    if (a && a.type === 'dizzy' && SHOW_FIGHT_TEXT) text('SHIELD BREAK!', sx, Math.round(sy - fh - 46), 10, '#ffd23f', 'center');
    if (a && a.type === 'grabbed' && SHOW_FIGHT_TEXT) text('MASH!', sx, Math.round(sy - fh - 46 + (a.shake > 0 ? -3 : 0)), 10, '#ffffff', 'center');
  }

  if (SHOW_FIGHT_TEXT && (fighters.some(f => f.respawnTimer > 0.5 && !f.out) || (matchOver && matchOver.t < 0.5))) text('KO!', W / 2, H / 2 - 60, 48, '#ffffff', 'center');
  drawUltHUD();
  // STOCK MATCH: "GAME!" when only one fighter is left
  if (matchOver) {
    const k = Math.min(1, matchOver.t * 3);
    text('GAME!', W / 2, H / 2 - 20, Math.round(40 + 40 * k), Math.floor(matchOver.t * 10) % 2 ? '#ffd23f' : '#ffffff', 'center');
  }
  if (demo && !ult && !gameOptions.cleanHud && SHOW_FIGHT_TEXT) text(demo.kind === 'clash' ? 'DEMO: CLASH  (slow motion)' : demo.kind === 'ult' ? 'DEMO: ULTIMATE' :
                         demo.kind === 'broly' ? 'DEMO: LANCE DOWN THROW - SPECIAL BEAM CANNON  (half speed)' : 'DEMO: PERFECT BLOCK + COUNTER  (slow motion)',
                 W / 2, 150, 12, '#ffffff', 'center');
  drawHunterBallHUD();                                          // (HUNTER BALL: the rally count)
  if (hudToast) {
    hudToast.t -= 1 / 60;
    if (hudToast.t <= 0) hudToast = null;
    else if (SHOW_FIGHT_TEXT) text(hudToast.text, W / 2, 110, 11, '#a8ecff', 'center');
  }
  if (xray && xray.t > 0 && xray.v.respawnTimer <= 0) {            // "RIBS BROKEN!" over the x-rayed fighter
    const k = 1 - xray.t / xray.max, S = toScreen(xray.v.x, xray.v.y - xray.v.h - 30);
    const wob = (Math.random() - 0.5) * 6 * (1 - k);
    text('X-RAY', S.x, S.y - 30, 9, '#a8ecff', 'center');
    text(BONE_LABEL[xray.bone] || 'BONE BROKEN!', S.x + wob, S.y, Math.round(18 + 6 * Math.min(1, k * 4)),
         Math.floor(performance.now() / 90) % 2 ? '#ff2e24' : '#ffffff', 'center');
  }
  for (const f of fighters) {                           // Colby without his scythe: where it is / pick it up
    if (!f.noScythe || f.respawnTimer > 0 || !SHOW_FIGHT_TEXT) continue;
    const s = scythes.find(q => q.owner === f);
    const near = s && s.state !== 'fly' && Math.hypot(s.x - f.x, s.y - (f.y - 20)) < SCYTHE_THROW.pickup;
    const S = toScreen(f.x, f.y - f.h - 50);
    const isPad = f.controller && f.controller.startsWith('pad'), gc = isPad && padIsGC(+f.controller.slice(3)), B = f.binds || bindings;
    const btn = isPad ? padBtnName((gc ? B.gcPad : B.pad).special[0], gc) : keyName(B.keys.special[0]);
    if (near) text(btn + ': PICK UP SCYTHE', S.x, S.y, 9, Math.floor(performance.now() / 200) % 2 ? '#ffffff' : '#ffd23f', 'center');
    else text('NO SCYTHE', S.x, S.y, 7, '#8f8f98', 'center', false);
  }
  if ((netActive() ? netTurbo : turbo) && SHOW_FIGHT_TEXT) text('TURBO x' + TURBO_SPEED, W - 16, 26, 10, Math.floor(performance.now() / 400) % 2 ? '#d63a2a' : '#ff5a3c', 'right');
  for (const p of painTexts) {                          // manga sound words on the Broly slams
    if (!p.ult && !SHOW_FIGHT_TEXT && !KEEP_TEXTS.has(p.text)) continue;   // (only the ultimates', clashes' and criticals' words show)
    const k = p.t / p.max, C = toScreen(p.x, p.y - (1 - k) * 25);
    const wob = (Math.random() - 0.5) * 6 * k;
    text(p.text, C.x + wob, C.y, Math.round((p.big ? 26 : 18) * (1 + (1 - k) * 0.25)), Math.floor(k * 12) % 2 ? '#ff5a3c' : '#ffffff', 'center');
  }
  if (critText && critText.t > 0) {                     // "CRITICAL!" pops up where they got hit
    const k = critText.t / 1.1;
    const wob = (Math.random() - 0.5) * 8 * k;
    const C = toScreen(critText.x, critText.y);
    text('CRITICAL!', C.x + wob, C.y - (1 - k) * 30, 26 + (1 - k) * 8, Math.floor(k * 20) % 2 ? '#ff5a3c' : '#ffd23f', 'center');
  }
  drawClashBars();
  drawReadyCountdown();
  if (clashText && clashText.t > 0) {
    const k = clashText.t / CLASH_TIME;
    const wob = (Math.random() - 0.5) * 6 * k;
    const C = toScreen(clashText.x, clashText.y);
    text(clashText.beam ? 'BEAM CLASH!' : 'CLASH!', C.x + wob, C.y - (1 - k) * 20, 22 + (1 - k) * 6, '#ffd23f', 'center');
  }

  if (showHitboxes) drawHitboxes();
}

// MATCH START: 3 - 2 - 1 - FIGHT! (big, in the middle of the screen)
let readyShown = 0, fightFlash = 0, readyLast = performance.now();
function drawReadyCountdown() {
  const now = performance.now(), dt = Math.min(0.1, (now - readyLast) / 1000); readyLast = now;
  const n = readyT > 0 ? Math.ceil(readyT) : 0;
  if (n !== readyShown) {                                   // (a tick on every number, a bang on FIGHT!)
    if (n > 0) menuSfx('move'); else if (readyShown > 0) { menuSfx('go'); fightFlash = 0.8; }
    readyShown = n;
  }
  if (n > 0) {
    const k = readyT - Math.floor(readyT), sc = 1 + 0.35 * Math.max(0, k - 0.6) / 0.4;   // (each number pops in big, then settles)
    text('GET READY', W / 2, H / 2 - 120, 16, '#ffffff', 'center');
    text(String(n), W / 2, H / 2 - 10, Math.round(80 * sc), n === 1 ? '#ff5a3c' : '#ffd23f', 'center');
  } else if (fightFlash > 0) {
    fightFlash -= dt;
    const k = fightFlash / 0.8;
    text('FIGHT!', W / 2 + (Math.random() - 0.5) * 8 * k, H / 2 - 10, Math.round(70 + 30 * (1 - k)), '#ff5a3c', 'center');
  }
}
// The two POWER BARS over the clashing fighters' heads
function drawClashBars() {
  for (const f of fighters) {
    const a = f.action;
    if (!a || (a.type !== 'clash' && a.type !== 'beamClash') || !a.leader || !a.duel || f.respawnTimer > 0) continue;
    const D = a.duel;
    D.p.forEach((g, i) => {
      const locked = D.lock[i] !== null, v = locked ? D.lock[i] : clashBarVal(D, i);
      const fl = D.flash, won = fl && fl.w === i, lost = fl && fl.w === 1 - i;
      // the power bar, sideways, just above their damage card at the bottom of the screen (it never goes off screen)
      const ci = fighters.indexOf(g.minion ? g.owner : g);
      if (ci >= 0 && ci < REAL_FIGHTERS) {
        const cx = hudCardX(ci), cy = H - 96 - 46, cw = 210 * hudK(), ch = 20;
        sctx.fillStyle = '#0e0c0c'; sctx.fillRect(cx - 3, cy - 3, cw + 6, ch + 6);
        sctx.fillStyle = '#2a2530'; sctx.fillRect(cx, cy, cw, ch);
        sctx.fillStyle = 'rgba(255,210,63,0.35)'; sctx.fillRect(cx + cw * 0.88, cy, cw * 0.12, ch);    // the top: worth the risk
        sctx.fillStyle = won ? '#ffffff' : lost ? '#6e6e78' : (g.color || '#ffd23f');
        sctx.fillRect(cx, cy, cw * v / 100, ch);
        if (locked) { sctx.fillStyle = '#ffffff'; sctx.fillRect(cx + cw * v / 100 - 2, cy - 5, 4, ch + 10); }
        text(won ? (D.beam ? 'PUSH!' : 'CLASH WON!') : (D.beam ? 'BEAM CLASH' : 'CLASH'), cx, cy - 8, 9, won ? '#ffd23f' : '#ffffff', 'left');
      }
    });
    if (D.stop === 0 && !D.lock.every(l => l !== null) && g0Human(D))
      text('TAP J OR K ONCE AT THE TOP!', W / 2, H - 96 - 74, 9, '#ffffff', 'center');   // (just above the power bars)
  }
}
const g0Human = D => D.p.some(g => g.controller !== 'dummy');
function drawHitboxes() {
  sctx.save();
  applyCamera(sctx);
  sctx.lineWidth = 2 / cam.z;
  for (const f of fighters) {
    if (f.respawnTimer > 0) continue;
    sctx.strokeStyle = isIntangible(f) ? '#a8ecff' : '#ffd23f';
    sctx.strokeRect(f.x - f.w / 2, f.y - f.h, f.w, f.h);
    const a = f.action;
    if (a && a.type === 'attack' && a.move.hitboxes) {
      for (const h of a.move.hitboxes) {
        const live = a.phase === 'active' && (h.from === undefined || (a.t >= h.from && a.t <= h.to));
        sctx.strokeStyle = live ? '#ff0044' : 'rgba(255,0,68,0.3)';
        sctx.beginPath(); sctx.arc(f.x + h.x * f.face, f.y + h.y, h.r, 0, Math.PI * 2); sctx.stroke();
      }
      const B = a.phase === 'active' ? bladeSeg(f) : null;         // the greatsword's blade (it hits too)
      if (B) { sctx.save(); sctx.strokeStyle = 'rgba(255,0,68,0.8)'; sctx.lineWidth = B.r * 2; sctx.globalAlpha = 0.35; sctx.lineCap = 'round';
        sctx.beginPath(); sctx.moveTo(B.a.x, B.a.y); sctx.lineTo(B.b.x, B.b.y); sctx.stroke(); sctx.restore(); }
    }
  }
  sctx.strokeStyle = '#ff0044';
  for (const s of projectiles) { sctx.beginPath(); sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); sctx.stroke(); }
  // Grab range while grabbing
  for (const f of fighters) if (f.action && f.action.type === 'grab') {
    sctx.strokeStyle = '#45b6e8';
    sctx.beginPath(); sctx.arc(f.x + GRAB.reachX * f.face, f.y + GRAB.reachY, GRAB.reachR, 0, Math.PI * 2); sctx.stroke();
  }
  sctx.restore();
}

// Radial speed lines around the ultimate's target (screen space)
function drawSpeedLines() {
  const c = toScreen(ult.target.x, ult.target.y - 50);
  ctx.fillStyle = sketch ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 46; i++) {
    const ang = hash(i * 3.7 + Math.floor(time * 20)) * Math.PI * 2;
    const r1 = 230 + hash(i + Math.floor(time * 20)) * 120, w = 0.008;
    ctx.beginPath();
    ctx.moveTo(c.x + Math.cos(ang) * r1, c.y + Math.sin(ang) * r1);
    ctx.lineTo(c.x + Math.cos(ang - w) * 1600, c.y + Math.sin(ang - w) * 1600);
    ctx.lineTo(c.x + Math.cos(ang + w) * 1600, c.y + Math.sin(ang + w) * 1600);
    ctx.fill();
  }
}

// THE CUTSCENE: Colby walks away; a red line appears across the enemy's waist, the top half slides off
// and falls, the legs buckle, blood pours.
function drawUltCutscene() {
  const U = ult, u = U.user, v = U.target, ct = U.t, dir = U.dir;
  // Colby walking away, scythe resting on his shoulders
  const s = Math.sin(ct * 7), c = Math.cos(ct * 7), walking = ct < 2.6;
  const walk = pose({ lean: 0.06, bob: walking ? Math.abs(s) * 2 : 0,
                      legA: walking ? [s * 0.45, 0.15 + Math.max(0, c) * 0.6] : [0.1, 0.05],
                      legB: walking ? [-s * 0.45, 0.15 + Math.max(0, -c) * 0.6] : [-0.1, 0.05] });
  drawFigure({ x: u.x, y: u.y, vx: dir * 34, vy: 0, face: dir, pose: withCarry(u, walk), squash: 0,
               color: bodyColorOf(u), ink: inkOf(u), look: u.look });

  // The enemy, frozen upright, then cut in two
  const stand = pose({ lean: -0.08, legA: [0.12, 0.05], legB: [-0.12, 0.05], armA: [0.3, -0.1], armB: [-0.3, 0.1] });
  const fig = { x: v.x, y: v.y, vx: 0, vy: 0, face: -dir, pose: stand, squash: 0, color: bodyColorOf(v), ink: inkOf(v), look: v.look };
  const cutY = v.y - 58;
  const sep = clamp((ct - 0.9) / 1.3, 0, 1);                       // how far the top half has slid / fallen
  const upDx = dir * 60 * sep * sep, upDy = Math.min(62, 330 * Math.max(0, sep - 0.22) ** 2), upRot = dir * 1.35 * sep * sep;
  const lowRot = -dir * 1.45 * easeOut(clamp((ct - 1.45) / 0.55, 0, 1));   // legs buckle backward

  // lower half (rotate around the feet, then keep only what's below the cut)
  ctx.save();
  ctx.translate(fig.x, fig.y); ctx.rotate(lowRot); ctx.translate(-fig.x, -fig.y);
  ctx.beginPath(); ctx.rect(fig.x - 300, cutY, 600, 400); ctx.clip();
  drawFigure(fig);
  ctx.restore();
  // upper half (slides along the cut, tips over, falls)
  ctx.save();
  ctx.translate(upDx, upDy);
  ctx.translate(fig.x, cutY); ctx.rotate(upRot); ctx.translate(-fig.x, -cutY);
  ctx.beginPath(); ctx.rect(fig.x - 300, cutY - 400, 600, 400); ctx.clip();
  drawFigure(fig);
  ctx.restore();

  // The cut line: appears glowing red, then the wound shows on both halves as they separate
  const lineK = clamp((ct - 0.5) / 0.25, 0, 1);
  if (lineK > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    if (sep < 0.05) {
      ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = sketch ? 0 : 14;
      ctx.strokeStyle = sketch ? '#b3261e' : '#ff3030'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(fig.x - 24 * lineK, cutY + 1); ctx.lineTo(fig.x + 24 * lineK, cutY - 1); ctx.stroke();
    } else if (gore) {
      ctx.fillStyle = '#7e1c1c';
      ctx.beginPath(); ctx.ellipse(fig.x, cutY, 7, 3, lowRot, 0, Math.PI * 2); ctx.fill();               // stump
      ctx.translate(upDx, upDy); ctx.translate(fig.x, cutY); ctx.rotate(upRot);
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); ctx.fill();                         // severed top
    }
    ctx.restore();
  }
}

function render() {
  // Pixel mode: draw the world small, then blow it up with chunky pixels.
  // Smooth mode: draw straight onto the full-size screen.
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.fillStyle = '#000'; sctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx = pixelMode ? loCtx : sctx;
  { const k = pixelMode ? 1 / PIX : RS; ctx.setTransform(k, 0, 0, k, OX * k, OY * k); }
  ctx.imageSmoothingEnabled = false;
  // (3-4 PLAYER matches: no screen shake - it gets nauseating with that much going on - except during ultimates)
  if (shake > 0 && (REAL_FIGHTERS <= 2 || ultRunning())) ctx.translate(snap((realRandom() - 0.5) * shake), snap((realRandom() - 0.5) * shake));
  sketchStroke = 0;
  const showImpact = impactFrame > 0 && !partyMatch() && !mzOnStage();               // (an impact frame only draws the fighters: the Megazord would blink out, leaving just its arm)
  if (showImpact) {
    drawImpactFrame();
  } else if (ult && ult.scene) {
    drawDeckScene(ult);                               // Captain Heel's grab ultimate: on board the pirate ship
  } else {
    // Background is drawn straight to the screen; everything in the world goes through the camera
    const arc = arcticCut();                            // Hunter's Glacier Grind: somewhere else entirely (see drawArctic)
    if (arc) { ctx.fillStyle = '#5ea1e8'; ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120); }
    else withCover(ctx, () => { if (sketch) drawPaper(); else drawBackground(); });   // (scaled to cover any screen shape)
    const ss2L = fighters.find(f => f.action && f.action.type === 'ssj2Cut');   // Lance's Super Saiyan 2 (live): the lava tear in the sky
    if (ss2L && !arc) withCover(ctx, () => drawSsj2Backdrop(ss2L, ctx));
    if (!sketch && !arc && !stageDef.arctic && !stageDef.ship && !stageDef.chamber) {   // (the TIME CHAMBER stays pure white)
      // ATMOSPHERIC HAZE: knock the backdrop back (darker, flatter, less contrast) so the fighters pop off
      // it - like the soft, muted backgrounds behind the figures in an animated stick fight
      ctx.fillStyle = typeof BG3 !== 'undefined' && BG3.drew ? 'rgba(0,0,0,0)' /* (the 3D one does its own) */ : stageDef.walkoff || stageDef.sanctum ? 'rgba(20,40,60,0.12)' : stageDef.lookout ? 'rgba(70,45,80,0.1)' : stageDef.wasteland ? 'rgba(70,40,30,0.08)' : stageDef.diner ? 'rgba(10,10,20,0.1)' : stageDef.castle ? 'rgba(40,30,55,0.16)' : stageDef.hell ? 'rgba(26,4,3,0.36)' : 'rgba(34,29,27,0.42)';
      ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);
    }
    if (ult) {
      // Ultimate: the world drops into darkness (blood-red for the cutscene) so the fighters pop
      ctx.fillStyle = ult.live ? (sketch ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0.18)')   // (a LIVE ultimate: the fight's still on - keep it visible)
                    : ult.phase === 'cutscene' ? (sketch ? 'rgba(120,0,0,0.18)' : 'rgba(40,0,0,0.62)')
                                               : (sketch ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.55)');
      ctx.fillRect(-OX - 60, -OY - 60, SW + 120, SH + 120);
      if (ult.phase !== 'cutscene') drawSpeedLines();
    }
    ctx.save();
    applyCamera(ctx);
    if (!mzInFront()) drawMegazordBack();               // Sevon's Samurai Megazord: towering up BEHIND the stage
    if (arc) drawArctic(); else if (sketch) drawStageSketch(); else drawStage();
    if (mzInFront()) drawMegazordOverScenery();         // (...or in front of the scenery, where that would hide it)
    drawCracks();
    drawPortals();                                      // Hailie's portals
    drawRopes();
    drawShipUlts();                                     // Aiden's pirate ship (behind everyone)
    drawIceWalls();                                     // Hunter's Glacier Grind: the ice wall (behind everyone)
    if (ult && ult.statue) drawGuanyin(ult);            // Colbalias's hundred-armed statue (behind everyone)
    if (ult && ult.def && ult.def.legion) drawLegionCrowd(ult);   // Colbalias's army of a hundred clones (behind everyone)
    if (fighters.some(f => f.action && f.action.type === 'timeStop' && !f.action.bind)) {   // the world takes on a stopped-time tint
      const vb = viewBounds(); ctx.fillStyle = 'rgba(70,40,140,0.16)'; ctx.fillRect(vb.l - 60, vb.t - 60, vb.r - vb.l + 120, vb.b - vb.t + 120);
    }
    drawColtenOnePunchBack();                           // Colten's One Punch: him (the close-up / the GIANT behind them) + the red world
    drawHakaiBack();                                    // Colby's HAKAI: the world going dim violet
    drawFallingSunBack();                               // Flame King's Falling Sun: his aura, his jets, the burning sky
    drawReaperGodBack();                                // Colby's Reaper's Judgment: the world dark blue, flashing cyan
    drawKiBladeBack();                                  // Lance Jr's Endless Ki Blade: the beam of light into the heavens
    drawNightLionBack();                                // Lance's Night Lion: the lion round him (behind the fighters)
    drawMadPillar();                                    // Colbalias's comeback: the red pillar his army pours out of (behind everyone)
    drawGhosts();
    drawClashBack();                                    // a clash: the world goes dark, speed lines, after-images
    drawMashoBack();                                    // Lance's flying gut kick: his aura swept back in two wings, the speed lines
    drawHunterDragons(false);                           // Hunter's golden dragon: the coils behind him
    if (ult && ult.phase === 'cutscene') drawUltCutscene();
    else {
      // Draw back-to-front (a thrown fighter swung behind the thrower goes behind him)
      const order = fighters.filter(f => f.respawnTimer <= 0 && (!arc || f === arc || f === arc.action.victim)).sort((a, b) => (a.drawZ || 0) - (b.drawZ || 0));   // (the arctic: only the two of them)
      for (const f of order) drawFighter(f);
      drawAmaBurns();                                                // AMATERASU: the black flame on whoever it caught
      drawShipSeaFront();                                          // (the pirate ship's sea, over anyone swimming in it)
      drawFkFire();                                                // (Flame King's fire, over the fighters)
      drawMadFront();                                              // (Colbalias's comeback: the lightning, the flashes, the cuts)
      for (const f of order) drawSmear(f);              // attack smears on top of the bodies
      for (const f of order) if (f.action && f.action.anchor && f.action.type === 'attack') { const A = f.action.anchor; drawAnchorAt(A.x, A.y, A.th, A.alpha, A.scale || 1); }
      for (const f of order) if (f.action && f.action.type === 'taunt' && f.look && f.look.pirateHat && !f.action.bones) drawHeelTauntProps(f, f.action, true);   // (his cigar, in front of his face)   // Captain Heel's anchor (in his hands)
      drawCage();                                       // Aiden's steel cage (the bars in front)
      drawShipUlts(true);                               // Aiden's pirate ship crashing down on them
      if (ult && ult.statue) drawGuanyinFront(ult);    // the statue's palms flying in + the Zero Hand beam
      if (ult && ult.def && ult.def.legion) drawLegionFront(ult);   // the clone rush: their eyes lighting up
      drawEcw();                                                    // the Old Man's Evil Containment Wave + anyone stuck in a jar
      if (ult && ult.def && ult.def.raijin) drawRaijin(ult);        // Hailie's Flying Raijin: the kunai ring
      drawHailieFx();                                               // Hailie: the Rasengan in her hand
      drawHailieKunaiUlt();                                         // Hailie's Kunai Barrage: the kunai
      drawHailieRasenDrop();                                        // Hailie's Rasengan Drop: the kunai + the big Rasengan
      drawJajanFx();                                                // Colby: Jajanken's Nen (stance glow, Rock's orb, Scissors' blade)
      drawPortalLoops();                                            // Hailie's down throw: the two stacked portals
      drawHunterBall();                                             // the HUNTER BALL minigame's ki blast
      drawCruelSun();                                               // Colten: THE SUN
      drawColtenOnePunch();                                         // Colten: ONE PUNCH (his eyes, the giant fist)
      drawHunterOrbs();                                             // Hunter: the GIGANTIC BARRIER
      drawHakai();                                                  // Colby: HAKAI (his eyes, the ball, them coming apart)
      drawFallingSun();                                             // Flame King's Falling Sun (the fire over them, the explosion)
      drawKiBlade();                                                // Lance Jr: Endless Ki Blade (the sword, its ki slashes)
      drawNightLion();                                              // Lance: Night Lion (the near side of the lion, over him)
      drawReaperGod();                                              // Colby: Reaper's Judgment (eyes, light streaks, slashes, flares)
      drawMegazordFront();                                          // Sevon: the Megazord's slash across the stage
    }
    drawProjectiles();
    drawClashLight();                                 // a clash: the two of them as beams of light
    drawBeamClashes();                                // a BEAM CLASH: the flare where the two attacks meet
    drawHunterBalls();                                // Hunter's Blaster Shell, charging in his palm
    drawHunterDragons(true);                          // Hunter's Dragon Fist: the golden dragon (in front - eating them)
    drawLanceThrowFx();                               // Lance's Special Beam Cannon
    drawFinalExplosions();                            // Lance's Final Explosion: the dome of light
    drawEraserFloods();                               // Hunter's Eraser Cannon hitting the floor: the whole floor erupts
    drawOdmCables();                                  // Sevon's ODM gear: the steel cable + hook
    if (ult && ult.def && ult.def.godChidori) drawGodChidori(ult);   // Colby's lightning chains + the Chidori (in front of them)
    drawKiMarks();                                    // Lance's purple ki mark over whoever he's marked
    drawBleed();                                      // bleed stacks from Colby's scythe
    drawFkStacks();                                   // burn stacks from Flame King
    drawGazeMarks();                                  // Colbalias's red eye over whoever he's looked at
    drawThrownScythes();
    drawAuraWaves();                                  // Lance's Tenma Kiai blast
    drawParticles();
    if (xray && xray.t > 0) drawXrayWorld();          // Mortal Kombat x-ray on a big hit
    drawKO();
    ctx.restore();
    drawBroadside();                                  // Captain Heel's Broadside Barrage: his ship, the cannon, the crosshair (in front of it all)
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  screenT(sctx);                                     // (the screen is drawn on in game units, scaled to the real size)
  if (pixelMode) {
    pixelate();
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(lo, -OX, -OY, LW * PIX, LH * PIX);
  }
  if (!showImpact) drawHUD();
  { const u = (performance.now() - arcticFlashAt) / 450; if (u < 1) { sctx.fillStyle = `rgba(235,248,255,${1 - u})`; sctx.fillRect(-OX, -OY, SW, SH); } }   // (back from the arctic: the white-out)
}

// =====================================================================
//  MENUS: Smash-style CHARACTER SELECT, CONTROLS (remapping) and the PAUSE menu
// =====================================================================
let scene = 'home';                   // 'home' | 'options' | 'select' | 'controls' | 'fight' | 'results'
// TURBO MODE: an optional side mode - the whole game runs 1.2x faster again (TURBO_SPEED, on top of GAME_SPEED). The normal speed is the real game;
// it's part of each GAME RULES preset (the pause menu can change it too - that's saved to the preset). Other modes (arcade...):
// the pause menu, remembered in this browser. Online: the host's own switch.
const TURBO_SPEED = 1.2;                                  // (on top of GAME_SPEED)
let netTurbo = false;                                     // ONLINE TURBO: off unless the HOST turns it on (T / controller X in the room) - shared with everyone
const GAME_SPEED = 1.1;                                   // the whole game runs 10% faster than its original pace (online too - both players run the same version)
const savedTurbo = () => { try { return localStorage.getItem('stickman-brawl-turbo') === '1'; } catch (e) { return false; } };
let turbo = savedTurbo();
function setTurbo(on) {
  turbo = on;
  if (rulesFor && !sandbox && !(arcade && arcade.active) && !(hb && hb.active)) { curRules().turbo = on; saveRules(); }
  else try { localStorage.setItem('stickman-brawl-turbo', on ? '1' : '0'); } catch (e) {}
  menuSfx(on ? 'go' : 'back');
}
let paused = false, pauseSel = 0;
// ONLINE PLAY (net.js): the current online match / connection, or null when playing locally
let netplay = null;
function netActive() { return !!(netplay && netplay.active); }
let controlsFrom = 'select';          // where the controls screen goes back to
let menuTime = 0;
let kbUsed = false, mouseUsed = false; // has anyone touched the keyboard/mouse on the select screen yet?
let kbActed = false;                  // has the keyboard/mouse player actually picked or clicked something?
let lastKeyTime = -1e9;               // last time any key was pressed (to tell if the keyboard player is active)
addEventListener('keydown', () => { lastKeyTime = performance.now(); });
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
function menuSfx(kind) {
  try {
    if (kind === 'pick') { sfx.hit(0.35); } else if (kind === 'move') { sfx.whoosh(false); }
    else if (kind === 'back') { sfx.block(); } else if (kind === 'go') { sfx.clash(true); }
  } catch (e) {}
}

// ---- Menu input from every device: keyboard (+ mouse) and each controller ----
const menuPadPrev = [];
const navRepeat = {};                 // held-direction auto repeat for list menus
function menuDevices(dt = 0) {
  const out = [];
  const K = bindings.keys;
  const kx = (held(...K.right, 'ArrowRight') ? 1 : 0) - (held(...K.left, 'ArrowLeft') ? 1 : 0);
  const ky = (held(...K.down, 'ArrowDown') ? 1 : 0) - (held(...K.up, 'ArrowUp') ? 1 : 0);
  if (Object.keys(pressed).length) kbUsed = true;
  if (!IS_ANDROID) out.push({ dev: 'keyboard', nav: { x: kx, y: ky }, okHeld: held(...K.attack, 'Enter'), backHeld: held(...K.special, 'Backspace'), tap: {
    up: tapped(...K.up, 'ArrowUp'), down: tapped(...K.down, 'ArrowDown'), left: tapped(...K.left, 'ArrowLeft'), right: tapped(...K.right, 'ArrowRight'),
    ok: tapped(...K.attack, 'Enter'), back: tapped(...K.special, 'Backspace'), start: tapped('Enter'), alt: tapped('Tab'),
    esc: tapped('Escape'), leave: tapped('Delete'), pause: tapped('Escape') } });
  const pads = getPads();
  for (let i = 0; i < pads.length; i++) {
    const gp = pads[i];
    if (!gp || !gp.connected) { menuPadPrev[i] = null; continue; }
    const B = gp.buttons.map(b => !!b && (b.pressed || b.value > 0.5));
    const prev = menuPadPrev[i] || { B: [], sx: 0, sy: 0 };
    const t = n => B[n] && !prev.B[n];
    let ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    if (Math.hypot(ax, ay) < 0.22 && Math.hypot(gp.axes[2] || 0, gp.axes[3] || 0) > 0.5) { ax = gp.axes[2] || 0; ay = gp.axes[3] || 0; }   // (menus: either stick moves the cursor)
    if (Math.hypot(ax, ay) < 0.22) ax = ay = 0;                       // dead zone
    if (window.sbPadCapture) { menuPadPrev[i] = { B, sx: ax > 0.6 ? 1 : ax < -0.6 ? -1 : 0, sy: ay > 0.6 ? 1 : ay < -0.6 ? -1 : 0 }; continue; }   // (the ONLINE screens have the controllers right now)
    const nx = (B[15] ? 1 : 0) - (B[14] ? 1 : 0) || ax, ny = (B[13] ? 1 : 0) - (B[12] ? 1 : 0) || ay;
    const sx = ax > 0.6 ? 1 : ax < -0.6 ? -1 : 0, sy = ay > 0.6 ? 1 : ay < -0.6 ? -1 : 0;
    out.push({ dev: 'pad' + i, nav: { x: nx, y: ny }, okHeld: !!B[0], backHeld: !!B[1], tap: {
      up: t(12) || (sy === -1 && prev.sy !== -1), down: t(13) || (sy === 1 && prev.sy !== 1),
      left: t(14) || (sx === -1 && prev.sx !== -1), right: t(15) || (sx === 1 && prev.sx !== 1),
      ok: t(0), back: t(1), start: t(9), alt: t(3), turbo: t(2), l1: t(4), r1: t(5), esc: false, leave: t(8), l2: t(6), l3: t(10), pause: t(9), update: t(7) } });   // (R2 / ZR = UPDATE in menus)
    menuPadPrev[i] = { B, sx, sy };
  }
  // R2 / ZR in the menus (never mid-fight - it's block there, nor while setting controls) = UPDATE, like F5
  if (scene !== 'fight' && scene !== 'controls' && out.some(d => d.tap.update)) updateKey();
  // Auto-repeat for lists: holding a direction keeps stepping
  for (const d of out) {
    const r = navRepeat[d.dev] || (navRepeat[d.dev] = { t: 0, dir: '' });
    const dir = d.nav.y < -0.6 ? 'up' : d.nav.y > 0.6 ? 'down' : d.nav.x < -0.6 ? 'left' : d.nav.x > 0.6 ? 'right' : '';
    if (dir && dir === r.dir) { r.t += dt; if (r.t > 0.38) { r.t -= 0.09; d.tap[dir] = true; } } else { r.dir = dir; r.t = 0; }
  }
  return out;
}

// ---- Mouse: moves the keyboard player's cursor; left click = pick, right click = back ----
const mouse = { x: 0, y: 0, click: false, right: false, moved: false };
function canvasPoint(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * SW / r.width - OX, y: (e.clientY - r.top) * SH / r.height - OY }; }
canvas.addEventListener('mousemove', e => { if (IS_ANDROID) return; const p = canvasPoint(e); mouse.x = p.x; mouse.y = p.y; mouse.moved = true; });
canvas.addEventListener('mousedown', e => { if (IS_ANDROID) return; const p = canvasPoint(e);   // (ANDROID: controllers only - taps do nothing)
 mouse.x = p.x; mouse.y = p.y; if (e.button === 2) mouse.right = true; else { mouse.click = true; mouse.down = true; } });
addEventListener('mouseup', () => { mouse.down = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { mouse.wheel = (mouse.wheel || 0) + e.deltaY; }, { passive: true });   // (scrolls the MOVESETS page)
addEventListener('pointerdown', unlockAudio);

