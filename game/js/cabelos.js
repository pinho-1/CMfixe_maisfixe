// Cabelo de quem joga, feito de raiz sobre uma cabeça limpa. Não se cola cabelo de outros modelos: mede-se a superfície do crânio de cada cara
// e nascem dela três coisas: fios em camadas (cortes curtos, degradês, caracóis, afro), madeixas (médio, comprido, rabo de cavalo) e cordões (tranças, rastas, coque).
// Medidas em metros, no corpo em repouso. dy e dz contam a partir dos olhos.
import { THREE, TAU, clamp, lerp, hash } from './util.js';
import { sm } from './movimento.js';

const CABECA = 4, PESCOCO = 3, PEITO = 2, NT = 72, NP = 46, FMAX = 2.62;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;

// ---------- pixéis de uma imagem do modelo
export function pixeis(parte, qual) {
  const k = '_px_' + qual; if (parte[k] !== undefined) return parte[k]; const img = parte[qual]?.image; if (!img) return parte[k] = null;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0); return parte[k] = { d: q.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
}
const le = (m, u, v) => { if (!m) return [0, 0, 0]; const x = Math.min(m.w - 1, (((u % 1) + 1) % 1) * m.w | 0), y = Math.min(m.h - 1, (((v % 1) + 1) % 1) * m.h | 0), i = (y * m.w + x) * 4; return [m.d[i], m.d[i + 1], m.d[i + 2]]; };

// ---------- mapa de raios: para cada direção, o ponto mais fora que os triângulos têm. Esfera (cabeça) ou cilindro (pescoço e ombros)
// proj: [x, y, z] -> [a, b] com a em voltas (0..1) e b em 0..1; raio(a, b): origem e direção
function mapa(na, nb, proj, raio, tris) {
  const R = new Float32Array(na * nb).fill(-1), Q = new Array(na * nb), orig = [], dir = []; for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const [o, d] = raio(i / na, j / (nb - 1)); orig.push(o); dir.push(d); }
  for (const T of tris) {
    const [A, B, C] = T.p, q = T.p.map(proj); let a0 = Math.min(q[0][0], q[1][0], q[2][0]), a1 = Math.max(q[0][0], q[1][0], q[2][0]); let b0 = Math.min(q[0][1], q[1][1], q[2][1]), b1 = Math.max(q[0][1], q[1][1], q[2][1]);
    if (a1 - a0 > .5) { const s = q.map(e => e[0] < .5 ? e[0] + 1 : e[0]); a0 = Math.min(...s); a1 = Math.max(...s); } if (T.polo && b0 < .06) { a0 = 0; a1 = 1; b0 = 0; }
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    for (let j = Math.max(0, Math.floor(b0 * (nb - 1)) - 1); j <= Math.min(nb - 1, Math.ceil(b1 * (nb - 1)) + 1); j++) for (let ii = Math.floor(a0 * na) - 1; ii <= Math.ceil(a1 * na) + 1; ii++) {
      const i = ((ii % na) + na) % na, k = j * na + i, o = orig[k], d = dir[k], px = d[1] * e2[2] - d[2] * e2[1], py = d[2] * e2[0] - d[0] * e2[2], pz = d[0] * e2[1] - d[1] * e2[0], det = e1[0] * px + e1[1] * py + e1[2] * pz; if (Math.abs(det) < 1e-12) continue;
      const tx = o[0] - A[0], ty = o[1] - A[1], tz = o[2] - A[2], u = (tx * px + ty * py + tz * pz) / det; if (u < -.001 || u > 1.001) continue; const qx = ty * e1[2] - tz * e1[1], qy = tz * e1[0] - tx * e1[2], qz = tx * e1[1] - ty * e1[0], v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < -.001 || u + v > 1.001) continue;
      const t = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det; if (t > R[k]) { R[k] = t; Q[k] = [T, u, v]; }
    }
  }
  return { R, Q };
}
// enche o que não se sabe com a média do que está à volta, como uma pele esticada
function estica(M, na, nb, sabe, voltas = 260, polo = true) {
  let s = 0, n = 0; for (let k = 0; k < na * nb; k++) if (sabe[k]) { s += M[k]; n++; } const m = n ? s / n : 0; for (let k = 0; k < na * nb; k++) if (!sabe[k]) M[k] = m;
  for (let v = 0; v < voltas; v++) for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const k = j * na + i; if (sabe[k]) continue; const a = M[j * na + (i + 1) % na], b = M[j * na + (i + na - 1) % na], c = M[Math.min(nb - 1, j + 1) * na + i], d = j ? M[(j - 1) * na + i] : polo ? M[(i + (na >> 1)) % na] : M[k + na]; M[k] = (a + b + c + d) / 4; }
  return M;
}
const triangulos = (g, faz) => { const p = g.attributes.position, uv = g.attributes.uv, I = g.index.array, L = []; for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; L.push(faz({ i: t, p: t.map(k => [p.getX(k), p.getY(k), p.getZ(k)]), uv: t.map(k => [uv.getX(k), uv.getY(k)]) })); } return L.filter(Boolean); };

