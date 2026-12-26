// =====================================================================
//  SOUND PACK: extra sound files (sounds/battle/sfx-*), played over the game's own sounds
//   - CHARACTER SELECT: "CHOOSE YOUR CHARACTER!" every time the select screen opens
//   - PICKING a fighter (dropping your token on them): the "ready" chime
//   - SEVON: every melee hit he lands rings with a sword hit
//   - FLAME KING: his hits burn - a small fire hit for light ones, bigger roaring fire for the heavy ones
// =====================================================================
const SPACK = {
  chooseChar: { src: 'sounds/battle/sfx-choose-your-character.mp3', vol: 0.9 },
  selectReady: { src: 'sounds/battle/sfx-select-ready.wav', vol: 0.8 },
  sevonSword: { src: 'sounds/battle/sfx-sevon-sword-hit.wav', vol: 0.7 },
  fireS: { src: 'sounds/battle/sfx-fire-s.wav', vol: 0.55 },
  fireSDmg: { src: 'sounds/battle/sfx-fire-s-damage.wav', vol: 0.6 },
  fireL: { src: 'sounds/battle/sfx-fire-l.wav', vol: 0.65 },
  hailieKnife: { src: 'sounds/battle/hailie-slash.wav', vol: 0.85 },   // (every cut HAILIE makes with her knife: sfx.knife)
  fireLLDmg: { src: 'sounds/battle/sfx-fire-ll-damage.wav', vol: 0.7 },
};
const spackEls = {};
for (const k in SPACK) { try { const el = new Audio(SPACK[k].src); el.preload = 'auto'; spackEls[k] = el; } catch (e) {} }
// play one (vol 0..1 on top of its own level; follows MASTER x SOUND EFFECTS). false = couldn't
function playSpack(key, vol = 1) {
  const el = spackEls[key]; if (!el || !soundOn) return false;
  const v = clamp(SPACK[key].vol * vol * settings.master * settings.sfx, 0, 1); if (!(v > 0.001)) return true;   // (muted - or a bad number: stay quiet)
  const c = el.cloneNode(); c.volume = v; c.playbackRate = 0.95 + realRandom() * 0.1; c.play().catch(() => {}); return true;
}
// "CHOOSE YOUR CHARACTER!" - whenever the select screen opens (from the menu, after a match, a rematch...)
let spackLastScene = null, spackChooseAt = -9;
function spackSceneTick() {
  if (scene === 'select' && spackLastScene !== 'select' && menuTime - spackChooseAt > 1.5) { spackChooseAt = menuTime; playSpack('chooseChar'); }
  spackLastScene = scene;
}
// a landed hit (from applyHit): the attacker's own flavour on top of the normal hit sound
function spackHit(by, h, src, power) {
  if (!by || !by.char || src.shot) return; if (!Number.isFinite(power)) power = 0.5;                       // (melee only - projectiles keep their own sounds)
  if (by.char === 'SEVON') playSpack('sevonSword', 0.7 + power * 0.4);
  else if (by.char === 'FLAMEKING') {
    if (power >= 0.75) { playSpack('fireLLDmg', 0.85 + power * 0.15); playSpack('fireL', 0.5); }   // the big ones roar
    else if (power >= 0.4) playSpack(realRandom() < 0.5 ? 'fireL' : 'fireSDmg', 0.8 + power * 0.3);
    else playSpack(realRandom() < 0.5 ? 'fireS' : 'fireSDmg', 0.8);                                 // jabs crackle
  }
}
