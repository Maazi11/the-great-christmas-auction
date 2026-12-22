/* =========================================================
   audio.js – Sound effects (original rendered samples from js/sfx-data.js
   with synthesised fallbacks), Christmas music and the announcer's speech
   manager. Works offline; no online service.
   ========================================================= */
(function () {
  'use strict';
  window.GAA = window.GAA || {};
  let ctx = null, master = null, sfxBus = null, musicBus = null;
  const st = { sfx: true, music: false, sfxVol: 0.7, musicVol: 0.35, voice: false, voiceVol: 1, voiceDe: '', voiceEn: '' };
  let musicTimer = null, musicStep = 0, songIdx = 0;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = st.sfxVol; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = st.musicVol * 0.5; musicBus.connect(master);
      return true;
    } catch (e) { return false; }
  }

  function tone(freq, start, dur, opt = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(freq, start);
    if (opt.slideTo) o.frequency.exponentialRampToValueAtTime(opt.slideTo, start + dur);
    const peak = opt.vol || 0.3, att = opt.attack || 0.005;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + att);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(opt.bus || sfxBus);
    o.start(start); o.stop(start + dur + 0.05);
  }
  function noise(start, dur, opt = {}) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = opt.filter || 'lowpass'; f.frequency.value = opt.freq || 1200; f.Q.value = opt.q || 0.8;
    const g = ctx.createGain(); const peak = opt.vol || 0.3;
    g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(peak, start + (opt.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(f); f.connect(g); g.connect(opt.bus || sfxBus); s.start(start); s.stop(start + dur + 0.02);
  }
  function bell(freq, start, dur, vol, bus) {
    tone(freq, start, dur, { type: 'sine', vol: vol, bus });
    tone(freq * 2.01, start, dur * 0.6, { type: 'sine', vol: vol * 0.35, bus });
    tone(freq * 3.03, start, dur * 0.3, { type: 'triangle', vol: vol * 0.12, bus });
  }

  const S = {
    click(t) { tone(900, t, 0.05, { type: 'triangle', vol: 0.12 }); },
    tick(t) { tone(1500, t, 0.04, { type: 'square', vol: 0.06 }); },
    tickUrgent(t) { tone(1100, t, 0.08, { type: 'square', vol: 0.12 }); tone(1650, t + 0.09, 0.05, { type: 'square', vol: 0.06 }); },
    gavel(t) { noise(t, 0.12, { freq: 2200, vol: 0.7 }); tone(140, t, 0.25, { type: 'sine', vol: 0.6, slideTo: 60 }); },
    sold(t) { S.gavel(t); S.gavel(t + 0.28); S.gavel(t + 0.56); [523, 659, 784, 1047].forEach((f, i) => tone(f, t + 0.9 + i * 0.09, 0.6, { type: 'triangle', vol: 0.18 })); },
    bid(t) { tone(660, t, 0.08, { type: 'triangle', vol: 0.18 }); tone(990, t + 0.07, 0.12, { type: 'triangle', vol: 0.16 }); },
    chime(t) { bell(1318, t, 0.8, 0.18); bell(1760, t + 0.12, 1, 0.12); },
    call(t) { bell(880, t, 0.6, 0.2); bell(660, t + 0.15, 0.7, 0.16); },
    open(t) { [392, 523, 659].forEach((f, i) => bell(f, t + i * 0.12, 0.9, 0.16)); },
    drumroll(t, d = 2.2) {
      for (let x = 0; x < d; x += 0.045) noise(t + x, 0.06, { freq: 900 + x * 200, vol: 0.08 + 0.18 * (x / d), filter: 'bandpass', q: 1.2 });
      noise(t + d, 0.6, { freq: 4000, vol: 0.5, filter: 'highpass' }); tone(90, t + d, 0.5, { vol: 0.6, slideTo: 50 });
    },
    profit(t) { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, t + i * 0.1, 1.2, 0.17)); S.crowd(t + 0.2, 2.5); },
    loss(t) { [392, 370, 349, 262].forEach((f, i) => tone(f, t + i * 0.32, i === 3 ? 1.2 : 0.35, { type: 'sawtooth', vol: 0.09, slideTo: i === 3 ? 200 : undefined })); S.crowd(t + 0.3, 1.6, true); },
    crowd(t, d = 2, sad) { for (let i = 0; i < 4; i++) noise(t + i * 0.08, d, { freq: sad ? 500 : 1800 + i * 300, vol: sad ? 0.06 : 0.07, filter: 'bandpass', q: 0.5, attack: 0.3 }); },
    mystery(t) {
      tone(55, t, 3.2, { type: 'sawtooth', vol: 0.08, attack: 0.6, bus: sfxBus });
      tone(82.4, t, 3.2, { type: 'sine', vol: 0.15, attack: 0.6 });
      [0, 0.5, 1, 1.5, 2].forEach((x, i) => tone(220 * Math.pow(1.122, i), t + x, 0.6, { type: 'triangle', vol: 0.06, attack: 0.2 }));
      [1318, 1568, 1976].forEach((f, i) => bell(f, t + 2.6 + i * 0.12, 1.6, 0.12));
    },
    mysteryIntro(t) { tone(110, t, 1.8, { type: 'triangle', vol: 0.12, attack: 0.4, slideTo: 104 }); tone(116.5, t, 1.8, { type: 'triangle', vol: 0.1, attack: 0.4 }); bell(1244, t + 1.2, 1.2, 0.08); },
    whoosh(t) { noise(t, 0.5, { freq: 600, vol: 0.2, filter: 'bandpass', attack: 0.2 }); },
    fanfare(t) {
      const n = [[523, 0, 0.18], [523, 0.2, 0.12], [523, 0.34, 0.12], [698, 0.5, 0.7], [880, 1.25, 0.25], [784, 1.5, 0.25], [880, 1.75, 0.25], [1047, 2.0, 1.0]];
      n.forEach(([f, x, d]) => { tone(f, t + x, d + 0.1, { type: 'sawtooth', vol: 0.08 }); tone(f / 2, t + x, d + 0.1, { type: 'triangle', vol: 0.1 }); });
      noise(t + 2, 1.2, { freq: 6000, vol: 0.12, filter: 'highpass' });
    },
    whistle(t) { tone(2600, t, 0.25, { type: 'sine', vol: 0.15 }); tone(2600, t + 0.3, 0.6, { type: 'sine', vol: 0.15 }); for (let i = 0; i < 12; i++) tone(2600 + (i % 2) * 120, t + 0.3 + i * 0.05, 0.05, { vol: 0.05 }); },
    error(t) { tone(220, t, 0.18, { type: 'square', vol: 0.1 }); tone(180, t + 0.2, 0.25, { type: 'square', vol: 0.1 }); },
    boom(t) { tone(55, t, 1.6, { type: 'sine', vol: 0.5, slideTo: 32 }); noise(t, 0.9, { freq: 260, vol: 0.25, attack: 0.01 }); bell(880, t + 0.05, 2.2, 0.04); },
    coin(t) { tone(1976, t, 0.08, { type: 'square', vol: 0.08 }); tone(2637, t + 0.08, 0.35, { type: 'square', vol: 0.08 }); },
    /* --- stadium sounds --- */
    flood(t) { tone(70, t, 0.35, { type: 'sine', vol: 0.55, slideTo: 40 }); noise(t, 0.08, { freq: 3000, vol: 0.35, filter: 'highpass' }); tone(100, t + 0.05, 1.4, { type: 'sawtooth', vol: 0.025, attack: 0.2 }); },
    crowdSwell(t, d = 5) {
      for (let i = 0; i < 6; i++) noise(t + i * 0.05, d, { freq: 700 + i * 260, vol: 0.05, filter: 'bandpass', q: 0.45, attack: d * 0.4 });
      for (let k = 0; k < Math.floor(d / 0.9); k++) noise(t + 0.6 + k * 0.9, 0.35, { freq: 1100, vol: 0.035, filter: 'bandpass', q: 0.8, attack: 0.08 }); // rhythmic clapping
    },
    horn(t) { [233, 293.7, 349.2].forEach(f => { tone(f, t, 1.3, { type: 'sawtooth', vol: 0.07, attack: 0.04 }); tone(f * 1.006, t, 1.3, { type: 'sawtooth', vol: 0.05, attack: 0.04 }); }); noise(t, 1.2, { freq: 900, vol: 0.05, filter: 'bandpass', attack: 0.05 }); },
    beep(t) { tone(880, t, 0.22, { type: 'square', vol: 0.09 }); tone(440, t, 0.3, { type: 'sine', vol: 0.18, slideTo: 300 }); },
    beepGo(t) { tone(1320, t, 0.6, { type: 'square', vol: 0.1 }); tone(660, t, 0.7, { type: 'sine', vol: 0.2 }); },
    /* v10 cinematic intro ambience */
    wind(t, secs = 8) { const d = Math.max(2, Number(secs) || 8); noise(t, d, { freq: 380, vol: 0.06, filter: 'lowpass', attack: d * 0.35 }); noise(t + 0.6, d * 0.8, { freq: 900, vol: 0.025, filter: 'bandpass', attack: d * 0.3 }); },
    paper(t) { noise(t, 0.14, { freq: 3200, vol: 0.12, filter: 'bandpass', attack: 0.01 }); noise(t + 0.12, 0.1, { freq: 2400, vol: 0.08, filter: 'bandpass', attack: 0.01 }); }
  };

  /* -------- Rendered sound effects (v8) --------
     Original, offline-rendered audio (tools/render_sfx.py) embedded as data in js/sfx-data.js.
     game name → [sample, gain, synthesised fallback]. The intro keeps its own synthesised score. */
  const SAMPLE_MAP = {
    refWhistle: ['whistle', 0.5, 'whistle'], hammer: ['hammer', 1.0, 'gavel'], hammer3: ['hammer3', 1.0, 'gavel'],
    cheer: ['cheer', 0.75, 'profit'], goal: ['goal', 0.8, 'profit'], groan: ['groan', 0.75, 'loss'], ooh: ['ooh', 0.75, 'mystery'],
    kick: ['kick', 0.55, 'bid'], victory: ['victory', 0.85, 'fanfare'], fail: ['fail', 0.6, 'loss'], legend: ['legend', 0.9, 'mysteryIntro'],
    clock: ['tick', 0.45, 'tick'], clockUrgent: ['tickUrgent', 0.6, 'tickUrgent'],
    finalWhistle: ['finalWhistle', 0.5, 'whistle'], applause: ['applause', 0.7, 'profit'], scratch: ['scratch', 0.55, 'error']
  };
  const BUF = {}; let decoding = false;
  function decodeSamples() {
    if (decoding || !ctx || !GAA.SFX_SAMPLES) return; decoding = true;
    Object.entries(GAA.SFX_SAMPLES).forEach(([name, url]) => {
      try {
        const bin = atob(url.slice(url.indexOf(',') + 1)), arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        ctx.decodeAudioData(arr.buffer, b => { BUF[name] = b; }, () => {});
      } catch (e) { /* keep synth fallback */ }
    });
  }
  function playSample(name, gain, when) {
    const b = BUF[name]; if (!b) return false;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = b; g.gain.value = gain; src.connect(g); g.connect(sfxBus); src.start(when);
    return true;
  }
  GAA.sfxSampleReady = name => !!BUF[(SAMPLE_MAP[name] || [name])[0]];

  GAA.sfx = function (name, arg) {
    if (!st.sfx || !ensure()) return;
    decodeSamples();
    const m = SAMPLE_MAP[name];
    try {
      if (m && playSample(m[0], m[1], ctx.currentTime + 0.01)) { GAA.sfx.last = name; return; }
      const fb = m ? m[2] : name;
      if (fb && S[fb]) { S[fb](ctx.currentTime + 0.02, arg); GAA.sfx.last = name; }
      else if (!m && S[name]) S[name](ctx.currentTime + 0.02, arg);
    } catch (e) { /* ignore */ }
  };

  /* -------- Christmas music (public-domain traditional tunes) -------- */
  const N = { C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A3: 220, G3: 196, F3: 174.6, C3: 130.8, D3: 146.8, E3: 164.8, B3: 246.9 };
  // [note, beats]
  const SONGS = [
    { name: 'Jingle Bells', bpm: 116, mel: [['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],['E5',1],['G5',1],['C5',1.5],['D5',.5],['E5',4],['F5',1],['F5',1],['F5',1.5],['F5',.5],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],['E5',1],['D5',1],['D5',1],['E5',1],['D5',2],['G5',2],
      ['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],['E5',1],['G5',1],['C5',1.5],['D5',.5],['E5',4],['F5',1],['F5',1],['F5',1],['F5',1],['F5',1],['E5',1],['E5',1],['E5',.5],['E5',.5],['G5',1],['G5',1],['F5',1],['D5',1],['C5',4]],
      bass: ['C3','C3','C3','C3','F3','C3','D3','G3','C3','C3','C3','C3','F3','C3','G3','C3'] },
    { name: 'We Wish You a Merry Christmas', bpm: 132, mel: [['G4',1],['C5',1],['C5',.5],['D5',.5],['C5',.5],['B4',.5],['A4',1],['A4',1],['A4',1],['D5',1],['D5',.5],['E5',.5],['D5',.5],['C5',.5],['B4',1],['G4',1],['G4',1],['E5',1],['E5',.5],['F5',.5],['E5',.5],['D5',.5],['C5',1],['A4',1],['G4',.5],['G4',.5],['A4',1],['D5',1],['B4',1],['C5',3]],
      bass: ['C3','F3','D3','G3','E3','A3','F3','G3','C3'] }
  ];

  function scheduleSong() {
    if (!ctx || !st.music) return;
    const song = SONGS[songIdx % SONGS.length];
    const beat = 60 / song.bpm;
    let t = ctx.currentTime + 0.1, total = 0;
    song.mel.forEach(([n, b]) => { bell(N[n], t + total * beat, Math.max(0.5, b * beat * 1.6), 0.16, musicBus); total += b; });
    const barLen = song.name.startsWith('We') ? 3 : 4;
    const bars = Math.ceil(total / barLen);
    for (let i = 0; i < bars; i++) {
      const bn = song.bass[i % song.bass.length];
      tone(N[bn], t + i * barLen * beat, barLen * beat * 0.95, { type: 'triangle', vol: 0.09, attack: 0.05, bus: musicBus });
      tone(N[bn] * 1.5, t + i * barLen * beat, barLen * beat * 0.9, { type: 'sine', vol: 0.04, attack: 0.3, bus: musicBus });
    }
    songIdx++;
    musicTimer = setTimeout(scheduleSong, (total * beat + 2.5) * 1000);
  }
  function startMusic() { if (!ensure()) return; clearTimeout(musicTimer); musicBus.gain.setTargetAtTime(st.musicVol * 0.5, ctx.currentTime, 0.3); scheduleSong(); }
  function stopMusic() {
    clearTimeout(musicTimer); musicTimer = null;
    if (ctx && musicBus) {
      musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
      const old = musicBus; setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 800);
      musicBus = ctx.createGain(); musicBus.gain.value = st.musicVol * 0.5; musicBus.connect(master);
    }
  }

  /* -------- Speech manager (v8) --------
     One announcement at a time, by priority:
       1 winning bid · 2 new bid · 3 result · 4 final countdown · 5 "any higher offer?" · 6 commentary
     New bids replace older (stale) bid announcements; lower-priority lines are dropped while something
     more important is speaking; background music is ducked while the announcer talks. Offline: uses the
     voices installed on the computer (no online service). */
  const SP = { cur: null, queue: [], timer: null, gen: 0 };
  const hasTTS = () => 'speechSynthesis' in window;
  const VOICE_HINTS = {
    de: [/natural/i, /neural/i, /online/i, /katja|conrad|florian|seraphina|amala|killian|louisa/i, /google deutsch/i, /stefan|hedda|katja/i, /anna|markus|petra|yannick/i],
    en: [/natural/i, /neural/i, /online/i, /ryan|sonia|libby|thomas|guy|davis|andrew|brian/i, /google uk english male/i, /google uk english/i, /daniel|arthur|oliver|george/i, /google us english/i]
  };
  /** Best installed voice for a language (host choice first, then natural/neural voices, then the right region). */
  function pickVoice(lang) {
    if (!hasTTS()) return null;
    const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(lang));
    if (!vs.length) return null;
    const want = lang === 'de' ? st.voiceDe : st.voiceEn;
    if (want) { const v = vs.find(v => v.voiceURI === want || v.name === want); if (v) return v; }
    const region = lang === 'de' ? /de-de/i : /en-gb/i;
    const score = v => { let sc = 0; VOICE_HINTS[lang].forEach((re, i) => { if (re.test(v.name)) sc += 40 - i * 4; }); if (region.test(v.lang)) sc += 6; if (v.localService) sc += 2; return sc; };
    return vs.slice().sort((a, b) => score(b) - score(a))[0];
  }
  // stadium announcer (DE) / polished auctioneer (EN)
  const STYLE = { de: { rate: 1.06, pitch: 0.92 }, en: { rate: 1.0, pitch: 0.96 } };
  function duck(on) {
    if (!ctx || !musicBus) return;
    try { musicBus.gain.setTargetAtTime((on ? 0.25 : 1) * st.musicVol * 0.5, ctx.currentTime, on ? 0.08 : 0.4); } catch (e) {}
    if (introBus) introDuck(on);
  }
  function finish(item) {
    if (SP.cur !== item) return;
    clearTimeout(SP.timer); SP.cur = null;
    if (SP.queue.length) setTimeout(next, 120); else duck(false);
  }
  function next() {
    if (SP.cur || !SP.queue.length) return;
    const item = SP.queue.shift(); SP.cur = item;
    const lang = item.lang || GAA.lang || 'de';
    try {
      const u = new SpeechSynthesisUtterance(item.text);
      u.lang = lang === 'de' ? 'de-DE' : 'en-GB';
      const v = pickVoice(lang); if (v) { u.voice = v; u.lang = v.lang; }
      const sty = STYLE[lang] || STYLE.de;
      u.rate = sty.rate * (item.prio <= 2 ? 1.06 : 1); u.pitch = sty.pitch;
      u.volume = Math.max(0, Math.min(1, st.voiceVol == null ? 1 : Number(st.voiceVol)));
      u.onend = u.onerror = () => finish(item);
      item.u = u; duck(true);
      speechSynthesis.speak(u);
      // watchdog: some browsers never fire onend
      SP.timer = setTimeout(() => finish(item), 2500 + item.text.length * 110);
    } catch (e) { finish(item); }
  }
  function hardCancel() { clearTimeout(SP.timer); SP.cur = null; try { speechSynthesis.cancel(); } catch (e) {} }
  GAA.speech = {
    /** Queue a line. opts: { prio 1–6, key, force (speak even when spoken calls are off), lang } */
    say(text, opts = {}) {
      text = String(text || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (!text || !hasTTS() || (!st.voice && !opts.force)) return false;
      const item = { text, prio: opts.prio || 3, key: opts.key || null, lang: opts.lang, gen: ++SP.gen };
      const busy = !!SP.cur;
      if (item.prio >= 4 && (busy || SP.queue.length)) return false;                       // reminders never wait or interrupt
      if (item.key) SP.queue = SP.queue.filter(q => q.key !== item.key);                     // stale copy of the same line
      if (item.prio <= 2) SP.queue = SP.queue.filter(q => q.prio < item.prio); // older bids, reminders and commentary are stale
      if (item.prio === 1) SP.queue = [];
      if (busy && SP.cur.prio >= item.prio) hardCancel(); // preempt equal/lower priority (a newer bid replaces the older one)
      SP.queue.push(item); SP.queue.sort((a, b) => a.prio - b.prio || a.gen - b.gen);
      if (!SP.cur) setTimeout(next, busy ? 60 : 0);
      return true;
    },
    cancel(pred) { SP.queue = SP.queue.filter(q => !pred(q)); if (SP.cur && pred(SP.cur)) { hardCancel(); next(); } },
    cancelKey(key) { GAA.speech.cancel(q => q.key === key); },
    stop() { SP.queue = []; hardCancel(); duck(false); },
    busy: () => !!SP.cur || SP.queue.length > 0,
    current: () => (SP.cur ? { text: SP.cur.text, prio: SP.cur.prio, key: SP.cur.key } : null),
    pickVoice,
    voices: lang => (hasTTS() ? speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(lang)) : [])
  };
  // backwards compatible helpers
  GAA.say = (text, force) => GAA.speech.say(text, { prio: 3, force });
  GAA.stopSpeech = () => GAA.speech.stop();

  /* Euro amounts as natural spoken words (DE/EN): 150000 → "hundertfünfzigtausend Euro" / "one hundred and fifty thousand euros" */
  function deWords(n) {
    const o = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
    const teen = ['zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
    const ten = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
    const b100 = x => (x < 10 ? o[x] : x < 20 ? teen[x - 10] : (x % 10 ? o[x % 10] + 'und' : '') + ten[Math.floor(x / 10)]);
    const b1000 = x => (x >= 100 ? (Math.floor(x / 100) === 1 ? 'hundert' : o[Math.floor(x / 100)] + 'hundert') : '') + b100(x % 100);
    if (n === 0) return 'null';
    const m = Math.floor(n / 1e6), th = Math.floor((n % 1e6) / 1000), r = n % 1000;
    const parts = [];
    if (m) parts.push(m === 1 ? 'eine Million' : b1000(m) + ' Millionen');
    const tail = (th ? (th === 1 ? (m ? 'eintausend' : 'tausend') : b1000(th) + 'tausend') : '') + (r ? b1000(r) : ''); // amounts are always followed by 'Euro' → 'ein'
    if (tail) parts.push(tail);
    return parts.join(' ');
  }
  function enWords(n) {
    const o = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const ten = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const b100 = x => (x < 20 ? o[x] : ten[Math.floor(x / 10)] + (x % 10 ? '-' + o[x % 10] : ''));
    const b1000 = x => { const h = Math.floor(x / 100), r = x % 100; return (h ? o[h] + ' hundred' + (r ? ' and ' : '') : '') + (r || !h ? b100(r) : ''); };
    if (n === 0) return 'zero';
    const m = Math.floor(n / 1e6), th = Math.floor((n % 1e6) / 1000), r = n % 1000, parts = [];
    if (m) parts.push(b1000(m) + ' million');
    if (th) parts.push(b1000(th) + ' thousand');
    if (r) parts.push((parts.length && r < 100 ? 'and ' : '') + b1000(r));
    return parts.join(' ');
  }
  GAA.spokenAmount = function (n, lang = GAA.lang) {
    n = Math.round(Math.abs(Number(n) || 0));
    return lang === 'de' ? deWords(n) + ' Euro' : enWords(n) + (n === 1 ? ' euro' : ' euros');
  };

  /* -------- Cinematic intro score (synthesised, offline) -------- */
  let introBus = null, introTimer = null, introOn = false, introStep = 0;
  const CHORDS = [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 220], [130.8, 196, 261.6, 329.6], [98, 146.8, 196, 246.9], [110, 164.8, 220, 277.2], [146.8, 220, 293.7, 349.2], [98, 146.8, 196, 246.9], [123.5, 185, 246.9, 311.1]]; // Am F C G A Dm G B – original progression
  function introChord() {
    if (!introOn || !ctx) return;
    const t = ctx.currentTime + 0.05, dur = 5.2, ch = CHORDS[introStep % CHORDS.length];
    ch.forEach((f, i) => {
      [0.996, 1.004].forEach(det => {
        const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f * det; fl.type = 'lowpass'; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(1100, t + dur / 2); fl.frequency.linearRampToValueAtTime(600, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.028 - i * 0.004, t + 1.6); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
        o.connect(fl); fl.connect(g); g.connect(introBus); o.start(t); o.stop(t + dur + 0.8);
      });
    });
    tone(ch[0] / 2, t, dur, { type: 'sine', vol: 0.12, attack: 1.2, bus: introBus });
    if (introStep % 2 === 0) bell(ch[2] * 4, t + 2.4, 3, 0.03, introBus);
    // stadium pulse: soft kick on every beat (~92 bpm), timpani on the downbeat, claps on 2 and 4
    const beat = 60 / 92;
    for (let b = 0; b * beat < dur - 0.2; b++) {
      const x = t + b * beat;
      tone(62, x, 0.32, { type: 'sine', vol: b % 4 === 0 ? 0.32 : 0.18, slideTo: 38, bus: introBus });
      if (b % 4 === 0) { tone(ch[0] / 2, x, 1.1, { type: 'triangle', vol: 0.16, slideTo: ch[0] / 2.2, bus: introBus }); noise(x, 0.5, { freq: 180, vol: 0.12, bus: introBus }); }
      if (b % 2 === 1) noise(x, 0.12, { freq: 1500, vol: 0.05, filter: 'bandpass', q: 0.9, bus: introBus });
    }
    introStep++;
    introTimer = setTimeout(introChord, (dur - 0.4) * 1000);
  }
  function introMusic(on) {
    if (on) {
      if (introOn || !ensure()) return;
      introOn = true; introStep = 0;
      introBus = ctx.createGain(); introBus.gain.value = 0.0001; introBus.connect(master);
      introBus.gain.setTargetAtTime(Math.max(0.15, st.musicVol) * 1.2 * introVolMul, ctx.currentTime, 0.8);
      introChord();
    } else if (introOn) {
      introOn = false; clearTimeout(introTimer);
      const b = introBus; if (b && ctx) { b.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); setTimeout(() => { try { b.disconnect(); } catch (e) {} }, 2500); }
      introBus = null;
    }
  }
  let introVolMul = 1;
  function introDuck(on) { if (introBus && ctx) introBus.gain.setTargetAtTime(Math.max(0.15, st.musicVol) * (on ? 0.45 : 1.2) * introVolMul, ctx.currentTime, 0.3); }
  function introVolume(v) { introVolMul = v; introDuck(false); }

  GAA.audio = {
    introMusic, introDuck, introVolume,
    unlock: ensure,
    configure(o) {
      const musicWas = st.music;
      Object.assign(st, o);
      if (ctx) {
        sfxBus.gain.setTargetAtTime(st.sfxVol, ctx.currentTime, 0.05);
        if (st.music) musicBus.gain.setTargetAtTime(st.musicVol * 0.5, ctx.currentTime, 0.1);
      }
      if (st.music && !musicWas && ctx) startMusic();
      if (!st.music && musicWas) stopMusic();
    },
    startMusicIfEnabled() { if (st.music && !musicTimer) startMusic(); },
    state: st
  };
})();
