// O campo a nascente e a norte da vila, até ao Santuário da Senhora da Enxara: relevo, estrada, rio Xévora e arvoredo. Os dados vêm de ferramentas/enxara.py; o santuário está em enxara.js.
// A estrada tem 63 % do comprimento verdadeiro (9,6 km passam a 6,1 km), com o mesmo feitio. A ponte, o parque e o santuário estão à escala.
import { THREE, clamp, lerp, hash, rgb, Geo } from './util.js';
import { U, groundMaterial } from './mats.js';
import { C as CA, aguaMat } from './caia.js';

export const E = CA.leste = { on: false }; let J, F, L, cls, dens, ang, w, X0, Z0, X1, Z1, NX, NZ, CE, FX0, FZ0, FN, FM, FC, tex, XV = 1400, ZV = -1600;
const de64 = (t, K) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new K(a.buffer); };
export async function leLeste() {
  try {
    [J, tex] = await Promise.all([fetch('data/enxara.json').then(r => { if (!r.ok) throw 0; return r.json(); }), new THREE.TextureLoader().loadAsync('data/enxara.jpg')]);
    ({ x0: X0, z0: Z0, nx: NX, nz: NZ, c: CE, fx0: FX0, fz0: FZ0, fn: FN, fm: FM, f: FC } = J); X1 = X0 + NX * CE; Z1 = Z0 + NZ * CE; F = Float32Array.from(de64(J.h, Int16Array), v => v / 50); L = Float32Array.from(de64(J.fh, Int16Array), v => v / 50); cls = de64(J.cls, Uint8Array); dens = de64(J.dens, Uint8Array); ang = de64(J.ang, Uint8Array);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; E.o = J.o; E.J = J; leMuro(); E.on = true;
  } catch (e) { console.warn('sem Enxara', e); }
}
// À volta do muro alto da Enxara o relevo tem células de 1,56 m e duas alturas: M.a para quem está do lado do largo, M.b do lado do parque
let M = null; function leMuro() {
  if (!J.muro) return; const { i, j, n, k, p } = J.muro, N = n * k; M = { x: X0 + i * CE, z: Z0 + j * CE, c: CE / k, N, n, k, i, j, a: Float32Array.from(de64(J.muro.a, Int16Array), v => v / 50), b: Float32Array.from(de64(J.muro.b, Int16Array), v => v / 50), p: p.map(([u, v]) => [J.o[0] + u, J.o[1] + v]), f: new Uint8Array(n * n), d: new Uint8Array(n * n) };
  for (let v = 0; v <= N; v++) for (let u = 0; u <= N; u++) if (!u || !v || u === N || v === N) M.a[v * (N + 1) + u] = M.b[v * (N + 1) + u] = malha(F, X0, Z0, NX, NZ, CE, M.x + u * M.c, M.z + v * M.c);
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { let d = 0; for (let q = 0; q <= k && !d; q++) for (let r = 0; r <= k; r++) { const o = (v * k + q) * (N + 1) + u * k + r, h = malha(F, X0, Z0, NX, NZ, CE, M.x + (u * k + r) * M.c, M.z + (v * k + q) * M.c); if (Math.abs(M.a[o] - h) > .021 || M.a[o] !== M.b[o]) { d = 1; break; } } if (d) for (const e of [0, 1]) for (const g of [0, 1]) M.f[((v & ~1) + e) * n + (u & ~1) + g] = 1; for (let q = 0; q <= k; q++) for (let r = 0; r <= k; r++) { const o = (v * k + q) * (N + 1) + u * k + r; if (M.a[o] !== M.b[o]) M.d[v * n + u] = 1; } }   // aos pares, para bater certo com a malha de longe
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) if (!M.f[v * n + u]) for (let q = 0; q <= k; q++) for (let r = 0; r <= k; r++) { const o = (v * k + q) * (N + 1) + u * k + r; M.a[o] = M.b[o] = malha(F, X0, Z0, NX, NZ, CE, M.x + (u * k + r) * M.c, M.z + (v * k + q) * M.c); }   // sem frinchas com as células vizinhas
}
E.fino = (x, z) => { if (!M || !E.on) return false; const i = Math.floor((x - M.x) / CE), j = Math.floor((z - M.z) / CE); return i >= 0 && j >= 0 && i < M.n && j < M.n && M.f[j * M.n + i] === 1; };
// distância à linha do muro: positiva do lado do largo
const doMuro = (x, z) => { let b = 1e9, s = 0, m = 0; for (let i = 0; i + 1 < M.p.length; i++) { const [ax, az] = M.p[i], dx = M.p[i + 1][0] - ax, dz = M.p[i + 1][1] - az, l = Math.hypot(dx, dz), t = clamp(((x - ax) * dx + (z - az) * dz) / l / l, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t), q = ((x - ax) * dz - (z - az) * dx) / l; if (d < b - 1e-5 || d < b + 1e-5 && Math.abs(q) > m) { b = Math.min(b, d); m = Math.abs(q); s = q < 0 ? -d : d; } } return s; };
export const ligaLeste = W => { w = W; };
const malha = (H, x0, z0, n, m, c, x, z) => { let u = clamp((x - x0) / c, 0, n - .001), v = clamp((z - z0) / c, 0, m - .001); const i = u | 0, j = v | 0, o = j * (n + 1) + i; u -= i; v -= j; const a = H[o], b = H[o + 1], d = H[o + n + 1], e = H[o + n + 2]; return u + v < 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); };
const fina = (x, z) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1;
E.em = (x, z) => E.on && (x >= XV || z < ZV) && x > -XV;
const degrau = (x, z) => M.d[Math.floor((z - M.z) / CE) * M.n + Math.floor((x - M.x) / CE)] === 1;
E.alt = (x, z) => E.fino(x, z) ? malha(!degrau(x, z) || doMuro(x, z) >= 0 ? M.a : M.b, M.x, M.z, M.N, M.N, M.c, x, z) : fina(x, z) ? malha(F, X0, Z0, NX, NZ, CE, x, z) : malha(L, FX0, FZ0, FN, FM, FC, x, z);
// pisos com altura própria: a ponte, a igreja, os degraus. min: só para quem está acima dessa altura
const pisos = []; export const pisoE = (Q, y, min = -1e9) => { const X = Q.map(p => p[0]), Z = Q.map(p => p[1]); pisos.push({ Q, y, min, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z) }); };
E.chao = (x, z, y = 1e9) => { let h = null; if (x > X0 + 900) for (const p of pisos) if (x > p.a && x < p.b && z > p.c && z < p.d && y > p.min && w.inPoly(x, z, p.Q)) { const q = typeof p.y === 'function' ? p.y(x, z) : p.y; if (q !== null && (h === null || q > h)) h = q; } return h ?? E.alt(x, z) + .07; };
E.agua = (x, z) => { if (!fina(x, z)) return null; const h = E.alt(x, z); return h < J.agua - .05 ? { y: J.agua, fundo: h } : null; };
// limites: deste lado da vila só se passa pelo corredor da estrada
E.limita = (q, m, W) => { if (!E.on) return false; const b = W.x0 + W.size; if (q.x < b - m) return false; const a0 = Z0 + 40 + m, a1 = Z1 - 40 - m; if (q.x <= b && (q.z < a0 || q.z > a1)) { q.x = b - m; q.z = clamp(q.z, W.z0 + m, W.z0 + W.size - m); return true; } q.x = Math.min(q.x, X1 - 40 - m); q.z = clamp(q.z, a0, a1); return true; };

