// ---------------- Inputs ----------------
function emptyInput() {
  return { dir: 0, up: false, down: false, jumpTap: false, jumpHeld: false, blockTap: false, blockHeld: false,
           dirTap: false, downTap: false, atkTap: false, atkHeld: false, spcTap: false, spcHeld: false, grabTap: false, ultTap: false, ultHeld: false, flyTap: 0,
           taunt: 0 };                                           // 1 = up taunt, 2 = side taunt, 3 = down taunt
}
// Double-tap detection (for Fly Dash)
const DOUBLE_TAP = 0.25;
const kbTaps = { l: -9, r: -9 };
// Keyboard -> the game's input object, using your (remappable) key bindings
function keyboardInput(binds = bindings) {                // (binds = that player's control preset)
  const K = binds.keys, h = a => held(...(K[a] || [])), tp = a => tapped(...(K[a] || []));
  let flyTap = 0;
  // (the game clock restarts every match, so a tap left over from the last match can't count: it must be 0..DOUBLE_TAP ago)
  const quick = last => time - last >= 0 && time - last < DOUBLE_TAP;
  if (tp('left'))  { if (quick(kbTaps.l)) flyTap = -1; kbTaps.l = time; }
  if (tp('right')) { if (quick(kbTaps.r)) flyTap = 1;  kbTaps.r = time; }
  return {
    flyTap,
    dir: (h('right') ? 1 : 0) - (h('left') ? 1 : 0),
    up: h('up'), down: h('down'),
    jumpTap: tp('jump'), jumpHeld: h('jump'),
    blockTap: tp('shield'), blockHeld: h('shield'), runHeld: h('run'),
    dirTap: tp('left') || tp('right') || tp('up') || tp('down'), downTap: tp('down'),
    atkTap: tp('attack'), atkHeld: h('attack'),
    spcTap: tp('special'), spcHeld: h('special'),
    grabTap: tp('grab'),
    ultTap: tp('ult'), ultHeld: h('ult'),
    taunt: tp('tauntUp') ? 1 : tp('tauntSide') ? 2 : tp('tauntDown') ? 3 : 0,
  };
}
// Xbox controller -> the same input object. Left stick or D-pad moves; buttons follow your bindings.
const padPrev = [];
// Hit-freezes (and clashes are full of them) pause the game's steps, so a quick controller tap could start AND end
// between two steps and never be seen. Every screen frame, catch any button that's just gone down and keep it until
// the next step reads it.
function latchPadTaps() {
  padPrev.forEach((ps, i) => {
    if (!ps || !ps.binds) return;
    const s = padRaw(i, ps.binds); if (!s) return;
    const seen = ps.seen || (ps.seen = { ...ps.prev });            // (what the last real step saw, then what this caught)
    for (const a of ['attack', 'special', 'jump', 'shield', 'grab', 'ult']) {
      if (s[a] && !seen[a] && !ps.prev[a]) (ps.latch || (ps.latch = {}))[a] = true;
      seen[a] = s[a];
    }
  });
}
function padInput(i, binds = bindings) {                  // (binds = that player's control preset)
  const s = padRaw(i, binds);
  const ps = padPrev[i] || (padPrev[i] = { prev: {}, l: -9, r: -9 });
  ps.binds = binds;
  if (!s) { ps.prev = {}; ps.latch = null; return emptyInput(); }
  const prev = ps.prev, latch = ps.latch || {}, tp = a => (s[a] && !prev[a]) || !!latch[a];   // (latch: tapped during a freeze - see latchPadTaps)
  ps.latch = null; ps.seen = null;
  // (in a fight: the LEFT STICK moves (+ any buttons you put on the move rows), and the D-PAD is for taunts)
  let flyTap = 0;
  const quick = last => time - last >= 0 && time - last < DOUBLE_TAP;   // (see keyboardInput)
  if (tp('left'))  { if (quick(ps.l)) flyTap = -1; ps.l = time; }
  if (tp('right')) { if (quick(ps.r)) flyTap = 1;  ps.r = time; }
  const tj = binds.tapJump;                        // tap jump: flicking up also jumps
  const inp = {
    flyTap,
    dir: (s.right ? 1 : 0) - (s.left ? 1 : 0),
    walk: s.walk, full: s.full,                    // (analog stick: walk / run - see PAD_STICK)
    up: s.up, down: s.down,
    jumpTap: tp('jump') || (tj && tp('su')), jumpHeld: s.jump || (tj && s.su),
    blockTap: tp('shield'), blockHeld: s.shield, runHeld: !!s.run,
    dirTap: tp('left') || tp('right') || tp('up') || tp('down'), downTap: tp('down'),
    taunt: tp('tauntUp') ? 1 : tp('tauntSide') ? 2 : tp('tauntDown') ? 3 : 0,   // (your taunt buttons - the D-pad by default)
    atkTap: tp('attack'), atkHeld: s.attack,
    spcTap: tp('special'), spcHeld: s.special,
    grabTap: tp('grab'),
    ultTap: tp('ult'), ultHeld: !!s.ult,
  };
  // C-STICK: flick the right stick = instantly do that direction's move (like Smash)
  //   ground: side / up / down attack     air: forward / back / up / down air
  const cMag = Math.hypot(s.rx, s.ry);
  // Snappy: a light flick counts, and you can roll the stick straight into a NEW direction without
  // returning to center first (e.g. right -> up = side attack then up attack, for combos)
  const cDir = cMag > C_STICK.flick ? (Math.abs(s.rx) >= Math.abs(s.ry) ? (s.rx > 0 ? 'R' : 'L') : (s.ry > 0 ? 'D' : 'U')) : null;
  if (binds.cStick !== 'off' && cDir && ((ps.cMag || 0) < C_STICK.reset || cDir !== ps.cDir)) {
    const btn = binds.cStick === 'special' ? 'spc' : 'atk';
    inp.cFlick = { btn, dir: cDir === 'R' ? 1 : cDir === 'L' ? -1 : 0, up: cDir === 'U', down: cDir === 'D' };
    if (btn === 'atk') inp.atkTap = true; else inp.spcTap = true;
    ps.cHold = true;
  }
  ps.cDir = cMag > C_STICK.reset ? (cDir || ps.cDir) : null;
  if (cMag < C_STICK.reset) ps.cHold = false;
  inp.cHeld = !!ps.cHold && cMag >= C_STICK.reset;   // keep the right stick pushed = charge it (ground moves) - any push past
                                                     // the reset point counts (GameCube C-sticks sag a lot while held)
  ps.cMag = cMag;
  ps.prev = s;
  return inp;
}
// HUNTER BALL CPUs (party / watch). A brain just for this mode:
//  - DEFENCE: ANY time the ball is about to touch them - after them or not - they perfect block it (or dodge it, or PADDLE it
//    out on its string to chain it faster, then perfect block to full-send it). How often they get it right is their level,
//    and it gets harder the faster it's going.
//  - SPACING: they keep away from everyone else (crowds get people caught by a ball meant for someone else)...
//  - SPICY: ...unless it's after THEM - then the good ones duck behind someone, so it has to go through them first.
const HB_SKILL = { EASY: 0.4, NORMAL: 0.62, HARD: 0.8, MASTER: 0.9, IMPOSSIBLE: 0.985 };
function hbThreat(f, B) {                                         // is the ball about to touch them? -> seconds till it does (or 9)
  const cy = f.y - 45, rx = f.x - B.x, ry = cy - B.y, d = Math.hypot(rx, ry), sp = Math.hypot(B.vx, B.vy) || 1;
  const along = (rx * B.vx + ry * B.vy) / sp;                     // (how far ahead of it they are, along its path)
  if (along <= 0) return 9;
  const miss = Math.abs(rx * B.vy - ry * B.vx) / sp, reach = HB.r + 26;
  const homing = B.target === f || (B.string && B.string.by === f && B.string.t >= HB.stringOut);
  if (!homing && miss > reach + 10) return 9;                    // (it's going to miss them)
  return Math.max(0, d - reach) / sp;
}
function hbCpuInput(f) {
  const inp = emptyInput(), B = hb.ball, ai = f.hbAi || (f.hbAi = { wander: 0, goal: null, plan: null, armed: true, rel: 0, hide: null });
  if (f.hbOut || f.respawnTimer > 0) return inp;
  const L = STAGE.x + 90, R = STAGE.x + STAGE.w - 90, lvl = (f.cpuLevel || 'AI NORMAL').slice(3), skill = HB_SKILL[lvl] ?? 0.62;
  if (ai.rel > 0) { ai.rel -= STEP; inp.blockHeld = !!ai.hold; if (ai.down) inp.down = true; return inp; }   // (holding it through the moment it arrives)
  const others = hbPlayers().filter(o => o !== f);
  // ---- DEFENCE: anything about to touch them ----
  if (B && !(B.graceT > 0 && B.grace === f)) {
    const tti = hbThreat(f, B);
    if (tti > 0.6) ai.armed = true;                               // (a fresh approach: decide again)
    if (ai.armed && tti < 0.45) {
      ai.armed = false;
      const sp = clamp((B.speed - HB.speed0) / (HB.cap - HB.speed0), 0, 1), good = skill * (1 - 0.35 * sp), r = Math.random();
      const canPaddle = f.ground && sp < 0.65 && (B.chain || 0) < 2 + Math.floor(skill * 4);
      ai.plan = r < good ? (canPaddle && Math.random() < 0.45 * skill ? 'paddle' : 'parry') : r < good + (1 - good) * 0.45 ? 'dodge' : 'late';
      ai.lead = ai.plan === 'paddle' ? 0.1 + Math.random() * 0.03 : 0.035 + Math.random() * 0.04;
    }
    if (tti < 0.6 && !f.action && f.ground) f.face = Math.sign(B.x - f.x) || f.face;
    if (ai.plan && tti < ai.lead) {
      if (ai.plan === 'paddle') { f.face = Math.sign(B.x - f.x) || f.face; inp.atkTap = inp.atkHeld = true; }
      else if (ai.plan === 'parry' || (ai.plan === 'dodge' && !f.ground)) { inp.blockTap = inp.blockHeld = true; ai.rel = 0.1; ai.hold = true; ai.down = false; }
      else if (ai.plan === 'dodge') { inp.blockTap = inp.blockHeld = true; inp.down = true; inp.dirTap = true; ai.rel = 0.15; ai.hold = true; ai.down = true; }
      else if (tti < ai.lead * 0.3) { inp.blockTap = inp.blockHeld = true; ai.rel = 0.3; ai.hold = true; ai.down = false; }   // (too late - a held block)
      if (ai.plan !== 'late' || tti < ai.lead * 0.3) ai.plan = null;
      return inp;
    }
    if (tti < 0.25) return inp;                                   // (set: wait for it)
  }
  // ---- SPACING / SPICY ----
  ai.wander -= STEP;
  const chased = B && B.target === f && !B.string;
  if (chased && ai.hide === null) ai.hide = others.length > 0 && Math.random() < skill * 0.6;   // (once per chase: the good ones go and hide behind someone)
  if (!chased) ai.hide = null;
  let gx;
  if (ai.hide && others.length) {
    let best = null, bd = 1e9;
    for (const o of others) { const d = Math.abs(o.x - f.x); if (d < bd && o.ground) { bd = d; best = o; } }
    gx = best ? clamp(best.x + (Math.sign(best.x - B.x) || 1) * 85, L, R) : f.x;
  } else {
    if (ai.wander <= 0 || ai.goal === null) {                     // somewhere AWAY from everyone (and the ball)
      ai.wander = 0.5 + Math.random() * 0.8;
      let best = f.x, bs = -1;
      for (let k = 0; k <= 10; k++) {
        const x = L + (R - L) * k / 10;
        let sc = Math.min(1e4, ...others.map(o => Math.abs(o.x - x)));
        if (B) sc = Math.min(sc, Math.abs(B.x - x) * 1.3);
        sc -= Math.abs(x - f.x) * 0.15;                            // (no need to cross the whole stage for it)
        if (sc > bs) { bs = sc; best = x; }
      }
      ai.goal = best;
    }
    gx = ai.goal;
  }
  if (Math.abs(gx - f.x) > 24) inp.dir = Math.sign(gx - f.x);
  if (f.ground && others.some(o => Math.abs(o.x - f.x) < 50 && Math.abs(o.y - f.y) < 60) && Math.random() < 0.05) inp.jumpTap = inp.jumpHeld = true;   // (hop over someone in the way)
  if (f.x < STAGE.x + 20 || f.x > STAGE.x + STAGE.w - 20) { inp.dir = Math.sign(STAGE.x + STAGE.w / 2 - f.x); if (!f.ground && f.vy > 0 && Math.random() < 0.2) inp.jumpTap = inp.jumpHeld = true; }   // (back to the stage)
  return inp;
}
function inputFor(f) {
  if (hb && hb.active && hbParty() && f.controller === 'dummy' && !f.minion) return hbCpuInput(f);   // (HUNTER BALL party / watch CPUs)
  if (f.controller === 'net') return netInputFor(f);       // online: this tick's inputs from both players (net.js)
  if (f.controller === 'mirror') return mirrorInput(f);           // (Colby's MIRROR: his own inputs, left and right flipped)
  if (f.controller === 'scyClone') return scyCloneInput(f);       // (Colby's SCYTHE CLONE)
  if (f.controller === 'minion') return f.strikeClone ? emptyInput() : minionInput(f);   // (strike clones just do their one hit)
  if (f.controller === 'keyboard') return keyboardInput(f.binds || bindings);                 // (each player's own preset)
  if (f.controller && f.controller.startsWith('pad')) return padInput(+f.controller.slice(3), f.binds || bindings);
  return dummyInput(f);
}
const DUMMY_MODES = ['AI NORMAL', 'AI HARD', 'AI MASTER', 'AI IMPOSSIBLE', 'AI EASY', 'STAND', 'SHIELD', 'JUMP', 'DODGE'];
let dummyMode = 0;
function dummyInput(f) {
  const mode = f.cpuLevel || DUMMY_MODES[dummyMode];      // each CPU can have its own level (set on the select screen)
  if (mode.startsWith('AI')) return aiInput(f, mode.slice(3));
  const inp = emptyInput();
  const p1 = fighters[0];
  if (!f.action && f.ground && f.halo <= 0) f.face = p1.x > f.x ? 1 : -1;
  if (mode === 'SHIELD') inp.blockHeld = true;
  if (mode === 'JUMP' && f.ground && !f.action && Math.random() < 0.01) { inp.jumpTap = inp.jumpHeld = true; }
  if (mode === 'DODGE') {
    const pa = p1.action;
    const threat = (pa && pa.type === 'attack' && pa.phase !== 'end' && Math.abs(p1.x - f.x) < 160) ||
                   projectiles.some(s => s.owner !== f && Math.hypot(s.x - f.x, s.y - (f.y - 40)) < 140);
    if (threat && Math.random() < 0.2) {
      inp.blockTap = inp.blockHeld = true;
      if (f.ground) { inp.down = true; inp.dirTap = true; }
    }
  }
  return inp;
}

// =====================================================================
//  AI OPPONENT
//  The AI "presses buttons" just like a player: it fills in the same
//  input object the keyboard does. It re-thinks every `think` seconds
//  (slower = easier) and checks for danger/recovery every frame.
// =====================================================================
const AI_LEVELS = {
  // mash = button presses per second when grabbed (human-like)
  // sac = how often (per second, when it's set up) Colbalias goes for the GAZE-SWAP SACRIFICE - see aiSafety
  EASY:   { think: 0.38, defend: 0.12, aggro: 0.55, combo: 0.3,  mash: 2.5, sac: 0 },
  NORMAL: { think: 0.2,  defend: 0.4,  aggro: 0.75, combo: 0.7,  mash: 5, sac: 0.008 },
  HARD:   { think: 0.09, defend: 0.75, aggro: 0.92, combo: 0.97, mash: 8, sac: 0.02 },
  MASTER: { think: 0.05, defend: 0.9,  aggro: 0.96, combo: 1,    mash: 11, sac: 0.12 },   // reacts almost instantly
  IMPOSSIBLE: { think: 0.016, defend: 0.99, aggro: 1, combo: 1, mash: 18, precog: true, sac: 0.6 },   // reacts instantly - and READS you (see precog in aiInput)
  BOSS: { think: 0.008, defend: 1, aggro: 1, combo: 1, mash: 30, precog: true, sac: 1 },   // ARCADE BOSS COLBALIAS ONLY - whatever difficulty you picked: a cut above IMPOSSIBLE
  FERAL:  AI_FERAL,                                                              // Colbalias's shadow clones
};

// AIDEN's DARKEST LARIAT (neutral K) is ANTI-RANGED: shots, thrown weapons, the Flame Dragon / Tiger all pass straight
// through him while he spins. The CPU answers anything flying at him with it - a REFLEX (every frame, not just when it
// "thinks"), timed so he's already spinning when it gets there. One roll per shot; better CPUs nearly always do it.
const AIDEN_LARIAT_AI = { EASY: 0.3, NORMAL: 0.65, HARD: 0.85, MASTER: 0.95, IMPOSSIBLE: 1, FERAL: 0.5 };
// the soonest anything reaches him (seconds) - within `horizon` - and what it is
function aidenIncoming(f, horizon) {
  let best = null;
  const check = (s, x, y, vx, vy) => {
    if (s.owner === f || (s.owner && allies(s.owner, f))) return;
    const dx = f.x - x, dy = f.y - 50 - y, sp = Math.hypot(vx || 0, vy || 0); if (sp < 60) return;
    const along = (dx * vx + dy * vy) / sp; if (along <= 0) return;                 // (moving away)
    const miss = Math.abs(dx * vy - dy * vx) / sp; if (miss > 90) return;            // (won't come near him)
    const tti = Math.max(0, along - 40) / sp;
    if (tti <= horizon && (!best || tti < best.tti)) best = { s, tti };
  };
  for (const s of projectiles) {
    if (s.kind === 'beam') continue;                                                 // (a beam lasts longer than the spin)
    if (s.kind === 'dragon') { if (s.state === 'fly') check(s, s.x, s.y, Math.cos(s.dir) * FLAME_DRAGON.speed, Math.sin(s.dir) * FLAME_DRAGON.speed); continue; }
    check(s, s.x, s.y, s.vx, s.vy);
  }
  for (const s of scythes) if (s.state === 'fly') check(s, s.x, s.y, s.vx, s.vy);
  return best;
}
// ---- the CPU fetching its thrown weapon, wherever it landed (other floors of the skyscraper, a platform...) ----
const fetchTarget = f => scythes.find(q => (q.owner === f || q.weapon === nativeWeapon(f) || f.char === 'COLTEN') && q.state === 'stuck');   // (their own, wherever it ended up)
// the floor something at (x, y) is resting on: the highest surface at or just under it
function surfaceUnder(x, y) {
  let best = STAGE.y;
  for (const pl of PLATFORMS) if (x > pl.x - 6 && x < pl.x + pl.w + 6 && pl.y >= y - 34 && pl.y < best) best = pl.y;
  return best;
}
function aiFetchWeapon(f, ai) {
  if (!ai.fetchOn) return;
  const s = f.noScythe ? fetchTarget(f) : null;
  if (!s) { ai.fetchOn = false; return; }
  if (f.action && f.action.type !== 'land') return;
  const dx = s.x - f.x, sf = surfaceUnder(s.x, s.y), toward = Math.abs(dx) > 10 ? Math.sign(dx) : 0;
  ai.up = false; ai.down = false;
  if (Math.hypot(dx, s.y - (f.y - 20)) < SCYTHE_THROW.pickup * 0.8) { ai.tapSpc = true; ai.dir = 0; return; }   // there: pick it up
  if (f.ground) {
    if (Math.abs(sf - f.y) < 24) { ai.dir = toward; return; }                 // same floor: walk to it
    if (sf > f.y + 24) {                                                      // it's BELOW: drop through this floor...
      if (f.onPlatform && !f.onPlatform.solid) { ai.down = true; ai.tapDown = true; ai.dir = Math.abs(dx) > 60 ? Math.sign(dx) : 0; }
      else ai.dir = Math.sign(dx) || f.face;                                  // (...or walk off the edge of a solid one, toward it)
      return;
    }
    // it's ABOVE: the next floor up on the way there - get under it, then jump
    const next = PLATFORMS.filter(pl => pl.y < f.y - 10 && pl.y >= sf - 1).sort((a, b) => b.y - a.y)[0];
    if (next && (f.x < next.x + 20 || f.x > next.x + next.w - 20)) { ai.dir = Math.sign(clamp(s.x, next.x + 40, next.x + next.w - 40) - f.x); return; }
    ai.dir = 0; ai.tapJump = true; ai.jumpHold = 0.3; return;
  }
  // in the air on the way
  if (sf > f.y + 24) { ai.down = true; ai.dir = Math.abs(dx) > 60 ? Math.sign(dx) : 0; return; }   // falling to it: straight through the floors between
  if (sf < f.y - 12) {                                                        // still under its floor: keep rising (double jump at the top)
    ai.dir = Math.abs(dx) > 160 ? Math.sign(dx) : 0;
    if (f.vy > -120 && (f.airJumps || 0) > 0) { ai.tapJump = true; ai.jumpHold = 0.3; }
    return;
  }
  ai.dir = toward;                                                            // up level with it: drift over and land
}
// ---- COLBY's TIME STOP (CPU): with the TIME meter full and them in reach, he stops time... and then goes to work on
// them while they're frozen: right up on them, chaining his heaviest hits (all the knockback's stored and lands at once
// when time resumes). Every frame, not just when it "thinks" - a frozen opponent is a free combo.
const TS_AI = { use: { EASY: 0.02, NORMAL: 0.08, HARD: 0.18, MASTER: 0.3, IMPOSSIBLE: 0.5, FERAL: 0.1 }, reach: 155,
                combo: [{ side: true }, { up: true }, { down: true }, { jab: true }, { side: true }, { up: true }],      // (with the scythe)
                bare: [{ jab: true }, { jab: true }, { jab: true }, { down: true }, { jab: true }, { jab: true }, { jab: true }, { jab: true }] };   // (bare-handed: the J kick string + the Inferno Axe Kick - neutral K is Jajanken now)
