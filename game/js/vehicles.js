import { THREE, Geo, rgb, clamp, lerp, damp, rnd, pick, TAU, wrap, hash } from './util.js';
import { U, ESPELHO, poeEspelho } from './mats.js';
import { corpoMota, frenteMota, rodaMota, vira, longe } from './mota.js';

const DARK = rgb(0x1b1c1e), GLASS = rgb(0x141b20), CHR = rgb(0xb9bdc0), WHT = [1, 1, 1], P1 = { aP: 1 }, P0 = { aP: 0 }, PV = { aP: -1 }, PI = { aP: -.25 }; // -0,25 é o interior; aP: 1 leva a cor do carro, 0 é baço, -1 é vidro ou cromado
// Carroçaria: secções ao longo do comprimento e uma cabine com vidros
function body(o) {
  const g = new Geo({ aP: 1 }), hw = o.w / 2, q = (a, b, c, d, col, e) => g.quad(a, b, c, d, col, e), S = o.sec.map(([z, yb, belt, top, wf]) => { const w = hw * (wf || 1); return [[w * .9, yb, z], [w, yb + .16, z], [w, belt, z], [w * .88, top, z]]; }), mir = p => [-p[0], p[1], p[2]];
  // chapa com arestas arredondadas: cada secção ganha pontos no ombro e nos cantos e as normais são contínuas
  { const Z = o.sec.map(([z, yb, belt, top, wf]) => { const w = hw * (wf || 1); return { z, P: [[w * .86, yb], [w * .965, yb + .05], [w, yb + .17], [w * 1.012, lerp(yb + .17, belt, .5)], [w * 1.0, belt - .015], [w * .965, lerp(belt, top, .55)], [w * .9, top - .012], [w * .8, top], [0, top + .018]] }; });
    { // chapa com curva contínua ao comprido: três secções entre cada duas
      const O = Z.splice(0), cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); for (let i = 0; i < O.length - 1; i++) { const a = O[Math.max(0, i - 1)], b = O[i], c = O[i + 1], d = O[Math.min(O.length - 1, i + 2)], m = c.z - b.z > .5 ? 5 : 3; for (let k = 0; k < m; k++) { const t = k / m, z = lerp(b.z, c.z, t); Z.push({ z, P: b.P.map((p, j) => p.map((v, e) => { const s1 = (c.P[j][e] - a.P[j][e]) / Math.max(.05, c.z - a.z), s2 = (d.P[j][e] - v) / Math.max(.05, d.z - b.z), h = c.z - b.z, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * h * s1 + (3 * t2 - 2 * t3) * c.P[j][e] + (t3 - t2) * h * s2; })) }); } } Z.push(O.at(-1)); }
    const enc = (q, dz, f) => ({ z: q.z + dz, P: q.P.map(([x, y], j) => [x * f, j === 0 ? y + .03 : j > 5 ? y - .035 : y]) }); Z.unshift(enc(Z[0], -.035, .93)); Z.push(enc(Z.at(-1), .035, .93)); let furo = [99, 99]; if (o.cab[0]) { furo = [o.cab[0][0] + .05, o.cab[0][1] - .05]; for (const z of furo) { const i = Z.findIndex(q => q.z > z), a = Z[i - 1], b = Z[i], t = (z - a.z) / (b.z - a.z); Z.splice(i, 0, { z, P: a.P.map((p, j) => p.map((v, k) => lerp(v, b.P[j][k], t))) }); } } // debaixo da cabine não há chapa: vê-se o interior
    const n = Z.length, m = Z[0].P.length, pt = (i, j, s) => { const q = Z[clamp(i, 0, n - 1)], [x, y] = q.P[clamp(j, 0, m - 1)]; return [x * s, y, q.z]; };
    const N = (i, j, s) => { const a = pt(i - 1, j, 1), b = pt(i + 1, j, 1), c = pt(i, j - 1, 1), d = j === m - 1 ? [-pt(i, j - 1, 1)[0], pt(i, j - 1, 1)[1], Z[i].z] : pt(i, j + 1, 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = -(Math.hypot(...q) || 1); if (i === 0 || i === n - 1) q[2] = q[2] * .5 - (i ? .6 : -.6) * -l * 1; return [q[0] / l * s, q[1] / l, q[2] / l]; };
    for (const s of [1, -1]) for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { if (j > 5 && Z[i].z >= furo[0] - 1e-6 && Z[i + 1].z <= furo[1] + 1e-6) continue; const saia = j < 2 && !o.plain, c = saia ? DARK : j < 2 ? [.72, .72, .72] : WHT, e = saia ? P0 : P1, v = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => g.vert(pt(a, b, s), N(a, b, s), c, e)); if (s > 0) { g.idx(v[0], v[2], v[1]); g.idx(v[0], v[3], v[2]); } else { g.idx(v[0], v[1], v[2]); g.idx(v[0], v[2], v[3]); } }
    for (const [i, d] of [[0, -1], [n - 1, 1]]) for (let j = 0; j < m - 1; j++) g.quad(pt(i, j, 1), pt(i, j, -1), pt(i, j + 1, -1), pt(i, j + 1, 1), j < 2 ? DARK : WHT, j < 2 ? P0 : P1, undefined, undefined, undefined, [0, 0, d]);
    for (const [a, b] of [[S[0], S.at(-1)]]) q(b[0], a[0], mir(a[0]), mir(b[0]), DARK, P0); }
  // parede da cabine com os vãos dos vidros: chapa à volta e borracha. Os vidros vão à parte (o.vid), por serem transparentes; o.pan guarda as medidas para os tiros
  o.vid = []; o.pan = []; const parede = (a, b, c, d, V, t0 = .1, t1 = .9) => {
    const L = (p, q, t) => p.map((v, i) => lerp(v, q[i], t)), N = Geo.nrm(a, b, c), P = (s, t, f = 0) => L(L(a, b, s), L(d, c, s), t).map((x, i) => x + N[i] * f), R = (s0, s1, y0, y1, f, col, e) => g.quad(P(s0, y0, f), P(s1, y0, f), P(s1, y1, f), P(s0, y1, f), col, e);
    R(0, 1, 0, t0, 0, WHT, P1); R(0, 1, t1, 1, 0, WHT, P1); let u = 0; for (const [, s0, s1] of V) { R(u, s0, t0, t1, 0, WHT, P1); u = s1; } R(u, 1, t0, t1, 0, WHT, P1); const O = P(0, 0), l = Math.hypot(...b.map((v, i) => v - a[i])), e1 = b.map((v, i) => (v - a[i]) / l), e2 = [N[1] * e1[2] - N[2] * e1[1], N[2] * e1[0] - N[0] * e1[2], N[0] * e1[1] - N[1] * e1[0]];
    for (const [k, s0, s1] of V) { const m = V.length > 1 || o.van ? .02 : .034, y0 = t0 * .4, y1 = 1 - y0; R(s0 - m, s1 + m, y0, t0, .012, DARK, P0); R(s0 - m, s1 + m, t1, y1, .012, DARK, P0); R(s0 - m, s0, t0, t1, .012, DARK, P0); R(s1, s1 + m, t0, t1, .012, DARK, P0); o.vid.push({ k, O, e1, e2, N, P: [P(s0, t0, .005), P(s1, t0, .005), P(s1, t1, .005), P(s0, t1, .005)] }); }
    o.pan.push({ a, b, c, d, N, O, e1, e2, V, t0, t1 });
  };
  for (const c of o.cab) { // [z0,z1 base; z0,z1 teto; y base; y teto]
    const [b0, b1, t0, t1, yb, yt, fr = .92, tr = .76] = c, B = [[hw * fr, yb, b0], [hw * fr, yb, b1], [-hw * fr, yb, b1], [-hw * fr, yb, b0]], T = [[hw * tr, yt, t0], [hw * tr, yt, t1], [-hw * tr, yt, t1], [-hw * tr, yt, t0]], rc = o.roof ? rgb(o.roof) : WHT, re = o.roof ? P0 : P1;
    // vidros: 0 para-brisas, 1 traseiro, 2 e 3 do lado +x (frente, trás), 4 e 5 do lado -x
    const VI = o.van ? [[[2, .03, .27]], [[0, .06, .94]], [[4, .73, .97]], [[1, .06, .94]]] : [[[2, .035, .465], [3, .535, .965]], [[0, .06, .94]], [[5, .035, .465], [4, .535, .965]], [[1, .06, .94]]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; parede(B[j], B[i], T[i], T[j], VI[i]); }
    { const cz = (t0 + t1) / 2, K = T.map(([x, y, z]) => [x * .84, y + .038, cz + (z - cz) * .9]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.quad(T[j], T[i], K[i], K[j], rc, re, re, re, re, [(T[i][0] + T[j][0]) * .5, .7, (T[i][2] + T[j][2]) * .5 - cz].map((v, _, a) => v / Math.hypot(...a))); } g.quad(K[0], K[1], K[2], K[3], rc, re, re, re, re, [0, 1, 0]); } if (o.roof) g.box(0, yt - .004, (t0 + t1) / 2, hw * tr * 2.02, .012, t1 - t0 + .03, rc, P0);
  }
  const zf = o.sec[o.sec.length - 1][0], zb = o.sec[0][0], y = o.ly || .62; for (const s of [-1, 1]) {
    g.box(s * hw * .66, y - .015, zf - .012, .4, .165, .085, DARK, P0); g.box(s * hw * .64, y, zf - .002, .29, .125, .085, [1.0, 1.0, .94], PV); g.box(s * hw * .64, y + .02, zf + .002, .1, .085, .085, rgb(0xf6f6ee), P0); g.box(s * hw * .85, y + .005, zf - .012, .06, .115, .085, rgb(0xb5641f), P0);
    g.box(s * hw * .72, y - .005, zb + .01, .33, .2, .1, DARK, P0); g.box(s * hw * .74, y + .07, zb + .004, .27, .105, .1, rgb(0x8e1414), P0); g.box(s * hw * .8, y + .015, zb + .004, .15, .045, .1, rgb(0xb5641f), P0); g.box(s * hw * .6, y + .015, zb + .004, .1, .045, .1, rgb(0xc9c9c4), P0);
    if ((o.my ?? 1) > 0) { g.box(s * (hw + .05), o.my || .92, (o.mz ?? .55), .1, .03, .04, DARK, P0); g.box(s * (hw + .11), (o.my || .92), o.mz ?? .55, .13, .115, .085, WHT, P1, 0, .85); g.box(s * (hw + .11), (o.my || .92) + .015, (o.mz ?? .55) - .043, .105, .085, .006, GLASS, PV); }
  }
  if (!o.open) { for (let i = 0; i < 4; i++) g.box(0, y - .005 + i * .034, zf + .034, hw * .8, .009, .012, rgb(0x55585c), P0); const c = o.cab[0], z0 = o.mz ?? .55, dl = o.van ? 1 : 1.12, yb = o.sec[1][1] + .19, yt = c[4] - .03, X = hw * 1.013, L = [z0 + .02, z0 - dl]; if (!o.van && o.w < 1.8) L.push(Math.max(z0 - dl - .82, c[0] + .3)); // juntas das portas e puxadores
    for (const s of [-1, 1]) { for (const z of L) g.box(s * X, yb, z, .008, yt - yb, .012, DARK, P0); g.box(s * X, yb, (L[0] + L.at(-1)) / 2, .008, .012, L[0] - L.at(-1), DARK, P0); for (const z of L.slice(1)) g.box(s * (X + .008), yt - .1, z + .13, .02, .026, .13, DARK, P0); } }
  if ((!o.open)) pormenores(g, o, hw, zf, zb, y);
  // matrículas: faixa azul à esquerda de quem lê e três grupos de letras
  for (const [Y, Z, s] of [[Math.max(.31, y - .16), zf + .045, 1], [y + .0, zb - .02, -1]]) { g.box(0, Y, Z, .52, .115, .04, rgb(0xf4f4f0), P0); g.box(s * -.236, Y + .004, Z + s * .021, .046, .107, .004, rgb(0x1c4fa8), P0); for (const k of [-1, 0, 1]) g.box(s * (k * .142 + .022), Y + .03, Z + s * .021, .1, .056, .004, DARK, P0); } g.box(0, y - .02, zf, hw * .82, .15, .072, DARK, P0); for (const [z, s] of [[zf, 1], [zb, -1]]) { const by = Math.max(.27, o.sec[0][1] - .02); g.box(0, by, z - s * .02, o.w * .93, .1, .15, DARK, P0, 0, .97, .8); g.box(0, by + .1, z - s * .02, o.w * .9, .06, .12, DARK, P0, 0, .97, .5); }
  for (const [x, z, r] of o.wh) for (const s of [-1, 1]) { const n = 16, X = s * (hw * 1.012 + .004), c = [X, r, z]; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, R = r * 1.2; g.tri(c, [X, Math.max(.16, r + Math.sin(a) * R), z + Math.cos(a) * R], [X, Math.max(.16, r + Math.sin(b) * R), z + Math.cos(b) * R], DARK, P0, P0, P0, [s, 0, 0]); const A = (q, r2, X2) => [X2, Math.max(.17, r + Math.sin(q) * r2), z + Math.cos(q) * r2], up = Math.sin((a + b) / 2) > -.35; if (up && !o.open) { const X2 = X + s * .028; g.quad(A(a, R * .985, X2), A(b, R * .985, X2), A(b, R * 1.1, X), A(a, R * 1.1, X), WHT, P1, P1, P1, P1, [s * .9, Math.sin(a) * .4, Math.cos(a) * .4]); g.quad(A(a, R * .985, X2), A(b, R * .985, X2), A(b, R * .985, X), A(a, R * .985, X), DARK, P0); } } }
  o.extra?.(g, hw); if (o.porta) interior(o, g); return g.build();
}
// faróis com refletor e lâmpada, grelha cromada, frisos, puxadores, escovas, antena, escape, juntas do capô e da mala
function pormenores(g, o, hw, zf, zb, y) {
  const N1 = [.62, .64, .66], tor = (cx, cy, cz, r, e, col, a, eixo = 'z', n = 16) => { for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU, P = (t, R, d) => eixo === 'z' ? [cx + Math.cos(t) * R, cy + Math.sin(t) * R, cz + d] : [cx + d, cy + Math.sin(t) * R, cz + Math.cos(t) * R]; const m = (p + q) / 2, c = Math.cos(m), s = Math.sin(m); g.quad(P(p, r, 0), P(q, r, 0), P(q, r - e, .006), P(p, r - e, .006), col, a, a, a, a, eixo === 'z' ? [c * .4, s * .4, .8] : [.8, s * .4, c * .4]); g.quad(P(p, r - e, .006), P(q, r - e, .006), P(q, r - e * 1.4, -.035), P(p, r - e * 1.4, -.035), col, a, a, a, a, eixo === 'z' ? [-c * .7, -s * .7, .6] : [.6, -s * .7, -c * .7]); } }, disco = (cx, cy, cz, r, col, a, n = 16) => { for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU; g.tri([cx, cy, cz], [cx + Math.cos(p) * r, cy + Math.sin(p) * r, cz + .004], [cx + Math.cos(q) * r, cy + Math.sin(q) * r, cz + .004], col, a, a, a, [0, 0, 1]); } };
  const top = z => { const S = o.sec; let i = 0; while (i < S.length - 2 && S[i + 1][0] < z) i++; const t = clamp((z - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1); return [0, 1, 2, 3].map(k => lerp(S[i][k + 0], S[i + 1][k + 0], t)); }, C = o.cab[0];
  for (const s of [-1, 1]) { const fx = s * hw * .64, z = zf + .046; for (const [dx, r] of [[-.068, .056], [.068, .056]]) { const y1 = y + .062; tor(fx + dx, y1, z, r, .008, N1, PV); disco(fx + dx, y1, z - .012, r * .84, [.80, .82, .84], PV); disco(fx + dx, y1, z + .001, r * .30, [1, .98, .9], P0, 10); }
    g.box(s * hw * .60, Math.max(.3, y - .26), zf + .062, .15, .07, .03, [.03, .03, .032], P0); disco(s * hw * .60, Math.max(.335, y - .225), zf + .082, .028, [.86, .87, .82], PV, 12);
    for (let i = 0; i < 5; i++) g.box(s * hw * .74, y + .074 + i * .02, zb - .048, .262, .004, .006, [.35, .05, .05], P0); g.box(s * hw * .74, y - .008, zb - .05, .285, .006, .008, N1, PV); g.box(s * hw * .74, y + .176, zb - .05, .285, .006, .008, N1, PV);
    const X = hw * 1.016, ya = lerp(o.sec[1][1] + .17, C[4], .44); g.box(s * X, ya, (C[0] + C[1]) / 2 + .1, .016, .034, (o.mz ?? .55) + 1.1 + (o.van ? 0 : .7), [.05, .05, .054], P0); g.box(s * (X + .007), ya + .013, (C[0] + C[1]) / 2 + .1, .008, .006, (o.mz ?? .55) + 1.1 + (o.van ? 0 : .7), N1, PV);
    const zp = (o.mz ?? .55) - (o.van ? 1 : 1.1) + .13, py = C[4] - .13; g.box(s * (X + .017), py + .026, zp, .014, .018, .125, N1, PV); g.box(s * (X + .004), py + .018, zp, .006, .044, .15, [.03, .03, .03], P0);
    { const zc = C[1] + .015, yc = C[4] + .02; g.box(s * hw * .36 - .1, yc, zc, .5, .012, .014, [.02, .02, .02], P0, s * .06); g.box(s * hw * .36 + .13, yc + .002, zc + .018, .022, .022, .03, [.03, .03, .03], P0); }
    g.box(s * hw * .99, Math.max(.16, o.sec[0][1] - .14), -(o.wh[0][1]) - .36, .02, .2, .02, DARK, P0); }
  const gy = y - .015; g.box(0, gy + .152, zf + .046, hw * .86, .012, .02, N1, PV); g.box(0, gy - .012, zf + .046, hw * .86, .010, .02, N1, PV); for (const s of [-1, 1]) g.box(s * hw * .43, gy, zf + .046, .010, .16, .02, N1, PV); for (let i = -8; i <= 8; i++) g.box(i * hw * .05, gy + .002, zf + .038, .005, .148, .012, [.12, .12, .125], P0); disco(0, gy + .076, zf + .062, .034, N1, PV); disco(0, gy + .076, zf + .066, .024, [.09, .11, .16], P0);
  const zc = C[1] + .10, z2 = zf - .10; for (const s of [-1, 1]) { const n = 6; for (let i = 0; i < n; i++) { const a = lerp(zc, z2, i / n), b = lerp(zc, z2, (i + 1) / n), ya = top(a)[3], yb = top(b)[3], xa = s * hw * lerp(.72, .60, i / n), xb = s * hw * lerp(.72, .60, (i + 1) / n), e = .017 - .012; g.quad([xa - .004, ya + e + .012, a], [xa + .004, ya + e + .012, a], [xb + .004, yb + e + .012, b], [xb - .004, yb + e + .012, b], [.05, .05, .05], P0, P0, P0, P0, [0, 1, 0]); } }
  g.box(0, C[4] - .004, C[1] + .06, hw * 1.36, .012, .07, [.03, .03, .032], P0); for (let i = -6; i <= 6; i++) g.box(i * hw * .1, C[4] + .009, C[1] + .06, .05, .004, .05, [.10, .10, .105], P0);
  g.box(hw * .5, C[5] + .02, C[3] - .12, .012, .30, .012, [.03, .03, .03], P0); g.box(hw * .5, C[5] + .012, C[3] - .12, .034, .022, .05, [.03, .03, .03], P0); g.box(-hw * .52, .20, zb - .06, .055, .05, .16, N1, PV); g.box(-hw * .52, .206, zb - .142, .04, .037, .004, [.01, .01, .01], P0);

}
const car = (L, w, roof, o = {}) => { const h = L / 2, hd = o.hood || .86, r = o.r || .31; return Object.assign({ w, sec: [[-h, .3, .62, hd - .04, .93], [-h + .18, .22, .7, hd + .02, 1], [-h * .55, .2, .72, hd + .03], [h * .4, .2, .72, hd + .02], [h - .3, .22, .66, hd - .14, .98], [h, .3, .56, hd - .26, .88]], cab: [[-h + (o.sed ? .75 : .12), h * .46, -h + (o.sed ? 1.25 : .42), h * .1, hd, roof]], wh: [[0, h * .6, r], [0, -h * .6, r]], mz: h * .34, my: hd + .06, ly: hd - .41 }, o); };
export const TYPES = {
  sardinha: { name: 'Sardinha 1.2', acc: 6.4, max: 32, mass: 1, r: .8, half: 1.15, hp: 100, seat: [.33, .37, 0], ...car(3.7, 1.62, 1.42), cols: [0xecebe6, 0xecebe6, 0xb6babc, 0x7d858a, 0x34404a, 0x6b2224, 0x3a5a78, 0x1f2124] },
  raposa: { name: 'Raposa Break', acc: 7, max: 37, mass: 1.15, r: .85, half: 1.4, hp: 110, seat: [.36, .38, -.1], ...car(4.3, 1.72, 1.42, { sed: 1 }), cols: [0x20262c, 0x9ba0a3, 0xeeede9, 0xeeede9, 0x24405e, 0x5a2424, 0x6b7074, 0x15171a] },
  falcao: { name: 'Falcão RS', acc: 12, max: 54, mass: 1.1, r: .86, half: 1.35, hp: 95, seat: [.36, .17, -.2], ...car(4.2, 1.82, 1.2, { sed: 1, hood: .76, r: .33, extra(g, hw) { g.box(0, .98, -1.98, hw * 1.8, .05, .32, WHT, P1); for (const s of [-1, 1]) { g.box(s * .6, .78, -1.98, .06, .22, .1, DARK, P0); g.box(s * .2, .775, .9, .22, .02, 2, rgb(0x16181a), P0); } } }), cols: [0xb98a24, 0x8f2620, 0x2b4d78, 0xd9d8d2] },
  guarda: { name: 'Patrulha da Guarda', acc: 9.4, max: 46, mass: 1.25, r: .86, half: 1.4, hp: 140, cop: 1, seat: [.36, .38, -.1], ...car(4.4, 1.76, 1.44, { sed: 1, extra(g, hw) { const G = rgb(0x1f6b3a); for (const s of [-1, 1]) g.box(s * (hw + .0127), .5, -.1, .003, .2, 3.1, G, P0); g.box(0, 1.45, -.35, 1.1, .1, .26, rgb(0x202428), P0); g.box(.32, 1.5, -.35, .4, .1, .24, rgb(0x2a62ff), P0); g.box(-.32, 1.5, -.35, .4, .1, .24, rgb(0x2a62ff), P0); g.box(0, .895, 1.2, 1.1, .01, .5, G, P0); } }), cols: [0xf4f4f0] },
  taxi: { name: 'Táxi', acc: 7.4, max: 39, mass: 1.15, r: .85, half: 1.4, hp: 120, taxi: 1, seat: [.36, .38, -.1], ...car(4.4, 1.74, 1.44, { sed: 1, roof: 0x4fae8a, extra(g) { g.box(0, 1.48, -.35, .5, .16, .16, rgb(0xfff0b0), P0); } }), cols: [0x15171a] },
  ceifeira: { name: 'Ceifeira 4x4', acc: 7.8, max: 36, mass: 1.6, r: .92, half: 1.6, hp: 160, seat: [.38, .72, .2], w: 1.86, sec: [[-2.45, .5, .8, .98, 1], [-.4, .42, .84, 1], [1, .42, .86, 1.06], [2.2, .45, .8, .98, .98], [2.4, .5, .72, .82, .92]], cab: [[-.45, 1.25, -.35, .75, 1.02, 1.8]], wh: [[0, 1.5, .39], [0, -1.5, .39]], ly: .64, my: 1.12, mz: .95, extra(g, hw) { g.box(0, 1.0, -1.45, hw * 1.6, .03, 1.85, rgb(0x33312c), P0); for (const s of [-1, 1]) g.box(s * hw * .9, .96, -1.45, .1, .3, 2, WHT, P1); g.box(0, .96, -2.4, hw * 1.8, .3, .08, WHT, P1); g.box(.2, 1.02, -1.5, 1, .4, .8, rgb(0x8a6a3c), P0); }, cols: [0xe4e2da, 0x5b6166, 0x4a5a3c, 0x2f3f52, 0x8c2f26] },
  carrinha: { name: 'Carrinha de Entregas', acc: 6.2, max: 33, mass: 1.7, r: .95, half: 1.55, hp: 150, van: 1, seat: [.4, .95, .95], w: 1.86, plain: 1, sec: [[-2.3, .35, .95, 1.05, .97], [1.3, .3, .95, 1.05], [2.1, .32, .8, .92, .97], [2.35, .36, .7, .78, .9]], cab: [[-2.28, 1.62, -2.22, .95, 1.05, 2.1, .96, .88]], wh: [[0, 1.45, .34], [0, -1.45, .34]], ly: .58, my: 1.25, mz: 1.3, extra(g, hw) { const B = rgb(0x7a3b1c); for (const s of [-1, 1]) { g.box(s * (hw * .925), 1.28, -1.2, .03, .5, 1.6, B, P0); g.box(s * (hw * .945), 1.4, -1.2, .02, .26, .3, rgb(0xf4e4c4), P0); } }, cols: [0xf2f0ea, 0xf2f0ea, 0xe6e4dd, 0x7f97a6] },
  trator: { name: 'Trator Azinho 50', acc: 4.2, max: 14, mass: 2.6, r: .95, half: 1.0, hp: 260, trator: 1, seat: [0, .95, -.55], w: 1.0, plain: 1, open: 1, sec: [[-1.1, .7, 1, 1.1, .8], [-.1, .6, 1.05, 1.15, .8], [.1, .6, 1.25, 1.4, .72], [1.5, .62, 1.2, 1.32, .66], [1.62, .66, 1.1, 1.2, .6]], cab: [], wh: [[0, 1.15, .42], [0, -.75, .76]], ly: 1.05, my: -3, extra(g) { for (const s of [-1, 1]) { g.box(s * .72, 1.4, -.75, .42, .07, 1.2, WHT, P1); g.box(s * .5, 1.1, -1.05, .06, 1.35, .06, DARK, P0); g.box(s * .5, 1.1, -.0, .06, 1.35, .06, DARK, P0); } g.box(0, 2.43, -.5, 1.3, .07, 1.35, WHT, P1); g.box(-.25, 1.35, .9, .08, .9, .08, DARK, P0); g.box(0, 1.08, -.62, .5, .1, .5, DARK, P0); g.box(0, 1.08, -.88, .5, .5, .08, DARK, P0); }, cols: [0x9c3a28, 0x3a648c, 0x4a6b3e] },
  zorra: { name: 'Zorra 50', acc: 7.5, max: 28, mass: .4, r: .42, half: .55, hp: 60, bike: 1, seat: [0, .845, -.29], w: .3, custom: corpoMota, wh: [[0, .62, .295], [0, -.62, .295]], cols: [0x8c1f1c, 0x24457a, 0xb07f1c, 0x1f4a36, 0x15171a, 0xd9d4c6] },
};
const wheelGeo2 = () => { // pneu com piso e ombro redondo, jante de raios com fundo, disco de travão e porcas
  const g = new Geo(), n = 36, P = (r, a, x) => [x, Math.sin(a) * r, Math.cos(a) * r], e = {}, B = .032, R = [[.93, .56], [.975, .50], [1, .40], [1, .0], [1, -.40], [.975, -.50], [.93, -.56]], qd = (a, b, c, d, k, N) => g.quad(a, b, c, d, k, e, e, e, e, N), J = [.60, .61, .63], J2 = [.40, .41, .43];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, c = (a + b) / 2, S = Math.sin(c), C = Math.cos(c); for (let j = 0; j < R.length - 1; j++) { const [r0, x0] = R[j], [r1, x1] = R[j + 1], m = (x0 + x1) / 2, t = j > 1 && j < 4 ? (i % 2 ? .050 : .026) : B; qd(P(r0, a, x0), P(r0, b, x0), P(r1, b, x1), P(r1, a, x1), [t, t, t * 1.04], [Math.abs(m) > .42 ? Math.sign(m) * .6 : 0, S * .8, C * .8]); }
    for (const s of [-1, 1]) { const N = [s, 0, 0], F = (r, q, x) => P(r, q, s * x); qd(F(.93, a, .56), F(.93, b, .56), F(.80, b, .60), F(.80, a, .60), [.040, .040, .042], N); qd(F(.80, a, .60), F(.80, b, .60), F(.69, b, .565), F(.69, a, .565), [.028, .028, .03], N); qd(F(.70, a, .59), F(.70, b, .59), F(.655, b, .575), F(.655, a, .575), J, [s * .8, S * .4, C * .4]); qd(F(.655, a, .575), F(.655, b, .575), F(.63, b, .22), F(.63, a, .22), J2, [s * .2, -S, -C]); qd(F(.63, a, .22), F(.63, b, .22), F(.50, b, .22), F(.50, a, .22), [.03, .03, .03], N); qd(F(.50, a, .25), F(.50, b, .25), F(.2, b, .25), F(.2, a, .25), [.30, .30, .31], N); } }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; for (const s of [-1, 1]) { const F = (r, q, x) => P(r, q, s * x), N = [s, 0, 0]; qd(F(.15, a - .30, .50), F(.15, a + .30, .50), F(.66, a + .062, .56), F(.66, a - .062, .56), J, N); for (const k of [-1, 1]) qd(F(.15, a + k * .30, .50), F(.15, a + k * .30, .34), F(.66, a + k * .062, .40), F(.66, a + k * .062, .56), J2, [0, Math.cos(a) * k, -Math.sin(a) * k]); } }
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU; g.tri([s * .57, 0, 0], P(.10, a, s * .565), P(.10, b, s * .565), [.5, .51, .53], e, e, e, [s, 0, 0]); qd(P(.10, a, s * .565), P(.10, b, s * .565), P(.17, b, s * .50), P(.17, a, s * .50), J, [s * .7, Math.sin(a) * .6, Math.cos(a) * .6]); } for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = (i + .5) / 5 * TAU; g.box(s * .52, Math.sin(a) * .135 - .016, Math.cos(a) * .135, .06, .032, .032, [.22, .22, .23]); }
  return g.build(); };
