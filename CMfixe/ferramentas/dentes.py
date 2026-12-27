# bordos de passeio em dente de serra
import json,math,sys
T=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/home/user/game/data/town.json')); x0,z0=-1400,-1600
q=T.get('q',20)
def dec(r):
    x=z=0;o=[]
    for i in range(0,len(r),2): x+=r[i]; z+=r[i+1]; o.append((x/q+x0,z/q+z0))
    return o
S=[]
P=T['pav']; print(type(P),len(P)); 
def aneis(p):
    if isinstance(p,(list,tuple)) and p and isinstance(p[0],(list,tuple)):
        for a in p: yield from aneis(a)
    elif isinstance(p,(list,tuple)) and len(p)>=6 and all(isinstance(v,(int,float)) for v in p): yield p
for i,p in enumerate(P):
    for r in p[2:]:
        c=dec(r); n=len(c)
        if n<6: continue
        t=[]
        for k in range(n):
            a,b,d=c[k-1],c[k],c[(k+1)%n]; l1=math.dist(a,b); l2=math.dist(b,d)
            if l1<.05 or l2<.05: t.append((0,l1,l2)); continue
            s=math.degrees(math.atan2((b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0]),(b[0]-a[0])*(d[0]-b[0])+(b[1]-a[1])*(d[1]-b[1]))); t.append((s,l1,l2))
        for k in range(n):
            w=[t[(k+j)%n] for j in range(5)]
            if sum(1 for s,l1,l2 in w if abs(s)>32 and l1<2.4)>=4 and any(s>32 for s,_,_ in w) and any(s<-32 for s,_,_ in w): S.append((round(c[k][0]),round(c[k][1]),i))
G=[]
for x,z,i in S:
    for g in G:
        if math.hypot(g[0]-x,g[1]-z)<14: g[2]+=1; break
    else: G.append([x,z,1,i])
G.sort(key=lambda g:-g[2]); print(len(S),'vértices em',len(G),'sítios'); print(G[:60])