function aiTimeStop(f, ai, o, level) {
  if (!f.look || !f.look.timeStop || f.minion || !o) return;
  const oa = o.action, mine = oa && oa.type === 'timeStop' && !oa.bind && !oa.hell;
  const free = !f.action || f.action.type === 'land' || (f.action.type === 'attack' && f.action.phase === 'end' && f.action.hit.size > 0);
  if (mine) {                                                       // THEY'RE FROZEN: go to work
    ai.fetchOn = false;
    const left = oa.dur - oa.t, dx = o.x - f.x, adx = Math.abs(dx), dir = Math.sign(dx) || f.face;
    if (left < 0.12) return;                                       // (time's about to resume - let the last one land)
    if (adx > 62 || Math.abs(o.y - f.y) > 90) {                    // get right up on them
      ai.dir = dir; ai.up = ai.down = false; ai.block = false; ai.tapAtk = ai.tapSpc = ai.tapGrab = false;
      if (o.y < f.y - 90 && f.ground) { ai.tapJump = true; ai.jumpHold = 0.2; }
      return;
    }
    if (!free) { ai.dir = 0; return; }
    if (f.face !== dir && f.ground && !f.action) { ai.dir = dir; return; }   // (turn to face them)
    const list = f.noScythe ? TS_AI.bare : TS_AI.combo, q = list[(ai.tsStep = ((ai.tsStep || 0) + 1)) % list.length];
    ai.up = !!q.up; ai.down = !!q.down; ai.dir = q.side ? dir : 0; ai.block = false;
    if (!f.ground) { ai.up = !!q.up; ai.down = false; }            // (in the air: his airs)
    if (q.k) { ai.up = ai.down = false; ai.dir = 0; ai.tapSpc = true; ai.tapAtk = ai.tapGrab = false; }   // (neutral K: the punch string)
    else { ai.tapAtk = true; ai.tapSpc = ai.tapGrab = false; }
    return;
  }
  // FULL METER: stop time when they're in reach of the aura
  if ((f.timeMeter || 0) >= 100 && (f.tsCD || 0) <= 0 && free &&
      Math.hypot(o.x - f.x, o.y - f.y) < TS_AI.reach && o.respawnTimer <= 0 && !isIntangible(o) && !(oa && oa.type === 'timeStop') &&
      Math.random() < (TS_AI.use[level] ?? 0.04)) {
    ai.down = true; ai.up = false; ai.dir = 0; ai.tapSpc = true; ai.tapAtk = ai.tapGrab = false; ai.tsStep = 0;
  }
}
// ---- HAILIE's PORTALS (CPU) - she plays AROUND them, all the time. Down K always sends her to an end - the only one, or the
// NEWER of two - and leaves an end where she's standing. So she reads where it'd take her before she presses it:
//   ANCHOR   - no portal out: plant one (anywhere safe on the stage) - she's almost never without one
//   RECOVERY - knocked off the stage with a safe end on it: portal straight back
//   AMBUSH   - someone's by the end it'd take her to, and she's away from them: pop out next to them and HIT them
//   COMBO    - she's just launched someone and they're flying toward / past the far end: through it, and keep the combo going
//   CHASE    - they're far away, and the end is near them: through it, straight to them
//   ESCAPE   - hurt, with someone on top of her: portal away to an end far from them
// (+ her THROWS: with a portal out she goes for the PORTAL LOOP (down) or the PORTAL HURL (side) - see chooseThrow)
const H_PORTAL_AI = { anchor: { EASY: 0.01, NORMAL: 0.035, HARD: 0.07, MASTER: 0.1, IMPOSSIBLE: 0.14, FERAL: 0.03 },
                      use: { EASY: 0.3, NORMAL: 0.6, HARD: 0.85, MASTER: 0.95, IMPOSSIBLE: 1, FERAL: 0.5 } };
const portalSafe = p => !!p && p.x > STAGE.x + 30 && p.x < STAGE.x + STAGE.w - 30 && p.y <= STAGE.y + 2 && p.y > BLAST.top + 200;
function portalDest(f) { const P = f.hPortal; if (!P) return null; if (!P.b) return P.a; return (P.a.t || 0) > (P.b.t || 0) ? P.a : P.b; }
function aiHailiePortals(f, ai, o, level) {
  if (f.char !== 'HAILIE' || f.minion || f.respawnTimer > 0) return;
  ai.hpCD = Math.max(0, (ai.hpCD || 0) - STEP);
  const a = f.action;
  if ((ai.ambushT = Math.max(0, (ai.ambushT || 0) - STEP)) > 0 && o && (!a || a.type === 'land')) {   // just popped out by them: HIT them
    const dx = o.x - f.x, dy = o.y - f.y;
    if (Math.abs(dx) < 130 && Math.abs(dy) < 120) {
      f.face = Math.sign(dx) || f.face; ai.dir = Math.sign(dx) || f.face; ai.down = false; ai.tapSpc = ai.tapGrab = false;
      ai.up = dy < -60;                                          // (they're above her: an up attack to carry the combo on up)
      if (dy < -60 && f.ground) { ai.tapJump = true; ai.jumpHold = 0.15; }
      ai.tapAtk = true; ai.ambushT = 0; return;
    }
  }
  if (ai.hpCD > 0 || (a && a.type !== 'land') || (f.portalCD || 0) > 0) return;
  const P = f.hPortal, D = portalDest(f), use = H_PORTAL_AI.use[level] ?? 0.6;
  const press = (ambush) => { ai.down = true; ai.up = false; ai.dir = 0; ai.tapSpc = true; ai.tapAtk = ai.tapGrab = ai.tapBlock = false; ai.tapJump = false; ai.hpCD = 0.45; if (ambush) ai.ambushT = 0.7; };
  const offStage = !f.ground && (f.x < STAGE.x || f.x > STAGE.x + STAGE.w || f.y > STAGE.y + 5);
  // RECOVERY: off the stage, and the portal would take her somewhere safe on it
  if (offStage) {
    if (D && portalSafe(D) && (f.y > STAGE.y - 40 || Math.abs(f.x - D.x) > 300) && Math.random() < use) press();
    return;
  }
  const od = o ? Math.hypot(o.x - f.x, o.y - f.y) : 999;
  // ANCHOR: nothing out - plant one (anywhere safe, with nobody right on top of her)
  if (!P && portalSafe(f) && od > 150 && Math.random() < (H_PORTAL_AI.anchor[level] ?? 0.035)) { press(); return; }   // (on the ground or in the air over the stage)
  if (!D || !portalSafe(D) || !o || o.respawnTimer > 0 || isIntangible(o)) return;
  const oNear = Math.hypot(o.x - D.x, o.y - D.y), oa = o.action;
  // COMBO: they're flying (just launched) toward or past the end she'd come out of - through it, after them
  if (oa && oa.type === 'hitstun' && od > 130) {
    const px = o.x + (o.vx || 0) * 0.25, py = o.y + (o.vy || 0) * 0.25;
    if (Math.hypot(px - D.x, py - D.y) < 260 && Math.random() < use * 0.5) { press(true); return; }
  }
  // AMBUSH: they're right by the end she'd come out of - and she's away from them (this is also the second half of the
  // MIXUP below: she comes straight back out right beside / behind them)
  if (oNear < 200 && od > 160 && Math.random() < use * 0.35) { press(true); return; }
  // MIXUP: in close, with the end well away - vanish through it. That leaves the NEW end right by them... and then she
  // comes straight back out of it (the AMBUSH above) - beside them, behind them, as they turn to find her
  if (od < 200 && oNear > 320 && portalSafe(f) && Math.random() < use * 0.035) { press(); return; }   // (ground or air - wherever the brawl is)
  // CHASE: they're way over there - and the end is near them
  if (od > 480 && oNear < 300 && Math.random() < use * 0.08) { press(true); return; }
  // ESCAPE: hurt and they're on top of her - out through an end far from them
  if (f.damage > 90 && od < 130 && oNear > 380 && Math.random() < use * 0.08) { press(); return; }
}
// ---- HAILIE's INCORPOREAL FORM (CPU) - double-tap block: 4s where nothing touches her; attacking pulls her back in. She
// uses it to SET UP combos: an attack (or shot) about to land on her = phase out so it whiffs straight through her, slip
// round BEHIND them while they're stuck in it... and the moment they're open (in their endlag, stunned, facing away) she
// attacks - out of the form and into a combo. Now and then she phases just to walk in through their pressure.
const H_PHASE_AI = { react: { EASY: 0.15, NORMAL: 0.4, HARD: 0.65, MASTER: 0.85, IMPOSSIBLE: 1, FERAL: 0.3 }, cd: 3.5 };
function aiHailiePhase(f, ai, o, level) {
  if (f.char !== 'HAILIE' || f.minion || f.respawnTimer > 0 || !o) return;
  ai.phCD = Math.max(0, (ai.phCD || 0) - STEP);
  if (ai.phTap2 > 0) { if (--ai.phTap2 === 0) { ai.tapBlock = true; ai.block = false; ai.dir = 0; ai.up = ai.down = false; ai.tapAtk = ai.tapSpc = false; } else { ai.tapBlock = false; } return; }   // (the second tap)
  const a = f.action, free = !a || a.type === 'land' || a.type === 'spot';
  const oa = o.action, dx = o.x - f.x, adx = Math.abs(dx), dy = o.y - f.y;
  if (f.phaseT > 0) {                                              // PHASED: get behind them, then strike when they're open
    ai.tapBlock = false; ai.block = false;                         // (a block tap would pull her back in early)
    if (f.phaseT < 0.25) return;
    const behindX = o.x - (o.face || 1) * 46, open = oa && ((oa.type === 'attack' && (oa.phase === 'end' || oa.phase === 'active')) || ['hitstun', 'dizzy', 'parried', 'land', 'grab'].includes(oa.type));
    const facingAway = Math.sign(f.x - o.x) === -(o.face || 1);
    if (adx < 95 && Math.abs(dy) < 80 && free && (open || (facingAway && adx < 70))) {
      f.face = Math.sign(dx) || f.face; ai.dir = Math.sign(dx) || f.face; ai.up = ai.down = false; ai.tapAtk = true; ai.tapSpc = ai.tapGrab = false;   // STRIKE (out of the form)
      return;
    }
    ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.up = ai.down = false;
    ai.dir = Math.abs(behindX - f.x) > 12 ? Math.sign(behindX - f.x) : 0;   // slip round behind them
    if (dy < -70 && f.ground && Math.random() < 0.05) { ai.tapJump = true; ai.jumpHold = 0.25; }
    return;
  }
  if (ai.phCD > 0 || !free) return;
  // something's about to land on her: an attack starting up right next to her, or a shot arriving
  const meleeSoon = oa && oa.type === 'attack' && oa.phase === 'startup' && adx < 150 && Math.abs(dy) < 120 && oa.move.hitboxes && oa.move.hitboxes.length &&
                    (oa.move.startup * (oa.startupMul || 1) - oa.t) < 0.12;
  const shotSoon = projectiles.some(q => q.owner !== f && !(q.owner && allies(q.owner, f)) && q.kind !== 'beam' && Math.hypot(q.x - f.x, q.y - (f.y - 50)) < 160 &&
                    ((f.x - q.x) * (q.vx || 0) + (f.y - 50 - q.y) * (q.vy || 0)) > 0);
  const walkIn = adx > 140 && adx < 320 && Math.abs(dy) < 60 && oa && oa.type === 'attack' && Math.random() < 0.004;
  if ((meleeSoon || shotSoon) && (oa ? oa.phaseRoll !== f : true)) { if (oa) oa.phaseRoll = f; if (Math.random() >= (H_PHASE_AI.react[level] ?? 0.4)) return; }
  else if (!walkIn) return;
  ai.tapBlock = true; ai.block = false; ai.dir = 0; ai.up = ai.down = false; ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.phTap2 = 3; ai.phCD = H_PHASE_AI.cd;   // double-tap block
}
// ---- THE CPU KNOWS ITS OWN COMEBACK. Every character's comeback has its own rules (these mirror the KO code in
// 10-actions-physics): which stocks it's live on, how much meter it takes, whether it's been used. A CPU plays round it:
//   HOLD  - while its comeback is live it doesn't spend that meter (no transforming / meter ultimates): on a stock with no
//           later chance it holds all the time; where there IS a later chance (Colby / Hailie / Flame King - any stock)
//           it holds once it's in KO range (AI_CB.holdAt%). (Transformed, they don't GAIN meter either - so going
//           Super at high % throws the comeback away twice over.)
//   ARMED - comeback ready (meter there, right stock) and in KO range: nothing to lose - it fights all-out (see aiInput)
//   LANCE - can CHARGE his ki for it: on a comeback stock and short of a full meter, he charges whenever he's got room
//   HUNTER - his is RAGE (fills by itself at Legendary - faster hurt or near Lance): no meter to hold, just ARMED
const AI_CB = {
  holdAt: 70, armedAt: 100,
  COLBY:     { used: f => f.lotusUsed, any: true },             // PRIMARY LOTUS - ANY stock, full meter
  HAILIE:    { used: f => f.hcbUsed, any: true },               // portal + full Rasengan - ANY stock
  FLAMEKING: { used: f => f.fsUsed, any: true },                // FALLING SUN - ANY stock
  COLTEN:    { used: f => f.sunCbUsed },                         // THE SUN - last stock
  SEVON:     { used: f => f.mzUsed },                            // MEGAZORD - last stock
  OLDMAN:    { used: f => f.omCbUsed },                          // MAX POWER KAMEHAMEHA - last stock
  COLBALIAS: { used: f => f.madCbUsed, need: ULT_MAX / 2 },      // THE ENDLESS ARMY - last stock, ONE bar is enough
  AIDEN:     { used: f => f.heelCbUsed, two: true },             // CAGE MATCH - either of his last TWO stocks
  LANCE:     { used: f => f.sgUsed, lance: true },               // SUPER SAIYAN GOD - his SECOND or LAST stock
  HUNTER:    { used: () => false, rage: true },                  // LEGENDARY 3 - either of his last TWO stocks: a full ult meter (any form), or Legendary with full RAGE
};
// is their comeback LIVE right now (would it fire if they were knocked out this second, meter aside)? and is there
// still a later stock it could come on?
function aiCbLive(f) {
  const R = AI_CB[f.char];
  if (!R || f.minion || ultBallMode() || R.used(f)) return null;
  const inf = !isFinite(f.stocks), last = f.stocks === 1;
  if (R.rage) return f.stocks <= 2 && (f.hForm || 0) < 3 ? { later: !last } : null;
  if (R.any) return { later: inf || !last };
  if (R.two) return inf || f.stocks <= 2 ? { later: !inf && f.stocks === 2 } : null;
  if (R.lance) { const st0 = gameOptions.stocks > 0 ? gameOptions.stocks : Infinity; return inf || !isFinite(st0) || last || f.stocks === st0 - 1 ? { later: !inf && !last } : null; }
  return last ? { later: false } : null;
}
// HOLD: don't spend the meter its comeback needs
function aiCbHold(f) {
  const C = aiCbLive(f); if (!C || (AI_CB[f.char].rage && hL3Rage(f))) return false;   // (Hunter with his RAGE full: that pays for it, the ult meter's free to use)
  return !C.later || (f.damage || 0) >= AI_CB.holdAt;
}
// ARMED: the comeback would fire if they went out right now - and they're in KO range
function aiCbArmed(f) {
  const C = aiCbLive(f); if (!C || (f.damage || 0) < AI_CB.armedAt) return false;
  return AI_CB[f.char].rage ? hL3Ready(f) : !f.transformed && (f.ult || 0) >= (AI_CB[f.char].need || ULT_MAX);
}
// ---- Z VANISHING THROUGH A TRANSFORMATION (CPU). Rooted in a transformation cutscene a Z vanish blinks them 260px (see
// tfVanish). They use it two ways:
//   PROTECT - an attack about to land, or a shot coming: blink away from it
//   ATTACK  - their transformation is about to BLAST the area round them (Hunter's aura burst / Legendary 3 pillar and
//             burst) and the enemy's just out of its reach: blink right next to them so it catches them
const TFV_AI = { use: { EASY: 0.2, NORMAL: 0.5, HARD: 0.8, MASTER: 0.95, IMPOSSIBLE: 1, FERAL: 0.4 }, cd: 0.6 };
function tfAoE(f) {                                               // the blast their transformation is about to set off round them (or null)
  const a = f.action; if (!a || a.type !== 'hL3Cut') return null;
  const T = a.songT || 0, k = hScale(f) / HS;
  if (a.l2) return H_L2_CUT.len - T < 1.5 ? { r: H_L2_CUT.auraR * k * 0.8 } : null;
  const C = H_L3_CUT;
  if ((T > C.pillar[0] - 1 && T < C.pillar[1] - 0.4)) return { r: 150 * k * 0.8, column: true };   // (the pillar: a column, any height)
  if (C.len - T < 1.5) return { r: 220 * k * 0.8 };
  return null;
}
// CPU vs AIDEN'S PIRATE SHIP SLAM: anyone under where it'll land reads it once - PERFECT BLOCK it (shield thrown up just
// before it lands - shipImpact then rolls whether they timed it), JUMP clear of it, or... get caught. Shut in his cage,
// jumping won't help - so it's the shield or nothing.
const SHIP_AI = { parry: { EASY: 0.2, NORMAL: 0.45, HARD: 0.7, MASTER: 0.85, IMPOSSIBLE: 1, BOSS: 1, FERAL: 0.1 },
                  jump:  { EASY: 0.35, NORMAL: 0.6, HARD: 0.85, MASTER: 0.95, IMPOSSIBLE: 1, BOSS: 1, FERAL: 0.4 } };
