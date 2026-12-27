# Casas que precisam de mais do que uma linha de notas.
HER = {v: k for k, v in T['hero'].items()}
print('casas com desenho próprio também nas notas:', {i: HER[i] for i in OUT if i in HER})
def e(i, **k): OUT[i].setdefault('E', {}).update({a[1:]: b for a, b in k.items()})
for i in OUT:  # as duas metades numa linha só
    if 'E' in OUT[i]: OUT[i]['E'] = {k: s.replace(' // ', ' ') for k, s in OUT[i]['E'].items()}
# 1642: esquina redonda com varanda corrida
e(1642, E1='w w|[b w]', E3='w w d w G w w|[w b w b w] b w')
redonda(1642, 3, 1.6, 3); redonda(1642, 2, 1.6, 3) if False else None
for i, r in ((2547, ('Rua Dom Dinis', 'Rua 25 de Abril')), (2950, ('Rua 25 de Abril', 'Rua Dom João de Portugal'))):
    v = canto(i, *r)
    if v is not None: redonda(i, v)
# velha moagem: corpo baixo a sudoeste, corpo de três pisos no resto
B[1640][0] = 0
j = parte(1640, 0, 18, {'n': 3, 'h': 11, 'r': 'gable', 'w': 'branco', 'old': 1, 'gr': 'preto', 'd': 'verde', 'f': 'cinzaC', 'E': {0: 'a a a a D a a a|a a a a a a a a|a a a a a a a a'}}, {'n': 1, 'h': 4.4, 'r': 'gable', 'w': 'branco', 'old': 1, 'u': ['winC', 'bege'], 'g': ['winC', 'bege'], 'd': 'verde', 'E': {'0': 'w w d w w', '5': 'w w w . w w d w w'}})
print('moagem', j)
# 2966: metade branca sem telha, metade areia com telhado
j = parte(2966, 1, 7.2, {'n': 2, 'h': 6.4, 'r': 'gable', 'w': '#e3c283', 'w2': 'branco', 'u': ['winD', 'verde'], 'd': 'verde', 'E': {1: 'w w d w|w w w w'}}, {'E': {**OUT[2966]['E'], '1': 'w .|w ac'}, 'w2': 'branco'})
print('2966', j)
