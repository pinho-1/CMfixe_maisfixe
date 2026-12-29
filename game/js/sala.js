// Interior do Café Fidalgo, dentro da própria casa: entra-se a andar, e o que se vê da rua pelo vidro é o que lá está.
// Em baixo há duas salas ligadas por um arco recortado, com o balcão a passar de uma para a outra (feito a partir de uma fotografia).
// A porta dos arrumos dá para as escadas, e por cima do café fica o armazém, onde se vendem balas.
// Medidas em metros na parede da rua: X para a direita de quem olha da rua, Z negativo para dentro, Y a contar do chão do café.
import { THREE, Geo, rgb, lerp, clamp, damp, pick, hash } from './util.js';
import { Fac } from './houses.js';
import { CASA_FIDALGO } from './fidalgo.js';
import { Person, LOOK, CASA } from './actors.js';
import { PISTOLA, ARMAS } from './pistola.js';
import { ITENS, PRECO, mete, quantas } from './inventario.js';
import { PortaDupla, PortaSimples } from './portas.js';

const X0 = .1, X1 = 9.25, AX = 3.15, ZF = -5, TETO = 2.95, ALTO = 3.2, TETO2 = 5.95;             // salas de baixo; AX é a parede do arco
const EX0 = 8.25, EX1 = 9.2, PZ = -1.75, SOBE0 = -2.62, SOBE1 = -5.92, PAT = -6.65, UX = .35, UZ = -.35, UF = -5.1, UC = 6.6; // escadas, patamar e armazém
const PORTAS = [[1, 2.4], [4.85, 6.65]], BAL = [2.3, 7.3, -2.9, -3.5];                              // portas da rua; balcão: x, x, frente, trás
const PRETO = rgb(0x17181a), FERRO = rgb(0x26282b), INOX = rgb(0xa9b0b3), CINZA = rgb(0xb9bbbf), PAREDE = rgb(0xdfe0e3), CREME = rgb(0xe9ddbd), CASTE = rgb(0x3a2a20), MAD = rgb(0x6b4327), MADC = rgb(0x9a6a3c), VERM = rgb(0xb3202a), BCO = rgb(0xf2f0ea), REB = rgb(0xb9b0a0), CART = rgb(0xb08a58), JUTA = rgb(0xa58c62), VERDE = rgb(0x3f4a34), W1 = [1, 1, 1];
const rampa = z => ALTO * clamp((SOBE0 - z) / (SOBE0 - SOBE1), 0, 1);
// contorno do arco: um arco grande e um pequeno de cada lado
const ZC = -2.55, lobo = (z, c, r, h) => Math.abs(z - c) < r ? h * Math.sqrt(1 - ((z - c) / r) ** 2) : 0, arco = z => 1.85 + Math.max(lobo(z, ZC, 1.3, .74), lobo(z, ZC - 1.5, .5, .36), lobo(z, ZC + 1.5, .5, .36)), AZ0 = ZC + 2, AZ1 = ZC - 2;
const ambiente = (x, y, z) => y > 3.1 && !(x > 8.2 && z > SOBE1) ? 3 : x > 8.2 && z < PZ ? 2 : x < AX ? 1 : 0; // 0 sala grande, 1 sala do fundo, 2 escadas, 3 armazém
// luzes: [ambiente, x, y, z, cor, força]
const LUZES = [[0, 5.7, 2.75, -2.05, [.94, .98, 1], 1.35], [0, 7.9, 2.6, -1.1, [1, .97, .9], .42], [0, 6.2, 2.3, -4.35, [1, .86, .62], .4], [1, .5, 2.5, -2.3, [1, .05, .04], 2.1], [1, 1.9, 2.5, -.7, [1, .1, .06], .8], [1, 1.5, 2.3, -4, [1, .8, .55], .5], [2, 8.72, 5.2, -4, [1, .82, .58], .95], [2, 8.72, 2.7, -2.3, [1, .86, .66], .35], [3, 3, 4.9, -2.3, [1, .8, .54], 1.2], [3, 7.3, 5.3, -5.4, [1, .82, .58], .5]], BASE = [[.11, .115, .125], [.05, .036, .036], [.1, .088, .076], [.1, .088, .076]], FORCA = [.36, .3, .7, .72];

// ---------- o que se vende
const CARTA = [
  { n: 'Bica', p: 1, d: 'Curta e forte', s: 12, f: 0 },
  { n: 'Bica e pastel de nata', p: 2, d: 'O pequeno-almoço da casa', s: 35, f: 18 },
  { n: 'Sumo de laranja', p: 2, d: 'Espremido na hora', s: 50, f: 5 },
  { n: 'Tosta mista', p: 3, d: 'Com bastante manteiga', s: 0, f: 38 },
  { n: 'Bifana no pão', p: 4, d: 'Com mostarda', s: 0, f: 55 },
  { n: 'Pão com queijo', p: 4, d: 'Para levar', leva: 'merenda' },
  { n: 'Água e bolachas', p: 3, d: 'Para levar', leva: 'agua' }
];

export class Sala {
  constructor(G) { this.monta(G); }
  monta(G) {
    this.G = G; this.nivel = 0; const w = this.w = G.w, casa = w.B[CASA_FIDALGO], F = this.F = casa.F[2]; this.FL = w.shopAt.find(s => s.cafe && s.f === F).N; this.R0 = Math.atan2(F.nx, F.nz);
    this.g = new THREE.Group(); this.g.position.set(F.p[0], this.FL, F.p[1]); this.g.rotation.y = this.R0; w.group.add(this.g);
    this.constroi(); this.paredes(); this.chao(); this.gente(); this.g.updateMatrixWorld(true); this.inv = this.g.matrixWorld.clone().invert(); this.luzTipo = 1; this.ilumina();
  }
  // a gente que está cá dentro apanha a luz desta casa (só uma de cada vez: a que estiver mais perto)
  ilumina() {
    CASA.m.value.copy(this.inv); CASA.on.value = this.luzTipo;
    if (this.luzBox) CASA.box.value.set(...this.luzBox); else CASA.box.value.set(-.7, 8.2, -6.1, -.12);
    if (this.luzY) CASA.y.value.set(...this.luzY); else CASA.y.value.set(-.2, 3);
    if (this.luzCor) CASA.cor.value.set(...this.luzCor); else CASA.cor.value.set(.66, .67, .66);
  }
  // de medidas da casa para o mundo e ao contrário
  mundo(x, z) { return [this.F.x(x, z), this.F.z(x, z)]; }
  local(p) { const F = this.F, a = p.x - F.p[0], b = p.z - F.p[1]; return [a * F.dx + b * F.dz, a * F.nx + b * F.nz]; }
  rot(h) { return Math.atan2(Math.sin(h + this.R0), Math.cos(h + this.R0)); }
  // onde está alguém: 0 rua, 1 café, 2 escadas, 3 armazém
  zona(p) { const F = this.F; if (Math.abs(p.x - F.mx) > 14 || Math.abs(p.z - F.mz) > 14) return 0; const [x, z] = this.local(p); if (!(z < -.02 && x > -.6 && x < 9.98 + z * .09 && z > -5.15 - (x + .5) * .24)) return 0; if (x > 8.2 && z < PZ && z > SOBE1) return 2; return p.y > this.FL + 2 ? 3 : 1; }
  teto() { return this.FL + (this.nivel === 1 ? TETO : TETO2); }

  // ---------- chão com dois pisos: w.H(x, z, y) escolhe o piso pela altura de quem pergunta; sem y, é o de baixo
  chao() {
    const { w, F, FL } = this, H = w.H, DEG = [[.95, 2.45, .95], [4.78, 6.72, .5]];
    w.H = (X, Z, alt) => {
      const y = alt ?? 0, a = X - F.mx, b = Z - F.mz; if (a * a + b * b > 100) return H(X, Z, alt); const x = (X - F.p[0]) * F.dx + (Z - F.p[1]) * F.dz, z = (X - F.p[0]) * F.nx + (Z - F.p[1]) * F.nz;
      if (z > 0) { for (const [p, q, l] of DEG) if (x > p && x < q && z < l) return Math.max(H(X, Z), lerp(FL, H(X, Z), clamp((z - .12) / (l - .12), 0, 1))); return H(X, Z); }
      if (x < -.05 || x > 9.98 + z * .09 || z < -5.15 - (x + .5) * .24) return H(X, Z);
      if (x > 8.2 && z < PZ) return FL + Math.max(.055 * clamp((PZ - z) / .08, 0, 1), rampa(z)); return y > FL + 2 ? FL + ALTO : FL;
    };
  }

