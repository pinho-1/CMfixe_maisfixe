import { w, BT, DT, FT, X, pb, beam, pole, chao } from './places.js';
import { rgb, lerp, hash, TAU } from './util.js';
import { LISO, poste, fio } from './casco.js';
import { manta } from './cultura.js';
import { letras } from './letras.js';
import { fac, laje, piso, sala, parede, fachada, movel, trava, caixa, balcao, prateleiras, garrafas, banco, mesa, quadroParede, televisao, vitrina, disco } from './entrar.js';

// Rua Zeca Afonso, na esquina da Casa do Benfica, a partir da fotografia: casa branca e vermelha com a frente curva e toldos pretos, largo de tijolo cor de laranja com faixas creme, patamar com muro branco, canteiro de xisto, campo vedado com palmeiras e pérgula.
// O interior da casa é inventado.
const BRANCO = rgb(0xf4f4f2), VERM = rgb(0xd8352c), VERME = rgb(0x9c1f22), LARANJA = rgb(0xd07a5b), CREME = rgb(0xe4c49a), TELHA = rgb(0xd9703f), PRETO = rgb(0x1b1d20), LONA = rgb(0x43474c), ESCURO = rgb(0x111214), VIDRO = rgb(0x2e353a), XISTO = rgb(0x857a60), CAPA = rgb(0xb5604a), BETAO = rgb(0xc9c2b4), REDE = rgb(0x2d5f45), MALHA = rgb(0x5f9c80), FERRO = rgb(0x2b3033), RELVA = rgb(0x7d9a45), FOLHA = rgb(0x4f7032), MADEIRA = rgb(0x6b4630), INOX = rgb(0xb4babd), LAJETA = rgb(0xb7ab97), PLAST = rgb(0xf0561d);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), certo = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? [...P].reverse() : P, ret = (x0, x1, z0, z1) => certo([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), px = (f, u, d = 0) => [f.x(u, d), f.z(u, d)];

const CASA = 3343, LOJA = 'Casa do Benfica';
export const ZECA = { [CASA]: { skip: 1, open: 1, nof: [0, 1, 2, 3, 4, 5, 6] } };

// ---------- mapa: passeio redondo na esquina da laranjeira, sem o murete que lá estava, e sem passadeira no cruzamento
export function preparaZeca(T) {
  const le = R => { let x = 0, z = 0; const o = []; for (let i = 0; i < R.length; i += 2) { x += R[i]; z += R[i + 1]; o.push([x / T.q + T.x0, z / T.q + T.z0]); } return o; }, grava = P => { let x = 0, z = 0; return P.flatMap(p => { const a = Math.round((p[0] - T.x0) * T.q), b = Math.round((p[1] - T.z0) * T.q), d = [a - x, b - z]; x = a; z = b; return d; }); }, perto = (p, x, z) => Math.hypot(p[0] - x, p[1] - z) < .3, tem = (P, x, z) => P.some(p => perto(p, x, z));
  const CANTO = [[762, -830.85], [763.2, -830.25], [764.2, -830.15], [764.95, -830.5], [765.4, -831.15], [765.6, -832.3], [765.55, -834.5], [765.15, -838]];
  for (const q of T.pav) { const P = le(q[2]); if (tem(P, 731.4, -833.6) && tem(P, 764.7, -831)) q[2] = grava(P.flatMap(p => perto(p, 764.7, -831) ? CANTO.slice(0, 4) : perto(p, 763, -832.1) || perto(p, 762.3, -832.6) ? [] : [p])); else if (tem(P, 763.8, -868.1) && tem(P, 764.7, -831)) q[2] = grava(P.flatMap(p => perto(p, 764.7, -831) ? CANTO.slice(3) : perto(p, 765, -831) ? [] : [p])); }
  T.kerb = T.kerb.map(R => { const P = le(R); return tem(P, 765, -831) && tem(P, 765.8, -868.7) ? grava(P.flatMap(p => perto(p, 765, -831) ? [...CANTO].reverse() : [p])) : R; });
  T.cross = T.cross.filter(([x, z]) => Math.hypot(x / 10 - 760, z / 10 + 827.4) > 2);
  // casas de dois andares do outro lado da rua de baixo
  T.b[3346][1] = 65; T.vis[3346] = { ...T.vis[3345], E: { 2: 'w d . w|w . . w' } };
  // o murete do quintal da esquina recua até à casa
  for (const m of T.gw) if (Math.abs(m[1] - 7630) < 3 && Math.abs(m[2] + 8378) < 3 && m.length === 5) m.splice(1, 4, 7584, -8332, 7584, -8374); else if (Math.abs(m[1] - 7628) < 3 && Math.abs(m[2] + 8331) < 3 && m.length === 5) m.splice(1, 4, 7630, -8378, 7607, -8378);
}
// ---------- relevo: a rua chega plana ao cruzamento, e o largo e o campo ficam à altura do passeio
const COTAS = { '750,-837.5': 58.62, '750,-825': 58.5, '750,-812.5': 58.45, '762.5,-837.5': 57.9, '762.5,-825': 57.72, '762.5,-812.5': 57.66, '775,-837.5': 57.42, '775,-825': 57.4, '775,-812.5': 57.4, '775,-800': 57.32 };
export function relevoZeca(hh, N, x0, z0, cel) { const o = (x, z) => Math.round((z - z0) / cel) * (N + 1) + Math.round((x - x0) / cel); for (const k in COTAS) hh[o(...k.split(',').map(Number))] = COTAS[k]; for (let x = 787.5; x < 840; x += cel) for (const [z, y] of [[-850, 57.3], [-837.5, 57.45], [-825, 57.45], [-812.5, 57.45], [-800, 57.1]]) hh[o(x, z)] = Math.max(hh[o(x, z)], y); }
export function acabaZeca() {
  const L = (x, z) => w.lamps.find(l => Math.hypot(l[0] - x, l[2] - z) < 2.5), poe = (l, x, z) => { if (l) { l[0] = x; l[1] = w.H(x, z); l[2] = z; } }; poe(L(771.6, -834.6), 772, -853.5); poe(L(772, -820.6), 772, -803.4);
  w.lamps.push([803.2, w.H(803.2, -801.6), -801.6, 0, 1]); trava([803.15, -801.6], [803.25, -801.6], w.H(803.2, -801.6) + 3, .1);
}

// ---------- alturas do largo: R é o passeio; F o chão da casa e da esplanada redonda; o patamar sobe para a rua
const R = 57.65, F = 57.76, base = x => 57.6 + .12 * clamp((x - 773.4) / 12), DEQUE = certo([[773.4, -818.6], [777.8, -816.5], [786.4, -810.6], [786.4, -805.4], [773.4, -805.4]]), deque = x => Math.max(base(x), 58.46 - (x - 773.4) * .0595);
const largo = (x, z) => w.inPoly(x, z, DEQUE) ? deque(x) : base(x);
// frente curva: canto redondo da casa (C1) e corpo redondo do bar (C2); os ângulos contam-se de poente para sul
const C1 = [775.7, -830.6, 3.2], C2 = [780.25, -827.5, 2.35], arco = ([x, z, r], g, d = 0) => { const a = g * Math.PI / 180; return [x - Math.cos(a) * (r + d), z + Math.sin(a) * (r + d)]; }, ESP = [781.2, -827.2, 3.6], X0 = 772.5, X1 = 782.6, ZN = -845.7, ZM = -832;
const PF = d => certo([[X0 + d, ZM + .1], [X0 + d, C1[1]], ...[15, 30, 45, 60, 75].map(g => arco(C1, g, -d)), [C1[0], C1[1] + C1[2] - d], [778.1, C1[1] + C1[2] - d], ...[10, 25, 40, 55, 72, 108, 125, 140, 155, 170].map(g => arco(C2, g, -d)), [X1 - d, C2[1] - .1], [X1 - d, ZM + .1]]), PT = ret(X0 + .2, X1 - .2, ZN + .2, ZM - .1);
const LARGO = certo([[X0 + .1, ZN], [X1, ZN], [X1, -829], [790.4, -829], [790.4, -816.7], [806, -816.7], [806, -805.4], [773.4, -805.4], [773.4, -827.6], [X0 + .1, -829]]);

// ---------- peças
// janelas em arco cegas: moldura vermelha com pés abertos, postigo em cima e uma bola a meio
function arcoCego(f, u, ac) {
  const g = f.g(DT), P = (a, y, d = .03) => [f.x(u + a, d), R + y, f.z(u + a, d)], N = [f.nx, 0, f.nz], q = (a, b, c, d, cor = VERM, e = .03) => g.quad(P(...a, e), P(...b, e), P(...c, e), P(...d, e), cor, pb, pb, pb, pb, N), A = .545, B = .43, Y = 2.7, el = (r, h, i) => { const t = Math.PI * (1 - i / 10); return [Math.cos(t) * r, Y + Math.sin(t) * h]; };
  for (const s of [-1, 1]) { q([s * A, 1.05], [s * B, 1.05], [s * B, Y], [s * A, Y]); q([s * .68, .76], [s * B, .76], [s * B, 1.05], [s * A, 1.05]); q([s * .68, .76], [s * A, 1.05], [s * .56, .98], [s * .68, .8]); }
  for (let i = 0; i < 10; i++) { const a = el(A, .31, i), b = el(A, .31, i + 1), c = el(B, .2, i), d = el(B, .2, i + 1); q(c, d, b, a); q([c[0], 2.36], [d[0], 2.36], d, c, VIDRO, .012); }
  q([-B, 2.28], [B, 2.28], [B, 2.37], [-B, 2.37]); disco(f, u, R + 1.5, .075, .03, VERM, DT, 12);
  if (ac) { f.box(DT, u - .4, u + .4, R + 2.33, R + 2.8, 0, .42, rgb(0x9ea19f)); f.box(DT, u - .34, u - .02, R + 2.42, R + 2.72, .42, .43, PRETO, 'f'); for (let i = 0; i < 6; i++) f.box(DT, u + .06, u + .34, R + 2.42 + i * .055, R + 2.44 + i * .055, .42, .432, rgb(0x767976), 'f'); }
  else { q([-.03, 2.37], [.03, 2.37], [.03, 2.88], [-.03, 2.88], VERM, .02); for (const s of [-1, 1]) q([s * .09, 2.4], [s * .2, 2.4], [s * .2, 2.8], [s * .09, 2.82], rgb(0xcfd3d0), .016); }
}
// toldo escuro em abóbada ao longo de um caminho [x, z, nx, nz], com as duas pontas redondas; k é o arredondado de cada ponto
function toldo(C, y1, y0, D, passo, r = .5) {
  const S = [0]; for (let i = 1; i < C.length; i++) S.push(S[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); const T = S.at(-1), em = s => { let i = 1; while (i < C.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]), a = C[i - 1], b = C[i], q = a.map((v, k) => lerp(v, b[k], t)), l = Math.hypot(q[2], q[3]); return [q[0], q[1], q[2] / l, q[3] / l, Math.sqrt(Math.max(.0004, 1 - (1 - Math.min(1, s / r, (T - s) / r)) ** 2))]; };
  const pontas = [0, .03, .12, .27, .5, .75], P = [...pontas.map(t => t * r), ...S.filter(s => s > r && s < T - r), ...pontas.map(t => T - t * r).reverse()].map(em), n = 12, V = (c, j, m = 0) => { const t = j / n * Math.PI / 2, d = (D - m) * Math.sin(t) * c[4]; return [c[0] + c[2] * d, y0 + (y1 - y0 - m) * Math.cos(t) * lerp(c[4], 1, .25) , c[1] + c[3] * d]; };
  const g = DT.at(C[0][0], C[0][1]), N = (a, b, j) => { const u = V(a, j), v = V(b, j), q = V(a, j + 1), A = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], B = [q[0] - u[0], q[1] - u[1], q[2] - u[2]], o = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...o) || 1, k = o[1] < 0 ? -1 : 1; return o.map(v => v * k / l); };
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; for (let j = 0; j < n; j++) { const m = N(a, b, j), brilho = .9 + .55 * Math.sin(Math.PI * clamp((j + .8) / n)) ** 2; g.quad(V(a, j), V(a, j + 1), V(b, j + 1), V(b, j), LONA.map(v => v * brilho), pb, pb, pb, pb, m); g.quad(V(a, j, .012), V(a, j + 1, .012), V(b, j + 1, .012), V(b, j, .012), ESCURO, pb, pb, pb, pb, m.map(v => -v)); }
    const p = V(a, n), q = V(b, n), f = fac([p[0], p[2]], [q[0], q[2]]); if (f.L > .01) { f.plain(DT, 0, f.L, y0 - .15, y0, 0, PRETO); f.plain(DT, 0, f.L, y0 - .15, y0 - .135, .004, rgb(0x3a3d41)); fac(f.q, f.p).plain(DT, 0, f.L, y0 - .15, y0, .01, ESCURO); } }
  for (let k = 1, m = Math.max(2, Math.round(T / passo)); k < m; k++) { const c = em(k / m * T); for (let j = 0; j < n; j++) { const s = V(c, j), t = V(c, j + 1); beam(DT, [s[0], s[1], s[2]], [t[0], t[1], t[2]], .011, rgb(0x33363a)); } }
}
const caminho = (C, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const g = lerp(a, b, i / n), t = g * Math.PI / 180; return [...arco(C, g), -Math.cos(t), Math.sin(t)]; });
// murete com alturas próprias de cada lado: `cimo` e `pe` são funções do ponto
function murete(P, cimo, pe, e, cor, k = LISO, capa) { for (let i = 0; i + 1 < P.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / 5)); for (let j = 0; j < n; j++) { const at = t => [lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)], a = at(j / n), b = at((j + 1) / n), f = fac(a, b), r = fac(px(f, f.L, -e), px(f, 0, -e)), ya = cimo(...a), yb = cimo(...b); f.wall(0, f.L, pe(...a), pe(...b), ya, yb, 0, cor, k, { gy: pe(...a) }); r.wall(0, f.L, pe(...b), pe(...a), yb, ya, 0, cor, k, { gy: pe(...a) }); const Q = (u, d, y) => [f.x(u, d), y, f.z(u, d)], o = capa ? .05 : 0, h = capa ? .06 : 0, c = capa || cor, E = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, g = f.g(BT);
    g.quad(Q(0, o, ya + h), Q(f.L, o, yb + h), Q(f.L, -e - o, yb + h), Q(0, -e - o, ya + h), c, E, E, E, E, [0, 1, 0]); if (capa) { g.quad(Q(0, o, ya), Q(f.L, o, yb), Q(f.L, o, yb + h), Q(0, o, ya + h), c, E, E, E, E, [f.nx, 0, f.nz]); g.quad(Q(0, -e - o, ya), Q(f.L, -e - o, yb), Q(f.L, -e - o, yb + h), Q(0, -e - o, ya + h), c, E, E, E, E, [-f.nx, 0, -f.nz]); } if (!i && !j) fac(px(f, 0, -e), px(f, 0)).wall(0, e, pe(...a), pe(...a), ya, ya, 0, cor, k, { gy: pe(...a) }); if (i === P.length - 2 && j === n - 1) fac(px(f, f.L), px(f, f.L, -e)).wall(0, e, pe(...b), pe(...b), yb, yb, 0, cor, k, { gy: pe(...b) });
    trava(px(f, 0, -e / 2), px(f, f.L, -e / 2), Math.max(ya, yb), e / 2); } } }
