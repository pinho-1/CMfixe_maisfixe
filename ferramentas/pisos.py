# Piso e passeio de cada rua, vistos no Street View (notas/ruas.txt). rua: (piso, passeio, amarela)
# piso: c cubo, cc cubo claro, cm cubo com musgo, ce cubo escuro gasto, p pedra irregular, pl pedra com faixa de lajes, s seixo com faixa de lajes,
#       a asfalto acastanhado gretado, ac asfalto claro, ag asfalto cinzento velho, al asfalto liso com marcas
# passeio: b calçada branca miúda, i pedra irregular branca/castanha, r pedra irregular rosada, l lajeta bege, p pavê claro, q cubo, 0 nenhum (cubo ou asfalto de parede a parede)
# amarela: linha amarela junto ao lancil: e esquerda, d direita, 2 os dois lados
PISO = {'c': (1, 0x8a867e), 'cc': (1, 0x9f9b91), 'cm': (21, 0x86837a), 'ce': (21, 0x77736c), 'p': (24, 0xa3988a), 'pl': (7, 0xa3988a), 's': (7, 0xb0a390),
        'a': (5, 0x958c81), 'ac': (5, 0xaaa195), 'ag': (5, 0x8d8a85), 'al': (0, 0x827f7b), 't': (2, 0xb59a6c)}
