# Correções à rede de ruas, vistas a olho no Google Maps (mapa, satélite e Street View) em 2026-12-23.
# Os números são os índices dos troços pela ordem em que saem dos dados (iguais aos da 2.ª versão).
import math
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union, substring

# troços que não existem na vila (quase todos "unknown", sem nome)
DEL = {985, 1016, 1029, 1030, 1031, 1036, 1037, 1040, 1041, 1042, 817, 818, 821, 822, 841, 1015, 565, 852, 758, 759, 134, 135, 166, 975,
       680, 681, 682, 145, 366, 354, 182, 181, 172, 102, 106, 107, 127, 950, 612, 614, 622, 623, 624, 625, 626, 627, 953, 954, 955, 1082, 739,
       1095, 790, 674, 675, 677, 678, 216, 1102, 1125, 767, 117, 38}
# troços que existem mas são outra coisa: índice -> (classe, largura ou None)
CLS = {741: ('track', None), 742: ('track', None), 743: ('track', None), 744: ('track', None), 972: ('service', 3.2), 1063: ('service', 4.2), 1055: ('service', 4.2), 922: ('residential', 5.6)}
# nomes como estão no Google Maps
NAMES = {'Cerca do Convento': 'Rua do Convento', 'Beco da Fonte': 'Beco do Chafariz', 'Rua da Lagoa': 'Rua da Alagoa', 'Rua Arco dos Troncos': 'Rua do Castelo', 'Rua Antóno Janeiro': 'Rua António Janeiro'}
NAMED = {791: 'Travessa 25 de Abril', 748: 'Praceta Macau', 755: 'Praceta Macau'}
Z = 'Rua Principal da Zona Industrial'; O = 'Rua de Ouguela'
# ruas e ligações que faltavam: classe, nome, (largura, passeio, piso) ou None, pontos, e pontas soltas ('i','f')
ADD = [
 ('residential', 'Rua Bartolomeu Joannes', (4.2, 0, 5), [(313.4, -880.7), (322, -880.6), (337, -880.4), (348.6, -879.2)], ''),   # o ramo de sul, à volta da placa com palmeiras
 ('residential', 'Rua Gil Vicente', (6, 1.6, 0), [(285.1, -988.8), (291, -962), (298.3, -936)], ''),
 ('service', Z, (4.6, 0, 5), [(730.9, -1052.2), (743.8, -1055.5), (757, -1051), (769.1, -1040)], ''),
 ('service', Z, (4.6, 0, 5), [(769.1, -1040), (779.7, -1022.7)], ''),
 ('service', Z, (4.6, 0, 5), [(779.7, -1022.7), (790.5, -1003), (805.2, -978.5)], ''),
 ('service', Z, (4.6, 0, 5), [(805.2, -978.5), (821.6, -975.2)], ''),
 ('service', '', (4, 0, 0), [(554.5, -974.9), (574.6, -975.3)], ''),
 ('service', '', (4, 0, 0), [(648, -974.5), (690, -975), (730.4, -975.1)], ''),
 ('service', '', (4, 0, 0), [(730.4, -975.1), (770, -975.5), (805.2, -978.5)], ''),
 ('service', 'Rua Amadeu da Silva', (6, 0, 0), [(523.1, -782.7), (483, -782.7)], ''),
 ('service', 'Rua Amadeu da Silva', (6, 0, 0), [(483, -782.7), (457.8, -782.7)], ''),
 ('service', '', (5, 0, 0), [(483, -782.7), (483, -771.5)], ''),
 ('residential', O, (5, 1.4, 0), [(863.2, -761.9), (899.8, -763), (899.6, -782.7)], ''),
 ('residential', O, (4, .5, 0), [(609.5, -628.5), (624, -628), (650.5, -638.7), (665, -650), (687, -665), (705.5, -676), (729, -697.5), (748.9, -711.7)], 'c'),
 ('service', O, (4, 0, 0), [(748.9, -711.7), (757, -716), (772.5, -727.3), (785, -738.5), (791.5, -747.5)], ''),
 ('residential', 'Rua Afonso Monroyo', (6, 1.2, 0), [(724.9, -776.3), (721, -771), (714, -765)], 'f'),
 ('residential', '', (6, 1.8, 0), [(-528, -586.5), (-516, -591), (-497, -604.5), (-487, -608.6), (-486.5, -600), (-473, -563.7), (-451.5, -528.4), (-424, -487.6), (-406, -478.4), (-376.4, -497.4), (-362, -480), (-354.5, -465.7)], ''),
 ('track', '', None, [(-424.3, -601.8), (-408, -563.7), (-372.6, -525.6), (-367.2, -509.3), (-368, -491)], 'i'),
 ('residential', '', (6, 1.6, 0), [(-532.6, -581.4), (-527, -585)], ''),
 ('service', '', (5, 0, 0), [(783.6, -686.2), (789, -668), (797, -653), (815, -650.5)], ''),
 ('service', '', (5, 0, 0), [(815, -650.5), (841, -651.5), (849.5, -643), (855.4, -624), (855.5, -604.8)], ''),
 ('pedestrian', '', (5, 0, 3), [(776.1, -484.5), (781.5, -476), (786.8, -466.5)], ''),
 ('footway', '', None, [(614.9, -406.6), (625, -402.5), (635.1, -399.1)], ''),
 ('residential', 'Rua Marciano Cipriano', (6, 1.4, 0), [(879.7, -383.2), (864.5, -371.3), (850.9, -359.1), (847.3, -353.1)], 'f'),
 ('residential', 'Rua de Degolados', (6, 1.6, 0), [(274.9, -642.5), (274.4, -635.4), (268, -625.2), (257.5, -615.5)], ''),
 ('residential', 'Rua João Ruivo', (6, 1.8, 1), [(145.6, -538.2), (133, -538.4)], ''),
 ('track', '', None, [(843.7, -64.8), (850.7, -73.1)], ''),
 ('service', '', (4, 0, 0), [(-318, 331), (-325, 369), (-330, 414)], 'f'),
 ('track', '', None, [(-341, 327), (-346.5, 319.5), (-360.5, 303), (-374, 288), (-385, 276.5), (-388.5, 267)], 'f'),
 ('service', '', (5, 0, 0), [(-213.3, -387), (-212, -397), (-210, -405), (-204, -420), (-200, -433)], 'f'),
 ('residential', 'Rua das Cavalariças', (4.4, 1, 5), [(-306, 138.2), (-304, 144.5), (-296.5, 150.7), (-291, 149.5), (-288, 147.1)], ''),
 ('track', '', None, [(1024, -910.5), (996, -910), (982.7, -911), (980, -924.6)], ''),
 ('footway', '', None, [(866, -871), (871.3, -881.1)], ''),
 ('track', '', None, [(956.3, -1224.3), (955, -1250), (951.3, -1270.1)], ''),
 ('service', '', (4, 0, 0), [(-500.4, -258.5), (-479.2, -253.6), (-460.5, -246.8), (-445.2, -240.2), (-435, -238.4), (-426.5, -240.2)], 'i'),
 ('path', '', None, [(-315.5, -613.3), (-307.4, -609.4), (-269.3, -604.5), (-228.5, -596.3), (-193.2, -584.9), (-168.7, -555.6)], 'f'),
 ('residential', 'Rua do Emigrante', (8.4, 2, 0), [(574.6, -530.7), (565.2, -545.7)], ''),
 ('footway', '', (3.2, 0, 3), [(238.9, 39.6), (270, 60.5), (302.6, 82.9)], ''),
 ('service', 'Bairro da Misericórdia', (4.4, 0, 5), [(476, -545), (471, -549.7), (465.9, -552.8), (459.5, -561.5)], 'f'),
 ('service', 'Bairro da Misericórdia', (4.4, 0, 5), [(494, -560), (493.5, -576.7), (498, -592), (506, -603)], 'f'),
 ('service', 'Bairro da Misericórdia', (5, 0, 5), [(541.5, -590.5), (541.5, -600), (545, -614), (550, -626), (557.4, -637)], 'f'),
]
# prédios que faltavam nos dados: (pisos*3+..., pontos)
BLD = [[(491.2, -608), (498.6, -607.2), (488.4, -570.6), (480.6, -573.2)]]
# recintos novos: tipo (5 alcatrão liso, 10 estacionamento marcado, 3 e 15 calçada, 17 relva), aberto à rua (sem lancil), polígono
CROSS = [(609.5, -462)]  # passadeiras vistas na rua que faltam nos dados
P = Polygon
circ = lambda x, z, r, n=28: [(x + math.cos(i / n * math.tau) * r, z + math.sin(i / n * math.tau) * r) for i in range(n)]
FEIRA = P([(288.5, 30.5), (316, 49.5), (316.8, 53.4), (303, 83), (286, 108), (257, 154), (252, 169), (246, 203), (241.5, 212.5), (223, 224), (204, 236), (187.5, 246), (184.5, 241.2), (173, 236), (165.3, 228.4), (163.6, 225), (168.5, 221), (170.4, 215), (171.2, 204.4), (211, 192.2), (199.2, 136.6), (195.6, 124.3), (243, 50.5), (246, 47), (262.5, 51), (270, 41.5)])
# caminhos desenhados nos dados por cima do Campo da Feira, muros que já lá não estão e troço da N373 com passeio
SEMRUA = [(266, 94.5), (283, 106), (270, 60.5), (296.3, -102.3), (290.1, -86), (269.5, -102.3), (274.6, -120.5), (244.5, -111.7), (246.3, -121)]   # Feira e pátio de gravilha da Avenida dos Combatentes
SEMMURO = P([(300, 45), (311, 49), (318.5, 52.5), (303, 80), (287, 104), (259, 149), (251.5, 160), (247, 184), (243.5, 204), (238, 213), (205, 234), (176, 250), (168, 236), (174, 207), (212, 194), (216, 150), (212, 139), (222, 130), (262, 62)]).union(box(112, 209, 172, 268)).union(box(60, -160, 91.6, -146))   # e o prédio branco da esquina da Avenida da Liberdade, que não tem muralha à frente
SEMCASA = {696, 794}  # casas dos dados que já não existem (o sítio é hoje Campo da Feira)
N373 = box(-530, -226, -408, -75)
AVNOVA = box(-372, -640, -300, -470)
AREAS = [
 (10, 1, P([(499.9, -823.7), (520.6, -823.7), (520.6, -787.6), (499.9, -787.6)])),                                          # parque da Coviran, junto à R. Amadeu da Silva
 (10, 1, P([(461.4, -789.2), (520.6, -789.2), (520.6, -775.6), (494.5, -775.6), (494.5, -775.2), (461.4, -775.2)])),          # largo a sul da Coviran
 (5, 1, P([(446.6, -524.8), (591.3, -628.4), (587, -634), (583, -648), (572, -661), (565.5, -666), (425.1, -557.9), (422, -541), (436, -528)])),   # Bairro da Misericórdia: entre as casas é tudo alcatrão (fotografias)
 (5, 1, P([(704.8, -779), (731, -779), (726.7, -773), (713.4, -757.4), (704.8, -757.4)])),                                    # fim da R. Afonso Monroyo
 (5, 1, P([(688.8, -697.8), (691.5, -690.2), (697.6, -688.3), (708.7, -699.8), (719.7, -706.6), (720.6, -711.7), (714.5, -713.4)])),  # largo entre as duas R. de Ouguela
 (15, 0, P([(683.4, -737.2), (683.2, -730.6), (703.8, -745.6), (690.2, -745.8), (688.4, -743.6), (688.4, -738)])),             # ilha da R. Bento de Jesus Caraça
 (15, 0, P([(651.4, -734.2), (680.3, -734.2), (680.3, -728.4), (651.4, -708.6)])),                                             # largo R. João Dubraz / R. Rui Nabeiro
 (5, 1, P([(276, -656), (289.2, -654.5), (302, -642.1), (306.9, -637), (291.7, -624.3), (283.3, -619.2), (277.2, -620.6), (277.2, -633.7)])),   # largo da R. de Degolados
 (15, 0, P([(252, -636.3), (271.6, -635.8), (271.6, -631), (264, -620.5), (259.6, -617.6), (255.6, -624)])),
 (15, 0, P([(277.2, -619), (283.3, -617.8), (287.6, -619.8), (277.4, -609.6), (268.2, -617.6), (272, -624)])),
 (15, 0, P([(246.7, -606.5), (258, -606.8), (266.5, -600.2), (264, -596.3), (251, -583.5), (246.4, -581)])),                   # largo R. João Ruivo / R. Heróis do Ultramar
 (17, 0, P([(753, -711.4), (770, -718.8), (789, -727.4), (787.5, -737), (775, -727.6), (762.5, -721)])),                       # árvores entre as duas pontas da R. de Ouguela
 (17, 0, P([(786.9, -684.9), (803, -692.4), (819.2, -697.7), (822.4, -695), (823, -689.6), (808, -686.9)])),                   # ilha relvada em frente à Santa Casa
 (10, 1, P([(799, -655), (838, -655), (852, -630), (851, -620), (838, -645), (803, -645)])),                                    # pátio da Santa Casa
 (15, 0, P([(616.6, -493.4), (621.6, -498.3), (634.6, -511.2), (643.4, -503.6), (686, -461), (681.2, -455.4), (634.5, -501.6), (627, -495), (623.2, -487.6)])),  # calçada à volta do prédio de 5 pisos da R. do Emigrante (não é rua)
 # prédios amarelos: calçada à frente de cada um, jardim, relvado vedado e estacionamento das traseiras (a R. 25 de Abril passa entre o prédio A e o jardim)
 (3, 0, P([(626.8, -494.2), (672.3, -447.9), (667.9, -443.5), (622.4, -489.9)])),
 (3, 0, P([(627.7, -468.1), (659.7, -435.6), (636.3, -411), (626, -422.3), (601.8, -446.2), (599.2, -447.7)])),
 (3, 0, P([(619.8, -416), (626.1, -422.4), (636.3, -411), (643, -403.9), (666.7, -427), (671.9, -421.6), (652.9, -393.7), (640, -390), (622, -400.5), (613.5, -409.7)])),
 (3, 0, P([(595.5, -439.8), (619.8, -416), (613.6, -409.7), (589.3, -433.5)])),
 (3, 0, P([(590.8, -458.9), (614, -483.1), (614.4, -482.2), (619.2, -477.1), (618.4, -476.2), (592, -457.2)])),
 (17, 0, P([(675.5, -445.4), (685, -452.5), (698.9, -433.8), (688.7, -431.4)])),
 (10, 1, P([(653.7, -495.5), (664.4, -483.2), (677.5, -491.4), (684.8, -496.8), (680.5, -501.9)])),
 (17, 0, P([(852, -709), (857, -713.5), (866, -715.5), (871, -713.5), (872, -704), (867.6, -701), (859, -702), (854, -704.5)])),   # segunda ilha relvada em frente à Santa Casa
 (5, 1, P([(108, -802), (109, -793), (143, -782), (140, -771), (131, -773), (108, -779), (104, -770), (101, -760), (98.6, -761)])),   # pátio da GNR
 (6, 0, P([(128.5, 212), (134, 214.5), (142, 219.5), (150, 220.5), (157, 219), (163.6, 225), (165.3, 228.4), (173, 236), (184.5, 241.2), (187.5, 246), (174, 254), (158.5, 262), (146, 266), (133, 260.5), (131.2, 259.4), (122, 252.2), (114, 246), (117.5, 240.5), (122.5, 236), (124.5, 226), (125.2, 219)])),   # adro da Casa Mortuária
 (17, 0, P([(141.5, 212.5), (160, 207.5), (171.2, 204.4), (170.4, 215), (168.5, 221), (163.6, 225), (157, 219), (150, 220.5), (143, 219.5)])),
 (4, 0, FEIRA),                                                                                                                # Campo da Feira, todo em cubo de granito cinzento
 (17, 0, P([(303.3, -701), (307.6, -695.5), (321.2, -672.6), (331.7, -658.5), (326.3, -655.6), (318.6, -647.6), (314.4, -650.5), (305.9, -647.6), (293.1, -653.9), (283.8, -664.1), (288, -672), (299, -674), (303, -680), (297, -688), (294, -693)])),  # talude dos depósitos de água
 (5, 1, Polygon(circ(382.9, -32.7, 8.1), [circ(383.4, -33, 4.4)])),                                                            # a placa central da rotunda é mais pequena do que nos dados
 (17, 0, P(circ(383.4, -33, 4.3))),
 (15, 0, P([(278.9, -666), (287, -668.5), (288.3, -673), (295, -677.2), (290.6, -687), (278.9, -686.2)])),                         # Rua de Degolados: largo de lajes grandes
 (17, 0, P([(281.4, -686.8), (290.4, -687.6), (301.2, -695.2), (299.6, -707), (281.4, -707)])),                               # e relvado com árvores
 (17, 0, P([(-428.7, -198.5), (-418.5, -200.2), (-411.8, -195.1), (-411.8, -184.9), (-420.3, -179), (-433.8, -174.8), (-438.9, -175.6), (-431.3, -187.5)])),  # relvado junto ao Posto de Turismo
]