const wheelGeo = () => {
  return wheelGeo2();
  const g = new Geo(), n = 20, P = (r, a, x) => [x, Math.sin(a) * r, Math.cos(a) * r], D = [.045, .045, .048], D2 = [.03, .03, .032], J = [.42, .43, .45], e = {};
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, c = (a + b) / 2; g.quad(P(1, a, -.42), P(1, b, -.42), P(1, b, .42), P(1, a, .42), i % 2 ? D : D2, e, e, e, e, [0, Math.sin(c), Math.cos(c)]);
    for (const s of [-1, 1]) { const N = [s, 0, 0]; g.quad(P(1, a, s * .42), P(1, b, s * .42), P(.93, b, s * .52), P(.93, a, s * .52), D2, e, e, e, e, [s * .7, Math.sin(c) * .7, Math.cos(c) * .7]); g.quad(P(.93, a, s * .52), P(.93, b, s * .52), P(.68, b, s * .52), P(.68, a, s * .52), D, e, e, e, e, N); g.quad(P(.68, a, s * .54), P(.68, b, s * .54), P(.6, b, s * .5), P(.6, a, s * .5), J, e, e, e, e, N); g.tri([s * .3, 0, 0], P(.61, a, s * .3), P(.61, b, s * .3), D2, e, e, e, N); } }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; for (const s of [-1, 1]) { const N = [s, 0, 0]; g.quad(P(.1, a - 1.1, s * .46), P(.1, a + 1.1, s * .46), P(.62, a + .17, s * .5), P(.62, a - .17, s * .5), J, e, e, e, e, N); } }
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) g.tri([s * .5, 0, 0], P(.15, i / 8 * TAU, s * .48), P(.15, (i + 1) / 8 * TAU, s * .48), [.5, .51, .52], e, e, e, [s, 0, 0]); return g.build();
};

