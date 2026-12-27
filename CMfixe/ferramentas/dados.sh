# Dados da vila: do mapa às casas. uso: bash dados.sh [rapido]  (rapido: só volta a ler as notas das casas)
cd /home/user/scripts; D=/home/user/game/data/town.json
if [ "$1" != rapido ]; then python3 build2.py > /tmp/b.log 2>&1 || { tail -5 /tmp/b.log; exit 1; }; python3 fix.py $D && python3 fecha.py $D && python3 aparas.py $D && python3 fecha.py $D && cp $D /tmp/town_pre.json; else cp /tmp/town_pre.json $D; fi
python3 vis.py $D
