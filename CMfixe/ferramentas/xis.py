import json,math,sys
T=json.load(open(sys.argv[1])); G=T['gw']
pts=lambda g:[(g[k]/10,g[k+1]/10) for k in range(1,len(g)-1,2)]
S=[]
for i,g in enumerate(G):
    P=pts(g)
    for a in range(len(P)-1): S.append((*P[a],*P[a+1],i,a))
def dseg(x,z,p,q,r,t):
    L=(r-p)**2+(t-q)**2 or 1e-9; u=max(0,min(1,((x-p)*(r-p)+(z-q)*(t-q))/L)); return math.hypot(x-p-(r-p)*u,z-q-(t-q)*u)
B=[]
for i,b in enumerate(T['b']):
    r=b[4]; q=[(r[k]/10,r[k+1]/10) for k in range(0,len(r)-1,2)]
    for a in range(len(q)): B.append((*q[a],*q[(a+1)%len(q)],'casa%d'%i))
W=[]
for i,w in enumerate(T['walls']):
    if w[0]==6: continue
    p=pts(w)
    for a in range(len(p)-1): W.append((*p[a],*p[a+1],'w%d/%d'%(i,w[0])))
Q=[(*[v/10 for v in g[2:6]],'gate%d/c%d'%(i,g[0]//20-1)) for i,g in enumerate(T['gates'])]
def lig(x,z,fora):
    o=[]
    for s in B+W+Q:
        if abs(s[0]-x)+abs(s[1]-z)<200 and dseg(x,z,*s[:4])<.4: o.append(s[4])
    for s in S:
        if s[4] not in fora and abs(s[0]-x)+abs(s[1]-z)<200 and dseg(x,z,*s[:4])<.4: o.append('gw%d/%d'%(s[4],G[s[4]][0]%20))
    return sorted(set(o))
n=0
for a in range(len(S)):
    for b in range(a+1,len(S)):
        p,q=S[a],S[b]
        if p[4]==q[4] or abs(p[0]-q[0])+abs(p[1]-q[1])>120: continue
        d=(p[2]-p[0])*(q[3]-q[1])-(p[3]-p[1])*(q[2]-q[0])
        if abs(d)<1e-6: continue
        t=((q[0]-p[0])*(q[3]-q[1])-(q[1]-p[1])*(q[2]-q[0]))/d;u=((q[0]-p[0])*(p[3]-p[1])-(q[1]-p[1])*(p[2]-p[0]))/d
        if not(0<t<1 and 0<u<1): continue
        X=(p[0]+t*(p[2]-p[0]),p[1]+t*(p[3]-p[1])); lp=math.hypot(p[2]-p[0],p[3]-p[1]); lq=math.hypot(q[2]-q[0],q[3]-q[1])
        if max(min(t,1-t)*lp,min(u,1-u)*lq)<.12: continue
        n+=1; print('#%d'%n,'%.1f,%.1f'%X)
        for s in (p,q):
            i=s[4]; P=pts(G[i]); f={p[4],q[4]}
            print('   gw%d/%d casa %d  %s -> %s | %s'%(i,G[i][0]%20,G[i][0]//20-1,P,lig(*P[0],f),lig(*P[-1],f)))
