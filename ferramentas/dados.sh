# Dados da vila: do mapa às casas. uso: bash dados.sh [rapido]  (rapido: só volta a ler as notas das casas)
cd /home/user/scripts; D=/home/user/game/data/town.json
python3 -c "import json;json.dump(json.load(open('$D')).get('tapa',[]),open('/tmp/tapa.json','w'))"
if [ "$1" != rapido ]; then python3 build2.py > /tmp/b.log 2>&1 || { tail -5 /tmp/b.log; exit 1; }; python3 relevo.py $D && python3 fix.py $D && python3 fecha.py $D && python3 aparas.py $D && python3 fecha.py $D && cp $D /tmp/town_pre.json; else cp /tmp/town_pre.json $D; fi
python3 vis.py $D
# comércios de hoje, por cima da lista antiga. A lista dos muros entre casas (T.tapa) guarda-se da versão anterior: para a refazer ver tapa.py
python3 lojas_hoje.py; [ -s /tmp/tapa.json ] && python3 -c "import json;p='$D';T=json.load(open(p));T['tapa']=json.load(open('/tmp/tapa.json'));json.dump(T,open(p,'w'),separators=(',',':'),ensure_ascii=False)"
# inclinação das ruas com dois relevos de satélite (T.ladeiras). O relevo vem do caia.py: `mkdir -p /tmp/dam; cd /tmp/dam; python3 .../caia.py`, que também faz os dados da barragem
if [ -d /tmp/dam ]; then python3 ladeiras.py $D /tmp/dam; else echo 'falta /tmp/dam: correr caia.py e depois ladeiras.py, senão as ruas ficam com o relevo antigo'; fi