// ---------- a cabeça limpa: superfície do crânio, cor da pele e o que é cara (sem cabelo pintado nem em relevo)
export function cranio(k, h10) {
  if (k._cranio) return k._cranio;
  const eye = k.H.olho, mk = pixeis(k, 'mas'), cor = pixeis(k, 'cor'), C = [0, eye[1] + .018, eye[2] - .092], g = k.P[0].geo[0];
  const pelo = (u, v, x, y, z) => { const dy = y - eye[1], dz = z - eye[2], ax = Math.abs(x); if (k.fem && (dz < -.050 && dy > -.088 || dz < -.066 && dy > -.34 || dy < -.105 && ax > .032 || dy > .030 && dz < -.012 || ax > .052 && dy > -.03 || ax > .049 && dy < -.052 && dy > -.13)) return true; /* a Lídia traz ali restos do cabelo comprido */ if (le(mk, u, v)[0] < 70) return false; return !(dz > -.03 && dy < .046 && ax < .066) && !(dy < -.05 && dz > -.075); };   // sobrancelhas, pestanas e barba não contam
  const cara = triangulos(g, T => { const h = T.i.map((_, q) => pelo(...T.uv[q], ...T.p[q])); T.h = h; T.polo = 1; return h[0] || h[1] || h[2] ? null : T; });
  const proj = c => ([x, y, z]) => { const dx = x - c[0], dy = y - c[1], dz = z - c[2]; return [(Math.atan2(dx, dz) / TAU + 1) % 1, Math.acos(clamp(dy / (Math.hypot(dx, dy, dz) || 1), -1, 1)) / FMAX]; }, dirDe = (a, b) => { const t = a * TAU, f = b * FMAX; return [Math.sin(t) * Math.sin(f), Math.cos(f), Math.cos(t) * Math.sin(f)]; }, raio = (a, b) => [C, dirDe(a, b)];
  const m = mapa(NT, NP, proj(C), raio, cara), n = NT * NP;
  // forma de um crânio sem cabelo (a cabeça rapada h10), posta à medida desta e sem as orelhas
  const e10 = h10.H.olho, S = k.fem ? .955 : 1, orelha = p => Math.abs(p[0]) > .066 && p[1] - eye[1] < .035 && p[1] - eye[1] > -.075 && p[2] - eye[2] < -.055 && p[2] - eye[2] > -.135, T10 = triangulos(h10.P[0].geo[0], T => { T.p = T.p.map(p => [(p[0] - 0) * S, (p[1] - e10[1]) * S + eye[1], (p[2] - e10[2]) * S + eye[2]]); T.polo = 1; return T; });
  const m10 = mapa(NT, NP, proj(C), raio, T10.filter(T => !T.p.every(orelha))), s10 = Array.from(m10.R, r => r > 0); { const D = [...m10.R]; for (let q = 0; q < n; q++) { const [a, b] = [(q % NT) / NT, (q / NT | 0) / (NP - 1)], d = dirDe(a, b), p = [C[0] + d[0] * D[q], C[1] + d[1] * D[q], C[2] + d[2] * D[q]]; if (Math.abs(d[0]) > .72 && p[1] - eye[1] < .035 && p[1] - eye[1] > -.075 && p[2] - eye[2] < -.055 && p[2] - eye[2] > -.135) s10[q] = false; } m10.R.set(estica(D, NT, NP, s10, 200)); }
  // o que se sabe da cara manda; o resto segue o crânio, encostado aos bordos da cara
  const orelhaD = (d, r) => Math.abs(d[0]) > .72 && Math.abs(d[0] * r) > .078, sabe = Array.from(m.R, (r, q) => { if (r <= 0) return false; const d = dirDe((q % NT) / NT, (q / NT | 0) / (NP - 1)); return !orelhaD(d, r) && Math.abs(r - m10.R[q]) < .022; });
  const D = estica(Array.from(m.R, (r, q) => sabe[q] ? r - m10.R[q] : 0), NT, NP, sabe), R = Float32Array.from(D, (d, q) => d + m10.R[q]), fora = Float32Array.from(m.R, (r, q) => r > 0 ? Math.max(r, R[q]) : R[q]);
  // cor da pele: a da cara, espalhada pelo crânio
  const K = [0, 1, 2].map(() => new Float32Array(n)), sc = new Array(n).fill(false); for (let q = 0; q < n; q++) if (sabe[q]) { const [T, u, v] = m.Q[q], w = 1 - u - v, U = T.uv[0][0] * w + T.uv[1][0] * u + T.uv[2][0] * v, W = T.uv[0][1] * w + T.uv[1][1] * u + T.uv[2][1] * v, viz = [q + 1, q - 1, q + NT, q - NT].every(e => sabe[e]); if (viz && le(mk, U, W)[0] < 12) { const c = le(cor, U, W); if (c[0] > 120 && c[0] > c[2] + 14) { sc[q] = true; c.forEach((e, z) => K[z][q] = lin(e / 255)); } } }
  for (const c of K) estica(c, NT, NP, sc, 300);
  const am = (M, a, b) => { a = ((a % 1) + 1) % 1 * NT; b = clamp(b, 0, 1) * (NP - 1); const i = a | 0, j = Math.min(NP - 2, b | 0), u = a - i, v = b - j, q = (I, J) => M[J * NT + I % NT]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  const r = { eye, C, R, fora, sabe, K, dirDe, proj: proj(C), am, h: k.H.j.Neck, k, T10, pelo, orelhaGeo: T10.filter(T => T.p.every(p => { const q = proj(C)(p); return Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]) > am(R, q[0], q[1]) + .0035 && Math.hypot((p[2] - eye[2] + .084 + .22 * (p[1] - eye[1] + .034)) / .034, (p[1] - eye[1] + .034) / .046) < 1 && p[1] - eye[1] > -.068; }) && T.p.every(p => Math.abs(p[0]) > .062 && p[1] - eye[1] < .04 && p[1] - eye[1] > -.075 && p[2] - eye[2] < -.05 && p[2] - eye[2] > -.14)) };
  // tem orelhas próprias? (a Lídia traz o cabelo por cima delas)
  r.temOrelha = cara.filter(T => T.p.every(orelha)).length > 24;
  r.p = (t, f, s = 0, M = R) => { const d = dirDe(t / TAU, f / FMAX), e = am(M, t / TAU, f / FMAX) + s; return V(C[0] + d[0] * e, C[1] + d[1] * e, C[2] + d[2] * e); };
  r.nor = (t, f) => { const e = .06, a = r.p(t + e, f), b = r.p(t - e, f), c = r.p(t, Math.min(FMAX, f + e)), d = r.p(t, Math.max(.002, f - e)), n = c.sub(d).cross(a.sub(b)); if (n.lengthSq() < 1e-12) return V(0, 1, 0); n.normalize(); const o = dirDe(t / TAU, f / FMAX); return n.x * o[0] + n.y * o[1] + n.z * o[2] < 0 ? n.negate() : n; };
  // o mesmo, mas a passar para a direção do pescoço abaixo das orelhas, igual em todas as peças, para a luz não mudar de uma para a outra
  r.lisa = (t, f, p) => { const a = sm(eye[1] - .030, eye[1] - .058, p[1]), n = r.nor(t, f); return a ? n.lerp(V(p[0], 0, p[2] - r.h[2] - .012).normalize().setY(.15), a).normalize() : n; };
  // a que distância do eixo está o crânio, à altura y
  r.largo = (t, y) => { let a = null; for (let f = 1.2; f < FMAX; f += .06) { const p = r.p(t, f); if (a && p.y <= y) { const u = (a.y - y) / ((a.y - p.y) || 1); return Math.hypot(lerp(a.x, p.x, u), lerp(a.z, p.z, u) - (r.h[2] + .012)); } a = p; } return 0; };
  // cor média da pele junto ao cabelo, para esbater a linha da testa
  { let n = 0; const c = [0, 0, 0]; for (let q = 0; q < NT * 20; q++) if (sc[q]) { n++; K.forEach((M, z) => c[z] += M[q]); } r.tom = new THREE.Color(...(n ? c.map(e => e / n) : [.5, .3, .2])); }
  r.pele = (t, f) => K.map(M => am(M, t / TAU, f / FMAX)); return k._cranio = r;
}

