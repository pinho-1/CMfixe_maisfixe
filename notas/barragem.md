# Barragem do Caia e centro de saúde: o que se viu (29/12/2026)
Visto a olho no Street View e nas fotografias do Google Maps. Nada foi copiado: nem imagens nem medidas do Google. As medidas são do OpenStreetMap, do relevo Copernicus e da ficha da barragem (CNPGB).

## Distância à vila
- No jogo a barragem está 2,4 km mais perto do que na realidade, a pedido do Rafael (29/12/2026: a viagem demorava muito). `ferramentas/caia.py` tira o campo entre x = -5050 e x = -2650 e encosta o resto (2400 m para este, 350 m para norte). Do centro ao bar são 4,1 km, eram 6,5 km. Para mudar a distância: CO, CV, DX e DZ em caia.py (malha: NX múltiplo de 32, NZ de 34, FN de 44, FM de 38) e as mesmas cotas em `caia.js` (A0, B0) e na ilha em `barragem.js`.
- As coordenadas desta nota são as da realidade: para as do jogo somar 2400 a x e tirar 350 a z.

## Paredão
- Coroamento reto de 949 m, 11 m de largo, ER 243 por cima. De nordeste (-6113, 955) a sudoeste (-6736, 1692); depois a estrada segue para Elvas.
- Troço de betão (contrafortes) de cerca de (-6400, 1290) até ao fim; troço de terra a nordeste.
- Estrada no troço de betão: lajes de betão com juntas; no troço de terra: alcatrão. Linhas brancas nas bermas e traço ao meio.
- Passeio dos dois lados, mais alto, com mosaico em espinha, lancil de betão, musgo junto ao lancil. Tampas de ferro na faixa por cima do descarregador.
- Guarda: muro baixo de betão, pilaretes de 2,3 em 2,3 m e corrimão largo de betão com líquen cor de laranja. No troço de terra, do lado de jusante, só há marcos baixos de betão.
- Candeeiros de braço curvo, alternados dos dois lados, de 50 em 50 m. Um deles tem a placa de fim de Campo Maior.
- Face da água: cabeças de contraforte inclinadas, lado a lado, com um muro direito por cima e o passeio em consola.
- Face de jusante: contrafortes inclinados com vãos escuros entre eles.
- Descarregador ao meio, com dois vãos, rampa e bacia de água verde entre dois muros. Ao lado, casa da válvula em betão, tubo grosso cinzento, escada verde.
- Mais a nordeste: central pequena branca, com telhado claro e duas casas de telha verde, tanques, comportas, canal de rega em betão que sai para este, depósito redondo.
- Ponta nordeste: monumento de betão com "BARRAGEM DO CAIA" gravado, miradouro de lajes com relva nas juntas e muro baixo, coluna redonda de betão. Do outro lado da estrada, a Associação de Beneficiários do Caia (casa branca comprida de telha) e um muro com escadaria.
- Ponta sudoeste: placa de fim do concelho de Elvas e painel de informação.
- Em baixo: pinhal manso, eucaliptos, olival em linhas, montado do outro lado do rio.

## Ilha
- Redonda e baixa, relva no chão e um grupo de eucaliptos altos; vê-se do bar e do paredão.

## Sunset Bar
- Num alto ajardinado: canteiros de casca de pinheiro com troncos deitados, iucas, zimbros rasteiros, sebes. Degraus de betão até um portão de rede de ferro cinzento; vedação verde.
- Casa baixa, escura (vermelho acastanhado), cobertura de duas cores: telha por trás e pérgula de ferro escuro à frente.
- Esplanada de relva artificial verde, mesas de tampo claro com cadeiras bordô, chapéus bordô, poltronas brancas com mesinhas redondas brancas, seixos, tira de calçada, floreiras de ripas.
- Dentro: balcão forrado a OSB com tampo escuro, prateleiras pretas com garrafas, verdura pendurada, candeeiros de vime, mesas brancas, cadeiras brancas de pernas de madeira, chão de mosaico cinzento, parede branca com a metade de baixo cinzenta, almofadas às riscas pretas e brancas, quadros.
- Caminhos de terra à volta, parque de estacionamento de terra junto à estrada, praia de seixo, passadiço de cimento até ao pontão em T de madeira com guardas brancas.

## Estrada até lá (ER 243)
- Alcatrão com linhas brancas, bermas de erva; oliveiras velhas à saída da vila, depois azinheiras e sobreiros grandes junto à estrada.

## Centro de saúde (Avenida António Sérgio, casa 2075)
- Tudo branco. Pórtico alto na ponta sul, com coluna redonda e pala, placa verde e branca da Unidade Local de Saúde; ao lado, parede com três frisos ao alto e duas janelas redondas; três mastros; portões baixos cinzentos e muro de blocos de granito.
- Lado poente: galeria com pilares brancos e janelas altas com estores, telhado de telha cor de laranja, e por cima um andar recuado com janelas em fita. Aparelhos de ar condicionado na beira.
- Um pórtico de betão atravessa o edifício a dois terços, até ao pátio nascente. A norte, bloco de dois pisos e parque de estacionamento vedado a rede.
- Lado nascente: garagem branca de telhado inclinado, rampa, pátio de calçada com árvores.

## Ruas
- Rua Doutor Tello da Gama: sinal de lomba junto a (85, -489); a rua sobe para norte até à passadeira, por volta de (95, -555), e depois é quase de nível. O passeio nascente fica num muro que chega a 80 cm.
- Não se viram lombas artificiais nas avenidas António Sérgio, Calouste Gulbenkian, Bombeiros, Humberto Delgado, nem na Estrada Militar, Estrada de Ouguela, Variante da Zona Industrial, Rua do Estádio, Dom João de Portugal e Salgueiro Maia.
- A lomba do jogo está na passadeira da Tello da Gama (sobrelevada 8,5 cm), onde o sinal avisa. É a única lomba com sinal que se encontrou.
- Inclinações acertadas a olho: Tello da Gama (cerca de 4 % até à António Sérgio), Avenida dos Bombeiros Voluntários (-1,2 %), Estrada das Poças (-3 %). As outras, fora da parte velha, saem da comparação de dois relevos de satélite (`ferramentas/ladeiras.py`): só mudam onde os dois concordam. Debaixo de árvores os dois enganam-se: a Rua de Degolados é plana na rua e os satélites dizem que não.
- Rotunda da António Sérgio com a Tello da Gama: anel de cubos, calçada clara ao meio, aros de granito, duas placas de informação. Não tem fonte nem relva.

## O que é inventado no jogo
- A divisão da sala do Sunset Bar, a cozinha, as casas de banho, os quadros e o barman.
- Todo o interior do centro de saúde, nos dois pisos, e o pessoal.
- O fundo da albufeira e as profundidades junto à praia.
