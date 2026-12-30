// Barragem do Caia: o terreno entre a vila e a albufeira, a estrada, a água e o arvoredo. Os dados vêm de ferramentas/caia.py.
import { THREE, Geo, Tiles, rgb, clamp, lerp, hash, TAU } from './util.js';
import { U, groundMaterial, NOISE } from './mats.js';

export const C = { on: false }, AG = -2;                                   // AG: nível da água, 233 m
let J, F, L, cls, dens, ang, w, X0, Z0, NX, NZ, CE, FX0, FZ0, FN, FM, FC, tex, texL;
// a viagem está encurtada: a barragem fica 2400 m mais perto da vila do que na realidade (ver caia.py)
// eixo do paredão: s ao longo dele, a partir da ponta nordeste; o para jusante
export const A0 = [-3718, 604.5], B0 = [-4334.9, 1344.9], LG = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), UX = (B0[0] - A0[0]) / LG, UZ = (B0[1] - A0[1]) / LG, NOX = UZ, NOZ = -UX;
export const P = (s, o = 0) => [A0[0] + UX * s + NOX * o, A0[1] + UZ * s + NOZ * o], so = (x, z) => [(x - A0[0]) * UX + (z - A0[1]) * UZ, (x - A0[0]) * NOX + (z - A0[1]) * NOZ];
export const YC = .2, MEIO = 5.55, ES = 3.3, S1 = 441, VA = 662.4, VB = 689.5;      // cota do coroamento, meia largura, meia faixa de rodagem, onde acaba a terra e começa o betão, descarregador

export async function leCaia(small) {
  try {
    const j = fetch('data/caia.json').then(r => r.json()), b = fetch('data/caia.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), T = new THREE.TextureLoader(); [J, tex, texL] = await Promise.all([j, T.loadAsync('data/caia.jpg'), T.loadAsync('data/caia-longe.jpg')]); const B = await b;
    ({ x0: X0, z0: Z0, nx: NX, nz: NZ, c: CE, fx0: FX0, fz0: FZ0, fn: FN, fm: FM, f: FC } = J); let o = 0; const pega = (K, n) => { const a = new K(B, o, n); o += n * K.BYTES_PER_ELEMENT; return a; };
    F = Float32Array.from(pega(Int16Array, (NX + 1) * (NZ + 1)), v => v / 50); L = Float32Array.from(pega(Int16Array, (FN + 1) * (FM + 1)), v => v / 50); cls = pega(Uint8Array, NX * NZ); dens = pega(Uint8Array, NX * NZ); ang = pega(Uint8Array, NX * NZ);
    for (const t of [tex, texL]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
    // a bacia ao pé do descarregador: o fundo abre-se entre os muros
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * CE, z = Z0 + j * CE; if (x > -4000) break; const [s, o] = so(x, z); if (s > 648 && s < 728 && o > 24 && o < 122) F[j * (NX + 1) + i] = Math.min(F[j * (NX + 1) + i], s > 660 && s < 716 ? -47.5 : -46); }
    // as duas pontas do paredão: a encosta desce até ao coroamento, senão tapava a estrada
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * CE, z = Z0 + j * CE; if (x > -3640 || x < -4460 || z < 530 || z > 1430) continue; const [s, o] = so(x, z), d = Math.max(0, Math.abs(o) - 7 - CE), e = Math.max(0, -s - 2 - CE, s - LG - 2 - CE); if (e > 90 || d > 40) continue; const k = j * (NX + 1) + i; F[k] = Math.min(F[k], YC - .06 + e * .045 + d * .16); if (s > LG - 16) F[k] = Math.max(F[k], YC - .1 - Math.max(0, s - LG - 20) * .05 - Math.max(0, Math.abs(o) - 13) * .3); }
    C.on = true; C.J = J;
  } catch (e) { console.warn('sem barragem', e); }
}
const malha = (H, x0, z0, n, m, c, x, z) => { let u = clamp((x - x0) / c, 0, n - .001), v = clamp((z - z0) / c, 0, m - .001); const i = u | 0, j = v | 0, o = j * (n + 1) + i; u -= i; v -= j; const a = H[o], b = H[o + 1], d = H[o + n + 1], e = H[o + n + 2]; return u + v < 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); };
export const terra = (x, z) => x >= X0 && z >= Z0 && z <= Z0 + NZ * CE ? malha(F, X0, Z0, NX, NZ, CE, x, z) : malha(L, FX0, FZ0, FN, FM, FC, x, z);
const cel = (x, z) => { const i = Math.floor((x - X0) / CE), j = Math.floor((z - Z0) / CE); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
export const uso = (x, z) => { const k = cel(x, z); return k < 0 ? 0 : cls[k]; };
// a obra: coroamento, taludes de terra, contrafortes de betão e a rampa do descarregador. Devolve null fora dela
export const rampa = o => o < 3 ? -9.2 : o < 34 ? Math.max(-44.6, -9.2 - .020 * (o - 3) ** 2 - .52 * (o - 3)) : -44.6;
export function obra(x, z) {
  if (x > -3640 || x < -4460 || z < 550 || z > 1410) return null; const [s, o] = so(x, z); if (s < -1.5 || s > LG + 1.5 || o < -60 || o > 75) return null; const a = Math.abs(o);
  if (a <= MEIO + .25) return YC; if (s < S1) return YC - (a - MEIO) / 2.1;
  if (s > VA && s < VB && o > 0) return rampa(o); return null;
}
const altura = (x, z) => { const t = terra(x, z), h = obra(x, z); return h === null ? t : h > YC - .01 ? h : Math.max(t, h); };
// pisos com altura própria: salas, terraços, passadiços. y pode ser uma função; min: só para quem está acima dessa altura
export const pisos = []; export const pisoC = (Q, y, min = -1e9) => { const X = Q.map(p => p[0]), Z = Q.map(p => p[1]); pisos.push({ Q, y, min, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z) }); };
function chaoC(x, z, y = 1e9) {
  let h = null; for (const p of pisos) if (x > p.a && x < p.b && z > p.c && z < p.d && y > p.min && w.inPoly(x, z, p.Q)) { const q = typeof p.y === 'function' ? p.y(x, z) : p.y; if (q !== null && (h === null || q > h)) h = q; } if (h !== null) return h;
  const b = obra(x, z); if (b !== null && b > YC - .01) { const o = Math.abs(so(x, z)[1]); return b + (o > ES ? .17 : .03); } return altura(x, z) + .07;
}
// água por baixo deste ponto: { y, fundo } ou null
export const POCO = { y: -43.6, em: (s, o) => s > 663 && s < 713 && o > 30 && o < 118 };
C.agua = (x, z) => {
  if (C.norte?.em(x, z)) return null;
  if (C.on && C.leste?.em(x, z)) return C.leste.agua(x, z); if (!C.on || x > -1400) return null; const h = terra(x, z); if (h < AG) { const k = cel(x, z); if (k < 0) return null; const [s, o] = x < -3600 ? so(x, z) : [-99, 0]; if (o < -5.6 && s > -40 || s <= -40 || s > LG + 40) for (const d of [0, 1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -1 - NX]) if (cls[k + d] === 8) return { y: AG, fundo: h, lago: 1 }; }
  if (x < -4000 && h < -40) { const [s, o] = so(x, z); if (POCO.em(s, o) && altura(x, z) < POCO.y) return { y: POCO.y, fundo: altura(x, z) }; } return null;
};
// limites do mundo: a vila e, a poente, o corredor até à barragem
C.limita = (q, m, W) => {
  if (C.norte?.limita(q, m, W) || C.leste?.limita(q, m, W)) return; const a = W.x0, b = W.x0 + W.size, c = W.z0, d = W.z0 + W.size, tx = clamp(q.x, C.on ? a : a + m, b - m), tz = clamp(q.z, c + m, d - m); if (C.on) { const X = clamp(q.x, X0 + 40 + m, a), Z = clamp(q.z, Z0 + 40 + m, Z0 + NZ * CE - 40 - m); if (Math.abs(X - q.x) + Math.abs(Z - q.z) < Math.abs(tx - q.x) + Math.abs(tz - q.z)) { q.x = X; q.z = Z; return; } if (q.x < a + m && (tz < Z0 + 40 + m || tz > d - m)) { q.x = a + m; q.z = tz; return; } } q.x = tx; q.z = tz;
};