// ---------- porta que abre: o carro que a tem aberta é desenhado à parte, com um buraco no lugar dela e um interior
const PRETO = [.05, .05, .053], BANCO = rgb(0x5a5148), TAB = rgb(0x2b2c2e);
const face = (g, P, c, e, dir) => { const [a, b, , d] = P, u = b.map((v, i) => v - a[i]), v = d.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const Q = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0 ? [P[3], P[2], P[1], P[0]] : P; g.quad(...Q, c, e); };
function medePorta(t) { const c = t.cab[0], z0 = (t.mz ?? .55) + .02, hw = t.w / 2; return { zf: z0, zr: z0 - .02 - (t.van ? 1 : 1.12), yb: t.sec[1][1] + .19, ym: c[4] - .03, yt: c[5] - .07, zm: Math.min(z0, c[1] - .07), zt: Math.min(z0, c[3] - .04), X: hw, xt: y => lerp(hw * (c[6] ?? .92), hw * (c[7] ?? .76), clamp((y - c[4]) / (c[5] - c[4]), 0, 1)) }; }
function portaGeo(p, s) { // origem na dobradiça, à frente
  const g = new Geo({ aP: 1 }), X = p.X, V = (x, y, z, f = 0) => [s * (x + f - X), y, z - p.zf], R = [[p.yb, X], [lerp(p.yb, p.ym, .5), X * 1.012], [p.ym, X]], fora = [s, 0, 0], dentro = [-s, 0, 0];
  for (let i = 0; i < 2; i++) { const [y0, x0] = R[i], [y1, x1] = R[i + 1]; face(g, [V(x0, y0, p.zr, .006), V(x0, y0, p.zf, .006), V(x1, y1, p.zf, .006), V(x1, y1, p.zr, .006)], WHT, P1, fora); face(g, [V(x0, y0, p.zr, -.06), V(x0, y0, p.zf, -.06), V(x1, y1, p.zf, -.06), V(x1, y1, p.zr, -.06)], TAB, P0, dentro); for (const [z, d] of [[p.zr, -1], [p.zf, 1]]) face(g, [V(x0, y0, z, .006), V(x0, y0, z, -.06), V(x1, y1, z, -.06), V(x1, y1, z, .006)], [.55, .55, .55], P1, [0, 0, d]); }
  face(g, [V(X, p.yb, p.zr, .006), V(X, p.yb, p.zf, .006), V(X, p.yb, p.zf, -.06), V(X, p.yb, p.zr, -.06)], DARK, P0, [0, -1, 0]);
  const xm = p.xt(p.ym) + .012, xt = p.xt(p.yt) + .012, A = [xm, p.ym, p.zr], B = [xm, p.ym, p.zm], C = [xt, p.yt, p.zt], D = [xt, p.yt, p.zr], cz = (p.zr + p.zm + p.zt + p.zr) / 4, cy = (p.ym + p.yt) / 2, enc = ([x, y, z], f) => { const Y = lerp(cy, y, f); return [p.xt(Y) + .012, Y, lerp(cz, z, f)]; }; face(g, [V(X, p.ym, p.zr, .006), V(X, p.ym, p.zf, .006), V(xm, p.ym, p.zf), V(xm, p.ym, p.zr)], WHT, P1, [0, 1, 0]);
  const O = [A, B, C, D], I = O.map(q => enc(q, .8)); p.vid = I; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; for (const [f, d, c, e] of [[0, fora, WHT, P1], [-.03, dentro, DARK, P0]]) face(g, [V(...O[i], f), V(...O[j], f), V(...I[j], f), V(...I[i], f)], c, e, d); }
  g.box(s * .012, p.ym - .1, p.zr - p.zf + .13, .024, .028, .13, DARK, P0); g.box(s * -.075, lerp(p.yb, p.ym, .62), (p.zr - p.zf) * .5, .05, .05, .42, DARK, P0); return g.build();
}
function interior(t, g) {
  const [x, y, z] = t.seat, p = t.porta, dz = Math.min(p.zf + .02, z + .95), dy = p.ym - .04; for (const s of [-1, 1]) { g.box(s * x, Math.max(y - .2, .24), z + .1, .46, .13, .5, BANCO, PI); for (let i = 0; i < 4; i++) g.box(s * x, Math.max(y - .08, .3) + i * .15, z - .2 - i * .035, .45, .155, .13, BANCO, PI); g.box(s * x, y + .54, z - .35, .25, .14, .09, BANCO, PI); }
  g.box(0, dy - .24, dz + .1, t.w * .86, .27, .3, TAB, PI); g.box(0, Math.max(.24, t.sec[1][1] + .03), z + .1, t.w * .84, .03, 2, PRETO, PI); g.box(0, Math.max(y - .15, .24), z + .35, .14, .2, .75, TAB, PI); { const c1 = t.cab[0][1]; g.box(0, p.ym - .05, (dz + c1) / 2, t.w * .9, .085, Math.abs(c1 - dz) + .2, TAB, PI); }
  const cy = dy - .02, cz = dz - .16, r = .17, a = i => { const q = i / 12 * TAU; return [x + Math.cos(q) * r, cy + Math.sin(q) * r * .92, cz + Math.sin(q) * r * .4]; }; for (let i = 0; i < 12; i++) { const A = a(i), B = a(i + 1), m = A.map((v, k) => (v + B[k]) / 2); g.box(m[0], m[1] - .013, m[2], .05, .026, .03, PRETO, PI); } g.box(x, cy - .02, cz, .3, .035, .02, PRETO, PI); g.box(x, cy - .05, cz + .07, .05, .05, .16, PRETO, PI);
  const c0 = t.cab[0][0], q = z - 1.12; if (t.van) g.box(0, .4, z - .62, t.w * .9, t.cab[0][5] - .5, .04, TAB, PI); else if (q > c0 + .1) { g.box(0, y - .1, z - .85, t.w * .78, .16, .5, BANCO, PI); for (let i = 0; i < 3; i++) g.box(0, y + .04 + i * .15, q - i * .03, t.w * .78, .155, .13, BANCO, PI); g.box(0, p.ym - .07, (q + c0) / 2 - .05, t.w * .86, .03, q - c0 - .1, TAB, PI); } // banco de trás e chapeleira, ou a divisória da carrinha
}
// vidros de um tipo de carro numa só malha; o 6 e o 7 são os das portas abertas
function vidrosGeo(t) {
  const P = [], N = [], Q = [], I = [], poe = (pts, n, k, b) => { const v = P.length / 3; for (const p of pts) { const d = p.map((x, i) => x - b.O[i]); P.push(...p); N.push(...n); Q.push(d[0] * b.e1[0] + d[1] * b.e1[1] + d[2] * b.e1[2], d[0] * b.e2[0] + d[1] * b.e2[1] + d[2] * b.e2[2], k); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  for (const q of t.vid) poe(q.P, q.N, q.k, q); for (const [k, s] of [[6, 1], [7, -1]]) { portaGeo(t.porta, s); const b = t.vid.find(q => q.k === (s > 0 ? 2 : 4)); poe(t.porta.vid.map(([x, y, z]) => [s * x, y, z]), b.N, k, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I);
  const A = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array((MAX + 2) * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; g.userData = { v: A('iV', 2), f: [0, 1, 2, 3, 4, 5].map(i => { const a = A('f' + i, 4); a.array.fill(-99); return a; }) }; return g;
}
const VIDRO_F = `#include <common>
varying vec3 vN2,vE; varying vec3 vQ; varying vec4 vF; varying float vFu; uniform vec3 uCeu,uHor; uniform float uNight;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
// vidro partido à volta de um tiro: furo, raios tortos e anéis aos bocados
float parte(vec2 p, vec2 c, float px, out float furo){
  vec2 d=p-c; float r=length(d), g=h1(floor(c.x*97.)+floor(c.y*61.)), s=(atan(d.y,d.x)/6.2832+.5)*15.+(abs(fract(r*8.+g)-.5)-.25)*.75/(1.+r*5.)+(abs(fract(r*21.+g*3.)-.5)-.25)*.3/(1.+r*8.); float i=mod(floor(s),15.), e=min(.0035+px*.7,.03), l=0., q=h1(i+g*31.);
  float D=abs(fract(s)-.5-.34*(q-.5))*r*.419; l=(1.-smoothstep(e*.4,e,D))*(1.-smoothstep(.5,1.,r/(.16+.75*h1(i*3.+g*17.))))*.95;
  for(float k=0.;k<5.;k++){ float R=.045*pow(1.72,k)*(1.+.22*(h1(i+k*7.+g*5.)-.5)+.16*(abs(fract(s)-.5)-.25)); if(h1(i*5.+k*13.+g*3.)>.12+.09*k) l=max(l,(1.-smoothstep(e*.4,e,abs(r-R)))*(1.-.1*k)); }
  furo=1.-smoothstep(.011,.015+px*.5,r); return max(l,.8*(1.-smoothstep(.022,.05,r)))+.13*exp(-r*2.2);
}`;



// Lugares: 0 volante, 1 ao lado, 2 atrás do volante, 3 atrás do outro. Só há banco de trás onde ele cabe (ver interior); na mota vai-se à pendura
export const lugares = t => t.bike ? 2 : t.open ? 1 : !t.van && t.seat[2] - 1.12 > t.cab[0][0] + .1 ? 4 : 2;
export const banco = (t, n) => { const [x, y, z] = t.seat; return !n ? [x, y, z] : t.bike ? [0, y + .03, z - .37] : n === 1 ? [-x, y, z] : [n === 2 ? x : -x, y - .03, z - .74]; };
const m4 = () => new THREE.Matrix4(), MV = m4(), MW = m4(), MD = m4(), T = m4(), R = m4(), Sc = m4(), cc = new THREE.Color(), MAX = 46;
export class Garage {
  constructor(scene) {
    // so: material de uma só peça, com a cor em u.uCor; vao: abre um buraco no sítio da porta
    const faz = (so, vao) => { const u = { uCor: { value: new THREE.Color() }, uP: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector4() } }, mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x4a4a4a, side: THREE.DoubleSide }); mat.u = u; if (so) mat.defines = { SO: '' }; if (vao) mat.defines.VAO = ''; mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.uniforms.uCeu = U.top; s.uniforms.uHor = U.hor; s.uniforms.uNight = U.night; poeEspelho(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aP; varying float vAP; varying vec3 vL; uniform vec3 uCor;').replace('#include <color_vertex>', 'vColor=color; vAP=aP; vL=position;\n#ifdef SO\nvColor.rgb*=mix(vec3(1.),uCor,max(aP,0.));\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb*=mix(vec3(1.),instanceColor.rgb,max(aP,0.));\n#endif');
      // reflexo simples do céu, do horizonte e da rua, sem textura
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAP; varying vec3 vL; uniform vec3 uCeu,uHor; uniform vec4 uP,uQ,uFx; uniform float uNight; float dentro=0.;' + ESPELHO).replace('#include <color_fragment>', `#include <color_fragment>
        #ifdef VAO
        if(vAP>-.1) { float X=vL.x*sign(uQ.w), y=vL.y, zf=y<uP.w?uP.x:mix(uQ.x,uQ.y,(y-uP.w)/(uQ.z-uP.w)); if(X>uQ.w*sign(uQ.w)*.62&&X<uQ.w*sign(uQ.w)+.045&&y>uP.z&&y<uQ.z&&vL.z>uP.y&&vL.z<zf) discard; }
        #endif
        if(!gl_FrontFacing&&dot(vNormal,vViewPosition)<0.&&vAP>-.1){ dentro=1.; diffuseColor.rgb=vec3(.05,.05,.053); }`).replace('#include <opaque_fragment>', `{ vec3 V=normalize(vViewPosition), Nn=normalize(normal), Rr=reflect(-V,Nn); float up=dot(Rr,viewMatrix[1].xyz), fr=pow(1.-clamp(dot(V,Nn),0.,1.),4.);
        vec3 env=mix(uHor*.95,mix(uCeu,vec3(dot(uCeu,vec3(.33))),.55),smoothstep(.12,.7,up)); env=mix(vec3(.13,.12,.11)*(1.-uNight*.8),env,smoothstep(-.02,.1,up+.025*sin(atan(Rr.x,Rr.z)*7.)));
        float g=vAP<-.5?.05+.13*smoothstep(-.1,.9,up)+.6*fr:vAP>.5?.05+.40*fr:.02*fr; if(vAP<-.5) outgoingLight-=reflectedLight.directSpecular*.85; outgoingLight=mix(outgoingLight,env,g*(1.-dentro)*(1.-uFx.y)); if(uFx.y>0.&&vAP>-.1||uFx.y>0.&&vAP<-.5){ vec3 rw=inverseTransformDirection(Rr,viewMatrix); float q=vAP<-.5?.12+.75*fr:vAP>.5?.09+.46*fr:.03*fr; outgoingLight=mix(outgoingLight*(vAP>.5?1.06:1.),espelho(rw,.8),q*(1.-dentro)*uFx.y); } }
        #include <opaque_fragment>`); }; return mat; }, mat = faz();
    for (const k in TYPES) { const t = TYPES[k]; if (!t.bike && !t.open) t.porta = medePorta(t); }
    // dois carros podem ter a porta aberta ao mesmo tempo
    const peca = (so, vao) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), faz(so, vao)); m.visible = m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }; this.ab = [0, 1].map(() => ({ c: peca(1, 1), p: peca(1) })); this.geo = {};
    this.m = {}; for (const k in TYPES) { const t = TYPES[k]; const m = this.m[k] = new THREE.InstancedMesh(t.custom ? t.custom() : body(t), mat, MAX); m.setColorAt(0, cc); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
    // vidros: transparentes, com o céu refletido e as marcas dos tiros. fumado = 1 dá vidros pretos
    const mv = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); mv.onBeforeCompile = s => { s.uniforms.uCeu = U.top; s.uniforms.uHor = U.hor; s.uniforms.uNight = U.night; poeEspelho(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aQ; attribute vec2 iV; attribute vec4 f0,f1,f2,f3,f4,f5; varying vec3 vN2,vE,vQ; varying vec4 vF; varying float vFu;').replace('#include <project_vertex>', `#include <project_vertex>
        vQ=aQ; vFu=iV.y; vE=-mvPosition.xyz; vN2=normalMatrix*mat3(instanceMatrix)*normal; float k=aQ.z; vF=k<.5?f0:k<1.5?f1:(k<2.5||k>5.5&&k<6.5)?f2:k<3.5?f3:(k<4.5||k>6.5)?f4:f5;
        float pa=iV.x>0.?2.:4.; if(abs(iV.x)<.5?k>5.5:abs(iV.x)<1.5?(k>5.5||k==pa):k!=(iV.x>0.?6.:7.)) gl_Position=vec4(2.,2.,2.,1.);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', VIDRO_F + '\nuniform vec4 uFx;' + ESPELHO).replace('#include <opaque_fragment>', `{ vec3 V=normalize(vE), n=normalize(vN2); if(dot(n,V)<0.) n=-n; vec3 Rr=reflect(-V,n); float up=dot(Rr,viewMatrix[1].xyz), fr=pow(1.-clamp(dot(V,n),0.,1.),4.), re=.05+.12*smoothstep(-.1,.9,up)+.5*fr, b=mix(.13,.95,vFu); re*=1.-.6*vFu;
        vec3 env=mix(vec3(.13,.12,.11)*(1.-uNight*.8),mix(uHor*.95,mix(uCeu,vec3(dot(uCeu,vec3(.33))),.55),smoothstep(.12,.7,up)),smoothstep(-.02,.1,up)); if(uFx.y>0.){ env=mix(env,espelho(inverseTransformDirection(Rr,viewMatrix),.8),uFx.y); re=mix(re,.16+.66*fr,uFx.y*(1.-.6*vFu)); } float a=re+(1.-re)*b; outgoingLight=(env*re+mix(vec3(.10,.14,.15),vec3(.008),vFu)*(1.-re)*b)/a;
        float px=length(fwidth(vQ.xy)), l=0., F=0., f; if(vF.x>-50.){ l=parte(vQ.xy,vF.xy,px,f); F=f; } if(vF.z>-50.){ l=max(l,parte(vQ.xy,vF.zw,px,f)); F=max(F,f); } l=clamp(l,0.,1.);
        outgoingLight=mix(outgoingLight,vec3(.80,.87,.90)*(1.-.75*uNight),l); a=max(a,l*.92); outgoingLight*=1.-F; a=max(a,F*.9); diffuseColor.a=a; }
        #include <opaque_fragment>`); };
    this.v = {}; for (const k in TYPES) { const t = TYPES[k]; if (!t.porta) continue; const m = this.v[k] = new THREE.InstancedMesh(vidrosGeo(t), mv, MAX + 2); m.count = 0; m.frustumCulled = false; m.renderOrder = 6; scene.add(m); }
    this.w = new THREE.InstancedMesh(wheelGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 400); this.w.frustumCulled = false; this.w.castShadow = true; scene.add(this.w);
    this.motas = [frenteMota(), rodaMota(), longe(corpoMota), longe(frenteMota), longe(rodaMota)].map((ge, i) => { const m = new THREE.InstancedMesh(ge, mat, i === 1 || i === 4 ? MAX * 2 : MAX); m.setColorAt(0, cc); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  }
  aberto(a, v) {
    const t = v.t, p = t.porta, s = v.porta.s, G = this.geo, k = v.type, c = cc.copy(v.col).multiplyScalar(v.hp <= 0 ? .15 : 1), e = v.porta.a, q = e * e * (3 - 2 * e) * 1.12; G[k] ||= { 1: portaGeo(p, 1), '-1': portaGeo(p, -1) }; a.c.geometry = this.m[k].geometry; a.p.geometry = G[k][s];
    a.c.matrix.copy(MV); a.p.matrix.copy(MV).multiply(T.makeTranslation(s * p.X, 0, p.zf)).multiply(R.makeRotationY(-s * q)); for (const m of [a.c, a.p]) { m.visible = true; m.matrixWorldNeedsUpdate = true; m.material.u.uCor.value.copy(c); } const u = a.c.material.u; u.uP.value.set(p.zf, p.zr, p.yb, p.ym); u.uQ.value.set(p.zm, p.zt, p.yt, s * p.X);
    this.vidro(v, a.p.matrix.clone().multiply(T.makeTranslation(-s * p.X, 0, -p.zf)), 2 * s);
  }
  // modo: 0 carro fechado, ±1 com a porta desse lado aberta (sem esse vidro), ±2 só o vidro da porta
  vidro(v, M, modo) {
    const m = this.v[v.type], i = m.count; if (i >= MAX + 2) return; m.count++; m.setMatrixAt(i, M); const { v: iv, f } = m.geometry.userData; iv.setXY(i, modo, v.fumado ? 1 : 0); iv.needsUpdate = true;
    if (!v.vp && !(m.sujo ||= [])[i]) return; m.sujo ||= []; m.sujo[i] = !!v.vp; f.forEach((a, k) => { const q = v.vp?.[k]; a.setXYZW(i, ...(q?.[0] || [-99, -99]), ...(q?.[1] || [-99, -99])); a.needsUpdate = true; });
  }
  // posição do veículo (e da frente da mota) neste instante; as pessoas sentadas usam-na antes de o veículo ser desenhado
  poe(v) {
    const M = v.mat.makeRotationY(v.h).setPosition(v.x, v.y, v.z).multiply(R.makeRotationX(v.pitch)).multiply(R.makeRotationZ(v.roll));
    if (v.t.bike) { if (v.desc > .01) M.multiply(R.makeRotationZ(-.13 * v.desc)); vira((v.dir ||= new THREE.Matrix4()).copy(M), -v.st * .55 / (1 + v.speed * .3) + .32 * (v.desc || 0)); } return M;
  }
  draw(list) {
    for (const k in this.v) this.v[k].count = 0; for (const k in this.m) this.m[k].count = 0; for (const m of this.motas) m.count = 0; let n = 0, ab = 0; for (const a of this.ab) a.c.visible = a.p.visible = false;
    for (const v of list) { const m = this.m[v.type], t = v.t; if (m.count >= MAX) continue; if (t.bike) v.desc = damp(v.desc || 0, !v.driver && v.speed < .4 && v.hp > 0 ? 1 : 0, 6, 1 / 60); MV.copy(this.poe(v)); if (t.porta) this.vidro(v, MV, v.porta && ab < 2 ? v.porta.s : 0); if (v.porta && ab < 2) this.aberto(this.ab[ab++], v); else { const q = t.bike && this.olho && (v.x - this.olho.x) ** 2 + (v.z - this.olho.z) ** 2 > 484 ? this.motas[2] : m; q.setMatrixAt(q.count, MV); q.setColorAt(q.count++, cc.copy(v.col).multiplyScalar(v.hp <= 0 ? .15 : 1)); }
      if (t.bike) { const lo = this.olho && (v.x - this.olho.x) ** 2 + (v.z - this.olho.z) ** 2 > 484, [F, Ro] = this.motas.slice(lo ? 3 : 0), c = cc.copy(v.col).multiplyScalar(v.hp <= 0 ? .15 : 1), D = MD.copy(v.dir); if (F.count < MAX) { F.setMatrixAt(F.count, D); F.setColorAt(F.count++, c); } t.wh.forEach(([, z, r], i) => { MW.copy(i ? MV : D).multiply(T.makeTranslation(0, r, z)).multiply(R.makeRotationX(v.spin / r)); if (Ro.count < MAX * 2) { Ro.setMatrixAt(Ro.count, MW); Ro.setColorAt(Ro.count++, c); } }); continue; }
      for (let i = 0; i < t.wh.length; i++) { const [, z, r] = t.wh[i]; for (const s of [-1, 1]) { if (n >= 400) break; const wd = t.trator ? (i ? .42 : .24) : .22; MW.copy(MV).multiply(T.makeTranslation(s * (t.trator ? .72 : t.w / 2 - .09), r, z)); if (!i) MW.multiply(R.makeRotationY(-v.st * .55)); MW.multiply(R.makeRotationX(v.spin / r)).multiply(Sc.makeScale(wd, r, r)); this.w.setMatrixAt(n++, MW); } } }
    for (const k in this.v) this.v[k].instanceMatrix.needsUpdate = true; for (const k in this.m) { this.m[k].instanceMatrix.needsUpdate = true; this.m[k].instanceColor.needsUpdate = true; } for (const m of this.motas) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; this.w.count = n; this.w.instanceMatrix.needsUpdate = true;
  }
}

// Tiro contra um carro. Devolve a distância t a que a bala para na chapa (ou Infinity) e os vidros que atravessa: { k, u, w, t }
export function tiroNoCarro(v, o, d) {
  const t = v.t, M = MW.makeRotationY(v.h).setPosition(v.x, v.y, v.z).multiply(R.makeRotationX(v.pitch)).multiply(R.makeRotationZ(v.roll)).elements, w = [o.x - M[12], o.y - M[13], o.z - M[14]], g = (a, i) => a[0] * M[i] + a[1] * M[i + 1] + a[2] * M[i + 2], O = [g(w, 0), g(w, 4), g(w, 8)], q = [d.x, d.y, d.z], D = [g(q, 0), g(q, 4), g(q, 8)], c = t.pan && t.cab[0];
  const caixa = A => { let a = 0, b = Infinity; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < A[i][0] || O[i] > A[i][1]) return Infinity; continue; } const p = (A[i][0] - O[i]) / D[i], r = (A[i][1] - O[i]) / D[i]; a = Math.max(a, Math.min(p, r)); b = Math.min(b, Math.max(p, r)); } return a <= b ? a : Infinity; };
  if (!c) return { t: caixa([[-t.w / 2, t.w / 2], [.12, t.trator ? 1.4 : 1], [-t.half - .3, t.half + .3]]), vid: [] };
  let para = caixa([[-t.w / 2, t.w / 2], [.12, c[4]], [t.sec[0][0], t.sec.at(-1)[0]]]); const vid = [], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  { const k = (c[5] - O[1]) / D[1], x = O[0] + D[0] * k, z = O[2] + D[2] * k; if (k > 0 && Math.abs(x) < t.w / 2 * (c[7] ?? .76) && z > c[2] && z < c[3]) para = Math.min(para, k); }
  for (const p of t.pan) { const n = dot(p.N, D); if (Math.abs(n) < 1e-5) continue; const k = dot(p.N, p.a.map((x, i) => x - O[i])) / n; if (k <= 0) continue; const P = D.map((x, i) => O[i] + x * k), y = (P[1] - p.a[1]) / (p.d[1] - p.a[1]); if (y < 0 || y > 1) continue; const A = p.a.map((x, i) => lerp(x, p.d[i], y)), B = p.b.map((x, i) => lerp(x, p.c[i], y) - A[i]), s = dot(P.map((x, i) => x - A[i]), B) / dot(B, B); if (s < 0 || s > 1) continue;
    const f = y > p.t0 && y < p.t1 && p.V.find(q => s > q[1] && s < q[2]); if (!f) { para = Math.min(para, k); continue; } const e = P.map((x, i) => x - p.O[i]); vid.push({ k: f[0], u: dot(e, p.e1), w: dot(e, p.e2), t: k }); }
  return { t: para, vid: vid.filter(q => q.t < para) };
}
// marca um tiro num vidro; cada vidro guarda os dois últimos
export function parteVidro(v, k, u, w) { const q = (v.vp ||= {})[k] ||= []; q.push([u, w]); if (q.length > 2) q.shift(); }
// um vidro ao acaso, para quando a Guarda dispara contra o carro
export function parteUm(v) { if (!v.t.vid) return false; const q = pick(v.t.vid), a = rnd(.2, .8), b = rnd(.2, .8), e = q.P[0].map((x, i) => lerp(lerp(x, q.P[1][i], a), lerp(q.P[3][i], q.P[2][i], a), b) - q.O[i]), D = n => e[0] * n[0] + e[1] * n[1] + e[2] * n[2]; parteVidro(v, q.k, D(q.e1), D(q.e2)); return true; }

