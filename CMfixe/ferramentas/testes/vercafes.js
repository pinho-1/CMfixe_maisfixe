// confere cada café: peças em cima dos vãos, chão da sala acima do terreno, mesas postas, fundo livre
const r=await p.evaluate(()=>{const w=G.w,o=[];for(const s of w.shopAt){if(!s.cafe)continue;const K=s.cafe,f=s.f,L=[];
 for(const [n,u,d] of K.m||[]) if(d<.2&&n!=='carac'){const m=n==='bandeiras'?.45:.28;for(const j of s.J)if(u+m>j.a-(K.mold?.13:.02)&&u-m<j.b+(K.mold?.13:.02))L.push(n+' tapa '+j.t+j.a.toFixed(2)+'-'+j.b.toFixed(2));if(u-m<.05||u+m>f.L-.05)L.push(n+' fora da parede '+u+'/'+f.L.toFixed(1))}
 for(const q of w.shopAt)if(q!==s&&q.f===f&&q.b>s.a-.1&&q.a<s.b+.1)L.push('por cima de '+q.text);
 let h=-9,hd=0;for(let u=s.a-.6;u<=s.b+.6;u+=.4)for(let d=.3;d<4;d+=.4){const x=f.x(u,-d),z=f.z(u,-d);if(!w.inPoly(x,z,w.B[w.T.shops[s.i][2]]?.P||[]))continue;const v=w.T0(x,z)+.06-s.N;if(v>h){h=v;hd=d}}
 const c=w.seats.filter(q=>Math.hypot(q[0]-f.x((s.a+s.b)/2,2),q[1]-f.z((s.a+s.b)/2,2))<9).length;
 o.push([s.i,s.text,'vãos',s.a.toFixed(2),s.b.toFixed(2),'de',f.L.toFixed(1),'chão-terreno',h.toFixed(2),'a',hd.toFixed(1),'mesas',c+'/'+(K.e?.n||0),L.join(' | ')].join(' '))}return o}); log(r.join('\n'));
