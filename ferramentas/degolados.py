"""Degolados e a estrada até lá. Escreve game/data/degolados.json e degolados.jpg.
Partida: ruas, casas, muros e números de porta do OpenStreetMap e o traçado da ER/EN 371 (OSRM), em dados/degolados.json; o relevo SRTM (dados/N39W008.hgt.gz); as cores e os feitios das casas
vêm do que se viu, rua a rua, no Street View e na vista de satélite (notas/degolados.md). Coordenadas do jogo: x para este, z para sul, metros; altura 0 = 235 m.
Escala (pedido do Ivan, 29/12/2026): do centro da vila a Degolados são 7544 m de estrada; no jogo são 63 % disso, 4753 m. A vila e a aldeia estão à escala 1:1; quem encolhe (k) é a
estrada entre as duas, com o mesmo feitio. Para mudar a distância: ESCALA."""
import json, math, os, base64, gzip, random, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
ESCALA = .63; A = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(A, '..', 'game', 'data', '')
D = json.load(open(os.path.join(A, 'dados', 'degolados.json'))); t = D['t']; tn = json.load(open(G + 'town.json')); Q = tn['q']
P = lambda lo, la: ((lo + 7.0695) * 86498, (39.0128 - la) * 110990)
R = [P(t[i], t[i + 1]) for i in range(0, len(t), 2)]; S = [0]
for a, b in zip(R, R[1:]): S.append(S[-1] + math.dist(a, b))
comp = lambda q: sum(math.dist(a, b) for a, b in zip(q, q[1:])); par = lambda c, e=.1: [(c[i] * e, c[i + 1] * e) for i in range(0, len(c), 2)]
def corre(L, s):
    for a, b in zip(L, L[1:]):
        d = math.dist(a, b)
        if s <= d: return (a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d)
        s -= d
    return L[-1]
perto = lambda L, q: min((math.dist(corre(L, s), q), s) for s in np.arange(0, comp(L), 2))[1]
N0 = 4; n0 = tuple(v / 10 for v in tn['nodes'][N0]); O2 = P(-7.1214, 39.0608)                      # nó onde a EN 371 sai do mapa da vila; origem da aldeia
# --- ruas da aldeia: troços entre cruzamentos, em metros a partir da origem
ENT = next(r for r in D['r'] if r[0] == 'primary' and len(r[2]) == 30); ent = par(ENT[2]); ie = min(range(len(ent)), key=lambda i: abs(math.dist(ent[i], (188, 312)))); E0 = ent[ie]      # a partir daqui a estrada já é 1:1
s0 = perto(R, n0); s1 = perto(R, (O2[0] + E0[0], O2[1] + E0[1])); local = S[-1] - s1; k = (ESCALA * S[-1] - s0 - local) / (s1 - s0)
real = [n0] + [r for r, s in zip(R, S) if s0 + 30 < s < s1 - 30] + [(O2[0] + E0[0], O2[1] + E0[1])]; est = [(n0[0] + (p[0] - n0[0]) * k, n0[1] + (p[1] - n0[1]) * k) for p in real]
o = (round(float(est[-1][0] - E0[0]), 1), round(float(est[-1][1] - E0[1]), 1)); est[-1] = (o[0] + E0[0], o[1] + E0[1]); loc = lambda q: [(o[0] + x, o[1] + z) for x, z in q]
print('real', round(S[-1]), 'vila', round(s0), 'aldeia', round(local), 'k', round(k, 3), 'no jogo', round(s0 + comp(est) + local), 'origem', o)
X0, X1, Z0, Z1, C = -3400, -1000, -4000, -1600, 12.5; NX, NZ = int((X1 - X0) / C), int((Z1 - Z0) / C); passo = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ate(L, X, Z):
    r = np.full(np.shape(X), 1e9)
    for (ax, az), (bx, bz) in zip(L, L[1:]): dx, dz = bx - ax, bz - az; t = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz or 1), 0, 1); r = np.minimum(r, np.hypot(X - ax - dx * t, Z - az - dz * t))
    return r
# --- relevo
DEM = np.frombuffer(gzip.open(os.path.join(A, 'dados', 'N39W008.hgt.gz')).read(), '>i2'); ND = int(len(DEM) ** .5); DEM = gaussian_filter(DEM.reshape(ND, ND).astype(float), 1.5)
rbf = lambda x, z: map_coordinates(DEM, [(40 - 39.0128 + z / 110990) * (ND - 1), (.9305 + x / 86498) * (ND - 1)], order=1, mode='nearest') - 235
X, Z = np.meshgrid(X0 + np.arange(NX + 1) * C, Z0 + np.arange(NZ + 1) * C); U, V = X - o[0], Z - o[1]
fora = rbf(n0[0] + (X - n0[0]) / k, n0[1] + (Z - n0[1]) / k); cel_ = rbf(U + O2[0], V + O2[1]); d = np.hypot(U, V); h = fora + (cel_ - fora) * (1 - passo(430, 640, d)); h = gaussian_filter(h, 1.1)
# as beiras cosem com o que já lá está: a vila a sul, o campo da barragem a poente e o do lado da Enxara a nascente
TH = np.array(tn['h'], float).reshape(225, 225) / 50; cj = json.load(open(G + 'caia.json')); B = open(G + 'caia.bin', 'rb').read(); of = (cj['nx'] + 1) * (cj['nz'] + 1) * 2; CL = np.frombuffer(B[of:of + (cj['fn'] + 1) * (cj['fm'] + 1) * 2], '<i2').reshape(cj['fm'] + 1, cj['fn'] + 1) / 50
ej = json.load(open(G + 'enxara.json')); EL = np.frombuffer(base64.b64decode(ej['fh']), '<i2').reshape(ej['fm'] + 1, ej['fn'] + 1) / 50; li = lambda M, x0, z0, c, x, z: map_coordinates(M, [(np.asarray(z, float) - z0) / c, (np.asarray(x, float) - x0) / c], order=1, mode='nearest')
def beira(x, z):      # altura do que está do lado de lá
    caia = li(CL, cj['fx0'], cj['fz0'], cj['f'], x, z); enx = li(EL, ej['fx0'], ej['fz0'], ej['f'], x, z); vila = li(TH, -1400, -1600, 12.5, x, z); return np.where(x < -1400, caia, np.where(z > -1600.1, vila, enx))
