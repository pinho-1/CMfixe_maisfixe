import re
import pyarrow.parquet as pq, numpy as np, gzip, math, json, random, hashlib, sys, warnings
warnings.filterwarnings('ignore')
import shapely
from shapely import from_wkb, STRtree
from shapely.geometry import LineString, Polygon, Point, box, MultiPolygon
import edits
from shapely.ops import unary_union, transform, substring
from shapely.prepared import prep
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0,'/home/user/scripts'); from shops import SHOPS,HERO
D='/home/user/data/'; OUT='/home/user/game/data/'
r=lambda n:pq.read_table(D+n+'.parquet').to_pylist()
nm=lambda x:(x.get('names') or {}).get('primary')
lat0,lon0=39.0128,-7.0695
kx=111320*math.cos(math.radians(lat0));ky=110990
def pj(g): return transform(lambda x,y,z=None:((np.asarray(x)-lon0)*kx,-(np.asarray(y)-lat0)*ky),g)
X0,Z0,SZ=-1400.,-1600.,2800.
W=box(X0+6,Z0+6,X0+SZ-6,Z0+SZ-6)
def polys(g):
    if g.is_empty: return []
    return [g] if g.geom_type=='Polygon' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon']
def lines(g):
    if g.is_empty: return []
    return [g] if g.geom_type in('LineString','LinearRing') else [y for x in getattr(g,'geoms',[]) for y in lines(x)]
rnd=random.Random(7)
hsh=lambda *a:int(hashlib.md5(','.join(map(str,a)).encode()).hexdigest()[:8],16)/2**32
OLD=Polygon([(-355,-60),(-210,-195),(-55,-160),(110,-150),(230,-40),(205,190),(60,290),(-13,405),(-170,440),(-255,255),(-310,150)])
SETT=Polygon([(-360,-60),(-215,-200),(-150,-250),(-40,-330),(110,-345),(255,-450),(420,-590),(660,-700),(960,-850),(985,-750),(700,-545),(560,-440),(520,-200),(500,-60),(420,60),(260,60),(205,190),(60,290),(-13,405),(-170,440),(-255,255),(-310,150)])
FN=box(-720,-650,-150,-215); IND=Polygon([(60,-880),(330,-880),(700,-900),(1000,-960),(980,-1590),(100,-1590)])
LU=r('land_use');INF=r('infrastructure');BLD=r('building');WAT=r('water')
# ---------- edifícios de base
B0=[]
for x in BLD:
    if x['class'] in('roof','carport'): continue
    for p in polys(pj(from_wkb(x['geometry']))):
        if W.contains(p.centroid) and p.area>9: B0.append((x,p.buffer(0)))
bt=STRtree([p for _,p in B0]); bp=[p for _,p in B0]
# ---------- relevo, com recintos planos onde na vila também o são
N=224;CELL=SZ/N
h=np.frombuffer(gzip.open(D+'N39W008.hgt.gz').read(),'>i2').reshape(3601,3601).astype(float)
h=gaussian_filter(h[3300:3601,3000:3601],1.3)
gx,gz=np.meshgrid(X0+np.arange(N+1)*CELL,Z0+np.arange(N+1)*CELL)
lo=lon0+gx/kx; la=lat0-gz/ky
H=map_coordinates(h,[(40-la)*3600-3300,(lo+8)*3600-3000],order=1,mode='nearest')
H=gaussian_filter(H,1.5); base=235
FLAT=[]
for x in LU:
    if x['class']=='pitch':
        g=pj(from_wkb(x['geometry']))
        if g.within(W) and g.area>400: FLAT.append(g.buffer(9 if g.area>3000 else 5))
for x in INF:
    if x['class']=='parking':
        g=pj(from_wkb(x['geometry']))
        if g.geom_type=='Polygon' and g.within(W) and g.area>700 and g.area<5000: FLAT.append(g)
FLAT+=[box(-500,-335,-385,-235),box(-372,-412,-322,-340),box(838,-8,872,46),Polygon([(-597,-516),(-558,-546),(-505,-478),(-553,-440)]),box(192,-862,252,-816),box(98,-775,150,-744)]
pts=shapely.points(gx.ravel(),gz.ravel())
for g in FLAT:
    d=shapely.distance(g,pts).reshape(H.shape); m=d<14
    if not m.any(): continue
    y=H[d<6].mean() if (d<6).any() else H[m].mean()
    k=np.clip(1-(d-7)/22,0,1); H=H*(1-k)+y*k
for z,l in edits.RELEVO.items():
    for x_,y in l.items(): H[round((z-Z0)/CELL),round((x_-X0)/CELL)]=base+y
H=edits.bairro_baixo(H,gx,gz,base); H=edits.infantario(H,gx,gz,base)
print('H',H.min(),H.max(),'flat',len(FLAT))
# ---------- ruas
WD=dict(primary=8,secondary=7.6,tertiary=7,unclassified=6,residential=6,service=4,unknown=4,track=3.2,footway=1.8,path=1.5,steps=2,pedestrian=4)
DR={'primary','secondary','tertiary','unclassified','residential','service','unknown','track'}
AV='Avenida Calouste Gulbenkian'
RN={AV:(10.4,3.9,1),'Avenida dos Combatentes da Grande Guerra':(9.4,3.4,1),'Avenida da Liberdade':(8.4,3.2,1),'Rua do Estádio':(7.4,None,1),'Rua do Brasil':(9.4,1.8,5),
 'Avenida dos Bombeiros Voluntários':(7.6,4.4,0),'Praça Velha':(4.4,3.6,7),'Rua de São João':(None,None,5),'Rua Doutor Tello da Gama':(8.2,2.4,0),'Avenida António Sérgio':(8.4,3,0),'Avenida Humberto Delgado':(8.6,2.6,0),'Praça da República':(6,2.4,1)}
nodes=[];nid={}
def node(c,p):
    if c not in nid: nid[c]=len(nodes); nodes.append([round(p[0]*10),round(p[1]*10)])
    return nid[c]
E_=[];names=[];rg=[]
def clear(l,sd):
    o=[]
    for s in np.arange(2,max(l.length-1.5,2.1),3.5):
        p=l.interpolate(s);q=l.interpolate(min(l.length,s+.5));p0=l.interpolate(max(0,s-.5));dx,dz=q.x-p0.x,q.y-p0.y;L=math.hypot(dx,dz) or 1
        nx,nz=-dz/L*sd,dx/L*sd;ray=LineString([(p.x,p.y),(p.x+nx*22,p.y+nz*22)]);d=22
        for i in bt.query(ray):
            t=ray.intersection(bp[i])
            if not t.is_empty: d=min(d,p.distance(t))
        o.append(d)
    return o
RAW=[]   # linha, classe, nome, sentido, nó a, nó b, atributos à parte
for x in r('segment'):
    if x['subtype']!='road' : continue
    g=pj(from_wkb(x['geometry'])); cl=x['class']
    if not g.intersects(W): continue
    cs=sorted((c['at'],c['connector_id']) for c in x['connectors'])
    if cs[0][0]>0: cs.insert(0,(0,x['id']+'a'))
    if cs[-1][0]<1: cs.append((1,x['id']+'b'))
    ow=0
    for a in x['access_restrictions'] or []:
        w=a.get('when') or {}
        if a['access_type']=='denied' and w.get('heading')=='backward' and not w.get('mode'): ow=1
        if a['access_type']=='denied' and w.get('heading')=='forward' and not w.get('mode'): ow=-1
    c=np.array(g.coords); cum=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; L=cum[-1]
    n=nm(x)
    for (a,ca),(b,cb) in zip(cs,cs[1:]):
        if (b-a)*L<.3: continue
        P=[g.interpolate(a*L).coords[0]]+[tuple(c[i]) for i in range(len(c)) if a*L+.2<cum[i]<b*L-.2]+[g.interpolate(b*L).coords[0]]
        l=LineString(P)
        if not W.contains(l):
            if not W.intersects(l): continue
            q=lines(W.intersection(l)); q=max(q,key=lambda k:k.length)
            if q.length<5: continue
            P2=list(q.coords)
            if Point(P2[0]).distance(Point(P[0]))>.5: ca=x['id']+'c'+str(a)
            if Point(P2[-1]).distance(Point(P[-1]))>.5: cb=x['id']+'d'+str(b)
            l=q
        RAW.append((l,cl,n,ow,ca,cb,None))