export const preparaCaia = T => { if (!C.on) return; const o0 = T.b.length; for (const c of J.casas) { const n = c.length / 2; let a = 0, l = 0, k = 0, an = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = c[2 * j] - c[2 * i], dz = c[2 * j + 1] - c[2 * i + 1], q = Math.hypot(dx, dz) / 10; a += c[2 * i] * c[2 * j + 1] - c[2 * j] * c[2 * i + 1]; if (q > l) { l = q; k = i; an = Math.atan2(dz, dx) * 180 / Math.PI; } } a = Math.abs(a / 200); const h = hash(c[0], c[1]), t = a < 34 ? 3 : a > 330 ? 1 : 0; T.b.push([t, t === 3 ? 26 + h * 5 : t ? 50 + h * 14 : 34 + h * 5, an, Array.from({ length: n }, (_, i) => t === 0 && (i === k || i === (k + (n >> 1)) % n) ? 2 : 1).join(''), c, t ? [-1, 0, 0, 0] : [-1, 0, 0, 0, -1, 0, 0, 0]]); } C.casas = [o0, T.b.length]; };

// liga o relevo e os pisos daqui ao mundo da vila
// planta para o mapa e o radar: desenhada em linhas, porque a barragem fica longe de mais para uma imagem
export function planta() {
  if (!C.on) return []; const L = [], cam = (P, fecha, p = new Path2D()) => { for (let i = 0; i < P.length; i += 2) i ? p.lineTo(P[i] / 10, P[i + 1] / 10) : p.moveTo(P[i] / 10, P[i + 1] / 10); if (fecha) p.closePath(); return p; };
  const lago = new Path2D(); for (const r of J.lago) cam(r, 1, lago); L.push([lago, '#4f87a0']); const rio = new Path2D(); for (const r of J.rio) cam(r, 0, rio); L.push([rio, '#4f87a0', 4]);
  const T = { t: new Path2D(), n: new Path2D(), m: new Path2D() }, qual = r => r.cls === 'track' || !r.drive ? 't' : ['primary', 'secondary', 'tertiary'].includes(r.cls) ? 'm' : 'n'; for (const r of w.roads) if (r.pts.some(p => p.x < -1400)) r.pts.forEach((p, i) => i ? T[qual(r)].lineTo(p.x, p.z) : T[qual(r)].moveTo(p.x, p.z));
  for (const [k, l] of [['t', 5], ['n', 7.5], ['m', 10]]) L.push([T[k], '#1c2122', l]); for (const [k, c, l] of [['t', '#6a6452', 3], ['n', '#a3a7a6', 5.4], ['m', '#c2a468', 7.4]]) L.push([T[k], c, l]);
  const casas = new Path2D(); for (const c of J.casas) cam(c, 1, casas); L.push([casas, '#5e5852']); return L;
}
export function ligaCaia(W) { w = W; } C.alt = altura; C.chao = chaoC;

