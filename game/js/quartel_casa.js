// A casa do quartel, na Rua do Castelo: um quarto pequeno de teto abobadado, só com uma cama e um armário. O interior é inventado.
// A porta só abre com a chave, ou seja, a quem a comprou na Mobilária (lares.js). Por fora está em quartel.js, no vão CASA.
// Medidas da casa: x ao longo da frente, a contar da ponta do quartel; z para fora (dentro é negativo); y a contar do chão do quarto.
import { THREE, Geo, rgb, lerp, clamp, hash, damp } from './util.js';
import { Sala } from './sala.js';
import { PortaSimples } from './portas.js';
import { ITENS, cheio } from './inventario.js';
import { PORTA } from './quartel.js';

const ZF = -4.55, ZR = -.24, ARR = 1.95, TETO = 2.92, LG = 1.72;   // fundo, parede da rua, onde nasce a abóbada, meio do teto, meia largura
const CAL = rgb(0xf3efe5), BARRO = rgb(0xa9613f), MAD = rgb(0x6b4a30), MADC = rgb(0x86603f), PINHO = rgb(0xa97c4e), FERRO = rgb(0x2b2d30), LATAO = rgb(0xb08d4a), LENCOL = rgb(0xf0ede4), MANTA = rgb(0x4a5f52), VIDRO = rgb(0x2b3238), CASTE = rgb(0x40372e);
// o armário guarda vinte coisas, com o mesmo feitio do inventário
const LUG = 20;
export const abreArmario = L => Array.from({ length: LUG }, (_, i) => { const q = Array.isArray(L) ? L[i] : null; return Array.isArray(q) && Object.hasOwn(ITENS, q[0]) && q[1] >= 1 ? [q[0], Math.min(cheio(q[0]), q[1] | 0)] : null; });