PASSEIO = {'b': (3, 0), 'i': (25, 0), 'r': (25, 1), 'l': (22, 0), 'p': (26, 0), 'q': (23, 0), '0': (0, 0)}
R = {
 # centro histórico
 'Rua Direita': ('cm', '0', ''), 'Rua João Minas': ('c', 'b', ''), 'Rua Miguel Bombarda': ('c', 'b', ''), 'Rua da Poterna': ('c', '0', 'e'), 'Rua General Magalhães': ('cm', '0', ''),
 'Rua da Costanilha Alta': ('ce', '0', ''), 'Rua Estreita': ('cm', '0', ''), 'Rua de Olivença': ('c', '0', 'e'), 'Rua João Rosado': ('c', 'b', ''), 'Rua Major Talaya': ('c', 'b', ''),
 'Rua 1º de Maio': ('c', 'b', ''), 'Largo Doutor Regalla': ('c', 'b', ''), 'Rua Doutor Luis Abranches': ('c', 'q', ''), 'Rua Capitão Manuel António Vieira': ('c', 'b', ''),
 'Rua do Nordeste': ('cc', 'b', ''), 'Rua do Convento': ('cc', 'q', ''), 'Rua da Soalheira': ('p', '0', ''), 'Rua dos Quartéis': ('p', '0', ''), 'Rua de Santa Beatriz da Silva': ('pl', '0', ''),
 'Ladeira do Quartel do Tronco': ('p', '0', ''), 'Rua Visconde de Seabra': ('ag', 'q', ''), 'Rua de São João': ('ag', 'l', ''), 'Alcoutinas de Santa Cruz': ('ag', 'i', ''), 'Rua da Alagoa': ('ac', '0', ''),
 'Rua Vasco Sardinha': ('ag', 'q', ''), "Rua Conde D'Avila": ('c', 'b', ''), 'Rua de São Francisco': ('c', 'b', ''), 'Largo do Barata': ('cc', 'b', '2'), 'Rua da Misericórdia': ('c', '0', 'e'),
 'Rua 5 de Outubro': ('c', 'q', ''), 'Largo Doutor António José de Almeida': ('cc', 'b', ''), 'Estrada Militar': ('cc', 'q', ''), 'Rua 13 de Dezembro': ('c', 'b', ''),
 'Avenida dos Combatentes da Grande Guerra': ('c', 'b', 'd'), 'Travessa dos Combatentes da Grande Guerra': ('c', 'b', ''), 'Rua do Cavaleiro': ('ag', 'q', ''), 'Rua Lourenço Caiola': ('cm', 'q', ''),
 'Largo do Barão de Barcelinhos': ('c', 'b', ''), 'Rua de Ramires': ('c', '0', 'd'), 'Rua Vasco Romão': ('cm', '0', '2'), 'Beco do Chafariz': ('c', '0', ''), 'Rua Nova': ('c', '0', ''),
 'Costanilha de Baixo': ('c', 'q', ''), 'Rua Aldeia de Pastor': ('c', 'q', ''), 'Largo dos Carvajais': ('c', 'b', ''), 'Rua Cândido dos Reis': ('c', 'b', ''), 'Rua General Rodrigues da Costa': ('c', '0', ''),
 'Avenida da Liberdade': ('c', 'b', ''), 'Rua de Santa Cruz': ('ag', '0', ''), 'Rua do Castelo': ('cc', '0', ''), 'Ladeirinha de São João': ('ag', 'i', ''), 'Praça Velha': ('s', 'q', ''),
 'Ruínha de Santo António': ('cm', '0', ''), 'Largo da Misericórdia': ('cm', '0', ''), 'Rua Doutor Agrela': ('c', 'i', ''), 'Rua das Cavalariças': ('cc', '0', ''), 'Praça da República': ('c', 'b', ''),
 'Estrada das Poças': ('a', 'r', ''), 'Rua dos Torneiros': ('c', '0', ''), 'Rua do Poço': ('cm', '0', ''), 'Largo dos Quartéis do Tronco': ('p', '0', ''), 'Travessa da Praça': ('c', '0', ''),
 'Travessa do Picadeiro': ('c', '0', ''), 'Caleja de São João': ('c', '0', ''), 'Caleja': ('c', '0', ''), 'Bocada da Praça': ('c', '0', ''), 'Beco Militar': ('c', '0', ''), 'Beco de Santa Cruz': ('ag', '0', ''),
 # à volta
 'Avenida Calouste Gulbenkian': ('c', 'b', ''), 'Rua de Elvas': ('cc', 'b', ''), 'Rua da Moagem': ('c', 'b', ''), 'Rua de Badajoz': ('cc', 'b', ''), 'Rua de Portalegre': ('cc', 'i', ''), 'Rua Afonso Costa': ('cc', 'b', ''),
 'Rua Dom Dinis': ('cc', 'b', ''), 'Rua do Estádio': ('a', 'i', ''), 'Rua Francisco Marchã': ('a', 'i', ''), 'Rua Esplanada da Fonte das Negras': ('ac', 'i', ''), 'Avenida Fonte das Negras': ('a', 'i', ''),
 'Rua do Brasil': ('a', 'i', ''), 'Rua do Campo da Feira': ('a', 'b', ''), 'Rua Francisco Xara': ('cc', 'b', ''), 'Rua Doutor Tello da Gama': ('a', 'b', ''), 'Rua Heróis do Ultramar': ('cc', 'i', ''),
 'Rua Dom João de Portugal': ('a', 'i', ''), 'Rua João de Deus': ('cc', 'b', ''), 'Rua Salgueiro Maia': ('a', 'l', ''), 'Rua de Moçambique': ('a', 'l', ''), 'Rua Dom João I': ('a', 'i', ''),
 'Rua General Moura e Azevedo': ('a', 'l', ''), 'Rua Canhão Botelho': ('a', 'l', ''), 'Rua de Ouguela': ('a', 'l', ''), 'Rua 30 de Outubro': ('a', 'i', ''), 'Rua Doutor Henrique Santos': ('ag', 'l', ''),
 'Avenida Humberto Delgado': ('c', 'b', ''), 'Rua Filipe Pardal': ('a', 'l', ''), 'Rua João Gama Guerra': ('a', 'l', ''), 'Bairro da Misericórdia': ('ag', '0', ''), 'Rua Fernando Pessoa': ('a', 'l', ''),
 'Rua de Angola': ('a', 'i', ''), 'Rua das Escolas da Fonte Nova': ('cc', 'p', ''), 'Rua Tomás Pilar': ('a', 'i', ''), 'Rua Afonso Monroyo': ('a', 'l', ''), 'Rua Salgado Zenha': ('a', 'l', ''),
 'Rua João Ruivo': ('a', 'l', ''), 'Praceta Saramago': ('a', 'i', ''), 'Rua Luis de Camões': ('a', 'i', ''), 'Travessa Luis de Camões': ('a', 'i', ''), 'Rua de Degolados': ('a', 'l', ''),
 'Rua Manuel Henrique Sardinha': ('a', 'l', ''), 'Rua Bartolomeu Joannes': ('a', 'i', ''), 'Rua de Arronches': ('ag', 'l', ''), 'Rua João Dubraz': ('a', 'l', ''), 'Rua António Janeiro': ('ac', 'l', ''),
 'Rua Dom Manuel de Menezes': ('a', 'i', ''), 'Rua Aristides de Sousa Mendes': ('al', 'p', ''), 'Rua Vasco da Gama': ('a', 'l', ''), 'Rua Gonçalves Zarco': ('a', 'l', ''), 'Praceta 25 de Abril': ('ac', 'i', ''),
 'Rua de Timor': ('a', 'i', ''), 'Rua Rui Nabeiro': ('a', 'l', ''), 'Rua da Esperança': ('al', 'p', ''), 'Praceta Macau': ('a', 'l', ''), 'Rua da Guiné': ('a', 'l', ''), 'Rua Antero de Quental': ('ag', 'l', ''), 'Rua de Cabo Verde': ('a', 'i', ''),
 'Rua Zeca Afonso': ('a', 'l', ''), 'Avenida António Sérgio': ('a', 'l', ''), 'Rua Gil Vicente': ('a', 'l', ''), 'Rua Doutor Carvalho Pereira': ('ac', 'l', ''), 'Rua de Albuquerque': ('a', 'l', ''),
 'Rua Pedro Álvares Cabral': ('c', 'l', ''), 'Rua Amadeu da Silva': ('ac', 'l', ''), 'Avenida dos Bombeiros Voluntários': ('al', 'l', ''), 'Rua 25 de Abril': ('cc', 'b', ''), 'Rua do Emigrante': ('a', 'i', ''),
 'Rua dos Cooperantes': ('c', 'i', ''), 'Rua Ausenda Mourato': ('a', 'i', ''), 'Rua Vitorino Nemésio': ('a', 'i', ''), 'Rua Marciano Cipriano': ('a', 'i', ''),
}
# troços com piso diferente do resto da rua: (rua, x0, z0, x1, z1, piso, passeio)
TROCO = [('', -372, -640, -300, -446, 'al', 'p'), ('Avenida Humberto Delgado', -330, -320, -262, -290, 'ag', 'l'), ('Rua Doutor Tello da Gama', 0, -585, 200, -420, 'cc', 'b'), ('Rua Dom João de Portugal', 440, -560, 700, -330, 'cc', 'i'), ('Estrada das Poças', 100, 215, 215, 300, 'cc', 'r'),
         ('Rua de Santa Beatriz da Silva', -150, 120, -90, 170, 'cm', '0'), ('Rua João Ruivo', 125, -545, 190, -530, 'cc', 'b')]
