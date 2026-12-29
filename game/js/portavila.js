// Porta da Vila: a Rua Nova passa por cima e a Rua Direita entra na vila por baixo, num túnel de abóbada. Quartel comprido da Rua do Castelo.
import { rgb, lerp, clamp, hash } from './util.js';
import { w, X, BT, DT, FT, pb, chao } from './places.js';
import { fac } from './entrar.js';
import { arcoVao, arquivolta } from './expo.js';
import { nicho, BARRO } from './castelo.js';

const E14 = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] }, CREME = rgb(0xe9dcc0), PED = rgb(0xd5c3a0), GRAN = rgb(0x9a9388), REB = rgb(0xe6d6bb), CAL = rgb(0xf6f3ec), ALV = rgb(0xb9a582), CAPA = rgb(0xdccbab), CUBO = rgb(0x9b978d), ESC = rgb(0x6f6b64), VAO = rgb(0x23262a), VERDE = rgb(0x24402f), PTO = rgb(0x222425);
const uv = (u, v, k, sd = .5) => ({ aF: [u, v, 0, k], aB: [0, 0, 0, sd] }), UP = [0, 1, 0], BX = 44.9;

export const PORTAVILA = { 225: { bare: 1, one: 1, h: 7.2, wall: CAL, wk: 1, roof: 'gable', rid: 0, over: .25 } };

// eixo do túnel: do meio da fachada ao portal do lado da vila
const A = [-189, 347.8], B = [-174.4, 339], LT_ = Math.hypot(B[0] - A[0], B[1] - A[1]), ax = (B[0] - A[0]) / LT_, az = (B[1] - A[1]) / LT_, FIM = LT_ - 1.4, HW = 2.65;
const to = (x, z) => [(x - A[0]) * ax + (z - A[1]) * az, -(x - A[0]) * az + (z - A[1]) * ax], P = (s, t) => [A[0] + ax * s - az * t, A[1] + az * s + ax * t];
// tabuleiro da Rua Nova: linhas de lado a lado, da muralha às casas, com a altura em cada ponta (null: a do terreno)
const L0 = [
  [[-221.4, 290.6], null, [-203.5, 291.2], null],
  [[-216.2, 299.9], null, [-197.6, 301], null],
  [[-209.6, 311.7], 49.9, [-188.4, 315], null],
  [[-203.7, 322.1], 50.4, [-183.4, 324.1], 50.3],
  [[-199, 330.5], 50.7, [-181.5, 328.3], 50.6],
  [[-195.2, 337.2], 50.8, [-176.2, 331.4], 50.8],
  [[-191.1, 344.5], 50.8, [-174.5, 336.4], 50.8],
  [[-189, 347.8], 50.8, [-174.1, 339], 50.8],
  [[-186.9, 351.1], 50.7, [-174.5, 341.8], 50.7],
  [[-181.3, 357.8], 50.2, [-170.1, 348.1], 50.2],
  [[-175.7, 364.6], 49.7, [-165.2, 350.8], 49.8],
  [[-170.1, 371.3], null, [-155, 366.6], null]];
let TR = [];
const alt = (x, z) => { for (const t of TR) { const [a, b, c, D] = t, u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D; if (u > -.02 && v > -.02 && u + v < 1.02) return u * a[1] + v * b[1] + (1 - u - v) * c[1]; } return null; };
const longe = (x, z) => x < -224 || x > -150 || z < 288 || z > 374;
const noTunel = (x, z) => { const [s, t] = to(x, z); return s > -2.2 && s < LT_ + 1.5 && Math.abs(t) < HW + .6; };

