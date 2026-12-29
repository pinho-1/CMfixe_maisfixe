"""Barragem do Caia: do mapa e do relevo ao jogo. Escreve game/data/caia.bin, caia.json, caia.jpg e caia-longe.jpg.
Partida (não está no repo, 118 MB), em D:
  *.parquet    Overture Maps 2026-12-16.0 (com OpenStreetMap), caixa W -7.20 S 38.97 E -7.06 N 39.06
  dem_N38_00_W008_00.tif, dem_N39_00_W008_00.tif   Copernicus DEM GLO-30 (s3 copernicus-dem-30m)
  s2.npy       Sentinel-2 de 04/06/2026 (sentinel-cogs, tile 29SPD), recortado por `python3 caia.py s2`
Coordenadas do jogo: x para este, z para sul, metros; altura 0 = 235 m.
A viagem da vila à barragem está encurtada: saem os 2400 m de campo entre x = CO e x = CV (a pedido do Rafael, 29/12/2026). Tudo o que
fica para lá anda DX para este e DZ para sul, para a estrada bater certa; as duas metades encontram-se em x = CV."""
import sys, os, json, math, warnings; warnings.filterwarnings('ignore')
import numpy as np, tifffile, shapely, shapely.wkb as W, pyarrow.parquet as pq
from shapely.geometry import box, Polygon, LineString, Point, MultiPolygon
from shapely.ops import transform, unary_union, linemerge
from shapely.affinity import translate
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt, zoom
from PIL import Image, ImageDraw, ImageFilter
D = os.environ.get('CAIA', '/tmp/dam/'); G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'data', '')
CO, CV, DX, DZ = -5050, -2650, 2400, -350
C = 12.5; X0, X1, Z0, Z1 = -5400, -1400, -1100, 2300; NX, NZ = int((X1 - X0) / C), int((Z1 - Z0) / C)       # malha fina
F = 50; FX0, FX1, FZ0, FZ1 = -8000, -1400, -5550, 3950; FN, FM = (FX1 - FX0) // F, (FZ1 - FZ0) // F        # malha de longe
SX0, SX1, SZ0, SZ1 = -10400, -1400, -5200, 4300      # caixa da imagem de satélite, no mapa por cortar
AGUA = -2.0; A, B = np.array((-6118. + DX, 954.5 + DZ)), np.array((-6734.9 + DX, 1694.9 + DZ)); L = float(np.hypot(*(B - A))); U = (B - A) / L; N = np.array((U[1], -U[0]))   # eixo do paredão; N aponta para jusante
if N @ np.array((1., 1.)) < 0: N = -N
P = lambda x, y, z=None: ((x + 7.0695) * 86498, (39.0128 - y) * 110990)
def corta(g, c, fio):      # tira a fatia do meio e encosta o lado da barragem ao lado da vila
    b = g.bounds
    if c == 'primary' or b[0] >= CV: return g
    if b[2] <= CO: return translate(g, DX, DZ)
    if b[0] >= CO: return None if b[2] <= CV else g.intersection(box(CV, -1e5, 1e5, 1e5))
    if fio and g.geom_type == 'LineString':
        v, m = [p[:2] for p in g.coords if p[0] >= CV], [(p[0] + DX, p[1] + DZ) for p in g.coords if p[0] <= CO]; v = v if g.coords[0][0] >= CV else v[::-1]; m = m if g.coords[-1][0] <= CO else m[::-1]
        q = v + m if v and m and math.dist(v[-1], m[0]) < 420 else max(v, m, key=len); return LineString(q) if len(q) > 1 else None      # sem poste no meio não há fio de um lado ao outro
    q = [translate(g.intersection(box(-1e5, -1e5, CO, 1e5)), DX, DZ)] + ([g.intersection(box(CV, -1e5, 1e5, 1e5))] if b[2] > CV else []); q = [k for a in q for k in getattr(a, 'geoms', [a]) if not k.is_empty]
    return q[0] if len(q) == 1 else shapely.GeometryCollection(q) if q else None
def le(f):
    t = pq.read_table(D + f + '.parquet').to_pydict(); g = [corta(transform(P, W.loads(g)), c, f == 'infrastructure') for g, c in zip(t['geometry'], t['class'])]; v = [i for i, a in enumerate(g) if a is not None and not a.is_empty]
    return {k: [a[i] for i in v] for k, a in t.items()}, [g[i] for i in v]
