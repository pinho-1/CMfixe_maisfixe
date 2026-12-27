#!/bin/bash
# casas.sh saida.jpg ids [colunas]
cd /home/user/scripts; o=$(basename $1 .jpg); rm -f /tmp/${o}_[0-9]*.jpg; cat pre.js h1.js > /tmp/_$o.js; O=${o}_ IDS="$2" VP=${VP:-760x470} timeout 170 node play.mjs /tmp/_$o.js 2>&1 | tail -20; f=$(ls -v /tmp/${o}_*.jpg); python3 sheet.py $1 ${3:-2} $f
