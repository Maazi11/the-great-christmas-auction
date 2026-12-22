# Economy report – high-stakes fictional economy (v8.0)

> All values are **deliberately exaggerated, fictional game values** for a party game. They are **not** market prices, appraisals or statements about real objects or players.

## Design
- **Budget:** €1,000,000 per team (unchanged).
- **Estimates** (displayed), by rarity band. Within a band, items keep their old order and lean towards the lower part of the band:

  | Band | Range |
  |---|---|
  | Common antiques | €40k–€65k |
  | Uncommon | €60k–€100k |
  | Rare | €90k–€160k |
  | Very rare | €140k–€250k |
  | Football | €70k–€220k |
  | Football legends | €180k–€350k |

  The result is a minimum of **€40,000**, an average of **€135,462**, and **74%** of items between €60k and €180k.
- **Hidden values.** Each item's class follows its existing reveal verdict, so the story still fits:
  - **Bargains:** 43 items (66%), worth 2.0–2.5× the estimate (100–150 % above).
  - **Fair:** 14 items (22%), worth 0.85–1.3× the estimate. These are the "genuine, but …" pieces.
  - **Traps:** 8 items (12%), worth 0.3–0.6× the estimate. These are the proven forgeries and replicas.
- **Legendary finale:** estimate €250,000, hidden value €420,000 (1.7×). It is attractive enough to be fought over, but a team that goes all-in can still lose money, and it does not decide every game on its own.
- **Starting bids:** 20 % of the estimate, rounded to €5k. Mystery lots start at €20k and the finale at €50k. The default live step stays at €10k.

## Simulation
The simulation is a Monte-Carlo run of 600 games per row (script: `tools/economy/simulate_economy.py data/antiques.json 250000 420000 0.2`). Its assumptions:
- teams are randomly conservative, competitive or aggressive;
- formats are live (English auction) or sealed (first-price, with bid shading);
- 2 mystery lots per game, plus the finale as the last lot;
- teams know that a legendary finale is coming and keep about 20 % of their budget for it. The game encourages this: lots show "N lots until the legendary finale", and the announcer warns one lot before.

| Teams | Lots | Budget spent (avg, p10–p90) | Teams below 10 % before the finale | Lots per team | Unsold lots | Finale contested (≥ 2 teams with ≥ €150k) | Net result per team (avg, min–max) | Teams finishing in the red |
|---|---|---|---|---|---|---|---|---|
| 2 | 10 | 75.6% [  53..  94] | 14.8% | 5.0 | 0.0% | 83.0% | 572k [ -410k..  1765k] | 5.0% |
| 2 | 12 | 82.8% [  65..  96] | 27.3% | 6.0 | 0.0% | 49.2% | 750k [ -319k..  2380k] | 2.7% |
| 2 | 15 | 89.7% [  80..  98] | 62.0% | 7.4 | 0.8% | 13.8% | 1023k [ -124k..  2971k] | 0.3% |
| 2 | 20 | 94.4% [  91..  97] | 92.1% | 9.0 | 10.0% | 0.3% | 1239k [ -100k..  3785k] | 0.1% |
| 3 | 10 | 63.2% [  35..  82] | 2.0% | 3.3 | 0.0% | 100.0% | 242k [ -412k..  1255k] | 14.3% |
| 3 | 12 | 70.7% [  44..  86] | 5.9% | 4.0 | 0.0% | 99.8% | 351k [ -460k..  1877k] | 10.7% |
| 3 | 15 | 79.5% [  61..  94] | 14.8% | 5.0 | 0.0% | 91.3% | 509k [ -445k..  2020k] | 6.4% |
| 3 | 20 | 89.7% [  83..  97] | 49.8% | 6.6 | 0.4% | 21.5% | 802k [ -172k..  2885k] | 1.8% |
| 4 | 10 | 54.0% [  18..  79] | 0.5% | 2.5 | 0.0% | 100.0% | 125k [ -512k..  1307k] | 22.0% |
| 4 | 12 | 60.9% [  29..  82] | 0.9% | 3.0 | 0.0% | 100.0% | 174k [ -580k..  1202k] | 18.8% |
| 4 | 15 | 69.4% [  43..  85] | 2.9% | 3.8 | 0.0% | 99.8% | 273k [ -470k..  1645k] | 14.4% |
| 4 | 20 | 81.7% [  69..  93] | 13.5% | 5.0 | 0.0% | 92.7% | 476k [ -466k..  2480k] | 8.4% |

For comparison, the same economy with teams that **ignore** the finale and keep no reserve:

