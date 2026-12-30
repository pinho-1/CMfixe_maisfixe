// Casas desenhadas a partir do que se viu na rua, uma a uma. Cada parede é uma linha de texto por piso, da esquerda para a direita:
// w janela, W janela larga, s pequena, a em arco, d porta, D porta dupla, G garagem, G2 portão, V montra, l grelha de tijolo, P alpendre, o vão aberto,
// b porta de sacada, ad porta em arco, n janelinha funda, m contador, ac ar condicionado, . vazio; [ ] varanda corrida, { } varanda recolhida.
import { rgb, clamp, lerp, rng, hash } from './util.js';
import { E } from './mats.js';
import { COR, balcony, guarda, unit, lateral, zonaDe } from './houses.js';

export const tom = c => Array.isArray(c) ? c : COR[c] || (COR[c] = c[0] === '#' ? rgb(parseInt(c.slice(1), 16)) : COR.branco);
const luz = R => R() < .42 ? .55 + R() * .45 : 0, vezes = (c, m) => [c[0] * m, c[1] * m, c[2] * m];
const LARG = { w: 1.05, W: 1.75, s: .62, a: 1.05, A: 1.7, d: 1, D: 1.55, G: 2.55, G2: 3.2, V: 2.3, l: 1, o: 1.7, P: 2.3, b: 1.08, ac: .8, az: .5, g: 1.05, ad: 1.1, n: .85, m: .5, '.': 1 };
const AZU = { verde: [0xdde5d6, 0x3f7d5a], verdeX: [0xdad9c2, 0x8c9c6c], ocre: [0xe7cc90, 0xb8862e], castanho: [0xcfab6c, 0x8a5a2c], losango: [0xeadfc6, 0xc9a860], creme: [0xf1e8d0, 0x9fb0bd], azul: [0xeef0f2, 0x3c5ba0], mel: [0xc98a3a, 0x96591c], rede: [0xd9dad6, 0x5e6266], xadrez: [0x7f958a, 0x2f4a42], marinho: [0x98a1bc, 0x2f3a62], tijolo: [0xc89884, 0x8d4434], azulD: [0xa6b6da, 0x2c4c98], pontos: [0xd3b98f, 0x8d6a3a] };
const PEDRA = { marm: 1, marmB: 1, marmC: 1, gran: 2, pedraE: 3, mosaico: 3, tijoleira: 3 };
export const faixa = b => PEDRA[b] || 0;
export const linha = s => { const o = []; let g = 0, k = ''; for (const t of s.match(/[[\]{}]|[^\s[\]{}]+/g) || []) { if (t === '[' || t === '{') { g++; k = t; } else if (t === ']' || t === '}') k = ''; else o.push({ t, k, g: k ? g : 0 }); } return o; };
// larguras e centros, alinhados com o piso de baixo quando as peças são tantas como lá
function mede(its, a, b, ref) {
  const n = its.length, L = b - a; if (!n) return its; let s = 0; for (const i of its) s += i.w = LARG[i.t] || 1; let gap = (L - s) / n, f = 1; if (gap < .3) { f = Math.max(.4, (L - .3 * n) / s); gap = (L - s * f) / n; }
  let u = a; for (const i of its) { i.w *= f; i.v = i.w + gap; i.c = u + i.v / 2; u += i.v; }
  if (ref?.length === n && its.every((i, j) => i.w < ref[j].v - .15)) its.forEach((i, j) => { i.c = ref[j].c; i.v = ref[j].v; }); return its;
}