function aiShipParry(f, ai, level) {
  if (f.minion || f.respawnTimer > 0) return;
  const h = fighters.find(q => q !== f && !allies(f, q) && q.action && q.action.type === 'shipUlt');
  if (!h) return;
  const a = h.action, d = a.dir, tti = SHIP.slamEnd - a.t;
  if (tti <= -0.05 || a.t < SHIP.pullEnd) return;
  const caged = !!(cage && cage.owner === h && cage.members.includes(f));
  const x0 = Math.min(a.x - d * 40, a.x + d * (SHIP.L + 60)), x1 = Math.max(a.x - d * 40, a.x + d * (SHIP.L + 60));
  if (!caged && (f.x < x0 - 30 || f.x > x1 + 30)) return;
  if (a.aiPlan === undefined) a.aiPlan = new Map();
  let plan = a.aiPlan.get(f);
  if (!plan) {                                                   // (decided once per slam)
    const r = Math.random(), pp = SHIP_AI.parry[level] ?? 0.45;
    plan = r < pp ? { kind: 'parry', at: 0.1 + Math.random() * 0.14 }
         : (!caged && Math.random() < (SHIP_AI.jump[level] ?? 0.6)) ? { kind: 'jump', at: 0.22 + Math.random() * 0.1 } : { kind: 'none' };
    a.aiPlan.set(f, plan);
  }
  const act = f.action, free = !act || ['land', 'shield'].includes(act.type) || f.shielding;
  if (plan.kind === 'parry' && (f.ground || f.y >= STAGE.y - 120)) {   // (on the floor - or about to land on it)
    ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapJump = false; ai.dir = 0; ai.up = ai.down = false; ai.jumpHold = 0; ai.holdBtn = null;   // stand still...
    if (tti <= plan.at) { ai.block = true; ai.tapBlock = !f.shielding; }   // ...SHIELD UP just as it comes down (held: it rises the instant any landing lag ends)
    else { ai.block = false; ai.tapBlock = false; }                        // (wait for it...)
  } else if (plan.kind === 'jump' && f.ground && tti <= plan.at && free) {
    ai.tapJump = true; ai.jumpHold = 0.3; ai.block = false; ai.tapBlock = false;
  }
}
// COLBALIAS'S METEORS (his comeback) coming: on the stage, get to the MIDDLE and be as HIGH as you can when they meet
// there (already off the stage, below it: stay there). The worse the CPU, the more often it just doesn't see it coming.
function aiDodgeMeteors(f, ai, level) {
  const M = madMeteors.find(m => !m.boom && m.owner !== f && !allies(m.owner, f) && !m.hit.has(f));
  if (!M || f.minion) return;
  if (!ai.metPlan || ai.metPlan.M !== M) ai.metPlan = { M, go: Math.random() < ({ EASY: 0.3, NORMAL: 0.6, HARD: 0.85, MASTER: 0.97, IMPOSSIBLE: 1, BOSS: 1 }[level] ?? 0.6) };
  if (!ai.metPlan.go) return;
  const L = stageDef.ring ? ringL() : stageL(), R = stageDef.ring ? ringR() : stageR();
  if ((f.x < L - 30 || f.x > R + 30) && f.y > STAGE.y - 40) return;   // (off the stage, below it: safe where it is)
  const mid = madMid(), tta = M.flyAt + MADCB.fly - M.t;          // (till they meet)
  ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapUlt = false; ai.flyTap = 0; ai.holdBtn = null; ai.block = false; ai.tapBlock = false; ai.down = false; ai.up = false;
  ai.dir = Math.abs(mid - f.x) > 30 ? Math.sign(mid - f.x) : 0;
  if (tta > 1.1) { if (!f.ground && f.y < STAGE.y - 40 && Math.abs(mid - f.x) < 200) ai.tapJump = false; return; }   // (in the middle: wait on the floor for it)
  if (f.ground && tta < 0.95) { ai.tapJump = true; ai.jumpHold = 0.5; }          // up as they close in - and a second jump at the top of it,
  else if (!f.ground && tta < 0.62 && f.vy > -120 && (f.airJumps || 0) > 0) { ai.tapJump = true; ai.jumpHold = 0.5; }   // so they're at their highest as they meet
}
function aiTfVanish(f, ai, o, level) {
  if (ninthSummon(f) && !f.minion && o && o.respawnTimer <= 0) {   // SEVON'S NINTH FORM: blink in closer to them while he breathes in
    ai.tfvCD = Math.max(0, (ai.tfvCD || 0) - STEP);
    const dx = o.x - f.x, dy = o.y - f.y;
    if (!ai.tfvCD && canAirDodge(f) && Math.abs(dx) > 420 && f.action.songT > 2 && Math.random() < STEP * 1.5) {
      ai.tapBlock = true; ai.block = false; ai.dir = Math.sign(dx) || f.face; ai.up = dy < -150; ai.down = false; ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.tfvCD = 1.5;
    }
    return;
  }
  if (!rootedTf(f) || f.minion || !o || o.respawnTimer > 0) return;
  ai.tfvCD = Math.max(0, (ai.tfvCD || 0) - STEP);
  if (ai.tfvCD > 0 || !canAirDodge(f)) return;
  const use = TFV_AI.use[level] ?? 0.5, oa = o.action, dx = o.x - f.x, dy = o.y - f.y, adx = Math.abs(dx);
  const vanish = (dir, up, down) => { ai.tapBlock = true; ai.block = false; ai.dir = dir; ai.up = !!up; ai.down = !!down; ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.tfvCD = TFV_AI.cd; };
  // PROTECT: their attack's about to land / a shot's coming in
  const melee = oa && oa.type === 'attack' && oa.phase !== 'end' && adx < 170 && Math.abs(dy) < 150 && oa.move && oa.move.hitboxes && oa.move.hitboxes.length;
  const shot = aidenIncoming(f, 0.35);
  if (melee || shot) {
    const key = melee ? oa : shot.s;
    if (key.tfvRoll !== f) { key.tfvRoll = f; if (Math.random() < use) {
      if (melee) vanish(-(Math.sign(dx) || f.face), false, false);          // a swing: blink AWAY from them
      else { const flat = Math.abs(shot.s.vy || 0) < Math.abs(shot.s.vx || 0); vanish(flat ? 0 : (Math.sign(f.x - shot.s.x) || f.face), flat, false); }   // a shot: up out of its line (or aside from a falling one)
      return; } }
  }
  // ATTACK: their blast is coming - get them inside it
  const aoe = tfAoE(f);
  if (aoe && !(oa && ['hitstun', 'grabbed', 'thrown'].includes(oa.type))) {
    const inside = aoe.column ? adx < aoe.r : Math.hypot(dx, dy) < aoe.r;
    if (!inside && adx < TF_VANISH + aoe.r && Math.random() < use * 0.25) vanish(Math.sign(dx) || f.face, !aoe.column && dy < -120, !aoe.column && dy > 120);
  }
}
function aidenLariatReflex(f, ai, level) {
  if (f.char !== 'AIDEN' || f.minion || (f.action && f.action.type !== 'land')) return;
  const M = AIDEN_MOVES.neutralRanged, inc = aidenIncoming(f, M.startup + 0.32);
  if (!inc || inc.tti < M.startup * 0.6) return;                                     // (too late to start it now)
  if (inc.s.aidenRoll === f) return;
  inc.s.aidenRoll = f;
  if (Math.random() < (AIDEN_LARIAT_AI[level] ?? 0.65)) { ai.tapAtk = ai.tapGrab = ai.tapBlock = false; ai.block = false; ai.up = ai.down = false; ai.dir = 0; ai.tapSpc = true; }
}
// CPU SEVON: knocked off below the ledge - ODM hook the nearest ledge, then reel up onto it
function aiSevonOdm(f, ai) {
  if (!f.look || !f.look.odm || f.minion || !odmLedgeSave(f) || sanctumZone(f) > 0) return;   // (SKY SANCTUM: down in the dungeon isn't off the stage)
  const a = f.action;
  if (a && a.type !== 'land') return;
  if (f.odmLedge || (!f.odmHook && Math.hypot((f.x < STAGE.x + STAGE.w / 2 ? STAGE.x : STAGE.x + STAGE.w) - f.x, STAGE.y - f.y) < ODM_LEDGE.reach - 40)) {
    ai.tapSpc = true; ai.tapAtk = false; ai.dir = 0; ai.up = ai.down = false;
  }
}
// CPU SEVON: THE ODM COMBO, played like he knows it - HOOK them from mid range (or to chase down someone he's just sent
// flying), REEL in once it sticks, then the LEVI SPIN while he's still flying in (a Z charge to spare), or a GRAB if
// they're turtling behind a shield. Out of Z charges he lets the reel carry him in and finishes it with aerials.
// (use: how keen he is on the hook / react: how fast he reels once it sticks / spin: how often he finishes it properly)
const SEVON_ODM_AI = { EASY: { use: 0.25, react: 0.4, spin: 0.45 }, NORMAL: { use: 0.5, react: 0.22, spin: 0.75 },
  HARD: { use: 0.75, react: 0.12, spin: 0.9 }, MASTER: { use: 0.9, react: 0.06, spin: 0.97 }, IMPOSSIBLE: { use: 1, react: 0.03, spin: 1 },
  BOSS: { use: 1, react: 0.03, spin: 1 }, FERAL: { use: 0.6, react: 0.15, spin: 0.6 } };
function aiSevonCombo(f, ai, o, level) {
  if (!f.look || !f.look.odm || f.minion || !o || o.respawnTimer > 0) return;
  if (odmLedgeSave(f) && sanctumZone(f) <= 0) return;           // (getting home comes first - aiSevonOdm)
  const S = SEVON_ODM_AI[level] || SEVON_ODM_AI.NORMAL, a = f.action, O = f.odm, t = O && O.t;
  const free = !a || a.type === 'land' || a.type === 'run';
  const press = (btn) => { ai.tapAtk = ai.tapGrab = ai.tapJump = ai.tapBlock = false; ai.block = false; ai.holdBtn = null;
    ai.dir = 0; ai.up = ai.down = false; if (btn === 'grab') ai.tapGrab = true; else ai.tapSpc = true; };
  const canSpin = () => f.odmPaid || canAirDodge(f);             // (the spin costs a Z charge - none left = it won't go)
  const finish = () => Math.random() < S.spin && canSpin() && !(t && t.shielding) ? 'spin' : 'grab';
  // 3) REELING IN: the spin (or the grab, once he's close)
  if (a && a.type === 'odmReel') {
    if (a.aiPlan === undefined) a.aiPlan = finish();
    const d = t ? Math.hypot(t.x - f.x, t.y - f.y) : 999;
    if (a.aiPlan === 'spin' && !canSpin()) a.aiPlan = 'grab';
    if (a.aiPlan === 'spin' && a.t >= 0.04) press('spc');
    else if (a.aiPlan === 'grab' && d < 105) press('grab');
    return;
  }
  if (a && a.type === 'odmSpin') return;                         // (spinning: let it play out)
  // 2) TETHERED: reel in (after a moment to react). Already reeled in and free = the spin now, if it's on
  if (t) {
    if (!O.reeled) {
      if (O.aiWait === undefined) O.aiWait = S.react * (0.6 + Math.random() * 0.8);
      if ((O.aiWait -= STEP) <= 0 && free) press('spc');
    } else if (free) {
      if (O.aiPlan === undefined) O.aiPlan = finish();
      if (O.aiPlan === 'spin' && canSpin()) press('spc');
      else { O.aiPlan = 'no'; if (ai.tapSpc && !ai.dir && !ai.up && !ai.down) ai.tapSpc = false; }   // (no stray neutral K = a spin that won't go: 'NO Z CHARGES')
    }
    return;
  }
  // 1) THE HOOK: from mid range, lined up near enough - or to chase someone he's just launched
  if (f.odmHook || f.odmLedge || !free) return;
  if ((ai.odmCD = (ai.odmCD || 0) - STEP) > 0) return;
  const dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy), launched = o.action && o.action.type === 'hitstun';
  const gas = f.ground || (f.odmGas ?? ODM_GAS.max) > 0;
  const hard = o.invuln > 0 || o.shielding || (o.action && o.action.type === 'dodge');
  if (!gas || hard || d > ODM.maxDist * 0.82 || d < 150 || Math.abs(dy) > 320) return;
  ai.odmCD = 0.5 + Math.random() * 0.7;                          // (one roll per half second or so)
  if (Math.random() < S.use * (launched ? 0.9 : 0.45)) { f.face = Math.sign(dx) || f.face; press('spc'); ai.odmCD = 1.4 + Math.random(); }
}
// (MASTER / IMPOSSIBLE: they know where Hailie's portals are - walking or drifting into an end they didn't mean to take, they
//  stop, back off it or hop over it. Most of the time - a Master still slips into one now and then.)
const AI_PORTAL_SKILL = { MASTER: 0.65, IMPOSSIBLE: 0.82, BOSS: 0.9 };   // (NOT immune - they still blunder in now and then, and get knocked through like anyone)
function aiAvoidPortals(f, inp, ai, level) {
  if (f.char === 'HAILIE' || f.respawnTimer > 0) return;                                // (Hailie uses her own on purpose)
  // AMBUSH: Hailie (or anyone) right by one end, and they're near the OTHER end - she can come straight out on top of them, or
  // send shots through. Don't stand there: back off it (most of the time - they still get caught now and then).
  for (const o of fighters) {
    const P = o.hPortal; if (!P || !P.b || allies(o, f)) continue;
    for (const [E, X] of [[P.a, P.b], [P.b, P.a]]) {
      const lurker = fighters.some(q => q !== f && !allies(q, f) && q.respawnTimer <= 0 && Math.hypot(q.x - E.x, q.y - E.y) < 160);
      const dX = Math.hypot(f.x - X.x, f.y - X.y);
      if (lurker && dX < 190 && !(f.action && f.action.type === 'attack')) {
        if (ai.ambushOk === undefined) ai.ambushOk = Math.random() < (level === 'MASTER' ? 0.75 : 0.9);
        if (ai.ambushOk) { const away = Math.sign(f.x - X.x) || f.face; if (safeDir(f, away) === away) inp.dir = away; }
        return;
      }
    }
  }
  ai.ambushOk = undefined;
  if ((f.portalCD || 0) > 0) return;                                                     // (just came out of one: it won't take them)
  let near = null, other = null, nd = 1e9;
  for (const o of fighters) {
    const P = o.hPortal; if (!P || !P.b) continue;
    for (const [E, X] of [[P.a, P.b], [P.b, P.a]]) {
      const lead = (inp.dir || Math.sign(f.vx) || 0) * 34;                              // (where they're heading, a moment ahead)
      const d = Math.hypot(f.x + lead - E.x, (f.y - 45) - (E.y - 50));
      if (d < H_PORTAL.r + 46 && d < nd) { nd = d; near = E; other = X; }
    }
  }
  if (!near) { ai.portalSkip = undefined; return; }
  if (ai.portalSkip === undefined) {                                                   // (decided once per brush with it)
    const tg = nearestFoe(f);                                                            // PLAYING AROUND IT: the other end's right by who they're after? TAKE it
    const shortcut = tg && Math.hypot(other.x - tg.x, other.y - tg.y) + 220 < Math.hypot(f.x - tg.x, f.y - tg.y) &&
                     other.x > STAGE.x - 40 && other.x < STAGE.x + STAGE.w + 40 && other.y <= STAGE.y + 10;   // (and it doesn't drop them off the stage)
    const deadly = other.x < STAGE.x - 20 || other.x > STAGE.x + STAGE.w + 20 || other.y > STAGE.y + 40;   // (the other end would drop them OFF the stage)
    ai.portalSkip = shortcut ? false : Math.random() < (deadly ? (level === 'MASTER' ? 0.97 : 1) : (AI_PORTAL_SKILL[level] || 0.65));
  }
  if (!ai.portalSkip) return;
  const away = Math.sign(f.x - near.x) || -(inp.dir || f.face);
  const above = (f.y - 45) < (near.y - 50) - (H_PORTAL.r + 14);                                // (high enough to pass right over it - the portal only takes them within r + 8)
  if (inp.dir && Math.sign(near.x - f.x) === inp.dir) {
    if (above) { /* clear of it: carry on over */ }
    else if (f.ground) { inp.jumpTap = true; inp.jumpHeld = true; inp.dir = 0; }                // walking into it: jump straight UP first...
    else if (f.vy < 0) { inp.dir = 0; inp.jumpHeld = true; }                                    // ...rising: wait till they're above it
    else if ((f.airJumps || 0) > 0 && !f.ground) { inp.jumpTap = true; inp.jumpHeld = true; inp.dir = 0; }   // falling short: the DOUBLE jump takes them over
    else inp.dir = away;                                                                         // falling at it: drift off
  } else if (nd < H_PORTAL.r + 30 && !above) inp.dir = away;                                      // in its way: step / drift off it
  inp.runHeld = false;
}
// COLTEN'S .50 CAL: every frame (the round is far too fast for the CPU's normal "something's close" check). It reads the LASER
// while he lines it up, then the round itself, works out when it arrives and whether it'd hit - and gets out of its line:
//   ground: DUCK under it (free) if it's high enough, otherwise a spot dodge right as it arrives
//   air: a Z VANISH right as it arrives; none left = a jump out of the line
// and it won't jump up into one that's going to miss. (react: how often each level does it / how long it takes to notice.)
const AI_SNIPER = { react: { EASY: 0.5, NORMAL: 0.8, HARD: 0.93, MASTER: 0.98 }, late: { EASY: 0.12, NORMAL: 0.07, HARD: 0.03, MASTER: 0.01 } };
function aiSniper(f, ai, level) {
  let eta = 9, line = 0, id = 0;
  const see = (t, y, key) => { if (t > -0.02 && t < eta) { eta = t; line = y; id = key; } };
  for (const q of projectiles) if (q.cFifty && q.owner !== f && !allies(q.owner, f) && (f.x - q.x) * q.vx > 0) see((Math.abs(f.x - q.x) - f.w / 2) / Math.abs(q.vx), q.y, q.shotId || 1);
  for (const c of fighters) {
    const a = c.action;
    if (c === f || allies(c, f) || !a || a.type !== 'attack' || a.move !== COLTEN_MOVES.sniper || a.phase !== 'startup' || (f.x - c.x) * c.face <= 0) continue;
    const sc = (c.look && c.look.scale) || 1, left = (a.move.startup * (a.startupMul || 1) - a.t) / tfStats(c).speed;
    see(Math.max(0, left) + Math.max(0, Math.abs(f.x - c.x) - 110 * sc) / SNIPER50.speed, c.y - 80 * sc + (c.ground ? 0 : c.vy * left), a.shotId || 1);
  }
  if (eta > 1) { ai.snFor = 0; return; }
  if (ai.snFor !== id) { ai.snFor = id; ai.snOk = Math.random() < (AI_SNIPER.react[level] ?? 1); ai.snWait = AI_SNIPER.late[level] || 0; }
  ai.snWait -= STEP;
  if (!ai.snOk || ai.snWait > 0) return;
  // where they'll be when it gets here
  const t = Math.max(0, eta), y = f.ground ? f.y : Math.min(f.y + f.vy * t + GRAVITY * t * t / 2, f.x > STAGE.x && f.x < STAGE.x + STAGE.w && f.y <= STAGE.y ? STAGE.y : 1e9);
  const hits = (feet, h) => line > feet - h - 16 && line < feet + 16;
  if (!hits(y, f.h)) { if (f.ground && line < f.y) ai.tapJump = false; return; }        // (it's going to miss: don't jump up into it)
  if (f.action && f.action.type !== 'land') { ai.holdBtn = null; return; }              // (mid-move: let go of any charge)
  ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapUlt = ai.tapJump = ai.tapBlock = ai.block = ai.run = false;
  ai.tapTaunt = 0; ai.holdBtn = null; ai.up = false;
  if (f.ground) {
    ai.dir = 0;
    if (!hits(f.y, f.h * CROUCH_HEIGHT)) ai.down = true;                                // DUCK
    else if (eta < 0.085) { ai.tapBlock = true; ai.down = true; }                       // SPOT DODGE, as it arrives
  } else if (canAirDodge(f)) {
    ai.down = false; if (eta < 0.085) { ai.tapBlock = true; ai.dir = 0; }               // Z VANISH, as it arrives
  } else { ai.down = false; if (f.airJumps > 0) { ai.tapJump = true; ai.jumpHold = 0.3; } }
}
// ---- CPUs ON THE FLAT STAGES (CHECKER HILLS, TIME CHAMBER, WRESTLING RING) ----
// There's no ledge: the floor just carries on past the KO lines. So the LAST thing a CPU does every frame is check where it's
// headed (how far out it already is + how fast it's going): it turns back, jumps / Z vanishes back in, and doesn't start
// anything that faces or carries it out. cpuEdgeStop is the backstop: its OWN moves (a dash, a throw, an ultimate...) skid to
// a stop short of the line. Being HIT out there is different: nothing stops that.
const FLAT_AI = { turn: 420, attack: 640, close: 330, air: 300, line: 110 };
function aiStayIn(f, ai) {
  const mid = (BLAST.left + BLAST.right) / 2, out = f.x > mid ? 1 : -1;
  const a = f.action, room = (out > 0 ? BLAST.right - f.x : f.x - BLAST.left) - Math.max(0, f.vx * out) * (f.ground ? 0.2 : 0.4);
  if (a && ['hitstun', 'dizzy'].includes(a.type)) { if (room < 900) ai.dir = -out; return; }   // (being sent out there: drift back in)
  if (room < FLAT_AI.attack && (ai.tapAtk || ai.tapSpc || ai.tapGrab || ai.flyTap)) {
    const way = ai.flyTap || ai.dir || f.face, o = nearestFoe(f);
    const there = room > FLAT_AI.close && o && (o.x - f.x) * out > 0 && Math.abs(o.x - f.x) < 150;   // (they're right there, and there's room: fine, on the spot)
    if (way === out && !ai.up) {
      if (there && !ai.flyTap) { ai.dir = 0; ai.run = false; }
      else { ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.flyTap = 0; ai.holdBtn = null; ai.dir = -out; }
    }
  }
  if (room < FLAT_AI.turn && ai.dir === out) { ai.dir = -out; ai.run = false; }
  if (room < FLAT_AI.turn && f.running && f.runDir === out) ai.dir = -out;
  if (room < FLAT_AI.air && !f.ground && !a && f.vx * out > 150 && !ai.tapBlock) {                // flying out: an air jump (or a Z vanish) back in
    ai.dir = -out; ai.up = ai.down = false; ai.tapAtk = ai.tapSpc = false;
    if (f.airJumps > 0) { ai.tapJump = true; ai.jumpHold = 0.2; } else if (canAirDodge(f)) ai.tapBlock = true;
  }
}
const FLAT_OWN = ['attack', 'land', 'run', 'roll', 'spot', 'air', 'flydash', 'flyRecover', 'grab', 'holding', 'throw', 'taunt', 'ultStart', 'ultSeq', 'flameDragon', 'uiDash', 'ss1Cut', 'ssj2Cut', 'hL3Cut'];
function cpuEdgeStop(f, dt) {
  const a = f.action, mine = !a || FLAT_OWN.includes(a.type), px = f.wfX ?? f.x;
  if (!mine) { f.wfFlung = true; f.wfFree = 0; }                      // (hit, grabbed, thrown, carried off...: it flies as far as it flies)
  else if (f.wfFlung) {                                               // ...till it has its footing (or has slowed right down) again
    if (f.ground || Math.abs(f.vx) <= f.stats.airSpeed * 1.1) f.wfFree = (f.wfFree || 0) + dt;
    if (f.wfFree > 0.25) f.wfFlung = false;
  }
  if (mine && !f.wfFlung) {
    const lo = BLAST.left + FLAT_AI.line, hi = BLAST.right - FLAT_AI.line;
    if (f.x > hi && f.x > px) { f.x = Math.max(hi, px); if (f.vx > 0) f.vx = 0; }      // (never snapped back in - it just can't get any further out)
    else if (f.x < lo && f.x < px) { f.x = Math.min(lo, px); if (f.vx < 0) f.vx = 0; }
  }
  f.wfX = f.x;
}
// STUCK: pushing a way but going nowhere (up against the side of the wrestling ring, say): hop over it
function aiUnstick(f, ai) {
  const go = f.ground && !f.action && ai.dir && !ai.down && !ai.block && !f.shielding && !f.crouching && f.squat <= 0 && Math.abs(f.vx) < 15 && f.halo <= 0;
  ai.pushT = go ? (ai.pushT || 0) + STEP : 0;
  if (ai.pushT > 0.2) { ai.pushT = 0; ai.tapJump = true; ai.jumpHold = 0.3; }
}
// ---- CPU COLBY: his steerable moves, and his MIRROR ----
// STEERING: the Reaper Tornado chases them (he used to spin on the spot), and the Thunder Bolt is flown into its target (and
// let go if it's missed, or someone's on top of him) instead of holding him there.
// THE MIRROR (out while his scythe's stuck in the ground) does what he does, LEFT AND RIGHT FLIPPED. So he fights with both:
//   - with them in between, walking in is walking in for BOTH (a pincer) - and when they go for the mirror, he's straight in
//     on them from the other side. It's never sent in on its own; if it's only getting beaten up, he puts it away
//   - it attacks when IT'S in reach even if he's nowhere near - aimed for the mirror, side J / side K, and the split kick
//     (air K) for someone above it
//   - it shields when someone swings at it: its damage is HIS damage
//   - it doesn't get walked off, he doesn't walk off steering it, and he doesn't pick the scythe up by accident (or hurry
//     back for it) and put it away
// skill = how often it plays it right; think = how often it re-thinks
const MIRROR_AI = { skill: { EASY: 0.15, NORMAL: 0.45, HARD: 0.75, MASTER: 0.95, IMPOSSIBLE: 1, BOSS: 1, FERAL: 0.4 },
                    think: { EASY: 0.5, NORMAL: 0.3, HARD: 0.18, MASTER: 0.1, IMPOSSIBLE: 0.06, BOSS: 0.06, FERAL: 0.3 }, near: 120, side: 190, keep: [10, 16], bail: 20 };   // (bail: it's taken this much more than it's dealt: he goes and puts it away)
