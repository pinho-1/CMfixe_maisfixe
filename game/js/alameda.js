import { w, BT, DT, pb, beam, pole, chao, sebe } from './places.js';
import { rgb, lerp, hash, TAU } from './util.js';
import { LISO } from './casco.js';
import { letras } from './letras.js';
import { fac, piso, movel, trava, caixa, sinal, disco } from './entrar.js';

// Largo da entrada do estádio, na Alameda dos Bombeiros Voluntários, a partir da fotografia: chão de pedra irregular com faixas de cantaria, o monumento aos bombeiros e a entrada branca do Estádio Cap. César Correia com portão aberto para os arredores do estádio.
const BRANCO = rgb(0xf8f9fb), BRANCOE = rgb(0xe6e8ea), VERM = rgb(0xd8443c), PEDRA = rgb(0xd4cec5), FAIXA = rgb(0xb9ab97), LETRA = rgb(0xa8acab), PRETO = rgb(0x24272a), CINZA = rgb(0x8d9396), MADEIRA = rgb(0x6d4a34), VERDEP = rgb(0x214a32), AMARELO = rgb(0xdcc25a), BETAOC = rgb(0xc8c4ba);
const px = (f, u, d) => [f.x(u, d), f.z(u, d)], PA = [510.9, -54.9], PB = [534.28, -41.4], LARGO = [[504.5, -39.05], [528.35, -27.2], [533.55, -38.6], [534.6, -40.7], [533.6, -41.4], [522.9, -47.97], PA, [509.75, -53.7]];
const dentro = (x, z, P) => { let r = false; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (p[1] > z !== q[1] > z && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) r = !r; }); return r; };

// as árvores e palmeiras que o mapa punha no largo saem (na fotografia só há duas) e acertam-se os passadiços e a casa 2883 junto ao recinto:
// - remove a metade Este da casa 2883 (lado do recinto) e apaga o passadiço das suas traseiras (road[593]);
// - remove o antigo troço sul desalinhado do road[595] e liga o passadiço diretamente à boca aberta do portão principal;
// - prolonga o passadiço a NO/Norte por trás da bancada Norte (passando na Rouparia e no Túnel Norte) e liga ao Portão Norte.
export function preparaAlameda(T) {
  T.trees = T.trees.filter(([x, z]) => !dentro(x / 10, z / 10, LARGO) && Math.hypot(x / 10 - 528, z / 10 + 30) > 2.4 && Math.hypot(x / 10 - 536.4, z / 10 + 26.2) > 2.5);
  // remove a metade Este (traseira para o estádio) da casa 2883 à esquerda da entrada
  if (T.b[2883]) T.b[2883][4] = [5236, -860, 5316, -838, 5335, -969, 5265, -984];
  const addNode = (x, z) => T.nodes.push([Math.round(x * 10), Math.round(z * 10)]) - 1;
  const flat10 = pts => pts.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]);
  // 1) Passadiço de entrada (road[595]): remove o troço a vermelho (536.2,-38.3 -> 538.8,-48.7 -> 540.9,-61.0) e nasce no portão aberto!
  if (T.roads[595]) {
    const nEnt = addNode(526.2, -50.2);
    T.roads[595] = [nEnt, T.roads[595][1], 'footway', 18, 0, -1, 0, flat10([
      [526.2, -50.2], [528.1, -53.6], [532.0, -57.6], [537.5, -61.5], [543.1, -65.7], [547.5, -72.0], [559.4, -85.8]
    ]), 5];
  }
  // 2) Recorta a ponta morta do road[684] (579.3,-154.9) e acrescenta o novo passadiço curvo a NO/Norte atrás da bancada Norte!
  if (T.roads[684]) {
    const nNW = addNode(570.1, -151.8);
    T.roads[684] = [T.roads[684][0], nNW, 'footway', 18, 0, -1, 0, flat10([
      [581.4, -100.0], [570.9, -130.1], [571.2, -135.8], [571.2, -144.5], [570.1, -151.8]
    ]), 5];
    const nNE = addNode(642.5, -201.1);
    T.roads.push([nNW, nNE, 'footway', 18, 0, -1, 0, flat10([
      [570.1, -151.8], [569.6, -158.5], [572.6, -168.0], [579.2, -174.5], [586.5, -179.8],
      [596.8, -187.4], [607.2, -192.6], [615.6, -195.5], [628.2, -199.6], [642.5, -201.1]
    ]), 5]);
    // 3) Ligação do Portão Norte (Rua Dom Dinis) ao passadiço Norte / Túnel Norte
    const nNG0 = addNode(620.6, -218.5), nNG1 = addNode(615.6, -195.5);
    T.roads.push([nNG0, nNG1, 'footway', 18, 0, -1, 0, flat10([
      [620.6, -218.5], [619.8, -216.9], [618.2, -208.0], [615.6, -195.5]
    ]), 5]);
  }
  // 4) Remove o passadiço das traseiras da casa 2883 (road[593]) — feito no fim para não deslocar os índices acima!
  if (T.roads[593]) T.roads.splice(593, 1);
}