bx, bz = X.copy(), Z.copy(); ds = np.stack([X - X0, X1 - X, Z - Z0, Z1 - Z]); q = ds.argmin(0); D_ = ds.min(0); bx = np.where(q == 0, X0, np.where(q == 1, X1, X)); bz = np.where(q == 2, Z0, np.where(q == 3, Z1, Z)); w_ = [np.maximum(1e-3, v) ** -2. for v in ds]
alvo = (w_[0] * beira(np.full(X.shape, X0), Z) + w_[1] * beira(np.full(X.shape, X1), Z) + w_[2] * beira(X, np.full(X.shape, Z0)) + w_[3] * beira(X, np.full(X.shape, Z1))) / sum(w_); h = alvo + (h - alvo) * passo(0, 280, D_)
# o ribeiro, a sul da aldeia (satélite), e a estrada por cima dele
RIB = [(900, -90), (780, 15), (650, 45), (562, 57), (420, 52), (330, 62), (231, 72), (199, 84), (149, 106), (109, 113), (88, 121.5), (80, 127.5), (69, 131.5), (34, 148), (20, 152), (4, 155.6), (-39.7, 165), (-77, 175.3), (-108, 185.5), (-117, 189.5), (-157, 216), (-250, 252), (-325, 294), (-411, 315), (-501, 330), (-600, 400), (-700, 470)]
dr = ate(RIB, U, V); lin = map_coordinates(h, [(np.array([p[1] + o[1] for p in RIB]) - Z0) / C, (np.array([p[0] + o[0] for p in RIB]) - X0) / C], order=1, mode='nearest'); lin = np.minimum.accumulate(lin); wx = sum(np.exp(-((U - p[0]) ** 2 + (V - p[1]) ** 2) / 7000) * y for p, y in zip(RIB, lin)); ww = sum(np.exp(-((U - p[0]) ** 2 + (V - p[1]) ** 2) / 7000) for p in RIB); lr = np.where(ww > 1e-9, wx / np.maximum(ww, 1e-30), h)
h = np.where((dr < 40) & (D_ > 60), np.minimum(h, lr - 1.7 + np.maximum(dr - 5, 0) ** 1.35 * .075), h)
def assenta(L, meia, sai, sig):
    global h
    n = max(3, int(comp(L) / 6)); q = np.array([corre(L, comp(L) * i / n) for i in range(n + 1)]); y = gaussian_filter(map_coordinates(h, [(q[:, 1] - Z0) / C, (q[:, 0] - X0) / C], order=1, mode='nearest'), sig, mode='nearest')
    yy = np.zeros(X.shape); w = yy + 1e-30; dd = yy + 1e9
    for (a, c), v in zip(q, y): e = (X - a) ** 2 + (Z - c) ** 2; g = np.exp(-e / 98); yy += g * v; w += g; dd = np.minimum(dd, e)
    t = (1 - passo(meia, meia + sai, np.sqrt(dd))) * passo(0, 30, D_); h = h + (np.where(w > 1e-20, yy / w, h) - h) * t
cx0, cx1, cz0, cz1 = -400, 430, -440, 420; caixa = box(cx0, cz0, cx1, cz1); ruas = []
for cl, nm, c in D['r']:
    if cl == 'steps' and nm == 'Paredinha': continue      # as escadas fazem-se à mão
    if nm == 'Paredinha': c = [-819, -338, -770, -275, -624, -143, -372, 80]      # a rua fica por trás do muro alto
    c = [v for i in range(0, len(c), 2) for v in ((-286, 141) if c[i:i + 2] == [-310, 117] else (-533, -598) if c[i:i + 2] == [-521, -587] else c[i:i + 2])]      # a avenida é mais larga para poente: fica passeio para a paragem
    if 'Tello' in nm and c[-2:] == [-366, 73]: c = c[:-2] + [-372, 80]
    L = LineString(par(c))
    if cl == 'primary' and len(c) == 30: L = LineString(ent[ie:])
    L = L.intersection(caixa); L = [L] if L.geom_type == 'LineString' else [g for g in L.geoms if g.length > 25] if not L.is_empty else []
    for g in L: ruas.append([cl, nm, [tuple(round(v, 1) for v in p) for p in g.coords]])
# a N 371 para Arronches e a estrada do norte seguem até ao fim do mapa
for r in ruas:
    q = r[2]
    for e, f in ((0, 1), (-1, -2)):
        if (r[0] in ('primary',) and abs(q[e][0] - cx0) < 1) or (r[0] == 'unclassified' and abs(q[e][1] - cz0) < 1):
            ux, uz = q[e][0] - q[f][0], q[e][1] - q[f][1]; l = math.hypot(ux, uz); m = min((X0 + 4 - o[0] - q[e][0]) / (ux / l) if ux < 0 else 1e9, (Z0 + 4 - o[1] - q[e][1]) / (uz / l) if uz < 0 else 1e9); p = (round(q[e][0] + ux / l * m, 1), round(q[e][1] + uz / l * m, 1)); q.insert(0, p) if e == 0 else q.append(p)
assenta(est + loc(ent[ie + 1:]), 9, 34, 8)
for r in ruas: assenta(loc(r[2]), 4, 14, 3 if r[0] != 'primary' else 6)
# por baixo do Damas Bar o terreno fica de nível com a rua, para a sala não ter terra dentro
al_ = lambda x, z: float(map_coordinates(h, [[(z + o[1] - Z0) / C], [(x + o[0] - X0) / C]], order=1)[0]); fr_ = min(al_(14, -83), al_(20, -86.4), al_(26.5, -89.7))
for _ in range(60):
    for x_, z_ in ((8.3, -94), (12, -96), (16, -98), (20.9, -100.5), (23.5, -95), (11, -89), (17, -92)):
        e_ = al_(x_, z_) - fr_ + .12
        if e_ > 0:
            j_, i_ = (z_ + o[1] - Z0) / C, (x_ + o[0] - X0) / C; j0, i0 = int(j_), int(i_); v_, u_ = j_ - j0, i_ - i0; W_ = np.array([[(1 - u_) * (1 - v_), u_ * (1 - v_)], [(1 - u_) * v_, u_ * v_]]); h[j0:j0 + 2, i0:i0 + 2] -= e_ * W_ / (W_ ** 2).sum()
h[-1] = li(TH, -1400, -1600, 12.5, X[-1], Z[-1]); m = X[-1] < -1400; h[-1][m] = beira(X[-1][m], Z[-1][m])
TOT = S[-1]
# --- casas
CASAS = [dict(nome=b[0], n=b[1], P=Polygon(par(b[2])).buffer(0), c=par(b[2]) if b[2][:2] != b[2][-2:] else par(b[2])[:-1]) for b in D['b']]; CASAS = [c for c in CASAS if c['P'].within(caixa) and c['P'].area > 6 and c['nome'] != 'transformer_tower' and c['P'].distance(Point(207, -102)) > 1.5]
for i, c in enumerate(CASAS): c['id'] = str(i)
# correntezas que no mapa são um edifício só: (meio da frente, partes); as partes contam-se do poente para o nascente
PARTES = {'152': ((1, 100), [.5]), '110': ((-234, 181), [.5]), '201': ((-98, 125), [.5]), '202': ((-117, 133), [.35, .68]), '420': ((-137, 140), [.5]), '346': ((111, -146), [.2, .4, .6, .8]), '43': ((66, -198), [.25, .5, .75]), '372': ((-11, -97), [.5]), '417': ((148, -114), [.6])}
for i_, (m_, ts) in PARTES.items():
    c = next(c for c in CASAS if c['id'] == i_); q = list(c['P'].exterior.coords)[:-1]; j = min(range(len(q)), key=lambda e: math.dist(((q[e][0] + q[(e + 1) % len(q)][0]) / 2, (q[e][1] + q[(e + 1) % len(q)][1]) / 2), m_)); p_, r_ = q[j], q[(j + 1) % len(q)]
    if p_[0] > r_[0]: p_, r_ = r_, p_
    l_ = math.dist(p_, r_); dx, dz_ = (r_[0] - p_[0]) / l_, (r_[1] - p_[1]) / l_; bs = [-1] + [t_ * l_ for t_ in ts] + [l_ + 40]; k_ = CASAS.index(c); novas = []; bs[0] = -40
    for n_, (a_, b_1) in enumerate(zip(bs, bs[1:])):
        faixa_ = Polygon([(p_[0] + dx * s_ - dz_ * e_, p_[1] + dz_ * s_ + dx * e_) for s_, e_ in ((a_, -40), (b_1, -40), (b_1, 40), (a_, 40))]); g_ = c['P'].intersection(faixa_); g_ = max(g_.geoms, key=lambda e: e.area) if hasattr(g_, 'geoms') else g_; novas.append(dict(nome=c['nome'], n=c['n'], P=g_, c=list(g_.simplify(.05).exterior.coords)[:-1], id=f'{i_}.{n_}'))
    CASAS[k_:k_ + 1] = novas