// cadeira de plástico; h: para onde olha quem se senta
function cadeira(x, z, h, y, c) { const s = Math.sin(h), k = Math.cos(h), b = (a, d, e, L, H, D) => FT.at(x, z).box(x + a * k + d * s, y + e, z - a * s + d * k, L, H, D, c, pb, h); for (const a of [-.2, .2]) for (const d of [-.19, .19]) b(a, d, 0, .045, .42, .045); b(0, 0, .42, .46, .035, .44); b(0, -.21, .47, .44, .4, .03); for (const a of [-.22, .22]) { b(a, 0, .62, .04, .03, .42); b(a, .19, .44, .035, .2, .035); } trava([x - .05, z], [x + .05, z], y + .5, .2); }
// sebe aparada e trepadeira, em troços irregulares
const verde = (a, b, y, h, D, cor, passo = 1.1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / passo)), r = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); w.wbox(x, y, z, L / n + .12, h * (.85 + hash(x, z) * .35), D * (.88 + hash(z, x) * .25), r + (hash(i, x) - .5) * .12, cor.map(v => v * (.82 + hash(x, i) * .4)), 9, { v0: 0 }); } };

// ---------- a casa
// cortinas corridas, cor de vinho, por trás das grades
const cortina = (f, a, b, s) => { const n = Math.round((b - a) / .08); for (let k = 0; k < n; k++) for (const d of [-.17, -.18]) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n), c = rgb([0x6d4148, 0x55323a, 0x7a4b50][(k + s) % 3]); d === -.17 ? f.plain(DT, p, q, R + 1.3, R + 2.4, d, c) : fac(px(f, b, d), px(f, a, d)).plain(DT, b - q, b - p, R + 1.3, R + 2.4, 0, c); } };
function casa() {
  const DT0 = 60.62, D = { dentro: rgb(0xf0ece2), y: F, teto: DT0 }, Y0 = 56.8, E = R + 3.42, T1 = R + 4.25, T2 = R + 4.87, z = { z: F, gy: R, ...D }, J = (o = {}) => ({ c: VERM, n: 1, d: -.08, int: 1, e: .05, peit: VERM, gr: rgb(0xe9e7e1), gd: -.03, gp: .14, gt: 2, ...o });
  // nave comprida: parede da rua com os cinco arcos, traseira, empena norte
  const O = fac([X0, ZN], [X0, ZM]), L = fac([X1, ZM], [X1, ZN]), N = fac([X1, ZN], [X0, ZN]);
  fachada(O, Y0, E, [], BRANCO, LISO, z); for (let i = 0; i < 5; i++) arcoCego(O, 1.5 + i * 2.78, i === 4); O.box(DT, 0, O.L, E - .13, E - .02, 0, .03, VERM, 'ftb');
  beam(DT, [X0 - .16, E + .02, ZN], [X0 - .16, E + .02, ZM + .05], .055, BRANCO); { const x = X0 - .07, z1 = ZM + .02; beam(DT, [X0 - .16, E, z1], [x, E - .22, z1], .04, BRANCO); beam(DT, [x, E - .2, z1], [x, R, z1], .04, BRANCO); for (const y of [.5, 1.9, 2.9]) O.box(DT, O.L - .04, O.L + .08, R + y, R + y + .04, 0, .12, rgb(0xd6d8d8)); }
  fachada(L, Y0, E, [['j', 1.6, 3, 1.1, 2.1, J({ n: 2 })], ['p', 4.6, 5.6, 0, 2.1, { c: VERME, d: -.08 }], ['j', 7, 8.4, 1.1, 2.1, J({ n: 2 })], ['j', 10.2, 11.6, 1.1, 2.1, J({ n: 2 })]], BRANCO, LISO, z); fachada(N, Y0, E, [], BRANCO, LISO, z);
  { const g = BT.at((X0 + X1) / 2, (ZN + ZM) / 2), xm = (X0 + X1) / 2, bal = .22, yb = E - .02, ym = R + 5.42, l = Math.hypot(xm - X0 + bal, ym - yb), e = (u, v) => ({ aF: [u, v, 0, 5], aB: [0, 0, 0, .4] }); for (const s of [-1, 1]) { const x = s < 0 ? X0 - bal : X1 + bal, n = [s * (ym - yb) / l, (xm - X0 + bal) / l, 0]; g.quad([x, yb, ZN + .2], [x, yb, ZM - .1], [xm, ym, ZM - .1], [xm, ym, ZN + .2], TELHA, e(0, 0), e(ZM - ZN, 0), e(ZM - ZN, l), e(0, l), n); g.quad([x, yb - .06, ZN + .2], [x, yb - .06, ZM - .1], [xm, ym - .06, ZM - .1], [xm, ym - .06, ZN + .2], BRANCO, e(0, 0), e(1, 0), e(1, 1), e(0, 1), n.map(v => -v)); } beam(DT, [xm, ym + .02, ZN + .2], [xm, ym + .02, ZM - .1], .09, TELHA.map(v => v * .85)); }
  // platibandas em degraus nas duas pontas do telhado
  for (const [f, y0] of [[N, E - .1], [fac([X0, ZM + .12], [X1, ZM + .12]), R + 3.4]]) for (const [a, b, h] of [[0, 1.25, 4.22], [1.25, 2.5, 4.66], [2.5, 3.75, 5.1], [3.75, 6.35, 5.58], [6.35, 7.6, 5.1], [7.6, 8.85, 4.66], [8.85, 10.1, 4.22]]) { f.box(BT, a, b, y0, R + h, -.24, .001, BRANCO); f.box(BT, a - .02, b + .02, R + h - .05, R + h, -.27, .03, rgb(0xe6e6e3)); fac(px(f, b, -.24), px(f, a, -.24)).plain(DT, 0, b - a, y0, R + h, .002, BRANCO); }
  // corpo da frente: rés da rua, canto redondo e parede do largo, com a janela vermelha de três panos
  const pano = (f, h, V, o = {}) => { fachada(f, Y0, R + 3.5, V, BRANCO, LISO, z); f.wall(0, f.L, R + 3.5, R + 3.5, h, h, 0, BRANCO, LISO, { gy: R }); fac(px(f, f.L, -.2), px(f, 0, -.2)).wall(0, f.L, R + 3.4, R + 3.4, h, h, 0, BRANCO, LISO, { gy: R }); f.box(BT, 0, f.L, h - .02, h, -.21, .012, BRANCO, 't'); };
  const alto = [fac([X0, ZM], arco(C1, 0)), ...[[0, 11], [11, 22], [22, 33], [33, 47.7], [47.7, 62.3], [62.3, 77], [77, 90]].map(([a, b]) => fac(arco(C1, a), arco(C1, b))), fac(arco(C1, 90), [777.95, C1[1] + C1[2]])];
  alto.forEach((f, i) => { pano(f, T1, i > 3 && i < 7 ? [['j', .02, f.L - .02, 1.3, 2.36, J()]] : i === 8 ? [['j', .75, 1.65, 1.3, 2.36, J()]] : []); f.box(DT, i ? 0 : .13, f.L, T1 - .1, T1 + .015, 0, .028, VERM, 'ftb'); f.box(DT, i ? 0 : .13, f.L, R + 3.42, R + 3.52, 0, .028, VERM, 'ftb'); if (i > 3 && i !== 7) cortina(f, i === 8 ? .78 : .03, i === 8 ? 1.62 : f.L - .03, i); });
  { const f = alto[0], q = (a, b, y0, y1) => f.box(DT, a, b, y0, y1, 0, .027, VERM, 'fr'), g = f.g(DT), P = (u, y) => [f.x(u, .027), y, f.z(u, .027)], N1 = [f.nx, 0, f.nz]; q(.13, .26, R + 3.45, T1); g.tri(P(.26, T1 - .1), P(.43, T1 - .1), P(.26, T1 - .27), VERM, pb, pb, pb, N1); g.tri(P(.26, R + 3.52), P(.43, R + 3.52), P(.26, R + 3.69), VERM, pb, pb, pb, N1); const s = alto[8]; s.box(DT, s.L - .13, s.L, R + 3.45, T1, 0, .027, VERM, 'fl'); disco(alto[5], alto[5].L * .8, R + 3.88, .09, .02, VERM, DT, 14); }
  { const f = alto[2]; f.plain(DT, .16, .44, R + .92, R + 1.2, .012, rgb(0x08090a)); disco(f, .16, R + .65, .06, .014, rgb(0x08090a), DT, 12); }
  // corpo redondo do bar: três riscas vermelhas, janelas com grade e a porta virada ao largo
  const ANG = [[4, 17], [17, 30], [30, 43], [43, 50], [50, 61], [61, 72], [72, 108], [108, 119], [119, 130], [130, 137], [137, 150], [150, 163], [163, 176]], bar = ANG.map(([a, b]) => fac(arco(C2, a), arco(C2, b)));
  bar.forEach((f, i) => { pano(f, T2, i === 6 ? [['o', .12, f.L - .12, 0, 2.28, { c: VERM, folha: [-.6, .6] }]] : i === 3 || i === 9 ? [] : [['j', .015, f.L - .015, 1.25, 2.36, J({ gr: i < 6 && i > 3 ? 0 : rgb(0xe9e7e1) })]]); for (const y of [3.6, 4.2, 4.76]) f.box(DT, 0, f.L, R + y, R + y + .12, 0, .028, VERM, 'ftb'); });
  { const f = fac(arco(C2, 176), [X1, ZM]); pano(f, T1, []); f.box(DT, 0, f.L, T1 - .1, T1 + .015, 0, .028, VERM, 'ftb'); const g = fac([X1, C2[1] - .1], [777.9, C2[1] - .1]); g.wall(0, g.L, R + 3.4, R + 3.4, T2, T2, 0, BRANCO, LISO, { gy: R }); laje(certo(PF(.1)), R + 3.62, rgb(0xb9b7b0), 10); laje(certo([...ANG.map(([a]) => arco(C2, a, -.1)), arco(C2, 176, -.1)]), R + 4.3, rgb(0xb9b7b0), 10); }
  caixa(778.03, F, C1[1] + C1[2] - .13, .2, DT0 - F, .3, 0, D.dentro, DT);
  // toldos
  toldo([...caminho(C1, 20, 90, 9), [777, C1[1] + C1[2], 0, 1]], R + 3.2, R + 2.44, .95, .85); toldo(caminho(C2, 6, 174, 15), R + 3.24, R + 2.46, .95, .62);
  { const a = arco(C2, 60, .955), b = arco(C2, 120, .955), n = 9; let u = 0; for (const [t, i] of [['CASA', 0], ['DO', 1], ['BENFICA', 2]]) { const g0 = [62, 82, 95][i], g1 = [78, 90, 121][i], f = fac(arco(C2, g0, .97), arco(C2, g1, .97)); if (t !== 'BENFICA') letras(DT, f, t, .02, f.L - .02, R + 2.34, .075, .03, rgb(0xf2f2ef), .17); else for (const [s, p, q] of [['BEN', 95, 105.6], ['FICA', 106.4, 121]]) { const h = fac(arco(C2, p, .97), arco(C2, q, .97)); letras(DT, h, s, .02, h.L - .02, R + 2.34, .075, .02, rgb(0xf2f2ef), .17); } } }
  const s = bar[6], i = w.T.shops.findIndex(q => q[0] === LOJA), u = s.L / 2; w.shopAt.push({ so: 1, i, text: LOJA, type: 'c', f: s, u, a: .12, b: s.L - .12, x: s.x(u, 1.1), z: s.z(u, 1.1), h: Math.atan2(-s.nx, -s.nz), y: F });
  dentro(DT0, O, L, N);
}

