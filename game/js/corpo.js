import { Geo, TAU, lerp } from './util.js';
import { PR } from './proto.js';

// Braços, pernas e sapatos, iguais para todos e esticados à medida de cada um. Cabeças e troncos estão em gente.js.
// As cores dos vértices são sombras e tons que multiplicam a cor da roupa ou da pele de cada pessoa.
const W = [1, 1, 1];
// Anéis de baixo para cima (ou ao contrário): [y, meia largura, meia profundidade, desvio em z, tom]. sq > 2 dá formas mais quadradas; a0..a1 deixa uma abertura.
function loft(g, P, n, o = {}) {
  const { x = 0, sq = 2, a0 = 0, a1 = TAU, cor = W, tampa = true } = o, fechado = a1 - a0 > TAU - .01, m = P.length, e = 2 / sq, pw = v => Math.sign(v) * Math.abs(v) ** e;
  const at = (j, i) => { const [y, w, d, z = 0] = P[Math.max(0, Math.min(m - 1, j))], a = lerp(a0, a1, i / n), f = o.ruga ? o.ruga(y, a) : 1; return [x + pw(Math.cos(a)) * w * f, y, z + pw(Math.sin(a)) * d * f]; };
  const sobe = P[m - 1][0] > P[0][0] ? 1 : -1, V = [];
  for (let j = 0; j < m; j++) { V.push([]); for (let i = 0; i <= n; i++) {
    const A = at(j - 1, i), B = at(j + 1, i), C = at(j, fechado ? i - .5 : Math.max(0, i - .5)), D = at(j, fechado ? i + .5 : Math.min(n, i + .5)), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - C[0], D[1] - C[1], D[2] - C[2]];
    const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(q => q * sobe), l = Math.hypot(...N) || 1, t = P[j][4] ?? 1;
    V[j].push(g.vert(at(j, i), N.map(q => q / l), cor.map(q => q * t)));
  } }
  const T = (a, b, c) => sobe > 0 ? g.idx(a, b, c) : g.idx(a, c, b);
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { T(V[j][i], V[j + 1][i], V[j + 1][i + 1]); T(V[j][i], V[j + 1][i + 1], V[j][i + 1]); }
  if (tampa && fechado) for (const [j, s] of [[0, -sobe], [m - 1, sobe]]) { const [y, , , z = 0, t = 1] = P[j], c = g.vert([x, y, z], [0, s, 0], cor.map(q => q * t)); let p = null; for (let i = 0; i <= n; i++) { const q = g.vert(at(j, i), [0, s, 0], cor.map(q => q * t)); if (i) s > 0 ? g.idx(c, q, p) : g.idx(c, p, q); p = q; } }
}
const peca = f => { const g = new Geo(); f(g); return g.build(); };
// membro de comprimento e raio 1, a descer a partir da origem
const membro = (P, n = 9, o) => peca(g => loft(g, P.map(([y, r, z = 0, t = 1]) => [y, r, r * 1.04, z, t]), n, o));

