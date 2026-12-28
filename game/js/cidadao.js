import { w, BT, DT, FT, pb, chao } from './places.js';
import { rgb, lerp, hash, TAU } from './util.js';
import { LISO } from './casco.js';
import { letras } from './letras.js';
import { fac, luz, laje, piso, sala, fachada, pecas, moldura, grelha, movel, trava, caixa, balcao, disco, quadroParede, televisao, iuca } from './entrar.js';

// Loja do Cidadão, na Rua Visconde de Seabra, a partir da fotografia: casa térrea com alpendre de colunas de granito, chão de tijoleira e beiral de telha.
// A sala de atendimento é inventada.
const BRANCO = rgb(0xf3f0f2), GRAN = rgb(0xa39f95), GRANE = rgb(0x8d8374), CREME = rgb(0xe3dcc6), BARRO = rgb(0xb85e42), TELHA = rgb(0xb5583c), CINZA = rgb(0x8a8685), PRETO = rgb(0x1d1f21), VERDE = rgb(0x4d8a6a), E14 = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] };
const px = (f, u, d) => [f.x(u, d), f.z(u, d)], CO = [8.1, 11.8, 15.5, 19.2, 22.9, 26.6, 30.1, 33.55], RECUO = 2.5, U0 = 7.3, U1 = 31.3, ALTO = 3.75;

export const CIDADAO = { loja: { bare: 1, one: 1, open: 1, nochim: 1, nof: [6, 7], h: 4.45, wall: BRANCO, wk: LISO, roof: 'hip', rid: 6, sl: .27, rc: TELHA, over: .32 } };

// coluna toscana num pedestal
function coluna(x, z, y, rot) {
  const g = BT.at(x, z), b = (k, h, l, c = GRAN) => g.box(x, y + k, z, l, h, l, c, E14, rot); b(-.7, .74, .66, GRANE); b(.04, .08, .6); b(.12, .54, .5); b(.66, .1, .64);
  g.lathe(x, y + .76, z, [[.27, 0], [.29, .05], [.27, .1], [.23, .13], [.235, .16], [.205, .2], [.205, .7], [.175, 1.8], [.2, 1.82], [.2, 1.86], [.18, 1.88], [.185, 1.95], [.25, 2.03]], 16, GRAN, E14); b(2.79, .1, .56); b(2.89, .07, .62); trava([x - .04, z], [x + .04, z], y + 3, .3);
}

