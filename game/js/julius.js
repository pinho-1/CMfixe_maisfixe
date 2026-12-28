import { w, H, BT, DT, FT, pb } from './places.js';
import { COR as C } from './houses.js';
import { rgb, lerp } from './util.js';
import { toldo } from './fachada.js';
import { LISO } from './casco.js';
import { fac, laje, piso, sala, fachada, guarda, escada, balcao, prateleiras, banco, mesa, movel, trava, quadroParede, televisao, caixilho, grelha, garrafas } from './entrar.js';

// Julius Bar, na esquina da Rua 25 de Abril com a Rua da Moagem, a partir da fotografia: laje redonda em consola, esplanada no primeiro andar e platibanda curva.
// No mapa o quarteirão era um só edifício; aqui fica dividido como na rua: duas casas, o bar, a casa creme e o prédio branco. O interior do bar é inventado.
const A = [212.6, -198.4], B = [204.3, -193.1], K = [210.7, -187.9], K1 = [221.05, -194.07], M = [216.5, -201.8], X = [222, -205.4];                   // casas da Rua 25 de Abril
const D0 = [227.5, -197.9], D = [228.7, -198.6], E = [230.9, -201], F = [230.8, -203.6], G = [229.8, -206.2], G1 = [227.4, -209.6];                      // o bar, em cima
const DI = [228.11, -199.14], EI = [230.08, -201.29], FI = [230, -203.43], GI = [229.05, -205.91], T0 = [226, -200.2], T1 = [227.4, -202.5], T2 = [229, -207.2]; // parede do rés do chão, recuada, e parede da esplanada
const I1 = [222.6, -216.1], I0 = [216, -210.7], N1 = [216.7, -223.2], N0 = [209, -216.8], Q = [202.7, -212.3];                                          // casa creme, prédio branco e anexos
const BRANCO = rgb(0xf4f3f0), CINZA = rgb(0xa9a9a7), PRETO = rgb(0x1c1d1f), MARM = rgb(0x24262a), CREME = '#e3dccd';
const POR = 2.5, LAJE = 2.85, FORRO = 6.35, TOPO = 7.7, S0 = 1.3, S1 = 5.3, SD = 1.05;                                                                  // alturas; escada entre S0 e S1 na parede de trás