export function preparaPorta(T) {
  const tem = (q, x, z) => { for (let i = 1; i < q.length; i += 2) if (Math.abs(q[i] - x * 10) < 2 && Math.abs(q[i + 1] - z * 10) < 2) return 1; };
  T.walls = T.walls.map(q => { if (q[0] !== 1) { if (q[0] === 2 && tem(q, -167.2, 351.6)) return q.slice(0, q.length - 4); return q; } if (tem(q, -185.2, 340.6) || tem(q, -189.9, 332.2) || tem(q, -222.5, 288.7) || tem(q, -186.9, 351.1)) return null; if (tem(q, -180.4, 347.3)) return q.slice(0, q.length - 4); return q; }).filter(Boolean);
  const perto = (x, z) => x > -2250 && x < -1690 && z > 2860 && z < 3560; T.fim = T.fim.filter(q => !perto(q[2], q[3]));
  // a Rua Direita segue por baixo sem cruzar a Rua Nova
  const no = (x, z) => T.nodes.findIndex(n => n && Math.hypot(n[0] - x * 10, n[1] - z * 10) < 6), a = no(-195.4, 352.1), m = no(-179.7, 341.8), b = no(-158.4, 326.8), r1 = T.roads.find(r => r[0] === a && r[1] === m), r2 = T.roads.find(r => r[0] === m && r[1] === b); if (!r1 || !r2) return;
  const p = r1[7].slice(0, 2), f = r2[7].slice(-2); r1[1] = b; r1[3] = 46; r1[7] = [...p, ...[A, P(LT_ + .4, 0), [-166.4, 333.4]].flat().map(v => Math.round(v * 10)), ...f]; T.roads.splice(T.roads.indexOf(r2), 1);
  for (const r of T.roads) if (r[1] === m) { r[7] = [...r[7].slice(0, 2), -1975, 2960, -1975, 3040, -1935, 3150, -1885, 3260, ...r[7].slice(-2)]; r[11] = [0, 0]; } else if (r[0] === m) r[11] = [285, 9999];
}
export function relevoPorta(hh, N, x0, z0, cel) {
  const s = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const M = [[-222.5, 288.7], [-191.1, 344.5], [-186.9, 351.1], [-170.1, 371.3], [-171, 400]], R = [[[-205, 357.6], BX], [A, BX], [B, BX + .1], [[-158.4, 326.8], 45.7], [[-142.6, 313], 47], [[-134, 303], 48]];
  const seg = (x, z, p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, t = clamp((x - p[0]) * dx + (z - p[1]) * dz, 0, l); return [Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t), t / l, (x - p[0]) * -dz + (z - p[1]) * dx]; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = x0 + i * cel, z = z0 + j * cel, k = j * (N + 1) + i; if (x < -290 || x > -110 || z < 280 || z > 430) continue; const h = hh[k]; let y = h;
    let d = 1e9, fora = 0; for (let n = 0; n + 1 < M.length; n++) { const [e, , o] = seg(x, z, M[n], M[n + 1]); if (e < d) { d = e; fora = o > 0; } }
    if (fora) { const g = Math.hypot(x - A[0], z - A[1]), c = BX + Math.max(0, g - 28) * .1; y = Math.min(y, lerp(h, Math.min(h, c), s(-1, 9, d) * s(292, 325, z))); }
    for (let n = 0; n + 1 < R.length; n++) { const [e, t] = seg(x, z, R[n][0], R[n + 1][0]), v = lerp(R[n][1], R[n + 1][1], t), tun = n < 2; y = Math.min(y, v + Math.max(0, e - (tun ? 13 : 7)) * (tun ? .5 : .22)); }
    hh[k] = y;
  }
}