// ---------- por dentro (inventado): bar à frente, salão de convívio atrás
function dentro(T, O, L, N) {
  const CAL = rgb(0xf0ece2), h = T - F, lista = P => P.map((_, i) => i), A = PF(.22);
  sala(A, F, h, { abertas: lista(A), alt: null, piso: rgb(0xb98f6c), pk: 7, ct: rgb(0xf2f0ea), lt: .45, luzes: [[775.2, -830.3, 'pend'], [780.2, -829.6, 'pend'], [780.2, -826.9, 'pend']], raio: 5, abaju: VERM }); sala(PT, F, h, { abertas: lista(PT), alt: null, piso: rgb(0xb98f6c), pk: 7, ct: rgb(0xf2f0ea), lt: .45, luzes: [[775.4, -835, ''], [779.8, -835, ''], [775.4, -839, ''], [779.8, -839, ''], [775.4, -843, ''], [779.8, -843, '']], raio: 5.5 });
  const M = fac([X0 + .1, ZM + .1], [X1 - .1, ZM + .1]); parede(M, F, T, [[1, 3.6, F, F + 2.25]], CAL, LISO, { dentro: CAL, y: F, teto: T, H: 1, band: VERM, Hd: 1, bandd: VERM }); for (const [f, a, b] of [[M, 1, 3.6], [fac(M.q, M.p), M.L - 3.6, M.L - 1]]) { const d = f === M ? 0 : .22; f.box(DT, a - .08, a, F, F + 2.33, d, d + .03, VERM, 'ftlr'); f.box(DT, b, b + .08, F, F + 2.33, d, d + .03, VERM, 'ftlr'); f.box(DT, a, b, F + 2.25, F + 2.33, d, d + .03, VERM, 'ftb'); }
  // balcão do bar encostado à divisória, com prateleiras, vitrina e bancos altos
  const by = balcao(M, 4.6, 9.2, 1.55, F, { c: rgb(0x8e1f22), tampo: rgb(0x2b2522), almof: rgb(0xb63a36) }); prateleiras(M, 4.7, 9.1, F, [1.25, 1.62, 1.99], MADEIRA, { lados: 1 }); movel(M, 6.9, .2, F, 4.4, .9, .4, rgb(0x5a3a28)); vitrina(M, 7.2, 8.6, 1.8, F + 1.13, { D: .5, h: .34 }); for (const u of [5, 5.75, 6.5]) banco(M.x(u, 2.25), M.z(u, 2.25), F, VERM);
  movel(M, 5.4, .24, F + .9, .7, .42, .4, INOX); disco(M, 9.55, F + 2.2, .16, .02, BRANCO, FT, 14); televisao(fac([X1 - .2, -828.4], [X1 - .2, -831.6]), 1.5, F + 1.6, 1.05);
  for (const [x, z, a] of [[774.6, -830.7, .3], [777.1, -829.1, .9], [780.3, -827.4, .2]]) mesa(x, z, F, a, 'bca', x > 780 ? 2 : 3, { c: rgb(0xf0eee8) });
  // salão: mesas corridas, matraquilhos, vitrina das taças, cachecóis e fotografias
  const n = fac([X0 + .2, ZN + .22], [X1 - .2, ZN + .22]);
  { const f = fac([X0 + .22, ZM - .15], [X0 + .22, ZN + .25]), g = f.nx > 0 ? f : fac(f.q, f.p); for (let k = 0; k < 6; k++) quadroParede(g, 1.6 + k * 1.95, F + 1.45, .8, .56, [rgb(0x9db08c), rgb(0xc98f7a), rgb(0xa7b6c4), rgb(0xd1b98c), rgb(0xb7a0a0), rgb(0x8fa3b0)][k]); g.box(FT, .2, g.L - .2, F + .95, F + 1, 0, .03, VERM, 'ftb'); }
  { const g = n; g.box(FT, 3.2, 6.8, F, F + .85, 0, .42, MADEIRA, 'ftlr'); g.box(FT, 3.2, 6.8, F + .85, F + .88, 0, .46, rgb(0x3a2820)); for (let k = 0; k < 9; k++) { const u = 3.5 + k * .38, y = F + .88, H = .2 + hash(k, 4) * .2; FT.at(g.x(u, .22), g.z(u, .22)).lathe(g.x(u, .22), y, g.z(u, .22), [[.055, 0], [.055, .03], [.018, .05], [.018, H * .5], [.075, H], [0, H * .9]], 8, k % 3 ? rgb(0xd9b545) : rgb(0xc9cdd0), pb); } for (let k = 0; k < 5; k++) { g.box(FT, 1.4 + k * 1.5, 2.6 + k * 1.5, F + 2.05, F + 2.22, .01, .03, [VERM, BRANCO, VERM, rgb(0xe9e2d2), VERME][k], 'ftb'); g.plain(FT, 1.4 + k * 1.5, 2.6 + k * 1.5, F + 2.11, F + 2.16, .034, k % 2 ? VERM : BRANCO); } trava([g.x(3.2, .25), g.z(3.2, .25)], [g.x(6.8, .25), g.z(6.8, .25)], F + .9, .25); }
  for (const [x, z] of [[775.2, -835.4], [775.2, -838.4], [775.2, -841.4], [779.6, -841.2]]) mesa(x, z, F, 0, 'bca', 4, { c: rgb(0xe9e4d8), toalha: VERM });
  { const x = 779.7, z = -836.4, c = rgb(0x7a4a2c), g = FT.at(x, z); for (const a of [-.62, .62]) for (const b of [-.3, .3]) g.box(x + a, F, z + b, .07, .72, .07, c, pb); g.box(x, F + .62, z, 1.42, .28, .76, c, pb); g.box(x, F + .9, z, 1.26, .012, .6, rgb(0x3f8a4a), pb); for (let k = 0; k < 6; k++) { const X2 = x - .52 + k * .21; beam(FT, [X2, F + .96, z - .52], [X2, F + .96, z + .52], .012, INOX); for (const s of [-.18, 0, .18]) g.box(X2, F + .9, z + s, .035, .11, .05, k % 2 ? VERM : rgb(0x2a4f9c), pb); } trava([x - .5, z], [x + .5, z], F + .95, .4); }
}