function aiColby(f, ai, o, level) {
  if (f.char !== 'COLBY' || f.minion) return;
  const a = f.action, ball = ai.ubOn ? ai.ubB : null, B = ball && ultBalls.includes(ball) ? ball : null;
  const T = B ? { x: B.x, y: B.y } : o && o.respawnTimer <= 0 ? { x: o.x, y: o.y - 50 } : null;
  if (a && a.type === 'attack' && a.phase !== 'end') {
    if (a.move && a.move.spinScythe && a.key === 'sideGround') {           // REAPER TORNADO: after them
      if (T && Math.abs(T.x - f.x) > 24) ai.dir = Math.sign(T.x - f.x);
      const S = f.onPlatform || STAGE, L = S === STAGE ? stageL() : S.x, R = S === STAGE ? stageR() : S.x + S.w;
      if ((ai.dir < 0 && f.x < L + 60) || (ai.dir > 0 && f.x > R - 60)) ai.dir = 0;
    } else if (a.bolt && a.phase === 'active') {                           // THE THUNDER BOLT: flown into them
      const s = a.bolt;
      if (T && projectiles.includes(s) && s.steer) {
        const dx = T.x - s.x, dy = T.y - s.y;
        ai.dir = Math.abs(dx) > Math.abs(dy) * 0.4 ? Math.sign(dx) : 0; ai.up = dy < -Math.abs(dx) * 0.4; ai.down = dy > Math.abs(dx) * 0.4;
      }
      const close = o && o.respawnTimer <= 0 && Math.hypot(o.x - f.x, o.y - f.y) < 130 && !(o.action && o.action.type === 'hitstun');
      if (a.t > (T ? 0.9 : 0.3) || (close && a.t > 0.3)) ai.tapAtk = true;
    }
    return;
  }
  const c = f.noScythe ? mirrorOf(f) : null;
  if (!c) { ai.mirOn = null; return; }
  const lv = MIRROR_AI.skill[level] ?? 0.45;
  if (ai.mirOn !== c) {                                                    // the mirror's just stepped out: is he going to use it properly?
    ai.mirOn = c; ai.mirD0 = c.damage; ai.mirGot = 0; ai.mirFoe = null; ai.mirUse = Math.random() < Math.min(1, lv * 1.15); ai.mirT = 0; ai.mirPlan = null;
    if (ai.mirUse) ai.bareUntil = Math.max(ai.bareUntil || 0, time + MIRROR_AI.keep[0] + Math.random() * (MIRROR_AI.keep[1] - MIRROR_AI.keep[0]));
  }
  // (is it WORTH having out? what it's taken - which is his damage - against what they've taken)
  if (ai.mirUse && o && !o.minion) {
    if (ai.mirFoe === o && o.damage > ai.mirFoeD) ai.mirGot += o.damage - ai.mirFoeD;
    ai.mirFoe = o; ai.mirFoeD = o.damage;
    if (c.damage - ai.mirD0 - ai.mirGot > MIRROR_AI.bail) ai.bareUntil = Math.min(ai.bareUntil || 0, time) || time;
  }
  if (!ai.mirUse || ai.fetchOn || (a && a.type !== 'land' && a.type !== 'run')) return;
  if (!f.ground && (f.x < STAGE.x || f.x > STAGE.x + STAGE.w || f.y > STAGE.y + 5)) return;   // (getting home comes first)
  const free = !c.action || ['land', 'run'].includes(c.action.type);
  const side = (q, d) => { const S = q.onPlatform || STAGE, L = S === STAGE ? stageL() : S.x, R = S === STAGE ? stageR() : S.x + S.w; return d > 0 ? R - q.x : q.x - L; };
  const scy = scythes.find(q => q.owner === f && q.state === 'stuck'), atScythe = scy && Math.hypot(scy.x - f.x, scy.y - (f.y - 20)) < SCYTHE_THROW.pickup * 1.3;
  const clear = () => { ai.up = ai.down = ai.block = false; ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapBlock = ai.tapJump = ai.tapDown = false; ai.holdBtn = null; ai.run = false; };
  if (atScythe && ai.tapSpc && !ai.dir && !ai.up && !ai.down) ai.tapSpc = false;             // (K here would pick it up - and put the mirror away)
  if (B) {                                                                // THE ULT BALL's right by the mirror: IT hits it
    const bx = B.x - c.x, by = B.y - (c.y - 60);
    if (free && Math.abs(bx) < 100 && Math.abs(by) < 80 && Math.hypot(B.x - f.x, B.y - (f.y - 60)) > 110) {
      clear(); if (f.ground) { ai.dir = -(Math.sign(bx) || 1); ai.tapAtk = true; } else if (!atScythe) { ai.dir = 0; ai.tapSpc = true; }
    }
    return;
  }
  if (!o || o.respawnTimer > 0 || o.halo > 0) return;
  const oa = o.action, cdx = o.x - c.x, cdy = o.y - c.y, fdx = o.x - f.x, fdy = o.y - f.y;
  const cTo = Math.sign(cdx) || 1, fTo = Math.sign(fdx) || 1, hurt = !!oa && oa.type === 'hitstun';
  // somebody's swinging at the MIRROR: shield (it shields with him)
  if (oa && oa.type === 'attack' && oa.phase === 'startup' && f.ground && c.ground && Math.abs(cdx) < 150 && Math.abs(cdy) < 110 && oa.mirSeen !== f) {
    const left = oa.move.startup * (oa.startupMul || 1) - oa.t;
    if (left < 0.08) { oa.mirSeen = f; if (Math.random() < lv * 0.8) { clear(); ai.tapBlock = ai.block = true; ai.dir = 0; ai.mirPlan = { kind: 'block', t: 0.16 }; return; } }
  }
  if (ai.mirPlan) {                                                        // (seeing the last idea through)
    const P = ai.mirPlan; P.t -= STEP;
    if (P.t <= 0) ai.mirPlan = null;
    else if (P.kind === 'block') { ai.block = true; ai.dir = 0; ai.tapAtk = ai.tapSpc = false; return; }
    else if (P.kind === 'air') {                                           // up after them: the split kick once the MIRROR's level with them
      if (!f.ground) {
        ai.dir = Math.abs(cdx) > 20 ? -cTo : 0; ai.up = ai.down = false; ai.tapAtk = false;
        if (!c.ground && Math.abs(cdx) < 85 && Math.abs(cdy) < 80 && !atScythe) { clear(); ai.dir = 0; ai.tapSpc = true; ai.mirPlan = null; }
      }
      return;
    }
  }
  const cAbs = Math.abs(cdx), fAbs = Math.abs(fdx), between = cTo !== fTo;
  // the mirror can REACH them: attack with it (the stick's flipped, so he presses the other way)
  ai.mirT = (ai.mirT || 0) - STEP;
  if (ai.mirT <= 0) {
    ai.mirT = (MIRROR_AI.think[level] ?? 0.3) * (0.7 + Math.random() * 0.6);
    if (Math.random() < lv && free && !c.shielding) {
      const room = side(f, -cTo);
      if (f.ground && c.ground && cAbs < MIRROR_AI.side && Math.abs(cdy) < 70 && (fAbs > 110 || between || cAbs < fAbs) && room > 230) {
        clear(); ai.dir = -cTo;
        if (cAbs < MIRROR_AI.near || hurt) ai.tapAtk = true;               // side J: the spin kicks (both of them, at once, if they're in between)
        else { ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = 0.12; }     // side K from further off
        return;
      }
      if (f.ground && c.ground && cAbs < 110 && cdy < -70 && cdy > -260 && side(f, -cTo) > 150 && fAbs > 90) {   // above the mirror: up after them
        clear(); ai.dir = cAbs > 25 ? -cTo : 0; ai.tapJump = true; ai.jumpHold = cdy < -140 ? 0.3 : 0.12; ai.mirPlan = { kind: 'air', t: 0.55 }; return;
      }
      if (hurt && fAbs < 150 && Math.abs(fdy) < 80 && f.ground && !atScythe) { clear(); f.face = fTo; ai.dir = fTo; ai.tapAtk = true; return; }   // it knocked them over to HIM: carry on
    }
  }
  if (ai.tapAtk || ai.tapSpc || ai.tapGrab || ai.tapBlock || ai.block || ai.tapJump || !f.ground) return;   // (he's busy fighting them himself)
  // they're busy with the MIRROR (swinging at it, or open after it): that's his chance - straight in from the other side
  if (oa && oa.type === 'attack' && cAbs < 170 && fAbs > 100 && side(f, fTo) > 60) { ai.dir = fTo; ai.run = fAbs > 200; return; }
  // WHERE TO GO: in between = in from both sides. Otherwise he fights them himself (it's no good on its own) - unless it's
  // already nearly on them and he's miles off
  if (between) { if (fAbs > 90 && side(f, fTo) > 60) { ai.dir = fTo; ai.run = false; } }
  else if (cAbs + 250 < fAbs && cAbs > 80 && cAbs < 260 && side(f, -cTo) > 140 && side(c, cTo) > 60) { ai.dir = -cTo; ai.run = false; }
}
// KEEPING THE MIRROR ON THE STAGE (the last word on what CPU Colby presses while it's out): nothing that sends it off its
// side - and if it does go over, he steers it home (stick the other way, jumps, then up K), as long as he's safe himself.
function aiMirrorSafe(f, ai, o) {
  if (f.char !== 'COLBY' || f.minion || !f.noScythe || !ai.mirUse || ai.fetchOn) return;
  const c = mirrorOf(f); if (!c || c !== ai.mirOn || (c.action && ['hitstun', 'grabbed', 'thrown', 'dizzy'].includes(c.action.type))) return;
  if (!f.ground && (f.x < stageL() || f.x > stageR() || f.y > STAGE.y + 5)) return;
  if (f.action && f.action.type !== 'land' && f.action.type !== 'run') return;
  const L = stageL(), R = stageR(), room = (q, d) => d > 0 ? R - q.x : q.x - L;
  const near = o && o.respawnTimer <= 0 ? Math.hypot(o.x - f.x, o.y - f.y) : 1e9, danger = near < 150 && o.action && o.action.type === 'attack' && o.action.phase !== 'end';
  const atScythe = scythes.some(q => q.state === 'stuck' && Math.hypot(q.x - f.x, q.y - (f.y - 20)) < SCYTHE_THROW.pickup * 1.3);
  const way = c.x > (L + R) / 2 ? 1 : -1, out = !c.ground && (c.x < L + 20 || c.x > R - 20 || c.y > STAGE.y + 5);
  if (out) {                                                              // IT'S GONE OVER: bring it home
    if (danger) return;
    const d = way;                                                        // (it has to go -way: he presses the other way, so +way)
    ai.up = ai.down = ai.block = ai.run = false; ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapBlock = ai.tapDown = false; ai.holdBtn = null; ai.tapJump = false;
    ai.dir = room(f, d) > 70 ? d : 0;
    if (c.vy > -60 && c.y > STAGE.y - 60) {
      if (c.airJumps > 0) { if (!(ai.mirJ > 0)) { ai.tapJump = true; ai.jumpHold = 0.25; ai.mirJ = 0.2; } }
      else if (!c.upSpecialUsed && !c.action) { ai.up = true; ai.tapSpc = true; }
    }
    ai.mirJ = Math.max(0, (ai.mirJ || 0) - STEP);
    return;
  }
  ai.mirJ = 0;
  const m = -ai.dir, gap = m ? room(c, m) : 1e9;                          // (which way it'd go, and how much room it has)
  if ((ai.tapJump || !c.ground) && gap < 200) ai.dir = 0;
  if ((ai.tapAtk || ai.tapSpc) && !ai.up) {
    if (ai.down && ai.tapSpc && room(c, c.face) < 420) ai.tapSpc = false;   // (the Dash Chokeslam)
    else if (ai.dir && gap < 300) {                                       // a lunge would carry it off: the kick string on the spot instead
      if (near < 110 && f.ground && !atScythe) { ai.dir = 0; ai.down = false; ai.tapAtk = false; ai.tapSpc = true; ai.holdBtn = null; }
      else if (!(o && Math.abs(o.x - c.x) < 130 && Math.sign(o.x - c.x) === m && gap > 170)) { ai.tapAtk = ai.tapSpc = false; ai.holdBtn = null; }
    }
  }
  if (ai.run && gap < 260) ai.run = false;
  if (wideFloor() && gap < 150) ai.dir = 0;
}
// LANCE's KAIOKEN (down K, tapped: x1 > x3 > x10 > off). Left on, the strain costs him far more than the extra damage is worth -
// so the CPU uses it in BURSTS: straight up to x10 once whoever he's fighting is hurt enough to be KO'd and within reach (the
// extra knockback is what finishes them), then off again when they're gone, out of reach, or it's gone on too long.
const KAIO_AI = { foe: 135, near: 320, far: 480, burst: 4, rest: 3, safe: 190,       // foe: their %   near / far: on / off distance   burst: seconds on   rest: seconds before the next   safe: never closer than this unless they're stunned
                  rate: { NORMAL: 1.5, HARD: 8, MASTER: 30, IMPOSSIBLE: 60, BOSS: 60 } };   // presses a second once he wants to (EASY: never)
