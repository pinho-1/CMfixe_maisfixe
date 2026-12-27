// Largos, estacionamentos e entradas da vila feitos à medida: Campo da Feira com o baluarte e a Casa Mortuária, coberturas do
// Continente, depósitos de água, rotunda junto aos Bombeiros, largo da Avenida António Sérgio e a N373.
import { Geo, rgb, lerp, clamp, hash, TAU } from './util.js';
import { E } from './mats.js';
import { COR as C } from './houses.js';
import { w, H, BT, DT, FT, pb, bx, pole, beam, line, chao, disco, sebe } from './places.js';

const LONA = rgb(0xe9e3d4), LONAC = rgb(0xcdcac3), ACO = rgb(0x333c46), FITA = rgb(0xd8a11f), TERRA = rgb(0x6e5a42), CASTANHO = rgb(0x5c4436), PRETO = rgb(0x1d1e1f), BETAO = rgb(0xb4ab9b), ERVA = rgb(0x7f9a4a);
export const LARGOS = {
  2066: { skip: 1 }, 2459: { skip: 1 },                                                                       // são depósitos de água enterrados, não casas
  2067: { bare: 1, one: 1, nochim: 1, h: 1.2, par: .12, roof: 'flat', rc: rgb(0x8f8f8b), rk: 10, wall: C.branco, wk: 1 },
  2065: { roof: 'gable', rc: rgb(0xb1493b), nochim: 1 },
  696: { skip: 1 }, 794: { skip: 1 },                                                                         // já não existem: agora é Campo da Feira
  812: { bare: 1, one: 1, nochim: 1, h: 3.7, roof: 'flat', par: .1, rc: rgb(0x9b9388), rk: 10, wall: C.branco, wk: 0 }, // Casa Mortuária
  // casas brancas por cima da muralha do baluarte
  785: { h: 3, roof: 'flat', par: .8, nochim: 1, wall: C.branco, wk: 1 }, 786: { h: 6.3, roof: 'flat', par: .5, nochim: 1, wall: C.branco, wk: 1 }, 787: { h: 5.8, roof: 'flat', par: .7, nochim: 1, wall: C.branco, wk: 1 },
  788: { h: 6.4, roof: 'flat', par: .4, nochim: 1, wall: C.branco, wk: 1 }, 793: { h: 7.4, roof: 'flat', par: .6, nochim: 1, wall: C.branco, wk: 1 }, 796: { h: 5.6, roof: 'flat', par: .1, nochim: 1, wall: C.branco, wk: 1 },
  709: { bare: 1, one: 1, nochim: 1, roof: 'gable', rid: 0, rc: rgb(0xb9423f), rk: 3, wall: rgb(0xe6d6ae), wk: 1 }
};
const E14 = E(14);

