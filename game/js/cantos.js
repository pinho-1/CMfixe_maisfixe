// Cantos da vila: pormenores pequenos que se viram ao andar na rua e que não cabem em mais lado nenhum.
import { rgb, lerp, clamp, hash } from './util.js';
import { E } from './mats.js';
import { COR as C, Fac } from './houses.js';
import { w, H, BT, DT, FT, P3, beam, pole, chao, solid, vol, pb } from './places.js';
import { piso, laje } from './entrar.js';
import { passeiosAltos } from './passeioalto.js';
import { chinesa, CHINESA } from './chinesa.js';
import { novobanco, NOVOBANCO } from './novobanco.js';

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

// Central de betão da zona industrial: depósitos deitados debaixo de um telheiro, atrás de uma vedação de chapa verde
function betao() {
  const F = w.B[2380]?.F[0]; if (!F) return; const L = F.L, g = F.gy(L / 2), VD = rgb(0x2f6b4c), AC = rgb(0x8d9290), CZ = rgb(0xb9b6ab), OC = rgb(0xc9a24a), T = g + 5.1, e = E(14);
  F.box(BT, 0, L, g - .5, g + .32, -.08, .12, OC, 'ftb'); for (let u = 0; u < L - .1; u += .5) F.box(DT, u, Math.min(L, u + .44), g + .32, g + 2.3, 0, .05, VD, 'fl'); F.box(DT, 0, L, g + .32, g + 2.3, -.03, 0, VD, 't'); F.plain(DT, 0, L, g + .32, g + 2.3, .005, VD.map(c => c * .75));
  F.box(DT, -.5, L + .5, T, T + .4, -6.4, .5, AC); for (const u of [.3, L / 2, L - .3]) for (const d of [-.2, -5.9]) pole(F.x(u, d), g - .4, F.z(u, d), T - g + .4, .1, VD);
  const N = 14, pr = [[-.55, 0], [-.68, .75], [-1.05, 1.25], [-1.6, 1.5], [-4.6, 1.5], [-5.15, 1.25], [-5.5, .75], [-5.62, 0]], q = BT.at(F.mx, F.mz);
  for (let k = 0; k < 4; k++) {
    const u = 2 + k * (L - 4) / 3, y = g + 2.25, P = (i, a) => { const [d, r] = pr[i], v = u + Math.cos(a) * r; return [F.x(v, d), y + Math.sin(a) * r, F.z(v, d)]; };
    for (let i = 0; i + 1 < pr.length; i++) for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, b = (j + 1) / N * Math.PI * 2, m = (a + b) / 2, c = Math.cos(m), n = i < 3 ? (3 - i) / 3 : i > 3 ? -(i - 3) / 3 : 0, h = Math.sqrt(1 - n * n * .9);
      q.quad(P(i, b), P(i, a), P(i + 1, a), P(i + 1, b), CZ, e, e, e, e, [F.dx * c * h + F.nx * n, Math.sin(m) * h, F.dz * c * h + F.nz * n]); }
    F.box(BT, u - .3, u + .3, y + 1.45, T, -3.3, -2.7, OC, 'fblr'); for (const d of [-1.9, -4.3]) F.box(BT, u - 1.1, u + 1.1, g - .3, y - 1.1, d - .15, d + .15, CZ, 'ftblr');
  }
}

// Quartel do Tronco: fila de chaminés caiadas, grossas, ao longo da parede da rua
function tronco() {
  const B = w.B[131], F = B?.F[2]; if (!F) return; const n = 8, W = C.branco;
  for (let i = 0; i < n; i++) { const u = (i + .5) * F.L / n + 1.1, y = B.eave; F.box(BT, u - .8, u + .8, y - .5, y + 2, -1.05, -.25, W, 'ftlr'); F.box(BT, u - .8, u + .8, y - .5, y + 2, -1.05, -1.05, W, 'b'); F.box(BT, u - .9, u + .9, y + 1.62, y + 1.78, -1.15, -.15, W); F.plain(DT, u - .5, u + .5, y + 1.86, y + 1.94, -.24, PRETO); }
}

// Silveira: a faixa vermelha a toda a largura, por cima das janelas
function silveira() { const B = w.B[2174], F = B?.F[0]; if (F) F.box(BT, -.12, F.L + .12, B.eave - .35, B.eave + 1.15, .02, .3, rgb(0xb3262c)); }

