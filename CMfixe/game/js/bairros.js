// Bairros e ruas novas: o que só se percebe a andar no Street View, rua a rua
import { rgb, lerp, hash } from './util.js';
import { COR as C, Fac } from './houses.js';
import { w, H, BT, DT, FT, bx, pole, beam, chao, disco, sebe } from './places.js';
import { aoLado, nome } from './largos.js';

const PAVE = rgb(0xc4c0b7), TERRA = rgb(0x8a7257), TIJOLO = rgb(0x9a6a5c), arv = (x, k, z, e = 1) => { if (!w.push(x, z, .3).n) w.extraTrees.push([x, k, z, e * (.88 + hash(x, z) * .24)]); };
const cova = (x, z, r = .55) => chao([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], 2, TERRA, .2);
const pave = (P, ang) => { const c = Math.cos(ang), s = Math.sin(ang); chao(P, 26, PAVE, .185, p => ({ aA: [p[0] * c + p[1] * s, p[1] * c - p[0] * s, 99, 0], aK: 26 })); };
const outra = (x, z, r, m = 1.2) => w.roads.some(q => q !== r && q.drive && (q.name !== r.name || r.name < 0 && q.cls !== r.cls) && q.pts.some((p, i) => { const o = q.pts[i + 1]; if (!o) return false; const dx = o.x - p.x, dz = o.z - p.z, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x + dx * t - x, p.z + dz * t - z) < q.w / 2 + m; }));

// avenida nova a poente: separador com sebe, passeios de pavê com abrunheiros de folha roxa, ciclovia vermelha e os muros brancos das moradias
function avenidaNova() {
  const meio = z => -354 + Math.max(0, -470 - z) * .245;   // eixo do separador
  const av = r => r.cls === 'tertiary' && r.name < 0 && r.pts.every(p => p.x < -300 && p.x > -380 && p.z < -405 && p.z > -640), E = [[-352.4, -483], [-347.9, -500], [-343.2, -519], [-331.5, -566], [-320.4, -611]];
  for (let i = 0; i + 1 < E.length; i++) { const [a, b] = [E[i], E[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 4), rot = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); if (Math.abs(z + 520) < 5.5) continue; sebe(x, z, L / n + .02, 1.15, .82 + .16 * hash(Math.round(z / 13)), rot); if (hash(z, 7) < .13) arv(x, hash(z) < .5 ? 12 : 10, z, .8); }
    for (let s = 9; s < L; s += 30) { const t = s / L, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); if (Math.abs(z + 520) > 4) for (const q of [0, Math.PI]) w.lamps.push([x, H(x, z), z, rot + q, 0]); } }
  arv(-352.8, 6, -482.2, .8); { const x = -353, z = -480.6, y = H(x, z); bx(x, y + .5, z, .3, 1, .12, 0, rgb(0xe3c02b), FT); for (const k of [.2, .52, .84]) bx(x, y + k, z, .31, .13, .13, 0, rgb(0x1c1d20), FT); }
  for (const lx of [200, -900]) aoLado(av, r => r.w / 2 + 1.75, 9.5, lx, -540, (x, z, tx, tz, s, r, sd) => { if (outra(x, z, r, 1.5) || Math.abs(z + 520) < 4 || w.extraTrees.some(t => Math.hypot(t[0] - x, t[2] - z) < 4)) return; if (r.ow && (lx > 0) !== (x + tz * sd * (r.w / 2 + 1.75) > meio(z))) return; cova(x, z); arv(x, 12, z, .86); }, 4);
  // ciclovia do lado de poente
  { let ant = null; aoLado(av, r => r.w / 2 + 3.55, 2.5, -900, -540, (x, z, tx, tz, s, r, sd) => { if (x + tz * sd * (r.w / 2 + 3.55) > (r.ow ? meio(z) : 1e9)) return; const nx = -tz * .95, nz = tx * .95, q = [[x + nx, z + nz], [x - nx, z - nz]]; if (ant && Math.hypot(x - ant[2], z - ant[3]) < 4 && !outra(x, z, r, 2.9)) chao([ant[0], ant[1], q[1], q[0]], 0, rgb(0xa8584c), .06); ant = [...q, x, z]; }, .2); }
  // passeio largo e muro branco das moradias a nascente
  const D = [[-349.6, -456], [-349.3, -465.7], [-345.4, -473.2], [-342.7, -483.2], [-339, -499], [-335.5, -513.4], [-331.6, -529]], M = [[-346.3, -457.4], [-344.6, -465], [-342.7, -473], [-340.2, -484], [-336.2, -500], [-332.4, -514.5], [-328.7, -529.6]];
  for (let i = 0; i + 1 < D.length; i++) pave([D[i], D[i + 1], M[i + 1], M[i]], Math.atan2(D[i + 1][1] - D[i][1], D[i + 1][0] - D[i][0]));
  const muro = (...P) => { for (let i = 0; i + 1 < P.length; i++) w.wallRun(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 1.95, .22, C.branco, 14, { cap: rgb(0xe6e2d8) }); };
  muro([-338.7, -451.1], [-343.6, -453.2], M[0], M[1], [-343.2, -470.5]); muro([-324.1, -489.4], M[3], M[4], M[5], [-332.25, -515.2]);
}

