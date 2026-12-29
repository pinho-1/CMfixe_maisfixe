# Santuário da Senhora da Enxara (29/12/2026)
Visto nas três fotografias do Ivan, numa vista a 360 graus de maio de 2021, nas fotografias dos visitantes e na vista de cima do Google Maps. Nada foi copiado: nem imagens nem texturas. O traçado da estrada é do OpenStreetMap e o relevo é o SRTM.

## Distância
- Da Rua Major Talaya ao santuário são 9626 m de estrada; no jogo são 6064 m, menos 37 % (pedido do Ivan). A vila já está à escala verdadeira, por isso é a estrada cá fora que encolhe (para 49 %), com o mesmo feitio. Ponte, parque e santuário estão à escala 1:1. Para mudar: ESCALA em `ferramentas/enxara.py`, e correr `python3 ferramentas/enxara.py`.
- `leste.js` tem o terreno, a estrada, o rio e o arvoredo; `enxara.js` tem o santuário. O campo de Caia continua em `caia.js`, que chama o de nascente por `C.leste`.

## O que se viu
- Ermida branca com barra azul, alpendre de três arcos (mais um de cada lado), brasão ao meio, óculo, janela do coro com grade branca, empena recortada com cruz, duas imagens, sino à esquerda e pináculo à direita sobre mísulas de telha. Oratório azul encostado à esquerda, portão de ferro em arco à direita.
- Por dentro: nave branca com abóbada e frisos azul-claros, chão de tijoleira, bancos corridos de madeira, altares laterais em arco, retábulo branco com colunas de mármore cinzento e a imagem num nicho escuro.
- Casa do santuário com o nome na empena, janelas com moldura azul e portadas castanhas, chaminé branca larga.
- Largo de calçada com bancos de ripas, candeeiros de ferro, abrunheiro de folha roxa, cruzeiro preto e branco sobre degraus brancos, rampa amarela com quatro pilaretes.
- Praça redonda a sul da ermida, com arena de terra, trincheira, bancadas e muro alto com um azulejo hexagonal.
- Estacionamento de alcatrão velho, placa redonda com candeeiro de dois braços, muro caiado com banco corrido, monumento de pedra em forma de sino na ponta, murete baixo em curva com plátanos.
- Pérgola (azul nas fotografias recentes, branca em 2021) com Cristo de braços abertos, dois quadros pretos, guardas de tijolo e escada para o parque.
- Parque de plátanos sobre terra, entre o muro e o rio, com freixos, choupos, amieiros, salgueiros e loendros (contorno marcado pelo Ivan); atrás da ermida, o parque de campismo com árvores em linhas (indicação do Ivan), que leva rede a toda a volta e entrada ao pé da praça redonda, virada a poente; Monte da Enxara a norte.
- Ponte baixa de betão com marcos de pedra dos dois lados e vegetação até à beira.
- N 373: linhas brancas, sebes do lado poente, azinheiras e vedações de rede; olival dos dois lados na CM 1109.

## Roulotte dos cachorros (fotografia do Ivan, 29/12/2026)
- Mega dos Cachorros, na ponta do triângulo de alcatrão, com duas mesas corridas e quatro bancos de madeira. Come-se lá (E). As letras são as do jogo; o emblema redondo do telhado não foi copiado, há uma tabuleta simples com o nome.
- O parque de campismo não tem rede do lado do santuário: fecham-no as paredes da ermida e da praça (indicação do Ivan).

## Barraca das farturas (fotografia do Ivan, 29/12/2026)
- Farturas Galhetas, encostada ao muro do banco corrido, entre a pérgola e o monumento. Letras do jogo e espirais desenhadas por nós; os painéis de dentro são simplificados.

## Parque de campismo (indicações do Ivan, 29/12/2026)
- Alargado 15 m para nordeste. Segundo portão, virado para o lado da quinta, com um caminho de terra batida por trás da ermida e rente à casa até ao estacionamento; o murete em curva acaba antes da casa para se passar.
- Um caminho por dentro liga os dois portões. As tendas (14, de quatro feitios) e os candeeiros estão em TENDAS e POSTES, em `enxara.js`; os sítios são escolhidos por nós.

## Alturas (pedido do Ivan, 29/12/2026)
- O largo da ermida fica 5,5 m acima do parque. Segura-o um muro alto, que continua pela rua até acabar em talude; a estrada sobe da ponte até ao estacionamento, e o triângulo entre os dois e o parque é de alcatrão.
- À volta do muro o relevo tem células de 1,56 m e duas alturas (`muro` em `enxara.json`, `M` em `leste.js`). Para mudar o desnível: LARGO e PARQUE em `ferramentas/enxara.py`.

## Rio Xévora (melhorado a 29/12/2026)
- Num quadrado de 400 m à volta da ponte o leito tem células de 1,56 m, com margens irregulares, areais e barrancos (`beira` e `leito_fino` em `ferramentas/enxara.py`). Mais longe é uma fita simples.
- A água (`aguaMat(1)` em `caia.js`) corre, vê-se o fundo na beira e reflete árvores calculadas a partir da distância à margem: não são as árvores verdadeiras, para não custar um segundo desenho da cena. Caniço, tábua e pedras em `beiraRio`, em `leste.js`.

## O que não se conseguiu ver
- O chão do parque por baixo das árvores: não há mesas, grelhadores nem outro mobiliário no jogo, porque não se confirmou que existam.
- A vedação do parque de campismo e o portão foram pedidos pelo Ivan: o tipo de rede e os pilares são à escolha, não copiados.
- As traseiras da ermida, a divisão das bancadas e a cor dos armazéns da quinta são aproximadas. Ouguela não está feita.
