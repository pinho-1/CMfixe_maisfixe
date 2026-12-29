// Centro de Saúde, na Avenida António Sérgio: ala baixa com galeria e telhado de uma água, corpo alto recuado com janelas em fita, a pala grande de betão que atravessa tudo,
// bloco norte de duas águas em V, anexo com terraço, garagem e recinto murado. Por fora segue o Street View e a vista de cima; as salas estão em saudedentro.js.
import { rgb, clamp, lerp, hash, TAU } from './util.js';
import { COR as C } from './houses.js';
import { letras } from './letras.js';
import { planta } from './expo.js';
import { fac, fachada, laje, piso, guarda, trava, disco, quadro } from './entrar.js';
import { w, BT, DT, FT, pb, beam, chao, H } from './places.js';
import { LISO, contentor } from './casco.js';
import { Y, Y2, X, PL, dentroSaude, MACAS } from './saudedentro.js';

const CASA = 2075; export const SAUDE = { [CASA]: { skip: 1, open: 1, nof: Array.from({ length: 24 }, (_, i) => i) } };
const W = rgb(0xf1efe9), CZ = rgb(0x9da1a1), CZE = rgb(0x6d7375), BET = rgb(0xb9b6ae), TELHA = rgb(0xb5613a), GRAN = rgb(0xaaa398), CAPA = rgb(0x55534f), AL = rgb(0xe4e6e5), AZC = rgb(0x7f95a4), VERDE = rgb(0x1f7a55), VERM = rgb(0xc23a34), FER = rgb(0x7a4a33), PTO = rgb(0x26282a), REDE = rgb(0x9fb0a6);
const face = (a, b) => fac(X(...a), X(...b));                                      // o lado de fora fica à direita de quem vai de a para b
const cx = (u0, u1, d0, d1, y0, y1, c, k = 0, o = {}) => { w.wbox(260 + (u0 + u1) / 2, y0, -790 - (d0 + d1) / 2, u1 - u0, y1 - y0, d1 - d0, 0, c, k, { seed: hash(u0, d0), ...o }); if (o.baixo) laje([[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(p => X(...p)), y0, o.baixo === 1 ? c : o.baixo, LISO, 1); };
const trv = (a, b, topo, g = .1, base) => trava(X(...a), X(...b), topo, g, base), fio = (a, b, e, c) => beam(DT, [...X(a[0], a[1])].toSpliced(1, 0, a[2]), [...X(b[0], b[1])].toSpliced(1, 0, b[2]), e, c);
// água de telhado: quatro cantos [u, d, y], os dois primeiros no beiral
function agua(P, c = TELHA, forro = W) {
  const V = P.map(([u, d, y]) => { const [x, z] = X(u, d); return [x, y, z]; }), g = BT.at(V[0][0], V[0][2]), L = Math.hypot(V[1][0] - V[0][0], V[1][2] - V[0][2]), l = Math.hypot(...V[3].map((v, i) => v - V[0][i])), e = (u, v) => ({ aF: [u, v, 0, 5], aB: [0, 0, 0, .5] });
  const a = V[1].map((v, i) => v - V[0][i]), b = V[3].map((v, i) => v - V[0][i]); let N = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const m = Math.hypot(...N) * (N[1] < 0 ? -1 : 1); N = N.map(v => v / m);
  g.quad(...V, c, e(0, l), e(L, l), e(L, 0), e(0, 0), N); g.quad(...V.map(p => [p[0], p[1] - .1, p[2]]), forro, pb, pb, pb, pb, N.map(v => -v));
  for (let i = 0; i < 4; i++) { const p = V[i], q = V[(i + 1) % 4]; if (i === 0) { beam(DT, [p[0], p[1] - .07, p[2]], [q[0], q[1] - .07, q[2]], .075, AL); } else g.quad([p[0], p[1] - .12, p[2]], [q[0], q[1] - .12, q[2]], [q[0], q[1] + .02, q[2]], [p[0], p[1] + .02, p[2]], c.map(v => v * .8), pb, pb, pb, pb, [0, 0, 1]); }
}
export const RW = u => Y + 3 + .172 * (u - 4.2), RE = u => Y + 7.6 - .2 * (u - 17);
// óculo redondo com cruz de ferro
function oculo(f, u, y, r) { disco(f, u, y, r, .02, rgb(0x39454b), DT, 18); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, b = (i + 1) / 18 * TAU, P = t => [f.x(u + Math.cos(t) * r, .04), y + Math.sin(t) * r, f.z(u + Math.cos(t) * r, .04)]; beam(DT, P(a), P(b), .045, W); } f.box(DT, u - .02, u + .02, y - r, y + r, .02, .06, CZE); f.box(DT, u - r, u + r, y - .02, y + .02, .02, .06, CZE); }
const tijoloV = (f, a, b, p, q) => { const n = Math.round((b - a) / .2), m = Math.round((q - p) / .2); f.plain(DT, a, b, p, q, .01, rgb(0xa9c4c0)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f.box(DT, a + (b - a) * (i + .1) / n, a + (b - a) * (i + .9) / n, p + (q - p) * (j + .1) / m, p + (q - p) * (j + .9) / m, .01, .025, [.70, .83, .80].map(v => v * (.8 + hash(i, j + a) * .3)), 'f'); quadro(f, a - .05, b + .05, p - .05, q + .05, .02, W, .05); };
const arCond = (f, u, y, s = 1) => { f.box(DT, u - .42 * s, u + .42 * s, y, y + .6 * s, .08, .4, rgb(0xe9e9e5)); disco(f, u - .1 * s, y + .3 * s, .23 * s, .405, rgb(0x565b5e)); disco(f, u - .1 * s, y + .3 * s, .06, .41, rgb(0xcfd2d2)); for (const k of [-.3, .3]) f.box(DT, u + k * s - .02, u + k * s + .02, y - .06, y, 0, .38, CZE); };

// ---------- mapa: o murete e a rede que lá estavam passam para o sítio certo
export function preparaSaude(T) { T.walls = T.walls.filter(m => !(m[0] === 2 && m[1] === 2827 && m[2] === -7857) && !(m[0] === 2 && m[1] === 2611 && m[2] === -7932)); }

export function saude() {
  const F = fac(X(0, 0), X(40, 0)), q = planta(F, Y); terreiro(); alaBaixa(); corpoAlto(); norte(); pala(); anexo(); garagem(); muros(); pt(); dentroSaude(q);
  // chão: tudo ao mesmo nível por dentro e na galeria
  piso([[4.2, 8], [17, 8], [17, 13.3], [25.4, 13.3], [26.6, 34], [26.6, 38], [25.5, 38], [25.5, 50.8], [14.1, 50.8], [14.1, 38], [4.2, 38]].map(p => X(...p)), Y); piso([[5.6, 3.2], [12.3, 3.2], [12.3, 8], [5.6, 8]].map(p => X(...p)), Y);
  const [x, z] = X(9, 11.4); w.saude = { x, z, y: Y, macas: MACAS, rec: X(13.4, 13.6), fora: { x: X(8.6, 1.6)[0], z: X(8.6, 1.6)[1] } };
}

// ---------- chão do recinto
function terreiro() {
  const CUB = rgb(0xa09c93), LAJ = rgb(0xcfcac0), SAI = rgb(0xb3a58c), r = (x0, x1, z0, z1, k, c, l = .1) => { for (let x = x0; x < x1 - .01; x += 8) for (let z = z0; z < z1 - .01; z += 8) { const a = Math.min(x1, x + 8), b = Math.min(z1, z + 8); chao([[x, z], [x, b], [a, b], [a, z]], k, c, l); } };
  r(264.9, 293.4, -850.6, -827.8, 1, CUB); r(264.3, 292.9, -827.8, -822, 1, CUB); r(284.6, 292.9, -822, -802, 1, CUB); r(279.6, 292.9, -802, -794, 1, CUB); chao([[279.6, -794], [280.4, -786], [283.4, -784.7], [289.2, -782.6], [292.9, -781.4], [292.9, -794]], 1, CUB, .1);
  chao([[258.7, -793], [258.5, -800], [259.4, -818], [261.2, -849.1], [264.3, -849.1], [264.3, -795.2]], 22, LAJ, .07); chao([[259, -793], [264.3, -795.2], [272.4, -795.2], [272.4, -788.6]], 22, LAJ, .08); r(293.2, 298.8, -850, -783, 2, SAI, .06); chao([[272.4, -794], [279.6, -794], [280.2, -786.2], [272.4, -788.8]], 24, SAI, .07); chao([[272.4, -797.8], [272.4, -794], [279.6, -794], [279.6, -797.8]], 24, SAI, .07);
  // laje da galeria e degraus dos dois lados
  const P = [[4.2, 8], [7.4, 8], [7.4, 38], [4.2, 38]].map(p => X(...p)); laje(P, Y, rgb(0xe2dfd6), 7); laje([[5.6, 3.2], [12.3, 3.2], [12.3, 8.2], [5.6, 8.2]].map(p => X(...p)), Y, rgb(0xe2dfd6), 7); cx(4.1, 4.4, 8, 38, Y - 1, Y + .002, BET); cx(5.5, 12.35, 3.1, 3.4, Y - 1, Y + .002, BET); cx(5.5, 5.8, 3.1, 8, Y - 1, Y + .002, BET); cx(5.5, 12.35, 2.8, 3.1, Y - 1.2, Y - .15, BET.map(v => v * .95)); cx(5.5, 12.35, 2.5, 2.8, Y - 1.3, Y - .3, BET); piso([[5.5, 2.5], [12.35, 2.5], [12.35, 3.2], [5.5, 3.2]].map(p => X(...p)), (x, z) => -790 - z > 2.8 ? Y - .15 : Y - .3);
  // juntas da laje e grelha de escoamento enferrujada
  for (let d = 9.5; d < 38; d += 1.5) cx(4.4, 7.4, d - .008, d + .008, Y, Y + .003, rgb(0x86837b), LISO); cx(5.7, 12, 3.5, 3.72, Y, Y + .006, FER, LISO); for (let u = 5.8; u < 12; u += .12) cx(u, u + .05, 3.52, 3.7, Y + .004, Y + .012, rgb(0x3b2a20), LISO);
}

// ---------- ala de poente: galeria, parede das consultas, telhado comprido e pórtico
function alaBaixa() {
  const P = face([7.4, 34], [7.4, 8]), jan = d => ['j', 34 - d - 1.1, 34 - d + 1.1, 1.25, 2.3, { c: AL, n: 3, int: 1, peit: BET, est: [.22 + hash(d) * .35, rgb(0xe9e8e2)] }];
  fachada(P, Y - 1.2, RW(7.4) - .06, [...[21.4, 25, 28.6, 32.2, 14.7, 17.7].map(jan), ['o', 21.3, 23.9, 0, 2.4, { c: AL, sol: BET }]], W, 0, { z: Y, gy: Y, dentro: C.bco, y: Y, teto: Y + 3.1 });
  P.box(DT, 21.2, 24, Y + 2.4, Y + 2.62, 0, .05, VERDE); letras(DT, P, 'ENTRADA', 21.9, 23.3, Y + 2.45, .12, .055, C.bco, .14); for (const u of [20.9, 24.2]) { P.box(DT, u - .07, u + .07, Y + 1.95, Y + 2.2, 0, .12, CZE); P.box(DT, u - .05, u + .05, Y + 1.9, Y + 1.95, .03, .1, [1, .95, .85, 0], 'ftblr'); }
  // galeria: viga lisa, pilares quadrados e teto
  cx(4.4, 4.85, 8, 34, Y + 2.52, Y + 2.98, W, 0, { baixo: 1 }); laje([[4.85, 8], [7.4, 8], [7.4, 34], [4.85, 34]].map(p => X(...p)), Y + 2.94, W, LISO, 1); for (let i = 0; i < 7; i++) { const d = 8.2 + i * 4.26; cx(4.45, 4.8, d - .17, d + .17, Y - .4, Y + 2.52, W); trv([4.55, d], [4.7, d], Y + 2.5, .16); } for (const d of [12, 18.5, 25, 31.5]) cx(5.9, 6.3, d - .16, d + .16, Y + 2.86, Y + 2.94, [1, .97, .9, 0], LISO, { g: DT.at(...X(6, d)), notop: 1 });
  agua([[4, 7.98, RW(4)], [4, 34.05, RW(4)], [17, 34.05, RW(17)], [17, 7.98, RW(17)]]); for (const d of [12.4, 20.9, 29.4, 33.8]) fio([4.12, d, RW(4) - .1], [4.12, d, Y], .04, W);
  { const f = face([17, 34], [4.2, 34]); f.wall(0, f.L, Y + 2.9, Y + 2.9, RW(17), RW(4.2), 0, W, 0, { gy: Y }); }
  // frente sul: por trás do pórtico acaba com o telhado; daí para leste é uma parede alta e cega, com frestas e dois óculos
  const S = face([7.4, 8], [12.2, 8]), A = face([12.2, 7.9], [17, 7.9]), T = Y + 5.5; S.wall(0, S.L, Y - 1, Y - 1, RW(7.4), RW(12.2), 0, W, 0, { gy: Y }); trv([7.4, 8], [17, 8], T, .12);
  A.wall(0, A.L, Y - 2, Y - 2, T, T, 0, W, 0, { gy: Y - .7 }); cx(12.2, 17.2, 7.92, 8.12, Y - 1, T + .06, W, 0, { top: LISO }); cx(7.4, 12.2, 8.02, 8.12, Y - 1, RW(7.4) - .1, W, 0); face([12.2, 34], [12.2, 7.9]).wall(33.9 - 8, 26.1, RW(12.2) - .1, RW(12.2) - .1, T, T, 0, W, 0, { gy: Y }); for (const u of [.75, 1.2, 1.65]) { A.box(DT, u - .07, u + .07, Y + 2, Y + 4.1, -.01, .012, rgb(0x20262a), 'f'); quadro(A, u - .1, u + .1, Y + 1.97, Y + 4.13, .012, CZ, .03); } oculo(A, 2.75, Y + 2.1, .34); oculo(A, 3.95, Y + 2.1, .34);
  cx(17, 17.25, 7.9, 13.3, Y - 2, T + .06, W);   // o pano de topo que separa a ala do pátio da garagem
  // pórtico: laje grossa, coluna redonda, pilar, parede de leste e o painel
  const t = Y + 3.02; cx(5.4, 12.4, 3, 8.02, t, t + .62, W, 0, { baixo: 1, top: LISO, tcol: rgb(0xc9c6bd) }); BT.at(...X(6, 3.7)).lathe(X(6, 3.7)[0], Y - .4, X(6, 3.7)[1], [[.21, 0], [.21, t - Y + .4]], 16, W, { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }); trv([5.95, 3.7], [6.05, 3.7], t, .2); cx(5.75, 6.15, 6.3, 6.7, Y - .4, t, W); trv([5.9, 6.5], [6, 6.5], t, .19); cx(11.95, 12.35, 3.05, 8, Y - 1.4, t, W); trv([12.15, 3.1], [12.15, 8], t, .2);
  for (const u of [7.6, 9.2, 10.8]) { const [x, z] = X(u, 5.4); DT.at(x, z).lathe(x, t - .05, z, [[.13, 0], [.14, .05]], 12, rgb(0xd5d6d3), pb); DT.at(x, z).lathe(x, t - .055, z, [[.001, 0], [.11, .004]], 12, [1, .96, .86, 0], pb); }
  // painel da Unidade Local de Saúde
  { const a = .75, b = 4.2; S.box(DT, a, b, Y + .95, Y + 2.35, .02, .07, C.bco); S.box(DT, a, b, Y + 1.95, Y + 2.35, .07, .075, VERDE, 'f'); S.box(DT, a, a + .1, Y + .95, Y + 1.95, .07, .075, VERDE, 'f'); letras(DT, S, 'UNIDADE LOCAL DE SAÚDE', a + .22, b - .2, Y + 2.07, .15, .08, C.bco, .13); letras(DT, S, 'CENTRO DE SAÚDE', a + .3, b - .35, Y + 1.6, .2, .075, VERDE, .15); letras(DT, S, 'CAMPO MAIOR', a + .3, b - 1.1, Y + 1.27, .18, .075, PTO, .14); S.box(DT, a + .3, b - .4, Y + 1.12, Y + 1.14, .07, .076, CZ, 'f'); S.box(DT, b + .12, b + .42, Y + 1.15, Y + 1.6, .01, .05, AL); S.box(DT, b + .15, b + .39, Y + 1.2, Y + 1.55, .05, .055, rgb(0xf6f3e4), 'f'); }
}

// ---------- corpo alto: janelas em fita por cima do telhado baixo, telhado a cair para leste
function corpoAlto() {
  const o = { z: Y, gy: Y, dentro: C.bco, y: Y, teto: Y + 3.1 }, hi = 7.55, FI = face([17, 34], [17, 13.3]);
  fachada(FI, Y + 3.15, Y + hi, [0, 1, 2, 3, 4].map(i => ['j', .75 + i * 4.05, 3.95 + i * 4.05, 5.62, 6.72, { c: AL, n: 3, int: 1, e: .05, peit: BET }]), W, 0, { z: Y, gy: Y, dentro: C.bco, y: Y2, teto: Y2 + 3.65, desde: Y2 - .8 });
  const S = face([17, 13.3], [25.4, 13.3]), L = face([25.4, 13.3], [26.6, 34]), jl = (a, b, p, r, m = {}) => ['j', a, b, p, r, { c: AL, n: Math.max(2, Math.round((b - a) / 1)), int: 1, peit: BET, desde: p > 3 ? Y2 - .8 : undefined, ...m }];
  fachada(S, Y - 2, Y + 3.15, [], W, 0, o); fachada(S, Y + 3.15, RE(25.4) - .02, [jl(2.8, 6.2, 4.15, 5.3)], W, 0, { ...o, y: Y2, teto: RE(25.4) - .04, desde: Y2 - .8 }); S.wall(0, S.L, RE(25.4) - .04, RE(25.4) - .04, RE(17), RE(25.4), 0, W, 0, { gy: Y });
  fachada(L, Y - 2.2, Y + 3.15, [jl(1.3, 3.7, .95, 2.35), jl(4.9, 7.3, .95, 2.35), jl(8.5, 10.9, .95, 2.35)], W, 0, o); fachada(L, Y + 3.15, RE(26.6) - .02, [jl(1.2, 3.8, 4.15, 5.1), jl(6.1, 9, 4.15, 5.1), jl(15, 18, 4.15, 5.1)], W, 0, { ...o, y: Y2, teto: RE(26.6) - .04, desde: Y2 - .8 }); L.wall(0, L.L, RE(26.6) - .04, RE(26.6) - .04, RE(25.4), RE(26.6), 0, W, 0, { gy: Y });
  agua([[25.75, 13, RE(25.75)], [26.97, 34.1, RE(26.97)], [16.7, 34.1, RE(16.7)], [16.7, 13, RE(16.7)]]); for (const d of [14, 24, 33.6]) fio([PL(d) + .1, d, RE(26) - .1], [PL(d) + .1, d, Y - 1.1], .045, W);
  // exaustores, chaminé e antena no telhado; aparelhos de ar condicionado sobre a ala baixa
  for (const d of [17.5, 24.5]) { const y = RE(18.6) - .1; cx(18.2, 19, d - .4, d + .4, y, y + .75, AL, 3); const [x, z] = X(18.6, d); DT.at(x, z).lathe(x, y + .75, z, [[.26, 0], [.3, .1], [.34, .2], [.2, .34], [0, .36]], 12, CZ, pb); } cx(18.9, 19.9, 23.2, 24.4 + .0, RE(19.4) - .2, RE(19.4) + 1.1, W); cx(18.8, 20, 23.1, 24.5, RE(19.4) + 1.1, RE(19.4) + 1.2, BET);
  fio([20.4, 30, RE(20.4)], [20.4, 30, RE(20.4) + 3], .025, CZ); for (let i = 0; i < 5; i++) fio([20.4 - .55 + i * .03, 30 + (i - 2) * .22, RE(20.4) + 2.8], [20.4 + .55 - i * .03, 30 + (i - 2) * .22, RE(20.4) + 2.8], .012, CZ); fio([20.4, 29.5, RE(20.4) + 2.8], [20.4, 30.5, RE(20.4) + 2.8], .014, CZ); for (const u of [4.9, 9.1, 13.2, 17.4]) arCond(FI, u - .02, RW(17) + .02, .95);
}

// ---------- bloco norte: duas águas que se encontram em baixo, a meio, com um degrau entre elas
function norte() {
  const m = 19.4, a = 14.1, b = 25.5, d0 = 38, d1 = 50.8, wa = Y + 6.6, wm = Y + 5.5, ea = Y + 6, eb = Y + 7.5, o = { z: Y, gy: Y, dentro: C.bco, y: Y, teto: Y + 3.1 };
  const N = face([b, d1], [a, d1]), J = u => b - u; fachada(N, Y - 1.8, Y + 5.45, [['o', J(18.95), J(17.25), 0, 2.35, { c: VERM, sol: BET }], ['j', J(19), J(17.6), 3.95, 4.95, { c: AL, n: 2, fundo: rgb(0x4a5355), curt: 1, desde: Y + 3, peit: BET }], ['j', J(23.9), J(20.5), 1.25, 2.3, { c: AL, n: 3, int: 1, est: [.45, rgb(0xe9e8e2)], peit: BET }]], W, 0, o);
  N.wall(J(m), N.L, Y + 5.44, Y + 5.44, wm, wa, 0, W, 0, { gy: Y }); N.wall(0, J(m), Y + 5.44, Y + 5.44, eb, ea, 0, W, 0, { gy: Y }); for (const u of [15.1, 16.4]) tijoloV(N, J(u) - .4, J(u) + .4, Y + 3.95, Y + 4.95); oculo(N, J(15.6), Y + 1.75, .36);
  // pala de chapa sobre a porta das urgências, com a porta vermelha e branca
  { const h = Y + 2.62, u0 = J(19.7), u1 = J(16.6), g = N.g(DT), V = (u, d, y) => [N.x(u, d), y, N.z(u, d)]; g.quad(V(u0, 1.9, h - .16), V(u1, 1.9, h - .16), V(u1, 0, h + .12), V(u0, 0, h + .12), CZ, pb, pb, pb, pb, [0, 1, 0]); for (let u = u0 + .1; u < u1; u += .2) beam(DT, V(u, 1.9, h - .14), V(u, 0, h + .14), .02, CZ.map(v => v * .85)); N.box(DT, u0, u1, h - .26, h - .1, 1.86, 1.92, VERM); for (const u of [u0 + .06, u1 - .06]) { N.box(DT, u - .04, u + .04, Y - .5, h - .16, 1.78, 1.86, CZE); beam(DT, V(u, 0, h + .05), V(u, 1.85, h - .2), .035, CZE); trava([N.x(u - .02, 1.82), N.z(u - .02, 1.82)], [N.x(u + .02, 1.82), N.z(u + .02, 1.82)], h, .06); }
    letras(DT, N, 'URGÊNCIA', J(18.95), J(17.25), Y + 2.42, .14, .04, VERM, .15); const n = Y - H(...X(18, 52.6)); cx(16.9, 19.4, d1, d1 + 1.9, Y - 1, Y - .002, BET); piso([[16.9, d1], [19.4, d1], [19.4, d1 + 1.9], [16.9, d1 + 1.9]].map(p => X(...p)), Y); laje([[16.9, d1 + 1.9], [19.4, d1 + 1.9], [19.4, d1 + 2], [16.9, d1 + 2]].map(p => X(...p)), Y, BET); for (let i = 0; i < 3; i++) cx(16.9, 19.4, d1 + 1.9 + i * .3, d1 + 2.2 + i * .3, Y - 1.4, Y - n * (i + 1) / 4, BET); piso([[16.9, d1 + 1.9], [19.4, d1 + 1.9], [19.4, d1 + 2.8], [16.9, d1 + 2.8]].map(p => X(...p)), (x, z) => Y - n * clamp(Math.ceil((-790 - z - d1 - 1.9) / .3), 1, 3) / 4); }
  const O = face([a, d1], [a, d0]); O.wall(0, O.L, Y - 1, Y - 1, wa, wa, 0, W, 0, { gy: Y }); trava(O.p, O.q, wa, .12); fac(O.q, O.p).wall(0, O.L, Y, Y, Y + 3.1, Y + 3.1, -.22, C.bco, LISO, { gy: Y }); for (const d of [41.5, 46]) { O.box(DT, d1 - d - 1, d1 - d + 1, Y + 3.95, Y + 4.95, 0, .02, rgb(0x3d474c), 'f'); quadro(O, d1 - d - 1, d1 - d + 1, Y + 3.95, Y + 4.95, .02, AL, .06); O.box(DT, d1 - d - .03, d1 - d + .03, Y + 3.95, Y + 4.95, 0, .04, AL); }
  const L = face([b, d0], [b, d1]); fachada(L, Y - 2, eb, [['j', 1.6, 4, 1.25, 2.3, { c: AL, n: 3, int: 1, est: [.3, rgb(0xe9e8e2)], peit: BET }], ['j', 6.4, 8.8, 1.25, 2.3, { c: AL, n: 3, int: 1, est: [.5, rgb(0xe9e8e2)], peit: BET }], ['j', 2, 4.4, 4.4, 5.4, { c: AL, n: 3, fundo: rgb(0x4a5355), curt: 2, desde: Y + 3, peit: BET }], ['j', 7, 9.4, 4.4, 5.4, { c: AL, n: 3, fundo: rgb(0x4a5355), curt: 1, desde: Y + 3, peit: BET }]], W, 0, o);
  agua([[m, d1 + .25, wm + .05], [m, d0, wm + .05], [a - .3, d0, wa + .1], [a - .3, d1 + .25, wa + .1]]); agua([[m - .1, d1 + .25, ea + .05], [m - .1, d0, ea + .05], [b + .3, d0, eb + .1], [b + .3, d1 + .25, eb + .1]]); cx(m, m + .12, d0, d1, wm - .3, ea + .02, W);
}

// ---------- ligação entre os corpos e a pala de betão que passa por cima de tudo
function pala() {
  const o = { z: Y, gy: Y, dentro: C.bco, y: Y, teto: Y + 3.1 }, T = Y + 7.9;
  fachada(face([7.4, 38], [7.4, 34]), Y - 1, Y + 3.35, [['o', 1, 2.6, 0, 2.35, { c: AL, sol: BET }]], W, 0, o); fachada(face([14.1, 38], [7.4, 38]), Y - 1, Y + 3.35, [['j', 1, 2.6, .95, 2.3, { c: AL, int: 1, peit: BET }], ['j', 3.7, 5.3, .95, 2.3, { c: AL, int: 1, peit: BET }]], W, 0, o); laje([[7.4, 34], [14.1, 34], [14.1, 38], [7.4, 38]].map(p => X(...p)), Y + 3.35, BET, LISO); cx(7.3, 14.1, 37.9, 38.1, Y + 3.3, Y + 3.5, W); cx(7.3, 7.5, 34, 38, Y + 3.3, Y + 3.5, W);
  const A = face([14.1, 38], [14.1, 34]), S = face([14.1, 34], [26.6, 34]), N = face([26.6, 38], [14.1, 38]); A.wall(0, 4, Y + 3.3, Y + 3.3, T, T, 0, W, 0, { gy: Y }); S.wall(0, S.L, Y + 3.3, Y + 3.3, T, T, 0, W, 0, { gy: Y }); N.wall(0, N.L, Y + 3.1, Y + 3.1, T, T, 0, W, 0, { gy: Y }); N.wall(0, 1.1, Y - 2, Y - 2, Y + 3.1, Y + 3.1, 0, W, 0, { gy: Y }); trv([26.6, 38], [25.5, 38], T, .1);
  fachada(face([26.6, 34], [26.6, 38]), Y - 2.2, T, [['o', 1.2, 2.7, 0, 2.3, { c: rgb(0x7f8c91), sol: BET }], ['j', .8, 3.2, 4.2, 5.4, { c: AL, n: 3, fundo: rgb(0x4a5355), curt: 1, desde: Y + 3, peit: BET }]], W, 0, o); laje([[14.1, 34], [26.6, 34], [26.6, 38], [14.1, 38]].map(p => X(...p)), Y + 3.3, W, LISO);
  // saída de leste: patamar e degraus até à rua de serviço
  { const n = 7, y1 = H(...X(30.6, 35.9)) - .02, r = (Y - y1) / n; cx(26.6, 28, 34.9, 37, Y - 2.4, Y, BET); for (let i = 1; i < n; i++) cx(28 + (i - 1) * .3, 28 + i * .3, 34.9, 37, Y - 2.4, Y - r * i, i % 2 ? BET.map(v => v * .95) : BET); piso([[26.6, 34.9], [29.8, 34.9], [29.8, 37], [26.6, 37]].map(p => X(...p)), (x, z) => Y - r * clamp(Math.ceil((x - 288) / .3), 0, n - 1)); for (const d of [34.95, 36.95]) { fio([26.7, d, Y + .95], [28, d, Y + .95], .025, CZ); fio([28, d, Y + .95], [29.8, d, y1 + 1.1], .025, CZ); for (const [u, y] of [[27.2, Y], [28, Y], [29.8, y1 + .15]]) fio([u, d, y], [u, d, y + .95], .022, CZ); trv([26.7, d], [29.8, d], Y + .9, .05); } }
  // a pala: laje de topo a topo, assente em duas paredes; no pilar da rua há um emblema cinzento
  cx(2.5, 33.2, 34.15, 38.15, T, T + 1, W, 0, { baixo: 1, top: LISO, tcol: rgb(0xaaa79f) }); for (const [a, b] of [[2.5, 2.95], [32.75, 33.2]]) { cx(a, b, 34.15, 38.15, Y - 2.6, T, W); trv([(a + b) / 2, 34.2], [(a + b) / 2, 38.1], T, .22); } for (const u of [6.8, 11.2]) cx(u, u + .3, 34.3, 38, T - .5, T, W, 0, { baixo: 1 });
  { const f = face([2.5, 38.15], [2.5, 34.15]), u = 2, y = Y + 5.2, V = (a, b, d = .05) => [f.x(u + a, d), y + b, f.z(u + a, d)]; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU; beam(DT, V(Math.cos(a) * .62, Math.sin(a) * .62), V(Math.cos(b) * .62, Math.sin(b) * .62), .035, CZ); } f.box(DT, u - .11, u + .11, y - .42, y + .42, .01, .06, CZ); f.box(DT, u - .42, u + .42, y - .11, y + .11, .01, .06, CZ); }
}

// ---------- anexo de poente, de um piso, com terraço
function anexo() {
  const a = 4.8, b = 11.1, c = 40.5, d = 49.7, t = Y + 3.25, P = face([a, d], [a, c]), N = face([b, d], [a, d]), S = face([a, c], [b, c]), L = face([b, c], [b, d]); cx(a, b, c, d, Y - 1, t, W, 0, { top: LISO, tcol: rgb(0xb3b0a8) }); for (const f of [P, N, S, L]) trava(f.p, f.q, t, .1);
  // três módulos: painéis brancos em cima, janelas de correr em baixo
  for (let i = 0; i < 3; i++) { const u = .25 + i * 3; P.box(DT, u, u + 2.75, Y + .88, Y + 2.12, 0, .015, rgb(0x34404a), 'f'); quadro(P, u, u + 2.75, Y + .88, Y + 2.12, .03, AL, .06); for (const k of [.92, 1.84]) P.box(DT, u + k - .025, u + k + .025, Y + .9, Y + 2.1, .01, .05, AL); P.wall(u + .1, u + .85, Y + .95, Y + .95, Y + 2.06, Y + 2.06, .02, rgb(0xd9d5c8), 2, { gy: Y }); for (const k of [0, 1, 2]) P.box(DT, u + k * .92 + .02, u + k * .92 + .9, Y + 2.22, Y + 2.98, 0, .045, rgb(0xf6f5f1)); P.box(DT, u - .06, u + 2.81, Y + .8, Y + .87, 0, .08, BET); }
  for (const u of [0, 3.06, 6.06, P.L]) P.box(BT, Math.max(0, u - .1), Math.min(P.L, u + .1), Y - .5, t, 0, .09, W); oculo(N, 1.5, Y + 1.8, .34); oculo(N, 4.8, Y + 1.8, .34); arCond(N, 3, Y + 1.9); arCond(N, 3.05, Y + .7, .9); S.box(DT, 2.3, 3.25, Y - .1, Y + 2.1, 0, .03, rgb(0xb8bfc1)); quadro(S, 2.25, 3.3, Y - .1, Y + 2.15, .04, AL, .06);
  { const K = [[a + .1, c + .1], [a + .1, d - .1], [b - .1, d - .1], [b - .1, c + .1]].map(p => X(...p)); for (let i = 0; i < 4; i++) guarda(K[i], K[(i + 1) % 4], t, 'h', AZC, 1); cx(b - 2.2, b - .3, d - 3, d - .4, t, t + .9, AL, 3); cx(b - 2.1, b - 1.3, c + .5, c + 1.4, t, t + .7, AL); }
  // corredor coberto entre o anexo e o bloco norte
  cx(b, 14.1, 38, 49, Y - 1, Y + 2.9, W, 0, { notop: 1 }); agua([[b, 49.2, Y + 2.95], [b, 38, Y + 2.95], [14.1, 38, Y + 3.35], [14.1, 49.2, Y + 3.35]], rgb(0x7c7a76)); { const f = face([14.1, 49], [b, 49]); trava(f.p, f.q, Y + 2.9, .1); f.box(DT, 1, 2, Y - .2, Y + 2.05, 0, .03, CZE); quadro(f, .95, 2.05, Y - .2, Y + 2.1, .04, AL, .06); } trv([a - 1.4, c], [a, c], t, .1); cx(a - 1.45, a, c - .1, c + .1, Y - .5, Y + 2, W);
}

// ---------- pátio de serviço: arrumos e garagem
function garagem() {
  const g = Math.min(H(...X(23, 3.6)), H(...X(18, 8))) - .5, t = Y + 2.55, A = face([17.2, 9], [20.6, 9]), G = face([20.6, 4.5], [25.2, 4.5]), E = face([25.2, 4.5], [25.2, 13.3]), O = face([20.6, 9], [20.6, 4.5]), y = H(...X(23, 4)); cx(17.2, 20.6, 9, 13.3, g, t, W, 0, { top: LISO, tcol: rgb(0xb3b0a8) }); trava(A.p, A.q, t, .1);
  { const v = H(...X(18, 8.4)); A.box(DT, .5, 1.4, v, v + 2.05, 0, .03, CZE); quadro(A, .45, 1.45, v, v + 2.1, .04, CZ, .05); A.box(DT, 1.26, 1.32, v + 1, v + 1.06, .03, .09, AL); tijoloV(A, 1.95, 2.95, v + 1.1, v + 2.1); }
  cx(20.6, 25.2, 4.5, 13.3, g, t + .1, W, 0, { notop: 1 }); { const r = t - .25, V = (u, d) => { const [x, z] = X(u, d); return [x, r, z]; }, q = BT.at(...X(23, 9)), e = (u, v) => ({ aF: [u, v, 0, 3], aB: [0, 0, 0, .5] }); q.quad(V(20.8, 4.7), V(25, 4.7), V(25, 13.2), V(20.8, 13.2), rgb(0x8a7a70), e(0, 0), e(0, 4.2), e(8.5, 4.2), e(8.5, 0), [0, 1, 0]); } for (const f of [G, E, O]) trava(f.p, f.q, t, .1);
  G.cut(DT, 'gar2', .7, 3.9, y - .02, y + 2.45, .03, CZ); quadro(G, .62, 3.98, y - .02, y + 2.52, .05, CZE, .08); O.box(DT, .8, 3.6, t - .75, t - .4, 0, .02, rgb(0x2f383d), 'f'); quadro(O, .8, 3.6, t - .75, t - .4, .03, AL, .04); G.box(DT, 4.05, 4.25, y + 1.95, y + 2.15, 0, .1, [1, .95, .85, .2]);
  contentor(...X(19.2, 6.9), 0, rgb(0x2f6b45), rgb(0x24543a)); contentor(...X(17.95, 6.9), 0, rgb(0xd0a52a), rgb(0x9a7a1c));
}

// ---------- muros, portões, mastros e árvores
function vedacao(P, h0, h1, c = W) { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.6)); w.wallRun(...a, ...b, h0, .2, c, 0, { cap: BET, rail: h1 }); w.railRun(...a, ...b, h0, h1, 'mesh', h1, REDE); for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), y = H(x, z); beam(DT, [x, y + h0 - .1, z], [x, y + h0 + h1 + .06, z], .028, CZ); } } }
function pilar(x, z, h, c, L = .45, k = 0) { const y = H(x, z); w.wbox(x, y - .6, z, L, h + .6, L, 0, c, k, { top: LISO, seed: hash(x, z) }); w.wbox(x, y + h, z, L + .1, .07, L + .1, 0, k ? CAPA : BET, LISO); w.addEdge(x - .05, z, x + .05, z, y + h, L / 2); }
// folha de portão: chapa em cima e barras em baixo, como na entrada; ab: ângulo a que está aberta
function folha(a, b, h, ab = 0, chapa = 1) { const f0 = fac(a, b), c = Math.cos(ab), s = Math.sin(ab), e = [a[0] + (f0.dx * c + f0.nx * s) * f0.L, a[1] + (f0.dz * c + f0.nz * s) * f0.L], f = fac(a, e), y = Math.max(H(...a), H(...e)) + .06; quadro(f, 0, f.L, y, y + h, 0, CZ, .045); if (chapa) f.box(DT, .04, f.L - .04, y + h * .52, y + h - .04, -.012, .012, CZ.map(v => v * .94)); const n = Math.round(f.L / .13); for (let i = 1; i < n; i++) f.box(DT, f.L * i / n - .01, f.L * i / n + .01, y + .04, y + h * (chapa ? .52 : 1) - .02, -.01, .01, CZ); w.addEdge(...a, ...e, y + h, .05); }
function muros() {
  const V = t => [258.6 + (283.4 - 258.6) * t, -793.2 + (-784.9 + 793.2) * t], em = x => V((x - 258.6) / 24.8), GR = (a, b, h = .95) => w.wallRun(...a, ...b, h, .32, GRAN, 12, { cap: CAPA });
  pilar(...em(259), 1.25, GRAN, .55, 12); vedacao([em(259.3), em(262.6)], .5, 1); pilar(...em(262.8), 1.3, W); folha(em(263.05), em(264.65), 1.15, 1.35); folha(em(266.25), em(264.65), 1.15, -1.35); pilar(...em(266.5), 1.3, W); GR(em(266.75), em(283)); pilar(283.4, -784.9, 1.5, W, .5); pilar(289.3, -782.6, 1.5, W, .5); folha([283.65, -784.8], [286.4, -783.75], 1.45, -1.62, 0); folha([289.05, -782.7], [286.4, -783.75], 1.45, 1.62, 0); w.wallRun(289.55, -782.5, 298.95, -779.4, 1.5, .24, W, 0, { cap: BET }); w.wallRun(298.95, -779.4, 299, -781, 1.5, .24, W, 0, { cap: BET });
  vedacao([[258.6, -793.4], [258.4, -800.2], [261.1, -849]], .45, 1.15); vedacao([[265, -851.1], [268.9, -851]], .45, 1.15); pilar(269.1, -851, 1.4, W); folha([269.3, -851], [270.6, -851], 1.2, 1.5); pilar(270.8, -851, 1.4, W); vedacao([[271, -851], [283.2, -850.75]], .45, 1.15); pilar(283.5, -850.75, 1.7, W, .5); pilar(289.1, -850.6, 1.7, W, .5); folha([283.75, -850.7], [286.3, -850.7], 1.4, 1.62, 0); folha([288.85, -850.6], [286.3, -850.7], 1.4, -1.62, 0); vedacao([[289.35, -850.6], [294, -850.45], [297.4, -848.9], [298.9, -848.6], [298.95, -833.3]], .45, 1.15);
  // mastros, vitrina de avisos em ferro e papeleira na frente
  for (const u of [13.4, 14.9, 16.4]) { const [x, z] = X(u, 5.6), y = H(x, z); DT.at(x, z).lathe(x, y - .2, z, [[.06, 0], [.055, 3], [.035, 7.6], [.07, 7.62], [.07, 7.72], [0, 7.76]], 8, rgb(0xeeeeea), pb); BT.at(x, z).lathe(x, y - .2, z, [[.3, 0], [.3, .3], [.2, .32]], 12, BET, { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }); w.addEdge(x - .03, z, x + .03, z, y + 7, .08); }
  { const f = face([13.6, 3.4], [16.4, 3.4]), y = H(...X(15, 3.4)); for (const u of [0, 2.8]) f.box(DT, u - .05, u + .05, y - .3, y + 2.5, -.05, .05, FER); for (const h of [2.35, .85]) f.box(DT, -.25, 3.05, y + h, y + h + .13, -.06, .06, FER); f.box(DT, .18, 2.62, y + 1.02, y + 2.3, -.03, .03, C.bco); f.box(DT, .18, 2.62, y + 2.06, y + 2.3, .03, .035, VERDE, 'f'); letras(DT, f, 'HORÁRIO E CONTACTOS', .35, 2.45, y + 2.12, .1, .04, C.bco, .14); for (let i = 0; i < 8; i++) f.box(DT, .35, 1.1 + hash(i, 5) * .5, y + 1.94 - i * .1, y + 1.965 - i * .1, .03, .035, CZE, 'f'); f.box(DT, 1.75, 2.45, y + 1.15, y + 1.95, .03, .036, rgb(0xcfe3d6), 'f'); f.box(DT, 2, 2.2, y + 1.3, y + 1.8, .036, .04, VERDE, 'f'); f.box(DT, 1.85, 2.35, y + 1.45, y + 1.65, .036, .04, VERDE, 'f'); trava([f.x(0), f.z(0)], [f.x(2.8), f.z(2.8)], y + 2.4, .08); }
  // arvoredo do lado de leste, encostado ao muro, e carros no parque
  [[296.2, -789, 13, 1.05], [295.4, -795.5, 10, .9], [296.8, -801.4, 13, 1.1], [295.6, -806.8, 10, 1.02], [296.6, -812.5, 9, .95], [295.2, -818.6, 10, 1.08], [296.4, -824.6, 13, 1.12], [296.2, -831, 10, .95], [296, -838, 9, .85], [296.6, -844, 13, .9]].forEach(([x, z, k, e]) => { w.extraTrees.push([x, k, z, e]); chao(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i / 10 * TAU) * .6, z + Math.sin(i / 10 * TAU) * .6]), 2, rgb(0x6f5a42), .09); });
  w.vagas.push([291.6, -846.6, -Math.PI / 2, 1, { type: 'carrinha', cor: 0xf2f1ec }], [291.4, -842.8, -Math.PI / 2, 1, { cor: 0x9aa3aa }], [291.4, -839.2, -Math.PI / 2, 1, { cor: 0x8f1f24 }], [267.8, -845.6 + .4, 0, 1, { cor: 0x2f3e55 }]);
}