// Cobertura de lona: cascas seguidas ao longo de (ux, uz), cada uma a descer para os pilares em V que ficam ao meio.
function cobertura(x, z, ux, uz, L, D, n, o) {
  const vx = -uz, vz = ux, P = (u, v) => [x + ux * u + vx * v, z + uz * u + vz * v], b = D / 2, a = L / n / 2, gt = u => Math.max(...[-b, 0, b].map(v => H(...P(u, v)))), g0 = gt(-L / 2), g1 = gt(L / 2), base = u => lerp(g0, g1, u / L + .5) + o.h, G = BT.at(x, z), R = [0, .4, .72, 1], sub = o.lona.map(c => c * .74);
  for (let c = 0; c < n; c++) { const uc = -L / 2 + (2 * c + 1) * a, pt = (s, t, d = 0) => { const p = P(uc + s * a, t * b), m = Math.max(Math.abs(s), Math.abs(t)); return [p[0], base(uc + s * a) + o.r * (1 - m ** 1.8) - d, p[1]]; };
    for (let k = 0; k < 4; k++) { const q = (s, t, d) => k === 0 ? pt(s, t, d) : k === 1 ? pt(-t, s, d) : k === 2 ? pt(-s, -t, d) : pt(t, -s, d);
      for (let j = 0; j < 3; j++) { const m0 = R[j], m1 = R[j + 1], F = d => [q(m0, -m0, d), q(m1, -m1, d), q(m1, m1, d), q(m0, m0, d)], T = F(0), nn = Geo.nrm(T[j ? 0 : 3], T[1], T[2]); if (nn[1] < 0) for (let i = 0; i < 3; i++) nn[i] *= -1; G.quad(...T, o.lona, E14, E14, E14, E14, nn); G.quad(...F(.14), sub, E14, E14, E14, E14, nn.map(v => -v)); } } }
  for (const s of [-1, 1]) { const A = P(-L / 2, s * b), B = P(L / 2, s * b); beam(DT, [A[0], base(-L / 2) - .03, A[1]], [B[0], base(L / 2) - .03, B[1]], .045, o.aco); }
  for (let i = 0; i <= n; i++) { const u = clamp(-L / 2 + i * 2 * a, -L / 2 + .55, L / 2 - .55), p = P(u, 0), g = H(...p), y = base(u) - .06, A = P(u, -b + .08), B = P(u, b - .08); beam(DT, [A[0], y, A[1]], [B[0], y, B[1]], .05, o.aco);
    for (const s of [-1, 1]) { const q0 = P(u + s * .14, 0), q1 = P(u + s * .5, 0), at = t => [lerp(q0[0], q1[0], t), lerp(g - .1, y, t), lerp(q0[1], q1[1], t)]; beam(DT, at(0), at(1), .075, o.aco); beam(DT, at(.3), at(.46), .083, FITA); const r = P(u, s * b * .5); beam(DT, at(.66), [r[0], y, r[1]], .04, o.aco); }
    bx(p[0], g - .1, p[1], .62, .22, .5, -Math.atan2(uz, ux), rgb(0x8f8b83)); w.addEdge(p[0] - .1, p[1], p[0] + .1, p[1], y, .3); }
  const k = Math.floor((L - .6) / 2.55), hx = Math.atan2(vx, vz); for (const s of [-1, 1]) for (let i = 0; i < k; i++) { const p = P((i - (k - 1) / 2) * 2.55, s * (b * .5 + .1)); w.vagas.push([p[0], p[1], hx + (s > 0 ? Math.PI : 0), o.cheio]); }
}
// pontos ao lado de uma rua, do lado de (lx, lz)
export function aoLado(ok, off, passo, lx, lz, fn, ini = passo / 2) { for (const r of w.roads) { if (!ok(r)) continue; let i = 1; for (let s = ini; s < r.len; s += passo) { while (i < r.pts.length - 1 && r.pts[i].s < s) i++; const a = r.pts[i - 1], b = r.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = clamp((s - a.s) / (b.s - a.s || 1), 0, 1), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k), sd = Math.sign(-tz * (lx - x) + tx * (lz - z)) || 1, d = typeof off === 'function' ? off(r) : off; fn(x - tz * sd * d, z + tx * sd * d, tx, tz, s, r, sd); } } }
export const nome = (r, n) => r.name >= 0 && w.names[r.name] === n;