# ---------- castelo, Praça Velha e Rua do Castelo, refeitos a partir do Street View (as muralhas, o museu e os arcos desenham-se em js/castelo.js)
# relevo: a rua sobe da Praça Velha para um terreiro plano a poente do castelo; em frente ao museu o chão é quase de nível  {z: {x: altura}}
RELEVO = {125: {-262.5: 47, -250: 48.8, -237.5: 49, -225: 49.3, -212.5: 49.45, -200: 49.75, -187.5: 49.9},
 137.5: {-275: 47, -262.5: 50.3, -250: 50.6, -237.5: 50.5, -225: 50.4, -212.5: 50.4, -200: 50.4, -187.5: 50.6},
 150: {-287.5: 47, -275: 51.2, -262.5: 52, -250: 52, -237.5: 51, -225: 51, -212.5: 51, -200: 51, -187.5: 51.3},
 162.5: {-312.5: 43, -300: 48, -287.5: 51.9, -275: 52.3, -262.5: 52.5, -250: 52.5, -237.5: 52.8},
 175: {-325: 40.5, -312.5: 51.2, -300: 52.2, -287.5: 52.4, -275: 52.6, -262.5: 52.8, -250: 53},
 187.5: {-312.5: 49, -300: 52.3, -287.5: 52.5, -275: 52.7, -262.5: 52.9, -250: 53.2},
 200: {-312.5: 43, -300: 49.8, -287.5: 52.6, -275: 52.8, -262.5: 53, -250: 53.3},
 212.5: {-300: 45, -287.5: 49.8, -275: 52.6, -262.5: 53, -250: 53.3},
 225: {-275: 50.5, -262.5: 53, -250: 53.3, -237.5: 53.6}, 237.5: {-262.5: 52.2, -250: 53.2, -237.5: 53.4}, 250: {-262.5: 50.8, -250: 52.7, -237.5: 53.1}, 262.5: {-250: 51.2, -237.5: 52}}