// muralha de pedra irregular com capa rebocada; por dentro é um parapeito cor de areia. p→q com o campo à esquerda
function cortina(p, q, yp, yq, o = {}) {
  const f = fac(p, q), st = Math.max(1, Math.ceil(f.L / 4)), g = f.g(BT), sd = hash(p[0], p[1]), ex = .55, top = o.top ?? 1.05;
  for (let i = 0; i < st; i++) {
    const a = f.L * i / st, b = f.L * (i + 1) / st, ya = lerp(yp, yq, i / st), yb = lerp(yp, yq, (i + 1) / st), V = (u, y, d) => [f.x(u, d), y, f.z(u, d)], ga = w.T0(f.x(a, 1.2), f.z(a, 1.2)), gb = w.T0(f.x(b, 1.2), f.z(b, 1.2)), Q = (d0, h0, d1, h1, c, k, n, r0, r1) => g.quad(V(a, r0 ?? ya + h0, d0), V(b, r1 ?? yb + h0, d0), V(b, yb + h1, d1), V(a, ya + h1, d1), c, uv(a, r0 !== undefined ? 0 : 1 + h0, k, sd), uv(b, r0 !== undefined ? 0 : 1 + h0, k, sd), uv(b, r0 !== undefined ? yb + h1 - gb : 1 + h1 + Math.abs(d1 - d0), k, sd), uv(a, r0 !== undefined ? ya + h1 - ga : 1 + h1 + Math.abs(d1 - d0), k, sd), n), N = [f.nx, 0, f.nz], I = [-f.nx, 0, -f.nz];
    Q(ex + .35, 0, ex, -.1, ALV, 8, N, ga - 1.5, gb - 1.5); Q(ex, -.1, ex + .1, 0, CAPA, 0, [f.nx * .6, -.8, f.nz * .6]); Q(ex + .1, 0, ex + .1, top - .2, CAPA, 0, N); Q(ex + .1, top - .2, .1, top, CAPA, 0, [f.nx * .4, .9, f.nz * .4]); Q(.1, top, -.35, top - .12, BARRO, 0, UP); Q(-.35, top - .12, -.35, -.4, BARRO, 0, I);
    if (o.banco) { Q(-.35, .62, -.95, .42, BARRO, 0, UP); Q(-.95, .42, -.95, -.3, BARRO, 0, I); }
  }
  const e = w.addEdge(...p, ...q, Math.max(yp, yq) + top, o.banco ? .9 : .5); if (e) e.bot = Math.min(yp, yq) - 1.6; const k = w.addEdge(f.x(0, .9), f.z(0, .9), f.x(f.L, .9), f.z(f.L, .9), Math.max(yp, yq) + top, .1);
}
// muro branco baixo do lado das casas, com a parede de suporte até ao chão de baixo
function muroCal(p, q, yp, yq, o = {}) {
  const f = fac(p, q), h = o.h ?? 1, base = Math.min(w.T0(...p), w.T0(...q)) - 1, g = f.g(BT), V = (u, y, d) => [f.x(u, d), y, f.z(u, d)], F = (d, a0, a1, b0, b1, n) => g.quad(V(0, a0, d), V(f.L, a1, d), V(f.L, b1, d), V(0, b0, d), CAL, uv(0, 1.2, 1), uv(f.L, 1.2, 1), uv(f.L, 1.2 + b1 - a1, 1), uv(0, 1.2 + b0 - a0, 1), n);
  F(.12, base, base, yp + h, yq + h, [f.nx, 0, f.nz]); F(-.18, yp - .3, yq - .3, yp + h, yq + h, [-f.nx, 0, -f.nz]); g.quad(V(0, yp + h, -.2), V(f.L, yq + h, -.2), V(f.L, yq + h, .14), V(0, yp + h, .14), CAL, E14, E14, E14, E14, UP);
  const e = w.addEdge(...p, ...q, Math.max(yp, yq) + h, .2); if (e) e.bot = Math.min(yp, yq) - 1.6;
}

