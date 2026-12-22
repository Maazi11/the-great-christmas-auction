"""Monte-Carlo economy check: varied bidder types, live + sealed, 2-4 teams, 10-20 lots (last lot = legendary finale)."""
import json, random, statistics as st, sys
items = [i for i in json.load(open(sys.argv[1]))['items']]
FIN_EST, FIN_ACT = int(sys.argv[2]), int(sys.argv[3])
BUD, INC = 1_000_000, 10_000
FRES = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
TYPES = {'conservative': (0.85, 1.35, 0.55, 0.45), 'competitive': (1.15, 1.85, 0.30, 0.70), 'aggressive': (1.5, 2.4, 0.08, 0.95)}  # wtp lo/hi × est, reserve pacing, finale share
def game(nt, nlots, style, rng, types):
    pool = rng.sample(items, nlots - 1)
    myst = set(rng.sample(range(nlots - 1), min(2, nlots - 1)))
    cash = [BUD] * nt; val = [0] * nt; won = [0] * nt; unsold = 0; finale_contest = 0
    for k in range(nlots):
        fin = k == nlots - 1
        it = None if fin else pool[k]
        est = FIN_EST if fin else (120000 if k in myst else it['estimate']); act = FIN_ACT if fin else it['actual']
        start = 50000 if fin else (20000 if k in myst else max(5000, round(est * 0.2 / 5000) * 5000))
        left = nlots - k
        w = []
        for t in range(nt):
            lo, hi, pace, fshare = TYPES[types[t]]
            if fin: cap = cash[t] * fshare * rng.uniform(.8, 1.1)
            else:
                cap = est * rng.uniform(lo, hi) * rng.uniform(.85, 1.15)
                reserve = cash[t] * pace * (left - 1) / max(1, nlots) + (FRES * BUD * fshare if left > 1 else 0)
                reserve = min(reserve, cash[t] * 0.6)
                cap = min(cap, cash[t] - reserve)
            w.append(max(0, min(cap, cash[t])))
        if fin: finale_contest += sum(c >= 150000 for c in cash) >= 2
        order = sorted(range(nt), key=lambda t: -w[t])
        best = order[0]
        if w[best] < start: unsold += 1; continue
        if style == 'live':
            second = w[order[1]] if nt > 1 else 0
            price = start if second < start else min(w[best], (second // INC + 1) * INC)
        else:
            price = max(start, round(w[best] * rng.uniform(.75, .92) / 1000) * 1000)
        price = min(price, cash[best])
        cash[best] -= price; val[best] += act; won[best] += 1
    net = [cash[t] + val[t] - BUD for t in range(nt)]
    return dict(spent=[1 - c / BUD for c in cash], net=net, won=won, unsold=unsold / nlots, finale=finale_contest)
rng = random.Random(7)
print(f"finale est {FIN_EST} actual {FIN_ACT}")
print('teams lots |spent% avg [p10..p90] | broke<10% | lots/team | unsold | finale contested | net avg [min..max] | losing teams')
for nt in (2, 3, 4):
    for nl in (10, 12, 15, 20):
        S = []
        for g in range(600):
            types = [rng.choice(list(TYPES)) for _ in range(nt)]
            S.append(game(nt, nl, rng.choice(['live', 'sealed']), rng, types))
        sp = sorted(x for s in S for x in s['spent'])
        net = [x for s in S for x in s['net']]
        print(f"{nt}  {nl:>3}  | {st.mean(sp)*100:5.1f}% [{sp[len(sp)//10]*100:4.0f}..{sp[9*len(sp)//10]*100:4.0f}] | {sum(x>0.9 for x in sp)/len(sp)*100:5.1f}% | "
              f"{st.mean(x for s in S for x in s['won']):4.1f} | {st.mean(s['unsold'] for s in S)*100:4.1f}% | {st.mean(s['finale'] for s in S)*100:5.1f}% | "
              f"{st.mean(net)/1000:6.0f}k [{min(net)/1000:5.0f}k..{max(net)/1000:6.0f}k] | {sum(x<0 for x in net)/len(net)*100:4.1f}%")
