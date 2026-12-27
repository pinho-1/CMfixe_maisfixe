# Esquinas dos quintais. 1) a ponta de um muro que passa do cruzamento e não vai dar a nada é cortada nele.
# 2) nas casas de esquina com dois muros de frente que não se tocam (cada um voltava para a casa por um muro de lado, e os dois lados cruzavam-se em X), os muros de frente passam a encontrar-se na esquina.
import json, math, sys
P = sys.argv[1] if len(sys.argv) > 1 else '/home/user/game/data/town.json'
T = json.load(open(P)); C = 10; FOL = .35
G = [[g[0]] + [v / 10 for v in g[1:]] for g in T['gw']]
pts = lambda g: [(g[k], g[k+1]) for k in range(1, len(g) - 1, 2)]
comp = lambda p: sum(math.dist(p[k], p[k+1]) for k in range(len(p) - 1))
def dseg(x, z, p, q, r, t):
    L = (r - p) ** 2 + (t - q) ** 2 or 1e-9; u = max(0, min(1, ((x - p) * (r - p) + (z - q) * (t - q)) / L)); return math.hypot(x - p - (r - p) * u, z - q - (t - q) * u)
cel = lambda a, b, c, d, m=0: ((i, j) for i in range(int((min(a, c) - m) // C), int((max(a, c) + m) // C) + 1) for j in range(int((min(b, d) - m) // C), int((max(b, d) + m) // C) + 1))
fixo = {}
def poe(D, s):
    for k in cel(*s[:4]): D.setdefault(k, []).append(s)
for b in T['b']:
    r = b[4]; q = [(r[k] / 10, r[k+1] / 10) for k in range(0, len(r) - 1, 2)]
    for a in range(len(q)): poe(fixo, (*q[a], *q[(a + 1) % len(q)]))
for g in T['gates']: poe(fixo, tuple(v / 10 for v in g[2:6]))
for w in T['walls']:
    if w[0] == 6: continue
    p = [(w[k] / 10, w[k+1] / 10) for k in range(1, len(w) - 1, 2)]
    for a in range(len(p) - 1): poe(fixo, (*p[a], *p[a+1]))
def monta():
    D = {}
    for i, g in enumerate(G):
        if g is None: continue
        p = pts(g)
        for a in range(len(p) - 1): poe(D, (*p[a], *p[a+1], i, a))
    return D
def preso(D, x, z, fora):  # a que se agarra este ponto, fora estes muros
    if any(dseg(x, z, *s) < FOL for k in cel(x, z, x, z, .5) for s in fixo.get(k, ())): return ['casa']
    return sorted({s[4] for k in cel(x, z, x, z, .5) for s in D.get(k, ()) if s[4] not in fora and dseg(x, z, *s[:4]) < FOL})
n = 0; tirados = 0
for volta in range(400):
    D = monta(); vistos = set(); feito = None
    for L in D.values():
        for x in range(len(L)):
            for y in range(x + 1, len(L)):
                s, t = L[x], L[y]
                if s[4] == t[4] or (s[4], s[5], t[4], t[5]) in vistos: continue
                vistos.add((s[4], s[5], t[4], t[5])); den = (s[2] - s[0]) * (t[3] - t[1]) - (s[3] - s[1]) * (t[2] - t[0])
                if abs(den) < 1e-6: continue
                m = ((t[0] - s[0]) * (t[3] - t[1]) - (t[1] - s[1]) * (t[2] - t[0])) / den; q = ((t[0] - s[0]) * (s[3] - s[1]) - (t[1] - s[1]) * (s[2] - s[0])) / den
                if not (0 < m < 1 and 0 < q < 1): continue
                X = (s[0] + m * (s[2] - s[0]), s[1] + m * (s[3] - s[1])); lados = []
                for a in (s, t):
                    p = pts(G[a[4]]); i = a[5]; r1, r2 = [*p[:i+1], X], [X, *p[i+1:]]; c1, c2 = comp(r1), comp(r2); lados.append((a[4], 0 if c1 < c2 else 1, min(c1, c2), r2 if c1 < c2 else r1, p[0] if c1 < c2 else p[-1]))
                par = {s[4], t[4]}
                # remendos: bocados curtos que só ligam uma ponta que sobra à outra
                rem = {k for e in lados for k in preso(D, *e[4], par) if k != 'casa' and comp(pts(G[k])) < 6 and all(min(math.dist(f, e2[4]) for e2 in lados) < FOL for f in (pts(G[k])[0], pts(G[k])[-1]))}
                corta = [(k, fica, sobra) for k, _, sobra, fica, E in lados if .02 < sobra < 6 and not preso(D, *E, par | rem)]
                if any(c[2] >= .12 for c in corta): feito = (corta, rem, X); break
            if feito: break
        if feito: break
    if not feito: break
    corta, rem, X = feito
    for k, fica, sobra in corta:
        G[k] = [G[k][0]] + [v for q in fica for v in q]; n += 1
        if '-v' in sys.argv: print('muro', k, 'casa', G[k][0] // 20 - 1, 'sobra %.1f' % sobra, 'em %.1f %.1f' % X, 'remendos', rem)
    D = monta()
    for r in rem:  # o remendo sai quando já nenhuma das duas pontas lá chega
        p = pts(G[r])
        if any(not preso(D, *f, {r}) for f in (p[0], p[-1])): G[r] = None; tirados += 1
# 2) esquinas em X
rua = {}
for r in T['roads']:
    if r[2] in ('footway', 'steps', 'path', 'track', 'cycleway', 'pedestrian'): continue
    p = r[7]; m = r[3] / 20 + (min(.9, r[4] / 10 - .3) if r[4] >= 8 else 0)
    for i in range(0, len(p) - 2, 2):
        t = (p[i] / 10, p[i+1] / 10, p[i+2] / 10, p[i+3] / 10, m)
        for k in cel(*t[:4], 8): rua.setdefault(k, []).append(t)
casas = {}
for i, b in enumerate(T['b']):
    r = b[4]; q = [(r[k] / 10, r[k+1] / 10) for k in range(0, len(r) - 1, 2)]
    for a in range(len(q)): poe(casas, (*q[a], *q[(a + 1) % len(q)], i))
def livre(a, b):  # o troço não pisa a estrada nem o passeio e não atravessa casas
    n = max(1, math.ceil(math.dist(a, b) / .4))
    for i in range(n + 1):
        x, z = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
        if any(dseg(x, z, *s[:4]) < s[4] for s in rua.get((int(x // C), int(z // C)), ())): return False
        if i and any(dseg(x, z, *s[:4]) < .25 for k in cel(x, z, x, z, .4) for s in casas.get(k, ())): return False
    return True
port = [tuple(v / 10 for v in g[2:6]) for g in T['gates']]
def rumo(D, E, eu):  # para onde segue o muro de frente que acaba em E, e de que tipo é
    best = None
    for k in cel(*E, *E, .5):
        for s in D.get(k, ()):
            g = G[s[4]]
            if g is None or s[4] == eu or g[0] % 20 == 14: continue
            p = pts(g)
            for q in (p, p[::-1]):
                if math.dist(q[-1], E) < FOL:
                    j = len(q) - 2
                    while j and math.dist(q[j], q[-1]) < .8: j -= 1
                    L = math.dist(q[j], q[-1]) or 1e-9
                    if best is None or L > best[3]: best = ((q[-1][0] - q[j][0]) / L, (q[-1][1] - q[j][1]) / L, g[0], L)
    if best is None or best[3] < .4:
        for g, t in zip(T['gates'], port):
            for q in ((t[:2], t[2:]), (t[2:], t[:2])):
                if math.dist(q[1], E) < FOL: L = math.dist(*q) or 1e-9; best = ((q[1][0] - q[0][0]) / L, (q[1][1] - q[0][1]) / L, best[2] if best else None, L)
    return best
def cruzam():
    D = monta(); vistos = set()
    for L in D.values():
        for x in range(len(L)):
            for y in range(x + 1, len(L)):
                s, t = L[x], L[y]
                if s[4] == t[4] or G[s[4]][0] != G[t[4]][0] or G[s[4]][0] % 20 != 14 or (s[4], t[4]) in vistos: continue
                den = (s[2] - s[0]) * (t[3] - t[1]) - (s[3] - s[1]) * (t[2] - t[0])
                if abs(den) < 1e-6: continue
                m = ((t[0] - s[0]) * (t[3] - t[1]) - (t[1] - s[1]) * (t[2] - t[0])) / den; q = ((t[0] - s[0]) * (s[3] - s[1]) - (t[1] - s[1]) * (s[2] - s[0])) / den
                if 0 < m < 1 and 0 < q < 1: vistos.add((s[4], t[4])); yield D, s[4], t[4]
esq = cant = deixa = 0
for D, i, j in list(cruzam()):
    if G[i] is None or G[j] is None: continue
    a, b = pts(G[i])[0], pts(G[j])[0]; ra, rb = rumo(D, a, i), rumo(D, b, j); casa = G[i][0] // 20 - 1; novo = None
    if ra and rb:
        ta, tb = ra[2] or rb[2] or 14 + 20 * (casa + 1), rb[2] or ra[2] or 14 + 20 * (casa + 1); den = ra[0] * rb[1] - ra[1] * rb[0]
        if abs(den) > .2:
            u = ((b[0] - a[0]) * rb[1] - (b[1] - a[1]) * rb[0]) / den; v = ((b[0] - a[0]) * ra[1] - (b[1] - a[1]) * ra[0]) / den; K = (a[0] + ra[0] * u, a[1] + ra[1] * u)
            if -.4 < u < 14 and -.4 < v < 14 and livre(a, K) and livre(b, K): novo = [[ta, *a, *K], [tb, *K, *b]]; esq += 1
        if novo is None and math.dist(a, b) < 14 and livre(a, b): novo = [[ta, *a, *b]]; cant += 1
    if novo is None:
        deixa += 1
        if '-v' in sys.argv: print('fica em X: casa', casa, a, b, ra and [round(v, 2) for v in ra[:2]], rb and [round(v, 2) for v in rb[:2]])
        continue
    G[i] = G[j] = None; G += [g for g in novo if comp(pts(g)) > .15]
# as que não se cruzam mas deixam o canto do terreno de fora: também se encontram na esquina
def corta(a, b, casa):  # o troço atravessa algum muro de outra casa?
    for k in set(cel(*a, *b)):
        for s in D.get(k, ()):
            if G[s[4]] is None or G[s[4]][0] // 20 - 1 == casa: continue
            den = (b[0] - a[0]) * (s[3] - s[1]) - (b[1] - a[1]) * (s[2] - s[0])
            if abs(den) < 1e-9: continue
            m = ((s[0] - a[0]) * (s[3] - s[1]) - (s[1] - a[1]) * (s[2] - s[0])) / den; q = ((s[0] - a[0]) * (b[1] - a[1]) - (s[1] - a[1]) * (b[0] - a[0])) / den
            if .02 < m < 1 and 0 <= q <= 1: return True
    return False
D = monta(); lado = {}; rec = 0
for i, g in enumerate(G):
    if g and g[0] % 20 == 14: lado.setdefault(g[0] // 20 - 1, []).append(i)
for casa, L in lado.items():
    for x in range(len(L)):
        for y in range(x + 1, len(L)):
            i, j = L[x], L[y]
            if G[i] is None or G[j] is None: continue
            a, b = pts(G[i])[0], pts(G[j])[0]
            if math.dist(a, b) > 16: continue
            ra, rb = rumo(D, a, i), rumo(D, b, j)
            if not ra or not rb: continue
            den = ra[0] * rb[1] - ra[1] * rb[0]
            if abs(den) < .35: continue
            u = ((b[0] - a[0]) * rb[1] - (b[1] - a[1]) * rb[0]) / den; v = ((b[0] - a[0]) * ra[1] - (b[1] - a[1]) * ra[0]) / den; K = (a[0] + ra[0] * u, a[1] + ra[1] * u)
            if not (.5 < u < 12 and .5 < v < 12 and livre(a, K) and livre(b, K)) or corta(a, K, casa) or corta(b, K, casa): continue
            ta, tb = ra[2] or rb[2] or 14 + 20 * (casa + 1), rb[2] or ra[2] or 14 + 20 * (casa + 1); G[i] = G[j] = None; G += [[ta, *a, *K], [tb, *K, *b]]; rec += 1
print('esquinas fechadas:', esq, 'cortadas em canto:', cant, 'deixadas:', deixa, 'cantos de fora fechados:', rec)
T['gw'] = [[g[0]] + [round(v * 10) for v in g[1:]] for g in G if g]
# 3) muros do mapa a par de um muro de frente já desenhado (o mesmo muro duas vezes, a um passo um do outro, e a tapar os portões): sai o troço repetido
D = {}
for g in T['gw']:
    p = [(x / 10, z / 10) for x, z in pts(g)]
    for a in range(len(p) - 1):
        if math.dist(p[a], p[a+1]) > .3:
            for k in cel(*p[a], *p[a+1], 3): D.setdefault(k, []).append((*p[a], *p[a+1], 1.5 if g[0] % 20 == 14 else 2.4))
for g in port:
    for k in cel(*g, 3): D.setdefault(k, []).append((*g, 2.4))
def repetido(x, z, dx, dz):
    for p, q, r, t, R in D.get((int(x // C), int(z // C)), ()):
        L = math.hypot(r - p, t - q); ux, uz = (r - p) / L, (t - q) / L; k = (x - p) * ux + (z - q) * uz
        if abs(ux * dz - uz * dx) < .25 and -.5 < k < L + .5 and abs((x - p) * uz - (z - q) * ux) < R: return True
    return False
W = []; metros = 0
for w in T['walls']:
    p = [(x / 10, z / 10) for x, z in pts(w)]
    if w[0] == 6 or len(p) < 2: W.append(w); continue
    am = []  # amostras de meio em meio metro: ponto e se está repetido
    for a in range(len(p) - 1):
        L = math.dist(p[a], p[a+1]); am_n = max(1, round(L / .5))
        if L < 1e-6: continue
        d = ((p[a+1][0] - p[a][0]) / L, (p[a+1][1] - p[a][1]) / L)
        am += [(p[a], p[a+1], j / am_n, (j + 1) / am_n, L / am_n, repetido(p[a][0] + d[0] * L * (j + .5) / am_n, p[a][1] + d[1] * L * (j + .5) / am_n, *d)) for j in range(am_n)]
    cor = []  # troços seguidos do mesmo valor
    for m in am:
        if cor and cor[-1][0] == m[5]: cor[-1][1].append(m)
        else: cor.append([m[5], [m]])
    tam = lambda c: sum(m[4] for m in c[1])
    if not any(c[0] and tam(c) > 1.5 for c in cor): W.append(w); continue
    for i, c in enumerate(cor):  # restos curtos entre dois troços repetidos (ou na ponta) vão também; repetições muito curtas ficam
        if not c[0] and tam(c) < (2.5 if i in (0, len(cor) - 1) else 5) and (i == 0 or cor[i-1][0]) and (i == len(cor) - 1 or cor[i+1][0]): c[0] = True
        elif c[0] and tam(c) <= 1.5: c[0] = False
    fica = []
    for c in cor:
        if c[0]: metros += tam(c); fica.append(None); continue
        q = [(m[0][0] + (m[1][0] - m[0][0]) * m[2], m[0][1] + (m[1][1] - m[0][1]) * m[2]) for m in c[1] if m[2] == 0 or m is c[1][0]] + [(c[1][-1][0][0] + (c[1][-1][1][0] - c[1][-1][0][0]) * c[1][-1][3], c[1][-1][0][1] + (c[1][-1][1][1] - c[1][-1][0][1]) * c[1][-1][3])]
        if fica and fica[-1]: fica[-1] += q[1:]
        else: fica.append(q)
    W += [[w[0]] + [round(v * 10) for e in q for v in e] for q in fica if q]
T['walls'] = W
json.dump(T, open(P, 'w'), separators=(',', ':'), ensure_ascii=False); print('muros aparados:', n, 'remendos tirados:', tirados, 'metros repetidos:', round(metros))