export class Vehicle {
  constructor(type, x, z, h, w, color) { const t = this.t = TYPES[type]; Object.assign(this, { type, x, z, h, w, y: w.H(x, z, -99), vx: 0, vz: 0, vy: 0, v: 0, lat: 0, st: 0, spin: 0, pitch: 0, roll: 0, hp: t.hp, thr: 0, steer: 0, hand: 0, driver: null, ai: null, col: new THREE.Color(color ?? pick(t.cols)), mat: new THREE.Matrix4(), hitT: 0, burn: 0, crash: 0, air: 0, skid: 0, idle: 0 }); this.pousa(); }
  // Chão debaixo dos eixos. O relevo é contínuo; os lancis e os patamares são degraus, por isso vão à parte (lf, lb, lr), para cada eixo os subir com calma.
  solo() {
    const w = this.w, { x, z } = this, a = this.t.half, S = Math.sin(this.h), C = Math.cos(this.h), tf = w.T0(x + S * a, z + C * a), tb = w.T0(x - S * a, z - C * a), tr = w.T0(x - C * .7, z + S * .7), tl = w.T0(x + C * .7, z - S * .7);
    return { tf, tb, r: Math.atan2(tl - tr, 1.4), lf: w.H(x + S * a, z + C * a, this.y) - tf, lb: w.H(x - S * a, z - C * a, this.y) - tb, lr: this.t.bike ? 0 : clamp(Math.atan2(w.H(x + C * .7, z - S * .7, this.y) - tl - w.H(x - C * .7, z + S * .7, this.y) + tr, 1.5), -.12, .12) };
  }
  // Suspensão: aproxima cada eixo do chão que tem por baixo. Sem dt, o carro fica logo assente: ao aparecer, ou quando é mudado de sítio.
  molas(dt) {
    const g = this.solo(), eixo = (de, para) => dt === undefined || Math.abs(para - de) > .6 ? para : damp(de, para, 15, dt); this.lf = eixo(this.lf, g.lf); this.lb = eixo(this.lb, g.lb); this.lr = dt === undefined ? g.lr : damp(this.lr, g.lr, 7, dt);
    this.mexe = Math.abs(this.lf - g.lf) + Math.abs(this.lb - g.lb) + Math.abs(this.lr - g.lr) > .006; g.y = (g.tf + g.tb + this.lf + this.lb) / 2 + .02; g.p = -Math.atan2(g.tf + this.lf - g.tb - this.lb, this.t.half * 2); g.r = this.t.bike ? 0 : g.r + this.lr; return g;
  }
  pousa(dt) { const g = this.molas(dt); this.y = g.y; this.pitch = g.p; this.roll = g.r; this.vy = this.air = 0; }
  get speed() { return Math.hypot(this.vx, this.vz); }
  step(dt, solid = true) {
    const t = this.t, w = this.w, on = this.hp > 0; let fx = Math.sin(this.h), fz = Math.cos(this.h), v = this.vx * fx + this.vz * fz, u = this.vx * -fz + this.vz * fx; this.crash = 0;
    const steerMax = t.bike ? .5 : .6; this.st = damp(this.st, clamp(this.steer, -1, 1), 9, dt);
    if (!this.air) {
      const th = on ? this.thr : 0; if (th * v < -.5) v += Math.sign(th) * 17 * dt; else if (th) v += th * t.acc * (th < 0 ? .7 : 1) * Math.max(0, 1 - Math.abs(v) / (th < 0 ? 9 : t.max * (this.rough ? .62 : 1))) * dt;
      const slope = w.T0(this.x + fx, this.z + fz) - w.T0(this.x - fx, this.z - fz); v -= slope * 2.6 * dt * (Math.abs(v) > .3 || th ? 1 : 0);
      if (this.hand) v -= Math.sign(v) * Math.min(Math.abs(v), 9 * dt); v -= v * (.12 + (this.rough ? .25 : 0)) * dt; if (!th) v -= Math.sign(v) * Math.min(Math.abs(v), (this.driver ? 1.6 : 5) * dt);
      const ang = this.st * steerMax / (1 + Math.abs(v) * .045); let yaw = v / (t.half * 2 * .95) * Math.tan(ang); const lim = (this.hand ? 17 : 12.5) / Math.max(4, Math.abs(v)); yaw = clamp(yaw, -lim, lim); if (this.hand && Math.abs(v) > 5) yaw *= 1.35;
      this.yaw = yaw; const nh = this.h + yaw * dt * -1; const wx = fx * v - fz * u, wz = fz * v + fx * u; this.h = nh; fx = Math.sin(nh); fz = Math.cos(nh); v = wx * fx + wz * fz; u = wx * -fz + wz * fx; const u0 = u; u *= Math.exp(-(this.hand ? 1.5 : this.rough ? 4 : 7.5) * dt); v += Math.sign(v) * Math.abs(u0 - u) * .22; this.skid = Math.abs(u);
    }
    this.v = v; this.lat = u; this.vx = fx * v - fz * u; this.vz = fz * v + fx * u;
    const D = Math.hypot(this.vx, this.vz) * dt, n = Math.max(1, Math.ceil(D / .7));
    // paredes: quem conduz bate e pára; os carros do trânsito afastam-se aos poucos, para não darem puxões nas esquinas apertadas
    for (let k = 0; k < n; k++) { this.x += this.vx * dt / n; this.z += this.vz * dt / n; if (solid) for (const s of t.half > .8 ? [1, -1, 0] : [1, -1]) { const ox = fx * s * t.half, oz = fz * s * t.half, h = w.push(this.x + ox, this.z + oz, t.r, this.y + .3); if (h.n) { const ex = h.px - ox - this.x, ez = h.pz - oz - this.z, m = this.ai?.kind === 'traffic' ? clamp(1.5 * dt / (Math.hypot(ex, ez) || 1), .3, 1) : 1; this.x += ex * m; this.z += ez * m; const vn = this.vx * h.x + this.vz * h.z; if (vn < 0) { this.vx -= h.x * vn * 1.25; this.vz -= h.z * vn * 1.25; this.vx *= 1 - .6 * dt; this.vz *= 1 - .6 * dt; this.crash = Math.max(this.crash, -vn); if (s) { const c = (fx * h.z - fz * h.x) * s; this.h += clamp(-vn, 0, 8) * .012 * -Math.sign(c); } } } } }
    const L = 700; this.x = clamp(this.x, w.x0 + 25, w.x0 + w.size - 25); this.z = clamp(this.z, w.z0 + 25, w.z0 + w.size - 25);
    const g = this.molas(dt); this.vy -= 13 * dt; let y = this.y + this.vy * dt;
    // As rodas acompanham o chão. Só levanta quem passa uma lomba muito depressa, ou quando o chão acaba.
    if (!this.air && y > g.y && y - g.y < .4 && (this.ai || this.vy < 2.4)) y = g.y;
    if (y <= g.y) { if (this.air > .35) this.crash = Math.max(this.crash, -this.vy * .5); y = g.y; this.vy = clamp((g.tf - g.tb) / (t.half * 2) * v, -6, 6); this.air = 0; } else this.air += dt; this.y = y;
    if (!this.air) { this.pitch = damp(this.pitch, g.p - clamp(this.thr * .02, -.03, .03), 14, dt); this.roll = damp(this.roll, t.bike ? clamp((this.yaw || 0) * v * .07, -.6, .6) : g.r - clamp((this.yaw || 0) * v * .006, -.07, .07), 12, dt); }
    this.spin += v * dt; if (this.crash > 4) this.hp -= (this.crash - 3) * 1.5 * (t.trator ? .4 : 1) * (this.tough === undefined ? 1 : Math.min(1, this.tough));
  }
}
// Choque entre dois veículos, com círculos à frente e atrás
export function bump(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 30 || Math.abs(a.y - b.y) > 2) return 0; let imp = 0;
  for (const i of [1, -1]) for (const j of [1, -1]) { const ax = a.x + Math.sin(a.h) * i * a.t.half * .8, az = a.z + Math.cos(a.h) * i * a.t.half * .8, bx = b.x + Math.sin(b.h) * j * b.t.half * .8, bz = b.z + Math.cos(b.h) * j * b.t.half * .8; let nx = bx - ax, nz = bz - az; const d = Math.hypot(nx, nz) || .01, o = a.t.r + b.t.r - d; if (o <= 0) continue; nx /= d; nz /= d; const ma = a.t.mass, mb = b.t.mass, k = mb / (ma + mb); a.x -= nx * o * k; a.z -= nz * o * k; b.x += nx * o * (1 - k); b.z += nz * o * (1 - k);
    const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn > 0) { const J = vn * 1.3; a.vx -= nx * J * k; a.vz -= nz * J * k; b.vx += nx * J * (1 - k); b.vz += nz * J * (1 - k); a.h += (i * (Math.sin(a.h) * nz - Math.cos(a.h) * nx)) * vn * .006 * k; b.h -= (j * (Math.sin(b.h) * nz - Math.cos(b.h) * nx)) * vn * .006 * (1 - k); imp = Math.max(imp, vn); } }
  return imp;
}

