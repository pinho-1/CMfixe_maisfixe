import pickle, json, shapely, numpy as np
from shapely import wkb, STRtree
from shapely.geometry import Polygon
from shapely.affinity import translate
R=pickle.load(open('/home/user/data/gba.pkl','rb')); T=json.load(open('/home/user/data/town_v2.json')); hero={v:k for k,v in T['hero'].items()}
P=[]; 
for r in R:
    g=wkb.loads(r['geometry']); g=shapely.transform(g,lambda a: np.c_[(a[:,0]+7.0695)*86498,-(a[:,1]-39.0128)*110990]); P.append(g if g.is_valid else g.buffer(0))
tr=STRtree(P); out={}
for i,b in enumerate(T['b']):
    c=b[4]; q=Polygon([(c[k]/10,c[k+1]/10) for k in range(0,len(c),2)]).buffer(0)
    if q.area<9: continue
    w=0;s=0
    for j in tr.query(q):
        a=P[j].intersection(q).area
        if a>.15*min(q.area,P[j].area): s+=a*R[j]['height']; w+=a
    if w: out[i]=(s/w,q.area)
json.dump({i:round(v[0],1) for i,v in out.items()},open('/home/user/data/gbah.json','w'))
print(len(out),'de',len(T['b']))
for n,i in (('B amarelo (14.7)',3052),('nº7 emigrante (7)',3046),('A (10.5)',3001)): print(n,out.get(i))
for k,i in T['hero'].items(): print(k,i,out.get(i) and tuple(round(x,1) for x in out[i]), 'jogo',T['b'][i][1]/10)
x=sorted(out.items(),key=lambda t:-t[1][0])[:45]
for i,(h,a) in x:
    c=T['b'][i][4]; print(i,round(h,1),round(a),'x',round(np.mean(c[::2])/10),'z',round(np.mean(c[1::2])/10),hero.get(i,''))
