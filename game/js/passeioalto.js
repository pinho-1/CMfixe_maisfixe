// Rua Doutor Tello da Gama: o passeio do lado nascente vai num murete caiado com capa de granito, mais alto do que a rua, e acaba em degraus com corrimões verdes.
// O sinal de lomba avisa quem sobe; a lomba é a da passadeira, no cimo.
import { rgb, lerp, clamp } from './util.js';
import { w, BT, DT, pb, beam, pole } from './places.js';
import { Fac } from './houses.js';
import { trava } from './entrar.js';
import { manta } from './cultura.js';

// cada troço: lancil de sul para norte, linha das casas, altura do passeio acima do passeio normal ao longo da rua [m, altura], e degraus no princípio e no fim [de, até]
const TROCOS = [
  { p: [78.5, -401], q: [85.05, -479], L: [[81.6, -401], [83.5, -421.1], [84.2, -430.15], [85.4, -446], [86.8, -454.95], [87.95, -465.85], [89.1, -479]], h: [[0, 0], [1.2, .5], [8, .62], [38, .52], [62, .34], [79, 0]], deg: [[0, 1.2]] },
  { p: [86.8, -488], q: [92.45, -556.3], L: [[89.3, -488], [90.2, -500], [92, -520.6], [92.9, -534.6], [93.9, -545], [94.95, -556.3]], h: [[0, 0], [9, .3], [30, .52], [52, .7], [67.5, .56], [68.55, 0]], deg: [[67.5, 68.55]] }];
const N = 3, LOMBA = { a: [89.6, -551.8], b: [90.05, -556.8], alt: .085, lado: 4 };
const uD = (t, x, z) => { const dx = t.q[0] - t.p[0], dz = t.q[1] - t.p[1], L = Math.hypot(dx, dz); return ((x - t.p[0]) * dx + (z - t.p[1]) * dz) / L; };
const alto = (t, u) => {
  for (const [a, b] of t.deg) if (u >= a && u <= b) { const sobe = a < 5, k = (u - a) / (b - a), y = Math.floor((sobe ? k : 1 - k) * N) + 1, m = t.h.find(e => Math.abs(e[0] - (sobe ? b : a)) < .01)[1]; return m * Math.min(1, y / N); }
  let i = 0; while (i < t.h.length - 2 && u > t.h[i + 1][0]) i++; const [a, b] = [t.h[i], t.h[i + 1]]; return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]), 0, 1));
};
// linha das casas: ponto à distância u do princípio
const casas = (t, u) => { const F = t.L; for (let i = 0; i + 1 < F.length; i++) { const a = uD(t, ...F[i]), b = uD(t, ...F[i + 1]); if (u <= b || i === F.length - 2) { const k = clamp((u - a) / (b - a), 0, 1); return [lerp(F[i][0], F[i + 1][0], k), lerp(F[i][1], F[i + 1][1], k)]; } } };
const beira = (t, u) => { const k = u / uD(t, ...t.q); return [lerp(t.p[0], t.q[0], k), lerp(t.p[1], t.q[1], k)]; };
const ondula = v => { const L = 5, r = 1.1; return v < 0 || v > L ? 0 : clamp(Math.min(v, L - v) / r, 0, 1); };

// antes das casas: as portas ficam à altura do passeio alto
export function relevoAltos(w) {
  const zona = (P, fn) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]), i0 = Math.floor(Math.min(...X) - w.x0), j0 = Math.floor(Math.min(...Z) - w.z0), n = Math.floor(Math.max(...X) - w.x0) - i0 + 2, m = Math.floor(Math.max(...Z) - w.z0) - j0 + 2, A = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = w.x0 + i0 + i + .5, z = w.z0 + j0 + j + .5; A.push(w.H(x, z) - w.T0(x, z)); }
    w.platform(P, (x, z) => w.inPoly(x, z, P) ? fn(x, z) : w.T0(x, z) + (A[(Math.floor(x - w.x0) - i0) * m + Math.floor(z - w.z0) - j0] ?? .07)); };
  for (const t of TROCOS) { const L = uD(t, ...t.q), n = Math.ceil(L / 9); for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n, dentro = u => { const [x, z] = casas(t, u), [bx, bz] = beira(t, u), l = Math.hypot(x - bx, z - bz); return [x + (x - bx) / l * .5, z + (z - bz) / l * .5]; }; zona([beira(t, a), beira(t, b), dentro(b), dentro(a)], (x, z) => w.T0(x, z) + .19 + alto(t, uD(t, x, z))); } }
  { const { a, b, alt, lado } = LOMBA, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, v = (x, z) => ((x - a[0]) * dx + (z - a[1]) * dz) / L; const P = [[a, -1], [b, -1], [b, 1], [a, 1]].map(([p, s]) => [p[0] + nx * lado * s, p[1] + nz * lado * s]); zona(P, (x, z) => w.T0(x, z) + .07 + alt * ondula(v(x, z))); LOMBA.P = P; LOMBA.v = v; LOMBA.n = [nx, nz]; LOMBA.d = [dx / L, dz / L]; }
}

