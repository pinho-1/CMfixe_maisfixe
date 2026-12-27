# que edifícios do jogo ficam à vista num sítio do Street View: olha.py LAT LON HEADING [PITCH]
import json,sys,math
T=json.load(open('/home/user/data/town_v2.json')); la,lo,hd=map(float,sys.argv[1:4]); pt=float(sys.argv[4]) if len(sys.argv)>4 else 8
X=(lo+7.0695)*86498; Z=-(la-39.0128)*110990; f=298.5; N=T['names']; hero={v:k for k,v in T['hero'].items()}
E=[]
for i,b in enumerate(T['b']):
    c=b[4]; n=len(c)//2; P=[(c[2*k]/10,c[2*k+1]/10) for k in range(n)]
    if min(math.hypot(p[0]-X,p[1]-Z) for p in P)>75: continue
    for k in range(n): E.append((i,k,P[k],P[(k+1)%n]))
def ray(a):
    dx,dz=math.sin(a),-math.cos(a); best=None
    for i,k,p,q in E:
        ex,ez=q[0]-p[0],q[1]-p[1]; d=dx*ez-dz*ex
        if abs(d)<1e-9: continue
        wx,wz=p[0]-X,p[1]-Z; t=(wx*ez-wz*ex)/d; u=(wx*dz-wz*dx)/d
        if t>.3 and t<70 and -1e-6<=u<=1+1e-6 and (best is None or t<best[0]): best=(t,i,k,u)
    return best
runs=[]
for px in range(4,896,8):
    r=math.atan((px-448)*math.cos(math.radians(pt))/f)+math.radians(hd); h=ray(r)
    if not h: continue
    if runs and runs[-1][0]==(h[1],h[2]) and px-runs[-1][2]<=16: runs[-1][2]=px; runs[-1][3].append(h[0])
    else: runs.append([(h[1],h[2]),px,px,[h[0]]])
print(f'x={X:.1f} z={Z:.1f} h={hd}')
for (i,k),a,b,d in runs:
    if b-a<16: continue
    B=T['b'][i]; c=B[4]; n=len(c)//2; p=(c[2*k]/10,c[2*k+1]/10); q=(c[2*((k+1)%n)]/10,c[2*((k+1)%n)+1]/10)
    st=''
    if B[3][k]=='2':
        j=B[3][:k].count('2'); st=N[B[5][4*j]] if B[5][4*j]>=0 else '-'
    print(f'{a:4d}-{b:<4d} {i}/{k} L{math.hypot(q[0]-p[0],q[1]-p[1]):.0f} d{sum(d)/len(d):.0f} t{B[0]} h{B[1]/10:.1f} f{B[3][k]} {st} {hero.get(i,"")}')
