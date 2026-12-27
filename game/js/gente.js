import { THREE, Geo, TAU, clamp, lerp } from './util.js';

// Figuras da vila: caricatura com corpos bem diferentes, olhos pequenos e cores gastas.
// Cada tipo é uma lista de medidas; as peças são esculpidas uma vez, ao abrir o jogo, e partilhadas por todos os que têm esse tipo.
// Para criar uma pessoa nova, basta acrescentar um tipo aqui.
//   corpo: perna, tronco, ombro, cinta, barriga, costas (curvadas), afasta (pés), pescoco, membro (grossura), peito
//   cara: larg, alt, queixo, nariz [comprimento, largura, queda, bossa], olho (pálpebra 0 a 1), olheira, sob [grossura, dentro, fora], boca, torta, orelha, maca, cova
//   jeito: baloiço ao andar, passada, parado ('ancas', 'bolso', 'bengala')
const GENTE = {
  velhote: { perna: .7, tronco: .5, ombro: .165, cinta: .165, barriga: .12, costas: 1.15, afasta: .03, peito: -.005, pescoco: 0, calvo: 1, gola: 1, botoes: 1, colete: 1, colCor: 0x3f4238, jeito: [.05, .7, 'bengala'],
    cara: { larg: .94, alt: 1.03, queixo: .82, nariz: [1.75, 1.35, 1.2, .7], rubor: 1.8, olho: .75, olheira: 1.1, sob: [1.5, .8, -1.3], sobCor: 0xb9b4a8, boca: -.5, torta: .3, orelha: 1.35, cova: 2.2, maca: 1.3, ponta: 1.5, sombra: .25, tilt: -.18 } },
  vizinha: { perna: .68, tronco: .53, ombro: .195, cinta: .215, barriga: .24, costas: .25, afasta: 0, peito: .035, pescoco: -.005, membro: 1.12, gordo: 1.15, saia: 1, avental: 0x8f9a93, linha: .42, vol: .06, coque: 1, oculos: 1, brincos: 1, jeito: [.075, .75, 'ancas'],
    cara: { larg: 1.13, alt: .95, queixo: 1, boch: 1.1, nariz: [.95, 1.25, 0, 0], olho: .5, olheira: .6, sob: [.75, -.2, -.7], boca: -.55, bw: .85, maca: 1.7, cor: 1.4, labio: 1.2 } },
  rapaz: { perna: 1.02, tronco: .56, ombro: .172, cinta: .128, barriga: 0, costas: .75, afasta: .035, peito: -.012, pescoco: .045, membro: .8, gordo: .85, vol: .07, linha: .52, pat: 1, capuz: 1, jeito: [.02, .9, 'bolso'],
    cara: { larg: .86, alt: 1.12, queixo: .68, nariz: [1.35, .85, 0, .5], olho: 1, olheira: 1.7, sob: [1.15, .5, -.4], boca: .4, torta: 1.3, cova: 2.6, maca: 1.7, ponta: 1.1, orelha: 1.15, sombra: .18, cor: .5 } },
  mecanico: { perna: .77, tronco: .6, ombro: .26, cinta: .215, barriga: .3, costas: .3, afasta: .05, peito: .01, pescoco: -.02, membro: 1.26, gordo: 1.5, calvo: 1, barba: .14, fecho: 1, bolso: 1, jeito: [.06, .85, ''],
    cara: { larg: 1.12, alt: 1, queixo: 1.08, boch: .5, nariz: [1.15, 1.75, 0, 0], rubor: 1.6, olho: .5, olheira: .9, sob: [1.8, -1.3, .4], boca: -.2, testa: 1.9, maca: 1.4, cor: 1.2, orelha: 1.1, bigode: 1.15 } },
  guarda: { perna: .85, tronco: .54, ombro: .195, cinta: .155, barriga: .02, costas: -.15, afasta: .045, peito: .02, pescoco: .02, rabo: 1, gola: 1, bolso: 2, botoes: 1, cinto: 1, jeito: [.02, 1, 'ancas'],
    cara: { larg: .96, alt: 1.03, queixo: .86, nariz: [1, .85, 0, 0], olho: .55, olheira: .55, sob: [1.05, -.5, .1], boca: .05, torta: -.5, maca: 1.6, ponta: 1.3, cor: .6, labio: 1.25, tilt: .1 } },
  cabo: { perna: .82, tronco: .56, ombro: .225, cinta: .19, barriga: .17, costas: 0, afasta: .055, peito: .015, pescoco: 0, membro: 1.1, gordo: 1.2, gola: 1, bolso: 2, botoes: 1, cinto: 1, jeito: [.035, .95, 'ancas'],
    cara: { larg: 1.04, alt: 1.02, queixo: 1.08, boch: .4, nariz: [1.2, 1.2, .4, .3], rubor: 1.2, olho: .7, olheira: .9, sob: [1.45, -.7, .1], boca: -.6, maca: 1.1, ponta: 1.5, bigode: 1, sombra: .3 } },
  nelo: { perna: .88, tronco: .55, ombro: .2, cinta: .15, barriga: .02, costas: .1, afasta: .04, peito: .005, pescoco: .015, vol: .05, linha: .5, pat: 1, barba: .035, gola: 1, botoes: 1, colete: 1, cinto: 1, jeito: [.02, 1, ''],
    cara: { larg: .97, alt: 1.04, queixo: .9, nariz: [1.25, 1, 0, .4], olho: .6, olheira: .9, sob: [1.35, .1, -.1], boca: .2, torta: .7, maca: 1.4, ponta: 1.3, cova: 1.4 } },
  lidia: { perna: .9, tronco: .52, ombro: .172, cinta: .138, barriga: .02, costas: 0, afasta: .025, peito: .022, pescoco: .025, membro: .88, linha: .46, vol: .04, comprido: 1, brincos: 1, jeito: [.03, 1, ''],
    cara: { larg: .95, alt: 1.03, queixo: .78, nariz: [1.05, .8, -.2, .15], olho: .45, olheira: .5, sob: [.95, -.1, .2], boca: .35, torta: .6, maca: 1.7, labio: 1.35, cor: .9, tilt: .1 } },
  homem: { perna: .83, tronco: .55, ombro: .2, cinta: .175, barriga: .13, costas: .35, afasta: .04, peito: 0, pescoco: 0, linha: .56, pat: 1, gola: 1, botoes: 1, cinto: 1, jeito: [.03, .9, ''],
    cara: { larg: 1, alt: 1.05, queixo: .95, nariz: [1.45, 1.1, .7, .6], rubor: 1.2, olho: .75, olheira: 1.2, sob: [1.3, .3, -.7], boca: -.35, orelha: 1.25, cova: 1.2, sombra: .35, bigode: .95 } },
  esguio: { perna: 1.03, tronco: .57, ombro: .185, cinta: .135, barriga: .03, costas: .9, afasta: .03, peito: -.01, pescoco: .05, membro: .82, gordo: .85, calvo: 1, fecho: 1, gola: 1, jeito: [.02, .85, 'bolso'],
    cara: { larg: .84, alt: 1.14, queixo: .72, nariz: [1.6, .8, .9, .8], olho: .95, olheira: 1.8, sob: [1.1, -.6, .3], boca: -.4, torta: -.8, cova: 3, maca: 1.9, ponta: 1.5, orelha: 1.2, cor: .4 } },
  mulher: { perna: .83, tronco: .53, ombro: .18, cinta: .165, barriga: .07, costas: .1, afasta: .02, peito: .03, pescoco: .01, membro: .95, linha: .44, vol: .05, comprido: .6, fecho: 1, jeito: [.04, .95, ''],
    cara: { larg: 1.03, alt: 1, queixo: .84, boch: .4, nariz: [.9, 1.05, -.2, 0], olho: .6, olheira: .8, sob: [.9, .3, -.3], boca: -.1, torta: .4, maca: 1.5, labio: 1.2, cor: 1.1 } },
  avo: { perna: .64, tronco: .47, ombro: .16, cinta: .17, barriga: .16, costas: 1.35, afasta: 0, peito: .02, pescoco: -.01, membro: .92, saia: 1, linha: .44, vol: .05, coque: 1, botoes: 1, colete: 1, colCor: 0x34323a, jeito: [.06, .6, ''],
    cara: { larg: 1, alt: .97, queixo: .78, nariz: [1.4, 1, 1, .4], rubor: 1.3, olho: .8, olheira: 1.2, sob: [.8, .6, -.8], boca: -.7, bw: .8, cova: 2.4, maca: 1.5, ponta: 1.6, orelha: 1.15 } },
};
const CAB = 1.18, V = (x, y, z) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, cor = h => { const c = new THREE.Color(h), l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(new THREE.Color(l * 1.04, l, l * .92), .25); return [c.r, c.g, c.b]; };
// As cores vão em quatro grupos: 0 fixa, 1 a 3 multiplicam as três cores da pessoa (na cabeça: pele, cabelo; no tronco: roupa, colete)
const FIXA = 0, UM = 1, DOIS = 2, W = [1, 1, 1], k3 = v => [v, v, v];

