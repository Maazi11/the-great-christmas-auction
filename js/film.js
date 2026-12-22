/* =========================================================
   film.js – v11 "Ultimate Cinematic Edition" film player (intro + championship outro).

   The film is a sequence of SEGMENTS. Each segment plays a pre-rendered 3D shot module (Blender, same
   auction house / hosts / players everywhere) and draws the live, game-specific content ON the 3D world:
   the big stage screen (ANCHOR_SCREEN) and the team banners (ANCHOR_BANNER_i) get HTML layers that follow
   per-frame anchor tracks with a CSS homography (matrix3d). Host lines are pre-recorded male voices (DE/EN),
   music is ducked under every line, subtitles follow the voice.
   Nothing is rendered or generated at the party: clips, voices and music live in /cinema.
   The film only READS the configuration (intro) or the finished results (outro) – it never changes the game.
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA;
  const F = {};
  GAA.Film = F;
  const ROOT = 'cinema/';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- availability ---------------- */
  // the hall shots are VP9 videos with alpha (holes for the live screen) – Chrome/Edge/Firefox; otherwise classic intro
  const canAlpha = (() => { try { return !!document.createElement('video').canPlayType('video/webm; codecs="vp9"'); } catch (e) { return false; } })();
  F.available = () => !!(GAA.FILM_VO && GAA.FILM_CLIPS && Object.keys(GAA.FILM_CLIPS).length) &&
    (canAlpha || !Object.values(GAA.FILM_CLIPS).some(c => c.alpha));
  F.anchors = {};               // clip name -> anchor data (loaded on demand via <script>, works on file://)
  function loadAnchors(name) {
    return new Promise(res => {
      if (F.anchors[name] || !GAA.FILM_CLIPS[name]) return res(F.anchors[name]);
      const s = document.createElement('script'); s.src = ROOT + 'clips/' + name + '.anchors.js';
      s.onload = () => res(F.anchors[name]); s.onerror = () => res(null); document.head.appendChild(s);
    });
  }
  GAA.filmAnchors = (name, data) => { F.anchors[name] = data; };

  /* ---------------- homography: map a w×h element onto a quad (normalised frame coords) ---------------- */
  function adj(m) { return [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]]; }
  function mm(a, b) { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; }
  function mv(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  function basis(x1, y1, x2, y2, x3, y3, x4, y4) {
    const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1]; const v = mv(adj(m), [x4, y4, 1]);
    return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
  }
  function quadMatrix(w, h, q) { // q: [x0,y0, x1,y1, x2,y2, x3,y3] in px (TL,TR,BR,BL)
    const s = basis(0, 0, w, 0, w, h, 0, h), d = basis(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]);
    const t = mm(d, adj(s)); for (let i = 0; i < 9; i++) t[i] /= t[8];
    return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
  }
  F._quadMatrix = quadMatrix;

  /* ---------------- money / language helpers ---------------- */
  const BT = (s, l) => (GAA.B ? GAA.B.tx(s, l) : s);
  const L = (de, en) => (F.lang === 'en' ? BT(en, 'en') : BT(de, 'de'));
  const SL = (de, en) => (F.subLang === 'en' ? BT(en, 'en') : BT(de, 'de'));
  const eur = n => GAA.fmtEUR ? GAA.fmtEUR(n) : (Math.round(n).toLocaleString(F.lang === 'en' ? 'en-GB' : 'de-DE') + ' €');
  const eurS = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + eur(Math.abs(n));
  F.eur = eur; F.eurS = eurS;
  function fmt(n, lang) {
    try { return new Intl.NumberFormat(lang === 'en' ? 'en-IE' : 'de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(n)); }
    catch (e) { return Math.round(n) + ' €'; }
  }

  /* ---------------- durations ---------------- */
  const FPS = 24;
  const clipDur = name => { const c = GAA.FILM_CLIPS[name]; return c ? ((c.f0 || 1) - 1 + c.frames) / (c.fps || FPS) : 0; };
  const voDur = (id, lang) => { const v = GAA.FILM_VO[id + '_' + lang]; return v ? v.dur : 0; };
  const slot = id => Math.max(voDur(id, 'de'), voDur(id, 'en'));      // video timing is shared by both languages
  F.clipName = (base, n) => (GAA.FILM_CLIPS[base + '_N' + n] ? base + '_N' + n : (() => {   // per-team-count variant
    const ns = Object.keys(GAA.FILM_CLIPS).filter(k => k.startsWith(base + '_N')).map(k => +k.split('_N')[1]).sort((a, b) => a - b);
    if (!ns.length) return base;
    const best = ns.filter(x => x <= n).pop() || ns[0]; return base + '_N' + best;
  })());

  /* ---------------- demonstration ledger (fictional; never touches the game) ---------------- */
  function hash(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
  F.demo = function (teams, budget) {
    const n = teams.length, h = hash(teams.map(t => t.name).join('|'));
    const ord = teams.map((_, i) => i).sort((a, b) => ((hash(a + ':' + h) % 997) - (hash(b + ':' + h) % 997)));
    const sealedWinner = ord[0], liveA = ord[1 % n], liveB = ord[n > 2 ? 2 : 0] === liveA ? ord[0] : ord[n > 2 ? 2 : 0];
    const sealedBids = [90000, 110000, 145000, 120000, 130000, 95000, 125000, 80000, 100000, 115000];
    const bids = {}; let k = 0;
    teams.forEach((_, i) => { if (i === sealedWinner) bids[i] = 145000; else { let b = sealedBids[k++ % sealedBids.length]; if (b === 145000) b = sealedBids[k++ % sealedBids.length]; bids[i] = b; } });
    const sealed = { estimate: 80000, actual: 190000, winner: sealedWinner, bids, price: 145000, profit: 45000 };
    const live = { estimate: 120000, steps: [[liveA, 120000], [liveB, 130000], [liveA, 150000], [liveA === liveB ? liveA : liveB, 180000], [liveB, 240000]], winner: liveB, price: 240000, actual: 210000, profit: -30000, other: liveA };
    // ledger: the two demo lots + fictional fast-forward lots (consistent totals)
    const L = [{ team: sealedWinner, lot: 'watch', price: 145000, value: 190000 }, { team: liveB, lot: 'shirt', price: 240000, value: 210000 }];
    const profits = [265000, 170000, 85000, 20000, -40000, -95000, -130000, -160000, -190000, -220000];
    const target = {}; ord.forEach((ti, r) => { target[ti] = profits[r] !== undefined ? profits[r] : -230000 - r * 10000; });
    const f = budget >= 600000 ? 1 : budget / 1000000;
    teams.forEach((_, i) => {
      const have = L.filter(x => x.team === i).reduce((a, x) => a + x.value - x.price, 0);
      let rest = Math.round((target[i] * f - have) / 1000) * 1000;
      const nLots = 2 + (hash(i + 'x' + h) % 2);
      for (let j = 0; j < nLots; j++) {
        const pr = j === nLots - 1 ? rest : Math.round(rest / (nLots - j) / 1000) * 1000;
        let price = Math.round(((90 + (hash(i * 13 + j + h) % 160)) * 1000 * f) / 1000) * 1000;
        if (price + pr < 5000) price = 5000 - pr;
        L.push({ team: i, lot: 'ff' + j, price, value: price + pr }); rest -= pr;
      }
    });
    const board = teams.map((t, i) => {
      const my = L.filter(x => x.team === i);
      const spent = my.reduce((a, x) => a + x.price, 0), value = my.reduce((a, x) => a + x.value, 0);
      return { i, name: t.name, color: t.color, spent, value, profit: value - spent, remaining: budget - spent, items: my.length };
    }).sort((a, b) => b.profit - a.profit);
    return { sealed, live, ledger: L, board, winner: board[0].i, f };
  };

  /* ---------------- config (intro) / results (outro) – read only ---------------- */
  function introConfig() {
    const G = GAA.game.get(), S = GAA.settings;
    const teams = (G && G.teams && G.teams.length ? G.teams : (GAA.UI.setupTeams && GAA.UI.setupTeams.length ? GAA.UI.setupTeams : [
      { name: 'Die Legenden', color: '#e63946' }, { name: 'FC Millionen', color: '#2a9d8f' }, { name: 'Hammer Time', color: '#e9c46a' }, { name: 'Die Transferkönige', color: '#457b9d' }])).map(t => ({ name: t.name, color: t.color, captain: t.captain || '' }));
    const budget = (G && G.budget) || S.budget || 1000000;
    return { teams, budget, rounds: (G && G.lots && G.lots.length) || S.rounds || 14, style: G && GAA.game.isHybrid() ? 'hybrid' : (S.biddingStyle || 'sealed'),
      timer: S.timer || 60, increment: S.increment || 10000, livePct: S.hybridLivePct || 50, mystery: S.mysteryCount || 0 };
  }
  F.introConfig = introConfig;

  /* =================================================================== PLAN BUILDER
     A plan = { segs: [{clip, in, dur, ch, screen, banners, titles, start}], lines: [{id, t}], sfx: [{t, name}],
                music: [{track, t, dur, gain}], dur, chapters } – all times in seconds on one global timeline. */
  function Builder() {
    const P = { segs: [], lines: [], sfx: [], music: [], titles: [], chapters: [], t: 0 };
    P.seg = (clip, dur, o = {}) => {
      const cd = clipDur(clip) || dur;
      const s = Object.assign({ clip, in: o.in || 0, dur: dur === 'clip' ? cd - (o.in || 0) : dur, start: P.t, loop: o.loop !== false }, o);
      if (o.ch) P.chapters.push({ key: o.ch, t: P.t });
      P.segs.push(s); P.t += s.dur; return s;
    };
    P.line = (id, at) => { P.lines.push({ id, t: at, dur: slot(id) }); return at + slot(id); };       // returns end time
    P.sfx_ = (at, name, arg) => P.sfx.push({ t: at, name, arg });
    P.mus = (track, at, dur, gain = 1) => P.music.push({ track, t: at, dur, gain });
    P.title = (at, dur, html, cls = '') => P.titles.push({ t: at, dur, html, cls });
    return P;
  }

  F.buildIntro = function (cfg) {
    const P = Builder(), n = cfg.teams.length, D = F.demo(cfg.teams, cfg.budget);
    const tm = i => cfg.teams[i] || cfg.teams[0];
    const allBanners = {}; cfg.teams.forEach((_, i) => { allBanners[i] = i; });
    const is1m = cfg.budget === 1000000;
    P.cfg = cfg; P.demo = D; P.mode = 'intro';
    // ---------------- 1 arrival
    P.mus('m_opening', 0, 75, 1.0);
    P.seg('sky_descent', 10.3, { ch: 'arrival', in: 7.2 });
    P.line('i_sky', 1.0);
    P.title(7.0, 4.0, `<div class="fm-maintitle"><img src="${GAA.clubLogo(false)}" alt=""><b>${GAA.B.UP}</b><span>THE GREAT AUCTION CHAMPIONSHIP ${GAA.B.year}</span><em>DIE GROSSE AUKTIONSMEISTERSCHAFT ${GAA.B.year}</em></div>`, 'center');
    let t = P.t;
    P.seg('plaza_arrival', 6.3, { in: 1.2 });
    P.line('i_arrive', t + 0.6);
    P.amb = { t: P.t, gain: 0.55 };
    P.seg(F.clipName('hall_enter', n), 7.6, { banners: allBanners, in: 4.0 });
    P.sfx_(t + 1.0, 'crowdSwell', 6);
    // ---------------- 2 hosts + budget
    t = P.t;
    P.seg('stage_dolly', 5.6, { ch: 'hosts', in: 3.4, screen: { mode: 'title' } });
    P.sfx_(t + 150 / 24 - 3.4, 'hammer'); P.sfx_(t + 162 / 24 - 3.4, 'hammer');
    P.title(t + 0.6, 4.6, `<div class="fm-host l"><b>${esc(GAA.B.H1)}</b><span>${L('CHEFAUKTIONATOR', 'HEAD AUCTIONEER')}</span></div><div class="fm-host r"><b>${esc(GAA.B.H2)}</b><span>${L('CO-MODERATOR', 'CO-HOST')}</span></div>`, 'hosts');
    let e = P.line('i_welcome', t + 3.6);
    const bud = is1m ? 'i_budget_1m' : 'i_budget_x';
    P.seg('two_maaz', e - P.t + 0.2, { in: 1, screen: { mode: 'title' } });
    t = P.t;
    P.seg('screen_cu', slot(bud) + 0.8, { screen: { mode: 'budgets' } });
    e = P.line(bud, t + 0.3);
    // ---------------- 3 treasures
    t = P.t;
    P.seg('showcase', slot('i_showcase') + 1.4, { ch: 'treasures', in: 1.5 });
    P.line('i_showcase', t + 0.5);
    P.seg('locked_case_cu', 2.8, { in: 1.6 });
    P.sfx_(P.t - 2.6, 'mysteryIntro');
    // ---------------- 4 sealed demo
    t = P.t;
    P.seg('stage_watch', Math.max(slot('i_s_item') + 1, 7.5), { ch: 'sealed', screen: { mode: 'item', item: 'watch' }, demo: true });
    P.mus('m_demo', t, 999, 0.75);
    P.line('i_s_item', t + 0.4);
    t = P.t;
    const discussTeam = D.sealed.winner;
    P.seg('tblA_discuss', slot('i_s_rule') + 0.9, { banners: { 0: discussTeam }, demo: true });
    P.line('i_s_rule', t + 0.4);
    t = P.t;
    P.seg('affan_collect', 4.6, { in: 4.0, banners: { 0: discussTeam }, demo: true });
    P.seg('affan_laptop', 3.4, { in: 1, demo: true, title: 'private' });
    P.title(t + 4.7, 3.2, `<div class="fm-badge">🔒 ${L('PRIVATER SPIELLEITER-LAPTOP', 'PRIVATE HOST LAPTOP')}</div>`, 'hbadge');
    const tScr = P.t;
    e = P.line('i_s_screen', t + 0.5);
    P.seg('screen_cu', Math.max(e - P.t, 1.6) + slot('i_s_reveal_rule') + 0.4, { screen: { mode: 'status', t0: tScr, t1: Math.max(tScr + 2.2, e - 1.0) }, demo: true });
    P.line('i_s_reveal_rule', e + 0.2);
    t = P.t;
    P.seg('maaz_announce', 2.4, { demo: true, screen: { mode: 'status', t0: -99, t1: -98 } });
    e = P.line('i_s_reveal', t + 0.2);
    const tRev = P.t;
    P.seg('screen_cu', Math.max(3.4, e - P.t - 1.2), { in: 3, screen: { mode: 'bids', t0: tRev }, demo: true });
    P.sfx_(tRev + 0.3, 'drumroll');
    t = P.t;
    P.seg('hammer_cu', 1.9, { in: 0.7, demo: true });
    P.sfx_(t + (34 / 24) - 0.7, 'hammer');
    t = P.t;
    P.seg('tblA_cheer', 2.3, { banners: { 0: D.sealed.winner }, demo: true });
    P.sfx_(t + 0.4, 'cheer');
    t = P.t;
    P.seg('screen_cu', slot('i_s_value') + 0.8, { in: 6, screen: { mode: 'calc', t0: t, kind: 'sealed' }, demo: true });
    P.line('i_s_value', t + 0.3);
    // ---------------- 5 live demo
    t = P.t;
    P.seg('stage_shirt', Math.max(slot('i_l_item') + 0.8, 7.5), { ch: 'live', screen: { mode: 'item', item: 'shirt' }, demo: true });
    P.line('i_l_item', t + 0.3);
    t = P.t;
    const [a1, b1] = [D.live.steps[0][0], D.live.steps[1][0]];
    P.seg('tblA_paddle', 3.4, { in: 0.4, banners: { 0: a1 }, demo: true, live: { t0: t, steps: [0] } });
    e = P.line('i_l_b1', t + 0.5);
    P.sfx_(t + 1.3, 'kick');
    P.seg('tblB_paddle', 3.4, { in: 0.6, banners: { 1: b1 }, demo: true });
    P.sfx_(P.t - 2.4, 'kick');
    t = P.t;
    P.seg('affan_timer', Math.max(slot('i_l_timer') + 1.6, e - t + 0.2), { screen: { mode: 'live', t0: t, from: 7, ext: 5, steps: [0, 1, 2] }, demo: true });
    P.line('i_l_timer', Math.max(e, t) + 0.2);
    P.sfx_(t + 2.0, 'coin');
    t = P.t;
    P.seg('tblA_paddle', 2.6, { in: 1.0, banners: { 0: D.live.steps[3][0] }, demo: true });
    e = P.line('i_l_b2', t + 0.2);
    P.sfx_(t + 0.8, 'kick');
    P.seg('tblB_paddle', 2.6, { in: 1.0, banners: { 1: D.live.winner }, demo: true });
    P.sfx_(P.t - 1.8, 'kick');
    P.seg('screen_cu', Math.max(1.5, e - P.t - 1.8), { in: 2, screen: { mode: 'live', t0: t - 6, from: 7, ext: 5, steps: [0, 1, 2, 3, 4], countdown: true }, demo: true });
    t = P.t;
    P.seg('hammer_cu', 2.2, { in: 0.6, demo: true });
    P.sfx_(t + (34 / 24) - 0.6, 'hammer3');
    t = P.t;
    P.seg('screen_cu', slot('i_l_loss') + 0.6, { in: 8, screen: { mode: 'calc', t0: t, kind: 'live' }, demo: true });
    P.line('i_l_loss', t + 0.3);
    t = P.t;
    P.seg('tblB_groan', Math.max(slot('i_l_var') + 1.2, 5), { banners: { 1: D.live.winner }, demo: true });
    P.line('i_l_var', t + 0.6); P.sfx_(t + 0.3, 'groan'); P.sfx_(t + slot('i_l_var') + 0.7, 'scratch');
    // ---------------- 6 strategy + mode
    t = P.t;
    P.seg('two_affan', slot('i_strategy') + 0.8, { ch: 'strategy', screen: { mode: 'strategy' } });
    P.line('i_strategy', t + 0.3);
    t = P.t;
    const modeLine = cfg.style === 'hybrid' ? 'i_mode_hybrid' : cfg.style === 'live' ? 'i_mode_live' : 'i_mode_sealed';
    P.seg('two_maaz', slot(modeLine) + 0.8, { in: 5, screen: { mode: 'mode' } });
    P.line(modeLine, t + 0.3);
    // ---------------- 7 fast-forward montage
    t = P.t;
    P.mus('m_montage', t, 35, 1.0);
    const lots = [3, 5, 8, Math.max(9, cfg.rounds - 2)].filter((v, i, a) => v < cfg.rounds && a.indexOf(v) === i);
    const cuts = [['hammer_cu', 1.3, { in: 0.8 }], ['tblA_paddle', 1.3, { in: 0.8, banners: { 0: (D.winner + 1) % n } }], ['screen_cu', 1.3, { screen: { mode: 'ff', lot: lots[0] } }],
      ['tblB_cheer', 1.4, { banners: { 1: D.winner } }], ['tblA_groan', 1.4, { banners: { 0: (D.winner + 2) % n } }], ['screen_cu', 1.3, { in: 4, screen: { mode: 'ff', lot: lots[1] || 5 } }],
      ['hammer_cu', 1.1, { in: 0.9 }], ['tblA_cheer', 1.4, { banners: { 0: D.winner } }], ['locked_case_cu', 2.6, { in: 1.8, screen: null }]];
    cuts.forEach(([c, d, o], i) => P.seg(c, d, Object.assign({ demo: true }, i === 0 ? { ch: 'montage' } : {}, o)));
    P.line('i_montage', t + 0.3); P.line('i_montage2', P.t - 2.6);
    [0, 6].forEach(k => P.sfx_(t + cuts.slice(0, k).reduce((a, c) => a + c[1], 0) + 0.8, 'hammer'));
    // ---------------- 8 example result + trophy
    t = P.t;
    P.seg('hammer_cu', 1.5, { ch: 'result', in: 0.9, demo: true });
    P.sfx_(t + 0.6, 'hammer3'); P.sfx_(t + 1.3, 'finalWhistle');
    t = P.t;
    P.seg('screen_cu', slot('i_board') + 1.4, { screen: { mode: 'board', t0: t }, demo: true });
    P.line('i_board', t + 0.9);
    t = P.t;
    P.mus('m_trophy', t - 0.5, 30, 0.9);
    P.seg('winners_stand', 2.7, { in: 3.0, banners: { 0: D.winner }, demo: true });
    P.sfx_(t + 0.3, 'cheer');
    const lift = (GAA.FILM_CLIPS.stage_trophy && GAA.FILM_CLIPS.stage_trophy.t_lift ? GAA.FILM_CLIPS.stage_trophy.t_lift / 24 : 11);
    t = P.t;
    P.seg('stage_trophy', 6.5, { in: Math.max(0, lift - 4.5), screen: { mode: 'winner', demoWinner: true }, demo: true });
    P.line('i_example', t + 3.6);
    P.sfx_(t + 4.6, 'applause'); P.sfx_(t + 4.5, 'boom');
    P.seg('trophy_cu_lift', 2.8, { in: 1.2, demo: true });
    P.seg(F.clipName('hall_applause', n), 2.0, { in: 1, banners: allBanners, demo: true });
    // ---------------- 9 kick-off
    t = P.t;
    P.seg('two_maaz', slot('i_rules_known') + 0.5, { ch: 'kickoff', in: 3, screen: { mode: 'title' } });
    P.line('i_rules_known', t + 0.2);
    t = P.t;
    const fin = is1m ? 'i_final_1m' : 'i_final_x';
    P.seg('two_affan', slot(fin) + 0.5, { in: 2, screen: { mode: 'title' } });
    P.line(fin, t + 0.2);
    t = P.t;
    P.seg('stage_dolly', slot('i_ready') + 1.2, { in: 4.2, screen: { mode: 'title' } });
    e = P.line('i_ready', t + 0.2);
    P.sfx_(t + 150 / 24 - 4.2, 'hammer');
    t = P.t;
    P.seg(F.clipName('hall_wait', n), 3.2, { banners: allBanners, end: true });
    P.title(t, 999, `<div class="fm-final"><span>${L('DIE MANNSCHAFTEN SIND BEREIT.', 'THE TEAMS ARE READY.')}</span><b>${L('DIE MEISTERSCHAFT BEGINNT JETZT!', 'THE CHAMPIONSHIP STARTS NOW!')}</b></div>`, 'final');
    P.sfx_(t + 0.2, 'horn');
    P.dur = P.t;
    return P;
  };

  /* ---------------- outro: reads a frozen snapshot of the finished game ---------------- */
  function outroConfig() {
    const G = GAA.game.get(); const base = GAA.Outro.buildConfig(G);
    const P = GAA.game.purchases().map(r => ({ r, profit: r.actual - r.price }));
    const tIdx = id => G.teams.findIndex(t => t.id === id);
    const pick = (arr, f) => arr.reduce((b, x) => (b === null || f(x) > f(b) ? x : b), null);
    const hl = [];
    const big = pick(P, p => p.r.price); if (big) hl.push({ key: 'biggest', line: 'o_h_biggest', icon: '💶', team: tIdx(big.r.winnerId), item: big.r.item, price: big.r.price, actual: null, mood: 'up' });
    const best = pick(P.filter(p => p.profit > 0), p => p.profit); if (best && best !== big) hl.push({ key: 'best', line: 'o_h_best', icon: '💰', team: tIdx(best.r.winnerId), item: best.r.item, price: best.r.price, actual: best.r.actual, mood: 'up' });
    const worst = pick(P.filter(p => p.profit < 0), p => -p.profit); if (worst) hl.push({ key: 'worst', line: 'o_h_worst', icon: '⚽', team: tIdx(worst.r.winnerId), item: worst.r.item, price: worst.r.price, actual: worst.r.actual, mood: 'down' });
    const fight = pick(G.results.filter(r => r.winnerId && (r.nBids || 0) >= 4), r => r.nBids || 0);
    if (fight && hl.length < 4 && ![big, best, worst].some(x => x && x.r === fight)) hl.push({ key: 'fight', line: 'o_h_fight', icon: '🔥', team: tIdx(fight.winnerId), item: fight.item, price: fight.price, bids: fight.nBids, mood: 'up' });
    const fin = G.results.find(r => r.finale && r.winnerId);
    if (fin && hl.length < 5) hl.push({ key: 'finale', line: 'o_h_finale', icon: '👑', team: tIdx(fin.winnerId), item: fin.item, price: fin.price, actual: fin.actual, mood: fin.actual >= fin.price ? 'up' : 'down', legend: true });
    const top = base.standings[0];
    return Object.assign(base, {
      teams: G.teams.map(t => ({ id: t.id, name: t.name, color: t.color, captain: t.captain || '' })),
      highlights: hl.slice(0, 4), champIdx: base.champions.map(c => tIdx(c.id)), top,
      rows: base.standings.map(r => Object.assign({}, r, { i: tIdx(r.id), spent: GAA.game.purchases().filter(p => p.winnerId === r.id).reduce((a, p) => a + p.price, 0) })),
      unsold: G.results.filter(r => !r.winnerId).length
    });
  }
  F.outroConfig = outroConfig;

  F.buildOutro = function (c) {
    const P = Builder(), n = c.teams.length;
    const allBanners = {}; c.teams.forEach((_, i) => { allBanners[i] = i; });
    P.cfg = c; P.mode = 'outro'; P.amb = { t: 0, gain: 0.55 };
    const champ = c.champIdx[0] >= 0 ? c.champIdx[0] : 0, joint = c.champIdx.length > 1;
    // 1 final whistle
    let t = 0;
    P.seg('hammer_cu', 2.2, { ch: 'whistle', in: 0.6 }); P.sfx_(0.8, 'hammer3'); P.sfx_(1.5, 'finalWhistle');
    t = P.t;
    P.seg(F.clipName('hall_wait', n), slot('o_whistle') + 0.6, { banners: allBanners, screen: { mode: 'abpfiff' } });
    P.title(t, 4.2, `<div class="fm-abpfiff"><b>${L('ABPFIFF!', 'FINAL WHISTLE!')}</b><span>${L('DIE AUKTION IST BEENDET!', 'THE AUCTION IS OVER!')}</span></div>`, 'center');
    let e = P.line('o_whistle', t + 0.3);
    P.seg('two_maaz', slot('o_over') + 0.6, { screen: { mode: 'abpfiff' } }); P.line('o_over', e + 0.3);
    P.mus('m_outro', 0.5, 80, 0.8);
    // 2 highlights (only events that really happened)
    if (c.highlights.length) {
      t = P.t;
      P.seg('screen_cu', slot('o_h_intro') + 0.6, { ch: 'highlights', screen: { mode: 'hl_intro' } });
      P.line('o_h_intro', t + 0.2);
      const jokes = { worst: 'o_joke_owngoal', biggest: 'o_joke_kabine', best: null, fight: 'o_joke_cl', finale: null };
      let jokesLeft = 2;
      c.highlights.forEach((h, k) => {
        t = P.t;
        P.seg('screen_cu', slot(h.line) + (n > 4 ? 2.0 : 3.0), { in: (k * 3) % 9, screen: { mode: 'highlight', h, t0: t } });
        P.line(h.line, t + 0.3);
        P.sfx_(t + 0.2, h.mood === 'down' ? 'ooh' : 'hammer');
        const clip = h.mood === 'down' ? (k % 2 ? 'tblA_groan' : 'tblB_groan') : (k % 2 ? 'tblA_cheer' : 'tblB_cheer');
        const slotIdx = clip.startsWith('tblA') ? 0 : 1;
        t = P.t;
        const jk = jokesLeft > 0 ? jokes[h.key] : null;
        P.seg(clip, Math.max(n > 4 ? 2.4 : 3.2, jk ? slot(jk) + 1.0 : 0), { banners: { [slotIdx]: h.team } });
        P.sfx_(t + 0.3, h.mood === 'down' ? 'groan' : 'cheer');
        if (jk) { P.line(jk, t + 0.5); jokesLeft--; }
      });
    }
    // 3 the decision
    P.mus('m_demo', P.t, 999, 0.55);
    t = P.t;
    P.seg('trophy_spot', slot('o_decision') + 0.8, { ch: 'winner' }); P.line('o_decision', t + 0.3);
    t = P.t;
    const who = c.budget === 1000000 ? 'o_who_1m' : 'o_who_x';
    P.seg(F.clipName('hall_wait', n), slot(who) + 0.8, { in: 2, banners: allBanners, screen: { mode: 'suspense' } }); P.line(who, t + 0.3);
    t = P.t;
    const ch = joint ? 'o_champions_tie' : 'o_champions';
    P.seg('screen_cu', slot(ch) + 4.5, { in: 2, screen: { mode: 'champion', t0: t + slot(ch) + 0.6 } });
    P.sfx_(t + 0.2, 'drumroll'); e = P.line(ch, t + 0.3);
    P.sfx_(e + 0.4, 'victory'); P.sfx_(e + 0.5, 'applause');
    P.mus('m_trophy', e + 0.2, 60, 1.0);
    P.seg(F.clipName('hall_applause', n), 4.0, { banners: allBanners });
    // 4 trophy – the champion group walks up, receives and lifts the trophy (team identity from banner + stage screen)
    t = P.t;
    P.seg('winners_stand', 4.6, { ch: 'trophy', in: 2.4, banners: { 0: champ } });
    P.line('o_come_up', t + 0.3);
    const lift = (GAA.FILM_CLIPS.stage_trophy && GAA.FILM_CLIPS.stage_trophy.t_lift ? GAA.FILM_CLIPS.stage_trophy.t_lift / 24 : 11);
    t = P.t;
    P.seg('stage_trophy', 9.0, { in: Math.max(0, lift - 7.0), screen: { mode: 'winner' } });
    P.line('o_lift', t + 6.2); P.sfx_(t + 7.0, 'boom'); P.sfx_(t + 7.1, 'cheer');
    P.seg('trophy_cu_lift', 4.0, { in: 0.8 });
    P.seg(F.clipName('hall_applause', n), 3.2, { in: 3, banners: allBanners });
    // 5 awards for every team
    t = P.t;
    P.seg('two_affan', slot('o_awards') + 0.6, { ch: 'awards', screen: { mode: 'awards_title' } }); P.line('o_awards', t + 0.2);
    c.awards.forEach((a, k) => {
      t = P.t;
      const lid = 'o_aw_' + a.cat;
      P.seg('screen_cu', slot(lid) + (n > 6 ? 1.8 : 2.6), { in: (k * 2.5) % 9, screen: { mode: 'award', a, k, t0: t + slot(lid) + 0.2 } });
      e = P.line(lid, t + 0.2);
      P.sfx_(e + 0.1, (GAA.Outro.CATALOG[a.cat] || {}).sfx || 'cheer');
      const ti = Math.max(0, c.teams.findIndex(x => x.id === a.teams[0]));
      const neg = a.cat === 'owngoal';
      const clip = neg ? 'tblB_groan' : (k % 2 ? 'tblA_cheer' : 'tblB_cheer');
      P.seg(clip, n > 4 ? 1.7 : 2.8, { in: 0.6, banners: { [clip.startsWith('tblA') ? 0 : 1]: ti } });
    });
    // 6 thanks
    t = P.t;
    P.mus('m_outro', t - 1, 80, 0.85);
    P.seg('two_maaz', slot('o_thanks') + 0.6, { ch: 'thanks', screen: { mode: 'title' } }); P.line('o_thanks', t + 0.2);
    t = P.t;
    P.seg('two_affan', slot('o_thanks2') + 0.6, { screen: { mode: 'title' } }); P.line('o_thanks2', t + 0.2);
    t = P.t;
    P.seg(F.clipName('hall_applause', n), 5.5, { in: 1.5, banners: allBanners, end: true });
    P.title(t, 999, `<div class="fm-thanks"><img src="${GAA.clubImg('team')}" alt=""><b>${L('FROHE WEIHNACHTEN, CHRISTMAS UNITED!', 'MERRY CHRISTMAS, CHRISTMAS UNITED!')}</b><span>CHRISTMAS UNITED · AUCTION CHAMPIONS 2026: ${c.champIdx.map(i => esc((c.teams[i] || {}).name)).join(' & ')}</span></div>`, 'final');
    P.dur = P.t;
    return P;
  };

  /* =================================================================== SCREEN + BANNER CONTENT
     Elements may carry data-at="<global seconds>" (shown from then on, seek-safe) and
     data-count="from|to|at|dur" (animated euro counter). Screen design size 1600×900, banner 1200×800. */
  const at = (sec, cls = '') => `data-at="${sec.toFixed(2)}" class="fa ${cls}"`;
  const cnt = (from, to, a, d) => `data-count="${from}|${to}|${a.toFixed(2)}|${d}"`;
  const logo = () => `<img class="fs-logo" src="${GAA.clubLogo(false)}" alt="">`;
  const demoTag = () => `<div class="fs-demo">${L('DEMONSTRATION', 'DEMONSTRATION')}</div>`;
  const tchip = (t, extra = '') => `<span class="fs-team" style="--tc:${t.color}">${esc(t.name)}${extra}</span>`;

  function screenHTML(P, seg) {
    const s = seg.screen; if (!s) return '';
    const c = P.cfg, D = P.demo, T0 = seg.start, fmtE = n => fmt(n, F.lang);
    const teams = c.teams;
    switch (s.mode) {
      case 'title': return `<div class="fs fs-title">${logo()}<b>${GAA.B.UP}</b><span>THE GREAT AUCTION CHAMPIONSHIP ${GAA.B.year}</span><em>DIE GROSSE AUKTIONSMEISTERSCHAFT ${GAA.B.year}</em></div>`;
      case 'budgets': {
        const rows = teams.map((tm, i) => `<div ${at(T0 + 0.6 + i * 0.35, 'fs-row')}>${tchip(tm)}<b ${cnt(0, c.budget, T0 + 0.8 + i * 0.35, 1.6)}>${fmtE(c.budget)}</b></div>`).join('');
        return `<div class="fs fs-budgets ${teams.length > 6 ? 'dense' : ''}"><h2>${L('STARTKAPITAL', 'STARTING BUDGET')}</h2><div class="fs-rows">${rows}</div>
          <div ${at(T0 + 3.2, 'fs-goal')}>🎯 ${L('Ziel: der höchste Gesamtgewinn', 'Goal: the highest total profit')}</div></div>`;
      }
      case 'item': {
        const sealed = s.item === 'watch';
        return `<div class="fs fs-item">${demoTag()}<div class="fs-img"><img src="assets/images/cinema/demo_${s.item}.jpg" alt=""></div>
          <div class="fs-itxt"><div class="fs-fmt ${sealed ? 'sealed' : 'live'}">${sealed ? '🔒 ' + L('GESCHLOSSENES GEBOT', 'SEALED BID') + '<small>SEALED BID</small>' : '🔨 ' + L('OFFENE LIVE-AUKTION', 'OPEN LIVE AUCTION') + '<small>OPEN LIVE AUCTION</small>'}</div>
          <h2>${sealed ? L('Goldene Taschenuhr', 'Golden pocket watch') : L('Vintage-Fußballtrikot', 'Vintage football shirt')}</h2>
          <div class="fs-est">${L('Schätzwert', 'Estimate')}<b>${fmtE(sealed ? D.sealed.estimate : D.live.estimate)}</b></div>
          <div class="fs-fict">${L('Fiktives Demo-Objekt – nicht im Katalog', 'Fictional demo item – not in the catalogue')}</div></div></div>`;
      }
      case 'status': {
        const k = teams.length, span = Math.max(0.5, (s.t1 - s.t0));
        const rows = teams.map((tm, i) => { const ta = s.t0 + span * (i + 1) / (k + 0.5);
          return `<div class="fs-row">${tchip(tm)}<span class="fs-st"><i ${at(-1, 'wait')} data-until="${ta.toFixed(2)}">⏳ ${L('wartet …', 'waiting …')}</i><i ${at(ta, 'in')}>🔒 ${L('Gebot abgegeben', 'Bid submitted')}</i></span></div>`; }).join('');
        const counters = teams.map((_, i) => { const ta = s.t0 + span * (i + 1) / (k + 0.5); const nx = i + 1 < k ? s.t0 + span * (i + 2) / (k + 0.5) : 1e9;
          return `<b ${at(ta, 'fs-n')} data-until="${nx.toFixed(2)}">${L(`${i + 1} VON ${k} TEAMS BEREIT`, `${i + 1} OF ${k} TEAMS READY`)}</b>`; }).join('');
        return `<div class="fs fs-status ${k > 6 ? 'dense' : ''}">${demoTag()}<h2>🔒 ${L('GESCHLOSSENES GEBOT', 'SEALED BID')} · ${L('Beträge geheim', 'amounts secret')}</h2><div class="fs-rows">${rows}</div>
          <div class="fs-ready"><b ${at(-1, 'fs-n')} data-until="${(s.t0 + span / (k + 0.5)).toFixed(2)}">${L(`0 VON ${k} TEAMS BEREIT`, `0 OF ${k} TEAMS READY`)}</b>${counters}</div></div>`;
      }
      case 'bids': {
        const order = teams.map((_, i) => i).sort((a, b) => D.sealed.bids[a] - D.sealed.bids[b]);
        const rows = order.map((i, k) => `<div ${at(s.t0 + 0.6 + k * 0.45, 'fs-row' + (i === D.sealed.winner ? ' win' : ''))}>${tchip(teams[i])}<b>${fmtE(D.sealed.bids[i])}</b></div>`).join('');
        const tw = s.t0 + 0.6 + order.length * 0.45 + 0.4;
        return `<div class="fs fs-bids ${teams.length > 6 ? 'dense' : ''}">${demoTag()}<h2>🔓 ${L('ALLE GEBOTE AUFGEDECKT', 'ALL BIDS REVEALED')}</h2><div class="fs-rows">${rows}</div>
          <div ${at(tw, 'fs-sold')}>${L('HÖCHSTES GÜLTIGES GEBOT', 'HIGHEST VALID BID')}: ${tchip(teams[D.sealed.winner])} <b>${fmtE(D.sealed.price)}</b></div></div>`;
      }
      case 'calc': {
        const S_ = s.kind === 'sealed', d = S_ ? D.sealed : D.live, tm = teams[d.winner];
        const t0 = s.t0;
        return `<div class="fs fs-calc ${S_ ? '' : 'neg'}">${demoTag()}<h2>${tchip(tm)}</h2>
          <div class="fs-cgrid"><div ${at(t0 + 0.3)}><span>${L('Schätzwert', 'Estimate')}</span><b>${fmtE(d.estimate)}</b></div>
          <div ${at(t0 + 0.9)}><span>${L('Zuschlag (Kaufpreis)', 'Winning bid (price)')}</span><b>${fmtE(d.price)}</b></div>
          <div ${at(t0 + 2.4, 'big')}><span>${L('Tatsächlicher Wert', 'Actual value')}</span><b>${fmtE(d.actual)}</b></div></div>
          <div ${at(t0 + 3.6, 'fs-formula')}>${fmtE(d.actual)} − ${fmtE(d.price)} = <b>${eurS(d.profit).replace(/[\d.,]+\s?€/, fmtE(Math.abs(d.profit)))}</b></div>
          <div ${at(t0 + 4.4, 'fs-budgetline')}>${L('Restbudget', 'Remaining budget')} <b ${cnt(c.budget, c.budget - d.price, t0 + 4.6, 1.2)}>${fmtE(c.budget)}</b>
            · ${L('Gewinn', 'Profit')} <b class="${d.profit >= 0 ? 'pos' : 'neg'}" ${cnt(0, d.profit, t0 + 4.8, 1.2)}>0</b></div></div>`;
      }
      case 'live': {
        const steps = D.live.steps; const k = s.steps.length;
        const rows = s.steps.map((j, x) => { const ta = s.t0 + 0.3 + x * 1.9, tn = x + 1 < k ? s.t0 + 0.3 + (x + 1) * 1.9 : 1e9;
          return `<div ${at(ta, 'fs-cur')} data-until="${tn.toFixed(2)}">${tchip(teams[steps[j][0]])}<b>${fmtE(steps[j][1])}</b></div>`; }).join('');
        return `<div class="fs fs-live">${demoTag()}<h2>🔨 ${L('OFFENE LIVE-AUKTION', 'OPEN LIVE AUCTION')}</h2>
          <div class="fs-livegrid"><div class="fs-curbox"><label>${L('Höchstes Gebot', 'Highest bid')}</label>${rows}</div>
          <div class="fs-timer" data-timer="${s.t0}|${s.from}|${s.ext}|${s.countdown ? 1 : 0}"><b>7</b><span>${L('Sek.', 'sec')}</span><em class="plus">+5 ${L('SEKUNDEN', 'SECONDS')}</em><em class="sold">${L('VERKAUFT!', 'SOLD!')}</em></div></div></div>`;
      }
      case 'strategy': return `<div class="fs fs-strat"><h2>${L('NICHT JEDES LOS BRINGT GEWINN', 'NOT EVERY LOT MAKES A PROFIT')}</h2><div class="fs-tips">
          <div ${at(T0 + 1.0)}>🎯 ${L('Schätzwert ≠ wahrer Wert', 'Estimate ≠ actual value')}</div><div ${at(T0 + 3.2)}>💎 ${L('Echte Schätze', 'Genuine treasures')}</div>
          <div ${at(T0 + 4.8)}>🪤 ${L('Finanzielle Eigentore', 'Financial own goals')}</div><div ${at(T0 + 7.0)}>🧠 ${L('Mit Köpfchen bieten – Budget einteilen', 'Bid smart – pace your budget')}</div></div></div>`;
      case 'mode': {
        const st = c.style;
        const nm = st === 'hybrid' ? L('GEMISCHTE AUKTION', 'HYBRID AUCTION') : st === 'live' ? L('OFFENE LIVE-AUKTION', 'OPEN LIVE AUCTION') : L('GESCHLOSSENES GEBOT', 'SEALED BID');
        return `<div class="fs fs-mode"><label>${L('HEUTE ABEND', 'TONIGHT')}</label><b>${st === 'hybrid' ? '🔀' : st === 'live' ? '🔨' : '🔒'} ${nm}</b>
          ${st === 'hybrid' ? `<span>${L(`ca. ${c.livePct} % live · Format vor jedem Los auf der Leinwand`, `about ${c.livePct} % live · format shown before every lot`)}</span>` : ''}
          <em>${c.rounds} ${L('Lose', 'lots')} · ${fmtE(c.budget)} ${L('pro Team', 'per team')}${st !== 'sealed' ? ` · ${c.timer} s + 5 s ${L('pro Gebot', 'per bid')}` : ''}</em></div>`;
      }
      case 'ff': return `<div class="fs fs-ff">${demoTag()}<b>${L('LOS', 'LOT')} ${s.lot}</b><span>/ ${c.rounds}</span><em>⏩</em></div>`;
      case 'board': {
        const B = D.board;
        const rows = B.map((r, k) => `<tr ${at(s.t0 + 0.4 + (B.length - 1 - k) * 0.3, k === 0 ? 'win' : '')}><td>${k + 1}</td><td>${tchip(r)}</td><td>${fmtE(r.spent)}</td><td>${fmtE(r.remaining)}</td><td>${fmtE(r.value)}</td><td class="${r.profit >= 0 ? 'pos' : 'neg'}">${eurS(r.profit).replace(/[\d.,]+\s?€/, fmtE(Math.abs(r.profit)))}</td></tr>`).join('');
        return `<div class="fs fs-board ${B.length > 6 ? 'dense' : ''}"><h2>${L('BEISPIELERGEBNIS', 'EXAMPLE RESULT')} <small>DEMONSTRATION RESULTS</small></h2>
          <table><thead><tr><th>#</th><th>Team</th><th>${L('Ausgaben', 'Spent')}</th><th>${L('Restbudget', 'Remaining')}</th><th>${L('Tats. Wert', 'Actual value')}</th><th>${L('Gesamtgewinn', 'Total profit')}</th></tr></thead><tbody>${rows}</tbody></table>
          <div ${at(s.t0 + 2.4, 'fs-formula')}>${L('GESAMTGEWINN = TATSÄCHLICHER WERT − KAUFPREIS', 'TOTAL PROFIT = ACTUAL VALUE − PURCHASE PRICE')}</div></div>`;
      }
      case 'winner': {
        if (s.demoWinner) { const r = D.board[0];
          return `<div class="fs fs-winner">${demoTag()}${logo()}<span>${GAA.B.UP} · AUCTION CHAMPIONS ${GAA.B.year}</span><b style="--tc:${r.color}">${esc(r.name)}</b><em>${L('Beispiel – sagt nichts über den echten Sieger aus', 'Example only – it does not predict the real winner')}</em></div>`; }
        const ix = c.champIdx; const r0 = c.rows.find(r => r.i === ix[0]) || c.rows[0];
        return `<div class="fs fs-winner">${logo()}<span>${GAA.B.UP} · AUCTION CHAMPIONS ${GAA.B.year}</span><b>${ix.map(i => `<i style="--tc:${c.teams[i].color}">${esc(c.teams[i].name)}</i>`).join('<small>&amp;</small>')}</b>
          <em class="fs-profit">${L('Gesamtgewinn', 'Total profit')} ${eurS(r0.net).replace(/[\d.,]+\s?€/, fmtE(Math.abs(r0.net)))}</em></div>`;
      }
      case 'abpfiff': return `<div class="fs fs-title">${logo()}<b>${L('ABPFIFF!', 'FINAL WHISTLE!')}</b><span>${L('DIE AUKTION IST BEENDET!', 'THE AUCTION IS OVER!')}</span></div>`;
      case 'hl_intro': return `<div class="fs fs-title"><b>${L('DIE HÖHEPUNKTE DES ABENDS', 'HIGHLIGHTS OF THE NIGHT')}</b><span>${GAA.B.UP} ${GAA.B.year}</span></div>`;
      case 'highlight': {
        const h = s.h, tm = teams[h.team] || teams[0];
        const title = { biggest: L('Teuerster Zuschlag', 'Biggest winning bid'), best: L('Bestes Geschäft', 'Best deal'), worst: L('Teuerster Fehlgriff', 'Most expensive mistake'), fight: L('Umkämpftestes Los', 'Most contested lot'), finale: L('Das legendäre Finale', 'The legendary finale') }[h.key];
        const nm = h.item ? esc(GAA.tr(h.item.name)) : '';
        return `<div class="fs fs-hl ${h.mood}"><div class="fs-hicon">${h.icon}</div><h2>${title}</h2><div class="fs-hname">${nm}</div>${tchip(tm)}
          <div class="fs-hnums"><div ${at(s.t0 + 0.8)}><span>${L('Kaufpreis', 'Price')}</span><b>${fmtE(h.price)}</b></div>
          ${h.actual != null ? `<div ${at(s.t0 + 1.6)}><span>${L('Tatsächlicher Wert', 'Actual value')}</span><b>${fmtE(h.actual)}</b></div><div ${at(s.t0 + 2.4, h.actual - h.price >= 0 ? 'pos' : 'neg')}><span>${L('Ergebnis', 'Result')}</span><b>${eurS(h.actual - h.price).replace(/[\d.,]+\s?€/, fmtE(Math.abs(h.actual - h.price)))}</b></div>` : ''}
          ${h.bids ? `<div ${at(s.t0 + 1.6)}><span>${L('Gebote', 'Bids')}</span><b>${h.bids}</b></div>` : ''}</div></div>`;
      }
      case 'suspense': return `<div class="fs fs-title fs-suspense">${logo()}<b>?</b><span>${L('WER WIRD AUKTIONSMEISTER 2026?', 'WHO WILL BE AUCTION CHAMPION 2026?')}</span></div>`;
      case 'champion': {
        const ix = c.champIdx; const rows = ix.map(i => c.rows.find(r => r.i === i)).filter(Boolean);
        const r0 = rows[0] || c.rows[0];
        return `<div class="fs fs-champ"><div ${at(-1, 'fs-drum')} data-until="${s.t0.toFixed(2)}">🥁</div>
          <div ${at(s.t0, 'fs-cbox')}>${logo()}<span>${GAA.B.UP} · AUCTION CHAMPIONS ${GAA.B.year}</span>
            <b>${ix.map(i => `<i style="--tc:${c.teams[i].color}">${esc(c.teams[i].name)}</i>`).join('<small>&amp;</small>')}</b>
            <div class="fs-cstats"><div><span>${L('Gesamtgewinn', 'Total profit')}</span><b>${eurS(r0.net).replace(/[\d.,]+\s?€/, fmtE(Math.abs(r0.net)))}</b></div>
            <div><span>${L('Portfolio-Wert', 'Portfolio value')}</span><b>${fmtE(r0.portfolio)}</b></div><div><span>${L('Ausgaben', 'Spent')}</span><b>${fmtE(r0.spent)}</b></div>
            <div><span>${L('Restbudget', 'Remaining')}</span><b>${fmtE(r0.cash)}</b></div><div><span>${L('Objekte', 'Items')}</span><b>${r0.count}</b></div></div></div></div>`;
      }
      case 'awards_title': return `<div class="fs fs-title">${logo()}<b>${L('AUSZEICHNUNGEN', 'AWARDS')}</b><span>${L('Für jedes Team', 'For every team')}</span></div>`;
      case 'award': {
        const a = s.a, C = GAA.Outro.CATALOG[a.cat] || {};
        const h = { curL: () => F.lang, eur: n => fmt(n, F.lang), eurS: n => eurS(n).replace(/[\d.,]+\s?€/, fmt(Math.abs(n), F.lang)), tr: o => GAA.tr(o), sayEur: n => fmt(n, F.lang) };
        const title = (a.joint && C.tj ? C.tj : C.t || ['', ''])[F.lang === 'en' ? 1 : 0];
        let stat = ''; try { stat = C.stat ? C.stat(a, h)[F.lang === 'en' ? 1 : 0] : ''; } catch (e) { stat = ''; }
        const tms = a.teams.map(id => teams.find(x => x.id === id)).filter(Boolean);
        return `<div class="fs fs-award fx-${C.fx || 'gold'}"><div class="fs-ahead">${L('Auszeichnung', 'Award')} ${s.k + 1} / ${c.awards.length}</div><div class="fs-aicon">${C.icon || '🏆'}</div><h2>${esc(title)}</h2>
          <div ${at(s.t0, 'fs-ateams')}>${tms.map(x => tchip(x)).join(' ')}</div><div ${at(s.t0 + 0.7, 'fs-astat')}>${esc(stat)}</div></div>`;
      }
    }
    return '';
  }
  F._screenHTML = screenHTML;

  function clubBannerHTML() {
    return `<div class="fb fb-club" style="--tc:#13236e"><div class="fb-in"><img src="${GAA.clubLogo(false)}" alt=""><b>${GAA.B.UP}</b><span>${GAA.B.year}</span></div></div>`;
  }
  function bannerHTML(tm) {
    if (!tm) return '';
    return `<div class="fb" style="--tc:${tm.color}"><div class="fb-in"><img src="${GAA.clubLogo(false)}" alt=""><b>${esc(tm.name)}</b>${tm.captain ? `<span><i class="cap">C</i>${esc(tm.captain)}</span>` : ''}</div></div>`;
  }

  /* =================================================================== PLAYER */
  Object.assign(F, { mode: 'intro', P: null, t: 0, playing: false, segIx: -1, vol: 1, muted: false, subs: true, subSize: 'm',
    lang: 'de', subLang: 'de', reachedEnd: false, raf: 0, last: 0, audio: {}, music: {}, lineEls: {}, returnTo: 'auction', preview: false, remote: null, idle: 0 });

  F.open = function (opts = {}) {
    const S = GAA.settings;
    F.mode = opts.mode === 'outro' ? 'outro' : 'intro';
    F.preview = !!opts.preview; F.returnTo = opts.returnTo || (F.mode === 'outro' ? 'final' : 'auction');
    F.lang = S.introLang === 'en' || S.introLang === 'de' ? S.introLang : (GAA.lang === 'en' ? 'en' : 'de');
    F.subLang = S.introSubLang === 'en' || S.introSubLang === 'de' ? S.introSubLang : F.lang;
    F.subs = S.introSubtitles !== false; F.subSize = S.introSubSize || 'm';
    F.vol = S.introVolume != null ? S.introVolume : 1;
    F.cfg = F.mode === 'outro' ? outroConfig() : introConfig();
    F.build();
    F.t = 0; F.reachedEnd = false; F.segIx = -1;
    GAA.UI.go('film');
    F.play();
    if (GAA.Dual) GAA.Dual.filmEvent('open');
  };
  F.build = function () {
    F.P = F.mode === 'outro' ? F.buildOutro(F.cfg) : F.buildIntro(F.cfg);
    F.P.segs.forEach(s => loadAnchors(s.clip));
  };
  F.render = function () {
    const P = F.P; const ch = P.chapters;
    const chName = k => ({ arrival: L('Ankunft', 'Arrival'), hosts: L('Gastgeber', 'Hosts'), treasures: L('Schätze', 'Treasures'), sealed: L('Geschlossenes Gebot', 'Sealed bid'),
      live: L('Live-Auktion', 'Live auction'), strategy: L('Strategie', 'Strategy'), montage: L('Zeitraffer', 'Fast forward'), result: L('Beispielergebnis', 'Example result'),
      kickoff: L('Anpfiff', 'Kick-off'), whistle: L('Abpfiff', 'Final whistle'), highlights: L('Höhepunkte', 'Highlights'), winner: L('Der Sieger', 'The champion'),
      trophy: L('Pokal', 'Trophy'), awards: L('Auszeichnungen', 'Awards'), thanks: L('Danke', 'Thank you') }[k] || k);
    return `<div class="film ${F.subs ? '' : 'nosubs'} sub-${F.subSize} ${GAA.Dual && GAA.Dual.role === 'audience' ? 'audience' : ''}" id="film">
      <div class="film-frame" id="fmFrame">
        <video class="fm-vid" id="fmV0" playsinline preload="auto" muted></video><video class="fm-vid" id="fmV1" playsinline preload="auto" muted></video>
        <div class="fm-layer" id="fmScreen"></div><div class="fm-banners" id="fmBanners"></div>
        <div class="fm-titles" id="fmTitles"></div><div class="fm-demo-tag" id="fmDemo">${L('DEMONSTRATION – nur ein Beispiel', 'DEMONSTRATION – example only')}</div>
        <div class="fm-sub" id="fmSub"></div>
        ${F.mode === 'intro' ? `<div class="fm-end" id="fmEnd"><button class="btn gold big" data-act="film-begin">🔨 ${L('DIE AUKTION BEGINNT!', 'START THE AUCTION!')}</button><small>${L('Start nur durch den Spielleiter', 'Started by the host only')}</small></div>`
          : `<div class="fm-end" id="fmEnd"><button class="btn gold big" data-act="film-begin">📊 ${L('ZUM ENDSTAND', 'FINAL STANDINGS')}</button></div>`}
      </div>
      <div class="fm-ctrl" id="fmCtrl">
        <div class="fm-track" id="fmTrack"><div class="fm-fill" id="fmFill"></div>${ch.map(c => `<i class="fm-chm" style="left:${(c.t / P.dur) * 100}%" title="${esc(chName(c.key))}"></i>`).join('')}</div>
        <div class="fm-row">
          <button class="fm-b" data-act="film-play" id="fmPlay" title="Play/Pause (Space)">⏸</button>
          <button class="fm-b" data-act="film-back" title="−10 s (←)">⏪</button><button class="fm-b" data-act="film-fwd" title="+10 s (→)">⏩</button>
          <button class="fm-b" data-act="film-replay" title="${L('Von vorn', 'Replay')}">⟲</button>
          <span class="fm-time" id="fmTime">0:00 / ${mmss(P.dur)}</span><span class="fm-chap" id="fmChap"></span>
          <span class="fm-sp"></span>
          <span class="fm-lbl">🎙</span>${['de', 'en'].map(l => `<button class="fm-b sm ${F.lang === l ? 'on' : ''}" data-act="film-lang" data-lang="${l}">${l.toUpperCase()}</button>`).join('')}
          <span class="fm-lbl">CC</span>${['de', 'en'].map(l => `<button class="fm-b sm ${F.subLang === l && F.subs ? 'on' : ''}" data-act="film-sublang" data-lang="${l}">${l.toUpperCase()}</button>`).join('')}
          <button class="fm-b sm ${!F.subs ? 'on' : ''}" data-act="film-subs" title="${L('Untertitel aus/an (C)', 'Subtitles on/off (C)')}">✕</button>
          ${['s', 'm', 'l', 'xl'].map(z => `<button class="fm-b sm ${F.subSize === z ? 'on' : ''}" data-act="film-subsize" data-size="${z}">${z === 's' ? 'A−' : z === 'm' ? 'A' : z === 'l' ? 'A+' : 'A++'}</button>`).join('')}
          <button class="fm-b" data-act="film-mute" id="fmMute">${F.muted ? '🔇' : '🔊'}</button><input type="range" id="fmVol" min="0" max="1" step="0.05" value="${F.vol}">
          <button class="fm-b" data-act="fullscreen" title="F">⛶</button>
          <button class="fm-b skip" data-act="film-skip">${L('Überspringen', 'Skip')} ⏭</button>
        </div></div></div>`;
  };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  F.afterRender = function () {
    F.vEls = [$('#fmV0'), $('#fmV1')]; F.front = 0; F.loaded = [null, null];
    const tr = $('#fmTrack'); if (tr) tr.addEventListener('pointerdown', e => { const r = tr.getBoundingClientRect(); F.seek(((e.clientX - r.left) / r.width) * F.P.dur); });
    const v = $('#fmVol'); if (v) v.addEventListener('input', () => { F.setVolume(+v.value); });
    const fr = $('#fmFrame'); if (fr) { const ro = new ResizeObserver(() => F.layout()); ro.observe(fr); F.ro = ro; }
    document.addEventListener('mousemove', F.bump);
    F.segIx = -1; F.layout(); F.sync(true);
    if (!F.raf) { F.last = performance.now(); F.raf = requestAnimationFrame(F.tick); }
  };
  F.bump = () => { const c = $('#film'); if (!c) return; c.classList.remove('idle'); clearTimeout(F.idle); F.idle = setTimeout(() => { if (F.playing) c.classList.add('idle'); }, 2600); };
  F.layout = function () {
    const fr = $('#fmFrame'); if (!fr) return; F.W = fr.clientWidth; F.H = fr.clientHeight;
  };

  /* ---------------- timeline helpers ---------------- */
  const segAt = t => { const S = F.P.segs; for (let i = 0; i < S.length; i++) if (t < S[i].start + S[i].dur) return i; return S.length - 1; };
  function clipTime(seg, t) {
    const local = Math.max(0, t - seg.start), rate = 1, len = clipDur(seg.clip) || 1;
    let ct = Math.max(clipOff(seg.clip), seg.in) + local * rate;
    const st = Math.max(clipOff(seg.clip), seg.in);
    if (ct > len - 0.05) ct = seg.loop === false ? len - 0.05 : (st + ((ct - st) % Math.max(0.5, len - st)));
    return Math.min(ct, len - 0.04);
  }
  /* clips may be rendered from a later start frame (f0) to save render time: logical clip time keeps the
     original frame numbering, the <video> element plays from 0 */
  const clipOff = clip => { const c = GAA.FILM_CLIPS[clip]; return c && c.f0 ? (c.f0 - 1) / (c.fps || FPS) : 0; };
  const vtime = (clip, ct) => Math.max(0, ct - clipOff(clip));
  const src = clip => { const c = GAA.FILM_CLIPS[clip]; return ROOT + 'clips/' + ((c && c.file) || (clip + '.mp4')); };

  /* ---------------- per-frame update ---------------- */
  F.tick = function (now) {
    F.raf = requestAnimationFrame(F.tick);
    const dt = Math.min(0.25, (now - F.last) / 1000); F.last = now;
    if (GAA.UI.screen !== 'film' || !F.P) return;
    const prev = F.t;
    if (F.playing) {
      F.t = Math.min(F.P.dur, F.t + dt);
      // fire sound effects crossed in this frame
      for (const s of F.P.sfx) if (s.t > prev && s.t <= F.t && !F.muted && !(GAA.Dual && GAA.Dual.hostSilent && GAA.Dual.hostSilent())) { try { GAA.sfx(s.name, s.arg); } catch (e) {} }
      if (F.t >= F.P.dur) F.end();
    }
    F.sync(false, dt);
  };

  F.sync = function (hard, dt = 0) {
    const P = F.P; if (!P || !F.vEls || !F.vEls[0]) return;
    const i = segAt(F.t), seg = P.segs[i];
    if (i !== F.segIx) activate(i, hard);
    // video
    const v = F.vEls[F.front], want = clipTime(seg, F.t), vw = vtime(seg.clip, want);
    if (v && v.readyState >= 1) {
      // keep picture and timeline together without seeking during playback (seeks cause visible stalls):
      // small drift is absorbed by a gentle playback-rate nudge, only a real jump (> 0.6 s) seeks
      const drift = vw - v.currentTime;
      if (!F.playing) { if (Math.abs(drift) > 0.04) { try { v.currentTime = vw; } catch (e) {} } }
      else if (Math.abs(drift) > 0.6) { try { v.currentTime = vw; } catch (e) {} }
      v.playbackRate = F.playing ? Math.max(0.92, Math.min(1.08, 1 + drift * 0.5)) : 1;
      if (F.playing && v.paused && !F.reachedEnd) v.play().catch(() => {});
      if (!F.playing && !v.paused) v.pause();
    }
    // preload next clip into the back buffer
    const nx = P.segs[i + 1];
    if (nx && seg.start + seg.dur - F.t < 3.0) {
      const b = F.vEls[1 - F.front], key = nx.clip + '@' + nx.start;
      if (F.loaded[1 - F.front] !== key) { F.loaded[1 - F.front] = key; if (!b.src.endsWith(src(nx.clip))) b.src = src(nx.clip); b.currentTime = vtime(nx.clip, nx.in); b.pause(); }
    }
    overlays(seg, want);
    fx(seg);
    audio(dt, hard);
    ui();
  };

  function activate(i, hard) {
    const P = F.P, seg = P.segs[i];
    const back = 1 - F.front, b = F.vEls[back], key = seg.clip + '@' + seg.start;
    if (F.loaded[back] === key && b.readyState >= 2) {
      F.front = back;
    } else {
      const v = F.vEls[F.front];
      if (!v.src.endsWith(src(seg.clip))) v.src = src(seg.clip);
      F.loaded[F.front] = key;
      const go = () => { try { v.currentTime = vtime(seg.clip, clipTime(seg, F.t)); } catch (e) {} };
      if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true });
    }
    F.vEls.forEach((v, k) => { v.classList.toggle('on', k === F.front); if (k !== F.front) v.pause(); });
    F.segIx = i;
    // the stage screen is a transparent hole in the 3D video: always fill it (title card when the segment has no content)
    const sc = $('#fmScreen'); if (sc) { const sseg = seg.screen ? seg : Object.assign({}, seg, { screen: { mode: 'title' } }); sc.innerHTML = `<div class="fs-wrap">${screenHTML(P, sseg)}</div>`; sc._seg = seg; }
    const bn = $('#fmBanners'); if (bn) { bn.innerHTML = ''; bn._seg = seg; }
    const dm = $('#fmDemo'); if (dm) dm.classList.toggle('on', !!seg.demo);
    F._titleKey = null;
    if (GAA.Dual) GAA.Dual.filmEvent('seg');
  }

  function quad(arr) {   // anchor sample -> px quad in the film frame
    const W = F.W, H = F.H; return [arr[0] * W, arr[1] * H, arr[2] * W, arr[3] * H, arr[4] * W, arr[5] * H, arr[6] * W, arr[7] * H];
  }
  // a projected quad is only drawn when it is convex, finite and overlaps the frame: anchors behind or beside the
  // camera project to wild coordinates, and a CSS homography of those turns into a huge distorted overlay
  function sane(a) {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (let i = 0; i < 8; i++) if (!(a[i] > -8 && a[i] < 8)) return false;
    for (let i = 0; i < 4; i++) { x0 = Math.min(x0, a[2 * i]); x1 = Math.max(x1, a[2 * i]); y0 = Math.min(y0, a[2 * i + 1]); y1 = Math.max(y1, a[2 * i + 1]); }
    if (x1 < 0 || x0 > 1 || y1 < 0 || y0 > 1) return false;      // entirely outside the frame: nothing to draw
    let sgn = 0;
    for (let i = 0; i < 4; i++) {
      const x0 = a[2 * i], y0 = a[2 * i + 1], x1 = a[(2 * i + 2) % 8], y1 = a[(2 * i + 3) % 8], x2 = a[(2 * i + 4) % 8], y2 = a[(2 * i + 5) % 8];
      const c = (x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1);
      if (Math.abs(c) < 1e-9) continue; const sg = c > 0 ? 1 : -1;
      if (sgn && sg !== sgn) return false; sgn = sg;
    }
    return true;
  }
  function sample(clip, name, ct) {
    const A = F.anchors[clip]; if (!A || !A.anchors[name]) return null;
    const fr = Math.round(ct * (A.fps || 24)) + 1;                       // logical frame (1-based, original numbering)
    const idx = Math.max(0, Math.min(A.anchors[name].length - 1, Math.round((fr - (A.f0 || 1)) / (A.every || 1))));
    return A.anchors[name][idx];
  }
  function overlays(seg, ct) {
    const sc = $('#fmScreen'), bn = $('#fmBanners'); if (!sc || !bn) return;
    // stage screen
    const w = sc.firstElementChild;
    if (w) {
      const s = sample(seg.clip, 'ANCHOR_SCREEN', ct);
      if (s && s[8] && sane(s)) { w.style.display = ''; w.style.transform = quadMatrix(1600, 900, quad(s)); } else w.style.display = 'none';
      timeDriven(w);
    }
    // team banners
    const A = F.anchors[seg.clip];
    if (A) {
      for (const name in A.anchors) {
        if (!name.startsWith('ANCHOR_BANNER_')) continue;
        // every banner in shot is a hole in the video – mapped team, else the team of that table, else a club banner
        const slotI = +name.slice(14);
        let ti = seg.banners && seg.banners[slotI] !== undefined ? seg.banners[slotI] : slotI;
        const tm = F.cfg.teams[ti] || null;
        const key = tm ? 't' + ti : 'club';
        let el = bn.querySelector(`[data-slot="${slotI}"]`);
        if (el && el.dataset.key !== key) { el.remove(); el = null; }
        if (!el) { el = document.createElement('div'); el.className = 'fb-wrap'; el.dataset.slot = slotI; el.dataset.key = key; el.innerHTML = tm ? bannerHTML(tm) : clubBannerHTML(); bn.appendChild(el); }
        const s = sample(seg.clip, name, ct);
        if (!s || !s[8] || !sane(s)) { el.style.display = 'none'; continue; }
        let q = quad(s); if (!s[9]) q = [q[2], q[3], q[0], q[1], q[6], q[7], q[4], q[5]];   // seen from behind: keep text readable
        el.style.display = ''; el.style.transform = quadMatrix(1200, 800, q);
      }
    }
  }
  function timeDriven(root) {
    const t = F.t;
    root.querySelectorAll('[data-at]').forEach(el => {
      const a = +el.dataset.at, u = el.dataset.until ? +el.dataset.until : 1e9;
      el.classList.toggle('on', t >= a && t < u);
    });
    root.querySelectorAll('[data-count]').forEach(el => {
      const [f, to, a, d] = el.dataset.count.split('|').map(Number); const k = Math.max(0, Math.min(1, (t - a) / d));
      const v = f + (to - f) * (1 - Math.pow(1 - k, 3)); const txt = (to < 0 || f < 0) && el.classList.contains('neg') || to < 0 ? '−' + fmt(Math.abs(v), F.lang) : (el.classList.contains('pos') ? '+' : '') + fmt(v, F.lang);
      if (el.textContent !== txt) el.textContent = txt;
    });
    const tm = root.querySelector('[data-timer]');
    if (tm) {
      const [t0, from, ext, cd] = tm.dataset.timer.split('|').map(Number);
      const local = t - t0; let val, plus = false, sold = false;
      // live demo clock: 7 → (new bid at +2.0 s) 12 → … ; countdown variant runs to zero and shows SOLD
      if (!cd) { val = local < 2.0 ? from - local : from + ext - (local - 2.0); plus = local >= 2.0 && local < 3.6; }
      else { val = Math.max(0, 5 - local * 1.2); sold = val <= 0.01; }
      const b = tm.querySelector('b'); const sv = String(Math.max(0, Math.ceil(val)));
      if (b.textContent !== sv) b.textContent = sv;
      tm.classList.toggle('plus', plus); tm.classList.toggle('sold', sold); tm.classList.toggle('urgent', val <= 5 && !sold);
    }
  }
  function fx(seg) {
    // 2D titles (host name cards, main title, final card)
    const tl = $('#fmTitles'); if (!tl) return;
    const act = F.P.titles.filter(x => F.t >= x.t && F.t < x.t + x.dur);
    const key = act.map(x => x.t).join(',');
    if (key !== F._titleKey) { F._titleKey = key; tl.innerHTML = act.map(x => `<div class="fm-t ${x.cls}">${x.html}</div>`).join(''); }
    const end = $('#fmEnd'); if (end) end.classList.toggle('on', F.reachedEnd || (seg.end && F.t >= F.P.dur - 0.05));
  }

  /* ---------------- audio: voices, music with ducking, subtitles ---------------- */
  const MUSIC_BASE = 0.5, DUCK = 0.2;            // music sits ~6 dB under unity, ducks a further ~14 dB under dialogue
  F.duck = 1;
  function voEl(id, lang) {
    const k = id + '_' + lang;
    if (!F.audio[k]) { const a = new Audio(ROOT + 'vo/' + k + '.mp3'); a.preload = 'auto'; F.audio[k] = a; }
    return F.audio[k];
  }
  function musEl(track) {
    if (!F.music[track]) { const a = new Audio(ROOT + 'music/' + track + '.mp3'); a.preload = 'auto'; F.music[track] = a; }
    return F.music[track];
  }
  /* ---- narration: public edition speaks the host lines live with the computer's own voices ----
     (GAA.FILM_VO holds text + timing). Put recorded mp3 files into cinema/vo/ and set
     GAA.FILM_VO_MODE = 'files' in cinema/manifest.js to use recordings instead. */
  const TTS = () => GAA.FILM_VO_MODE !== 'files' && 'speechSynthesis' in window;
  const TT = F.tts = { key: null, start: 0, chars: 0, rate: 1, voice: '', end: 0, cps: {} };
  const MALE = /conrad|killian|florian|stefan|ralf|jonas|kasper|bernd|markus|hans|guy|ryan|thomas|christopher|eric|brian|davis|andrew|george|daniel|oliver|william|liam|tony|roger|steffan|alfie|elliot|ethan|noah|david|mark|james|male|mann/i;
  const FEMALE = /katja|amala|seraphina|hedda|elke|louisa|jenny|aria|sonia|libby|hazel|susan|zira|emma|ava|michelle|anna|marlene|vicki|petra|maisie|female|frau|sara|helena|laura|lisa|mia|nora|clara|sophie|ingrid|gisela/i;
  function ttsVoices(lang) {
    const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(lang));
    const rank = v => (/natural|neural/i.test(v.name) ? 0 : 3) + (v.localService ? 0 : 2) + (MALE.test(v.name) ? 0 : FEMALE.test(v.name) ? 2 : 1);
    return vs.sort((a, b) => rank(a) - rank(b));
  }
  function ttsVoice(who, lang) {
    const pref = (GAA.settings || {})[lang === 'de' ? 'voiceDe' : 'voiceEn'];
    const vs = ttsVoices(lang); if (!vs.length) return null;
    const first = (pref && vs.find(v => v.name === pref)) || vs[0];
    if (who !== 'A') return first;
    return vs.find(v => v.name !== first.name && !FEMALE.test(v.name)) || vs.find(v => v.name !== first.name) || first;
  }
  function ttsStop() { TT.key = null; try { speechSynthesis.cancel(); } catch (e) {} }
  function ttsSay(ln, key, d, vol) {
    const v = GAA.FILM_VO[ln.id + '_' + F.lang]; if (!v) return;
    const text = BT(v.text, F.lang), voice = ttsVoice(v.who, F.lang);
    const vname = voice ? voice.name : '?', cps = TT.cps[vname] || (F.lang === 'de' ? 14.5 : 15.5);
    // pace the voice so the line fits its slot in the film (0.85–1.45× of normal speed)
    const rate = Math.max(0.85, Math.min(1.45, text.length / (cps * Math.max(0.8, d * 0.94))));
    if (speechSynthesis.speaking) ttsStop();                       // never let lines pile up and drift
    const u = new SpeechSynthesisUtterance(text);
    u.lang = F.lang === 'de' ? 'de-DE' : 'en-GB'; if (voice) u.voice = voice;
    u.rate = rate; u.volume = Math.max(0, Math.min(1, vol));
    u.pitch = v.who === 'A' ? (voice && ttsVoice('M', F.lang) === voice ? 1.25 : 1.05) : 0.92;
    u.onstart = () => { TT.start = performance.now(); };
    u.onend = () => { if (TT.start) { const sec = (performance.now() - TT.start) / 1000; if (sec > 0.6) { const m = text.length / (sec * rate); TT.cps[vname] = TT.cps[vname] ? TT.cps[vname] * 0.6 + m * 0.4 : m; } } TT.start = 0; if (TT.key === key) TT.key = null; };
    TT.key = key; TT.start = 0;
    try { speechSynthesis.speak(u); } catch (e) { TT.key = null; }
  }

  function audio(dt, hard) {
    const P = F.P, t = F.t;
    // dual-screen: the projector window plays the sound, the host laptop stays silent (subtitles still update)
    const silent = !!(GAA.Dual && GAA.Dual.hostSilent && GAA.Dual.hostSilent());
    const vol = F.muted || silent ? 0 : F.vol;
    let speaking = null;
    for (const ln of P.lines) {
      const d = voDur(ln.id, F.lang), a = F.audio[ln.id + '_' + F.lang];
      const activeL = t >= ln.t && t < ln.t + d;
      if (TTS()) {
        if (activeL) {
          speaking = ln;
          const key = ln.id + '|' + ln.t + '|' + F.lang;
          if (F.playing && vol > 0 && TT.key !== key && t - ln.t < Math.min(1.2, d * 0.35)) ttsSay(ln, key, d, vol);
        }
        continue;
      }
      if (activeL) {
        speaking = ln;
        const el = voEl(ln.id, F.lang); el.volume = vol;
        const want = t - ln.t;
        if (F.playing) {
          if (el.paused) { try { el.currentTime = want; } catch (e) {} el.play().catch(() => {}); }
          else if (Math.abs(el.currentTime - want) > 0.35) { try { el.currentTime = want; } catch (e) {} }
        } else if (!el.paused) el.pause();
      } else if (a && !a.paused) { a.pause(); }
      // preload the next lines
      if (ln.t > t && ln.t - t < 6) voEl(ln.id, F.lang);
    }
    // music: newest cue wins, cross-fade 1 s, duck under dialogue
    F.duck += ((speaking ? DUCK : 1) - F.duck) * Math.min(1, dt * (speaking ? 6 : 2.2));
    let cue = null; for (const m of P.music) if (t >= m.t && t < m.t + m.dur) cue = m;
    for (const name in F.music) if (!cue || cue.track !== name) { const el = F.music[name]; if (!el.paused) { el.volume = Math.max(0, el.volume - dt * 0.9); if (el.volume <= 0.02) el.pause(); } }
    if (cue) {
      const el = musEl(cue.track); const pos = t - cue.t; const len = el.duration || 999;
      const endFade = Math.min(1, (cue.t + Math.min(cue.dur, len) - t) / 1.5), startFade = Math.min(1, pos / 0.8);
      const filmFade = Math.min(1, (P.dur - t) / 2.5);
      el.volume = Math.max(0, Math.min(1, vol * MUSIC_BASE * cue.gain * F.duck * Math.max(0, Math.min(endFade, startFade, filmFade))));
      const want = cue.dur > len ? pos % len : pos;
      if (F.playing && want < len) {
        if (el.paused) { try { el.currentTime = want; } catch (e) {} el.play().catch(() => {}); }
        else if (Math.abs(el.currentTime - want) > 0.6 && cue.dur <= len) { try { el.currentTime = want; } catch (e) {} }
        if (cue.dur > len) el.loop = true;
      } else if (!el.paused) el.pause();
    }
    // continuous hall ambience (room tone + murmur) under every interior scene – no audio holes between cuts
    if (P.amb) {
      if (!F.ambEl) { F.ambEl = new Audio(ROOT + 'music/amb_hall.mp3'); F.ambEl.loop = true; F.ambEl.preload = 'auto'; }
      const el = F.ambEl, on = t >= P.amb.t && t < P.dur;
      const g = on ? vol * P.amb.gain * (speaking ? 0.6 : 1) * Math.min(1, (t - P.amb.t) / 1.5) * Math.min(1, (P.dur - t) / 2) : 0;
      el.volume = Math.max(0, Math.min(1, g));
      if (F.playing && on) { if (el.paused) el.play().catch(() => {}); } else if (!el.paused) el.pause();
    }
    // subtitles follow the voice
    const sub = $('#fmSub');
    if (sub) {
      const ln = speaking || P.lines.find(l => t >= l.t && t < l.t + Math.max(voDur(l.id, F.lang), voDur(l.id, F.subLang)));
      const key = ln ? ln.id + F.subLang : '';
      if (sub.dataset.k !== key) {
        sub.dataset.k = key;
        if (ln) { const v = GAA.FILM_VO[ln.id + '_' + F.subLang]; const who = v ? v.who : 'M';
          sub.innerHTML = `<span><b class="who ${who}">${esc(who === 'A' ? GAA.B.H2 : GAA.B.H1)}</b>${esc(v ? BT(v.text, F.subLang) : '')}</span>`; }
        else sub.innerHTML = '';
      }
    }
  }
  function stopAudio() {
    if (TTS()) ttsStop();
    Object.values(F.audio).forEach(a => { try { a.pause(); } catch (e) {} });
    Object.values(F.music).forEach(a => { try { a.pause(); } catch (e) {} });
    if (F.ambEl) { try { F.ambEl.pause(); } catch (e) {} }
  }

  function ui() {
    const P = F.P;
    const fill = $('#fmFill'); if (fill) fill.style.width = (F.t / P.dur * 100) + '%';
    const tm = $('#fmTime'); const s = `${mmss(F.t)} / ${mmss(P.dur)}`; if (tm && tm.textContent !== s) tm.textContent = s;
    const pl = $('#fmPlay'); const ic = F.playing ? '⏸' : '▶'; if (pl && pl.textContent !== ic) pl.textContent = ic;
    const chp = $('#fmChap'); if (chp) { const c = P.chapters.filter(x => x.t <= F.t + 0.01).pop(); const v = c ? c.key : ''; if (chp.dataset.k !== v) { chp.dataset.k = v; chp.textContent = c ? '· ' + (document.querySelector(`.fm-chm[style*="${(c.t / P.dur) * 100}%"]`) || {}).title : ''; } }
  }

  /* ---------------- API (also used by the dual-screen remote) ---------------- */
  F.play = () => { if (F.t >= F.P.dur) { F.t = 0; F.reachedEnd = false; } F.playing = true; F.last = performance.now(); F.bump(); remoteState(); };
  F.pause = () => { F.playing = false; stopAudio(); F.vEls && F.vEls.forEach(v => v && v.pause()); remoteState(); };
  F.toggle = () => (F.playing ? F.pause() : F.play());
  F.seek = t => { F.t = Math.max(0, Math.min(F.P.dur - 0.05, t)); if (F.t < F.P.dur - 0.1) F.reachedEnd = false; stopAudio(); F.segIx = -1; F.sync(true); remoteState(); };
  F.back10 = () => F.seek(F.t - 10); F.fwd10 = () => F.seek(F.t + 10);
  F.replay = () => { F.reachedEnd = false; F.seek(0); F.play(); };
  F.end = function () {
    F.playing = false; F.reachedEnd = true; F.t = F.P.dur; stopAudio(); F.vEls && F.vEls.forEach(v => v && v.pause());
    if (F.mode === 'outro') { clearTimeout(F.endT); F.endT = setTimeout(() => { if (GAA.UI.screen === 'film' && F.mode === 'outro' && F.reachedEnd) F.begin(); }, 3500); }
    remoteState();
  };
  F.skip = function () {
    if (!F.P) return;
    if (F.mode === 'outro') { F.begin(); return; }
    F.seek(F.P.dur - 0.06); F.end();
  };
  F.stop = function () {
    F.playing = false; stopAudio(); clearTimeout(F.endT);
    (F.vEls || []).forEach(v => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} });
    document.removeEventListener('mousemove', F.bump);
    if (F.ro) { F.ro.disconnect(); F.ro = null; }
  };
  /** The only way out of the film. Intro → auction (host-controlled), outro → permanent final standings. */
  F.begin = function () {
    if (GAA.Dual && GAA.Dual.role === 'audience') return;   // the host decides when the auction starts
    const G = GAA.game.get();
    if (F.mode === 'outro') { F.stop(); if (G) { G.outroSeen = true; GAA.game.save(); } GAA.UI.go('final'); remoteState(); return; }
    if (!F.reachedEnd) return;
    F.stop();
    if (!F.preview && G) { G.introDone = true; GAA.game.save(); }
    try { GAA.sfx('fanfare'); } catch (e) {}
    if (F.preview && F.returnTo !== 'auction') GAA.UI.go(F.returnTo); else GAA.UI.go(G && G.status === 'finished' ? 'final' : 'auction');
    remoteState();
  };
  F.setLang = l => { F.lang = l; GAA.settings.introLang = l; GAA.saveSettings && GAA.saveSettings(); const t = F.t, pl = F.playing; stopAudio(); F.build(); F.t = t; GAA.UI.render(); if (pl) F.play(); remoteState(); };
  F.setSubLang = l => { F.subLang = l; F.subs = true; GAA.settings.introSubLang = l; GAA.settings.introSubtitles = true; GAA.saveSettings && GAA.saveSettings(); rerenderKeep(); };
  F.toggleSubs = () => { F.subs = !F.subs; GAA.settings.introSubtitles = F.subs; GAA.saveSettings && GAA.saveSettings(); rerenderKeep(); };
  F.setSubSize = z => { F.subSize = z; GAA.settings.introSubSize = z; GAA.saveSettings && GAA.saveSettings(); rerenderKeep(); };
  F.setVolume = v => { F.vol = Math.max(0, Math.min(1, v)); GAA.settings.introVolume = F.vol; if (F.vol > 0) F.muted = false; remoteState(); };
  F.toggleMute = () => { F.muted = !F.muted; const b = $('#fmMute'); if (b) b.textContent = F.muted ? '🔇' : '🔊'; if (F.muted) stopAudio(); remoteState(); };
  function rerenderKeep() { const pl = F.playing; GAA.UI.render(); if (pl) F.play(); remoteState(); }
  F.key = function (e) {
    const k = e.key;
    if (e.code === 'Space' || k === 'k') { e.preventDefault(); F.toggle(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); F.back10(); }
    else if (k === 'ArrowRight') { e.preventDefault(); F.fwd10(); }
    else if (k === 'm' || k === 'M') F.toggleMute();
    else if (k === 'c' || k === 'C') F.toggleSubs();
    else if (k === 'f' || k === 'F') GAA.UI.act.fullscreen();
    else if (k === 'Home') { e.preventDefault(); F.seek(0); }
    else if (k === 'End' || k === 'Escape') { e.preventDefault(); F.skip(); }
    F.bump();
  };
  F.state = () => F.P ? ({ mode: F.mode, t: F.t, dur: F.P.dur, playing: F.playing, lang: F.lang, subLang: F.subLang, subs: F.subs, subSize: F.subSize, vol: F.vol, muted: F.muted, ended: F.reachedEnd,
    chapters: F.P.chapters.map(c => ({ key: c.key, t: c.t })) }) : null;
  function remoteState() { if (GAA.Dual) GAA.Dual.filmEvent('state'); }

  /** Entry point used by the game: cinematic film when the assets are present, otherwise the v10 intro/outro. */
  GAA.openFilm = function (opts = {}) {
    if (GAA.settings.cinematicFilm !== false && F.available()) return F.open(opts);
    return GAA.Intro.open(opts);
  };
})();