def junta(X, meia, fn, Z):      # mistura os dois lados à volta de x = CV
    v = 34 * np.sin(np.asarray(Z, float) / 170) + 16 * np.sin(np.asarray(Z, float) / 57) if meia < 100 else 0      # a linha entre as cores do chão não é uma régua
    t = np.clip((CV + v + meia - np.asarray(X, float)) / (2 * meia), 0, 1); t = t * t * (3 - 2 * t); a, b = fn(X, Z), fn(np.asarray(X) - DX, np.asarray(Z) - DZ); t = t[..., None] if a.ndim > t.ndim else t; return a + (b - a) * t
def recorta():
    sys.path.insert(0, D); import s2
    E0, N0 = s2.loc(SX0 - 200, SZ1 + 200); E1, N1 = s2.loc(SX1 + 200, SZ0 - 200)
    a = s2.crop('https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/29/S/PD/2026/6/S2C_29SPD_20260604_0_L2A/TCI.tif', E0, N0, E1, N1); np.save(D + 's2.npy', a); print(a.shape, a.mean())
if sys.argv[1:] == ['s2']: recorta(); sys.exit()
# --- relevo
def tiles():
    o = []
    for l in (39, 38):
        t = tifffile.TiffFile(D + f'dem_N{l}_00_W008_00.tif').pages[0]; o.append(t.asarray()); s, tp = t.tags['ModelPixelScaleTag'].value, t.tags['ModelTiepointTag'].value
        if l == 39: S, T = s, tp
    return np.vstack(o), S, T
DEM, S, TP = tiles()
def dem0(X, Z): return map_coordinates(DEM, [(TP[4] - (39.0128 - np.asarray(Z, float) / 110990)) / S[1] - .5, (-7.0695 + np.asarray(X, float) / 86498 - TP[3]) / S[0] - .5], order=1) - 235
def descai(X): t = np.clip((-1450 - np.asarray(X, float)) / 1200, 0, 1); return 36 * t * t * (3 - 2 * t)      # do lado da vila o campo vai descendo já, senão a encosta ficava toda no corte (15 %)
def dem(X, Z): return junta(X, 130, dem0, Z) - descai(X) * np.clip((np.asarray(X, float) - CV + 130) / 260, 0, 1)
def malha(x0, z0, n, m, c): return np.meshgrid(x0 + np.arange(n + 1) * c, z0 + np.arange(m + 1) * c)
tw, Gw = le('water'); lago = next(g for t, g in zip(tw['names'], Gw) if t and t.get('primary') == 'Albufeira do Caia'); meio = max((g for t, g in zip(tw['class'], Gw) if t == 'reservoir' and g.geom_type == 'Polygon' and 3e6 < g.area < 6e6), key=lambda g: g.area)
rio = unary_union([g for t, g in zip(tw['class'], Gw) if t == 'river' and g.geom_type == 'LineString' and g.intersects(meio)])
lago = max(getattr(lago.intersection(box(FX0 - 500, FZ0 - 500, FX1, FZ1)), 'geoms', [lago]), key=lambda g: g.area)
def dentro(g, X, Z): shapely.prepare(g); return shapely.contains_xy(g, X, Z)
def dist(g, X, Z): shapely.prepare(g); return shapely.distance(g, shapely.points(X, Z))
def fundo(X, Z, h):
    """leito da albufeira: até 227,5 m é o relevo a sério (o satélite passou com a água baixa); para baixo segue o leito antigo do rio"""
    d = dist(lago.boundary, X, Z); i = dentro(lago, X, Z); m = dentro(meio, X, Z); dm = dist(meio.boundary, X, Z); dr = dist(rio, X, Z)
    perto = np.clip(((X - A[0]) ** 2 + (Z - A[1]) ** 2) ** .5 / 4500, 0, 1); leito = -41 + 17 * perto
    funda = -7.4 + (leito + 7.4) * (dm / (dm + dr * 1.35 + 1)) ** .8
    seco = np.minimum(np.minimum(h, AGUA - .1 - np.minimum(d, 30) * .03), AGUA - .1); raso = np.where(h > -7.2, seco, np.minimum(seco, -7.4))
    so, oo = (X - A[0]) * U[0] + (Z - A[1]) * U[1], (X - A[0]) * N[0] + (Z - A[1]) * N[1]; jus = (oo > 0) & (so > -25) & (so < L + 60)     # a jusante o vale é mais baixo do que a água
    fora = np.where(jus, h, np.maximum(h, AGUA + .12 + np.minimum(d, 25) * .05 - np.maximum(d - 60, 0) * .5))
    return np.where(m, np.minimum(funda, -7.4), np.where(i, raso, fora)), d * np.where(i, 1, -1)
