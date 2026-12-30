import { w, BT, DT, pb, chao } from './places.js';
import { rgb } from './util.js';
import { LISO } from './casco.js';
import { fac, laje } from './entrar.js';
import { grafiti } from './sebastiaocenario.js';

// Posto de transformação na curva da estrada antes do Bairro de São Sebastião, pelo Street View de outubro de 2024 e pela vista de satélite: a cabine
// creme com as duas portas de chapa viradas para poente e, ao lado, o bloco branco com a esquina gradeada e as caixas do correio do bairro.
const CREME = rgb(0xd9cba6), CREMES = rgb(0xc4b48c), BRANCO = rgb(0xe4e2dc), LAJE = rgb(0xcbc8c0), FERRO = rgb(0x2a2523), ESCURO = rgb(0x1d1c1b), LATA = rgb(0xaeb2b2), PO = rgb(0x9d8f76), TERRA = rgb(0xa5845c);
const CABINE = [[-84.6, 591.7], [-87.8, 592.5], [-86.5, 597.1], [-83.4, 596.3]], BLOCO = [[-74.8, 595.3], [-75.9, 589.3], [-82.4, 590.5], [-81.3, 596.5]];
export const POSTO = { 1057: { skip: 1, open: 1, nof: [0, 1, 2, 3] }, 1058: { skip: 1, open: 1, nof: [0, 1, 2, 3] }, 1059: { skip: 1, open: 1, nof: [0, 1, 2, 3] } };   // o 1058 não existe

// distância às duas construções, para a guarda da estrada passar pela frente delas
export const aoPosto = (x, z) => Math.min(...[CABINE, BLOCO].flatMap(P => P.map((p, i) => { const q = P[(i + 1) % 4], a = q[0] - p[0], b = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * a + (z - p[1]) * b) / (a * a + b * b))); return Math.hypot(x - p[0] - a * t, z - p[1] - b * t); })));
// paredes a toda a volta, para pessoas, carros e balas, e a laje do teto, que se pisa
function tapa(P, T, bal, esp, c) { const t = w.addTeto(P, () => T + esp, T + esp), F = P.map((p, i) => fac(p, P[(i + 1) % 4])); for (const f of F) { const e = w.addEdge(...f.p, ...f.q, T, .1); if (e) e.tel = t; f.box(BT, -bal, f.L + bal, T, T + esp, -.2, bal, c, 'ftblr'); } laje(P, T + esp - .003, c, LISO); return F; }
const chaoDe = P => { const h = P.map(p => w.T0(...p)); return [Math.min(...h) - .5, Math.max(...h)]; };

