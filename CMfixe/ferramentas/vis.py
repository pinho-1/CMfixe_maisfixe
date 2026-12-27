#!/usr/bin/env python3
# Passa as casas vistas a olho (notas/fachadas.txt) para data/town.json. Correr depois de build2.py e fix.py.
import json, math, re, sys
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import split as corta

F = sys.argv[1] if len(sys.argv) > 1 else '/home/user/game/data/town.json'
NOTAS = sys.argv[2] if len(sys.argv) > 2 else '/home/user/notes/fachadas.txt'
import edits
from shapely.geometry import Point
T = json.load(open(F)); B = T['b']; N = T['names']

# ---------- ler as notas
CASA = re.compile(r'^([\d,]+)\s+(.*)$')
COR = r'(branc\w*|pret\w*|verde\S*|castanh\w*|cinza\S*|bege|creme|vinho|vermelh\w*|amarel\w*|azul\S*)'
NOME = [('branc', 'bco'), ('pret', 'preto'), ('verde-escura', 'verdeE'), ('verde-bandeira', 'verdeM'), ('verde-seco', 'oliva'), ('verde', 'verde'), ('castanh', 'castanho'), ('cinza-verde', 'verdeC'), ('cinza', 'cinzaP'), ('bege', 'bege'), ('creme', 'creme'), ('vinho', 'vinho'), ('vermelh', 'vermelho'), ('amarel', 'amarelo'), ('azul', 'azulP')]
def cor(s):
    for a, b in NOME:
        if s.startswith(a): return b
    return s
def muro(x):
    m = re.search(r'\b(muros?|murete)\b([^;]*?)(?:$|;|, (?=portad|port[aã]|AC|árvore|laranj|escad|janel|estor|banco|toldo|telhad))', x)
    if not m:
        if 'barras pretas' in x: return [.45, 'branco', 0, 'rail2', 'preto']
        return None
    t = m.group(2) + (' ' + x[m.end():m.end() + 60] if 'grade' in x[m.end():m.end() + 40] else '')
    k = 12 if 'bloco' in t else 4 if 'tijolinho' in t else 8 if 'irregular' in t or 'mosaico' in t else 7 if re.search('m[aá]rmore|lajes|pedra', t) else 0
    c = 'rosado' if 'ros' in t else 'cinzaC' if 'cinza' in t else 'cremeM' if re.search('creme|bege|fina', t) else 'branco' if k in (0, 7) else 'cremeM'
    h = 1.9 if '1,9' in t or 'grande' in t or 'alto' in t else .45 if 'baixo' in t or 'baixos' in t else .7
    g = 'balu' if 'balaústre' in t else 'fen2' if re.search('tubos|barras', t) else 'fen' if 'grade' in t else 'cob' if re.search('vazado|cobog', t) else None
    q = re.search(r'grade ' + COR, t) or re.search(r'tubos ' + COR, t)
    return [h, c, k, g, 'bco' if g in ('balu', 'cob') else cor(q.group(1)) if q else 'preto']
MURO_K = [('tijolo', 4, 'tijolo'), ('tijoleira', 4, 'tijolo'), ('marm', 7, 'cremeM'), ('cinzaB', 7, 'cinzaC'), ('pedra', 8, 'cremeM')]
def murete(x):   # muro=altura:cor grade=altura:cor; cobogo = blocos vazados em cima do muro
    m = re.search(r'(?:^|\s)muro=([\d.]+):(\S+)', x)
    if not m: return None
    h, c = float(m.group(1)), m.group(2); k = 0
    for a, q, b in MURO_K:
        if c.startswith(a): k, c = q, b if c in ('marm', 'pedra', a) else c; break
    g = re.search(r'(?:^|\s)grade=([\d.]+):(\S+)', x)
    if 'cobogo' in x: return [h, c, k, 'cob', 'bco', .5]
    if g: gh = float(g.group(1)); return [h, c, k, 'fen' if gh > .42 else 'fen2', APEL.get(g.group(2), g.group(2)), gh]
    return [h, c, k, None, 'preto']