// parede com buracos: pinta(u0,u1,a0,a1,b0,b1) recebe cada pedaço
export function pano(ua, ub, y0, ta, tb, buracos, pinta) {
  const cs = [ua, ub], T = u => ta + (tb - ta) * (u - ua) / (ub - ua); for (const h of buracos) for (const x of [h.a, h.b]) if (x > ua + .01 && x < ub - .01) cs.push(x); cs.sort((p, q) => p - q);
  for (let i = 0; i + 1 < cs.length; i++) { const p = cs[i], q = cs[i + 1]; if (q - p < .004) continue; let y = y0; for (const h of buracos.filter(h => h.a <= p + .004 && h.b >= q - .004).sort((m, n) => m.y0 - n.y0)) { if (h.y0 > y + .01) pinta(p, q, y, y, h.y0, h.y0); y = Math.max(y, h.y1); } if (T(p) > y + .01 || T(q) > y + .01) pinta(p, q, y, y, Math.max(y, T(p)), Math.max(y, T(q))); }
}
// interior de um vão recolhido, com D metros de fundo
export function vao(w, F, h, D, c, chao = COR.pedra, m = 1) {
  const g = F.g(w.BT), e = E(0, .4), P = (u, y, d) => [F.x(u, d), y, F.z(u, d)], q = (a, b, x, y, k, n) => g.quad(a, b, x, y, vezes(k === chao ? chao : c, (k === chao ? .8 : k) * m), e, e, e, e, n), { a, b, y0, y1 } = h;
  q(P(a, y0, -D), P(b, y0, -D), P(b, y1, -D), P(a, y1, -D), .86, [F.nx, 0, F.nz]); q(P(a, y0, 0), P(a, y0, -D), P(a, y1, -D), P(a, y1, 0), .8, [F.dx, 0, F.dz]); q(P(b, y0, -D), P(b, y0, 0), P(b, y1, 0), P(b, y1, -D), .8, [-F.dx, 0, -F.dz]);
  q(P(a, y1, -D), P(b, y1, -D), P(b, y1, 0), P(a, y1, 0), .74, [0, -1, 0]); q(P(a, y0 + .01, 0), P(b, y0 + .01, 0), P(b, y0 + .01, -D), P(a, y0 + .01, -D), chao, [0, 1, 0]);
}
// cantos arredondados de um arco no topo de um vão
export function arco(w, F, a, b, y1, c, d = .004, sub = .5) { const g = F.g(w.BT), e = E(0, .4), m = (a + b) / 2, r = (b - a) / 2, R = Math.min(sub * 2 * r, r), n = 8, Y = u => y1 - R * (1 - Math.sqrt(Math.max(0, 1 - ((u - m) / r) ** 2))), P = (u, y) => [F.x(u, d), y, F.z(u, d)]; for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); g.quad(P(p, Y(p)), P(q, Y(q)), P(q, y1 + .01), P(p, y1 + .01), c, e, e, e, e, [F.nx, 0, F.nz]); } }
export function grade(F, a, b, y, d, [it, col], h = .95) { const n = Math.max(1, Math.round((b - a) / 1.1)); for (let i = 0; i < n; i++) F.cut(F.w.DT, it, lerp(a, b, i / n), lerp(a, b, (i + 1) / n), y, y + h, d, tom(col)); }
export function toldo(F, a, b, y1, D, col, queda = .5, it = 'awn') { const w = F.w, r = w.A.r[it], g = F.g(w.DT), n = Math.max(1, Math.round((b - a) / 1.8)), y0 = y1 - queda; for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); g.quad([F.x(p, D), y0, F.z(p, D)], [F.x(q, D), y0, F.z(q, D)], [F.x(q, .05), y1, F.z(q, .05)], [F.x(p, .05), y1, F.z(p, .05)], tom(col), { uv: [r[0], r[1]] }, { uv: [r[2], r[1]] }, { uv: [r[2], r[3]] }, { uv: [r[0], r[3]] }, [F.nx * .4, .9, F.nz * .4]); } }
// telhadinho de telha corrido na parede
export function telhadinho(w, F, a, b, y, D = .75, q = .32, col = COR.telha) { const g = F.g(w.BT), l = Math.hypot(D, q), P = (u, h, d) => [F.x(u, d), h, F.z(u, d)], e = (u, v) => ({ aF: [u, v, 0, 5], aB: [0, 0, 0, .4] }), f = E(0, .4), W = COR.branco, ny = D / l, nn = q / l; g.quad(P(a, y - q, D), P(b, y - q, D), P(b, y, 0), P(a, y, 0), col, e(a, l), e(b, l), e(b, 0), e(a, 0), [F.nx * nn, ny, F.nz * nn]); g.quad(P(a, y - .12, 0), P(b, y - .12, 0), P(b, y - q - .08, D), P(a, y - q - .08, D), vezes(W, .8), f, f, f, f, [0, -1, 0]); g.quad(P(a, y - q - .08, D), P(b, y - q - .08, D), P(b, y - q, D), P(a, y - q, D), W, f, f, f, f, [F.nx, 0, F.nz]); for (const [u, s] of [[a, -1], [b, 1]]) g.quad(P(u, y - q - .08, D), P(u, y - q, D), P(u, y, 0), P(u, y - .12, 0), W, f, f, f, f, [F.dx * s, 0, F.dz * s]); }
export function arCond(w, F, c, y, d = 0) { F.box(w.FT, c - .4, c + .4, y, y + .56, d + .05, d + .33, COR.brancoS, 'tblr'); F.cut(w.FT, 'ac', c - .4, c + .4, y, y + .56, d + .33, COR.bco); F.lines([c + .3, y + .1, d + .03], [c + .3, y + 1.2, d + .03]); }
// platibanda de balaústres com pinhas nos pilares
export function balaustrada(w, F, a, b, y, c = COR.branco, h = .8) { const n = Math.max(1, Math.round((b - a) / 3.4)), P = COR.pedra; F.box(w.BT, a, b, y + h, y + h + .1, -.2, .08, c, 'ftb'); for (let i = 0; i <= n; i++) { const u = clamp(lerp(a, b, i / n), a + .2, b - .2); F.box(w.BT, u - .2, u + .2, y, y + h + .16, -.24, .1, c, 'ftlr'); F.box(w.BT, u - .1, u + .1, y + h + .16, y + h + .3, -.17, .03, P); F.box(w.BT, u - .15, u + .15, y + h + .3, y + h + .56, -.22, .08, P); F.box(w.BT, u - .07, u + .07, y + h + .56, y + h + .72, -.14, 0, P); } const m = Math.max(1, Math.round((b - a) / 1.1)); for (let i = 0; i < m; i++) F.cut(w.DT, 'balu', lerp(a, b, i / m), lerp(a, b, (i + 1) / m), y, y + h, -.06, c); }

