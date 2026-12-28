// Praça Multimodal (Praça da Liberdade) e o Parque da Liberdade, o estacionamento que fica por baixo dela.
// A praça é um tabuleiro de nível: a nascente está à altura da rua, do lado do jardim sobe-se por uma escada
// e na Rua Doutor Agrela há um piso inteiro por baixo, com as entradas dos carros.
// Medidas da praça em metros: u para nascente ao longo da frente do jardim, v para dentro (sul). O canto (0, 0) é o do jardim com a Rua Doutor Agrela.
import { rgb, lerp, clamp, hash } from './util.js';
import { COR as C, Fac } from './houses.js';
import { w, BT, DT, FT, X, pb, bx, pole, beam, chao, sebe } from './places.js';
import { letras } from './letras.js';

const OX = -21, OZ = -192, DX = .843, DZ = .538;
const P = (u, v) => [OX + DX * u - DZ * v, OZ + DZ * u + DX * v], uv = (x, z) => [(x - OX) * DX + (z - OZ) * DZ, (z - OZ) * DX - (x - OX) * DZ], ROT = -Math.atan2(DZ, DX);
const fac = (u0, v0, u1, v1) => new Fac(w, P(u0, v0), P(u1, v1));
const NIVEL = 47.42, ALTO = NIVEL + .18, BAIXO = ALTO - 3.05, TECTO = ALTO - .5;                       // relevo, piso da praça, chão e tecto do estacionamento
const TOPO = [[4.5, 1.2], [45, 1.2], [45, 3.5], [50.5, 3.5], [50.5, 1.2], [58, 1.6], [69, 2.6], [73.2, 5], [74, 11.2], [73.6, 34.5], [59, 41.2], [43, 50.2], [40.6, 52.6], [36.5, 39.6], [4.5, 39.6]];
const ILHA = [[1, -9.6], [30, -9.6], [28.6, -10.1], [1.5, -15.6]];                                        // passeio entre a rua e os telheiros
const G = { u0: 4.5, u1: 54, v0: 1.2, v1: 35 }, ESC = [45, 50.5, 1.2, 3.5], POCO = [54, 66, 22, 26.6], FUNDO = 59;   // estacionamento, escada da rua, abertura da escada de baixo
const ENTRA = [[6.4, 12.2], [23.2, 28.8]], PORTA = [32.4, 34.4];                                          // vãos dos carros e porta dos peões, na Rua Doutor Agrela
const dentro = (x, z, Q) => w.inPoly(x, z, Q), em = (u, v, [a, b, c, d]) => u >= a && u <= b && v >= c && v <= d;

// ---------- relevo: as ruas à volta descem para poente; por baixo da praça a malha do terreno fica abaixo do estacionamento
const COTAS = [[-14, -214, -2.35], [-22, -200, -2.75], [-30, -186, -2.95], [-38, -172, -3], [-46, -158, -3], [-54, -144, -2.95], [-59, -130, -2.7], [-45, -127, -2.1], [-27, -118, -.85], [-20, -118, -.5], [-13, -122, -.2], [-15, -136, 0], [6, -121, 0], [25, -118, 0], [36, -135, 0], [40, -148, -.1],
  [-2, -203, -2.1], [8, -192, -1.75], [18, -182, -1.45], [25, -172, -1.2], [33, -166, -.8], [48, -165, -.35], [60, -164, -.1], [-24, -192, -2.85], [-10, -186, -2.35], [6, -176, -1.65], [-38, -156, -2.95]];