# a casa por acabar da Rua Aurélio Martins, que o mapa não tem
CASAS.append(dict(nome='', n='', id='obra', P=Polygon([(128.9, -130), (135, -125), (140.2, -131.3), (134.1, -136.3)]), c=[(128.9, -130), (135, -125), (140.2, -131.3), (134.1, -136.3)]))
# o meio verdadeiro da rua, pelos sítios por onde o carro do Street View passou
N371 = [str(i) for i in range(284, 297)]      # casas da N 371 com quintal à frente
EIXO = {'Rua Dom Afonso Henriques': [(54, 81), (47.5, 84), (27.7, 90.4), (7.2, 95.1), (-2.8, 98.2), (-13.4, 101.3), (-22.5, 102.8), (-29.2, 106.2), (-39.2, 108.9), (-48.1, 111.4), (-57.7, 114.2), (-67, 117.5), (-76.5, 120.9), (-97.8, 128.6), (-107.1, 131.7), (-117.2, 135.3), (-133.3, 141.3), (-141.6, 145.3), (-150.1, 149.8), (-158.9, 154), (-168.1, 158.5), (-176.6, 163.8), (-185.7, 168.2), (-198.1, 171.2), (-208.3, 170.3), (-217.6, 168.8), (-225.3, 170.6), (-234.3, 174.4), (-252.4, 183.2), (-280.2, 200.1), (-324, 226)]}
for e_, meia in [(e, 2.45) for e in EIXO.values()] + [(r[2], 1.75) for r in ruas if r[1][:8] in ('Travessa', 'Traseira')] + [([(54, 81.4), (-27.8, 7.2)], 7.7)]:      # as casas do mapa que entram pela rua dentro recuam até à parede verdadeira
    fx_ = LineString(e_).buffer(meia, join_style=2, cap_style=2)
    for c in CASAS:
        if c['P'].intersection(fx_).area > .05 and c['id'] != '162' and (meia < 7 or c['id'] in N371):
            g_ = c['P'].difference(fx_); g_ = max(g_.geoms, key=lambda e: e.area) if hasattr(g_, 'geoms') else g_; g_ = g_.simplify(.35); c['P'], c['c'] = g_, list(g_.exterior.coords)[:-1]
exec(open(os.path.join(A, 'degolados_casas.py')).read()); exec(open(os.path.join(A, 'degolados_traseiras.py')).read())      # as casas, uma a uma: vis(); e as ruas de trás
p_ = Polygon([(-32.5, 13.6), (-36.9, 10.1), (-42, 15.8), (-36.4, 19.2)]).difference(unary_union([c['P'] for c in CASAS]).buffer(.03, join_style=2)); p_ = max(p_.geoms, key=lambda e: e.area) if hasattr(p_, 'geoms') else p_; CASAS.append(dict(nome='', n='', id='escada', P=p_, c=list(p_.simplify(.05).exterior.coords)[:-1])); CASA['escada'] = S(None, None, r='flat', p=.1, w='branco', u=['winE', 'creme'], hh=3.6, E='. w .')      # o bloco branco ao lado das escadas
SOBRE = traseiras(CASAS, CASA); D['m'] = [m if i != 13 else [m[0], [95, -807] + m[1][2:6]] for i, m in enumerate(D['m']) if i not in (0, 1, 5, 6, 10, 11)]      # os muros corridos do mapa dão lugar às garagens; o da N 371 é feito à parte
q_ = lambda L: [((x / 1.5 - 520) / 4.35 + 121, (y / 1.5 - 496) / 4.35 - 55.5) for x, y in L]      # da vista de cima para metros
for i_, L_, est_ in (('L1', [(528, 795), (560, 825), (538, 850), (506, 820)], S0(d='bco', E='. d', hh=2.8)), ('L2', [(868, 862), (912, 902), (872, 948), (826, 908)], S0(w='#c9c7c0', hh=3, E='')), ('L4', None, S0(w='brancoS', rv=15, G='#e9ebee', tc='cinza', hh=2.7, E='. G .') | T_), ('L3', [(720, 556), (770, 600), (748, 626), (698, 582)], S0(tc='vinho', hh=2.7, E='. d') | T_)):
    p_ = Polygon(q_(L_) if L_ else [(13.97, -83.18), (9.5, -80.7), (7.1, -85.1), (11.6, -87.6)]).difference(unary_union([c['P'] for c in CASAS]).buffer(.03)); p_ = max(p_.geoms, key=lambda e: e.area) if hasattr(p_, 'geoms') else p_; CASAS.append(dict(nome='', n='', id=i_, P=p_, c=list(p_.exterior.coords)[:-1])); CASA[i_] = est_
for L_ in ([(470, 728), (526, 790)], [(690, 612), (640, 668), (572, 742)], [(722, 868), (742, 890)], [(793, 928), (815, 950)], [(727, 830), (770, 845)], [(895, 790), (862, 822), (905, 858)], [(985, 872), (940, 912)]): D['m'].append(['wall', [round(v * 10) for p in q_(L_) for v in p]])      # muros dos terrenos à volta do largo
geo = [c['P'] for c in CASAS]; arv = STRtree(geo)
for ru, num, x, z in D['n']:
    p = Point(x / 10, z / 10); i = int(arv.nearest(p))
    if geo[i].distance(p) < 4: CASAS[i].setdefault('no', []).append((ru.strip(), num))
# largura de cada rua entre paredes: daí saem a faixa e os passeios
def largura(q):
    L = LineString(q); d = []
    for s in np.arange(3, L.length - 2, 5):
        a, b = L.interpolate(s), L.interpolate(min(L.length, s + .5)); l = math.hypot(b.x - a.x, b.y - a.y) or 1; nx, nz = -(b.y - a.y) / l, (b.x - a.x) / l; e = []
        for g in (1, -1):
            r = LineString([(a.x, a.y), (a.x + nx * g * 9, a.y + nz * g * 9)]); m = 9
            for i in arv.query(r): m = min(m, r.intersection(geo[i]).distance(a)) if r.intersects(geo[i]) else m
            e.append(m)
        d.append(e)
    d = np.array(d) if d else np.array([[4, 4]]); lado = [np.median(v[v < 9]) if (v < 9).sum() > 1 else 4.5 for v in d.T]; return sum(lado), lado
