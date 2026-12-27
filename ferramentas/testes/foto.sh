# foto.sh nome "grupo1" "grupo2" ... : cada grupo em paralelo, espera por todos
cd /home/user/scripts; . ./srv.sh; n=$1; shift; i=0; for g in "$@"; do i=$((i+1)); rm -f /tmp/f/$n$i.jpg; c=$(echo "$g" | tr ';' '\n' | wc -l); (timeout 110 bash ./sv.sh /tmp/f/$n$i.jpg "$g" $c > /tmp/f/$n$i.log 2>&1) & P="$P $!"; done; wait $P; ls /tmp/f/$n*.jpg; grep -il "error" /tmp/f/$n*.log
