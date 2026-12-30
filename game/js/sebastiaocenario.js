import { w, BT, DT, FT, GT, S, pb, beam, chao } from './places.js';
import { rgb, lerp, hash, clamp } from './util.js';
import { LISO, CHAPA, BLOCOS } from './casco.js';
import { fachada, trava } from './entrar.js';
import { W, ret, lados, mato } from './saosebastiao.js';

// O estado do bairro: a garagem ao centro, casas estragadas e pintadas, pátios com tralha e sucata, sítios onde uma pessoa se pode abrigar e
// escadas e tábuas para andar pelos telhados. As ruas (v = -22, 0, 23 e 44) ficam livres para os carros passarem.
const TIJOLO = rgb(0xa0583a), BLOCO = rgb(0x9b9892), CREME = rgb(0xcdbd95), CASTANHO = rgb(0x7b4d34), PAU = rgb(0x9a7a52), PAUV = rgb(0x77634a), FERRUGEM = rgb(0x7d4a2c), FERRO = rgb(0x6f7376), PRETO = rgb(0x1c1c1e), BRANCO = rgb(0xd9d8d2), AZUL = rgb(0x2f6aa8), TERRA = rgb(0x8a6a4c), AMARELO = rgb(0xb8902a);
const UX = .47, UZ = .8827;   // os mesmos eixos de saosebastiao.js: não se importam porque os dois ficheiros se chamam um ao outro
const ROT = Math.atan2(-UZ, UX), LISOE = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, HU = Math.atan2(UX, UZ), HV = Math.atan2(-UZ, UX), alt = (u, v) => w.T0(...W(u, v)) + .07;
const vDe = ([x, z]) => -(x + 83) * UZ + (z - 636.7) * UX, uDe = ([x, z]) => (x + 83) * UX + (z - 636.7) * UZ;