// ---------- malha com esqueleto; raiz e fio só para o cabelo
export class Malha {
  constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.f = []; this.u = []; this.j = []; this.w = []; this.i = []; }
  v(p, n, { c = [1, 1, 1], r = [0, 0, 0], f = [0, 1, 0], u = [0, 0], o = [CABECA, 1, 0, 0] } = {}) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(...c); this.r.push(...r); this.f.push(f[0], f[1], f[2] || 0); this.u.push(...u); this.j.push(o[0], o[2], 0, 0); this.w.push(o[1], o[3], 0, 0); return this.p.length / 3 - 1; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() { const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('uv', this.u, 2); A('raiz', this.r, 3); A('fio', this.f, 3); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.j), 4)); A('skinWeight', this.w, 4); g.setIndex(this.i); return g; }
}
// a que ossos se prende um ponto a esta altura: cabeça em cima, peito abaixo do pescoço
const liga = (K, y) => { const a = sm(K.h[1] + .05, K.h[1] - .07, y); return a <= 0 ? [CABECA, 1, 0, 0] : a >= 1 ? [PEITO, 1, 0, 0] : [CABECA, 1 - a, PEITO, a]; };

// Junto ao sítio onde a cara acaba e começa o crânio, a cor, o relevo e a superfície da cara passam aos poucos para os do crânio: sem isto via-se uma costura, como uma cicatriz.
// pele: cor do crânio nesse ponto e quanto fica da cara (1 = toda)
function esbate(K, r, g) {
  const k = K.k;
  const p = g.attributes.position, uv = g.attributes.uv, I = g.index.array, N = p.count, H = [], G = new Map(), Q = .04, chave = (x, y, z) => (Math.floor(x / Q) + 50) * 10000 + (Math.floor(y / Q)) * 100 + Math.floor(z / Q) + 50;
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]]; for (const [u, v, w] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.34, .33, .33]]) { const f = (o, q) => o[q](a) * u + o[q](b) * v + o[q](c) * w, x = f(p, 'getX'), y = f(p, 'getY'), z = f(p, 'getZ'); if (y > K.h[1] - .06 && K.pelo(f(uv, 'getX'), f(uv, 'getY'), x, y, z)) { const k = chave(x, y, z), l = G.get(k) || G.set(k, []).get(k); if (!l.some(e => Math.abs(e[0] - x) + Math.abs(e[1] - y) + Math.abs(e[2] - z) < .003)) l.push([x, y, z]); } } }
  const P = new Float32Array(p.array), M = new Float32Array(N * 3), A = new Float32Array(N * 4), n = g.attributes.normal, t = V(); for (let i = 0; i < N; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let d = 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const e of G.get(chave(x + a * Q, y + b * Q, z + c * Q)) || []) d = Math.min(d, Math.hypot(e[0] - x, e[1] - y, e[2] - z));
    const dy = y - K.eye[1], dz = z - K.eye[2], olho = sm(-.038, -.024, dz) * sm(-.030, -.018, dy) * sm(.040, .030, dy) * (k.fem ? sm(.056, .049, Math.abs(x)) : 1); let w = (1 - sm(.015, .038, d)) * (1 - olho); const q = K.proj([x, y, z]), D = Math.hypot(x - K.C[0], y - K.C[1], z - K.C[2]), R = K.am(K.R, q[0], q[1]), longe = Math.abs(D - R), ore = Math.abs(x) > .06 ? sm(.004, .010, D - R) : 0;
    K.K.forEach((c, j) => A[i * 4 + j] = K.am(c, q[0], q[1])); A[i * 4 + 3] = 1 - w * (1 - .75 * ore); t.fromBufferAttribute(n, i).normalize(); if (longe < .010 && q[1] < .97) { const e = w * (1 - ore), s = lerp(D, R - .0004, e) / D; P[i * 3] = K.C[0] + (x - K.C[0]) * s; P[i * 3 + 1] = K.C[1] + (y - K.C[1]) * s; P[i * 3 + 2] = K.C[2] + (z - K.C[2]) * s; t.lerp(K.lisa(q[0] * TAU, q[1] * FMAX, [x, y, z]), e).normalize(); } else if (y < K.eye[1] - .06) t.lerp(K.lisa(q[0] * TAU, FMAX * .97, [x, y, z]), w * (1 - ore)).normalize(); t.toArray(M, i * 3);
  }
  r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(M, 3)); r.setAttribute('pele', new THREE.BufferAttribute(A, 4)); return r;
}

