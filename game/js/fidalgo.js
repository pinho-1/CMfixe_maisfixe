// Café Fidalgo, na esquina da Rua Miguel Bombarda com a Rua Direita, feito a partir de uma fotografia: duas portas com aros pretos, dois toldos pretos,
// rodapé e cunhal de tijolo de vidrado bordeaux, janelas com estores de pano e de cana, águas-furtadas em arco e o painel turístico ao canto.
// Medidas na parede da Rua Miguel Bombarda (F[2], 10 m, da esquerda para a direita). A sala, as portas e o vidro vêm de cafes.js.
import { rgb, lerp } from './util.js';
import { COR as C, guarda } from './houses.js';
import { arco, arCond, cabos } from './fachada.js';

export const CASA_FIDALGO = 1187;
export const FIDALGO = { [CASA_FIDALGO]: { bare: 1, cafe: 1, one: 1, h: 8.2, wall: C.branco, wk: 1, roof: 'gable', rid: 2, sl: .3, over: .36, rc: rgb(0xb4684a) } };
const PRETO = rgb(0x17181a), FERRO = rgb(0x1d1e1f), ESC = rgb(0x7d878c), CAL = rgb(0xf3f1ea), REBOCO = rgb(0xb9a184), W1 = [1, 1, 1];

export function fidalgo(w) {
  const casa = w.B[CASA_FIDALGO]; if (!casa) return; const { BT, DT, FT } = w, F = casa.F[2], S = casa.F[3], L = F.L, g = u => F.gy(u), E = casa.eave, N = w.shopAt.find(s => s.cafe && s.f === F)?.N ?? g(L / 2), B0 = N + .1;
  // tijolo: filas de 11 cm, alinhadas na parede toda e cortadas onde for preciso
  const r = w.A.r.tijV, CW = .85, CH = .44, Y0 = Math.min(g(.2), g(L - .2), S.gy(S.L - .2)) - .6, fila = y => Y0 + Math.round((y - Y0) / .11) * .11;
  const tijolo = (f, a, b, y0, y1, d = .022) => { if (b - a < .02 || y1 - y0 < .02) return; for (let i = Math.floor(a / CW); i * CW < b - .001; i++) for (let j = Math.floor((y0 - Y0) / CH); Y0 + j * CH < y1 - .001; j++) { const p = Math.max(a, i * CW), q = Math.min(b, (i + 1) * CW), m = Math.max(y0, Y0 + j * CH), n = Math.min(y1, Y0 + (j + 1) * CH), U = v => lerp(r[0], r[2], v / CW - i), V = v => lerp(r[1], r[3], (v - Y0) / CH - j); if (q - p > .004 && n - m > .004) f.cut(DT, [U(p), V(m), U(q), V(n)], p, q, m, n, d, W1); } };
  const rodape = (f, a, b, h) => { const n = Math.max(1, Math.round((b - a) / 1.1)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); tijolo(f, p, q, Math.min(f.gy(p), f.gy(q)) - .25, fila(f.gy((p + q) / 2) + h)); } };   // sobe aos degraus com a rua
  const V = [[1, 2.4], [4.85, 6.65]], ab = .17, topo = N + 2.5;
  rodape(F, .24, V[0][0] - ab, .82); rodape(F, V[0][1] + ab, V[1][0] - ab, .82); rodape(F, V[1][1] + ab, L - .74, .82); tijolo(F, .01, .24, g(.1) - .25, fila(B0 + 2.75)); { const t = fila(B0 + 3.08); for (let i = 0; i < 5; i++) tijolo(F, L - .74 + (i > 3 ? 0 : (4 - i) * .1), L, i > 3 ? g(L - .3) - .25 : t - (i + 1) * .11, i > 3 ? t - .44 : t - i * .11); tijolo(F, V[0][1] - .42, V[0][1] + ab, topo + .16, fila(topo + .5)); } tijolo(S, 0, .62, S.gy(.3) - .25, fila(B0 + 3.02)); rodape(S, .62, S.L - .02, .82);
  // aros pretos das portas
  for (const [a, b] of V) { for (const [p, q] of [[a - ab, a], [b, b + ab]]) F.box(DT, p, q, Math.min(g(p), g(q)) - .1, topo + .16, 0, .07, PRETO, 'ftlr'); F.box(DT, a - ab, b + ab, topo, topo + .16, 0, .07, PRETO, 'ftblr'); }

  { const [a, b] = V[0], y = Math.min(g(a), g(b)); if (N - y > .28) F.box(FT, a - .02, b + .02, y - .2, (N + y) / 2 + .03, .08, .4, rgb(0xd9d6ce), 'ftlr'); }   // a rua desce: degrau na porta da esquerda
  // toldos de lona preta: a pala, os lados e a sanefa com a risca branca e o nome
  const toldo = (a, b, y, D, q, k, lg, dir) => {
    const G = F.g(DT), pb = w.pb, P = (u, d, h) => [F.x(u, d), h, F.z(u, d)], y0 = y - q, n = [F.nx * .4, .9, F.nz * .4], sob = PRETO.map(v => v * .6), cl = rgb(0x24262a), h = .3;
    G.quad(P(a, D, y0), P(b, D, y0), P(b, .03, y), P(a, .03, y), cl, pb, pb, pb, pb, n); G.quad(P(a, .03, y - .02), P(b, .03, y - .02), P(b, D, y0 - .02), P(a, D, y0 - .02), sob, pb, pb, pb, pb, [0, -1, 0]);
    for (const [u, s] of [[a, -1], [b, 1]]) { G.tri(P(u, .03, y), P(u, .03, y0), P(u, D, y0), PRETO, pb, pb, pb, [F.dx * s, 0, F.dz * s]); G.tri(P(u, .03, y), P(u, D, y0), P(u, .03, y0), PRETO, pb, pb, pb, [F.dx * s, 0, F.dz * s]); }
    F.box(DT, a, b, y0 - h, y0 + .02, D - .02, D, PRETO, 'ftblr'); F.box(DT, a, b, y0 - .055, y0 + .035, D - .03, D + .012, rgb(0xd9dbdb), 'ftblr'); F.box(DT, a, b, y - .05, y + .07, 0, .1, PRETO, 'ftblr');
    const H = lg / w.S.r[k].k, u1 = dir ? b - .18 : (a + b) / 2 + lg / 2; F.sign(k, u1 - lg, u1, y0 - .16 - H / 2, y0 - .16 + H / 2, D + .012, [1, 1, 1, .55]); const x = w.S.r.h_fidx; F.sign('h_fidx', a + .1, a + .34, y0 - .28, y0 - .04, D + .012, [1, 1, 1, .6]);
    for (const u of [a + .3, b - .3]) F.lines([u, y0 - .45, .05], [u, y0 - .02, D - .04]);
  };
  toldo(.28, 2.52, B0 + 3.1, .85, .42, 'h_fidc', 1.35, 0); toldo(3.72, 8.85, B0 + 3.27, 1.15, .52, 'h_fids', 2.35, 1);
  arCond(w, F, 3.6, B0 + 2.42); { const y = B0 + 2.62; F.cut(FT, 's_nopark', 2.58, 3.12, y, y + .54, .06, W1); }

  // caixa da luz, contador, tubos e a mesa alta com os bancos
  F.cut(FT, 'meter', 7.02, 7.42, g(7.2) + .95, g(7.2) + 1.47, .03, C.bco); F.cut(FT, 'mail', 7.68, 8, g(7.8) + 1.2, g(7.8) + 1.42, .03, C.bco);
  for (const [u, a, b, c] of [[3.55, .8, 2.95, rgb(0xb9bab6)], [9.02, .85, 3.3, FERRO]]) F.box(FT, u - .025, u + .025, g(u) + a, B0 + b, .02, .07, c, 'flr');
  { const u = 7.72, d = .42, x = F.x(u, d), z = F.z(u, d), y = w.H(x, z), G = FT.at(x, z), pr = (a, e) => [F.x(u + a, d + e), F.z(u + a, d + e)]; G.box(x, y + 1.02, z, .72, .05, .44, rgb(0xb98d57), w.pb, F.rot); for (const a of [-.3, .3]) for (const e of [-.17, .17]) { const [X, Z] = pr(a, e); G.box(X, y, Z, .035, 1.02, .035, FERRO, w.pb, F.rot); } for (const e of [-.17, .17]) { const [X, Z] = pr(0, e); G.box(X, y + .3, Z, .6, .03, .03, FERRO, w.pb, F.rot); } w.addEdge(...pr(-.3, 0), ...pr(.3, 0), y + 1, .2); }

  // painel turístico
  { const a = 8.62, b = 9.36, y = Math.min(g(a), g(b)); F.box(DT, a, b, y - .1, y + 2.22, .1, .24, PRETO, 'ftlr'); F.sign('h_fidp', a + .03, b - .03, y + 1.76, y + 2.14, .246, [1, 1, 1, .85]); for (let i = 0; i < 5; i++) { const h = y + 1.54 - i * .2; F.sign(i < 3 ? 'h_fidn' : 'h_fide', b - .2, b - .06, h, h + .14, .246, [1, 1, 1, .85]); F.box(FT, b - .4, b - .04, h - .035, h - .03, .24, .246, rgb(0x5b5f63), 'f'); } w.addEdge(F.x(a, .17), F.z(a, .17), F.x(b, .17), F.z(b, .17), y + 2.2, .1); }

  // primeiro andar: molduras de cal, janelas escuras, grade baixa e um estore por fora
  const y1 = B0 + 3.8, y2 = y1 + 1.98, grd = (f, a, b, y0, h, d) => { f.box(FT, a, b, y0 + h - .03, y0 + h, d - .03, d, FERRO, 'ftb'); f.box(FT, a, b, y0 + .06, y0 + .085, d - .03, d, FERRO, 'ftb'); const n = Math.round((b - a) / .115); for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n); f.box(FT, u - .008, u + .008, y0 + .06, y0 + h, d - .024, d - .008, FERRO, 'flr'); } for (const u of [a, b]) { f.box(FT, u - .015, u + .015, y0 - .04, y0 + h + .1, d - .03, d, FERRO, 'ftlr'); f.box(FT, u - .012, u + .012, y0 + h - .03, y0 + h, 0, d, FERRO, 'ftblr'); f.box(FT, u - .012, u + .012, y0 + .06, y0 + .085, 0, d, FERRO, 'ftblr'); } };
  const moldura = (f, a, b, p, q, m = .15) => { for (const [u, v] of [[a - m, a], [b, b + m]]) f.box(BT, u, v, p - .05, q + m, 0, .045, CAL, 'ftblr'); f.box(BT, a, b, q, q + m, 0, .045, CAL, 'fb'); };
  const janela = (f, a, b, p, q, it, d0, tapa) => {
    moldura(f, a, b, p, q); f.box(BT, a - .3, b + .3, q + .3, q + .37, 0, .1, CAL, 'ftblr'); f.box(BT, a - .36, b + .36, q + .37, q + .45, 0, .17, CAL, 'ftblr'); f.box(FT, a - .2, b + .2, p - .09, p, 0, .14, C.pedra, 'ftblr'); f.cut(DT, 'winM', a, b, p, q, .03, ESC); guarda(f, a, b, p);
    grd(f, a - .12, b + .12, p, .92, .24); if (!it) return; const u1 = lerp(a, b, tapa), R = w.A.r[it], G = f.g(DT), n = 6, P = i => { const t = i / n; return [q + .04 - t * (q - p - .02), .07 + d0 * Math.sin(t * Math.PI * .62)]; };   // o estore cai por fora da grade
    for (let i = 0; i < n; i++) { const [h0, e0] = P(i), [h1, e1] = P(i + 1), va = lerp(R[3], R[1], i / n), vb = lerp(R[3], R[1], (i + 1) / n), X = (u, h, e) => [f.x(u, e), h, f.z(u, e)], m = (e1 - e0) / (h0 - h1), nn = [f.nx, m, f.nz]; G.quad(X(a - .02, h1, e1), X(u1, h1, e1), X(u1, h0, e0), X(a - .02, h0, e0), W1, { uv: [R[0], vb] }, { uv: [R[2], vb] }, { uv: [R[2], va] }, { uv: [R[0], va] }, nn); G.quad(X(u1, h1, e1 - .012), X(a - .02, h1, e1 - .012), X(a - .02, h0, e0 - .012), X(u1, h0, e0 - .012), [.6, .6, .6], { uv: [R[2], vb] }, { uv: [R[0], vb] }, { uv: [R[0], va] }, { uv: [R[2], va] }, nn.map(v => -v)); }
  };
  janela(F, 1.3, 2.42, y1 - .12, y2 - .12, 'panoR', .3, .92); janela(F, 5.2, 6.5, y1, y2, 'cana', .3, .88);
  // friso corrido, cimalha e águas-furtadas
  const f1 = y2 + .72, fa = E - 1.28; for (const [f, l] of [[F, L], [S, S.L]]) { f.box(BT, 0, l, f1, f1 + .07, 0, .06, CAL, 'ftblr'); f.box(BT, 0, l, f1 + .07, f1 + .2, 0, .11, CAL, 'ftblr'); f.box(BT, 0, l, E - .36, E - .24, 0, .07, CAL, 'ftblr'); f.box(BT, 0, l, E - .24, E - .03, 0, .2, CAL, 'ftblr'); }
  const furtada = (f, a, b) => { moldura(f, a, b, fa, fa + .62, .1); f.box(BT, a - .1, b + .1, fa - .08, fa, 0, .07, CAL, 'ftblr'); f.cut(DT, 'winM', a, b, fa, fa + .62, .03, ESC); arco(w, f, a, b, fa + .62, CAL, .044, .4); f.box(FT, a, b, fa + .16, fa + .18, .06, .08, FERRO, 'ftb'); for (let i = 1; i < 7; i++) { const u = lerp(a, b, i / 7); f.box(FT, u - .007, u + .007, fa, fa + .3, .06, .075, FERRO, 'flr'); } };
  furtada(F, 1.55, 2.2); furtada(F, 5.45, 6.4);
  // reboco caído, como na fotografia
  const falha = (f, u, y, a, b, s) => { const G = f.g(DT), n = 9, P = i => { const t = i / n * Math.PI * 2, k = .72 + .28 * Math.sin(i * s + s * 3) + .12 * Math.cos(i * 2.7); return [f.x(u + Math.cos(t) * a * k, .012), y + Math.sin(t) * b * k, f.z(u + Math.cos(t) * a * k, .012)]; }, m = [f.x(u, .012), y, f.z(u, .012)]; for (let i = 0; i < n; i++) G.tri(m, P(i), P((i + 1) % n), REBOCO, w.pb, w.pb, w.pb, [f.nx, 0, f.nz]); };
  falha(F, 9.45, y1 + .55, .3, .42, 2.1); falha(F, 8.8, y1 + .02, .22, .17, 1.3); falha(F, 9.7, y1 - .22, .16, .2, 3.4); falha(F, 3.65, y1 - .3, .5, .1, 2.6); falha(F, 4.4, y1 - .24, .22, .08, 1.7);
  F.box(FT, 9.0, 9.14, y1 + .85, y1 + 1.15, .02, .14, FERRO, 'ftblr'); F.lines([9.07, y1 + .85, .06], [9.07, B0 + 3.35, .05]); for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) { const a = lerp(.05, L - .05, i / 10), b = lerp(.05, L - .05, (i + 1) / 10), y = q => B0 + 3.36 + k * .045 - .05 * Math.sin(q * 1.35 + k) ** 2; F.lines([a, y(a), .06], [b, y(b), .06]); }
  // lado da Rua Direita
  { const l = S.L, y = S.gy(l * .72) + .03; janela(S, l * .3 - .5, l * .3 + .5, y1, y2, null); janela(S, l * .72 - .5, l * .72 + .5, y1, y2, null); furtada(S, l * .3 - .35, l * .3 + .35); furtada(S, l * .72 - .35, l * .72 + .35); S.box(DT, l * .72 - .62, l * .72 + .62, y - .2, y + 2.32, 0, .03, CAL, 'ftlr'); S.cut(DT, 'door2', l * .72 - .5, l * .72 + .5, y, y + 2.2, .036, rgb(0x1f4a33)); S.box(FT, l * .72 - .6, l * .72 + .6, y - .2, y + .02, 0, .16, C.pedra, 'ftlr'); }
  // lanterna no sítio certo, em vez da que calhasse
  guarda(F, 0, L, B0 + 3.3); { const x = F.x(7.75, .02), z = F.z(7.75, .02); w.lamps.push([x, w.H(x, z), z, Math.atan2(F.nx, F.nz), 2, y1 + .8]); }
}
