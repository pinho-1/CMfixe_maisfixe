import json,math,sys,collections
T=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/home/user/game/data/town.json')); C=10
pts=lambda g:[(g[k]/10,g[k+1]/10) for k in range(1,len(g)-1,2)]
D={}
for i,g in enumerate(T['gw']):
    if g[0]%20==14 and '-t' not in sys.argv: continue
    p=pts(g)
    for a in range(len(p)-1):
        s=(*p[a],*p[a+1],i)
        if math.dist(p[a],p[a+1])<.3: continue
        for x in range(int((min(s[0],s[2])-3)//C),int((max(s[0],s[2])+3)//C)+1):
            for y in range(int((min(s[1],s[3])-3)//C),int((max(s[1],s[3])+3)//C)+1): D.setdefault((x,y),[]).append(s)
def par(x,z,dx,dz):
    b=None
    for p,q,r,t,i in D.get((int(x//C),int(z//C)),()):
        L=math.hypot(r-p,t-q); ux,uz=(r-p)/L,(t-q)/L
        if abs(ux*dz-uz*dx)>.25: continue
        k=(x-p)*ux+(z-q)*uz
        if k<-.3 or k>L+.3: continue
        d=abs((x-p)*uz-(z-q)*ux)
        if d<2.4 and (b is None or d<b[0]): b=(d,i)
    return b
o=[];tot=0
for i,w in enumerate(T['walls']):
    if w[0] in (6,): continue
    p=pts(w); n=m=0; ds=[]; g=collections.Counter(); at=None
    for a in range(len(p)-1):
        L=math.dist(p[a],p[a+1]); k=max(1,round(L)); 
        for j in range(k):
            t=(j+.5)/k; x,z=p[a][0]+(p[a+1][0]-p[a][0])*t,p[a][1]+(p[a+1][1]-p[a][1])*t; n+=L/k
            b=par(x,z,(p[a+1][0]-p[a][0])/(L or 1),(p[a+1][1]-p[a][1])/(L or 1))
            if b: m+=L/k; ds.append(b[0]); g[b[1]]+=1; at=at or (round(x),round(z))
    if m>1.5: o.append((round(m,1),round(n,1),i,w[0],round(sum(ds)/len(ds),2),at,[(k,T['gw'][k][0]//20-1,T['gw'][k][0]%20) for k in g])); tot+=m
o.sort(key=lambda t:-t[0]); print(len(o),'muros do mapa com troços duplicados',round(tot),'m'); [print(t) for t in o]
