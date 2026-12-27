// Bairro da Misericórdia, atrás da escola: casas térreas caiadas, com alpendre em arco, barra pintada, poial e chaminé de capelo, e os canteiros em bico entre as casas e a rua.
import { rgb, lerp, hash, TAU } from './util.js';
import { E } from './mats.js';
import { COR as C, Fac } from './houses.js';
import { arCond, arco, vao } from './fachada.js';
import { w, H, BT, DT, FT, pb, bx, pole, line, chao, P3, vol } from './places.js';
import { parede, rumo, dist, mix } from './ensino.js';

const W = C.branco, W1 = [1, 1, 1], CAL = rgb(0xfaf8f2), LILAS = rgb(0xb9b9c3), AZ = rgb(0x3f7fcf), OC = rgb(0xe0a63c), CZ = rgb(0x8b949b), TQ = rgb(0x8fd6d2), AC = rgb(0x8fb0dc), CT = rgb(0x6b5648), VE = C.verdeE || C.verde, NOVA = rgb(0xc27a5a), VELHA = rgb(0x8c6552), CIMENTO = rgb(0xbdb9ae), BEGE = rgb(0xd2c2a6), MARM = rgb(0x9ea3a6), AZC = rgb(0x8296a8);
// casa: lado da frente, tipo (a: dois arcos e pano do meio recolhido; b: um arco ao centro para duas casas), cor da barra de cada casa, telhado
const CASAS = {
  2580: [2, 'b', [OC, OC], VELHA], 2578: [6, 'b', [OC, CZ], NOVA], 2500: [3, 'b', [CZ, null], VELHA], 2497: [1, 'b', [TQ, TQ], NOVA], 2978: [2, 'b', [OC, AC], VELHA], 2981: [2, 'b', [OC, C.ocreV], VELHA], 2288: [2, 'b', [OC, CZ], NOVA],
  2977: [2, 'a', [null, OC], VELHA], 2298: [2, 'b', [OC, OC], VELHA], 2299: [1, 'a', [null, CZ, OC, null], NOVA], 3984: [1, 'a', [null, null, null, AZ], NOVA], 2579: [2, 'a', [null, AZ], NOVA], 2577: [1, 'a', [null, CZ], VELHA],
  2498: [0, 'a', [CZ, CT], NOVA], 2502: [0, 'a', [OC, OC], VELHA], 2576: [3, 'a', [OC, AZ], NOVA], 2996: [3, 'a', [CZ, null], NOVA], 2287: [1, 'c', [null], VELHA], 2300: [0, 'c', [null], VELHA],
  2980: [2, 'a', [null, CZ, OC, null, CZ, BEGE, MARM, OC, OC, AZC], NOVA]
};
const GARAGEM = { 2980: { 2: C.castanho, 6: rgb(0x4d2a20), 8: rgb(0x2b2522) }, 2299: { 2: rgb(0x33443a) } }, METADE = { 2981: NOVA, 2978: NOVA, 2578: VELHA, 2500: NOVA };   // garagem no lugar da janela; casas com o telhado de duas idades
const TRAS = { 2580: 0, 2578: 2, 2500: 5, 2497: 3, 2978: 0, 2981: 4, 2288: 0, 2977: 4, 2298: 0, 2299: 4, 3984: 4, 2579: 0, 2577: 3, 2498: 2, 2502: 2, 2576: 1, 2996: 1, 2287: 3, 2300: 2, 2980: 0 };
export const MISERICORDIA = Object.fromEntries(Object.entries(CASAS).map(([i, [f, , , t]]) => [i, { bare: 1, nochim: 1, h: 2.9, wall: CAL, wk: 1, roof: 'gable', rid: f, sl: .42, over: .3, rc: t, rk: 5, nof: [f, TRAS[i]] }]));

