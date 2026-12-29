import { w, BT, DT, FT, pb } from './places.js';
import { rgb, lerp, hash } from './util.js';
import { LISO } from './casco.js';
import { fac, sala, fachada, trava, varanda, quadroParede, disco, luz, aceso, iuca, moldura } from './entrar.js';
import { letras } from './letras.js';
import { planta } from './expo.js';

// Novo Banco, na esquina da Avenida dos Combatentes com a Travessa: a frente como está no Street View (faixa azul-petróleo nos dois lados, montras com película,
// porta de vidro ao meio da frente da avenida, frisos ocre e varandas de ferro). A sala por dentro é inventada: não há imagens dela.
const CASA = 1652, BRANCO = rgb(0xf3f1ea), OCRE = rgb(0xd9a550), PEDRA = rgb(0xdac6a4), AZUL = rgb(0x12808a), AZULE = rgb(0x0d5f68), VERDE = rgb(0x23423a), PRETO = rgb(0x1d1f21), CINZA = rgb(0xc9cdcd), CREME = rgb(0xe9e2d2), MADC = rgb(0xc9a679), BCO = rgb(0xf5f5f1);
export const NOVOBANCO = { [CASA]: { bare: 1, one: 1, open: 1, nochim: 1, nof: [0, 1], h: 7, wall: BRANCO, wk: LISO, roof: 'flat', par: .7 } };