function aiKaioken(f, ai, o, level) {
  if (f.char !== 'LANCE' || f.minion) return;
  const rate = KAIO_AI.rate[level], lv = f.kaioken | 0; if (!rate) return;
  ai.kaiOn = lv ? (ai.kaiOn || 0) + STEP : 0; ai.kaiCD = Math.max(0, (ai.kaiCD || 0) - STEP);
  if ((f.action && f.action.type !== 'land') || ai.block || ai.tapBlock || ai.tapUlt || ai.holdBtn && ai.hold > 0) return;
  if (!f.ground && !wideFloor() && (f.x < STAGE.x || f.x > STAGE.x + STAGE.w)) return;   // (getting home comes first)
  const gone = !o || o.respawnTimer > 0 || o.halo > 0, d = gone ? 9e9 : Math.hypot(o.x - f.x, o.y - f.y), oa = gone ? null : o.action;
  const stunned = oa && ['hitstun', 'dizzy', 'parried'].includes(oa.type), danger = !gone && !stunned && d < KAIO_AI.safe;   // (powering up in their face just gets him hit)
  const up = lv < 3 && (lv > 0 || ai.kaiCD <= 0) && !gone && o.damage >= KAIO_AI.foe && d < KAIO_AI.near && !danger && ai.kaiOn < 1.5;
  const off = lv > 0 && !up && (gone || d > KAIO_AI.far || ai.kaiOn > KAIO_AI.burst || o.damage < KAIO_AI.foe * 0.6) && !danger;
  if (!(up || off) || Math.random() > rate * STEP) return;
  if (off && lv === 3) ai.kaiCD = KAIO_AI.rest;
  ai.dir = 0; ai.up = false; ai.down = true; ai.tapSpc = true; ai.holdBtn = null; ai.tapAtk = ai.tapGrab = ai.tapJump = false;
}
function aiInput(f, level) {
  let L = AI_LEVELS[level];
  if (L && L.aggro !== undefined && aiCbArmed(f)) L = { ...L, aggro: 1, defend: L.defend * 0.8 };   // (COMEBACK ARMED: nothing to lose - all-out)
  const ai = f.ai || (f.ai = { t: 0, dir: 0, up: false, down: false, block: false,
    tapJump: false, tapAtk: false, tapSpc: false, tapBlock: false, tapDown: false,
    jumpHold: 0, hold: 0, holdBtn: null });
  if (f.respawnTimer > 0) return emptyInput();
  if (inBroadside(f)) return aiBroadside(f, level);           // Captain Heel at his ship's cannon
  const o = nearestFoe(f);                                   // (the closest enemy - that can be one of Colbalias's clones)

  ai.t -= STEP;
  ai.jumpHold = Math.max(0, ai.jumpHold - STEP);
  ai.hold = Math.max(0, ai.hold - STEP);
  if (ai.t <= 0) {
    ai.t = L.think * (0.6 + Math.random() * 0.8);
    aiDecide(f, o, ai, L);
  }
  // Keep a combo going once the first hit lands
  const act = f.action;
  // COLTEN's CROSS SLASH (side K): one press per cut - press again as each cut lands, all the way to the 4th
  if (act && act.type === 'attack' && act.move && act.move.ckSlash && act.fx === 'slash' && act.struck && act.n < (act.move.ckN || CK.strokes) - 1 && act.t >= CK.hitAt + 0.02 &&
      Math.random() < 0.55 + 0.45 * L.combo) ai.tapSpc = true;
  // (Colbalias: his CLONES land the hits in his string - so it counts as landed when they're stunned in front of him)
  const cloneLanded = f.look && f.look.demonMeter && o && o.action && o.action.type === 'hitstun' && Math.abs(o.x - f.x) < 260;
  if (act && act.type === 'attack' && act.move.combo && (act.hit.size > 0 || cloneLanded) && (act.phase === 'active' || (cloneLanded && act.phase === 'end')) &&
      !act.comboRolled) {
    act.comboRolled = true;
    if (Math.random() < L.combo) {
      if (act.btn === 'atk') ai.tapAtk = true; else ai.tapSpc = true;
      ai.dir = 0; ai.up = ai.down = false;
    }
  }
  // SEVON'S SAMURAI FLOW: once a sword move lands (and it's not mid J string), cut straight into a DIFFERENT one
  if (act && act.type === 'attack' && act.move.flow && !act.move.combo && act.hit.size > 0 && !act.flowRolled && o) {
    act.flowRolled = true;
    if (Math.random() < L.combo) {
      const chain = act.flowChain || [act.key], toward = Math.sign(o.x - f.x) || f.face, dy = o.y - f.y;
      const opts = f.ground
        ? [{ dir: toward, btn: 'atk', key: 'sideGround' }, { up: true, btn: 'atk', key: 'upGround' }, { dir: toward, btn: 'spc', key: 'sideRanged' },
           ...(dy < -60 ? [{ up: true, btn: 'spc', key: 'upRanged' }] : [])]
        : [{ btn: 'atk', key: 'nair' }, { up: true, btn: 'atk', key: 'uair' }, { dir: toward, btn: 'atk', key: toward === f.face ? 'fair' : 'bair' }];
      const pick = opts.filter(q => !chain.includes(q.key));
      if (pick.length) {
        const q = pick[(Math.random() * pick.length) | 0];
        ai.dir = q.dir || 0; ai.up = !!q.up; ai.down = false;
        if (q.btn === 'atk') ai.tapAtk = true; else ai.tapSpc = true;
      }
    }
  }
  aiSafety(f, ai);
  aiSanctumNav(f, ai, o);                                     // SKY SANCTUM: the way down to them (or back up) through the dungeon
  aiDodgeKame(f, ai, level);
  aidenLariatReflex(f, ai, level);
  aiFetchWeapon(f, ai);                                       // going to get the thrown weapon: walk / drop / climb to it
  aiUltBall(f, ai, o, level);                                 // ULT BALL mode: go and break the ball
  aiColby(f, ai, o, level);                                   // Colby: steering his moves, and fighting with his MIRROR
  aiTimeStop(f, ai, o, level);                                // Colby: TIME STOP when it's full - then COMBO them while they're frozen
  aiHailiePortals(f, ai, o, level);                           // Hailie: portals for RECOVERY, AMBUSHES and escapes
  aiSevonOdm(f, ai);                                          // Sevon: ODM hook the ledge to get home
  aiSevonCombo(f, ai, o, level);                              // Sevon: the ODM COMBO - hook, reel, Levi spin
  aiKaioken(f, ai, o, level);                                 // Lance: KAIOKEN bursts to finish them
  aiHailiePhase(f, ai, o, level);                             // Hailie: INCORPOREAL - let it whiff, slip behind them, strike
  aiTfVanish(f, ai, o, level);
  aiShipParry(f, ai, level);                                  // Aiden's PIRATE SHIP SLAM coming down: perfect block it (or jump)
  aiUnderBroadside(f, ai, level);                             // Captain Heel's cannon: get out from under it
  aiDodgeMeteors(f, ai, level);                               // Colbalias's comeback: off the stage, or up the middle
  if (!f.minion && !f.fkBurn) {                               // FLAME KING'S FIRE BOLT aura: don't walk into it
    const fb = projectiles.find(q => q.kind === 'fkBurn' && q.owner !== f && !allies(q.owner, f) && !(q.fromThrow && q.hit.has(f)) && Math.abs(f.y - 50 - q.y) < 210 && Math.abs(f.x - q.x) < 270);
    if (fb && !(time < (f.fkSafe ?? -9)) && ({ EASY: 0, FERAL: 0 }[level] ?? 1)) {
      const dx = f.x - fb.x, side = Math.sign(dx) || 1;
      if (Math.abs(dx) < FK_BOLT.R + 50) { ai.dir = side; ai.run = false; ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.holdBtn = null; }
      else if (Math.sign(ai.dir) === -side) { ai.dir = 0; ai.run = false; ai.tapAtk = false; }
    }
  }
  if (!f.minion && !f.pillarCaught) {                         // Hunter's LEGENDARY 3 PILLAR is up (or about to be): KEEP OUT of its column
    const hp = fighters.find(q => q !== f && !allies(f, q) && q.action && q.action.type === 'hL3Cut' && q.action.songT > H_L3_CUT.pillar[0] - 1.2 && q.action.songT < H_L3_CUT.pillar[1]);
    if (hp) {
      const half = 150 * (hScale(hp) / HS) + 140, dx = f.x - hp.x;
      if (Math.abs(dx) < half) { ai.dir = Math.sign(dx) || 1; ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.block = false; ai.holdBtn = null;
        if (f.ground && Math.abs(dx) < half - 60 && Math.random() < STEP * 6) ai.tapJump = true; }
      else if (Math.abs(dx) < half + 120 && Math.sign(ai.dir) === -Math.sign(dx)) { ai.dir = 0; ai.tapAtk = ai.tapSpc = false; }   // (and don't walk / dash back in)
    }
  }
  if (f.pillarCaught && !f.minion && canAirDodge(f)) {        // caught in Hunter's LEGENDARY 3 PILLAR: Z vanish out of it
    const P = f.pillarCaught;
    if (P.aiAt === undefined) P.aiAt = Math.random() < ({ EASY: 0.5, NORMAL: 0.75, HARD: 0.9, MASTER: 0.97, IMPOSSIBLE: 1, BOSS: 1, FERAL: 0.4 }[level] ?? 0.75)
                                      ? ({ EASY: 0.35, NORMAL: 0.2, HARD: 0.12, MASTER: 0.06, IMPOSSIBLE: 0.02, BOSS: 0.02 }[level] ?? 0.2) : 99;   // (how fast it reacts - or misses it this time)
    if ((P.waited = (P.waited || 0) + STEP) >= P.aiAt) { ai.tapBlock = true; ai.block = false; ai.dir = Math.sign(f.x - P.x) || 1; ai.up = ai.down = false; ai.tapAtk = ai.tapSpc = ai.tapJump = false; }
  }                                // in a TRANSFORMATION: Z vanish out of trouble - or right next to them for its blast                           // Aiden: shots coming = DARKEST LARIAT (they pass through it)                                 // Lance's FINAL KAMEHAMEHA coming: get out of its way

  // PARRY REFLEX (every frame, not just when it "thinks"): an attack is about to land on us - now and then snap the
  // shield up at just the right moment for a PERFECT BLOCK (better CPUs more often). Staggered from one of our own
  // attacks being perfect-blocked: the same reflex = parrying their punish back.
  if (o && o.action && o.action.type === 'attack' && o.action.phase === 'startup' && !f.minion &&
      Math.abs(o.x - f.x) < 150 && Math.abs(o.y - f.y) < 110) {
    const oa = o.action, left = oa.move.startup * (oa.startupMul || 1) - oa.t;   // seconds until it's live
    if (left <= 0.06 && left > 0 && oa.reflexFor !== f) {
      oa.reflexFor = f;                                         // (one roll per attack)
      const lv = (f.look && f.look.demonMeter ? COLB_PARRY : { EASY: 0.06, NORMAL: 0.25, HARD: 0.45, MASTER: 0.65, IMPOSSIBLE: 0.95, FERAL: 0 })[level] ?? 0.25;   // (then the difficulty's perfect-block success roll in applyHit)
      const free = !f.action || f.action.type === 'land', staggered = f.action && f.action.type === 'parried' && !f.action.tried;
      if ((free && f.ground && Math.random() < lv) || (staggered && Math.random() < Math.min(0.97, lv * 1.6))) {
        ai.tapBlock = true; ai.block = true; ai.dir = 0; ai.down = false; ai.tapAtk = ai.tapSpc = false;
      }
    }
  }

  // IMPOSSIBLE - PRECOGNITION: it sees everything coming. Grabs get jumped or spot-dodged the instant they start;
  // shots about to hit it get perfect-blocked (and reflected); and anything you whiff gets punished immediately.
  if (L.precog && o && !f.minion && (!f.action || f.action.type === 'land')) {
    const oa = o.action, close = Math.abs(o.x - f.x) < 170 && Math.abs(o.y - f.y) < 120;
    // in the air: Z VANISH straight through whatever's about to hit it
    if (oa && oa.type === 'attack' && oa.phase === 'startup' && close && !f.ground && oa.precogAir !== f && canAirDodge(f)) {
      const left = oa.move.startup * (oa.startupMul || 1) - oa.t;
      if (left <= 0.05) { oa.precogAir = f; if (Math.random() < 0.85) { ai.tapBlock = true; ai.dir = Math.sign(f.x - o.x) || 1; ai.up = false; ai.down = false; ai.tapAtk = ai.tapSpc = false; } }
    }
    if (oa && oa.type === 'grab' && close && oa.t < 0.06 && oa.precogFor !== f) {
      oa.precogFor = f;
      if (Math.random() < 0.9) { if (f.ground && Math.random() < 0.5) { ai.tapBlock = true; ai.down = true; ai.dir = 0; } else { ai.tapJump = true; ai.jumpHold = 0.2; } ai.tapAtk = ai.tapSpc = ai.tapGrab = false; }
    }
    const shot = projectiles.find(s => s.owner && !allies(f, s.owner) && s.kind !== 'beam' && !s.precogFor &&
      Math.hypot(s.x - f.x, s.y - (f.y - 45)) < 90 && ((f.x - s.x) * (s.vx || 0) + (f.y - 45 - s.y) * (s.vy || 0)) > 0);
    if (shot && f.ground) { shot.precogFor = true; if (Math.random() < 0.85) { ai.tapBlock = true; ai.block = true; ai.dir = 0; ai.down = false; ai.tapAtk = ai.tapSpc = false; } }
    if (oa && oa.type === 'attack' && oa.phase === 'end' && close && !oa.punishedBy) {   // a whiffed move: punish it
      oa.punishedBy = f; f.face = Math.sign(o.x - f.x) || f.face;
      if (Math.abs(o.x - f.x) < 80) ai.tapAtk = true; else { ai.dir = f.face; ai.tapAtk = true; }
    }
  }

  // Grabbed: mash to break free
  const ga = f.action;
  if (ga && ga.type === 'grabbed' && Math.random() < L.mash * STEP) ai.tapAtk = true;
  // Holding someone: pummel a bit, then pick a throw
  if (ga && ga.type === 'holding') {
    if (!ga.aiPick) ga.aiPick = { at: 0.2 + Math.random() * 0.45, kind: chooseThrow(f, ga.victim) };
    ai.dir = 0; ai.up = ai.down = false;
    if (ga.t >= ga.aiPick.at) {
      const k = ga.aiPick.kind;
      if (k === 'up') ai.up = true; else if (k === 'down') ai.down = true;
      else ai.dir = k === 'forward' ? f.face : -f.face;
    } else if (Math.random() < 0.06) ai.tapAtk = true;
  }

  // GRAB ULTIMATES (Hunter's Glacier Grind, Captain Heel's Deck Match, Colbalias's Tsukuyomi): someone held + the meter
  // for it = the CPU goes for it (decided once per hold - the harder the CPU, the more often)
  if (ga && !f.minion && !ult) {
    const C = CHARACTERS[f.char];
    const held = ga.type === 'holding' ? ga.victim : (f.look && f.look.rage && ga.type === 'attack' && ga.move && (ga.move.hChain || (ga.held && typeof ga.held === 'object'))) ? ga.held : C.grabUlt ? heldVictim(f) : null;
    const ready = ultReadyFor(f) && !aiCbHold(f);
    if (held && held.respawnTimer <= 0 && ready && (C.grabUlt || (f.look && f.look.rage))) {
      if (ga.aiGU === undefined) ga.aiGU = Math.random() < ({ EASY: 0.35, NORMAL: 0.6, HARD: 0.85, MASTER: 0.95, IMPOSSIBLE: 1, BOSS: 1 }[level] ?? 0.6);
      if (ga.aiGU && (ga.t || 0) > 0.08) ai.tapUlt = true;
    }
  }
  // ...and with the meter for it, a CPU with a grab ultimate goes looking for the GRAB (not just the normal ultimate)
  if ((!ga || ga.type === 'run' || ga.type === 'land') && !f.minion && !ult && CHARACTERS[f.char].grabUlt && (ultBallMode() ? f.ultBall : !f.transformed && f.ult >= ULT_MAX && !aiCbHold(f))) {
    const o = nearestFoe(f);
    if (o && o.respawnTimer <= 0 && f.ground && Math.abs(o.x - f.x) < 95 && Math.abs(o.y - f.y) < 40 && Math.random() < ({ EASY: 0.02, NORMAL: 0.05, HARD: 0.1, MASTER: 0.16, IMPOSSIBLE: 0.25, BOSS: 0.25 }[level] ?? 0.05)) {
      f.face = Math.sign(o.x - f.x) || f.face; ai.tapGrab = true; ai.tapUlt = false;
    }
  }
  // Aiden's CPU sometimes goes for the 360 command grab instead of a plain grab (counts as having spun the stick)
  if (ai.tapGrab && f.look && f.look.spd && Math.random() < 0.35) f.circle = { l: time, r: time, u: time, d: time };
  if (!f.minion) aiSniper(f, ai, level);                          // COLTEN's .50 CAL: not getting hit by it comes before anything else
  if (ai.tapBlock && ai.dir && !ai.getOut) {                      // (not UNDER the stage: there, OUT is the way home - this used to stop it dead)   NEVER DODGE YOURSELF OFF THE MAP: a roll / Z vanish that would carry
    const reach = f.ground ? 220 : 330, nx = f.x + ai.dir * reach;   // them past the edge (or, on the walk-off stage, toward a KO line) is turned
    const lo = wideFloor() ? BLAST.left + 260 : STAGE.x - 40, hi = wideFloor() ? BLAST.right - 260 : STAGE.x + STAGE.w + 40;   // back in (or done on the spot)
    if ((ai.dir < 0 && nx < lo) || (ai.dir > 0 && nx > hi)) ai.dir = (f.x < lo || f.x > hi) ? Math.sign((lo + hi) / 2 - f.x) : 0;
  }
  aiMirrorSafe(f, ai, o);
  aiUnstick(f, ai);
  if (wideFloor()) aiStayIn(f, ai);                               // THE FLAT STAGES: nothing it's decided takes it out past a KO line
  const inp = emptyInput();
  inp.dir = ai.dir; inp.up = ai.up; inp.down = ai.down;
  inp.blockTap = ai.tapBlock;
  inp.blockHeld = ai.block || ai.tapBlock;
  inp.dirTap = ai.tapBlock && (ai.dir !== 0 || ai.down);
  inp.jumpTap = ai.tapJump;
  inp.jumpHeld = ai.tapJump || ai.jumpHold > 0;
  inp.atkTap = ai.tapAtk;
  inp.atkHeld = ai.tapAtk || (ai.holdBtn === 'atk' && ai.hold > 0);
  inp.spcTap = ai.tapSpc;
  inp.spcHeld = ai.tapSpc || (ai.holdBtn === 'spc' && ai.hold > 0);
  inp.downTap = ai.tapDown;
  inp.grabTap = ai.tapGrab;
  inp.ultTap = ai.tapUlt;
  inp.taunt = ai.tapTaunt || 0; ai.tapTaunt = 0;
  inp.flyTap = ai.flyTap || 0;
  inp.runHeld = !!ai.run && !!ai.dir;                  // (the RUN button: sprinting in / on the run)
  if ((level === 'MASTER' || level === 'IMPOSSIBLE' || level === 'BOSS') && !f.minion) {
    if ((f.portalCD || 0) > H_PORTAL.cd - 0.03) ai.t = 0;                            // (just came out of a portal: re-think NOW, from where they are)
    aiAvoidPortals(f, inp, ai, level);
  }
  ai.tapJump = ai.tapAtk = ai.tapSpc = ai.tapBlock = ai.tapDown = ai.tapGrab = ai.tapUlt = false;
  ai.flyTap = 0;
  return inp;
}

// AI throw choice: at high % throw them toward the nearest edge to KO, otherwise go for combos
function chooseThrow(f, v) {
  if (f.char === 'HAILIE' && f.hPortal && Math.random() < 0.8) {   // HAILIE with a portal out: her PORTAL throws - the LOOP (down) or the HURL into it (side)
    if (Math.random() < 0.5) return 'down';
    const P = f.hPortal, ends = [P.a, P.b].filter(Boolean), near = ends.sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0];
    return Math.sign(near.x - f.x) === f.face ? 'forward' : 'back';
  }
  if (v.damage > 90) {
    const towardEdge = v.x < W / 2 ? -1 : 1;
    return towardEdge === f.face ? 'forward' : 'back';
  }
  const r = Math.random();
  return r < 0.4 ? 'down' : r < 0.7 ? 'up' : 'forward';
}

// Pick a roll direction that won't roll us off the stage.
function safeDir(f, d) {
  const s = f.onPlatform || STAGE;
  return (f.x + d * 220 < s.x || f.x + d * 220 > s.x + s.w) ? -d : d;
}