const PORTAS = [['doorA', 'bco'], ['doorA', 'bco'], ['doorA', 'bco'], ['door1', 'castanho'], ['door1', 'castanho'], ['doorV', 'verde'], ['door1', 'castC'], ['doorV', 'cinzaP']];
const portaDe = (V, R, dupla) => { const c = V.d; if (dupla) return c && c !== 'bco' ? ['door2', c] : V.velha ? ['door2', R() < .5 ? 'castanho' : 'verde'] : ['sdoor', 'bco']; if (!c) return PORTAS[R() * PORTAS.length | 0]; return c === 'bco' ? ['doorA', 'bco'] : [R() < .5 ? 'door1' : 'doorV', c]; };
const GAR = ['bco', 'bco', 'castC', 'verde', 'cinzaP', 'castanho'], garDe = (V, R) => { const c = V.G || (V.u?.[0] === 'winE' && R() < .6 ? V.u[1] : GAR[R() * GAR.length | 0]); return [c === 'bco' || c === 'castC' ? 'gar1' : 'gar2', c]; };
// estilo para as paredes de rua que não se viram de frente
export const estilo = (V, R) => { const p = portaDe(V, R), g = garDe(V, R), u = V.u || ['winB', 'bco'], t = V.g || u; if (V.f) tom(V.f); if (V.gr) tom(V.gr); if (V.b) tom(V.b[0]); return { frame: V.f || null, fw: .15, band: V.b?.[0] || null, door: [p[0], tom(p[1]), 1, 2.2], gw: [t[0], tom(t[1])], uw: [u[0], tom(u[1])], gri: V.gr || null, bal: V.v ? .5 : .25, balI: u[0] === 'winE' ? ['balC', tom(u[1])] : ['balD', COR.bco], rail: V.v && V.v[0] !== 'cheio' ? [V.v[0], tom(V.v[1])] : ['rail2', COR.preto], wide: .3, gar: .3, garI: [g[0], tom(g[1])], ac: V.ac ? .8 : .15, cable: .4, pipe: .3, saint: 0 }; };