// Portão da quinta no Largo Dr. Alberto Santos: arco caiado com frisos cor de barro, pináculos e portão azul
function quinta() {
  const F = new Fac(w, [867.6, -688.18], [861.55, -689.3]), L = F.L, g = F.gy(L / 2), W = rgb(0xf1ece0), OC = rgb(0xcf9a5c), AZ = rgb(0x2257b8), a = 1.15, b = L - 1.15, m = L / 2, r = (b - a) / 2, K = 20;
  const cima = u => g + 4.35 + .75 * Math.cos((u - m) / (L / 2) * Math.PI / 2) ** 2, vao = u => g + 2.5 + Math.sqrt(Math.max(0, r * r - (u - m) ** 2)) * .62;
  for (const [p, q] of [[0, a], [b, L]]) { F.box(BT, p, q, g - .6, g + 4.35, -.32, .32, W); F.box(BT, p - .06, q + .06, g - .6, g + .55, -.38, .38, OC, 'ftblr'); F.box(BT, p - .08, q + .08, g + 4.2, g + 4.42, -.42, .42, OC); }
  for (let i = 0; i < K; i++) { const p = a + (b - a) * i / K, q = a + (b - a) * (i + 1) / K, c = (p + q) / 2, y = vao(c), t = cima(c); F.box(BT, p, q, y, t, -.3, .3, W, 'ftb'); F.box(BT, p, q, y, t, -.3, -.3, W, 'b'); F.box(BT, p, q, t, t + .14, -.36, .36, OC, 'ftb'); F.box(BT, p, q, y, y + .16, .3, .35, OC, 'fb'); F.box(DT, p, q, g + .1, Math.min(y, g + 2.75), -.04, .04, AZ, 'ft'); }
  const G = new Fac(w, F.q, F.p); for (let i = 0; i < K; i++) { const p = L - b + (b - a) * i / K, q = p + (b - a) / K, c = L - (p + q) / 2; G.box(BT, p, q, vao(c), cima(c), -.3, .3, W, 'f'); G.box(DT, p, q, g + .1, Math.min(vao(c), g + 2.75), 0, .05, AZ, 'f'); }
  for (let u = a; u < b - .05; u += .24) F.plain(DT, u, u + .03, g + .15, g + 2.5, .046, rgb(0x173f8c));
  for (const [u, y] of [[a / 2, g + 4.42], [L - a / 2, g + 4.42], [m, cima(m) + .14]]) BT.at(F.mx, F.mz).lathe(F.x(u), y, F.z(u), [[.24, 0], [.24, .22], [.1, .3], [.1, .42], [.22, .62], [.2, .8], [.04, 1.15], [0, 1.2]], 10, OC, E(14));
  solid(F, 0, L, -.35, .35, g + 4.5);
}


// o muro da quinta começa a seguir ao portão
// Pavilhão Rui Nabeiro, na Rua 25 de Abril: friso azul-petróleo a toda a largura e as letras grandes por cima das janelas
function pavilhao() {
  const B = w.B[1761], F = B?.F[3]; if (!F) return; const L = F.L, E1 = B.eave, m = L / 2, y = F.gy(m) + 3.15;
  F.box(DT, 0, L, y, y + .26, 0, .1, rgb(0x2f7f86), 'ftb'); F.box(BT, m - 6.6, m + 6.6, E1 - .1, E1 + 1.25, -.3, .06, C.branco); F.sign('h_pav', m - 6, m + 6, E1 + .05, E1 + 1.19, .075);
}

