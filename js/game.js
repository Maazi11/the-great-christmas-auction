/* =========================================================
   game.js – Storage, settings and all auction rules.
   Pure logic: no DOM access here. The UI calls these functions.
   ========================================================= */
(function () {
  'use strict';
  window.GAA = window.GAA || {};
  const KEYS = { settings: 'gaa.settings.v1', catalog: 'gaa.catalog.v1', game: 'gaa.game.v1' };
  const clone = o => JSON.parse(JSON.stringify(o));
  const uid = () => Math.random().toString(36).slice(2, 9);

  /* ---------------- Storage ---------------- */
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { if (GAA.onStorageError) GAA.onStorageError(e); return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  GAA.store = store; GAA.KEYS = KEYS;

  /* ---------------- Settings ---------------- */
  GAA.DEFAULT_SETTINGS = {
    lang: 'de', budget: 1000000, rounds: 14, showEstimates: true, randomize: true, progression: 'manual', timer: 60, autoDelay: 5,
    biddingStyle: 'sealed', increment: 10000, cinematicFilm: true, dualScreen: false, bidDoubleEntry: false,
    // Hybrid mode (v7): 'manual' = host picks before each lot · 'auto' = planned split (host can still override)
    hybridPlan: 'manual', hybridLivePct: 50, hybridSequence: 'balanced', hybridFirst: 'live', hybridTransition: true,
    auctioneerMode: true, autoCalls: true, voice: true, outroEnabled: true, voiceVol: 1, voiceDe: '', voiceEn: '',
    mysteryEnabled: true, mysteryCount: 2, mysteryDifficulty: 'medium',
    awardsEnabled: true,
    sfx: true, music: false, sfxVol: 0.7, musicVol: 0.35, introSubSize: 'auto', animation: 'high', snow: true, lights: true,
    // Collection & order (v2)
    traditionalEnabled: true, footballEnabled: true, footballCount: 10, footballFrequency: 2, orderMode: 'mixed', manualOrder: [],
    // Cinematic introduction (v2)
    introEnabled: true, introNarration: true, introSubtitles: true, introMusic: true, introSkippable: true, introLang: 'de', introSubLang: 'game',
    // Presentation (v2)
    imageQuality: 'photo', autoFullscreen: false
  };
  /* public edition: game defaults from party-config.js. When the config file changes, its values are applied
     again on top of the saved settings, so an edited config always wins at the next start. */
  const CFG = (GAA.B && GAA.B.game) || {};
  const cfgSettings = {};
  const num = (v, lo, hi) => { const n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : undefined; };
  if (CFG.language === 'de' || CFG.language === 'en') { cfgSettings.lang = CFG.language; cfgSettings.introLang = CFG.language; }
  if (num(CFG.budget, 10000, 100000000) !== undefined) cfgSettings.budget = num(CFG.budget, 10000, 100000000);
  if (num(CFG.lots, 2, 66) !== undefined) cfgSettings.rounds = num(CFG.lots, 2, 66);
  if (['sealed', 'live', 'hybrid'].includes(CFG.biddingMode)) cfgSettings.biddingStyle = CFG.biddingMode;
  if (num(CFG.timer, 10, 600) !== undefined) cfgSettings.timer = num(CFG.timer, 10, 600);
  if (num(CFG.mysteryLots, 0, 10) !== undefined) { cfgSettings.mysteryCount = num(CFG.mysteryLots, 0, 10); cfgSettings.mysteryEnabled = cfgSettings.mysteryCount > 0; }
  if (typeof CFG.antiques === 'boolean') cfgSettings.traditionalEnabled = CFG.antiques;
  if (typeof CFG.football === 'boolean') cfgSettings.footballEnabled = CFG.football;
  if (typeof CFG.film === 'boolean') { cfgSettings.introEnabled = CFG.film; cfgSettings.outroEnabled = CFG.film; }
  if (typeof CFG.dualScreen === 'boolean') cfgSettings.dualScreen = CFG.dualScreen;
  Object.assign(GAA.DEFAULT_SETTINGS, cfgSettings);
  GAA.settings = Object.assign({}, GAA.DEFAULT_SETTINGS, store.get(KEYS.settings, {}));
  (() => {
    const sig = JSON.stringify(window.PARTY_CONFIG || {});
    if (store.get('gaa.configSig', null) !== sig) { Object.assign(GAA.settings, cfgSettings); store.set('gaa.configSig', sig); store.set(KEYS.settings, GAA.settings); }
  })();
  GAA.saveSettings = () => (/[?&]audience=1/.test(location.search) ? true : store.set(KEYS.settings, GAA.settings));

  /* ---------------- Catalogue ---------------- */
  const CATALOG_VERSION = 4;
  function allDefaults() { return clone(GAA.DEFAULT_ITEMS.concat(GAA.FOOTBALL_ITEMS || [])); }
  function normalise(i) { return Object.assign({ enabled: true, image: null, collection: 'antique', prov: i.collection === 'football' ? 'inspired' : 'fictional', legend: '' }, i); }
  function defaultCatalog() { return allDefaults().map(normalise); }
  GAA.catalog = store.get(KEYS.catalog, null);
  const DEF = new Map(allDefaults().map(i => [i.id, i]));
  const ASSET_FIELDS = ['code', 'img', 'mysteryImg', 'imageStatus', 'appearance', 'imagePrompt', 'finale', 'clues', 'attributes', 'rarityLabel', 'conditionLabel', 'categoryLabel', 'valueClass'];
  if (!GAA.catalog) GAA.catalog = defaultCatalog();
  else {
    // keep the host's edits, but always refresh image paths / codes of built-in items
    GAA.catalog = GAA.catalog.map(i => { const d = DEF.get(i.id); if (d) ASSET_FIELDS.forEach(f => { if (d[f] !== undefined) i[f] = d[f]; }); if (d && i.art === undefined) i.art = d.art; return normalise(i); });
    // Upgrade older saved catalogues: add the new Football Legends lots once, keep all custom edits
    const savedVersion = store.get('gaa.catalogVersion', 1) || 1;
    if (savedVersion < CATALOG_VERSION) {
      const have = new Set(GAA.catalog.map(i => i.id));
      allDefaults().filter(i => !have.has(i.id)).forEach(i => GAA.catalog.push(normalise(i)));
      // v4 high-stakes economy: move built-in items to the new values unless the host changed them by hand
      const prev = (GAA.DB && GAA.DB.previousValues && GAA.DB.previousValues.values) || {};
      GAA.catalog.forEach(i => { const d = DEF.get(i.id), p = prev[i.id]; if (d && p && i.estimate === p[0] && i.actual === p[1]) { i.estimate = d.estimate; i.actual = d.actual; } });
    }
  }
  store.set('gaa.catalogVersion', CATALOG_VERSION);
  GAA.isFootball = i => (i.collection || 'antique') === 'football';
  GAA.saveCatalog = () => store.set(KEYS.catalog, GAA.catalog);
  GAA.resetCatalog = () => { GAA.catalog = defaultCatalog(); GAA.saveCatalog(); };
  GAA.newItemTemplate = () => ({
    id: 'item_' + uid(), art: 'unknown', image: null, collection: 'antique', prov: 'fictional', legend: '', year: 1800, region: 'europe', category: 'decorative', rarity: 3, condition: 3, estimate: 50000, actual: 50000, mystery: false, enabled: true,
    name: { de: '', en: '' }, origin: { de: '', en: '' }, age: { de: '', en: '' }, desc: { de: '', en: '' }, history: { de: '', en: '' }, fact: { de: '', en: '' }, verdict: { de: '', en: '' }
  });
  GAA.CATEGORIES = ['coins', 'jewellery', 'weapons', 'timepieces', 'paintings', 'textiles', 'ceramics', 'instruments', 'furniture', 'maps', 'sculpture', 'books', 'decorative', 'science', 'religious', 'silver', 'football'];
  GAA.REGIONS = ['europe', 'mediterranean', 'asia', 'africa', 'middleeast', 'americas'];

  /* ---------------- Game state ---------------- */
  // the dual-screen audience window never reads the saved game (it would contain sealed bids) – it only receives a sanitised copy
  const AUDIENCE = /[?&]audience=1/.test(location.search);
  let G = AUDIENCE ? null : store.get(KEYS.game, null);
  const persist = () => { if (G && !AUDIENCE) { G.updatedAt = Date.now(); store.set(KEYS.game, G); } };
  const game = {};
  GAA.game = game;
  game.get = () => G;
  game.save = persist;
  game.hasSaved = () => !!(G && G.status === 'playing');
  game.clear = () => { G = null; store.del(KEYS.game); };
  /** audience window only: adopt the host's sanitised public state (memory only, never stored) */
  game.adoptPublic = snap => { if (AUDIENCE) G = snap; };

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /** The pool of items allowed by the collection switches. */
  game.pool = function (S = GAA.settings, catalog = GAA.catalog) {
    return catalog.filter(i => !i.finale && i.enabled !== false && (GAA.isFootball(i) ? S.footballEnabled : S.traditionalEnabled));
  };
  /** The legendary finale item (never part of the normal pool). */
  game.finaleItem = function (catalog = GAA.catalog) {
    return catalog.find(i => i.finale) || (DEF.get('fb_legendary_underwear') ? normalise(clone(DEF.get('fb_legendary_underwear'))) : null);
  };
  const finaleLot = item => ({ item: clone(item), mystery: true, finale: true });

  /** Interleave two lists so that `nb` items of b are spread evenly over `total` slots. */
  function interleave(a, b, total) {
    let nb = Math.min(b.length, total);
    const na = Math.min(a.length, total - nb);
    nb = Math.min(b.length, total - na);
    const n = na + nb, out = [], posB = new Set();
    for (let j = 0; j < nb; j++) posB.add(Math.min(n - 1, Math.floor(((j + 0.5) * n) / nb)));
    let ia = 0, ib = 0;
    for (let k = 0; k < n; k++) out.push(posB.has(k) && ib < nb ? b[ib++] : ia < na ? a[ia++] : b[ib++]);
    return out;
  }

  /** The automatic mixed order of the whole pool (used to pre-fill manual ordering). */
  game.mixedOrder = function (S = GAA.settings, catalog = GAA.catalog, limit) {
    const pool = game.pool(S, catalog);
    let trad = pool.filter(i => !GAA.isFootball(i)), foot = pool.filter(GAA.isFootball);
    if (S.randomize) { trad = shuffle(trad); foot = shuffle(foot); }
    foot = foot.slice(0, Math.max(0, Number(S.footballCount) || 0));
    const total = Math.min(limit == null ? Infinity : limit, trad.length + foot.length);
    const f = Math.max(1, Number(S.footballFrequency) || 2);
    const wantFoot = f === 1 ? foot.length : Math.min(foot.length, Math.max(foot.length ? 1 : 0, Math.floor(total / f)));
    return interleave(trad, foot.slice(0, Math.max(wantFoot, total - trad.length)), total);
  };

  /** Build the lot list from catalogue + settings. */
  /** Build the lot list: (rounds − 1) normal lots + the legendary finale as the guaranteed last lot. */
  game.buildLots = function (S = GAA.settings, catalog = GAA.catalog) {
    const fin = game.finaleItem(catalog), total = Math.max(1, Number(S.rounds) || 0);
    if (!fin) return buildNormalLots(S, catalog, total);
    return buildNormalLots(S, catalog, total - 1).concat([finaleLot(fin)]);
  };
  function buildNormalLots(S, catalog, rounds) {
    const pool = game.pool(S, catalog);
    rounds = Math.max(0, rounds);
    let order;
    if (S.orderMode === 'manual') {
      const byId = new Map(pool.map(i => [i.id, i]));
      const ids = (S.manualOrder || []).filter(id => byId.has(id));
      const rest = pool.filter(i => !ids.includes(i.id));
      order = ids.map(id => byId.get(id)).concat(rest).slice(0, rounds);
    } else if (S.orderMode === 'random') {
      const trad = pool.filter(i => !GAA.isFootball(i)), foot = shuffle(pool.filter(GAA.isFootball)).slice(0, Math.max(0, Number(S.footballCount) || 0));
      order = shuffle(trad.concat(foot)).slice(0, rounds);
    } else {
      order = game.mixedOrder(S, catalog, rounds);
    }
    const lots = order.map(item => ({ item: clone(item), mystery: false }));
    // ---- Mystery lots: spread evenly, never changing the football/antique rhythm ----
    const want = S.mysteryEnabled ? Math.min(Number(S.mysteryCount) || 0, lots.length) : 0;
    if (want > 0) {
      let cand = lots.map((l, i) => (l.item.mystery ? i : -1)).filter(i => i >= 0);
      if (cand.length < want && S.orderMode !== 'manual') {
        const used = new Set(lots.map(l => l.item.id));
        const spare = shuffle(pool.filter(i => i.mystery && !used.has(i.id)));
        const nonCand = lots.map((l, i) => (!l.item.mystery ? i : -1)).filter(i => i > 0);
        const need = Math.min(want - cand.length, nonCand.length);
        for (let j = 0; j < need; j++) {
          const idx = nonCand[Math.min(nonCand.length - 1, Math.floor(((j + 0.5) * nonCand.length) / need))];
          const sp = spare.findIndex(x => GAA.isFootball(x) === GAA.isFootball(lots[idx].item));
          if (sp >= 0) lots[idx] = { item: clone(spare.splice(sp, 1)[0]), mystery: false };
        }
        cand = lots.map((l, i) => (l.item.mystery ? i : -1)).filter(i => i >= 0);
      }
      const n = Math.min(want, cand.length), picked = new Set();
      for (let j = 0; j < n; j++) {
        const target = ((j + 1) * lots.length) / (n + 1);
        let best = null;
        cand.forEach(i => { if (!picked.has(i) && (best === null || Math.abs(i - target) < Math.abs(best - target))) best = i; });
        if (best !== null) picked.add(best);
      }
      picked.forEach(i => { lots[i].mystery = true; });
    }
    return lots;
  }

  /* ---------------- Dynamic lot count (host can change the total mid-game) ---------------- */
  game.finaleIndex = () => (G ? G.lots.findIndex(l => l.finale) : -1);
  game.lotsUntilFinale = () => { const f = game.finaleIndex(); return f < 0 ? -1 : f - G.current; };
  /** Allowed range for a new total. Completed lots and a lot whose bidding has started can never be removed;
      a lot that is only presented may give its place to the finale (minimum length). The finale is always last. */
  game.totalLotsRange = function () {
    if (!G || G.status !== 'playing') return null;
    const cur = G.lots[G.current], started = G.phase !== 'intro';
    if (cur && cur.finale && started) return { min: G.lots.length, max: G.lots.length, locked: 'finaleStarted' };
    const hasFin = game.finaleIndex() >= 0 || !!game.finaleItem();
    const used = new Set(G.lots.map(l => l.item.id));
    const spare = game.pool().filter(i => !used.has(i.id)).length;
    const futureNormal = G.lots.filter((l, k) => k >= G.current && !l.finale).length; // presented + scheduled regular lots
    return {
      min: G.current + (started ? 1 : 0) + (hasFin ? 1 : 0),
      max: G.current + futureNormal + spare + (hasFin ? 1 : 0),
      locked: null, started
    };
  };
  /** What a change would look like (for the host dialog) – no side effects. */
  game.previewTotalLots = function (n) {
    const r = game.totalLotsRange(); if (!r) return null;
    n = Math.round(Number(n));
    const ok = !r.locked && isFinite(n) && n >= r.min && n <= r.max;
    return { ok, n, range: r, completed: G.results.length, current: G.current + 1, original: G.originalTotal || G.lots.length, total: G.lots.length,
      remaining: ok ? n - G.results.length : null, finaleAt: ok ? n : null,
      mysteryLeft: ok ? Math.max(0, mysteryTarget(n) - G.lots.filter((l, k) => k < G.current + (r.started ? 1 : 0) && l.mystery && !l.finale).length) : null };
  };
  /** Number of regular mystery lots the whole game should contain for n lots (keeps the game's original frequency). */
  function mysteryTarget(n) {
    if (!GAA.settings.mysteryEnabled && !G.mysteryFreq) return 0;
    const freq = G.mysteryFreq != null ? G.mysteryFreq : (Number(GAA.settings.mysteryCount) || 0) / Math.max(1, (G.originalTotal || G.lots.length) - 1);
    return Math.max(0, Math.round(freq * Math.max(0, n - 1)));
  }
  /** Re-spread the regular mystery lots over the not-yet-presented regular lots (from index `from`). Completed, presented
      and running lots never change; the finale is never touched; no item is ever duplicated. */
  function rescheduleMystery(from) {
    const fin = game.finaleIndex();
    const slots = []; for (let k = from; k < G.lots.length; k++) if (k !== fin) slots.push(k);
    const before = G.lots.filter((l, k) => k < from && l.mystery && !l.finale).length;
    const need = Math.min(slots.length, Math.max(0, mysteryTarget(G.lots.length) - before));
    const picked = new Set();
    for (let j = 0; j < need; j++) {
      const target = (j + 1) * (slots.length / (need + 1));
      let best = null, bestScore = Infinity;
      slots.forEach((k, pos) => {
        if (picked.has(k)) return;
        const l = G.lots[k];
        const score = Math.abs(pos + 0.5 - target) - (l.mystery ? 1.5 : 0) - (l.item.mystery ? 0.75 : 0); // keep planned surprises, prefer mystery-eligible items
        if (score < bestScore) { bestScore = score; best = k; }
      });
      if (best !== null) picked.add(best);
    }
    slots.forEach(k => { G.lots[k].mystery = picked.has(k); });
  }
  game.setTotalLots = function (raw) {
    const n = Math.round(Number(raw));
    const r = game.totalLotsRange();
    if (!r) return err('errInvalid');
    if (r.locked) return err('errLotsFinaleStarted');
    if (!isFinite(n) || n < 1) return err('errInvalid');
    if (n < r.min) return err('errLotsMin', { n: r.min });
    if (n > r.max) return err('errLotsMax', { n: r.max });
    if (n === G.lots.length) return { ok: true, total: n, changed: false };
    const cur = G.lots[G.current], started = G.phase !== 'intro';
    const finLot = G.lots.find(l => l.finale) || (game.finaleItem() ? finaleLot(game.finaleItem()) : null);
    // the presented regular lot stays in place – unless the host shrinks the game so far that the finale must come next
    const keep = started ? G.current + 1 : (cur && !cur.finale && n > G.current + (finLot ? 1 : 0) ? G.current + 1 : G.current);
    const fixed = G.lots.slice(0, keep);
    let upcoming = G.lots.slice(keep).filter(l => !l.finale);
    if (!started && cur && cur.finale && keep === G.current) upcoming = G.lots.slice(G.current).filter(l => !l.finale);
    const wantNormal = n - keep - (finLot ? 1 : 0);
    if (upcoming.length > wantNormal) upcoming = upcoming.slice(0, wantNormal);
    else if (upcoming.length < wantNormal) {
      const used = new Set(G.lots.map(l => l.item.id));
      let trad = game.pool().filter(i => !used.has(i.id) && !GAA.isFootball(i)), foot = game.pool().filter(i => !used.has(i.id) && GAA.isFootball(i));
      if (GAA.settings.randomize !== false) { trad = shuffle(trad); foot = shuffle(foot); }
      const extra = interleave(trad, foot, trad.length + foot.length).slice(0, wantNormal - upcoming.length);
      upcoming = upcoming.concat(extra.map(item => ({ item: clone(item), mystery: false })));
    }
    const oldLots = G.lots, oldLen = oldLots.length, oldFin = oldLots.findIndex(l => l.finale);
    G.lots = fixed.concat(upcoming, finLot ? [finLot] : []);
    rescheduleMystery(started || (cur && !cur.finale && keep > G.current) ? G.current + 1 : G.current);
    if (game.isHybrid()) {
      const old = G.styles.slice(), ov = G.styleOverrides || {}, newOv = {};
      const fin = G.lots.length - 1, firstFree = started ? G.current + 1 : G.current;
      Object.keys(ov).forEach(k => { k = Number(k); if (k === oldFin && finLot) newOv[fin] = true; else if (k < fin) newOv[k] = true; });
      if (ov[oldFin] && finLot) newOv[fin] = true;
      G.styleOverrides = newOv;
      const carry = old[Math.min(old.length - 1, firstFree)] || old[old.length - 1] || 'live';
      const ideal = G.hybrid && G.hybrid.plan === 'auto' ? game.hybridSchedule(G.lots.length, GAA.settings) : null;
      G.styles = G.lots.map((l, k) => {
        if (k < firstFree) return old[k];                                         // completed / running formats never change
        const oldIdx = l.finale ? oldFin : (k < oldLen && oldLots[k] === l ? k : -1);
        if (newOv[k] && oldIdx >= 0 && old[oldIdx]) return old[oldIdx];           // explicit host override stays
        if (ideal) return ideal[k];                                               // automatic plan: recalculated for the new length
        return oldIdx >= 0 && old[oldIdx] ? old[oldIdx] : carry;                 // manual plan: keep, new lots continue the current choice
      });
    }
    persist(); return { ok: true, total: G.lots.length, changed: true };
  };

  game.newGame = function (teams) {
    const S = GAA.settings;
    G = {
      id: uid(), createdAt: Date.now(), status: 'playing', budget: Number(S.budget) || 1000000,
      teams: teams.map((t, i) => Object.assign({ id: t.id || uid(), name: t.name, color: t.color || TEAM_COLORS[i % TEAM_COLORS.length] }, t.captain ? { captain: String(t.captain).slice(0, 24) } : {})),
      lots: game.buildLots(), current: 0, phase: 'intro', bids: {}, liveBids: [], tie: null, allBids: {}, timer: { remaining: Number(S.timer) || 60, running: false },
      results: [], undo: [], paused: false, calls: {}, awardStep: 0, introDone: false
    };
    if (S.biddingStyle === 'hybrid') { G.hybrid = { plan: S.hybridPlan === 'auto' ? 'auto' : 'manual' }; G.styles = game.hybridSchedule(G.lots.length, S); }
    G.originalTotal = G.lots.length;
    G.mysteryFreq = G.lots.filter(l => l.mystery && !l.finale).length / Math.max(1, G.lots.filter(l => !l.finale).length);
    persist();
    return G;
  };
  const TEAM_COLORS = ['#e8c35a', '#c0392b', '#2e8b57', '#3a7bd5', '#9b59b6', '#e67e22', '#16a085', '#d35d9e', '#7f8c8d', '#f1c40f'];
  GAA.TEAM_COLORS = TEAM_COLORS;

  /* ---------------- Hybrid mode (per-lot bidding format) ---------------- */
  /** Planned formats for n lots. Manual: every lot starts as the chosen first format (the host switches as he likes).
      Auto: round(n * livePct) live lots – odd counts give the extra lot to the larger share (50/50 → first format) –
      either alternating evenly ('balanced') or in two blocks ('halves'). */
  game.hybridSchedule = function (n, S = GAA.settings) {
    const first = S.hybridFirst === 'sealed' ? 'sealed' : 'live', other = first === 'live' ? 'sealed' : 'live';
    if (S.hybridPlan !== 'auto') return Array(n).fill(first);
    const pct = Math.max(0, Math.min(100, Number(S.hybridLivePct)));
    const exact = n * (isFinite(pct) ? pct : 50) / 100;
    let nLive = Math.floor(exact); if (exact - nLive > 0.5 || (exact - nLive === 0.5 && first === 'live')) nLive++;
    const nFirst = first === 'live' ? nLive : n - nLive, nOther = n - nFirst;
    if (S.hybridSequence === 'halves') return Array(nFirst).fill(first).concat(Array(nOther).fill(other));
    // balanced: at every position play the format that is furthest behind its target share (ties → chosen first format)
    const out = []; let cf = 0, co = 0;
    for (let k = 0; k < n; k++) {
      const df = (nFirst * (k + 1)) / n - cf, dO = (nOther * (k + 1)) / n - co;
      if (cf < nFirst && (k === 0 || df >= dO || co >= nOther)) { out.push(first); cf++; } else { out.push(other); co++; }
    }
    return out;
  };
  game.isHybrid = () => !!(G && Array.isArray(G.styles));
  /** Format used (or planned) for lot i. Started lots are locked to the format they were opened with. */
  game.styleOf = function (i = G && G.current) {
    if (!G) return GAA.settings.biddingStyle === 'live' ? 'live' : 'sealed';
    if (i === G.current && G.phase !== 'intro' && G.lotStyle) return G.lotStyle;
    const r = game.resultFor(i); if (r && r.style) return r.style;
    if (game.isHybrid()) return G.styles[i] === 'live' ? 'live' : 'sealed';
    return GAA.settings.biddingStyle === 'live' ? 'live' : 'sealed';
  };
  /** Index of the lot the "next auction mode" switch controls, or -1 when no further auction remains. */
  game.upcomingIndex = function () {
    if (!G || G.status !== 'playing') return -1;
    const i = G.phase === 'intro' ? G.current : G.current + 1;
    return i < G.lots.length ? i : -1;
  };
  /** Set the format of the upcoming lot. Never touches a lot that has already opened. Manual plans carry the choice forward. */
  game.setNextStyle = function (style) {
    if (!game.isHybrid() || !['live', 'sealed'].includes(style)) return false;
    const i = game.upcomingIndex(); if (i < 0) return false;
    if (i === G.current && G.phase !== 'intro') return false;
    if (G.hybrid && G.hybrid.plan === 'manual') { for (let k = i; k < G.styles.length; k++) G.styles[k] = style; }
    else { G.styles[i] = style; (G.styleOverrides = G.styleOverrides || {})[i] = true; }
    persist(); return true;
  };
  /** Turn hybrid on/off for a running game (settings changed mid-game). Played lots and the running lot are untouched. */
  game.syncHybrid = function () {
    if (!G || G.status !== 'playing') return;
    const want = GAA.settings.biddingStyle === 'hybrid';
    if (want && !game.isHybrid()) {
      const from = game.upcomingIndex(), cur = game.styleOf(G.current);
      G.hybrid = { plan: GAA.settings.hybridPlan === 'auto' ? 'auto' : 'manual' };
      const plan = game.hybridSchedule(G.lots.length - Math.max(0, from), GAA.settings);
      G.styles = G.lots.map((l, k) => (from >= 0 && k >= from ? plan[k - from] : game.styleOf(k) || cur));
      persist();
    } else if (!want && game.isHybrid()) { G.results.forEach(r => { if (!r.style) r.style = G.styles[r.lotIndex]; }); delete G.styles; delete G.hybrid; persist(); }
  };
  /** Plan settings changed mid-game: re-plan only the lots that have not opened yet. */
  game.replanHybrid = function () {
    if (!game.isHybrid() || G.status !== 'playing') return;
    const from = game.upcomingIndex(); G.hybrid = { plan: GAA.settings.hybridPlan === 'auto' ? 'auto' : 'manual' };
    if (from < 0) { persist(); return; }
    const plan = game.hybridSchedule(G.lots.length - from, GAA.settings);
    for (let k = from; k < G.lots.length; k++) G.styles[k] = plan[k - from];
    persist();
  };
  game.styleCounts = function () {
    if (!G) return { live: 0, sealed: 0 };
    const out = { live: 0, sealed: 0 }; G.lots.forEach((l, i) => { out[game.styleOf(i)]++; }); return out;
  };

  /* ---------------- Queries ---------------- */
  game.lot = () => (G && G.lots[G.current]) || null;
  game.team = id => G.teams.find(t => t.id === id);
  game.resultFor = idx => G.results.find(r => r.lotIndex === idx);
  game.spent = id => G.results.filter(r => r.winnerId === id).reduce((s, r) => s + r.price, 0);
  game.cash = id => G.budget - game.spent(id);

  /** upto (optional, display only): standings as they were after the first `upto` results – used for rank-movement arrows. */
  game.standings = function (revealedOnly, upto) {
    const R = upto == null ? G.results : G.results.slice(0, Math.max(0, upto));
    const rows = G.teams.map(t => {
      const won = R.filter(r => r.winnerId === t.id);
      const spent = won.reduce((s, r) => s + r.price, 0);
      const counted = won.filter(r => !revealedOnly || r.revealed);
      const value = counted.reduce((s, r) => s + r.actual, 0);
      const cash = G.budget - spent;
      const pendingCost = revealedOnly ? won.filter(r => !r.revealed).reduce((s, r) => s + r.price, 0) : 0;
      const portfolio = cash + value + pendingCost; // unrevealed items count at purchase price until revealed
      return { team: t, won, spent, cash, value, portfolio, net: portfolio - G.budget, roi: spent > 0 ? (value - spent) / spent : null };
    });
    rows.sort((a, b) => b.net - a.net || b.cash - a.cash || a.team.name.localeCompare(b.team.name));
    let rank = 0, prev = null;
    rows.forEach((r, i) => { if (prev === null || r.net !== prev) rank = i + 1; r.rank = rank; prev = r.net; });
    return rows;
  };
  /** Rank change per team since the previous auction (positive = moved up). Display only. */
  game.rankMoves = function (revealedOnly) {
    const out = {}; if (!G || !G.results.length) return out;
    const now = game.standings(revealedOnly), before = game.standings(revealedOnly, G.results.length - 1);
    now.forEach(r => { const b = before.find(x => x.team.id === r.team.id); out[r.team.id] = b ? b.rank - r.rank : 0; });
    return out;
  };

  /* ---------------- Bid parsing & validation ---------------- */
  /** Accepts "250000", "250.000", "250,000", "250k", "1,2m", "1.5 mio" */
  game.parseAmount = function (str) {
    if (typeof str === 'number') return Math.round(str);
    let s = String(str || '').trim().toLowerCase().replace(/€|eur|euro/g, '').replace(/\s/g, '');
    if (!s) return NaN;
    let mult = 1;
    const m = s.match(/^([\d.,]+)(k|tsd|t|m|mio|mill?)?$/);
    if (!m) return NaN;
    if (m[2]) mult = /^m/.test(m[2]) ? 1e6 : 1e3;
    let num = m[1];
    if (mult > 1) num = parseFloat(num.replace(',', '.'));
    else num = parseInt(num.replace(/[.,]/g, ''), 10);
    if (!isFinite(num)) return NaN;
    return Math.round(num * mult);
  };

  function err(key, vars) { return { ok: false, err: GAA.t(key, vars) }; }

  /* ---------------- Phase transitions ---------------- */
  game.openBidding = function () {
    if (!G || !['intro', 'tiebreak'].includes(G.phase)) return false;
    if (G.phase === 'intro') { G.bids = {}; G.liveBids = []; G.allBids = {}; G.tie = null; G.calls = {}; G.lotStyle = game.isHybrid() ? (G.styles[G.current] === 'live' ? 'live' : 'sealed') : (GAA.settings.biddingStyle === 'live' ? 'live' : 'sealed'); }
    G.phase = G.phase === 'tiebreak' ? 'tiebreak' : 'bidding';
    G.timer = { remaining: Number(GAA.settings.timer) || 60, running: true };
    G.biddingOpen = true;
    persist(); return true;
  };
  game.startingBid = function (lot = game.lot()) {
    if (!lot) return 0;
    if (lot.finale) return 50000;
    if (lot.mystery) return 20000;
    return Math.max(5000, Math.round((lot.item.estimate * 0.2) / 5000) * 5000);
  };
  game.BID_EXTENSION = 5; // seconds added by every accepted open-live bid

  game.submitSealedBid = function (teamId, raw) {
    if (!G || !G.biddingOpen || !['bidding', 'tiebreak'].includes(G.phase)) return err('errInvalid');
    if (G.phase === 'tiebreak' && !G.tie.teams.includes(teamId)) return err('errNotTie');
    if (raw === 'pass') { G.bids[teamId] = 0; persist(); return { ok: true }; }
    const amount = game.parseAmount(raw);
    const cash = game.cash(teamId);
    if (!isFinite(amount) || amount <= 0) return err('errInvalid');
    if (amount > cash) return err('errTooHigh', { amount: GAA.eur(cash) });
    if (G.phase === 'tiebreak' && amount < G.tie.amount) return err('errMin', { amount: GAA.eur(G.tie.amount) });
    G.bids[teamId] = amount;
    persist(); return { ok: true, amount };
  };
  game.clearSealedBid = function (teamId) { if (G && G.biddingOpen) { delete G.bids[teamId]; persist(); } };

  game.currentLive = () => (G.liveBids.length ? G.liveBids[G.liveBids.length - 1] : null);
  game.liveBid = function (teamId, raw) {
    if (!G || !G.biddingOpen || G.phase !== 'bidding') return err('errInvalid');
    const amount = game.parseAmount(raw);
    const cur = game.currentLive();
    const cash = game.cash(teamId);
    if (!isFinite(amount) || amount <= 0) return err('errInvalid');
    if (cur && cur.teamId === teamId) return err('errLeading', { team: game.team(teamId).name });
    if (cur && amount <= cur.amount) return err('errBelowCurrent', { amount: GAA.eur(cur.amount) });
    if (!cur && amount < game.startingBid()) return err('errMin', { amount: GAA.eur(game.startingBid()) });
    if (amount > cash) return err('errTooHigh', { amount: GAA.eur(cash) });
    // every accepted open-live bid adds exactly +5 s (never in sealed rounds, never after closing)
    const ext = G.lotStyle === 'live' ? game.BID_EXTENSION : 0;
    G.liveBids.push({ teamId, amount, t: Date.now(), ext, rem: Math.round((Number(G.timer.remaining) || 0) * 10) / 10 });
    if (ext) G.timer.remaining = Math.max(0, Number(G.timer.remaining) || 0) + ext;
    G.calls = {}; // a new bid resets "going once / twice"
    persist(); return { ok: true, amount, ext };
  };
  game.undoLiveBid = function () {
    if (G && G.biddingOpen && G.liveBids.length) { const b = G.liveBids.pop(); if (b.ext) G.timer.remaining = Math.max(1, G.timer.remaining - b.ext); persist(); return true; }
    return false;
  };

  game.closeBidding = function () {
    if (!G || !G.biddingOpen) return false;
    G.biddingOpen = false; G.timer.running = false;
    // remember every bid for statistics (largest individual bid award)
    if (G.lotStyle === 'live' && G.phase === 'bidding') {
      G.liveBids.forEach(b => { G.allBids[b.teamId] = Math.max(G.allBids[b.teamId] || 0, b.amount); });
    } else {
      Object.entries(G.bids).forEach(([id, a]) => { if (a > 0) G.allBids[id] = Math.max(G.allBids[id] || 0, a); });
    }
    G.phase = G.phase === 'tiebreak' ? 'tiebreakClosed' : 'closed';
    persist(); return true;
  };

  /** Determine the outcome after bidding has closed. Returns 'sold' | 'unsold' | 'tie'. */
  game.resolve = function () {
    if (!G || !['closed', 'tiebreakClosed'].includes(G.phase)) return null;
    const live = G.lotStyle === 'live' && G.phase === 'closed';
    if (live) {
      const top = game.currentLive();
      if (!top) return unsold();
      return sell(top.teamId, top.amount);
    }
    const entries = Object.entries(G.bids).filter(([, a]) => a > 0);
    if (!entries.length) {
      if (G.phase === 'tiebreakClosed') return sell(G.tie.teams[Math.floor(Math.random() * G.tie.teams.length)], G.tie.amount, true);
      return unsold();
    }
    const max = Math.max(...entries.map(([, a]) => a));
    const top = entries.filter(([, a]) => a === max).map(([id]) => id);
    if (top.length > 1) {
      G.tie = { teams: top, amount: max, round: (G.tie ? G.tie.round : 0) + 1 };
      G.bids = {}; G.phase = 'tiebreak'; G.biddingOpen = false;
      persist(); return 'tie';
    }
    return sell(top[0], max);
  };

  game.coinToss = function () {
    if (!G || !G.tie || !['tiebreak', 'tiebreakClosed'].includes(G.phase)) return null;
    G.biddingOpen = false; G.timer.running = false;
    const winner = G.tie.teams[Math.floor(Math.random() * G.tie.teams.length)];
    sell(winner, G.tie.amount, true);
    return winner;
  };

  function snapshot() {
    const copy = clone(Object.assign({}, G, { undo: [] }));
    G.undo.push(JSON.stringify(copy));
    if (G.undo.length > 25) G.undo.shift();
  }
  function sell(teamId, price, coin) {
    if (game.resultFor(G.current)) return null; // duplicate-submission guard
    if (price > game.cash(teamId)) return null; // never allow overspending
    snapshot();
    const lot = game.lot();
    G.results.push({ lotIndex: G.current, item: lot.item, mystery: lot.mystery, winnerId: teamId, price, actual: lot.item.actual, allBids: clone(G.allBids), revealed: false, coin: !!coin, tie: G.tie ? clone(G.tie) : null, style: G.lotStyle || game.styleOf(G.current), finale: !!lot.finale, lastBidRem: G.lotStyle === 'live' && G.liveBids.length ? G.liveBids[G.liveBids.length - 1].rem : null, nBids: G.lotStyle === 'live' ? G.liveBids.length : Object.values(G.bids || {}).filter(v => v > 0).length });
    G.phase = 'sold'; G.biddingOpen = false; G.timer.running = false;
    persist(); return 'sold';
  }
  function unsold() {
    if (game.resultFor(G.current)) return null;
    snapshot();
    const lot = game.lot();
    G.results.push({ lotIndex: G.current, item: lot.item, mystery: lot.mystery, winnerId: null, price: 0, actual: lot.item.actual, allBids: clone(G.allBids), revealed: true, unsold: true, style: G.lotStyle || game.styleOf(G.current), finale: !!lot.finale });
    G.phase = 'unsold'; G.biddingOpen = false; G.timer.running = false;
    persist(); return 'unsold';
  }

  game.revealValue = function () {
    if (!G || G.phase !== 'sold') return false;
    const r = game.resultFor(G.current); if (!r) return false;
    r.revealed = true; G.phase = 'revealed';
    persist(); return true;
  };

  game.next = function () {
    if (!G || !['revealed', 'unsold'].includes(G.phase)) return false;
    if (G.current >= G.lots.length - 1) { G.status = 'finished'; G.phase = 'done'; persist(); return 'finished'; }
    G.current++; G.phase = 'intro'; G.bids = {}; G.liveBids = []; G.tie = null; G.allBids = {}; G.calls = {}; G.biddingOpen = false;
    G.timer = { remaining: Number(GAA.settings.timer) || 60, running: false };
    persist(); return 'next';
  };

  game.canUndo = () => !!(G && G.undo && G.undo.length);
  game.lastUndoName = function () {
    if (!game.canUndo()) return '';
    const snap = JSON.parse(G.undo[G.undo.length - 1]);
    return GAA.tr(snap.lots[snap.current].item.name);
  };
  /** Undo the most recent completed auction and restart that lot from its presentation. */
  game.undoLast = function () {
    if (!game.canUndo()) return false;
    const stack = G.undo.slice(0, -1);
    const snap = JSON.parse(G.undo[G.undo.length - 1]);
    // hybrid: the undone lot replays in the format it was played with; host choices for later lots are kept
    const laterStyles = Array.isArray(G.styles) ? G.styles.slice() : null;
    // the lot plan (possibly edited by the host after the sale) stays; completed lots are identical in both
    if (Array.isArray(G.lots) && G.lots.length > snap.current) snap.lots = G.lots;
    if (laterStyles && Array.isArray(snap.styles)) { const old = snap.styles; snap.styles = laterStyles.map((s, k) => (k < snap.current ? old[k] || s : k === snap.current ? (snap.lotStyle || old[k] || s) : s)); }
    G = snap; G.undo = stack;
    G.status = 'playing'; G.phase = 'intro'; G.bids = {}; G.liveBids = []; G.tie = null; G.allBids = {}; G.calls = {}; G.biddingOpen = false;
    G.timer = { remaining: Number(GAA.settings.timer) || 60, running: false };
    persist(); return true;
  };

  game.setPaused = function (p) { if (G) { G.paused = p; persist(); } };

  /* ---------------- Mystery clues ---------------- */
  function centuryLabel(year) {
    const t = GAA.t;
    if (year <= 0) { const n = Math.max(1, Math.ceil((-year + 1) / 100)); return t('centuryBC', { n: GAA.ordinal(n) }); }
    const n = Math.ceil(year / 100); return t('century', { n: GAA.ordinal(n) });
  }
  function eraKey(y) { return y < 0 ? 'era_ancient' : y < 500 ? 'era_late' : y < 1500 ? 'era_medieval' : y < 1800 ? 'era_early' : 'era_modern'; }
  const round5k = v => Math.max(5000, Math.round(v / 5000) * 5000);
  game.clues = function (item, difficulty = GAA.settings.mysteryDifficulty) {
    const t = GAA.t, out = [];
    if (item.finale && item.clues) {   // the legendary finale has its own cryptic clues
      const c = (item.clues[GAA.lang] || item.clues.de || []).slice();
      if (GAA.settings.showEstimates) c.push(t('clueEstimate', { min: GAA.eur(round5k(item.estimate * 0.6)), max: GAA.eur(round5k(item.estimate * 1.7)) }));
      return c;
    }
    const country = GAA.tr(item.origin).replace(/\s*\(.*\)\s*/, '');
    if (difficulty === 'easy') {
      out.push(t('clueCategory', { v: t('cat_' + item.category) }));
      out.push(t('clueOrigin', { v: GAA.tr(item.origin) }));
      out.push(t('clueAge', { v: GAA.tr(item.age) }));
      out.push(t('clueRarity', { v: t('rar_' + item.rarity) }));
      if (GAA.settings.showEstimates) out.push(t('clueEstimate', { min: GAA.eur(round5k(item.estimate * 0.6)), max: GAA.eur(round5k(item.estimate * 1.7)) }));
    } else if (difficulty === 'hard') {
      out.push(t('clueRegion', { v: t('reg_' + item.region) }));
      out.push(t('clueEra', { v: t(eraKey(item.year)) }));
    } else {
      out.push(t('clueOrigin', { v: country }));
      out.push(t('clueCentury', { v: centuryLabel(item.year) }));
      out.push(t('clueRarity', { v: t('rar_' + item.rarity) }));
    }
    return out;
  };

  /* ---------------- End-of-game statistics ---------------- */
  game.purchases = () => G.results.filter(r => r.winnerId);
  game.highlights = function () {
    const P = game.purchases().map(r => ({ r, profit: r.actual - r.price, ratio: r.price > 0 ? r.actual / r.price : 0 }));
    const pick = (arr, f, better) => arr.reduce((best, x) => (best === null || better(f(x), f(best)) ? x : best), null);
    const st = game.standings(false);
    const bestBargain = pick(P.filter(p => p.profit > 0), p => p.ratio, (a, b) => a > b);
    const worst = pick(P.filter(p => p.profit < 0), p => p.profit, (a, b) => a < b);
    const priciest = pick(P, p => p.r.price, (a, b) => a > b);
    const biggest = pick(P.filter(p => p.profit > 0), p => p.profit, (a, b) => a > b);
    const maxCash = Math.max(...st.map(s => s.cash));
    return { bestBargain, worst, priciest, biggest, mostCash: st.filter(s => s.cash === maxCash) };
  };

  /** Football awards – all values derived from actual results. Ties list all tied teams. */
  game.awards = function () {
    const st = game.standings(false);
    const names = ids => ids.map(id => game.team(id).name).join(' & ');
    const bestBy = (list, f, higher = true) => {
      if (!list.length) return null;
      const vals = list.map(f); const target = higher ? Math.max(...vals) : Math.min(...vals);
      return { winners: list.filter((x, i) => vals[i] === target), value: target };
    };
    const P = game.purchases().map(r => ({ r, teamId: r.winnerId, profit: r.actual - r.price, ret: r.price > 0 ? (r.actual - r.price) / r.price : -Infinity }));
    const list = [];

    const k = bestBy(st, s => s.net);
    list.push({ id: 'kings', icon: 'cup', teams: k.winners.map(s => s.team.id), line: k.value >= 0 ? 'aw_kings_line' : 'aw_kings_lineLoss', vars: { amount: GAA.eur(k.value, true) } });

    const smart = bestBy(st.filter(s => s.spent > 0), s => s.roi);
    list.push(smart ? { id: 'smart', icon: 'board', teams: smart.winners.map(s => s.team.id), line: 'aw_smart_line', vars: { pct: GAA.pct(smart.value, true) } } : { id: 'smart', icon: 'board', teams: [], line: 'aw_smart_none' });

    const bidders = G.teams.map(t => ({ id: t.id, max: Math.max(0, ...G.results.map(r => (r.allBids && r.allBids[t.id]) || 0)) })).filter(x => x.max > 0);
    const risk = bestBy(bidders, x => x.max);
    list.push(risk ? { id: 'risk', icon: 'boot', teams: risk.winners.map(x => x.id), line: 'aw_risk_line', vars: { amount: GAA.eur(risk.value) } } : { id: 'risk', icon: 'boot', teams: [], line: 'aw_risk_none' });

    const broke = bestBy(st, s => s.cash, false);
    list.push({ id: 'broke', icon: 'wallet', teams: broke.winners.map(s => s.team.id), line: 'aw_broke_line', vars: { amount: GAA.eur(broke.value) } });

    const bar = bestBy(P.filter(p => p.profit > 0), p => p.profit);
    list.push(bar ? { id: 'bargain', icon: 'glove', teams: [...new Set(bar.winners.map(p => p.teamId))], items: bar.winners.map(p => p.r.item), line: 'aw_bargain_line', vars: { item: bar.winners.map(p => GAA.tr(p.r.item.name)).join(' / '), price: GAA.eur(bar.winners[0].r.price), amount: GAA.eur(bar.value, true) } } : { id: 'bargain', icon: 'glove', teams: [], line: 'aw_bargain_none' });

    const flop = bestBy(P.filter(p => p.profit < 0), p => p.profit, false);
    list.push(flop ? { id: 'flop', icon: 'redcard', teams: [...new Set(flop.winners.map(p => p.teamId))], items: flop.winners.map(p => p.r.item), line: 'aw_flop_line', vars: { item: flop.winners.map(p => GAA.tr(p.r.item.name)).join(' / '), amount: GAA.eur(-flop.value) } } : { id: 'flop', icon: 'redcard', teams: [], line: 'aw_flop_none' });

    const luck = bestBy(P.filter(p => p.profit > 0), p => p.ret);
    list.push(luck ? { id: 'lucky', icon: 'ball', teams: [...new Set(luck.winners.map(p => p.teamId))], items: luck.winners.map(p => p.r.item), line: 'aw_lucky_line', vars: { item: luck.winners.map(p => GAA.tr(p.r.item.name)).join(' / '), pct: GAA.pct(luck.value, true) } } : { id: 'lucky', icon: 'ball', teams: [], line: 'aw_lucky_none' });

    // Ceremony order: funny awards first, champions last
    const order = ['broke', 'flop', 'risk', 'lucky', 'bargain', 'smart', 'kings'];
    return order.map(id => list.find(a => a.id === id)).map(a => Object.assign(a, { teamNames: a.teams.length ? names(a.teams) : '' }));
  };

  /* ---------------- Championship ceremony: every team gets at least one award ---------------- */
  /** Per-team statistics from the real results (nothing invented). */
  game.teamStats = function () {
    const st = game.standings(false);
    return st.map(row => {
      const id = row.team.id, won = row.won;
      const items = won.map(r => ({ r, profit: r.actual - r.price, over: r.item.estimate > 0 ? r.price / r.item.estimate : null }));
      const best = items.reduce((b, x) => (!b || x.profit > b.profit ? x : b), null);
      const worst = items.reduce((b, x) => (!b || x.profit < b.profit ? x : b), null);
      const maxBid = Math.max(0, ...G.results.map(r => (r.allBids && r.allBids[id]) || 0));
      const biggestWin = items.reduce((b, x) => (!b || x.r.price > b.r.price ? x : b), null);
      const lateWins = won.filter(r => r.style === 'live' && r.lastBidRem != null && r.lastBidRem <= 10);
      const overpays = items.filter(x => x.over != null && !x.r.finale);
      return {
        team: row.team, rank: row.rank, net: row.net, portfolio: row.portfolio, cash: row.cash, spent: row.spent, value: row.value, count: won.length,
        profitSum: items.filter(x => x.profit > 0).reduce((s, x) => s + x.profit, 0), lossSum: items.filter(x => x.profit < 0).reduce((s, x) => s + x.profit, 0),
        best, worst, maxBid, biggestWin, lateWins: lateWins.length, lateItem: lateWins[0] || null,
        avgOver: overpays.length ? overpays.reduce((s, x) => s + x.over, 0) / overpays.length : null,
        mysteries: won.filter(r => r.mystery && !r.finale).length, finale: won.find(r => r.finale) || null,
        bidsPlaced: G.results.filter(r => r.allBids && r.allBids[id] > 0).length
      };
    });
  };
  /** Award plan for the ceremony. Rules: champion exclusive (joint only on a real tie), the underwear award only for the
      team that actually won the final item, each other category goes to the strongest team that has no award yet,
      every team ends with ≥ 1 award, nobody collects more than two. */
  game.ceremony = function () {
    if (!G) return null;
    const S = game.teamStats(), B = G.budget, byId = new Map(S.map(x => [x.team.id, x]));
    const count = {}; S.forEach(x => { count[x.team.id] = 0; });
    const awards = [];
    const give = (cat, teams, stat) => { teams.forEach(id => { count[id]++; }); awards.push(Object.assign({ cat, teams }, stat)); };
    const champs = S.filter(x => x.rank === 1);
    give('king', champs.map(x => x.team.id), { value: champs[0].net, portfolio: champs[0].portfolio, joint: champs.length > 1 });
    const fin = S.find(x => x.finale);
    if (fin) give('underwear', [fin.team.id], { item: fin.finale.item, price: fin.finale.price, actual: fin.finale.actual, profit: fin.finale.actual - fin.finale.price });
    // candidate categories: [cat, eligible teams sorted best-first, stat builder]
    const cats = [
      ['bargain', S.filter(x => x.best && x.best.profit > 0).sort((a, b) => b.best.profit - a.best.profit), x => ({ item: x.best.r.item, price: x.best.r.price, actual: x.best.r.actual, profit: x.best.profit })],
      ['owngoal', S.filter(x => x.worst && x.worst.profit < 0).sort((a, b) => a.worst.profit - b.worst.profit), x => ({ item: x.worst.r.item, price: x.worst.r.price, actual: x.worst.r.actual, profit: x.worst.profit })],
      ['transfer', S.filter(x => x.spent >= B * 0.35).sort((a, b) => b.spent - a.spent), x => ({ spent: x.spent, count: x.count, item: x.biggestWin && x.biggestWin.r.item, price: x.biggestWin && x.biggestWin.r.price })],
      ['risk', S.filter(x => x.maxBid > 0 && ((x.avgOver != null && x.avgOver >= 1.25) || x.maxBid >= B * 0.25)).sort((a, b) => (b.avgOver || 0) - (a.avgOver || 0) || b.maxBid - a.maxBid), x => ({ maxBid: x.maxBid, over: x.avgOver })],
      ['lastminute', S.filter(x => x.lateWins > 0).sort((a, b) => b.lateWins - a.lateWins), x => ({ late: x.lateWins, item: x.lateItem && x.lateItem.item, rem: x.lateItem && x.lateItem.lastBidRem })],
      ['savers', S.filter(x => x.cash >= B * 0.4).sort((a, b) => b.cash - a.cash), x => ({ cash: x.cash, pct: x.cash / B })],
      ['mystery', S.filter(x => x.mysteries > 0).sort((a, b) => b.mysteries - a.mysteries), x => ({ mysteries: x.mysteries })],
      ['collectors', S.filter(x => x.count >= 3).sort((a, b) => b.count - a.count), x => ({ count: x.count, value: x.value })]
    ];
    // pass 1: every category to the strongest team that has no award yet
    cats.forEach(([cat, list, stat]) => { const x = list.find(c => count[c.team.id] === 0); if (x) give(cat, [x.team.id], stat(x)); });
    // pass 2: unclaimed categories may go to the clear leader if that team has only one award so far
    const cap = S.length + 2; // keeps the ceremony compact (2–3 minutes)
    cats.forEach(([cat, list, stat]) => { if (awards.length >= cap || awards.some(a => a.cat === cat) || !list.length) return; const x = list[0]; if (count[x.team.id] < 2 && !(x.rank === 1 && cat === 'owngoal')) give(cat, [x.team.id], stat(x)); });
    // pass 3: friendly fallbacks – nobody goes home empty-handed
    const last = Math.max(...S.map(x => x.rank));
    S.filter(x => count[x.team.id] === 0).forEach(x => {
      if (x.rank === last && S.length > 1 && x.net < 0) give('courage', [x.team.id], { net: x.net, count: x.count });
      else if (x.count === 0) give('fairplay', [x.team.id], { cash: x.cash });
      else give('legends', [x.team.id], { count: x.count, value: x.value, net: x.net });
    });
    // ceremony order: from the lower table upwards, the underwear award just before the champions
    const rankOf = a => Math.min(...a.teams.map(id => byId.get(id).rank));
    const ordered = awards.filter(a => a.cat !== 'king' && a.cat !== 'underwear').sort((a, b) => rankOf(b) - rankOf(a))
      .concat(awards.filter(a => a.cat === 'underwear'), awards.filter(a => a.cat === 'king'));
    ordered.forEach((a, k) => { a.seed = k; });
    return { awards: ordered, stats: S, champions: champs.map(x => x.team.id) };
  };

  /* ---------------- Import / export ---------------- */
  game.exportAll = () => JSON.stringify({ app: 'great-antique-auction', version: 1, settings: GAA.settings, catalog: GAA.catalog, game: G }, null, 2);
  game.importAll = function (text) {
    const d = JSON.parse(text);
    if (!d || d.app !== 'great-antique-auction') throw new Error('bad file');
    if (d.type === 'catalogue' && Array.isArray(d.items)) { GAA.catalog = d.items.map(normalise); GAA.saveCatalog(); return; }
    if (d.settings) { GAA.settings = Object.assign({}, GAA.DEFAULT_SETTINGS, d.settings); GAA.saveSettings(); }
    if (Array.isArray(d.catalog)) { GAA.catalog = d.catalog; GAA.saveCatalog(); }
    if (d.game) { G = d.game; persist(); }
  };
  game.resetEverything = function () { Object.values(KEYS).forEach(k => store.del(k)); G = null; GAA.settings = Object.assign({}, GAA.DEFAULT_SETTINGS); GAA.catalog = defaultCatalog(); };
})();