function feira() {
  w.vagas = w.vagas || []; const u = [.5492, -.8357], CT = [[280.6, 50.1], [295.5, 59.6], [265.2, 76.3], [278.4, 85.2], [248.2, 101.5], [261.7, 110.1], [232.3, 126.4], [245.5, 135.1]];
  for (const [x, z] of CT) cobertura(x, z, u[0], u[1], 22.6, 11.4, 3, { h: 2.5, r: 1.15, lona: LONA, aco: ACO, cheio: .4 });
  const livre = (x, z) => !CT.some(([a, b]) => Math.abs((x - a) * u[0] + (z - b) * u[1]) < 12 && Math.abs(-(x - a) * u[1] + (z - b) * u[0]) < 6.6), rua = r => nome(r, 'Rua do Campo da Feira'), dentro = (x, z) => z > 47 && z < 196 && livre(x, z) && !w.push(x, z, .5).n;
  aoLado(rua, 10.6, 7.2, 240, 100, (x, z) => { if (!dentro(x, z)) return; w.extraTrees.push([x, 14, z, .85 + hash(x, z) * .3]); chao([[x - .6, z - .6], [x + .6, z - .6], [x + .6, z + .6], [x - .6, z + .6]], 2, TERRA, .2); });
  aoLado(rua, 9, 2.4, 240, 100, (x, z, tx, tz) => { if (dentro(x, z)) bx(x, H(x, z) + .1, z, .36, .36, .36, -Math.atan2(tz, tx), rgb(0x3d434b), FT); });
  aoLado(rua, 9.6, 23, 240, 100, (x, z, tx, tz) => { if (dentro(x, z)) poste(x, z, tx, tz); }, 9);
  for (const [x, z] of [[297.4, 77], [290.6, 94.6]]) { const y = H(x, z); w.wbox(x, y - .2, z, 2, 1, 1.05, -Math.atan2(u[1], u[0]), C.branco, 0); w.addEdge(x - .6, z, x + .6, z, y + 1, .5); }
  // casão do telhado vermelho, ao cimo do largo
  { const b = w.B[709]; if (b) { const f = b.F[0], g = b.F[3]; f.cut(DT, 'winS', f.L * .42, f.L * .42 + .8, b.eave - 1.35, b.eave - .7, .034, [1, 1, 1]); g.cut(DT, 'gar2', g.L * .3, g.L * .3 + 2.6, g.gy(g.L * .3 + 1.3), g.gy(g.L * .3 + 1.3) + 2.7, .034, rgb(0x7a4a34)); for (const t of [.62, .84]) g.cut(DT, 'winS', g.L * t, g.L * t + .8, b.eave - 1.7, b.eave - 1.05, .034, [1, 1, 1]); } }
  w.feira = { x: 268, z: 93 };
}
// Baluarte da muralha por trás do Campo da Feira: pedra castanha virada ao largo, reboco velho do lado da Casa Mortuária e casas brancas em cima.
function baluarte() {
  const c = w.bal.reduce((a, p) => [a[0] + p[0] / w.bal.length, a[1] + p[1] / w.bal.length], [0, 0]); chao(w.bal.map(p => { const l = Math.hypot(c[0] - p[0], c[1] - p[1]); return [p[0] + (c[0] - p[0]) / l * .4, p[1] + (c[1] - p[1]) / l * .4]; }), 2, rgb(0xb3a78f), -.12);
  const PEDRA = rgb(0x917b62), REBOCO = rgb(0xcbbca3), th = 1.5, V = [[193.9, 124.5, 40.9], [197.7, 136.8, 39.4], [203.5, 162.6, 38.7], [209.8, 190.5, 38.3], [193, 195.6, 38.3], [172, 202, 38.5], [150, 208.6, 38.3], [141.2, 211.3, 38], [137.1, 206.2, 37.2]];
  for (let i = 0; i + 1 < V.length; i++) { const [ax, az, ay] = V[i], [bx, bz, by] = V[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 6)), nx = -(bz - az) / L, nz = (bx - ax) / L, s = (ax + nx * 9 - c[0]) ** 2 + (az + nz * 9 - c[1]) ** 2 > (ax - nx * 9 - c[0]) ** 2 + (az - nz * 9 - c[1]) ** 2 ? .8 : -.8;
    for (let k = 0; k < n; k++) { const P = t => [lerp(ax, bx, t) + nx * s, lerp(az, bz, t) + nz * s], p = P(k / n), q = P((k + 1) / n), y = lerp(ay, by, (k + .5) / n); w.wallRun(p[0], p[1], q[0], q[1], y, th, i < 4 ? PEDRA : REBOCO, i < 4 ? 8 : 1, { lvl: 0, seed: 1 }); } }
  // balaustrada no terraço da casa por cima do reboco, janelas e chaminés das casas brancas
  const T = w.B[796]; if (T) for (const f of T.F) if (f.L > 2) { w.railRun(f.x(0), f.z(0), f.x(f.L), f.z(f.L), .05, .95, 'balu', 1.2, C.branco, DT, T.eave); f.box(BT, 0, f.L, T.eave + .98, T.eave + 1.1, -.12, .08, C.branco); }
  for (const i of [786, 787, 788, 793]) for (const f of w.B[i]?.F || []) { if (f.L < 2.6 || f.nx < .4 && f.nz < .4) continue; const e = w.B[i].eave, n = f.L > 5 ? 2 : 1; for (let k = 0; k < n; k++) for (const y of [e - 1.75, e - 4.5]) { if (hash(i + k, y) < .28) continue; const u = f.L * (k + .5) / n + (hash(k, i) - .5) * .6; f.cut(DT, hash(i, k + y) < .5 ? 'winB' : 'winS', u - .5, u + .5, y, y + 1.15, .035, [1, 1, 1]); } }
  // ao pé da muralha: faixa de calçada branca e árvores novas
  const f = (x, z, k, e) => { if (!w.push(x, z, .3).n) w.extraTrees.push([x, k, z, e]); };
  for (const [x, z, k, e] of [[212.7, 186, 14, .7], [210.6, 176, 12, .62], [208.4, 166.5, 14, .75], [206.4, 157.5, 14, .7], [204, 148, 12, .6], [201.6, 138, 14, .75], [204, 195.3, 14, .6], [198, 197.4, 14, .5], [190.5, 199.7, 12, .7], [181, 202.4, 6, .75]]) f(x, z, k, e);
  chao([[198.6, 128], [201.5, 127.4], [214.8, 187], [215, 193.5], [185, 202.6], [184.4, 200.2], [211, 192.2]], 3, rgb(0xf0ede4), .2);
}

