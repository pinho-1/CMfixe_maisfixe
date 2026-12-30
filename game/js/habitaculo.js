import { EMISSORAS } from './emissoras.js';
import { clamp, dist } from './util.js';

const inteiro = (n, max) => Number.isInteger(n) && n >= 0 && n <= max ? n : 0;
const estacao = n => inteiro(n, EMISSORAS.length);
const volume = n => Number.isFinite(n) ? clamp(n,0,1.4) : .8;
export function equipamento(v) {
  return v.tune || v.jante || v.buzina || v.chapa || v.fechado || v.ensaio ?
    [v.tune||0,v.jante||0,v.buzina||0,v.chapa||0,+!!v.fechado,+!!v.ensaio] : 0;
}
export function equipa(v, data) {
  const [m,j,b,p,f,t] = Array.isArray(data) ? data : [];
  v.tune = inteiro(m,3); v.jante = inteiro(j,3); v.buzina = inteiro(b,BUZINAS.length-1);
  v.chapa = Array.isArray(p) && p.length === 4 ? p.map(x=>inteiro(x,100)) : null;
  v.fechado = f === 1; v.ensaio = t === 1;
}
// Os três primeiros índices já existem em carros guardados.
export const BUZINAS=['De origem','Grave','Dupla','Camião','Palhaço','Pato','Trombone triste','Festa','Caracol'];
const melodias=[
  [[415,415],[330,330]], [[196,196],[247,247]], [[523,523,0,.18],[659,659,.12,.18]],
  [[120,114],[157,150],[240,228]],
  [[410,930,0,.21],[835,315,.12,.36]],
  [[620,320,0,.16],[580,280,.17,.23]],
  [[392,370],[349,330,.18],[311,294,.36],[277,175,.55,.72]],
  [392,494,587,784,587,784].map((f,i)=>[f,f,i*.105,i===5?.42:.18]),
  [[190,750,0,.5],[750,165,.32,.54]]
];
export function buzina(s,n,gain=1) {
  n=inteiro(n,BUZINAS.length-1);
  for(const [f,fim,at=0,d=.36] of melodias[n])
    s.tone(f,d,n===1||n===3||n===6?'sawtooth':n===4||n===8?'triangle':'square',.085*gain,fim,at);
}
const ponto = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && Math.abs(p.x)<10000 && Math.abs(p.z)<10000 ? {x:p.x,z:p.z} : null;
export function cabine(G) {
  const v=G.veh;
  return v ? [estacao(G.snd.st), volume(v.volume), ponto(G.way), v.toque||0,inteiro(G.stars,5),v.t.bike?Math.round(v.roll*100):0] : null;
}
export function ouveCabine(G,v,data) {
  if (!Array.isArray(data)) return;
  const [s,g,p,h,estrelas,roll]=data; v.curva=Number.isFinite(roll)?clamp(roll/100,-.9,.9):0; v.procurado=inteiro(estrelas,5);
  v.estacao=estacao(s); v.volume=volume(g); v.rota=ponto(p);
  if (v.toque!==undefined && v.toque!==h && Number.isInteger(h)) {
    const d=dist(G.focus(),v);
    if (d<55) buzina(G.snd,v.buzina,1-d/55);
  }
  v.toque=inteiro(h,65535);
}
// Só o ocupante de um lugar confirmado pode mudar os comandos do condutor.
export function pedido(G,o,id,k,x) {
  const v=G.veh;
  if (!v || v.nid!==id || o.banco?.v!==v) return;
  if (k==='gps') { G.way=ponto(x); G.reroute(); }
  if (k==='fm') G.snd.st=estacao(x);
  if (k==='vol') v.volume=volume(x);
}
function envia(G,v,k,x) {
  if (v.rem && v.driver) G.online.manda(v.rem.o.idR,'cab',v.rem.vn,k,x);
}
export function mudaVolume(G,v,delta) {
  v.volume=clamp(Math.round((volume(v.volume)+delta)*10)/10,0,1.4);
  envia(G,v,'vol',v.volume);
  G.hud.toast('Rádio · '+Math.round(v.volume*100)+'%');
}
export function partilha(G) {
  const v=G.lugar?.v, prev=G.cabAnterior;
  if (prev && prev.v!==v) {
    G.way=prev.way; G.snd.st=prev.st; G.cabAnterior=null; G.reroute();
  }
  if (!v?.rem || v.estacao===undefined) return;
  // Uma única vez ao entrar ou quando muda o condutor. Não reiniciar a fuga em cada pacote.
  if (G.lugar.condutor!==v.rem.o.idR && v.driver) {
    G.lugar.condutor=v.rem.o.idR;
    if (v.procurado>G.stars) G.setStars(v.procurado);
  }
  const q=G.cabAnterior ||= {v,way:G.way,st:G.snd.st,ultimo:G.way,fm:G.snd.st};
  if (G.way!==q.ultimo) envia(G,v,'gps',ponto(G.way));
  if (G.snd.st!==q.fm) envia(G,v,'fm',estacao(G.snd.st));
  if ((v.rota?.x!==G.way?.x)||(v.rota?.z!==G.way?.z)) { G.way=v.rota; G.reroute(); }
  q.ultimo=G.way; q.fm=G.snd.st=v.estacao;
}
export function radio(G) {
  const s=G.snd, v=G.dentro;
  if (G.tel?.emChamadaAtiva()) return s.radio(false);
  if (v) return s.radio(v.hp>0,undefined,volume(v.volume));
  if (G.tel?.radioPe) return s.radio(true);
  let perto, ganho=0;
  for (const c of G.online.cars) {
    if (!c.driver || !EMISSORAS[c.estacao] || c.hp<=0) continue;
    const d=dist(c,G.P), g=.38*volume(c.volume)*Math.max(0,1-d/24)**2;
    if (g>ganho) { ganho=g; perto=c; }
  }
  s.radio(ganho>.008,undefined,ganho,perto?.estacao);
}