function aiDecide(f, o, ai, L) {
  ai.dir = 0; ai.up = false; ai.down = false; ai.block = false; ai.run = false;   // (run: HOLD the run button this think - see aiInput)
  const a = f.action;
  // PERFECT-BLOCKED: try to parry their punish back - press shield as their attack is about to land
  if (a && a.type === 'parried' && !a.tried && o && o.action && o.action.type === 'attack' && o.action.phase === 'startup' &&
      Math.abs(o.x - f.x) < 170 && o.action.t >= o.action.move.startup * (o.action.startupMul || 1) * 0.45 && Math.random() < L.defend * 0.8) {
    ai.tapBlock = true; return;
  }
  if (a && a.type !== 'land') return;                       // busy (attacking, dodging, hit...)
  // OPENING (we just perfect-blocked them): punish straight away with something quick
  if (f.opening > 0 && o && Math.abs(o.x - f.x) < 150 && Math.abs(o.y - f.y) < 90) {
    f.face = Math.sign(o.x - f.x) || f.face;
    const r0 = Math.random();
    if (f.look && f.look.demonMeter) { if (r0 < 0.8) ai.tapAtk = true; else ai.tapGrab = true; }      // Colbalias: into the CLONE STRING (he follows it through) - or a grab
    else if (r0 < 0.45) ai.tapAtk = true; else if (r0 < 0.75) { ai.dir = f.face; ai.tapAtk = true; } else { ai.up = true; ai.tapAtk = true; }
    return;
  }
  if (!o || o.respawnTimer > 0 || o.halo > 0) {               // opponent gone: wait in the middle
    if (Math.abs(W / 2 - f.x) > 80) ai.dir = Math.sign(W / 2 - f.x);
    return;
  }
  const dx = o.x - f.x, dy = o.y - f.y, adx = Math.abs(dx);
  const toward = Math.sign(dx) || 1;
  const oa = o.action;
  const r = Math.random();
  // COLBY: fights bare-handed about as much as with the scythe. Each time he throws it he stays empty-handed
  // for a while (punches / kicks / Annihilator / chokeslam) before he goes back for it - and with the
  // scythe in hand, once he's held it a while he looks for a chance to throw it again.
  const bareFighter = !!CHARACTERS[f.char].bareMoves && !f.minion;
  if (bareFighter) {
    if (f.noScythe) { if (!ai.bareUntil || ai.bareUntil - time > 30) ai.bareUntil = time + 5 + Math.random() * 5; ai.armedSince = 0; }
    else { ai.bareUntil = 0; if (!ai.armedSince || ai.armedSince > time) ai.armedSince = time; }
  }
  const stayBare = bareFighter && f.noScythe && time < ai.bareUntil && !(adx > 650 && Math.random() < 0.02);
  // Its thrown scythe is hovering: usually call it back (after letting it spin a moment) - unless he's staying bare
  if (f.noScythe && !stayBare) {
    const hs = scythes.find(q => q.owner === f && q.state === 'hover');
    if (hs && hs.hoverT < SCYTHE_THROW.hoverTime - 0.3 && Math.random() < 0.6) { ai.tapSpc = true; return; }
  }
  // Threw the scythe? Go get it (unless the opponent is right on top of us, or he's fighting bare-handed for now) - the
  // getting there (other floors too: dropping through, climbing up) is done every frame by aiFetchWeapon
  ai.fetchOn = false;
  if (f.noScythe && !stayBare) {
    const s = fetchTarget(f);
    if (s && !(adx < 80 && Math.random() < 0.5)) { ai.fetchOn = true; return; }
  }

  // Empty-handed and the RIVAL'S thrown weapon is about to reach us: press K to catch it
  if (f.char === 'COLTEN' && weaponUser(f) && f.noScythe && scythes.some(s => s.owner !== f && (s.state === 'fly' || s.state === 'hover') &&
                                                      Math.hypot(s.x - f.x, s.y - (f.y - 50)) < 130) && Math.random() < 0.6 + 0.4 * L.defend) {
    ai.tapSpc = true; return;
  }
  // 1) DEFEND against an incoming attack or projectile
  const meleeThreat = oa && oa.type === 'attack' && oa.phase !== 'end' && oa.move.hitboxes && adx < 140 && Math.abs(dy) < 130;
  const shotThreat = projectiles.some(s => (s.owner !== f || (s.kind === 'disc' && s.phase === 'back' && !s.passed)) &&   // (incl. his own disc coming back)
    Math.hypot(s.x - f.x, s.y - (f.y - 40)) < 230 &&
    ((f.x - s.x) * s.vx + (f.y - 40 - s.y) * s.vy) > 0);
  const dragonThreat = projectiles.some(s => s.kind === 'dragon' && s.state === 'fly' && s.owner !== f && !allies(s.owner, f) &&
    Math.hypot(s.x - f.x, s.y - (f.y - 50)) < 360);
  // a BEAM coming their way (a Kamehameha...): they get out of its line - and once one's hit them, every time
  const beamThreat = projectiles.find(s => s.kind === 'beam' && s.owner && s.owner !== f && !allies(s.owner, f) && (s.vdir ? Math.abs(f.x - s.x) < 80 :
    (Math.sign(f.x - s.x) === (s.dir || 1) && Math.abs((f.y - 50) - s.y) < 90 && Math.abs(f.x - s.x) < 1100)));
  // A SAIYAN can answer a beam with his own ki (Kamehameha / Blaster Shell) - into a BEAM CLASH. Decided once per beam.
  if (beamThreat && !beamThreat.vdir && bcSaiyan(f) && !f.action && Math.abs(f.x - beamThreat.x) > 380) {
    if (ai.bcFor !== beamThreat) { ai.bcFor = beamThreat; ai.bcAnswer = Math.random() < 0.25 + 0.4 * L.defend; }
    if (ai.bcAnswer) { f.face = Math.sign(beamThreat.x - f.x) || f.face; ai.tapAtk = ai.tapGrab = false; ai.dir = 0; ai.up = ai.down = false; ai.tapSpc = true; return; }
  }
  if (beamThreat && (f.beamHits > 0 || Math.random() < L.defend)) {
    ai.tapAtk = ai.tapSpc = ai.tapGrab = false;
    if (f.ground) { if (Math.random() < 0.5) { ai.tapJump = true; ai.jumpHold = 0.35; } else { ai.tapBlock = true; ai.dir = toward; } }
    else if (canAirDodge(f)) { ai.tapBlock = true; ai.up = true; ai.dir = 0; }
    return;
  }
  // COLBY, scythe in hand, with a shot flying at him: THROW THE SCYTHE through it (side K) - it cuts ordinary shots dead
  // (and his FIREBALL-type ones it fights out in a clash). Not ultimates - the scythe can't cut those. Decided once per shot.
  if (CHARACTERS[f.char].bareMoves && !f.minion && !f.noScythe && !f.action && f.ground) {
    const cut = projectiles.find(s => s.owner && s.owner !== f && !allies(s.owner, f) && !s.clash && !s.scyStopped &&
      !(s.kind && SCY_SHOT_SKIP.includes(s.kind)) && !s.kunai && !s.fkZone && !s.ult && !s.eraser && !s.groundWave && s.phase !== 'hold' && !bcUlt(s) &&
      (f.x - s.x) * (s.vx || 0) > 0 && Math.abs(s.x - f.x) > 70 && Math.abs(s.x - f.x) < 520 && Math.abs(s.y - (f.y - 60)) < 75);
    if (cut) {
      if (ai.scyCutFor !== cut) { ai.scyCutFor = cut; ai.scyCut = Math.random() < 0.35 + 0.55 * L.defend; }
      if (ai.scyCut) { const d = Math.sign(cut.x - f.x) || f.face; f.face = d; ai.dir = d; ai.up = ai.down = false; ai.tapAtk = ai.tapGrab = false; ai.tapSpc = true; return; }
    }
  }
  // AIDEN with something flying at him: mid-LARIAT, let it spin (it passes straight through); otherwise don't start anything
  // else - stay free, so the lariat reflex (aidenLariatReflex) can come out right on time
  if (f.char === 'AIDEN' && !f.minion && aidenIncoming(f, projPhase(f) ? 9 : 0.8)) { ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.dir = 0; ai.block = false; return; }
  if ((meleeThreat || shotThreat || dragonThreat) && Math.random() < Math.min(1, L.defend * 1.2)) {
    if (!f.ground && canAirDodge(f)) { ai.tapBlock = true; ai.dir = -toward; return; }   // (in the air: Z VANISH away, first)
    // A HIGH attack (every hitbox up at head height)? Sometimes just duck under it
    const highOnly = meleeThreat && oa.move.hitboxes.every(h => o.y + h.y + h.r < f.y - f.h * CROUCH_HEIGHT - 2);
    if (f.ground && highOnly && r < 0.5) { ai.down = true; return; }
    if (f.ground) {
      if (r < 0.45) ai.block = true;                                     // shield
      else if (r < 0.75) { ai.tapBlock = true; ai.down = true; }         // spot dodge
      else { ai.tapBlock = true; ai.dir = safeDir(f, -toward); }         // roll away
    } else if (canAirDodge(f)) { ai.tapBlock = true; ai.dir = -toward; } // air dodge
    return;
  }

  // COLTEN: plays his whole kit - the IRON COUNTER when they swing at him up close, the BOLTER from mid range, the JUMP PACK
  // CHARGE to close the gap, his strong THROWS, MORALE (taunt it up from a distance, set it off when full) - and transformed,
  // the .50 CAL from range (line the shot up - jump to it - and fire), and his normal melee up close
  if (f.char === 'COLTEN' && !f.minion && o) {
    const rifle = sniperMode(f), snipe = rifle && adx > 230;
    if (!snipe && f.colGun !== 'none' && !coltenFist(f) && f.ground && oa && oa.type === 'attack' && oa.phase === 'startup' && oa.move.hitboxes && adx < 125 && Math.abs(dy) < 80 &&
        Math.random() < 0.3 + 0.5 * L.defend) { f.face = toward; ai.dir = 0; ai.down = true; ai.tapAtk = true; return; }   // IRON COUNTER
    if (snipe) {
      if (Math.abs(dy) < 55 && Math.random() < 0.75) { f.face = toward; ai.dir = 0; ai.tapSpc = true; return; }   // lined up: FIRE
      if (dy < -55 && f.ground && Math.random() < 0.5) { ai.tapJump = true; ai.jumpHold = 0.25; return; }        // they're up high: jump to it
      if (adx > 560) { ai.dir = toward; return; }
    }
    if (coltenFist(f) && !snipe) {                                    // the POWER FIST
      const open = oa && (['hitstun', 'land', 'dizzy', 'parried'].includes(oa.type) || (oa.type === 'attack' && oa.phase === 'end')), face = () => { f.face = toward; };
      const stuck = o.buryT > 0, popped = oa && oa.type === 'hitstun' && !stuck, skill = 0.35 + 0.6 * L.combo;
      if (stuck && f.ground && Math.abs(dy) < 80) {                  // PLANTED in the floor: get over there and combo them
        face(); if (adx > 100) { ai.dir = toward; ai.run = true; } else { ai.dir = 0; ai.tapAtk = true; } return;
      }
      if (popped && adx < 120 && dy < -50 && Math.random() < skill) {   // in the air off the UPPERCUT: JUGGLE
        if (!f.ground) { if (dy > -220) { ai.dir = adx > 20 ? toward : 0; ai.up = true; ai.tapAtk = true; return; } }   // the air ONE-TWO
        else if (dy > -190) { face(); ai.dir = 0; ai.up = true; ai.tapAtk = true; return; }                      // SKYWARD ONE-TWO
        else if (dy > -460) { ai.dir = toward; ai.tapJump = true; ai.jumpHold = 0.2; return; }
      }
      if (f.ground && !o.ground && !stuck && o.vy > 60 && adx < 65 && dy < -110) {   // someone coming DOWN on him: the ONE-TWO, timed to meet them
        const eta = (-dy - 200) / o.vy;
        if (eta > -0.06 && eta < 0.3 && Math.random() < 0.25 + 0.5 * L.defend) { face(); ai.dir = 0; ai.up = true; ai.tapAtk = true; return; }
      }
      if (f.ground && Math.abs(dy) < 60) {
        if (open && adx < 110) {                                     // punish: the J string, plant them, or a Power Punch
          const r = Math.random(); face();
          if (r < 0.55) ai.dir = 0; else if (r < 0.85 && !(time - (o.plantAt ?? -99) < FIST.plant.again)) { ai.dir = 0; ai.down = true; } else ai.dir = toward;
          ai.tapAtk = true; return;
        }
        if (adx > 120 && adx < 420 && Math.random() < 0.1) {       // the DASH PUNCH in from range - charged up more from further out
          face(); ai.dir = toward; ai.tapAtk = true; ai.holdBtn = 'atk'; ai.hold = adx > 270 ? 0.2 + Math.random() * 0.3 : 0; return;
        }
        if (adx > 90 && adx < 480 && (o.shielding || Math.random() < 0.16)) {   // the SUPLEX (straight through a shield) - charged up more from further out
          face(); ai.dir = toward; ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = adx > 300 ? 0.15 + Math.random() * 0.4 : 0; return;
        }
        if (adx < 100 && Math.random() < 0.5) { face(); ai.dir = 0; ai.tapAtk = true; return; }
        if (f.running && adx < 340 && adx > 110 && Math.random() < 0.3) { ai.dir = toward; ai.run = true; ai.tapAtk = true; return; }   // RUSHING ONE-TWO
      }
    }
    if (coltenPS(f) && !(oa && oa.type === 'attack' && oa.phase === 'active' && adx < 150)) {   // the POWER SWORD's own close-range kit
      if (f.ground && adx < 150 && Math.abs(dy) < 60 && Math.random() < 0.16) { ai.dir = 0; ai.down = true; ai.tapAtk = true; return; }   // TWIN CUT (front AND back)
      if (f.ground && adx < 90 && dy < -60 && dy > -240 && Math.random() < 0.25) { f.face = toward; ai.dir = 0; ai.up = true; ai.tapAtk = true; return; }   // SKY PIERCE
      if (!f.ground && adx < 60 && dy > 40 && dy < 260 && f.x > STAGE.x + 30 && f.x < STAGE.x + STAGE.w - 30 && Math.random() < 0.3) { ai.dir = 0; ai.down = true; ai.tapAtk = true; return; }   // DOWNWARD THRUST (only over the stage)
    }
    if (!snipe) {
      if (!coltenPS(f) && adx < 120 && dy < -50 && dy > -300 && (f.ground || !f.upSpecialUsed) && Math.random() < 0.16 + 0.2 * L.aggro) { f.face = toward; ai.dir = 0; ai.up = true; ai.tapSpc = true; return; }   // UP K as an ATTACK: they're above him - the jump pack rips him up through them
      if ((f.fury || 0) >= COLTEN_FURY.max && !(f.furyT > 0) && adx < 520 && Math.random() < 0.5) { ai.down = true; ai.tapSpc = true; return; }   // MORALE: set it off
      if (!(f.furyT > 0) && (f.fury || 0) < COLTEN_FURY.max - 25 && adx > 560 && f.ground && !(oa && oa.type === 'attack') && Math.random() < 0.06) { ai.dir = 0; ai.tapTaunt = 1; return; }   // FOR THE EMPEROR (fills it)
      if (f.colGun !== 'none' && !coltenFist(f) && f.ground && adx > 40 && adx < 170 && Math.abs(dy) < 50 && Math.random() < 0.22) { f.face = toward; ai.dir = toward; ai.tapSpc = true; return; }   // CROSS SLASH in (it chains itself - see aiInput)
      if (rifle) {}                                                    // (transformed: his gun is the .50 cal - that is for range)
      else if (f.colGun === 'plasma') {                                // the PLASMA PISTOL: from range, a charged shot (never held long enough to overheat)
        if (adx > 160 && adx < 760 && Math.abs(dy) < 60 && (f.plEnergy ?? PLASMA.energy) > 6 && Math.random() < 0.3) { f.face = toward; ai.dir = 0; ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = 0.15 + Math.random() * 0.8; return; }
      } else if (f.colGun === 'flamer') {                              // the HAND FLAMER: up close, HOLD it on them
        if (adx < 190 && Math.abs(dy) < 70 && (f.flFuel ?? FLAMER.fuel) > 0.2 && Math.random() < 0.45) { f.face = toward; ai.dir = 0; ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = 0.35 + Math.random() * 0.6; return; }
      } else if (coltenFist(f)) {                                      // the POWER FIST: no gun - the SKYWARD TOSS up close (more if they're holding shield)
        if (adx > 30 && adx < 110 && Math.abs(dy) < 60 && !(time - (o.tossAt ?? -99) < FIST_TOSS.again) && Math.random() < (o.shielding ? 0.5 : 0.1)) { f.face = toward; ai.dir = 0; ai.tapSpc = true; return; }
      } else if (f.colGun === 'none') {                                // the POWER SWORD: the Warlock Blade - a big lunging cut from mid range
        if (adx > 220 && adx < STAGE.w * 0.6 && Math.abs(dy) < 60 && Math.random() < 0.14) { f.face = toward; ai.dir = toward; ai.tapSpc = true; return; }   // (the SWORD BEAM)
        if (adx > 90 && adx < 210 && Math.abs(dy) < 60 && Math.random() < ((f.psStore || 0) > 0.5 ? 0.25 : 0.06)) { f.face = toward; ai.dir = 0; ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = (f.psStore || 0) > 0 ? 0 : 0.05 + Math.random() * 0.2; return; }   // (SOVEREIGN SLAM - quick ones; stored power: always worth it)
        if (f.ground && adx > 260 && adx < 560 && Math.abs(dy) < 50 && Math.random() < 0.1) { f.face = toward; ai.dir = toward; ai.tapAtk = true; return; }   // WARLOCK LUNGE in from range   // (SOVEREIGN SLAM up close)
      } else if (adx > 230 && adx < 720 && Math.abs(dy) < 60 && (f.bolts ?? BOLTER.mag) > 0 && Math.random() < 0.38) { f.face = toward; ai.dir = 0; ai.tapSpc = true; return; }   // the BOLTER
      if (!coltenFist(f) && f.ground && !f.running && adx > 260 && adx < 600 && Math.abs(dy) < 60 && Math.random() < 0.14) {   // JUMP PACK CHARGE in
        ai.dir = toward; ai.tapAtk = true; ai.holdBtn = 'atk'; ai.hold = 0.08 + adx / 1500; return;
      }
      if (f.ground && adx < 78 && Math.abs(dy) < 40 && !(oa && oa.type === 'attack' && oa.phase !== 'end') && Math.random() < 0.28) { ai.tapGrab = true; return; }   // his throws are strong
    }
  }
  // LANCE: someone's KI-MARKED and not right next to him = INSTANT TRANSMISSION to them (hop first if on the ground)
  const marked = f.look && f.look.kiMark ? kiMarkTarget(f) : null;
  if (marked && Math.hypot(marked.x - f.x, marked.y - f.y) > 170 && Math.random() < 0.3) {
    if (f.ground) { ai.tapJump = true; return; }
    if (canAirDodge(f)) { ai.tapBlock = true; return; }
  }

  // COLBALIAS - THE GAZE-SWAP SACRIFICE (what real players do): mark them with the gaze, jump off the stage on
  // purpose, fall until JUST above the death line... then SWAP - he's back on the stage, they're left falling to
  // their doom. Rare on Normal / Hard, regular on Master, all the time on Impossible. (Only with no clones out,
  // since the gaze would mark a clone instead. The rest of it runs every frame in aiSafety.)
  if (f.look && f.look.demonMeter && !f.minion && !ai.sac && L.sac && f.ground && !f.onPlatform && !(f.arcadeBoss && f.bossSwapUsed) &&
      (f.gazeCD || 0) <= 0 && !f.gazeMark && o && !o.minion && o.y <= STAGE.y + 5 && o.x > STAGE.x + 60 && o.x < STAGE.x + STAGE.w - 60 &&
      (o.damage >= 25 || L.precog) && Math.random() < Math.max(0.01, L.sac) * L.think * 10 * (o.dodgeCount >= airDodgeMax(o) ? 5 : 0.25)) {   // (far more often now)   // (x4: the set-up is only there a fraction of the time)
      // (and he picks his moment: far more likely once they've burned their Z vanishes - then they can't get back up)
    ai.sac = { phase: 'mark', t: 0, target: o }; f.gazeFoe = true;
    ai.up = true; ai.tapSpc = true; return;
  }
  // COLBALIAS fights at RANGE with his clones: summons whenever he can (more often when they get close, so a
  // clone is always between them), then hangs back and shoots while the clones do the up-close work
  if (f.look && f.look.demonMeter && !f.minion) {
    // (patience comes FIRST: up close he'd rather stand ready to perfect-block than back off - see COLB_PARRY)
    if (f.ground && adx < 160 && Math.abs(dy) < 60 && !(oa && (oa.type === 'hitstun' || oa.type === 'parried' || oa.type === 'dizzy')) &&
        !(f.opening > 0) && Math.random() < L.defend * 0.6) { f.face = toward; ai.dir = 0; return; }
    const n = cloneCount(f);
    const canSummon = (f.cloneCD || 0) <= 0 && (n < cloneMax(f) || ((f.demon || 0) >= 100 && n === cloneMax(f))) && f.dodgeCount <= airDodgeMax(f) - 2;   // (keeps 2 Z vanishes for getting home)
    if (canSummon && adx < 900 && Math.abs(dy) < 260 && Math.random() < (adx < 180 ? 0.55 : 0.3)) {   // (SPAMS them)
      f.face = toward; ai.down = true; ai.tapSpc = true; return;
    }
    if (n > 0 && adx < 240 && Math.abs(dy) < 160 && !(oa && (oa.type === 'hitstun' || oa.type === 'dizzy')) && Math.random() < COLBALIAS_AI.backOff) {
      ai.dir = safeDir(f, -toward);                                       // back off - let the clones keep them busy
      if (f.ground && Math.random() < 0.12) ai.tapJump = true;
      return;
    }
    if (n > 0 && adx >= 240 && adx < 750 && Math.abs(dy) < 120 && Math.random() < 0.12) {
      f.face = toward; ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = Math.random() * 0.5; return;   // Hellfire Shot from range
    }
  }
  // SEVON: TOTAL CONCENTRATION - go into it from a safe distance when he's under the limit, drop out of it once
  // the strain has him close to the limit (then fight his way back down with J hits)
  if (f.look && f.look.totalConc && !f.minion && !(oa && oa.type === 'attack' && adx < 200)) {
    if (!f.tc && f.damage < TC.maxEnter - 40 && adx > 260 && Math.random() < 0.05) { ai.down = true; ai.tapSpc = true; return; }
    if (f.tc && f.damage > TC.maxEnter - 20 && Math.random() < 0.05) { ai.down = true; ai.tapSpc = true; return; }
  }
  // AIDEN: low on HYPE and safely far away = TAUNT to pump it back up
  if (f.look && f.look.hype && f.ground && (f.hype || 0) < 60 && adx > 420 && !(oa && oa.type === 'attack') && Math.random() < 0.04) {
    ai.tapTaunt = 1 + Math.floor(Math.random() * 3); return;
  }
  if (jrAI(f, ai, o, adx, dy, toward, oa)) return;                // (LANCE JR: Burning Attack)
  // LANCE: safely far away and his meter isn't full = hold down K for the KI CHARGE (it lets go when the hold runs out,
  // and the shield reflex still pops him out of it if something's coming)
  const cbCharge = aiCbLive(f) && aiCbHold(f);                   // (a comeback stock: charging toward the meter it needs - more eagerly, with less room)
  if (CHARACTERS[f.char].uiTransform && f.ground && !f.transformed && (f.ult || 0) < ULT_MAX && adx > (cbCharge ? 340 : 480) && !(oa && oa.type === 'attack') && Math.random() < (cbCharge ? 0.3 : 0.18)) {
    ai.down = true; ai.dir = 0; ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = 1.2 + Math.random() * 2.3; return;
  }
  if (ultBallMode() && f.ultBall && Math.random() < 0.08 && aiUltGo(f, ai, o, adx, dy, toward, oa, true)) return;   // ULT BALL: any of their ultimates that reaches them from here   // (Lance: half the time his side one, Night Lion)   // ULT BALL: use it once they're in range
  // COLBALIAS (two bars): transforms as soon as a bar's full; transformed, his ults lock on by themselves, so any range will do
  if (f.look && f.look.doubleUlt) {
    const left = (f.ult || 0) - (f.tfFloor || 0);
    if (!f.transformed && f.ult >= (aiCbHold(f) ? ULT_MAX : ULT_MAX / 2) && Math.random() < 0.5) { ai.tapUlt = true; return; }   // (on his last stock: a bar's kept back for his COMEBACK - it only takes one)
    if (f.transformed && left > 0 && adx < 700 && (left < 12 || Math.random() < 0.05)) { if (Math.random() < 0.5) ai.down = true; ai.tapUlt = true; return; }
  }
  // TRANSFORM as soon as the meter is full
  else if (!f.transformed && f.ult >= ULT_MAX && !aiCbHold(f) && Math.random() < 0.5 &&   // (not while it's saving the meter for its COMEBACK)
           !(f.char === 'LANCE' && (f.lanceForm || 0) >= 2 && !(adx < 520 && Math.abs(dy) < 60 && f.face === toward))) { ai.tapUlt = true; return; }   // (Lance's Ultra Instinct is a dash: lined up first)
  // ULTIMATE while transformed: EVERY ultimate they've got is in play (I, DOWN + I, UP + I, SIDE + I) - out of the ones that
  // can reach them from here, one at RANDOM (see aiUltPick). Mostly fights transformed, cashes the rest in before it runs out.
  if (f.transformed && f.ult > 0 && !(f.look && f.look.doubleUlt) && (f.ult < 25 || (f.char !== 'COLBY' && Math.random() < 0.08)) && aiUltGo(f, ai, o, adx, dy, toward, oa, f.ult < 25)) return;   // (COLBY: he fights alongside his scythe clone the whole way and cashes the ult in at the end - that's what sends it away)

  // COLBALIAS - his own move choices (the generic ones throw away his kit: charged Red Chidoris point blank, clone dives
  // at nothing): up close he starts the CLONE STRING (and follows it through) or detonates clones that are on them;
  // the headbutt when they're right above; Red Chidori from MID range; the Falcon Dive only when they're below him;
  // the Clone Flail / Swipe when they're beside / above him in the air.
  if (f.look && f.look.demonMeter && !f.minion) {
    const rr = Math.random();
    // PATIENCE: up close he often just stands his ground, waiting for YOU to commit - so he can perfect-block it
    // (see COLB_PARRY) and punish. Higher difficulties wait more.
    if (f.ground && adx < 160 && Math.abs(dy) < 60 && !(oa && (oa.type === 'hitstun' || oa.type === 'parried' || oa.type === 'dizzy')) &&
        !(f.opening > 0) && Math.random() < L.defend * 0.6) {
      f.face = toward; ai.dir = 0; return;
    }
    if (f.ground && adx < 110 && Math.abs(dy) < 50) {
      const cloneOnThem = fighters.some(c => c.minion && c.owner === f && !c.strikeClone && !c.dead && Math.hypot(c.x - o.x, c.y - o.y) < 100);
      f.face = toward;
      if (cloneOnThem && rr < 0.4) { ai.down = true; ai.tapAtk = true; }            // KATSU
      else if (o.shielding && rr < 0.7) ai.tapGrab = true;
      else if (rr < 0.8) ai.tapAtk = true;                                          // the clone string
      else ai.tapGrab = true;
      return;
    }
    if (f.ground && adx < 80 && dy < -60 && dy > -220) { ai.up = true; ai.tapAtk = true; return; }   // headbutt
    if (f.ground && adx > 150 && adx < 430 && Math.abs(dy) < 40 && rr < 0.3) {    // Red Chidori, lightly charged
      f.face = toward; ai.dir = toward; ai.tapAtk = true; ai.holdBtn = 'atk'; ai.hold = 0.08 + Math.random() * 0.22; return;
    }
    if (!f.ground) {
      if (adx < 140 && dy > 70 && dy < 420 && rr < 0.2) { ai.down = true; ai.tapAtk = true; return; }   // Falcon Dive onto them (now and then - it was a quarter of everything he did)
      if (adx < 110 && Math.abs(dy) < 110) {
        if (dy < -40) ai.up = true;                                                 // Clone Swipe overhead
        else if (rr < 0.5) ai.dir = f.face === toward ? toward : -toward;           // knuckle / back kick
        ai.tapAtk = true; return;                                                   // (no direction = Clone Flail)
      }
    }
  }
  // GRAB: beats shields - grab anyone hiding behind one, and sometimes just mix it in up close
  if (f.ground && adx < 70 && Math.abs(dy) < 30 && f.face === toward &&
      Math.random() < (o.shielding ? 0.75 : 0.12)) {
    ai.tapGrab = true;
    return;
  }

  // 2) PUNISH: opponent is stuck (shield broken, landing, end of a move)
  const stuck = oa && (oa.type === 'dizzy' || oa.type === 'parried' || oa.type === 'land' || (oa.type === 'attack' && oa.phase === 'end'));

  // Dash kick from mid range to close the gap
  if (f.moveset.sideGround.dash && f.ground && adx > 110 && adx < 260 && Math.abs(dy) < 40 && Math.random() < 0.3) {
    ai.dir = toward; ai.tapAtk = true;
    return;
  }

  // 3a) SCYTHE RANGE: characters whose K button is a melee weapon swing from further out
  const scythe = !f.moveset.neutralRanged.fire;
  // COLBY holding the scythe for a while: throw it (side K) to switch to his bare-handed game
  if (bareFighter && !f.noScythe && f.ground && ai.armedSince && time - ai.armedSince > 4 && adx < 500 && Math.abs(dy) < 60 &&
      f.x + toward * 600 > stageL() + 60 && f.x + toward * 600 < stageR() - 60 && Math.random() < 0.3) {
    ai.dir = toward; ai.tapSpc = true; return;
  }
  // COLBY bare-handed up close: his punch / kick game (J), plus the bare K moves
  if (bareFighter && f.noScythe && f.ground && adx < 150 && Math.abs(dy) < 60 && Math.random() < 0.55) {
    const hovering = scythes.some(q => q.owner === f && q.state === 'hover');   // (side K would just call it back)
    const rr = Math.random();
    f.face = toward;
    if (adx < 80 && rr < 0.3 && !scythes.some(q => q.owner === f && q.state === 'stuck' && Math.hypot(q.x - f.x, q.y - (f.y - 20)) < SCYTHE_THROW.pickup)) ai.tapSpc = true;   // K: the kick string (not by the scythe: that picks it up)
    else if (adx < 80 && rr < 0.45) ai.tapAtk = true;                     // Jajanken
    else if (rr < 0.65) { ai.dir = toward; ai.tapAtk = true; }           // side J (dash kick / straight)
    else if (rr < 0.8) { ai.down = true; ai.tapSpc = true; }             // down K (dash chokeslam)
    else if (rr < 0.9 && !hovering) { ai.dir = toward; ai.tapSpc = true; }   // side K (Annihilator)
    else { ai.up = true; ai.tapAtk = true; }                             // up J (Heaven Splitter)
    return;
  }
  if (scythe && !(bareFighter && f.noScythe) && f.ground && adx < 135 && adx > 45 && Math.abs(dy) < 60 && Math.random() < 0.5) {
    const rr = Math.random();
    if (stuck || o.damage > 70) {                                         // charged long stride to KO
      ai.dir = toward; ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = 0.2 + Math.random() * 0.5;
    } else if (rr < 0.5) { ai.dir = toward; ai.tapSpc = true; }          // long stride reap
    else if (rr < 0.75) { ai.down = true; ai.tapSpc = true; }            // grim sweep
    else if (f.face === toward) ai.tapSpc = true;                        // reaper arc
    else { ai.dir = toward; ai.tapSpc = true; }
    return;
  }

  // FLAME KING: a ZONER. He sets everything up from range - fireballs, Fire Bolt, the Falcon Kick in - and only gets in
  // with his fists to COMBO: when they're caught (burning, buried, in hitstun) - or when he's cornered and has to.
  if (f.char === 'FLAMEKING' && !f.minion) {
    const myBomb = projectiles.find(q => q.kind === 'fkBomb' && q.owner === f && Math.abs(q.x - f.x) < FK_BOMB.blastR + 45 && (q.y > f.y - 200 || !f.ground) && Math.abs(q.y - (f.y - 40)) < FK_BOMB.blastR + 160);
    if (myBomb && Math.random() < (myBomb.life < 0.5 ? 1 : 0.8)) {                                          // HIS OWN bomb's about to go: get clear of it (it'd burn him)
      const away = Math.sign(f.x - myBomb.x) || -toward, room = away > 0 ? STAGE.x + STAGE.w - f.x : f.x - STAGE.x;
      ai.dir = room > 90 ? away : -away; ai.run = true; if (f.ground && Math.abs(f.x - myBomb.x) < 50 && Math.random() < 0.4) ai.tapJump = true;
      return;
    }
  }
  // FLAME KING vs an ARMORED attack coming at him (Hunter's Haymaker, a Broly Express...): don't trade into it - his hits
  // won't stop it. Shield it up close, or get out of its way. Decided once per attack.
  if (f.char === 'FLAMEKING' && !f.minion && oa && oa.type === 'attack' && oa.move && oa.move.armor && !oa.move.hunterUlt && oa.phase !== 'end' &&
      adx < 300 && Math.abs(dy) < 110 && Math.sign(f.x - o.x) === o.face && !f.action) {
    if (ai.armRespFor !== oa) { ai.armRespFor = oa; ai.armResp = Math.random() < 0.45 + 0.45 * L.defend; }
    if (ai.armResp) {
      ai.tapAtk = ai.tapSpc = ai.tapGrab = false;
      const room = -toward > 0 ? STAGE.x + STAGE.w - f.x : f.x - STAGE.x;
      if (f.ground && (adx < 150 || room < 150)) ai.block = true;                         // too close to run: SHIELD it
      else if (f.ground) { ai.dir = -toward; ai.run = true; if (Math.random() < 0.35) { ai.tapJump = true; ai.jumpHold = 0.3; } }   // back off out of reach
      else if (canAirDodge(f)) { ai.tapBlock = true; ai.dir = -toward; }
      return;
    }
  }
  // ...and HUNTER RUNNING at him (that run turns into the armored HAYMAKER): don't stand there - step back and zone
  if (f.char === 'FLAMEKING' && !f.minion && o.char === 'HUNTER' && o.running && Math.sign(o.vx) === Math.sign(f.x - o.x) && adx < 380 && adx > 120 &&
      f.ground && !f.action && Math.random() < 0.3 + 0.4 * L.defend) {
    const room = -toward > 0 ? STAGE.x + STAGE.w - f.x : f.x - STAGE.x;
    if (room > 200) { ai.dir = -toward; ai.run = true; if (Math.random() < 0.3) { ai.tapJump = true; ai.jumpHold = 0.3; } return; }
  }
  if (f.char === 'FLAMEKING' && !f.minion && Math.abs(dy) < 170) {
    const stuckO = !!(o.fkBurn || o.buryT > 0 || (oa && (oa.type === 'hitstun' || oa.type === 'dizzy' || oa.type === 'grabbed')));
    const behind = toward > 0 ? f.x - STAGE.x : STAGE.x + STAGE.w - f.x;          // (room behind him)
    if (stuckO) {
      if (f.ground && adx > 170 && adx < 600 && f.face === toward && Math.abs(dy) < 60 && Math.random() < 0.5) { ai.down = true; ai.tapAtk = true; return; }   // FALCON KICK in to start it (down J)
      if (adx > 150) { ai.dir = toward; ai.run = adx > 280; return; }            // get in there
      // (close: the melee below does the combo)
    } else if (projectiles.filter(q => q.kind === 'fkBomb' && q.owner === f).length < 2 && time - (ai.fkBombAt ?? -9) > 1.4 &&
               ((f.ground && adx < 210 && Math.random() < 0.3) || (!f.ground && dy > 50 && adx < 120 && Math.random() < 0.5))) {
      ai.fkBombAt = time; ai.down = true; ai.tapSpc = true; return;                // a FLAME BOMB: at his feet as they come in, or dropped on them from above
    } else if (adx < 210 && behind > 200 && Math.random() < 0.65) {
      ai.dir = -toward; if (f.ground && Math.random() < 0.3) ai.tapJump = true;     // too close and they're free: make space
      return;
    } else if (adx >= 210 && adx < 820) {
      if (f.face !== toward) { ai.dir = toward; return; }
      if (adx < FK_BOLT.range - 40 && !fkBoltOut(f) && Math.random() < 0.45) { ai.dir = toward; ai.tapSpc = true; return; }   // FIRE BOLT
      if (Math.random() < 0.55) { ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = 0.25 + Math.random() * 1.0; return; }       // a FIREBALL (charged a bit)
      if (adx < 320 && f.ground && Math.random() < 0.3) { ai.dir = -toward; return; }    // keep the gap
      return;                                                                     // (hold his ground: no rushing in)
    } else if (adx >= 820) { ai.dir = toward; return; }                           // walk into range
  }
  // 3) CLOSE RANGE on the ground
  if (f.ground && adx < 75 && Math.abs(dy) < 50) {
    if (stuck || (o.damage > 80 && r < 0.4)) {                           // charged side smash to KO
      ai.dir = toward; ai.tapAtk = true; ai.holdBtn = 'atk';
      ai.hold = stuck ? 0.1 + Math.random() * 0.3 : 0.3 + Math.random() * 0.5;
    } else if (r < 0.35 && f.face === toward) ai.tapAtk = true;          // jab
    else if (r < 0.6) { ai.dir = toward; ai.tapAtk = true; }             // side smash
    else if (r < 0.8) { ai.down = true; ai.tapAtk = true; }              // down smash (hits both sides)
    else { ai.up = true; ai.tapAtk = true; }                             // up smash
    return;
  }
  if (stuck && f.ground && adx < 250) { ai.dir = toward; return; }       // rush in

  // Opponent right above us: up smash
  if (f.ground && adx < 60 && dy < -50 && dy > -160) { ai.up = true; ai.tapAtk = true; return; }

  // 4) AERIALS when close in the air
  if (!f.ground && adx < 90 && Math.abs(dy) < 100) {
    if (dy < -45) ai.up = true;          // up air
    else if (dy > 45) ai.down = true;    // down air (spike!)
    else ai.dir = toward;                // forward air, or back air if facing away
    // Mix in air K moves (never with up - up + K is the recovery move)
    if (!ai.up && f.moveset.nairR && Math.random() < 0.45) ai.tapSpc = true;
    else ai.tapAtk = true;
    return;
  }
  // Air K from a bit further out: scythe reach / energy shots
  if (!f.ground && adx < (scythe ? 140 : 380) && Math.abs(dy) < 140 && f.moveset.fairR && Math.random() < 0.3) {
    if (dy > 60) ai.down = true; else ai.dir = toward;
    ai.tapSpc = true;
    return;
  }

  // RUNNING: SPRINT (hold the run button) to close the gap from mid / long range - and once in range, the RUNNING ATTACK
  // (side J on the run - each character's own, and most of them carry a lot of forward momentum, so it reaches)
  const runMove = f.moveset.runAttack || f.moveset.dashAttack;
  const runReach = runMove ? (runMove.travel ? 230 : runMove.lunge ? Math.min(240, 120 + runMove.lunge * 0.12) : 140) : 0;
  if (f.running && runMove && adx < runReach && adx > 30 && Math.abs(dy) < 50 && f.face === toward && Math.random() < 0.45 + 0.4 * L.aggro) {
    ai.dir = toward; ai.run = true; ai.tapAtk = true;
    return;
  }
  if (f.ground && adx > 200 && Math.abs(dy) < 120 && Math.random() < 0.35 + 0.5 * L.aggro) {   // too far: SPRINT in
    ai.dir = toward; ai.run = true;
    return;
  }
  if (f.running) { ai.dir = toward; ai.run = adx > 90; }

  // FLY DASH (Lance): rocket in from mid range for aggressive plays
  if (f.look && f.look.flyDash && adx > 200 && adx < 650 && Math.abs(dy) < 220 && (f.ground || !f.flyUsed) &&
      (f.flyCD || 0) <= 0 && Math.random() < 0.2 * L.aggro) {
    ai.flyTap = toward;
    return;
  }

  // 5) MID RANGE: shoot sometimes
  if (!scythe && adx > 220 && adx < 750 && Math.abs(dy) < 120 && r < 0.3 * L.aggro) {
    if (Math.random() < 0.5 && !(f.char === 'FLAMEKING' && (adx > FK_BOLT.range || fkBoltOut(f)))) {   // side ranged (FLAME KING: only in range, and when he hasn't got one out)
      ai.dir = toward; ai.tapSpc = true;
      if (f.moveset.sideRanged.rapid) { ai.holdBtn = 'spc'; ai.hold = 0.4 + Math.random() * 0.8; }   // hold the ki storm
    }
    else if (f.face === toward) { ai.tapSpc = true; ai.holdBtn = 'spc'; ai.hold = Math.random() * 0.7; } // energy ball
    else ai.dir = toward;
    return;
  }

  // Opponent below us while we're on a platform: drop down
  if (f.ground && f.onPlatform && dy > 60 && adx < 220) { ai.down = true; ai.tapDown = true; return; }

  // 6) APPROACH
  if (Math.random() < L.aggro) ai.dir = toward;
  if (f.ground && (dy < -70 || Math.random() < 0.12)) {                  // jump up to platforms / hop in
    ai.tapJump = true; ai.jumpHold = dy < -70 ? 0.3 : 0;
  } else if (!f.ground && dy < -90 && f.vy > 0 && f.airJumps > 0) {
    ai.tapJump = true; ai.jumpHold = 0.3;
  }
}