// ---------- largo
const faixa = (P, L, alt, cor = CREME) => { for (let i = 0; i + 1 < P.length; i++) { const N = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * L / 2, (b[0] - a[0]) / l * L / 2]; }, p = P[i], q = P[i + 1], m = N(i), n = N(i + 1), V = (r, k, s) => [r[0] + k[0] * s, alt(r[0], r[1]) + .012, r[1] + k[1] * s], e = v => ({ aA: [v[0] + 500, v[2] + 500, 99, 0], aK: 26 }), a = V(p, m, 1), b = V(q, n, 1), c = V(q, n, -1), d = V(p, m, -1); X.quad(a, b, c, d, cor, e(a), e(b), e(c), e(d), [0, 1, 0]); } };
const curva = (P, n = 4) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } o.push(P.at(-1)); return o; };
function pavimento() {
  const alt = (x, z) => base(x);
  manta([[773.4, -828.6], [782.6, -829], [790.6, -829], [790.6, -816.6], [806, -816.6], [806, -805.4], [786.4, -805.4], [786.4, -810.6], [777.8, -816.5], [773.4, -818.6]], alt, 26, LARANJA, 3); manta(DEQUE, x => deque(x), 26, LARANJA, 3);
  // faixas creme: remate ao longo do passeio, quadrícula junto à esplanada e o arco grande
  faixa([[773.58, -827.1], [773.58, -818.75]], .36, alt); faixa(curva([[781.6, -823.4], [779.4, -823.5], [777.9, -823.5], [775.9, -823.5], [773.7, -823.7]]), .3, alt); faixa(curva([[790.4, -824.4], [787.6, -824.15], [785.2, -823.3], [783.2, -822], [781.5, -820.8], [779.6, -819.4], [777.9, -818.35], [776.1, -817.5]]), .3, alt); faixa(curva([[782.2, -821.4], [779.7, -820.95], [776.5, -820.85], [773.7, -821]]), .28, alt); faixa([[775.85, -825.2], [775.9, -821.5], [776.4, -817.8]], .24, alt); faixa([[778.85, -824.6], [778.95, -819]], .24, alt);
  // esplanada redonda, um degrau acima, com lancil creme
  { const n = 30, [cx, cz, r] = ESP, at = (i, q) => [cx + Math.cos(i / n * TAU) * q, cz + Math.sin(i / n * TAU) * q]; for (let i = 0; i < n; i++) { const a = at(i, r), b = at(i + 1, r), c = at(i + 1, r - .3), d = at(i, r - .3); if (a[1] < -829.6 && b[1] < -829.6) continue; const g = BT.at(cx, cz), E = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, m = (i + .5) / n * TAU; g.quad([a[0], F - .016, a[1]], [b[0], F - .016, b[1]], [c[0], F - .016, c[1]], [d[0], F - .016, d[1]], rgb(0xe9ddc6), E, E, E, E, [0, 1, 0]); g.quad([a[0], F - .3, a[1]], [b[0], F - .3, b[1]], [b[0], F - .016, b[1]], [a[0], F - .016, a[1]], rgb(0xd9ccb2), E, E, E, E, [Math.cos(m), 0, Math.sin(m)]); } manta(Array.from({ length: n }, (_, i) => at(i, r - .28)), () => F - .02, 26, LARANJA, 0); }
  // patamar: muro branco para a rua e para a entrada, com a borda de tijolo
  { const pe = () => 57.1; for (const [p, q, a, b] of [[[773.4, -818.6], [773.4, -805.2], 0, 0], [[777.8, -816.5], [773.4, -818.6], 0, 0], [[786.4, -810.6], [777.8, -816.5], 0, 1]]) { const f = fac(p, q), y = v => deque(v[0]) - .03, n = Math.max(1, Math.round(f.L / 3)); for (let i = 0; i < n; i++) { const u = f.L * i / n, v = f.L * (i + 1) / n, s = px(f, u), t = px(f, v), ys = y(s), yt = y(t); f.wall(u, v, pe(), pe(), ys, yt, 0, BRANCO, LISO, { gy: 57.6 }); const P = (r, d, h) => [r[0] + f.nx * d, h, r[1] + f.nz * d], g = BT.at(f.mx, f.mz), E = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, B = rgb(0x8f4c3a); g.quad(P(s, .05, ys + .045), P(t, .05, yt + .045), P(t, -.3, yt + .045), P(s, -.3, ys + .045), rgb(0xb9654b), E, E, E, E, [0, 1, 0]); g.quad(P(s, .05, ys - .02), P(t, .05, yt - .02), P(t, .05, yt + .045), P(s, .05, ys + .045), B, E, E, E, E, [f.nx, 0, f.nz]); g.quad(P(s, 0, ys - .02), P(t, 0, yt - .02), P(t, .05, yt - .02), P(s, .05, ys - .02), B, E, E, E, E, [0, -1, 0]); if (s[0] < 784) trava(s, t, Math.min(ys, yt) - .06, .06); } } }
  // muro branco comprido do lado do estacionamento
  murete([[805.9, -805.1], [773.35, -805.1]], x => Math.max(deque(x) + .8, 58.68), x => w.T0(x, -804.6) - .4, .24, BRANCO, LISO, rgb(0xf0efec)); { const f = fac([786.8, -805.41], [787.2, -805.41]), g = fac(f.q, f.p); g.box(DT, 0, .36, deque(787) + .42, deque(787) + .66, 0, .03, rgb(0x5a5450)); }
  // lancil no fim do largo
  { const f = fac([806, -805.3], [806, -816.6]); f.box(BT, 0, f.L, 57.2, base(806) + .02, -.2, .1, rgb(0xd9ccb2), 'ftlr'); }
}

