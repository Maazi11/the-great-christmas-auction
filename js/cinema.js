/* =========================================================
   cinema.js – v10 "Cinematic Edition" introduction film (≤ 4 min).
   Played by the intro player (js/intro.js) – same controls: play/pause, seek, chapters,
   skip, replay, volume/mute, fullscreen, DE/EN narration + subtitles, subtitle size.

   What is genuinely moving footage and what is composed:
   • Scenes 1–2 use two AI-generated video clips (Canva, h3max): the descent through the
     clouds and the arrival at the auction house (assets/video/intro01/02.mp4).
   • Every later scene is animated 2.5D composition: AI-generated still plates
     (hall, stage, trophy, chest, demo props) with camera moves, plus live HTML/SVG layers
     that are built from the real configuration (team tables, nameplates, paddles,
     bid ladders, timer, leaderboard). The hosts appear as stylised silhouettes with
     name cards – they are NOT portraits of the real Max and Alex.

   Two hosts with different voices: line(..., {who:'M'}) = Max, {who:'A'} = Alex.
   DEMO ISOLATION: all demonstration numbers live in this file. Nothing here reads or
   writes the running game state (GAA.game / G) – the intro only reads the configuration.
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA;
  const C = {};
  GAA.Cinema = C;

  const VID = { sky: 'assets/video/intro01.mp4', arrive: 'assets/video/intro02.mp4' };
  const POSTER = { 'assets/video/intro01.mp4': 'assets/video/intro01_poster.jpg', 'assets/video/intro02.mp4': 'assets/video/intro02_poster.jpg' };
  const IMG = { hall: 'assets/images/cinema/hall.jpg', stage: 'assets/images/cinema/stage.jpg', trophy: 'assets/images/cinema/trophy.jpg',
    chest: 'assets/images/cinema/chest.jpg', watch: 'assets/images/cinema/demo_watch.jpg', shirt: 'assets/images/cinema/demo_shirt.jpg' };
  C.VID = VID; C.IMG = IMG;
  const src = p => GAA.asset(p);

  /* ---------- demonstration data (never touches the real game) ---------- */
  function demoScale(budget) { return budget >= 600000 ? 1 : Math.max(0.05, budget / 1000000); }
  const R = (v, f) => Math.round((v * f) / 1000) * 1000;
  /** deterministic small hash so the demo winner is not always "team 1" */
  function hash(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }

  C.demo = function (cfg) {
    const f = demoScale(cfg.budget), n = cfg.teams.length;
    const ix = k => k % n; // team index for demo actor k (wraps for 2 teams)
    // sealed demo: estimate 80k · bids 120k / 145k / 95k · winner pays 145k · actual 190k → +45k
    const sealedBidsRaw = [120000, 145000, 95000].slice(0, Math.max(2, Math.min(3, n)));
    const sealed = { estimate: R(80000, f), actual: R(190000, f), bids: sealedBidsRaw.map((b, k) => ({ team: ix(k), amount: R(b, f) })) };
    sealed.win = sealed.bids.reduce((a, b) => (b.amount > a.amount ? b : a));
    sealed.profit = sealed.actual - sealed.win.amount;
    // live demo: estimate 120k · 120 → 130 → 150 → 170 → 200 · clock 7 s → +5 → 12 s
    const steps = [120000, 130000, 150000, 170000, 200000];
    const order = n >= 3 ? [0, 1, 2, 1, 0] : [0, 1, 0, 1, 0];
    const live = { estimate: R(120000, f), steps: steps.map((v, k) => ({ team: ix(order[k]), amount: R(v, f) })), clockFrom: 7, ext: 5 };
    live.win = live.steps[live.steps.length - 1];
    live.actual = R(230000, f); live.profit = live.actual - live.win.amount;
    const loss = { paid: R(240000, f), actual: R(210000, f) }; loss.profit = loss.actual - loss.paid;
    // demo leaderboard: profit = actual value − total spent (identical to the real standings)
    const profits = [310000, 185000, 95000, 40000, -25000, -90000, -140000, -180000, -210000, -260000];
    const spentPct = [0.72, 0.81, 0.64, 0.88, 0.55, 0.93, 0.6, 0.77, 0.69, 0.84];
    const start = hash(cfg.teams.map(t => t.name).join('|')) % n;
    const board = cfg.teams.map((t, k) => {
      const rank = (k - start + n) % n; const spent = R(cfg.budget * spentPct[rank], 1); const profit = R(profits[rank], f);
      return { team: k, name: t.name, color: t.color, spent, value: spent + profit, profit, rank };
    }).sort((a, b) => b.profit - a.profit);
    return { f, sealed, live, loss, board, winner: board[0] };
  };

  /* ---------- small view helpers ---------- */
  function plate(path, sc, move = 'push', cls = '', from = 0, to) {
    const d = Math.max(2, (to == null ? sc.end - sc.start : to * 1000) / 1000 - from + 0.6);
    return `<div class="cx-plate mv-${move} ${cls}" style="background-image:url('${src(path)}');animation-delay:${from}s,${from}s;animation-duration:.8s,${d}s"></div>`;
  }
  const video = (path, cls = '') => `<video class="cx-vid ${cls}" src="${src(path)}" poster="${src(POSTER[path] || '')}" data-v0="0" playsinline preload="auto"></video>`;
  const fg = c => (contrast(c) ? '#111' : '#fff');
  function contrast(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return false; const v = parseInt(m[1], 16); const r = v >> 16, g = (v >> 8) & 255, b = v & 255; return (r * 299 + g * 587 + b * 114) / 1000 > 150; }
  const demoTag = H => `<div class="cx-demo-tag">${H.L('DEMONSTRATION – nur ein Beispiel', 'DEMONSTRATION – example only')}</div>`;

  /** Table layout on the hall plate: up to 3 per row (6 teams = 2 rows), more teams → 3 rows. */
  function tableSlots(n) {
    const rows = n <= 3 ? [n] : n <= 6 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [Math.ceil(n / 3), Math.ceil((n - Math.ceil(n / 3)) / 2), n - Math.ceil(n / 3) - Math.ceil((n - Math.ceil(n / 3)) / 2)];
    const ys = rows.length === 1 ? [55] : rows.length === 2 ? [38, 58] : [36, 48, 60];
    const sc = rows.length === 1 ? [1.0] : rows.length === 2 ? [0.78, 0.95] : [0.6, 0.74, 0.88];
    const out = [];
    rows.forEach((cnt, r) => {
      // the red carpet runs down the middle of the hall plate: tables stand to its left and right
      const inner = 21 + r * 1.5, outer = rows.length === 1 ? 38 : 34 + r * 4;
      const left = r % 2 === 0 ? Math.ceil(cnt / 2) : Math.floor(cnt / 2), right = cnt - left;
      const side = (k, m, sign) => 50 + sign * (m === 1 ? (inner + outer) / 2 : inner + (outer - inner) * (sign < 0 ? (m - 1 - k) : k) / (m - 1));
      for (let k = 0; k < left; k++) out.push({ x: side(k, left, -1), y: ys[r], s: sc[r], row: r });
      for (let k = 0; k < right; k++) out.push({ x: side(k, right, 1), y: ys[r], s: sc[r], row: r });
    });
    return out;
  }
  C.tableSlots = tableSlots;
  function tableHTML(t, k, slot, delay, opts = {}) {
    const guests = [0, 1, 2, 3].map(g => `<i class="cx-guest g${g}" style="--gd:${(delay + 0.3 + g * 0.12).toFixed(2)}s"></i>`).join('');
    return `<div class="cx-table ${opts.cls || ''}" data-team="${k}" style="--tc:${t.color};--tf:${fg(t.color)};left:${slot.x}%;top:${slot.y}%;--s:${slot.s};z-index:${10 + slot.row};animation-delay:${delay}s">
      <div class="cx-guests">${guests}</div>
      <div class="cx-top"><div class="cx-cloth"></div><div class="cx-glass a"></div><div class="cx-glass b"></div></div>
      <div class="cx-plate-card"><b>${k + 1}</b><span>${opts.esc(t.name)}</span>${t.captain ? `<em><i class="cx-armband">C</i>${opts.esc(t.captain)}</em>` : ''}</div>
      <div class="cx-paddle" style="animation-delay:${(opts.paddleAt != null ? opts.paddleAt : delay + 0.8).toFixed(2)}s"><i>${k + 1}</i></div></div>`;
  }
  /** Stylised host silhouette (deliberately not a portrait). side: 'l' | 'r' */
  function hostSVG(side) {
    return `<svg class="cx-host-svg ${side}" viewBox="0 0 120 300" aria-hidden="true"><defs><linearGradient id="hg${side}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1a1a22"/><stop offset="1" stop-color="#050507"/></linearGradient></defs>
      <ellipse cx="60" cy="38" rx="21" ry="25" fill="url(#hg${side})"/>
      <path d="M38 64 Q60 76 82 64 L104 84 Q112 150 104 186 L94 186 L92 292 L66 292 L62 196 L58 196 L54 292 L28 292 L26 186 L16 186 Q8 150 16 84 Z" fill="url(#hg${side})"/>
      <path d="M52 66 L60 92 L68 66 Z" fill="#e9e4d6" opacity=".85"/><path d="M57 70 L60 80 L63 70 Z" fill="${side === 'l' ? '#b8892a' : '#7a1f2b'}"/></svg>`;
  }
  function hostCard(name, roleDe, roleEn, H, cls) { return `<div class="cx-hostcard ${cls}"><b>${name}</b><span>${roleDe}</span><em>${roleEn}</em></div>`; }

  /* ---------- the film ---------- */
  C.scenes = function (c, H) {
    const { L, T2, line, dl, sdur, esc, eur, eurS, list } = H;
    const say = n => H.sayEur(n);
    const D = C.demo(c), n = c.teams.length, names = c.teams.map(t => t.name), S = [];
    const M = { who: 'M' }, A = { who: 'A' };
    const sealedName = L('Verdeckte Gebote', 'Sealed bids'), liveName = L('Live-Auktion', 'Live auction');
    const hy = GAA.settings || {};
    const modeName = c.style === 'hybrid' ? L('Gemischte Auktion', 'Hybrid auction') : c.style === 'live' ? liveName : sealedName;
    const tn = k => names[k] || names[0];
    const stamp = (txt, delay, cls = '') => `<div class="cx-stamp ${cls}" style="animation-delay:${delay}s">${txt}</div>`;

    /* ===== 1 · Above the clouds (genuine video) ===== */
    S.push({ ch: 'arrival', id: 'sky', min: 15200, html: sc => `<div class="sc cx-sc cx-sky">${video(VID.sky)}
        <div class="cx-grade warm"></div><div class="cx-snow"></div>
        <div class="cx-loc" style="animation-delay:${dl(sc, 1, 800)}s"><i></i>${T2('Heiligabend · 24. Dezember 2026', 'Christmas Eve · 24 December 2026')}</div></div>`,
      lines: () => [line(L('Hoch über den Wolken, dort wo der Winter die Stadt in Gold taucht …', 'High above the clouds, where winter dips the town in gold …'), null, Object.assign({ gap: 900 }, M)),
        line(L('… beginnt heute eine Geschichte, über die man bei Christmas United noch lange reden wird.', '… a story begins tonight that Christmas United will be talking about for a long time.'), null, A)],
      enter: [[200, 'wind', 9]] });

    /* ===== 2 · The auction house (genuine video) + title ===== */
    S.push({ ch: 'arrival', id: 'arrive', min: 15000, html: sc => `<div class="sc cx-sc cx-arrive">${video(VID.arrive)}
        <div class="cx-grade"></div>
        <div class="cx-title" style="animation-delay:${dl(sc, 0, 1600)}s,${dl(sc, 1, 1800)}s">
          <div class="cx-t-logo">${H.logo()}</div><div class="cx-t1">${GAA.B.UP}</div>
          <div class="cx-t2">THE GREAT AUCTION CHAMPIONSHIP ${GAA.B.year}</div><div class="cx-t3">DIE GROSSE AUKTIONSMEISTERSCHAFT ${GAA.B.year}</div></div>
        <div class="cx-lower" style="animation-delay:${dl(sc, 2)}s">${T2('Die Gäste treffen ein …', 'The guests are arriving …')}</div></div>`,
      lines: () => [line(L('Willkommen, Christmas United – willkommen im großen Auktionshaus!', 'Welcome, Christmas United – welcome to the great auction house!'), null, M),
        line(L('Die große Auktionsmeisterschaft 2026 von Christmas United.', 'The Christmas United Great Auction Championship 2026.'), null, Object.assign({ gap: 700 }, M)),
        line(L('Die Gäste sind da – und die Kassen sind voll!', 'The guests are here – and the coffers are full!'), null, A)],
      enter: [[400, 'crowdSwell', 5]], cue: (i, inst) => { if (!inst && i === 1) { GAA.sfx('horn'); } } });

    /* ===== 3 · The hall & the teams (composed: plate + live tables) ===== */
    const slots = tableSlots(n), caps = c.teams.map(t => t.captain).filter(Boolean);
    S.push({ ch: 'teams', id: 'hall', min: 16000, html: sc => `<div class="sc cx-sc cx-hall">
        ${plate(IMG.hall, sc, 'down')}<div class="cx-haze"></div><div class="cx-chand"></div>
        <div class="cx-floor">${c.teams.map((t, k) => tableHTML(t, k, slots[k], dl(sc, 1, 300 + k * Math.min(600, 3600 / n)), { esc, paddleAt: dl(sc, sc._lines.length - 2, 200 + k * 180) })).join('')}</div>
        <div class="cx-hall-head" style="animation-delay:${dl(sc, 0, 300)}s"><b>${n}</b> ${T2(n === 1 ? 'Mannschaft' : 'Mannschaften', n === 1 ? 'team' : 'teams')} · <b>${n}</b> ${T2('Tische', 'tables')}</div>
        <div class="cx-budget-chip" style="animation-delay:${dl(sc, sc._lines.length - 1)}s">💶 ${T2('Startkapital je Tisch', 'Starting budget per table')} <b>${eur(c.budget)}</b></div></div>`,
      lines: () => [line(L(`Drinnen warten ${n} Tische – einer für jede Mannschaft.`, `Inside, ${n} tables are waiting – one for every team.`), null, M),
        line(L(`Heute treten an: ${list(names)}!`, `Tonight’s contenders: ${list(names)}!`), null, Object.assign({ gap: 600 }, A)),
        ...(caps.length ? [line(L(`Die Kapitäne: ${list(caps)}.`, `The captains: ${list(caps)}.`), null, M)] : []),
        line(L('Jeder Tisch hat seine eigene Bieterkelle.', 'Every table has its own bidding paddle.'), null, A),
        line(L(`Startkapital pro Team: ${say(c.budget)}.`, `Starting budget per team: ${say(c.budget)}.`), null, M)],
      cue: (i, inst) => { if (inst) return; if (i === 1) c.teams.forEach((_, k) => H.at(k * Math.min(600, 3600 / n), () => GAA.sfx('kick'))); const o = caps.length ? 1 : 0; if (i === 2 + o) GAA.sfx('whoosh'); if (i === 3 + o) GAA.sfx('coin'); } });

    /* ===== 4 · The hosts, the gavel, the numbers ===== */
    const ruleRows = [
      ['💶', L('Budget je Team', 'Budget per team'), eur(c.budget)],
      ['🔢', L('Lose heute', 'Lots tonight'), String(c.rounds)],
      ['🔨', L('Modus', 'Format'), modeName + (c.style === 'hybrid' ? ` · ${Number(hy.hybridLivePct) || 50}% ${L('live', 'live')}` : '')],
      ['⏱', L('Live-Uhr', 'Live clock'), `${c.timer} s · +5 s ${L('je Gebot', 'per bid')}`],
      ['➕', L('Mindestschritt', 'Minimum step'), eur(c.increment)]];
    S.push({ ch: 'hosts', id: 'hosts', mark: L('Max & Alex', 'Max & Alex'), min: 20000, html: sc => `<div class="sc cx-sc cx-hosts">
        ${plate(IMG.stage, sc, 'push')}<div class="cx-beams"><i></i><i></i></div><div class="cx-haze"></div>
        <div class="cx-host l" style="animation-delay:${dl(sc, 0, 200)}s">${hostSVG('l')}${hostCard(esc(GAA.B.H1), 'CHEFAUKTIONATOR', 'HEAD AUCTIONEER', H, 'l')}</div>
        <div class="cx-host r" style="animation-delay:${dl(sc, 1, 200)}s">${hostSVG('r')}${hostCard(esc(GAA.B.H2), 'CO-MODERATOR', 'CO-HOST', H, 'r')}</div>
        <div class="cx-gavel" style="animation-delay:${dl(sc, 2, 300)}s"><i class="h"></i><i class="b"></i><i class="ring"></i></div>
        <div class="cx-rules" style="animation-delay:${dl(sc, 3)}s"><div class="cx-rules-h">${T2('Die Spielregeln von heute', 'Tonight’s rules')}</div>
          ${ruleRows.map((r, k) => `<div class="cx-rule" style="animation-delay:${dl(sc, 3, 300 + k * 450) - dl(sc, 3)}s"><i>${r[0]}</i><span>${r[1]}</span><b>${esc(r[2])}</b></div>`).join('')}</div>
        <div class="cx-fineprint">${esc(L('Stilisierte Figuren – keine echten Porträts von Max und Alex.', 'Stylised figures – not real portraits of Max and Alex.'))}</div></div>`,
      lines: () => [line(L('Ich bin Max, euer Chefauktionator – heute Abend gehört der Hammer mir.', 'I’m Max, your head auctioneer – tonight the hammer is mine.'), null, M),
        line(L('Und ich bin Alex, der Co-Moderator!', 'And I’m Alex, the co-host!'), null, A),
        line(L('Die Meisterschaft ist hiermit eröffnet!', 'The championship is officially open!'), null, Object.assign({ gap: 900 }, M)),
        line(L(`${c.rounds} Lose kommen heute unter den Hammer. Gespielt wird: ${modeName}.`, `${c.rounds} lots go under the hammer tonight. The format: ${modeName}.`), null, A),
        line(L(`Live läuft eine Uhr von ${c.timer} Sekunden. Mindestschritt: ${say(c.increment)}.`, `Live lots run on a ${c.timer}-second clock. Minimum step: ${say(c.increment)}.`), null, M)],
      cue: (i, inst) => { if (inst) return; if (i === 0 || i === 1) GAA.sfx('whoosh'); if (i === 2) { GAA.sfx('hammer'); GAA.fx.confetti(0.35, ['#FCE003', '#17287F', '#ffffff']); } if (i === 3) GAA.sfx('coin'); } });

    /* ===== 5 · The treasures – categories only, nothing from tonight's catalogue ===== */
    const cats = [['🏺', L('Antike Schätze', 'Ancient treasures')], ['🕰', L('Uhren & Schmuck', 'Watches & jewellery')], ['🖼', L('Kunst & Möbel', 'Art & furniture')], ['⚽', L('Fußball-Sammlerstücke', 'Football collectibles')]];
    S.push({ ch: 'treasures', id: 'treasures', min: 13500, html: sc => `<div class="sc cx-sc cx-treasures">
        ${plate(IMG.chest, sc, 'right', 'dim', 0, dl(sc, 2))}
        <div class="cx-cats">${cats.map((ct, k) => `<div class="cx-cat" style="animation-delay:${dl(sc, 0, 400 + k * 650)}s"><i>${ct[0]}</i><span>${ct[1]}</span></div>`).join('')}</div>
        <div class="cx-counts" style="animation-delay:${dl(sc, 1)}s"><b>${c.traditional}</b> ${T2('Antiquitäten', 'antiques')} · <b>${c.football}</b> ${T2('Fußball-Stücke', 'football pieces')}</div>
        <div class="cx-vault" style="animation-delay:${dl(sc, 2)}s"><div class="cx-vault-img" style="background-image:url('${src(IMG.chest)}')"></div><div class="cx-lock">🔒</div>
          <div class="cx-vault-t">GEHEIMNISVOLLE ÜBERRASCHUNGEN</div><div class="cx-vault-s">${c.mystery ? `${c.mystery}× ${L('Mysterium-Los – verhüllt bis nach dem Zuschlag', 'mystery lot – covered until after the hammer')}` : L('Mystery surprises', 'Mysterious surprises')}</div></div>
        <div class="cx-fine">${esc(L('Alle Werte sind fiktive Spielwerte. Fußball-Stücke sind fiktive Fan-Sammlerstücke – nicht signiert, nicht getragen.', 'All values are fictional game values. Football pieces are fictional fan collectibles – not signed, not worn.'))}</div></div>`,
      lines: () => [line(L('Unter den Hammer kommen antike Schätze, Uhren, Schmuck, Kunst – und Fußball-Sammlerstücke.', 'Under the hammer: ancient treasures, watches, jewellery, art – and football collectibles.'), null, A),
        line(L('Welche genau? Das bleibt noch geheim.', 'Which ones exactly? That stays secret for now.'), null, M),
        line(c.mystery ? L('Und einige Lose bleiben verschlossen – bis nach dem Zuschlag.', 'And some lots stay locked – until after the hammer falls.')
          : L('Und vielleicht wartet noch die eine oder andere geheimnisvolle Überraschung …', 'And perhaps one or two mysterious surprises are still waiting …'), null, M)],
      cue: (i, inst) => { if (inst) return; if (i < 2) GAA.sfx('whoosh'); if (i === 2) GAA.sfx('mysteryIntro'); } });

    /* ===== 6 · Sealed demo (host enters the bids) ===== */
    const sd = D.sealed;
    S.push({ ch: 'sealed', id: 'sealed', mark: sealedName, min: 22000, html: sc => `<div class="sc cx-sc cx-demo cx-sealed">${plate(IMG.stage, sc, 'push', 'dim2')}${demoTag(H)}
        <div class="cx-demo-h">🔒 ${T2('Beispiel 1: Verdeckte Gebote', 'Example 1: sealed bids')}</div>
        <div class="cx-lot" style="animation-delay:.2s"><div class="cx-lot-img" style="background-image:url('${src(IMG.watch)}')"></div>
          <div class="cx-lot-t">${T2('Demo-Los: Goldene Taschenuhr', 'Demo lot: gold pocket watch')}</div><div class="cx-lot-e">${L('Schätzwert', 'Estimate')} <b>${eur(sd.estimate)}</b></div></div>
        <div class="cx-envs">${sd.bids.map((b, k) => `<div class="cx-env" style="--tc:${c.teams[b.team].color};animation-delay:${dl(sc, 1, 200 + k * 500)}s"><i>✉</i><span>${esc(tn(b.team))}</span></div>`).join('')}</div>
        <div class="cx-console" style="animation-delay:${dl(sc, 2)}s"><div class="cx-console-h">🎙 ${L('Spielleiter-Konsole', 'Host console')} · ${L('Max trägt ein', 'Max enters')}</div>
          ${sd.bids.map((b, k) => `<div class="cx-crow ${b === sd.win ? 'win' : ''}" style="--tc:${c.teams[b.team].color};animation-delay:${dl(sc, 2, 500 + k * 650) - dl(sc, 2)}s"><span>${esc(tn(b.team))}</span><b class="type" style="animation-delay:${dl(sc, 2, 650 + k * 650) - dl(sc, 2)}s">${eur(b.amount)}</b></div>`).join('')}</div>
        <div class="cx-result" style="animation-delay:${dl(sc, 3)}s"><span>${L('Höchstes Gebot', 'Highest bid')}</span><b>${esc(tn(sd.win.team))} · ${eur(sd.win.amount)}</b></div>
        <div class="cx-pl pos" style="animation-delay:${dl(sc, 4)}s"><div><span>${L('Bezahlt', 'Paid')}</span><b>${eur(sd.win.amount)}</b></div><div><span>${L('Wahrer Wert', 'Actual value')}</span><b>${eur(sd.actual)}</b></div><div class="r"><span>${L('Gewinn', 'Profit')}</span><b>${eurS(sd.profit, true)}</b></div></div></div>`,
      lines: () => [line(L(`Probe eins: verdeckte Gebote. Eine Taschenuhr, Schätzwert ${say(sd.estimate)}.`, `Rehearsal one: sealed bids. A pocket watch, estimate ${say(sd.estimate)}.`), null, A),
        line(L('Jeder Tisch bietet geheim …', 'Every table bids in secret …'), null, Object.assign({ ms: 2600 }, M)),
        line(L('… und ich trage die Gebote ein.', '… and I enter the bids.'), null, Object.assign({ ms: 2800 }, M)),
        line(L(`Das höchste Gebot gewinnt: ${tn(sd.win.team)} mit ${say(sd.win.amount)}!`, `The highest bid wins: ${tn(sd.win.team)} with ${say(sd.win.amount)}!`), null, A),
        line(L(`Wahrer Wert: ${say(sd.actual)} – plus ${say(sd.profit)}!`, `Actual value: ${say(sd.actual)} – plus ${say(sd.profit)}!`), null, M)],
      cue: (i, inst) => { if (inst) return; if (i === 1) sd.bids.forEach((_, k) => H.at(200 + k * 500, () => GAA.sfx('paper'))); if (i === 2) sd.bids.forEach((_, k) => H.at(650 + k * 650, () => GAA.sfx('beep'))); if (i === 3) GAA.sfx('hammer'); if (i === 4) GAA.sfx('profit'); } });

    /* ===== 7 · Live demo (+5 s per bid, "Höre ich noch mehr?") ===== */
    const lv = D.live;
    S.push({ ch: 'live', id: 'live', mark: liveName, min: 26000, html: sc => {
      const stepAt = k => dl(sc, 1, 200 + k * 1300);
      return `<div class="sc cx-sc cx-demo cx-live">${plate(IMG.hall, sc, 'right', 'dim2')}${demoTag(H)}
        <div class="cx-demo-h">🔨 ${T2('Beispiel 2: Live-Auktion', 'Example 2: live auction')}</div>
        <div class="cx-lot" style="animation-delay:.2s"><div class="cx-lot-img" style="background-image:url('${src(IMG.shirt)}')"></div>
          <div class="cx-lot-t">${T2('Demo-Los: Vintage-Fußballtrikot', 'Demo lot: vintage football shirt')}</div><div class="cx-lot-e">${L('Schätzwert', 'Estimate')} <b>${eur(lv.estimate)}</b></div></div>
        <div class="cx-ladder">${lv.steps.map((s, k) => `<div class="cx-step ${k === lv.steps.length - 1 ? 'top' : ''}" style="--tc:${c.teams[s.team].color};--tf:${fg(c.teams[s.team].color)};animation-delay:${stepAt(k)}s"><i>${s.team + 1}</i><span>${esc(tn(s.team))}</span><b>${eur(s.amount)}</b></div>`).join('')}</div>
        <div class="cx-clock" style="animation-delay:${dl(sc, 2)}s"><div class="cx-clock-n"><span class="a" style="animation-delay:${dl(sc, 2)}s">${lv.clockFrom}</span><span class="b" style="animation-delay:${dl(sc, 2, 1400)}s">${lv.clockFrom + lv.ext}</span></div><em>${L('Sek.', 'sec')}</em>
          <div class="cx-plus5" style="animation-delay:${dl(sc, 2, 1100)}s">+${lv.ext} SEKUNDEN</div></div>
        <div class="cx-more" style="animation-delay:${dl(sc, 3)}s">„${L('Höre ich noch mehr?', 'Do I hear any more?')}“</div>
        <div class="cx-sold" style="animation-delay:${dl(sc, 4)}s">${L('VERKAUFT!', 'SOLD!')}<small>${esc(tn(lv.win.team))} · ${eur(lv.win.amount)}</small></div>
        <div class="cx-pl neg" style="animation-delay:${dl(sc, 5)}s"><div class="cx-pl-h">${L('Und so sieht ein Verlust aus:', 'And this is what a loss looks like:')}</div><div><span>${L('Bezahlt', 'Paid')}</span><b>${eur(D.loss.paid)}</b></div><div><span>${L('Wahrer Wert', 'Actual value')}</span><b>${eur(D.loss.actual)}</b></div><div class="r"><span>${L('Verlust', 'Loss')}</span><b>${eurS(D.loss.profit, true)}</b></div></div></div>`;
    },
      lines: () => [line(L(`Probe zwei: live. Ein Trikot, Schätzwert ${say(lv.estimate)}.`, `Rehearsal two: live. A shirt, estimate ${say(lv.estimate)}.`), null, A),
        line(L('Die Kellen fliegen hoch – Gebot um Gebot!', 'Paddles fly up – bid after bid!'), null, Object.assign({ ms: 6800 }, M)),
        line(L(`Noch ${lv.clockFrom} Sekunden – jedes neue Gebot bringt fünf Sekunden dazu!`, `${lv.clockFrom} seconds left – every new bid adds five seconds!`), null, A),
        line(L('Höre ich noch mehr? Zum Ersten … zum Zweiten …', 'Do I hear any more? Going once … going twice …'), null, Object.assign({ gap: 500 }, M)),
        line(L(`Verkauft an ${tn(lv.win.team)} für ${say(lv.win.amount)}!`, `Sold to ${tn(lv.win.team)} for ${say(lv.win.amount)}!`), null, M),
        line(L(`Aber Vorsicht: Wer zu viel bezahlt, landet im Minus – hier ${say(-D.loss.profit)}.`, `But careful: overpay and you end up in the red – here ${say(-D.loss.profit)}.`), null, A)],
      cue: (i, inst) => { if (inst) return; if (i === 1) lv.steps.forEach((_, k) => H.at(200 + k * 1300, () => GAA.sfx('kick'))); if (i === 2) { GAA.sfx('clock'); H.at(1100, () => GAA.sfx('coin')); } if (i === 3) GAA.sfx('clockUrgent'); if (i === 4) { GAA.sfx('hammer3'); GAA.sfx('cheer'); } if (i === 5) GAA.sfx('groan'); } });

    /* ===== 8 · Hybrid & strategy ===== */
    const tips = [['🎯', L('Schätzwert ≠ wahrer Wert', 'Estimate ≠ actual value')], ['🧮', L('Budget einteilen – es gibt noch viele Lose', 'Pace your budget – many lots to come')],
      ['🪤', L('Fallen erkennen, Schnäppchen jagen', 'Spot the traps, hunt the bargains')], ['❓', L('Mysterium-Lose: blind kaufen = Risiko', 'Mystery lots: buying blind = risk')]];
    const modeLine = c.style === 'hybrid' ? L(`Heute spielen wir gemischt: mal live, mal verdeckt – rund ${Number(hy.hybridLivePct) || 50} Prozent live. Vor jedem Los seht ihr, welches Format kommt.`, `Tonight is hybrid: sometimes live, sometimes sealed – about ${Number(hy.hybridLivePct) || 50} percent live. Before every lot you’ll see which format is next.`)
      : c.style === 'live' ? L('Heute wird jedes Los live versteigert.', 'Tonight every lot is auctioned live.') : L('Heute wird jedes Los verdeckt geboten.', 'Tonight every lot is a sealed bid.');
    S.push({ ch: 'strategy', id: 'strategy', min: 13000, html: sc => `<div class="sc cx-sc cx-strategy">${plate(IMG.hall, sc, 'left', 'dim')}
        <div class="cx-modes"><div class="cx-mode ${c.style !== 'live' ? 'on' : ''}" style="animation-delay:.3s">🔒<b>${sealedName}</b></div><div class="cx-plus">${c.style === 'hybrid' ? '+' : '|'}</div><div class="cx-mode ${c.style !== 'sealed' ? 'on' : ''}" style="animation-delay:.6s">🔨<b>${liveName}</b></div></div>
        <div class="cx-tonight" style="animation-delay:${dl(sc, 0, 600)}s">${L('HEUTE', 'TONIGHT')}: <b>${esc(modeName)}</b></div>
        <div class="cx-tips">${tips.map((tp, k) => `<div class="cx-tip" style="animation-delay:${dl(sc, 1, 300 + k * 700)}s"><i>${tp[0]}</i><span>${tp[1]}</span></div>`).join('')}</div></div>`,
      lines: () => [line(modeLine, null, M),
        line(L('Strategie: Der Schätzwert ist nur ein Hinweis. Teilt euer Budget ein und meidet die Fallen!', 'Strategy: the estimate is only a hint. Pace your budget and avoid the traps!'), null, A)],
      cue: (i, inst) => { if (!inst) GAA.sfx(i === 0 ? 'gavel' : 'whoosh'); } });

    /* ===== 9 · Fast-forward montage (demo) ===== */
    S.push({ ch: 'montage', id: 'montage', min: 12500, html: sc => `<div class="sc cx-sc cx-montage">${plate(IMG.hall, sc, 'zoomfast')}
        <div class="cx-ff">⏩ ${T2('ZEITRAFFER', 'FAST FORWARD')}</div>${demoTag(H)}
        <div class="cx-ff-count"><span>${L('Los', 'Lot')}</span><b class="cx-roll" style="--to:${c.rounds};animation-duration:${Math.max(4, sdur(sc) - 3)}s"></b><em>/ ${c.rounds}</em></div>
        <div class="cx-strip" style="animation-duration:${Math.max(6, sdur(sc) - 1)}s">${Array.from({ length: Math.min(24, Math.max(10, c.rounds)) }, (_, k) => { const t = c.teams[(k * 7 + 3) % n]; return `<div class="cx-tile" style="--tc:${t.color};--tf:${fg(t.color)}"><i>${['🏺', '⚽', '🕰', '🖼', '💍', '🗡', '📜', '🏆'][k % 8]}</i><b>${L('Los', 'Lot')} ${k + 1}</b><span>${esc(t.name)}</span></div>`; }).join('')}</div>
        <div class="cx-flashes">${Array.from({ length: 16 }, (_, k) => { const t = c.teams[(k * 5 + 1) % n]; return `<div class="cx-flash" style="--tc:${t.color};--tf:${fg(t.color)};left:${6 + ((k * 37) % 78)}%;top:${26 + ((k * 23) % 22)}%;animation-delay:${0.5 + k * 0.6}s"><i>${((k * 5 + 1) % n) + 1}</i><span>${esc(t.name)}</span></div>`; }).join('')}</div>
        ${[0, 1, 2].map(k => stamp(L('VERKAUFT!', 'SOLD!'), 2.5 + k * 3.2, 'k' + k)).join('')}</div>`,
      lines: () => [line(L('Und dann geht es Schlag auf Schlag: Los für Los, Gebot für Gebot …', 'And then it’s blow after blow: lot after lot, bid after bid …'), null, A),
        line(L('… bis der letzte Hammer fällt.', '… until the final hammer falls.'), null, Object.assign({ gap: 900 }, M))],
      enter: [[800, 'hammer'], [3700, 'hammer'], [6900, 'hammer3']] });

    /* ===== 10 · Demo leaderboard + trophy ===== */
    const W = D.winner;
    S.push({ ch: 'result', id: 'board', mark: L('Beispielergebnis', 'Example result'), min: 17000, html: sc => `<div class="sc cx-sc cx-board">
        <div class="cx-board-h">${L('BEISPIELERGEBNIS — DEMONSTRATION', 'EXAMPLE RESULT — DEMONSTRATION')}<small>${esc(L('Fiktive Zahlen – das echte Ergebnis entscheidet ihr heute Abend.', 'Fictional numbers – the real result is up to you tonight.'))}</small></div>
        <div class="cx-formula" style="animation-delay:${dl(sc, 1)}s">${L('GESAMTGEWINN = TATSÄCHLICHER WERT − GESAMTAUSGABEN', 'TOTAL PROFIT = ACTUAL VALUE − TOTAL SPENT')}</div>
        <div class="cx-rows ${n > 6 ? 'dense' : ''}"><div class="cx-row head"><span>#</span><span>${L('Team', 'Team')}</span><span>${L('Tatsächlicher Wert', 'Actual value')}</span><span>${L('Ausgaben', 'Spent')}</span><span>${L('Gewinn', 'Profit')}</span></div>
          ${D.board.map((b, k) => `<div class="cx-row ${k === 0 ? 'win' : ''}" style="--tc:${b.color};animation-delay:${dl(sc, 0, 400 + (n - 1 - k) * 420)}s"><span>${k + 1}</span><span><i></i>${esc(b.name)}</span><span>${eur(b.value)}</span><span>${eur(b.spent)}</span><span class="${b.profit >= 0 ? 'pos' : 'neg'}">${eurS(b.profit, true)}</span></div>`).join('')}</div></div>`,
      lines: () => [line(L('So könnte die Tabelle aussehen – nur ein Beispiel!', 'The table could look like this – just an example!'), null, A),
        line(L('Es zählt der Gesamtgewinn: tatsächlicher Wert minus Gesamtausgaben.', 'What counts is total profit: actual value minus total spent.'), null, M),
        line(L(`In unserem Beispiel liegt ${W.name} vorn – mit ${say(W.profit)} Gewinn.`, `In our example ${W.name} come out on top – with ${say(W.profit)} profit.`), null, A)],
      cue: (i, inst) => { if (inst) return; if (i === 0) D.board.forEach((_, k) => H.at(400 + k * 420, () => GAA.sfx('beep'))); if (i === 2) GAA.sfx('cheer'); } });

    S.push({ ch: 'result', id: 'trophy', min: 11000, html: sc => `<div class="sc cx-sc cx-trophy">${plate(IMG.trophy, sc, 'up')}<div class="cx-beams gold"><i></i><i></i></div>
        <div class="cx-tr-t" style="animation-delay:${dl(sc, 0, 500)}s"><div class="cx-tr-1">${GAA.B.UP} AUCTION CHAMPIONS ${GAA.B.year}</div>
          <div class="cx-tr-2" style="--tc:${W.color}">${esc(W.name)}</div><div class="cx-tr-3">${esc(L('Beispiel-Sieger – Demonstration', 'Example winner – demonstration'))}</div></div></div>`,
      lines: () => [line(L(`Der Pokal: Christmas United Auction Champions 2026.`, `The trophy: Christmas United Auction Champions 2026.`), null, M),
        line(L('Heute Abend wird er wirklich vergeben!', 'Tonight it will be awarded for real!'), null, A)],
      cue: (i, inst) => { if (!inst && i === 0) { GAA.sfx('victory'); GAA.fx.confetti(0.9, ['#FCE003', '#e8c35a', '#ffffff']); } } });

    /* ===== 11 · Final lines + host-controlled start ===== */
    S.push({ ch: 'kickoff', id: 'final', min: 12000, html: sc => `<div class="sc cx-sc cx-final sc-finale ${I().reachedEnd ? 'ready slam' : ''}">
        ${plate(IMG.hall, sc, 'push', 'dim2')}
        <div class="cx-fl">${[L('DIE MANNSCHAFTEN SIND BEREIT.', 'THE TEAMS ARE READY.'), L('DIE MILLIONEN WARTEN.', 'THE MILLIONS ARE WAITING.'), L('DIE MEISTERSCHAFT BEGINNT JETZT!', 'THE CHAMPIONSHIP STARTS NOW!')].map((s, k) => `<span class="k${k}" style="animation-delay:${dl(sc, k, 100)}s,${k < 2 ? dl(sc, 3) : 999}s">${s}</span>`).join('')}</div>
        <div class="fx-end">
          <div class="fx-end-logo">${H.logo()}</div>
          <div class="fx-end-title">${GAA.B.UP}</div><div class="fx-end-sub">The Great Auction Championship ${GAA.B.year}</div>
          <div class="fin-teams">${c.teams.map(t => `<span style="--tc:${t.color}">${esc(t.name)}</span>`).join('')}</div>
          <button class="btn gold big begin-btn" data-act="intro-begin">🔨 ${L('DIE AUKTION BEGINNT!', 'START THE AUCTION!')}</button>
          <div class="cx-hostnote">${esc(L('Start nur durch den Spielleiter', 'Started by the host only'))}</div></div></div>`,
      lines: () => [line(L('Die Mannschaften sind bereit.', 'The teams are ready.'), null, Object.assign({ gap: 700 }, A)),
        line(L('Die Millionen warten.', 'The millions are waiting.'), null, Object.assign({ gap: 700 }, A)),
        line(L('Die Meisterschaft beginnt jetzt!', 'The championship starts now!'), null, M)],
      cue: (i, inst) => { if (inst) return; if (i < 2) GAA.sfx('boom'); if (i === 2) { GAA.sfx('hammer'); GAA.sfx('horn'); GAA.fx.confetti(1, ['#FCE003', '#17287F', '#ffffff']); } } });

    return S;
  };
  const I = () => GAA.Intro;

  C.chapterTitle = (key, H) => ({
    arrival: H.L('Die Ankunft', 'The arrival'), teams: H.L('Die Mannschaften', 'The teams'), hosts: H.L('Die Gastgeber', 'The hosts'),
    treasures: H.L('Die Schätze', 'The treasures'), sealed: H.L('Demo: Verdeckt', 'Demo: sealed'), live: H.L('Demo: Live', 'Demo: live'),
    strategy: H.L('Strategie', 'Strategy'), montage: H.L('Zeitraffer', 'Fast forward'), result: H.L('Beispielergebnis', 'Example result'), kickoff: H.L('Anpfiff', 'Kick-off')
  }[key] || key);
})();
