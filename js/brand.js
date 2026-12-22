/* =========================================================
   brand.js – applies party-config.js to the whole game.
   Loaded right after party-config.js and before every other script.
   GAA.B holds the resolved names; GAA.B.tx() rewrites the built-in
   (club-edition) wording to the configured group, hosts, place and year.
   ========================================================= */
(function () {
  'use strict';
  const GAA = window.GAA = window.GAA || {};
  const C = window.PARTY_CONFIG || {};
  const str = (v, d) => (typeof v === 'string' && v.trim() ? v.trim() : d);
  const pair = (v, d) => (v && typeof v === 'object' ? { de: str(v.de, str(v.en, d.de)), en: str(v.en, str(v.de, d.en)) } : typeof v === 'string' && v.trim() ? { de: v.trim(), en: v.trim() } : d);

  const name = str(C.groupName, 'Christmas United');
  const hosts = C.hosts || {};
  const B = GAA.B = {
    name,
    UP: name.toLocaleUpperCase('de-DE'),
    short: str(C.groupShort, name.split(/\s+/).map(w => w[0]).join('').slice(0, 4).toUpperCase()),
    founded: str(String(C.foundedYear || ''), ''),
    year: str(String(C.year || ''), String(new Date().getFullYear())),
    event: pair(C.eventTitle, { de: 'Die große Weihnachtsauktion', en: 'The Great Christmas Auction' }),
    place: pair(C.place, { de: '', en: '' }),
    host1: str(hosts.auctioneer, 'Max'),
    host2: str(hosts.assistant, 'Alex'),
    logo: str(C.logo, 'assets/brand/emblem.png'),
    photos: Object.assign({ menu: 'assets/images/cinema/hall.jpg', final: 'assets/images/cinema/stage.jpg', awards: 'assets/images/cinema/trophy.jpg', group: '' }, C.photos || {}),
    teams: Array.isArray(C.teams) ? C.teams.map(t => String(t || '').trim()).filter(Boolean).slice(0, 10) : [],
    game: C.game || {}
  };
  B.H1 = B.host1.toLocaleUpperCase('de-DE'); B.H2 = B.host2.toLocaleUpperCase('de-DE');
  B.nameFounded = B.founded ? B.name + ' ' + B.founded : B.name;
  B.UPFounded = B.founded ? B.UP + ' ' + B.founded : B.UP;

  /* The built-in texts are written for the default group "Christmas United" with hosts "Max" and "Alex".
     B.tx() swaps those words (and the event title, place and year) for what party-config.js says. */
  const lcFirst = (s, art) => s.replace(new RegExp('^' + art + ' '), art.toLowerCase() + ' ');
  const RULES = [
    // place (only when one is configured)
    [/Heute Abend, dort wo/g, () => (B.place.de ? `Mitten in ${B.place.de}, wo` : null)],
    [/Tonight, where/g, () => (B.place.en ? `In the heart of ${B.place.en}, where` : null)],
    [/der Winter die Stadt in Gold taucht/g, () => (B.place.de ? `der Winter ${B.place.de} in Gold taucht` : null)],
    [/winter dips the town in gold/g, () => (B.place.en ? `winter dips ${B.place.en} in gold` : null)],
    // event title inside sentences
    [/Christmas Auction Championship 2026/g, lang => B.event[lang === 'de' ? 'de' : 'en'] + ' ' + B.year],
    [/die große Weihnachtsauktion/g, () => lcFirst(B.event.de, 'Die')], [/Die große Weihnachtsauktion/g, () => B.event.de],
    [/the Great Christmas Auction/g, () => lcFirst(B.event.en, 'The')], [/The Great Christmas Auction/g, () => B.event.en],
    // group, short name, year
    [/CHRISTMAS UNITED/g, () => B.UP], [/Christmas United/g, () => B.name], [/\bXMU\b/g, () => B.short],
    [/\b2026\b/g, () => B.year], [/\b2027\b/g, () => String((Number(B.year) || 2026) + 1)],
    // hosts
    [/\bMax\b/g, () => B.host1], [/\bAlex\b/g, () => B.host2], [/\bMAX\b/g, () => B.H1], [/\bALEX\b/g, () => B.H2]
  ];
  const GATE = /Christmas United|CHRISTMAS UNITED|XMU|Weihnachtsauktion|Christmas Auction|Heute Abend|Tonight|die Stadt|the town|2026|2027|\bMax\b|\bAlex\b|\bMAX\b|\bALEX\b/;
  B.tx = function (s, lang) {
    if (typeof s !== 'string' || !s || !GATE.test(s)) return s;
    // replace via placeholders, so a configured name that contains another keyword (e.g. hosts "Alex" and "Max"
    // swapped) is never rewritten twice
    const vals = []; let out = s;
    for (const [re, fn] of RULES) { re.lastIndex = 0; if (!re.test(out)) continue; const r = fn(lang); re.lastIndex = 0; if (r === null) continue; out = out.replace(re, () => '\u0001' + (vals.push(r) - 1) + '\u0002'); }
    out = out.replace(/\u0001(\d+)\u0002/g, (m, i) => vals[+i]);
    return out;
  };
  /* walk any object/array and rewrite every string in place */
  B.txAll = function (o, lang, seen) {
    seen = seen || new Set();
    if (!o || typeof o !== 'object' || seen.has(o)) return o;
    seen.add(o);
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'string') o[k] = B.tx(v, lang || (k === 'de' ? 'de' : k === 'en' ? 'en' : undefined));
      else if (v && typeof v === 'object') B.txAll(v, k === 'de' || k === 'en' ? k : lang, seen);
    }
    return o;
  };
})();
