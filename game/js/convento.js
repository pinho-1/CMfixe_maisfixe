// Convento de Santo António: igreja com frontão de volutas, casa de frontão azul, adro gradeado, sineira, faixas azuis e o muro da horta na Rua do Convento
import { rgb, lerp, hash, TAU } from './util.js';
import { w, BT, DT, FT, pb, beam, chao } from './places.js';
import { fac } from './entrar.js';

const E14 = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, CAL = rgb(0xf5f3ee), AZ = rgb(0x5b8fdc), AZF = rgb(0x2c50b4), GRAN = rgb(0xa9a499), GRANC = rgb(0xc4bfb2), VAO = rgb(0x23262a), PTO = rgb(0x1f2123), MAD = rgb(0x4a2e20), TELHA = rgb(0xb8643f), BEGE = rgb(0xd9cdb4);
const uv = (u, v, k, sd = .5) => ({ aF: [u, v, 0, k], aB: [0, 0, 0, sd] }), V = (f, u, y, d) => [f.x(u, d), y, f.z(u, d)], ed = T => T === BT ? E14 : pb;
const cv = { bare: 1, one: 1, nochim: 1, wall: CAL, wk: 1, over: .3 };
export const CONVENTO = { santoantonio: { ...cv, h: 8.9, roof: 'hip', sl: .24 }, convento: { ...cv, h: 8 }, 1060: { ...cv, h: 4.4 }, 1061: { ...cv, h: 6.4 }, 1062: { ...cv, h: 6.2 } };

export function preparaConvento(T) {
  T.walls = T.walls.map(q => { if (q[0] !== 2) return q; if (q[1] === -286 && q[2] === 3512) return null; return [[-988, 3480], [-1194, 3472], [-1091, 3881], [-1062, 3959]].some(([a, b]) => q[1] === a && q[2] === b) ? null : q; }).filter(Boolean);
  T.fim = T.fim.filter(q => !(q[2] > -1270 && q[2] < -960 && q[3] > 3370 && q[3] < 3500));
}
// figura lisa encostada à fachada
const fig = (f, P, d, c) => { const g = f.g(DT), n = [f.nx, 0, f.nz]; for (let i = 1; i + 1 < P.length; i++) g.tri(V(f, ...P[0], d), V(f, ...P[i], d), V(f, ...P[i + 1], d), c, pb, pb, pb, n); };
const risca = (f, P, e, d, c, T = DT) => { const g = f.g(T), n = [f.nx, 0, f.nz], k = ed(T); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l * e / 2, oy = (b[0] - a[0]) / l * e / 2; g.quad(V(f, a[0] - ox, a[1] - oy, d), V(f, b[0] - ox, b[1] - oy, d), V(f, b[0] + ox, b[1] + oy, d), V(f, a[0] + ox, a[1] + oy, d), c, k, k, k, k, n); } };
const elipse = (m, y, a, b, n = 16, t0 = 0, t1 = TAU) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(t0, t1, i / n); return [m + Math.cos(t) * a, y + Math.sin(t) * b]; });
const flor = (f, u, y, s, d = .05) => { fig(f, [[u, y - s], [u + s * .5, y], [u, y + s], [u - s * .5, y]], d, AZ); for (const k of [-1, 1]) fig(f, [[u + k * s * .15, y - s * .45], [u + k * s * .75, y - s * .1], [u + k * s * .55, y + s * .5], [u, y + s * .25]], d - .006, AZ); };
// frontão recortado: P = [u, altura][] por cima de y; com cordão azul e telha a rematar
function frontao(f, P, y, d, cor) {
  const g = f.g(BT), B = -.35; for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]], e = p => [uv(p[0], 1, 0), uv(p[0], 1 + p[1], 0)], [a0, a1] = e(a), [b0, b1] = e(b); g.quad(V(f, a[0], y, d), V(f, b[0], y, d), V(f, b[0], y + b[1], d), V(f, a[0], y + a[1], d), CAL, a0, b0, b1, a1, [f.nx, 0, f.nz]); g.quad(V(f, a[0], y, B), V(f, b[0], y, B), V(f, b[0], y + b[1], B), V(f, a[0], y + a[1], B), CAL, a0, b0, b1, a1, [-f.nx, 0, -f.nz]);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-f.dx * (b[1] - a[1]) / l, (b[0] - a[0]) / l, -f.dz * (b[1] - a[1]) / l]; g.quad(V(f, a[0], y + a[1], B), V(f, b[0], y + b[1], B), V(f, b[0], y + b[1], d + .12), V(f, a[0], y + a[1], d + .12), cor, E14, E14, E14, E14, n);
  }
  risca(f, P.map(([u, h]) => [u, y + h - .12]), .26, d + .12, cor); risca(f, P.map(([u, h]) => [u, y + Math.max(.1, h - .5)]), .07, d + .02, cor);
}
const curva = (P, n = 5) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const p = P[Math.max(0, i - 1)], a = P[i], b = P[i + 1], q = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t * t * t); o.push([a[0] + (b[0] - a[0]) * t, Math.max(.05, f(1))]); } } o.push(P[P.length - 1]); return o; };
const pinaculo = (x, y, z, s = 1) => BT.at(x, z).lathe(x, y, z, [[.3 * s, 0], [.3 * s, .3 * s], [.16 * s, .42 * s], [.3 * s, .8 * s], [.22 * s, 1.15 * s], [.08 * s, 1.35 * s], [.14 * s, 1.5 * s], [.02 * s, 1.75 * s]], 10, GRANC, E14);
const cruz = (x, y, z, h, r) => { const g = BT.at(x, z); g.box(x, y, z, .1, h, .1, GRANC, E14, r); g.box(x, y + h * .62, z, h * .5, .1, .1, GRANC, E14, r); };

