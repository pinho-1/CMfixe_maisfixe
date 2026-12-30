// Gravações e atribuição em AUDIO.md. Uma descodificação de cada vez.
const ficheiros=[
  'f/fb/Mazda_2_-_engine_and_exhaust_sound_%28YouTube_3AZSUqSdUBI%29.opus',
  '0/0c/Volkswagen_Passat_B5_1.9_TDI_%28remapped%2C_185_hp%29_-_engine_and_exhaust_sound_%28YouTube_12P7SQ_48k4%29.opus',
  '0/08/Renault_Laguna_II_V6_-_engine_and_exhaust_sound_%28YouTube_F9eJ7lo4Zno%29.opus',
  '7/78/BMW_M1_-_engine_and_exhaust_sound_%28YouTube_7gVkkRConA4%29.opus',
  '2/21/Lexus_GS_F_-_engine_and_exhaust_sound_%28YouTube_AP2aZpKx2Fw%29.opus',
  '5/56/Ferrari_F40_-_engine_and_exhaust_sound_%28YouTube_yfF5gtwxBzY%29.opus',
  'a/a8/Lamborghini_Gallardo_LP550-2_with_Fi_Exhaust_-_engine_and_exhaust_sound_%28YouTube_LNT1slgKrkQ%29.opus',
  'd/d2/Ferrari_FF_-_engine_and_exhaust_sound_%28YouTube_PsNPUYhhWU0%29.opus',
];
export function familia(v,m) {
  if(v.t.bike || m.el) return -1;
  if(m.d) return 1;
  if(m.c>=12) return 7;
  if(m.c===10) return 6;
  if(m.c===8) return m.r>=7700 && v.type!=='aguia'?5:4;
  if(m.c===6) return m.n.includes('V6')?2:3;
  return 0;
}

// Procurar troços periódicos e estáveis. Evita silêncios, impulsos e ruído de vento.
export async function extrai(c,b) {
  const hz=b.sampleRate, a=b.getChannelData(0), pontos=[];
  const bloco=Math.floor(hz*.65), salto=Math.floor(hz/2000);
  const x=new Float32Array(Math.floor(bloco/salto));
  let pontosLidos=0;
  for(let i=bloco;i+bloco<a.length;i+=Math.floor(bloco/2)) {
    if(pontosLidos++%28===27) await new Promise(resolve=>setTimeout(resolve,0));
    let media=0;
    for(let j=0;j<x.length;j++) {
      let soma=0;
      for(let k=0;k<salto;k++) soma+=a[i+j*salto+k];
      x[j]=soma/salto; media+=x[j];
    }
    media/=x.length;
    let e=0;
    for(let j=0;j<x.length;j++){x[j]-=media;e+=x[j]*x[j];}
    if(e<.001) continue;
    let melhor=0, tom=0;
    for(let atraso=4;atraso<=64;atraso++) {
      let soma=0;
      for(let j=atraso;j<x.length;j+=2) soma+=x[j]*x[j-atraso];
      const corr=2*soma/e;
      if(corr>melhor){melhor=corr; tom=hz/(salto*atraso);}
    }
    if(melhor>.38) pontos.push({i,tom,nota:melhor**3*e**.22});
  }
  if(!pontos.length) throw Error('Sem ciclo estável');
  function ciclo(alto) {
    const peso=p=>p.nota*(alto?Math.min(2,p.tom/95):Math.min(2,120/p.tom));
    const {i}=pontos.reduce((p,q)=>peso(p)>peso(q)?p:q);
    const fade=Math.floor(hz*.09), n=bloco-fade;
    const loop=c.createBuffer(1,n,hz), dst=loop.getChannelData(0);
    let e=0,pico=0;
    for(let j=0;j<n;j++){
      const t=Math.min(1,j/fade);
      const y=dst[j]=j<fade?a[i+j]*t+a[i+j+n]*(1-t):a[i+j];
      e+=y*y; pico=Math.max(pico,Math.abs(y));
    }
    const ganho=Math.min(.18/Math.sqrt(e/n),.93/pico);
    for(let j=0;j<n;j++) dst[j]*=ganho;
    return {loop,i};
  }
  const baixo=ciclo(false), alto=ciclo(true);
  return baixo.i===alto.i?[baixo.loop]:[baixo.loop,alto.loop];
}

const cache=new Map();
let fila=Promise.resolve();
function pede(id,c) {
  if(cache.has(id)) return cache.get(id);
  cache.set(id,null);
  fila=fila.then(async()=>{
    const r=await fetch('https://upload.wikimedia.org/wikipedia/commons/'+ficheiros[id],
      {credentials:'omit',signal:AbortSignal.timeout(15000)});
    if(!r.ok) throw Error(r.status);
    const decoder=new OfflineAudioContext(1,1,22050);
    const b=await decoder.decodeAudioData(await r.arrayBuffer());
    cache.set(id,await extrai(c,b));
  }).catch(()=>{setTimeout(()=>cache.delete(id),120000);});
  return null;
}

export class Gravacao {
  constructor(c,out) {
    this.c=c; this.fontes=[];
    this.filtro=c.createBiquadFilter(); this.filtro.type='lowpass'; this.filtro.connect(out);
  }
  para() {
    const t=this.c.currentTime;
    for(const {a,g} of this.fontes) {
      g.gain.setTargetAtTime(0,t,.024); a.stop(t+.14);
    }
    this.fontes.length=0; this.id=null;
  }
  toca(v,m,q,vol,dop) {
    const id=familia(v,m), c=this.c,t=c.currentTime;
    if(id!==this.id && this.fontes.length) this.para();
    if(id<0) return false;
    const loops=pede(id,c);
    if(!loops) return false;
    if(!this.fontes.length) {
      this.id=id;
      this.fontes=loops.map(buffer=>{
        const a=c.createBufferSource(),g=c.createGain();
        a.buffer=buffer; a.loop=true; g.gain.value=0;
        a.connect(g); g.connect(this.filtro); a.start();
        return {a,g};
      });
    }
    const x=q.x,L=q.L, par=loops.length===2;
    const mistura=Math.max(0,Math.min(1,(x-.14)*1.6+L*.13));
    const tom=(m.c===16?.79:1)*(.92+(m.cv%17)*.008+(m.i-780)/4000);
    this.filtro.frequency.setTargetAtTime(750+3200*x+2600*L,t,.06);
    this.fontes.forEach(({a,g},i)=>{
      const taxa=par?(i?.52+1.02*x:.77+1.65*x):.68+1.53*x;
      a.playbackRate.setTargetAtTime(taxa*tom*dop,t,.045);
      const fator=par?Math.sqrt(i?mistura:1-mistura):1;
      g.gain.setTargetAtTime(vol*fator*(.18+.13*x+.16*L)*(q.ct?.66:1),t,.045);
    });
    return true;
  }
}