// o: i parede, f tipo (0 meia, 1 livre, 2 rua), eave, mn, top(u), cs cortes, flat, par, seed, R, nm, sa, sb, side, used montras já feitas
export function vista(w, F, V, o) {
  const { DT, FT, BT } = w, C = COR, L = F.L, { f, R } = o, ga = F.gy(Math.min(.3, L / 2)), gb = F.gy(Math.max(L - .3, L / 2)), gm = Math.max(ga, gb), ev = o.eave, HH = ev - (ga + gb) / 2, N = V.n, up = N > 1 ? Math.min(3.25, (HH - .3) / N) : HH, base = k => k ? ev - (N - k) * up : gm, teto = k => k + 1 < N ? base(k + 1) : ev;
  const W1 = tom(V.w || 'branco'), W2 = V.w2 ? tom(V.w2) : W1, yS = N > 1 ? base(1) : 1e9, az = V.az && f && (AZU[V.az] || AZU.creme).map(rgb), txt = V.E?.[o.i], fr = V.f && tom(V.f), rel = V.f === 'relevo' || V.f === 'pedra' || V.f === 'pedraB', fw = rel ? .2 : .15, U = V.u || ['winB', 'bco'], Gw = V.g || U, bk = V.b ? faixa(V.b[0]) : 0;
  const a0 = V.es === 'e' && f === 2 && txt != null ? 1.4 : 0, b0 = V.es === 'd' && f === 2 && txt != null ? L - 1.4 : L, rows = []; (txt || '').split('|').slice(0, N).forEach((s, k) => rows.push(mede(linha(s), k ? a0 : 0, k ? b0 : L, k ? rows[0] : null)));
  if (o.used.length && rows[0]) rows[0] = rows[0].filter(i => !o.used.some(([p, q]) => i.c + i.w / 2 > p - .1 && i.c - i.w / 2 < q + .1));
  // vãos recolhidos e varandas
  const B = [], VA = []; rows.forEach((its, k) => {
    const y = base(k), G = new Map(); for (const i of its) if (i.g) { if (!G.has(i.g)) G.set(i.g, []); G.get(i.g).push(i); }
    for (const g of G.values()) { const a = Math.max(.12, g[0].c - g[0].w / 2 - .32), b = Math.min(L - .12, g.at(-1).c + g.at(-1).w / 2 + .32), q = { a, b, k, its: g }; if (g[0].k === '[') VA.push(q); else if (g.every(i => i.t === 'V')) { q.vidro = 1; VA.push(q); } else { q.y0 = k ? y + .05 : Math.min(F.gy(a), F.gy(b)) - .02; q.y1 = Math.min(teto(k) - .28, y + (k ? 2.45 : 2.6)); q.D = k ? 1.25 : 1.6; B.push(q); for (const i of g) i.D = q.D; } }
    for (const i of its) if (!i.g && (i.t === 'P' || i.t === 'o')) { const q = { a: i.c - i.w / 2, b: i.c + i.w / 2, k, its: [], P: i.t === 'P', o: i.t === 'o', y0: k ? y + .05 : F.gy(i.c) - .02, y1: Math.min(teto(k) - .28, y + 2.5), D: i.t === 'P' ? 1.4 : 2.6 }; B.push(q); i.feito = 1; }
  });
  // tijoleira à volta das garagens, do chão à varanda
  const TJ = []; if (V.tg && f === 2 && txt != null) for (const i of rows[0] || []) if (i.t === 'G') { const p = i.c - i.v / 2 - .1, q = i.c + i.v / 2 + .1, u = TJ.at(-1); if (u && p < u[1] + .3) u[1] = q; else TJ.push([Math.max(.02, p), Math.min(L - .02, q)]); }
  // paredes
  const k0 = az ? 11 : V.rv && f ? V.rv : V.old ? 15 : V.velha ? 1 : 0, bH = !az && V.b && f ? V.b[1] : 0, ob = { u0: 0, seed: o.seed, H: bH, band: az ? az[1] : bH ? tom(V.b[0]) : null, bk }, cor1 = !f ? C.branco : az ? az[0] : W1, cor2 = !f ? C.branco : az && !V.w2 ? az[0] : W2;
  const pinta = (p, q, m0, m1, t0, t1) => { if (TJ.length && m0 < yS - .2 && TJ.some(([x, y]) => (p + q) / 2 > x && (p + q) / 2 < y)) { const y = yS - .14; F.wall(p, q, m0, m1, Math.min(t0, y), Math.min(t1, y), 0, tom(V.b[0]), 4, { u0: 0, seed: o.seed }); if (Math.min(t0, t1) <= y + .01) return; m0 = m1 = y; } if (cor1 === cor2 || t0 <= yS && t1 <= yS) return F.wall(p, q, m0, m1, t0, t1, 0, cor1, k0, ob); if (m0 >= yS - .01) return F.wall(p, q, m0, m1, t0, t1, 0, cor2, k0, ob); F.wall(p, q, m0, m1, yS, yS, 0, cor1, k0, ob); F.wall(p, q, yS, yS, t0, t1, 0, cor2, k0, ob); };
  const FU = o.used.flatMap(u => u[2] || []); // vãos abertos dos cafés
  const cs = TJ.length ? [...o.cs, ...TJ.flat()].sort((p, q) => p - q) : o.cs; for (let k = 0; k + 1 < cs.length; k++) { const p = cs[k], q = cs[k + 1]; if (q - p > .02) pano(p, q, o.mn - 1.2, o.top(p), o.top(q), FU.length ? B.concat(FU) : B, pinta); }
  if (az && V.b && f && !FU.length) F.wall(0, L, ga - 1.2, gb - 1.2, ga + V.b[1], gb + V.b[1], .02, tom(V.b[0]), bk === 1 ? 7 : bk === 3 ? 8 : 14, { u0: 0, seed: o.seed });
  for (const h of B) { vao(w, F, h, h.D, h.k ? W2 : W1, C.pedra, h.o ? .42 : 1); if (V.arc) arco(w, F, h.a, h.b, h.y1, h.k ? cor2 : cor1);
    if (h.k) { F.box(DT, h.a, h.b, h.y0 - .16, h.y0 + .02, 0, .12, C.branco); const v = V.v || ['rail2', 'preto']; if (v[0] === 'cheio') F.box(BT, h.a, h.b, h.y0, h.y0 + .92, -.12, .02, v[1] === 'w' ? W2 : tom(v[1]), 'ftb'); else grade(F, h.a, h.b, h.y0 + .02, .01, v); }
    if (h.k ? h.b - h.a > 3.4 : V.co || h.b - h.a > 3.2) { const n = Math.round((h.b - h.a) / 2.6); for (let i = V.co && !h.k ? 0 : 1; i < n + (V.co && !h.k ? 1 : 0); i++) { const u = clamp(lerp(h.a, h.b, i / n), h.a + .13, h.b - .13); F.box(BT, u - .13, u + .13, h.y0, h.y1, -.3, -.03, h.k ? cor2 : C.branco, 'flr'); } }
    if (h.P) { const d = -h.D + .034, p = portaDe(V, R), m = h.b - h.a, c = lerp(h.a, h.b, m > 1.9 ? .32 : .5); F.cut(DT, p[0], c - .48, c + .48, h.y0 + .02, h.y0 + 2.12, d, vezes(tom(p[1]), .85)); if (m > 1.9) F.cut(DT, Gw[0], c + .72, c + 1.42, h.y0 + 1, h.y0 + 2, d, vezes(tom(Gw[1]), .85)); if (o.nm >= 0) w.doors.push({ nm: o.nm, s: o.sa + (o.sb - o.sa) * h.a / L, side: o.side, f: F, u: Math.max(.05, h.a - .3), y: h.y0 + 1.9 }); } }
  for (const h of VA) { const y = base(h.k), D = h.b - h.a > 2.6 ? V.old || V.velha ? .75 : 1.05 : .6, v = V.v || (V.velha ? ['rail', 'preto'] : ['rail2', 'preto']);
    if (h.vidro || v[0] === 'cheio') guarda(F, h.a, h.b, y);
    if (h.vidro) { const n = Math.max(1, Math.round((h.b - h.a) / 1.25)), y1 = Math.min(teto(h.k) - .3, y + 2.35), y0 = h.k ? y + .9 : y + .35; for (let i = 0; i < n; i++) F.cut(DT, 'winM', lerp(h.a, h.b, i / n) + .03, lerp(h.a, h.b, (i + 1) / n) - .03, y0, y1, .04, C.bco, luz(R)); F.box(FT, h.a - .05, h.b + .05, y0 - .08, y0, 0, .14, C.branco, 'ftb'); for (const i of h.its) i.feito = 1; continue; }
    if (v[0] === 'cheio') { const c = v[1] === 'w' ? W2 : tom(v[1]); F.box(BT, h.a, h.b, y - .12, y + .05, 0, D, C.branco, 'ftblr'); F.box(BT, h.a, h.b, y + .05, y + .98, D - .12, D, c); for (const [p, q] of [[h.a, h.a + .12], [h.b - .12, h.b]]) F.box(BT, p, q, y + .05, y + .98, 0, D - .12, c, 'tlr'); }
    else balcony(F, h.a, h.b, y, { rail: [v[0], tom(v[1])], bd: D }, 2); if (V.vs) for (let u = h.a + .25; u < h.b - .2; u += .55) if (R() < .75) { F.box(FT, u - .1, u + .1, y + .05, y + .26, D - .3, D - .08, C.terra, 'ftlr'); F.box(FT, u - .16, u + .16, y + .24, y + .48, D - .36, D - .04, [C.verde, C.verdeM, C.vermelho][R() * 3 | 0]); } }
  // portas e janelas
  let npt = 0; const cx = (c, wd, y0, y1, d, s) => { if (!fr) return; if (rel && d >= 0) F.box(DT, c - wd / 2 - fw, c + wd / 2 + fw, y0 - (s ? .1 : 0), y1 + fw, 0, .05, fr); else F.plain(DT, c - wd / 2 - fw, c + wd / 2 + fw, y0 - (s ? .1 : 0), y1 + fw, .014 + d, fr); if (rel && d >= 0) F.box(DT, c - wd / 2 - fw - .08, c + wd / 2 + fw + .08, y1 + fw, y1 + fw + .09, 0, .16, fr); };
  const jan = (c, y, [it, col], wd, h, d, gr) => { const aberta = it === 'winE' && wd < 1.3 && d >= 0 && R() < .38 && !(y < yS && o.used.some(([p, q]) => c + wd / 2 + .6 > p && c - wd / 2 - .6 < q)), x = rel ? .052 : .034; cx(c, wd, y, y + h, d, 1); F.cut(DT, aberta ? 'winA' : it, c - wd / 2, c + wd / 2, y, y + h, d + x, aberta ? C.bco : tom(col), aberta || it === 'winA' || it === 'winB' || it === 'winF' ? luz(R) : 0); if (aberta) for (const e of [-1, 1]) F.cut(FT, 'shut', c + e * (wd / 2 + .27) - .25, c + e * (wd / 2 + .27) + .25, y, y + h, d + .06, tom(col)); if (d >= 0) F.box(FT, c - wd / 2 - .08, c + wd / 2 + .08, y - .07, y, 0, .13, fr && !rel ? C.branco : C.pedra, 'ft'); if (gr) F.cut(FT, 'gril', c - wd / 2 - .04, c + wd / 2 + .04, y - .03, y + h + .03, d + .12, tom(gr)); };
  rows.forEach((its, k) => { const y = base(k), lim = teto(k) - .22; for (const i of its) { if (i.feito || i.t === '.') continue; const c = i.c, wd = i.w, a = c - wd / 2, b = c + wd / 2, d = i.D ? -i.D : 0, X = d + .034, u = k ? U : Gw, gr = !k && !i.D ? V.gr : null;
    if (i.t === 'w' || i.t === 'W' || i.t === 'A') { const larg = i.t !== 'w', it = larg && u[0] === 'winB' ? ['winF', u[1]] : u, h = Math.min(larg ? 1.25 : 1.35, lim - y - .95); if (h > .4) jan(c, y + .95, it, wd, h, d, gr); }
    else if (i.t === 'a') { const h = Math.min(1.7, lim - y - .85); if (V.u?.[0] === 'winC') jan(c, y + .85, u, wd, h, d); else { cx(c, wd, y + .85, y + .85 + h, d, 1); F.cut(DT, 'winR', a, b, y + .85, y + .85 + h, d + (rel ? .052 : .034), C.bco, luz(R)); if (gr) F.cut(FT, 'gril', a, b, y + .85, y + .85 + h * .9, d + .1, tom(gr)); } }
    else if (i.t === 's') { const y1 = y + 1.45; if (y1 + wd < lim) { cx(c, wd, y1, y1 + wd, d, 1); F.cut(DT, 'winS', a, b, y1, y1 + wd, d + (rel ? .052 : .034), C.bco, luz(R)); F.box(FT, a - .06, b + .06, y1 - .06, y1, Math.min(0, d), d + .1, C.pedra, 'ft'); } }
    else if (i.t === 'b') { const y1 = k ? y + .06 : F.gy(c) + .03, h = Math.min(2.15, lim - y1 - .1), it = u[0] === 'winE' ? ['balC', u[1]] : u[0] === 'winD' ? ['balB', u[1]] : [R() < .5 ? 'balD' : 'balA', 'bco']; cx(c, wd, y1, y1 + h, d, 0); F.cut(DT, it[0], a, b, y1, y1 + h, d + (rel ? .052 : .034), tom(it[1]), it[0] === 'balC' ? 0 : luz(R)); if (k && !i.g) { F.box(DT, a - .1, b + .1, y - .06, y + .04, 0, .2, C.pedra); grade(F, a - .06, b + .06, y + .04, .17, V.v && V.v[0] !== 'cheio' ? V.v : ['rail', 'preto']); } }
    else if (i.t === 'd' || i.t === 'D' || i.t === 'g') { const y1 = k ? y + .04 : i.D ? F.gy(c) + .02 : F.gy(c) + .03, p = i.t === 'g' ? ['gate1', V.v?.[1] || 'preto'] : portaDe(V, R, i.t === 'D'), h = Math.min(i.t === 'D' ? 2.45 : 2.2, lim - y1); cx(c, wd, y1, y1 + h, d, 0); F.cut(DT, p[0], a, b, y1, y1 + h, d + (rel ? .052 : .034), tom(p[1]), p[0] === 'doorA' || p[0] === 'sdoor' ? luz(R) : 0);
      if (!k && !i.D) w.soleiras.push([F, a, b, 0]); if (!k && !i.D) F.box(FT, a - .1, b + .1, y1 - .16, y1 + .02, 0, w.onPav(F.x(c, .75), F.z(c, .75)) ? .26 : .1, C.pedra, 'ftlr'); if (!k && o.nm >= 0 && npt++ < 3) w.doors.push({ nm: o.nm, s: o.sa + (o.sb - o.sa) * c / L, side: o.side, f: F, u: b + (fr ? fw : 0) + .13, y: y1 + Math.min(1.95, h - .1) }); if (V.st && npt === 1) F.cut(FT, 'saint', b + fw + .12, b + fw + .5, y1 + 2.1, y1 + 2.6, .03, C.bco); }
    else if (i.t === 'G' || i.t === 'G2') { if (!i.D) w.soleiras.push([F, a, b, 1]); const y1 = Math.min(F.gy(a), F.gy(b)), p = garDe(V, R), h = Math.min(i.t === 'G' ? 2.35 : 2.95, lim - y1); cx(c, wd, y1, y1 + h, d, 0); F.cut(DT, p[0], a, b, y1, y1 + h, d + (rel ? .052 : .034), tom(p[1])); }
    else if (i.t === 'V') { const y1 = F.gy(c) + .02, h = Math.min(2.5, lim - y1 - .1); F.plain(DT, a - .08, b + .08, y1, y1 + h + .1, d + .02, fr || C.marm); F.cut(DT, 'shop1', a, b, y1 + .35, y1 + h, d + .04, C.bco, .9); }
    else if (i.t === 'l') { const y1 = y + (k ? .3 : .35), n = Math.max(2, Math.floor((lim - y1 - .1) / .5)); for (let j = 0; j < n; j++) F.cut(DT, 'cob', a, b, y1 + j * .5, y1 + j * .5 + .5, X + .02, C.bco); }
    else if (i.t === 'ad') { const y1 = F.gy(c) + .03, h = Math.min(2.45, lim - y1); if (fr) { F.plain(DT, a - .16, b + .16, y1, y1 + h - .1, .014 + d, fr); F.plain(DT, a - .02, b + .02, y1 + h - .1, y1 + h + .14, .014 + d, fr); } F.cut(DT, 'doorArch', a, b, y1, y1 + h, X, tom(V.d || 'verde')); if (o.nm >= 0 && npt++ < 3) w.doors.push({ nm: o.nm, s: o.sa + (o.sb - o.sa) * c / L, side: o.side, f: F, u: b + .3, y: y1 + 1.95 }); }
    else if (i.t === 'n') { const y1 = y + 1.15; F.plain(DT, c - .52, c + .52, y1, y1 + .86, .012, vezes(W1, .87)); F.plain(DT, c - .38, c + .38, y1 + .1, y1 + .74, .016, vezes(W1, .72)); F.cut(DT, 'winS', c - .27, c + .27, y1 + .16, y1 + .66, .03, tom(U[0] === 'winD' || U[0] === 'winE' ? 'castanho' : 'bco')); F.cut(FT, 'gril', c - .27, c + .27, y1 + .16, y1 + .66, .05, tom('preto')); }
    else if (i.t === 'm') F.cut(FT, 'meter', c - .2, c + .2, F.gy(c) + .75, F.gy(c) + 1.27, .03, C.bco);
    else if (i.t === 'ac') arCond(w, F, c, k ? y + .4 : Math.min(gm + 2.2, lim - .6)); else if (i.t === 'az') F.cut(FT, 'saint', c - .22, c + .22, y + 1.6, y + 2.2, .03, C.bco); } });
  if (txt == null && f === 2) { if (L > 2.1) unit(w, F, 0, L, FU.length ? { ...estilo(V, R), bal: 0, wide: 0 } : estilo(V, R), R, { top: u => Math.min(o.top(u), ev + .3), nm: o.nm, sa: o.sa, sb: o.sb, side: o.side, shops: o.used }); } else if (txt == null && f === 1 && L > 2.6 && !o.liso) lateral(w, F, ev, R, null, V.velha);
  if (!f) return; if (f === 2 && txt != null) miudezas(w, F, V, R, gm, ev, [...(rows[0] || []).filter(i => i.t !== '.')].sort((p, q) => (q.t === 'd') - (p.t === 'd')));
  // toldos, telhadinho, ar condicionado
  if (V.aw && txt != null) { const q = V.aw[1] ? VA.concat(B).filter(h => h.k) : [], v = (rows[0] || []).filter(i => i.t === 'V' || i.t === 'D'), p = (rows[0] || []).filter(i => i.t === 'P' || i.t === 'd'); if (V.aw[1]) for (const h of q) toldo(F, h.a, h.b, base(h.k) + 2.5, 1.2, V.aw[0], .55); else if (v.length) toldo(F, v[0].c - v[0].w / 2 - .15, v.at(-1).c + v.at(-1).w / 2 + .15, Math.min(gm + 2.95, teto(0) - .05), 1.35, V.aw[0], .5); else if (p.length) toldo(F, p[0].c - 1.2, p[0].c + 1.2, Math.min(gm + 2.75, teto(0) - .05), 1.1, V.aw[0], .4); }
  if (V.tj && N > 1 && txt != null) { let u = 0; const y = base(1) - .02, q = VA.concat(B).filter(h => h.k === 1).map(h => [h.a, h.b]).sort((m, n) => m[0] - n[0]); q.push([L, L]); for (const [p, r] of q) { if (p - u > 1.3) telhadinho(w, F, u + .05, p - .05, y, .7, .3); u = Math.max(u, r); } }
  if (V.ac && f === 2 && L > 4 && rows[0]?.length && !/\bac\b/.test(txt || '')) { const j = R() * (rows[0].length - 1) | 0, c = rows[0][j].c + rows[0][j].v / 2; if (c > .6 && c < L - .6) arCond(w, F, c, N > 1 ? base(1) + (VA.some(h => c > h.a - .5 && c < h.b + .5) ? -.75 : .4) : Math.min(gm + 2.3, ev - .7)); }
  // escada exterior para o primeiro piso, encostada à parede
  if (V.es && N > 1 && txt != null && f === 2 && L > 6) { const s = V.es === 'd' ? 1 : -1, U0 = s > 0 ? L - 1.3 : 1.3, U1 = U0 - s * 3.9, y1 = base(1), yb = F.gy(U1, .6), D = 1.1, n = 14, g = F.g(BT), e = E(0, .4), P = (u, y, d) => [F.x(u, d), y, F.z(u, d)], ends = (p, q) => [Math.min(p, q), Math.max(p, q)]; for (let i = 0; i < n; i++) { const [p, q] = ends(lerp(U1, U0, i / n), lerp(U1, U0, (i + 1) / n)); F.box(BT, p, q, yb - .4, lerp(yb, y1, (i + 1) / n), 0, D, C.pedra, 'ftlr'); }
    const [p, q] = ends(U0, s > 0 ? L : 0); F.box(BT, p, q, yb - .4, y1, 0, D, W1, 'ftlr'); F.box(BT, p, q, y1, y1 + .95, D, D + .12, W1); const [lo, hi, ylo, yhi] = s > 0 ? [U1, U0, yb, y1] : [U0, U1, y1, yb]; for (const [d, n2] of [[D + .12, 1], [D, -1]]) g.quad(P(lo, yb - .4, d), P(hi, yb - .4, d), P(hi, yhi + .95, d), P(lo, ylo + .95, d), W1, e, e, e, e, [F.nx * n2, 0, F.nz * n2]); g.quad(P(lo, ylo + .95, D + .12), P(hi, yhi + .95, D + .12), P(hi, yhi + .95, D), P(lo, ylo + .95, D), C.pedra, e, e, e, e, [0, 1, 0]);
    const c = s > 0 ? L - .68 : .68, pt = portaDe(V, R); F.cut(DT, pt[0], c - .45, c + .45, y1 + .03, y1 + 2.1, .034, tom(pt[1])); const [ea, eb] = ends(U1, s > 0 ? L : 0); w.addEdge(F.x(ea, D + .1), F.z(ea, D + .1), F.x(eb, D + .1), F.z(eb, D + .1), y1 + .95, .06); }
  // cunhais, cornija e platibanda
  if (V.pil) { const c = tom(V.pil), y0 = Math.min(ga, gb); for (const [p, q] of [[0, .34], [L - .34, L]]) F.plain(DT, p, q, y0, ev - .1, .018, c); F.plain(DT, 0, L, ev - .42, ev - .12, .022, c); }
  if (o.flat && L > .3) { F.box(BT, 0, L, ev - .02, ev + .1, 0, .16, V.w === 'branco' ? C.branco : C.brancoS, 'ftb'); if (V.pb) balaustrada(w, F, 0, L, ev + .12); else F.box(BT, -.04, L + .04, ev + o.par - .05, ev + o.par + .03, -.2, .07, C.brancoS, 'ftb'); }
  else if (f === 2 && L > 1 && Math.abs(o.top(0) - o.top(L)) < .3) { F.box(BT, 0, L, ev - .2, ev - .02, 0, .2, C.branco, 'fb'); if (V.be) for (let u = .12; u < L - .05; u += .24) F.box(FT, u - .075, u + .075, ev - .1, ev + .01, .2, .4, C.branco, 'fblr'); }
  // lucarnas da mansarda
  if (V.luc && txt != null) { const m = L / 2, n = L > 10 ? 2 : 1; for (let i = 0; i < n; i++) { const c = n > 1 ? lerp(L * .3, L * .7, i) : m; F.box(BT, c - 1.5, c + 1.5, ev + .75, ev + 2.55, -4.2, -1.1, C.branco); F.box(BT, c - 1.75, c + 1.75, ev + 2.5, ev + 2.75, -4.3, -.85, C.branco); F.cut(DT, 'winC', c - .62, c + .62, ev + 1.15, ev + 2.3, -1.06, C.bco); } }
}

