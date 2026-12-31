// O que se veste por cima do corpo de quem joga: ski masks, bandanas, bonés, gorros, coletes, luvas e fios.
// Quase tudo é uma casca: os mesmos triângulos da cara ou do corpo, um pouco para fora e presos aos mesmos ossos, recortados no desenho por linhas certas.
import { THREE, TAU, clamp, lerp } from './util.js';
import { sm } from './movimento.js';
import { cranio, cabecaLimpa, ombros, Malha, cordao } from './cabelos.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CABECA = 4, PEITO = 2, MEIO = 1;
// ---------- tecidos: vermelho é a sombra, verde é quanto do motivo claro aparece
const TEC = {}; const tecido = (n, faz, w = 256, h = w) => { if (TEC[n]) return TEC[n]; const k = document.createElement('canvas'); k.width = w; k.height = h; const q = k.getContext('2d'); faz(q, w, h); const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return TEC[n] = t; }, R = v => `rgb(${v | 0},0,0)`;
const malha = () => tecido('malha', (q, w, h) => { q.fillStyle = R(120); q.fillRect(0, 0, w, h); for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) for (const s of [-1, 1]) { q.strokeStyle = R(190 + (x * 7 + y * 13) % 30); q.lineWidth = 5; q.lineCap = 'round'; q.beginPath(); q.moveTo(x * 16 + 8 + s * 6, y * 16 + 1); q.lineTo(x * 16 + 8 + s * 1.5, y * 16 + 13); q.stroke(); } });
const lona = () => tecido('lona', (q, w, h) => { q.fillStyle = R(165); q.fillRect(0, 0, w, h); for (let i = 0; i < 256; i += 3) { q.fillStyle = `rgba(${i % 6 ? 120 : 205},0,0,.35)`; q.fillRect(i, 0, 1.4, h); q.fillRect(0, i, w, 1.4); } for (let y = 0; y < 256; y += 64) { q.fillStyle = R(205); q.fillRect(0, y + 14, w, 32); q.fillStyle = R(85); q.fillRect(0, y + 46, w, 4); q.fillRect(0, y + 11, w, 3); for (let x = 0; x < 256; x += 64) { q.fillStyle = R(110); q.fillRect(x + 30, y + 14, 3, 32); q.fillRect(x + 35, y + 14, 2, 32); } } });
const pano = () => tecido('pano', (q, w, h) => { q.fillStyle = R(190); q.fillRect(0, 0, w, h); for (let i = 0; i < 256; i += 2) { q.fillStyle = `rgba(${i % 4 ? 150 : 215},0,0,.4)`; q.fillRect(i, 0, 1, h); q.fillRect(0, i, w, 1); } });
// lenço: gotas, flores e pintas claras
const lenco = () => tecido('lenco', (q, w, h) => { q.fillStyle = R(185); q.fillRect(0, 0, w, h); const B = 'rgb(200,235,0)'; q.strokeStyle = q.fillStyle = B; const gota = (x, y, a, s) => { q.save(); q.translate(x, y); q.rotate(a); q.scale(s, s); q.lineWidth = 3; q.beginPath(); q.moveTo(0, -30); q.bezierCurveTo(26, -22, 24, 18, 0, 20); q.bezierCurveTo(-22, 18, -18, -8, -2, -8); q.bezierCurveTo(8, -10, 8, -24, 0, -30); q.stroke(); q.beginPath(); q.arc(0, 6, 5, 0, 7); q.fill(); for (let i = 0; i < 9; i++) { const t = -1.2 + i * .62; q.beginPath(); q.arc(Math.cos(t) * 30, 2 + Math.sin(t) * 28, 1.9, 0, 7); q.fill(); } q.restore(); }, flor = (x, y, s) => { for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(x + Math.cos(i * 1.047) * 7 * s, y + Math.sin(i * 1.047) * 7 * s, 3.4 * s, 0, 7); q.fill(); } q.fillStyle = R(120); q.beginPath(); q.arc(x, y, 2.6 * s, 0, 7); q.fill(); q.fillStyle = B; };
  for (const [x, y, a] of [[64, 64, .4], [192, 64, 2.6], [64, 192, -2.2], [192, 192, -.5]]) gota(x, y, a, 1.12); for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) flor(x, y, 1.5); for (const [x, y] of [[128, 0], [128, 256], [0, 128], [256, 128]]) flor(x, y, 1.1); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { q.beginPath(); q.arc(i * 32 + 16, j * 32 + 16, 2, 0, 7); q.fill(); } });

