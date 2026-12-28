import { w, H, BT, DT, FT, X, pb, bx, pole, beam, chao } from './places.js';
import { COR as C } from './houses.js';
import { rgb, lerp, hash } from './util.js';
import { letras } from './letras.js';
import { frente, fac, base, parede, cobertura, volume, casco, portao, janela, barras, rede, poste, fio, contentor, CHAPA, BLOCOS } from './casco.js';

// Rua B5, na zona industrial, a partir das fotografias da rua (de norte para sul).
// Lado poente: fachadas em x = 343,5. Lado nascente: pátio da TecniDelta II, armazém cinzento, garagem de arcos e o lote com paletes.
const VERDE = rgb(0x24503c), VERDEG = rgb(0x2f5d46), CINZA = rgb(0x9a9da0), CINZAE = rgb(0x5d6165), BORDO = rgb(0x8c2f30), OCRE = rgb(0xe0a53a), BRANCO = rgb(0xf3f1ea), CREME = rgb(0xdfd6bd), FERRO = rgb(0x2b2f33), AZUL = rgb(0x2a63b0), RODAPE = rgb(0x8d9a8c), TELHA = rgb(0xc4643f), ALC = rgb(0x7f756a), CAL = rgb(0xe9e9e6), MADEIRA = rgb(0x8a6a4c);
const XO = 343.5, sentido = Math.PI / 2;

export const ZONAB5 = {
  2386: { skip: 1, open: 1, nof: [0, 1, 2, 3] }, 2387: { skip: 1 }, 2388: { skip: 1, open: 1, nof: [0, 1, 2, 3] }, 2393: { skip: 1, open: 1, nof: [0, 1, 2, 3] }, 2394: { skip: 1, open: 1, nof: [0, 1, 2, 3] },
  2116: { h: 7.4, wall: BRANCO, wk: 1, topc: null, noop: 1 }, 2389: { bare: 1, h: 6.2, wall: BRANCO, wk: 1, roof: 'low', rc: TELHA, rk: 5 }, 2390: { bare: 1, h: 5.6, wall: BRANCO, wk: 1, roof: 'low' }, 2391: { bare: 1, h: 6.2, wall: CREME, wk: 1, roof: 'low' }, 2392: { bare: 1, h: 5.4, wall: BRANCO, wk: 1, roof: 'low' },
  2395: { bare: 1, h: 5.8, wall: BRANCO, wk: 1, roof: 'low' }, 2397: { bare: 1, h: 3.5, wall: BRANCO, wk: 1, roof: 'gable', rid: 5, sl: .3, rc: TELHA, rk: 5, over: .3 }, 2399: { bare: 1, h: 5, wall: rgb(0xb9c4bb), wk: 3, roof: 'low', rc: rgb(0x4c5a52), over: .4 },
  2419: { bare: 1, h: 5.2, wall: CAL, wk: 12, roof: 'low', rc: AZUL, over: .1 }, 2396: { bare: 1, one: 1, nochim: 1, h: 3, wall: BRANCO, wk: 0, roof: 'flat', par: .25 },
  2402: { pub: 1, h: 6.6, floors: 2, wall: BRANCO, wk: 0, band: OCRE, bh: .5, frame: OCRE, roof: 'gable', rk: 5, rc: TELHA, sl: .3, win: ['winB', C.verde], step: 3.6, ww: 1.1, wh: 1.2, over: .4 }
};

// antes de construir: a rua chama-se B5 e o lado poente deixa de ter passeio, porque se estaciona até às paredes
export function preparaB5(T) {
  const nome = T.names.push('Rua B 5') - 1; for (const r of T.roads) { const P = r[7]; if (r[2] === 'residential' && P[0] > 3400 && P[0] < 3600 && P[1] < -10000 && P[P.length - 1] > -10100 && P[1] > -12500) { r[5] = nome; r[9] = 0x7f756a; } }
  const cx = R => { let x = T.x0, z = T.z0, a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < R.length; i += 2) { x += R[i] / T.q; z += R[i + 1] / T.q; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a, b, c, d]; }, poente = R => { const [a, b, c, d] = cx(R); return a > 342 && b < 354.5 && c > -1239 && d < -1007; };
  T.pav = T.pav.filter(([, , R]) => !poente(R)); for (const p of T.pav) { const [a, b, c, d] = cx(p[2]); if (a > 352 && b < 363 && c > -1234 && d < -999) p[0] = 6; }   // a nascente, ladrilho cinzento aos quadradinhos
  T.kerb = T.kerb.filter(R => !poente(R));
}
// depois dos candeeiros: os que ficavam no meio dos lugares passam para junto das paredes
export function acabaB5() { for (const l of w.lamps) if (l[0] > 344 && l[0] < 353 && l[2] > -1236 && l[2] < -1008) l[0] = 344.6; }

const rua = z => { const r = z < -1100 ? lerp(355.1, 352.1, (z + 1200) / 100) : lerp(352.1, 349, (z + 1100) / 96); return r; };   // eixo da rua
const O = (z0, z1, x = XO) => frente('L', x - 1, x, z0, z1), E = (z0, z1, x) => frente('O', x, x + 1, z0, z1);
const tiras = (f, h, c) => { const b = Math.max(f.gy(.3), f.gy(f.L - .3)); f.wall(0, f.L, b - 1, b - 1, b + h, b + h, .02, c, 1, { gy: b - 1 }); };
const beiralTelha = (f, y) => { const g = BT.at(f.mx, f.mz), e = (a, b) => ({ aF: [a, b, 0, 5], aB: [0, 0, 0, .4] }); g.quad([f.x(0, .22), y, f.z(0, .22)], [f.x(f.L, .22), y, f.z(f.L, .22)], [f.x(f.L, -.3), y + .3, f.z(f.L, -.3)], [f.x(0, -.3), y + .3, f.z(0, -.3)], TELHA, e(0, 0), e(f.L, 0), e(f.L, .6), e(0, .6), [f.nx * .4, .9, f.nz * .4]); };

