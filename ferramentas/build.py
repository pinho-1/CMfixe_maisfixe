import pyarrow.parquet as pq, numpy as np, gzip, math, json, random, hashlib
from shapely import from_wkb, STRtree
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union, transform
from shapely.prepared import prep
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageDraw, ImageFilter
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
    return [g] if g.geom_type=='LineString' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='LineString']
rnd=random.Random(7)
# ---- height
N=224;CELL=SZ/N
h=np.frombuffer(gzip.open(D+'N39W008.hgt.gz').read(),'>i2').reshape(3601,3601).astype(float)
h=gaussian_filter(h[3300:3601,3000:3601],1.3)
gx,gz=np.meshgrid(X0+np.arange(N+1)*CELL,Z0+np.arange(N+1)*CELL)
lo=lon0+gx/kx; la=lat0-gz/ky
H=map_coordinates(h,[(40-la)*3600-3300,(lo+8)*3600-3000],order=1,mode='nearest')
H=gaussian_filter(H,1.5); base=235; print('H',H.min(),H.max())
# ---- roads
WD=dict(primary=8,secondary=7.6,tertiary=7,unclassified=6,residential=6,service=4,unknown=4,track=3.2,footway=1.8,path=1.5,steps=2,pedestrian=4)
DR={'primary','secondary','tertiary','unclassified','residential','service','unknown','track'}
B0=[]
for x in r('building'):
    if x['class'] in('roof','carport'): continue
    for p in polys(pj(from_wkb(x['geometry']))):
        if W.contains(p.centroid) and p.area>9: B0.append((x,p.buffer(0)))
bt=STRtree([p for _,p in B0]); bp=[p for _,p in B0]
nodes=[];nid={}
def node(c,p):
    if c not in nid: nid[c]=len(nodes); nodes.append([round(p[0]*10),round(p[1]*10)])
    return nid[c]
E_=[];names=[];rg=[]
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
        if (b-a)*L<.3: 
            continue
        pts=[g.interpolate(a*L).coords[0]]+[tuple(c[i]) for i in range(len(c)) if a*L+.2<cum[i]<b*L-.2]+[g.interpolate(b*L).coords[0]]
        l=LineString(pts)
        if not W.contains(l): 
            if not W.intersects(l): continue
            q=lines(W.intersection(l)); q=max(q,key=lambda k:k.length); 
            if q.length<5: continue
            pts2=list(q.coords)
            if Point(pts2[0]).distance(Point(pts[0]))>.5: ca=x['id']+'c'+str(a)
            if Point(pts2[-1]).distance(Point(pts[-1]))>.5: cb=x['id']+'d'+str(b)
            pts=pts2; l=q
        wd=WD.get(cl,4); sw=0
        if cl in DR and cl!='track':
            ds=[]
            for s in np.arange(2,max(l.length-1,2.1),4):
                p=l.interpolate(s); i=bt.nearest(p); ds.append(p.distance(bp[i]))
            clr=np.percentile(ds,25)*2 if ds else 99
            if clr<wd+1.2: wd=max(3.4,min(wd,clr-1.0))
            sw=max(0,min(1.8,(clr-wd)/2)) if clr<34 else 0
            if ow and cl in('primary','secondary','tertiary'): wd=min(wd,5.5)
        if n and n not in names: names.append(n)
        l2=l.simplify(.15); P=[v for q in list(l2.coords) for v in (round(q[0]*10),round(q[1]*10))]
        na,nb=node(ca,l.coords[0]),node(cb,l.coords[-1])
        E_.append([na,nb,cl,round(wd*10),round(sw*10),names.index(n) if n else -1,ow,P]); rg.append((l,cl,wd,sw))
# snap edges cut by tiny gaps: merge nodes < .6 m
print('edges',len(E_),'nodes',len(nodes))
drv=[(l,w) for l,c,w,s in rg if c in DR and c not in('track',)]
cut=unary_union([l.buffer(min(w/2,2.2),cap_style=2) for l,w in drv])
# ---- buildings
SPEC={'Igreja Matriz de Campo Maior','Câmara Municipal de Campo Maior','Coreto','Capela dos Ossos de Campo Maior'}
B=[];BP=[]
for x,p in B0:
    n=nm(x)
    if n in SPEC and n!='Capela dos Ossos de Campo Maior': continue
    if Polygon([(42,17),(38,39),(91,54),(98,30)]).contains(p.centroid): continue
    if cut.intersects(p): 
        q=polys(p.difference(cut)); q=[k for k in q if k.area>12]
        if not q: continue
        q=[max(q,key=lambda k:k.area)]
    else: q=[p]
    for k in q:
        k=k.simplify(.25)
        if k.geom_type!='Polygon' or k.area<9: continue
        k=Polygon(k.exterior); 
        if k.exterior.is_ccw: k=Polygon(list(k.exterior.coords)[::-1])
        B.append((x,k)); BP.append(k)
