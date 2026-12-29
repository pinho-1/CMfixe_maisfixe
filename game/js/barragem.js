// Barragem do Caia: o paredão com a estrada por cima, a ponte do descarregador, a central, a casa da válvula, o miradouro e a ilha.
import { rgb, clamp, lerp, hash, TAU } from './util.js';
import { Fac } from './houses.js';
import { letras } from './letras.js';
import { C as CA, AG, P, so, terra, YC, MEIO, ES, LG, S1, VA, VB, UX, UZ, rampa, tapete, pisoC, POCO } from './caia.js';
import { sunset } from './sunset.js';

let w, BT, DT; const ROT = Math.atan2(-UZ, UX), BET = rgb(0xaba493), BETC = rgb(0xbcb5a4), BETE = rgb(0x857f71), ESC = rgb(0x4a463e), LIQ = rgb(0xb89a63), FERRO = rgb(0x4c4a47), BR = rgb(0xf2efe6), TELHA = rgb(0xb8664a), VERDE = rgb(0x5f7f5a), GALV = rgb(0x9ba2a2);
const at = (s, o) => { const [x, z] = P(s, o); return [x, z]; };
// caixa com o comprimento ao longo do paredão
export const cx = (s, o, y, ls, h, lo, col, k = 14, op = {}) => { const [x, z] = P(s, o); w.wbox(x, y, z, ls, h, lo, ROT, col, k, { seed: hash(s, o), ...op }); };
const Q = (g, a, b, c, d, col, k, n, uv) => { const e = i => ({ aF: [uv[i][0], uv[i][1], 0, k], aB: [0, 0, 0, .4] }); g.quad(a, b, c, d, col, e(0), e(1), e(2), e(3), n); };
const V = (s, o, y) => { const [x, z] = P(s, o); return [x, y, z]; };
const borda = (s0, s1, o, top, th, bot) => { const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 12)); for (let i = 0; i < n; i++) { const e = w.addEdge(...P(lerp(s0, s1, i / n), o), ...P(lerp(s0, s1, (i + 1) / n), o), top, th); if (e && bot !== undefined) e.bot = bot; } };
const muroO = (s, o0, o1, top, th, bot) => { const e = w.addEdge(...P(s, o0), ...P(s, o1), top, th); if (e && bot !== undefined) e.bot = bot; };
export const facS = (s0, o0, s1, o1) => new Fac(w, P(s0, o0), P(s1, o1));

export function barragem(W) {
  w = W; ({ BT, DT } = w); coroamento(); taludes(); contrafortes(); descarregador(); jusante(); miradouro(); ilha(); sunset(w);
}