| Teams | Lots | Budget spent (avg, p10–p90) | Teams below 10 % before the finale | Lots per team | Unsold lots | Finale contested (≥ 2 teams with ≥ €150k) | Net result per team (avg, min–max) | Teams finishing in the red |
|---|---|---|---|---|---|---|---|---|
| 2 | 10 | 76.2% [  34..  98] | 45.2% | 5.0 | 0.5% | 15.7% | 556k [ -499k..  1895k] | 6.8% |
| 2 | 12 | 82.2% [  42..  99] | 60.3% | 5.9 | 1.9% | 5.2% | 705k [ -430k..  2615k] | 5.4% |
| 2 | 15 | 90.0% [  62.. 100] | 79.4% | 7.0 | 6.7% | 0.5% | 859k [ -410k..  3320k] | 5.2% |
| 2 | 20 | 95.6% [  91.. 100] | 90.2% | 8.2 | 18.5% | 0.0% | 1044k [ -255k..  4705k] | 3.3% |
| 3 | 10 | 65.6% [  29..  96] | 26.3% | 3.3 | 0.0% | 80.2% | 217k [ -516k..  1255k] | 15.8% |
| 3 | 12 | 73.9% [  36..  97] | 40.3% | 4.0 | 0.0% | 49.8% | 319k [ -607k..  1761k] | 13.7% |
| 3 | 15 | 83.0% [  51..  98] | 59.0% | 5.0 | 0.4% | 23.7% | 467k [ -618k..  2295k] | 10.9% |
| 3 | 20 | 92.9% [  79..  99] | 83.6% | 6.4 | 4.4% | 2.2% | 666k [ -540k..  3490k] | 8.1% |
| 4 | 10 | 56.4% [   0..  95] | 19.4% | 2.5 | 0.0% | 99.8% | 102k [ -595k..  1307k] | 24.6% |
| 4 | 12 | 64.3% [  24..  96] | 28.0% | 3.0 | 0.0% | 97.7% | 143k [ -735k..  1174k] | 21.2% |
| 4 | 15 | 73.2% [  34..  98] | 42.6% | 3.8 | 0.0% | 77.2% | 237k [ -640k..  1300k] | 17.3% |
| 4 | 20 | 86.1% [  59..  99] | 66.4% | 5.0 | 0.3% | 28.0% | 412k [ -546k..  2370k] | 13.4% |

## Reading the results
- **3–4 teams, 10–15 lots** is the sweet spot:
  - teams spend 55–80 % of their budget, so expensive buys really hurt;
  - few teams run dry before the end;
  - the finale is contested in more than 90 % of games;
  - 6–22 % of teams finish in the red, so overbidding is a real risk.
- **2 teams** compete less, because a single opponent sets the price. Use 10–12 lots so the finale stays contested.
- **20 lots with 2–3 teams** creates real scarcity: most teams are nearly broke before the end. That is the intended "buy now or save?" pressure. If you want a livelier finale in long games, reduce the total with 🔢 Lots mid-game, or remind teams to keep a reserve.
- Teams that keep no reserve run out of money much earlier (second table). The in-game hints exist for this reason.

