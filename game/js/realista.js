// Pessoas realistas: corpos e cabeças com esqueleto (pasta gente/), movidos pelas mesmas posições que o actors.js calcula para o boneco de peças.
// Cada osso recebe a matriz da peça correspondente (coxa, canela, tronco, braço...), por isso todas as poses do jogo servem sem animações próprias.
// Enquanto um modelo não chega, ou se faltar, desenha-se o boneco de peças.
//   gente/<id>c.bin corpo, <id>k.bin cabeça: tamanho do índice, índice em JSON, geometria com três níveis de pormenor e as imagens
//   imagens: cor, relevo, mascara (roupa que se pode tingir: vermelho cima, verde baixo; na cabeça, o cabelo), cabelo recortado, equip (cinto)
import { THREE, hash } from './util.js';
import { U } from './mats.js';
import { junta } from './ricochete.js';
import { PUNHO } from './motas.js';
import { fatoCabare } from './cabare.js';
import { acessorios } from './acessorios.js';
import { CORTES, semOrelhas, cabecaLimpa, corteGeo, ombros } from './cabelos.js';
import {
  TOP_CORPO, BOT_CORPO, CAB_REAL, BARBA_ID, PELE_CAB,
  texPelo, limpaMascaraM4, corrigeMascara, corBraco, semMangas, forro, divideCorpo, calcoesMasc, saiaMasc, extraiCabelo, cabecaLimpaLidia, cabecaCareca, coqueGeo, barbaGeoReal
} from './realista_estilo.js';

const M = () => new THREE.Matrix4(), V = (x, y, z) => new THREE.Vector3(x, y, z), BAIXO = V(0, -1, 0), NO = 39, LINHAS = 64;
// ossos, pela ordem dos ficheiros
const [ANCA, MEIO, PEITO, PESCOCO, CABECA, COXA, CANELA, PE] = [0, 1, 2, 3, 4, 5, 6, 7], BRACO = 11, CLAV = 17, DEDOS = 19;
const NOMES = ['Pelvis', 'Spine', 'Spine2', 'Neck', 'Head', 'L Thigh', 'L Calf', 'L Foot', 'R Thigh', 'R Calf', 'R Foot', 'L UpperArm', 'L Forearm', 'L Hand', 'R UpperArm', 'R Forearm', 'R Hand', 'L Clavicle', 'R Clavicle'];
// Pele do ombro: roda uma parte do caminho entre o peito e o braço. Tem de ser uma rotação: com a média das duas matrizes, um braço levantado encolhia o ombro e a axila ficava um fio.
// A torção do braço sobre si mesmo reparte-se: quando é grande, metade passa para o cotovelo e um pouco para o ombro. Toda junta na axila, a manga ficava torcida como um rebuçado
const oQ = new THREE.Quaternion(), oT = new THREE.Quaternion(), oI = new THREE.Quaternion(), oM = new THREE.Matrix4(), oV = new THREE.Vector3(), oP = new THREE.Vector3(), oZ = new THREE.Vector3();
const ombro = (R, W, { o, e }, S) => { oM.copy(R).invert().multiply(W).decompose(oZ, oQ, oP); const d = oQ.x * e.x + oQ.y * e.y + oQ.z * e.z; let w = 2 * Math.atan2(d, oQ.w); if (w > Math.PI) w -= 2 * Math.PI; if (w < -Math.PI) w += 2 * Math.PI; oQ.multiply(oT.setFromAxisAngle(e, -w)); if (oQ.w < 0) oQ.set(-oQ.x, -oQ.y, -oQ.z, -oQ.w); const x = Math.min(1, Math.max(0, (Math.abs(w) - .5) / .9)), y = Math.min(1, (Math.PI - Math.abs(w)) / .4), solta = w * .5 * x * x * (3 - 2 * x) * y; if (solta) W.multiply(oM.makeTranslation(o.x, o.y, o.z)).multiply(oM.makeRotationAxis(e, -solta)).multiply(oM.makeTranslation(-o.x, -o.y, -o.z));
  const g = 2 * Math.acos(Math.min(1, oQ.w)), t = .3 + .22 * Math.min(1, Math.max(0, (g - .7) / 1.2)); oQ.slerp(oI, 1 - t); if (solta) oQ.multiply(oT.setFromAxisAngle(e, (w - solta) * .4 * Math.min(1, Math.abs(solta) * 2)));
  oP.copy(o).applyMatrix4(W); oV.copy(o).applyMatrix4(R); oZ.copy(o).applyQuaternion(oQ); S.copy(R).multiply(oM.makeRotationFromQuaternion(oQ).setPosition(o.x - oZ.x, o.y - oZ.y, o.z - oZ.z)); const E = S.elements; E[12] += (oP.x - oV.x) * t; E[13] += (oP.y - oV.y) * t; E[14] += (oP.z - oV.z) * t; return S; };
for (const s of 'LR') for (let i = 0; i < 5; i++) for (const k of ['', '1']) NOMES.push(`${s} Finger${i}${k}`);

// formas da mão, do polegar ao mindinho: quanto dobra cada dedo na base e no meio
const FORMAS = [
  [[.10, .15], [.22, .30], [.26, .36], [.30, .42], [.34, .48]],        // 0 à vontade
  [[.40, .60], [1.20, 1.35], [1.25, 1.40], [1.28, 1.40], [1.30, 1.40]],  // 1 punho fechado
  [[.18, .30], [.34, .50], [1.00, 1.30], [1.05, 1.30], [1.10, 1.30]],     // 2 punho de arma, com o indicador no gatilho
  [[-.12, .20], [.62, .95], [.66, 1.00], [.68, 1.00], [.70, .95]],       // 3 fuste apoiado na palma
  [[.30, .45], [.90, 1.15], [1.00, 1.25], [1.02, 1.25], [1.04, 1.20]],    // 4 guiador
  [[.05, .10], [.80, 1.00], [.82, 1.05], [.84, 1.05], [.85, 1.00]],      // 5 mão de apoio na pistola
  [[.05, .10], [.10, .14], [.08, .12], [.10, .14], [.14, .18]]            // 6 palma assente num muro
];
// onde e como cada mão pega. Na mão alinhada, os dedos apontam para -y, a palma olha para dentro e o polegar fica para +z.
// [forma, meio do que se agarra, raio, eixos da mão nas medidas do objeto (x, y; z sai do produto)]
const rodaX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)], rodaZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]], punho = a => [[1, 0, 0], [0, Math.sin(a), -Math.cos(a)]], fuste = a => [rodaZ([0, -1, 0], a), rodaZ([1, 0, 0], a)];
const barra = (s, a) => { const d = V(s * .17, -.019, -.075).normalize(), z = d.clone().negate(), y = V(0, Math.sin(a), -Math.cos(a)); y.addScaledVector(z, -y.dot(z)).normalize(); const x = y.clone().cross(z); return [x.toArray(), y.toArray()]; };
export const PEGAS = {
  1: { '-1': [2, [0, -.040, -.012], .016, ...punho(.28)], 1: [5, [.012, -.052, .012], .034, ...punho(.12)] },
  esq: { '-1': [2, [0, -.040, -.012], .016, ...punho(.28)], 1: [2, [0, -.040, -.012], .016, ...punho(.28)] },   // a mesma pistola, na mão esquerda
  2: { '-1': [2, [0, .004, -.060], .019, ...punho(.80)], 1: [3, [0, .040, .355], .026, ...fuste(-.45)] },
  3: { '-1': [2, [0, -.006, -.056], .020, ...punho(.80)], 1: [3, [0, .020, .30], .024, ...fuste(-.45)] },
  muro: { 1: [6, [0, 0, 0], .004, [0, 1, 0], [0, 0, -1]], '-1': [6, [0, 0, 0], .004, [0, -1, 0], [0, 0, -1]] },
  mota: { 1: [4, PUNHO, .0175, ...barra(1, .42)], '-1': [4, [-PUNHO[0], PUNHO[1], PUNHO[2]], .0175, ...barra(-1, .42)] }
};
for (const k in PEGAS) for (const g of [-1, 1]) { const q = PEGAS[k][g], [, c, r, x, y] = q, X = V(...x), Y = V(...y), Z = X.clone().cross(Y); q.m = M().makeBasis(X, Y, Z).setPosition(...c).multiply(M().makeTranslation(g * (.017 + r), .080, 0)); q.i = q.m.clone().invert(); }