tr=STRtree(BP); rt=STRtree([l for l,c,w,s in rg if c in DR or c=='pedestrian']); rl=[l for l,c,w,s in rg if c in DR or c=='pedestrian']
rw=[w for l,c,w,s in rg if c in DR or c=='pedestrian']
old=Polygon([(-355,-60),(-210,-195),(-55,-160),(110,-150),(230,-40),(205,190),(60,290),(-13,405),(-170,440),(-255,255),(-310,150)])
out=[];cnt={0:0,1:0,2:0}
for i,(x,k) in enumerate(B):
    cl=x['class'];n=nm(x) or '';a=k.area;c=k.centroid
    ty=0
    if cl in('industrial','manufacture','commercial','retail','supermarket') or (a>700 and not old.contains(c)) or any(s in n for s in('Hutch','TECNI','Continente','Interm','FITO')): ty=1
    if cl in('school','public','office','stadium') or any(s in n for s in('Escola','Bombeiros','Centro','Loja do','GNR','Palác','Palacete','Convento','Museu','Hotel','Piscina','Caixa')): ty=2
    if cl in('church','chapel') or 'Ermida' in n or n.startswith('Igreja') : ty=4
    if a<26 and ty==0: ty=3
    rr=random.Random(int(hashlib.md5(f'{c.x:.0f},{c.y:.0f}'.encode()).hexdigest()[:8],16))
    if ty==0: hh=rr.choice([3.4,3.6,6.2,6.4,6.6] if old.contains(c) else [3.3,3.5,3.6,6.1,6.4])
    elif ty==1: hh=6.5+min(3,a/1500)
    elif ty==2: hh=7.2 
    elif ty==3: hh=2.6
    else: hh=8.5 if a>200 else 5.5
    if n=='Capela dos Ossos de Campo Maior': hh=7;ty=4
    if 'Flag Hotel' in n: hh=12.6
    if n=='Convento de Santo António' : hh=7.5
    if n.startswith('Bancada'): hh=4.5;ty=1
    if x['num_floors'] and ty in(0,2): hh=x['num_floors']*3+.3
    cs=list(k.exterior.coords)[:-1];fl=''
    for (ax,az),(bx,bz) in zip(cs,cs[1:]+cs[:1]):
        L=math.hypot(bx-ax,bz-az) or 1; mx,mz=(ax+bx)/2,(az+bz)/2
        nx,nz=-(bz-az)/L,(bx-ax)/L  # test outward
        if k.contains(Point(mx+nx*.15,mz+nz*.15)): nx,nz=-nx,-nz
        q=Point(mx+nx*.7,mz+nz*.7); f=1
        if any(j!=i and BP[j].contains(q) for j in tr.query(q)): f=0
        else:
            q0=Point(mx,mz); ray=LineString([q0,(mx+nx*11,mz+nz*11)])
            if any(rl[j].intersects(ray) for j in rt.query(ray)):
                if not any(j!=i and BP[j].intersects(LineString([q,(mx+nx*5,mz+nz*5)])) for j in tr.query(ray)): f=2
        cnt[f]+=1; fl+=str(f)
    mr=k.minimum_rotated_rectangle; mc=list(mr.exterior.coords); e1=(mc[1][0]-mc[0][0],mc[1][1]-mc[0][1]);e2=(mc[2][0]-mc[1][0],mc[2][1]-mc[1][1])
    l1,l2=math.hypot(*e1),math.hypot(*e2); e=e1 if l1>=l2 else e2
    ang=round(math.degrees(math.atan2(e[1],e[0]))); 
    out.append([ty,round(hh*10),ang,fl,[v for p in cs for v in(round(p[0]*10),round(p[1]*10))]])
