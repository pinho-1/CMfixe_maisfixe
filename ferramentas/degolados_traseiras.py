# As ruas de trás de Degolados (Street View de outubro de 2024 e vista de satélite): garagens, anexos e quintais que o mapa não tem, um a um, dos dois lados de cada rua.
# Cada bocado: (de, até, altura, fundo, estilo, por cima). Os metros contam-se pelo meio da rua, da Rua Manuel Grilo para noroeste. E: vãos da esquerda para a direita, vistos da rua.
# por cima: R gradeamento do terraço, T telheiro de chapa em postes, C chaminé larga, J marquise envidraçada, L laranjeira no quintal, B balaústres, F rede de arame
S0 = lambda b=None, h=.7, **k: dict(w='branco', r='flat', p=.12) | ({'b': [b, h]} if b else {}) | k
g_ = '#8d93a0'; ve_ = '#1f5a3c'; pr_ = '#23282a'; ca_ = '#5a3d30'; T_ = dict(r='gable', p=0)
TRAS = {
 # entre a correnteza do largo (9 e seguintes) e as casas da Rua Aurélio Martins
 'A': dict(min=2.6, eixo=[(166.1, -44.4), (66.0, -136.5)], esq=[(160, -44.3), (145.7, -57.7), (128.2, -73.8), (60.2, -135.1)], dto=[(164.7, -47.9), (156.9, -55.2), (70.6, -134.0)], E=[
   (24.6, 36.5, 2.2, .3, S0(E=''), 'L'), (36.5, 45, 4.2, 9.5, S0(tc='cinza', G=ca_, E='. G') | T_, ''), (45, 52.5, 1.9, .3, S0(E=''), 'L'), (52.5, 58, 3.3, 5, S0(u=['winS', 'castanho'], E='s .') | T_, ''), (58, 64, 3, 6, S0(d=ca_, E='. d'), ''), (64, 72.5, 2.7, 6, S0(w='#b5b1a6', rv=15, d=ca_, E='. d .'), 'T'),
   (72.5, 77, 3, 5, S0('#a9502f', d=pr_, E='d .'), 'RT'), (77, 86.5, 3.1, 7, S0(G='#16402c', E='. . G'), 'C'), (86.5, 92, 2, .3, S0(w='brancoS', G='#4a2f2a', E='. G'), 'L'), (92, 96.5, 2.7, 5, S0(rv=8, w='#8d857a', G='#1a7a34', E='G'), ''), (96.5, 98.6, 2.4, 2, S0(d='#4a5257', E='d'), ''), (98.6, 105.5, 2.8, 6, S0(u=['winS', 'cinzaP'], E='. s .') | T_, ''),
   (105.5, 113, 2.8, 5, S0(G=ve_, E='G . G'), ''), (113, 121, 2.7, 6, S0(d=g_, E='. d .'), 'R'), (121, 129, 2.6, 5, S0('cinza', .6, G='#8a8f92', E='G .'), 'C'), (129, 134.5, 2.4, .3, S0(d='bco', E='d .'), 'L')], D=[
   (13.8, 22.5, 3, 7, S0('pedraE', .8, rv=7, w='#b3a78f', d='#2f2d2b', G='#2b2725', E='. G . d'), 'R'), (22.5, 31.5, 5.6, 7, S0('pedraE', .7, w='#dd9a88', n=2, d='bege', u=['winF', 'bco'], E='d s . d|w w w w') | T_, ''), (31.5, 43.5, 2.5, .3, S0('pedraE', .6, d='bco', E='. d . . d .'), 'L'), (43.5, 51.5, 3, 6, S0('pedraC', .5, G='#9aa88f', E='. G') | T_, 'C'), (51.5, 60, 2.5, .3, S0(d='#1f2f2a', E='. d'), 'L'), (60, 68.5, 2.9, 6, S0(d='cinzaP', E='. d .'), 'T'),
   (68.5, 76, 3.1, 6, S0(w='#eef1f5', d='#4a2f26', G='#2f3a34', E='G . d'), 'T'), (76, 87.5, 3.1, 6.5, S0(None, rv=7, w='#b5623f', pil='tijolo', G='#6a5148', E='G . G .'), 'R'), (87.5, 97.5, 3.5, 7, S0('#8a4f42', .6, rv=1, w='#b9bcc2', G='#4a2c22', E='. G .'), 'R'), (97.5, 104.5, 3, 6, S0('tijoleira', .7, G='#4a2620', ac=1, E='G . d'), ''), (104.5, 109, 2.9, 5, S0('tijolo', .6, G='#1a6a3a', E='G') | T_, 'L'),
   (109, 118, 2.6, 5, S0(d='#6a4a3a', E='. d . s'), ''), (118, 126, 2.7, 6, S0('cinza', .6, G=g_, E='G . d'), 'R'), (126, 134.5, 2.5, 5, S0('pedraC', .6, G=ve_, E='. G .'), 'C')]),
 # Traseiras do Largo Manuel Rui Azinhais Nabeiro
 'B': dict(eixo=[(113.1, 15.1), (15.5, -74.4)], esq=[(104.5, 14.1), (61, -26.8), (50, -36.6), (39, -46.5), (18.6, -64.6)], dto=3.4, E=[
   (11.5, 21, 5.3, 8, S0('pedraC', .7, n=2, u=['winE', 'bco'], d='bege', E='w d . w|s . . .') | T_, ''), (21, 26.5, 3.2, 7, S0('azul', .5, w='#d9dcdf', G='bco', E='d G'), 'R'), (26.5, 32, 5.4, 7, S0('azul', .5, rv=7, w='#c5c8cc', n=2, u=['winE', 'cinzaE'], d='#7a5040', v=['rail', 'preto'], E='G d|b .'), ''), (32, 38.5, 3.4, 7, S0(rv=1, w='#a9a69e', G=pr_, E='G . d'), ''), (38.5, 45, 3, 6, S0(G='cinzaP', E='. G'), 'C'), (45, 52.5, 2.9, 6, S0('cinzaC', .5, d='#5a4438', u=['winS', 'bco'], E='d s'), 'T'),
   (52.5, 58, 2.6, 5, S0(d='#26302b', E='. d'), 'R'), (58, 66.5, 3, 6, S0(tc='telha', G='#2d5a45', E='G . G'), ''), (66.5, 77, 2.3, 5, S0(d='#8a9a8f', E='d . . d .'), 'L'), (77, 86, 3.3, 7, S0(u=['winS', 'castanho'], d='castC', E='d s .') | T_, 'C'), (86, 91.2, 2, .3, S0(E=''), 'L'), (91.2, 97.3, 3, 6, S0(G='#d9bdb4', E='G .'), 'Q'), (97.3, 101.8, 2.5, 5, S0(w='#d9d5c8', rv=15, G='#a9ab8f', E='G'), ''), (101.8, 106.4, 2.3, .3, S0(w='brancoS', rv=15, E=''), 'L'),
   (106.4, 114, 2.6, 6, S0('cinza', .8, d='cinzaP', E='. . d'), ''), (114, 121, 3, 6, S0(G=pr_, d='#6a4a3a', E='d G'), 'C')], D=[
   (12.5, 28.5, 2, .3, S0(d='bco', E='. d . . d .'), 'L'), (28.5, 33.5, 2.8, 6, S0(G='#7d858a', E='G') | T_, ''), (33.5, 44, 2.1, .3, S0(d='#8a8f92', E='. d . .'), 'L'), (44, 50, 3.2, 6, S0(rv=4, w='#b5532f', G=pr_, E='G .'), ''), (50, 69.5, 3.1, 7.5, S0(tc='cinza', w='brancoS', velha=1, d=pr_, E='. . . d .') | T_, 'O'), (69.5, 74.5, 3.3, 6, S0(w='#c9c5b9', rv=15, d='#7a4a30', E='. d'), ''), (74.5, 80.2, 2.2, .3, S0(G='#3f7a35', E='G G'), 'O'), (80.2, 89.5, 3, .3, S0(w='#c9c5bb', rv=15, velha=1, E=''), ''),
   (89.5, 97.6, 3.1, 7, S0(tc='cinza', w='brancoS', G='#7d8a4a', velha=1, E='G2 .') | T_, ''), (97.6, 105, 3.3, 7, S0('pedraC', .5, w='#c3c7d3', G='#5d7485', d='creme', E='. d G'), 'F'), (105, 110, 2.9, 6, S0(rv=8, w='#9a948a', d='#4a4038', E='d .'), 'T'), (110, 117.5, 3, 7, S0(tc='vinho', d='cinzaP', E='. d .') | T_, 'T'), (117.5, 127.5, 2.4, 6, S0(d=ve_, E='. d . .'), 'L')]),
 # Traseiras da Rua 1º de Maio, estreita, entre as traseiras da N 371 e as da 1º de Maio
 'C': dict(min=1.95, eixo=[(76.4, 56.2), (23.3, 8.9), (2.3, -10.8), (-52.1, -58.7)], dto=[(66.6, 45.9), (-2.1, -17.2), (-38.4, -49.4), (-50, -59.6)], esq=[(66.3, 50.6), (0.8, -10.0), (-42.7, -47.9), (-52, -56)], E=[
   (15, 26, 2.6, 5, S0(G='#8a8f92', d=pr_, E='G . d .'), ''), (26, 31.5, 2.7, 5, S0('pedraC', .5, G='#7f8588', tc='musgo', E='G') | T_, 'C'), (31.5, 40, 5.4, 7, S0('tijolinho', .7, n=2, u=['winS', 'castanho'], d='#8a5a3c', E='. d d .|. . s') | T_, ''), (40, 48, 2.2, .3, S0(d='bco', E='d . . d'), 'L'), (48, 56, 2.3, 5, S0(G='bco', d='#8a8f92', E='G . d'), ''), (56, 63, 3.1, 6, S0(u=['winE', ve_], d=ve_, E='w d') | T_, ''), (63, 72, 2.3, 5, S0(d='#6a4a3a', E='. d .'), 'R'),
   (72, 82.5, 3.1, 6, S0(w='brancoS', velha=1, d='#202624', u=['winS', 'bco'], E='. d . s .'), 'C'), (82.5, 95.5, 2, .3, S0(w='brancoS', d='#8a7a6a', E='. . d .'), 'L'), (95.5, 103, 2.7, 5, S0(G='#7a4a32', E='G .'), ''), (103, 112, 2.6, 6, S0(d=pr_, E='. d . s') | T_, 'C'), (112, 121, 2.2, .3, S0(d='#6a4a3a', E='. d .'), 'L'), (121, 126.5, 2.6, 6, S0(d='#4a2a26', E='d .'), 'C'), (126.5, 131, 3.2, 5, S0(w='brancoS', d='#2f5a5f', velha=1, E='. d') | T_, ''),
   (141.5, 150, 2.2, .3, S0(d=pr_, E='. . d'), ''), (150, 158.5, 3.4, .3, S0(E=''), '')], D=[
   (22, 29, 5.3, 6, S0(w='#e9ebee', n=2, E='. .|. .'), ''), (29, 36.5, 2.9, 6, S0(G='#3b2a26', u=['winE', 'cinzaE'], E='G s'), 'CT'), (36.5, 43.5, 3.3, 6, S0('#6d3a30', .8, rv=12, w='#c5c6c6', d='#7a2f28', u=['winE', 'vinho'], E='s d .'), 'T'), (43.5, 52, 2.8, 5, S0(d='bco', E='. d . s'), ''), (52, 60, 5.2, 6, S0(n=2, d=ca_, u=['winS', 'bco'], E='d . s|. s .') | T_, ''), (60, 70, 2.3, .3, S0(d=ve_, E='. d . .'), 'L'),
   (70, 75, 2.9, 5, S0(d='#d09a2f', E='d .'), ''), (75, 81.5, 3.1, 6, S0(G='#2b2024', E='. G'), 'J'), (81.5, 88, 2.9, 5, S0(G='#1f4a38', E='G G'), 'B'), (88, 97, 5.6, 7, S0(rv=4, w='#a9654a', n=2, u=['winS', 'castanho'], d=ca_, E='. d .|s . s') | T_, ''), (97, 106, 2.4, 5, S0(d='bco', E='. . d .'), 'L'), (106, 114, 2.8, 5, S0(G='#7f8588', E='G . s'), 'R'), (114, 120.5, 2.6, 5, S0(d=pr_, E='d .'), 'C'), (120.5, 126, 2.9, 6, S0(d='#5a3d30', E='. d'), 'TC'), (126, 139, 1.95, .3, S0(d='#2f6a34', E='. . d .'), 'L'),
   (139, 144, 3.2, 5, S0('#8a7a6a', .7, rv=7, w='#c0c2c4', E='.'), 'R'), (144, 152.5, 2.5, 5, S0('#8a7a6a', .7, rv=7, w='#c0c2c4', G='#6a5038', E='. G'), 'T'), (152.5, 161, 4.4, 7, S0('#8a7a6a', .6, rv=7, w='#b9bcc0', E='.'), '')]),
 # entre a Rua Aurélio Martins e a Rua Henrique Santos
 'D': dict(eixo=[(201.4, -106.0), (110.2, -185.7), (92.6, -201.1)], esq=3.2, dto=[(200.9, -111.5), (147.2, -158.7), (122.2, -180.4), (96.1, -203.3)], E=[
   (9, 26.5, 2.5, .3, S0('tijolo', .8, d='#26302b', E='. . d . .'), 'L'), (26.5, 33, 3.1, 6, S0('tijolo', .7, E='.'), 'C'), (33, 40, 2.8, 5, S0(G='#3a4038', E='G .'), 'T'), (40, 48, 3, 6, S0(d='#6a4a3a', E='. d') | T_, 'C'), (48, 57.5, 2.5, 5, S0(d='bco', E='d . . s'), 'R'), (57.5, 66.5, 2.6, 6, S0(tc='telha', G='bco', E='. G') | T_, ''), (66.5, 73.5, 2.3, .3, S0(w='#a39e93', rv=15, E=''), 'L'), (73.5, 84.5, 2.8, 5.5, S0(d=ve_, G=ve_, E='d . G .'), 'R'), (84.5, 88, 2.4, 4, S0(G='#7d8550', E='G'), ''),
   (88, 94, 2.2, .3, S0(w='#c9c5bb', rv=15, E=''), 'L'), (94, 106, 2.9, 6, S0(w='brancoS', d='#4a4038', G='#17493a', E='d . G .'), 'B'), (106, 113, 2.6, 5, S0(d='bco', E='. d'), ''), (113, 120, 2.5, 5, S0(G=g_, E='G .'), 'L')], D=[
   (9.5, 22, 4.4, 7, S0(w='#e6e9ee', E='. . .'), ''), (22, 27, 2.8, 6, S0(tc='telha', G='bco', E='G') | T_, ''), (27, 36, 2.3, .3, S0('cinzaC', .5, d='#7d858a', E='. . d'), ''), (36, 43, 3, 6, S0(AM, .7, G='#8a8f92', E='G .') | T_, ''), (43, 51, 2.7, 5, S0(d=ca_, E='. d s'), 'T'), (51, 57.5, 2.8, 5, S0(G=g_, E='G .'), 'R'), (57.5, 67.5, 3.3, 6.5, S0('mosaico', .8, u=['winF', 'bco'], d=ve_, E='W . W d'), 'CT'), (67.5, 74.5, 3, 6, S0('mosaico', .6, G=ve_, E='. G .'), 'T'),
   (74.5, 79.5, 2.4, 5, S0('mosaico', .6, d='#8a4a30', E='d . .'), ''), (79.5, 84.5, 3.2, 6, S0(G='#8a4a30', d='#6a3a28', E='G d'), 'T'), (84.5, 91, 4.4, 6, S0(rv=8, w='#b5a898', G=ve_, u=['winS', 'bco'], E='. G .'), ''), (91, 97.5, 2.5, .3, S0('cinza', .7, d='#4a5257', E='. d'), 'L'), (97.5, 104.5, 3, 6, S0('cinza', .7, pil='cinza', G='#4a5a68', E='. G'), 'RT'), (104.5, 112, 3.2, 6, S0('tijoleira', .8, w='#ebe3cd', E='. . .'), 'T'), (112, 122, 2.7, 6, S0(G=ca_, d='bco', E='G . d'), ''), (122, 130, 2.5, 5, S0(d='#26302b', E='. d .'), 'R')]),
 # atrás da avenida, do lado do poente: em frente do armazém
 'E': dict(eixo=[(-99.3, -55.9), (-1.6, -161.1)], dto=4.3, E=[], D=[
   (37, 44, 2.7, 5, S0(w='brancoS', d=ve_, E='. d') | T_, ''), (44, 50.5, 2.9, 6, S0(G=ve_, E='G .'), ''), (50.5, 59, 3.3, 7, S0(u=['winS', 'bco'], E='. s .'), 'CJ'), (59, 63, 1.9, .3, S0(E=''), 'L'), (63, 69, 1.8, .3, S0(G='#2f6a4a', E='. G'), 'L'), (69, 81, 1.7, .35, S0(w='#c9c2b2', rv=15, velha=1, d='#8a9092', E='. d . . d'), 'L'), (81, 89, 3, 7, S0(w='brancoS', E='.'), 'R'), (89, 99, 1.8, .3, S0(d='#8a9092', E='. d .'), 'L'), (99, 106, 2.8, 5, S0(G=g_, E='G .'), ''), (106, 118, 2.2, .3, S0(d=ve_, G='#8a8f92', E='d . . G'), 'L')]),
}
def traseiras(CASAS, CASA):
    fora = {str(i) for i in range(394, 406)}; CASAS[:] = [c for c in CASAS if c['id'] not in fora]      # os anexos que o mapa tinha aqui ficam substituídos por estes
    from shapely import affinity
    ja = [c['P'] for c in CASAS]; SOBRE = []
    for nome, R_ in TRAS.items():
        L = LineString(R_['eixo'])
        for lado, k_ in (('E', 'esq'), ('D', 'dto')):
            if not R_[lado]: continue
            f = R_[k_]; g = -1 if lado == 'E' else 1      # à esquerda de quem segue o eixo, ou à direita
            for n_, (a, b, h, fundo, est, em) in enumerate(R_[lado]):
                pts = []
                for s in (a, b):
                    p, q = L.interpolate(s), L.interpolate(min(L.length, s + .6)); 
                    if s + .6 > L.length: p, q = L.interpolate(L.length - .6), L.interpolate(L.length)
                    l = p.distance(q); dx, dz = (q.x - p.x) / l, (q.y - p.y) / l; nx, nz = -dz * g, dx * g; p = L.interpolate(s)
                    if isinstance(f, (int, float)): e = f
                    else: r = LineString([(p.x, p.y), (p.x + nx * 9, p.y + nz * 9)]).intersection(LineString(f)); e = r.distance(p) if not r.is_empty else LineString(f).distance(p)
                    e = max(e, R_.get('min', 0)); pts.append((p.x + nx * e, p.y + nz * e, nx, nz))
                (x0, z0, ax, az), (x1, z1, bx, bz) = pts; P_ = Polygon([(x0, z0), (x1, z1), (x1 + bx * fundo, z1 + bz * fundo), (x0 + ax * fundo, z0 + az * fundo)]); L0 = LineString([(x0, z0), (x1, z1)])
                for o_ in ja:
                    if P_.intersects(o_): P_ = P_.difference(o_.buffer(.03, join_style=2))
                P_ = max(P_.geoms, key=lambda e: e.area) if hasattr(P_, 'geoms') else P_
                if P_.is_empty or P_.area < .5 or P_.distance(L0) > .4: print('traseiras: não cabe', nome, lado, a, b); continue
                P_ = P_.simplify(.05); i_ = f'{nome}{lado}{n_}'; CASAS.append(dict(nome='', n='', id=i_, P=P_, c=list(P_.exterior.coords)[:-1])); ja.append(P_); CASA[i_] = dict(est, hh=h)
                if em: SOBRE.append([em, h, fundo, [(x0, z0), (x1, z1)], [(ax + bx) / 2, (az + bz) / 2]])
    return SOBRE