// ---------- casca de uma geometria já com ossos: f(i, pos, normal) devolve quanto sai, ou null para não a levar; uv em metros à volta de z0
function casca(g, sai, z0, passo = 12) {
  const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, N = p.count, P = new Float32Array(N * 3), U = new Float32Array(N * 2), vai = new Uint8Array(N), a = V(), b = V(); for (let i = 0; i < N; i++) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); if (b.lengthSq() < .01) b.set(a.x, 0, a.z - z0); b.normalize(); const s = sai(i, a, b); U[i * 2] = Math.atan2(a.x, a.z - z0) * .095 * passo; U[i * 2 + 1] = a.y * passo; if (s === null) { a.toArray(P, i * 3); continue; } vai[i] = 1; a.addScaledVector(b, s).toArray(P, i * 3); }
  const L = []; for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [I[i], I[i + 1], I[i + 2]]; if (!vai[x] || !vai[y] || !vai[z]) continue; if (Math.max(U[x * 2], U[y * 2], U[z * 2]) - Math.min(U[x * 2], U[y * 2], U[z * 2]) > passo * .25) { for (const k of [x, y, z]) if (U[k * 2] < 0) U[k * 2] += TAU * .095 * passo; } L.push(x, y, z); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', n); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); r.setAttribute('skinIndex', g.attributes.skinIndex); r.setAttribute('skinWeight', g.attributes.skinWeight); r.setIndex(L); return r;
}
const ossoMaior = (g, i) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = g.attributes.skinWeight.getComponent(i, k); if (q > w) { w = q; b = g.attributes.skinIndex.getComponent(i, k); } } return b; };
// folha solta: grelha de pontos
function folha(nu, nv, f, osso, passo = 12, vira = false) { const m = new Malha(), P = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(f(i / nu, j / nv)); const at = (i, j) => P[clamp(i, 0, nu) * (nv + 1) + clamp(j, 0, nv)]; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = at(i, j), n = at(i + 1, j).clone().sub(at(i - 1, j)).cross(at(i, j + 1).clone().sub(at(i, j - 1))).normalize(); if (vira) n.negate(); m.v(p, n, { u: [i / nu * passo * .26, p.y * passo], o: osso(p) }); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; m.q(a, a + 1, a + nv + 2, a + nv + 1); } return m.geo(); }
const NC = () => [CABECA, 1, 0, 0], tres = g => [g, g, g];

// ---------- cabeça
function daCabeca(k, h10, esp, extra = 0) {   // cara e crânio, para fora. As orelhas encostam
  const K = cranio(k, h10), L = cabecaLimpa(k, h10), sai = (i, p, n) => { const q = K.proj([p.x, p.y, p.z]), d = Math.hypot(p.x - K.C[0], p.y - K.C[1], p.z - K.C[2]), r = K.am(K.R, q[0], q[1]); if (p.z > K.C[2] + .02 && d < K.am(K.fora, q[0], q[1]) - .010) return null; /* boca por dentro */ if (Math.abs(p.x) > .064 && p.z - K.eye[2] < -.045 && d > r + .004) { const v = V(...K.dirDe(q[0], q[1])); p.set(...K.C).addScaledVector(v, r + .005); n.copy(v); } return esp + extra * sm(.03, .10, p.y - K.eye[1]); };
  return [L.caras.map(g => casca(g, sai, K.C[2])), tres(casca(L.cranio[0], sai, K.C[2]))];
}
// contorno da cara por altura, a contar do eixo do crânio, para o lenço cair a direito do nariz
function perfil(k, h10) { if (k._perfil) return k._perfil; const K = cranio(k, h10), r = (t, y) => { let b = 0; for (let f = 1.0; f < 2.6; f += .035) { const p = K.p(t, f, 0, K.fora); if (Math.abs(p.y - y) < .008) b = Math.max(b, Math.hypot(p.x, p.z - K.C[2])); } return b; }; return k._perfil = r; }