RCAST = [(-253.5, 119.5), (-258, 127), (-262.3, 137.2), (-283.6, 161), (-290.6, 176), (-288.4, 187.2), (-277, 193.3), (-252, 229.4), (-241.2, 246), (-236.6, 256), (-236, 265.6), (-218.8, 271.6)]
TERREIRO = P([(-234.5, 121), (-215, 122.5), (-179, 127), (-181.5, 143), (-184.5, 151), (-192, 147.5), (-207, 143.5), (-248, 130), (-236, 125)])   # em frente ao museu: os caminhos do jardim antigo já não existem
SEMPASSEIO = P([(-256, 116.8), (-233.4, 117.3), (-212.1, 118.4), (-190.7, 121.9), (-183, 123.3), (-183, 141), (-256, 141)])   # lado sul da Praça Velha: cubo ao nível da rua, sem lancil
BOMBAS = P([(-184.2, -336.4), (-179.4, -336.5), (-171.3, -335.7), (-162.4, -333.8), (-154.4, -330.3), (-150.3, -333), (-150.6, -343.2), (-155, -344.7), (-164.8, -350.3), (-165.9, -348.6), (-177, -354), (-180.2, -354), (-181.6, -347)])   # largo da Galp e das oficinas, todo em cubo
SEMPASSEIO = unary_union([SEMPASSEIO, BOMBAS.buffer(.35)])
RUAMIS = LineString([(476, -543), (562.5, -605)])
SEMQUINTAL = {2067, 3556, 2075, 1517, 1379, 1511, 1516, 2466, 2118,   # o depósito da Rua de Degolados, as bombas, a escola e os quiosques do jardim não têm muro à frente
              2580, 2578, 2500, 2497, 2978, 2981, 2288, 2977, 2298, 2299, 3984, 2579, 2577, 2498, 2502, 2576, 2996, 2980, 2287, 2300, 2499}   # Bairro da Misericórdia: canteiros abertos em vez de quintais
