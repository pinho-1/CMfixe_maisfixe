# Farmácia Campo Maior (0.73)

- `game/js/farmacia.js`: o prédio 1803 por fora, pelas fotografias (Street View, outubro de 2024). O patamar fica 80 cm acima do passeio; medidas em `FARM`. Os muros ficaram meio metro mais recuados do que na realidade, para sobrar passeio aos peões. Emblema e marcas não foram copiados.
- `game/js/farmacia_dentro.js`: interior inventado, com portas de correr automáticas. As embalagens são desenhadas numa folha só (`papeis`), sem marcas verdadeiras.
- Ao balcão vendem-se analgésicos (6 €), pensos (10 €) e Compensam (3 €). Preços em `PRECO`, em `inventario.js`.

Analgésicos: +50 de vida, um de 30 em 30 segundos (`ESPERA` e `usa` em `inventario.js`). A contagem vê-se no inventário e fica gravada (campo `an`), por isso sair e voltar a entrar não a apaga. Vale também para os que se compram no largo.