curto = {'Traseiras': 3.6, 'Paredinha': 3.4, 'Travessa': 3.8}
def cat(r):
    cl, nm, q = r; meio_ = Point(LineString(q).interpolate(.5, normalized=True)); tr_ = next((k for k, v in TRAS.items() if LineString(v['eixo']).distance(meio_) < 1.6), None) if cl == 'residential' and (not nm or 'Traseiras' in nm) and 'Tello' not in nm else None
    if tr_ and tr_ != 'E': return dict(w={'A': 4.2, 'B': 4.9, 'C': 2.7, 'D': 5}[tr_], k=5, pav=23, tras=1)
    if tr_: return dict(w=5.6, k=5, pav=25)
    if nm == 'Paredinha': return dict(w=2.7, k=5, pav=0)
    if cl in ('track', 'footway', 'steps'): return dict(w=3 if cl == 'track' else 1.8, k=2 if cl != 'steps' else 1, pav=0)
    if cl == 'primary': return dict(w=6.6, k=0, pav=23)
    W, _ = largura(q); w = min(6.6, max(3.6, W - 2.6 if W < 9 else W * .66))
    if any(nm.startswith(c) for c in curto): return dict(w=round(min(4.4, max(3, W - .8)), 1), k=5, pav=0)
    if 'Afonso Henriques' in nm: return dict(w=round(min(5.6, max(3.6, W - 1.4)), 1), k=1 if min(p[0] for p in q) > -60 else 5, pav=23)
    if 'Pinheiro' in nm: return dict(w=round(max(4.4, W - 1.2), 1), k=1, pav=23)
    return dict(w=round(w, 1), k=5, pav=25 if any(a in nm for a in ('Artur', 'Aur', 'Henrique', 'Dom Carlos', 'Largo Manuel')) else 23 if nm else 0)
for nm_, e_ in EIXO.items():
    E_ = LineString(e_); vs_ = {p for r in ruas if r[1] == nm_ for p in r[2]}; mv = {p: tuple(round(v, 1) for v in E_.interpolate(E_.project(Point(p))).coords[0]) for p in vs_ if E_.distance(Point(p)) < 6}
    for r in ruas:
        r[2] = [mv.get(p, p) for p in r[2]]
        if r[1] == nm_:
            s0_, s1_ = E_.project(Point(r[2][0])), E_.project(Point(r[2][-1])); inv_ = s0_ > s1_; a_, b_ = sorted((s0_, s1_)); m_ = {round(E_.project(Point(p)), 2): p for p in r[2]}
            for p in e_:
                s_ = E_.project(Point(p))
                if a_ + 1.5 < s_ < b_ - 1.5 and all(abs(s_ - q_) > 1.5 for q_ in m_): m_[round(s_, 2)] = p
            r[2] = [m_[k] for k in sorted(m_, reverse=inv_)]
# partir nos cruzamentos
uso = {}
for i, r in enumerate(ruas):
    for j, p in enumerate(r[2]): uso.setdefault(p, []).append((i, j))
E0r = tuple(round(v, 1) for v in E0); NOS, idn = [], {}; TROCOS = []
no = lambda p: idn.setdefault(p, len(idn)) 
for i, r in enumerate(ruas):
    q = r[2]
    if 'Afonso Henriques' in r[1]: pass
    a = 0
    for j in range(1, len(q)):
        if j == len(q) - 1 or len(uso[q[j]]) > 1 or uso[q[j]][0][0] != i: TROCOS.append([r[0], r[1], q[a:j + 1]]); no(q[a]); no(q[j]); a = j
NOS = list(idn); TROCOS = [x for x in TROCOS if comp(x[2]) > .6]; print('ruas', len(ruas), 'troços', len(TROCOS), 'nós', len(NOS), 'entrada', E0r in idn)
nomes = []; nid = lambda s: -1 if not s else nomes.index(s) if s in nomes else (nomes.append(s), len(nomes) - 1)[1]; COR = {0: 8552315, 1: 0x8d877d, 2: 0xa8916c, 5: 9800833}
SUB = {'Rua Heróis de Angola': 'Rua Heróis de Angola'}
for x in TROCOS: x.append(cat(x)); x.append(nid(x[1]))
# onde a rua do mapa roça numa parede, chega-se ao meio das duas
def centra(q):
    L = LineString(q); n = max(2, int(L.length / 4)); 
    if L.length < 8: return q
    T_ = [L.interpolate(L.length * i / n) for i in range(n + 1)]; dsv = np.zeros(n + 1); nrm = []
    for i, p_ in enumerate(T_):
        a, b = T_[max(0, i - 1)], T_[min(n, i + 1)]; l = math.hypot(b.x - a.x, b.y - a.y) or 1; nx, nz = -(b.y - a.y) / l, (b.x - a.x) / l; nrm.append((nx, nz)); e = []
        for g in (1, -1):
            r = LineString([(p_.x, p_.y), (p_.x + nx * g * 8, p_.y + nz * g * 8)]); m = 8
            for j in arv.query(r):
                if r.intersects(geo[j]): m = min(m, r.intersection(geo[j]).distance(p_))
            e.append(m)
        if min(e) < 3: dsv[i] = max(-2.2, min(2.2, (e[0] - e[1]) / 1.7 if max(e) < 7.9 else math.copysign(3 - min(e), e[0] - e[1])))
    if abs(dsv).max() < .25: return q
    dsv[0] = dsv[-1] = 0; dsv = gaussian_filter(dsv, .8, mode='constant'); dsv[0] = dsv[-1] = 0
    return [q[0]] + [(round(p_.x + nx * d_, 1), round(p_.y + nz * d_, 1)) for p_, (nx, nz), d_ in list(zip(T_, nrm, dsv))[1:-1]] + [q[-1]]
for x in TROCOS:
    if x[0] in ('residential', 'service'): x[2] = centra(centra(centra(x[2])))
    if any(a in x[1] for a in ('Afonso', 'Dom Carlos', 'Tello', 'Camões', 'Traseiras', 'Travessa')):
        for _ in range(5): x[2] = centra(x[2])