APEL = {'branco': 'bco', 'preta': 'preto'}
PECA = {'v': 'w', 'aw': 'a', 'farmacia': 'V V'}
def le(resto):
    v = {'E': {}}
    for k, s in re.findall(r'\bE(\d+)="([^"]*)"', resto): v['E'][int(k)] = ' '.join(PECA.get(t, t) for t in re.sub(r'([\[\]{}|])', r' \1 ', s).split()).replace(' | ', '|').replace('[ ', '[').replace(' ]', ']').replace('{ ', '{').replace(' }', '}').strip(' ') + ('' if s.strip()[-1:] != '|' else '')
    x = re.sub(r'\bE\d+="[^"]*"', ' ', resto); m = murete(x)
    if m: v['m'] = m; x = re.sub(r'(?:^|\s)(muro|grade)=\S+', ' ', x)
    for k, s in re.findall(r'(?:^|\s)(n|h|r|tc|p|w2|w|az|b|f|u|g|d|v|pil|gr|G|zul)=(\S+)', x): v[k] = s.rstrip(',') if k == 'b' else re.sub(r':[\d.]+$', '', s.rstrip(','))
    x = re.sub(r'(?:^|\s)(n|h|r|tc|p|w2|w|az|b|f|u|g|d|v|pil|gr|G|zul)=(\S+)', ' ', x); x = re.sub(r'\s+', ' ', x).strip(); v['x'] = x
    return v
casas = {}; volta = 0
for ln in open(NOTAS):
    if '2.ª volta' in ln: volta = 1
    m = CASA.match(ln.strip())
    if m:
        for i in map(int, m.group(1).split(',')): casas.setdefault(i, []).append({**le(m.group(2)), 'volta': volta})

def junta(L):
    L = sorted(L, key=lambda v: (-v['volta'], -len(json.dumps(v))))  # manda a visita mais recente e, dentro dela, a nota mais completa
    o = {**L[0], 'E': dict(L[0]['E'])}
    for v in L[1:]:
        for k, s in v.items():
            if k == 'E':
                for e, t in s.items(): o['E'].setdefault(e, t)
            elif k != 'x': o.setdefault(k, s)
    return o
IGNORA = {2505: 1, 2663: 1, 2575: 1}  # segunda nota do mesmo número, vista de longe: fica a primeira
VIS = {i: junta(L[:1] if i in IGNORA else L) for i, L in casas.items()}