// ---------- estradas
export function estradasLeste(rua) {
  if (!E.on) return []; const n0 = w.nodes.length + (CA.on ? CA.J.nos.length : 0), N = J.nos.map(([x, z]) => ({ x: x / 10, z: z / 10, e: [] })), R = [], T = w.T, TAR = 8552315, VEL = 9800833; T.names.push('Estrada de Ouguela (N 373)', 'Estrada da Senhora da Enxara (CM 1109)', 'Senhora da Enxara'); const nm = T.names.length - 3, no = i => i < 0 ? w.nodes[-1 - i] : N[i], id = i => i < 0 ? -1 - i : n0 + i;
  J.ruas.forEach((r, i) => { const t = r.c === 'track', q = rua([id(r.a), id(r.b), r.c, r.w * 10, 0, t ? -1 : i === 0 ? nm : i < 3 ? nm + 1 : nm + 2, 0, r.p, t ? 2 : i === 0 ? 0 : 5, t ? 0xa8916c : i === 0 ? TAR : i === 1 ? VEL : i === 2 ? 0xb5aa97 : 0x8f8c88, 0, r.vis || null], 2e5 + i); R.push(q); no(r.a).cx = 1; });
  E.fecha = () => { w.nodes.push(...N); for (const r of R) { w.roads.push(r); w.nodes[r.a].e.push(r); if (r.b !== r.a) w.nodes[r.b].e.push(r); } }; return R;
}
// a mais de 1 m de qualquer estrada ou dos sítios limpos
const limpo = []; export const semMatoE = Q => { const X = Q.map(p => p[0]), Z = Q.map(p => p[1]); limpo.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), Q]); };
// a menos de m metros da berma de uma estrada ou caminho
let vias = null; E.via = (x, z, m = 0) => {
  if (!E.on || !fina(x, z)) return false; if (!vias) { vias = new Map(); for (const r of J.ruas) for (let i = 0; i + 3 < r.p.length; i += 2) { const [a, b, c, d] = r.p.slice(i, i + 4).map(v => v / 10), n = Math.ceil(Math.hypot(c - a, d - b) / 25), t = [a, b, c, d, r.w / 2 + .4], ks = new Set(); for (let k = 0; k <= n; k++) for (const e of [-10, 10]) for (const f of [-10, 10]) ks.add(Math.floor((lerp(a, c, k / n) + e) / 50) + ',' + Math.floor((lerp(b, d, k / n) + f) / 50)); for (const k of ks) { let l = vias.get(k); if (!l) vias.set(k, l = []); l.push(t); } } }
  for (const [a, b, c, d, h] of vias.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)) || []) { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - a - dx * t, z - b - dz * t) < h + m) return true; } return false;
};
E.seco = (x, z, m = 0) => {
  if (!E.on || !fina(x, z)) return false; if (E.via(x, z, m)) return true;
  for (const q of limpo) if (x > q[0] - m && x < q[1] + m && z > q[2] - m && z < q[3] + m && w.inPoly(x, z, q[4])) return true; return E.agua(x, z) !== null;
};

