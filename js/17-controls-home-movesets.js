// ---------------- CONTROLS / REMAPPING ----------------
// The top row picks WHICH PRESET you're editing: switch (left/right or the arrows), NEW, RENAME, DELETE.
const ctl = { row: 0, col: 0, listen: null, profile: 'DEFAULT', padSet: 'pad', gcCal: null };
try { const s = localStorage.getItem('stickman-brawl-ctlprofile'); if (s && profiles[s]) ctl.profile = s; } catch (e) {}
const CTL_ROWS = ['preset', ...ACTIONS, 'tapJump', 'cStick', 'moveStick', 'gcSetup', 'reset', 'back'];
const ctlRowY = r => 150 + r * 28;
const ctlGC = () => ctl.padSet === 'gcPad';            // is the controller column showing the GAMECUBE buttons?
const padHeaderRect = { x: 840, y: 86, w: 340, h: 26 };
// GAMECUBE SETUP: press each button when it asks - teaches the game any GameCube adapter's layout (saved per adapter)
const GC_CAL_STEPS = [['A', 'A'], ['B', 'B'], ['X', 'X'], ['Y', 'Y'], ['Z', 'Z'], ['L', 'L (ALL THE WAY IN)'], ['R', 'R (ALL THE WAY IN)'],
  ['START', 'START'], ['DU', 'D-PAD UP'], ['DD', 'D-PAD DOWN'], ['DL', 'D-PAD LEFT'], ['DR', 'D-PAD RIGHT'],
  ['CX', 'PUSH THE C-STICK RIGHT'], ['CY', 'PUSH THE C-STICK DOWN']];
function startGcSetup() {
  ctl.gcCal = { step: 0, pad: -1, rest: [], prev: [], wait: false, map: { btn: {}, lx: 0, ly: 1, cx: [2, 1], cy: [3, 1] } };
  rawPads().forEach((gp, i) => { if (gp) { ctl.gcCal.rest[i] = [...gp.axes]; ctl.gcCal.prev[i] = gp.buttons.map(btnDown); } });
  menuSfx('pick');
}
function gcSetupNext(C, gp) {
  C.step++; C.wait = true; menuSfx('move');
  if (C.step >= GC_CAL_STEPS.length) {
    if (gp) { gcMaps[gp.id] = C.map; saveGcMaps(); }
    ctl.gcCal = null; ctl.padSet = 'gcPad'; menuSfx('go');
  }
}
function gcSetupUpdate() {
  const C = ctl.gcCal, pads = rawPads(), [key] = GC_CAL_STEPS[C.step];
  if (tapped('Escape') || mouse.right) { ctl.gcCal = null; menuSfx('back'); return; }
  if (tapped('Space', 'Enter') || mouse.click) { gcSetupNext(C, pads[C.pad]); return; }        // skip this one (keeps the usual button)
  for (let i = 0; i < pads.length; i++) {
    const gp = pads[i];
    if (!gp || !gp.connected || (C.pad >= 0 && i !== C.pad)) continue;
    const rest = C.rest[i] || (C.rest[i] = [...gp.axes]), prev = C.prev[i] || [], B = gp.buttons.map(btnDown);
    C.prev[i] = B;
    if (C.wait) {                                          // let go of the last one first
      const calm = !B.some(Boolean) && gp.axes.every((v, k) => Math.abs(v - (rest[k] || 0)) < 0.35);
      if (calm) C.wait = false;
      continue;
    }
    let got = null;
    if (key === 'CX' || key === 'CY') {                    // the C-stick: whichever stick axis moved (not the left stick)
      for (let k = 2; k < gp.axes.length; k++) {
        const d = gp.axes[k] - (rest[k] || 0);
        if (Math.abs(rest[k] || 0) <= 1.05 && Math.abs(d) > 0.6) { got = [k, Math.sign(d)]; break; }
      }
      if (got) C.map[key === 'CX' ? 'cx' : 'cy'] = got;
    } else {
      const n = B.findIndex((on, k) => on && !prev[k]);    // a button...
      if (n >= 0) got = n;
      else for (let k = 2; k < gp.axes.length; k++) {      // ...or an axis (a D-pad "hat", or an analog L / R)
        const v = gp.axes[k], r = rest[k] || 0;
        if (Math.abs(r) > 1.05 && hatIdx(v) >= 0) { got = { h: k, i: hatIdx(v) }; break; }
        if (Math.abs(r) <= 1.05 && Math.abs(v - r) > 0.6) { got = { a: k, s: Math.sign(v - r), r }; break; }
      }
      if (got !== null) C.map.btn[key] = got;
    }
    if (got !== null) { C.pad = i; gcSetupNext(C, gp); return; }
  }
}
const C_STICK_MODES = ['attack', 'special', 'off'];
const C_STICK_LABEL = { attack: 'PHYSICAL MOVES', special: 'RANGED MOVES', off: 'OFF' };
const ctlCellRect = (r, c) => ({ x: c === 0 ? 470 : 840, y: ctlRowY(r) - 21, w: 340, h: 26 });
// the preset row's buttons
const PRESET_BTNS = { prev: { x: 470, w: 40 }, name: { x: 514, w: 252 }, next: { x: 770, w: 40 }, nw: { x: 830, w: 100 }, rename: { x: 940, w: 120 }, del: { x: 1070, w: 110 } };
const presetRect = k => ({ x: PRESET_BTNS[k].x, y: ctlRowY(0) - 21, w: PRESET_BTNS[k].w, h: 26 });
const editPreset = () => profileOf(ctl.profile);                  // the preset being edited
function openControls(from, profile) {
  controlsFrom = from; scene = 'controls'; ctl.row = 0; ctl.col = 0; ctl.listen = null; ctl.gcCal = null;
  // show the GameCube buttons if a GameCube controller is plugged in (or every controller counts as one)
  ctl.padSet = settings.padType === 'GAMECUBE' || getPads().some(gp => gp && gp.gc) ? 'gcPad' : 'pad';
  if (profile && profiles[profile]) ctl.profile = profile;
  menuSfx('move');
}
function closeControls() { saveBindings(); scene = controlsFrom === 'pause' ? 'fight' : controlsFrom === 'home' ? 'home' : 'select'; if (controlsFrom === 'pause') paused = true; menuSfx('back'); }
function switchPreset(d) {
  const names = profileNames();
  ctl.profile = names[(names.indexOf(ctl.profile) + d + names.length) % names.length];
  try { localStorage.setItem('stickman-brawl-ctlprofile', ctl.profile); } catch (e) {}
  menuSfx('move');
}
const cleanPresetName = s => String(s || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').trim().slice(0, 12);
function newPreset() {
  askName('NAME YOUR NEW CONTROLS PRESET', '', name => {
    name = cleanPresetName(name);
    if (!name) return;
    if (!profiles[name]) profiles[name] = JSON.parse(JSON.stringify(editPreset()));   // starts as a copy of the one you're on
    ctl.profile = name; saveBindings(); menuSfx('pick');
    try { localStorage.setItem('stickman-brawl-ctlprofile', name); } catch (e) {}
  });
}
function renamePreset() {
  if (ctl.profile === 'DEFAULT') { menuSfx('back'); return; }
  askName('RENAME PRESET', ctl.profile, name => {
    name = cleanPresetName(name);
    if (!name || name === ctl.profile || profiles[name]) return;
    profiles[name] = profiles[ctl.profile]; delete profiles[ctl.profile];
    for (const p of players) if (p.profile === ctl.profile) p.profile = name;
    ctl.profile = name; saveBindings(); menuSfx('pick');
  });
}
function deletePreset() {
  if (ctl.profile === 'DEFAULT') { menuSfx('back'); return; }
  for (const p of players) if (p.profile === ctl.profile) p.profile = 'DEFAULT';
  delete profiles[ctl.profile]; ctl.profile = 'DEFAULT'; saveBindings(); menuSfx('back');
}
// A small typing box over the game (for preset names)
function askName(title, initial, done) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(8,6,6,0.7);font:18px "Permanent Marker",cursive;color:#f3ece4';
  wrap.innerHTML = `<div style="background:#1d1716;border:3px solid #ffd23f;padding:18px 20px;box-shadow:6px 6px 0 #000">
    <div style="color:#ffd23f;margin-bottom:12px">${title}</div>
    <input maxlength="12" style="font:22px 'Permanent Marker',cursive;padding:8px;width:12em;text-transform:uppercase;background:#0e0b0b;color:#ffd23f;border:2px solid #6d5f57">
    <div style="margin-top:12px"><button data-a="ok" style="font:16px 'Permanent Marker',cursive;padding:8px 12px;margin-right:8px">SAVE</button><button data-a="no" style="font:16px 'Permanent Marker',cursive;padding:8px 12px">CANCEL</button></div></div>`;
  document.body.appendChild(wrap);
  const input = wrap.querySelector('input'); input.value = initial || ''; input.focus(); input.select();
  window.sbNameOpen = true;
  const close = ok => { const v = input.value; wrap.remove(); window.sbNameOpen = false; for (const k in pressed) delete pressed[k]; if (ok) done(v); };
  for (const ev of ['keydown', 'keyup', 'mousedown', 'mouseup', 'click']) wrap.addEventListener(ev, e => e.stopPropagation());
  input.addEventListener('keydown', e => { if (e.key === 'Enter') close(true); if (e.key === 'Escape') close(false); });
  wrap.addEventListener('click', e => { const b = e.target.closest('button'); if (b) close(b.dataset.a === 'ok'); });
}
// MORE THAN ONE BUTTON per control: click / A on a cell = SET it (just that one button); the + at the end of the
// cell (or the + key on the keyboard / X on a controller) = ADD another button to it, keeping the ones it has
// (up to CTL_MAX_BINDS). Setting it again with a single button clears the extras.
const CTL_MAX_BINDS = 4;
const ctlPlusRect = (r, c) => { const cr = ctlCellRect(r, c); return { x: cr.x + cr.w - 30, y: cr.y + 3, w: 26, h: cr.h - 6 }; };
function bindButton(list, v, add) {
  if (!add) return [v];
  const out = (list || []).filter(x => x !== v);
  out.push(v);
  return out.slice(-CTL_MAX_BINDS);
}
function ctlActivate(add) {
  const row = CTL_ROWS[ctl.row];
  if (row === 'preset') newPreset();                      // (A / click on the preset row = make a new preset)
  else if (row === 'tapJump') { editPreset().tapJump = !editPreset().tapJump; saveBindings(); menuSfx('pick'); }
  else if (row === 'cStick') {
    editPreset().cStick = C_STICK_MODES[(C_STICK_MODES.indexOf(editPreset().cStick) + 1) % C_STICK_MODES.length];
    saveBindings(); menuSfx('pick');
  }
  else if (row === 'moveStick') { editPreset().moveStick = editPreset().moveStick === 'right' ? 'left' : 'right'; saveBindings(); menuSfx('pick'); }
  else if (row === 'gcSetup') startGcSetup();
  else if (row === 'reset') { profiles[ctl.profile] = JSON.parse(JSON.stringify(DEFAULT_BINDINGS)); saveBindings(); menuSfx('pick'); }
  else if (row === 'back') closeControls();
  else { ctl.listen = { action: row, col: ctl.col, t: 6, armed: false, add: !!add }; menuSfx('move'); }
}
// Keyboard remap: grab the very next key pressed
addEventListener('keydown', e => {
  if (scene !== 'controls' || !ctl.listen || ctl.listen.col !== 0) return;
  e.preventDefault(); e.stopPropagation();      // this key is only for the remap - it doesn't also click the menu
  if (e.code !== 'Escape') { const P = editPreset(); P.keys[ctl.listen.action] = bindButton(P.keys[ctl.listen.action], e.code, ctl.listen.add); saveBindings(); menuSfx('pick'); }
  ctl.listen = null;
  for (const k in pressed) delete pressed[k];
}, true);
function controlsUpdate(dt) {
  if (ctl.gcCal) { gcSetupUpdate(); mouse.click = mouse.right = mouse.moved = false; return; }
  const devs = menuDevices(dt);
  if (ctl.listen) {
    ctl.listen.t -= dt;
    if (ctl.listen.col === 1) {
      // Controller remap: grab the next button pressed on any controller
      if (ctl.listen.armed) {
        const pads = getPads();
        for (let i = 0; i < pads.length; i++) {
          const gp = pads[i]; if (!gp || !gp.connected) continue;
          const n = gp.buttons.findIndex((b, k) => b && (b.pressed || b.value > 0.5) && !((ctl.listen.held || [])[i] || [])[k]);
          if (n >= 0) {
            const act = ctl.listen.action, set = gp.gc ? 'gcPad' : 'pad', P = editPreset()[set];   // (a GameCube controller sets the GameCube buttons)
            ctl.padSet = set;
            P[act] = bindButton(P[act], n, ctl.listen.add);
            for (const k of ACTIONS) if (k !== act && P[k]) P[k] = P[k].filter(b => b !== n);   // (one button = one action: nothing doubles up on it)
            saveBindings(); menuSfx('pick'); ctl.listen = null; return;
          }
        }
      } else {   // remember what's already held so the button you pressed to start doesn't count
        ctl.listen.held = getPads().map(gp => gp ? gp.buttons.map(b => !!b && (b.pressed || b.value > 0.5)) : []);
        ctl.listen.armed = true;
      }
      // release a held button and it no longer blocks
      if (ctl.listen) ctl.listen.held = (ctl.listen.held || []).map((arr, i) => { const gp = getPads()[i]; return gp ? arr.map((h, k) => h && !!gp.buttons[k] && gp.buttons[k].pressed) : []; });
    }
    if (ctl.listen && (ctl.listen.t <= 0 || tapped('Escape'))) ctl.listen = null;
    mouse.click = mouse.right = mouse.moved = false;
    return;
  }
  if (window.sbNameOpen) { mouse.click = mouse.right = mouse.moved = false; return; }   // typing a preset name
  for (const d of devs) {
    if (d.tap.up) { ctl.row = (ctl.row + CTL_ROWS.length - 1) % CTL_ROWS.length; menuSfx('move'); }
    if (d.tap.down) { ctl.row = (ctl.row + 1) % CTL_ROWS.length; menuSfx('move'); }
    if (d.tap.left || d.tap.right) {
      if (CTL_ROWS[ctl.row] === 'preset') switchPreset(d.tap.left ? -1 : 1);   // preset row: switch preset
      else { ctl.col = 1 - ctl.col; menuSfx('move'); }
    }
    if (d.tap.ok) { ctlActivate(); return; }
    const addTap = d.dev === 'keyboard' ? tapped('Equal', 'NumpadAdd') : d.tap.turbo;   // + key / controller X = add a button
    if (addTap && ACTIONS.includes(CTL_ROWS[ctl.row])) { ctlActivate(true); return; }
    if (d.dev === 'keyboard' && tapped('KeyG')) { ctl.padSet = ctlGC() ? 'pad' : 'gcPad'; menuSfx('move'); }   // G = XBOX <-> GAMECUBE column
    if (d.tap.back || d.tap.esc || d.tap.alt || d.tap.pause) { closeControls(); return; }
  }
  // mouse
  if (mouse.moved || mouse.click) {
    for (let r = 0; r < CTL_ROWS.length; r++) {
      const row = CTL_ROWS[r];
      if (ACTIONS.includes(row)) { for (let c = 0; c < 2; c++) if (inRect(mouse, ctlCellRect(r, c))) { ctl.row = r; ctl.col = c; } }
      else if (inRect(mouse, { x: 470, y: ctlRowY(r) - 21, w: 710, h: 26 })) ctl.row = r;
    }
    if (mouse.click && inRect(mouse, padHeaderRect)) {        // the controller column's title: XBOX <-> GAMECUBE buttons
      ctl.padSet = ctlGC() ? 'pad' : 'gcPad'; menuSfx('move'); mouse.click = false;
    }
    if (mouse.click) {
      if (CTL_ROWS[ctl.row] === 'preset') {                  // the preset row's own buttons
        if (inRect(mouse, presetRect('prev'))) switchPreset(-1);
        else if (inRect(mouse, presetRect('next')) || inRect(mouse, presetRect('name'))) switchPreset(1);
        else if (inRect(mouse, presetRect('nw'))) newPreset();
        else if (inRect(mouse, presetRect('rename'))) renamePreset();
        else if (inRect(mouse, presetRect('del'))) deletePreset();
      } else if (ACTIONS.includes(CTL_ROWS[ctl.row]) && inRect(mouse, ctlPlusRect(ctl.row, ctl.col))) ctlActivate(true);   // the + button
      else ctlActivate();
    }
  }
  if (mouse.right) closeControls();
  mouse.click = mouse.right = mouse.moved = false;
}
function drawControls() {
  withMenuDrawing(() => {
    drawMenuBackground();
    slantRect(-20, 16, 470, 56, 26, '#a8261e');
    text('CONTROLS', 28, 55, 22, '#ffffff');
    text('SAVED AUTOMATICALLY  -  ESC / B = BACK', W - 30, 52, 9, '#ffd23f', 'right');
    text('KEYBOARD', 640, 104, 12, '#ffd23f', 'center');
    const hh = inRect(mouse, padHeaderRect);                // click it (or G) to switch which controller's buttons you see
    sctx.fillStyle = hh ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)'; sctx.fillRect(padHeaderRect.x, padHeaderRect.y, padHeaderRect.w, padHeaderRect.h);
    text('<  ' + (ctlGC() ? 'GAMECUBE CONTROLLER' : 'XBOX CONTROLLER') + '  >', 1010, 104, 11, ctlGC() ? '#9a7aff' : '#45b6e8', 'center');
    const pads = getPads().filter(g => g && g.connected).length;
    const gcs = getPads().filter(g => g && g.connected && g.gc).length;
    text(pads ? pads + ' CONTROLLER' + (pads > 1 ? 'S' : '') + ' CONNECTED' + (gcs ? ' (' + gcs + ' GAMECUBE)' : '') : 'NO CONTROLLER DETECTED - PLUG ONE IN AND PRESS A BUTTON', 1010, 124, 7, pads ? '#a8ecff' : '#806b5a', 'center', false);
    if (!pads && !IS_ANDROID) text(STEAM_PAD_HINT, W / 2, 84, 7, '#9fb3c8', 'center', false);   // (between the title and the column headers)
    CTL_ROWS.forEach((row, r) => {
      const y = ctlRowY(r), sel = ctl.row === r;
      if (row === 'preset') {                               // which PRESET you're editing
        text('PRESET', 60, y, 11, sel ? '#ffffff' : '#ffd23f', 'left', false);
        for (const k of Object.keys(PRESET_BTNS)) {
          const b = presetRect(k), hov = inRect(mouse, b), dis = (k === 'rename' || k === 'del') && ctl.profile === 'DEFAULT';
          sctx.fillStyle = k === 'name' ? (sel ? '#ffd23f' : 'rgba(255,255,255,0.1)') : hov && !dis ? '#ffffff' : 'rgba(255,255,255,0.06)';
          sctx.fillRect(b.x, b.y, b.w, b.h);
          const lbl = { prev: '<', next: '>', name: ctl.profile, nw: 'NEW', rename: 'RENAME', del: 'DELETE' }[k];
          text(lbl, b.x + b.w / 2, b.y + 18, k === 'name' ? 10 : 8, k === 'name' ? (sel ? '#0e0c0c' : '#ffffff') : dis ? '#56493f' : hov ? '#0e0c0c' : '#ffffff', 'center', false);
        }
        return;
      }
      if (ACTIONS.includes(row)) {
        text(ACTION_LABEL[row], 60, y, 11, sel ? '#ffffff' : '#b4b4bb', 'left', false);
        for (let c = 0; c < 2; c++) {
          const cr = ctlCellRect(r, c), on = sel && ctl.col === c;
          const listening = ctl.listen && ctl.listen.action === row && ctl.listen.col === c;
          sctx.fillStyle = listening ? '#d63a2a' : on ? '#ffd23f' : 'rgba(255,255,255,0.06)';
          sctx.fillRect(cr.x, cr.y, cr.w, cr.h);
          const label = listening ? (ctl.listen.add ? (c === 0 ? 'PRESS A KEY TO ADD...' : 'PRESS A BUTTON TO ADD...') : (c === 0 ? 'PRESS A KEY...  (ESC CANCELS)' : 'PRESS A BUTTON...'))
            : c === 0 ? (editPreset().keys[row] || []).map(keyName).join(' / ')
            : (() => { const gc = ctlGC(), l = (editPreset()[ctl.padSet][row] || []).map(n => padBtnName(n, gc)).join(' / '), stick = ['left', 'right', 'up', 'down'].includes(row);
                       const st = editPreset().moveStick === 'right' ? 'R-STICK' : (gc ? 'STICK' : 'L-STICK');
                       return stick ? (l ? l + ' + ' + st : st) : (l || '-'); })();
          text(label, cr.x + cr.w / 2 - 14, cr.y + 17, label.length > 30 ? 7 : 8, on && !listening ? '#0e0c0c' : '#ffffff', 'center', false);
          if (!listening) {                                  // the + (add another button)
            const pr = ctlPlusRect(r, c), ph = inRect(mouse, pr);
            sctx.fillStyle = ph ? '#ffffff' : on ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.1)'; sctx.fillRect(pr.x, pr.y, pr.w, pr.h);
            text('+', pr.x + pr.w / 2, pr.y + 15, 10, ph ? '#0e0c0c' : on ? '#0e0c0c' : '#ffd23f', 'center', false);
          }
        }
      } else {
        const label = row === 'tapJump' ? 'TAP JUMP (STICK UP JUMPS):  ' + (editPreset().tapJump ? 'ON' : 'OFF')
                    : row === 'cStick' ? (ctlGC() ? 'C-STICK FLICK:  ' : 'RIGHT STICK (C-STICK) FLICK:  ') + C_STICK_LABEL[editPreset().cStick]
                    : row === 'moveStick' ? 'MOVE WITH:  ' + (editPreset().moveStick === 'right' ? 'RIGHT STICK  (LEFT STICK = C-STICK)' : 'LEFT STICK  (RIGHT STICK = C-STICK)')
                    : row === 'gcSetup' ? 'GAMECUBE SETUP  (ADAPTER BUTTONS WRONG? PRESS EACH ONE WHEN ASKED)'
                    : row === 'reset' ? 'RESET THIS PRESET TO DEFAULTS' : 'BACK';
        sctx.fillStyle = sel ? '#ffd23f' : 'rgba(255,255,255,0.06)';
        sctx.fillRect(470, y - 21, 710, 26);
        text(label, 825, y - 3, 9, sel ? '#0e0c0c' : '#ffffff', 'center', false);
      }
    });
    text('UP/DOWN TO CHOOSE, LEFT/RIGHT FOR KEYBOARD OR CONTROLLER, A / J / CLICK = SET IT', W / 2, H - 30, 8, '#8f8f98', 'center', false);
    text('+ / CONTROLLER X / CLICK THE +  =  ADD ANOTHER BUTTON TO IT (UP TO ' + CTL_MAX_BINDS + ')', W / 2, H - 14, 8, '#ffd23f', 'center', false);
    if (ctl.gcCal) {                                         // GAMECUBE SETUP: which button to press now
      const C = ctl.gcCal, [, label] = GC_CAL_STEPS[C.step];
      sctx.fillStyle = 'rgba(8,6,6,0.82)'; sctx.fillRect(-OX, -OY, SW, SH);
      sctx.fillStyle = '#1d1716'; sctx.fillRect(W / 2 - 360, H / 2 - 120, 720, 240);
      sctx.fillStyle = '#9a7aff'; sctx.fillRect(W / 2 - 360, H / 2 - 120, 720, 6);
      text('GAMECUBE SETUP  ' + (C.step + 1) + ' / ' + GC_CAL_STEPS.length, W / 2, H / 2 - 70, 12, '#9a7aff', 'center');
      text(C.wait ? 'LET GO...' : 'PRESS ' + label, W / 2, H / 2, label.length > 14 ? 16 : 22, C.wait ? '#8f8f98' : '#ffffff', 'center');
      text('ON THE GAMECUBE CONTROLLER', W / 2, H / 2 + 34, 9, '#b4b4bb', 'center', false);
      text('SPACE / CLICK = SKIP THIS ONE     ESC / RIGHT CLICK = CANCEL', W / 2, H / 2 + 90, 8, '#ffd23f', 'center', false);
    }
  });
}

