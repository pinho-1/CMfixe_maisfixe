# Fecha os muros e as grades que ficaram com uma ponta no ar: prolonga até à parede ou ao muro mais próximo, tira os cotos e põe um pilar onde o muro acaba mesmo.
import json, math, sys, collections
from edits import PORTAO
P = sys.argv[1] if len(sys.argv) > 1 else '/home/user/game/data/town.json'
T = json.load(open(P)); C = 10; FOL = .35
def dseg(x, z, s):
    p, q, r, t = s[:4]; L = (r - p) ** 2 + (t - q) ** 2 or 1e-9; u = max(0, min(1, ((x - p) * (r - p) + (z - q) * (t - q)) / L)); X, Z = p + (r - p) * u, q + (t - q) * u
    return math.hypot(x - X, z - Z), X, Z
class Grelha:
    def __init__(s): s.g = {}
    def cel(s, a, b, c, d, m=0): return ((i, j) for i in range(int((min(a, c) - m) // C), int((max(a, c) + m) // C) + 1) for j in range(int((min(b, d) - m) // C), int((max(b, d) + m) // C) + 1))
    def poe(s, seg):
        for k in s.cel(*seg[:4]): s.g.setdefault(k, []).append(seg)
    def perto(s, x, z, R, fora=()):
        best = (99, 0, 0, None)
        for k in s.cel(x, z, x, z, R):
            for q in s.g.get(k, ()):
                if q[4] in fora: continue
                d, X, Z = dseg(x, z, q)
                if d < best[0]: best = (d, X, Z, q)
        return best
    def corta(s, a, b, c, d, fora=()):
        for k in set(s.cel(a, b, c, d)):
            for q in s.g.get(k, ()):
                if q[4] in fora: continue
                p, r, t, u = q[:4]; den = (c - a) * (u - r) - (d - b) * (t - p)
                if abs(den) < 1e-9: continue
                m = ((p - a) * (u - r) - (r - b) * (t - p)) / den; n = ((p - a) * (d - b) - (r - b) * (c - a)) / den
                if .02 < m < .98 and 0 <= n <= 1: return True
        return False
rua = {}
for r in T['roads']:
    if r[2] in ('footway', 'steps', 'path', 'track', 'cycleway', 'pedestrian'): continue
    p = r[7]
    for i in range(0, len(p) - 2, 2):
        s = (p[i] / 10, p[i+1] / 10, p[i+2] / 10, p[i+3] / 10, r[3] / 20)
        for a in range(int((min(s[0], s[2]) - 8) // C), int((max(s[0], s[2]) + 8) // C) + 1):
            for b in range(int((min(s[1], s[3]) - 8) // C), int((max(s[1], s[3]) + 8) // C) + 1): rua.setdefault((a, b), []).append(s)
def naRua(a, b, c, d):
    n = max(1, math.ceil(math.hypot(c - a, d - b) / .5))
    for i in range(n + 1):
        x, z = a + (c - a) * i / n, b + (d - b) * i / n
        if any(dseg(x, z, s)[0] < s[4] - .1 for s in rua.get((int(x // C), int(z // C)), ())): return True
    return False
casa = Grelha()
for i, b in enumerate(T['b']):
    r = b[4]; q = [(r[k] / 10, r[k+1] / 10) for k in range(0, len(r) - 1, 2)]
    for a in range(len(q)): casa.poe((*q[a], *q[(a + 1) % len(q)], ('b', i)))
F = {'gw': [[v / 10 if k else v for k, v in enumerate(g)] for g in T['gw']], 'w': [[v / 10 if k else v for k, v in enumerate(g)] for g in T['walls'] if g[0]!=6]}
def monta():
    G = Grelha()
    for f, L in F.items():
        for i, g in enumerate(L):
            for k in range(1, len(g) - 3, 2): G.poe((*g[k:k+4], (f, i)))
    for i, g in enumerate(T['gates']): G.poe((*[v / 10 for v in g[2:6]], ('p', i)))
    return G
comp = lambda g: sum(math.hypot(g[k+2] - g[k], g[k+3] - g[k+1]) for k in range(1, len(g) - 3, 2))
MEXE = {'gw': lambda t: True, 'w': lambda t: t in (2, 3, 4, 8, 10)}
N = collections.Counter()
for volta in range(3):
    G = monta(); tira = set()
    for f, L in F.items():
        for i, g in enumerate(L):
            t = g[0] % 20 if f == 'gw' else g[0]
            if not MEXE[f](t) or len(g) < 5 or math.hypot(g[1] - g[-2], g[2] - g[-1]) < .3: continue
            livres = 0
            for fim in (0, 1):
                x, z = (g[-2], g[-1]) if fim else (g[1], g[2]); eu = {(f, i)}
                a, b = casa.perto(x, z, 5), G.perto(x, z, 5, eu); m = min(a, b, key=lambda q: q[0])
                if m[0] <= FOL or any(math.hypot(x - a0, z - b0) < 3.2 for a0, b0 in PORTAO): continue
                R = 3.6 if f == 'gw' else 4.5; ok = None
                for d, X, Z, q in sorted((a, b), key=lambda q: q[0]):
                    if d <= R and not naRua(x, z, X, Z) and not casa.corta(x, z, X, Z): ok = (X, Z); break
                if ok:
                    N['prolongados'] += 1
                    if fim: g += [ok[0], ok[1]]
                    else: g[1:1] = [ok[0], ok[1]]
                else: livres += 1
            if livres and comp(g) < (3 if f == 'gw' else 5) or livres == 2 and comp(g) < 8: tira.add((f, i)); N['cotos tirados'] += 1
    F = {f: [g for i, g in enumerate(L) if (f, i) not in tira] for f, L in F.items()}
    if not tira: break
G = monta(); fim = []
for f, L in F.items():
    for i, g in enumerate(L):
        t = g[0] % 20 if f == 'gw' else g[0]
        if not MEXE[f](t) or len(g) < 5 or math.hypot(g[1] - g[-2], g[2] - g[-1]) < .3 or t in (4, 8): continue
        for x, z in ((g[1], g[2]), (g[-2], g[-1])):
            if min(casa.perto(x, z, 2)[0], G.perto(x, z, 2, {(f, i)})[0]) > FOL: fim.append([1 if f == 'w' else 0, g[0], round(x * 10), round(z * 10)]); N['pilares ' + f] += 1
T['gw'] = [[v if not k else round(v * 10) for k, v in enumerate(g)] for g in F['gw']]; T['walls'] = [[v if not k else round(v * 10) for k, v in enumerate(g)] for g in F['w']] + [g for g in T['walls'] if g[0] == 6]; T['fim'] = fim
json.dump(T, open(P, 'w'), separators=(',', ':'), ensure_ascii=False); print('pontas soltas:', dict(N))
