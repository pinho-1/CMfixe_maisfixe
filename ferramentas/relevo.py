# Subidas e descidas das ruas. O relevo de satélite (SRTM, 30 m) vem alisado e tirava força às ladeiras da parte velha.
# Cada linha de SUBIDAS diz quanto sobe uma rua, em %, vista a olho na rua (positivo: sobe da primeira ponta para a segunda).
# Acha-se a correção mais suave possível que dá essas subidas, sem mexer nas outras ruas nem nos sítios com cotas próprias (FIXO).
# uso: python3 relevo.py town.json   (corre-se uma só vez, sobre o relevo acabado de fazer pelo build2.py: ver dados.sh)
import json, math, sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
SUBIDAS = [  # nome, primeira ponta, segunda ponta, % , quem é
 ('Rua da Costanilha Alta', (-217, 45), (-191, 122), 16), ('Rua Aldeia de Pastor', (-235, 52), (-248, 117), 14), ('Rua Vasco Sardinha', (-110, -77), (-165, -113), 0),
 ('Rua do Cavaleiro', (-54, -144), (-122, -169), .5), ('Rua Lourenço Caiola', (-53, -64), (-103, -88), -10), ('Rua General Rodrigues da Costa', (-166, 129), (-130, 73), -11.5),
 ('Rua do Poço', (-137, 155), (-97, 131), -12), ('Rua Vasco Romão', (-51, 172), (-99, 197), 13.5), ('Rua Direita', (-51, 172), (-60, 216), 5), ('Rua Direita', (-25, 141), (-48, 166), 6),
 ('Rua Major Talaya', (2, 40), (-10, 84), -9.5), ('Rua de Ramires', (-10, 84), (-25, 141), -9), ('Bocada da Praça', (58, 82), (62, 47), 10.5), ("Rua Conde D'Avila", (153, 5), (159, 89), -8),
 ('Estrada Militar', (180, 153), (131, 190), -7), ('Estrada Militar', (239, 40), (180, 153), -5), ('Estrada Militar', (169, -44), (271, -2), -2.2), ('Avenida dos Combatentes da Grande Guerra', (193, -125), (238, -98), -2.2),
 ('Rua 5 de Outubro', (-111, 397), (-124, 340), -4.5), ('Rua do Convento', (-111, 397), (70, 223), -7.3)]
# x0, x1, z0, z1, m de passagem à volta: castelo e museus de cima, Porta da Vila, baluarte, praças e recintos com cotas acertadas
FIXO = [(-330, -178, 118, 270, 22), (-290, -140, 280, 430, 18), (160, 212, 125, 207, 8), (384, 592, -715, -540, 40), (-1e4, 1e4, -1e4, -230, 40), (330, 1e4, -1e4, 1e4, 40), (-1e4, 1e4, 520, 1e4, 40), (-1e4, -380, -1e4, 1e4, 40)]
def ate(p, q, r): return max(0, abs(p - (q + r) / 2) - (r - q) / 2)
def corrige(T, conta=print):
    n = T['n'] + 1; C, X0, Z0 = T['cell'] if 'cell' in T else 12.5, T['x0'], T['z0']; H = np.array(T['h'], float).reshape(n, n) / 50
    def w4(x, z):
        fx, fz = (x - X0) / C, (z - Z0) / C; i, j = int(fx), int(fz); fx -= i; fz -= j
        return [(j * n + i, (1 - fx) * (1 - fz)), (j * n + i + 1, fx * (1 - fz)), (j * n + n + i, (1 - fx) * fz), (j * n + n + i + 1, fx * fz)]
    h = H.ravel(); alt = lambda p: sum(h[k] * w for k, w in w4(*p)); R, K, V, B = [], [], [], []; r = 0
    def eq(t, b, w):
        nonlocal r
        for k, v in t: R.append(r); K.append(k); V.append(v * w)
        B.append(b * w); r += 1
    livre = np.zeros((n, n))   # peso de "fica como está"
    for j in range(n):
        for i in range(n):
            x, z = X0 + i * C, Z0 + j * C; s = 1
            for a, b, c, d, m in FIXO: s = min(s, math.hypot(ate(x, a, b), ate(z, c, d)) / m)
            livre[j, i] = s
            if s >= 1 or s > 0: eq([(j * n + i, 1)], 0, .02 + .35 * (1 - s))
            else: eq([(j * n + i, 1)], 0, 50)
            if 0 < i < n - 1 and 0 < j < n - 1 and s > 0:
                k = j * n + i; eq([(k - 1, 1), (k + 1, 1), (k, -2)], 0, .55); eq([(k - n, 1), (k + n, 1), (k, -2)], 0, .55); eq([(k, 1), (k + n + 1, 1), (k + 1, -1), (k + n, -1)], 0, .5)
    feitas = []
    for a in T['roads']:
        P = [(a[7][k] / 10, a[7][k + 1] / 10) for k in range(0, len(a[7]), 2)]; L = sum(math.dist(p, q) for p, q in zip(P, P[1:])); nome = T['names'][a[5]] if a[5] >= 0 else ''
        if L < 12 or not any(-390 < p[0] < 340 and -240 < p[1] < 530 for p in P): continue
        alvo = None
        for s in SUBIDAS:
            if s[0] == nome:
                for u, v, g in ((s[1], s[2], s[3]), (s[2], s[1], -s[3])):
                    if math.dist(P[0], u) < 6 and math.dist(P[-1], v) < 6: alvo = g; feitas.append(s)
        m = max(1, round(L / 14)); Q = []; d = 0; passos = [L * k / m for k in range(m + 1)]; it = iter(passos); prox = next(it); ac = 0
        for p, q in zip(P, P[1:]):
            l = math.dist(p, q)
            while prox is not None and prox <= ac + l + 1e-6: t = (prox - ac) / l if l else 0; Q.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)); prox = next(it, None)
            ac += l
        tot = alt(P[-1]) - alt(P[0])
        for p, q in zip(Q, Q[1:]):
            t = [(k, v) for k, v in w4(*q)] + [(k, -v) for k, v in w4(*p)]; tem = alt(q) - alt(p)
            if alvo is None: eq(t, 0, .45)
            else: eq(t, .6 * (alvo / 100 * L - tot) / m + .4 * (alvo / 100 * L / m - tem), 2.2)   # metade da falta por igual, metade a acertar cada troço
    A = coo_matrix((V, (R, K)), (r, n * n)).tocsr(); d = spsolve((A.T @ A).tocsc(), A.T @ np.array(B)); h2 = h + d
    falta = [s for s in SUBIDAS if s not in feitas]
    if falta: conta('ruas por encontrar:', falta)
    h = h2; T['h'] = [int(round(v * 50)) for v in h2]; T['subidas'] = 1
    for s in SUBIDAS: L = math.dist(s[1], s[2]); h = h2; b = alt(s[2]) - alt(s[1]); h = H.ravel(); c = alt(s[2]) - alt(s[1]); conta(f'{s[0][:30]:30} era {c / L * 100:6.1f}%  pedido {s[3]:6.1f}%  ficou {b / L * 100:6.1f}%')
    conta('correção: de %.1f a %.1f m, em %d pontos com mais de 20 cm' % (d.min(), d.max(), (abs(d) > .2).sum())); return d.reshape(n, n)
if __name__ == '__main__':
    T = json.load(open(sys.argv[1]))
    if T.get('subidas'): print('o relevo já tem as subidas'); sys.exit()
    d = corrige(T); json.dump(T, open(sys.argv[1], 'w'), separators=(',', ':'), ensure_ascii=False)