export function vesteCara(real, k, c, h10, id, cor) {
  const K = cranio(k, h10), O = ombros(k, c, h10), P = [], fem = k.fem ? 1 : 0, eixo = K.C[2];
  if (id === 'ski' || id === 'ski1') {
    const mat = real.matAc(cor, malha(), id === 'ski' ? 1 : 2, fem); for (const g of daCabeca(k, h10, .0034)) P.push({ geo: g, mat });
    const y0 = K.h[1] - .016; P.push({ geo: tres(folha(40, 6, (u, v) => { const t = -u * TAU, y1 = lerp(K.eye[1] - .138, O.y1 + .012, sm(.75, 1.35, Math.min(-t, TAU + t))), y = lerp(y0, y1, v), e = Math.max(O.am(t, Math.min(y, O.y1 - .004)), y > K.h[1] + .01 ? K.largo(t, y) || 0 : 0) + .0080 - .0065 * v; return V(Math.sin(t) * e, y, O.z0 + Math.cos(t) * e); }, p => { const a = sm(K.h[1] + .05, K.h[1] - .05, p.y); return [CABECA, 1 - a, PEITO, a]; })), mat: real.matAc(cor, malha(), 0, fem) });
  } else if (id === 'bandana' || id === 'cirurgica') {
    const ci = id === 'cirurgica', r = perfil(k, h10), T = ci ? 1.02 : 1.42, mat = real.matAc(cor, ci ? pano() : lenco(), 0, fem);
    const f = (u, v) => { const t = lerp(T, -T, u), at = Math.abs(t) / T, cima = K.eye[1] - (ci ? .020 : .012) - .016 * at * at - .010 * sm(.0, .25, at), baixo = ci ? K.eye[1] - .112 + .030 * at * at : K.eye[1] - .165 + .108 * sm(.05, 1, at), y = lerp(cima, baixo, v); let e = 0; for (let q = 0; q <= 8; q++) e = Math.max(e, r(t, lerp(cima, y, q / 8)) - .012 * v * q / 8); const dob = ci ? .0012 * Math.sin(v * 22) : .0035 * Math.sin(u * 34 + v * 3) * v; e += .0055 + dob; return V(Math.sin(t) * e, y, eixo + Math.cos(t) * e); };
    P.push({ geo: tres(folha(36, 12, f, NC, ci ? 12 : 9)), mat });
    // atrás: fita atada na nuca (lenço) ou elásticos (máscara)
    if (ci) for (const s of [1, -1]) for (const y of [-.034, -.086]) { const m = new Malha(), L = []; for (let i = 0; i <= 8; i++) { const v = i / 8, t = s * lerp(T, 1.62, v), q = K.p(t, 1.62 - .18 * v + (y + .034) * -6 * (1 - v), .004); L.push(q); } cordao(m, K, L, () => .0014, { lados: 5 }); P.push({ geo: tres(m.geo()), mat: real.matAc({ h: 0xe8e8e6 }, null, 0, fem) }); }
    else { P.push({ geo: tres(folha(36, 3, (u, v) => { const t = lerp(TAU - T + .1, T - .1, u), at = Math.abs(t - Math.PI) / (Math.PI - T), y = K.eye[1] - lerp(.048, .034, at) - lerp(0, lerp(.024, .040, at), v), e = K.largo(t, y) || .08, q = V(Math.sin(t) * (e + .006), y, O.z0 + Math.cos(t) * (e + .006)); return q; }, NC, 9)), mat }); no(P, K, K.eye[1] - .060, mat); }
  }
  return P;
}
// nó atrás da cabeça com duas pontas
function no(P, K, y, mat) {
  const e = K.largo(Math.PI, y) || .085, z = K.h[2] + .012 - e - .006, m = new Malha(); cordao(m, K, [V(-.014, y, z + .002), V(0, y + .002, z - .008), V(.014, y, z + .002)], v => .0095 * Math.sin(Math.PI * (.15 + .7 * v)), { lados: 8 }); P.push({ geo: tres(m.geo()), mat });
  for (const s of [1, -1]) P.push({ geo: tres(folha(3, 6, (u, v) => V(s * (.004 + .020 * v) + (u - .5) * (.010 + .022 * v), y - .075 * v, z - .010 - .012 * Math.sin(v * 2.6) + .003 * Math.sin(u * 5 + v * 7)), NC, 9)), mat });
}
export function vesteCabeca(real, k, c, h10, id, cor) {
  const K = cranio(k, h10), P = [], fem = k.fem ? 1 : 0, E = K.eye, borda = (t, y, s = 0) => { let b = K.p(t, .3, s); for (let f = .3; f < 2; f += .02) { const p = K.p(t, f, s); if (p.y < y) break; b = p; } return b; };
  const mete = (esp, extra, corte, tex) => { const m = new Malha(), nt = 72, np = 34, I = []; for (let j = 0; j <= np; j++) for (let i = 0; i <= nt; i++) { const t = i / nt * TAU - Math.PI, f = Math.max(.003, j / np * 1.95), a = K.p(t, f, 0), p = K.p(t, f, esp + extra * sm(.03, .10, a.y - E[1])); I.push(m.v(p, K.nor(t, f), { u: [t * .095 * 9, p.y * 9 + (p.y > E[1] + .07 ? 0 : 0)], o: NC() })); } for (let j = 0; j < np; j++) for (let i = 0; i < nt; i++) { const a = I[j * (nt + 1) + i], b = I[j * (nt + 1) + i + 1], c = I[(j + 1) * (nt + 1) + i], d = I[(j + 1) * (nt + 1) + i + 1]; m.q(a, c, d, b); }
    P.push({ geo: tres(m.geo()), mat: real.matAc(cor, tex, corte, fem) }); return real.matAc(cor, tex, 0, fem); };
  if (id === 'gorro') { mete(.0085, .010, 5, malha()); mete(.0130, 0, 6, malha()); }
  else if (id === 'lenco') { const m = mete(.0052, .001, 7, lenco()); no(P, K, E[1] - .012, m); }
  else if (id === 'testa') { const m = mete(.0050, 0, 8, lenco()); no(P, K, E[1] + .022, m); }
  else if (id === 'bone' || id === 'bonetras') {
    const tr = id === 'bonetras', mat = mete(.0095, .007, tr ? 10 : 9, pano()), y0 = E[1] + (tr ? .030 : .056), T0 = tr ? Math.PI : 0;
    const pala = (d, s) => folha(20, 7, (u, v) => { const a = lerp(-1.02, 1.02, u), b = borda(T0 + a, y0, .0095), l = .078 * Math.sqrt(Math.max(0, 1 - (a / 1.06) ** 2)) * v, o = tr ? -1 : 1; return V(b.x * (1 + .10 * v), y0 - .016 * v - .020 * (a * a) * (.35 + .65 * v) + d, b.z + o * l); }, NC, 12, s); P.push({ geo: tres(pala(.0016, tr)), mat, sombra: false }, { geo: tres(pala(-.0016, !tr)), mat, sombra: false });
    const t = K.p(0, .004, .0175), m = new Malha(); cordao(m, K, [t.clone().add(V(0, -.002, 0)), t.clone().add(V(0, .002, 0)), t.clone().add(V(0, .0045, 0))], v => .0075 * (1 - v * v * .9), { lados: 8 }); P.push({ geo: tres(m.geo()), mat });
  } else if (id === 'pescador') {
    const mat = mete(.0110, .008, 9, pano()), y0 = E[1] + .054; P.push({ geo: tres(folha(44, 5, (u, v) => { const t = u * TAU, b = borda(t, y0 - .012 * (1 - Math.cos(t)) / 2, .0110), d = V(b.x, 0, b.z - K.C[2]).normalize(); return b.addScaledVector(d, .050 * v).add(V(0, .004 - .030 * v, 0)); }, NC)), mat, sombra: false });
  }
  return P;
}

