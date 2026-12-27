#!/usr/bin/env python3
# muros e grades que atravessam o passeio ou entram na estrada: cruza.py [margem ao lancil]
import json,sys
from shapely.geometry import LineString
from shapely.ops import unary_union
from shapely.strtree import STRtree
M=float(sys.argv[1]) if len(sys.argv)>1 else .5
d=json.load(open('/home/user/game/data/town.json'));N=d['names'];C=[];NM=[]
for i,r in enumerate(d['roads']):
    if r[2] in ('footway','path','steps','track','pedestrian'): continue
    P=[(r[7][k]/10,r[7][k+1]/10) for k in range(0,len(r[7])-1,2)]
    if len(P)>1: C.append(LineString(P).buffer(r[3]/20+(min(M,r[4]/10-.3) if r[4]>=8 else -.1),cap_style=2)); NM.append((N[r[5]] if r[5]>=0 else '-')+' i%d'%i)
t=STRtree(C);o=[]
def ve(nome,i,ty,P):
    if len(P)<2: return
    l=LineString(P)
    for j in t.query(l):
        q=l.intersection(C[j])
        if q.length>.3: c=q.centroid; o.append((round(q.length,1),nome,i,ty,round(c.x,1),round(c.y,1),NM[j]))
for i,w in enumerate(d['walls']):
    if w[0]!=6: ve('muro',i,w[0],[(w[k]/10,w[k+1]/10) for k in range(1,len(w)-1,2)])
for i,w in enumerate(d['gw']): ve('gw',i,w[0]%20,[(w[k]/10,w[k+1]/10) for k in range(1,len(w)-1,2)])
for i,g in enumerate(d['gates']): ve('portao',i,g[0],[(g[2]/10,g[3]/10),(g[4]/10,g[5]/10)])
o.sort(key=lambda t:-t[0]);print(len(o));print(*o,sep='\n')