// ---------- posto de transformação no canto noroeste
function pt() {
  const x = 263.1, z = -850.4, y = H(x, z), L = 3.2, D = 2.8, h = 3; w.wbox(x, y - .5, z, L, h + .5, D, 0, rgb(0xd5d3cb), 0); w.wbox(x, y + h, z, L + .5, .26, D + .5, 0, BET, 0, { top: LISO }); laje([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * (L / 2 + .25), z + b * (D / 2 + .25)]), y + h, BET, LISO, 1); const f = fac([x + L / 2, z - D / 2], [x - L / 2, z - D / 2]), AZ = rgb(0x3f6c92);
  for (const u of [.3, 1.7]) { f.box(DT, u, u + 1.2, y + .05, y + 2.25, 0, .04, AZ); for (let i = 0; i < 6; i++) f.box(DT, u + .2, u + 1, y + .3 + i * .07, y + .335 + i * .07, .04, .06, AZ.map(v => v * .8)); for (let i = 0; i < 6; i++) f.box(DT, u + .2, u + 1, y + 1.75 + i * .06, y + 1.78 + i * .06, .04, .06, AZ.map(v => v * .8)); const g = f.g(DT), T = (r, d, c) => g.tri(...[[-.17, 0], [.17, 0], [0, .3]].map(([p, q]) => [f.x(u + .6 + p * r, d), y + 1.2 + q * r + .1 * (1 - r), f.z(u + .6 + p * r, d)]), c, pb, pb, pb, [f.nx, 0, f.nz]); T(1.1, .045, PTO); T(.85, .05, rgb(0xf0c020)); }
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * L / 2, z + b * D / 2]); for (let i = 0; i < 4; i++) w.addEdge(...P[i], ...P[(i + 1) % 4], y + h, .1);
}