export function zonaB5() { chaoB5(); poenteNorte(); poenteSul(); armazemF(); tecnidelta(); cinzento(); arcos(); sul(); postes(); }

function chaoB5() {
  for (let z = -1236; z < -1010; z += 6) { const a = z, b = Math.min(-1010, z + 6), P = [[345.2, a], [rua(a) - 3.6, a], [rua(b) - 3.6, b], [345.2, b]]; chao(P, 5, ALC, .066); }
  for (let z = -1236; z < -1010; z += 6) { const b = Math.min(-1010, z + 6); chao([[XO, z], [345.2, z], [345.2, b], [XO, b]], 14, rgb(0x9a9388), .16); w.fill([[[XO, z], [345.2, z], [345.2, b], [XO, b]]]); }
  w.wallRun(345.25, -1236, 345.25, -1010, .13, .14, rgb(0x857f75), 14);
  // lugares em espinha a direito, com a marca em T, e carros
  for (let z = -1199, i = 0; z < -1036; z += 2.55, i++) { const x = Math.min(rua(z) - 3.7, 350.4); chao([[x - 2.2, z - .05], [x, z - .05], [x, z + .05], [x - 2.2, z + .05]], 4, rgb(0xe8e6de), .08); if (i % 2) chao([[x - .1, z - .5], [x, z - .5], [x, z + .5], [x - .1, z + .5]], 4, rgb(0xe8e6de), .08); if (!(z > -1124 && z < -1109) && !(z > -1188 && z < -1184)) w.vagas.push([347.9, z + 1.27, sentido, .62]); }
  for (const [a, b] of [[-1212, -1136], [-1112, -1096], [-1056, -1020]]) for (let z = a; z < b; z += 5.6) w.vagas.push([rua(z) + 2.75, z, .03, .6]);
}