// palmeira alta e fina, de folhas em leque, com a saia de folhas secas por baixo da copa
function washingtonia(x, z, y, h) {
  const g = DT.at(x, z), T = y + h, tronco = rgb(0x6e5b48), VIVA = rgb(0x6f8f3c), SECA = rgb(0x8d7146); BT.at(x, z).lathe(x, y - .4, z, [[.34, 0], [.27, .7], [.2, 2.2], [.165, h * .7], [.2, h + .4]], 9, tronco, { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }); trava([x - .05, z], [x + .05, z], T, .2);
  const leque = (a, e, L, R0, cor) => { const c = Math.cos(a), s = Math.sin(a), k = Math.cos(e), q = Math.sin(e), O = [x + c * .12, T, z + s * .12], b = [O[0] + c * k * L, T + q * L, O[2] + s * k * L]; g.quad([O[0] - s * .02, O[1], O[2] + c * .02], [O[0] + s * .02, O[1], O[2] - c * .02], [b[0] + s * .015, b[1], b[2] - c * .015], [b[0] - s * .015, b[1], b[2] + c * .015], cor.map(v => v * .8), pb, pb, pb, pb, [-c * q, k, -s * q]);
    let p = null; for (let i = 0; i <= 6; i++) { const t = (i / 6 - .5) * 2.7, r = R0 * (i % 2 ? .82 : 1), u = Math.sin(t) * r, v = Math.cos(t) * r, d = -.16 * r * Math.abs(t), n = [b[0] - s * u + c * k * v, b[1] + q * v + d, b[2] + c * u + s * k * v]; if (p) for (const f of [1, -1]) g.tri(b, p, n, cor.map(w0 => w0 * (.8 + hash(i, a) * .4)), pb, pb, pb, [-c * q * f, k * f, -s * q * f]); p = n; } };
  for (let i = 0; i < 34; i++) leque(i * 2.4 + x, lerp(1.35, -.5, i / 33), .72 + hash(i, x) * .2, .74 + hash(x, i) * .14, VIVA.map(v => v * lerp(1.1, .72, i / 33))); for (let i = 0; i < 18; i++) leque(i * 2.4 + z, -1 - hash(i, z) * .35, .5 + hash(i, x) * .5, .6, SECA.map(v => v * (.7 + hash(i, 5) * .5)));
  g.lathe(x, T - 1.5, z, [[.2, 0], [.42, .5], [.38, 1.2], [.12, 1.6]], 9, SECA.map(v => v * .6), pb);
}
// canteiro de xisto com relva à frente, muro e rede do campo, palmeiras e projetores
function campo() {
  const XC = 792.9, ZC = -818.75, XL = 833.4, ZT = -842.3, topo = z => z < -818.3 ? 58.24 : lerp(58.24, 57.8, clamp((z + 818.3) / 1.5)), M = 58.86;
  murete([[790.55, -842.4], [790.55, -816.7]], (x, z) => topo(z), () => 57.1, .3, XISTO, 7, CAPA); murete([[790.85, -816.72], [816, -816.72]], () => 57.82, () => 57.1, .25, XISTO, 7);
  { const soil = (x, z) => { const o = clamp((x - 790.7) / 2), s = clamp((-816.8 - z) / 1.9); return Math.min(lerp(topo(z) - .06, 58.62, o), lerp(57.78, 58.62, s)); }; manta([[790.8, -842.3], [792.8, -842.3], [792.8, -818.8], [816, -818.8], [816, -816.9], [790.8, -816.9]], soil, 2, rgb(0x9a7f5c), 4); }
  // relva com lancil creme encostada ao muro de pedra
  manta([[788.9, -828.6], [790.4, -828.6], [790.4, -820.4], [789.5, -820.4], [788.7, -822]], x => base(x) + .1, 17, RELVA, 2); { const P = [[788.75, -828.6], [788.55, -822], [789.4, -820.2], [790.5, -820.2]]; for (let i = 0; i < 3; i++) { const f = fac(P[i], P[i + 1]), g = f.nx + f.nz * .01 > 0 && i < 2 ? fac(P[i + 1], P[i]) : f; g.box(BT, 0, g.L, 57.4, base(789) + .13, -.16, 0, rgb(0xe6dcc6), 'ftblr'); fac(g.q, g.p).box(BT, 0, g.L, 57.4, base(789) + .13, 0, .16, rgb(0xe6dcc6), 'f'); } }
  // cão de loiça branco e preto, sentado na relva a olhar para o largo
  { const x = 789.3, z = -824.6, y = base(x) + .1, g = DT.at(x, z), B = rgb(0xefede8), P = rgb(0x1d1d1f), b = (a, h, c, L, H, D, k) => g.box(x + a, y + h, z + c, L, H, D, k, pb); g.lathe(x + .07, y, z, [[.19, 0], [.21, .1], [.19, .24], [.12, .36], [0, .4]], 10, P, pb); g.lathe(x - .05, y, z, [[.1, 0], [.12, .16], [.125, .36], [.095, .52], [0, .56]], 10, B, pb); g.lathe(x - .08, y + .48, z, [[.05, 0], [.115, .07], [.12, .15], [.08, .23], [0, .25]], 10, B, pb);
    b(-.21, .52, 0, .15, .085, .1, B); b(-.29, .56, 0, .025, .04, .05, P); for (const s of [-1, 1]) { b(-.05, .52, s * .125, .1, .18, .035, P); b(-.185, .625, s * .05, .02, .025, .025, P); b(-.17, 0, s * .075, .08, .3, .07, B); b(-.2, 0, s * .075, .13, .05, .08, B); b(-.06, 0, s * .17, .22, .06, .08, P); } b(-.09, .69, .05, .12, .045, .09, P); trava([x - .05, z], [x + .05, z], y + .6, .2); }
  // muro baixo do campo com a rede verde por cima; entra-se pelo canto do lado do caminho
  const lados = [[[XC, ZT], [XC, ZC]], [[XC, ZC], [827.6, ZC]], [[830.2, ZC], [XL, ZC]], [[XL, ZC], [XL, ZT]], [[XL, ZT], [XC, ZT]]];
  for (const [i, [a, b]] of lados.entries()) { murete([a, b], () => M, () => 57, .2, BETAO, 14); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4.3)), at = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; for (let k = 0; k <= n; k++) { const p = at(k / n); pole(p[0], M - .2, p[1], i === 4 || i === 3 ? 4.2 : 6.2, .045, REDE); } w.railRun(...a, ...b, 0, 3, 'mesh', 1.5, MALHA, DT, M); if (i < 3) for (const h of [4.4, 6]) beam(DT, [a[0], M + h, a[1]], [b[0], M + h, b[1]], .025, REDE); beam(DT, [a[0], M + 3, a[1]], [b[0], M + 3, b[1]], .03, REDE); trava(a, b, M + 6, .08); }
  for (const [x, z, s] of [[793.05, -818.5, 1], [831.6, -818.3, 1], [796, -842.7, -1], [826, -842.7, -1]]) { const y = 57.4, H = x === 796 ? 11.5 : 10.4; pole(x, y, z, H, .085, INOX, DT, 8); beam(DT, [x - .55, y + H - .1, z], [x + .55, y + H - .1, z], .04, INOX); for (const a of [-.45, .45]) DT.at(x, z).box(x + a, y + H - .05, z - s * .12, .42, .34, .16, FERRO, pb); trava([x - .05, z], [x + .05, z], y + 8, .12); }
  for (const [x, h] of [[794.7, 10.2], [798.1, 9.4], [806.6, 10.3], [810.2, 9.7], [813.8, 10]]) washingtonia(x, -817.85, 58.2, h);
  verde([793.2, -817.6], [815.6, -817.6], 58.1, .85, .75, FOLHA); verde([791.3, -818.6], [791.2, -817.3], 57.75, .62, .7, rgb(0x6d4a30)); for (const [x, z, k, e] of [[791.6, -821, 20, .55], [791.7, -823.6, 22, .5], [791.5, -826.4, 20, .6]]) w.extraTrees.push([x, k, z, e]);
}