// Casa Mortuária: volumes baixos brancos com pala larga, parede de xisto a poente, terraço com degraus, sebes e ciprestes
function mortuaria() {
  const b = w.B[812]; if (!b) return; const e = b.eave, XISTO = rgb(0x5a5d60), VID = rgb(0x27323a), CINZA = rgb(0x8f9396), o = b.F[2], s = b.F[3], t = b.F[4], g = s.gy(s.L / 2), yp = Math.max(...[-1, 7.6, 13.4, s.L + .4].flatMap(u => [0, 4.1].map(d => H(s.x(u, d), s.z(u, d))))) + .3;
  for (const f of b.F) f.box(BT, f.L < 6 ? 0 : -.75, f.L < 6 ? f.L : f.L + .75, e - .06, e + .5, -.4, .85, C.branco);
  o.wall(-.03, o.L + .03, g - 1, g - 1, e - .06, e - .06, .05, XISTO, 12); for (const u of [2.4, 6.6, 11.2]) { o.box(DT, u, u + 3, e - 1.55, e - .95, 0, .09, VID); o.box(DT, u - .06, u + 3.06, e - 1.62, e - 1.55, 0, .16, C.branco); }
  s.wall(-.03, 7, g - 1, g - 1, e - .06, e - .06, .05, XISTO, 12); s.sign('h_mort', 2.2, 6.6, yp + .75, yp + .75 + 4.4 * 46 / 420, .09); s.box(DT, 7.6, 12.2, yp, e - .3, 0, .07, VID); for (const u of [8.7, 9.9, 11.1]) s.box(DT, u - .03, u + .03, yp, e - .3, .07, .11, CINZA); s.box(DT, 7.6, 12.2, yp + 2.05, yp + 2.12, .07, .11, CINZA);
  for (const u of [13, 15]) s.box(DT, u, u + 1.8, yp + .1, e - .4, 0, .06, rgb(0xb9bcbc));
  t.wall(.6, t.L - .6, g - .6, g - .6, e - .06, e - .06, .05, rgb(0x5e6163), 14); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) t.box(DT, 1.1 + i * 1.02, 1.45 + i * 1.02, g + .55 + j * .72, g + .9 + j * .72, .05, .075, rgb(0x2a2d2f));
  // terraço a sul, todo ao mesmo nível, com degraus ao meio
  const D = 4.1, a0 = -1, a1 = s.L + .4, m0 = 7.6, m1 = 13.4, P = (u, d) => [s.x(u, d), s.z(u, d)], yT = Math.max(...[a0, m0, m1, a1].flatMap(u => [0, D].map(d => H(...P(u, d))))) + .3, f0 = Math.max(s.gy(m0, D + 1.2), s.gy(m1, D + 1.2)), nd = Math.max(1, Math.ceil((yT - f0) / .17)), dy = (yT - f0) / nd, m = P((a0 + a1) / 2, D / 2);
  w.wbox(m[0], yT - 2, m[1], a1 - a0, 2, D, s.rot, C.branco, 0, { top: 10, tcol: rgb(0xc9c6bd) });
  const mur = (u0, d0, u1, d1) => { const p = P(u0, d0), q = P(u1, d1); w.wallRun(p[0], p[1], q[0], q[1], yT + .2, .28, C.branco, 0, { lvl: 0 }); };
  mur(a0, 0, a0, D); mur(a0, D, m0, D); mur(m1, D, a1, D); mur(a1, D, a1, 0); for (let i = 1; i < nd; i++) s.box(BT, m0 + .14, m1 - .14, f0 - 1, yT - i * dy, D + (i - 1) * .34, D + i * .34, rgb(0xb9b6ae));
  for (const [u0, u1] of [[a0 + .4, m0 - .6], [m1 + .6, a1 - .4]]) { s.box(DT, u0, u1, yT + .42, yT + .48, D - .16, D + .16, rgb(0x3a3d40)); for (let u = u0 + .3; u < u1; u += 1.6) s.box(DT, u, u + .06, yT + .2, yT + .42, D - .04, D + .04, rgb(0x3a3d40)); }
  w.platform([P(a0, 0), P(a1, 0), P(a1, D + nd * .34), P(a0, D + nd * .34)], (x, z) => { const u = (x - s.p[0]) * s.dx + (z - s.p[1]) * s.dz, d = (x - s.p[0]) * s.nx + (z - s.p[1]) * s.nz; if (u < a0 || u > a1 || d < 0) return null; if (d < D) return yT; const k = Math.floor((d - D) / .34) + 1; return u > m0 && u < m1 && k < nd ? yT - k * dy : null; });
  chao([[134.8, 257.4], [146.6, 259.6], [156.6, 254.8], [155.4, 249.8], [149.6, 253], [139, 251.2]], 3, rgb(0x8d8c89), .2);
  // canteiros brancos com sebe ao longo da parede de xisto
  for (const [u, l] of [[4.4, 3.1], [8.1, 3.4]]) { const x = o.x(u, 1.9), z = o.z(u, 1.9); w.wbox(x, H(x, z) - .2, z, l + .5, .62, 1.5, o.rot, C.branco, 0); sebe(x, z, l, 1, 1.15, o.rot); }
  // relvados com sebe à volta
  const ERV = rgb(0x5f8036), jard = (Q, fechado = true) => { chao(Q, 17, ERV, .21); Q.forEach((p, i) => { if (!fechado && i === Q.length - 1) return; const q = Q[(i + 1) % Q.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > .7) sebe((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, L + .25, .9, .62 + hash(p[0], i) * .22, -Math.atan2(q[1] - p[1], q[0] - p[0])); }); };
  jard([[152.4, 226.2], [157.4, 226.6], [162.2, 229.4], [163, 232], [160, 235.6], [153.2, 238.6]]); jard([[157, 245.2], [160.3, 241.2], [166.4, 239.9], [171.5, 241.8], [172.2, 246], [166.8, 250], [160.6, 251.4], [157.4, 249.4]]);
  jard([[129.4, 211.8], [134, 211.2], [139.5, 213.6], [143, 217.4], [136.4, 215.2]]); jard([[143.4, 213.4], [150, 210.6], [159, 208.4], [168.4, 207.6], [167.6, 216], [162, 219.8], [155, 216.4], [147, 217]]);
  for (const Q of [[[121.4, 249.4], [126.4, 253.4], [131, 257]], [[134.2, 258.2], [139.4, 260.6], [146, 260.4], [152, 257.6]]]) for (let i = 0; i + 1 < Q.length; i++) { const [p, q] = [Q[i], Q[i + 1]]; sebe((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) + .3, 1.6, .85, -Math.atan2(q[1] - p[1], q[0] - p[0])); }
  for (const [x, z, k, e] of [[157.9, 247.4, 13, 1.25], [159.2, 248.4, 13, 1.38], [160.8, 238.2, 13, .95], [161.8, 237.3, 13, 1.02], [114, 244.6, 5, 1.2], [122.8, 252.4, 5, 1.2], [133.6, 260.2, 5, 1.25], [143.4, 263.2, 5, 1.2], [154.2, 258.4, 5, 1.1], [170.4, 251.6, 5, 1.2], [165.4, 245.4, 5, 1], [181, 246.2, 5, 1], [147.4, 214, 10, 1.4], [161.2, 213.6, 10, 1.45], [167.2, 210.4, 10, 1.05]]) if (!w.push(x, z, .3).n) w.extraTrees.push([x, k, z, e]);
}

