import { THREE, clamp, lerp, damp, rnd, pick, TAU, wrap, dist } from './util.js';

// Bichos do Bairro de São Sebastião: cães à solta e, sempre, um cavalo ou um burro (às vezes os dois) a pastar.
// Cada bicho são poucas peças com articulações (corpo, pescoço, cauda e quatro patas de dois ossos). Só existem com o jogador por perto.
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// tubo de secção oval ao longo de um caminho no plano do meio do corpo: R = [[y, z, meia largura, meia altura], ...]; cor(y, z, i) dá a cor
function tubo(P, R, cor, n = 10, x0 = 0) {
  const b = P.v.length / 3, m = R.length; R.forEach(([y, z, rx, ry], i) => { const p = R[Math.max(0, i - 1)], q = R[Math.min(m - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ny = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; for (let k = 0; k < n; k++) { const a = k / n * TAU, s = Math.sin(a) * ry, Y = y + s * ny, Z = z + s * nz; P.v.push(x0 + Math.cos(a) * rx, Y, Z); P.c.push(...cor(Y, Z, i)); } });
  for (const [i, s] of [[0, 1], [m - 1, -1]]) { const c = P.v.length / 3, [y, z] = R[i]; P.v.push(x0, y, z); P.c.push(...cor(y, z, i)); for (let k = 0; k < n; k++) { const a = b + i * n + k, d = b + i * n + (k + 1) % n; s > 0 ? P.i.push(c, a, d) : P.i.push(c, d, a); } }
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const a = b + i * n + k, d = b + i * n + (k + 1) % n; P.i.push(a, a + n, d, d, a + n, d + n); }
}
function peca(f) { const P = { v: [], c: [], i: [] }; f(P); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(P.c, 3)); let vol = 0; const v = k => P.v.slice(k * 3, k * 3 + 3); for (let i = 0; i < P.i.length; i += 3) { const [a, b, c] = [v(P.i[i]), v(P.i[i + 1]), v(P.i[i + 2])]; vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } if (vol < 0) for (let i = 0; i < P.i.length; i += 3) [P.i[i], P.i[i + 1]] = [P.i[i + 1], P.i[i]]; g.setIndex(P.i); g.computeVertexNormals(); return g; }
const olhos = (P, x, y, z, r) => { for (const s of [-1, 1]) tubo(P, [[y, z - r, r * .5, r * .5], [y, z, r, r], [y, z + r, r * .5, r * .5]], () => [.004, .004, .005], 6, s * x); };