tn = json.load(open(G + 'town.json')); TH = np.array(tn['h'], float).reshape(225, 225) / 50
vila = lambda z: np.interp(z, -1600 + np.arange(225) * 12.5, TH[:, 0])
def borda(X, Z, h):      # encosta à malha da vila em x = -1400; fora dela, à planície do horizonte
    alvo = np.where(Z < -1600, vila(-1600) + (6 - vila(-1600)) * np.clip((-1600 - Z) / 300, 0, 1), np.where(Z > 1200, vila(1200) + (6 - vila(1200)) * np.clip((Z - 1200) / 300, 0, 1), vila(np.clip(Z, -1600, 1200))))
    t = np.clip((-1400 - X) / (180 + 420 * np.clip(np.maximum(-1500 - Z, Z - 1000) / 400, 0, 1)), 0, 1); t = t * t * (3 - 2 * t); return alvo + (h - alvo) * t
X, Z = malha(X0, Z0, NX, NZ, C); h0 = gaussian_filter(dem(X, Z), 1.0)
h, sd = fundo(X, Z, h0)
# terreno por baixo do paredão: o de jusante, longe da obra, estendido até ao eixo
s = (X - A[0]) * U[0] + (Z - A[1]) * U[1]; o = (X - A[0]) * N[0] + (Z - A[1]) * N[1]; sc = np.clip(s, 0, L)
def pe(q): k = np.array([[0, 2.2], [100, -4.5], [200, -11], [300, -15.4], [441, -16.6], [520, -22], [600, -30], [660, -38.5], [690, -44], [715, -44], [750, -36], [800, -27], [850, -17], [900, -9], [940, -4], [L, -.6]]); return np.interp(q, k[:, 0], k[:, 1])
g = pe(sc); lon = np.clip(1 - np.maximum(-s, s - L) / 60, 0, 1); lar = np.where(o > 0, np.clip(1 - (o - 62) / 45, 0, 1), np.clip(1 - (-o - 10) / 70, 0, 1)); q = lon * lar; q = q * q * (3 - 2 * q)
h = h + (np.where(o < 0, np.minimum(g, h), g) - h) * q
# poço do descarregador e leito do rio a jusante
rj = unary_union([g_ for t, g_ in zip(tw['class'], Gw) if t in ('river',) and g_.geom_type == 'LineString']); dj = dist(rj, X, Z)
jus = (o > 0) & (s > 300) & (s < 1500) & (X > -6560 + DX); h = np.where(jus, h - 2.2 * np.clip(1 - dj / 22, 0, 1), h)
h = borda(X, Z, h)
# --- estradas
RG = box(X0 + 30, Z0 + 30, -1394, Z1 - 30); ts, Gs = le('segment'); LARG = dict(secondary=7.2, primary=8, unclassified=6, tertiary=6.5, service=4.6, track=3.2, footway=1.6, steps=1.6, unknown=3.4); R = []
for t, c, nm, gg in zip(ts['subtype'], ts['class'], ts['names'], Gs):
    if t != 'road' or c not in LARG or not gg.intersects(RG): continue
    z = gg.intersection(RG)
    for l in ([z] if z.geom_type == 'LineString' else getattr(z, 'geoms', [])):
        if c in ('footway', 'steps') and l.intersection(lago).length > 6: continue      # caminhos desenhados por cima da água
        if l.geom_type == 'LineString' and l.length > 3: R.append([c, (nm or {}).get('primary'), [tuple(round(v, 1) for v in p[:2]) for p in l.coords]])