// ---------- ferramentas de modelar
class Peca {
  constructor() { this.g = new Geo({ aS: 1 }); }
  // junta uma malha de anéis; cada ponto pode ter a sua cor
  aneis(R, s, c, { aberto = false, tampa = true, fora } = {}) {
    const n = R[0].length, m = R.length, P = [], I = [], K = [], w = aberto ? n - 1 : n; R.forEach(r => r.forEach(v => { P.push(v.x, v.y, v.z); K.push(typeof c === 'function' ? c(v) : c); }));
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < w; i++) { const q = j * n + i, b = j * n + (i + 1) % n; if (fora && [q, b, q + n, b + n].every(a => fora(R[a / n | 0][a % n]))) continue; I.push(q, b, b + n, q, b + n, q + n); }
    if (tampa && !aberto && !fora) for (const j of [0, m - 1]) { const o = R[j].reduce((s, v) => s.add(v), V(0, 0, 0)).multiplyScalar(1 / n), z = P.length / 3; P.push(o.x, o.y, o.z); K.push(typeof c === 'function' ? c(R[j][0]) : c); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; j ? I.push(a, b, z) : I.push(b, a, z); } }
    this.malha(P, I, s, K, aberto);
  }
  malha(P, I, s, K, dupla) {
    const p = i => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); let v = 0; for (let i = 0; i < I.length; i += 3) v += p(I[i]).dot(p(I[i + 1]).cross(p(I[i + 2]))); if (v < 0 && !dupla) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); const N = b.attributes.normal.array; let f = 1;
    if (dupla) { let q = 0; for (let i = 0; i < P.length; i += 3) q += N[i] * P[i] + N[i + 2] * P[i + 2]; if (q < 0) f = -1; } // cascas abertas: a face boa fica para fora
    const u = []; for (let i = 0; i < P.length / 3; i++) u.push(this.g.vert([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [N[i * 3] * f, N[i * 3 + 1] * f, N[i * 3 + 2] * f], K[i], { aS: s })); for (let i = 0; i < I.length; i += 3) f > 0 ? this.g.idx(u[I[i]], u[I[i + 1]], u[I[i + 2]]) : this.g.idx(u[I[i]], u[I[i + 2]], u[I[i + 1]]);
  }
  tubo(pts, rad, s, c, { n = 6, k = 2, a = 1, b = 1 } = {}) {
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), M = (pts.length - 1) * k, F = cv.computeFrenetFrames(M, false), R = [];
    for (let j = 0; j <= M; j++) { const u = j / k, i = Math.min(pts.length - 2, u | 0), t = u - i, r = lerp(rad[i], rad[i + 1], t * t * (3 - 2 * t)), q = cv.getPoint(j / M); R.push(Array.from({ length: n }, (_, h) => q.clone().addScaledVector(F.normals[j], Math.cos(h / n * TAU) * r * a).addScaledVector(F.binormals[j], Math.sin(h / n * TAU) * r * b))); }
    for (const e of [0, 1]) { const o = cv.getPoint(e), t = cv.getTangent(e).multiplyScalar(e ? 1 : -1), r = rad[e ? rad.length - 1 : 0], B = R[e ? R.length - 1 : 0].map(v => v.clone().sub(o).multiplyScalar(.6).add(o).addScaledVector(t, r * .7)); e ? R.push(B) : R.unshift(B); } this.aneis(R, s, c);
  }
  bola(p, r, s, c, e = W, n = 8, f) { const g = new THREE.SphereGeometry(r, n, Math.max(4, n * .7 | 0)); g.scale(...e); f?.(g); g.translate(p.x, p.y, p.z); this.junta(g, s, c); }
  caixa(p, t, s, c, f) { const g = new THREE.BoxGeometry(...t); f?.(g); g.translate(p.x, p.y, p.z); this.junta(g, s, c); }
  junta(g, s, c) { const P = g.attributes.position, N = g.attributes.normal, u = []; for (let i = 0; i < P.count; i++) u.push(this.g.vert([P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], c, { aS: s })); const I = g.index.array; for (let i = 0; i < I.length; i += 3) this.g.idx(u[I[i]], u[I[i + 1]], u[I[i + 2]]); }
}
const anel = (y, w, d, z = 0, n = 14, sq = 2.4, a0 = 0, a1 = TAU) => Array.from({ length: a1 - a0 > 6.28 ? n : n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, p = v => Math.sign(v) * Math.abs(v) ** (2 / sq); return V(p(Math.cos(a)) * w, y, z + p(Math.sin(a)) * d); });

