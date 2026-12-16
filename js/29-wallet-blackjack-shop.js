// =====================================================================
//  THE WALLET, DOODLE BLACKJACK, and THE SHOP
//   - THE WALLET: one pocket of DOODLE BUCKS for the whole game, kept on this computer. You start with NOTHING.
//     Earn it in ARCADE: 500 for winning the tournament on EASY, doubling every difficulty up
//     (NORMAL 1,000 - HARD 2,000 - MASTER 4,000 - IMPOSSIBLE 8,000) - and DOUBLED AGAIN if you beat the bonus boss.
//     DOODLE HOLD'EM (MINIGAMES): clear the poker table = 100,000.
//   - DOODLE BLACKJACK (MINIGAMES): bet your bucks against a dealer from the cast to win more.
//     Blackjack pays 3:2, the dealer stands on all 17s, you can DOUBLE DOWN on your first two cards.
//   - THE SHOP (home menu): spend them. 8 SECTIONS (SHOP_CATS) - SKINS, VIDEOS, and room for more - each its own shelf.
// =====================================================================
const WALLET_KEY = 'db-wallet';
const ARCADE_PAY = { base: 500, perDiff: 2, boss: 2 };
let wallet = (() => { try { const v = Math.floor(+localStorage.getItem(WALLET_KEY)); return v > 0 ? v : 0; } catch (e) { return 0; } })();
function walletSave() { try { localStorage.setItem(WALLET_KEY, String(wallet)); } catch (e) {} }
function walletAdd(n) { wallet = Math.max(0, Math.floor(wallet + n)); walletSave(); }
function walletSpend(n) { n = Math.floor(n); if (n <= 0 || n > wallet) return false; wallet -= n; walletSave(); return true; }
const bucks = n => '$' + Math.round(n).toLocaleString('en-US');
// what an arcade run pays (diff = 0..4, boss = beat the bonus boss)
const arcadePayout = (diff, boss) => ARCADE_PAY.base * Math.pow(ARCADE_PAY.perDiff, diff) * (boss ? ARCADE_PAY.boss : 1);

// the money pill (top right of the home menu, the shop and the blackjack table)
function drawWalletPill(x = W - 24, y = 30, size = 24, flash = 0) {
  const txt = bucks(wallet); ctx.save(); ctx.font = `${size}px ${CG_FONT}`; const tw = ctx.measureText(txt).width + size * 2.4;
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.beginPath(); ctx.roundRect(x - tw, y - size * 0.95, tw, size * 1.55, size * 0.75); ctx.fill();
  ctx.strokeStyle = flash > 0 ? `rgba(158,240,138,${0.4 + 0.6 * flash})` : 'rgba(255,210,63,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x - tw + size * 0.95, y - size * 0.18, size * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  chText('$', x - tw + size * 0.95, y + size * 0.05, size * 0.7, '#8a5a00', 'center', false);
  chText(txt, x - size * 0.55, y + size * 0.12, size, flash > 0 ? '#9ef08a' : '#ffffff', 'right');
}
function drawWalletHome() { withMenuDrawing(() => drawWalletPill(W - 24, 34, 22)); }

