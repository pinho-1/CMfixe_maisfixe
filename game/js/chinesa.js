import { w, BT, DT, FT, pb, chao, solid, vol, H } from './places.js';
import { rgb, lerp, hash } from './util.js';
import { COR as C } from './houses.js';
import { LISO } from './casco.js';
import { vidro } from './cafes.js';
import { fac, sala, fachada, piso, laje, trava, luz, quadroParede } from './entrar.js';
import { letras } from './letras.js';
import { planta } from './expo.js';

// Loja Chinesa, no armazém comprido da Avenida Humberto Delgado, de frente para o pátio. Por fora segue o Street View (envidraçado com barra cinzenta, guarda-vento de alumínio e portão verde);
// por dentro é inventada: corredores de prateleiras, roupa pendurada e a caixa ao pé da porta.
const CASA = 3836, CZ = rgb(0x8b8d8b), AL = rgb(0xd9dcda), W = C.branco, VERM = rgb(0xc8202a), OURO = rgb(0xe0b03a), PRETO = rgb(0x1d1f21), CINZA = rgb(0xbfc3c4), MET = rgb(0xe3e6e6), BCO = rgb(0xf3f3ef);
export const CHINESA = { [CASA]: { bare: 1, open: 1, nof: [3] } };
const COISAS = [0xd8322e, 0xf0b429, 0x2f7fd0, 0x3fa35a, 0xe87fb0, 0x8a4fb5, 0xf2efe6, 0x2b2d33, 0xf07a2c, 0x59c3c9, 0xc9a679, 0x7ac043].map(rgb), cor = (a, b) => COISAS[hash(a, b) * COISAS.length | 0];

