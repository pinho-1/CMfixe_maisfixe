# onde fica uma rua: python3 ondefica.py "parte do nome" ... -> pontos de cada troço
import json, sys, unicodedata
T = json.load(open('/home/user/game/data/town.json')); s = lambda t: unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
N = T['names']
for q in sys.argv[1:]:
    print('==', q)
    for i, r in enumerate(T['r'] if 'r' in T else T['roads']):
        n = N[r[5]] if isinstance(r[5], int) and r[5] >= 0 and r[5] < len(N) else (r[5] or '')
        if s(q) in s(str(n)):
            p = r[7]; print(i, n, r[2], 'l', r[3] / 10, 'piso', r[8] if len(r) > 8 else '', ' '.join(f'({p[k]/10:.0f},{p[k+1]/10:.0f})' for k in range(0, len(p), 2))[:200])