// ---------- tronco
export function vesteColete(real, k, c, h10, id, cor) {
  const O = c.H.j['L UpperArm'][1], fem = c.fem ? 1 : 0, P = [], z0 = c.H.j.Spine2[2], bal = id !== 'refletor', cort = bal ? 11 : 12, tor = new Set([0, 1, 2, 3, 11, 14, 17, 18]);
  const placa = p => bal ? .010 * sm(.135, .105, Math.abs(p.x)) * sm(O - .36, O - .33, p.y) * sm(O - .045, O - .075, p.y) : 0, mat = real.matAc(cor, bal ? lona() : pano(), cort, fem, O);
  for (const e of bal ? [.021, .014, .008] : [.011, .006]) P.push({ geo: c.P[0].geo.map(g => casca(g, (i, p) => p.y < O - .46 || p.y > O + .10 || Math.abs(p.x) > .26 || !tor.has(ossoMaior(g, i)) ? null : e + placa(p), z0, 7.8)), mat });
  if (!bal) return P;
  // ponto mais à frente (ou atrás) do corpo em (x, y)
  const g = c.P[0].geo[1], q = g.attributes.position, I = g.index.array, ray = new THREE.Ray(), A = V(), B = V(), C = V(), H = V(), frente = (x, y, s) => { ray.origin.set(x, y, z0); ray.direction.set(0, 0, s); let m = .08; for (let i = 0; i < I.length; i += 3) if (ray.intersectTriangle(A.fromBufferAttribute(q, I[i]), B.fromBufferAttribute(q, I[i + 1]), C.fromBufferAttribute(q, I[i + 2]), false, H)) m = Math.max(m, Math.abs(H.z - z0)); return z0 + s * m; };
  const M = new Malha(), caixa = (x, y, w, h, d, s, inc = 0, rod = 0) => { const z = frente(x, y, s) + s * .024, o = [PEITO, sm(O - .38, O - .22, y), MEIO, 1 - sm(O - .38, O - .22, y)], R = V(Math.cos(rod), 0, -Math.sin(rod) * s), F = V(Math.sin(rod) * s, 0, Math.cos(rod) * s), pt = (a, b, e) => V(x, y, z).addScaledVector(R, a * w / 2).add(V(0, b * h / 2, 0)).addScaledVector(F, e * d * (1 - inc * (b + 1) / 2)); const lado = (a, b, e, f, n) => { const v = [a, b, e, f].map((p, i) => M.v(p, n, { u: [[0, 0], [w, 0], [w, h], [0, h]][i].map(t => t * 7.8 + .06), o })); M.q(...v); }; const X = V(0, 1, 0); lado(pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1), F); lado(pt(1, -1, 1), pt(1, -1, -.6), pt(1, 1, -.6), pt(1, 1, 1), R); lado(pt(-1, -1, -.6), pt(-1, -1, 1), pt(-1, 1, 1), pt(-1, 1, -.6), R.clone().negate()); lado(pt(-1, 1, 1), pt(1, 1, 1), pt(1, 1, -.6), pt(-1, 1, -.6), X); lado(pt(-1, -1, -.6), pt(1, -1, -.6), pt(1, -1, 1), pt(-1, -1, 1), X.clone().negate()); };
  if (id === 'tatico') { for (const x of [-.078, 0, .078]) { caixa(x, O - .285, .068, .115, .026, 1, .12, x * 3.2); caixa(x, O - .243, .070, .040, .031, 1, .1, x * 3.2); } caixa(-.078, O - .130, .055, .085, .024, 1, .2, -.25); caixa(.070, O - .105, .080, .034, .004, 1, 0, .2); for (const x of [-.06, .06]) caixa(x, O - .27, .085, .13, .032, -1, .1, x * 2); caixa(0, O - .09, .11, .040, .004, -1); }
  else { caixa(0, O - .100, .105, .036, .0045, 1); caixa(0, O - .100, .130, .044, .0045, -1); }
  const gm = M.geo(); P.push({ geo: tres(gm), mat: real.matAc(cor, lona(), 0, fem) }); return P;
}
export function vesteLuvas(real, k, c, h10, id, cor) {
  const mx = Math.abs(c.H.j['L Hand'][0]), meio = id === 'semdedos', mat = real.matAc(cor, pano(), 0, c.fem ? 1 : 0); return [{ geo: c.P[0].geo.map(g => casca(g, (i, p) => { const b = ossoMaior(g, i), mao = b === 13 || b === 16 || b >= 19; if (!mao && !((b === 12 || b === 15) && Math.abs(p.x) > mx - .035)) return null; if (meio && b >= 19 && (b - 19) % 2) return null; return .0026; }, 0, 20)), mat }];
}
export function vesteFio(real, k, c, h10, id, cor) {
  const K = cranio(k, h10), O = ombros(k, c, h10), g = id === 'corrente', m = new Malha(), L = [], desce = g ? .125 : .085; for (let i = 0; i <= 64; i++) { const t = i / 64 * TAU, f = (1 + Math.cos(t)) / 2, y = K.h[1] + .012 - (desce + .012) * f ** 1.5, e = O.am(t, y) + (g ? .007 : .004); L.push(V(Math.sin(t) * e, y, O.z0 + Math.cos(t) * e)); }
  for (let u = 0; u < 3; u++) for (let i = 1; i < 64; i++) { const p = L[i], a = L[i - 1].clone().add(L[i + 1]).multiplyScalar(.5), d = (q => Math.hypot(q.x, q.z - O.z0)); if (d(a) > d(p)) p.copy(a); }
  cordao(m, K, L, () => g ? .0048 : .0019, { gomos: g ? 85 : 190, lados: 8 }); if (!g) { const b = L[0].clone(); cordao(m, K, [b.clone().add(V(0, 0, .002)), b.clone().add(V(0, -.012, .004)), b.clone().add(V(0, -.026, .003))], v => .0055 * Math.sin(Math.PI * (.12 + .8 * v)), { lados: 6 }); } for (let i = 0; i < m.j.length; i += 4) { m.j[i] = PEITO; m.w[i] = 1; m.w[i + 1] = 0; } return [{ geo: tres(m.geo()), mat: real.matAc(cor, null, 0, c.fem ? 1 : 0, 0, 1) }];
}
const FAZ = { fa: vesteCara, ca: vesteCabeca, co: vesteColete, lu: vesteLuvas, fi: vesteFio };
// todas as peças que a pessoa leva: ac = { fa: [id, cor], ca: ..., ... }
export function acessorios(real, k, c, h10, ac) {
  const L = []; for (const q in FAZ) { const a = ac?.[q]; if (!a) continue; const id = `_ac_${q}_${a[0]}_${a[1].n}_${q === 'ca' ? '' : c.id}`; k[id] ||= FAZ[q](real, k, c, h10, a[0], a[1]); L.push(...k[id]); } return L;
}
