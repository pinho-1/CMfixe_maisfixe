# Acerto final aos dados: tira muros de jardim que atravessam ruas e puxa as árvores para fora da faixa.
import json, math, sys
P = sys.argv[1] if len(sys.argv) > 1 else 'data/town.json'
T = json.load(open(P)); seg = {}; C = 20
for r in T['roads']:
    cls, w, pts = r[2], r[3] / 10, r[7]
    if cls in ('footway', 'steps', 'path', 'track', 'cycleway', 'pedestrian'): continue
    for i in range(0, len(pts) - 2, 2):
        s = (pts[i] / 10, pts[i+1] / 10, pts[i+2] / 10, pts[i+3] / 10, w)
        for a in range(int((min(s[0], s[2]) - 8) // C), int((max(s[0], s[2]) + 8) // C) + 1):
            for b in range(int((min(s[1], s[3]) - 8) // C), int((max(s[1], s[3]) + 8) // C) + 1): seg.setdefault((a, b), []).append(s)
def road(x, z):  # folga até à faixa mais próxima (negativa dentro) e ponto do eixo
    best = (99, 0, 0, 0)
    for a, b, c, d, w in seg.get((int(x // C), int(z // C)), []):
        L = (c - a) ** 2 + (d - b) ** 2 or 1; t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)); X, Z = a + (c - a) * t, b + (d - b) * t
        q = math.hypot(x - X, z - Z) - w / 2
        if q < best[0]: best = (q, X, Z, w)
    return best
def cruza(a, b, c, d):
    n = max(1, math.ceil(math.hypot(c - a, d - b) / .6))
    return any(road(a + (c - a) * i / n, b + (d - b) * i / n)[0] < -.3 for i in range(n + 1))
n0 = sum(len(g) // 2 - 1 for g in T['gw']); out = []
for ty, *c in T['gw']:
    run = []
    for i in range(0, len(c) - 3, 2):
        if cruza(*[v / 10 for v in c[i:i+4]]):
            if len(run) > 2: out.append([ty, *run])
            run = []
        else: run = run or c[i:i+2]; run += c[i+2:i+4]
    if len(run) > 2: out.append([ty, *run])
T['gw'] = out; g0 = len(T['gates']); T['gates'] = [g for g in T['gates'] if not cruza(*[v / 10 for v in g[2:6]])]
mv = 0
for t in T['trees']:
    x, z = t[0] / 10, t[1] / 10; q, X, Z, w = road(x, z)
    if q < .4:
        d = math.hypot(x - X, z - Z)
        if d < .05: continue
        k = (w / 2 + .6) / d; t[0] = round((X + (x - X) * k) * 10); t[1] = round((Z + (z - Z) * k) * 10); mv += 1
print('muros', n0, '->', sum(len(g) // 2 - 1 for g in out), 'portões', g0, '->', len(T['gates']), 'árvores puxadas', mv)
json.dump(T, open(P, 'w'), separators=(',', ':'), ensure_ascii=False)
