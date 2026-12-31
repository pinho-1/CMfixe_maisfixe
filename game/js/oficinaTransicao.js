import { wrap } from './util.js';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
export function iniciaOficina(G,v,s,abre){
  if(G.oficinaSessao||G.oficina||v.ensaio||v.hp<=0||v.speed>1||v.cp||v.air)return G.hud.toast('Imobiliza o veículo antes de abrir a oficina.');
  if(!s.portal)return abre(G,v,s.name);
  const a={x:v.x,y:v.y,z:v.z,h:v.h,pitch:v.pitch,roll:v.roll,spin:v.spin};
  const fade=document.createElement('div');Object.assign(fade.style,{position:'fixed',inset:'0',background:'#0a0d11',opacity:0,pointerEvents:'none',zIndex:9999});document.body.append(fade);
  G.oficinaSessao={v,s,a,abre,fade,t:0,phase:'entrada',cam:G.cam.position.clone(),rot:G.cam.quaternion.clone()};
  v.cruise=0;v.thr=0;v.hand=1;v.v=0;v.vx=0;v.vz=0;v.lat=0;G.busy=true;document.body.classList.add('naBox');G.keys.clear();G.pressed.clear();document.exitPointerLock?.();
}
export function terminaOficina(G,desenha){
  const q=G.oficinaSessao;if(!q)return false;
  document.body.classList.add('naBox');q.phase='saidaDentro';q.t=0;q.dentro=desenha;return true;
}
export function cancelaOficina(G){
  const q=G.oficinaSessao;if(!q)return;
  Object.assign(q.v,q.a);q.s.portal.porta?.setOpen(0);q.fade.remove();document.body.classList.remove('naBox');G.oficinaSessao=null;G.keys.clear();G.pressed.clear();G.busy=false;
  G.cam.position.copy(q.cam);G.cam.quaternion.copy(q.rot);
}
export function passoOficina(G,dt,draw){
  const q=G.oficinaSessao;if(!q)return;
  const {v,s,a,fade}=q;G.keys.clear();G.pressed.clear();
  if(G.veh!==v||G.state!=='play'){cancelaOficina(G);return;}
  if(G.online.lig)G.online.tick(dt);
  G.snd.engine(v,true,[],G.cam);G.snd.loops(0,0,0);
  q.t+=dt;
  if(q.phase==='menu'){if(G.oficina?.open){if(draw)G.oficina.pinta(dt);}else terminaOficina(G,null);return;}
  if(q.phase==='saidaDentro'){
    if(draw&&q.dentro)q.dentro(q.t);
    if(q.t>=1.8){q.phase='saida';q.t=0;fade.style.opacity=1;}return;
  }
  const entrada=q.phase==='entrada',u=Math.min(1,q.t/3.3),p=s.portal;
  const t=smooth(entrada?(u-.23)/.77:1-u/.78);p.porta?.setOpen(entrada?smooth(u/.23):1-smooth((u-.78)/.22));
  // A pose cinemática existe apenas durante o desenho: nunca é gravada nem participa em colisões.
  const recuo=p.porta?-2.1:.35,alvoX=p.x+p.nx*recuo,alvoZ=p.z+p.nz*recuo;
  const ax=mix(a.x,alvoX,t),az=mix(a.z,alvoZ,t);
  const h=a.h+wrap(s.h-a.h)*smooth(t*2);
  Object.assign(v,{x:ax,z:az,y:mix(a.y,p.porta?.y??G.w.H(alvoX,alvoZ),t),h,pitch:0,roll:0,spin:a.spin+Math.hypot(ax-a.x,az-a.z)});
  try{
    const cx=p.x+p.nx*8-p.nz*4.5,cz=p.z+p.nz*8+p.nx*4.5;
    G.cam.position.set(cx,G.w.H(cx,cz)+3.0,cz);G.cam.lookAt(mix(ax,p.x,.24),v.y+.85,mix(az,p.z,.24));
    fade.style.opacity=String(smooth((t-(p.porta ? .82 : .75))/.18));
    if(draw)G.render(dt,draw);
  }finally{Object.assign(v,a);}
  if(u>=1){
    if(entrada){fade.style.opacity=0;q.phase='menu';q.t=0;q.abre(G,v,s.name);if(!G.oficina)cancelaOficina(G);}
    else{cancelaOficina(G);if(!document.body.classList.contains('touch'))try{document.querySelector('#c').requestPointerLock?.()?.catch?.(()=>{});}catch{}}
  }
}
