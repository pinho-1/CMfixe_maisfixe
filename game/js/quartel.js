// Rua do Castelo, ao pé da Porta de Santa Maria: o quartel comprido encostado à cortina, a torre, o pano de pedra com a casa da escada
// e o terreiro do Meio-Baluarte de Lisboa, fechado por parapeitos cor de barro com três nichos. Medido nas fotografias da rua e na de satélite.
import { rgb, lerp, clamp } from './util.js';
import { w, H, BT, DT, FT, pb, pole, beam, chao } from './places.js';
import { fac } from './entrar.js';
import { BARRO, nicho, taipa, torre } from './castelo.js';

const CAL = rgb(0xfdfcf9), PEDRA = rgb(0xa8947b), CUBO = rgb(0x74777e), SECA = rgb(0xa89a68), TELA = rgb(0x26292c), FERRO = rgb(0x3b3d40), LATAO = rgb(0x40372e), VIDRO = rgb(0x2b3238), VERDE = rgb(0x24402f), TIJOLO = rgb(0xa8583c), POSTE = rgb(0x5a4038), UP = [0, 1, 0];
const uv = (u, v, k = 0, sd = .4) => ({ aF: [u, v, 0, k], aB: [0, 0, 0, sd] }), E14 = uv(0, 0, 14);
// quem está dentro do terreiro ou em frente ao quartel: aqui não se põem placas, caixotes nem candeeiros de rua
const LARGO = [[-251, 251], [-240, 246], [-231, 256], [-195, 277], [-184, 280], [-190, 294], [-203, 309], [-221.5, 290], [-238, 294]];

export function preparaQuartel(T) {
  const tem = (q, x, z) => { for (let i = 1; i < q.length; i += 2) if (Math.abs(q[i] - x * 10) < 2 && Math.abs(q[i + 1] - z * 10) < 2) return 1; };
  T.walls = T.walls.filter(q => !((q[0] === 1 && (tem(q, -223.9, 277) || tem(q, -241.4, 253.2))) || (q[0] === 0 && tem(q, -257.9, 256.9)))); // refeitos aqui em baixo
}