# Jardim Municipal: tudo o que fica dentro do anel da Avenida da Liberdade é calçada clara; relvados, sebes e árvores estão em js/jardim.js
JARDIM = P([(25.4, -171.9), (32.6, -166.2), (60.4, -164.4), (66.4, -164), (123.8, -163), (133.3, -162.9), (142.3, -163.1), (146, -164.4), (147.7, -166.5), (147.9, -169.4), (147.6, -172.7), (139.6, -184), (112.9, -220.6), (106.7, -228.6), (71.9, -275.2), (66.4, -283.4), (49.3, -288.9), (3.7, -281.2), (-39.5, -273.9), (-41.1, -273.6), (-43.5, -267), (-45.3, -260.4), (-45.3, -250.7), (-40.9, -245.3), (-19.9, -221.5), (-13.5, -214.3), (-9.6, -210.3), (17.8, -182.2), (21, -177.9)]).buffer(-4.1)
FONTE = P(circ(73, -202.4, 5.72, 26))   # a fonte redonda do meio do passeio
AREAS.append((3, 0, JARDIM))
# pátio de gravilha atrás do murete da Avenida dos Combatentes: nos dados é um parque de estacionamento
GRAVILHA = P([(243.9, -101.1), (286.6, -85.8), (292.6, -83.6), (297.8, -81.8), (300.2, -88.1), (313.7, -119), (248.1, -144.5), (241.4, -130.3)])
AREAS.append((2, 0, GRAVILHA))
# passeio largo do lado nascente da avenida nova (desenhado em js/bairros.js): os muros dos quintais acabam no muro branco e não o atravessam
AVNASC = P([(-349.6, -456), (-349.3, -465.7), (-345.4, -473.2), (-342.7, -483.2), (-339, -499), (-335.5, -513.4), (-331.6, -529), (-328.7, -529.6), (-332.4, -514.5), (-336.2, -500), (-340.2, -484), (-342.7, -473), (-344.6, -465), (-346.3, -457.4)])
SEMMURO = SEMMURO.union(AVNASC).union(box(273.4, -3.9, 276.6, 1.6))   # e o coto no fim da Estrada Militar
PRACALIB = P([(-21, -193), (-14, -192.5), (16, -176), (24, -168), (30, -150), (0, -165)])   # as lajes da Praça da Liberdade chegam à estrada do lado do jardim
FAIXABOMBAS = [(-185.3, -347.0), (-179.6, -350.9), (-176.6, -350.9), (-162.6, -344.3), (-158.4, -338.4), (-157, -332.9), (-156.2, -326.6)]   # caminho entre as bombas e a loja
CASTELO = box(-326, 116, -178, 215)   # aqui as muralhas dos dados saem; ficam estas linhas, para o mapa do jogo
MURALHA = [[(-250.9, 147.9), (-243.1, 143.1), (-239.2, 141.8), (-211.9, 149.5), (-211.2, 144), (-205.9, 145), (-208.7, 154.7), (-186.1, 159.9), (-183.4, 153.9), (-179.6, 153.1), (-179, 157.4), (-181, 161.6), (-171.4, 167.4), (-161.8, 175.1)],
 [(-256.5, 144.8), (-265.1, 148.4), (-275.3, 165.3)], [(-276.6, 172.6), (-273.7, 191), (-248.7, 227.1), (-237.8, 243.8), (-234.5, 250.2), (-235.9, 253.5)],
 [(-253.4, 147.6), (-229.5, 176.3), (-240.2, 192.5), (-275, 169.6)], [(-273.7, 191), (-241.6, 206.6), (-237.1, 198.5), (-234.8, 199.5), (-226.4, 184.8), (-206.8, 196.5)],
 [(-293.2, 160.2), (-320.6, 177.5), (-286, 214.1), (-277, 209)]]

