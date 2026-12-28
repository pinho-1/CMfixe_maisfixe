# Fecha os espaços vazios entre casas que na vila não existem (vistos no satélite do Google Maps em 2026-12-28: quase todos são muros, portões ou garagens).
# 1) . ./srv.sh; node play.mjs dumpT.js   tira o mapa do jogo já com as zonas feitas à mão  2) TOWN=/tmp/T_run.json python3 tapa.py cand  3) . ./srv.sh; node play.mjs aberto.js   vê por onde passa mesmo uma pessoa  4) python3 tapa.py escreve
# Peças em T.tapa, que o world.js junta ao mapa: ['b', altura dm, contorno] anexo; ['m', código, x1, z1, x2, z2] muro; ['p', código, folhas, x1, z1, x2, z2] portão
import sys, json, math, hashlib
CAND, LIVRE, OUT = '/tmp/cand.json', '/tmp/livre.json', '/home/user/game/data/town.json'
# passagens verdadeiras, ficam abertas (x, z)
ABERTAS = [(433, -558), (467, -526), (486, -540), (504, -554), (484, -592), (503, -610), (526, -618), (553, -647), (520, -584), (468, -564), (323, -639), (799, -478), (466, -24), (669, -186), (859, -395), (378, 3)]
h = lambda *a: int(hashlib.md5(','.join(map(str, a)).encode()).hexdigest()[:8], 16) / 2 ** 32
if sys.argv[1] == 'cand':
    sys.argv = ['x', '14']; import fendas as F
    F.LM = 14; L = [g for g in F.fendas() if g[6] == '-' and -480 < g[3] < 920 and -1000 < g[4] < 460 and not any(math.hypot(g[3] - x, g[4] - z) < 3 for x, z in ABERTAS)]
    json.dump([[int(g[0]), int(g[1]), g[2], g[7], *map(float, F.PONTAS[g]), F.T['b'][g[0]][1], F.T['b'][g[1]][1]] for g in L], open(CAND, 'w')); print(len(L), 'candidatos'); sys.exit()
C, V = json.load(open(CAND)), json.load(open(LIVRE)); T = json.load(open(OUT)); P = []; n = dict(b=0, m=0, p=0)
r = lambda *a: [round(v * 10) for v in a]
for c, v in zip(C, V):
    if not any(v): continue
    A, B, _, rua, ax, az, bx, bz, nx, nz, fundo, ha, hb = c; W = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / W, (bz - az) / W
    if (-uz * nx + ux * nz) > 0: nx, nz = -uz, ux
    else: nx, nz = uz, -ux
    q = h(A, B); cheio = all(v); at = lambda s, d: (ax + ux * s + nx * d, az + uz * s + nz * d); cod = 16 + 20 * (A + 1); fd = max(2.2, min(4.8, fundo))
    def anexo(a, b, alt, d0=.25):   # a frente vira-se para a rua
        e = [at(a, d0), at(b, d0), at(b, d0 + fd), at(a, d0 + fd)]
        if -(e[1][1] - e[0][1]) * -nx + (e[1][0] - e[0][0]) * -nz < 0: e = [e[1], e[0], e[3], e[2]]
        P.append(['b', alt, r(*[k for p in e for k in p])]); n['b'] += 1
    def muro(a, b):
        if b - a > .15: P.append(['m', cod, *r(*at(a, .12), *at(b, .12))]); n['m'] += 1
    def portao(a, b): P.append(['p', cod, 2 if b - a > 1.7 else 1, *r(*at(a, .12), *at(b, .12))]); n['p'] += 1
    if W < 1.6: anexo(-.15, W + .15, max(22, min(ha, hb, 62) - 4)); continue
    if W < 3.7:
        if cheio and q < .62: anexo(-.12, W + .12, 25 + int(q * 9))
        elif W < 2.1: portao(.12, W - .12)
        else: g = 1.1 if W < 3 else 2.4; k = (W - g) / 2; muro(0, k); portao(k, k + g); muro(k + g, W)
        continue
    lado = q * 7 % 1 < .5
    if cheio and q < .55 and W < 10:
        L = 3.1; a, b = (-.12, L) if lado else (W - L, W + .12); anexo(a, b, 25 + int(q * 9)); u0, u1 = (L, W) if lado else (0, W - L); R = u1 - u0
        if R > 2: muro(u0, u0 + .4); portao(u0 + .4, u0 + 1.5); muro(u0 + 1.5, u1)
        else: muro(u0, u1)
    else:
        g = 2.8; k = .6 if lado else W - .6 - g; muro(0, k); portao(k, k + g); muro(k + g, W)
T['tapa'] = P; json.dump(T, open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'fendas fechadas', sum(any(v) for v in V), 'já fechadas', sum(not any(v) for v in V))