// moldura pintada em volta de um vão, direito ou em arco
const faixa = (f, a, b, y0, y1, c, l = .13, arc = 0, d = .012) => { f.plain(DT, a - l, a, y0, arc ? y1 - (b - a) / 2 : y1, d, c); f.plain(DT, b, b + l, y0, arc ? y1 - (b - a) / 2 : y1, d, c); if (!arc) { f.plain(DT, a - l, b + l, y1, y1 + l, d, c); return; } const m = (a + b) / 2, r = (b - a) / 2, y = y1 - r, g = f.g(DT), P = (q, t) => P3(f, m - Math.cos(t) * q, d, y + Math.sin(t) * q); for (let i = 0; i < 10; i++) { const s = i / 10 * Math.PI, t = (i + 1) / 10 * Math.PI; g.quad(P(r, s), P(r, t), P(r + l, t), P(r + l, s), c, pb, pb, pb, pb, [f.nx, 0, f.nz]); } };
const JAN = [['winC', VE], ['winC', C.cinzaP], ['winB', C.bco], ['winC', C.brancoS], ['winE', C.castanho], ['winE', VE]];
// janela metida na parede, com soleira, moldura e às vezes grade
function janela(f, c, g, s, cor) { const [it, ct] = JAN[s * JAN.length | 0], a = c - .48, b = c + .48, y0 = g + 1, y1 = g + 2.05; if (cor) { faixa(f, a, b, y0 - .1, y1, cor); f.plain(DT, a - .13, b + .13, y0 - .13, y0, .012, cor); } f.box(FT, a - .06, b + .06, y0 - .05, y0, -.1, .06, C.pedra, 'ft'); if (hash(s, 7) < .3) f.cut(DT, 'gril', a - .02, b + .02, y0 - .02, y1 + .02, .07, hash(s, 8) < .5 ? C.preto : W1); return [a, b, y0, y1, it, ct, it === 'winB' && hash(s, 3) < .5 ? .7 : 0]; }
// alpendre em arco: vão fundo com a porta ao fundo e degrau
function alpendre(f, a, b, g, y1, cor, porta, cp, D = 1.15) { const h = { a, b, y0: g + .04, y1 }; vao(w, f, h, D, CAL, C.pedra); arco(w, f, a, b, y1, CAL, .006, .5); if (cor) faixa(f, a, b, g + .3, y1, cor, .12, 1); f.box(BT, a, b, g - .4, g + .14, -D, -.02, rgb(0xcfc5b4), 'ft'); f.box(DT, a, b, g + .13, g + .145, -.1, .02, rgb(0x9c5a47), 'ft'); if (porta) { const m = (a + b) / 2; f.cut(DT, porta, m - .47, m + .47, g + .15, g + 2.12, -D + .02, cp); } }
// chaminé de capelo: fuste largo, câmara aberta e telhado em bico
function chamine(x, y, z, r, k, t) { const L = k ? .95 : .7; w.wbox(x, y - .8, z, L, 1.55, L * .82, r, CAL, 1, { notop: true }); w.wbox(x, y + .75, z, L + .14, .1, L * .82 + .14, r, CIMENTO); if (!k) { w.wbox(x, y + .85, z, L * .7, .22, L * .5, r, C.preto); w.wbox(x, y + 1.07, z, L + .1, .07, L * .9, r, CIMENTO); return; } w.wbox(x, y + .85, z, L * .78, .46, L * .62, r, rgb(0x4b4640), 14, { notop: true }); const c = Math.cos(r), s = Math.sin(r); for (const [u, d] of [[-.39, -.31], [0, -.31], [.39, -.31], [-.39, .31], [0, .31], [.39, .31]]) w.wbox(x + (u * c + d * s) * L, y + .85, z + (-u * s + d * c) * L, .1, .46, .1, r, CAL, 0, { notop: true }); w.wbox(x, y + 1.31, z, L + .06, .07, L * .82 + .06, r, CAL); BT.at(x, z).lathe(x, y + 1.38, z, [[L * .7, 0], [.04, .62], [0, .64]], 4, t, E(5), false, TAU / 8 - r); }

