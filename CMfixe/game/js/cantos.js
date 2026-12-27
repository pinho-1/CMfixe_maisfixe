// Cantos da vila: pormenores pequenos que se viram ao andar na rua e que não cabem em mais lado nenhum.
import { rgb, lerp, clamp, hash } from './util.js';
import { E } from './mats.js';
import { COR as C, Fac } from './houses.js';
import { w, H, BT, DT, FT, P3, beam, pole, chao, solid } from './places.js';

const PEDRA = rgb(0xb7b0a1), LIOZ = rgb(0xcbc5b8), TERRA = rgb(0x8a7257), TIJOLO = rgb(0xa3674e), PRETO = rgb(0x1f2123), RELVA = rgb(0x6f8a3c);
const cova = (x, z, r = .6) => chao([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], 2, TERRA, .205);

// fonte de espaldar encostada a uma parede: duas bicas e um tanque de pedra
function fonte(f, u) {
  const g = f.gy(u, .8), b = (a, z, y0, y1, d0, d1, c = PEDRA, l) => f.box(BT, u + a, u + z, g + y0, g + y1, d0, d1, c, l);
  b(-1.05, 1.05, -.3, 1.55, 0, .3); b(-1.15, 1.15, 1.55, 1.7, 0, .38, LIOZ); b(-.72, .72, 1.7, 2.05, 0, .28); b(-.8, .8, 2.05, 2.15, 0, .34, LIOZ); b(-.3, .3, 2.15, 2.4, 0, .26);
  b(-.95, .95, -.3, .52, 1.02, 1.16); for (const s of [-1, 1]) b(s < 0 ? -.95 : .81, s < 0 ? -.81 : .95, -.3, .52, .3, 1.02); f.box(DT, u - .81, u + .81, g + .2, g + .4, .3, 1.02, rgb(0x4d6a66), 't');
  for (const s of [-.36, .36]) { f.box(BT, u + s - .16, u + s + .16, g + .82, g + 1.14, .3, .34, LIOZ); beam(DT, P3(f, u + s, .32, g + .98), P3(f, u + s, .58, g + .94), .022, rgb(0x8a6a34)); }
  solid(f, u - 1.05, u + 1.05, 0, 1.18, g + .6);
}

// Largo dos Carvajais: calçada clara até às casas, lódãos grandes, bancos e a fonte de pedra encostada à hospedaria
function carvajais() {
  const P = [[-76.7, -128.85], [-61.1, -126.6], [-57.6, -123.4], [-64.3, -112], [-66.9, -106.5], [-71.4, -108.8], [-75.6, -111.1], [-84.1, -115.8]], f = w.B[1332]?.F[1];
  w.fill([P], 3); chao(P, 3, rgb(0xc8bba4), .192); if (f) fonte(f, 4.75);
  for (const [x, z, e] of [[-73.6, -123.4, 1.1], [-67.4, -121.6, .98], [-77.8, -116.4, 1.02], [-70.8, -114.6, 1.08]]) { cova(x, z); w.extraTrees.push([x, 10, z, e]); }
  w.bench(-70.6, -119.2, 2.6); w.bench(-74.4, -119, -2.1);
}

