# Mobilária e compra de casas

- `game/js/mobilaria.js`: o prédio 1729 da Rua 25 de Abril por fora (cabeleireiro, informática, porta de vidro, Mobilária e Informeeting em cima), pela fotografia e pelo Street View de outubro de 2024. Medidas dos vãos em `MOB`. Os emblemas das marcas não foram copiados.
- `game/js/mobilaria_dentro.js`: interior inventado (classe `Mobilaria`, igual às outras lojas onde se entra a pé). A primeira secretária vende, a segunda trata das casas que já são nossas.
- `game/js/lares.js`: lista das casas, regras e preços. Para juntar uma casa: uma linha em `LARES` e a imagem na folha `game/fotos/lares.jpg` (4 x 4, 384 x 240 cada).
- `game/js/mercado.js` e `game/css/mercado.css`: o painel.

Regras: apartamentos, os que se quiser; moradia ou casa especial, só uma por pessoa. A Mobilária recompra por 80 %. À porta da casa come-se, dorme-se e guarda-se o jogo, como na Casita.
Nunca se escreve o número da porta: são casas verdadeiras, com donos e preços inventados.

Por fazer: os donos estão na gravação de cada jogador (`lr`), por isso dois jogadores podem ter a mesma moradia. Para haver um só dono, o servidor tem de guardar contas, dinheiro e casas em `/dados`. Faltam também os interiores das casas compradas.
