"""Santuário da Senhora da Enxara e a estrada até lá. Escreve game/data/enxara.json e enxara.jpg.
Partida: o traçado da N373 e da CM1109 (OpenStreetMap, pelo OSRM, 29/12/2026), o relevo SRTM (dados/N39W008.hgt.gz) e o que se mediu a olho na vista de cima do Google Maps.
Coordenadas do jogo: x para este, z para sul, metros; altura 0 = 235 m.
Escala (pedido do Ivan, 29/12/2026): do centro da vila ao santuário são 9626 m de estrada; no jogo são 63 % disso, 6064 m. Como a vila já está à escala verdadeira, é a estrada
cá fora que encolhe (k), com o mesmo feitio. A ponte, o parque e o santuário ficam à escala 1:1. Para mudar a distância: ESCALA."""
import json, math, os, base64, gzip
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageDraw, ImageFilter
ESCALA = .63; A = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(A, '..', 'game', 'data', '')
D = json.load(open(os.path.join(A, 'dados', 'enxara.json')))      # rota: [lat, lon] do centro ao santuário
P = lambda la, lo: ((lo + 7.0695) * 86498, (39.0128 - la) * 110990)
R = [P(*p) for p in D['rota']]; S = [0]
for a, b in zip(R, R[1:]): S.append(S[-1] + math.dist(a, b))
tn = json.load(open(G + 'town.json')); N0 = 816; n0 = tuple(v / 10 for v in tn['nodes'][N0])      # nó onde a N373 sai do mapa da vila
def corre(P_, s):
    for a, b in zip(P_, P_[1:]):
        d = math.dist(a, b)
        if s <= d: return (a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d)
        s -= d
    return P_[-1]
def perto(P_, q): return min(((math.dist(corre(P_, s), q), s) for s in np.arange(0, sum(math.dist(a, b) for a, b in zip(P_, P_[1:])), 4)))[1]
O2 = (4580.1, -7560.7)                      # origem do santuário, na realidade
SW = (-156, 84); L2 = [SW, (-132, 55.3), (-112, 19), (-87, -11.5), (-68, -36), (-59, -47)]      # ponte e subida até ao cruzamento
L3 = [(-59, -47), (-49, -41), (-38, -30), (-28, -21), (-14, -9), (-8.5, 0)]      # do cruzamento ao largo
L4 = [(-8.5, 0), (-5, 12), (4, 23), (20, 41), (44, 63), (78, 97)]; L5 = [(-59, -47), (-46, -62.8), (-30, -72), (20, -92), (62, -107), (88, -111), (140, -110)]; L6 = [(78, 97), (140, 132), (240, 190)]
comp = lambda q: sum(math.dist(a, b) for a, b in zip(q, q[1:]))
s0, s1 = perto(R, n0), perto(R, (O2[0] + SW[0], O2[1] + SW[1])); print('ponte a', math.dist(corre(R, s1), (O2[0] + SW[0], O2[1] + SW[1])), 'm da rota')
local = comp(L2) + comp(L3); fora = s1 - s0; k = (ESCALA * S[-1] - s0 - local) / fora; print('real', S[-1], 'vila', s0, 'local', local, 'fora', fora, 'k', k)
real = [n0] + [r for r, s in zip(R, S) if s0 + 30 < s < s1 - 40] + [(O2[0] + SW[0], O2[1] + SW[1])]
J = lambda p: (n0[0] + (p[0] - n0[0]) * k, n0[1] + (p[1] - n0[1]) * k); est = [J(p) for p in real]; o = (est[-1][0] - SW[0], est[-1][1] - SW[1]); loc = lambda q: [(o[0] + x, o[1] + z) for x, z in q]
print('origem no jogo', o, 'total', s0 + comp(est) + local)
xs = [p[0] for p in est]; zs = [p[1] for p in est]; C = 12.5; X0 = 1400; X1 = int(X0 + math.ceil((o[0] + 330 - X0) / 400) * 400); Z1 = -800; Z0 = int(Z1 - math.ceil((Z1 - o[1] + 330) / 400) * 400); NX, NZ = int((X1 - X0) / C), int((Z1 - Z0) / C); print('malha', X0, X1, Z0, Z1, NX, NZ, 'min x', min(xs))
# --- relevo: das altitudes, na realidade, para o jogo
DEM = np.frombuffer(gzip.open(os.path.join(A, 'dados', 'N39W008.hgt.gz')).read(), '>i2'); ND = int(len(DEM) ** .5); DEM = gaussian_filter(DEM.reshape(ND, ND).astype(float), 1.4)
rbf = lambda q: map_coordinates(DEM, [(40 - 39.0128 + q[:, 1] / 110990) * (ND - 1), (.9305 + q[:, 0] / 86498) * (ND - 1)], order=1, mode='nearest') - 235
def alt(X, Z):
    sh = X.shape; X, Z = X.ravel(), Z.ravel(); a = np.stack([n0[0] + (X - n0[0]) / k, n0[1] + (Z - n0[1]) / k], 1); b = np.stack([X - o[0] + O2[0], Z - o[1] + O2[1]], 1)
    d = np.hypot(X - o[0] + 60, Z - o[1]); t = np.clip((420 - d) / 220, 0, 1); t = t * t * (3 - 2 * t); ha = rbf(a); hb = rbf(b); return (ha + (hb - ha) * t).reshape(sh)