export function relevo(hh, N, x0, z0, cel) {
  const o = (i, j) => j * (N + 1) + i, malha = hh.slice(), perto = (x, z) => { const [u, v] = uv(x, z); return Math.hypot(Math.max(0, -u - 6, u - 76), Math.max(0, -v - 20, v - 52)); };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = x0 + i * cel, z = z0 + j * cel, d = perto(x, z); if (d > 26) continue;
    let s = 0, t = 0; for (const [a, b, c] of COTAS) { const q = 1 / (((a - x) ** 2 + (b - z) ** 2) ** 1.7 + 1); s += q; t += q * c; }
    const k = clamp(1 - d / 26, 0, 1); hh[o(i, j)] = lerp(hh[o(i, j)], NIVEL + t / s, k * k * (3 - 2 * k)); malha[o(i, j)] = hh[o(i, j)];
  }
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [u, v] = uv(x0 + i * cel, z0 + j * cel); if (u > G.u0 - 12 && u < POCO[1] + 9 && v > G.v0 - 12 && v < G.v1 + 12) malha[o(i, j)] = Math.min(malha[o(i, j)], BAIXO - .5); }
  return malha;
}
// o que vinha do mapa para este sítio e agora é feito aqui
export function limpa(T) {
  const fora = (x, z) => { const [u, v] = uv(x, z); return !(u > 0 && u < 75.5 && v > -1 && v < 36.8 || u > 36 && u < 75 && v > 0 && v < 41 || u > 0 && u < 40 && v > -16.6 && v < 0); };
  T.areas = T.areas.filter(([k, r]) => k !== 15 || Math.hypot(r[0] / T.q + T.x0 + 9, r[1] / T.q + T.z0 + 140.4) > 1);
  for (const k of ['bench', 'trees', 'eco']) T[k] = T[k].filter(b => fora(b[0] / 10, b[1] / 10));
  T.walls = T.walls.filter(([, a, b, c, d]) => fora((a + c) / 20, (b + d) / 20)); T.gw = T.gw.filter(([, a, b, c, d]) => fora((a + c) / 20, (b + d) / 20)); T.gates = T.gates.filter(([, , a, b, c, d]) => fora((a + c) / 20, (b + d) / 20)); T.fim = T.fim.filter(([, , x, z]) => fora(x / 10, z / 10));
  // a rua entre os telheiros e o passeio das tipuanas: um só sentido, estreita, sem passar por cima dos lugares
  const no = T.nodes.findIndex(n => n && Math.hypot(n[0] + 177, n[1] + 1949) < 3), d = p => P(...p).map(v => Math.round(v * 10)); if (no < 0) return;
  [T.nodes[no][0], T.nodes[no][1]] = d([2.4, -7.4]); for (const r of T.roads) { const fim = r[1] === no; if (!fim && r[0] !== no) continue; const Q = r[7]; r[3] = 36; r[6] = 1; r[7] = fim ? [Q[0], Q[1], ...d([2.4, -7.4])] : [...d([2.4, -7.4]), ...d([20, -7.5]), ...d([38, -7.6]), Q[Q.length - 2], Q[Q.length - 1]]; }
}

// ---------- cores
const BETAO = rgb(0xb3afa4), BETAOC = rgb(0xc3bfb4), LETRA = rgb(0x9a968c), GRANITO = rgb(0xc3c4c1), LAJETA = rgb(0xcfc7b6), ORLA = rgb(0x85837d), FERRO = rgb(0x24272a), BRANCO = rgb(0xf0f0ec), LONA = rgb(0xe9dcc0), ACO = rgb(0x9aa0a2), CIM = rgb(0x8f8d87), CUBO = rgb(0x8d877f), LUZ = [1, .97, .9, 0];
export const PRACALIB = { 1375: { bare: 1, one: 1, nochim: 1, h: 5, wall: C.branco, wk: 0, band: rgb(0xb9b7b0), bh: .35, roof: 'hip', sl: .42, over: .35, rc: rgb(0xc4643f), rk: 5 } };

const caixa = (T, u0, u1, v0, v1, y0, y1, cor, e = pb) => { const [x, z] = P((u0 + u1) / 2, (v0 + v1) / 2); T.at(x, z).box(x, y0, z, u1 - u0, y1 - y0, v1 - v0, cor, e, ROT); };
const betao = (u0, u1, v0, v1, y0, y1, cor = BETAO, top) => { const [x, z] = P((u0 + u1) / 2, (v0 + v1) / 2); w.wbox(x, y0, z, u1 - u0, y1 - y0, v1 - v0, ROT, cor, 1, { top: 14, tcol: top || cor, seed: hash(u0, v0) }); };
const trava = (u0, v0, u1, v1, topo, base, gr = .12) => { const e = w.addEdge(...P(u0, v0), ...P(u1, v1), topo, gr); if (e && base !== undefined) e.bot = base; };
const rua = (u, v) => w.T0(...P(u, v)) + .18;                                                            // altura do passeio cá fora
// chão de nível: triângulos à altura y, com o desenho k alinhado com a praça
function piso(Q, y, k, cor, furos = []) { const R = [Q, ...furos].map(r => r.map(p => P(...p))), all = R.flat(), at = p => ({ aA: [...uv(...p), 99, 0], aK: k }); for (const t of w.ear(R[0], R.slice(1))) X.tri(...t.map(i => [all[i][0], y, all[i][1]]), cor, ...t.map(i => at(all[i])), [0, 1, 0]); }
const ret = ([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]];
// grade de barras ao alto entre dois pontos
function grade(u0, v0, u1, v1, y0, y1, cor = FERRO, passo = .13) { const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(2, Math.round(L / passo)), r = -Math.atan2(v1 - v0, u1 - u0) + ROT; for (let i = 0; i <= n; i++) { const [x, z] = P(lerp(u0, u1, i / n), lerp(v0, v1, i / n)); bx(x, y0, z, .025, y1 - y0, .045, r, cor); } const [x, z] = P((u0 + u1) / 2, (v0 + v1) / 2); for (const y of [y0, y1 - .05]) bx(x, y, z, L, .05, .05, r, cor); }