def centra(pts, bp, bt, R=11):
    """Leva os pontos do meio para o centro do vão livre entre as casas dos dois lados."""
    l = LineString(pts); n = max(2, round(l.length / 7)); q = [l.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)]; o = [q[0]]
    for i in range(1, n):
        dx, dz = q[i+1][0] - q[i-1][0], q[i+1][1] - q[i-1][1]; L = math.hypot(dx, dz) or 1; ux, uz = dx / L, dz / L; d = [R, R]
        for t in (-4, -2, 0, 2, 4):
            x, z = q[i][0] + ux * t, q[i][1] + uz * t
            for s, sg in enumerate((1, -1)):
                ray = LineString([(x - uz * sg * -R * .0, z), (x - uz * sg * R, z + ux * sg * R)])
                for j in bt.query(ray):
                    c = ray.intersection(bp[j])
                    if not c.is_empty: d[s] = min(d[s], Point(x, z).distance(c))
        # dentro de uma casa: procurar o lado com vão
        m = (d[0] - d[1]) / 2; m = max(-6, min(6, m)); o.append((q[i][0] - uz * m, q[i][1] + ux * m))
    for _ in range(2): o = [o[0]] + [((o[i-1][0] + 2 * o[i][0] + o[i+1][0]) / 4, (o[i-1][1] + 2 * o[i][1] + o[i+1][1]) / 4) for i in range(1, len(o) - 1)] + [q[-1]]
    return list(LineString(o).simplify(.35).coords)