// As ruas a pé que descem do castelo: degraus largos de pedra e um corrimão baixo ao meio
const APE = ['Rua Aldeia de Pastor'];   // no mapa vem como rua de carros, mas tem escada
function eixo(nome) {   // a rua do cimo para baixo: ponto e direção a d metros do cimo
  const R = w.T.roads.find(r => w.T.names[r[5]] === nome); if (!R) return null; const P = []; for (let k = 0; k < R[7].length; k += 2) P.push([R[7][k] / 10, R[7][k + 1] / 10]); if (w.T0(...P[0]) < w.T0(...P.at(-1))) P.reverse();
  const S = P.slice(1).map((q, i) => { const p = P[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, l, x: (q[0] - p[0]) / l, z: (q[1] - p[1]) / l }; }), em = d => { for (const s of S) { if (d <= s.l || s === S.at(-1)) return [s, d]; d -= s.l; } };
  return { ponto: (d, v) => { const [s, k] = em(d); return [s.p[0] + s.x * k + s.z * v, s.p[1] + s.z * k - s.x * v]; }, L: S.reduce((a, s) => a + s.l, 0) };   // v: para a esquerda de quem desce
}
function corrimao(e, d0, d1, v, alt) {
  for (let d = d0; d < d1 - 1.5; d += 4.6) { const z = Math.min(d + 4.1, d1), n = 2, T = k => { const [x, y] = e.ponto(lerp(d, z, k), v); return [x, alt(lerp(d, z, k), x, y), y]; }, a = T(0), b = T(1);
    beam(DT, [a[0], a[1] + .92, a[2]], [b[0], b[1] + .92, b[2]], .034, PRETO); for (let i = 0; i <= n; i++) { const p = T(i / n * .94 + .03); pole(p[0], p[1] - .05, p[2], .96, .022, PRETO); } w.addEdge(a[0], a[2], b[0], b[2], Math.max(a[1], b[1]) + .9, .05); }
}
function ladeiras() {
  const chaoRua = (d, x, z) => w.H(x, z);
  { const e = eixo('Rua Aldeia de Pastor'); if (e) {   // escada: cada degrau é um patim comprido, de nível, com a borda de pedra
    const D0 = 4.6, D1 = 25, va = -1.25, vb = 1.25, T = d => { const [x, z] = e.ponto(d, 0); return w.T0(x, z) + .2; }, n = Math.round((T(D0) - T(D1)) / .155), Y = k => lerp(T(D0), T(D1), k / n); let d = D0; const B = [D0];
    for (let k = 1; k < n; k++) { while (d < D1 && T(d) > Y(k)) d += .05; B.push(d); } B.push(D1);
    const nivel = q => { for (let k = 0; k < n; k++) if (q < B[k + 1]) return Y(k); return Y(n); }, dist = (x, z) => { let m = 1e9, r = 0; for (let q = D0 - .5; q <= D1 + .5; q += .1) { const [a, b] = e.ponto(q, 0), h = (a - x) ** 2 + (b - z) ** 2; if (h < m) { m = h; r = q; } } return r; };
    for (let k = 0; k < n; k++) { const Q = [[B[k], va], [B[k], vb], [B[k + 1], vb], [B[k + 1], va]].map(([a, v]) => e.ponto(a, v)), y = Y(k), [p, q] = [Q[3], Q[2]], f = new Fac(w, p, q), s = (f.nx * (Q[0][0] - p[0]) + f.nz * (Q[0][1] - p[1])) > 0 ? -1 : 1; laje(Q, y, rgb(k % 2 ? 0xb5afa3 : 0xaca69a), 10);
      const g = s > 0 ? f : new Fac(w, q, p); g.box(BT, 0, g.L, y - .5, y + .012, -.22, .015, hash(k, 3) > .5 ? PEDRA : LIOZ, 'ft'); }
    piso([e.ponto(D0, va), e.ponto(D0, vb), e.ponto(D1, vb), e.ponto(D1, va)], (x, z) => nivel(dist(x, z))); corrimao(e, D0 + .4, D1 - .3, .3, d => nivel(d)); } }
  { const e = eixo('Rua Vasco Romão'); if (e) corrimao(e, 4, 33, .1, chaoRua); }
}

// diante da JR Barbearia não há quintal: o passeio chega à parede
export function preparaCantos(T) {
  for (const r of T.roads) if (APE.includes(T.names[r[5]])) r[2] = 'pedestrian';
  const jr = q => q[0] === 33254 || q[0] === 33255; T.gw = T.gw.filter(q => !jr(q)); T.gates = T.gates.filter(q => !jr(q));
  const nb = (x, z) => x > 1870 && x < 1960 && z > -1140 && z < -950; T.gw = T.gw.filter(q => !nb(q[1], q[2]) && !nb(q[3], q[4])); T.gates = T.gates.filter(q => !nb(q[2], q[3]));   // o banco dá logo para o passeio da Travessa
  for (const q of T.walls) if (q[1] === 8615 && q[2] === -6893) q.splice(1, 2); }

export const CANTOS = { 2380: { skip: 1 }, ...CHINESA, ...NOVOBANCO };
export function cantos() { for (const f of [carvajais, chafariz, negras, arvoredo, betao, tronco, silveira, quinta, chinesa, novobanco, pavilhao, ladeiras, passeiosAltos]) f(); }
