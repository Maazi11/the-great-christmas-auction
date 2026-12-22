/* =========================================================
   dual.js – Dual-Screen Presentation Mode (v11)
   Laptop  = private host dashboard (index.html)          → role 'host'
   Beamer  = read-only audience display (index.html?audience=1) → role 'audience'

   Privacy by design: the audience window never loads the saved game. It only ever receives a
   SANITISED copy of the state (sealed-bid amounts, drafts and not-yet-revealed values are removed
   before the message leaves the host), so there is nothing to "un-hide" with CSS or dev tools.
   One authoritative state and clock: the host's. Sound plays once – in the audience window.
   Transport: window.open + postMessage (works from file://, no server). BroadcastChannel is used
   additionally where the browser allows it (same-origin http); messages are de-duplicated.
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA;
  const AUD = /[?&]audience=1/.test(location.search);
  const D = { connected: false, win: null, lastSeen: 0, seq: 0, lastSeq: -1, warned: false };
  Object.defineProperty(D, 'role', { get: () => (AUD ? 'audience' : (GAA.settings && GAA.settings.dualScreen ? 'host' : null)) });
  GAA.Dual = D;
  const L = (de, en) => (GAA.B ? GAA.B.tx(GAA.lang === 'en' ? en : de, GAA.lang) : (GAA.lang === 'en' ? en : de));
  const clone = o => JSON.parse(JSON.stringify(o));
  let bc = null; try { bc = new BroadcastChannel('gaa-dual-2026'); } catch (e) { bc = null; }

  /* ------------------------------------------------------------------ sanitising */
  const HIDDEN_ITEM_KEYS = ['actual', 'verdict', 'valueClass', 'imagePrompt'];
  /** Public copy of the game state: what the projector may know. */
  D.publicState = function (G) {
    if (!G) return null;
    const P = clone(G);
    const revealedIdx = new Set((P.results || []).filter(r => r.revealed).map(r => r.lotIndex));
    // sealed bids: only "submitted" (1) / "passed" (0) – never the amount
    const pub = {}; Object.keys(P.bids || {}).forEach(id => { pub[id] = P.bids[id] > 0 ? 1 : 0; }); P.bids = pub;
    // all bids of the current lot become public only with the result (phase 'sold' and later)
    if (!['sold', 'revealed', 'unsold'].includes(P.phase)) P.allBids = {};
    if (P.tie && P.tie.bids) delete P.tie.bids;
    // hidden values of every lot that has not been valued yet
    const soldIdx = new Set((P.results || []).map(r => r.lotIndex));
    (P.lots || []).forEach((lot, i) => {
      if (!lot || !lot.item) return;
      if (!revealedIdx.has(i)) HIDDEN_ITEM_KEYS.forEach(k => { delete lot.item[k]; });
      // upcoming lots: the projector needs nothing but the type (keeps the legendary finale a real secret)
      if (i > P.current) { lot.item = { id: 'upcoming-' + i, collection: lot.item.collection, finale: !!lot.item.finale, mystery: !!lot.item.mystery, art: 'unknown', name: { de: '?', en: '?' } }; return; }
      // a mystery lot keeps its identity hidden until it is sold – only the clue data stays
      if (lot.mystery && !soldIdx.has(i)) { ['name', 'desc', 'history', 'fact', 'img', 'image', 'legend', 'appearance', 'code', 'prov'].forEach(k => { delete lot.item[k]; }); lot.item.id = 'mystery-' + i; lot.item.name = { de: '?', en: '?' }; }
    });
    (P.results || []).forEach(r => {
      if (!r.revealed) { r.actual = null; if (r.item) HIDDEN_ITEM_KEYS.forEach(k => { delete r.item[k]; }); }
      if (r.tie && r.tie.bids) delete r.tie.bids;
    });
    delete P.undo; delete P.history; delete P.snapshots;
    return P;
  };
  const PUBLIC_SCREENS = ['auction', 'final', 'awards', 'film', 'intro'];

  /* ------------------------------------------------------------------ transport */
  D.epoch = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  function send(msg) {
    msg.seq = ++D.seq; msg.from = AUD ? 'aud' : 'host'; msg.epoch = D.epoch;
    if (AUD) { try { if (window.opener && !window.opener.closed) window.opener.postMessage(msg, '*'); } catch (e) {} }
    else if (D.win && !D.win.closed) { try { D.win.postMessage(msg, '*'); } catch (e) {} }
    if (bc) { try { bc.postMessage(msg); } catch (e) {} }
  }
  function onMsg(m, source) {
    if (!m || typeof m !== 'object' || !m.type || !m.from) return;
    if (AUD && m.from !== 'host') return; if (!AUD && m.from !== 'aud') return;
    if (m.seq != null && m.epoch === D.peerEpoch && m.seq <= D.lastSeq && m.type !== 'hello') return;   // duplicate (postMessage + BroadcastChannel)
    if (m.epoch !== D.peerEpoch) { D.peerEpoch = m.epoch; D.lastSeq = -1; }
    if (m.seq != null) D.lastSeq = Math.max(D.lastSeq, m.seq);
    if (AUD) audienceMsg(m); else hostMsg(m, source);
  }
  window.addEventListener('message', e => onMsg(e.data, e.source));
  if (bc) bc.onmessage = e => onMsg(e.data, null);

  /* ================================================================== HOST */
  function hostOn() { return !AUD && GAA.settings.dualScreen; }
  D.open = function () {
    if (AUD) return;
    if (D.win && !D.win.closed) { try { D.win.focus(); } catch (e) {} D.flush(true); return; }
    const url = location.href.split('#')[0].split('?')[0] + '?audience=1';
    const w = window.open(url, 'gaa_audience', 'popup=yes,width=1280,height=720');
    if (!w) { GAA.UI && GAA.UI.render(); toastHost(L('Das Fenster wurde vom Browser blockiert – bitte Pop-ups für diese Datei erlauben.', 'The browser blocked the window – please allow pop-ups for this file.'), 'bad'); return; }
    D.win = w; D.warned = false;
    toastHost(L('Publikumsanzeige geöffnet – Fenster auf den Beamer ziehen und mit F in den Vollbildmodus schalten.', 'Audience display opened – drag the window to the projector and press F for full screen.'), 'good');
  };
  function toastHost(msg, kind) {
    let el = document.getElementById('dualToast');
    if (!el) { el = document.createElement('div'); el.id = 'dualToast'; el.className = 'dual-toast'; document.body.appendChild(el); }
    el.className = 'dual-toast show ' + (kind || ''); el.textContent = msg;
    clearTimeout(D.tt); D.tt = setTimeout(() => el.classList.remove('show'), 5200);
  }
  function setConnected(on) {
    if (on === D.connected) return;
    D.connected = on;
    if (!on && hostOn() && !D.warned) { D.warned = true; toastHost(L('⚠ Publikumsanzeige getrennt – über „📽 Publikumsanzeige öffnen“ wieder verbinden. Das Spiel läuft weiter.', '⚠ Audience display disconnected – reconnect via “📽 Open Audience Display”. The game continues.'), 'bad'); }
    if (on) { D.warned = false; toastHost(L('📽 Publikumsanzeige verbunden.', '📽 Audience display connected.'), 'good'); }
    pill();
    if (GAA.UI && GAA.UI.screen === 'auction') GAA.UI.render();
  }
  function pill() {
    let el = document.getElementById('dualPill');
    if (!hostOn()) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'dualPill'; el.className = 'dual-pill'; el.dataset.act = 'dual-open'; document.body.appendChild(el); }
    el.classList.toggle('on', D.connected);
    el.textContent = D.connected ? '📽 ' + L('Beamer verbunden', 'Projector connected') : '📽 ' + L('Beamer getrennt – öffnen', 'Projector disconnected – open');
  }
  function hostMsg(m, source) {
    if (source && (!D.win || D.win.closed || D.win !== source)) D.win = source;     // re-adopt after a host reload / audience refresh
    D.lastSeen = Date.now();
    if (m.type === 'hello') {
      setConnected(true); D.flush(true); D.filmEvent('state');
      // a refreshed projector gets the open valuation card back
      const G = GAA.game.get();
      if (G && document.querySelector('#overlay.open .reveal-ov') && ['revealed', 'unsold'].includes(G.phase)) send({ type: 'fx', name: 'showReveal', args: [false] });
    }
    else if (m.type === 'ping') setConnected(true);
    else if (m.type === 'bye') setConnected(false);
  }
  let flushT = null, lastJson = '';
  D.flush = function (force) {
    if (!hostOn()) return;
    clearTimeout(flushT); flushT = null;
    const G = GAA.game.get();
    const msg = { type: 'state', screen: GAA.UI.screen, lang: GAA.lang, settings: publicSettings(), snap: D.publicState(G),
      overlay: !!document.querySelector('#overlay.open'), ready: GAA.UI.readyInfo ? GAA.UI.readyInfo() : null };
    const js = JSON.stringify(msg);
    if (!force && js === lastJson) return;
    lastJson = js; send(msg);
  };
  function publicSettings() {
    const S = Object.assign({}, GAA.settings);
    delete S.manualOrder; delete S.voiceDe; delete S.voiceEn;
    return S;
  }
  D.afterRender = function () {
    if (AUD) return;
    pill();
    if (!hostOn()) return;
    clearTimeout(flushT); flushT = setTimeout(() => D.flush(false), 40);
  };
  D.timer = function () {
    if (!hostOn()) return;
    const G = GAA.game.get(); if (!G) return;
    send({ type: 'timer', rem: G.timer.remaining, running: G.timer.running, open: G.biddingOpen });
  };
  D.fx = function (name, args) {
    if (!hostOn()) return;
    D.flush(false);
    send({ type: 'fx', name, args: clone(args || []) });
  };
  D.filmEvent = function (kind) {
    if (AUD || !hostOn() || !GAA.Film) return;
    const F = GAA.Film, st = F.state && F.state();
    if (!st) return;
    send({ type: 'film', kind, st: { mode: st.mode, t: st.t, playing: st.playing, lang: st.lang, subLang: st.subLang, subs: st.subs, subSize: st.subSize, vol: st.vol, muted: st.muted, ended: st.ended },
      open: { mode: F.mode, preview: F.preview, returnTo: F.returnTo } });
  };
  /** host: sound is played by the audience window only (no double audio in the room) */
  D.hostSilent = () => hostOn() && D.connected;
  // heartbeat / disconnect detection
  setInterval(() => {
    if (AUD) return;
    if (!hostOn()) { pill(); return; }
    if (D.connected && ((D.win && D.win.closed) || Date.now() - D.lastSeen > 4500)) setConnected(false);
    if (GAA.UI && GAA.UI.screen === 'film' && GAA.Film && GAA.Film.playing) D.filmEvent('tick');
    if (GAA.UI && GAA.UI.screen === 'intro' && GAA.Intro) {   // classic (v10) intro/outro, e.g. in the single-file build
      const I = GAA.Intro;
      if (D.hostSilent()) { try { GAA.audio.introVolume(0); } catch (e) {} }
      send({ type: 'intro', mode: I.mode, t: I.t, playing: I.playing, lang: I.lang, ended: I.reachedEnd });
    }
  }, 1000);
  window.addEventListener('beforeunload', () => { if (AUD) send({ type: 'bye' }); });

  // wrap audio + visual effects: in dual mode the host forwards them instead of playing them
  function wrapHostAudio() {
    if (AUD) return;
    const sfx = GAA.sfx;
    GAA.sfx = function (name, arg) {
      if (D.hostSilent()) { if (GAA.UI && GAA.UI.screen !== 'film' && GAA.UI.screen !== 'intro') send({ type: 'sfx', name, arg }); return; }
      return sfx.apply(this, arguments);
    };
    Object.keys(sfx).forEach(k => { GAA.sfx[k] = sfx[k]; });
    if (GAA.speech) {
      const say = GAA.speech.say, stop = GAA.speech.stop, cancel = GAA.speech.cancel;
      GAA.speech.say = function (text, opts) { if (D.hostSilent()) { send({ type: 'say', text: String(text || ''), opts: opts || {} }); return true; } return say.call(this, text, opts); };
      GAA.speech.stop = function () { if (hostOn() && D.connected) send({ type: 'speechStop' }); return stop.call(this); };
      GAA.speech.cancel = function (pred) { if (D.hostSilent()) send({ type: 'speechStop', soft: true }); return cancel.call(this, pred); };
    }
    if (GAA.fx && GAA.fx.confetti) {
      const conf = GAA.fx.confetti;
      GAA.fx.confetti = function (a, c) { if (hostOn() && D.connected) send({ type: 'confetti', args: [a, c] }); return conf.call(this, a, c); };
    }
    if (GAA.audio && GAA.audio.startMusicIfEnabled) {
      const sm = GAA.audio.startMusicIfEnabled;
      GAA.audio.startMusicIfEnabled = function () { if (D.hostSilent()) return; return sm.apply(this, arguments); };
    }
  }

  /* ================================================================== AUDIENCE */
  let gotState = false;
  function audienceBoot() {
    document.documentElement.classList.add('audience-mode');
    document.title = GAA.B.name + ' – ' + L('Publikumsanzeige', 'Audience display');
    waiting(true);
    const hello = () => { if (!gotState) send({ type: 'hello' }); };
    hello(); D.helloT = setInterval(hello, 800);
    setInterval(() => {
      send({ type: 'ping' });
      const lost = !window.opener || window.opener.closed;
      document.documentElement.classList.toggle('aud-lost', gotState && lost && !bc);
    }, 1500);
    // first click / key anywhere unlocks audio in this window
    const unlock = () => { try { GAA.audio.unlock(); } catch (e) {} };
    document.addEventListener('pointerdown', unlock); document.addEventListener('keydown', unlock);
  }
  function waiting(on) {
    let el = document.getElementById('audWait');
    if (!on) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'audWait'; el.className = 'aud-wait'; document.body.appendChild(el); }
    el.innerHTML = `<div><img src="${GAA.clubLogo ? GAA.clubLogo(false) : GAA.B.logo}" alt=""><b>${GAA.B.UP}</b><span>${L('Publikumsanzeige', 'Audience display')}</span><em>${L('Warte auf den Spielleiter-Laptop …', 'Waiting for the host laptop …')}</em><small>${L('Einmal ins Fenster klicken, damit der Ton freigegeben ist · F = Vollbild', 'Click once into this window to enable sound · F = full screen')}</small></div>`;
  }
  function idle() {
    const app = document.getElementById('app');
    GAA.UI.screen = 'aud-idle'; document.body.dataset.screen = 'aud-idle';
    app.innerHTML = `<div class="aud-idle"><img src="${GAA.clubLogo ? GAA.clubLogo(false) : ''}" alt=""><b>${GAA.B.UP}</b><span>THE GREAT AUCTION CHAMPIONSHIP ${GAA.B.year}</span><em>${L('Gleich geht es los …', 'Starting soon …')}</em></div>`;
  }
  function audienceMsg(m) {
    const UI = GAA.UI;
    if (m.type === 'state') {
      if (!gotState) { gotState = true; clearInterval(D.helloT); waiting(false); }
      const langChanged = GAA.lang !== m.lang;
      Object.assign(GAA.settings, m.settings || {}); GAA.lang = m.lang;
      if (langChanged || !D.applied) { D.applied = true; try { UI.applySettings(); } catch (e) {} }
      GAA.game.adoptPublic(m.snap);
      const scr = PUBLIC_SCREENS.includes(m.screen) && (m.snap || m.screen === 'film' || m.screen === 'intro') ? m.screen : 'idle';
      if (scr === 'idle') { if (UI.screen !== 'aud-idle') { if (GAA.Film && UI.screen === 'film') GAA.Film.stop(); idle(); } return; }
      if (scr === 'film' || scr === 'intro') return;   // the film follows its own sync messages
      if (UI.screen !== scr) UI.go(scr); else UI.render();
      if (!m.overlay && document.querySelector('#overlay.open')) UI.fx.closeOverlay();
    } else if (m.type === 'timer') {
      const G = GAA.game.get(); if (!G || !G.timer) return;
      G.timer.remaining = m.rem; G.timer.running = m.running; G.biddingOpen = m.open; UI.updateTimerDOM();
    } else if (m.type === 'fx') {
      const f = UI.fx && UI.fx[m.name]; if (f && UI.screen === 'auction') { try { f.apply(null, m.args || []); } catch (e) {} }
    } else if (m.type === 'sfx') { try { GAA.sfx(m.name, m.arg); } catch (e) {} }
    else if (m.type === 'say') { try { GAA.speech.say(m.text, m.opts); } catch (e) {} }
    else if (m.type === 'speechStop') { try { if (!m.soft) GAA.speech.stop(); } catch (e) {} }
    else if (m.type === 'confetti') { try { GAA.fx.confetti.apply(null, m.args); } catch (e) {} }
    else if (m.type === 'film') filmSync(m);
    else if (m.type === 'intro') {
      const I = GAA.Intro; if (!I) return;
      if (UI.screen !== 'intro' || I.mode !== m.mode) I.open({ mode: m.mode, preview: true, returnTo: 'auction' });
      if (m.lang && I.lang !== m.lang && I.setLang) I.setLang(m.lang);
      if (Math.abs(I.t - m.t) > 1500) I.seek(m.t);
      if (m.playing && !I.playing && !I.reachedEnd) I.play(); else if (!m.playing && I.playing) I.pause();
    }
  }
  function filmSync(m) {
    const F = GAA.Film, UI = GAA.UI, st = m.st;
    if (!F) return;
    if (UI.screen !== 'film' || F.mode !== st.mode) {
      if (!GAA.Film.available() || GAA.settings.cinematicFilm === false) { if (UI.screen !== 'intro') GAA.Intro.open({ mode: st.mode }); return; }
      F.open({ mode: st.mode, preview: m.open.preview, returnTo: m.open.returnTo });
    }
    if (F.lang !== st.lang) F.setLang(st.lang);
    if (F.subLang !== st.subLang && st.subs) F.setSubLang(st.subLang);
    if (F.subs !== st.subs) F.toggleSubs();
    if (F.subSize !== st.subSize) F.setSubSize(st.subSize);
    if (F.vol !== st.vol) F.setVolume(st.vol);
    if (F.muted !== st.muted) F.toggleMute();
    if (st.ended) { if (!F.reachedEnd) { F.seek(Math.max(0, F.P.dur - 0.06)); F.end(); } return; }
    if (Math.abs(F.t - st.t) > 0.6) F.seek(st.t);
    if (st.playing && !F.playing) F.play(); else if (!st.playing && F.playing) F.pause();
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    if (AUD) audienceBoot(); else { wrapHostAudio(); pill(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