// Beco do Chafariz: quem vem do largo entra por um arco debaixo da casa
function chafariz() {
  const A = [91.5, 183.93], B = [93.4, 180.17], n = 4.1, A1 = [A[0] - .879 * n, A[1] - .477 * n], B1 = [B[0] - .908 * n, B[1] - .418 * n], y = Math.min(H(...A), H(...B), H(...A1), H(...B1)) + .07, T = y + 6.2, K = 12, pe = .28;
  const cv = t => 2.15 + .72 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), F = new Fac(w, A, B), G = new Fac(w, B1, A1), W = C.branco, g = BT.at(...A), e = E(0);
  for (const f of [F, G]) { const L = f.L, a = pe, b = L - pe, U = t => lerp(a, b, .5 - Math.cos(t * Math.PI) / 2), V = t => y + cv(.5 - Math.cos(t * Math.PI) / 2); f.wall(0, a, y - .6, y - .6, T, T, 0, W, 0); f.wall(b, L, y - .6, y - .6, T, T, 0, W, 0); for (let i = 0; i < K; i++) f.wall(U(i / K), U((i + 1) / K), V(i / K), V((i + 1) / K), T, T, 0, W, 0);
    f.box(BT, -.05, L + .05, T - .16, T + .06, 0, .14, W); f.plain(DT, L / 2 - .62, L / 2 + .62, y + 3.75, y + 5.2, .02, C.cinzaC); f.cut(DT, 'winB', L / 2 - .48, L / 2 + .48, y + 3.88, y + 5.06, .035, C.bco); }
  const pt = (f, u, h) => [f.x(u), h, f.z(u)], R = k => .5 - Math.cos(k * Math.PI) / 2;                                             // a abóbada, de um arco ao outro
  for (let i = 0; i < K; i++) { const t0 = R(i / K), t1 = R((i + 1) / K), a = t => pt(F, lerp(pe, F.L - pe, t), y + cv(t)), b = t => pt(G, lerp(G.L - pe, pe, t), y + cv(t)), m = (t0 + t1) / 2 - .5; g.quad(a(t0), a(t1), b(t1), b(t0), W.map(c => c * .86), e, e, e, e, [-F.dx * m * 2, -1 + Math.abs(m), -F.dz * m * 2]); }
  for (const t of [0, 1]) { const a = pt(F, t ? F.L - pe : pe, 0), b = pt(G, t ? pe : G.L - pe, 0), s = t ? -1 : 1; g.quad([a[0], y - .6, a[2]], [b[0], y - .6, b[2]], [b[0], y + 2.15, b[2]], [a[0], y + 2.15, a[2]], W, e, e, e, e, [F.dx * s, 0, F.dz * s]); }
  g.quad([A[0], T, A[1]], [B[0], T, B[1]], [B1[0], T, B1[1]], [A1[0], T, A1[1]], rgb(0xb5aea2), E(10), E(10), E(10), E(10), [0, 1, 0]);
  (w.cobertos = w.cobertos || []).push([A, B, B1, A1]);
}

// Avenida Fonte das Negras: o que resta de um muro velho de tijolo, ao lado do passeio
function negras() {
  const u = [.38, .925], o = [448.7, 183.3], h = [2.5, 2.55, 2.3, 2.4, 1.95, 1.6, 1.75, 1, .65, .35], L = 1.62; let y0 = 0;
  h.forEach((a, i) => { const x = o[0] + u[0] * L * i, z = o[1] + u[1] * L * i; w.wallRun(x, z, x + u[0] * L, z + u[1] * L, a, .42, TIJOLO.map(c => c * (.92 + hash(i, 3) * .16)), 12); });
  const q = [o[0] + u[0] * L * 7, o[1] + u[1] * L * 7]; [1.3, .9, .5].forEach((a, i) => w.wallRun(q[0] - u[1] * 1.4 * i, q[1] + u[0] * 1.4 * i, q[0] - u[1] * 1.4 * (i + 1), q[1] + u[0] * 1.4 * (i + 1), a, .42, TIJOLO, 12));
}

// choupos altos na ponta norte da Rua Afonso Monroyo e o jardim das palmeiras na Rua Manuel Henrique Sardinha
function arvoredo() {
  [[737.4, -1081.8], [737.6, -1078.1], [737.3, -1074.4], [740.1, -1079.8], [740.3, -1076.3], [742.5, -1077.8]].forEach(([x, z], i) => { if (!w.push(x, z, .4).n) w.extraTrees.push([x, 2, z, .95 + hash(i, 7) * .22]); });   // ilha na ponta norte da Afonso Monroyo
  chao([[869.7, -797.3], [894.9, -797.3], [894.9, -788.8], [869.7, -788.8]], 17, RELVA, .05); [[872.3, -791.2], [876.6, -794.8], [881, -791.4], [885.2, -795], [889.4, -791.3], [893, -794.6]].forEach(([x, z], i) => w.extraTrees.push([x, 4, z, 1.15 + hash(i, 5) * .3]));
}

export function cantos() { for (const f of [carvajais, chafariz, negras, arvoredo]) f(); }
