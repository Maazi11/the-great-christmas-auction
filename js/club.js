/* =========================================================
   club.js – group branding (from party-config.js): assets, palette, banter.
   Pure presentation data – nothing here touches game mechanics.
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA = window.GAA || {};

  /** Asset path → embedded data URL in the single-file version, else the relative path. */
  /* embedded assets (standalone build): images are data URLs; videos are turned into Blob URLs once (seekable, lighter in the DOM) */
  const BLOBS = {};
  GAA.asset = path => {
    const e = GAA.EMBEDDED_IMAGES && GAA.EMBEDDED_IMAGES[path];
    if (!e) return path;
    if (/^data:video\//.test(e)) {
      if (!BLOBS[path]) { try { const bin = atob(e.slice(e.indexOf(',') + 1)), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); BLOBS[path] = URL.createObjectURL(new Blob([a], { type: 'video/mp4' })); } catch (x) { return e; } }
      return BLOBS[path];
    }
    return e;
  };

  /* public edition: everything comes from party-config.js (see js/brand.js) */
  const B = GAA.B || { name: 'Christmas United', short: 'XMU', founded: '', logo: 'assets/brand/emblem.png', photos: {} };
  const P = B.photos || {};
  GAA.CLUB = {
    name: B.name, short: B.short, founded: B.founded,
    event: B.event,
    palette: { yellow: '#d9b25a', navy: '#5a1220' },
    logo: B.logo,
    logoSmall: B.logo,
    // Built-in slots of the club edition, mapped to the configured pictures.
    photos: {
      team: P.group || P.menu, dressing1: P.final, dressing2: P.awards, huddle1: P.awards, huddle2: P.menu,
      small: P.group || P.final, pitch: P.menu, pitchFog: P.final,
      menu: P.menu, final: P.final, awards: P.awards, group: P.group
    }
  };
  GAA.clubImg = key => GAA.asset(GAA.CLUB.photos[key] || key);
  GAA.clubLogo = small => GAA.asset(small ? GAA.CLUB.logoSmall : GAA.CLUB.logo);

  /* Friendly football banter – used selectively (only on notable moments). */
  GAA.BANTER = {
    bigLoss: [
      { de: 'Das war kein Gebot. Das war ein finanzielles Eigentor!', en: 'That wasn’t a bid. That was a financial own goal!' },
      { de: 'Rote Karte für diese Investition!', en: 'Red card for this investment!' },
      { de: 'Ein Transfer, den man später bereuen könnte!', en: 'A transfer you might regret later!' },
      { de: 'Der Trainer hätte wahrscheinlich anders entschieden.', en: 'The coach would probably have decided differently.' }
    ],
    priceyLoss: [{ de: 'Finanziell Champions League. Taktisch Kreisklasse.', en: 'Champions League money. Kreisklasse tactics.' }],
    bigProfit: [
      { de: 'Traumtor! Das nennt man einen Transfercoup.', en: 'What a goal! That’s what you call a transfer coup.' },
      { de: 'Eiskalt verwandelt – die Scouting-Abteilung hat geliefert!', en: 'Ice-cold finish – the scouting department delivered!' },
      { de: 'Das war Weltklasse. Da klatscht sogar die Gästekurve.', en: 'World class. Even the away end is applauding.' }
    ],
    smallProfit: [
      { de: 'Arbeitssieg – drei Punkte sind drei Punkte.', en: 'A gritty win – three points are three points.' },
      { de: 'Nicht schön, aber effektiv. So gewinnt man Meisterschaften.', en: 'Not pretty, but effective. That’s how you win titles.' }
    ],
    broke: [{ de: 'Das Budget ist weg — aber die Hoffnung lebt!', en: 'The budget is gone — but hope lives on!' }],
    closed: { de: 'VAR-Check abgeschlossen: Die Gebote bleiben bestehen!', en: 'VAR check complete: the bids stand!' },
    undo: { de: 'Der Schiedsrichter nimmt die Entscheidung zurück.', en: 'The referee overturns the decision.' },
    tips: [
      { de: 'Kabinen-Tipp: Nicht jedes glänzende Trikot ist sein Geld wert.', en: 'Dressing-room tip: not every shiny shirt is worth the money.' },
      { de: 'Taktik-Hinweis: Wer früh alles verballert, hat in der Nachspielzeit nichts mehr.', en: 'Tactics note: blow it all early and you’ll have nothing left in stoppage time.' },
      { de: 'Scouting-Bericht: Mysterium-Lose sind wie Testspieler – alles ist möglich.', en: 'Scouting report: mystery lots are like trialists – anything can happen.' },
      { de: 'Trainer-Weisheit: Ein guter Kauf ist wie ein guter Pass – im richtigen Moment.', en: 'Coach’s wisdom: a good buy is like a good pass – it’s all about timing.' },
      { de: 'Statistik: 100 % der Teams, die nicht bieten, kaufen nichts.', en: 'Stats: 100% of teams that don’t bid buy nothing.' }
    ]
  };
  /** Stable pick (same lot → same line, so re-renders don't change it). */
  GAA.banterPick = (list, seed) => { if (!list || !list.length) return null; const n = Math.abs(Math.round(seed || 0)); const o = list[n % list.length]; return GAA.lang === 'de' ? o.de : o.en; };
  /** Banter for a revealed lot – only for notable outcomes, otherwise null. */
  GAA.banterFor = function (res, cashAfter, budget) {
    if (!res || res.unsold) return null;
    const pl = res.actual - res.price, ratio = res.price > 0 ? res.actual / res.price : 1, seed = res.lotIndex * 7 + 3;
    if (cashAfter != null && budget && cashAfter < budget * 0.05) return GAA.banterPick(GAA.BANTER.broke, seed);
    if (pl < 0 && res.price >= budget * 0.3) return GAA.banterPick(GAA.BANTER.priceyLoss, seed);
    // thresholds scaled to the v8 high-stakes economy (lots typically €60k–€350k)
    if (pl < 0 && (ratio <= 0.6 || -pl >= 200000)) return GAA.banterPick(GAA.BANTER.bigLoss, seed);
    if (pl > 0 && (ratio >= 1.8 || pl >= 350000)) return GAA.banterPick(GAA.BANTER.bigProfit, seed);
    if (pl > 0 && ratio >= 1.25) return GAA.banterPick(GAA.BANTER.smallProfit, seed);
    return null;
  };
})();
