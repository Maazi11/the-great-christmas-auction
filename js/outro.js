/* =========================================================
   outro.js – Cinematic championship outro (v9).
   Built entirely from the finished game (game.ceremony()): final whistle, montage of the biggest
   transfers, suspense, the champion, one award presentation per award (every team gets ≥ 1),
   and the farewell. Played by the intro player (js/intro.js, mode 'outro') – same controls:
   pause, seek, chapters, DE/EN narration + subtitles, subtitle size, volume, mute, fullscreen, skip.
   The outro only reads results; it never changes scores, budgets or purchases.
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA;
  const O = {};
  GAA.Outro = O;

  /* ---------- award catalogue (DE/EN): title, icon, visual treatment, sound, stat text, banter ---------- */
  const A = {
    king: { icon: '🏆', fx: 'gold', sfx: 'victory', t: ['Der Auktionskönig', 'The Auction King'], tj: ['Die Auktionskönige', 'The Auction Kings'],
      stat: (a, h) => [`Gesamtwert ${h.eur(a.portfolio)} – ${h.eurS(a.value, true)} gegenüber dem Startkapital`, `Total value ${h.eur(a.portfolio)} – ${h.eurS(a.value, true)} against the starting budget`],
      say: (a, h) => [`Gesamtwert: ${h.sayEur(a.portfolio)}.`, `Total value: ${h.sayEur(a.portfolio)}.`],
      jokes: [['Finanziell Champions League – und taktisch diesmal auch!', 'Champions League finances – and this time the tactics matched!'],
        ['Meisterschale statt Sparschwein – verdient ist verdient!', 'The trophy instead of a piggy bank – well deserved!']] },
    underwear: { icon: '🩲', fx: 'relic', sfx: 'legend', t: ['Die Unterhosen-Investoren', 'The Underwear Investors'],
      stat: (a, h) => [`Die legendäre Unterhose für ${h.eur(a.price)} ersteigert – wahrer Wert ${h.eur(a.actual)}`, `Bought the legendary underwear for ${h.eur(a.price)} – true value ${h.eur(a.actual)}`],
      say: (a, h) => [`Für ${h.sayEur(a.price)} gehört ihnen jetzt die legendäre Unterhose.`, `For ${h.sayEur(a.price)} the legendary underwear is now theirs.`],
      jokes: [['Möge sie euch Glück bringen – solange niemand zu genau hinschaut!', 'May it bring you luck – as long as nobody looks too closely!']] },
    bargain: { icon: '💰', fx: 'coins', sfx: 'cheer', t: ['Die Schnäppchenjäger', 'The Bargain Hunters'],
      stat: (a, h) => [`${h.tr(a.item.name)}: für ${h.eur(a.price)} gekauft, ${h.eur(a.actual)} wert – ${h.eurS(a.profit, true)}`, `${h.tr(a.item.name)}: bought for ${h.eur(a.price)}, worth ${h.eur(a.actual)} – ${h.eurS(a.profit, true)}`],
      say: (a, h) => [`${h.sayEur(a.profit)} Gewinn mit einem einzigen Kauf!`, `${h.sayEur(a.profit)} profit with a single purchase!`],
      jokes: [['Ein Transfer, über den man noch Jahre sprechen wird!', 'A transfer people will talk about for years!'], ['Eingekauft wie ein Scout mit Röntgenblick!', 'Shopping like a scout with X-ray vision!']] },
    owngoal: { icon: '⚽', fx: 'owngoal', sfx: 'groan', sfx2: 'scratch', t: ['Der finanzielle Eigentor-König', 'The Financial Own-Goal King'],
      stat: (a, h) => [`${h.tr(a.item.name)}: ${h.eur(a.price)} bezahlt, nur ${h.eur(a.actual)} wert (${h.eurS(a.profit, true)})`, `${h.tr(a.item.name)}: paid ${h.eur(a.price)}, worth only ${h.eur(a.actual)} (${h.eurS(a.profit, true)})`],
      say: (a, h) => [`${h.sayEur(Math.abs(a.profit))} Verlust mit einem einzigen Gebot.`, `${h.sayEur(Math.abs(a.profit))} lost with a single bid.`],
      jokes: [['Das war kein Gebot. Das war ein finanzielles Eigentor!', 'That wasn’t a bid. That was a financial own goal!'], ['Der VAR hat alles geprüft. Das Geld bleibt trotzdem weg!', 'VAR has checked everything. The money is still gone!']] },
    transfer: { icon: '💸', fx: 'red', sfx: 'cheer', t: ['Die Transfer-Millionäre', 'The Transfer Millionaires'],
      stat: (a, h) => [`${h.eur(a.spent)} ausgegeben für ${a.count} ${a.count === 1 ? 'Objekt' : 'Objekte'}`, `${h.eur(a.spent)} spent on ${a.count} ${a.count === 1 ? 'item' : 'items'}`],
      say: (a, h) => [`${h.sayEur(a.spent)} ausgegeben!`, `${h.sayEur(a.spent)} spent!`],
      jokes: [['Dieses Team hat mehr Geld ausgegeben als so mancher Verein in einer ganzen Transferperiode!', 'This team spent more than some clubs do in a whole transfer window!'], ['Die Million war da. Jetzt ist sie Geschichte!', 'The million was there. Now it’s history!']] },
    risk: { icon: '🔥', fx: 'red', sfx: 'boom', t: ['Die Risiko-Könige', 'The Risk Takers'],
      stat: (a, h) => [`Höchstes Gebot: ${h.eur(a.maxBid)}${a.over ? ` · im Schnitt ${Math.round(a.over * 100)} % des Schätzwerts bezahlt` : ''}`, `Highest bid: ${h.eur(a.maxBid)}${a.over ? ` · paid ${Math.round(a.over * 100)} % of the estimate on average` : ''}`],
      say: (a, h) => [`Höchstes Gebot des Abends: ${h.sayEur(a.maxBid)}.`, `Their highest bid: ${h.sayEur(a.maxBid)}.`],
      jokes: [['Das war mutig. Ob es klug war, darüber lässt sich streiten!', 'That was brave. Whether it was wise is up for debate!'], ['Finanziell Champions League. Taktisch Kreisklasse!', 'Champions League money. Sunday-league tactics!']] },
    lastminute: { icon: '⏱', fx: 'clock', sfx: 'refWhistle', t: ['Die Last-Minute-Helden', 'The Last-Minute Heroes'],
      stat: (a, h) => [`${a.late} ${a.late === 1 ? 'Zuschlag' : 'Zuschläge'} mit dem letzten Gebot in den letzten 10 Sekunden`, `${a.late} ${a.late === 1 ? 'win' : 'wins'} with the final bid in the last 10 seconds`],
      say: (a) => [`${a.late === 1 ? 'Ein Zuschlag' : a.late + ' Zuschläge'} in den letzten zehn Sekunden!`, `${a.late === 1 ? 'One win' : a.late + ' wins'} in the last ten seconds!`],
      jokes: [['Wie ein Tor in der Nachspielzeit – kurz vor dem Abpfiff zugeschlagen!', 'Like a goal in stoppage time – struck just before the final whistle!']] },
    savers: { icon: '🛡', fx: 'vault', sfx: 'hammer', t: ['Die Sparfüchse', 'The Budget Savers'],
      stat: (a, h) => [`${h.eur(a.cash)} noch auf dem Konto – ${Math.round(a.pct * 100)} % des Budgets`, `${h.eur(a.cash)} still in the bank – ${Math.round(a.pct * 100)} % of the budget`],
      say: (a, h) => [`Noch ${h.sayEur(a.cash)} auf dem Konto!`, `Still ${h.sayEur(a.cash)} in the bank!`],
      jokes: [['Der Trainer hätte wahrscheinlich anders entschieden – aber der Kassenwart ist begeistert!', 'The coach would probably have done it differently – but the treasurer is thrilled!']] },
    mystery: { icon: '❓', fx: 'mystery', sfx: 'ooh', t: ['Die Mysterium-Jäger', 'The Mystery Hunters'],
      stat: (a) => [`${a.mysteries} ${a.mysteries === 1 ? 'Mysterium-Los' : 'Mysterium-Lose'} blind ersteigert`, `${a.mysteries} mystery ${a.mysteries === 1 ? 'lot' : 'lots'} bought blind`],
      say: (a) => [`${a.mysteries === 1 ? 'Ein Mysterium-Los' : a.mysteries + ' Mysterium-Lose'} – blind gekauft!`, `${a.mysteries === 1 ? 'One mystery lot' : a.mysteries + ' mystery lots'} – bought blind!`],
      jokes: [['Blind gekauft – wie ein Transfer nach nur einem einzigen Highlight-Video!', 'Bought blind – like signing a player after one highlight video!']] },
    collectors: { icon: '🏺', fx: 'shelf', sfx: 'cheer', t: ['Die Sammelwütigen', 'The Collectors'],
      stat: (a, h) => [`${a.count} Objekte im Wert von ${h.eur(a.value)}`, `${a.count} items worth ${h.eur(a.value)}`],
      say: (a) => [`${a.count} Objekte – die Kabine ist jetzt ein Museum!`, `${a.count} items – the dressing room is now a museum!`],
      jokes: [['Die Kabine ist jetzt offiziell ein Museum!', 'The dressing room is officially a museum now!']] },
    courage: { icon: '🦁', fx: 'warm', sfx: 'cheer', t: ['Der Mut-Preis', 'The Courage Award'],
      stat: (a, h) => [`${a.count} ${a.count === 1 ? 'Kauf' : 'Käufe'} · Endstand ${h.eurS(a.net, true)}`, `${a.count} ${a.count === 1 ? 'purchase' : 'purchases'} · final result ${h.eurS(a.net, true)}`],
      say: () => ['Bis zum Schluss mitgeboten – Respekt!', 'Bidding right to the very end – respect!'],
      jokes: [['Dieses Team hat bewiesen, dass Mut manchmal wichtiger ist als ein funktionierender Finanzplan!', 'This team proved that courage sometimes matters more than a working financial plan!']] },
    fairplay: { icon: '🤝', fx: 'vault', sfx: 'cheer', t: ['Der Fair-Play-Preis', 'The Fair Play Award'],
      stat: (a, h) => [`Kein einziger Fehlkauf – ${h.eur(a.cash)} unangetastet`, `Not a single bad buy – ${h.eur(a.cash)} untouched`],
      say: () => ['Kein einziger Fehlkauf!', 'Not one bad buy!'],
      jokes: [['Wer nichts kauft, kann auch nichts falsch kaufen – taktisch eine glatte Eins!', 'Buy nothing and you can’t buy wrong – tactically flawless!']] },
    legends: { icon: '⭐', fx: 'warm', sfx: 'cheer', t: ['Die Kabinen-Legenden', 'The Dressing-Room Legends'],
      stat: (a, h) => [`${a.count} ${a.count === 1 ? 'Objekt' : 'Objekte'} · Endstand ${h.eurS(a.net, true)}`, `${a.count} ${a.count === 1 ? 'item' : 'items'} · final result ${h.eurS(a.net, true)}`],
      say: () => ['Immer dabei, immer laut!', 'Always there, always loud!'],
      jokes: [['Immer dabei, immer laut – ohne euch wäre die Kabine nur halb so lustig!', 'Always there, always loud – the dressing room would be half as fun without you!']] }
  };
  O.CATALOG = A;
  const bi = (pair, h) => (h.curL() === 'de' ? pair[0] : pair[1]);
  O.awardTitle = (a, h) => bi(a.joint && A[a.cat].tj ? A[a.cat].tj : A[a.cat].t, h);
  /** Award in the current UI language (final dashboard). */
  O.describe = function (a) {
    const h = { curL: () => GAA.lang, eur: n => GAA.eur(n), eurS: (n, sg) => GAA.eur(n, sg), tr: o => GAA.tr(o), sayEur: n => GAA.eur(n) };
    const C = A[a.cat]; return { icon: C.icon, fx: C.fx, title: O.awardTitle(a, h), stat: bi(C.stat(a, h), h) };
  };

  /* ---------- configuration: a snapshot of the finished game ---------- */
  O.buildConfig = function (G) {
    const c = GAA.game.ceremony();
    const st = GAA.game.standings(false);
    const P = GAA.game.purchases().slice().sort((a, b) => b.price - a.price);
    const team = id => G.teams.find(t => t.id === id);
    return {
      teams: G.teams.map(t => ({ id: t.id, name: t.name, color: t.color })), budget: G.budget, lots: G.lots.length,
      standings: st.map(r => ({ id: r.team.id, name: r.team.name, color: r.team.color, rank: r.rank, net: r.net, portfolio: r.portfolio, cash: r.cash, count: r.won.length })),
      champions: c.champions.map(team), awards: c.awards, top: P.slice(0, 4).map(r => ({ item: r.item, price: r.price, actual: r.actual, team: team(r.winnerId), finale: !!r.finale })),
      spentTotal: P.reduce((s, r) => s + r.price, 0)
    };
  };

  O.chapterTitle = function (key, h) {
    const L = h.L, c = h.I.cfg;
    if (key.startsWith('aw')) { const a = c.awards[Number(key.slice(2))]; return a ? O.awardTitle(a, h) : ''; }
    return { whistle: L('Abpfiff', 'Final whistle'), suspense: L('Die Spannung', 'The suspense'), winner: L('Der Champion', 'The champion'), ceremony: L('Die Auszeichnungen', 'The awards'), end: L('Endstand', 'Final standings') }[key] || key;
  };

  /* ---------- scenes ---------- */
  O.scenes = function (c, h) {
    const { L, line, dl, sdur, esc } = h;
    const names = c.teams.map(t => t.name);
    const champs = c.champions, champNames = h.list(champs.map(t => t.name)), joint = champs.length > 1;
    const lead = c.standings[0];
    const S = [];
    const logo = h.logo();
    const teamChip = (t, extra = '') => `<span class="ox-chip" style="--tc:${t.color};${extra}">${esc(t.name)}</span>`;

    /* 1 – Final whistle */
    S.push({ ch: 'whistle', id: 'whistle', min: 12500, html: sc => `<div class="sc ox-sc ox-whistle">
        <div class="ox-black"></div>
        <div class="ox-wlogo" style="animation-delay:.6s">${logo}</div>
        <div class="ox-abpfiff" style="animation-delay:${dl(sc, 0, 200)}s">${L('ABPFIFF!', 'FULL TIME!')}</div>
        <div class="ox-ended" style="animation-delay:${dl(sc, 1)}s">${L('DIE AUKTION IST BEENDET!', 'THE AUCTION IS OVER!')}</div>
        <div class="ox-spent" style="animation-delay:${dl(sc, 2)}s">${L('Heute ausgegeben', 'Spent tonight')}: <b>${h.eur(c.spentTotal)}</b></div></div>`,
      lines: () => [line(L('Meine Damen und Herren … das war’s!', 'Ladies and gentlemen … that’s it!')),
        line(L('Die letzte Auktion ist vorbei.', 'The last auction is over.')),
        line(L('Die Millionen sind ausgegeben … und manche Entscheidungen werden wohl noch lange in der Kabine diskutiert!', 'The millions have been spent … and some decisions will be discussed in the dressing room for a long time!'))],
      enter: [[150, 'finalWhistle']] });

    /* 2 – Montage of the biggest transfers (real purchases) */
    if (c.top.length) S.push({ ch: 'whistle', id: 'montage', min: 9000, html: sc => `<div class="sc ox-sc ox-montage">
        ${h.kb('dressing2', sc, 0, sdur(sc), 'in', 'dim2')}<div class="fx-vignette"></div>
        <div class="ox-mtitle">${L('DIE GRÖSSTEN TRANSFERS DES ABENDS', 'THE BIGGEST TRANSFERS OF THE NIGHT')}</div>
        <div class="ox-mgrid n${c.top.length}">${c.top.map((p, k) => `<div class="ox-mcard" style="animation-delay:${dl(sc, Math.min(k, 2), k > 2 ? 900 : 0)}s;--tc:${p.team.color}">
          <div class="ox-mimg">${h.img(p.item)}</div><b>${esc(h.tr(p.item.name))}</b><span>${esc(p.team.name)}</span><em>${h.eur(p.price)}</em></div>`).join('')}</div></div>`,
      lines: () => c.top.slice(0, 2).map((p, k) => line(
        L(`${k === 0 ? 'Rekord des Abends: ' : ''}${p.team.name} zahlt ${h.eur(p.price)} für ${h.tr(p.item.name)}!`, `${k === 0 ? 'Record of the night: ' : ''}${p.team.name} pays ${h.eur(p.price)} for ${h.tr(p.item.name)}!`),
        L(`${k === 0 ? 'Rekord des Abends: ' : ''}${p.team.name} zahlt ${h.sayEur(p.price)} für ${h.tr(p.item.name)}!`, `${k === 0 ? 'Record of the night: ' : ''}${p.team.name} pays ${h.sayEur(p.price)} for ${h.tr(p.item.name)}!`))),
      cue: (i, instant) => { if (!instant) GAA.sfx(i === 0 ? 'hammer' : 'kick'); } });

    /* 3 – Suspense */
    S.push({ ch: 'suspense', id: 'suspense', min: 16000, html: sc => `<div class="sc ox-sc ox-suspense">
        <div class="ox-stadium"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i></div>
        <div class="ox-pitch"></div>
        <div class="ox-teams">${c.teams.map((t, k) => teamChip(t, `animation-delay:${0.5 + k * 0.35}s`)).join('')}</div>
        <div class="ox-q" style="animation-delay:${dl(sc, 4)}s">${L('Wer wird Auktionsmeister von Christmas United 2026?', 'Who will be Christmas United auction champion 2026?')}</div></div>`,
      lines: () => [line(L('Es wurde geboten, gezockt und teilweise völlig übertrieben!', 'There was bidding, gambling – and at times complete madness!')),
        line(L('Manche Teams haben wahre Schätze gefunden …', 'Some teams found real treasures …')),
        line(L('andere haben ihr Budget behandelt wie einen Ball, den man einfach ins Aus schießt!', 'others treated their budget like a ball you simply kick into touch!')),
        line(L('Doch am Ende kann nur ein Team ganz oben stehen!', 'But in the end only one team can be on top!'), null, { gap: 700 }),
        line(L('Wer wird Auktionsmeister von Christmas United 2026?', 'Who will be Christmas United auction champion 2026?'))],
      cue: (i, instant) => { if (instant) return; if (i === 1) GAA.sfx('ooh'); if (i === 2) GAA.sfx('groan'); if (i === 4) GAA.sfx('drumroll', 3.2); } });

    /* 4 – The champion */
    S.push({ ch: 'winner', id: 'winner', min: 21000, html: sc => `<div class="sc ox-sc ox-winner">
        <div class="ox-rays" style="animation-delay:${dl(sc, 1)}s"></div>
        ${h.kb('team', sc, dl(sc, 1), sdur(sc), 'in', 'dim')}<div class="fx-vignette"></div>
        <div class="ox-crown" style="animation-delay:.2s">${logo}<div class="ox-c1">${GAA.B.UP}</div><div class="ox-c2">AUCTION CHAMPIONS ${GAA.B.year}</div></div>
        <div class="ox-trophy" style="animation-delay:${dl(sc, 1)}s">${GAA.UI.trophySVG ? GAA.UI.trophySVG('ox-tro') : '🏆'}</div>
        <div class="ox-champ ${joint ? 'joint' : ''}" style="animation-delay:${dl(sc, 1)}s">${champs.map(t => `<span style="--tc:${t.color}">${esc(t.name)}</span>`).join(joint ? '<i>&amp;</i>' : '')}</div>
        <div class="ox-cstats" style="animation-delay:${dl(sc, 2)}s"><div><label>${L('Gesamtwert', 'Total value')}</label><b>${h.eur(lead.portfolio)}</b></div><div><label>${lead.net >= 0 ? L('Gewinn', 'Profit') : L('Ergebnis', 'Result')}</label><b class="${lead.net >= 0 ? 'pos' : 'neg'}">${h.eurS(lead.net, true)}</b></div></div></div>`,
      lines: () => [line(L('Und der Titel geht an …', 'And the title goes to …'), null, { gap: 1600 }),
        line(joint ? L(`… gleich zwei Teams! ${champNames}!`, `… not one, but two teams! ${champNames}!`) : `${champNames}!`, null, { ms: Math.max(2200, champNames.length * 90 + 1200) }),
        line(L('Herzlichen Glückwunsch!', 'Congratulations!')),
        line(L('Ihr habt bewiesen, dass man nicht nur auf dem Platz, sondern auch auf dem Auktionsmarkt gewinnen kann!', 'You have proved that you can win not only on the pitch but also on the auction market!'))],
      cue: (i, instant) => { if (instant) return; if (i === 0) GAA.sfx('drumroll', 1.8); if (i === 1) { GAA.sfx('goal'); h.at(400, () => GAA.sfx('victory')); GAA.fx.confetti(1.6, ['#FCE003', '#17287F', '#ffffff', '#e8c35a']); } if (i === 2) GAA.fx.confetti(0.8, ['#FCE003', '#ffffff']); } });

    /* 5 – Awards: one presentation per award, every team included */
    S.push({ ch: 'ceremony', id: 'ceremony', min: 6500, html: sc => `<div class="sc ox-sc ox-cerem">
        <div class="ox-stadium lit"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i></div>
        <div class="ox-ctitle">${logo}<b>${L('DIE AUSZEICHNUNGEN', 'THE AWARDS')}</b><span>${L('Bei uns geht niemand leer aus!', 'Nobody goes home empty-handed!')}</span></div>
        <div class="ox-teams">${c.teams.map((t, k) => teamChip(t, `animation-delay:${0.4 + k * 0.25}s`)).join('')}</div></div>`,
      lines: () => [line(L('Und jetzt: die Auszeichnungen!', 'And now: the awards!')), line(L('Denn bei Christmas United geht niemand leer aus.', 'Because at Christmas United nobody goes home empty-handed.'))],
      cue: (i, instant) => { if (!instant && i === 0) GAA.sfx('applause'); } });
    const usedJokes = new Set();
    c.awards.forEach((a, k) => {
      const C = A[a.cat], teams = a.teams.map(id => c.teams.find(t => t.id === id));
      const tn = h.list(teams.map(t => t.name));
      let ji = a.seed % C.jokes.length; for (let n = 0; n < C.jokes.length && usedJokes.has(a.cat + ji); n++) ji = (ji + 1) % C.jokes.length;
      usedJokes.add(a.cat + ji); const joke = C.jokes[ji];
      const rankTxt = teams.map(t => { const r = c.standings.find(s => s.id === t.id); return r ? `${r.rank}.` : ''; }).join(' / ');
      S.push({ ch: 'aw' + k, id: 'award' + k, min: 11000, html: sc => `<div class="sc ox-sc ox-award fx-${C.fx} cat-${a.cat}">
          <div class="ox-afx">${C.fx === 'coins' ? Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 53) % 100}%;animation-delay:${dl(sc, 1) + (i % 6) * 0.18}s">●</i>`).join('') : ''}${C.fx === 'clock' ? '<div class="ox-clock"><b>0:10</b></div>' : ''}</div>
          <div class="ox-acard" style="animation-delay:.25s">
            <div class="ox-ahead">${logo}<span>${L('Auszeichnung', 'Award')} ${k + 1} / ${c.awards.length}</span></div>
            <div class="ox-aicon">${a.cat === 'king' && GAA.UI.trophySVG ? GAA.UI.trophySVG('ox-atro') : C.icon}</div>
            <div class="ox-atitle">${esc(O.awardTitle(a, h))}</div>
            <div class="ox-ateam" style="animation-delay:${dl(sc, 1)}s">${teams.map(t => `<span style="--tc:${t.color}">${esc(t.name)}</span>`).join('<i>&amp;</i>')}<small>${L('Platz', 'Rank')} ${rankTxt}</small></div>
            <div class="ox-astat" style="animation-delay:${dl(sc, 0, 600)}s">${a.item ? `<span class="ox-aimg">${h.img(a.item)}</span>` : ''}<span>${esc(bi(C.stat(a, h), h))}</span></div>
            <div class="ox-ajoke" style="animation-delay:${dl(sc, 2)}s">„${esc(bi(joke, h))}“</div>
          </div></div>`,
        lines: () => [line(`${O.awardTitle(a, h)}! ${bi(C.stat(a, h), h)}`, `${O.awardTitle(a, h)}! ${bi(C.say(a, h), h)}`),
          line(L(`Die Auszeichnung geht an … ${tn}!`, `The award goes to … ${tn}!`), null, { gap: 500 }),
          line(bi(joke, h))],
        enter: [[100, 'whoosh']],
        cue: (i, instant) => { if (instant) return; if (i === 1) { GAA.sfx(C.sfx); if (C.sfx2) h.at(900, () => GAA.sfx(C.sfx2)); if (C.fx === 'gold' || C.fx === 'relic') GAA.fx.confetti(1, ['#FCE003', '#e8c35a', '#ffffff']); else if (C.fx !== 'owngoal') GAA.fx.confetti(0.35, teams.map(t => t.color).concat('#FCE003')); } } });
    });

    /* 6 – Farewell */
    S.push({ ch: 'end', id: 'end', min: 9000, html: sc => `<div class="sc ox-sc ox-end">
        ${h.kb('huddle1', sc, 0, sdur(sc), 'out', 'dim2')}<div class="fx-vignette"></div>
        <div class="ox-endlogo">${logo}</div>
        <div class="ox-endtitle">${GAA.B.UP} · ${GAA.B.event.en.toLocaleUpperCase()} ${GAA.B.year}</div>
        <ol class="ox-podium">${c.standings.slice(0, 5).map(r => `<li style="--tc:${r.color}"><b>${r.rank}.</b><span>${esc(r.name)}</span><em>${h.eurS(r.net, true)}</em></li>`).join('')}</ol>
        <div class="ox-xmas" style="animation-delay:${dl(sc, 1)}s">🎄 ${L('Frohe Weihnachten!', 'Merry Christmas!')} 🎄</div>
        <button class="btn gold big begin-btn" data-act="intro-begin">🏆 ${L('ZUR ENDTABELLE', 'TO THE FINAL STANDINGS')}</button></div>`,
      lines: () => [line(L('Das war die große Weihnachtsauktion 2026 von Christmas United!', 'That was the Great Christmas Auction 2026 of Christmas United!')),
        line(L('Frohe Weihnachten – und bis zur nächsten Saison!', 'Merry Christmas – and see you next season!'))],
      cue: (i, instant) => { if (!instant && i === 1) { GAA.sfx('applause'); GAA.fx.confetti(1.2, ['#FCE003', '#17287F', '#ffffff']); } } });
    return S;
  };
})();
