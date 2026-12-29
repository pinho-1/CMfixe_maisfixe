// água: entrar a andar, perder o pé, nadar, mergulhar, ficar sem ar, voltar a cima, subir para o pontão, saltar da ponte, carro à água
const r=await p.evaluate(async()=>{ const C=await import('/js/caia.js'), o=[], P=G.P; const est=n=>{ const a=C.C.agua(P.x,P.z); o.push(`${n}: y=${P.y.toFixed(2)} nada=${P.nada||0} sub=${P.sub||0} vau=${(P.vau||0).toFixed(2)} ar=${(P.ar??1).toFixed(2)} hp=${P.hp.toFixed(0)} pose=${P.pose} so=${C.so(P.x,P.z).map(v=>v.toFixed(1))} agua=${a?a.fundo.toFixed(1):'-'} mv=${(P.mv||0).toFixed(1)} camy=${G.cam.position.y.toFixed(2)} sob=${G.sobA||0} fora=${P.air||0}`) };
 const poe=(s,q,y)=>{ const [x,z]=C.P(s,q); P.x=x;P.z=z;P.y=y??G.w.H(x,z,1e3);P.vx=P.vz=P.vy=0;P.air=0;P.nada=P.sub=0;P.setPose(null);P.ar=1;P.hp=100; G.cy=undefined; }; const rumo=(ds,dq)=>{ const [a,b]=C.P(0,0),[c,d]=C.P(ds,dq); G.camYaw=Math.atan2(c-a,d-b); }; const K=(...k)=>{ G.keys.clear(); k.forEach(q=>G.keys.add(q)); }; const anda=t=>{ sim(t); G.camera(1/30); G.render(1/30,false); };
 G.stars=0; poe(-66,-62); est('praia'); rumo(0,-1); K('KeyW'); anda(1.2); est('1.2s'); anda(1.6); est('2.8s'); anda(2); est('4.8s'); anda(3); est('7.8s');
 K('KeyW','ControlLeft'); anda(1.5); est('mergulha 1.5s'); K('KeyW'); G.camPitch=.6; anda(2); est('para baixo 2s'); K(); anda(3); est('parado 3s'); K('Space'); anda(2.5); est('sobe'); K(); anda(1); est('à tona');
 K('ControlLeft'); anda(20); est('20s fundo'); anda(20); est('40s'); K('Space'); anda(4); est('de volta'); K(); anda(2);
 // pontão
 const e=G.w.escadasAgua[1], [es,eq]=C.so(e.x,e.z), [ts,tq]=C.so(e.tx,e.tz); o.push('escada '+[es,eq,ts,tq].map(v=>v.toFixed(1))); poe(es+(es-ts)*1.2,eq+(eq-tq)*1.2,-3.3); anda(1); est('junto à escada'); G.pressed.add('Space'); K('Space'); anda(.1); K(); est('a subir'); anda(1.5); est('em cima');
 // salto da ponte para a albufeira
 poe(300,-5.2); est('ponte'); rumo(0,-1); K('KeyW','ShiftLeft'); G.pressed.add('Space'); anda(.3); est('0.3'); anda(.6); est('.9'); anda(.7); est('1.6'); anda(1.5); est('3.1'); K();
 // carro
 poe(-60,-56); { const VM=await import('/js/vehicles.js'), t=Object.keys(VM.TYPES)[0], [vx,vz]=C.P(-60,-60), v=new VM.Vehicle(t,vx,vz,0,G.w); v.h=G.camYaw; v.y=G.w.H(vx,vz); G.cars.push(v); v.vx=Math.sin(v.h)*26; v.vz=Math.cos(v.h)*26; for(let i=0;i<9;i++){ anda(i<3?.5:2.5); o.push('carro '+(i<3?.5*(i+1):1.5+2.5*(i-2))+`s y=${v.y.toFixed(2)} agua=${(v.agua||0).toFixed(1)} afog=${v.afogado||0} so=${C.so(v.x,v.z).map(q=>q.toFixed(0))} v=${v.speed.toFixed(1)}`); } }
 return o; }); r.forEach(l=>console.log(l));