// Avenida Humberto Delgado: eixo tracejado em cubo branco e estacionamento de tijoleira do lado sul
function delgado() {
  const av = r => nome(r, 'Avenida Humberto Delgado') && r.cls === 'tertiary', longe = (x, z) => w.T.cross.every(c => Math.hypot(c[0] / 10 - x, c[1] / 10 - z) > 4.5), pinta = () => ({ aA: [0, 0, 1, 0], aK: 27 }), B = rgb(0xdedbd2);
  aoLado(av, () => 0, 1.9, 0, 0, (x, z, tx, tz, s, r) => { if (!longe(x, z) || outra(x, z, r, .5)) return; const c = .6, l = .07, P = (a, b) => [x + tx * a - tz * b, z + tz * a + tx * b]; chao([P(-c, -l), P(c, -l), P(c, l), P(-c, l)], 27, B, .07, pinta); });
  let ant = null; aoLado(av, r => r.w / 2 - .92, 2, -120, 0, (x, z, tx, tz, s, r) => { if (x > -101 || x < -246 || x > -198 && x < -146 || !longe(x, z)) { ant = null; return; } const q = [[x - tz * .84, z + tx * .84], [x + tz * .84, z - tx * .84]]; if (ant) chao([ant[0], ant[1], q[1], q[0]], 19, TIJOLO, .072); ant = q; }, .5);
}

// Praceta Macau: placa central de lajetas cinzentas com árvores e arbustos, carros de frente para ela
function macau() {
  const A = [682.6, -494.8], B = [713.4, -454.6], n = [.795, -.606], P = (t, d) => [lerp(A[0], B[0], t) + n[0] * d, lerp(A[1], B[1], t) + n[1] * d], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  chao([P(0, .25), P(1, .25), P(1, 3.3), P(0, 3.3)], 20, rgb(0xb4aea1), .195);
  for (let s = 5; s < L - 1; s += 6.2) { const p = P(s / L, 1.75); cova(p[0], p[1], .5); arv(p[0], 10, p[1], .95); }
  for (const t of [.02, .055, .09]) { const p = P(t, 1.8); sebe(p[0], p[1], 1.7, 2.3, .55 + t, -Math.atan2(B[1] - A[1], B[0] - A[0])); }
  for (let i = 0; i < 11; i++) { const p = P((13.6 + i * 2.62) / L, 6.1); w.vagas.push([p[0], p[1], Math.atan2(-n[0], -n[1]), .8]); }
}

