"""Fictional high-stakes economy (v8) – ALREADY APPLIED to data/antiques.json; kept to document how the values were derived.
It mapped the v3 catalogue (estimates €6k–€350k) to the new bands and value classes. Usage (documentation only): python tools/economy/rebalance_v8.py 1.4"""
import json, sys
import os
P = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'antiques.json')
D = json.load(open(P)); items = D['items']
old = {i['id']: (i['estimate'], i['actual']) for i in items}

SKEW = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
r5 = lambda v: int(round(v / 5000.0) * 5000)

TRAP = ['vikinghelmet', 'qingbowl', 'scarab', 'landscape', 'tanagra', 'bust', 'fb_pins', 'fb_starball']
FAIR = ['fb_seat', 'fb_boots30', 'railwatch', 'fb_beckham', 'fb_zidane', 'gramophone', 'fb_armband', 'kilim', 'telescope', 'fb_henry', 'globe', 'mantelclock', 'fb_cr7', 'katana']
LEGEND_FB = [i['id'] for i in items if i['collection'] == 'football' and i['estimate'] >= 140000]

def band(i):
    if i['collection'] == 'football':
        return ('fb_legend', 180000, 350000) if i['id'] in LEGEND_FB else ('fb', 70000, 220000)
    return {2: ('common', 40000, 65000), 3: ('uncommon', 60000, 100000), 4: ('rare', 90000, 160000), 5: ('veryrare', 140000, 250000)}[i['rarity']]

groups = {}
for i in items: groups.setdefault(band(i)[0], []).append(i)
for name, g in groups.items():
    g.sort(key=lambda i: (i['estimate'], i['id']))
    _, lo, hi = band(g[0])
    for k, i in enumerate(g):
        f = (k / (len(g) - 1) if len(g) > 1 else 0.5) ** SKEW
        i['estimate'] = r5(lo + (hi - lo) * f)

def spread(ids, lo, hi):
    ids = sorted(ids, key=lambda x: (old[x][1] / old[x][0], x))
    return {x: lo + (hi - lo) * (k / (len(ids) - 1) if len(ids) > 1 else .5) for k, x in enumerate(ids)}
BARG = [i['id'] for i in items if i['id'] not in TRAP + FAIR]
ratio = {**spread(TRAP, 0.30, 0.60), **spread(FAIR, 0.85, 1.30), **spread(BARG, 2.00, 2.50)}
for i in items:
    i['actual'] = max(5000, r5(i['estimate'] * ratio[i['id']]))
    i['valueClass'] = 'trap' if i['id'] in TRAP else 'fair' if i['id'] in FAIR else 'bargain'

D['note'] = ('All valuations are deliberately exaggerated, fictional game values for a high-stakes party game with a €1,000,000 budget per team – '
             'not real-world market prices or appraisals. Lot stories and provenance are fictional; football items are fictional fan collectibles '
             'inspired by the players (never signed, worn or owned by them).')
json.dump(D, open(P, 'w'), ensure_ascii=False, indent=2)
es = [i['estimate'] for i in items]
print('n', len(items), 'min est', min(es), 'max', max(es), 'mean', round(sum(es)/len(es)), 'share 60-180k', round(sum(60000 <= e <= 180000 for e in es)/len(es), 2))
for c in ['bargain', 'fair', 'trap']: print(c, sum(i['valueClass'] == c for i in items))
for i in sorted(items, key=lambda i: i['estimate']): print(f"{i['id'][:16]:16} {band(i)[0]:10} {i['estimate']:>7} {i['actual']:>7} {i['actual']/i['estimate']:.2f} {i['valueClass']}")
