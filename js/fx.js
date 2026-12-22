/* =========================================================
   fx.js – Snowfall, confetti, animated counters
   ========================================================= */
(function () {
  'use strict';
  window.GAA = window.GAA || {};
  const fx = {};
  let level = 'high';

  /* ---------- Snow ---------- */
  let snowCv, snowCtx, flakes = [], snowOn = true, raf = null;
  function sizeCanvas(cv) { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  function makeFlake(randomY) {
    return { x: Math.random() * snowCv.width, y: randomY ? Math.random() * snowCv.height : -10, r: (Math.random() * 2.2 + 0.6) * devicePixelRatio, s: (Math.random() * 0.6 + 0.25) * devicePixelRatio, w: Math.random() * Math.PI * 2, o: Math.random() * 0.5 + 0.25 };
  }
  function snowCount() { return !snowOn || level === 'off' ? 0 : level === 'low' ? 45 : 120; }
  function snowLoop() {
    raf = requestAnimationFrame(snowLoop);
    const n = snowCount();
    while (flakes.length < n) flakes.push(makeFlake(true));
    if (flakes.length > n) flakes.length = n;
    snowCtx.clearRect(0, 0, snowCv.width, snowCv.height);
    if (!n) return;
    snowCtx.fillStyle = '#fff';
    for (const f of flakes) {
      f.y += f.s; f.w += 0.01; f.x += Math.sin(f.w) * 0.35 * devicePixelRatio;
      if (f.y > snowCv.height + 5) Object.assign(f, makeFlake(false));
      snowCtx.globalAlpha = f.o; snowCtx.beginPath(); snowCtx.arc(f.x, f.y, f.r, 0, 6.283); snowCtx.fill();
    }
    snowCtx.globalAlpha = 1;
  }

  /* ---------- Confetti ---------- */
  let cfCv, cfCtx, pieces = [], cfRaf = null;
  const COLORS = ['#e8c35a', '#fff4c2', '#c0392b', '#2e8b57', '#ffffff', '#d4a537', '#e74c3c'];
  function cfLoop() {
    cfCtx.clearRect(0, 0, cfCv.width, cfCv.height);
    pieces = pieces.filter(p => p.y < cfCv.height + 40 && p.life > 0);
    for (const p of pieces) {
      p.vy += 0.12 * devicePixelRatio; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      cfCtx.save(); cfCtx.translate(p.x, p.y); cfCtx.rotate(p.rot); cfCtx.fillStyle = p.c;
      if (p.shape) { cfCtx.beginPath(); cfCtx.arc(0, 0, p.w / 2, 0, 6.283); cfCtx.fill(); } else cfCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
      cfCtx.restore();
    }
    cfRaf = pieces.length ? requestAnimationFrame(cfLoop) : null;
  }
  fx.confetti = function (amount = 1, colors) {
    if (level === 'off' || !cfCv) return;
    const n = Math.round((level === 'low' ? 70 : 200) * amount);
    const W = cfCv.width, H = cfCv.height, d = devicePixelRatio;
    for (let i = 0; i < n; i++) {
      const fromLeft = i % 2 === 0;
      pieces.push({ x: fromLeft ? 0 : W, y: H * (0.55 + Math.random() * 0.2), vx: (fromLeft ? 1 : -1) * (Math.random() * 9 + 5) * d, vy: -(Math.random() * 12 + 8) * d,
        w: (Math.random() * 8 + 6) * d, h: (Math.random() * 10 + 6) * d, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: (colors || COLORS)[i % (colors || COLORS).length], shape: Math.random() < 0.25, life: 600 });
    }
    if (!cfRaf) cfLoop();
  };
  fx.goldRain = function () { fx.confetti(0.6, ['#e8c35a', '#fff4c2', '#d4a537', '#b8892c']); };

  /* ---------- Animated number counter ---------- */
  fx.countTo = function (el, to, opts = {}) {
    if (!el) return;
    const from = opts.from || 0, dur = level === 'off' ? 0 : (opts.duration || 1600), fmt = opts.format || (v => GAA.eur(v));
    const tick = opts.tick;
    if (!dur) { el.textContent = fmt(to); if (opts.done) opts.done(); return; }
    const t0 = performance.now(); let lastTick = 0;
    function step(now) {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (tick && now - lastTick > 70 && p < 1) { lastTick = now; tick(); }
      if (p < 1) requestAnimationFrame(step); else if (opts.done) opts.done();
    }
    requestAnimationFrame(step);
  };

  fx.setLevel = function (l) { level = l; document.body.classList.toggle('anim-off', l === 'off'); document.body.classList.toggle('anim-low', l === 'low'); };
  fx.setSnow = function (on) { snowOn = on; };
  fx.level = () => level;

  fx.init = function () {
    snowCv = document.getElementById('snow'); snowCtx = snowCv.getContext('2d');
    cfCv = document.getElementById('confetti'); cfCtx = cfCv.getContext('2d');
    const rs = () => { sizeCanvas(snowCv); sizeCanvas(cfCv); flakes = []; };
    rs(); addEventListener('resize', rs);
    snowLoop();
  };
  GAA.fx = fx;
})();