// ---------- lado poente: armazéns encostados uns aos outros
function poenteNorte() {
  { const v = volume(328.5, XO, -1236, -1219, 7.6, BRANCO, { k: 1, lados: 'LN', sobe: 1.1, eixo: 'x' }), f = v.L, y = f.gy(8); tiras(f, .55, RODAPE); portao(f, 11.6, 16.6, y, 5, rgb(0x767b80), { meio: 1 }); janela(f, 9.4, y + 1.35, 1.35, 1.25, FERRO, { grade: FERRO, vidro: 0x2b3236 }); portao(f, 3, 7.4, y, 4.3, VERDE, { calha: rgb(0x7d8478) }); janela(f, 1.5, y + 1.5, .85, .8, FERRO, { grade: FERRO }); }
  { const v = volume(328.5, XO, -1219, -1201, 6, BRANCO, { k: 1, lados: 'LN', sobe: .8, eixo: 'x' }), f = v.L, y = f.gy(9), t = v.y1; f.wall(0, f.L, t - 1.7, t - 1.7, t + .25, t + .25, .06, VERDEG, CHAPA, { gy: t - 1.7 }); for (const u of [2.2, 5.2, 12.6, 15.6]) janela(f, u, t - 3, 1.9, .95, rgb(0xe9ebe8)); portao(f, 7, 11, y, 4, VERDE); tiras(f, .4, RODAPE); f.cut(DT, 's_park', 17.1, 17.7, y + 2, y + 2.6, .06, [1, 1, 1]); }
  { const v = volume(328.5, XO, -1201, -1191.5, 6.8, BRANCO, { k: 1, lados: 'LN', sobe: .8, eixo: 'x' }), f = v.L, y = f.gy(5); tiras(f, .75, OCRE); f.box(BT, 0, .55, y - .5, v.y1, 0, .09, OCRE); janela(f, 3.6, y + 1.3, 2.4, 1.5, FERRO, { grade: VERDE, estore: rgb(0x4d6b50) }); janela(f, 7.4, y + 1.3, 1.5, 1.5, FERRO, { grade: VERDE, estore: rgb(0x4d6b50) }); }
  { const v = volume(328.5, XO, -1191.5, -1178, 6.3, BRANCO, { k: 1, lados: 'LS', sobe: 1.5, rc: TELHA, rk: 5, eixo: 'z' }), f = v.L, y = f.gy(7); tiras(f, .8, OCRE); beiralTelha(f, v.y1); for (const u of [0, f.L - .55]) f.box(BT, u, u + .55, y - .5, v.y1, 0, .09, OCRE); janela(f, 10.6, y + 1.1, 1.9, 1.75, FERRO, { grade: FERRO }); portao(f, 5.4, 7.9, y, 3, rgb(0x5b6670), { meio: 1 }); janela(f, 3, y + 1.3, 1.1, 1.3, FERRO, { grade: FERRO }); f.box(DT, 8.9, 9.4, y + .75, y + 1.1, 0, .06, rgb(0xd9d9d4)); }
  { const v = volume(328.5, XO, -1178, -1171.6, 4.6, BRANCO, { k: 1, lados: 'LS', sobe: .5, eixo: 'x' }), f = v.L, y = f.gy(3); tiras(f, .8, OCRE); portao(f, 1.1, 5.2, y, 3.3, VERDE); }
}
function poenteSul() {
  const face = (id, fn) => { const b = w.B[id]; if (!b) return; const f = b.F.reduce((p, q) => q.nx > .9 && q.mx > p.mx ? q : p, { mx: 0 }); if (f.L) fn(f, Math.max(f.gy(.5), f.gy(f.L - .5)), b.eave); };
  face(2389, (f, y, t) => { f.wall(0, f.L, t - 1.5, t - 1.5, t + .2, t + .2, .05, CREME, 0, { gy: t - 1.5 }); tiras(f, .4, RODAPE); portao(f, 1.2, 5, y, 3.8, rgb(0xb7babb)); janela(f, 7.6, y + 1.2, 1.4, 1.3, rgb(0xe9ebe8), { grade: FERRO }); f.cut(DT, 'doorA', 9.6, 10.6, y, y + 2.2, .04, [1, 1, 1]); f.cut(DT, 's_park', 11.6, 12.2, y + 2, y + 2.6, .06, [1, 1, 1]); });
  face(2390, (f, y) => { portao(f, 2, 6.2, y, 3.9, VERDE); tiras(f, .4, RODAPE); });
  face(2391, (f, y, t) => { portao(f, 1.4, 5.6, y, 4, rgb(0x6f7579)); janela(f, 8.2, y + 1.5, 1.6, 1, rgb(0xe9ebe8)); f.box(BT, 0, f.L, t - .1, t + .25, 0, .12, rgb(0x9a9489)); });
  face(2392, (f, y) => { portao(f, 1, 4.4, y, 3.4, rgb(0x3d5a86)); f.cut(DT, 'doorV', 5.6, 6.5, y, y + 2.15, .04, rgb(0x7f8487)); });
  { const f = O(-1130, -1125.5), y = f.gy(2); w.wallRun(XO, -1130, XO, -1125.5, 2.4, .2, BRANCO, 1); portao(fac(XO + .1, -1125.9, XO + .1, -1129.4), 0, 3.5, y, 2.3, VERDE); }
  // recuado atrás, à frente a oficina de rebordo azul com a porta aberta
  { const v = volume(321, XO, -1109.9, -1097.4, 4.9, BRANCO, { k: 1, lados: 'LNS', sobe: .5, eixo: 'x', rc: AZUL }), f = v.L, y = f.gy(6), t = v.y1; f.box(BT, -.05, f.L + .05, t - .1, t + .35, 0, .14, AZUL); for (const u of [.15, f.L - .15]) f.box(BT, u - .15, u + .15, y - .5, t, 0, .06, AZUL); f.plain(DT, 6.2, 10.4, y, y + 3.6, .03, rgb(0x17191b)); f.box(BT, 6, 10.6, y + 3.6, y + 3.95, 0, .3, rgb(0xc9ccce)); janela(f, 3, y + 1.3, 2.2, 1.2, rgb(0xe9ebe8)); f.cut(DT, 's_park', 11.4, 12, y + 2, y + 2.6, .06, [1, 1, 1]); }
  face(2395, (f, y, t) => { tiras(f, .5, rgb(0x9c968a)); portao(f, 3, 7, y, 4, rgb(0x5f4a3e)); portao(f, 12.4, 16.2, y, 3.6, rgb(0x8d9396)); for (const u of [9.6, 18]) janela(f, u, y + 1.6, 1.3, 1, FERRO, { grade: FERRO }); f.box(BT, 0, f.L, t - .05, t + .2, 0, .1, rgb(0xb9b2a2)); });
  // casa baixa de telha com janelas verdes gradeadas
  face(2397, (f, y, t) => { tiras(f, .35, rgb(0xa9a294)); for (const [u, L, h, b] of [[17.6, 2.1, 1.35, .85], [13.2, 1.1, .55, 1.65], [9.6, 1.35, 1.25, .95], [5.2, 1.1, 1.25, .95]]) if (u < f.L - 1) janela(f, u, y + b, L, h, VERDE, { grade: VERDE, estore: rgb(0xe6e8e4), vidro: 0xdfe3e0 }); f.cut(DT, 'door1', 2.2, 3.1, y, y + 2.1, .04, VERDE); for (const [u, h] of [[8.4, 2], [7.2, 1]]) { const x = f.x(u, -2.2), z = f.z(u, -2.2); w.wbox(x, t + .3, z, .5, h, .5, 0, BRANCO, 1); pole(x, t + .3 + h, z, .35, .05, FERRO); bx(x, t + .75 + h, z, .5, .16, .05, .6, FERRO); } bx(f.x(3.9, .2), y + 2.5, f.z(3.9, .2), .35, .55, .8, 0, rgb(0xdadcd8)); });
  // muro caiado com portão entre a casa e o armazém verde
  w.wallRun(XO, -1056, XO, -1050, 1.9, .22, BRANCO, 1, { cap: rgb(0xd9d5c8) }); w.wallRun(XO, -1045.6, XO, -1034, 1.9, .22, BRANCO, 1, { cap: rgb(0xd9d5c8) }); for (const z of [-1050, -1045.6]) { const y = H(XO, z); w.wbox(XO, y - .5, z, .45, 2.9, .45, 0, BRANCO, 0); } barras([XO, -1049.8], [XO, -1045.8], H(XO, -1048) + .08, 1.9, FERRO, .13);
  face(2399, (f, y, t) => { f.wall(0, f.L, t - 1.4, t - 1.4, t + .1, t + .1, .05, rgb(0x33463c), CHAPA, { gy: t - 1.4 }); portao(f, 3.6, 8, y, 3.2, rgb(0x33463c)); });
}