// ---------- estrada, passeios, guardas e candeeiros
function coroamento() {
  const PED = rgb(0x9f998c), TAR = rgb(0x827f7b), LAJ = rgb(0xb2aca0), SL = 24;
  for (let s = 0; s < LG; s += SL) {
    const a = s, b = Math.min(LG, s + SL), bet = (a + b) / 2 > S1; tapete([P(a, -ES), P(b, -ES), P(b, ES), P(a, ES)], 0, bet ? LAJ : TAR, .02, p => { const [s, o] = so(...p); return { aA: [o, s, ES + .06, 1], aK: 0 }; });
    for (const d of [-1, 1]) tapete([P(a, d * ES), P(b, d * ES), P(b, d * MEIO), P(a, d * MEIO)], 26, PED, .17, p => { const [s, o] = so(...p); return { aA: [s, o, 99, 0], aK: 26 }; });
  }
  for (let s = S1 + 4; s < LG; s += 5) tapete([P(s - .02, -ES), P(s + .02, -ES), P(s + .02, ES), P(s - .02, ES)], 0, rgb(0x4b4740), .035, () => ({ aA: [0, 0, 9, 0], aK: 0 })); tapete([P(S1, -.02), P(LG, -.02), P(LG, .02), P(S1, .02)], 0, rgb(0x5b564e), .034, () => ({ aA: [0, 0, 9, 0], aK: 0 }));
  for (let s = 0; s < LG; s += 6) { const l = Math.min(6, LG - s), m = s + l / 2; for (const d of [-1, 1]) { cx(m, d * (ES + .08), YC - .1, l - .02, .29, .16, BETC); if (hash(s, d) < .6) cx(m + hash(s) * 2 - 1, d * (ES - .06), YC + .03, 1.2 + hash(d, s) * 2.4, .012, .10, rgb(0x5b6338)); } }
  // guarda: muro baixo, pilaretes de 2,3 em 2,3 m e corrimão largo com líquen
  const guarda = (s0, s1, d) => { const o = d * (MEIO - .19), y = YC + .17; for (let s = s0; s < s1; s += 6.9) { const l = Math.min(6.9, s1 - s), m = s + l / 2, h = hash(s * .7, d), c = BET.map((v, i) => lerp(v, LIQ[i], .25 + .5 * h)); cx(m, o, y - .3, l, .62, .2, BET, 15); cx(m, o, y + .86, l - .015, .13, .34, c, 15); for (let k = 0; k < 3 && s + k * 2.3 < s1; k++) cx(s + .15 + k * 2.3, o, y + .32, .2, .54, .2, BETC, 15); } borda(s0, s1, o, y + 1, .16); };
  guarda(0, LG, -1); guarda(S1 - 1, LG, 1); for (let s = 3; s < S1 - 3; s += 5) { cx(s, MEIO - .15, YC + .1, .2, .62, .2, BETC, 15); w.addEdge(...P(s - .1, MEIO - .15), ...P(s + .1, MEIO - .15), YC + .75, .1); }
  // beira da laje, por baixo da guarda
  for (const d of [-1, 1]) for (let s = d < 0 ? 0 : S1; s < LG; s += 12) { const b = Math.min(LG, s + 12), o = d * MEIO, i = d * 4.5; Q(BT.at(...P(s, o)), V(s, o, YC - .45), V(b, o, YC - .45), V(b, o, YC + .18), V(s, o, YC + .18), BETC, 15, [UZ * d, 0, -UX * d], [[s, 0], [b, 0], [b, .63], [s, .63]]); Q(BT.at(...P(s, o)), V(s, o, YC - .45), V(b, o, YC - .45), V(b, i, YC - .95), V(s, i, YC - .95), BETE, 14, [0, -1, 0], [[s, 0], [b, 0], [b, 1], [s, 1]]); }
  // candeeiros de braço curvo, alternados, de 50 em 50 m
  for (let s = 22, i = 0; s < LG; s += 25, i++) { const d = i % 2 ? 1 : -1, [x, z] = P(s, d * 4.75); w.lamps.push([x, YC + .15, z, Math.atan2(-d * UZ, d * UX), 0]); w.addEdge(x - .06, z, x + .06, z, YC + 8, .1); }
  // tampas de ferro por cima do descarregador
  for (const s of [VA + 3.4, VA + 10, VB - 10, VB - 3.4]) for (const o of [-1.7, 1.7]) { const Z = [P(s - .75, o - .55), P(s + .75, o - .55), P(s + .75, o + .55), P(s - .75, o + .55)]; tapete(Z, 0, rgb(0x5d5148), .036, () => ({ aA: [0, 0, 9, 0], aK: 0 })); }
  // fim de Campo Maior num candeeiro; concelho de Elvas na outra ponta
  placa(474, 4.95, 'CAMPO MAIOR', YC + 2.3, 1.3, 1, 1); placa(LG - 6, 4.95, 'ELVAS', YC + 1.9, 1.1, 1, 0); placa(8, -4.95, 'CAMPO MAIOR', YC + 1.9, 1.3, -1, 0);
  { const [s, o] = [LG - 16, 4.9]; cx(s, o, YC + .1, .08, 1.9, .08, GALV); cx(s, o, YC + 1, .06, 1, 1.4, rgb(0x2d5f8a)); }
}
// placa de localidade ao alto, virada para quem vem: dir 1 para quem vem de sudoeste
function placa(s, o, t, y, L, dir, fim) { const f = dir > 0 ? facS(s, o + L / 2, s, o - L / 2) : facS(s, o - L / 2, s, o + L / 2), h = .36; (dir > 0 ? facS(s, o - L / 2, s, o + L / 2) : facS(s, o + L / 2, s, o - L / 2)).box(BT, 0, L, y, y + h, -.02, .075, GALV, 'ftblr'); f.box(BT, 0, L, y, y + h, -.02, .02, BR, 'ftblr'); for (const [a, b, p, q] of [[.02, L - .02, y + .02, y + .04], [.02, L - .02, y + h - .04, y + h - .02], [.02, .04, y + .02, y + h - .02], [L - .04, L - .02, y + .02, y + h - .02]]) f.box(BT, a, b, p, q, .02, .024, rgb(0x26282a), 'f'); letras(BT, f, t, .1, L - .1, y + .11, .14, .026, rgb(0x26282a), .16); if (fim) { const g = f.g(BT), pb = w.pb, p = (u, v) => [f.x(u, .032), y + v, f.z(u, .032)]; g.quad(p(.03, .04), p(.1, .04), p(L - .03, h - .04), p(L - .1, h - .04), rgb(0xc0342c), pb); } cx(s, o - .3, YC, .06, y - YC, .06, GALV); cx(s, o + .3, YC, .06, y - YC, .06, GALV); }