// ---------- quem é quem: [corpo, cabeça]; h1 a h12 homens, h13 GNR, m1 a m5 mulheres (m3 é a mais velha)
const POR = {
  nelo: [['h2', 'h2'], ['h9', 'h2'], ['h1', 'h9']], homem: [['h1', 'h1'], ['h3', 'h3'], ['h4', 'h4'], ['h5', 'h5'], ['h1', 'h4'], ['h3', 'h5'], ['h9', 'h9']],
  rapaz: [['h7', 'h9'], ['h9', 'h9'], ['h2', 'h9'], ['h7', 'h5'], ['h9', 'h5']], mecanico: [['h11', 'h10'], ['h12', 'h12'], ['h11', 'h4']], esguio: [['h5', 'h5'], ['h2', 'h1'], ['h3', 'h1']],
  velhote: [['h8', 'h8'], ['h4', 'h8'], ['h3', 'h6'], ['h1', 'h8']], mulher: [['m2', 'm2'], ['m4', 'm4'], ['m1', 'm1'], ['m5', 'm5']], lidia: [['m1', 'm1'], ['m5', 'm5'], ['m4', 'm4']],
  vizinha: [['m3', 'm3'], ['m2', 'm3']], avo: [['m3', 'm3'], ['m2', 'm3']], gnr: [['h13', 'h13'], ['h13', 'h1'], ['h13', 'h3']], largo: [['h7', 'h10']], dono: [['h6', 'h6']], vendedor: [['h3', 'h3']],
  bairro: [['h7', 'h9'], ['h7', 'h5'], ['h7', 'h1'], ['h7', 'h4'], ['h2', 'h2'], ['h2', 'h3'], ['h2', 'h9'], ['h9', 'h9'], ['h9', 'h4'], ['h9', 'h2']], bairroF: [['m5', 'm5'], ['m5', 'm1'], ['m1', 'm1'], ['m1', 'm4'], ['m5', 'm2']]   // roupa de rua (gangue.js)
};
// roupas de quem joga, pela ordem de OUTFITS: [corpo, tingir com as cores da roupa?]
const ROUPA = { nelo: [['h2', 0], ['h7', 1], ['h9', 1], ['h3', 0], ['h1', 1], ['h1', 0], ['h6', 0]], lidia: [['m1', 0], ['m1', 1], ['m1', 1], ['m1', 1], ['m1', 1], ['m1', 1], ['m1', 1]] };
const JEITO = { velhote: [.045, .8, ''], avo: [.05, .72, ''], vizinha: [.05, .8, ''], gnr: [.02, 1, 'ancas'], mulher: [.03, .95, ''], lidia: [.03, 1, ''], mecanico: [.045, .9, ''] }, NORMAL = [.025, .95, ''];
const RISCA = new THREE.Color(0x8f2f2a), PELE_H = new THREE.Color(PELE_CAB.h2), PELE_M = new THREE.Color(PELE_CAB.m1), sem1 = new WeakMap();

// acessórios no aspeto (visual.js) e o que tapam: chapéu deixa o cabelo rente, a ski mask esconde-o
const poeAc = (d, L) => { const a = L.ac; if (a) { d.ac = a; d.chaveAc = L.chaveAc; d.tapa = !!a.ca && a.ca[0] !== 'testa'; d.semCabelo = /^ski/.test(a.fa?.[0] || ''); } d.alcas = !!L.semMangas && d.hero === 'nelo'; return d; };
export function escolhe(p) {
  const L = p.look, t = L.real || (POR[L.tipo] ? L.tipo : 'homem');
  if (L.of !== undefined && ROUPA[t]) {
    const baseC = ROUPA[t][0][0], k = baseC, v = L.vis;
    if (v) {
      const hs = v.hs || (t === 'lidia' ? 'comprido' : 'curto'), rs = v.rs || 'nenhuma';
      if (L.of > 0) {
        const [c, tinge] = ROUPA[t][L.of] || ROUPA[t][0];
        return poeAc({ c, b: c, c0: baseC, k, bMod: '', cima: tinge, baixo: tinge, camada: false, cabelo: true, hs, rs, hero: t }, L);
      }
      const c = TOP_CORPO[t]?.[v.ts] || baseC;
      const b = BOT_CORPO[t]?.[v.bs] || c;
      const bMod = t === 'nelo' && v.bs === 'calcoes' ? 'calcoes' : t === 'nelo' && v.bs === 'saia' ? 'saia' : '';
      return poeAc({ c, b, c0: baseC, k, bMod, cima: true, baixo: true, camada: v.ts === 'colete', cabelo: true, hs, rs, hero: t }, L);
    }
    const [c, tinge] = ROUPA[t][L.of] || ROUPA[t][0];
    return { c, b: c, c0: baseC, k, bMod: '', cima: tinge, baixo: tinge, cabelo: L.cb >= 0, hs: '', rs: '', hero: t };
  }
  // NPCs com estilo próprio (ex.: o barbeiro da CÜT)
  if ((L.cabEstilo || L.barbaEstilo) && ROUPA[t]) {
    const baseC = ROUPA[t][0][0];
    const c = L.troncoEstilo === 'gola' && t === 'nelo' ? 'h1' : baseC;
    return { c, b: c, c0: baseC, k: baseC, bMod: '', cima: true, baixo: true, cabelo: true, hs: L.cabEstilo || '', rs: L.barbaEstilo || '', hero: t };
  }
  let d = sem1.get(L);
  if (!d) {
    const s = p.sem || Math.round((L.top.r * 91 + L.leg.g * 57 + L.skin.b * 33) * 997), h = n => hash(s % 9973, n), A = POR[t], [c, k] = A[h(1) * A.length | 0], gnr = t === 'gnr';
    sem1.set(L, d = { c, b: c, c0: c, k, bMod: '', cima: gnr || t === 'largo' || t.startsWith('bairro') || h(2) < .62, baixo: gnr || t === 'largo' || h(3) < .4, cabelo: gnr && k === 'h13', chapeu: gnr, risca: t === 'largo', hs: '', rs: '' });
    if (c === 'h11' || c === 'h12' || t === 'dono') d.cima = d.baixo = false;
    if (c === 'h8') d.cima = false;
  }
  return d;
}

// ---------- modelos: vêm em segundo plano, um a um
const CLAREIA = 'float lu(vec3 c){return dot(c,vec3(.3,.59,.11));} vec3 tinge(vec3 c,vec3 t,float m){return t*clamp(pow(lu(c)/m,.8),.12,2.4);} float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}';

