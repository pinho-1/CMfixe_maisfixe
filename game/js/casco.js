import { w, H, BT, DT, pb, bx, beam } from './places.js';
import { COR as C, Fac } from './houses.js';
import { rgb, lerp, hash } from './util.js';

// Peças para armazéns, oficinas e outros edifícios baixos alinhados com o mapa: por fora, e por dentro quando se entra.
export const CHAPA = 3, LISO = 0, BLOCOS = 12;
export const cor = rgb, fac = (x0, z0, x1, z1) => new Fac(w, [x0, z0], [x1, z1]);
// eixos de uma zona que não está alinhada com o norte: u ao longo da direção (ex, ez) do mapa, v para a direita dela
export const eixos = (x0, z0, ex, ez) => { const p = (u, v) => [x0 + u * ex - v * ez, z0 + u * ez + v * ex]; return { p, uv: (x, z) => [(x - x0) * ex + (z - z0) * ez, (z - z0) * ex - (x - x0) * ez], dir: (a, b) => [a * ex - b * ez, a * ez + b * ex], rot: -Math.atan2(ez, ex), fac: (a, b, c, d) => new Fac(w, p(a, b), p(c, d)) }; };
const MAPA = eixos(0, 0, 1, 0);
// frente de um edifício para quem está de fora: lado L (nascente), O (poente), N ou S; com eixos próprios, L é o lado de u maior e S o de v maior
export const frente = (lado, x0, x1, z0, z1, q = MAPA) => lado === 'L' ? q.fac(x1, z1, x1, z0) : lado === 'O' ? q.fac(x0, z0, x0, z1) : lado === 'N' ? q.fac(x1, z0, x0, z0) : q.fac(x0, z1, x1, z1);
const E14 = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] };
export const base = f => Math.min(f.gy(.2), f.gy(f.L / 2), f.gy(f.L - .2)) - .4;