  // ---------- paredes que travam: [x, z, x, z, topo, base, grossura]
  paredes() {
    const { w, FL } = this, A = (x0, z0, x1, z1, topo = 7, base = -9, th = .05) => { const e = w.addEdge(...this.mundo(x0, z0), ...this.mundo(x1, z1), FL + topo, th); if (e) e.bot = FL + base; return e || {}; }, R = 2.98; this.A = A;
    for (const e of w.ocas || []) e.top = -Infinity;   // as paredes maciças com que a casa nasceu
    let u = 0; for (const [a, b] of PORTAS) { A(u ? u + .1 : 0, -.1, a - .1, -.1, 7, -9, .1); u = b; } A(u + .1, -.1, 9.95, -.1, 7, -9, .1); A(PORTAS[0][0] - .1, -.1, PORTAS[1][1] + .1, -.1, 7, 2.75, .1);   // parede da rua, com as portas abertas só em baixo
    for (const [a, b] of PORTAS) A(a, -.05, b, -.05, 2.6).largo = .325;
    A(9.95, -.05, 9.27, -7.4); A(9.27, -7.44, -.52, -5.12); A(-.5, -5.1, .03, -.05); A(X0, 0, X0, ZF, R); A(X0, ZF, 8.2, ZF, R); A(X1, 0, X1, PAT);
    A(8.2, PZ, 8.2, SOBE1); A(8.2, PZ, 8.3, PZ); A(9.15, PZ, X1, PZ); this.trinco = A(8.3, PZ, 9.15, PZ); this.tr = this.trinco.top;
    A(AX, 0, AX, AZ0 + .06, R, -9, .12); A(AX, AZ1 - .06, AX, ZF, R, -9, .12);
    A(BAL[0], BAL[2] - .06, BAL[1], BAL[2] - .06, 1.05); A(BAL[0], BAL[3], BAL[1], BAL[3], 1.05); A(BAL[1], -3.2, 8.2, -3.2, 1.05); A(BAL[0], BAL[2], BAL[0], ZF, 1.05);
    A(UX, UZ, 8.2, UZ, 7, 2.6); A(UX, UZ, UX, UF, 7, 2.6); A(UX, UF, UC, UF, 7, 2.6); A(UC, UF, UC, PAT, 7, 2.6); A(UC, PAT, X1, PAT, 7, 2.6);
  }

  // ---------- gente da casa
  gente() {
    const N = this.G.npc, cria = (k, x, y, z, h, look, o = {}) => { const [X, Z] = this.mundo(x, z), p = N[k] = new Person(X, Z, LOOK(look), { scale: 1, ...o }); p.h = this.rot(h); p.fixed = true; p.y = this.FL + y; p.casa = 1; return p; };
    this.zulmira = cria('fid_balcao', 4.7, 0, -4, 0, { tipo: 'mulher', skin: 0xd9a27c, hair: 0x3a2418, top: 0x1c1d20, leg: 0x2b2d31, shoe: 0x1d1a18 });
    this.fidalgo = cria('fid_balas', 3, ALTO, -1.45, Math.PI, { tipo: 'mecanico', skin: 0xb98360, hair: 0x1a1512, top: 0x2c3329, leg: 0x23262a, shoe: 0x17181a, hat: 0x1d1f20, boina: false });
    const c = [[8.32, -1, -Math.PI / 2, { tipo: 'velhote', skin: 0xc08e6c, hair: 0x8c8a86, top: 0xb9ae95, leg: 0x4b4238, shoe: 0x2a1f18, hat: 0x35322e, boina: true }, 'bench'], [3.95, -2.42, Math.PI, { tipo: 'homem', skin: 0xd9a27c, hair: 0x46301f, top: 0x2d3d55, leg: 0x37383b, shoe: 0x2a1f18 }, null], [2.72, -2.4, 2.3, { tipo: 'esguio', skin: 0xc99a78, hair: 0x1a1512, top: 0x24262a, leg: 0x2b3646, shoe: 0x1d1a18 }, 'talk'], [6.35, -2.42, 2.7, { tipo: 'nelo', skin: 0xb67e5c, hair: 0x15110f, top: 0xb07a24, leg: 0x2b2f38, shoe: 0x2a1f18 }, null]];
    this.cl = c.map(([x, z, h, look, pose], i) => { const p = cria('fid_c' + i, x, 0, z, h, look); if (pose) p.setPose(pose); p.quieto = 1; return p; });
  }

