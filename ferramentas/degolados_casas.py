# As casas de Degolados. Primeiro as que se viram uma a uma (rua e número), depois o feitio de cada rua para as que ficaram tapadas ou sem número. Os códigos das fachadas são os de fachada.js.
AM, OC, CI, VE, CS, AZ = 'ocreV', 'ocre', 'cinza', 'verdeE', 'castanho', 'azulC'
PE = 'pedraE'
def S(b=None, f=None, h=.7, **k):
    v = dict(w='branco'); 
    if b: v['b'] = [b, h]
    if f: v['f'] = f
    v.update(k); return v
pv_ = lambda c: ['winE', c]                                 # portadas ou estores desta cor
VISTAS = {
 'Rua Dom Afonso Henriques': {
  1: S(None, AM, n=2, u=pv_('cinza'), gr='preto', ac=1), 2: S(None, None, gr='azulF', d='castanho'), 4: S(None, None, d=VE, G=VE), 3: S(None, None, d='cinzaE'), 5: S(), 9: S('cinzaC', None, d='castanho'), 11: S(AM, AM, d='castanho', gr='preto'), 13: S(AM, AM, d=VE),
  15: S('bege', 'bege', d='castanho'), 17: S(CI, CI, d='castanho', E='W d w'), 19: S(CI, CI, d='bco', E='V d'), 23: S('laranja', 'laranja', pil='laranja', d=CS, gr='preto', ac=1), 25: S('tijolo', 'tijolo', d='vinho'), 27: S(VE, VE, pil=VE, d=VE), 29: S(VE, VE, pil=VE, d=VE), 31: S(None, None, d=CS), 33: S(CI, None, d='bco'), 35: S(), 37: S(AM, AM, 1.0, pil=AM, d=CS), 39: S(None, None, u=['winS', 'bco']), 41: S(), 43: S(None, None, tc='musgo'), 45: S(), 47: S(None, None, d=CS), 49: S(None, None, tc='musgo', G='cinzaP'), 51: S(None, None, tc='musgo'), 53: S(None, None), 55: S(VE, None, n=2, d=VE, v=['rail2', 'preto'], E='d w|b w'), 57: S(None, None, d=VE), 
  28: S(None, 'cinza', d='bco', a=1), 30: S(None, 'cinza', u=pv_('bege'), a=1), 32: S('cinzaC', 'cinza', u=pv_('bege')), 36: S(None, None, w='rosado', d=CS), 38: S(), 40: S(None, 'azulF', d='azulF'), 42: S(AM, AM), 44: S('azulcinza', 'azulcinza', n=2, pil='azulcinza', d='cinzaP', v=['rail', 'preto'], E='d w|b w'), 46: S(PE, PE, n=2, u=pv_(VE), d='bco'), 48: S(PE, PE, n=2, u=pv_(VE), d='bco'), 50: S(None, None, n=2, d=CS), 54: S(None, None, n=2, d='castC'), 56: S(None, None, n=2, d='castC'), 58: S(None, None, n=2, d='bco', v=['rail', 'preto'], E='d w|b b'), 60: S(PE, PE, n=2, d=CS), 64: S(AM, AM, n=2, d=CS, v=['rail', 'preto'], E='d w|b w'), 66: S(AM, None, n=2),
  61: S(), 63: S(None, None, tc='musgo'), 65: S(None, None, u=['winS', 'bco']), 67: S(), 69: S(None, None, d='bco'), 71: S(), 83: S(None, None, G='creme', E='G . w'), 85: S('mosaico', 'mosaico', 1.0, a=1, d='vinho', u=pv_('bco')), 87: S('mosaico', 'mosaico', 1.0, a=1, d='vinho', u=pv_('bco')), 78: S(None, None, n=2, v=['rail2', 'preto'], E='d w|b w', d='bco'), 80: S(None, None, n=2, v=['rail2', 'preto'], E='s d W|. [b w]', d='bco'), 84: S(None, None, n=2, v=['rail2', 'preto'], d='bco'),
  93: S(None, None, d=CS), 95: S(None, None), 97: S('azul', 'azul', 1.0, u=['winA', 'bco'], E='W d W', d='bco'), 99: S(AM, AM, u=pv_(VE), d=VE, pil=AM), 88: S(PE, None, 1.4, d=CS), 90: S(CI, 'cinzaE', w='cinzaB', d=VE), 92: S(CI, None, d='castC'), 94: S(CI, None, d='castC'), 96: S(None, None, d=VE), 98: S('tijoleira', 'pedraB', ac=1, d='bco'), 100: S('tijoleira', 'pedraB', u=pv_(VE), d=VE), 101: S('rosado', None, w='cinzaB', d='castanho', gr='preto'), 103: S(None, None, u=pv_(CS), d=VE), 105: S(None, None, d=VE), 108: S(None, None, u=pv_(VE), d=VE), 110: S(None, None, d='bco')},
 'Rua José António Pinheiro Junior': {
  11: S(None, None, d=VE), 13: S(None, AM, u=['winF', 'bco'], d='bco'), 15: S(None, AM, d='bco'), 6: S(None, 'cinza', d=VE), 8: S(AM, AM, pil=AM, u=pv_('castC'), d='bco', ac=1, n=2), 10: S(AM, AM, pil=AM, u=pv_('castC'), d='bco', n=2), 12: S(AM, AM, pil=AM, u=pv_('castC'), d='bco'), 17: S(AM, AM, u=pv_(VE), d=VE), 19: S(AM, AM, u=pv_(VE), d=VE, n=2, ac=1), 21: S(AM, AM, u=pv_(VE), d=VE, n=2), 25: S(AM, AM, u=pv_(VE), d=VE, n=2, ac=1), 27: S(AM, AM, u=pv_(VE), d=VE), 34: S('tijolo', 'tijolo', 1.1, u=pv_('cinzaP'), d='cinzaP'), 32: S(None, VE, pil='verdeM', d=VE), 36: S('tijolo', 'tijolo'), 38: S(AM, AM, n=2, pil=AM, v=['rail2', 'preto'], E='d w|b', d=CS)},
 'Avenida Doutor Artur António Louro': {
  2: S(CI, None, w='creme', u=pv_('cinzaE'), d='castanho'), 4: S(CI, None, w='creme', u=pv_('cinzaE'), d='castanho'), 6: S(CI, None, w='creme'), 14: S(PE, PE, a=1, u=pv_('castC'), d='castC'), 18: S(PE, PE, a=1, u=pv_('castC'), d='castC'), 22: S(None, 'cinza', d='bco'), 24: S('pedraB', None, w='amarelo', u=pv_('cinzaE'), d=CS, ac=1), 26: S('pedraB', None, w='amarelo', u=pv_('cinzaE'), d=CS, ac=1), 28: S('pedraB', None, w='creme', d=CS),
  33: S(AM, AM, n=2, u=pv_(VE), d='verde', E='w d w|w b w', v=['rail', 'preto'], pil=AM), 35: S(AM, AM, n=2, u=pv_(VE), d='verde', E='w d w|w b w', v=['rail', 'preto'], pil=AM), 37: S(AM, AM, n=2, u=pv_(VE), d='verde', v=['rail', 'preto'], pil=AM), 39: S(), 5: S(None, 'ocre', n=2, u=pv_('bege'), d='castC'), 3: S(None, None, d=VE), 7: S(None, None, d=VE), 53: S(None, 'tijolo', a=1, d='castanho', wd='V'), 55: S(CI, None, w='cinzaB', u=pv_('bco'), d='bco'), 59: S(), 45: S(), 43: S(None, None, d='bco'), 61: S('pedraB', 'pedra', d='castanho', r='hip', gr='preto')},
}
# feitio de cada rua para quem não tem número ou não se viu bem: (peso, estilo)
RUAS_ = {
 'Rua Heróis de Angola': [(3, S('bege', 'pedra', 1.0, d=VE, gr='preto', n=2)), (3, S(None, None, u=pv_(VE), d=CS)), (2, S('pedraE', None, 1.0, n=2, v=['balu', 'bco'], d=CS)), (2, S(AM, AM, d=VE))],
 'Rua 1º de Maio': [(2, S(CI, 'cinza', w='azulcinza', d='bco')), (1.2, S('cinzaC', None, .4, az='azul', d='vinho', u=pv_('creme'))), (1, S(None, None, az='mel', d='castC')), (1, S(None, None, az='rede', d='cinzaE')), (1, S(None, None, az='castanho', d=CS)), (3, S('pedraE', None, d='castanho')), (2, S(None, None, G=VE, d='castanho')), (2, S(None, None, n=2, v=['rail2', 'bco'], d='bco'))],
 'Rua Aurélio Martins': [(3, S(CI, 'pedra', d=VE)), (2, S('pedraE', None, 1.0, u=pv_(VE), d=VE)), (2, S('pedraE', None, .8, w='creme', d=CS)), (3, S(None, None, ac=1, d='bco')), (1, S(AM, AM, w='branco'))],
 'Rua Henrique Santos': [(2, S('tijoleira', None, 1.0, w='bege', u=pv_(VE), d=VE, ac=1)), (3, S('pedraE', 'pedra', d='castanho')), (3, S(None, None, d='castanho')), (1, S(None, None, n=2, v=['rail2', 'bco']))],
 'Rua Manuel Grilo': [(2, S('pedraE', 'pedraE', 1.0, u=pv_('bco'), d='preto')), (2, S('pedraB', None, 1.0, w='brancoS', d='bco', ac=1)), (3, S(None, None, d='castanho')), (1.4, S('azulF', 'azulF', u=pv_('azulF'), d='azulF')), (1, S(CI, None, n=2, u=pv_(VE), d=VE))],
 'Largo Manuel Rui Azinhais Nabeiro': [(3, S(None, AM, u=pv_('castanho'), d='castanho', n=2)), (2, S(CI, CI, u=pv_(VE), d='castanho')), (2, S('pedraB', None, w='creme', u=pv_(VE), d=VE)), (1, S('azulcinza', None, w='cinzaB'))],
 'Rua Doutor Tello da Gama': [(3, S(None, None, d='castanho')), (2, S(CI, None)), (1, S('tijolo', 'tijolo')), (2, S(AM, AM, d=VE))],
 'Rua Luis de Camões': [(3, S(None, None, d='castanho')), (2, S(AM, None, d=VE)), (1, S('azul', 'azul', d='azulF'))],
 'Rua Dom Carlos': [(4, S(None, None, G=VE, garagem=1)), (2, S(CI, None, G='cinzaP', garagem=1)), (2, S(None, None, w='bege', G=VE, garagem=1, tc='cinza')), (2, S(None, None, d='castanho'))],
 'Largo Dom Carlos': [(1, S(None, None)), (1, S(AM, AM, d=VE))], 'Travessa da Rua Nova': [(2, S(None, None, d='castanho')), (1, S(CI, None))],
 'Avenida Doutor Artur António Louro': [(3, S(None, None, d=VE)), (2, S(AM, AM, u=pv_(VE), d=VE)), (1, S(CI, None, w='creme'))],
 'Rua José António Pinheiro Junior': [(3, S(AM, AM, d='castanho')), (4, S(None, None, d='castanho')), (1.5, S(None, None, d=VE)), (1, S(CI, CI)), (1, S('azul', 'azul', d='azulF'))],
 'Rua Dom Afonso Henriques': [(6, S(None, None, d='castanho')), (2, S(None, None, d=VE)), (2, S(CI, None, d='castC')), (1, S(AM, AM, d=VE)), (.7, S('azul', 'azul', d='azulF'))],
}
# casas sem número que se viram bem: [sítio, estilo]
SITIOS = [((10.6, -31), S('cinzaC', None, .4, az='azul', d='vinho', u=pv_('creme'), E='w d w')), ((79.6, 16), S(CI, 'cinza', w='azulcinza', d='bco', u=pv_('bco'), E='w d w')), ((82.6, 18.8), S(None, None, az='castanho', d=CS)), ((73, 24.4), S(None, None, az='mel', d='castC', u=pv_('bco'))), ((66, 17), S('tijolo', 'tijolo', d='castC')),
 ((202, -69), S('azulF', 'azulF', .5, u=pv_('azulF'), d='azulF', pil='azulF')), ((-20, 1), S('pedraE', 'pedraB', .9, w='bege', n=2, u=pv_('bco'), d='castanho', v=['rail', 'preto'], gr='preto')), ((93, 24), S('pedraE', 'pedraE', 1.0, u=pv_('bco'), d='preto')), ((98, 17), S('pedraB', None, 1.0, w='brancoS', d='bco', ac=1)), ((106, -139), S(CI, 'pedra', d=VE)),
 ((166, -52), S(CI, None, n=2, u=pv_(VE), d=VE)), ((130, -58), S(CI, CI, u=pv_(VE), d='castanho')), ((126, -46), S('pedraB', None, w='creme', u=pv_(VE), d=VE)), ((-100, -14), S(None, AM, w='branco', d=CS, v=['balu', 'bco'])), ((146, -200), S('tijoleira', None, 1.0, w='bege', u=pv_(VE), d=VE, ac=1))]