// chaminé baixa de tijolo e lajes, mastro de televisão, remate de cimento entre casas e meio telhado de outra idade
const baixa = (x, y, z, r) => { w.wbox(x, y - .5, z, 1.05, .82, .55, r, rgb(0x8f7f70), 15, { notop: true }); for (const o of [-.42, 0, .42]) w.wbox(x + Math.cos(r) * o, y + .32, z - Math.sin(r) * o, .16, .2, .5, r, rgb(0x6d5f55), 4, { notop: true }); w.wbox(x, y + .52, z, 1.2, .07, .7, r, rgb(0x6f6a62), 14); };
const mastro = (x, y, z, s) => { const h = 2.4 + s * 1.6, a = s * 9, c = Math.cos(a), q = Math.sin(a); pole(x, y, z, h, .02, rgb(0xb4b8ba), DT, 4); for (const [t, l] of [[h - .1, .85], [h - .75, .6]]) { line(x, z, [x - c * l, y + t, z - q * l], [x + c * l, y + t, z + q * l]); for (let i = -3; i <= 3; i++) { const m = i / 3 * l, e = .16 + .07 * Math.abs(i); line(x, z, [x + c * m - q * e, y + t, z + q * m + c * e], [x + c * m + q * e, y + t, z + q * m - c * e]); } } };
const remate = (f, u, ev, half) => { const g = DT.at(f.x(u, -half), f.z(u, -half)), T = .42, y = d => ev + .07 + (half - Math.abs(half + d)) * T, c = rgb(0x77706a), e = c.map(v => v * .75), q = (a, b, k, d, n, m) => g.quad(a, b, k, d, m, pb, pb, pb, pb, n); for (const [d0, d1] of [[.24, -half], [-half, -2 * half - .24]]) for (let i = 0; i < 2; i++) { const a = lerp(d0, d1, i / 2), b = lerp(d0, d1, (i + 1) / 2), P = (o, d, h) => P3(f, u + o, d, y(d) + h); q(P(-.11, a, .12), P(.11, a, .12), P(.11, b, .12), P(-.11, b, .12), [0, 1, 0], c); q(P(.11, a, 0), P(.11, b, 0), P(.11, b, .12), P(.11, a, .12), [f.dx, 0, f.dz], e); q(P(-.11, b, 0), P(-.11, a, 0), P(-.11, a, .12), P(-.11, b, .12), [-f.dx, 0, -f.dz], e); } };
const metade = (f, u0, u1, ev, half, col) => { const g = BT.at(f.x(u1, -half), f.z(u1, -half)), T = .42, y = d => ev + (half - Math.abs(half + d)) * T + .1, n = s => { const l = Math.hypot(T, 1); return [f.nx * s * T / l, 1 / l, f.nz * s * T / l]; }, S = Math.hypot(1, T); for (const [s, d0, d1] of [[1, .32, -half], [-1, -2 * half - .32, -half]]) { const e = (u, d) => ({ aF: [-u * s, (s > 0 ? -d : d + 2 * half) * S, 0, 5], aB: [0, 0, 0, .7] }), P = (u, d) => [f.x(u, d), y(d), f.z(u, d)], q = [P(u0, d0), P(u1 + .2, d0), P(u1 + .2, d1), P(u0, d1)], k = [e(u0, d0), e(u1 + .2, d0), e(u1 + .2, d1), e(u0, d1)]; s > 0 ? g.quad(...q, col, ...k, n(1)) : g.quad(q[1], q[0], q[3], q[2], col, k[1], k[0], k[3], k[2], n(-1)); } };
function casa(id, [fi, tipo, cores, telha]) {
  const b = w.B[id]; if (!b) return; const f = b.F[fi], L = f.L, ev = b.eave, sd = +id, m = Math.min(f.gy(.2), f.gy(L - .2), f.gy(L / 2)) - 1, n = tipo === 'c' ? 1 : Math.max(1, Math.round(L / 17.5)), ug = L / n, k = Math.min(1.1, ug / 17.5), half = b.half, ry = u => b.RY([f.x(u, -half), f.z(u, -half)]), gr = u => f.gy(u, .6), bar = c => c ? { H: .42, band: c } : { H: 0 }, muro = (q, u0, u1, J, c, cor = CAL) => parede(q, u0, u1, m, ev, ev, cor, 1, J, { gy: Math.max(gr(u0 + .1), gr(u1 - .1)), seed: hash(sd, u0), ...bar(c) });
  for (let i = 0; i < n; i++) {
    const o = i * ug, c0 = cores[(i * 2) % cores.length], c1 = cores[(i * 2 + 1) % cores.length], S = j => hash(sd + i * 3, j), pint = c => c === AZ && id === '3984' ? LILAS : CAL;
    if (tipo === 'a') { // dois corpos salientes, cada um com o seu arco, e o pano do meio recolhido com poial
      const a = o + 6.35 * k, z = o + 11.15 * k, R = .45, q = new Fac(w, [f.x(0, -R), f.z(0, -R)], [f.x(L, -R), f.z(L, -R)]), as = o + 4.45 * k, zs = o + 11.7 * k, ga = gr(as), gz = gr(zs), A = [as, as + 1.35, ga + .04, Math.min(ev - .35, ga + 2.18), null], Z = [zs, zs + 1.35, gz + .04, Math.min(ev - .35, gz + 2.18), null];
      const gar = GARAGEM[id]?.[i * 2], g1 = gr(o + 1.9 * k), fora = gar ? [[o + .4, o + .92, g1 + 1, g1 + 2.05, 'winC', C.brancoS], [o + 1.14, o + 2.8, g1 + .04, g1 + 2.28, 'gar2', gar], [o + 3.02, o + 3.54, g1 + 1, g1 + 2.05, 'winC', C.brancoS]] : [janela(f, o + 1.9 * k, g1, S(1), i % 2 ? null : c0)];
      muro(f, o, a, [...fora, A], c0, pint(c0)); muro(f, z, o + ug, [Z, janela(f, o + 15.6 * k, gr(o + 15.6 * k), S(2), c1)], c1, pint(c1)); alpendre(f, A[0], A[1], ga, A[3], c0, S(3) < .6 ? 'door1' : 'doorV', [C.castanho, VE, C.preto][S(4) * 3 | 0]); alpendre(f, Z[0], Z[1], gz, Z[3], c1, S(5) < .6 ? 'door1' : 'doorV', [C.castanho, C.preto, VE][S(6) * 3 | 0]);
      const u1 = o + 7.7 * k, u2 = o + 9.85 * k, md = (a + z) / 2; muro(q, a, md, [janela(q, u1, gr(u1), S(7), c0)], c0, pint(c0)); muro(q, md, z, [janela(q, u2, gr(u2), S(8), c1)], c1, pint(c1)); f.box(BT, a - .01, a, m, ev, -R, 0, CAL, 'r'); f.box(BT, z, z + .01, m, ev, -R, 0, CAL, 'l'); f.box(BT, a, z, ev - .05, ev - .03, -R, .02, CAL, 'b');
      vol(f, a + .02, z - .02, -R, -.06, m, Math.max(gr(a), gr(z)) + .4, CAL, 1); for (const u of [a, z]) vol(f, u - .1, u + .1, -.5, .34, ev - .16, ev + .24, CAL, 1); if (S(9) < .6) arCond(w, q, md - .5, ev - .85); if (S(10) < .55) arCond(w, q, md + .55, ev - .85); f.cut(FT, 'meter', a - .5, a - .08, ga + .35, ga + .9, .02, C.brancoS);
      for (const [u, t] of [[a + .04, S(13)], [z - .74, S(14)]]) if (t < .5) for (let j = 0; j < 4; j++) f.cut(DT, 'cob', u, u + .7, (u < md ? ga : gz) + .42 + j * .44, (u < md ? ga : gz) + .86 + j * .44, -R + .05, W1);   // painel de cimento vazado
      // reforço inclinado ao lado do arco, como têm quase todas
      if (S(11) < .6 && id !== '2980') { const g = f.g(BT), e = E(1), u = z + .02, v = u + .3, D = .5, y = gz + 1.35; g.quad(P3(f, u, D, gz - .3), P3(f, v, D, gz - .3), P3(f, v, 0, y), P3(f, u, 0, y), CAL, e, e, e, e, [f.nx, .5, f.nz]); g.tri(P3(f, u, D, gz - .3), P3(f, u, 0, y), P3(f, u, 0, gz - .3), CAL, e, e, e, [-f.dx, 0, -f.dz]); g.tri(P3(f, v, D, gz - .3), P3(f, v, 0, gz - .3), P3(f, v, 0, y), CAL, e, e, e, [f.dx, 0, f.dz]); }
      if (id === '2980') for (const u of [o + 7 * k, o + 10.4 * k]) baixa(f.x(u, -half), ry(u), f.z(u, -half), f.rot); else chamine(f.x(md, -half), ry(md), f.z(md, -half), f.rot, S(12) < .6, telha); if (S(15) < .75) mastro(f.x(md + 2.4, -half - .5), ry(md) - .1, f.z(md + 2.4, -half - .5), S(16)); if (i) remate(f, o, ev, half);
    } else if (tipo === 'b') { // um só arco, ao centro, para as duas casas
      const c = o + ug / 2, g = gr(c), A = [c - .92, c + .92, g + .04, Math.min(ev - .3, g + 2.3), null], us = [2, 5.7].map(u => o + u * k), vs = [11.9, 15.6].map(u => o + u * k); muro(f, o, c - .92, us.map((u, j) => janela(f, u, gr(u), S(1), c0)), c0); muro(f, c + .92, o + ug, vs.map((u, j) => janela(f, u, gr(u), S(2), c1)), c1); parede(f, c - .92, c + .92, m, ev, ev, CAL, 1, [A], { gy: g }); alpendre(f, A[0], A[1], g, A[3], null, null, null, 1.25); if (c0 || c1) faixa(f, A[0], A[1], g + .3, A[3], c0 || c1, .13, 1);
      for (const s of [-1, 1]) { f.plain(DT, c + s * .34 - .1, c + s * .34 + .1, g + 1.15, g + 1.85, -1.235, rgb(0x3a4247)); f.plain(DT, c + s * .34 - .012, c + s * .34 + .012, g + 1.15, g + 1.85, -1.23, OC); }
      f.box(FT, c - .2, c + .2, A[3] + .1, A[3] + .32, 0, .02, C.brancoS); if (S(9) < .7) arCond(w, f, us[1] - .1, ev - .75); if (S(10) < .5) arCond(w, f, vs[0] + .1, ev - .75); chamine(f.x(c, -half), ry(c), f.z(c, -half), f.rot, S(12) < .8, telha); if (S(15) < .6) mastro(f.x(c + 3, -half - .4), ry(c) - .1, f.z(c + 3, -half - .4), S(16)); if (METADE[id]) metade(f, c, L, ev, half, METADE[id]);
    } else muro(f, 0, L, [janela(f, L * .25, gr(L * .25), S(1), null), [L * .55, L * .55 + .95, gr(L * .6) + .03, gr(L * .6) + 2.1, 'door1', C.castanho]], cores[0]);
  }
  f.box(BT, -.02, L + .02, ev - .15, ev - .03, 0, .24, CAL, 'fb');
  // traseiras: janelas pequenas, porta e estendal
  const t = b.F[TRAS[id]]; if (t) { const l = t.L, v = Math.max(1, Math.round(l / 4.2)), mt = Math.min(t.gy(.2), t.gy(l - .2)) - 1, J = []; for (let j = 0; j < v; j++) { const u = l * (j + .5) / v, g = t.gy(u, .6); J.push(j % 3 === 1 ? [u - .45, u + .45, g + .03, g + 2.05, hash(sd, j) < .5 ? 'doorA' : 'doorV', hash(j, sd) < .5 ? C.bco : C.castanho] : [u - .42, u + .42, g + 1.05, g + 1.95, ['winC', 'winB', 'winE'][hash(sd, j + 4) * 3 | 0], hash(sd, j + 9) < .4 ? VE : C.brancoS]); } parede(t, 0, l, mt, ev, ev, CAL, 1, J, { gy: mt + 1, seed: .6 }); t.box(BT, -.02, l + .02, ev - .15, ev - .03, 0, .24, CAL, 'fb'); }
}