// ---------------- HOME SCREEN + OPTIONS (notebook doodle style) ----------------
// The game opens here: DOODLE BROS scribbled across a page of notebook paper, little doodled fighters in the
// corners. Press any button, then pick PLAY / ONLINE / CONTROLS / OPTIONS (/ QUIT in the app).
// The menu music starts here and keeps playing (from wherever it's got to) on into character select.
const DOODLE_FONT = '"Permanent Marker", "Ink Free", "Segoe Print", "Patrick Hand", "Comic Sans MS", cursive';
const INK = '#1d1b2a', MARKERS = ['#e8433a', '#2f7fe0', '#f29a1f', '#3fae49', '#9a4fd6', '#e83a8e'];
const home = { phase: 'title', sel: 0 };
// UPDATES (desktop app): the status shows on the home screen, and once a new version has downloaded, UPDATE NOW
// appears at the top of the menu - it installs it and restarts the game straight into the new version
const appUpdate = () => (window.appInfo && window.appInfo.getUpdate ? window.appInfo.getUpdate() : { state: 'none' });
// The game checks for new versions every 2 minutes while it's open; F5 (or clicking the status line) checks right
// now - or, when an update is ready, applies it (quick updates just reload the game: about a second).
function updateStatusText() {
  const u = appUpdate(), v = u.version ? ' v' + u.version : '';
  const here = window.appInfo && window.appInfo.version ? ' (v' + window.appInfo.version + ')' : '';
  if (u.state === 'checking') return 'CHECKING FOR UPDATES...';
  if (u.state === 'downloading') return (u.quick ? 'GETTING UPDATE' : 'DOWNLOADING FULL UPDATE') + v + '  ' + (u.percent || 0) + '%';
  if (u.state === 'ready') return 'UPDATE' + v + ' READY - PICK UPDATE NOW (OR PRESS F5 / R2)';
  if (u.state === 'building') return 'NEW VERSION' + v + ' - WAITING FOR GITHUB TO FINISH BUILDING IT...';
  if (u.state === 'latest') return (u.applied && u.applied === (window.appInfo && window.appInfo.version) ? 'UPDATED TO v' + u.applied : 'UP TO DATE' + here) + '  -  F5 / R2: CHECK AGAIN';
  if (u.state === 'error') return 'COULD NOT CHECK FOR UPDATES - F5 / R2: TRY AGAIN';
  return null;
}
const canApplyUpdate = () => scene !== 'fight' && !netplay && !window.sbNetOpen;   // (never mid-match or in an online lobby)
function updateKey() {                 // F5 / clicking the status line
  const ai = window.appInfo; if (!ai || !ai.checkUpdate) return;
  if (appUpdate().state === 'ready') { if (canApplyUpdate()) ai.installUpdate(); }
  else ai.checkUpdate();
}
addEventListener('keydown', e => { if (e.key === 'F5') { e.preventDefault(); updateKey(); } });
// A small note in the top-right corner (everywhere but the home screen, which has its own status line) when a new
// version is downloading or ready. During a fight it only shows for a few seconds, so it never gets in the way.
const updToast = { key: '', t: 0 };
// ANDROID: no controller connected = nothing works - say so, big, over everything
function drawAndroidPadPrompt() {
  if (!IS_ANDROID || getPads().some(g => g && g.connected)) return;
  withMenuDrawing(() => {
  sctx.fillStyle = 'rgba(8,6,6,0.88)'; sctx.fillRect(-OX, -OY, SW, SH);
  text('CONNECT A BLUETOOTH CONTROLLER', W / 2, H / 2 - 30, 22, '#ffd23f', 'center');
  text('Doodle Brothers on Android is played with a controller - pair one in your phone’s Bluetooth settings.', W / 2, H / 2 + 14, 9, '#ffffff', 'center', false);
  text('Xbox / PlayStation / Switch Pro / a pair of JOY-CONS (they count as one) all work.  Then press A.', W / 2, H / 2 + 38, 9, '#b4b4bb', 'center', false);
  });
}
function drawUpdateToast(dt) {
  drawAndroidPadPrompt();
  const u = appUpdate();
  const key = u.state === 'ready' ? 'ready' + u.version : u.state === 'downloading' ? 'dl' + u.version : '';
  if (key !== updToast.key) { updToast.key = key; updToast.t = 0; }
  updToast.t += dt;
  if (!key || scene === 'home' || (scene === 'fight' && updToast.t > 6)) return;
  const ready = u.state === 'ready';
  const txt = ready ? 'UPDATE v' + u.version + ' READY  -  ' + (canApplyUpdate() ? 'PRESS F5 / R2 TO UPDATE' : 'F5 / R2 AFTER THE MATCH')
                    : 'DOWNLOADING UPDATE v' + u.version + '  ' + (u.percent || 0) + '%';
  withMenuDrawing(() => {
    sctx.font = `20px ${MARKER_FONT}`; sctx.textAlign = 'right';
    const w = sctx.measureText(txt).width + 24;
    const x = scene === 'fight' ? W - 12 : W / 2 + w / 2, y = scene === 'fight' ? 12 : 70;   // (menus: centred, under the header bar)
    sctx.globalAlpha = scene === 'fight' ? Math.min(1, (6 - updToast.t) * 2) : 1;
    sctx.fillStyle = 'rgba(14,12,20,0.85)'; sctx.fillRect(x - w, y, w, 30);
    sctx.fillStyle = ready ? (Math.floor(performance.now() / 500) % 2 ? '#ffd23f' : '#ffffff') : '#9fd8ff';
    sctx.fillText(txt, x - 12, y + 21);
    sctx.globalAlpha = 1; sctx.textAlign = 'left';
  });
}
// ---------------- MOVESETS (home menu): every character's moves for every input, and what makes their kit unique ----------------
// Each entry: blurb + sections. A section is { title, rows: [[input, move name, what it does], ...] } or
// { title, notes: [lines...] } for the mechanics. LEFT / RIGHT picks the character, UP / DOWN (or the mouse wheel) scrolls.
const MS_STD_THROWS = { title: 'GRAB (U) + DIRECTION', rows: [
  ['GRAB', 'Grab', 'Grabs whoever is right in front of you - grabs beat shields. Tap J while holding them to pummel.'],
  ['FWD / BACK / UP / DOWN', 'Throws', 'Throws them that way. Down throws set up combos; forward / back throws near the edge set up KOs.'] ] };