// ---------- armazém branco do portão verde de correr: está meio aberto e entra-se
function armazemF() {
  const y = Math.max(H(XO - .5, -1125), H(XO - .5, -1110), w.T0(323, -1118)) + .05, S = casco(321, XO, -1125.4, -1110, { y, h: 6.4, pe: 5.6, cor: BRANCO, k: 1, sobe: 1, eixo: 'x', dentro: rgb(0xe6e3d9), kd: 1, piso: rgb(0x9b968c), vaos: { L: [[4.6, 9, 0, 4.5], [1.5, 2.5, 1.5, 2.4]], N: [], O: [[6, 8.4, 3, 4.2]], S: [] } }), f = S.L;
  portao(f, 6.9, 11.2, y, 4.5, VERDE, { d: .1, calha: rgb(0x7d8478) }); { const e = w.addEdge(f.x(6.9, .1), f.z(6.9, .1), f.x(11.2, .1), f.z(11.2, .1), y + 4.5, .05); } f.box(BT, 0, f.L, y + 5.5, y + 5.7, 0, .09, rgb(0xd8d3c6)); f.box(DT, 13, 13.5, y + .5, y + 1, 0, .05, FERRO);
  // lá dentro: estantes com paletes, sacos de café e uma bancada
  const estante = (x, z, n) => { for (let i = 0; i <= n; i++) for (const d of [-.5, .5]) bx(x + i * 2.4, y, z + d, .08, 3.6, .08, 0, AZUL); for (const h of [.15, 1.5, 2.8]) { bx(x + n * 1.2, y + h, z, n * 2.4, .08, 1.05, 0, rgb(0xd07a2c)); for (let i = 0; i < n * 2; i++) if (hash(x + i, z + h) < .8) bx(x + .65 + i * 1.2, y + h + .08, z, .95, .5 + hash(i, h) * .5, .85, 0, rgb([0xb08a5a, 0x9c7748, 0xc9b48c, 0x7a5a3c][hash(i, z) * 4 | 0])); } w.addEdge(x, z, x + n * 2.4, z, y + 3.6, .6); };
  estante(323, -1124.2, 4); estante(323, -1111.3, 6); const palete = (x, z, n, c) => { for (let i = 0; i < 3; i++) bx(x - .4 + i * .4, y, z, .1, .12, 1, 0, MADEIRA); bx(x, y + .12, z, 1.1, .03, 1.1, 0, MADEIRA); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) bx(x + (j - .5) * .52, y + .15 + i * .2, z, .5, .19, .95, 0, rgb(c).map(v => v * (.85 + hash(i, j + x) * .3))); w.addEdge(x - .3, z, x + .3, z, y + .15 + n * .2, .45); };
  palete(329, -1118.6, 6, 0xa98a5e); palete(331, -1119, 4, 0xa98a5e); palete(327, -1116.8, 7, 0x8a7a5c); bx(323, y, -1117.5, 1, .85, 3.4, 0, rgb(0x6e5a44)); w.addEdge(323, -1119, 323, -1116, y + .9, .5);
}