// ---------- canteiros em bico entre as casas e a rua: calçada escura, lancil claro, maciços de lantana e arbustos, tipuanas, candeeiro de globo e banco
const LANCIL = rgb(0xcac5b7), PEDRAS = rgb(0xa39e92), TERRA = rgb(0x7d6a50), RUA = [[438.2, -515.9], [604.8, -635.3]];
// corta o polígono pela reta ab, afastada d para o lado de ref
const meio = (P, a, b, d, ref) => { const L = dist(a, b), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, s = Math.sign((ref[0] - a[0]) * nx + (ref[1] - a[1]) * nz) || 1, f = p => ((p[0] - a[0]) * nx + (p[1] - a[1]) * nz) * s - d, o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = f(p), v = f(q); if (u >= 0) o.push(p); if (u * v < 0) o.push(mix(p, q, u / (u - v))); }); return o; };
const centro = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length], encolhe = (P, d) => { const c = centro(P); let Q = P; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (dist(p, q) > .05) Q = meio(Q, p, q, d, c); }); return Q; };
const lancil = (P, h = .2, l = .15) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], D = dist(a, b), n = Math.max(1, Math.round(D / 2.5)), r = rumo(a, b); for (let j = 0; j < n; j++) { const p = mix(a, b, (j + .5) / n), y = Math.min(H(...mix(a, b, j / n)), H(...mix(a, b, (j + 1) / n))); w.wbox(p[0], y - .3, p[1], D / n + .02, .3 + h + .1, l, r, LANCIL, 14); } });
const formio = (x, z, s) => { const y = w.H(x, z) - .03, r = w.A.r.formio, g = DT.at(x, z), t0 = hash(x, z) * 3; for (let i = 0; i < 3; i++) { const a = t0 + i * TAU / 6, c = Math.cos(a) * .85 * s, q = Math.sin(a) * .85 * s, v = .8 + i * .12, k = [v, v, v, .95]; g.quad([x - c, y, z - q], [x + c, y, z + q], [x + c, y + 1.35 * s, z + q], [x - c, y + 1.35 * s, z - q], k, { uv: [r[0], r[1]] }, { uv: [r[2], r[1]] }, { uv: [r[2], r[3]] }, { uv: [r[0], r[3]] }, [0, 1, 0]); } };
const semente = (x, k, z, s) => { if (!w.push(x, z, .35).n) w.extraTrees.push([x, k, z, s]); };
// id da casa, retas que fecham o bico [a, b, folga], cor das lantanas, número de árvores
function canteiro(id, retas, flor, arv) {
  const f = w.B[id].F[CASAS[id][0]], L = f.L, Q = (u, d) => [f.x(u, d), f.z(u, d)], ref = Q(L * .3, 4.4); let P = [[-28, -28], [28, -28], [28, 28], [-28, 28]].map(([a, b]) => [ref[0] + a, ref[1] + b]); for (const [a, b, d] of [[f.p, f.q, 2.8], [...RUA, 2.3], ...retas(Q, L)]) P = meio(P, a, b, d, ref); if (P.length < 3) return;
  w.fill([P]); chao(P, 25, PEDRAS, .187); lancil(P, .19, .16);
  // o carreiro vai da rua ao arco da casa e parte o canteiro em dois
  const eixo = [Q(L / 2, 0), Q(L / 2, 20)]; for (const [k, u] of [[0, L * .22], [1, L * .82]]) {
    const r = Q(u, 4), B = encolhe(meio(P, ...eixo, 1.02, r), .52), c = B.length > 2 ? centro(B) : null; if (!c || Math.min(...B.map((p, i) => dist(p, B[(i + 1) % B.length]))) < .05 && B.length < 3) continue; chao(B, 2, TERRA, .2); lancil(B, .26, .12); const I = encolhe(B, .62), n = I.length;
    if (n > 2) for (let i = 0; i < n; i++) { const a = I[i], b = I[(i + 1) % n], D = dist(a, b), m = Math.max(1, Math.round(D / 1.3)), dx = (b[0] - a[0]) / (D || 1), dz = (b[1] - a[1]) / (D || 1), carr = Math.abs(dx * f.nx + dz * f.nz) > .9, casa = Math.abs(dx * f.dx + dz * f.dz) > .9; for (let j = 0; j < m; j++) { const p = mix(a, b, (j + .5) / m), h = hash(p[0], p[1]), q = casa ? h < .35 : carr ? h < .12 : h < .78; semente(p[0], q ? flor : 20, p[1], (q ? .9 : .82) + hash(j, i) * .35); } }
    const V = encolhe(B, 1.7); V.length > 2 && V.forEach((p, i) => semente(p[0] * .7 + c[0] * .3, i % 3 === k ? flor : 20, p[1] * .7 + c[1] * .3, 1.05 + hash(i, u) * .3)); for (let i = 0; i < arv[k]; i++) { const p = arv[k] > 1 ? mix(c, B.reduce((m, q) => dist(q, c) > dist(m, c) ? q : m, c), i * .5) : c; semente(p[0], hash(p[0], id) < .75 ? 21 : 10, p[1], .92 + hash(id, i + k) * .2); }
    const e = B.reduce((m, q) => dist(q, eixo[1]) < dist(m, eixo[1]) ? q : m); formio(...mix(e, c, .2), 1); if (k) formio(...mix(B[0], c, .16), .85);
  }
  { const d = 3.5, p = Q(L / 2 + .72, d), y = w.H(...p); w.lamps.push([p[0], y, p[1], f.rot, 3]); w.addEdge(p[0] - .05, p[1], p[0] + .05, p[1], y + 3, .08); const q = Q(L / 2 - .62, 5.3); if (w.inPoly(q[0], q[1], P)) w.bench(q[0], q[1], Math.atan2(f.dx, f.dz)); }
  return P;
}

