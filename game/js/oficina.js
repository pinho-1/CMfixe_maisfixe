import { Box } from './oficina3d.js';
import { Vehicle,arranja } from './vehicles.js';
import { dinamica,perfil } from './conducao.js';
import { MOTOR } from './motor.js';
import { BUZINAS,buzina } from './habitaculo.js';
import { naCor,indice } from './matriculas.js';

const tintas=[['Bordô',0x771b32],['Pérola',0xf3eddd],['Petróleo',0x126766],['Grafite',0x282e36],['Azul',0x164dac],['Âmbar',0xff970b],['Verde inglês',0x0b382b],['Prata',0xaaaeb5],['Carmim',0xbf1420],['Preto',0x101215]];
const chaves=['tune','jante','buzina'];
const euros=n=>n.toLocaleString('pt-PT')+' €';
export function desempenho(v) {
  const d=v.t.bike||v.t.trator?{motor:1,ponta:1}:dinamica(v);
  const a=v.t.acc*d.motor;
  return [Math.round(3.6/(1/(v.t.max*d.ponta)+.12/a)),Math.round(MOTOR[v.type].cv*d.motor),Math.round(100*v.hp/v.t.hp)];
}
export function orcamento(v,estrelas) {
  const base={cor:v.col.getHex(),reparar:false};
  for(const k of chaves) base[k]=v[k]||0;
  const atual={...base};
  const precos={cor:45,jante:85,buzina:35,reparar:estrelas?150:60,tune:150};
  const custo=k=>atual[k]===base[k]?0:k==='tune'?150*atual[k]:chaves.includes(k)&&!atual[k]?0:precos[k];
  function aplicar(alvo) {
    for(const k of chaves) alvo[k]=atual[k];
    alvo.col.setHex(atual.cor);
    if(atual.reparar) arranja(alvo);
  }
  return {base,atual,aplicar,custo,
    get mudancas(){return Object.keys(base).filter(k=>base[k]!==atual[k]);},
    get total(){return this.mudancas.reduce((n,k)=>n+custo(k),0);}
  };
}
export function oficina(G,v,nome) {
  if(v.ensaio) return;
  if(G.oficina || v.hp<=0 || v.speed>1) return G.hud.toast('Imobiliza o veículo antes de abrir a oficina.');
  const box=G.box ||= new Box();
  const o=orcamento(v,G.stars), car=new Vehicle(v.type,0,0,0,{H:()=>0,T0:()=>0},o.base.cor);
  car.chI=indice(v);
  const menus={reparar:'Reparação',tune:'Motor',cor:'Pintura',jante:'Jantes',buzina:'Buzina'};
  if(v.t.trator||v.t.bike) delete menus.tune;
  if(!v.t.m) delete menus.jante;
  const avaria=v.hp<v.t.hp||v.fu||v.vp||v.chapa||v.ja;
  const opcoes={
    reparar:[[false,'Manter estado'],[true,avaria?'Reparação completa':'Sem danos']],
    tune:[0,1,2,3].map(n=>[n,n?'Nível '+n+'   /   +'+n*12+'%':'De origem']),
    cor:[[o.base.cor,'Pintura atual'],...tintas.map(([n,c])=>[naCor(c,car.chI),n])],
    jante:['Origem','Estrela','GTI','F40'].map((n,i)=>[i,n]),
    buzina:BUZINAS.map((n,i)=>[i,n])
  };
  const d=G.oficina=document.createElement('dialog');
  v.cruise=0; G.keys.clear(); G.busy=true; document.exitPointerLock?.();
  d.id='oficinaAuto';
  d.innerHTML=`<section><header><small></small><button aria-label="Cancelar e sair">×</button></header>
    <h2></h2><p></p><nav></nav><main></main><footer><div></div><b></b>
    <aside><button>Repor tudo</button><button>Confirmar</button></aside></footer></section>
    <article aria-label="Pré-visualização do veículo"><div></div><small>Arrasta para rodar · Roda do rato para aproximar</small></article>`;
  document.body.append(d);
  const $=s=>d.querySelector(s);
  $('header small').textContent=nome; $('h2').textContent=v.t.name;
  $('p').textContent=perfil(v)+'  /  '+MOTOR[v.type].n;
  const lista=$('main'),nav=$('nav'),pagar=$('aside button:last-child');
  let tempo=0,angulo=.86,zoom=1,aba=menus.tune?'tune':'cor',fim=false;
  d.pinta=dt=>{tempo+=dt;box.desenha(G,car,tempo,angulo,zoom);};
  $('article').onpointerdown=e=>{
    const a=angulo; e.currentTarget.setPointerCapture(e.pointerId);
    $('article').onpointermove=p=>{angulo=a+(p.clientX-e.clientX)*.009;};
  };
  $('article').onlostpointercapture=()=>{$('article').onpointermove=null;};
  $('article').onwheel=e=>{e.preventDefault();zoom=Math.max(.65,Math.min(1.3,zoom+e.deltaY*.001));};
  $('header button').onclick=()=>d.close();
  d.onclose=()=>{
    d.remove(); G.oficina=null; G.keys.clear(); G.pressed.clear();
    document.body.classList.remove('naBox');
    if(G.state==='play'&&!document.body.classList.contains('touch')) document.querySelector('#c').requestPointerLock?.()?.catch?.(()=>{});
  };
  $('aside button').onclick=()=>{Object.assign(o.atual,o.base);mostra();};
  pagar.onclick=()=>{
    if(fim||!d.open||!o.mudancas.length) return;
    if(G.veh!==v||v.hp<=0||v.speed>2||G.morto||G.stars&&G.evade<1.5) return d.close();
    if(G.money<o.total||!G.paga(o.total)) return;
    fim=true; o.aplicar(v);
    if(o.atual.reparar) G.setStarsQ();
    G.save(); G.snd.sfx('ok'); d.close();
  };
  function mostra(){
    for(const k of ['hp','chapa','fu','ja','pr','vp','vq','vn']) car[k]=v[k];
    o.aplicar(car);
    nav.replaceChildren();
    for(const k of Object.keys(menus)){
      const b=document.createElement('button');
      b.textContent=menus[k]+(o.mudancas.includes(k)?' •':'');
      b.setAttribute('aria-pressed',String(aba===k));
      b.onclick=()=>{aba=k;lista.scrollTop=0;angulo=k==='jante'?1.26:.86;zoom=k==='jante'?.83:1;mostra();};
      nav.append(b);
    }
    const scroll=lista.scrollTop;
    lista.replaceChildren();
    for(const [valor,label] of opcoes[aba]){
      const b=document.createElement('button'),c=document.createElement('span');
      const antigo=o.atual[aba]; o.atual[aba]=valor;
      c.textContent=valor===o.base[aba]?'Instalado':euros(o.custo(aba));o.atual[aba]=antigo;
      b.textContent=(aba==='buzina'?'▷  ':'')+label;
      b.append(c); b.setAttribute('aria-pressed',String(valor===antigo));
      if(aba==='cor') b.style.borderLeft='12px solid #'+valor.toString(16).padStart(6,'0');
      if(aba==='reparar'&&valor&&!avaria) b.disabled=true;
      b.onclick=()=>{
        o.atual[aba]=valor;
        if(aba==='buzina') buzina(G.snd,valor);
        mostra();
      };
      lista.append(b);
    }
    lista.scrollTop=scroll;
    const base=desempenho(v);
    $('article div').innerHTML=desempenho(car).map((n,i)=>{
      const dif=n-base[i];
      return '<div><small>'+['Velocidade estimada','Potência efetiva','Estado'][i]+'</small><strong>'+n+[' km/h',' cv','%'][i]+'</strong><em>'+ (dif?(dif>0?'+':'')+dif:'')+'</em></div>';
    }).join('');
    $('footer div').textContent=o.mudancas.map(k=>menus[k]+' '+euros(o.custo(k))).join(' · ')||'Experimenta sem pagar';
    $('footer b').textContent='Total '+euros(o.total)+'   /   Saldo '+euros(G.money);
    pagar.textContent=o.total>G.money?'Faltam '+euros(o.total-G.money):'Confirmar · '+euros(o.total);
    pagar.disabled=!o.mudancas.length||o.total>G.money;
  }
  mostra(); document.body.classList.add('naBox'); d.showModal();
}