OUTER = {'primary', 'secondary'}

def tabela(rg, names, old, ind, log=print):
    """rg: [(linha, classe, largura, passeio, nome, piso, antigo)] -> lista de (piso, cor, passeio, variante, amarela) por troço"""
    from shapely.strtree import STRtree
    falta = [n for n in R if n not in names]
    if falta: log('  ruas da tabela que não existem nos dados:', falta)
    val = [None] * len(rg)
    for i, (l, cl, w, s, n, u, o) in enumerate(rg):
        m = l.interpolate(.5, normalized=True)
        for (nn, a, b, c, d, p, q) in TROCO:
            if (n or '') == nn and a <= m.x <= c and b <= m.y <= d: val[i] = (p, q, ''); break
        else:
            if n in R: val[i] = R[n]
    sem = set()
    vistos = [i for i, v in enumerate(val) if v and rg[i][1] not in OUTER]; T = STRtree([rg[i][0] for i in vistos])
    for i, (l, cl, w, s, n, u, o) in enumerate(rg):
        if val[i]: continue
        if cl == 'track' or u == 2: val[i] = ('t', '0', ''); continue
        m = l.interpolate(.5, normalized=True)
        if cl in OUTER or (cl == 'tertiary' and not o and n not in R): val[i] = ('al', 'l', ''); continue
        if ind.contains(m): val[i] = ('a', 'l', ''); continue
        # rua que não se viu: igual à rua vista mais próxima do mesmo lado das muralhas
        c = [vistos[j] for j in T.query(m.buffer(260)) if rg[vistos[j]][6] == o and vistos[j] != i]
        if c:
            k = min(c, key=lambda j: rg[j][0].distance(m)); val[i] = (val[k][0], val[k][1] if s > .3 or o else '0', '')
        else: val[i] = ('a', 'l', '')
        if n and cl not in ('footway', 'path', 'steps'): sem.add(n)
    log('  ruas sem vista própria (seguem a mais próxima):', len(sem), sorted(sem)[:60])
    return [(PISO[p][0], PISO[p][1], *PASSEIO[q], y) for p, q, y in val]