// ---------- tabuleiro e chão à volta
function tabuleiro() {
  const lados = [[0, -.6], [57, -.6], [70.5, 1], [75.2, 3.6], [75.9, 11.2], [75.4, 35.9], [59.4, 43], [43.2, 52.4], [39.9, 56], [36, 41], [32, 39.7], [1.4, 40.2]], buraco = [[4.6, 1.3], [58, 1.7], [69, 2.7], [73.1, 5.1], [73.9, 11.2], [73.5, 34.4], [59, 41.1], [43, 50.1], [40.7, 52.4], [36.6, 39.5], [4.6, 39.5]];
  const R = [lados, buraco].map(r => r.map(p => P(...p))); w.fill(R); w.drape(X, R, .183, LAJETA, p => ({ aA: [...uv(...p), 99, 0], aK: 22 }));
  // por baixo de tudo, cubos ao nível das ruas: a malha do terreno aqui está mais baixa por causa do estacionamento
  w.drape(X, [[[-8, -17], [40, -14], [60, -6], [77, -1], [77, 40], [44, 58], [-6, 58]], [[4.6, 1.3], [54, 1.3], [54, 22], [66, 22], [66, 26.6], [54, 26.6], [54, 35], [4.6, 35]]].map(r => r.map(p => P(...p))), .05, CUBO, () => ({ aA: [9, 0, 99, 0], aK: 1 }));
  chao([[-.9, -.6], [.3, -.6], [1.9, 40.2], [.95, 40.2]].map(p => P(...p)), 22, ORLA, .19);
  piso(TOPO, ALTO + .004, 22, GRANITO, [ret(POCO)]);
  // faixa de lajeta clara junto às ruas de nascente, com a orla escura
  piso([[58, 1.6], [69, 2.6], [73.2, 5], [74, 11.2], [73.6, 34.5], [59, 41.2], [43, 50.2], [40.6, 52.6], [39.6, 49.6], [57.6, 38], [69.4, 31], [70, 12], [67, 6.4], [58, 5]], ALTO + .012, 22, LAJETA);
  // espessura da laje a nascente e a sul, onde o passeio da rua fica um pouco abaixo
  for (let i = 4; i < TOPO.length - 1; i++) { const [a, b] = [TOPO[i], TOPO[i + 1]], f = fac(...b, ...a); f.box(BT, 0, f.L, ALTO - 1.6, ALTO, -.2, 0, BETAOC, 'f'); }
  const alt = (u, v) => { if (em(u, v, ESC)) return Math.min(ALTO, rua(47.5, .6) + Math.ceil(clamp((v - ESC[2]) / (ESC[3] - ESC[2]), 0, 1) * 7) * (ALTO - rua(47.5, .6)) / 7); return v > 1.2 && v < 2.75 && u < 58 || u > 4.5 && u < 6 && v < 39.6 ? ALTO + .38 : ALTO; };   // a terra das floreiras fica mais alta
  w.platform(TOPO.map(p => P(...p)).concat([P(45, 0), P(50.5, 0)], ILHA.map(p => P(...p))), (x, z) => { const q = uv(x, z); return dentro(x, z, TOPOXZ) || em(...q, ESC) ? alt(...q) : dentro(x, z, IX) ? w.T0(x, z) + .19 : null; });
  const TOPOXZ = TOPO.map(p => P(...p)), IX = ILHA.map(p => P(...p));
}
// ---------- frente do jardim e Rua Doutor Agrela: betão à vista, floreiras e grades
function frentes() {
  const y1 = ALTO + .5, y0 = ALTO - .62;
  // faixa de betão corrida, saída para a rua, e a segunda floreira mais atrás
  for (const [a, b] of [[4, 45], [50.5, 57.6]]) { betao(a, b, .85, 1.2, a > 50 ? rua(54, 0) - .4 : y0, y1, BETAOC); betao(a, b, 2.75, 3, ALTO - .1, ALTO + .62, BETAOC); caixa(DT, a, b, 1.2, 2.75, ALTO, ALTO + .4, rgb(0x5a4a38)); trava(a, 1, b, 1, y1 + .4); trava(a, 2.85, b, 2.85, ALTO + .7, ALTO - .3); }
  betao(3.7, 4.5, .85, 39.6, y0, y1 - .05, BETAOC); betao(6, 6.25, 3, 39.6, ALTO - .1, ALTO + .8, BETAOC); caixa(DT, 4.5, 6, 1.2, 39.6, ALTO, ALTO + .4, rgb(0x5a4a38)); trava(6.15, 3, 6.15, 39.6, ALTO + .8, ALTO - .3);
  betao(44.75, 45, .85, 3.5, rua(44, 0) - .4, y1); betao(50.5, 50.75, .85, 3.5, rua(51, 0) - .4, y1); trava(45, .8, 45, 3.5, y1); trava(50.5, .8, 50.5, 3.5, y1);
  // plantas: alecrim pendurado, arbustos baixos e moitas avermelhadas
  const VERDES = [rgb(0x7f9340), rgb(0x9a9a45), rgb(0x6d8538)], moita = (u, v, i) => { const [x, z] = P(u, v + hash(i, 6) * .3), h = hash(i, 7); w.extraTrees.push([x, h < .08 ? 11 : h < .3 ? 20 : 22, z, .42 + hash(i, 3) * .3]); };
  for (let i = 0; i < 50; i++) moita(5.6 + i * .79, 1.8, i); for (let i = 0; i < 8; i++) moita(51.4 + i * .8, 1.8, i + 70); for (let i = 0; i < 44; i++) moita(5.25, 3.4 + i * .82, i + 100);
  { const N = fac(45, .82, 4, .82), O = fac(3.67, .85, 3.67, 39.6); for (let i = 0; i < 34; i++) { const f = i < 18 ? N : O, l = .8 + hash(i, 2) * 1.1, u = .3 + hash(i, 1) * (f.L - l - .6), h = .4 + hash(i, 4) * .55; f.cut(FT, 'lfOl', u, u + l, y1 - h, y1 + .16, .03, [[.75, 1.45, .7], [.95, 1.5, .75], [.7, 1.3, .6]][i % 3]); } }
  // para o jardim: muro baixo, vãos com grade preta entre pilares
  for (let u = 4.5; u < 41; u += 7.3) { const b = Math.min(41, u + 7.3), g = Math.min(rua(u, 0), rua(b, 0)); betao(u, u + .55, 1.2, 1.6, g - .5, y0); betao(u + .55, b, 1.25, 1.5, g - .5, Math.max(rua(u, 0), rua(b, 0)) + .28); grade(u + .55, 1.38, b, 1.38, g + .2, y0); }
  betao(41, 45, 1.2, 1.6, rua(42, 0) - .5, y0); betao(50.5, 57.6, 1.2, 1.6, rua(54, 0) - .5, y0); trava(4.5, 1.3, 45, 1.3, ALTO - .3);
  // para a Rua Doutor Agrela: paredes brancas com o nome, janelas estreitas e os portões
  const f = fac(4.5, 1.2, 4.5, 39.6), o = -1.2, S = [[1.2, ENTRA[0][0], 1], [ENTRA[0][1], 13.4, 1], [13.4, 22.2, 0], [22.2, ENTRA[1][0], 1], [ENTRA[1][1], 29.8, 1], [29.8, PORTA[0], 0], [PORTA[1], 39.6, 1]];
  for (const [a, b, bt] of S) { const g = Math.min(rua(3.5, a), rua(3.5, b)); f.wall(a + o, b + o, g - .6, g - .6, y0, y0, bt ? .06 : 0, bt ? BETAO : BRANCO, 1, {}); if (bt) for (const s of [a, b]) { const h = fac(4.44, s, 4.95, s); h.wall(0, .5, g - .6, g - .6, y0, y0, 0, BETAO, 1, {}); } trava(4.5, a, 4.5, b, y1 + .4); }
  for (const [a, b] of [...ENTRA, PORTA]) trava(4.5, a, 4.5, b, y1 + .4, ALTO - .6);
  for (const v of [14.6, 16.8, 19.2, 21.3, 31.1]) { const u = v + o, l = v > 30 ? .32 : .5; f.box(DT, u - l, u + l, y0 - .52, y0 - .06, 0, .05, FERRO); f.plain(DT, u - l + .07, u + l - .07, y0 - .45, y0 - .13, .056, rgb(0x48545a)); }
  letras(DT, f, 'PARQUE DA LIBERDADE', 13.9 + o, 21.9 + o, y0 - 1.26, .52, .07, LETRA, .115);
  for (const [a, b] of ENTRA) { const m = a + 1.5, g = rua(3.5, a); grade(4.75, a, 4.75, m, g + .05, y0); for (const [p, s] of [[m, 1], [b, -1]]) { grade(4.75, p, 7.1, p + s * .15, g + .05, y0); trava(4.75, p, 7.1, p + s * .15, ALTO - .6); } trava(4.75, a, 4.75, m, ALTO - .6);
    // máquina dos bilhetes amarela e a cancela levantada
    caixa(DT, 7.6, 9.6, m + .1, m + .6, BAIXO, BAIXO + .16, BETAOC); caixa(DT, 7.8, 8.15, m + .18, m + .52, BAIXO + .16, BAIXO + 1.25, rgb(0xe0951f)); caixa(DT, 8.9, 9.25, m + .18, m + .52, BAIXO + .16, BAIXO + 1.15, rgb(0xe0951f)); trava(7.7, m + .35, 9.5, m + .35, BAIXO + 1.3, undefined, .2);
    for (let i = 0; i < 5; i++) { const q = t => { const [x, z] = P(9.08, m + .4 + t * .62); return [x, BAIXO + 1.05 + t * 1.45, z]; }; beam(DT, q(i / 5), q((i + 1) / 5), .05, i % 2 ? rgb(0xc02a26) : BRANCO); } }
  grade(4.72, PORTA[0], 5.5, PORTA[0] + .1, rua(3.5, 33) + .02, y0);
  // painel "P" com o livre e o completo, e o sentido proibido ao pé da saída
  { const [x, z] = P(2.5, 22.8), y = rua(2.5, 22.8), h = fac(2.42, 22.3, 2.42, 23.4); pole(x, y, z, 3.5, .07, ACO); bx(x, y + 2.35, z, 1.1, 1.5, .14, ROT - Math.PI / 2, rgb(0x1c2a66)); letras(DT, h, 'P', .38, .76, y + 3.08, .6, .03, BRANCO, .16); letras(DT, h, 'COMPLETO', .08, .72, y + 2.78, .1, .03, BRANCO, .13); letras(DT, h, 'LIVRE', .22, .72, y + 2.5, .1, .03, BRANCO, .13); for (const [t, c] of [[2.76, [.45, .1, .08]], [2.48, [.2, 1, .35, 0]]]) h.plain(DT, .82, .98, y + t, y + t + .15, .03, c); trava(2.45, 22.8, 2.55, 22.8, y + 3, undefined, .08); }
  f.cut(DT, 's_noent', 4.2 + o, 5.05 + o, y0 - 1, y0 - .15, .09, [1, 1, 1]);
}
// ---------- escada para a Avenida da Liberdade
function escada() {
  const g = rua(47.5, .6), n = 7, d = (ESC[3] - ESC[2]) / n; for (let i = 0; i < n; i++) { const y = g + (i + 1) * (ALTO - g) / n; betao(45, 50.5, ESC[2] + i * d, ESC[3] + .3, y - .4, y, rgb(0x8f918f), rgb(0xa9aba8)); }
  for (const u of [45.3, 50.2]) { const q = (v, y) => { const [x, z] = P(u, v); return [x, y, z]; }; beam(DT, q(1, g + .95), q(3.7, ALTO + .95), .045, ACO); for (const [v, y] of [[1, g], [3.7, ALTO]]) { const [x, z] = P(u, v); pole(x, y, z, .95, .025, ACO); } }
}
// ---------- estacionamento por baixo da praça
function estacionamento() {
  const { u0, u1, v0, v1 } = G, Y = BAIXO, liso = (Q, y, k, c) => piso(ret(Q), y, k, c);
  liso([u0 + .1, u1, v0 + .3, v1], Y + .004, 0, CIM); liso([54, FUNDO, 22, 26.6], Y + .004, 0, CIM);
  // tecto com vigas, paredes e pilares; à noite acendem um pouco (a cor com 4.º número menor do que 1), por causa das lâmpadas
  const L = w.A.r.luzp, E = { uv: [(L[0] + L[2]) / 2, (L[1] + L[3]) / 2] }, luz = (c, l) => [c[0], c[1], c[2], 1 - l];
  caixa(DT, u0 + .1, u1, v0 + .1, v1, TECTO - .02, TECTO + .02, luz(rgb(0x6f6c66), .62), E);
  { const [x, z] = P((u0 + u1) / 2, (v0 + v1) / 2); BT.at(x, z).box(x, TECTO, z, u1 - u0, .3, v1 - v0, rgb(0xa5a29a), { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, ROT); }
  const par = (a, b, c, d) => { const f = fac(a, b, c, d); f.wall(0, f.L, Y - .1, Y - .1, TECTO, TECTO, 0, BETAOC, 1, {}); trava(a, b, c, d, ALTO - .5); };
  par(u1, v1, u0, v1); fundo(); par(u1, 26.6, u1, v1); par(u1, 4, u1, 22); par(41, 4, 41, 1.5); par(u1, 4, 41, 4);
  for (const v of [6.4, 12.7, 17.7, 22.7, 28.9]) for (let u = 12.5; u < 53; u += 7.6) { caixa(DT, u - .2, u + .2, v - .2, v + .2, Y, TECTO, luz(BETAOC, .32), E); trava(u - .1, v, u + .1, v, ALTO - .5, undefined, .2); }
  for (const v of [6.4, 12.7, 17.7, 22.7, 28.9]) caixa(DT, u0 + .3, u1, v - .16, v + .16, TECTO - .28, TECTO, luz(rgb(0xaaa79e), .32), E); for (const v of [9.5, 15.2, 20.2, 25.8, 32]) for (let u = 9; u < 53; u += 7.6) { caixa(DT, u - .65, u + .65, v - .05, v + .05, TECTO - .1, TECTO - .03, LUZ, E); if (v !== 15.2 && v !== 25.8) { const [x, z] = P(u, v); (w.luzCafe ||= []).push([x, Y, z, 5.5, Y]); } }
  // lugares marcados e carros estacionados
  const a = Math.atan2(-DZ, DX), VAGAS = [[1.9, 6.2, 3.9, a], [12.9, 17.5, 15.2, a + Math.PI], [17.9, 22.5, 20.2, a], [29.2, 34.6, 32.3, a + Math.PI]];
  for (const [p, q, m, h] of VAGAS) for (let u = 10.2, i = 0; u + 2.5 < (p < 3 ? 40.6 : 53.8); u += 2.53, i++) { liso([u - .05, u + .05, p, q], Y + .02, 4, BRANCO); w.vagas.push([...P(u + 1.27, m), h, .55]); }
  for (const v of [9.5, 25.9]) for (const u of [16, 30, 44]) { const s = v < 10 ? 1 : -1; piso(s > 0 ? [[u, v - .08], [u + 1.6, v - .08], [u + 1.6, v + .08], [u, v + .08]] : [[u, v - .08], [u + 1.6, v - .08], [u + 1.6, v + .08], [u, v + .08]], Y + .02, 4, BRANCO); piso(s > 0 ? [[u + 1.6, v - .3], [u + 2.4, v], [u + 1.6, v + .3]] : [[u, v + .3], [u - .8, v], [u, v - .3]], Y + .02, 4, BRANCO); }
}
// abertura no meio da praça com a escada que desce para os carros
function fundo() {
  const [a, b, c, d] = POCO, y1 = ALTO + .95;
  for (const [p, q, r, s] of [[a, b, c - .25, c], [a, b, d, d + .25], [a - .25, a, c - .25, d + .25]]) betao(p, q, r, s, ALTO - .5, y1, BETAOC);
  for (const [p, q, r, s] of [[a, c, b, c], [b, d, a, d]]) { const f = fac(r, s, p, q), g = fac(p, q, r, s); for (const h of [f, g]) h.wall(0, h.L, BAIXO - .2, BAIXO - .2, ALTO, ALTO, 0, BETAOC, 1, {}); trava(p, q, r, s, y1); } trava(a, c, a, d, y1, ALTO - .6);
  grade(a, c, a, c + 1.3, BAIXO, TECTO); grade(a, d - 1.3, a, d, BAIXO, TECTO); trava(a, c, a, c + 1.3, ALTO - .5); trava(a, d - 1.3, a, d, ALTO - .5);
  const n = 18, L = b - .4 - FUNDO; for (let i = 0; i < n; i++) betao(FUNDO + i * L / n, b, c, d, BAIXO + i * 3.05 / n - .1, BAIXO + (i + 1) * 3.05 / n, rgb(0x9a9b98), rgb(0xadaeaa));
  for (const v of [c + .15, d - .15]) { const q = (u, y) => { const [x, z] = P(u, v); return [x, y, z]; }; beam(DT, q(FUNDO - .2, BAIXO + 1), q(b - .4, ALTO + .95), .045, ACO); }
}
// ---------- em cima: velas de sombra, quiosque, bancos, canteiros e árvores
function velas() {
  const V0 = 4.6, V1 = 12.6, L = 9, h = [3.9, 3.3], g = u => { for (const [v, y] of [[V0, h[0]], [V1, h[1]]]) { const [x, z] = P(u, v); pole(x, ALTO, z, y, .085, BRANCO, DT, 8); trava(u - .05, v, u + .05, v, ALTO + 3, ALTO - .3, .1); } };
  for (let k = 0; k <= 4; k++) g(7.5 + k * L);
  for (const [v, y] of [[V0, h[0]], [V1, h[1]]]) { const [ax, az] = P(7.5, v), [cx, cz] = P(43.5, v); beam(DT, [ax, ALTO + y, az], [cx, ALTO + y, cz], .1, BRANCO); }
  for (let k = 0; k < 4; k++) { const u0 = 7.5 + k * L, n = 6, at = (i, j) => { const s = i / n * 2 - 1, t = j / n * 2 - 1, e = .55 * (1 - s * s), f = .5 * (1 - t * t), u = u0 + L / 2 + s * (L / 2 - .15 - f * Math.abs(s)), v = (V0 + V1) / 2 + t * ((V1 - V0) / 2 - .1 - e * Math.abs(t)), [x, z] = P(u, v); return [x, ALTO + lerp(h[0], h[1], (t + 1) / 2) - .08 - .5 * (1 - s * s) * (1 - t * t) + .12 * s * t, z]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; DT.at(q[0][0], q[0][2]).quad(...q, LONA, pb, pb, pb, pb, [0, 1, 0]); } }
}
function quiosque() {
  const a = [56.5, 61.5, 6.2, 9.4], [u0, u1, v0, v1] = a, y = ALTO, h = 2.75, RIPA = rgb(0x5a3a2b), VID = rgb(0x4d6066), CZ = rgb(0x4a4f52); caixa(DT, u0 + .05, u1 - .05, v0 + .05, v1 - .05, y, y + h, RIPA);
  for (const [u, v] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1], [58.4, v0]]) caixa(DT, u - .06, u + .06, v - .06, v + .06, y, y + h + .1, CZ);
  for (let i = 1; i < 14; i++) { caixa(DT, u0 + .1, u1 - .1, v0 + .02, v0 + .05, y + i * .19, y + i * .19 + .015, rgb(0x4a271b)); caixa(DT, u1 - .05, u1 - .02, v0 + .1, v1 - .1, y + i * .19, y + i * .19 + .015, rgb(0x4a271b)); }
  // frente para a praça: balcão envidraçado, pala levantada
  caixa(DT, u0 - .02, u0 + .06, v0 + .15, v1 - .15, y + 1.05, y + 2.35, VID); caixa(DT, u0 - .35, u0 + .05, v0 + .15, v1 - .15, y + .98, y + 1.05, ACO); caixa(DT, u0 + .1, u1 - 1.8, v1 - .06, v1 + .02, y + 1.05, y + 2.35, VID); caixa(DT, u0 - 1.1, u0, v0 + .1, v1 - .1, y + 2.42, y + 2.48, ACO);
  caixa(DT, u0 - .3, u1 + .3, v0 - .3, v1 + .3, y + h + .08, y + h + .3, CZ); caixa(DT, u0 - .1, u1 + .1, v0 - .1, v1 + .1, y + h + .3, y + h + .42, rgb(0x8f9496)); for (const [p, q, r, s] of [[u0, v0, u1, v0], [u1, v0, u1, v1], [u1, v1, u0, v1], [u0, v1, u0, v0]]) trava(p, q, r, s, y + 3, y - .3, .05);
}
function canteiro(Q, h, planta) { for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], [x, z] = P(...a), [X1, Z1] = P(...b); w.wallRun(x, z, X1, Z1, h, .22, BETAOC, 1, { lvl: ALTO }); } piso(Q, ALTO + h - .08, 2, rgb(0x6a4c38)); for (const [u, v, k, e] of planta) { const [x, z] = P(u, v); w.extraTrees.push([x, k, z, e]); } }
function verdes() {
  // canteiro da esquina de nascente, com a árvore grande e o linho-da-nova-zelândia
  canteiro([[62.5, 27.6], [70.5, 27.2], [70.8, 32.6], [66.5, 34.6]], .16, [[67.6, 30.6, 21, .95]]); const linho = (u, v) => { const [x, z] = P(u, v); for (let i = 0; i < 26; i++) { const a = i * 2.4, l = .7 + hash(i, u) * .6, q = .25 + hash(i, v) * .5; beam(DT, [x, ALTO + .1, z], [x + Math.cos(a) * q * l, ALTO + l * 1.05, z + Math.sin(a) * q * l], .035, i % 3 ? rgb(0x4b4a34) : rgb(0x5d3f3a)); } }; linho(69.4, 28.4); linho(68.3, 28.6);
  for (let i = 0; i < 22; i++) { const u = 63.6 + hash(i, 1) * 6.4, v = 28.2 + hash(i, 2) * 4.6, [x, z] = P(u, v); w.extraTrees.push([x, 22, z, .3 + hash(i, 4) * .2]); }
  // floreiras compridas do lado da Rua Cândido dos Reis, com bancos de madeira encostados
  for (const [u0, u1, v0, v1] of [[52, 60.5, 32.6, 34.2], [36.8, 49, 37.4, 39]]) { canteiro([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], .55, []); for (let i = 0; i < (u1 - u0) / .8 - 1; i++) { const [x, z] = P(u0 + .7 + i * .8, (v0 + v1) / 2); w.extraTrees.push([x, 22, z, .62 + hash(i, u0) * .22]); } }
  const banco = (u, v, r) => w.bench(...P(u, v), ROT + r); for (let i = 0; i < 5; i++) banco(38.2 + i * 2.3, 36.8, Math.PI); for (let i = 0; i < 5; i++) banco(9.4 + i * 7.4, 3.7, 0); for (let i = 0; i < 5; i++) banco(6.95, 8 + i * 6, Math.PI / 2);
  const T = (u, v, k, e) => { const [x, z] = P(u, v); w.extraTrees.push([x, k, z, e]); }; for (const [u, v] of [[63.5, 11], [67.5, 15], [64, 18.5]]) T(u, v, 14, 1.15);
  // árvores grandes nos passeios das duas ruas
  for (const [u, v] of [[71.6, 22], [71.4, 13.6], [60.5, 38], [52.5, 42.6], [45, 47]]) T(u, v, 21, .85);
}
// ---------- cá fora: lugares com telheiro junto ao jardim e o passeio com a fila de tipuanas
function telheiros() {
  const chaoRua = (u, v) => w.T0(...P(u, v)) + .07; chao(ILHA.map(p => P(...p)), 6, LAJETA, .183);
  for (let i = 0; i < 4; i++) { const a = P(...ILHA[i]), b = P(...ILHA[(i + 1) % 4]); w.wallRun(...a, ...b, .2, .16, ORLA, 14); }
  for (const [u, v] of [[4.6, -12.2], [11.4, -11.6], [18.2, -11], [24.6, -10.5]]) { const [x, z] = P(u, v); w.extraTrees.push([x, 21, z, .95]); chao([[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]].map(([a, b]) => P(u + a, v + b)), 24, rgb(0x9c9384), .2); }
  for (let k = 0; k < 8; k++) { const u = 5.2 + k * 4.7, [x, z] = P(u, -.75), y = chaoRua(u, -.75); pole(x, y, z, 2.6, .07, BRANCO, DT, 8); for (let i = 0; i < 4; i++) pole(x, y + .95 + i * .14, z, .14, .082, i % 2 ? FERRO : rgb(0xe08a1e), DT, 8); trava(u - .05, -.75, u + .05, -.75, y + 2.6, undefined, .1); { const [a, b] = P(u, -.7), [c, d] = P(u, -5.2); beam(DT, [a, y + 2.55, b], [c, y + 2.8, d], .07, BRANCO); }
    if (k < 7) { const n = 4, at = (i, j) => { const U = u + i / n * 4.7, V = -.75 - j / 2 * 4.4, [X0, Z0] = P(U, V); return [X0, lerp(y, chaoRua(u + 4.7, -.75), i / n) + 2.6 + j * .12 - .16 * Math.sin(i / n * Math.PI), Z0]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; DT.at(x, z).quad(...q, LONA, pb, pb, pb, pb, [0, 1, 0]); } } }
  for (let u = 5.2; u < 38.2; u += 2.35) { const q = [[u - .05, -5.4], [u + .05, -5.4], [u + .05, -.9], [u - .05, -.9]].map(p => P(...p)); chao(q, 27, BRANCO, .1); if (u < 35.8) w.vagas.push([...P(u + 1.18, -3.1), Math.atan2(-DZ, DX) + Math.PI, .5]); }
}
// chaminé alta e trabalhada da casa branca ao lado da praça
function chamine() {
  const b = w.B[1375]; if (!b) return; for (const f of b.F) { const n = Math.max(1, Math.round(f.L / 5)), y = Math.max(f.gy(1), f.gy(f.L - 1), b.eave - 3.4); for (let i = 0; i < n; i++) { const u = f.L * (i + .5) / n; f.plain(DT, u - .85, u + .85, y + 1.3, y + 2.4, .02, rgb(0xcfcbc2)); f.cut(DT, 'winS', u - .75, u + .75, y + 1.38, y + 2.32, .035, [1, 1, 1]); } }
  { const q = [33.2, 36, 41.2, 42.4]; caixa(DT, ...q, ALTO - .6, ALTO + 1.9, rgb(0x8b9093)); for (const u of [33.9, 34.6, 35.3]) caixa(DT, u - .01, u + .01, 41.18, 41.2, ALTO + .1, ALTO + 1.8, FERRO); trava(33.2, 41.8, 36, 41.8, ALTO + 2, undefined, .6); }
  const [x, z] = P(29, 43.5), y = b.eave + .5; w.wbox(x, y, z, .8, 1.9, .8, ROT, C.branco, 0); BT.at(x, z).lathe(x, y + 1.9, z, [[.62, 0], [.62, .12], [.36, .2], [.36, .8], [.5, .88], [.5, .98], [.24, 1.15], [.3, 1.4], [.1, 1.6], [0, 1.9]], 10, C.branco, { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }); pole(x, y + 3.7, z, .9, .02, FERRO); bx(x, y + 4.35, z, .5, .22, .02, .6, FERRO); }