function tabuleiro() {
  const S = L0.map(([a, ya, b, yb]) => [[a[0], ya ?? w.T0(...a) + .1, a[1]], [b[0], yb ?? w.T0(...b) + .1, b[1]]]); TR = [];
  for (let i = 0; i + 1 < S.length; i++) {
    const [[a, b], [c, d]] = [S[i], S[i + 1]], add = (p, q, r) => { const D = (q[2] - r[2]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[2] - r[2]); if (Math.abs(D) > .01) TR.push([p, q, r, D]); }; if (i) { add(a, b, c); add(b, d, c); }
  }
  chao([[-222.6, 289.6], [-225.5, 285], [-232, 277.5], [-214, 280], [-196, 288.5], [-191.5, 297], [-188.5, 314.5], [-209.4, 312.4]], 1, CUBO, .088);
    for (const [a, b, c] of TR) X.tri(a, b, c, CUBO, ...[a, b, c].map(p => ({ aA: [p[0] + 500, p[2] + 500, 99, 0], aK: 1 })), UP);
  // dois níveis: quem vem por baixo fica em baixo; sem altura é a rua de cima
  const H0 = w.H; w.H = (x, z, y) => { if (longe(x, z)) return H0(x, z, y); const h = alt(x, z); if (h === null) return noTunel(x, z) ? w.T0(x, z) + .1 : H0(x, z, y); return y && y < h - 1.9 && noTunel(x, z) ? w.T0(x, z) + .1 : h; };
  (w.interiores ||= []).push({ em: (x, z) => { const [s, t] = to(x, z); return s > 0 && s < FIM && Math.abs(t) < HW; }, y: BX + 4 });
  // parapeitos
  const O = S.map(s => [s[0][0], s[0][2]]), y = S.map(s => s[0][1]); for (let i = 0; i + 1 < S.length; i++) if (i !== 6 && i !== 7) cortina(O[i], O[i + 1], y[i], y[i + 1], { banco: i > 1 });
  const L = S.map(s => [s[1][0], s[1][2]]), v = S.map(s => s[1][1]); for (let i = 3; i + 1 < S.length; i++) if (i !== 6 && i !== 7) { const q = i === S.length - 2 ? 0 : 1; if (q) muroCal(L[i + 1], L[i], v[i + 1], v[i]); }
  return S;
}
const V3 = (f, u, y, d) => [f.x(u, d), y, f.z(u, d)];
function tunel() {
  const y = Math.min(w.T0(...P(1, 0)), w.T0(...P(8, 0)), w.T0(...P(FIM, 0))), Y0 = y + 2.35, YC = y + 4.75, n = 14, g = BT.at(...P(8, 0)), k = E14, arco = i => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * HW, Y0 + Math.sin(a) * (YC - Y0)]; }, st = 5;
  const V = (s, t, h) => { const p = P(s, t); return [p[0], h, p[1]]; }, luz = s => REB.map(v => v * lerp(.98, .72, Math.sin(clamp(s / FIM, 0, 1) * Math.PI)));
  const chaoT = [[-1, -HW - .3], [LT_ + 1, -HW + .2], [LT_ + 1, HW - .2], [-1, HW + .3]].map(q => P(...q)); chao(chaoT, 21, ESC, .075); chao([[-188.2, 353.6], [-190.4, 342.6], [-199.6, 347.6], [-201, 357.2]], 21, rgb(0x868275), .07);
  for (let j = 0; j < st; j++) {
    const s0 = FIM * j / st, s1 = FIM * (j + 1) / st, c = luz((s0 + s1) / 2); for (const t of [-1, 1]) g.quad(V(s0, t * HW, y - .5), V(s1, t * HW, y - .5), V(s1, t * HW, Y0), V(s0, t * HW, Y0), c, uv(s0, 0, 1), uv(s1, 0, 1), uv(s1, 2.8, 1), uv(s0, 2.8, 1), [az * t, 0, -ax * t]);
    for (let i = 0; i < n; i++) { const p = arco(i), q = arco(i + 1), m = Math.PI * (1 - (i + .5) / n); g.quad(V(s0, p[0], p[1]), V(s1, p[0], p[1]), V(s1, q[0], q[1]), V(s0, q[0], q[1]), c, k, k, k, k, [az * Math.cos(m), -Math.sin(m), -ax * Math.cos(m)]); }
  }
  for (const t of [-1, 1]) { const a = P(.6, t * (HW - .05)), b = P(FIM - .1, t * (HW - .05)), f = t < 0 ? fac(a, b) : fac(b, a); f.box(BT, 0, f.L, Y0 - .1, Y0 + .08, 0, .1, PED); const e = w.addEdge(...a, ...b, y + 4.4, .12);
    if (t < 0) { f.cut(DT, 'door1', 6.2, 7.3, y + .1, y + 2.2, .03, VERDE); f.plain(DT, 9.2, 9.9, y + 1.4, y + 2, .03, VAO); } else { arco2(f, f.L - 8.6, f.L - 6.6, y + .1, y + 1.35, y + 2.2); } }
  // fachada do lado do campo
  { const p = P(0, 0), hw = 5.1, f = fac([p[0] - .537 * hw, p[1] - .844 * hw], [p[0] + .537 * hw, p[1] + .844 * hw]), m = f.L / 2, D = .95, r = HW, top = y + 6.35, wd = (a, b, h0, h1, c = CREME) => f.wall(a, b, h0, h0, h1, h1, D, c, 14, { gy: y });
    wd(0, m - r, y - 1.5, top); wd(m + r, f.L, y - 1.5, top); wd(m - r, m + r, YC, top); arcoVao(f, m - r, m + r, Y0, YC, D, 1.6, CREME); for (const [u, n] of [[m - r, 1], [m + r, -1]]) g.quad(V3(f, u, y - 1, D), V3(f, u, y - 1, -.7), V3(f, u, Y0, -.7), V3(f, u, Y0, D), CREME, uv(0, 0, 14), uv(1.6, 0, 14), uv(1.6, 3, 14), uv(0, 3, 14), [f.dx * n, 0, f.dz * n]);
    for (const [u, n] of [[0, -1], [f.L, 1]]) g.quad(V3(f, u, y - 1.5, D), V3(f, u, y - 1.5, -.7), V3(f, u, top, -.7), V3(f, u, top, D), CREME, uv(0, 0, 14), uv(1.6, 0, 14), uv(1.6, 7, 14), uv(0, 7, 14), [f.dx * n, 0, f.dz * n]);
    arquiv(f, m, Y0, r, YC - Y0, D, GRAN); for (const s of [-1, 1]) { f.box(BT, m + s * (r + .22) - .2, m + s * (r + .22) + .2, y - .5, Y0, D, D + .09, GRAN); for (const q of [r + .85, r + 1.85]) { const u = m + s * q, cx = f.x(u, D + .32), cz = f.z(u, D + .32); f.box(BT, u - .42, u + .42, y - .8, y + 1.15, D - .1, D + .72, PED); f.box(BT, u - .47, u + .47, y + 1.15, y + 1.3, D - .1, D + .77, PED); g.lathe(cx, y + 1.3, cz, [[.36, 0], [.36, .1], [.29, .16], [.3, 1.4], [.25, 3.25], [.33, 3.36], [.36, 3.5]], 12, PED, E14); f.box(BT, u - .4, u + .4, y + 4.8, y + 4.95, D - .05, D + .7, PED); } f.plain(DT, m + s * (r + 1.35) - .14, m + s * (r + 1.35) + .14, y + 2.2, y + 3, D + .01, VAO); }
    const EN = [m - r - 2.45, m + r + 2.45]; f.box(BT, EN[0], EN[1], y + 4.95, y + 5.35, D - .1, D + .72, CREME); f.box(BT, EN[0] - .12, EN[1] + .12, y + 5.35, y + 5.6, D - .1, D + .95, PED); f.box(BT, EN[0] - .05, EN[1] + .05, y + 5.6, y + 7.3, -.35, D + .35, CREME); f.box(BT, EN[0] - .2, EN[1] + .2, y + 7.3, y + 7.52, -.45, D + .6, PED);
    // frontão curvo partido em gomos
    { const R = (EN[1] - EN[0]) / 2, n = 14, H = t => 1.75 * Math.sqrt(Math.max(0, 1 - t * t * .93)) - .42, b = y + 7.52; for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, c = -1 + 2 * (i + 1) / n, ua = m + a * R, uc = m + c * R, ha = b + Math.max(.05, H(a)), hc = b + Math.max(.05, H(c)); for (const [d, s] of [[D + .2, 1], [-.3, -1]]) g.quad(V3(f, ua, b, d), V3(f, uc, b, d), V3(f, uc, hc, d), V3(f, ua, ha, d), CREME, uv(ua, 1, 14), uv(uc, 1, 14), uv(uc, 1 + hc - b, 14), uv(ua, 1 + ha - b, 14), [f.nx * s, 0, f.nz * s]); g.quad(V3(f, ua, ha + .16, D + .42), V3(f, uc, hc + .16, D + .42), V3(f, uc, hc + .16, -.4), V3(f, ua, ha + .16, -.4), PED, E14, E14, E14, E14, UP); g.quad(V3(f, ua, ha - .06, D + .42), V3(f, uc, hc - .06, D + .42), V3(f, uc, hc + .16, D + .42), V3(f, ua, ha + .16, D + .42), PED, E14, E14, E14, E14, [f.nx, 0, f.nz]); }
      const c = [m, b + .15]; f.box(BT, m - .75, m + .75, y + 5.85, y + 7.1, D + .3, D + .44, PED); f.box(DT, m - .6, m + .6, y + 5.98, y + 6.98, D + .4, D + .47, CREME); f.box(DT, m - .3, m + .3, c[1], c[1] + .7, D + .2, D + .3, PED); f.box(DT, m - .22, m + .22, c[1] + .1, c[1] + .62, D + .3, D + .34, rgb(0xb7a78a)); f.box(DT, m - .25, m + .25, c[1] + .72, c[1] + .86, D + .2, D + .3, PED); }
    for (const [a, b] of [[0, m - r], [m + r, f.L]]) w.addEdge(f.x(a, D + .6), f.z(a, D + .6), f.x(b, D + .6), f.z(b, D + .6), y + 4.4, .15); for (const u of [m - r, m + r]) { w.addEdge(f.x(u, D + .5), f.z(u, D + .5), f.x(u, -.6), f.z(u, -.6), y + 4.4, .1); } { const e = w.addEdge(f.x(0, -.3), f.z(0, -.3), f.x(f.L, -.3), f.z(f.L, -.3), y + 8, .4); if (e) e.bot = 49; } }
  // portal do lado da vila: parede lisa até às casas dos dois lados
  { const p = P(FIM, -HW - .5), q = P(FIM, 2.45), f = fac(q, p), m = 2.45, r = 2.35, D = .02, yt = 51.85, wa = (a, b, h0, h1) => f.wall(a, b, h0, h0, h1, h1, D, REB, 0, { gy: y }), a0 = 2.28, t = Y0 - .15;
    wa(m + a0, f.L, y - 1, yt); wa(0, m - a0, y - 1, yt); wa(m - a0, m + a0, YC - .1, yt); arcoVao(f, m - a0, m + a0, t, YC - .1, D, .35, REB); f.box(BT, 0, f.L, yt - .06, yt + .06, -.35, .1, REB); { const h = [50.82, 50.82]; f.g(BT).quad(V3(f, 0, 50.5, -.3), V3(f, f.L, 50.5, -.3), V3(f, f.L, yt, -.3), V3(f, 0, yt, -.3), CAL, E14, E14, E14, E14, [-f.nx, 0, -f.nz]); }
    const e = w.addEdge(...q, ...p, yt, .15); if (e) e.bot = 49; for (const [a, b] of [[0, m - a0], [m + a0, f.L]]) w.addEdge(f.x(a, D), f.z(a, D), f.x(b, D), f.z(b, D), y + 4.4, .02);
    // cunhal até ao canto da casa do lado
    const c = [-174.5, 336.4]; muroCal(c, p, 50.8, 50.8, { h: 1.05 }); w.addEdge(...c, ...p, y + 4.4, .1); { const s = [f.x(m, .1), f.z(m, .1)]; w.lamps.push([s[0], w.T0(...s), s[1], Math.atan2(f.nx, f.nz), 2, YC + .45]); } }
}
const arco2 = (f, a, b, y0, ys, yt) => { const m = (a + b) / 2, r = (b - a) / 2, n = 10, g = f.g(DT), c = REB.map(v => v * .5); g.quad(V3(f, a, y0, .02), V3(f, b, y0, .02), V3(f, b, ys, .02), V3(f, a, ys, .02), c, pb, pb, pb, pb, [f.nx, 0, f.nz]); for (let i = 0; i < n; i++) { const p = Math.PI * (1 - i / n), q = Math.PI * (1 - (i + 1) / n); g.quad(V3(f, m + Math.cos(p) * r, ys, .02), V3(f, m + Math.cos(q) * r, ys, .02), V3(f, m + Math.cos(q) * r, ys + Math.sin(q) * (yt - ys), .02), V3(f, m + Math.cos(p) * r, ys + Math.sin(p) * (yt - ys), .02), c, pb, pb, pb, pb, [f.nx, 0, f.nz]); } };
const arquiv = (f, m, y, r, h, d, c) => { const n = 16, g = f.g(BT), Q = (i, e) => { const a = Math.PI * (1 - i / n); return [m + Math.cos(a) * (r + e), y + Math.sin(a) * (h + e)]; }; for (let i = 0; i < n; i++) { const a = Q(i, 0), b = Q(i + 1, 0), p = Q(i, .42), q = Q(i + 1, .42), k = i % 2 ? c : c.map(v => v * .94); g.quad(V3(f, a[0], a[1], d + .09), V3(f, b[0], b[1], d + .09), V3(f, q[0], q[1], d + .09), V3(f, p[0], p[1], d + .09), k, E14, E14, E14, E14, [f.nx, 0, f.nz]); } };