// ---------- cara sem cabelo (o triângulo que é todo cabelo sai; o resto corta-se no desenho) e crânio por baixo
export function cabecaLimpa(k, h10) {
  if (k._limpa) return k._limpa; const K = cranio(k, h10), caras = k.P[0].geo.map(g => { const r = g.clone(), I = g.index.array, L = [], p = g.attributes.position, uv = g.attributes.uv, h = i => K.pelo(uv.getX(i), uv.getY(i), p.getX(i), p.getY(i), p.getZ(i)); for (let i = 0; i < I.length; i += 3) if (!(h(I[i]) && h(I[i + 1]) && h(I[i + 2]))) L.push(I[i], I[i + 1], I[i + 2]); r.setIndex(L); return esbate(K, r, g); });
  const m = new Malha(), id = []; for (let j = 0; j < NP; j++) for (let i = 0; i < NT; i++) { const t = i / NT * TAU, f = Math.max(.002, j / (NP - 1) * FMAX), p = K.p(t, f, K.sabe[j * NT + i] ? -.0022 : -.0006), y = p.y; const a = sm(K.eye[1] - .075, K.eye[1] - .16, y); id.push(m.v(p, K.lisa(t, f, [p.x, p.y, p.z]), { c: K.pele(t, f), o: [CABECA, 1 - a, PESCOCO, a] })); }
  for (let j = 0; j < NP - 1; j++) for (let i = 0; i < NT; i++) { const a = j * NT + i, b = j * NT + (i + 1) % NT, c = a + NT, d = b + NT; let fundo = true; for (let u = -2; u < 4 && fundo; u++) for (let v = -2; v < 4; v++) { const J = j + v; if (J >= 0 && J < NP && !K.sabe[J * NT + (i + u + NT) % NT]) { fundo = false; break; } } if (!fundo && m.p[id[c] * 3 + 1] > K.eye[1] - (k.fem ? Math.abs(i / NT * TAU - Math.PI) > 1.15 ? .105 : .066 : .098)) m.q(id[a], id[c], id[d], id[b]); }
  if (!K.temOrelha) for (const T of K.orelhaGeo) { const q = T.p.map(p => V(p[0] * .985, p[1], p[2])), n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize(), t = Math.atan2(q[0].x, q[0].z - K.C[2]), c = K.pele(t, 1.5).map((e, i) => e * [1, .93, .9][i]), v = q.map(p => m.v(p, n, { c })); m.i.push(...v); }
  const g = m.geo(); return k._limpa = { caras, cranio: [g, g, g] };
}

// a cara sem as orelhas, para as não ver a furar a ski mask
export function semOrelhas(k, G) { const e = k.H.olho; return k._semOrelhas ||= G.map(g => { const r = g.clone(), I = g.index.array, p = g.attributes.position, o = i => Math.abs(p.getX(i)) > .058 && p.getZ(i) - e[2] < -.045 && p.getY(i) - e[1] > -.095, L = []; for (let i = 0; i < I.length; i += 3) if (!(o(I[i]) && o(I[i + 1]) && o(I[i + 2]))) L.push(I[i], I[i + 1], I[i + 2]); r.setIndex(L); return r; }); }