def fim(i, v):
    x = v.pop('x', ''); o = {'n': int(v.get('n', 1))}
    h = float(v['h']) if 'h' in v else {1: 3.75, 2: 6.55, 3: 9.5, 4: 12.4, 5: 14.7}[o['n']] + ((i * 37) % 11 - 5) * .04
    B[i][1] = round(h * 10)
    r = v.get('r', 'gable'); o['r'] = 'hip' if r == 'mansarda' else r
    if r == 'mansarda': o['luc'] = 1
    if 'tc' in v: o['tc'] = v['tc']
    if 'p' in v or r == 'flat':
        o['p'] = float(v.get('p', .5))
        if 'balaustr' in x and 'pinha' in x or 'pinha' in x or 'pináculo' in x: o['pb'] = 1
    if re.search('beirado largo', x): o['ov'] = .65
    for k in ('w', 'w2', 'az', 'f', 'pil'):
        if k in v: o[k] = v[k]
    if 'mosaico' in o.get('w', ''): o['w'] = '#c9a996'
    if 'cunhais ocre' in x or 'cunhal ocre' in x: o['pil'] = 'ocreV'
    if 'cunhal bege' in x: o['pil'] = 'beige'
    if 'b' in v:
        b = v['b'].split(':'); o['b'] = [b[0], float(b[1]) if len(b) > 1 else .7]
    # portadas, portas, garagens, grades
    pt = re.search(r'portadas ' + COR, x)
    for k in ('u', 'g'):
        if k in v:
            s = v[k]
            if s.startswith('win'): a, _, b = s.partition('.'); o[k] = [a, b or 'bco']
            else: o[k] = ['winE', s]
        elif pt: o[k] = ['winC' if cor(pt.group(1)) == 'bco' else 'winE', cor(pt.group(1))]
        elif re.search(r'(^|[ ,])verde([ ,]|$)', x) and k == 'u': o[k] = ['winE', 'verde']
    if 'janelas castanhas' in x: o['u'] = o['g'] = ['winD', 'castanho']
    if 'janelas verdes' in x: o['u'] = o['g'] = ['winD', 'verde']
    if 'janelas vermelhas' in x: o['u'] = ['winD', 'vermelho']
    if 'tapadas a bege' in x: o['u'] = o['g'] = ['winC', 'bege']
    q = re.search(r'portas? (?:e portadas? )?(?:azuis|azul)', x)
    q2 = re.search(r'portas? (?:dupla\w* |de ferro |trabalhada |exterior )?' + COR, x)
    if 'd' in v: o['d'] = v['d']
    elif q: o['d'] = 'azulP'
    elif q2: o['d'] = cor(q2.group(1))
    elif 'u' in o and o['u'][0] == 'winE': o['d'] = o['u'][1]
    q = re.search(r'(?:garage\w*|port[aã]o grande|portão)(?: de \w+| duas folhas| grande)? ' + COR, x)
    if 'G' in v: o['G'] = cor(v['G'])
    elif q: o['G'] = cor(q.group(1))
    if 'tijoleira' in x: o['tg'] = 1
    if 'v' in v: a, _, b = v['v'].partition('.'); o['v'] = [a, b or 'preto']
    elif re.search('parapeito (branco )?cheio', x): o['v'] = ['cheio', 'oliva' if 'oliva' in x else 'branco' if 'branco' in x else 'w']
    if 'gr' in v: o['gr'] = v['gr']
    elif re.search(r'grades de ferro no r/c|com grades', x): o['gr'] = 'preto'
    q = re.search(r'toldos? (?:às riscas )?' + COR, x)
    if q: o['aw'] = [cor(q.group(1)), 1 if re.search(r'no 1\.º|nas varandas', x) else 0]
    if 'telhadinho' in x: o['tj'] = 1
    q = re.search(r'escadas? exterior\w*(?: à (direita|esquerda))?', x)
    if q: o['es'] = 'e' if q.group(1) == 'esquerda' else 'd'
    if re.search(r'\bAC\b', x): o['ac'] = 1
    if 'santo' in x: o['st'] = 1
    if 'vasos' in x or 'flores' in x: o['vs'] = 1
    if re.search('pilar|colun', x): o['co'] = 1
    if re.search('gast|cair|caído', x): o['old'] = 1
    if 'arcos' in x: o['arc'] = 1
    m = v.get('m') or muro(x)
    if m: o['m'] = m
    if 'lanterna' in x: o['lan'] = 1
    if 'chamin' in x: o['ch'] = 1
    if 'beirado' in x and 'largo' not in x: o['be'] = 1
    if 'zul' in v: o['w2'] = v['zul']
    j = [n for n, q in (('laranja', 'laranjeir'), ('palma', 'palmeir'), ('sebe', r'sebes?\b'), ('arb', 'arbusto'), ('arau', 'araucária'), ('arv', r'árvores?\b')) if re.search(q, x)]
    if j: o['j'] = j
    if v['E']: o['E'] = {str(k): re.sub(r'\bfarmacia\b', 'V V', s) for k, s in v['E'].items()}
    return o
OUT = {i: fim(i, v) for i, v in VIS.items()}

