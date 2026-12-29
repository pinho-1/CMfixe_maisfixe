# folha.sh "tipo:cor ..." : cada carro em 3 vistas, todos numa folha
cd /home/user/scripts; . ./srv.sh; V=${V:-"33,10,6.6;147,10,6.6;90,2,7.4,0,.75,0;0,6,5.4;180,6,5.4;-28,28,6.8"}; P=""; for t in $1; do k=${t%%:*}; c=${t##*:}; (timeout 90 node ofi.mjs /tmp/f/_%.png $k "$c" "$V" ${C:-6} ${S:-2100x260} > /tmp/f/_$k.log 2>&1) & P="$P $!"; done; wait $P; L=""; for t in $1; do k=${t%%:*}; cat /tmp/f/_$k.log; L="$L /tmp/f/_$k.png"; done; python3 -c "
import sys
from PIL import Image
I=[Image.open(f).convert('RGB') for f in sys.argv[1:]]; o=Image.new('RGB',(I[0].width,sum(i.height for i in I))); y=0
for i in I: o.paste(i,(0,y)); y+=i.height
o.save('/tmp/f/c.jpg',quality=90)" $L