def attrs(l,cl,n,ow,at=None):   # largura, passeio, piso e se é do centro antigo
    wd=WD.get(cl,4); sw=0; mid=l.interpolate(.5,normalized=True); old=OLD.contains(mid); surf=1 if SETT.contains(mid) else 0 if cl in('primary','secondary','tertiary') else 5
    if IND.contains(mid): surf=5
    if FN.contains(mid): surf=0
    if cl=='track': surf=2
    if cl in DR and cl!='track':
        A,Bq=clear(l,1),clear(l,-1); ca_,cb_=np.percentile(A,28),np.percentile(Bq,28); c1=min(ca_,cb_); c2=max(ca_,cb_)
        if old:
            if c1<2.3: wd=max(2.8,min(5,2*c1-.3)); sw=max(0,min(5,c2+.5-wd/2)) if c2-wd/2>.45 else 0
            else: wd=max(3.2,min(6 if cl!='tertiary' else 6.6,2*c1-1.7)); sw=min(5,c2+.5-wd/2)
        else:
            if cl=='residential' and c1>6.2: wd=7.4
            wd=max(3.2,min(wd,2*c1-1.6)); town=(np.array(A)<21).mean()>.2 or (np.array(Bq)<21).mean()>.2
            sw=max(.5,min(2.0,c2+.4-wd/2)) if town and cl not in('service','unknown') else 0
        if n in RN:
            a_,b_,s_=RN[n]; lim=2*c1-1.2
            if a_: wd=min(a_,max(4,lim))
            if b_: sw=b_
            surf=s_
        if ow and cl in('primary','secondary','tertiary') and n not in RN: wd=min(wd,5.5)
    if at: wd=at.get('w',wd); sw=at.get('s',sw); surf=at.get('k',surf)
    return wd,sw,surf,old
old_rg=[(l,cl)+attrs(l,cl,n,ow) for l,cl,n,ow,_,_,_ in RAW]          # rede da 2.ª versão: só para manter os números das casas
print('troços nos dados',len(RAW)); AT={id(t[0]):q[2:] for t,q in zip(RAW,old_rg)}
for l,cl,n,ow,ca,cb,at in edits.apply(RAW,bp,bt):
    wd,sw,surf,old=AT[id(l)] if id(l) in AT and not at else attrs(l,cl,n,ow,at)
    if cl=='secondary' and edits.N373.contains(l.interpolate(.5,normalized=True)): sw=2.3
    if n and n not in names: names.append(n)
    l2=l.simplify(.15); Q=[v for q in list(l2.coords) for v in (round(q[0]*10),round(q[1]*10))]
    na,nb=node(ca,l.coords[0]),node(cb,l.coords[-1])
    E_.append([na,nb,cl,round(wd*10),round(sw*10),names.index(n) if n else -1,ow,Q,surf]); rg.append((l,cl,wd,sw,n,surf,old))
print('edges',len(E_),'nodes',len(nodes))
import pisos
PS=pisos.tabela(rg,set(names),OLD,IND)   # piso, cor, passeio, variante e linha amarela de cada troço
for e,q,g in zip(E_,PS,rg):
    if g[1] in DR and g[1]!='track': e[8]=q[0]; e.append(q[1]); e.append(1 if q[2]==0 else 0)
drv=[(l,w) for l,c,w,s,n,u,o in rg if c in DR and c!='track']
cutter=lambda D:unary_union([l.buffer(min(w/2,2.2),cap_style=2) for l,w in D])
cut=cutter(drv); cut_old=cutter([(l,w) for l,c,w,s,u,o in old_rg if c in DR and c!='track'])
# ---------- edifícios
SPEC={'Igreja Matriz de Campo Maior','Câmara Municipal de Campo Maior','Coreto'}
def talha(p,cut):
    if cut.intersects(p):
        q=[k for k in polys(p.difference(cut)) if k.area>12]
        if not q: return None
        p=max(q,key=lambda k:k.area)
    k=p.simplify(.25)
    if k.geom_type!='Polygon' or k.area<9: return None
    k=Polygon(k.exterior)
    return Polygon(list(k.exterior.coords)[::-1]) if k.exterior.is_ccw else k
B=[];BP=[];novos=[]
for x,p in B0+[({'class':None,'names':None,'num_floors':None},Polygon(q).buffer(0)) for q in edits.BLD]:
    n=nm(x)
    if n in SPEC: continue
    if Polygon([(42,17),(38,39),(91,54),(98,30)]).contains(p.centroid): continue
    a,k=talha(p,cut_old),talha(p,cut)
    if a is None or x['class'] is None and x['names'] is None and x.get('id') is None:
        if k is not None: novos.append((x,k))
        continue
    if k is None or k.area<a.area*.6: print('  rua por cima da casa',len(B),round(a.centroid.x),round(a.centroid.y),round(a.area),'->',k and round(k.area)); k=k if k is not None and k.area>40 else a
    B.append((x,k)); BP.append(k)
print('casas com o número antigo',len(B),'novas no fim',[(len(B)+i,round(k.centroid.x),round(k.centroid.y),round(k.area)) for i,(_,k) in enumerate(novos)])
for t in novos: B.append(t); BP.append(t[1])
tr=STRtree(BP); rlist=[t for t in rg if t[1] in DR or t[1]=='pedestrian']; rl=[t[0] for t in rlist]; rt=STRtree(rl)
# eixo de cada rua, para numerar as portas
AX={}
for i,n in enumerate(names):
    P=np.array([c for t in rg if t[4]==n for c in t[0].coords]); m=P.mean(0); u=np.linalg.svd(P-m)[2][0] if len(P)>2 else (P[-1]-P[0]); u=u/np.hypot(*u); t=(P-m)@u
    a,b=m+u*t.min(),m+u*t.max()
    if np.hypot(*a)>np.hypot(*b): a,b,u=b,a,-u
    AX[i]=(a,u)
MAIN={'Praça da República','Rua Major Talaya','Rua 1º de Maio','Rua Capitão Manuel António Vieira','Rua 13 de Dezembro','Rua Visconde de Seabra','Rua Doutor Luis Abranches','Largo Doutor Regalla','Rua da Misericórdia','Largo do Barão de Barcelinhos','Largo dos Carvajais','Rua João Rosado','Rua Direita','Rua General Magalhães'}
LOW={'Praça Velha','Rua dos Quartéis','Rua da Poterna','Caleja','Caleja de São João','Largo dos Quartéis do Tronco','Bairro da Misericórdia','Rua das Cavalariças','Ladeirinha de São João'}
CENT={'Avenida dos Combatentes da Grande Guerra','Rua 25 de Abril','Rua da Moagem','Rua de Badajoz','Rua de Elvas','Rua João Ruivo','Avenida da Liberdade','Rua Miguel Bombarda','Rua Francisco Xara','Travessa dos Combatentes da Grande Guerra'}
out=[];cnt={0:0,1:0,2:0};EN={};ST=[]
# pisos das casas vistas no Street View, por rua (a rua mais próxima da casa)
NOTAS={}
for ln in open('/home/user/notes/fachadas.txt'):
    m=re.match(r'^([\d,]+)\s.*?\bn=(\d)',ln)
    if m:
        for j in m.group(1).split(','): NOTAS.setdefault(int(j),min(3,int(m.group(2))))
RUAN={}
for j,nf in NOTAS.items():
    if j<len(BP):
        d=min(range(len(rlist)),key=lambda t:rl[t].distance(BP[j]) if rlist[t][4] else 1e9); RUAN.setdefault(rlist[d][4],[]).append(nf)