// plano inclinado por três pontos [x, y, z]
const plano = (a, b, c) => { const ux = b[0] - a[0], uz = b[2] - a[2], uy = b[1] - a[1], vx = c[0] - a[0], vz = c[2] - a[2], vy = c[1] - a[1], D = ux * vz - uz * vx, gx = (uy * vz - uz * vy) / D, gz = (ux * vy - uy * vx) / D, l = Math.hypot(gx, 1, gz); return { y: (x, z) => a[1] + (x - a[0]) * gx + (z - a[2]) * gz, n: [-gx / l, 1 / l, -gz / l] }; };
// chapa recortada de pé, com as duas faces e a espessura: pontos [u, altura] na parede f
function chapa(f, P, y, e, cor) {
  const g = f.g(DT), V = (p, d) => [f.x(p[0], d), y + p[1], f.z(p[0], d)], A = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), Q = A > 0 ? [...P].reverse() : P, escura = cor.map(v => v * .8);
  for (const t of w.ear(Q)) { const [a, b, c] = t.map(i => Q[i]); for (const s of [1, -1]) g.tri(V(a, e * s), V(b, e * s), V(c, e * s), cor, pb, pb, pb, [f.nx * s, 0, f.nz * s]); }
  Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, m = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; g.quad(V(p, e), V(q, e), V(q, -e), V(p, -e), escura, pb, pb, pb, pb, [f.dx * m[0], m[1], f.dz * m[0]]); });
}