// ---------------- DOODLE BLACKJACK ----------------
const BJ = { decks: 4, minBet: 10, dealT: 0.32, dealerT: 0.6 };
// the bet steps: 10, 25, 50, 100, 250, 500, 1,000 ... with NO CAP - they keep going as high as your pocket (and ALL IN is always the last step)
function bjSteps(max) { const L = []; for (let m = 10; m <= max; m *= 10) for (const k of [1, 2.5, 5]) if (m * k <= max) L.push(m * k); return L; }
let bj = null;   // { phase: 'bet' | 'deal' | 'play' | 'dealer' | 'result', dealer, shoe, me, dh, bet, wait, queue, sel, ... }
const bjVal = c => { const r = c % 13; return r <= 8 ? r + 2 : r < 12 ? 10 : 11; };
function bjTotal(h) { let t = 0, aces = 0; for (const c of h) { t += bjVal(c); if (c % 13 === 12) aces++; } while (t > 21 && aces) { t -= 10; aces--; } return { t, soft: aces > 0 }; }
const bjIsBJ = h => h.length === 2 && bjTotal(h).t === 21;
function bjShoe() { const s = []; for (let d = 0; d < BJ.decks; d++) for (let c = 0; c < 52; c++) s.push(c); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }
function bjDraw() { if (bj.shoe.length < 15) { bj.shoe = bjShoe(); bj.note = { text: 'FRESH SHOE', t: 1.6 }; } return bj.shoe.pop(); }
const bjBetList = () => { const L = bjSteps(wallet); return wallet >= BJ.minBet && !L.includes(wallet) ? L.concat([wallet]) : L; };
function openBlackjack(dev) {
  const picks = pkPicks(), dealer = picks[Math.floor(Math.random() * picks.length)];
  const L = bjSteps(wallet), start = L.includes(100) ? 100 : L[L.length - 1] || BJ.minBet;
  bj = { phase: 'bet', dealer, dev: dev || 'keyboard', shoe: bjShoe(), me: [], dh: [], bet: start, wait: 0, queue: [], sel: 0, t: 0, say: null, result: null, flash: 0, note: null, hands: 0, doubled: false, leaving: false };
  bjSay('hello'); scene = 'blackjack';
}
const BJ_HELLO = ["Take a seat.", "Feeling lucky?", "Place your bet.", "House rules: I always win."];
function bjSay(kind) {
  const L = kind === 'hello' ? BJ_HELLO : (PK_LINES[bj.dealer] || {})[kind]; if (!L) return;
  bj.say = { text: L[Math.floor(Math.random() * L.length)], t: 2.6 };
}
function bjDeal() {
  if (!walletSpend(bj.bet)) return;
  bj.me = []; bj.dh = []; bj.result = null; bj.doubled = false; bj.hands++;
  bj.queue = ['me', 'dh', 'me', 'dh']; bj.phase = 'deal'; bj.wait = 0; menuSfx('go');
}
// pay out: 'bj' (3:2), 'win' (1:1), 'push' (bet back), 'lose'
function bjSettle(kind, text) {
  const stake = bj.bet * (bj.doubled ? 2 : 1), back = kind === 'bj' ? stake + Math.floor(stake * 1.5) : kind === 'win' ? stake * 2 : kind === 'push' ? stake : 0;
  if (back) walletAdd(back);
  bj.result = { kind, text, net: back - stake }; bj.phase = 'result'; bj.wait = 0; bj.flash = back > stake ? 1 : 0;
  bjSay(kind === 'lose' ? 'win' : kind === 'push' ? 'fold' : 'out');
  menuSfx(back > stake ? 'go' : back === stake ? 'move' : 'back');
}
function bjAfterDeal() {
  const pB = bjIsBJ(bj.me), dB = bjIsBJ(bj.dh);
  if (pB || dB) { bj.reveal = true; bjSettle(pB && dB ? 'push' : pB ? 'bj' : 'lose', pB && dB ? 'BOTH BLACKJACK - PUSH' : pB ? 'BLACKJACK!' : 'DEALER BLACKJACK'); return; }
  bj.phase = 'play'; bj.sel = 0;
}
function bjDealerTurn() { bj.phase = 'dealer'; bj.reveal = true; bj.wait = 0; }
function bjFinish() {
  const p = bjTotal(bj.me).t, d = bjTotal(bj.dh).t;
  if (d > 21) bjSettle('win', 'DEALER BUSTS!');
  else if (p > d) bjSettle('win', 'YOU WIN  ' + p + ' TO ' + d);
  else if (p < d) bjSettle('lose', 'DEALER WINS  ' + d + ' TO ' + p);
  else bjSettle('push', 'PUSH  -  ' + p + ' EACH');
}
const bjActions = () => { const A = [{ id: 'hit', text: 'HIT' }, { id: 'stand', text: 'STAND' }]; if (bj.me.length === 2 && wallet >= bj.bet) A.push({ id: 'double', text: 'DOUBLE' }); return A; };
const bjActRect = (k, n) => ({ x: W / 2 - (n * 190 - 20) / 2 + k * 190, y: 620, w: 170, h: 56 });
function bjAct(id) {
  if (id === 'hit') { bj.me.push(bjDraw()); menuSfx('move'); if (bjTotal(bj.me).t > 21) { bj.reveal = true; bjSettle('lose', 'BUST  -  ' + bjTotal(bj.me).t); } else if (bjTotal(bj.me).t === 21) bjDealerTurn(); }
  else if (id === 'stand') { menuSfx('move'); bjDealerTurn(); }
  else if (id === 'double') { if (!walletSpend(bj.bet)) return; bj.doubled = true; bj.me.push(bjDraw()); menuSfx('go'); if (bjTotal(bj.me).t > 21) { bj.reveal = true; bjSettle('lose', 'BUST  -  ' + bjTotal(bj.me).t); } else bjDealerTurn(); }
  bj.sel = Math.min(bj.sel, bjActions().length - 1);
}
const bjBetRect = { x: W / 2 - 230, y: 560, w: 460, h: 64 };
function blackjackUpdate(dt) {
  const B = bj; if (!B) return; B.t += dt; B.wait += dt; B.flash = Math.max(0, B.flash - dt * 0.8);
  if (B.say) { B.say.t -= dt; if (B.say.t <= 0) B.say = null; } if (B.note) { B.note.t -= dt; if (B.note.t <= 0) B.note = null; }
  const devs = menuDevices(dt), tap = k => devs.find(d => d.tap[k]), ok = tap('ok') || tap('start'), back = tap('back') || tap('esc');
  const leave = () => { menuSfx('back'); bj = null; openMinigames(); };
  if (B.phase === 'bet') {
    const L = bjBetList(); let i = L.indexOf(B.bet); if (i < 0) { i = Math.max(0, L.findIndex(b => b > B.bet) - 1); B.bet = L[i] || BJ.minBet; }
    if (L.length) {
      if (tap('left') || tap('down')) { i = Math.max(0, i - 1); B.bet = L[i]; menuSfx('move'); }
      if (tap('right') || tap('up')) { i = Math.min(L.length - 1, i + 1); B.bet = L[i]; menuSfx('move'); }
      if (mouse.click && inRect(mouse, { x: bjBetRect.x - 90, y: bjBetRect.y, w: 80, h: bjBetRect.h })) { i = Math.max(0, i - 1); B.bet = L[i]; menuSfx('move'); }
      else if (mouse.click && inRect(mouse, { x: bjBetRect.x + bjBetRect.w + 10, y: bjBetRect.y, w: 80, h: bjBetRect.h })) { i = Math.min(L.length - 1, i + 1); B.bet = L[i]; menuSfx('move'); }
      else if ((ok || (mouse.click && inRect(mouse, bjBetRect))) && wallet >= B.bet && B.bet >= BJ.minBet) bjDeal();
    }
    if (back || mouse.right) leave();
  } else if (B.phase === 'deal') {
    if (B.wait >= BJ.dealT) { B.wait = 0; const who = B.queue.shift(); B[who].push(bjDraw()); menuSfx('move'); if (!B.queue.length) { B.reveal = false; bjAfterDeal(); } }
  } else if (B.phase === 'play') {
    const A = bjActions();
    if (tap('left')) { B.sel = (B.sel + A.length - 1) % A.length; menuSfx('move'); }
    if (tap('right')) { B.sel = (B.sel + 1) % A.length; menuSfx('move'); }
    A.forEach((a, k) => { if ((mouse.moved || mouse.click) && inRect(mouse, bjActRect(k, A.length))) { B.sel = k; if (mouse.click) bjAct(a.id); } });
    if (ok) bjAct(A[B.sel].id);
    else if (back || mouse.right) { B.leaving = true; bjAct('stand'); }   // (leaving mid-hand: you STAND, the hand plays out, and it's paid into your wallet before you go)
  } else if (B.phase === 'dealer') {
    if (B.wait >= BJ.dealerT) { B.wait = 0; if (bjTotal(B.dh).t < 17) { B.dh.push(bjDraw()); menuSfx('move'); } else bjFinish(); }
  } else if (B.phase === 'result') {
    if (B.leaving) { if (B.wait > 1.6) leave(); mouse.click = mouse.right = mouse.moved = false; return; }
    if (B.wait > 0.5 && (ok || mouse.click)) { B.phase = 'bet'; B.me = []; B.dh = []; B.result = null; menuSfx('move'); }
    else if (B.wait > 0.5 && (back || mouse.right)) leave();
  }
  mouse.click = mouse.right = mouse.moved = false;
}
function drawBlackjack() {
  const B = bj; if (!B) return;
  withMenuDrawing(() => {
    drawCGBackground();
    const cx = W / 2;
    // the table: a green half-moon
    ctx.save(); ctx.fillStyle = '#5a3418'; ctx.beginPath(); ctx.ellipse(cx, 120, 620, 520, 0, 0, Math.PI); ctx.fill();
    const g = ctx.createRadialGradient(cx, 200, 60, cx, 200, 600); g.addColorStop(0, '#2f8f4e'); g.addColorStop(1, '#14552c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, 120, 585, 485, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,150,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, 120, 430, 330, 0, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.restore();
    chText('BLACKJACK PAYS 3 TO 2', cx, 345, 22, 'rgba(255,230,150,0.55)', 'center', false);
    chText('DEALER STANDS ON ALL 17s', cx, 372, 16, 'rgba(255,230,150,0.45)', 'center', false);
    // the dealer
    pkFace(B.dealer, 150, 120, 54, '#c0303a');
    chText(charName(B.dealer), 150, 205, 20, '#ffffff', 'center'); chText('DEALER', 150, 228, 15, '#c9bfc4', 'center');
    if (B.say) { ctx.globalAlpha = Math.min(1, B.say.t * 2); const tw = Math.max(120, B.say.text.length * 10 + 24), bx = 220, by = 58;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(bx, by, tw, 34, 12); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx, by + 12); ctx.lineTo(bx - 14, by + 22); ctx.lineTo(bx, by + 24); ctx.fill();
      ctx.font = `17px ${CG_FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#1b1b1b'; ctx.fillText(B.say.text, bx + tw / 2, by + 23); ctx.globalAlpha = 1; }
    // the hands
    const hand = (h, y, hide) => { const n = h.length, w = 92, gap = 58, x0 = cx - (n - 1) * gap / 2;
      h.forEach((c, k) => pkCard(x0 + k * gap, y, w, 128, c, !(hide && k === 1), B.result && B.result.kind !== 'lose' && h === B.me && B.result.kind !== 'push')); };
    if (B.dh.length) { hand(B.dh, 170, !B.reveal); const t = B.reveal ? bjTotal(B.dh) : { t: bjVal(B.dh[0]) === 11 ? 11 : bjVal(B.dh[0]) }; chText(String(t.t) + (B.reveal ? '' : ' + ?'), cx, 266, 22, '#ffe9a8', 'center'); }
    if (B.me.length) { hand(B.me, 470, false); const t = bjTotal(B.me); chText((t.soft && t.t < 21 ? 'SOFT ' : '') + t.t, cx, 566, 24, t.t > 21 ? '#ff6a6a' : '#ffe9a8', 'center'); }
    // your bet on the felt
    if (B.phase !== 'bet') { pkChips(cx - 300, 480, B.bet * (B.doubled ? 2 : 1)); chText(B.doubled ? 'DOUBLED' : 'BET', cx - 280, 512, 14, '#c9bfc4', 'center'); }
    // the money
    drawWalletPill(W - 24, 34, 24, B.flash);
    chText('HANDS ' + B.hands, W - 24, 70, 15, '#c9bfc4', 'right');
    if (B.note) chText(B.note.text, cx, 400, 18, '#9ef08a', 'center');
    // the bet picker
    if (B.phase === 'bet') {
      chText('DOODLE BLACKJACK', cx, 340, 60, '#ffd23f', 'center');
      if (wallet < BJ.minBet) {
        chText('YOUR POCKET IS EMPTY', cx, 470, 40, '#ff6a6a', 'center');
        chText('WIN ARCADE TOURNAMENTS TO EARN DOODLE BUCKS  -  ' + bucks(ARCADE_PAY.base) + ' ON EASY, DOUBLING EVERY DIFFICULTY', cx, 512, 18, '#ffffff', 'center');
        chText('BEAT THE BONUS BOSS TOO AND IT DOUBLES AGAIN', cx, 540, 18, '#ffffff', 'center');
        chText('BACK = LEAVE', cx, H - 22, 18, '#c9bfc4', 'center');
      } else {
        chText('PLACE YOUR BET', cx, 520, 26, '#ffffff', 'center');
        const R = bjBetRect; ctx.fillStyle = 'rgba(255,210,63,0.22)'; ctx.beginPath(); ctx.roundRect(R.x, R.y, R.w, R.h, 12); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
        chText(bucks(B.bet) + (B.bet === wallet ? '  ALL IN' : ''), cx, R.y + 44, 36, '#ffd23f', 'center');
        for (const [s, x] of [['<', R.x - 50], ['>', R.x + R.w + 50]]) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.roundRect(x - 40, R.y, 80, R.h, 12); ctx.fill(); chText(s, x, R.y + 46, 40, '#ffffff', 'center'); }
        chText('LEFT / RIGHT = BET    OK = DEAL    BACK = LEAVE', cx, H - 22, 18, '#c9bfc4', 'center');
      }
    }
    // your moves
    if (B.phase === 'play') {
      const A = bjActions();
      A.forEach((a, k) => { const r = bjActRect(k, A.length), on = k === B.sel, col = a.id === 'hit' ? '#2fa64a' : a.id === 'stand' ? '#c0303a' : '#2f6fd6';
        ctx.fillStyle = on ? col : 'rgba(0,0,0,0.7)'; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 10); ctx.fill(); ctx.strokeStyle = on ? '#ffffff' : col; ctx.lineWidth = on ? 3 : 2; ctx.stroke();
        chText(a.text, r.x + r.w / 2, r.y + 38, 26, '#ffffff', 'center'); });
      chText('LEFT / RIGHT + OK    BACK = STAND AND LEAVE', cx, H - 18, 15, '#c9bfc4', 'center');
    }
    // the result
    if (B.phase === 'result' && B.result) {
      const k = iEase.back(Math.min(1, B.wait / 0.3)), R = B.result, good = R.net > 0;
      ctx.save(); ctx.translate(cx, 330); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.beginPath(); ctx.roundRect(-330, -48, 660, 96, 16); ctx.fill();
      chText(R.text, 0, 0, 38, good ? '#9ef08a' : R.net === 0 ? '#ffd23f' : '#ff6a6a', 'center');
      chText(R.net > 0 ? '+' + bucks(R.net) : R.net < 0 ? '-' + bucks(-R.net) : 'YOUR BET COMES BACK', 0, 34, 22, '#ffffff', 'center');
      ctx.restore();
      if (B.wait > 0.5 && !B.leaving) chText('OK = NEXT HAND    BACK = CASH OUT AND LEAVE', cx, H - 22, 18, '#c9bfc4', 'center');
    }
    if (B.leaving) chText('CASHING OUT  -  EVERYTHING GOES IN YOUR WALLET', cx, 420, 22, '#9ef08a', 'center');
  });
}
MINIGAMES.push({ id: 'blackjack', name: 'DOODLE BLACKJACK', desc: 'Bet your Doodle Bucks against a dealer from the cast. Blackjack pays 3 to 2. Earn bucks by winning Arcade.', color: '#c0303a',
  open(dev) { openBlackjack(dev); } });

// ---------------- THE SHOP ----------------
// THE SHOP is 8 SECTIONS (SHOP_CATS); each opens its own shelf of up to 8 things to buy.
// An item: { id, name, price, desc, color, draw(x, y, size), video?: an intro-style def it plays once you own it }.
// Buy once, owned forever (see shopOwns). Sections with no name yet show as COMING SOON.
const SHOP_CATS = [
  { id: 'skins', name: 'SKINS', color: '#ff8ad8', desc: 'NEW LOOKS FOR THE CAST', items: [] },
  { id: 'videos', name: 'VIDEOS', color: '#6ab8ff', desc: 'ANIMATED SHORTS FROM THE DOODLE BROTHERS UNIVERSE', items: [] },
  null, null, null, null, null, null,
];
const shopCat = id => SHOP_CATS.find(c => c && c.id === id);
const SHOP_OWNED_KEY = 'db-shop-owned';
let shopOwned = (() => { try { const v = JSON.parse(localStorage.getItem(SHOP_OWNED_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
const shopOwns = id => shopOwned.includes(id);
function shopBuy(it) {
  if (shopOwns(it.id)) return 'owned';
  if (!walletSpend(it.price)) return 'poor';
  shopOwned.push(it.id); try { localStorage.setItem(SHOP_OWNED_KEY, JSON.stringify(shopOwned)); } catch (e) {}
  if (it.onBuy) it.onBuy(); return 'bought';
}
// PLAY a video you own - through the intro player, and back to its shelf when it ends (or you skip it)
function shopPlay(it) {
  const back = shop ? { cat: shop.cat, sel: shop.sel, dev: shop.dev } : null;
  shop = null; scene = 'home';
  startIntro('shop', { ...it.video, onEnd: () => { openShop(back && back.dev); if (back) { shop.cat = back.cat; shop.sel = back.sel; } } });
}
const SHOP_GRID = { cols: 4, rows: 2, x0: 130, y0: 190, w: 240, h: 200, gap: 20 };
const shopRect = k => ({ x: SHOP_GRID.x0 + (k % SHOP_GRID.cols) * (SHOP_GRID.w + SHOP_GRID.gap), y: SHOP_GRID.y0 + Math.floor(k / SHOP_GRID.cols) * (SHOP_GRID.h + SHOP_GRID.gap), w: SHOP_GRID.w, h: SHOP_GRID.h });
let shop = null;
function openShop(dev) { shop = { cat: null, sel: 0, catSel: 0, t: 0, msg: null, flash: 0, dev: dev || 'keyboard' }; scene = 'shop'; }
function shopUpdate(dt) {
  const S = shop; if (!S) { scene = 'home'; return; } S.t += dt; S.flash = Math.max(0, S.flash - dt);
  if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
  const devs = menuDevices(dt), tap = k => devs.find(d => d.tap[k]), n = SHOP_GRID.cols * SHOP_GRID.rows;
  const C = S.cat && shopCat(S.cat);
  const pick = k => {
    if (!C) {                                                                    // the SECTIONS: open one
      const c = SHOP_CATS[k]; if (!c) { S.msg = { text: 'COMING SOON', t: 1.4 }; menuSfx('back'); return; }
      S.catSel = k; S.cat = c.id; S.sel = 0; S.msg = null; menuSfx('go'); return;
    }
    const it = C.items[k]; if (!it) return;
    if (it.video && shopOwns(it.id)) { menuSfx('go'); shopPlay(it); return; }     // (owned video: WATCH it)
    const r = shopBuy(it);
    S.msg = { text: r === 'bought' ? 'BOUGHT ' + it.name + '!' + (it.video ? '  -  OK TO WATCH' : '') : r === 'owned' ? 'YOU ALREADY OWN THAT' : 'NOT ENOUGH BUCKS', t: 2, good: r === 'bought' }; if (r === 'bought') S.flash = 1; menuSfx(r === 'bought' ? 'go' : 'back'); };
  const key = C ? 'sel' : 'catSel';
  if (tap('left')) { S[key] = (S[key] + n - 1) % n; menuSfx('move'); }
  if (tap('right')) { S[key] = (S[key] + 1) % n; menuSfx('move'); }
  if (tap('up') || tap('down')) { S[key] = (S[key] + SHOP_GRID.cols) % n; menuSfx('move'); }
  for (let k = 0; k < n; k++) if ((mouse.moved || mouse.click) && inRect(mouse, shopRect(k))) { if (S[key] !== k && mouse.moved) menuSfx('move'); S[key] = k; if (mouse.click) pick(k); }
  if (shop === S && (tap('ok') || tap('start'))) pick(S[key]);
  if (shop === S && (tap('back') || tap('esc') || mouse.right)) { if (C) { S.cat = null; S.msg = null; menuSfx('back'); } else { shop = null; goHome(); } }
  mouse.click = mouse.right = mouse.moved = false;
}
function shopTile(r, on, dashed) {
  ctx.fillStyle = on ? 'rgba(255,210,63,0.18)' : 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.fill();
  ctx.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = on ? 3 : 1.5; if (dashed) ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
}
function shopSoon(r) { chText('?', r.x + r.w / 2, r.y + 108, 70, 'rgba(255,255,255,0.18)', 'center', false); chText('COMING SOON', r.x + r.w / 2, r.y + r.h - 22, 18, 'rgba(255,255,255,0.4)', 'center'); }
// the little ICONS on the section tiles
function shopCatIcon(id, x, y, col) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 6; ctx.lineJoin = ctx.lineCap = 'round';
  if (id === 'skins') { ctx.beginPath(); ctx.moveTo(-40, -30); ctx.lineTo(-18, -44); ctx.quadraticCurveTo(0, -30, 18, -44); ctx.lineTo(40, -30); ctx.lineTo(30, -8); ctx.lineTo(22, -12); ctx.lineTo(22, 40); ctx.lineTo(-22, 40); ctx.lineTo(-22, -12); ctx.lineTo(-30, -8); ctx.closePath(); ctx.stroke(); }   // a shirt
  else if (id === 'videos') { ctx.beginPath(); ctx.roundRect(-48, -34, 96, 68, 10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(20, 0); ctx.lineTo(-12, 18); ctx.closePath(); ctx.fill(); }   // a play button
  ctx.restore();
}
function drawShop() {
  const S = shop; if (!S) return;
  const C = S.cat && shopCat(S.cat);
  withMenuDrawing(() => {
    drawCGBackground();
    chText(C ? C.name : 'THE SHOP', W / 2, 110, 72, C ? C.color : '#ffd23f', 'center');
    chText(C ? (C.items.length ? C.desc : 'THIS SHELF IS BEING STOCKED  -  NEW STUFF IS ON THE WAY') : 'SPEND YOUR DOODLE BUCKS  -  PICK A SECTION', W / 2, 150, 20, '#ffffff', 'center');
    drawWalletPill(W - 24, 34, 24, S.flash);
    for (let k = 0; k < SHOP_GRID.cols * SHOP_GRID.rows; k++) {
      const r = shopRect(k);
      if (!C) {                                                                  // THE SECTIONS
        const c = SHOP_CATS[k], on = k === S.catSel; shopTile(r, on, !c); if (!c) { shopSoon(r); continue; }
        shopCatIcon(c.id, r.x + r.w / 2, r.y + 84, c.color);
        chText(c.name, r.x + r.w / 2, r.y + r.h - 40, 26, '#ffffff', 'center');
        const own = c.items.filter(it => shopOwns(it.id)).length;
        chText(c.items.length ? `${own} / ${c.items.length} OWNED` : 'COMING SOON', r.x + r.w / 2, r.y + r.h - 14, 15, c.items.length ? '#c9bfc4' : 'rgba(255,255,255,0.4)', 'center');
        continue;
      }
      const it = C.items[k], on = k === S.sel, own = it && shopOwns(it.id);        // ONE SECTION's shelf
      shopTile(r, on, !it); if (!it) { shopSoon(r); continue; }
      if (it.draw) it.draw(r.x + r.w / 2, r.y + 84, 60);
      chText(it.name, r.x + r.w / 2, r.y + r.h - 46, it.name.length > 14 ? 15 : 19, '#ffffff', 'center');
      chText(own ? (it.video ? 'OWNED  -  WATCH' : 'OWNED') : bucks(it.price), r.x + r.w / 2, r.y + r.h - 18, 20, own ? '#9ef08a' : wallet >= it.price ? '#ffd23f' : '#ff6a6a', 'center');
    }
    const it = C && C.items[S.sel], c = !C && SHOP_CATS[S.catSel];
    if (it && it.desc) chText(it.desc, W / 2, 650, 18, '#ffffff', 'center'); else if (c && c.desc) chText(c.desc, W / 2, 650, 18, '#ffffff', 'center');
    if (S.msg) chText(S.msg.text, W / 2, 620, 26, S.msg.good ? '#9ef08a' : S.msg.good === undefined ? '#c9bfc4' : '#ff6a6a', 'center');
    chText(C ? 'OK = BUY / WATCH    BACK = SECTIONS' : 'EARN BUCKS IN ARCADE  -  DOUBLE THEM AT BLACKJACK (MINIGAMES)    OK = OPEN    BACK = HOME', W / 2, H - 22, 16, '#c9bfc4', 'center');
  });
}