## Price list (all 65 lots + finale)
| Code | Item | Class | Estimate | Hidden value | × |
|---|---|---|---|---|---|
| A001 | Hoard of Roman Silver Denarii | bargain | €85,000 | €180,000 | 2.12× |
| A002 | Roman Gold Aureus | bargain | €115,000 | €275,000 | 2.39× |
| A003 | Egyptian Scarab Amulet | trap | €70,000 | €30,000 | 0.43× |
| A004 | Gilded Egyptian Funerary Mask | bargain | €225,000 | €470,000 | 2.09× |
| A005 | Medieval Knight's Longsword | bargain | €105,000 | €220,000 | 2.10× |
| A006 | Samurai Katana | fair | €140,000 | €180,000 | 1.29× |
| A007 | Swiss Gold Pocket Watch | bargain | €65,000 | €160,000 | 2.46× |
| A008 | Railway Pocket Watch | fair | €40,000 | €40,000 | 1.00× |
| A009 | Dutch Golden Age Landscape | trap | €160,000 | €60,000 | 0.38× |
| A010 | Portrait of a French Noblewoman | bargain | €95,000 | €235,000 | 2.47× |
| A011 | Byzantine Gold Necklace | bargain | €110,000 | €240,000 | 2.18× |
| A012 | Victorian Ruby Brooch | bargain | €60,000 | €145,000 | 2.42× |
| A013 | Persian Isfahan Carpet | bargain | €90,000 | €210,000 | 2.33× |
| A014 | Caucasian Kilim | fair | €65,000 | €70,000 | 1.08× |
| A015 | Chinese Blue-and-White Vase | bargain | €165,000 | €410,000 | 2.48× |
| A016 | Famille-Rose Porcelain Bowl | trap | €90,000 | €30,000 | 0.33× |
| A017 | Cremona Workshop Violin | bargain | €155,000 | €310,000 | 2.00× |
| A018 | Horn Gramophone | fair | €45,000 | €50,000 | 1.11× |
| A019 | Louis XV Armchair | bargain | €80,000 | €170,000 | 2.12× |
| A020 | Royal Marquetry Cabinet | bargain | €180,000 | €365,000 | 2.03× |
| A021 | Portolan Sea Chart | bargain | €130,000 | €315,000 | 2.42× |
| A022 | Nuremberg Terrestrial Globe | fair | €100,000 | €120,000 | 1.20× |
| A023 | Classical Marble Bust | trap | €145,000 | €75,000 | 0.52× |
| A024 | Illuminated Book of Hours | bargain | €200,000 | €400,000 | 2.00× |
| A025 | Early Fairy-Tale Collection | bargain | €65,000 | €145,000 | 2.23× |
| A026 | French Gilt Mantel Clock | fair | €75,000 | €90,000 | 1.20× |
| A027 | Black Forest Cuckoo Clock | bargain | €55,000 | €130,000 | 2.36× |
| A028 | Greek Black-Figure Amphora | bargain | €150,000 | €310,000 | 2.07× |
| A029 | Horned Viking Helmet | trap | €140,000 | €40,000 | 0.29× |
| A030 | Jewelled Imperial-Style Egg | bargain | €250,000 | €505,000 | 2.02× |
| A031 | Lauscha Glass Christmas Ornaments | bargain | €60,000 | €150,000 | 2.50× |
| A032 | Persian Brass Astrolabe | bargain | €125,000 | €285,000 | 2.28× |
| A033 | English Brass Telescope | fair | €75,000 | €85,000 | 1.13× |
| A034 | Russian Gold-Ground Icon | bargain | €95,000 | €220,000 | 2.32× |
| A035 | Augsburg Silver Tankard | bargain | €100,000 | €230,000 | 2.30× |
| A036 | Greek Tanagra Figurine | trap | €90,000 | €40,000 | 0.44× |
| A037 | Gilt-Bronze Buddha | bargain | €120,000 | €245,000 | 2.04× |
| F001 | Framed Barcelona-Style Messi Shirt | bargain | €285,000 | €645,000 | 2.26× |
| F002 | Framed Manchester-Style Ronaldo Shirt | fair | €260,000 | €330,000 | 1.27× |
| F003 | 1986 Argentina-Style Shirt – “Maradona 10” | bargain | €315,000 | €715,000 | 2.27× |
| F004 | Framed Brazil Shirt – “Pelé 10” | bargain | €350,000 | €765,000 | 2.19× |
| F005 | 1974 Oranje-Style Shirt – “Cruyff 14” | bargain | €180,000 | €375,000 | 2.08× |
| F006 | Red Retro Shirt – “Beckenbauer 5” | bargain | €210,000 | €470,000 | 2.24× |
| F007 | White Madrid-Style Shirt – “Zidane 5” | fair | €230,000 | €225,000 | 0.98× |
| F008 | Barcelona-Style Shirt – “Ronaldinho 10” | bargain | €160,000 | €375,000 | 2.34× |
| F009 | Display-Case Boots – “Beckham 7” | fair | €190,000 | €175,000 | 0.92× |
| F010 | Framed Photo Print “Yokohama 2002” – Ronaldo 9 | bargain | €220,000 | €485,000 | 2.20× |
| F011 | Leather Ball in the Style of the “Miracle of Bern” | bargain | €170,000 | €415,000 | 2.44× |
| F012 | 1970-Style Black-and-White World Cup Ball | bargain | €140,000 | €295,000 | 2.11× |
| F013 | Star-Design Match Ball of Europe’s Elite Cup | trap | €115,000 | €70,000 | 0.61× |
| F014 | Retro Poster of the 1974 World Cup | bargain | €85,000 | €205,000 | 2.41× |
| F015 | Ticket & Programme “Wembley Final 1966” | bargain | €105,000 | €230,000 | 2.19× |
| F016 | 1930s Leather Football Boots | fair | €100,000 | €90,000 | 0.90× |
| F017 | “Mexico 70” Sticker Album (nearly complete) | bargain | €95,000 | €230,000 | 2.42× |
| F018 | Collection of Historic Club Pins | trap | €70,000 | €40,000 | 0.57× |
| F019 | 1930s Referee Whistle | bargain | €70,000 | €170,000 | 2.43× |
| F020 | Historic Captain’s Armband | fair | €80,000 | €80,000 | 1.00× |
| F021 | 1960s Championship Medal | bargain | €130,000 | €290,000 | 2.23× |
| F022 | Seat from a Demolished Historic Stadium | fair | €75,000 | €65,000 | 0.87× |
| F023 | Silver Club Trophy from 1905 | bargain | €125,000 | €265,000 | 2.12× |
| F024 | Red-and-Black Milan-Style Shirt – “Maldini 3” | bargain | €200,000 | €430,000 | 2.15× |
| F025 | Red Shirt with White Sleeves – “Henry 14” | fair | €180,000 | €210,000 | 1.17× |
| F026 | 2010 Spain-Style Shirt – “Iniesta 6” | bargain | €210,000 | €490,000 | 2.33× |
| F027 | Framed Photo Print “Vienna 2008” – Xavi 8 | bargain | €150,000 | €355,000 | 2.37× |
| F028 | 1990 Germany-Style White Shirt – “Matthäus 10” | bargain | €190,000 | €415,000 | 2.18× |
| F029 | The Legendary Underwear of [your club] | legendary | €250,000 | €420,000 | 1.68× |