// ---------- peças. a: quanto roda em relação às ruas; o que tem h no fim trava pessoas, carros e balas até essa altura
const cx = (u, v, y, L, h, D, c, a = 0, T = DT) => { const [x, z] = W(u, v); T.at(x, z).box(x, y, z, L, h, D, c, pb, ROT + a); };
const barra = (u, v, L, D, a, topo) => { const [x, z] = W(u, v), l = Math.max(.06, (L - D) / 2), c = Math.cos(ROT + a), s = -Math.sin(ROT + a); trava([x - c * l, z - s * l], [x + c * l, z + s * l], topo, D / 2); };
const roda = (u, v, y, prof, n, c, T = DT) => { const [x, z] = W(u, v); T.at(x, z).lathe(x, y, z, prof, n, c, pb); };
const tosco = (u, v, i, k) => 1 + (hash(u * 3.1 + i, v) - .5) * k;
function paletes(u, v, n = 7, a = 0) { const y = alt(u, v); for (let i = 0; i < n; i++) { const b = a + (hash(u, i) - .5) * .12, c = PAU.map(q => q * tosco(u, v, i, .35)); cx(u, v, y + i * .145, 1.2, .03, .82, c, b); cx(u, v, y + i * .145 + .115, 1.2, .025, .82, c, b); for (const d of [-.34, 0, .34]) cx(u - Math.sin(b) * 0, v + d, y + i * .145 + .03, 1.18, .085, .09, PAUV, b); } barra(u, v, 1.25, .85, a, y + n * .145); }
function pneus(u, v, n = 4) { const y = alt(u, v); for (let i = 0; i < n; i++) roda(u + (hash(u, i) - .5) * .1, v + (hash(i, v) - .5) * .1, y + i * .2, [[.18, .02], [.3, 0], [.33, .05], [.33, .15], [.3, .2], [.18, .18]], 12, PRETO.map(q => q * tosco(u, v, i, .5))); barra(u, v, .66, .6, 0, y + n * .2); }
function bidao(u, v, c = FERRUGEM, tombado) { const y = alt(u, v); if (tombado) { cx(u, v, y, .88, .5, .5, c, .4); barra(u, v, .9, .5, .4, y + .5); return; } roda(u, v, y, [[.28, 0], [.29, .02], [.28, .28], [.295, .3], [.28, .32], [.28, .58], [.295, .6], [.28, .62], [.29, .88], [.26, .88], [.26, .8], [0, .8]], 12, c); barra(u, v, .6, .56, 0, y + .9); }
function deposito(u, v, a = 0) { const y = alt(u, v), c = Math.cos(a), s = Math.sin(a); cx(u, v, y, 1.2, .14, 1, PAUV, a); cx(u, v, y + .14, 1.12, .98, .92, BRANCO, a); for (let i = 0; i < 4; i++) cx(u, v, y + .2 + i * .28, 1.17, .025, .97, FERRO, a); for (const [p, q] of [[-.58, -.48], [.58, -.48], [.58, .48], [-.58, .48], [0, -.48], [0, .48]]) cx(u + p * c + q * s, v - p * s + q * c, y + .14, .03, 1, .03, FERRO, a); roda(u, v, y + 1.12, [[.11, 0], [.11, .05], [0, .05]], 9, PRETO); barra(u, v, 1.2, 1, a, y + 1.14); }
function sofa(u, v, a, c) { const y = alt(u, v), C = Math.cos(a), Z = Math.sin(a), P = (p, q) => [u + p * C + q * Z, v - p * Z + q * C]; cx(...P(0, 0), y, 1.9, .42, .85, c, a); cx(...P(0, -.34), y + .4, 1.9, .42, .2, c.map(q => q * .9), a); for (const p of [-.88, .88]) cx(...P(p, 0), y + .4, .18, .2, .85, c.map(q => q * .85), a); barra(...P(0, -.1), 1.9, .7, a, y + .8); }
function maquina(u, v, a = 0) { const y = alt(u, v), c = BRANCO.map(q => q * tosco(u, v, 2, .3)); cx(u, v, y, .6, .85, .58, c, a); cx(u + Math.sin(a) * .3, v + Math.cos(a) * .3, y + .22, .36, .36, .02, PRETO, a); barra(u, v, .62, .58, a, y + .86); }
function frigorifico(u, v, a, deitado) { const y = alt(u, v), c = BRANCO.map(q => q * tosco(u, v, 5, .3)), [L, h] = deitado ? [1.75, .62] : [.62, 1.75]; cx(u, v, y, L, h, .62, c, a); if (!deitado) { cx(u + Math.sin(a) * .315, v + Math.cos(a) * .315, y + 1.1, .6, .02, .01, PRETO, a); } barra(u, v, L, .62, a, y + h); }
// contentor de obra cheio de entulho: o melhor abrigo do pátio
function obra(u, v, a, c = AMARELO) { const y = alt(u, v), [x, z] = W(u, v); DT.at(x, z).box(x, y + .08, z, 2.7, 1.2, 1.55, c, pb, ROT + a, 1.24, 1.08); cx(u, v, y + 1.24, 3.4, .06, 1.72, c.map(q => q * .7), a); entulho(u, v, 1.05, .45, y + 1.25); barra(u, v, 3.4, 1.65, a, y + 1.3); }
function entulho(u, v, r, h, y = alt(u, v)) { const [x, z] = W(u, v), g = BT.at(x, z), n = 9, P = (k, i) => { const t = i / n * Math.PI * 2, q = r * k * (.75 + hash(i % n, u + k) * .5); return [x + Math.cos(t) * q, y - .05 + h * (1 - k) * (.7 + hash(u, i % n) * .6), z + Math.sin(t) * q]; }; for (let i = 0; i < n; i++) { const c = BLOCO.map(q => q * (.7 + hash(i, v) * .35)); g.quad(P(1, i), P(1, i + 1), P(.5, i + 1), P(.5, i), c, LISOE); g.tri(P(.5, i), P(.5, i + 1), [x, y + h, z], c, LISOE); } for (let i = 0; i < 14; i++) { const t = i * 2.4, q = r * Math.sqrt(hash(i, u)); cx(u + Math.cos(t) * q, v + Math.sin(t) * q, y + h * (1 - q / r) * .8, .22, .09, .11, i % 3 ? TIJOLO : BLOCO, t); } }
function caixote(u, v, a, c, tombado) { const y = alt(u, v); if (tombado) { cx(u, v, y, 1.25, .8, 1.1, c, a); cx(u + .68, v, y, .1, .84, 1.16, c.map(q => q * .7), a); barra(u, v, 1.4, 1.1, a, y + .84); } else { const [x, z] = W(u, v); DT.at(x, z).box(x, y + .12, z, 1.1, 1.08, .72, c, pb, ROT + a, 1.1, 1.1); cx(u, v, y + 1.2, 1.26, .08, .86, c.map(q => q * .75), a); barra(u, v, 1.25, .85, a, y + 1.28); } }
function sacos(u, v, n, r) { for (let i = 0; i < n; i++) { const t = i * 2.4 + u, q = r * Math.sqrt((i + .5) / n), U = u + Math.cos(t) * q, V = v + Math.sin(t) * q, s = .2 + hash(i, u) * .13, c = [PRETO, PRETO, rgb(0x2b3f63), rgb(0xc9c7bd)][hash(u, i) * 4 | 0]; roda(U, V, alt(U, V) - .03, [[s * .8, 0], [s * 1.08, s * .5], [s * .8, s * 1.1], [s * .2, s * 1.4], [s * .3, s * 1.65], [0, s * 1.55]], 7, c, FT); } }
function lixo(u0, u1, v0, v1, n) { for (let i = 0; i < n; i++) { const u = lerp(u0, u1, hash(i, u0 + v0)), v = lerp(v0, v1, hash(u1 + v1, i)), y = alt(u, v), t = hash(i, u); if (t < .7) cx(u, v, y + .012, .14 + t * .35, .01, .12 + hash(v, i) * .3, [BRANCO, rgb(0xa58f69), rgb(0x86564c), rgb(0x64798a), rgb(0xb5ab86)][hash(i, v) * 5 | 0], t * 20, FT); else if (t < .85) cx(u, v, y, .2, .07, .07, rgb(0x3d5a33), t * 30, FT); else cx(u, v, y, .22, .1, .11, i % 2 ? TIJOLO : BLOCO, t * 40, FT); } }
function colchao(u, v, a) { const y = alt(u, v); cx(u, v, y, 1.9, .2, 1.3, rgb(0xb9ad92), a); cx(u + .1, v, y + .2, .5, .004, .6, rgb(0x8a7a58), a + .3); }
// chapa de zinco ao alto, encostada ou a tapar um pátio
function chapa(u0, u1, v, h = 1.7) { const n = Math.max(1, Math.round((u1 - u0) / .85)); for (let i = 0; i < n; i++) { const a = W(lerp(u0, u1, i / n), v + (i % 2) * .03), b = W(lerp(u0, u1, (i + 1) / n) + .04, v + (i % 2) * .03), H = h * tosco(u0, i, 3, .14), y = w.T0(...a) - .1, c = [rgb(0x8b8f90), FERRUGEM, rgb(0x767c7e), rgb(0x5c7382)][hash(u0, i) * 4 | 0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = (p, q) => ({ aF: [p, q, 0, CHAPA], aB: [0, 0, 0, .5] }); BT.at(...a).quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + H, b[1]], [a[0], y + H, a[1]], c, e(0, 0), e(l, 0), e(l, H), e(0, H), [-UZ, 0, UX]); } trava(W(u0, v), W(u1, v), alt((u0 + u1) / 2, v) + h, .05); }
// muro de tijolo ou bloco à vista, com a ponta partida
function muro(p, q, h, k = BLOCOS) { const a = W(...p), b = W(...q), c = k === 4 ? TIJOLO : BLOCO, L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = L > 2.4 ? .74 : 1, i = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; w.wallRun(...a, ...i(m), h, .2, c, k); if (m < 1) { w.wallRun(...i(m), ...i(.88), h * .7, .2, c, k); w.wallRun(...i(.88), ...b, h * .38, .2, c, k); } }