print('buildings',len(out),'edges',cnt)
# ---- walls
walls=[];wcut=unary_union([l.buffer(max(3.2,w/2+.6),cap_style=2) for l,c,w,s in rg if c!='track'])
cast=Polygon([(-300,110),(-120,110),(-120,300),(-300,300)])
for x in r('infrastructure'):
    if x['class'] not in('city_wall','retaining_wall','wall','fence','hedge'): continue
    g=pj(from_wkb(x['geometry']))
    if not g.intersects(W): continue
    ls=lines(g) or [LineString(p.exterior.coords) for p in polys(g)]
    for l in ls:
        k=x['class']
        if k!='city_wall' and l.length<6: continue
        ty=dict(city_wall=1,retaining_wall=2,wall=2,fence=3,hedge=4)[k]
        if k=='city_wall' and cast.contains(l.centroid): ty=0
        if nm(x)=='Torre de Menagem': ty=5
        for q in lines(l.difference(wcut) if ty!=5 else l):
            q=q.simplify(.3)
            if q.length>2: walls.append([ty]+[v for p in q.coords for v in(round(p[0]*10),round(p[1]*10))])
print('walls',len(walls))
# ---- ground texture
T=2048;s=T/SZ;im=Image.new('RGB',(T,T),(176,158,104));d=ImageDraw.Draw(im)
q=lambda p:((p[0]-X0)*s,(p[1]-Z0)*s)
def noise(sig,seed,amp): 
    n=gaussian_filter(np.random.RandomState(seed).randn(T//4,T//4),sig,mode='wrap');n/=n.std();return np.asarray(Image.fromarray(n.astype('f')).resize((T,T),2))*amp
FC=[(188,166,102),(168,156,92),(150,150,84),(196,176,116),(158,138,90),(134,142,78)]
LU=r('land_use');trees=[]
lup=[(x,p) for x in LU for p in polys(pj(from_wkb(x['geometry']))) if p.intersects(W)]
lup.sort(key=lambda t:-t[1].area)
hard=unary_union([k.buffer(3) for k in BP]+[l.buffer(w/2+2.5) for l,c,w,_ in rg]);ph=prep(hard)
park=[]
for x,p in lup:
    c=x['class'];ex=[q(v) for v in p.exterior.coords]
    col=None
    if c in('farmland','meadow','greenfield'): col=rnd.choice(FC)
    elif c=='orchard': col=(170,146,98)
    elif c=='vineyard': col=(158,140,86)
    elif c in('grass','garden','park','village_green'): col=(112,136,70)
    elif c=='pitch': col=(86,140,66) if p.area>3000 else (70,110,120)
    elif c in('pedestrian','plaza'): col=(178,174,166)
    elif c in('track',): col=(166,92,66)
    elif c in('cemetery',): col=(190,184,170)
    elif c in('school','industrial','commercial'): col=(172,164,148)
    if col: d.polygon(ex,fill=col)
    if c in('garden','park'): park.append(p)
    if c in('orchard','vineyard'):
        st=7.5 if c=='orchard' else 3
        a=math.radians(rnd.randrange(0,90)); bx=p.intersection(W)
        if bx.is_empty: continue
        pp=prep(bx.buffer(-2));mx,my=bx.centroid.coords[0];R=math.hypot(bx.bounds[2]-bx.bounds[0],bx.bounds[3]-bx.bounds[1])/2
        for u in np.arange(-R,R,st*1.4):
            if c=='vineyard':
                L=bx.intersection(LineString([(mx+u*math.cos(a)-R*math.sin(a),my+u*math.sin(a)+R*math.cos(a)),(mx+u*math.cos(a)+R*math.sin(a),my+u*math.sin(a)-R*math.cos(a))]))
                for l in lines(L): d.line([q(v) for v in l.coords],fill=(104,118,60),width=1)
                continue
            for v in np.arange(-R,R,st*1.4):
                X=mx+u*math.cos(a)-v*math.sin(a)+rnd.uniform(-.7,.7);Y=my+u*math.sin(a)+v*math.cos(a)+rnd.uniform(-.7,.7);P=Point(X,Y)
                if pp.contains(P) and not ph.contains(P):
                    trees.append((X,Y,0));t=q((X,Y));d.ellipse([t[0]-1.5,t[1]-1.5,t[0]+1.5,t[1]+1.5],fill=(112,112,70))
town=unary_union([k.buffer(16) for k in BP if k.area>40]).buffer(-7)
for p in polys(town): 
    if p.area>1500: d.polygon([q(v) for v in p.exterior.coords],fill=(186,174,150))
for x,p in lup:
    if x['class'] in('garden','park','pitch','pedestrian','plaza','track','cemetery'):
        d.polygon([q(v) for v in p.exterior.coords],fill={'garden':(112,136,70),'park':(120,138,76),'pitch':(86,140,66) if p.area>3000 else (70,110,120),'track':(166,92,66),'cemetery':(190,184,170)}.get(x['class'],(178,174,166)))
for x in r('land'):
    g=pj(from_wkb(x['geometry']))
    if x['class'] in('forest','scrub'):
        for p in polys(g):
            p=p.intersection(W)
            for p in polys(p):
                d.polygon([q(v) for v in p.exterior.coords],fill=(120,124,66)); b=p.bounds
                for _ in range(int(min(400,p.area/60))):
                    P=Point(rnd.uniform(b[0],b[2]),rnd.uniform(b[1],b[3]))
                    if p.contains(P) and not ph.contains(P): trees.append((P.x,P.y,rnd.choice([1,1,2])))
    elif x['class']=='tree' and W.contains(g): trees.append((g.x,g.y,3))
    elif x['class']=='tree_row' and W.contains(g):
        for l in lines(g):
            for u in np.arange(0,l.length,6): v=l.interpolate(u); trees.append((v.x,v.y,3))
wat=[]
for x in r('water'):
    g=pj(from_wkb(x['geometry'])).intersection(W)
    if x['class'] in('stream','river','canal','drain'):
        for l in lines(g): d.line([q(v) for v in l.coords],fill=(98,122,70),width=4); d.line([q(v) for v in l.coords],fill=(84,112,112),width=1)
        if x['class']=='stream':
            for l in lines(g):
                for u in np.arange(0,l.length,11):
                    v=l.interpolate(u);P=Point(v.x+rnd.uniform(-5,5),v.y+rnd.uniform(-5,5))
                    if not ph.contains(P): trees.append((P.x,P.y,rnd.choice([1,2,2])))
    else:
        for p in polys(g): 
            d.polygon([q(v) for v in p.exterior.coords],fill=(70,150,180))
            if p.area>12: wat.append([v for t in list(p.simplify(.4).exterior.coords)[:-1] for v in(round(t[0]*10),round(t[1]*10))])
for p in park:
    b=p.bounds
    for _ in range(int(p.area/70)):
        P=Point(rnd.uniform(b[0],b[2]),rnd.uniform(b[1],b[3]))
        if p.contains(P) and not ph.contains(P) and W.contains(P): trees.append((P.x,P.y,rnd.choice([3,3,1,4])))
im=im.filter(ImageFilter.GaussianBlur(.8))
sh=Image.new('L',(T,T),0);sd=ImageDraw.Draw(sh)
for k in BP: sd.polygon([q(v) for v in k.buffer(.8).exterior.coords],fill=150)
sh=np.asarray(sh.filter(ImageFilter.GaussianBlur(1.6))).astype(float)/255
A=np.asarray(im).astype(float)*(1-.45*sh[...,None])+(noise(1.2,1,6)+noise(9,2,7))[...,None]
Image.fromarray(A.clip(0,255).astype('u1')).save(OUT+'ground.jpg',quality=84)
trees=[t for t in trees if W.contains(Point(t[0],t[1])) and not (t[2]==3 and any(BP[j].distance(Point(t[0],t[1]))<1 for j in tr.query(Point(t[0],t[1]).buffer(1))))]
if len(trees)>7000:
    a=[t for t in trees if t[2]!=0];b=[t for t in trees if t[2]==0];rnd.shuffle(b);b.sort(key=lambda t:math.hypot(t[0]+50,t[1]+100));trees=a+b[:max(0,7000-len(a))]
cross=[]
for x in r('infrastructure'):
    if x['class']=='crossing':
        g=pj(from_wkb(x['geometry']))
        if g.geom_type=='Point' and W.contains(g): cross.append([round(g.x*10),round(g.y*10)])
town_={'v':1,'x0':X0,'z0':Z0,'size':SZ,'n':N,'base':base,'h':[int(round((v-base)*50)) for v in H.ravel()],'names':names,'nodes':nodes,'roads':E_,'b':out,'walls':walls,'trees':[[round(a*10),round(b*10),c] for a,b,c in trees],'water':wat,'cross':cross}
json.dump(town_,open(OUT+'town.json','w'),separators=(',',':'),ensure_ascii=False)
import os;print('trees',len(trees),'json',os.path.getsize(OUT+'town.json'),'jpg',os.path.getsize(OUT+'ground.jpg'))
