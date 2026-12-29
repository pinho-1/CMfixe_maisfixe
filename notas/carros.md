# Carros de marcas reais (0.36 e 0.37)

Pedido do Rafael: tirar os carros genéricos e pôr Mercedes, BMW, Audi, Opel e Renault, com matrículas portuguesas (80%) e espanholas (20%), e o som de cada um conforme os cavalos.

## Ficheiros
- `carrocaria.js`: o molde. A partir das medidas reais e das linhas vistas de lado, de frente e de cima faz a chapa curva, com os arcos das rodas e os vãos dos vidros abertos. Faróis, grelhas, frisos, juntas e emblemas são desenhos colados à curva. Faz duas versões: a de perto (8 a 12 mil triângulos) e a de longe (cerca de 2 mil), trocadas aos 26 m.
- `marcas.js`: um bloco por modelo. `d` conta-se do para-choques da frente, em metros. `chapa`: altura das matrículas; `tampa`: meia largura e altura do fundo da mala; `era`: que matrículas pode ter (a até 1992, b até 2005, c até 2020, d desde aí).
- `supercarros.js`: o mesmo, para os supercarros do stand. `dois: 1` são os de dois lugares com o motor ao meio, que se vê pelo vidro de trás; `motor` é a cor das tampas dele. Um risco de luz dentro de um farol tem de ser posto antes de `farol(...)`, porque o farol tira a chapa.
- `matriculas.js`: 60 matrículas inventadas mais as dos carros com dono. O número da matrícula vai nos dois bits mais baixos de cada cor do carro, por isso é igual para todos os jogadores sem mudar o que vai pela rede.
- `motor.js`: o som. Cada modelo tem cavalos, cilindros, gasolina ou gasóleo, turbo, rotações e mudanças. Ouve-se o carro em que se vai e os dois mais perto.
- `vehicles.js`: tabela `TYPES` (os nomes internos antigos ficaram, por causa das gravações: `sardinha` é o Clio, `falcao` o M3, e assim por diante). `tr`: tração.

## Modelos
Renault 4L, Clio II, Scénic II, Trafic, trator 551; Opel Corsa D, Astra G Caravan, Campo; Audi A4 B7, S3, R8; BMW 320d E46, M3 E46, X5 E53, 118d E87, 320d da GNR; Mercedes 250 D (táxi), Classe E W211, Classe A W176; Fiat Panda Multijet. As motas estão mais abaixo.

## Supercarros (0.37)
Pedido do Rafael: "Tambem quero buggati a venda no stand e ser muito caro", "lambo,ferrari,etc muitos carros". Bugatti Chiron (500 000 €), Ferrari F40 (240 000), Lamborghini Aventador (150 000), McLaren 720S (120 000), Ferrari 488 GTB (95 000), Lamborghini Urus (78 000), Porsche 911 Carrera S (48 000) e Nissan GT-R (38 000). Os preços são dinheiro do jogo, inventados. Só existem no stand e na garagem de quem os comprar: não andam no trânsito. Sete em fila junto à estrada (`fora` em `mirandacar.js`) e o Bugatti na plataforma que roda.
Todos ficam mais lentos do que o 118d e o Panda, a pedido do Rafael.
As marcas são registadas: servem para um jogo grátis entre amigos, mas teriam de sair se algum dia fosse vendido.

## A lista de 48 (desde a 0.39)
Pedido do Rafael: uma lista de 48 carros com preços; os repetidos ficam como estão e os preços ajustam-se à economia do jogo. `utilitarios.js` tem os pequenos, `familiares.js` os familiares (Classe C W204, Passat B7, Série 5 F10, A6 C7, Golf 7 GTI, Focus ST, Octavia RS).
- Preços (`PRECOS` em garagem.js): até 4500 € são os da lista; daí para cima 4500 · (preço / 4500)^0,745, arredondado. Um trabalho rende 50 a 80 €, à volta de 2500 € por hora: com os preços da lista, um M4 eram 26 horas e o Chiron 1000. A ordem da lista mantém-se.
- O stand deixou de estar por marcas: Pequenos, Familiares, Desportivos, Jipes, Supercarros e Motas (`CATEGORIAS` em stand.js).
- `larg`: quanto o interior é mais estreito do que o carro, para os que têm guarda-lamas de fora (2CV). `pala()` faz esses guarda-lamas.
- Construir os modelos passou a levar metade do tempo (listas de faces por vista em `recorta` e chaves numéricas em `fecha`).