// ---------- pinturas e estragos nas casas
export function grafiti(f, u, y, L, key, d = .03) { const r = S[key]; if (!r) return; GT.at(f.x(u), f.z(u)).face(f.x(u - L / 2, d), f.z(u - L / 2, d), f.x(u + L / 2, d), f.z(u + L / 2, d), y, y + L / r.k, f.nx, f.nz, r, [1, 1, 1]); }
export function degrada(n, { K, rua, V, F, E, L, D, s, livreN, dentro }) {
  const r = i => hash(n, i + 80), falha = (f, u, y, a, h) => { for (const [p, q, x, z] of [[0, 1, 0, .6], [.12, .8, .6, .85], [.3, 1, -.22, 0]]) f.wall(u + a * p, u + a * q, Math.max(F - .1, y + h * x), Math.max(F - .1, y + h * x), y + h * z, y + h * z, .012, TIJOLO.map(c => c * .95), 4, { gy: F }); };
  for (const [m, f] of [[0, K.S], [1, K.N]]) { if (m && !livreN) continue; if (r(m) > .75) falha(f, D * .2 + r(m + 3) * D * .3, F + .4, 2.2, 1.5); if (r(m + 10) < .75) falha(f, D * (r(m + 12) < .5 ? .04 : .74), F, 1.3 + r(m + 13) * .5, 1.1); }
  if (dentro) return; if (L > 11) { if (r(20) > .8) falha(rua, L / 2 - .7, F + .3, 1.3, 1.1); }
  // janelas entaipadas com tábuas
  V.forEach(([t, a, b, p, q], i) => { if (t !== 'j' || hash(n, i + 120) > .34) return; for (let k = 0; k < 4; k++) { const y = F + lerp(p, q, k / 4) + .01; rua.box(DT, a - .1 - hash(i, k) * .1, b + .08 + hash(k, i) * .1, y, y + .19, .02, .05, PAU.map(c => c * (.65 + hash(n + k, i) * .4)), 'ftblr'); } });
}

