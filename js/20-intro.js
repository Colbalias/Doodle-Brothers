// =====================================================================
//  THE INTRO - an animated opening, our homage to the Dragon Ball Z Kai opening ("Dragon Soul",
//  sounds/battle/intro-dragon-soul.mp3). Everything is DRAWN LIVE - the cast are the real fighters (their looks, their
//  moves' poses), every background, aura, dragon and explosion is painted here, frame by frame, on the song's clock.
//  It plays when the game starts, and again if the title screen sits idle for 3 minutes. Any button = skip, straight
//  to the main menu. (Seconds below are the SONG's - each scene is cut on the music, shot for shot with the original.)
//    0.0  a brush paints the kanji for "BROTHERS"           16.4  a storm: everyone's ki / 19.4 Colten's banner on the tyranids
//    1.45 a Dragon Ball tears through space                 22.4  the red flash -> the whole cast on the rocks, then UP
//    3.45 golden ki erupts... -> the INK DRAGON coils       28.4  over the clouds: Captain Heel's pirate ship
//    8.2  Lance's fist -> he powers up before the dragon    36.4  Hailie on the lookout / 38.6 Colten's golden cloud
//    11.0 DOODLE BROTHERS smashes onto the mountains        40.9  Colby's kata  /  44.4  the Old Man's island
//    49.4 Hunter's smirk -> the standoff -> the flashes     57.4  COLBALIAS  /  61.2  the roll call (everyone)
//    66.9 Colbalias + his clones vs Lance -> Lance goes SUPER SAIYAN -> the rush -> "DRAGON SOUL!" -> the team
// =====================================================================
const INTRO = { src: 'sounds/battle/intro-dragon-soul.mp3', len: 85.0, idle: 180, vol: 1.0, skipHint: 2.5 };
let intro = null;                 // { t, el, ok, from, def }
// ALL THE INTROS - one is picked at random every time - and they ALL get a turn before any of them comes back (see pickIntro). Each: { id, src, len, scenes, shake }.
// (this one - the Dragon Soul opening - is filled in below; 23-intro2.js adds the second)
const INTROS = [];
const INTRO_LAST_KEY = 'db-intro-last', INTRO_BAG_KEY = 'db-intro-bag', INTRO_GAP = 4;   // (INTRO_GAP: a new round never opens with any of the last 4 you saw)
// the names shown in OPTIONS > INTRO
const INTRO_NAMES = { soul: 'DRAGON SOUL', chala: 'CHA-LA HEAD-CHA-LA', bluebird: 'BLUE BIRD', theworld: 'THE WORLD', tank: 'TANK!', thehero: 'THE HERO', resonance: 'RESONANCE', rockdragon: 'ROCK THE DRAGON', gurenge: 'GURENGE', departure: 'DEPARTURE!', grandtour: 'GRAND TOUR', go: 'GO!!!', bloodystream: 'BLOODY STREAM', hikari: 'HIKARI E' };
const introName = id => !id || id === 'RANDOM' ? 'RANDOM' : INTRO_NAMES[id] || id.toUpperCase();
function pickIntro() {
  const forced = /[?&]intro=(\w+)/.exec(location.search);                 // (?intro=<id>: that one - for testing)
  if (forced) { const f = INTROS.find(d => d.id === forced[1]); if (f) return f; }
  const pref = settings.intro && settings.intro !== 'RANDOM' && INTROS.find(d => d.id === settings.intro);   // (OPTIONS > INTRO: always that one)
  if (pref) return pref;
  // RANDOM: { round: the ones played this time round, recent: the last few, newest at the end } - remembered between sessions
  let st = null; try { st = JSON.parse(localStorage.getItem(INTRO_BAG_KEY)); } catch (e) {}
  let round = st && Array.isArray(st.round) ? st.round : [], recent = st && Array.isArray(st.recent) ? st.recent : [];
  if (!recent.length) try { const last = localStorage.getItem(INTRO_LAST_KEY); if (last) recent = [last]; } catch (e) {}
  let pool = INTROS.filter(d => !round.includes(d.id));
  if (!pool.length) { round = []; pool = INTROS.slice(); }          // (everyone's had a turn: a new round)
  const gap = recent.slice(-Math.min(INTRO_GAP, INTROS.length - 1)), fresh = pool.filter(d => !gap.includes(d.id));
  if (fresh.length) pool = fresh;
  const d = pool[Math.floor(realRandom() * pool.length)] || INTROS[0];
  try { localStorage.setItem(INTRO_BAG_KEY, JSON.stringify({ round: [...round, d.id], recent: [...recent, d.id].slice(-INTRO_GAP) })); localStorage.setItem(INTRO_LAST_KEY, d.id); } catch (e) {}
  return d;
}
let introIdleT = 0;               // how long the title screen has sat untouched

// ---------------- the clock, starting / skipping ----------------
function startIntro(from = 'boot', def = null) {
  if (intro || scene === 'fight' || !INTROS.length) return;
  const D = def || pickIntro();
  let el = null;
  try { el = D.video ? introVideoEl(D.video) : new Audio(D.src); el.preload = 'auto'; el.volume = clamp(INTRO.vol * settings.master * settings.music * 1.6, 0, 1); } catch (e) { el = null; }
  intro = { t: 0, el, ok: false, from, wait: 0, back: scene, def: D };
  scene = 'intro'; menuTime = 0; introIdleT = 0;
  for (const k in pressed) delete pressed[k];
  mouse.click = mouse.right = mouse.moved = false;
  if (el && soundOn) {
    const p = el.play();
    if (p && p.then) p.then(() => { if (intro && intro.el === el) intro.ok = true; }).catch(err => {
      // (a browser that won't play sound before you've touched anything - the web version on a phone: the intro
      //  WAITS on a "TAP TO PLAY THE INTRO" screen, and that first tap starts it, song and all - see introTapStart)
      if (intro && intro.el === el && err && err.name === 'NotAllowedError') intro.needTap = true;
      else if (intro && intro.el === el) intro.ok = true;
    });
    else intro.ok = true;
  } else intro.ok = true;                                         // (sound off: it plays, silent, on its own clock)
}
function endIntro(quiet = false) {
  if (!intro) return;
  const I = intro; intro = null;
  if (I.el) { try { I.el.pause(); } catch (e) {} }
  scene = 'home'; menuTime = 0; introIdleT = 0;
  if (I.def.onEnd) { I.def.onEnd(); return; }                      // (a SHOP VIDEO: back to where you watched it from)
  if (quiet) { home.phase = 'title'; return; }                     // (it never really started)
  home.phase = 'menu'; home.sel = 0; menuSfx('go');
}
// THE FIRST TAP / CLICK / KEY on the "TAP TO PLAY THE INTRO" screen: start the song right inside the tap itself (a
// browser only lets sound start from a real touch), then the intro plays from the top. That tap never counts as a skip.
function introTapStart() {
  const I = intro; if (!I || !I.needTap) return;
  I.needTap = false; I.t = 0; I.wait = 0; I.ok = false;
  try { unlockAudio(); } catch (e) {}
  const el = I.el, go = () => { if (intro === I) I.ok = true; };
  if (!el) { go(); return; }
  try { el.currentTime = 0; } catch (e) {}
  let p = null; try { p = el.play(); } catch (e) {}
  if (p && p.then) p.then(go, go); else go();                    // (still no sound? it plays anyway, on its own clock)
}
['pointerdown', 'touchend', 'mousedown', 'keydown'].forEach(ev => addEventListener(ev, introTapStart, true));
function introUpdate(dt) {
  const I = intro; if (!I) return;
  const devs = menuDevices(dt);
  if (I.needTap) {                                                 // waiting on that first tap (see introTapStart)
    I.t = 0; mouse.click = mouse.right = mouse.moved = false;
    for (const k in pressed) delete pressed[k];
    return;
  }
  const skip = I.t > 0.25 && (devs.some(d => d.tap.ok || d.tap.start || d.tap.back || d.tap.alt || d.tap.esc || d.tap.pause) || mouse.click || Object.keys(pressed).length);
  mouse.click = mouse.right = mouse.moved = false;
  if (skip) { unlockAudio(); endIntro(); return; }
  if (I.hold !== undefined) { I.t = I.hold; return; }             // (testing: frozen on one moment)
  if (!I.ok) { I.wait += dt; if (I.wait > 4) I.ok = true; return; }   // (waiting on the song to start)
  const el = I.el;
  if (el && !el.paused && soundOn) {                               // locked to the song
    el.volume = clamp(INTRO.vol * settings.master * settings.music * 1.6, 0, 1);
    const ct = el.currentTime;
    I.t = Math.abs(ct - I.t) > 0.25 ? ct : I.t + (ct - I.t) * 0.5 + dt * 0.5;
  } else I.t += dt;
  if (I.t >= I.def.len || (el && el.ended)) endIntro();
}
// the title screen, left alone for 3 minutes -> the intro again (anything at all resets it)
// (dev / test browsers: ?nointro in the address, or localStorage 'db-dev-nointro' set - the intro never starts by itself)
function introDevOff() { if (/[?&]nointro\b/.test(location.search)) return true; try { return !!localStorage.getItem('db-dev-nointro'); } catch (e) { return false; } }
function introIdleTick(dt, touched) {
  if (touched || scene !== 'home' || introDevOff()) { introIdleT = 0; return; }   // (?nointro: never on test / dev loads)
  introIdleT += dt;
  if (introIdleT >= INTRO.idle) startIntro('idle');
}