// ---------- troço de terra: enrocamento do lado da água, erva seca do outro
function taludes() {
  const T = 26, ERV = rgb(0x9b9058), PED = rgb(0x9a917f); for (let s = -14; s < S1; s += 14) { const a = s, b = Math.min(S1, s + 14), g = w.CT.at(...P(a, 9)), e = (s, o) => ({ aA: [s, o, 99, 0], aK: 2 }), y1 = YC - T / 2.1; g.quad(V(a, MEIO, YC + .02), V(b, MEIO, YC + .02), V(b, MEIO + T, y1), V(a, MEIO + T, y1), ERV, e(9, 0), e(9, 0), e(9, T), e(9, T), [UZ * .43, .9, -UX * .43]);
    for (const [p, q, k, c] of [[0, 9, 8, PED], [9, T, 8, PED.map(v => v * .72)]]) Q(BT.at(...P(a, -9)), V(a, -MEIO - p, YC + .05 - p / 2.1), V(b, -MEIO - p, YC + .05 - p / 2.1), V(b, -MEIO - q, YC + .05 - q / 2.1), V(a, -MEIO - q, YC + .05 - q / 2.1), c, k, [-UZ * .43, .9, UX * .43], [[a, p], [b, p], [b, q], [a, q]]); }
  // pedras soltas junto à água
  for (let i = 0; i < 260; i++) { const s = 2 + hash(i, 1) * (S1 - 4), p = 3.6 + hash(i, 2) * 4, [x, z] = P(s, -MEIO - p), r = .22 + hash(i, 3) * .5; BT.at(x, z).lathe(x, YC - p / 2.1 - r * .3, z, [[r, 0], [r * .8, r * .55], [0, r * .8]], 5, PED.map(v => v * (.8 + hash(i, 4) * .4)), { aF: [0, 0, 0, 8], aB: [0, 0, 0, hash(i)] }, false, i); }
  for (let i = 0; i < 150; i++) { const s = 4 + hash(i, 11) * (S1 - 10), o = MEIO + 3 + hash(i, 12) * 30; w.mata.poe(...P(s, o), hash(i, 13) < .5 ? 22 : 20, .35 + hash(i, 14) * .6); }
  // muro-ala onde acaba a terra e começa o betão
  const g = BT.at(...P(S1, 0)); for (const d of [-1, 1]) for (const f of [0, 1]) { const s = S1 + f * 1.3, n = f ? 1 : -1; Q(g, V(s, 0, YC - .3), V(s, d * (MEIO + .4), YC - .3), V(s, d * (MEIO + .4 + 48), YC - .3 - 48 / 2.1 + .0), V(s, 0, YC - .3 - 48 / 2.1), BET, 15, [UX * n, 0, UZ * n], [[0, 24], [6, 24], [54, 1], [0, 1]]); }
  for (const d of [-1, 1]) Q(g, V(S1, d * (MEIO + .4), YC - .3), V(S1 + 1.3, d * (MEIO + .4), YC - .3), V(S1 + 1.3, d * (MEIO + 48.4), YC - .3 - 48 / 2.1), V(S1, d * (MEIO + 48.4), YC - .3 - 48 / 2.1), BETC, 15, [UZ * d * .4, .9, -UX * d * .4], [[0, 0], [1.3, 0], [1.3, 48], [0, 48]]); for (let k = 0; k < 6; k++) muroO(S1 + .65, MEIO + k * 8, MEIO + k * 8 + 8, YC - k * 8 / 2.1, .65);
}

// ---------- troço de betão: contrafortes de 12 em 12 m
const pe = s => { let y = 1e9; for (const o of [18, 30, 44]) y = Math.min(y, terra(...P(s, o))); return y; };
function contrafortes() {
  const N = 44, PASSO = (LG - S1 - 1.3) / N, IN = .45, OU = .74, y0 = YC - .9;
  for (let i = 0; i < N; i++) {
    const a = S1 + 1.3 + i * PASSO, b = a + PASSO, m = (a + b) / 2, no = m > VA - 1 && m < VB + 1, g = BT.at(...P(m, -5)), g2 = BT.at(...P(m, 14)), c = BET.map(v => v * (.92 + hash(i, 3) * .12)), fu = Math.min(-9, terra(...P(m, -20)) - 1), H = y0 - fu;
    if (!no) { // cabeça do contraforte: parede direita em cima e face inclinada, em três planos, até ao fundo
      Q(g, V(a, -4.6, -1.3), V(b, -4.6, -1.3), V(b, -4.6, YC - .4), V(a, -4.6, YC - .4), c, 0, [-UZ, 0, UX], [[a, 0], [b, 0], [b, 1.3], [a, 1.3]]);
      const yb = -26, d = (-1.3 - yb) * IN, j = .16, r = 1.5; for (const [s0, o0, s1, o1] of [[a + j, 0, a + r, .9], [a + r, .9, b - r, .9], [b - r, .9, b - j, 0]]) Q(g, V(s0, -4.6 - o0, -1.3), V(s1, -4.6 - o1, -1.3), V(s1, -4.6 - o1 - d, yb), V(s0, -4.6 - o0 - d, yb), c, 0, [-UZ * .9, .4, UX * .9], [[s0, 20], [s1, 20], [s1, 0], [s0, 0]]);
      Q(g, V(a, -4.6, -1.3), V(b, -4.6, -1.3), V(b, -5.5, -1.3), V(a, -5.5, -1.3), BETC, 14, [0, 1, 0], [[a, 0], [b, 0], [b, 1], [a, 1]]); }
    // alma do lado de jusante e o vão escuro ao lado
    const t = pe(m) - 1.2; if (t > YC - 1.6) continue; const e = no ? 1.2 : 1.9, D = (y0 - t) * OU, oT = 4.4, oB = oT + D; if (!no) { const f = V; Q(g2, f(a, 1.6, t), f(b, 1.6, t), f(b, 1.6, y0), f(a, 1.6, y0), ESC.map(v => v * .55), 14, [UZ, 0, -UX], [[a, 0], [b, 0], [b, 20], [a, 20]]);
      for (const n of [-1, 1]) Q(g2, f(m + n * e, 1.6, t), f(m + n * e, oB, t), f(m + n * e, oT, y0), f(m + n * e, 1.6, y0), BETE, 0, [UX * n, 0, UZ * n], [[0, 0], [D, 0], [oT, y0 - t], [0, y0 - t]]);
      Q(g2, f(m - e, oB, t), f(m + e, oB, t), f(m + e, oT, y0), f(m - e, oT, y0), c, 0, [UZ * .8, .6, -UX * .8], [[0, 0], [e * 2, 0], [e * 2, y0 - t], [0, y0 - t]]);
      for (let k = 0; k < 4; k++) { const p = lerp(1.6, oB, k / 4), q = lerp(1.6, oB, (k + 1) / 4), top = Math.min(y0, y0 - (Math.max(p, oT) - oT) / OU); for (const n of [-1, 1]) muroO(m + n * e, p, q, top, .1); } const [p, q] = [P(m - e, oB), P(m + e, oB)]; w.addEdge(...p, ...q, t + 4, .2); borda(a, b, 1.6, y0, .3);
      cx(m, 3.6, YC - 1.05, e * 2 + .5, .62, 2.4, BET, 0); } }
  borda(S1, VA, -5.6, -1.25, .5); borda(VB, LG, -5.6, -1.25, .5);
}

