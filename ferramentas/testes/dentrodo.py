# pontos dentro de um museu para o vista.sh: python3 dentrodo.py nome "u,d,rumo[,alt[,incl[,fov]]];..."  (rumo 0 = para dentro, 90 = para +u)
import sys,math
F=dict(assento=((-244.1,9.5),(-265.4,-24.3)),oliva=((-225.7,-12.1),(-196,14.7)),fort=((-208,142.2),(-250,128.2)),sacra=((-200.8,-103.1),(-196.5,-107.9)),ossos=((-29.59,8.33),(-23.62,11.48)),beatriz=((-116.2,175.8),(-109.6,181.2)))
(a,b),(c,d)=F[sys.argv[1]];L=math.hypot(c-a,d-b);x,z=(c-a)/L,(d-b)/L;nx,nz=z,-x;o=[]
for s in sys.argv[2].split(';'):
    v=[float(i) for i in s.split(',')]+[1.6,0,85][max(0,s.count(',')-2):]
    u,e,h,al,pt,f=v[:6];r=math.radians(h);X,Z=nx*math.cos(r)+x*math.sin(r),nz*math.cos(r)+z*math.sin(r)
    o.append('%.2f,+%.2f,%.2f,%.0f,%g,%g'%(a+x*u+nx*e,al,b+z*u+nz*e,math.degrees(math.atan2(X,-Z))%360,pt,f))
print(';'.join(o))