// ---------- TecniDelta II: pátio vedado, armazém cinzento de faixa bordô e entrada envidraçada
function tecnidelta() {
  const x0 = 373.9, x1 = 405.5, z0 = -1179.5, z1 = -1118.4, a = -1141.5, b = -1129, yl = Math.max(H(x0 - 1, a), H(x0 - 1, b), w.T0(388, a), w.T0(388, b)) + .03, h = 7.6, S = {};
  // loja à frente (a parte onde se entra) e o armazém à volta
  const loja = casco(x0 - 1.5, 388, a, b, { y: yl, h: h + .9, pe: 3.9, cor: CINZA, k: CHAPA, telhado: 0, dentro: rgb(0xeceeed), piso: rgb(0xc9ccca), pk: 7, vaos: { O: [[.7, 5.4, .25, 5.2], [5.5, 7, 0, 5.2], [7.1, 11.8, .25, 5.2]] } }), f = loja.O;
  cobertura(x0 - 1.5, 388, a, b, yl + h + .9, .1, rgb(0xa9adac), CHAPA, 'x', 0);
  for (const [l, p, q, r, s] of [['O', x0, x0 + 1, z0, a], ['O', x0, x0 + 1, b, z1], ['N', x0, x1, z0, z0 + 1], ['L', x1 - 1, x1, z0, z1], ['S', x0, x1, z1 - 1, z1]]) { const g = frente(l, p, q, r, s), y = base(g), t = yl + h; g.wall(0, g.L, y, y, t, t, 0, CINZA, CHAPA, {}); w.addEdge(...g.p, ...g.q, t, .1); g.box(BT, -.06, g.L + .06, t - 1.5, t + .3, 0, .12, BORDO); S[l + r] = g; }
  cobertura(x0, x1, z0, a, yl + h, .7, rgb(0xa9adac)); cobertura(x0, x1, b, z1, yl + h, .7, rgb(0xa9adac)); cobertura(388, x1, a, b, yl + h, .3, rgb(0xa9adac));
  { const g = frente('O', x0 - 1.5, x0, a, b), t = yl + h + .9; g.box(BT, -.06, g.L + .06, t - 1.7, t + .3, 0, .12, BORDO, 'ftblr'); g.box(BT, .3, g.L - .3, yl + 5.25, yl + 6.7, 0, .06, rgb(0xb4b7b9)); for (let i = 0; i < 9; i++) g.box(BT, .3, g.L - .3, yl + 5.3 + i * .155, yl + 5.35 + i * .155, .06, .09, rgb(0x8b8f92), 'ft'); g.box(BT, 3.2, 9.3, t - 1.35, t + .05, .12, .2, rgb(0x8f979c)); letras(DT, g, 'TECNIDELTA II', 3.9, 8.6, t - .95, .55, .23, rgb(0xd5dadd), .13);
    // envidraçado com caixilho de alumínio e porta de vidro aberta
    for (const [p, q] of [[.7, 5.4], [7.1, 11.8]]) { const n = 5; for (let i = 0; i <= n; i++) g.box(DT, lerp(p, q, i / n) - .035, lerp(p, q, i / n) + .035, yl + .2, yl + 5.2, -.12, -.02, rgb(0x3f4a4f)); for (const v of [.25, 1.5, 3, 4.2, 5.17]) g.box(DT, p, q, yl + v - .03, yl + v + .03, -.12, -.02, rgb(0x3f4a4f)); w.addEdge(g.x(p, -.07), g.z(p, -.07), g.x(q, -.07), g.z(q, -.07), yl + 5.2, .06); }
    for (const v of [2.35, 3.8]) g.box(DT, 5.4, 7.1, yl + v - .04, yl + v + .04, -.12, -.02, rgb(0x3f4a4f)); g.box(DT, 7.55, 7.7, yl + 1.15, yl + 1.6, -.02, .04, rgb(0xc4202a)); }
  // interior: balcão, expositores com máquinas de café e um canto com mesas
  { const c = [381, (a + b) / 2], g = (x, y, z, L, hh, D, k) => bx(x, yl + y, z, L, hh, D, 0, k), maq = (x, y, z) => { g(x, y, z, .42, .36, .34, rgb(0xb9bfc2)); g(x + .02, y + .36, z, .4, .06, .34, rgb(0x22262a)); g(x - .22, y + .08, z, .04, .16, .2, rgb(0x22262a)); };
    g(384.6, 0, c[1], .7, 1.05, 5.4, rgb(0xf0f1ef)); g(384.6, 1.05, c[1], .85, .05, 5.6, rgb(0x3b4145)); g(384.2, .3, c[1], .06, .3, 4.8, rgb(0xc4202a)); w.addEdge(384.6, c[1] - 2.7, 384.6, c[1] + 2.7, yl + 1.1, .45); g(384.6, 1.1, c[1] + 1.4, .3, .32, .42, rgb(0x22262a)); maq(384.6, 1.1, c[1] - 1.6);
    for (const [z, s] of [[a + .55, 1], [b - .55, -1]]) { for (const y of [.35, 1.1, 1.85]) { g(378.6, y, z, 8.2, .05, .6, rgb(0xd9dcda)); for (let i = 0; i < 9; i++) if (hash(i, y + z) < .85) y < 1.8 ? maq(375 + i * .9, y + .05, z + s * .02) : g(375 + i * .9, y + .05, z, .5, .4 + hash(i, z) * .2, .35, rgb([0x7a2a22, 0xc4202a, 0x5b3a26, 0xe4e0d4][hash(i, 5) * 4 | 0])); } for (const x of [374.6, 378.6, 382.6]) g(x, 0, z, .06, 2.4, .6, rgb(0x8f979c)); w.addEdge(374.5, z, 382.7, z, yl + 2.4, .32); }
    g(387.7, 1.3, c[1], .06, 1.5, 4.2, rgb(0xb01d27)); letras(DT, frente('O', 387.64, 388, c[1] - 2.1, c[1] + 2.1), 'TECNIDELTA', .5, 3.7, yl + 1.8, .5, .03, rgb(0xf4f2ec), .13); for (const [x, z] of [[377, c[1] - 1.6], [377, c[1] + 1.6]]) { pole(x, yl, z, .72, .04, FERRO); g(x, .72, z, .75, .04, .75, rgb(0xeeeae0)); for (const d of [-.75, .75]) { g(x + d, .42, z, .4, .05, .4, rgb(0xb01d27)); pole(x + d, yl, z, .42, .03, FERRO); g(x + d * 1.24, .47, z, .05, .42, .4, rgb(0xb01d27)); } w.addEdge(x - .2, z, x + .2, z, yl + .75, .3); } }
  { const g = frente('O', x0, x0 + 1, b, z1), u = -1123.6 - b, y = g.gy(u + 7); f; const p = 5.2, q = 9.8; g.wall(p, q, y, y, y + 4, y + 4, .04, rgb(0xb5b8ba), 2, { gy: y }); g.box(BT, p - .1, q + .1, y + 4, y + 4.25, 0, .14, rgb(0x8b8f92)); }
  // pátio de alcatrão, zona de cubos a sul e a vedação branca
  const V = z => rua(z) + 5.75, N = [[398, -1202], [384, -1212.8], [366.2, -1226.2]]; { const P = [[V(-1223), -1223], [366.2, -1226], ...[[384, -1212.6], [398, -1201.8]], [x1, -1196], [x1, z0], [x0, z0], [x0, -1128], [V(-1128), -1128]]; chao(P, 5, rgb(0x86827b), .05); } chao([[V(-1126.4) - .4, -1126.4], [x0, -1126.4], [x0, z1 + .9], [V(-1118), z1 + .9]], 1, rgb(0xa39c90), .075); { const P = [[x0 - 1.6, a], [x0 - 1.6, b]]; chao([[x0 - 3, a - .5], [x0 - 1.5, a - .5], [x0 - 1.5, b + .5], [x0 - 3, b + .5]], 6, rgb(0xbdb9af), .12); w.fill([[[x0 - 3, a - .5], [x0 - 1.5, a - .5], [x0 - 1.5, b + .5], [x0 - 3, b + .5]]]); }
  const L = [...N, [363.6, -1226], [V(-1222), -1222]]; for (let z = -1212; z < -1140; z += 12) L.push([V(z), z]); L.push([V(-1134.4), -1134.4]);
  for (let i = 0; i + 1 < L.length; i++) { w.wallRun(...L[i], ...L[i + 1], .55, .18, BRANCO, 1, { rail: 1.3 }); const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), n = Math.max(1, Math.round(l / 2.5)); w.railRun(...L[i], ...L[i + 1], .55, 1.25, 'mesh', 1.25, rgb(0xeef0ee)); for (let k = 0; k <= n; k++) { const x = lerp(L[i][0], L[i + 1][0], k / n), z = lerp(L[i][1], L[i + 1][1], k / n); pole(x, H(x, z), z, 1.9, .035, rgb(0xeef0ee)); } }
  w.wallRun(V(-1126.4), -1126.4, x0, -1126.4, .55, .18, BRANCO, 1, { rail: 1.3 }); w.railRun(V(-1126.4), -1126.4, x0, -1126.4, .55, 1.25, 'mesh', 1.25, rgb(0xeef0ee));
  const pil = (z, L) => { const x = V(z), y = H(x, z); w.wbox(x, y - .4, z, .32, 2.7, L, 0, BRANCO, 0); w.addEdge(x, z - L / 2, x, z + L / 2, y + 2.3, .16); }; pil(-1133.8, 1.3); pil(-1126.6, .5); bx(V(-1133.8) - .17, H(V(-1133.8), -1133.8) + 1.1, -1133.8, .03, .35, .5, 0, rgb(0x8c9296)); { const z = -1127.8, x = V(z); w.wallRun(x, -1129, x, -1126.8, 1.05, .22, BRANCO, 1); bx(x - .13, H(x, z) + .3, z, .03, .5, .55, 0, rgb(0x9a9fa2)); }
  { barras([V(-1129) + .22, -1129.2], [V(-1126.8) + .22, -1126.7], H(V(-1129), -1129) + .12, 1.85, rgb(0xeef0ee), .13); }   // portão de correr, aberto
  for (const [x, z, e] of [[362.6, -1159, 1.25], [362.4, -1147, 1.3]]) w.extraTrees.push([x, 4, z, e]); for (const z of [-1136.6, -1134.2, -1131.9]) contentor(V(z) - 1.35, z, Math.PI / 2, z < -1136 ? rgb(0x3f6f55) : rgb(0x6f7d76), rgb(0x59655f));
  for (let i = 0; i < 7; i++) w.vagas.push([366.6 + (i > 3 ? 4.6 : 0), -1206 + (i % 4) * 7, .1, .5]); w.vagas.push([364, -1121.6, 1.5, .8]); w.tecniB5 = { x: x0 - 4, z: (a + b) / 2 };
}

