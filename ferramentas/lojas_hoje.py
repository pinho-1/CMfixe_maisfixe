# Os comércios como estão hoje (Google Maps e Street View, vistos em 2026-12-28). Corre depois do build2/fix/fecha, sobre o town.json.
# A posição na lista conta para as gravações: quem fechou fica no lugar com o tipo 'x' (não se desenha); os novos vão para T.novas, que o world.js junta no fim.
import json, math
from shapely.geometry import Point, LineString
OUT = '/home/user/game/data/town.json'; T = json.load(open(OUT)); S = T['shops']
FECHOU = ['Universal Seguros', "Nail'Susana", 'Manuela Receitas com Amor', 'Loja Social', 'Coffee Queen', 'Ramalho Pinheiro', 'Rádio Campo Maior', 'Churraria O Galhetas', 'Frutaria', 'O Forno', 'Farmácia Gonçalves', 'Artesanato Passarinhos',
  "Gentleman's Barber", 'Quiosque D. João I', 'Drogaria Ruivo', 'Car Zone copas & tapas', 'Costura Mayor', 'Megamix', 'Assembleia de Deus', 'Bar dos Bombeiros']
MUDA = {'Casa Pai Machado': ('Casa Pai Machado', 'r'), 'Mobilaria': ('Mobilária', 's'), 'Super Doner Kebab': ('Carnes Veríssimo', 'l'), 'Vilanatura': ('Vila Natura', 's'), 'Naturevintagehouse': ('Nature & Vintage', 's'), 'Encanto Maior': ('Palacete Encanto Maior', 's'),
  'À do Toni': ('À do Toni', 'm'), 'Florista Ângela': ('Susy Flowers', 'l'), 'Taberna do Barata': ('Encontros Improváveis', 'c'), 'Luxury Salon': ('Beauty Luxury', 's'), 'Padaria Pereira': ('Sabores do Ti Pereira', 'c'), 'Serralharia Pires': ('Adriano Pires', 'o'), 'Café': ('Pastelaria Gulbenkian', 'c')}
MUDOU = {'Informeeting': (305, -243, 'Rua 25 de Abril'), 'Iberfoto': (-1, 36, 'Rua Major Talaya')}
NOVAS = [('Cervejaria Bom Ambiente', 'r', 203, -188, 'Rua 25 de Abril'), ('Salão Sofia', 's', 260, -196, 'Rua da Moagem'), ('Papelaria Raminhas', 'l', 417, -537, 'Rua Dom João de Portugal'),
  # vistas em 2026-12-29; o último valor é a [casa, parede] de quem já se sabe
  ('Talho Isabel Maria', 'l', 229, -192, (1760, 9)), ('K84 Barbearia', 's', 351, -43, [2775, 0, 16, 20]), ('Barbearia JR', 's', 174, -58, (1661, 0)), ('Novo Banco', 'b', 199, -112, (1652, 0)), ('Little Katy Land', 'l', -131.5, -99, (3618, 2)), ('Pizaria Cardoso', 'r', 327, -85, (2766, 1)), ("Germano's Bar", 'c', 493, -326, (2520, 1)), ('Loja Chinesa', 'l', -328, -271, None)]
usado = {}
for s in S:
    if s[1] != 'x' and s[0] not in MUDOU: usado.setdefault((s[2], s[3]), []).append((s[4] / 10, s[5] / 10))
def poe(x, z, rua):
    if rua is None: return [3836, 3, 0, 46]   # casa atrás de um pátio: a frente é feita em cantos.js
    if isinstance(rua, list): return rua
    if isinstance(rua, tuple):
        j, ei = rua; P = T['b'][j][4]; n = len(P); a, q = [(P[2*k % n] / 10, P[(2*k+1) % n] / 10) for k in (ei, ei + 1)]; l = LineString([a, q]); o = usado.get((j, ei), []); L = l.length; need = min(4.6, L - .4)
        while need > 1.9:
            cs = [v for v in [need / 2 + .2 + .1 * k for k in range(int((L - need - .4) * 10) + 1)] if all(abs(v - w) > (need + m) / 2 + .3 for w, m in o)]
            if cs: break
            need -= .2
        u = l.project(Point(x, z)); v = min(cs, key=lambda v: abs(v - u)); usado.setdefault((j, ei), []).append((v, need)); print(' ', j, ei, 'L', round(L, 1), 'em', round(v, 1), 'queria', round(u, 1), 'larg', round(need, 1)); return [j, ei, round(v * 10), round(need * 10)]
    p = Point(x, z); best = None
    for j, b in enumerate(T['b']):
        if abs(b[4][0] / 10 - x) > 45 or abs(b[4][1] / 10 - z) > 45: continue
        c = [(b[4][k] / 10, b[4][k+1] / 10) for k in range(0, len(b[4]), 2)]; e = 0
        for ei, f in enumerate(b[3]):
            if f != '2': continue
            ni = b[5][4 * e]; e += 1; l = LineString([c[ei], c[(ei + 1) % len(c)]])
            if l.length < 2.6 or ni < 0 or T['names'][ni] != rua: continue
            need = min(4.6, l.length - .4)
            for v in [need / 2 + .2 + .1 * q for q in range(int((l.length - need - .4) * 10) + 1)]:
                if all(abs(v - w) > (need + n) / 2 + .3 for w, n in usado.get((j, ei), [])):
                    d = l.interpolate(v).distance(p)
                    if best is None or d < best[0]: best = (d, j, ei, v, need)
    d, j, ei, v, need = best; usado.setdefault((j, ei), []).append((v, need)); print(' ', round(d, 1), 'm de', (x, z), 'casa', j); return [j, ei, round(v * 10), round(need * 10)]
susy = [i for i, s in enumerate(S) if s[0] == 'Susy Flowers']
for i, s in enumerate(S):
    if s[0] in FECHOU: s[1] = 'x'
    elif i in susy and any(q[0] == 'Florista Ângela' for q in S): s[1] = 'x'
    elif s[0] in MUDA: s[0], s[1] = MUDA[s[0]]
    if s[0] in MUDOU: s[2:] = poe(*MUDOU[s[0]])
T.setdefault('novas', []); ja = {s[0] for s in T['novas']}
for s in T['novas']: usado.setdefault((s[2], s[3]), []).append((s[4] / 10, s[5] / 10))
T['novas'] += [[n, k, *poe(x, z, r)] for n, k, x, z, r in NOVAS if n not in ja]
json.dump(T, open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False); print('fechadas', sum(s[1] == 'x' for s in S), 'novas', len(T['novas']))