// ---------- fila comprida do lado sul: passeio de pedra irregular, remates entre casas, garagens, postes de madeira com cabos
function fila() {
  const f = w.B[2980].F[2], L = f.L, Q = (u, d) => [f.x(u, d), f.z(u, d)], P = [Q(-1.2, 0), Q(L + 1.1, 0), Q(L + 1.1, 1.3), Q(-1.2, 1.3)]; w.fill([P]); chao(P, 25, rgb(0xe2ddd0), .187); { const n = Math.ceil(L / 3); for (let i = 0; i < n; i++) { const a = Q(-1.2 + (L + 2.3) * i / n, 1.38), b = Q(-1.2 + (L + 2.3) * (i + 1) / n, 1.38), p = mix(a, b, .5); w.wbox(p[0], Math.min(H(...a), H(...b)) - .2, p[1], dist(a, b) + .02, .39, .16, rumo(a, b), rgb(0x8f8c85), 14); } }
  const T = []; for (const [u, d] of [[3, 1.05], [30, 1.05], [57.5, 1.05], [86, 1.05]]) { const [x, z] = Q(u, d), y = H(x, z); BT.at(x, z).lathe(x, y - .4, z, [[.13, 0], [.09, 7.9]], 7, rgb(0x5a4a3c), { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }); w.addEdge(x - .08, z, x + .08, z, y + 7, .12); bx(x + f.nx * .13, y + 5.1, z + f.nz * .13, .26, .34, .16, f.rot, rgb(0x55595a)); T.push([x, y + 7.3, z]); if (u > 20 && u < 60) w.lamps.push([Q(u + 1.6, 1.12)[0], H(...Q(u + 1.6, 1.12)), Q(u + 1.6, 1.12)[1], f.rot, 0]); }
  const cabo = (a, b, fl) => { const n = 6; for (let i = 0; i < n; i++) { const q = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * fl, lerp(a[2], b[2], t)]; line(...mix([a[0], a[2]], [b[0], b[2]], (i + .5) / n), q(i / n), q((i + 1) / n)); } };
  for (let i = 0; i + 1 < T.length; i++) for (const [h, k] of [[0, .5], [-.22, .62], [-.5, .8]]) cabo([T[i][0], T[i][1] + h, T[i][2]], [T[i + 1][0], T[i + 1][1] + h, T[i + 1][2]], k); for (const [i, u] of [[0, 9], [1, 22], [1, 38], [2, 50], [2, 65], [3, 78]]) cabo([T[i][0], T[i][1] - .4, T[i][2]], P3(f, u, .12, w.B[2980].eave - .1), .35);
}

