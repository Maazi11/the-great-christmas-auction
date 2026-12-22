/* =========================================================
   i18n.js – Complete German / English interface texts
   Use GAA.t('key', {var: value}). Placeholders: {name}
   ========================================================= */
(function () {
  'use strict';
  window.GAA = window.GAA || {};

  const de = {
    appTitle: 'Die große Antiquitäten-Auktion', appSub: 'Weihnachtsedition', appTag: 'Ein festlicher Abend voller Gebote, Schätze und Fehlkäufe',
    newGame: 'Neues Spiel', continueGame: 'Spiel fortsetzen', settings: 'Einstellungen', howToPlay: 'Spielanleitung', language: 'Sprache',
    fullscreen: 'Vollbild', exitFullscreen: 'Vollbild beenden', back: 'Zurück', close: 'Schließen', save: 'Speichern', cancel: 'Abbrechen', confirm: 'Bestätigen', yes: 'Ja', no: 'Nein', edit: 'Bearbeiten', remove: 'Entfernen', add: 'Hinzufügen', on: 'An', off: 'Aus',
    fictionNote: 'Alle Objektgeschichten, Herkunftsangaben und Werte der Lose sind fiktiv und dienen nur dem Spiel.',
    savedGameFrom: 'Gespeichertes Spiel: Los {n} von {total}',

    howTitle: 'So wird gespielt',
    how1: 'Jedes Team startet mit {budget}. Nacheinander kommen Antiquitäten unter den Hammer.',
    how2: 'Diskutiert jedes Objekt: Herkunft, Alter, Seltenheit, Zustand – und den Schätzwert, falls er angezeigt wird. Der wahre Wert bleibt bis zum Schluss geheim.',
    how3: 'Verdeckte Gebote: Jedes Team gibt sein Gebot geheim beim Spielleiter ab. Live-Auktion: Die Teams überbieten sich offen, bis der Hammer fällt.',
    how4: 'Nur das Höchstgebot bezahlt. Danach wird der wahre Wert enthüllt: Gewinn = wahrer Wert − Kaufpreis.',
    how5: 'Mysterium-Lose zeigen nur eine Silhouette und ein paar Hinweise – Risiko pur!',
    how6: 'Am Ende zählt: Bargeld + wahrer Wert aller gekauften Antiquitäten. Das Team mit dem höchsten Nettogewinn gewinnt – danach gibt es die Fußball-Preisverleihung.',
    howKeys: 'Tastenkürzel für den Spielleiter: Leertaste = nächster Schritt · F = Vollbild · H = Steuerleiste aus/ein · P = Pause · M = Musik · L = Tabelle',

    teamsTitle: 'Mannschaften', addTeam: 'Team hinzufügen', teamNamePh: 'Teamname, z. B. „Die Abstauber“', startAuction: 'Auktion starten',
    minTeams: 'Es werden mindestens 2 Teams benötigt.', budgetEach: 'Startkapital pro Team: {amount}', lotsInfo: '{n} Lose', mysteryInfo: 'davon {n} Mysterium-Lose',
    teamExists: 'Diesen Teamnamen gibt es schon.', nameEmpty: 'Bitte einen Teamnamen eingeben.', maxTeams: 'Maximal 10 Teams.', notEnoughItems: 'Es sind keine aktiven Antiquitäten vorhanden. Bitte in den Einstellungen welche aktivieren.',
    suggestNames: 'Namen vorschlagen', modeLine: 'Modus: {mode}',
    teamSuggestions: ['Die Abstauber', 'FC Flohmarkt', 'Real Antik', 'Borussia Trödel', 'Die Schnäppchenjäger', 'Dynamo Dachboden', 'Vintage United', 'Die Hammerharten'],

    lotOf: 'Los {n} von {total}', mysteryLot: 'Mysterium-Los', origin: 'Herkunft', age: 'Alter', rarity: 'Seltenheit', condition: 'Zustand',
    estimate: 'Schätzwert', estimateHidden: 'Schätzwert verborgen', history: 'Geschichte', fact: 'Wussten Sie schon?', whyValuable: 'Warum es wertvoll sein könnte',
    phase_intro: 'Vorstellung', phase_bidding: 'Bieten läuft', phase_closed: 'Gebote geschlossen', phase_tiebreak: 'Stechen', phase_sold: 'Zuschlag', phase_revealed: 'Enthüllt', phase_unsold: 'Nicht verkauft',
    openBidding: 'Bieten eröffnen', closeBidding: 'Bieten schließen', revealWinner: 'Höchstgebot enthüllen', revealValue: 'Wahren Wert enthüllen', revealMystery: 'Mysterium lüften',
    nextLot: 'Nächstes Los', toFinale: 'Zum großen Finale', coinToss: 'Münzwurf', startTiebreak: 'Stechen starten',
    pause: 'Pause', resume: 'Weiter', undo: 'Letzte Auktion rückgängig', menuSave: 'Speichern & Menü', standings: 'Tabelle', hideControls: 'Steuerung ausblenden', showControls: 'Steuerung',
    timerStart: 'Timer starten', timerStop: 'Timer anhalten', timerReset: 'Timer zurücksetzen', seconds: 'Sek.', timeUp: 'Zeit abgelaufen!',
    autoOn: 'Automatik', hostHint: 'Spielleiter',

    enterBid: 'Gebot · {team}', available: 'Verfügbar: {amount}', bidAmount: 'Gebot in Euro', submitBid: 'Gebot abgeben', pass: 'Passen', allIn: 'Alles setzen',
    bidReceived: 'Gebot eingegangen: {team} ✓', bidWaiting: 'wartet …', bidIn: 'Gebot abgegeben', passed: 'gepasst', clearBid: 'Gebot löschen',
    errTooHigh: 'Das Gebot übersteigt das verfügbare Budget von {amount}.', errInvalid: 'Bitte einen gültigen Betrag eingeben.', errMin: 'Das Gebot muss mindestens {amount} betragen.',
    errBelowCurrent: 'Das Gebot muss höher sein als das aktuelle Höchstgebot ({amount}).', errNotTie: 'Dieses Team ist nicht im Stechen.', errLeading: '{team} führt bereits.',
    showInput: 'Anzeigen', hideInput: 'Verbergen', privacyHint: 'Die Eingabe ist verdeckt – kein anderes Team sieht das Gebot, bevor das Bieten geschlossen wird.',
    bidsCount: '{n} von {total} Teams haben geboten', noBudget: 'Kein Budget mehr', clickTeamToBid: 'Team anklicken, um sein Gebot einzugeben', bidTip: 'Tipp: „250k“ oder „1,2m“ funktioniert auch.',
    currentBid: 'Aktuelles Höchstgebot', startingBid: 'Startgebot', leading: 'Führend: {team}', noBidsYet: 'Noch keine Gebote', increment: 'Schritt', customBid: 'Eigener Betrag',
    undoBid: 'Letztes Gebot zurücknehmen', bidLog: 'Gebotsverlauf', bidsBy: '{team} bietet {amount}', liveHint: 'Team anklicken = um den gewählten Schritt erhöhen',

    soldTo: 'Verkauft an {team}!', sold: 'VERKAUFT!', winningBid: 'Zuschlag', actualValue: 'Wahrer Wert', purchasePrice: 'Kaufpreis', profit: 'Gewinn', loss: 'Verlust', breakEven: 'Plusminus null',
    newBalance: 'Neuer Kontostand', portfolioNow: 'Portfolio-Wert jetzt', contribution: 'Anteil am Portfolio: {pct}', expertVerdict: 'Gutachten der Experten',
    unsoldTitle: 'Nicht verkauft', unsoldText: 'Niemand hat geboten. Der wahre Wert wäre gewesen:', tieTitle: 'Gleichstand!', tieText: '{teams} haben jeweils {amount} geboten.',
    tieHint: 'Stechen: Nur diese Teams dürfen erneut bieten (mindestens {amount}). Oder der Münzwurf entscheidet.', coinWinner: 'Der Münzwurf entscheidet: {team}!',
    drumroll: 'Und der wahre Wert ist …', highestBid: 'Höchstgebot', allBids: 'Alle Gebote', bidsOverview: 'Gebotsübersicht', returnPct: '{pct} Rendite',
    whatYouMissed: 'Das habt ihr verpasst!', goodBuy: 'Starker Kauf!', badBuy: 'Das tut weh!',

    rank: 'Platz', team: 'Team', cash: 'Bargeld', items: 'Objekte', portfolio: 'Portfolio', spent: 'Ausgegeben', antiquesValue: 'Wert der Antiquitäten', startBudget: 'Startkapital',
    net: 'Gewinn / Verlust', totalValue: 'Gesamtwert', revealedOnly: 'Nur bereits enthüllte Werte werden gezählt.', noItems: 'Noch nichts gekauft',

    finalTitle: 'Das große Finale', winnerIs: 'Die Auktionssieger', congrats: 'Frohe Weihnachten und herzlichen Glückwunsch!', withNet: 'mit einem Nettogewinn von {amount}', withNetLoss: 'mit dem kleinsten Verlust ({amount})',
    finalBoard: 'Abschlusstabelle', eventTitle: 'Christmas Auction Championship 2026', clubTag: 'Heute zählt nicht der stärkste Schuss. Heute zählt das beste Gebot.', clubMadeFor: 'exklusiv für Christmas United',
    subSize: 'Untertitelgröße', subSizeAuto: 'Automatisch', subSizeS: 'Klein', subSizeM: 'Mittel', subSizeL: 'Groß', subSizeXL: 'Sehr groß', subSizeCustom: 'Eigene Größe', eventTitle: 'Christmas Auction Championship 2026', clubTag: 'Heute zählt nicht der stärkste Schuss. Heute zählt das beste Gebot.', clubMadeFor: 'exklusiv für Christmas United',
    kickoffNewGame: 'Anpfiff – neues Spiel', tipNewGame: 'Teams aufstellen und los geht’s!', setupKicker: 'Die Aufstellung für heute Abend',
    tip_open: 'Anpfiff! Das Bieten beginnt.', tip_close: 'Abpfiff – keine Gebote mehr.', tip_resolve: 'Videobeweis: Wer hat gewonnen?', tip_reveal: 'Der Moment der Wahrheit – was ist der Schatz wert?', tip_next: 'Weiter zum nächsten Los.', 'tip_start-tie': 'Elfmeterschießen – äh, Stechen!',
    leagueTable: 'Die Tabelle', leagueSub: 'Spieltag {n} von {total} · nur enthüllte Werte', colPos: 'Pl.', colBuys: 'Käufe', colDiff: '+/−', moveUp: '{n} Platz/Plätze nach oben', moveDown: '{n} Platz/Plätze nach unten', moveSame: 'unverändert',
    kingTitle: 'Der Auktionskönig von Christmas United', losersMsg: 'Keine Sorge. Die nächste Transferperiode kommt bestimmt!', clubThanks: 'Frohe Weihnachten, danke für eine starke Saison – und auf ein erfolgreiches 2027!',
    commentary: 'Kommentar', splashLoading: 'Flutlicht wird eingeschaltet …', eggHare: 'Der Weihnachtshase wünscht frohe Festtage!', egg1928: 'Christmas United. Frohe Weihnachten!', teamCollections: 'Die Sammlungen der Teams', noPurchases: 'Keine Käufe', highlights: 'Highlights der Auktion', bestBargain: 'Bestes Schnäppchen', worstInvestment: 'Schlechteste Investition', mostExpensive: 'Teuerstes Objekt',
    mostCash: 'Meistes Bargeld übrig', biggestProfit: 'Größter Gewinn mit einem Objekt', noneYet: '—', historyTitle: 'Auktionsverlauf', awardsCeremony: 'Fußball-Preisverleihung',
    showFinal: 'Zur Abschlusstabelle', boughtFor: '{team} · gekauft für {price} · Wert {value}', unsoldShort: 'nicht verkauft', tiedWith: 'Gleichstand',

    awardsTitle: 'Die Gala der Auktionsliga', awardsSub: 'Fußball-Preisverleihung', awardOf: 'Auszeichnung {n} von {total}', revealAward: 'Gewinner enthüllen', nextAward: 'Nächste Auszeichnung',
    awardsDone: 'Das war die Gala!', andTheWinnerIs: 'Und die Auszeichnung geht an …', notAwarded: 'Nicht vergeben',
    aw_kings_name: 'Die Auktionskönige', aw_kings_title: 'Meister der Auktionsliga', aw_kings_line: 'Pokal in die Höhe! {team} hat 90 Minuten lang perfekt gespielt und holt den Titel mit einem Nettogewinn von {amount}.', aw_kings_lineLoss: 'Pokal in die Höhe! {team} hat am wenigsten verloren ({amount}) – manchmal reicht ein dreckiger 1:0-Sieg.',
    aw_smart_name: 'Die klügsten Investoren', aw_smart_title: 'Die Taktikfüchse', aw_smart_line: 'Jeder Pass ein Treffer: {pct} Rendite auf jeden ausgegebenen Euro. Der Trainer ist stolz.', aw_smart_none: 'Kein Team hat etwas gekauft – die Taktiktafel blieb leer.',
    aw_risk_name: 'Die größten Risikospieler', aw_risk_title: 'Goldener Schuh für Fernschüsse', aw_risk_line: 'Abgezogen aus 40 Metern: ein einzelnes Gebot von {amount}. Pure Courage!', aw_risk_none: 'Niemand hat geboten – keiner wollte schießen.',
    aw_broke_name: 'Das pleite Team', aw_broke_title: 'Die leere Mannschaftskasse', aw_broke_line: 'Nur noch {amount} in der Kasse – die nächste Runde Glühwein geht nicht auf sie.',
    aw_bargain_name: 'Die Schnäppchenjäger', aw_bargain_title: 'Parade des Abends', aw_bargain_line: '„{item}“ für {price} geschnappt – ein Gewinn von {amount}. Was für ein Reflex!', aw_bargain_none: 'Kein einziger Gewinn – der Torwart hat heute nichts gehalten.',
    aw_flop_name: 'Der größte Reinfall', aw_flop_title: 'Rote Karte der Saison', aw_flop_line: 'Mit „{item}“ gingen {amount} verloren. Der Videobeweis ist eindeutig: Eigentor!', aw_flop_none: 'Zu null gespielt! Kein Team hat Verlust gemacht – die Rote Karte bleibt in der Tasche.',
    aw_lucky_name: 'Die Glückspilze', aw_lucky_title: 'Der glückliche Abpraller', aw_lucky_line: '{pct} Rendite mit „{item}“ – der ging vom Innenpfosten rein!', aw_lucky_none: 'Kein Glückstreffer heute – alle Bälle gingen daneben.',

    callOpen: 'Das Bieten ist eröffnet!', callStart: 'Startgebot!', callHigher: 'Höre ich mehr?', callOnce: 'Zum Ersten!', callTwice: 'Zum Zweiten!', callSold: 'Zum Dritten – VERKAUFT!', callClosed: 'Die Gebote sind versiegelt!', callNoSale: 'Kein Zuschlag!',
    auctioneer: 'Auktionator', auctioneerCalls: 'Ausrufe', script: 'Moderationstext für den Auktionator', readAloud: 'Vorlesen', stopReading: 'Stopp', unveil: 'Enthüllen',
    scriptIntro: 'Meine Damen und Herren, Los Nummer {n}: {name}! Herkunft: {origin}. Alter: {age}.', scriptOutro: 'Wer eröffnet? Ihre Gebote, bitte!',
    scriptMystery: 'Meine Damen und Herren, jetzt wird es geheimnisvoll: Los Nummer {n} ist ein Mysterium-Los! Was sich unter dem Tuch verbirgt, verraten wir erst nach dem Zuschlag. Nur so viel:',
    scriptSold: 'Verkauft an {team} für {amount}!',

    mysteryBadge: 'Mysterium', mysteryHidden: 'Identität geheim', mysteryReveal: 'Das Geheimnis wird gelüftet …', clues: 'Hinweise', mysteryRule: 'Name, Geschichte und Wert werden erst nach dem Zuschlag enthüllt.',
    clueCategory: 'Kategorie: {v}', clueOrigin: 'Herkunft: {v}', clueAge: 'Alter: {v}', clueCentury: 'Entstanden: {v}', clueEra: 'Epoche: {v}', clueRegion: 'Weltregion: {v}', clueEstimate: 'Grobe Schätzung: {min} – {max}', clueRarity: 'Seltenheit: {v}',
    century: '{n}. Jahrhundert', centuryBC: '{n}. Jahrhundert v. Chr.',
    era_ancient: 'Antike (vor Christus)', era_late: 'Römerzeit / Spätantike', era_medieval: 'Mittelalter', era_early: 'Frühe Neuzeit (1500–1800)', era_modern: '19. oder frühes 20. Jahrhundert',
    reg_europe: 'Europa', reg_mediterranean: 'Mittelmeerraum', reg_asia: 'Asien', reg_africa: 'Afrika', reg_middleeast: 'Naher und Mittlerer Osten', reg_americas: 'Amerika',
    cat_coins: 'Münzen', cat_jewellery: 'Schmuck & Amulette', cat_weapons: 'Waffen & Rüstungen', cat_timepieces: 'Uhren', cat_paintings: 'Gemälde', cat_textiles: 'Teppiche & Textilien', cat_ceramics: 'Keramik & Porzellan', cat_instruments: 'Musikinstrumente', cat_furniture: 'Möbel', cat_maps: 'Karten & Globen', cat_sculpture: 'Skulpturen', cat_books: 'Bücher & Handschriften', cat_decorative: 'Kunsthandwerk',
    rar_1: 'Häufig', rar_2: 'Gelegentlich', rar_3: 'Selten', rar_4: 'Sehr selten', rar_5: 'Einzigartig',
    con_1: 'Stark abgenutzt', con_2: 'Mäßig', con_3: 'Gut', con_4: 'Sehr gut', con_5: 'Hervorragend',

    paused: 'Pause', pausedHint: 'Kurze Glühweinpause – gleich geht’s weiter.',

    setGame: 'Spiel', setFeatures: 'Spezial-Features', setAV: 'Ton & Optik', setItems: 'Antiquitäten', setData: 'Daten',
    sBudget: 'Startkapital pro Team (€)', sRounds: 'Anzahl der Auktionsrunden (Lose)', sShowEst: 'Schätzwerte beim Bieten anzeigen', sRandom: 'Reihenfolge zufällig mischen',
    sProgression: 'Ablauf', progManual: 'Manuell (Spielleiter klickt)', progAuto: 'Automatisch (Timer steuert)', sTimer: 'Countdown-Dauer (Sekunden)', sBidStyle: 'Bietverfahren',
    leCurrent: 'Aktuelles Los', leRunning: 'Bieten läuft', leCompleted: 'Abgeschlossene Lose', leOriginal: 'Ursprüngliche Anzahl', leTotal: 'Aktuelle Gesamtzahl', leNew: 'Neue Gesamtzahl', leRemaining: 'Verbleibende Lose', leFinaleAt: 'Legendäres Finale', leMystery: 'Mysterium-Lose noch geplant', leApply: 'Änderungen übernehmen', leTimerPaused: 'Timer ist angehalten, solange dieses Fenster offen ist', lotN: 'Los {n}',
    roundsLiveHint: 'Laufendes Spiel: Los {cur} von {total}. Eine Änderung gilt sofort für dieses Spiel ({min}–{max} möglich); das Finale bleibt das letzte Los.',
    sOutro: 'Championship-Outro nach dem Finale (automatisch)', sOutroHint: 'Siegerehrung mit Auszeichnung für jedes Team, danach die Endtabelle.',
    outroStartsIn: 'Championship-Feier startet in {n} s', outroStart: 'Championship-Feier starten', replayCeremony: 'Championship-Feier abspielen', viewAwards: 'Auszeichnungen', viewStats: 'Statistiken', toMainMenu: 'Hauptmenü',
    fsAwards: 'Auszeichnungen', fsStats: 'Team-Statistiken', fsItems: 'Käufe', fsBest: 'Bester Kauf', fsWorst: 'Schlechtester Kauf', fsBiggestBid: 'Höchstes Gebot', fsUnderwear: 'Die legendäre Unterhose', fsUnderwearNone: 'Niemand hat zugeschlagen – sie bleibt im Vereinsheim.', fsNone: '–',
    finaleTitle: 'DAS LETZTE LEGENDÄRE RELIKT', finaleTitleAlt: 'THE FINAL LEGENDARY RELIC', finaleBadge: 'Legendäres Finale', finaleHint: 'Das allerletzte Los. Identität, Foto und Wert bleiben bis nach dem Zuschlag geheim.',
    finaleSoon: 'Noch {n} Lose bis zum legendären Finale', finaleNext: 'Danach: das legendäre Finale!', finaleSkip: 'Überspringen ⏭', finaleAttrs: 'Katalog-Merkmale',
    lsStep1: 'Meine Damen und Herren …', lsStep2: 'Die Vitrine wird geöffnet …', lsStep3: 'Drei Generationen Zeugwarte haben auf diesen Moment gewartet …', lsStep4: 'Es ist …',
    editLots: 'Gesamtzahl der Lose ändern', editLotsShort: 'Lose ändern', editLotsInfo: 'Aktuell: Los {cur} von {total}. Das legendäre Finale bleibt immer das letzte Los.', editLotsRange: 'Möglich: {min} – {max} Lose', editLotsApply: 'Übernehmen', editLotsDone: 'Neue Gesamtzahl: {n} Lose – das Finale ist jetzt Los {n}.', editLotsSame: 'Unverändert: {n} Lose.',
    errLotsMin: 'Mindestens {n} Lose: gespielte Lose, das laufende Los und das Finale bleiben erhalten.', errLotsMax: 'Höchstens {n} Lose – mehr unbenutzte Objekte hat der Katalog nicht.', errLotsFinaleStarted: 'Das Finale läuft bereits – die Anzahl der Lose kann nicht mehr geändert werden.',
    plusSec: '+{n} SEK.', sVoiceDe: 'Deutsche Stimme', sVoiceEn: 'Englische Stimme', sVoiceAuto: 'Automatisch (beste Stimme)', sVoiceVol: 'Lautstärke Sprecher', sVoiceTest: 'Testen', sVoiceNone: 'Keine Stimme für diese Sprache installiert', sVoiceInfo: 'Offline: Es werden die auf diesem Computer installierten Stimmen benutzt. Natürlich klingende Stimmen (z. B. Microsoft „Katja/Conrad“, „Natural“) werden automatisch bevorzugt.',
    spOpen: ['Meine Damen und Herren, Los {n} ist eröffnet!', 'Los {n}! Das Bieten ist eröffnet!', 'Und weiter geht’s mit Los {n} – bieten Sie!'],
    spOpenSealed: ['Los {n}: verdeckte Runde! Jetzt geheim bieten!'],
    spBid: ['{team} bietet {amount}!', '{amount} von {team}!', '{team} legt nach: {amount}!', '{team} erhöht auf {amount}!'],
    spSold: ['Zum Dritten – verkauft! An {team} für {amount}!', 'Verkauft! {team} sichert sich das Los für {amount}!'],
    spBigProfit: ['Was für ein Schnäppchen! {amount} Gewinn für {team}!', 'Tooor! {team} macht {amount} Gewinn!'],
    spProfit: ['Starker Kauf! {amount} Gewinn.'], spLoss: ['Das tut weh: {amount} Verlust.'],
    spBigLoss: ['Autsch! {team} verliert {amount}. Das gibt Gesprächsstoff in der Kabine!'],
    spMystery: ['Das Geheimnis wird gelüftet!'], spFinaleSoon: ['Achtung! Nach diesem Los kommt das legendäre Finale. Haltet etwas Geld zurück!'],
    spFinaleIntro: ['Meine Damen und Herren – das letzte, das legendäre Relikt! Niemand weiß, was in dieser Vitrine liegt.'],
    spFinaleReveal1: 'Meine Damen und Herren, wir öffnen jetzt die Vitrine.', spFinaleReveal2: 'Es ist … die legendäre Unterhose von Christmas United!',
    spChampion: ['Und der Auktionsmeister heißt … {team}!'],
    styleHybrid: 'Gemischte Auktion (live + verdeckt)', styleLiveShort: 'Offene Auktion', styleLiveMini: 'Offen', styleSealedMini: 'Verdeckt', notOpenedShort: 'änderbar', styleSealedShort: 'Verdeckte Gebote', styleLiveLong: 'Offene Live-Auktion', styleSealedLong: 'Verdeckte Gebotsauktion', styleHybridShort: 'Gemischte Auktion',
    hybridTitle: 'Gemischter Auktionsmodus', hybridPlan: 'Steuerung', hybridManual: 'Manuell – Spielleiter wählt vor jedem Los', hybridAuto: 'Automatische Aufteilung', hybridFirst: 'Beginnt mit', hybridSplit: 'Aufteilung', hybridSeq: 'Reihenfolge', hybridBalanced: 'Abwechselnd (gut gemischt)', hybridHalves: 'Hälfte / Hälfte (erst das eine, dann das andere)',
    hybridPreset5050: '50/50 Gemischte Auktion', hybridPresetHint: 'Setzt: Gemischt · automatisch · 50/50 · abwechselnd. Der nächste Modus bleibt jederzeit umschaltbar.', hybridPreview: 'Plan für {n} Lose: {live} × offen · {sealed} × verdeckt', hybridManualHint: 'Alle Lose starten im gewählten Modus; im Spiel schaltet ihr unten in der Steuerleiste um („Nächster Auktionsmodus“). Die Wahl gilt ab dem nächsten Los, bis ihr wieder umschaltet.',
    hybridTransition: 'Kurze Einblendung beim Moduswechsel (ca. 2,5 s, per Klick überspringbar)', hybridLiveApply: 'Im laufenden Spiel gilt eine Änderung nur für Lose, die noch nicht eröffnet wurden – Budgets, Käufe und Ergebnisse bleiben unverändert.',
    nextMode: 'Nächster Auktionsmodus', nextModeLot: 'Los {n}', curAuction: 'Aktuelle Auktion', nextAuction: 'Nächste Auktion', notOpenedYet: 'noch nicht eröffnet – Modus änderbar', modeLocked: 'Modus fest – läuft', modeSetToast: 'Los {n}: {mode}', modeLockedToast: 'Die laufende Auktion behält ihren Modus.',
    transSealedTitle: 'VERDECKTE GEBOTSRUNDE', transSealedSub: 'Alle Gebote bleiben bis zur Auflösung geheim!', transLiveTitle: 'OFFENE LIVE-AUKTION', transLiveSub: 'Jetzt wird live geboten!', transSkip: 'Klicken zum Überspringen', setupFormat: 'Bietverfahren', setupMore: 'mehr Optionen …',
    styleSealed: 'Verdeckte Gebote (geheim)', styleLive: 'Live-Auktion (offenes Überbieten)', sIncrement: 'Standard-Bietschritt bei Live-Auktion (€)', sAutoDelay: 'Pause zwischen automatischen Schritten (Sekunden)',
    sAuctioneer: 'Auktionator-Modus', sAuctioneerHint: 'Große Bühnenansicht, Moderationstext, Ausrufe wie „Zum Ersten, zum Zweiten …“ und dramatischer Zuschlag.',
    sAutoCalls: 'Ausrufe automatisch zum Countdown', sVoice: 'Sprachausgabe für Ausrufe (Browserstimme)',
    sMystery: 'Mysterium-Lose', sMysteryHint: 'Objekte werden nur als Silhouette mit wenigen Hinweisen versteigert.', sMysteryCount: 'Anzahl der Mysterium-Lose', sMysteryDiff: 'Schwierigkeit der Hinweise',
    diffEasy: 'Leicht (Kategorie, Herkunft, Alter, grobe Schätzung)', diffMedium: 'Mittel (Herkunftsland und Jahrhundert)', diffHard: 'Schwer (nur Weltregion und Epoche)', sMysteryItems: 'Diese Antiquitäten können Mysterium-Lose werden:',
    sAwards: 'Fußball-Preisverleihung am Ende', sAwardsHint: 'Sieben Auszeichnungen mit Pokalen, Stadionlicht und Konfetti – berechnet aus den echten Spielergebnissen.',
    sSfx: 'Soundeffekte', sMusic: 'Weihnachtliche Hintergrundmusik', sVolume: 'Lautstärke', sAnim: 'Animationsstärke', animOff: 'Aus', animLow: 'Dezent', animHigh: 'Volle Festbeleuchtung', sSnow: 'Schneefall', sLights: 'Lichterkette',
    liveApply: 'Startkapital und Mysterium-Lose gelten ab dem nächsten neuen Spiel. Die Anzahl der Lose könnt ihr auch im laufenden Spiel ändern (🔢 in der Steuerleiste oder hier).',
    itemsTitle: 'Katalog der Antiquitäten', addItem: 'Neue Antiquität', activeItems: '{n} aktiv', inGame: 'Im Spiel', mysteryOk: 'Mysterium möglich', resetCatalog: 'Standardkatalog wiederherstellen',
    editItem: 'Antiquität bearbeiten', nameDe: 'Name (Deutsch)', nameEn: 'Name (Englisch)', originDe: 'Herkunft (Deutsch)', originEn: 'Herkunft (Englisch)', ageDe: 'Alter (Deutsch)', ageEn: 'Alter (Englisch)',
    yearField: 'Jahr (Zahl, negativ = v. Chr.)', regionField: 'Weltregion', categoryField: 'Kategorie', rarityField: 'Seltenheit', conditionField: 'Zustand', estimateField: 'Schätzwert (€)', actualField: 'Wahrer, geheimer Wert (€)',
    descDe: 'Warum wertvoll? (Deutsch)', descEn: 'Warum wertvoll? (Englisch)', historyDe: 'Geschichte (Deutsch)', historyEn: 'Geschichte (Englisch)', factDe: 'Wissenswertes (Deutsch)', factEn: 'Wissenswertes (Englisch)',
    verdictDe: 'Gutachten bei der Enthüllung (Deutsch)', verdictEn: 'Gutachten bei der Enthüllung (Englisch)', imageField: 'Bild', uploadImage: 'Bild hochladen', removeImage: 'Eigenes Bild entfernen', builtinArt: 'Eingebaute Illustration',
    secretWarn: 'Achtung: Der wahre Wert ist hier sichtbar – Bildschirm nicht auf den Fernseher spiegeln!', itemSaved: 'Antiquität gespeichert.', itemNameRequired: 'Bitte mindestens einen Namen angeben.', valuesRequired: 'Schätzwert und wahrer Wert müssen Zahlen ≥ 0 sein.',
    exportData: 'Spiel & Katalog exportieren (JSON)', importData: 'Daten importieren (JSON)', resetAll: 'Alle Daten löschen & neu beginnen', importOk: 'Import erfolgreich.', importFail: 'Die Datei konnte nicht gelesen werden.',
    storageFull: 'Speicher voll – bitte kleinere Bilder verwenden oder eigene Bilder entfernen.', dataHint: 'Alles wird lokal in diesem Browser gespeichert – ohne Konto und ohne Internet. Ein Export dient als Sicherung.',
    confirmNewGame: 'Das laufende Spiel wird überschrieben. Wirklich ein neues Spiel beginnen?', confirmUndo: 'Die letzte Auktion („{name}“) wird komplett rückgängig gemacht und das Los neu gestartet. Fortfahren?',
    confirmResetAll: 'Wirklich ALLE Daten (Spiel, Einstellungen, Katalog) löschen?', confirmResetCatalog: 'Eigene Änderungen am Katalog gehen verloren. Standardkatalog wiederherstellen?', confirmDeleteItem: '„{name}“ wirklich löschen?', confirmRemoveTeam: 'Team „{name}“ entfernen?',
    confirmExit: 'Das Spiel wird gespeichert. Zurück zum Hauptmenü?', nothingToUndo: 'Es gibt noch keine abgeschlossene Auktion zum Rückgängigmachen.', undone: 'Auktion rückgängig gemacht.', savedOk: 'Gespeichert.',
    soundBtn: 'Soundeffekte', musicBtn: 'Musik', mysteryIncluded: 'Mysterium-Lose aktiv', auctioneerOn: 'Auktionator-Modus',
    cat_football: 'Fußball-Legenden', cat_science: 'Wissenschaftliche Instrumente', cat_religious: 'Religiöse & kulturelle Objekte', cat_silver: 'Gold- & Silberarbeiten', footballBadge: 'Fußball-Legenden', antiqueBadge: 'Antiquität',
    prov_inspired: 'Fiktives Fan-Sammlerstück · inspiriert von {legend} · nicht signiert, nicht getragen', prov_style: 'Fiktives Spielobjekt im historischen Stil',
    prov_fictional: 'Fiktives Los', prov_authentic: 'Echtes historisches Objekt (Angaben des Spielleiters)', prov_replica: 'Replik / Reproduktion',
    setCollection: 'Sammlung & Reihenfolge', setIntro: 'Intro',
    sTraditional: 'Klassische Antiquitäten', sFootball: '⚽ Fußball-Legenden & historische Fußball-Erinnerungsstücke', sFootballHint: 'Fiktive Sammlerstücke rund um Fußball-Stars und Fußballgeschichte – automatisch zwischen die klassischen Lose gemischt.',
    sFootballCount: 'Maximale Anzahl Fußball-Lose', sFootballFreq: 'Häufigkeit der Fußball-Lose', freq1: 'Nur Fußball, wo möglich', freq2: 'Jedes 2. Los (abwechselnd)', freq3: 'Etwa jedes 3. Los', freq4: 'Etwa jedes 4. Los', freq5: 'Etwa jedes 5. Los',
    sOrderMode: 'Reihenfolge der Auktion', orderMixed: 'Automatisch mischen (Fußball gleichmäßig verteilt)', orderRandom: 'Komplett zufällig', orderManual: 'Manuell festlegen',
    sLegends: 'Diese Fußball-Stücke sind im Spiel:', manualTitle: 'Manuelle Reihenfolge', manualHint: 'Mit ↑ ↓ sortieren. Gespielt werden die ersten {n} Lose (Anzahl der Runden).', manualReset: 'Mit automatischer Mischung neu befüllen', notPlayed: 'nicht gespielt',
    orderPreview: 'Vorschau der nächsten Auktion', orderPreviewHint: 'So würde die Reihenfolge jetzt aussehen (bei Zufall jedes Mal anders).', reshuffle: 'Neue Vorschau',
    sIntro: '🎬 Kino-Intro vor dem Spiel', sIntroHint: 'Ein filmisches Intro erklärt nach „Auktion starten“ Regeln, Budget, Bietverfahren und Gewinnberechnung – passend zu euren Einstellungen.',
    sIntroNarration: 'Sprecherstimme (Sprachausgabe des Browsers)', sIntroSubs: 'Untertitel', sIntroMusic: 'Intro-Musik', sIntroSkip: 'Intro darf übersprungen werden', sIntroLang: 'Sprecher-Sprache (Intro)', sIntroSubLang: 'Untertitel-Sprache (Intro)', introLangGame: 'Wie Spielsprache',
    introPreview: '▶ Intro jetzt ansehen', introReplay: 'Intro', introVoiceHint: 'Die Stimme kommt aus Windows/Edge/Chrome. Fehlt eine deutsche Stimme, laufen Untertitel im passenden Tempo.',
    sImageQuality: 'Bildqualität', imgPhoto: 'Hochauflösende Studio-Bilder', imgVector: 'Leichte Vektorgrafik (schneller)', sAutoFs: 'Beim Start automatisch in den Vollbildmodus', sPresentation: 'Präsentation',
    collectionField: 'Sammlung', colAntique: 'Klassische Antiquität', colFootball: 'Fußball-Legenden', legendField: 'Inspiriert von (Spieler)', provField: 'Herkunftsangabe',
    filterAll: 'Alle', footballCountInfo: '{n} Fußball-Lose', photoHint: 'Eigene Fotos: Datei als assets/images/photos/{id}.jpg ablegen – sie ersetzt automatisch das Studio-Bild.'
  };

  const en = {
    appTitle: 'The Great Antique Auction', appSub: 'Christmas Edition', appTag: 'A festive evening of bids, treasures and terrible purchases',
    newGame: 'New game', continueGame: 'Continue game', settings: 'Settings', howToPlay: 'How to play', language: 'Language',
    fullscreen: 'Full screen', exitFullscreen: 'Exit full screen', back: 'Back', close: 'Close', save: 'Save', cancel: 'Cancel', confirm: 'Confirm', yes: 'Yes', no: 'No', edit: 'Edit', remove: 'Remove', add: 'Add', on: 'On', off: 'Off',
    fictionNote: 'All lot stories, provenance details and valuations are fictional and for entertainment only.',
    savedGameFrom: 'Saved game: lot {n} of {total}',

    howTitle: 'How to play',
    how1: 'Every team starts with {budget}. Antiques go under the hammer one at a time.',
    how2: 'Discuss each object: origin, age, rarity, condition – and the estimate, if shown. The actual value stays secret until the very end.',
    how3: 'Sealed bids: each team secretly gives its bid to the host. Live auction: teams outbid each other openly until the hammer falls.',
    how4: 'Only the highest bidder pays. Then the actual value is revealed: profit = actual value − purchase price.',
    how5: 'Mystery lots show only a silhouette and a few clues – pure risk!',
    how6: 'What counts at the end: cash + actual value of all purchased antiques. The team with the highest net profit wins – followed by the football awards ceremony.',
    howKeys: 'Host shortcuts: Space = next step · F = full screen · H = hide/show control bar · P = pause · M = music · L = standings',

    teamsTitle: 'Teams', addTeam: 'Add team', teamNamePh: "Team name, e.g. 'The Dust Collectors'", startAuction: 'Start the auction',
    minTeams: 'You need at least 2 teams.', budgetEach: 'Starting budget per team: {amount}', lotsInfo: '{n} lots', mysteryInfo: 'including {n} mystery lots',
    teamExists: 'That team name already exists.', nameEmpty: 'Please enter a team name.', maxTeams: 'Maximum of 10 teams.', notEnoughItems: 'There are no active antiques. Please enable some in the settings.',
    suggestNames: 'Suggest names', modeLine: 'Mode: {mode}',
    teamSuggestions: ['The Dust Collectors', 'Flea Market FC', 'Real Antique', 'Bargain Bayern', 'The Treasure Hunters', 'Dynamo Attic', 'Vintage United', 'Hammer Time'],

    lotOf: 'Lot {n} of {total}', mysteryLot: 'Mystery Lot', origin: 'Origin', age: 'Age', rarity: 'Rarity', condition: 'Condition',
    estimate: 'Estimate', estimateHidden: 'Estimate hidden', history: 'History', fact: 'Did you know?', whyValuable: 'Why it might be valuable',
    phase_intro: 'Presentation', phase_bidding: 'Bidding open', phase_closed: 'Bidding closed', phase_tiebreak: 'Tiebreaker', phase_sold: 'Sold', phase_revealed: 'Revealed', phase_unsold: 'Unsold',
    openBidding: 'Open bidding', closeBidding: 'Close bidding', revealWinner: 'Reveal highest bid', revealValue: 'Reveal actual value', revealMystery: 'Reveal the mystery',
    nextLot: 'Next lot', toFinale: 'To the grand finale', coinToss: 'Coin toss', startTiebreak: 'Start tiebreaker',
    pause: 'Pause', resume: 'Resume', undo: 'Undo last auction', menuSave: 'Save & menu', standings: 'Standings', hideControls: 'Hide controls', showControls: 'Controls',
    timerStart: 'Start timer', timerStop: 'Stop timer', timerReset: 'Reset timer', seconds: 'sec', timeUp: "Time's up!",
    autoOn: 'Auto', hostHint: 'Host',

    enterBid: 'Bid · {team}', available: 'Available: {amount}', bidAmount: 'Bid in euros', submitBid: 'Submit bid', pass: 'Pass', allIn: 'All in',
    bidReceived: 'Bid received: {team} ✓', bidWaiting: 'waiting …', bidIn: 'Bid submitted', passed: 'passed', clearBid: 'Clear bid',
    errTooHigh: 'This bid exceeds the available budget of {amount}.', errInvalid: 'Please enter a valid amount.', errMin: 'The bid must be at least {amount}.',
    errBelowCurrent: 'The bid must be higher than the current highest bid ({amount}).', errNotTie: 'This team is not in the tiebreaker.', errLeading: '{team} is already leading.',
    showInput: 'Show', hideInput: 'Hide', privacyHint: 'Input is masked – no other team can see this bid before bidding closes.',
    bidsCount: '{n} of {total} teams have bid', noBudget: 'No budget left', clickTeamToBid: "Click a team to enter its bid", bidTip: "Tip: '250k' or '1.2m' works too.",
    currentBid: 'Current highest bid', startingBid: 'Starting bid', leading: 'Leading: {team}', noBidsYet: 'No bids yet', increment: 'Step', customBid: 'Custom amount',
    undoBid: 'Withdraw last bid', bidLog: 'Bid history', bidsBy: '{team} bids {amount}', liveHint: 'Click a team = raise by the selected step',

    soldTo: 'Sold to {team}!', sold: 'SOLD!', winningBid: 'Winning bid', actualValue: 'Actual value', purchasePrice: 'Purchase price', profit: 'Profit', loss: 'Loss', breakEven: 'Break-even',
    newBalance: 'New balance', portfolioNow: 'Portfolio value now', contribution: 'Share of portfolio: {pct}', expertVerdict: "Experts' verdict",
    unsoldTitle: 'Unsold', unsoldText: 'Nobody placed a bid. Its actual value would have been:', tieTitle: "It's a tie!", tieText: '{teams} each bid {amount}.',
    tieHint: 'Tiebreaker: only these teams may bid again (at least {amount}). Or let a coin toss decide.', coinWinner: 'The coin toss decides: {team}!',
    drumroll: 'And the actual value is …', highestBid: 'Highest bid', allBids: 'All bids', bidsOverview: 'Bid overview', returnPct: '{pct} return',
    whatYouMissed: 'Look what you missed!', goodBuy: 'Great buy!', badBuy: 'That hurts!',

    rank: 'Rank', team: 'Team', cash: 'Cash', items: 'Items', portfolio: 'Portfolio', spent: 'Spent', antiquesValue: 'Antiques value', startBudget: 'Starting budget',
    net: 'Profit / loss', totalValue: 'Total value', revealedOnly: 'Only values already revealed are counted.', noItems: 'Nothing bought yet',

    finalTitle: 'The Grand Finale', winnerIs: 'The auction champions', congrats: 'Merry Christmas and congratulations!', withNet: 'with a net profit of {amount}', withNetLoss: 'with the smallest loss ({amount})',
    finalBoard: 'Final standings', eventTitle: 'Christmas Auction Championship 2026', clubTag: 'Tonight it’s not the hardest shot that counts. It’s the best bid.', clubMadeFor: 'made exclusively for Christmas United',
    subSize: 'Subtitle size', subSizeAuto: 'Automatic', subSizeS: 'Small', subSizeM: 'Medium', subSizeL: 'Large', subSizeXL: 'Extra large', subSizeCustom: 'Custom size', eventTitle: 'Christmas Auction Championship 2026', clubTag: 'Tonight it’s not the hardest shot that counts. It’s the best bid.', clubMadeFor: 'made exclusively for Christmas United',
    kickoffNewGame: 'Kick-off – new game', tipNewGame: 'Pick your teams and off we go!', setupKicker: 'Tonight’s line-up',
    tip_open: 'Kick-off! Bidding starts.', tip_close: 'Final whistle – no more bids.', tip_resolve: 'VAR review: who won?', tip_reveal: 'Moment of truth – what is the treasure worth?', tip_next: 'On to the next lot.', 'tip_start-tie': 'Penalty shoot-out – er, tiebreaker!',
    leagueTable: 'League table', leagueSub: 'Matchday {n} of {total} · revealed values only', colPos: 'Pos', colBuys: 'Buys', colDiff: '+/−', moveUp: 'up {n}', moveDown: 'down {n}', moveSame: 'no change',
    kingTitle: 'The Auction King of Christmas United', losersMsg: 'Don’t worry. The next transfer window is just around the corner!', clubThanks: 'Merry Christmas, thanks for a great season – here’s to a successful 2027!',
    commentary: 'Commentary', splashLoading: 'Switching on the floodlights …', eggHare: 'The Christmas hare wishes you happy holidays!', egg1928: 'Christmas United. Merry Christmas!', teamCollections: 'Team collections', noPurchases: 'No purchases', highlights: 'Auction highlights', bestBargain: 'Best bargain', worstInvestment: 'Worst investment', mostExpensive: 'Most expensive antique',
    mostCash: 'Highest remaining cash', biggestProfit: 'Biggest profit on a single item', noneYet: '—', historyTitle: 'Auction history', awardsCeremony: 'Football awards ceremony',
    showFinal: 'To the final standings', boughtFor: '{team} · bought for {price} · worth {value}', unsoldShort: 'unsold', tiedWith: 'tie',

    awardsTitle: 'The Auction League Gala', awardsSub: 'Football awards ceremony', awardOf: 'Award {n} of {total}', revealAward: 'Reveal the winner', nextAward: 'Next award',
    awardsDone: "That's a wrap!", andTheWinnerIs: 'And the award goes to …', notAwarded: 'Not awarded',
    aw_kings_name: 'The Auction Kings', aw_kings_title: 'Champions of the Auction League', aw_kings_line: 'Lift that cup! {team} played a perfect 90 minutes and took the title with a net profit of {amount}.', aw_kings_lineLoss: 'Lift that cup! {team} lost the least ({amount}) – sometimes an ugly 1–0 is enough.',
    aw_smart_name: 'The Smartest Investors', aw_smart_title: 'The Tactical Masterminds', aw_smart_line: 'Every pass found its target: a {pct} return on every euro spent. The manager is proud.', aw_smart_none: 'No team bought anything – the tactics board stayed empty.',
    aw_risk_name: 'The Biggest Risk Takers', aw_risk_title: 'Golden Boot for Long Shots', aw_risk_line: 'A shot from 40 yards: a single bid of {amount}. Pure courage!', aw_risk_none: 'Nobody bid at all – no one dared to shoot.',
    aw_broke_name: 'The Broke Team', aw_broke_title: 'The Empty Team Kitty', aw_broke_line: 'Only {amount} left in the kitty – the next round of mulled wine is not on them.',
    aw_bargain_name: 'The Bargain Hunters', aw_bargain_title: 'Save of the Night', aw_bargain_line: "Grabbed '{item}' for {price} – a profit of {amount}. What reflexes!", aw_bargain_none: "Not a single profit – the keeper didn't save anything tonight.",
    aw_flop_name: 'The Biggest Flop', aw_flop_title: 'Red Card of the Season', aw_flop_line: "'{item}' lost them {amount}. VAR has checked it: definitely an own goal!", aw_flop_none: 'Clean sheet! No team made a loss – the red card stays in the pocket.',
    aw_lucky_name: 'The Lucky Buyers', aw_lucky_title: 'The Lucky Bounce', aw_lucky_line: "A {pct} return on '{item}' – it went in off the post!", aw_lucky_none: 'No lucky strikes tonight – every shot went wide.',

    callOpen: 'Bidding is open!', callStart: 'Starting bid!', callHigher: 'Any higher offers?', callOnce: 'Going once!', callTwice: 'Going twice!', callSold: 'SOLD!', callClosed: 'The bids are sealed!', callNoSale: 'No sale!',
    auctioneer: 'Auctioneer', auctioneerCalls: 'Calls', script: "Auctioneer's script", readAloud: 'Read aloud', stopReading: 'Stop', unveil: 'Unveil',
    scriptIntro: 'Ladies and gentlemen, lot number {n}: {name}! Origin: {origin}. Age: {age}.', scriptOutro: 'Who will open? Your bids, please!',
    scriptMystery: "Ladies and gentlemen, things are getting mysterious: lot number {n} is a mystery lot! What's under the cloth will only be revealed after the hammer falls. All we can tell you is this:",
    scriptSold: 'Sold to {team} for {amount}!',

    mysteryBadge: 'Mystery', mysteryHidden: 'Identity secret', mysteryReveal: 'The mystery is revealed …', clues: 'Clues', mysteryRule: 'Name, story and value are revealed only after the hammer falls.',
    clueCategory: 'Category: {v}', clueOrigin: 'Origin: {v}', clueAge: 'Age: {v}', clueCentury: 'Made in the {v}', clueEra: 'Era: {v}', clueRegion: 'World region: {v}', clueEstimate: 'Rough estimate: {min} – {max}', clueRarity: 'Rarity: {v}',
    century: '{n} century', centuryBC: '{n} century BC',
    era_ancient: 'Antiquity (BC)', era_late: 'Roman era / late antiquity', era_medieval: 'Middle Ages', era_early: 'Early modern period (1500–1800)', era_modern: '19th or early 20th century',
    reg_europe: 'Europe', reg_mediterranean: 'Mediterranean', reg_asia: 'Asia', reg_africa: 'Africa', reg_middleeast: 'Middle East', reg_americas: 'The Americas',
    cat_coins: 'Coins', cat_jewellery: 'Jewellery & amulets', cat_weapons: 'Arms & armour', cat_timepieces: 'Clocks & watches', cat_paintings: 'Paintings', cat_textiles: 'Carpets & textiles', cat_ceramics: 'Ceramics & porcelain', cat_instruments: 'Musical instruments', cat_furniture: 'Furniture', cat_maps: 'Maps & globes', cat_sculpture: 'Sculpture', cat_books: 'Books & manuscripts', cat_decorative: 'Decorative arts',
    rar_1: 'Common', rar_2: 'Uncommon', rar_3: 'Rare', rar_4: 'Very rare', rar_5: 'Unique',
    con_1: 'Heavily worn', con_2: 'Fair', con_3: 'Good', con_4: 'Very good', con_5: 'Excellent',

    paused: 'Paused', pausedHint: 'A quick mulled-wine break – back in a moment.',

    setGame: 'Game', setFeatures: 'Special features', setAV: 'Sound & visuals', setItems: 'Antiques', setData: 'Data',
    sBudget: 'Starting budget per team (€)', sRounds: 'Number of auction rounds (lots)', sShowEst: 'Show estimates during bidding', sRandom: 'Randomise the auction order',
    sProgression: 'Progression', progManual: 'Manual (host clicks)', progAuto: 'Automatic (timer-driven)', sTimer: 'Countdown duration (seconds)', sBidStyle: 'Bidding style',
    leCurrent: 'Current lot', leRunning: 'bidding open', leCompleted: 'Completed lots', leOriginal: 'Original lot limit', leTotal: 'Current total', leNew: 'New total', leRemaining: 'Remaining lots', leFinaleAt: 'Legendary finale', leMystery: 'Mystery lots still planned', leApply: 'Apply changes', leTimerPaused: 'the timer is paused while this window is open', lotN: 'Lot {n}',
    roundsLiveHint: 'Running game: lot {cur} of {total}. A change applies to this game immediately ({min}–{max} possible); the finale stays the last lot.',
    sOutro: 'Championship outro after the finale (automatic)', sOutroHint: 'Award ceremony with an award for every team, then the final standings.',
    outroStartsIn: 'Championship celebration starts in {n} s', outroStart: 'Start the championship celebration', replayCeremony: 'Replay championship ceremony', viewAwards: 'View awards', viewStats: 'View final statistics', toMainMenu: 'Main menu',
    fsAwards: 'Awards', fsStats: 'Team statistics', fsItems: 'Purchases', fsBest: 'Best purchase', fsWorst: 'Worst purchase', fsBiggestBid: 'Highest bid', fsUnderwear: 'The legendary underwear', fsUnderwearNone: 'Nobody bought it – it stays in the clubhouse.', fsNone: '–',
    finaleTitle: 'THE FINAL LEGENDARY RELIC', finaleTitleAlt: 'DAS LETZTE LEGENDÄRE RELIKT', finaleBadge: 'Legendary finale', finaleHint: 'The very last lot. Identity, photo and value stay secret until after the hammer.',
    finaleSoon: '{n} lots until the legendary finale', finaleNext: 'Next up: the legendary finale!', finaleSkip: 'Skip ⏭', finaleAttrs: 'Catalogue attributes',
    lsStep1: 'Ladies and gentlemen …', lsStep2: 'The display case is being opened …', lsStep3: 'Three generations of kit managers have waited for this moment …', lsStep4: 'It is …',
    editLots: 'Change total lots', editLotsShort: 'Change lots', editLotsInfo: 'Now: lot {cur} of {total}. The legendary finale always stays the last lot.', editLotsRange: 'Possible: {min} – {max} lots', editLotsApply: 'Apply', editLotsDone: 'New total: {n} lots – the finale is now lot {n}.', editLotsSame: 'Unchanged: {n} lots.',
    errLotsMin: 'At least {n} lots: played lots, the running lot and the finale are kept.', errLotsMax: 'At most {n} lots – the catalogue has no more unused items.', errLotsFinaleStarted: 'The finale has already started – the number of lots can no longer be changed.',
    plusSec: '+{n} SEC', sVoiceDe: 'German voice', sVoiceEn: 'English voice', sVoiceAuto: 'Automatic (best voice)', sVoiceVol: 'Announcer volume', sVoiceTest: 'Test', sVoiceNone: 'No voice installed for this language', sVoiceInfo: 'Offline: uses the voices installed on this computer. Natural-sounding voices (e.g. Microsoft “Ryan/Sonia”, “Natural”) are preferred automatically.',
    spOpen: ['Ladies and gentlemen, lot {n} is open!', 'Lot {n}! Bidding is open!', 'On to lot {n} – make your bids!'],
    spOpenSealed: ['Lot {n}: a sealed round! Place your secret bids now!'],
    spBid: ['{team} bids {amount}!', '{amount} from {team}!', '{team} goes to {amount}!', '{team} raises to {amount}!'],
    spSold: ['Going, going, gone! Sold to {team} for {amount}!', 'Sold! {team} takes it for {amount}!'],
    spBigProfit: ['What a bargain! {amount} profit for {team}!', 'Goal! {team} makes {amount} profit!'],
    spProfit: ['Great buy! {amount} profit.'], spLoss: ['That hurts: {amount} loss.'],
    spBigLoss: ['Ouch! {team} loses {amount}. The dressing room will be talking about this one!'],
    spMystery: ['The mystery is revealed!'], spFinaleSoon: ['Attention! After this lot comes the legendary finale. Keep some money back!'],
    spFinaleIntro: ['Ladies and gentlemen – the final, the legendary relic! Nobody knows what lies inside this display case.'],
    spFinaleReveal1: 'Ladies and gentlemen, we are now opening the display case.', spFinaleReveal2: 'It is … the legendary underwear of Christmas United!',
    spChampion: ['And the auction champion is … {team}!'],
    styleHybrid: 'Hybrid auction (live + sealed)', styleLiveShort: 'Open live', styleLiveMini: 'Open', styleSealedMini: 'Sealed', notOpenedShort: 'can change', styleSealedShort: 'Sealed bid', styleLiveLong: 'Open Live Auction', styleSealedLong: 'Sealed Bid Auction', styleHybridShort: 'Hybrid Auction',
    hybridTitle: 'Hybrid auction mode', hybridPlan: 'Control', hybridManual: 'Manual – host picks before each lot', hybridAuto: 'Automatic split', hybridFirst: 'Starts with', hybridSplit: 'Split', hybridSeq: 'Sequence', hybridBalanced: 'Balanced mix (alternating)', hybridHalves: 'Half & half (one format, then the other)',
    hybridPreset5050: '50/50 Hybrid Game', hybridPresetHint: 'Sets: hybrid · automatic · 50/50 · balanced mix. The next mode can still be switched at any time.', hybridPreview: 'Plan for {n} lots: {live} × open · {sealed} × sealed', hybridManualHint: 'All lots start in the chosen format; during the game switch it in the host bar (“Next auction mode”). The choice applies from the next lot until you switch again.',
    hybridTransition: 'Short title card when the format changes (approx. 2.5 s, click to skip)', hybridLiveApply: 'During a running game a change only affects lots that have not opened yet – budgets, purchases and results stay unchanged.',
    nextMode: 'Next auction mode', nextModeLot: 'Lot {n}', curAuction: 'Current auction', nextAuction: 'Next auction', notOpenedYet: 'not opened yet – mode can change', modeLocked: 'mode locked – running', modeSetToast: 'Lot {n}: {mode}', modeLockedToast: 'The running auction keeps its format.',
    transSealedTitle: 'SEALED BID ROUND', transSealedSub: 'All bids stay secret until the reveal!', transLiveTitle: 'OPEN LIVE AUCTION', transLiveSub: 'Live bidding starts now!', transSkip: 'Click to skip', setupFormat: 'Bidding format', setupMore: 'more options …',
    styleSealed: 'Sealed bids (secret)', styleLive: 'Live auction (open outbidding)', sIncrement: 'Default bid step for live auctions (€)', sAutoDelay: 'Pause between automatic steps (seconds)',
    sAuctioneer: 'Auctioneer mode', sAuctioneerHint: "Big stage view, auctioneer's script, calls like 'Going once, going twice …' and a dramatic hammer moment.",
    sAutoCalls: 'Make calls automatically with the countdown', sVoice: 'Spoken calls (browser voice)',
    sMystery: 'Mystery lots', sMysteryHint: 'Objects are auctioned as a silhouette with only a few clues.', sMysteryCount: 'Number of mystery lots', sMysteryDiff: 'Clue difficulty',
    diffEasy: 'Easy (category, origin, age, rough estimate)', diffMedium: 'Medium (country and century)', diffHard: 'Hard (world region and era only)', sMysteryItems: 'These antiques may become mystery lots:',
    sAwards: 'Football awards ceremony at the end', sAwardsHint: 'Seven awards with trophies, stadium lights and confetti – calculated from the real game results.',
    sSfx: 'Sound effects', sMusic: 'Christmas background music', sVolume: 'Volume', sAnim: 'Animation intensity', animOff: 'Off', animLow: 'Subtle', animHigh: 'Full festive lights', sSnow: 'Snowfall', sLights: 'Fairy lights',
    liveApply: 'Budget and mystery lots apply from the next new game. The number of lots can also be changed in a running game (🔢 in the host bar or here).',
    itemsTitle: 'Antiques catalogue', addItem: 'New antique', activeItems: '{n} active', inGame: 'In game', mysteryOk: 'Mystery eligible', resetCatalog: 'Restore default catalogue',
    editItem: 'Edit antique', nameDe: 'Name (German)', nameEn: 'Name (English)', originDe: 'Origin (German)', originEn: 'Origin (English)', ageDe: 'Age (German)', ageEn: 'Age (English)',
    yearField: 'Year (number, negative = BC)', regionField: 'World region', categoryField: 'Category', rarityField: 'Rarity', conditionField: 'Condition', estimateField: 'Estimate (€)', actualField: 'Actual secret value (€)',
    descDe: 'Why valuable? (German)', descEn: 'Why valuable? (English)', historyDe: 'History (German)', historyEn: 'History (English)', factDe: 'Fun fact (German)', factEn: 'Fun fact (English)',
    verdictDe: 'Verdict at the reveal (German)', verdictEn: 'Verdict at the reveal (English)', imageField: 'Image', uploadImage: 'Upload image', removeImage: 'Remove custom image', builtinArt: 'Built-in illustration',
    secretWarn: "Careful: the actual value is visible here – don't mirror this screen to the TV!", itemSaved: 'Antique saved.', itemNameRequired: 'Please enter at least one name.', valuesRequired: 'Estimate and actual value must be numbers ≥ 0.',
    exportData: 'Export game & catalogue (JSON)', importData: 'Import data (JSON)', resetAll: 'Delete all data & start fresh', importOk: 'Import successful.', importFail: 'The file could not be read.',
    storageFull: 'Storage is full – please use smaller images or remove custom images.', dataHint: 'Everything is stored locally in this browser – no account, no internet needed. An export works as a backup.',
    confirmNewGame: 'The current game will be overwritten. Really start a new game?', confirmUndo: "The last auction ('{name}') will be completely undone and the lot restarted. Continue?",
    confirmResetAll: 'Really delete ALL data (game, settings, catalogue)?', confirmResetCatalog: 'Your catalogue changes will be lost. Restore the default catalogue?', confirmDeleteItem: "Really delete '{name}'?", confirmRemoveTeam: "Remove team '{name}'?",
    confirmExit: 'The game will be saved. Back to the main menu?', nothingToUndo: 'There is no completed auction to undo yet.', undone: 'Auction undone.', savedOk: 'Saved.',
    soundBtn: 'Sound effects', musicBtn: 'Music', mysteryIncluded: 'Mystery lots on', auctioneerOn: 'Auctioneer mode',
    cat_football: 'Football Legends', cat_science: 'Scientific instruments', cat_religious: 'Religious & cultural artefacts', cat_silver: 'Gold & silver', footballBadge: 'Football Legends', antiqueBadge: 'Antique',
    prov_inspired: 'Fictional fan collectible · inspired by {legend} · not signed, not match-worn', prov_style: 'Fictional game object in historical style',
    prov_fictional: 'Fictional lot', prov_authentic: 'Authentic historical item (per host)', prov_replica: 'Replica / reproduction',
    setCollection: 'Collection & order', setIntro: 'Intro',
    sTraditional: 'Traditional antiques', sFootball: '⚽ Football Legends & historic football memorabilia', sFootballHint: 'Fictional collectibles celebrating football stars and football history – automatically mixed between the traditional lots.',
    sFootballCount: 'Maximum number of football lots', sFootballFreq: 'Frequency of football lots', freq1: 'Football only, where possible', freq2: 'Every 2nd lot (alternating)', freq3: 'About every 3rd lot', freq4: 'About every 4th lot', freq5: 'About every 5th lot',
    sOrderMode: 'Auction order', orderMixed: 'Mix automatically (football spread evenly)', orderRandom: 'Completely random', orderManual: 'Arrange manually',
    sLegends: 'These football pieces are in the game:', manualTitle: 'Manual order', manualHint: 'Sort with ↑ ↓. The first {n} lots are played (number of rounds).', manualReset: 'Refill with the automatic mix', notPlayed: 'not played',
    orderPreview: 'Preview of the next auction', orderPreviewHint: 'This is what the order would look like now (different each time when random).', reshuffle: 'New preview',
    sIntro: '🎬 Cinematic intro before the game', sIntroHint: 'After “Start the auction”, a cinematic intro explains the rules, budget, bidding formats and scoring – matching your settings.',
    sIntroNarration: 'Narrator voice (browser text-to-speech)', sIntroSubs: 'Subtitles', sIntroMusic: 'Intro music', sIntroSkip: 'Intro may be skipped', sIntroLang: 'Intro narration language', sIntroSubLang: 'Intro subtitle language', introLangGame: 'Same as game',
    introPreview: '▶ Watch the intro now', introReplay: 'Intro', introVoiceHint: 'The voice comes from Windows/Edge/Chrome. If no German voice is installed, subtitles run at a matching pace.',
    sImageQuality: 'Image quality', imgPhoto: 'High-resolution studio images', imgVector: 'Lightweight vector art (faster)', sAutoFs: 'Switch to full screen automatically at the start', sPresentation: 'Presentation',
    collectionField: 'Collection', colAntique: 'Traditional antique', colFootball: 'Football Legends', legendField: 'Inspired by (player)', provField: 'Provenance label',
    filterAll: 'All', footballCountInfo: '{n} football lots', photoHint: 'Own photos: save a file as assets/images/photos/{id}.jpg – it automatically replaces the studio image.'
  };

  // public edition: apply party-config.js (group name, hosts, place, year, event title)
  if (GAA.B) {
    GAA.B.txAll(de, 'de'); GAA.B.txAll(en, 'en');
    de.eventTitle = GAA.B.event.de + ' ' + GAA.B.year; en.eventTitle = GAA.B.event.en + ' ' + GAA.B.year;
    de.clubMadeFor = 'für ' + GAA.B.nameFounded; en.clubMadeFor = 'made for ' + GAA.B.nameFounded;
  }
  GAA.STRINGS = { de, en };
  GAA.lang = 'de';

  GAA.t = function (key, vars) {
    const table = GAA.STRINGS[GAA.lang] || de;
    let s = table[key];
    if (s === undefined) s = de[key];
    if (s === undefined) return key;
    if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return s;
  };

  /** Announcer phrase: picks one of several variants and fills {vars}; amounts should already be spoken words. */
  GAA.sp = function (key, vars) {
    let v = GAA.t(key); if (Array.isArray(v)) v = v[Math.floor(Math.random() * v.length)];
    return String(v).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
  };

  /** Pick the current language from a {de, en} object, with fallback. */
  GAA.tr = function (obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[GAA.lang] || obj.de || obj.en || '';
  };

  /** Euro formatting – German style for DE (1.000.000 €), Irish/English style for EN (€1,000,000). */
  GAA.eur = function (n, signed) {
    const v = Math.round(Number(n) || 0);
    const f = new Intl.NumberFormat(GAA.lang === 'de' ? 'de-DE' : 'en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, minimumFractionDigits: 0 });
    const s = f.format(Math.abs(v));
    if (signed) return (v > 0 ? '+' : v < 0 ? '−' : '±') + s;
    return v < 0 ? '−' + s : s;
  };
  GAA.pct = function (x, signed) {
    const v = Number(x) || 0;
    const f = new Intl.NumberFormat(GAA.lang === 'de' ? 'de-DE' : 'en-IE', { style: 'percent', maximumFractionDigits: 0 });
    const s = f.format(Math.abs(v));
    if (signed) return (v > 0 ? '+' : v < 0 ? '−' : '±') + s;
    return v < 0 ? '−' + s : s;
  };
  GAA.ordinal = function (n) {
    if (GAA.lang === 'de') return n + '.';
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };
})();
