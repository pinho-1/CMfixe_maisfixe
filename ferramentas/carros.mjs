// node --experimental-default-type=module ferramentas/carros.mjs
import assert from 'node:assert/strict';
import { Vehicle,TYPES,bump,arranja,Garage } from '../game/js/vehicles.js';
import { acelerador,contacto,dinamica } from '../game/js/conducao.js';
import { equipa,equipamento,partilha,cabine,ouveCabine,pedido,radio } from '../game/js/habitaculo.js';
import { teclaAuto,saltaFora } from '../game/js/painelAuto.js';
import { MOTOR,Motores } from '../game/js/motor.js';
import { THREE } from '../game/js/util.js';
const w={x0:-5000,z0:-5000,size:10000,H:()=>0,T0:()=>0,push:()=>({n:0}),ray:()=>1};
const carro=(t='nismo',x=0,z=0)=>new Vehicle(t,x,z,0,w);
const a=carro(), b=carro('m4gts',0,4.35);
for (const k of ['m4gts','nismo']) {
  assert(MOTOR[k].cv>300);
  for(const geo of [TYPES[k].geo,TYPES[k].longe]) assert(geo.attributes.position.array.every(Number.isFinite));
}
a.vz=19; assert(bump(a,b)>10); assert(a.chapa[0] && b.chapa[1]);
assert(!contacto(a,carro('m4',3,0)));
b.x=2; b.z=0; b.h=Math.PI/2; assert(contacto(a,b));
a.tune=3; a.jante=1; a.fechado=true; equipa(b,JSON.parse(JSON.stringify(equipamento(a))));
assert.deepEqual(equipamento(a),equipamento(b)); arranja(b); assert(!b.chapa && b.tune===3);
const corre=(hp,tune)=>{
  const c=carro(); c.hp*=hp; c.tune=tune;c.thr=1;
  for(let i=0;i<600;i++) c.step(1/60);
  return c.speed;
};
const base=corre(1,0); assert(corre(.25,0)<base && corre(1,3)>base);
assert(dinamica(carro('rx7')).grip<dinamica(carro('gtr')).grip);
const v=carro();v.v=v.vz=20; v.driver={};v.nid=1;
const G={veh:v,dentro:v,snd:{st:1,sfx(){}},way:{x:52,z:4},stars:3,hud:{toast(){}},reroute(){}};
teclaAuto(G,'Digit3'); assert.equal(v.cruise,20);
for(let i=0;i<300;i++) {v.thr=acelerador(v,0,false);v.step(1/60);}
assert(Math.abs(v.speed-20)<.2); acelerador(v,-1,false); assert(!v.cruise);
const remote=carro();remote.driver={};remote.rem={o:{idR:'a'},vn:1};
const B={lugar:{v:remote},snd:{st:0},way:null,stars:0,setStars(n){this.stars=n;},reroute(){},online:{manda(_,k,id,cmd,x){pedido(G,{banco:{v}},id,cmd,x);}}};
const sync=()=>{ouveCabine(B,remote,JSON.parse(JSON.stringify(cabine(G))));partilha(B);};
sync();assert.equal(B.stars,3);assert.deepEqual(G.way,B.way);assert.equal(B.snd.st,1);
B.stars=2;B.snd.st=2;B.way={x:212,z:105};sync();sync();assert.equal(B.stars,2);assert.equal(G.snd.st,2);assert.equal(G.way.x,212);
B.lugar=null;partilha(B);assert.equal(B.snd.st,0);assert(!B.way);
B.lugar={v:remote};B.stars=5;sync();assert.equal(B.stars,5);
pedido(G,{},1,'fm',0);assert.equal(G.snd.st,2);
let gain=0; radio({snd:{radio(on,n,g){gain=g;}},online:{cars:[remote]},P:{x:2,z:0}});assert(gain>0 && gain<.5);
const p={setPose(){}};Object.assign(G,{P:p,w,cars:[v],online:{cars:[]},hurt(){},time:1});
saltaFora(G,v);assert(!G.veh && !v.driver && v.speed>15 && Math.abs(p.x)>1);
let efeitos=0;const som={tone(){efeitos++;},noise(){efeitos++;}};
const caixa=()=>Motores.prototype.troca.call({som},v,MOTOR.nismo,.016);
v.v=v.vz=1;caixa();v.v=v.vz=38;for(let i=0;i<30;i++) caixa();assert(efeitos>0);
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({width:90})})})};
const garagem=new Garage(new THREE.Scene());
garagem.draw([a,b]);assert(garagem.m.nismo.geometry.attributes.iDano.getX(0)>0);
assert(garagem.rd.estrela[0].count>=4);
const shader={uniforms:{},vertexShader:THREE.ShaderLib.phong.vertexShader,fragmentShader:THREE.ShaderLib.phong.fragmentShader};
garagem.m.nismo.material.onBeforeCompile(shader); assert(shader.vertexShader.includes('transformed.z -='));
console.log('OK · modelos, colisões, chapa, equipamento, desgaste, cruise, rádio, GPS, estrelas, saída, mudanças e instâncias');
import {limiarQueda,pedeSaida,verificaSaida} from '../game/js/conducao.js';
for (const tipo of ['mt07','panigale','pcx','r1','gs1250','vespa','zorra125']) {
  const bike=carro(tipo);bike.vz=19;bike.steer=1;bike.thr=.5;
  for(let i=0;i<36;i++) bike.step(1/60);
  assert(bike.roll>.4 && bike.h<0 && bike.speed>5);
  assert(limiarQueda(bike)>8);
  bike.steer=0;for(let i=0;i<90;i++) bike.step(1/60);
  assert(Math.abs(bike.roll)<.01);
  const g={dentro:bike,hud:{toast(){}},keys:new Set(['KeyF']),leave(){this.saiu=true;}};
  assert(pedeSaida(g)); verificaSaida(g,.1); g.keys.clear();verificaSaida(g,.4);assert(!g.saiu);
  g.keys.add('KeyF');pedeSaida(g);verificaSaida(g,.43);assert(g.saiu);
  bike.hp=0;assert(!pedeSaida(g));
}
console.log('OK · curvas, recuperação e saída de sete motas');

