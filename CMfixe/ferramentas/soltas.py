# Pontas soltas: extremos de muros, grades e portões que não encostam a uma casa, a outro muro nem a um portão.
import json, math, sys
T = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/home/user/game/data/town.json'))
FOL = .45
seg = []  # (x1,z1,x2,z2,fonte,índice)
for i, b in enumerate(T['b']):
    r = b[4]; P = [(r[k] / 10, r[k+1] / 10) for k in range(0, len(r) - 1, 2)]
    for a in range(len(P)): q = P[(a + 1) % len(P)]; seg.append((*P[a], *q, 'b', i))
for i, (t, *c) in enumerate(T['gw']):
    for k in range(0, len(c) - 3, 2): seg.append((*[v / 10 for v in c[k:k+4]], 'gw', i))
for i, (c0, t, *c) in enumerate(T['gates']): seg.append((*[v / 10 for v in c], 'gate', i))
for i, (t, *c) in enumerate(T['walls']):
    for k in range(0, len(c) - 3, 2): seg.append((*[v / 10 for v in c[k:k+4]], 'w', i))
C = 10; G = {}
for n, s in enumerate(seg):
    for a in range(int((min(s[0], s[2]) - 1) // C), int((max(s[0], s[2]) + 1) // C) + 1):
        for b in range(int((min(s[1], s[3]) - 1) // C), int((max(s[1], s[3]) + 1) // C) + 1): G.setdefault((a, b), []).append(n)
def perto(x, z, fora, R=1):
    best = (99, None)
    for a in range(int(x // C) - R, int(x // C) + R + 1):
        for b in range(int(z // C) - R, int(z // C) + R + 1):
            for n in G.get((a, b), []):
                if n in fora: continue
                p, q, r, s = seg[n][:4]; L = (r - p) ** 2 + (s - q) ** 2 or 1e-9; t = max(0, min(1, ((x - p) * (r - p) + (z - q) * (s - q)) / L)); d = math.hypot(x - p - (r - p) * t, z - q - (s - q) * t)
                if d < best[0]: best = (d, n)
    return best
if __name__ == '__main__':
    S = []
    for fonte, L, o in (('gw', T['gw'], 1), ('gate', T['gates'], 2), ('w', T['walls'], 1)):
        own = {}
        for n, s in enumerate(seg):
            if s[4] == fonte: own.setdefault(s[5], set()).add(n)
        for i, g in enumerate(L):
            c = [v / 10 for v in g[o:]]
            if len(c) < 4: continue
            if fonte == 'w' and math.hypot(c[0] - c[-2], c[1] - c[-1]) < .3: continue
            for x, z in ((c[0], c[1]), (c[-2], c[-1])):
                d, n = perto(x, z, own[i])
                if d > FOL: S.append((round(d, 2), fonte, i, g[0] % 20 if fonte != 'w' else g[0], g[0] // 20 - 1 if fonte != 'w' else -1, round(x, 1), round(z, 1), round(sum(math.hypot(c[k+2] - c[k], c[k+3] - c[k+1]) for k in range(0, len(c) - 3, 2)), 1), seg[n][4] if n is not None else None))
    import collections
    print(len(S), collections.Counter((s[1], s[3]) for s in S)); print(collections.Counter(min(int(s[0] * 2) / 2, 6) for s in S))
    for s in S[:: max(1, len(S) // 40)]: print(s)