def composicao(L, n, v, r):
    d, w = 'd', 'w'; 
    if v.get('wd'): w = 'a'
    if v.get('a'): w, d = 'a', 'ad'
    if L < 2.2: return None
    if L < 3: t = 'd' if not v.get('garagem') else 'd'
    elif v.get('garagem') and L > 4: t = r.choice(['G', '. G', 'G .', 'G d']) if L < 9 else r.choice(['G2 . d', 'd . G2', 'G . w d'])
    elif L < 5.2: t = r.choice([d + ' ' + w, w + ' ' + d])
    elif L < 7.6: t = r.choice([w + ' ' + d + ' ' + w, d + ' ' + w, w + ' ' + d, w + ' ' + d + ' s'])
    elif L < 10: t = r.choice([w + ' ' + d + ' ' + w, d + ' ' + w + ' ' + w, w + ' ' + d + ' ' + w + ' s', 'G ' + d + ' ' + w])
    else:
        t = []
        while L > 4: t.append(r.choice([w + ' ' + d + ' ' + w, d + ' ' + w, w + ' ' + d, d + ' ' + w + ' ' + w])); L -= 7.6
        t = ' '.join(t)
    if n > 1: m = max(1, len([x for x in t.split() if x != 's' and x != '.'])); up_ = ['w'] * m; 
    if n > 1 and v.get('v'): up_[r.randrange(m)] = 'b'
    return t + ('|' + ' '.join(up_) if n > 1 else '')