// ---------- terreno e rio
export function terrenoLeste() {
  if (!E.on) return; const g0 = groundMaterial(tex), gl = new THREE.MeshLambertMaterial({ color: 0xa3945f }), P = E.pedacos = [];
  const faz = (H, x0, z0, n, m, c, ci, cj, cx, cz, mat, lods, salta) => {
    const pos = [], nor = [], uv = [], h = (a, b) => H[clamp(b, 0, m) * (n + 1) + clamp(a, 0, n)], W = cx + 1, V = (i, j, d) => { pos.push(x0 + i * c, h(i, j) - d, z0 + j * c); uv.push(i / n, 1 - j / m); const nx = h(i - 1, j) - h(i + 1, j), nz = h(i, j - 1) - h(i, j + 1), l = Math.hypot(nx, 2 * c, nz); nor.push(nx / l, 2 * c / l, nz / l); };
    for (let j = 0; j <= cz; j++) for (let i = 0; i <= cx; i++) V(ci + i, cj + j, 0); const O = []; for (let i = 0; i < cx; i++) O.push([i, 0]); for (let j = 0; j < cz; j++) O.push([cx, j]); for (let i = cx; i > 0; i--) O.push([i, cz]); for (let j = cz; j > 0; j--) O.push([0, j]); const base = pos.length / 3; for (const [i, j] of O) V(ci + i, cj + j, c * .4);
    const A = [new THREE.Float32BufferAttribute(pos, 3), new THREE.Float32BufferAttribute(nor, 3), new THREE.Float32BufferAttribute(uv, 2)], out = [];
    for (const p of lods) { const I = []; for (let j = 0; j < cz; j += p) for (let i = 0; i < cx; i += p) { if (salta?.(ci + i, cj + j)) continue; const o = j * W + i; I.push(o, o + W * p, o + p, o + (W + 1) * p, o + p, o + W * p); } if (H === F) for (let k = 0; k < O.length; k += p) { const a = O[k], b = O[(k + p) % O.length], ia = a[1] * W + a[0], ib = b[1] * W + b[0], sa = base + k, sb = base + (k + p) % O.length; I.push(ia, ib, sa, ib, sb, sa); }
      if (!I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', A[0]); g.setAttribute('normal', A[1]); g.setAttribute('uv', A[2]); g.setIndex(I); g.computeBoundingSphere(); const q = new THREE.Mesh(g, mat); q.receiveShadow = p === 1 && mat === g0; q.renderOrder = 3; q.visible = false; w.group.add(q); out.push(q); } if (out.length) P.push(out); };
  for (let j = 0; j < NZ; j += 32) for (let i = 0; i < NX; i += 32) faz(F, X0, Z0, NX, NZ, CE, i, j, 32, 32, g0, [1, 2], M && ((a, b) => E.fino(X0 + (a + .5) * CE, Z0 + (b + .5) * CE))); if (M) remendo(g0);
  const dentro = (i, j) => { const x = FX0 + (i + .5) * FC, z = FZ0 + (j + .5) * FC; return x > X0 && x < X1 && z > Z0 && z < Z1 || Math.abs(x) < 1300 && z > -1500 && z < 1100; }; for (let j = 0; j < FM; j += 30) for (let i = 0; i < FN; i += 28) faz(L, FX0, FZ0, FN, FM, FC, i, j, 28, 30, gl, [1], dentro);
  rio();
}
// ---------- o Xévora. Onde o relevo é miúdo a água segue a forma das margens; daí para a frente é uma fita
let RI = null; const doRio = (x, z) => { let b = 1e9, o = null; for (let i = 0; i + 1 < RI.length; i++) { const [ax, az] = RI[i], dx = RI[i + 1][0] - ax, dz = RI[i + 1][1] - az, l = Math.hypot(dx, dz), t = clamp(((x - ax) * dx + (z - az) * dz) / l / l, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < b) { b = d; const D = q => { const a = RI[Math.max(0, q - 1)], c = RI[Math.min(RI.length - 1, q + 1)], m = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / m, (c[1] - a[1]) / m]; }, p = D(i), q = D(i + 1), fx = lerp(p[0], q[0], t), fz = lerp(p[1], q[1], t); o = { d, fx, fz, la: -(x - ax - dx * t) * fz + (z - az - dz * t) * fx, i, t }; } } return o; };
function rio() {
  RI = []; for (let i = 0; i < J.rio.length; i += 2) RI.push([J.rio[i] / 10, J.rio[i + 1] / 10]); const g = new Geo({ aD: 1, aR: 3 }), y = J.agua, up = [0, 1, 0], B = [1, 1, 1], dentro = (x, z) => M && x > M.x && x < M.x + M.N * M.c && z > M.z && z < M.z + M.N * M.c;
  if (M) { const { N, c, a } = M, W = N + 1, id = new Map(), v = (i, j) => { const o = j * W + i; let n = id.get(o); if (n === undefined) { const x = M.x + i * c, z = M.z + j * c, r = doRio(x, z); id.set(o, n = g.vert([x, y, z], up, B, { aD: Math.max(0, y - a[o]), aR: [r.fx, r.fz, r.la] })); } return n; }; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * W + i; if (Math.min(a[o], a[o + 1], a[o + W], a[o + W + 1]) > y - .005 || doRio(M.x + i * c, M.z + j * c).d > 26) continue; const p = v(i, j), q = v(i, j + 1), s = v(i + 1, j), t = v(i + 1, j + 1); g.idx(p, q, s); g.idx(s, q, t); } }
  const q = []; for (let i = 0; i + 1 < RI.length; i++) { const a = RI[i], b = RI[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12); for (let k = 0; k < n; k++) q.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  const O = [-24, -7, 7, 24], D = [.05, 1.7, 1.7, .05], L = q.map((c, i) => { const a = q[Math.max(0, i - 2)], b = q[Math.min(q.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l; return O.map((d, k) => [[c[0] - fz * d, y, c[1] + fx * d], { aD: D[k], aR: [fx, fz, d * .5] }]); });
  for (let i = 0; i + 1 < L.length; i++) { if (dentro(...q[i]) && dentro(...q[i + 1])) continue; for (let k = 0; k < 3; k++) { const [a, b, c, d] = [L[i][k], L[i][k + 1], L[i + 1][k + 1], L[i + 1][k]]; g.quad(a[0], b[0], c[0], d[0], B, a[1], b[1], c[1], d[1], up); } }
  const m = E.rio = new THREE.Mesh(g.build(), aguaMat(1)); m.renderOrder = 5; m.visible = false; w.group.add(m); if (M) beiraRio();
}
// à beira da água: tufos de caniço e tábua, juncos e pedras. Ficam clareiras de areia, e nada nasce ao pé da ponte
function beiraRio() {
  const alto = (x, z) => malha(M.a, M.x, M.z, M.N, M.N, M.c, x, z), T = [], S = [], pt = [[J.o[0] - 157, J.o[1] + 85.2], [J.o[0] - 131.2, J.o[1] + 54.3]], ponte = (x, z) => { const dx = pt[1][0] - pt[0][0], dz = pt[1][1] - pt[0][1], t = clamp(((x - pt[0][0]) * dx + (z - pt[0][1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - pt[0][0] - dx * t, z - pt[0][1] - dz * t); };
  let s = 0; for (let i = 0; i + 1 < RI.length; i++) { const [ax, az] = RI[i], [bx, bz] = RI[i + 1], l = Math.hypot(bx - ax, bz - az), fx = (bx - ax) / l, fz = (bz - az) / l; for (let u = 0; u < l; u += .42, s++) { const cx = ax + fx * u, cz = az + fz * u; if (cx < M.x + 16 || cz < M.z + 16 || cx > M.x + M.N * M.c - 16 || cz > M.z + M.N * M.c - 16) continue; for (const e of [-1, 1]) {
    let d = 6; while (d < 20 && alto(cx - fz * e * d, cz + fx * e * d) < J.agua) d += .5; const man = hash(Math.floor(s / 26), e * 3 + 5), h = hash(s, e), k = hash(e, s * 1.7), po = o => [cx - fz * e * (d + o) + fx * (k - .5), cz + fx * e * (d + o) + fz * (k - .5)];
    if (h < (man > .52 ? .85 : man > .34 ? .22 : .03)) { const [x, z] = po(-1.5 + k * 2.3); if (ponte(x, z) > 4.2) T.push([x, Math.max(alto(x, z), J.agua - .5) - .05, z, (man > .52 ? .8 : .5) + hash(k, h) * .55, k * 6.28, hash(h, k)]); }
    if (hash(s * .7, e + 9) < .085) { const [x, z] = po(-1.8 + k * 3); if (ponte(x, z) > 2.8) S.push([x, alto(x, z), z, .12 + h ** 3 * .62, k * 6.28, hash(k, s)]); } } } }
  // um tufo: folhas compridas e dobradas, e duas espigas castanhas
  const P = [], N = [], K = [], H = [], I = [], pai = (p, c, h) => { P.push(...p); N.push(p[0] * .5, 1, p[2] * .5); K.push(...c); H.push(h); return P.length / 3 - 1; }; for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .05 + hash(i, 1) * .26, X = Math.cos(a), Z = Math.sin(a), h = 1.25 + hash(i, 2) * .85, o = .10 + hash(i, 3) * .42, q = .021, c = hash(i, 4) < .22 ? [.50, .42, .20] : [.22 + hash(i, 5) * .08, .31 + hash(i, 6) * .07, .10], n = []; for (const [t, f] of [[0, 1], [.45, .95], [.8, .6], [1, 0]]) { const R = r + o * t * t, y = h * (t - .12 * t * t); for (const e of f ? [-1, 1] : [0]) n.push(pai([X * R - Z * q * e * f, y, Z * R + X * q * e * f], c.map(v => v * (.5 + .6 * t)), t)); } I.push(n[0], n[1], n[2], n[1], n[3], n[2], n[2], n[3], n[4], n[3], n[5], n[4], n[4], n[5], n[6]); }
  for (let i = 0; i < 2; i++) { const a = i * 2.1 + 1, R = .10, X = Math.cos(a) * R, Z = Math.sin(a) * R, h = 1.75 + i * .22; for (const [r, y0, y1, c] of [[.007, 0, h, [.30, .33, .14]], [.026, h, h + .20, [.20, .095, .04]]]) for (let k = 0; k < 3; k++) { const p = k / 3 * 6.283, q = (k + 1) / 3 * 6.283, n = [[p, y0], [q, y0], [q, y1], [p, y1]].map(([t, y]) => pai([X + Math.cos(t) * r, y, Z + Math.sin(t) * r], c, y / 2)); I.push(n[0], n[1], n[2], n[0], n[2], n[3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1)); g.setIndex(I);
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz+=aH*aH*.11*vec2(sin(uTime*1.3+instanceMatrix[3].x*.35),cos(uTime*1.1+instanceMatrix[3].z*.3));'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), C = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(); E.beira = [];
  // aos troços de 60 m, para só se desenhar o que está perto
  const grupo = (L, geo, mat, mete, som) => { const D = new Map(); for (const t of L) { const k = Math.floor(t[0] / 60) + ',' + Math.floor(t[2] / 60); if (!D.has(k)) D.set(k, []); D.get(k).push(t); } for (const A of D.values()) { const q = new THREE.InstancedMesh(geo, mat, A.length); A.forEach((t, i) => mete(q, i, t)); q.computeBoundingSphere(); q.castShadow = som; q.receiveShadow = true; q.visible = false; w.group.add(q); E.beira.push(q); } };
  grupo(T, g, m, (q, i, [x, y, z, s, a, h]) => { q.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, a), C.set(s, s * (.85 + h * .35), s))); q.setColorAt(i, col.setRGB(.85 + h * .35, .9 + h * .2, .8 + h * .2)); }, false);
  const pd = new THREE.IcosahedronGeometry(1, 1), pp = pd.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), f = .78 + .34 * hash(Math.round(x * 40), Math.round(y * 40) + Math.round(z * 40) * 1.7); pp.setXYZ(i, x * f, y * f * .62, z * f * .86); } pd.computeVertexNormals();
  grupo(S, pd, new THREE.MeshLambertMaterial({ color: 0xffffff }), (q, i, [x, y, z, s, a, h]) => { q.setMatrixAt(i, M4.compose(V.set(x, y + s * .12, z), Q.setFromAxisAngle(Y, a), C.set(s * (1 + h * .5), s, s))); const v = .065 + h * .085; q.setColorAt(i, col.setRGB(v * 1.08, v, v * .86)); }, true);
}
// o relevo miúdo à volta do muro: a folha de cima e a de baixo acabam as duas na linha do muro, que tapa o degrau
function remendo(mat) {
  const pos = [], nor = [], uv = [], I = [], { N, c, k } = M, W = N + 1, sd = new Float32Array(W * W), id = [new Int32Array(W * W).fill(-1), new Int32Array(W * W).fill(-1)]; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) sd[j * W + i] = [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => { const u = Math.floor((i - a) / k), v = Math.floor((j - b) / k); return u >= 0 && v >= 0 && u < M.n && v < M.n && M.d[v * M.n + u]; }) ? doMuro(M.x + i * c, M.z + j * c) : 1;
  const dados = (s, i, j) => { const H = s ? M.b : M.a, h = (a, b) => H[clamp(b, 0, N) * W + clamp(a, 0, N)], nx = h(i - 1, j) - h(i + 1, j), nz = h(i, j - 1) - h(i, j + 1); return [M.x + i * c, h(i, j), M.z + j * c, nx, 2 * c, nz, sd[j * W + i]]; }, mete = d => { const l = Math.hypot(d[3], d[4], d[5]); pos.push(d[0], d[1], d[2]); nor.push(d[3] / l, d[4] / l, d[5] / l); uv.push((d[0] - X0) / (NX * CE), 1 - (d[2] - Z0) / (NZ * CE)); return pos.length / 3 - 1; }, v = (s, i, j) => { const o = j * W + i; return id[s][o] < 0 ? id[s][o] = mete(dados(s, i, j)) : id[s][o]; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!M.f[(j / k | 0) * M.n + (i / k | 0)]) continue; for (const T of [[[i, j], [i, j + 1], [i + 1, j]], [[i + 1, j], [i, j + 1], [i + 1, j + 1]]]) { const S = T.map(([a, b]) => sd[b * W + a]), cima = S.every(q => q >= 0), baixo = S.every(q => q < 0); if (cima || baixo) { I.push(...T.map(([a, b]) => v(baixo ? 1 : 0, a, b))); continue; }
    for (const s of [0, 1]) { const D = T.map(([a, b]) => dados(s, a, b)), P = [], g = s ? -1 : 1; for (let q = 0; q < 3; q++) { const A = D[q], B = D[(q + 1) % 3]; if (A[6] * g >= 0) P.push(A); if (A[6] * B[6] < 0) { const t = A[6] / (A[6] - B[6]); P.push(A.map((x, e) => x + (B[e] - x) * t)); } } const n = P.map(mete); for (let q = 1; q + 1 < n.length; q++) I.push(n[0], n[q], n[q + 1]); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 3; m.visible = false; w.group.add(m); E.pedacos.push([m]);
}
E.longe = p => E.on && (p.x > XV + 60 || p.z < ZV - 60);
E.perto = (x, z, r) => E.on && x > XV - r && z < Z1 + r;
E.quanto = p => E.on ? Math.max(clamp((p.x - XV + 100) / 700, 0, 1), clamp((ZV + 100 - p.z) / 700, 0, 1)) : 0;
E.ve = (p, view) => { if (!E.on) return; const fora = p.x > XV - 700 || p.z < ZV + 700; for (const q of E.pedacos) { const s = q[0].geometry.boundingSphere, d = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius, on = d < view * 1.15 && fora; q[0].visible = on && (q.length < 2 || d < 420); if (q[1]) q[1].visible = on && d >= 420; } E.rio.visible = p.x > X0 + 700; for (const q of E.beira || []) { const s = q.boundingSphere; q.visible = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius < (view < 700 ? 60 : 130); } };

// ---------- arvoredo de uma quadrícula: olival em linhas, montado, mata do rio e as sebes da estrada
const cel = (x, z) => { const i = Math.floor((x - X0) / CE), j = Math.floor((z - Z0) / CE); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
E.uso = (x, z) => { const k = cel(x, z); return k < 0 ? 0 : cls[k]; };
let sebes = null;
E.arvores = (O, x0, z0, T) => {
  if (!E.on || x0 + T < X0 || x0 > X1 || z0 + T < Z0 || z0 > Z1) return; const c = (x, z) => { const o = cel(x, z); return o < 0 ? [0, 0, 0] : [cls[o], dens[o] / 255, ang[o] / 255 * Math.PI]; }, poe = (x, z, k, s, m = 1.4) => { if (x > X0 + 3 && !w.push(x, z, 1).n && !E.seco(x, z, m)) O.push([x, z, k, s]); };
  const pom = new Set(); for (let a = 6; a < T; a += 12.5) for (let b = 6; b < T; b += 12.5) { const q = c(x0 + a, z0 + b); if (q[0] === 1) pom.add(q[2]); }
  for (const an of pom) { const C1 = Math.cos(an), S = Math.sin(an), e = 8, p = 6.5, R = 72, cx = x0 + 50, cz = z0 + 50, u0 = cx * C1 + cz * S, v0 = -cx * S + cz * C1; for (let v = Math.ceil((v0 - R) / e) * e; v < v0 + R; v += e) for (let u = Math.ceil((u0 - R) / p) * p; u < u0 + R; u += p) { const h = hash(u * .37, v * .71), x = u * C1 - v * S + (h - .5) * .9, z = u * S + v * C1 + (hash(v, u) - .5) * .6; if (x < x0 || z < z0 || x >= x0 + T || z >= z0 + T || h < .05) continue; const q = c(x, z); if (q[0] === 1 && q[2] === an) poe(x, z, 0, .85 + hash(x, z) * .4, 2.6); } }
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let n = 0; n < 2; n++) { const X = x0 + a * 12.5, Z = z0 + b * 12.5, h = hash(X * .31 + n * 7, Z * .17), g = hash(Z * .23 + n * 3, X * .41), x = X + h * 12.5, z = Z + g * 12.5, [k] = c(x, z), r = hash(X + n, Z * 1.3); if (k === 7) { if (!n && r < .012) poe(x, z, 1, 1.1 + h * .5); } else if (k === 3) { if (r < (n ? .05 : .16)) poe(x, z, g < .85 ? 1 : 0, 1 + h * .7); else if (n && r < .12) poe(x, z, 22, .5 + h * .8); } else if (k === 5) { if (r < (n ? .5 : .72)) poe(x, z, g < .34 ? 28 : g < .56 ? 27 : g < .70 ? 26 : g < .84 ? 10 : 20, .75 + h * .55); } }
  // sebes e azinheiras à beira da N 373, mais cerradas do lado poente
  if (!sebes) { sebes = []; for (const r of J.ruas.slice(0, 2)) { let s = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const [a, b, c1, d] = r.p.slice(i, i + 4).map(v => v / 10), l = Math.hypot(c1 - a, d - b), tx = (c1 - a) / l, tz = (d - b) / l; for (let u = 0; u < l; u += 2.6, s += 2.6) for (const f of [-1, 1]) { const h = hash(s, f), t = hash(Math.floor(s / 70), f * 3); if (t > (f > 0 ? .30 : .16) || h > .62) continue; const q = r.w / 2 + 3 + hash(f, s) * 3; sebes.push([a + tx * u - tz * f * q, b + tz * u + tx * f * q, h < .13 ? 1 : h < .2 ? 10 : 20, h < .2 ? .9 + h * 2 : .9 + h * 1.2]); } } } }
  for (const [x, z, k, s] of sebes) if (x >= x0 && x < x0 + T && z >= z0 && z < z0 + T) poe(x, z, k, s, .6);
};
// planta para o mapa e o radar
export function plantaLeste() {
  if (!E.on) return []; const L = [], cam = a => { const p = new Path2D(); for (let i = 0; i < a.length; i += 2) i ? p.lineTo(a[i] / 10, a[i + 1] / 10) : p.moveTo(a[i] / 10, a[i + 1] / 10); return p; }, G = [[r => r.c === 'track', 5, 3, '#6a6452'], [r => r.c === 'unclassified', 7.5, 5.4, '#a3a7a6'], [r => r.c === 'secondary', 10, 7.4, '#c2a468']]; L.push([cam(J.rio), '#4f87a0', 15]);
  for (const [q, l] of G) for (const r of J.ruas.filter(q)) L.push([cam(r.p), '#1c2122', l]); for (const [q, , l, c] of G) for (const r of J.ruas.filter(q)) L.push([cam(r.p), c, l]); for (const p of E.casas || []) { const a = new Path2D(); p.forEach(([x, z], i) => i ? a.lineTo(x, z) : a.moveTo(x, z)); a.closePath(); L.push([a, '#9a7038']); } return L;
}