export class CasaQuartel extends Sala {
  monta(G) {
    this.G = G; this.nivel = 0; this.trava = 99; const w = this.w = G.w, C = w.casaQuartel, F = this.F = C.f; this.m = C.m; this.X0 = C.m - LG; this.X1 = C.m + LG; this.PA = [C.m + PORTA[0] + .06, C.m + PORTA[1] - .06]; this.FL = C.y + .2; this.R0 = Math.atan2(F.nx, F.nz);
    this.luzTipo = 2; this.luzBox = [this.X0, this.X1, ZF, -.1]; this.luzY = [-.2, TETO]; this.luzCor = [.80, .70, .55]; [this.cx, this.cz] = this.mundo(C.m, -2.3);
    this.g = new THREE.Group(); this.g.position.set(F.p[0], this.FL, F.p[1]); this.g.rotation.y = this.R0; w.group.add(this.g); this.constroi(); this.paredes(); this.chao(); this.g.updateMatrixWorld(true); this.inv = this.g.matrixWorld.clone().invert();
  }
  dentroDe(x, z) { return z < -.06 && z > ZF - .1 && x > this.X0 - .1 && x < this.X1 + .1; }
  zona(p) { if (Math.abs(p.x - this.cx) > 6 || Math.abs(p.z - this.cz) > 6 || p.y > this.FL + 2.4 || p.y < this.FL - .8) return 0; return this.dentroDe(...this.local(p)) ? 1 : 0; }
  teto() { return this.FL + TETO - .1; }
  chao() {
    const { w, FL } = this, H = w.H; w.H = (X, Z, y) => { const a = X - this.cx, b = Z - this.cz; if (a * a + b * b > 20 || y !== undefined && y < 1e8 && y > FL + 2.8) return H(X, Z, y); const [x, z] = this.local({ x: X, z: Z }); if (this.dentroDe(x, z)) return FL; if (z > -.07 && z < .5 && x > this.PA[0] - .1 && x < this.PA[1] + .1) return Math.max(H(X, Z, y), lerp(FL, H(X, Z, y), clamp(z / .5, 0, 1))); return H(X, Z, y); };
  }
  paredes() {
    const { w, FL, m, PA } = this, A = (x0, z0, x1, z1, topo = 2.9, th = .05) => { const e = w.addEdge(...this.mundo(x0, z0), ...this.mundo(x1, z1), FL + topo, th); if (e) e.bot = FL - 9; return e || {}; };
    // o quartel nasceu com paredes maciças, tiradas em sala.js: as dos lados e a de trás voltam aqui com grossura
    for (const i of [1, 2, 3]) { const f = w.B[225].F[i]; w.addEdge(...f.p, ...f.q, w.B[225].eave + 1, .1); }
    A(this.X0, -.1, this.X0, ZF); A(this.X1, -.1, this.X1, ZF); A(this.X0, ZF, this.X1, ZF); A(PA[0], -.05, PA[1], -.05, 2).largo = .325; this.tranca = A(PA[0], -.06, PA[1], -.06, 2, .04);
    A(m - 1.22, ZF + .1, m - 1.22, ZF + 1.92, .6, .42); A(this.X1 - .3, -2.05, this.X1 - .3, -3.35, 2, .24);
  }
  constroi() {
    const { w, g: raiz, m, X0, X1, PA } = this, g = new Geo({ uv: 2 }), pb = w.pb, LU = { uv: [0, 0] }, lamp = new Geo({ uv: 2 });
    const b = (x0, x1, y0, y1, z0, z1, c, q = g) => q.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, Math.abs(z1 - z0), c, pb, 0, 1, 1, true);
    const malha = (P, nu, nv, n, cor) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, c]) => P(a / nu, c / nv)); g.quad(...q, typeof cor === 'function' ? cor(i, j) : cor, pb, pb, pb, pb, typeof n === 'function' ? n((i + .5) / nu) : n); } };
    // cal irregular: cada bocado de parede com um tom quase igual, mais escura e gasta ao pé do chão
    const cal = (i, j) => CAL.map(v => v * (.955 + hash(i, j + 7) * .06 - (j ? 0 : .09 + hash(i, 3) * .05)));
    malha((a, c) => [X0, c * ARR, lerp(ZR, ZF, a)], 14, 6, [1, 0, 0], cal); malha((a, c) => [X1, c * ARR, lerp(ZF, ZR, a)], 14, 6, [-1, 0, 0], cal);
    const ar = t => { const a = Math.PI * (1 - t); return [m + Math.cos(a) * LG, ARR + Math.sin(a) * (TETO - ARR)]; }; malha((a, c) => { const [x, y] = ar(a); return [x, y, lerp(ZR, ZF, c)]; }, 16, 12, t => { const a = Math.PI * (1 - t); return [-Math.cos(a) * .8, -Math.sin(a), 0]; }, (i, j) => CAL.map(v => v * (.96 + hash(i, j) * .045)));
    // topos: a parede do fundo e a da rua, com o vão da porta
    const topo = (z, n, fura) => { const N = 24, T = x => { const k = clamp((x - m) / LG, -1, 1); return ARR + (TETO - ARR) * Math.sqrt(1 - k * k); }, X = [...Array.from({ length: N + 1 }, (_, i) => X0 + (X1 - X0) * i / N), ...(fura ? PA : [])].sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i++) { const p = X[i], q = X[i + 1]; if (q - p < .003) continue; const c = (p + q) / 2, y0 = fura && c > PA[0] && c < PA[1] ? 2 : 0; for (let j = 0; j < 7; j++) { const h = (x, k) => Math.max(y0, y0 + (T(x) - y0) * k / 7); g.quad([p, h(p, j), z], [q, h(q, j), z], [q, h(q, j + 1), z], [p, h(p, j + 1), z], cal(i, y0 ? 5 : j), pb, pb, pb, pb, n); } } }; topo(ZF, [0, 0, 1]); topo(ZR, [0, 0, -1], 1);
    // tijoleira velha, assente de través
    { const l = .3, d = .15, nz = Math.ceil((ZR - ZF + .2) / d), nx = Math.ceil((X1 - X0) / l) + 1; b(X0, X1, -.05, -.003, ZF, 0, rgb(0x8d7c68)); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x0 = X0 + i * l - (j % 2) * l / 2, a = Math.max(X0, x0 + .004), c = Math.min(X1, x0 + l - .004), z0 = ZF + j * d; if (c - a < .02 || z0 > -.01) continue; const k = .8 + hash(i, j) * .34, z1 = Math.min(0, z0 + d - .007); g.quad([a, 0, z1], [c, 0, z1], [c, 0, z0], [a, 0, z0], [BARRO[0] * k, BARRO[1] * k * .98, BARRO[2] * k * (.9 + hash(j, i) * .2)], pb, pb, pb, pb, [0, 1, 0]); } }

    // ---------- cama de ferro encostada ao canto do fundo
    { const x0 = m - 1.66, x1 = m - .78, z0 = ZF + .06, z1 = ZF + 1.98; for (const [z, h] of [[z0, 1.02], [z1, .74]]) { for (const x of [x0, x1]) { b(x - .02, x + .02, 0, h, z - .02, z + .02, FERRO); g.lathe(x, h, z, [[.02, 0], [.034, .025], [.02, .055], [0, .06]], 10, LATAO, pb); } b(x0, x1, h - .06, h - .03, z - .014, z + .014, FERRO); b(x0, x1, .36, .39, z - .014, z + .014, FERRO); for (let i = 1; i < 7; i++) { const x = lerp(x0, x1, i / 7); b(x - .008, x + .008, .38, h - .04, z - .008, z + .008, FERRO); } }
      for (const x of [x0, x1]) b(x - .014, x + .014, .3, .36, z0, z1, FERRO); b(x0 + .02, x1 - .02, .34, .5, z0 + .04, z1 - .04, LENCOL.map(v => v * .94)); b(x0 - .01, x1 + .02, .3, .53, z0 + .66, z1 - .03, MANTA); b(x0 - .012, x1 + .024, .5, .545, z0 + .5, z0 + .74, LENCOL); for (let i = 0; i < 3; i++) b(x0 - .012, x1 + .023, .3, .533, z1 - .3 - i * .1, z1 - .27 - i * .1, rgb(0xc9b98c));
      g.box((x0 + x1) / 2, .5, z0 + .26, .66, .11, .36, LENCOL, pb, .04, .92, .86, true); }
    // ---------- armário de madeira na parede da direita; as duas portas abrem quando se mexe nele
    { const x0 = X1 - .56, x1 = X1 - .02, z0 = -3.36, z1 = -2.04, h = 1.94, t = .03, C = MADC; b(x0, x1, .08, .11, z0, z1, C); b(x0, x1, h - .03, h, z0, z1, C); b(x1 - .02, x1, .08, h, z0, z1, MAD); for (const z of [z0, z1 - t]) b(x0, x1, 0, h, z, z + t, C); b(x0 - .03, x1, h, h + .05, z0 - .03, z1 + .03, MAD); b(x0 + .02, x1, 0, .08, z0 + .03, z1 - .03, MAD); const md = (z0 + z1) / 2; b(x0 + .02, x1, .1, h - .03, md - .012, md + .012, C); for (const y of [.55, 1.0, 1.45]) b(x0 + .02, x1, y, y + .022, md, z1 - t, PINHO); b(x0 + .02, x1, 1.6, 1.622, z0 + t, md, PINHO); b(x0 + .28, x0 + .305, 1.5, 1.525, z0 + t, md, LATAO);
      this.portas = [[z0 + .005, 1], [z1 - .005, -1]].map(([z, s]) => { const q = new Geo({ uv: 2 }), l = (z1 - z0) / 2 - .008, k = (u0, u1, y0, y1, d0, d1, c) => q.box((d0 + d1) / 2, y0, s * (u0 + u1) / 2, d1 - d0, y1 - y0, u1 - u0, c, pb, 0, 1, 1, true); k(0, l, .12, h - .04, -.022, 0, C.map(v => v * 1.06)); for (const [a, c] of [[.2, .98], [1.08, h - .13]]) { k(.08, l - .08, a, c, -.03, -.022, MAD); k(.11, l - .11, a + .03, c - .03, -.036, -.03, C); } k(l - .05, l - .025, .98, 1.1, -.055, -.022, LATAO); this.pinta(q, x0, z); const o = new THREE.Group(); o.add(new THREE.Mesh(q.build(), w.mat.dentro)); o.position.set(x0, 0, z); o.s = s; raiz.add(o); return o; }); this.ab = 0; }
    // aro da porta visto de dentro
    for (const [p, q, h0, h1] of [[PA[0] - .07, PA[0], 0, 2.07], [PA[1], PA[1] + .07, 0, 2.07], [PA[0] - .07, PA[1] + .07, 2, 2.07]]) b(p, q, h0, h1, ZR - .035, ZR + .03, CASTE);
    // lâmpada pendurada no fio, e o interruptor ao pé da porta
    b(m - .005, m + .005, 2.38, TETO, -2.405, -2.395, FERRO); g.lathe(m, 2.3, -2.4, [[.022, 0], [.026, .06], [.012, .09]], 8, FERRO, pb); lamp.lathe(m, 2.18, -2.4, [[0, 0], [.035, .025], [.045, .06], [.03, .1], [.018, .125]], 10, [1, .93, .74], LU); b(PA[1] + .16, PA[1] + .24, 1.1, 1.22, ZR - .012, ZR, rgb(0xe9e5da));

    this.pinta(g, 0, 0); const bola = new THREE.Sphere(new THREE.Vector3(this.cx, this.FL + 1.4, this.cz), 4), junta = (ge, mt) => { const k = new THREE.Mesh(ge.build(), mt); k.boundingSphere = bola; k.frustumCulled = false; k.userData.far = 45; w.cull.push(k); raiz.add(k); }; junta(g, new THREE.MeshBasicMaterial({ map: w.A.tex, vertexColors: true, side: THREE.DoubleSide })); junta(lamp, new THREE.MeshBasicMaterial({ vertexColors: true }));
    // ---------- a porta da rua: vidro escuro em aro cor de latão velho, como as dos outros vãos
    { const l = PA[1] - PA[0] - .01, q = new Geo({ uv: 2 }), t = (x0, x1, y0, y1, d, c) => q.box((x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, d, c, pb, 0, 1, 1, true); t(0, l, .01, 1.99, .03, VIDRO); for (const [a, c, p, s] of [[0, .06, .01, 1.99], [l - .06, l, .01, 1.99], [0, l, .01, .1], [0, l, 1.92, 1.99]]) t(a, c, p, s, .045, CASTE); for (const z of [.045, -.045]) { q.box(l - .1, 1.0, z, .13, .022, .022, LATAO, pb, 0, 1, 1, true); q.box(l - .05, .93, z * .62, .045, .17, .012, LATAO, pb, 0, 1, 1, true); }
      const o = new THREE.Group(); o.add(new THREE.Mesh(q.build(), w.mat.dentro)); o.position.set(PA[0] + .005, 0, -.02); raiz.add(o); this.folha = o; this.porta = new PortaSimples(o, l - .12); }
  }
  // luz da lâmpada, calculada uma vez em cada vértice
  pinta(k, X, Zo) { const L0 = [[this.m, 2.12, -2.4, [1, .86, .62], 2.3], [this.m + .18, 1.5, -.3, [.8, .88, 1], .45]]; for (let i = 0; i < k.nv; i++) { const x = k.p.a[i * 3] + X, y = k.p.a[i * 3 + 1], z = k.p.a[i * 3 + 2] + Zo, nx = k.nr.a[i * 4] / 127, ny = k.nr.a[i * 4 + 1] / 127, nz = k.nr.a[i * 4 + 2] / 127, L = [.25, .225, .195]; for (const [a, h, c, cor, I] of L0) { const p = a - x, q = h - y, r = c - z, D = p * p + q * q + r * r, l = Math.sqrt(D) || 1, v = I * (.22 + .78 * Math.max(0, (p * nx + q * ny + r * nz) / l)) / (1 + .75 * D); for (let j = 0; j < 3; j++) L[j] += cor[j] * v; } for (let j = 0; j < 3; j++) k.c.a[i * 4 + j] = Math.min(255, k.c.a[i * 4 + j] * Math.min(L[j], 1.1)); } }
  tapa(x, z, X, Z) { const [a, p] = this.local({ x, z }), [c, q] = this.local({ x: X, z: Z }); let t = 1; for (const [u, v, L, s] of [[a, c, this.X0 + .15, -1], [a, c, this.X1 - .15, 1], [p, q, ZF + .15, -1], [p, q, ZR - .12, 1]]) if (s * (v - L) > 0) t = Math.min(t, s * (u - L) < 0 ? (L - u) / (v - u) : .05); return clamp(t, .05, 1); }

  passo(dt) {
    const G = this.G, P = G.P, d = Math.hypot(P.x - this.cx, P.z - this.cz); this.g.visible = d < 90; this.nivel = G.dentro ? 0 : this.zona(P); this.trava = 99; if (d > 60) return;
    if (this.porta.pq && d > 7) this.porta.pq = 0; this.porta.passo(dt, (k, v) => G.snd.sfx(k, v)); this.tranca.top = this.porta.pa > .6 ? -1e4 : this.FL + 2;
    this.ab = damp(this.ab, G.malas?.v?.armario ? 1 : 0, 7, dt); for (const o of this.portas) o.rotation.y = -o.s * this.ab * 1.75;
  }
  limpa() { this.fechaCarta(); }
  rumo(p, alvo) { return alvo; }
  meu() { return this.G.lares.has('quartel'); }
  mexe() { const P = this.G.P, [, z] = this.local(P), lado = z > 0 ? 1 : -1; P.h = this.rot(lado > 0 ? Math.PI : 0); this.porta.mexe(P, lado); this.porta.dir = 1; }   // abre sempre para dentro
  // cá fora, em frente à porta
  entrada(E) {
    const G = this.G, [x, z] = this.local(G.P), c = (this.PA[0] + this.PA[1]) / 2; if (G.dentro || G.mont || Math.abs(x - c) > .85 || z < -.1 || z > 1.5) return '';
    if (!this.meu()) { if (E) { G.snd.sfx('door', .5); G.hud.toast('Está trancada. Esta casa vende-se na Mobilária, na Rua 25 de Abril.'); } return 'Casa do quartel: trancada'; }
    if (E) this.mexe(); return this.porta.pq ? 'E: fechar a porta' : 'E: abrir com a chave';
  }
  interage(E) {
    const G = this.G, P = G.P, [x, z] = this.local(P), m = this.m; if (P.pose === 'bench') return 'Anda para te levantares';
    if (z > -1.35 && Math.abs(x - (this.PA[0] + this.PA[1]) / 2) < .85) { if (E) this.mexe(); return this.porta.pq ? 'E: fechar a porta' : 'E: abrir a porta'; }
    if (!this.meu()) return '';
    if (x > m + .25 && z < -1.8 && z > -3.6) { if (E) { P.h = this.rot(Math.PI / 2); G.malas.abreArmario('Armário', G.armario); } return 'E: abrir o armário'; }
    if (x < m + .35 && z < -2.1) { if (E) G.dorme(); return 'E: dormir e guardar o jogo'; }
    return '';
  }
}
