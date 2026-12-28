// tira o mapa do jogo a correr (já com as zonas feitas à mão), para o tapa.py e o fendas.py
fs.writeFileSync('/tmp/T_run.json', await p.evaluate(() => JSON.stringify(G.w.T)));
