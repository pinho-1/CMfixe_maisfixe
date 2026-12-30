import { naCor, indice } from './matriculas.js';
import { arranja } from './vehicles.js';
import { BUZINAS, buzina, mudaVolume } from './habitaculo.js';
import { perfil } from './conducao.js';
import { dist } from './util.js';

const comandos = [
  ['W / S','Acelerar · travar','M6 9l6-6 6 6M12 3v18m-6-6 6 6 6-6'],
  ['A / D','Virar','M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M3 10h18M12 11v11'],
  ['Espaço','Travão de mão','M5 5Q0 12 5 19M19 5q5 7 0 14M9 17V7h4a3 3 0 0 1 0 6H9'],
  ['3','Cruise control','M2 18a10 10 0 1 1 20 0M12 15l5-7M5 14h2m10 0h2'],
  ['F','Sair / saltar','M11 3H4v18h7M9 12h13m-5-5 5 5-5 5'],
  ['G','Mudar de lugar','M4 3l2 14h13M6 21h13M12 8h9m-4-4 4 4-4 4'],
  ['L','Trancar / abrir','M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'],
  ['H','Buzina','M3 10h5l7-5v14l-7-5H3zM18 8q5 4 0 8'],
  ['R','Segurar · estação','M3 8h18v13H3zM3 8l15-6M6 12h11M7 16h3m5 0h2'],
  ['+ / −','Volume da rádio','M3 10h4l5-5v14l-5-5H3zM16 9q3 3 0 6M19 5q6 7 0 14'],
  ['M','Destino partilhado','M12 22S4 13 4 9a8 8 0 1 1 16 0q0 4-8 13M9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  ['E','Oficina · parado','M4 20l9-10q-2-7 6-7l-4 4 3 3 4-4q0 7-7 7l-8 9z']
];
function painel(G) {
  const box=document.createElement('aside');
  box.id='autoHUD';
  box.innerHTML='<button type="button" aria-expanded="false">K　·　Comandos</button><span></span><section hidden><strong>AO VOLANTE</strong><div></div><small>Travão ou espaço cancela o cruise control. Saltar em andamento pode causar danos.</small></section>';
  const lista=box.querySelector('div');
  for (const [k,n,p] of comandos) lista.insertAdjacentHTML('beforeend',
    '<div><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+p+'"/></svg><span>'+n+'</span><kbd>'+k+'</kbd></div>');
  document.body.append(box);
  const botao=box.querySelector('button'), guia=box.querySelector('section');
  botao.onclick=()=>{ guia.hidden=!guia.hidden; botao.setAttribute('aria-expanded',String(!guia.hidden)); botao.blur(); };
  return {box,botao,guia,estado:box.querySelector('span')};
}
export function painelAuto(G) {
  const v=G.dentro;
  if (G.oficina && (!v || v.hp<=0 || v.speed>3 || G.morto || G.state!=='play')) G.oficina.close();
  if (!v && !G.painelAuto) return;
  const ui=G.painelAuto ||= painel(G);
  ui.box.hidden=!v || G.state!=='play' || G.morto || !!G.oficina || !!G.tel?.aberto || !!G.roda?.aberta;
  if (!v) { if (!ui.guia.hidden) ui.botao.click(); return; }
  if (ui.box.hidden) return;
  const mota=v.t.bike && !v.t.pe;
  if (ui.mota!==!!mota || ui.bike!==!!v.t.bike) {
    ui.mota=!!mota; ui.bike=!!v.t.bike;
    const linhas=ui.guia.querySelector('div').children;
    linhas[3].hidden=!!v.t.bike;
    linhas[4].querySelector('span').textContent=mota?'Saltar · manter F':'Sair / saltar';
    linhas[2].querySelector('span').textContent=mota?'Travão traseiro':'Travão de mão';
    ui.guia.querySelector('strong').textContent=mota?'AO GUIADOR':'AO VOLANTE';
  }
  const linhas=[v.fechado?'Trancado':'', v.cruise?'CC '+Math.round(v.cruise*3.6)+' km/h':'',
    v.hp<v.t.hp*.8?'Chapa '+Math.max(0,Math.round(v.hp/v.t.hp*100))+'%':''];
  const s=linhas.filter(Boolean).join('   /   ');
  if (s!==ui.estado.textContent) ui.estado.textContent=s;
}
export function teclaAuto(G,k) {
  const v=G.veh, d=G.dentro;
  if (G.busy || G.tel?.aberto) return false;
  if (k==='KeyK' && d) { painelAuto(G); G.painelAuto.botao.click(); return true; }
  if (k==='KeyL') {
    const a=v || (!d && G.cars.filter(c=>c.meu && dist(c,G.P)<9).sort((a,b)=>dist(a,G.P)-dist(b,G.P))[0]);
    if (!a?.meu) G.hud.toast('A chave só funciona nos teus carros.');
    else { a.fechado=!a.fechado; G.snd.sfx('door'); G.hud.toast(a.fechado?'Carro trancado':'Carro destrancado'); G.save(); }
    return true;
  }
  if (v && (k==='Digit3'||k==='Numpad3')) {
    if (!v.cruise && (v.v<15/3.6 || v.hp<=0 || v.cp || v.fu || v.t.bike)) G.hud.toast('Cruise indisponível · carro em bom estado a partir de 15 km/h');
    else { v.cruise=v.cruise?0:v.v; G.hud.toast(v.cruise?'Cruise · '+Math.round(v.v*3.6)+' km/h':'Cruise desligado'); }
    return true;
  }
  if (d && ['Equal','Plus','BracketRight','NumpadAdd','Minus','Slash','NumpadSubtract'].includes(k)) {
    mudaVolume(G,d,['Minus','Slash','NumpadSubtract'].includes(k)?-.1:.1); return true;
  }
  if (v && k==='KeyH') { buzina(G.snd,v.buzina); v.toque=((v.toque||0)+1)&65535; for (const p of G.peds) if (dist(p,v)<11 && p.st==='walk') G.scare(p,v,1.6); return true; }
  return false;
}
export function saltaFora(G,v) {
  const p=G.P, lado=[1,3].includes(G.lugar?.n)?-1:1, c=Math.cos(v.h),s=Math.sin(v.h);
  for (const l of [lado,-lado,0]) {
    const off=l*(v.t.r+.72), tras=l?0:v.t.half+v.t.r+.65;
    const x=v.x+c*off-s*tras,z=v.z-s*off-c*tras,y=G.w.H(x,z,v.y);
    if (G.w.push(x,z,.32,y+.3).n || G.w.ray(v.x,v.z,x,z,v.y+1)<1 ||
      [...G.cars,...G.online.cars].some(q=>q!==v && Math.hypot(q.x-x,q.z-z)<5 && G.carPush(q,{x,y,z},.3))) continue;
    if (G.veh) { v.driver=null; v.thr=v.steer=v.hand=v.cruise=0; v.left=G.time; G.veh=null; }
    G.lugar=G.troca=null;
    Object.assign(p,{x,y,z,h:v.h,vx:v.vx*.22,vz:v.vz*.22}); p.setPose(null);
    G.snd.sfx('door');
    if (v.speed>10) G.hurt(Math.min(42,Math.round((v.speed-10)*1.3)),v);
    return;
  }
  G.hud.toast('Saída bloqueada dos dois lados.');
}
const tintas=[['Bordô',0x771b32],['Pérola',0xf3eddd],['Petróleo',0x126766],['Grafite',0x282e36],['Azul',0x164dac],['Âmbar',0xff970b]];
export function oficina(G,v,nome) {
  if (v.ensaio) return G.hud.toast('Oficina indisponível durante o test drive.');
  if (G.oficina || v.hp<=0 || v.speed>1) return G.hud.toast('Imobiliza o veículo antes de abrir a oficina.');
  const d=G.oficina=document.createElement('dialog');
  v.cruise=0; G.keys.clear(); G.busy=true; document.exitPointerLock?.();
  d.id='oficinaAuto'; document.body.append(d);
  d.innerHTML='<header><b></b><button aria-label="Fechar">×</button></header><h2></h2><p></p><main></main><footer>Alterações pagas no momento. Só os veículos comprados ficam guardados.</footer>';
  d.querySelector('b').textContent=nome; d.querySelector('h2').textContent=v.t.name;
  d.querySelector('button').onclick=()=>d.close();
  d.onclose=()=>{d.remove(); G.oficina=null; G.keys.clear(); if (G.state==='play'&&!document.body.classList.contains('touch')) document.querySelector('#c').requestPointerLock?.()?.catch?.(()=>{});};
  const main=d.querySelector('main'), info=d.querySelector('p');
  function mostra() {
    main.replaceChildren();
    info.textContent=perfil(v)+'   /   Estado '+Math.round(v.hp/v.t.hp*100)+'%   /   Saldo '+G.money+' €';
    function grupo(t) { const h=document.createElement('h3'); h.textContent=t; main.append(h); }
    function opcao(label,preco,ativo,fn,cor) {
      const b=document.createElement('button'); b.disabled=ativo;
      b.textContent=label+' · '+(ativo?'Instalado':preco+' €');
      if(cor!==undefined) b.style.borderLeft='12px solid #'+cor.toString(16).padStart(6,'0');
      b.onclick=()=>{
        if (G.veh!==v || v.hp<=0 || v.speed>2 || G.stars && G.evade<1.5) return d.close();
        if (G.money<preco) { info.textContent='Faltam '+(preco-G.money)+' €'; return; }
        if (!G.paga(preco)) return;
        fn(); G.save(); G.snd.sfx('ok'); mostra();
      };
      main.append(b);
    }
    grupo('Manutenção');
    opcao('Reparação completa',G.stars?150:60,false,()=>{ arranja(v); G.setStarsQ(); });
    if (!v.t.bike && !v.t.trator) {
      grupo('Motor · potência adicional');
      for (let i=0;i<4;i++) opcao(i?'Nível '+i+' · +'+i*12+'%':'Origem',i*150,(v.tune||0)===i,()=>v.tune=i);
    }
    BUZINAS.forEach((t,i)=>{
      if(i===0 || i===4) grupo(i?'Buzinas divertidas':'Buzinas clássicas');
      opcao(t,i?35:0,(v.buzina||0)===i,()=>{v.buzina=i; buzina(G.snd,i);});
      const ouvir=document.createElement('button');
      ouvir.textContent='▷ Ouvir · '+t;
      ouvir.onclick=()=>buzina(G.snd,i);
      main.append(ouvir);
    });
    grupo('Pintura');
    tintas.forEach(([t,c])=>{ const tinta=naCor(c,indice(v)); opcao(t,45,v.col.getHex()===tinta,()=>v.col.set(tinta),c); });
    if(v.t.m) {
      grupo('Jantes');
      ['Origem','Estrela','GTI','F40'].forEach((t,i)=>opcao(t,i?85:0,(v.jante||0)===i,()=>v.jante=i));
    }
  }
  mostra(); d.showModal();
}