// ---------- descarregador: dois vãos com comportas, rampa e bacia entre muros
function descarregador() {
  const M = (VA + VB) / 2, g = BT.at(...P(M, 12)), COMP = rgb(0x6d6a63), AM = rgb(0x8a8272); for (const [s, e] of [[VA, 1.5], [M, 1.7], [VB, 1.5]]) {
    // pilares da ponte, com o nariz redondo do lado da água, e muros da rampa
    cx(s, -2.2, -30, e, 30 + YC - .85, 11, BET, 0); { const [x, z] = P(s, -7.7); BT.at(x, z).lathe(x, -30, z, [[e / 2, 0], [e / 2, 29.2], [0, 29.2]], 10, BET, { aF: [0, 0, 0, 14], aB: [0, 0, 0, .4] }); } if (s === M) { cx(s, 5.2, rampa(6) - 4, e, 9, 3.8, BET, 0); continue; }
    for (let o = 3; o < 34; o += 3.1) { const a = rampa(o) + 3.4, b = rampa(o + 3.1) + 3.4, d = s === VA ? -1 : 1; for (const f of [-1, 1]) Q(g, V(s + f * e / 2, o, a - 9), V(s + f * e / 2, o + 3.1, b - 9), V(s + f * e / 2, o + 3.1, b), V(s + f * e / 2, o, a), f === d ? BETE : BET, 0, [UX * f, 0, UZ * f], [[o, 0], [o + 3, 0], [o + 3, 9], [o, 9]]); Q(g, V(s - e / 2, o, a), V(s + e / 2, o, a), V(s + e / 2, o + 3.1, b), V(s - e / 2, o + 3.1, b), BETC, 14, [UZ * .6, .8, -UX * .6], [[0, 0], [1, 0], [1, 3], [0, 3]]); muroO(s, o, o + 3.1, a, e / 2); } }
  // soleira e rampa, com o escorrido escuro da água ao meio de cada vão
  for (let i = 0; i < 24; i++) { const a = -4 + i * 1.7, b = a + 1.7, ya = rampa(a), yb = rampa(b); for (const [p, q] of [[VA + .7, M - .8], [M + .8, VB - .7]]) for (let k = 0; k < 6; k++) { const s0 = lerp(p, q, k / 6), s1 = lerp(p, q, (k + 1) / 6); Q(g, V(s0, a, ya), V(s1, a, ya), V(s1, b, yb), V(s0, b, yb), AM.map(v => v * (.62 + .34 * hash(k, p))), 0, [UZ * .7, .7, -UX * .7], [[s0, -a], [s1, -a], [s1, -b], [s0, -b]]); } if (a > 6) Q(g, V(M - .8, a, ya), V(M + .8, a, ya), V(M + .8, b, yb), V(M - .8, b, yb), AM, 0, [0, 1, 0], [[0, a], [1.6, a], [1.6, b], [0, b]]); }
  for (const [p, q] of [[VA + .75, M - .85], [M + .85, VB - .75]]) { // comportas de segmento: chapa curva com nervuras
    const n = 7, R = 9.4, c = P((p + q) / 2, 0), gd = BT.at(...c), A = i => lerp(-.42, .40, i / n), O = i => 3.2 - Math.cos(A(i)) * R, Y = i => -4.9 + Math.sin(A(i)) * R; for (let i = 0; i < n; i++) Q(gd, V(p, O(i), Y(i)), V(q, O(i), Y(i)), V(q, O(i + 1), Y(i + 1)), V(p, O(i + 1), Y(i + 1)), COMP.map(v => v * (.9 + .05 * (i % 2))), 2, [-UZ, 0, UX], [[p, i], [q, i], [q, i + 1], [p, i + 1]]);
    for (let k = 0; k <= 5; k++) for (let i = 0; i < n; i++) { const s = lerp(p + .2, q - .2, k / 5); cx(s, O(i) + .28, Y(i), .16, Y(i + 1) - Y(i), .5, FERRO, 14); } borda(p, q, -5.9, -.6, .4); }
  { const PS = (LG - S1 - 1.3) / 44; let a = 1e9, b = -1e9; for (let i = 0; i < 44; i++) { const p = S1 + 1.3 + i * PS, m = p + PS / 2; if (m > VA - 1 && m < VB + 1) { a = Math.min(a, p); b = Math.max(b, p + PS); } } for (const [p, q] of [[a, VA - .7], [VB + .7, b]]) if (q - p > .2) { cx((p + q) / 2, -1.6, -50, q - p, 50 + YC - .5, 6.4, BET, 0); borda(p, q, 1.6, YC - .6, .3); } }
  // laje do tabuleiro por baixo e viga
  cx(M, 0, YC - .85, VB - VA, .4, MEIO * 2 - .3, BETE, 14); for (const o of [-4.2, 4.2]) cx(M, o, YC - 1.35, VB - VA, .9, .5, BET, 0);
  // bacia: muros dos dois lados e soleira ao fundo
  for (const [s, d] of [[661.6, -1], [714, 1]]) { const y1 = -38.8, o0 = 33, o1 = 118; cx(s, (o0 + o1) / 2, -49, 1, 49 + y1, o1 - o0, BET, 0); cx(s, (o0 + o1) / 2, y1, 1.3, .16, o1 - o0, BETC, 14); muroO(s, o0, o1, y1, .5); const W = 32, Y = (o, k) => lerp(y1 - .05, terra(...P(s + d * W, o)) + .05, k), G = w.CT.at(...P(s, 70)), e = () => ({ aA: [9, 0, 99, 0], aK: 2 }), C1 = rgb(0x948757);
    for (let o = 10; o < 136; o += 6) for (let k = 0; k < 5; k++) { const a = k / 5, b = (k + 1) / 5, p = (o, k) => V(s + d * (.4 + (W - .4) * k), o, Y(o, k)); G.quad(p(o, a), p(o, b), p(o + 6, b), p(o + 6, a), C1.map(v => v * (.9 + .2 * hash(o, k))), e(), e(), e(), e(), [0, 1, 0]); } pisoC([[s + d * .5, 10], [s + d * W, 10], [s + d * W, 136], [s + d * .5, 136]].map(q => P(...q)), (x, z) => { const [S, o] = so(x, z); return Y(o, clamp((Math.abs(S - s) - .4) / (W - .4), 0, 1)) + .06; }); }
  cx(702, 35, -48, 24, 48 - 39.6, 1.2, BET, 0); borda(691, 713, 35, -39.6, .6); cx(690, 78, -48, 46, 48 - 44.4, 1.4, BETE, 15);
}