// ---------- cabeça: origem na base do pescoço. perto: com todos os pormenores; longe: só o que se vê a mais de 20 metros
function cabeca(c, perto) {
  const f = c.cara, q = new Peca(), g = q.g, k = CAB, E = v => 1 + ((v ?? 1) - 1) * .95, hw = .092 * E(f.larg) * k, hh = .125 * E(f.alt) * k, hd = .108 * k, H = V(0, c.pescoco + .115 * k + .03, .025 + c.costas * .09), ns = perto ? 24 : 12, nr = perto ? 17 : 9;
  const G2 = (d, a, b, s) => Math.exp(-((d.x - a) ** 2 + (d.y - b) ** 2) / s / s), par = (d, a, b, s) => G2(d, a, b, s) + G2(d, -a, b, s);
  const hp = (d, e = 1) => {
    const { x, y, z } = d, t = sm(.15, -.9, y), F = sm(-.05, .35, z); let A = x * hw * (1 - (1 - E(f.queixo)) * t), D = z * hd * (z < 0 ? 1 - .38 * t : 1); A *= 1 + .09 * (f.boch || 0) * Math.exp(-((y + .42) ** 2) / .09);
    D += F * k * (.011 * E(f.testa) * (par(d, .33, .27, .2) + .6 * G2(d, 0, .27, .22)) - .017 * par(d, .36, .07, .17) + .012 * E(f.maca) * par(d, .47, -.2, .2) - .008 * E(f.cova) * par(d, .5, -.52, .2) + .008 * G2(d, 0, -.5, .22) + .02 * E(f.ponta) * G2(d, 0, -.88, .26)); return V(A * e + H.x, y * hh * e + H.y, D * e + H.z);
  };
  const D = (x, y) => V(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)));
  // esfera com mais pontos do lado da cara
  const esfera = h => { const R = []; for (let j = 0; j <= nr; j++) { const p = lerp(-Math.PI / 2 + .02, Math.PI / 2 - .02, j / nr), r = []; for (let i = 0; i < ns; i++) { const t = (i + .5) / ns * 2 - 1, a = Math.PI / 2 + Math.PI * Math.sign(t) * Math.abs(t) ** 1.45, d = V(Math.cos(p) * Math.cos(a), Math.sin(p), Math.cos(p) * Math.sin(a)); r.push(Object.assign(h(d), { d })); } R.push(r); } return R; };
  const tom = (t, a) => [0, 1, 2].map(i => lerp(1, t[i], a)); // tons por cima da cor da pele
  q.aneis(esfera(d => hp(d)), UM, v => { const d = v.d, z = d.z > 0 ? 1 : 0, a = clamp(.5 * (f.cor ?? 1) * par(d, .5, -.2, .22) * z, 0, .8), b = clamp(.55 * (f.olheira ?? .6) * par(d, .36, -.06, .14) * z, 0, .75), s = (f.sombra || 0) * sm(-.12, -.4, d.y) * sm(-.15, .2, d.z) * (1 - G2(d, 0, -.42, .12)), x = tom([1, .66, .6], a), y = tom([.5, .42, .48], b), w = tom([.35, .36, .4], s); return x.map((v, i) => v * y[i] * w[i]); });
  q.tubo([V(0, -.05, -.004), V(0, .02, .006), V(0, H.y - .05, H.z - .016)], [.062, .055, .054].map(r => r * (c.gordo || 1)), UM, k3(.86), { n: perto ? 9 : 6 });
  const os = .86 * k * (f.olho > .9 ? 1.04 : 1), sob = f.sobCor ? [FIXA, cor(f.sobCor)] : [DOIS, c.calvo ? k3(1) : k3(.8)];
  for (const s of [-1, 1]) {
    const p = hp(D(s * .36, .08)), r = .0215 * os, o = V(p.x, p.y, p.z - r * .3); q.bola(o, r, FIXA, cor(0xd9d1c0), W, perto ? 10 : 6); q.bola(V(o.x - r * .04 * s, o.y - .001, o.z + r * .77), r * .5, FIXA, cor(0x241912), [1, 1, .6], perto ? 8 : 5);
    if (perto) for (const rx of [-.72 + f.olho * .62, Math.PI + .5]) { const g2 = new THREE.SphereGeometry(r * 1.13, 10, 4, 0, TAU, 0, Math.PI / 2); g2.rotateX(rx); g2.rotateZ(s * (f.tilt || 0)); g2.translate(o.x, o.y, o.z); q.junta(g2, UM, [.84, .76, .73]); }
    const L = [hp(D(s * .15, .33 + f.sob[1] * .1)), hp(D(s * .36, .37)), hp(D(s * .56, .27 + f.sob[2] * .1))], t = .0085 * k * f.sob[0]; L.forEach(v => v.z += .004); q.tubo(L, [t, t * 1.1, t * .55], ...sob, { n: perto ? 5 : 4, k: perto ? 2 : 1 });
    q.bola(V(H.x + s * hw * .99, H.y - .002, H.z - .006), .034 * k * (f.orelha || 1), UM, [.95, .84, .8], [.38, 1, .68], perto ? 8 : 5, g => g.rotateZ(s * -.18));
  }
  { const [nl, nw, nd, bo] = f.nariz, n = 1.15 * k, l = .034 * E(nl) * n, w = .0165 * E(nw) * n, dr = .012 * nd * n, a = hp(D(0, .13)), b = hp(D(0, -.2)), t = tom([1, .72, .66], .55 * Math.min(1.5, f.rubor || .8)); q.tubo([V(0, a.y, a.z - .006), V(0, lerp(a.y, b.y, .45), lerp(a.z, b.z, .45) + l * (.45 + bo * .4)), V(0, b.y + .012 * k - dr, b.z + l), V(0, b.y - .004 - dr * .4, b.z + l * .25)], [.0095 * n, .0125 * n, w, w * .62], UM, t, { n: perto ? 9 : 5, k: perto ? 3 : 1 }); if (perto) for (const s of [-1, 1]) q.bola(V(s * w * .92, b.y + .006 * k - dr * .5, b.z + l * .35), w * .62, UM, t.map(v => v * .95), [1, .85, 1.1], 7); }
  { const m = .27 * (f.bw || 1), by = -.47, cu = f.boca * .07, as = (f.torta || 0) * .06, P = (x, y, z = .0015) => { const v = hp(D(x, y)); v.z += z; return v; }, r = .0042 * k; q.tubo([P(-m, by + cu - as), P(-m * .5, by + cu * .2), P(0, by), P(m * .5, by + cu * .2), P(m, by + cu + as)], [r * .6, r, r, r, r * .6], FIXA, cor(0x3d1b18), { n: 4, k: 1 });
    if (perto) q.tubo([P(-m * .6, by - .075), P(0, by - .085), P(m * .6, by - .075)], [.004 * k, .0075 * k * (f.labio || 1), .004 * k], UM, [.86, .6, .56], { n: 5 }); if (f.bigode) q.tubo([P(-m * 1.45, by - .03), P(-m * .8, by + .09), P(0, by + .13), P(m * .8, by + .09), P(m * 1.45, by - .03)].map(v => (v.z += .008 * k, v)), [.005, .014, .012, .014, .005].map(v => v * k * f.bigode), DOIS, k3(.9), { n: 6, k: perto ? 2 : 1 }); }
  // cabelo e barba: uma casca por fora da cabeça, com a linha do cabelo desenhada
  const casca = (dentro, gr, t) => q.aneis(esfera(d => { const i = dentro(d); return Object.assign(hp(d, lerp(.9, gr(d), i)), { i }); }).map(r => r.map(v => (v.i = dentro(v.d), v))), DOIS, k3(t), { fora: v => v.i < .02 });
  if (!c.calvo) casca(d => { const l = d.z > 0 ? c.linha ?? .5 : lerp(.12, -.55, sm(.05, -.5, d.z)); return sm(l - .06, l + .03, d.y + (d.z > .2 ? .03 * Math.sin(d.x * 14) : 0)); }, d => 1.07 + (c.vol || 0) * sm(.2, .9, d.y) * (1 + .5 * Math.sin(d.x * 9 + d.z * 7)), 1);
  else casca(d => sm(.36, .3, d.y) * sm(-.6, -.5, d.y) * sm(.12, .02, d.z), () => 1.07, 1);
  if (c.barba) casca(d => sm(-.22, -.33, d.y - .35 * sm(.35, .75, Math.abs(d.x)) * sm(.8, .1, d.z)) * sm(-.2, -.05, d.z) * (1 - Math.exp(-(((d.x / .26) ** 2 + ((d.y + .47) / .1) ** 2) ** 2))), d => 1.05 + c.barba * sm(-.4, -.95, d.y), .92);
  if (c.pat) for (const s of [-1, 1]) { const y = H.y + .012 * k; q.tubo([V(s * hw * 1.01, y + .03 * k, H.z + .022 * k), V(s * hw, y - .02 * k, H.z + .028 * k)], [.011 * k, .006 * k], DOIS, k3(.85), { n: 4, k: 1 }); }
  if (c.coque) q.bola(V(0, H.y + hh * .62, H.z - hd * .95), .05 * k, DOIS, k3(.95), [1, .9, .9], perto ? 9 : 6);
  if (c.rabo) q.tubo([V(0, H.y + hh * .3, H.z - hd * .95), V(.01, H.y + hh * .15, H.z - hd * 1.5), V(.02, H.y - hh * .7, H.z - hd * 1.55), V(.02, H.y - hh * 1.3, H.z - hd * 1.25)], [.022, .036, .032, .01].map(v => v * k), DOIS, k3(.92), { n: 6 });
  if (c.comprido) { const L = c.comprido; q.tubo([V(0, H.y + hh * .45, H.z - hd * .62), V(0, H.y - hh * .2, H.z - hd * .72), V(0, H.y - hh * (.6 + .5 * L), H.z - hd * .72), V(0, H.y - hh * (.8 + .95 * L), H.z - hd * .6)], [hw * .85, hw * .98, hw * .92, hw * .6], DOIS, k3(.88), { n: perto ? 10 : 6, a: .42, b: 1 }); for (const s of [-1, 1]) q.tubo([V(s * hw * .86, H.y + hh * .35, H.z + hd * .28), V(s * hw * 1.07, H.y - hh * .25, H.z + hd * .05), V(s * hw * .98, H.y - hh * (.55 + .5 * L), H.z - hd * .1)], [.014 * k, .021 * k, .009 * k], DOIS, k3(.94), { n: 5 }); }
  if (c.oculos) for (const s of [-1, 1]) { const p = hp(D(s * .36, .06)), t = new THREE.TorusGeometry(.029 * k, .0034 * k, 4, perto ? 14 : 8); t.scale(1, .86, 1); t.translate(p.x, p.y, p.z + .014 * k); q.junta(t, FIXA, cor(0x2f221a)); if (perto) q.tubo([V(p.x + s * .028 * k, p.y + .004, p.z + .012 * k), V(s * hw * 1.04, p.y + .004, H.z)], [.0025 * k, .0025 * k], FIXA, cor(0x2f221a), { n: 4, k: 1 }); }
  if (c.brincos && perto) for (const s of [-1, 1]) q.bola(V(s * hw * 1.06, H.y - .036 * k, H.z), .0075 * k, FIXA, cor(0xb8923c), [1, 1.3, 1], 5);
  return { geo: g.build(), chapeu: [hw, hh, hd, H.y, H.z] };
}
// ---------- tronco: origem na anca; as costas curvadas já vão no modelo
function tronco(c) {
  const q = new Peca(), T0 = c.tronco, be = c.barriga, wa = c.cinta, sh = c.ombro, zc = t => c.costas * .16 * t * t, z1 = zc(1) - .004;
  const tr = (g = 0, a0 = 0, a1 = TAU, b = -.02) => [[b, wa + .018 + be * .04, .125 + be * .3, be * .08], [.08, wa + .01 + be * .09, .128 + be * .52, be * .16], [.2, lerp(wa, sh, .35) + be * .09, .13 + be * .46, be * .13], [.34, lerp(wa, sh, .8) + be * .03, .135 + be * .2, be * .05 + c.peito], [.44, sh * .98, .128 + be * .08, .004 + c.peito * .6], [.51, sh * .84, .108, -.006], [.55, sh * .56, .088, -.01], [.575, .075, .07, -.004]].map(([y, w, d, z]) => anel(y / .575 * T0, w + g, d + g, z + zc(Math.max(0, y / .575)), 14, 2.4, a0, a1));
  const base = tr(), y0 = base[0][0].y; q.aneis(base, UM, v => k3(v.y < y0 + .004 ? .62 : v.y > T0 * .93 ? .85 : 1));
  // ponto à frente do peito, à altura y e a x do meio
  const frente = (y, x, g = .012) => { const R = tr(g); let j = 0; while (j < R.length - 2 && R[j + 1][0].y < y) j++; const u = clamp((y - R[j][0].y) / (R[j + 1][0].y - R[j][0].y), 0, 1), z = r => { let m = null; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a.x !== b.x && (a.x - x) * (b.x - x) <= 0 && a.z + b.z > 2 * r.reduce((s, v) => s + v.z, 0) / r.length) { const t = lerp(a.z, b.z, (x - a.x) / (b.x - a.x)); if (m === null || t > m) m = t; } }); return m ?? 0; }; return V(x, y, lerp(z(R[j]), z(R[j + 1]), u)); };
  if (c.cinto) { q.aneis([anel(.018, wa + .023 + be * .075, .134 + be * .42, be * .115), anel(.054, wa + .021 + be * .085, .135 + be * .47, be * .14)], FIXA, cor(0x2a1e16), { tampa: false }); q.caixa(V(0, .018, .137 + be * .6), [.045, .036, .012], FIXA, cor(0x8f7a45)); }
  if (c.colete) { const R = tr(.014, Math.PI / 2 + .42, Math.PI * 2.5 - .42, -.05).slice(0, 7); q.aneis(R, DOIS, v => k3(v.y < 0 ? .8 : 1), { aberto: true }); for (const s of [0, -1]) q.tubo(R.map(r => r.at(s)), R.map(() => .007), DOIS, k3(.68), { n: 4, k: 1 }); }
  if (c.avental) q.aneis(tr(.012, Math.PI / 2 - .85, Math.PI / 2 + .85, -.04).slice(0, 4), DOIS, W, { aberto: true });
  if (c.botoes) for (let i = 0; i < 4; i++) q.bola(frente(.1 + i * T0 * .2, 0, .004), .0085, FIXA, cor(0x3a332b), [1, 1, .6], 5);
  if (c.fecho) q.tubo([.02, .22, .42, .62, .82].map(t => frente(t * T0, 0, .003)), [.005, .005, .005, .005, .005], FIXA, cor(0x8f8b80), { n: 4, k: 1 });
  if (c.bolso) for (const s of c.bolso > 1 ? [-1, 1] : [1]) q.caixa(frente(T0 * .66, s * sh * .45, .005), [.072, .072, .012], UM, k3(.8), g => { g.rotateX(-.08); g.rotateY(s * .25); });
  if (c.gola) for (const s of [-1, 1]) q.caixa(V(s * .046, T0 + .004, z1 + .07), [.078, .013, .052], UM, k3(.94), g => { g.rotateZ(s * -.75); g.rotateX(.65); g.rotateY(s * .35); });
  if (c.capuz) { q.tubo([V(-.075, T0 - .02, z1 + .075), V(-.115, T0 + .012, z1), V(-.07, T0 + .015, z1 - .1), V(.07, T0 + .015, z1 - .1), V(.115, T0 + .012, z1), V(.075, T0 - .02, z1 + .075)], [.022, .036, .05, .05, .036, .022], UM, k3(.92), { n: 8 }); for (const s of [-1, 1]) q.tubo([frente(T0 * .9, s * .035, .003), frente(T0 * .72, s * .04, .006), frente(T0 * .58, s * .038, .007)], [.004, .004, .005], FIXA, cor(0xb9b3a4), { n: 4, k: 1 }); }
  return q.g.build();
}
function anca(c, saia) {
  const q = new Peca(), wa = c.cinta, be = c.barriga, y = c.perna; if (!saia) { q.aneis([anel(-.1, .1 + wa * .2, .09), anel(-.03, wa + .03, .125 + be * .1, be * .02), anel(.07, wa + .012, .12 + be * .24, be * .05)], UM, v => k3(v.y < -.09 ? .7 : 1)); return q.g.build(); }
  const R = []; for (let i = 0; i <= 5; i++) { const t = i / 5; R.push(anel(lerp(-y * .58, .1, t), lerp(.235 + be * .12, wa + .015 + be * .1, t), lerp(.2 + be * .1, .135 + be * .3, t), be * .06 * t, 16, 2)); } R.slice(0, 5).forEach((r, j) => r.forEach((v, i) => { const f = 1 + .035 * (i % 2 ? 1 : -1) * (1 - j / 5); v.x *= f; v.z *= f; })); q.aneis(R, UM, v => k3(v.y < -y * .56 ? .7 : 1));
  if (c.avental) q.aneis([0, 1, 2].map(i => anel(lerp(-y * .47, .02, i / 2), lerp(.232, .195, i / 2) + be * .12, lerp(.21, .165, i / 2) + be * .33, be * .08, 8, 2, Math.PI / 2 - .75, Math.PI / 2 + .75)), DOIS, W, { aberto: true }); return q.g.build();
}
// ---------- peças soltas, iguais para todos
const solta = f => { const q = new Peca(); f(q); return q.g.build(); };
export const SOLTAS = {
  mao: () => solta(q => { const P = (a, l, f) => V(f, -a, l); q.tubo([P(-.015, 0, 0), P(.03, 0, 0), P(.085, 0, 0)], [.028, .036, .034], UM, W, { n: 6, k: 1, a: .8, b: 1.08 }); for (let i = 0; i < 4; i++) { const l = (i - 1.5) * -.0185, L = [.05, .062, .06, .046][i]; q.tubo([P(.075, l, 0), P(.085 + L * .5, l * 1.12, .006), P(.085 + L, l * 1.1, .018)], [.0125, .0118, .009], UM, k3(.94), { n: 5, k: 1 }); } q.tubo([P(.02, .026, 0), P(.055, .05, .006), P(.088, .053, .014)], [.016, .014, .011], UM, k3(.96), { n: 5, k: 1 }); }),
  luva: () => solta(q => q.tubo([V(0, .01, 0), V(0, -.05, 0), V(.008, -.14, 0)], [.028, .038, .022], UM, W, { n: 5, k: 1, a: .7, b: 1.1 })),
  bengala: () => solta(q => q.tubo([V(0, .012, -.05), V(0, .03, .01), V(0, 0, .055), V(0, -1, .075)], [.012, .013, .012, .01], FIXA, cor(0x4f3522), { n: 5 })),
  // chapéus em medidas da cabeça: um a toda a largura, altura e fundo
  boina: () => solta(q => { const n = 12, a = (y, w, d, z = 0) => anel(y, w, d, z, n, 2); q.aneis([a(.42, 1.08, 1.1), a(.5, 1.12, 1.16, .02), a(.62, 1.42, 1.42, .06), a(.78, 1.38, 1.36, .04), a(.95, .9, .9, -.02), a(1, .2, .2, -.02)].map((r, j) => r.map(v => (v.y += j > 1 ? v.x * .12 : 0, v))), UM, v => k3(v.y < .52 ? .75 : 1)); q.aneis([a(.42, .78, .5, .95), a(.52, .8, .48, .92)], UM, k3(.8)); }),
  bone: () => solta(q => { const n = 12, a = (y, w, d, z = 0, s = 2) => anel(y, w, d, z, n, s); q.aneis([a(.38, 1.08, 1.1), a(.62, 1.12, 1.14), a(.9, .98, 1), a(1.1, .62, .66), a(1.16, .15, .15)], UM, W); q.aneis([a(.36, .86, .72, 1.15, 2.4), a(.44, .88, .7, 1.12, 2.4)], UM, k3(.72)); }),
};
// ---------- tudo pronto a usar: medidas e geometrias de cada tipo
export function fazGente() {
  const T = {}; for (const n in GENTE) {
    const c = { pescoco: 0, membro: 1, gordo: 1, ...GENTE[n] }, zc = t => c.costas * .16 * t * t, a = cabeca(c, true), b = cabeca(c, false), alto = c.perna + c.tronco;
    T[n] = { nome: n, c, perna: c.perna, q: (c.perna - .075) / .835, px: clamp(c.cinta - .062, .062, .112), lm: c.membro, coxa: .086 * c.membro * (1 + c.barriga * .7), ab: c.afasta, ox: c.ombro - .014, oy: c.tronco - .108, oz: zc(.85), py: c.tronco, pz: zc(1) - .004, br: clamp(alto / 1.42, .88, 1.13), mao: 1.16 * (c.membro > 1.2 ? 1.12 : 1), chapeu: a.chapeu, jeito: c.jeito, perto: a.geo, longe: b.geo, tronco: tronco(c), anca: anca(c), saia: c.saia ? anca(c, true) : null, dois: c.avental ? cor(c.avental) : c.colCor ? cor(c.colCor) : null };
  } return T;
}
export const TIPOS = Object.keys(GENTE);
