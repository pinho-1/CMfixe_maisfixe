import { THREE as T } from './util.js';
import { Garage } from './vehicles.js';

export class Box {
  constructor() {
    const s=this.scene=new T.Scene();
    this.camera=new T.PerspectiveCamera(36,1,.07,60);
    this.garage=new Garage(s);
    s.background=new T.Color(0x151d27);
    const luz=(x,y,z,cor,int)=>{
      const l=new T.DirectionalLight(cor,int); l.position.set(x,y,z); s.add(l);
    };
    luz(5,8,2,0xfff3df,2.1); luz(-4,4,-5,0xb6d5ff,2.8);
    s.add(new T.HemisphereLight(0xe4eeff,0xa39482,1.3));
    const bloco=(x,y,z,w,h,d,color,aceso=false)=>{
      const mat=aceso?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:30});
      const obj=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
      obj.position.set(x,y,z); s.add(obj); return obj;
    };
    const metal=0x202830,aco=0x46525c,laranja=0xffac41;
    bloco(0,-.12,0,24,.24,27,0x535b62);
    bloco(0,6,0,24,.2,27,metal);
    for(let i=-6;i<=6;i++){
      bloco(i*1.7,.002,0,.013,.004,26,metal);
      bloco(0,.002,i*1.7,23,.004,.013,metal);
    }
    for(const l of [-1,1]){
      bloco(10*l,3,0,.3,6,26,aco);
      bloco(0,3,l*11,20,6,.25,metal);
      bloco(0,2.3,l*10.8,20,.14,.08,laranja);
      bloco(1.7*l,.008,0,.075,.01,7.6,laranja);
      bloco(1.1*l,.008,3.8,1.26,.01,.075,laranja);
      for(let j=-2;j<=2;j++){
        bloco(l*9.7,3,j*4,.42,6,.38,metal);
        bloco(l*9.44,2.8,j*4,.055,3.7,.13,0xe1f6ff,true);
        bloco(l*2.7,5.75,j*4,.28,.08,3.2,0xe8f7ff,true);
      }
      for(let j=-1;j<=1;j++){
        bloco(l*8.6,.67,j*2.2,1.2,1.34,2,0x9f3823);
        for(let k=1;k<=5;k++) bloco(l*7.99,k*.22,j*2.2,.04,.04,1.84,metal);
      }
      for(let i=0;i<4;i++){
        const pneu=new T.Mesh(new T.TorusGeometry(.36,.135,12,32),new T.MeshPhongMaterial({color:0x151618}));
        pneu.rotation.x=Math.PI/2; pneu.position.set(l*5,.135+.26*i,-7); s.add(pneu);
      }
      bloco(l*3.2,2,-9,.45,4,.5,aco);
      bloco(l*3.2,2,-8.7,.13,3.7,.1,laranja,true);
    }
    this.portao=bloco(0,2,-9,6,4,.18,0x566270);
    for(let i=0;i<16;i++) {
      const barra=bloco(0,i*.25-2,.11,6,.03,.03,metal);
      this.portao.add(barra);
    }
    const tela=document.createElement('canvas'); tela.width=tela.height=128;
    const ctx=tela.getContext('2d'),g=ctx.createRadialGradient(64,64,5,64,64,64);
    g.addColorStop(0,'#000e');g.addColorStop(.63,'#000b');g.addColorStop(1,'#0000');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    this.sombra=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(tela),transparent:true,depthWrite:false}));
    this.sombra.rotation.x=-Math.PI/2; s.add(this.sombra);
  }
  desenha(G,v,t,angulo,zoom,saida=false) {
    const c=this.camera, u=Math.min(1,t/1.8), e=saida?1-u*u:1-(1-u)**2;
    v.z=-10*(1-e); v.spin=v.z;
    this.portao.position.y=2+Math.min(1,t*3)*4;
    this.sombra.scale.set(v.t.w*1.95,v.t.half*5.2,1);
    this.sombra.position.set(0,.025,v.z);
    const w=innerWidth,h=innerHeight,movel=w<=740;
    const lado=saida?0:movel?0:Math.min(455,w*.39), altura=saida?0:movel?h*.45:0;
    const alvo=angulo*e+.18*(1-e), comp=v.t.m?.L||v.t.half*2+1.6;
    const d=Math.max(4.5,comp*1.32,comp*2.12*h/(w-lado))*zoom;
    c.aspect=w/h;
    c.setViewOffset(w,h,-lado/2,-altura/2,w,h);
    c.position.set(Math.sin(alvo)*d,1.15+d*.19,v.z+Math.cos(alvo)*d+6*(1-e));
    c.lookAt(0,v.t.bike?.6:.78,v.z);
    this.garage.olho=c.position; this.garage.draw([v]);
    G.ren.setRenderTarget(null); G.ren.clear(); G.ren.render(this.scene,c);
  }
}