// patas: [quadril y, z, meia distância, comprimento de cima, de baixo]
function cavalo(pelo, crina, burro) {
  const p = C(pelo), k = C(crina), claro = C(0xb9b0a2), casco = C(0x1d1916), fo = burro ? (y, z, i) => i > 6 ? claro : p : (y, z, i) => i > 7 ? p.map(q => q * .45) : p;
  const pata = (r, a) => peca(P => tubo(P, [[.1, 0, r * .8, a * .9], [0, 0, r, a], [-.25, 0, r * .72, a * .66], [-.5, 0, .056, .062]], () => p, 9)), canela = peca(P => tubo(P, [[.03, 0, .05, .055], [-.05, 0, .054, .058], [-.2, 0, .036, .042], [-.36, 0, .044, .05], [-.42, .015, .05, .062], [-.43, .02, .06, .078], [-.5, .03, .068, .09]], (y, z, i) => i > 4 ? casco : y < -.15 && !burro ? p.map(q => q * .4) : p, 9));
  return {
    alt: 1, H: 1.5, e: burro ? .76 : 1, raio: .75, passo: 1.1, corpo: peca(P => { tubo(P, [[1.14, -.8, .05, .07], [1.17, -.74, .19, .22], [1.19, -.52, .275, .31], [1.13, -.2, .29, .31], [1.11, .1, .29, .325], [1.14, .4, .255, .34], [1.17, .6, .19, .27], [1.17, .7, .08, .12]], y => burro && y < .92 ? claro : p, 14); if (burro) tubo(P, [[1.5, -.5, .02, .012], [1.455, 0, .022, .012], [1.485, .42, .022, .012]], () => k, 6); }),
    pesc: [1.27, .5], cabeca: peca(P => { const g = burro ? 1.12 : 1; tubo(P, [[-.1, -.06, .15, .26], [.14, .15, .115, .2], [.38, .32, .092, .155], [.54, .42, .09, .13], [.57, .53, .1 * g, .125], [.48, .67, .092 * g, .118], [.36, .83, .066 * g, .082], [.27, .95, .058 * g, .066], [.235, 1, .03, .034]], fo, 12); tubo(P, [[.1, -.12, .02, .05], [.32, .1, .028, .07], [.56, .27, .028, .075], [.7, .42, .024, .05], [.66, .54, .015, .02]], () => k, 6); const L = burro ? .3 : .15; for (const s of [-1, 1]) tubo(P, [[.64, .46, .035, .03], [.64 + L * .5, .45, burro ? .048 : .036, .02], [.64 + L, .47, .006, .006]], (y, z, i) => i > 1 ? k : p, 7, s * .075); olhos(P, .088 * g, .52, .64, .022); }),
    rabo: [1.3, -.78], cauda: peca(P => burro ? tubo(P, [[.03, .03, .03, .03], [-.12, -.08, .02, .022], [-.42, -.12, .018, .02], [-.48, -.12, .045, .045], [-.7, -.1, .012, .012]], (y, z, i) => i > 2 ? k : p, 7) : tubo(P, [[.03, .03, .035, .035], [-.08, -.1, .05, .05], [-.35, -.17, .07, .065], [-.65, -.15, .055, .05], [-.82, -.12, .01, .01]], () => k, 8)),
    patas: [[1, .46, .15, .5], [1, .46, -.15, .5], [1.0, -.56, .15, .5], [1.0, -.56, -.15, .5]], cima: [pata(.105, .15), pata(.105, .15), pata(.13, .21), pata(.13, .21)], baixo: canela, baixa: 1.25
  };
}
function cao(pelo, dois, forte) {
  const p = C(pelo), q = C(dois), f = forte ? 1.22 : 1, preto = C(0x100e0d), pata = peca(P => tubo(P, [[.04, 0, .03, .05], [0, 0, .042 * f, .06], [-.1, 0, .032 * f, .042], [-.2, 0, .02 * f, .023]], () => p, 8)), canela = peca(P => tubo(P, [[.01, 0, .02 * f, .022], [-.1, 0, .016 * f, .018], [-.175, .005, .02 * f, .022], [-.2, .02, .026 * f, .04]], (y, z, i) => i > 1 ? q : p, 8));
  return {
    alt: .4, H: .55, e: forte ? 1.12 : 1, raio: .3, passo: .42, corpo: peca(P => tubo(P, [[.46, -.31, .03, .04], [.465, -.27, .075 * f, .09], [.455, -.12, .078 * f, .088], [.435, .06, .1 * f, .13], [.44, .2, .098 * f, .14], [.46, .29, .05, .07]], y => y < .36 ? q : p, 12)),
    pesc: [.49, .23], cabeca: peca(P => { tubo(P, [[-.03, -.03, .066 * f, .09], [.09, .06, .056 * f, .072], [.17, .115, .074 * f, .075], [.18, .18, .068 * f, .066], [.145, .235, .042 * f, .042], [.125, .33, .033 * f, .032], [.12, .35, .014, .016]], (y, z, i) => i > 4 ? q : p, 11); tubo(P, [[.14, .335, .01, .01], [.142, .352, .016, .013], [.14, .362, .006, .006]], () => preto, 6); for (const s of [-1, 1]) tubo(P, forte ? [[.235, .1, .02, .02], [.225, .125, .03, .012], [.17, .15, .008, .006]] : [[.215, .1, .028, .018], [.27, .1, .02, .01], [.315, .11, .003, .003]], () => p.map(c => c * .7), 6, s * (forte ? .075 : .048)); olhos(P, .045 * f, .185, .222, .0095); }),
    rabo: [.5, -.29], cauda: peca(P => tubo(P, [[0, .02, .022, .022], [.05, -.08, .02, .022], [.14, -.15, .018, .022], [.23, -.15, .005, .006]], () => p, 7)),
    patas: [[.4, .18, .062 * f, .2], [.4, .18, -.062 * f, .2], [.4, -.23, .06 * f, .2], [.4, -.23, -.06 * f, .2]], cima: [pata, pata, pata, pata], baixo: canela, baixa: .7
  };
}
const RACAS = { cao: [() => cao(0x9a6a3c, 0xcaa877), () => cao(0x1f1b19, 0x8a5a32, 1), () => cao(0xb9ab94, 0xe2dacb), () => cao(0x5a4636, 0x3a2d24, 1)], cavalo: [() => cavalo(0x6a3a1e, 0x14100e), () => cavalo(0xb5aea3, 0xd8d3ca), () => cavalo(0x2e2019, 0x120e0c)], burro: [() => cavalo(0x77706a, 0x2a2522, 1), () => cavalo(0x5b4636, 0x1f1814, 1)] };