// ---------------- the drawing kit ----------------
const IT = { gold: '#ffd23f', gold2: '#fff3a8', sky: '#2f78e0', ink: '#141018' };
const iseg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const iEase = {
  out: u => 1 - Math.pow(1 - u, 3), in: u => u * u * u, io: u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
  back: u => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },
  el: u => u === 0 || u === 1 ? u : Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * (2 * Math.PI / 3)) + 1,
};
const ih = (a, b = 0) => hash(a * 12.9898 + b * 78.233);
const iFull = () => ({ x: -OX, y: -OY, w: SW, h: SH });
function iFill(col) { const R = iFull(); ctx.fillStyle = col; ctx.fillRect(R.x, R.y, R.w, R.h); }
function iGrad(stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g; const R = iFull(); ctx.fillRect(R.x, R.y, R.w, R.h);
}
function iGlow(x, y, r, col, a = 1, core = true) {
  if (a <= 0 || r <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  if (core) g.addColorStop(0, '#ffffff');
  g.addColorStop(core ? 0.2 : 0, col); g.addColorStop(0.55, col + '66'); g.addColorStop(1, col + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function iFlash(col, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); iFill(col); ctx.restore(); }
function iBars(h) { if (h <= 0) return; ctx.fillStyle = '#000'; const R = iFull(); ctx.fillRect(R.x, R.y, R.w, h + OY); ctx.fillRect(R.x, H - h, R.w, h + OY); }
function iVignette(a = 0.6, col = '0,0,0') {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`); ctx.fillStyle = g; const R = iFull(); ctx.fillRect(R.x, R.y, R.w, R.h);
}
// anime SPEED LINES, all pointing in at (cx, cy) - re-drawn every 1/24s so they crackle
function iSpeedLines(cx, cy, n, col, a, inner, T, seed = 1, w = 9) {
  if (a <= 0) return;
  const fr = Math.floor(T * 24), R = Math.hypot(SW, SH);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const an = ih(i, seed + fr * 0.13) * Math.PI * 2, r0 = inner * (0.7 + 0.6 * ih(i + 7, fr)), ww = (0.3 + ih(i, fr + 3)) * w / R * 6;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0);
    ctx.lineTo(cx + Math.cos(an - ww) * R, cy + Math.sin(an - ww) * R); ctx.lineTo(cx + Math.cos(an + ww) * R, cy + Math.sin(an + ww) * R); ctx.fill();
  }
  ctx.restore();
}
// parallel motion streaks (a dash / a fall), angle ang
function iStreaks(ang, n, col, a, T, seed = 3, len = 420, w = 3) {
  if (a <= 0) return;
  const c = Math.cos(ang), s = Math.sin(ang), R = iFull();
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.rotate(ang);   // (thin bars, not strokes: the same picture for a fraction of the work)
  for (let i = 0; i < n; i++) {
    const ph = (T * (2.5 + ih(i, seed) * 3) + ih(i, seed + 1)) % 1;
    const px = R.x + ih(i, seed + 2) * R.w, py = R.y + ih(i, seed + 4) * R.h, d = (ph - 0.5) * 2600, L = len * (0.4 + ih(i, seed + 5));
    const x = px + c * d, y = py + s * d;
    const b = w * (0.4 + ih(i, seed + 6));
    ctx.fillRect(x * c + y * s - L, y * c - x * s - b / 2, L, b);
  }
  ctx.restore();
}
function iRing(x, y, r, w, col, a) { if (a <= 0 || r <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
function iEllRing(x, y, r, sq, w, col, a) { if (a <= 0 || r <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, r, r * sq, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
// a jagged lightning bolt
function iBolt(x0, y0, x1, y1, col, w, seed, jag = 0.22, glow = true) {
  const n = 9, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, pts = [];
  for (let k = 0; k <= n; k++) { const u = k / n, j = k === 0 || k === n ? 0 : (ih(seed, k) - 0.5) * L * jag; pts.push([x0 + dx * u + nx * j, y0 + dy * u + ny * j]); }
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 18; }
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w * 0.35); ctx.stroke();
  ctx.restore();
}
// a burning AURA - tongues of ki licking up round a body (x, y = the feet; s = scale; t = the clock)
function iAura(x, y, s, col, t, a = 1, o = {}) {
  if (a <= 0) return;
  const hgt = 120 * s * (o.tall || 1), wid = 46 * s * (o.wide || 1), cy = y - 52 * s;
  ctx.save(); ctx.globalCompositeOperation = o.normal ? 'source-over' : 'lighter';
  for (let layer = 0; layer < 3; layer++) {
    const sc = 1 - layer * 0.26, n = 15;
    ctx.globalAlpha = a * [0.38, 0.42, 0.55][layer];
    ctx.fillStyle = layer === 2 ? '#ffffff' : layer === 1 ? (o.inner || '#fff6c2') : col;
    ctx.beginPath();
    for (let i = 0; i <= n * 2; i++) {
      const an = Math.PI / 2 + (i / (n * 2)) * Math.PI * 2, ex = Math.cos(an), ey = Math.sin(an);
      const up = clamp(-ey * 0.9 + 0.35, 0, 1), tip = i % 2 === 1;
      const flick = 0.55 + 0.45 * Math.abs(Math.sin(t * (17 + layer * 5) + i * 1.9 + layer));
      const len = tip ? hgt * 0.55 * up * flick * sc : 0;
      const bx = x + ex * wid * sc, by = cy + 8 * s + ey * hgt * 0.5 * sc;
      ctx.lineTo(bx + ex * len * 0.25, by + (ey - 0.9 * up) * len);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // rising sparks
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (o.sparks ?? 14); i++) {
    const ph = (t * (0.9 + ih(i, 5) * 0.8) + ih(i, 9)) % 1, sx = x + (ih(i, 2) - 0.5) * wid * 2.2, sy = y - ph * hgt * 1.5;
    ctx.globalAlpha = a * (1 - ph); ctx.fillStyle = i % 3 ? col : '#ffffff';
    ctx.fillRect(sx - 1.5 * s, sy - 5 * s, 3 * s, 10 * s);
  }
  ctx.restore();
  if (o.bolts) for (let i = 0; i < o.bolts; i++) {
    const fr = Math.floor(t * 14 + i * 7); if (ih(fr, i) < 0.45) continue;
    const an = ih(fr, i + 3) * Math.PI * 2, r = wid * 1.1;
    iBolt(x + Math.cos(an) * r * 0.3, cy + Math.sin(an) * r * 0.5, x + Math.cos(an) * r * 1.5, cy + Math.sin(an) * r * 1.4, o.boltCol || '#ffffff', 2.5 * Math.max(0.6, s), fr * 3 + i, 0.4);
  }
}
// a DRAGON BALL (n stars)
function iDball(x, y, r, n = 4, rot = 0, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y);
  iGlow(0, 0, r * 2.2, '#ff9a1a', 0.55 * a, false);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#fff1b8'); g.addColorStop(0.35, '#ffb33c'); g.addColorStop(0.85, '#f07a00'); g.addColorStop(1, '#b24a00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6a2a00'; ctx.lineWidth = Math.max(1.5, r * 0.05); ctx.stroke();
  ctx.rotate(rot);
  const spots = n === 1 ? [[0, 0]] : Array.from({ length: n }, (_, k) => [Math.cos(k / n * 6.283) * r * 0.34, Math.sin(k / n * 6.283) * r * 0.34]);
  ctx.fillStyle = '#d4171f';
  for (const [sx, sy] of spots) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.08 : r * 0.19, an = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(sx + Math.cos(an) * rr, sy + Math.sin(an) * rr); } ctx.fill(); }
  ctx.rotate(-rot);
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.26, r * 0.13, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// fluffy CLOUDS: a row of puffs along y (seeded), drifting
function iCloudBank(y, s, t, speed, seed, cols = ['#ffffff', '#d8e8ff', '#a9c4ee'], n = 14, a = 1) {
  const R = iFull(), span = R.w + 600 * s;
  ctx.save(); ctx.globalAlpha = a;
  for (let layer = 2; layer >= 0; layer--) for (let i = 0; i < n; i++) {
    const x = R.x - 300 * s + ((ih(i, seed) * span + t * speed) % span + span) % span, r = (60 + ih(i, seed + 1) * 90) * s;
    const yy = y + (ih(i, seed + 2) - 0.5) * 40 * s + layer * 16 * s;
    ctx.fillStyle = cols[layer];
    ctx.beginPath(); ctx.arc(x, yy, r, 0, Math.PI * 2); ctx.arc(x + r * 0.8, yy + r * 0.25, r * 0.75, 0, Math.PI * 2); ctx.arc(x - r * 0.8, yy + r * 0.3, r * 0.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = cols[0]; ctx.fillRect(R.x, y + 30 * s, R.w, R.h);
  ctx.restore();
}
// the DB ROCK PILLARS - flat-topped mesas, lit from the left
function iMesa(x, base, w, h, lit = '#e2b77c', dark = '#a8743f', top = '#6fae3a', seed = 1) {
  const pts = [], n = 7;
  for (let k = 0; k <= n; k++) { const u = k / n; pts.push([x - w / 2 + (ih(seed, k) - 0.5) * w * 0.12 + u * w * 0.08, base - u * h]); }
  const rp = [];
  for (let k = n; k >= 0; k--) { const u = k / n; rp.push([x + w / 2 - (ih(seed + 3, k) - 0.5) * w * 0.12 - u * w * 0.1, base - u * h]); }
  ctx.fillStyle = dark; ctx.beginPath(); [...pts, ...rp].forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lit; ctx.beginPath(); pts.forEach((p, k) => ctx[k ? 'lineTo' : 'moveTo'](p[0], p[1]));
  for (let k = n; k >= 0; k--) ctx.lineTo(x - w * 0.05 + (ih(seed + 7, k) - 0.5) * w * 0.15, base - k / n * h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,20,0.35)'; ctx.lineWidth = Math.max(1, w * 0.02);
  for (let k = 1; k < 5; k++) { const yy = base - h * k / 5.3; ctx.beginPath(); ctx.moveTo(x - w * 0.45, yy); ctx.quadraticCurveTo(x, yy + 6, x + w * 0.42, yy - 3); ctx.stroke(); }
  ctx.fillStyle = top; ctx.beginPath(); ctx.ellipse(x, base - h, w * 0.56, w * 0.11, 0, Math.PI, 0); ctx.fill();
}
// wind-blown dust / energy motes drifting across
function iMotes(n, col, a, t, seed, vx = 120, vy = -30, sz = 3) {
  const R = iFull(); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { const x = R.x + ((ih(i, seed) * R.w + t * vx * (0.5 + ih(i, seed + 1))) % R.w + R.w) % R.w, y = R.y + ((ih(i, seed + 2) * R.h + t * vy) % R.h + R.h) % R.h; ctx.fillRect(x, y, sz, sz); }
  ctx.restore();
}

// ---------------- the cast ----------------
// poses: every field blends (arrays too, and the scythe's sc) - so a fighter can MOVE from one to the next
function iLerpPose(a, b, u) {
  if (u <= 0) return a; if (u >= 1) return b;
  const o = { ...a };
  for (const k in b) {
    const va = a[k], vb = b[k];
    if (typeof vb === 'number' && typeof va === 'number') o[k] = va + (vb - va) * u;
    else if (Array.isArray(vb) && Array.isArray(va)) o[k] = vb.map((v, i) => typeof v === 'number' && typeof va[i] === 'number' ? va[i] + (v - va[i]) * u : v);
    else if (vb && va && typeof vb === 'object' && typeof va === 'object') o[k] = iLerpPose(va, vb, u);
    else o[k] = u < 0.5 ? va : vb;
  }
  return o;
}
// a pose through a list of keys: [[time, pose], ...]
function iKeys(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, p0] = keys[i - 1], [t1, p1] = keys[i]; return iLerpPose(p0, p1, iEase.io((t - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
}
const IP = {
  stand: pose({}),
  ready: pose({ lean: 0.1, bob: -6, legA: [0.55, 0.45], legB: [-0.45, 0.35], armA: [0.75, -1.25], armB: [0.35, -1.5] }),   // (fists at the chest - not up round the face)
  charge: pose({ lean: 0.12, bob: -16, armA: [0.55, -0.9], armB: [-0.5, -0.9], legA: [0.8, 0.7], legB: [-0.8, 0.7] }),
  roar: pose({ lean: -0.25, bob: -10, armA: [1.1, -0.3], armB: [-1.1, 0.3], legA: [0.7, 0.4], legB: [-0.7, 0.4] }),
  fly: pose({ lean: 1.3, bob: 0, legA: [-1.25, 0.15], legB: [-1.5, 0.35], armA: [1.75, 0], armB: [-0.6, -0.4] }),
  flyUp: pose({ lean: 0.15, bob: 0, legA: [-0.25, 0.2], legB: [0.1, 0.5], armA: [3.0, 0], armB: [-0.4, -0.3] }),
  leap: pose({ lean: 0.2, bob: -6, legA: [1.3, 1.9], legB: [0.5, 1.6], armA: [2.7, -0.2], armB: [2.3, 0.1] }),
  cross: pose({ lean: -0.06, bob: 0, armA: [0.25, -1.45], armB: [0.1, -1.55], legA: [0.32, 0.05], legB: [-0.32, 0.05] }),   // (folded at the chest)
  salute: pose({ lean: -0.05, bob: 0, armA: [2.75, -2.1], armB: [0.15, -0.25], legA: [0.25, 0.05], legB: [-0.25, 0.05] }),
  punch: pose({ lean: 0.32, bob: -8, armA: [1.6, 0], armB: [0.4, -1.8], legA: [0.85, 0.2], legB: [-0.7, 0.25] }),
  windup: pose({ lean: -0.1, bob: -10, armA: [-0.9, -1.2], armB: [1.3, -1.6], legA: [0.7, 0.4], legB: [-0.7, 0.3] }),
  kick: pose({ lean: -0.45, bob: 0, legA: [2.05, 0], legB: [-0.15, 0.1], armA: [0.9, -1.5], armB: [-0.7, -0.7] }),
  kneel: pose({ lean: 0.45, bob: -22, legA: [1.55, 1.7], legB: [-0.35, 1.9], armA: [0.35, -0.4], armB: [0.75, -0.5] }),
  spread: pose({ lean: -0.18, bob: 0, armA: [1.95, 0.05], armB: [-1.95, -0.05], legA: [0.35, 0.05], legB: [-0.35, 0.05] }),
  hurt: pose({ lean: -0.6, bob: -4, armA: [2.4, 0.4], armB: [-2.2, -0.3], legA: [1.0, 0.6], legB: [0.2, 0.8] }),
  palm: pose({ lean: 0.05, bob: -4, armA: [1.68, 0.02], armB: [0.15, -0.4], legA: [0.45, 0.3], legB: [-0.45, 0.3] }),
  sit: pose({ lean: 0.1, bob: -26, legA: [1.5, 1.2], legB: [1.3, 1.4], armA: [0.9, -1.0], armB: [0.6, -0.9] }),
  wave: pose({ lean: 0, bob: 0, armA: [2.9, -0.5], armB: [0.2, -0.3], legA: [0.25, 0.05], legB: [-0.25, 0.05] }),
  flex: pose({ lean: -0.1, bob: -8, armA: [1.5, -1.6], armB: [-1.5, 1.6], legA: [0.6, 0.3], legB: [-0.6, 0.3] }),   // (a double biceps - fists at the shoulders, not over the head)
};
const iMovePose = (ch, key, which = 'strike') => { const m = CHARACTERS[ch] && CHARACTERS[ch].moves[key], p = m && (m[which] || m.strike); if (p) p.__mv = true; return p || IP.stand; };   // (__mv: an ATTACK pose - Sevon draws his sword for these)
// the hand holding the GUN: whichever reaches further forward (Colten's rifle is in his FRONT hand - the back one is down by his hip)
const iGunHand = (ch, x, y, s, face, pz) => { const a = iHand(ch, x, y, s, face, pz), b = iHand(ch, x, y, s, face, pz, 'b'); return (b.x - a.x) * face > 0 ? b : a; };
const SEVON_REST = { armA: [0.35, -1.05], armB: [-0.12, -0.15] };   // SEVON holstered: near hand resting on the hilt, the other hanging easy
const iIdle = ch => { const L = lookFor(ch, 0); return (L && L.idle) || IP.stand; };
// draw a fighter: ch at (x, y = feet) scale s facing face, in pose pz. o: tf (transformed), lf (Lance's form), hForm,
// glow (colour), alpha, tint (a flat silhouette), rot (round the hip), noScythe, max (the Old Man at MAX POWER)
function iFig(ch, x, y, s, face, pz, o = {}) {
  if (ch === 'COLBY' && o.noScythe && pz === iIdle('COLBY')) pz = OM_STANCE;   // (no scythe: COLBY stands in the Old Man's karate stance)
  if (!CHARACTERS[ch]) return;
  let look = lookFor(ch, 0);
  if (o.hForm && look.rage) look = hunterFormLook(look, o.hForm);
  if (o.max && typeof omMaxLook === 'function' && !look.roshiMax) look = omMaxLook(look);
  if (o.fist && typeof coltenFistLook === 'function') look = coltenFistLook(look);   // COLTEN with the POWER FIST on
  const breathe = o.still ? 0 : Math.sin((intro ? intro.t : menuTime) * 2.6 + x * 0.01) * 1.2;
  // SEVON out of combat: sword HOLSTERED at his hip, near hand resting on the hilt (o.sheathed true/false forces it)
  const sheathed = !!look.katana && (o.sheathed ?? !pz.__mv);
  if (sheathed && (pz.sw !== undefined || pz === IP.stand)) pz = { ...pz, armA: SEVON_REST.armA, armB: pz.sw !== undefined ? SEVON_REST.armB : pz.armB, sw: undefined };   // (his fight-ready arms, relaxed)
  const P = { ...pz, bob: (pz.bob || 0) + breathe };
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.rot) { ctx.translate(0, -50); ctx.rotate(o.rot); ctx.translate(0, 50); }
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.blur || 22; }
  const F0 = { x: 0, y: 0, vx: 0, vy: 0, face, pose: P, squash: 0, color: look.body || '#e8e8e8', ink: '#1b1b1b', look, sheathed, transformed: !!o.tf, lanceForm: o.lf || 0, hForm: o.hForm || 0, noScythe: !!o.noScythe, ui: false };
  if (!o.tint) drawFigure(F0, { alpha: (o.alpha ?? 1) * 0.95, tint: FIG_OUTLINE_COLOR, outline: FIG_OUTLINE });   // (the in-game outline)
  drawFigure({ x: 0, y: 0, vx: 0, vy: 0, face, pose: P, squash: 0, color: o.tint || look.body || '#e8e8e8', ink: '#1b1b1b', look, sheathed,
               transformed: !!o.tf, lanceForm: o.lf || 0, hForm: o.hForm || 0, noScythe: !!o.noScythe, ui: false, fistHotA: o.hot ? (typeof o.hot === 'number' ? o.hot : 42) : 0, fistHotB: o.hot ? (typeof o.hot === 'number' ? o.hot : 42) : 0 }, { alpha: o.alpha ?? 1, tint: o.tint });
  ctx.restore();
}
// where a posed fighter's HEAD is (for close-ups and glowing eyes)
function iHead(ch, x, y, s, face, pz) {
  const L = lookFor(ch, 0), S = s * (L.scale || 1), hipY = -(LEG_UP + LEG_LOW - 1) - (pz.bob || 0) * LEG_SCALE;
  const sh = { x: Math.sin(pz.lean || 0) * TORSO * face, y: hipY - Math.cos(pz.lean || 0) * TORSO };
  return { x: x + (sh.x + Math.sin(pz.lean || 0) * NECK * face) * S, y: y + (sh.y - NECK) * S, r: 12 * S };
}
// a CLOSE-UP: the fighter drawn so their head sits right on (hx, hy)
function iCloseUp(ch, s, face, pz, hx, hy, o = {}) {
  const h0 = iHead(ch, 0, 0, s, face, pz);
  iFig(ch, hx - h0.x, hy - h0.y, s, face, pz, { still: true, ...o });
  return { x: hx, y: hy, r: h0.r, fx: hx - h0.x, fy: hy - h0.y };
}
const iHand = (ch, x, y, s, face, pz, arm = 'a') => titleHand({ x, y, s: s * (lookFor(ch, 0).scale || 1), face }, pz, lookFor(ch, 0), arm);
// glowing EYES on a head (close-ups)
function iEyes(hd, face, col, a = 1, size = 1) {
  if (a <= 0) return;
  const ex = hd.x + face * hd.r * 0.42, ey = hd.y - hd.r * 0.12;
  iGlow(ex, ey, hd.r * 0.9 * size, col, a);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, hd.r * 0.16 * size, hd.r * 0.07 * size, -0.15 * face, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
const IKI = { COLBY: '#ff3b3b', LANCE: '#7fd8ff', LANCEJR: '#ffe066', HAILIE: '#ff4d6d', COLTEN: '#46e05a', SEVON: '#ff8a1a', COLBALIAS: '#b0001a', HUNTER: '#4dff6a', AIDEN: '#ff6a1a', FLAMEKING: '#ffb01a', OLDMAN: '#8fe3ff', STICKMAN: '#d0d0d8' };
const iName = c => (typeof charName === 'function' ? charName(c) : c);
function iLogo(cx, cy, k, a = 1, sc = 1) {          // DOODLE BROTHERS (the title's own letters)
  if (a <= 0) return;
  const PM = '"Permanent Marker", cursive';
  ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(sc * k, sc * k); ctx.translate(-W / 2, -190);
  titleLetters(ctx, 'Doodle', W / 2 - 230, 120, 70, PM, { tilt: -0.1, rot: 0.18, vary: 0.25, bounce: 0.12, shadow: '#5a0a0a', seed: 3, outline: 0.18, drop: 0.09 });
  titleLetters(ctx, 'BROTHERS', W / 2 + 10, 262, 158, PM, { tilt: -0.04, rot: 0.14, vary: 0.22, bounce: 0.1, shadow: '#5a0a0a', seed: 7, squeeze: 0.86, drop: 0.08 });
  ctx.restore();
}
function iCaption(txt, sub, x, y, a, col = '#ffffff', size = 46, align = 'left') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = align; ctx.lineJoin = 'round';
  ctx.font = `${size}px ${CG_FONT}`; ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#000'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y);
  if (sub) { ctx.font = `${Math.round(size * 0.42)}px ${CG_FONT}`; ctx.lineWidth = size * 0.1; ctx.strokeText(sub, x, y + size * 0.62); ctx.fillStyle = '#ffffff'; ctx.fillText(sub, x, y + size * 0.62); }
  ctx.restore();
}

// ---------------- THE SCENES ----------------
// each: [from, to, draw(t = seconds in, u = 0..1 through it, T = the song's time)]
const INTRO_SCENES = [
  // 0 - 1.45  A BRUSH paints the kanji for BROTHERS onto rice paper (the Kai brushstroke)
  [0, 1.45, (t, u) => {
    iGrad([[0, '#f6f1e4'], [1, '#e9e0cb']]);
    ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = '#b9a98a'; ctx.lineWidth = 1;
    for (let i = 0; i < 60; i++) { const y = ih(i, 4) * H, x = ih(i, 5) * W; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 + ih(i, 6) * 80, y + (ih(i, 7) - 0.5) * 6); ctx.stroke(); }
    ctx.restore();
    const z = 1.6 - 0.45 * iEase.out(u), cx = W / 2 + (1 - u) * 80, cy = H / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z); ctx.rotate(-0.05 + u * 0.05);
    ctx.font = `bold 230px "Yu Mincho", "MS Mincho", "Noto Serif JP", "Hiragino Mincho ProN", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const reveal = (ch, x0, k) => {                       // each character swept on by the brush, left to right, top to bottom
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - 130, -150, 260, 300 * k); ctx.clip();
      ctx.fillStyle = '#100c0c'; ctx.fillText(ch, x0, 0); ctx.restore();
    };
    reveal('兄', -125, iEase.out(iseg(t, 0.0, 0.55))); reveal('弟', 125, iEase.out(iseg(t, 0.45, 1.05)));
    ctx.fillStyle = '#100c0c';                              // ink spatter flung off the brush
    for (let i = 0; i < 26; i++) { const k = iseg(t, 0.1 + ih(i, 1) * 0.9, 0.2 + ih(i, 1) * 0.9); if (!k) continue; ctx.beginPath(); ctx.arc((ih(i, 2) - 0.5) * 620, (ih(i, 3) - 0.5) * 330, (2 + ih(i, 4) * 12) * k, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    const st = iEase.back(iseg(t, 1.0, 1.25));              // the red HANKO stamp
    if (st > 0) { ctx.save(); ctx.translate(W / 2 + 330, H / 2 + 150); ctx.rotate(0.12); ctx.scale(st, st); ctx.fillStyle = '#c4161c'; ctx.fillRect(-46, -46, 92, 92);
      ctx.fillStyle = '#f6f1e4'; ctx.font = `bold 44px ${CG_FONT}`; ctx.textAlign = 'center'; ctx.fillText('DB', 0, 16); ctx.restore(); }
  }],
  // 1.45 - 3.45  an orange slash -> a DRAGON BALL streaking through space at us
  [1.45, 3.45, (t, u, T) => {
    iGrad([[0, '#07103a'], [0.6, '#152a7a'], [1, '#3a1a6a']]);
    ctx.save(); for (let i = 0; i < 160; i++) { const k = (t * 0.6 + ih(i, 2)) % 1, d = Math.pow(k, 2.5), an = ih(i, 1) * 6.283, x = W / 2 + Math.cos(an) * d * 900, y = H / 2 + Math.sin(an) * d * 600;
      ctx.globalAlpha = Math.min(1, k * 1.5); ctx.fillStyle = i % 7 ? '#ffffff' : '#ffd27a'; ctx.fillRect(x, y, 1 + d * 4, 1 + d * 4); } ctx.restore();
    iMotes(30, '#ff6ad5', 0.25, t, 4, 60, 20, 4);
    // light beams from the ball
    const p = iEase.in(u), bx = lerp(W * 0.25, W * 0.62, u), by = lerp(H * 0.25, H * 0.55, u), br = lerp(18, 200, p);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const an = i * 1.05 + t * 0.6; ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffd27a';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(an - 0.06) * 1600, by + Math.sin(an - 0.06) * 1600); ctx.lineTo(bx + Math.cos(an + 0.06) * 1600, by + Math.sin(an + 0.06) * 1600); ctx.fill(); }
    ctx.restore();
    for (let k = 1; k < 8; k++) iGlow(bx - (bx - W * 0.2) * k * 0.06, by - (by - H * 0.2) * k * 0.06, br * (1 - k * 0.1), '#ff9a1a', 0.3 * (1 - k / 8), false);   // the comet trail
    iDball(bx, by, br, 4, t * 2.5);
    // little balls tumbling past
    for (let i = 0; i < 3; i++) { const k = iseg(t, 0.4 + i * 0.4, 1.3 + i * 0.4); if (k > 0 && k < 1) iDball(lerp(W * (0.9 - i * 0.2), W * (0.1 + i * 0.3), k), lerp(H * 0.15, H * 0.9, k), 10 + i * 4, i + 2, k * 8, 0.9); }
    const w0 = iseg(t, 0, 0.3);                             // the orange slash it came out of
    if (w0 < 1) { ctx.save(); ctx.fillStyle = '#ff5a12'; ctx.beginPath(); ctx.moveTo(-OX, -OY); ctx.lineTo(W * (1.4 - w0 * 1.6), -OY); ctx.lineTo(W * (0.6 - w0 * 1.6), H + OY); ctx.lineTo(-OX, H + OY); ctx.fill();
      ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(W * (1.4 - w0 * 1.6), -OY); ctx.lineTo(W * (1.6 - w0 * 1.6), -OY); ctx.lineTo(W * (0.8 - w0 * 1.6), H + OY); ctx.lineTo(W * (0.6 - w0 * 1.6), H + OY); ctx.fill(); ctx.restore(); }
  }],
  // 3.45 - 6.35  it hits the ground -> GOLDEN KI ERUPTS and fills the screen
  [3.45, 6.35, (t, u, T) => {
    iGrad([[0, '#061033'], [1, '#14285e']]);
    const rise = iEase.out(iseg(t, 0, 1.0)), fill = iseg(t, 0.9, 2.9);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) {                           // great golden tongues licking up
      const ph = t * (1.5 + ih(i, 1)) + ih(i, 2) * 6, x = W / 2 + (ih(i, 3) - 0.5) * (240 + fill * 1600) + Math.sin(ph) * 40;
      const h = (200 + ih(i, 4) * 500) * rise * (1 + fill * 1.5), w = (40 + ih(i, 5) * 80) * (1 + fill * 2.5), y0 = H + 40;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(ph * 2); ctx.fillStyle = i % 3 ? '#ffc21a' : '#fff4b0';
      ctx.beginPath(); ctx.moveTo(x - w, y0); ctx.quadraticCurveTo(x - w * 0.4 + Math.sin(ph) * 50, y0 - h * 0.6, x + Math.sin(ph * 1.3) * w * 0.6, y0 - h);
      ctx.quadraticCurveTo(x + w * 0.4 + Math.sin(ph) * 30, y0 - h * 0.5, x + w, y0); ctx.fill();
    }
    ctx.restore();
    iGlow(W / 2, H + 60, 300 + fill * 900, '#ffc21a', 0.7);
    for (let i = 0; i < 4; i++) if (ih(Math.floor(T * 10), i) > 0.5) iBolt(W / 2 + (ih(i, Math.floor(T * 10)) - 0.5) * 700, H, W / 2 + (ih(i + 9, Math.floor(T * 10)) - 0.5) * 900, H * 0.1 * ih(i, 4), '#fff8c8', 3, Math.floor(T * 10) + i);
    iSpeedLines(W / 2, H * 0.85, 40, '#fff6c8', 0.25 * fill, 160, T, 7);
    iFlash('#ffe680', iseg(t, 2.3, 2.9) * 0.85);
  }],
  // 6.35 - 8.2  the INK DRAGON coils into view, eyes blazing red
  [6.35, 8.2, (t, u, T) => { introDragonBG(t, T); introDragon(t + 1.8, 1.25 - 0.12 * u, W * 0.5, H * 0.33, 1); iFlash('#fff0b0', 1 - iseg(t, 0, 0.25)); }],
  // 8.2 - 8.6  a close-up: Lance's hand opens... and clenches
  [8.2, 8.6, (t, u, T) => {
    introDragonBG(t + 1.85, T); ctx.save(); ctx.globalAlpha = 0.6; introDragon(t + 3.6, 1.5, W * 0.5, H * 0.3, 1); ctx.restore();
    const pz = { ...IP.charge, lean: 0.05 };
    iAura(W * 0.46, H * 1.45, 5.5, '#7cff6a', T, 0.55, { sparks: 10 });
    const hd = iCloseUp('LANCE', 5.5, 1, pz, W * 0.46, H * 0.4);
    iEyes(hd, 1, '#c8ffb8', iseg(t, 0.12, 0.2), 1.3);
    iSpeedLines(W * 0.46, H * 0.4, 40, '#d8ffd0', 0.35 * iseg(t, 0.12, 0.2), 260, T, 8);
  }],
  // 8.6 - 11.0  LANCE POWERS UP in front of the dragon - and it all goes WHITE
  [8.6, 11.0, (t, u, T) => {
    introDragonBG(t + 2.25, T); introDragon(t + 4, 0.85, W * 0.5, H * 0.28, 1);
    const pw = iseg(t, 0, 1.5), x = W * 0.5, y = H * 0.82;
    for (let i = 0; i < 5; i++) iRing(x, y - 50, (t * 260 + i * 110) % 560, 3, '#b8ff9a', 0.35 * (1 - ((t * 260 + i * 110) % 560) / 560));
    iAura(x, y, 2.3, '#6aff5a', T, 0.6 + 0.4 * pw, { tall: 1 + pw * 0.8, wide: 1 + pw * 0.4, bolts: 2, boltCol: '#d8ffc8', sparks: 24 });
    iFig('LANCE', x, y, 2.3, 1, iKeys(t, [[0, IP.ready], [0.5, IP.charge], [1.4, IP.charge], [1.75, IP.roar]]), { glow: '#8aff6a' });
    const blast = iseg(t, 1.75, 2.4);                       // the ki ball in his hands - and it BURSTS
    if (blast > 0) { iGlow(x + 20, y - 80, 60 + blast * 1400, '#e8f4ff', Math.min(1, blast * 1.6)); iRing(x, y - 80, blast * 900, 30 * (1 - blast), '#ffffff', 1 - blast); }
    iSpeedLines(x, y - 70, 48, '#ffffff', 0.3 * pw, 150, T, 3);
  }],
  // 11.0 - 16.1  DOODLE BROTHERS smashes down over the mountains - and Colby rides a golden cloud past it
  [11.0, 16.1, (t, u, T) => {
    iGrad([[0, '#1a5fd6'], [0.55, '#62a8f2'], [1, '#d9efff']]);
    iCloudBank(H * 0.62, 0.7, t, 12, 11, ['#ffffff', '#eef5ff', '#cfe2fb'], 12, 0.95);
    const pan = t * 14;
    ctx.save(); ctx.translate(-pan, 0);
    iMesa(160, H + 30, 230, 470, '#e2b77c', '#a8743f', '#6fae3a', 1); iMesa(1060, H + 30, 280, 520, '#e2b77c', '#a8743f', '#6fae3a', 2);
    iMesa(1350, H + 30, 200, 360, '#d5a86d', '#9a6a39', '#6fae3a', 3); iMesa(-80, H + 30, 160, 300, '#d5a86d', '#9a6a39', '#6fae3a', 4);
    ctx.restore();
    ctx.fillStyle = '#3d8a3a'; ctx.beginPath(); ctx.moveTo(-OX, H + OY); for (let x = -OX; x <= W + OX; x += 40) ctx.lineTo(x, H - 40 - 20 * Math.sin(x * 0.01 + 1) - 10 * ih(x, 1)); ctx.lineTo(W + OX, H + OY); ctx.fill();
    const k = iseg(t, 0, 0.35), sl = k < 1 ? 2.6 - 1.6 * iEase.in(k) : 1 + 0.06 * Math.sin(iseg(t, 0.35, 0.8) * Math.PI) * (1 - iseg(t, 0.35, 0.8));
    if (k >= 1) iGlow(W / 2, H * 0.36, 600, '#ffffff', 0.35 * (1 - iseg(t, 0.35, 1.2)));
    iLogo(W / 2, H * 0.4, sl, Math.min(1, k * 3), 0.9);
    if (t < 0.6) iSpeedLines(W / 2, H * 0.36, 60, '#ffffff', 0.7 * (1 - iseg(t, 0.2, 0.6)), 240, T, 11);
    iFlash('#ffffff', (1 - iseg(t, 0, 0.12)) + (t > 0.35 ? 0.7 * (1 - iseg(t, 0.35, 0.6)) : 0));
    // COLBY on the golden cloud, swooping across - the trail curls round the logo
    const fl = iseg(t, 3.7, 5.0);
    if (fl > 0 && fl < 1) {
      const fx = lerp(-200, W + 260, iEase.io(fl)), fy = H * 0.3 + Math.sin(fl * Math.PI * 1.2) * 150;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffd23f'; ctx.lineCap = 'round';
      for (let k2 = 0; k2 < 18; k2++) { const q = Math.max(0, fl - k2 * 0.02), qx = lerp(-200, W + 260, iEase.io(q)), qy = H * 0.3 + Math.sin(q * Math.PI * 1.2) * 150 + 30;
        ctx.globalAlpha = 0.5 * (1 - k2 / 18); ctx.lineWidth = 40 * (1 - k2 / 18); ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx - 4, qy); ctx.stroke(); }
      ctx.restore();
      introNimbus(fx, fy + 30, 0.9, T);
      iFig('COLBY', fx, fy + 24, 0.95, 1, pose({ lean: 0.15, bob: -6, legA: [0.6, 0.6], legB: [-0.35, 0.5], armA: [2.7, -0.4], armB: [-0.3, -0.4] }));
    }
    const sw = iseg(t, 4.85, 5.1);                          // the golden streak wipes it away
    if (sw > 0) { ctx.save(); ctx.fillStyle = '#ffcf2e'; ctx.beginPath(); ctx.moveTo(W * (1.3 - sw * 2.4), -OY); ctx.lineTo(W * (2.3 - sw * 2.4), -OY); ctx.lineTo(W * (1.6 - sw * 2.4), H + OY); ctx.lineTo(W * (0.6 - sw * 2.4), H + OY); ctx.fill(); ctx.restore(); }
  }],
  // 16.1 - 22.4  THE STORM: a wasteland under black cloud, lightning - and everyone's ki tearing across the sky
  [16.1, 19.4, (t, u, T) => introStorm(t, T)],
  // 19.4 - 22.4  COLTEN plants the banner on a mountain of dead tyranids
  [19.4, 22.4, (t, u, T) => introBanner(t, T)],
  // 22.4 - 22.9  RED - Lance, a silhouette, fists clenched
  [22.4, 22.9, (t, u, T) => {
    iFill('#e01010'); iGlow(W / 2, H * 0.62, 500, '#ff6a3a', 0.5);
    iFig('LANCE', W / 2, H * 0.92 + 30 * (1 - u), 3.2 + u * 0.3, 1, IP.charge, { tint: '#7a0000', still: true });
    iSpeedLines(W / 2, H * 0.55, 40, '#ff9a8a', 0.4, 220, T, 22);
  }],
  // 22.9 - 26.0  THE WHOLE CAST on the rocks, the wind in their faces... and on the beat, they all LEAP
  [22.9, 26.0, (t, u, T) => introLineup(t, T)],
  // 26.0 - 26.5  a close-up: Lance's back, the kanji on his gi, rising
  [26.0, 26.5, (t, u, T) => {
    iGrad([[0, '#2a2e3e'], [1, '#4a4e62']]);
    iStreaks(Math.PI / 2, 40, '#c8ccdc', 0.35, T, 26, 300, 3);
    iAura(W * 0.5, H + 330 - u * 300, 4.2, '#7fd8ff', T, 0.5, { sparks: 12 });
    iFig('LANCE', W * 0.5, H + 330 - u * 300, 4.2, 1, IP.flyUp, { still: true });
  }],
  // 26.5 - 28.4  HAILIE's portal: everyone yanked out of their own worlds and sucked through it - to the tournament
  [26.5, 28.4, (t, u, T) => introPortal(t, T)],
  // 28.4 - 30.5  SEVON - ODM gear: hooks in the mountain tops, swinging peak to peak high over the clouds
  [28.4, 30.5, (t, u, T) => introOdm(t, T)],
  // 30.5 - 34.4  ABOVE THE CLOUDS - Captain Heel's pirate ship comes sailing up out of them
  [30.5, 34.4, (t, u, T) => introSkyShip(t + 1.0, T)],
  // 34.4 - 36.4  on deck: Captain Heel at the wheel
  [34.4, 36.4, (t, u, T) => introDeck(t, T)],
  // 36.4 - 38.6  HAILIE on the end of a beam high over the storm, arms crossed, cape cracking in the wind
  [36.4, 38.6, (t, u, T) => introLookout(t, u, T)],
  // 38.6 - 40.4  LANCE on the golden cloud
  [38.6, 40.4, (t, u, T) => introNimbusRide(t, T)],
  // 40.4 - 40.9  pink: three silhouettes (Colby, Lance, Colten)
  [40.4, 40.9, (t, u, T) => {
    iGrad([[0, '#ff9ab8'], [1, '#ff5a8a']]); iSpeedLines(W / 2, H / 2, 50, '#ffd6e4', 0.5, 200, T, 40);
    [['COLTEN', 0.24, IP.cross], ['LANCE', 0.5, IP.ready], ['COLBY', 0.76, iIdle('COLBY')]].forEach(([c, xx, pz], i) => iFig(c, W * xx, H * 0.95, 2.6 - (i === 1 ? -0.4 : 0), i === 2 ? -1 : 1, pz, { tint: '#3a0a1e', still: true }));
  }],
  // 40.9 - 44.4  COLBY'S KATA on the green hill - kick, kick, scythe, every one on the beat
  [40.9, 44.4, (t, u, T) => introKata(t, T)],
  // 44.4 - 49.4  THE OLD MAN'S ISLAND - the Dragon Balls fly past, he goes MAX POWER, the Flame King holds up his sun
  [44.4, 47.17, (t, u, T) => introIsland(t, T)],
  // 47.17 - 49.4  THE FLAME KING training at the foot of a volcano - slash, slash... and it ERUPTS with the last one
  [47.17, 49.4, (t, u, T) => introVolcano(t, T)],
  // 49.4 - 50.3  HUNTER - the smirk
  [49.4, 50.3, (t, u, T) => {
    iGrad([[0, '#0b2a12'], [1, '#2a6a2a']]); iSpeedLines(W * 0.6, H * 0.45, 30, '#9aff9a', 0.25, 260, T, 49);
    const pz = { ...IP.cross, lean: -0.1 };
    iAura(W * 0.6, H * 1.5, 4.2, '#4dff6a', T, 0.45, { sparks: 10 });
    const hd = iCloseUp('HUNTER', 3.6, -1, pz, W * 0.6, H * 0.36); iEyes(hd, -1, '#7dff7a', iseg(t, 0.3, 0.45));
  }],
  // 50.3 - 53.0  THE STANDOFF: Hunter up on the rock, Lance down below - then their eyes, one each
  [50.3, 53.0, (t, u, T) => introStandoff(t, T)],
  // 53.0 - 57.4  THE FLASHES: Lance and Hunter collide - then Hailie, Sevon, Colten, Aiden, one beat each
  [53.0, 57.4, (t, u, T) => introFlashes(t, T)],
  // 57.4 - 61.2  COLBALIAS - the smile, the red eye, the arms spread... and the clones rising behind him
  [57.4, 61.2, (t, u, T) => introColbalias(t, T)],
  // 61.2 - 66.9  THE ROLL CALL - the whole cast along the cliff at sunset, every aura lighting up as we pass
  [61.2, 66.9, (t, u, T) => introRollCall(t, T)],
  // 66.9 - 72.4  THE FIGHT: Colbalias and his clones on Lance - the lava field, the exchange, Lance knocked down
  [66.9, 72.4, (t, u, T) => introFight(t, T)],
  // 72.4 - 76.0  Lance, on one knee... rage... SUPER SAIYAN
  [72.4, 76.0, (t, u, T) => introSsj(t, T)],
  // 76.0 - 80.4  THE RUSH: golden, straight through the clones - and his fist meets Colbalias's
  [76.0, 80.4, (t, u, T) => introRush(t, T)],
  // 80.4 - 81.9  Lance, grinning, the two-finger salute
  [80.4, 81.9, (t, u, T) => {
    iGrad([[0, '#2f7fe8'], [1, '#bfe2ff']]); iCloudBank(H * 0.8, 0.8, t, 30, 80, undefined, 12);
    iMesa(W * 0.85, H + 40, 260, 420, '#e2b77c', '#a8743f', '#6fae3a', 81);
    const pz = iKeys(t, [[0, IP.stand], [0.35, IP.salute], [1.0, { ...IP.salute, armA: [2.6, -2.2] }]]);
    const hd = iCloseUp('LANCE', 3.8, 1, pz, W * 0.42, H * 0.36);
    const sp = iseg(t, 0.4, 0.7); if (sp > 0 && sp < 1) { iGlow(hd.x + 70, hd.y - 40, 60 * (1 - Math.abs(sp - 0.5) * 2), '#ffffff', 1); }   // the TWINKLE
    iFlash('#fff6c8', 1 - iseg(t, 0, 0.3));
  }],
  // 81.9 - 85.0  THE TEAM - everyone, the Dragon Balls round them, DOODLE BROTHERS
  [81.9, 85.01, (t, u, T) => introFinale(t, T)],
];

