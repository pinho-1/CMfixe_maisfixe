// O campo a noroeste da vila até Degolados: relevo, EN 371, ribeiro, arvoredo e as ruas da aldeia. Os dados vêm de ferramentas/degolados.py; o que é próprio da aldeia está em degolados.js.
// A estrada tem 63 % do comprimento verdadeiro (7,5 km passam a 4,75 km), com o mesmo feitio. A aldeia está à escala 1:1.
import { THREE, clamp, lerp, hash, Geo } from './util.js';
import { groundMaterial } from './mats.js';
import { C as CA, aguaMat } from './caia.js';

export const N = CA.norte = { on: false }; let J, F, cls, dens, ang, w, X0, Z0, X1, Z1, NX, NZ, CE, tex, n0 = 0;
const de64 = (t, K) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new K(a.buffer); };
export async function leNorte() {
  try {
    [J, tex] = await Promise.all([fetch('data/degolados.json').then(r => { if (!r.ok) throw 0; return r.json(); }), new THREE.TextureLoader().loadAsync('data/degolados.jpg')]);
    ({ x0: X0, z0: Z0, nx: NX, nz: NZ, c: CE } = J); X1 = X0 + NX * CE; Z1 = Z0 + NZ * CE; F = Float32Array.from(de64(J.h, Int16Array), v => v / 50); cls = de64(J.cls, Uint8Array); dens = de64(J.dens, Uint8Array); ang = de64(J.ang, Uint8Array);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; N.o = J.o; N.J = J; N.on = true;
  } catch (e) { console.warn('sem Degolados', e); }
}
export const ligaNorte = W => { w = W; if (N.on) w.semaforos = [[-2632.9, -3218.3], [-2761.3, -3334.4]]; };
// as ruas, casas e passeios da aldeia entram nas mesmas listas que as da vila, no fim delas
export function preparaNorte(T) {
  if (!N.on) return; const nm = T.names.length, no = n0 = T.nodes.length, b0 = N.b0 = T.foraB = T.b.length; N.nm = nm; T.names.push(...J.nomes); T.nodes.push(...J.nos); const g = i => i < 0 ? -1 : nm + i;
  for (const r of J.ruas) T.roads.push([no + r.a, no + r.b, r.c, r.w * 10, r.pav ? 15 : 0, g(r.nm), 0, r.p, r.k, r.cor, 0]);
  T.nums = {}; J.casas.forEach((c, i) => { const en = c[5].map((v, k) => k % 4 ? v : g(v)); T.b.push([c[0], c[1], c[2], c[3], c[4], en]); if (J.vis[i]) T.vis[b0 + i] = J.vis[i]; if (J.nums[i]) T.nums[b0 + i] = J.nums[i]; });
  T.pav.push(...J.pav); T.kerb.push(...J.kerb); T.areas.push(...J.areas); T.trees.push(...J.arv); T.poles.push(...J.postes); T.wires.push(...J.fios);
}
const malha = (x, z) => { let u = clamp((x - X0) / CE, 0, NX - .001), v = clamp((z - Z0) / CE, 0, NZ - .001); const i = u | 0, j = v | 0, o = j * (NX + 1) + i; u -= i; v -= j; const a = F[o], b = F[o + 1], d = F[o + NX + 1], e = F[o + NX + 2]; return u + v < 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); };
N.em = (x, z) => N.on && x >= X0 && x < X1 && z >= Z0 && z < Z1; N.alt = malha;
// o quadrado da aldeia, metro a metro: onde há passeio
const L = 900; let pav, pk; const cel1 = (x, z) => { const i = (x - J.o[0] + 450) | 0, j = (z - J.o[1] + 450) | 0; return i >= 0 && j >= 0 && i < L && j < L ? j * L + i : -1; };
N.pav = (x, z) => { if (!pav || !N.em(x, z)) return 0; const o = cel1(x, z); return o < 0 ? 0 : pav[o]; }; N.piso = (x, z) => N.pav(x, z) ? pk[cel1(x, z)] : 0;
N.enche = (R, kd) => { if (!N.on || !N.em(R[0][0][0], R[0][0][1])) return false; pav ||= new Uint8Array(L * L); pk ||= new Uint8Array(L * L); const bx = J.o[0] - 450, bz = J.o[1] - 450; let a = 1e9, b = -1e9; for (const p of R[0]) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
  for (let j = Math.max(0, Math.floor(a - bz)); j <= Math.min(L - 1, Math.floor(b - bz)); j++) { const z = bz + j + .5, X = []; for (const Q of R) for (let i = 0, n = Q.length; i < n; i++) { const p = Q[i], q = Q[(i + 1) % n]; if ((p[1] > z) !== (q[1] > z)) X.push(p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } X.sort((p, q) => p - q); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.max(0, Math.round(X[k] - bx)); i < Math.min(L, Math.round(X[k + 1] - bx)); i++) { pav[j * L + i] = 1; pk[j * L + i] = kd; } } return true; };