print('pisos por rua',{n:(len(q),q.count(1),q.count(2),q.count(3)) for n,q in RUAN.items() if len(q)>3})
hero={}
for k,(x_,z_) in HERO.items():
    p=Point(x_,z_); i=min(range(len(BP)),key=lambda j:BP[j].distance(p) if abs(BP[j].centroid.x-x_)<90 and abs(BP[j].centroid.y-z_)<90 else 1e9)
    if BP[i].distance(p)<12: hero[k]=i
    else: print('sem edifício',k,BP[i].distance(p))
for i,(x,k) in enumerate(B):
    cl=x['class'];n=nm(x) or '';a=k.area;c=k.centroid;old=OLD.contains(c)
    ty=0
    if cl in('industrial','manufacture','commercial','retail','supermarket') or (a>700 and not old) or any(s in n for s in('Hutch','TECNI','Continente','Interm','FITO')): ty=1
    if cl in('school','public','office','stadium') or any(s in n for s in('Escola','Bombeiros','Centro','Loja do','GNR','Palác','Palacete','Convento','Museu','Hotel','Piscina','Caixa')): ty=2
    if cl in('church','chapel') or 'Ermida' in n or n.startswith('Igreja') : ty=4
    if a<26 and ty==0: ty=3
    if IND.contains(c) and a>150 and ty==0: ty=1
    cs=list(k.exterior.coords)[:-1];fl='';en=[];vote={}
    for (ax,az),(bx,bz) in zip(cs,cs[1:]+cs[:1]):
        L=math.hypot(bx-ax,bz-az) or 1; mx,mz=(ax+bx)/2,(az+bz)/2
        nx,nz=-(bz-az)/L,(bx-ax)/L
        if k.contains(Point(mx+nx*.15,mz+nz*.15)): nx,nz=-nx,-nz
        q=Point(mx+nx*.7,mz+nz*.7); f=1
        if any(j!=i and BP[j].contains(q) for j in tr.query(q)): f=0
        else:
            R_=17 if not old else 11; q0=Point(mx,mz); ray=LineString([q0,(mx+nx*R_,mz+nz*R_)]); best=None
            for j in rt.query(ray):
                if rl[j].intersects(ray):
                    d=q0.distance(rl[j].intersection(ray))
                    if best is None or d<best[0]: best=(d,j)
            if best:
                e2=LineString([q,(mx+nx*min(best[0],R_),mz+nz*min(best[0],R_))])
                if not any(j!=i and BP[j].intersects(e2) for j in tr.query(e2)): 
                    f=2; ni=names.index(rlist[best[1]][4]) if rlist[best[1]][4] else -1; sa=sb=0
                    if ni>=0:
                        a0,u=AX[ni]; sa=(ax-a0[0])*u[0]+(az-a0[1])*u[1]; sb=(bx-a0[0])*u[0]+(bz-a0[1])*u[1]
                        side=(mx-a0[0])*-u[1]+(mz-a0[1])*u[0]; sgn=nx*-u[1]+nz*u[0]  # lado da rua pela normal
                        vote[ni]=vote.get(ni,0)+L
                        en+= [ni,round(sa),round(sb),1 if sgn>0 else 0]
                    else: en+=[-1,0,0,0]
        cnt[f]+=1; fl+=str(f)
    st=names[max(vote,key=vote.get)] if vote else ''
    rr=random.Random(int(hashlib.md5(f'{c.x:.0f},{c.y:.0f}'.encode()).hexdigest()[:8],16))
    ST.append(st)
    if ty==0:
        if st in MAIN: p1,p2=.06,.34
        elif st in LOW: p1,p2=.96,.04
        elif st in CENT: p1,p2=.24,.72
        elif st==AV: p1,p2=.16,.80
        elif st=='Rua Dom João de Portugal': p1,p2=.5,.5
        elif old: p1,p2=.55,.42
        elif not vote: p1,p2=.8,.2
        else: p1,p2=.5,.48
        q=RUAN.get(st,[])
        if len(q)>3: f=min(.8,len(q)/(len(q)+6)); p1=(1-f)*p1+f*q.count(1)/len(q); p2=(1-f)*p2+f*q.count(2)/len(q)  # o que se viu na rua
        if a<45 and st not in MAIN: p1,p2=.8,.2
        u=rr.random(); nf=1 if u<p1 else 2 if u<p1+p2 else 3
        hh=(3.45,6.45,9.5)[nf-1]+rr.uniform(-.15,.45)
    elif ty==1: hh=6.5+min(3,a/1500)
    elif ty==2: hh=7.2
    elif ty==3: hh=2.6
    else: hh=8.5 if a>200 else 5.5
    if n=='Convento de Santo António' : hh=7.5
    if n.startswith('Bancada'): ty=1
    if x['num_floors'] and ty in(0,2): hh=x['num_floors']*3.05+.4
    mr=k.minimum_rotated_rectangle; mc=list(mr.exterior.coords); e1=(mc[1][0]-mc[0][0],mc[1][1]-mc[0][1]);e2=(mc[2][0]-mc[1][0],mc[2][1]-mc[1][1])
    l1,l2=math.hypot(*e1),math.hypot(*e2); e=e1 if l1>=l2 else e2
    ang=round(math.degrees(math.atan2(e[1],e[0]))*10)/10
    out.append([ty,round(hh*10),ang,fl,[v for p in cs for v in(round(p[0]*10),round(p[1]*10))],en]); EN[i]=en
print('buildings',len(out),'edges',cnt)
# ---------- lojas encostadas às fachadas
used={};shops=[]
for (t,k,x_,z_,st) in SHOPS:
    if st=='*': shops.append([t,k,-1,0,16,30]); continue   # quiosque solto, sem casa no mapa: o jogo é que o monta
    p=Point(x_,z_);best=None
    for j in tr.query(p.buffer(34)):
        cs=list(BP[j].exterior.coords);fl=out[j][3];e=0
        for ei in range(len(cs)-1):
            if fl[ei]!='2': continue
            ni=out[j][5][e*4];e+=1
            A,Bb=cs[ei],cs[ei+1];l=LineString([A,Bb])
            if l.length<2.6: continue
            d=l.distance(p)+(0 if st and ni>=0 and names[ni]==st else 14 if st else 0)
            need=min(4.6,l.length-.4);u=min(max(l.project(p),need/2+.2),l.length-need/2-.2)
            cand=sorted({round(min(max(u+q,need/2+.2),l.length-need/2-.2),1) for q in range(-30,31,1)},key=lambda v:abs(v-u))
            for v in cand:
                if all(abs(v-w0)>(need+n0)/2+.3 for w0,n0 in used.get((j,ei),[])): 
                    d2=d+abs(v-u)*.7
                    if best is None or d2<best[0]: best=(d2,j,ei,v,need)
                    break
    if best is None or best[0]>30: print('sem fachada:',t,best and round(best[0])); continue
    _,j,ei,v,need=best; used.setdefault((j,ei),[]).append((v,need)); shops.append([t,k,j,ei,round(v*10),round(need*10)])
print('shops',len(shops))
# ---------- muros e muralhas
walls=[];wcut=unary_union([l.buffer(max(3.2,w/2+.6),cap_style=2) for l,c,w,s,n,u,o in rg if c!='track'])
cast=Polygon([(-300,110),(-120,110),(-120,300),(-300,300)])
for x in INF:
    if x['class'] not in('city_wall','retaining_wall','wall','fence','hedge'): continue
    g=pj(from_wkb(x['geometry']))
    if not g.intersects(W): continue
    ls=lines(g) or [LineString(p.exterior.coords) for p in polys(g)]
    if x['class'] in('city_wall','wall','retaining_wall') and (g.within(edits.CASTELO) or any(g.distance(Point(p))<.3 for p in[(-273.3,207.1),(-247.5,232.4)])): continue
    for l in ls:
        k=x['class']
        if k!='city_wall' and l.length<6: continue
        ty=dict(city_wall=1,retaining_wall=2,wall=2,fence=3,hedge=4)[k]; ce=l.centroid
        if k=='city_wall' and cast.contains(ce): ty=0
        if nm(x)=='Torre de Menagem': ty=5
        if k=='fence' and 280<ce.x<560 and -770<ce.y<-560: ty=10
        if k=='fence' and 780<ce.x<990 and -10<ce.y<150: ty=8
        for q in lines(l.difference(wcut).difference(edits.SEMMURO) if ty!=5 else l):
            q=q.simplify(.3)
            if q.length>2: walls.append([ty]+[v for p in q.coords for v in(round(p[0]*10),round(p[1]*10))])