// ---------- o quartel: oito vãos, parede inclinada em baixo com os arcos rasgados, telhado escondido atrás da platibanda
// CASA: o vão que se compra na Mobilária e onde se entra (quartel_casa.js); PORTA: os lados da porta, a contar do meio do arco
export const CASA = 3, PORTA = [-.32, .68];
const N = 8, F0 = .5, D0 = 1.05, HB = 4.35;
function quartel() {
  const b = w.B[225], f = b.F[0], L = f.L, g = f.g(BT), T = b.eave + .42, dz = L / N, n = 12, ys = 2.25, r = 1.2, q = [f.gy(1, 2), f.gy(L - 1, 2)], G = u => lerp(q[0], q[1], u / L), NN = [f.nx, 0, f.nz], P = (u, y, d) => [f.x(u, d), y, f.z(u, d)], quad = (a, b2, c, d, N2 = NN, col = CAL) => g.quad(...[a, b2, c, d].map(p => P(...p)), col, ...[a, b2, c, d].map(p => uv(p[0] + p[2], Math.max(1, p[1] - q[0] + 1))), N2);
  for (let i = 0; i < N; i++) {
    const a = i * dz, c = a + dz, m = (a + c) / 2, y = G(m), fim = i === N - 1, F = F0 + (fim ? .32 : 0), dd = h => F + (fim ? 0 : D0 * clamp(1 - h / HB, 0, 1.3)), V = (u, h) => [u, y + h, dd(h)], nb = fim ? NN : [f.nx * .97, .23, f.nz * .97], arc = k => { const t = Math.PI * (1 - k / n); return [m + Math.cos(t) * r, ys + Math.sin(t) * r]; };
    // pé da parede, dos dois lados e por cima do arco
    quad(V(a, -1), V(m - r, -1), V(m - r, HB), V(a, HB), nb); quad(V(m + r, -1), V(c, -1), V(c, HB), V(m + r, HB), nb);
    for (let k = 0; k < n; k++) { const [u0, h0] = arc(k), [u1, h1] = arc(k + 1); quad(V(u0, h0), V(u1, h1), V(u1, HB), V(u0, HB), nb); const t = Math.PI * (1 - (k + .5) / n); quad([u0, y + h0, 0], [u1, y + h1, 0], V(u1, h1), V(u0, h0), [-f.dx * Math.cos(t), -Math.sin(t), -f.dz * Math.cos(t)]); }
    for (const [u, s] of [[m - r, 1], [m + r, -1]]) quad([u, y - 1, dd(-1)], [u, y - 1, 0], [u, y + ys, 0], [u, y + ys, dd(ys)], [f.dx * s, 0, f.dz * s]);
    // parede de cima até à platibanda
    quad([a, y + HB, F], [c, y + HB, F], [c, T, F], [a, T, F]);
    // porta de vidro escura no fundo do arco e caixas dos contadores
    const du = i === 0 ? .1 : fim ? .12 : .18, W = .5, casa = i === CASA, muro = (u0, u1) => w.addEdge(f.x(u0, -.05), f.z(u0, -.05), f.x(u1, -.05), f.z(u1, -.05), y + 7, .05);
    if (casa) { // fundo do arco com o vão da porta aberto; a folha e o quarto estão em quartel_casa.js
      const a0 = m + PORTA[0], a1 = m + PORTA[1]; for (const [u0, u1, y0, y1] of [[m - r, a0, -1, ys + r], [a1, m + r, -1, ys + r], [a0, a1, 2.42, ys + r], [a0, a1, -1, .18]]) quad([u0, y + y0, 0], [u1, y + y0, 0], [u1, y + y1, 0], [u0, y + y1, 0]);
      for (const [u, s] of [[a0, 1], [a1, -1]]) f.box(DT, Math.min(u, u + s * .06), Math.max(u, u + s * .06), y, y + 2.42, -.26, .07, LATAO); f.box(DT, a0, a1, y + 2.2, y + 2.42, -.26, .07, LATAO); f.box(DT, a0, a1, y - .2, y + .195, -.26, .09, CUBO, 'ft'); muro(m - r - .2, a0 - .03); muro(a1 + .03, m + r + .2);
    } else {
      quad([m - r, y - 1, 0], [m + r, y - 1, 0], [m + r, y + ys + r, 0], [m - r, y + ys + r, 0]); muro(m - r - .2, m + r + .2);
      f.box(DT, m + du - W - .07, m + du + W + .07, y, y + 2.42, 0, .07, LATAO); f.plain(DT, m + du - W, m + du + W, y + .12, y + 2.02, .085, i === 0 ? rgb(0xc9b98c) : VIDRO); f.box(DT, m + du - W, m + du + W, y + 2.08, y + 2.34, .07, .1, LATAO.map(v => v * .8)); f.box(DT, m + du + W - .12, m + du + W - .08, y + .95, y + 1.2, .08, .13, FERRO);
    }
    f.plain(DT, m + .86, m + 1.04, y + 1.1, y + 1.5, .02, rgb(0xd9d8d3));
    // soleira e calçada até à parede
    f.box(BT, m - r, m + r, y - .5, y + .05, 0, dd(0) + .1, CUBO, 'ft');
    // janela pequena em cima
    const jw = fim ? .68 : .44, jh = fim ? 1.02 : .92, jy = y + 5.1, o = fim ? -.05 : .1; if (i) { f.box(DT, m + o - jw - .07, m + o + jw + .07, jy - .06, jy + jh + .06, F, F + .05, rgb(0xeceae4)); for (const s of [-1, 1]) f.plain(DT, m + o + (s < 0 ? -jw : .035), m + o + (s < 0 ? -.035 : jw), jy, jy + jh, F + .06, s < 0 ? rgb(0x4d555b) : rgb(0x5d6468)); }
    // algeroz: cano escuro que sai da platibanda e desce um palmo
    if (i) { f.box(DT, a - .035, a + .035, T - .5, T - .43, F0, F0 + .52, FERRO); f.box(DT, a - .035, a + .035, T - 1.25, T - .43, F0 + .45, F0 + .52, FERRO); }
    // remates caiados em cima da platibanda
    for (const [z, h] of [[.42, .3], [.3, .42]]) f.box(BT, a + dz * .18 - z * 1.8, a + dz * .18 + z * 1.8, T - .1, T + h, -.35, F0 - .06, CAL);
    for (const [u0, u1] of [[a, m - r], [m + r, c]]) w.addEdge(...[f.x(u0, dd(0)), f.z(u0, dd(0)), f.x(u1, dd(0)), f.z(u1, dd(0))], y + 4, .05); for (const u of [m - r, m + r]) w.addEdge(f.x(u, .1), f.z(u, .1), f.x(u, dd(0)), f.z(u, dd(0)), y + 4, .05);
  }
  // cornija fina, tampo da platibanda e topos
  f.box(BT, 0, L - dz, T - .16, T - .06, F0, F0 + .07, CAL); f.box(BT, L - dz, L, T - .16, T - .06, F0 + .32, F0 + .39, CAL); quad([0, T, F0], [L, T, F0], [L, T, -.4], [0, T, -.4], UP); quad([0, T - 1, -.4], [L, T - 1, -.4], [L, T, -.4], [0, T, -.4], [-f.nx, 0, -f.nz]);
  for (const [u, s, F] of [[0, -1, F0], [L, 1, F0 + .32], [L - dz, -1, F0 + .32]]) { const y = G(u) - 1, base = u ? F : F + D0 * 1.2; quad([u, y, u && s < 0 ? F0 - .1 : -.4], [u, y, base], [u, y + HB + 1, F], [u, y + HB + 1, u && s < 0 ? F0 - .1 : -.4], [f.dx * s, 0, f.dz * s]); quad([u, y + HB + 1, u && s < 0 ? F0 - .1 : -.4], [u, y + HB + 1, F], [u, T, F], [u, T, u && s < 0 ? F0 - .1 : -.4], [f.dx * s, 0, f.dz * s]); }
  { const o = fac([f.x(L), f.z(L)], [f.x(L, -6.2), f.z(L, -6.2)]), y = G(L); for (const s of [1, -1]) { const V = (u, h, d) => [o.x(u, d), h, o.z(u, d)], d = s > 0 ? .12 : -.18; g.quad(V(0, y - 1, d), V(o.L, y - 1, d), V(o.L, T + 1.5, d), V(0, T, d), CAL, uv(0, 1), uv(6, 1), uv(6, 10), uv(0, 9), [o.nx * s, 0, o.nz * s]); } g.quad([o.x(0, .12), T, o.z(0, .12)], [o.x(o.L, .12), T + 1.5, o.z(o.L, .12)], [o.x(o.L, -.18), T + 1.5, o.z(o.L, -.18)], [o.x(0, -.18), T, o.z(0, -.18)], CAL, E14, E14, E14, E14, UP); } // topo caiado, mais alto do que o telhado
  // chaminé com respiradouros, antena e parabólicas
  { const u = dz * 4.75, y = T; f.box(BT, u - .55, u + .55, y - .3, y + 1.15, -1.1, -.2, CAL); f.box(BT, u - .66, u + .66, y + 1.15, y + 1.3, -1.2, -.1, CAL); for (const s of [-.28, .28]) f.plain(DT, u + s - .12, u + s + .12, y + .55, y + .95, -.19, TELA); }
  { const p = P(dz * 6.35, T, -.6); pole(p[0], p[1] - .2, p[2], 2.6, .025, FERRO); for (const h of [1.7, 2.1, 2.5]) beam(FT, P(dz * 6.35 - .4, T + h, -.6), P(dz * 6.35 + .4, T + h, -.6), .012, FERRO); }
  for (const [u, h] of [[dz * 7.12, T - .75], [dz * .72, T + .25]]) { const p = P(u, h, F0 + .34); f.box(DT, u - .02, u + .02, h - .3, h, F0, F0 + .3, FERRO); DT.at(p[0], p[2]).lathe(p[0], p[1] - .04, p[2], [[.02, 0], [.3, .07], [.36, .13], [.3, .1], [.02, .04]], 12, rgb(0xc9c8c4), pb); }
  // vão da ponta de cima: varanda fechada por muro, com a porta da casa, e o muro que desce ao longo da rua
  { const y = G(dz * .5), u0 = dz * .12, u1 = dz * .92, d = F0 + 1.15, h = 4.75; quad([u0, y + 3.72, d], [u1, y + 3.72, d], [u1, y + h, d], [u0, y + h, d]); quad([u0, y + h, d], [u1, y + h, d], [u1, y + h, d - .2], [u0, y + h, d - .2], UP); quad([u0, y + 3.72, d], [u1, y + 3.72, d], [u1, y + 3.3, F0 + .2], [u0, y + 3.3, F0 + .2], [f.nx * .6, -.8, f.nz * .6]); for (const [u, s] of [[u0, -1], [u1, 1]]) quad([u, y + 3.3, F0 + .1], [u, y + 3.72, d], [u, y + h, d], [u, y + h, F0], [f.dx * s, 0, f.dz * s]);
    f.box(DT, dz * .5 - .5, dz * .5 + .5, y + 4.2, y + 6.1, F0, F0 + .05, rgb(0xe6e2d6)); f.plain(DT, dz * .5 - .42, dz * .5 + .42, y + 4.2, y + 6.02, F0 + .06, rgb(0xb8aa84)); for (let k = 0; k < 4; k++) { const p = P(u0 + .5 + k * .3, y + h, d - .1); FT.at(p[0], p[2]).box(p[0], p[1], p[2], .13, .2, .13, [rgb(0xd9a21b), rgb(0xb8573a), rgb(0x7d8f3a), rgb(0xe0c890)][k], pb); }
    const A = [0, y - 1, F0 + D0 * 1.2], q0 = [-3.8, y - 1, F0 + .6], hA = y + 3.9, hB = y + 1.1; quad([q0[0], q0[1], q0[2]], A, [0, hA, F0 + .15], [q0[0], hB, q0[2] - .15], [f.nx * .95, .2, f.nz * .95]); quad([q0[0], hB, q0[2] - .15], [0, hA, F0 + .15], [0, hA, F0 - .25], [q0[0], hB, q0[2] - .5], UP); quad([0, y - 1, F0 - .25], [q0[0], y - 1, q0[2] - .5], [q0[0], hB, q0[2] - .5], [0, hA, F0 - .25], [-f.nx, 0, -f.nz]); quad([q0[0], y - 1, q0[2] - .5], q0, [q0[0], hB, q0[2] - .15], [q0[0], hB, q0[2] - .5], [-f.dx, 0, -f.dz]); w.addEdge(f.x(-3.8, F0 + .35), f.z(-3.8, F0 + .35), f.x(0, F0 + .7), f.z(0, F0 + .7), y + 3, .3); }
  // pilaretes de ferro ao longo da frente
  for (let u = -3.2; u < L + 1; u += 2.32) { const d = F0 + D0 + 1.05, x = f.x(u, d), z = f.z(u, d), y = H(x, z); pole(x, y - .1, z, .98, .05, FERRO, DT, 6); w.addEdge(x - .05, z, x + .05, z, y + .85, .05); }
  w.casaQuartel = { f, m: dz * (CASA + .5), y: G(dz * (CASA + .5)) };
  return { f, L, T, G };
}