// ---------- o que está a jusante, em baixo
const corpo = (s0, s1, o0, o1, h, c, tc, op = {}) => { // casa de duas águas ao longo do paredão, com janelas e portas
  const q = [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(p => P(...p)), y = op.y ?? Math.max(...q.map(p => w.T0(...p))) + .1, y1 = y + h, m = (o0 + o1) / 2, sobe = op.sobe ?? (o1 - o0) * .2, bal = .35, g = BT.at(...q[0]);
  const F = [facS(s0, o0, s1, o0), facS(s1, o0, s1, o1), facS(s1, o1, s0, o1), facS(s0, o1, s0, o0)].map(f => { const c0 = P((s0 + s1) / 2, m), d = (c0[0] - f.x(f.L / 2, 1)) ** 2 + (c0[1] - f.z(f.L / 2, 1)) ** 2 < (c0[0] - f.x(f.L / 2, -1)) ** 2 + (c0[1] - f.z(f.L / 2, -1)) ** 2; return d ? new Fac(w, f.q, f.p) : f; });
  F.forEach((f, i) => { f.wall(0, f.L, y - 7, y - 7, y1, y1, 0, c, op.k ?? 0, { gy: y, H: op.H, band: op.band }); if (i % 2) { const t = y1 + sobe; f.wall(0, f.L / 2, y1, y1, y1, t, 0, c, op.k ?? 0, { gy: y }); f.wall(f.L / 2, f.L, y1, y1, t, y1, 0, c, op.k ?? 0, { gy: y }); } w.addEdge(...f.p, ...f.q, y1 + .5, .05);
    const n = Math.round(f.L / (i % 2 ? 3.4 : 3)); if (op.jan !== 0) for (let j = 0; j < n; j++) { const u = f.L * (j + .5) / n; if (op.porta && i === op.porta[0] && j === op.porta[1]) { const W = op.porta[2] || 1.1, hp = op.porta[3] || 2.2; f.plain(DT, u - W / 2 - .06, u + W / 2 + .06, y - .1, y + hp + .06, .015, BR); f.plain(DT, u - W / 2, u + W / 2, y - .1, y + hp, .03, op.pc || VERDE); f.box(DT, u - .02, u + .02, y, y + hp, .03, .05, BR, 'flr'); } else if (h > 2.4) { f.plain(DT, u - .58, u + .58, y + 1, y + 2.06, .015, BR); f.plain(DT, u - .5, u + .5, y + 1.07, y + 2, .025, rgb(0x2f3a42)); f.box(DT, u - .02, u + .02, y + 1.07, y + 2, .025, .045, BR, 'flr'); } } });
  const a = s0 - bal, b = s1 + bal, l = Math.hypot(m - o0 + bal, sobe * (1 + bal / (m - o0))), yb = y1 - sobe * bal / (m - o0); for (const d of [-1, 1]) { const o = d < 0 ? o0 - bal : o1 + bal; Q(g, V(a, o, yb), V(b, o, yb), V(b, m, y1 + sobe), V(a, m, y1 + sobe), tc, op.tk ?? 5, [UZ * d * .4, .9, -UX * d * .4], [[a, 0], [b, 0], [b, l], [a, l]]); Q(g, V(a, o, yb - .1), V(b, o, yb - .1), V(b, o, yb), V(a, o, yb), tc.map(v => v * .7), 14, [UZ * d, 0, -UX * d], [[0, 0], [1, 0], [1, 1], [0, 1]]); } return y;
};
function jusante() {
  const TV = rgb(0x5d7a63), CIN = rgb(0xb9bcb8), AGV = rgb(0x4f6f55);
  // central: casa branca de telhado claro; casa dos quadros e casa comprida de telha verde
  const yc = corpo(527.5, 540, 33, 43.5, 5.6, BR, rgb(0xd2d3cc), { tk: 3, sobe: .9, porta: [2, 1, 3, 3.4], pc: rgb(0x5b7f9a), H: .5, band: rgb(0xa3a49f) }); corpo(498, 523, 23, 31.5, 3.6, BR, TV, { porta: [2, 3], H: .4, band: rgb(0xa3a49f) }); corpo(499.5, 506, 37, 45, 3.2, BR, TV, { porta: [2, 0, 1.4] }); corpo(612, 646.5, 37, 45, 3.8, BR, TV, { porta: [2, 4, 2.6, 2.8], pc: rgb(0x4d5a52) });
  // letreiro na central e tubos que saem do paredão
  { const [x, z] = P(533, 40), y = yc; for (const [s0, o0, s1, o1, r, h] of [[549, 14, 549, 24, .55, 1.4], [534, 14, 534, 33, .6, 1.5]]) tubo(s0, o0, s1, o1, y + h, r, CIN); }
  // tanque retangular, com muros e água, e o depósito redondo
  { const s0 = 542, s1 = 557, o0 = 21.5, o1 = 40, y = yc + 1.1; for (const [a, b, c, d] of [[s0, s1, o0, o0 + .35], [s0, s1, o1 - .35, o1], [s0, s0 + .35, o0, o1], [s1 - .35, s1, o0, o1]]) { cx((a + b) / 2, (c + d) / 2, y - 3, b - a, 3, d - c, BETC, 0); } for (const o of [o0, o1]) borda(s0, s1, o, y, .2); for (const s of [s0, s1]) muroO(s, o0, o1, y, .2); CA.rib([[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(q => P(...q)), y - .45, 3); }
  { const [x, z] = P(528, 78), y = w.T0(x, z); BT.at(x, z).lathe(x, y - 2, z, [[6, 0], [6, 5.4], [5.7, 5.4]], 28, BETC, { aF: [3, 2, 0, 15], aB: [0, 0, 0, .3] }); const c = Array.from({ length: 24 }, (_, i) => [x + Math.cos(i / 24 * TAU) * 5.8, z + Math.sin(i / 24 * TAU) * 5.8]); CA.rib(c, y + 3.1, 3); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; w.addEdge(x + Math.cos(b) * 6, z + Math.sin(b) * 6, x + Math.cos(a) * 6, z + Math.sin(a) * 6, y + 3.4, .1); } }
  // canal de rega em betão, a contornar a encosta para nascente
  { const pts = [[539, 42], [541, 50], [547, 60], [556, 72], [560, 90], [556, 112], [545, 132], [524, 150], [498, 160], [460, 168], [420, 176], [370, 188]]; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [P(...pts[i]), P(...pts[i + 1])], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 8), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let k = 0; k < n; k++) { const m = (k + .5) / n, x = lerp(a[0], b[0], m), z = lerp(a[1], b[1], m), y = w.T0(x, z), r = -Math.atan2(uz, ux), l = L / n + .4; for (const d of [-1, 1]) w.wbox(x - uz * d * 1.25, y - .8, z + ux * d * 1.25, l, 1.5, .22, r, BETC, 0); tapete([[x - ux * l / 2 - uz * 1.15, z - uz * l / 2 + ux * 1.15], [x + ux * l / 2 - uz * 1.15, z + uz * l / 2 + ux * 1.15], [x + ux * l / 2 + uz * 1.15, z + uz * l / 2 - ux * 1.15], [x - ux * l / 2 + uz * 1.15, z - uz * l / 2 - ux * 1.15]], 0, rgb(0x3e4f45), .2, () => ({ aA: [0, 0, 9, 0], aK: 0 })); } for (const d of [-1, 1]) w.addEdge(a[0] - uz * d * 1.25, a[1] + ux * d * 1.25, b[0] - uz * d * 1.25, b[1] + ux * d * 1.25, Math.max(w.T0(...a), w.T0(...b)) + .7, .11); } }
  // casa da válvula: cubo de betão com laje, tubo grosso e escada verde encostada ao paredão
  { const y = Math.max(w.T0(...P(700, 40)), -44) + .2, s = 700, o = 44; cx(s, o, y - 3, 6.4, 9.2, 5.4, BET, 0); cx(s, o, y + 6.2, 7.2, .3, 6.2, BETC, 14); for (const [a, b] of [[-3.2, 0], [3.2, 0]]) muroO(s + a, o - 2.7, o + 2.7, y + 6, .1); borda(s - 3.2, s + 3.2, o - 2.7, y + 6, .1); borda(s - 3.2, s + 3.2, o + 2.7, y + 6, .1); const f = facS(s - 3.2, o + 2.72, s + 3.2, o + 2.72), g = Math.abs(so(f.x(1, 1), f.z(1, 1))[1]) > o + 2.72 ? f : new Fac(w, f.q, f.p); g.plain(DT, 2.2, 4.2, y, y + 2.6, .03, rgb(0x7a8a90)); for (const u of [.9, 5]) g.plain(DT, u, u + .8, y + 3.6, y + 4.6, .03, rgb(0x2d3438)); tubo(700, 26, 700, 42, y + 1.6, .95, CIN); tubo(700, 46, 700, 56, y + .9, .8, CIN);
    let S = 706, yy = YC - 1.2, d = 1; for (let k = 0; yy > y + 1 && k < 14; k++) { const a = S, b = S + d * 4.6, oo = 5.5 + (YC - yy) * .74 + .9; escada(a, b, oo, yy, yy - 3.2, VERDE); yy -= 3.2; S = b; d = -d; } }
  // vedação e postes de iluminação da zona de serviço
  for (const [s, o] of [[510, 34], [545, 46], [585, 60], [630, 50], [470, 48]]) { const [x, z] = P(s, o); w.lamps.push([x, w.T0(x, z), z, ROT, 0]); }
}
const tubo = (s0, o0, s1, o1, y, r, c) => { const n = 12, a = P(s0, o0), b = P(s1, o1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, g = BT.at(...a), e = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .4] }, p = (q, i) => { const t = i / n * TAU; return [q[0] - uz * Math.cos(t) * r, y + Math.sin(t) * r, q[1] + ux * Math.cos(t) * r]; }; for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU; g.quad(p(a, i), p(b, i), p(b, i + 1), p(a, i + 1), c, e, e, e, e, [-uz * Math.cos(t), Math.sin(t), ux * Math.cos(t)]); } for (let k = 1; k < L / 4; k++) { const x = a[0] + ux * k * 4, z = a[1] + uz * k * 4; w.wbox(x, y - r - 3, z, .5, 3 + r * .6, r * 1.6, -Math.atan2(uz, ux), BETC, 14); } const e2 = w.addEdge(...a, ...b, y + r, r); };
const escada = (s0, s1, o, y0, y1, c) => { const n = 14; for (let i = 0; i < n; i++) cx(lerp(s0, s1, (i + .5) / n), o, lerp(y0, y1, (i + 1) / n), Math.abs(s1 - s0) / n + .06, .05, .8, c); for (const d of [-.4, .4]) { const a = V(s0, o + d, y0), b = V(s1, o + d, y1), g = DT.at(a[0], a[2]); for (const [h, t] of [[0, .16], [1, .05]]) g.quad([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], [b[0], b[1] + h - t, b[2]], [a[0], a[1] + h - t, a[2]], c, w.pb); for (let k = 0; k < 5; k++) { const t = k / 4; cx(lerp(s0, s1, t), o + d, lerp(y0, y1, t), .04, 1, .04, c); } } cx(s1 + Math.sign(s1 - s0) * .5, o + .4, y1 - .05, 1.2, .06, 1.8, c); };

