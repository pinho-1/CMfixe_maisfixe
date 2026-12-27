# lote.sh a b c : corre testes em paralelo e mostra o fim de cada um
cd /home/user/scripts; . ./srv.sh; for t in "$@"; do rm -f /tmp/r_$t.txt; done
for t in "$@"; do (if grep -q "begin(" $t.js || [ "$t" = c4 ] || [ "$t" = c8 ] || [ "$t" = n1 ] || [ "$t" = t1 ] || [ "$t" = t5 ] || [[ "$t" =~ ^[ab][0-9] ]] || [ "$t" = c1 ]; then timeout 112 node play.mjs $t.js; else timeout 112 node play.mjs <(cat pre.js $t.js); fi > /tmp/r_$t.txt 2>&1; echo "exit $?" >> /tmp/r_$t.txt) & done
n=$#; for i in $(seq 1 57); do sleep 2; k=0; for t in "$@"; do grep -q "^exit" /tmp/r_$t.txt 2>/dev/null && k=$((k+1)); done; [ $k = $n ] && break; done
for t in "$@"; do echo "== $t"; tail -4 /tmp/r_$t.txt | cut -c1-400; done