// THE GAZE-SWAP SACRIFICE, frame by frame: (1) the gaze lands on them -> (2) run off the nearest edge -> (3) fall,
// no jumps, no recovery... -> (4) just above the bottom death line: up K = SWAP. He ends up where they were (on the
// stage), they end up down there with his falling speed. Returns true while it's in charge of the inputs.
// It calls the whole thing off (and recovers normally) if he's hit, the mark is lost, or they've left the stage.
const SAC = { swapAbove: 300, giveUp: 7 };   // (swapAbove 150 -> 300: room to wait out a dodge's invincibility before it's too late)                   // swapAbove: how far above the bottom death line he swaps
function aiSacrifice(f, ai) {
  const S = ai.sac, a = f.action, t = S.target;
  S.t += STEP;
  const quit = () => { ai.sac = null; return false; };
  if (S.t > SAC.giveUp || !t || !fighters.includes(t) || t.respawnTimer > 0 || f.respawnTimer > 0) return quit();
  if (a && a.type === 'ledge' && S.phase !== 'mark') { ai.down = true; ai.dir = 0; ai.tapAtk = ai.tapSpc = ai.tapJump = false; return true; }   // (caught the ledge anyway: let go)
  if (a && (a.type === 'hitstun' || a.type === 'dizzy' || a.type === 'grabbed')) return quit();
  ai.tapAtk = ai.tapGrab = ai.tapBlock = false; ai.block = false; ai.hold = 0;
  if (S.phase === 'mark') {                                         // waiting for the gaze to land on THEM
    if (f.gazeMark && f.gazeMark.t === t) { S.phase = 'dive'; S.edge = f.x < W / 2 ? -1 : 1; }
    else if (f.gazeMark && f.gazeMark.t !== t) return quit();         // (it marked someone else)
    else if (S.t > 0.6) return quit();
    ai.dir = 0;                                                     // (leave the up K press from aiDecide alone - that IS the gaze)
    return true;
  }
  if (!f.gazeMark || f.gazeMark.t !== t || f.gazeMark.time < 0.8) return quit();   // mark gone / about to run out
  const theyreSafe = t.y <= STAGE.y + 5 && t.x > STAGE.x - 10 && t.x < STAGE.x + STAGE.w + 10;
  // WILL THE SWAP EVEN WORK? (the ARCADE BOSS only gets ONE off-stage swap a life; not into a KO; not while they're mid-transformation)
  // If not, call it off while he can still get back - don't jump to his death on a swap that'll fizzle.
  const swapOk = !(f.arcadeBoss && f.bossSwapUsed) && !powerUpLocked(t) &&
                 t.x > BLAST.left + 160 && t.x < BLAST.right - 160 && t.y < BLAST.bottom - 160 && t.y > BLAST.top + 160;
  if (!swapOk && f.y < STAGE.y + 260) return quit();
  if (S.phase === 'dive') {                                         // run straight off the edge
    ai.dir = S.edge; ai.up = false; ai.down = !f.ground; ai.tapSpc = false; ai.tapJump = false;   // (holding DOWN in the air = no ledge grab on the way past)
    if (!f.ground && (f.x < STAGE.x || f.x > STAGE.x + STAGE.w)) S.phase = 'fall';
    else if (!f.ground && f.y < STAGE.y - 40) ai.dir = S.edge;       // (still over the stage in the air: drift out)
    return true;
  }
  if (S.phase === 'fall') {                                         // drop... and swap at the last moment
    ai.dir = 0; ai.up = false; ai.down = true; ai.tapJump = false; ai.tapSpc = false;          // (down: never grabs the ledge, falls fast)
    if (!theyreSafe) {                                               // they left the stage too: if they're above him, swap now to escape
      if (!a && t.y < f.y - 150 && (f.gazeCD || 0) <= 0) { ai.up = true; ai.down = false; ai.tapSpc = true; ai.sac = null; return true; }
      return quit();
    }
    if (!a && f.y + Math.max(0, f.vy) * 0.1 >= BLAST.bottom - SAC.swapAbove && (f.gazeCD || 0) <= 0 && !isIntangible(t)) {   // (mid-dodge they can't be swapped: wait it out)
      ai.up = true; ai.down = false; ai.tapSpc = true;               // up K = SWAP
      ai.sac = null;
    }
    return true;
  }
  return quit();
}
// Every frame: get back to the stage if knocked off, and don't run off the edge.
// SKY SANCTUM: the dungeon UNDER the island is part of the stage - one long walk: TOP (the floor and everything over it)
// -> the SHAFT's ramp (in through the hole) -> THE CAVE -> THE FORK's ramp -> THE LOWER ISLAND. A CPU on a different level
// from whoever it's after walks that chain to them (down: into the hole, down the ramps; up: back up them, and a jump from
// the cave floor up onto the shaft's ramp) instead of standing over them, and down there it isn't "off the stage".
const SANC_ZONE = { TOP: 0, RAMP: 1, CAVE: 2, FORK: 3, LOW: 4 };
const sancRampY = x => 500 + (x - 380) / 440 * 240, sancForkY = x => 1020 - (x - 120) / 440 * 180;
function sanctumZone(q) {
  if (!stageDef || !stageDef.sanctum || !q) return null;
  const x = q.x, y = q.y;
  if (y <= STAGE.y + 5) return x > STAGE.x - 20 && x < STAGE.x + STAGE.w + 20 ? SANC_ZONE.TOP : null;
  if (x > 360 && x < 850 && y < sancRampY(Math.min(Math.max(x, 380), 820)) + 30) return SANC_ZONE.RAMP;
  if (x >= 560 && x < 1600 && y <= 862) return SANC_ZONE.CAVE;
  if (x >= 100 && x < 560 && y <= sancForkY(x) + 22 && y > 740) return SANC_ZONE.FORK;
  if (x > -680 && x < 120 && y <= 1042 && y > 700) return SANC_ZONE.LOW;
  return null;
}
const SANC_NAV = { close: 170, closeY: 130, hole: [430, 780], caveJumpX: 860 };
function aiSanctumNav(f, ai, o) {
  if (!stageDef || !stageDef.sanctum || !o) return;
  const a = f.action;
  if (a && !['run', 'land'].includes(a.type)) return;           // (busy - attacking, hit, dodging... - leave it be)
  const me = sanctumZone(f), them = sanctumZone(o);
  if (me === null || them === null) return;
  if (Math.abs(o.x - f.x) < SANC_NAV.close && Math.abs(o.y - f.y) < SANC_NAV.closeY) return;   // (right there: just fight)
  const [h0, h1] = stageHoles()[0] || [380, 830];
  if (me === SANC_ZONE.TOP && them === SANC_ZONE.TOP) {            // both up top, the HOLE between them: jump it (don't walk in)
    const side = f.x < h0 ? -1 : f.x > h1 ? 1 : 0, oside = o.x < h0 ? -1 : o.x > h1 ? 1 : 0;
    if (!f.ground && !a && f.x > h0 && f.x < h1 && oside && f.vy > 0 && f.y > STAGE.y - 90 && f.airJumps > 0) {   // (over it, dropping: the double jump the rest of the way)
      ai.dir = oside; ai.tapJump = true; ai.jumpHold = 0.3; ai.tapAtk = ai.tapSpc = false; return;
    }
    if (!side || !oside || side === oside || f.y < STAGE.y - 5) return;
    const edge = side < 0 ? h0 : h1, toward = -side;
    if (f.ground && Math.abs(f.x - edge) < 70 && (ai.dir === toward || Math.sign(f.vx) === toward)) {
      ai.dir = toward; ai.run = true; ai.tapJump = true; ai.jumpHold = 0.3; ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.flyTap = 0; ai.holdBtn = null;
    }
    return;
  }
  if (me === them) return;
  ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapBlock = false; ai.holdBtn = null; ai.hold = 0; ai.flyTap = 0; ai.block = false;
  ai.up = false; ai.down = false; ai.tapJump = false; ai.run = true;
  const deeper = them > me, go = x => { ai.dir = Math.abs(x - f.x) > 12 ? Math.sign(x - f.x) : 0; };
  if (me === SANC_ZONE.TOP) {                                      // DOWN: into the hole (over whichever end's nearer them)
    const hx = Math.min(SANC_NAV.hole[1], Math.max(SANC_NAV.hole[0], o.x));
    if (f.ground && f.onPlatform && f.y < STAGE.y - 5) { go(hx); if (Math.abs(f.x - hx) < 260) { ai.down = true; ai.tapDown = true; } return; }   // (up on a platform: drop off it)
    if (f.ground) go(hx); else { go(hx); ai.down = f.x > SANC_NAV.hole[0] && f.x < SANC_NAV.hole[1]; }
    if (f.ground && ai.dir === 0) ai.dir = Math.sign(hx - 600) || 1;   // (on the spot over the hole: just step in)
    return;
  }
  if (me === SANC_ZONE.RAMP) { ai.dir = deeper ? 1 : -1; return; }  // the shaft's ramp: right = down into the cave, left = up onto the floor (then the hole gets jumped, up top)
  if (me === SANC_ZONE.CAVE) {
    if (deeper) { go(500); if (!ai.dir) ai.dir = -1; return; }    // on to the fork (left, past the end of the cave floor)
    // UP: under the bottom of the shaft's ramp, then jump up onto it (heading left, up the slope)
    if (f.ground) {
      if (f.x > SANC_NAV.caveJumpX + 30) ai.dir = -1;
      else if (f.x < SANC_NAV.caveJumpX - 50) ai.dir = 1;         // (in from the fork side: over to the jump spot first)
      else { ai.dir = -1; ai.tapJump = true; ai.jumpHold = 0.3; }
    } else {
      ai.dir = -1;
      if (f.vy > 0 && f.y > sancRampY(Math.max(380, Math.min(820, f.x))) - 10 && f.airJumps > 0) { ai.tapJump = true; ai.jumpHold = 0.3; }
    }
    return;
  }
  if (me === SANC_ZONE.FORK) { ai.dir = deeper ? -1 : 1; return; }  // the fork's ramp: left = down to the lower island, right = up to the cave
  if (me === SANC_ZONE.LOW) {                                        // the lower island: right, up the fork
    ai.dir = 1;
    if (f.ground && f.onPlatform && f.onPlatform.tag === 'step') { ai.down = true; ai.tapDown = true; }
  }
}
function aiSafety(f, ai) {
  const a = f.action;
  ai.getOut = false;
  if (onGrass(f) && f.ground && !f.minion) {                    // MARTIAL ARENA: down on the grass - back up on the ring, now
    ai.dir = Math.sign(STAGE.x + STAGE.w / 2 - f.x) || 1; ai.tapJump = true; ai.jumpHold = 0.3; ai.tapAtk = ai.tapSpc = false; ai.block = false; return;
  }
  if (ai.sac && aiSacrifice(f, ai)) return;                       // Colbalias mid gaze-swap sacrifice (see aiDecide)
  if (a && (a.type === 'hitstun' || a.type === 'dizzy')) return;
  const offLeft = f.x < STAGE.x, offRight = f.x > STAGE.x + STAGE.w;
  if (sanctumZone(f) > 0) return;                                 // (SKY SANCTUM: down in the dungeon - that's still the stage)
  if (!f.ground && (offLeft || offRight || f.y > STAGE.y + 5)) {
    ai.block = false; ai.down = false; ai.hold = 0; ai.tapAtk = false; ai.tapSpc = false; ai.holdBtn = null;   // (no attacking / charging shots while trying to get home)
    // UNDER THE STAGE: straight OUT to the nearest side first (a Z vanish SIDEWAYS - going up only bangs his head on the
    // floor above him, over and over, till he's out of charges). Once he's clear of the edge: straight UP past the ledge, and
    // only THEN back in. (He sticks with the side he picked.)
    const mid = STAGE.x + STAGE.w / 2, clear = f.w / 2 + 34, below = f.y > STAGE.y + 5;
    const under = below && f.x > STAGE.x - clear && f.x < STAGE.x + STAGE.w + clear;
    if (!below) ai.outSide = 0; else if (under && !ai.outSide) ai.outSide = f.x < mid ? -1 : 1;
    const home = Math.sign(mid - f.x) || 1;
    const gap = offLeft ? STAGE.x - f.x : offRight ? f.x - (STAGE.x + STAGE.w) : 0;      // how far out past the edge
    const climb = below && !under && gap < 230;                                           // (right beside the wall: straight up it, not back in under)
    ai.up = false; ai.dir = under ? ai.outSide : climb ? 0 : home; ai.getOut = under;
    const C = f.char;
    // Captain Heel (Cross Chop dives back down) and Colbalias (the gaze is a lift + swap) don't have a normal
    // recovery move - they lean on Z VANISHES (and Colbalias's clone-boost headbutt) instead
    const zFirst = C === 'AIDEN' || C === 'COLBALIAS' || f.minion;
    const jumps = f.airJumps > -((f.look && f.look.extraJump) || 0);
    if (under && !a) {
      if (canAirDodge(f)) { ai.tapBlock = true; ai.up = false; ai.down = false; }         // Z VANISH, flat out to the side
      else if (f.vy > 60) { if (jumps) { ai.tapJump = true; ai.jumpHold = 0.15; } else if (!f.upSpecialUsed) { ai.up = true; ai.tapSpc = true; } }   // (no charges left: stay up while he drifts out)
    } else if (f.y > STAGE.y - 60 && f.vy > -160 && !a) {
      if (jumps) { ai.tapJump = true; ai.jumpHold = 0.3; }                                // double jump (and Hailie / Colten's extra one)
      else if (canAirDodge(f) && (zFirst || gap > 140 || f.y > STAGE.y + 40)) {           // Z VANISH back toward the stage
        ai.tapBlock = true; ai.up = f.y > STAGE.y - 120;
      }
      // (Colbalias: up K below = the DEMON'S GAZE: a lift - and a swap to his clone or whoever he's marked, often right back onto the stage)
      else if (!f.upSpecialUsed) { ai.up = true; ai.tapSpc = true; }                      // their up special
      else if (canAirDodge(f)) { ai.tapBlock = true; ai.up = true; }                      // every Z vanish charge left, until they're home
    }
    return;
  }
  if (f.ground && !f.onPlatform &&
      ((ai.dir < 0 && f.x < stageL() + 40) || (ai.dir > 0 && f.x > stageR() - 40))) ai.dir = 0;
}