// versão realista: mais anéis, músculo e pregas da roupa junto às dobras
const fino = (P, m = 22) => Array.from({ length: m }, (_, j) => { const u = j / (m - 1) * (P.length - 1), i = Math.min(P.length - 2, u | 0), t = u - i, g = (q, n, d) => q[n] ?? d; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; return [0, 1, 2, 3].map(n => { const d = n === 3 ? 1 : 0, A = g(a, n, d), B = g(b, n, d), C = g(c, n, d), E = g(e, n, d); return n === 0 || n === 3 ? lerp(B, C, t) : .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - E) * t * t + (3 * B - A - 3 * C + E) * t ** 3); }); });
const bossa = (y, c, l) => Math.exp(-(((y - c) / l) ** 2)), prega = (K, f = 34, q = .05) => (y, a) => { let k = 0; for (const [c, l, v] of K) k += v * bossa(y, c, l); return 1 + q * k * Math.sin(y * f + 2.6 * Math.sin(a + .7) + 1.3 * Math.cos(2 * a)) + .018 * Math.sin(a * 3 + y * 5); };
const real = (P, ruga, n = 18) => membro(fino(P), n, { ruga }), REAL = PR.gente && {
  coxa: real([[.1, .62, 0, .84], [.02, 1.0, 0, .9], [-.2, 1.04, .05], [-.6, .86, .05], [-.9, .74, .05], [-1.06, .66, 0, .9]], prega([[-.02, .16, 1], [-.95, .16, 1]])),
  canela: real([[.08, .88, .04, .92], [-.05, .94, .08], [-.3, .98, -.14], [-.62, .84, -.08], [-.86, .84, 0], [-.985, .92, 0, .85], [-1, .74, 0, .5]], prega([[0, .13, 1], [-.88, .14, 1.5]])),
  manga: real([[.13, .30], [.09, .74], [0, .98], [-.3, .98], [-.75, .84], [-1.05, .78, 0, .92]], prega([[-.05, .16, .8], [-.95, .2, 1.5]])),
  curta: real([[.13, .30], [.09, .77], [0, .99], [-.3, 1.0], [-.58, 1.06], [-.6, .98, 0, .6]], prega([[-.1, .2, .9]])),
  braco: real([[0, .82], [-.25, .98, .06], [-.5, .92, .06], [-.8, .74], [-1.05, .70]]),
  antebraco: real([[.07, .84, 0, .95], [-.18, 1.06, .05], [-.5, .88], [-.85, .66], [-1, .62]]),
  punho: real([[.07, .90, 0, .95], [-.2, 1.04], [-.7, .92], [-.9, .96], [-.97, 1.02, 0, .82], [-1, .8, 0, .5]], prega([[.0, .14, 1.4], [-.8, .16, .9]])),
};
export const CORPO = {
  coxa: membro([[.1, .62, 0, .8], [.02, 1.02, 0, .86], [-.2, 1.08, .04], [-.6, .9, .06], [-.95, .76, .06], [-1.06, .66, 0, .88]]),
  canela: membro([[.08, .9, .04, .9], [-.05, .98, .08], [-.3, 1.05, -.12], [-.65, .86, -.06], [-.93, .84, 0], [-.985, .9, 0, .82], [-1, .74, 0, .5]]),
  manga: membro([[.16, .35], [.11, .72], [.0, 1.0], [-.3, 1.0], [-.75, .88], [-1.05, .82, 0, .9]]),
  curta: membro([[.16, .36], [.11, .75], [.0, 1.0], [-.3, 1.02], [-.58, 1.1], [-.6, 1.0, 0, .6]]),
  braco: membro([[0, .8], [-.3, .92, .04], [-.75, .76], [-1.05, .7]]),
  antebraco: membro([[.07, .84, 0, .95], [-.2, 1.04, .05], [-.6, .84], [-1, .68]]),
  punho: membro([[.07, .92, 0, .95], [-.2, 1.1], [-.7, .96], [-.9, .98], [-.97, 1.04, 0, .8], [-1, .8, 0, .5]]),
  sapato: peca(g => { // sola clara, corpo e biqueira
    const S = (y, w, z0, z1, t) => [y, w, (z1 - z0) / 2, (z0 + z1) / 2, t]; loft(g, [S(-.075, .046, -.075, .175, .45), S(-.052, .05, -.08, .182, .45), S(-.05, .046, -.076, .176, 1), S(-.018, .044, -.074, .15, 1), S(.014, .042, -.07, .075, 1), S(.05, .043, -.056, .05, .8)], 10, { sq: 2.7 });
  }),
};
if (REAL) for (const k in REAL) CORPO[k] = REAL[k];
// quantas cabem ao todo: 170 pessoas
export const QUANTAS = { coxa: 340, canela: 340, manga: 340, curta: 340, braco: 340, antebraco: 340, punho: 340, sapato: 340 };
