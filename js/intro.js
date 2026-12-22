/* =========================================================
   intro.js – Cinematic introduction with a REAL video player
   • The intro is a synchronised scene timeline: every scene and
     every narrated sentence has a fixed start time and duration.
     Seeking re-renders the scene and moves all of its CSS
     animations to the exact offset (Web Animations API), so
     rewind / forward / chapter jumps / timeline clicks really work.
   • Narration = browser text-to-speech (DE/EN) + subtitles. If a
     voice speaks slower than planned, the clock waits for it.
     When seeking, narration restarts at the start of the sentence.
   • Built from the REAL game configuration – nothing hard-coded.
   • The auction can only start from the final confirmation button,
     which appears when the intro has finished or was skipped.
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const LEAD = 600, GAP = 360, TAIL = 650;
  const I = {
    cfg: null, lang: 'de', scenes: [], chapters: [], dur: 0, t: 0, playing: false, hold: false, holdSince: 0,
    cur: -1, curLine: -1, pending: [], reachedEnd: false, muted: false, subs: true, vol: 1,
    speaking: false, speechPaused: false, uttTok: 0, raf: null, last: 0, returnTo: 'auction', preview: false, idleT: null, mode: 'intro'
  };
  const canSkip = () => I.mode === 'outro' || !!GAA.settings.introSkippable;
  GAA.Intro = I;

  /* ---------- helpers ---------- */
  function withLang(lang, fn) { const old = GAA.lang; GAA.lang = lang; try { return fn(); } finally { GAA.lang = old; } }
  const curL = () => I._L || I.lang;
  const L = (de, en) => { const l = (I._L || I.lang) === 'de' ? 'de' : 'en'; return GAA.B ? GAA.B.tx(l === 'de' ? de : en, l) : (l === 'de' ? de : en); };
  const eur = n => withLang(curL(), () => GAA.eur(n));
  const eurS = (n, s) => withLang(curL(), () => GAA.eur(n, s));
  function sayEur(n, dative) {
    const v = Math.round(n);
    if (curL() === 'de') {
      if (v === 1e6) return dative ? 'einer Million Euro' : 'eine Million Euro';
      if (v >= 1e6 && v % 1e5 === 0) return (v / 1e6).toLocaleString('de-DE') + ' Millionen Euro';
      return v.toLocaleString('de-DE') + ' Euro';
    }
    if (v === 1e6) return 'one million euros';
    if (v >= 1e6 && v % 1e5 === 0) return (v / 1e6).toLocaleString('en-GB') + ' million euros';
    return v.toLocaleString('en-GB') + ' euros';
  }
  function list(names) { return names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + L(' und ', ' and ') + names[names.length - 1]; }
  const line = (text, say, o) => Object.assign({ text, say: say || text }, o || {});
  const fmt = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /** Schedule a visual event on the TIMELINE (fires only while playing; cleared on seek). */
  function at(ms, fn) { I.pending.push({ time: I.t + ms, fn }); }

  /* ---------- configuration (always read from the real game) ---------- */
  I.buildConfig = function (G, S = GAA.settings) {
    const lots = G ? G.lots : GAA.game.buildLots(S);
    const teams = G ? G.teams : (GAA.UI.setupTeams.length ? GAA.UI.setupTeams : [{ name: 'Team A', color: '#e8c35a' }, { name: 'Team B', color: '#c0392b' }]);
    const visible = lots.filter(l => !l.mystery);
    const football = lots.filter(l => GAA.isFootball(l.item));
    const legends = [...new Set(visible.filter(l => GAA.isFootball(l.item) && l.item.legend).map(l => l.item.legend))];
    const va = visible.filter(l => !GAA.isFootball(l.item)).map(l => l.item), vf = visible.filter(l => GAA.isFootball(l.item)).map(l => l.item);
    const gallery = []; for (let i = 0; gallery.length < 10 && (i < va.length || i < vf.length); i++) { if (va[i]) gallery.push(va[i]); if (vf[i]) gallery.push(vf[i]); }
    return {
      teams: teams.map(t => ({ name: t.name, color: t.color, captain: t.captain || '' })), lang: GAA.lang, budget: G ? G.budget : Number(S.budget), rounds: lots.length,
      style: S.biddingStyle, auctioneer: !!S.auctioneerMode, progression: S.progression,
      mystery: lots.filter(l => l.mystery).length, football: football.length, traditional: lots.length - football.length, legends,
      awards: !!S.awardsEnabled, timer: Number(S.timer) || 60, increment: Number(S.increment) || 10000, showEstimates: !!S.showEstimates,
      gallery: gallery.length ? gallery : lots.slice(0, 6).filter(l => !l.mystery).map(l => l.item), antiqueItems: va.slice(0, 3), footballItems: vf.slice(0, 3),
      catalogSize: GAA.catalog.length, montageFootball: pickMontage(lots, ['fb_messi', 'fb_cr7', 'fb_maradona', 'fb_pele', 'fb_matthaeus'], ['fb_zidane', 'fb_beckenbauer', 'fb_cruyff', 'fb_ronaldinho', 'fb_maldini', 'fb_henry']),
      montageAntique: pickMontage(lots, ['aureus', 'brooch', 'goldwatch', 'landscape'], ['denarii', 'necklace', 'railwatch', 'portrait', 'mingvase', 'jewelegg']),
      mysteryCovers: lots.filter(l => l.mystery && l.item.mysteryImg).slice(0, 3).map(l => GAA.asset(l.item.mysteryImg))
    };
  };

  /** Montage items from the catalogue – never an item that is a covered mystery lot tonight. */
  function pickMontage(lots, want, alts) {
    const hidden = new Set(lots.filter(l => l.mystery).map(l => l.item.id)), out = [];
    for (const id of want.concat(alts)) { if (out.length >= want.length) break; const it = GAA.catalog.find(i => i.id === id); if (it && !hidden.has(id)) out.push(it); }
    return out;
  }

  /* ---------- visuals ---------- */
  const img = it => GAA.UI.imgHTML(it);
  const photo = key => GAA.clubImg(key);
  const logo = () => `<img class="fx-logo-img" src="${GAA.clubLogo()}" alt="${GAA.B.name}">`;
  /** On-screen headline in the narration language (+ small translation if subtitles use the other language). */
  const T2 = (de, en) => { const main = L(de, en); const other = I.lang === 'de' ? en : de; return I.subLang && I.subLang !== I.lang ? `${main}<small class="fx-tr">${other}</small>` : main; };
  /** seconds from scene start to line k (for CSS animation delays that stay in sync when seeking) */
  const dl = (sc, k, plus = 0) => { const ln = sc._lines[Math.min(k, sc._lines.length - 1)]; return ((ln ? ln.start - sc.start : 0) + plus) / 1000; };
  const sdur = sc => (sc.end - sc.start) / 1000;
  /** Ken-Burns photo layer. dir: in|out|left|right */
  const kb = (key, sc, from, to, dir = 'in', cls = '') => `<div class="fx-photo kb-${dir} ${cls}" style="background-image:url('${photo(key)}');animation-delay:${from}s,${from}s;animation-duration:.9s,${Math.max(1, to - from + 1.2)}s"></div>`;

  /** Helpers shared with the championship outro (js/outro.js). */
  const H = { L, T2: (de, en) => T2(de, en), line, dl, sdur, kb, logo: () => logo(), img: it => img(it), photo: k => photo(k), esc, at: (ms, fn) => at(ms, fn), eur, eurS,
    sayEur: n => (GAA.spokenAmount ? GAA.spokenAmount(n, curL()) : sayEur(n)), list, curL, I, tr: o => (o ? (typeof o === 'string' ? o : o[curL()] || o.de || o.en || '') : '') };

  /* ---------- scenes (chapter key, html(sc), lines, cue(lineIndex, instant)) ---------- */
  function sceneDefs() {
    if (I.mode === 'outro' && GAA.Outro) return GAA.Outro.scenes(I.cfg, H);
    if (I.mode === 'intro' && GAA.Cinema && !I.classic) return GAA.Cinema.scenes(I.cfg, H);
    const c = I.cfg;
    const sealedName = L('Verdeckte Gebote', 'Sealed bids'), liveName = L('Live-Auktion', 'Live auction');
    const selName = c.style === 'hybrid' ? L('beides – mal live, mal verdeckt', 'both – sometimes live, sometimes sealed') : c.style === 'live' ? liveName : sealedName;
    const names = c.teams.map(t => t.name);
    const S = [];

    /* ===== Chapter 1 – The big opening ===== */
    S.push({ ch: 'opening', id: 'kickoff', min: 13500, html: sc => `<div class="sc fx-sc fx-kick">
        <div class="fx-towers">${[0, 1, 2, 3].map(k => `<i class="fx-tower t${k}" style="animation-delay:${0.5 + k * 0.45}s"></i>`).join('')}</div>
        ${kb('dressing1', sc, dl(sc, 1), dl(sc, 2), 'in', 'dim')}${kb('huddle1', sc, dl(sc, 2), sdur(sc), 'left', 'dim')}
        <div class="fx-vignette"></div>
        <div class="fx-kick-logo" style="animation-delay:${2.4}s"><div class="fx-ring"></div>${logo()}</div>
        <div class="fx-kick-tag" style="animation-delay:${dl(sc, 2, 400)}s">${T2('Präsentiert von Christmas United', 'Presented by Christmas United')}</div></div>`,
      lines: () => [line(L('Meine Damen und Herren …', 'Ladies and gentlemen …')),
        line(L('Spieler, Trainer, Fans – und alle, die heute behaupten, Ahnung von Fußball zu haben …', 'Players, coaches, fans – and everyone who claims tonight to know anything about football …')),
        line(L('herzlich willkommen zur wohl wichtigsten Veranstaltung des Jahres!', 'welcome to what is probably the most important event of the year!'))],
      enter: [[250, 'crowdSwell', 7], [500, 'flood'], [950, 'flood'], [1400, 'flood'], [1850, 'flood']],
      cue: (i, instant) => { if (i === 2 && !instant) GAA.sfx('crowdSwell', 4); } });

    S.push({ ch: 'opening', id: 'title', min: 11000, html: sc => `<div class="sc fx-sc fx-title">
        ${kb('dressing2', sc, 0, sdur(sc), 'out', 'dim2')}
        <div class="fx-vignette"></div>
        <div class="fx-nope" style="animation-delay:${dl(sc, 2)}s">
          <span class="fx-x" style="animation-delay:${dl(sc, 0, 300)}s">CHAMPIONS LEAGUE</span>
          <span class="fx-x" style="animation-delay:${dl(sc, 1, 300)}s">DFB-POKALFINALE</span></div>
        <div class="fx-titleblock" style="animation-delay:${dl(sc, 2, 200)}s">
          <div class="fx-tlogo">${logo()}</div>
          <div class="fx-t1">${GAA.B.UP}</div>
          <div class="fx-t2">THE GREAT AUCTION CHAMPIONSHIP ${GAA.B.year}</div>
          <div class="fx-t3" style="animation-delay:${dl(sc, 3) - dl(sc, 2, 200)}s">${T2('Heute zählt nicht der stärkste Schuss. Heute zählt das beste Gebot.', 'Tonight it’s not the hardest shot that counts. It’s the best bid.')}</div></div></div>`,
      lines: () => [line(L('Nein, nicht zur Champions League …', 'No, not the Champions League …')),
        line(L('nicht zum DFB-Pokalfinale …', 'not the German Cup final …')),
        line(L('sondern zur Weihnachtsauktion von Christmas United 2026!', 'but the Christmas United Christmas Auction 2026!')),
        line(L('Heute zählt nicht der stärkste Schuss. Heute zählt das beste Gebot.', 'Tonight it’s not the hardest shot that counts. It’s the best bid.'))],
      cue: (i, instant) => { if (instant) return; if (i < 2) GAA.sfx('whoosh'); if (i === 2) { GAA.sfx('horn'); setTimeout(() => GAA.sfx('boom'), 250); GAA.fx.confetti(0.5, ['#FCE003', '#17287F', '#ffffff']); } } });

    /* ===== Chapter 2 – Dressing-room banter ===== */
    const tags = [L('ABSEITS? · FEHLPASS? · 100 %-CHANCE?', 'OFFSIDE? · MISPLACED PASS? · SITTER?'), L('GOLD · ANTIQUITÄTEN · TRIKOTS', 'GOLD · ANTIQUES · SHIRTS'), L('BUDGET IM AUS', 'BUDGET OUT OF PLAY'), L('AUSREDEN-WELTMEISTER? STRATEGIE GEFRAGT!', 'EXCUSE CHAMPIONS? STRATEGY REQUIRED!')];
    const bPhotos = ['team', 'dressing1', 'pitch', 'dressing2'];
    S.push({ ch: 'banter', id: 'banter', min: 22000, html: sc => `<div class="sc fx-sc fx-banter">
        <div class="fx-pitchlines"></div>
        <div class="fx-score"><span class="fx-sc-team">${GAA.B.short}</span><span class="fx-sc-res">0 : 0</span><span class="fx-sc-team alt">${L('KONTO', 'BANK')}</span><span class="fx-sc-clock">${L('Weihnachtsfeier', 'Christmas party')}</span></div>
        <div class="fx-cards">${bPhotos.map((p, k) => `<div class="fx-pcard ${p === 'pitch' ? 'pitch' : ''}" style="animation-delay:${dl(sc, k)}s;z-index:${k + 1}"><div class="fx-pcard-img" style="background-image:url('${photo(p)}')"></div><div class="fx-pcard-bar"><i></i><span>${GAA.B.UP}</span><b>${['№ 1928', '№ 90', '№ 100', '№ 24'][k]}</b></div></div>`).join('')}</div>
        <div class="fx-lower">${tags.map((tg, k) => `<div class="fx-lt" style="animation-delay:${dl(sc, k, 200)}s,${dl(sc, k + 1)}s">${esc(tg)}</div>`).join('')}</div>
        <div class="fx-banner" style="animation-delay:${dl(sc, 4)}s"><span>${T2('90 MINUTEN FUSSBALL? NEIN.', '90 MINUTES OF FOOTBALL? NO.')}</span><b>${T2('HEUTE WIRD GEHANDELT!', 'TONIGHT WE TRADE!')}</b></div></div>`,
      lines: () => [line(L('Auf dem Platz diskutieren wir über Abseits, Fehlpässe und Hundertprozentige …', 'On the pitch we argue about offside, misplaced passes and open goals we somehow missed …')),
        line(L('heute diskutieren wir über Gold, Antiquitäten und völlig überteuerte Fußballtrikots!', 'tonight we argue about gold, antiques and wildly overpriced football shirts!')),
        line(L('Wer sonst den Ball ins Aus drischt, schießt heute vielleicht sein ganzes Budget ins Aus.', 'Whoever usually blasts the ball out of play might blast the whole budget out tonight.')),
        line(L('Und wer immer die beste Ausrede parat hat, braucht heute ausnahmsweise eine Strategie!', 'And whoever always has the best excuse needs, just this once, a strategy!')),
        line(L('Neunzig Minuten Fußball? Nein. Heute wird gehandelt!', 'Ninety minutes of football? No. Tonight we trade!'))],
      cue: (i, instant) => { if (instant) return; if (i === 4) { GAA.sfx('whistle'); setTimeout(() => GAA.sfx('boom'), 700); } else GAA.sfx('whoosh'); } });

    /* ===== Chapter 3 – The rules ===== */
    const catN = c.catalogSize, allLots = c.rounds >= catN;
    S.push({ ch: 'rules', id: 'lineup', min: 13000, html: sc => `<div class="sc fx-sc fx-rules">
        <div class="fx-h">${T2('Die Aufstellungen', 'The line-ups')}</div>
        <div class="fx-lineup">${c.teams.map((t, k) => `<div class="fx-team" style="--tc:${t.color};animation-delay:${dl(sc, 1, 300 + k * 260)}s"><div class="fx-shirt"><svg viewBox="0 0 64 60"><path d="M20 4 L8 10 L2 24 L12 28 L14 22 L14 56 L50 56 L50 22 L52 28 L62 24 L56 10 L44 4 Q32 14 20 4Z" fill="var(--tc)" stroke="rgba(255,255,255,.7)" stroke-width="2"/></svg><b>${k + 1}</b></div><div class="fx-team-name">${esc(t.name)}</div><div class="fx-team-budget" style="animation-delay:${dl(sc, 2) - dl(sc, 1, 300 + k * 260)}s">${eur(c.budget)}</div></div>`).join('')}</div>
        <div class="fx-cat" style="animation-delay:${dl(sc, 3)}s"><b>${catN}</b><span>${T2('Sammlerstücke im Katalog', 'collectibles in the catalogue')}</span></div>
        <div class="fx-cat lots" style="animation-delay:${dl(sc, 3, 3600)}s"><b>${c.rounds}</b><span>${T2('Lose heute unter dem Hammer', 'lots under the hammer tonight')}</span></div></div>`,
      lines: () => [line(L('Die Regeln sind einfach.', 'The rules are simple.')),
        line(L(`${c.teams.length} Teams laufen heute auf: ${list(names)}.`, `${c.teams.length} teams take the field tonight: ${list(names)}.`)),
        line(L(`Jedes Team startet mit ${eur(c.budget)}.`, `Every team starts with ${eur(c.budget)}.`), L(`Jedes Team startet mit ${sayEur(c.budget, true)}.`, `Every team starts with ${sayEur(c.budget)}.`)),
        line(L(`Im Katalog: ${catN} Sammlerstücke – von antiken Schätzen bis zu Fußball-Legenden. ` + (allLots ? 'Heute kommen alle unter den Hammer.' : `Heute kommen ${c.rounds} davon unter den Hammer.`), `In the catalogue: ${catN} collectibles – from ancient treasures to football legends. ` + (allLots ? 'Tonight, every one goes under the hammer.' : `Tonight, ${c.rounds} of them go under the hammer.`)))],
      cue: (i, instant) => { if (!instant && (i === 1 || i === 3)) GAA.sfx('whoosh'); if (!instant && i === 2) GAA.sfx('coin'); } });

    const card = (live, nm, pts, k, sc) => `<div class="fx-fmt ${(c.style === 'hybrid' || (c.style === 'live') === live) ? 'sel' : ''}" style="animation-delay:${dl(sc, k)}s"><div class="fx-fmt-ic">${live ? '🔨' : '🔒'}</div><b>${nm}</b><ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul>${(c.style === 'hybrid' || (c.style === 'live') === live) ? `<div class="fx-stamp" style="animation-delay:${dl(sc, 3) - dl(sc, k)}s">${L('HEUTE', 'TONIGHT')}</div>` : ''}</div>`;
    S.push({ ch: 'rules', id: 'formats', mark: L('Die zwei Bietverfahren', 'The two bidding formats'), html: sc => `<div class="sc fx-sc fx-rules">
        <div class="fx-h">${T2('Zwei Arten zu bieten', 'Two ways to bid')}</div>
        <div class="fx-fmts">${card(false, sealedName, [L('geheim beim Spielleiter abgeben', 'hand in secretly to the host'), L('höchstes Gebot gewinnt', 'highest bid wins'), L('Gleichstand → Stechen oder Münzwurf', 'tie → tiebreaker or coin toss')], 1, sc)}${card(true, liveName, [L('offen überbieten', 'outbid openly'), L(`Schritte ab ${eur(c.increment)}`, `steps from ${eur(c.increment)}`), L('Zum Ersten, zum Zweiten … VERKAUFT!', 'Going once, going twice … SOLD!')], 2, sc)}</div>
        <div class="fx-host" style="animation-delay:${dl(sc, 4)}s">🎙 ${T2('Der Spielleiter eröffnet, schließt und gibt den Zuschlag', 'The host opens, closes and calls the sale')}</div>
        <div class="fx-host b" style="animation-delay:${dl(sc, 4, 2600)}s">💶 ${T2('Niemand bietet mehr, als auf dem Konto ist', 'Nobody bids more than they have left')}</div></div>`,
      lines: () => [line(L('Geboten wird auf zwei Arten.', 'There are two ways to bid.')),
        line(L('Verdeckt: Jedes Team bietet geheim, das höchste Gebot gewinnt – bei Gleichstand Stechen oder Münzwurf.', 'Sealed: every team bids in secret, the highest bid wins – a tie means a tiebreaker or a coin toss.')),
        line(L('Live-Auktion: Es wird offen überboten, bis der Hammer fällt.', 'Live auction: teams outbid each other openly until the hammer falls.')),
        line(L(`Heute spielen wir: ${selName}!`, `Tonight we play: ${selName}!`)),
        line(c.auctioneer ? L('Der Auktionator eröffnet, schließt und gibt den Zuschlag. Geboten wird nur bis zum Kontostand.', 'The auctioneer opens, closes and calls the sale. Nobody bids beyond their bank balance.') : L('Der Spielleiter eröffnet, schließt und gibt den Zuschlag. Geboten wird nur bis zum Kontostand.', 'The host opens, closes and calls the sale. Nobody bids beyond their bank balance.'))],
      cue: (i, instant) => { if (!instant && i === 3) GAA.sfx('gavel'); } });

    const exCard = (price, value, k, sc) => { const pl = value - price; return `<div class="fx-ex ${pl >= 0 ? 'pos' : 'neg'}" style="animation-delay:${dl(sc, k)}s"><div><span>${L('Kaufpreis', 'Price paid')}</span><b>${eur(price)}</b></div><div><span>${L('Wahrer Wert', 'Actual value')}</span><b>${eur(value)}</b></div><div class="fx-ex-res" style="animation-delay:${k === 2 ? 0.9 : dl(sc, 4) - dl(sc, k)}s"><span>${pl >= 0 ? L('Gewinn', 'Profit') : L('Verlust', 'Loss')}</span><b>${eurS(pl, true)}</b></div></div>`; };
    S.push({ ch: 'rules', id: 'value', mark: L('Gewinn & Verlust', 'Profit & loss'), html: sc => `<div class="sc fx-sc fx-rules">
        <div class="fx-h">${T2('Teuer heißt nicht gut', 'Expensive doesn’t mean good')}</div>
        <div class="fx-reveal-hint" style="animation-delay:${dl(sc, 1)}s">🔒 → ✨ ${T2('Nach jedem Zuschlag: der wahre Wert', 'After every sale: the actual value')}</div>
        <div class="fx-exs">${exCard(100000, 180000, 2, sc)}${exCard(250000, 80000, 3, sc)}</div>
        <div class="fx-kabine" style="animation-delay:${dl(sc, 4)}s">🧥 ${T2('Erklärung für die Kabine: dringend benötigt', 'Explanation for the dressing room: urgently needed')}</div>
        <div class="fx-formula" style="animation-delay:${dl(sc, 5)}s"><span>${L('Bargeld', 'Cash')}</span><i>+</i><span>${L('wahrer Wert aller Schätze', 'actual value of all treasures')}</span><i>=</i><span class="y">${L('Gesamtwert', 'Total value')}</span></div></div>`,
      lines: () => [line(L('Aber Vorsicht: Ein hoher Preis bedeutet nicht automatisch einen guten Kauf!', 'But careful: a high price doesn’t automatically mean a good buy!')),
        line(L('Nach jedem Zuschlag kommt der wahre Wert ans Licht.', 'After every sale, the actual value comes to light.')),
        line(L('Wer clever einkauft, macht Gewinn.', 'Buy cleverly and you make a profit.')),
        line(L('Wer zu viel bezahlt …', 'Pay too much …'), null, { gap: 1100 }),
        line(L('… darf sich schon mal eine gute Erklärung für die Kabine überlegen!', '… and you’d better start working on an explanation for the dressing room!')),
        line(L('Am Ende zählt der Gesamtwert: Bargeld plus wahrer Wert. Der größte Gewinn holt den Titel.', 'At the end, total value counts: cash plus actual value. The biggest profit takes the title.'))],
      cue: (i, instant) => { if (instant) return; if (i === 2) GAA.sfx('profit'); if (i === 3) GAA.sfx('loss'); if (i === 4) GAA.sfx('whistle'); } });

    /* ===== Chapter 4 – Legends & treasures ===== */
    S.push({ ch: 'legends', id: 'montage', min: 18000, html: sc => `<div class="sc fx-sc fx-montage">
        <div class="fx-led"><span>${esc(L('LEGENDEN · SCHÄTZE · RISIKO · ', 'LEGENDS · TREASURES · RISK · ').repeat(6))}</span></div>
        <div class="fx-strip fb">${c.montageFootball.map((it, k) => `<div class="fx-tile" style="animation-delay:${dl(sc, 0, 150 + k * 520)}s"><div class="fx-tile-img">${img(it)}</div><span>${esc(it.legend || GAA.tr(it.name))}</span></div>`).join('')}</div>
        <div class="fx-strip ant">${c.montageAntique.map((it, k) => `<div class="fx-tile" style="animation-delay:${dl(sc, 1, 150 + k * 560)}s"><div class="fx-tile-img">${img(it)}</div><span>${esc(GAA.tr(it.name))}</span></div>`).join('')}</div>
        <div class="fx-slam" style="animation-delay:${dl(sc, 2, 300)}s,${dl(sc, 3, -200)}s">${T2('LEGENDEN. SCHÄTZE. RISIKO.', 'LEGENDS. TREASURES. RISK.')}</div>
        <div class="fx-scale" style="animation-delay:${dl(sc, 3)}s"><span class="up">💰 ${L('reich', 'rich')}</span><span class="dn" style="animation-delay:${dl(sc, 4) - dl(sc, 3)}s">🙈 ${L('Fehlpass, 90. Minute', 'misplaced pass, 90th minute')}</span></div>
        ${c.mystery ? `<div class="fx-mys" style="animation-delay:${dl(sc, 5)}s">${c.mysteryCovers.map(src => `<div class="fx-mys-c"><img src="${src}" alt=""><b>?</b></div>`).join('')}<span>${c.mystery}× ${L('Mysterium-Los', 'mystery lot')}</span></div>` : ''}
        <div class="fx-fine">${esc(L('Fußball-Stücke: fiktive Fan-Sammlerstücke für dieses Spiel – nicht signiert, nicht getragen.', 'Football pieces: fictional fan collectibles for this game – not signed, not worn.'))}</div></div>`,
      lines: () => {
        const short = c.montageFootball.map(it => it.legend).filter(Boolean).map(n => /Xavi|Ronaldinho|Pelé/.test(n) ? n.split(' ')[0] : n.split(' ').pop());
        const out = [line(`${list(short)} …`),
          line(L('römisches Gold, viktorianischer Schmuck, Taschenuhren, alte Meister …', 'Roman gold, Victorian jewellery, pocket watches, old masters …')),
          line(L('Gold, Silber, Geschichte – und jede Menge Risiko!', 'Gold, silver, history – and plenty of risk!')),
          line(L('Manche Schätze machen euch reich.', 'Some treasures will make you rich.')),
          line(L('Andere sind ungefähr so wertvoll wie ein Fehlpass in der neunzigsten Minute.', 'Others are worth about as much as a misplaced pass in the ninetieth minute.'))];
        if (c.mystery) out.push(line(L(`Und ${c.mystery === 1 ? 'ein Mysterium-Los bleibt' : c.mystery + ' Mysterium-Lose bleiben'} verhüllt – bis nach dem Zuschlag.`, `And ${c.mystery === 1 ? 'one mystery lot stays' : c.mystery + ' mystery lots stay'} covered – until after the hammer falls.`)));
        return out;
      },
      cue: (i, instant) => { if (instant) return; if (i === 2) { GAA.sfx('boom'); } else if (i === 5) GAA.sfx('mysteryIntro'); else GAA.sfx('whoosh'); } });

    /* ===== Chapter 5 – The final challenge ===== */
    S.push({ ch: 'finale', id: 'challenge', min: 21000, html: sc => `<div class="sc fx-sc fx-challenge">
        ${kb('huddle2', sc, 0, dl(sc, 3), 'in', 'dim')}${kb('dressing1', sc, dl(sc, 3), dl(sc, 5), 'right', 'dim')}${kb('team', sc, dl(sc, 5), sdur(sc), 'in', 'dim team')}
        <div class="fx-vignette"></div>
        <div class="fx-nots" style="animation-delay:0s,${dl(sc, 3)}s">${[L('KEINE FUSSBALLSCHUHE', 'NO BOOTS'), L('KEINE TAKTIKTAFEL', 'NO TACTICS BOARD'), L('KEIN SCHIEDSRICHTER', 'NO REFEREE')].map((s, k) => `<span style="animation-delay:${dl(sc, k, 200)}s">${s}</span>`).join('')}</div>
        <div class="fx-virtues">${[L('KÖPFCHEN', 'BRAINS'), L('MUT', 'NERVE'), L('GLÜCK', 'LUCK')].map((v, k) => `<b style="animation-delay:${dl(sc, 3, 300 + k * 650)}s">${v}</b>`).join('')}</div>
        <div class="fx-ready" style="animation-delay:${dl(sc, 5)}s">${T2('Seid ihr bereit?', 'Are you ready?')}</div>
        <div class="fx-champ" style="animation-delay:${dl(sc, 6, 200)}s"><div class="fx-champ-logo">${logo()}</div><div class="fx-c1">${T2('WER HOLT DEN TITEL?', 'WHO TAKES THE TITLE?')}</div><div class="fx-c2">${GAA.B.UP} AUCTION CHAMPION ${GAA.B.year}</div></div></div>`,
      lines: () => [line(L('Heute braucht ihr keine Fußballschuhe.', 'Tonight you won’t need football boots.')),
        line(L('Keine Taktiktafel.', 'No tactics board.')),
        line(L('Und ausnahmsweise entscheidet auch nicht der Schiedsrichter!', 'And for once, the referee doesn’t decide anything!')),
        line(L('Heute zählen Köpfchen, Mut – und ein bisschen Glück.', 'Tonight it’s all about brains, nerve – and a little luck.')),
        line(L('Also, Christmas United …', 'So, Christmas United …'), null, { gap: 1200 }),
        line(L('seid ihr bereit?', 'are you ready?'), null, { gap: 1300 }),
        line(L('Wer wird der Auktionskönig von Christmas United?', 'Who will be the Auction King of Christmas United?'))],
      cue: (i, instant) => { if (instant) return; if (i === 2) GAA.sfx('whistle'); if (i === 5) GAA.sfx('crowdSwell', 4); if (i === 6) { GAA.sfx('horn'); GAA.fx.confetti(0.6, ['#FCE003', '#17287F', '#ffffff']); } } });

    S.push({ ch: 'finale', id: 'countdown', min: 7600, html: sc => `<div class="sc fx-sc fx-countdown sc-finale ${I.reachedEnd ? 'ready slam' : ''}">
        <div class="fx-towers lit">${[0, 1, 2, 3].map(k => `<i class="fx-tower t${k}"></i>`).join('')}</div>
        <div class="fx-cd">${[3, 2, 1].map((n, k) => `<b style="animation-delay:${dl(sc, 0, k * 1000)}s">${n}</b>`).join('')}</div>
        <div class="fx-kickoff" style="animation-delay:${dl(sc, 1)}s">${L('ANPFIFF!', 'KICK-OFF!')}</div>
        <div class="fx-end">
          <div class="fx-end-logo">${logo()}</div>
          <div class="fx-end-title">${GAA.B.UP}</div><div class="fx-end-sub">${GAA.B.event.en} ${GAA.B.year}</div>
          <div class="fin-teams">${c.teams.map(t => `<span style="--tc:${t.color}">${esc(t.name)}</span>`).join('')}</div>
          <button class="btn gold big begin-btn" data-act="intro-begin">⚽ ${L('ANPFIFF – DIE AUKTION BEGINNT!', 'KICK-OFF – LET THE AUCTION BEGIN!')}</button></div></div>`,
      lines: () => [line(L('Drei … zwei … eins …', 'Three … two … one …'), null, { ms: 3200 }), line(L('Anpfiff!', 'Kick-off!'), null, { ms: 1500 })],
      cue: (i, instant) => { if (instant) return; if (i === 0) { [0, 1000, 2000].forEach(ms => at(ms, () => GAA.sfx('beep'))); } if (i === 1) { GAA.sfx('beepGo'); GAA.sfx('whistle'); setTimeout(() => GAA.sfx('horn'), 300); GAA.fx.confetti(1.1, ['#FCE003', '#17287F', '#ffffff']); } } });
    return S;
  }

  function chapterTitle(key) {
    if (I.mode === 'outro' && GAA.Outro) return GAA.Outro.chapterTitle(key, H);
    if (I.mode === 'intro' && GAA.Cinema && !I.classic) return GAA.Cinema.chapterTitle(key, H);
    return {
      opening: L('Der große Auftakt', 'The big opening'),
      banter: L('Kabinengeflüster', 'Dressing-room banter'),
      rules: L('Die Regeln', 'The rules'),
      legends: L('Legenden & Schätze', 'Legends & treasures'),
      finale: L('Die finale Challenge', 'The final challenge')
    }[key];
  }

  /* ---------- timeline ---------- */
  function estimate(text) { return Math.min(12000, Math.max(1600, text.length * 60 + 420)); }
  function buildTimeline() {
    I.scenes = sceneDefs();
    // subtitles may use the other language: build the same scenes in that language (identical structure)
    let subScenes = null;
    if (I.subLang && I.subLang !== I.lang) { I._L = I.subLang; try { subScenes = sceneDefs(); } finally { I._L = null; } }
    let t = 0;
    I.scenes.forEach((sc, k) => {
      sc._lines = sc.lines(); sc.start = t;
      if (subScenes && subScenes[k]) { I._L = I.subLang; try { sc._sub = subScenes[k].lines().map(l => l.text); } finally { I._L = null; } } else sc._sub = null;
      let lt = t + LEAD;
      sc._lines.forEach(ln => { ln.start = lt; ln.dur = ln.ms || estimate(ln.say || ln.text); lt += ln.dur + (ln.gap != null ? ln.gap : GAP); });
      sc.end = Math.max(lt + TAIL, t + (sc.min || 0)); t = sc.end;
    });
    I.dur = t;
    I.chapters = [];
    I.scenes.forEach((sc, k) => {
      if (!I.chapters.length || I.chapters[I.chapters.length - 1].key !== sc.ch) I.chapters.push({ key: sc.ch, title: chapterTitle(sc.ch), start: sc.start, scene: k, subs: [] });
      if (sc.mark) I.chapters[I.chapters.length - 1].subs.push({ title: sc.mark, start: sc.start });
    });
    I.chapters.forEach((ch, k) => { ch.end = k < I.chapters.length - 1 ? I.chapters[k + 1].start : I.dur; });
  }
  const sceneAt = t => { for (let k = 0; k < I.scenes.length; k++) if (t < I.scenes[k].end) return k; return I.scenes.length - 1; };
  const lineAt = (sc, t) => { let li = -1; sc._lines.forEach((ln, k) => { if (t >= ln.start) li = k; }); return li; };
  const chapterAt = t => { let ci = 0; I.chapters.forEach((c, k) => { if (t >= c.start) ci = k; }); return ci; };

  /* ---------- animations follow the clock ---------- */
  function stageAnims() { const st = $('#iStage'); return st && st.getAnimations ? st.getAnimations({ subtree: true }) : []; }
  function seekAnims(offset) { stageAnims().forEach(a => { try { a.currentTime = offset; } catch (e) { /* ignore */ } }); seekVids(offset); }
  function pauseAnims() { stageAnims().forEach(a => { try { a.pause(); } catch (e) {} }); vids().forEach(v => { try { v.pause(); } catch (e) {} }); }
  function playAnims() { stageAnims().forEach(a => { try { if (a.playState !== 'finished') a.play(); } catch (e) {} }); vids().forEach(v => { vidAudio(v); if (!v.ended && v.currentTime < (v.duration || 1e9) - 0.05) { const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => {}); }); } }); }
  /* genuine video clips inside a scene follow the same clock (seek / pause / play / volume) */
  const vids = () => { const st = $('#iStage'); return st ? [...st.querySelectorAll('video.cx-vid')] : []; };
  function vidAudio(v) { v.muted = I.muted || I.vol === 0; v.volume = Math.max(0, Math.min(1, I.vol * 0.85)); }
  function seekVids(offset) {
    vids().forEach(v => {
      const go = () => { const d = v.duration || 0; const t = (Number(v.dataset.v0) || 0) + offset / 1000; try { v.currentTime = d ? Math.min(Math.max(0, t), d - 0.04) : Math.max(0, t); } catch (e) {} };
      if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', () => { go(); if (I.playing) playAnims(); }, { once: true });
    });
  }
  I.vids = vids;

  function enterScene(k) {
    const sc = I.scenes[k], st = $('#iStage'); if (!st) return;
    I.cur = k; I.curLine = -1; I.pending = [];
    st.innerHTML = sc.html(sc);
    const li = lineAt(sc, I.t);
    for (let j = 0; j < li; j++) if (sc.cue) try { sc.cue(j, true); } catch (e) {}
    seekAnims(I.t - sc.start);
    if (!I.playing) pauseAnims();
    if (I.playing && I.t - sc.start < 300) {
      if (k > 0) GAA.sfx(I.scenes[k - 1].ch !== sc.ch ? 'boom' : 'whoosh');
      if (sc.sfx) GAA.sfx(sc.sfx);
      (sc.enter || []).forEach(([ms, name, arg]) => at(Math.max(0, ms - (I.t - sc.start)), () => GAA.sfx(name, arg)));
    }
    setSub('');
  }
  function activateLine(k) {
    const sc = I.scenes[I.cur]; const ln = sc._lines[k];
    I.curLine = k; setSub(sc._sub && sc._sub[k] != null ? sc._sub[k] : ln.text, ln.who);
    const stg = $('#iStage'); if (stg) stg.dataset.speaker = ln.who || '';
    if (sc.cue) try { sc.cue(k, !I.playing); } catch (e) {}
    if (I.playing) speak(ln);
  }
  const WHO = { M: GAA.B.H1, A: GAA.B.H2 };
  function setSub(text, who) { const s = $('#iSub'); if (!s) return; const key = (who || '') + '|' + text; if (s.dataset.key !== key) { s.dataset.key = key; s.innerHTML = text ? `<span>${who && WHO[who] ? `<b class="i-who ${who}">${WHO[who]}</b>` : ''}${esc(text)}</span>` : ''; s.classList.remove('in'); void s.offsetWidth; s.classList.add('in'); } }
  /* subtitle size: auto (original responsive size) | s | m | l | xl | custom px (16–60). Sizes are px on a 1920×1080 screen and scale with the display. */
  const SUB_SIZES = { s: 18, m: 24, l: 32, xl: 42 };
  function subPx(v) { return SUB_SIZES[v] || (Number(v) ? Math.max(16, Math.min(60, Math.round(Number(v)))) : 0); }
  I.applySubSize = function () {
    const r = $('#introRoot'); if (!r) return;
    const v = GAA.settings.introSubSize || 'auto', px = subPx(v);
    r.classList.toggle('sub-sized', !!px);
    if (px) { r.style.setProperty('--sub-px', px); r.style.setProperty('--sub-k', Math.max(0.75, Math.min(2, Math.min(innerWidth / 1920, innerHeight / 1080))).toFixed(3)); }
    document.querySelectorAll('#iSubMenu [data-size]').forEach(b => b.classList.toggle('on', String(b.dataset.size) === String(SUB_SIZES[v] ? v : (px ? 'custom' : 'auto'))));
    const rg = $('#iSubRange'), lb = $('#iSubVal'); if (rg) rg.value = px || 24; if (lb) lb.textContent = (px ? px : '—') + ' px';
  };
  I.setSubSize = function (v) {
    GAA.settings.introSubSize = v === 'custom' ? subPx($('#iSubRange') ? $('#iSubRange').value : 24) || 24 : v; GAA.saveSettings(); I.applySubSize();
    const s = $('#iSub'); if (s && !s.textContent) { setSub(L('Untertitel-Vorschau: So groß erscheinen die Untertitel.', 'Subtitle preview: this is how big the subtitles appear.')); clearTimeout(I.subPrevT); I.subPrevT = setTimeout(() => { if (I.curLine < 0 || !I.playing) setSub(''); }, 1800); }
    if (!I.subs) I.toggleSubs();
  };
  I.stepSubSize = function (dir) { const order = ['s', 'm', 'l', 'xl'], px = subPx(GAA.settings.introSubSize) || 32; let k = 0; order.forEach((o, i) => { if (Math.abs(SUB_SIZES[o] - px) < Math.abs(SUB_SIZES[order[k]] - px)) k = i; }); I.setSubSize(order[Math.max(0, Math.min(3, k + dir))]); };
  I.toggleSubMenu = function () { const m = $('#iSubMenu'); if (m) { m.hidden = !m.hidden; I.applySubSize(); } };
  window.addEventListener('resize', () => { if (GAA.UI && GAA.UI.screen === 'intro') I.applySubSize(); });

  /* ---------- narration ---------- */
  /* Two hosts, two voices: Max (who 'M', also the default narrator) and Alex (who 'A').
     Natural/neural voices first, male-sounding names preferred; Alex gets a DIFFERENT voice when the
     browser offers one, otherwise the same voice with a clearly different pitch and pace. */
  const MALE = /conrad|killian|florian|stefan|ralf|jonas|kasper|bernd|markus|hans|guy|ryan|thomas|christopher|eric|brian|davis|andrew|george|daniel|oliver|william|liam|tony|roger|steffan|alfie|elliot|ethan|noah|male|mann/i;
  const FEMALE = /katja|amala|seraphina|hedda|elke|louisa|jenny|aria|sonia|libby|hazel|susan|zira|emma|ava|michelle|anna|marlene|vicki|petra|maisie|female|frau|sara|helena|laura|lisa|mia|nora|clara|sophie|ingrid|gisela/i;
  function rankedVoices() {
    if (!('speechSynthesis' in window)) return [];
    const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(I.lang));
    const rank = v => (/natural|neural|online/i.test(v.name) ? 0 : 4) + (v.localService ? 0 : 1) + (MALE.test(v.name) ? 0 : FEMALE.test(v.name) ? 2 : 1);
    return vs.sort((a, b) => rank(a) - rank(b));
  }
  function pickVoice(who) {
    const vs = rankedVoices(); if (!vs.length) return null;
    if (who !== 'A') return vs[0];
    return vs.find(v => v.name !== vs[0].name && !FEMALE.test(v.name)) || vs.find(v => v.name !== vs[0].name) || vs[0];
  }
  I.hostVoices = () => ({ M: (pickVoice('M') || {}).name || null, A: (pickVoice('A') || {}).name || null });
  const VOICE_STYLE = { M: { rate: 1.0, pitch: 0.86 }, A: { rate: 1.07, pitch: 1.16 } };
  const narrationOn = () => GAA.settings.introNarration && !I.muted && I.vol > 0 && 'speechSynthesis' in window && !(GAA.Dual && GAA.Dual.hostSilent && GAA.Dual.hostSilent());   // dual-screen: the projector speaks
  function stopSpeech() { I.uttTok++; I.speaking = false; I.speechPaused = false; I.hold = false; try { speechSynthesis.cancel(); } catch (e) {} }
  function speak(ln) {
    stopSpeech();
    if (!narrationOn()) return;
    const tok = ++I.uttTok;
    try {
      const u = new SpeechSynthesisUtterance(ln.say), v = pickVoice(ln.who), vs = VOICE_STYLE[ln.who] || { rate: 1.03, pitch: 0.95 };
      u.lang = I.lang === 'de' ? 'de-DE' : 'en-GB'; if (v) u.voice = v; u.rate = vs.rate; u.pitch = (ln.who === 'A' && v && v === pickVoice('M')) ? 1.28 : vs.pitch; u.volume = I.vol;
      u.onend = u.onerror = () => { if (tok !== I.uttTok) return; I.speaking = false; I.hold = false; GAA.audio.introDuck(false); };
      I.speaking = true; GAA.audio.introDuck(true);
      speechSynthesis.speak(u);
    } catch (e) { I.speaking = false; }
  }

  /* ---------- clock ---------- */
  function tick(now) {
    I.raf = requestAnimationFrame(tick);
    const dt = Math.min(1000, now - I.last); I.last = now;
    if (UI_screen() !== 'intro') return;
    if (I.playing) {
      const sc = I.scenes[I.cur], ln = sc && sc._lines[I.curLine];
      // If the voice is slower than planned, the clock waits at the end of the sentence (max 7 s)
      // Hard length cap (cinematic intro: max 4 minutes): once the waiting would push the film past MAX_MS, the clock no longer waits.
      const capOk = !I.maxMs || I.dur + (I.heldMs || 0) < I.maxMs;
      if (!I.hold && capOk && ln && I.speaking && I.t + dt >= ln.start + ln.dur + GAP - 60) { I.hold = true; I.holdSince = now; }
      if (I.hold && (!I.speaking || now - I.holdSince > 7000 || !capOk)) I.hold = false;
      if (I.hold) I.heldMs = (I.heldMs || 0) + dt;
      if (!I.hold) I.t = Math.min(I.dur, I.t + dt);
      I.maxT = Math.max(I.maxT || 0, I.t);
      // timeline events
      const due = I.pending.filter(e => e.time <= I.t); I.pending = I.pending.filter(e => e.time > I.t); due.forEach(e => { try { e.fn(); } catch (x) {} });
      sync();
      if (I.t >= I.dur) finish();
    }
    drawUI();
  }
  function sync() {
    const k = sceneAt(I.t);
    if (k !== I.cur) enterScene(k);
    const sc = I.scenes[I.cur], li = lineAt(sc, I.t);
    if (li !== I.curLine && li >= 0) activateLine(li);
  }
  const UI_screen = () => GAA.UI.screen;

  function finish() {
    I.playing = false; I.reachedEnd = true; stopSpeech(); pauseAnims();
    const s = $('.sc-finale'); if (s) s.classList.add('ready', 'slam');
    setSub(''); renderControls();
    const b = document.querySelector('.begin-btn'); if (b) b.focus();
    if (I.mode === 'outro') { clearTimeout(I.endT); I.endT = setTimeout(() => { if (I.mode === 'outro' && I.reachedEnd && GAA.UI.screen === 'intro') I.begin(); }, I.skipped ? 0 : 2600); }
  }

  /** Jump to an exact time on the timeline (ms). */
  function seek(target, dir = 0) {
    target = Math.max(0, Math.min(I.dur, target));
    // Mandatory intro (skip not allowed): rewinding is free, but you cannot jump past the furthest point already watched
    if (!I.reachedEnd && !canSkip()) target = Math.min(target, I.maxT);
    const t = target; // exact position: visuals jump precisely, narration restarts the sentence at that point
    stopSpeech(); I.pending = [];
    I.t = t; I.cur = -1;
    if (t >= I.dur) { I.cur = -1; sync(); finish(); return; }
    sync();
    if (I.playing) playAnims();
    drawUI();
  }
  I.seek = seek;

  /* ---------- controls ---------- */
  I.play = function () {
    if (I.playing) return;
    if (I.t >= I.dur) { I.t = 0; I.cur = -1; }
    I.playing = true; I.last = performance.now();
    if (I.cur < 0) sync();
    playAnims();
    const sc = I.scenes[I.cur], ln = sc && sc._lines[I.curLine];
    if (I.speechPaused) { try { speechSynthesis.resume(); } catch (e) {} I.speechPaused = false; setTimeout(() => { if (I.playing && I.speaking && !speechSynthesis.speaking && ln) speak(ln); }, 350); }
    else if (ln && !I.speaking && I.t < ln.start + ln.dur) speak(ln);
    if (GAA.settings.introMusic && !I.muted) GAA.audio.introMusic(true);
    renderControls(); bumpIdle();
  };
  I.pause = function () {
    if (!I.playing) return;
    I.playing = false; I.hold = false; pauseAnims();
    if (I.speaking) { try { speechSynthesis.pause(); I.speechPaused = true; } catch (e) { stopSpeech(); } }
    renderControls();
  };
  I.togglePlay = () => (I.playing ? I.pause() : I.play());
  I.back10 = () => seek(I.t - 10000, -1);
  I.fwd10 = () => seek(I.t + 10000, 1);
  I.prevChapter = function () { const ci = chapterAt(I.t); const ch = I.chapters[ci]; seek(I.t - ch.start > 2500 || ci === 0 ? ch.start : I.chapters[ci - 1].start); };
  I.nextChapter = function () { const ci = chapterAt(I.t); if (ci < I.chapters.length - 1) seek(I.chapters[ci + 1].start); else seek(I.dur); };
  I.replay = function () { seek(0); I.play(); };
  I.toggleMute = function () {
    I.muted = !I.muted;
    if (I.muted) { stopSpeech(); GAA.audio.introMusic(false); } else if (GAA.settings.introMusic && I.playing) GAA.audio.introMusic(true);
    vids().forEach(vidAudio);
    renderControls();
  };
  I.setVolume = function (v) { I.vol = Math.max(0, Math.min(1, v)); GAA.audio.introVolume(I.vol); if (I.vol === 0) stopSpeech(); vids().forEach(vidAudio); drawUI(); };
  I.toggleSubs = function () { I.subs = !I.subs; const r = $('#introRoot'); if (r) r.classList.toggle('no-subs', !I.subs); renderControls(); };
  /** Changes only narration + subtitles. Gameplay settings are NOT touched. */
  I.setLang = function (lang) {
    if (lang === I.lang) return;
    const k = I.cur >= 0 ? I.cur : sceneAt(I.t), li = I.curLine, wasPlaying = I.playing, atEnd = I.t >= I.dur;
    const ratio = I.dur ? (I.maxT || 0) / I.dur : 0;
    stopSpeech(); I.lang = lang; buildTimeline(); I.maxT = ratio * I.dur;
    const sc = I.scenes[k];
    const t = atEnd ? I.dur : li >= 0 && sc._lines[li] ? sc._lines[li].start : sc.start;
    $('#app').innerHTML = I.html(); wireDom();
    I.playing = false; I.t = t; I.cur = -1;
    if (atEnd) { sync(); finish(); } else { sync(); if (wasPlaying) I.play(); }
    renderControls();
  };
  /** Subtitle language only (narration stays). */
  I.setSubLang = function (lang) {
    if (lang === I.subLang) return;
    I.subLang = lang; const t = I.t, wasPlaying = I.playing, atEnd = I.t >= I.dur, k = I.cur, li = I.curLine;
    buildTimeline(); $('#app').innerHTML = I.html(); wireDom();
    I.t = Math.min(t, I.dur); I.cur = -1; I.curLine = -1;
    if (atEnd) { sync(); finish(); } else { sync(); const sc = I.scenes[I.cur]; if (sc && I.curLine >= 0) setSub(sc._sub && sc._sub[I.curLine] != null ? sc._sub[I.curLine] : sc._lines[I.curLine].text, sc._lines[I.curLine].who); if (wasPlaying) { playAnims(); } else pauseAnims(); }
    if (!I.subs) I.toggleSubs();
    renderControls();
  };
  I.skip = function () {
    if (!canSkip()) return;
    I.skipped = true; I.reachedEnd = true; I.playing = false; seek(I.dur);
  };
  I.toggleChapters = function () { const c = $('#iChapters'); if (c) c.hidden = !c.hidden; };
  I.jumpChapter = t => seek(Number(t));
  I.seekFraction = function (frac) { seek(frac * I.dur); };

  /* ---------- screen ---------- */
  I.html = function () {
    const sk = canSkip(), OUT = I.mode === 'outro';
    const seg = I.chapters.map((ch, k) => `<div class="tl-seg" style="left:${(ch.start / I.dur) * 100}%;width:${((ch.end - ch.start) / I.dur) * 100}%" title="${k + 1}. ${esc(ch.title)} (${fmt(ch.start)})"><span>${k + 1}. ${esc(ch.title)}</span></div>`).join('');
    return `<div class="screen intro-screen ${OUT ? 'outro-screen' : ''} ${I.subs ? '' : 'no-subs'}" id="introRoot">
      <div class="intro-stage" id="iStage"></div>
      <div class="i-letterbox top"></div>
      <div class="i-sub" id="iSub"></div>
      <div class="i-paused-badge" id="iPausedBadge">❚❚ ${L('Pausiert', 'Paused')}</div>
      <div class="i-ctl" id="iCtl">
        <div class="tl" id="iTl" role="slider" aria-label="${L('Zeitleiste', 'Timeline')}" tabindex="0">
          <div class="tl-segs">${seg}</div>
          <div class="tl-track"><div class="tl-watched" id="iWatched"></div><div class="tl-fill" id="iFill"></div><div class="tl-thumb" id="iThumb"></div></div>
          <div class="tl-hover" id="iHover"></div>
        </div>
        <div class="i-row">
          <div class="i-left">
            <button class="ib" data-act="intro-prevch" title="${L('Vorheriges Kapitel', 'Previous section')} (Shift+←)">⏮</button>
            <button class="ib" data-act="intro-back" title="${L('10 Sekunden zurück', 'Rewind 10 seconds')} (←)">↺10</button>
            <button class="ib big" data-act="intro-play" id="iPlay" title="${L('Abspielen / Pause', 'Play / Pause')} (${L('Leertaste', 'Space')})">▶</button>
            <button class="ib" data-act="intro-fwd" title="${L('10 Sekunden vor', 'Forward 10 seconds')} (→)">10↻</button>
            <button class="ib" data-act="intro-nextch" title="${L('Nächstes Kapitel', 'Next section')} (Shift+→)">⏭</button>
            <span class="i-time" id="iTime">0:00 / ${fmt(I.dur)}</span>
            <span class="i-chap" id="iChap"></span>
          </div>
          <div class="i-right">
            <button class="ib" data-act="intro-mute" id="iMute" title="${L('Ton an/aus', 'Mute / unmute')} (M)">🔊</button>
            <input type="range" min="0" max="1" step="0.05" value="${I.vol}" id="iVol" class="i-vol" aria-label="${L('Lautstärke', 'Volume')}">
            <button class="ib txt" data-act="intro-cc" id="iCC" title="${L('Untertitel', 'Subtitles')} (C)">CC</button>
            <button class="ib txt" data-act="intro-submenu" id="iSubBtn" title="${esc(GAA.t('subSize'))} (+/−)" aria-haspopup="true">Aa</button>
            <span class="i-lang" title="${L('Sprecher', 'Narration')}"><em>🗣</em><button class="${I.lang === 'de' ? 'on' : ''}" data-act="intro-lang" data-lang="de">DE</button><button class="${I.lang === 'en' ? 'on' : ''}" data-act="intro-lang" data-lang="en">EN</button></span>
            <span class="i-lang" title="${L('Untertitel-Sprache', 'Subtitle language')}"><em>CC</em><button class="${I.subLang === 'de' ? 'on' : ''}" data-act="intro-sublang" data-lang="de">DE</button><button class="${I.subLang === 'en' ? 'on' : ''}" data-act="intro-sublang" data-lang="en">EN</button></span>
            <button class="ib txt" data-act="intro-chapters" title="${L('Kapitel', 'Chapters')}">☰ ${L('Kapitel', 'Chapters')}</button>
            <button class="ib" data-act="intro-replay" title="${L('Von vorn', 'Replay from the beginning')}">⟲</button>
            <button class="ib" data-act="fullscreen" title="${L('Vollbild', 'Full screen')} (F)">⛶</button>
            ${sk ? `<button class="ib txt" data-act="intro-skip" title="${OUT ? L('Direkt zur Endtabelle', 'Skip to the final standings') : L('Intro überspringen', 'Skip introduction')}">⏭ ${OUT ? L('Zur Endtabelle', 'To the standings') : L('Überspringen', 'Skip')}</button>` : ''}
            <button class="btn gold sm i-go" data-act="intro-begin" id="iGo" hidden>${OUT ? '🏆 ' + L('Endtabelle', 'Final standings') : '🔨 ' + L('Zur Auktion', 'To the auction')}</button>
          </div>
        </div>
        <div class="i-submenu" id="iSubMenu" hidden role="menu" aria-label="${esc(GAA.t('subSize'))}"><b>${esc(GAA.t('subSize'))}</b>
          <div class="i-subopts">${[['auto', GAA.t('subSizeAuto')], ['s', GAA.t('subSizeS') + ' · 18'], ['m', GAA.t('subSizeM') + ' · 24'], ['l', GAA.t('subSizeL') + ' · 32'], ['xl', GAA.t('subSizeXL') + ' · 42']].map(([k, n]) => `<button data-act="intro-subsize" data-size="${k}">${esc(n)}</button>`).join('')}</div>
          <label class="i-subcustom"><span>${esc(GAA.t('subSizeCustom'))}</span><input type="range" id="iSubRange" min="16" max="60" step="1" value="24" aria-label="${esc(GAA.t('subSizeCustom'))}"><em id="iSubVal">—</em><button data-act="intro-subsize" data-size="custom" hidden></button></label></div>
        <div class="i-chapters" id="iChapters" hidden>${I.chapters.map((ch, k) => `<button data-act="intro-chapter" data-t="${ch.start}"><b>${k + 1}</b><span>${esc(ch.title)}</span><em>${fmt(ch.start)}</em></button>${ch.subs.map(s => `<button class="sub" data-act="intro-chapter" data-t="${s.start}"><b>↳</b><span>${esc(s.title)}</span><em>${fmt(s.start)}</em></button>`).join('')}`).join('')}</div>
      </div></div>`;
  };
  function wireDom() {
    const tl = $('#iTl'), hov = $('#iHover'), vol = $('#iVol'), root = $('#introRoot');
    if (tl) {
      const frac = e => { const r = tl.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
      tl.addEventListener('click', e => { I.seekFraction(frac(e)); });
      tl.addEventListener('mousemove', e => { const f = frac(e), t = f * I.dur; hov.style.left = (f * 100) + '%'; hov.textContent = fmt(t) + ' · ' + I.chapters[chapterAt(t)].title; hov.classList.add('show'); });
      tl.addEventListener('mouseleave', () => hov.classList.remove('show'));
      tl.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); I.back10(); } if (e.key === 'ArrowRight') { e.preventDefault(); I.fwd10(); } });
    }
    if (vol) vol.addEventListener('input', () => I.setVolume(Number(vol.value)));
    const sr = $('#iSubRange'); if (sr) sr.addEventListener('input', () => I.setSubSize('custom'));
    I.applySubSize();
    if (root) { root.addEventListener('mousemove', bumpIdle); root.addEventListener('touchstart', bumpIdle); }
  }
  function bumpIdle() { const r = $('#introRoot'); if (!r) return; r.classList.remove('idle'); clearTimeout(I.idleT); I.idleT = setTimeout(() => { if (I.playing) r.classList.add('idle'); }, 3500); }
  function renderControls() {
    const p = $('#iPlay'); if (p) { p.textContent = I.playing ? '❚❚' : '▶'; p.classList.toggle('on', I.playing); }
    const r = $('#introRoot'); if (r) { r.classList.toggle('paused', !I.playing); if (!I.playing) r.classList.remove('idle'); }
    const m = $('#iMute'); if (m) m.textContent = I.muted || I.vol === 0 ? '🔇' : '🔊';
    const cc = $('#iCC'); if (cc) cc.classList.toggle('on', I.subs);
    const go = $('#iGo'); if (go) go.hidden = !I.reachedEnd;
    drawUI();
  }
  function drawUI() {
    const f = I.dur ? I.t / I.dur : 0;
    const fill = $('#iFill'), th = $('#iThumb'), tm = $('#iTime'), ch = $('#iChap');
    if (fill) fill.style.width = (f * 100) + '%';
    const wat = $('#iWatched'); if (wat) wat.style.width = ((I.reachedEnd || canSkip() ? 1 : (I.maxT || 0) / I.dur) * 100) + '%';
    if (th) th.style.left = (f * 100) + '%';
    if (tm) tm.textContent = fmt(I.t) + ' / ' + fmt(I.dur);
    if (ch && I.chapters.length) { const ci = chapterAt(I.t); const txt = (ci + 1) + '/' + I.chapters.length + ' · ' + I.chapters[ci].title; if (ch.textContent !== txt) ch.textContent = txt; document.querySelectorAll('.tl-seg').forEach((s, k) => s.classList.toggle('cur', k === ci)); }
  }

  /** Open the intro. opts: { preview: bool, returnTo: screen } */
  I.open = function (opts = {}) {
    const G = GAA.game.get();
    clearTimeout(I.endT); I.skipped = false;
    I.mode = opts.mode === 'outro' ? 'outro' : 'intro';
    I.preview = !!opts.preview; I.returnTo = opts.returnTo || (I.mode === 'outro' ? 'final' : 'auction');
    I.cfg = I.mode === 'outro' ? GAA.Outro.buildConfig(G) : I.buildConfig(opts.preview && !(G && G.status === 'playing') ? null : G);
    const S = GAA.settings;
    I.lang = S.introLang === 'de' || S.introLang === 'en' ? S.introLang : GAA.lang;
    I.subLang = S.introSubLang === 'de' || S.introSubLang === 'en' ? S.introSubLang : GAA.lang;
    I.subs = S.introSubtitles !== false; I.muted = false; I.playing = false; I.reachedEnd = false; I.t = 0; I.maxT = 0; I.cur = -1; I.curLine = -1; I.pending = [];
    buildTimeline(); I.heldMs = 0; I.maxMs = I.mode === 'intro' && GAA.Cinema ? 239000 : 0;
    GAA.UI.go('intro');
    if (!I.raf) { I.last = performance.now(); I.raf = requestAnimationFrame(tick); }
    I.play();
  };
  I.render = () => I.html();
  I.afterRender = function () { wireDom(); const k = I.cur; I.cur = -1; if (k >= 0 || I.t > 0) sync(); else sync(); renderControls(); };
  I.stop = function () { I.playing = false; stopSpeech(); I.pending = []; GAA.audio.introMusic(false); vids().forEach(v => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }); };

  /** The ONLY way out of the intro into the auction. */
  I.begin = function () {
    if (GAA.Dual && GAA.Dual.role === 'audience') return;   // the host decides
    if (I.mode === 'outro') { // the outro ends on the permanent final standings – it never replays by itself
      clearTimeout(I.endT); I.stop(); const G = GAA.game.get(); if (G) { G.outroSeen = true; GAA.game.save(); }
      GAA.UI.go('final'); return;
    }
    if (!I.reachedEnd) return; // never start the auction before the intro has finished or been skipped
    I.stop();
    const G = GAA.game.get();
    if (!I.preview && G) { G.introDone = true; GAA.game.save(); }
    GAA.sfx('fanfare');
    if (I.preview && I.returnTo !== 'auction') GAA.UI.go(I.returnTo); else GAA.UI.go(G && G.status === 'finished' ? 'final' : 'auction');
  };

  /* keyboard shortcuts while the intro is on screen */
  I.key = function (e) {
    const k = e.key;
    if (e.code === 'Space' || k === 'k') { e.preventDefault(); I.togglePlay(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); e.shiftKey ? I.prevChapter() : I.back10(); }
    else if (k === 'ArrowRight') { e.preventDefault(); e.shiftKey ? I.nextChapter() : I.fwd10(); }
    else if (k === 'PageUp') { e.preventDefault(); I.prevChapter(); }
    else if (k === 'PageDown') { e.preventDefault(); I.nextChapter(); }
    else if (k === 'm' || k === 'M') I.toggleMute();
    else if (k === 'c' || k === 'C') I.toggleSubs();
    else if (k === '+' || k === '=') I.stepSubSize(1);
    else if (k === '-' || k === '_') I.stepSubSize(-1);
    else if (k === 'f' || k === 'F') GAA.UI.act.fullscreen();
    else if (k === 'Home') { e.preventDefault(); seek(0); }
    else if (k === 'End') { e.preventDefault(); if (canSkip()) I.skip(); }
    bumpIdle();
  };
})();
