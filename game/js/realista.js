// Pessoas realistas: corpos e cabeças com esqueleto (pasta gente/), movidos pelas mesmas posições que o actors.js calcula para o boneco de peças.
// Cada osso recebe a matriz da peça correspondente (coxa, canela, tronco, braço...), por isso todas as poses do jogo servem sem animações próprias.
// Enquanto um modelo não chega, ou se faltar, desenha-se o boneco de peças.
//   gente/<id>c.bin corpo, <id>k.bin cabeça: tamanho do índice, índice em JSON, geometria com três níveis de pormenor e as imagens
//   imagens: cor, relevo, mascara (roupa que se pode tingir: vermelho cima, verde baixo; na cabeça, o cabelo), cabelo recortado, equip (cinto)
import { THREE, hash } from './util.js';
import { U } from './mats.js';
import { junta } from './ricochete.js';
import { PUNHO } from './mota.js';

const M = () => new THREE.Matrix4(), V = (x, y, z) => new THREE.Vector3(x, y, z), BAIXO = V(0, -1, 0), NO = 39, LINHAS = 64;
// ossos, pela ordem dos ficheiros
const [ANCA, MEIO, PEITO, PESCOCO, CABECA, COXA, CANELA, PE] = [0, 1, 2, 3, 4, 5, 6, 7], BRACO = 11, CLAV = 17, DEDOS = 19;
const NOMES = ['Pelvis', 'Spine', 'Spine2', 'Neck', 'Head', 'L Thigh', 'L Calf', 'L Foot', 'R Thigh', 'R Calf', 'R Foot', 'L UpperArm', 'L Forearm', 'L Hand', 'R UpperArm', 'R Forearm', 'R Hand', 'L Clavicle', 'R Clavicle'];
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
  vizinha: [['m3', 'm3'], ['m2', 'm3']], avo: [['m3', 'm3'], ['m2', 'm3']], gnr: [['h13', 'h13'], ['h13', 'h1'], ['h13', 'h3']], largo: [['h7', 'h10']], dono: [['h6', 'h6']], vendedor: [['h3', 'h3']]
};
// roupas de quem joga, pela ordem de OUTFITS: [corpo, tingir com as cores da roupa?]
const ROUPA = { nelo: [['h2', 0], ['h7', 1], ['h9', 1], ['h3', 0], ['h1', 1], ['h1', 0], ['h6', 0]], lidia: [['m1', 0], ['m1', 1], ['m1', 1], ['m1', 1], ['m1', 1], ['m1', 1], ['m1', 1]] };
const JEITO = { velhote: [.045, .8, ''], avo: [.05, .72, ''], vizinha: [.05, .8, ''], gnr: [.02, 1, 'ancas'], mulher: [.03, .95, ''], lidia: [.03, 1, ''], mecanico: [.045, .9, ''] }, NORMAL = [.025, .95, ''];
const RISCA = new THREE.Color(0x8f2f2a), sem1 = new WeakMap();
export function escolhe(p) {
  const L = p.look, t = L.real || (POR[L.tipo] ? L.tipo : 'homem'); if (L.of !== undefined && ROUPA[t]) { const [c, tinge] = ROUPA[t][L.of] || ROUPA[t][0]; return { c, k: ROUPA[t][0][0], cima: tinge, baixo: tinge, cabelo: L.cb >= 0 }; }
  let d = sem1.get(L); if (!d) { const s = p.sem || Math.round((L.top.r * 91 + L.leg.g * 57 + L.skin.b * 33) * 997), h = n => hash(s % 9973, n), A = POR[t], [c, k] = A[h(1) * A.length | 0], gnr = t === 'gnr'; sem1.set(L, d = { c, k, cima: gnr || t === 'largo' || h(2) < .62, baixo: gnr || t === 'largo' || h(3) < .4, cabelo: gnr && k === 'h13', chapeu: gnr, risca: t === 'largo' }); if (c === 'h11' || c === 'h12' || t === 'dono') d.cima = d.baixo = false; if (c === 'h8') d.cima = false; } return d;
}