// ---------- pescoço e ombros à volta de um corpo: superfície de fora por altura e direção, para o cabelo cair por cima e para tapar a nuca
const BA = 48, BB = 30;
export function ombros(k, c, h10) {
  const id = '_omb_' + c.id; if (k[id]) return k[id]; const K = cranio(k, h10), y0 = K.h[1] - .24, y1 = K.eye[1] - .05, z0 = K.h[2] + .012, proj = ([x, y, z]) => [(Math.atan2(x, z - z0) / TAU + 1) % 1, (y - y0) / (y1 - y0)], raio = (a, b) => [[0, lerp(y0, y1, b), z0], [Math.sin(a * TAU), 0, Math.cos(a * TAU)]];
  const corpo = triangulos(c.P[0].geo[0], T => T.p.some(p => p[1] > y0 - .03) ? T : null), cara = triangulos(k.P[0].geo[0], T => T.p.some(p => p[1] < y1 + .03) && !T.i.some((_, q) => K.pelo(...T.uv[q], ...T.p[q])) ? T : null), m = mapa(BA, BB, proj, raio, [...corpo, ...cara]), sabe = Array.from(m.R, r => r > 0), R = estica([...m.R], BA, BB, sabe, 200, false);
  const am = (t, y) => { const a = ((t / TAU % 1) + 1) % 1 * BA, b = clamp((y - y0) / (y1 - y0), 0, 1) * (BB - 1), i = a | 0, j = Math.min(BB - 2, b | 0), u = a - i, v = b - j, q = (I, J) => R[J * BA + I % BA]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  const r = { y0, y1, z0, am, empurra(p, s) { if (p.y > y1 || p.y < y0) return p; const t = Math.atan2(p.x, p.z - z0), d = Math.hypot(p.x, p.z - z0), e = am(t, p.y) + s; if (d < e) { p.x *= e / d; p.z = z0 + (p.z - z0) * e / d; } return p; } };
  const g = new Malha(), gola = [], P = []; for (let j = 0; j < BB; j++) for (let i = 0; i < BA; i++) { const t = i / BA * TAU, y = lerp(y0, y1, j / (BB - 1)), a = sm(K.h[1] + .03, K.h[1] - .04, y), at = Math.abs(t > Math.PI ? t - TAU : t), kr = K.largo(t, y), mist = sm(y1 - (k.fem ? .045 : .085), y1 - (k.fem ? .004 : .02), y) * sm(1.3, 1.7, at); let e = R[j * BA + i] - .003; if (k.fem && !sabe[j * BA + i]) e = Math.min(e, .053 + .05 * sm(K.h[1] + .005, K.h[1] - .09, y)); if (kr) e = lerp(e, kr - .001, mist); P.push(g.v(V(Math.sin(t) * e, y, z0 + Math.cos(t) * e), V(Math.sin(t), .15, Math.cos(t)), { c: (q => K.K.map(M => K.am(M, q[0], q[1])))(K.proj([Math.sin(t) * e, y, z0 + Math.cos(t) * e])), o: [PESCOCO, 1 - a, PEITO, a] })); }
  for (let j = 0; j < BB - 1; j++) for (let i = 0; i < BA; i++) { const y = lerp(y0, y1, j / (BB - 1)); if (y < K.h[1] - .10) continue; let falta = false; for (let u = -1; u < 3; u++) for (let v = -1; v < 3; v++) { const J = j + v; if (J >= 0 && J < BB && !sabe[J * BA + (i + u + BA) % BA]) falta = true; } if (falta && !(y < K.h[1] - .028 && Math.abs(i / BA * TAU - Math.PI) > 1.5)) (y < K.h[1] - (k.fem ? .004 : .028) && Math.abs(i / BA * TAU - Math.PI) < 1.5 ? gola : g.i).push(P[j * BA + i], P[j * BA + (i + 1) % BA], P[(j + 1) * BA + (i + 1) % BA], P[j * BA + i], P[(j + 1) * BA + (i + 1) % BA], P[(j + 1) * BA + i]); if (0) g.q(P[j * BA + i], P[j * BA + (i + 1) % BA], P[(j + 1) * BA + (i + 1) % BA], P[(j + 1) * BA + i]); }
  // forro: pele um dedo abaixo da superfície, a toda a volta, para não se ver a rua entre o pescoço e a gola
  { const F = [], n = 9; for (let j = 0; j <= n; j++) for (let i = 0; i < BA; i++) { const t = i / BA * TAU, y = lerp(K.h[1] - .085, K.h[1] + .03, j / n), a = sm(K.h[1] + .03, K.h[1] - .04, y), e = Math.min(Math.max(.03, Math.min(am(t, y), am(t, y + .012), am(t, y - .008)) - .009), (k.fem ? .046 + .11 * sm(K.h[1] - .004, K.h[1] - .060, y) : .062 + .12 * sm(K.h[1] + .002, K.h[1] - .050, y))), q = K.pele(t, 2.3).map(v => v * .82); F.push(g.v(V(Math.sin(t) * e, y, z0 + Math.cos(t) * e), V(Math.sin(t), .3, Math.cos(t)).normalize(), { c: q, o: [PESCOCO, 1 - a, PEITO, a] })); } for (let j = 0; j < n; j++) for (let i = 0; i < BA; i++) { const a = j * BA + i, b = j * BA + (i + 1) % BA; const at = Math.min(i, BA - i) / BA * TAU; (at > 1.64 && j / n * .115 < .060 ? gola : g.i).push(F[a], F[b], F[b + BA], F[a], F[b + BA], F[a + BA]); } }
  const tres = q => [q, q, q]; r.nuca = g.i.length ? tres(g.geo()) : null; if (gola.length) { const q = g.geo().clone(); q.setIndex(gola); r.gola = tres(q); } /* a gola que falta atrás tem a cor da roupa */ return k[id] = r;
}

// ---------- onde nasce cabelo: 0 fora, 1 dentro, com o bordo esbatido. Testa, têmporas, patilhas, à volta da orelha e nuca
export function nasce(K, p, recuo = 0) {
  const ax = Math.abs(p.x), dy = p.y - K.eye[1], dz = p.z - K.eye[2], T = [[-.034, -.043], [.004, -.041], [.030, -.032], [.048, -.014], [.061, .008], [.070, .04]], oz = K.k.fem ? -.084 : -.080; let zf = oz - .026; if (dy > -.034) { zf = .06; for (let i = 0; i < T.length - 1; i++) if (dy < T[i + 1][0]) { zf = lerp(T[i][1], T[i + 1][1], sm(T[i][0], T[i + 1][0], dy)); break; } } zf -= recuo;
  let s = (zf - dz) / .009; if (ax > .045) { const u = (dz - oz + .22 * (dy + .034)) / .0275, v = (dy + .034) / .040, o = Math.hypot(u, v); s = Math.min(s, (o - 1) * 3.2); if (dy < -.034 && dz > oz - .012) s = Math.min(s, -1); } s = Math.min(s, (dy + .080 + .010 * Math.cos(p.x * 60)) / .018); return sm(-.1, 1, s);
}

// ---------- fios em camadas. S.c(p, K): [comprimento, densidade, penteado (V), grossura]; S.f: fios por metro
function camadas(m, K, S, nt, np, nc, tapa) {
  const G = [], fm = 2.25; for (let j = 0; j <= np; j++) for (let i = 0; i <= nt; i++) { const t = i / nt * TAU - Math.PI, f = Math.max(.004, j / np * fm), p = K.p(t, f, .0004), n = K.nor(t, f), q = S.c({ x: p.x, dy: p.y - K.eye[1], dz: p.z - K.eye[2], t, f }, K, n), d = nasce(K, p, S.recuo || 0) * q[1]; let l = q[0]; if (tapa) l = Math.min(l, .003); if (l > .012 && p.y - K.eye[1] < .035 && p.z - K.eye[2] > -.092) l = lerp(.010, l, sm(-.066, -.095, p.z - K.eye[2])); l *= sm(0, .55, nasce(K, p, S.recuo || 0)); G.push({ p, n, l, d, w: q[2] || V() }); }
  for (let c = 0; c < nc; c++) { const h = nc > 1 ? c / (nc - 1) : 0, I = G.map(g => { const s = g.l * h, p = g.p.clone().addScaledVector(g.n, s * (S.alto ?? 1)).addScaledVector(g.w, g.l * h ** 1.6); if (S.onda) { const a = S.onda * h; p.x += Math.sin(g.p.y * 240 + g.p.z * 190 + h * 5) * a; p.y += Math.sin(g.p.x * 230 + g.p.z * 210 + h * 4) * a * .7; p.z += Math.sin(g.p.x * 200 + g.p.y * 220 + h * 6) * a; } return m.v(p, g.n, { r: [g.p.x * S.f, g.p.y * S.f, g.p.z * S.f], f: [h, g.l < .0004 && c ? 0 : g.d, S.ponta ?? .26] }); });
    for (let j = 0; j < np; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + 1, d = a + nt + 1, e = d + 1; if (G[a].d + G[b].d + G[d].d + G[e].d < .02) continue; m.q(I[a], I[d], I[e], I[b]); } }
}
// ---------- madeixas: folhas de cabelo que seguem o crânio e caem a direito. o: { t0, t1 (direção, 0 à frente), f0, fim(t): altura onde acabam, sai, camadas, abre, onda, franja }
function madeixas(m, K, O, o, nu, nv, nc) {
  for (let c = 0; c < nc; c++) { const e = o.sai * (.25 + .75 * (c + 1) / nc), P = []; for (let i = 0; i <= nu; i++) {
      const t = lerp(o.t0, o.t1, i / nu), L = []; let f = o.f0, larg = 0; const fim = o.fim(Math.abs(t)) + (c - nc / 2) * .006 * (o.escada || 1); for (; f < 2.4; f += .07) { const p = K.p(t, f, e * sm(o.f0, o.f0 + 1.15, f) + .001), h = Math.hypot(p.x, p.z - K.C[2]); if (!o.franja && h < larg - .0005 && f > 1.25) break; larg = Math.max(larg, h); L.push(p); if (p.y < fim) break; }
      if (!o.franja) { const u = L.at(-1).clone(), k = (o.abre || 0); let y = u.y; const costas = Math.abs(((t % TAU) + TAU) % TAU - Math.PI) < 1.18; while (y > fim) { y -= .016; const a = (u.y - y), p = V(u.x * (1 - (.2 + k) * a), y, u.z + .10 * a * (u.z < K.C[2] ? 1 : 0)); if (O && y < O.y1) { const d = () => O.am(Math.atan2(p.x, p.z - O.z0), y) + .011 + e * .5 - Math.hypot(p.x, p.z - O.z0); if (d() > .030 && !costas) break; for (let z = 0; z < 60 && d() > 0; z++) p.z -= .003; } L.push(p); } }
      const s = [0]; for (let q = 1; q < L.length; q++) s.push(s[q - 1] + L[q].distanceTo(L[q - 1])); const tot = s.at(-1) || 1; for (let j = 0; j <= nv; j++) { const a = j / nv * tot; let q = 1; while (q < L.length - 1 && s[q] < a) q++; const p = L[q - 1].clone().lerp(L[q] || L[q - 1], clamp((a - s[q - 1]) / ((s[q] - s[q - 1]) || 1), 0, 1)); if (o.onda) { const g = o.onda * sm(.2, 1, j / nv), z = t * 9 + c * 1.7; p.x += Math.sin(a * 75 + z) * g; p.z += Math.cos(a * 68 + z * 1.3) * g; } if (o.lado) p.x += o.lado * sm(.1, 1, j / nv); P.push(p); } }
    const N = (i, j) => { const at = (a, b) => P[clamp(a, 0, nu) * (nv + 1) + clamp(b, 0, nv)], n = at(i, j + 1).clone().sub(at(i, j - 1)).cross(at(i + 1, j).clone().sub(at(i - 1, j))).normalize(), p = at(i, j); return n.x * p.x + n.z * (p.z - K.C[2]) < 0 ? n.negate() : n; }, id = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = P[i * (nv + 1) + j], arco = lerp(o.t0, o.t1, i / nu) * .095, b = Math.min(i, nu - i) / nu; id.push(m.v(p, N(i, j), { r: [arco * (o.fios || 620), c + 1, o.franja ? .5 : 1], f: [j / nv, (c === 0 ? 1 : .8) * sm(0, .05, b + .012)], o: liga(K, p.y) })); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; m.q(id[a], id[a + 1], id[a + nv + 2], id[a + nv + 1]); } }
}
// ---------- cordões: tubos por uma linha de pontos. raio(v), entrancado: gomos por metro
export function cordao(m, K, L, raio, { gomos = 0, lados = 7, fios = 5, cor = 1, liso = 0 } = {}) {
  const N = L.length; let s = 0, u = null; const id = []; for (let j = 0; j < N; j++) { const d = L[Math.min(N - 1, j + 1)].clone().sub(L[Math.max(0, j - 1)]).normalize(); if (j) s += L[j].distanceTo(L[j - 1]); if (!u) u = Math.abs(d.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), v = j / (N - 1), r = raio(v); for (let i = 0; i <= lados; i++) { const a = i / lados * TAU, g = gomos ? .5 + .5 * Math.sin(s * gomos * TAU + (i < lados / 2 ? 0 : Math.PI) * (1 - liso) + Math.sin(a) * 1.4) : 1, e = r * (gomos ? .74 + .34 * g : 1), n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); id.push(m.v(L[j].clone().addScaledVector(n, e), n, { r: [a / TAU * fios * 6 + (gomos ? s * gomos * 5 * (i < lados / 2 ? 1 : -1) : 0), s * 300, 0], f: [cor * (gomos ? .42 + .68 * g : .95), 1], o: liga(K, L[j].y) })); } }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < lados; i++) { const a = j * (lados + 1) + i; m.q(id[a], id[a + 1], id[a + lados + 2], id[a + lados + 1]); }
}

