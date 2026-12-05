// THE iPHONE / iPAD WEB VERSION ONLY (GitHub Pages - see .github/workflows/pages.yml; never in the PC app or the APK).
// Safari only lets sound start from a real tap: the first tap (on the start screen) turns it on. Plus the how-to.
addEventListener('touchend', () => { try { unlockAudio(); } catch (e) {} });
(() => {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios || window.appInfo) return;
  const tip = document.getElementById('iosTip'), app = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (app) document.getElementById('iosAdd').style.display = 'none';
  tip.style.display = 'flex';
  tip.addEventListener('touchend', () => { tip.style.display = 'none'; }, { once: true });
})();