def sorteio(r, L):
    x = r.random() * sum(p for p, _ in L)
    for p, s in L:
        x -= p
        if x <= 0: return s
    return L[0][1]
def vis(c):
    P_, a = c['P'].centroid, c['P'].area; r = random.Random(round(P_.x * 10) * 7919 + round(P_.y * 10)); rs = sorted(c.get('ruas', []), reverse=True); nome = c['nome']; n2 = lambda n: 3.55 + r.random() * .35 + (n - 1) * 2.75; Ls = lambda j: math.dist(c['q'][j], c['q'][(j + 1) % len(c['q'])])
    if 'Junta' in nome: return dict(n=1, r='flat', p=.45, w='branco', d='cinzaE', u=['winM', 'cinzaE'], E={str(j): 'W V D W' if l > 12 else 'W W' for l, _, j, _ in rs}), 4.2, 0
    if 'Lar' in nome: return dict(n=2, r='flat', p=.5, w='#dedcd4', u=['winF', 'bco'], v=['rail2', 'bco'], d='bco', E={str(j): (lambda m: 'W ' * (m // 2) + 'D ' + 'W ' * (m - m // 2) + '|' + 'W ' * (m + 1))(max(1, int(l / 3.6))) for l, _, j, _ in rs}), 7, 0
    if 'Centro de Dia' in nome and c['n'] == '47': return dict(n=1, r='gable', w='branco', f='tijolo', d='castanho', u=['winA', 'verdeM'], E={str(rs[0][2]): 'a a a a D W a a'}), 4.6, 0
    if not rs:      # anexos e casas do campo
        if a < 60: return None, 2.5 + r.random() * .5, 3
        if a > 300: return dict(n=1, r='gable', w='branco', tc=None if P_.y > 200 else 'cinza', E={}), 5.2, 1
        return dict(n=1, r='gable', w='branco', u=pv_(VE), E={}, b=[AM, .6]), 3.6, 0
    ru = rs[0][1] or 'Rua Manuel Grilo'; ru = ru if ru in RUAS_ else 'Rua Dom Carlos'; num = None
    for m in c.get('no', []):
        for k_ in RUAS_:
            if k_.startswith(m[0]) or m[0].startswith(k_[:18]): ru = k_; num = int(''.join(x for x in m[1] if x.isdigit()))
    if a < 22: return None, 2.6 + r.random() * .4, 3
    v = VISTAS.get(ru, {}).get(num); visto = v is not None; v = dict(v if visto else sorteio(r, RUAS_[ru]))
    sit = lambda x, z, d=9: P_.distance(Point(x, z)) < d
    if ru == 'Largo Manuel Rui Azinhais Nabeiro' and a > 600: v = S('laranja', 'laranja', n=2, u=pv_('bco'), d='castC', v=['rail2', 'preto'], ac=1)      # a correnteza do lado norte do largo
    elif a > 600: v = S(None, None, n=2, u=pv_('bco'), d='castanho', v=['rail2', 'bco'])
    if ru == 'Rua Henrique Santos' and P_.x > 170 and P_.y < -190 and a > 90: v = S(None, 'branco', w='#e58fb0', n=2, r='hip', u=pv_('bco'), d='bco', v=['balu', 'bco'])      # a moradia cor-de-rosa
    for p_, s_ in SITIOS:
        if c is min(CASAS, key=lambda e: e['P'].distance(Point(p_))): v = dict(s_); visto = True
    n = v.pop('n', 1); E = v.pop('E', None); v['n'] = n; v.setdefault('r', 'gable'); v.setdefault('p', 0); v['velha'] = 1 if 'Afonso' in ru or 'Camões' in ru or 'Tello' in ru else 0
    if not visto and 'u' not in v: v['u'] = r.choice([['winB', 'bco'], ['winC', 'bco'], pv_('bco'), pv_(VE), pv_('castanho')])
    if 'gr' not in v and r.random() < .22: v['gr'] = 'preto'
    if r.random() < .3: v['ch'] = 1
    v['E'] = {}
    for i_, (l, _, j, _) in enumerate(rs):
        t_ = E if E and i_ == 0 and l > 3 else composicao(l, n, v, r)
        if t_: v['E'][str(j)] = t_
    for k_ in ('a', 'wd', 'garagem'): v.pop(k_, None)
    return {a_: b_ for a_, b_ in v.items() if b_ not in (None, 0)} | dict(n=n), n2(n) + (.5 if v.get('garagem') else 0), 0
