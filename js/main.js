/* =========================================================
   main.js – Bootstrap
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA;
  GAA.PHOTO_VERSION = GAA.PHOTO_VERSION || '20261119';
  function start() {
    GAA.fx.init();
    GAA.UI.applySettings();
    GAA.UI.buildLights();
    GAA.UI.wire();
    // Browsers only allow audio after a user gesture
    const unlock = () => { GAA.audio.unlock(); GAA.audio.startMusicIfEnabled(); };
    document.addEventListener('pointerdown', unlock, { once: true });
    document.addEventListener('keydown', unlock, { once: true });
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
    GAA.UI.render();
    splash();
  }
  /** Short club-themed loading screen – never blocks clicks, fades out by itself. */
  function splash() {
    try {
      const tip = GAA.banterPick(GAA.BANTER.tips, Date.now() / 1000);
      const el = document.createElement('div'); el.className = 'club-splash'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `<div class="cs-inner"><img src="${GAA.clubLogo(false)}" alt=""><b>${GAA.B.UP}</b><span>${GAA.B.event.en} ${GAA.B.year}</span><div class="cs-bar"><i></i></div><em>${GAA.t('splashLoading')}</em><p>${tip}</p></div>`;
      document.body.appendChild(el);
      setTimeout(() => el.classList.add('out'), 1700); setTimeout(() => el.remove(), 2500);
    } catch (e) { /* purely decorative */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