// FINAL KAMEHAMEHA (Lance's ult - a one-hit KO, but slow and easy to read): every frame while someone's charging or firing
// it, CPUs in its path get out. It fires straight ahead in a band at his chest height and only KOs on its LAST tick, so:
//  - behind him = safe: stay there (no walking back round in front, no lunging attacks)
//  - close in front: ROLL straight through him just before it fires, ending up behind him
//  - further out: run at him while it charges and roll through; if there isn't time, jump as it fires and stay above it
//    (double jump, then Z vanish upward) until it's over
// How reliably they read it depends on their level (KAME_READ).
const KAME_READ = { EASY: 0.25, NORMAL: 0.55, HARD: 0.8, MASTER: 0.92, IMPOSSIBLE: 1, BOSS: 1, FERAL: 0.5 };
// THE CPU's ULTIMATES: every one they have (I / DOWN + I / UP + I / SIDE + I) - which of them can reach the target from here?
function aiUltFits(f, def, o, adx, dy, oa) {
  const lined = Math.abs(dy) < 55, dodging = !!(oa && ['spot', 'roll', 'air'].includes(oa.type));
  if (def.beamUlt) return (adx < 900 && lined) || (adx < 80 && dy < -120);                       // beams (they aim up / down by themselves)
  if (def.amaterasu) return adx < 950 && Math.abs(dy) < 60 && !o.amaBurn;
  if (def.kiBlade) return adx < 480 && lined && !dodging;
  if (def.nightLion) return adx < 620 && lined && !dodging;
  if (def.rush) return adx < 450 && lined && !dodging;
  if (def.ecw) return adx < 520 && Math.abs(dy) < 80 && !dodging && !o.jarred;   // (the wave rolls along the floor)
  if (def.godChidori) return adx < 520 && lined && !dodging;
  if (def.reaperGod) return adx < 320 && lined && !dodging;                                      // (a dash catch)
  if (def.hDome && !def.hZero) return adx < 950 && Math.abs(dy) < 45 && !dodging;                // (HALL OF PORTALS: a kunai, straight ahead)
  if (def.dragon || def.megazord || def.cAirStrike || def.hKunaiUlt || def.hDome || def.statue || def.legion) return adx < 1000;   // (reach them anywhere)
  if (def.broadside) return true;                                                                // (he shoots at them wherever they go)
  if (def.ship) return adx < 700 && Math.abs(dy) < 140;
  if (def.cOnePunch) return Math.hypot(adx, dy) < ONE_PUNCH.range - 60;
  if (def.hRasenDrop) return adx < 900 && Math.abs(dy) < 260;
  if (def.hunterMove === SEVON_TIGER_MOVE) return adx < TIGER.range - 40 && lined;
  if (def.hunterMove === LANCE_FINAL_EXPLOSION) return adx < 300 && Math.abs(dy) < 260;
  if (def.hunterMove === HUNTER_ERASER || def.hunterMove === HUNTER_ROAR) return adx < 850 && lined;
  return adx < 140 && Math.abs(dy) < 40;                                                        // (the rest: a lunge - right in front)
}
// pick one at random from the ones that fit, and press it. sure = go now (else the "from anywhere" ones are saved for later)
function aiUltGo(f, ai, o, adx, dy, toward, oa, sure) {
  const C = CHARACTERS[f.char];
  if (f.hForm === 3 && C.l3Ult) { f.face = toward; ai.dir = 0; ai.up = ai.down = false; ai.tapUlt = true; return true; }   // (Hunter at Legendary 3: always the Dragon Fist)
  const opts = [['ult', C.ult], ['alt', C.altUlt], ['up', C.upUlt], ['side', C.sideUlt]].filter(([, d]) => d && aiUltFits(f, d, o, adx, dy, oa));
  if (!opts.length) return false;
  const anywhere = d => d.dragon || d.megazord || d.cAirStrike || d.hKunaiUlt || (d.hDome && d.hZero) || d.broadside;
  if (!sure && opts.every(([, d]) => anywhere(d)) && Math.random() > 0.05) return false;   // (only the reach-anywhere ones fit: not the moment he transforms)
  const [k, d] = opts[Math.floor(Math.random() * opts.length)];   // (an EVEN chance of each one that fits)
  f.face = toward;
  ai.dir = k === 'side' ? toward : 0; ai.up = k === 'up'; ai.down = k === 'alt';
  ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.holdBtn = null; ai.tapUlt = true;
  ai.lastUlt = k;
  return true;
}
function aiDodgeKame(f, ai, level) {
  if (f.minion || f.respawnTimer > 0) return false;
  const o = fighters.find(q => q !== f && !allies(f, q) && q.respawnTimer <= 0 && q.action && q.action.type === 'ultBeam');
  if (!o) return false;
  const a = o.action, U = CHARACTERS[o.char].ult || {};
  if (ai.kameFor !== a) { ai.kameFor = a; ai.kameRead = (f.beamHits || 0) > 0 || Math.random() < (KAME_READ[level] ?? 0.6); }   // (hit by one before: ALWAYS reads it now)
  if (!ai.kameRead) return false;
  const fa = f.action;
  if (fa && (fa.type === 'hitstun' || fa.type === 'dizzy' || fa.type === 'grabbed' || fa.type === 'thrown')) return false;
  // A SAIYAN with his own beam ult ready answers it with one - into a BEAM CLASH (decided once per ult)
  const bcMine = bcSaiyan(f) || !!(CHARACTERS[f.char].ult || {}).fkBeam;   // (FLAME KING answers with Prominence Burn)
  const bcReady = ultBallMode() ? !!f.ultBall : f.transformed && f.ult > 0;
  if (!a.aim && bcMine && bcReady && !fa && !ult && Math.sign(f.x - o.x) === o.face && Math.abs(f.x - o.x) > 300) {
    if (ai.bcUltFor !== a) { ai.bcUltFor = a; ai.bcUlt = Math.random() < 0.5 + 0.4 * (KAME_READ[level] ?? 0.6); }
    if (ai.bcUlt) {
      f.face = Math.sign(o.x - f.x) || f.face;
      ai.tapAtk = ai.tapSpc = ai.tapGrab = false; ai.holdBtn = null; ai.dir = 0; ai.up = false;
      ai.down = f.char === 'HUNTER';                                 // (Hunter: down + ult = the Gigantic Roar beam)
      ai.tapUlt = true; return true;
    }
  }
  if (a.aim) {                                                     // aimed UP / DOWN: a column - just get out from over / under him
    const colX = o.x + o.face * 8, inCol = Math.abs(f.x - colX) < 44 + f.w / 2 + 10;
    const inDir = a.aim < 0 ? f.y < o.y - 20 : f.y - hurtH(f) > o.y - 40;
    ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapUlt = false; ai.holdBtn = null;
    if (inCol && inDir) { ai.dir = f.x >= colX ? 1 : -1; if (f.ground && !fa) { ai.tapBlock = true; } else if (!f.ground && canAirDodge(f) && !fa) { ai.tapBlock = true; ai.up = false; ai.down = false; } }
    else if (Math.abs(f.x - colX) < 140 && ai.dir === Math.sign(colX - f.x)) ai.dir = 0;   // (don't wander back into it)
    return true;
  }
  const front = Math.sign(f.x - o.x) === o.face;                   // (the beam only goes the way he's facing)
  const bandTop = o.y - 62 - 44, bandBot = o.y - 62 + 44;
  const inBand = f.y >= bandTop && f.y - hurtH(f) <= bandBot;
  const left = a.phase === 'charge' ? (U.windTime || 1.15) - a.t : -a.t;   // (seconds until it fires; negative = firing)
  ai.tapAtk = ai.tapSpc = ai.tapGrab = ai.tapUlt = false; ai.holdBtn = null; ai.block = false;
  if (!front) {                                                    // BEHIND HIM: safe - stay there
    if (ai.dir === o.face) ai.dir = 0;
    if (Math.abs(f.x - o.x) < 40) ai.dir = -o.face;                 // (step a little further round the back)
    return true;
  }
  const dist = Math.abs(f.x - o.x), toward = -o.face;
  if (f.ground) {
    if (dist < 250 && left < 0.45 && !fa) { ai.tapBlock = true; ai.dir = toward; ai.down = false; ai.up = false; return true; }   // ROLL through him
    const runTime = dist / Math.max(400, f.stats.runSpeed);
    if (a.phase === 'charge' && runTime < left - 0.15) { ai.dir = toward; return true; }      // there's time: run in to roll through
    if (left < 0.12 && inBand) { ai.tapJump = true; ai.jumpHold = 0.35; ai.dir = 0; return true; }   // no time: jump it
    ai.dir = 0; return true;
  }
  // in the air (jumped it / was already up): stay above the band until it's over
  if (a.phase === 'fire' || left < 0.3) {
    const sinking = f.vy > -150 && f.y > bandTop - 90;
    if (sinking) {
      if (f.airJumps > 0) { ai.tapJump = true; ai.jumpHold = 0.3; }
      else if (canAirDodge(f) && !fa) { ai.tapBlock = true; ai.up = true; ai.dir = toward; }
    }
  }
  return true;
}

// =====================================================================
//  DEMOS: press 1 (clash) or 2 (perfect block + counter) to watch them in slow motion.
//  The game "presses the buttons" for both fighters at exactly the right moment.
// =====================================================================
const SLOWMO = 0.3;          // slow-motion speed (M toggles it any time)
const DEMO_LENGTH = 2.6;     // seconds of game time each demo runs
let timeScale = 1;
let demo = null;
function startDemo(kind) {
  const [p, c] = fighters;
  for (const f of fighters) { resetFighter(f, false); f.disp = null; }
  projectiles.length = 0; ghosts.length = 0; clashText = null;
  p.x = W / 2 - (kind === 'clash' ? 70 : kind === 'ult' ? 60 : 35); c.x = W / 2 + (kind === 'clash' ? 70 : kind === 'ult' ? 60 : 35);
  p.face = 1; c.face = -1;
  if (kind === 'ult') { p.ult = ULT_MAX; c.damage = 60; }      // P1 gets a full meter for the demo
  demo = { kind, t: 0, fired: new Set() };
  if (kind === 'broly') {                                        // P1 plays Lance for this one (switched back after)
    demo.restoreChar = p.char;
    if (p.char !== 'LANCE') setCharacter(p, 'LANCE');
    c.damage = 40;
  }
  timeScale = kind === 'ult' ? 1 : kind === 'broly' ? 0.5 : SLOWMO;   // the ultimate is already cinematic - normal speed
}
function endDemo() {
  if (demo && demo.restoreChar && fighters[0].char !== demo.restoreChar) { setCharacter(fighters[0], demo.restoreChar); resetFighter(fighters[0], false); }
  demo = null; timeScale = 1;
}
function demoInput(f) {
  const inp = emptyInput();
  const i = fighters.indexOf(f), other = fighters[1 - i];
  const toward = Math.sign(other.x - f.x) || 1;
  const once = (key) => { if (demo.fired.has(key)) return false; demo.fired.add(key); return true; };
  if (demo.kind === 'clash') {
    // Both swing their side attack on the exact same frame
    if (demo.t >= 0.4 && once('atk' + i)) { inp.dir = toward; inp.atkTap = inp.atkHeld = true; }
  } else if (demo.kind === 'ult') {
    if (i === 0 && demo.t >= 0.3 && once('transform')) inp.ultTap = true;   // P1 transforms...
    if (i === 0 && demo.t >= 0.9 && once('ult')) inp.ultTap = true;         // ...then fires the ultimate
  } else if (demo.kind === 'broly') {
    // Lance grabs, then holds down = Broly Slam
    if (i === 0 && demo.t >= 0.25 && once('grab')) inp.grabTap = true;
    if (i === 0 && demo.t >= 0.5) inp.down = true;
  } else {
    // CPU (fighter 2) throws a side attack; P1 raises the shield just before it lands
    const swing = 0.4, startup = fighters[1].moveset.sideGround.startup;
    if (i === 1 && demo.t >= swing && once('swing')) { inp.dir = toward; inp.atkTap = inp.atkHeld = true; }
    if (i === 0 && demo.t >= swing + startup - 0.05 && demo.t < swing + 0.9) {
      inp.blockHeld = true;
      if (once('block')) inp.blockTap = true;
    }
  }
  return inp;
}

function cycleCharacter(f) {
  const i = CHAR_NAMES.indexOf(f.char);
  setCharacter(f, CHAR_NAMES[(i + 1) % CHAR_NAMES.length]);
  resetFighter(f, false);
}