// ---------- modelos: vêm em segundo plano, um a um
const CLAREIA = 'float lu(vec3 c){return dot(c,vec3(.3,.59,.11));} vec3 tinge(vec3 c,vec3 t,float m){return t*clamp(pow(lu(c)/m,.8),.12,2.4);}';
export class Reais {
  constructor(cena, dentro) {
    this.cena = cena; this.dentro = dentro; this.simples = matchMedia('(pointer:coarse)').matches; this.partes = new Map(); this.vivos = new Map(); this.q = 0; this.espera = []; this.Q = {}; this.on = true;
    this.nulo = { put() { } };
  }
  // começa a ir buscar; primeiro quem joga e quem está perto do arranque
  busca(primeiro = []) { const T = ['h2c', 'h2k', 'm1c', 'm1k', 'm3c', 'm3k', 'h1c', 'h1k', 'm2c', 'm2k', 'h13c', 'h13k', 'h4c', 'h4k', 'h3c', 'h3k', 'h7c', 'h9k', 'h9c', 'h10k', 'h11c', 'h8c', 'h8k', 'h5c', 'h5k', 'm4c', 'm4k', 'm5c', 'm5k', 'h6c', 'h6k', 'h12c', 'h12k'], F = [...new Set([...primeiro, ...T])]; this.total = F.length; let n = 0; const vai = async () => { while (n < F.length) { const k = F[n++]; try { this.partes.set(k, await this.traz(k)); } catch (e) { console.warn('pessoa em falta', k, e); } this.espera = this.espera.filter(f => !f(this)); } }; return Promise.all([vai(), vai(), vai()]); }
  async imagem(b, cor) {
    const l = this.simples ? .5 : 1; let i = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (l < 1 && i.width > 300) { const p = i; i = await createImageBitmap(p, { resizeWidth: p.width * l, resizeHeight: p.height * l, resizeQuality: 'medium', premultiplyAlpha: 'none' }); p.close(); }
    const t = new THREE.Texture(i); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (cor) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  }
  async traz(k) {
    const r = await fetch(new URL(`../gente/${k}.bin`, import.meta.url)); if (!r.ok) throw r.status; const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
    const I = (m, c) => { const i = H.img[m]; return i ? this.imagem(new Blob([new Uint8Array(b, o + i[0], i[1])], { type: i[2] }), c) : null; }, [cor, rel, mas, cab, eq] = await Promise.all([I('cor', 1), this.simples ? null : I('relevo'), I('mascara'), I('cabelo', 1), I('equip', 1)]);
    const geo = q => { const g = new THREE.BufferGeometry(), A = (T, x, c, N) => new THREE.BufferAttribute(new T(b, o + x, q.nv * c), c, N), p = new Float32Array(new Int16Array(b, o + q.p, q.nv * 3)); for (let i = 0; i < p.length; i++) p[i] /= 16000; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', A(Int8Array, q.n, 3, true)); g.setAttribute('uv', A(Uint16Array, q.u, 2, true)); g.setAttribute('skinIndex', A(Uint8Array, q.J, 4, false)); g.setAttribute('skinWeight', A(Uint8Array, q.w, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + q.i, q.ni), 1)); return g; };
    const P = H.lod[0].map((q, i) => { const c = q.m === 'opacity'; return { nome: q.m, geo: H.lod.map(l => geo(l.find(x => x.m === q.m) || l[i])), mat: this.material(c ? { map: cab, alphaTest: .35, side: THREE.DoubleSide } : q.m === 'equipment' ? { map: eq } : { map: cor, ...(rel ? { normalMap: rel } : 0) }, c ? 2 : q.m === 'body' ? 1 : q.m === 'head' ? 3 : 0, mas, H.lum) }; });
    return { H, P, fem: k[0] === 'm' };
  }
  // tipo: 1 corpo, 2 cabelo recortado, 3 cabeça, 0 sem cores
  material(o, tipo, mas, lum) {
    const m = new THREE.MeshLambertMaterial(o), D = this.dentro, L = lum.map(v => Math.max(v, .004)); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uNight: U.night, uCasa: D.casa.m, uCasaOn: D.casa.on, uCasaBox: D.casa.box, uCasaY: D.casa.y, uCasaCor: D.casa.cor, uMk: { value: mas } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uCasa; varying vec3 vCasa; varying vec4 vTa,vTb,vTc,vTd;').replace('#include <project_vertex>', '#include <project_vertex>\n' + D.v + '\n{ mat4 cz=getBoneMatrix(40.); vTa=cz[0]; vTb=cz[1]; vTc=cz[2]; vTd=cz[3]; }');
      const cor = tipo === 1 ? `{ vec4 mk=texture2D(uMk,vMapUv); vec3 b=diffuseColor.rgb; if(vTa.w>.5) b=mix(b,vTd.w>.5&&lu(diffuseColor.rgb)>${(L[0] * 3).toFixed(4)}?vTd.rgb:tinge(diffuseColor.rgb,vTa.rgb,${L[0].toFixed(4)}),smoothstep(.35,.65,mk.r)); if(vTb.w>.5) b=mix(b,vTd.w>.5&&lu(diffuseColor.rgb)>${(L[1] * 5).toFixed(4)}?vTd.rgb:tinge(diffuseColor.rgb,vTb.rgb,${L[1].toFixed(4)}),smoothstep(.35,.65,mk.g)); diffuseColor.rgb=b; }` : tipo === 3 ? `if(vTc.w>.5) diffuseColor.rgb=mix(diffuseColor.rgb,tinge(diffuseColor.rgb,vTc.rgb,${L[0].toFixed(4)}),texture2D(uMk,vMapUv).r);` : tipo === 2 ? `if(vTc.w>.5) diffuseColor.rgb=tinge(diffuseColor.rgb,vTc.rgb,${L[0].toFixed(4)});` : '';
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform mat4 uCasa; uniform float uCasaOn; uniform vec4 uCasaBox; uniform vec2 uCasaY; uniform vec3 uCasaCor; uniform sampler2D uMk; varying vec3 vCasa; varying vec4 vTa,vTb,vTc,vTd; ' + CLAREIA).replace('#include <map_fragment>', '#include <map_fragment>\n' + cor).replace('#include <opaque_fragment>', '{ float ol=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),4.); outgoingLight+=diffuseColor.rgb*ol*mix(.35,.08,uNight); }\n' + D.f);
    }; m.customProgramCacheKey = () => 'real' + tipo + L.join(); junta(m); return m;
  }
  // medidas do boneco para este esqueleto, com os nomes que o actors.js usa
  medidas(c) {
    if (this.Q[c.fem]) return this.Q[c.fem]; const J = c.H.j, O = J['L Thigh'], h = O[1], om = J['L UpperArm'], pc = J.Neck, q = (h - .075) / .835, d = (a, b) => Math.hypot(...J[a].map((v, i) => v - J[b][i])), tor = J['L Foot'][1] - .075;
    const Q = { nome: 'real', perna: h, q, px: O[0], lm: 1, coxa: .088, ab: .028, ox: om[0], oy: om[1] - h, oz: om[2] - O[2], py: pc[1] - h, pz: pc[2] - O[2], br: 1, u: d('L UpperArm', 'L Forearm'), v: d('L Forearm', 'L Hand'), mao: 1.25, cab: [.215, .035], chapeu: [1, 1, 1, 0, 0], jeito: NORMAL, saia: null, dois: null, O, tor };
    // de repouso para a posição da peça: cada osso vira para baixo, estica até ao comprimento que a pose usa e passa a contar da junta
    const P = this.P = {}, j = n => V(...J[n]), T = (x, y, z) => M().makeTranslation(x, y, z), vira = (a, b, k = 1) => { const e = j(a), r = new THREE.Quaternion().setFromUnitVectors(j(b).sub(e).normalize(), BAIXO); return { r, m: M().makeScale(1, k, 1).multiply(M().makeRotationFromQuaternion(r)).multiply(T(-e.x, -e.y, -e.z)) }; }, B = Q.B = [];
    const tr = T(0, -h, -O[2]); B[ANCA] = B[MEIO] = B[PEITO] = tr; B[PESCOCO] = B[CABECA] = T(-pc[0], -pc[1], -pc[2]);
    ['L', 'R'].forEach((s, i) => {
      const a = COXA + i * 3, b = BRACO + i * 3; B[a] = vira(s + ' Thigh', s + ' Calf', .43 * q / d('L Thigh', 'L Calf')).m; B[a + 1] = vira(s + ' Calf', s + ' Foot', (.405 * q - tor) / d('L Calf', 'L Foot')).m; const f = J[s + ' Foot'], dd = J['L Toe0'], y = Math.atan2(dd[0] - J['L Foot'][0], dd[2] - J['L Foot'][2]) * (i ? 1 : -1) * .5; B[a + 2] = T(0, tor, -.012).multiply(M().makeRotationY(y)).multiply(T(-f[0], -f[1], -f[2]));
      B[b] = vira(s + ' UpperArm', s + ' Forearm').m; B[b + 1] = vira(s + ' Forearm', s + ' Hand').m; const mao = vira(s + ' Hand', s + ' Finger2'); B[b + 2] = mao.m;
      // dedos: meio dobrados (à vontade) e fechados (a agarrar), já em medidas da mão. A palma está virada para dentro
      const D = Q['dedos' + i] = FORMAS.map(() => []), den = i ? 1 : -1, eixo = V(0, -1, 0).cross(V(den, 0, 0)).normalize(); for (const [n, F] of FORMAS.entries()) for (let k = 0; k < 5; k++) { const ang = F[k][0], an2 = F[k][1]; const g = (o, e, t, base) => { const p = o.clone(); return T(p.x, p.y, p.z).multiply(M().makeRotationAxis(e, t)).multiply(T(-p.x, -p.y, -p.z)).multiply(base); }, p0 = j(`${s} Finger${k}`).applyMatrix4(mao.m), p1 = j(`${s} Finger${k}1`).applyMatrix4(mao.m), pol = !k, e = pol ? V(0, 0, 1).cross(V(den, 0, 0)).lerp(eixo, .35).normalize() : eixo, t = ang, A = g(p0, e, t, mao.m), q1 = p1.clone().applyMatrix4(g(p0, e, t, M())); D[n].push(A, g(q1, e, an2, A)); }
    }); return this.Q[c.fem] = Q;
  }
  // antes de se entrar no jogo: mede os corpos, manda as texturas para a placa gráfica e deixa uma pessoa de cada em cena, para tudo ficar compilado. Devolve quem as tira
  async aquece(ren, conta) {
    const K = [...this.partes.keys()], C = K.filter(k => k.endsWith('c')), H = K.filter(k => k.endsWith('k')), V = []; let n = 0;
    for (const k of K) { const p = this.partes.get(k); if (p.H?.j && k.endsWith('c')) this.medidas(p); for (const q of p.P) for (const t of [q.mat.map, q.mat.normalMap]) if (t?.image) ren.initTexture(t); if (++n % 3 === 0) await conta(n / K.length); }
    for (let i = 0; i < Math.max(C.length, H.length); i++) if (C.length && H.length) { const v = this.nasce({ c: '', k: '' }, this.partes.get(C[i % C.length]), this.partes.get(H[i % H.length])); for (const m of v.m) m.frustumCulled = false; V.push(v); } return () => { for (const v of V) this.larga(v); };
  }
  // para pôr coisas por cima de uma pessoa (vendedor.js): medidas com a superfície do tronco, a contar da anca, e da cabeça, a contar do pescoço
  medidasDe(p) {
    const d = escolhe(p), c = this.partes.get(d.c + 'c'), k = this.partes.get(d.k + 'k'); if (!c || !k) return null; const Q = this.medidas(c), corta = (g, o, ok) => { const r = new THREE.BufferGeometry(), a = g.attributes, I = g.index.array, L = []; for (let i = 0; i < I.length; i += 3) if ([0, 1, 2].every(q => ok(a.skinIndex.getX(I[i + q])))) L.push(I[i], I[i + 1], I[i + 2]); r.setAttribute('position', a.position.clone()); r.translate(-o[0], -o[1], -o[2]); r.setIndex(L); return r; };
    const n = c.H.j.Neck, e = k.H.olho; return { ...Q, tronco: corta(c.P[0].geo[1], [0, Q.perna, Q.O[2]], i => i <= PEITO || i === COXA || i === COXA + 3), perto: corta(k.P[0].geo[0], n, () => true), olho: [Math.abs(e[0]) - n[0], e[1] - n[1], e[2] - n[2] + .002] };
  }
  // o modelo de uma pessoa, ou nada se ainda não chegou
  de(p) { if (p.look.pecas) return null;
    if (!this.on) return null; const d = escolhe(p), c = this.partes.get(d.c + 'c'), k = this.partes.get(d.k + 'k'); if (!c || !k) return null; let v = this.vivos.get(p.id); if (!v || v.d.c !== d.c || v.d.k !== d.k) { if (v) this.larga(v); this.vivos.set(p.id, v = this.nasce(d, c, k)); } v.d = d; return v;
  }
  nasce(d, c, k) {
    const os = Array.from({ length: 1 }, () => new THREE.Bone()), s = new THREE.Skeleton(os, [M()]); s.boneMatrices = new Float32Array(LINHAS * 16); s.boneTexture = new THREE.DataTexture(s.boneMatrices, 16, 16, THREE.RGBAFormat, THREE.FloatType); s.boneTexture.needsUpdate = true; s.update = () => { };
    const bola = new THREE.Sphere(V(0, 0, 0), 1.7), m = [...c.P, ...k.P].map(q => { const o = new THREE.SkinnedMesh(q.geo[0], q.mat); o.bindMode = 'detached'; o.skeleton = s; o.matrixAutoUpdate = false; o.boundingSphere = bola; o.castShadow = o.receiveShadow = true; o.geos = q.geo; this.cena.add(o); return o; });
    return { d, s, m, bola, E: s.boneMatrices, Q: { ...this.medidas(c) }, q: this.q, X: Array.from({ length: 24 }, M), maos: [M(), M()], mao: [null, null] };
  }
  larga(v) { for (const o of v.m) this.cena.remove(o); v.s.boneTexture.dispose(); }
  begin() { this.q++; }
  end() { for (const [id, v] of this.vivos) { const on = v.q === this.q; for (const o of v.m) o.visible = on; if (this.q - v.q > 900) { this.larga(v); this.vivos.delete(id); } } }
  // ---------- uma pessoa, peça a peça, pela ordem em que o actors.js as calcula
  abre(v, p, A, d) { v.q = this.q; v.pn = v.bn = 0; v.lod = Math.min(2, (d < 81 ? 0 : d < 900 ? 1 : 2) + (this.simples ? 1 : 0)); v.X[0].copy(A); v.bola.center.setFromMatrixPosition(A); v.pega = [0, 0]; v.mao = [null, null]; const Q = v.Q; Q.jeito = JEITO[p.look.tipo] || NORMAL; for (const o of v.m) o.geometry = o.geos[v.lod]; this.v = v; }
  peca(k, m) { const v = this.v; if (k === 'coxa') v.X[1 + v.pn * 3].copy(m); else if (k === 'canela') v.X[2 + v.pn * 3].copy(m); else if (k === 'sapato') v.X[3 + v.pn++ * 3].copy(m); else if (k === 'manga' || k === 'braco') v.X[8 + v.bn * 2].copy(m); else if (k === 'punho' || k === 'antebraco') v.X[9 + v.bn++ * 2].copy(m); }
  // matriz da mão que pega num objeto: ob é a matriz dele, g o lado (-1 direita). E o contrário: onde fica o objeto que a mão leva
  naMao(k, g, ob, out) { return out.multiplyMatrices(ob, PEGAS[k][g].m); }
  daMao(k, g, mao, out) { return out.multiplyMatrices(mao, PEGAS[k][g].i); }
  forma(k, g) { return PEGAS[k][g][0]; }
  tronco(m) { this.v.X[7].copy(m); }
  fecha(v, p, D) {
    const E = v.E, Q = v.Q, B = Q.B, X = v.X, R = this.R ||= M(), S = this.S ||= M(), W = this.W ||= M(), poe = (i, m) => m.toArray(E, i * 16), osso = (i, m, b) => poe(i, R.multiplyMatrices(m, b)), mist = (a, b, t) => { const x = a.elements, y = b.elements, z = S.elements; for (let i = 0; i < 16; i++) z[i] = x[i] + (y[i] - x[i]) * t; return S; }, A = X[0], C = X[7];
    osso(ANCA, A, B[ANCA]); osso(MEIO, mist(A, C, .6), B[MEIO]); osso(PEITO, C, B[PEITO]);
    for (let i = 0; i < 2; i++) { const a = COXA + i * 3; osso(a, X[1 + i * 3], B[a]); osso(a + 1, X[2 + i * 3], B[a + 1]); osso(a + 2, X[3 + i * 3], B[a + 2]); }   // a primeira perna é a esquerda
    for (let i = 0; i < 2; i++) { const l = 1 - i, b = BRACO + l * 3, o = X[8 + i * 2], f = X[9 + i * 2]; W.multiplyMatrices(o, B[b]); poe(b, W); R.multiplyMatrices(C, B[PEITO]); poe(CLAV + l, mist(R, W, .3)); osso(b + 1, f, B[b + 1]); W.copy(f).multiply(R.makeTranslation(0, -Q.v, 0)); if (v.mao[i]) W.copy(v.mao[i]); osso(b + 2, W, B[b + 2]); const Z = Q['dedos' + l][+v.pega[i]]; for (let k = 0; k < 10; k++) osso(DEDOS + l * 10 + k, W, v.lod > 1 ? B[b + 2] : Z[k]); }   // e o primeiro braço é o direito
    const H = X[14].multiplyMatrices(D, B[CABECA]); poe(CABECA, H); poe(PESCOCO, mist(R.multiplyMatrices(C, B[PEITO]), H, .5));
    const L = p.look, d = v.d, t = 40 * 16, cor = (o, c, on) => { E[t + o] = c.r; E[t + o + 1] = c.g; E[t + o + 2] = c.b; E[t + o + 3] = on ? 1 : 0; }; cor(0, L.top, d.cima); cor(4, L.leg, d.baixo); cor(8, d.chapeu && L.hat || L.hair || L.top, d.cabelo); cor(12, RISCA, d.risca); v.s.boneTexture.needsUpdate = true;
  }
}