function monumento() {
  // base branca inclinada, com a frase
  const y = (x, z) => w.T0(x, z) + .18, A = [514.8, -38.7], B = [516.95, -42.6], C = [521.35, -39.25], D = [521, -38.1], E = [516.75, -38.3], pl = plano([A[0], y(...A) + .07, A[1]], [D[0], y(...D) + .07, D[1]], [B[0], y(...B) + .42, B[1]]), P = [A, B, C, D, E], Y = p => pl.y(...p), e = { aF: [0, 0, 0, LISO], aB: [0, 0, 0, .5] }, V = p => [p[0], Y(p), p[1]], g = BT.at(518, -40);
  for (const [a, b, c] of [[A, B, E], [B, C, E], [C, D, E]]) g.tri(V(a), V(b), V(c), BRANCO, e, e, e, pl.n); P.forEach((p, i) => { const q = P[(i + 1) % 5]; fac(q, p).wall(0, Math.hypot(q[0] - p[0], q[1] - p[1]), y(...q) - .4, y(...p) - .4, Y(q), Y(p), 0, BRANCOE, LISO); }); piso(P, (x, z) => pl.y(x, z));
  { const O = [516.38, -40.35], F = [520.35, -38.72], l = Math.hypot(F[0] - O[0], F[1] - O[1]), U = [(F[0] - O[0]) / l, (F[1] - O[1]) / l], N = [U[1], -U[0]], M = ([u, v, d]) => { const x = O[0] + U[0] * u + N[0] * v, z = O[1] + U[1] * u + N[1] * v; return [x, pl.y(x, z) + .004 + d, z]; }, G = DT.at(518, -40); letras({ at: () => ({ quad: (a, b, c, d, k, e1, e2, e3, e4) => G.quad(M(a), M(b), M(c), M(d), k, e1, e2, e3, e4, pl.n) }) }, { x: u => u, z: (u, d) => d }, 'OUTROS CONSEGUEM SÊ-LO PELOS SEUS FEITOS', 0, l, 0, .2, .006, rgb(0x8b8d8a), .16); }
  // chamas vermelhas com o recorte do bombeiro, e atrás a figura branca
  const p0 = [517.5, -41.6], p1 = [518.95, -40.35], f = fac(p0, p1), k = f.L / 352, h0 = Math.min(Y(p0), Y(p1)) - .05, T = L => L.map(([X, Z]) => [(X - 520) * k, (846 - Z) * k]);
  chapa(f, T([[528, 846], [523, 760], [518, 640], [514, 560], [510, 515], [500, 465], [514, 490], [530, 517], [545, 490], [554, 450], [558, 405], [552, 365], [572, 392], [586, 425], [596, 395], [590, 340], [612, 365], [628, 415], [640, 400], [636, 350], [646, 310], [658, 282], [664, 325], [676, 358], [684, 335], [686, 300], [698, 268], [702, 310], [710, 350], [720, 322], [718, 290], [728, 262], [738, 300], [746, 335], [762, 318], [768, 295], [790, 282], [782, 318], [786, 350], [800, 382], [810, 345], [832, 312], [826, 350], [830, 385], [836, 440], [851, 455], [846, 490], [857, 520], [853, 560], [862, 600], [860, 650], [872, 700], [866, 760], [872, 846], [812, 846], [790, 800], [742, 770], [722, 720], [714, 610], [738, 582], [742, 552], [758, 535], [757, 508], [738, 498], [738, 452], [722, 430], [700, 428], [686, 446], [682, 492], [650, 508], [628, 545], [620, 575], [640, 600], [634, 660], [622, 720], [612, 780], [604, 825], [622, 838], [604, 846]]), h0, .035, VERM);
  { const t = fac(px(f, .02, -.2), px(f, f.L, -.2)); chapa(t, T([[636, 838], [632, 760], [640, 690], [634, 610], [618, 580], [626, 540], [648, 508], [688, 494], [680, 482], [688, 442], [704, 446], [712, 438], [734, 452], [730, 490], [722, 502], [742, 520], [742, 548], [756, 534], [760, 512], [748, 502], [740, 516], [752, 545], [738, 580], [716, 606], [724, 700], [724, 770], [712, 838]]), h0, .03, BRANCO); trava(px(f, .1, -.1), px(f, f.L - .1, -.1), h0 + 3, .22); }
  { const [x, z] = px(f, 1.32, .32), Yb = Y([x, z]), C = [0xc8262c, 0xe9e2d0, 0xb01d24, 0xf2efe6, 0x4f7a3a, 0xd9b84a].map(rgb), G = DT.at(x, z); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .28 * Math.sqrt((i + .5) / 46), v = .16 + .3 * (i / 46) + hash(i) * .1, X = x + f.dx * Math.cos(a) * r + f.nx * (Math.sin(a) * r * .6), Z = z + f.dz * Math.cos(a) * r + f.nz * (Math.sin(a) * r * .6), R = .05 + hash(i, 3) * .025; G.lathe(X, Yb + v - .06, Z, [[0, 0], [R, R * .7], [R * .7, R * 1.5], [0, R * 1.8]], 6, C[v < .3 ? (hash(i, 7) < .7 ? 0 : 2) : hash(i, 7) * 6 | 0], pb); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; beam(DT, [x, Yb + .02, z], [x + Math.cos(a) * .3, Yb + .16, z + Math.sin(a) * .22], .014, rgb(0x4a6b34)); } }
  // os dois pilares de topo cortado e o tubo
  const q1 = [518.15, -42.05], q2 = [520.35, -39.95], t = fac(q1, q2); for (const [i, q] of [q1, q2].entries()) { const u = i ? t.L : 0, a = .24, b = .3, V = (s, d, h) => [t.x(u + s * a, d * b), h, t.z(u + s * a, d * b)], y0 = Y(q) - .3, h1 = Y(q) + 4.15 - i * .05, h2 = h1 + .34, G = BT.at(...q), s4 = { aF: [0, 0, 0, LISO], aB: [0, 0, 0, .5] }, Q = (a, b, c, d, n) => G.quad(a, b, c, d, BRANCO, s4, s4, s4, s4, n); Q(V(-1, 1, y0), V(1, 1, y0), V(1, 1, h1), V(-1, 1, h1), [t.nx, 0, t.nz]); Q(V(1, -1, y0), V(-1, -1, y0), V(-1, -1, h2), V(1, -1, h2), [-t.nx, 0, -t.nz]); Q(V(1, 1, y0), V(1, -1, y0), V(1, -1, h2), V(1, 1, h1), [t.dx, 0, t.dz]); Q(V(-1, -1, y0), V(-1, 1, y0), V(-1, 1, h1), V(-1, -1, h2), [-t.dx, 0, -t.dz]); Q(V(-1, 1, h1), V(1, 1, h1), V(1, -1, h2), V(-1, -1, h2), [t.nx * .5, .85, t.nz * .5]); trava(px(t, u - .1, 0), px(t, u + .1, 0), h1, .26); }
  { const h = Y(q1) + 3.6, a = px(t, -.62, 0), b = px(t, t.L + .62, 0); beam(DT, [a[0], h, a[1]], [b[0], h + .1, b[1]], .055, rgb(0xd3e0d9)); }
}