// ---------- garagem ao centro: metade fechada com dois portões, metade telheiro aberto, tudo debaixo do mesmo telhado de chapa castanha
function garagem() {
  const [u0, u1, v0, vm, v1] = [43.7, 52.1, 5.9, 11, 16.6], K = lados(u0, u1, v0, vm), F = w.T0(...W(48, 9)) + .1, T = F + 2.65, um = (u0 + u1) / 2, C = T + .62, b = .45, Y = p => lerp(C, T, Math.min(1, Math.abs(uDe(p) - um) / ((u1 - u0) / 2))) + .08, teto = w.addTeto(ret(u0 - b, u1 + b, v0 - b, v1 + b), Y, T - .05), ed = f => { const e = w.addEdge(...f.p, ...f.q, T, .1); if (e) e.tel = teto; }, sujo = CREME.map(c => c * .9);
  fachada(K.L, F - 1.2, T, [['p', 1, 3.6, 0, 2.2, { it: 'gar1', c: rgb(0x9d998e) }], ['p', 4.6, 7.2, 0, 2.2, { it: 'gar1', c: FERRUGEM }]], sujo, 15, { z: F, gy: F }); ed(K.L);
  for (const f of [K.N, K.S, K.P]) { f.wall(0, f.L, F - 1.2, F - 1.2, T, T, 0, sujo, f === K.S ? 15 : 1, { gy: F }); ed(f); } grafiti(K.S, K.S.L / 2, F + .45, 4.4, 'g_bairro');
  // telheiro: parede de bloco atrás e pilares de ferro
  const N = lados(u0, u0 + .2, vm, v1); for (const k of 'NS') N[k].wall(0, N[k].L, F - 1.2, F - 1.2, T, T, 0, BLOCO, BLOCOS, { gy: F }); N.P.wall(0, .2, F - 1.2, F - 1.2, T, T, 0, BLOCO, BLOCOS, { gy: F }); ed(N.N); grafiti(N.S, N.S.L / 2, F + .5, 3.6, 'g_7370');
  const A = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; }; for (const [u, v] of [[u1 - .15, v1 - .15], [u1 - .15, vm + 2.7], [um, v1 - .15], [u0 + .3, v1 - .15]]) { const y = alt(u, v); cx(u, v, y - .3, .12, (u === um ? C : T) - y + .28, .12, FERRUGEM); barra(u, v, .2, .14, 0, T); }
  // telhado: duas águas pouco inclinadas, em chapa ondulada, com a cumeeira e as vigas por baixo
  const e = (p, q) => ({ aF: [p, q, 0, CHAPA], aB: [0, 0, 0, .45] }), l = Math.hypot(um - u0 + b, C - T), yb = T - (C - T) * b / (um - u0) + .07, L = v1 - v0 + 2 * b, g = BT.at(...W(um, 11)); for (const s of [-1, 1]) { const ue = s < 0 ? u0 - b : u1 + b, nh = (C - T) / l, n = [s * UX * nh, 1, s * UZ * nh]; for (let i = 0; i < 6; i++) { const p = i / 6, q = (i + 1) / 6, a = v0 - b, z = v1 + b, c = CASTANHO.map(k => k * (.82 + hash(i, s + 3) * .36)); g.quad(A(ue, lerp(a, z, p), yb), A(ue, lerp(a, z, q), yb), A(um, lerp(a, z, q), C + .07), A(um, lerp(a, z, p), C + .07), c, e(L * p, 0), e(L * q, 0), e(L * q, l), e(L * p, l), n); } beam(DT, A(ue, v0 - b, yb - .03), A(ue, v1 + b, yb - .03), .035, CASTANHO.map(k => k * .6)); }
  beam(DT, A(um, v0 - b, C + .1), A(um, v1 + b, C + .1), .07, CASTANHO.map(k => k * .7)); for (const v of [vm + .2, vm + 2.7, v1 - .15]) for (const u of [u0 + .1, u1 - .1]) beam(DT, A(u, v, T - .04), A(um, v, C - .04), .05, FERRUGEM); for (const v of [v0, vm]) { const f = [A(u0, v, T - .02), A(u1, v, T - .02), A(um, v, C + .03)]; g.tri(...f, sujo, LISOE, LISOE, LISOE, [UZ * (v === v0 ? 1 : -1), 0, -UX * (v === v0 ? 1 : -1)]); }
  { const Q = ret(u0, u1, vm, v1); (w.interiores ||= []).push({ em: (x, z) => w.inPoly(x, z, Q), y: T - .1 }); }
  // debaixo do telheiro e à volta
  paletes(45.2, 12.4, 6); bidao(46.6, 11.6); bidao(47.3, 11.7, AZUL); sofa(49.2, 14.4, 2.6, rgb(0x5c3a34)); pneus(51.2, 11.7, 5); maquina(44.5, 15.8, .2); sacos(46.2, 15.6, 5, .6); caixote(42.6, 10.6, 1.57, rgb(0x2f5a3a)); paletes(42.5, 12.2, 9, 1.5);
  // monte tapado com um oleado azul, em frente
  { const y = alt(54.4, 9.4); roda(54.4, 9.4, y - .05, [[1.35, 0], [1.2, .35], [.8, .75], [.3, .98], [0, 1]], 9, AZUL.map(c => c * .8)); barra(54.4, 9.4, 2.2, 1.7, 0, y + .85); }
}