// padrões da roupa, desenhados no corpo em repouso: 1 a 4 camuflados (floresta, deserto, urbano, noite), 5 xadrez, 6 riscas, 7 tigre
const PADRAO = `float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h21(i.xy+i.z*17.1),b=h21(i.xy+vec2(1.,0.)+i.z*17.1),c=h21(i.xy+vec2(0.,1.)+i.z*17.1),d=h21(i.xy+1.+i.z*17.1),z=i.z+1.,e=h21(i.xy+z*17.1),g=h21(i.xy+vec2(1.,0.)+z*17.1),h=h21(i.xy+vec2(0.,1.)+z*17.1),k=h21(i.xy+1.+z*17.1);return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),mix(mix(e,g,f.x),mix(h,k,f.x),f.y),f.z);}
vec3 padrao(vec3 c,float w,vec3 p){ if(w<1.5) return c; float k=floor(w-.5); if(k<4.5){ vec3 q=p*vec3(11.,14.,11.)+3.*k; float a=n3(q)*.65+n3(q*2.3)*.35,b=n3(q+31.7)*.65+n3(q*2.3+9.)*.35,e=n3(q+63.1)*.65+n3(q*2.6+4.)*.35; vec3 c1,c2,c3,c4;
 if(k<1.5){c1=vec3(.095,.115,.045);c2=vec3(.20,.21,.10);c3=vec3(.075,.045,.025);c4=vec3(.012,.013,.011);} else if(k<2.5){c1=vec3(.46,.35,.22);c2=vec3(.60,.50,.35);c3=vec3(.24,.15,.08);c4=vec3(.33,.29,.19);} else if(k<3.5){c1=vec3(.20,.21,.22);c2=vec3(.46,.47,.48);c3=vec3(.07,.075,.08);c4=vec3(.014,.015,.016);} else {c1=vec3(.022,.035,.065);c2=vec3(.05,.08,.14);c3=vec3(.012,.015,.022);c4=vec3(.10,.13,.18);}
 vec3 r=c1; r=mix(r,c2,smoothstep(.53,.55,a)); r=mix(r,c3,smoothstep(.55,.57,b)); return mix(r,c4,smoothstep(.61,.63,e)); }
 if(k<5.5){ vec2 g=abs(fract(vec2(p.x+p.z*.6,p.y)*vec2(11.,11.))-.5); float a=smoothstep(.26,.24,g.x)*.5+smoothstep(.26,.24,g.y)*.5,l=max(smoothstep(.03,.015,abs(g.x-.36)),smoothstep(.03,.015,abs(g.y-.36))); return mix(mix(c,vec3(.012),a*.92),vec3(.55,.52,.46),l*.35); }
 if(k<6.5) return mix(c,vec3(.62,.60,.55),step(.5,fract(p.y*17.)));
 float t=sin((p.y*46.+n3(p*vec3(14.,9.,14.))*7.)); return mix(c,vec3(.010),smoothstep(.25,.45,t*(.6+.6*n3(p*9.)))); }`;

// recorte e cor dos acessórios (acessorios.js), por medidas a contar dos olhos ou do ombro
const corteAc = (corte, pad, fem, O, metal, tex) => { const f = v => v.toFixed(4), E = fem ? [.030, 1.612, .029] : [.032, 1.686, .094], k = fem ? .95 : 1, B = (a, b, z0, z1) => `float lim=mix(${f(a)},${f(b)},smoothstep(${f(z0)},${f(z1)},dz));`;
  const C = { 1: `float a=dz>-.055?length(vec2((ax-${f(E[0])})/.0205,dy/.0130)):9.; float b=dz>-.03?length(vec2(ax/${f(.028 * k)},(dy+${f(.0745 * k)})/.0115)):9.; float h=min(a,b); if(h<1.) discard; som*=mix(.45,1.,smoothstep(1.02,1.28,h));`,
    2: `float h=dz>-.06?pow(pow(ax/${f(.057 * k)},4.)+pow(abs(dy)/.0195,4.),.25):9.; if(h<1.) discard; som*=mix(.45,1.,smoothstep(1.02,1.18,h));`,
    5: B(.004, .044, -.12, .0) + ' if(dy<lim) discard;', 6: B(.002, .041, -.12, .0) + ' if(dy<lim||dy>lim+.036) discard; som*=mix(.6,1.,smoothstep(0.,.004,min(dy-lim,lim+.036-dy)));',
    7: B(-.030, .046, -.17, -.01) + ' if(dy<lim) discard; som*=mix(.6,1.,smoothstep(0.,.004,dy-lim));', 8: B(.006, .036, -.17, .0) + ' if(dy<lim||dy>lim+.031) discard; som*=mix(.6,1.,smoothstep(0.,.003,min(dy-lim,lim+.031-dy)));',
    9: B(.026, .054, -.12, -.02) + ' if(dy<lim) discard; float g=abs(fract(atan(vLP.x,dz+.092)/1.0472)-.5); som*=mix(.70,1.,smoothstep(.003,.012,g))*mix(.7,1.,smoothstep(0.,.004,dy-lim));',
    10: B(.026, .054, -.12, -.02) + ' if(dy<lim) discard; if(dz>.0&&dy>.064&&length(vec2(ax/.036,(dy-.064)/.030))<1.) discard; float g=abs(fract(atan(vLP.x,dz+.092)/1.0472)-.5); som*=mix(.70,1.,smoothstep(.003,.012,g))*mix(.7,1.,smoothstep(0.,.004,dy-lim));',
    11: `float sy=vLP.y-${f(O)},fr=step(${f(fem ? -.03 : 0)},vLP.z); float d=sy+.395; if(sy>-.20) d=min(d,mix(.150,.118,smoothstep(-.20,-.06,sy))${fem ? '*.92' : ''}-ax); if(ax<.075) d=min(d,mix(-.012,-.062,fr)*(1.-pow(ax/.075,3.))+.02*pow(ax/.075,3.)-sy+.0); if(ax>.12) d=min(d,-sy-.205+.0); if(d<0.) discard; som*=mix(.50,1.,smoothstep(.004,.010,d));`,
    12: `float sy=vLP.y-${f(O)},fr=step(${f(fem ? -.03 : 0)},vLP.z); float d=sy+.42; if(sy>-.17) d=min(d,.158${fem ? '*.92' : ''}-ax); if(ax<.080) d=min(d,mix(-.010,-.130,fr)*(1.-ax/.080)+.03*ax/.080-sy); if(d<0.) discard; som*=mix(.6,1.,smoothstep(.003,.008,d)); float fx=max(max(step(abs(sy+.24),.021),step(abs(sy+.34),.021)),step(abs(ax-.100),.019)*step(-.24,sy)); claro=max(claro,fx); if(fr>.5&&ax<.0022) som*=.3;` }[corte] || '';
  return `{ float dy=vLP.y-${f(E[1])},dz=vLP.z-${f(E[2])},ax=abs(vLP.x),som=1.,claro=0.; ${tex ? 'vec3 tx=texture2D(map,vMapUv).rgb; som=tx.r*1.32; claro=tx.g;' : ''} ${C} diffuseColor.rgb=mix(padrao(diffuse,${f(1 + pad)},vLP)*som,vec3(.72,.70,.66)*min(1.,som*1.1),claro); ${metal ? 'vec3 vv=normalize(vViewPosition); float br=pow(clamp(dot(normalize(vNormal),normalize(vv+vec3(.3,.9,.2))),0.,1.),14.); diffuseColor.rgb=diffuseColor.rgb*(.7+1.6*br)+br*.35;' : ''} }`; };