// Condução automática por perseguição de pontos. route: lista de {x,z}
// pode já apontar ao ponto seguinte do caminho? só se não houver uma esquina de casa ou a ponta de um muro pelo meio
const passa = (v, p, q) => { const dx = p.x - v.x, dz = p.z - v.z; if (dx * dx + dz * dz < 5 || dx * Math.sin(v.h) + dz * Math.cos(v.h) < 0) return true; const X = q.x - v.x, Z = q.z - v.z, l = Math.hypot(X, Z) || 1, m = v.t.r * .8 / l; return [1, -1].every(s => v.w.ray(v.x - Z * m * s, v.z + X * m * s, q.x - Z * m * s, q.z + X * m * s, v.y + .6, v.y + .6) >= 1); };
export function drive(v, dt, route, o = {}) {
  const sp = v.speed, look = 3.5 + sp * .55; while (route.length > 1 && Math.hypot(route[0].x - v.x, route[0].z - v.z) < look && (o.race || passa(v, route[0], route[1]))) route.shift(); if (!route.length) { v.thr = 0; v.hand = 1; return; }
  const p = route[0], a = wrap(Math.atan2(p.x - v.x, p.z - v.z) - v.h); let max = o.max || 11; max *= clamp(1.35 - Math.abs(a), .3, 1);
  // trava antes das curvas: raio de cada curva à frente e distância que falta
  for (let i = 0, D = Math.hypot(p.x - v.x, p.z - v.z); i < route.length - 4 && D < 5 + sp * sp / 11; i++) { const A = route[i], B = route[i + 2], C = route[i + 4], l1 = Math.hypot(B.x - A.x, B.z - A.z), l2 = Math.hypot(C.x - B.x, C.z - B.z), t = Math.abs(wrap(Math.atan2(C.x - B.x, C.z - B.z) - Math.atan2(B.x - A.x, B.z - A.z))); if (t > .12) max = Math.min(max, Math.sqrt((o.race ? 6.5 : 4) * Math.max(3, (l1 + l2) / 2) / t + 2 * 5.5 * Math.max(0, D - 2))); D += Math.hypot(route[i + 1].x - A.x, route[i + 1].z - A.z); }
  if (o.slow !== undefined) max = Math.min(max, o.slow);
  if (v.rev > 0) { v.rev -= dt; v.thr = -.8; v.steer = -(v.rs || 1); v.hand = 0; return; }
  if (Math.abs(a) > 2.1 && sp < 6) { v.thr = -.6; v.steer = Math.sign(a); v.hand = 0; return; }
  v.steer = clamp(-a * 1.9, -1, 1); const e = max - v.v; v.thr = e > 0 ? clamp(e * .5, .12, 1) : e < -1.5 ? -clamp(-e * .25, 0, 1) : 0; if (max < .3 && sp < 1.2) { v.thr = 0; v.hand = 1; } else v.hand = 0;
  if (sp < .7 && max > 2) { v.idle += dt; if (v.idle > 1.6) { v.idle = 0; v.rev = 1.1; v.rs = Math.sign(a) || 1; } } else v.idle = 0;
}
