// Centro de Saúde: a pé, da rua a cada sala dos dois pisos (com a altura de quem anda)
console.log(await p.evaluate(()=>{ const w=G.w, R=.3, S=.15, X=(u,d)=>[260+u,-790-d], out=[]; G.P.x=262; G.P.z=-800; sim(.5);
 const [x0,z0]=X(10.2,9.6), y0=w.H(x0,z0), alvos={rua:null,hall:[9.4,12],fisio:[20,18],'gab 2':[9.6,24.8],enferm:[15.5,24],vacina:[15.3,32],espera2:[9.6,36.5],corredor:[20,36],triagem:null,urg:[18.5,43],trat:[20,44],'cima corredor':[20,33,1],'cima reuniões':[21,16,1],'cima infantil':[20,22,1],'cima materna':[20,28,1]};
 const K=new Map(), f=[[0,0,y0]], ch=(a,b,y)=>a+','+b+','+Math.round((y-60)/1.6); K.set(ch(0,0,y0),1); let rua=0, cima=0;
 for(let i=0;i<f.length&&i<200000;i++){ const [a,b,y]=f[i], x=x0+a*S, z=z0+b*S; if(w.naRua(x,z,-.4)) rua++; if(y>70) cima++; for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){ const A=a+c,B=b+d; { const u=x0+A*S-260,d=-790-(z0+B*S); if(u<3||u>27||d<6||d>52) continue; } const X1=x0+A*S,Z1=z0+B*S,Y=w.H(X1,Z1,y); if(Y-y>.5||y-Y>1.2) continue; const k=ch(A,B,Y); if(K.has(k)||w.push(X1,Z1,R,Math.max(y,Y)+.2).n) continue; K.set(k,1); f.push([A,B,Y]); } }
 out.push('casas '+f.length+' rua '+rua+' em cima '+cima); const naSala=(u0,u1,d0,d1,t)=>f.filter(([a,b,y])=>{const u=x0+a*S-260,d=-(z0+b*S)-790; return u>u0&&u<u1&&d>d0&&d<d1&&(t?y>70:y<69);}).length;
 // mapa em texto dos dois pisos
 for(const t of [0,1]){ const M=new Set(f.filter(q=>t?q[2]>69.2:q[2]<=69.2).map(q=>q[0]+','+q[1])); const L=[]; for(let d=56;d>=6;d-=.9){ let l=''; for(let u=3;u<=27;u+=.4){ const [X1,Z1]=X(u,d); l+=M.has(Math.round((X1-x0)/S)+','+Math.round((Z1-z0)/S))?'.':'#'; } L.push(d.toFixed(1).padStart(5)+' '+l); } out.push('PISO '+t+'\n'+L.join('\n')); }

 for(const n of (w.fixos||[]).concat([])) out.push(`pessoa ${n.x.toFixed(1)},${n.z.toFixed(1)} choca:${w.push(n.x,n.z,.25,n.y+.2).n} H:${w.H(n.x,n.z,n.y).toFixed(2)} y:${n.y}`);
 return out.join('\n'); }));