export function liberdade() { for (const f of [tabuleiro, frentes, escada, estacionamento, velas, quiosque, verdes, telheiros, chamine]) f(); }

// ---------- chão com dois pisos: quem está por baixo da praça anda no estacionamento; sem altura, vale o piso de cima
// dois pisos: sem altura (ou 0, de quem acaba de nascer) é o tabuleiro da praça; quem já vem cá de baixo fica em baixo
export function pisoDuplo(w) {
  const H = w.H, chaoG = (X0, Z0, u, v) => u < G.u0 + 4 ? lerp(w.T0(...P(G.u0 - .6, v)) + .1, BAIXO, clamp((u - G.u0) / 3.4, 0, 1)) : BAIXO;
  const lugar = (x, z) => { const a = x - 8, b = z + 158; if (a * a + b * b > 2500) return 0; const [u, v] = uv(x, z); return em(u, v, POCO) ? 2 : u > G.u0 - .02 && u < G.u1 + .1 && v > G.v0 && v < G.v1 ? 1 : 0; };
  w.H = (x, z, y) => {
    const l = lugar(x, z); if (!l) return H(x, z, y); const [u, v] = uv(x, z);
    if (l === 2) return u < FUNDO ? BAIXO : Math.min(ALTO, BAIXO + Math.ceil((u - FUNDO) / ((POCO[1] - .4 - FUNDO) / 18)) * 3.05 / 18);
    return y && y < ALTO - 1.9 ? chaoG(x, z, u, v) : H(x, z, y);
  };
  const IN = w.interiores || []; w.tecto = (x, z, y) => { if (lugar(x, z) === 1 && y < ALTO - 1.9) return TECTO; for (const q of IN) if (y < q.y && q.em(x, z)) return q.y; return 1e9; };                                  // para a câmara não furar a laje
}