# a estrada nacional: uma curva larga une os dois lados do corte
lado = [r for r in R if r[0] == 'secondary' and any(abs(p[0] - CV) < .3 for p in (r[2][0], r[2][-1]))]; assert len(lado) == 2, lado
ev, eb = sorted(lado, key=lambda r: -max(p[0] for p in r[2])); pv, pb = (LineString(sorted(r[2], reverse=True)) for r in (ev, eb))      # da vila para a barragem
def ate(l, x): c = l.coords; i = next(i for i in range(len(c) - 1) if c[i][0] >= x >= c[i + 1][0]); a, b = np.array(c[i]), np.array(c[i + 1]); return a + (b - a) * (a[0] - x) / (a[0] - b[0]), (b - a) / math.dist(a, b)
(p0, d0), (p3, d3) = ate(pv, CV + 130), ate(pb, CV - 130); p1, p2 = p0 + d0 * 95, p3 - d3 * 95; cv = [tuple(np.round((1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3, 1)) for t in np.linspace(0, 1, 13)]
R = [r for r in R if r not in lado] + [['secondary', eb[1], [p for p in pv.coords if p[0] > CV + 135] + cv + [p for p in pb.coords if p[0] < CV - 135]]]
uso_ = {}
for r in R:
    for p in set(r[2]): uso_[p] = uso_.get(p, 0) + 1
Rq = []
for c, nm, p in R:
    a = 0
    for i in range(1, len(p)):
        if i == len(p) - 1 or uso_[p[i]] > 1: Rq.append([c, nm, p[a:i + 1]]); a = i
TNO = [(x / 10, z / 10) for x, z in tn['nodes']]; no = {}; nos = []
def idn(p):
    if p[0] > -1395.5:
        k = min(range(len(TNO)), key=lambda i: math.dist(TNO[i], p))
        if math.dist(TNO[k], p) < 4: return -1 - k      # nó que já é da vila
    if p not in no: no[p] = len(nos); nos.append(p)
    return no[p]
simp = lambda p: [tuple(q) for q in LineString(p).simplify(.25).coords]
ruas = []; caudal = lambda c: c in ('secondary', 'primary', 'unclassified')
for c, nm, p in Rq:
    a, b = idn(p[0]), idn(p[-1]); q = simp(p); q = [q[0], q[-1]] if len(q) == 4 and math.dist(q[0], A) < 1 else q; cr = c == 'secondary' and len(q) == 2 and all(-3 < (x - A[0]) * U[0] + (z - A[1]) * U[1] < L + 3 and abs((x - A[0]) * N[0] + (z - A[1]) * N[1]) < 12 for x, z in q)
    ruas.append(dict(c=c, w=LARG[c], a=a, b=b, p=[round(v * 10) for t in q for v in t], cr=int(cr)))
# a estrada tem perfil suave: o relevo encosta-se a ela
perfis = {}
for c, k, meia, sai in (('secondary', 9, 9, 34), ('primary', 9, 9, 34), ('unclassified', 6, 7, 24), ('service', 4, 5, 16), ('track', 4, 4, 14), ('secondary', 0, 6, 12), ('primary', 0, 6, 12)):      # no fim outra vez a nacional, com o mesmo perfil: os caminhos que lhe chegam é que se acertam por ela
    via = [LineString(np.array(r['p']).reshape(-1, 2) / 10) for r in ruas if r['c'] == c and not r['cr']]
    if c in ('secondary', 'primary'): via = linemerge(via); via = list(getattr(via, 'geoms', [via]))      # a nacional alisa-se inteira, senão fica um degrau em cada cruzamento
    for l in via:
        n = max(2, int(l.length / 6)); q = np.array([l.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)])
        am = lambda p: map_coordinates(h, [(p[:, 1] - Z0) / C, (p[:, 0] - X0) / C], order=1, mode='nearest'); y = am(q); sig = min(k, n / 3); y2 = gaussian_filter(y, sig, mode='nearest') if n > 3 else y
        e = np.clip(np.minimum(np.arange(n + 1), n - np.arange(n + 1)) / 6, 0, 1); y2 = y + (y2 - y) * e; y2 = perfis.setdefault((c, l.wkb), y2)
        bx = l.bounds; i0, i1 = max(0, int((bx[0] - 40 - X0) / C)), min(NX, int((bx[2] + 40 - X0) / C) + 1); j0, j1 = max(0, int((bx[1] - 40 - Z0) / C)), min(NZ, int((bx[3] + 40 - Z0) / C) + 1); sx, sz = X[j0:j1 + 1, i0:i1 + 1], Z[j0:j1 + 1, i0:i1 + 1]
        d2 = ((sx[..., None] - q[:, 0]) ** 2 + (sz[..., None] - q[:, 1]) ** 2); w = np.exp(-d2 / 2 / 7 ** 2) + 1e-30; yy = (w * y2).sum(-1) / w.sum(-1); d = d2.min(-1) ** .5; t = np.clip(1 - (d - meia) / sai, 0, 1); t = t * t * (3 - 2 * t); fr = np.clip((-1400 - sx) / 30, 0, 1); h[j0:j1 + 1, i0:i1 + 1] += (yy - h[j0:j1 + 1, i0:i1 + 1]) * t * fr * np.where(sd[j0:j1 + 1, i0:i1 + 1] > 2, 0, 1)
