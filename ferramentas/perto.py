import json,math,sys
from shapely.geometry import Polygon, Point, box, LineString
d=json.load(open('/home/user/game/data/town.json'))
def anel(v):
    x=y=0;P=[]
    for j in range(0,len(v)-1,2): x+=v[j];y+=v[j+1];P.append((round(x/20-1400,1),round(y/20-1600,1)))
    return P
def perto(b):
    R=box(*b)
    for i,a in enumerate(d['areas']):
        A=[anel(r) for r in a[1:]] if isinstance(a[1],list) else [anel(a[1:])]
        if len(A[0])<3: continue
        p=Polygon(A[0]).buffer(0)
        if p.intersects(R) and p.area<60000: print('area',i,'k',a[0],round(p.area),A[0][:10])
    for i,w in enumerate(d['walls']):
        P=[(w[k]/10,w[k+1]/10) for k in range(1,len(w)-1,2)]
        if len(P)>1 and LineString(P).intersects(R): print('muro',i,'t',w[0],P)
    for i,b in enumerate(d['b']):
        r=b[4];P=[(r[k]/10,r[k+1]/10) for k in range(0,len(r)-1,2)]
        p=Polygon(P).buffer(0)
        if p.intersects(R): print('casa',i,b[:4],round(p.area),P[:8])
    for t in d['trees']:
        if R.contains(Point(t[0]/10,t[1]/10)): print('arv',t)
    for i,r in enumerate(d['roads']):
        P=[(r[7][k]/10,r[7][k+1]/10) for k in range(0,len(r[7])-1,2)]
        if len(P)>1 and LineString(P).intersects(R): print('rua',i,d['names'][r[5]] if r[5]>=0 else '-',r[2:5],r[8:12],P[:6])
for a in sys.argv[1:]: print('==',a); perto([float(t) for t in a.split(',')])