// pérgula com trepadeira, muretes brancos do caminho, relva e árvores para nascente
function pergula() {
  const Y = base(806), x0 = 801.4, x1 = 804.7, z0 = -812.2, z1 = -805.9, n = 4, H = 2.35; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); for (const x of [x0, x1]) { DT.at(x, z).box(x, Y, z, .12, H, .12, FERRO, pb); trava([x - .04, z], [x + .04, z], Y + H, .07); } beam(DT, [x0 - .4, Y + H + .06, z], [x1 + .4, Y + H + .06, z], .055, FERRO); } for (const x of [x0, x1]) beam(DT, [x, Y + H, z0 - .4], [x, Y + H, z1 + .3], .06, FERRO);
  for (let i = 0; i < 4; i++) verde([lerp(x0 - .2, x1 + .2, (i + .5) / 4), z0 - .5], [lerp(x0 - .2, x1 + .2, (i + .5) / 4), z1 + .4], Y + H - .12 - hash(i, 3) * .08, .5, 1.15, i % 2 ? rgb(0x64882f) : rgb(0x7da23c), 1.2); for (let i = 0; i < 9; i++) { const x = i % 2 ? x0 : x1, z = lerp(z0, z1, i / 8); w.wbox(x, Y + H - .5 - hash(i, 7) * .5, z, .3, .7, .55, hash(i, 2), FOLHA.map(v => v * (.8 + hash(i, 4) * .4)), 9, { v0: 0 }); }
  // folhas soltas por cima e a cair dos lados
  { const r = w.A.r.lfSm, x2 = x0 - .55, x3 = x1 + .55, z2 = z0 - .7, z3 = z1 + .5; for (let i = 0; i < 190; i++) { const lado = i % 5, x = lado === 0 ? x2 : lado === 1 ? x3 : lerp(x2, x3, hash(i, 1)), z = lado === 2 ? (hash(i, 9) < .5 ? z2 : z3) : lerp(z2, z3, hash(i, 2)), y = Y + H + (lado > 2 ? .42 + hash(i, 3) * .2 : lerp(-.35, .45, hash(i, 3))), a = hash(i, 4) * TAU, t = lado > 2 ? 1.1 + hash(i, 5) * .5 : .1 + hash(i, 5) * .5, S = .34 + hash(i, 6) * .22, u = [Math.cos(a) * S, 0, Math.sin(a) * S], v = [-Math.sin(a) * Math.sin(t) * S, Math.cos(t) * S, Math.cos(a) * Math.sin(t) * S], P = (p, q) => [x + u[0] * p + v[0] * q, y + u[1] * p + v[1] * q, z + u[2] * p + v[2] * q], c = rgb([0x86ad4a, 0x6f9638, 0x9dbd58][i % 3]), N = [(x - (x0 + x1) / 2) * .2, .85, (z - (z0 + z1) / 2) * .08]; DT.at(x, z).quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), c, { uv: [r[0], r[1]] }, { uv: [r[2], r[1]] }, { uv: [r[2], r[3]] }, { uv: [r[0], r[3]] }, N); } }
  for (const z of [-811.6, -807.8]) w.bench(804, z, -Math.PI / 2); w.bench(802.2, -809.6, Math.PI / 2);
  for (const [x, z] of [[806.6, -816.1], [806.6, -814.2]]) { w.wbox(x, 57.2, z, .34, 1.45, .34, 0, BRANCO, 14); w.wbox(x, 58.65, z, .42, .07, .42, 0, rgb(0xe3e2de), 14); trava([x - .05, z], [x + .05, z], 58.7, .17); } murete([[806.6, -813.9], [806.6, -805.2]], () => 58.25, () => 57, .2, BRANCO, LISO, rgb(0xe3e2de));
  chao(ret(806.1, 832, -816, -814.2), 3, rgb(0xc9bda6), .085); chao(ret(827.8, 830, -818.7, -816), 3, rgb(0xc9bda6), .085); chao(ret(806.8, 827.2, -814.1, -798), 17, RELVA, .06); chao(ret(774, 806.5, -804.8, -797.4), 17, rgb(0x8f9a52), .05); chao(ret(773.7, 790.2, -851.2, ZN - .05), 17, RELVA, .06); chao(ret(X1 + .05, 790.4, ZN, -828.9), 14, rgb(0xb7b1a5), .07); chao(ret(827.8, 833.2, -814.1, -810), 17, RELVA, .06);
  for (const [x, k, z, s] of [[811, 5, -809.6, .85], [817.5, 9, -804.5, .8], [823, 5, -810, .8], [812, 9, -801.3, .75], [797.2, 20, -803.6, .8], [799.4, 20, -803.3, .95], [801.3, 22, -803.6, .85], [776.8, 23, -801.6, .75], [784.6, 9, -801, .7], [775.4, 10, -854, .8], [779.5, 5, -855.5, .95], [776.6, 20, -851.8, .9], [784.5, 6, -848.8, .7]]) w.extraTrees.push([x, k, z, s]);
}