# terra à beira da água nunca abaixo dela (praia do bar e caminhos junto à margem)
seco = (sd <= .5) & (sd > -90) & ~((o > 0) & (s > -20) & (s < L + 20)) & ~jus; h = np.where(seco, np.maximum(h, AGUA + .22 + .012 * np.clip(-sd, 0, 60)), h)
# margens baixas: entra-se na água a andar e só uns metros à frente se perde o pé (menos encostado ao paredão)
baixio = (sd > 0) & (sd < 40) & ~((s > -12) & (s < L + 12) & (o > -26)); h = np.where(baixio, np.maximum(h, AGUA - .12 * sd - .035 * np.clip(sd - 9, 0, 99) ** 2), h)
# socalco de baixo do bar: o terreno não pode furar a relva
h = np.where((s > -96) & (s < -64) & (o > -43) & (o < -20), np.minimum(h, .9), h)
# margens da malha fina: retas entre os nós de 50 m, para casar com a de longe
def reta(v):
    k = np.arange(0, len(v), 4); return np.interp(np.arange(len(v)), k, v[k])
h[0], h[-1] = reta(h[0]), reta(h[-1]); h[:, 0] = reta(h[:, 0]); m12 = Z[:, -1] >= 1200; h[m12, -1] = reta(h[m12, -1])
fx, fz = malha(FX0, FZ0, FN, FM, F); fh, fsd = fundo(fx, fz, gaussian_filter(dem(fx, fz), .7)); fh = np.maximum(fh, -10) * (fsd > 0) + fh * (fsd <= 0); fh = borda(fx, fz, fh)
i, j = int((X0 - FX0) / F), int((Z0 - FZ0) / F); ni, nj = NX // 4, NZ // 4; bl = h[::4, ::4]; fh[j:j + nj + 1, i:i + ni + 1] = bl
# --- uso do chão (células de 12,5 m) e quantas árvores há
cx, cz = X[:-1, :-1] + C / 2, Z[:-1, :-1] + C / 2; cls = np.zeros(cx.shape, np.uint8); ang = np.zeros(cx.shape, np.uint8); tu, Gu = le('land_use'); tl, Gl = le('land'); pol = lambda g: [g] if g.geom_type == 'Polygon' else list(getattr(g, 'geoms', [])); RB = box(X0, Z0, X1, Z1)
POM, CAMPO = [], []
def rumo(p):
    c = np.array(p.simplify(4).exterior.coords); d = np.diff(c, axis=0); l = np.hypot(*d.T); k = l.argmax(); return math.degrees(math.atan2(d[k][1], d[k][0])) % 180
for t, gg in zip(tu['class'], Gu):
    for p in pol(gg):
        if p.geom_type != 'Polygon' or not p.intersects(RB): continue
        k = {'orchard': 1, 'vineyard': 2, 'farmland': 7, 'meadow': 7, 'quarry': 9, 'construction': 9, 'farmyard': 9, 'industrial': 9}.get(t)
        if k: m = dentro(p, cx, cz); a_ = rumo(p); cls[m] = k; ang[m] = int(a_ / 180 * 255); (POM if k < 3 else CAMPO).append((k, p, a_))
S2 = np.load(D + 's2.npy').astype(float); sys.path.insert(0, D); import s2 as _s2
E0, N0_ = _s2.loc(SX0 - 200, SZ1 + 200); E1, N1_ = _s2.loc(SX1 + 200, SZ0 - 200)
def foto0(X, Z):
    q = np.array([_s2.loc(a, b) for a, b in ((SX0, SZ0), (SX1, SZ0), (SX0, SZ1))]); u = (X - SX0) / (SX1 - SX0); v = (Z - SZ0) / (SZ1 - SZ0); E = q[0, 0] + u * (q[1, 0] - q[0, 0]) + v * (q[2, 0] - q[0, 0]); Nn = q[0, 1] + u * (q[1, 1] - q[0, 1]) + v * (q[2, 1] - q[0, 1])
    return np.stack([map_coordinates(S2[..., k], [(N1_ - Nn) / 10 - .5, (E - E0) / 10 - .5], order=1, mode='nearest') for k in range(3)], -1)