// parede com vãos [u0, u1, y0, y1]; por fora com a cor e a textura dadas, por dentro lisa quando há `dentro`; as ombreiras têm a grossura da parede
export function parede(f, y0, y1, vaos, c, k = LISO, o = {}) {
  const t = o.t ?? .22, V = [...vaos].sort((a, b) => a[0] - b[0]), peca = (a, b, p, q) => { if (b - a < .02 || q - p < .02) return; f.wall(a, b, p, p, q, q, 0, c, k, { gy: o.gy ?? y0, H: o.H, band: o.band, bk: o.bk, seed: o.seed }); if (o.dentro) f.wall(a, b, Math.max(p, o.y ?? p), Math.max(p, o.y ?? p), Math.min(q, o.teto ?? q), Math.min(q, o.teto ?? q), -t, o.dentro, o.kd ?? LISO, { gy: o.y ?? y0, H: o.Hd, band: o.bandd }); };
  const muro = (a, b, topo, bot) => { if (b - a < .05) return; const e = w.addEdge(f.x(a, -t / 2), f.z(a, -t / 2), f.x(b, -t / 2), f.z(b, -t / 2), topo, t / 2 + .02); if (e && bot !== undefined) e.bot = bot; };
  let u = 0; for (const [a, b, p, q] of V) {
    peca(u, a, y0, y1); muro(u, a, y1); peca(a, b, y0, p); peca(a, b, q, y1); const chao0 = (o.y ?? y0) + .35; if (p > chao0) muro(a, b, p); muro(a, b, y1, q);
    const g = f.g(BT), P = (n, y, d) => [f.x(n, d), y, f.z(n, d)]; for (const [n, s] of [[a, 1], [b, -1]]) g.quad(P(n, p, 0), P(n, p, -t), P(n, q, -t), P(n, q, 0), c, E14, E14, E14, E14, [f.dx * s, 0, f.dz * s]); g.quad(P(a, q, 0), P(b, q, 0), P(b, q, -t), P(a, q, -t), c, E14, E14, E14, E14, [0, -1, 0]); if (p > chao0) g.quad(P(a, p, 0), P(b, p, 0), P(b, p, -t), P(a, p, -t), c, E14, E14, E14, E14, [0, 1, 0]);
    u = b; }
  peca(u, f.L, y0, y1); muro(u, f.L, y1);
}
// cobertura de duas águas muito baixas, com a cumeeira ao longo do eixo maior
export function cobertura(x0, x1, z0, z1, y, sobe, c, k = CHAPA, eixo = z1 - z0 > x1 - x0 ? 'z' : 'x', bal = .12, r = MAPA) {
  const g = BT.at(...r.p((x0 + x1) / 2, (z0 + z1) / 2)), e = (a, b) => ({ aF: [a, b, 0, k], aB: [0, 0, 0, .4] }), P = (a, h, b) => { const [x, z] = r.p(a, b); return [x, h, z]; }, N = (a, h, b) => { const [x, z] = r.dir(a, b); return [x, h, z]; }; x0 -= bal; x1 += bal; z0 -= bal; z1 += bal; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  if (eixo === 'z') { const l = Math.hypot(sobe, mx - x0), n = (mx - x0) / l, m = sobe / l; g.quad(P(x0, y, z0), P(x0, y, z1), P(mx, y + sobe, z1), P(mx, y + sobe, z0), c, e(z0, 0), e(z1, 0), e(z1, l), e(z0, l), N(-m, n, 0)); g.quad(P(x1, y, z1), P(x1, y, z0), P(mx, y + sobe, z0), P(mx, y + sobe, z1), c, e(z1, 0), e(z0, 0), e(z0, l), e(z1, l), N(m, n, 0)); }
  else { const l = Math.hypot(sobe, mz - z0), n = (mz - z0) / l, m = sobe / l; g.quad(P(x1, y, z0), P(x0, y, z0), P(x0, y + sobe, mz), P(x1, y + sobe, mz), c, e(x1, 0), e(x0, 0), e(x0, l), e(x1, l), N(0, n, -m)); g.quad(P(x0, y, z1), P(x1, y, z1), P(x1, y + sobe, mz), P(x0, y + sobe, mz), c, e(x0, 0), e(x1, 0), e(x1, l), e(x0, l), N(0, n, m)); }
}
// volume fechado: quatro paredes e cobertura; `lados` diz quais se desenham
export function volume(x0, x1, z0, z1, h, c, o = {}) {
  const r = o.q || MAPA, y = o.y ?? Math.max(...[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(p => w.T0(...r.p(...p)))), y1 = y + h, F = {}; for (const l of o.lados || 'LONS') { const f = F[l] = frente(l, x0, x1, z0, z1, r), b = o.desde ?? base(f); f.wall(0, f.L, b, b, y1, y1, 0, c, o.k ?? LISO, { H: o.H, band: o.band }); const e = w.addEdge(...f.p, ...f.q, y1, .1); if (e && o.desde !== undefined) e.bot = o.desde; }
  cobertura(x0, x1, z0, z1, y1, o.sobe ?? .7, o.rc || rgb(0xb9bcba), o.rk ?? CHAPA, o.eixo, o.bal, r); if (o.sobe !== 0) empenas(x0, x1, z0, z1, y1, o.sobe ?? .7, c, o.eixo, o.k, r); return Object.assign(F, { y, y1 });
}
function empenas(x0, x1, z0, z1, y, s, c, eixo = z1 - z0 > x1 - x0 ? 'z' : 'x', k = LISO, r = MAPA) { for (const l of eixo === 'z' ? 'NS' : 'LO') { const f = frente(l, x0, x1, z0, z1, r), m = f.L / 2; f.wall(0, m, y, y, y, y + s, 0, c, k, { gy: y - 3 }); f.wall(m, f.L, y, y, y + s, y, 0, c, k, { gy: y - 3 }); } }

// edifício onde se entra: paredes com vãos, chão, tecto, luz à noite. vaos: { L: [[u0, u1, altura de baixo, altura de cima]] } a contar do chão de dentro
export function casco(x0, x1, z0, z1, o) {
  const r = o.q || MAPA, y = o.y, y1 = y + o.h, teto = y + (o.pe ?? o.h - .5), F = {}; for (const l of 'LONS') { const f = F[l] = frente(l, x0, x1, z0, z1, r); parede(f, base(f), y1, (o.vaos[l] || []).map(([a, b, p, q]) => [a, b, y + p, y + q]), (o.cores || {})[l] || o.cor, (o.ks || {})[l] ?? o.k ?? LISO, { dentro: o.dentro || C.branco, kd: o.kd, y, teto, H: (o.H || {})[l], band: o.band, Hd: o.Hd, bandd: o.bandd, gy: f.gy(f.L / 2) }); }
  const L = w.A.r.luzp, e = { uv: [(L[0] + L[2]) / 2, (L[1] + L[3]) / 2] }, luz = (c, l) => [c[0], c[1], c[2], 1 - l], [mx, mz] = r.p((x0 + x1) / 2, (z0 + z1) / 2), P = (a, b) => { const [x, z] = r.p(a, b); return [x, y, z]; };
  { const g = BT.at(mx, mz), q = (u, v) => ({ aF: [u, v, 0, o.pk ?? 10], aB: [0, 0, 0, .3] }); g.quad(P(x0, z1), P(x1, z1), P(x1, z0), P(x0, z0), o.piso || rgb(0x9a978f), q(x0, z1), q(x1, z1), q(x1, z0), q(x0, z0), [0, 1, 0]); DT.at(mx, mz).box(mx, teto, mz, x1 - x0 - .1, .04, z1 - z0 - .1, luz(o.ct || rgb(0xb9b6ae), .35), e, r.rot); }
  const em = (x, z, d = .05) => { const [u, v] = r.uv(x, z); return u > x0 - d && u < x1 + d && v > z0 - d && v < z1 + d; }; w.platform([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => r.p(...p)), (x, z) => em(x, z) ? y : null);
  const nx = Math.max(1, Math.round((x1 - x0) / 6)), nz = Math.max(1, Math.round((z1 - z0) / 6)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = r.p(lerp(x0, x1, (i + .5) / nx), lerp(z0, z1, (j + .5) / nz)); DT.at(x, z).box(x, teto - .09, z, 1.3, .07, .12, [1, .98, .92, 0], e, r.rot); (w.luzCafe ||= []).push([x, y, z, 4.2, y - .2]); }
  (w.interiores ||= []).push({ em: (x, z) => em(x, z, 0), y: teto }); if (o.telhado !== 0) { cobertura(x0, x1, z0, z1, y1, o.sobe ?? .7, o.rc || rgb(0xb9bcba), o.rk ?? CHAPA, o.eixo, o.bal, r); if (o.sobe !== 0) empenas(x0, x1, z0, z1, y1, o.sobe ?? .7, o.cor, o.eixo, o.k, r); }
  return Object.assign(F, { y, y1, teto });
}
// ---------- portões, janelas e grades
export const portao = (f, a, b, y, h, c, o = {}) => { f.box(BT, a - .08, b + .08, y + h, y + h + .08, 0, .1, c.map(v => v * .7), 'ftb'); f.wall(a, b, y, y, y + h, y + h, o.d ?? .05, c, CHAPA, { gy: y }); if (o.calha) f.box(BT, a - (b - a) * .55, b + .3, y + h + .06, y + h + .2, 0, .16, o.calha); if (o.meio) f.box(BT, (a + b) / 2 - .03, (a + b) / 2 + .03, y, y + h, .05, .08, c.map(v => v * .5)); };
export const janela = (f, u, y, L, h, c, o = {}) => { f.plain(DT, u - L / 2, u + L / 2, y, y + h, .02, rgb(o.vidro ?? 0x3a4448)); if (o.moldura) { const m = .12; for (const [a, b, p, q] of [[u - L / 2 - m, u + L / 2 + m, y - m, y], [u - L / 2 - m, u + L / 2 + m, y + h, y + h + m], [u - L / 2 - m, u - L / 2, y, y + h], [u + L / 2, u + L / 2 + m, y, y + h]]) f.box(BT, a, b, p, q, 0, .035, o.moldura, 'ftb'); }
  for (const [a, b, p, q] of [[u - L / 2, u + L / 2, y, y + .06], [u - L / 2, u + L / 2, y + h - .06, y + h], [u - L / 2, u - L / 2 + .06, y, y + h], [u + L / 2 - .06, u + L / 2, y, y + h], [u - .03, u + .03, y, y + h]]) f.plain(DT, a, b, p, q, .03, c); if (o.estore) f.plain(DT, u - L / 2 + .06, u + L / 2 - .06, y + .06, y + h - .06, .025, o.estore);
  if (o.grade) { const n = Math.max(3, Math.round(L / .16)); for (let i = 0; i <= n; i++) { const a = u - L / 2 - .05 + (L + .1) * i / n; f.box(DT, a - .011, a + .011, y - .12, y + h + .12, .1, .122, o.grade, 'flr'); } for (const v of [.12, .5, .88]) f.box(DT, u - L / 2 - .12, u + L / 2 + .12, y + h * v - .015, y + h * v + .015, .09, .115, o.grade, 'ftb'); } };
// grade de barras verticais entre dois pontos do mapa
export const barras = (a, b, y, h, c, passo = .14, gr = .02, o = {}) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / passo)), rot = -Math.atan2(b[1] - a[1], b[0] - a[0]), g = DT.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), at = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; for (let i = 0; i <= n; i++) { const [x, z] = at(i / n), yy = typeof y === 'function' ? y(x, z) : y; g.box(x, yy, z, gr, h, gr, c, pb, rot); }
  for (const v of o.trav || [.06, .94]) { const p = at(0), q = at(1), yy = typeof y === 'function' ? y : () => y; beam(DT, [p[0], yy(...p) + h * v, p[1]], [q[0], yy(...q) + h * v, q[1]], .022, c); } if (o.edge !== 0) { const yy = typeof y === 'function' ? Math.max(y(...a), y(...b)) : y, e = w.addEdge(...a, ...b, yy + h, .05); if (e && o.bot !== undefined) e.bot = o.bot; } };