// ---------- armazém cinzento-escuro encostado à TecniDelta, com frente de rede metálica por cima
function cinzento() {
  const x0 = 359.4, x1 = 405.2, z0 = -1117, z1 = -1094.4, y = Math.max(H(x0 - 1, z0), H(x0 - 1, z1)), h = 7, t = y + h; for (const [l, a, b, c, d] of [['N', x0, x1, z0, z0 + 1], ['L', x1 - 1, x1, z0, -1111], ['S', 395, x1, -1112, -1111], ['L', 394, 395, -1111, z1], ['S', x0, 395, z1 - 1, z1]]) { const f = frente(l, a, b, c, d), g = base(f); f.wall(0, f.L, g, g, t, t, 0, l === 'S' ? BRANCO : CINZAE, l === 'S' ? 1 : CHAPA, {}); w.addEdge(...f.p, ...f.q, t, .1); }
  cobertura(x0, 395, z0, z1, t, .6, rgb(0x8d9294), CHAPA, 'x'); cobertura(394.9, x1, z0, -1111, t, .3, rgb(0x8d9294), CHAPA, 'x');
  const f = frente('O', x0, x0 + 1, z0, z1), L = f.L, V = [[1.4, 5.6, y + .02, y + 3.3], [8.2, 12.6, y + .02, y + 3.3], [15, 16.1, y + .02, y + 2.2], [17.8, 20.6, y + 1.1, y + 2.6]]; f.wall(0, L, y - 1, y - 1, y + 3.7, y + 3.7, 0, BRANCO, 1, { gy: y }); f.wall(0, L, y + 3.7, y + 3.7, t, t, -.5, rgb(0xb9b9b4), 1, { gy: y }); w.addEdge(...f.p, ...f.q, t, .1); f.box(BT, 0, L, y + 3.6, y + 3.85, 0, .2, rgb(0xc4c2ba)); for (const [a, b, p, q] of V) f.plain(DT, a, b, p, q, .02, rgb(0x1d2022)); barras([f.x(1.4, .08), f.z(1.4, .08)], [f.x(5.6, .08), f.z(5.6, .08)], y + .05, 3.2, rgb(0x7f868a), .16, .025, { edge: 0 }); portao(f, 8.2, 12.6, y, 3.3, rgb(0x6b7074), { meio: 1 }); f.cut(DT, 'doorV', 15, 16.1, y, y + 2.2, .03, rgb(0x6b7074)); janela(f, 19.2, y + 1.1, 2.8, 1.5, rgb(0x8d9396), { grade: FERRO });
  { const i = w.T.shops.findIndex(q => q[0] === 'Lusitânia Car'), [text, type] = w.T.shops[i] || []; if (text) w.shopAt.push({ so: 1, i, text, type, f, u: 10.4, a: 8.9, b: 11.9, x: f.x(10.4, 1.1), z: f.z(10.4, 1.1), h: Math.atan2(-f.nx, -f.nz), y: f.gy(10.4) }); }   // a loja que o mapa põe neste edifício
  // andar de cima: janelões por trás da rede em painéis
  for (let u = 1.5; u < L - 2; u += 4.2) f.plain(DT, u, u + 2.8, y + 4.3, y + 5.9, -.47, rgb(0x2f383c)); const n = Math.round(L / 2.05); for (let i = 0; i <= n; i++) f.box(DT, L * i / n - .04, L * i / n + .04, y + 3.8, t + .35, .02, .1, rgb(0xa7adb0)); for (const v of [3.85, 5.2, 6.4, 7.33]) f.box(DT, 0, L, y + v - .03, y + v + .03, .02, .08, rgb(0xa7adb0)); for (let i = 0; i < n; i++) f.cut(DT, 'mesh', L * i / n, L * (i + 1) / n, y + 3.85, t + .33, .05, rgb(0xb4babd));
}