const COLBY_SECTIONS = {
  ground: { title: 'GROUND J (WITH THE SCYTHE)', rows: [
    ['J', 'Chidori Impale', 'A Chidori through them, then slams them over his head into the ground and lays into them with lightning kicks while they are down.'],
    ['SIDE J', 'Reaper Tornado', 'Whirls round with the scythe held out at arm\'s length: three spins (the last one launches), then he has to start it again.'],
    ['UP J', "Reaper's Arc", 'His scythe up slash: a quick arc swept up over his head.'],
    ['DOWN J', 'Axe Kick', 'His heel comes down on their head - on the ground they bounce up for a follow-up.'],
    ['RUN + J', 'Reaper Wheel', 'Springs into a somersault with the scythe locked out - the blade carves a full 360.'] ] },
  air: { title: 'AIR J', rows: [
    ['AIR J', 'Reaper Cyclone', 'The scythe whips flat around him over two full spins: 3 cuts, the last one launches.'],
    ['AIR FWD J', 'Reaper Somersault', 'A front flip with the scythe locked out in both hands - a 360 slice in front.'],
    ['AIR BACK J', 'Reaper Backflip', 'A backflip that carves the blade round behind him.'],
    ['AIR UP J', "Reaper's Arc", 'The same scythe up slash in the air.'],
    ['AIR DOWN J', "Reaper's Undercut", 'Hops up and sweeps the scythe in a big arc right underneath himself.'] ] },
  k: { title: 'K (SCYTHE SPECIALS)', rows: [
    ['K, K, K', 'Horizontal Slash > Reaping Pull > Diagonal Cleave', 'A 3-hit scythe string with long reach. Hold K on the last one to charge it.'],
    ['SIDE K', "Reaper's Toss", 'Hurls the scythe. It flies, then HOVERS spinning (chips anyone who touches it) - press K to call it back. If not, it drops and sticks: walk over and press K to pick it up.'],
    ['UP K', "Reaper's Aether", 'His recovery: hurls the scythe straight up (impaling anyone next to him), warps up to it and spins back down with it. On the ground it needs 1.1s before he can use it again; anyone impaled can Z vanish off the blade or MASH to struggle free.'],
    ['DOWN K', 'Reaper Whirl', 'A full 360 spin with the scythe out at waist height - hits everything around him.'],
    ['AIR K', 'Crescent Wheel', 'Spins a full circle with the scythe at arm\'s length: a cut, then a launching cut.'],
    ['AIR FWD K', 'Sky Reaper', 'A big diagonal cleave - the very end of the swing SPIKES.'],
    ['AIR BACK K', 'Backhand Reap', 'A flat swing round to behind him.'],
    ['AIR DOWN K', 'Grave Drop', 'Raises the scythe, then dives with it plunged straight down (spike).'] ] },
  bare: { title: 'BARE-HANDED (AFTER THROWING THE SCYTHE)', rows: [
    ['K, then J / K...', 'Kick String', 'K starts it (J and K carry it on): his bare-handed 7-hit kick string - high kicks and spinning hooks, finished with a spinning gut kick. Mix in K for the punches.'],
    ['J (GROUND OR AIR)', 'Jajanken', 'The stance - his aura gathers in his fist, the longer the harder. LEFT / RIGHT = a big hop that way. Then J = ROCK (a giant lunging punch that LAUNCHES), K = PAPER (a projectile - and the palm sends incoming shots back), BLOCK = SCISSORS (a huge lunging rising slash that cuts through any shot - beams and thrown weapons too).'],
    ['SIDE J, J, J', 'Flying Spin Kicks', 'Three flying spinning kicks, each one carrying him forward off his feet. Press J again for the next - the third sends them flying.'],
    ['UP J (GROUND)', 'Corkscrew Kick', 'Flips upside down and drills straight up, feet first - four full turns, with a WIDE reach. Anyone he catches is carried up with him, hit once a turn, and the fourth turn kicks them off the top. Hold left / right to steer a little.'],
    ['AIR UP J', 'Corkscrew Kick', 'The same wide drill in the air. It lifts him once a jump - after that he drills in place.'],
    ['DOWN J', 'Inferno Axe Kick', 'A blazing axe kick.'],
    ['RUN + J', 'Stormfire Kick', 'Off the run: a flying kick that skims low along the floor, fire and lightning streaming off his heel. Strongest as it starts.'],
    ['AIR J / FWD / BACK / UP / DOWN', 'Split Kick Spin / Air Dash Kick / Back Spin Kick / Dragon Bicycle / Meteor Punch', 'His bare-handed airs - Meteor Punch spikes.'],
    ['SIDE K', 'Annihilator', 'A charged rush punch - hold K to wind it up. Charging (any bare-handed punch) adds damage, not knockback.'],
    ['UP K', 'Rising Uppercut', 'His bare-handed recovery.'],
    ['DOWN K', 'Time Stop / Dash Chokeslam', 'With a FULL time meter - scythe or bare-handed (fills fast - about 7 landed hits): a purple aura that freezes anyone it touches in time, up to 1.7 seconds (hits on them do their damage, but NO knockback - they are not launched when time starts again). Otherwise a dashing chokeslam.'],
    ['K (NEAR THE SCYTHE)', 'Pick Up', 'Picks his scythe (or ANY weapon lying on the floor) back up.'] ] },
};
const MOVESETS = {
  BASICS: { blurb: 'How every fighter works. Pick a character with LEFT / RIGHT to see their whole kit.', sections: [
    { title: 'CONTROLS (KEYBOARD - CHANGE THEM IN CONTROLS)', rows: [
      ['A / D', 'Move', 'Walk. Double-tap to RUN.'],
      ['W / SPACE', 'Jump', 'Jump, then jump again in the air. Tap = short hop.'],
      ['J', 'Physical attack', 'Punches, kicks, weapon swings. Add a direction for a different move.'],
      ['K', 'Ranged / special', 'Each character\'s specials. Add a direction for a different move.'],
      ['U', 'Grab', 'Grab, then a direction to throw.'],
      ['I', 'Ultimate', 'Full meter = TRANSFORM. Transformed = ULTIMATE (hold DOWN for a second ultimate if they have one).'],
      ['SHIFT / L', 'Shield', 'Hold to block. With a direction = roll / spot dodge. In the air = Z VANISH (air dodge).'],
      ['Y / X / Z', 'Taunts', 'Up / side / down taunt.'] ] },
    { title: 'UNIVERSAL MECHANICS', notes: [
      'SMASH ATTACKS: hold J on side / up / down J to charge many of them - the longer, the harder.',
      'J + JUMP together = a short-hop air attack. Combo strings: keep tapping J (or K) to flow into the next hit.',
      'PERFECT BLOCK: shield right as a hit lands = no damage, a full shield, and they STAGGER - an OPENING: your next attack comes out extra fast. There is no automatic counter: you have to punish them yourself.',
      'PARRY BACK: staggered from a perfect block? Press shield ONCE, right as their punish is about to land, to perfect-block it back - and now the opening is yours. Mistime it and you stay open a little longer. Two equal fighters can trade parries back and forth until someone slips.',
      'BLUE DOTS = dodges / Z vanishes left. Spend them all and you get TIRED (slower, less safe dodges). They come back on the ground.',
      'ULTIMATE METER: fills as you take damage (and slowly over time). Full = press I to transform. While transformed the meter drains - press I to fire your ultimate before it runs out.',
      'GRABS beat shields. Throws do set damage; forward / back throws near the edge are KO setups.',
      'DAMAGE %: the higher it is, the further you fly. Get knocked past the edge of the screen = lose a stock.' ] } ] },
  COLBY: { blurb: 'Taekwondo kicks and a long-reach scythe. Throw the scythe away and he becomes a bare-handed brawler with a whole second moveset.', sections: [
    COLBY_SECTIONS.ground, COLBY_SECTIONS.air, COLBY_SECTIONS.k, COLBY_SECTIONS.bare,
    { title: 'GRAB (U) + DIRECTION', rows: [
      ['FWD / BACK', "Reaper's Run", 'Chokes them up by the neck, slams them down and sprints them along the floor to the edge, then hurls them out low - set up for a spike.'],
      ['UP', 'Sky Spin', 'Leaps high with them, spins 3-4 times, then throws them into the stage so they bounce up for a combo.'],
      ['DOWN', 'Thunder Knee', 'Throws them flat, leaps up spinning and crashes down knees-first - lightning strikes as he lands.'] ] },
    { title: 'TRANSFORM + ULTIMATES (I)', rows: [
      ['I (FULL METER)', 'Scythe Clone', 'A second Colby steps out with his own scythe and fights beside you until the meter runs out. It gets round behind them, cuts in whenever your combo is about to drop and knocks them back to right in front of you. It can be knocked off the stage, but it comes back - and nothing that hits it hurts you. The catch: you both take 1.35x knockback until it ends.'],
      ['I (TRANSFORMED)', 'God of Combat', 'Bare-handed: flashes in at the nearest foe (perfect blockable) - "I\'VE HAD ENOUGH!" - he blinks around every blow they throw, leaving blue after-images behind, then lays into them on the beat of the music - and one final punch, seen from three angles, that shatters their skull and blasts them flat across the stage (KOs from 180% - the heavyweights from 220%).'],
      ['DOWN + I (TRANSFORMED)', 'God Speed: Lightning Blade', 'Zips through them from both ends of the screen and from above, binds them in lightning chains, charges his strongest Chidori and drives it through their heart. Opens with a lightning-fast Chidori RUSH that has to hit.'] ] },
    { title: 'COMEBACK', rows: [ ['KNOCKED OUT WITH A FULL METER (ONCE A MATCH)', 'Last Stand', 'He never goes out: right there where he was knocked out, he POWERS UP in a cyan flame (8% faster for the rest of the match) - then he is gone, straight at WHOEVER KNOCKED HIM OUT. Then a BRAWL - fist against fist, trading blows - and twice he SLOWS TIME on them: the world goes grey, and it is all him, a hit on every beat from every side, so fast his own blue lightning hangs in the air behind him. He slams them into the ground in a pillar of dust (perfect block the slam to stop it) - and as they stagger up, one GIANT final punch blasts them all the way to the edge of the stage.'] ] },
    { title: 'WHAT MAKES HIM UNIQUE', notes: [
      'BLEED: every scythe hit (and the thrown scythe) adds a stack of bleed - up to 10 stacks, each doing 0.5% every 2 seconds.',
      'TWO MOVESETS: with the scythe he has reach and bleed; without it he is a fast puncher with the Annihilator and Time Stop.',
      'TIME METER: fills as he lands hits - at full, bare-handed down K is TIME STOP.',
      'DISARMED: Colten\'s grab can rip the scythe out of his hands - he fights bare-handed until he picks it back up after Colten throws it.' ] } ] },
  LANCE: { blurb: 'A one-armed ki fighter: fast combos, beams and discs, and a ki mark that lets him teleport right behind you.', sections: [
    { title: 'GROUND J', rows: [
      ['J x9', 'Kick String', 'A nine-hit juggle that carries them BOTH higher into the air with every kick - rising kick, spinning backfist, back kick, hop kick, high side kick, two aura kicks, gut side kick - until the AXE KICK brings the two of them crashing down. Stop any time to go into something else. Hold the first J for a power kick that sends them flying.'],
      ['SIDE J', 'Shuriken Kick', 'A spinning kick.'],
      ['UP J', 'Crescent Flip Kick', 'He springs up into a BACKFLIP, his foot slashing up from in front of him, straight over his head and round behind. A JUGGLER: it sends them straight up, not too far - follow them up.'],
      ['DOWN J', 'Solar Flare', 'A blinding flash - a small white sphere of light bursts out all round him. Anyone caught in it is blinded: stuck in hitstun right where they stand, wide open.'],
      ['RUN + J', 'Rocket Headbutt', 'Launches himself flat out, head first, straight through them and out the far side.'] ] },
    { title: 'AIR J', rows: [
      ['AIR J', 'Aura Burst', 'Crowd control: his aura BLOWS OUT all round him like in DBZ - hits everyone close on every side, stuns them for a moment and knocks each of them straight away from him.'],
      ['AIR SIDE J', 'Scissor Kick', 'A lunging flying scissor kick - he turns to face whichever side you hold. One leg scissors up, the other snaps down and sends them.'],
      ['AIR UP J', 'Crescent Flip Kick', 'The same backflip kick in the air: up and over his head - keep them up there.'],
      ['AIR DOWN J', 'Spinning Axe Kick', 'A spinning heel brought down on them.'] ] },
    { title: 'K (KI)', rows: [
      ['K (HOLD)', 'Kamehameha', 'Hold to charge, let go to fire a beam that hits over and over - it has NO range cap: it keeps going till it fades, straight THROUGH people, hitting everyone in its line. AIM IT while charging: the last direction you press decides where it fires - left / right / UP on the ground, and DOWN too in the air (up launches, down spikes). Z VANISH while charging = blink (up to 3 times, still charging). With someone MARKED = Instant Transmission behind them and fire at once.'],
      ['BLOCK, BLOCK (IN THE AIR)', 'Flight', 'Double-tap BLOCK in the air and he FLIES - every direction, no gravity. Double-tap BLOCK again while flying = an air dash straight at the opponent (two per flight). It lasts 5 seconds - then he is tired and drops out of it.'],
      ['SIDE K', 'Destructo Disc', 'A spinning disc of ki that flies out and comes back like a boomerang - it cuts on the way out AND back (and can nick him).'],
      ['UP K', 'Rising Axe Kick', 'His recovery: flips upward driving his heel up - carries them up with him, then pops them higher to keep the combo going.'],
      ['DOWN K (TAP)', 'Kaioken', 'Toggles KAIOKEN: x1 > x3 > x10 > off. More damage (+15 / +25 / +40%) and a little more speed (+2 / +4 / +6%) at each level, but it strains him (1% / 1.6% / 2.7% damage every second).'],
      ['DOWN K (HOLD, GROUND)', 'Ki Charge', 'The DBZ power-up scream: his aura swells out round him and slowly fills his ultimate meter (full in about 7 seconds) so he can transform. He is wide open - any hit knocks him out of it, and only letting go, BLOCK or Z VANISH gets him out. Not while his meter is in use.'] ] },
    { title: 'GRAB (L)', rows: [
      ['GRAB + SIDE', 'Bakuretsu Masho', 'A gut kick - they hang folded over his foot for a second while his aura blazes out behind him, then the kick drives them away.'],
      ['GRAB + DOWN', 'Special Beam Cannon', 'Shoves them off, hops back charging two fingers at his forehead, then fires the drilling spiral beam straight through them.'],
      ['GRAB + UP', 'God Bind', 'Thrusts his open palm at them - they are lifted and held FROZEN in a red aura for 2 seconds. Hits on them pile up and all land when it lets go.'] ] },
    { title: 'TRANSFORM + ULTIMATES (I)', rows: [
      ['I (FULL METER) #1', 'SUPER SAIYAN', 'Golden hair and aura: +10% damage, +18% move speed, attacks 18% faster. It STAYS ON when the meter runs out - and through KOs.'],
      ['I (FULL METER) #2', 'SUPER SAIYAN 2', 'A full cutscene to Day of Fate (the red line, the lava sea of ki) - then lightning crackles round his aura: +20% damage, +32% move speed, attacks 32% faster. Also stays on when the meter runs out, and through KOs.'],
      ['I (FULL METER) #3', 'ULTRA INSTINCT', 'Only from Super Saiyan 2. He VANISHES (untouchable) and reappears right over whoever is ahead of him, smashing them down - it has to land (Z vanish it as he strikes, or a perfect block repels it and staggers him; a miss still transforms him, with no beating). If it lands: a 30-second cutscene timed to his theme. "HERE IT COMES" - he YELLS and transforms, slips three punches, walks past as the kicks land behind him, then takes them apart with one unbroken string of kicks, on the floor and in the air, and finishes with a Kamehameha. In it he keeps Super Saiyan 2\'s buffs, +1 Z vanish dot and AUTO DODGE. When its meter runs out (the ONLY thing that resets him) he drops back to base and climbs again.'],
      ['I (TRANSFORMED)', 'Final Kamehameha', 'A full-power beam fired straight ahead across the whole stage. Quick to charge, and you can AIM it up, left or right (down too in the air). A one-hit KO on anyone already at 130%+ - below that it is a big hit.'],
      ['SIDE + I (TRANSFORMED)', 'Night Lion', 'He drops into a crouch and his ki boils up into a lion with him inside it - then he flies across the stage boot first, and the lion goes with him (dodge it, or perfect block it to repel him). If it connects, his boot goes into their ribs and he drives them along on the end of it while the lion tears at them. Then its jaws shut on them and the whole lion goes up at once, launching them - a sure KO on anyone who was already at 220% or more when he caught them. The blast catches anyone else standing close.'],
      ['DOWN + I (TRANSFORMED)', "It's My Turn", 'A mach-speed dash punch - whoever it hits is pulled into a brutal rush. A perfect block repels it.'] ] },
    { title: 'WHAT MAKES HIM UNIQUE', notes: [
      'KI MARKS: every separate ki attack that hits marks them (up to 3 marks, they last 6 seconds).',
      'MARK TELEPORT: Z VANISH in the air with someone marked = INSTANT TRANSMISSION right behind them. Each teleport uses ONE mark - let go of the shield between teleports.',
      'A Kamehameha fired by Instant Transmission never gives a mark back.',
      'FLY DASH: double-tap a direction to rocket at the opponent (strong, but punishable if it misses).',
      'AURA SHIELD: instead of a bubble, his aura flares up around him when he blocks.' ] } ] },
  HAILIE: { blurb: 'Kunimitsu meets Wraith: a knife, kunai she teleports to, a Rasengan and PORTALS. Extremely light - she flies far - but she hits HARD. One more jump than anyone.', sections: [
    { title: 'GROUND J', rows: [
      ['J x8', 'Mishima String', 'An eight-hit combo: a crouch dash into an ELECTRIC UPPERCUT, high kick, body blow and a handstand kick that sends them flying - then she DASHES IN after them with a floor sweep and a demon palm, FLIPS OVER with them to slam them through the floor, and finishes with a dash punch that launches. Stop any time to go into something else. Hold the first J for a charged uppercut.'],
      ['SIDE J', 'Phase Dash', 'She streaks across the stage in wide slashing arcs (Mythra style).'],
      ['UP J', 'Spin Slash', 'A spinning cyclone of flat side slashes - three cuts on both sides that keep them in it, then a big one that launches them up.'],
      ['DOWN J', 'Back-and-Forth', 'Still facing forward: a reverse-grip slash BEHIND her, then a quick slash in front.'],
      ['RUN + J', 'Slide Cut', 'A sliding cut that pops them up.'] ] },
    { title: 'AIR J', rows: [
      ['AIR J', 'Flip Slash', 'A full flip with the knife cutting all the way round her.'],
      ['AIR SIDE J', 'Double Roundhouse', 'Two roundhouse kicks.'],
      ['AIR BACK J', 'Back Slash', 'A cut behind her.'],
      ['AIR UP J', 'Rising Spin', 'A spin that LIFTS her (once a jump) and finishes with a slash right above her.'],
      ['AIR DOWN J', 'Edge Drop', 'A slash from her side straight down - it spikes.'] ] },
    { title: 'K', rows: [
      ['K (HOLD)', 'Rasengan', 'Hold to charge it (full: keep holding it). Let go and she keeps it in her hand - even through a Z vanish. TAP K: she runs in and drives it into them.'],
      ['SIDE K', 'Kunai', 'Throws a kunai - it STICKS in whoever it hits. Side K again: teleport to it. Stuck in someone: she teleports in with a stab, then a grab that throws them at her nearest portal (with a Rasengan in hand: the Rasengan instead). TWO can be stuck in someone at once: with one stuck, HOLD side K to throw a second (tap = teleport) - then teleport-strike twice in a row.'],
      ['UP K', 'Kunai Rise', 'THREE kunai: straight up and angled up to each side. Any that hit STICK (several can stack, on several people) and she teleport-strikes EVERY target in turn. None hit: she teleports up to the middle one (her recovery).'],
      ['DOWN K, DOWN K', 'Portal', 'Opens one end where she stands - down K again opens the other end where she is and she steps through. Anyone who touches an end comes out the other, and so do shots - even ultimate ones. (Each colour has its own portals.)'] ] },
    { title: 'DEFENCE + THROWS', rows: [
      ['BLOCK, BLOCK', 'Incorporeal', 'Double-tap block: she phases out for 4 seconds - nothing can touch her, but attacking pulls her straight back in. Block again to end it early.'],
      ['FORWARD / BACK THROW', 'Portal Hurl', 'Throws them straight at her nearest portal (they come out the other end) - no portal out: slammed into the ground.'],
      ['DOWN THROW', 'Portal Loop', 'Two portals open, one stacked over the other, and she slams them in: they fall through them forever, faster and faster - until she spinning-roundhouse kicks them out.'] ] },
    { title: 'TRANSFORM + ULTIMATE (I)', rows: [
      ['I (FULL METER)', 'THE VOICES', 'Harder, faster - and three AUTOMATIC phase-outs when a hit is coming.'],
      ['UP + I (TRANSFORMED)', 'Flying Raijin', 'A lunge - whoever it catches is ringed with kunai and cut from every side as she teleports between them (anyone close gets caught too), then the knife through the chest: a purely horizontal launch.'],
      ['I (TRANSFORMED)', 'Raijin Zero', 'Three marked kunai at the nearest enemy. If one lands, she is already there: a kick, a clone, cuts from every kunai at once - then a golden cloak goes up round her and she drives a RASENGAN into them from the front while the clone strikes from behind. Dodge or perfect block the kunai to get away.'],
      ['DOWN + I (TRANSFORMED)', 'Hall of Portals', 'One very fast kunai, thrown straight ahead. If it lands she is already there, kicking them across the stage into a portal - and out into a DOME OF PORTALS with her waiting in every one. She comes out of them one after another, cutting straight through them, faster and faster, before it all bursts. Jump or dodge the kunai, or perfect block it, to get away.'],
      ['SIDE + I (TRANSFORMED)', 'Rasengan Drop', 'One kunai. If it sticks, she teleports right above them and drops a fully charged RASENGAN on them - driven into the floor, then they bounce off it and fly STRAIGHT UP (off the stage: spiked down). Perfect block or dodge the kunai to stop it.'] ] } ] },
  FLAMEKING: { blurb: 'A wandering swordsman wreathed in living fire. Trap them in fire, bounce their shots back, and bury them in the floor.', sections: [
    { title: 'J', rows: [
      ['AIR J', 'Fireball Spin', 'He whirls round with a fireball blazing in each hand - they reach well past his fists, both sides at once. Two quick hits, then a bigger burst.'],
      ['SIDE J', 'Power Dunk', 'A rising LEFT UPPERCUT that carries them up into the air with him - then the RIGHT comes down in a flying superman punch that crashes them into the ground. He lands FIST FIRST: the slam hits anyone round it (and whoever he caught), and sends a wave of fire along the floor.'],
      ['AIR SIDE J', 'Flame Wave', 'A crescent wave of fire thrown round the front half of him - over his head, out in front, down to his feet - rolling outward. Taller than it is wide. He turns to face whichever way you hold.'],
      ['AIR UP J', 'Rising Flame Wave', 'The same wave, curling over the top of him - it covers the space just above him, but not far out to the sides.'],
      ['UP J', 'Rising Flame Wave', 'A GIANT crescent wave of fire curling round the top half of him - from one side, over his head, to the other - rolling outward.'],
      ['DOWN J', 'Falcon Kick', 'A fast flaming kick that rockets him a long way forward (diagonally down in the air). With a STORED fireball it goes further, faster and hits much harder - and uses the charge up.'],
      ['J, J, J', 'Uppercut > Low Kick > Headbutt', 'The headbutt drives them into the ground - BURIED, stuck in place (longer the more damage they have). Any hit pops them out.'] ] },
    { title: 'K (FIRE)', rows: [
      ['K (HOLD)', 'Fireball', 'Charge it up. BLOCK while charging to store the charge for later - a full charge stores itself. K again fires it.'],
      ['SIDE K', 'Fire Bolt', 'A short-range bolt. Where it hits someone - or where its range runs out - it EXPLODES into a burning aura that lasts a second - and it burns HARD. Anyone it hits, or who touches the aura at ANY point, is STUCK in it till it burns out, armor or not (touch it late and it flares back up, so it always holds you for most of a second) - or until a hit launches them hard enough to knock them out of it. Light hits just hurt them, and the more damage they have, the easier they are to knock out. A shield keeps you out, a perfect block sends the bolt back. One at a time, and it can\'t catch the same person again for about a second.'],
      ['UP K', 'Flame Dash', 'Burns in place for a moment, then rockets him a long way whichever way you hold. His recovery - and a way in to chase them down.'],
      ['DOWN K', 'Flame Bomb', 'Drops a fire bomb right where he is - on the floor it sits, in the air it floats slowly down - and a second later it BLOWS UP. Quick: lay as many as you like (up to 6 out at once).'] ] },
    { title: 'GRABS + THROWS', rows: [
      ['UP', 'Flaming Chokeslam', 'Fire bursts from his hand as he grabs them by the throat, leaps up with them and slams them down - the floor goes up in a Fire Bolt aura that holds them, burning.'],
      ['FWD / BACK', 'Flame Toss', 'A long throw out to the side - and as they reach the top of it he hurls two fireballs after them.'],
      ['DOWN', 'Flame Press', 'A quick body slam onto them, then he charges a flaming aura right there: it burns anyone inside, and holds the one he slammed in it the whole time it is out.'] ] },
    { title: 'TRANSFORMATION', rows: [ ['FULL METER + I', 'Blazing King', 'He hits 35% harder, burns with a blazing aura - and every hit he lands sets them BURNING: 1.2% a second for 3 seconds.'] ] },
    { title: 'ULTIMATE (TRANSFORMED)', rows: [ ['I', 'Prominence Burn', 'He plants himself and the fire gathers round him (aim it: up, left / right - or down in the air)... then a HUGE BEAM OF FIRE pours out of him, burning for 2 seconds.'], ['SIDE + I', 'Amaterasu', 'He shuts his eyes... a tear of blood... then they snap open and BLACK FIRE pours out the way he faces. Whoever it touches burns with a black flame that never goes out till they are knocked out: 2.5% a second, the whole time.'] ] },
    { title: 'COMEBACK', rows: [ ['KNOCKED OUT ON ANY STOCK WITH A FULL METER (ONCE A MATCH)', 'Falling Sun', 'He hangs where he was knocked out and burns: his aura grows bigger and hotter, hurting him and anyone inside it. Then he dashes at WHOEVER KNOCKED HIM OUT and grabs them (Z vanish or roll as he arrives to slip it, or perfect block it - then he burns out alone). He carries them up to the edge of space, burning brighter and brighter, turns over, and his jets drive them both back down. The slam KOs BOTH of them - and blows away anyone else close by. Both on their last stock = a draw.'] ] },
    { title: 'PASSIVE', rows: [ ['EVERY HIT', 'Burn Stacks', 'Every hit of his leaves a stack of BURN on them - up to 5 on anyone - each one burning them a little every second for 4 seconds. His own Flame Bombs and Fire Bolt fire can catch HIM too: the stacks burn him much less than anyone else (40%), and each one on him makes his hits 6% harder.'], ['HEAT RISES', 'Extra Jump', 'One more air jump than everyone else - it bursts out of a column of fire.'], ['THE HIGHER HIS %', 'Burning Rage', 'The more hurt he is, the harder he hits: +1% damage for every 4% he is on, up to +50% at 200%.'] ] } ] },
  OLDMAN: { blurb: 'A tiny old master who fights like a Tekken stance fighter: Taido footwork and hard-hitting Mishima karate. Small and light - but fast and relentless.', sections: [
    { title: 'J (MISHIMA KARATE)', rows: [
      ['J, J, J, J', 'Spinning Demon > Demon Uppercut', 'Three full spinning kicks: he turns his back and whips his heel round at their head, then sweeps their shins, then sweeps them again. The fourth J drives up into an uppercut that pops them straight up. Land the first kick and they\'re CAUGHT in the whole string as long as you keep going. If the uppercut lands, UP K cancels it into the Kamehameha Rocket.'],
      ['UP J (TAP J AGAIN)', 'Wind God Fist', 'The Mishima uppercut. Tap J again while he crouches into it for an ELECTRIC: purple lightning, hits much harder.'],
      ['SIDE J (HOLD)', 'Demon Paw', 'A chargeable, electric palm strike.'],
      ['DOWN J', 'Hell Sweep', 'A low sweep both ways that trips them up.'],
      ['AIR J', 'Cartwheel', 'Arms and legs flung wide, he wheels over twice - fast: four quick hits all round him, the last knocks them away.'],
      ['AIR SIDE J', 'Giant Knee', 'A huge flying knee driven out the way he\'s facing.'],
      ['AIR UP J', 'Flip-Kick Spike', 'He TELEPORTS to whoever\'s above him (once a jump) and comes out of it in a front flip, driving his heel straight down on them - a SPIKE. Nobody above him: just the flip kick where he is.'],
      ['RUN + J', 'Flying Scissor Kick', 'Launches himself flat out off the run, legs pedalling: four quick kicks carry them along, then a big boot sends them flying. Covers a lot of ground.'] ] },
    { title: 'STANCES', rows: [
      ['SIDE K', 'Sentai', 'A lightning-fast dash in, low to the floor, from well out of reach. Then J = Sentai Flip Kick (launcher), K = Spinning Demon (KO kick), DOWN = Hell Sweep.'],
      ['DOWN K', 'Weave Counter', 'A counter stance. Works in the air too (he hangs there while he waits). If anything hits him in it - even a shot or a beam from right across the stage - the hit lands on a LOG in a puff of smoke, and he pops out right behind whoever did it for THOUSAND YEARS OF PAIN: both fingers up their backside, sending them flying.'] ] },
    { title: 'K', rows: [
      ['K (HOLD)', 'Kamehameha', 'Charges almost instantly, and the moment it\'s full it fires on its own - then KEEPS firing for as long as you hold K (up to 1.5 seconds). No range limit. Weaker than Lance\'s. AIM IT while it charges or fires: hold UP for straight up, DOWN (in the air) for down, or the other way to turn round.'],
      ['UP K', 'Kamehameha Rocket', 'Fires a Kamehameha straight DOWN under him - it blasts him up into a HEADBUTT. If someone is above him and close enough, he steers right into them - otherwise he goes straight up. He can CHAIN them in the air: every one after the first costs a Z vanish dot. The beam hits like a normal Kamehameha with no range limit: great for covering the side of the stage below him. His recovery.'] ] },
    { title: 'TRANSFORMATION', rows: [ ['FULL METER + I', 'Max Power', 'He bulks right up - huge, bare-chested, a third bigger - and hits 40% harder, with another 20% damage on top. HYPER ARMOR: he walks straight through 1 hit (it comes back 4 seconds after it\'s used). He stays like this through his ultimate too.'],
      ['DOWN + I (TRANSFORMED)', 'Evil Containment Wave', 'He crouches, powers up and throws out a green wave along the floor. If it catches them they\'re spun up in a whirlwind - then sucked down into a JAR. Stuck in the jar for 8 SECONDS they can only shuffle about and hop once - no attacks, no shield. Every hit on the jar still does its damage, but its knockback (+50%) is STORED: it all stacks up and goes off at once when the jar bursts.'] ] },
    { title: 'COMEBACK', rows: [ ['KNOCKED OUT ON HIS LAST STOCK WITH A FULL METER (ONCE A MATCH)', 'Max Power Kamehameha', 'The match stops: he hangs right where he was knocked out, bulks up to MAX POWER and charges - and on the SCREAM he fires a HUGE Kamehameha at whoever knocked him out (or the nearest opponent) - locked in the moment it fires. Anyone it touches is CAUGHT in it, taking damage all the way until the last blast launches them. Z vanish through it or PERFECT BLOCK it - or be blasted away. Then he has to make it back himself (every Z vanish refilled).'] ] } ] },
  STICKMAN: { blurb: 'The original: a balanced all-rounder with simple smash attacks and energy shots. The best place to start.', sections: [
    { title: 'GROUND J', rows: [
      ['J', 'Jab', 'A quick punch.'],
      ['SIDE J (HOLD)', 'Side Smash', 'A chargeable forward smash - his main KO move.'],
      ['UP J (HOLD)', 'Up Smash', 'A chargeable launcher straight up.'],
      ['DOWN J (HOLD)', 'Down Smash', 'A chargeable sweep that hits both sides.'] ] },
    { title: 'AIR J', rows: [
      ['AIR J', 'Neutral Air', 'A kick out around him.'],
      ['AIR FWD / BACK J', 'Forward Air / Back Air', 'Strikes in front / behind.'],
      ['AIR UP / DOWN J', 'Up Air / Down Air', 'Hits above / below - down air spikes.'] ] },
    { title: 'K (ENERGY)', rows: [
      ['K (HOLD)', 'Energy Ball', 'Hold to charge a bigger, stronger ball.'],
      ['SIDE K', 'Triple Shot', 'Three quick shots.'],
      ['UP K', 'Rocket Jump', 'His recovery: blasts himself upward.'],
      ['DOWN K', 'Shockwave', 'A burst of energy around him.'],
      ['AIR K', 'Star Burst', 'Four quick shots fired out in an X.'],
      ['AIR FWD K', 'Air Lance', 'A fast bolt angled forward and down that pierces through.'],
      ['AIR BACK K', 'Back Blast', 'Fires behind him - the recoil boosts him forward.'],
      ['AIR DOWN K', 'Bomb Drop', 'A heavy orb that falls and hits downward - he stalls in the air.'] ] },
    MS_STD_THROWS,
    { title: 'TRANSFORM + ULTIMATE (I)', rows: [
      ['I (FULL METER)', 'POWER UP', 'He hits harder and moves faster.'],
      ['I (TRANSFORMED)', 'Overdrive', 'A lunge - whoever it catches takes a blinding flurry and a big final hit.'] ] },
    { title: 'WHAT MAKES HIM UNIQUE', notes: [
      'No gimmicks - every input does what you\'d expect, which makes him the best character to learn the game with.',
      'Air K has its own set of shots, separate from his ground K.' ] } ] },
  HUNTER: { blurb: 'Triple H: the biggest fighter in the game - a slow, armored grappler. His RAGE takes him through two Super Saiyan forms - and a third as his last-stock comeback.', sections: [
    { title: 'GROUND J', rows: [
      ['J J J', 'Skull Breaker > Gut Buster > Iron Grip', 'A huge punch to the face, a huge kick to the gut - then he GRABS them. From the grab: a direction = that throw (or U = his chain grab).'],
      ['SIDE J', 'THE BROLY EXPRESS', 'A hyper-armored charge. Catch someone and he drags them face-first along the floor, then hurls them (at the edge: straight off it). A miss leaves him wide open.'],
      ['UP J (GROUND OR AIR)', 'Meteor Crusher', 'Grabs whoever is above him (no dash) - leaps up with them, then plummets down, blasting a green ki ball into their chest, and SLAMS them into the floor. Hyper armor.'],
      ['DOWN J, J, J, J, J', 'Broly Stomp', 'Stomps the ground, stepping FORWARD every time - keep pressing J for up to 5 in a row, marching right through them. Only hits low. The 5th launches. Hyper armor. After a full 5 there is a short cooldown before he can stomp that fast again.'],
      ['HOLD DOWN J', 'Tile Lift', 'Rips a whole floor tile out of the ground and hurls it forward, with a shockwave tearing along the floor in front of it. Charge it longer: the tile flies further, the shockwave runs longer, and both hit harder.'],
      ['RUN + J', 'Lariat Express', 'Barrels down the stage with his arm out. Hyper armor the whole way.'] ] },
    { title: 'K', rows: [
      ['K (HOLD)', 'Blaster Shell', 'He draws his arm back with green ki swirling in his palm, then throws a ki blast. Press K again right away for a second one from the other hand, just as big. Hold longer = bigger blasts. After his side J lands, his next two blasts HOME in on them (a Z vanish shakes them off).'],
      ['BLOCK, BLOCK (IN THE AIR)', 'Flight', 'Double-tap BLOCK in the air (no direction held) and he FLIES - every direction, no gravity. Double-tap BLOCK again while flying = an air dash straight at the opponent (two per flight). It lasts 5 seconds - then he is tired and drops out of it. Getting knocked away ends it, and a perfect block never starts it.'],
      ['SIDE K', 'Gigantic Buster', 'COMMAND GRAB. Slow, and he has to be right on top of them - but it goes through shields: lift, leap, SLAM. Miss it and he\'s stuck for a long time.'],
      ['AIR SIDE K', 'Gigantic Choke', 'Dives forward and down with hyper armor. Catches them by the throat and drives them into the floor.'],
      ['UP K', 'Gigantic Breaker', 'His recovery: a dash UP (steer it left / right) that grabs anyone in the way - then a ki EXPLOSION blasts them away and pushes him on up. Nobody caught: a smaller blast at the top.'],
      ['DOWN K', 'Gigantic Barrier', 'A SPHERE of green ki snaps up round him: it hits everyone caught in it, keeps burning anyone inside, and it is a SHIELD (hits and shots break on it - not ultimates). It holds for a second with him stuck inside - and every press of K in there sprays KI BLASTS out in random directions. Bigger with each rage form.'] ] },
    { title: 'GRAB (U)', rows: [
      ['U, THEN U, U, U', 'CHAIN GRAB: Arm Breaker > Backbreaker > Giant Swing', 'Press U again while holding them to go into the next link. They can mash out BETWEEN links.'],
      ['U, THEN A DIRECTION', 'Throws', 'His normal throws, at any point in the chain.'] ] },
    { title: 'RAGE', notes: [
      'The RAGE bar (on his card) builds slowly all match by itself - faster when he takes damage, and near LANCE.',
      'Full = he powers up: SUPER SAIYAN > LEGENDARY SUPER SAIYAN. In LEGENDARY the bar fills up again and HOLDS, flashing - that makes his comeback free. LEGENDARY SUPER SAIYAN 3 is only ever his comeback. Each form hits harder and is a little faster; the LEGENDARY forms make him BIGGER too.',
      'He KEEPS his form when he loses a stock.',
      'FORM ARMOR: in LEGENDARY SUPER SAIYAN he can soak 1 hit (he takes the damage but does not flinch), in LEGENDARY SUPER SAIYAN 3 he can soak 2. Each one comes back 2 seconds after it is used. Ultimates and throws still get through.',
      'COMEBACK: knocked out on his LAST or SECOND-TO-LAST stock with a FULL ult meter, in ANY form (once a match) = UNFAZED. In LEGENDARY with the RAGE bar FULL he does not even need the meter. UNFAZED: he is back on the stage and goes LEGENDARY SUPER SAIYAN 3, TELEPORTS to whoever knocked him out and drops them with ONE punch to the gut. They get up and throw A THOUSAND PUNCHES at him - he does not even flinch. Then he flicks them, once, and they are gone. He stays in that form, and keeps his damage.',
      'Only 3 Z vanishes (most fighters have 6) - the price for all the armor. Each rage form gives him one more: 4 as a Super Saiyan, 5 in Legendary, 6 in Legendary 3.' ] },
    { title: 'TRANSFORM + ULTIMATE (I)', rows: [
      ['I (FULL METER)', 'BERSERKER', 'Hits harder, moves faster - and grows again.'],
      ['I (TRANSFORMED)', 'Eraser Cannon', 'A huge green sphere over his palm - he hurls it and it explodes on whatever it touches. Z vanish through it, or perfect-block it back at him.'],
      ['DOWN + I (TRANSFORMED)', 'Gigantic Roar', 'A giant beam out of his mouth.'],
      ['I (LEGENDARY 3)', 'Dragon Fist', 'Replaces the Eraser Cannon at Legendary 3: a golden dash punch. If it lands he flies back round the stage, calls up a giant golden dragon that coils round him, then rockets in fist first - and the dragon swallows them whole and blasts them away.'],
      ['I WHILE HOLDING SOMEONE', 'Glacier Grind', 'ONE-ARMED: out on a frozen lake, he whirls them round overhead and slams them through the ice six times, leaps up with them and dives, then drags them back and forth across it by the throat and hurls them away. Works straight from a full meter.'] ] } ] },
  AIDEN: { blurb: 'Captain Heel: a four-armed skeleton pirate wrestler. Slow and heavy, hits like a truck, and a grappler - every hit throws cinders.', sections: [
    { title: 'GROUND J', rows: [
      ['J x7', 'Four-Arm Rush > Left Double Hammer > Right Double Hammer > Gigantic Headbutt', 'One full punch with each of his four arms, one per press - then both left fists, both right fists, and the headbutt. Every hit drags them back in, so the whole string connects. Hold the first J for a power punch.'],
      ['SIDE J (HOLD)', 'Massive Dropkick', 'Aim left or right while charging, then he launches himself feet-first - further and harder the longer you charge.'],
      ['UP J (HOLD)', 'Anchor Arc', 'Whips the anchor up over his head, front to back - made for juggling.'],
      ['DOWN J (HOLD)', 'Anchor Slam', 'Slams the anchor down into the floor.'],
      ['RUN + J', 'Dropkick', 'Leaps feet-first into them.'] ] },
    { title: 'AIR J', rows: [
      ['AIR J', 'Flame Spin', 'Whirls round with all four arms out, fire trailing - hits both sides.'],
      ['AIR FWD J', 'Giant Flying Knee', 'Catch them in the VERY first instant for a monster hit (fire, freeze, impact frame). Later = a weak bump.'],
      ['AIR BACK J', 'Back Dropkick', 'Both feet driven straight out behind him - one of his strongest air hits.'],
      ['AIR UP J', 'Anchor Arc', 'The anchor whipped up over his head.'],
      ['AIR DOWN J', 'Inferno Stomp', 'Both feet driven straight down - the first instant is a brutal spike.'] ] },
    { title: 'K (INCINEROAR SPECIALS)', rows: [
      ['K', 'Darkest Lariat', 'Spins with all four arms out like a whirlwind - steer it left / right. 5 hits, the last launches.'],
      ['SIDE K', 'Alolan Whip', 'Dashes forward grabbing anyone he runs into, whips them into the ropes - press K just as they bounce back for a CRITICAL lariat.'],
      ['UP K', 'Cross Chop', 'Leaps straight up, then dives down at an angle with his arms crossed.'],
      ['DOWN K', 'Revenge', 'A counter stance: get hit during it = NO damage, he blasts back and goes into BLAZE MODE (+25% damage for a while).'] ] },
    { title: 'GRABS + THROWS', rows: [
      ['FWD / BACK', 'RKO', 'Out of nowhere.'],
      ['UP', 'Spinning Piledriver', 'Locks their head between his knees, leaps and corkscrews, and sits them down head-first.'],
      ['DOWN', 'Giant Swing', 'Grabs their legs and spins round and round, then lets go.'],
      ['SPIN THE STICK 360 + GRAB', 'Spinning Piledriver (command grab)', 'A full circle on the stick, then grab: the piledriver from further away.'],
      ['GRAB + I (FULL METER)', "Dead Man's Deck Match", 'His grab ultimate - straight from a grab. Already at 150% or more when it ends? A sure KO.'] ] },
    { title: 'TRANSFORM + ULTIMATE (I)', rows: [
      ['I (FULL METER)', 'CAGE MATCH', 'A steel cage drops over him and everyone nearby - nobody can leave until he lands his ultimate.'],
      ['I (TRANSFORMED)', 'Pirate Ship Slam', 'A pirate ship comes crashing down - anyone in the cage cannot escape it. BLOCK it and your shield is guaranteed to SHATTER (dizzy, wide open); only a PERFECT BLOCK right as it lands saves you clean. Already at 150% or more? A sure KO.'],
      ['SIDE + I (TRANSFORMED)', 'Broadside Barrage', 'His ship sails in across the front of the screen and he leaps aboard. Move the crosshair and press J or K to fire her cannon: 8 cannonballs, and the last one is a big one. Nothing can touch him up there - but everyone can see where each ball will land, and run, dodge or block.'] ] },
    { title: 'COMEBACK', rows: [ ['KNOCKED OUT ON ONE OF HIS LAST TWO STOCKS WITH A FULL METER (ONCE A MATCH)', 'Cage Match: Pirate Ship Slam', 'He never goes out: he is back in the middle of the stage, the steel cage drops over him AND whoever knocked him out, and he goes straight into his Pirate Ship Slam. Shut in the cage there is no jumping it and no shielding it - a GUARANTEED hit.'] ] },
    { title: 'WHAT MAKES HIM UNIQUE', notes: [
      'HYPE: fill it by dealing damage (with anything), by grabbing people, or by taunting (Y / X / Z); it slowly drains. With no hype he only does 88% damage and is lighter. Full hype = full strength and full weight.',
      'HEAVY HITTER: every hit freezes longer, rocks the screen and throws CINDERS - they keep smouldering for a moment after.',
      'BLAZE MODE: from Revenge - he burns and hits 25% harder until it runs out.',
      'FOUR ARMS: his lower arms clamp onto you during his strings, so they connect from point-blank too.' ] } ] },
  COLBALIAS: { blurb: 'The final boss: a shadow-clone ninja. His clones fight beside him, throw him around, become his weapons and explode. Two meter bars.', sections: [
    { title: 'GROUND J', rows: [
      ['J J J J', 'Clone Catapult > Slingshot Sweep > Clone Vault > Twin Crush', 'He and his clones throw each other around: a clone is hurled into a flying kick, a clone shoves him into a slide, a clone vaults over them into an axe kick - then TWO clones punch their head from both sides at once.'],
      ['SIDE J (HOLD)', 'Red Chidori', 'Charge red lightning, then a clone spins him and HURLS him. On the ground he skims the floor and stops at the edge; in the air it is a huge rising throw. A hit IMPALES them right where it catches them - then he swings them up on his arm and THROWS them.'],
      ['UP J', 'Clone Launch Headbutt', 'A clone crouches, he steps into its hands and it heaves him skyward into a giant headbutt.'],
      ['DOWN J', 'Twin Axe', 'Three clones pop in high - one on either side of him and one right over the middle - and come crashing down with AXE KICKS.'],
      ['RUN + J', 'Demon Scissors', 'A flying flip that comes down on them legs-first, scissoring.'] ] },
    { title: 'AIR J', rows: [
      ['AIR J', 'Twin Spin', 'A clone pops in facing him, they grab hands and whip each other round two full turns - both of them hitting.'],
      ['AIR FWD J', 'Jumping Knuckle', 'A big overhand punch hammered forward.'],
      ['AIR BACK J', 'Devil Back Kick', 'A straight mule kick behind him.'],
      ['AIR UP J', 'Clone Swipe', 'Swings a clone\'s body in one big arc over his head.'],
      ['AIR DOWN J', 'Clone Falcon Dive', 'TWO clones appear above him and dive in flaming kicks - one forward, one back. Whoever they catch is CARRIED DOWN and spiked.'] ] },
    { title: 'K (SPECIALS)', rows: [
      ['K (HOLD)', 'Hellfire Shot', 'A charge shot - hold to power it up.'],
      ['SIDE K', 'Hell Missile', 'A slow bolt of hellfire that crosses the whole stage - a hit STUNS them for a moment.'],
      ['UP K', "Demon's Gaze", 'His recovery: he LOOKS at someone and marks them (a clone first, if one is out). Up K again = SWAP PLACES with them: afterimages of them both flicker up where they are about to land, then they cross over. In the air it gives him a lift. Whoever he swaps into the air gets +3 Z vanishes until they land or are knocked out.'],
      ['DOWN K', 'Shadow Clones', 'Summons a clone that fights on its own (costs one blue dodge dot). 1 out at once in a 1v1 (2 in Sage Mode, +1 for every opponent past the first, +1 with a full DEMON meter) - with room for more, one press summons two.'],
      ['DOWN K (FULL D-E-M-O-N)', 'Demon Clone', 'With a full D-E-M-O-N meter he can summon ONE clone past his limit. The meter is only spent when he does - and he has to fill it again for the next one.'] ] },
    { title: 'GRAB (U) + DIRECTION', rows: [
      ['FWD / BACK', 'Volleyball Spike', 'A one-handed shoulder throw half the stage away - a clone SETS them, and he leaps up and SPIKES them.'],
      ['UP', 'Sky Throw', 'The highest throw in the game.'],
      ['DOWN', 'German Suplex', 'Drives them head-first into the floor - then four clones and him stomp them into the ground.'] ] },
    { title: 'TRANSFORM + ULTIMATES (I) - TWO BARS', rows: [
      ['I (ONE BAR FULL)', 'SAGE MODE', 'Transforms on one bar (the other stays saved). Sage Mode: he and his clones hit harder and move faster, +1 clone out at once, his clones take +1 hit - and once every 5 seconds he AUTO DODGES a hit (orange chakra rises off him when it is ready).'],
      ['I (TRANSFORMED)', '100-Type Guanyin Bodhisattva', 'A giant hundred-armed statue rises behind him and pummels them. Locks on from anywhere.'],
      ['DOWN + I (TRANSFORMED)', 'Shadow Clone Rush', '25 clones fight them one exchange at a time - every clone comes in its own way (running, leaping, diving, vaulting over them, rising out of the ground, tornado-spinning in...) with its own combo, and every one gets countered with a move from THEIR OWN kit (weapon slashes, grapple slams, kicks, ki, fire) - then he teleports behind them for a dead-flat launching punch to the back of the head.'] ] },
    { title: 'COMEBACK', rows: [ ['KNOCKED OUT ON HIS LAST STOCK WITH ONE FULL BAR (ONCE A MATCH)', 'The Endless Army', 'A cutscene, the same every time: he is back near the edge of the stage, kneeling, hands together - and whoever knocked him out is LOCKED into it. A PILLAR of red light comes down behind him and his clones walk out of it - a whole ARMY - and charge. One after another they take every clone apart: knees, kicks, throws, slams - but now and then a blade gets through. Surrounded in the air, they blow five away in a dome of cyan light; buried under three, they burst out; then a streak of light through a whole line of them, and a SWORD - cut after cut through the rest. Every clone that gets through costs them. Then the match goes on.'] ] },
    { title: 'WHAT MAKES HIM UNIQUE', notes: [
      'TWO METER BARS: each bar is a full transform + ultimate. Use one, and the second can do it all again.',
      'HIS CLONES have his whole moveset (slower and weaker) except ultimates, the gaze and summoning. Each takes 3 hits (4 in Sage Mode), and Colbalias takes a QUARTER of any damage a clone takes.',
      'BIGGER MATCHES, SMARTER CLONES: with 3 fighters his clones fight like HARD CPUs, with 4 like MASTER - and they shield, roll and Z vanish to stay alive.',
      'MORE DODGES: 7 Z vanishes in the air and 6 ground dodges (everyone else: 5 / 4) - because summoning spends them.',
      'GLASS JAW: he takes the most knockback in the game - but his own hits do 15% more damage to make up for it. Keep your distance and let the clones work.',
      'D-E-M-O-N METER: fills as he lands hits - full = one extra clone past his limit on down K.' ] } ] },
  COLTEN: { blurb: 'A Salamanders ASTARTES: power armour, a chainsword, a bolter and a storm shield - heavy, but he hits like a battle tank. HYPER ARMOR: 1 hit he just walks through (back 5s after it is used; gone at 70%+).', sections: [
    { title: 'GROUND J (CHAINSWORD)', rows: [
      ['J J J J', 'Chain Slice > Return Slice > Chainsaw Rise > Boot', 'Two fast slices (across and back), then the chainsword goes in low and GRINDS UP through them like a saw through a tree (it bites and slows - a stream of hits and sparks holding them there), then a giant armoured front kick.'],
      ['SIDE J (HOLD)', 'Jump Pack Charge', 'Hold to spool up the jump pack, let go and he ROCKETS forward and rips the chainsword through the first one he hits. Longer charge = further. Runs straight off the edge.'],
      ['UP J', 'Heaven Cleaver', 'The chainsword driven up from in front of him to straight overhead. Hold to charge.'],
      ['DOWN J', 'Iron Counter', 'He plants the STORM SHIELD. Anything that hits it is stopped dead - and if they are close enough, he GRABS them (pick a throw). Whiff it and he is stuck behind the shield for a moment.'],
      ['RUN + J', 'Charging Thrust', 'Runs the chainsword straight through them.'] ] },
    { title: 'POWER FISTS (LOADOUT - ONE ON EACH HAND, NO GUN): SLOW, HIT LIKE A TRUCK', rows: [
      ['J J J', 'Left Punch > Right Punch > Power Uppercut', 'Left, right, then an uppercut that pops them straight up - jump after them and keep it going.'],
      ['SIDE J (HOLD)', 'Power Punch', 'A fast dash punch that hits like a tank, with his momentum carrying on through it. Hold to charge: further, faster and harder.'],
      ['UP J (GROUND OR AIR)', 'Skyward One-Two', 'A left, then a right, pointed straight up: catches people coming down, and juggles them. The left holds them up there for the right. In the air, the right launches harder the more hurt they are.'],
      ['DOWN J', 'Reverse Uppercut', 'Swung down over the top: PLANTS them in the floor so you can combo them. Any hit pops them out. The same person can only be planted once every 4 seconds - sooner than that and it pops them up instead.'],
      ['RUN + J', 'Rushing One-Two', 'A jump dash: a left, then a right, keeping his forward momentum through both.'],
      ['K', 'Skyward Toss', 'A GRAB (shields do not stop it): up onto his shoulders, thrown up above him - then he jumps up underneath and hits them with a left and a right from below. He recovers first, so keep the combo going up there. The same person only once every 4 seconds. (Transformed, K is the .50 CAL instead.)'],
      ['SIDE K (HOLD, LET GO)', 'Orbital Suplex', 'A dash GRAB (shields do not stop it) - hold K for a faster, longer dash. He jumps up with them: HOLD K in the air to fall slowly, steer left / right and charge it, then let go to SUPLEX them onto their head.'],
      ['UP K', 'Flying Uppercut', 'His recovery: a rising uppercut, strongest as he takes off. Lifts him once per jump.'],
      ['IN THE AIR', 'Backfist, Haymaker, Reverse Hammer, Meteor Fist', 'Backfist hits all round him; Meteor Fist (DOWN) spikes.'] ] },
    { title: 'AIR J', rows: [
      ['AIR J', 'Whirlwind Blade', 'The chainsword spun all the way round him.'],
      ['AIR FWD J', 'Jump Pack Charge', 'The same jump-pack burn in the air - hangs there while it charges, then blasts sideways: his RECOVERY. Once per jump (after that it is the Executioner overhead chop).'],
      ['AIR BACK J', 'Backhand Cleave', 'A flat cut behind him.'],
      ['AIR UP J', 'Sky Splitter', 'The chainsword swept from in front of him up to straight overhead.'],
      ['AIR DOWN J', 'Impaler', 'Driven straight down beneath him - spikes.'] ] },
    { title: 'K', rows: [
      ['K, K, K...', 'Bolter', 'A bolt for every press - mash it to fire fast. EIGHT rounds; empty the magazine and he stops to RELOAD.'],
      ['K (HOLD, LET GO) - PLASMA', 'Plasma Pistol (loadout)', 'Pick it for his GUN slot. Hold K to charge a blue plasma ball, let go to fire - bigger and harder the longer the charge (a FULL charge knocks them back AND stuns them for 1.5s - less if it knocks them off the stage). Costs ENERGY (the blue bar): a full charge 25%, less for a quick one. Leave it alone for a second and it RECHARGES by itself - but run it empty and he has to reload. Hold it PAST full and it OVERHEATS: it blows up in his hand for 25%.'],
      ['K (HOLD) - HAND FLAMER', 'Hand Flamer (loadout)', 'Pick it for his GUN slot on the character select screen. Hold K for a stream of fire: anyone in it is caught and burning. The flame gets shorter as the tank empties - then he has to reload.'],
      ['SIDE K, K, K, K', 'Cross Slash', 'A cut for every press: each one STUNS them for a moment, and the 4th hits far harder. Press quickly: if you are slow, they can get out of the way.'],
      ['DOWN K', 'Morale / Warlord\'s Quake', 'With a FULL MORALE meter: sets it off - for 10 seconds every move carries him further forward, hits a bit harder, and his up K climbs much higher. Otherwise: the chainsword plunged into the ground, the floor erupting both sides.'],
      ['UP K', 'Dark Ascension', 'His recovery: the JUMP PACK fires and he rockets up, cutting on the way.'] ] },
    { title: 'GRABS', rows: [
      ['UP THROW', 'Power Fists', 'Two massive armoured PUNCHES - left, right - then a huge rising KICK that sends them flying straight up.'],
      ['DOWN THROW', 'Stomp', 'One giant armoured boot STOMPS them into the floor - buried up to the waist, stuck there for him to follow up.'],
      ['FWD / BACK THROW', 'Leg Slam', 'Grabbed by the LEG, whipped back over his head and SLAMMED into the floor in front of him - blood everywhere - and they bounce up and HANG there, ready to be hit again.'] ] },
    { title: 'MORALE + ULTIMATES (I)', rows: [
      ['TAUNT (UP)', 'For the Emperor!', 'Fills a third of his MORALE meter. (It also builds from the damage he DEALS - not from damage he takes.)'],
      ['I (FULL METER)', 'WARLORD', 'Transforms: more damage and knockback, and NEUTRAL K becomes the .50 CAL - with ANY loadout. All his melee moves, grabs and K moves still work - but he cannot hold up a shield. The .50 CAL: a red laser sight while he lines it up, then a blisteringly fast round that stops in the first person it hits, and hits like a truck. 4 rounds then a reload. Blockable - but two rounds BREAK a shield, and a perfect block sends it straight back at him.'],
      ['DOWN + I (TRANSFORMED)', 'Air Support', 'Nothing can interrupt the call (hits still do damage). He calls it in on the vox: a HUGE armoured gunship roars across the stage and drops a NUKE on the middle of it - a blast that swallows most of the stage and launches everyone in it (hardest at ground zero). Anyone the hull runs into is pinned to its nose, dragged along and flung off the far side.'],
      ['I OR SIDE + I (TRANSFORMED)', 'One Punch', 'A close-up: his eyes light up... and he is ENORMOUS behind them.'],
      ['COMEBACK (KNOCKED OUT ON HIS LAST STOCK, FULL METER)', 'The Sun - Comeback', '"Who decided that?" - he is back in the middle of the stage and casts THE SUN - it launches with INSANE force.'] ] },
    { title: 'WHAT MAKES HIM UNIQUE', notes: [
      'BLOCK = a rectangular STORM SHIELD. His Z vanish is a COMBAT ROLL - even in the air.',
      'A heavyweight: one fewer Z vanish than most, a stiff power-armour stride - but every swing hits about 15% harder, and he is hard to launch.',
      'His JUMP PACK burns every time he climbs.' ] } ] },
  SEVON: { blurb: 'The Flame Hashira: a fast samurai with flaming sword forms, ODM gear to grapple onto you, and Total Concentration breathing.', sections: [
    { title: 'GROUND J', rows: [
      ['J J J', 'Flame Thrust > Rising Flame > Flame Crash', 'A fast, long-reaching STAB straight out, then the katana swept from the floor up over his head, then brought straight back down.'],
      ['SIDE J', 'Flame Slash', 'One wide cut - the flames off the blade roll outward, so it reaches further and further through the swing (about 3 body-lengths at the end). Hold to charge.'],
      ['UP J', 'Sun Arc', 'A rising arc of flame over his head.'],
      ['DOWN J', 'Flame Dive', 'Springs up and DIVES back down ahead of himself wrapped in fire, blade first - the floor erupts in flame where he lands.'],
      ['RUN + J', 'Burning Draw', 'A running draw-cut.'] ] },
    { title: 'AIR J', rows: [
      ['AIR J', 'Levi Spin', 'He whirls in place with the katana out - cutting everything around him over and over, the last cut launches. In Total Concentration it throws off a whirl of flame.'],
      ['AIR FWD J', 'Falling Flame', 'A downward cut in front.'],
      ['AIR BACK J', 'Reverse Flame', 'A cut behind him.'],
      ['AIR UP J', 'Sky Flame', 'A slash straight up over his head.'],
      ['AIR DOWN J', 'Downward Thrust', 'The katana driven straight down underneath him - stabs anyone below him and spikes them.'] ] },
    { title: 'K (BREATH OF FLAME + ODM GEAR)', rows: [
      ['K', 'ODM Hook', 'Fires the grapple hook at the nearest opponent ANYWHERE on the stage - it tracks them in flight and almost always lands (only a Z vanish shakes it off). If it sticks, they are TETHERED for 4 seconds. Falling below the ledge, it grabs the LEDGE instead: K again reels him up onto it. GAS: two hooks in the air (the gauges on his hips), refilled when he lands. In TOTAL CONCENTRATION the cable burns - whoever it holds slowly takes fire damage.'],
      ['K (TETHERED)', 'Reel In', 'Fires the gas and yanks himself straight to them.'],
      ['K (AGAIN)', 'Levi Spin', 'Whirls at them like a saw blade. While the cable holds it ALWAYS reaches them - only a last-second shield or Z vanish stops it.'],
      ['Z VANISH (TETHERED)', 'Cut the Line', 'At ANY point while the cable is connected: cut it and vanish - the hook is ready to fire again straight away.'],
      ['SIDE K', 'Batarang', 'Throws a bat-shaped blade - hold any of the 8 directions as he winds up to aim it. It flies STRAIGHT on at full speed until it leaves the arena - press side K again while it is still out and it BOOMERANGS back to his hand, cutting on the way back too. One at a time.'],
      ['UP K', 'Flame Wheel', 'His recovery: he flips forward head over heels, the katana carving a burning WHEEL of fire round him as he climbs up and forward - anyone it catches spins up with him, and the last turn launches them. At the top, K = SKY FLAME SLASH: a big slash that holds him in the air and sends them flying.'],
      ['DOWN K', 'Total Concentration', 'Switches his breathing form on / off (ground or air). See below.'] ] },
    { title: 'GRABS', rows: [ ['DOWN THROW', 'Collar Flip', 'Grabs them by the collar and FRONT-FLIPS with them - throwing them straight DOWN off the end of the flip. A spike off the stage.'], ['ODM REEL + GRAB', 'Reel-In Grab', 'Hooked onto them with the ODM gear and reeling in (the second K)? Press GRAB once he is close and he grabs them out of it.'], ['FWD / BACK / UP THROW', 'Throws', 'The standard throws.'] ] },
    { title: 'TRANSFORM + ULTIMATE (I)', rows: [
      ['I (FULL METER)', 'FLAME HASHIRA', 'A burning aura - faster and stronger.'],
      ['I (TRANSFORMED)', 'Ninth Form: Rengoku', 'He sinks into his stance and breathes in as a DRAGON OF FLAME coils round him - then on the shout he RUSHES THEM DOWN as the dragon, riding at its head with his blade out - it flies wherever you point (any way, behind him too) and homes in on the nearest enemy if you let go. It catches them, drives on through them in its jaws and EXPLODES in a sea of flame. Everyone freezes for the wind-up, then it can be BLOCKED (heavy shield damage), PERFECT-BLOCKED (repelled, he staggers) or dodged.'],
      ['COMEBACK (KNOCKED OUT ON HIS LAST STOCK, FULL METER)', 'Samurai Megazord', 'GO GO POWER RANGERS! The match stops: the cockpit - him and his four Rangers, five boxes at once - then the SAMURAI MEGAZORD rises up behind the stage and one slash of its giant sword cuts right across it, launching everyone. The match comes back to life just before the swing: PERFECT BLOCK it. Then he is back on the stage.'] ] },
    { title: 'WHAT MAKES HIM UNIQUE', notes: [
      'TOTAL CONCENTRATION (down K): +35% damage, +18% speed, quicker attacks, and flames on every windup and hit - but it strains him hard: 3.5% damage every second.',
      'He CAN\'T enter Total Concentration at 200% or more.',
      'Out of it, every J hit that lands HEALS him 0.5% - fight your way back under 200% and go in again.',
      'The ODM cable snaps if he gets hit, if it times out (4s), or if they get too far apart.',
      'SAMURAI FLOW: once a sword move LANDS, cut its follow-through short with any DIFFERENT move - e.g. J J J > side J > up K. Each move once per chain.',
      'FIRE: his hits burst into flames, and every swing leaves a crescent of flame behind the blade.' ] } ] },
};
// LANCE JR: his father's move list, with his own side K - and without the parts he doesn't have
MOVESETS.LANCEJR = { blurb: 'Lance\'s son from an alternate timeline: his father\'s kit for now, with both arms - a Masenko for his beam, and a Burning Attack that stuns from any distance.', sections: MOVESETS.LANCE.sections.map(S => {
  if (S.notes) return S;
  const rows = S.rows.filter(r => r[1] !== 'ULTRA INSTINCT').map(r =>
    r[0] === 'K (HOLD)' ? ['K (HOLD)', 'Masenko', 'Both hands brought up over his forehead, the ki gathering there in a golden ball - then both palms thrust out and a golden beam fired. Hold to charge it. AIM IT while charging, like his father\'s Kamehameha: the last direction you press decides where it fires - left / right / UP on the ground, and DOWN too in the air (up launches, down spikes). He floats in the air while he charges and fires.'] :
    r[0] === 'SIDE K' ? ['SIDE K', 'Burning Attack', 'A blur of hand signs, fists crossed - then both palms thrown open and a ball of golden ki shot out of them. It has NO range limit. In the AIR he fires it diagonally DOWN below him. Whoever it hits is STUNNED for 1.5 seconds, armor or not (block it, jump it or Z vanish) - then it can\'t stun them again for 2 seconds.'] :
    r[0] === 'SIDE J' ? ['SIDE J', 'Meteor Crash', 'He blasts forward knee first. Catch someone and it\'s a barrage, all from the front: nine punches and kicks driving them back, then a big kick sends them flying. Blocked or missed, he\'s left open.'] :
    r[0] === 'AIR SIDE J' ? ['AIR SIDE J', 'Side Slash', 'A wide sword slash, swung from behind him round in front - he turns to face whichever side you hold.'] :
    r[0] === 'AIR UP J' ? ['AIR UP J', 'Up Swipe', 'His sword carved in an arc over his head, from in front of him round to behind.'] :
    r[0] === 'AIR DOWN J' ? ['AIR DOWN J', 'Down Thrust', 'The sword pointed straight down and he drops on them - every hit BOUNCES him back up like a pogo stick (up to 4 times), and it can hit again on the way down. Ends when he lands.'] :
    r[0] === 'UP K' ? ['UP K', 'Spin Attack', 'On the GROUND he spins where he stands - HOLD K to charge it first (up to 80% stronger). In the AIR it\'s his recovery: he spins with his sword held out, rising and hitting everyone round him again and again - and as the spin ends it carries straight into one last slash at the nearest enemy, in whatever direction they are, launching them that way.'] :
    r[0] === 'J x9' ? ['J x2', 'Down Slash > Spinning Slash', 'He draws his sword: a fast slash straight down, then a full spinning slash (hits both sides).'] :
    r[1] === 'Night Lion' ? ['SIDE + I (TRANSFORMED)', 'Endless Ki Blade', 'A dash catch with a sword of ki (dodge it, or perfect block it to repel him). He shoves them along the floor to the far side of the stage, swings them over his head, and screams as a beam of light bursts up out of him into the sky. On the drop he runs them through, drives them all the way across to the nearest edge, cuts them off the stage, and unleashes about ten slashes a second, right on the beat. Each slash sends out a ki slash that flies on past them and catches anyone else it touches. The last one launches everybody caught - a sure KO on anyone who was already at 220% or more when he caught them.'] :
    r[1] === 'SUPER SAIYAN 2' ? [r[0], r[1], r[2] + ' This is as far as he goes: every full meter after that powers him up at Super Saiyan 2 again, ready for an ultimate.'] : r);
  return { ...S, rows };
}) };
const MS_TABS = () => ['BASICS', ...ROSTER.filter(c => c && MOVESETS[c])];
const ms = { tab: 1, scroll: 0, maxScroll: 0 };
function openMovesets(dev) { scene = 'movesets'; ms.scroll = 0; ms.dev = dev || 'keyboard'; }
// ---- YOUR buttons: the move list is written as keyboard defaults (J, K, I, SIDE / UP / DOWN...), and shown in
// whatever the person reading it actually uses - their keyboard keys, or their controller's buttons (Xbox or
// GameCube names, from THEIR controls preset). The last device used on the page decides.
// WHICH controls preset to show (read fresh every frame, so a remap on the CONTROLS screen shows up straight away):
// the preset of the player using this device -> the preset this device last played with -> the preset last edited
// on the CONTROLS screen -> DEFAULT
let devPresets = (() => { try { return JSON.parse(localStorage.getItem('db-dev-presets') || '{}') || {}; } catch (e) { return {}; } })();
function rememberDevPreset(dev, profile) {
  if (!dev || dev === 'net' || !profile) return;
  devPresets[dev] = profile;
  try { localStorage.setItem('db-dev-presets', JSON.stringify(devPresets)); } catch (e) {}
}
function msBinds(dev) {
  const p = players.find(q => q.dev === dev && !q.cpu && !q.off);
  const name = (p && p.profile) || devPresets[dev] || ctl.profile || 'DEFAULT';
  return profileOf(profiles[name] ? name : 'DEFAULT');
}
function msDevInfo(dev = ms.dev || 'keyboard') {
  const pad = typeof dev === 'string' && dev.startsWith('pad');
  const gp = pad ? getPads()[+dev.slice(3)] : null;
  const gc = pad && (settings.padType === 'GAMECUBE' || !!(gp && gp.gc));
  return { pad, gc, B: msBinds(dev), n: pad ? +dev.slice(3) + 1 : 0 };
}
function msBtn(act, D = msDevInfo()) {
  if (D.pad) {
    const list = (D.B[D.gc ? 'gcPad' : 'pad'][act] || []).map(n => padBtnName(n, D.gc));
    return list.slice(0, 2).join('/') || '(UNSET)';
  }
  return (D.B.keys[act] || []).map(keyName).slice(0, 2).join('/') || '(UNSET)';
}
function msDir(word, D) {
  if (D.pad) return { SIDE: 'STICK L/R', UP: 'STICK UP', DOWN: 'STICK DOWN' }[word];
  const k = a => keyName((D.B.keys[a] || [])[0] || '');
  return { SIDE: k('left') + '/' + k('right'), UP: k('up'), DOWN: k('down') }[word];
}
// an input chip ("SIDE J", "AIR DOWN K", "DOWN + I (TRANSFORMED)", "Z VANISH (TETHERED)"...) in the reader's buttons
function msInputLabel(str, D = msDevInfo()) {
  const BTN = { J: 'attack', K: 'special', I: 'ult' };
  const parts = String(str).split(/(\s+|,|\+|\/|\(|\))/).filter(s => s !== '' && s !== undefined);
  const out = []; let prevKind = null;
  for (let i = 0; i < parts.length; i++) {
    const w = parts[i];
    let text = w, kind = /^\s+$/.test(w) ? 'space' : 'word';
    if (BTN[w]) { text = msBtn(BTN[w], D); kind = 'btn'; }
    else if (w === 'SIDE' || w === 'UP' || w === 'DOWN') { text = msDir(w, D); kind = 'dir'; }
    else if (w === 'AIR' || w === 'FWD' || w === 'BACK' || w === 'RUN') kind = 'mod';
    else if (w === 'GRAB' && D) { text = 'GRAB (' + msBtn('grab', D) + ')'; kind = 'btn'; }
    else if (w === 'VANISH' && out.length && out[out.length - 2] === 'Z') { text = 'VANISH (' + msBtn('shield', D) + ')'; }
    // "SIDE J" -> "A/D + J": a direction / modifier straight before a button gets a "+"
    if (kind === 'btn' && (prevKind === 'dir' || prevKind === 'mod') && out.length && /^\s+$/.test(out[out.length - 1])) out[out.length - 1] = ' + ';
    out.push(text);
    if (kind !== 'space') prevKind = kind;
  }
  return out.join('');
}
// descriptions mention "press K", "J hits"... - swap those single letters for the reader's buttons too
function msDescLabel(str, D = msDevInfo()) {
  if (!D.pad && msBtn('attack', D) === 'J' && msBtn('special', D) === 'K') return str;
  return String(str).replace(/\b([JK])\b/g, (m, c) => msBtn(c === 'J' ? 'attack' : 'special', D));
}
// the BASICS tab's control list, built from the reader's real bindings
function msBasicsControls(D = msDevInfo()) {
  const pad = D.pad;
  return { title: 'CONTROLS (' + (pad ? (D.gc ? 'GAMECUBE CONTROLLER ' : 'CONTROLLER ') + D.n : 'KEYBOARD') + ' - CHANGE THEM IN CONTROLS)', rows: [
    [pad ? 'LEFT STICK' : msBtn('left', D) + ' / ' + msBtn('right', D), 'Move', pad ? 'Tilt to walk, push all the way to jog. Double-tap to RUN.' : 'Walk. Double-tap to RUN.'],
    [msBtn('jump', D), 'Jump', 'Jump, then jump again in the air. Tap = short hop.' + (pad && D.B.tapJump ? ' (Flicking the stick up jumps too.)' : '')],
    [msBtn('attack', D), 'Physical attack', 'Punches, kicks, weapon swings. Add a direction for a different move.'],
    [msBtn('special', D), 'Ranged / special', 'Each character\'s specials. Add a direction for a different move.'],
    [msBtn('grab', D), 'Grab', 'Grab, then a direction to throw.'],
    [msBtn('ult', D), 'Ultimate', 'Full meter = TRANSFORM. Transformed = ULTIMATE (hold DOWN for a second ultimate if they have one).'],
    [msBtn('shield', D), 'Shield', 'Hold to block. With a direction = roll / spot dodge. In the air = Z VANISH (air dodge).'],
    ...(pad && D.B.cStick !== 'off' ? [['RIGHT STICK', 'C-stick', 'Flick it for that direction\'s ' + (D.B.cStick === 'special' ? 'special (K)' : 'physical (J)') + ' move - comes out faster. On the ground, HOLD it to charge the move and let go to fire.']] : []),
    [msBtn('tauntUp', D) + ' / ' + msBtn('tauntSide', D) + ' / ' + msBtn('tauntDown', D), 'Taunts', 'Up / side / down taunt.'] ] };
}
function movesetsUpdate(dt) {
  const devs = menuDevices(dt), tabs = MS_TABS();
  const turn = d => { ms.tab = (ms.tab + d + tabs.length) % tabs.length; ms.scroll = 0; menuSfx('move'); };
  for (const d of devs) {
    if (Object.values(d.tap).some(Boolean)) ms.dev = d.dev;   // (the move list shows the buttons of whoever's using it)
    if (d.tap.left) turn(-1);
    if (d.tap.right) turn(1);
    if (d.tap.up) ms.scroll -= 90;
    if (d.tap.down) ms.scroll += 90;
    if (d.tap.back || d.tap.esc) { goHome(); return; }
  }
  // (held UP / DOWN keeps scrolling)
  if (keys.ArrowDown || keys.KeyS) ms.scroll += 900 * dt;
  if (keys.ArrowUp || keys.KeyW) ms.scroll -= 900 * dt;
  if (mouse.wheel) { ms.scroll += mouse.wheel; mouse.wheel = 0; ms.dev = 'keyboard'; }
  if (mouse.click) ms.dev = 'keyboard';
  if (mouse.click) {
    msTabRects().forEach((r, k) => { if (inRect(mouse, r)) { ms.tab = k; ms.scroll = 0; menuSfx('pick'); } });
    if (inRect(mouse, MS_BACK)) { goHome(); mouse.click = false; return; }
  }
  if (mouse.right) goHome();
  ms.scroll = clamp(ms.scroll, 0, ms.maxScroll);
  mouse.click = mouse.right = mouse.moved = false;
}
const MS_BACK = { x: W - 190, y: 26, w: 150, h: 48 };
const MS_BODY = { x: 380, y: 176, w: 860, h: 500 };
function msTabRects() {
  const tabs = MS_TABS(), w = Math.floor((W - 80) / tabs.length);
  return tabs.map((t, k) => ({ x: 40 + k * w, y: 110, w: w - 8, h: 46 }));
}
// wrap a string to a width (in the current font)
function msWrap(str, width) {
  const words = String(str).split(' '), lines = [];
  let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (sctx.measureText(t).width > width && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}
function drawMovesets() {
  const th = menuTheme(), px = th === 'pixel', sk = th === 'sketch';
  const F = (s, bold) => px ? `${Math.max(8, Math.round(s * 0.5))}px ${PX_FONT}` : sk ? `${s}px ${DOODLE_FONT}` : `${bold ? 'italic ' : ''}${s}px ${CG_FONT}`;
  const ink = sk ? INK : '#ffffff', dim = sk ? '#5a5470' : '#c9bfc4', accent = sk ? MARKERS[0] : px ? '#ffd23f' : '#ffd23f';
  const tabs = MS_TABS(), key = tabs[ms.tab], D = msDevInfo();
  const data = key === 'BASICS' ? { ...MOVESETS.BASICS, sections: [msBasicsControls(D), ...MOVESETS.BASICS.sections.slice(1)] } : MOVESETS[key];
  withMenuDrawing(() => {
    if (sk) drawNotebook(); else if (px) { drawPXBackground(); blitPX(); } else drawCGBackground();
    // title + back
    sctx.textAlign = 'left';
    if (sk) { sctx.font = F(64); sctx.fillStyle = 'rgba(29,27,42,0.9)'; sctx.fillText('MOVESETS', 46, 90); sctx.fillStyle = MARKERS[4]; sctx.fillText('MOVESETS', 40, 84); }
    else { if (!px) cgSlash(20, 22, 470, 80, 'rgba(200,30,30,0.9)', 3); sctx.font = F(58, true); sctx.fillStyle = '#000'; sctx.fillText('MOVESETS', 44, 88); sctx.fillStyle = '#ffffff'; sctx.fillText('MOVESETS', 40, 84); }
    const bk = MS_BACK, onBack = inRect(mouse, bk);
    if (sk) doodleRect(bk.x, bk.y, bk.w, bk.h, 3, INK, 2.5); else slantRect(bk.x, bk.y, bk.w, bk.h, 10, onBack ? '#d62a22' : 'rgba(0,0,0,0.6)');
    sctx.font = F(24); sctx.textAlign = 'center'; sctx.fillStyle = ink; sctx.fillText('< BACK', bk.x + bk.w / 2, bk.y + 32);
    // character tabs
    msTabRects().forEach((r, k) => {
      const on = k === ms.tab, name = tabs[k] === 'BASICS' ? 'BASICS' : charName(tabs[k]);
      const col = tabs[k] !== 'BASICS' && CHARACTERS[tabs[k]] ? (CHARACTERS[tabs[k]].look.body || '#888') : '#888';
      if (sk) { if (on) { sctx.fillStyle = 'rgba(255,224,40,0.75)'; sctx.fillRect(r.x, r.y, r.w, r.h); } doodleRect(r.x, r.y, r.w, r.h, k + 10, INK, on ? 3 : 1.5); }
      else { slantRect(r.x, r.y, r.w, r.h, 10, on ? '#d62a22' : 'rgba(20,16,18,0.85)'); sctx.fillStyle = col; sctx.fillRect(r.x + 8, r.y + r.h - 6, r.w - 16, 3); }
      fitFont(sctx, name, r.w - 18, 19, s => F(s, true)); sctx.textAlign = 'center'; sctx.fillStyle = on ? (sk ? INK : '#ffffff') : dim;
      sctx.fillText(name, r.x + r.w / 2, r.y + 30);
    });
    // left panel: the fighter + their blurb
    const lx = 40, lw = 320;
    if (!sk) slantRect(lx, 176, lw, 500, 12, px ? 'rgba(10,6,24,0.8)' : 'rgba(0,0,0,0.45)');
    if (key !== 'BASICS') {
      const keep = sketch; if (sk) sketch = true;
      drawPortrait(key, lx + lw / 2, 470, 2.4, sk ? INK : (CHARACTERS[key].look.body || '#ffffff'), menuTime);
      sketch = keep;
      sctx.textAlign = 'center'; sctx.font = F(30, true); sctx.fillStyle = ink; sctx.fillText(charName(key), lx + lw / 2, 520);
      if (CHAR_INFO[key]) { sctx.font = F(16); sctx.fillStyle = accent; sctx.fillText(CHAR_INFO[key].title, lx + lw / 2, 546); }
    } else { sctx.textAlign = 'center'; sctx.font = F(40, true); sctx.fillStyle = ink; sctx.fillText('HOW TO', lx + lw / 2, 300); sctx.fillText('PLAY', lx + lw / 2, 350); }
    sctx.font = F(16); sctx.fillStyle = dim; sctx.textAlign = 'left';
    msWrap(data.blurb, lw - 30).forEach((l, i) => sctx.fillText(l, lx + 15, 580 + i * 22));
    // right panel: the moves (scrolls)
    const B = MS_BODY;
    if (!sk) slantRect(B.x - 10, B.y, B.w + 20, B.h, 12, px ? 'rgba(10,6,24,0.85)' : 'rgba(0,0,0,0.5)');
    sctx.save(); sctx.beginPath(); sctx.rect(B.x - 10, B.y + 4, B.w + 20, B.h - 8); sctx.clip();
    let y = B.y + 34 - ms.scroll;
    const inputW = 210, nameX = B.x + inputW + 14, descW = B.w - inputW - 30;
    for (const S of data.sections) {
      // section header
      if (sk) { sctx.fillStyle = 'rgba(47,127,224,0.18)'; sctx.fillRect(B.x, y - 24, B.w, 34); }
      else { sctx.fillStyle = px ? 'rgba(255,90,200,0.35)' : 'rgba(214,42,34,0.8)'; sctx.fillRect(B.x, y - 24, B.w, 34); }
      sctx.font = F(20, true); sctx.fillStyle = sk ? MARKERS[1] : '#ffffff'; sctx.textAlign = 'left';
      sctx.fillText(msDescLabel(S.title, D), B.x + 12, y);
      y += 40;
      if (S.notes) {
        sctx.font = F(17);
        for (const n of S.notes) {
          const lines = msWrap(msDescLabel(n, D), B.w - 40);
          sctx.fillStyle = accent; sctx.fillText('-', B.x + 12, y);
          sctx.fillStyle = ink; lines.forEach((l, i) => sctx.fillText(l, B.x + 30, y + i * 23));
          y += lines.length * 23 + 10;
        }
      } else for (const [inp, name, desc] of S.rows) {
        // the input chip
        sctx.font = F(15, true);
        const chips = msWrap(msInputLabel(inp, D), inputW - 16);
        const chipH = 8 + chips.length * 19;
        if (sk) { sctx.fillStyle = 'rgba(242,154,31,0.35)'; sctx.fillRect(B.x + 4, y - 18, inputW, chipH); }
        else slantRect(B.x + 4, y - 18, inputW, chipH, 6, px ? '#2a2048' : '#3a1414');
        sctx.fillStyle = sk ? INK : accent; sctx.textAlign = 'center';
        chips.forEach((c, i) => sctx.fillText(c, B.x + 4 + inputW / 2, y + i * 19));
        // name + description
        sctx.textAlign = 'left';
        sctx.font = F(20, true); sctx.fillStyle = ink;
        const nl = msWrap(name, descW);
        nl.forEach((l, i) => sctx.fillText(l, nameX, y + i * 24));
        sctx.font = F(16); sctx.fillStyle = dim;
        const dl = msWrap(msDescLabel(desc, D), descW);
        dl.forEach((l, i) => sctx.fillText(l, nameX, y + nl.length * 24 + i * 21));
        y += Math.max(chipH + 6, nl.length * 24 + dl.length * 21) + 16;
      }
      y += 12;
    }
    sctx.restore();
    const total = y + ms.scroll - (B.y + 34);
    ms.maxScroll = Math.max(0, total - B.h + 40);
    if (ms.maxScroll > 0) {                                        // scrollbar
      const k = ms.scroll / ms.maxScroll, bh = Math.max(40, B.h * B.h / (total + 40));
      sctx.fillStyle = sk ? 'rgba(29,27,42,0.2)' : 'rgba(255,255,255,0.15)'; sctx.fillRect(B.x + B.w + 14, B.y, 6, B.h);
      sctx.fillStyle = sk ? INK : accent; sctx.fillRect(B.x + B.w + 14, B.y + (B.h - bh) * k, 6, bh);
    }
    sctx.font = F(16); sctx.textAlign = 'center'; sctx.fillStyle = dim;
    sctx.fillText(D.pad ? 'STICK LEFT / RIGHT = CHARACTER   -   STICK UP / DOWN = SCROLL   -   B = BACK   -   BUTTONS SHOWN FOR ' + (D.gc ? 'GAMECUBE ' : '') + 'CONTROLLER ' + D.n
                        : 'LEFT / RIGHT = CHARACTER   -   UP / DOWN / MOUSE WHEEL = SCROLL   -   ESC = BACK   -   KEYS SHOWN FOR YOUR KEYBOARD', W / 2, H - 14);
  });
}