// rede de malha direita (vedação de painéis) sobre um murete
export const rede = (a, b, y0, h, c) => { w.railRun(...a, ...b, y0, h, 'mesh', 1.6, c); w.addEdge(...a, ...b, Math.max(H(...a), H(...b)) + y0 + h, .06); };
// poste de madeira com cruzeta; fios entre postes
export const poste = (x, z, h = 8.4, o = {}) => { const y = H(x, z), c = o.betao ? rgb(0xaaa79e) : rgb(o.c ?? 0x6f5d4b); BT.at(x, z).lathe(x, y - .3, z, [[o.r || .14, 0], [(o.r || .14) * .7, h + .3]], 6, c, { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }); if (o.cruz !== 0) bx(x, y + h - .45, z, .1, .1, 1.1, o.rot || 0, c); w.addEdge(x - .08, z, x + .08, z, y + h, .12); return [x, y + h - .35, z]; };
export const fio = (a, b, n = 8, cai = .35, d = 0) => { const l = w.LT.at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), q = t => [lerp(a[0], b[0], t) + d, lerp(a[1], b[1], t) - cai * 4 * t * (1 - t), lerp(a[2], b[2], t)]; for (let i = 0; i < n; i++) l.push(...q(i / n), ...q((i + 1) / n)); };
export const contentor = (x, z, rot, c, tampa) => { const y = H(x, z); bx(x, y, z, 1.15, 1.25, .8, rot, c); bx(x, y + 1.25, z, 1.2, .1, .88, rot, tampa || c.map(v => v * .8)); w.addEdge(x - .3, z, x + .3, z, y + 1.4, .45); };