export const JULIUS = { julius: { skip: 1, open: 1, nof: [0, 1, 2, 3, 4, 5, 6] } };
export function preparaJulius(T) {
  const r = P => P.flat().map(v => Math.round(v * 10)), nova = (P, tipo, h, fl, vis) => { const b = [...T.b[1762]]; b[0] = tipo; b[1] = h; b[3] = fl; b[4] = r(P); b[5] = [...fl].filter(c => c === '2').flatMap(() => [-1, 0, 0, 0]); T.b.push(b); if (vis) T.vis[T.b.length - 1] = vis; return T.b.length - 1; };
  T.hero.julius = nova([D0, D, E, F, G, G1, X], 0, 78, '2222200'); T.shops[22][2] = T.hero.julius; T.shops[22][3] = 3;
  nova([K1, D0, X, M], 0, 66, '2000', { n: 2, r: 'gable', w: 'branco', u: ['winB', 'bco'], d: 'castanho', ac: 1, E: { 0: 'w d w|w w w' } });
  nova([G1, I1, I0, X], 0, 70, '2000', { n: 2, r: 'gable', w: CREME, u: ['winD', 'castanho'], d: 'cinzaP', G: 'cinzaP', arc: 1, gr: 'preto', v: ['rail2', 'preto'], E: { 0: 'G d s|{b} {b}' } });
  T.shops[17][2] = nova([I1, N1, N0, I0], 0, 108, '2110', { n: 3, r: 'flat', p: .5, w: 'branco', u: ['winF', 'castanhoC'], d: 'cinzaP', G: 'castanhoC', v: ['rail2', 'cinzaB'], E: { 0: 'G2 d D d|w [b W] w|w [b W] w', 1: '.|s s|s s' } });
  T.shops[17][3] = 0; T.shops[17][4] = 57; nova([N0, Q, A, M, X, I0], 3, 32, '110000');
  const b = T.b[1762]; b[3] = '10200'; b[4] = r([A, B, K, K1, M]); b[5] = b[5].slice(0, 4); T.vis[1762] = { n: 2, r: 'gable', w: 'branco', u: ['winB', 'bco'], g: ['winA', 'azulF'], d: 'azulF', ac: 1, E: { 2: 'w V d w d|w w w w' } };
  const fora = (x, z) => !(x > 2350 && x < 2430 && z > -1975 && z < -1925); T.gw = T.gw.filter(q => fora(q[1], q[2])); T.gates = T.gates.filter(q => fora(q[2], q[3]));                       // na rua a casa da frente dá logo para o passeio
  // a casa em frente (rés do chão ocre), a branca de frisos salmão e as do outro lado da Rua da Moagem
  T.vis[1755] = { n: 2, r: 'flat', p: .45, w: '#d0ad78', w2: '#e4dac4', b: ['gran', .55], f: 'bco', u: ['winE', 'verdeE'], d: 'verdeE', v: ['rail', 'preto'], E: { 0: 'W d|. [b] .', 7: 'w|w', 5: 'w d W w|w [b] w' } };
  T.vis[1760] = { n: 2, r: 'flat', p: .4, w: '#cdc6be', w2: 'branco', f: 'salmao', pil: 'salmao', u: ['winE', 'verdeE'], d: 'verdeE', ac: 1, v: ['rail', 'preto'], E: { 0: 'd w d w|w b w w', 9: 'd w d|w w [b]' } };
  T.vis[1758] = { n: 2, r: 'flat', p: .6, w: 'branco', b: ['gran', .7], f: 'creme', u: ['winB', 'bco'], d: 'castanho', E: { 0: 'w d w|w b w' } }; T.vis[1759] = { n: 2, r: 'flat', p: .5, w: 'vinho', w2: 'branco', u: ['winB', 'bco'], d: 'bco', G: 'bco', v: ['rail2', 'preto'], E: { 1: 'G w d|[b w]' } };
  T.vis[1765] = { n: 2, r: 'flat', p: .5, w: 'branco', b: ['cinza', .6], u: ['winB', 'bco'], d: 'castanho', v: ['rail2', 'preto'], E: { 1: 'w d w|w [b] w' } }; T.vis[1763] = { n: 2, r: 'flat', p: .4, w: 'branco', b: ['cinzaC', .5], u: ['winB', 'bco'], d: 'cinzaP', G: 'bco', E: { 1: 'G d w|w w w' } }; T.vis[1764] = { n: 2, r: 'flat', p: .4, w: 'branco', u: ['winF', 'bco'], d: 'castanho', G: 'castanhoC', E: { 1: 'G G d|w b w' } };
}

// curva suave que passa pelos pontos (Catmull-Rom), para a laje e a platibanda
const curva = (P, n = 5) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c; for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.push([f(0), f(1)]); } } o.push(P.at(-1)); return o; };