// ---------- ponta nordeste: monumento, miradouro e fachada da associação
function miradouro() {
  const y = 1.1, LAJ = rgb(0xb3ab9b), M = [[-33, -9.2], [-6, -9.2], [-6, -17], [-12, -20], [-33, -20]], Z = M.map(q => P(...q)); { const g = w.CT.at(...Z[0]), T = w.ear(Z), e = p => { const [s, o] = so(...p); return { aA: [s / 2.2, o / 2.2, 99, 0], aK: 20 }; }; for (const t of T) { const q = t.map(i => Z[i]); g.tri(...q.map(p => [p[0], y, p[1]]), LAJ, e(q[0]), e(q[1]), e(q[2]), [0, 1, 0]); } pisoC(Z, y); }
  M.forEach((a, i) => { const b = M[(i + 1) % M.length], p = P(...a), q = P(...b); w.wallRun(...p, ...q, y, .3, BET, 15, { lvl: 0, livre: 1 }); if (i) { w.wallRun(...p, ...q, y + .48, .34, BETC, 0, { lvl: 0 }); } });
  // degraus do lado da estrada, ao pé da coluna
  { const n = 5, l = .34, s0 = -11.4, s1 = -8, o0 = -9.05, yb = w.T0(...P(-9.7, -7)) + .05, d = (y - yb) / (n + 1); for (let k = 0; k < n; k++) cx((s0 + s1) / 2, o0 + l * (k + .5), yb - .4, s1 - s0, .4 + d * (n - k), l + .01, BETC, 0); pisoC([P(s0, o0), P(s1, o0), P(s1, o0 + l * n), P(s0, o0 + l * n)], (x, z) => yb + d * (n - clamp(Math.floor((so(x, z)[1] - o0) / l), 0, n - 1))); }
  // erva nas juntas das lajes
  for (let i = 0; i < 90; i++) { const s = -32.5 + Math.floor(hash(i, 1) * 29) * .88, o = -9.6 - hash(i, 2) * 9.8; if (!w.inPoly(...P(s, o), Z)) continue; cx(s, o, y + .002, .05, .025 + hash(i) * .03, .3 + hash(i, 5) * .5, rgb(0x7c7d45), 9); }
  // monumento: bloco ao alto com o nome gravado, sobre um degrau; ao lado a coluna redonda
  { const s = -19, o = -12.4; cx(s, o, y, 7.6, .18, 1.9, BETC, 0); cx(s, o, y + .18, 6.8, 2.1, .55, BET, 0); cx(s - 3.9, o + .1, y + .18, 1, 3.3, 1, BET, 0); muroO(s - 3.4, o - .3, o + .3, y + 2.2, .3); borda(s - 4.3, s + 3.4, o, y + 2.2, .32); let f = facS(s - 3.2, o + .285, s + 3.2, o + .285); if (so(f.x(1, 1), f.z(1, 1))[1] < o) f = new Fac(w, f.q, f.p); letras(DT, f, 'BARRAGEM', .5, 5.9, y + 1.25, .62, .012, rgb(0x4a453c), .13); letras(DT, f, 'DO CAIA', 1.3, 5.1, y + .48, .5, .012, rgb(0x4a453c), .13); const [x, z] = P(-9.5, -13.5); BT.at(x, z).lathe(x, y, z, [[.55, 0], [.55, .1], [.36, .16], [.36, 3.4], [.44, 3.5], [.44, 3.62], [0, 3.62]], 16, BETC, { aF: [1, 1, 0, 15], aB: [0, 0, 0, .6] }); w.addEdge(x - .1, z, x + .1, z, y + 3.4, .36); for (const [a, b] of [[-29, -14], [-29, -17], [-13, -17.6]]) { cx(a, b, y, 1.7, .42, .5, BETC, 0); w.benches.push([...P(a, b), ROT + Math.PI / 2]); } }
  // muro com escadaria do outro lado da estrada
  { const g = [[-28, 13.2], [9.7, 12.8], [33, 12.3]]; for (let i = 0; i + 1 < g.length; i++) w.wallRun(...P(...g[i]), ...P(...g[i + 1]), .9, .28, BR, 0, { cap: rgb(0xd9d2c2) }); for (let k = 0; k < 6; k++) cx(-30.4, 11 + k * .36, w.T0(...P(-30.4, 11)) + k * .15 - .3, 2.6, .3 + .15, .4, BETC, 0); }
}

// ---------- ilha: relva baixa e um grupo de eucaliptos altos
function ilha() { const I = [-6466, 882]; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 3 + 15 * Math.sqrt(i / 26), x = I[0] + Math.cos(a) * r * .8, z = I[1] + Math.sin(a) * r * 1.15; if (terra(x, z) > AG + .45) w.mata.poe(x, z, 24, .85 + hash(i, 5) * .75); } for (let i = 0; i < 30; i++) { const a = hash(i, 7) * TAU, r = 8 + hash(i, 8) * 16, x = I[0] + Math.cos(a) * r * .8, z = I[1] + Math.sin(a) * r * 1.15; if (terra(x, z) > AG + .35) w.mata.poe(x, z, 22, .4 + hash(i, 9) * .5); } }