foto = lambda X, Z: junta(X, 25, foto0, Z)
f = foto(cx, cz); lum = f.mean(-1); base = gaussian_filter(lum, 14); arv = np.clip((66 - lum) / 34, 0, 1) * np.clip((f[..., 1] - f[..., 2] + 12) / 14, 0, 1); lagoC = dentro(lago, cx, cz) & ~((o[:-1, :-1] > 0) & (s[:-1, :-1] > 0) & (s[:-1, :-1] < L)); arv[lagoC] = 0
mato = (cls == 0) & (arv > .12); cls[mato] = 3
for t, gg in zip(tl['class'], Gl):
    if t == 'forest':
        for p in pol(gg):
            if p.geom_type == 'Polygon' and p.intersects(RB): m = dentro(p, cx, cz) & (cls != 1); cls[m & (cls != 7)] = 3
rib = (dist(rj, cx, cz) < 38) & (o[:-1, :-1] > 0) & (X[:-1, :-1] > -6560 + DX) & (Z[:-1, :-1] > 1400 + DZ); cls[rib & (cls != 1)] = 5; arv[rib] = np.maximum(arv[rib], .6)
ss, oo = s[:-1, :-1], o[:-1, :-1]; pin = (oo > 48) & (oo < 330) & (ss > 60) & (ss < 1000) & (cls != 1) & (cls != 5); cls[pin] = 4
ilha = next(Polygon(r) for r in lago.interiors if Polygon(r).contains(Point(-6466 + DX, 882 + DZ))); m = dentro(ilha, cx, cz); cls[m] = 6; arv[m] = .5
tb, Gb = le('building'); CASAS = [(n or {}, g) for n, g in zip(tb['names'], Gb) if g.within(box(X0 + 40, Z0 + 40, X1 - 4, Z1 - 40))]
linhas = [LineString(np.array(r['p']).reshape(-1, 2) / 10) for r in ruas]; limpo = unary_union([l.buffer(6 if r['c'] in ('secondary', 'primary') else 4.5) for l, r in zip(linhas, ruas)] + [g.buffer(7) for _, g in CASAS]); cls[dentro(limpo.buffer(3), cx, cz)] = 9
cls[lagoC] = 8; cls[(np.abs(oo) < 46) & (ss > -10) & (ss < L + 10) & (cls != 8)] = 9
dens = (np.clip(arv, 0, 1) * 255).astype(np.uint8)
# --- cor do chão
def pinta(x0, z0, x1, z1, w, hh, det):
    k = w / (x1 - x0); px, pz = np.meshgrid(x0 + (np.arange(w) + .5) / k, z0 + (np.arange(hh) + .5) / k); a = foto(px, pz); 
    a = np.where(dentro(lago, px, pz)[..., None], np.array((118, 104, 78.)), a); a = np.clip(a, 0, 255) / 255; a = a ** .72; m = np.array((.665, .60, .45)); c = a.mean((0, 1)); a = a * (m / c) * .55 + m * .45 * (a.mean(-1, keepdims=True) / a.mean()) ; a = np.clip(a, .16, .93); im = Image.fromarray((a * 255).astype(np.uint8)); dr = ImageDraw.Draw(im, 'RGBA'); q = lambda c: [((x - x0) * k, (z - z0) * k) for x, z, *_ in c]
    if det:
        for l, r in zip(linhas, ruas):
            if r['c'] in ('footway', 'steps'): continue
            dr.line(q(l.coords), fill=(190, 166, 122, 120), width=max(1, round((r['w'] + 4) * k)))
        fila = Image.new('L', im.size, 0); df = ImageDraw.Draw(fila)
        for kk, p, an in POM:          # as filas do olival e da vinha, ao rumo de cada parcela
            b = p.bounds; cxm, czm = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2; R_ = math.hypot(b[2] - b[0], b[3] - b[1]) / 2; ca, sa = math.cos(math.radians(an)), math.sin(math.radians(an)); e = 9 if kk == 1 else 7
            for n_ in range(int(-R_ / e), int(R_ / e) + 1):
                l = LineString([(cxm - sa * n_ * e - ca * R_, czm + ca * n_ * e - sa * R_), (cxm - sa * n_ * e + ca * R_, czm + ca * n_ * e + sa * R_)]).intersection(p.buffer(-4))
                for g_ in ([l] if l.geom_type == 'LineString' else getattr(l, 'geoms', [])):
                    if g_.geom_type == 'LineString' and g_.length > 4: df.line(q(g_.coords), fill=120, width=1)
        im = Image.composite(Image.new('RGB', im.size, (92, 104, 62)), im, fila.filter(ImageFilter.GaussianBlur(.5)))
    return im
