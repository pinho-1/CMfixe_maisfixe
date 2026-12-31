// Ficheiros mono locais, recortados de gravações reais. Créditos em AUDIO.md.
const cache=new Map();
export function amostra(c,nome) {
  if(!cache.has(nome)){
    const url=new URL('../audio/'+nome+'.wav',import.meta.url);
    cache.set(nome,fetch(url).then(r=>{
      if(!r.ok) throw Error(r.status);
      return r.arrayBuffer();
    }).then(data=>c.decodeAudioData(data)).catch(()=>{
      setTimeout(()=>cache.delete(nome),30000);
      return null;
    }));
  }
  return cache.get(nome);
}
export function familia(v,m) {
  if(v.t.bike || m.el || v.type==='skyline') return -1; // evita o loop de seis cilindros que não corresponde ao Skyline
  if(m.d) return 1;
  if(m.c>=12) return 7;
  if(m.c===10) return 6;
  if(m.c===8) return m.r>=7700 && v.type!=='aguia'?5:4;
  if(m.c===6) return m.n.includes('V6')?2:3;
  return 0;
}


// Cada faixa contém três ciclos de 600 ms. Só o motor e os dois vizinhos
// mais próximos têm fontes ativas. O filtro reproduz a carga do acelerador.
export class Gravacao {
  constructor(c,out) {
    this.c=c; this.fontes=[];
    this.filtro=c.createBiquadFilter(); this.filtro.type='lowpass';this.filtro.Q.value=.55;this.graves=c.createBiquadFilter();this.graves.type='lowshelf';this.graves.frequency.value=290;this.graves.gain.value=4.5;this.filtro.connect(this.graves);this.graves.connect(out);
  }
  para() {
    if(this.id==null) return;
    this.id=null; this.falhou=false;
    const t=this.c.currentTime;
    for(const {a,g} of this.fontes) {
      g.gain.setTargetAtTime(0,t,.024); a.stop(t+.14);
    }
    this.fontes=[];
    this.geracao=(this.geracao||0)+1;
  }
  toca(v,m,q,vol,dop) {
    const id=familia(v,m), c=this.c,t=c.currentTime;
    if(id!==this.id) {
      this.para();
      if(id<0) return false;
      this.id=id;
      const geracao=this.geracao;
      amostra(c,'motor'+id).then(buffer=>{
        if(this.id!==id || this.geracao!==geracao || this.fontes.length) return;
        if(!buffer){this.falhou=true;return;}
        this.fontes=[0,1,2].map(i=>{
          const a=c.createBufferSource(),g=c.createGain();
          a.buffer=buffer; a.loop=true; a.loopStart=.6*i; a.loopEnd=.6*(i+1);
          g.gain.value=0; a.connect(g); g.connect(this.filtro); a.start(0,a.loopStart);
          return {a,g};
        });
      });
    }
    const x=q.x,L=q.L;
    const tom=(m.c===16?.79:1)*(.94+(m.cv%17)*.006+(m.i-780)/4000);
    const pos=Math.min(2,x<.38?x/.38:1+(x-.38)/.52);
    this.filtro.frequency.setTargetAtTime(680+1200*x+750*L,t,.065);
    this.fontes.forEach(({a,g},i)=>{
      const taxa=i===0?.86+1.08*x:i===1?.57+.88*x:.43+.55*x;
      a.playbackRate.setTargetAtTime(Math.min(i===2?1.06:1.28,taxa*tom)*dop,t,.04);
      const peso=Math.cos(Math.min(1,Math.abs(i-pos))*Math.PI/2);
      g.gain.setTargetAtTime(vol*peso*(.2+.115*x+.145*L)*(q.ct?.58:1),t,.045);
    });
    return !this.falhou && this.fontes.length>0;
  }
}