TH = np.array(tn['h'], float).reshape(225, 225) / 50
def borda(X, Z, h):
    cx, cz = np.clip(X, -1400, 1400), np.clip(Z, -1600, 1200); d = np.hypot(X - cx, Z - cz); v = map_coordinates(TH, [((cz + 1600) / 12.5).ravel(), ((cx + 1400) / 12.5).ravel()], order=1).reshape(X.shape); t = np.clip(d / 320, 0, 1); t = t * t * (3 - 2 * t); return v + (h - v) * t
X, Z = np.meshgrid(X0 + np.arange(NX + 1) * C, Z0 + np.arange(NZ + 1) * C); h = borda(X, Z, gaussian_filter(alt(X, Z), 1.2))
def ate(P_, X, Z):      # distância a uma linha
    r = np.full(X.shape, 1e9)
    for (ax, az), (bx, bz) in zip(P_, P_[1:]): dx, dz = bx - ax, bz - az; t = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1); r = np.minimum(r, np.hypot(X - ax - dx * t, Z - az - dz * t))
    return r
passo = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# o santuário: largo de nível, o parque um lanço de escadas abaixo e o vale do rio
U, V = X - o[0], Z - o[1]; LARGO, PARQUE, AGUA = -31.1, -36.6, -38.5      # o largo fica 5,5 m acima do parque (pedido do Ivan, 29/12/2026): segura-o o muro alto, e a estrada sobe da ponte até lá
muro = [(-60, -40), (-42, -21), (-14.2, 10.6), (4.5, 28.6), (40, 66), (78, 104), (140, 142), (260, 210)]
rio = [(-900, -520), (-620, -300), (-420, -170), (-260, -50), (-187, 17), (-144, 69), (-75, 117), (-19, 158), (31, 190), (62, 226), (120, 300), (170, 420), (190, 620)]
def chaikin(L, n=2):
    for _ in range(n): L = [L[0]] + [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(L, L[1:]) for t in (.25, .75)] + [L[-1]]
    return L
rio = chaikin(rio)
# a beira do rio, irregular: p é a distância à linha de água (negativa dentro dela) e k o feitio da margem (0 areia baixa, 1 barranco)
def beira(U, V):
    n = np.sin(U * .121 + V * .067) + .7 * np.sin(U * -.083 + V * .173 + 1.7) + .5 * np.sin(U * .29 + V * .21 + 4.1) + .35 * np.sin(U * .47 - V * .39 + .6); k = np.clip(.5 + .42 * np.sin(U * .052 - V * .071 + 2.2) + .3 * np.sin(U * .13 + V * .11), 0, 1)
    return ate(rio, U, V) - (10.6 + 1.05 * n), k
def leito_fino(U, V, base):
    p, k = beira(U, V); f = .16 * np.sin(U * .8 + V * .5) * np.sin(V * .9 - U * .3); dentro_ = AGUA - np.minimum(1.95, .05 + (-p) * (.16 + .30 * k) + np.maximum(-p - 3, 0) * .08) + f * np.clip(-p / 4, 0, 1)
    fora_ = AGUA + .02 + (.10 + .55 * k) * passo(0, 1.1 + 2.2 * (1 - k), p) + np.clip(p, 0, 9) * .055; y = np.where(p < 0, dentro_, fora_); return y + (np.maximum(base, AGUA + .55) - y) * passo(5, 13, p)
