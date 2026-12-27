#!/bin/bash
# sv.sh saida.jpg "x,z,rumo[,inclinação[,altura[,fov]]];..." [colunas]
cd /home/user/scripts; o=$(basename $1 .jpg); cat pre.js sv1.js > /tmp/_$o.js; O=${o}_ V="$2" VP=${VP:-900x600} timeout 170 node play.mjs /tmp/_$o.js 2>&1 | tail -20; n=$(echo $2 | tr ';' '\n' | wc -l); f=""; for i in $(seq 0 $((n-1))); do f="$f /tmp/${o}_$i.jpg"; done; python3 sheet.py $1 ${3:-2} $f