RENTE = ('Afonso Henriques', 'Pinheiro', 'Camões', 'Tello')      # aqui o cubo vai à face das paredes, sem lancil nem degrau
par_ = unary_union(geo + [Polygon([(54.6, 101.5), (51.1, 102.9), (52.6, 106.6), (56.1, 105.2)])] + [LineString(par(m[1])) for m in D['m']])
de_ = lambda L, s_: L.interpolate(s_).distance(par_); novos = []
for x in TROCOS:      # a faixa nunca é mais larga do que o sítio mais apertado; ruas compridas partem-se em bocados de uns 22 m, cada um com a sua largura
    x[3]['rente'] = any(a in x[1] for a in RENTE) or bool(x[3].get('tras')); L = LineString(x[2])
    if x[0] in ('footway', 'steps', 'track') or L.length < 3: novos.append(x); continue
    lim_ = lambda a_, b_: round(max(2.6, min(x[3]['w'], 2 * min(de_(L, s_) for s_ in np.arange(a_, b_ + .01, .8)) - .55)), 1)
    n_ = max(1, round(L.length / 22)) if lim_(0, L.length) < x[3]['w'] - .4 else 1; cs_ = [0]
    for k_ in range(1, n_): cs_.append(max(np.arange(L.length * k_ / n_ - 4, L.length * k_ / n_ + 4, 1), key=lambda s_: de_(L, s_)))
    cs_.append(L.length)
    for a_, b_ in zip(cs_, cs_[1:]):
        P_ = [L.interpolate(a_)] + [Point(p) for p in x[2] if a_ + .6 < L.project(Point(p)) < b_ - .6] + [L.interpolate(b_)]; q_ = [(round(p.x, 1), round(p.y, 1)) for p in P_]; q_[0] = x[2][0] if a_ == 0 else q_[0]; q_[-1] = x[2][-1] if b_ == L.length else q_[-1]; w_ = lim_(a_, b_)
        if w_ < 3: print('aperto', x[1][:18], [round(v) for v in q_[0] + q_[-1]], w_)
        no(q_[0]); no(q_[-1]); novos.append([x[0], x[1], q_, dict(x[3], w=w_), x[4]])
TROCOS = novos; NOS = list(idn)
for x in TROCOS:
    if 'Tello' in x[1] and 'Tras' not in x[1] and (-28.3, 6.9) in (x[2][0], x[2][-1]): x[3]['k'] = 1      # a boca da rua, ao pé das escadas, é de cubo
dz = lambda L: [round(v * 10) for p in L for v in p]; carro = [x for x in TROCOS if x[3]['pav'] or x[0] in ('primary', 'residential', 'unclassified', 'service')]; faixa = unary_union([LineString(x[2]).buffer(x[3]['w'] / 2, cap_style=1, join_style=1, quad_segs=5) for x in carro])
def polis(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > .25]
# --- o largo Manuel Rui Nabeiro e o da Junta: alcatrão e pavê de parede a parede
tudo = unary_union([g.buffer(.02) for g in geo]); livre = lambda c, r, e: max([g for g in (lambda m: m.geoms if hasattr(m, 'geoms') else [m])(Point(c).buffer(r).difference(tudo).buffer(-e).buffer(e, join_style=2)) if g.geom_type == 'Polygon'], key=lambda g: g.intersection(Point(c).buffer(12)).area)
LG = max(polis(Polygon([(30, -112), (44, -126), (106, -70), (94, -52), (84, -54), (72, -58), (34, -93), (22, -102)]).difference(tudo)), key=lambda g: g.area); JU = livre((90, 48), 26, 3).simplify(.4)
print('largo', round(LG.area), 'junta', round(JU.area)); ALC = LG.buffer(-1.7, join_style=2).difference(faixa); ALC = unary_union([ALC, Polygon([(6, -78.6), (14, -83.2), (26.5, -89.7), (31, -92.4), (34, -90), (25, -81), (16, -73.5)]).buffer(1).difference(faixa).difference(tudo)])      # o alcatrão vai até à porta do Damas Bar
# --- que paredes dão para a rua
MUR = [LineString(par(m[1])) for m in D['m']]; lin_ = [LineString(x[2]) for x in carro]; la = STRtree(lin_); frente = [x for x in carro if x[3]['pav']]
def paredes(i, c):
    q = c['c']; a = Polygon(q); q = q[::-1] if a.exterior.is_ccw else q      # no jogo a face de fora de uma parede p→q é (-dz, dx)
    f, en, n = '', [], len(q); melhor = None
    for j in range(n):
        p, r = q[j], q[(j + 1) % n]; L = math.dist(p, r); 
        if L < .05: f += '1'; continue
        dx, dz_ = (r[0] - p[0]) / L, (r[1] - p[1]) / L; nx, nz = -dz_, dx; mx, mz = (p[0] + r[0]) / 2, (p[1] + r[1]) / 2
        if a.contains(Point(mx + nx * .05, mz + nz * .05)): nx, nz = -nx, -nz
        m = [Point(p[0] + dx * L * u + nx * .35, p[1] + dz_ * L * u + nz * .35) for u in (.2, .5, .8)]
        if sum(any(geo[e].contains(s) for e in arv.query(s) if e != i) for s in m) > 1: f += '0'; continue
        raio = LineString([(mx + nx * .1, mz + nz * .1), (mx + nx * 14, mz + nz * 14)]); pe = 1e9
        for e in arv.query(raio):
            if e != i and raio.intersects(geo[e]): pe = min(pe, raio.intersection(geo[e]).distance(Point(mx, mz)))
        for g in MUR:
            if raio.intersects(g): pe = min(pe, raio.intersection(g).distance(Point(mx, mz)) + .5)
        rb = None
        for e in la.query(raio):
            if raio.intersects(lin_[e]):
                de = raio.intersection(lin_[e]).distance(Point(mx, mz)); t0 = lin_[e].project(Point(mx, mz)); a1, a2 = lin_[e].interpolate(max(0, t0 - 1)), lin_[e].interpolate(t0 + 1); al = math.hypot(a2.x - a1.x, a2.y - a1.y) or 1; cosn = abs((a2.x - a1.x) / al * dx + (a2.y - a1.y) / al * dz_)
                if de < pe and cosn > .55 and (rb is None or de < rb[0]): rb = (de, int(e), t0)
        if rb and L > 1.4 and rb[0] < carro[rb[1]][3]['w'] / 2 + (9 if carro[rb[1]][3]['pav'] else 3): f += '2'; x = carro[rb[1]]; g = lin_[rb[1]]; sa, sb = g.project(Point(p)), g.project(Point(r)); en.append([x[4], round(sa), round(sb), 1 if (sb > sa) else 0]); c.setdefault('ruas', []).append((L, x[1], j, rb[0]))
        elif LG.buffer(2).contains(Point(mx + nx, mz + nz)): f += '2'; en.append([nid('Largo Manuel Rui Azinhais Nabeiro'), 0, round(L), 0]); c.setdefault('ruas', []).append((L, 'Largo Manuel Rui Azinhais Nabeiro', j, 9))
        else: f += '1'
    c['q'] = q; c['f'] = f; c['en'] = en
for i, c in enumerate(CASAS): paredes(i, c)
for c in CASAS:      # o barracão do portão branco, ao lado do bar: a frente dá para o largo
    if c['id'] == 'L4':
        n = len(c['q']); j = max(range(n), key=lambda e: c['q'][e][1] + c['q'][(e + 1) % n][1]); L = math.dist(c['q'][j], c['q'][(j + 1) % n]); c['f'] = ''.join('2' if e == j else c['f'][e] for e in range(n)); c['en'] = [[nid('Largo Manuel Rui Azinhais Nabeiro'), 0, round(L), 0]]; c['ruas'] = [(L, 'Largo Manuel Rui Azinhais Nabeiro', j, 9)]