// ---------- escada de bloco encostada à empena de cima (norte) de uma casa, da rua até ao telhado
function escada(k) {
  const s = k.vc > k.vr ? 1 : -1, u = k.u0 - .68, D = Math.abs(k.vc - k.vr), at = t => k.vr + s * t, telha = t => k.E + .07 + (k.R - k.E) / D * t, t0 = .25, g0 = alt(u, at(t0)); let t1 = 4; for (let i = 0; i < 6; i++) t1 = Math.min(D - 1.3, t0 + (telha(t1 + .6) - g0) / .74); const Y = telha(t1 + .6), n = Math.max(6, Math.round((Y - g0) / .185)), p = (t1 - t0) / n, yh = t => t >= t1 ? Y : g0 + (Y - g0) * clamp((t - t0) / (t1 - t0), 0, 1), f = (t, l, y) => { const b = Math.min(alt(k.u0 - 1.3, at(t)), alt(k.u0, at(t))) - .5; w.wbox(...(([x, z]) => [x, b, z])(W(u, at(t))), 1.16, y - b, l, ROT, BLOCO, BLOCOS); };
  for (let i = 0; i < n; i++) f(t0 + p * (i + .5), p + .005, g0 + (Y - g0) * (i + 1) / n); f(t1 + .6, 1.2, Y);
  const a = at(t0), b = at(t1 + 1.2); w.addTeto(ret(k.u0 - 1.26, k.u0 + .35, Math.min(a, b), Math.max(a, b)), q => yh(s * (vDe(q) - k.vr)), g0 - .1);
  // de lado só se passa onde a escada ainda é baixa
  const m = 6; for (let i = 1; i <= m; i++) { const p0 = lerp(t0, t1, i / m), q = i === m ? t1 + 1.2 : lerp(t0, t1, (i + 1) / m); trava(W(k.u0 - 1.26, at(p0)), W(k.u0 - 1.26, at(q)), yh(p0) - .05, .05); } trava(W(k.u0 - 1.26, at(t1 + 1.2)), W(k.u0 - .1, at(t1 + 1.2)), Y - .05, .05);
  const A = (t, h) => { const [x, z] = W(k.u0 - 1.2, at(t)); return [x, yh(t) + h, z]; }; beam(DT, A(t0 + .4, .9), A(t1, .9), .022, FERRUGEM); for (const t of [t0 + .4, lerp(t0, t1, .55), t1]) beam(DT, A(t, -.05), A(t, .92), .02, FERRUGEM);
}
// tábuas de um telhado ao outro, com um pilar de tijolo a meio
function ponte(p, q, v) {
  const h = k => k.teto.y(W((k.u0 + k.u1) / 2, v)), a = p.u1 - .5, b = q.u0 + .5, y0 = h(p) + .05, y1 = h(q) + .05, Y = u => lerp(y0, y1, clamp((u - a) / (b - a), 0, 1)), A = (u, d, e = 0) => { const [x, z] = W(u, v + d); return [x, Y(u) + e, z]; }, g = BT.at(...W((a + b) / 2, v)), e = (x, z) => ({ aF: [x, z, 0, 13], aB: [0, 0, 0, .5] }), m = (a + b) / 2;
  for (let i = 0; i < 4; i++) { const d = -.5 + i * .25, c = PAU.map(k => k * (.7 + hash(i, a) * .35)); g.quad(A(a, d + .01), A(b, d + .01), A(b, d + .24), A(a, d + .24), c, e(0, 0), e(b - a, 0), e(b - a, .23), e(0, .23), [0, 1, 0]); } for (const d of [-.42, .42]) beam(DT, A(a, d, -.07), A(b, d, -.07), .055, PAUV);
  { const [x, z] = W(m, v), y = alt(m, v) - .3; w.wbox(x, y, z, .4, Y(m) - .12 - y, .8, ROT, TIJOLO, 4); trava(W(m, v - .2), W(m, v + .2), Y(m) - .15, .22); }
  w.addTeto(ret(a, b, v - .52, v + .52), k => Y(uDe(k)), Math.min(y0, y1) - .05);
}