export function passeiosAltos() {
  const CAL = rgb(0xe9e6de), GRAN = rgb(0xa8a194), CALC = rgb(0xcdbf9f), VERDE = rgb(0x1f5a3d), e = { aF: [0, 0, 0, 14], aB: [0, 0, 0, .5] };
  for (const t of TROCOS) {
    const L = uD(t, ...t.q), T = u => w.T0(...beira(t, u)), topo = u => T(u) + .19 + alto(t, u), f = new Fac(w, t.q, t.p), deg = u => t.deg.some(([a, b]) => u > a - .01 && u < b + .01), m = [t.deg[0][0] ? 0 : t.deg[0][1], t.deg[0][0] || L];
    // calçada, em tiras de dois metros entre o murete e as casas
    for (let u = m[0]; u < m[1] - .01;) { const v = Math.min(u + 2, m[1]); manta([beira(t, u), beira(t, v), casas(t, v), casas(t, u)], (x, z) => w.T0(x, z) + .19 + alto(t, clamp(uD(t, x, z), m[0], m[1])), 3, CALC, 1); u = v; }
    // murete e capa; o referencial f corre de norte para sul, com a rua à frente
    const n = Math.round((m[1] - m[0]) / 1.55); for (let i = 0; i < n; i++) {
      const u = lerp(m[0], m[1], i / n), v = lerp(m[0], m[1], (i + 1) / n), a = L - v, b = L - u, ya = topo(v), yb = topo(u), g = BT.at(...beira(t, u)), P = (s, y, d) => [f.x(s, d), y, f.z(s, d)], q = (A, B, C, D, N, c) => g.quad(A, B, C, D, c, e, e, e, e, N), c = GRAN.map(k => k * (.94 + (i * 7 % 5) * .025)), j = .006;
      f.wall(a, b, T(v) - .4, T(u) - .4, ya - .1, yb - .1, .06, CAL, 0, { gy: Math.min(ya, yb) });
      q(P(a + j, ya + .03, .1), P(b - j, yb + .03, .1), P(b - j, yb + .03, -.3), P(a + j, ya + .03, -.3), [0, 1, 0], c); q(P(a + j, ya - .1, .1), P(b - j, yb - .1, .1), P(b - j, yb + .03, .1), P(a + j, ya + .03, .1), [f.nx, 0, f.nz], c); q(P(b, yb - .1, -.3), P(a, ya - .1, -.3), P(a, ya + .03, -.3), P(b, yb + .03, -.3), [-f.nx, 0, -f.nz], c);
      const s = Math.min(alto(t, u), alto(t, v)); if (s > .28) trava(beira(t, u), beira(t, v), Math.min(ya, yb) - .02, .06);
    }
    for (const u of m) if (alto(t, u) > .3) { const s = u === m[0] ? 1 : -1, y = topo(u), a = L - u; f.box(BT, a - .02, a + .02, T(u) - .3, y + .03, -.3, .1, GRAN, 'fltr'); }
    // degraus, ao alto da rua, com os dois corrimões verdes
    for (const [a, b] of t.deg) { const sobe = a < 5, U = k => sobe ? lerp(a, b, k / N) : lerp(b, a, k / N); for (let k = 0; k < N; k++) { const u = U(k), v = U(k + 1), h = alto(t, (u + v) / 2), p = beira(t, u), q = beira(t, v), r = casas(t, v), s = casas(t, u), y = w.T0(...beira(t, (u + v) / 2)) + .19 + h, F = sobe ? new Fac(w, s, p) : new Fac(w, p, s), D = Math.hypot(q[0] - p[0], q[1] - p[1]) + .02;
        const G = (F.x(0, 1) - p[0]) * (q[0] - p[0]) + (F.z(0, 1) - p[1]) * (q[1] - p[1]) > 0 ? new Fac(w, F.q, F.p) : F; G.box(BT, 0, G.L, y - h - .5, y, -D, 0, GRAN, 'ftlr'); G.box(DT, 0, G.L, y - .012, y + .002, -.03, .004, GRAN.map(c => c * .8), 'ft'); }
      const base = beira(t, sobe ? a : b), cimo = beira(t, sobe ? b : a), cs = casas(t, (a + b) / 2), bm = beira(t, (a + b) / 2), l = Math.hypot(cs[0] - bm[0], cs[1] - bm[1]), nx = (cs[0] - bm[0]) / l, nz = (cs[1] - bm[1]) / l; for (const d of [.25, l - .3]) { const A = [base[0] + nx * d, base[1] + nz * d], B = [cimo[0] + nx * d, cimo[1] + nz * d], ya = w.T0(...A) + .2, yb = w.T0(...B) + .19 + alto(t, sobe ? b + .02 : a - .02); pole(A[0], ya, A[1], .92, .021, VERDE); pole(B[0], yb, B[1], .92, .021, VERDE); beam(DT, [A[0], ya + .91, A[1]], [B[0], yb + .91, B[1]], .021, VERDE); trava(A, B, yb + .85, .04); } }
  }
  // lomba da passadeira
  { const { P, v, n, d, a, alt } = LOMBA, Y = (x, z) => w.T0(x, z) + .078 + alt * ondula(v(x, z)), r = (s0, s1, v0, v1) => [[s0, v0], [s0, v1], [s1, v1], [s1, v0]].map(([s, q]) => [a[0] + n[0] * s + d[0] * q, a[1] + n[1] * s + d[1] * q]); let s0 = -4.2, s1 = 4.2; while (s0 < 0 && w.onPav(a[0] + n[0] * s0, a[1] + n[1] * s0)) s0 += .1; while (s1 > 0 && w.onPav(a[0] + n[0] * s1, a[1] + n[1] * s1)) s1 -= .1;
    for (const [q0, q1] of [[0, 1.1], [1.1, 3.9], [3.9, 5]]) manta(r(s0, s1, q0, q1), Y, 0, rgb(0x6f6f70), 1); for (let s = s0 + .25; s < s1 - .4; s += 1) manta(r(s, s + .5, 1.15, 3.85), (x, z) => Y(x, z) + .006, 27, rgb(0xf1efe8), 1); }
  // sinais: lomba, virado a quem sobe, e passadeira
  const VERM = rgb(0xd0312a), BR = rgb(0xf4f3ee), ACO = rgb(0x8f9699), PT = rgb(0x1c1d1f), placa = (x, z, a, h) => { const y = w.T0(x, z) + .07, s = Math.sin(a), k = Math.cos(a), g = DT.at(x, z), V = (u, q, o) => [x + u * k + o * s, y + h + q, z - u * s + o * k]; pole(x, y - .1, z, h + .7, .03, ACO); trava([x - .03, z], [x + .03, z], y + h, .05); return { g, V, s, k, t: (A, o, c, i = 1) => g.tri(...(i > 0 ? A : [A[1], A[0], A[2]]).map(([u, q]) => V(u, q, o)), c, pb, pb, pb, [s * i, 0, k * i]), q: (A, o, c, i = 1) => g.quad(...(i > 0 ? A : [A[1], A[0], A[3], A[2]]).map(([u, q]) => V(u, q, o)), c, pb, pb, pb, pb, [s * i, 0, k * i]) }; }, tri = m => [[-.42 * m, .24 - .24 * m], [.42 * m, .24 - .24 * m], [0, .24 + .49 * m]];
  { const p = placa(86.75, -492.5, -.083, 2.1); p.t(tri(1), .045, VERM); p.t(tri(1), .03, ACO, -1); p.t(tri(.72), .049, BR); const c = [-.2, -.14, -.07, 0, .07, .14, .2], y = [0, .035, .09, .11, .09, .035, 0]; for (let i = 0; i < 6; i++) p.q([[c[i], .1], [c[i + 1], .1], [c[i + 1], .14 + y[i + 1]], [c[i], .14 + y[i]]], .053, PT); }
  { const p = placa(91.6, -549.5, -.083, 2.15), Z = rgb(0x1f56a8); const R = m => [[-.3 * m, .3 - .3 * m], [.3 * m, .3 - .3 * m], [.3 * m, .3 + .3 * m], [-.3 * m, .3 + .3 * m]]; p.q(R(1), .045, Z); p.q(R(1), .03, ACO, -1); p.t([[-.23, .09], [.23, .09], [0, .5]], .049, BR); p.q([[-.02, .2], [.03, .2], [.03, .33], [-.02, .33]], .053, PT); p.q([[-.03, .345], [.03, .345], [.03, .4], [-.03, .4]], .053, PT); p.q([[-.07, .12], [-.03, .12], [.02, .22], [-.02, .22]], .053, PT); p.q([[.04, .12], [.08, .12], [.03, .22], [-.01, .22]], .053, PT); }
}