# ---------- Escola Secundária: recinto num patamar, com muro de suporte para o Bairro da Misericórdia (fotografias do bairro). O muro, a grade e o chão de dentro desenham-se em js/ensino.js
ESCOLA = [(297.8, -753.5), (307, -712.3), (318.5, -695.8), (324, -695.8), (333.9, -681.8), (332, -676.3), (370.9, -622), (373.9, -624.1), (376.8, -620), (380.4, -615.1), (378.4, -613.6), (381.4, -609.4), (384.1, -611.3), (415.1, -568.1), (413, -561.1), (416.7, -556.3), (569.3, -673), (556.3, -681.1), (464.4, -712), (461.7, -711.6), (460.5, -709.9), (456.3, -711.3), (452.3, -712.7), (452.5, -715.1), (450.3, -716.6), (380.4, -740.1), (317.4, -761.2)]
SEMMURO = SEMMURO.union(LineString(ESCOLA).buffer(1.2))
PORTAO = [(-486.1, -108.4)]   # entradas de carro abertas de propósito num muro: MirandaCar, na estrada de Elvas
SEMMURO = SEMMURO.union(LineString([(-487.42, -106.47), (-484.74, -110.33)]).buffer(.8, cap_style=2))
LADO = ((425.1, -557.9), (575.8, -673.9))   # rua encostada ao muro da escola
def bairro_baixo(H, gx, gz, base):
    """o relevo de satélite alisa o degrau: a rua junto ao muro e o bairro ficam mais baixos do que o pátio da escola"""
    (ax, az), (bx, bz) = LADO; L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L
    u = (gx - ax) * ux + (gz - az) * uz; s = -(gx - ax) * uz + (gz - az) * ux   # s cresce para o lado do bairro
    rua = np.interp(u, [-8, 0, 45, 95, 142, 190, 200], [57.75, 57.62, 56.85, 56.35, 56.8, 58.5, 58.6]) + base
    d = 1.15 * np.exp(-((u - 98) / 58) ** 2) * np.clip((78 - s) / 42, 0, 1); N = H - np.where(s > 0, d, 0)
    k = (s <= 0) & (s > -15) & (u > 4) & (u < 170); return np.where(k, np.minimum(H, rua), N)
