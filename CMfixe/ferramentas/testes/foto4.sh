# foto4.sh nome colunas "grupo1" "grupo2" ... : cada grupo em paralelo, espera por todos
cd /home/user/scripts; . ./srv.sh; n=$1; k=$2; shift 2; i=0; for g in "$@"; do i=$((i+1)); rm -f /tmp/f/$n$i.jpg; (timeout 110 bash ./sv.sh /tmp/f/$n$i.jpg "$g" $k > /tmp/f/$n$i.log 2>&1) & P="$P $!"; done; wait $P; ls /tmp/f/$n*.jpg; grep -il "error" /tmp/f/$n*.log