// por cima: nicho de barro, três formas boleadas e o painel inclinado
function porCima() {
  const mur = [[-203.7, 322.1], [-191.1, 344.5]], l = Math.hypot(12.6, 22.4), tx = 12.6 / l, tz = 22.4 / l, nx = tz, nz = -tx, Q = (s, d) => [mur[0][0] + tx * s + nx * d, mur[0][1] + tz * s + nz * d];
  nicho(...Q(20.2, 3.3), nx, nz, 3.25, w.H(...Q(20.2, 4.4)) + .02);
  for (const s of [3.6, 8.2, 12.8]) { const [x, z] = Q(s, 2.35), y = w.H(x, z), g = BT.at(x, z), R = 1.75, n = 10, P = (a, d) => [x + tx * Math.cos(a) * R + nx * d, y - .1 + Math.sin(a) * 1.5, z + tz * Math.cos(a) * R + nz * d]; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, m = (a + b) / 2, e = (u, d) => uv(u * R, d + 2, 0, .3); g.quad(P(a, -1.35), P(b, -1.35), P(b, 1.35), P(a, 1.35), BARRO, e(a, 0), e(b, 0), e(b, 2.7), e(a, 2.7), [tx * Math.cos(m), Math.sin(m), tz * Math.cos(m)]); for (const [d, k] of [[1.35, 1], [-1.35, -1]]) g.tri(P(a, d), P(b, d), [x + nx * d, y - .1, z + nz * d], BARRO, e(a, 1), e(b, 1), e(0, 0), [nx * k, 0, nz * k]); } for (const [a, b] of [[-1.35, 1.35]]) { const e = w.addEdge(x + nx * a, z + nz * a, x + nx * b, z + nz * b, y + 1.4, 1.6); if (e) e.bot = y - 1.6; } }
}
// quartel comprido: arcos fundos num muro encostado, janelas pequenas em cima
function quartel() {
  const b = w.B[225], f = b.F[0], n = 9, D = .85, y = Math.min(f.gy(1), f.gy(f.L - 1)), q = [f.gy(.5), f.gy(f.L - .5)], G = u => lerp(q[0], q[1], u / f.L), dz = f.L / n, g = f.g(BT), top = 3.5;
  for (let i = 0; i < n; i++) {
    const a = i * dz, c = a + dz, m = (a + c) / 2, y0 = G(m), r = 1.5, V = (u, h, d) => V3(f, u, y0 + h, d), wl = (u0, u1, h0, h1) => f.wall(u0, u1, y0 + h0, y0 + h0, y0 + h1, y0 + h1, D, CAL, 1, { gy: y0, seed: .4 });
    wl(a, m - r, -1.2, top); wl(m + r, c, -1.2, top); wl(m - r, m + r, 2.95, top); arcoVao(f, m - r, m + r, y0 + 1.55, y0 + 2.95, D, D, CAL); for (const [u, s] of [[m - r, 1], [m + r, -1]]) g.quad(V(u, -.5, D), V(u, -.5, 0), V(u, 1.55, 0), V(u, 1.55, D), CAL, uv(0, 0, 1), uv(.85, 0, 1), uv(.85, 2, 1), uv(0, 2, 1), [f.dx * s, 0, f.dz * s]);
    g.quad(V(a, top, D), V(c, top, D), V(c, top + 1.1, .02), V(a, top + 1.1, .02), CAL, uv(a, 3, 1), uv(c, 3, 1), uv(c, 4.3, 1), uv(a, 4.3, 1), [f.nx * .75, .65, f.nz * .75]);
    if (i % 4 === 2) { f.plain(DT, m - .6, m + .6, y0 + 1, y0 + 2.1, .02, VAO); f.cut(FT, 'gril', m - .6, m + .6, y0 + 1, y0 + 2.1, .05, PTO); } else f.cut(DT, 'door1', m - .55, m + .55, y0 + .04, y0 + 2.25, .02, [VERDE, rgb(0x6b4a34), rgb(0x8d9296)][i % 3]);
    f.box(DT, m - .36, m + .36, y0 + 5.15, y0 + 5.95, 0, .04, PED); f.plain(DT, m - .27, m + .27, y0 + 5.24, y0 + 5.86, .05, VAO); if (i % 3 === 1) f.box(DT, c - .06, c + .06, y0 + .1, b.eave - .1, D - .02, D + .1, rgb(0xd9d5ca));
    for (const [u0, u1] of [[a, m - r], [m + r, c]]) w.addEdge(f.x(u0, D), f.z(u0, D), f.x(u1, D), f.z(u1, D), y0 + 4, .05); w.addEdge(f.x(a, .2), f.z(a, .2), f.x(a, D), f.z(a, D), y0 + 4, .6);
  }
}
export function portaDaVila() { tabuleiro(); tunel(); porCima(); quartel(); }
// os candeeiros da rua de cima assentam no tabuleiro; os que ficavam no túnel saem
export function acabaPorta() { w.lamps = w.lamps.filter(l => { if (longe(l[0], l[2])) return 1; const h = alt(l[0], l[2]); if (h === null) return 1; const [s, t] = to(l[0], l[2]); if (l[4] === 2 && l[5] < 50.5) return !(s > -1 && s < FIM - 1 && Math.abs(t) < 4); if (s > -3 && s < LT_ && Math.abs(t) < 4) return 0; l[1] = h; return 1; }); }