walls+=[[6]+[v for p in l for v in(round(p[0]*10),round(p[1]*10))] for l in edits.MURALHA]
print('walls',len(walls))
# ---------- faixa de rodagem e passeios como polígonos, já com os cruzamentos recortados
road=unary_union([l.buffer(w/2,quad_segs=4) for l,w in drv]).simplify(.06)
road2=unary_union([road]+[p for k,o,p in edits.AREAS if o])
wide=[l.buffer(w/2+s,quad_segs=4) for l,c,w,s,n,u,o in rg if c in DR and c!='track' and s>.3]
esc_=unary_union([road2.buffer(.25),edits.JARDIM.buffer(.8)])   # onde os caminhos a pé não se desenham
for e,g in zip(E_,rg):
    if g[1] in DR: continue
    r_=lines(g[0].difference(esc_))
    if not r_: e+=[0,0,[0,0]]; continue
    a_=min(g[0].project(Point(q)) for l_ in r_ for q in(l_.coords[0],l_.coords[-1]));b_=max(g[0].project(Point(q)) for l_ in r_ for q in(l_.coords[0],l_.coords[-1]))
    if a_>.3 or b_<g[0].length-.3: e+=[0,0,[round(a_*10),round(b_*10)]]
oldsp=unary_union([l.buffer(w/2+7,quad_segs=3) for l,c,w,s,n,u,o in rg if o and c in DR]).intersection(OLD)
gard=unary_union([pj(from_wkb(x['geometry'])) for x in LU if x['class'] in('garden','park') and pj(from_wkb(x['geometry'])).intersects(OLD.buffer(150))])
plz=[pj(from_wkb(x['geometry'])) for x in LU if nm(x) in('Praça da República',)]
noB=unary_union([p.buffer(-.6) for i,p in enumerate(BP) if p.area>60 and i not in edits.SEMCASA])
ate=[]
for l,c,w,s_,n,u,o in rg:
    if o or c not in DR or c in('track','service','unknown') or s_<.5: continue
    for sd in(1,-1):
        for t_ in np.arange(.5,l.length,1.):
            p=l.interpolate(t_);a_=l.interpolate(max(0,t_-.6));b_=l.interpolate(min(l.length,t_+.6));dx,dz=b_.x-a_.x,b_.y-a_.y;L=math.hypot(dx,dz) or 1;dx/=L;dz/=L;nx,nz=-dz*sd,dx*sd;e_=w/2+s_
            ray=LineString([(p.x+nx*(e_-.1),p.y+nz*(e_-.1)),(p.x+nx*(e_+1.42),p.y+nz*(e_+1.42))]);d=99
            for j in tr.query(ray):
                x_=ray.intersection(BP[j])
                if not x_.is_empty: d=min(d,Point(ray.coords[0]).distance(x_))
            if .12<d<99: ate.append(Polygon([(p.x+nx*(e_-.15)-dx*.56,p.y+nz*(e_-.15)-dz*.56),(p.x+nx*(e_-.15)+dx*.56,p.y+nz*(e_-.15)+dz*.56),(p.x+nx*(e_+d+.35)+dx*.56,p.y+nz*(e_+d+.35)+dz*.56),(p.x+nx*(e_+d+.35)-dx*.56,p.y+nz*(e_+d+.35)-dz*.56)]))
print('passeio levado até às casas em',len(ate),'m')
pav=unary_union(wide+[oldsp]+ate).difference(road2).difference(gard).difference(noB)
pav=pav.intersection(W); chao0=unary_union([p for k,o,p in edits.AREAS if not o and k in(3,4,6,15)]).difference(road2)
pav=pav.difference(unary_union([p for k,o,p in edits.AREAS if not o]).buffer(.02)).difference(edits.SEMPASSEIO)
# a cada pedaço de passeio o piso da rua mais próxima (células de Voronoi a partir dos lancis)
import shapely
from shapely import voronoi_polygons, MultiPoint
from shapely.strtree import STRtree as Arv
from shapely.geometry import Point as Pt
SP=[];SK=[]   # pontos ao longo dos lancis e o piso que lhes toca
for (l,c,w,s_,n,u,o),q in zip(rg,PS):
    if c not in DR or c=='track': continue
    for t_ in np.arange(min(.8,l.length/2),l.length,1.6):
        p=l.interpolate(t_);a_=l.interpolate(max(0,t_-.7));b_=l.interpolate(min(l.length,t_+.7));dx,dz=b_.x-a_.x,b_.y-a_.y;L=math.hypot(dx,dz) or 1
        ang=int(round(math.degrees(math.atan2(dz,dx))/5)*5)%180 if q[2] in(22,26) else 0
        for sd in(1,-1): SP.append(Pt(p.x-dz/L*sd*(w/2+.05),p.y+dx/L*sd*(w/2+.05))); SK.append((q[2],q[3],ang) if q[2] else (0,q[0],q[1]))
ST_=Arv(SP)
def reparte(p):
    ix=list(ST_.query(p.buffer(9)))
    if not ix: ix=[ST_.nearest(p.representative_point())]
    ks={SK[i] for i in ix}
    if len(ks)==1: return [(ks.pop(),p)]
    d={};u_={(round(SP[i].x*3),round(SP[i].y*3)):SP[i] for i in ix}
    for cel in voronoi_polygons(MultiPoint(list(u_.values())),extend_to=p.buffer(12)).geoms:
        cel=cel if cel.is_valid else cel.buffer(0)
        if cel.is_empty or not cel.intersects(p): continue
        q=cel.intersection(p)
        if q.area<.001: continue
        i=ST_.nearest(q.representative_point()); d.setdefault(SK[i],[]).append(q)
    # as células dão uma fronteira aos dentes entre os dois pisos: endireita-se só essa fronteira, sem mexer no lancil nem nas casas
    F=[(k,shapely.set_precision(q,.002)) for k,v in d.items() for q in polys(unary_union(v))]; F=[(k,q) for k,q in F if q.area>.002 and q.geom_type=='Polygon']
    if len(F)>1:
        G_=[q for _,q in F]; REP[0]+=1
        if shapely.coverage_is_valid(G_): F=[(k,q) for (k,_),q in zip(F,shapely.coverage_simplify(G_,1.3,simplify_boundary=False))]
        else: REP[1]+=1
    d={}
    for k,q in F: d.setdefault(k,[]).append(q.buffer(.006,join_style=2))
    return [(k,unary_union(v)) for k,v in d.items()]
