# Espaços vazios entre casas: percorre os dois lados de cada rua e lista as aberturas entre duas casas alinhadas onde não há casa, muro nem portão.
# uso: python3 fendas.py [largura máxima=9]   -> casa a, casa b, largura, x, z, fundo livre, se há muro, rua
import json, math, sys
from shapely.geometry import Polygon, LineString, Point
from shapely import STRtree
import os
P = os.environ.get('TOWN', '/home/user/game/data/town.json'); T = json.load(open(P)); LM = float(sys.argv[1]) if len(sys.argv) > 1 else 9
r2 = lambda c: [(c[k] / 10, c[k+1] / 10) for k in range(0, len(c) - 1, 2)]
B = [Polygon(r2(b[4])) for b in T['b']]; bt = STRtree(B)
M = [LineString(r2(g[1:])) for g in T['gw']] + [LineString(r2(g[2:6])) for g in T['gates']] + [LineString(r2(w[1:])) for w in T['walls'] if len(w) > 4]; mt = STRtree(M)
R = [(LineString(r2(e[7])), e) for e in T['roads'] if len(e[7]) > 3 and r2(e[7])[0] != r2(e[7])[-1]]; rt = STRtree([x[0] for x in R])
def raio(q, t, ray, o):
    d, j = 99, -1
    for i in t.query(ray):
        x = ray.intersection(q[i])
        if not x.is_empty:
            e = o.distance(x)
            if e < d: d, j = e, i
    return d, j
PONTAS = {}   # as duas esquinas, o sentido para dentro do quarteirão e o fundo
def fendas():
    out = {}
    for l, e in R:
        if e[2] in ('path', 'track', 'motorway'): continue
        n = max(2, int(l.length / .4))
        for sd in (1, -1):
            S = []
            for k in range(n + 1):
                s = l.length * k / n; p = l.interpolate(s); a, b = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); dx, dz = b.x - a.x, b.y - a.y; L = math.hypot(dx, dz) or 1; nx, nz = -dz / L * sd, dx / L * sd
                ray = LineString([(p.x, p.y), (p.x + nx * 40, p.y + nz * 40)]); S.append((p, nx, nz, *raio(B, bt, ray, p), ray))
            i = 0
            while i < len(S):
                if S[i][3] > 16: i += 1; continue
                j = i + 1
                while j < len(S) and S[j][3] > S[i][3] + 2: j += 1
                if j > i + 1 and j < len(S) and abs(S[j][3] - S[i][3]) < 2.5 and S[j][4] != S[i][4]:
                    a, b = S[i], S[j]; A, Bq = B[a[4]], B[b[4]]; pa = Point(a[0].x + a[1] * a[3], a[0].y + a[2] * a[3]); pb = Point(b[0].x + b[1] * b[3], b[0].y + b[2] * b[3]); w = pa.distance(pb) - .4
                    if .1 < w <= LM:
                        mid = Point((pa.x + pb.x) / 2, (pa.y + pb.y) / 2); m = S[(i + j) // 2]; D = max(a[3], b[3])
                        if not any(LineString([pa, pb]).crosses(R[q][0]) or LineString([pa, pb]).intersects(R[q][0]) for q in rt.query(LineString([pa, pb]))):
                            mu = raio(M, mt, m[5], m[0])[0]; key = tuple(sorted((a[4], b[4]))); f = min(q[3] for q in S[i+1:j]) - D
                            c = (a[4], b[4], round(w, 1), round(mid.x), round(mid.y), round(f, 1), 'muro' if mu < D + 6 else '-', T['names'][e[5]] if e[5] >= 0 else '')
                            if key not in out or out[key][2] > w: out[key] = c; PONTAS[c] = (pa.x, pa.y, pb.x, pb.y, m[1], m[2], max(q[3] for q in S[i+1:j]) - D)
                i = j if j > i + 1 else i + 1
    return sorted(out.values(), key=lambda c: (c[7], c[3]))
if __name__ == '__main__':
    F = fendas()
    for f in F: print(*f, sep='\t')
    for lo, hi in ((0, 1), (1, 2), (2, 4), (4, 9)): print(lo, hi, 'abertas', sum(lo < f[2] <= hi and f[6] == '-' for f in F), 'com muro', sum(lo < f[2] <= hi and f[6] != '-' for f in F))
