/* =========================================================
   ui.js – All screens, overlays and host controls
   Screens: menu · setup · auction · final · awards · settings
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA;
  const t = (k, v) => GAA.t(k, v), tr = o => GAA.tr(o), eur = (n, s) => GAA.eur(n, s);
  const game = GAA.game;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const UI = {
    screen: 'menu', settingsTab: 'game', setupTeams: [], hideControls: false,
    revealed: {}, unveiled: {}, curtain: {}, awardRevealed: false, liveInc: null, showHistory: false,
    autoKey: null, autoTimer: null, lastTickSec: null, editItem: null
  };
  GAA.UI = UI;

  /* =================== Helpers =================== */
  function S() { return GAA.settings; }
  const LL = (de, en) => (GAA.lang === 'en' ? en : de);
  const DH = () => GAA.Dual && GAA.Dual.role === 'host', AUD = () => GAA.Dual && GAA.Dual.role === 'audience', fwd = (n, a) => { if (DH()) GAA.Dual.fx(n, a); };
  function stars(n) { return '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>'; }
  /* Image priority: uploaded image › own photo (assets/images/photos/<id>.jpg) › bundled studio image (item.img in assets/images/…)
     › built-in illustration. Every step falls back automatically if a file is missing. */
  function embedded(path) { return (GAA.EMBEDDED_IMAGES && GAA.EMBEDDED_IMAGES[path]) || path; }
  function photoTag(item) {
    const first = embedded(`assets/images/photos/${item.id}.jpg`) + (GAA.EMBEDDED_IMAGES ? '' : `?v=${GAA.PHOTO_VERSION || 1}`);
    const second = item.img ? embedded(item.img) : '';
    return `<img src="${first}" data-id="${esc(item.id)}" data-alt="${second}" data-art="${esc(item.art || 'unknown')}" onerror="GAA.imgFail(this)" alt="" decoding="async">`;
  }
  GAA.imgFail = function (img) {
    const alt = img.getAttribute('data-alt');
    if (alt) { img.removeAttribute('data-alt'); img.src = alt; return; }
    const w = img.parentNode; if (!w) return;
    const sil = img.getAttribute('data-sil');
    w.classList.remove('photo', 'mystery-photo'); if (sil) w.classList.add('silhouette');
    const lv = w.closest('.has-photo'); if (lv) lv.classList.remove('has-photo');
    w.innerHTML = GAA.art(img.getAttribute('data-art'), { real: !sil });
  };
  function usePhoto(item) { return !item.image && S().imageQuality !== 'vector'; }
  function artHTML(item, hidden, extraClass = '') {
    if (hidden) {
      if (item.image) return `<div class="art-wrap blurred ${extraClass}"><img src="${item.image}" alt=""></div>`;
      if (item.mysteryImg && S().imageQuality !== 'vector') return `<div class="art-wrap photo mystery-photo ${extraClass}"><img src="${embedded(item.mysteryImg)}" data-art="${esc(item.art || 'unknown')}" data-sil="1" onerror="GAA.imgFail(this)" alt=""></div>`;
      return `<div class="art-wrap silhouette ${extraClass}">${GAA.art(item.art)}</div>`;
    }
    if (item.image) return `<div class="art-wrap photo ${extraClass}"><img src="${item.image}" alt=""></div>`;
    if (usePhoto(item)) return `<div class="art-wrap photo ${extraClass}">${photoTag(item)}</div>`;
    return `<div class="art-wrap ${extraClass}">${GAA.art(item.art, { real: true })}</div>`;
  }
  UI.imgHTML = item => artHTML(item, false);
  /* small photo thumbnail (portfolios, history, highlights, awards) */
  function thumb(item, cls = '') { return `<span class="thumb ${cls}" title="${esc(tr(item.name))}">${artHTML(item, false)}</span>`; }
  function collectionThumbs(G, teamId, cls = '') {
    const won = G.results.filter(r => r.winnerId === teamId).sort((a, b) => a.lotIndex - b.lotIndex);
    return won.length ? `<div class="thumbs">${won.map(r => thumb(r.item, cls)).join('')}</div>` : `<i class="muted">${t('noPurchases')}</i>`;
  }
  function provLine(item) {
    const p = item.prov || (GAA.isFootball(item) ? 'inspired' : 'fictional');
    if (p === 'fictional') return '';
    if (p === 'inspired' && !item.legend) return `<div class="prov">ℹ ${esc(t('prov_style'))}</div>`;
    return `<div class="prov">ℹ ${esc(t('prov_' + p, { legend: item.legend }))}</div>`;
  }
  const clubLogo = (cls = '', small = true) => `<img class="club-logo ${cls}" src="${GAA.clubLogo(small)}" alt="${GAA.B.name}" draggable="false">`;
  const moveHTML = d => d > 0 ? `<span class="mv up" title="${t('moveUp', { n: d })}">▲${d > 1 ? d : ''}</span>` : d < 0 ? `<span class="mv down" title="${t('moveDown', { n: -d })}">▼${d < -1 ? -d : ''}</span>` : `<span class="mv same" title="${t('moveSame')}">–</span>`;
  function teamColorDot(team) { return `<span class="dot" style="background:${team.color}"></span>`; }
  function teamName(id) { const tm = game.team(id); return tm ? esc(tm.name) : '?'; }
  function phaseIdentityRevealed(G, idx) { return !G.lots[idx].mystery || !!game.resultFor(idx); }

  function toast(msg, kind = '') {
    const el = $('#toast'); const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = msg;
    el.appendChild(d); setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3100);
  }
  GAA.toast = toast;
  GAA.onStorageError = () => toast(t('storageFull'), 'bad');

  function modal(html, cls = '') {
    const m = $('#modal'); m.innerHTML = `<div class="modal-bg" data-act="modal-bg"></div><div class="modal ${cls}">${html}</div>`; m.classList.add('open');
    const f = m.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 50);
  }
  function closeModal() { const m = $('#modal'); m.classList.remove('open'); m.innerHTML = ''; UI.bidTeam = null; }
  UI.closeModal = closeModal;
  function confirmBox(text) {
    return new Promise(res => {
      modal(`<h3 class="modal-title">${esc(t('confirm'))}</h3><p class="confirm-text">${esc(text)}</p>
        <div class="modal-actions"><button class="btn ghost" id="cfNo">${t('cancel')}</button><button class="btn gold" id="cfYes" autofocus>${t('yes')}</button></div>`, 'small');
      $('#cfNo').onclick = () => { closeModal(); res(false); };
      $('#cfYes').onclick = () => { closeModal(); res(true); };
    });
  }
  UI.confirmBox = confirmBox;

  function announce(html, cls = '', ms = 1800) {
    fwd('announce', [html, cls, ms]);
    const el = $('#announce'); el.className = 'announce ' + cls; el.innerHTML = html;
    void el.offsetWidth; el.classList.add('show');
    clearTimeout(UI.annTimer); UI.annTimer = setTimeout(() => el.classList.remove('show'), ms);
  }
  /* ---------- Hybrid mode helpers ---------- */
  const styleIcon = st => (st === 'live' ? '🔨' : '🔒');
  const styleName = (st, long) => t(st === 'live' ? (long ? 'styleLiveLong' : 'styleLiveShort') : (long ? 'styleSealedLong' : 'styleSealedShort'));
  function styleTag(st, extra = '') { return `<span class="afmt fmt-${st} ${extra}">${styleIcon(st)} ${esc(styleName(st))}</span>`; }
  function hybridPlanPreview(n) {
    const plan = game.hybridSchedule(n, S()), live = plan.filter(x => x === 'live').length;
    return `<div class="hy-preview"><span>${esc(t('hybridPreview', { n, live, sealed: n - live }))}</span><span class="hy-strip">${plan.map(x => `<i class="${x}" title="${esc(styleName(x))}"></i>`).join('')}</span></div>`;
  }
  /** Short, skippable title card before a hybrid auction opens in a new format. */
  function modeTransition(st, done) {
    fwd('modeTransition', [st]); done = done || (() => {});
    let el = $('#modeTrans');
    if (!el) { el = document.createElement('div'); el.id = 'modeTrans'; el.className = 'mode-trans'; document.body.appendChild(el); }
    const finish = () => { if (!UI.transOn) return; UI.transOn = false; clearTimeout(UI.transTimer); el.classList.remove('show'); el.onclick = null; done(); };
    el.innerHTML = `<div class="mt-card mt-${st}">${clubLogo('mt-logo')}<div class="mt-ic">${styleIcon(st)}</div><div class="mt-title">${esc(t(st === 'live' ? 'transLiveTitle' : 'transSealedTitle'))}</div><div class="mt-sub">${esc(t(st === 'live' ? 'transLiveSub' : 'transSealedSub'))}</div><small class="mt-skip">${esc(t('transSkip'))}</small></div>`;
    void el.offsetWidth; el.classList.add('show');
    UI.transOn = true; UI.transFinish = finish; el.onclick = finish;
    GAA.sfx(st === 'live' ? 'refWhistle' : 'whoosh');
    UI.transTimer = setTimeout(finish, 2500);
  }
  UI.modeTransition = modeTransition;

  /* ---------- Announcer (speech manager priorities: 1 win · 2 bid · 3 result · 4 countdown · 5 "higher?" · 6 commentary) ---------- */
  const CALL_PRIO = { callSold: 1, callOpen: 3, callStart: 3, callClosed: 3, callNoSale: 3, callOnce: 4, callTwice: 4, callHigher: 5 };
  const say = (text, prio, key) => GAA.speech && GAA.speech.say(text, { prio, key });
  const spAmt = v => GAA.spokenAmount(v);
  function call(key, extra) {
    const txt = t(key), G = game.get();
    announce(`<div class="ann-text">${esc(txt)}</div>${extra ? `<div class="ann-sub">${extra}</div>` : ''}`, 'call ' + key, key === 'callSold' ? 2600 : 1700);
    GAA.sfx(key === 'callSold' ? 'hammer3' : key === 'callOpen' || key === 'callStart' ? 'open' : 'call');
    let spoken = txt;
    if ((key === 'callOpen' || key === 'callStart') && G) spoken = GAA.sp(G.lotStyle === 'live' ? 'spOpen' : 'spOpenSealed', { n: G.current + 1 }) + (key === 'callStart' ? ' ' + txt + ' ' + spAmt(game.startingBid()) : '');
    else if (key === 'callHigher' || key === 'callOnce' || key === 'callTwice') spoken = txt;
    else if (extra) spoken = txt + ' ' + extra.replace(/<[^>]+>/g, '');
    say(spoken, CALL_PRIO[key] || 3, key === 'callHigher' ? 'higher' : key);
  }
  /* item labels (the legendary finale has its own, humorous ones) */
  const rarityText = item => (item.rarityLabel ? `<b class="myth">${esc(tr(item.rarityLabel))}</b>` : `${stars(item.rarity)} ${t('rar_' + item.rarity)}`);
  const condText = item => (item.conditionLabel ? esc(tr(item.conditionLabel)) : `${stars(item.condition)} ${t('con_' + item.condition)}`);
  const attrsHTML = item => (item.attributes && item.attributes.length ? `<div class="lot-attrs"><h4 class="sec-title">${t('finaleAttrs')}</h4><dl>${item.attributes.map(a => `<dt>${esc(tr(a.k))}</dt><dd>${esc(tr(a.v))}</dd>`).join('')}</dl></div>` : '');
  function finaleSoonHTML(G) {
    const n = game.lotsUntilFinale(); if (n < 1 || n > 3) return '';
    return `<div class="finale-soon">🏆 ${esc(n === 1 ? t('finaleNext') : t('finaleSoon', { n }))}</div>`;
  }

  /** The legendary finale reveal: ~14 s, humorous, skippable. Runs once per lot after the hammer. */
  function legendSequence(idx) {
    const G = game.get(), lot = G && G.lots[idx]; if (!lot) return;
    fwd('legendSequence', [idx]);
    let el = $('#legendSeq'); if (!el) { el = document.createElement('div'); el.id = 'legendSeq'; el.className = 'legend-seq'; document.body.appendChild(el); }
    const item = lot.item, timers = [];
    const step = (ms, fn) => timers.push(setTimeout(() => { if (UI.legendOn) fn(); }, ms));
    el.innerHTML = `<div class="ls-stage"><div class="ls-rays"></div>
        <img class="ls-teaser" src="${embedded(item.mysteryImg || '')}" alt="">
        <div class="ls-photo">${artHTML(item, false)}</div>
        <div class="ls-text" id="lsText"></div>
        <h2 class="ls-title">${esc(tr(item.name))}</h2>
        <dl class="ls-attrs">${(item.attributes || []).map((a, i) => `<div style="animation-delay:${i * 0.55}s"><dt>${esc(tr(a.k))}</dt><dd>${esc(tr(a.v))}</dd></div>`).join('')}</dl>
      </div><button class="btn gold ls-skip" id="lsSkip">${t('finaleSkip')}</button>`;
    const text = k => { const x = $('#lsText'); if (x) { x.classList.remove('in'); void x.offsetWidth; x.textContent = t(k); x.classList.add('in'); } };
    const finish = () => {
      if (!UI.legendOn) return; UI.legendOn = false; timers.forEach(clearTimeout);
      UI.legendDone = UI.legendDone || {}; UI.legendDone[idx] = true;
      const after = UI.afterLegend; UI.afterLegend = null; if (after) setTimeout(after, 450);
      el.classList.remove('show', 's2', 's3', 's4', 's5'); setTimeout(() => { if (!UI.legendOn) el.innerHTML = ''; }, 400);
      GAA.speech && GAA.speech.cancel(q => q.key === 'legend');
      render();
    };
    clearTimeout(UI.legendTimer); UI.legendOn = true; UI.legendFinish = finish;
    void el.offsetWidth; el.classList.add('show');
    $('#lsSkip').onclick = finish;
    text('lsStep1'); GAA.sfx('drumroll', 2.4); say(t('spFinaleReveal1'), 3, 'legend');
    step(2600, () => { el.classList.add('s2'); text('lsStep2'); GAA.sfx('legend'); });
    step(5200, () => { el.classList.add('s3'); text('lsStep3'); });
    step(7600, () => { el.classList.add('s4'); text('lsStep4'); });
    step(8600, () => { el.classList.add('s5'); GAA.sfx('goal'); GAA.fx.confetti(1.3, ['#FCE003', '#17287F', '#ffffff']); say(t('spFinaleReveal2'), 3, 'legend'); });
    step(14200, finish);
  }
  UI.legendSequence = legendSequence;

  /* =================== Decorations =================== */
  function buildLights() {
    const el = $('#lights'); const n = Math.max(14, Math.round(innerWidth / 70));
    const colors = ['#FCE003', '#ffffff', '#4d6bff', '#ff5a5a', '#FCE003', '#9fd2ff']; // club yellow, floodlight white, club blue + a festive red
    let path = 'M0,4'; const bulbs = [];
    for (let i = 0; i < n; i++) {
      const x1 = (i / n) * 100, x2 = ((i + 1) / n) * 100;
      path += ` Q${(x1 + x2) / 2},${16} ${x2},4`;
      const bx = (x1 + x2) / 2;
      bulbs.push(`<span class="bulb" style="left:${bx}%;--c:${colors[i % colors.length]};animation-delay:${(i % 5) * 0.37}s"></span>`);
    }
    el.innerHTML = `<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="${path}" stroke="#1d2b1d" stroke-width="0.4" fill="none" vector-effect="non-scaling-stroke"/></svg>${bulbs.join('')}`;
  }
  UI.buildLights = buildLights;
  const sprig = (cls) => `<svg class="sprig ${cls}" viewBox="0 0 200 200" aria-hidden="true">
    ${[...Array(9)].map((_, i) => `<path d="M10,10 L${60 + i * 14},${30 + i * 16}" stroke="#1f4d2b" stroke-width="3"/>${[...Array(8)].map((__, j) => `<path d="M${10 + (50 + i * 14) * j / 8},${10 + (20 + i * 16) * j / 8} l${-8 + (j % 2) * 16},${10}" stroke="#2c6b3a" stroke-width="2.5"/>`).join('')}`).join('')}
    <circle cx="95" cy="95" r="14" fill="#b3202a"/><circle cx="90" cy="90" r="4" fill="#fff" opacity=".6"/>
    <circle cx="140" cy="70" r="10" fill="#d4a537"/><circle cx="60" cy="130" r="9" fill="#d4a537"/>
    <path d="M118,128 c10,-6 20,4 12,12 c8,-8 18,2 12,12" stroke="#b3202a" stroke-width="4" fill="none"/></svg>`;

  UI.trophySVG = c => trophySVG(c);
  function trophySVG(cls = '') {
    return `<svg class="trophy ${cls}" viewBox="0 0 200 240" aria-hidden="true"><defs><linearGradient id="trg" x1="0" x2="1"><stop offset="0" stop-color="#8a6216"/><stop offset=".45" stop-color="#ffe9a0"/><stop offset=".6" stop-color="#e2b84f"/><stop offset="1" stop-color="#7a5512"/></linearGradient></defs>
      <path d="M50,20 L150,20 L145,90 C140,130 115,145 100,145 C85,145 60,130 55,90Z" fill="url(#trg)"/>
      <path d="M52,35 C10,35 15,95 60,100 M148,35 C190,35 185,95 140,100" stroke="url(#trg)" stroke-width="10" fill="none"/>
      <rect x="88" y="145" width="24" height="35" fill="url(#trg)"/><path d="M60,180 L140,180 L150,215 L50,215Z" fill="url(#trg)"/>
      <rect x="45" y="215" width="110" height="16" rx="3" fill="#3a2410"/><path d="M100,48 l8,16 18,3 -13,12 3,18 -16,-8 -16,8 3,-18 -13,-12 18,-3z" fill="#fff6d0" opacity=".85"/></svg>`;
  }
  function awardIcon(type) {
    const g = `<defs><linearGradient id="ag_${type}" x1="0" x2="1"><stop offset="0" stop-color="#8a6216"/><stop offset=".45" stop-color="#ffe9a0"/><stop offset=".65" stop-color="#e2b84f"/><stop offset="1" stop-color="#7a5512"/></linearGradient></defs>`;
    const G = `url(#ag_${type})`;
    const icons = {
      cup: trophySVG('award-cup'),
      board: `<svg viewBox="0 0 200 200">${g}<rect x="25" y="35" width="150" height="110" rx="6" fill="#1f6b3a" stroke="${G}" stroke-width="8"/><path d="M100,35 L100,145 M25,90 L175,90" stroke="#fff" stroke-width="2" opacity=".7"/><circle cx="100" cy="90" r="18" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>${[[55, 60], [60, 120], [130, 70], [140, 115]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff"/>`).join('')}<path d="M62,64 Q100,40 124,68" stroke="#e8c35a" stroke-width="3" fill="none" stroke-dasharray="6 4"/><path d="M124,68 l-10,-2 4,-8z" fill="#e8c35a"/><rect x="80" y="150" width="40" height="30" fill="${G}"/></svg>`,
      boot: `<svg viewBox="0 0 200 200">${g}<path d="M60,30 L110,30 L112,100 C140,105 175,115 180,140 C182,152 175,160 160,160 L40,160 C30,160 28,150 32,140 L50,100Z" fill="${G}"/>${[0, 1, 2, 3].map(i => `<path d="M${62 + i * 10},${60 + i * 10} l40,0" stroke="#7a5512" stroke-width="4"/>`).join('')}${[50, 80, 110, 140].map(x => `<rect x="${x}" y="160" width="10" height="14" fill="#7a5512"/>`).join('')}</svg>`,
      wallet: `<svg viewBox="0 0 200 200">${g}<rect x="30" y="55" width="140" height="100" rx="12" fill="#5a3015" stroke="${G}" stroke-width="5"/><rect x="120" y="85" width="55" height="40" rx="8" fill="#3a1d0b" stroke="${G}" stroke-width="4"/><circle cx="140" cy="105" r="7" fill="${G}"/><path d="M60,40 q20,-25 40,0 M85,30 q15,-20 30,0" stroke="#bbb" stroke-width="3" fill="none" stroke-dasharray="3 5"/><text x="70" y="120" font-size="44" fill="${G}" font-family="Georgia">0 €</text></svg>`,
      glove: `<svg viewBox="0 0 200 200">${g}<path d="M60,170 L60,110 L45,60 C42,48 58,44 62,56 L75,95 L72,35 C71,22 88,22 89,35 L93,90 L98,28 C99,15 116,16 115,30 L112,90 L122,40 C125,27 141,30 138,44 L128,100 L148,80 C157,70 170,82 162,92 L130,140 L130,170Z" fill="${G}" stroke="#7a5512" stroke-width="3"/><rect x="56" y="165" width="80" height="20" rx="4" fill="#1f3f7a"/></svg>`,
      redcard: `<svg viewBox="0 0 200 200"><g transform="rotate(12 100 100)"><rect x="60" y="25" width="90" height="135" rx="10" fill="#d0202a" stroke="#fff" stroke-width="4"/><rect x="70" y="35" width="70" height="115" rx="6" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="2"/></g><path d="M40,170 C40,140 75,135 80,150 L80,185 L40,185Z" fill="#f2c9a0"/></svg>`,
      ball: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="70" fill="#fff" stroke="#111" stroke-width="3"/><path d="M100,72 l26,19 -10,30 -32,0 -10,-30z" fill="#111"/>${[[100, 32, 0], [166, 82, 72], [140, 160, 144], [60, 160, 216], [34, 82, 288]].map(([x, y, r]) => `<path d="M${x},${y} l-10,12 l20,0z" fill="#111" transform="rotate(${r} ${x} ${y})"/>`).join('')}<path d="M100,72 L100,32 M126,91 L162,78 M116,121 L138,156 M84,121 L62,156 M74,91 L38,78" stroke="#111" stroke-width="3"/><path d="M150,40 l6,-14 4,14 14,2 -12,8 4,14 -10,-9 -12,7 4,-13 -10,-9z" fill="#e8c35a"/></svg>`
    };
    return `<div class="award-icon">${icons[type] || icons.cup}</div>`;
  }

  /* =================== Render dispatcher =================== */
  function render() {
    document.documentElement.lang = GAA.lang;
    document.title = GAA.B.name + ' – ' + t('eventTitle');
    const app = $('#app');
    const G = game.get();
    document.body.dataset.screen = UI.screen;
    switch (UI.screen) {
      case 'menu': app.innerHTML = menuHTML(); break;
      case 'setup': app.innerHTML = setupHTML(); break;
      case 'auction': app.innerHTML = G ? auctionHTML(G) : menuHTML(); break;
      case 'final': app.innerHTML = finalHTML(G); break;
      case 'awards': app.innerHTML = awardsHTML(G); break;
      case 'settings': app.innerHTML = settingsHTML(); break;
      case 'intro': app.innerHTML = GAA.Intro.render(); GAA.Intro.afterRender(); break;
      case 'film': app.innerHTML = GAA.Film.render(); GAA.Film.afterRender(); break;
    }
    if (UI.screen === 'auction' && G) { updateTimerDOM(); scheduleAuto(); }
    $('#lights').style.display = S().lights ? '' : 'none';
    if (GAA.Dual) GAA.Dual.afterRender();
  }
  UI.updateTimerDOM = () => updateTimerDOM();
  UI.render = render;
  UI.go = function (screen) {
    if (UI.screen === 'intro' && screen !== 'intro' && GAA.Intro) GAA.Intro.stop();
    if (UI.screen === 'film' && screen !== 'film' && GAA.Film) GAA.Film.stop();
    UI.screen = screen; clearAuto(); GAA.stopSpeech(); render(); window.scrollTo(0, 0);
  };

  /* =================== MENU =================== */
  function menuHTML() {
    const G = game.get();
    const saved = game.hasSaved();
    return `<div class="screen menu-screen club-menu">
      <div class="menu-bg" style="background-image:url('${GAA.clubImg('team')}')"></div><div class="menu-bg-shade"></div>
      ${sprig('tl')}${sprig('tr')}
      <div class="menu-inner">
        <div class="menu-crest" data-act="egg-logo" title="${GAA.B.nameFounded}">${clubLogo('menu-logo', false)}</div>
        <div class="eyebrow club-eyebrow">${GAA.B.UP}</div>
        <h1 class="title-xl club-title">${esc(t('eventTitle'))}</h1>
        <div class="ornament"><span></span>⚽<span></span></div>
        <p class="tagline">${esc(t('clubTag'))}</p>
        <p class="club-sub">${esc(t('appTitle'))} · ${esc(t('clubMadeFor'))}</p>
        <div class="lang-switch" role="group" aria-label="${t('language')}">
          <button class="${GAA.lang === 'de' ? 'active' : ''}" data-act="lang" data-lang="de">Deutsch</button>
          <button class="${GAA.lang === 'en' ? 'active' : ''}" data-act="lang" data-lang="en">English</button>
        </div>
        <div class="menu-buttons">
          ${saved ? `<button class="btn gold big" data-act="continue">▶ ${t('continueGame')}<small>${t('savedGameFrom', { n: G.current + 1, total: G.lots.length })}</small></button>` : ''}
          <button class="btn ${saved ? 'outline' : 'gold'} big ${saved ? '' : 'kickoff-btn'}" data-act="new-game" title="${esc(t('tipNewGame'))}">⚽ ${t('kickoffNewGame')}</button>
          <div class="menu-row">
            <button class="btn outline" data-act="howto">? ${t('howToPlay')}</button>
            <button class="btn outline" data-act="settings">⚙ ${t('settings')}</button>
          </div>
          <div class="menu-row small">
            <button class="chip-btn ${S().sfx ? 'on' : ''}" data-act="toggle-sfx">🔔 ${t('soundBtn')}</button>
            <button class="chip-btn ${S().music ? 'on' : ''}" data-act="toggle-music">🎵 ${t('musicBtn')}</button>
            <button class="chip-btn" data-act="fullscreen">⛶ ${t('fullscreen')}</button>
          </div>
        </div>
        <p class="fineprint">${esc(t('fictionNote'))}</p>
      </div></div>`;
  }
  function howtoModal() {
    modal(`<h3 class="modal-title">${t('howTitle')}</h3><ol class="howto">
      ${['how1', 'how2', 'how3', 'how4', 'how5', 'how6'].map(k => `<li>${esc(t(k, { budget: eur(S().budget) }))}</li>`).join('')}</ol>
      <p class="hint">${esc(t('howKeys'))}</p><p class="hint">${esc(t('fictionNote'))}</p>
      <div class="modal-actions"><button class="btn gold" data-act="modal-close" autofocus>${t('close')}</button></div>`);
  }

  /* =================== SETUP =================== */
  function setupHTML() {
    const teams = UI.setupTeams;
    const preview = game.buildLots();
    const lots = preview.length;
    const mys = preview.filter(l => l.mystery).length, fbn = preview.filter(l => GAA.isFootball(l.item)).length;
    const modes = [S().biddingStyle === 'hybrid' ? t('styleHybrid') : S().biddingStyle === 'live' ? t('styleLive') : t('styleSealed'), S().auctioneerMode ? t('auctioneerOn') : '', mys ? t('mysteryIncluded') : ''].filter(Boolean).join(' · ');
    return `<div class="screen setup-screen">${sprig('tl')}
      <div class="panel setup-panel">
        <div class="panel-head"><button class="btn ghost sm" data-act="to-menu">← ${t('back')}</button><h2><small class="kicker">${t('setupKicker')}</small>${t('teamsTitle')}</h2>${clubLogo('head-logo')}</div>
        <form class="team-add" data-form="add-team" onsubmit="return false">
          <input id="newTeam" maxlength="28" placeholder="${esc(t('teamNamePh'))}" autocomplete="off" autofocus>
          <button class="btn gold" data-act="add-team">+ ${t('addTeam')}</button>
        </form>
        <div class="team-list">
          ${teams.map((tm, i) => `<div class="team-row" style="--tc:${tm.color}">
            <button class="swatch" data-act="team-color" data-i="${i}" title="Farbe/Colour" style="background:${tm.color}"></button>
            <input class="team-name-input" data-team-name="${i}" value="${esc(tm.name)}" maxlength="28">
            <input class="team-captain-input" data-team-captain="${i}" value="${esc(tm.captain || '')}" maxlength="24" placeholder="${GAA.lang === 'en' ? 'Captain (optional)' : 'Kapitän (optional)'}" title="${GAA.lang === 'en' ? 'Team captain – shown in the intro (optional)' : 'Mannschaftskapitän – wird im Intro gezeigt (optional)'}">
            <span class="team-budget">${eur(S().budget)}</span>
            <button class="btn ghost sm danger" data-act="remove-team" data-i="${i}" title="${t('remove')}">✕</button></div>`).join('') || `<p class="empty">${t('minTeams')}</p>`}
        </div>
        <button class="btn ghost sm" data-act="suggest">✨ ${t('suggestNames')}</button>
        <div class="setup-info">
          <div>💶 ${t('budgetEach', { amount: eur(S().budget) })}</div>
          <div>🏺 ${t('lotsInfo', { n: preview.length })}${mys ? ' · ' + t('mysteryInfo', { n: mys }) : ''}${fbn ? ' · ⚽ ' + t('footballCountInfo', { n: fbn }) : ''}</div>
          <div>🎙 ${esc(t('modeLine', { mode: modes }))}</div>
          <button class="link" data-act="settings">⚙ ${t('settings')}</button>
          ${setupFormatHTML(lots)}
        </div>
        <p class="club-tip">💡 ${esc(GAA.banterPick(GAA.BANTER.tips, teams.length + lots))}</p>
        <button class="btn gold big wide kickoff-btn" data-act="start-game" ${teams.length < 2 || !lots ? 'disabled' : ''}>⚽ ${t('startAuction')}</button>
        ${!lots ? `<p class="err">${t('notEnoughItems')}</p>` : ''}
      </div></div>`;
  }

  function setupFormatHTML(lots) {
    const bs = S().biddingStyle, hy = bs === 'hybrid';
    const b = (v, label) => `<button class="seg-btn ${bs === v ? 'on' : ''}" data-act="set-style" data-style="${v}">${label}</button>`;
    const p = (on, act, label) => `<button class="chip-btn ${on ? 'on' : ''}" data-act="${act}">${label}</button>`;
    const auto = S().hybridPlan === 'auto', pct = Number(S().hybridLivePct);
    return `<div class="setup-format"><label class="sf-label">${t('setupFormat')}</label>
      <div class="seg">${b('live', '🔨 ' + esc(t('styleLiveLong')))}${b('sealed', '🔒 ' + esc(t('styleSealedLong')))}${b('hybrid', '🔀 ' + esc(t('styleHybridShort')))}</div>
      ${hy ? `<div class="sf-hybrid">
        <div class="sf-row">${p(!auto, 'hy-manual', '✋ ' + esc(t('hybridManual')))}</div>
        <div class="sf-row">${p(auto && pct === 50 && S().hybridSequence !== 'halves', 'hy-5050', '⚖ ' + esc(t('hybridPreset5050')) + ' · ' + esc(t('hybridBalanced').split(' (')[0]))}${p(auto && pct === 50 && S().hybridSequence === 'halves', 'hy-5050h', '◧ ' + esc(t('hybridPreset5050')) + ' · ' + esc(t('hybridHalves').split(' (')[0]))}</div>
        <div class="sf-row"><span class="sf-small">${t('hybridFirst')}:</span>${['live', 'sealed'].map(v => `<button class="chip-btn ${S().hybridFirst === v ? 'on' : ''}" data-act="hy-first" data-style="${v}">${styleIcon(v)} ${esc(styleName(v))}</button>`).join('')}<button class="link" data-act="settings">⚙ ${t('setupMore')}</button></div>
        ${lots ? hybridPlanPreview(lots) : ''}</div>` : ''}
    </div>`;
  }

  /* =================== AUCTION =================== */
  function auctionHTML(G) {
    const lot = game.lot();
    const stageMode = S().auctioneerMode && G.phase === 'intro';
    return `<div class="screen auction-screen ${UI.hideControls ? 'controls-hidden' : ''} ${stageMode ? 'stage-mode' : ''}">
      ${topbarHTML(G, lot)}
      <main class="auc-main">${stageMode ? stageHTML(G, lot) : lotCardHTML(G, lot) + sidePanelHTML(G, lot)}</main>
      ${teamStripHTML(G)}
      ${hostbarHTML(G, lot)}
      ${G.paused ? `<div class="pause-ov"><div><div class="pause-title">❄ ${t('paused')} ❄</div><p>${t('pausedHint')}</p><button class="btn gold big" data-act="pause">▶ ${t('resume')}</button><button class="btn outline" data-act="edit-lots">🔢 ${t('editLots')} (${G.lots.length})</button></div></div>` : ''}
    </div>`;
  }
  function topbarHTML(G, lot) {
    const ph = G.phase === 'tiebreakClosed' ? 'closed' : G.phase;
    return `<header class="topbar">
      <div class="brand club-brand" data-act="egg-logo">${clubLogo('brand-logo')}<span class="brand-text"><b>${GAA.B.UP}</b><small>${esc(t('eventTitle'))}</small></span></div>
      <div class="lot-counter">${lot && lot.mystery ? `<span class="badge mystery">✦ ${t('mysteryBadge')}</span>` : ''}<span>${t('lotOf', { n: G.current + 1, total: G.lots.length })}</span>${game.isHybrid() ? `<div class="lot-fmt">${styleTag(game.styleOf(), 'top')}</div>` : ''}
        <div class="lot-progress"><i style="width:${((G.current + (['revealed', 'unsold'].includes(G.phase) ? 1 : 0)) / G.lots.length) * 100}%"></i></div></div>
      <div class="top-actions">
        <span class="phase-badge ph-${ph}">${esc(t('phase_' + ph))}</span>
        <button class="icon-btn ${S().sfx ? 'on' : ''}" data-act="toggle-sfx" title="${t('soundBtn')}">🔔</button>
        <button class="icon-btn ${S().music ? 'on' : ''}" data-act="toggle-music" title="${t('musicBtn')} (M)">🎵</button>
        <button class="icon-btn" data-act="lang-toggle" title="${t('language')}">${GAA.lang === 'de' ? 'EN' : 'DE'}</button>
        <button class="icon-btn" data-act="fullscreen" title="${t('fullscreen')} (F)">⛶</button>
      </div></header>`;
  }

  function lotCardHTML(G, lot) {
    const item = lot.item, idx = G.current;
    const hidden = lot.mystery && !phaseIdentityRevealed(G, idx);
    const unveiling = lot.mystery && !hidden && !UI.unveiled[idx];
    if (unveiling) {
      UI.unveiled[idx] = true;
      if (lot.finale) { clearTimeout(UI.legendTimer); UI.legendTimer = setTimeout(() => { if (!UI.legendOn && !(UI.legendDone || {})[idx]) legendSequence(idx); }, 2700); }
      else setTimeout(() => { GAA.sfx('ooh'); say(GAA.sp('spMystery'), 3, 'mystery'); announce(`<div class="ann-text">✦ ${esc(t('mysteryReveal'))}</div>`, 'mystery-ann', 2600); }, 50);
    }
    if (hidden) {
      setTimeout(() => { UI.cluesShown = idx; }, 0);
      if (lot.finale && UI.finaleIntro !== G.id + ':' + idx && G.phase === 'intro') { UI.finaleIntro = G.id + ':' + idx; setTimeout(() => say(GAA.sp('spFinaleIntro'), 3, 'finale'), 600); }
      return `<section class="lot-card mystery-card ${lot.finale ? 'finale-card' : ''}">
        <div class="lot-visual ${item.mysteryImg && S().imageQuality !== 'vector' && !item.image ? 'has-photo' : ''}"><div class="spotlight"></div>${artHTML(item, true)}${lot.finale ? '' : '<div class="mystery-q">?</div>'}<div class="velvet"></div>
          ${lot.finale ? `<span class="badge finale corner">🏆 ${t('finaleBadge')}</span>` : ''}</div>
        <div class="lot-info">
          <div class="lot-kicker">${t('lotOf', { n: idx + 1, total: G.lots.length })}</div>
          ${lot.finale ? `<h2 class="lot-name finale-name">${t('finaleTitle')}<small>${t('finaleTitleAlt')}</small></h2><p class="finale-hint">${t('finaleHint')}</p>` : `<h2 class="lot-name">✦ ${t('mysteryLot')} ✦</h2>`}
          <div class="mystery-hidden">🔒 ${t('mysteryHidden')}</div>
          <h4 class="sec-title">${t('clues')}</h4>
          <ul class="clues ${UI.cluesShown === idx ? 'no-anim' : ''}">${game.clues(item).map((c, i) => `<li style="animation-delay:${0.3 + i * 0.35}s">🔎 ${esc(c)}</li>`).join('')}</ul>
          <p class="hint">${t('mysteryRule')}</p>
        </div></section>`;
    }
    const showEst = S().showEstimates || ['revealed', 'unsold'].includes(G.phase);
    const fb = GAA.isFootball(item);
    return `<section class="lot-card ${unveiling ? 'unveil' : ''} ${fb ? 'football-card' : ''}">
      <div class="lot-visual ${usePhoto(item) || item.image ? 'has-photo' : ''}"><div class="spotlight"></div>${artHTML(item, false, unveiling ? 'unveiling' : '')}<div class="velvet"></div>
        ${lot.mystery ? `<span class="badge mystery corner">✦ ${t('mysteryBadge')}</span>` : fb ? `<span class="badge football corner">⚽ ${t('footballBadge')}</span>` : ''}</div>
      <div class="lot-info">
        <div class="lot-kicker">${t('lotOf', { n: idx + 1, total: G.lots.length })}${lot.finale ? ` · <span class="fb-kick">🏆 ${esc(tr(item.categoryLabel) || t('finaleBadge'))}</span>` : fb ? ` · <span class="fb-kick">⚽ ${t('footballBadge')}</span>` : ''}</div>
        ${finaleSoonHTML(G)}
        <h2 class="lot-name">${esc(tr(item.name))}</h2>
        ${provLine(item)}
        <div class="facts-grid">
          <div><label>${t('origin')}</label><span>${esc(tr(item.origin))}</span></div>
          <div><label>${t('age')}</label><span>${esc(tr(item.age))}</span></div>
          <div><label>${t('rarity')}</label><span>${rarityText(item)}</span></div>
          <div><label>${t('condition')}</label><span>${condText(item)}</span></div>
        </div>
        <div class="estimate ${showEst ? '' : 'hidden-est'}"><label>${t('estimate')}</label><b>${showEst ? eur(item.estimate) : '🔒 ' + t('estimateHidden')}</b></div>
        <p class="lot-desc"><b>${t('whyValuable')}:</b> ${esc(tr(item.desc))}</p>
        <div class="lot-text"><h4 class="sec-title">${t('history')}</h4><p>${esc(tr(item.history))}</p>
        <h4 class="sec-title">${t('fact')}</h4><p class="fact">💡 ${esc(tr(item.fact))}</p></div>
        ${attrsHTML(item)}
      </div></section>`;
  }

  function stageHTML(G, lot) {
    const idx = G.current, item = lot.item, hidden = lot.mystery;
    const first = !UI.curtain[idx]; UI.curtain[idx] = true;
    if (first) setTimeout(() => GAA.sfx(hidden ? 'mysteryIntro' : 'whoosh'), 100);
    const script = scriptText(G, lot);
    return `<section class="stage ${first ? 'curtain-open' : 'curtain-done'}">
        <div class="stage-inner">
          <div class="spotlight big"></div>
          ${artHTML(item, hidden, hidden ? '' : 'stage-art')}
          ${hidden ? '<div class="mystery-q">?</div>' : ''}
          <div class="plinth"></div>
          <div class="nameplate"><small>${t('lotOf', { n: idx + 1, total: G.lots.length })}</small><b>${hidden ? (lot.finale ? '🏆 ' + t('finaleTitle') : '✦ ' + t('mysteryLot') + ' ✦') : esc(tr(item.name))}</b>
            ${hidden ? '' : `<span>${GAA.isFootball(item) ? '⚽ ' : ''}${esc(tr(item.origin))} · ${esc(tr(item.age))}${S().showEstimates ? ' · ' + t('estimate') + ' ' + eur(item.estimate) : ''}</span>`}</div>
        </div>
        <div class="curtain left"></div><div class="curtain right"></div>
      </section>
      <aside class="script-panel">
        <div class="script-head"><span>🎙 ${t('script')}</span>
          <span><button class="btn ghost sm" data-act="read-aloud">🔊 ${t('readAloud')}</button><button class="btn ghost sm" data-act="stop-read">■</button></span></div>
        <div class="script-text">${script.map(p => `<p>${esc(p)}</p>`).join('')}</div>
        ${hidden ? '' : provLine(item)}
        ${finaleSoonHTML(G)}
        ${hidden ? `<ul class="clues">${game.clues(item).map(c => `<li>🔎 ${esc(c)}</li>`).join('')}</ul>` : `<div class="facts-mini"><span>${rarityText(item)}</span><span>${t('condition')}: ${condText(item)}</span></div>`}
        ${game.isHybrid() ? `<div class="stage-fmt">${styleTag(game.styleOf(), 'lg')}</div>` : ''}
        <button class="btn gold big wide" data-act="open">🔨 ${t('openBidding')}</button>
      </aside>`;
  }
  function scriptText(G, lot) {
    const item = lot.item, n = G.current + 1;
    if (lot.finale) return [GAA.sp('spFinaleIntro'), ...game.clues(item), t('scriptOutro')];
    if (lot.mystery) return [t('scriptMystery', { n }), ...game.clues(item), t('scriptOutro')];
    return [t('scriptIntro', { n, name: tr(item.name), origin: tr(item.origin), age: tr(item.age) }), tr(item.desc), tr(item.history), tr(item.fact),
      (S().showEstimates ? t('estimate') + ': ' + eur(item.estimate) + '. ' : '') + t('scriptOutro')];
  }

  function ringHTML(total) {
    return `<div class="ring-wrap"><svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="ring-bg"/><circle cx="60" cy="60" r="52" class="ring-fg" id="ringFg" stroke-dasharray="326.7" stroke-dashoffset="0"/></svg>
      <div class="ring-label"><b id="timerNum">${total}</b><small>${t('seconds')}</small></div></div>`;
  }

  function sidePanelHTML(G, lot) {
    const live = game.styleOf() === 'live';
    const res = game.resultFor(G.current);
    let body = '';
    switch (G.phase) {
      case 'intro':
        body = `<div class="side-title">${t('phase_intro')}</div>${ringHTML(S().timer)}
          <p class="side-hint">${game.isHybrid() ? styleTag(live ? 'live' : 'sealed', 'lg') : live ? t('styleLive') : t('styleSealed')}</p>
          <button class="btn gold big wide" data-act="open">🔨 ${t('openBidding')}</button>`;
        break;
      case 'bidding':
        body = live ? liveSideHTML(G) : sealedSideHTML(G);
        break;
      case 'closed': case 'tiebreakClosed': {
        const n = live ? G.liveBids.length : Object.values(G.bids).filter(a => a > 0).length;
        body = `<div class="side-title">${t('phase_closed')}</div><div class="seal">🔒</div>
          <p class="big-note">${live ? (n ? t('leading', { team: teamName(game.currentLive().teamId) }) : t('noBidsYet')) : t('callClosed')}</p>
          ${live ? '' : `<p class="side-hint">${t('bidsCount', { n, total: G.phase === 'tiebreakClosed' ? G.tie.teams.length : G.teams.length })}</p><p class="var-line">📺 ${esc(GAA.lang === 'de' ? GAA.BANTER.closed.de : GAA.BANTER.closed.en)}</p>`}
          <button class="btn gold big wide" data-act="resolve">🥁 ${t('revealWinner')}</button>`;
        break;
      }
      case 'tiebreak':
        body = tieSideHTML(G);
        break;
      case 'sold': {
        const tm = game.team(res.winnerId);
        body = `<div class="side-title">${t('phase_sold')}</div>
          <div class="sold-stamp">${t('sold')}</div>
          <div class="sold-team" style="--tc:${tm.color}">${esc(tm.name)}</div>
          <div class="sold-price"><label>${t('winningBid')}</label><b>${eur(res.price)}</b></div>
          ${res.coin ? `<p class="side-hint">🪙 ${t('coinToss')}</p>` : ''}
          ${bidsOverviewHTML(res)}
          <button class="btn gold big wide pulse" data-act="reveal">✨ ${t('revealValue')}</button>`;
        break;
      }
      case 'revealed': case 'unsold':
        body = resultSummaryHTML(G, res);
        break;
    }
    return `<aside class="side-panel">${body}</aside>`;
  }
  /* ---------- dual-screen: private host dashboard + public readiness ---------- */
  UI.drafts = {};
  const dualOn = () => DH() || AUD();
  function readyInfo(G, ids) {
    const elig = ids.filter(id => AUD() || game.cash(id) > 0);
    const ready = elig.filter(id => G.bids[id] !== undefined).length;
    return { ready, total: elig.length, all: elig.length > 0 && ready === elig.length };
  }
  UI.readyInfo = () => { const G = game.get(); if (!G) return null; return readyInfo(G, G.phase === 'tiebreak' && G.tie ? G.tie.teams : G.teams.map(x => x.id)); };
  function readyLine(G, ids) {
    const r = readyInfo(G, ids);
    return `<div class="ready-line ${r.all ? 'all' : ''}">🔒 <b>${r.ready}</b> ${LL('VON', 'OF')} <b>${r.total}</b> ${LL('TEAMS BEREIT', 'TEAMS READY')}</div>`;
  }
  function bidLi(G, tm) {
    const b = G.bids[tm.id], draft = UI.drafts[tm.id];
    if (DH()) {   // private laptop view: amounts in clear text
      const st = b === undefined ? (draft != null ? 'draft' : 'wait') : b > 0 ? 'in' : 'pass';
      const lbl = { wait: LL('wartet', 'waiting'), draft: LL('Entwurf', 'draft'), in: LL('bestätigt', 'confirmed'), pass: LL('passt', 'passed') }[st];
      const amt = st === 'in' ? eur(b) : st === 'draft' ? eur(draft) : st === 'pass' ? '—' : '';
      return `<li class="st-${st} host-li" data-act="team-bid" data-id="${tm.id}">${teamColorDot(tm)}<span class="bs-name">${esc(tm.name)}</span><span class="bs-amt">${amt}</span><em>${st === 'in' ? '🔒 ' : ''}${lbl} ✎</em></li>`;
    }
    const st = b === undefined ? 'wait' : b > 0 ? 'in' : 'pass';
    return `<li class="st-${st}" data-act="team-bid" data-id="${tm.id}">${teamColorDot(tm)}<span class="bs-name">${esc(tm.name)}</span><em>${st === 'in' ? (dualOn() ? '🔒 ' : '✓ ') + t('bidIn') : st === 'pass' ? t('passed') : t('bidWaiting')}</em></li>`;
  }
  function sealedSideHTML(G) {
    const n = Object.keys(G.bids).length;
    return `<div class="side-title">${t('phase_bidding')}</div>${ringHTML(Math.ceil(G.timer.remaining))}
      <div class="bid-progress"><div class="bp-bar"><i style="width:${(n / G.teams.length) * 100}%"></i></div><span>${t('bidsCount', { n, total: G.teams.length })}</span></div>
      ${dualOn() ? readyLine(G, G.teams.map(x => x.id)) : ''}
      <ul class="bid-status">${G.teams.map(tm => bidLi(G, tm)).join('')}</ul>
      ${AUD() ? '' : `<p class="side-hint">👆 ${t('clickTeamToBid')}</p>`}
      ${DH() ? revealAllBtn(G) : ''}`;
  }
  function liveSideHTML(G) {
    const cur = game.currentLive(); const inc = UI.liveInc || S().increment;
    const incs = [1000, 5000, 10000, 25000, 50000, 100000];
    return `<div class="side-title">${t('phase_bidding')}</div>
      <div class="live-top">${ringHTML(Math.ceil(G.timer.remaining))}
        <div class="live-current"><label>${cur ? t('currentBid') : t('startingBid')}</label><b class="live-amount">${eur(cur ? cur.amount : game.startingBid())}</b>
        ${cur ? `<div class="live-leader" style="--tc:${game.team(cur.teamId).color}">${esc(game.team(cur.teamId).name)}</div>` : `<div class="live-leader muted">${t('noBidsYet')}</div>`}</div></div>
      <div class="inc-row"><label>${t('increment')}</label>${incs.map(v => `<button class="chip-btn ${v === inc ? 'on' : ''}" data-act="live-inc" data-inc="${v}">+${v >= 1000 ? v / 1000 + 'k' : v}</button>`).join('')}</div>
      <p class="side-hint">👆 ${t('liveHint')}</p>
      <div class="live-log"><label>${t('bidLog')}</label>${G.liveBids.slice().reverse().slice(0, 6).map(b => `<div>${teamColorDot(game.team(b.teamId))}${esc(game.team(b.teamId).name)} <b>${eur(b.amount)}</b></div>`).join('') || `<div class="muted">—</div>`}</div>
      <div class="row-btns"><button class="btn ghost sm" data-act="live-custom">✎ ${t('customBid')}</button><button class="btn ghost sm" data-act="live-undo" ${G.liveBids.length ? '' : 'disabled'}>↶ ${t('undoBid')}</button></div>`;
  }
  function tieSideHTML(G) {
    const names = G.tie.teams.map(id => teamName(id)).join(' · ');
    const open = G.biddingOpen;
    return `<div class="side-title">⚖ ${t('tieTitle')}</div>
      <p class="big-note">${esc(t('tieText', { teams: G.tie.teams.map(id => game.team(id).name).join(' & '), amount: eur(G.tie.amount) }))}</p>
      <p class="side-hint">${esc(t('tieHint', { amount: eur(G.tie.amount) }))}</p>
      ${open ? ringHTML(Math.ceil(G.timer.remaining)) + (dualOn() ? readyLine(G, G.tie.teams) : '') + `<ul class="bid-status">${G.tie.teams.map(id => bidLi(G, game.team(id))).join('')}</ul>` + (DH() ? revealAllBtn(G) : '')
        : `<div class="tie-teams">${names}</div><button class="btn gold big wide" data-act="start-tie">⚔ ${t('startTiebreak')}</button>`}
      <button class="btn outline wide" data-act="coin">🪙 ${t('coinToss')}</button>`;
  }
  function bidsOverviewHTML(res) {
    const entries = Object.entries(res.allBids || {}).filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return '';
    return `<div class="bids-overview"><label>${t('bidsOverview')}</label>${entries.map(([id, a]) => `<div class="${id === res.winnerId ? 'win' : ''}">${teamColorDot(game.team(id))}${teamName(id)}<b>${eur(a)}</b></div>`).join('')}</div>`;
  }
  function resultSummaryHTML(G, res) {
    const last = G.current >= G.lots.length - 1;
    const nextBtn = `<button class="btn gold big wide" data-act="next">${last ? '🏆 ' + t('toFinale') : '➜ ' + t('nextLot')}</button>`;
    if (res.unsold) return `<div class="side-title">${t('unsoldTitle')}</div><p class="big-note">${t('unsoldText')}</p><div class="sum-value">${eur(res.actual)}</div>
      <button class="btn ghost sm" data-act="show-reveal">↺ ${t('revealValue')}</button>${nextBtn}`;
    const tm = game.team(res.winnerId), pl = res.actual - res.price;
    return `<div class="side-title">${t('phase_revealed')}</div>
      <div class="sum-team" style="--tc:${tm.color}">${esc(tm.name)}</div>
      <div class="sum-row"><span>${t('purchasePrice')}</span><b>${eur(res.price)}</b></div>
      <div class="sum-row"><span>${t('actualValue')}</span><b>${eur(res.actual)}</b></div>
      <div class="sum-pl ${pl >= 0 ? 'pos' : 'neg'}">${pl >= 0 ? t('profit') : t('loss')} <b>${eur(pl, true)}</b></div>
      <div class="sum-row"><span>${t('newBalance')}</span><b>${eur(game.cash(tm.id))}</b></div>
      <button class="btn ghost sm" data-act="show-reveal">↺ ${t('revealValue')}</button>${nextBtn}`;
  }

  function teamStripHTML(G) {
    const st = game.standings(true); const mv = game.rankMoves(true);
    const live = game.styleOf() === 'live';
    const canBid = G.biddingOpen && (G.phase === 'bidding' || G.phase === 'tiebreak');
    const leader = live && G.phase === 'bidding' ? game.currentLive() : null;
    return `<footer class="team-strip">${G.teams.map(tm => {
      const row = st.find(r => r.team.id === tm.id); const cash = game.cash(tm.id);
      const eligible = canBid && (G.phase !== 'tiebreak' || G.tie.teams.includes(tm.id)) && cash > 0;
      const b = G.bids[tm.id];
      const status = !canBid || live ? '' : b === undefined ? `<em class="ts-wait">${t('bidWaiting')}</em>` : b > 0 ? `<em class="ts-in">✓ ${t('bidIn')}</em>` : `<em class="ts-pass">${t('passed')}</em>`;
      return `<div class="team-card ${eligible ? 'clickable' : ''} ${leader && leader.teamId === tm.id ? 'leading' : ''} ${canBid && !eligible ? 'dim' : ''}" style="--tc:${tm.color}" ${eligible ? `data-act="team-bid" data-id="${tm.id}"` : ''}>
        <div class="tc-name"><span class="tc-pos">${row.rank}.</span>${esc(tm.name)}${G.results.length ? moveHTML(mv[tm.id] || 0) : ''}</div>
        <div class="tc-cash">${eur(cash)}</div>
        <div class="tc-meta"><span>🏺 ${row.won.length}</span><span title="${t('portfolio')}">${t('portfolio')}: ${eur(row.portfolio)}</span></div>
        ${status}${eligible && live ? `<div class="tc-raise">+ ${eur(nextLiveAmount())}</div>` : ''}${cash <= 0 && canBid ? `<em class="ts-pass">${t('noBudget')}</em>` : ''}
      </div>`; }).join('')}</footer>`;
  }
  function nextLiveAmount() {
    const cur = game.currentLive(); const inc = UI.liveInc || S().increment;
    return cur ? cur.amount + inc : game.startingBid();
  }

  function revealAllBtn(G) {
    const r = UI.readyInfo();
    return `<button class="btn gold big wide reveal-all" data-act="reveal-all" ${r && r.all && !UI.revealLock ? '' : 'disabled'}>🔓 ${LL('Alle Gebote aufdecken', 'Reveal All Bids')}</button>
      <p class="side-hint">${r && r.all ? LL('Alle Teams sind bereit.', 'All teams are ready.') : LL('Aktiv, sobald alle Teams bestätigt oder gepasst haben.', 'Enabled once every team has confirmed or passed.')}</p>`;
  }
  function primaryFor(G) {
    const last = G.current >= G.lots.length - 1;
    const sealedOpen = G.biddingOpen && ((G.phase === 'bidding' && G.lotStyle !== 'live') || G.phase === 'tiebreak');
    if (DH() && sealedOpen) { const r = UI.readyInfo(); return ['reveal-all', '🔓 ' + LL('Alle Gebote aufdecken', 'Reveal All Bids'), !(r && r.all) || UI.revealLock]; }
    switch (G.phase) {
      case 'intro': return ['open', '🔨 ' + t('openBidding')];
      case 'bidding': return ['close', '⏹ ' + t('closeBidding')];
      case 'closed': case 'tiebreakClosed': return ['resolve', '🥁 ' + t('revealWinner')];
      case 'tiebreak': return G.biddingOpen ? ['close', '⏹ ' + t('closeBidding')] : ['start-tie', '⚔ ' + t('startTiebreak')];
      case 'sold': return ['reveal', '✨ ' + t('revealValue')];
      case 'revealed': case 'unsold': return ['next', last ? '🏆 ' + t('toFinale') : '➜ ' + t('nextLot')];
    }
    return null;
  }
  function hostbarHTML(G, lot) {
    const p = primaryFor(G);
    const bidding = G.biddingOpen;
    const auct = S().auctioneerMode;
    return `<div class="hostbar">
      <div class="hb-group">
        ${p ? `<button class="btn gold" data-act="${p[0]}" id="primaryBtn" title="${esc(t('tip_' + p[0]) || '')}" ${p[2] ? 'disabled' : ''}>${p[1]}</button>` : ''}
        ${DH() && G.biddingOpen && p && p[0] === 'reveal-all' ? `<button class="btn outline sm" data-act="close" title="${esc(LL('Bieten sofort schließen (auch wenn nicht alle bereit sind)', 'Close bidding now (even if not everyone is ready)'))}">⏹ ${t('closeBidding')}</button>` : ''}
        ${bidding ? `<button class="btn outline sm" data-act="timer-toggle">${G.timer.running ? '⏸ ' + t('timerStop') : '▶ ' + t('timerStart')}</button>
          <button class="btn outline sm" data-act="timer-add" data-sec="-15">−15</button><button class="btn outline sm" data-act="timer-add" data-sec="15">+15</button>
          <button class="btn outline sm" data-act="timer-reset">↺</button>` : ''}
        ${G.phase === 'tiebreak' ? `<button class="btn outline sm" data-act="coin">🪙 ${t('coinToss')}</button>` : ''}
      </div>
      ${auct && (bidding || G.phase === 'intro') ? `<div class="hb-group calls"><span class="hb-label">🎙</span>
        ${['callStart', 'callHigher', 'callOnce', 'callTwice'].map(c => `<button class="btn call-btn sm" data-act="call" data-call="${c}" ${bidding ? '' : 'disabled'}>${t(c)}</button>`).join('')}
        <button class="btn call-btn sold sm" data-act="call-sold" ${bidding ? '' : 'disabled'}>🔨 ${t('callSold')}</button></div>` : ''}
      ${hybridBarHTML(G)}
      <div class="hb-group right">
        ${S().progression === 'auto' ? `<span class="auto-pill">⟳ ${t('autoOn')}</span>` : ''}
        ${DH() ? `<button class="btn ${GAA.Dual.connected ? 'outline' : 'gold'} sm dual-btn" data-act="dual-open" title="${esc(LL('Publikumsanzeige öffnen / auf den Beamer ziehen', 'Open the audience display / drag it to the projector'))}">📽<span class="lbl"> ${GAA.Dual.connected ? LL('Publikum ✓', 'Audience ✓') : LL('Publikumsanzeige öffnen', 'Open Audience Display')}</span></button>` : ''}
        <button class="btn ghost sm" data-act="intro-open" title="${t('introReplay')}">🎬<span class="lbl"> ${t('introReplay')}</span></button>
        <button class="btn ghost sm lots-btn" data-act="edit-lots" title="${t('editLots')}">🔢 <b>${G.lots.length}</b><span class="lbl"> ${t('editLotsShort')}</span></button>
        <button class="btn ghost sm" data-act="standings" title="${t('standings')} (L)">📊<span class="lbl"> ${t('standings')}</span></button>
        <button class="btn ghost sm" data-act="undo" title="${t('undo')}" ${game.canUndo() ? '' : 'disabled'}>↶<span class="lbl"> ${t('undo')}</span></button>
        <button class="btn ghost sm" data-act="pause" title="${t('pause')} (P)">⏸<span class="lbl"> ${t('pause')}</span></button>
        <button class="btn ghost sm" data-act="exit" title="${t('menuSave')}">☰<span class="lbl"> ${t('menuSave')}</span></button>
        <button class="btn ghost sm" data-act="hide-controls" title="${t('hideControls')} (H)">▾</button>
      </div></div>
      <button class="show-controls" data-act="hide-controls">▴ ${t('showControls')}</button>`;
  }

  function hybridBarHTML(G) {
    if (!game.isHybrid()) return '';
    const up = game.upcomingIndex(), started = G.phase !== 'intro';
    const cur = game.styleOf(G.current);
    const cell = (k1, k2, inner) => `<div class="hm-cell"><span class="hm-label"><b>${k1}</b><em>${k2}</em></span>${inner}</div>`;
    const curCell = cell(t('curAuction'), '🔒 ' + t('nextModeLot', { n: G.current + 1 }), `<span class="hm-cur fmt-${cur}" title="${esc(t('modeLocked'))}">${styleIcon(cur)} <span class="full">${esc(styleName(cur))}</span><span class="mini">${esc(t(cur === 'live' ? 'styleLiveMini' : 'styleSealedMini'))}</span></span>`);
    if (up < 0) return `<div class="hb-group hybrid-mode last">${curCell}</div>`;
    const nx = game.styleOf(up);
    const sw = v => `<button class="btn sm hm-btn hm-${v} ${nx === v ? 'on' : ''}" data-act="next-style" data-style="${v}" aria-pressed="${nx === v}" title="${esc(styleName(v, true))}">${styleIcon(v)} <span class="full">${esc(styleName(v))}</span><span class="mini">${esc(t(v === 'live' ? 'styleLiveMini' : 'styleSealedMini'))}</span></button>`;
    return `<div class="hb-group hybrid-mode">${started ? curCell : ''}
      ${cell(up === G.current ? t('curAuction') : t('nextMode'), t('nextModeLot', { n: up + 1 }) + (up === G.current ? ' · ' + t('notOpenedShort') : ''), `<div class="hm-seg">${sw('live')}${sw('sealed')}</div>`)}
    </div>`;
  }

  /* ---------- Timer ---------- */
  function updateTimerDOM() {
    const G = game.get(); if (!G) return;
    const num = $('#timerNum'), fg = $('#ringFg');
    const total = Number(S().timer) || 60;
    const rem = G.biddingOpen ? G.timer.remaining : total;
    if (num) num.textContent = Math.max(0, Math.ceil(rem));
    if (fg) fg.setAttribute('stroke-dashoffset', String(326.7 * (1 - Math.max(0, Math.min(1, rem / total)))));
    const wrap = $('.ring-wrap'); if (wrap) { wrap.classList.toggle('urgent', G.biddingOpen && rem <= 10); wrap.classList.toggle('stopped', G.biddingOpen && !G.timer.running); }
  }
  let lastTs = performance.now();
  function timerLoop() {
    const now = performance.now(), dt = (now - lastTs) / 1000; lastTs = now;
    if (AUD()) return;                       // the audience only displays the host's clock
    const G = game.get();
    if (UI.screen === 'auction' && G && G.biddingOpen && G.timer.running && !G.paused) {
      const before = G.timer.remaining;
      G.timer.remaining = Math.max(0, before - dt);
      const sec = Math.ceil(G.timer.remaining);
      if (sec !== Math.ceil(before)) {
        if (DH()) GAA.Dual.timer();
        if (sec <= 10 && sec > 0) GAA.sfx(sec <= 3 ? 'clockUrgent' : 'clock');
        autoCalls(G, sec);
        if (sec % 5 === 0) game.save();
      }
      if (G.timer.remaining <= 0) onTimeUp(G);
      updateTimerDOM();
    }
  }
  function autoCalls(G, sec) {
    if (!S().auctioneerMode || !S().autoCalls) return;
    const total = Number(S().timer) || 60;
    G.calls = G.calls || {};
    void total;
    // "Any higher offer?" – only in the final 10 s of an OPEN LIVE auction, at most once per uninterrupted window
    // (a new bid resets G.calls), never right after a bid and never over a more important announcement.
    const live = G.lotStyle === 'live' && G.phase === 'bidding';
    const last = live ? game.currentLive() : null, sinceBid = last ? (Date.now() - last.t) / 1000 : 99;
    const announcing = GAA.speech && GAA.speech.busy();
    if (live && !G.calls.higher && sec <= 10 && sec > 6 && sinceBid > 3 && !announcing) { G.calls.higher = 1; call('callHigher'); }
    else if (!G.calls.once && sec <= 6 && sec > 3) { G.calls.once = 1; call('callOnce'); }
    else if (!G.calls.twice && sec <= 3 && sec > 0) { G.calls.twice = 1; call('callTwice'); }
  }
  function onTimeUp(G) {
    G.timer.running = false; game.save();
    const live = G.lotStyle === 'live' && G.phase === 'bidding';
    if (S().progression === 'auto' || (live && S().auctioneerMode && S().autoCalls)) { act.close(); }
    else { GAA.sfx('gavel'); announce(`<div class="ann-text">⏰ ${esc(t('timeUp'))}</div>`, 'timeup', 1600); render(); }
  }

  /* ---------- Automatic progression ---------- */
  function clearAuto() { clearTimeout(UI.autoTimer); UI.autoTimer = null; UI.autoKey = null; }
  function scheduleAuto() {
    const G = game.get();
    if (!G || AUD() || S().progression !== 'auto' || G.paused || UI.screen !== 'auction') { clearAuto(); return; }
    const key = G.current + ':' + G.phase + ':' + (G.biddingOpen ? 1 : 0) + ':' + (G.tie ? G.tie.round : 0);
    if (UI.autoKey === key) return;
    clearTimeout(UI.autoTimer); UI.autoKey = key;
    const d = Math.max(2, Number(S().autoDelay) || 5) * 1000;
    let fn = null, wait = d;
    if (G.phase === 'intro') { fn = act.open; wait = Math.max(12000, d * 3); }
    else if (G.phase === 'closed' || G.phase === 'tiebreakClosed') fn = act.resolve;
    else if (G.phase === 'tiebreak' && !G.biddingOpen) fn = act['start-tie'];
    else if (G.phase === 'sold') { fn = act.reveal; wait = d + (G.lots[G.current].mystery ? 3000 : 0); }
    else if (G.phase === 'revealed' || G.phase === 'unsold') { fn = act.next; wait = Math.max(10000, d * 2); }
    if (fn) UI.autoTimer = setTimeout(() => { UI.autoKey = null; if (!$('#modal').classList.contains('open')) fn(); else scheduleAuto(); }, wait);
  }

  /* ---------- Bid modal (sealed) ---------- */
  function openBidModal(teamId) {
    const G = game.get(); const tm = game.team(teamId); const cash = game.cash(teamId);
    UI.bidTeam = teamId;
    const existing = G.bids[teamId];
    const host = DH(), dbl = !host && S().bidDoubleEntry;
    const pre = existing > 0 ? existing : UI.drafts[teamId] != null ? UI.drafts[teamId] : '';
    modal(`<div class="bid-modal ${host ? 'host-entry' : ''}" style="--tc:${tm.color}">
      <h3 class="modal-title">${esc(t('enterBid', { team: tm.name }))}</h3>
      <div class="bid-avail">${t('available', { amount: eur(cash) })}</div>
      <label class="bid-label">${t('bidAmount')}${G.phase === 'tiebreak' ? ' · ' + t('errMin', { amount: eur(G.tie.amount) }) : ''}</label>
      <div class="bid-input-row"><span>€</span><input id="bidInput" class="${host ? '' : 'masked'}" inputmode="numeric" autocomplete="off" spellcheck="false" autofocus placeholder="0" value="${pre}">
        ${host ? '' : `<button class="btn ghost sm" data-act="bid-toggle-mask" id="maskBtn">👁 ${t('showInput')}</button>`}</div>
      ${host ? `<div class="bid-fmt" id="bidFmt"></div><p class="hint">🖥 ${LL('Privater Spielleiter-Bildschirm – die Leinwand zeigt nur „bereit“, nie den Betrag.', 'Private host screen – the projector only shows “ready”, never the amount.')}</p>` : ''}
      ${dbl ? `<label class="bid-label">${LL('Betrag zur Kontrolle wiederholen', 'Repeat the amount to confirm')}</label><div class="bid-input-row"><span>€</span><input id="bidInput2" class="masked" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="0"></div>` : ''}
      <div class="quick">${[10000, 50000, 100000, 250000].map(v => `<button class="chip-btn" data-act="bid-quick" data-add="${v}">+${eur(v)}</button>`).join('')}<button class="chip-btn" data-act="bid-allin">${t('allIn')}</button></div>
      <p class="hint">🔒 ${t('privacyHint')}<br>${t('bidTip')}</p>
      <div class="bid-err" id="bidErr"></div>
      <div class="modal-actions">
        ${existing !== undefined ? `<button class="btn ghost danger" data-act="bid-clear">${t('clearBid')}</button>` : ''}
        <button class="btn ghost" data-act="bid-pass">${t('pass')}</button>
        ${host ? `<button class="btn outline" data-act="bid-draft">✎ ${LL('Als Entwurf merken', 'Save as draft')}</button>` : ''}
        <button class="btn gold" data-act="bid-submit">✓ ${host ? LL('Gebot bestätigen', 'Confirm bid') : t('submitBid')}</button>
      </div></div>`, 'bid');
    const inp = $('#bidInput');
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); act['bid-submit'](); } });
    const fmtUpd = () => { const f = $('#bidFmt'); if (!f) return; const v = game.parseAmount(inp.value); const c = game.cash(teamId);
      f.innerHTML = inp.value.trim() === '' ? '' : !v || v <= 0 ? `<span class="bad">${LL('Ungültiger Betrag', 'Invalid amount')}</span>` : `<b>${eur(v)}</b> ${v > c ? `<span class="bad">· ${LL('über dem Budget', 'over budget')} (${eur(c)})</span>` : `<span class="ok">· ${LL('Rest danach', 'left after')}: ${eur(c - v)}</span>`}`; };
    inp.addEventListener('input', fmtUpd); fmtUpd();
  }
  function submitBid(value) {
    const tm = game.team(UI.bidTeam); if (!tm) return;
    const i2 = $('#bidInput2');
    if (i2 && value !== 'pass' && game.parseAmount(i2.value) !== game.parseAmount(value)) { $('#bidErr').textContent = LL('Die beiden Beträge stimmen nicht überein.', 'The two amounts do not match.'); GAA.sfx('error'); i2.focus(); return; }
    delete UI.drafts[UI.bidTeam];
    const r = game.submitSealedBid(UI.bidTeam, value);
    if (!r.ok) { $('#bidErr').textContent = r.err; GAA.sfx('error'); const i = $('#bidInput'); if (i) i.focus(); return; }
    closeModal(); GAA.sfx('bid');
    toast(value === 'pass' ? `${tm.name}: ${t('passed')}` : t('bidReceived', { team: tm.name }), 'good');
    render();
  }
  function liveCustomModal() {
    const G = game.get();
    modal(`<h3 class="modal-title">${t('customBid')}</h3>
      <div class="field"><label>${t('team')}</label><select id="lcTeam">${G.teams.filter(tm => game.cash(tm.id) > 0).map(tm => `<option value="${tm.id}">${esc(tm.name)} (${eur(game.cash(tm.id))})</option>`).join('')}</select></div>
      <div class="field"><label>${t('bidAmount')}</label><input id="lcAmount" inputmode="numeric" autofocus placeholder="${eur(nextLiveAmount())}"></div>
      <div class="bid-err" id="bidErr"></div>
      <div class="modal-actions"><button class="btn ghost" data-act="modal-close">${t('cancel')}</button><button class="btn gold" id="lcGo">✓ ${t('submitBid')}</button></div>`, 'small');
    const go = () => { const r = game.liveBid($('#lcTeam').value, $('#lcAmount').value); if (!r.ok) { $('#bidErr').textContent = r.err; GAA.sfx('error'); return; } closeModal(); afterLiveBid(); };
    $('#lcGo').onclick = go; $('#lcAmount').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  }
  function afterLiveBid() {
    const G = game.get(); const b = game.currentLive();
    GAA.sfx('kick');
    G.timer.running = true; game.save(); // the engine already added exactly +5 s for this accepted bid
    if (GAA.speech) GAA.speech.cancel(q => q.prio >= 4);  // stale reminders / countdown lines must not follow a bid
    if (S().auctioneerMode) announce(`<div class="ann-bid" style="--tc:${game.team(b.teamId).color}">${esc(game.team(b.teamId).name)}<b>${eur(b.amount)}</b></div>`, 'bidann', 1200);
    say(GAA.sp('spBid', { team: game.team(b.teamId).name, amount: spAmt(b.amount) }), 2, 'bid');
    render();
    if (b.ext) setTimeout(() => plusSecPop(b.ext), 0);
  }
  function plusSecPop(n) {
    fwd('plusSecPop', [n]);
    const w = $('.ring-wrap'); if (!w) return;
    const p = document.createElement('span'); p.className = 'plus-sec'; p.textContent = t('plusSec', { n });
    w.appendChild(p); setTimeout(() => p.remove(), 1500);
  }

  /* ---------- Reveal overlay ---------- */
  function showReveal(animate) {
    const G = game.get(); const res = game.resultFor(G.current); if (!res) return;
    if (DH()) GAA.Dual.flush();   // the audience must hold the revealed result before it draws the overlay
    fwd('showReveal', [animate]);
    const item = res.item, ov = $('#overlay');
    const last = G.current >= G.lots.length - 1;
    const outroNext = last && S().outroEnabled !== false && GAA.Outro;
    const nextLbl = last ? '🏆 ' + t(outroNext ? 'outroStart' : 'toFinale') : '➜ ' + t('nextLot');
    if (outroNext && animate && !AUD()) startOutroCountdown(res.unsold ? 3500 : 9000);
    if (res.unsold) {
      ov.innerHTML = `<div class="reveal-ov"><div class="reveal-card unsold">
        <div class="rv-head"><span class="badge">${t('lotOf', { n: G.current + 1, total: G.lots.length })}</span><h2>${esc(tr(item.name))}</h2></div>
        <div class="rv-body"><div class="rv-art">${artHTML(item, false)}</div><div class="rv-figs">
          <div class="rv-title">${t('unsoldTitle')}</div><p>${t('unsoldText')}</p>
          <div class="rv-row big"><span>${t('actualValue')}</span><b id="rvActual">${eur(animate ? 0 : res.actual)}</b></div>
          <div class="rv-verdict ${animate ? 'later' : ''}">🧐 <b>${t('expertVerdict')}:</b> ${esc(tr(item.verdict))}</div>
        </div></div>
        <div class="rv-actions"><button class="btn ghost" data-act="close-overlay">${t('close')}</button><button class="btn gold big" data-act="next" id="rvNext">${nextLbl}</button></div></div></div>`;
      ov.classList.add('open');
      if (animate) { GAA.sfx('drumroll', 1.4); setTimeout(() => GAA.fx.countTo($('#rvActual'), res.actual, { duration: 1500, done: () => { const v = ov.querySelector('.rv-verdict'); if (v) v.classList.remove('later'); GAA.sfx('chime'); } }), 1500); }
      return;
    }
    const tm = game.team(res.winnerId); const pl = res.actual - res.price;
    const stTeam = game.standings(true).find(r => r.team.id === tm.id);
    const share = stTeam.portfolio > 0 ? res.actual / stTeam.portfolio : 0;
    ov.innerHTML = `<div class="reveal-ov"><div class="reveal-card ${animate ? '' : (pl >= 0 ? 'win' : 'lose')}" id="rvCard">
      <div class="rv-head"><span class="badge">${t('lotOf', { n: G.current + 1, total: G.lots.length })}</span>${res.mystery ? `<span class="badge mystery">✦ ${t('mysteryBadge')}</span>` : ''}<h2>${esc(tr(item.name))}</h2></div>
      <div class="rv-body"><div class="rv-art">${artHTML(item, false)}</div>
      <div class="rv-figs">
        <div class="rv-row"><span>${t('team')}</span><b class="rv-team" style="--tc:${tm.color}">${esc(tm.name)}</b></div>
        <div class="rv-row"><span>${t('purchasePrice')}</span><b>${eur(res.price)}</b></div>
        <div class="rv-drum ${animate ? '' : 'gone'}" id="rvDrum">🥁 ${t('drumroll')}</div>
        <div class="rv-row big ${animate ? 'later' : ''}" id="rvActRow"><span>${t('actualValue')}</span><b id="rvActual">${eur(animate ? 0 : res.actual)}</b></div>
        <div class="rv-pl ${animate ? 'later' : (pl >= 0 ? 'pos' : 'neg')}" id="rvPl"><span id="rvPlLabel">${pl > 0 ? t('profit') : pl < 0 ? t('loss') : t('breakEven')}</span><b id="rvProfit">${eur(animate ? 0 : pl, true)}</b>
          <small>${res.price > 0 ? t('returnPct', { pct: GAA.pct(pl / res.price, true) }) : ''}</small></div>
        <div class="rv-verdict ${animate ? 'later' : ''}">🧐 <b>${t('expertVerdict')}:</b> ${esc(tr(item.verdict))}</div>
        ${(() => { const bt = GAA.banterFor(res, game.cash(tm.id), G.budget); return bt ? `<div class="rv-banter ${animate ? 'later' : ''}">🎙 <b>${t('commentary')}:</b> ${esc(bt)}</div>` : ''; })()}
        <div class="rv-foot ${animate ? 'later' : ''}">
          <div><span>${t('newBalance')}</span><b>${eur(game.cash(tm.id))}</b></div>
          <div><span>${t('portfolioNow')}</span><b>${eur(stTeam.portfolio)}</b><small>${t('contribution', { pct: GAA.pct(share) })}</small></div>
        </div>
      </div></div>
      <div class="rv-actions"><button class="btn ghost" data-act="close-overlay">${t('close')}</button><button class="btn gold big" data-act="next" id="rvNext">${nextLbl}</button></div>
    </div></div>`;
    ov.classList.add('open');
    if (!animate) return;
    const drum = 2200;
    GAA.sfx('drumroll', drum / 1000);
    setTimeout(() => {
      $('#rvDrum') && $('#rvDrum').classList.add('gone');
      const row = $('#rvActRow'); if (row) row.classList.remove('later');
      GAA.fx.countTo($('#rvActual'), res.actual, { duration: 1700, tick: () => GAA.sfx('tick'), done: () => {
        const plEl = $('#rvPl'); if (!plEl) return;
        plEl.classList.remove('later'); plEl.classList.add(pl >= 0 ? 'pos' : 'neg');
        GAA.fx.countTo($('#rvProfit'), pl, { duration: 1300, format: v => eur(v, true), done: () => {
          const card = $('#rvCard'); if (card) card.classList.add(pl >= 0 ? 'win' : 'lose');
          ov.querySelectorAll('.later').forEach(e => e.classList.remove('later'));
          const big = pl >= 0 ? pl >= Math.max(200000, res.price * 0.8) : -pl >= Math.max(100000, res.price * 0.4), team = tm.name, amount = spAmt(Math.abs(pl));
          if (pl >= 0) { GAA.sfx(big ? 'goal' : 'cheer'); GAA.fx.goldRain(); } else GAA.sfx(big ? 'fail' : 'groan');
          say(GAA.sp(pl >= 0 ? (big ? 'spBigProfit' : 'spProfit') : (big ? 'spBigLoss' : 'spLoss'), { team, amount }), 3, 'result');
        } });
      } });
    }, drum);
  }
  function closeOverlay() { fwd('closeOverlay', []); stopOutroCountdown(); const ov = $('#overlay'); ov.classList.remove('open'); ov.innerHTML = ''; }
  /* after the final valuation the championship outro starts by itself (visible countdown, cancelled by "Close") */
  function stopOutroCountdown() { clearTimeout(UI.outroWait); clearInterval(UI.outroTick); UI.outroWait = UI.outroTick = null; }
  function startOutroCountdown(delay) {
    stopOutroCountdown();
    UI.outroWait = setTimeout(() => {
      let n = 15; const lbl = () => { const b = $('#rvNext'); if (b) b.textContent = '🏆 ' + t('outroStartsIn', { n }); };
      lbl();
      UI.outroTick = setInterval(() => { n--; if (n <= 0) { stopOutroCountdown(); const G = game.get(); if (G && ['revealed', 'unsold'].includes(G.phase) && G.current >= G.lots.length - 1) act.next(); } else lbl(); }, 1000);
    }, delay);
  }
  UI.closeOverlay = closeOverlay;
  /* effects the dual-screen audience window replays locally (with its own sanitised state) */
  UI.fx = { announce, modeTransition: st => modeTransition(st, () => {}), legendSequence: idx => legendSequence(idx), plusSecPop, showReveal, closeOverlay,
    legendFinish: () => UI.legendOn && UI.legendFinish && UI.legendFinish(), transFinish: () => UI.transOn && UI.transFinish && UI.transFinish() };

  /* ---------- Standings modal ---------- */
  function standingsModal() {
    const G = game.get(); const st = game.standings(true); const mv = game.rankMoves(true);
    modal(`<div class="league-head">${clubLogo('head-logo')}<div><h3 class="modal-title">📊 ${t('leagueTable')}</h3><small>${t('leagueSub', { n: G.results.length, total: G.lots.length })}</small></div></div>
      <div class="table-wrap"><table class="score-table league-table"><thead><tr><th>${t('colPos')}</th><th></th><th>${t('team')}</th><th>${t('colBuys')}</th><th>${t('cash')}</th><th>${t('antiquesValue')}</th><th>${t('portfolio')}</th><th>${t('colDiff')}</th></tr></thead>
      <tbody>${st.map((r, i) => `<tr class="${r.rank === 1 ? 'top' : ''} ${i === st.length - 1 && st.length > 2 ? 'bottom' : ''}"><td class="lt-pos"><b>${r.rank}</b></td><td class="lt-mv">${G.results.length ? moveHTML(mv[r.team.id] || 0) : ''}</td><td class="lt-team">${teamColorDot(r.team)} <input class="inline-name" data-rename="${r.team.id}" value="${esc(r.team.name)}" maxlength="28"></td><td class="td-coll"><b>${r.won.length}</b>${r.won.length ? collectionThumbs(G, r.team.id, 'sm') : ''}</td><td>${eur(r.cash)}</td><td>${eur(r.value)}</td><td><b>${eur(r.portfolio)}</b></td><td class="lt-diff ${r.net >= 0 ? 'pos' : 'neg'}"><b>${eur(r.net, true)}</b></td></tr>`).join('')}</tbody></table></div>
      <p class="hint">${t('revealedOnly')} ${t('startBudget')}: ${eur(G.budget)}</p>
      ${historyHTML(G)}
      <div class="modal-actions"><button class="btn gold" data-act="modal-close" autofocus>${t('close')}</button></div>`, 'wide');
  }
  function historyHTML(G) {
    if (!G.results.length) return '';
    return `<h4 class="sec-title">${t('historyTitle')}</h4><div class="history">${G.results.slice().sort((a, b) => a.lotIndex - b.lotIndex).map(r => {
      const pl = r.actual - r.price;
      return `<div class="hist-row"><span class="hist-n">#${r.lotIndex + 1}${r.style ? ` <i class="hist-fmt" title="${esc(styleName(r.style, true))}">${styleIcon(r.style)}</i>` : ''}</span><span class="hist-name">${thumb(r.item, 'sm')}<span>${r.mystery ? '✦ ' : ''}${esc(tr(r.item.name))}</span></span>
        <span>${r.unsold ? `<i class="muted">${t('unsoldShort')}</i> · ${eur(r.actual)}` : `${teamColorDot(game.team(r.winnerId))}${teamName(r.winnerId)} · ${eur(r.price)}${r.revealed ? ` → ${eur(r.actual)} <b class="${pl >= 0 ? 'pos' : 'neg'}">${eur(pl, true)}</b>` : ''}`}</span></div>`; }).join('')}</div>`;
  }

  /* =================== FINAL =================== */
  function finalHTML(G) {
    if (!G) return menuHTML();
    const st = game.standings(false), h = game.highlights();
    const top = st.filter(r => r.rank === 1);
    const hl = (title, icon, body) => `<div class="hl-card"><div class="hl-icon">${icon}</div><div><label>${title}</label>${body}</div></div>`;
    const itemLine = p => p ? `${thumb(p.r.item, 'hl')}<b>${esc(tr(p.r.item.name))}</b><small>${esc(t('boughtFor', { team: game.team(p.r.winnerId).name, price: eur(p.r.price), value: eur(p.r.actual) }))}</small>` : `<b>${t('noneYet')}</b>`;
    const podium = [st.find(r => r.rank === 2) || st[1], st[0], st.find(r => r.rank === 3) || st[2]].filter(Boolean);
    const others = st.filter(r => r.rank !== 1);
    return `<div class="screen final-screen club-final">
      <div class="final-bg" style="background-image:url('${GAA.clubImg('dressing1')}')"></div><div class="final-bg-shade"></div>
      <div class="winner-block">
        <div class="final-crest" data-act="egg-logo">${clubLogo('final-logo', false)}</div>
        <div class="eyebrow">${t('finalTitle')} · ${GAA.B.UP} ${GAA.B.year}</div>
        <div class="king-title">${t('kingTitle')}</div>
        ${trophySVG('big-trophy')}
        <h1 class="winner-name">${top.map(r => `<span style="--tc:${r.team.color}">${esc(r.team.name)}</span>`).join(' & ')}</h1>
        <p class="winner-net">${top[0].net >= 0 ? t('withNet', { amount: eur(top[0].net, true) }) : t('withNetLoss', { amount: eur(top[0].net, true) })} · ${t('portfolio')}: ${eur(top[0].portfolio)}</p>
        ${st.length >= 2 ? `<div class="podium">${podium.map(r => `<div class="pod pod-${r.rank > 3 ? 3 : r.rank}" style="--tc:${r.team.color}"><div class="pod-team">${esc(r.team.name)}</div><div class="pod-val">${eur(r.portfolio)}</div><div class="pod-block"><b>${r.rank}</b></div></div>`).join('')}</div>` : ''}
        ${others.length ? `<p class="losers-msg">🔄 ${esc(t('losersMsg'))}</p>` : ''}
        <p class="congrats">🎄 ${t('congrats')} 🎄</p>
      </div>
      <div class="final-actions">
        ${GAA.Outro ? `<button class="btn gold big" data-act="replay-ceremony">🎬 ${t('replayCeremony')}</button>` : ''}
        <button class="btn outline" data-act="view-awards">🏅 ${t('viewAwards')}</button>
        <button class="btn outline" data-act="view-stats">📊 ${t('viewStats')}</button>
        ${S().awardsEnabled ? `<button class="btn outline" data-act="awards">⚽ ${t('awardsCeremony')}</button>` : ''}
        <button class="btn outline" data-act="toggle-history">📜 ${t('historyTitle')}</button>
        <button class="btn outline" data-act="new-game">✦ ${t('newGame')}</button>
        <button class="btn ghost" data-act="to-menu">☰ ${t('toMainMenu')}</button>
      </div>
      ${finalAwardsHTML(G)}
      ${finalStatsHTML(G)}
      <section class="panel"><h3 class="panel-title">${t('finalBoard')}</h3><div class="table-wrap"><table class="score-table final">
        <thead><tr><th>${t('rank')}</th><th>${t('team')}</th><th>${t('startBudget')}</th><th>${t('spent')}</th><th>${t('cash')}</th><th>${t('antiquesValue')}</th><th>${t('totalValue')}</th><th>${t('net')}</th></tr></thead>
        <tbody>${st.map(r => `<tr class="${r.rank === 1 ? 'first' : ''}"><td class="rank">${r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : r.rank}</td><td>${teamColorDot(r.team)} ${esc(r.team.name)}</td><td>${eur(G.budget)}</td><td>${eur(r.spent)}</td><td>${eur(r.cash)}</td><td>${eur(r.value)}</td><td><b>${eur(r.portfolio)}</b></td><td class="${r.net >= 0 ? 'pos' : 'neg'}"><b>${eur(r.net, true)}</b></td></tr>`).join('')}</tbody></table></div>
        <p class="hint">${GAA.lang === 'de' ? 'Gesamtwert = Bargeld + wahrer Wert der Antiquitäten · Gewinn/Verlust = Gesamtwert − Startkapital' : 'Total value = cash + actual value of antiques · Profit/loss = total value − starting budget'}</p></section>
      <section class="panel"><h3 class="panel-title">${t('teamCollections')}</h3><div class="coll-list">
        ${st.map(r => `<div class="coll-row"><div class="coll-team">${teamColorDot(r.team)} <b>${esc(r.team.name)}</b><small>${r.won.length} · ${eur(r.value)}</small></div>${collectionThumbs(G, r.team.id)}</div>`).join('')}</div></section>
      <section class="panel"><h3 class="panel-title">${t('highlights')}</h3><div class="hl-grid">
        ${hl(t('bestBargain'), '💎', itemLine(h.bestBargain) + (h.bestBargain ? `<em class="pos">${t('returnPct', { pct: GAA.pct(h.bestBargain.ratio - 1, true) })}</em>` : ''))}
        ${hl(t('biggestProfit'), '📈', itemLine(h.biggest) + (h.biggest ? `<em class="pos">${eur(h.biggest.profit, true)}</em>` : ''))}
        ${hl(t('worstInvestment'), '📉', itemLine(h.worst) + (h.worst ? `<em class="neg">${eur(h.worst.profit, true)}</em>` : ''))}
        ${hl(t('mostExpensive'), '💰', itemLine(h.priciest))}
        ${hl(t('mostCash'), '🏦', `<b>${h.mostCash.map(r => esc(r.team.name)).join(' & ')}</b><small>${eur(h.mostCash[0].cash)}</small>`)}
      </div></section>
      ${UI.showHistory ? `<section class="panel">${historyHTML(G)}</section>` : ''}
      <section class="panel club-photo-panel"><div class="cpp-img"><img src="${GAA.clubImg('team')}" alt="${GAA.B.name}"></div><div class="cpp-text">${clubLogo('head-logo')}<b>${GAA.B.UPFounded}</b><span>${esc(t('clubThanks'))}</span></div></section>
    </div>`;
  }

  function finalAwardsHTML(G) {
    if (!GAA.Outro) return '';
    const c = game.ceremony(), st = game.standings(false);
    return `<section class="panel" id="fAwards"><h3 class="panel-title">🏅 ${t('fsAwards')}</h3><div class="fa-grid">
      ${st.map(r => { const mine = c.awards.filter(a => a.teams.includes(r.team.id)); return `<div class="fa-team" style="--tc:${r.team.color}"><div class="fa-head"><b>${r.rank}.</b> ${esc(r.team.name)}</div>
        ${mine.map(a => { const d = GAA.Outro.describe(a); return `<div class="fa-award fx-${d.fx}"><span class="fa-ic">${d.icon}</span><div><b>${esc(d.title)}</b><small>${esc(d.stat)}</small></div></div>`; }).join('')}</div>`; }).join('')}
    </div></section>`;
  }
  function finalStatsHTML(G) {
    const S8 = game.teamStats(), fin = G.results.find(r => r.finale);
    const item = x => (x ? `<span class="fs-item">${thumb(x.r.item, 'hl')}<span>${esc(tr(x.r.item.name))}<em class="${x.profit >= 0 ? 'pos' : 'neg'}">${eur(x.profit, true)}</em></span></span>` : t('fsNone'));
    return `<section class="panel" id="fStats"><h3 class="panel-title">📊 ${t('fsStats')}</h3><div class="table-wrap"><table class="score-table final fs-table">
      <thead><tr><th>${t('rank')}</th><th>${t('team')}</th><th>${t('totalValue')}</th><th>${t('cash')}</th><th>${t('spent')}</th><th>${t('net')}</th><th>${t('fsItems')}</th><th>${t('fsBest')}</th><th>${t('fsWorst')}</th><th>${t('fsBiggestBid')}</th></tr></thead>
      <tbody>${S8.map(x => `<tr class="${x.rank === 1 ? 'first' : ''}"><td class="rank">${x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : x.rank}</td><td>${teamColorDot(x.team)} ${esc(x.team.name)}</td><td>${eur(x.portfolio)}</td><td>${eur(x.cash)}</td><td>${eur(x.spent)}</td>
        <td class="${x.net >= 0 ? 'pos' : 'neg'}">${eur(x.net, true)}</td><td>${x.count}</td><td>${item(x.best)}</td><td>${x.worst && x.worst !== x.best ? item(x.worst) : t('fsNone')}</td><td>${x.maxBid ? eur(x.maxBid) : t('fsNone')}</td></tr>`).join('')}</tbody></table></div>
      <div class="fs-underwear">${fin && fin.winnerId ? `${thumb(fin.item, 'hl')}<div><label>🩲 ${t('fsUnderwear')}</label><b style="color:${game.team(fin.winnerId).color}">${esc(game.team(fin.winnerId).name)}</b><small>${esc(t('boughtFor', { team: game.team(fin.winnerId).name, price: eur(fin.price), value: eur(fin.actual) }))}</small></div>` : `<div><label>🩲 ${t('fsUnderwear')}</label><small>${esc(t('fsUnderwearNone'))}</small></div>`}</div></section>`;
  }

  /* =================== AWARDS =================== */
  function awardsHTML(G) {
    const awards = game.awards(); const i = Math.min(G.awardStep || 0, awards.length);
    if (i >= awards.length) {
      return `<div class="screen awards-screen">${stadiumBg()}<div class="aw-photo" style="background-image:url('${GAA.clubImg('dressing2')}')"></div><div class="awards-done">${clubLogo('aw-logo big', false)}${trophySVG('big-trophy')}<h1 class="title-xl">${t('awardsDone')}</h1><p class="congrats">🎄 ${t('congrats')} ⚽</p>
        <div class="aw-recap">${awards.map(a => `<div><span>${t('aw_' + a.id + '_name')}</span><b>${a.teamNames ? esc(a.teamNames) : `<i class="muted">${t('notAwarded')}</i>`}</b></div>`).join('')}</div>
        <div class="final-actions"><button class="btn gold" data-act="final-board">${t('showFinal')}</button><button class="btn outline" data-act="awards-restart">↺ ${t('awardsCeremony')}</button><button class="btn ghost" data-act="to-menu">☰ ${t('back')}</button></div></div></div>`;
    }
    const a = awards[i], rev = UI.awardRevealed;
    const line = t(a.line, Object.assign({ team: a.teamNames }, a.vars || {}));
    return `<div class="screen awards-screen">${stadiumBg()}
      <div class="aw-photo" style="background-image:url('${GAA.clubImg('huddle1')}')"></div>
      <div class="aw-head">${clubLogo('aw-logo')}<div class="eyebrow">⚽ ${t('awardsSub')} · ${GAA.B.UP}</div><h1 class="aw-gala">${t('awardsTitle')}</h1><div class="aw-step">${t('awardOf', { n: i + 1, total: awards.length })}</div></div>
      <div class="award-card ${rev ? 'revealed' : ''} aw-${a.id}" key="${i}">
        ${awardIcon(a.icon)}
        <div class="aw-name">${t('aw_' + a.id + '_name')}</div>
        <div class="aw-title">„${t('aw_' + a.id + '_title')}“</div>
        ${rev ? `<div class="aw-winner ${a.teams.length > 1 || (a.teamNames || '').length > 15 ? 'many' : ''}">${a.teamNames ? a.teams.map(id => `<span style="--tc:${game.team(id).color}">${esc(game.team(id).name)}</span>`).join(' & ') : `<span class="muted">${t('notAwarded')}</span>`}</div>
          <p class="aw-line">${esc(line)}</p>${(() => { const its = a.items && a.items.length ? a.items : G.results.filter(r => a.teams.includes(r.winnerId)).sort((x, y) => x.lotIndex - y.lotIndex).map(r => r.item); return its.length ? `<div class="aw-items thumbs">${its.slice(0, a.teams.length > 1 ? 8 : 10).map(it => thumb(it, a.items ? 'lg' : '')).join('')}</div>` : ''; })()}` : `<div class="aw-suspense">${t('andTheWinnerIs')}</div>`}
      </div>
      <div class="aw-actions">${rev ? `<button class="btn gold big" data-act="award-next">${i === awards.length - 1 ? '🏆 ' + t('awardsDone') : '➜ ' + t('nextAward')}</button>` : `<button class="btn gold big pulse" data-act="award-reveal">🥁 ${t('revealAward')}</button>`}
        <button class="btn ghost" data-act="final-board">${t('showFinal')}</button></div>
      <div class="aw-dots">${awards.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'cur' : ''}"></i>`).join('')}</div>
    </div>`;
  }
  function stadiumBg() { return `<div class="stadium"><div class="beam b1"></div><div class="beam b2"></div><div class="beam b3"></div><div class="beam b4"></div><div class="pitch"></div><div class="crowd"></div></div>`; }

  /* =================== SETTINGS =================== */
  function field(label, inner, hint) { return `<div class="field"><label>${label}</label>${inner}${hint ? `<small class="hint">${hint}</small>` : ''}</div>`; }
  function num(key, min, max, step = 1) { return `<input type="number" data-set="${key}" data-type="num" min="${min}" max="${max}" step="${step}" value="${esc(S()[key])}">`; }
  function toggle(key, label, hint) { return `<label class="toggle"><input type="checkbox" data-set="${key}" data-type="bool" ${S()[key] ? 'checked' : ''}><span class="tg"></span><span class="tg-label">${label}${hint ? `<small>${hint}</small>` : ''}</span></label>`; }
  function select(key, opts) { return `<select data-set="${key}">${opts.map(([v, l]) => `<option value="${v}" ${String(S()[key]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`; }
  function range(key) { return `<input type="range" min="0" max="1" step="0.05" data-set="${key}" data-type="num" value="${S()[key]}">`; }

  function hybridSettingsHTML() {
    const auto = S().hybridPlan === 'auto', G = game.get();
    const n = G && G.status === 'playing' ? G.lots.length : game.buildLots().length;
    const pct = Number(S().hybridLivePct);
    return `<div class="feature-box hybrid-box full"><b class="hy-title">🔀 ${t('hybridTitle')}</b>
      <div class="hy-grid">
        ${field(t('hybridPlan'), select('hybridPlan', [['manual', t('hybridManual')], ['auto', t('hybridAuto')]]))}
        ${field(t('hybridFirst'), select('hybridFirst', [['live', t('styleLiveLong')], ['sealed', t('styleSealedLong')]]))}
        ${auto ? field(t('hybridSplit') + ` <b class="hy-pct">${pct}% ${esc(t('styleLiveShort'))} / ${100 - pct}% ${esc(t('styleSealedShort'))}</b>`, `<input type="range" min="0" max="100" step="5" data-set="hybridLivePct" data-type="num" value="${pct}"><div class="hy-presets">${[[40, 60], [50, 50], [60, 40]].map(([a, b]) => `<button class="chip-btn ${pct === a ? 'on' : ''}" data-act="hy-pct" data-pct="${a}">${a}/${b}</button>`).join('')}</div>`) : ''}
        ${auto ? field(t('hybridSeq'), select('hybridSequence', [['balanced', t('hybridBalanced')], ['halves', t('hybridHalves')]])) : ''}
      </div>
      ${auto ? hybridPlanPreview(n) : `<p class="hint">${esc(t('hybridManualHint'))}</p>`}
      <div class="hy-actions"><button class="btn outline sm" data-act="hy-5050">⚖ ${t('hybridPreset5050')}</button><small class="hint">${esc(t('hybridPresetHint'))}</small></div>
      ${toggle('hybridTransition', t('hybridTransition'))}
      ${G && G.status === 'playing' ? `<p class="hint">ℹ ${esc(t('hybridLiveApply'))}</p>` : ''}
    </div>`;
  }

  function roundsField() {
    const G = game.get();
    if (!G || G.status !== 'playing') return field(t('sRounds'), num('rounds', 1, 100));
    const r = game.totalLotsRange() || { min: 1, max: 100 };
    return field(t('sRounds'), `<div class="voice-row"><input type="number" data-set="rounds" data-type="num" min="${r.min}" max="${r.max}" value="${G.lots.length}"><button class="btn outline sm" data-act="edit-lots">🔢 ${t('editLots')}</button></div>`,
      esc(t('roundsLiveHint', { cur: G.current + 1, total: G.lots.length, min: r.min, max: r.max })));
  }
  function voiceSelectHTML(lang) {
    const vs = GAA.speech ? GAA.speech.voices(lang) : [], key = lang === 'de' ? 'voiceDe' : 'voiceEn';
    const best = GAA.speech && GAA.speech.pickVoice(lang);
    const opts = [['', t('sVoiceAuto') + (best ? ` – ${best.name}` : '')]].concat(vs.map(v => [v.voiceURI, `${v.name} (${v.lang})`]));
    return field(t(lang === 'de' ? 'sVoiceDe' : 'sVoiceEn'), vs.length ? `<div class="voice-row">${select(key, opts)}<button class="btn outline sm" data-act="voice-test" data-lang="${lang}">▶ ${t('sVoiceTest')}</button></div>` : `<i class="muted">${t('sVoiceNone')}</i>`);
  }

  function settingsHTML() {
    const tabs = [['game', t('setGame')], ['collection', t('setCollection')], ['features', t('setFeatures')], ['intro', '🎬 ' + t('setIntro')], ['av', t('setAV')], ['items', t('setItems')], ['data', t('setData')]];
    let body = '';
    const tab = UI.settingsTab;
    if (tab === 'game') body = `
      ${field(t('language'), select('lang', [['de', 'Deutsch'], ['en', 'English']]))}
      ${field(t('sBudget'), num('budget', 10000, 100000000, 10000))}
      ${roundsField()}
      ${field(t('sBidStyle'), select('biddingStyle', [['sealed', t('styleSealed')], ['live', t('styleLive')], ['hybrid', t('styleHybrid')]]))}
      ${S().biddingStyle === 'hybrid' ? hybridSettingsHTML() : ''}
      ${field(t('sIncrement'), num('increment', 1000, 1000000, 1000))}
      ${field(t('sTimer'), num('timer', 10, 600, 5))}
      <div class="feature-box dual-box">${toggle('dualScreen', LL('🖥📽 Zwei-Bildschirm-Präsentationsmodus', '🖥📽 Dual-Screen Presentation Mode'), LL('Laptop = privates Spielleiter-Dashboard (geheime Beträge sichtbar), Beamer = schreibgeschützte Publikumsanzeige ohne Beträge. Öffnen über „📽 Publikumsanzeige öffnen“ in der Auktion.', 'Laptop = private host dashboard (sealed amounts visible), projector = read-only audience display without amounts. Open it via “📽 Open Audience Display” during the auction.'))}
        ${S().dualScreen ? `<button class="btn outline sm" data-act="dual-open">📽 ${LL('Publikumsanzeige öffnen', 'Open Audience Display')}</button>` : toggle('bidDoubleEntry', LL('🔁 Geheime Gebote doppelt eingeben (Ein-Bildschirm-Modus)', '🔁 Enter sealed bids twice (single-screen mode)'), LL('Schutz vor Tippfehlern bei verdeckter Eingabe.', 'Protects against typos while the input is hidden.'))}</div>
      ${field(t('sProgression'), select('progression', [['manual', t('progManual')], ['auto', t('progAuto')]]))}
      ${field(t('sAutoDelay'), num('autoDelay', 2, 30))}
      ${toggle('showEstimates', t('sShowEst'))}
      ${toggle('randomize', t('sRandom'))}
      <p class="hint">${t('liveApply')}</p>`;
    if (tab === 'features') body = `
      <div class="feature-box">${toggle('auctioneerMode', '🎙 ' + t('sAuctioneer'), t('sAuctioneerHint'))}
        <div class="sub">${toggle('autoCalls', t('sAutoCalls'))}${toggle('voice', t('sVoice'))}</div></div>
      <div class="feature-box">${toggle('mysteryEnabled', '✦ ' + t('sMystery'), t('sMysteryHint'))}
        <div class="sub">${field(t('sMysteryCount'), num('mysteryCount', 0, 20))}
        ${field(t('sMysteryDiff'), select('mysteryDifficulty', [['easy', t('diffEasy')], ['medium', t('diffMedium')], ['hard', t('diffHard')]]))}
        <label class="sub-label">${t('sMysteryItems')}</label>
        <div class="mys-list">${GAA.catalog.map(it => `<label class="mini-check"><input type="checkbox" data-act="item-toggle" data-id="${it.id}" data-field="mystery" ${it.mystery ? 'checked' : ''}> ${esc(tr(it.name) || '—')}</label>`).join('')}</div></div></div>
      <div class="feature-box">${toggle('awardsEnabled', '⚽ ' + t('sAwards'), t('sAwardsHint'))}</div>
      <div class="feature-box">${toggle('outroEnabled', '🎬 ' + t('sOutro'), t('sOutroHint'))}</div>
      <p class="hint">${t('liveApply')}</p>`;
    if (tab === 'av') body = `
      ${toggle('sfx', '🔔 ' + t('sSfx'))}${field(t('sVolume'), range('sfxVol'))}
      ${toggle('music', '🎵 ' + t('sMusic'))}${field(t('sVolume'), range('musicVol'))}
      ${toggle('voice', '🗣 ' + t('sVoice'))}${field(t('sVoiceVol'), range('voiceVol'))}
      ${voiceSelectHTML('de')}${voiceSelectHTML('en')}
      <p class="hint full">🔈 ${esc(t('sVoiceInfo'))}</p>
      ${field(t('sAnim'), select('animation', [['off', t('animOff')], ['low', t('animLow')], ['high', t('animHigh')]]))}
      ${toggle('snow', '❄ ' + t('sSnow'))}${toggle('lights', '💡 ' + t('sLights'))}
      <h4 class="sec-title full">${t('sPresentation')}</h4>
      ${field(t('sImageQuality'), select('imageQuality', [['photo', t('imgPhoto')], ['vector', t('imgVector')]]), t('photoHint', { id: '&lt;id&gt;' }))}
      ${toggle('autoFullscreen', '⛶ ' + t('sAutoFs'))}
      <div class="field"><button class="btn outline" data-act="fullscreen">⛶ ${t('fullscreen')}</button></div>`;
    if (tab === 'collection') body = collectionTabHTML();
    if (tab === 'intro') body = introTabHTML();
    if (tab === 'items') body = itemsTabHTML();
    if (tab === 'data') body = `<p class="hint">${t('dataHint')}</p>
      <div class="data-btns"><button class="btn outline" data-act="export">⬇ ${t('exportData')}</button>
      <label class="btn outline file-btn">⬆ ${t('importData')}<input type="file" accept=".json,application/json" data-act-change="import" hidden></label>
      <button class="btn outline" data-act="catalog-reset">↺ ${t('resetCatalog')}</button>
      <button class="btn danger-solid" data-act="reset-all">🗑 ${t('resetAll')}</button></div>
      <p class="hint">${t('fictionNote')}</p>`;
    return `<div class="screen settings-screen"><div class="panel settings-panel">
      <div class="panel-head"><button class="btn ghost sm" data-act="settings-back">← ${t('back')}</button><h2>⚙ ${t('settings')}</h2><span></span></div>
      <nav class="tabs">${tabs.map(([k, l]) => `<button class="${tab === k ? 'active' : ''}" data-act="set-tab" data-tab="${k}">${l}</button>`).join('')}</nav>
      <div class="tab-body tab-${tab}">${body}</div></div></div>`;
  }
  function collectionTabHTML() {
    const s = S();
    const foot = GAA.catalog.filter(GAA.isFootball);
    let manual = '';
    if (s.orderMode === 'manual') {
      const pool = game.pool();
      if (!s.manualOrder || !s.manualOrder.length) { s.manualOrder = game.mixedOrder(s, GAA.catalog).map(i => i.id); GAA.saveSettings(); }
      const ids = s.manualOrder.filter(id => pool.some(i => i.id === id)).concat(pool.filter(i => !s.manualOrder.includes(i.id)).map(i => i.id));
      manual = `<div class="feature-box"><b>${t('manualTitle')}</b><p class="hint">${t('manualHint', { n: s.rounds })}</p>
        <ol class="manual-list">${ids.map((id, k) => { const it = GAA.catalog.find(i => i.id === id); return `<li class="${k >= s.rounds ? 'beyond' : ''} ${GAA.isFootball(it) ? 'fb' : ''}"><span class="ml-n">${k + 1}</span><span class="ml-i">${GAA.isFootball(it) ? '⚽' : '🏺'}</span><span class="ml-name">${esc(tr(it.name))}${k >= s.rounds ? ` <em>(${t('notPlayed')})</em>` : ''}</span>
          <button class="btn ghost sm" data-act="order-move" data-id="${id}" data-dir="-1" ${k ? '' : 'disabled'}>↑</button><button class="btn ghost sm" data-act="order-move" data-id="${id}" data-dir="1" ${k < ids.length - 1 ? '' : 'disabled'}>↓</button></li>`; }).join('')}</ol>
        <button class="btn outline sm" data-act="order-reset">↺ ${t('manualReset')}</button></div>`;
    }
    const prev = game.buildLots();
    return `<div class="feature-box">${toggle('traditionalEnabled', '🏺 ' + t('sTraditional'))}</div>
      <div class="feature-box">${toggle('footballEnabled', t('sFootball'), t('sFootballHint'))}
        <div class="sub">${field(t('sFootballCount'), num('footballCount', 0, 50))}
        ${field(t('sFootballFreq'), select('footballFrequency', [[1, t('freq1')], [2, t('freq2')], [3, t('freq3')], [4, t('freq4')], [5, t('freq5')]]))}
        <label class="sub-label">${t('sLegends')}</label>
        <div class="mys-list">${foot.map(it => `<label class="mini-check"><input type="checkbox" data-act="item-toggle" data-id="${it.id}" data-field="enabled" ${it.enabled !== false ? 'checked' : ''}><span>${it.legend ? '<b>' + esc(it.legend) + '</b> – ' : ''}${esc(tr(it.name))}</span></label>`).join('')}</div></div></div>
      <div class="feature-box">${field(t('sOrderMode'), select('orderMode', [['mixed', t('orderMixed')], ['random', t('orderRandom')], ['manual', t('orderManual')]]))}
        ${toggle('randomize', t('sRandom'))}${roundsField()}</div>
      ${manual}
      <div class="feature-box"><b>${t('orderPreview')}</b> <button class="btn ghost sm" data-act="order-preview">🔀 ${t('reshuffle')}</button><p class="hint">${t('orderPreviewHint')}</p>
        <div class="order-preview">${prev.map((l, k) => `<span class="op ${GAA.isFootball(l.item) ? 'fb' : ''} ${l.mystery ? 'mys' : ''}">${k + 1}. ${GAA.isFootball(l.item) ? '⚽' : '🏺'} ${esc(tr(l.item.name))}${l.mystery ? ' ✦' : ''}</span>`).join('')}</div></div>
      <p class="hint">${t('liveApply')}</p>`;
  }
  function introTabHTML() {
    const vs = ('speechSynthesis' in window) ? speechSynthesis.getVoices() : [];
    const has = l => vs.some(v => v.lang && v.lang.toLowerCase().startsWith(l));
    return `<div class="feature-box">${toggle('introEnabled', t('sIntro'), t('sIntroHint'))}
      ${toggle('cinematicFilm', GAA.lang === 'en' ? '🎬 3D cinematic film for intro &amp; outro' : '🎬 3D-Kinofilm für Intro &amp; Outro', GAA.lang === 'en' ? (GAA.Film && GAA.Film.available() ? 'Pre-rendered 3D auction house, hosts ' + esc(GAA.B.host1) + ' &amp; ' + esc(GAA.B.host2) + ', narration by this computer\'s voices. Off = classic intro.' : 'Film assets (folder cinema/) not found – the classic intro is used.') : (GAA.Film && GAA.Film.available() ? 'Vorgerendertes 3D-Auktionshaus, Moderatoren ' + esc(GAA.B.host1) + ' &amp; ' + esc(GAA.B.host2) + ', gesprochen von den Stimmen dieses Computers. Aus = klassisches Intro.' : 'Filmdateien (Ordner cinema/) nicht gefunden – das klassische Intro wird verwendet.'))}
      <div class="sub">${toggle('introNarration', '🗣 ' + t('sIntroNarration'))}${toggle('introSubtitles', 'CC ' + t('sIntroSubs'))}${toggle('introMusic', '🎵 ' + t('sIntroMusic'))}${toggle('introSkippable', '⏭ ' + t('sIntroSkip'))}
      ${field(t('sIntroLang'), select('introLang', [['game', t('introLangGame')], ['de', 'Deutsch'], ['en', 'English']]))}${field(t('sIntroSubLang'), select('introSubLang', [['game', t('introLangGame')], ['de', 'Deutsch'], ['en', 'English']]))}</div></div>
      <p class="hint">🔈 ${t('introVoiceHint')}<br>Deutsch: ${has('de') ? '✓' : '✗'} · English: ${has('en') ? '✓' : '✗'}</p>
      <button class="btn gold" data-act="intro-open">${t('introPreview')}</button>`;
  }
  function itemsTabHTML() {
    const active = GAA.catalog.filter(i => i.enabled !== false).length;
    return `<div class="secret-warn">⚠ ${t('secretWarn')}</div>
      <div class="items-head"><b>${t('itemsTitle')}</b> <span class="muted">${t('activeItems', { n: active })} / ${GAA.catalog.length}</span>
      <button class="btn gold sm" data-act="item-add">+ ${t('addItem')}</button></div>
      <div class="tabs mini">${[['all', t('filterAll')], ['antique', t('colAntique')], ['football', '⚽ ' + t('colFootball')]].map(([k, l]) => `<button class="${(UI.itemFilter || 'all') === k ? 'active' : ''}" data-act="item-filter" data-f="${k}">${l}</button>`).join('')}</div>
      <div class="item-grid">${GAA.catalog.filter(it => (UI.itemFilter || 'all') === 'all' || (UI.itemFilter === 'football') === GAA.isFootball(it)).map(it => `<div class="item-tile ${it.enabled === false ? 'off' : ''} ${GAA.isFootball(it) ? 'fb' : ''}">
        <div class="it-art">${artHTML(it, false)}</div>
        <div class="it-info"><b>${GAA.isFootball(it) ? '⚽ ' : ''}${esc(tr(it.name) || '—')}</b><small>${it.legend ? esc(it.legend) + ' · ' : ''}${esc(tr(it.origin))} · ${esc(tr(it.age))}</small>
          <small>${t('estimate')}: ${eur(it.estimate)} · ${t('actualValue')}: ${eur(it.actual)}</small>
          <div class="it-checks"><label class="mini-check"><input type="checkbox" data-act="item-toggle" data-id="${it.id}" data-field="enabled" ${it.enabled !== false ? 'checked' : ''}> ${t('inGame')}</label>
          <label class="mini-check"><input type="checkbox" data-act="item-toggle" data-id="${it.id}" data-field="mystery" ${it.mystery ? 'checked' : ''}> ${t('mysteryOk')}</label></div></div>
        <div class="it-btns"><button class="btn ghost sm" data-act="item-edit" data-id="${it.id}">✎</button><button class="btn ghost sm danger" data-act="item-del" data-id="${it.id}">✕</button></div>
      </div>`).join('')}</div>`;
  }
  function itemEditModal(item) {
    UI.editItem = JSON.parse(JSON.stringify(item));
    const it = UI.editItem;
    const arts = [];
    GAA.ART_TYPES.forEach(tp => { (GAA.ART_VARIANTS[tp] || [null]).forEach(v => arts.push(v ? tp + ':' + v : tp)); });
    const L = (k, f, area) => `<div class="field"><label>${t(k)}</label>${area ? `<textarea data-ie="${f}" rows="3">${esc(f.split('.').reduce((o, p) => o[p], it))}</textarea>` : `<input data-ie="${f}" value="${esc(f.split('.').reduce((o, p) => o[p], it))}">`}</div>`;
    modal(`<h3 class="modal-title">✎ ${t('editItem')}</h3><div class="secret-warn">⚠ ${t('secretWarn')}</div>
      <div class="ie-grid">
        <div class="ie-art"><div id="iePreview">${artHTML(it, false)}</div>
          <div class="field"><label>${t('builtinArt')}</label><select data-ie="art">${arts.map(a => `<option ${a === it.art ? 'selected' : ''}>${a}</option>`).join('')}<option ${it.art === 'unknown' ? 'selected' : ''}>unknown</option></select></div>
          <label class="btn outline sm file-btn">📷 ${t('uploadImage')}<input type="file" accept="image/*" id="ieImg" hidden></label>
          <small class="hint">${t('photoHint', { id: esc(it.id) })}${it.code ? '<br>ID: ' + esc(it.code) + (it.img ? ' · ' + esc(it.img) : '') : ''}</small>
          ${it.image ? `<button class="btn ghost sm danger" data-act="item-img-remove">${t('removeImage')}</button>` : ''}
        </div>
        <div class="ie-fields">
          <div class="four">
            <div class="field"><label>${t('collectionField')}</label><select data-ie="collection"><option value="antique" ${!GAA.isFootball(it) ? 'selected' : ''}>${t('colAntique')}</option><option value="football" ${GAA.isFootball(it) ? 'selected' : ''}>${t('colFootball')}</option></select></div>
            <div class="field"><label>${t('legendField')}</label><input data-ie="legend" value="${esc(it.legend || '')}"></div>
            <div class="field"><label>${t('provField')}</label><select data-ie="prov">${['fictional', 'inspired', 'style', 'replica', 'authentic'].map(p => `<option value="${p}" ${(it.prov || 'fictional') === p ? 'selected' : ''}>${esc(t('prov_' + p, { legend: it.legend || '…' }))}</option>`).join('')}</select></div>
          </div>
          <div class="two">${L('nameDe', 'name.de')}${L('nameEn', 'name.en')}</div>
          <div class="two">${L('originDe', 'origin.de')}${L('originEn', 'origin.en')}</div>
          <div class="two">${L('ageDe', 'age.de')}${L('ageEn', 'age.en')}</div>
          <div class="four">
            <div class="field"><label>${t('yearField')}</label><input type="number" data-ie="year" data-num="1" value="${it.year}"></div>
            <div class="field"><label>${t('regionField')}</label><select data-ie="region">${GAA.REGIONS.map(r => `<option value="${r}" ${r === it.region ? 'selected' : ''}>${t('reg_' + r)}</option>`).join('')}</select></div>
            <div class="field"><label>${t('categoryField')}</label><select data-ie="category">${GAA.CATEGORIES.map(c => `<option value="${c}" ${c === it.category ? 'selected' : ''}>${t('cat_' + c)}</option>`).join('')}</select></div>
            <div class="field"><label>${t('rarityField')}</label><select data-ie="rarity" data-num="1">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n == it.rarity ? 'selected' : ''}>${t('rar_' + n)}</option>`).join('')}</select></div>
            <div class="field"><label>${t('conditionField')}</label><select data-ie="condition" data-num="1">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n == it.condition ? 'selected' : ''}>${t('con_' + n)}</option>`).join('')}</select></div>
            <div class="field"><label>${t('estimateField')}</label><input type="number" min="0" step="1000" data-ie="estimate" data-num="1" value="${it.estimate}"></div>
            <div class="field secret"><label>🔒 ${t('actualField')}</label><input type="number" min="0" step="1000" data-ie="actual" data-num="1" value="${it.actual}"></div>
          </div>
          <div class="two">${L('descDe', 'desc.de', 1)}${L('descEn', 'desc.en', 1)}</div>
          <div class="two">${L('historyDe', 'history.de', 1)}${L('historyEn', 'history.en', 1)}</div>
          <div class="two">${L('factDe', 'fact.de', 1)}${L('factEn', 'fact.en', 1)}</div>
          <div class="two">${L('verdictDe', 'verdict.de', 1)}${L('verdictEn', 'verdict.en', 1)}</div>
          <div class="two"><label class="mini-check"><input type="checkbox" data-ie="enabled" ${it.enabled !== false ? 'checked' : ''}> ${t('inGame')}</label><label class="mini-check"><input type="checkbox" data-ie="mystery" ${it.mystery ? 'checked' : ''}> ${t('mysteryOk')}</label></div>
        </div></div>
      <div class="bid-err" id="ieErr"></div>
      <div class="modal-actions"><button class="btn ghost" data-act="modal-close">${t('cancel')}</button><button class="btn gold" data-act="item-save">✓ ${t('save')}</button></div>`, 'wide');
    $('#ieImg').addEventListener('change', e => { const f = e.target.files[0]; if (f) loadImage(f); });
  }
  function readEditForm() {
    const it = UI.editItem;
    document.querySelectorAll('[data-ie]').forEach(el => {
      const path = el.dataset.ie.split('.');
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.dataset.num) v = Number(v);
      if (path.length === 2) { it[path[0]] = it[path[0]] || {}; it[path[0]][path[1]] = v; } else it[path[0]] = v;
    });
    return it;
  }
  function loadImage(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 720, sc = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        readEditForm(); UI.editItem.image = cv.toDataURL('image/jpeg', 0.82);
        const keep = UI.editItem; itemEditModal(keep);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* =================== Settings application =================== */
  function applySettings() {
    const s = S();
    GAA.lang = s.lang;
    GAA.audio.configure({ sfx: s.sfx, music: s.music, sfxVol: Number(s.sfxVol), musicVol: Number(s.musicVol), voice: s.voice, voiceVol: Number(s.voiceVol == null ? 1 : s.voiceVol), voiceDe: s.voiceDe || '', voiceEn: s.voiceEn || '' });
    GAA.fx.setLevel(s.animation); GAA.fx.setSnow(s.snow);
  }
  UI.applySettings = applySettings;
  const HYBRID_KEYS = ['biddingStyle', 'hybridPlan', 'hybridLivePct', 'hybridSequence', 'hybridFirst'];
  function setSetting(key, value) {
    S()[key] = value; GAA.saveSettings(); applySettings();
    if (HYBRID_KEYS.includes(key)) syncRunningHybrid(key);
    if (key === 'rounds') applyRoundsToRunningGame(value);
  }
  /** Settings changed while a game is running: only lots that have not opened yet get the new plan. */
  /** "Number of lots" in the settings while a game is running → change the running game (with validation). */
  function applyRoundsToRunningGame(v) {
    const G = game.get(); if (!G || G.status !== 'playing' || Number(v) === G.lots.length) return;
    const r = game.setTotalLots(v);
    if (r.ok) toast('🔢 ' + t('editLotsDone', { n: r.total }), 'good'); else { toast(r.err, 'bad'); GAA.sfx('error'); }
  }
  function syncRunningHybrid(key) {
    const G = game.get(); if (!G || G.status !== 'playing') return;
    if (key === 'biddingStyle') { game.syncHybrid(); return; }
    if (game.isHybrid()) game.replanHybrid();
  }

  /* =================== Actions =================== */
  const act = {};
  UI.act = act;
  act['modal-close'] = closeModal;
  act['modal-bg'] = () => { if (!UI.bidTeam) closeModal(); };
  act.lang = el => { setSetting('lang', el.dataset.lang); buildLights(); render(); };
  act['lang-toggle'] = () => { setSetting('lang', GAA.lang === 'de' ? 'en' : 'de'); render(); };
  act['toggle-sfx'] = () => { setSetting('sfx', !S().sfx); GAA.sfx('click'); render(); };
  act['toggle-music'] = () => { GAA.audio.unlock(); setSetting('music', !S().music); render(); };
  act.fullscreen = () => {
    try {
      if (!document.fullscreenElement) { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); }
      else if (document.exitFullscreen) document.exitFullscreen();
    } catch (e) { /* not supported */ }
  };
  act.howto = howtoModal;
  act.settings = () => { UI.returnTo = UI.screen; UI.go('settings'); };
  act['settings-back'] = () => UI.go(UI.returnTo && UI.returnTo !== 'settings' ? UI.returnTo : 'menu');
  act['set-tab'] = el => { UI.settingsTab = el.dataset.tab; render(); };
  act['to-menu'] = () => { closeOverlay(); UI.go('menu'); };
  act.continue = () => {
    const G = game.get();
    if (G.status !== 'finished' && !G.introDone && S().introEnabled) { GAA.openFilm({ returnTo: 'auction' }); return; }
    UI.go(G.status === 'finished' ? 'final' : 'auction');
  };
  act['intro-begin'] = () => GAA.Intro.begin();
  act['film-play'] = () => GAA.Film.toggle();
  act['film-back'] = () => GAA.Film.back10();
  act['film-fwd'] = () => GAA.Film.fwd10();
  act['film-replay'] = () => GAA.Film.replay();
  act['film-skip'] = () => GAA.Film.skip();
  act['film-begin'] = () => GAA.Film.begin();
  act['film-lang'] = el => GAA.Film.setLang(el.dataset.lang);
  act['film-sublang'] = el => GAA.Film.setSubLang(el.dataset.lang);
  act['film-subs'] = () => GAA.Film.toggleSubs();
  act['film-subsize'] = el => GAA.Film.setSubSize(el.dataset.size);
  act['film-mute'] = () => GAA.Film.toggleMute();
  act['intro-skip'] = () => GAA.Intro.skip();
  act['intro-replay'] = () => GAA.Intro.replay();
  act['intro-play'] = () => GAA.Intro.togglePlay();
  act['intro-back'] = () => GAA.Intro.back10();
  act['intro-fwd'] = () => GAA.Intro.fwd10();
  act['intro-prevch'] = () => GAA.Intro.prevChapter();
  act['intro-nextch'] = () => GAA.Intro.nextChapter();
  act['intro-chapters'] = () => GAA.Intro.toggleChapters();
  act['intro-chapter'] = el => { GAA.Intro.jumpChapter(el.dataset.t); const c = document.getElementById('iChapters'); if (c) c.hidden = true; };
  act['intro-mute'] = () => GAA.Intro.toggleMute();
  act['intro-cc'] = () => GAA.Intro.toggleSubs();
  act['intro-lang'] = el => GAA.Intro.setLang(el.dataset.lang);
  act['intro-sublang'] = el => GAA.Intro.setSubLang(el.dataset.lang);
  act['intro-submenu'] = () => GAA.Intro.toggleSubMenu();
  act['intro-subsize'] = el => GAA.Intro.setSubSize(el.dataset.size);
  act['intro-open'] = () => { const G = game.get(); if (G && G.status === 'playing') game.setPaused(false); GAA.openFilm({ preview: UI.screen !== 'auction', returnTo: UI.screen === 'settings' ? 'settings' : 'auction' }); };
  act['new-game'] = async () => {
    const G = game.get();
    if (G && G.status === 'playing' && !(await confirmBox(t('confirmNewGame')))) return;
    UI.setupTeams = G ? G.teams.map(tm => ({ name: tm.name, color: tm.color, captain: tm.captain || '' }))
      : ((GAA.B && GAA.B.teams) || []).map((name, i) => ({ name, color: GAA.TEAM_COLORS[i % GAA.TEAM_COLORS.length], captain: '' }));   // teams from party-config.js
    closeOverlay(); UI.go('setup');
  };

  /* setup */
  act['add-team'] = () => {
    const inp = $('#newTeam'); const name = inp.value.trim();
    if (!name) { toast(t('nameEmpty'), 'bad'); inp.focus(); return; }
    if (UI.setupTeams.length >= 10) { toast(t('maxTeams'), 'bad'); return; }
    if (UI.setupTeams.some(tm => tm.name.toLowerCase() === name.toLowerCase())) { toast(t('teamExists'), 'bad'); inp.select(); return; }
    UI.setupTeams.push({ name, color: GAA.TEAM_COLORS.find(c => !UI.setupTeams.some(tm => tm.color === c)) || GAA.TEAM_COLORS[0] });
    GAA.sfx('click'); render(); $('#newTeam').focus();
  };
  act['remove-team'] = async el => { const tm = UI.setupTeams[+el.dataset.i]; if (await confirmBox(t('confirmRemoveTeam', { name: tm.name }))) { UI.setupTeams.splice(+el.dataset.i, 1); render(); } };
  act['team-color'] = el => { const tm = UI.setupTeams[+el.dataset.i]; const c = GAA.TEAM_COLORS; tm.color = c[(c.indexOf(tm.color) + 1) % c.length]; render(); };
  act.suggest = () => {
    const pool = t('teamSuggestions').filter(n => !UI.setupTeams.some(tm => tm.name === n));
    while (UI.setupTeams.length < 4 && pool.length) { const n = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; UI.setupTeams.push({ name: n, color: GAA.TEAM_COLORS.find(c => !UI.setupTeams.some(tm => tm.color === c)) }); }
    render();
  };
  act['start-game'] = () => {
    const teams = UI.setupTeams.filter(tm => tm.name.trim());
    if (teams.length < 2) { toast(t('minTeams'), 'bad'); return; }
    const names = teams.map(tm => tm.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) { toast(t('teamExists'), 'bad'); return; }
    game.newGame(teams.map(tm => ({ name: tm.name.trim(), color: tm.color, captain: (tm.captain || '').trim() })));
    if (!game.get().lots.length) { toast(t('notEnoughItems'), 'bad'); return; }
    UI.revealed = {}; UI.unveiled = {}; UI.legendDone = {}; UI.curtain = {}; UI.awardRevealed = false; UI.showHistory = false;
    if (S().autoFullscreen && !document.fullscreenElement) act.fullscreen();
    if (S().introEnabled) { GAA.openFilm({ returnTo: 'auction' }); return; }
    game.get().introDone = true; game.save();
    GAA.sfx('fanfare'); UI.go('auction');
  };

  act['voice-test'] = el => {
    const lang = el.dataset.lang, keep = GAA.lang; GAA.lang = lang;
    const line = GAA.sp('spBid', { team: 'Hammer Time', amount: GAA.spokenAmount(150000, lang) });
    GAA.lang = keep; GAA.speech.say(line, { prio: 2, key: 'test', force: true, lang });
  };

  /* edit total lots (mid-game) */
  act['edit-lots'] = () => {
    const G = game.get(); if (!G || G.status !== 'playing') return;
    const r = game.totalLotsRange(); if (!r) return;
    // never let the clock run while the host is re-planning: pause the timer, resume it when the dialog closes
    UI.lotsTimerWasRunning = !!(G.biddingOpen && G.timer && G.timer.running);
    if (UI.lotsTimerWasRunning) { G.timer.running = false; game.save(); }
    const row = (k, v, id) => `<div class="le-row"><span>${k}</span><b${id ? ` id="${id}"` : ''}>${v}</b></div>`;
    const p0 = game.previewTotalLots(G.lots.length);
    modal(`<h3>🔢 ${t('editLots')}</h3>
      ${r.locked ? `<div class="bid-err show">${esc(t('errLotsFinaleStarted'))}</div><div class="modal-actions"><button class="btn gold" data-act="lots-close">OK</button></div>` : `
      <div class="le-grid">
        ${row(t('leCurrent'), `${G.current + 1}${G.biddingOpen ? ' · ' + t('leRunning') : ''}`)}
        ${row(t('leCompleted'), G.results.length)}
        ${row(t('leOriginal'), G.originalTotal || G.lots.length)}
        ${row(t('leTotal'), G.lots.length)}
      </div>
      <label class="le-label">${t('leNew')}</label>
      <div class="lots-edit"><button class="btn outline" id="elMinus" aria-label="−1">−</button><input id="elInput" type="number" inputmode="numeric" min="${r.min}" max="${r.max}" value="${G.lots.length}"><button class="btn outline" id="elPlus" aria-label="+1">+</button></div>
      <div class="lots-presets">${[9, 10, 12, 15, 18, 20].map(n => `<button class="chip-btn ${n < r.min || n > r.max ? 'dis' : ''}" data-n="${n}">${n}</button>`).join('')}</div>
      <div class="le-grid preview">
        ${row(t('leRemaining'), p0.remaining, 'elRem')}
        ${row('🏆 ' + t('leFinaleAt'), t('lotN', { n: p0.finaleAt }), 'elFin')}
        ${row('✦ ' + t('leMystery'), p0.mysteryLeft, 'elMys')}
      </div>
      <p class="hint">${esc(t('editLotsRange', { min: r.min, max: r.max }))}${G.biddingOpen ? ' · ⏸ ' + esc(t('leTimerPaused')) : ''}</p>
      <div class="bid-err" id="elErr"></div>
      <div class="modal-actions"><button class="btn ghost" data-act="lots-close">${t('cancel')}</button><button class="btn gold" id="elGo">✓ ${t('leApply')}</button></div>`}`, 'small');
    if (r.locked) return;
    const inp = $('#elInput');
    const upd = () => {
      const p = game.previewTotalLots(inp.value), e = $('#elErr');
      $('#elRem').textContent = p.ok ? p.remaining : '–'; $('#elFin').textContent = p.ok ? t('lotN', { n: p.finaleAt }) : '–'; $('#elMys').textContent = p.ok ? p.mysteryLeft : '–';
      e.textContent = p.ok ? '' : (Number(inp.value) < r.min ? t('errLotsMin', { n: r.min }) : t('errLotsMax', { n: r.max })); e.classList.toggle('show', !p.ok);
    };
    const setV = v => { inp.value = v; upd(); };
    $('#elMinus').onclick = () => setV(Math.max(1, Number(inp.value || G.lots.length) - 1));
    $('#elPlus').onclick = () => setV(Number(inp.value || G.lots.length) + 1);
    inp.addEventListener('input', upd);
    document.querySelectorAll('.lots-presets [data-n]').forEach(b => { b.onclick = () => setV(b.dataset.n); });
    const go = () => {
      const res = game.setTotalLots(inp.value);
      if (!res.ok) { $('#elErr').textContent = res.err; $('#elErr').classList.add('show'); GAA.sfx('error'); return; }
      act['lots-close'](); toast(res.changed ? '🔢 ' + t('editLotsDone', { n: res.total }) : t('editLotsSame', { n: res.total }), 'good'); render();
    };
    $('#elGo').onclick = go; inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  };
  act['lots-close'] = () => {
    closeModal();
    const G = game.get();
    if (UI.lotsTimerWasRunning && G && G.biddingOpen && !G.paused) { G.timer.running = true; lastTs = performance.now(); game.save(); }
    UI.lotsTimerWasRunning = false; render();
  };


  /* hybrid mode */
  act['set-style'] = el => { setSetting('biddingStyle', el.dataset.style); render(); };
  act['hy-manual'] = () => { setSetting('hybridPlan', 'manual'); render(); };
  act['hy-first'] = el => { setSetting('hybridFirst', el.dataset.style); render(); };
  act['hy-pct'] = el => { setSetting('hybridLivePct', Number(el.dataset.pct)); render(); };
  const preset5050 = seq => {
    Object.assign(S(), { biddingStyle: 'hybrid', hybridPlan: 'auto', hybridLivePct: 50, hybridSequence: seq }); GAA.saveSettings();
    syncRunningHybrid('biddingStyle'); syncRunningHybrid('hybridPlan');
    toast('⚖ ' + t('hybridPreset5050'), 'good'); render();
  };
  act['hy-5050'] = () => preset5050('balanced');
  act['hy-5050h'] = () => preset5050('halves');
  act['next-style'] = el => {
    const G = game.get(); if (!G) return;
    const i = game.upcomingIndex();
    if (game.setNextStyle(el.dataset.style)) { GAA.sfx('click'); toast(styleIcon(el.dataset.style) + ' ' + t('modeSetToast', { n: i + 1, mode: styleName(el.dataset.style, true) })); }
    else toast(t('modeLockedToast'));
    render();
  };

  /* auction flow */
  act.open = () => {
    const G = game.get(); if (!G || G.phase !== 'intro') return;
    UI.drafts = {}; UI.revealLock = false;
    if (UI.transOn) { UI.transFinish(); return; }
    // hybrid: short title card when the format differs from the previous auction (or on the first one)
    if (game.isHybrid() && S().hybridTransition !== false && !UI.transSkipOnce) {
      const st = game.styleOf(G.current), prev = G.current > 0 ? game.styleOf(G.current - 1) : null;
      if (st !== prev) { GAA.stopSpeech(); modeTransition(st, () => { UI.transSkipOnce = true; try { act.open(); } finally { UI.transSkipOnce = false; } }); return; }
    }
    GAA.stopSpeech(); game.openBidding();
    GAA.sfx('open');
    if (S().auctioneerMode) { if (G.lotStyle === 'live') call('callStart', eur(game.startingBid())); else call('callOpen'); G.calls = { start: 1 }; }
    render();
  };
  act['start-tie'] = () => { const G = game.get(); if (!G || G.phase !== 'tiebreak' || G.biddingOpen) return; game.openBidding(); GAA.sfx('refWhistle'); render(); };
  act.close = () => {
    const G = game.get(); if (!G || !G.biddingOpen) return;
    const live = G.lotStyle === 'live' && G.phase === 'bidding';
    if ($('#modal').classList.contains('open')) closeModal();
    game.closeBidding();
    if (live) { render(); act.resolve(); return; }
    GAA.sfx('gavel');
    if (S().auctioneerMode) call('callClosed');
    render();
  };
  act['call-sold'] = () => { act.close(); };
  act['dual-open'] = () => { if (GAA.Dual) GAA.Dual.open(); };
  /* dual-screen: one protected step – lock all sealed bids and reveal them (never twice) */
  act['reveal-all'] = () => {
    const G = game.get(); if (!G || !G.biddingOpen || UI.revealLock) return;
    const r = UI.readyInfo(); if (!r || !r.all) { toast(LL('Noch nicht alle Teams sind bereit.', 'Not every team is ready yet.'), 'bad'); return; }
    UI.revealLock = true; UI.drafts = {};
    act.close();
    setTimeout(() => { act.resolve(); UI.revealLock = false; }, 900);
  };
  act.call = el => {
    const G = game.get(); const k = el.dataset.call; let extra = '';
    if (G.lotStyle === 'live' && G.phase === 'bidding') { const cur = game.currentLive(); extra = k === 'callStart' ? eur(game.startingBid()) : cur ? esc(game.team(cur.teamId).name) + ' · ' + eur(cur.amount) : ''; }
    if (G.calls) G.calls[{ callHigher: 'higher', callOnce: 'once', callTwice: 'twice', callStart: 'start' }[k]] = 1;
    call(k, extra);
  };
  act.resolve = () => {
    const G = game.get(); if (!G || !['closed', 'tiebreakClosed'].includes(G.phase)) return;
    const r = game.resolve();
    if (r === 'sold') {
      const res = game.resultFor(G.current), tm = game.team(res.winnerId);
      GAA.sfx(res.style === 'live' ? 'hammer3' : 'hammer');
      announce(`<div class="ann-gavel">🔨</div><div class="ann-text">${esc(S().auctioneerMode ? t('callSold') : t('sold'))}</div><div class="ann-team" style="--tc:${tm.color}">${esc(tm.name)}</div><div class="ann-sub">${eur(res.price)}</div>`, 'winner', 3200);
      say(GAA.sp('spSold', { team: tm.name, amount: spAmt(res.price) }), 1, 'sold');
      GAA.fx.confetti(0.35, [tm.color, '#e8c35a', '#fff']);
    } else if (r === 'unsold') {
      GAA.sfx('error');
      announce(`<div class="ann-text">${esc(t('callNoSale'))}</div>`, 'nosale', 1600);
      const showUnsold = () => { if (game.get().phase === 'unsold' && UI.screen === 'auction') { UI.revealed[G.current] = true; showReveal(true); } };
      if (G.lots[G.current].finale) UI.afterLegend = showUnsold; else setTimeout(showUnsold, 1300);
    } else if (r === 'tie') {
      GAA.sfx('refWhistle');
      announce(`<div class="ann-text">⚖ ${esc(t('tieTitle'))}</div><div class="ann-sub">${esc(G.tie.teams.map(id => game.team(id).name).join(' & '))}</div>`, 'tie', 2400);
    }
    render();
  };
  act.coin = () => {
    const G = game.get(); const w = game.coinToss(); if (!w) return;
    GAA.sfx('coin'); const tm = game.team(w);
    announce(`<div class="ann-gavel">🪙</div><div class="ann-text">${esc(t('coinWinner', { team: tm.name }))}</div>`, 'winner', 2600);
    setTimeout(() => GAA.sfx('sold'), 600);
    render(); void G;
  };
  act.reveal = () => {
    const G = game.get(); if (!G || G.phase !== 'sold') return;
    // legendary finale: the identity reveal always comes first, the valuation right after it
    if (G.lots[G.current].finale && !(UI.legendDone || {})[G.current]) {
      UI.afterLegend = () => act.reveal();
      if (!UI.legendOn) legendSequence(G.current);
      return;
    }
    if (!game.revealValue()) return;
    UI.revealed[G.current] = true; render(); showReveal(true);
  };
  act['show-reveal'] = () => showReveal(false);
  act['close-overlay'] = closeOverlay;
  act.next = () => {
    const G = game.get(); if (!G || !['revealed', 'unsold'].includes(G.phase)) return;
    closeOverlay(); GAA.stopSpeech();
    const r = game.next();
    if (r === 'finished') {
      if (S().outroEnabled !== false && GAA.Outro) { GAA.openFilm({ mode: 'outro' }); return; }  // cinematic championship outro → final standings
      GAA.sfx('victory'); UI.go('final'); setTimeout(() => GAA.fx.confetti(1.4), 300);
      const top = game.standings(true)[0]; if (top) setTimeout(() => say(GAA.sp('spChampion', { team: top.team.name }), 3, 'champion'), 1500);
      return;
    }
    GAA.sfx('whoosh'); render();
    if (game.lotsUntilFinale() === 1) setTimeout(() => say(GAA.sp('spFinaleSoon'), 6, 'finaleSoon'), 900);
  };
  act.finale = act.next;
  act.primary = () => { const G = game.get(); const p = G && primaryFor(G); if (p && act[p[0]]) act[p[0]](); };
  act['timer-toggle'] = () => { const G = game.get(); if (!G.biddingOpen) return; if (G.timer.remaining <= 0) G.timer.remaining = Number(S().timer) || 60; G.timer.running = !G.timer.running; game.save(); render(); };
  act['timer-add'] = el => { const G = game.get(); if (!G.biddingOpen) return; G.timer.remaining = Math.max(0, G.timer.remaining + Number(el.dataset.sec)); if (G.timer.remaining > 0 && Number(el.dataset.sec) > 0) G.timer.running = true; game.save(); updateTimerDOM(); render(); };
  act['timer-reset'] = () => { const G = game.get(); if (!G.biddingOpen) return; G.timer.remaining = Number(S().timer) || 60; G.calls = {}; game.save(); render(); };
  act['team-bid'] = el => {
    const G = game.get(); if (!G || !G.biddingOpen) return;
    const id = el.dataset.id;
    if (G.phase === 'tiebreak' && !G.tie.teams.includes(id)) { toast(t('errNotTie'), 'bad'); return; }
    if ((G.lotStyle === 'live') && G.phase === 'bidding') {
      const r = game.liveBid(id, nextLiveAmount());
      if (!r.ok) { toast(r.err, 'bad'); GAA.sfx('error'); return; }
      afterLiveBid(); return;
    }
    openBidModal(id);
  };
  act['live-inc'] = el => { UI.liveInc = Number(el.dataset.inc); render(); };
  act['live-custom'] = liveCustomModal;
  act['live-undo'] = () => { if (game.undoLiveBid()) { GAA.sfx('click'); render(); } };
  act['bid-submit'] = () => { const i = $('#bidInput'); if (i) submitBid(i.value); };
  act['bid-pass'] = () => submitBid('pass');
  act['bid-draft'] = () => {
    const i = $('#bidInput'), v = i ? game.parseAmount(i.value) : null, c = game.cash(UI.bidTeam);
    if (!v || v <= 0) { $('#bidErr').textContent = LL('Ungültiger Betrag', 'Invalid amount'); return; }
    if (v > c) { $('#bidErr').textContent = LL('Über dem verfügbaren Budget', 'Above the available budget') + ' (' + eur(c) + ')'; return; }
    UI.drafts[UI.bidTeam] = v; closeModal(); render();
  };
  act['bid-clear'] = () => { game.clearSealedBid(UI.bidTeam); delete UI.drafts[UI.bidTeam]; closeModal(); render(); };
  act['bid-quick'] = el => { const i = $('#bidInput'); const cur = game.parseAmount(i.value) || 0; i.value = String(cur + Number(el.dataset.add)); i.focus(); };
  act['bid-allin'] = () => { const i = $('#bidInput'); i.value = String(game.cash(UI.bidTeam)); i.focus(); };
  act['bid-toggle-mask'] = () => { const i = $('#bidInput'); i.classList.toggle('masked'); $('#maskBtn').textContent = i.classList.contains('masked') ? '👁 ' + t('showInput') : '🙈 ' + t('hideInput'); i.focus(); };
  /* ---------- Christmas easter eggs ---------- */
  UI.eggClicks = 0;
  function hareRun() {
    const h = document.createElement('div'); h.className = 'egg-hare'; h.innerHTML = `<img src="${GAA.clubLogo(true)}" alt="">`;
    document.body.appendChild(h); setTimeout(() => h.remove(), 4200);
  }
  act['egg-logo'] = () => {
    UI.eggClicks++; clearTimeout(UI.eggT); UI.eggT = setTimeout(() => { UI.eggClicks = 0; }, 1800);
    if (UI.eggClicks >= 5) { UI.eggClicks = 0; hareRun(); GAA.fx.confetti(0.8, ['#FCE003', '#17287F', '#ffffff']); GAA.sfx('whistle'); toast('🐇 ' + t('eggHare')); }
  };
  UI.eggKeys = '';
  UI.eggKey = function (k) {
    UI.eggKeys = (UI.eggKeys + k).slice(-4);
    if (GAA.B && GAA.B.founded && UI.eggKeys === GAA.B.founded) { UI.eggKeys = ''; GAA.sfx('horn'); GAA.fx.confetti(1, ['#FCE003', '#17287F', '#ffffff']); toast('🎄 ' + t('egg1928')); }
  };
  act.undo = async () => {
    if (!game.canUndo()) { toast(t('nothingToUndo')); return; }
    if (!(await confirmBox(t('confirmUndo', { name: game.lastUndoName() })))) return;
    const idx = game.get().current;
    game.undoLast(); closeOverlay();
    const G = game.get(); delete UI.revealed[G.current]; delete UI.unveiled[G.current]; delete UI.unveiled[idx]; delete UI.curtain[G.current];
    if (UI.screen !== 'auction') UI.go('auction'); else render();
    toast('🟨 ' + (GAA.lang === 'de' ? GAA.BANTER.undo.de : GAA.BANTER.undo.en));
    toast(t('undone'), 'good');
  };
  act.pause = () => { const G = game.get(); if (!G) return; game.setPaused(!G.paused); if (G.paused) { clearAuto(); GAA.stopSpeech(); } lastTs = performance.now(); render(); };
  act.standings = standingsModal;
  act.exit = async () => { if (await confirmBox(t('confirmExit'))) { game.save(); closeOverlay(); UI.go('menu'); } };
  act['hide-controls'] = () => { UI.hideControls = !UI.hideControls; render(); };
  act['read-aloud'] = () => { const G = game.get(); GAA.speech.say(scriptText(G, game.lot()).join(' '), { prio: 6, key: 'script', force: true }); };
  act['stop-read'] = () => GAA.stopSpeech();

  /* final & awards */
  act.awards = () => { const G = game.get(); G.awardStep = 0; game.save(); UI.awardRevealed = false; GAA.sfx('whistle'); UI.go('awards'); };
  act['awards-restart'] = act.awards;
  act['award-reveal'] = () => {
    UI.awardRevealed = true; GAA.sfx('drumroll', 1.2);
    render();
    const card = $('.award-card'); if (card) card.classList.add('drum');
    setTimeout(() => { GAA.sfx('fanfare'); GAA.fx.confetti(0.9); const a = game.awards()[game.get().awardStep]; if (a && a.teamNames) GAA.say(t('aw_' + a.id + '_name') + ': ' + a.teamNames); }, 1200);
  };
  act['award-next'] = () => { const G = game.get(); G.awardStep = (G.awardStep || 0) + 1; game.save(); UI.awardRevealed = false; GAA.sfx('whoosh'); render(); if (G.awardStep >= 7) { GAA.sfx('profit'); GAA.fx.confetti(1.5); } };
  act['final-board'] = () => UI.go('final');
  act['replay-ceremony'] = () => { if (GAA.Outro) GAA.openFilm({ mode: 'outro' }); };
  act['view-awards'] = () => { const e = $('#fAwards'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  act['view-stats'] = () => { const e = $('#fStats'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  act['toggle-history'] = () => { UI.showHistory = !UI.showHistory; render(); };

  /* settings: catalogue */
  act['item-toggle'] = el => { const it = GAA.catalog.find(i => i.id === el.dataset.id); if (!it) return; it[el.dataset.field] = el.checked; GAA.saveCatalog(); if (UI.settingsTab === 'items') render(); };
  act['item-add'] = () => itemEditModal(GAA.newItemTemplate());
  act['item-edit'] = el => { const it = GAA.catalog.find(i => i.id === el.dataset.id); if (it) itemEditModal(it); };
  act['item-del'] = async el => { const it = GAA.catalog.find(i => i.id === el.dataset.id); if (it && await confirmBox(t('confirmDeleteItem', { name: tr(it.name) }))) { GAA.catalog = GAA.catalog.filter(i => i !== it); GAA.saveCatalog(); render(); } };
  act['item-img-remove'] = () => { readEditForm(); UI.editItem.image = null; itemEditModal(UI.editItem); };
  act['item-save'] = () => {
    const it = readEditForm();
    if (!it.name.de.trim() && !it.name.en.trim()) { $('#ieErr').textContent = t('itemNameRequired'); return; }
    if (!(it.estimate >= 0) || !(it.actual >= 0)) { $('#ieErr').textContent = t('valuesRequired'); return; }
    ['name', 'origin', 'age', 'desc', 'history', 'fact', 'verdict'].forEach(k => { if (!it[k].de) it[k].de = it[k].en; if (!it[k].en) it[k].en = it[k].de; });
    const i = GAA.catalog.findIndex(x => x.id === it.id);
    if (i >= 0) GAA.catalog[i] = it; else GAA.catalog.push(it);
    if (GAA.saveCatalog()) toast(t('itemSaved'), 'good');
    closeModal(); render();
  };
  act['item-filter'] = el => { UI.itemFilter = el.dataset.f; render(); };
  act['order-move'] = el => {
    const s = S(), pool = game.pool();
    let ids = s.manualOrder.filter(id => pool.some(i => i.id === id)).concat(pool.filter(i => !s.manualOrder.includes(i.id)).map(i => i.id));
    const k = ids.indexOf(el.dataset.id), d = Number(el.dataset.dir), j = k + d;
    if (k < 0 || j < 0 || j >= ids.length) return;
    [ids[k], ids[j]] = [ids[j], ids[k]]; s.manualOrder = ids; GAA.saveSettings(); render();
  };
  act['order-reset'] = () => { S().manualOrder = game.mixedOrder(S(), GAA.catalog).map(i => i.id); GAA.saveSettings(); render(); };
  act['order-preview'] = () => render();
  act['catalog-reset'] = async () => { if (await confirmBox(t('confirmResetCatalog'))) { GAA.resetCatalog(); render(); toast(t('savedOk'), 'good'); } };
  act.export = () => {
    const blob = new Blob([game.exportAll()], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'antique-auction-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  act['reset-all'] = async () => { if (await confirmBox(t('confirmResetAll'))) { game.resetEverything(); applySettings(); UI.setupTeams = []; UI.go('menu'); } };

  /* =================== Event wiring =================== */
  UI.wire = function () {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      if (AUD() && el.dataset.act !== 'fullscreen') return;   // read-only projector window
      if (el.tagName === 'INPUT' && el.type === 'checkbox') return; // handled on change
      if (el.closest('form') && el.tagName === 'BUTTON') e.preventDefault();
      const fn = act[el.dataset.act]; if (fn) { GAA.audio.unlock(); fn(el, e); }
    });
    document.addEventListener('change', e => {
      const el = e.target;
      if (el.matches('input[type=checkbox][data-act]')) { const fn = act[el.dataset.act]; if (fn) fn(el, e); return; }
      if (el.matches('[data-act-change="import"]')) {
        const f = el.files[0]; if (!f) return;
        f.text().then(txt => { try { game.importAll(txt); applySettings(); toast(t('importOk'), 'good'); render(); } catch (err) { toast(t('importFail'), 'bad'); } });
        return;
      }
      if (el.matches('[data-set]')) {
        let v = el.dataset.type === 'bool' ? el.checked : el.value;
        if (el.dataset.type === 'num') { v = Number(v); const mn = Number(el.min), mx = Number(el.max); if (!isFinite(v)) v = GAA.DEFAULT_SETTINGS[el.dataset.set]; if (el.min !== '' && v < mn) v = mn; if (el.max !== '' && v > mx) v = mx; el.value = v; }
        setSetting(el.dataset.set, v);
        if (['lang', 'lights', 'orderMode', 'footballEnabled', 'traditionalEnabled', 'footballCount', 'footballFrequency', 'rounds', 'randomize', 'mysteryEnabled', 'mysteryCount', 'imageQuality', 'biddingStyle', 'hybridPlan', 'hybridLivePct', 'hybridSequence', 'hybridFirst', 'dualScreen'].includes(el.dataset.set)) setTimeout(render, 0); // after the input's own blur/change handling
        return;
      }
      if (el.matches('[data-ie="art"]')) { readEditForm(); const p = $('#iePreview'); if (p) p.innerHTML = artHTML(Object.assign({}, UI.editItem, { image: UI.editItem.image }), false); }
      if (el.matches('[data-rename]')) {
        const tm = game.team(el.dataset.rename); const v = el.value.trim();
        if (v && !game.get().teams.some(x => x !== tm && x.name.toLowerCase() === v.toLowerCase())) { tm.name = v; game.save(); render(); } else el.value = tm.name;
      }
    });
    document.addEventListener('input', e => {
      const el = e.target;
      if (el.matches('[data-team-name]')) UI.setupTeams[+el.dataset.teamName].name = el.value;
      if (el.matches('[data-team-captain]')) UI.setupTeams[+el.dataset.teamCaptain].captain = el.value;
    });
    document.addEventListener('keydown', e => {
      if (AUD()) { if (e.key.toLowerCase() === 'f') act.fullscreen(); return; }
      if (e.target.closest('input,textarea,select')) { if (e.key === 'Enter' && e.target.id === 'newTeam') { e.preventDefault(); act['add-team'](); } return; }
      const modalOpen = $('#modal').classList.contains('open');
      if (e.key === 'Escape') { if (modalOpen && !UI.bidTeam) closeModal(); else if ($('#overlay').classList.contains('open')) closeOverlay(); return; }
      if (modalOpen) return;
      if (UI.transOn) { e.preventDefault(); UI.transFinish(); return; }
      if (UI.legendOn) { e.preventDefault(); UI.legendFinish(); return; }
      if (/^[0-9]$/.test(e.key)) UI.eggKey(e.key);
      const k = e.key.toLowerCase();
      if (UI.screen === 'intro') { GAA.Intro.key(e); return; }
      if (UI.screen === 'film') { GAA.Film.key(e); return; }
      if (k === 'f') act.fullscreen();
      else if (k === 'm') act['toggle-music']();
      else if (UI.screen === 'auction') {
        if (e.code === 'Space') { e.preventDefault(); const G = game.get(); if (G.paused) act.pause(); else act.primary(); }
        else if (k === 'h') act['hide-controls']();
        else if (k === 'p') act.pause();
        else if (k === 'l') act.standings();
      } else if (UI.screen === 'awards' && e.code === 'Space') { e.preventDefault(); UI.awardRevealed ? act['award-next']() : (game.get().awardStep < 7 ? act['award-reveal']() : null); }
    });
    document.addEventListener('fullscreenchange', () => document.body.classList.toggle('is-fs', !!document.fullscreenElement));
    addEventListener('resize', () => { clearTimeout(UI.rsT); UI.rsT = setTimeout(buildLights, 200); });
    setInterval(timerLoop, 200);
  };
})();
