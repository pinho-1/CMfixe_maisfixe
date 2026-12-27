# python3 mapa.py lat lon saida.jpg [zoom] : o mapa do jogo à escala do ecrã do Maps, para comparar a olho
import json,sys,math,collections
from PIL import Image,ImageDraw,ImageFont
T=json.load(open(sys.argv[5] if len(sys.argv)>5 else '/home/user/game/data/town.json')); lat,lon=float(sys.argv[1]),float(sys.argv[2]); z=float(sys.argv[4]) if len(sys.argv)>4 else 18
kx=111320*math.cos(math.radians(39.0128));ky=110990; cx,cz=(lon+7.0695)*kx,-(lat-39.0128)*ky
W,H=1280,853; m=156543.03392*math.cos(math.radians(lat))/2**z*1500/1280; P=lambda x,y:((x-cx)/m+W/2,(y-cz)/m+H/2)
im=Image.new('RGB',(W,H),(236,232,220)); d=ImageDraw.Draw(im); F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',11); F2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',10)
CC=dict(primary=(255,190,90),secondary=(255,215,120),tertiary=(255,240,150),residential=(255,255,255),unclassified=(250,250,235),service=(255,150,60),unknown=(255,60,200),track=(170,110,50),footway=(60,160,60),path=(60,160,60),steps=(40,120,40),pedestrian=(150,200,255))
for bi,b in enumerate(T['b']):
    q=b[4]; p=[P(q[i]/10,q[i+1]/10) for i in range(0,len(q)-1,2)]
    if any(-50<a<W+50 and -50<c<H+50 for a,c in p) and len(p)>2:
        d.polygon(p,fill=(222,170,140) if b[0]!=1 else (200,190,185),outline=(150,95,75))
        if z>=19.5 and len(sys.argv)>6: d.text((sum(a for a,c in p)/len(p)-8,sum(c for a,c in p)/len(p)-5),str(bi),fill=(90,30,0),font=F2)
O=['track','footway','path','steps','pedestrian','service','unknown','residential','unclassified','tertiary','secondary','primary']
R=sorted(enumerate(T['roads']),key=lambda t:O.index(t[1][2]))
for i,r in R:
    q=r[7]; p=[P(q[k]/10,q[k+1]/10) for k in range(0,len(q),2)]; w=max(2,r[3]/10/m); d.line(p,fill=(90,90,90),width=int(w+2),joint='curve')
for i,r in R:
    q=r[7]; p=[P(q[k]/10,q[k+1]/10) for k in range(0,len(q),2)]; w=max(2,r[3]/10/m); d.line(p,fill=CC[r[2]],width=int(w),joint='curve')
DR={'primary','secondary','tertiary','unclassified','residential','service','unknown','track'}; g=collections.defaultdict(int)
for r in T['roads']:
    if r[2] in DR: g[r[0]]+=1; g[r[1]]+=1
for n,v in g.items():
    x,y=P(T['nodes'][n][0]/10,T['nodes'][n][1]/10)
    if v>=3 and -5<x<W+5 and -5<y<H+5: d.ellipse((x-4,y-4,x+4,y+4),fill=(220,0,0))
seen=set()
for i,r in enumerate(T['roads']):
    q=r[7]; k=len(q)//4*2; x,y=P(q[k]/10,q[k+1]/10)
    if 0<x<W and 0<y<H:
        d.text((x+2,y-5),str(i),fill=(0,0,200),font=F2)
        n=T['names'][r[5]] if r[5]>=0 else ''
        if n and (n not in seen): seen.add(n); d.text((x+4,y+5),n.replace('Rua ','R. ').replace('Avenida','Av.'),fill=(0,0,0),font=F)
im.save(sys.argv[3],quality=88)