// lado sul do Campo da Feira, ao longo da Estrada das Poças: árvores novas, cubos e postes do lado do largo; arvoredo alto do outro lado
function pocas() {
  const rua = r => nome(r, 'Estrada das Poças'), S = (x, z) => x > 184 && x < 243 && !w.push(x, z, .5).n;
  aoLado(rua, r => r.w / 2 + 2.6, 7.4, 195, 205, (x, z) => { if (!S(x, z)) return; w.extraTrees.push([x, 14, z, .85 + hash(x, z) * .3]); chao([[x - .6, z - .6], [x + .6, z - .6], [x + .6, z + .6], [x - .6, z + .6]], 2, TERRA, .2); });
  aoLado(rua, r => r.w / 2 + 3.6, 2.4, 195, 205, (x, z, tx, tz) => { if (S(x, z)) bx(x, H(x, z) + .1, z, .42, .3, .36, -Math.atan2(tz, tx), rgb(0x3d434b), FT); });
  aoLado(rua, r => r.w / 2 + 3.1, 24, 195, 205, (x, z, tx, tz) => { if (S(x, z)) poste(x, z, tx, tz); }, 15);
  aoLado(rua, r => r.w / 2 + r.sw + 1.3, 6.2, 260, 290, (x, z) => { if (x > 172 && x < 318 && hash(x, z) < .93 && !w.push(x, z, .5).n) w.extraTrees.push([x, hash(z, x) < .55 ? 10 : 5, z, .95 + hash(z) * .4]); }, 2);
  aoLado(rua, r => r.w / 2 + r.sw + 5.2, 7.5, 260, 290, (x, z) => { if (x > 178 && x < 300 && hash(z, x) < .8 && !w.push(x, z, .5).n) w.extraTrees.push([x, hash(x) < .7 ? 10 : 9, z, .8 + hash(z, 3) * .4]); }, 5);
  // lugares de cubo mais escuro, triângulos de pedra branca e pilaretes a sul das coberturas
  const LUG = rgb(0x99978a), BR = rgb(0xf1eee6); for (const Q of [[[217, 153], [223.9, 153.6], [220.6, 185], [214, 184]], [[230.4, 156], [239.4, 156.8], [235, 189.5], [226.2, 189]], [[222.2, 199.4], [228, 205.8], [200.6, 224.4], [193.8, 215.7]], [[187, 205.6], [214.6, 197], [217, 199.8], [190.2, 212.4]], [[173, 207], [181, 204.4], [187, 212.4], [172.6, 219.6]]]) chao(Q, 3, LUG, .2);
  for (const Q of [[[215.6, 139.4], [225, 143.3], [224.4, 150.8], [215.4, 150.2]], [[230.4, 147.9], [239.2, 151.6], [238.8, 154.4], [230.2, 153.2]], [[224.3, 193.8], [234.1, 196.1], [228.9, 204.6], [221.9, 198.4]]]) chao(Q, 3, BR, .205);
  for (let i = 0; i < 17; i++) { const x = 243 - 1.68 * i, z = 152 - 1.1 * i, y = H(x, z); pole(x, y, z, 1, .07, rgb(0x70767a), FT, 7); w.addEdge(x - .05, z, x + .05, z, y + 1, .08); }
  for (const [x, z, h] of [[176, 209.4, .55], [179.2, 214, .55], [184, 209.6, 2.6], [197, 207.4, 2.6], [203.4, 204.6, 2.6], [200, 217.5, .55], [208.6, 211.8, .55], [215.4, 207, .55], [178.4, 229.4, .55], [185, 224.6, .55], [189.6, 233, .55], [217, 160, 1.6], [218.4, 172, 1.6], [232.4, 164, 1.6], [230.6, 180, 1.6]]) w.vagas.push([x, z, h, .5]);
}
// poste alto cor de ferrugem com projetores
function poste(x, z, tx, tz) { const y = H(x, z); pole(x, y, z, 10.2, .11, CASTANHO, DT, 8); w.addEdge(x - .1, z, x + .1, z, y + 10, .12); for (const [h, s] of [[9.9, 1], [9.6, -1], [8.5, 1], [8.2, -1]]) bx(x + tx * .32 * s, y + h, z + tz * .32 * s, .5, .13, .36, -Math.atan2(tz, tx), rgb(0x3a3532)); w.lamps.push([x, y, z, 0, 3]); }