// lume onde a malta se junta, em bidões ou no chão, e a coluna de som na garagem (gangue.js). [u, v, altura da chama]
export const FOGOS = Object.assign([[30.4, -14.6, .92], [52.4, 31.4, .92], [86, 60.2, .16], [8, 46.6, .16]], { som: [50.6, 15.6] });
function fogueira(u, v) { const y = alt(u, v); roda(u, v, y - .03, [[.62, 0], [.5, .045], [0, .05]], 11, rgb(0x2a2623)); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, s = .1 + hash(i, u) * .05; roda(u + Math.cos(a) * .62, v + Math.sin(a) * .62, y - .02, [[s, 0], [s * 1.1, s * .6], [s * .6, s * 1.2], [0, s * 1.3]], 7, BLOCO.map(q => q * (.6 + hash(u, i) * .5))); } for (let i = 0; i < 5; i++) cx(u, v, y + .03 + i * .055, .85 - i * .07, .075, .085, i % 2 ? rgb(0x3a2a1e) : rgb(0x1d1815), i * 1.25); }
function convivio() { for (const [u, v, h] of FOGOS) h > .5 ? bidao(u, v) : fogueira(u, v); const [u, v] = FOGOS.som, y = alt(u, v); cx(u, v, y, .5, 1.05, .42, PRETO); for (const [r, h] of [[.17, .3], [.17, .68], [.07, .94]]) { cx(u, v - .215, y + h - r, r * 2, r * 2, .012, rgb(0x4a4d52)); cx(u, v - .223, y + h - r * .6, r * 1.2, r * 1.2, .012, PRETO); } barra(u, v, .55, .45, 0, y + 1.05); }

