# pontos para olhar ao longo de uma rua: rota.py "Nome" [passo]
import json,sys,math
from shapely.geometry import LineString
from shapely.ops import linemerge
T=json.load(open('/home/user/data/town_v2.json')); n=sys.argv[1]; st=float(sys.argv[2]) if len(sys.argv)>2 else 28; ND=T['nodes']; N=T['names']; L=[]
for r in T['roads']:
    if r[5]>=0 and N[r[5]]==n:
        c=r[7]; L.append(LineString([(c[k]/10,c[k+1]/10) for k in range(0,len(c),2)]))
m=linemerge(L) if len(L)>1 else L[0]; G=list(m.geoms) if hasattr(m,'geoms') else [m]
for g in sorted(G,key=lambda g:-g.length):
    if g.length<18: continue
    k=max(1,round(g.length/st)); print(f'-- {g.length:.0f} m')
    for i in range(k):
        s=g.length*(i+.5)/k-8; s=max(0,s); a=g.interpolate(s); b=g.interpolate(min(g.length,s+16)); a2=g.interpolate(max(0,min(g.length,s+16)-16)); h=math.degrees(math.atan2(b.x-a2.x,-(b.y-a2.y)))%360
        print(f'{39.0128-a.y/110990:.6f},{-7.0695+a.x/86498:.6f} h{h:.0f}  ({a.x:.0f},{a.y:.0f})')