// esquina da laranjeira: passeio largo de lajetas, sarjeta e tampas no alcatrão
function esquina() {
  const P = certo([[758.55, -833.1], [763.1, -832.95], [763.1, -837.6], [758.55, -837.5]]); w.fill([P]); chao(P, 22, LAJETA, .18); w.extraTrees.push([762.5, 3, -834.2, 1.9, 2], [763.8, 3, -837.6, 1.6, 1.3]);
  const tampa = (x, z, L, D, r, c) => { const y = w.T0(x, z) + .085, g = DT.at(x, z), k = Math.cos(r), s = Math.sin(r), Q = (a, b, h) => [x + a * k + b * s, y + h, z - a * s + b * k]; g.quad(Q(-L / 2, -D / 2, 0), Q(L / 2, -D / 2, 0), Q(L / 2, D / 2, 0), Q(-L / 2, D / 2, 0), c, pb, pb, pb, pb, [0, 1, 0]); return Q; };
  { const Q = tampa(765.02, -830.08, .55, .36, -.75, rgb(0x232425)), g = DT.at(765.02, -830.08); for (let i = 0; i < 6; i++) { const a = -.245 + i * .085; g.quad(Q(a, -.16, .006), Q(a + .035, -.16, .006), Q(a + .035, .16, .006), Q(a, .16, .006), rgb(0x3b3d3f), pb, pb, pb, pb, [0, 1, 0]); } }
  { const x = 769, z = -829.2, y = w.T0(x, z) + .086, g = DT.at(x, z); for (const [r, h, c] of [[.42, 0, rgb(0x6f6a61)], [.34, .004, rgb(0x4d4a45)]]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU; g.tri([x, y + h, z], [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], [x + Math.cos(b) * r, y + h, z + Math.sin(b) * r], c, pb, pb, pb, [0, 1, 0]); } }
  // poste de madeira na esquina e os fios que passam por cima da casa até ao campo
  { const a = poste(762.7, -835.6, 7.9, { cruz: 0, r: .15 }), b = poste(788.9, -836, 8.7, { cruz: 0 }); fio(a, b, 14, .8); fio(b, [793.05, 67.2, -818.5], 8, .25); }
  // sedã escuro encostado ao passeio, à frente da casa
  w.vagas.push([770.25, -826.8, Math.PI, 1, { type: 'raposa', cor: 0x15191e }]);
}