  // ---------- construção
  constroi() {
    const { w, g: raiz } = this, g = new Geo({ uv: 2 }), gs = new Geo({ uv: 2 }), pb = w.pb, R = w.A.r, T = { at: () => g }, pw = { A: w.A, S: w.S, one: w.one, pb, GT: { at: () => gs } };
    const b = (x0, x1, y0, y1, z0, z1, c) => g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, pb, 0, 1, 1, true), P = (x, y, z) => [x, y, z], fac = (x0, z0, x1, z1) => new Fac(pw, [x0, z0], [x1, z1]);
    // superfícies grandes em quadrados pequenos, para a luz das lâmpadas se notar
    const malha = (o, U, V, n, c, m = .42, uv) => { const lu = Math.hypot(...U), lv = Math.hypot(...V), nu = Math.max(1, Math.round(lu / m)), nv = Math.max(1, Math.round(lv / m)), Q = (i, j) => o.map((q, k) => q + U[k] * i / nu + V[k] * j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const e = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]].map(uv => ({ uv })) : [pb, pb, pb, pb]; g.quad(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1), c, ...e, n); } };
    const muro = (f, u0, u1, y0, y1, c, d = 0) => malha([f.x(u0, d), y0, f.z(u0, d)], [f.dx * (u1 - u0), 0, f.dz * (u1 - u0)], [0, y1 - y0, 0], [f.nx, 0, f.nz], c), corta = (f, it, u0, u1, y0, y1, d = .02, c = W1) => f.cut(T, it, u0, u1, y0, y1, d, c), rep = (f, it, u0, u1, y0, y1, m, d = .02, c = W1) => { const n = Math.max(1, Math.round((u1 - u0) / m)); for (let i = 0; i < n; i++) corta(f, it, lerp(u0, u1, i / n), lerp(u0, u1, (i + 1) / n), y0, y1, d, c); };
    const torno = (x, y, z, prof, c, n = 10) => g.lathe(x, y, z, prof, n, c, pb), A = (...q) => this.A ? this.A(...q) : (this.fila ||= []).push(q), lampada = new Geo({ uv: 2 }), luz = new Geo({ uv: 2 }), ac = (f, u, y) => { f.box(T, u - .45, u + .45, y, y + .3, 0, .22, BCO, 'ftblr'); f.box(T, u - .4, u + .4, y + .03, y + .07, .22, .225, FERRO, 'f'); };
    // ---------- sala grande e sala do fundo: ladrilho bege, paredes claras e teto cinzento
    b(8.2, X1, -.1, .055, PZ - .08, PZ, CASTE); for (const [x0, x1, z0, z1, y] of [[X0, 8.2, 0, ZF, .002], [8.2, X1, 0, PZ, .002], [8.2, X1, PZ, SOBE0, .056]]) malha([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], rgb(0xcdbf9f), .6, R.ladr);
    malha([X0, TETO, -.2], [X1 - X0, 0, 0], [0, 0, PZ + .2], [0, -1, 0], CINZA); malha([X0, TETO, PZ], [8.15 - X0, 0, 0], [0, 0, ZF - PZ], [0, -1, 0], CINZA);
    const RUA = fac(X1, -.2, X0, -.2), ESQ = fac(X0, -.2, X0, ZF), DIR = fac(X1, PZ, X1, -.2), FUN = fac(X0, ZF, 8.15, ZF), DIV = fac(8.15, ZF, 8.15, PZ), ARR = fac(8.15, PZ, X1, PZ), rx = x => X1 - x;
    muro(ESQ, 0, ESQ.L, 0, TETO, PAREDE); muro(DIR, 0, DIR.L, 0, TETO, PAREDE); muro(FUN, 0, FUN.L, 0, 1.75, CREME); muro(FUN, 0, FUN.L, 1.75, TETO, PAREDE); muro(DIV, 0, DIV.L, 0, TETO, PAREDE); muro(ARR, 0, .15, 0, TETO, PAREDE); muro(ARR, 1, ARR.L, 0, TETO, PAREDE); muro(ARR, .15, 1, 2.15, TETO, PAREDE);
    // parede da rua: portas, bandeira de vidro e ombreiras
    { let u = 0; for (const [a, c] of [...PORTAS].reverse()) { muro(RUA, u, rx(c), 0, TETO, PAREDE); u = rx(a); muro(RUA, rx(c), rx(a), 2.5, TETO, PAREDE); b(a, a + .05, 0, 2.5, -.2, 0, PRETO); b(c - .05, c, 0, 2.5, -.2, 0, PRETO); b(a - .02, c + .02, 2.44, 2.64, -.19, -.01, PRETO); b(a, c, 2.08, 2.14, -.15, -.08, PRETO); for (const [p, q] of [[rx(c) - .09, rx(c)], [rx(a), rx(a) + .09]]) RUA.box(T, p, q, 0, 2.59, 0, .025, PRETO, 'ftlr'); RUA.box(T, rx(c), rx(a), 2.5, 2.59, 0, .025, PRETO, 'ftb'); } muro(RUA, u, RUA.L, 0, TETO, PAREDE); }
    // parede do arco, com o cordão torcido à volta
    { const n = 56, z = i => lerp(AZ0, AZ1, i / n), h = .12; for (const s of [1, -1]) { const x = AX + s * h; malha([x, 0, -.2], [0, 0, AZ0 + .2], [0, TETO, 0], [s, 0, 0], PAREDE); malha([x, 0, AZ1], [0, 0, ZF - AZ1], [0, TETO, 0], [s, 0, 0], PAREDE); for (let i = 0; i < n; i++) { const p = z(i), q = z(i + 1), a = arco(p), c = arco(q), m = Math.max(a, c); g.quad(P(x, a, p), P(x, c, q), P(x, m + .2, q), P(x, m + .2, p), PAREDE, pb, pb, pb, pb, [s, 0, 0]); g.quad(P(x, m + .2, p), P(x, m + .2, q), P(x, TETO, q), P(x, TETO, p), PAREDE, pb, pb, pb, pb, [s, 0, 0]); } }
      for (let i = 0; i < n; i++) { const p = z(i), q = z(i + 1), a = arco(p), c = arco(q); g.quad(P(AX - h, a, p), P(AX + h, a, p), P(AX + h, c, q), P(AX - h, c, q), PAREDE, pb, pb, pb, pb, [0, -1, 0]); } for (const [q, s] of [[AZ0, -1], [AZ1, 1]]) malha([AX - h, 0, q], [2 * h, 0, 0], [0, 1.85, 0], [0, 0, s], PAREDE);
      let d = 0; for (let i = 0; i < 900; i++) { const t = i / 900, p = lerp(AZ0 + .14, AZ1 - .14, t), q = lerp(AZ0 + .14, AZ1 - .14, (i + 1) / 900), y = v => arco(clamp((v - ZC) * .935 + ZC, AZ1 + .002, AZ0 - .002)) + .14; d += Math.hypot(q - p, y(q) - y(p)); if (d < .062) continue; d = 0; for (const s of [1, -1]) g.box(AX + s * (h + .015), y(q) - .035, q, .05, .07, .046, i % 2 ? rgb(0x1f1b19) : rgb(0x2f2824), pb, .5 * s); } }
    // balcão preto a atravessar o arco: frente de azulejo escuro, tampo e bancada de inox do lado de dentro
    { const [x0, x1, z0, z1] = BAL, f = fac(x0, z0, x1, z0); b(x0, x1, 0, 1.03, z1, z0, rgb(0x1c1d20)); for (let i = 0; i < 40; i++) for (let j = 0; j < 6; j++) { const u = (i + .5) * (x1 - x0) / 40, k = .75 + hash(i, j) * .6; g.box(x0 + u, .17 + j * .135, z0 + .006, .105, .115, .014, rgb(0x24262b).map(v => v * k * 3.2), pb); } b(x0 - .06, x1 + .06, 1.03, 1.09, z1 - .06, z0 + .1, rgb(0x44474d)); b(x0 - .06, x1 + .06, 1.028, 1.04, z0 + .1, z0 + .108, rgb(0x4a4d52)); b(x0, x1, .14, .17, z0 + .13, z0 + .16, INOX);
      b(x0 + .1, x1 - .1, .78, .83, z1 - .48, z1, INOX); b(x0 + .1, x1 - .1, 0, .78, z1 - .42, z1, rgb(0x77604a)); for (let x = x0 + .7; x < x1 - .3; x += .75) b(x, x + .02, .08, .74, z1 - .43, z1 - .42, CASTE); b(4.9, 5.4, .8, .835, z1 - .4, z1 - .08, FERRO); b(x1, 8.15, 1.0, 1.04, -3.42, -2.98, rgb(0x2c2e33)); b(8.02, 8.15, 0, 1, -3.25, -3.15, CASTE); b(x0, x0 + .05, 0, 1.03, ZF, z1, CASTE);
      const cz = z0 - .2; torno(5.45, 1.09, cz, [[.16, 0], [.19, .05], [.185, .06], [0, .03]], PRETO, 14); torno(4.95, 1.09, cz - .1, [[.12, 0], [.13, .012], [0, .008]], BCO, 14); b(4.05, 4.4, 1.09, 1.29, cz - .22, cz + .02, BCO); b(4.05, 4.4, 1.16, 1.2, cz - .222, cz + .022, VERM); b(6.6, 6.95, 1.09, 1.32, cz - .28, cz + .04, PRETO); b(6.63, 6.92, 1.32, 1.5, cz - .24, cz - .19, FERRO); torno(3.45, 1.09, cz - .06, [[.08, 0], [.05, .04], [.04, .36], [0, .4]], rgb(0xb9bfc1)); b(3.42, 3.48, 1.36, 1.5, cz - .02, cz + .12, VERM);
      for (const [x, z, c] of [[3.8, .02, 0], [4.72, .03, 1], [6.1, .04, 0], [5.9, -.05, 2], [2.75, 0, 0], [7.05, .05, 1]]) c === 0 ? torno(x, 1.09, cz + z, [[.032, 0], [.034, .15], [.013, .2], [.013, .26], [0, .262]], rgb(0x3a2413), 8) : c === 1 ? torno(x, 1.09, cz + z, [[.06, 0], [.065, .012], [.035, .016], [.04, .06], [0, .055]], BCO, 9) : torno(x, 1.09, cz + z, [[.03, 0], [.037, .13], [0, .12]], rgb(0xe0b040), 8);
      for (const x of [4.9, 5.75, 6.95]) { torno(x, 0, z0 + .62, [[.19, 0], [.19, .02], [.025, .04], [.025, .7], [.17, .71], [.17, .78], [0, .79]], PRETO, 12); A(x - .03, z0 + .62, x + .03, z0 + .62, .8, -9, .13); } }
    // atrás do balcão: prateleiras com garrafas, expositores vermelhos, bancada, máquina do café e balde
    { const cor = [0x2c4a2a, 0x5a2f14, 0xb9a874, 0x7c1a1a, 0xc99b3a, 0x1e2a33, 0x87a7a0, 0xa64f1c, 0xe4e0d2], garrafa = (x, y, z, i) => { const r = .032 + hash(i, 2) * .012, h = .24 + hash(i, 5) * .09, c = rgb(cor[hash(i, 9) * cor.length | 0]); torno(x, y, z, [[r, 0], [r, h * .58], [r * .36, h * .76], [r * .36, h], [0, h]], c, 7); b(x - r * .9, x + r * .9, y + h * .16, y + h * .42, z + r * .6, z + r + .003, hash(i, 1) < .5 ? BCO : rgb(0xd9b45a)); };
      let n = 0; for (const [x0, x1, y] of [[4.35, 8.05, 1.98], [4.9, 8.05, 1.52]]) { b(x0, x1, y, y + .045, ZF, ZF + .3, CASTE); for (let x = x0 + .3; x < x1; x += 1.15) b(x, x + .03, y - .16, y, ZF, ZF + .24, CASTE); for (let x = x0 + .09; x < x1 - .05; x += .098 + hash(n, 3) * .05) { n++; if (hash(n, 7) < .1) continue; garrafa(x, y + .045, ZF + .11 + hash(n, 4) * .07, n); } }
      for (const y of [.98, 1.28, 1.58, 1.86]) { b(3.42, 4.2, y, y + .025, ZF, ZF + .24, VERM); b(3.42, 4.2, y + .025, y + .06, ZF + .225, ZF + .24, VERM); if (y < 1.8) for (let i = 0; i < 5; i++) { const x = 3.46 + i * .147, c = [0xb3202a, 0xf2f0ea, 0x1f7a45, 0xd9a12e, 0xf2f0ea, 0x8a2a2a][hash(i, y * 7) * 6 | 0]; b(x, x + .125, y + .025, y + .13 + hash(i, y) * .1, ZF + .05, ZF + .21, rgb(c)); } } for (const x of [3.42, 4.18]) b(x, x + .02, .95, 2.05, ZF, ZF + .24, VERM);
      b(4.4, 8.1, 0, .9, ZF, ZF + .5, rgb(0x6d5a45)); b(4.38, 8.12, .9, .95, ZF, ZF + .54, INOX); for (let x = 5.1; x < 8; x += .75) b(x, x + .02, .08, .84, ZF + .5, ZF + .51, CASTE); b(5.55, 6.5, .95, 1.44, ZF + .06, ZF + .46, INOX); corta(FUN, 'maqc', 5.55 - X0, 6.5 - X0, .95, 1.44, .465); b(6.75, 7.05, .95, 1.4, ZF + .1, ZF + .4, PRETO); corta(DIV, 'ementa', .55, 1.05, 1.5, 2.2, .02);
      torno(7.75, 0, -4.1, [[.17, 0], [.2, .5], [.215, .52], [.19, .53], [0, .4]], PRETO, 14); b(4.24, 4.32, 1.1, 1.55, ZF + .01, ZF + .06, rgb(0x5b544c)); }
    // parede da televisão, ao pé do arco: ar condicionado, estante preta, molduras vermelhas; saída por cima da porta
    b(3.32, 4.62, 2.12, 2.15, -.42, -.2, PRETO); b(3.45, 3.72, 2.15, 2.34, -.4, -.25, PRETO); b(3.8, 3.95, 2.15, 2.24, -.38, -.27, FERRO); ac(RUA, rx(4.05), 2.44); RUA.box(T, rx(4.35), rx(3.62), 1.52, 1.97, .03, .09, PRETO, 'ftblr'); corta(RUA, 'tvf', rx(4.32), rx(3.65), 1.55, 1.94, .095);
    for (const [x, y] of [[4.4, 1.62], [3.35, 1.62], [7, 1.55], [7.4, 1.55]]) { RUA.box(T, rx(x + .24), rx(x), y, y + .3, 0, .02, VERM, 'ftblr'); RUA.box(T, rx(x + .21), rx(x + .03), y + .035, y + .265, .02, .024, BCO, 'f'); } RUA.box(T, rx(3.95), rx(3.75), 1.12, 1.32, 0, .01, rgb(0x2fae62), 'f');
    RUA.sign('h_saida', rx(6.02), rx(5.6), 2.64, 2.82, .02); RUA.sign('h_saida', rx(1.88), rx(1.52), 2.64, 2.8, .02); RUA.box(T, rx(6.75), rx(6.2), 2.68, 2.78, 0, .07, rgb(0xd5d7d8), 'ftblr'); for (const [p, q, y] of [[4.6, 6.9, 2.9], [6.9, 9.2, 2.86]]) RUA.box(T, rx(q), rx(p), y, y + .025, 0, .025, BCO, 'fb'); corta(DIR, 'quadr', .3, 1.1, 1.45, 2, .02);
    // lâmpada fluorescente dupla
    b(5.05, 6.35, TETO - .06, TETO, -2.15, -1.95, BCO); for (const z of [-2.1, -2]) lampada.box(5.7, TETO - .095, z, 1.24, .032, .032, [1, 1, 1], { uv: [0, 0] }, 0, 1, 1, true); b(5.7, 5.72, TETO - .02, TETO, -1.95, -.2, BCO);
    // sala do fundo: fita de luz vermelha, gambiarra, nome na parede, relógio, arca iluminada e casa de banho
    { lampada.box(X0 + .03, 2.62, -2.6, .02, .03, 4.7, [1, .1, .08], { uv: [0, 0] }, 0, 1, 1, true); lampada.box(1.6, 2.62, ZF + .03, 2.9, .03, .02, [1, .1, .08], { uv: [0, 0] }, 0, 1, 1, true); for (let i = 0; i < 26; i++) { const z = -.35 - i * .178, y = 2.42 - Math.sin((i % 13) / 13 * Math.PI) * .13; b(X0 + .02, X0 + .03, y + .02, y + .03, z - .1, z + .09, FERRO); lampada.box(X0 + .05, y - .02, z, .03, .04, .03, i % 3 ? [1, .72, .4] : [1, .25, .15], { uv: [0, 0] }); }
      ESQ.sign('h_fidw', 1.55, 3.15, 1.75, 2.15, .02); torno(0, -9, 0, [[0, 0], [0, .01]], PRETO, 3); { const y = 1.85, z = -1.05; for (const [r, d, c] of [[.17, .02, PRETO], [.145, .03, BCO]]) for (let i = 0; i < 18; i++) { const q = i / 18 * 6.283, s = (i + 1) / 18 * 6.283; g.tri([X0 + d, y, z], [X0 + d, y + Math.cos(q) * r, z + Math.sin(q) * r], [X0 + d, y + Math.cos(s) * r, z + Math.sin(s) * r], c, pb, pb, pb, [1, 0, 0]); } b(X0 + .035, X0 + .04, y, y + .1, z - .006, z + .006, PRETO); b(X0 + .035, X0 + .04, y - .006, y + .006, z, z + .075, PRETO); }
      for (const [u, y, l] of [[3.5, 1.5, .5], [4.1, 1.62, .4]]) corta(ESQ, 'quadr', u, u + l, y, y + l * .7, .02); ac(ESQ, 2.4, 2.24); b(.14, .84, 0, 1.92, ZF, ZF + .6, rgb(0xa51e26)); corta(FUN, 'frigo', .05, .73, .02, 1.9, .605); lampada.box(.49, 1.93, ZF + .56, .6, .02, .03, [.7, .85, 1], { uv: [0, 0] }); b(1.0, 1.88, 0, 2.12, ZF, ZF + .025, CASTE); corta(FUN, 'door1', .95, 1.73, .02, 2.07, .03, rgb(0x6a4a30)); FUN.sign('h_wc', 1.19, 1.49, 1.52, 1.69, .045, [1, 1, 1, .9]);
      b(2.42, 3, 1.5, 1.53, ZF, ZF + .16, CASTE); for (let i = 0; i < 7; i++) torno(2.47 + i * .08, 1.53, ZF + .08, [[.028, 0], [.028, .09], [.03, .1], [0, .12]], [rgb(0xb3541e), rgb(0xd9b45a), rgb(0x4a5a2c)][i % 3], 7); }
    // mesas e cadeiras
    this.lugares = []; const cadeira = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h), q = (a, d, y0, y1, l, e, k) => g.box(x + a * c + d * s, y0, z - a * s + d * c, l, y1 - y0, e, k, pb, h); q(0, 0, .43, .47, .4, .4, MAD); q(0, -.18, .47, .9, .38, .035, CASTE); for (const a of [-.16, .16]) for (const d of [-.16, .16]) q(a, d, 0, .43, .035, .035, FERRO); };
    for (const [x, z, ch] of [[7.55, -1, [-1, 1]], [.72, -3.55, [2]], [.72, -1.55, [2]]]) { torno(x, 0, z, [[.22, 0], [.2, .03], [.035, .05], [.035, .72]], FERRO); torno(x, .72, z, [[.36, 0], [.37, .02], [.36, .035], [0, .035]], rgb(0x4a3a2c), 16); A(x - .04, z, x + .04, z, .9, -9, .3); torno(x + .12, .755, z - .08, [[.032, 0], [.034, .15], [.013, .2], [.013, .26], [0, .262]], rgb(0x3a2413), 8); b(x - .17, x - .07, .755, .86, z + .06, z + .12, VERM); for (const s of ch) { const X = s === 2 ? x : x + s * .77, Z = s === 2 ? z - .77 : z, h = s === 2 ? 0 : s > 0 ? -Math.PI / 2 : Math.PI / 2; cadeira(X, Z, h); const [p, q] = this.mundo(X, Z); this.lugares.push({ x: p, z: q, h: this.rot(h), p: X > 8 ? 1 : null }); } }
    // degraus na rua, em frente às portas
    { const [a, c] = PORTAS[0], y = this.F.gy(1.7, .9) - this.FL, n = 3; for (let i = 0; i < n; i++) b(a - .02, c + .02, y - .3, -(i + 1) * -y / (n + 1) * 1, i * .27, (i + 1) * .27 + .02, rgb(0xc9c5bb)); b(a, c, -.7, .002, -.02, .02, rgb(0xc9c5bb)); const [p, q] = PORTAS[1], v = this.F.gy(5.2, .5) - this.FL; b(p - .04, q + .04, v - .4, -.085, 0, .36, rgb(0xc9c5bb)); b(p, q, -.5, .002, -.02, .02, rgb(0xc9c5bb)); }

    // ---------- arrumos e escadas
    for (const [p, q] of [[8.21, 8.3], [9.15, 9.24]]) b(p, q, 0, 2.22, PZ - .1, PZ + .03, CASTE); b(8.21, 9.24, 2.12, 2.22, PZ - .1, PZ + .03, CASTE);
    { const n = 15, h = ALTO / n, p = (SOBE0 - SOBE1) / n; for (let i = 0; i < n; i++) { const z = SOBE0 - i * p; b(EX0, EX1, Math.max(-.2, i * h - .3), (i + 1) * h, z - p, z, i % 2 ? rgb(0x7d7468) : rgb(0x857c70)); b(EX0, EX1, (i + 1) * h - .03, (i + 1) * h + .004, z - .02, z + .02, CASTE); }
      const E = fac(EX0, PZ - .06, EX0, SOBE1), D = fac(X1, PAT, X1, PZ - .06), V = fac(X1, PZ - .06, 8.15, PZ - .06); muro(E, 0, E.L, -.1, TETO2, REB); muro(D, 0, D.L, -.1, TETO2, REB); muro(V, 0, .1, 0, 2.12, REB); muro(V, .95, 1.1, 0, 2.12, REB); muro(V, 0, 1.1, 2.12, TETO2, REB); malha([8.15, TETO2, PZ], [1.1, 0, 0], [0, 0, PAT - PZ], [0, -1, 0], rgb(0xa39a8c));
      for (let i = 0; i < 12; i++) { const a = lerp(SOBE0, SOBE1, i / 12), c = lerp(SOBE0, SOBE1, (i + 1) / 12); g.quad(P(X1 - .06, rampa(a) + .955, a), P(X1 - .06, rampa(c) + .955, c), P(X1 - .11, rampa(c) + .955, c), P(X1 - .11, rampa(a) + .955, a), MAD, pb, pb, pb, pb, [0, 1, 0]); g.quad(P(X1 - .11, rampa(a) + .9, a), P(X1 - .11, rampa(c) + .9, c), P(X1 - .11, rampa(c) + .955, c), P(X1 - .11, rampa(a) + .955, a), MAD, pb, pb, pb, pb, [-1, 0, 0]); } }

    // ---------- armazém por cima do café
    const Y = ALTO, tab = (x0, x1, z0, z1) => { const n = Math.round((x1 - x0) / .33); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / n), q = lerp(x0, x1, (i + 1) / n), k = .82 + hash(i + x0, 4) * .3; malha([x, Y, z0], [q - x, 0, 0], [0, 0, z1 - z0], [0, 1, 0], MADC.map(v => v * k * .85), .8); b(q - .006, q + .006, Y, Y + .002, z1, z0, PRETO); } };
    tab(UX, 8.15, UZ, UF); tab(UC, 8.15, UF, PAT); tab(8.15, X1, SOBE1, PAT); const SR = fac(8.15, UZ, UX, UZ), SE = fac(UX, UZ, UX, UF), SF = fac(UX, UF, UC, UF), SC = fac(UC, UF, UC, PAT), SP = fac(UC, PAT, X1, PAT), SD = fac(8.15, SOBE1, 8.15, UZ); for (const f of [SR, SE, SF, SC, SP, SD]) { muro(f, 0, f.L, Y, TETO2, REB); f.box(T, 0, f.L, Y, Y + .12, 0, .025, MAD, 'ftb'); }
    malha([UX, TETO2, UZ], [8.15 - UX, 0, 0], [0, 0, UF - UZ], [0, -1, 0], rgb(0x8f8678)); malha([UC, TETO2, UF], [8.15 - UC, 0, 0], [0, 0, PAT - UF], [0, -1, 0], rgb(0x8f8678)); for (let x = 1.4; x < 8; x += 1.5) b(x - .08, x + .08, TETO2 - .18, TETO2, UF, UZ, MAD); b(8.13, 8.27, Y + .0, TETO2, SOBE1, SOBE1 + .06, CASTE);
    // as mesmas janelas e estores que se veem da rua
    for (const [a, c, y0, it, k] of [[1.3, 2.42, 3.78, 'panoR', .3], [5.2, 6.5, 3.9, 'cana', .35]]) { const u0 = 8.15 - c, u1 = 8.15 - a, y1 = y0 + 1.98, q = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y]) => luz.vert([SR.x(u, .015), y, SR.z(u, .015)], [0, 0, -1], [.9, .93, 1], { uv: [0, 0] })); luz.idx(q[0], q[1], q[2]); luz.idx(q[0], q[2], q[3]); for (const [p, r] of [[u0 - .07, u0 + .04], [u1 - .04, u1 + .07], [(u0 + u1) / 2 - .03, (u0 + u1) / 2 + .03]]) SR.box(T, p, r, y0 - .07, y1 + .07, 0, .05, BCO, 'ftlr'); for (const [p, r] of [[y0 - .07, y0 + .04], [y1 - .04, y1 + .07], [y0 + 1.2, y0 + 1.25]]) SR.box(T, u0 - .07, u1 + .07, p, r, 0, .05, BCO, 'ftb'); corta(SR, it, u0, u1, lerp(y1, y0, .72), y1, .06, [.7, .66, .6]); }
    const pend = (x, y, z, h, c = PRETO) => { torno(x, y, z, [[.19, 0], [.17, .05], [.05, .19], [.012, .22], [.012, h]], c, 14); lampada.lathe(x, y - .02, z, [[0, 0], [.075, .03], [.06, .1]], 8, [1, .93, .74], { uv: [0, 0] }); }; pend(8.72, 5.2, -4, .75); pend(7.3, 5.25, -5.5, .7);
    // mesa do Fidalgo, com a mercadoria
    { const mx = 3, mz = -2.3, [X, Z] = this.mundo(mx, mz); this.mesa = { x: X, z: Z }; b(mx - .95, mx + .95, Y + .74, Y + .8, mz - .4, mz + .4, MADC); for (const x of [-.86, .78]) for (const z of [-.32, .24]) b(mx + x, mx + x + .08, Y, Y + .74, mz + z, mz + z + .08, MAD); b(mx - .7, mx + .75, Y + .8, Y + .806, mz - .3, mz + .3, rgb(0x39423a)); A(mx - .75, mz, mx + .75, mz, Y + .75, 2.6, .36);
      const caixa = (x, y, z) => { b(x - .12, x + .12, y, y + .1, z - .08, z + .08, VERDE); b(x - .121, x + .121, y + .03, y + .055, z - .081, z + .081, rgb(0xc9b04a)); }; for (const [x, y, z] of [[-.5, 0, -.1], [-.5, .1, -.1], [-.5, 0, .1], [-.22, 0, -.12], [.55, 0, .12], [.55, .1, .12]]) caixa(mx + x, Y + .806 + y, mz + z); for (let i = 0; i < 9; i++) { const x = mx - .16 + (i % 5) * .035, z = mz + .12 + (i / 5 | 0) * .04; torno(x, Y + .806, z, [[.009, 0], [.009, .028]], rgb(0xd6992f), 6); torno(x, Y + .834, z, [[.0085, 0], [.006, .01], [0, .017]], rgb(0xc4683a), 6); }
      for (const [x, z, a] of [[.12, -.12, 1.9], [.3, .1, 1.3]]) { const k = new THREE.Mesh(PISTOLA, w.lam); k.position.set(mx + x, Y + .825, mz + z); k.rotation.set(0, a, Math.PI / 2, 'YXZ'); raiz.add(k); } b(1.5, 4.7, Y + .003, Y + .012, -3.7, -.9, rgb(0x5e2226)); b(1.65, 4.55, Y + .012, Y + .016, -3.55, -1.05, rgb(0x7a3034)); pend(mx, Y + 1.72, mz, 1); }
    // estantes, caixotes, sacas de café e cofre
    for (const [f, a, k] of [[SE, 1.6, 0], [SF, .7, 1], [SF, 3.3, 2]]) { for (const y of [.05, .7, 1.35, 2]) f.box(T, a, a + 1.9, Y + y, Y + y + .04, .02, .5, MADC, 'ftblr'); for (const q of [a, a + 1.85]) f.box(T, q, q + .05, Y, Y + 2.1, .02, .5, MAD, 'ftblr'); for (const y of [.09, .74, 1.39]) for (let i = 0; i < 4; i++) { const r = hash(i + k * 5, y * 9), q = a + .1 + i * .44, l = .26 + r * .13, e = .2 + hash(y, i + k) * .3; if (r < .15) continue; f.box(T, q, q + l, Y + y, Y + y + e, .08, .42, r < .45 ? CART : r < .7 ? VERDE : r < .85 ? rgb(0x7a2a2a) : rgb(0x5f6a72), 'ftlr'); } A(...(f === SE ? [UX + .25, UZ - a, UX + .25, UZ - a - 1.9] : [UX + a, UF + .25, UX + a + 1.9, UF + .25]), 7, 2.6, .25); }
    for (const [x, z, s, c, y] of [[7.55, -.85, .9, CART, 0], [6.75, -.8, .7, MADC, 0], [7.6, -.8, .6, MADC, .81], [7.65, -1.85, .75, MADC, 0]]) { b(x - s / 2, x + s / 2, Y + y, Y + y + s * .9, z - s / 2, z + s / 2, c); for (const q of [.12, .72]) b(x - s / 2 - .01, x + s / 2 + .01, Y + y + s * q, Y + y + s * q + .06, z - s / 2 - .01, z + s / 2 + .01, MAD); if (!y) A(x - s * .2, z, x + s * .2, z, 7, 2.6, s * .48); }
    for (const [x, z, y] of [[7.72, -2.8, 0], [7.7, -3.45, 0], [7.72, -3.1, .34]]) torno(x, Y + y, z, [[.26, 0], [.33, .1], [.32, .28], [.2, .38], [.1, .42], [.13, .48], [0, .46]], JUTA, 9); A(7.72, -2.8, 7.72, -3.45, 7, 2.6, .3); SF.box(T, 5.35, 6.05, Y, Y + .95, 0, .6, rgb(0x3b4246), 'ftlr'); b(5.95, 6.07, Y + .5, Y + .62, UF + .6, UF + .64, INOX); A(5.7, UF + .3, 6.4, UF + .3, 7, 2.6, .3); corta(SP, 'mapa', .5, 1.3, Y + .95, Y + 2, .02, [.8, .78, .72]);

    // ---------- luz: calcula-se uma vez, em cada vértice, a partir das lâmpadas
    for (const k of [g, gs]) for (let i = 0; i < k.nv; i++) { const x = k.p.a[i * 3], y = k.p.a[i * 3 + 1], z = k.p.a[i * 3 + 2], nx = k.nr.a[i * 4] / 127, ny = k.nr.a[i * 4 + 1] / 127, nz = k.nr.a[i * 4 + 2] / 127, q = z > .001 ? 0 : ambiente(x + nx * .05, y + ny * .05, z + nz * .05), L = [...BASE[q]]; for (const [s, X, H, Z, c, I] of LUZES) { const m = s === q ? 1 : s < 2 && q < 2 ? .2 : 0; if (!m) continue; const a = X - x, e = H - y, o = Z - z, D = a * a + e * e + o * o, l = Math.sqrt(D) || 1, v = m * I * (.22 + .78 * Math.max(0, (a * nx + e * ny + o * nz) / l)) / (1 + .24 * D) * 1.6 * FORCA[q]; for (let j = 0; j < 3; j++) L[j] += c[j] * v; } for (let j = 0; j < 3; j++) k.c.a[i * 4 + j] = Math.min(255, k.c.a[i * 4 + j] * L[j]); }
    const C = w.B[CASA_FIDALGO], bola = new THREE.Sphere(new THREE.Vector3(C.cx, this.FL + 2, C.cz), 8), junta = (ge, m, far = 150, near) => { if (ge.empty) return; const k = new THREE.Mesh(ge.build(), m); k.boundingSphere = bola; k.frustumCulled = false; k.userData.far = far; if (near) k.userData.near = near; w.cull.push(k); raiz.add(k); return k; }, basico = (map, at) => new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest: at, side: THREE.DoubleSide });
    this.mSala = basico(w.A.tex, .42); this.mLuz = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); junta(g, this.mSala); const sg = basico(w.S.tex, .3); sg.polygonOffset = true; sg.polygonOffsetFactor = sg.polygonOffsetUnits = -2; junta(gs, sg, 60); junta(lampada, new THREE.MeshBasicMaterial({ vertexColors: true })); junta(luz, this.mLuz, 60);
    { const o = new Geo({ uv: 2 }); for (const [a, c] of PORTAS) o.box((a + c) / 2, 0, -.3, c - a, 2.5, .02, [.16, .15, .14], { uv: [0, 0] }); junta(o, new THREE.MeshBasicMaterial({ vertexColors: true }), 1e9, 150); }   // de muito longe, só o escuro das portas

    // ---------- portas que abrem ao passar
    this.folhas = PORTAS.map(([a, c], k) => [1, -1].map(s => { const l = (c - a) / 2 - .055, o = new THREE.Group(), q = new Geo({ uv: 2 }), t = (x0, x1, y0, y1, d = .024) => q.box(s * (x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, d * 2, PRETO, pb, 0, 1, 1, true); t(0, .08, .02, 2.1); t(l - .08, l, .02, 2.1); t(0, l, .02, .26); t(0, l, 1.99, 2.1); for (const z of [.055, -.055]) q.box(s * (l - .13), .92, z, .025, .42, .025, INOX, pb, 0, 1, 1, true); o.add(new THREE.Mesh(q.build(), w.mat.dentro), new THREE.Mesh(vidro(s * .08, s * (l - .08), .26, 1.99), w.mVidro)); o.children[1].renderOrder = 7; o.position.set(s > 0 ? a + .055 : c - .055, 0, -.11); raiz.add(o); o.s = s; o.puxa = l - .13; return o; })); this.ruas = PORTAS.map(([a, c], k) => new PortaDupla(a, c, -.11, this.folhas[k]));
    function vidro(x0, x1, y0, y1) { const v = new THREE.PlaneGeometry(Math.abs(x1 - x0), y1 - y0); v.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); return v; } for (const [a, c] of PORTAS) { const m = new THREE.Mesh(vidro(a + .05, c - .05, 2.14, 2.44), w.mVidro); m.position.z = -.11; m.renderOrder = 7; raiz.add(m); }
    // porta dos arrumos
    { const d = new Geo({ uv: 2 }), r = R.door1, c = rgb(0x4a3222), uv = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(uv => ({ uv })), l = .85; for (const [z, n] of [[.022, 1], [-.022, -1]]) d.quad([0, .02, z], [l, .02, z], [l, 2.12, z], [0, 2.12, z], c, ...uv, [0, 0, n]); d.box(l - .02, .02, 0, .04, 2.1, .044, c, pb); for (const z of [.05, -.05]) d.box(l - .1, 1, z, .1, .025, .025, rgb(0xb9a15a), pb); const s = new Geo({ uv: 2 }); s.face(.22, .026, .63, .026, 1.5, 1.6, 0, 1, w.S.r.h_arr, [.8, .8, .8]); const p = this.porta = new THREE.Group(); p.position.set(8.3, 0, PZ); p.add(new THREE.Mesh(d.build(), this.mSala), new THREE.Mesh(s.build(), sg)); raiz.add(p); this.arr = new PortaSimples(p, l - .1); }
    if (this.fila) { const L = this.fila; this.fila = null; const pd = this.paredes; this.paredes = () => { pd.call(this); for (const q of L) this.A(...q); }; }
  }

  // ---------- a cada instante: portas, conversas e luz da rua nas janelas de cima
  passo(dt) {
    { const c = this.G.carta; if (c?.seg) { if (c.segK && !this.G.keys.has(c.segK)) c.seg = 0; else if ((c.segT -= dt) < 0) { c.segT = .07; this.poeN(c.n + c.seg); } } }   // a segurar, continua a contar
    const G = this.G, P = G.P, F = this.F, longe = Math.hypot(P.x - F.mx, P.z - F.mz) > 60; for (const o of this.folhas) for (const q of o) q.visible = !longe || Math.hypot(P.x - F.mx, P.z - F.mz) < 170; const antes = this.nivel; this.nivel = G.dentro ? 0 : this.zona(P); this.trava = 99; if (longe) return;
    const gente = [G.dentro || G.mont ? null : P, ...G.peds.filter(p => p.pose !== 'down' && (p.st === 'cop' || p.st === 'fight' || this.zona(p))), ...G.online.list].filter(p => p && p.y < this.FL + 2).map(p => { const [x, z] = this.local(p); return { p, x, z, eu: p === P }; }), som = (k, v) => G.snd.sfx(k, v);
    for (const q of this.ruas) { q.passo(dt, gente, som); this.trava = Math.min(this.trava, q.trava); } if (P.agarraPorta && (P.pose === 'down' || G.dentro)) P.agarra = P.agarra2 = P.agarraPorta = null;
    const d = 1 - Math.min(1, G.nite ?? 0); this.mLuz.color.setRGB(lerp(.05, 1, d), lerp(.07, 1, d), lerp(.13, 1, d));
    const r = this.arr; if (r.pq && !r.g && !gente.some(q => Math.hypot(q.x - 8.72, q.z - PZ) < 2.4) && this.nivel !== 2) { r.pq = 0; som('door'); } r.passo(dt, som); this.trinco.top = r.pa > .55 ? -Infinity : this.tr;
    if (!antes && this.nivel === 1 && !(G.time - (this.olaT ?? -99) < 45) && !G.stars) { this.olaT = G.time; this.zulT = .5; } if (this.zulT > 0 && (this.zulT -= dt) <= 0) G.bubble(`${G.ola()}! O que vai ser?`, this.zulmira); if (antes && !this.nivel) this.fechaCarta();
    if (this.nivel === 1 && (this.cT = (this.cT ?? 9) - dt) < 0) { this.cT = 16 + Math.random() * 14; if (!G.carta) G.bubble(pick(['Hoje o café está bom.', 'Ó Zulmira, muda lá o canal.', 'Isto é que vai um frio.', 'O Campomaiorense joga em casa?', 'Mais uma e vou à vida.']), pick(this.cl)); }
  }
  limpa() { this.fechaCarta(); }

  // caminho de quem persegue o jogador: devolve o próximo ponto (rua, café, escadas, armazém)
  rumo(p, alvo) {
    const F = this.F; if (Math.abs(alvo.x - F.mx) + Math.abs(alvo.z - F.mz) > 60) return alvo; const a = this.zona(p), b = this.zona(alvo); if (a === b) return alvo; const [x, z] = this.local(p), M = (X, Z) => { const [q, r] = this.mundo(X, Z); return { x: q, z: r, meio: 1 }; }, C = 8.72;
    if (a === 0 || a === 1 && b === 0) { if (a === 0 && Math.hypot(x - 4, z) > 16) return alvo; const c = PORTAS.map(([m, n]) => (m + n) / 2).sort((m, n) => Math.abs(m - x) - Math.abs(n - x))[0], al = Math.abs(x - c) < .4; return a ? al || z > -.6 ? M(c, 1.4) : M(c, -1) : al && z < 1.7 ? M(c, -1.2) : M(c, 1.2); }
    if (a === 1) { if (Math.hypot(x - C, z - PZ) < 1.1 && !this.arr.pq && !this.arr.g) this.arr.mexe(p, 1); return Math.abs(x - C) < .28 ? M(C, -3) : M(C, -.95); } if (a === 2) return b === 3 ? M(C, -6.28) : (z > -3 && !this.arr.pq && !this.arr.g && this.arr.mexe(p, -1), M(C, -.9)); return Math.abs(x - C) < .3 && z < -5.8 ? M(C, -4.8) : x < 8.1 && z > -5.6 && x < 7 ? M(7.4, -6.25) : M(C, -6.28);
  }

  // o que se pode fazer onde se está: devolve o texto a mostrar
  interage(E) {
    const G = this.G, P = G.P, [x, z] = this.local(P), n = this.nivel; if (P.pose === 'bench') return 'Anda para te levantares';
    if (n === 1 && z > BAL[2] - .1 && z < BAL[2] + 1.05 && x > BAL[0] - .4 && x < BAL[1] + .4) { if (E) this.pede(); return 'E: pedir ao balcão'; }
    if (n < 3 && x > 8.1 && Math.abs(z - PZ) < 1.2) { if (E && !this.arr.g) { this.arr.mexe(P, z > PZ ? 1 : -1, Math.abs(x - 8.72) < .6 ? this.mundo(this.arr.pq ? x : 8.68, PZ + (z > PZ ? .56 : -.56)) : null); if (!this.arr.pq) P.h = this.rot(z > PZ ? Math.PI : 0); if (!this.arr.pq && !this.avisou && n === 1) { this.avisou = 1; G.bubble('Lá em cima é com o Fidalgo. Eu cá não sei de nada.', this.zulmira); } } return this.arr.pq ? 'E: fechar a porta' : 'E: abrir a porta dos arrumos'; }
    if (n === 3 && Math.hypot(P.x - this.mesa.x, P.z - this.mesa.z) < 1.65) { if (E) this.compra(); return 'E: falar com o Fidalgo'; }
    if (n === 1 && x > .8 && x < 2.2 && z < -4) { if (E) G.bubble('Está ocupado!', this.cl[2]); return 'E: casa de banho'; }
    const q = n === 1 && this.lugares.find(q => !q.p && Math.hypot(q.x - P.x, q.z - P.z) < .95); if (q) { if (E) { P.x = q.x; P.z = q.z; P.h = q.h; P.vx = P.vz = 0; P.setPose('bench'); q.p = P; G.sitQ = q; } return 'E: sentar'; }
    return '';
  }

  // ---------- balcão e Fidalgo
  pede() {
    const G = this.G, P = G.P; P.h = this.rot(Math.PI); this.abreCarta('Café Fidalgo', 'Ao balcão', CARTA, i => {
      if (i.leva) { G.leva(i.p, i.leva, `${i.n} no inventário.`); return; } if (P.comeT > 0) return; if (G.fome > 94 && G.sede > 94 && P.hp > 95) { G.hud.toast('Estás cheio. Volta mais logo.'); return; } if (!G.paga(i.p)) return;
      G.fome = Math.min(100, G.fome + i.f); G.sede = Math.min(100, G.sede + i.s); P.hp = Math.min(100, P.hp + 15 + i.f * .4); P.comeT = 1.15; P.comeV = 1; G.bubble(pick(['Aqui tem!', 'É para já.', 'Bom proveito!']), this.zulmira); G.save();
      if (!this.dica) { this.dica = 1; setTimeout(() => this.nivel && G.bubble('Se precisares de mais alguma coisa... a porta dos arrumos está encostada.', this.zulmira), 3500); }
    });
  }
  compra() {
    const G = this.G; G.P.h = Math.atan2(this.fidalgo.x - G.P.x, this.fidalgo.z - G.P.z); if (!this.viu) { this.viu = 1; G.bubble('Quem te mandou cá? Bom, dinheiro é dinheiro.', this.fidalgo); } else G.bubble(pick(['Outra vez tu?', 'Fala baixo.', 'O que precisas?']), this.fidalgo);
    this.loja();
  }
  loja(i = 0) {
    const G = this.G, tem = quantas(G, 'glock'); this.abreCarta('Fidalgo', 'Não me viste aqui', [{ n: ITENS.glock.nome, ic: ITENS.glock.icone, p: PRECO.glock, pt: tem ? 'Já tens' : null, id: 'glock' }, { n: ITENS.balas.nome, ic: ITENS.balas.icone, pt: '0,50 €', id: 'balas' }], o => {
      if (o.id === 'balas') { this.quantos('balas', 1); return; } if (quantas(G, 'glock')) { G.hud.toast('Já tens uma Glock 18.'); return; } if (!mete(G, 'glock', 1, 1)) { G.hud.toast('Não tens lugar no inventário.', 'bad'); return; } if (!G.paga(o.p)) return;
      mete(G, 'glock', 1); G.pente[1] = ARMAS[1].pente; G.hud.toast('Glock 18 no inventário, com o carregador cheio.', 'good'); G.save(); this.loja();
    }); this.marca(i);
  }
  // escolher quantas: c.n é a quantidade, de 1 até ao que cabe e o dinheiro chega
  quantos(id, volta, quant) {
    const G = this.G, o = ITENS[id], cabem = mete(G, id, 1, 1) ? o.max - quantas(G, id) : 0, max = Math.min(cabem, Math.floor(G.money / PRECO[id])); if (max < 1) { G.hud.toast(cabem ? 'Não te chega o dinheiro.' : `Já levas ${o.max}, é o máximo.`, 'bad'); return; }
    const c = G.carta, ul = document.getElementById('cartal'), el = (n, k, x = '', p = ul) => { const e = document.createElement(n); e.className = k; e.textContent = x; p.append(e); return e; }, toca = (b, f) => b.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); f(v); });
    ul.textContent = ''; document.getElementById('cartat').textContent = o.nome; document.getElementById('cartas').textContent = `Tens ${G.money} € e ${quantas(G, id)} de ${o.max}`; document.getElementById('cartaf').textContent = 'Setas ou números para escolher, E para comprar, Q para voltar'; el('div', 'qi').innerHTML = o.icone; const l = el('div', 'qr'); Object.assign(c, { id, max, volta, seg: 0, dig: '' });
    const passo = d => { const b = el('button', '', (d > 0 ? '+' : '−') + Math.abs(d), l); b.setAttribute('aria-label', (d > 0 ? 'Mais ' : 'Menos ') + Math.abs(d)); toca(b, v => { this.segura(d); try { b.setPointerCapture(v.pointerId); } catch { } }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => c.seg = 0); };
    passo(-10); passo(-1); c.qn = el('b', '', '', l); passo(1); passo(10); const r = c.qs = el('input', 'qs'); r.type = 'range'; r.min = 1; r.max = max; r.tabIndex = -1; r.setAttribute('aria-label', 'Quantidade'); r.addEventListener('input', () => this.poeN(+r.value));
    c.qc = el('button', 'qc'); toca(c.qc, () => this.leva()); toca(el('button', 'qv', 'Voltar'), () => this.loja(volta)); c.n = 0; this.poeN(Math.min(quant || ARMAS[1].pente, max)); G.snd.sfx('blip');
  }
  poeN(n) { const c = this.G.carta; c.n = Math.max(1, Math.min(c.max, n)); c.qn.textContent = c.n; c.qs.value = c.n; c.qc.textContent = `Comprar por ${Math.ceil(c.n * PRECO[c.id])} €`; }
  segura(d, k) { const c = this.G.carta; this.poeN(c.n + d); Object.assign(c, { seg: d, segK: k, segT: .35, dig: '' }); }
  leva() { const G = this.G, c = G.carta; if (!G.paga(Math.ceil(c.n * PRECO[c.id]))) return; mete(G, c.id, c.n); G.hud.toast(`${c.n} × ${ITENS[c.id].nome} no inventário.`, 'good'); G.save(); this.loja(c.volta); }
  abreCarta(t, s, L, f) {
    const G = this.G, e = document.getElementById('carta'), ul = document.getElementById('cartal'); G.tel?.fecha(true); document.getElementById('cartat').textContent = t; ul.textContent = ''; ul.className = L.length > 6 ? 'densa' : ''; G.carta = { L, f, i: 0, s }; document.getElementById('cartaf').textContent = 'Número ou setas e E para comprar. Q para sair'; document.body.classList.add('compra'); G.P.vx = G.P.vz = 0;
    L.forEach((q, i) => { const b = document.createElement('button'), m = (n, x) => { const o = document.createElement(n); o.textContent = x; b.append(o); }; m('i', i + 1); if (q.ic) { b.className = 'ic'; b.insertAdjacentHTML('beforeend', q.ic); } m('span', q.n); if (q.d) m('small', q.d); m('b', q.pt || q.p + ' €'); b.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); this.marca(i); this.escolhe(); }); ul.append(b); }); this.marca(0); e.hidden = false; G.snd.sfx('blip');
  }
  marca(i) { const c = this.G.carta; if (!c || c.n) return; c.i = (i + c.L.length) % c.L.length; document.getElementById('cartas').textContent = `${c.s}. Tens ${this.G.money} €`; [...document.getElementById('cartal').children].forEach((b, k) => b.classList.toggle('on', k === c.i)); }
  escolhe() { const c = this.G.carta; if (c) { c.f(c.L[c.i]); this.marca(c.i); } }
  fechaCarta() { if (!this.G.carta) return; this.G.carta = null; document.getElementById('carta').hidden = true; document.body.classList.remove('compra'); }
  tecla(k) {
    const c = this.G.carta;
    if (c.n) { const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowUp: 10, KeyW: 10, ArrowDown: -10, KeyS: -10 }[k], t = this.G.time; if (d) this.segura(d, k); else if (/^(Digit|Numpad)\d$/.test(k)) { c.dig = (t - c.digT < 1.2 ? c.dig : '') + k.at(-1); c.digT = t; this.poeN(+c.dig); } else if (k === 'Enter' || k === 'KeyE' || k === 'Space') this.leva(); else if (k === 'Escape' || k === 'KeyF' || k === 'KeyQ' || k === 'Backspace') this.loja(c.volta); return; }
    if (k === 'Escape' || k === 'KeyF' || k === 'KeyQ' || k === 'Backspace') this.fechaCarta(); else if (/^(Digit|Numpad)[1-9]$/.test(k)) { const i = k.at(-1) - 1; if (i < c.L.length) { this.marca(i); this.escolhe(); } } else if (k === 'ArrowDown' || k === 'KeyS') this.marca(c.i + 1); else if (k === 'ArrowUp' || k === 'KeyW') this.marca(c.i - 1); else if (k === 'Enter' || k === 'KeyE' || k === 'Space') this.escolhe();
  }

}