// anel de paredes direitas (para muros redondos com textura)
function anel(x, z, r, y, h, n, col, k, D = .22, a0 = 0, a1 = TAU, o = {}) { const da = (a1 - a0) / n, W = 2 * r * Math.sin(Math.abs(da) / 2) + .04; for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * da, c = Math.cos(a), s = Math.sin(a), R = r - D / 2; w.wbox(x + c * R, y, z + s * R, W, h, D, Math.atan2(-c, -s), col, k, { seed: hash(i, r), ...o }); if (o.dur !== 0) { const p = a - da / 2, q = a + da / 2; w.addEdge(x + Math.cos(p) * r, z + Math.sin(p) * r, x + Math.cos(q) * r, z + Math.sin(q) * r, y + h + (o.mais || 0), .1); } } }

function depositos() {
  const x = 311.8, z = -663.3, R = 12.6; let m = -1e9; for (const p of disco(x, z, R, 24)) m = Math.max(m, H(...p)); const y = m + .75;
  // depósito enterrado: muro de betão manchado, cobertura de erva e vedação
  anel(x, z, R, y - 4, 4.2, 34, BETAO, 1, .35, 0, TAU, { mais: 1.4 }); BT.at(x, z).lathe(x, y, z, [1, .9, .79, .66, .52, .37, .2, 0].map(t => [(R - .3) * t, 1.9 * (1 - t * t) + .02]), 28, ERVA, E(9));
  let q = null; for (let i = 0; i <= 34; i++) { const a = i / 34 * TAU, p = [x + Math.cos(a) * (R - .18), z + Math.sin(a) * (R - .18)]; if (i < 34) pole(p[0], y + .1, p[1], 1.45, .035, rgb(0x5a5c5c), FT, 5); if (q) for (const h of [.55, .95, 1.35, 1.52]) line(p[0], p[1], [q[0], y + h, q[1]], [p[0], y + h, p[1]]); q = p; }
  // casa das válvulas, chaminé de tijolo e anexo
  w.wbox(307.6, y + .8, -663, 5, 3.1, 3, .12, C.branco, 1, { top: 14, tcol: rgb(0xd6d2c8) }); w.wbox(307.6, y + 3.85, -663, 5.3, .14, 3.3, .12, rgb(0xe9e6de)); anel(309.4, -655.4, .85, y - 1, 3.6, 10, rgb(0xb98b70), 4, .2, 0, TAU, { dur: 0 }); DT.at(309.4, -655.4).lathe(309.4, y + 2.55, -655.4, [[.95, 0], [.95, .2], [0, .24]], 12, C.branco, pb);
  // depósito elevado
  { const X = 296, Z = -667, g = H(X, Z), A = 14; anel(X, Z, 1.85, g - 1, 11.2, 14, rgb(0xe2cdb9), 1, .25); BT.at(X, Z).lathe(X, g + 10, Z, [[1.8, 0], [2.5, .55]], 20, rgb(0xd8d2c6), E14); anel(X, Z, 2.5, g + 10.5, 4, 18, rgb(0xefece4), 1, .25, 0, TAU, { dur: 0 }); BT.at(X, Z).lathe(X, g + A + .45, Z, [[2.72, 0], [2.72, .22], [.95, .75], [.95, 1.5], [1.05, 1.5], [0, 1.95]], 20, rgb(0xdedad0), E14); beam(DT, [X + 1.95, g + .4, Z], [X + 1.95, g + 10.4, Z], .03, rgb(0x6b6b69)); w.wbox(X + 3.4, g - .4, Z - 1.2, 1.4, 2.6, 1.4, 0, C.branco, 1); }
  // murete branco com portão, ao longo do passeio da Rua Dom João de Portugal
  let ant = null; aoLado(r => nome(r, 'Rua Dom João de Portugal'), r => r.w / 2 + r.sw + .25, 1.5, x, z, (X, Z, tx, tz) => { const ok = Math.hypot(X - x, Z - z) < 24 && Z < -658.6 && Z > -684; if (ok && ant && Math.hypot(X - ant[0], Z - ant[1]) < 2.4) { if (Math.abs(Z + 670.4) > 1) w.wallRun(ant[0], ant[1], X, Z, .55 + .12 * Math.round(hash(Math.round(Z / 4)) * 2), .24, C.branco, 1); else { chao(disco(X, Z, 1.2, 8), 3, rgb(0xcfc8ba), .2); } } if (ok !== !!ant) { const [a, b] = ok ? [X, Z] : ant; w.wbox(a, H(a, b) - .3, b, .36, 1.25, .36, .3, C.branco, 1); w.wbox(a, H(a, b) + .95, b, .46, .08, .46, .3, rgb(0xd9d3c6), 0); } ant = ok ? [X, Z] : null; }, .7);
  for (const [X, Z, k, e] of [[309.6, -686.4, 10, .85], [313, -680, 6, 1.15], [284.6, -671.7, 10, .85], [298.6, -653.6, 6, 1.2], [325.6, -667.8, 6, .95], [328, -656.6, 6, 1.1], [306.4, -693.6, 10, .9]]) if (!w.push(X, Z, .3).n) w.extraTrees.push([X, k, Z, e]);
}