## Motas e trotinetes (0.40)
Pedido do Rafael: "motas da realidade tb e tira as que estao. e mete trotinetes eletricas na rua tipo na avenida". `motas.js` substitui o antigo `mota.js`.
- Famel XF-17 (nome interno `zorra`), Yamaha DT 125 R (`zorra125`), Vespa PX 125, Honda PCX 125, Yamaha MT-07, BMW R 1250 GS, Yamaha YZF-R1 e Ducati Panigale V4. Os dois nomes antigos ficaram por causa das gravações. Todas à venda no stand, e as mais correntes também andam e estão paradas pela vila.
- Cada uma tem as medidas de fábrica em `MOTAS`: `r` rodas, `z` eixos, `cab` pescoço da direção, `punho` mãos, `poiso` pés, `lean` quanto se deita para a frente, `larg` pernas mais abertas, `pe: 1` conduz-se em pé. A pose de quem vai em cima sai destes números (`actors.js`, 'ride').
- `corpo` faz peças cheias por secções, com `corte` para duas cores; `folha` faz chapas finas; `pousa` e `faixa` põem luzes na curva da frente.
- As matrículas das motas são de duas linhas (`pintaMota` em matriculas.js).
- Trotinetes: `trotinetes.js` põe grupos de três ou quatro no passeio em 13 sítios, a maior parte na Avenida Calouste Gulbenkian. Dão 25 km/h, não custam nada e ninguém leva a mal. Não contam para o limite de carros parados. Marca e cor inventadas.

## Casita
O BMW 118d cinzento, com a risca vermelha por baixo da grelha, e o Fiat Panda preto atrás dele estão à porta. Quando alguém leva um, passados 5 minutos aparece lá outro igual, mesmo com o primeiro ainda na rua (`cada: 300` em game.js; nas salas online o lugar fica vazio para todos durante esse tempo). São os dois mais rápidos do jogo, por esta ordem: ao mexer em `max` e `acc`, correr `carros.js` e ver a primeira linha. As matrículas deles são inventadas, a pedido do Rafael; não pôr as verdadeiras.

## Testes (ferramentas/testes)
- `carros.js`: velocidades, percentagem de matrículas, entrar e guiar os dois da casita, portas, malas, tiros nos vidros e pneus de todos os modelos.
- `cada.js`: o 118d e o Panda voltam ao lugar 5 minutos depois.
- `corrida.js`: a missão da volta à vila até ao fim. `duocar.mjs`: fluidez contra a versão do site (precisa de `game/v2`). `sons.mjs` e `sons.py`: grava cada motor e mede-o.
- `folha.sh "tipo:cor tipo:cor"`: folha com cada carro em várias vistas. Precisa de `oficina.html` copiado para `game/_oficina.html`; apagar antes de enviar.

## Desportivos (0.42)
`desportivos.js`: Skyline R34, Supra MK4, 350Z, RX-7, Lancer Evo IX, Impreza WRX STI, M4 e Mustang GT, à venda no stand (não andam no trânsito nem estacionados, para o preço valer a pena). Tudo pelas medidas de fábrica, emblemas à mão.
- `asa(c, d, y, l, p, {pe, base, lat, cor})`: asa traseira em cima de dois pés; se `pe` ficar para fora de `tampa[0]` a asa não sobe com a mala (Supra).
- Os copos dos faróis (`farol`, lista O) têm de ficar com x abaixo de cerca de .80: mais para o canto furam o vidro e veem-se de lado.
- Painéis de lado a lado que passam por x = 0 fazem-se com `cola`, não com `farol` (a reentrância abre uma linha ao meio), e com contorno convexo. Luzes por cima com `n: 3`; dizer a posição da luz em `c.m.luz.t`.

## Jipes (0.43)
`jipes.js`: G63, X6 E71, Range Rover Sport L494, Cayenne 958, Wrangler JK de duas portas e Land Cruiser J150, só à venda no stand.
- Helpers: `suplente(c, y, r, {capa})` roda na porta de trás (sobe com a tampa se ficar toda acima de `tampa[1]`), `cavas(c, l, cor)` rebordo das cavas, `caixas(c, lista)` peças soltas aos pares (dobradiças, estribos, para-choques).
- Wrangler: a caixa é mais estreita do que as rodas (`planta` .81, `larg` para o interior) e os guarda-lamas são `pala` de `utilitarios.js`; `chapaFora` põe as matrículas nos para-choques.
- `corTeto` pinta toda a cabine por cima da cintura (Range Rover). Para pintar só uma parte: `cola` com `g: ['teto' | 'gl']` ou vista `pt`.
- As paredes de dentro das cavas das rodas param agora na altura da carroçaria (`baixo`): antes viam-se penduradas por baixo dos carros altos.

## Últimos supercarros e lista completa (0.44)
`supercarros2.js`: Huracán, 458 Italia, SF90 e Veyron (duas cores: o meio do capô, a cabine e a tampa do motor são sempre pretos). Com estes ficam feitos os 48 veículos da lista do Rafael.
- São 60 modelos de carro. Cada um só se desenha quando é preciso pela primeira vez: as medidas de `TYPES[k]` (`w`, `cab`, `porta`...) e a malha são propriedades que se fazem ao ler (`tardio` em `vehicles.js`). Os que andam no trânsito e estacionados fazem-se logo à abertura (`garage.aquece`), os outros quando aparecem, no máximo dois por imagem. Não ler medidas de todos os tipos num ciclo sem necessidade: isso desenha-os todos.
- `el` em `motor.js` é só para motores mesmo elétricos (quase sem som): um híbrido não o leva.
- `nome()` chega a palavra um nada para o lado se uma letra calhar em cima do meio do carro, onde seria cortada.

