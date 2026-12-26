// =====================================================================
//  DOODLE BROTHERS - ONLINE PLAY (up to 8 players, teams, couch players + online friends together)
//
//  Peer-to-peer: one player HOSTS (gets a 5-letter code), friends JOIN with that code. Everyone connects
//  to the host (WebRTC, through PeerJS's free matchmaking server). The online lobby IS the normal character
//  select screen: the 8 player cards are the room's 8 seats. Each computer can bring more than one player
//  (couch players: press A on another controller), friends online fill the other seats, and the host
//  fills any empty seat with a CPU. The host picks stage / stocks / TEAMS.
//
//  Netcode = LOCKSTEP with input delay: only button presses are sent, never positions. Every game runs
//  the exact same fight from the exact same inputs (and the same shared random numbers), so they stay
//  identical. Guests send their presses to the host, and the host RELAYS everyone's presses to everyone.
//  Your own presses are applied a few game steps late (the "delay", set from the worst ping) so everyone
//  else's presses for that step have time to arrive. If they haven't arrived, the game waits.
//  CPUs need no inputs: their AI runs inside the shared fight, identically on every computer.
//  A checksum of the fight is compared every second to catch the games drifting apart (DESYNC).
//
//  ROLLBACK (the default - the host can switch the room to DELAY): your own presses happen almost straight away
//  (RB.delay steps), and the game never stops to wait for a friend's presses - it GUESSES them (whatever they were
//  holding last). Every step is saved (rbSave in index.html). When their real presses arrive and the guess was wrong,
//  the game loads the save from that step and quietly REPLAYS up to now with the right presses (rbLoad / rbReplay).
//  It only waits if someone's presses fall more than RB.maxBack steps behind.
//
//  TWO CHANNELS: the normal connection delivers everything, in order - so ONE lost packet holds up every press behind it
//  until it's been sent again. So presses ALSO go down a FAST channel (openFast) that never waits and never re-sends:
//  every packet carries the last FAST_KEEP steps, so if one is lost the very next one fills the hole. The normal
//  connection is still there as the backup.
//  PACING: each side says how far ahead of the other's presses it is running. The difference is who is really AHEAD -
//  only then does anybody's game speed get nudged (see netPace). A slow connection alone never slows the game down.
// =====================================================================
(() => {
  const PREFIX = 'stickman-brawl-v1-';            // PeerJS ids: PREFIX + 5-letter room code
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';  // (no I / O, they look like 1 / 0)
  const HASH_EVERY = 120;                          // compare fight checksums every 120 steps (1 second)
  const STALL_DROP = 10;                           // seconds of waiting for a player before giving up
  const SLOTS = 8;
  const RB = { delay: 2, maxBack: 28 };          // ROLLBACK: our own input delay (steps), how far back it can rewind (steps)

  // Which version of the game this is: everyone must run the same one (any change to the game
  // changes the fight, so mismatched versions would drift apart). release.ps1 writes the new number in here.
  const GAME_VERSION = '0.7.160';
  const BUILD = 'v' + GAME_VERSION;
  const APP_VERSION = (window.appInfo && window.appInfo.version) || 'dev';

  // ---------- shared random numbers ----------
  function makeRng(seed) {
    let a = seed >>> 0;
    const r = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.state = () => a;
    r.set = v => { a = v; };                       // (rollback: put the random numbers back exactly as they were at an earlier step)
    return r;
  }

  // ---------- inputs: packed small to send, unpacked the same way everywhere ----------
  const BITS = ['up', 'down', 'jumpTap', 'jumpHeld', 'blockTap', 'blockHeld', 'dirTap', 'downTap',
                'atkTap', 'atkHeld', 'spcTap', 'spcHeld', 'grabTap', 'ultTap', 'walk', 'full', 'ultHeld', 'cHeld', 'runHeld'];   // (runHeld = the RUN key)   // (walk / full = the analog stick; ultHeld = Colbalias's hold-to-transform; cHeld = the C-stick held = CHARGING a move)
  function enc(inp) {
    let b = 0;
    BITS.forEach((k, i) => { if (inp[k]) b |= 1 << i; });
    const c = inp.cFlick ? [inp.cFlick.btn === 'atk' ? 1 : 2, inp.cFlick.dir | 0, inp.cFlick.up ? 1 : 0, inp.cFlick.down ? 1 : 0] : 0;
    return [b, inp.dir | 0, inp.flyTap | 0, c, inp.taunt | 0];
  }
  function dec(e) {
    const inp = emptyInput();
    BITS.forEach((k, i) => { inp[k] = !!(e[0] & (1 << i)); });
    inp.dir = e[1]; inp.flyTap = e[2];
    if (e[3]) inp.cFlick = { btn: e[3][0] === 1 ? 'atk' : 'spc', dir: e[3][1], up: !!e[3][2], down: !!e[3][3] };
    inp.taunt = e[4] | 0;
    return inp;
  }
  // Inputs that arrive during a hit-freeze are saved up and used on the next real step (like offline)
  function mergeIn(a, b) {
    if (!a) return b;
    const m = { ...b };
    for (const k of BITS) if (k.endsWith('Tap') && a[k]) m[k] = true;
    if (!m.flyTap && a.flyTap) m.flyTap = a.flyTap;
    if (!m.cFlick && a.cFlick) m.cFlick = a.cFlick;
    if (!m.taunt && a.taunt) m.taunt = a.taunt;
    return m;
  }
  // one of THIS computer's players: their own device + their own CONTROLS PRESET
  function sampleLocal(p) {
    const binds = profileOf(p.profile);
    if (p.dev && p.dev.startsWith('pad')) return padInput(+p.dev.slice(3), binds);
    return keyboardInput(binds);
  }

  // A checksum of everything that matters in the fight (positions, damage, lives, meters, the random numbers)
  function simHash() {
    let s = '' + time.toFixed(4) + '|' + simRngState();
    for (const f of fighters) {
      s += '|' + [f.x, f.y, f.vx, f.vy, f.damage, f.stocks, f.ult, f.face, f.action ? f.action.type : '-', f.char === 'COLTEN' ? f.colMelee + '/' + f.colGun : '']
        .map(v => typeof v === 'number' ? (isFinite(v) ? v.toFixed(3) : String(v)) : v).join(',');
    }
    for (const f of fighters) s += f.ultBall ? 'U' : '-';
    s += '|' + projectiles.length + '|' + ubTimer.toFixed(3) + '|' + ultBalls.map(B => B.x.toFixed(2) + ',' + B.hp.toFixed(2)).join(';') + '|' + cShips.length;
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h;
  }
  const simRngState = () => (netplay && netplay.rng ? netplay.rng.state() : 0);

  // ---------- the room: 8 seats ----------
  // slot = { kind: 'human' | 'cpu' | 'empty', owner (which computer: 0 = host), name, char, team, level, build, ping }
  const emptySlot = i => ({ kind: 'empty', owner: null, name: 'P' + (i + 1), char: null, alt: 0, melee: null, gun: null, team: i % 4, level: 'AI NORMAL', build: null, ping: 0 });   // (melee / gun: COLTEN's loadout)
  function newState(role) {
    return {
      role, mid: role === 'host' ? 0 : -1, me: role === 'host' ? 0 : -1, inRoom: false,
      peer: null, conn: null, conns: new Map(), nextMid: 1, connected: false, active: false,
      code: '', ping: 0, name: loadName(),
      slots: Array.from({ length: SLOTS }, (_, i) => emptySlot(i)),
      opts: { stage: gameOptions.stage || 0, stocks: gameOptions.stocks || 3, teams: !!gameOptions.teams, turbo: false },
      pendingDevs: [], pings: {}, sent: {}, lastRoster: '',
    };
  }
  function loadName() { try { return (localStorage.getItem('stickman-brawl-name') || 'PLAYER').slice(0, 12); } catch (e) { return 'PLAYER'; } }
  function saveName(n) { try { localStorage.setItem('stickman-brawl-name', n); } catch (e) {} }
  const isMine = (N, s) => s.kind === 'human' && s.owner === N.mid;
  const mySlots = N => N.slots.map((s, i) => isMine(N, s) ? i : -1).filter(i => i >= 0);

  // Local test mode (?nettest in the address): tabs / frames on this computer talk through BroadcastChannels
  const LOCAL_TEST = /[?&]nettest/.test(location.search);
  const LOCAL_LOSS = +((location.search.match(/[?&]loss=(\d+)/) || [])[1] || 0) / 100;   // (local test: % of packets lost)
  const LOCAL_LAG = +((location.search.match(/[?&]lag=(\d+)/) || [])[1] || 0);   // (local test: fake a laggy connection - ms each way, plus jitter)
  function localPeer(id) {
    // a tiny fake of the bits of PeerJS we use
    const handlers = {};
    const peer = { id, open: true, on: (ev, fn) => { handlers[ev] = fn; }, destroy() { if (peer.bc) peer.bc.close(); }, connect(target) { return localConn(id, target, true); } };
    peer.bc = new BroadcastChannel('sb-lobby-' + id);
    peer.bc.onmessage = e => { if (e.data.hello && handlers.connection) handlers.connection(localConn(id, e.data.from, false)); };
    setTimeout(() => handlers.open && handlers.open(id), 50);
    return peer;
  }
  function localConn(me, them, initiator) {
    const h = {};
    const ch = new BroadcastChannel('sb-conn-' + [me, them].sort().join('-'));
    let lastAt = 0;
    const send = d => {                               // (with ?lag=: arrives late and jittery - but in order, like a real connection)
      if (!LOCAL_LAG) return ch.postMessage({ from: me, d });
      let wait = LOCAL_LAG + realRandom() * LOCAL_LAG * 0.6;
      while (LOCAL_LOSS && realRandom() < LOCAL_LOSS) wait += LOCAL_LAG * 2 + 60;   // (lost: noticed and sent again - everything behind it waits)
      const at = Math.max(performance.now() + wait, lastAt); lastAt = at;
      setTimeout(() => { try { ch.postMessage({ from: me, d }); } catch (e) {} }, at - performance.now());
    };
    const sendFast = d => {                           // (the FAST channel: may be lost, may overtake)
      if (realRandom() < LOCAL_LOSS) return;
      setTimeout(() => { try { ch.postMessage({ from: me, d }); } catch (e) {} }, LOCAL_LAG + realRandom() * LOCAL_LAG * 0.6);
    };
    const c = { sendFast, open: false, on: (ev, fn) => { h[ev] = fn; }, send, close() { ch.postMessage({ from: me, bye: 1 }); ch.close(); h.close && h.close(); } };
    ch.onmessage = e => {
      if (e.data.from === me) return;
      if (e.data.bye) { h.close && h.close(); return; }
      if (e.data.syn) { if (!c.open) { c.open = true; ch.postMessage({ from: me, syn: 1 }); h.open && h.open(); } return; }
      h.data && h.data(e.data.d);
    };
    if (initiator) {
      const lobby = new BroadcastChannel('sb-lobby-' + them);
      lobby.postMessage({ hello: 1, from: me }); lobby.close();
      const knock = () => { if (!c.open) { ch.postMessage({ from: me, syn: 1 }); setTimeout(knock, 150); } };
      setTimeout(knock, 100);
    }
    return c;
  }
  // THE FAST CHANNEL (see the top): opened by both sides, on the same number, as soon as the normal connection is up
  const FAST_KEEP = 30, FAST_ID = 100;
  function openFast(conn, onMsg) {
    if (conn.sendFast) return;
    try {
      const dc = conn.peerConnection.createDataChannel('db-fast', { negotiated: true, id: FAST_ID, ordered: false, maxRetransmits: 0 });
      dc.onmessage = e => { let m = null; try { m = JSON.parse(e.data); } catch (_) {} if (m) onMsg(m); };
      conn.sendFast = m => { if (dc.readyState === 'open' && dc.bufferedAmount < 32768) dc.send(JSON.stringify(m)); };
    } catch (e) { console.warn('[online] no fast channel:', e && e.message); }   // (not supported: the normal connection still carries everything)
  }
  function fastTo(conn, m) { if (conn && conn.sendFast && conn.open !== false) { try { conn.sendFast(m); } catch (e) {} } }
  function makePeer(id) {
    if (LOCAL_TEST) return localPeer(id || ('guest' + Math.floor(realRandom() * 1e6)));
    if (typeof Peer === 'undefined') throw new Error('PeerJS did not load');
    return id ? new Peer(id, { debug: 1 }) : new Peer({ debug: 1 });
  }
  const randomCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(realRandom() * CODE_CHARS.length)]).join('');

  // Your own couch setup + options are kept while you're online, and put back when you leave the room
  let saved = null;
  function saveLocalSetup() {
    if (saved) return;
    saved = { turbo, gore, stage: gameOptions.stage, stocks: gameOptions.stocks, teams: gameOptions.teams,
              players: players.map(p => ({ ...p, cur: { ...p.cur } })), showControls };
    if (watchMode) setWatchMode(false);
  }

  // ---------- HOST ----------
  function host() {
    leave(true);
    saveLocalSetup();
    netplay = newState('host');
    const N = netplay;
    N.code = randomCode();
    N.connected = true; N.inRoom = true;                  // (the host is "in" its own room straight away)
    // everyone already sitting at this computer keeps their seat; CPUs stay too (friends who join take a CPU's seat)
    syncFromPlayers();
    ui.show('room');
    let peer;
    try { peer = makePeer(PREFIX + N.code); } catch (e) { return fail('Could not start online play: ' + e.message); }
    N.peer = peer;
    peer.on('open', () => flash('ROOM ' + N.code + ' IS OPEN - CLICK INVITE TO COPY AN INVITE FOR YOUR FRIENDS'));
    peer.on('connection', conn => {
      const slot = freeSeat();
      if (slot < 0 || N.active) {                         // room full (or mid-match)
        conn.on('open', () => { try { conn.send({ k: 'full', why: N.active ? 'busy' : 'full' }); } catch (e) {} setTimeout(() => { try { conn.close(); } catch (e) {} }, 300); });
        return;
      }
      const mid = N.nextMid++;
      N.slots[slot] = { ...emptySlot(slot), kind: 'human', owner: mid, name: 'P' + (slot + 1), team: N.slots[slot].team };   // reserve a seat
      N.conns.set(mid, conn);
      roomChanged();
      // a connection that never finishes opening gives the seat back (the guest will retry on a new one)
      setTimeout(() => {
        if (netplay === N && N.conns.get(mid) === conn && !conn.open && !N.active) machineLeft(mid, true);
      }, 8000);
      conn.on('data', m => hostData(mid, m));
      conn.on('open', () => openFast(conn, m => { if (netplay === N && N.conns.get(mid) === conn && m.k === 'in') hostData(mid, m); }));
      const gone = () => { if (netplay === N && N.conns.get(mid) === conn) machineLeft(mid); };
      conn.on('close', gone); conn.on('error', gone);
    });
    peer.on('error', err => {
      if (err && err.type === 'unavailable-id') { const keep = saved; saved = null; leave(true); saved = keep; return host(); }   // code taken: new one
      if (err && err.type === 'peer-unavailable') return;                         // (a guest that vanished)
      fail(netError(err));
    });
    N.pinger = setInterval(() => { for (const c of N.conns.values()) if (c.open !== false) try { c.send({ k: 'ping', t: performance.now() }); } catch (e) {} }, 1000);
  }
  // a seat for someone joining: an empty one first, otherwise a CPU's
  function freeSeat() {
    const N = netplay;
    if (tagOn()) return N.slots[1].kind === 'human' ? -1 : 1;   // (TAG TEAM ARCADE: just the partner's seat)
    const e = N.slots.findIndex(s => s.kind === 'empty');
    return e >= 0 ? e : N.slots.findIndex(s => s.kind === 'cpu');
  }
  function sendTo(mid, m) { const c = netplay && netplay.conns.get(mid); if (c) { try { c.send(m); } catch (e) {} } }
  function broadcast(m, exceptMid = -1) { const N = netplay; if (!N) return; for (const [mid, c] of N.conns) if (mid !== exceptMid && c.open !== false) { try { c.send(m); } catch (e) {} } }
  function broadcastRoster() {
    const N = netplay;
    N.lastRoster = JSON.stringify([N.slots, N.opts]);
    broadcast({ k: 'roster', slots: N.slots.map(s => ({ ...s })), opts: { ...N.opts } });
  }
  function hostData(mid, m) {
    const N = netplay;
    if (!N || !m || typeof m !== 'object') return;
    const owned = i => N.slots[i] && N.slots[i].kind === 'human' && N.slots[i].owner === mid;
    switch (m.k) {
      case 'hello': {
        const name = String(m.name || '').toUpperCase().slice(0, 12) || 'PLAYER';
        N.slots.forEach((s, i) => { if (owned(i)) { s.name = name; s.build = m.build; } });
        // more players at that computer (couch players): give them seats too, while there are any
        for (let k = 0; k < Math.min(3, m.extra | 0); k++) {
          const i = freeSeat(); if (i < 0) break;
          N.slots[i] = { ...emptySlot(i), kind: 'human', owner: mid, name: 'P' + (i + 1), build: m.build, team: N.slots[i].team };
        }
        sendTo(mid, { k: 'welcome', mid });
        roomChanged(); broadcastRoster(); menuSfx('pick');
        flash(name + ' JOINED THE ROOM');
        break;
      }
      case 'addlocal': {                                  // another controller at that computer wants in
        const i = N.active ? -1 : freeSeat();
        if (i < 0) { sendTo(mid, { k: 'flash', text: 'THE ROOM IS FULL' }); break; }
        const b = N.slots.find((s, k) => owned(k));
        N.slots[i] = { ...emptySlot(i), kind: 'human', owner: mid, name: 'P' + (i + 1), build: b ? b.build : null, team: N.slots[i].team };
        roomChanged(); broadcastRoster(); break;
      }
      case 'droplocal':                                   // a couch player at that computer stepped out
        if (!N.active && owned(m.p) && N.slots.filter((s, k) => owned(k)).length > 1) { N.slots[m.p] = emptySlot(m.p); roomChanged(); broadcastRoster(); }
        break;
      case 'ping': sendTo(mid, { k: 'pong', t: m.t }); break;
      case 'pong': {                                      // (remembers recent spikes: a slowly-fading worst ping)
        const ping = Math.round(performance.now() - m.t);
        N.slots.forEach((s, i) => { if (owned(i)) s.ping = Math.max(ping, Math.round((s.ping || 0) * 0.8)); });
        const P = N.pings[mid] || (N.pings[mid] = []); P.push(ping); if (P.length > 9) P.shift();   // (the last few: the usual ping is read off these, spikes ignored)
        break;
      }
      case 'pick':
        if (N.active || !owned(m.p)) break;
        N.slots[m.p].char = ROSTER.includes(m.char) ? m.char : null; N.slots[m.p].alt = m.alt ? 1 : 0;
        Object.assign(N.slots[m.p], roomKit(m));        // (COLTEN's loadout - only ever real weapons)
        if ([0, 1, 2, 3].includes(m.team)) N.slots[m.p].team = m.team;
        roomChanged(); broadcastRoster(); break;
      case 'in': {                                        // a guest's presses: keep them, and pass them on to everyone else
        if (!N.active || m.g !== N.gameId) break;       // (late, from the last match)
        const ps = {};
        for (const k in m.ps) if (owned(+k)) ps[k] = m.ps[k];
        storeInputs(m.t0, ps);
        if (typeof m.ah === 'number') N.ahs[mid] = m.ah;
        const out = { k: 'in', g: m.g, f: m.f, t0: m.t0, ps };
        if (m.f) { for (const [id, c] of N.conns) if (id !== mid) fastTo(c, out); } else broadcast(out, mid);   // (passed on down the same channel it came in on)
        break;
      }
      case 'hash': if (N.active) checkHash(m.t, m.h); break;
      case 'leave': machineLeft(mid); break;
      case 'vpick': {                                     // a guest moved / locked their stage vote
        const V = stageVote;
        if (N.active || !V || !V.net || !owned(m.p) || V.winner >= 0) break;
        if (Number.isInteger(m.cur)) V.cur[m.p] = m.cur;
        if (Number.isInteger(m.vote)) V.vote[m.p] = m.vote; else delete V.vote[m.p];
        broadcast({ k: 'vstate', cur: V.cur, vote: V.vote });
        break;
      }
    }
  }
  // a whole computer left (closed the game / lost the connection): its seats empty out
  function machineLeft(mid, quiet) {
    const N = netplay;
    const c = N.conns.get(mid);
    N.conns.delete(mid);
    if (c) { try { c.close(); } catch (e) {} }
    const theirs = N.slots.map((s, i) => s.kind === 'human' && s.owner === mid ? i : -1).filter(i => i >= 0);
    const name = theirs.length ? N.slots[theirs[0]].name : 'A player';
    for (const i of theirs) N.slots[i] = emptySlot(i);
    if (N.active) {                                       // mid-match: the match is over for everyone
      broadcast({ k: 'abort', why: name + ' left the match.' });
      endMatchBack(name + ' left the match.');
    } else { roomChanged(); broadcastRoster(); if (!quiet) flash(name + ' LEFT THE ROOM'); }
  }

  // ---------- GUEST ----------
  function join(code) {
    // accepts the bare code, or a whole pasted invite ("...CODE: ABCDE")
    const up = String(code || '').toUpperCase();
    const m = up.match(/CODE[^A-Z]*([A-Z]{5})\b/);
    code = m ? m[1] : up.replace(/[^A-Z]/g, '');
    if (code.length !== 5) { flash('Codes are 5 letters'); return; }
    tagLeaveMenus();
    leave(true);
    saveLocalSetup();
    netplay = newState('guest');
    const N = netplay;
    N.code = code;
    // everyone at this computer comes along (couch players), each with their own controller + preset
    N.pendingDevs = players.filter(localHuman).map(p => ({ dev: p.dev, profile: p.profile }));
    if (!N.pendingDevs.length) N.pendingDevs = [{ dev: 'keyboard', profile: 'DEFAULT' }];
    ui.show('connecting');
    let peer;
    try { peer = makePeer(null); } catch (e) { return fail('Could not start online play: ' + e.message); }
    N.peer = peer;
    // Connecting peer-to-peer sometimes needs a second try: if we're not in the room after a few seconds,
    // drop that attempt and try again (5 tries before giving up)
    const attempt = n => {
      if (netplay !== N || N.inRoom) return;
      const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      N.conn = conn;
      const mine = () => netplay === N && N.conn === conn;
      conn.on('open', () => {
        if (!mine()) return;
        N.connected = true;
        openFast(conn, m => { if (mine() && m.k === 'in') guestData(m); });
        conn.send({ k: 'hello', build: BUILD, version: APP_VERSION, name: N.name, extra: N.pendingDevs.length - 1 });
        if (N.pinger) clearInterval(N.pinger);
        N.pinger = setInterval(() => { try { conn.send({ k: 'ping', t: performance.now() }); } catch (e) {} }, 1000);
      });
      conn.on('data', m => { if (mine()) guestData(m); });
      conn.on('close', () => { if (mine() && N.inRoom) dropped('The host closed the room.'); });
      conn.on('error', () => { if (mine() && N.inRoom) dropped('Lost the connection to the host.'); });
      setTimeout(() => {
        if (!mine() || N.inRoom) return;
        try { conn.close(); } catch (e) {}
        N.connected = false;
        if (n < 5) { flash('Still connecting... (try ' + (n + 1) + ' of 5)'); attempt(n + 1); }
        else fail('Could not reach that room. Check the code, and that your friend is still hosting.');
      }, 6000);
    };
    peer.on('open', () => attempt(1));
    peer.on('error', err => fail(netError(err)));
  }
  function toHost(m) { const N = netplay; if (N && N.conn && N.connected) { try { N.conn.send(m); } catch (e) {} } }
  function guestData(m) {
    const N = netplay;
    if (!N || !m || typeof m !== 'object') return;
    switch (m.k) {
      case 'welcome': N.mid = m.mid; N.inRoom = true; ui.show('room'); menuSfx('pick'); flash('YOU JOINED ROOM ' + N.code + ' - PICK YOUR FIGHTER'); break;
      case 'full': fail(m.why === 'busy' ? 'That room is in the middle of a match - try again in a minute.' : 'That room is full.'); break;
      case 'roster': N.slots = m.slots; N.opts = m.opts; if (N.inRoom && !N.active) { roomChanged(); tagApply(N.opts.tag); } break;   // (tag: the host's TAG TEAM ARCADE - see js/41-tag-arcade.js)
      case 'flash': flash(m.text); break;
      case 'ping': toHost({ k: 'pong', t: m.t }); break;
      case 'pong': N.ping = Math.round(performance.now() - m.t); break;
      case 'start': beginMatch(m); break;
      case 'vote': if (!N.active) { ui.hide(); openStageVote(m.voters || []); } break;       // the host opened the STAGE VOTE
      case 'vstate': {                                    // everyone's votes, from the host (our own players keep where they are)
        const V = stageVote; if (!V || !V.net) break;
        const mine = mySlots(N);
        for (const k in m.cur) if (!mine.includes(+k)) V.cur[k] = m.cur[k];
        for (const k of V.voters) if (!mine.includes(k)) { if (m.vote && m.vote[k] !== undefined) V.vote[k] = m.vote[k]; else delete V.vote[k]; }
        break;
      }
      case 'vend': { const V = stageVote; if (V && V.net) { V.winner = m.winner; V.counts = m.counts; V.tie = !!m.tie; V.rnd = !!m.rnd; V.endT = 0; menuSfx('go'); } break; }
      case 'in': if (N.active && m.g === N.gameId) { storeInputs(m.t0, m.ps); if (m.ah && typeof m.ah[N.mid] === 'number') N.ahs[0] = m.ah[N.mid]; } break;
      case 'hash': if (N.active) checkHash(m.t, m.h); break;
      case 'abort': endMatchBack(m.why || 'The match was stopped.'); break;
    }
  }
  function netError(err) {
    const t = err && err.type;
    if (t === 'peer-unavailable') return 'No room with that code. Check the code and that your friend is hosting.';
    if (t === 'network' || t === 'server-error' || t === 'socket-error') return 'Could not reach the matchmaking server. Check your internet connection.';
    if (t === 'browser-incompatible') return 'Online play is not supported here.';
    return 'Connection problem' + (t ? ' (' + t + ')' : '') + '.';
  }

  // ---------- keeping the select screen and the room in step ----------
  // room -> the select screen's 4 player cards
  function roomChanged() {
    const N = netplay;
    if (!N) return;
    const fresh = [];
    N.slots.forEach((s, i) => {
      const p = players[i];
      if (isMine(N, s)) {
        if (N.role === 'host') return;                    // (the host's own seats are driven by its select screen)
        if (!p.mineSeat) {                                 // a seat that just became ours: hand it a controller
          fresh.push(i);
          Object.assign(p, { mineSeat: true, remote: false, off: false, cpu: false, char: s.char, alt: s.alt || 0, team: s.team, carry: i,
                             cur: { x: cardRect(i).x + cardRect(i).w / 2, y: 300 } });
        }
        p.name = s.name;
        return;
      }
      p.mineSeat = false;
      if (s.kind === 'human') {
        Object.assign(p, { remote: true, cpu: false, off: false, dev: null, char: s.char, alt: s.alt || 0, ...roomKit(s), team: s.team, name: s.name, carry: i });
      } else if (N.role === 'host') {
        if (p.remote) Object.assign(p, { remote: false, cpu: true, off: s.kind === 'empty', dev: null, char: s.char, alt: s.alt || 0, ...roomKit(s), name: 'P' + (i + 1), carry: i });
      } else {
        Object.assign(p, { remote: false, cpu: true, off: s.kind === 'empty', dev: null, char: s.char, alt: s.alt || 0, ...roomKit(s), team: s.team, level: s.level,
                           name: s.kind === 'cpu' ? 'CPU' : 'P' + (i + 1), carry: i });
      }
    });
    for (const i of fresh) {                                // our new seats get the controllers waiting for them
      const d = N.pendingDevs.shift() || { dev: players.some(q => q.dev === 'keyboard' && localHuman(q)) ? null : 'keyboard', profile: 'DEFAULT' };
      players[i].dev = d.dev; players[i].profile = d.profile || 'DEFAULT';
      if (!d.dev) players[i].off = true;                    // (nothing left to play it with)
    }
    N.me = mySlots(N)[0] !== undefined ? mySlots(N)[0] : N.me;
    if (N.role === 'guest') { gameOptions.stage = N.opts.stage; gameOptions.stocks = N.opts.stocks; gameOptions.teams = !!N.opts.teams; netTurbo = !!N.opts.turbo; gameOptions.netcode = N.opts.rollback === false ? 'DELAY' : 'ROLLBACK'; }
  }
  // the select screen -> the room (run every frame on the select screen while in a room)
  function syncFromPlayers() {
    const N = netplay;
    if (!N || !N.inRoom || N.active) return;
    if (N.role === 'host') {
      let firstLocal = true;
      players.forEach((p, i) => {
        const s = N.slots[i];
        if (s.kind === 'human' && s.owner !== 0) return;  // a guest's seat: theirs to change
        if (p.off) { if (s.kind !== 'empty') N.slots[i] = emptySlot(i); N.slots[i].team = p.team || 0; return; }
        if (p.cpu) { N.slots[i] = { ...emptySlot(i), kind: 'cpu', name: 'CPU', char: p.char, alt: p.alt || 0, ...roomKit(p), team: p.team || 0, level: p.level }; return; }
        const name = firstLocal ? N.name : 'P' + (i + 1);
        firstLocal = false;
        p.name = name;
        N.slots[i] = { ...emptySlot(i), kind: 'human', owner: 0, name, char: p.char, alt: p.alt || 0, ...roomKit(p), team: p.team || 0, build: BUILD };
      });
      N.opts = { stage: gameOptions.stage || 0, stocks: gameOptions.stocks, teams: !!gameOptions.teams, turbo: !!netTurbo, rollback: gameOptions.netcode !== 'DELAY',
                rules: tagOn() ? { mode: arcadeRules, freq: 'low' } : { mode: curRules().mode, freq: curRules().freq || 'med' }, tag: tagNetState() };   // (the GAME RULES: the host's current preset)   // (TURBO: the host's choice, for everyone)
      if (JSON.stringify([N.slots, N.opts]) !== N.lastRoster) broadcastRoster();
    } else {
      for (const i of mySlots(N)) {
        const p = players[i];
        if (p.off) { if (!N.sent[i] || !N.sent[i].drop) { N.sent[i] = { drop: true }; toHost({ k: 'droplocal', p: i }); } continue; }
        const want = { char: p.char || null, alt: p.alt || 0, team: p.team || 0, ...roomKit(p) };
        const was = N.sent[i];
        if (!was || was.char !== want.char || was.alt !== want.alt || was.team !== want.team || was.melee !== want.melee || was.gun !== want.gun) { N.sent[i] = want; toHost({ k: 'pick', p: i, ...want }); }
      }
    }
  }
  // a new controller pressed A on a guest's computer: ask the host for another seat
  function addLocal(dev) {
    const N = netplay;
    if (!N || N.role !== 'guest' || !N.inRoom) return;
    if (N.pendingDevs.some(d => d.dev === dev)) return;
    N.pendingDevs.push({ dev, profile: 'DEFAULT' });
    toHost({ k: 'addlocal' });
    flash((dev === 'keyboard' ? 'KEYBOARD' : 'CONTROLLER ' + (+dev.slice(3) + 1)) + ' IS JOINING THE ROOM...');
  }
  // INVITE (in a room): opens your friends list - one click invites a friend (see FRIENDS). Copying the code is still there.
  function invite() {
    const N = netplay;
    if (!N) return;
    menuSfx('pick');
    lastFriendsOpen = performance.now();
    ui.show('friends');
    checkFriends();
  }
  let lastFriendsOpen = 0;
  function copyRoomInvite() {
    const N = netplay;
    if (!N) return;
    const msg = 'Come fight me in Doodle Brothers! Open the game, click ONLINE, then JOIN with CODE: ' + N.code;
    try { navigator.clipboard.writeText(msg); flash('INVITE COPIED - PASTE IT TO YOUR FRIENDS (ROOM CODE ' + N.code + ')'); }
    catch (e) { flash('ROOM CODE: ' + N.code + ' - SEND IT TO YOUR FRIENDS'); }
    menuSfx('pick');
  }
  function leaveRoom() {
    const N = netplay;
    if (!N) return;
    if (N.role === 'guest') toHost({ k: 'leave' });
    leave(false);
    flash('YOU LEFT THE ONLINE ROOM');
    menuSfx('back');
  }

  // ---------- the match ----------
  function versionProblem() { const N = netplay; return N.slots.find(s => s.kind === 'human' && s.build && s.build !== BUILD); }
  function hostStart(votedStage) {
    const N = netplay;
    if (!N || N.role !== 'host' || N.active) return;
    if (votedStage === undefined) {
      syncFromPlayers();
      if (!allReady()) return;
      const bad = versionProblem();
      if (bad) { flash(bad.name + ' HAS A DIFFERENT VERSION OF THE GAME - EVERYONE UPDATE FIRST'); return; }
      // the STAGE SELECT is always next: everyone votes (the host keeps the count)
      const voters = N.slots.map((s, i) => s.kind === 'human' ? i : -1).filter(i => i >= 0);
      broadcast({ k: 'vote', voters });
      ui.hide(); openStageVote(voters);
      return;
    }
    // input delay: a guest's presses go guest -> host -> other guests, so allow for the worst round trip
    const worst = Math.max(80, ...N.slots.filter(s => s.kind === 'human').map(s => s.ping || 0));
    const relay = N.conns.size > 1 ? worst : worst / 2;
    const delay = clamp(Math.ceil((relay + 40) / (STEP * 1000)), 5, 40);   // (+40ms of headroom for ping spikes)
    // song = the battle song EVERYONE hears this match (the host's next pick) - so the big moments line up for everybody
    // ROLLBACK's own delay: 2 steps - a little more on a really slow connection, so there's less to guess
    const usual = Math.max(0, ...[...N.conns.keys()].map(id => { const P = [...(N.pings[id] || [])].sort((a, b) => a - b); return P.length ? P[P.length >> 2] : 80; }));
    const rbDelay = clamp(RB.delay + Math.round(((N.conns.size > 1 ? usual : usual / 2) - 90) / 25), RB.delay, 4);
    const m = { k: 'start', rbDelay, seed: (realRandom() * 2 ** 32) >>> 0, slots: N.slots.map(s => ({ ...s })), opts: { ...N.opts }, gore, delay, song: nextBattleSong() };
    if (Number.isInteger(votedStage) && votedStage >= 0) m.opts.stage = votedStage;    // (the stage everyone voted for)
    if (!(m.opts.stage >= 0)) m.opts.stage = Math.floor(realRandom() * STAGE_LIST.length);
    broadcast(m);
    beginMatch(m);
    if (N.conns.size) N.holdUntil = performance.now() + Math.min(250, usual / 2);   // (the others only hear about it now: start when they do)
  }
  // TAG TEAM ARCADE: the host starts the round - no stage vote, and the partner fights as who the run started with
  function startTag(stage) {
    const N = netplay;
    if (!N || N.role !== 'host' || N.active) return;
    const bad = versionProblem();
    if (bad) { flash(bad.name + ' HAS A DIFFERENT VERSION OF THE GAME - EVERYONE UPDATE FIRST'); return; }
    const p = players[1]; syncFromPlayers();
    Object.assign(N.slots[1], { char: p.char, alt: p.alt || 0, team: 0, ...roomKit(p) });
    hostStart(stage);
  }
  // ---------- the online STAGE VOTE (see openStageVote in the game) ----------
  function voteSend(p, cur, vote) {
    const N = netplay; if (!N) return;
    const V = stageVote;
    if (N.role === 'host') { if (V) broadcast({ k: 'vstate', cur: V.cur, vote: V.vote }); }
    else toHost({ k: 'vpick', p, cur, vote: Number.isInteger(vote) ? vote : null });
  }
  function voteEnd(winner, counts, tie, rnd) { const N = netplay; if (N && N.role === 'host') broadcast({ k: 'vend', winner, counts, tie, rnd: !!rnd }); }
  function beginMatch(m) {
    stageVote = null;
    const N = netplay;
    N.slots = m.slots; N.opts = m.opts;
    netSong = Number.isInteger(m.song) ? m.song : -1;   // (the host's battle song for this match)
    if (battleMusic.el) { try { battleMusic.el.pause(); } catch (e) {} battleMusic.el = null; battleMusic.song = -1; }   // (a song still fading out from last match: gone, so everyone starts the same one)
    N.humans = m.slots.map((s, i) => s.kind === 'human' ? i : -1).filter(i => i >= 0);
    N.mine = mySlots(N);
    // rebuild every fighter from scratch, so nothing left over from earlier games can differ
    fighterPool.forEach((f, i) => {
      for (const k of Object.keys(f)) delete f[k];
      Object.assign(f, makeFighter(FIGHTER_INIT[i])); f.slot = i;
    });
    m.slots.forEach((s, i) => {
      const p = players[i];
      p.off = s.kind === 'empty'; p.char = s.char; p.alt = s.alt || 0; p.team = s.team;
      Object.assign(p, roomKit(s));                     // (COLTEN's loadout: from the room, never this computer's own leftovers - that's what put his kit out of sync)
      p.cpu = s.kind === 'cpu'; p.level = s.level || 'AI NORMAL';
      if (!N.mine.includes(i)) p.dev = s.kind === 'human' ? 'net' : null;   // (our own players keep their controllers)
      p.name = String(s.kind === 'cpu' ? 'CPU' : s.name || 'P' + (i + 1)).slice(0, 12);
    });
    gameOptions.stage = m.opts.stage; gameOptions.stocks = m.opts.stocks; gameOptions.teams = !!m.opts.teams; gore = !!m.gore;
    turbo = false; netTurbo = !!m.opts.turbo; cannon.on = false; demo = null; showHitboxes = false; showControls = false;   // (online turbo: only if the host turned it on)
    time = 0; simRng = null; dummyMode = 0;
    netRulesNext = m.opts.rules || { mode: 'anime', freq: 'med' };   // (everyone plays the HOST's game rules)
    cam.x = W / 2; cam.y = 390; cam.z = 1;
    // (anything the match rolls as it STARTS comes from the shared numbers too. It used to be each computer's own: the first
    //  ULT BALL came at a different moment on each one, so somebody had an ultimate that didn't exist on the other screen)
    simRng = makeRng((m.seed ^ 0x5bd1e995) >>> 0);
    try { startMatch(); if (m.opts.tag) tagDress(m.opts.tag); } finally { simRng = null; }
    simRng = makeRng((m.seed ^ 0x27d4eb2f) >>> 0);        // (again on its own, so nothing rolled before it can change it)
    try { resetUltBall(); } finally { simRng = null; }
    cShips.length = eraserFloods.length = fkFire.length = cNukes.length = cTracers.length = cAxeArcs.length = 0;   // (nothing left over from the last fight)
    hitstop = 0; slowmo = 0; xray = null;
    rbFresh();                                            // (this match's platforms and movesets: shared by the snapshots)
    for (const i of N.humans) fighterPool[i].controller = 'net';
    const rollback = m.opts.rollback !== false, delay = rollback ? (m.rbDelay || RB.delay) : m.delay;
    const inputs = {}, carry = {}, recvTop = {};
    for (const i of N.humans) { inputs[i] = new Map(); carry[i] = null; recvTop[i] = delay - 1; for (let t = 0; t < delay; t++) inputs[i].set(t, emptyInput()); }
    Object.assign(N, {
      active: true, tick: 0, gameId: m.seed, hist: {}, ahs: {}, leads: {}, holdUntil: 0, delay, rng: makeRng(m.seed),
      rb: rollback ? { snaps: new Map(), guess: {}, redoFrom: null, prov: new Map(), rollbacks: 0, deepest: 0 } : null,
      inputs, carry, sentUpTo: delay - 1, outbox: {}, outStart: null, recvTop,
      cur: null, hashes: new Map(), theirHashes: new Map(), desynced: false,
      stalledSince: 0, escAt: 0, waitingOn: null,
    });
    ui.hide();
  }
  function storeInputs(t0, ps) {
    const N = netplay;
    if (!N || !N.inputs || !ps) return;
    for (const k in ps) {
      const map = N.inputs[k];
      if (!map) continue;
      if (N.rb) {                                       // ROLLBACK: keep them even for steps already played - a wrong guess = rewind
        ps[k].forEach((e, i) => {
          const t = t0 + i;
          if (t < N.tick - RB.maxBack - 4 || map.has(t)) return;
          const inp = dec(e); map.set(t, inp);
          const g = N.rb.guess[k] && N.rb.guess[k].get(t);
          if (g) { N.rb.guess[k].delete(t); if (JSON.stringify(enc(g)) !== JSON.stringify(e)) N.rb.redoFrom = N.rb.redoFrom === null ? t : Math.min(N.rb.redoFrom, t); }
        });
        while (map.has(N.recvTop[k] + 1)) N.recvTop[k]++;   // (only as far as there's no HOLE: the fast channel can lose or overtake)
        continue;
      }
      ps[k].forEach((e, i) => { const t = t0 + i; if (t >= N.tick) map.set(t, dec(e)); });
      while (map.has(N.recvTop[k] + 1)) N.recvTop[k]++;   // (how far ahead their inputs have reached, with no holes)
    }
  }
  // PACING: every computer runs the fight at the same speed, but clocks drift and the network jitters. If the other
  // players' inputs are only just arriving, we're running AHEAD of them and are about to have to freeze and wait -
  // so ease off a little. If we've got lots of their inputs stacked up, we're BEHIND - catch up a little.
  // (This only changes how fast steps happen, never what happens in them, so it can't cause a desync.)
  function netPace() {
    const N = netplay;
    if (!N || !N.active || !N.recvTop) return 1;
    if (N.rb) {
      // ROLLBACK: guests keep step with the HOST (a nudge either way); the host only eases off for somebody who can't keep up.
      // (It used to slow down whenever presses were LATE - so on any slow-ish connection BOTH sides ran in slow motion all match.)
      let pace = 1;
      if (N.role === 'guest') {
        const L = N.leads[0] || 0, off = Math.max(0, Math.abs(L) - 0.75);
        pace = 1 - Math.sign(L) * Math.min(0.08, off * 0.015);
      } else {
        const L = Math.max(0, ...Object.values(N.leads));
        pace = 1 - Math.min(0.1, Math.max(0, L - 5) * 0.015);
      }
      let ahead = 0;
      for (const i of N.humans) if (!N.mine.includes(i)) ahead = Math.max(ahead, N.tick - N.recvTop[i]);
      return ahead > RB.maxBack * 0.8 ? Math.min(pace, 0.96) : pace;   // (about to have to stop and wait)
    }
    let slack = Infinity;
    for (const i of N.humans) if (!N.mine.includes(i)) slack = Math.min(slack, (N.recvTop[i] ?? -1) - N.tick);
    if (slack === Infinity) return 1;
    if (slack < Math.max(2, N.delay * 0.3)) return 0.94;
    if (slack > N.delay * 0.9) return 1.06;
    return 1;
  }
  // how far we're running ahead of a computer's presses (0 = the host), in steps
  function aheadOf(mid) {
    const N = netplay; let a = null;
    for (const i of N.humans) if (N.slots[i].owner === mid) a = Math.max(a ?? -Infinity, N.tick - N.recvTop[i]);
    return a;
  }
  // both sides see the same lateness from the connection, so HALF THE DIFFERENCE is how far ahead we really are (smoothed)
  function updateLeads() {
    const N = netplay;
    for (const mid in N.ahs) {
      const mine = aheadOf(+mid); if (mine === null) continue;
      const L = (mine - N.ahs[mid]) / 2;
      N.leads[mid] = N.leads[mid] === undefined ? L : N.leads[mid] + (L - N.leads[mid]) * 0.08;
    }
  }
  function noteHist(i, e) { const N = netplay, H = N.hist[i] || (N.hist[i] = []); H.push(e); if (H.length > FAST_KEEP) H.shift(); }
  // ---------- ROLLBACK ----------
  const noTaps = inp => { const g = { ...inp }; for (const k of BITS) if (k.endsWith('Tap')) g[k] = false; g.flyTap = 0; g.cFlick = null; g.taunt = 0; return g; };
  function rbGuess(i, t) {                           // their presses for a step we haven't heard about yet: same as last time (no new taps)
    const N = netplay, map = N.inputs[i];
    for (let k = t - 1; k >= t - RB.maxBack - 4; k--) { const v = map.get(k); if (v) return noTaps(v); }
    return emptyInput();
  }
  function rbStep() {                                 // play ONE step (saving it first), with real presses where we have them
    const N = netplay, R = N.rb, t = N.tick;
    R.snaps.set(t, { S: rbSave(), rng: N.rng.state(), carry: { ...N.carry } });
    const ins = {};
    for (const i of N.humans) {
      const real = N.inputs[i].get(t);
      if (real) ins[i] = real;
      else { ins[i] = rbGuess(i, t); (R.guess[i] || (R.guess[i] = new Map())).set(t, ins[i]); }
    }
    if (hitstop > 0) {
      hitstop -= STEP;
      for (const i of N.humans) N.carry[i] = mergeIn(N.carry[i], ins[i]);
    } else {
      N.cur = {};
      for (const i of N.humans) { N.cur[i] = mergeIn(N.carry[i], ins[i]); N.carry[i] = null; }
      simRng = N.rng;
      try { update(STEP); } finally { simRng = null; }
      N.cur = null;
    }
    rbStepClocks();
    N.tick++;
    if (N.tick % HASH_EVERY === 0) R.prov.set(N.tick, simHash());   // (only sent once every press up to here is real)
    const old = t - RB.maxBack - 4;
    R.snaps.delete(old);
    for (const i of N.humans) { N.inputs[i].delete(old - 1); if (R.guess[i]) R.guess[i].delete(old); }
  }
  function netTickRB() {
    const N = netplay, R = N.rb;
    while (N.sentUpTo < N.tick + N.delay) {           // our own presses: recorded + sent a couple of steps ahead
      const ti = ++N.sentUpTo;
      if (N.outStart === null) N.outStart = ti;
      for (const i of N.mine) {
        const e = enc(sampleLocal(players[i]));
        N.inputs[i].set(ti, dec(e));
        (N.outbox[i] || (N.outbox[i] = [])).push(e); noteHist(i, e);
      }
      for (const k in pressed) delete pressed[k];
    }
    // a guess was WRONG: back to that step, and replay everything since with the real presses
    if (R.redoFrom !== null) {
      const from = R.redoFrom; R.redoFrom = null;
      const snap = R.snaps.get(from);
      if (snap && from < N.tick) {
        const target = N.tick;
        rbLoad(snap.S); N.rng.set(snap.rng); N.carry = { ...snap.carry }; N.tick = from;
        for (const i of N.humans) if (R.guess[i]) for (const k of [...R.guess[i].keys()]) if (k >= from) R.guess[i].delete(k);
        rbReplay(() => { while (N.tick < target) rbStep(); });
        R.rollbacks++; R.deepest = Math.max(R.deepest, target - from);
      }
    }
    // too far ahead of someone's real presses: wait for them (like the old netcode, but only after RB.maxBack steps)
    const missing = N.humans.find(i => !N.mine.includes(i) && N.tick - (N.recvTop[i] ?? -1) > RB.maxBack);
    if (missing !== undefined) {
      if (!N.stalledSince) N.stalledSince = performance.now();
      N.waitingOn = missing;
      return false;
    }
    N.stalledSince = 0; N.waitingOn = null;
    rbStep();
    // checksums: only for steps where EVERYONE's real presses are in (so nothing can roll back past them any more)
    let conf = Infinity;
    for (const i of N.humans) conf = Math.min(conf, N.mine.includes(i) ? N.sentUpTo : (N.recvTop[i] ?? -1));
    for (const [tk, h] of R.prov) {
      if (tk - 1 > conf || tk > N.tick) continue;
      R.prov.delete(tk);
      N.hashes.set(tk, h);
      if (N.role === 'host') broadcast({ k: 'hash', t: tk, h }); else toHost({ k: 'hash', t: tk, h });
      const theirsH = N.theirHashes.get(tk);
      if (theirsH !== undefined && theirsH !== h) desync(tk);
    }
    for (const k of N.hashes.keys()) if (k < N.tick - HASH_EVERY * 10) { N.hashes.delete(k); N.theirHashes.delete(k); }
    return true;
  }
  // One game step online. Returns false (and the game waits) if someone's inputs aren't here yet.
  function netTick() {
    if (netplay.holdUntil) { if (performance.now() < netplay.holdUntil) return false; netplay.holdUntil = 0; }
    if (netplay.rb) return netTickRB();
    const N = netplay, t = N.tick;
    while (N.sentUpTo < t + N.delay) {                 // record + send our players' inputs for a step a little in the future
      const ti = ++N.sentUpTo;
      if (N.outStart === null) N.outStart = ti;
      for (const i of N.mine) {
        const e = enc(sampleLocal(players[i]));
        N.inputs[i].set(ti, dec(e));                   // (decoded, exactly like everyone else will see it)
        (N.outbox[i] || (N.outbox[i] = [])).push(e); noteHist(i, e);
      }
      for (const k in pressed) delete pressed[k];
    }
    const missing = N.humans.find(i => !N.inputs[i].has(t));
    if (missing !== undefined) {
      if (!N.stalledSince) N.stalledSince = performance.now();
      N.waitingOn = missing;
      return false;
    }
    N.stalledSince = 0; N.waitingOn = null;
    const ins = {};
    for (const i of N.humans) ins[i] = N.inputs[i].get(t);
    if (hitstop > 0) {
      hitstop -= STEP;                                // hit-freeze: save the presses for after
      for (const i of N.humans) N.carry[i] = mergeIn(N.carry[i], ins[i]);
    } else {
      N.cur = {};
      for (const i of N.humans) { N.cur[i] = mergeIn(N.carry[i], ins[i]); N.carry[i] = null; }
      simRng = N.rng;
      try { update(STEP); } finally { simRng = null; }
      N.cur = null;
    }
    for (const i of N.humans) N.inputs[i].delete(t);
    N.tick++;
    if (N.tick % HASH_EVERY === 0) {
      const h = simHash();
      N.hashes.set(N.tick, h);
      if (N.role === 'host') broadcast({ k: 'hash', t: N.tick, h }); else toHost({ k: 'hash', t: N.tick, h });
      const theirsH = N.theirHashes.get(N.tick);
      if (theirsH !== undefined && theirsH !== h) desync(N.tick);
      for (const k of N.hashes.keys()) if (k < N.tick - HASH_EVERY * 10) { N.hashes.delete(k); N.theirHashes.delete(k); }
    }
    return true;
  }
  function checkHash(t, h) {
    const N = netplay;
    const mine = N.hashes.get(t);
    if (mine !== undefined) { if (mine !== h) desync(t); }
    else N.theirHashes.set(t, h);
  }
  function netAfterFrame() {
    const N = netplay;
    if (N.outStart !== null) {
      const m = { k: 'in', g: N.gameId, t0: N.outStart, ps: N.outbox };
      if (N.role === 'host') broadcast(m); else toHost(m);
      N.outbox = {}; N.outStart = null;
    }
    // the FAST channel: the last FAST_KEEP steps, every frame (while waiting too - it might be OUR presses that got lost)
    if (N.mine.length && N.hist[N.mine[0]]) {
      const ps = {}; let n = 0;
      for (const i of N.mine) { ps[i] = N.hist[i].slice(); n = N.hist[i].length; }
      const m = { k: 'in', f: 1, g: N.gameId, t0: N.sentUpTo - n + 1, ps };
      if (N.role === 'host') { m.ah = {}; for (const mid of N.conns.keys()) m.ah[mid] = aheadOf(mid); for (const c of N.conns.values()) fastTo(c, m); }
      else { const a = aheadOf(0); if (a !== null) m.ah = a; fastTo(N.conn, m); }
    }
    updateLeads();
    if (N.stalledSince && performance.now() - N.stalledSince > STALL_DROP * 1000) {
      const s = N.slots[N.waitingOn], who = s ? s.name : 'a player';
      if (N.role === 'host') { if (s && s.owner) machineLeft(s.owner); }
      else dropped('Lost the connection to ' + who + '.');
    }
  }
  function netInputFor(f) {
    const N = netplay;
    return (N && N.cur && N.cur[f.slot]) || emptyInput();
  }
  function desync(t) {
    const N = netplay;
    if (N.desynced) return;
    N.desynced = true;
    console.warn('[online] DESYNC at step', t);
  }
  function netEscape() {
    const N = netplay, now = performance.now();
    if (now - N.escAt < 1500) {
      if (N.role === 'host') { broadcast({ k: 'abort', why: 'The host stopped the match.' }); endMatchBack('You stopped the match'); }
      else { toHost({ k: 'leave' }); leave(false); backToSelect(); flash('You left the match'); }
      return;
    }
    N.escAt = now;
  }
  // after the results screen (or a stopped match): everyone goes back to the room's character select
  function netBackToLobby() {
    const N = netplay;
    if (!N) return;
    N.active = false;
    if (!N.connected) { leave(false); return; }
    N.sent = {};
    afterMatch();
  }
  function afterMatch() {
    const N = netplay;
    for (const p of players) p.mineSeat = false;           // re-hand our seats their controllers below
    const devs = (N.mine || []).map(i => ({ dev: players[i].dev, profile: players[i].profile }));
    N.pendingDevs = devs.concat(N.pendingDevs);
    roomChanged();
    if (N.role === 'host') { N.lastRoster = ''; syncFromPlayers(); }
  }
  function endMatchBack(why) {
    const N = netplay;
    if (N && N.active) { N.active = false; if (!tagAborted()) backToSelect(); }
    if (N) afterMatch();
    flash(why);
  }
  // Lost the room
  function dropped(why) {
    const wasActive = netplay && netplay.active;
    leave(false);
    if (!tagLost() && wasActive) backToSelect();
    flash(why);
  }
  function fail(why) { leave(false); ui.show('menu'); flash(why); }
  // Close the connections and put your own settings back
  function leave(quiet) {
    const N = netplay;
    if (N) {
      if (N.pinger) clearInterval(N.pinger);
      if (N.conn) { try { N.conn.close(); } catch (e) {} }
      for (const c of N.conns.values()) { try { c.close(); } catch (e) {} }
      if (N.peer) { try { N.peer.destroy(); } catch (e) {} }
    }
    netplay = null;
    if (saved && !quiet) {
      turbo = saved.turbo; netTurbo = false; netSong = -1; gore = saved.gore; gameOptions.stage = saved.stage; gameOptions.stocks = saved.stocks; gameOptions.teams = saved.teams;
      saved.players.forEach((p, i) => Object.assign(players[i], p, { char: null, remote: false, mineSeat: false }));
      showControls = saved.showControls;
      saved = null;
      for (const f of fighterPool) if (f.controller === 'net') f.controller = 'dummy';
    }
    if (!quiet) ui.render();
  }
  // messages: on the select screen (or in the ONLINE window while it's open)
  function flash(msg) { if (ui.isOpen()) ui.flash(msg); else selMsg = { text: String(msg).toUpperCase(), t: 4 }; }

  // On-screen extras during an online match: waiting message, ping, desync warning
  function netDrawOverlay() {
    const N = netplay;
    if (!N || !N.active || scene !== 'fight') return;
    sctx.save();
    sctx.font = '10px "Press Start 2P", monospace';
    sctx.textAlign = 'right'; sctx.fillStyle = 'rgba(255,255,255,0.55)';
    sctx.fillText('ONLINE  ' + (N.role === 'guest' && N.ping ? N.ping + 'ms  ' : '') + (N.rb ? 'ROLLBACK' : 'DELAY ' + Math.round(N.delay * STEP * 1000) + 'ms'), W - 12, H - 10);
    if (N.escAt && performance.now() - N.escAt < 1500) {
      sctx.textAlign = 'center'; sctx.fillStyle = '#ffd23f'; sctx.font = '14px "Press Start 2P", monospace';
      sctx.fillText('PRESS ESC AGAIN TO LEAVE THE MATCH', W / 2, 60);
    }
    if (N.stalledSince && performance.now() - N.stalledSince > 400) {
      sctx.fillStyle = 'rgba(0,0,0,0.55)'; sctx.fillRect(0, H / 2 - 40, W, 80);
      sctx.textAlign = 'center'; sctx.fillStyle = '#ffffff'; sctx.font = '18px "Press Start 2P", monospace';
      const who = N.slots[N.waitingOn] ? N.slots[N.waitingOn].name : 'OPPONENT';
      sctx.fillText('WAITING FOR ' + String(who).toUpperCase() + '...', W / 2, H / 2 + 8);
    }
    if (N.desynced) {
      sctx.textAlign = 'left'; sctx.fillStyle = '#ff5a3c'; sctx.font = '10px "Press Start 2P", monospace';
      sctx.fillText('DESYNC - the games no longer match. Leave and rematch.', 12, H - 10);
    }
    sctx.restore();
  }

  // =====================================================================
  //  FRIENDS: no more passing codes around every time.
  //  Everyone has a permanent FRIEND CODE (8 characters, made once and kept on this computer). While the game is
  //  open it listens on that code (a small always-on PeerJS "presence" connection). Add friends by their friend
  //  code; the list shows who's online right now. In a room, INVITE opens your friends list: one click sends that
  //  friend an invite, it pops up in THEIR game, and ACCEPT drops them straight into your room.
  // =====================================================================
  const FRIEND_PREFIX = 'doodle-brothers-friend-v1-';
  const FCODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const fstore = LOCAL_TEST ? sessionStorage : localStorage;      // (local test: each tab is its own "player")
  const fmtCode = c => c.slice(0, 4) + '-' + c.slice(4);
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function myFriendCode() {
    let c = null;
    try { c = fstore.getItem('db-friend-code'); } catch (e) {}
    if (!/^[A-Z2-9]{8}$/.test(c || '')) {
      c = Array.from({ length: 8 }, () => FCODE_CHARS[Math.floor(realRandom() * FCODE_CHARS.length)]).join('');
      try { fstore.setItem('db-friend-code', c); } catch (e) {}
    }
    return c;
  }
  function loadFriends() {
    try { const l = JSON.parse(fstore.getItem('db-friends') || '[]'); return Array.isArray(l) ? l.filter(f => f && /^[A-Z2-9]{8}$/.test(f.code)) : []; }
    catch (e) { return []; }
  }
  const friends = { list: loadFriends(), status: {}, peer: null, ready: false, dup: false, toasts: [] };
  function saveFriends() { try { fstore.setItem('db-friends', JSON.stringify(friends.list)); } catch (e) {} }
  // the always-on presence connection (so friends can reach you)
  function startPresence() {
    if (friends.peer) return;
    let p;
    try { p = makePeer(FRIEND_PREFIX + myFriendCode()); } catch (e) { return; }
    friends.peer = p;
    p.on('open', () => { friends.ready = true; ui.render(); checkFriends(); });
    p.on('connection', c => { c.on('data', m => presenceData(c, m)); });
    p.on('disconnected', () => { friends.ready = false; setTimeout(() => { try { if (p.reconnect) p.reconnect(); } catch (e) {} }, 3000); });
    p.on('error', err => {
      if (err && err.type === 'unavailable-id') { friends.dup = true; friends.peer = null; try { p.destroy(); } catch (e) {} }   // (the game's already open somewhere else)
    });
  }
  function presenceData(c, m) {
    if (!m || typeof m !== 'object') return;
    const reply = r => { try { c.send(r); } catch (e) {} };
    if (m.k === 'ping') reply({ k: 'pong', name: loadName(), code: myFriendCode() });
    else if (m.k === 'invite' && /^[A-Z]{5}$/.test(String(m.room || ''))) {
      reply({ k: 'got', name: loadName() });
      receiveInvite({ name: String(m.name || 'A FRIEND').slice(0, 12).toUpperCase(), code: cleanCode(m.from).slice(0, 8), room: m.room });
    }
  }
  // send one message to a friend's presence and wait for the reply (null = offline / no answer)
  function contactFriend(code, msg, done, timeoutMs = 6000) {
    if (!friends.peer || !friends.ready) return done(null);
    let c, over = false;
    const fin = r => { if (over) return; over = true; try { c && c.close(); } catch (e) {} done(r); };
    try { c = friends.peer.connect(FRIEND_PREFIX + code, { reliable: true, serialization: 'json' }); } catch (e) { return fin(null); }
    c.on('open', () => { try { c.send(msg); } catch (e) { fin(null); } });
    c.on('data', r => fin(r));
    c.on('error', () => fin(null));
    setTimeout(() => fin(null), timeoutMs);
  }
  // who's online? (asked when the ONLINE window / friends list is open, and every 15 s while it stays open)
  function checkFriends() {
    for (const f of friends.list) {
      if (friends.status[f.code] === 'checking') continue;
      friends.status[f.code] = friends.status[f.code] === 'online' ? 'online' : 'checking';
      contactFriend(f.code, { k: 'ping', name: loadName(), code: myFriendCode() }, r => {
        friends.status[f.code] = r && r.k === 'pong' ? 'online' : 'offline';
        if (r && r.name && r.name !== f.name) { f.name = String(r.name).slice(0, 12).toUpperCase(); saveFriends(); }
        ui.render();
      });
    }
    ui.render();
  }
  function addFriend(raw) {
    const code = cleanCode(raw);
    if (!/^[A-Z2-9]{8}$/.test(code)) { flash('Friend codes are 8 letters/numbers, like ' + fmtCode(myFriendCode())); return false; }
    if (code === myFriendCode()) { flash("That's YOUR friend code - give it to your friends"); return false; }
    if (friends.list.some(f => f.code === code)) { flash('Already on your friends list'); return false; }
    friends.list.push({ code, name: '...' });
    saveFriends(); flash('FRIEND ADDED'); checkFriends();
    return true;
  }
  function removeFriend(code) { friends.list = friends.list.filter(f => f.code !== code); saveFriends(); ui.render(); }
  function inviteFriend(code) {
    const N = netplay, f = friends.list.find(x => x.code === code);
    if (!N || !N.code || !N.inRoom) { flash('Host a room first - then invite'); return; }
    friends.status[code] = 'inviting'; ui.render();
    contactFriend(code, { k: 'invite', room: N.code, name: loadName(), from: myFriendCode() }, r => {
      const who = f ? f.name : fmtCode(code);
      if (r && r.k === 'got') { friends.status[code] = 'online'; flash('INVITE SENT TO ' + who + '!'); menuSfx('pick'); }
      else { friends.status[code] = 'offline'; flash(who + ' IS OFFLINE (the game has to be open to get invites)'); }
      ui.render();
    });
  }
  // ---- an invite arrives: a pop-up in the corner (works on any screen) ----
  const toastBox = document.createElement('div');
  toastBox.id = 'sbInvites';
  document.body.appendChild(toastBox);
  for (const ev of ['keydown', 'keyup', 'mousedown', 'mouseup', 'click', 'wheel']) toastBox.addEventListener(ev, e => e.stopPropagation());
  function receiveInvite(inv) {
    friends.toasts = friends.toasts.filter(t => t.room !== inv.room);
    friends.toasts.push({ ...inv, at: performance.now() });
    renderToasts();
    menuSfx('go');
  }
  function renderToasts() {
    const now = performance.now();
    friends.toasts = friends.toasts.filter(t => now - t.at < 60000);              // (invites expire after a minute)
    toastBox.innerHTML = friends.toasts.map((t, i) => {
      const known = friends.list.some(f => f.code === t.code);
      const busy = netplay && netplay.active;
      return `<div class="inv"><b>${escH(t.name)}</b> invited you to fight!<br><span>ROOM ${escH(t.room)}</span>
        <div><button data-i="${i}" data-a="accept" class="go" ${busy ? 'disabled' : ''}>${busy ? 'FINISH YOUR MATCH' : 'ACCEPT'}</button>
        <button data-i="${i}" data-a="decline">DECLINE</button>${!known && t.code ? `<button data-i="${i}" data-a="addfriend">ADD FRIEND</button>` : ''}</div>
        <div class="padhint">CONTROLLER: A = PRESS - B = DECLINE</div></div>`;
    }).join('');
  }
  setInterval(renderToasts, 2000);
  toastBox.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const t = friends.toasts[+b.dataset.i]; if (!t) return;
    if (b.dataset.a === 'accept') {
      friends.toasts = [];
      if (netplay) { if (netplay.role === 'guest') toHost({ k: 'leave' }); leave(false); }
      if (scene !== 'select') { scene = 'select'; }
      join(t.room);
    } else if (b.dataset.a === 'decline') friends.toasts.splice(+b.dataset.i, 1);
    else if (b.dataset.a === 'addfriend') { if (addFriend(t.code)) { const f = friends.list.find(x => x.code === t.code); if (f) f.name = t.name; saveFriends(); } }
    renderToasts();
  });
  setTimeout(startPresence, 1500);                                  // (listen for friends from the moment the game opens)

  // ---- CONTROLLERS on the ONLINE screens: while the ONLINE panel (or an invite pop-up) is up, the D-pad / stick moves a
  //      highlight between its buttons, A presses it, B goes back (or declines the invite). The game's menus ignore the
  //      controllers meanwhile (window.sbPadCapture). ----
  const padNav = { prev: [], focus: null };
  function padTargets() {
    const inPanel = window.sbNetOpen ? [...document.querySelectorAll('#sbNet .box button:not(:disabled), #sbNet .box input')] : [];
    const inv = scene !== 'fight' ? [...document.querySelectorAll('#sbInvites button:not(:disabled)')] : [];
    return inv.concat(inPanel);                                     // (an invite comes first)
  }
  function setPadFocus(el) {
    if (padNav.focus && padNav.focus !== el) padNav.focus.classList.remove('padfocus');
    padNav.focus = el; if (el) { el.classList.add('padfocus'); if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
  }
  (function padPoll() {
    const list = padTargets();
    window.sbPadCapture = list.length > 0;
    if (!list.length) setPadFocus(null);
    else if (!list.includes(padNav.focus)) setPadFocus(list[0]);
    // (nothing on screen for them to press - e.g. the whole of every fight: the controllers aren't read here at all)
    if (!list.length) { padNav.prev = []; requestAnimationFrame(padPoll); return; }
    const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i]; if (!gp || !gp.connected) { padNav.prev[i] = null; continue; }
      const B = gp.buttons.map(b => !!b && (b.pressed || b.value > 0.5)), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const sx = ax > 0.6 ? 1 : ax < -0.6 ? -1 : 0, sy = ay > 0.6 ? 1 : ay < -0.6 ? -1 : 0;
      const prev = padNav.prev[i] || { B, sx, sy }, t = n => B[n] && !prev.B[n];   // (first look: whatever's already held doesn't count as a press)
      padNav.prev[i] = { B, sx, sy };
      const k = list.indexOf(padNav.focus);
      const back = t(14) || t(12) || (sx === -1 && prev.sx !== -1) || (sy === -1 && prev.sy !== -1);
      const fwd = t(15) || t(13) || (sx === 1 && prev.sx !== 1) || (sy === 1 && prev.sy !== 1);
      if (back) { setPadFocus(list[(k - 1 + list.length) % list.length]); menuSfx('move'); }
      if (fwd) { setPadFocus(list[(k + 1) % list.length]); menuSfx('move'); }
      if (t(0) && padNav.focus) {                                    // A = press it (an input box just gets the keyboard's focus)
        if (padNav.focus.tagName === 'INPUT') padNav.focus.focus(); else padNav.focus.click();
        menuSfx('pick');
      }
      if (t(1)) {                                                    // B = back / decline
        const b = document.querySelector('#sbInvites button[data-a="decline"]') && scene !== 'fight' ? document.querySelector('#sbInvites button[data-a="decline"]')
                : document.querySelector('#sbNet .box button[data-a="close"], #sbNet .box button[data-a="closefriends"], #sbNet .box button[data-a="cancel"]');
        if (b) { b.click(); menuSfx('back'); }
      }
    }
    requestAnimationFrame(padPoll);
  })();

  // =====================================================================
  //  The ONLINE window (plain HTML over the game): HOST / JOIN. Once you're in a room, the room
  //  itself is the normal character select screen.
  // =====================================================================
  const ui = (() => {
    const css = `
      #sbNetBtn { position: fixed; left: 12px; top: 12px; z-index: 20; font: 12px "Press Start 2P", monospace; color: #1a1408;
        background: #ffd23f; border: 3px solid #1a1408; padding: 9px 12px; cursor: pointer; box-shadow: 3px 3px 0 #1a1408; }
      #sbNetBtn:hover { background: #ffe27a; }
      #sbNet { position: fixed; inset: 0; z-index: 30; display: none; align-items: center; justify-content: center;
        background: rgba(8,6,6,0.72); font: 11px/1.7 "Press Start 2P", monospace; color: #f3ece4; }
      #sbNet .box { background: #1d1716; border: 3px solid #ffd23f; padding: 18px 20px; width: min(640px, calc(100vw - 32px));
        max-height: calc(100vh - 32px); overflow: auto; box-shadow: 6px 6px 0 #000; }
      #sbNet h2 { margin: 0 0 10px; font-size: 16px; color: #ffd23f; }
      #sbNet p { margin: 8px 0; color: #cbbfb1; }
      #sbNet button { font: 10px "Press Start 2P", monospace; padding: 8px 10px; margin: 3px 5px 3px 0; cursor: pointer;
        background: #3a302c; color: #f3ece4; border: 2px solid #6d5f57; }
      #sbNet button:hover:not(:disabled) { border-color: #ffd23f; }
      #sbNet button.go { background: #d63a2a; border-color: #ff7a5c; color: #fff; }
      #sbNet button:disabled { opacity: 0.4; cursor: default; }
      #sbNet input { font: 14px "Press Start 2P", monospace; padding: 8px; width: 9em; text-transform: uppercase;
        background: #0e0b0b; color: #ffd23f; border: 2px solid #6d5f57; }
      #sbNet .row { margin: 10px 0; }
      #sbNet .lbl { color: #8f8278; display: block; margin-bottom: 4px; }
      #sbNet .flash { color: #ff7a5c; min-height: 1.7em; }
      #sbNet .ver { color: #6d5f57; font-size: 9px; margin-top: 10px; }
      #sbNet .fcode { color: #ffd23f; font-size: 14px; letter-spacing: 2px; margin-right: 8px; }
      #sbNet .friends { border: 2px solid #3a302c; padding: 6px 8px; margin: 6px 0; max-height: 220px; overflow: auto; }
      #sbNet .fr { display: flex; align-items: center; gap: 8px; padding: 3px 0; }
      #sbNet .fr .nm { flex: 1; }
      #sbNet .fr .cd { color: #6d5f57; font-size: 9px; }
      #sbNet .dot { width: 10px; height: 10px; border-radius: 50%; background: #5a504a; display: inline-block; }
      #sbNet .dot.on { background: #4cd964; box-shadow: 0 0 6px #4cd964; }
      #sbNet .dot.wait { background: #ffd23f; }
      #sbNet button.x { padding: 4px 7px; }
      #sbInvites { position: fixed; right: 14px; bottom: 14px; z-index: 40; display: flex; flex-direction: column; gap: 8px;
        font: 10px/1.7 "Press Start 2P", monospace; color: #f3ece4; }
      #sbInvites .inv { background: #1d1716; border: 3px solid #ffd23f; padding: 10px 12px; box-shadow: 4px 4px 0 #000; max-width: 360px; }
      #sbInvites .inv b { color: #ffd23f; }
      #sbInvites .inv span { color: #8f8278; }
      #sbInvites button { font: 9px "Press Start 2P", monospace; padding: 7px 9px; margin: 6px 5px 0 0; cursor: pointer;
        background: #3a302c; color: #f3ece4; border: 2px solid #6d5f57; }
      #sbInvites button.go { background: #d63a2a; border-color: #ff7a5c; color: #fff; }
      #sbNet button.padfocus, #sbNet input.padfocus, #sbInvites button.padfocus { outline: 4px solid #ffd23f; outline-offset: 2px; }
      #sbNet .padhint, #sbInvites .padhint { color: #8a8490; font-size: 8px; margin-top: 6px; }
      #sbInvites button:disabled { opacity: 0.5; cursor: default; }`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const btn = document.createElement('button'); btn.id = 'sbNetBtn'; btn.textContent = 'ONLINE';
    const wrap = document.createElement('div'); wrap.id = 'sbNet';
    const box = document.createElement('div'); box.className = 'box'; wrap.appendChild(box);
    document.body.append(btn, wrap);
    // keep the game from seeing clicks / keys meant for these screens
    for (const ev of ['keydown', 'keyup', 'mousedown', 'mouseup', 'click', 'wheel']) {
      wrap.addEventListener(ev, e => e.stopPropagation());
      btn.addEventListener(ev, e => e.stopPropagation());
    }
    btn.addEventListener('click', () => show(netplay && !netplay.inRoom ? 'connecting' : 'menu'));

    let view = 'menu', open = false, flashMsg = '', flashT = 0;
    function show(v) {
      view = v;
      if (v === 'room') { open = false; if (scene !== 'fight' && scene !== 'controls') scene = tagOn() ? 'arcade' : 'select'; }   // the room = the select screen
      else open = true;
      render();
    }
    function hide() { open = false; render(); }
    function flash(msg) { flashMsg = msg; flashT = performance.now(); render(); }
    // the ONLINE button: only on the character select screen, and not while you're in a room
    (function tick() {
      btn.style.display = scene === 'select' && !open && !(netplay && netplay.inRoom) ? 'block' : 'none';
      window.sbNetOpen = open && scene !== 'fight';
      wrap.style.display = open && scene !== 'fight' ? 'flex' : 'none';
      // in a room: keep the room and the select screen in step
      if (netplay && netplay.inRoom && !netplay.active && scene !== 'fight') syncFromPlayers();
      requestAnimationFrame(tick);
    })();

    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    function render() {
      const N = netplay;
      const fl = flashMsg && performance.now() - flashT < 8000 ? `<p class="flash">${esc(flashMsg)}</p>` : '<p class="flash"></p>';
      const ver = `<div class="ver">VERSION ${esc(APP_VERSION)} · BUILD ${esc(BUILD)}${LOCAL_TEST ? ' · LOCAL TEST MODE' : ''}</div>`;
      let h = '';
      // the friends list (online dots; INVITE buttons when you're in a room)
      const inRoom = !!(N && N.inRoom);
      const friendRows = friends.list.length ? friends.list.map(f => {
        const st = friends.status[f.code];
        return `<div class="fr"><span class="dot ${st === 'online' ? 'on' : st === 'checking' || st === 'inviting' ? 'wait' : ''}"></span>
          <span class="nm">${esc(f.name || '...')} <span class="cd">${fmtCode(f.code)}</span></span>
          ${inRoom ? `<button data-a="invite" data-c="${f.code}" ${st === 'inviting' ? 'disabled' : ''}>${st === 'inviting' ? 'SENDING...' : 'INVITE'}</button>` : ''}
          <button class="x" data-a="unfriend" data-c="${f.code}" title="remove">X</button></div>`;
      }).join('') : '<p>No friends added yet. Swap friend codes with your friends and add them here.</p>';
      const myCodeRow = `<div class="row"><span class="lbl">YOUR FRIEND CODE ${friends.dup ? '(the game is open in another window - friends reach that one)' : friends.ready ? '' : '(connecting...)'}</span>
        <span class="fcode">${fmtCode(myFriendCode())}</span><button data-a="copycode">COPY</button></div>`;
      const addRow = `<div class="row"><span class="lbl">ADD A FRIEND (THEIR FRIEND CODE)</span><input id="sbFriend" maxlength="12" placeholder="ABCD-1234"> <button data-a="addfriend">ADD</button></div>`;
      if (view === 'friends' && inRoom) {
        h = `<h2>INVITE FRIENDS TO ROOM ${esc(N.code)}</h2>
          <p>Click INVITE next to a friend - it pops up in their game, and ACCEPT brings them straight here. (Green = online now.)</p>
          <div class="friends">${friendRows}</div>${addRow}
          <div class="row"><button data-a="copyinvite">COPY ROOM CODE INSTEAD</button> <button data-a="refresh">REFRESH</button></div>
          ${fl}<div class="row"><button data-a="closefriends">BACK TO THE ROOM</button></div>${myCodeRow}${ver}`;
      } else if (N && !N.inRoom) {
        h = `<h2>JOINING ${esc(N.code)}</h2><p>Connecting...</p>${fl}<div class="row"><button data-a="cancel">CANCEL</button></div>${ver}`;
      } else {
        const couch = players.filter(localHuman).length;
        h = `<h2>ONLINE PLAY</h2>
          <p>Fight friends over the internet - up to 6 players. Host a room and send the invite, or join a friend's room with their code.</p>
          <p>Couch players come too: ${couch > 1 ? `the <b style="color:#ffd23f">${couch} players</b> on this computer` : 'anyone on this computer'} can join the room (press A on another controller once you're in).</p>${tagOn() ? '<p><b style="color:#ffd23f">TAG TEAM ARCADE:</b> HOST A ROOM opens your tournament to ONE friend - they fight as your partner.</p>' : ''}
          <div class="row"><span class="lbl">YOUR NAME</span><input id="sbName" maxlength="12" value="${esc(loadName())}"></div>
          <div class="row"><button class="go" data-a="host">HOST A ROOM</button></div>
          <div class="row"><span class="lbl">JOIN WITH A CODE (OR PASTE AN INVITE)</span><input id="sbCode" maxlength="200" placeholder="ABCDE"> <button data-a="join">JOIN</button></div>
          ${myCodeRow}
          <div class="row"><span class="lbl">FRIENDS (GREEN = ONLINE - HOST A ROOM, THEN INVITE THEM)</span><div class="friends">${friendRows}</div></div>
          ${addRow}
          ${fl}<div class="row"><button data-a="close">BACK</button></div><div class="padhint">CONTROLLER: D-PAD / STICK = MOVE - A = PRESS - B = BACK</div>${ver}`;
      }
      box.innerHTML = h;
      const nameIn = box.querySelector('#sbName');
      if (nameIn) nameIn.addEventListener('input', () => saveName(nameIn.value.trim().toUpperCase().slice(0, 12) || 'PLAYER'));
      const codeIn = box.querySelector('#sbCode');
      if (codeIn) codeIn.addEventListener('keydown', e => { if (e.key === 'Enter') join(codeIn.value); });
      const frIn = box.querySelector('#sbFriend');
      if (frIn) frIn.addEventListener('keydown', e => { if (e.key === 'Enter' && addFriend(frIn.value)) frIn.value = ''; });
    }
    // while the window's open, keep the online dots fresh
    let lastCheck = 0;
    setInterval(() => { if (open && performance.now() - lastCheck > 15000) { lastCheck = performance.now(); checkFriends(); } }, 1000);
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const a = b.dataset.a, N = netplay;
      if (a === 'host') { if (!tagHost()) host(); }
      else if (a === 'join') join(box.querySelector('#sbCode').value);
      else if (a === 'close') { open = false; render(); }
      else if (a === 'cancel') { if (N && N.role === 'guest') toHost({ k: 'leave' }); leave(false); show('menu'); }
      else if (a === 'invite') inviteFriend(b.dataset.c);
      else if (a === 'unfriend') removeFriend(b.dataset.c);
      else if (a === 'addfriend') { const i = box.querySelector('#sbFriend'); if (i && addFriend(i.value)) i.value = ''; }
      else if (a === 'copycode') { try { navigator.clipboard.writeText(fmtCode(myFriendCode())); flash('FRIEND CODE COPIED - SEND IT TO YOUR FRIENDS'); } catch (e) { flash('YOUR FRIEND CODE: ' + fmtCode(myFriendCode())); } }
      else if (a === 'copyinvite') copyRoomInvite();
      else if (a === 'refresh') { lastCheck = performance.now(); checkFriends(); }
      else if (a === 'closefriends') show('room');
    });
    return { show, hide, flash, render, isOpen: () => open };
  })();

  // hooks the game calls
  window.__netTest = { storeInputs, enc, dec, makeRng, RB };   // (for testing rollback without a real connection)
  Object.assign(window, { netTick, netAfterFrame, netInputFor, netPace, netEscape, netBackToLobby, netDrawOverlay,
                          sbNet: { host, join, leave, leaveRoom, invite, addLocal, hostStart, startTag, voteSend, voteEnd, mySeats: () => netplay ? mySlots(netplay) : [], BUILD, ui, enc, dec, simHash } });
})();