// cica: palmeira anã de tronco grosso
function cica(x, z, e) { const y = H(x, z), r = w.A.r.lfPalm, G = FT.at(x, z); BT.at(x, z).lathe(x, y - .1, z, [[.24 * e, 0], [.2 * e, .55 * e], [.26 * e, .8 * e], [0, .95 * e]], 8, rgb(0x6b5742), E14); for (let i = 0; i < 18; i++) { const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), up = 1 - i / 18, px = []; let R0 = .1 * e, y0 = y + .85 * e, th = .2 + up * 1.15; for (let j = 0; j <= 3; j++) { px.push([R0, y0, j / 3]); R0 += Math.cos(th) * .46 * e; y0 += Math.sin(th) * .46 * e; th -= .62; } for (let j = 0; j < 3; j++) { const [ra, ya, ta] = px[j], [rb, yb, tb] = px[j + 1], W = .2 * e, P = (R, yy, o) => [x + c * R - s * o, yy, z + s * R + c * o], v = t => lerp(r[1], r[3], t); G.quad(P(ra, ya, -W), P(ra, ya, W), P(rb, yb, W), P(rb, yb, -W), rgb(up > .4 ? 0x8fae62 : 0x71904c), { uv: [r[0], v(ta)] }, { uv: [r[2], v(ta)] }, { uv: [r[2], v(tb)] }, { uv: [r[0], v(tb)] }, [c * .4, .9, s * .4]); } } }
function rotunda() {
  const x = 383.4, z = -33; for (let i = 0; i < 26; i++) { const p = i / 26 * TAU, q = (i + 1) / 26 * TAU; w.wallRun(x + Math.cos(p) * 4.4, z + Math.sin(p) * 4.4, x + Math.cos(q) * 4.4, z + Math.sin(q) * 4.4, .26, .3, rgb(0xb7b3a9), 14); }
  sebe(x + 1, z - 1.7, 3.6, 1.35, .95, 1.047); for (const [a, b, e] of [[-.9, 1.5, 1.05], [-1.6, .2, .9], [.3, 1.1, 1.15]]) cica(x + a, z + b, e);
  for (const a of [.35, 2.4, 4.4]) { const X = x + Math.cos(a) * 3.8, Z = z + Math.sin(a) * 3.8, y = H(X, Z); pole(X, y, Z, .95, .03, rgb(0x9aa0a2), FT, 6); DT.at(X, Z).box(X, y + .62, Z, .42, .42, .03, rgb(0x1f58a8), pb, Math.PI / 2 - a); }
}