// ---------- topo do quartel: degraus da parede, anexo com porta verde, pano de pedra e casa da escada
function topo({ f, L, T, G }) {
  const y = G(L), par = (p, q, a, b, th, col = CAL, k = 0) => { const s = fac(p, q), g = s.g(BT), y0 = Math.min(H(...p), H(...q)) - 1, V = (u, h, d) => [s.x(u, d), h, s.z(u, d)], M = (A, B, C, D, n, o = 0) => g.quad(V(...A), V(...B), V(...C), V(...D), col, uv(A[0] + o, A[1] - y0, k), uv(B[0] + o, B[1] - y0, k), uv(C[0] + o, C[1] - y0, k), uv(D[0] + o, D[1] - y0, k), n), l = s.L; M([0, y0, 0], [l, y0, 0], [l, b, 0], [0, a, 0], [s.nx, 0, s.nz]); M([l, y0, -th], [0, y0, -th], [0, a, -th], [l, b, -th], [-s.nx, 0, -s.nz]); M([0, a, 0], [l, b, 0], [l, b, -th], [0, a, -th], UP, 3); M([0, y0, -th], [0, y0, 0], [0, a, 0], [0, a, -th], [-s.dx, 0, -s.dz]); M([l, y0, 0], [l, y0, -th], [l, b, -th], [l, b, 0], [s.dx, 0, s.dz]); w.addEdge(...p, ...q, Math.max(a, b), .1); return s; };
  const U = (u, d) => [f.x(u, d), f.z(u, d)];
  par(U(L, F0 + .3), U(L + 1.5, F0 + .3), y + 4.9, y + 4.85, 3.2);                                                          // degrau alto
  const an = par(U(L + 1.5, F0 + .3), U(L + 4, F0 + .1), y + 2.55, y + 2.5, .4); an.cut(DT, 'door1', an.L - 1.15, an.L - .4, y + .02, y + 1.95, .02, VERDE); par(U(L + 4, F0 + .1), [-190.5, 280.8], y + 2.5, y + 2.6, .4); par([-190.5, 280.8], [-188.7, 278.9], y + 2.6, y + 2.7, .4); // anexo, a curvar para a escada
  f.box(DT, L + .35, L + .8, y + .85, y + 1.12, F0 + .3, F0 + .33, rgb(0xb7925e)); { const p = U(L + 1.9, F0 + 1), t = H(...p); f.box(DT, L + 1.55, L + 2.25, t, t + 2.15, F0 + .95, F0 + 1.07, rgb(0x24272b)); f.box(DT, L + 1.63, L + 1.95, t + 1.72, t + 1.78, F0 + 1.07, F0 + 1.075, rgb(0xe8e8e4)); for (let k = 0; k < 4; k++) f.box(FT, L + 1.63, L + 1.9 + (k % 2) * .12, t + 1.5 - k * .22, t + 1.53 - k * .22, F0 + 1.07, F0 + 1.075, rgb(0xcfcfca)); w.addEdge(...U(L + 1.55, F0 + 1), ...U(L + 2.25, F0 + 1), t + 2.1, .08); } // totem dos monumentos
  // pano de pedra, mais alto do que o quartel
  const A = [-188.9, 278.6], B = [-181.9, 271.2], C = [-184.2, 266], D = [-192.6, 274], yp = y + 9.9, y0 = y - 1.5, pd = (p, q, a, b) => { const s = fac(p, q), g = s.g(BT), l = s.L; g.quad([s.x(0), y0, s.z(0)], [s.x(l), y0, s.z(l)], [s.x(l), b, s.z(l)], [s.x(0), a, s.z(0)], PEDRA, uv(0, 0, 6), uv(l, 0, 6), uv(l, b - y0, 6), uv(0, a - y0, 6), [s.nx, 0, s.nz]); w.addEdge(...p, ...q, Math.min(a, b), .1); return s; };
  const s = pd(A, B, yp, yp - .5); pd(B, C, yp - .5, yp - 1.6); pd(C, D, yp - 1.6, yp - .7); pd(D, A, yp - .7, yp); s.g(BT).quad([A[0], yp, A[1]], [B[0], yp - .5, B[1]], [C[0], yp - 1.6, C[1]], [D[0], yp - .7, D[1]], PEDRA, uv(0, 0, 6), uv(9, 0, 6), uv(9, 6, 6), uv(0, 6, 6), UP);
  { const g = s.g(BT), l = s.L, R = [[0, 3.7], [.9, 3.75], [.95, 5.3], [2.4, 5.55], [4, 6.2], [6.5, 6.7], [8.3, 7.7], [l, 8]]; for (let i = 0; i + 1 < R.length; i++) { const [a, h] = R[i], [b, k] = R[i + 1]; g.quad([s.x(a, .07), y - 1, s.z(a, .07)], [s.x(b, .07), y - 1, s.z(b, .07)], [s.x(b, .07), y + k, s.z(b, .07)], [s.x(a, .07), y + h, s.z(a, .07)], CAL, uv(a, 1), uv(b, 1), uv(b, k + 2), uv(a, h + 2), [s.nx, 0, s.nz]); g.quad([s.x(a, .07), y + h, s.z(a, .07)], [s.x(b, .07), y + k, s.z(b, .07)], [s.x(b), y + k, s.z(b)], [s.x(a), y + h, s.z(a)], CAL, E14, E14, E14, E14, UP); } }
  // casa branca por cima, e a escada de tijolo com guarda caiada
  const Q = [[-179.9, 275.9], [-176.8, 271.8], [-178.7, 266.4], [-181.9, 270.9]], yc = y + 8.6; for (let i = 0; i < 4; i++) { const p = Q[(i + 1) % 4], q = Q[i], k = fac(q, p).nx * (p[0] + 179) + 0; const e = fac(p, q), o = e.nx * ((p[0] + q[0]) / 2 + 179.3) + e.nz * ((p[1] + q[1]) / 2 - 271.2) > 0 ? e : fac(q, p), g = o.g(BT); g.quad([o.x(0), y - 1, o.z(0)], [o.x(o.L), y - 1, o.z(o.L)], [o.x(o.L), yc, o.z(o.L)], [o.x(0), yc, o.z(0)], CAL, uv(0, 1), uv(o.L, 1), uv(o.L, 8.9), uv(0, 8.9), [o.nx, 0, o.nz]); o.box(BT, 0, o.L, yc - .12, yc, 0, .12, CAL, 'fb'); w.addEdge(...o.p, ...o.q, yc, .05); if (i === 0) { o.box(DT, 1.2, 1.32, yc - 1.4, yc - 1.32, 0, .8, FERRO); o.box(DT, 3.4, 3.52, yc - 1.4, yc - 1.32, 0, .8, FERRO); } }
  BT.at(-179.3, 271.2).quad(...Q.map(p => [p[0], yc, p[1]]), CAL, E14, E14, E14, E14, UP);
  const S0 = [-184.6, 280.3], S1 = [-181.2, 274.9], e = fac(S0, S1), lar = 1.6, nd = 13, base = H(...S0), alto = 2.5, lado = -1, Pq = (u, d) => [e.x(u, d * lado), e.z(u, d * lado)]; for (let i = 0; i < nd; i++) { const a = e.L * i / nd, h = base + alto * (i + 1) / nd, [x, z] = Pq((a + e.L) / 2, lar / 2); w.wbox(x, base - .6, z, e.L - a, h - base + .6, lar, e.rot, CAL, 0); { const t = Pq(a + e.L / nd / 2, lar / 2); BT.at(...t).box(t[0], h - .02, t[1], e.L / nd, .035, lar, TIJOLO, E14, e.rot); } const p = Pq(a - .015, lar / 2); BT.at(...p).box(p[0], h - .17, p[1], .03, .13, lar, CAL, E14, e.rot); }
  const gu = (d, x0) => { const p = Pq(x0, d), q = Pq(e.L, d); return lado * 1 < 0 ? par(p, q, base + 1 + alto * x0 / e.L, base + alto + 1.05, .2) : par(q, p, base + alto + 1.05, base + 1 + alto * x0 / e.L, .2); }; gu(-.02, .1); w.platform([Pq(0, 0), Pq(e.L, 0), Pq(e.L, lar), Pq(0, lar)], (x, z) => { const u = (x - S0[0]) * e.dx + (z - S0[1]) * e.dz, d = ((x - S0[0]) * e.nx + (z - S0[1]) * e.nz) * lado; return u > 0 && u < e.L + .5 && d > -.4 && d < lar + .1 ? base + alto * Math.min(1, (Math.floor(u / e.L * nd) + 1) / nd) : H(x, z) + .07; });
  { const [x, z] = Pq(e.L - .06, lar / 2), o = fac(Pq(e.L - .02, lar), Pq(e.L - .02, 0)); const v = o.nx * -e.dx + o.nz * -e.dz > 0 ? o : fac(Pq(e.L - .02, 0), Pq(e.L - .02, lar)); v.box(BT, -.1, lar + .1, base + alto - .1, base + alto + 2.7, -.25, 0, CAL); v.cut(DT, 'door1', lar / 2 - .42, lar / 2 + .42, base + alto, base + alto + 2, .02, VERDE); w.addEdge(...v.p, ...v.q, base + alto + 2.6, .1); }
}

