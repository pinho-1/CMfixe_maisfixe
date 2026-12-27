// percorre a linha da corrida em partes: K0=ponto inicial, K1=ponto final; diz onde bate e onde pára
const K0=+process.env.K0||0,K1=+process.env.K1||4,MX=+process.env.MX||25;
await p.evaluate(()=>{G.begin(false);G.intro=0;sim(.4)}); await p.evaluate(async()=>{window.D=await import('./js/vehicles.js')});
const src=(await import('fs')).readFileSync('/home/user/game/js/missions.js','utf8').match(/const LOOP = (\[\[.*\]\]);/)[1];
log(await p.evaluate(([L,K0,K1,MX])=>{const w=G.w,H=Math.hypot; G.crime=()=>{}; G.fresh=0; const CP=L.map(([x,z])=>{const n=w.nearRoad(x,z,r=>r.drive&&r.w>4.6&&r.cls!=='track',200),p=n.r.pts[n.i];return{x:p.x,z:p.z}}); const o=[]; 
 for(let k=K0;k<K1&&k<CP.length-1;k++){const q=w.route(CP[k].x,CP[k].z,CP[k+1].x,CP[k+1].z); if(!q){o.push(k+' sem rota');continue} const pts=w.routePts(q,CP[k+1].x,CP[k+1].z,.4); const a=pts[0],b=pts[Math.min(3,pts.length-1)],h=Math.atan2(b.x-a.x,b.z-a.z); const v=G.spawnVeh('falcao',a.x,a.z,h,0xe0a818); v.tough=.15; G.P.x=a.x+1;G.P.z=a.z;G.P.y=w.H(a.x,a.z); G.enter(v); if(!G.P.car&&!G.car) {} let t=0,cr=[],st=0,last=0; 
  G.steerPlayer=(dt,q)=>{D.drive(q,dt,pts,{max:MX,race:1});Object.assign(G.P,{x:q.x,z:q.z,y:q.y}); if(q.crash>4&&t-last>1){last=t;cr.push(t.toFixed(0)+'s@'+q.x.toFixed(0)+','+q.z.toFixed(0)+(q.hitObj?':'+q.hitObj:''))} }; const n0=pts.length;
  while(t<90&&H(v.x-CP[k+1].x,v.z-CP[k+1].z)>12){G.frame(1/20,false);t+=1/20;} o.push(k+'>'+(k+1)+' '+t.toFixed(0)+'s '+(t>=90?'PAROU em '+v.x.toFixed(0)+','+v.z.toFixed(0)+' falta '+pts.length+'/'+n0:'ok')+' batidas '+cr.length+' '+cr.slice(0,8).join(' ')); G.exit&&G.exit(); G.removeVeh&&G.removeVeh(v);}
 return o.join('\n')},[JSON.parse(src),K0,K1,MX]));