export function julius() {
  const y = Math.max(...[[229.6, -200], [231, -202.4], [230.8, -204.8]].map(p => H(...p) + .18)) + .06, YU = y + LAJE, R = curva([D0, D, E, F, G]), S = fac(X, G1), P = (u, d) => [S.x(u, d), S.z(u, d)], buraco = [P(S1, 0), P(S1, SD), P(S0, SD), P(S0, 0)], tras = [G1, ...buraco, X];
  // ---------- rés do chão: parede recuada debaixo da laje, montra redonda sobre soco preto, duas portas
  const w0 = fac(D0, DI), w1 = fac(DI, EI), w2 = fac(EI, FI), w3 = fac(FI, GI), w4 = fac(GI, G), w5 = fac(G, G1), dentro = { dentro: rgb(0xb8aa98), y, teto: y + POR, z: y, gy: y }, b0 = y - .5, y1 = y + POR + .02, inox = rgb(0xdadcdb);
  const mont = { c: rgb(0x2a2c2e), n: 1, int: 1, peit: MARM, gr: rgb(0xe2e2dd), gp: .16, gt: 3 };
  fachada(w0, b0, y1, [], BRANCO, LISO, dentro); fachada(w1, b0, y1, [['j', .85, 2, .95, 2.15, { c: BRANCO, est: [1, rgb(0x8d9294)], int: 1, ml: rgb(0xdcdbd6) }]], BRANCO, LISO, dentro);
  fachada(w2, b0, y1, [['p', .1, .95, 0, 2.2, { c: inox, vd: 1, gr: BRANCO, ml: rgb(0xd5d5d0), mL: .07 }], ['j', 1.1, w2.L - .06, .82, 2.3, mont]], BRANCO, LISO, dentro);
  fachada(w3, b0, y1, [['j', .06, 1.42, .82, 2.3, mont], ['o', 1.6, 2.56, 0, 2.25, { c: PRETO, folha: [.8], sol: MARM }]], BRANCO, LISO, dentro); fachada(w4, b0, y1, [], BRANCO, LISO, dentro);
  for (const [f, a, b] of [[w2, 1.02, w2.L], [w3, 0, 1.5]]) f.box(BT, a, b, b0, y + .78, 0, .05, MARM, 'ftlr'); w3.box(DT, 1.58, 2.58, y + 2.25, y + 2.3, 0, .05, PRETO); w1.cut(FT, 'meter', 2.3, 2.62, y + 1, y + 1.45, .03, C.bco); w3.cut(FT, 'mail', 1.46, 1.58, y + 1.1, y + 1.4, .02, C.bco);
  // parede cheia da Rua da Moagem, de alto a baixo, com a janela comprida gradeada, a placa da rua e o contador
  fachada(w5, y - .6, y + TOPO, [['j', 2.75, 3.45, 1.05, 4.7, { c: BRANCO, n: 2, trav: [.2, .4, .6, .8], int: 1, gr: BRANCO, gd: .05, gp: .11, gt: 9 }]], BRANCO, LISO, { dentro: rgb(0xd9d6cf), y, teto: y + FORRO, z: y, gy: y }); w5.box(BT, 0, w5.L, b0, y + .5, 0, .03, MARM, 'ftlr'); w5.box(DT, .35, .62, y + 1.35, y + 1.7, 0, .06, rgb(0xd9dad8)); w5.cut(FT, 'meter', .95, 1.3, y + .6, y + 1.05, .035, C.bco); w5.sign('r' + w.T.names.indexOf('Rua da Moagem'), 1.7, 2.35, y + 3.05, y + 3.31, .02);
  // ---------- laje redonda, esplanada, forro e platibanda
  const roda = (T, a, b, c, d = 0, faces) => { for (let i = 0; i + 1 < R.length; i++) { const f = fac(R[i], R[i + 1]); faces ? f.box(BT, 0, f.L, a, b, d, 0, c, faces) : f.wall(0, f.L, a, a, b, b, 0, c, LISO, { gy: a }); } };
  roda(0, y + POR, YU, BRANCO); laje([...R, GI, FI, EI, DI], y + POR, BRANCO, LISO, 1); laje([...R, T2, T1, T0], YU, rgb(0x9b8f80), 6); laje([...R, T2, T1, T0], y + FORRO, rgb(0xd6d4cf), LISO, 1); roda(0, y + FORRO, y + TOPO, BRANCO); roda(0, y + TOPO, y + TOPO + .06, rgb(0xdedcd6), -.24, 'ftb'); laje([...R, G1, X], y + TOPO - .55, rgb(0xcfcac0), 10);
  for (let i = 0; i + 1 < R.length; i++) { const f = fac(R[i + 1], R[i]); f.wall(0, f.L, y + TOPO - .6, y + TOPO - .6, y + TOPO, y + TOPO, .22, BRANCO, LISO, { gy: y }); guarda(R[i], R[i + 1], YU + .02, 'h', PRETO, .92, YU - .5); }
  for (const [p, q, a] of [[G1, X, y + 5], [X, D0, y + 4.6]]) { const f = fac(p, q); f.wall(0, f.L, a, a, y + TOPO, y + TOPO, 0, BRANCO, LISO, { gy: y }); trava(p, q, y + TOPO, .1); const g = fac(q, p); g.wall(0, g.L, y + TOPO - .6, y + TOPO - .6, y + TOPO, y + TOPO, 0, BRANCO, LISO, { gy: y }); }
  { const f = fac(D0, X), L = Math.hypot(T0[0] - D0[0], T0[1] - D0[1]); f.wall(0, L, YU, YU, y + FORRO, y + FORRO, .02, BRANCO, LISO, { gy: YU }); for (const u of [.9, 1.7]) lanterna(f, u, YU + 2.2); const g = fac(X, D0); w.addEdge(...D0, ...T0, y + TOPO, .08); }
  // parede cinzenta da esplanada: porta de quatro folhas (as do meio abertas), janela, porta envidraçada e o nome à mão
  const a1 = fac(T0, T1), a2 = fac(T1, T2), up = { dentro: rgb(0xcfc5b4), y: YU, teto: y + FORRO, z: YU, desde: YU - .5, gy: YU }, br = { c: BRANCO, trav: [.25, .5, .75], int: 1, e: .05 };
  fachada(a1, YU - .3, y + FORRO, [['j', .2, .76, .02, 2.15, { ...br, n: 1 }], ['o', .8, 1.9, 0, 2.15, { c: BRANCO }], ['j', 1.94, 2.5, .02, 2.15, { ...br, n: 1 }]], CINZA, LISO, up); fachada(a2, YU - .3, y + FORRO, [['j', .35, 1.75, .75, 2.15, { ...br, n: 3 }], ['p', 2.45, 3.35, 0, 2.15, { c: BRANCO, vd: 1, gr: BRANCO }]], CINZA, LISO, up);
  a1.sign('h_jul', .04, 2.66, YU + 2.3, YU + 3.4, .03); a2.sign('h_julb', .1, 1.8, YU + 2.34, YU + 3.44, .03); a2.sign('h_jult', 1.95, 4.2, YU + 2.52, YU + 2.82, .03); lanterna(a2, 2.05, YU + 2.05); lanterna(a2, 3.6, YU + 2.05); lanterna(a1, .1, YU + 2.05); a2.box(DT, 3.75, 4.35, YU + 1.2, YU + 1.95, 0, .03, rgb(0xe8e6df)); a2.sign('h_fidx', 3.85, 4.25, YU + 1.42, YU + 1.82, .035, [.2, .2, .2, .7]);
  for (const [u, d, a] of [[.9, 1.4, .3], [2.6, 1.9, .8], [2.3, .95, .2]]) { const f = d === .95 ? a2 : a1, [x, z] = [f.x(u, d), f.z(u, d)]; if (w.inPoly(x, z, R)) mesa(x, z, YU, a, 'preto', 3, { c: rgb(0x26282a), base: YU - .5 }); } { const [x, z] = [a2.x(1.7, 1.55), a2.z(1.7, 1.55)]; mesa(x, z, YU, .5, 'preto', 3, { c: rgb(0x26282a), base: YU - .5 }); }
  // ---------- dentro (inventado): balcão e mesas em baixo, sala pequena com porta para a esplanada em cima
  const Z = [D0, DI, EI, FI, GI, G, G1, X]; sala(Z, y, POR, { abertas: [0, 1, 2, 3, 4, 5], cor: rgb(0xb8aa98), piso: rgb(0x8f6d4e), topo: y + TOPO, H: 1, band: rgb(0x6b4a33), lt: .5, ct: rgb(0xd9d2c5), teto: [D0, DI, EI, FI, GI, G, ...tras], luzes: [[227.6, -200.6, 'pend'], [228.6, -203.2, 'pend'], [226.2, -205.2, 'pend'], [225, -202.8, 'pend']], alt: (x, z) => { const [u, d] = [(x - X[0]) * S.dx + (z - X[1]) * S.dz, (x - X[0]) * S.nx + (z - X[1]) * S.nz]; return u > S0 && u < S1 && d < SD + .05 ? degrau(u) : y; } });
  const degrau = escada(S, S0, S1, y, LAJE, SD, rgb(0x6b4a30)); sala([T0, T1, T2, G1, X], YU, FORRO - LAJE, { abertas: [0, 1], livre: 1, alt: null, lt: .5, cor: rgb(0xd8cdb9), piso: rgb(0x7a5b41), chao: [T0, T1, T2, ...tras], luzes: [[225.4, -203.4, 'pend'], [227.4, -205.6, 'pend']] });
  for (const [a, b] of [[P(S0, SD), P(S1, SD)], [P(S0, 0), P(S0, SD)]]) { const f = fac(b, a); f.wall(0, f.L, y + POR, y + POR, YU, YU, 0, rgb(0xd8cdb9), LISO, { gy: y }); guarda(a, b, YU, 'v', PRETO, .92, YU - .45); } guarda(P(S0 + .6, SD), P(S0 + 1.9, SD), y + 1.05, 'v', PRETO, .5); trava(P(S0 + .5, SD), P(S1, SD), y + 2.2, .06);
  { const R7 = [...R, G1, X], H0 = w.H; w.H = (x, z, h) => { if (h === undefined || x < 221 || x > 231.5 || z < -210 || z > -197 || h < YU - 1.2) return H0(x, z, h); const u = (x - X[0]) * S.dx + (z - X[1]) * S.dz, d = (x - X[0]) * S.nx + (z - X[1]) * S.nz; if (u > S0 && u < S1 && d < SD + .05 && d > -.1) return H0(x, z, h); return w.inPoly(x, z, R7) ? YU : H0(x, z, h); }; w.interiores.push({ em: (x, z) => w.inPoly(x, z, R7), y: y + FORRO }); }
  { const f = fac(D0, X), t = balcao(f, 1.7, 5.6, 1.75, y, { c: rgb(0x2b2320), tampo: rgb(0x15161a), almof: rgb(0x3a2f29) }); prateleiras(f, 1.7, 5.5, y, [1.25, 1.62, 1.98], rgb(0x3a2a1f), { lados: 1 }); movel(f, 3.6, .26, y, 3.8, .95, .5, rgb(0x33302d), DT); movel(f, 2.4, .3, y + .95, .75, .5, .45, rgb(0xa9adb0), DT); movel(f, 2.4, .56, y + 1.12, .5, .1, .06, PRETO); for (const u of [3.9, 4.1, 4.3]) { movel(f, u, 1.72, t, .035, .3, .035, rgb(0xc9cdd0)); movel(f, u, 1.8, t + .3, .03, .12, .03, [rgb(0xc4122a), rgb(0xd9b13a), rgb(0x1f6a45)][Math.round((u - 3.9) / .2)]); } movel(f, 4.1, 1.72, t + .25, .6, .07, .09, rgb(0xc9cdd0)); for (const u of [2, 2.8, 3.6, 4.4, 5.2]) banco(f.x(u, 2.5), f.z(u, 2.5), y, rgb(0x7a1f22)); garrafas(f, 4.7, 5.3, 1.75, t, 5, .14); televisao(fac(G1, X), 1.2, y + 1.55, .95); }
  for (const [x, z, a] of [[228.6, -201.4, .7], [228.95, -203.4, 0]]) mesa(x, z, y, a, 'preto', 2, { c: rgb(0x3a2a20) }); for (const [x, z, a] of [[224.1, -204.9, 1.1], [225.6, -202.9, 1.1]]) mesa(x, z, YU, a, 'mad', 2, { base: YU - .5 });
  { const f = fac(X, G1); for (const [u, c] of [[.65, 0x7a3b2a], [5.9, 0x2f4a5a]]) quadroParede(f, u, YU + 1.3, .6, .8, rgb(c)); const g = fac(T0, X); for (const [v, c] of [[5.7, 0xb9a06a], [4.7, 0x8a8f93], [3.7, 0x5a6a4a], [1.9, 0x9a4a3a]]) quadroParede(g, g.L - v, YU + 1.25, .7, .5, rgb(c), .05); }
  w.shopAt.push({ so: 1, i: 22, text: w.T.shops[22][0], type: 'c', f: w3, u: 2.08, a: 1.6, b: 2.56, x: w3.x(2.08, 1.15), z: w3.z(2.08, 1.15), h: Math.atan2(-w3.nx, -w3.nz), y }); w.julius = { y, YU, S, X };
  // toldo verde da casa em frente
  { const b = w.B[1760]; if (b?.F[9]) toldo(b.F[9], 4.5, 6.6, b.F[9].gy(5) + 2.95, 1.1, 'verdeM', .55); }
}
const lanterna = (f, u, y) => { f.box(FT, u - .03, u + .03, y + .1, y + .16, 0, .14, PRETO); f.box(FT, u - .07, u + .07, y - .16, y + .1, .07, .21, PRETO, 'tb'); f.box(DT, u - .055, u + .055, y - .15, y + .09, .085, .195, [1, .9, .7, .5], 'flr'); for (const s of [-1, 1]) f.box(FT, u + s * .06 - .01, u + s * .06 + .01, y - .16, y + .1, .19, .21, PRETO, 'flr'); };