const pisos = []; export const pisoN = (Q, y, min = -1e9) => { const X = Q.map(p => p[0]), Z = Q.map(p => p[1]); pisos.push({ Q, y, min, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z) }); };
N.chao = (x, z, y = 1e9) => { let h = null; for (const p of pisos) if (x > p.a && x < p.b && z > p.c && z < p.d && y > p.min && w.inPoly(x, z, p.Q)) { const q = typeof p.y === 'function' ? p.y(x, z) : p.y; if (q !== null && (h === null || q > h)) h = q; } return h ?? malha(x, z) + (N.pav(x, z) ? .18 : .07); };
// limites: para lá da vila, deste lado, só há este quadrado. Entra-se pela EN 371
N.limita = (q, m, W) => { if (!N.on || q.z >= W.z0 + m || q.x < X0 - 60 || q.x > X1 + 60) return false; const a = X0 + 40 + m, b = X1 - 40 - m; if (q.z >= W.z0) { if (q.x < W.x0) { if (q.x < W.x0 - m - 2) q.z = Math.min(q.z, W.z0 - .01); return q.z < W.z0; } if (q.x > b) { q.z = W.z0 + m; return true; } return true; } q.x = clamp(q.x, a, b); q.z = Math.max(q.z, Z0 + 40 + m); return true; };

// ---------- a estrada entre a vila e a aldeia
export function estradasNorte(rua) {
  if (!N.on) return []; const T = w.T; T.names.push('Estrada Nacional 371'); const e = J.est, r = rua([e.a, n0 + e.b, 'primary', 70, 0, T.names.length - 1, 0, e.p, 0, 8552315, 0], 3e5); r.caia = 1; w.nodes[r.a].cx = 1;
  N.fecha = () => { w.roads.push(r); w.nodes[r.a].e.push(r); w.nodes[r.b].e.push(r); }; return [r];
}
let vias = null; const via = (x, z, m) => {
  if (!vias) { vias = new Map(); for (const r of [...J.ruas, { p: J.est.p, w: 7 }]) for (let i = 0; i + 3 < r.p.length; i += 2) { const [a, b, c, d] = r.p.slice(i, i + 4).map(v => v / 10), n = Math.ceil(Math.hypot(c - a, d - b) / 25) || 1, t = [a, b, c, d, r.w / 2 + .3], ks = new Set(); for (let k = 0; k <= n; k++) for (const u of [-9, 9]) for (const v of [-9, 9]) ks.add(Math.floor((lerp(a, c, k / n) + u) / 50) + ',' + Math.floor((lerp(b, d, k / n) + v) / 50)); for (const k of ks) { let l = vias.get(k); if (!l) vias.set(k, l = []); l.push(t); } } }
  for (const [a, b, c, d, h] of vias.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)) || []) { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - a - dx * t, z - b - dz * t) < h + m) return true; } return false;
};
const limpo = []; export const semMatoN = Q => { const X = Q.map(p => p[0]), Z = Q.map(p => p[1]); limpo.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), Q]); };
N.seco = (x, z, m = 0) => { if (!N.em(x, z)) return false; if (N.pav(x, z) || via(x, z, m)) return true; for (const q of limpo) if (x > q[0] - m && x < q[1] + m && z > q[2] - m && z < q[3] + m && w.inPoly(x, z, q[4])) return true; return N.ald(x, z) && w.push(x, z, .25).n > 0; };
N.ald = (x, z) => Math.abs(x - J.o[0]) < 440 && Math.abs(z - J.o[1]) < 440;