// ---------- estradas: entram no mapa só depois de a vila ter os seus candeeiros, placas e passeios
export function estradas(rua) {
  if (!C.on) return []; const n0 = w.nodes.length, N = J.nos.map(([x, z]) => ({ x: x / 10, z: z / 10, e: [] })), no = i => i < 0 ? w.nodes[-1 - i] : N[i], R = [], T = w.T; const TAR = 8552315, VEL = 9800833; T.names.push('Estrada da Barragem (ER 243)', 'Barragem do Caia'); const er = T.names.length - 2;
  for (const r of J.ruas) { const k = r.c === 'track' ? 2 : r.c === 'footway' || r.c === 'steps' ? 2 : r.c === 'service' ? 16 : r.c === 'unclassified' ? 5 : 0, q = rua([r.a < 0 ? -1 - r.a : n0 + r.a, r.b < 0 ? -1 - r.b : n0 + r.b, r.c === 'steps' ? 'footway' : r.c, r.w * 10, 0, r.c === 'secondary' ? er + r.cr : -1, 0, r.p, k, k === 0 ? TAR : k === 5 ? VEL : k === 16 ? 0xb3a68c : 0xa38c66, 0, r.cr ? [0, 0] : null], 1e5 + R.length); q.caia = 1; R.push(q); no(r.a).cx = 1; }
  C.fecha = () => { w.nodes.push(...N); for (const r of R) { w.roads.push(r); w.nodes[r.a].e.push(r); if (r.b !== r.a) w.nodes[r.b].e.push(r); } }; return R;
}