// ---------- pátios entre as casas
function patios() {
  const TER = rgb(0x8f8168); for (const [a, b, p, q] of [[15.9, 22.6, -10.4, -3.4], [36.4, 45.6, -10.4, -3.4], [59.2, 68, -10.4, -3.2], [81.6, 91, -10.4, -3], [26.3, 33.6, -19, -11.1], [47.4, 58.8, -19, -11.1], [73.1, 80.7, -18.8, -11.1], [96.1, 104.8, -17.4, -11.1], [53.5, 73.9, 3, 10.5], [24.6, 43, 3, 10.5], [92.9, 104.4, 3, 10.5], [25.4, 33.3, 25.4, 33.2], [48.1, 56.5, 25.4, 33.2], [71.2, 78.5, 25.6, 33.2], [93.6, 101.4, 27, 33.4], [12.6, 21.8, 34.2, 40.8], [35.3, 44.8, 34.2, 42], [58.5, 68, 34.4, 42.2], [81.3, 89.7, 34.8, 42.8]]) { const k = hash(a, p); chao(ret(a, b, p, q), k < .5 ? 2 : 14, k < .5 ? TERRA : TER, .082); lixo(a, b, p, q, 42); if (k > .35) mato(ret(a + .3, b - .3, p, q), 12, a, .55); }
  // lixo e ervas à beira das ruas, encostados às casas
  for (const v of [-20.3, -2.1, 2.1, 21.3, 24.4, 42.6]) lixo(6, 114, v - .5, v + .5, 90);
  for (const [u, v, n] of [[38, -2.3, 5], [60, 2.4, 6], [83, 2.4, 5], [28, 24.6, 4], [90, 42.2, 6], [66, -20.4, 5], [14, -20.2, 4], [106, 20.8, 6]]) sacos(u, v, n, .5);
  // muros baixos virados para a rua, com a passagem aberta
  for (const [p, q, h, k] of [[[15.8, -3.3], [18.6, -3.3], 1.15, 4], [[36.4, -3.3], [39.2, -3.3], 1.3], [[45.6, -3.3], [43.4, -3.3], 1.1, 4], [[59.2, -3.2], [63.2, -3.2], 1.2], [[91, -3], [87.6, -3], 1.25, 4], [[81.6, -3], [84.2, -3], 1.05], [[26.2, -19], [29, -19], 1.2, 4], [[47.4, -19], [50.4, -19], 1.25], [[58.8, -19], [56, -19], 1.1, 4], [[73, -18.9], [76.6, -18.9], 1.2], [[96, -17.8], [98.8, -17.8], 1.15, 4], [[25.4, 25.2], [28.4, 25.2], 1.2], [[56.5, 25.4], [54, 25.4], 1.15, 4], [[71.2, 25.6], [74.4, 25.6], 1.1], [[93.6, 26.4], [96.6, 26.4], 1.2, 4], [[12.6, 41], [15.4, 41], 1.2], [[21.8, 41.6], [19.6, 41.6], 1.1], [[35.3, 42], [39, 42], 1.15, 4], [[68, 42.4], [65.6, 42.4], 1.2], [[81.3, 42.8], [84.8, 42.8], 1.2, 4], [[56, 19.8], [60, 19.8], 1.1, 4], [[37.6, 19.8], [40.4, 19.8], 1.2], [[62, 3], [66.4, 3], 1.1], [[92.9, 3], [96, 3], 1.15, 4], [[104.4, 19.8], [107, 19.8], 1.1], [[28, 3], [31.6, 3], 1.2, 4], [[59.2, 11.3], [59.2, 15], 1.25], [[82.2, 19.8], [84.6, 19.8], 1.15]]) muro(p, q, h, k);
  chapa(47.6, 51, -11.4); chapa(12.7, 16.2, 34.6, 1.8); chapa(93.2, 97.6, 10.4, 1.65); chapa(60.6, 65.2, -10.4, 1.7);
  // abrigos e tralha, pátio a pátio
  deposito(17.2, -8.4, .1); paletes(19.4, -6.2, 7, .3); sacos(18, -4.6, 5, .6); obra(42.8, -8.6, .2); pneus(37.4, -5, 4); pneus(37.5, -5.8, 3); deposito(60.6, -8, 0); caixote(64.6, -5.4, .5, rgb(0x2f5a3a), 1); sacos(63.4, -5, 7, .9); frigorifico(82.8, -5.6, .4, 1); maquina(83.4, -8.6, .3); paletes(88.6, -7.6, 8, .1); bidao(87, -6, AZUL);
  paletes(28.4, -13.2, 8, .2); bidao(30.6, -16.6); bidao(31.3, -16.2, AZUL); deposito(49, -13, .15); sofa(56.8, -13.4, .3, rgb(0x4d5a48)); entulho(75, -13.4, 1.4, .8); trava(W(74.4, -13.4), W(75.6, -13.4), alt(75, -13.4) + .75, .75); obra(100.4, -14, -.15, rgb(0x8a3a2c)); pneus(97.4, -12.4, 5);
  paletes(26.6, 8.6, 9, .1); deposito(38.6, 5, .3); pneus(35.6, 15.4, 4); sacos(39, 17.8, 8, 1); caixote(41.6, 17.8, 1.4, rgb(0x2f5a3a)); caixote(41.6, 16.3, 1.5, AMARELO); obra(66.4, 6.4, .5); deposito(55.4, 17.4, .2); deposito(56.6, 5, .1); paletes(63.6, 15.4, 7, .6); bidao(65.8, 14.2, FERRUGEM, 1); entulho(70.6, 9.4, 1.5, .9); trava(W(70, 9.4), W(71.2, 9.4), alt(70.6, 9.4) + .8, .8); frigorifico(94.4, 8.8, .1); maquina(95.3, 9, .1); paletes(102.8, 5, 8, .2); deposito(86.2, 13.2, .1); colchao(84.4, 16.8, .4); bidao(87, 17.4); pneus(107.4, 14, 5); deposito(110.4, 16, .4); sacos(18.4, 13.2, 6, .8); paletes(17, 17.4, 7, .2);
  deposito(27.4, 28.4, .1); colchao(29.4, 27.2, .2); paletes(49.4, 27.4, 8, 0); bidao(55.4, 31.6); bidao(54.8, 32.2, AZUL); obra(74.2, 31.4, .05, rgb(0x3f6a8a)); pneus(72.2, 27.2, 4); caixote(97.6, 31, .3, rgb(0x2f5a3a), 1); sacos(99.4, 29.4, 7, 1); deposito(14.4, 37.4, .2); frigorifico(20.4, 36.2, .3, 1); entulho(37.4, 37, 1.3, .8); trava(W(36.9, 37), W(37.9, 37), alt(37.4, 37) + .7, .7); paletes(39.6, 39.6, 8, .4); deposito(60, 40, 0); pneus(66.6, 36, 5); paletes(82.6, 38.6, 7, .3); bidao(84.6, 36.4); sofa(86, 41, 3.1, rgb(0x6a5138));
}