pinta(X0, Z0, X1, Z1, 1280, 1088, 1).save(G + 'caia.jpg', quality=80); pinta(FX0, FZ0, FX1, FZ1, 660, 950, 0).save(G + 'caia-longe.jpg', quality=78)
# --- água: a albufeira, um pouco por baixo das margens, e do lado do paredão até ao eixo
ag = lago.buffer(16).simplify(3); pj = Polygon([tuple(A - U * 25 + N * 0), tuple(A - U * 25 + N * 900), tuple(B + U * 70 + N * 900), tuple(B + U * 70)]); pm = Polygon([tuple(A - U * 25), tuple(A - U * 25 - N * 60), tuple(B + U * 30 - N * 60), tuple(B + U * 30)]); ag = ag.union(pm).difference(pj).intersection(box(FX0, FZ0, FX1, FZ1)); ag = max(pol(ag), key=lambda g: g.area) if ag.geom_type != 'Polygon' else ag
arr = lambda c: [round(v * 10) for p in list(c)[:-1] for v in p[:2]]
agua = [arr(ag.exterior.coords)] + [arr(r.coords) for r in ag.interiors if Polygon(r).area > 900]
mar = lago.simplify(1.2); margem = [arr(r.coords) for r in [mar.exterior, *mar.interiors] if LineString(r).intersects(box(-7000 + DX, -300 + DZ, -5400 + DX, 1800 + DZ))]
ti, Gi = le('infrastructure'); postes = [[round(g.x, 1), round(g.y, 1), c] for c, g in zip(ti['class'], Gi) if g.geom_type == 'Point' and c in ('power_pole', 'power_tower') and g.within(RB)]; fios = [[round(v * 10) for p in g.coords for v in p[:2]] for c, g in zip(ti['class'], Gi) if g.geom_type == 'LineString' and c in ('power_line', 'minor_line') and g.intersects(RB)]
PROPRIAS = [(x + DX, z + DZ) for x, z in ((-6079, 875), (-6420, 1357), (-6440, 1381), (-6438, 1352), (-6536, 1518), (-6508, 1449))]
casas = []
for n, g in CASAS:
    c = g.centroid
    if any(math.dist(p, (c.x, c.y)) < 9 for p in PROPRIAS) or g.area < 11 or c.x > -1404 or min(l.distance(g) for l in linhas) < .6: continue
    p = shapely.geometry.polygon.orient(g.simplify(.35), -1).exterior.coords[:-1]
    if len(p) >= 3: casas.append([round(v * 10) for q in p for v in q[:2]])
json.dump(dict(x0=X0, z0=Z0, nx=NX, nz=NZ, c=C, fx0=FX0, fz0=FZ0, fn=FN, fm=FM, f=F, agua=AGUA, nos=[[round(a * 10), round(b * 10)] for a, b in nos], ruas=ruas, lago=agua, margem=margem, casas=casas, postes=postes, fios=fios, rio=[[round(v * 10) for p in g.coords for v in p[:2]] for g in pol(rj.intersection(box(-6560 + DX, 1470 + DZ, X1, Z1))) if g.geom_type == 'LineString']), open(G + 'caia.json', 'w'), separators=(',', ':'))
b = b''.join(a.tobytes() for a in ((h * 50).round().astype('<i2'), (fh * 50).round().astype('<i2'), cls, dens, ang)); open(G + 'caia.bin', 'wb').write(b)
print('ruas', len(ruas), 'nós', len(nos), 'casas', len(casas), 'postes', len(postes), 'bin', len(b), 'json', os.path.getsize(G + 'caia.json'), 'jpg', os.path.getsize(G + 'caia.jpg'), os.path.getsize(G + 'caia-longe.jpg')); print('altura', h.min(), h.max(), 'classes', np.bincount(cls.ravel()), 'água', len(agua), sum(map(len, agua)) // 2)
np.save('/tmp/caia_h.npy', h); np.save('/tmp/caia_cls.npy', cls)