export function cidadao() {
  const B = w.B.loja, f = B.F[6], g = B.F[7], L = f.L, E = B.eave, y = E - ALTO, YA = y + 2.95, P = (u, d) => px(f, u, d), v = (a, b, c, d) => fac(P(a, b), P(c, d)), P8 = g.q;
  // ---------- chão: tijoleira à diagonal, bordo de granito e o degrau em frente à porta
  const ALP = [P(U0, 0), P(L, 0), P8, P(U1, -6.9), P(U1, -RECUO), P(U0, -RECUO)], RUA = y - 1.3, m = [f.x(20, -1), f.z(20, -1)], tj = (Q, h, a = Math.PI / 4) => { const G = BT.at(...m), e = p => { const X = p[0] - m[0], Z = p[1] - m[1], t = a - f.rot; return { aF: [(X * Math.cos(t) + Z * Math.sin(t)) * 3.4 + 90, (Z * Math.cos(t) - X * Math.sin(t)) * 1.92 + 90, 0, 7], aB: [0, 0, 0, .4] }; }; for (const t of w.ear(Q)) { const [p, q, r] = t.map(i => Q[i]); G.tri([p[0], h, p[1]], [q[0], h, q[1]], [r[0], h, r[1]], BARRO, e(p), e(q), e(r), [0, 1, 0]); } };
  tj(ALP, y); for (const [q, a, b] of [[f, U0, L], [g, 0, g.L]]) { q.box(BT, a, b, RUA, y + .004, -.36, .03, GRAN, 'ftlr'); for (let u = a + 1.4; u < b; u += 1.7) q.box(DT, u - .006, u + .006, RUA, y + .006, -.36, .034, GRANE.map(k => k * .7), 'ft'); }
  f.box(BT, 20.4, 23.4, RUA, y - .17, .03, .42, GRAN, 'ftlr');
  const S = [16.6, 27.3, -8.35], SALA = [P(S[0], -RECUO - .22), P(S[1], -RECUO - .22), P(S[1], S[2]), P(S[0], S[2])], PORTA = [21.35, 22.5];
  piso([P(U0, 0), P(20.4, .02), P(20.4, .45), P(23.4, .45), P(23.4, .02), P(L, 0), P8, P(U1, -6.9), P(U1, -RECUO), P(PORTA[1], -RECUO), P(PORTA[1], -RECUO - .22), ...[SALA[1], SALA[2], SALA[3], SALA[0]], P(PORTA[0], -RECUO - .22), P(PORTA[0], -RECUO), P(U0, -RECUO)], (x, z) => (x - f.p[0]) * f.nx + (z - f.p[1]) * f.nz > .03 ? y - .17 : y);

  // ---------- paredes recolhidas, com vãos de granito
  const a = v(U0, -RECUO, U1, -RECUO), k = U0, jan = (u, int) => ['j', u - k, u - k + 1.05, .82, 2.5, { int, d: -.12, c: CREME, n: 2, trav: [.72], ml: GRANE, mL: .24, ms: .05, curt: int ? 0 : 1 }];
  fachada(a, y - .02, E, [jan(8.4), jan(11.2), jan(14.5), jan(18.1, 1), ['o', PORTA[0] - k, PORTA[1] - k, 0, 2.62, { c: CREME, ml: GRANE, mL: .22, ms: .05, sol: GRANE, folha: [.55] }], jan(24.8, 1), jan(28.3)], BRANCO, LISO, { z: y, gy: y, dentro: BRANCO, y, teto: y + 2.85 });
  { const p = PORTA[0] - k, q = PORTA[1] - k, c = (p + q) / 2; a.box(DT, p, q, y + 2.08, y + 2.18, -.16, -.06, CREME); a.box(DT, c - .035, c + .035, y + 2.18, y + 2.6, -.14, -.08, CREME); a.plain(DT, p, q, y + 2.18, y + 2.6, -.13, rgb(0x5a646a)); for (const o of [(p + c) / 2, (q + c) / 2]) for (let i = 0; i < 4; i++) { const t = i / 4 * Math.PI, R = (s, l) => [a.x(o + Math.cos(t) * l * s, -.09), y + 2.39 + Math.sin(t) * l * s, a.z(o + Math.cos(t) * l * s, -.09)], l = i % 2 ? .24 : .19, N = [-Math.sin(t) * .035, Math.cos(t) * .035], M = s => [a.x(o + N[0] * s, -.085), y + 2.39 + N[1] * s, a.z(o + N[0] * s, -.085)]; for (const s of [1, -1]) DT.at(...m).tri(R(s, l), M(s), M(-s), PRETO, pb, pb, pb, [a.nx, 0, a.nz]); } disco(a, c, y + 2.73, .06, .055, PRETO); }
  const t = v(U1, -RECUO, U1, -6.9), r = fac(P(U1, -6.9), P8), s = v(U0, 0, U0, -RECUO); for (const q of [t, r, s]) { q.wall(0, q.L, y - .1, y - .1, E, E, 0, BRANCO, LISO, { gy: y }); trava(q.p, q.q, E, .08); } pecas(t, [['j', 1.6, 2.65, .82, 2.5, { d: .02, c: CREME, n: 2, trav: [.72], ml: GRANE, mL: .24, ms: .05, curt: 1 }]], y);
  for (const q of [a, t, r, s]) q.box(DT, 0, q.L, y, y + .13, 0, .018, BARRO, 'ftlr');
  // o topo sul, fechado até à rua
  { const q = v(0, 0, U0, 0); q.wall(0, U0, RUA, RUA, E, E, 0, BRANCO, LISO, { gy: y }); trava(q.p, q.q, E, .1); pecas(q, [['j', 2.9, 3.95, .82, 2.5, { d: .02, c: CREME, n: 2, trav: [.72], ml: GRANE, mL: .24, ms: .05, curt: 1 }]], y); q.box(BT, 0, U0, RUA, y + .12, 0, .04, GRAN, 'ftlr'); }

  // ---------- colunas, entablamento e beiral com as pontas das telhas à vista
  for (const u of CO) coluna(...P(u, -.36), y, f.rot); for (const u of [3.6, 6.45]) coluna(g.x(u, -.36), g.z(u, -.36), y, g.rot);
  laje(ALP, YA + .02, BRANCO, LISO, 1); for (const [q, p0, p1] of [[f, U0, L], [g, 0, g.L]]) { q.box(BT, p0, p1, YA, E, -.62, -.08, GRAN, 'fb'); fac(q.q, q.p).box(BT, q.L - p1, q.L - p0, YA, YA + .4, .62, .63, GRAN, 'f'); for (const [h0, h1, D] of [[.2, .23, -.05], [.4, .46, 0], [.46, .52, .06], [.52, .62, .14], [.62, .7, .22]]) q.box(BT, p0 - (q === f ? .06 : D), p1 + (q === f ? D : .06), YA + h0, YA + h1, -.1, D, GRAN, 'ftblr'); }
  for (const q of [f, g]) { const l = q.L + .3, C = [TELHA, rgb(0xa34a32), rgb(0xc46a48)]; for (let u = -.2; u < l; u += .23) { const c = C[(hash(u, q.nx) * 3) | 0], n = 5, R = .088, D0 = .1, D1 = .42 + hash(u, 3) * .03, h0 = E + .06, h1 = E - .03, V = (i, d, h) => { const o = Math.PI * i / n; return [q.x(u + Math.cos(o) * R, d), h + Math.sin(o) * R, q.z(u + Math.cos(o) * R, d)]; }, G = q.g(DT); for (let i = 0; i < n; i++) { const o = Math.PI * (i + .5) / n; G.quad(V(i + 1, D1, h1), V(i, D1, h1), V(i, D0, h0), V(i + 1, D0, h0), c, pb, pb, pb, pb, [q.dx * Math.cos(o), Math.sin(o), q.dz * Math.cos(o)]); G.tri([q.x(u, D1 - .02), h1, q.z(u, D1 - .02)], V(i, D1 - .02, h1), V(i + 1, D1 - .02, h1), rgb(0x5a241a), pb, pb, pb, [q.nx, 0, q.nz]); } } }
  for (const u of [10, 13.7, 17.4, 21, 24.7, 28.3]) { const [x, z] = P(u, -1.4); DT.at(x, z).lathe(x, YA - .13, z, [[.02, 0], [.13, .03], [.19, .1], [.2, .13]], 12, luz(rgb(0xe9e4d2), .5), pb); (w.luzCafe ||= []).push([x, y, z, 2.6, y - .2]); }

  // ---------- letreiro: o balão cinzento e o nome
  { const o = 20 - k + .02, h = y + 2.12, n = 22, G = a.g(DT), V = (i, R, d) => [a.x(o + Math.cos(i / n * TAU) * R, d), h + Math.sin(i / n * TAU) * R, a.z(o + Math.cos(i / n * TAU) * R, d)], N = [a.nx, 0, a.nz]; for (let i = 0; i < n; i++) { G.quad(V(i, .17, .06), V(i, .33, .06), V(i + 1, .33, .06), V(i + 1, .17, .06), CINZA, pb, pb, pb, pb, N); G.quad(V(i, .33, 0), V(i + 1, .33, 0), V(i + 1, .33, .06), V(i, .33, .06), CINZA, pb, pb, pb, pb, [a.dx * Math.cos((i + .5) / n * TAU), Math.sin((i + .5) / n * TAU), a.dz * Math.cos((i + .5) / n * TAU)]); } disco(a, o, h, .15, .04, rgb(0xb9b6b4)); const T = (u, q) => [a.x(o + u, .06), h + q, a.z(o + u, .06)]; G.tri(T(.06, -.3), T(.42, -.62), T(.31, -.06), CINZA, pb, pb, pb, N); for (const [x, u0, j] of [['LOJA', .06, 0], ['DO', .24, 1], ['CIDADÃO', -.36, 2]]) letras(DT, a, x, o + u0, o + .42, h - .86 - j * .23, .125, .025, CINZA, .2); }
  a.box(DT, 22.95 - k, 23.1 - k, y + 1.1, y + 1.36, .02, .08, PRETO); a.box(DT, 23.2 - k, 23.42 - k, y + 1.45, y + 1.75, 0, .015, rgb(0xd8cfc0)); disco(a, 19.62 - k, y + .4, .13, .03, rgb(0xb0302c)); disco(a, 20.45 - k, y + .5, .08, .03, PRETO);
  { const h = B.F[8], z = h.gy(4) + .03; pecas(h, [1.4, 5.2].map(u => ['j', u, u + 1.05, 1, 2.6, { d: .02, c: CREME, n: 2, trav: [.72], ml: GRANE, mL: .24, ms: .05, curt: 1 }]), z); }

  // ---------- sala de atendimento
  sala(SALA, y, 2.85, { abertas: [0], alt: null, cor: rgb(0xf0efec), piso: rgb(0xc9c7c1), pk: 7, lt: .35, H: .95, band: rgb(0xd5dcd9), luzes: [[...P(19, -4.2)], [...P(24.6, -4.2)], [...P(19, -6.8)], [...P(24.6, -6.8)]], rot: f.rot, raio: 4.5 });
  const bk = v(S[0], S[2], S[1], S[2]), di = fac(P(S[1], -RECUO - .22), P(S[1], S[2])), es = fac(P(S[0], S[2]), P(S[0], -RECUO - .22)), CAD = (x, z, h, c) => { const o = (u, d) => [x + u * Math.cos(h) + d * Math.sin(h), z - u * Math.sin(h) + d * Math.cos(h)]; caixa(x, y + .42, z, .46, .05, .44, h, c); const b = o(0, -.21); caixa(b[0], y + .5, b[1], .46, .4, .04, h, c); caixa(x, y, z, .06, .42, .34, h, rgb(0x8d9396)); };
  for (const [i, [u, nome, c]] of [[1.9, 'REGISTOS', 0x3f6f8f], [5.35, 'ESPAÇO CIDADÃO', 0x4d8a6a], [8.8, 'SEGURANÇA SOCIAL', 0xb0572f]].entries()) {
    const col = rgb(c), d = 1.75; movel(bk, u, d, y, 2.5, .74, .7, rgb(0xe6e2d8), DT); movel(bk, u, d, y + .74, 2.6, .04, .78, rgb(0xb98f5e), DT); movel(bk, u, d + .37, y + .08, 2.4, .5, .02, col, DT); trava(px(bk, u - 1.1, d), px(bk, u + 1.1, d), y + 1, .4); bk.box(DT, u - 1.25, u + 1.25, y + 2.14, y + 2.52, .02, .06, col); letras(DT, bk, nome, u - nome.length * .068, u + nome.length * .068, y + 2.26, .15, .075, rgb(0xf5f4ef), .16);
    movel(bk, u - .55, d - .1, y + .78, .5, .32, .04, PRETO); bk.plain(FT, u - .28, u + .28, y + .8, y + 1.08, d - .125, PRETO); movel(bk, u - .55, d - .1, y + .76, .2, .05, .16, rgb(0x55595c)); movel(bk, u + .5, d - .05, y + .78, .3, .1, .22, rgb(0xf2f1ec)); movel(bk, u + .1, d, y + .78, .22, .02, .3, rgb(0xfbfaf5)); { const [x, z] = px(bk, u, .95); CAD(x, z, bk.rot, rgb(0x2e3336)); } for (const o of [-.5, .5]) { const [x, z] = px(bk, u + o, 2.62); CAD(x, z, bk.rot + Math.PI, VERDE); trava([x - .03, z], [x + .03, z], y + .9, .18); }
    if (i) { bk.box(DT, u - 1.76, u - 1.7, y, y + 1.55, .1, 2.15, rgb(0xd5dcd9)); trava(px(bk, u - 1.73, .2), px(bk, u - 1.73, 2.1), y + 1.6, .05); }
  }
  // cadeiras de espera, senhas e mapa na parede
  for (const [q, u0, n] of [[es, 1.1, 4], [di, 1.3, 4]]) { for (let i = 0; i < n; i++) { const [x, z] = px(q, u0 + i * .52, .36); CAD(x, z, q.rot, i % 2 ? VERDE : rgb(0x6d7478)); } trava(px(q, u0, .3), px(q, u0 + (n - 1) * .52, .3), y + .9, .26); quadroParede(q, u0 + .8, y + 1.5, 1.2, .8, q === es ? rgb(0x9fc3cf) : rgb(0xe3cf9a)); }
  { const [x, z] = P(23.35, -3.35); caixa(x, y, z, .36, 1.15, .3, f.rot, CINZA, DT); caixa(x, y + 1.15, z, .4, .3, .12, f.rot, rgb(0xe9e9e6), DT); trava([x - .04, z], [x + .04, z], y + 1.4, .22); televisao(di, 4.4, y + 1.7, .95); iuca(...P(17.05, -3.2), .5, { y, r: .24, n: 70 }); }
  w.lojaCid = { x: P(21.9, 1.2)[0], z: P(21.9, 1.2)[1] };
}