export class Animais {
  constructor(G) { this.G = G; this.L = []; this.m = {}; }
  // bichos: quem calha em cada visita ao bairro. sitio(tipo) devolve um ponto livre
  chega(sitio) { this.limpa(); const T = [...Array(1 + (Math.random() * 3 | 0)).fill('cao'), ...(Math.random() < .5 ? ['cavalo', 'burro'] : [pick(['cavalo', 'burro'])])]; let n = 0; for (const t of T) { const s = sitio(t, t === 'cao' ? 0 : n++); if (s) this.nasce(t, s.x, s.z); } }
  nasce(tipo, x, z) {
    const i = Math.random() * RACAS[tipo].length | 0, M = this.m[tipo + i] ||= RACAS[tipo][i](), g = new THREE.Group(), mat = this.G.w.lam, no = (geo, y, z2, pai = g, x2 = 0) => { const n = new THREE.Mesh(geo, mat); n.position.set(x2, y, z2); n.castShadow = true; pai.add(n); return n; };
    const a = { tipo, cao: tipo === 'cao', M, g, x, z, y: this.G.w.H(x, z), h: rnd(TAU), sp: 0, f: rnd(6), t: rnd(2, 6), modo: 'para', cab: 0, medo: 0, calma: 0, base: { x, z }, bravo: Math.random() < .65, id: Math.random() }; no(M.corpo, 0, 0); a.pesc = no(M.cabeca, ...M.pesc); a.rabo = no(M.cauda, ...M.rabo); a.pt = M.patas.map(([y, z3, x3, l], k) => { const c = no(M.cima[k], y, z3, g, x3); return [c, no(M.baixo, -l, 0, c)]; }); g.scale.setScalar(M.e * rnd(.94, 1.06)); this.G.scene.add(g); this.L.push(a); return a;
  }
  limpa() { for (const a of this.L) a.g.removeFromParent(); this.L.length = 0; }
  assusta(de, r = 40) { for (const a of this.L) if (dist(a, de) < r && !(a.cao && a.bravo)) { a.medo = rnd(4, 7); a.rumo = Math.atan2(a.x - de.x, a.z - de.z) + rnd(-.5, .5); } }
  ladra(a, d) { const s = this.G.snd, g = clamp(1 - d / 45, 0, 1) ** 1.5; a.lat = .16; if (g < .02) return; const f = a.M.e > 1 ? 300 : 430; for (const t of Math.random() < .5 ? [0] : [0, .17]) { s.tone(f * 1.25, .1, 'sawtooth', .13 * g, f * .5, t); s.noise(.09, f * 3, .22 * g, 'bandpass', t); } }