// quintal pequeno ao lado da casa 28, com murete roxo-cinza de barra azul, rede de sombra verde e uma arrecadação
function quintal() {
  const f = w.B[3984].F[1], L = f.L, a = [f.x(L + .1, -.1), f.z(L + .1, -.1)], b = [f.x(L + 4.1, -.1), f.z(L + 4.1, -.1)], c = [f.x(L + .4, -5.6), f.z(L + .4, -5.6)], m = (p, q) => { w.wallRun(...p, ...q, 1.15, .24, LILAS, 1); const g = new Fac(w, p, q), n = Math.max(1, Math.round(g.L / 2)); for (let i = 0; i < n; i++) { const u0 = g.L * i / n, u1 = g.L * (i + 1) / n, y = Math.max(g.gy(u0, .1), g.gy(u1, .1)); for (const s of [.13]) g.plain(DT, u0, u1, y - .3, y + .34, s, AZ); } };
  m(a, mix(a, b, .36)); m(mix(a, b, .66), b); for (const t of [.36, .66]) { const p = mix(a, b, t), y = H(...p); w.wbox(p[0], y - .2, p[1], .28, 1.42, .3, f.rot, AZ, 0); }
  { const y = H(...b), g = new Fac(w, mix(a, b, .66), [f.x(L + 6, -.7), f.z(L + 6, -.7)]); for (let i = 0; i < 4; i++) { const u = g.L * i / 3; pole(g.x(u, -.2), y, g.z(u, -.2), 2.35, .035, rgb(0x3a4146)); } g.cut(DT, 'mesh', 0, g.L, y + 1.1, y + 2.3, -.18, rgb(0x2f7a58)); g.plain(DT, 0, g.L, y + 1.1, y + 2.25, -.22, rgb(0x2c6e50)); }
  const p = mix(mix(a, c, .55), b, .18), y = H(...p); w.wbox(p[0], y - .3, p[1], 2.1, 2.2, 1.7, f.rot, CAL, 1, { notop: true }); w.wbox(p[0], y + 1.9, p[1], 2.4, .06, 2, f.rot, rgb(0xa9adab), 3); w.extraTrees.push([mix(a, b, .2)[0] - .9, 11, mix(a, b, .2)[1], .75]);
}