for c in CASAS:      # o centro de dia da avenida: a frente fica atrás do gradeamento
    if 'Centro de Dia' in c['nome'] and c['n'] == '47':
        n = len(c['q']); j = min(range(n), key=lambda e: math.dist(((c['q'][e][0] + c['q'][(e + 1) % n][0]) / 2, (c['q'][e][1] + c['q'][(e + 1) % n][1]) / 2), (26.2, -168.6))); c['f'] = ''.join('2' if e == j else '0' if c['f'][e] == '0' else '1' for e in range(n)); c['en'] = [nid('Avenida Doutor Artur António Louro'), 0, 30, 0]; c['en'] = [c['en']]; c['ruas'] = [(math.dist(c['q'][j], c['q'][(j + 1) % n]), 'Avenida Doutor Artur António Louro', j, 15)]
# exec(open(os.path.join(A, 'degolados_casas.py')).read())      # as casas, uma a uma: vis()
b_, vis_, nums = [], {}, {}
for c in CASAS:
    if c['nome'] == 'place_of_worship': IGR = c; continue
    v, alto, tipo = vis(c); q = loc(c['q']); L = [math.dist(q[j], q[(j + 1) % len(q)]) for j in range(len(q))]; j = max((e for e in range(len(q)) if c['f'][e] == '2'), key=lambda e: L[e], default=int(np.argmax(L))); an = math.degrees(math.atan2(q[(j + 1) % len(q)][1] - q[j][1], q[(j + 1) % len(q)][0] - q[j][0]))
    if v: vis_[len(b_)] = v
    if c.get('no'): nums[len(b_)] = [int(''.join(x for x in m[1] if x.isdigit())) for m in c['no']]
    b_.append([tipo, round(alto * 10), round(an, 1), c['f'], dz(q), [v2 for e in c['en'] for v2 in e]])
# --- passeios: do lancil à parede, e metro e meio onde não há parede
pv = {}
for x in frente:
    L = LineString(x[2]); m = 1.5 if x[0] != 'primary' else 1.7; pv.setdefault(101 if x[3]['rente'] else x[3]['pav'], []).append(L.buffer(x[3]['w'] / 2 + m, cap_style=2) if x[0] != 'primary' else unary_union([L.buffer(x[3]['w'] / 2 + m, cap_style=2).intersection(box(-110, -80, 122, 150)), L.intersection(box(115, 135, 200, 320)).buffer(x[3]['w'] / 2 + m if L.coords[0][1] < L.coords[-1][1] else -(x[3]['w'] / 2 + m), single_sided=True)]))
for c in CASAS:
    for l, ru, j, de in c.get('ruas', []):
        x = min((y for y in frente if y[1] == ru), key=lambda y: LineString(y[2]).distance(Point(c['q'][j])), default=None)
        if not x or de > x[3]['w'] / 2 + 4.2: continue
        p, r = c['q'][j], c['q'][(j + 1) % len(c['q'])]; dx, dz_ = (r[0] - p[0]) / l, (r[1] - p[1]) / l; a = Polygon(c['q']); nx, nz = -dz_, dx
        if a.contains(Point((p[0] + r[0]) / 2 + nx * .05, (p[1] + r[1]) / 2 + nz * .05)): nx, nz = -nx, -nz
        pv.setdefault(101 if x[3]['rente'] else x[3]['pav'], []).append(Polygon([p, r, (r[0] + nx * de, r[1] + nz * de), (p[0] + nx * de, p[1] + nz * de)]).buffer(.01))
pv.setdefault(26, []).append(JU); pv.setdefault(101, []).append(Polygon([(-62, 112.4), (-47.5, 108), (-12, 98), (-15, 86), (-26, 78), (-34, 84), (-38, 86), (-49, 89), (-53, 98), (-61, 108)])); pv[23].append(Polygon([(88, -207), (60, -175), (56, -170), (61, -166), (72, -176), (93, -199)])); pv.setdefault(25, []).append(LG.difference(ALC.buffer(.01))); feito = unary_union([faixa.buffer(.02), tudo, ALC]); PAV, zona = [], []
G_ = Polygon(par(next(q_ for q_ in D['o'] if q_[0] == 'village_green')[-1])); JARD = G_.difference(faixa.buffer(1.4)).difference(tudo); feito = feito.union(JARD)
PARQUE = Polygon([(-104, 174), (-101, 171.5), (-84, 157), (-72, 153.5), (-46, 146), (-30, 141.6), (-14, 139), (8, 130), (30, 121.6), (56, 111.6), (64, 108.5), (72, 113), (78, 120), (82.5, 123), (68.7, 128.9), (33.9, 145.1), (20.1, 149.1), (4, 152.6), (-39.7, 161.8), (-80.2, 172.1), (-100, 179)]).difference(faixa.buffer(.6))
PARQUE = max(polis(PARQUE), key=lambda g: g.area)
enc = lambda P_: (lambda q: [v for i, p in enumerate(q) for v in ((p[0], p[1]) if not i else (p[0] - q[i - 1][0], p[1] - q[i - 1][1]))])([(round((x + 1400) * Q), round((z + 1600) * Q)) for x, z in P_])
CUBO = []
for kd in (101, 26, 25, 23):
    if kd not in pv: continue
    z_ = unary_union(pv[kd]).difference(feito).buffer(-.12, join_style=2).buffer(.12, join_style=2).simplify(.03); feito = feito.union(z_)
    if kd == 101: CUBO = polis(z_); continue
    zona.append(z_); x0_, z0_, x1_, z1_ = z_.bounds
    for a in np.arange(math.floor(x0_ / 40) * 40, x1_, 40):
        for c_ in np.arange(math.floor(z0_ / 40) * 40, z1_, 40):
            for p in polis(z_.intersection(box(a, c_, a + 40, c_ + 40))): PAV.append([kd, 25 if kd == 25 and False else 0] + [enc(loc(list(r.coords)[:-1])) for r in [p.exterior, *p.interiors]])
zp = unary_union(zona); KERB = []
for p in polis(zp):
    for r in [p.exterior, *p.interiors]:
        e = LineString(r.coords).difference(tudo.buffer(.3)).difference(JARD.buffer(.05)); 
        for g in (e.geoms if hasattr(e, 'geoms') else [e]):
            if g.length > .5: KERB.append(enc(loc(g.simplify(.04).coords)))
QUINT = []
for c in CASAS:
    if c['id'] in N371 and c.get('ruas'):
        l, _, j, _ = max(c['ruas']); p, r = c['q'][j], c['q'][(j + 1) % len(c['q'])]; dx, dz_ = (r[0] - p[0]) / l, (r[1] - p[1]) / l; nx, nz = -dz_, dx
        if l > 3: QUINT.append([int(c['id'])] + dz(loc([p, r, (r[0] + nx * 2.55, r[1] + nz * 2.55), (p[0] + nx * 2.55, p[1] + nz * 2.55)])))
