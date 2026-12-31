import { permiteAsa } from './tuningCatalog.js';
import { THREE } from './util.js';

export const rebaixo = v => v.t.m ? [0,.035,.065,.095][v.rebaixar||0]||0 : 0;
export const larguraExtra = v => v.t.m ? [0,.02,.042,.065][v.offsetRoda||0]||0 : 0;
export const camber=v=>v.t.m?[0,.05236,.12217,.20944][v.offsetRoda||0]||0:0;
const coresLED=[0,0x297fff,0x26ff79,0xef39ff,0xff293a,0xffb025,0xe5f7ff];

function halo(){
  const n=64, a=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const r=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2)),i=(y*n+x)*4;
    a[i]=a[i+1]=a[i+2]=255;a[i+3]=Math.round(155*Math.max(0,1-r)**1.35);
  }
  const t=new THREE.DataTexture(a,n,n);t.needsUpdate=true;return t;
}
// Uma única coleção por garagem, reutilizada tanto na vila como na pré-visualização.
export class TuningVisual{
  constructor(scene){
    const pool=(geo,mat,n)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.count=0;m.frustumCulled=false;scene.add(m);return m;};
    this.parts=pool(new THREE.BoxGeometry(1,1,1),new THREE.MeshPhongMaterial({shininess:65}),1200);
    this.parts.castShadow=this.parts.receiveShadow=true;
    this.luzes=pool(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),360);
    this.glow=pool(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:halo(),transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),100);
    this.glow.renderOrder=2;
    this.mat=new THREE.Matrix4();this.t=new THREE.Matrix4();this.r=new THREE.Matrix4();this.s=new THREE.Matrix4();this.cor=new THREE.Color();
  }
  begin(){for(const q of [this.parts,this.luzes,this.glow])q.count=0;}
  add(q,M,x,y,z,w,h,d,cor,ax=0,ay=0,az=0){
    if(q.count>=q.instanceMatrix.count)return;
    const A=this.mat.copy(M).multiply(this.t.makeTranslation(x,y,z));
    if(ax)A.multiply(this.r.makeRotationX(ax));if(ay)A.multiply(this.r.makeRotationY(ay));if(az)A.multiply(this.r.makeRotationZ(az));
    A.multiply(this.s.makeScale(w,h,d));q.setMatrixAt(q.count,A);q.setColorAt(q.count++,this.cor.set(cor));
  }
  draw(v,M){
    if(!v.t.m || v.hp<=0)return;
    const W=v.t.m.W,L=v.t.m.L, drop=rebaixo(v), part=(...args)=>this.add(this.parts,M,...args);
    const carbon=0x202327, base=v.col.getHex();
    if(v.spoiler&&permiteAsa(v)){
      const z=-L*(v.type==='skyline'?.43:.38), top=v.t.painel?.(z,0), y=Number.isFinite(top)?top:.83;
      const alto=[0,.09,.24,.39][v.spoiler], w=W*[0,.78,.91,.98][v.spoiler], depth=[0,.17,.22,.28][v.spoiler];
      for(const sign of [-1,1]){
        part(sign*w*.29,y+alto*.5,z,.055,alto,.13,carbon,0,0,-sign*.12);
        if(v.spoiler>1)part(sign*w*.49,y+alto+.008,z,.035,.105,depth+.045,carbon);
      }
      part(0,y+alto,z,w,.055,depth,v.spoiler===1?base:carbon,-.10);
      if(v.spoiler===3)part(0,y+alto-.105,z-.03,w*.88,.04,.16,carbon,-.09);
    }
    if(v.skirts){
      const jdm=['skyline','supra','rx7','z350','evo','impreza'].includes(v.type), ext=[0,.035,.06,jdm?.12:.085][v.skirts], h=[0,.07,.095,.12][v.skirts];
      for(const sign of [-1,1]){
        part(sign*(W/2-.025+ext/2),.20,-.025,ext+.08,h,L*.44,base);
        part(sign*(W/2-.025+ext/2),.155,-.025,ext+.1,.032,L*.46,carbon);
      }
      if(v.skirts>=2){part(0,.15,L*.43,W*.88,.055,.21,carbon);part(0,.17,-L*.43,W*.78,.055,.18,carbon);}
      if(v.skirts===3)for(const sign of [-1,1])part(sign*W*.36,.19,-L*.46,.055,.115,.25,carbon);
    }
    if(v.led&&coresLED[v.led]){
      const col=coresLED[v.led];
      for(const sign of [-1,1])this.add(this.luzes,M,sign*W*.43,.105+drop,-.015,.035,.025,L*.48,col);
      // A luz acompanha o piso e não altera as luzes de circulação do veículo.
      this.add(this.glow,M,0,.033+drop,0,W*1.6,1,L*.94,col);
    }
  }
  end(){for(const q of [this.parts,this.luzes,this.glow]){q.visible=q.count>0;if(q.count)q.instanceMatrix.needsUpdate=q.instanceColor.needsUpdate=true;}}
}
