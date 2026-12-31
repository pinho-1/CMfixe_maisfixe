# Mobilária e compra de casas

- `game/js/mobilaria.js`: o prédio 1729 da Rua 25 de Abril por fora (cabeleireiro, informática, porta de vidro, Mobilária e Informeeting em cima), pela fotografia e pelo Street View de outubro de 2024. Medidas dos vãos em `MOB`. Os emblemas das marcas não foram copiados.
- `game/js/mobilaria_dentro.js`: interior inventado (classe `Mobilaria`, igual às outras lojas onde se entra a pé). A primeira secretária vende, a segunda trata das casas que já são nossas.
- `game/js/lares.js`: lista das casas, regras e preços. Para juntar uma casa: uma linha em `LARES`, o interior próprio e a imagem na folha `game/fotos/lares.jpg` (4 x 4, 384 x 240 cada).
- `game/js/mercado.js` e `game/css/mercado.css`: o painel.

- `game/js/quartel_casa.js`: a única casa à venda por agora, o quarto vão do quartel da Rua do Castelo (`CASA` em `quartel.js`). Quarto pequeno com uma cama (dormir e guardar) e um armário de 20 lugares (campo `ar` da gravação, no painel de `mala.js`). A porta só abre a quem tem a chave. O relevo tem um buraco por baixo (`COVA` em `mats.js`).

A casa custa 7500 € e a Mobilária recompra por 80 %, com o armário vazio. As outras fichas da loja são de casas já vendidas, só para compor.
Nunca se escreve o número da porta.

Por fazer: a chave está na gravação de cada jogador (`lr`), por isso vários jogadores podem comprar a mesma casa e cada um vê o seu armário. Para haver um só dono, o servidor tem de guardar contas, dinheiro e casas em `/dados`. A porta aberta ainda não se vê nos outros jogadores.