REP=[0,0]
alto=[];baixo=[]
for p in polys(pav):
    a,b,c,d=p.bounds
    for i in range(int((a-X0)//50),int((c-X0)//50)+1):
        for j in range(int((b-Z0)//50),int((d-Z0)//50)+1):
            for q in polys(p.intersection(box(X0+i*50,Z0+j*50,X0+(i+1)*50,Z0+(j+1)*50))):
                for k,g in reparte(q): (alto if k[0] else baixo).append((k,g))
def junta_(L):
    d={}
    for k,g in L: d.setdefault(k,[]).append(g)
    return [(k,unary_union([x.buffer(.01) for x in v]).buffer(-.01)) for k,v in d.items()]
print('fronteiras de piso endireitadas',REP[0]-REP[1],'por endireitar',REP[1]);alto=junta_(alto);baixo=junta_(baixo);
# bicos finos de passeio que sobram entre duas ruas sem passeio: passam ao nível da rua
_nv=unary_union([g for k,g in baixo]).buffer(4); _bi=[]; _al=[]
for k,g in alto:
    pt_=g.intersection(_nv)
    if pt_.is_empty: _al.append((k,g)); continue
    fino=unary_union([q for q in polys(pt_.difference(pt_.buffer(-.5,join_style=2).buffer(.52,join_style=2))) if q.area>.05 and q.distance(_nv.buffer(-3.6))<.01])
    if fino.is_empty: _al.append((k,g)); continue
    _al.append((k,g.difference(fino.buffer(.01)))); _bi+=[(min(baixo,key=lambda t:t[1].distance(q))[0],q.buffer(.02)) for q in polys(fino)]
alto=_al; print('bicos de passeio baixados',len(_bi),round(sum(q.area for k,q in _bi),1),'m2'); baixo=junta_(baixo+_bi)
print('passeios por piso',{k:round(g.area) for k,g in alto if k[0]!=22},'lajeta',round(sum(g.area for k,g in alto if k[0]==22)),'sem passeio',round(sum(g.area for k,g in baixo)))
alta=unary_union([g for k,g in alto]);nivel_=unary_union([g for k,g in baixo])
rb=unary_union([road2,nivel_.buffer(.02)]).boundary; pb=unary_union([alta,chao0]).buffer(.12)
TS=100.
def tiles(g):
    a,b,c,d=g.bounds
    for i in range(int((a-X0)//TS),int((c-X0)//TS)+1):
        for j in range(int((b-Z0)//TS),int((d-Z0)//TS)+1): yield i,j,box(X0+i*TS,Z0+j*TS,X0+(i+1)*TS,Z0+(j+1)*TS)
Q=20
def ring(c):
    o=[];lx=lz=0
    for (x,z) in list(c)[:-1]:
        a,b=round((x-X0)*Q),round((z-Z0)*Q)
        if o and a==lx and b==lz: continue
        o+=[a-lx,b-lz];lx,lz=a,b
    return o
def openl(c):
    o=[];lx=lz=0
    for (x,z) in c: a,b=round((x-X0)*Q),round((z-Z0)*Q);o+=[a-lx,b-lz];lx,lz=a,b
    return o
FNp=FN
pavs=[];nivel=[];nv=0
for L_,S_ in((alto,pavs),(baixo,nivel)):
    for k,g_ in L_:
        pp=polys(g_);ptree=STRtree(pp)
        for i in range(28):
            for j in range(28):
                bx=box(X0+i*TS,Z0+j*TS,X0+(i+1)*TS,Z0+(j+1)*TS)
                for q in ptree.query(bx):
                    for p in polys(pp[q].intersection(bx)):
                        for p in polys(p.simplify(.07)):
                            if p.area<.35: continue
                            rs=[ring(p.exterior.coords)]+[ring(h_.coords) for h_ in p.interiors if Polygon(h_).area>.4]
                            S_.append(([k[0],k[2] if k[0] in(22,26) else k[1]] if k[0] else [k[1],k[2]])+rs); nv+=sum(len(q_)//2 for q_ in rs)
print('passeios',len(pavs),'ao nível da rua',len(nivel),'verts',nv)
# linhas amarelas junto ao lancil
amar=[]
for i_,((l,c,w,s_,n,u,o),q) in enumerate(zip(rg,PS)):
    if not q[4] or c not in DR or l.length<6: continue
    ot=unary_union([g[0].buffer(g[2]/2+1.2) for g in rg if g[0] is not l and g[1] in DR and g[4]!=n and g[0].distance(l)<12] or [Pt(1e6,1e6).buffer(1)])
    for sd in({'e':(-1,),'d':(1,),'2':(1,-1)}[q[4]]):
        P_=[]
        for t_ in np.arange(0,l.length+.01,3.):
            t_=min(t_,l.length);p=l.interpolate(t_);a_=l.interpolate(max(0,t_-.7));b_=l.interpolate(min(l.length,t_+.7));dx,dz=b_.x-a_.x,b_.y-a_.y;L=math.hypot(dx,dz) or 1
            P_.append((p.x-dz/L*sd*(w/2-.2),p.y+dx/L*sd*(w/2-.2)))
        for g in lines(LineString(P_).difference(ot).difference(alta)):
            if g.length>2: amar.append([round(v*10) for p in g.simplify(.05).coords for v in p])
print('linhas amarelas',len(amar))
kl=lines(rb.intersection(pb));kerbs=[];nk=0
from shapely.ops import linemerge
kl=lines(linemerge([l for l in kl if l.length>.05]))
for l in kl:
    if l.length<.8: continue
    l=l.simplify(.07)
    for i,j,bx in tiles(l):
        for q in lines(l.intersection(bx)):
            if q.length>.4: kerbs.append(openl(q.coords)); nk+=len(q.coords)
print('kerbs',len(kerbs),'verts',nk)
# ---------- muros de jardim: do passeio à fachada recuada
gw=[];gates=[];AVB={};pontas=[]
roadW=unary_union([l.buffer(w/2+max(s,.4)-.05) for l,c,w,s,n,u,o in rg if c in DR and c!='track']+[edits.AVNASC])
RP=prep(roadW)
for l,c,w,s,n,u,o in rg:
    if o or c not in DR or c in('track','service','unknown') or s<.5 or not n: continue
    mid=l.interpolate(.5,normalized=True)
    if IND.contains(mid) or c=='primary' or n in('Avenida António Sérgio','Praça da Liberdade','Estrada Militar'): continue
    for sd in(1,-1):
        S=[];off=w/2+s+.12
        for t in np.arange(1.5,l.length-1.4,1.0):
            p=l.interpolate(t);q=l.interpolate(min(l.length,t+.6));p0=l.interpolate(max(0,t-.6));dx,dz=q.x-p0.x,q.y-p0.y;L=math.hypot(dx,dz) or 1
            nx,nz=-dz/L*sd,dx/L*sd;a=(p.x+nx*off,p.y+nz*off)
            if RP.contains(Point(a[0]+nx*.35,a[1]+nz*.35)): S.append(None);continue
            ray=LineString([a,(a[0]+nx*15,a[1]+nz*15)]);d=99;b=-1
            for j in tr.query(ray):
                q=ray.intersection(BP[j])
                if not q.is_empty:
                    e=Point(a).distance(q)
                    if e<d: d,b=e,j
            if 1.6<d<99 and RP.intersects(LineString([(a[0]+nx*.8,a[1]+nz*.8),(a[0]+nx*(d-.3),a[1]+nz*(d-.3))])): S.append(None);continue   # há outra rua entre este passeio e a casa
            S.append((a,(nx,nz),d,b,t))
        # agrupar por edifício
        G=[]
        for q in S:
            if q is None: G.append(None);continue
            k=q[3] if q[2]>1.25 else -2
            if G and G[-1] and G[-1][0]==k: G[-1][1].append(q)
            else: G.append((k,[q]))
        def P(t):
            t=max(0,min(l.length,t));p=l.interpolate(t);q=l.interpolate(min(l.length,t+.6));p0=l.interpolate(max(0,t-.6));dx,dz=q.x-p0.x,q.y-p0.y;L=math.hypot(dx,dz) or 1
            return(p.x-dz/L*sd*off,p.y+dx/L*sd*off)
        heros=set(hero.values())-{hero['casita']}
        murada=lambda g: g is not None and g[0]>=0 and len(g[1])>=3 and out[g[0]][0] in(0,2) and g[0] not in heros and g[0] not in edits.SEMQUINTAL
        viz=lambda i: G[i] if 0<=i<len(G) else None
        for gi,g in enumerate(G):
            if g is None or g[0]==-2: continue
            k,qs=g;ant,seg_=viz(gi-1),viz(gi+1)
            if k==-1:   # vão entre duas casas com muro: o muro continua
                if not(murada(ant) and murada(seg_)) or len(qs)>16: continue
                k=ant[0];gate=None
            else:
                if not murada(g): continue
                m=len(qs)//2;gate=(qs[m][4],1.3 if n!=AV else 1.8);AVB.setdefault(k,qs[m][2])
            hv=hsh(k,'w')   # estilo decidido pelo edifício
            ty=(6 if hv<.34 else 13 if hv<.5 else 7) if n==AV else (7 if hv<.44 else 16 if hv<.68 else 11 if hv<.9 else 15)
            if k==hero['casita']: ty=7
            a0=qs[0][4]-.5;a1=qs[-1][4]+.5;ga,gb=(gate[0]-gate[1]/2,gate[0]+gate[1]/2) if gate else (0,0)
            segs=[(a0,a1)] if not gate else [(a0,ga),(gb,a1)]
            if gate and a1-a0>13 and hv*7%1<.6 and a1-3.4>gate[0]+2: # portão de carro numa ponta
                y=a1-3.4; segs=[(a0,ga),(gb,y),(a1-.3,a1)]; gates.append([ty+20*(k+1),2]+[l,off,sd,y,a1-.3])
            if gate: gates.append([ty+20*(k+1),1]+[l,off,sd,ga,gb])
            for a,b in segs:
                if b-a<.12: continue
                nseg=max(1,round((b-a)/.4));pl=LineString([P(a+(b-a)*i/nseg) for i in range(nseg+1)]).simplify(.1)   # passo curto: nas curvas o muro acompanha o passeio em vez de cortar a esquina
                gw.append([ty+20*(k+1)]+[v for p in pl.coords for v in(round(p[0]*10),round(p[1]*10))])
            if g[0]<0: continue
            # divisórias: na linha entre as duas casas, do muro da frente até à parede da casa
            for e,nb,ta in((0,ant,a0),(-1,seg_,a1)):
                if nb is not None and (nb[0]==-2 or e and murada(nb) or nb[0]==-1 and len(nb[1])<=16 and murada(viz(gi+(2 if e else -2)))): continue
                q=qs[e];a=P(ta);nx,nz=q[1];fundo=min(q[2]+(1.2 if nb is None or nb[0]==-1 else 2.5),14.5);b=(a[0]+nx*fundo,a[1]+nz*fundo);ray=LineString([a,b]);d=99
                for j in tr.query(ray):
                    x=ray.intersection(BP[j])
                    if not x.is_empty: d=min(d,Point(a).distance(x))
                L=[a,(a[0]+nx*d,a[1]+nz*d)] if d<99 else [a,b]
                if d==99:   # passa ao lado da casa: fecha com o ponto mais próximo da parede
                    pt=BP[q[3]].exterior.interpolate(BP[q[3]].exterior.project(Point(b)))
                    if pt.distance(Point(b))<4.5: L=[a,(a[0]+nx*(q[2]+.25),a[1]+nz*(q[2]+.25))]; pt=BP[q[3]].exterior.interpolate(BP[q[3]].exterior.project(Point(L[1]))); L.append((pt.x,pt.y))
                if d>1.1: pontas.append([None if nb is not None else (id(l),n),ty,k,L])
# nas esquinas o muro de uma rua liga ao muro da outra; nos outros sítios fica a divisória
usado=set();cz=prep(road2.buffer(-.15))
for i,(r_,ty,k,L) in enumerate(pontas):
    if i in usado: continue
    if r_:
        c=[(math.dist(L[0],q[3][0]),j) for j,q in enumerate(pontas) if j!=i and j not in usado and q[0] and q[0][0]!=r_[0] and math.dist(L[0],q[3][0])<4.2]
        c=[(d,j) for d,j in c if d<.05 or not cz.intersects(LineString([L[0],pontas[j][3][0]]))]
        if c:
            j=min(c)[1];usado|={i,j}
            if min(c)[0]>.05: gw.append([ty+20*(k+1)]+[round(v*10) for p in(L[0],pontas[j][3][0]) for v in p])
            continue
    gw.append([14+20*(k+1)]+[round(v*10) for p in L for v in p])
print('divisórias',len(pontas)-len(usado),'cantos ligados',len(usado)//2)
gt=[]
for ty,k,l,off,sd,a,b in gates:
    def P(t):
        p=l.interpolate(t);q=l.interpolate(min(l.length,t+.6));p0=l.interpolate(max(0,t-.6));dx,dz=q.x-p0.x,q.y-p0.y;L=math.hypot(dx,dz) or 1
        return(p.x-dz/L*sd*off,p.y+dx/L*sd*off)
    A,Bb=P(a),P(b);gt.append([ty,k,round(A[0]*10),round(A[1]*10),round(Bb[0]*10),round(Bb[1]*10)])
print('garden walls',len(gw),'gates',len(gt))
# ---------- recintos com pavimento próprio
areas=[];LUP=[(x,p) for x in LU for p in polys(pj(from_wkb(x['geometry']))) if p.within(W)]
def area(k,p,hs=()):
    p=p.simplify(.1); areas.append([k]+[ring(p.exterior.coords)]+[ring(i.coords) for i in p.interiors])
def mrr(p):
    c=list(p.minimum_rotated_rectangle.exterior.coords);return [round(v*10) for q in c[:4] for v in q]
rects=[]
for x,p in LUP:
    tg=dict(x.get('source_tags') or []);sp=tg.get('sport','')
    if x['class']=='pitch':
        k=8 if p.area>6000 and 'art' not in tg.get('surface','') else 9 if p.area>6000 else 14
        rects.append([{'soccer':0,'tennis':1,'padel':2}.get(sp,3 if p.area<6000 else 0),k]+mrr(p))
    if nm(x)=='Jardins da Biblioteca': area(17,p.difference(road) if p.difference(road).geom_type=='Polygon' else max(polys(p.difference(road)),key=lambda q:q.area))
    if nm(x)=='Praça da Liberdade':
        q=p.union(edits.PRACALIB.difference(pav)).difference(road);area(15,max(polys(q),key=lambda t:t.area))
parks=[]
for x in INF:
    if x['class'] in('parking',):
        g=pj(from_wkb(x['geometry']))
        if g.geom_type!='Polygon' or not g.within(W) or nm(x)=='Praça da Liberdade' or g.area<60 or edits.FEIRA.contains(g.centroid) or edits.GRAVILHA.buffer(3).contains(g.centroid): continue
        for p in polys(g.difference(unary_union([BP[j] for j in tr.query(g)]))):
            if p.area>50: area(10,p); parks.append(mrr(p))
area(10,Polygon([(-413,-268),(-441,-314),(-436,-322),(-412,-331),(-392,-322),(-386,-300),(-388,-270),(-402,-256)]))   # Continente
area(10,box(-372,-364,-316,-345).union(box(-372,-404,-361,-345)))                                                        # Intermarché
area(10,box(-205,-355,-150,-330).difference(road.buffer(1.6)) if box(-205,-355,-150,-330).difference(road.buffer(1.6)).geom_type=='Polygon' else max(polys(box(-205,-355,-150,-330).difference(road.buffer(1.6))),key=lambda t:t.area))
area(18,Polygon([(836,14),(856,-9),(872,4),(868,38),(850,47)]))                                                          # cais das piscinas
area(17,Polygon([(868,38),(880,20),(905,60),(890,86),(850,62),(850,47)]))
for k,o,p in edits.AREAS:
    for q in polys(p.difference(road.buffer(-.05)).difference(noB)): 
        if q.area>4: area(k,q)
wat=[]
for x in WAT:
    g=pj(from_wkb(x['geometry'])).intersection(W)
    if x['class'] in('stream','river','canal','drain'): continue
    for p in polys(g):
        if p.area>12: wat.append([1 if x['class']=='swimming_pool' else 0]+[v for t in list(p.simplify(.4).exterior.coords)[:-1] for v in(round(t[0]*10),round(t[1]*10))])
# ---------- árvores por espécie: 0 oliveira 1 azinheira 2 choupo 3 laranjeira 4 palmeira 5 plátano 6 ligustro 7 cipreste 8 pinheiro manso 9 pimenteira 10 lódão 11 loendro
trees=[];hard=unary_union([k.buffer(1.2) for k in BP]+[road.buffer(.3)]);ph=prep(hard)
far=prep(unary_union([k.buffer(3) for k in BP]+[l.buffer(w/2+2.5) for l,c,w,s,n,u,o in rg]))
FILAS=[]
def row(name,kind,sides,step,off,ok=lambda x,z:True,j=.4):
    c=0;FILAS.append((0,0,0,name))
    for l,cl,w,s,n,u,o in rg:
        if n!=name or cl not in DR: continue
        others=[q for q in rg if q[0] is not l and q[4]!=name and q[1] in DR and q[0].distance(l)<25]
        ot=unary_union([q[0].buffer(q[2]/2+3.5) for q in others]) if others else None
        for sd in ((1,-1) if isinstance(sides,str) else sides):
            for t in np.arange(step*.5,l.length-1,step):
                p=l.interpolate(t);q=l.interpolate(min(l.length,t+.5));p0=l.interpolate(max(0,t-.5));dx,dz=q.x-p0.x,q.y-p0.y;L=math.hypot(dx,dz) or 1
                X,Z=p.x-dz/L*sd*(w/2+off),p.y+dx/L*sd*(w/2+off)
                if isinstance(sides,str) and {'N':dx*sd<0,'S':dx*sd>0,'E':dz*sd<0,'O':dz*sd>0}[sides]==False: continue
                if not ok(X,Z) or ph.contains(Point(X,Z)) or (ot is not None and ot.contains(Point(X,Z))): continue
                trees.append((X,Z,kind));c+=1
    print('  fila',name,c)
row(AV,5,(1,-1),9.6,.95,lambda x,z:x>248)
row('Avenida dos Combatentes da Grande Guerra',3,'S',6.4,.95);row('Avenida dos Combatentes da Grande Guerra',3,'N',7,.95,lambda x,z:x>196)
for n_,sd_,st_ in(('Rua Doutor Henrique Santos',(1,-1),7),('Rua Filipe Pardal',(1,-1),7.5),('Rua General Moura e Azevedo',(1,-1),7),('Rua Antero de Quental',(1,-1),5.6),('Rua de Arronches','S',6.6),('Rua Amadeu da Silva','E',7.5)): row(n_,3,sd_,st_,.75)
row('Rua Pedro Álvares Cabral',10,(1,-1),8.4,.9);row('Rua de Arronches',3,'N',14,.75);row('Rua Gil Vicente',10,'N',8.5,1.1);row('Rua João Gama Guerra',14,(1,-1),10,.8);row('Rua João Ruivo',3,'S',12,1.5);row('Rua da Esperança',14,(1,-1),11,.9);row('Rua das Escolas da Fonte Nova',14,(1,-1),9,.8)
row('Rua Afonso Monroyo',3,(1,-1),11,.75,lambda x,z:z>-930);row('Avenida da Liberdade',3,'S',7,1.,lambda x,z:62<x<146 and z>-175)
row('Avenida dos Bombeiros Voluntários',10,(1,-1),9,1.2)
row('Avenida Humberto Delgado',6,'N',14,.9)
row('Avenida António Sérgio',10,(1,),12,.9)
own={n for n in names if hsh(n)<.16 and n not in pisos.R}   # só nas ruas que não se viram
for n in own:
    if n in MAIN or n in LOW or 'Variante' in n or 'Estrada' in n or 'Zona' in n or n in RN or n in('Rua Dom Dinis','Rua Salgueiro Maia','Rua de Moçambique','Rua Heróis do Ultramar','Rua Dom João I') or any(t_[3:]==(n,) for t_ in FILAS): continue
    row(n,3 if hsh(n,1)<.5 else 6,(1,),11,.7,lambda x,z:not OLD.contains(Point(x,z)))
gar=[p for x,p in LUP if nm(x) in('Jardim Municipal','Jardins da Biblioteca')]
for x in r('land'):
    g=pj(from_wkb(x['geometry']))
    if x['class']=='tree' and W.contains(g):
        k=10 if any(p.buffer(8).contains(g) for p in gar) else 8 if hsh(round(g.x))<.2 else 10
        if 30<g.x<110 and 0<g.y<60: continue
        if not any(math.hypot(g.x-t[0],g.y-t[1])<5 for t in trees): trees.append((g.x,g.y,k))
    elif x['class']=='tree_row' and W.contains(g):
        for l in lines(g):
            for u in np.arange(0,l.length,6.5):
                v=l.interpolate(u)
                if not any(math.hypot(v.x-t[0],v.y-t[1])<5 for t in trees): trees.append((v.x,v.y,3 if hsh(round(l.centroid.x))<.4 else 10))
def scat(p,n,kinds,md=5.5):
    b=p.bounds;c=0
    for _ in range(n*14):
        X,Z=rnd.uniform(b[0],b[2]),rnd.uniform(b[1],b[3])
        if p.contains(Point(X,Z)) and not ph.contains(Point(X,Z)) and not any(abs(X-t[0])<md and abs(Z-t[1])<md for t in trees[-160:]): trees.append((X,Z,rnd.choice(kinds)));c+=1
        if c>=n: break
for p in gar: scat(p,int(p.area/85),[10,10,10,8,7,4])
one=lambda k,*a:[trees.append((x,z,k)) for x,z in a]
one(7,(-424,-326),(-427,-324),(-430,-322),(-421,-328),(-437,-318));one(9,(-366,-339),(-352,-338));one(4,(-332,-338),(-190,-326),(520,-34),(528,-30),(536,-26),(545,-21))
for t in range(8): one(2,(-512+t*5.2,-462-t*6.4))
for t in range(7): one(2,(-583+t*4.6,-452-t*0+t*3.6))
scat(Polygon([(300,-752),(310,-712),(334,-684),(368,-630),(376,-640),(342,-692),(322,-745)]),12,[8,8,10],6)
scat(Polygon([(868,38),(880,20),(905,60),(890,86),(850,62),(850,47)]),11,[10,8,7],6)
for t in range(16): one(11,(790+t*5.1,45+t*3.2)) if t%2==0 else None
for t in range(14): one(11,(-441+t*3.6,-331+t*1.4)) if t%2 else None
JD_=edits.JARDIM   # no Jardim Municipal as árvores são postas à mão (js/jardim.js); aqui só a fila junto ao lancil
trees[:]=[t for t in trees if not JD_.contains(Point(t[0],t[1]))]
row('Avenida da Liberdade',10,(1,-1),8.4,1.05,lambda x,z:JD_.contains(Point(x,z)))
row('Avenida da Liberdade',5,(1,-1),10.5,1.3,lambda x,z:not JD_.contains(Point(x,z)) and -34<x<30 and -232<z<-160)
nstreet=len(trees)
for x,p in LUP+[(x,p) for x in LU for p in polys(pj(from_wkb(x['geometry']))) if p.intersects(W) and not p.within(W)]:
    if x['class']!='orchard': continue
    st=7.5;a=math.radians(rnd.randrange(0,90)); bx=p.intersection(W)
    if bx.is_empty: continue
    pq_=prep(bx.buffer(-2));mx,my=bx.centroid.coords[0];R=math.hypot(bx.bounds[2]-bx.bounds[0],bx.bounds[3]-bx.bounds[1])/2
    for u in np.arange(-R,R,st*1.4):
        for v in np.arange(-R,R,st*1.4):
            X=mx+u*math.cos(a)-v*math.sin(a)+rnd.uniform(-.7,.7);Y=my+u*math.sin(a)+v*math.cos(a)+rnd.uniform(-.7,.7);P=Point(X,Y)
            if pq_.contains(P) and not far.contains(P): trees.append((X,Y,0))
for x in r('land'):
    g=pj(from_wkb(x['geometry']))
    if x['class'] in('forest','scrub'):
        for p in polys(g.intersection(W)):
            b=p.bounds
            for _ in range(int(min(400,p.area/60))):
                P=Point(rnd.uniform(b[0],b[2]),rnd.uniform(b[1],b[3]))
                if p.contains(P) and not far.contains(P): trees.append((P.x,P.y,rnd.choice([1,1,8])))
for x in WAT:
    if x['class']=='stream':
        for l in lines(pj(from_wkb(x['geometry'])).intersection(W)):
            for u in np.arange(0,l.length,11):
                v=l.interpolate(u);P=Point(v.x+rnd.uniform(-5,5),v.y+rnd.uniform(-5,5))
                if not far.contains(P): trees.append((P.x,P.y,rnd.choice([1,2,10])))
if len(trees)>7000:
    a=[t for t in trees if t[2]!=0];b=[t for t in trees if t[2]==0];rnd.shuffle(b);b.sort(key=lambda t:math.hypot(t[0]+50,t[1]+100));trees=a+b[:max(0,7000-len(a))]
# ---------- postes e linhas elétricas, bancos, ecopontos
poles=[];wires=[]
for x in INF:
    g=pj(from_wkb(x['geometry']))
    if x['class']=='power_pole' and W.contains(g): poles.append([round(g.x*10),round(g.y*10)])
    if x['class'] in('minor_line','communication_line') and g.geom_type=='LineString' and g.intersects(W):
        for l in lines(g.intersection(W)):
            if l.length>8: wires.append([v for p in l.coords for v in(round(p[0]*10),round(p[1]*10))])
pt=lambda c:[[round(g.x*10),round(g.y*10)] for x in INF if x['class']==c for g in[pj(from_wkb(x['geometry'])).centroid] if W.contains(g)]
cross=[]
for x in INF:
    if x['class']=='crossing':
        g=pj(from_wkb(x['geometry']))
        if g.geom_type=='Point' and W.contains(g): cross.append([round(g.x*10),round(g.y*10)])
for a in[(345,-383),(640,-592),(263,-341),(272,-338),(452,-462),(468,-474),(662,-615),(682,-628)]+edits.CROSS:
    if not any(math.hypot(a[0]-c[0]/10,a[1]-c[1]/10)<9 for c in cross): cross.append([a[0]*10,a[1]*10])
# ---------- textura do chão
T=2048;s=T/SZ;im=Image.new('RGB',(T,T),(182,164,110));d=ImageDraw.Draw(im)
q=lambda p:((p[0]-X0)*s,(p[1]-Z0)*s)
def noise(sig,seed,amp):
    n=gaussian_filter(np.random.RandomState(seed).randn(T//4,T//4),sig,mode='wrap');n/=n.std();return np.asarray(Image.fromarray(n.astype('f')).resize((T,T),2))*amp
FC=[(188,166,102),(168,156,92),(150,150,84),(196,176,116),(158,138,90),(134,142,78)]
lup=sorted([(x,p) for x in LU for p in polys(pj(from_wkb(x['geometry']))) if p.intersects(W)],key=lambda t:-t[1].area)
for x,p in lup:
    c=x['class'];ex=[q(v) for v in p.exterior.coords];col=None
    if c in('farmland','meadow','greenfield'): col=rnd.choice(FC)
    elif c=='orchard': col=(170,146,98)
    elif c=='vineyard': col=(158,140,86)
    elif c in('grass','garden','park','village_green'): col=(112,136,70)
    elif c in('cemetery',): col=(190,184,170)
    elif c in('school','industrial','commercial'): col=(172,164,148)
    if col: d.polygon(ex,fill=col)
    if c=='vineyard':
        a=math.radians(rnd.randrange(0,90)); bx=p.intersection(W);mx,my=bx.centroid.coords[0];R=math.hypot(bx.bounds[2]-bx.bounds[0],bx.bounds[3]-bx.bounds[1])/2
        for u in np.arange(-R,R,4.2):
            for l in lines(bx.intersection(LineString([(mx+u*math.cos(a)-R*math.sin(a),my+u*math.sin(a)+R*math.cos(a)),(mx+u*math.cos(a)+R*math.sin(a),my+u*math.sin(a)-R*math.cos(a))]))): d.line([q(v) for v in l.coords],fill=(104,118,60),width=1)
for t in trees[nstreet:]:
    if t[2]==0: v=q(t);d.ellipse([v[0]-1.5,v[1]-1.5,v[0]+1.5,v[1]+1.5],fill=(112,112,70))
town=unary_union([k.buffer(16) for k in BP if k.area>40]).buffer(-7)
for p in polys(town):
    if p.area>1500: d.polygon([q(v) for v in p.exterior.coords],fill=(176,166,146))
# quintais e jardins entre as casas novas
yard=town.difference(OLD).difference(IND)
for p in polys(yard):
    b=p.bounds
    for _ in range(int(p.area/420)):
        X,Z=rnd.uniform(b[0],b[2]),rnd.uniform(b[1],b[3])
        if p.contains(Point(X,Z)) and not ph.contains(Point(X,Z)): v=q((X,Z));e=rnd.uniform(2,6);d.ellipse([v[0]-e,v[1]-e*.7,v[0]+e,v[1]+e*.7],fill=rnd.choice([(124,138,80),(140,140,88),(150,132,98)]))
for x,p in lup:
    if x['class'] in('garden','park','cemetery'): d.polygon([q(v) for v in p.exterior.coords],fill={'garden':(104,132,66),'park':(120,138,76),'cemetery':(190,184,170)}[x['class']])
for x in r('land'):
    g=pj(from_wkb(x['geometry']))
    if x['class'] in('forest','scrub'):
        for p in polys(g.intersection(W)): d.polygon([q(v) for v in p.exterior.coords],fill=(120,124,66))
for x in WAT:
    g=pj(from_wkb(x['geometry'])).intersection(W)
    if x['class'] in('stream','river','canal','drain'):
        for l in lines(g): d.line([q(v) for v in l.coords],fill=(98,122,70),width=4); d.line([q(v) for v in l.coords],fill=(84,112,112),width=1)
im=im.filter(ImageFilter.GaussianBlur(.8))
sh=Image.new('L',(T,T),0);sd=ImageDraw.Draw(sh)
for k in BP: sd.polygon([q(v) for v in k.buffer(.8).exterior.coords],fill=150)
sh=np.asarray(sh.filter(ImageFilter.GaussianBlur(1.6))).astype(float)/255
A=np.asarray(im).astype(float)*(1-.45*sh[...,None])+(noise(1.2,1,6)+noise(9,2,7))[...,None]
Image.fromarray(A.clip(0,255).astype('u1')).save(OUT+'ground.jpg',quality=84)
wat=[q for q in wat if not edits.FONTE.buffer(2).contains(Polygon([(q[i]/10,q[i+1]/10) for i in range(1,len(q)-1,2)]).centroid)]
wat.append([0]+[round(v*10) for c in list(edits.FONTE.exterior.coords)[:-1] for v in c])
fora=lambda L,b=0:[q for q in L if not edits.JARDIM.buffer(b).contains(Point(q[0]/10,q[1]/10))]
tw={'v':2,'x0':X0,'z0':Z0,'size':SZ,'n':N,'base':base,'h':[int(round((v-base)*50)) for v in H.ravel()],'names':names,'nodes':nodes,'roads':E_,'b':out,'walls':walls,'gw':gw,'gates':gt,'trees':[[round(a*10),round(b*10),c] for a,b,c in trees],'water':wat,'cross':cross,'q':Q,'pav':pavs,'nivel':nivel,'amar':amar,'kerb':kerbs,'areas':areas,'rects':rects,'parks':parks,'shops':shops,'hero':hero,'poles':poles,'wires':wires,'bench':fora(pt('bench')),'eco':pt('recycling'),'font':fora(pt('drinking_water')+pt('fountain'))}
json.dump(tw,open(OUT+'town.json','w'),separators=(',',':'),ensure_ascii=False,default=int)
import os;print('trees',len(trees),'poles',len(poles),'wires',len(wires),'json',os.path.getsize(OUT+'town.json'),'jpg',os.path.getsize(OUT+'ground.jpg'))
print({k:len(json.dumps(v,separators=(',',':'),default=int)) for k,v in tw.items() if len(json.dumps(v,default=int))>9000}); print(hero)