MURO = [(-42, -21), (-40.9, -15.4), (-14.4, 9.9), (-10.9, 14.2), (4.5, 28.3), (20.4, 46)]                       # muro de suporte: de um lado o largo, do outro o parque
TALUDE = [(20.4, 46), (42, 65.8), (76, 99.8), (138, 135), (260, 205), (420, 205)]                              # daqui para a frente a rua acaba em talude
RAMPA = [(-140, 60), (-108.5, 18), (-83, -12.5), (-58.7, -19.5), (-42, -21)]; OUTRO = [(-73, -40), (-91, -15), (-115.5, 15), (-150, 62)]      # a estrada que sobe da ponte e o triângulo de alcatrão
NORTE = [(420, -300), (-60, -300), (-74, -90), (-68, -52), (-73, -40)]
def dentro(P_, X, Z):
    r = np.zeros(X.shape, bool)
    for (ax, az), (bx, bz) in zip(P_, P_[1:] + P_[:1]): r ^= ((az > Z) != (bz > Z)) & (X < (bx - ax) * (Z - az) / ((bz - az) or 1e-9) + ax)
    return r
def campos(nat, U, V):      # as alturas do lado de cima e do lado de baixo do muro, e quem está em cima
    d0 = np.hypot(U - 10, V + 5); peso = 1 - passo(85, 170, d0); dr = ate(rio, U, V); vale = -37.3 + np.clip(dr - 60, 0, 400) * .012
    q = U * .61 - V * .79; alto = nat + (LARGO - nat) * peso; r = np.clip((-14 - q) / 74, 0, 1); r = r + .12 * np.sin(r * 2 * np.pi) * -.5; alto = np.where(U < -41.9, np.minimum(alto, LARGO + (-37.05 - LARGO) * r), alto)
    baixo = nat + (PARQUE - nat) * peso; baixo = np.where(dr < 150, np.minimum(baixo, vale + passo(45, 150, dr) * 40), baixo); baixo = np.where((dr < 60) & (d0 > 120), np.maximum(baixo, -37.45), baixo); baixo = np.minimum(baixo, np.maximum(AGUA - 1.5 + np.maximum(dr - 2.5, 0) ** 1.5 * .1, AGUA - 1.5))
    t = np.minimum(np.minimum(passo(0, 13, ate(TALUDE, U, V)), passo(0, 13, ate(RAMPA, U, V))), np.minimum(passo(0, 16, ate(OUTRO, U, V)), passo(0, 45, ate(NORTE, U, V))))
    return alto, alto + (baixo - alto) * t, dentro(MURO + TALUDE[1:] + NORTE + OUTRO[1:] + RAMPA[:-1], U, V)
dr = ate(rio, U, V); nat = h; alto, baixo, cima = campos(nat, U, V); h = np.where(cima, alto, baixo)
# --- estradas: perfil suave, e o relevo encosta-se a elas
def assenta(P_, meia, sai, sig, fix=None):
    global h
    n = max(3, int(comp(P_) / 6)); q = np.array([corre(P_, comp(P_) * i / n) for i in range(n + 1)]); y = map_coordinates(h, [(q[:, 1] - Z0) / C, (q[:, 0] - X0) / C], order=1, mode='nearest'); y = gaussian_filter(y, sig, mode='nearest') if sig else y
    if fix: y = fix(q, y)
    b = [max(0, int((q[:, 0].min() - 60 - X0) / C)), int((q[:, 0].max() + 60 - X0) / C) + 1, max(0, int((q[:, 1].min() - 60 - Z0) / C)), int((q[:, 1].max() + 60 - Z0) / C) + 1]; sx, sz = X[b[2]:b[3], b[0]:b[1]], Z[b[2]:b[3], b[0]:b[1]]
    yy = np.zeros(sx.shape); w = yy + 1e-30; dd = yy + 1e9
    for (a, c), v in zip(q, y): d = (sx - a) ** 2 + (sz - c) ** 2; e = np.exp(-d / 98); yy += e * v; w += e; dd = np.minimum(dd, d)
    t = 1 - passo(meia, meia + sai, np.sqrt(dd)); rio_ = dr[b[2]:b[3], b[0]:b[1]] > 17; edge = np.clip((sx - 1400) / 40, 0, 1); a = h[b[2]:b[3], b[0]:b[1]]; h[b[2]:b[3], b[0]:b[1]] = a + (np.where(w > 1e-20, yy / w, a) - a) * t * rio_ * edge