// Casas que só se viram ao longe: seguem a composição e as cores de casas vistas de perto na mesma rua ou, se não as há, na mesma zona.
const limpa = s => s.replace(/\bV( V)*\b/g, 'W').replace(/\bD\b/g, 'd').replace(/\bG2\b/g, 'G').replace(/\bo\b/g, 'G').replace(/\b(ac|az)\b/g, '').replace(/\{\s*\}|\[\s*\]/g, '').replace(/ +/g, ' ').split('|').map(t => t.trim());
const troca = { '[': ']', ']': '[', '{': '}', '}': '{' }, espelho = t => (t.match(/[[\]{}]|[^\s[\]{}]+/g) || []).reverse().map(q => troca[q] || q).join(' ');
export function parecidas(w) {
  const { T } = w, todas = [], idx = new Map(), poe = (k, d) => { if (!idx.has(k)) idx.set(k, []); idx.get(k).push(d); };
  for (const [id, v] of Object.entries(T.vis || {})) {
    const b = T.b[id]; if (!b || +id >= (w.T.foraB ?? 1e9) || w.hero?.has(+id)) continue; const c = b[4], K = c.length / 2, fs = []; let e = 0, rua = '', mx = 0, X = 0, Z = 0;
    for (let i = 0; i < K; i++) { const x = c[2 * i] / 10, z = c[2 * i + 1] / 10, L = Math.hypot(c[(2 * i + 2) % (2 * K)] / 10 - x, c[(2 * i + 3) % (2 * K)] / 10 - z); X += x / K; Z += z / K; if (b[3][i] !== '2') continue; const nm = b[5][4 * e++]; if (nm >= 0 && L > mx) { mx = L; rua = w.names[nm]; } const s = v.E?.[i]; if (s && L > 3.6) { const t = limpa(s); if (t.length >= v.n && t[0]) fs.push({ L, t: t.slice(0, v.n) }); } }
    const d = { v, fs, zona: zonaDe(w, rua, X, Z) }; todas.push(d); poe('r' + rua, d); poe('z' + d.zona, d);
  }
  const um = (R, a) => a[R() * a.length | 0], cores = ['w', 'w2', 'az', 'b', 'f', 'pil', 'old'], vaos = ['u', 'g', 'd', 'G', 'gr'];
  return (R, rua, zona, n, L, base) => {
    const daRua = idx.get('r' + rua) || [], daZona = idx.get('z' + zona) || []; if (daRua.length < 3 && daZona.length < 5) return null; let C = [];
    for (const [lista, a, b, min] of [[daRua, .82, 1.25, 3], [daRua.length > 5 ? daRua : daZona, .74, 1.36, 3], [daZona, .7, 1.45, 1]]) { C = []; for (const d of lista) if (d.v.n === n) for (const f of d.fs) if (f.L > L * a && f.L < L * b) C.push([d.v, f.t]); if (C.length >= min) break; } if (!C.length) return null;
    const [v, t] = um(R, C), inv = R() < .5, E = t.map(q => inv ? espelho(q) : q).join('|'); if (base) return { ...base, E };
    const fonte = daRua.length > 3 ? daRua : daZona, c = R() < .4 ? v : um(R, fonte).v, j = R() < .4 ? v : um(R, fonte).v, o = { n, r: v.r, p: v.p, pb: v.pb, tc: v.tc, ov: v.ov, v: v.v, arc: v.arc, co: v.co, tj: v.tj, st: R() < .1 ? 1 : 0, vs: v.vs && R() < .5, ac: R() < .22, syn: 1, E };
    for (const k of cores) o[k] = c[k]; for (const k of vaos) o[k] = j[k]; if (o.az && R() < .5) delete o.az; return o;
  };
}
// está à frente de um café, ou encostado à ementa e aos cartazes dele?
export const frenteDeCafe = (w, F, c, m = .4) => w.shopAt.some(s => s.cafe && s.f === F && (c > s.a - m && c < s.b + m || (s.cafe.m || []).some(p => p[2] < .2 && Math.abs(p[1] - c) < .5)));
// n cabos encostados à parede, com uma folga ao meio; contornam por cima os letreiros dos cafés
export function cabos(w, F, y, n, R, u0, u1) {
  const S = w.shopAt.filter(s => s.sig && s.f === F && s.sig[3] > y - .1 && s.sig[2] < y + .2).map(s => s.sig).sort((p, q) => p[0] - q[0]);
  for (let j = 0; j < n; j++) { const q = y + j * .05, f = R() * .05, m = (u0 + u1) / 2; if (!S.length) { F.lines([u0, q, .05], [m, q - .05 - f, .06], [m, q - .06, .06], [u1, q, .05]); continue; }
    const P = [[u0, q, .05]]; for (const [a, b, , t] of S) for (const [u, v] of [[a - .2, q], [a - .1, t + j * .05], [b + .1, t + j * .05], [b + .2, q]]) P.push([clamp(u, u0, u1), v, .05]); P.push([u1, q, .05]); for (let k = 1; k < P.length; k++) F.lines(P[k - 1], P[k]); }
}
// caixa do correio, contador, tubo de queda e cabos pela fachada
export function miudezas(w, F, V, R, gm, ev, portas) {
  const { FT } = w, L = F.L, C = COR; if (L < 3) return; const p = portas[0], livre = c => c > .3 && c < L - .3 && !portas.some(q => Math.abs(c - q.c) < q.w / 2 + .3);
  if (p && R() < .34 && livre(p.c - p.w / 2 - .5) && !frenteDeCafe(w, F, p.c - p.w / 2 - .5)) F.cut(FT, 'mail', p.c - p.w / 2 - .66, p.c - p.w / 2 - .34, gm + 1.05, gm + 1.27, .03, C.bco); { const c = p ? p.c + p.w / 2 + .62 : .5; if (R() < .3 && livre(c) && !frenteDeCafe(w, F, c)) F.cut(FT, 'meter', c - .2, c + .2, F.gy(c) + .75, F.gy(c) + 1.27, .03, C.bco); }
  if (R() < .34) { const c = R() < .5 ? .14 : L - .14; F.box(FT, c - .05, c + .05, F.gy(c), ev - .1, 0, .1, R() < .6 ? C.brancoS : C.cinzaP, 'flr'); }
  if (R() < (V.velha ? .85 : .2)) { const y = Math.min(ev - .35, gm + 3.05 + R() * .3), n = 1 + (R() * 3 | 0); cabos(w, F, y, n, R, 0, L); }
}
// muro do quintal de cada casa: [altura, cor, pedra, gradeamento, cor da grade]
export function muros(w) {
  const { T } = w, porRua = new Map(), rua = b => { let e = 0, m = 0, r = -1; const c = b[4], K = c.length / 2; for (let i = 0; i < K; i++) if (b[3][i] === '2') { const L = Math.hypot(c[(2 * i + 2) % (2 * K)] - c[2 * i], c[(2 * i + 3) % (2 * K)] - c[2 * i + 1]), n = b[5][4 * e++]; if (L > m && n >= 0) { m = L; r = n; } } return r; };
  for (const [id, v] of Object.entries(T.vis || {})) if (v.m && T.b[id]) { const r = rua(T.b[id]); if (!porRua.has(r)) porRua.set(r, []); porRua.get(r).push(v.m); }
  return bi => { if (bi < 0 || !T.b[bi]) return null; const v = T.vis?.[bi]; if (v?.m) return v.m; const l = porRua.get(rua(T.b[bi])); return l && l.length > 3 && hash(bi, 3.3) < .7 ? l[hash(bi, 9.1) * l.length | 0] : null; };
}
