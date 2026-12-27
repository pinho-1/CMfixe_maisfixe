# Confere as notas das casas: chaves, cores, peças, paredes que não dão para a rua e larguras a mais
import json, re, math, sys, collections
sys.argv = ['vis.py']
src = open('/home/user/scripts/vis.py').read().split("if __name__ == '__main__':")[0]
exec(src)
COR_JS = set(re.findall(r"'?([\w.]+)'?: 0x", re.search(r'export const COR = K\(\{(.*?)\}\)', open('/home/user/game/js/houses.js').read(), re.S).group(1)))
LARG = dict(w=1.05, W=1.75, s=.62, a=1.05, A=1.7, d=1, D=1.55, G=2.55, G2=3.2, V=2.3, l=1, o=1.7, P=2.3, b=1.08, ac=.8, az=.5, g=1.05, ad=1.1, n=.62, m=.5)
C = collections.Counter(); prob = []
def cor_ok(c): return c in COR_JS or re.fullmatch(r'#[0-9a-f]{6}', c)
for i, L in casas.items():
    if len(L) > 1: C['repetidas'] += 1; prob.append((i, 'repetida', len(L)))
    if i >= len(B): prob.append((i, 'não existe', '')); continue
    n = len(B[i][4]) // 2
    for v in L:
        for k in ('w', 'w2', 'f', 'pil', 'gr', 'G', 'd', 'tc'):
            if k in v and not cor_ok(v[k].split(':')[0]): prob.append((i, 'cor ' + k, v[k]))
        for k in ('b',):
            if k in v and not cor_ok(v[k].split(':')[0]): prob.append((i, 'cor ' + k, v[k]))
        for k in ('u', 'g'):
            if k in v:
                s = v[k]; s = s.split('.')[1] if s.startswith('win') and '.' in s else 'bco' if s.startswith('win') else s
                if not cor_ok(s): prob.append((i, 'cor ' + k, v[k]))
        for q in ('f', 'pil', 'w'):
            if q in v and ':' in v[q]: prob.append((i, 'dois pontos ' + q, v[q]))
        for e, t in v['E'].items():
            if e >= n: prob.append((i, 'parede não existe', e)); continue
            if B[i][3][e] != '2': C['parede sem rua'] += 1; prob.append((i, 'parede %d tipo %s' % (e, B[i][3][e]), t[:40]))
            c = B[i][4]; Lp = math.hypot(c[(2*e+2) % (2*n)] - c[2*e], c[(2*e+3) % (2*n)] - c[2*e+1]) / 10
            if len(t.split('|')) != int(v.get('n', 1)): prob.append((i, 'pisos', '%d em n=%s' % (len(t.split('|')), v.get('n'))))
            for p in t.split('|'):
                its = [x for x in re.findall(r'[^\s\[\]{}]+', p)]
                for x in its:
                    if x != '.' and x not in LARG: C['peça ' + x] += 1; prob.append((i, 'peça', x))
                s = sum(LARG.get(x, 1) for x in its if x != '.')
                if s > Lp + .3: prob.append((i, 'larga', 'E%d %.1f m para %.1f: %s' % (e, s, Lp, p)))
print(C); so = set(sys.argv[1:])
for p in prob:
    if p[1] not in ('repetida',): print(*p)
print('repetidas', [p[0] for p in prob if p[1] == 'repetida'])
