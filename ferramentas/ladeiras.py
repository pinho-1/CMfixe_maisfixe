# Inclinação das ruas fora da parte velha. O relevo do mapa vem do SRTM, alisado, e por isso achatava ladeiras e, à volta dos recintos planos, inventava rampas.
# Compara-se cada troço de rua (40 m) com dois satélites: SRTM (1") e Copernicus DEM GLO-30. Só se mexe onde os dois dizem o mesmo, e só até ao mais moderado dos dois.
# OLHO: ruas acertadas pelo que se vê na rua, em %, como em relevo.py. Os sítios feitos à medida (casas próprias, praças, escola, castelo...) ficam como estão.
# uso: python3 ladeiras.py town.json pasta-com-os-dem   (uma só vez por mapa: T['ladeiras'])
import json, math, sys, re, glob, gzip, os, numpy as np, tifffile
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
OLHO = [  # nome, de, até, % (positivo: sobe de um para o outro)
 ('Rua Doutor Tello da Gama', (83, -482), (90, -565), 4.2), ('Rua Doutor Tello da Gama', (90, -565), (113, -646), 1.3), ('Rua Doutor Tello da Gama', (133, -703), (152, -760), 2.4), ('Rua Doutor Tello da Gama', (152, -760), (170, -815), 4), ('Rua Doutor Tello da Gama', (170, -815), (186, -863), 2.5), ('Rua Doutor Tello da Gama', (186, -863), (195, -900), 2.2),
 ('Avenida dos Bombeiros Voluntários', (610, 20), (700, 40), -1.2), ('Estrada das Poças', (200, 238), (143, 274), -3),
]
EXTRA = [(-330, -178, 100, 290), (-180, 60, -60, 260), (160, 212, 125, 207), (-60, 160, -260, -140)]   # castelo, centro velho (já tratado em relevo.py), Porta da Vila, jardim
LIVRE = [(100, 181, -845, -740)]   # rotunda da Avenida António Sérgio: tem coordenadas escritas, mas segue o chão
AQUI = os.path.dirname(os.path.abspath(__file__))

def satelites(D):
    r = np.frombuffer(gzip.open(D + 'N39W008.hgt.gz').read(), '>i2'); m = int(math.sqrt(r.size)); r = gaussian_filter(r.reshape(m, m).astype(float), .7); c = []
    for l in (39, 38): t = tifffile.TiffFile(D + f'dem_N{l}_00_W008_00.tif').pages[0]; c.append((gaussian_filter(t.asarray().astype(float), .8), t.tags['ModelPixelScaleTag'].value, t.tags['ModelTiepointTag'].value))
    def bil(A, fx, fy): i, j = min(max(int(fx), 0), A.shape[1] - 2), min(max(int(fy), 0), A.shape[0] - 2); a, b = fx - i, fy - j; return A[j, i] * (1 - a) * (1 - b) + A[j, i + 1] * a * (1 - b) + A[j + 1, i] * (1 - a) * b + A[j + 1, i + 1] * a * b
    def cop(x, z): la, lo = 39.0128 - z / 110990, -7.0695 + x / 86498; A, s, p = c[0] if la >= 39.0002 else c[1]; return bil(A, (lo - p[3]) / s[0] - .5, (p[4] - la) / s[1] - .5)
    def srtm(x, z): la, lo = 39.0128 - z / 110990, -7.0695 + x / 86498; return bil(r, (lo + 8) * (m - 1), (40 - la) * (m - 1))
    return cop, srtm