def infantario(H, gx, gz, base):
    """o jardim de infância assenta num terreiro direito, um pouco acima da avenida, como nas fotografias"""
    k = (gx > 399) & (gx < 451) & (gz > -788) & (gz < -749); return np.where(k, base + np.interp(gx, [400, 412, 438, 450], [61.92, 61.85, 61.85, 61.68]), H)
def apply(raw, bp, bt, log=print):
    """raw: [linha, classe, nome, sentido, nó a, nó b, atributos] pela ordem dos dados. Devolve a lista corrigida."""
    R = [None if i in DEL else list(t) for i, t in enumerate(raw)]
    for i, (c, w) in CLS.items(): R[i][1] = c; R[i][6] = {'w': w} if w else {}
    for i, n in NAMED.items(): R[i][2] = n
    R = [t for t in R if t and not (t[1] in ('service', 'footway', 'path') and any(t[0].distance(Point(p)) < 2 for p in SEMRUA))]
    for t in R: t[2] = NAMES.get(t[2], t[2])
    for t in R:
        if t[1] == 'service' and t[0].distance(Point(-163.6, -342.1)) < .5 and t[0].distance(Point(-156.2, -326.6)) < .5: t[0] = LineString([t[0].coords[0]] + FAIXABOMBAS[1:-1] + [t[0].coords[-1]])
        if not t[2] and t[1] == 'residential' and t[0].distance(Point(252.7, -822)) < 2: t[2] = 'Rua Pedro Álvares Cabral'; t[6] = {**(t[6] or {}), 'w': 8.6, 's': 2.2}
    for t in R:   # a rua do muro da escola é estreita e não tem passeio
        if not t[2] and t[0].distance(Point(500.5, -615.9)) < 1.5: t[6] = {**(t[6] or {}), 'w': 4.6, 's': 0, 'k': 5}
    for t in R:   # avenida nova a poente: passeio dos dois lados até ao fim
        if t[1] == 'tertiary' and not t[2] and AVNOVA.contains(t[0].centroid): t[6] = {**(t[6] or {}), 's': 2.2}
    for t in R:
        if t[2] == 'Largo Doutor António José de Almeida' and t[0].distance(Point(194, 243)) < 5: t[2] = 'Estrada das Poças'
        if t[2] == 'Rua Canhão Botelho' and 585 < t[0].centroid.x < 625 and -900 < t[0].centroid.y < -640: t[2] = 'Rua General Moura e Azevedo'  # nome no Google Maps
        if t[2] == 'Rua Vitorino Nemésio' and t[0].distance(Point(767, -447.5)) < 4: t[2] = 'Rua Ary dos Santos'  # placa vista na rua
    R = [t for t in R if not (t[1] in ('footway', 'steps', 'pedestrian', 'path') and TERREIRO.contains(t[0].interpolate(.5, normalized=True)))]
    for t in R:
        if t[2] == 'Rua do Castelo' and Point(t[0].coords[0]).distance(Point(-233.4, 117.3)) < 1.5:
            n = next((u[k] for u in R for k, c in ((4, u[0].coords[0]), (5, u[0].coords[-1])) if Point(c).distance(Point(-247.8, 116.6)) < 1), None)
            if n is None: log('Rua do Castelo: falta o cruzamento'); break
            q = next(u[0].coords[0 if k == 4 else -1] for u in R for k in (4, 5) if u[k] == n); t[0] = LineString([q] + RCAST[:-1] + [t[0].coords[-1]]); t[4] = n; t[6] = {'w': 5.2}; break
    pos = {}
    for l, _, _, _, a, b, _ in R: pos.setdefault(a, l.coords[0]); pos.setdefault(b, l.coords[-1])
    k = [0]
    def snap(p, tol):
        q = min(pos, key=lambda c: math.hypot(pos[c][0] - p[0], pos[c][1] - p[1])); d = math.hypot(pos[q][0] - p[0], pos[q][1] - p[1])
        if d < 3.2: return q, d, 'nó'
        P_ = Point(p); j = min(range(len(R)), key=lambda i: R[i][0].distance(P_)); d2 = R[j][0].distance(P_)
        if d2 < tol:
            l, c, n, ow, a, b, at = R[j]; s = l.project(P_)
            if s < 2.5: return a, d2, 'nó'
            if s > l.length - 2.5: return b, d2, 'nó'
            k[0] += 1; m = f'e{k[0]}'; pos[m] = l.interpolate(s).coords[0]
            R[j:j+1] = [[substring(l, 0, s), c, n, ow, a, m, dict(at or {})], [substring(l, s, l.length), c, n, ow, m, b, dict(at or {})]]
            return m, d2, 'troço'
        if d < tol: return q, d, 'nó'
        k[0] += 1; m = f'e{k[0]}'; pos[m] = tuple(p); return m, 0, 'solto'
    for cl, n, at, pts, free in ADD:
        pts = [tuple(p) for p in pts]; o = []
        for e, f in ((0, 'i'), (-1, 'f')):
            if f in free: k[0] += 1; m = f'e{k[0]}'; pos[m] = pts[e]; o.append((m, 0, 'ponta'))
            else: o.append(snap(pts[e], 7.5))
            pts[e] = pos[o[-1][0]]
        if 'c' in free: pts = centra(pts, bp, bt)
        a, b = o[0][0], o[1][0]
        l = LineString(pts); hit = sum(l.intersection(bp[i]).length for i in bt.query(l) if bp[i].intersects(l))
        A = {} if at is None else {'w': at[0], 's': at[1], 'k': at[2]}
        R.append([l, cl, n or None, 0, a, b, A])
        log(f"  + {n or cl:34s} {l.length:5.0f} m  início {o[0][2]} {o[0][1]:.1f}  fim {o[1][2]} {o[1][1]:.1f}" + (f"  ATRAVESSA CASAS {hit:.1f} m" if hit > .3 else ''))
    # Bairro da Misericórdia: a rua passa encostada à fila de casas do lado sul, com 2,5 m entre ela e as esquinas das casas do norte
    for t in R:
        if t[2] == 'Bairro da Misericórdia':
            q = [(x + 1.46, z + 2.03) if RUAMIS.distance(Point(x, z)) < .6 else (x, z) for x, z in t[0].coords]
            if q != list(t[0].coords): t[0] = LineString(q)
            if all(RUAMIS.distance(Point(p[0] - 1.46, p[1] - 2.03)) < .6 for p in q): t[6] = {**(t[6] or {}), 'w': 6.6, 's': 0}
    return [tuple(t) for t in R]