// ---------- garagem de arcos: reboco cinzento, faixa creme e grades verdes; o portão grande está aberto
function arcos() {
  const x0 = 359.4, x1 = 377, z0 = -1093.4, z1 = -1076, y = Math.max(H(x0 - .8, z0), H(x0 - .8, z1), w.T0(370, -1085)) + .04, h = 7.2, REB = rgb(0xc9ccd0), W0 = 0, A = [[1.4, 4.7, 0, 3.1, 1], [6.1, 8.5, 0, 3.1, 1], [9.5, 11.9, 0, 3.1, 1], [12.7, 16.6, 0, 3.9, 2]];
  const S = casco(x0, x1, z0, z1, { y, h, pe: 6.4, cor: rgb(0xd9d9d6), cores: { O: REB }, k: 1, sobe: .8, eixo: 'x', dentro: CREME, kd: 0, piso: rgb(0x8f8c85), rc: rgb(0xaeb2b0), vaos: { O: A.map(([a, b, p, q]) => [a, b, p, q + .9]) } }), f = S.O;
  // enche os cantos por cima de cada arco para os vãos ficarem redondos
  for (const [a, b, , q] of A) { const m = (a + b) / 2, R = (b - a) / 2, n = 10, g = f.g(BT), e = (u, v) => ({ aF: [u, v, 0, 1], aB: [0, 0, 0, .5] }), P = (u, yy, d) => [f.x(u, d), yy, f.z(u, d)], arco = u => y + q + .9 * Math.sqrt(Math.max(0, 1 - ((u - m) / R) ** 2)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), r = lerp(a, b, (i + 1) / n), t = y + q + .92; for (const [d, s] of [[.005, 1], [-.225, -1]]) g.quad(P(p, arco(p), d), P(r, arco(r), d), P(r, t, d), P(p, t, d), s > 0 ? REB : CREME, e(p, arco(p) - y), e(r, arco(r) - y), e(r, t - y), e(p, t - y), [f.nx * s, 0, f.nz * s]); g.quad(P(p, arco(p), 0), P(r, arco(r), 0), P(r, arco(r), -.22), P(p, arco(p), -.22), REB, e(p, 0), e(r, 0), e(r, .2), e(p, .2), [0, -1, 0]); } }
  f.wall(0, f.L, y + 5, y + 5, y + h + .5, y + h + .5, .05, CREME, 0, { gy: y }); f.box(BT, 0, f.L, y + 4.95, y + 5.1, 0, .1, rgb(0xb9bcbf)); 
  const gr = (a, b, q, d = -.12, o = {}) => { const m = (a + b) / 2, R = (b - a) / 2, n = Math.round((b - a) / .17); for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n), t = q + (o.recto ? 0 : .88 * Math.sqrt(Math.max(0, 1 - ((u - m) / R) ** 2))); f.box(DT, u - .013, u + .013, y + .05, y + t, d - .013, d + .013, VERDE, 'flr'); f.box(DT, u - .013, u + .013, y + .05, y + t, d - .013, d - .012, VERDE, 'f'); } for (const v of [.08, 1.1, q]) f.box(DT, a, b, y + v - .03, y + v + .03, d - .02, d + .02, VERDE); f.box(DT, a, b, y + .05, y + 1.05, d - .012, d + .012, VERDE); if (!o.livre) w.addEdge(f.x(a, d), f.z(a, d), f.x(b, d), f.z(b, d), y + q, .06); };
  for (const [a, b, , q, k] of A) if (k === 1) gr(a, b, q); { const [a, b, , q] = A[3], m = (a + b) / 2; f.box(DT, a, b, y + q - .04, y + q + .04, -.14, -.1, VERDE); f.box(DT, m - .05, m + .05, y + q, y + q + .85, -.14, -.1, VERDE); for (let i = 0; i <= 22; i++) { const u = lerp(a, b, i / 22), t = .88 * Math.sqrt(Math.max(0, 1 - ((u - m) / (m - a)) ** 2)); f.box(DT, u - .013, u + .013, y + q, y + q + t, -.133, -.107, VERDE, 'flr'); } for (const [u, s] of [[a, 1], [b, -1]]) { const p = [f.x(u, -.15), f.z(u, -.15)], r = [f.x(u + s * .15, -2.05), f.z(u + s * .15, -2.05)]; barras(p, r, y + .06, q - .1, VERDE, .15, .026, { trav: [.02, .27, .98] }); } }
  // por dentro: parede do fundo com janelas de dois andares, vigas e material de oficina
  const g = frente('O', x1 - .24, x1, z0 + .2, z1 - .2); for (let i = 0; i < 6; i++) { janela(g, 1.7 + i * 2.75, y + 3.7, 1.1, 1.7, rgb(0x2b2f33)); if (i !== 2) janela(g, 1.7 + i * 2.75, y + 1, 1.3, 1.3, rgb(0xe9ebe8)); } g.cut(DT, 'doorV', 6.6, 7.6, y, y + 2.15, .05, rgb(0x7f8487)); g.box(DT, 9, 9.8, y + 3, y + 3.5, 0, .3, rgb(0xd9dcda));
  for (const u of [3, 7, 11, 15]) beam(DT, [x0 + .3, y + 6.1, z0 + u], [x1 - .3, y + 6.1, z0 + u], .09, VERDE); w.vagas.push([365.6, -1090.6, -1.57, .95], [365.6, -1086.6, -1.57, .95], [371.8, -1081, 0, .7]);
  bx(375.6, y, -1091.6, 1.6, .9, 2.6, 0, rgb(0x5f6b62)); bx(375.6, y + .9, -1091.6, 1.7, .06, 2.7, 0, rgb(0x8a6a4c)); w.addEdge(375.6, -1092.8, 375.6, -1090.4, y + 1, .8); for (let i = 0; i < 4; i++) { BT.at(374, -1077).lathe(373 + (i % 2) * .2, y + i * .24, -1077.2, [[.34, 0], [.36, .05], [.36, .19], [.34, .24], [.18, .24]], 12, rgb(0x232527), { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }); }
}