AREAS = [[101] + [enc(loc(list(r.coords)[:-1])) for r in [p.exterior, *p.interiors]] for p in CUBO] + [[5] + [enc(loc(list(r.coords)[:-1])) for r in [p.exterior, *p.interiors]] for p in polis(ALC)]
MUROS = []
for g in MUR:
    e = g.intersection(caixa).difference(faixa.buffer(.8)); 
    for q in (e.geoms if hasattr(e, 'geoms') else [e]):
        if q.geom_type == 'LineString' and q.length > 1 and not (g.distance(Point(31, -161)) < 1 and g.distance(Point(20, -150)) < 1): MUROS.append(dz(loc(q.coords)))
# --- árvores das ruas e dos quintais, postes de madeira com os cabos
ra = random.Random(371); ARV, POS, FIO = [], [], []; duro = unary_union([tudo.buffer(.9), faixa.buffer(.45)]); poe = lambda x, z, k: ARV.append(dz(loc([(x, z)])) + [k])
def ao_lado(nome, passo_, off, lados=(1, -1), ini=6):
    for x in frente:
        if nome not in x[1]: continue
        L = LineString(x[2])
        for g in lados:
            for s_ in np.arange(ini, L.length - 4, passo_):
                a, b = L.interpolate(s_), L.interpolate(s_ + .5); l = math.hypot(b.x - a.x, b.y - a.y) or 1; yield a.x - (b.y - a.y) / l * g * (x[3]['w'] / 2 + off), a.y + (b.x - a.x) / l * g * (x[3]['w'] / 2 + off)
for x_, z_ in ao_lado('Artur', 12.5, .75):
    if not Point(x_, z_).within(duro) and z_ < -45 and math.dist((x_, z_), (79, -195)) > 11 and ra.random() < .62: poe(x_, z_, 3)
for x_, z_, k_ in [(50, -114, 3), (58, -106.5, 3), (66, -99, 3), (75, -90.6, 3), (84, -82.4, 3), (64.7, -85.3, 12), (73.9, -76.7, 12), (36, -100, 3), (60, -175, 3), (56, -170.4, 3), (103, 62.5, 23), (98.5, 57.8, 23), (94, 53, 23)]:
    if not faixa.buffer(.4).contains(Point(x_, z_)): poe(x_, z_, k_)
ald0 = unary_union([g.buffer(13) for g in geo]).buffer(-9).difference(unary_union([tudo.buffer(2.6), faixa.buffer(3), zp, ALC, JARD, PARQUE.buffer(3)] + [p.buffer(.5) for p in CUBO] + [m.buffer(1.2) for m in MUR])); qx0, qz0, qx1, qz1 = ald0.bounds; Q_ = []
for i_ in range(6000):
    p_ = Point(ra.uniform(qx0, qx1), ra.uniform(qz0, qz1))
    if ald0.contains(p_) and all(math.dist(a_, (p_.x, p_.y)) > 7.5 for a_ in Q_): Q_.append((p_.x, p_.y)); poe(p_.x, p_.y, ra.choice([3, 3, 3, 0, 6, 6, 20, 22, 4]) if ra.random() < .97 else 13)
for nome, lad in (('Aur', (1, -1)), ('Artur', (-1,)), ('Manuel Grilo', (1,)), ('Rua Dom Carlos', (1,)), ('Henrique Santos', (1,)), ('Heróis', (-1,)), ):
    for g in lad:
        ant = None
        for x_, z_ in ao_lado(nome, 31, .42, (g,), 9):
            if Point(x_, z_).within(tudo.buffer(.28)) or faixa.buffer(.2).contains(Point(x_, z_)): continue
            if any(math.dist((a_[0] / 10 - o[0], a_[1] / 10 - o[1]), (x_, z_)) < 1.4 for a_ in ARV): x_ += 1.6
            if math.dist((-54, 110), (x_, z_)) < 17 or math.dist((72, 107), (x_, z_)) < 11 or math.dist((74, -189), (x_, z_)) < 14: continue
            if faixa.buffer(.15).contains(Point(x_, z_)) or any(math.dist(e_, (x_, z_)) < 14 for e_ in POS): continue
            POS.append((x_, z_))
            if ant and 12 < math.dist(ant, (x_, z_)) < 48: FIO.append(dz(loc([ant, (x_, z_)])))
            ant = (x_, z_)