  passo(dt, bravos, livre) {
    const G = this.G, P = G.P, f = G.focus(), w = G.w; for (const a of this.L) {
      const d = dist(a, f); let sp = 0, r = a.h; a.t -= dt; a.calma -= dt; if (a.lat > 0) a.lat -= dt; let baixo = 0;
      if (a.medo > 0) { a.medo -= dt; sp = a.cao ? 5.6 : 6.5; r = a.rumo; a.modo = 'para'; }
      else if (a.cao && (d < 8 && a.calma < 0 || bravos && a.bravo && d < 45)) {   // ladra a quem chega perto; na confusão corre atrás, mas não morde
        r = Math.atan2(f.x - a.x, f.z - a.z); if (bravos && d > 4.5) sp = 5.4; if ((a.lt = (a.lt || 0) - dt) < 0) { a.lt = rnd(.45, 1.3); this.ladra(a, d); } a.modo = 'para'; a.lad = (a.lad || 0) + dt; if (!bravos && a.lad > 7) { a.lad = 0; a.calma = rnd(12, 25); a.t = 0; }
      } else if (a.modo === 'anda') { const q = a.alvo, e = Math.hypot(q.x - a.x, q.z - a.z); if (e < .5 * a.M.H + .2 || a.t < 0) { a.modo = 'para'; a.t = a.cao ? rnd(3, 12) : rnd(8, 22); a.deita = a.cao && Math.random() < .5 ? 1 : 0; } else { sp = a.cao ? 1.5 : .9; r = Math.atan2(q.x - a.x, q.z - a.z); } }
      else { baixo = a.cao ? 0 : 1; if (a.t < 0) { const g = rnd(TAU), l = a.cao ? rnd(4, 13) : rnd(2, 6), x = a.x + Math.sin(g) * l, z = a.z + Math.cos(g) * l; a.t = .4; if (dist(a.base, { x, z }) < (a.cao ? 28 : 11) && livre(x, z) && w.ray(a.x, a.z, x, z, a.y + .3, a.y + .4) >= 1 && !w.push(x, z, a.M.raio, a.y + .2).n) { a.alvo = { x, z }; a.modo = 'anda'; a.t = 14; a.deita = 0; } } }
      a.sp = damp(a.sp, sp, 6, dt); if (a.sp < .03) a.sp = 0; a.h += wrap(r - a.h) * (1 - Math.exp(-(a.cao ? 7 : 3) * dt)); a.x += Math.sin(a.h) * a.sp * dt; a.z += Math.cos(a.h) * a.sp * dt; const h = w.push(a.x, a.z, a.M.raio * .8, a.y + .2); if (h.n) { a.x = h.px; a.z = h.pz; if (a.medo > 0) a.rumo += dt * 5 * (a.id < .5 ? 1 : -1); else if (a.modo === 'anda' && a.t < 12) a.t = 0; }
      // carros empurram-nos para o lado, e eles fogem; um cavalo não se atravessa
      for (const v of G.cars) if (Math.abs(v.x - a.x) < 6 && Math.abs(v.z - a.z) < 6) { const o = G.carPush(v, a, a.M.raio * .7); if (o) { a.x += o[0]; a.z += o[1]; if (v.speed > 2) { a.medo = 4; a.rumo = Math.atan2(a.x - v.x, a.z - v.z); if (!a.cao) { v.vx *= .9; v.vz *= .9; } } } else if (v.speed > 5 && dist(v, a) < 6 && !a.medo) { a.medo = 1.5; a.rumo = Math.atan2(a.x - v.x, a.z - v.z); } }
      if (!a.cao && !G.dentro && Math.abs(P.y - a.y) < 1.4) { const S = Math.sin(a.h), K = Math.cos(a.h), dx = P.x - a.x, dz = P.z - a.z, m = clamp(dx * S + dz * K, -.6, .6) * a.M.e, X = dx - S * m, Z = dz - K * m, l = Math.hypot(X, Z), R = .62 * a.M.e; if (l < R && l > .001) { P.x += X / l * (R - l); P.z += Z / l * (R - l); } }
      a.y = w.H(a.x, a.z, a.y); a.f += a.sp * dt / (a.M.passo * a.M.e) * (a.sp > 3 ? .62 : 1) * TAU / 2; a.cab = damp(a.cab, baixo && a.sp < .1 ? 1 : 0, 1.6, dt); a.dt = damp(a.dt || 0, a.deita && !sp && a.modo === 'para' && !(a.medo > 0) && !(d < 8 && a.calma < 0) ? 1 : 0, 3, dt); a.k = (a.k || 0) + dt; this.pinta(a);
    }
  }
  pinta(a) {
    const { g, M } = a, v = clamp(a.sp / (a.cao ? 1.5 : 1.2), 0, 1), corre = clamp((a.sp - 2.5) / 2.5, 0, 1), A = lerp(.42, .75, corre) * v, D = a.dt || 0; g.position.set(a.x, a.y - D * M.alt * M.e * .62 + Math.abs(Math.sin(a.f)) * .03 * M.H * v, a.z); g.rotation.set(corre * Math.sin(a.f) * .07, a.h, 0);
    // a passo as patas vão em diagonal; a correr, as da frente contra as de trás
    a.pt.forEach(([c, b], i) => { const tr = i > 1, F = a.f + lerp([0, Math.PI, Math.PI, 0][i], [0, .5, Math.PI, Math.PI + .5][i], corre), s = Math.sin(F), l = Math.max(0, Math.cos(F)); c.rotation.x = lerp(-s * A + (tr ? .08 : -.02), tr ? -1.15 : -1.35, D); b.rotation.x = lerp(l * A * 1.5 * (tr ? 1 : 1) + (tr ? .02 : 0), tr ? 1.1 : 1.35, D) ; });
    a.pesc.rotation.set((a.cao ? -.08 : 0) + a.cab * M.baixa + Math.sin(a.f * 2) * .05 * v - (a.lat > 0 ? .35 * Math.sin(a.lat / .16 * Math.PI) : 0) + (a.cab > .5 ? Math.sin(a.k * 3) * .04 : 0) + D * .25, Math.sin(a.k * .5 + a.id * 9) * .25 * (1 - v) * (1 - a.cab * .6), 0); a.rabo.rotation.set(0, 0, 0); if (a.cao) a.rabo.rotation.y = Math.sin(a.k * (a.lat > 0 ? 16 : 7)) * .5 * (1 - D * .8); else { a.rabo.rotation.z = Math.sin(a.k * 1.7) * .14 + Math.max(0, Math.sin(a.k * .6 + a.id * 7) - .8) * 2 * Math.sin(a.k * 9); a.rabo.rotation.x = -corre * .7; }
  }
}