// Rua Bartolomeu Joannes: placa triangular com duas palmeiras altas
function joannes() { for (const [x, z, e] of [[341.6, -885.4, 1.75], [339.6, -872.6, 1.5]]) { chao(disco(x, z, .9, 12), 17, rgb(0x6f8a3c), .2); w.extraTrees.push([x, 4, z, e]); }
  const PD = rgb(0xc9ae88), BR = rgb(0xf1f1ec); for (const [a, c] of [[312.4, 317.2], [318.4, 324.7], [325.9, 332.2], [333.4, 337.3]]) { w.wallRun(a, -878.25, c, -878.35, .82, .22, PD, 8, { cap: rgb(0xe9e4d8), rail: .42 }); w.railRun(a, -878.25, c, -878.35, .82, .42, 'rail2', 1.6, BR); } for (const a of [312.4, 337.3]) { w.wallRun(a, -878.3, a, -874.1, .82, .22, PD, 8, { cap: rgb(0xe9e4d8), rail: .42 }); w.railRun(a, -878.3, a, -874.1, .82, .42, 'rail2', 1.6, BR); } for (const a of [317.2, 324.7, 332.2]) w.railRun(a, -878.3, a + 1.2, -878.3, .04, 1.2, 'gate1', 1.2, BR); }

// Praceta Saramago: azinheiras grandes; parque da Coviran: pimenteiras
function arvores() {
  for (const [x, z, e] of [[-295.4, -368.4, 1.2], [-288.4, -368.6, 1.05], [-281.2, -368.8, 1.25], [-274, -369, 1.1], [-266.9, -369.2, 1.2]]) arv(x, 1, z, e);
  for (const [x, z] of [[464.3, -776.3], [474.3, -776.3], [488.2, -776.3], [505.7, -776.3]]) arv(x, 9, z, .9);
}

// murete com grade preta à frente de uma banda de casas, com um portão por casa e divisórias até à parede
function frente(f, d, casas, h, cor, k, gh = .45) {
  const P = (u, o) => [f.x(u, o), f.z(u, o)], pc = f.L / casas, PR = rgb(0x1b1c1e), cap = rgb(0xd8d2c6);
  for (let i = 0; i < casas; i++) { const a = i * pc, g = a + pc * .5; for (const [p, q] of [[a, g - .55], [g + .55, a + pc]]) { const A = P(p, d), B = P(q, d); w.wallRun(...A, ...B, h, .2, cor, k, { cap, rail: gh }); w.railRun(...A, ...B, h, gh, 'rail2', 1.6, PR); }
    w.railRun(...P(g - .53, d), ...P(g + .53, d), .04, h + gh, 'gate1', 1.06, PR); w.wallRun(...P(a + .1, .02), ...P(a + .1, d), h + .3, .18, C.branco, 0, { cap }); if (i === casas - 1) w.wallRun(...P(f.L - .1, .02), ...P(f.L - .1, d), h + .3, .18, C.branco, 0, { cap }); }
}

// telhado de quatro águas pequeno, de telha
function piramide(x, y, z, m, h, rot, col) {
  const g = BT.at(x, z), c = Math.cos(rot), s = Math.sin(rot), P = (u, v) => [x + u * c + v * s, y, z - u * s + v * c], l = Math.hypot(m, h), at = (u, v) => ({ aF: [u, v, 0, 5], aB: [0, 0, 0, .4] });
  for (const [u, v] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const A = P(u * m - v * m, v * m + u * m), B = P(u * m + v * m, v * m - u * m), n = [(u * c + v * s) * h / l, m / l, (-u * s + v * c) * h / l]; g.tri(A, B, [x, y + h, z], col, at(0, 0), at(2 * m, 0), at(m, l), n); g.tri(B, A, [x, y + h, z], col, at(2 * m, 0), at(0, 0), at(m, l), n); }
}