export function postoBairro() {
  // terra batida até ao cruzamento e o muro baixo por trás
  chao([[-89, 600], [-78, 600], [-66, 595], [-60.5, 586.5], [-73, 588.4], [-89, 591]], 2, TERRA, .03); for (const [a, b] of [[[-87.7, 603.7], [-80, 600.9]], [[-80, 600.9], [-72, 599.1]], [[-72, 599.1], [-64.9, 598.4]]]) w.wallRun(...a, ...b, .9, .22, rgb(0xa9a296), 14);
  { const [b, F] = chaoDe(CABINE), T = F + 2.95, [N, O, S, L] = tapa(CABINE, T, .12, .14, CREMES); for (const f of [N, O, S, L]) f.wall(0, f.L, b, b, T, T, 0, CREME, 1, { gy: F, H: .14, band: LAJE });
    for (const [u, l, h] of [[1.05, 1.5, 2.45], [2.95, 1.35, 2.45]]) { O.box(DT, u, u + l, F + .12, F + h, 0, .035, CREME.map(c => c * 1.04), 'ftlr'); for (const [p, q, y, z] of [[u - .06, u, F + .1, F + h + .06], [u + l, u + l + .06, F + .1, F + h + .06], [u, u + l, F + h, F + h + .06]]) O.box(DT, p, q, y, z, 0, .05, CREMES, 'ftlr'); O.box(DT, u + l - .14, u + l - .1, F + 1.1, F + 1.3, .035, .06, FERRO, 'ftblr'); }
    for (let i = 0; i < 8; i++) O.box(DT, 3.1, 4.15, F + .3 + i * .1, F + .345 + i * .1, .035, .055, CREMES, 'ftb');   // grelha de ventilação
    const g = O.g(DT), tri = (r, d, c) => g.tri(...[[-.15, 0], [.15, 0], [0, .26]].map(([p, q]) => [O.x(1.8 + p * r, d), F + 1.55 + q * r + .09 * (1 - r), O.z(1.8 + p * r, d)]), c, pb, pb, pb, [O.nx, 0, O.nz]); tri(1.15, .04, ESCURO); tri(.88, .044, rgb(0xf0c020)); O.box(DT, 1.785, 1.815, F + 1.6, F + 1.7, .044, .048, ESCURO, 'f');
    grafiti(N, N.L / 2, F + .15, N.L - .1, 'p_cabn'); grafiti(O, 1.3, F + .5, 2.45, 'p_cabp', .065); grafiti(L, L.L - 1.3, F + .75, 2.3, 'p_cabl'); }
  { const [b, F] = chaoDe(BLOCO), T = F + 2.45, [L, N, O, S] = tapa(BLOCO, T, .32, .2, LAJE), a = N.L - 2.3, c = 1.9, o = { gy: F, H: .06, band: PO };
    N.wall(0, a, b, b, T, T, 0, BRANCO, 1, o); O.wall(c, O.L, b, b, T, T, 0, BRANCO, 1, o); S.wall(0, S.L, b, b, T, T, 0, BRANCO, 1, o); L.wall(0, L.L, b, b, T, T, 0, BRANCO, 1, o);
    // esquina aberta, com grades de ferro nas duas faces
    const p = [N.x(a), N.z(a)], q = [O.x(c), O.z(c)], i = [N.x(a, -c), N.z(a, -c)]; for (const f of [fac(p, i), fac(i, q)]) f.wall(0, f.L, b, b, T, T, 0, BRANCO.map(v => v * .55), 1, { gy: F });
    { const P = [p, [N.x(N.L), N.z(N.L)], q, i]; chao(P.reduce((s, r, k) => { const t = P[(k + 1) % 4]; return s + r[0] * t[1] - t[0] * r[1]; }, 0) > 0 ? [...P].reverse() : P, 5, rgb(0x77736b), .09); laje(P, T - .01, LAJE.map(v => v * .5), LISO, 1); }
    for (const [f, u0, u1] of [[N, a, N.L], [O, 0, c]]) { for (let u = u0 + .06; u < u1; u += .15) f.box(DT, u - .012, u + .012, F, T, -.05, -.025, FERRO, 'fblr'); for (const y of [.06, .8, 1.6, 2.35]) f.box(DT, u0, u1, F + y, F + y + .05, -.06, -.015, FERRO, 'ftb'); for (const u of [u0 + .02, (u0 + u1) / 2, u1 - .03]) f.box(DT, u - .03, u + .03, F, T, -.07, -.005, FERRO, 'fblr'); }
    grafiti(N, a / 2, F + .12, a - .04, 'p_norte'); grafiti(O, c + 1, F + .95, 1.6, 'p_poente'); grafiti(L, L.L - .46, F + .84, .84, 'p_nasc');
    // caixas do correio na parede do lado do cruzamento
    const n = 10, m = 5, x0 = L.L / 2 - 2.1, dx = .42, dy = .2; L.box(DT, x0 - .05, x0 + n * dx + .05, F + .72, F + .8 + m * dy, 0, .05, LATA.map(v => v * .6), 'ftblr'); for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const h = (j * 7 + k * 13) % 11, u = x0 + k * dx, y = F + .76 + j * dy; L.box(DT, u + .02, u + dx - .02, y + .015, y + dy - .015, .05, h === 3 || h === 8 ? .056 : .07, h === 3 || h === 8 ? ESCURO : LATA.map(v => v * (.85 + h * .025)), 'ftblr'); if (h !== 3 && h !== 8) L.box(DT, u + .1, u + dx - .1, y + dy - .06, y + dy - .045, .07, .074, ESCURO, 'f'); } }
  // as duas placas da curva, em dois postes, riscadas dos dois lados: uma virada para quem vem de poente, a outra para o cruzamento
  for (const [x, z, a, k] of [[-72.1, 585.6, .36, 'p_placa1'], [-88.6, 592.25, -2.13, 'p_placa2']]) { const y = w.T0(x, z), c = Math.cos(a), s = Math.sin(a), p = u => [x + c * u, z - s * u], A = p(-.31), B = p(.31); for (const u of [-.13, .13]) { const [X, Z] = p(u); DT.at(X, Z).box(X, y - .3, Z, .05, 1.85, .05, LATA.map(v => v * .85), pb, a); } fac(A, B).box(DT, 0, .62, y + 1, y + 1.62, -.03, .03, LATA.map(v => v * .7), 'ftblr'); for (const f of [fac(A, B), fac(B, A)]) grafiti(f, f.L / 2, y + 1, .62, k, .04); }
}