// película das montras: fundo claro com ondas azul-petróleo, amarela e verde
function pelicula(f, a, b, p, q, fase = 0) {
  const n = 22, g = f.g(DT), P = (u, y) => [f.x(u, -.15), y, f.z(u, -.15)], H = q - p, C1 = [[0, rgb(0xe4edeb)], [1, rgb(0xb9d9d3)], [2, rgb(0xe6d44a)], [3, rgb(0x7fb861)], [4, rgb(0x2a97a0)]];
  const alt = [t => 1, t => .74 + .1 * Math.sin(t * 5 + fase), t => .6 - .34 * t + .12 * Math.sin(t * 4 + fase), t => .4 - .2 * t + .1 * Math.sin(t * 5.5 + 1 + fase), t => .16 + .2 * t + .07 * Math.sin(t * 6 + 2 + fase)];
  for (let i = 0; i < n; i++) { const t = i / n, s = (i + 1) / n, u = lerp(a, b, t), v = lerp(a, b, s); for (let k = 0; k < 5; k++) { const lo = k < 4 ? [alt[k + 1](t), alt[k + 1](s)] : [0, 0], hi = [Math.max(alt[k](t), lo[0]), Math.max(alt[k](s), lo[1])]; g.quad(P(u, p + H * lo[0]), P(v, p + H * lo[1]), P(v, p + H * hi[1]), P(u, p + H * hi[0]), luz(C1[k][1], .12), pb, pb, pb, pb, [f.nx, 0, f.nz]); } }
}
export function novobanco() {
  const B = w.B[CASA], n = w.T.shops.findIndex(s => s[0] === 'Novo Banco'); if (!B || n < 0) return;
  const f = B.F[0], v = B.F[1], L = f.L, V = v.L, y = f.gy(4.6) + .03, E = B.eave, top = E + .7, T = 2.66, q = planta(f, y), jan = { c: VERDE, n: 2, ml: PEDRA, mL: .15, ms: .04 }, alta = { c: BCO, n: 2, est: [.55, rgb(0xaab0b0)], fundo: rgb(0x59656a), peit: 0 }, dentro = { z: y, gy: y, dentro: BCO, y, teto: y + T, H: .5, band: PEDRA, Hd: .12, bandd: AZUL };
  fachada(f, y - 1, top, [['p', 1.2, 2.2, 0, 2.3, { c: CREME, vd: 1, gr: CREME, ml: PEDRA, mL: .1 }], ['j', 3.3, 3.86, .06, 2.55, { c: VERDE, n: 1, int: 1 }], ['o', 3.86, 5.3, 0, 2.55, { c: VERDE, folha: [-.68, .68], it: 'sdoor' }], ['j', 5.3, 5.86, .06, 2.55, { c: VERDE, n: 1, int: 1 }], ['j', 7.55, 10.75, .8, 2.55, { ...jan, int: 1 }],
    ['j', .9, 1.85, 4.55, 5.2, { c: BCO, n: 2, fundo: rgb(0x4a5458) }], ['j', 3.35, 5.55, 3.84, 6.15, alta], ['j', 8.1, 10.3, 3.84, 6.15, alta]], BRANCO, LISO, dentro);
  fachada(v, y - 1, top, [['j', 1.9, 4.75, .8, 2.55, { ...jan, int: 1 }], ['j', 9.7, 12.7, .8, 2.55, jan], ['j', 2.25, 4.3, 3.84, 6.15, alta], ['j', 10, 12.3, 3.84, 6.15, alta]], BRANCO, LISO, dentro);
  pelicula(f, 7.6, 10.7, y + .84, y + 2.5, .4); pelicula(v, 1.95, 4.7, y + .84, y + 2.5); pelicula(v, 9.75, 12.65, y + .84, y + 2.5, 1.5);
  for (const [a, b, c, d] of [[3.12, 3.3, 0, 2.55], [5.86, 6.04, 0, 2.55], [3.12, 6.04, 2.55, 2.72]]) f.box(BT, a, b, y + c - (c ? 0 : .3), y + d, 0, .05, PEDRA, 'ftblr');
  // faixa azul com o nome, frisos ocre, pilastras e platibanda
  const Y0 = y + 2.8, Y1 = y + 3.52; f.box(BT, 2.95, L + .1, Y0, Y1, 0, .1, AZUL, 'ftbl'); v.box(BT, -.1, V, Y0, Y1, 0, .1, AZUL, 'ftbr');
  const nome = (g, m, l) => { const k = w.S.r['t' + n].k, h = Math.min(.7, l / k); g.sign('t' + n, m - h * k / 2, m + h * k / 2, (Y0 + Y1 - h) / 2, (Y0 + Y1 + h) / 2, .108); }; nome(f, 4.7, 4.6); nome(v, 3.4, 4.6); nome(v, 11.2, 4.6);
  for (const [g, a, b] of [[f, L - .75, L + .12], [v, -.12, .75]]) { g.box(DT, a, b, Y0 - .06, Y1 + .06, .1, .13, BCO); for (let i = 0; i < 3; i++) g.box(DT, a + .1, b - .12, Y0 + .18 + i * .13, Y0 + .27 + i * .13, .13, .14, [rgb(0x7fb861), rgb(0xe6d44a), rgb(0x2a97a0)][i], 'f'); }
  for (const [g, l] of [[f, L], [v, V]]) { g.box(BT, 0, l, y + 3.6, y + 3.74, 0, .05, OCRE, 'ftb'); g.box(BT, 0, l, E - .1, E + .02, 0, .05, OCRE, 'ftb'); g.box(BT, 0, l, top - .1, top + .03, -.24, .05, OCRE, 'ftb'); for (const u of [0, l / 2 - .06, l - .14]) g.box(BT, u, u + .14, u && u < l - 1 ? E : y + 3.74, top - .1, 0, .035, OCRE, 'flr'); }
  for (const [g, a, b] of [[f, 2.85, 6.1], [f, 7.7, 10.75], [v, 1.7, 4.85], [v, 9.45, 12.85]]) varanda(g, a, b, y + 3.84, .8, 'volutas', PRETO, { e: .12, cl: OCRE });

  // ---------- dentro
  const D = 9, ub = L - .06 * D, P = [q.X(.2, 0), q.X(L, 0), q.X(ub, D), q.X(.2, D)], ac = aceso();
  sala(P, y, T, { abertas: [0, 1], cor: BCO, k: LISO, H: .12, band: AZUL, piso: rgb(0xd3cfc5), pk: 7, lt: .42, ct: rgb(0xf4f4f0), luzes: [[...q.X(3, 2.4), 0], [...q.X(8, 2.4), 0], [...q.X(3, 5.6), 0], [...q.X(8, 5.6), 0]], rot: f.rot, raio: 5 }); q.tampa(.2, L, 0, D, T + .06);
  const fundo = fac(P[3], P[2]), esq = fac(P[0], P[3]);
  // parede do fundo: painel azul com o nome e a porta para os gabinetes
  fundo.box(DT, 1.9, 7.1, y + .12, y + T, .02, .06, AZUL, 'flr'); nome2(fundo, 4.5, 4); fundo.box(DT, 8.3, 9.25, y, y + 2.1, .01, .05, CINZA, 'ftlr'); fundo.box(DT, 9.1, 9.16, y + .95, y + 1.1, .05, .1, PRETO); letras(DT, fundo, 'PRIVADO', 8.45, 9.1, y + 1.55, .1, .06, AZULE, .14);
  function nome2(g, m, l) { const k = w.S.r['t' + n].k, h = l / k; g.sign('t' + n, m - l / 2, m + l / 2, y + 1.55, y + 1.55 + h, .075); }
  // balcão com dois postos de atendimento, vidro baixo e cadeiras
  { const o = q.peca(4.5, 7.1, 0, 0, DT); o.b(0, 0, 0, 5.2, 1.02, .62, BCO); o.b(0, 0, .32, 5.2, .92, .03, AZUL); o.b(0, .3, .345, 5.2, .05, .01, rgb(0xe6d44a)); o.b(0, 1.02, .03, 5.34, .05, .8, MADC); o.trava(0, 0, 5.2, .7, 1.1);
    for (const s of [-1.35, 1.35]) { o.b(s - .1, 1.07, -.1, .16, .02, .2, PRETO); o.b(s - .1, 1.09, -.12, .04, .16, .04, PRETO); o.b(s - .1, 1.22, -.1, .52, .33, .03, PRETO); o.b(s + .45, 1.07, 0, .42, .025, .16, PRETO); o.b(s + .85, 1.07, .12, .22, .012, .3, BCO); const [a, b] = [q.X(4.5 + s - 1, 7.1 - .3), q.X(4.5 + s + 1, 7.1 - .3)]; const g = fac(a, b); (w.vidros ||= []).length; g.box(DT, 0, g.L, y + 1.5, y + 1.52, -.01, .01, CINZA, 'ftb'); for (const u of [0, g.L]) g.box(DT, u - .012, u + .012, y + 1.07, y + 1.52, -.012, .012, CINZA, 'fblr');
      o.t(s, 0, -.85, [[.28, 0], [.05, .06], [.04, .42]], PRETO, 8); o.b(s, .44, -.85, .48, .09, .46, AZULE); o.b(s, .56, -1.06, .46, .55, .07, AZULE); }
    o.b(0, 1.07, .1, .22, .2, .02, luz(rgb(0xdff0ee), .4), -.1); letras(DT, fac(o.X(-2, .36), o.X(2, .36)), 'ATENDIMENTO', 1.1, 2.9, y + .52, .13, .005, BCO, .15); }
  // duas caixas automáticas encostadas à parede da entrada
  for (const d of [1.25, 2.65]) { const o = q.peca(.48, d, Math.PI / 2, 0, DT); o.b(0, 0, 0, .82, 1.95, .5, AZUL); o.b(0, .82, .252, .66, .82, .01, rgb(0xdfe4e4)); o.b(-.04, 1.24, .262, .44, .32, .01, luz(rgb(0x4fb6c8), .85)); for (let i = 0; i < 12; i++) o.b(-.2 + (i % 3) * .075, .98 + (i / 3 | 0) * .055, .262, .055, .038, .015, PRETO); o.b(.17, 1.02, .262, .2, .03, .012, PRETO); o.b(.17, 1.14, .262, .16, .025, .012, rgb(0x3aa35a)); o.b(0, .74, .29, .66, .05, .1, CINZA); o.b(0, 1.72, .252, .7, .14, .01, rgb(0xe6d44a)); o.trava(0, 0, .82, .5, 1.95); }
  letras(DT, esq, 'CAIXA AUTOMÁTICA', 1, 2.95, y + 2.12, .13, .03, AZULE, .14);
  // espera: bancada de quatro lugares, dispensador de senhas, folhetos e plantas
  { const o = q.peca(.62, 5.1, Math.PI / 2, 0, DT); o.b(0, .36, 0, 2.5, .05, .1, PRETO); for (const s of [-1.05, 1.05]) { o.b(s, 0, 0, .06, .38, .5, CINZA); } for (let i = 0; i < 4; i++) { const u = -.93 + i * .62; o.b(u, .41, .03, .54, .06, .5, i % 2 ? AZUL : AZULE); o.b(u, .5, -.24, .54, .46, .05, i % 2 ? AZUL : AZULE); } o.trava(0, 0, 2.5, .55, .9); }
  { const o = q.peca(6.75, .95, 0, 0, DT); o.b(0, 0, 0, .3, 1.15, .26, BCO); o.b(0, 1.15, 0, .34, .2, .3, AZUL); o.b(0, 1.2, .152, .2, .1, .01, luz(rgb(0xd7f0d8), .7)); o.trava(0, 0, .3, .26, 1.3); }
  { const o = q.peca(9.1, .62, Math.PI, 0, DT); o.b(0, 0, -.1, 1.5, 1.5, .04, CINZA); for (let i = 0; i < 3; i++) { o.b(0, .5 + i * .36, 0, 1.46, .03, .16, CINZA); for (let k = 0; k < 6; k++) o.b(-.6 + k * .24, .53 + i * .36, .02, .18, .25, .02, [AZUL, rgb(0xe6d44a), rgb(0x7fb861), BCO, rgb(0xd86a3a)][(i * 2 + k) % 5], 0); } o.trava(0, 0, 1.5, .25, 1.5); }
  // duas secretárias com computador, para falar com o gestor
  for (const d of [3.1, 5.6]) { const o = q.peca(8.9, d, -Math.PI / 2, 0, DT), cad = (u, z, c, s) => { o.t(u, 0, z, [[.26, 0], [.04, .05], [.035, .42]], PRETO, 8); o.b(u, .43, z, .48, .08, .46, c); o.b(u, .54, z + s * .22, .46, .5, .06, c); }; o.b(0, .72, 0, 1.6, .04, .8, MADC); for (const s of [-1, 1]) o.b(s * .76, 0, 0, .04, .72, .74, BCO); o.b(0, .25, -.3, 1.5, .45, .02, BCO); o.b(.42, .76, -.12, .16, .015, .16, PRETO); o.b(.42, .77, -.14, .04, .15, .04, PRETO); o.b(.42, .9, -.12, .5, .32, .03, PRETO); o.b(-.35, .76, .05, .22, .015, .3, BCO); o.t(-.62, .76, -.2, [[.035, 0], [.04, .1]], AZUL, 8); cad(0, -.72, PRETO, -1); cad(-.35, .78, AZUL, 1); cad(.35, .78, AZUL, 1); o.trava(0, 0, 1.6, .8, .8); }
  for (const [u, d] of [[10.45, .85], [.75, 8.35], [7.7, 8.4]]) { const [a, b] = q.X(u, d); iuca(a, b, 1.35, { y, r: .24, n: 34, vaso: BCO }); trava([a - .1, b], [a + .1, b], y + 1, .2); }
  // fila marcada com postes e fita, quadros e relógio
  { const K = [2.6, 4.1, 5.6].map(u => q.X(u, 5.5)); K.forEach(([a, b], i) => { DT.at(a, b).lathe(a, y, b, [[.16, 0], [.15, .03], [.022, .05], [.022, .92], [.035, .94], [.035, .98], [0, 1]], 10, CINZA, pb); if (i) { const g = fac(K[i - 1], K[i]); for (const s of [g, fac(K[i], K[i - 1])]) s.box(DT, 0, s.L, y + .84, y + .9, 0, .004, AZUL, 'f'); trava(K[i - 1], K[i], y + .95, .05); } }); }
  quadroParede(esq, 6.9, y + 1.15, 1.1, .8, luz(rgb(0xcfe3df), .2), .03, CINZA); quadroParede(esq, 3.95, y + 1.3, .7, .95, luz(rgb(0xe6d44a), .15), .03, CINZA); disco(fundo, 7.75, y + 2.1, .2, .03, BCO, DT, 20); disco(fundo, 7.75, y + 2.1, .17, .035, rgb(0xeef1ef), DT, 20); fundo.box(DT, 7.742, 7.758, y + 2.1, y + 2.24, .036, .04, PRETO, 'f'); fundo.box(DT, 7.75, 7.85, y + 2.092, y + 2.108, .036, .04, PRETO, 'f');
  const [sx, sz] = q.X(3.2, 6.3); w.shopAt.push({ so: 1, i: n, text: 'Novo Banco', type: 'b', f, u: 4.58, a: 3.3, b: 5.86, x: sx, z: sz, h: Math.atan2(-f.nx, -f.nz), y }); w.novobanco = { x: q.X(4.58, 3)[0], z: q.X(4.58, 3)[1], y };
}