// ---------- terreiro da sucata, do lado poente
function sucata() {
  const Q = ret(73, 100, 50, 65); chao(Q, 2, TERRA, .05, undefined); lixo(74, 99, 51, 64, 150); mato(Q, 110, 31, .8); for (let i = 0; i < 9; i++) if (i !== 4) pneus(74.5 + i * 2.6, 50.6, 3 + (hash(i, 8) * 3 | 0)); obra(98, 60, 1.57); deposito(76, 62.4, .3); paletes(87.4, 57.4, 9, .4); caixote(93.4, 52.6, .2, rgb(0x2f5a3a), 1); sacos(95, 53.4, 9, 1.2); bidao(80.6, 57); bidao(81.3, 57.4, AZUL); entulho(90, 63, 1.8, 1); trava(W(89.2, 63), W(90.8, 63), alt(90, 63) + .85, .95); maquina(84.4, 63.4, .4); maquina(85.3, 63.2, .1);
}
// carros: sucata e carros velhos, e alguns bons, mas nunca os melhores do jogo. [u, v, rumo, tipo, estado, cor]
const CARROS = [[41, 7.6, HV + .2, 'uno', 2], [31.6, 6.6, HU + .15, 'corsa', 2], [60.4, 8.4, HU + .7, 'golf4', 2, 0x3a2a22], [61.6, 17.4, HU, 'serie5'], [56.2, 14.4, HU, 'javali'], [98.6, 6.4, HU - .3, 'saxo', 2, 0x4a2f22], [40.4, -6.4, HV, 'punto', 1], [53.4, -15.4, HV, 'a6'], [101, -8, HU, 'sardinha', 1], [87, -13.6, HU, 'fiesta', 2],
  [52, 29.4, HV, 'classec'], [63.2, 37.4, HV + .1, 'carrinha', 1], [17.6, 38, HV, 'lebre'], [96.8, 28.6, HU + .2, 'p206', 1], [78.4, 54.6, HU + .3, 'golf4', 2], [84.4, 53.8, HV - .2, 'uno', 2, 0x5a3a28], [90.4, 57.8, HU - .5, 'raposa', 2], [79.6, 60.6, HV + .5, 'carrinha', 2, 0x6a5a4a], [94, 57.4, HV, 'corsa', 1],
  // carrinhas brancas encostadas às bermas
  [12, -25.5, HU, 'master'], [72.5, -25.5, HU + Math.PI, 'master', 1], [16.6, 20.3, HU + .04, 'master'], [50.8, 3.3, HU + Math.PI, 'master'], [48.6, 20.2, HU, 'master'], [62, 26.5, HU + Math.PI, 'master'], [72, 47.9, HU + .05, 'master'], [100, 48, HU + Math.PI, 'master'],
  // carros estragados, largados nas bermas
  [37, 2.9, HU + .06, 'punto', 2], [33, -25.7, HU - .1, 'corsa', 2], [50, -25.6, HU + Math.PI, 'p206', 2, 0x4a2f22], [92, -25.7, HU + .15, 'golf4', 2], [8, 20.1, HU + .08, 'sardinha', 2], [70.4, 2.9, HU + Math.PI - .06, 'uno', 2, 0x3a2a22], [105, 25.6, HU - .1, 'ibiza', 2], [53, 40.3, HU + .06, 'saxo', 2], [20, 48.1, HU + .2, 'raposa', 2], [44, 48, HU - .12, 'fiesta', 2, 0x5a3a28], [87, 48.2, HU + .1, 'corsa', 1], [74, 40.6, HU + Math.PI, 'punto', 1]];

export function cenario(C) {
  garagem(); convivio(); patios(); sucata(); for (const id of [681, 685, 692, 687, 689, 676, 501, 672]) escada(C[id]); ponte(C[694], C[692], -15); ponte(C[498], C[676], 30.6); ponte(C[674], C[673], 30.4);
  for (const [u, v, h, type, gasto, cor] of CARROS) { const [x, z] = W(u, v); w.vagas.push([x, z, h, 2, { type, gasto, ...(cor === undefined ? {} : { cor }) }]); }
}