export function misericordia() {
  w.semLanterna = Object.keys(CASAS);
  for (const id in CASAS) casa(id, CASAS[id]);
  canteiro(2497, () => [[[495.9, -557.3], [493.5, -576.7], 2.7]], 19, [2, 1]);
  canteiro(2978, (Q, L) => [[Q(-.4, 0), Q(-.4, 9), 0]], 19, [2, 1]);
  canteiro(2981, () => [[[541.5, -600], [545, -614], 3], [[541.8, -590.1], [541.5, -600], 2.8]], 18, [2, 1]);
  canteiro(2288, (Q) => [[Q(-.4, 0), Q(-.4, 9), 0]], 18, [2, 1]);
  canteiro(2578, (Q) => [[Q(-.2, 0), Q(-.2, 9), 0]], 18, [2, 1]);
  fila(); quintal();
  for (const [id, u, d, r] of [[3984, 12, .5, 0], [3984, 29.6, .5, 0], [2299, 9, .5, 0], [2299, 27, .5, 0], [2577, 13.8, .5, 0], [2298, 16.8, .5, 0], [2977, .6, .5, 0], [2580, 1, .5, 0]]) { const f = w.B[id].F[CASAS[id][0]], x = f.x(u, d), z = f.z(u, d); w.lamps.push([x, H(x, z), z, Math.atan2(f.nx, f.nz) + r, 0]); }   // candeeiros encostados às casas
}