def corrige(T, D, conta=print):
    n = T['n'] + 1; C, X0, Z0 = T['size'] / T['n'], T['x0'], T['z0']; H = np.array(T['h'], float).reshape(n, n) / 50; h = H.ravel(); cop, srtm = satelites(D)
    # o que fica quieto: casas com desenho próprio e tudo o que tem coordenadas escritas no código, mais a margem do mapa
    F = np.ones((n * 2, n * 2), bool); g = lambda v, o: int(round((v - o) / C * 2))
    def ponto(x, z):
        i, j = g(x, X0), g(z, Z0)
        if 0 <= i < 2 * n and 0 <= j < 2 * n: F[j, i] = 0
    for a, b, c, d in EXTRA: F[max(0, g(c, Z0)):g(d, Z0) + 1, max(0, g(a, X0)):g(b, X0) + 1] = 0
    for k in range(2 * n): F[k, :3] = F[k, -5:] = F[:3, k] = F[-5:, k] = 0
    J = AQUI + '/../game/js/'
    for f in glob.glob(J + '*.js'):
        if os.path.basename(f) in ('caia.js', 'barragem.js', 'sunset.js', 'util.js', 'atlas.js', 'game.js', 'missions.js'): continue
        for a, b in re.findall(r'\[(-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)[\],]', open(f).read()):
            a, b = float(a), float(b)
            if (abs(a) > 60 or abs(b) > 60) and -1400 < a < 1400 and -1600 < b < 1200: ponto(a, b)
    S = open(J + 'places.js').read() + open(J + 'saude.js').read(); ids = {int(k) for k in re.findall(r'[{ ,](\d{2,4}): ?\{', S)}; ids |= {v for v in T['hero'].values() if isinstance(v, int)}
    for i in ids:
        if i < len(T['b']):
            c = T['b'][i][4]; P = [(c[k] / 10, c[k + 1] / 10) for k in range(0, len(c), 2)]
            for p, q in zip(P, P[1:] + P[:1]):
                for t in np.linspace(0, 1, max(2, int(math.dist(p, q) / 5))): ponto(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
    for a, b, c, d in LIVRE: F[g(c, Z0):g(d, Z0) + 1, g(a, X0):g(b, X0) + 1] = 1
    dist = distance_transform_edt(F)[::2, ::2] * C / 2; s_ = np.clip((dist - 9) / 28, 0, 1)
    def w4(x, z):
        fx, fz = (x - X0) / C, (z - Z0) / C; i, j = min(int(fx), n - 2), min(int(fz), n - 2); fx -= i; fz -= j
        return [(j * n + i, (1 - fx) * (1 - fz)), (j * n + i + 1, fx * (1 - fz)), (j * n + n + i, (1 - fx) * fz), (j * n + n + i + 1, fx * fz)]
    alt = lambda p: sum(h[k] * w for k, w in w4(*p)); R, K, V, B = [], [], [], []; r = 0
    def eq(t, b, w):
        nonlocal r
        for k, v in t: R.append(r); K.append(k); V.append(v * w)
        B.append(b * w); r += 1
    for j in range(n):
        for i in range(n):
            s = s_[j, i]; k = j * n + i; eq([(k, 1)], 0, 50 if s <= 0 else .03 + .5 * (1 - s))
            if 0 < i < n - 1 and 0 < j < n - 1 and s > 0: eq([(k - 1, 1), (k + 1, 1), (k, -2)], 0, .4); eq([(k - n, 1), (k + n, 1), (k, -2)], 0, .4); eq([(k, 1), (k + n + 1, 1), (k + 1, -1), (k + n, -1)], 0, .4)
    feitas, tro = [], []
    for a in T['roads']:
        P = [(a[7][k] / 10, a[7][k + 1] / 10) for k in range(0, len(a[7]), 2)]; L = sum(math.dist(p, q) for p, q in zip(P, P[1:])); nome = T['names'][a[5]] if a[5] >= 0 else ''
        if L < 10 or a[2] in ('footway', 'path', 'steps', 'pedestrian'): continue
        m = max(1, round(L / 13)); ac = [0]
        for p, q in zip(P, P[1:]): ac.append(ac[-1] + math.dist(p, q))
        def em(d):
            d = min(max(d, 0), L); i = min(np.searchsorted(ac, d, 'right') - 1, len(P) - 2); t = (d - ac[i]) / max(1e-6, ac[i + 1] - ac[i]); return P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t
        Q = [em(L * i / m) for i in range(m + 1)]; tot = alt(Q[-1]) - alt(Q[0])
        for i, (p, q) in enumerate(zip(Q, Q[1:])):
            l = L / m; t = list(w4(*q)) + [(k, -v) for k, v in w4(*p)]; tem = alt(q) - alt(p)
            alvo = None; M = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            for o in OLHO:
                if o[0] != nome: continue
                x, z = o[2][0] - o[1][0], o[2][1] - o[1][1]; D3 = math.hypot(x, z); t0 = ((M[0] - o[1][0]) * x + (M[1] - o[1][1]) * z) / D3 ** 2; f = abs((M[0] - o[1][0]) * z - (M[1] - o[1][1]) * x) / D3
                if -.02 < t0 < 1.02 and f < 12: alvo = o[3] * (1 if (q[0] - p[0]) * x + (q[1] - p[1]) * z > 0 else -1); feitas.append(o)
            if alvo is not None: eq(t, alvo / 100 * l - tem, 4); continue
            c = (i + .5) * l; u, v = em(c - 20), em(c + 20); D2 = max(20, math.dist(u, v)); j0 = (alt(v) - alt(u)) / D2; e1, e2 = (cop(*v) - cop(*u)) / D2 - j0, (srtm(*v) - srtm(*u)) / D2 - j0; e = 0
            if e1 * e2 > 0: e = math.copysign(max(0, min(abs(e1), abs(e2)) - .006), e1); e = max(-.07, min(.07, e))
            if L < 30: e *= .5
            eq(t, e * l, 2.4 if e else .7); tro.append((e, nome, p, q))
    A = coo_matrix((V, (R, K)), (r, n * n)).tocsr(); d = spsolve((A.T @ A).tocsc(), A.T @ np.array(B)); d[np.abs(d) < .01] = 0; h2 = h + d
    falta = [s for s in OLHO if s not in feitas]
    if falta: conta('por encontrar:', falta)
    T['h'] = [int(round(v * 50)) for v in h2]; T['ladeiras'] = 1; conta('correção: de %.1f a %.1f m; pontos com mais de 20 cm: %d de %d; mais de 1 m: %d' % (d.min(), d.max(), (abs(d) > .2).sum(), d.size, (abs(d) > 1).sum())); return d.reshape(n, n), s_
if __name__ == '__main__':
    T = json.load(open(sys.argv[1]))
    if T.get('ladeiras'): print('as ladeiras já estão no relevo'); sys.exit()
    d, s = corrige(T, sys.argv[2].rstrip('/') + '/'); np.save('/tmp/lad.npy', d); np.save('/tmp/lads.npy', s); json.dump(T, open(sys.argv[3] if len(sys.argv) > 3 else sys.argv[1], 'w'), separators=(',', ':'), ensure_ascii=False)
