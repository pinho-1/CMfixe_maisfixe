// O carro de demonstração só existe nesta cena. Nunca é enviado aos outros jogadores.
import { THREE as T, clamp, wrap } from './util.js';
import { Garage, Vehicle } from './vehicles.js';
import { buzina } from './habitaculo.js';

const raio=95, reta=300, largura=12;
const plano={circuito:true,H:()=>0,T0:()=>0};
export function limita(v) {
  const z=clamp(v.z,-reta,reta), r=Math.hypot(v.x,v.z-z);
  const d=r-raio, limite=largura-1.6;
  if(Math.abs(d)<=limite) return;
  const nx=Math.sign(d)*v.x/r, nz=Math.sign(d)*(v.z-z)/r;
  v.x-=nx*(Math.abs(d)-limite); v.z-=nz*(Math.abs(d)-limite);
  const impacto=Math.max(0,v.vx*nx+v.vz*nz);
  v.vx-=1.35*impacto*nx; v.vz-=1.35*impacto*nz;
}
function pista(scene) {
  scene.background=new T.Color(0x9dcdec);
  scene.fog=new T.Fog(0xcfe3ec,130,570);
  const sol=new T.DirectionalLight(0xffefd7,2.1);
  sol.position.set(6,9,4);
  scene.add(sol,new T.HemisphereLight(0xe4f6ff,0xa9957d,1.8));
  const cores=[0x434950,0xf5f2e7,0xd53530,0x89985f,0x233440,0x36664f].map(c=>new T.Color(c));
  const pos=[],rgb=[];
  function quad(a,b,c,d,k) {
    for(const p of [a,b,c,a,c,d]) { pos.push(...p); rgb.push(...cores[k].toArray()); }
  }
  quad([-900,-.05,-900],[900,-.05,-900],[900,-.05,900],[-900,-.05,900],3);
  // Duas retas de 600 m e duas curvas de raio constante.
  const curva=Math.PI*raio, volta=4*reta+2*curva;
  function ponto(s,r,y) {
    const lado=s>=volta/2?-1:1;
    s%=volta/2;
    const a=Math.max(0,s-2*reta)/raio;
    return [lado*(raio+r)*Math.cos(a),y,lado*(Math.min(s,2*reta)-reta+(raio+r)*Math.sin(a))];
  }
  for(let i=0;i<360;i++) {
    const p=(r,y=0)=>ponto(i*volta/360,r,y), q=(r,y=0)=>ponto((i+1)*volta/360,r,y);
    const linha=(a,b,k,y=.01)=>quad(p(a,y),p(b,y),q(b,y),q(a,y),k);
    linha(-12,12,0,0);
    if(i%2===0) linha(-.1,.1,1);
    for(const l of [-1,1]) {
      linha(l*10.4,l*10.65,1);
      linha(l*10.65,l*12,1+i%2);
      quad(p(l*12),q(l*12),q(l*12,.85),p(l*12,.85),i%8<4?4:1);
      if(i%4===0) {
        const r=l*(21+9*Math.sin(i*37)), h=6+3*Math.sin(i*11);
        const topo=p(r,h+2);
        for(const [a,b] of [[p(r-2),q(r-2)],[q(r-2),q(r+2)],[q(r+2),p(r+2)],[p(r+2),p(r-2)]])
          quad(a,b,topo,topo,5);
      }
    }
  }
  for(let i=-10;i<10;i++) for(let j=0;j<2;j++) {
    const a=raio+i,b=-220+j;
    quad([a,.025,b],[a+1,.025,b],[a+1,.025,b+1],[a,.025,b+1],(i+j)%2?1:4);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));
}
export class Circuito {
  constructor() {
    this.scene=new T.Scene(); pista(this.scene);
    this.cam=new T.PerspectiveCamera(60,1,.08,700);
    this.garage=new Garage(this.scene);
    this.sombra=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({transparent:true,opacity:.38,color:0x101020}));
    this.sombra.rotation.x=-Math.PI/2;
    this.scene.add(this.sombra);
    this.info=document.createElement('div'); this.info.id='provaMC';
    document.body.append(this.info);
  }
  inicia(G,t,cor) {
    const v=new Vehicle(t,raio,-250,0,plano,cor);
    v.driver={jog:true}; v.ensaio=true;
    G.busy=false; G.prova={v,tempo:60,yaw:0};
    G.keys.clear(); G.pressed.clear(); G.snd.engine(); G.snd.loops(0,0,0);
    document.body.classList.add('emProva');
  }
  tecla(G,k) {
    if(k==='KeyF'||k==='Escape') G.stand.termina();
    else if(k==='KeyH') buzina(G.snd,0);
  }
  passo(G,dt,draw) {
    const q=G.prova, v=q.v, c=this.cam;
    if(G.online.lig) G.online.tick(dt);
    if(G.prova!==q) return;
    if((q.tempo-=dt)<=0) return G.stand.termina();
    G.steerPlayer(dt,v); G.pressed.clear();
    if(G.prova!==q) return;
    const n=Math.ceil(dt*90);
    for(let i=0;i<n;i++) { v.step(dt/n,false); limita(v); }
    q.yaw+=wrap(v.h-q.yaw)*(1-Math.exp(-7*dt));
    const x=Math.sin(q.yaw), z=Math.cos(q.yaw), d=7+v.speed*.035;
    c.position.set(v.x-d*x,3.3,v.z-d*z);
    c.lookAt(v.x+4*x,1,v.z+4*z);
    c.aspect=G.cam.aspect; c.fov=60+Math.min(14,v.speed*.21); c.updateProjectionMatrix();
    G.snd.engine(v,true,[v],c); G.snd.loops(0,v.speed,v.skid);
    if(!draw) return;
    this.info.textContent='MirandaCar   ·   '+Math.ceil(q.tempo)+' s   ·   '+Math.round(v.speed*3.6)+' km/h   ·   F para sair';
    this.sombra.position.set(v.x,.032,v.z);
    this.sombra.scale.set(v.t.w*.72,v.t.half*1.95,1);
    this.sombra.rotation.order='YXZ'; this.sombra.rotation.y=v.h;
    this.garage.olho=c.position; this.garage.draw([v]);
    G.ren.setRenderTarget(null); G.ren.clear(); G.ren.render(this.scene,c);
  }
}