// ---------- terreiro do meio-baluarte
const degrau = (p, q, h = .52, D = .85) => { // banco corrido encostado ao parapeito, do lado esquerdo de p→q
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, r = -Math.atan2(dz, dx), n = Math.max(1, Math.ceil(L / 3)), o = .35 + D / 2; for (let j = 0; j < n; j++) { const s = (j + .5) * L / n, x = p[0] + dx * s - dz * o, z = p[1] + dz * s + dx * o; w.wbox(x, H(x, z) - .8, z, L / n + .02, h + .8, D, r, BARRO, 0); }
  const d = .35 + D; w.addEdge(p[0] - dz * d, p[1] + dx * d, q[0] - dz * d, q[1] + dx * d, H((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) + h, .04);
};
function terreiro() {
  // muralha de fora, sem ameias e à altura do chão de dentro: do terreiro vê-se o campo
  const P = [[-244.9, 249.5], [-257.9, 256.9], [-242.9, 309.2], [-222.3, 289.2]], Y = [[53, 51.3], [51.3, 49.9], [49.9, 51.2]]; for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const a = P[i], b = P[i + 1], m = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; w.wallRun(...m(k / 6), ...m((k + 1) / 6), lerp(...Y[i], (k + .5) / 6), 1.3, PEDRA, 6, { lvl: 0 }); }
  chao([[-245, 250.4], [-256.8, 257.2], [-242.6, 307.6], [-222.8, 288.2], [-221, 279.2], [-223.8, 277.6], [-238.2, 291], [-248.4, 263], [-247.4, 259.4], [-244.4, 256.4], [-242.6, 254]], 17, SECA, .07);
  chao([[-220.9, 279.4], [-222.3, 289], [-216.8, 299.2], [-211, 308.8], [-205.4, 306.6]], 17, SECA, .2);
  // parapeitos com banco: do lado da Rua Nova, à volta do bico, e até ao canto do fundo
  const C = [-205, 307], V = [-221.2, 278.7], B = [-223.9, 277], S = [-234.4, 286.8]; taipa([[-211, 309.6, 1.6], [...C, 2.1], [...V, 2.15], [...B, 2.1], [...S, 1.75]]); degrau([-206, 305.2], [-220.4, 280.2], .95, .95); degrau([-225, 278.1], [-233.4, 285.8], .6, .8);
  nicho(-237.4, 287.8, .236, -.97); taipa([[-239.5, 285.2, 1.75], [-242.5, 278.6, 1.7]]); nicho(-243.9, 275.4, .941, -.338); taipa([[-245.1, 272.2, 1.75], [-246.1, 269.4, 1.7]]); taipa([[-246.7, 267.9, 1.7], [-248.3, 263.3, 1.8]]); degrau([-246.7, 267.6], [-247.9, 264], .5, .7); nicho(-246.9, 260.1, .87, .49, 3.5); taipa([[-244.9, 257, 1.8], [-243.9, 256, 1.7]]); taipa([[-243, 255.2, 1.7], [-241.2, 253.9, 1.65]]);
  // aberturas com gradeamento
  for (const [p, q] of [[[-246.1, 269.4], [-246.7, 267.9]], [[-243.9, 256], [-243, 255.2]]]) { const y = Math.min(H(...p), H(...q)); for (let k = 0; k <= 6; k++) pole(lerp(p[0], q[0], k / 6), y - .1, lerp(p[1], q[1], k / 6), 1.25, .014, FERRO, FT, 4); beam(DT, [p[0], y + 1.1, p[1]], [q[0], y + 1.1, q[1]], .02, FERRO); w.addEdge(...p, ...q, y + 1.3, .08); }
  // painel explicativo e poste alto com projetores
  { const x = -240.2, z = 281.4, y = H(x, z), r = 1.25; for (const s of [-.4, .4]) pole(x + Math.cos(r) * s, y, z - Math.sin(r) * s, .75, .03, POSTE); DT.at(x, z).box(x, y + .72, z, 1.05, .05, .62, rgb(0x6b4a42), pb, r); w.addEdge(x - .3, z - .3, x + .3, z + .3, y + .8, .2); }
  { const x = -229.2, z = 266.2, y = H(x, z); pole(x, y - .1, z, 8.4, .085, POSTE, DT, 8); for (const [h, a, t] of [[7.9, 2.3, .16], [7.2, 3.6, .3], [5.9, .5, .3]]) { const cx = x + Math.sin(a) * .42, cz = z + Math.cos(a) * .42; beam(DT, [x, y + h, z], [cx, y + h, cz], .03, POSTE); DT.at(cx, cz).box(cx, y + h - .12, cz, .5, t, .34, rgb(0x4a3a34), pb, a); } w.addEdge(x - .08, z, x + .08, z, y + 3, .08); 
    const bx = x - .75, bz = z - .55; DT.at(bx, bz).lathe(bx, y, bz, [[.24, 0], [.3, .75], [.33, .78], [.3, .84], [0, .86]], 10, rgb(0x33363a), pb); w.addEdge(bx - .2, bz, bx + .2, bz, y + .8, .2); (w.luzCafe ||= []).push([x, y, z, 15], [-215.5, H(-215.5, 272.5), 272.5, 12], [-238, H(-238, 268), 268, 11]); }
}
export function largoDoQuartel() {
  // calçada de cubo cinzento, de parede a parede
  chao([[-223.9, 277.8], [-238.4, 290.4], [-240, 285.4], [-244.2, 274], [-247.8, 263.2], [-246.8, 259.8], [-244.2, 256.6], [-241.2, 254.2], [-236.4, 252.3], [-229.3, 259.6], [-195.3, 279.7], [-191, 282.2], [-188.4, 286.4], [-190.2, 292.4], [-196.4, 288.8], [-204.6, 303.8], [-205.4, 306.2], [-221, 279.2]], 1, CUBO, .1);
  const q = quartel(); topo(q); torre(-231.5, 249.3, 5.5, w.T0(-231, 253) + 12.4, -.533, 1); terreiro(); w.livres = [...(w.livres || []), LARGO];
  // carros estacionados: de frente para o quartel e encostados ao parapeito
  const f = q.f, a = Math.atan2(-f.nx, -f.nz); for (const [u, p] of [[21.4, .75], [25.6, .85], [29.4, .7], [33.6, .8], [37.6, .5]]) w.vagas.push([f.x(u, 5), f.z(u, 5), a + (u % 2 - .6) * .12, p]);
  const l = Math.hypot(16.2, 28.3), ex = 16.2 / l, ez = 28.3 / l; for (const [s, p] of [[11, .8], [14, .85], [17, .7]]) w.vagas.push([-221.2 + ex * s + ez * 4.1, 278.7 + ez * s - ex * 4.1, Math.atan2(-ez, ex) + .1, p]);
}
// os candeeiros de rua e o que mais a rua lá pôs saem do largo
export const acabaQuartel = () => { w.lamps = w.lamps.filter(l => l[4] === 2 || !w.inPoly(l[0], l[2], LARGO)); };