function fachada() {
  const f = w.B.santoantonio.F[0], b = w.B.santoantonio, y = f.gy(12), E = b.eave;
  // base de azulejo e cunhais de cantaria
  for (const [u0, u1] of [[2.3, 6.5], [9.1, 13.2], [15.5, 24.4]]) f.wall(u0, u1, y - .6, y - .6, y + 1.25, y + 1.25, .03, CAL, 11, { gy: y, band: rgb(0x9a5f4c) });
  for (const [u0, u1] of [[.15, 2.3], [13.2, 15.5]]) { f.box(BT, u0, u1, y - 1, E, 0, .16, rgb(0xb9b5aa), 'lr'); f.wall(u0, u1, y - 1, y - 1, E, E, .16, rgb(0xb9b5aa), 12, { gy: y }); }
  // porta da igreja com frontão de pedra e cruz
  { const m = 7.8; f.box(BT, m - 1.15, m - .8, y - .5, y + 3.2, 0, .2, GRANC); f.box(BT, m + .8, m + 1.15, y - .5, y + 3.2, 0, .2, GRANC); f.box(BT, m - 1.25, m + 1.25, y + 3.05, y + 3.42, 0, .26, GRANC); f.cut(DT, 'door2', m - .8, m + .8, y + .02, y + 3.05, .05, MAD); risca(f, [[m - 1.35, y + 3.5], [m - .35, y + 4.15]], .2, .2, GRANC); risca(f, [[m + .35, y + 4.15], [m + 1.35, y + 3.5]], .2, .2, GRANC); fig(f, [[m - .25, y + 3.42], [m + .25, y + 3.42], [m + .16, y + 4.4], [m - .16, y + 4.4]], .18, GRANC); cruz(f.x(m, .15), y + 4.4, f.z(m, .15), .85, f.rot); }
  const janela = (u, h0, ww, wh, it = 'winF') => { f.box(DT, u - ww / 2 - .24, u + ww / 2 + .24, h0 - .22, h0 + wh + .24, 0, .05, AZ); f.cut(DT, it, u - ww / 2, u + ww / 2, h0, h0 + wh, .07, AZF); };
  for (const u of [4.4, 7.8, 11.2]) { janela(u, y + 5.3, 1.2, 1.9, 'balA'); risca(f, [[u - 1, y + 7.65], [u, y + 8.1], [u + 1, y + 7.65], [u - 1, y + 7.65]], .11, .07, AZ); }
  // beirado e cordões
  f.box(BT, 0, 15.5, E - .1, E + .06, 0, .38, TELHA); f.box(BT, 0, 15.5, E - .34, E - .1, 0, .24, AZ); f.box(BT, 15.5, f.L, E - 1.02, E - .86, 0, .36, TELHA); f.box(BT, 15.5, f.L, E - 1.22, E - 1.02, 0, .22, AZ);
  // frontão da igreja: volutas, nicho e pináculos
  { const m = 7.85, H = [[-6.2, .5], [-5.6, 1.5], [-4.6, 1.95], [-3.6, 1.7], [-2.9, 2.1], [-2.3, 3.2], [-1.6, 3.75], [-.9, 3.8], [0, 4.25], [.9, 3.8], [1.6, 3.75], [2.3, 3.2], [2.9, 2.1], [3.6, 1.7], [4.6, 1.95], [5.6, 1.5], [6.2, .5]]; frontao(f, curva(H.map(([u, h]) => [m + u, h])), E, .06, AZ); for (const s of [-1, 1]) for (const [r, t] of [[.72, .16], [.42, .13], [.16, .16]]) risca(f, elipse(m + s * 4.7, E + .98, r, r, 14), t, .1, AZ);
    fig(f, [[m - .55, E + .7], [m + .55, E + .7], ...elipse(m, E + 2, .55, .55, 10, 0, Math.PI)], .09, rgb(0xb9c2cc)); risca(f, [[m - .62, E + .6], ...elipse(m, E + 2, .62, .62, 10, Math.PI, 0), [m + .62, E + .6], [m - .62, E + .6]], .17, .11, AZ); fig(f, [[m - .2, E + .75], [m + .2, E + .75], [m + .1, E + 2], [m - .1, E + 2]], .11, BEGE);
    for (const u of [1.2, 14.4]) { f.box(BT, u - .55, u + .55, E, E + .7, -.5, .3, GRANC); pinaculo(f.x(u, -.1), E + .7, f.z(u, -.1), 1.2); } f.box(BT, m - .35, m + .35, E + 4.1, E + 4.5, -.35, .2, GRANC); cruz(f.x(m, -.08), E + 4.5, f.z(m, -.08), 1, f.rot); }
  // casa ao lado: três sacadas, ornatos e frontão com o medalhão
  { const m = 20, S = [17.1, 20, 22.9]; for (const u of S) { const h0 = y + 4.2; fig(f, [[u - .62, h0], [u + .62, h0], [u + .62, h0 + 2.3], ...elipse(u, h0 + 2.3, .62, .5, 8, 0, Math.PI)], .03, CAL); f.cut(DT, 'balA', u - .5, u + .5, h0 + .05, h0 + 2.2, .06, AZF); risca(f, [[u - .74, h0], [u - .74, h0 + 2.35], [u - .5, h0 + 2.8], [u, h0 + 3.05], [u + .5, h0 + 2.8], [u + .74, h0 + 2.35], [u + .74, h0]], .1, .05, AZ); f.box(BT, u - .95, u + .95, h0 - .14, h0, 0, .42, GRANC); f.box(DT, u - .95, u + .95, h0 - .3, h0 - .14, 0, .2, AZ); f.cut(FT, 'rail', u - .9, u + .9, h0, h0 + .95, .4, PTO); for (const s of [-.9, .9]) f.box(FT, u + s - .02, u + s + .02, h0, h0 + 1, 0, .4, PTO); }
    for (const u of [18.55, 21.45]) { flor(f, u, y + 6.6, .5); flor(f, u, y + 4.85, .4); } for (const h of [6.9, 6, 5]) flor(f, 24.1, y + h, .3); for (const h of [6.9, 6, 5]) flor(f, 15.85, y + h, .22);
    for (const u of [17.1, 20.3, 23.2]) { f.box(DT, u - .5, u + .5, y + 1.75, y + 3.15, 0, .035, CAL); f.plain(DT, u - .42, u + .42, y + 1.85, y + 3.05, .045, VAO); f.cut(FT, 'gril', u - .44, u + .44, y + 1.83, y + 3.07, .08, PTO); risca(f, [[u - .75, y + 1.4], [u - .75, y + 3.1], [u - .35, y + 3.5], [u, y + 3.6], [u + .35, y + 3.5], [u + .75, y + 3.1], [u + .75, y + 1.4], [u - .75, y + 1.4]], .08, .05, AZ); flor(f, u, y + 3.62, .24, .07); } f.box(DT, 18.15, 19.25, y - .1, y + 2.35, 0, .05, AZ); f.cut(DT, 'door1', 18.27, 19.13, y + .02, y + 2.22, .07, MAD);
    const H = [[-4.45, 1.5], [-3.9, 1.1], [-3, .75], [-2.2, 1], [-1.75, 2], [-1.1, 3], [-.4, 3.3], [0, 3.35], [.4, 3.3], [1.1, 3], [1.75, 2], [2.2, 1], [3, .75], [3.9, 1.1], [4.45, 1.5]]; frontao(f, curva(H.map(([u, h]) => [m + u, h])), E - .86, .06, AZ);
    fig(f, elipse(m, E + .35, 1.12, 1.25, 18), .08, AZ); fig(f, elipse(m, E + .35, .88, 1.02, 18), .1, BEGE); for (const [a, c] of [[E + .75, rgb(0x8a3b2c)], [E + .2, rgb(0x5a4636)]]) { f.box(DT, m - .07, m + .07, a - .3, a + .3, .1, .13, c); f.box(DT, m - .3, m + .3, a - .05, a + .08, .1, .13, c); } for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; flor(f, m + Math.cos(t) * 1.15, E + .35 + Math.sin(t) * 1.25, .26, .09); }
    pinaculo(f.x(20, -.1), E + 2.45, f.z(20, -.1), 1); }
  return { f, y };
}
// adro: muro branco e azul, pilares de granito, gradeamento e portão de ferro
function adro(f) {
  chao([[.4, .05], [24.2, .05], [24.2, 7.9], [1.4, 7.9]].map(([u, d]) => [f.x(u, d), f.z(u, d)]), 1, rgb(0xa7a298), .09);
  const D = 8.2, P = u => [f.x(u, D), f.z(u, D)], murete = (a, b) => w.wallRun(...P(b), ...P(a), 1.45, .36, CAL, 1, { band: AZF, H: .85, cap: GRANC }), G0 = 7.2, G1 = 9.6, U0 = 1.2, U1 = 24.6;
  const nivel = u => w.T0(...P(u)); for (const [a, b] of [[U0, G0], [G1, 22.4]]) { murete(a, b); const n = Math.ceil((b - a) / 1.7); for (let i = 0; i < n; i++) { const p = P(lerp(a, b, i / n)), q = P(lerp(a, b, (i + 1) / n)), g = fac(p, q); g.cut(FT, 'bars', 0, g.L, nivel(lerp(a, b, (i + .5) / n)) + 1.45, nivel(lerp(a, b, (i + .5) / n)) + 3.05, 0, PTO); } const e = w.addEdge(...P(a), ...P(b), nivel((a + b) / 2) + 3.2, .1); }
  for (const u of [U0, G0 - .3, G1 + .3, 16]) { const [x, z] = P(u), y = w.T0(x, z); w.wbox(x, y - .5, z, .62, 3.75, .62, f.rot, GRANC, 14); w.wbox(x, y + 3.2, z, .82, .16, .82, f.rot, GRANC, 14); pinaculo(x, y + 3.36, z, .62); }
  // troço cheio ao canto, com remate de telha, e o fecho até à casa
  w.wallRun(...P(U1), ...P(22.4), 3.05, .5, CAL, 1, { band: AZF, H: .85, cap: TELHA }); w.wallRun(...P(U1), f.x(U1, .1), f.z(U1, .1), 3.05, .45, CAL, 1, { band: AZF, H: .85, cap: TELHA }); w.wallRun(...P(U0), f.x(.2, .1), f.z(.2, .1), 2.6, .3, CAL, 1, { band: AZF, H: .85, cap: TELHA });
  // portão aberto: uma folha encostada para dentro de cada lado, arco de ferro por cima
  { const y = w.T0(...P((G0 + G1) / 2)); for (const [u, s] of [[G0, 1], [G1, -1]]) { const a = [f.x(u, D - .1), f.z(u, D - .1)], b = [f.x(u + s * .12, D - 1.25), f.z(u + s * .12, D - 1.25)], g = fac(a, b); g.cut(FT, 'bars', 0, g.L, y + .1, y + 2.7, 0, PTO); g.plain(DT, .05, g.L - .05, y + .1, y + 1, .01, PTO); w.addEdge(...a, ...b, y + 2.5, .05); }
    const m = (G0 + G1) / 2, g2 = (t, r) => { const u = m + Math.cos(t) * r, x = f.x(u, D), z = f.z(u, D); return [x, y + 3 + Math.sin(t) * r * .9, z]; }; for (const r of [1.2, .85]) for (let i = 0; i < 10; i++) beam(FT, g2(Math.PI * i / 10, r), g2(Math.PI * (i + 1) / 10, r), .035, PTO); beam(FT, g2(0, 1.2), g2(Math.PI, 1.2), .04, PTO); beam(FT, g2(Math.PI / 2, 1.2), [f.x(m, D), y + 4.6, f.z(m, D)], .04, PTO); beam(FT, [f.x(m - .18, D), y + 4.35, f.z(m - .18, D)], [f.x(m + .18, D), y + 4.35, f.z(m + .18, D)], .035, PTO); }
}
// paredes do convento: base, faixa a meio, cornija e cunhais azuis; janelas com moldura de estrela
function azulado(b, sem = [], o = {}) {
  b.F.forEach((f, i) => {
    if (f.L < 3 || sem.includes(i)) return; const E = b.eave, y0 = f.gy(.4), y1 = f.gy(f.L - .4), yb = u => lerp(y0, y1, u / f.L), h = E - Math.max(y0, y1), fx = (a, c, d = .03, cor = AZ) => f.wall(0, f.L, y0 + a, y1 + a, y0 + c, y1 + c, d, cor, 1, { gy: y0, seed: .7 });
    fx(-1, .75); f.box(DT, 0, f.L, E - .42, E - .12, 0, .08, AZ); if (h > 5) { const t = E - h * .5; f.box(DT, 0, f.L, t - .13, t + .15, 0, .04, AZ); }
    for (const u of [0, f.L - .7]) f.box(BT, u, u + .7, Math.min(y0, y1) - 1, E - .1, 0, .09, AZ);
    const n = Math.max(1, Math.round((f.L - 2) / (o.passo || 4.4)));
    for (let k = 0; k < n; k++) { const u = 1.2 + (f.L - 2.4) * (k + .5) / n; for (const [up, s] of h > 5 ? [[E - h * .5 + .95, 1], [yb(u) + 1.35, hash(i, k) < .5 ? .8 : 0]] : [[yb(u) + 1.7, 1]]) { if (!s) continue; const W = .42 * s, H = 1.15 * s; if (o.estrela !== 0) { const F = (e, d, c) => { fig(f, [[u - W - e, up - e], [u + W + e, up - e], [u + W + e, up + H + e], [u - W - e, up + H + e]], d, c); for (const [p, q, r] of [[[u - .22, up - e], [u + .22, up - e], [u, up - e - .2]], [[u + .22, up + H + e], [u - .22, up + H + e], [u, up + H + e + .2]], [[u + W + e, up + H * .3], [u + W + e, up + H * .7], [u + W + e + .16, up + H / 2]], [[u - W - e, up + H * .7], [u - W - e, up + H * .3], [u - W - e - .16, up + H / 2]]]) fig(f, [p, q, r], d, c); }; F(.26, .035, AZ); F(.15, .042, CAL); } else f.box(DT, u - W - .16, u + W + .16, up - .16, up + H + .16, 0, .04, AZ); f.cut(DT, 'winF', u - W, u + W, up, up + H, .055, AZF); f.cut(FT, 'gril', u - W, u + W, up, up + H, .09, PTO); } }
  });
}
function sineira() {
  const x = -97.6, z = 380.6, r = w.B.santoantonio.F[0].rot, y = w.B.santoantonio.eave, S = 3, g = BT.at(x, z), C = Math.cos(r), Q = Math.sin(r), P = (a, b) => [x + a * C + b * Q, z - a * Q + b * C]; w.wbox(x, y - 3, z, S, 6.2, S, r, CAL, 1); w.wbox(x, y + 3.2, z, S + .5, .3, S + .5, r, AZ, 0); w.wbox(x, y + 3.5, z, S - .3, 3, S - .3, r, CAL, 0); w.wbox(x, y + 6.5, z, S + .3, .3, S + .3, r, AZ, 0);
  for (let i = 0; i < 4; i++) { const a = r + i * Math.PI / 2, s = (S - .3) / 2, dx = Math.sin(a), dz = Math.cos(a), p = [x + dx * s - dz * s, z + dz * s + dx * s], q = [x + dx * s + dz * s, z + dz * s - dx * s], f0 = fac(p, q), f = f0.nx * dx + f0.nz * dz > 0 ? f0 : fac(q, p), m = f.L / 2, h = y + 3.75; fig(f, [[m - .5, h], [m + .5, h], [m + .5, h + 1.45], ...elipse(m, h + 1.45, .5, .5, 10, 0, Math.PI)], .02, VAO); risca(f, [[m - .58, h], ...elipse(m, h + 1.45, .58, .58, 10, Math.PI, 0), [m + .58, h]], .15, .04, AZ); fig(f, [[m - .3, h + .55], [m + .3, h + .55], [m + .16, h + 1.25], [m - .16, h + 1.25]], .035, rgb(0x8a7340)); for (const u of [0, f.L - .3]) f.box(BT, u, u + .3, y + 3.5, y + 6.5, 0, .06, AZ); const c = P((i & 1 ? 1 : -1) * 1.35, (i & 2 ? 1 : -1) * 1.35); pinaculo(c[0], y + 6.8, c[1], .6); }
  g.lathe(x, y + 6.8, z, [[1.3, 0], [1.32, .4], [1.12, 1.1], [.65, 1.7], [.4, 1.85], [.36, 2.3], [.02, 2.8]], 14, CAL, E14); g.lathe(x, y + 6.8, z, [[1.36, .3], [1.36, .45]], 14, AZ, E14); cruz(x, y + 9.5, z, 1, r);
}
function horta() {
  const M = [[-49.7, 385.6], [-44.5, 389.2], [-37.6, 387.6], [-28.9, 352.8], [-18.6, 299.5], [-2.4, 281.3], [-37.5, 257.6], [-67.3, 285.4], [-71.1, 291.2], [-91.1, 325.5], [-112.3, 339.3]], PORT = [.42, .52];
  M.slice(0, -1).forEach((p, i) => { const q = M[i + 1], o = { band: AZ, H: 1.6, cap: rgb(0xb9ad98) }, h = 2.75, s = t => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; if (i !== 3) return w.wallRun(...p, ...q, h, .38, CAL, 1, o); w.wallRun(...p, ...s(PORT[0]), h, .38, CAL, 1, o); w.wallRun(...s(PORT[1]), ...q, h, .38, CAL, 1, o); const f0 = fac(s(PORT[0]), s(PORT[1])), f = f0.nx > 0 ? f0 : fac(s(PORT[1]), s(PORT[0])), y = Math.min(f.gy(0), f.gy(f.L)); f.plain(DT, 0, f.L, y - .1, y + 2.6, .02, rgb(0x3a2422)); for (let u = .22; u < f.L; u += .22) f.box(FT, u - .012, u + .012, y - .1, y + 2.6, 0, .035, rgb(0x2c1a19)); f.box(FT, f.L / 2 - .03, f.L / 2 + .03, y - .1, y + 2.6, 0, .05, PTO); f.box(BT, -.2, f.L + .2, y + 2.6, y + 2.8, -.2, .2, CAL); w.addEdge(...f.p, ...f.q, y + 2.6, .1); });
  for (const [x, z, k, e] of [[-33, 338, 3, 1.1], [-31.5, 332, 3, .95], [-35, 325, 0, 1], [-38, 318, 0, 1.1], [-30, 312, 3, .9], [-34, 304, 0, 1], [-45, 322, 0, .8], [-48, 312, 0, .85], [-56, 318, 0, .8], [-44, 300, 0, .9], [-58, 303, 0, .8], [-36, 292, 0, .9], [-52, 286, 0, .85]]) if (!w.push(x, z, .8).n) w.extraTrees.push([x, CIP[k] ?? k, z, e]);
}
const CIP = { 3: 13, 0: 8 };
export function convento() { const { f } = fachada(); adro(f); azulado(w.B.convento, [2, 3, 4, 5]); for (const i of [1060, 1061, 1062]) if (w.B[i]) azulado(w.B[i]);
  { const b = w.B.santoantonio, g = b.F[1], y0 = g.gy(.5), y1 = g.gy(g.L - .5), E = b.eave; g.wall(0, g.L, y0 - 1, y1 - 1, y0 + .95, y1 + .95, .03, AZ, 1, { gy: y0, seed: .8 }); g.box(BT, 0, g.L, E - .3, E - .05, 0, .3, CAL); g.box(BT, 0, g.L * .62, y1 + 4.6, y1 + 4.85, 0, .16, CAL); g.box(BT, g.L - 1.1, g.L, y1 - 1, E - .1, 0, .12, AZ); for (const u of [3.5, 9.5, 16, 22.5, 28.5]) { const y = lerp(y0, y1, u / g.L) + 2.1; g.plain(DT, u - .55, u + .55, y, y + .95, .02, VAO); g.cut(FT, 'gril', u - .55, u + .55, y, y + .95, .06, PTO); } azulado({ F: [b.F[2]], eave: E }); }
  // muro da esquina, com a base azul-clara
  { const R = [[-109.1, 388.1], [-108.3, 390.6], [-106.2, 395.9], [-102.8, 397.8], [-94.4, 400.2], [-93.2, 399.7]]; for (let i = 0; i + 1 < R.length; i++) w.wallRun(...R[i], ...R[i + 1], 2.5, .32, CAL, 1, { band: AZ, H: .4, cap: rgb(0xb9ad98) }); }
  sineira(); horta(); }