// ---- the INK DRAGON (our Shenron): a brush-ink serpent, glowing green, red eyes ----
function introDragonBG(t, T) {
  iGrad([[0, '#031a0c'], [0.5, '#0a3a1a'], [1, '#062010']]);
  for (let i = 0; i < 6; i++) { const y = H * (0.25 + i * 0.14); ctx.fillStyle = `rgba(20,${70 + i * 10},40,0.35)`; ctx.beginPath(); ctx.ellipse(W / 2 + Math.sin(t * 0.3 + i) * 200, y, 1000, 70, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#0c1a10'; ctx.beginPath(); ctx.moveTo(-OX, H + OY);
  for (let x = -OX; x <= W + OX; x += 30) ctx.lineTo(x, H * 0.86 - 60 * Math.abs(Math.sin(x * 0.006 + 2)) - 30 * ih(x, 3)); ctx.lineTo(W + OX, H + OY); ctx.fill();
  iMotes(40, '#9aff8a', 0.35, T, 6, 30, -60, 3);
}
// THE INK DRAGON, FACING US (the Shenron pose): the head dead centre looking straight down the lens, jaws working,
// arms reaching out - and the body coiled in a great figure-of-eight behind it, sliding round and round its own coils
// forever (the scales travel along it; the shape holds still), the tail end lashing
const DRAGON_PATH = [[0, 40], [70, 150], [260, 175], [400, 60], [360, -120], [200, -160], [70, -40], [-60, 110], [-230, 175], [-400, 70], [-380, -110], [-220, -160], [-90, -50], [10, 110], [70, 240], [40, 330], [-20, 380]];
function dragonPt(u) {                                             // Catmull-Rom along the path, u = 0 (neck) .. 1 (tail)
  const P = DRAGON_PATH, n = P.length - 1, f = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)];
  const c = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * k + (2 * a - 5 * b + 4 * c2 - d) * k * k + (-a + 3 * b - 3 * c2 + d) * k * k * k);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
}
function introDragon(t, sc, cx, cy, a = 1) {
  const N = 150, pts = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, [bx, by] = dragonPt(u), [nx2, ny2] = dragonPt(Math.min(1, u + 0.004)), L = Math.hypot(nx2 - bx, ny2 - by) || 1;
    const w = Math.sin(u * 26 - t * 6) * 7 * clamp((u - 0.05) * 6, 0, 1) + (u > 0.85 ? Math.sin(t * 7 + u * 20) * 40 * (u - 0.85) / 0.15 : 0);
    pts.push([cx + (bx - (ny2 - by) / L * w) * sc, cy + (by + (nx2 - bx) / L * w) * sc]);
  }
  const wid = u => (74 - 54 * Math.pow(u, 1.4)) * sc;
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = ctx.lineJoin = 'round';
  // the body - tail first so the neck lies over it
  ctx.shadowColor = '#5aff6a'; ctx.shadowBlur = 30;
  ctx.strokeStyle = '#0c2410'; ctx.lineWidth = wid(0) + 8 * sc; ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.stroke();
  ctx.shadowBlur = 0;
  for (let i = N - 1; i >= 0; i--) {
    const u = i / N, [x0, y0] = pts[i + 1], [x1, y1] = pts[i], wd = wid(u), an = Math.atan2(y1 - y0, x1 - x0), nx = Math.cos(an + 1.57), ny = Math.sin(an + 1.57);
    ctx.strokeStyle = '#0c2410'; ctx.lineWidth = wd + 7 * sc; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#2e8f2a'; ctx.lineWidth = wd; ctx.stroke();
    // the belly: cream, with the red line, down one side
    ctx.strokeStyle = '#c81e1e'; ctx.lineWidth = wd * 0.58; ctx.beginPath(); ctx.moveTo(x0 + nx * wd * 0.2, y0 + ny * wd * 0.2); ctx.lineTo(x1 + nx * wd * 0.2, y1 + ny * wd * 0.2); ctx.stroke();
    ctx.strokeStyle = '#f2e2b0'; ctx.lineWidth = wd * 0.5; ctx.stroke();
  }
  // the SCALES + spines - they slide along the body, head to tail, forever
  const slide = t * 0.09;
  for (let j = 0; j < 60; j++) {
    const u = ((j / 60 + slide) % 1); if (u < 0.03 || u > 0.97) continue;
    const i = Math.floor(u * N), [x0, y0] = pts[i], [x1, y1] = pts[Math.min(N, i + 1)], an = Math.atan2(y1 - y0, x1 - x0), wd = wid(u);
    const bx = x0 - Math.cos(an + 1.57) * wd * 0.2, by = y0 - Math.sin(an + 1.57) * wd * 0.2;
    ctx.strokeStyle = 'rgba(10,40,10,0.45)'; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.arc(bx, by, wd * 0.26, an + 1.9, an + 4.4); ctx.stroke();
    if (j % 2 === 0) { const sx = x0 - Math.cos(an + 1.57) * wd * 0.5, sy = y0 - Math.sin(an + 1.57) * wd * 0.5;
      ctx.fillStyle = '#1d5a1a'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(an - 2.2) * wd * 0.55, sy + Math.sin(an - 2.2) * wd * 0.55); ctx.lineTo(sx + Math.cos(an) * wd * 0.35, sy + Math.sin(an) * wd * 0.35); ctx.fill(); }
  }
  // THE HEAD - straight on
  const S = sc * 1.1, jaw = 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2));
  ctx.save(); ctx.translate(cx, cy); ctx.scale(S, S);
  ctx.strokeStyle = '#c9a25a'; ctx.lineWidth = 7; ctx.lineCap = 'round';       // the antlers
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 18, -46); ctx.quadraticCurveTo(sg * 30, -100, sg * 22, -140); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sg * 26, -88); ctx.lineTo(sg * 52, -112); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sg * 24, -116); ctx.lineTo(sg * 6, -136); ctx.stroke(); }
  ctx.strokeStyle = '#163a14'; ctx.lineWidth = 3;                                  // the whiskers, streaming out
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 30, 10); ctx.bezierCurveTo(sg * 110, -20 + Math.sin(t * 3) * 20, sg * 180, 40 + Math.cos(t * 2.5) * 25, sg * 260, -10 + Math.sin(t * 2 + 1) * 30); ctx.stroke(); }
  ctx.fillStyle = '#1d5a1a';                                                       // the frills / ears
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 40, -30); ctx.lineTo(sg * 92, -58); ctx.lineTo(sg * 70, -20); ctx.lineTo(sg * 96, -14); ctx.lineTo(sg * 44, 0); ctx.fill(); }
  ctx.shadowColor = '#5aff6a'; ctx.shadowBlur = 24;
  ctx.fillStyle = '#2e8f2a'; ctx.strokeStyle = '#0c2410'; ctx.lineWidth = 5;      // the skull
  ctx.beginPath(); ctx.moveTo(-44, -40); ctx.quadraticCurveTo(0, -66, 44, -40); ctx.lineTo(50, 0); ctx.lineTo(36, 24); ctx.lineTo(-36, 24); ctx.lineTo(-50, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#5a0e1a'; ctx.beginPath(); ctx.moveTo(-34, 18); ctx.lineTo(34, 18); ctx.lineTo(30, 18 + 46 * jaw); ctx.lineTo(-30, 18 + 46 * jaw); ctx.closePath(); ctx.fill();   // the open MOUTH
  ctx.fillStyle = '#ff7a9a'; ctx.beginPath(); ctx.ellipse(0, 22 + 34 * jaw, 14, 10 * jaw + 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4ead0'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 13 - 5, 18); ctx.lineTo(k * 13, 30); ctx.lineTo(k * 13 + 5, 18); ctx.fill(); ctx.beginPath(); ctx.moveTo(k * 12 - 4, 18 + 46 * jaw); ctx.lineTo(k * 12, 8 + 46 * jaw); ctx.lineTo(k * 12 + 4, 18 + 46 * jaw); ctx.fill(); }
  ctx.fillStyle = '#2e8f2a'; ctx.strokeStyle = '#0c2410'; ctx.lineWidth = 5;      // the lower jaw
  ctx.beginPath(); ctx.moveTo(-34, 18 + 46 * jaw); ctx.lineTo(34, 18 + 46 * jaw); ctx.lineTo(24, 30 + 46 * jaw); ctx.lineTo(-24, 30 + 46 * jaw); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3aa636'; ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(26, -6); ctx.lineTo(22, 18); ctx.lineTo(-22, 18); ctx.fill();   // the snout
  ctx.fillStyle = '#0c2410'; ctx.beginPath(); ctx.arc(-9, 8, 3.5, 0, Math.PI * 2); ctx.arc(9, 8, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0c2410'; ctx.lineWidth = 6;                                  // the brows (angry)
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 8, -24); ctx.lineTo(sg * 40, -36); ctx.stroke(); }
  ctx.shadowColor = '#ff2222'; ctx.shadowBlur = 24; ctx.fillStyle = '#ff2222';    // THE EYES
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sg * 24, -20, 12, 6, sg * 0.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.shadowBlur = 0; ctx.fillStyle = '#ffffff'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sg * 22, -21, 4, 2, sg * 0.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.restore();
}
function introNimbus(x, y, s, T) {
  iGlow(x, y, 120 * s, '#ffd23f', 0.5, false);
  ctx.save(); ctx.fillStyle = '#ffe15a'; ctx.strokeStyle = '#d9a514'; ctx.lineWidth = 3 * s;
  for (let k = 0; k < 7; k++) { const px = x + (k - 3) * 22 * s, py = y + Math.sin(T * 6 + k) * 3 * s; ctx.beginPath(); ctx.arc(px, py, (24 - Math.abs(k - 3) * 3) * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff6b8'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + (k - 1.5) * 22 * s, y - 10 * s, 9 * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function iStreakTrail(x0, y0, x1, y1, col, a, w = 26) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, col); g.addColorStop(1, col + '00'); ctx.strokeStyle = g; ctx.globalAlpha = a; ctx.lineCap = 'round';
  ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.3; ctx.globalAlpha = a * 0.8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(lerp(x0, x1, 0.5), lerp(y0, y1, 0.5)); ctx.stroke();
  ctx.restore();
}

// ---- 16.1 THE STORM ----
function introStorm(t, T) {
  iGrad([[0, '#0b0d18'], [0.55, '#2a2e48'], [1, '#3c3550']]);
  for (let i = 0; i < 9; i++) { const y = H * (0.05 + i * 0.07), x = W * 0.5 + Math.sin(i * 1.7 + t * 0.25) * 400 - t * 30 * (i % 3 + 1); ctx.fillStyle = `rgba(${30 + i * 6},${32 + i * 6},${52 + i * 6},0.6)`; ctx.beginPath(); ctx.ellipse(((x % (W + 800)) + W + 800) % (W + 800) - 400, y, 700, 50 + i * 4, 0, 0, Math.PI * 2); ctx.fill(); }
  const fr = Math.floor(t * 7);                                     // LIGHTNING
  for (let i = 0; i < 3; i++) if (ih(fr, i + 1) > 0.72) { const x = W * ih(fr, i + 5); iBolt(x, -20, x + (ih(fr, i + 8) - 0.5) * 200, H * 0.7, ['#9ec8ff', '#ff6a6a', '#8aff9a'][i], 3, fr * 7 + i, 0.25); iFlash('#b8c8ff', 0.08); }
  // the wasteland: rock spires, lit from below
  ctx.fillStyle = '#1a1420';
  for (let i = 0; i < 14; i++) { const x = ih(i, 30) * (W + 200) - 100 - t * 20, w = 40 + ih(i, 31) * 70, h = 60 + ih(i, 32) * 180;
    ctx.beginPath(); ctx.moveTo(x - w / 2, H + 10); ctx.lineTo(x - w * 0.3, H - h); ctx.lineTo(x + w * 0.25, H - h - 10); ctx.lineTo(x + w / 2, H + 10); ctx.fill(); }
  ctx.fillStyle = '#120e16'; ctx.fillRect(-OX, H - 40, SW, 40 + OY);
  // the KI STREAKS - everyone's colour, racing across the sky
  const C = ['LANCE', 'HUNTER', 'COLBY', 'HAILIE', 'SEVON', 'COLTEN', 'AIDEN', 'FLAMEKING', 'OLDMAN', 'COLBALIAS'];
  C.forEach((c, i) => {
    const st = 0.05 + i * 0.2, k = iseg(t, st, st + 1.0); if (k <= 0 || k >= 1) return;
    const dir = i % 2 ? -1 : 1, y0 = H * (0.18 + ih(i, 3) * 0.45), y1 = y0 + (ih(i, 4) - 0.5) * 240;
    const x = dir > 0 ? lerp(-200, W + 200, k) : lerp(W + 200, -200, k), y = lerp(y0, y1, k);
    iStreakTrail(x, y, x - dir * 520, y - (y1 - y0) * 0.4, IKI[c], 0.9, 30);
    iGlow(x, y, 70, IKI[c], 0.9);
    iFig(c, x, y + 40, 0.55, dir, IP.fly, { glow: IKI[c] });
  });
  // two of them COLLIDE in the middle (Lance + Hunter) - a burst of light
  const cl = iseg(t, 2.25, 3.2);
  if (cl > 0) { const x = W * 0.55, y = H * 0.38; iGlow(x, y, 80 + cl * 500, '#ffffff', 1 - cl); iRing(x, y, cl * 600, 18 * (1 - cl), '#ffe680', 1 - cl);
    for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283, r = cl * 400; iBolt(x, y, x + Math.cos(an) * r, y + Math.sin(an) * r, i % 2 ? '#9fe8ff' : '#7dff7a', 2.5, i + 100, 0.2); } }
}
// ---- 22.9 THE LINEUP ----
function introLineup(t, T) {
  iGrad([[0, '#1a1c26'], [0.6, '#3a3c4e'], [1, '#575263']]);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(80,84,100,${0.3 + i * 0.05})`; ctx.beginPath(); ctx.ellipse(W * (0.2 + i * 0.15) - t * 40, H * (0.15 + i * 0.07), 500, 50, 0, 0, Math.PI * 2); ctx.fill(); }
  // the rocky ground
  ctx.fillStyle = '#3a2c28'; ctx.beginPath(); ctx.moveTo(-OX, H + OY); for (let x = -OX; x <= W + OX; x += 30) ctx.lineTo(x, H * 0.8 - 30 * Math.abs(Math.sin(x * 0.01)) - 10 * ih(x, 7)); ctx.lineTo(W + OX, H + OY); ctx.fill();
  ctx.fillStyle = '#5a4238'; for (let i = 0; i < 9; i++) { const x = ih(i, 40) * W, w = 50 + ih(i, 41) * 90; ctx.beginPath(); ctx.moveTo(x - w, H + 10); ctx.lineTo(x - w * 0.4, H * 0.86 - ih(i, 42) * 40); ctx.lineTo(x + w * 0.5, H * 0.87); ctx.lineTo(x + w, H + 10); ctx.fill(); }
  iMotes(60, '#b8a89a', 0.5, T, 23, 300, 10, 3);                    // the wind
  const z = 1 + t * 0.03, leap = 1.55;
  const cast = [['OLDMAN', 0.08, 1.0], ['FLAMEKING', 0.18, 1.0], ['HAILIE', 0.28, 1.0], ['COLBY', 0.38, 1.05], ['LANCE', 0.5, 1.15], ['HUNTER', 0.62, 1.05], ['SEVON', 0.72, 1.0], ['COLTEN', 0.82, 1.0], ['AIDEN', 0.92, 1.0]];
  cast.forEach(([c, xx, s], i) => {
    const d = Math.abs(xx - 0.5), lt = leap + d * 0.6, k = iseg(t, lt, lt + 1.0);
    const x = W / 2 + (W * xx - W / 2) * z, y = H * 0.86 - iEase.in(k) * 900, sc = 1.95 * s * z;
    const pz = k > 0 ? iKeys(k, [[0, IP.charge], [0.15, IP.leap], [0.6, IP.flyUp]]) : iKeys(t, [[0, iIdle(c)], [0.8 + d, IP.ready]]);
    if (k > 0) iStreakTrail(x, y - 40, x, y + 220 * k, IKI[c], 0.6 * k);
    if (t > 0.8 + d) iAura(x, y, sc, IKI[c], T + i, 0.3 + 0.3 * k, { sparks: 6 });
    iFig(c, x, y, sc, xx < 0.5 ? 1 : -1, pz);
    if (k > 0 && k < 0.2) dustPuff(x, H * 0.86, k);
  });
  iCaption('', '', 0, 0, 0);
}
function dustPuff(x, y, k) { ctx.save(); ctx.globalAlpha = 0.6 * (1 - k * 5); ctx.fillStyle = '#9a8a7a'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + (i - 2.5) * 30 * (1 + k * 6), y - 8, 20 + k * 80, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
// ---- 19.4 COLTEN'S BANNER: a mountain of dead tyranids, and him on top of it ----
// one dead TYRANID (x, y = its middle; rot; s = size) - purple hide, bone carapace, scything talons, all gone limp
function iNid(x, y, s, rot, seed) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * (ih(seed, 1) < 0.5 ? -1 : 1), s);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = '#2a0f30'; ctx.lineWidth = 5;                                  // legs, curled
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-20 + k * 18, 10); ctx.quadraticCurveTo(-30 + k * 18, 34, -10 + k * 18 + ih(seed, k) * 10, 30); ctx.stroke(); }
  ctx.fillStyle = '#4a1f5c'; ctx.strokeStyle = '#1a0820'; ctx.lineWidth = 3;      // the body + tail
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-38, -6); ctx.quadraticCurveTo(-70, 0, -86, 14); ctx.quadraticCurveTo(-66, 6, -38, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e6d8bc';                                                       // bone carapace plates
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(-24 + k * 16, -12, 10, 7, -0.2, Math.PI, 0); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(34, -10); ctx.lineTo(78, -22); ctx.lineTo(70, -4); ctx.lineTo(80, 6); ctx.lineTo(40, 8); ctx.closePath(); ctx.fill(); ctx.stroke();   // the head crest
  ctx.fillStyle = '#4a1f5c'; ctx.beginPath(); ctx.moveTo(44, 4); ctx.lineTo(72, 8); ctx.lineTo(50, 16); ctx.fill(); ctx.stroke();   // the jaw, hanging
  ctx.strokeStyle = '#e6d8bc'; ctx.lineWidth = 6;                                  // the SCYTHING TALONS
  ctx.beginPath(); ctx.moveTo(20, -8); ctx.quadraticCurveTo(40, -50, 70 + ih(seed, 4) * 20, -40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -6); ctx.quadraticCurveTo(0, -46, 30, -60); ctx.stroke();
  ctx.strokeStyle = '#1a0820'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = 'rgba(120,180,60,0.6)'; ctx.beginPath(); ctx.ellipse(10, 20, 22, 5, 0, 0, Math.PI * 2); ctx.fill();   // ichor
  ctx.restore();
}
// the BANNER: a crossbar, crimson cloth with a gold border and a winged gold skull, tassels - u = how unfurled it is
function iBanner(x, y, s, u, T) {
  if (u <= 0) return;
  const w = 120 * s, h = 180 * s * u, cols = 8;
  ctx.save(); ctx.lineJoin = 'round';
  ctx.fillStyle = '#c9a23a'; ctx.fillRect(x - w / 2 - 10 * s, y - 5 * s, w + 20 * s, 10 * s);   // the crossbar
  ctx.beginPath(); ctx.arc(x - w / 2 - 10 * s, y, 8 * s, 0, Math.PI * 2); ctx.arc(x + w / 2 + 10 * s, y, 8 * s, 0, Math.PI * 2); ctx.fill();
  const off = (yy) => Math.sin(T * 6 - yy * 0.03) * 10 * s * (yy - y) / (180 * s);   // (the wind)
  const edge = (side) => { const pts = []; for (let k = 0; k <= cols; k++) { const yy = y + 5 * s + k / cols * h; pts.push([x + side * w / 2 + off(yy), yy]); } return pts; };
  const L = edge(-1), Rr = edge(1), tipY = y + 5 * s + h, notch = y + 5 * s + h * 0.82;
  ctx.fillStyle = '#8a0f14'; ctx.strokeStyle = '#1a0404'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); L.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
  ctx.lineTo(x + off(notch), notch); Rr.slice().reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d8b040'; ctx.lineWidth = 5 * s; ctx.beginPath();          // the gold border
  L.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0] + 9 * s, p[1] + (i === 0 ? 8 * s : 0))); ctx.lineTo(x + off(notch), notch - 16 * s); Rr.slice().reverse().forEach((p, i, A) => ctx.lineTo(p[0] - 9 * s, p[1] + (i === A.length - 1 ? 8 * s : 0))); ctx.stroke();
  if (u > 0.6) {                                                                  // the emblem: a winged skull
    const ex = x + off(y + 70 * s), ey = y + 70 * s; ctx.globalAlpha = Math.min(1, (u - 0.6) * 3);
    ctx.fillStyle = '#e8c050'; ctx.strokeStyle = '#3a2004'; ctx.lineWidth = 2 * s;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(ex + sg * 14 * s, ey - 4 * s); for (let k = 0; k < 4; k++) ctx.lineTo(ex + sg * (26 + k * 9) * s, ey - (16 - k * 6) * s + (k % 2) * 6 * s); ctx.lineTo(ex + sg * 16 * s, ey + 10 * s); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(ex, ey, 15 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillRect(ex - 9 * s, ey + 10 * s, 18 * s, 10 * s);
    ctx.fillStyle = '#3a2004'; ctx.beginPath(); ctx.arc(ex - 6 * s, ey - 2 * s, 4 * s, 0, Math.PI * 2); ctx.arc(ex + 6 * s, ey - 2 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#d8b040'; for (const p of [L[cols], Rr[cols]]) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 5 * s, p[1] + 22 * s); ctx.lineTo(p[0] + 5 * s, p[1] + 22 * s); ctx.fill(); }   // tassels
  ctx.restore();
}
function introBanner(t, T) {
  iGrad([[0, '#12040a'], [0.5, '#4a1008'], [0.85, '#a8380c'], [1, '#d86a1a']]);
  for (let i = 0; i < 5; i++) { const x = W * (0.1 + i * 0.22), g = ctx.createLinearGradient(0, H * 0.3, 0, H); g.addColorStop(0, 'rgba(30,10,10,0)'); g.addColorStop(1, 'rgba(30,10,10,0.7)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 30, H); ctx.quadraticCurveTo(x + Math.sin(T + i) * 60, H * 0.5, x + 40 + Math.sin(T * 0.7 + i) * 80, H * 0.2); ctx.lineTo(x + 140, H * 0.2); ctx.quadraticCurveTo(x + 60, H * 0.5, x + 50, H); ctx.fill(); }   // smoke columns
  const fr = Math.floor(T * 6); if (ih(fr, 19) > 0.75) { iBolt(W * ih(fr, 20), -10, W * ih(fr, 21), H * 0.45, '#ffb08a', 2.5, fr, 0.3); iFlash('#ffd0b0', 0.08); }
  const slam = 1.46, up = iEase.out(iseg(t, 0.05, 0.9));
  const z = t < slam ? 1.45 + t * 0.08 : 1.75 + (t - slam) * 0.08, PX = W * 0.5, PY = H * 0.5;
  ctx.save(); ctx.translate(PX, H * 0.62); ctx.scale(z, z); ctx.translate(-PX, -H * 0.62 + (t >= slam ? 125 : 95));
  // THE PILE
  ctx.fillStyle = '#1e0a20'; ctx.beginPath(); ctx.moveTo(-OX - 200, H + 200); ctx.lineTo(PX - 520, H * 0.9); ctx.quadraticCurveTo(PX - 220, PY - 10, PX, PY + 20); ctx.quadraticCurveTo(PX + 220, PY - 10, PX + 540, H * 0.9); ctx.lineTo(W + OX + 200, H + 200); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const d = i / 46, ang = (ih(i, 22) - 0.5) * 2, x = PX + ang * (60 + d * 520), y = PY + 40 + d * 300 + Math.abs(ang) * 40 * d + ih(i, 23) * 20;
    iNid(x, y, 0.65 + ih(i, 24) * 0.55 + d * 0.3, (ih(i, 25) - 0.5) * 2.6, i);
  }
  // COLTEN on top
  const cx = PX - 10, cy = PY + 28, s = 1.5;
  const pz = t < slam - 0.25 ? iKeys(t, [[0, IP.ready], [0.6, pose({ lean: -0.1, bob: -4, armA: [2.9, -0.3], armB: [2.7, -0.4], legA: [0.5, 0.2], legB: [-0.4, 0.2] })]])
           : t < slam ? pose({ lean: -0.2, bob: -6, armA: [3.0, -0.2], armB: [2.9, -0.3], legA: [0.55, 0.25], legB: [-0.45, 0.2] })
           : iKeys(t - slam, [[0, pose({ lean: 0.3, bob: -16, armA: [1.0, -0.2], armB: [0.9, -0.3], legA: [0.9, 0.7], legB: [-0.6, 0.4] })], [0.5, pose({ lean: -0.05, bob: -2, armA: [2.05, -0.9], armB: [0.2, -0.3], legA: [0.45, 0.2], legB: [-0.4, 0.15] })]]);
  const hand = iHand('COLTEN', cx, cy, s, 1, pz);
  // the pole: raised high in both hands... then DRIVEN into the pile
  const planted = t >= slam, poleX = planted ? cx + 34 * s : hand.x, poleBot = planted ? cy + 30 : hand.y + 30 * s, poleTop = poleBot - 300 - (planted ? 0 : 0);
  ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(poleX, poleBot); ctx.lineTo(poleX, poleTop); ctx.stroke();
  ctx.fillStyle = '#c9a23a'; ctx.beginPath(); ctx.moveTo(poleX, poleTop - 26); ctx.lineTo(poleX - 9, poleTop); ctx.lineTo(poleX + 9, poleTop); ctx.fill();   // the spearhead
  iBanner(poleX + 66, poleTop + 14, 1.05, planted ? iEase.back(iseg(t, slam + 0.05, slam + 0.45)) : 0.12 * up, T);
  iAura(cx, cy, s, '#46e05a', T, 0.15 + (planted ? 0.35 : 0), { sparks: 6 });
  iFig('COLTEN', cx, cy, s, 1, pz);
  if (planted) { const q = iseg(t, slam, slam + 0.6); iEllRing(poleX, cy + 30, 30 + q * 500, 0.22, 10 * (1 - q), '#ffd27a', 1 - q); dustPuff(poleX, cy + 30, q * 0.18); }
  ctx.restore();
  iMotes(60, '#ffb05a', 0.7, T, 19, 40, -90, 3);                   // embers
  if (t >= slam) { const q = iseg(t, slam, slam + 0.25); iFlash('#ffffff', 0.7 * (1 - q)); iSpeedLines(W / 2, H * 0.45, 50, '#ffe0b0', 0.4 * (1 - q), 260, T, 19); }
  iVignette(0.6);
  iCaption('COLTEN', 'MASTER OF ALL WEAPONS', W * 0.06, H * 0.88, iseg(t, slam + 0.4, slam + 0.7), '#7dff7a', 56);
}
// ---- 47.17 THE FLAME KING at the volcano ----
function introVolcano(t, T) {
  // a PRO at work: uppercut, low kick, FIREBALL (a boulder explodes), FIRE BOLT (another), the rising flame wave, a flame dash
  // up, the fireball spin, the FALCON KICK down into the rock as the volcano erupts - then a flame wave that takes the last
  // boulder, and he doesn't even look at it
  const GY = H * 0.86, erupt = iseg(t, 1.47, 2.23);
  const EV = [[0.12, 'jab', 300, 0], [0.33, 'jab2', 330, 0], [0.55, 'neutralRanged', 335, 0], [0.85, 'sideRanged', 350, 0], [1.08, 'upGround', 380, 0],
              [1.25, 'upRanged', 470, 230], [1.37, 'nair', 530, 250], [1.47, 'dair', 600, 0], [1.85, 'fair', 620, 0]];
  const M = k => iMovePose('FLAMEKING', k, 'strike'), Wd = k => iMovePose('FLAMEKING', k, 'wind');
  const keys = [[0, IP.ready]]; for (const [te, k] of EV) keys.push([te - Math.min(0.12, te * 0.5), Wd(k)], [te, M(k)]);
  keys.push([2.1, M('fair')], [2.23, IP.cross]);
  const pz = iKeys(t, keys);
  let px = 290, ph = 0, prev = [0, '', 290, 0];
  for (const e of EV) { if (t < e[0]) { const u = (t - prev[0]) / (e[0] - prev[0]), ez = e[1] === 'dair' ? iEase.in(u) : iEase.out(u); px = lerp(prev[2], e[2], ez); ph = lerp(prev[3], e[3], ez); break; } prev = e; px = e[2]; ph = e[3]; }
  const rot = t > 1.3 && t < 1.45 ? iEase.io((t - 1.3) / 0.15) * Math.PI * 2 : 0;
  const BOULDERS = [[900, 0.85, 'ball'], [1060, 1.02, 'bolt'], [1180, 2.08, 'wave']];
  const shot = t < 0.55 ? [1.45, px + 40, 90] : t < 1.08 ? [0.92, 700, 120] : t < 1.47 ? [1.15, px + 30, 140 + ph * 0.6] : t < 1.85 ? [1.5, px, 90] : [0.95, 820, 140];
  const [z, camX, cy0] = shot, camY = GY - cy0;
  // the sky + the volcano (far: it barely moves)
  iGrad([[0, '#1a0608'], [0.5, '#6a1a0a'], [1, '#d8501a']]);
  ctx.save(); ctx.translate(-(camX - 700) * 0.12, 0);
  const vx = W * 0.62, vy = H * 0.3;
  iGlow(vx, vy, 160 + erupt * 300, '#ff6a1a', 0.7 + erupt * 0.3);
  ctx.fillStyle = '#2a1410'; ctx.beginPath(); ctx.moveTo(vx - 620, H * 0.86); ctx.lineTo(vx - 70, vy); ctx.lineTo(vx + 70, vy); ctx.lineTo(vx + 660, H * 0.86); ctx.fill();
  ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 6; ctx.shadowColor = '#ff8a2a'; ctx.shadowBlur = 18;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); let x = vx - 50 + i * 34, y = vy + 2; ctx.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (i - 1.5) * 18 + (ih(i, k) - 0.5) * 20; y += 30; ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.shadowBlur = 0;
  for (let i = 0; i < 8; i++) { const q = (T * 0.15 + i / 8) % 1; ctx.fillStyle = `rgba(40,24,24,${0.6 * (1 - q)})`; ctx.beginPath(); ctx.arc(vx + Math.sin(i + T * 0.5) * 40 + q * 120, vy - 30 - q * 300, 40 + q * 90, 0, Math.PI * 2); ctx.fill(); }
  if (erupt > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffb02a'; const e2 = iEase.out(erupt);
    ctx.globalAlpha = 0.8 * (1 - erupt * 0.5); ctx.beginPath(); ctx.moveTo(vx - 60, vy); ctx.quadraticCurveTo(vx - 30, vy - 260 * e2, vx - 10, vy - 420 * e2); ctx.quadraticCurveTo(vx + 40, vy - 260 * e2, vx + 60, vy); ctx.fill(); ctx.restore();
    for (let i = 0; i < 14; i++) { const an = -Math.PI / 2 + (ih(i, 47) - 0.5) * 1.8, sp = 300 + ih(i, 48) * 400, q = erupt * 0.9;
      const bx = vx + Math.cos(an) * sp * q, by = vy + Math.sin(an) * sp * q + 500 * q * q; iGlow(bx, by, 20, '#ff8a1a', 1); ctx.fillStyle = '#3a1008'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  // THE WORLD (the camera)
  ctx.save(); ctx.translate(W / 2, H * 0.62); ctx.scale(z, z); ctx.translate(-camX, -camY);
  ctx.fillStyle = '#1a0e0c'; ctx.beginPath(); ctx.moveTo(-600, GY + 700); ctx.lineTo(-600, GY); for (let x = -600; x <= 2200; x += 40) ctx.lineTo(x, GY + 6 * ih(x, 49)); ctx.lineTo(2200, GY + 700); ctx.fill();
  ctx.strokeStyle = '#ff6a1a'; ctx.lineWidth = 3; ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 12;
  for (let i = 0; i < 12; i++) { ctx.beginPath(); let x = -300 + i * 200, y = GY + 20; ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += 30 + ih(i, k) * 20; y += (ih(i + 9, k) - 0.4) * 16; ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.shadowBlur = 0;
  // the TARGETS: boulders - and what's left of them
  for (const [bx, hitT] of BOULDERS) {
    if (t < hitT) { ctx.fillStyle = '#3a2a24'; ctx.strokeStyle = '#120a08'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx - 60, GY); ctx.lineTo(bx - 50, GY - 80); ctx.lineTo(bx + 10, GY - 110); ctx.lineTo(bx + 55, GY - 70); ctx.lineTo(bx + 60, GY); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { const q = iseg(t, hitT, hitT + 0.6); iGlow(bx, GY - 60, 80 + q * 160, '#ff8a1a', 1 - q); iRing(bx, GY - 60, q * 220, 10 * (1 - q), '#ffd27a', 1 - q);
      for (let i = 0; i < 10; i++) { const an = -Math.PI * ih(i, bx), sp = 200 + ih(i + 3, bx) * 300; ctx.fillStyle = '#3a2a24'; ctx.fillRect(bx + Math.cos(an) * sp * q, GY - 60 + Math.sin(an) * sp * q + 400 * q * q, 14, 12); } }
  }
  // the SHOTS
  const fs = 2.0, launch = (te) => { const hd = iHand('FLAMEKING', 335, GY, fs, 1, M(te)); return hd; };
  { const q = iseg(t, 0.55, 0.85); if (q > 0 && q < 1) { const h0 = launch('neutralRanged'), x = lerp(h0.x, 900, q), y = lerp(h0.y, GY - 60, q);   // FIREBALL
      iStreakTrail(x, y, x - 160, y + (h0.y - GY + 60) * 0.15, '#ff6a1a', 0.9, 36); iGlow(x, y, 50, '#ff8a1a', 1); iGlow(x, y, 22, '#fff2a0', 1); } }
  { const q = iseg(t, 0.85, 1.02); if (q > 0 && q < 1) { const h0 = launch('sideRanged'), x = lerp(h0.x, 1060, q), y = lerp(h0.y, GY - 60, q);   // FIRE BOLT
      iStreakTrail(x, y, x - 320, y + 6, '#ffd27a', 1, 12); iGlow(x, y, 30, '#ffffff', 1); } }
  { const q = iseg(t, 1.08, 1.4); if (q > 0 && q < 1) { const x = 400 + q * 40; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - q;   // RISING FLAME WAVE
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x - 50, GY); ctx.quadraticCurveTo(x, GY - 380 * Math.min(1, q * 3), x + 50, GY); ctx.fill(); ctx.restore(); } }
  { const q = iseg(t, 1.85, 2.08); if (q > 0 && q < 1) { const x = lerp(680, 1180, q); ctx.save(); ctx.globalCompositeOperation = 'lighter';   // FLAME WAVE (along the ground)
      for (const [c, w, hh] of [['#ff3a0a', 80, 200], ['#ffb01a', 55, 150], ['#fff2a0', 30, 100]]) { ctx.fillStyle = c; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(x - w * 2, GY); ctx.quadraticCurveTo(x - w, GY - hh, x + w * 0.4, GY - hh * 0.9); ctx.quadraticCurveTo(x + w, GY - hh * 0.4, x + w, GY); ctx.fill(); }
      ctx.restore(); } }
  // the hits he lands himself
  for (const [te, k, ex, eh] of EV) { const q = (t - te) / 0.3; if (q < 0 || q > 1) continue; const cx = ex, cy = GY - eh - 60 * fs;
    if (k === 'jab' || k === 'upGround') iSlash(cx + 30, cy, 120 + q * 30, -2.4, 0.1, '#ff7a1a', 1 - q, 1);
    else if (k === 'jab2') iSlash(cx + 30, GY - 30, 90 + q * 20, -0.6, 1.2, '#ffb01a', 1 - q, 1);
    else if (k === 'nair') { iRing(cx, cy + 20, 100 + q * 40, 18 * (1 - q), '#ff8a1a', 1 - q); iRing(cx, cy + 20, 80 + q * 40, 8 * (1 - q), '#fff2a0', 1 - q); }
    else if (k === 'upRanged') iStreakTrail(cx, cy + 40, cx - 160 * (1 - q), cy + 40 + 230 * (1 - q), '#ff8a1a', 1 - q, 40);
    else if (k === 'dair') { iEllRing(ex, GY, 40 + q * 480, 0.2, 12 * (1 - q), '#ffd27a', 1 - q); iGlow(ex, GY, 220 * (1 - q * 0.5), '#ff6a1a', 1 - q); dustPuff(ex, GY, q * 0.18);
      ctx.save(); ctx.strokeStyle = `rgba(255,120,30,${1 - q})`; ctx.lineWidth = 5; for (let i = 0; i < 8; i++) { const an = Math.PI + (i + 0.5) / 8 * Math.PI; ctx.beginPath(); ctx.moveTo(ex, GY); ctx.lineTo(ex + Math.cos(an) * 200 * Math.min(1, q * 4), GY + 16); ctx.stroke(); } ctx.restore(); }
  }
  const x = px, y = GY - ph;
  iAura(x, y, fs, '#ff8a1a', T, 0.45 + erupt * 0.4, { tall: 1.2 + erupt * 0.4, sparks: 16, inner: '#fff2a0' });
  iFig('FLAMEKING', x, y, fs, 1, pz, { tf: t > 1.47, rot });
  ctx.restore();
  for (const [te] of EV) { const q = (t - te) / 0.16; if (q >= 0 && q < 1) iFlash('#ffd27a', 0.15 * (1 - q)); }
  iMotes(70, '#ffb05a', 0.8, T, 47, 60, -140, 3);
  iFlash('#ffd27a', 0.6 * (1 - iseg(t, 1.47, 1.7)) * (t >= 1.47 ? 1 : 0));
  iCaption('FLAME KING', ((CHAR_INFO.FLAMEKING || {}).title || 'THE BURNING HERO'), W * 0.94, H * 0.16, iseg(t, 0.2, 0.5) * (1 - iseg(t, 1.9, 2.23)), '#ffb01a', 56, 'right');
}
// ---- 26.5 THE HEIST: Hailie tears open a portal and STEALS them all, out of their own worlds ----
function introPortal(t, T) {
  iGrad([[0, '#06020c'], [0.5, '#1a0820'], [1, '#2a0a14']]);
  for (let i = 0; i < 120; i++) { const x = ih(i, 26) * W, y = ih(i, 27) * H; ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * ih(i, 28)})`; ctx.fillRect(x, y, 2, 2); }
  const PX = W * 0.58, PY = H * 0.46, open = iEase.back(iseg(t, 0, 0.3)), shut = iEase.in(iseg(t, 1.45, 1.75)), col = '#d4202a';
  const rw = 150 * open * (1 - shut), rh = 260 * open * (1 - shut * 0.3);
  // the pull: everything streams in toward it
  iSpeedLines(PX, PY, 60, '#ff8a9a', 0.25 * open * (1 - shut), 120, T, 26);
  // the RIFTS - tears in space at the edges, each one a glimpse of somebody's own world
  const cast = ['LANCE', 'COLBY', 'COLTEN', 'SEVON', 'HUNTER', 'AIDEN', 'OLDMAN', 'FLAMEKING', 'COLBALIAS'];
  const home = { LANCE: ['#3d8ff0', '#e2b77c'], COLBY: ['#5aa84a', '#a8dcff'], COLTEN: ['#4a1008', '#d86a1a'], SEVON: ['#1a0804', '#ff8a1a'], HUNTER: ['#0a2a10', '#4dff6a'],
                 AIDEN: ['#1a6ab0', '#e8e2cf'], OLDMAN: ['#2aa6d8', '#ff8fb0'], FLAMEKING: ['#6a1a0a', '#ffb01a'], COLBALIAS: ['#120003', '#b0001a'] };
  cast.forEach((c, i) => {
    const an = -2.75 + i * (4.3 / (cast.length - 1)), ex = PX + Math.cos(an) * 640, ey = PY + Math.sin(an) * 330;
    const sx = clamp(ex, 90, W - 90), sy = clamp(ey, 90, H - 90), t0 = 0.15 + i * 0.1, k = iseg(t, t0 + 0.1, t0 + 0.75);
    const rift = iseg(t, t0 - 0.2, t0) * (1 - iseg(t, t0 + 0.4, t0 + 0.7));
    if (rift > 0) {                                                // the tear, and their world behind it
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(an + Math.PI / 2); ctx.scale(rift, rift);
      const g = ctx.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, home[c][0]); g.addColorStop(1, home[c][1]);
      ctx.fillStyle = g; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.shadowColor = IKI[c]; ctx.shadowBlur = 20;
      const hw = q => 52 * Math.sin(q / 12 * Math.PI) * (q % 2 ? 0.7 : 1);   // (a jagged-edged tear)
      ctx.beginPath(); for (let q = 0; q <= 12; q++) ctx.lineTo(-hw(q), -80 + q * 13.3); for (let q = 12; q >= 0; q--) ctx.lineTo(hw(q + 1), -80 + q * 13.3);
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (k <= 0 || k >= 1) return;
    // yanked out - spiralling in, spinning, shrinking, stretched toward it
    const e = iEase.io(k), dang = Math.atan2(sy - PY, sx - PX), d0 = Math.hypot(sx - PX, sy - PY), ang = dang + e * 2.2, d = d0 * (1 - e);
    const x = PX + Math.cos(ang) * d, y = PY + Math.sin(ang) * d, sc = 1.9 * (1 - e * 0.85);
    const [qx, qy] = [PX + Math.cos(dang + Math.max(0, e - 0.15) * 2.2) * d0 * (1 - Math.max(0, e - 0.15)), PY + Math.sin(dang + Math.max(0, e - 0.15) * 2.2) * d0 * (1 - Math.max(0, e - 0.15))];
    iStreakTrail(x, y, qx, qy, IKI[c], 0.8, 18 * sc + 6);
    iFig(c, x, y + 50 * sc, sc, Math.cos(ang) > 0 ? -1 : 1, IP.hurt, { rot: k * 7 * (i % 2 ? 1 : -1) });
  });
  // THE PORTAL (hers - red rim, a dark swirl inside)
  if (rw > 1) {
    iGlow(PX, PY, rh * 1.4, col, 0.6);
    ctx.save(); ctx.fillStyle = '#0a0014'; ctx.beginPath(); ctx.ellipse(PX, PY, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
    ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    for (let k = 0; k < 7; k++) { const a0 = -T * (4 + k * 0.6) + k * 0.9, rr = 1 - k * 0.13; ctx.beginPath(); ctx.ellipse(PX, PY, rw * rr, rh * rr, 0, a0, a0 + 1.6); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.shadowColor = col; ctx.shadowBlur = 40; ctx.beginPath(); ctx.ellipse(PX, PY, rw, rh, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#ffd0d4'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  // HAILIE, hand out, holding it open - she's the one doing this
  const hz = 2.4, hp = iKeys(t, [[0, IP.ready], [0.2, IP.palm]]);
  iAura(W * 0.14, H * 0.98, hz, col, T, 0.5, { sparks: 10 });
  iFig('HAILIE', W * 0.14, H * 0.98, hz, 1, hp, { glow: col });
  const hd = iHead('HAILIE', W * 0.14, H * 0.98, hz, 1, hp); iEyes(hd, 1, '#ff4d6d', iseg(t, 0.3, 0.5), 1);
  const hh = iHand('HAILIE', W * 0.14, H * 0.98, hz, 1, hp); iGlow(hh.x, hh.y, 50, col, open);
  iFlash('#ffffff', iseg(t, 1.6, 1.9));
}
// ---- 28.4 SEVON'S ODM GEAR ----
const ODM_A1 = [900, 170], ODM_A2 = [1700, 140], ODM_R1 = 380;
function odmPos(t) {                                               // where he is: swing, let go + flip, hook again, swing
  const sw = (A, r, a0, a1, u) => { const th = lerp(a0, a1, u); return [A[0] + Math.cos(th) * r, A[1] + Math.sin(th) * r]; };
  if (t < 0.9) return sw(ODM_A1, ODM_R1, 2.3, 0.7, iEase.io(t / 0.9));
  const e1 = sw(ODM_A1, ODM_R1, 2.3, 0.7, 1), p2 = [1400, 330];
  if (t < 1.3) { const u = (t - 0.9) / 0.4; return [lerp(e1[0], p2[0], u), lerp(e1[1], p2[1], u) - Math.sin(u * Math.PI) * 110]; }
  const r2 = Math.hypot(p2[0] - ODM_A2[0], p2[1] - ODM_A2[1]), a0 = Math.atan2(p2[1] - ODM_A2[1], p2[0] - ODM_A2[0]);
  return sw(ODM_A2, r2, a0, 0.75, iEase.out(Math.min(1, (t - 1.3) / 0.8)));
}
function introOdm(t, T) {
  iGrad([[0, '#0f4fc8'], [0.55, '#4f9af0'], [1, '#cfe6ff']]);
  const [sx, sy] = odmPos(t), camX = sx - W * 0.45 + 60, camY = Math.min(0, sy - H * 0.55) * 0.5;
  ctx.save(); ctx.translate(-camX * 0.15, 0);                      // far peaks (slow)
  ctx.fillStyle = '#8aa6cc'; for (let i = -2; i < 9; i++) { const x = i * 300 + 120, h = 200 + ih(i, 60) * 120; ctx.beginPath(); ctx.moveTo(x - 170, H * 0.72); ctx.lineTo(x - 20, H * 0.72 - h); ctx.lineTo(x + 30, H * 0.72 - h + 30); ctx.lineTo(x + 170, H * 0.72); ctx.fill(); }
  ctx.restore();
  ctx.save(); ctx.translate(-camX, -camY);
  const peak = (x, top, w, seed) => {                              // a jagged rock spire, snow on top
    ctx.fillStyle = '#4b5468'; ctx.beginPath(); ctx.moveTo(x - w, H + 300);
    for (let k = 0; k <= 6; k++) { const u = k / 6; ctx.lineTo(x - w + w * u * 0.95 + (ih(seed, k) - 0.5) * 30, lerp(H + 300, top, u)); }
    for (let k = 6; k >= 0; k--) { const u = k / 6; ctx.lineTo(x + w - w * u * 0.95 + (ih(seed + 5, k) - 0.5) * 30, lerp(H + 300, top, u)); }
    ctx.fill();
    ctx.fillStyle = '#353c4c'; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + w * 0.15, top + 40); ctx.lineTo(x + w * 0.9, H + 300); ctx.lineTo(x + w * 0.2, H + 300); ctx.fill();
    ctx.fillStyle = '#f2f6fb'; ctx.beginPath(); ctx.moveTo(x - 30, top + 46); ctx.lineTo(x - 4, top - 2); ctx.lineTo(x + 6, top - 2); ctx.lineTo(x + 34, top + 50); ctx.lineTo(x + 12, top + 36); ctx.lineTo(x - 6, top + 52); ctx.fill();
  };
  peak(300, 260, 150, 61); peak(ODM_A1[0], ODM_A1[1], 170, 62); peak(1250, 300, 140, 63); peak(ODM_A2[0], ODM_A2[1], 180, 64); peak(2150, 230, 160, 65);
  // the GAS trail - white puffs where he's been
  for (let k = 1; k < 16; k++) { const q = t - k * 0.045; if (q < 0) break; const [qx, qy] = odmPos(q);
    ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - k / 16)})`; ctx.beginPath(); ctx.arc(qx - 10, qy - 40, 10 + k * 2.2, 0, Math.PI * 2); ctx.fill(); }
  const s = 1.25, hip = [sx, sy - 50 * s];
  // the CABLES
  ctx.save(); ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 2.5;
  const cable = (A, k = 1) => { ctx.beginPath(); ctx.moveTo(hip[0], hip[1]); ctx.lineTo(lerp(hip[0], A[0], k), lerp(hip[1], A[1], k)); ctx.stroke(); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(lerp(hip[0], A[0], k) - 4, lerp(hip[1], A[1], k) - 4, 8, 8); };
  if (t < 0.9) { cable([ODM_A1[0] - 6, ODM_A1[1] + 20]); cable([ODM_A1[0] + 10, ODM_A1[1] + 30]); }
  if (t >= 1.12) { const k = iEase.out(iseg(t, 1.12, 1.3)); cable([ODM_A2[0] - 6, ODM_A2[1] + 20], k); cable([ODM_A2[0] + 12, ODM_A2[1] + 34], k); }
  ctx.restore();
  // SEVON - blades out, flame trailing off them, flipping between the swings
  const flip = t > 0.9 && t < 1.3 ? iEase.io((t - 0.9) / 0.4) * Math.PI * 2 : 0;
  const pz = t > 0.9 && t < 1.3 ? pose({ lean: 0.2, bob: -14, legA: [1.5, 1.8], legB: [1.2, 1.9], armA: [2.4, -0.4], armB: [1.8, -0.6] })
                                : pose({ lean: 0.55, bob: -8, legA: [0.9, 1.1], legB: [0.3, 1.3], armA: [1.3, -0.25], armB: [2.1, -0.15] });
  const [px, py] = odmPos(Math.max(0, t - 0.03));
  iStreakTrail(sx, sy - 60, sx - (sx - px) * 18, sy - 60 - (sy - py) * 18, '#ff8a1a', 0.7, 22);
  iGlow(sx + 30, sy - 70, 60, '#ff8a1a', 0.6);
  iFig('SEVON', sx, sy, s, 1, pz, { rot: flip, sheathed: false });   // (blades out)
  ctx.restore();
  iStreaks(0.25, 22, '#ffffff', 0.4, T, 28, 300, 3);
  iCloudBank(H * 0.84, 1.0, t, 90, 29, ['#ffffff', '#eaf3ff', '#c8dcf7'], 14);
  iCaption('SEVON', ((CHAR_INFO.SEVON || {}).title || 'THE FLAME HASHIRA'), W * 0.94, H * 0.16, iseg(t, 0.3, 0.6) * (1 - iseg(t, 1.8, 2.1)), '#ff8a1a', 56, 'right');
  iFlash('#ffffff', 0.7 * (1 - iseg(t, 0, 0.15)));
}
// ---- 28.4 THE SKY + THE SHIP ----
function introSkyShip(t, T) {
  iGrad([[0, '#0f4fc8'], [0.5, '#3d8ff0'], [1, '#bfe2ff']]);
  ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(W * (0.15 + i * 0.25) + t * 10, H * (0.2 + (i % 2) * 0.1), 120, 26, 0, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
  const rise = iEase.out(iseg(t, 1.2, 4.2));                       // the ship rises out of the cloud sea
  const sx = W * 0.55 - t * 25, sy = H * 1.15 - rise * H * 0.55;
  introShip(sx, sy, 1.25, T, t);
  iCloudBank(H * 0.78, 1.0, t, 40, 28, ['#ffffff', '#eaf3ff', '#c8dcf7'], 14);
  iCaption('CAPTAIN HEEL', 'STONE COLD SWASHBUCKLER', W * 0.06, H * 0.2, iseg(t, 2.8, 3.3) * (1 - iseg(t, 5.4, 5.9)), '#ffb25a', 54);
}
function introShip(x, y, s, T, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(T * 1.2) * 0.03);
  ctx.fillStyle = '#e8e2cf'; ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 5;     // sails
  ctx.fillRect(-8, -330, 12, 300); ctx.fillRect(-150, -250, 10, 220); ctx.fillStyle = '#5a3a22'; ctx.fillRect(-8, -330, 12, 300); ctx.fillRect(-150, -250, 10, 220);
  for (const [mx, top, wd] of [[-2, -320, 200], [-145, -240, 150]]) {
    ctx.fillStyle = '#f1ead6'; ctx.beginPath(); ctx.moveTo(mx - wd / 2, top + 20); ctx.quadraticCurveTo(mx + Math.sin(T * 2) * 10, top + 70, mx + wd / 2, top + 20); ctx.lineTo(mx + wd / 2 + 10, top + 180); ctx.quadraticCurveTo(mx + 30, top + 220, mx - wd / 2 - 10, top + 180); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#1a1414'; ctx.beginPath(); ctx.arc(-2, -200, 30, 0, Math.PI * 2); ctx.fill();   // the skull on the sail
  ctx.fillStyle = '#f1ead6'; ctx.beginPath(); ctx.arc(-12, -205, 7, 0, Math.PI * 2); ctx.arc(8, -205, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-14, -185, 24, 6);
  ctx.fillStyle = '#c4161c'; ctx.beginPath(); ctx.moveTo(4, -330); ctx.lineTo(70 + Math.sin(T * 6) * 8, -318); ctx.lineTo(4, -305); ctx.fill();   // the flag
  ctx.fillStyle = '#6a3e22'; ctx.beginPath(); ctx.moveTo(-330, -40); ctx.lineTo(300, -40); ctx.lineTo(360, -90); ctx.lineTo(380, -95); ctx.lineTo(320, 40); ctx.lineTo(-280, 40); ctx.closePath(); ctx.fill(); ctx.stroke();   // the hull
  ctx.strokeStyle = '#3e2414'; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-320 + k * 15, -15 + k * 20); ctx.lineTo(320 - k * 10, -15 + k * 20); ctx.stroke(); }
  ctx.fillStyle = '#ffd23f'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-220 + k * 85, 0, 9, 0, Math.PI * 2); ctx.fill(); }   // the gun ports, glowing
  ctx.restore();
  iFig('AIDEN', x + 140 * s, y - 40 * s, 0.95 * s, -1, iKeys(T % 2, [[0, IP.wave], [1, { ...IP.wave, armA: [2.4, -0.2] }], [2, IP.wave]]));
  // the ship's wake through the clouds
  for (let i = 0; i < 6; i++) iGlow(x - 300 * s - i * 60, y + 10, 50, '#ffffff', 0.3, false);
}
function introDeck(t, T) {
  iGrad([[0, '#2f78e0'], [1, '#bfe2ff']]);
  iStreaks(Math.PI, 20, '#ffffff', 0.4, T, 34, 300, 4);
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-OX, H * 0.72, SW, H); ctx.strokeStyle = '#4a2a16'; ctx.lineWidth = 4;
  for (let k = 0; k < 10; k++) { ctx.beginPath(); ctx.moveTo(-OX, H * 0.72 + k * 26); ctx.lineTo(W + OX, H * 0.72 + k * 26); ctx.stroke(); }
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(W * 0.12, -OY, 22, H * 0.75 + OY);
  ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 3; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(W * 0.12 + 10, k * 50); ctx.lineTo(W * 0.3, H * 0.72); ctx.stroke(); }
  // the WHEEL + Captain Heel
  const wx = W * 0.62, wy = H * 0.62;
  ctx.save(); ctx.translate(wx, wy); ctx.rotate(Math.sin(t * 2) * 0.5); ctx.strokeStyle = '#4a2a16'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 8; k++) { const an = k / 8 * 6.283; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * 100, Math.sin(an) * 100); ctx.stroke(); } ctx.restore();
  iFig('AIDEN', wx + 120, H * 0.95, 2.7, -1, pose({ lean: 0.1, bob: -4, armA: [1.6, -0.8], armB: [1.4, -1.0], legA: [0.5, 0.3], legB: [-0.4, 0.2] }));
  iAura(wx + 120, H * 0.95, 2.7, '#ff6a1a', T, 0.25 * iseg(t, 0.8, 1.2), { sparks: 8 });
}
// ---- 36.4 THE GOLDEN CLOUD ----
function introNimbusRide(t, T) {
  iGrad([[0, '#1d63dc'], [1, '#a8d6ff']]);
  iStreaks(Math.PI * 0.95, 24, '#ffffff', 0.5, T, 36, 340, 3);
  iCloudBank(H * 0.86, 0.9, t, 160, 37, undefined, 12);
  const loop = 0;
  let x = W * 0.5 + Math.sin(t * 1.3) * 40, y = H * 0.52 + Math.sin(t * 3.1) * 8, rot = 0, s = 1.9 + t * 0.12;
  if (loop > 0) { const an = loop * Math.PI * 2; x = W * 0.5 + Math.sin(an) * 330; y = H * 0.45 - (1 - Math.cos(an)) * 120 + Math.sin(an * 0.5) * 60; s = 1.6; rot = -an * 0.3; }
  if (loop > 0) { ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineCap = 'round'; for (let k = 0; k < 30; k++) { const q = Math.max(0, loop - k * 0.012), an = q * Math.PI * 2;
    const qx = W * 0.5 + Math.sin(an) * 330, qy = H * 0.45 - (1 - Math.cos(an)) * 120 + Math.sin(an * 0.5) * 60; ctx.globalAlpha = 0.7 * (1 - k / 30); ctx.lineWidth = 50 * (1 - k / 30); ctx.beginPath(); ctx.moveTo(qx, qy + 40); ctx.lineTo(qx + 1, qy + 40); ctx.stroke(); } ctx.restore(); }
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.translate(-x, -y);
  introNimbus(x, y + 40 * s / 1.9, s * 0.9, T);
  iFig('LANCE', x, y + 30 * s / 1.9, s * 0.7, 1, pose({ lean: 0.15, bob: -6, legA: [0.6, 0.5], legB: [-0.4, 0.4], armA: [2.8, -0.3], armB: [1.2, -1.4] }));
  ctx.restore();
  iCaption('LANCE', ((CHAR_INFO.LANCE || {}).title || ''), W * 0.94, H * 0.82, iseg(t, 0.1, 0.4) * (1 - iseg(t, 1.5, 1.8)), '#7fd8ff', 50, 'right');
}
// ---- 36.4 THE LOOKOUT: Hailie, alone, high above the storm (the Piccolo shot) ----
function iShoulder(ch, x, y, s, face, pz) {
  const L = lookFor(ch, 0), S = s * (L.scale || 1), hipY = -(LEG_UP + LEG_LOW - 1) - (pz.bob || 0) * LEG_SCALE;
  return { x: x + Math.sin(pz.lean || 0) * TORSO * face * S, y: y + (hipY - Math.cos(pz.lean || 0) * TORSO) * S, S };
}
// a long cape off the shoulders, streaming out with the wind (wind = +1 blows it right)
function iCape(sh, len, wind, T, col = '#f2f0ea', shade = '#b9bccb') {
  const S = sh.S, wv = k => Math.sin(T * 9 - k * 2.2) * 7 * S * k, top = [sh.x - 7 * S * wind, sh.y + 1 * S], top2 = [sh.x + 7 * S * wind, sh.y - 1 * S];
  const pts = [top, top2];
  for (let k = 1; k <= 6; k++) { const q = k / 6; pts.push([sh.x + wind * (8 + q * 62) * S + wv(q) * 0.4, sh.y + q * len * 0.55 * S + wv(q) - q * q * 10 * S]); }
  for (let k = 6; k >= 0; k--) { const q = k / 6; pts.push([sh.x + wind * (-6 + q * 44) * S + wv(q + 0.3) * 0.6, sh.y + (len * (0.35 + 0.65 * q) * (1 - q * 0.35)) * S + wv(q + 0.5) * 0.8 + (q === 0 ? 0 : 0)]); }
  ctx.save(); ctx.lineJoin = 'round';
  ctx.fillStyle = col; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2.2 * S;
  ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip(); ctx.strokeStyle = shade; ctx.lineWidth = 4 * S; ctx.lineCap = 'round';           // the folds
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sh.x + wind * (2 + k * 4) * S, sh.y + 6 * S); ctx.quadraticCurveTo(sh.x + wind * (16 + k * 12) * S + wv(0.5) * 0.5, sh.y + (20 + k * 6) * S, sh.x + wind * (24 + k * 12) * S + wv(0.9), sh.y + (len * 0.55 + k * 4) * S); ctx.stroke(); }
  ctx.restore(); ctx.stroke(); ctx.restore();
}
function introLookout(t, u, T) {
  iGrad([[0, '#d6e2ea'], [0.3, '#a9c6da'], [0.42, '#7aa8c8'], [1, '#2e3a52']]);
  const push = iEase.io(u), z = 1.45 + push * 0.18, ox = W * 0.56, oy = H * 0.56;
  ctx.save(); ctx.translate(ox, oy); ctx.scale(z, z); ctx.translate(-ox, -oy - push * 20);
  // far off: the sea, the white-rimmed cliffs, a hazy coast
  ctx.fillStyle = '#8fb4cc'; ctx.fillRect(-OX - 200, H * 0.2, SW + 400, H * 0.25);
  ctx.fillStyle = '#b9cfdc'; ctx.beginPath(); ctx.moveTo(-OX - 200, H * 0.22); for (let x = -OX - 200; x <= W + 200; x += 40) ctx.lineTo(x, H * 0.2 - 18 * Math.abs(Math.sin(x * 0.006)) - 6 * ih(x, 36)); ctx.lineTo(W + 200, H * 0.24); ctx.fill();
  ctx.fillStyle = '#5d7088'; ctx.beginPath(); ctx.moveTo(-OX - 200, H * 0.42); for (let x = -OX - 200; x <= W + 200; x += 30) ctx.lineTo(x, H * 0.33 - 40 * Math.max(0, Math.sin(x * 0.004 + 1)) + 10 * ih(x, 37)); ctx.lineTo(W + 200, H * 0.42); ctx.fill();
  ctx.strokeStyle = '#eef3f6'; ctx.lineWidth = 6; ctx.beginPath(); for (let x = -OX - 200; x <= W + 200; x += 30) ctx[x === -OX - 200 ? 'moveTo' : 'lineTo'](x, H * 0.33 - 40 * Math.max(0, Math.sin(x * 0.004 + 1)) + 10 * ih(x, 37)); ctx.stroke();
  // the STORM below - dark banks rolling past, lightning down inside them
  for (let i = 0; i < 9; i++) { const y = H * (0.42 + i * 0.075), x = ((W * ih(i, 38) - t * (40 + i * 12)) % (W + 900) + W + 900) % (W + 900) - 450;
    ctx.fillStyle = `rgba(${40 + i * 4},${50 + i * 4},${72 + i * 3},0.75)`; ctx.beginPath(); ctx.ellipse(x, y, 520, 46 + i * 5, 0, 0, Math.PI * 2); ctx.ellipse(x + 600, y + 20, 420, 40 + i * 4, 0, 0, Math.PI * 2); ctx.fill(); }
  const fr = Math.floor(T * 6); if (ih(fr, 36) > 0.7) { const lx = W * (0.3 + ih(fr, 37) * 0.6); iGlow(lx, H * 0.8, 200, '#9ec8ff', 0.5, false); iBolt(lx, H * 0.62, lx + 60, H * 0.95, '#cfe4ff', 2, fr, 0.3); }
  // the far spire, rising out of the cloud
  ctx.fillStyle = '#232a3a'; ctx.beginPath(); ctx.moveTo(W * 0.7, H + 60); ctx.lineTo(W * 0.725, H * 0.78); ctx.lineTo(W * 0.75, H + 60); ctx.fill();
  ctx.strokeStyle = '#232a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.725, H * 0.78); ctx.lineTo(W * 0.725, H * 0.58); ctx.stroke();
  // the TOWER and its beam
  const tx = W * 0.2, by = H * 0.64, bx1 = W * 0.6;
  ctx.fillStyle = '#1a202c'; ctx.beginPath(); ctx.moveTo(tx - 70, H + 80); ctx.lineTo(tx - 46, H * 0.1); ctx.lineTo(tx - 20, -OY - 60); ctx.lineTo(tx + 6, H * 0.1); ctx.lineTo(tx + 40, H + 80); ctx.fill();
  ctx.strokeStyle = '#1a202c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tx - 20, -OY - 60); ctx.lineTo(tx + 20, -OY - 200); ctx.stroke();
  ctx.fillStyle = '#323a4c'; ctx.fillRect(tx - 44, H * 0.2, 8, H * 0.6);
  ctx.fillStyle = '#141924'; ctx.fillRect(tx, by, bx1 - tx, 14); ctx.fillStyle = '#9aaac4'; ctx.fillRect(tx, by, bx1 - tx, 3); ctx.fillStyle = '#141924'; ctx.fillRect(bx1 - 6, by - 4, 8, 18);
  ctx.beginPath(); ctx.moveTo(tx + 20, by + 12); ctx.lineTo(tx + 120, by + 12); ctx.lineTo(tx + 20, by + 80); ctx.fill();   // the bracket
  // HAILIE at the very end of it - arms crossed, not moving, the wind doing all the work
  const hx = bx1 - 34, hy = by, sc = 1.7, face = -1, pz = { ...IP.cross, lean: -0.03, legA: [0.12, 0.02], legB: [-0.12, 0.02] };
  iAura(hx, hy, sc, IKI.HAILIE, T, 0.18 + 0.12 * Math.sin(T * 3), { sparks: 6, wide: 0.9 });
  iCape(iShoulder('HAILIE', hx, hy, sc, face, pz), 86, 1, T);
  iFig('HAILIE', hx, hy, sc, face, pz, { still: true });
  iEyes(iHead('HAILIE', hx, hy, sc, face, pz), face, '#ff4d6d', iseg(t, 1.2, 1.4) * 0.8, 0.8);
  ctx.restore();
  iMotes(50, '#e8f0f6', 0.55, T, 36, 420, 30, 3);                // the wind
  iStreaks(0.05, 14, '#ffffff', 0.25, T, 37, 260, 2);
  iCaption('HAILIE', ((CHAR_INFO.HAILIE || {}).title || 'THE VOICES'), W * 0.94, H * 0.16, iseg(t, 0.5, 0.9) * (1 - iseg(t, 1.9, 2.2)), '#ff4d6d', 56, 'right');
  iFlash('#ffffff', 0.6 * (1 - iseg(t, 0, 0.15)));
}
// ---- 40.9 COLBY'S KATA ----
function introKata(t, T) {
  // a run of DIFFERENT moves, one on each beat, moving across the hill - kicks, the axe kick, into the air with the
  // scythe, the slam, the wheel, the cleave - with the camera cutting in close, out wide, and chasing him
  const GY = H * 0.86;
  const EV = [   // [time, move, world x, height, face]
    [0.33, 'jab', 520, 0, 1], [0.55, 'jab2', 548, 0, 1], [0.75, 'jab3', 572, 0, 1], [1.07, 'downGround', 610, 0, 1],
    [1.45, 'uair', 650, 260, 1], [1.82, 'nair', 690, 340, 1], [2.2, 'fairR', 730, 280, 1], [2.57, 'dairR', 760, 0, 1],
    [2.94, 'dashAttack', 990, 0, 1], [3.29, 'scythe3', 1010, 0, -1]];
  const M = k => iMovePose('COLBY', k, 'strike'), Wd = k => iMovePose('COLBY', k, 'wind');
  const keys = [[0, iIdle('COLBY')], [0.12, IP.ready]];
  for (const [te, k] of EV) keys.push([te - 0.13, Wd(k)], [te, M(k)]);
  keys.push([3.5, M('scythe3')]);
  const pz = iKeys(t, keys);
  // where he is
  let px = 500, ph = 0, face = 1, prev = [0, '', 500, 0, 1];
  for (const e of EV) {
    if (t < e[0]) { const u = (t - prev[0]) / (e[0] - prev[0]), ez = e[1] === 'dairR' ? iEase.in(u) : e[1] === 'dashAttack' ? iEase.io(u) : iEase.out(u);
      px = lerp(prev[2], e[2], ez); ph = lerp(prev[3], e[3], ez) + (e[3] > 0 && prev[3] > 0 ? Math.sin(u * Math.PI) * 40 : 0); face = prev[4]; break; }
    prev = e; px = e[2]; ph = e[3]; face = e[4];
  }
  let rot = 0;                                                     // (the cyclone and the somersault: he spins)
  if (t > 1.45 && t < 1.82) rot = iEase.io((t - 1.45) / 0.37) * Math.PI * 2;
  if (t > 2.2 && t < 2.57) rot = iEase.io((t - 2.2) / 0.37) * Math.PI * 2;
  // the camera: shots cut on the beats
  const shot = t < 1.07 ? [1.55, 95] : t < 1.45 ? [2.3, 70] : t < 2.57 ? [1.15, 190] : t < 2.94 ? [1.7, 80] : [1.25 + iseg(t, 3.29, 3.5) * 0.3, 100];
  const z = shot[0], camX = px + (t >= 2.57 && t < 2.94 ? 0 : 40), camY = GY - shot[1] - ph * 0.6;
  // the sky + hills (parallax)
  iGrad([[0, '#3d93f0'], [0.6, '#a8dcff'], [1, '#d8f2ff']]);
  const par = (k, f) => { ctx.save(); ctx.translate(W / 2 - camX * k, 0); f(); ctx.restore(); };
  par(0.15, () => { ctx.fillStyle = '#7cc068'; ctx.beginPath(); ctx.moveTo(-1400, H + OY); for (let x = -1400; x <= 2600; x += 40) ctx.lineTo(x, H * 0.55 - 70 * Math.sin(x * 0.003 + 0.5)); ctx.lineTo(2600, H + OY); ctx.fill(); });
  par(0.35, () => { ctx.fillStyle = '#2f6e2a'; for (let i = -4; i < 14; i++) { const x = i * 260 + 60; ctx.fillRect(x - 6, H * 0.6, 12, 70); ctx.beginPath(); ctx.arc(x, H * 0.6, 44, 0, Math.PI * 2); ctx.fill(); } });
  ctx.save(); ctx.translate(W / 2, H * 0.62); ctx.scale(z, z); ctx.translate(-camX, -camY);
  ctx.fillStyle = '#4a9a3c'; ctx.beginPath(); ctx.moveTo(-600, GY + 600); for (let x = -600; x <= 2200; x += 30) ctx.lineTo(x, GY - 6 * Math.sin(x * 0.02) * ih(Math.floor(x / 30), 4)); ctx.lineTo(2200, GY + 600); ctx.fill();
  ctx.fillStyle = '#3a8030'; for (let i = 0; i < 90; i++) { const x = -400 + i * 28; ctx.beginPath(); ctx.moveTo(x, GY + 2); ctx.lineTo(x + 4 + Math.sin(T * 4 + i) * 3, GY - 12 - ih(i, 41) * 8); ctx.lineTo(x + 8, GY + 2); ctx.fill(); }   // the grass blades
  const x = px, y = GY - ph, s = 2.0;
  // what each move leaves in the air (drawn just after it lands, fading)
  for (const [te, k, ex, eh, ef] of EV) {
    const q = (t - te) / 0.3; if (q < 0 || q > 1) continue;
    const cx = ex, cy = GY - eh - 55 * s, fade = 1 - q;
    if (k === 'jab') { const hd = iHand('COLBY', ex, GY - eh, s, ef, M(k)); iGlow(hd.x, hd.y, 60, '#8fd0ff', fade);
      for (let i = 0; i < 5; i++) iBolt(hd.x, hd.y, hd.x + Math.cos(i * 1.3 + te) * 70, hd.y + Math.sin(i * 1.3 + te) * 50, '#bfe6ff', 2, i + Math.floor(T * 20), 0.4); }
    else if (k === 'jab2' || k === 'jab3') iSlash(cx + ef * 10, cy - 10, 95 + q * 30, k === 'jab2' ? -2.2 : -2.9, k === 'jab2' ? 0.2 : 0.9, '#ff3b3b', fade, ef);
    else if (k === 'downGround' || k === 'dairR') {                  // IMPACT: the ground cracks, dust, a shockwave
      iEllRing(ex, GY, 40 + q * (k === 'dairR' ? 420 : 260), 0.18, 10 * fade, '#ffffff', fade);
      ctx.save(); ctx.strokeStyle = `rgba(40,30,20,${fade})`; ctx.lineWidth = 4; for (let i = 0; i < 7; i++) { const an = Math.PI + (i + 0.5) / 7 * Math.PI; ctx.beginPath(); ctx.moveTo(ex, GY); ctx.lineTo(ex + Math.cos(an) * 160 * Math.min(1, q * 4), GY + 12 + Math.abs(Math.sin(an)) * 10); ctx.stroke(); } ctx.restore();
      dustPuff(ex, GY, q * 0.18);
      if (k === 'dairR') for (let i = 0; i < 8; i++) { ctx.fillStyle = `rgba(90,70,50,${fade})`; ctx.fillRect(ex + (i - 3.5) * 40 * (1 + q * 3), GY - Math.sin(q * Math.PI) * (60 + ih(i, 42) * 120), 10, 10); }
    }
    else if (k === 'nair') { iRing(cx, cy, 120 + q * 40, 16 * fade, '#ffffff', fade); iRing(cx, cy, 104 + q * 40, 8 * fade, '#ff3b3b', fade); }
    else if (k === 'dashAttack') iStreakTrail(ex, GY - 60, ex - 420 * fade, GY - 60, '#ff3b3b', fade, 50);
    else if (k === 'scythe3') { iSlash(cx, cy, 260 + q * 60, -2.5, 0.6, '#ff2020', fade, ef); }
    else iSlash(cx, cy, 130 + q * 30, k === 'uair' ? -2.6 : -1.2, k === 'uair' ? 0.1 : 1.6, '#ffffff', fade, ef);
  }
  iAura(x, y, s, '#ff3b3b', T, 0.25 + 0.4 * iseg(t, 2.9, 3.3), { sparks: 8 });
  iFig('COLBY', x, y, s, face, pz, { rot: rot * face });
  ctx.restore();
  // on every hit: speed lines + a little flash
  for (const [te] of EV) { const q = (t - te) / 0.18; if (q >= 0 && q < 1) { iSpeedLines(W / 2, H * 0.5, 34, '#ffffff', 0.45 * (1 - q), 300, T, te * 10); iFlash('#ffffff', 0.18 * (1 - q)); } }
  iFlash('#ffffff', 0.5 * (1 - iseg(t, 3.29, 3.45)) * (t >= 3.29 ? 1 : 0));
  iMotes(26, '#ffffff', 0.5, T, 41, 160, -20, 4);
  iCaption('COLBY', 'THE REAPER', W * 0.06, H * 0.16, iseg(t, 0.1, 0.4) * (1 - iseg(t, 3.0, 3.4)), '#ff6a6a', 60);
}
// a SLASH: a crescent of light from angle a0 to a1 round (x, y) (face -1 mirrors it)
function iSlash(x, y, r, a0, a1, col, a, face = 1) {
  if (a <= 0) return;
  if (face < 0) { const b0 = Math.PI - a1, b1 = Math.PI - a0; a0 = b0; a1 = b1; }
  const mid = (a0 + a1) / 2, ox = x - Math.cos(mid) * r * 0.12, oy = y - Math.sin(mid) * r * 0.12;
  ctx.save(); ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.arc(ox, oy, r * 0.93, a1, a0, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r * 0.985, a0 + 0.1, a1 - 0.1); ctx.arc(ox, oy, r * 0.95, a1 - 0.1, a0 + 0.1, true); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// ---- 44.4 THE OLD MAN'S ISLAND ----
function introIsland(t, T, o = {}) {
  iGrad([[0, '#1f78e8'], [0.5, '#8cc8ff'], [0.55, '#2aa6d8'], [1, '#1a6ab0']]);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 20; i++) { const x = ((ih(i, 44) * W + t * 30) % W), y = H * (0.58 + ih(i, 45) * 0.4); ctx.fillRect(x, y, 30 + ih(i, 46) * 40, 3); }
  const ix = W * 0.5, iy = H * 0.72;
  ctx.fillStyle = '#f2d79a'; ctx.beginPath(); ctx.ellipse(ix, iy, 330, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c27a'; ctx.beginPath(); ctx.ellipse(ix, iy + 10, 300, 36, 0, 0, Math.PI); ctx.fill();
  // the palm tree
  ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(ix + 200, iy - 10); ctx.quadraticCurveTo(ix + 240, iy - 150, ix + 210, iy - 250); ctx.stroke();
  ctx.fillStyle = '#2f9a3a'; for (let k = 0; k < 6; k++) { const an = -Math.PI / 2 + (k - 2.5) * 0.55 + Math.sin(T * 1.5 + k) * 0.05; ctx.beginPath(); ctx.moveTo(ix + 210, iy - 250); ctx.quadraticCurveTo(ix + 210 + Math.cos(an) * 80, iy - 250 + Math.sin(an) * 80 - 30, ix + 210 + Math.cos(an) * 150, iy - 250 + Math.sin(an) * 150 + 30); ctx.quadraticCurveTo(ix + 210 + Math.cos(an) * 70, iy - 250 + Math.sin(an) * 70, ix + 210, iy - 250); ctx.fill(); }
  // the house - pink, red roof, OLD MAN on the front
  const hx = ix - 60, hy = iy - 20;
  ctx.fillStyle = '#ff8fb0'; ctx.fillRect(hx - 110, hy - 120, 220, 120); ctx.fillStyle = '#d6203a'; ctx.beginPath(); ctx.moveTo(hx - 140, hy - 115); ctx.lineTo(hx, hy - 200); ctx.lineTo(hx + 140, hy - 115); ctx.fill();
  ctx.fillStyle = '#5ac8ff'; ctx.fillRect(hx - 80, hy - 90, 40, 36); ctx.fillRect(hx + 40, hy - 90, 40, 36); ctx.fillStyle = '#7a3a1a'; ctx.fillRect(hx - 22, hy - 70, 44, 70);
  if (!o.noSign) { ctx.save(); ctx.font = `28px ${CG_FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7a0010'; ctx.lineWidth = 6; ctx.strokeText('OLD MAN', hx, hy - 132); ctx.fillText('OLD MAN', hx, hy - 132); ctx.restore(); }
  // THE OLD MAN: max power on the beat (47.17)
  const mx = t > 1.65 ? 1 : 0, ox = ix + 110, oy = iy - 4;
  if (mx && !o.empty) { const k = iseg(t, 1.65, 2.1); iAura(ox, oy, 1.6, '#8fe3ff', T, 0.8, { bolts: 2, tall: 1.3 }); iRing(ox, oy - 60, k * 400, 14 * (1 - k), '#ffffff', 1 - k); }
  if (!o.empty) iFig('OLDMAN', ox, oy, 1.6, -1, mx ? IP.flex : pose({ lean: 0.2, bob: -6, armA: [0.7, -1.0], armB: [0.5, -0.9], legA: [0.3, 0.1], legB: [-0.3, 0.1] }), { max: !!mx });
  // the DRAGON BALLS fly past the camera (the 1.5 / 2.2 / 3.0 beats)
  for (let i = 0; i < 3; i++) { const k = iseg(t, 0.15 + i * 0.6, 1.05 + i * 0.6); if (k <= 0 || k >= 1) continue;
    const r = 30 + iEase.in(k) * 260, x = lerp(i % 2 ? W * 1.1 : -W * 0.1, i % 2 ? -W * 0.3 : W * 1.3, k), y = lerp(H * 0.2, H * (0.5 + (i % 2) * 0.2), k);
    iDball(x, y, r, [6, 3, 5, 7][i], k * 6); }
  iCaption('THE OLD MAN', 'THE TURTLE HERMIT', W * 0.94, H * 0.16, iseg(t, 1.7, 2.0) * (1 - iseg(t, 2.5, 2.77)), '#8fe3ff', 52, 'right');
}
// ---- 50.3 THE STANDOFF ----
function introStandoff(t, T) {
  if (t < 1.6) return introBeamClash(t, T);
  // the EYES - Lance's, then Hunter's (on the beats) - lit by the two beams
  const lance = t < 2.2, ch = lance ? 'LANCE' : 'HUNTER', face = lance ? -1 : 1;
  iGrad(lance ? [[0, '#0a2a5a'], [1, '#2f78e0']] : [[0, '#0a2a10'], [1, '#2a8a2a']]);
  iGlow(lance ? -OX : W + OX, H * 0.5, 700, lance ? '#4dff6a' : '#7fd8ff', 0.5 + 0.2 * Math.sin(T * 30), false);
  iSpeedLines(W / 2, H / 2, 46, '#ffffff', 0.25, 330, T, lance ? 51 : 52);
  const pz = { ...IP.ready, lean: 0.05, armA: [0.4, -0.5], armB: [0.2, -0.4] };
  const hd = iCloseUp(ch, 8.5, face, pz, W / 2, H * 0.5);
  iEyes(hd, face, lance ? '#9be7ff' : '#7dff7a', iseg(t, lance ? 1.7 : 2.3, lance ? 1.85 : 2.45), 1.2);
  iBars(70);
}
// a KI BEAM from (x0, y0) to (x1, y1)
function iBeam(x0, y0, x1, y1, col, w, T) {
  const wob = 1 + 0.12 * Math.sin(T * 47) + 0.06 * Math.sin(T * 83);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const [k, c, al] of [[2.2, col, 0.35], [1.3, col, 0.8], [0.55, '#ffffff', 1]]) {
    ctx.strokeStyle = c; ctx.globalAlpha = al; ctx.lineWidth = w * k * wob; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
  iGlow(x0, y0, w * 2.2, col, 0.9);
}
// HUNTER up on the rock, LANCE on the ground: both fire - and the beams meet in the middle  (lt runs on into the flashes)
function introBeamClash(lt, T) {
  iGrad([[0, '#2f7fe8'], [1, '#d6eeff']]);
  const fire = iseg(lt, 0.7, 0.95), on = fire >= 1, boom = iseg(lt, 3.0, 3.6);
  if (on) iFill(`rgba(20,30,60,${0.35 + 0.1 * Math.sin(T * 30)})`);  // (the sky darkens round the light)
  ctx.save();
  const z = 1 + Math.min(lt, 2.7) * 0.03; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = '#e3c89a'; ctx.fillRect(-OX - 100, H * 0.84, SW + 200, H * 0.2 + OY);
  iMesa(W * 0.2, H * 0.88, 230, 340, '#e2b77c', '#a8743f', '#d5a86d', 50);
  iMesa(W * 1.02, H * 0.86, 260, 470, '#d5a86d', '#9a6a39', '#c79a5e', 51);
  iMotes(40, '#e8d6b0', 0.6, T, 50, 260, 0, 3);
  const hX = W * 0.2, hY = H * 0.88 - 340, lX = W * 0.76, lY = H * 0.86;
  const hP = iKeys(lt, [[0, IP.cross], [0.35, IP.cross], [0.6, pose({ lean: -0.15, bob: -6, armA: [-0.5, -1.2], armB: [-0.7, -1.0], legA: [0.5, 0.3], legB: [-0.5, 0.3] })],
                        [0.72, pose({ lean: 0.12, bob: -8, armA: [0.72, 0.04], armB: [0.8, 0.12], legA: [0.55, 0.35], legB: [-0.55, 0.3] })]]);
  const lP = iKeys(lt, [[0, IP.ready], [0.35, IP.ready], [0.6, pose({ lean: 0.1, bob: -12, armA: [-0.75, -1.7], armB: [-0.95, -1.6], legA: [0.8, 0.5], legB: [-0.8, 0.4] })],
                        [0.72, pose({ lean: 0.22, bob: -10, armA: [2.05, 0.04], armB: [1.95, 0.1], legA: [0.85, 0.4], legB: [-0.85, 0.3] })]]);
  const hs = 1.2, ls = 1.6;
  iAura(hX, hY, hs, '#4dff6a', T, 0.3 + 0.5 * iseg(lt, 0.35, 0.7), { bolts: on ? 1 : 0, sparks: 8 });
  iAura(lX, lY, ls, '#7fd8ff', T + 1, 0.3 + 0.5 * iseg(lt, 0.35, 0.7), { bolts: on ? 1 : 0, sparks: 8 });
  iFig('HUNTER', hX, hY, hs, 1, hP);
  iFig('LANCE', lX, lY, ls, -1, lP);
  const hH = iHand('HUNTER', hX, hY, hs, 1, hP), hL = iHand('LANCE', lX, lY, ls, -1, lP);
  const ch = iseg(lt, 0.35, 0.7);                                  // charging up
  if (ch > 0 && !on) { iGlow(hH.x, hH.y, 20 + 40 * ch, '#4dff6a', 1); iGlow(hL.x, hL.y, 20 + 40 * ch, '#7fd8ff', 1); }
  if (fire > 0) {
    const p = on ? 0.5 + 0.07 * Math.sin(lt * 4.2) + 0.03 * Math.sin(lt * 13) : 0.5;
    const mx = lerp(hH.x, hL.x, p), my = lerp(hH.y, hL.y, p), f = iEase.out(fire);
    iBeam(hH.x, hH.y, lerp(hH.x, mx, f), lerp(hH.y, my, f), '#4dff6a', 26, T);
    iBeam(hL.x, hL.y, lerp(hL.x, mx, f), lerp(hL.y, my, f), '#7fd8ff', 30, T + 0.3);
    if (on) {                                                      // THE CLASH
      const R = 90 + 20 * Math.sin(T * 25) + boom * 1400;
      iGlow(mx, my, R * 1.8, '#4dff6a', 0.6); iGlow(mx, my, R * 1.6, '#7fd8ff', 0.6); iGlow(mx, my, R, '#ffffff', 1);
      const fr = Math.floor(T * 20);
      for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + ih(fr, i); iBolt(mx, my, mx + Math.cos(an) * (R + 90), my + Math.sin(an) * (R + 90), i % 2 ? '#4dff6a' : '#7fd8ff', 2.5, fr * 9 + i, 0.35); }
      for (let i = 0; i < 3; i++) { const q = ((lt * 2.2) + i / 3) % 1; iRing(mx, my, R * 0.6 + q * 260, 8 * (1 - q), '#ffffff', 0.7 * (1 - q)); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) { const ph = (T * 3 + ih(i, 50)) % 1, an = ih(i, 51) * 6.283; ctx.globalAlpha = 1 - ph; ctx.fillStyle = i % 2 ? '#c8ffd0' : '#d8f4ff'; ctx.fillRect(mx + Math.cos(an) * ph * 260, my + Math.sin(an) * ph * 260, 5, 5); }
      ctx.restore();
    }
  }
  ctx.restore();
  if (on) iSpeedLines(W / 2, H * 0.5, 50, '#ffffff', 0.22, 300, T, 50);
  if (fire > 0 && fire < 1) iFlash('#ffffff', 0.35 * (1 - fire));
  iFlash('#ffffff', boom * boom);
}
// ---- 53.0 THE FLASHES ----
function introFlashes(t, T) {
  if (t < 1.0) return introBeamClash(t + 2.7, T);                  // the clash goes on... and BLOWS
  // one BEAT each - a splash panel, their name, their thing
  const beats = [
    [1.0, 2.31, 'HAILIE', 'THE VOICES', '#ff4d6d', ['#3a0410', '#a8141c'], (x, y, s, k, T2) => {
      const pz = { ...IP.punch, armA: [1.6, -0.1] }; const hd = iHand('HAILIE', x, y, s, 1, pz);
      iFig('HAILIE', x, y, s, 1, pz); iGlow(hd.x + 30, hd.y, 70 + 40 * Math.sin(T2 * 30), '#7fd8ff', 1);
      for (let i = 0; i < 3; i++) iEllRing(hd.x + 30, hd.y, 40 + i * 10, 0.5, 4, '#ffffff', 0.7); }],
    [2.31, 3.05, 'SEVON', 'THE FLAME HASHIRA', '#ff8a1a', ['#1a0804', '#7a2a08'], (x, y, s, k) => {
      iFig('SEVON', x, y, s, 1, iLerpPose(iMovePose('SEVON', 'sideGround', 'wind'), iMovePose('SEVON', 'sideGround', 'strike'), iEase.out(k * 2)));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { ctx.strokeStyle = ['#ff3a0a', '#ffb01a', '#fff2a0'][i]; ctx.lineWidth = 40 - i * 12; ctx.lineCap = 'round'; ctx.globalAlpha = 0.7;
        ctx.beginPath(); ctx.arc(x + 40, y - 120, 240, -2.6 + 0.0, -2.6 + Math.min(1, k * 2.4) * 3.6); ctx.stroke(); } ctx.restore(); }],
    [3.05, 3.8, 'COLTEN', 'MASTER OF ALL WEAPONS', '#46e05a', ['#06200a', '#2a7a2a'], (x, y, s, k, T2) => {
      const pz = iMovePose('COLTEN', 'neutralRanged', 'strike'); iFig('COLTEN', x, y, s, 1, pz);
      const h = iGunHand('COLTEN', x, y, s, 1, pz), mx = h.x + 26 * s, my = h.y - 4 * s;   // (out of his GUN)
      for (let i = 0; i < 6; i++) { const ph = (T2 * 6 + i / 6) % 1; iStreakTrail(mx + 20 + ph * 900, my + (i - 3) * 4, mx + ph * 900 - 100, my + (i - 3) * 4, '#ffd23f', 1, 10); } }],
    [3.8, 4.4, 'CAPTAIN HEEL', 'PIRATE SHIP SLAM', '#ff6a1a', ['#1c0b05', '#b8410f'], (x, y, s, k) => {
      iFig('AIDEN', x, y, s, 1, iMovePose('AIDEN', 'dropkickAir', 'strike') || IP.kick); iAura(x, y, s, '#ff6a1a', k * 4, 0.3, { tall: 1.2 }); }],
  ];
  for (const [a, b, ch, sub, col, bg, fn] of beats) {
    if (t < a || t >= b) continue;
    const k = (t - a) / (b - a);
    iGrad([[0, bg[0]], [1, bg[1]]]); iSpeedLines(W * 0.45, H * 0.55, 50, col, 0.35, 220, T, a * 10);
    const s = 2.6 + k * 0.3; fn(W * 0.42, H * 0.92, s, k, T);
    iCaption(iName(ch === 'CAPTAIN HEEL' ? 'AIDEN' : ch), sub, W * 0.95, H * 0.2, Math.min(1, k * 6), col, 64, 'right');
    iFlash('#ffffff', 1 - iseg(t, a, a + 0.12));
  }
}
// ---- 57.4 COLBALIAS ----
function introColbalias(t, T) {
  iGrad([[0, '#120003'], [0.6, '#3a0008'], [1, '#5a0010']]);
  for (let i = 0; i < 40; i++) { const ph = (T * 0.3 + ih(i, 57)) % 1; ctx.fillStyle = `rgba(255,${40 + i},20,${0.5 * (1 - ph)})`; ctx.fillRect(ih(i, 58) * W, H - ph * H, 3, 8); }
  if (t < 0.9) {                                                   // the smile
    const pz = { ...IP.cross, lean: -0.08 }, s = 4.6;
    iAura(W * 0.5, H * 1.55, s, '#b0001a', T, 0.5, { sparks: 8 });
    const hd = iCloseUp('COLBALIAS', s, 1, pz, W * 0.5, H * 0.38); iEyes(hd, 1, '#ff2222', iseg(t, 0.45, 0.6));
    return;
  }
  if (t < 1.65) {                                                  // THE EYE - red, filling the screen
    iFill('#1a0004'); const k = iEase.out(iseg(t, 0.9, 1.4));
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1 + k * 0.4, 1 + k * 0.4);
    ctx.fillStyle = '#f4e8e8'; ctx.beginPath(); ctx.ellipse(0, 0, 420, 150 * (0.2 + 0.8 * k), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0001a'; ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a0004'; ctx.lineWidth = 10; for (let r = 40; r <= 110; r += 35) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }   // (rings in it)
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    for (let k2 = 0; k2 < 3; k2++) { const an = k2 * 2.094 + t * 2; ctx.beginPath(); ctx.arc(Math.cos(an) * 75, Math.sin(an) * 75, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore(); iBars(120);
    return;
  }
  // arms SPREAD... and the clones rise up behind him, one after another
  const k = iseg(t, 1.65, 3.8), x = W * 0.5, y = H * 0.9;
  for (let i = 0; i < 8; i++) { const ck = iEase.back(iseg(t, 1.9 + i * 0.18, 2.4 + i * 0.18)); if (ck <= 0) continue;
    const cx = x + (i % 2 ? 1 : -1) * (120 + Math.floor(i / 2) * 110), cy = y - 20 - Math.floor(i / 2) * 30 + (1 - ck) * 200;
    iFig('COLBALIAS', cx, cy, 1.5 - Math.floor(i / 2) * 0.12, i % 2 ? -1 : 1, iIdle('COLBALIAS'), { alpha: Math.min(1, ck) }); }
  iAura(x, y, 2.4, '#b0001a', T, 0.8, { tall: 1.4, bolts: 2, boltCol: '#ff6a6a' });
  const pz = iKeys(k, [[0, IP.cross], [0.25, IP.spread]]);
  iFig('COLBALIAS', x, y, 2.4, 1, pz, { glow: '#ff2030' });
  iEyes(iHead('COLBALIAS', x, y, 2.4, 1, pz), 1, '#ff2222', 1);
  iCaption('COLBALIAS', 'THE FINAL BOSS', W / 2, H * 0.16, iseg(t, 2.0, 2.4), '#ff3a3a', 84, 'center');
}
// ---- 61.2 THE ROLL CALL ----
function introRollCall(t, T) {
  iGrad([[0, '#1a1040'], [0.45, '#8a3a7a'], [0.7, '#ff8a4a'], [1, '#ffd27a']]);
  iGlow(W * 0.5, H * 0.72, 300, '#ffb84a', 0.7);
  const cast = ['COLBY', 'LANCE', 'HAILIE', 'COLTEN', 'SEVON', 'HUNTER', 'AIDEN', 'FLAMEKING', 'OLDMAN', 'COLBALIAS'];
  const span = cast.length * 330, cam = -200 + (span - W + 400) * iEase.io(t / 5.7);
  ctx.fillStyle = '#2a1830'; ctx.beginPath(); ctx.moveTo(-OX, H + OY);                     // the ridge
  for (let x = -OX; x <= W + OX; x += 20) ctx.lineTo(x, H * 0.8 + 20 * Math.sin((x + cam) * 0.004) + 8 * ih(Math.floor((x + cam) / 20), 3)); ctx.lineTo(W + OX, H + OY); ctx.fill();
  cast.forEach((c, i) => {
    const wx = 200 + i * 330 - cam, sx = wx;
    if (sx < -300 || sx > W + 300) return;
    const lit = clamp(1 - Math.abs(sx - W * 0.5) / 420, 0, 1), y = H * 0.8 + 20 * Math.sin((wx + cam) * 0.004);
    iAura(sx, y, 1.9, IKI[c], T + i, 0.15 + 0.85 * lit, { bolts: lit > 0.6 ? 1 : 0, tall: 1 + lit * 0.4, sparks: 10 });
    const pz = iLerpPose(iIdle(c), c === 'COLBALIAS' ? IP.spread : c === 'HUNTER' ? IP.flex : c === 'LANCE' ? IP.roar : IP.ready, lit);
    iFig(c, sx, y, 1.9, i < 5 ? 1 : -1, pz, { tint: lit < 0.15 ? '#1a0e20' : undefined, hForm: c === 'HUNTER' && lit > 0.7 ? 1 : 0 });
    iCaption(iName(c), (CHAR_INFO[c] || {}).title || '', sx, H * 0.2, clamp((lit - 0.45) * 3, 0, 1), IKI[c], 40, 'center');
  });
  iVignette(0.55);
}
// ---- 66.9 THE FIGHT ----
function introFight(t, T) {
  const lava = () => { iGrad([[0, '#1a0404'], [0.5, '#5a1408'], [1, '#2a0804']]);
    ctx.strokeStyle = '#ff6a1a'; ctx.lineWidth = 4; ctx.shadowColor = '#ff8a2a'; ctx.shadowBlur = 16;
    for (let i = 0; i < 12; i++) { ctx.beginPath(); let x = ih(i, 67) * W, y = H * 0.75 + ih(i, 68) * H * 0.25; ctx.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (ih(i, k) - 0.3) * 80; y += (ih(i + 3, k) - 0.5) * 30; ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.shadowBlur = 0; ctx.fillStyle = '#1a0a08'; for (let i = 0; i < 8; i++) { const x = ih(i, 69) * W, w = 60 + ih(i, 70) * 120; ctx.beginPath(); ctx.moveTo(x - w, H + 10); ctx.lineTo(x - w * 0.3, H * 0.72 - ih(i, 71) * 80); ctx.lineTo(x + w * 0.4, H * 0.74); ctx.lineTo(x + w, H + 10); ctx.fill(); } };
  if (t < 0.6) {                                                   // Colbalias LUNGES at the camera
    iGrad([[0, '#0a3a12'], [1, '#2a8a3a']]); iSpeedLines(W / 2, H / 2, 60, '#d8ffd8', 0.5, 120, T, 66);
    const k = iEase.in(t / 0.6); iFig('COLBALIAS', W / 2, H * 0.9 + k * 700, 2 + k * 8, -1, IP.punch, { still: true });
    return;
  }
  if (t < 1.3) {                                                   // PINK - the hit lands, Lance flies back
    iGrad([[0, '#ff4a8a'], [1, '#ff9ab8']]); iSpeedLines(W * 0.3, H * 0.5, 60, '#ffffff', 0.6, 100, T, 67);
    const k = iseg(t, 0.6, 1.3); iFig('LANCE', lerp(W * 0.35, W * 0.8, iEase.out(k)), H * 0.75, 2.6, -1, IP.hurt, { rot: k * 1.2 });
    iGlow(W * 0.3, H * 0.45, 200 * (1 - k), '#ffffff', 1 - k);
    return;
  }
  lava();
  if (t < 2.4) {                                                   // the CLONES pour in, ki blasts streaking across
    const k = iseg(t, 1.3, 2.4);
    for (let i = 0; i < 9; i++) { const ck = iseg(k, i * 0.07, 0.5 + i * 0.07); const x = lerp(W + 100 + i * 40, W * (0.35 + (i % 3) * 0.12), iEase.out(ck)), y = H * (0.55 + (i % 4) * 0.1);
      iFig('COLBALIAS', x, y, 1.1, -1, ck < 1 ? IP.fly : IP.punch, {}); }
    for (let i = 0; i < 5; i++) { const ph = (T * 2 + i * 0.2) % 1; iStreakTrail(lerp(W * 0.2, W * 0.95, 1 - ph), H * (0.3 + i * 0.1), lerp(W * 0.2, W * 0.95, 1 - ph) + 200, H * (0.3 + i * 0.1), '#ff3a3a', 0.9, 16); }
    iFig('LANCE', W * 0.18, H * 0.84, 1.6, 1, IP.ready); iAura(W * 0.18, H * 0.84, 1.6, '#7fd8ff', T, 0.5);
    return;
  }
  if (t < 3.6) {                                                   // the EXCHANGE - fists crossing, blur
    const k = iseg(t, 2.4, 3.6), sw = Math.floor(k * 8) % 2;
    iStreaks(0, 30, '#ffb08a', 0.5, T, 69, 500, 5);
    iFig('LANCE', W * 0.42, H * 0.95, 3.2, 1, sw ? IP.punch : IP.windup);
    iFig('COLBALIAS', W * 0.6, H * 0.95, 3.2, -1, sw ? IP.windup : IP.punch);
    if (Math.floor(k * 8) !== Math.floor((k - 0.02) * 8)) iFlash('#ffffff', 0.5);
    iGlow(W * 0.51, H * 0.55, 120, '#ffffff', 0.5 + 0.5 * sw);
    return;
  }
  // DOWN - the beam knocks Lance down into the rocks, red everywhere
  const k = iseg(t, 3.6, 5.5);
  iFlash('#ff2a1a', 0.35);
  iStreakTrail(W * 0.95, H * 0.2, W * 0.95 - 900 * Math.min(1, k * 3), H * 0.2 + 500 * Math.min(1, k * 3), '#ff2a2a', 0.9, 60);
  iFig('LANCE', W * 0.2 + k * 40, H * 0.82, 1.8, 1, k < 0.3 ? IP.hurt : IP.kneel, { rot: k < 0.3 ? -0.6 : 0 });
  for (let i = 0; i < 7; i++) { const r = iseg(k, 0.25, 1); ctx.fillStyle = '#3a1a10'; ctx.fillRect(W * 0.2 + Math.cos(i) * r * 300, H * 0.8 - Math.sin(i * 1.3 + 0.5) * r * 200 + r * r * 200, 18, 14); }
  iFig('COLBALIAS', W * 0.88, H * 0.3, 1.4, -1, IP.palm, { glow: '#ff2030' });
}
// ---- 72.4 SUPER SAIYAN ----
function introSsj(t, T) {
  const burst = 2.0;                                               // (74.4: the scream - and he's GOLD)
  if (t < burst) {
    iGrad([[0, '#1a0004'], [1, '#5a0a08']]);
    const fr = Math.floor(T * 9); for (let i = 0; i < 3; i++) if (ih(fr, i) > 0.5) iBolt(W * ih(fr, i + 3), -10, W * ih(fr, i + 6), H * 0.8, '#9ec8ff', 3, fr + i, 0.3);
    for (let i = 0; i < 12; i++) { const r = iseg(t, 0.4, 2); ctx.fillStyle = '#2a1410'; ctx.fillRect(W * 0.5 + (ih(i, 72) - 0.5) * 900, H * 0.85 - r * (100 + ih(i, 73) * 300) + Math.sin(T * 3 + i) * 5, 14 + ih(i, 74) * 30, 12 + ih(i, 75) * 20); }   // rocks lifting
    const s = 3.6 + t * 0.4, pz = iKeys(t, [[0, IP.kneel], [0.9, IP.charge], [1.8, { ...IP.charge, lean: 0.25 }]]);
    iAura(W * 0.5, H * 0.95, s, '#7fd8ff', T, 0.3 + t * 0.2, { bolts: 2, boltCol: '#c8e8ff' });
    iFig('LANCE', W * 0.5, H * 0.95, s, 1, pz);
    const hd = iHead('LANCE', W * 0.5, H * 0.95, s, 1, pz); if (t > 1.2) iEyes(hd, 1, '#ffffff', iseg(t, 1.2, 1.4) * (0.6 + 0.4 * Math.sin(T * 40)), 1.3);
    iFlash('#ffffff', iseg(t, burst - 0.15, burst));
    return;
  }
  const k = iseg(t, burst, 3.6);
  iGrad([[0, '#ffb01a'], [0.5, '#ff6a0a'], [1, '#a81a04']]);
  iSpeedLines(W / 2, H * 0.55, 70, '#fff4c0', 0.6, 160, T, 74);
  iGlow(W / 2, H * 0.55, 500, '#fff2a0', 0.8);
  for (let i = 0; i < 4; i++) { const r = ((t - burst) * 700 + i * 240) % 1000; iRing(W / 2, H * 0.55, r, 16, '#fffbe0', 0.6 * (1 - r / 1000)); }
  const s = 3.8;
  iAura(W / 2, H * 0.98, s, '#ffd23f', T, 1, { tall: 1.6, wide: 1.3, bolts: 3, sparks: 30, inner: '#ffffff' });
  iFig('LANCE', W / 2, H * 0.98, s, 1, IP.roar, { lf: 1, tf: true, glow: '#ffd23f', blur: 40 });
  iFlash('#ffffff', 1 - iseg(t, burst, burst + 0.35));
}
// ---- 76.0 THE RUSH ----
function introRush(t, T) {
  if (t < 1.6) {                                                   // straight THROUGH the clones
    iGrad([[0, '#3a0a04'], [1, '#a83a0a']]); iStreaks(0, 50, '#ffe0a0', 0.6, T, 76, 600, 5);
    const k = t / 1.6, lx = lerp(-100, W + 200, iEase.io(k));
    for (let i = 0; i < 7; i++) { const cx = W * (0.15 + i * 0.12), hit = lx > cx;
      const ht = hit ? clamp((lx - cx) / 300, 0, 1) : 0;
      iFig('COLBALIAS', cx + ht * 200, H * 0.75 - ht * 300 - (i % 2) * 60, 1.4, -1, hit ? IP.hurt : IP.ready, { rot: ht * 4, alpha: 1 - ht });
      if (hit && ht < 0.4) { iGlow(cx, H * 0.6, 120, '#ffffff', 1 - ht * 2.5); iRing(cx, H * 0.6, ht * 400, 10, '#ffe680', 1 - ht * 2.5); } }
    iStreakTrail(lx, H * 0.6, lx - 700, H * 0.6, '#ffd23f', 1, 70);
    iAura(lx, H * 0.6 + 50, 1.6, '#ffd23f', T, 0.9);
    iFig('LANCE', lx, H * 0.6 + 50, 1.6, 1, IP.fly, { lf: 1, tf: true, glow: '#ffd23f' });
    return;
  }
  if (t < 2.4) {                                                   // the FISTS meet - Lance gold, Colbalias red
    const k = iseg(t, 1.6, 2.4);
    iGrad([[0, '#ff2a1a'], [0.5, '#ffb01a'], [1, '#ff2a1a']]);
    iSpeedLines(W / 2, H / 2, 80, '#ffffff', 0.7, 80, T, 77);
    iFig('LANCE', W * 0.32, H * 1.1, 4.2, 1, IP.punch, { lf: 1, tf: true, still: true });
    iFig('COLBALIAS', W * 0.68, H * 1.1, 4.2, -1, IP.punch, { still: true });
    iGlow(W / 2, H * 0.48, 160 + k * 300, '#ffffff', 1);
    for (let i = 0; i < 10; i++) iBolt(W / 2, H * 0.48, W / 2 + Math.cos(i * 0.63 + T * 6) * 400, H * 0.48 + Math.sin(i * 0.63 + T * 6) * 300, i % 2 ? '#ffd23f' : '#ff3a3a', 3, Math.floor(T * 20) + i, 0.3);
    return;
  }
  // THE EXPLOSION - red and gold, filling everything - and then white
  const k = iseg(t, 2.4, 4.4);
  iGrad([[0, '#2a0402'], [1, '#6a1404']]);
  const R = 100 + iEase.out(k) * 1100;
  iGlow(W / 2, H / 2, R, '#ff3a1a', 1); iGlow(W / 2, H / 2, R * 0.7, '#ffd23f', 1); iGlow(W / 2, H / 2, R * 0.4, '#ffffff', 1);
  for (let i = 0; i < 3; i++) iRing(W / 2, H / 2, R * (0.6 + i * 0.2), 30 - i * 8, ['#ffd23f', '#ff6a1a', '#ffffff'][i], 0.8 * (1 - k));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283 + T * 0.3; ctx.globalAlpha = 0.3; ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff4a1a';
    ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(W / 2 + Math.cos(an - 0.05) * R * 2, H / 2 + Math.sin(an - 0.05) * R * 2); ctx.lineTo(W / 2 + Math.cos(an + 0.05) * R * 2, H / 2 + Math.sin(an + 0.05) * R * 2); ctx.fill(); } ctx.restore();
  iFlash('#fff6d0', iseg(t, 3.6, 4.4));
}
// ---- 81.9 THE TEAM ----
function introFinale(t, T) {
  iGrad([[0, '#1d63dc'], [0.6, '#8cc8ff'], [1, '#e8d2a0']]);
  iMesa(W * 0.08, H * 0.82, 220, 380, '#e2b77c', '#a8743f', '#6fae3a', 82); iMesa(W * 0.95, H * 0.84, 260, 460, '#d5a86d', '#9a6a39', '#6fae3a', 83);
  ctx.fillStyle = '#d8b880'; ctx.fillRect(-OX, H * 0.8, SW, H * 0.2 + OY);
  const back = [['HAILIE', 0.2], ['SEVON', 0.335], ['HUNTER', 0.47], ['FLAMEKING', 0.6], ['COLBALIAS', 0.74]];
  const front = [['OLDMAN', 0.12], ['COLTEN', 0.29], ['LANCE', 0.46], ['COLBY', 0.63], ['AIDEN', 0.84]];
  for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + t * 0.6, r = 0.6 + 0.4 * iEase.out(iseg(t, 0, 0.8));      // (the balls circle the LOGO)
    iDball(W / 2 + Math.cos(an) * 520 * r, H * 0.27 + Math.sin(an) * 120 * r, 26 + Math.sin(an) * 6, i + 1, an); }
  back.forEach(([c, xx], i) => iFig(c, W * (xx + 0.04), H * 0.79, 1.25, xx < 0.47 ? 1 : -1, c === 'COLBALIAS' || c === 'HUNTER' ? IP.cross : iIdle(c)));
  front.forEach(([c, xx], i) => { const pz = c === 'LANCE' ? IP.salute : c === 'COLBY' ? iIdle('COLBY') : c === 'OLDMAN' ? iIdle('OLDMAN') : IP.ready;
    iFig(c, W * xx, H * 0.99, 1.65, xx < 0.46 ? 1 : -1, pz); });   // (the Old Man: just standing there - no wave)
  const lk = iEase.back(iseg(t, 0.2, 0.7));
  iLogo(W / 2, H * 0.3, lk, Math.min(1, lk * 2), 0.75);
  iFlash('#fff6d0', 1 - iseg(t, 0, 0.4));
  iFlash('#000000', iseg(t, 2.6, 3.1));
}

// ---------------- the frame ----------------
const INTRO_SHAKE = [[11.0, 0.5, 16], [11.35, 0.4, 10], [20.86, 0.5, 14], [24.45, 0.4, 8], [48.64, 0.7, 14], [51.0, 0.5, 10], [51.25, 1.3, 4], [53.3, 0.6, 18], [68.0, 0.5, 12], [70.0, 1.4, 6], [74.4, 1.0, 18], [77.6, 0.8, 16], [78.4, 1.5, 22]];
function drawIntro() {
  withMenuDrawing(() => {
    const I = intro; if (!I) return;
    const D = I.def, T = clamp(I.t, 0, D.len - 0.001);
    if (D.video) drawIntroVideo(I.el);                               // (a VIDEO intro - the startup animation: the video IS the picture)
    let sh = 0; for (const [a, d, m] of D.shake) if (T >= a && T < a + d) sh = Math.max(sh, m * (1 - (T - a) / d));
    ctx.save();
    if (sh) ctx.translate((ih(Math.floor(T * 60), 1) - 0.5) * sh * 2, (ih(Math.floor(T * 60), 2) - 0.5) * sh * 2);
    const S = D.scenes.find(s => T >= s[0] && T < s[1]) || D.scenes[D.scenes.length - 1];
    try { S[2](T - S[0], (T - S[0]) / (S[1] - S[0]), T); } catch (e) { frameError(e, 'intro'); }
    ctx.restore();
    if (D.over) D.over(T);                                        // (anything an intro draws over everything)
    if (!I.ok) iFill('#000000');
    if (I.needTap) {                                               // the web version: one tap and the intro starts
      const blink = 0.55 + 0.45 * Math.sin(performance.now() / 260);
      ctx.save(); ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#000';
      ctx.font = `64px ${CG_FONT}`; ctx.fillStyle = IT.gold;
      ctx.strokeText('DOODLE BROTHERS', W / 2, H / 2 - 40); ctx.fillText('DOODLE BROTHERS', W / 2, H / 2 - 40);
      ctx.globalAlpha = blink; ctx.font = `34px ${CG_FONT}`; ctx.fillStyle = '#fff';
      ctx.strokeText('TAP TO PLAY THE INTRO', W / 2, H / 2 + 40); ctx.fillText('TAP TO PLAY THE INTRO', W / 2, H / 2 + 40);
      ctx.restore();
      return;
    }
    // "ANY BUTTON = SKIP" - a little hint in the corner for the first few seconds
    const hk = clamp(Math.min(I.t - 0.3, INTRO.skipHint + 1 - I.t), 0, 1);
    if (hk > 0) { ctx.save(); ctx.globalAlpha = hk * 0.8; ctx.font = `20px ${CG_FONT}`; ctx.textAlign = 'right'; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText('PRESS ANY BUTTON TO SKIP', W - 24, H - 22); ctx.fillStyle = '#fff'; ctx.fillText('PRESS ANY BUTTON TO SKIP', W - 24, H - 22); ctx.restore(); }
  });
}
INTROS.push({ id: 'soul', src: INTRO.src, len: INTRO.len, scenes: INTRO_SCENES, shake: INTRO_SHAKE });

// ---------------- THE STARTUP ANIMATION ----------------
// A video (with its own sound) that plays ONCE when the game opens, BEFORE the usual intro: the whole cast, Colbalias and
// his clones, then the PF WANGZ INCORPORATED logo. It runs through the intro system above (same "TAP TO PLAY" screen on
// the web, same PRESS ANY BUTTON TO SKIP) - and when it ends, or is skipped, the normal intro starts. Never in the intro
// rotation (it's not in INTROS), never on the 3-minute idle replay.
function introVideoEl(src) {
  const v = document.createElement('video');
  v.playsInline = true; v.setAttribute('playsinline', ''); v.src = src;
  return v;
}
function drawIntroVideo(v) {
  iFill('#000000');
  if (!v || v.readyState < 2 || !v.videoWidth) return;
  const R = iFull(), k = Math.max(R.w / v.videoWidth, R.h / v.videoHeight), vw = v.videoWidth * k, vh = v.videoHeight * k;   // (fills the screen)
  ctx.drawImage(v, R.x + (R.w - vw) / 2, R.y + (R.h - vh) / 2, vw, vh);
}
// (STARTUP_ANIM - the startup animation video that used to play before the intro - is cut: the game opens straight on an intro)
// (the game opens on one - once every intro's loaded: see the end of 23-intro2.js, the last of them)
