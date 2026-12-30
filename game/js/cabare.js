// Fato de cena de cabaré para as bailarinas do Damas Bar: corpete de lantejoulas, luvas compridas, diadema de plumas e leques.
// Tudo são malhas presas ao mesmo esqueleto da pessoa (realista.js), nas medidas do corpo em repouso; a saia é feita à parte em damas_dentro.js.
import { THREE, hash, lerp, clamp, rgb } from './util.js';

const CABECA = 4, MAO = [13, 16], V = (x, y, z) => new THREE.Vector3(x, y, z);
let pena, lant;
// lantejoulas: discos miúdos sobrepostos, uns mais acesos do que outros. O quadradinho do canto é liso, para as luvas
export function texLantejoula() {
  if (lant) return lant; const k = document.createElement('canvas'); k.width = k.height = 512; const q = k.getContext('2d'); q.fillStyle = '#8a8a8a'; q.fillRect(0, 0, 512, 512); for (let j = 0; j < 33; j++) for (let i = 0; i < 33; i++) { const a = hash(i % 32, j % 32), v = a > .9 ? 255 : 95 + a * 105 | 0, x = (i + (j % 2) * .5) * 16, y = j * 16; q.fillStyle = `rgb(${v * .55 | 0},${v * .55 | 0},${v * .55 | 0})`; q.beginPath(); q.arc(x, y, 9.4, 0, 7); q.fill(); q.fillStyle = `rgb(${v},${v},${v})`; q.beginPath(); q.arc(x - .8, y - 1, 7.4, 0, 7); q.fill(); }
  q.fillStyle = '#fff'; q.fillRect(0, 0, 14, 14); lant = new THREE.CanvasTexture(k); lant.flipY = false; lant.wrapS = lant.wrapT = THREE.RepeatWrapping; lant.colorSpace = THREE.SRGBColorSpace; lant.anisotropy = 4; return lant;
}
const LISO = [.012, .012];
// uma pluma branca: haste e barbas finas, com as pontas soltas
function texPena() {
  if (pena) return pena; const k = document.createElement('canvas'); k.width = 128; k.height = 512; const q = k.getContext('2d'); q.lineCap = 'round';
  for (let i = 0; i < 520; i++) { const t = i / 520, y = 500 - t * 470, l = 58 * Math.sin(Math.PI * Math.min(1, .12 + t * .8)) ** .6 * (.8 + .2 * hash(i, 1)), v = 185 + hash(i, 2) * 70 | 0; q.strokeStyle = `rgb(${v},${v},${v})`; q.lineWidth = 2.6; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(64, y); q.quadraticCurveTo(64 + s * l * .6, y - 14, 64 + s * l, y - 26 + hash(i, 3 + s) * 22); q.stroke(); } }
  q.strokeStyle = '#d8d2c4'; q.lineWidth = 5; q.beginPath(); q.moveTo(64, 511); q.lineTo(64, 40); q.stroke(); pena = new THREE.CanvasTexture(k); pena.colorSpace = THREE.SRGBColorSpace; pena.anisotropy = 4; return pena;
}
export class Malha {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.j = []; this.w = []; }
  v(p, n, u, c, j, w) { this.p.push(...p); this.n.push(...n); this.u.push(...u); this.c.push(...c.map(e => clamp(e, 0, 1))); this.j.push(...j); this.w.push(...w); }
  geo() { const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); A('position', this.p, 3); A('normal', this.n, 3); A('uv', this.u, 2); A('color', this.c, 3); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.j), 4)); A('skinWeight', this.w, 4); return g; }
}
// casca por cima da pele: corpete no tronco e luva do cotovelo aos dedos
function casca(g, cor) {
  const m = new Malha(), P = g.attributes.position, N = g.attributes.normal, J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index.array, luvaC = [.93, .90, .86];
  const dom = i => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > w) { w = W.getComponent(i, k); b = J.getComponent(i, k); } return b; };
  for (let i = 0; i < I.length; i += 3) {
    const t = [I[i], I[i + 1], I[i + 2]], b = t.map(dom), y = t.map(k => P.getY(k)), luva = b.every(k => k >= 11 && k !== 17 && k !== 18) && t.every(k => Math.abs(P.getX(k)) > .335), corp = !luva && b.every(k => k <= 2 || k >= 17 && k < 19 || k === 5 || k === 8) && y.every(k => k > .9 && k < 1.375); if (!luva && !corp) continue;
    const c = luva ? luvaC : cor.map(e => e * 2.1), e = luva ? .0035 : .006, a0 = Math.atan2(P.getX(t[0]), P.getZ(t[0]) + .03);
    for (const k of t) m.v([P.getX(k) + N.getX(k) * e, P.getY(k) + N.getY(k) * e, P.getZ(k) + N.getZ(k) * e], [N.getX(k), N.getY(k), N.getZ(k)], luva ? LISO : (() => { let a = Math.atan2(P.getX(k), P.getZ(k) + .03); if (a - a0 > Math.PI) a -= 2 * Math.PI; else if (a0 - a > Math.PI) a += 2 * Math.PI; return [a / Math.PI * 1.5 + 4, P.getY(k) * 3.2]; })(), c, [0, 1, 2, 3].map(q => J.getComponent(k, q)), [0, 1, 2, 3].map(q => W.getComponent(k, q)));
  }
  return m.geo();
}
// uma pluma: nasce em o, cresce para d e a ponta cai para q; l é o comprimento, a a largura, s o lado da largura
function pluma(m, osso, o, d, q, s, l, a, cor) {
  const n = 7, L = [], nn = d.clone().cross(s).normalize().toArray(); for (let i = 0; i <= n; i++) { const t = i / n, c = o.clone().addScaledVector(d, l * t).addScaledVector(q, l * .34 * t * t * t); L.push([c.clone().addScaledVector(s, -a / 2).toArray(), c.clone().addScaledVector(s, a / 2).toArray(), t]); }
  const p = (i, k) => { const t = L[i][2]; m.v(L[i][k], nn, [k, t], cor.map(e => lerp(e * .7, Math.min(1, e * 1.15 + .06), t)), [osso, 0, 0, 0], [1, 0, 0, 0]); }; for (let i = 0; i < n; i++) { p(i, 0); p(i, 1); p(i + 1, 1); p(i, 0); p(i + 1, 1); p(i + 1, 0); }
}
export function fatoCabare(real, corpo, cabeca, { cor, plumas }) {
  const ouro = rgb(0xe0b04a), c = rgb(cor), pl = rgb(plumas), cascas = corpo.P[0].geo.map(g => casca(g, c)), H = corpo.H.j, e = cabeca.H.olho, pen = new Malha(), dia = new Malha();
  // diadema: fita dourada com pedras a meio da testa e sete plumas a abrir por trás
  const yt = e[1] + .078, zc = e[2] - .085, R = [.083, .098]; for (let i = 0; i < 26; i++) { const A = k => -1.75 + 3.5 * k / 26, q = (k, y) => [Math.sin(A(k)) * R[0], y + .012 * Math.cos(A(k)), zc + Math.cos(A(k)) * R[1]], h = .012 + .014 * Math.max(0, Math.cos(A(i + .5) * 1.4)), n = [Math.sin(A(i + .5)), .2, Math.cos(A(i + .5))], b = i % 3 === 1 ? [1, .97, .9] : ouro.map(v => v * (.8 + .4 * hash(i, 5))); for (const [k, y] of [[i, yt - .008], [i + 1, yt - .008], [i + 1, yt + h], [i, yt - .008], [i + 1, yt + h], [i, yt + h]]) dia.v(q(k, y), n, LISO, b, [CABECA, 0, 0, 0], [1, 0, 0, 0]); }
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .29, d = V(Math.sin(a), Math.cos(a), -.16).normalize(), s = V(Math.cos(a), -Math.sin(a), 0); pluma(pen, CABECA, V(Math.sin(a) * .06, yt - .012 + Math.cos(a) * .02, zc + .045 - Math.abs(i - 3) * .012), d, V(Math.sin(a) * .5, -.35, -.8), s, .33 - Math.abs(i - 3) * .03, .10, pl); }
  // leques: onze plumas a abrir da mão, no plano dos dedos
  ['L', 'R'].forEach((l, k) => { const j = n => V(...H[`${l} ${n}`]), o = j('Finger2'), d = o.clone().sub(j('Hand')).normalize(), p = j('Finger1').sub(j('Finger4')); p.addScaledVector(d, -p.dot(d)).normalize(); const f = d.clone().cross(p); for (let i = 0; i < 9; i++) { const a = (i - 4) * .25, u = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(p, Math.sin(a)), s = p.clone().multiplyScalar(Math.cos(a)).addScaledVector(d, -Math.sin(a)); pluma(pen, MAO[k], o.clone().addScaledVector(f, (i % 2 - .5) * .008), u, f, s, .34, .115, pl); } });
  const liso = real.matCabare ||= real.material({ map: texLantejoula(), vertexColors: true, side: THREE.DoubleSide }, 0, null, [.5]), penas = real.matPenas ||= real.material({ map: texPena(), vertexColors: true, alphaTest: .4, side: THREE.DoubleSide }, 0, null, [.51]), g1 = dia.geo(), g2 = pen.geo();
  return [{ geo: cascas, mat: liso }, { geo: [g1, g1, g1], mat: liso }, { geo: [g2, g2, g2], mat: penas }];
}
// a saia: cinta dourada, três folhos de lantejoulas com barra dourada e tule claro por baixo, a contar da cintura
export function saiaCabare(cor, claro) {
  const m = new Malha(), n = 120, TAU = Math.PI * 2, c = rgb(cor), cl = rgb(claro), our = rgb(0xe0b04a);
  const pano = (y0, y1, r0, r1, k, cr, on, liso) => { const P = (i, j) => { const t = j / k, a = i / n * TAU, r = lerp(r0, r1, t ** .8) * (1 + on * t * Math.sin(a * 15)); return [Math.cos(a) * r, lerp(y0, y1, t), Math.sin(a) * r * .9]; }, U = (i, j) => liso ? LISO : [i / n * 6, lerp(y0, y1, j / k) * 3.2];
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = (i + .5) / n * TAU, v = .92 + .3 * Math.sin(a * 15) * (on ? 1 : .2) - .2 * (1 - j / k), o = (on && !liso && j === k - 1 ? our : cr).map(e => e * v * (liso ? .8 : 1.45)), N = [Math.cos(a), .3, Math.sin(a)]; for (const [x, y] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) m.v(P(i + x, j + y), N, U(i + x, j + y), o, [0, 0, 0, 0], [1, 0, 0, 0]); } };
  pano(.10, .075, .10, .152, 2, c, 0); pano(.075, .02, .152, .172, 2, our, 0); pano(.03, -.17, .168, .285, 8, c, .05); pano(-.13, -.29, .205, .365, 7, c, .07); pano(-.25, -.40, .275, .43, 7, c, .08); pano(-.2, -.435, .26, .42, 5, cl, .1, 1);
  const g = m.geo(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: texLantejoula(), vertexColors: true, side: THREE.DoubleSide }));
}