// Avenida Humberto Delgado a poente: semáforos de braço e a casa comprida com torre, atrás do muro velho
function poente() {
  const PR = rgb(0x1d1f21), VE = rgb(0x38d06a), AP = rgb(0x2b2f31), n = [.233, .973];
  for (const [x, z, s] of [[-257.4, -321.2, 1], [-254.3, -311.6, -1]]) { const y = H(x, z), Q = (o, h) => [x + n[0] * s * o, y + h, z + n[1] * s * o]; pole(x, y, z, 5.2, .085, PR, DT, 8); beam(DT, Q(0, 5.2), Q(.7, 5.75), .075, PR); beam(DT, Q(.7, 5.75), Q(3, 5.95), .07, PR); w.addEdge(x - .1, z, x + .1, z, y + 5, .1);
    for (const [o, h] of [[3, 5.1], [.22, 2.5]]) { const [X, Y, Z] = Q(o, h); bx(X, Y, Z, .34, .98, .34, .235, PR, FT); for (const [j, c] of [[.78, AP], [.49, AP], [.2, VE]]) for (const e of [-1, 1]) bx(X + .973 * .18 * e, Y + j - .11, Z - .233 * .18 * e, .03, .22, .2, .235, c, FT); } }
  const f = w.B[3780]?.F[0]; if (f) { const x = f.x(18, -2.7), z = f.z(18, -2.7), r = -Math.atan2(f.dz, f.dx), y = H(x, z), T = new Fac(w, [f.x(15.4, .05), f.z(15.4, .05)], [f.x(20.6, .05), f.z(20.6, .05)]); w.wbox(x, y - .3, z, 5.2, 8.1, 5.5, r, C.branco, 1); piramide(x, y + 7.75, z, 3, 1.75, r, C.telha); T.cut(DT, 'winD', 2, 3.2, T.gy(2) + 5, T.gy(2) + 6.3, .04, rgb(0x4a3527)); }
}

// Rua de Degolados: árvores grandes, bancos e o depósito baixo com vedação
function degolados() {
  for (const [x, z, e] of [[279.7, -688.4, 1.35], [279.7, -694.3, 1.55], [279.7, -700.6, 1.45], [280.1, -712.9, 1.4], [283.4, -690.4, 1.5], [288.6, -692.6, 1.3], [286.4, -700.4, 1.4], [293.5, -700.8, 1.25]]) { cova(x, z, .8); w.extraTrees.push([x, 10, z, e]); }
  for (const [x, z] of [[283, -697.4], [283, -703.5]]) w.bench(x, z, -Math.PI / 2);
  const B = w.B[2067]; if (B) for (const f of B.F) w.railRun(f.x(0, -.12), f.z(0, -.12), f.x(f.L, -.12), f.z(f.L, -.12), 1.3, 1.25, 'mesh', 1.25, rgb(0x8f9596), DT);
}

function salgueiro() { const f = w.B[3353]?.F[0]; if (!f) return; const d = 6.6; frente(f, d, 5, .72, rgb(0xb9a88c), 8); chao([[f.x(0, 0), f.z(0, 0)], [f.x(f.L, 0), f.z(f.L, 0)], [f.x(f.L, d), f.z(f.L, d)], [f.x(0, d), f.z(0, d)]], 20, rgb(0xb7b1a5)); }

// Avenida dos Combatentes: portão de correr do pátio de gravilha, meio aberto, e as árvores lá dentro
function combatentes() {
  const PR = rgb(0x202224), a = [286.6, -85.8], b = [292.6, -83.6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]], P = (t, d) => [a[0] + u[0] * t + n[0] * d, a[1] + u[1] * t + n[1] * d];
  w.railRun(...P(-4.4, .32), ...P(1.4, .32), .08, 1.95, 'bars', 1.95, PR); for (const t of [-.15, L + .15]) { const [x, z] = P(t, 0); w.wbox(x, w.T0(x, z) - .2, z, .34, 2.4, .34, Math.atan2(-u[1], u[0]), rgb(0x9a978f), 0); }
  for (const [x, z, e] of [[256, -121.5, 1.1], [265.5, -126, 1.25], [276, -121.5, 1.15], [286.5, -117.5, 1.3], [296, -113.5, 1.15], [259, -108, 1], [303.5, -100.5, 1.05]]) w.extraTrees.push([x, 10, z, e]);
}

export function bairros() { for (const f of [avenidaNova, delgado, macau, joannes, arvores, poente, degolados, salgueiro, combatentes]) f(); }