fork = min(range(len(real)), key=lambda i: math.dist(real[i], P(39.0716, -7.0282)))
def desce(q, y): d = ate(loc(rio), q[:, 0], q[:, 1]); return np.where(d < 70, -37.1 + (y + 37.1) * passo(30, 70, d), y)
assenta(est, 9, 34, 9, desce); assenta(loc(L2)[1:], 6, 16, 2, desce); assenta(loc(L5), 4, 12, 3); assenta(loc(L4)[3:], 4, 10, 2); assenta(loc(L6), 4, 14, 3)
h[:, 0] = [TH[int((z + 1600) / 12.5), 224] if z >= -1600 else v for z, v in zip(Z[:, 0], h[:, 0])]
# --- o sítio do muro em ponto pequeno: 1,56 m por célula e duas alturas, a de cima e a de baixo do muro; na beira cose com a malha normal
QN, QC = 32, 8; oi, oj = int(round((o[0] - 130 - X0) / C / 2)) * 2, int(round((o[1] - 80 - Z0) / C / 2)) * 2; qi, qj = oi - 12, oj - 4; n = QN * QC; a_, b_ = np.meshgrid(np.arange(n + 1) / QC, np.arange(n + 1) / QC); fu, fv = X0 + (qi + a_) * C - o[0], Z0 + (qj + b_) * C - o[1]
tri = lambda H_: (lambda i, j, u, v: np.where(u + v < 1, H_[j, i] + (H_[j, i + 1] - H_[j, i]) * u + (H_[j + 1, i] - H_[j, i]) * v, H_[j + 1, i + 1] + (H_[j + 1, i] - H_[j + 1, i + 1]) * (1 - u) + (H_[j, i + 1] - H_[j + 1, i + 1]) * (1 - v)))(np.minimum(a_.astype(int), QN - 1) + qi, np.minimum(b_.astype(int), QN - 1) + qj, a_ - np.minimum(a_.astype(int), QN - 1), b_ - np.minimum(b_.astype(int), QN - 1))
fa, fb, fc = campos(map_coordinates(nat, [(qj + b_).ravel(), (qi + a_).ravel()], order=3, mode='nearest').reshape(a_.shape), fu, fv); longe = ate(MURO, fu, fv) > 4.5; fs = np.where(fc, fa, fb); fa, fb = np.where(longe, fs, fa), np.where(longe, fs, fb)
bd = np.minimum(np.minimum(a_ - 12, 28 - a_), np.minimum(b_ - 4, 20 - b_)); co = passo(0, 1.6, bd);      # o muro: 200 m de lado, dentro do remendo de 400 m que apanha também o rio
gr = tri(h); fa, fb, fs = gr + (fa - gr) * co, gr + (fb - gr) * co, gr + (fs - gr) * co
es = np.minimum(ate([(-157, 85.2), (-172, 103), (-186, 119), (-215, 134)], fu, fv), ate([(-131.2, 54.3), (-112, 19), (-87, -11.5)], fu, fv)); rw = (1 - passo(24, 38, ate(rio, fu, fv))) * passo(0, 1.6, np.minimum(np.minimum(a_, QN - a_), np.minimum(b_, QN - b_))) * passo(2.4, 6, es); lf = leito_fino(fu, fv, fs); fa, fb, fs = fa + (lf - fa) * rw, fb + (lf - fb) * rw, fs + (lf - fs) * rw
m_i = slice(qj + 1, qj + QN), slice(qi + 1, qi + QN); h[m_i] = fs[QC:-QC:QC, QC:-QC:QC]; print('remendo', qi, qj, 'canto', fu[0, 0], fv[0, 0], 'desnível', [round(float(fa[j, i] - fb[j, i]), 1) for p in [(-41, -18), (-30, -5), (-20, 4.5), (0, 24), (12, 36.5), (19, 44)] for j, i in [np.unravel_index(np.argmin(np.hypot(fu - p[0], fv - p[1])), fu.shape)]])
# malha de longe: células de 100 m à volta de tudo, com a fina por dentro
F = 100; FX0, FX1, FZ0, FZ1 = -1400, 7000, -8000, 4000; FN, FM = (FX1 - FX0) // F, (FZ1 - FZ0) // F; fx, fz = np.meshgrid(FX0 + np.arange(FN + 1) * F, FZ0 + np.arange(FM + 1) * F)
fh = alt(fx.astype(float), fz.astype(float)); fh = np.clip(fh, -40, 90); fora_ = passo(300, 1500, np.maximum.reduce([X0 - fx, fx - X1, Z0 - fz, fz - Z1, np.zeros(fx.shape)])); fh = fh + (np.where(fx > 1400, np.clip(fh, 0, 60), 20) - fh) * fora_; fh = borda(fx, fz, fh)
fh = np.where(fz > 1200, fh + (6 - fh) * passo(1200, 1700, fz), fh); w6 = 1 - passo(0, 500, fx + 1400); fh = np.where(fz < -1600, fh + (np.interp(-1600 - fz, [0, 300], [TH[0, 0], 6]) - fh) * w6, fh)
fh = np.where((np.abs(fx) < 1400) & (fz > -1600) & (fz < 1200), fh - 4, fh)      # por baixo da vila, para não se ver uma frincha na beira do mapa dela
i, j = int((X0 - FX0) / F), int((Z0 - FZ0) / F); fh[j:j + NZ // 8 + 1, i:i + NX // 8 + 1] = h[::8, ::8]
r8 = lambda v: np.interp(np.arange(len(v)), np.arange(0, len(v), 8), v[::8]); h[0] = r8(h[0]); h[:, -1] = r8(h[:, -1]); h[-1] = r8(h[-1])
# --- uso do chão, em parcelas: 1 olival, 3 montado, 5 margem do rio, 7 seara, 9 limpo
cx, cz = X[:-1, :-1] + C / 2, Z[:-1, :-1] + C / 2; rg = np.random.default_rng(1109); via = [est, loc(L2), loc(L3), loc(L4), loc(L5), loc(L6)]
sem = np.stack([rg.uniform(X0, X1, 150), rg.uniform(Z0, Z1, 150)], 1); vx, vz = cx + 25 * np.sin(cz / 90), cz + 25 * np.sin(cx / 80); par = np.argmin([(vx - a) ** 2 + (vz - b) ** 2 for a, b in sem], 0); cam = []
m_ = [est[int(len(est) * t)] for t in (.55, .72)]
for a, b in sem: d = math.dist((a, b), o); r = rg.random(); cam.append((1 if r < .78 else 7) if d < 900 else (1 if r < .28 else 7 if r < .62 else 3))
cls = np.array(cam, np.uint8)[par]; ang = (rg.random(150) * 255).astype(np.uint8)[par]; u, v = cx - o[0], cz - o[1]; ri = ate(rio, u, v); cls[(ri < 62) & (ri > 9)] = 5; cls[ri <= 9] = 8; dens = np.full(cls.shape, 90, np.uint8); dens[cls == 5] = 170
cls[(np.hypot(u - 10, v) < 175) & (cls != 5) & (cls != 8)] = 7; cls[(u > -130) & (u < 130) & (v > -130) & (v < 130) & (ate(muro, u, v) < 62)] = 9; cls[np.hypot(u - 10, v) < 62] = 9
cl2 = ate([(-92, -22), (-60, 36), (0, 96), (70, 150), (140, 210)], u, v) < 11; cls[cl2] = 9
for p, r in ((est, 9), (loc(L2), 9), (loc(L5), 6), (loc(L6), 6), (loc(L4), 7)): cls[(ate(p, cx, cz) < r) & (cls != 8)] = 9
cls[(cx < X0 + 14)] = 9
# --- cor do chão
W = 1024; H = int(W * (Z1 - Z0) / (X1 - X0)); kk = W / (X1 - X0); up = lambda a, o_=0: map_coordinates(a.astype(float), np.meshgrid((np.arange(H) + .5) / kk / C - .5, (np.arange(W) + .5) / kk / C - .5, indexing='ij'), order=o_, mode='nearest')
COR = {1: (163, 141, 104), 3: (158, 146, 101), 5: (104, 120, 60), 7: (184, 158, 112), 8: (96, 92, 70), 9: (176, 156, 118)}; k2 = up(cls).astype(int); pp = up(par).astype(int); im = np.zeros((H, W, 3)); tom = 1 + (rg.random(150) - .5) * .22; quente = (rg.random(150) - .5) * .12
for c, v_ in COR.items(): im[k2 == c] = v_
t_ = np.where((k2 == 1) | (k2 == 3) | (k2 == 7), tom[pp], 1); im *= t_[..., None]; im[..., 0] *= 1 + np.where(k2 == 7, quente[pp], 0); im = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.3)); dr_ = ImageDraw.Draw(im, 'RGBA')
gx, gz = np.meshgrid((np.arange(W) + .5) / kk + X0 - o[0], (np.arange(H) + .5) / kk + Z0 - o[1]); perto_ = (np.abs(gx + 100) < 330) & (np.abs(gz - 70) < 330); pb_, kb_ = beira(gx, gz); arr = np.array(im, float); st = lambda a, b: passo(a, b, pb_)[..., None]
mistura = lambda A_, c, t: A_ + (np.array(c, float) - A_) * t; rel = mistura(arr, (126, 122, 74), 1 - st(9, 26)); rel = mistura(rel, (98, 108, 54), 1 - st(4, 10)); rel = mistura(rel, (158, 141, 104), (1 - st(1.6, 5)) * (1 - kb_)[..., None]); rel = mistura(rel, (92, 80, 56), 1 - st(.2, 1.8)); rel = mistura(rel, (62, 60, 40), 1 - st(-3, 0)); arr = np.where(perto_[..., None], rel, arr); im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); dr_ = ImageDraw.Draw(im, 'RGBA')
for p in via: dr_.line([((a - X0) * kk, (b - Z0) * kk) for a, b in p], fill=(188, 166, 124, 130), width=max(2, round(11 * kk)))
ru = np.array(im, float) * (1 + gaussian_filter(rg.standard_normal((H, W)), 1.1)[..., None] * .16 + gaussian_filter(rg.standard_normal((H, W)), 9)[..., None] * .9); Image.fromarray(np.clip(ru, 0, 255).astype(np.uint8)).save(G + 'enxara.jpg', quality=80)
# --- escrita
dz = lambda P_: [round(v * 10) for p in P_ for v in p]; b64 = lambda a: base64.b64encode(a.tobytes()).decode(); H16 = lambda a: (a * 50).round().astype('<i2')
nos = [est[fork], loc(L2)[0], loc(L2)[-1], loc(L3)[-1], loc(L4)[-1], loc(L5)[-1], loc(L6)[-1]]
ruas = [dict(c='secondary', w=6.4, a=-1 - N0, b=0, p=dz(est[:fork + 1])), dict(c='unclassified', w=4.6, a=0, b=1, p=dz(est[fork:])), dict(c='unclassified', w=4.2, a=1, b=2, p=dz(loc(L2)), vis=[400, round(comp(L2) * 10)]), dict(c='unclassified', w=6, a=2, b=3, p=dz(loc(L3)), ax=1), dict(c='unclassified', w=6, a=3, b=4, p=dz(loc(L4)), ax=1), dict(c='track', w=3.4, a=2, b=5, p=dz(loc(L5))), dict(c='track', w=3.4, a=4, b=6, p=dz(loc(L6)))]
json.dump(dict(x0=X0, z0=Z0, nx=NX, nz=NZ, c=C, fx0=FX0, fz0=FZ0, fn=FN, fm=FM, f=F, o=[round(v, 2) for v in o], agua=AGUA, largo=LARGO, muro=dict(i=qi, j=qj, n=QN, k=QC, a=b64(H16(fa)), b=b64(H16(fb)), p=[list(p) for p in RAMPA[-2:-1] + MURO + TALUDE[1:2]]), h=b64(H16(h)), fh=b64(H16(fh)), cls=b64(cls), dens=b64(dens), ang=b64(ang), nos=[dz([n]) for n in nos], ruas=ruas, rio=dz(loc(rio)), km=[round(S[-1]), round(s0 + comp(est) + local)]), open(G + 'enxara.json', 'w'), separators=(',', ':'))
i_ = lambda x, z: round(float(map_coordinates(h, [[(z - Z0) / C], [(x - X0) / C]], order=1)[0]), 2); print('alturas: largo', i_(o[0], o[1]), 'parque', i_(o[0] - 30, o[1] + 40), 'ponte', i_(*loc([SW])[0]), i_(o[0] - 144, o[1] + 69), 'fork', i_(*est[fork]), 'saída', i_(1420, est[1][1]))
y = [i_(*corre(est, s)) for s in np.arange(10, comp(est), 20)]; print('inclinação máxima', max(abs(a - b) / 20 for a, b in zip(y, y[1:]))); print('tamanho', os.path.getsize(G + 'enxara.json'), os.path.getsize(G + 'enxara.jpg'), np.bincount(cls.ravel()))