export function zecaAfonso() {
  casa(); pavimento(); campo(); pergula(); esquina();
  // mesa e cadeiras de plástico cor de laranja, ao lado da porta
  const alt = (x, z) => { if (w.inPoly(x, z, PT) || w.inPoly(x, z, PF(0)) || z < -831.5 && x < X1) return F; if (Math.hypot(x - ESP[0], z - ESP[1]) < ESP[2] && z > -829.4) return F - .015; return largo(x, z); };
  for (const [x, z, C] of [[777.85, -826.45, [[776.95, -826.85], [777.1, -826.05]]], [784, -825.2, [0, 1, 2, 3].map(i => [784 + Math.sin(1.2 + i * TAU / 4) * .68, -825.2 + Math.cos(1.2 + i * TAU / 4) * .68])]]) { const g = FT.at(x, z), y = alt(x, z); g.lathe(x, y, z, [[.24, 0], [.2, .03], [.03, .05], [.03, .72], [.38, .73], [.38, .76], [0, .765]], 14, VERM, pb); trava([x - .05, z], [x + .05, z], y + .75, .3); for (const [a, b] of C) cadeira(a, b, Math.atan2(x - a, z - b), alt(a, b), PLAST); }
  { const x = 780.4, z = -823.95, g = DT.at(x, z); g.box(x, F, z, .3, .03, .3, PLAST, pb); g.lathe(x, F + .03, z, [[.11, 0], [.02, .48], [0, .49]], 9, PLAST, pb); }
  piso(LARGO, alt);
  w.zeca = { x: 788.2, z: -813.6 };
}