export function chinesa() {
  const F = w.B[CASA]?.F[3], n = w.T.shops.findIndex(s => s[0] === 'Loja Chinesa'); if (!F || n < 0) return; const L = F.L, E = w.B[CASA].eave, u0 = 20.2, u1 = 23.4, m = (u0 + u1) / 2, D = 1.5;
  chao([[-327, -291.6], [-327.9, -298.4], [-319.4, -300], [-320.6, -293.4], [-312.4, -274.8], [-308.4, -264.9], [-358.6, -281.8]], 14, rgb(0xa19e96), .08);
  const y = Math.max(...[0, 6, 12, 18, 24].flatMap(u => [0, -D, 5, 10].map(d => w.T0(F.x(u, -d), F.z(u, -d))))) + .1, g = y, T = 2.95, q = planta(F, y), vaos = [0, 1, 2, 3, 4].map(k => .7 + k * 3.9);
  fachada(F, y - 1.4, E, [...vaos.map(a => ['j', a, a + 3.45, .8, 2.75, { c: AL, n: 3, int: 1, peit: AL, trav: [.72] }]), ['o', u0 + .12, u1 - .12, 0, 2.45, { c: AL }]], W, 1, { z: y, gy: y, dentro: BCO, y, teto: y + T });
  const faixa = (a, b, h) => { for (let u = a; u < b - .1; u += 3) { const v = Math.min(b, u + 3), k = Math.min(F.gy(u), F.gy(v)); F.box(BT, u, v, k - .3, F.gy((u + v) / 2) + h, 0, .03, CZ, 'ft'); } }; faixa(0, u0, .72); faixa(u1, 30, .8); faixa(33.2, L, .8);
  // guarda-vento de alumínio com as portas de correr abertas
  F.box(DT, u0 - .1, u1 + .1, g + 2.45, g + 2.6, 0, D + .1, AL); for (const u of [u0, m - .75, m + .75, u1]) F.box(DT, u - .04, u + .04, g - .2, g + 2.45, D - .08, D, AL); for (const [a, b] of [[u0, m - .75], [m + .75, u1]]) { F.box(DT, a, b, g + .02, g + .12, D - .06, D - .02, AL, 'ft'); vidro(F, a, b, g + .1, g + 2.42, D - .04); F.box(DT, a + .1, a + .16, g + .05, g + 2.42, D - .16, D - .12, AL); F.box(DT, b - .16, b - .1, g + .05, g + 2.42, D - .16, D - .12, AL); solid(F, a, b, D - .12, D, g + 2.6); }
  for (const u of [u0, u1]) { const s = fac([F.x(u, 0), F.z(u, 0)], [F.x(u, D), F.z(u, D)]); vidro(s, .02, D - .05, g + .1, g + 2.45, 0); s.box(DT, 0, D, g + .02, g + .12, -.02, .02, AL, 'ftb'); trava(s.p, s.q, g + 2.6, .06); }
  { const R = [[u0, D], [u1, D], [u1, -.26], [u0, -.26]].map(([u, d]) => [F.x(u, d), F.z(u, d)]); laje(R, y + .004, rgb(0x5f6466), 7); piso(R, y + .01); }
  F.box(DT, m - 1.75, m + 1.75, g + 2.68, g + 3.2, D - .1, D, VERM); F.sign('t' + n, m - 1.7, m + 1.7, g + 2.7, g + 2.7 + Math.min(.48, 3.4 / w.S.r['t' + n].k), D + .012);
  // armazém: portão verde e janelas pequenas
  F.box(DT, 30, 33.2, F.gy(31.6) - .2, F.gy(31.6) + 2.75, 0, .05, rgb(0x1f3d2f), 'ftlr'); F.plain(DT, 31.58, 31.62, F.gy(31.6), F.gy(31.6) + 2.7, .055, rgb(0x12251c)); for (const u of [26.6, 37, 42.5, 48]) F.cut(DT, 'winS', u - .45, u + .45, F.gy(u) + 1.6, F.gy(u) + 2.35, .035, C.bco);
  for (const [x, z] of [[-327.6, -292.1], [-319.8, -294.1]]) { const k = H(x, z), G = rgb(0x1d3a2b); w.wbox(x, k - .3, z, .7, 2.25, .7, F.rot, W, 0); w.wbox(x, k + 1.95, z, .84, .1, .84, F.rot, rgb(0xe6e2d8)); DT.at(x, z).lathe(x, k + 2.05, z, [[.12, 0], [.05, .1], [.05, .2], [.13, .25], [.21, .62], [.24, .66], [.08, .84], [0, .95]], 4, G, pb); w.addEdge(x - .3, z, x + .3, z, k + 2.1, .35); }

  // ---------- dentro
  const R = 25.2, Q = 10.1; sala([q.X(.25, 0), q.X(R, 0), q.X(R, Q), q.X(.25, Q)], y, T, { abertas: [0], cor: BCO, k: LISO, H: .1, band: CZ, piso: rgb(0xd6d2c8), pk: 7, lt: .45, ct: rgb(0xeff0ee), rot: F.rot, raio: 6, luzes: [[...q.X(4, 5), 0], [...q.X(10, 5), 0], [...q.X(16, 5), 0], [...q.X(21.5, 4.5), 0]] }); q.tampa(.25, R, 0, Q, T + .06);
  for (let u = 2; u < 24; u += 4) for (const d of [2.4, 7.8]) { const [a, b] = q.X(u, d); DT.at(a, b).box(a, y + T - .05, b, 1.5, .04, .2, [1, .98, .93, 0], pb, F.rot); }
  // um expositor de duas faces, ao comprido para o fundo da loja, com quatro prateleiras cheias
  const cheia = (o, a, b, h, d, D2, s, alto = .3) => { let i = 0; for (let u = a + .06; u < b - .16;) { i++; const l = .16 + hash(i, s) * .26, k = Math.min(alto, .1 + hash(i, s + 1) * alto); if (hash(i, s + 2) > .07) { const c = cor(i + s, s); if (hash(i, s + 3) < .22) o.t(u + l / 2, h, d, [[Math.min(l, D2) * .38, 0], [Math.min(l, D2) * .42, k * .8], [Math.min(l, D2) * .2, k]], c, 7); else o.b(u + l / 2, h, d, l - .03, k, D2 * .8, c); } u += l; } };
  const NOMES = ['BRINQUEDOS', 'COZINHA', 'FERRAGENS', 'PAPELARIA', 'LIMPEZA', 'DECORAÇÃO'];
  NOMES.forEach((nome, k) => { const u = 2.6 + k * 2.55, o = q.peca(u, 5.55, Math.PI / 2), l = 5.6; o.b(0, 0, 0, l, .14, .92, CZ); o.b(0, .14, 0, l, 1.62, .04, MET); for (const s of [-1, 1]) { o.b(s * l / 2, 0, 0, .04, 1.78, .92, MET); o.b(s * (l / 2 + .022), .3, 0, .01, 1.3, .8, s > 0 ? CZ : VERM); for (let j = 0; j < 3; j++) o.b(s * (l / 2 + .028), .42 + j * .38, 0, .01, .28, .66, cor(k * 5 + j, s + 2)); for (let j = 0; j < 4; j++) { const h = .16 + j * .42; if (j) o.b(0, h - .025, 0, l, .025, .88, MET); cheia(o, -l / 2, l / 2, h, s * .24, .36, k * 31 + j * 7 + (s > 0 ? 3 : 0), .3); } } o.trava(0, 0, l, .92, 1.8);
    const [a, b] = q.X(u - .62, 2.62), [c, d] = q.X(u + .62, 2.62), t = fac(a < c || 1 ? [a, b] : [c, d], [c, d]); t.box(DT, 0, t.L, y + 2.02, y + 2.32, -.015, .015, VERM, 'ftblr'); letras(DT, t, nome, .08, t.L - .08, y + 2.1, .14, .02, BCO, .16); for (const e of [.1, t.L - .1]) t.box(DT, e - .008, e + .008, y + 2.32, y + T, -.008, .008, CINZA); });
  // prateleiras a toda a volta
  { const o = q.peca(9.4, Q - .3, 0), l = 18; o.b(0, .06, -.2, l, 2.1, .03, MET); for (let i = 0; i <= 9; i++) o.b(-l / 2 + i * l / 9, 0, 0, .03, 2.16, .44, MET); for (let j = 0; j < 5; j++) { o.b(0, .08 + j * .44, 0, l, .03, .44, MET); cheia(o, -l / 2, l / 2, .11 + j * .44, .02, .4, 400 + j * 11, .33); } o.trava(0, 0, l, .46, 2.2); }
  { const o = q.peca(.55, 5.2, Math.PI / 2), l = 8; for (let j = 0; j < 5; j++) { o.b(0, .08 + j * .44, 0, l, .03, .44, MET); cheia(o, -l / 2, l / 2, .11 + j * .44, .02, .4, 520 + j * 13, .33); } for (let i = 0; i <= 4; i++) o.b(-l / 2 + i * l / 4, 0, 0, .03, 2.16, .44, MET); o.trava(0, 0, l, .46, 2.2); }
  // roupa pendurada em varões e caixotes de saldos
  for (const [u, d] of [[18.3, 4.4], [18.3, 7]]) { const o = q.peca(u, d, Math.PI / 2); for (const s of [-1, 1]) { o.b(s * .95, 0, 0, .04, 1.5, .04, CINZA); o.b(s * .95, 0, 0, .05, .04, .6, CINZA); } o.b(0, 1.47, 0, 1.94, .035, .035, CINZA); for (let i = 0; i < 17; i++) { const k = -.85 + i * .105, h = .62 + hash(i, d) * .3; o.b(k, 1.42 - h, 0, .05, h, .44, cor(i, d * 3)); o.b(k, 1.42, 0, .01, .06, .16, PRETO); } o.trava(0, 0, 1.95, .5, 1.5); }
  for (const [u, d] of [[20.6, 6.3], [22.6, 6.3], [21.6, 8.2]]) { const o = q.peca(u, d); o.b(0, 0, 0, 1.3, .72, .9, VERM); o.b(0, .3, .455, .9, .2, .01, OURO); o.b(0, .72, 0, 1.22, .01, .82, CZ); for (let i = 0; i < 22; i++) o.b((hash(i, u) - .5) * 1.05, .7 + hash(i, 5) * .1, (hash(i, d + 2) - .5) * .66, .22, .12, .16, cor(i, u), hash(i, 8) * 3); o.trava(0, 0, 1.3, .9, .85); }
  // caixa, à direita de quem entra: balcão, registadora, gato da sorte e rebuçados
  { const o = q.peca(24.1, 2.7, -Math.PI / 2, 0, DT); o.b(0, 0, 0, 2.6, .95, .6, BCO); o.b(0, .08, .31, 2.5, .8, .02, VERM); o.b(0, .95, 0, 2.7, .05, .7, rgb(0x6b4a32)); o.b(.4, 1, 0, .42, .12, .36, PRETO); o.b(.4, 1.12, -.08, .36, .26, .05, PRETO); o.b(.4, 1.15, -.05, .3, .2, .01, luz(rgb(0x9fd8e8), .7)); for (let i = 0; i < 5; i++) { o.t(-.95 + i * .19, 1, .14, [[.07, 0], [.075, .16], [.04, .19]], cor(i, 77), 8); } o.trava(0, 0, 2.6, .62, 1.05);
    const c = OURO, k = -.2; o.t(k, 1, -.08, [[.09, 0], [.12, .06], [.1, .16], [.07, .2]], c, 12); o.t(k, 1.18, -.08, [[.05, 0], [.095, .05], [.095, .11], [.04, .16]], c, 12); for (const s of [-1, 1]) o.t(k + s * .06, 1.31, -.08, [[.03, 0], [.001, .06]], c, 6); o.b(k + .11, 1.15, -.04, .045, .2, .05, c); o.b(k, 1.19, .02, .13, .02, .02, VERM); for (const s of [-1, 1]) o.b(k + s * .035, 1.26, .012, .018, .02, .01, PRETO);
    const tr = fac(q.X(R, .3), q.X(R, 5)); tr.box(DT, .6, 4.2, y + 1.3, y + 1.33, .02, .3, MET, 'ftb'); const p = q.peca(R - .17, 2.6, -Math.PI / 2, 0); cheia(p, -1.7, 1.7, 1.33, 0, .3, 700, .34); p.b(0, 1.78, 0, 3.6, .03, .3, MET); cheia(p, -1.7, 1.7, 1.81, 0, .3, 713, .34); }
  // cestos à entrada, chapéus de chuva e lanternas vermelhas no teto
  { const o = q.peca(19.4, .85); for (let i = 0; i < 6; i++) o.b(0, i * .07, 0, .5, .2, .34, i % 2 ? VERM : rgb(0xa9181f)); o.trava(0, 0, .5, .34, .6); o.t(.7, 0, 0, [[.17, 0], [.19, .5]], CINZA, 10); for (let i = 0; i < 9; i++) o.b(.7 + (hash(i, 1) - .5) * .2, .1, (hash(i, 2) - .5) * .2, .035, .8, .035, cor(i, 9)); }
  for (const [u, d] of [[21, 2.2], [22.6, 3.8], [21, 5.2], [19.6, 2.6], [19.8, 8.6]]) { const [a, b] = q.X(u, d), t = DT.at(a, b), Y = y + T - .72; t.box(a, Y + .4, b, .012, .32, .012, PRETO, pb); t.lathe(a, Y, b, [[.09, 0], [.1, .03], [.2, .1], [.235, .2], [.2, .3], [.1, .37], [.09, .4]], 14, luz(rgb(0xd9202a), .35), pb); t.lathe(a, Y - .035, b, [[.095, 0], [.1, .04]], 12, OURO, pb); t.lathe(a, Y + .39, b, [[.1, 0], [.095, .04]], 12, OURO, pb); t.box(a, Y - .26, b, .05, .23, .05, OURO, pb); }
  const [sx, sz] = q.X(22.7, 2.7); w.shopAt.push({ so: 1, i: n, text: 'Loja Chinesa', type: 'l', f: F, u: m, a: u0, b: u1, x: sx, z: sz, h: Math.atan2(-F.dx, -F.dz) + Math.PI, y }); w.chinesa = { x: q.X(21.8, 3.5)[0], z: q.X(21.8, 3.5)[1], y };
}