export function alameda() {
  const f = fac(PA, PB), bk = fac(PB, PA), L = f.L, P = (u, d) => px(f, u, d);
  // ---------- chão: pedra irregular clara, faixas de cantaria e caminho exterior para os arredores do estádio
  const PORTICO = [P(12.8, -2.25), P(12.8, .35), P(20.0, .35), P(20.0, -2.25)].reverse();
  const PASSAGEM = [P(13.95, -4.15), P(13.95, -2.15), P(17.15, -2.15), P(17.15, -4.15)].reverse();
  const FAIXA_D = [P(11.3, -.4), P(11.3, .45), P(27.6, .45), P(27.6, -.4)].reverse();
  for (const Q of [LARGO, PORTICO, PASSAGEM, FAIXA_D]) { w.fill([Q]); chao(Q, 25, PEDRA, .19, p => ({ aA: [p[0] + 500, p[1] + 500, 99, 2.4], aK: 25 })); }
  const faixa = (P, L = .26) => { for (let i = 0; i + 1 < P.length; i++) { const f = fac(P[i], P[i + 1]), n = Math.max(1, Math.round(f.L / 1.1)); for (let k = 0; k < n; k++) { const a = f.L * k / n + .008, b = f.L * (k + 1) / n - .008; chao([[a, -L / 2], [a, L / 2], [b, L / 2], [b, -L / 2]].map(q => px(f, ...q)).reverse(), 16, FAIXA.map(v => v * (.94 + hash(k, i) * .12)), .215); } } };
  faixa([[505.9, -39.9], [526.1, -29.85]], .3); faixa([[513.95, -52.95], [514.75, -38.85]]); faixa([[517, -38.25], [520.1, -36.85], [523.1, -34.65], [525.5, -33], [526.1, -29.95]]); faixa([[518.4, -50.4], [519.05, -43.2]]); faixa([[521.4, -39.1], [523.9, -37.6], [526.1, -35.6], [529.6, -30.4]]);
  { const c = [519.9, -34.9]; chao(Array.from({ length: 24 }, (_, i) => [c[0] + Math.cos(i / 24 * TAU) * .95, c[1] - Math.sin(i / 24 * TAU) * .95]).reverse(), 16, rgb(0xc9c4b9), .216); for (const q of [[522.6, -35.6], [524.3, -33.9]]) chao(Array.from({ length: 16 }, (_, i) => [q[0] + Math.cos(i / 16 * TAU) * .3, q[1] - Math.sin(i / 16 * TAU) * .3]).reverse(), 16, rgb(0x6d6a63), .218); }
  monumento();
  for (const [x, z, k, e] of [[516.6, -47.3, 10, .56], [523.95, -36.5, 10, .54]]) { chao([[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]].map(q => [x + q[0], z + q[1]]).reverse(), 16, rgb(0x9a6b4c), .216); w.extraTrees.push([x, k, z, e]); }

  // ---------- muro branco e pórtico de entrada do estádio (sem interior)
  const U0 = 11.4, U1 = 23.9, D1 = -2.2, D2 = -3.8, G0 = w.T0(...P(16, 0)) + .18, YT = G0 + 3.35, YB = G0 + 2.42, YG = G0 + 2.35, M = G0 + 2.0;
  const blk = (u0, u1, d0, d1, a, b, c = BRANCO, faces = 'ftblrk') => {
    const fs = faces.replace('k', '');
    if (fs) f.box(BT, u0, u1, a, b, d0, d1, c, fs);
    if (faces.includes('k')) bk.box(BT, L - u1, L - u0, a, b, -d1, -d0, c, 'f');
  };
  // muro branco à esquerda
  blk(0, U0 + .02, -.37, -.15, G0 - 1.2, M, BRANCO, 'ftlk');
  trava(P(0, -.26), P(U0, -.26), M, .13);
  // pilar esquerdo, plinto lateral, viga frontal com o nome e bloco maciço da direita
  blk(U0, 12.85, D1, 0, G0 - 1.2, YT, BRANCO, 'ftlr');
  blk(12.85, 13.18, -1.25, -.78, G0 - .3, G0 + .5, BRANCO, 'ftrk');
  blk(12.85, 19.95, -.45, 0, YB, YT, BRANCO, 'ftbk');
  letras(DT, f, 'ESTÁDIO CAP. CÉSAR CORREIA', 12.92, 19.88, YB + .27, .38, .011, LETRA, .2);
  blk(19.95, U1, D1, 0, G0 - 1.2, YT, BRANCO, 'ftlr');
  blk(19.95, U1, D2, D1, G0 - 1.2, YT, BRANCO, 'trk');
  disco(f, U1 - .48, w.H(...P(U1 - .48, .1)) + .22, .075, .008, PRETO, DT, 12);
  // parede recuada com passagem aberta do portão e quatro pequenas aberturas com grelha
  blk(U0, 12.85, D2, D1, G0 - 1.2, YT, BRANCO, 'tlk');
  blk(12.85, 14.0, D2, D1, G0 - 1.2, YT, BRANCO, 'ftrk');
  blk(14.0, 17.1, D2, D1, YG, YT, BRANCO, 'ftbk');
  blk(17.1, 19.95, D2, D1, G0 - 1.2, YT, BRANCO, 'ftlk');
  for (const u of [17.72, 18.36, 19.0, 19.64]) {
    const w0 = u - .14, w1 = u + .14, y0 = G0 + .96, y1 = G0 + 1.26;
    f.plain(DT, w0, w1, y0, y1, D1 + .005, rgb(0x8a8f8c));
    f.box(DT, w0 - .02, w1 + .02, y1, y1 + .025, D1, D1 + .022, rgb(0xd0d4d2), 'ftblr');
    f.box(DT, w0 - .025, w1 + .025, y0 - .025, y0, D1, D1 + .03, rgb(0xd8dcd9), 'ftblr');
    f.box(DT, w0 - .02, w0, y0, y1, D1, D1 + .02, rgb(0xd4d8d6), 'flr');
    f.box(DT, w1, w1 + .02, y0, y1, D1, D1 + .02, rgb(0xd4d8d6), 'flr');
    for (let i = 1; i <= 4; i++) { const x = lerp(w0, w1, i / 5); f.box(DT, x - .01, x + .01, y0, y1, D1 + .006, D1 + .016, rgb(0xdfe3e0), 'flr'); }
  }
  // colisões do pórtico (passagem u = 14.0..17.1 totalmente livre)
  trava(P(U0, -.1), P(12.85, -.1), YT, .12);
  trava(P(U0 + .1, 0), P(U0 + .1, D2), YT, .12);
  trava(P(12.75, 0), P(12.75, D1), YT, .12);
  trava(P(12.85, D1 - .1), P(14.0, D1 - .1), YT, .12);
  trava(P(13.9, D1), P(13.9, D2), YT, .12);
  trava(P(U0, D2 + .1), P(14.0, D2 + .1), YT, .12);
  trava(P(17.2, D1), P(17.2, D2), YT, .12);
  trava(P(17.1, D1 - .1), P(19.95, D1 - .1), YT, .12);
  trava(P(17.1, D2 + .1), P(U1, D2 + .1), YT, .12);
  trava(P(20.05, 0), P(20.05, D1), YT, .12);
  trava(P(19.95, -.1), P(U1, -.1), YT, .12);
  trava(P(U1 - .1, 0), P(U1 - .1, D2), YT, .12);

  // ---------- portão metálico verde-escuro de duas folhas abertas para dentro
  { const y0 = G0 + .06, h = 1.9, hd = -2.75, Wf = 1.48, cs = .139, sn = .99;
    movel(f, 14.04, hd, G0 - .1, .07, YG - G0 + .1, .07, VERDEP, DT);
    movel(f, 17.06, hd, G0 - .1, .07, YG - G0 + .1, .07, VERDEP, DT);
    const folhaPortao = (a, b) => {
      const g = fac(a, b), l = g.L, t = .045;
      movel(g, l / 2, 0, y0, l, t, t, VERDEP, DT);
      movel(g, l / 2, 0, y0 + h - t, l, t, t, VERDEP, DT);
      movel(g, t / 2, 0, y0, t, h, t, VERDEP, DT);
      movel(g, l - t / 2, 0, y0, t, h, t, VERDEP, DT);
      movel(g, l / 2, 0, y0 + h * .24, l - t * 2, .022, .026, VERDEP, DT);
      movel(g, l - .09, 0, y0 + .86, .1, .24, .052, VERDEP, DT);
      movel(g, l - .09, 0, y0 + .96, .03, .08, .08, PRETO, DT);
      const cores = [AMARELO, VERDEP, BRANCO, VERDEP, VERDEP, BRANCO, VERDEP, AMARELO, VERDEP, BRANCO];
      for (let i = 0; i < cores.length; i++) {
        const u = lerp(.12, l - .14, i / (cores.length - 1)), c = cores[i], gr = c === VERDEP ? .018 : .026;
        movel(g, u, 0, y0 + t, gr, h - t * 2, gr, c, DT);
      }
      trava(a, b, y0 + h, .04);
    };
    folhaPortao(P(14.08, hd), P(14.08 + Wf * cs, hd - Wf * sn));
    folhaPortao(P(17.02, hd), P(17.02 - Wf * cs, hd - Wf * sn));
  }

  // ---------- estrutura coberta com vedação metálica imediatamente à direita do pórtico
  { const R0 = U1, R1 = 27.5, yBase = G0 + .25, yMesh = 1.25;
    blk(R0, R1, -.34, -.06, G0 - 1.2, yBase, BETAOC, 'ftrk');
    blk(R0, R1 + .05, -2.45, -.04, YT - .28, YT - .06, BRANCO, 'ftblrk');
    for (const u of [R0 + .16, (R0 + R1) / 2, R1 - .08]) for (const d of [-.2, -2.3]) movel(f, u, d, G0 - .6, .1, YT - .26 - (G0 - .6), .1, BRANCOE, DT);
    w.railRun(...P(R0 + .16, -.2), ...P(R1 - .08, -.2), 0, yMesh, 'mesh', 1.4, rgb(0xc2c7c8), DT, yBase);
    for (const y of [yBase + .04, yBase + yMesh + .02]) beam(DT, [P(R0 + .16, -.2)[0], y, P(R0 + .16, -.2)[1]], [P(R1 - .08, -.2)[0], y, P(R1 - .08, -.2)[1]], .024, BRANCO);
    for (const y of [G0 + .65, G0 + 1.05, G0 + 1.45, G0 + 1.85]) beam(DT, [P(R0 + .18, -1.1)[0], y, P(R0 + .18, -1.1)[1]], [P(R1 - .1, -1.1)[0], y, P(R1 - .1, -1.1)[1]], .022, BRANCOE);
    trava(P(R0, -.2), P(R1, -.2), yBase + yMesh + .1, .1);
  }
  // sebe aparada atrás da zona direita, visível pelo portão aberto sem interferir com o caminho
  sebe(...P(20.6, -6.8), 4.4, .75, 1.15, f.rot);

  // ---------- vedação branca curta junto ao canto direito do pórtico (o resto do fecho Sul segue pelo gradeamento 3D em estadio_extra.js)
  for (const V of [[P(27.5, -.2), [535.3, -41.7]]]) { let o; for (let i = 0; i + 1 < V.length; i++) { const e = fac(V[i], V[i + 1]), n = Math.max(1, Math.round(e.L / 2)); for (let k = i ? 1 : 0; k <= n; k++) { const q = px(e, e.L * k / n, 0), h = w.H(...q); pole(q[0], h - .1, q[1], 1.2, .035, BRANCO, DT, 6); if (o) for (const s of [.25, .62, 1.05]) beam(DT, [o[0], o[2] + s, o[1]], [q[0], h + s, q[1]], .022, BRANCO); o = [...q, h]; } trava(V[i], V[i + 1], w.H(...V[i]) + 1.1, .05); } }
  // ---------- à esquerda: abrigo baixo com chapa, postes e as copas por trás do muro
  { const q = fac([510.75, -52.15], [512.6, -51.1]), h = w.H(...px(q, 1, 0)), m = q.L / 2; movel(q, m, 0, h + 1.46, 2.9, .06, 1.15, CINZA, DT); movel(q, m - .25, 0, h + .12, 1.15, 1.34, .5, BRANCO, DT); movel(q, m + .95, 0, h, .16, 1.46, .8, CINZA, DT); movel(q, m - 1.2, 0, h, .06, 1.46, .06, CINZA, DT); trava(q.p, q.q, h + 1.5, .3); }
  for (const [x, z, h, r, c] of [[509.95, -52.4, 7.6, .14, 0xb5aa98], [513.4, -56.2, 7.2, .1, 0x6d4a34]]) { const b = w.H(x, z); DT.at(x, z).lathe(x, b - .2, z, [[r, 0], [r * .62, h]], 8, rgb(c), pb); trava([x - .05, z], [x + .05, z], b + h, r); }
  for (const [u, d, k, e] of [[2.2, -4, 10, .62], [5.6, -5.2, 0, 1.05], [9.4, -4.2, 10, .55], [12, -7, 0, .9], [12.0, -13.5, 10, .8], [22.8, -10.5, 10, .95]]) { const [x, z] = P(u, d); w.extraTrees.push([x, k, z, e]); }
  // ---------- à direita: sinal, contentores e vedação de madeira
  { const [x, z, a] = [525.5, -29.55, Math.atan2(-.7, .7)], h = w.H(x, z) + 2.2, V = (u, v) => [x + u * Math.cos(a) + .058 * Math.sin(a), h + v, z - u * Math.sin(a) + .058 * Math.cos(a)]; sinal(x, z, a, VERM, { h: 2.2, aro: rgb(0x2450a4) }); beam(DT, V(-.17, .17), V(.17, -.17), .022, VERM); }
  { const q = fac([535.6, -27.6], [541.6, -24.55]), h = u => w.H(...px(q, u, 0)); for (let i = 0; i < 7; i++) { const u = .5 + i * .82, [x, z] = px(q, u, 0), b = h(u); caixa(x, b, z, .72, .78, .74, q.rot, rgb(0x3d4144), DT); caixa(x, b + .78, z, .66, .12, .68, q.rot, [rgb(0x2f5fb0), rgb(0x4a4f52), rgb(0x3f8a4a), rgb(0xd9b02c)][i % 4], DT); caixa(...[px(q, u, .385)[0], b + .42, px(q, u, .385)[1]], .4, .16, .02, q.rot, PRETO, DT); } trava(px(q, .2, 0), px(q, 5.7, 0), h(3) + .9, .36);
    const c = fac(px(q, -.4, -1.35), px(q, 7.2, -1.35)); for (let i = 0; i <= 5; i++) { const [x, z] = px(c, c.L * i / 5, 0), b = w.H(x, z); pole(x, b - .1, z, 1.35, .06, MADEIRA, DT, 6); if (i) for (const s of [.3, .62, .94, 1.16]) { const [X, Z] = px(c, c.L * (i - 1) / 5, 0); beam(DT, [X, w.H(X, Z) + s, Z], [x, b + s + (hash(i, s) - .5) * .06, z], .045, MADEIRA); } } trava(c.p, c.q, w.H(...c.p) + 1.2, .08); }

  w.entradaEstadio = { x: P(15.55, 1)[0], z: P(15.55, 1)[1] };
}