// ---------- a sul dos arcos: lote com paletes, armazém de rebordo azul, casinha branca do jardim, ecopontos e palmeiras
function sul() {
  const palete = (x0, z0, x1, z1, h = 1.3) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.2)), r = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), y = H(x, z) - .05, c = rgb([0x8a6a4c, 0x7a5d44, 0x97785a][hash(x, z) * 3 | 0]), q = (hash(i, z) - .5) * .14; for (let k = 0; k < 6; k++) bx(x, y + .05 + k * (h / 6), z, L / n - .06, .13, .03, r + q, c); for (const s of [-.45, 0, .45]) bx(x + Math.cos(r) * s, y, z - Math.sin(r) * s, .09, h, .1, r + q, c); } w.addEdge(x0, z0, x1, z1, H(x0, z0) + h, .12); };
  palete(359.6, -1075.4, 359.2, -1072, 1.5); for (const [z, h] of [[-1075.6, 2.6], [-1068, 1.9]]) pole(359.5, H(359.5, z) - .1, z, h, .08, rgb(0x7a6048)); w.wallRun(359, -1071.8, 358, -1060, .35, .25, rgb(0xa8a294), 1, {}); barras([359, -1071.8], [358, -1060], (x, z) => H(x, z) + .3, 1.2, rgb(0x8b8f86), 2.4, .06, { trav: [.4, .95] });
  { const v = volume(357.5, 371, -1060, -1051, 5, CAL, { k: BLOCOS, lados: 'LON', sobe: .4, eixo: 'x', rc: AZUL }); for (const l of 'ON') { const f = v[l]; f.wall(0, f.L, v.y1 - .75, v.y1 - .75, v.y1 + .3, v.y1 + .3, .06, AZUL, CHAPA, { gy: v.y1 - .75 }); } }
  { const b = w.B[2419]; if (b) for (const f of b.F) { if (f.L < 3) continue; const t = b.eave, y = Math.max(f.gy(.5), f.gy(f.L - .5)); f.wall(0, f.L, t - .75, t - .75, t + .3, t + .3, .06, AZUL, CHAPA, { gy: t - .75 }); if (f.nx < -.9) { portao(f, 11.4, 16.2, y, 4, rgb(0x3d6fb5), { meio: 1 }); f.wall(16.6, f.L - .2, y, y, y + 3.4, y + 3.4, .03, rgb(0xb9c6d6), 2, { gy: y }); for (const u of [3, 7]) janela(f, u, y + 2.6, 1.8, .7, rgb(0x3d6fb5)); } } }
  { const b = w.B[2396]; if (b) { const O2 = b.F.find(f => f.nx < -.9 && f.L > 3), N = b.F.find(f => f.nz < -.9 && f.L > 3), y = b.gy; for (const [f, u] of [[O2, 4.2], [N, 2.2]]) if (f) janela(f, u, f.gy(u) + 1.75, 1.3, .65, FERRO, { moldura: rgb(0xd9d7ce) }); } }
  { const x = 361.6, z = -989.6, y = H(x, z); w.wbox(x, y - .5, z, 2.7, 8.6, 2.7, 0, BRANCO, 0); w.wbox(x, y + 8.1, z, 3.1, .35, 3.1, 0, rgb(0xe6e2d8), 0); bx(x - 1.36, y + 6.9, z, .03, .7, 1.1, 0, rgb(0x3a4448)); bx(x - 1.36, y, z, .04, 2.1, .9, 0, rgb(0x6b7074)); w.addEdge(x - .6, z, x + .6, z, y + 8, 1.35); w.wallRun(359.2, -1000, 359.4, -991, 1.1, .2, BRANCO, 1); }
  [[0x5b4636, -1006.8], [0x24457e, -1005.4], [0x1f5fa8, -1004], [0x2e6b45, -1002.6], [0xd9a92e, -1001.2]].forEach(([k, z]) => { const x = 357.6, y = H(x, z), c = rgb(k); bx(x, y, z, 1.15, 1.45, 1.25, 0, c); DT.at(x, z).box(x, y + 1.45, z, 1.15, .32, 1.25, c.map(v => v * .75), pb, 0, .75, .7); bx(x - .585, y + 1.05, z, .02, .2, .6, 0, FERRO); bx(x - .585, y + .45, z, .02, .35, .5, 0, rgb(0xe9ebe8)); w.addEdge(x, z - .4, x, z + .4, y + 1.7, .55); });
  bx(357.6, H(357.6, -1008.4), -1008.4, .5, 1.05, 1, 0, rgb(0xc4c2ba)); w.addEdge(357.6, -1008.8, 357.6, -1008, H(357.6, -1008.4) + 1, .28); palete(357.8, -1015.4, 357.8, -1009.4); palete(357.8, -1009.4, 365, -1009); palete(365, -1009, 365, -1015.4); palete(357.8, -1015.4, 365, -1015.4);
  for (const [x, z, e] of [[366.6, -1008.6, 1.35], [367.4, -1004.4, 1.4], [366.4, -997, 1.25]]) w.extraTrees.push([x, 4, z, e]); for (const z of [-984, -976.5, -968.6, -960.8]) w.extraTrees.push([343.9, 14, z, 1.05]);
  // jardim da frente das casas do gaveto, com murete branco e rodapé ocre
  { const P = [[330, -999.2], [344.6, -999.2], [344.6, -986]]; for (let i = 0; i < 2; i++) { w.wallRun(...P[i], ...P[i + 1], .85, .2, BRANCO, 0, { H: .35, band: OCRE, cap: rgb(0xe9e4d6) }); } }
}

// ---------- postes de madeira e os cabos por cima da rua
function postes() {
  const L = [[346, -1217.5], [345.9, -1186], [345.9, -1152], [345.8, -1127], [345.8, -1096], [345.8, -1055], [345.6, -1016]].map(([x, z]) => poste(x, z, 8.2)), D = [[359.9, -1205], [359.1, -1174], [358.6, -1150], [357.9, -1112], [357.4, -1074.6], [355.8, -1030]].map(([x, z], i) => poste(x, z, 8.6, { c: 0x7d6a55 }));
  for (const Q of [L, D]) for (let i = 0; i + 1 < Q.length; i++) for (const d of [-.05, .05]) fio(Q[i], Q[i + 1], 8, .3, d); fio(L[1], D[1]); fio(L[3], D[3]); fio(L[5], D[4]);
  // poste do transformador, à esquina do pátio
  { const x = 365.4, z = -1222.6, t = poste(x, z, 10.4, { betao: 1, r: .24, cruz: 0 }), y = H(x, z); for (const h of [9.9, 8.9, 8]) bx(x, y + h, z, 1.7, .1, .1, .4, rgb(0x6d7073)); for (const [h, s] of [[10, .7], [10, -.7], [10, 0], [9, .7], [9, -.7]]) pole(x + s * .92, y + h, z - s * .39, .24, .06, rgb(0x5a3a2c)); bx(x + .55, y + 6.1, z - .1, .95, 1.15, .75, .4, rgb(0x6f7678)); for (const s of [-.25, 0, .25]) pole(x + .55 + s, y + 7.25, z - .1, .3, .05, rgb(0x5a3a2c)); bx(x + .3, y + 6, z - .05, 1.5, .1, .1, .4, rgb(0x6d7073)); fio([x, y + 9.9, z], D[0], 8, .4); fio([x, y + 9.9, z], [420, w.T0(420, -1230) + 9, -1232], 8, .8); }
}
