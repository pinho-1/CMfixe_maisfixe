import { w, BT, DT, FT, pb, beam, chao, sebe } from './places.js';
import { rgb, lerp, hash } from './util.js';
import { LISO } from './casco.js';
import { letras } from './letras.js';
import { arCond } from './fachada.js';
import { fac, laje, sala, fachada, pecas, movel, trava, caixa, disco, quadroParede, televisao, balcao, iuca } from './entrar.js';

// MirandaCar, na N373, a partir da fotografia: casa branca de telha com as paredes a abrir para o chão, duas janelas em arco, vedação de murete e
// barras cinzentas, passeio de cubos claros com sebes, e o recinto de alcatrão claro por trás. O interior (stand e oficina) é inventado.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- eixos da estrada: t ao longo dela (para nordeste), o para o lado da oficina
const O = [-508.4, -90.5], EX = .577, EZ = -.8167, to = (x, z) => [(x - O[0]) * EX + (z - O[1]) * EZ, -(x - O[0]) * EZ + (z - O[1]) * EX], P = (t, o) => [O[0] + t * EX - o * EZ, O[1] + t * EZ + o * EX];
const RAMPA = [[2, 36.37], [20, 36.72], [44, 37.09], [60, 37.26], [90, 37.44]], nivel = t => { let i = 0; while (i < RAMPA.length - 2 && t > RAMPA[i + 1][0]) i++; const [a, b] = [RAMPA[i], RAMPA[i + 1]]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); };
const certo = Q => Q.reduce((s, p, i) => { const q = Q[(i + 1) % Q.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? [...Q].reverse() : Q, zona = Q => certo(Q.map(q => P(...q)));
const T1 = 31.8, T0 = 22.1, FR = 15.4, TR = 33, L = T1 - T0, CAL = rgb(0xf7f7f5), CINZA = rgb(0xa0a6ac), CINZAE = rgb(0x8d9399), MURO = rgb(0xdad0bf), CUBO = rgb(0xcfc7b6), ALC = rgb(0xaaa399), TELHA = rgb(0xc8683f), VERDE = rgb(0x1f5a3a), PRETO = rgb(0x23262a), INOX = rgb(0xb4babd), AZUL = rgb(0x2c63b0), VERMELHO = rgb(0xb5302a), PEDRA = rgb(0xd3c3a4);
const LISOE = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, TELHAE = (u, v) => ({ aF: [u, v, 0, 5], aB: [0, 0, 0, .4] });

export const MIRANDA = { 3880: { skip: 1, open: 1, nof: [0, 1, 2, 3] } };
// troço da estrada em frente à oficina: as sebes, as árvores e os candeeiros deste lado são postos aqui, como na fotografia
export const naOficina = (x, z) => { const [t, o] = to(x, z); return t > 2 && t < 52 && o > 0 && o < 14; };
export function preparaMiranda(T) {
  const perto = (x, z, a, b) => Math.hypot(x / 10 - a, z / 10 - b) < 1, tem = (m, a, b) => { for (let i = 1; i < m.length; i += 2) if (perto(m[i], m[i + 1], a, b)) return true; return false; };
  T.walls = T.walls.filter(m => !(tem(m, -487.4, -106.5) || tem(m, -484.7, -110.3))); T.fim = T.fim.filter(([, , x, z]) => !perto(x, z, -487.4, -106.5) && !perto(x, z, -484.7, -110.3));
  for (const m of T.walls) if (tem(m, -487.7, -139.1)) m[0] = 3; T.walls.push([3, ...[[84.5, 9.6], [83.3, 50.2], [70.7, 70.5], [17, 39], [11.5, 39.2], [2.6, 40.6], [2.6, 9.9]].flatMap(q => P(...q).map(v => Math.round(v * 10)))]);
}
// o recinto está à altura do passeio, plano até ao fim da casa
export function relevoMiranda(hh, N, x0, z0, cel) { for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + i * cel, z = z0 + j * cel; if (x < -530 || x > -380 || z < -190 || z > -40) continue; const [t, o] = to(x, z), k = j * (N + 1) + i; if (t > 4 && t < 92 && o > 8 && o < 41) hh[k] = Math.max(hh[k], nivel(t) + .12); } }
export function acabaMiranda() {
  w.lamps = w.lamps.filter(([x, , z]) => { const [t, o] = to(x, z); return !(t > 4 && t < 74 && o > 0 && o < 15); }); const rua = Math.atan2(EZ, -EX);
  for (const [t, o, r] of [[48.7, 8.7, rua], [75.9, 26.4, rua + Math.PI], [98, 34, rua + Math.PI]]) { const [x, z] = P(t, o); if (w.push(x, z, .3).n) continue; w.lamps.push([x, w.H(x, z), z, r, 0]); trava([x - .05, z], [x + .05, z], w.H(x, z) + 6, .08); }
}

// ---------- vedação: murete com barras de ferro e postes
function vedacao(Q) {
  for (let i = 0; i + 1 < Q.length; i++) { const p = P(...Q[i]), q = P(...Q[i + 1]), Lg = Math.hypot(q[0] - p[0], q[1] - p[1]), X = u => lerp(p[0], q[0], u / Lg), Z = u => lerp(p[1], q[1], u / Lg), h = u => w.H(X(u), Z(u)), n = Math.max(1, Math.round(Lg / 2.7)), f = fac(p, q); w.wallRun(...p, ...q, .5, .2, MURO, 14, { rail: 1.35 });
    for (let k = 0; k < n; k++) { const a = Lg * k / n, b = Lg * (k + 1) / n, ya = h(a), yb = h(b), T = DT; for (const [y, e] of [[.62, .016], [1.08, .009], [1.72, .017]]) beam(T, [X(a), ya + y, Z(a)], [X(b), yb + y, Z(b)], e, CINZA); f.box(T, a - .03, a + .03, ya + .45, ya + 1.86, -.03, .03, CINZAE, 'fblrt'); const m = Math.round((b - a) / .135); for (let j = 1; j < m; j++) { const u = lerp(a, b, j / m), y = lerp(ya, yb, j / m); f.box(T, u - .009, u + .009, y + .6, y + 1.84, -.009, .009, CINZA, 'fblr'); } } }
}
const pilar = (t, o, h = 2.02, e = .32) => { const [x, z] = P(t, o); w.wbox(x, w.H(x, z) - .3, z, e, h + .3, e, Math.atan2(-EZ, EX), CINZAE, 14); w.addEdge(x - .06, z, x + .06, z, w.H(x, z) + h, e / 2); };
function portao() {
  const p = P(27.55, 9.88), q = P(24.95, 9.88), f = fac(p, q), y = w.H(...P(26.2, 9.88)), m = f.L / 2; trava(p, q, y + 1.95, .06);
  for (const [a, b] of [[.03, m - .015], [m + .015, f.L - .03]]) { f.box(DT, a, b, y + .06, y + .62, -.02, .02, CINZA, 'ftb'); for (let u = a + .12; u < b - .05; u += .12) f.box(DT, u, u + .02, y + .08, y + .6, .02, .032, CINZAE, 'flr'); for (const [u, v] of [[a, a + .07], [b - .07, b]]) f.box(DT, u, v, y + .06, y + 1.8, -.03, .035, CINZAE, 'fblrt'); for (const h of [.6, 1.68]) f.box(DT, a, b, y + h, y + h + .06, -.03, .035, CINZAE, 'fbt'); for (let u = a + .17; u < b - .1; u += .125) f.box(DT, u - .009, u + .009, y + .64, y + 1.8, -.009, .009, CINZA, 'fblr'); }
  for (const [c, u, h] of [['P', .42, .2], ['J', .97, .19], ['M', 1.72, .19]]) letras(DT, f, c, u, u + (c === 'J' ? .13 : c === 'M' ? .26 : .17), y + .24, h + .06, .04, PRETO, .16);
}

// ---------- rua: passeio de cubos claros, sebes em canteiros, ameixoeiras e recinto
function rua() {
  const Z = zona([[4, 3.95], [52.3, 3.95], [52.3, 9.8], [4, 9.8]]); w.fill([Z]); chao(Z, 22, CUBO, .192); chao(zona([[44.4, 9.75], [52.2, 9.75], [52, 14.3], [44.6, 14.3]]), 5, ALC, .075);
  chao(zona([[2.8, 9.8], [44.3, 9.8], [44.5, 14.2], [51.9, 14.2], [52.2, 9.8], [84, 9.9], [83, 49.5], [70.4, 69.4], [17.2, 38.4], [11.5, 38.7], [2.8, 40]]), 5, ALC, .072); chao(zona([[4, 10], [44.2, 10], [44.2, 11.5], [4, 11.5]]), 14, rgb(0xbdb6a8), .08); chao(zona([[T0 - 1.9, FR - 1], [T1 + 1.9, FR - 1], [T1 + 1.9, TR + 1], [T0 - 1.9, TR + 1]]), 14, rgb(0xb8b2a6), .084);
  // canteiros com lancil baixo; a sebe da frente é acinzentada na ponta e verde viva mais adiante
  const canteiro = (a, b, o0, o1) => { for (const [p, q] of [[[a, o0], [b, o0]], [[b, o0], [b, o1]], [[b, o1], [a, o1]], [[a, o1], [a, o0]]]) w.wallRun(...P(...p), ...P(...q), .09, .12, rgb(0xb5ada0), 14, { livre: 1 }); chao(zona([[a, o0], [b, o0], [b, o1], [a, o1]]), 2, rgb(0x77684f), .205); }, rot = Math.atan2(-EZ, EX);
  const tufo = (a, b, o, D, h, c) => { for (let t = a; t < b - .1; t += 3.4) { const l = Math.min(3.44, b - t), [x, z] = P(t + l / 2, o + (hash(t, 2) - .5) * .04); w.wbox(x, w.H(x, z) - .05, z, l, h + .05 + (hash(t) - .5) * .06, D * (.97 + hash(t, 1) * .06), rot, c.map(v => v * (.92 + hash(t, 5) * .16)), 9, { v0: 0 }); } trava(P(a + .3, o), P(b - .3, o), w.H(...P((a + b) / 2, o)) + h, D / 2); };
  canteiro(27.6, 45, 5.95, 7.25); tufo(27.75, 38, 6.6, 1, .82, rgb(0x8a9468)); tufo(38, 44.8, 6.6, 1, .72, rgb(0x55702f)); canteiro(6, 24, 6.05, 8.15); tufo(6.2, 23.8, 7.1, 1.75, .5, rgb(0x777a3a));
  for (const [t, o, k, e] of [[22, 7.7, 12, .86], [40.4, 8.55, 12, .5], [14.5, 7.1, 12, 1], [8.2, 7.1, 12, .85]]) { const [x, z] = P(t, o); w.extraTrees.push([x, k, z, e]); }
  // vedação ao longo do passeio, a voltar para dentro na entrada dos carros
  vedacao([[2.8, 9.88], [24.62, 9.88]]); vedacao([[27.88, 9.88], [44.4, 9.88], [44.75, 14.1]]); vedacao([[51.9, 14.1], [52.2, 9.5], [84.3, 9.6]]); for (const [t, o] of [[24.78, 9.88], [27.72, 9.88], [44.4, 9.88], [44.75, 14.2], [51.9, 14.2], [52.2, 9.5]]) pilar(t, o, t < 30 && t > 20 ? 2.02 : 1.9, t < 30 && t > 20 ? .34 : .24); portao();
  // carros à venda no recinto e a carrinha à entrada
  const n = Math.atan2(-EZ, EX); for (const [t, o, h, p] of [[47.2, 18.6, n, 1], [58, 33, 0, .9], [61, 34.6, 0, .9], [64, 36.2, 0, .8], [67, 37.8, 0, .9], [73, 40.8, 0, .8], [38.6, 30.4, 0, .9], [41.6, 30.4, 0, 1], [44.6, 30.4, 0, .8]]) { const [x, z] = P(t, o); w.vagas.push([x, z, h || Math.atan2(EX, EZ) + Math.PI / 2, p]); }
}

// ---------- casa: as paredes abrem para o chão em bisel; perfil [altura, avanço]
const BISEL = [[0, .98], [.7, .78], [1.6, .48], [2.7, .2], [3.4, .06], [4.05, 0]];
function bisel(f, a, b, y, topes = '') {
  const g = f.g(BT), V = (u, i) => [f.x(u, BISEL[i][1]), y + BISEL[i][0] - (i ? 0 : .5), f.z(u, BISEL[i][1])]; for (let i = 0; i + 1 < BISEL.length; i++) { const dh = BISEL[i + 1][0] - BISEL[i][0], dd = BISEL[i][1] - BISEL[i + 1][1], l = Math.hypot(dh, dd), n = [f.nx * dh / l, dd / l, f.nz * dh / l], k = Math.max(1, Math.round((b - a) / 6)); for (let j = 0; j < k; j++) { const p = lerp(a, b, j / k), q = lerp(a, b, (j + 1) / k); g.quad(V(p, i), V(q, i), V(q, i + 1), V(p, i + 1), CAL, LISOE, LISOE, LISOE, LISOE, n); }
    for (const [u, s, c] of [[a, -1, 'a'], [b, 1, 'b']]) if (topes.includes(c)) { const W = d => [f.x(u, 0), d, f.z(u, 0)], A = V(u, i), B = V(u, i + 1), N = [f.dx * s, 0, f.dz * s]; s > 0 ? g.quad(A, W(A[1]), W(B[1]), B, CAL, LISOE, LISOE, LISOE, LISOE, N) : g.quad(W(A[1]), A, B, W(B[1]), CAL, LISOE, LISOE, LISOE, LISOE, N); } }
  trava([f.x(a + .1, .35), f.z(a + .1, .35)], [f.x(b - .1, .35), f.z(b - .1, .35)], y + 2.6, .35);
}
// cantos de um vão em arco: enchem o retângulo entre o arco (de altura h) e a verga, com a mesma pintura da parede
function canto(f, a, b, q, h, c, d, g) { const m = (a + b) / 2, r = (b - a) / 2, Y = u => q - h + h * Math.sqrt(Math.max(0, 1 - ((u - m) / r) ** 2)), e = (u, y) => ({ aF: [u, y - g, 0, LISO], aB: [0, 0, 0, .5] }), n = 14; for (let i = 0; i < n; i++) { const p = m - r * Math.cos(Math.PI * i / n), s = m - r * Math.cos(Math.PI * (i + 1) / n), V = (u, y) => [f.x(u, d), y, f.z(u, d)]; f.g(BT).quad(V(p, Y(p)), V(s, Y(s)), V(s, q + .01), V(p, q + .01), c, e(p, Y(p)), e(s, Y(s)), e(s, q), e(p, q), [f.nx, 0, f.nz]); } }
function casa() {
  const F = Math.max(...[[T0, FR], [T1, FR], [T0, TR], [T1, TR]].map(q => w.T0(...P(...q)))) + .14, G = 36.85, E = G + 4.42, R = 2.1, Y1 = G + 4.05, DENTRO = rgb(0xeceae4), f = fac(P(T1, FR), P(T0, FR)), n = fac(P(T1, TR), P(T1, FR)), s = fac(P(T0, FR), P(T0, TR)), t = fac(P(T0, TR), P(T1, TR)), z = F, y0 = F - 1.2;
  // frente: dois vãos em arco com grades brancas ao alto e portadas castanhas por cima da travessa
  const J = [[T1 - 30.72, T1 - 28.24, G + 1.12, G + 3.3, G + 2.24], [T1 - 25.93, T1 - 23.34, G + 1.16, G + 3.42, G + 2.34]], BR = rgb(0xf2f2ef);
  fachada(f, y0, E, J.map(([a, b, p, q, m]) => ['j', a, b, p - F, q - F, { int: 1, c: BR, n: 3, trav: [(m - p) / (q - p)], d: -.12, peit: BR }]), CAL, LISO, { z, gy: F, dentro: DENTRO, y: F, teto: Y1 });
  for (const [a, b, p, q, m] of J) { const c = (a + b) / 2, r = (b - a) / 2, h = q - m, Yq = u => m + h * Math.sqrt(Math.max(0, 1 - ((u - c) / r) ** 2)), g = f.g(DT); canto(f, a, b, q, h, CAL, .004, F); canto(fac(f.q, f.p), f.L - b, f.L - a, q, h, DENTRO, .224, F); f.plain(DT, a, b, m, q, -.15, rgb(0x7a4a30)); { const k = fac(f.q, f.p); k.plain(DT, f.L - b, f.L - a, m, q, .16, rgb(0x6d432c)); }
    for (let i = 0; i <= 11; i++) { const u = lerp(a + .05, b - .05, i / 11); f.box(DT, u - .017, u + .017, p + .02, Math.max(m + .05, Yq(u) - .02), .015, .05, BR, 'flr'); } for (const v of [p + .03, m, p + .55]) f.box(DT, a, b, v - .02, v + .02, .012, .055, BR, 'ftb');
    for (let i = 0; i < 16; i++) { const A = Math.PI * i / 16, B = Math.PI * (i + 1) / 16, V = (k, e, d) => [f.x(c - Math.cos(k) * (r + e), d), m + Math.sin(k) * (h + e), f.z(c - Math.cos(k) * (r + e), d)]; g.quad(V(A, -.07, .03), V(B, -.07, .03), V(B, .015, .03), V(A, .015, .03), BR, pb, pb, pb, pb, [f.nx, 0, f.nz]); } }
  // pontas em bisel no plano da frente e das traseiras
  for (const k of [f, t]) for (const [u, sg] of [[0, -1], [k.L, 1]]) for (let i = 0; i + 1 < BISEL.length; i++) { const V = (e, h) => [k.x(u + sg * e, 0), F + h, k.z(u + sg * e, 0)], [h0, e0] = BISEL[i], [h1, e1] = BISEL[i + 1], b = i ? h0 : -1.2, Q = [V(0, b), V(e0, b), V(e1, h1), V(0, h1)]; k.g(BT).quad(...(sg > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]]), CAL, LISOE, LISOE, LISOE, LISOE, [k.nx, 0, k.nz]); }
  for (const [a, b] of [[-.99, f.L + .99]]) f.box(BT, a, b, F - .6, F + .2, 0, .035, rgb(0xc4c2bb), 'ft');
  // lado norte: portão da oficina e porta do stand; lado sul e traseiras
  const uP = TR - 21.6, uQ = TR - 18.2, uA = TR - 28.2, uB = TR - 27.1; fachada(n, y0, E, [['o', uP, uQ, 0, 3.05, { sol: rgb(0xaaa59a) }], ['p', uA, uB, 0, 2.1, { c: CINZAE, d: -.12 }]], CAL, LISO, { z, gy: F, dentro: DENTRO, y: F, teto: Y1 }); bisel(n, 0, uA - .25, F, 'b'); bisel(n, uB + .25, uP - .25, F, 'ab'); bisel(n, uQ + .25, n.L, F, 'a');
  n.box(DT, uP - .1, uQ + .1, F + 3.05, F + 3.4, .02, .3, CINZA, 'ftblr'); for (const u of [uP, uQ]) n.box(DT, u - .06, u + .06, F, F + 3.05, .0, .08, CINZAE, 'flr'); n.box(DT, (uP + uQ) / 2 - .9, (uP + uQ) / 2 + .9, F + 3.5, F + 3.95, .01, .05, rgb(0xeceee6), 'ftblr'); letras(DT, n, 'OFICINA', (uP + uQ) / 2 - .7, (uP + uQ) / 2 + .7, F + 3.61, .23, .055, VERDE, .16);
  fachada(s, y0, E, [], CAL, LISO, { z, gy: F, livre: 1 }); bisel(s, 0, s.L, F); trava(s.p, s.q, E, .1); fachada(t, y0, E, [['j', 2.2, 3.6, 1.5, 2.5, { c: BR, n: 2, gr: BR }], ['j', 6.1, 7.5, 1.5, 2.5, { c: BR, n: 2, gr: BR }]], CAL, LISO, { z, gy: F });
  // empenas, telhado de duas águas e remate branco com as pontas das telhas à vista
  for (const k of [f, t]) { const V = (u, h) => [k.x(u), h, k.z(u)]; k.g(BT).tri(V(0, E), V(k.L, E), V(k.L / 2, E + R), CAL, LISOE, LISOE, LISOE, [k.nx, 0, k.nz]); }
  { const m = (T0 + T1) / 2, H = L / 2, b = .34, k = R / H, A = (a, h, o) => { const [x, zz] = P(a, o); return [x, h, zz]; }, l = Math.hypot(H + b, R + b * k), g = BT.at(...P(m, 24)), nh = k / Math.hypot(1, k), nv = 1 / Math.hypot(1, k), o0 = FR - .16, o1 = TR + .16, D = o1 - o0;
    for (const sg of [1, -1]) { const e = m + sg * (H + b), ye = E - b * k + .1, yr = E + R + .1, N = [EX * sg * nh, nv, EZ * sg * nh], Q = sg > 0 ? [A(e, ye, o1), A(e, ye, o0), A(m, yr, o0), A(m, yr, o1)] : [A(e, ye, o0), A(e, ye, o1), A(m, yr, o1), A(m, yr, o0)]; g.quad(...Q, TELHA, TELHAE(0, 0), TELHAE(D, 0), TELHAE(D, l), TELHAE(0, l), N); g.quad(...[...Q].reverse().map(([x, h, zz]) => [x, h - .1, zz]), rgb(0xd9d4c8), LISOE, LISOE, LISOE, LISOE, N.map(v => -v));
      const bk = sg > 0 ? fac(P(e, o1), P(e, o0)) : fac(P(e, o0), P(e, o1)); bk.box(BT, 0, bk.L, ye - .1, ye + .01, -.3, 0, rgb(0xd08a62), 'fb');
      for (const [oo, sd] of [[o0, -1], [o1, 1]]) { const lado = [-EZ * sd, 0, EX * sd], q = (a, h, d) => { const [x, zz] = P(a, oo + sd * d); return [x, h, zz]; }, hy = a => ye + (e - a) * sg * k, tira = (a0, a1, h0, h1, d, c) => { const V = [q(a0, hy(a0) + h0, d), q(a1, hy(a1) + h0, d), q(a1, hy(a1) + h1, d), q(a0, hy(a0) + h1, d)]; g.quad(...((a1 > a0) === (sd < 0) ? [V[1], V[0], V[3], V[2]] : V), c, LISOE, LISOE, LISOE, LISOE, lado); }; tira(e, m, .0, .1, .05, rgb(0xf0eee8)); { const V = [q(e, hy(e) + .1, .05), q(m, hy(m) + .1, .05), q(m, hy(m) + .1, -.25), q(e, hy(e) + .1, -.25)]; g.quad(...((m > e) === (sd < 0) ? V : [V[1], V[0], V[3], V[2]]).reverse(), rgb(0xf0eee8), LISOE, LISOE, LISOE, LISOE, [0, 1, 0]); }
        if (sd < 0) for (let i = 0, c = 25; i < c; i++) { const a = lerp(e, m, (i + .1) / c), b2 = lerp(e, m, (i + .9) / c), G2 = DT.at(...P(a, oo)); for (let j = 0; j < 4; j++) { const V = (v, r) => { const u = lerp(a, b2, .5 - .5 * Math.cos(v / 4 * Math.PI) * r); return q(u, hy(u) - .005 - Math.sin(v / 4 * Math.PI) * .11 * r, .045); }, Q2 = [V(j, 1), V(j + 1, 1), V(j + 1, .2), V(j, .2)]; G2.quad(...(sg > 0 ? Q2.reverse() : Q2), rgb(j % 3 ? 0xb4532f : 0xc9683f), pb, pb, pb, pb, lado); } } } }
    DT.at(...P(m, 24)).box(...(([x, zz]) => [x, E + R + .06, zz])(P(m, (o0 + o1) / 2)), D, .13, .28, rgb(0xd7a488), pb, Math.atan2(-EX, -EZ)); }
  // letreiro, ar condicionado, consola de pedra com o mastro e cabos
  { const a = T1 - 31.5, b = T1 - 27.84, p = G + 3.5, q = G + 4.27; f.box(DT, a, b, p, q, .02, .06, rgb(0xe9ead8), 'ftblr'); const Vd = rgb(0x1c4a33); let u = a + .12; for (const [c, l, h] of [['M', .37, .3], ['IRANDA', 1.42, .23], ['C', .32, .3], ['AR', .45, .23]]) { letras(DT, f, c, u, u + l, q - .37, h, .07, Vd, .19); u += l + .07; }
    letras(DT, f, 'NOVOS SEMI NOVOS E USADOS', a + 1.3, b - .16, p + .24, .11, .07, rgb(0x3b7a55), .14); f.box(DT, a + 1.75, b - .5, p + .1, p + .15, .06, .066, rgb(0x5b8f70), 'f'); { const g = f.g(DT), C = [[.16, .1], [.2, .2], [.42, .24], [.6, .36], [.92, .35], [1.12, .22], [1.2, .1]].map(([x, h]) => [f.x(a + x, .068), p + h, f.z(a + x, .068)]); for (let i = 1; i + 1 < C.length; i++) g.tri(C[0], C[i + 1], C[i], rgb(0x4d8a63), pb, pb, pb, [f.nx, 0, f.nz]); disco(f, a + .42, p + .11, .075, .072, Vd, DT, 10); disco(f, a + .98, p + .11, .075, .072, Vd, DT, 10); } }
  arCond(w, f, T1 - 31.05, G + 2.82); f.box(DT, .0, .16, G + 2.42, G + 2.6, .0, .05, rgb(0xd98a3a), 'ftblr'); f.box(DT, .0, .16, G + 2.5, G + 2.54, .05, .055, rgb(0x3b6fb0), 'f');
  { const u = T1 - 26.95, d = .2, x = f.x(u, d), zz = f.z(u, d), g = BT.at(x, zz); for (const [h, r, r2] of [[3.18, .09, .15], [3.62, .15, .2], [4.02, .26, .26]]) DT.at(x, zz).lathe(x, G + h, zz, [[r, 0], [r2, h > 4 ? .16 : .42]], 10, PEDRA, pb); f.box(DT, u - .06, u + .06, G + 3.2, G + 4.15, 0, .2, PEDRA, 'flr'); f.box(DT, u - .2, u + .2, G + 4.86, G + 5, 0, .32, PEDRA, 'ftblr'); DT.at(x, zz).lathe(x, G + 4.15, zz, [[.05, 0], [.045, 4], [.028, 7]], 6, rgb(0x33363a), pb);
    const fio = Q => { const T = w.LT.at(x, zz); for (let i = 0; i + 1 < Q.length; i++) T.push(...Q[i], ...Q[i + 1]); }, W = (t2, h, d2 = .04) => [f.x(T1 - t2, d2), G + h, f.z(T1 - t2, d2)]; fio([W(28.3, 5.3), W(27.1, 5.62), W(26.2, 5.83), W(25.1, 5.6), W(23.45, 4.95), W(22.6, 4.75)]); fio([W(27, 4.3), W(28, 4.42), W(30.2, 4.36), W(31.7, 4.3)]);
    const a = [...W(31.75, 4.3)], [bx, bz] = P(75.9, 26.4), b = [bx, w.H(bx, bz) + 6.6, bz], C = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 1.5 * 4 * k * (1 - k), lerp(a[2], b[2], k)]; }); fio(C); fio(C.map(([p, q, r]) => [p, q + .12, r])); }

  // ---------- por dentro (inventado): oficina com elevador e bancada, e o balcão do stand
  const Q = [[T1 - .24, FR + .24], [T0 + .24, FR + .24], [T0 + .24, TR - .24], [T1 - .24, TR - .24]].map(q => P(...q)), sl = sala(Q, F, Y1 - F, { abertas: [0, 3], cor: DENTRO, piso: rgb(0xa9aba9), pk: 14, H: 1.1, band: rgb(0x9fb0a4), ct: rgb(0xe6e4de), lt: .5, luzes: [[29.4, 18.6], [24.8, 18.6], [29.4, 23.2], [24.8, 23.2], [29.4, 28], [24.8, 28]].map(q => P(...q)), rot: Math.atan2(-EZ, EX), raio: 5 });
  const S = fac(Q[2], Q[1]), B = fac(Q[3], Q[2]), rot = f.rot, em = (t2, o, y, l, h, d, c, T = FT, r = rot) => { const [x, zz] = P(t2, o); caixa(x, y, zz, l, h, d, r, c, T); };
  laje(zona([[T0 + .3, 26.6], [T1 - .3, 26.6], [T1 - .3, 26.7], [T0 + .3, 26.7]]), F + .004, rgb(0xd9b13a), LISO); laje(zona([[T1 - 1.2, 18], [T1 - .4, 18], [T1 - .4, 21.7], [T1 - 1.2, 21.7]]), F + .003, rgb(0x8f918f), LISO);
  // elevador de duas colunas
  for (const t2 of [23.6, 26.4]) { em(t2, 23.6, F, .34, 2.9, .3, AZUL); em(t2, 23.6, F, .6, .05, .7, rgb(0x2b2d30)); for (const sd of [-1, 1]) em(t2 + (t2 < 25 ? .45 : -.45), 23.6 + sd * .55, F + .16, .8, .09, .12, rgb(0xd9b13a), FT, rot + sd * (t2 < 25 ? .5 : -.5)); trava(P(t2 - .1, 23.6), P(t2 + .1, 23.6), F + 2.9, .18); } em(25, 23.6, F + 2.9, 3.1, .14, .3, AZUL);
  // bancada com o painel de ferramentas, na parede sul
  { const a = S.L - (TR - .24 - 26.2), u = v => v - FR - .24, U = (v) => S.L - u(v); movel(S, U(23.6), .35, F, 3.4, .84, .6, rgb(0x44505c)); movel(S, U(23.6), .35, F + .84, 3.5, .06, .7, rgb(0x8a6a48)); trava([S.x(U(21.9), .35), S.z(U(21.9), .35)], [S.x(U(25.3), .35), S.z(U(25.3), .35)], F + .9, .32); S.box(FT, U(25.2), U(22), F + 1.25, F + 2.25, .01, .04, rgb(0x5c6c7a));
    for (let i = 0; i < 11; i++) { const v = U(25) + i * .28, h = .22 + hash(i, 4) * .34; S.box(FT, v, v + .045, F + 2.1 - h, F + 2.1, .04, .06, i % 4 === 1 ? VERMELHO : INOX, 'fblr'); if (i % 2) S.box(FT, v - .03, v + .075, F + 2.05 - h, F + 2.12 - h, .04, .065, INOX); } movel(S, U(24.6), .35, F + .9, .5, .26, .3, VERMELHO); movel(S, U(22.6), .3, F + .9, .22, .3, .22, INOX);
    // pneus empilhados
    for (const [v, k] of [[27.6, 4], [28.4, 3], [29.2, 5]]) { const x = S.x(U(v), .45), zz = S.z(U(v), .45); for (let i = 0; i < k; i++) FT.at(x, zz).lathe(x, F + i * .2, zz, [[.17, 0], [.34, .02], [.36, .1], [.34, .18], [.17, .2]], 14, rgb(0x26282a), pb); } trava([S.x(U(27.4), .45), S.z(U(27.4), .45)], [S.x(U(29.4), .45), S.z(U(29.4), .45)], F + 1, .34);
    for (const [v, c] of [[17.6, 0xc9d4d8], [19.4, 0xe0c9a0]]) quadroParede(S, U(v), F + 1.5, 1.1, .75, rgb(c)); { const v = U(19.4); S.box(FT, v - .3, v + .3, F + 1.75, F + 1.9, .06, .064, VERMELHO, 'f'); S.box(FT, v - .16, v + .14, F + 1.9, F + 2.0, .06, .064, VERMELHO, 'f'); for (const k of [-.2, .2]) disco(S, v + k, F + 1.75, .06, .068, PRETO, FT, 10); } }
  // balcão do stand ao fundo, com secretária, computador, cadeiras e chaveiro
  { const a = 1.5, b = 4.9; balcao(B, a, b, 2.3, F, { D: .6, h: 1.02, c: rgb(0x2f5b45) }); trava([B.x(a, 2.3), B.z(a, 2.3)], [B.x(b, 2.3), B.z(b, 2.3)], F + 1.05, .32); letras(FT, B, 'MIRANDACAR', 1.3, 5.1, F + 2.35, .42, .05, VERDE, .16); movel(B, 4.2, 2.3, F + 1.1, .5, .32, .04, PRETO); movel(B, 4.2, 2.3, F + 1.08, .2, .06, .16, PRETO); movel(B, 2.2, 2.3, F + 1.1, .3, .03, .22, rgb(0xf0ede2));
    B.box(FT, 5.6, 7, F + 1.3, F + 2.1, .01, .05, rgb(0x6d4a30)); for (let i = 0; i < 24; i++) { const u = 5.72 + (i % 8) * .165, y = F + 1.86 - (i / 8 | 0) * .24; if (hash(i, 9) < .8) B.box(FT, u, u + .05, y - .1, y + .03, .05, .07, [VERMELHO, INOX, AZUL, rgb(0xd9b13a)][i % 4], 'fblr'); } televisao(B, 8, F + 1.6, 1);
    for (const u of [6.2, 7.1]) { movel(B, u, .55, F + .42, .5, .07, .5, rgb(0x33383d)); movel(B, u, .32, F + .49, .5, .45, .06, rgb(0x33383d)); movel(B, u, .55, F, .06, .42, .06, INOX); } trava([B.x(6, .5), B.z(6, .5)], [B.x(7.3, .5), B.z(7.3, .5)], F + .5, .25); iuca(...[B.x(8.7, .5), B.z(8.7, .5)], .9, { y: F, r: .2 }); }
  // o carro da montra, entre as janelas e o portão
  { const [x, zz] = P(25.6, 18.2); w.vagas.push([x, zz, Math.atan2(EX, EZ), 1]); }
  { const i = w.T.shops.findIndex(q => q[0] === 'MirandaCar'), u = (uP + uQ) / 2; w.shopAt.push({ so: 1, i, text: 'MirandaCar', type: 'o', f: n, u, a: uP, b: uQ, x: n.x(u, 1.5), z: n.z(u, 1.5), h: Math.atan2(-n.nx, -n.nz), y: F }); }
}

export function mirandacar() { casa(); rua(); }