// largo redondo da Avenida António Sérgio: bancada branca em círculo com degraus, painéis de seixo e guarda preta
function sergio() {
  const x = 604.1, z = -654.8, y = H(x, z) + .19; chao(disco(x, z, 5.1, 26), 3, rgb(0xb2a898), .2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, c = Math.cos(a), s = Math.sin(a), P = (r, o) => [x + c * r - s * o, z + s * r + c * o]; chao([P(2.5, -.16), P(5.05, -.16), P(5.05, .16), P(2.5, .16)], 6, rgb(0xb59a7c), .206); } chao(disco(x, z, 2.5, 20), 20, rgb(0xb9b2a6), .208);
  const a0 = 2.15, a1 = a0 + 4.6; anel(x, z, 2.75, y - .5, 1.5, 18, C.branco, 0, .3, a0, a1); for (let k = 0; k < 3; k++) anel(x, z, 2.75 + .3 * k, y - .4, .4 + .15 * (3 - k), 6, rgb(0xeeece6), 0, .32, a1 - TAU, a0, { dur: 0 }); anel(x, z, 1.15, y - .3, .62, 12, rgb(0xe4e1d9), 0, .22, 0, TAU);
  const G = []; aoLado(r => nome(r, 'Avenida António Sérgio'), r => r.w / 2 + 1.5, 1.8, x, z, (X, Z) => { if (Math.hypot(X - x, Z - z) < 9.5) G.push([X, Z]); }, .4); G.sort((p, q) => p[1] - q[1]);
  for (let i = 0; i < G.length; i++) { const p = G[i], q = G[i + 1], h = H(...p) + .15; pole(p[0], h, p[1], .95, .028, PRETO, DT, 6); if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 3) { const h2 = H(...q) + .15; for (const t of [.5, .93]) beam(DT, [p[0], h + t, p[1]], [q[0], h2 + t, q[1]], .024, PRETO); w.addEdge(p[0], p[1], q[0], q[1], Math.max(h, h2) + .95, .04); } }
}

function continente() {
  w.vagas = w.vagas || []; for (const [x, z, L, D] of [[-423.7, -308.8, 22, 11.6], [-413.8, -298.6, 18.7, 10.6], [-406.5, -285.8, 18.7, 10], [-401.1, -273.1, 12.7, 7.6]]) cobertura(x, z, .806, -.591, L, D, L > 15 ? 3 : 2, { h: 2.55, r: 1.25, lona: LONAC, aco: rgb(0xe6e8e8), cheio: .5 });
}

// entrada por poente: sebes aparadas, abrunheiros de folha roxa e candeeiros dos dois lados
function n373() {
  const sec = r => r.cls === 'secondary' && r.pts[0].x < -405 && r.pts[0].x > -560 && r.pts[0].z > -235, outra = (x, z, r) => w.roads.some(q => q !== r && q.drive && !sec(q) && q.pts.some(p => Math.hypot(p.x - x, p.z - z) < q.w / 2 + 3.2));
  for (const sd of [-1, 1]) { const lx = sd > 0 ? -900 : 300, lz = sd > 0 ? -900 : 500;
    aoLado(r => sec(r) && r.pts[0].z < -60, r => r.w / 2 + 2.95, 5, lx, lz, (x, z, tx, tz, s, r) => { const i = Math.round(s / 5); if (i % 6 === 4 || Math.hypot(x + 487.6, z + 109.5) < 5.4 || outra(x, z, r) || w.push(x, z, .6).n) return; sebe(x, z, 5.02, .95, .9, -Math.atan2(tz, tx)); if (i % 2 === 0) w.extraTrees.push([x + tx * 1.2, 12, z + tz * 1.2, .82 + hash(x, z) * .3]); });
    aoLado(r => sec(r) && r.pts[0].z < -60, r => r.w / 2 + 1.9, 34, lx, lz, (x, z, tx, tz, s, r, q) => { if (!outra(x, z, r)) w.lamps.push([x, H(x, z), z, Math.atan2(tz * q, -tx * q), 0]); }, sd > 0 ? 8 : 25); }
  for (const sd of [-1, 1]) aoLado(r => r.cls === 'secondary' && r.pts[0].z < 60 && r.pts[0].x < -505 && r.pts[r.pts.length - 1].z > -60, r => r.w / 2 + 3.6, 12.5, sd > 0 ? -900 : 300, sd > 0 ? -900 : 700, (x, z) => { if (hash(x, z) < .78 && !w.push(x, z, .5).n) w.extraTrees.push([x, hash(z, x) < .3 ? 8 : 10, z, .75 + hash(z) * .35]); });
  // entrada da oficina: alcatrão desde o passeio até ao portão
  chao([[-490.6, -108.6], [-487.2, -106.4], [-484.6, -103.4], [-481.3, -108.1], [-484.7, -110.2], [-487.9, -112.5]], 5, rgb(0x8a8780), .07);
  // Posto de Turismo: pinheiro grande e árvores do relvado
  for (const [x, z, k, e] of [[-449, -157, 8, 1.35], [-420.3, -190.9, 10, 1.05], [-427.9, -183.2, 5, 1.1], [-431.3, -143.3, 10, .95]]) if (!w.push(x, z, .4).n) w.extraTrees.push([x, k, z, e]);
}

export function largos() { for (const f of [feira, baluarte, mortuaria, pocas, continente, depositos, rotunda, sergio, n373]) f(); }
