# uso: . srv.sh  -> liga o servidor de testes só enquanto este comando corre
python3 -m http.server 8099 -d /home/user/game >/dev/null 2>&1 & SRV=$!; trap 'kill $SRV 2>/dev/null' EXIT; for i in 1 2 3 4 5 6 7 8 9 10; do (echo > /dev/tcp/127.0.0.1/8099) 2>/dev/null && break; sleep .2; done