// ---------- terreno e ribeiro
export function terrenoNorte() {
  if (!N.on) return; for (const a of [J.largo, J.junta, J.parque, ...J.areas.filter(a => a[0] === 101 || a[0] === 5).map(a => a[1]).map(q => w.dec(q).flat().map(v => v * 10))]) { const Q = []; for (let i = 0; i < a.length; i += 2) Q.push([a[i] / 10, a[i + 1] / 10]); semMatoN(Q); } const g0 = groundMaterial(tex), P = N.pedacos = [], h = (a, b) => F[clamp(b, 0, NZ) * (NX + 1) + clamp(a, 0, NX)], K = 32;
  for (let cj = 0; cj < NZ; cj += K) for (let ci = 0; ci < NX; ci += K) {
    const pos = [], nor = [], uv = [], W1 = K + 1, V = (i, j, d) => { pos.push(X0 + i * CE, h(i, j) - d, Z0 + j * CE); uv.push(i / NX, 1 - j / NZ); const nx = h(i - 1, j) - h(i + 1, j), nz = h(i, j - 1) - h(i, j + 1), l = Math.hypot(nx, 2 * CE, nz); nor.push(nx / l, 2 * CE / l, nz / l); };
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) V(ci + i, cj + j, 0); const O = []; for (let i = 0; i < K; i++) O.push([i, 0]); for (let j = 0; j < K; j++) O.push([K, j]); for (let i = K; i > 0; i--) O.push([i, K]); for (let j = K; j > 0; j--) O.push([0, j]); const base = pos.length / 3; for (const [i, j] of O) V(ci + i, cj + j, 5);
    const A = [new THREE.Float32BufferAttribute(pos, 3), new THREE.Float32BufferAttribute(nor, 3), new THREE.Float32BufferAttribute(uv, 2)], out = [];
    for (const p of [1, 2]) { const I = []; for (let j = 0; j < K; j += p) for (let i = 0; i < K; i += p) { const o = j * W1 + i; I.push(o, o + W1 * p, o + p, o + (W1 + 1) * p, o + p, o + W1 * p); } for (let k = 0; k < O.length; k += p) { const a = O[k], b = O[(k + p) % O.length], ia = a[1] * W1 + a[0], ib = b[1] * W1 + b[0], sa = base + k, sb = base + (k + p) % O.length; I.push(ia, ib, sa, ib, sb, sa); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', A[0]); g.setAttribute('normal', A[1]); g.setAttribute('uv', A[2]); g.setIndex(I); g.computeBoundingSphere(); const q = new THREE.Mesh(g, g0); q.receiveShadow = p === 1; q.renderOrder = 3; q.visible = false; w.group.add(q); out.push(q); } P.push(out); }
  ribeiro();
}
export const RIB = () => { const R = []; for (let i = 0; i < J.rib.length; i += 2) R.push([J.rib[i] / 10, J.rib[i + 1] / 10]); return R; };
function ribeiro() {
  const g = new Geo({ aD: 1, aR: 3 }), up = [0, 1, 0], B = [1, 1, 1], R = RIB(), q = []; for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5); for (let k = 0; k < n; k++) q.push([lerp(a[0], b[0], k / n) + Math.sin((i * 9 + k) * .55) * .8, lerp(a[1], b[1], k / n) + Math.cos((i * 9 + k) * .43) * .8]); }
  const L = q.map((c, i) => { const a = q[Math.max(0, i - 2)], b = q[Math.min(q.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l; return [-1.5, 0, 1.5].map(d => ({ p: [c[0] - fz * d, malha(c[0], c[1]) + .2, c[1] + fx * d], r: [fx, fz, d], d: d ? .02 : .5 })); });
  for (let i = 0; i + 1 < L.length; i++) { if (via(q[i][0], q[i][1], 2.5)) continue; for (let k = 0; k < 2; k++) { const [a, b, c, d] = [L[i][k], L[i][k + 1], L[i + 1][k + 1], L[i + 1][k]]; g.quad(a.p, b.p, c.p, d.p, B, { aD: a.d, aR: a.r }, { aD: b.d, aR: b.r }, { aD: c.d, aR: c.r }, { aD: d.d, aR: d.r }, up); } }
  const m = N.rio = new THREE.Mesh(g.build(), aguaMat(1)); m.renderOrder = 5; m.visible = false; w.group.add(m);
}
N.ve = (p, view) => { if (!N.on) return; const fora = p.x < X1 + 700 && p.z < Z1 + 700; for (const q of N.pedacos) { const s = q[0].geometry.boundingSphere, d = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius, on = d < view * 1.15 && fora; q[0].visible = on && d < 420; q[1].visible = on && d >= 420; } N.rio.visible = Math.hypot(p.x - J.o[0], p.z - J.o[1]) < 1100; };

// ---------- arvoredo de uma quadrícula de cem metros
let filas = null;
N.arvores = (O, x0, z0, T) => {
  if (!N.on || x0 + T < X0 || x0 > X1 || z0 + T < Z0 || z0 > Z1) return; const cel = (x, z) => { const i = Math.floor((x - X0) / CE), j = Math.floor((z - Z0) / CE); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }, c = (x, z) => { const o = cel(x, z); return o < 0 ? [0, 0, 0] : [cls[o], dens[o] / 255, ang[o] / 255 * Math.PI]; }, poe = (x, z, k, s, m = 1.6) => { if (N.em(x, z) && !w.push(x, z, 1).n && !N.seco(x, z, m)) O.push([x, z, k, s]); };
  const pom = new Map(); for (let a = 6; a < T; a += 12.5) for (let b = 6; b < T; b += 12.5) { const q = c(x0 + a, z0 + b); if (q[0] === 1 || q[0] === 2) pom.set(q[0] + ',' + q[2], q); }
  for (const [k, , an] of pom.values()) { const C1 = Math.cos(an), S = Math.sin(an), e = k === 1 ? 8.5 : 5.6, p = k === 1 ? 6.6 : 3.6, R = 72, cx = x0 + 50, cz = z0 + 50, u0 = cx * C1 + cz * S, v0 = -cx * S + cz * C1; for (let v = Math.ceil((v0 - R) / e) * e; v < v0 + R; v += e) for (let u = Math.ceil((u0 - R) / p) * p; u < u0 + R; u += p) { const h = hash(u * .37, v * .71), x = u * C1 - v * S + (h - .5) * .7, z = u * S + v * C1 + (hash(v, u) - .5) * .4; if (x < x0 || z < z0 || x >= x0 + T || z >= z0 + T || h < .04) continue; const q = c(x, z); if (q[0] === k && q[2] === an) poe(x, z, 0, k === 1 ? .85 + hash(x, z) * .4 : .55 + h * .14, 3); } }
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let n = 0; n < 2; n++) { const X = x0 + a * 12.5, Z = z0 + b * 12.5, h = hash(X * .31 + n * 7, Z * .17), g = hash(Z * .23 + n * 3, X * .41), x = X + h * 12.5, z = Z + g * 12.5, [k] = c(x, z), r = hash(X + n, Z * 1.3);
    if (k === 7) { if (!n && r < .022) poe(x, z, 1, 1.1 + h * .6); else if (n && r < .02) poe(x, z, 22, .5 + h * .5); } else if (k === 3) { if (!n && r < .24) poe(x, z, 1, 1 + h * .7); else if (n && r < .1) poe(x, z, 22, .6 + h * .5); }
    else if (k === 5) { if (r < (n ? .5 : .8)) poe(x, z, g < .3 ? 25 : g < .55 ? 28 : g < .7 ? 26 : g < .82 ? 27 : 20, .75 + h * .5); } else if (k === 6) { if (!n && r < .3) poe(x, z, g < .35 ? 0 : g < .6 ? 3 : g < .8 ? 6 : 22, .8 + h * .5); } }
  // as filas de acácias e freixos dos dois lados da EN 371
  if (!filas) { filas = []; const p = J.est.p; let s = 0; for (let i = 0; i + 3 < p.length; i += 2) { const [a, b, c1, d] = p.slice(i, i + 4).map(v => v / 10), l = Math.hypot(c1 - a, d - b), tx = (c1 - a) / l, tz = (d - b) / l; for (; s < l; s += 11.5) for (const e of [-1, 1]) { const q = i * 31 + s, h = hash(q, e), g = hash(e + 4, q * .7); if (h < .24) continue; const o = e * (5.6 + g * 1.1), t = s + (g - .5) * 4; filas.push([a + tx * t - tz * o, b + tz * t + tx * o, g < .5 ? 21 : g < .86 ? 25 : 22, g < .86 ? .72 + h * .36 : .7]); } s -= l; } for (const [u, v, k, q] of [[136, 172, 21, .95], [145, 190, 21, 1.05], [152.5, 207, 25, 1], [160, 224, 21, .9], [167.5, 243, 21, 1], [175, 262, 25, .95], [183, 283, 21, 1], [112, 176, 27, 1.1], [104, 190, 12, 1.1]]) filas.push([J.o[0] + u, J.o[1] + v, k, q]); }
  for (const [x, z, k, s] of filas) if (x >= x0 && x < x0 + T && z >= z0 && z < z0 + T) poe(x, z, k, s, .7);
};
// planta para o mapa e o radar
export function plantaNorte() {
  if (!N.on) return []; const M = [], cam = a => { const p = new Path2D(); for (let i = 0; i < a.length; i += 2) i ? p.lineTo(a[i] / 10, a[i + 1] / 10) : p.moveTo(a[i] / 10, a[i + 1] / 10); return p; }, G = [[r => ['track', 'footway', 'steps'].includes(r.c), 4, 2.4, '#6a6452'], [r => ['residential', 'unclassified', 'service'].includes(r.c), 7.5, 5.4, '#a3a7a6'], [r => r.c === 'primary', 10, 7.4, '#c2a468']], RU = [...J.ruas, { c: 'primary', p: J.est.p }];
  M.push([cam(J.rib), '#4f87a0', 4]); for (const [q, l] of G) for (const r of RU.filter(q)) M.push([cam(r.p), '#1c2122', l]); for (const [q, , l, c] of G) for (const r of RU.filter(q)) M.push([cam(r.p), c, l]);
  const p = new Path2D(); for (const c of [...J.casas.map(c => c[4]), J.igreja]) { for (let i = 0; i < c.length; i += 2) i ? p.lineTo(c[i] / 10, c[i + 1] / 10) : p.moveTo(c[i] / 10, c[i + 1] / 10); p.closePath(); } M.push([p, '#5e5852']); return M;
}