export class Reais {
  constructor(cena, dentro) {
    this.cena = cena; this.dentro = dentro; this.simples = matchMedia('(pointer:coarse)').matches; this.partes = new Map(); this.vivos = new Map(); this.q = 0; this.espera = []; this.Q = {}; this.on = true;
    this.nulo = { put() { } };
    this._matBarba = null;
    this._matCranio = null;
    this._matCoque = null;
  }
  // começa a ir buscar; primeiro quem joga e quem está perto do arranque
  busca(primeiro = []) { const T = ['h2c', 'h2k', 'm1c', 'm1k', 'h9c', 'h1c', 'h4c', 'h7c', 'h3c', 'h5c', 'h6c', 'h1k', 'h3k', 'h5k', 'h6k', 'h10k', 'm2c', 'm3c', 'm4c', 'm5c', 'm2k', 'm3k', 'm4k', 'm5k', 'h13c', 'h13k', 'h4k', 'h9k', 'h11c', 'h8c', 'h8k', 'h12c', 'h12k'], F = [...new Set([...primeiro, ...T])]; this.total = F.length; let n = 0; const vai = async () => { while (n < F.length) { const k = F[n++]; try { this.partes.set(k, await this.traz(k)); } catch (e) { console.warn('pessoa em falta', k, e); } this.espera = this.espera.filter(f => !f(this)); } }; return Promise.all([vai(), vai(), vai()]); }
  async imagem(b, cor) {
    const l = this.simples ? .5 : 1; let i = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (l < 1 && i.width > 300) { const p = i; i = await createImageBitmap(p, { resizeWidth: p.width * l, resizeHeight: p.height * l, resizeQuality: 'medium', premultiplyAlpha: 'none' }); p.close(); }
    const t = new THREE.Texture(i); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (cor) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  }
  async traz(k) {
    const r = await fetch(new URL(`../gente/${k}.bin`, import.meta.url)); if (!r.ok) throw r.status; const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
    const I = (m, c) => { const i = H.img[m]; return i ? this.imagem(new Blob([new Uint8Array(b, o + i[0], i[1])], { type: i[2] }), c) : null; }, [cor, rel, mas0, cab, eq] = await Promise.all([I('cor', 1), this.simples ? null : I('relevo'), I('mascara'), I('cabelo', 1), I('equip', 1)]);
    const geo = q => { const g = new THREE.BufferGeometry(), A = (T, x, c, N) => new THREE.BufferAttribute(new T(b, o + x, q.nv * c), c, N), p = new Float32Array(new Int16Array(b, o + q.p, q.nv * 3)); for (let i = 0; i < p.length; i++) p[i] /= 16000; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', A(Int8Array, q.n, 3, true)); g.setAttribute('uv', A(Uint16Array, q.u, 2, true)); g.setAttribute('skinIndex', A(Uint8Array, q.J, 4, false)); g.setAttribute('skinWeight', A(Uint8Array, q.w, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + q.i, q.ni), 1)); return g; };
    const cq = H.lod[0].find(q => q.m === 'body'), mas = mas0 && k.endsWith('c') && cq ? corrigeMascara(k === 'm4c' ? limpaMascaraM4(mas0) : mas0, geo(cq), k) : mas0;
    const lumC = cq && corBraco[k] ? [...H.lum.slice(0, 2), 0, ...corBraco[k](cor, mas, geo(cq)), k[0] === 'm' ? 1 : 0] : H.lum;
    const P = H.lod[0].map((q, i) => { const c = q.m === 'opacity'; return { nome: q.m, geo: H.lod.map(l => geo(l.find(x => x.m === q.m) || l[i])), mat: this.material(c ? { map: cab, alphaTest: .35, side: THREE.DoubleSide } : q.m === 'equipment' ? { map: eq } : { map: cor, ...(rel ? { normalMap: rel } : 0) }, c ? 2 : q.m === 'body' ? 1 : q.m === 'head' ? 3 : 0, mas, q.m === 'body' ? lumC : H.lum) }; });
    return { id: k.slice(0, -1), H, P, fem: k[0] === 'm', cor, rel, mas, cab };
  }
  // tipo: 1 corpo, 2 cabelo recortado, 3 cabeça (cabelo/careca/fade + barba/stubble), 4 corpo-calções masculinos, 5 cabelo sólido extraído, 6 barba 3D, 7 crânio interior, 0 sem cores
  material(o, tipo, mas, lum = [.1, .1]) {
    const m = new THREE.MeshLambertMaterial(o), D = this.dentro, L = lum.map(v => Math.max(v, .004));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uNight: U.night, uCasa: D.casa.m, uCasaOn: D.casa.on, uCasaBox: D.casa.box, uCasaY: D.casa.y, uCasaCor: D.casa.cor, uMk: { value: mas } });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uCasa; varying vec3 vCasa,vLP; varying vec4 vTa,vTb,vTc,vTd,vTe,vTf,vTg,vTh;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP=position;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + D.v + '\n{ mat4 cz=getBoneMatrix(40.), c2=getBoneMatrix(41.); vTa=cz[0]; vTb=cz[1]; vTc=cz[2]; vTd=cz[3]; vTe=c2[0]; vTf=c2[1]; vTg=c2[2]; vTh=c2[3]; }');
      let cor = '';
      if (tipo === 1) {
        cor = `{ vec4 mk=texture2D(uMk,vMapUv); vec3 b=diffuseColor.rgb; ${L[2] > .5 ? `if(vLP.y>.5){ diffuseColor.rgb*=mix(1.,${(L[1] / L[0]).toFixed(4)},mk.r); mk.g=max(mk.g,mk.r); mk.r=0.; }` : ''} if(vTa.w>.5) b=mix(b,vTd.w>.5&&lu(diffuseColor.rgb)>${(L[0] * 3).toFixed(4)}?vTd.rgb:tinge(diffuseColor.rgb,padrao(vTa.rgb,vTa.w,vLP),${L[0].toFixed(4)}),smoothstep(.35,.65,mk.r)); if(vTb.w>.5) b=mix(b,vTd.w>.5&&lu(diffuseColor.rgb)>${(L[1] * 5).toFixed(4)}?vTd.rgb:tinge(diffuseColor.rgb,padrao(vTb.rgb,vTb.w,vLP),${L[1].toFixed(4)}),smoothstep(.35,.65,mk.g)); float so=mod(vTh.w,2.); if(so>.5&&vLP.y<.4&&mk.b>.5){ float l=lu(diffuseColor.rgb); vec3 sp=vTh.rgb*(vLP.y<.028?.5:.62+.75*clamp(l*3.2,0.,1.)); b=sp; } if(vTh.w>1.5&&vLP.y>.8){ float ta=dot(vec2(abs(vLP.x),vLP.y)-vec2(${L[3] ? (L[6] > .5 ? '.17,1.38),vec2(2.923,-2.615)' : '.21,1.43),vec2(2.497,-2.378)') : '0.),vec2(0.)'}),br=max(smoothstep(.30,.42,mk.b),step(.35,ta)*step(.04,mk.b)); b=mix(b,vec3(${[3, 4, 5].map(i => (L[i] || .3).toFixed(4)).join()}),br*max(smoothstep(.10,.40,mk.r),1.-smoothstep(.80,1.45,ta)))*(1.-.35*exp(-pow((mk.b-.34)/.07,2.))*step(.3,mk.r)*step(ta,.35)); } diffuseColor.rgb=b; }`;
      } else if (tipo === 4) {
        // Calções masculinos sobre h9c: acima do joelho tinge o tecido com vTb; abaixo do joelho até ao ténis mostra perna nua com sombra da bainha
        cor = `{ vec4 mk=texture2D(uMk,vMapUv); vec3 b=diffuseColor.rgb; if(vTb.w>.5) b=mix(b,tinge(diffuseColor.rgb,padrao(vTb.rgb,vTb.w,vLP),${L[1].toFixed(4)}),smoothstep(.35,.65,mk.g)); float perna=(1.-smoothstep(.486,.496,vLP.y))*smoothstep(.072,.094,vLP.y); float bainha=1.-.34*(1.-smoothstep(.495,.506,vLP.y))*smoothstep(.482,.494,vLP.y); vec3 pele=vTf.rgb*(.76+.26*clamp(lu(diffuseColor.rgb)/${L[1].toFixed(4)},.3,1.25)); b=mix(b,pele,perna)*bainha; diffuseColor.rgb=b; }`;
      } else if (tipo === 3) {
        // Cabeça: suporta tinta de cabelo (vTc), careca/fade (vTf), e barba de 3 dias / raiz / barbear rente com cor independente (vTe, vTg)
        cor = `{ float mk=texture2D(uMk,vMapUv).r;
          float dy=vLP.y-vTg.y, ax=abs(vLP.x), dz=vLP.z-vTg.z;
          bool frentePescoco=vTg.w>1.5&&dy<-.080&&dz>-.115; if(frentePescoco) mk=0.;
          float isChin=smoothstep(.41,.46,vMapUv.y)*(1.-smoothstep(.12,.22,abs(vMapUv.x-.5)));
          float isBrow=step(.5,vTg.w)*smoothstep(.014,.022,dy)*(1.-smoothstep(.028,.042,dy))*(1.-smoothstep(.042,.062,ax))*smoothstep(-.02,.005,dz);
          float isEye=step(.5,vTg.w)*smoothstep(-.018,-.008,dy)*(1.-smoothstep(.010,.020,dy))*(1.-smoothstep(.042,.060,ax))*smoothstep(-.018,.002,dz);
          float scalp=mk*(1.-isChin)*(1.-isBrow)*(1.-isEye);
          if(vTg.w>1.5&&max(mk,texture2D(uMk,vMapUv,2.).r)*(1.-isChin)*(1.-isBrow)*(1.-isEye)>.30&&!frentePescoco) discard;
          if(vTg.w>1.5&&vTg.y<1.65){ float b=max(smoothstep(.036,.050,ax)*smoothstep(.03,-.02,dz),smoothstep(.022,.034,dy)*smoothstep(.014,-.006,dz)*smoothstep(.004,.018,ax)); diffuseColor.rgb=mix(diffuseColor.rgb,vTf.rgb,b*.95); }
          if(vTg.w>1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vTf.rgb,smoothstep(.0,.22,max(mk,max(texture2D(uMk,vMapUv,3.).r,texture2D(uMk,vMapUv,4.5).r*.8))*(1.-isChin)*(1.-isBrow)*(1.-isEye))*.92);
          if(vTf.w>.5&&vTf.w<1.5){
            float ln=clamp(lu(diffuseColor.rgb)/${L[0].toFixed(4)},.35,1.25);
            vec3 sk=vTf.rgb*(.91+.10*ln);
            diffuseColor.rgb=mix(diffuseColor.rgb,sk,smoothstep(.005,.18,scalp));
            if(vTc.w>.5) diffuseColor.rgb=mix(diffuseColor.rgb,tinge(diffuseColor.rgb,vTc.rgb,${L[0].toFixed(4)}),isBrow*mk*.72);
          } else {
            if(vTc.w>.5){
              float hMask=vTg.w>.5?clamp(scalp+isBrow*mk*.75,0.,1.):mk;
              diffuseColor.rgb=mix(diffuseColor.rgb,tinge(diffuseColor.rgb,vTc.rgb,${L[0].toFixed(4)}),hMask);
            }
            if(vTf.w>1.5){
              float side=(1.-smoothstep(.012,.072,dy))*smoothstep(.044,.068,max(ax,-dz*.75));
              diffuseColor.rgb=mix(diffuseColor.rgb,vTf.rgb*.88,smoothstep(.10,.70,scalp)*side*.82);
            }
          }
          if(vTe.w<-.5){
            diffuseColor.rgb=mix(diffuseColor.rgb,vTf.rgb*.96,isChin*.58);
          } else if(vTe.w>.01){
            float bid=vTg.x;
            float jawLine=-.052+.040*smoothstep(.032,.075,ax);
            float inFull=(1.-smoothstep(jawLine-.008,jawLine+.014,dy))*smoothstep(-.132,-.105,dy)*smoothstep(-.085,-.032,dz);
            float mouthD=length(vec2(ax/.024,(dy+.073)/.009));
            float notMouth=smoothstep(.75,1.25,mouthD);
            float inStache=(1.-smoothstep(-.056,-.048,dy))*smoothstep(-.072,-.064,dy)*(1.-smoothstep(.018,.032,ax))*smoothstep(-.01,.014,dz);
            float inChin=(1.-smoothstep(-.086,-.076,dy))*smoothstep(-.125,-.106,dy)*(1.-smoothstep(.020,.036,ax))*smoothstep(-.015,.010,dz);
            float z=bid<1.5?clamp(inFull*notMouth+inStache,0.,1.):bid<2.5?inStache:bid<3.5?clamp(inStache+inChin,0.,1.):bid<5.5?clamp(inFull*notMouth+inStache,0.,1.):clamp(inStache+inChin*(1.-smoothstep(.012,.026,ax)),0.,1.);
            float dotN=.55+.45*h21(floor(vMapUv*360.));
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.42,vTe.rgb,.74),z*vTe.w*dotN);
          }
        }`;
      } else if (tipo === 2 || tipo === 5) {
        cor = `if(vTc.w>.5) diffuseColor.rgb=tinge(diffuseColor.rgb,vTc.rgb,${L[0].toFixed(4)});`;
      } else if (tipo === 6) {
        // Barba 3D com fios: cor independente (vTe.rgb), contraste de fios mesmo em barbas escuras e pontas desfiadas via vColor.r
        cor = `{ float al=diffuseColor.a*vColor.r; if(al<.26) discard; vec3 bc=max(vTe.rgb,vec3(.028)); float st=clamp(lu(diffuseColor.rgb)/.32,.32,2.1); diffuseColor.rgb=bc*st*vColor.g; }`;
      } else if (tipo === 7) {
        // Crânio interior da Lídia: pele na careca e na nuca/pescoço abaixo do cabelo; sombra da cor do cabelo apenas no topo da cabeça
        cor = `{ float topo=smoothstep(-.062,-.030,vLP.y-vTg.y); diffuseColor.rgb=vTf.w>.5&&vTf.w<1.5?vTf.rgb:mix(vTf.rgb*.96,vTc.rgb*.56,topo); }`;
      } else if (tipo === 9) {
        // Fios em camadas (cabelos.js): cada célula é um fio, que afina com a altura. vF.x é a altura e vF.y a densidade
        cor = `{ vec3 c=floor(vR),f=fract(vR)-.5; float r=h31(c); if(vF.x<.001){ float g=.6*h31(floor(vR*2.6))+.4*r; if(vF.y<.02) discard; diffuseColor.rgb=mix(vTf.rgb,(vTc.rgb+.004)*(.40+.25*g),clamp(vF.y*1.18+(g-.5)*.34*(1.-vF.y),0.,1.)); } else { if(vF.y<r*.96+.02) discard; vec3 j=(vec3(h31(c+3.1),h31(c+7.7),r)-.5)*.45; if(length(f-j)>mix(.66,vF.z,vF.x*vF.x)) discard; float fio=.80+.42*h31(c+11.3); diffuseColor.rgb=(vTc.rgb+.004)*(.40+.72*vF.x)*fio; } }`;
      } else if (tipo === 10) {
        // Madeixas: fios ao comprido, uns mais curtos do que outros. vR.x conta os fios, vR.y a folha; vF.x vai da raiz à ponta
        cor = `{ float s=floor(vR.x),g=abs(fract(vR.x)-.5),r=h21(vec2(s,vR.y*7.3)),t=h21(vec2(floor(vR.x*.16),vR.y*3.1)),fim=1.-.20*r*r-.16*t; if(vF.x>fim||vF.y<r*.98) discard; if(vR.y>1.5&&vR.z>.8&&g>mix(.52,.34,vF.x)) discard; float b=exp(-pow((vF.x-.30-.05*t)/.09,2.))*.34+exp(-pow((vF.x-.72-.06*t)/.10,2.))*.16; diffuseColor.rgb=(vTc.rgb+.004)*(.62+.30*r+.26*t)*mix(.62,1.05,min(1.,vR.y/3.))*(1.+b)+b*.030; }`;
      } else if (tipo === 14) {
        cor = corteAc(...lum);
      } else if (tipo === 12) { cor = `diffuseColor.rgb=padrao(vTa.rgb,vTa.w,vLP)*.86;`;
      } else if (tipo === 11) {
        cor = `{ float r=h21(floor(vec2(vR.x*3.,vR.y*.05))); diffuseColor.rgb=(vTc.rgb+.004)*vF.x*(.78+.42*r); }`;
      } else if (tipo === 8) {
        // Coque texturado com fios de cabelo na cor do cabelo (vTc)
        cor = `diffuseColor.rgb=vTc.rgb*(.58+.60*lu(diffuseColor.rgb));`;
      }
      if (tipo === 1 && L[3]) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec3 nLisa=normal;\n#include <normal_fragment_maps>\nif(vTh.w>1.5&&vLP.y>.8) normal=normalize(mix(normal,nLisa,.85*smoothstep(.3,.5,texture2D(uMk,vMapUv).b)));');
      if (tipo === 3) { // cabeça limpa: cor e relevo desvanecem-se para os do crânio (atributo pele; quem não o tem fica com w = 1)
        cor += '\nif(vTg.w>1.5) diffuseColor.rgb=mix(vPele.rgb,diffuseColor.rgb,vPele.w);'; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pele; varying vec4 vPele;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPele=pele;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPele;').replace('#include <normal_fragment_maps>', 'vec3 nLisa=normal;\n#include <normal_fragment_maps>\nif(vTg.w>1.5) normal=normalize(mix(nLisa,normal,vPele.w));');
      }
      if (tipo === 12 && L[1] > .9) s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 q=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-.055,1.); gl_Position.z=q.z/q.w*gl_Position.w; }'); // forro: 5 cm para trás na profundidade
      if (tipo >= 9 && tipo <= 11) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 raiz; attribute vec3 fio; varying vec3 vR; varying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=raiz; vF=fio;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR; varying vec3 vF; float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}'); }
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight; uniform mat4 uCasa; uniform float uCasaOn; uniform vec4 uCasaBox; uniform vec2 uCasaY; uniform vec3 uCasaCor; uniform sampler2D uMk; varying vec3 vCasa,vLP; varying vec4 vTa,vTb,vTc,vTd,vTe,vTf,vTg,vTh; ' + CLAREIA + (tipo === 1 || tipo === 4 || tipo === 12 || tipo === 14 ? PADRAO : ''))
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + cor)
        .replace('#include <color_fragment>', tipo === 6 ? '' : '#include <color_fragment>')
        .replace('#include <opaque_fragment>', '{ float ol=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),4.); outgoingLight+=diffuseColor.rgb*ol*mix(.35,.08,uNight); }\n' + D.f);
    };
    m.customProgramCacheKey = () => 'real' + tipo + (tipo === 14 ? lum : L).join();
    junta(m);
    return m;
  }
  matCalcoes(c) { return c._matCalc ||= this.material({ map: c.cor, ...(c.rel ? { normalMap: c.rel } : 0) }, 4, c.mas, c.H.lum); }
  matCabSolido(k) { return k._matSol ||= this.material({ map: k.cor, ...(k.rel ? { normalMap: k.rel } : 0), side: THREE.DoubleSide }, 5, k.mas, k.H.lum); }
  matBarba() { return this._matBarba ||= this.material({ map: texPelo(), vertexColors: true, alphaTest: .05, side: THREE.DoubleSide }, 6, null, [.5]); }
  matCranio() { return this._matCranio ||= this.material({ side: THREE.DoubleSide }, 7, null, [.5]); }
  // tecido de um acessório: cor (com padrão), textura, por onde se corta e as medidas de quem o leva (fem) e do ombro (O)
  matAc(cor, tex, corte = 0, fem = 0, O = 0, metal = 0) { const k = [cor.n || cor.h, tex?.id ?? 0, corte, fem, O, metal].join(); return (this._matAc ||= new Map()).get(k) || this._matAc.set(k, this.material({ color: cor.h, ...(tex ? { map: tex } : 0), side: THREE.DoubleSide }, 14, null, [corte, cor.pad || 0, fem, O, metal, tex ? 1 : 0])).get(k); }
  // calças de um corpo com outra peça em cima: o que lhes ficou agarrado da camisola leva a cor das calças
  matBaixo(b) { return b._matBaixo ||= this.material({ map: b.cor, ...(b.rel ? { normalMap: b.rel } : 0) }, 1, b.mas, [...b.H.lum.slice(0, 2), 1]); }
  matForro() { return this._matForro ||= this.material({}, 12, null, [.5, 1]); }
  matFio(t) { return (this._matFio ||= {})[t] ||= this.material({ side: t === 9 ? THREE.FrontSide : THREE.DoubleSide }, t, null, [.5]); }
  matPele() { return this._matPele ||= this.material({ vertexColors: true }, 0, null, [.52]); }
  matCoque() { return this._matCoque ||= this.material({ map: texPelo(), side: THREE.DoubleSide }, 8, null, [.5]); }

  // medidas do boneco para este esqueleto, com os nomes que o actors.js usa
  medidas(c) {
    if (this.Q[c.fem]) return this.Q[c.fem]; const J = c.H.j, O = J['L Thigh'], h = O[1], om = J['L UpperArm'], pc = J.Neck, q = (h - .075) / .835, d = (a, b) => Math.hypot(...J[a].map((v, i) => v - J[b][i])), tor = J['L Foot'][1] - .075;
    const Q = { nome: 'real', fem: c.fem, perna: h, q, px: O[0], lm: 1, coxa: .088, ab: .028, ox: om[0], oy: om[1] - h, oz: om[2] - O[2], py: pc[1] - h, pz: pc[2] - O[2], br: 1, u: d('L UpperArm', 'L Forearm'), v: d('L Forearm', 'L Hand'), mao: 1.25, cab: [.215, .035], chapeu: [1, 1, 1, 0, 0], jeito: NORMAL, saia: null, dois: null, O, tor };
    // de repouso para a posição da peça: cada osso vira para baixo, estica até ao comprimento que a pose usa e passa a contar da junta
    const P = this.P = {}, j = n => V(...J[n]), T = (x, y, z) => M().makeTranslation(x, y, z), vira = (a, b, k = 1) => { const e = j(a), r = new THREE.Quaternion().setFromUnitVectors(j(b).sub(e).normalize(), BAIXO); return { r, m: M().makeScale(1, k, 1).multiply(M().makeRotationFromQuaternion(r)).multiply(T(-e.x, -e.y, -e.z)) }; }, B = Q.B = [];
    const tr = T(0, -h, -O[2]); B[ANCA] = B[MEIO] = B[PEITO] = tr; B[PESCOCO] = B[CABECA] = T(-pc[0], -pc[1], -pc[2]);
    ['L', 'R'].forEach((s, i) => {
      const a = COXA + i * 3, b = BRACO + i * 3; B[a] = vira(s + ' Thigh', s + ' Calf', .43 * q / d('L Thigh', 'L Calf')).m; B[a + 1] = vira(s + ' Calf', s + ' Foot', (.405 * q - tor) / d('L Calf', 'L Foot')).m; const f = J[s + ' Foot'], dd = J['L Toe0'], y = Math.atan2(dd[0] - J['L Foot'][0], dd[2] - J['L Foot'][2]) * (i ? 1 : -1) * .5; B[a + 2] = T(0, tor, -.012).multiply(M().makeRotationY(y)).multiply(T(-f[0], -f[1], -f[2]));
      B[b] = vira(s + ' UpperArm', s + ' Forearm').m; { const o = new THREE.Vector3(...J[s + ' UpperArm']); (Q.omb ||= [])[i] = { o, e: new THREE.Vector3(...J[s + ' Forearm']).sub(o).normalize() }; } B[b + 1] = vira(s + ' Forearm', s + ' Hand').m; const mao = vira(s + ' Hand', s + ' Finger2'); B[b + 2] = mao.m;
      // dedos: meio dobrados (à vontade) e fechados (a agarrar), já em medidas da mão. A palma está virada para dentro
      const D = Q['dedos' + i] = FORMAS.map(() => []), den = i ? 1 : -1, eixo = V(0, -1, 0).cross(V(den, 0, 0)).normalize(); for (const [n, F] of FORMAS.entries()) for (let k = 0; k < 5; k++) { const ang = F[k][0], an2 = F[k][1]; const g = (o, e, t, base) => { const p = o.clone(); return T(p.x, p.y, p.z).multiply(M().makeRotationAxis(e, t)).multiply(T(-p.x, -p.y, -p.z)).multiply(base); }, p0 = j(`${s} Finger${k}`).applyMatrix4(mao.m), p1 = j(`${s} Finger${k}1`).applyMatrix4(mao.m), pol = !k, e = pol ? V(0, 0, 1).cross(V(den, 0, 0)).lerp(eixo, .35).normalize() : eixo, t = ang, A = g(p0, e, t, mao.m), q1 = p1.clone().applyMatrix4(g(p0, e, t, M())); D[n].push(A, g(q1, e, an2, A)); }
    }); return this.Q[c.fem] = Q;
  }
  // antes de se entrar no jogo: mede os corpos, manda as texturas para a placa gráfica e deixa uma pessoa de cada em cena, para tudo ficar compilado. Devolve quem as tira
  async aquece(ren, conta) {
    const K = [...this.partes.keys()], C = K.filter(k => k.endsWith('c')), H = K.filter(k => k.endsWith('k')), V = []; let n = 0;
    for (const k of K) { const p = this.partes.get(k); if (p.H?.j && k.endsWith('c')) this.medidas(p); for (const q of p.P) for (const t of [q.mat.map, q.mat.normalMap]) if (t?.image) ren.initTexture(t); if (++n % 3 === 0) await conta(n / K.length); }
    for (let i = 0; i < Math.max(C.length, H.length); i++) if (C.length && H.length) { const v = this.nasce({ c: '', b: '', k: '', bMod: '', hs: '', rs: '' }, this.partes.get(C[i % C.length]), this.partes.get(C[i % C.length]), this.partes.get(H[i % H.length])); for (const m of v.m) m.frustumCulled = false; V.push(v); } return () => { for (const v of V) this.larga(v); };
  }
  // para pôr coisas por cima de uma pessoa (vendedor.js): medidas com a superfície do tronco, a contar da anca, e da cabeça, a contar do pescoço
  medidasDe(p) {
    const d = escolhe(p), c = this.partes.get(d.c + 'c'), k = this.partes.get(d.k + 'k'); if (!c || !k) return null; const Q = this.medidas(c), corta = (g, o, ok) => { const r = new THREE.BufferGeometry(), a = g.attributes, I = g.index.array, L = []; for (let i = 0; i < I.length; i += 3) if ([0, 1, 2].every(q => ok(a.skinIndex.getX(I[i + q])))) L.push(I[i], I[i + 1], I[i + 2]); r.setAttribute('position', a.position.clone()); r.translate(-o[0], -o[1], -o[2]); r.setIndex(L); return r; };
    const n = c.H.j.Neck, e = k.H.olho; return { ...Q, tronco: corta(c.P[0].geo[1], [0, Q.perna, Q.O[2]], i => i <= PEITO || i === COXA || i === COXA + 3), perto: corta(k.P[0].geo[0], n, () => true), olho: [Math.abs(e[0]) - n[0], e[1] - n[1], e[2] - n[2] + .002] };
  }
  // o modelo de uma pessoa, ou nada se o corpo/cabeça de base ainda não chegou
  de(p) {
    if (p.look.pecas) return null;
    if (!this.on) return null;
    const d = escolhe(p);
    const cBase = this.partes.get((d.c0 || d.c) + 'c'), k = this.partes.get(d.k + 'k');
    if (!cBase || !k) return null;
    // Se uma peça secundária escolhida na boutique/barbearia ainda estiver a descarregar, mantém o corpo realista de base em vez de cair para o boneco antigo!
    const c = this.partes.get(d.c + 'c') || cBase;
    const b = this.partes.get((d.b || d.c) + 'c') || c;
    const bMod = (d.bMod === 'saia' && b.id !== 'm3') ? '' : (d.bMod || '');
    const cabCfg = d.hs && d.hero ? CAB_REAL[d.hero]?.[d.hs] : null;
    const hsSrc = cabCfg?.src && cabCfg.src !== 'base' ? this.partes.get(cabCfg.src + 'k') : null;
    const h10 = d.hero && d.hs ? this.partes.get('h10k') : null;
    const buildKey = `${c.id}|${b.id}|${bMod}|${k.id}|${d.hs || ''}|${hsSrc ? hsSrc.id : 0}|${h10 ? 1 : 0}|${d.rs || ''}|${d.chaveAc || ''}${d.alcas ? '|alcas' : ''}`;
    let v = this.vivos.get(p.id);
    if (!v || v.key !== buildKey) {
      if (v) this.larga(v);
      this.vivos.set(p.id, v = this.nasce(d, c, b, k, bMod, cabCfg, hsSrc, h10, buildKey));
      if (p.fato) for (const q of fatoCabare(this, c, k, p.fato)) { const o = new THREE.SkinnedMesh(q.geo[0], q.mat); o.bindMode = 'detached'; o.skeleton = v.s; o.matrixAutoUpdate = false; o.boundingSphere = v.bola; o.castShadow = o.receiveShadow = true; o.geos = q.geo; this.cena.add(o); v.m.push(o); }
    }
    v.d = d;
    v.cabCfg = cabCfg;
    v.kParte = k;
    return v;
  }
  nasce(d, c, b, k, bMod = '', cabCfg = null, hsSrc = null, h10 = null, key = '') {
    const os = Array.from({ length: 1 }, () => new THREE.Bone()), s = new THREE.Skeleton(os, [M()]); s.boneMatrices = new Float32Array(LINHAS * 16); s.boneTexture = new THREE.DataTexture(s.boneMatrices, 16, 16, THREE.RGBAFormat, THREE.FloatType); s.boneTexture.needsUpdate = true; s.update = () => { };
    const bola = new THREE.Sphere(V(0, 0, 0), 1.7), pecas = [];
    // 1) Corpo: inteiro se topo === baixo sem alteração; senão topo + baixo divididos na cintura
    if (c === b && !bMod && !d.alcas) {
      pecas.push(...c.P);
    } else {
      pecas.push({ geo: d.alcas ? semMangas(c) : divideCorpo(c, true, c.id), mat: c.P[0].mat });
      pecas.push({ geo: forro(c), mat: this.matForro(), sombra: false });
      if (bMod === 'calcoes') {
        pecas.push({ geo: calcoesMasc(b, b.id), mat: this.matCalcoes(b) });
      } else if (bMod === 'saia') {
        pecas.push({ geo: saiaMasc(b, c), mat: b.P[0].mat });
      } else {
        pecas.push({ geo: divideCorpo(b, false, b.id), mat: this.matBaixo(b) });
      }
      if (c.P.length > 1) pecas.push(...c.P.slice(1));
    }
    // 2) Cabeça e cabelo
    const limpa = d.hero && h10 && (d.hs === 'careca' || CORTES[d.hs]);
    if (limpa) {
      const L = cabecaLimpa(k, h10), O = ombros(k, c, h10); pecas.push({ geo: d.semCabelo ? semOrelhas(k, L.caras) : L.caras, mat: k.P[0].mat }); if (!d.semCabelo) pecas.push({ geo: L.cranio, mat: this.matPele() }); if (O.nuca) pecas.push({ geo: O.nuca, mat: this.matPele() }); if (O.gola) pecas.push({ geo: O.gola, mat: this.matFio(12) });
      const f = d.semCabelo ? null : corteGeo(k, c, h10, d.hs, d.tapa, this.simples); if (f) { pecas.push({ geo: f.camadas, mat: this.matFio(9), sombra: false }); if (f.madeixas) pecas.push({ geo: f.madeixas, mat: this.matFio(10) }); if (f.cordoes) pecas.push({ geo: f.cordoes, mat: this.matFio(11) }); }
    } else if (!cabCfg || (cabCfg.src === 'base' && !cabCfg.bun)) {
      pecas.push(...k.P);
    } else if (cabCfg.src === 'base' && cabCfg.bun) {
      pecas.push(...k.P);
      const bg = coqueGeo(k);
      pecas.push({ geo: [bg, bg, bg], mat: this.matCoque() });
    } else {
      // Lídia noutro penteado: retira o cabelo comprido pendurado de m1k e fecha a nuca com o crânio liso de h10k
      if (cabCfg.clean && h10) {
        const cl = cabecaLimpaLidia(k, h10);
        pecas.push({ geo: cl.faceGeos, mat: k.P[0].mat });
        pecas.push({ geo: cabCfg.bald ? cl.skullBald : cl.skullUnder, mat: this.matCranio() });
      } else if (cabCfg.bald && h10) {
        // Nelo careca: projeta o couro cabeludo de h2k sobre o crânio liso de h10k para perder o volume do cabelo
        pecas.push({ geo: cabecaCareca(k, h10), mat: k.P[0].mat });
      } else {
        // Nelo (ou Lídia antes de h10k chegar): usa o próprio head (sem opacity de origem)
        pecas.push(k.P[0]);
      }
      if (hsSrc) {
        const tr = extraiCabelo(hsSrc, k, cabCfg);
        if (cabCfg.solid && tr.solidGeos) pecas.push({ geo: tr.solidGeos, mat: this.matCabSolido(hsSrc) });
        if (cabCfg.op && tr.opGeos) {
          const opP = hsSrc.P.find(q => q.nome === 'opacity');
          if (opP) pecas.push({ geo: tr.opGeos, mat: opP.mat });
        }
        if (cabCfg.bun) {
          const bg = coqueGeo(k);
          pecas.push({ geo: [bg, bg, bg], mat: this.matCoque() });
        }
      }
    }
    // 3) Barba 3D moldada à face (para estilos com volume; 'curta3' e raízes vêm do shader da cabeça)
    if (d.rs && d.rs !== 'nenhuma' && d.rs !== 'curta3') {
      const bg = barbaGeoReal(k, d.rs);
      pecas.push({ geo: [bg, bg, bg], mat: this.matBarba() });
    }

    if (d.ac && limpa) pecas.push(...acessorios(this, k, c, h10, d.ac));

    const m = pecas.map(q => {
      const o = new THREE.SkinnedMesh(q.geo[0], q.mat);
      o.bindMode = 'detached'; o.skeleton = s; o.matrixAutoUpdate = false; o.boundingSphere = bola; o.receiveShadow = true; o.castShadow = q.sombra !== false; o.geos = q.geo;
      this.cena.add(o);
      return o;
    });
    return { key, d, cabCfg, limpa, kParte: k, s, m, bola, E: s.boneMatrices, Q: { ...this.medidas(c) }, q: this.q, X: Array.from({ length: 24 }, M), maos: [M(), M()], mao: [null, null] };
  }
  larga(v) { for (const o of v.m) this.cena.remove(o); v.s.boneTexture.dispose(); }
  begin() { this.q++; }
  end() { for (const [id, v] of this.vivos) { const on = v.q === this.q; for (const o of v.m) o.visible = on; if (this.q - v.q > 900) { this.larga(v); this.vivos.delete(id); } } }
  // ---------- uma pessoa, peça a peça, pela ordem em que o actors.js as calcula
  abre(v, p, A, d) { v.q = this.q; v.pn = v.bn = 0; v.lod = Math.min(2, (d < 81 ? 0 : d < 900 ? 1 : 2) + (this.simples ? 1 : 0)); v.X[0].copy(A); v.bola.center.setFromMatrixPosition(A); v.pega = [0, 0]; v.mao = [null, null]; const Q = v.Q; Q.jeito = JEITO[p.look.tipo] || NORMAL; for (const o of v.m) o.geometry = o.geos[Math.min(v.lod, o.geos.length - 1)]; this.v = v; }
  peca(k, m) { const v = this.v; if (k === 'coxa') v.X[1 + v.pn * 3].copy(m); else if (k === 'canela') v.X[2 + v.pn * 3].copy(m); else if (k === 'sapato') v.X[3 + v.pn++ * 3].copy(m); else if (k === 'manga' || k === 'braco') v.X[8 + v.bn * 2].copy(m); else if (k === 'punho' || k === 'antebraco') v.X[9 + v.bn++ * 2].copy(m); }
  // matriz da mão que pega num objeto: ob é a matriz dele, g o lado (-1 direita). E o contrário: onde fica o objeto que a mão leva
  naMao(k, g, ob, out) { return out.multiplyMatrices(ob, PEGAS[k][g].m); }
  daMao(k, g, mao, out) { return out.multiplyMatrices(mao, PEGAS[k][g].i); }
  forma(k, g) { return PEGAS[k][g][0]; }
  tronco(m) { this.v.X[7].copy(m); }
  fecha(v, p, D) {
    const E = v.E, Q = v.Q, B = Q.B, X = v.X, R = this.R ||= M(), S = this.S ||= M(), W = this.W ||= M(), SC = this.SC ||= M(), poe = (i, m) => m.toArray(E, i * 16), osso = (i, m, b, sx = 1, sz = sx) => { R.multiplyMatrices(m, b); if (sx !== 1 || sz !== 1) R.copy(m).multiply(SC.makeScale(sx, 1, sz)).multiply(b); poe(i, R); }, mist = (a, b, t) => { const x = a.elements, y = b.elements, z = S.elements; for (let i = 0; i < 16; i++) z[i] = x[i] + (y[i] - x[i]) * t; return S; }, A = X[0], C = X[7];
    const twB = p.look.troncoW || 1, pwB = p.look.pernaW || 1, brB = 1 + (twB - 1) * .45;
    osso(ANCA, A, B[ANCA], 1 + (pwB - 1) * .35); osso(MEIO, mist(A, C, .6), B[MEIO], 1 + (twB - 1) * .55, 1 + (twB - 1) * .35); osso(PEITO, C, B[PEITO], twB, 1 + (twB - 1) * .55);
    for (let i = 0; i < 2; i++) { const a = COXA + i * 3; osso(a, X[1 + i * 3], B[a], pwB); osso(a + 1, X[2 + i * 3], B[a + 1], pwB); osso(a + 2, X[3 + i * 3], B[a + 2]); }   // a primeira perna é a esquerda
    for (let i = 0; i < 2; i++) { const l = 1 - i, b = BRACO + l * 3, o = X[8 + i * 2], f = X[9 + i * 2]; W.copy(o); if (brB !== 1) W.multiply(SC.makeScale(brB, 1, brB)); W.multiply(B[b]); R.copy(C); if (twB !== 1) R.multiply(SC.makeScale(twB, 1, 1 + (twB - 1) * .55)); R.multiply(B[PEITO]); poe(CLAV + l, ombro(R, W, Q.omb[l], S)); poe(b, W); osso(b + 1, f, B[b + 1], brB); W.copy(f).multiply(R.makeTranslation(0, -Q.v, 0)); if (v.mao[i]) W.copy(v.mao[i]); osso(b + 2, W, B[b + 2]); const Z = Q['dedos' + l][p.fato ? 1 : +v.pega[i]]; for (let k = 0; k < 10; k++) osso(DEDOS + l * 10 + k, W, v.lod > 1 ? B[b + 2] : Z[k]); }   // e o primeiro braço é o direito
    const H = X[14].multiplyMatrices(D, B[CABECA]); poe(CABECA, H); poe(PESCOCO, mist(R.multiplyMatrices(C, B[PEITO]), H, .5));
    const L = p.look, d = v.d, t = 40 * 16, t2 = 41 * 16;
    const cor = (base, o, c, w) => { E[base + o] = c.r; E[base + o + 1] = c.g; E[base + o + 2] = c.b; E[base + o + 3] = w; };
    const topCor = d.camada && L.vest ? L.vest : L.top;
    cor(t, 0, topCor, d.cima ? 1 + (L.padT || 0) : 0);
    cor(t, 4, L.leg, d.baixo ? 1 + (L.padB || 0) : 0);
    cor(t, 8, d.chapeu && L.hat || L.hair || L.top, d.cabelo ? 1 : 0);
    cor(t, 12, RISCA, d.risca ? 1 : 0);
    // Linha 41: cor independente da barba + modo de cabelo (careca/fade) + máscara da barba
    const bCor = L.barba || L.hair || topCor;
    const bid = d.rs ? (BARBA_ID[d.rs] ?? 0) : -1;
    const stubW = bid < 0 ? 0 : bid === 0 ? -1 : bid === 1 ? .62 : bid === 4 || bid === 5 ? .46 : .34;
    const pele = v.limpa ? v.kParte._cranio.tom : Q.fem ? PELE_M : PELE_H;
    const cabModo = v.limpa ? 0 : v.cabCfg?.bald ? 1 : v.cabCfg?.fade ? 2 : 0;
    const eye = v.kParte?.H?.olho || [0, 1.65, .06];
    cor(t2, 0, bCor, stubW);
    cor(t2, 4, pele, cabModo);
    E[t2 + 8] = Math.max(0, bid); E[t2 + 9] = eye[1]; E[t2 + 10] = eye[2]; E[t2 + 11] = d.hero ? v.limpa ? 2 : 1 : 0;
    cor(t2, 12, L.tenis || L.leg, (L.tenis ? 1 : 0) + (d.alcas ? 2 : 0));
    v.s.boneTexture.needsUpdate = true;
  }
}