import { Circuito } from '../game/js/circuito.js';
import { BUZINAS,buzina } from '../game/js/habitaculo.js';
import { familia,extrai } from '../game/js/gravacoes.js';
const sons=new Set();
for(let i=0;i<BUZINAS.length;i++){
  const notas=[]; buzina({tone:(...n)=>notas.push(n)},i);
  sons.add(JSON.stringify(notas));
  a.buzina=i; equipa(b,equipamento(a)); assert.equal(b.buzina,i);
}
assert.equal(sons.size,BUZINAS.length);
const noop=()=>{}, mock=new Proxy({},{get:()=>noop});
document.body={append:noop,classList:mock};
const pista=new Circuito(), jogo={online:{},stand:{termina(){jogo.prova=null;}},
  cam:{aspect:1.6},snd:mock,ren:mock,keys:new Set(),pressed:new Set(),steerPlayer(dt,v){v.thr=1;}};
const familias=new Set();
for(const t in TYPES){
  pista.inicia(jogo,t,0xffffff);
  const v=jogo.prova.v;
  if(!v.t.bike) familias.add(familia(v,MOTOR[t]));
  v.vz=65; v.z=402;
  for(let i=0;i<20;i++) pista.passo(jogo,1/30,i===0);
  assert(v.z<405.5 && v.hp===v.t.hp && !jogo.veh && !jogo.cars,t);
  pista.passo(jogo,61,false);assert.equal(jogo.prova,null);
}
assert.equal(familias.size,8);
const audio=(n,sampleRate=22050)=>{
  const data=new Float32Array(n);
  return {length:n,sampleRate,getChannelData:()=>data};
};
const exemplo=audio(22050*4);
exemplo.getChannelData().forEach((_,i,d)=>d[i]=Math.sin(i*2*Math.PI*110/22050));
const [loop]=await extrai({createBuffer:(_,n,r)=>audio(n,r)},exemplo);
const dados=loop.getChannelData();
assert(dados.every(Number.isFinite) && Math.max(...dados)>.1 && Math.abs(dados[0]-dados.at(-1))<.03);
console.log('OK · pista privada, limites, tempo, buzinas, famílias e ciclo de áudio');