// piso assente no relevo: k tipo de piso, at atributos em cada ponto
export const tapete = (Q, k, col, lift = .06, at) => w.drape(w.CT.at(Q[0][0], Q[0][1]), [Q], lift, col, at || (p => ({ aA: [p[0] + 7e3, p[1] + 7e3, 99, 0], aK: k })));
// ---------- terreno
export function terreno() {
  if (!C.on) return; const g0 = groundMaterial(tex), gl = groundMaterial(texL), CX = 32, CZ = 34, peq = C.pedacos = []; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const faz = (H, x0, z0, n, m, c, ci, cj, cx, cz, mat, lods, salta) => {
    const pos = [], nor = [], uv = [], h = (a, b) => H[clamp(b, 0, m) * (n + 1) + clamp(a, 0, n)], W = cx + 1, V = (gi, gj, d) => { pos.push(x0 + gi * c, h(gi, gj) - d, z0 + gj * c); uv.push(gi / n, 1 - gj / m); const nx = h(gi - 1, gj) - h(gi + 1, gj), nz = h(gi, gj - 1) - h(gi, gj + 1), l = Math.hypot(nx, 2 * c, nz); nor.push(nx / l, 2 * c / l, nz / l); return pos.length / 3 - 1; };
    for (let j = 0; j <= cz; j++) for (let i = 0; i <= cx; i++) V(ci + i, cj + j, 0); const orla = []; for (let i = 0; i < cx; i++) orla.push([i, 0]); for (let j = 0; j < cz; j++) orla.push([cx, j]); for (let i = cx; i > 0; i--) orla.push([i, cz]); for (let j = cz; j > 0; j--) orla.push([0, j]); const base = pos.length / 3; for (const [i, j] of orla) V(ci + i, cj + j, c * .4);
    const A = [new THREE.Float32BufferAttribute(pos, 3), new THREE.Float32BufferAttribute(nor, 3), new THREE.Float32BufferAttribute(uv, 2)], out = [];
    for (const p of lods) { const idx = []; for (let j = 0; j < cz; j += p) for (let i = 0; i < cx; i += p) { if (salta?.(ci + i, cj + j)) continue; const o = j * W + i; idx.push(o, o + W * p, o + p, o + (W + 1) * p, o + p, o + W * p); } for (let k = 0; k < orla.length && !salta; k += p) { const a = orla[k], b = orla[(k + p) % orla.length], ia = a[1] * W + a[0], ib = b[1] * W + b[0], sa = base + k, sb = base + (k + p) % orla.length; idx.push(ia, ib, sa, ib, sb, sa); }
      if (!idx.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', A[0]); g.setAttribute('normal', A[1]); g.setAttribute('uv', A[2]); g.setIndex(idx); g.computeBoundingSphere(); const q = new THREE.Mesh(g, mat); q.receiveShadow = p === 1 && mat === g0; q.renderOrder = 3; q.visible = false; w.group.add(q); out.push(q); } return out; };
  for (let j = 0; j < NZ; j += CZ) for (let i = 0; i < NX; i += CX) peq.push(faz(F, X0, Z0, NX, NZ, CE, i, j, CX, CZ, g0, [1, 2]));
  const a = (X0 - FX0) / FC, b = (Z0 - FZ0) / FC, e = b + NZ * CE / FC; for (let j = 0; j < FM; j += 38) for (let i = 0; i < FN; i += 44) { const q = faz(L, FX0, FZ0, FN, FM, FC, i, j, 44, 38, gl, [1], (x, z) => x >= a && z >= b && z < e || C.norte?.em(FX0 + (x + .5) * FC, FZ0 + (z + .5) * FC)); if (q.length) peq.push(q); }
  albufeira(); longe();
}
// a vila ao longe: caixas simples no lugar das casas quando se está para lá do campo
function longe() {
  const T = w.T, t = new Tiles(170, () => new Geo({})), W = [0xe9e5da, 0xe4dccb, 0xdfd9cc, 0xece9e2].map(rgb), R = [0xb0654a, 0xa9654a, 0xb87a5c, 0xc07450].map(rgb), G = rgb(0xa9a7a0);
  for (let i = 0; i < (C.casas?.[0] ?? T.b.length); i++) { if (w.ocultos?.has(i)) continue; const [ty, h10, , , c] = T.b[i], n = c.length / 2, Q = []; let cx = 0, cz = 0, y0 = 1e9; for (let k = 0; k < n; k++) { const x = c[2 * k] / 10, z = c[2 * k + 1] / 10; Q.push([x, z]); cx += x / n; cz += z / n; y0 = Math.min(y0, w.T0(x, z)); } const g = t.at(cx, cz), y1 = y0 + h10 / 10 + .5, col = W[i % 4], k = hash(cx, cz), rc = ty === 1 ? G : R[i % 4], topo = y1 + (ty === 1 ? .6 : 1.7); for (let e = 0; e < n; e++) { const p = Q[e], q = Q[(e + 1) % n]; g.quad([p[0], y0 - 1, p[1]], [q[0], y0 - 1, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col.map(v => v * (.85 + k * .15))); g.tri([p[0], y1, p[1]], [q[0], y1, q[1]], [cx, topo, cz], rc, {}, {}, {}, [0, 1, 0]); } }
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); C.longe = []; for (const [k, g] of t.m) { if (g.empty) continue; const [i, j] = k.split(',').map(Number), q = new THREE.Mesh(g.build(), m); q.visible = false; w.group.add(q); C.longe.push({ m: q, x: (i + .5) * 170, z: (j + .5) * 170 }); }
}

// ---------- água
const CORRENTE = `
      vec2 fl=normalize(vR.xy+1e-5), pe=vec2(-fl.y,fl.x); { float bei=smoothstep(11.,5.,abs(vR.z)), ve=.35+.65*bei; vec2 q=vec2(dot(p,fl)*.7,dot(p,pe)); g*=.22; float a=fract(uT*.11), b=fract(uT*.11+.5), wa=abs(a*2.-1.);
        vec2 qa=q-vec2(a*3.2*ve,0.), qb=q-vec2(b*3.2*ve,0.)+vec2(3.7,1.9); vec2 h=mix(gn(qa*1.25)*.085+gn(qa*3.4)*.050,gn(qb*1.25)*.085+gn(qb*3.4)*.050,wa); h*=(.45+.9*vn(q*.16+vec2(-uT*.03,3.)))*(1.-smoothstep(.10,.8,px)); g+=fl*h.x*.42+pe*h.y; }`,
  ARVORES = `
        { vec2 rh=r.xz; float lh=max(length(rh),1e-4); rh/=lh; float la=dot(rh,pe), wi=12.5, dm=(la>0.?wi-vR.z:wi+vR.z)/max(abs(la),.07); dm=clamp(dm,.3,150.); vec2 hp=p+rh*dm; float al0=vn(hp*.16)*.6+vn(hp*.55)*.28+vn(hp*1.7)*.12, ht=2.4+13.*smoothstep(.22,.78,al0), y=r.y/lh*dm; float m0=1.-smoothstep(ht-.7-dm*.012,ht+.5+dm*.012,y);
          vec3 fo=mix(vec3(.050,.066,.022),vec3(.135,.160,.052),smoothstep(.25,.75,vn(hp*1.3+vec2(0.,y*1.4)))*smoothstep(.0,ht,y+.6))*(.12+.95*dia); ceu=mix(ceu,fo,m0*(1.-smoothstep(70.,150.,dm)*.5)); }`;
export const uAg = { uFundo: { value: null }, uOlho: { value: 0 } };
// rio: água com corrente (aR: direção em x e z, e a que distância do meio), mais escura e verde, com as árvores das margens refletidas
export const aguaMat = (rio = 0) => {
  const m = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  if (rio) m.customProgramCacheKey = () => 'rio';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uAg, { uT: U.time, uTop: U.top, uHor: U.hor, uSol: U.sol, uNo: U.night });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD; varying vec3 vP; varying float vD;' + (rio ? 'attribute vec3 aR; varying vec3 vR;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vD=aD;' + (rio ? 'vR=aR;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying float vD; uniform float uT,uNo,uOlho; uniform sampler2D uFundo; uniform vec3 uTop,uHor,uSol;${rio ? 'varying vec3 vR;' : ''}${NOISE}
      vec2 on(vec2 p,vec2 d,float l,float v,float a){ float k=6.2832/l; return d*(k*a*cos(dot(p,d)*k-uT*v*k)); }
      vec2 gn(vec2 p){ float e=.35,a=vn(p); return vec2(vn(p+vec2(e,0.))-a,vn(p+vec2(0.,e))-a)/e; }`).replace('#include <color_fragment>', `
      vec2 p=vP.xz+vec2(6000.,0.); vec3 V=cameraPosition-vP; float D=length(V); V/=D; float px=max(length(fwidth(p)),1e-4);
      vec2 pw=p+2.6*vec2(vn(p*.11+uT*.05),vn(p*.11+7.3)); vec2 g=on(pw,vec2(.8,.6),7.1,1.5,.045)+on(pw,vec2(.96,-.28),4.3,1.2,.024)+on(pw,vec2(.35,.94),2.7,.95,.012); g*=(1.-smoothstep(.16,1.1,px))*(.45+.8*vn(p*.045-uT*.02)); float f2=1.-smoothstep(.12,.7,px), rj=.55+.9*vn(p*.013+uT*.012);
      g+=rj*(.10*gn(p*1.1+vec2(uT*.55,uT*.2))+.07*gn(p*2.9-vec2(uT*.4,-uT*.7)))*f2; ${rio ? CORRENTE : ''} vec3 n=normalize(vec3(-g.x,1.,-g.y)); bool sob=cameraPosition.y<vP.y; float dia=1.-uNo*.9;
      float fu=vD>=0.?vD:0.; if(vD<0.){ vec2 q=(vP.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${CE.toFixed(2)}; q=(q+.5)/vec2(${NX + 1}.,${NZ + 1}.); fu=q.x<0.||q.y<0.||q.y>1.?12.:texture2D(uFundo,q).r*12.; }
      vec3 raso=vec3(.155,.165,.095), fundo=vec3(.018,.062,.066); vec3 c=mix(raso,fundo,smoothstep(.2,5.,fu))*(.35+.65*dia)*(.92+.16*vn(p*.05)); float al=mix(.18,.965,smoothstep(.0,2.6,fu)); ${rio ? `
      c=mix(vec3(.150,.132,.068),vec3(.030,.048,.026),smoothstep(.1,1.35,fu))*(.12+.88*dia)*(.86+.28*vn(p*.09)); al=mix(.0,.94,smoothstep(.0,1.15,fu)); al=max(al,.34*smoothstep(.0,.07,fu));` : ''}
      if(!sob){ vec3 r=reflect(-V,n); r.y=abs(r.y); float F=.02+.98*pow(1.-clamp(dot(V,n),0.,1.),5.); F=min(F,.92-.3*smoothstep(.1,2.5,px)); vec3 ceu=mix(uHor,uTop,pow(clamp(r.y*1.05+.02,0.,1.),.55)); ${rio ? ARVORES : ''} float so=max(dot(r,normalize(uSol+vec3(0.,.0,0.))),0.); ceu+=vec3(1.,.86,.66)*(pow(so,900.)*9.+pow(so,120.)*.7+pow(so,14.)*.08)*dia;
        c=mix(c,ceu,F); al=mix(al,1.,F); float es=(1.-smoothstep(.03,.34+.16*sin(uT*.9+vn(p*.2)*9.),fu))*smoothstep(.42,.62,vn(p*2.3+uT*.15)*.6+vn(p*7.)*.4)*step(vD,-.5); c=mix(c,vec3(.78,.80,.78)*dia,es*.45*f2); al=max(al,es*.5*f2); }
      else { float t=clamp(dot(V,-n),0.,1.); vec3 ceu=mix(uHor,uTop,.6)*1.1*dia; c=mix(vec3(.03,.10,.095),ceu,smoothstep(.62,.80,t+.12*(g.x+g.y))); c+=vec3(1.,.9,.7)*pow(max(dot(-V,uSol),0.),60.)*.8*dia; al=1.; }
      diffuseColor=vec4(c,al);`); };
  return m;
};
function albufeira() {
  const d = new Uint8Array((NX + 1) * (NZ + 1)); for (let i = 0; i < d.length; i++) d[i] = clamp((AG - F[i]) / 12, 0, 1) * 255; const t = uAg.uFundo.value = new THREE.DataTexture(d, NX + 1, NZ + 1, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  const R = J.lago.map(a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 10, a[i + 1] / 10]); return o; }), all = R.flat(), g = new Geo({ aD: 1 }); for (const t of w.ear(R[0], R.slice(1))) g.tri(...t.map(i => [all[i][0], AG, all[i][1]]), [1, 1, 1], { aD: -1 }, { aD: -1 }, { aD: -1 }, [0, 1, 0]);
  const rib = C.rib = (Q, y, fu) => { for (const t of w.ear(Q)) g.tri(...t.map(i => [Q[i][0], typeof y === 'number' ? y : y[i], Q[i][1]]), [1, 1, 1], { aD: fu }, { aD: fu }, { aD: fu }, [0, 1, 0]); };
  rib([[661, 30], [715, 30], [715, 118], [661, 118]].map(q => P(...q)), POCO.y, 4);
  // o rio a jusante, a descer com o vale
  for (const r of J.rio) { const p = []; for (let i = 0; i < r.length; i += 2) p.push([r[i] / 10, r[i + 1] / 10]); if (p.length < 2 || so(...p[0])[0] > 640 && so(...p[0])[1] < 90 && p.length < 6) continue; const q = []; for (let i = 0; i + 1 < p.length; i++) { const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = Math.max(1, Math.ceil(l / 10)); for (let k = 0; k < n; k++) q.push([lerp(p[i][0], p[i + 1][0], k / n), lerp(p[i][1], p[i + 1][1], k / n)]); } q.push(p[p.length - 1]); let y = 1e9; const Y = q.map(([x, z]) => y = Math.min(y, Math.max(terra(x, z) + 1.1, -60))); const LA = q.map((p, i) => { const a = q[Math.max(0, i - 2)], b = q[Math.min(q.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * 9, (b[0] - a[0]) / l * 9]; }); for (let i = 0; i + 1 < q.length; i++) { const [nx, nz] = LA[i], [mx, mz] = LA[i + 1], [s, o] = so(...q[i]); if (o < 112 && s > 640 && s < 730) { Y[i] = Y[i + 1] = POCO.y; continue; } g.quad([q[i][0] - nx, Y[i], q[i][1] - nz], [q[i][0] + nx, Y[i], q[i][1] + nz], [q[i + 1][0] + mx, Y[i + 1], q[i + 1][1] + mz], [q[i + 1][0] - mx, Y[i + 1], q[i + 1][1] - mz], [1, 1, 1], { aD: 2.2 }, { aD: 2.2 }, { aD: 2.2 }, { aD: 2.2 }, [0, 1, 0]); } }
  C.aguaG = g;
}
export function fechaAgua() { if (!C.on) return; const m = C.mar = new THREE.Mesh(C.aguaG.build(), aguaMat()); m.renderOrder = 5; m.frustumCulled = false; w.group.add(m); C.aguaG = null; }

// ---------- arvoredo: nasce à volta de quem anda e desaparece atrás
const RAIO = 430, T2 = 100;
// sítios sem mato: estradas, caminhos e o que estiver em `limpo`
export const limpo = []; export const semMato = Q => { const X = Q.map(p => p[0]), Z = Q.map(p => p[1]); limpo.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), Q]); };
let vias = null; C.seco = (x, z, m = 0) => {
  if (!vias) { vias = new Map(); for (const r of J.ruas) for (let i = 0; i + 3 < r.p.length; i += 2) { const a = r.p[i] / 10, b = r.p[i + 1] / 10, c = r.p[i + 2] / 10, d = r.p[i + 3] / 10, L = Math.hypot(c - a, d - b), n = Math.ceil(L / 25), t = [a, b, c, d, r.w / 2 + .3]; const ks = new Set(); for (let k = 0; k <= n; k++) { const x = lerp(a, c, k / n), z = lerp(b, d, k / n); for (const e of [-9, 9]) for (const f of [-9, 9]) ks.add(Math.floor((x + e) / 50) + ',' + Math.floor((z + f) / 50)); } for (const k of ks) { let l = vias.get(k); if (!l) vias.set(k, l = []); l.push(t); } } }
  for (const [a, b, c, d, h] of vias.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)) || []) { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - a - dx * t, z - b - dz * t) < h + m) return true; }
  for (const q of limpo) if (x > q[0] - m && x < q[1] + m && z > q[2] - m && z < q[3] + m && w.inPoly(x, z, q[4])) return true; return false;
};
export class Mata {
  constructor(treeGeo) {
    this.q = new Map(); this.trava = new Set(); this.k = new Map(); this.fixas = []; this.geo = treeGeo; this.px = 1e9; this.pz = 1e9; this.mx = 1e9; this.mz = 1e9;
  }
  especie(k) { let e = this.k.get(k); if (e) return e; const mini = this.mini(k), fz = (g, n, sh) => { const m = new THREE.InstancedMesh(g, w.mat.leaf, n); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; m.frustumCulled = false; m.castShadow = sh; m.receiveShadow = sh; w.group.add(m); if (sh && g.userData.sombra) { m.onBeforeShadow = (r, o, c, s, g) => g.setDrawRange(0, g.userData.sombra); m.onAfterShadow = (r, o, c, s, g) => g.setDrawRange(0, Infinity); } return m; };
    e = { a: fz(this.geo(w, k), 260, true), b: fz(this.geo(w, k, true), 1500, true), c: fz(mini, 9000, false) }; w.treeMeshes?.push(e.a, e.b, e.c); this.k.set(k, e); return e; }
  // versão de longe: um miolo e poucos tufos
  mini(k) { const g = new Geo(w.leafGeo), [l, th, tr, cr, tc, lc, sz] = w.LEAF[k], r = w.A.r[l], L = rgb(lc), one = { uv: w.one }, base = L.map((v, i) => v * [.30, .33, .24][i]); g.lathe(0, 0, 0, [[tr * 1.1, 0], [tr * .7, cr[0][1]]], 3, rgb(tc).map(v => v * .8), one); let m = 0; for (const [x, y, z, rx, ry] of cr.slice(0, 3)) { g.lathe(x, y - ry * .8, z, [[0, 0], [rx * .78, ry * .7], [0, ry * 1.62]], 5, base, one); for (let i = 0; i < 3; i++, m++) { const a = i * 1.05 + m, c = Math.cos(a), s = Math.sin(a), W = rx * 1.05, H = ry * 1.05; g.quad([x - c * W, y - H, z - s * W], [x + c * W, y - H, z + s * W], [x + c * W, y + H, z + s * W], [x - c * W, y + H, z - s * W], [...L.map(v => v * .86), .9], { uv: [r[0], r[1]] }, { uv: [r[2], r[1]] }, { uv: [r[2], r[3]] }, { uv: [r[0], r[3]] }, [0, 1, 0]); } } return g.build(); }
  // capim seco à volta de quem anda a pé
  capim(x, z) {
    let m = this.erva; if (!m) { const P = [], N = [], H = [], I = []; for (let i = 0; i < 6; i++) { const t = i * 2.4, s = .55 + hash(i, 1) * .45, X = Math.cos(t), Z = Math.sin(t), r = .03 + hash(i, 2) * .10, l = .12 + hash(i, 5) * .2, q = .013, v = (a, y, k) => [X * a - Z * q * k, y, Z * a + X * q * k], n = P.length / 3; for (const [p, y] of [[v(r, 0, -1), 0], [v(r, 0, 1), 0], [v(r + l * .35, s * .6, .8), .6], [v(r + l * .35, s * .6, -.8), .6], [v(r + l, s, 0), 1]]) { P.push(...p); N.push(X * .25, 1, Z * .25); H.push(y); } I.push(n, n + 1, n + 2, n, n + 2, n + 3, n + 3, n + 2, n + 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1)); g.setIndex(I); const t = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); t.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uTime; varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=aH; transformed.xz+=aH*aH*.09*vec2(sin(uTime*1.7+instanceMatrix[3].x*.4),cos(uTime*1.4+instanceMatrix[3].z*.35));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.55,1.2,vH);'); };
      m = this.erva = new THREE.InstancedMesh(g, t, 4200); m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.receiveShadow = true; w.group.add(m); this.m4 = new THREE.Matrix4(); this.qq = new THREE.Quaternion(); this.vv = new THREE.Vector3(); this.sv = new THREE.Vector3(); this.ey = new THREE.Vector3(0, 1, 0); }
    const R = 27, e = .74, i0 = Math.floor((x - R) / e), i1 = Math.ceil((x + R) / e), j0 = Math.floor((z - R) / e), j1 = Math.ceil((z + R) / e), A = m.instanceMatrix.array, K = m.instanceColor.array; let n = 0;
    for (let i = i0; i <= i1 && n < 4200; i++) for (let j = j0; j <= j1 && n < 4200; j++) { const h = hash(i * .73, j * .39), g = hash(j * .57, i * .91), X = (i + h) * e, Z = (j + g) * e, d = Math.hypot(X - x, Z - z); if (d > R || X > w.x0 - 2 && !C.leste?.em(X, Z)) continue; const man = hash(Math.floor(X / 5), Math.floor(Z / 5)), r = hash(i, j); if (r > (.25 + man * .75) * (d < 12 ? 1 : 1.25 - d / R)) continue; const no = C.norte?.em(X, Z), u = no ? 7 : uso(X, Z), h0 = terra(X, Z); if (no ? C.norte.seco(X, Z, .1) : u === 8 || h0 < AG + .25 && h0 > -6.9 && X < -2600 && so(X, Z)[1] < 0 || C.seco(X, Z, .1) || C.leste?.seco(X, Z, .1)) continue; const y = w.T0(X, Z); if (!no && y > YC - .01 && so(X, Z)[0] > -2 && Math.abs(so(X, Z)[1]) < 6 && X < -3640) continue; if (!no && y < POCO.y + .2 && X < -3900) continue;
      const s = .28 + h * .3 + (man > .7 ? .22 : 0); this.m4.compose(this.vv.set(X, y - .02, Z), this.qq.setFromAxisAngle(this.ey, g * TAU), this.sv.set(s * 1.5, s, s * 1.5)).toArray(A, n * 16); const v = u === 5 || u === 6 ? .5 : man * .35; K[n * 3] = lerp(.62, .30, v) * (.85 + g * .3); K[n * 3 + 1] = lerp(.49, .33, v) * (.85 + g * .3); K[n * 3 + 2] = lerp(.24, .11, v); n++; }
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
  poe(x, z, k, s) { this.fixas.push([x, z, k, s]); }
  tile(i, j) {
    const key = i + ',' + j; let t = this.q.get(key); if (t) return t; const O = [], x0 = i * T2, z0 = j * T2, ok = (x, z) => { if (x > w.x0 - 3 || x < X0 || z < Z0 || z > Z0 + NZ * CE || w.push(x, z, 1).n || C.seco(x, z, 1.2)) return false; const h = terra(x, z); if (h > AG + .25) return true; const [s, o] = so(x, z); return o > 30 && h > POCO.y + .4 && !(s > 655 && s < 730 && o < 125); }, poe = (x, z, k, s) => { if (ok(x, z)) O.push([x, z, k, s]); };
    const c = (x, z) => { const o = cel(x, z); return o < 0 ? [0, 0, 0] : [cls[o], dens[o] / 255, ang[o] / 255 * Math.PI]; }, meio = c(x0 + 50, z0 + 50), pom = new Map(); for (let a = 6; a < T2; a += 12.5) for (let b = 6; b < T2; b += 12.5) { const q = c(x0 + a, z0 + b); if (q[0] === 1 || q[0] === 2) pom.set(q[0] + ',' + q[2], q); }
    for (const [k, , an] of pom.values()) { const C1 = Math.cos(an), S = Math.sin(an), e = k === 1 ? 9 : 3.4, p = k === 1 ? 6.2 : 3.2, R = 72, cx = x0 + 50, cz = z0 + 50, u0 = cx * C1 + cz * S, v0 = -cx * S + cz * C1; for (let v = Math.ceil((v0 - R) / e) * e; v < v0 + R; v += e) for (let u = Math.ceil((u0 - R) / p) * p; u < u0 + R; u += p) { const h = hash(u * .37, v * .71), x = u * C1 - v * S + (h - .5) * .8, z = u * S + v * C1 + (hash(v, u) - .5) * .5; if (x < x0 || z < z0 || x >= x0 + T2 || z >= z0 + T2 || h < .05) continue; const q = c(x, z); if (q[0] !== k || q[2] !== an) continue; poe(x, z, k === 1 ? 0 : 22, k === 1 ? .85 + hash(x, z) * .4 : .5 + h * .15); } }
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let n = 0; n < 2; n++) { const X = x0 + a * 12.5, Z = z0 + b * 12.5, h = hash(X * .31 + n * 7, Z * .17), g = hash(Z * .23 + n * 3, X * .41), x = X + h * 12.5, z = Z + g * 12.5, [k, d] = c(x, z), r = hash(X + n, Z * 1.3); if (!k || k === 7) { if (!n && r < d * .5) poe(x, z, 1, 1 + h * .5); else if (n && !k && r < .10) poe(x, z, g < .5 ? 22 : 20, .5 + h * .7); }
      else if (k === 3) { if (r < d * (n ? .5 : .95) + .04) poe(x, z, g < .82 ? 1 : 0, .95 + h * .75); else if (n && r < .5) poe(x, z, 22, .5 + h * .8); } else if (k === 4) { if (r < (n ? .22 : .62)) poe(x, z, g < .16 ? 24 : 8, .8 + h * .55); else if (n && r < .4) poe(x, z, 22, .6 + h * .7); } else if (k === 5) { if (r < (n ? .55 : .75)) poe(x, z, g < .55 ? 9 : g < .8 ? 10 : 24, .8 + h * .7); } }
    C.leste?.arvores(O, x0, z0, T2); C.norte?.arvores(O, x0, z0, T2); for (const f of this.fixas) if (f[0] >= x0 && f[0] < x0 + T2 && f[1] >= z0 && f[1] < z0 + T2) O.push(f);
    const M = new Float32Array(O.length * 16), K = new Float32Array(O.length * 3), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(); O.forEach((f, n) => { const [x, z, k, s] = f, h = hash(x, z); m4.compose(V.set(x, w.T0(x, z) - .05, z), Q.setFromAxisAngle(Y, hash(z, x) * TAU), S.set(s, s * (.9 + h * .22), s)).toArray(M, n * 16); K[n * 3] = .86 + h * .24; K[n * 3 + 1] = .9 + hash(z) * .16; K[n * 3 + 2] = .82 + h * .2; });
    if (!this.trava.has(key)) { this.trava.add(key); for (const [x, z, k] of O) if (k !== 22 && k !== 20) w.addEdge(x - .1, z, x + .1, z, 1e3, .18); } t = { O, M, K }; this.q.set(key, t); return t;
  }
  tick(x, z, baixo) {
    if (x > w.x0 + RAIO && !C.leste?.perto(x, z, RAIO) || !C.on) { if (this.on) { this.on = 0; for (const e of this.k.values()) for (const m of [e.a, e.b, e.c]) m.count = 0; if (this.erva) this.erva.visible = false; this.px = 1e9; this.mx = 1e9; } return; } this.on = 1; const raio = baixo ? 260 : RAIO;
    const longe = Math.hypot(x - this.mx, z - this.mz) > 14, perto = Math.hypot(x - this.px, z - this.pz) > 3; if (!perto && !this.falta) return; const i0 = Math.floor((x - raio) / T2), i1 = Math.floor((x + raio) / T2), j0 = Math.floor((z - raio) / T2), j1 = Math.floor((z + raio) / T2); let faz = this.mx > 1e8 ? 99 : 1; const ant = this.falta; this.falta = 0; this.px = x; this.pz = z; if (longe || ant) { this.mx = x; this.mz = z; }
    if (this.erva) this.erva.visible = !baixo; if (!baixo) this.capim(x, z); const N = new Map(), da = baixo ? 16 : 26, db = baixo ? 55 : 105, conta = k => { let n = N.get(k); if (!n) N.set(k, n = [0, 0, 0]); return n; };
    const T = []; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const X = i * T2, Z = j * T2, dx = Math.max(X - x, 0, x - X - T2), dz = Math.max(Z - z, 0, z - Z - T2), d = Math.hypot(dx, dz); if (d < raio) T.push([d, i, j]); } T.sort((a, b) => a[0] - b[0]);
    for (const [d0, i, j] of T) { let t = this.q.get(i + ',' + j); if (!t) { if (faz <= 0 && d0 > 30) { this.falta = 1; continue; } faz--; t = this.tile(i, j); } const { O, M, K } = t; for (let n = 0; n < O.length; n++) { const f = O[n], k = f[2], d = Math.hypot(f[0] - x, f[1] - z), lv = d < da ? 0 : d < db ? 1 : 2; if (lv === 2 && (d > raio || (k === 22 || k === 20) && d > 170)) continue; const e = this.especie(k), m = lv === 0 ? e.a : lv === 1 ? e.b : e.c, c = conta(k), q = c[lv]; if (q >= m.instanceMatrix.count) continue; m.instanceMatrix.array.set(M.subarray(n * 16, n * 16 + 16), q * 16); m.instanceColor.array.set(K.subarray(n * 3, n * 3 + 3), q * 3); c[lv]++; } }
    for (const [k, e] of this.k) { const c = N.get(k) || [0, 0, 0];[e.a, e.b, e.c].forEach((m, i) => { m.count = c[i]; m.visible = c[i] > 0; for (const [a, n] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges?.(); a.addUpdateRange?.(0, c[i] * n); a.needsUpdate = true; } }); }
  }
}
// o que se vê conforme a distância: pedaços de terreno e a vila ao longe
C.ve = (c, view) => {
  if (!C.on) return; const p = c.position, fora = p.x < w.x0 + 700; for (const q of C.pedacos) { const s = q[0].geometry.boundingSphere, d = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius, on = d < view * 1.15 && fora; q[0].visible = on && (q.length < 2 || d < 420); if (q[1]) q[1].visible = on && d >= 420; }
  C.mar.visible = p.x < w.x0 + 100; C.leste?.ve(p, view); C.norte?.ve(p, view); const lg = p.x < w.x0 - 60 || !!C.leste?.longe(p); if (lg || C.lg) { const D = view < 700 ? 500 : 750; for (const t of C.longe) t.m.visible = lg && Math.hypot(t.x - p.x, t.z - p.z) > D; for (const t of C.perto) t.m.visible = !lg || Math.hypot(t.x - p.x, t.z - p.z) <= D; C.lg = lg; }
};
// até onde se vê: na vila as casas tapam tudo; no campo e na barragem vê-se longe
C.horizonte = (G, x, z = 0) => { const t = C.on ? Math.max(clamp((w.x0 + 100 - x) / 700, 0, 1), C.leste?.quanto({ x, z }) || 0) : 0, v = lerp(G.view, G.view * (G.view < 700 ? 2.4 : 3.1), t); return [v, lerp(.2, .1, t)]; };