POS += [p_ for p_ in ((-83.6, 119.4), (-163.5, 158.9), (-292, 203.4)) if not faixa.buffer(.1).contains(Point(p_)) and not Point(p_).within(tudo.buffer(.12))]
print('árvores', len(ARV), 'postes', len(POS), 'fios', len(FIO))
# --- uso do chão: 1 olival, 2 olival em sebe, 3 montado, 5 margem do ribeiro, 7 seara, 9 limpo, 6 horta
cx, cz = X[:-1, :-1] + C / 2, Z[:-1, :-1] + C / 2; rg = np.random.default_rng(371); u, v = cx - o[0], cz - o[1]; sem = np.stack([rg.uniform(X0, X1, 70), rg.uniform(Z0, Z1, 70)], 1); vx, vz = cx + 22 * np.sin(cz / 90), cz + 22 * np.sin(cx / 80); ip = np.argmin([(vx - a) ** 2 + (vz - b) ** 2 for a, b in sem], 0); tp = []
lado = lambda a, b: (lambda i: (est[i + 1][0] - est[i][0]) * (b - est[i][1]) - (est[i + 1][1] - est[i][1]) * (a - est[i][0]))(min(range(len(est) - 1), key=lambda i: math.dist(est[i], (a, b))))
for a, b in sem: dv = math.dist((a, b), o); r = rg.random(); perto_v = math.dist((a, b), n0); tp.append(7 if dv < 620 else (2 if lado(a, b) < 0 and perto_v < 900 else 7 if r < .74 else 3 if r < .9 else 1))
cls = np.array(tp, np.uint8)[ip]; ang = (rg.random(70) * 255).astype(np.uint8)[ip]; ri = ate(RIB, u, v); hor = (ri < 62) & (u < 95) & (u > -300); cls[hor] = 6; cls[ri < 15] = 5; dens = np.full(cls.shape, 40, np.uint8); dens[cls == 5] = 190; dens[cls == 3] = 90
ald = unary_union([g.buffer(16) for g in geo]).buffer(-6); from shapely import contains_xy; dv = contains_xy(ald, u, v); cls[dv & (ri > 15)] = 9
for L, r in [(est, 9)] + [(loc(x[2]), 7) for x in TROCOS]: cls[(ate(L, cx, cz) < r) & (cls != 5)] = 9
cls[ate(loc(ent[ie:]), cx, cz) < 9] = 9; cls[contains_xy(PARQUE.buffer(4), u, v)] = 9
# --- cor do chão
W = 1536; kk = W / (X1 - X0); H = int(W * (Z1 - Z0) / (X1 - X0)); up = lambda a, r=0: map_coordinates(a.astype(float), np.meshgrid((np.arange(H) + .5) / kk / C - .5, (np.arange(W) + .5) / kk / C - .5, indexing='ij'), order=r, mode='nearest')
CO = {1: (163, 141, 104), 2: (150, 128, 94), 3: (160, 144, 102), 5: (104, 118, 62), 6: (134, 130, 78), 7: (182, 156, 112), 9: (172, 156, 124)}; k2 = up(cls).astype(int); pp = up(ip).astype(int); im = np.zeros((H, W, 3)); tom_ = 1 + (rg.random(70) - .5) * .2
for c_, v_ in CO.items(): im[k2 == c_] = v_
im *= np.where((k2 < 4) | (k2 == 7), tom_[pp], 1)[..., None]; im = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)); dr_ = ImageDraw.Draw(im, 'RGBA'); px = lambda L: [((a - X0) * kk, (b - Z0) * kk) for a, b in L]
dr_.line(px(loc(RIB)), fill=(92, 98, 58, 150), width=round(13 * kk)); dr_.line(px(loc(RIB)), fill=(70, 66, 44, 220), width=max(2, round(4 * kk)))
dr_.line(px(est), fill=(176, 158, 118, 150), width=round(11 * kk))
for p in polis(ald): dr_.polygon(px(loc(p.exterior.coords)), fill=(170, 156, 128, 120))
ru = np.array(im, float) * (1 + gaussian_filter(rg.standard_normal((H, W)), 1.1)[..., None] * .16 + gaussian_filter(rg.standard_normal((H, W)), 9)[..., None] * .9); Image.fromarray(np.clip(ru, 0, 255).astype(np.uint8)).save(G + 'degolados.jpg', quality=80)
# --- escrita
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); ig = loc(IGR['q'])
NOSJ = [dz(loc([p])) for p in NOS]; RUAS = [dict(c=x[0], w=x[3]['w'], k=x[3]['k'], cor=COR[x[3]['k']] if x[3]['k'] != 5 else next((c for n_, c in ((('Afonso', 'Artur', '1º de Maio', 'Henrique', 'Dom Carlos', 'Camões', 'Tello'), 0x74675b), (('Aur', 'Grilo', 'Largo'), 0x7f7d79)) if any(e in x[1] for e in n_)), 0x857b70), nm=x[4], a=idn[x[2][0]], b=idn[x[2][-1]], p=dz(loc(x[2])), pav=x[3]['pav']) for x in TROCOS]
json.dump(dict(x0=X0, z0=Z0, nx=NX, nz=NZ, c=C, o=o, h=b64((h * 50).round().astype('<i2')), cls=b64(cls), dens=b64(dens), ang=b64(ang), nomes=nomes, nos=NOSJ, ruas=RUAS, est=dict(a=N0, b=idn[E0r], p=dz(est)), casas=b_, vis=vis_, nums=nums, pav=PAV, kerb=KERB, areas=AREAS, arv=ARV, postes=[dz(loc([p_])) for p_ in POS], fios=FIO, muros=MUROS, damas=next(i for i, c in enumerate([c for c in CASAS if c['nome'] != 'place_of_worship']) if c['id'] == '368'), sobre=[[e_, h_, round(f_, 1), dz(loc(l_)), n_] for e_, h_, f_, l_, n_ in SOBRE], quintais=QUINT, rib=dz(loc(RIB)), igreja=dz(ig), km=[round(TOT), round(s0 + comp(est) + local)],
    torre=dz(loc([(54.6, 104.5)])), parque=dz(loc(list(PARQUE.exterior.coords)[:-1])), jard=dz(loc(list(polis(JARD)[0].exterior.coords)[:-1])), largo=dz(loc(list(LG.exterior.coords)[:-1])), junta=dz(loc(list(JU.exterior.coords)[:-1]))), open(G + 'degolados.json', 'w'), separators=(',', ':'), ensure_ascii=False)
alt = lambda x, z: round(float(map_coordinates(h, [[(z + o[1] - Z0) / C], [(x + o[0] - X0) / C]], order=1)[0]), 1); y = [alt(*(lambda p: (p[0] - o[0], p[1] - o[1]))(corre(est, s))) for s in np.arange(10, comp(est), 20)]
print('alturas: entrada', alt(*E0), 'junção', alt(54, 81), 'igreja', alt(-35, 98), 'norte', alt(110, -250), 'fim D. Afonso', alt(-320, 220), 'inclinação máx', round(max(abs(a - b) / 20 for a, b in zip(y, y[1:])), 3))
print('apertos', [(x[1][:14], round(p_.x), round(p_.y), round(min(geo[j].distance(p_) for j in arv.query(p_.buffer(3))), 1)) for x in carro for p_ in [LineString(x[2]).interpolate(s_) for s_ in np.arange(1, LineString(x[2]).length, 2.5)] if any(geo[j].distance(p_) < 1.15 for j in arv.query(p_.buffer(3)))])
print('casas', len(b_), 'com número', len(nums), 'passeios', len(PAV), 'lancis', len(KERB), 'muros', len(MUROS), 'kB', os.path.getsize(G + 'degolados.json') // 1024, os.path.getsize(G + 'degolados.jpg') // 1024)
if len(sys.argv) > 1:      # planta para conferir
    K = 3; W = Image.new('RGB', (830 * K, 860 * K), (200, 184, 150)); d = ImageDraw.Draw(W); T = lambda L: [((a - cx0) * K, (b - cz0) * K) for a, b in L]
    for p in polis(zp): d.polygon(T(p.exterior.coords), fill=(215, 212, 205)); [d.polygon(T(r.coords), fill=(200, 184, 150)) for r in p.interiors]
    for p in polis(JARD): d.polygon(T(p.exterior.coords), fill=(120, 160, 90))
    for p in polis(faixa): d.polygon(T(p.exterior.coords), fill=(130, 126, 120)); [d.polygon(T(r.coords), fill=(200, 184, 150)) for r in p.interiors]
    for p in polis(ALC): d.polygon(T(p.exterior.coords), fill=(110, 106, 100))
    for p in polis(zp): d.polygon(T(p.exterior.coords), outline=(90, 90, 90))
    d.line(T(RIB), fill=(80, 130, 160), width=9)
    for c in CASAS:
        n = len(c['q']); d.polygon(T(c['q']), fill=(214, 120, 80) if c.get('ruas') else (170, 130, 110)); 
        for j in range(n): d.line(T([c['q'][j], c['q'][(j + 1) % n]]), fill={'0': (120, 60, 40), '1': (90, 90, 90), '2': (0, 60, 255)}[c['f'][j]], width=4 if c['f'][j] == '2' else 2)
        if c.get('no'): d.text(T([c['P'].centroid.coords[0]])[0], c['no'][0][1], fill=(0, 0, 0))
    for m in MUR: d.line(T(m.coords), fill=(255, 255, 255), width=4)
    for a_ in ARV: x_, z_ = T([(a_[0] / 10 - o[0], a_[1] / 10 - o[1])])[0]; d.ellipse([x_ - 3, z_ - 3, x_ + 3, z_ + 3], fill=(40, 120, 40))
    for a_ in POS: x_, z_ = T([a_])[0]; d.rectangle([x_ - 3, z_ - 3, x_ + 3, z_ + 3], fill=(120, 0, 120))
    W.save(sys.argv[1])