# As paredes foram anotadas a partir de vistas à sombra: clarear um pouco as cores escritas em número
def claro(c, k=.17):
    if not c or c[0] != '#': return c
    v = [int(c[j:j+2], 16) for j in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(round(a + (255 - a) * k) for a in v)
for o in OUT.values():
    for k in ('w', 'w2'):
        if k in o: o[k] = claro(o[k])

# ---------- geometria: uma casa que são duas, e esquinas redondas
def pol(i): c = B[i][4]; return [(c[2 * k] / 10, c[2 * k + 1] / 10) for k in range(len(c) // 2)]
def arestas(i):
    P = pol(i); fl = B[i][3]; en = B[i][5]; e = 0; A = []
    for k in range(len(P)):
        s = None
        if fl[k] == '2': s = en[4 * e:4 * e + 4]; e += 1
        A.append([P[k], P[(k + 1) % len(P)], fl[k], s])
    return A
def grava(i, A, base=None):
    b = [*(base or B[i])]; b[3] = ''.join(a[2] for a in A); b[4] = [round(v * 10) for a in A for v in a[0]]; b[5] = [round(v) for a in A if a[2] == '2' for v in a[3]]; return b
def lerp(p, q, t): return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
def parte(i, k, d, novo, V1=None):
    '''corta a casa i a d metros do início da parede k; a parte de lá fica com um número novo (as paredes guardam o número antigo em E)'''
    A = arestas(i); p, q = A[k][0], A[k][1]; L = math.dist(p, q); ux, uz = (q[0] - p[0]) / L, (q[1] - p[1]) / L; m = lerp(p, q, d / L); nx, nz = -uz, ux
    PG = Polygon([a[0] for a in A]); C = LineString([(m[0] - nx * 60, m[1] - nz * 60), (m[0] + nx * 60, m[1] + nz * 60)]); G = [g for g in corta(PG, C).geoms if g.area > 4]
    if len(G) != 2: print('corte falhou', i, len(G)); return None
    perto = Point(lerp(p, q, d / L * .5)); G.sort(key=lambda g: g.distance(perto)); R = []
    for g in G:
        c = list(g.exterior.coords)[:-1]; or0 = Polygon([a[0] for a in A]).exterior.is_ccw
        if g.exterior.is_ccw != or0: c = c[::-1]
        S = []; mapa = {}
        for a, b in zip(c, c[1:] + c[:1]):
            if math.dist(a, b) < .05: continue
            M = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); o = min(range(len(A)), key=lambda t: LineString([A[t][0], A[t][1]]).distance(M)); w = LineString([A[o][0], A[o][1]])
            if w.distance(M) > .08: S.append([a, b, '1', None]); continue
            s = A[o][3]; mapa[len(S)] = o
            if s: L2 = w.length; f = lambda t: s[1] + (s[2] - s[1]) * w.project(Point(t)) / L2; s = [s[0], f(a), f(b), s[3]]
            S.append([a, b, A[o][2], s])
        R.append((S, mapa))
    j = len(B); velho = [*B[i]]; B[i] = grava(i, R[0][0]); B.append(grava(i, R[1][0], velho))
    for l in T['shops']:
        if l[2] == i:
            inv = {o: s for s, o in R[0][1].items()}; inv1 = {o: s for s, o in R[1][1].items()}
            if l[3] == k and l[4] / 10 > d: l[2], l[3], l[4] = j, inv1[k], round(l[4] - d * 10)
            elif l[3] in inv: l[3] = inv[l[3]]
            elif l[3] in inv1: l[2], l[3] = j, inv1[l[3]]
    def em(E, mp): return {str(s): E[o] for s, o in mp.items() if o in E}
    OUT[i] = {**OUT[i], **(V1 or {})}; E0 = {int(a): b for a, b in OUT[i].get('E', {}).items()}; OUT[i]['E'] = em(E0, R[0][1]); h = novo.pop('h', None); En = {int(a): b for a, b in novo.pop('E', {}).items()}; OUT[j] = {**novo, 'E': em(En, R[1][1])}
    if h: B[j][1] = round(h * 10)
    if V1 and 'h' in V1: B[i][1] = round(OUT[i].pop('h') * 10)
    return j
def redonda(i, v, r=2.2, n=5):
    '''arredonda o vértice v (início da parede v)'''
    A = arestas(i); K = len(A); a, b = A[(v - 1) % K], A[v]; p = b[0]; la, lb = math.dist(a[0], a[1]), math.dist(b[0], b[1]); r = min(r, la * .45, lb * .45); s, e = lerp(p, a[0], r / la), lerp(p, b[1], r / lb)
    pts = [lerp(lerp(s, p, t / n), lerp(p, e, t / n), t / n) for t in range(n + 1)]; novas = [[pts[t], pts[t + 1], '1', None] for t in range(n)]
    def corta_s(x, p0, p1):
        if x[3]:
            L = math.dist(x[0], x[1]); f = lambda t: x[3][1] + (x[3][2] - x[3][1]) * math.dist(x[0], t) / L; return [p0, p1, x[2], [x[3][0], f(p0), f(p1), x[3][3]]]
        return [p0, p1, x[2], None]
    A2 = [*A]; A2[(v - 1) % K] = corta_s(a, a[0], s); A2[v] = corta_s(b, e, b[1]); mapa = {}; S = []
    for k in range(K):
        if k == v:
            for q in novas: S.append(q)
        mapa[k] = len(S); S.append(A2[k])
    if v == 0: S = S[n:] + S[:n] if False else S
    B[i] = grava(i, S); o = OUT.setdefault(i, {}); o['E'] = {str(mapa[int(k)]): t for k, t in o.get('E', {}).items()}; o['red'] = [mapa[v] - n, n]
    for l in T['shops']:
        if l[2] == i:
            if l[3] == v: l[4] = max(10, round(l[4] - r * 10))
            l[3] = mapa[l[3]]
def canto(i, *ruas):
    '''vértice entre as paredes viradas para duas ruas'''
    A = arestas(i); K = len(A)
    for v in range(K):
        a, b = A[(v - 1) % K], A[v]; na = N[a[3][0]] if a[3] and a[3][0] >= 0 else None; nb = N[b[3][0]] if b[3] and b[3][0] >= 0 else None
        if {na, nb} == set(ruas): return v
    print('sem canto', i, [(a[2], a[3] and N[a[3][0]], round(math.dist(a[0], a[1]), 1)) for a in A]); return None

def fecha_lados(T):
    '''onde o vizinho ficou sem quintal, a ponta do muro de frente volta para a própria casa por um muro de lado'''
    S = []; pts = lambda g: [(g[k] / 10, g[k+1] / 10) for k in range(1, len(g) - 1, 2)]
    for i, g in enumerate(T['gw']): p = pts(g); S += [(p[a], p[a+1], i) for a in range(len(p) - 1)]
    S += [((g[2] / 10, g[3] / 10), (g[4] / 10, g[5] / 10), -1) for g in T['gates']]
    for w in T['walls']: p = pts(w); S += [(p[a], p[a+1], -1) for a in range(len(p) - 1)]
    casas = [[(b[4][k] / 10, b[4][k+1] / 10) for k in range(0, len(b[4]) - 1, 2)] for b in T['b']]
    for c in casas: S += [(c[a], c[(a + 1) % len(c)], -2) for a in range(len(c))]
    def d(P, a, b):
        L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 or 1e-9; u = max(0, min(1, ((P[0] - a[0]) * (b[0] - a[0]) + (P[1] - a[1]) * (b[1] - a[1])) / L)); q = (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); return math.dist(P, q), q
    novos = []
    for i, g in enumerate(T['gw']):
        p = pts(g); casa = g[0] // 20 - 1
        for E, F in ((p[0], p[1]), (p[-1], p[-2])):
            if any(j != i and d(E, a, b)[0] < .4 for a, b, j in S if abs(a[0] - E[0]) + abs(a[1] - E[1]) < 220): continue
            L = math.dist(E, F) or 1e-9; best = None
            c = casas[casa]; n = (-(E[1] - F[1]) / L, (E[0] - F[0]) / L)
            for s in (1, -1):  # a direito, para o lado da casa
                if ((sum(q[0] for q in c) / len(c) - E[0]) * n[0] + (sum(q[1] for q in c) / len(c) - E[1]) * n[1]) * s < 0: continue
                n = (n[0] * s, n[1] * s)
                for a, b, j in S:
                    if j != -2: continue
                    den = n[0] * (b[1] - a[1]) - n[1] * (b[0] - a[0])
                    if abs(den) < 1e-9: continue
                    t = ((a[0] - E[0]) * (b[1] - a[1]) - (a[1] - E[1]) * (b[0] - a[0])) / den; u = ((a[0] - E[0]) * n[1] - (a[1] - E[1]) * n[0]) / den
                    if .2 < t < 12 and -.02 <= u <= 1.02 and (best is None or t < best[0]): best = (t, (E[0] + n[0] * t, E[1] + n[1] * t))
            m = min((d(E, c[a], c[(a + 1) % len(c)]) for a in range(len(c))), key=lambda t: t[0])
            if best is None or m[0] < best[0] * .8: best = m
            if best[0] >= 12: best = min((d(E, a, b) for a, b, j in S if j == -2 and abs(a[0] - E[0]) + abs(a[1] - E[1]) < 220), key=lambda t: t[0])
            if best[0] < 12: novos.append([14 + 20 * (casa + 1), *(round(v * 10) for v in (*E, *best[1]))])
            print('lado do quintal fechado: casa', casa, '%.1f,%.1f' % E, '%.1f m' % best[0])
    T['gw'] += novos

if __name__ == '__main__':
    exec(open('/home/user/scripts/vis_extra.py').read())
    for i, o in OUT.items():   # paredes encostadas no mapa, mas que se veem da rua: passam a parede livre
        fl = list(B[i][3])
        for k, t in o.get('E', {}).items():
            if int(k) < len(fl) and fl[int(k)] == '0' and re.search(r'[a-zA-Z]', t): fl[int(k)] = '1'
        B[i][3] = ''.join(fl)
    T['vis'] = {str(i): o for i, o in OUT.items()}
    # prédios sem quintal à frente, e árvores de rua vistas (ou não) no sítio
    SEM = {3052, 3001, 3002, 3043, 2481, 2547, 1640, 1642, 2066, 2459, 2065, 696, 794, 812} | {s[2] for s in T['shops']}  # prédios e lojas sem quintal à frente
    T['gw'] = [g for g in T['gw'] if g[0] // 20 - 1 not in SEM]; T['gates'] = [g for g in T['gates'] if g[0] // 20 - 1 not in SEM]
    fecha_lados(T)
    perto = lambda t, P, r: any(math.hypot(t[0] / 10 - x, t[1] / 10 - z) < r for x, z in P)
    T['trees'] = [t for t in T['trees'] if not perto(t, [(461.1, -799.1), (461.3, -810.1), (462.1, -825.2), (663.7, -432.8), (670.7, -425.7)], 2.2)]
    T['trees'] = [t for t in T['trees'] if not perto(t, [(311.8, -663.3)], 14.5) and not edits.FEIRA.contains(Point(t[0] / 10, t[1] / 10)) and not (1120 < t[0] < 1825 and 2050 < t[1] < 2680)]  # depósitos de água e Campo da Feira têm árvores próprias
    for t in T['trees']:
        if perto(t, [(613.8, -485.1), (618, -479.9), (635.6, -461.7), (640.1, -457.1), (647.1, -450), (654.1, -442.8), (663.7, -432.8), (670.7, -425.7)], 1.6): t[2] = 5
    json.dump(T, open(F, 'w'), separators=(',', ':'), ensure_ascii=False)
    print('casas com notas', len(OUT), 'edifícios', len(B), 'KB', round(len(json.dumps(T['vis'], ensure_ascii=False)) / 1024))