// ---------- os cortes
const topo = q => sm(.030, .078, q.dy), fte = q => sm(-.11, .0, q.dz), baixa = (n, k) => { const d = V(0, -1, 0); return d.addScaledVector(n, -d.dot(n)).multiplyScalar(k); }, tras = (n, k, x = 0, y = 0) => { const d = V(x, y, -1); return d.addScaledVector(n, -d.dot(n)).multiplyScalar(k); };
const CURTO = (q, K, n) => [lerp(.0075, .016, topo(q)), 1, baixa(n, .7).add(tras(n, -.35 * topo(q)))];
export const CORTES = {
  maquina: { f: 900, c: () => [.0032, .86] },
  curto: { f: 620, c: CURTO },
  fade: { f: 640, c: (q, K, n) => { const s = sm(-.055, .052, q.dy); return [lerp(.0012, .020, topo(q)), lerp(.04, 1, s ** 1.35), tras(n, -.5 * topo(q), 0, .1)]; } },
  fadealto: { f: 560, nc: 20, ponta: .32, c: (q, K, n) => { const s = sm(.004, .070, q.dy); return [lerp(.0008, .030, sm(.048, .082, q.dy)), lerp(.0, 1, s ** 1.5), tras(n, .15, .35, .3)]; } },
  topete: { f: 480, nc: 26, ponta: .36, recuo: -.002, c: (q, K, n) => { const a = topo(q) * sm(-.13, -.01, q.dz); return [lerp(.006, .016, topo(q)) + .036 * a, 1, tras(n, .55 + .3 * a, 0, .35)]; } },
  lado: { f: 560, c: (q, K, n) => { const r = q.x + .030, l = sm(.0012, .0042, Math.abs(r)), t = topo(q); return [lerp(.0065, .026, t), t > .35 && q.dz > -.11 ? .12 + .88 * l : 1, V(r > 0 ? 1 : -.8, .1, -.45).addScaledVector(n, -n.dot(V(r > 0 ? 1 : -.8, .1, -.45))).multiplyScalar(.85 * t).add(baixa(n, .6 * (1 - t)))]; } },
  franja: { f: 520, c: (q, K, n) => { const t = topo(q), s = sm(-.05, .05, q.dy); return [lerp(.002, .024, t) + .008 * hash(Math.round(q.x * 160), 3) * t * fte(q), lerp(.12, 1, s), tras(n, -.95 * t, .12, -.2)]; } },
  crista: { f: 440, nc: 28, ponta: .34, c: q => { const c = Math.exp(-((q.x / .019) ** 2)) * sm(-.04, .04, q.dy); return [.0012 + .062 * c * (.75 + .25 * fte(q)), lerp(.34, 1, sm(.1, .4, c)), V(0, 0, -.22)]; } },
  caracois: { f: 200, nc: 20, ponta: .56, onda: .0085, c: (q, K, n) => [lerp(.013, .030, topo(q)) * (.8 + .4 * hash(Math.round(q.x * 70), Math.round(q.dy * 70 + q.dz * 50))), 1, baixa(n, .5)] },
  afro: { f: 230, nc: 24, ponta: .52, onda: .0050, c: q => [.052 + .016 * topo(q) - .042 * sm(.045, -.045, q.dy), 1] },
  mullet: { f: 560, c: CURTO, m: [{ t0: 1.95, t1: TAU - 1.95, f0: 1.15, sai: .012, fim: K => t => K.h[1] - .03, abre: .1, onda: .003 }] },
  medio: { f: 560, alto: .55, c: (q, K, n) => [.012, 1, baixa(n, .8)], m: [{ t0: 1.02, t1: TAU - 1.02, f0: .32, sai: .015, fim: K => t => K.eye[1] - .118 - .010 * sm(1, 3, t), abre: -.1 }, { franja: 1, t0: -.82, t1: .82, f0: .24, sai: .013, fim: K => t => K.eye[1] + .020 + .012 * sm(.3, .8, t) }] },
  comprido: { f: 560, alto: .55, c: (q, K, n) => [.012, 1, baixa(n, .8)], m: [{ t0: .92, t1: TAU - .92, f0: .16, sai: .013, fim: K => t => lerp(K.h[1] - .02, K.h[1] - .17, sm(1.7, 2.3, t > Math.PI ? TAU - t : t)), abre: .1, onda: .003 }] },
  rabo: { f: 640, alto: .5, c: (q, K, n) => [.007, 1, tras(n, 1.1, 0, .35)], rabo: 1 },
  coque: { f: 640, alto: .5, c: (q, K, n) => [.0065, 1, tras(n, 1.1, 0, .55)], coque: 1 },
  trancas: { f: 800, c: () => [.0008, .42], trancas: 1 },
  rastas: { f: 420, onda: .002, c: () => [.010, 1], rastas: 1 }
};
// faz a geometria de um corte: { camadas, madeixas, cordoes } por níveis de pormenor. tapa: chapéu na cabeça (o cabelo de cima fica rente)
export function corteGeo(k, c, h10, nome, tapa, simples) {
  const S = CORTES[nome]; if (!S) return null; const id = `_corte_${nome}_${tapa ? 1 : 0}_${c.id}`; if (k[id]) return k[id]; const K = cranio(k, h10), O = ombros(k, c, h10);
  const nv = [[84, 44, S.nc || 16], [44, 24, Math.ceil((S.nc || 16) * .45)], [26, 14, 3]].map(([a, b, n]) => { const m = new Malha(); camadas(m, K, S, a, b, Math.max(2, simples ? Math.ceil(n * .6) : n), tapa); return m.geo(); }), r = { camadas: nv };
  if (S.m) r.madeixas = [[40, 16, 5], [26, 10, 3], [14, 7, 2]].map(([a, b, n]) => { const m = new Malha(); for (const q of S.m) { if (tapa && q.franja) continue; madeixas(m, K, O, { ...q, fim: q.fim(K), sai: tapa ? Math.min(q.sai, .008) : q.sai }, a, b, n); } return m.geo(); });
  const fino = [0, 1, 2].map(l => { const m = new Malha(), pas = [1, 2, 3][l], lad = [8, 6, 4][l]; let tem = 0;
    if (S.rabo || S.coque) { const e = K.p(Math.PI, S.coque ? .95 : 1.12, .008); tem = 1; if (S.coque) { const c0 = e.clone().add(V(0, .016, -.018)); for (let q = 0; q < 3; q++) { const L = []; for (let i = 0; i <= 22; i += pas) { const a = i / 22 * TAU * 1.15 + q * 2.1; L.push(c0.clone().add(V(Math.cos(a) * .020, Math.sin(a) * .020, -.004 - q * .009 + .004 * Math.sin(a * 2)))); } cordao(m, K, L, () => .0175 - q * .002, { lados: lad, fios: 8, cor: .9 }); } }
      else { const L = []; for (let i = 0; i <= 16; i += pas) { const v = i / 16; L.push(O.empurra(V(Math.sin(v * 5) * .006, e.y - .02 * v - .27 * v * v - .05 * v, e.z - .055 * Math.sin(Math.min(1, v * 2.2) * Math.PI / 2) + .02 * v), .02)); } for (let u = 0; u < 4; u++) for (let i = 1; i < L.length - 1; i++) L[i].z = Math.min(L[i].z, (L[i - 1].z + L[i + 1].z) / 2); cordao(m, K, L, v => .017 + .013 * Math.sin(Math.min(1, v * 1.5) * Math.PI * .75) - .022 * sm(.72, 1, v), { lados: lad + 3, fios: 14 }); const A = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, d = V(Math.cos(a) * .0165, Math.sin(a) * .0165, 0); A.push(L[0].clone().add(V(0, 0, -.006)).add(d)); } cordao(m, K, A, () => .004, { lados: 5, cor: .25 }); } }
    if (S.trancas) { tem = 1; for (let a = -4; a <= 4; a++) { const al = a * .265, L = []; for (let t = -1.25; t < 2.05; t += .075 * (l ? 1.6 : 1)) { const d = V(Math.sin(al), Math.cos(al) * Math.cos(t), -Math.cos(al) * Math.sin(t)), T = Math.atan2(d.x, d.z), F = Math.acos(clamp(d.y, -1, 1)), p = K.p(T, F, .0032); if (nasce(K, p) > .35) L.push(p); else if (L.length > 4) break; } if (L.length < 4) continue; if (!tapa) cordao(m, K, L, v => .0068 * sm(-.02, .12, v), { gomos: 95, lados: lad }); const f = L.at(-1), Q = []; for (let i = 0; i <= 14; i += pas) { const v = i / 14; Q.push(O.empurra(V(f.x * (1 + .15 * v), f.y - .15 * v * (Math.abs(a) > 3 ? .6 : 1), f.z - .008 * Math.sin(v * 3)), .008)); } cordao(m, K, Q, v => .0066 * (1 - .4 * v), { gomos: 95, lados: lad }); } }
    if (S.rastas) { tem = 1; for (let i = 0; i < 74; i++) { const v = (i + .5) / 74, F = Math.acos(1 - v * 1.32), T0 = i * 2.39996 % TAU, T = T0 > Math.PI ? T0 - TAU : T0, p = K.p(T, F, .006); if (nasce(K, p) < .5) continue; const lado = Math.sign(T) || 1, T1 = lado * Math.max(Math.abs(T), lerp(1.25, .95, hash(i, 2))), L = [p.clone()], fim = K.h[1] - .02 - .07 * hash(i, 1) - .06 * sm(1.6, 2.6, Math.abs(T1)); let f = F, t = T; for (; f < 1.62; f += .16 * (l ? 1.5 : 1)) { t += (T1 - t) * .35; L.push(K.p(t, f + .1, .014 + .006 * hash(i, 4))); } const u = L.at(-1); for (let y = u.y - .03; y > fim; y -= .03 * (l ? 1.6 : 1)) L.push(O.empurra(V(u.x * 1.03 + .004 * Math.sin(y * 60 + i), y, u.z + .004 * Math.cos(y * 50 + i)), .010)); if (L.length > 2) cordao(m, K, L, v => .0062 * (1 - .25 * v), { gomos: 60, liso: 1, lados: lad - 2 }); } }
    return tem ? m.geo() : null; }); if (fino[0]) r.cordoes = fino; return k[id] = r;
}
