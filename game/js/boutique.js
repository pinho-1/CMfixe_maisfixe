// Boutique Pérola, na Avenida dos Combatentes da Grande Guerra (edifício 1650, parede F[3], ao lado da Pastelaria Periquito).
// Frente com duas montras amplas, porta dupla de vidro à direita e letreiro verde "Boutique Pérola";
// lá dentro, araras com roupa de parte de cima, prateleiras de partes de baixo, vitrina de óculos de sol, espelho e provador.
// Medidas em metros na parede da rua: X para a direita de quem olha da rua, Z negativo para dentro, Y a contar do chão da loja.
import { THREE, Geo, rgb, lerp, clamp, pick, hash } from './util.js';
import { Fac } from './houses.js';
import { Person, LOOK } from './actors.js';
import { PortaDupla } from './portas.js';
import { Sala } from './sala.js';
import { CASA_BOUTIQUE, LOJA_BOUTIQUE, BOUTIQUE_VAOS, nivelBoutique } from './boutique_frente.js';

export { CASA_BOUTIQUE, LOJA_BOUTIQUE };

const { X0, X1, ZF, TETO, JAN1, JAN2, PORTA, ALT, JBASE } = BOUTIQUE_VAOS;
const NIVEL = nivelBoutique;

const W1 = [1, 1, 1], CREME = rgb(0xf4eee4), PAREDE = rgb(0xf6f1e8), VERDE = rgb(0x276d53), VERDE_E = rgb(0x1c503d), PEDRA = rgb(0xd0c5b0), OURO = rgb(0xc8a45a), MAD = rgb(0x7c5434), MADC = rgb(0xc49c6e), ESC = rgb(0x2b2521), ALU = rgb(0xb8bec2), BCO = rgb(0xf5f4f0), ESP = rgb(0xc9d7df), PRETO = rgb(0x1b1d20);
const LUZES = [[1.5, 2.86, -1.5, [1, .97, .91], 1.1], [3.5, 2.86, -1.5, [1, .97, .91], 1.1], [2.45, 2.86, -3.7, [1, .96, .89], 1.15], [1.6, 2.82, -5.8, [1, .95, .86], .95], [4.25, 2.82, -5.8, [1, .94, .84], .7]];

// ---------- interior jogável da Boutique Pérola
export class Boutique extends Sala {
  monta(G) {
    this.G = G; this.nivel = 0; const w = this.w = G.w, B = w.B[CASA_BOUTIQUE];
    if (!B) return;
    const F = this.F = B.F[3];
    this.FL = w.shopAt.find(s => s.boutique)?.N ?? NIVEL(F);
    this.R0 = Math.atan2(F.nx, F.nz);
    this.luzTipo = 2;
    this.luzBox = [0, 5.05, ZF - .15, -.08];
    this.luzY = [-.2, TETO + .1];
    this.luzCor = [.88, .85, .80];
    this.g = new THREE.Group();
    this.g.position.set(F.p[0], this.FL, F.p[1]);
    this.g.rotation.y = this.R0;
    [this.cx, this.cz] = this.mundo(2.5, -3.4);
    w.group.add(this.g);
    this.constroi();
    this.paredes();
    this.chao();
    this.gente();
    this.g.updateMatrixWorld(true);
    this.inv = this.g.matrixWorld.clone().invert();
  }

  dentroDe(x, z) { return z < -.02 && z > ZF - .08 && x > X0 - .06 && x < X1 + .06; }
  zona(p) {
    const F = this.F; if (!F || Math.abs(p.x - F.x(2.5, -3)) > 11 || Math.abs(p.z - F.z(2.5, -3)) > 11 || p.y > this.FL + 2.5) return 0;
    return this.dentroDe(...this.local(p)) ? 1 : 0;
  }
  teto() { return this.FL + TETO; }

  chao() {
    const { w, F, FL } = this, H = w.H;
    w.H = (X, Z, y) => {
      const a = X - F.x(2.5, -3), b = Z - F.z(2.5, -3);
      if (a * a + b * b > 80) return H(X, Z, y);
      const [x, z] = this.local({ x: X, z: Z });
      if (this.dentroDe(x, z)) return FL;
      if (z > -.02 && z < .55 && x > PORTA[0] - .05 && x < PORTA[1] + .05) {
        return Math.max(H(X, Z, y), lerp(FL, H(X, Z, y), clamp((z - .1) / .42, 0, 1)));
      }
      return H(X, Z, y);
    };
  }

  paredes() {
    const { w, FL, F } = this;
    const A = (x0, z0, x1, z1, topo = 9.8, base = -9, th = .05) => {
      const e = w.addEdge(...this.mundo(x0, z0), ...this.mundo(x1, z1), FL + topo, th);
      if (e) e.bot = FL + base;
      return e || {};
    };
    // substitui apenas a aresta maciça da parede F[3] do prédio 1650, deixando a porta da Boutique aberta e a Pastelaria Periquito intacta
    const tel = w.boutiqueEdge?.tel;
    if (w.boutiqueEdge) w.boutiqueEdge.top = -Infinity;
    A(0, -.08, PORTA[0] - .06, -.08, 9.8, -9, .08);
    const resto = A(PORTA[1] + .06, -.08, F.L, -.08, 9.8, -9, .08);
    if (tel) resto.tel = tel;
    A(PORTA[0] - .1, -.08, PORTA[1] + .1, -.08, 9.8, ALT + .06, .1);
    A(PORTA[0], -.05, PORTA[1], -.05, ALT).largo = .325;

    // paredes interiores da Boutique
    A(X0, 0, X0, ZF, 3.2);
    A(X1, 0, X1, ZF, 3.2);
    A(X0, ZF, X1, ZF, 3.2);
    // móveis que travam
    A(.2, -.60, 3.45, -.60, 1.1, -9, .34);         // estrados das montras
    A(.45, -1.35, .45, -5.05, 2.2, -9, .16);       // araras da esquerda
    A(4.56, -1.35, 4.56, -4.95, 2.2, -9, .16);     // prateleiras da direita
    A(2.47, -3.95, 2.47, -4.30, 1.1, -9, .42);     // vitrina dos óculos de sol
    A(.45, -5.52, 2.85, -5.52, 1.1, -9, .22);      // balcão da caixa
    A(.45, -5.52, .45, ZF, 1.1, -9, .14);
    A(3.65, -5.45, 3.65, ZF, 2.3, -9, .08);        // divisória do provador
  }

  gente() {
    const N = this.G.npc, [X, Z] = this.mundo(1.65, -6.28);
    const p = this.dona = N.boutique_dona = new Person(X, Z, LOOK({
      tipo: 'mulher', skin: 0xe0b08d, hair: 0x4b2f1d, top: 0x276d53, leg: 0x23262a, shoe: 0x2a1f18, slv: false
    }), { scale: 1 });
    p.h = this.rot(0);
    p.fixed = true;
    p.quieto = 1;
    p.y = this.FL;
    p.casa = 1;
  }

  constroi() {
    const { w, g: raiz } = this, g = new Geo({ uv: 2 }), gs = new Geo({ uv: 2 }), lamp = new Geo({ uv: 2 }), vidroG = new Geo({ uv: 2 });
    const pb = w.pb, T = { at: () => g }, pw = { A: w.A, S: w.S, one: w.one, pb, GT: { at: () => gs } };
    const b = (x0, x1, y0, y1, z0, z1, c) => g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), c, pb, 0, 1, 1, true);
    const fac = (x0, z0, x1, z1) => new Fac(pw, [x0, z0], [x1, z1]);
    const torno = (x, y, z, prof, c, n = 10) => g.lathe(x, y, z, prof, n, c, pb);
    const malha = (o, U, V, n, c, m = .42) => {
      const nu = Math.max(1, Math.round(Math.hypot(...U) / m)), nv = Math.max(1, Math.round(Math.hypot(...V) / m));
      const Q = (i, j) => o.map((q, k) => q + U[k] * i / nu + V[k] * j / nv);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) g.quad(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1), c, pb, pb, pb, pb, n);
    };
    const muro = (f, u0, u1, y0, y1, c = PAREDE) => malha([f.x(u0), y0, f.z(u0)], [f.dx * (u1 - u0), 0, f.dz * (u1 - u0)], [0, y1 - y0, 0], [f.nx, 0, f.nz], c);
    const vz = (a, c, y0, y1, z, n = [0, 0, 1]) => {
      const q = [[a, y0], [c, y0], [c, y1], [a, y1]].map(([x, y]) => vidroG.vert([x, y, z], n, W1, { uv: [0, 0] }));
      vidroG.idx(q[0], q[1], q[2]); vidroG.idx(q[0], q[2], q[3]);
    };

    // ---------- chão de parquet claro (tábuas alternadas) e teto branco
    const nx = 14;
    for (let i = 0; i < nx; i++) {
      const xa = lerp(X0, X1, i / nx), xb = lerp(X0, X1, (i + 1) / nx);
      const t = .90 + hash(i, 4) * .16;
      const col = rgb(0xd8bf9a).map(v => v * t);
      malha([xa, .003, 0], [xb - xa, 0, 0], [0, 0, ZF], [0, 1, 0], col, .65);
      b(xb - .004, xb + .004, .003, .005, ZF, 0, rgb(0xb89b72));
    }
    malha([X0, TETO, -.18], [X1 - X0, 0, 0], [0, 0, ZF + .18], [0, -1, 0], BCO, .55);

    // ---------- paredes interiores
    const RUA = fac(X1, -.18, X0, -.18), ESQ = fac(X0, -.18, X0, ZF), DIR = fac(X1, ZF, X1, -.18), FUN = fac(X0, ZF, X1, ZF), rx = x => X1 - x;
    muro(ESQ, 0, ESQ.L, 0, TETO, PAREDE);
    muro(DIR, 0, DIR.L, 0, TETO, PAREDE);
    muro(FUN, 0, FUN.L, 0, TETO, VERDE);
    // parede da rua por dentro (à volta das montras e porta)
    muro(RUA, 0, rx(PORTA[1]), 0, TETO, PAREDE);
    muro(RUA, rx(PORTA[1]), rx(PORTA[0]), ALT, TETO, PAREDE);
    muro(RUA, rx(PORTA[0]), rx(JAN2[1]), 0, TETO, PAREDE);
    muro(RUA, rx(JAN2[1]), rx(JAN2[0]), 0, JBASE, PAREDE);
    muro(RUA, rx(JAN2[1]), rx(JAN2[0]), ALT, TETO, PAREDE);
    muro(RUA, rx(JAN2[0]), rx(JAN1[1]), 0, TETO, PAREDE);
    muro(RUA, rx(JAN1[1]), rx(JAN1[0]), 0, JBASE, PAREDE);
    muro(RUA, rx(JAN1[1]), rx(JAN1[0]), ALT, TETO, PAREDE);
    muro(RUA, rx(JAN1[0]), RUA.L, 0, TETO, PAREDE);

    // rodapé de madeira em todas as paredes
    b(X0, X0 + .025, 0, .1, ZF, -.18, MADC);
    b(X1 - .025, X1, 0, .1, ZF, -.18, MADC);
    b(X0, X1, 0, .1, ZF, ZF + .025, OURO);
    // letreiro interior "Boutique Pérola" na parede verde do fundo
    FUN.sign('h_perola', .8, 3.05, 1.82, 2.24, .035, [1, 1, 1, .9]);

    // ---------- estrados das montras e manequins visíveis da rua
    const manequim = (x, y, z, corTop, corBot, oculos = false) => {
      torno(x, y, z, [[.14, 0], [.14, .02], [.018, .04], [.018, .75]], OURO, 10);
      torno(x, y + .74, z, [[.12, 0], [.145, .14], [.13, .28], [.175, .44], [.14, .54], [.05, .58]], corTop, 12);
      torno(x, y + 1.32, z, [[.045, 0], [.09, .08], [.095, .16], [.06, .24], [0, .26]], CREME, 10);
      // base da saia/calça no manequim
      torno(x, y + .38, z, [[.16, 0], [.145, .2], [.125, .36]], corBot, 10);
      if (oculos) b(x - .075, x + .075, y + 1.45, y + 1.49, z + .075, z + .105, PRETO);
    };
    for (const [xa, xb, c1, c2, c3, c4] of [
      [.24, 1.70, rgb(0x7e2832), rgb(0x26354d), rgb(0xc99636), rgb(0x1f2125)],
      [1.92, 3.38, rgb(0x2b5842), rgb(0x9e8c72), rgb(0x466d94), rgb(0xe6e2d8)]
    ]) {
      b(xa, xb, 0, .28, -.92, -.22, MADC);
      b(xa - .02, xb + .02, .28, .31, -.94, -.2, BCO);
      manequim(lerp(xa, xb, .32), .31, -.56, c1, c2, true);
      manequim(lerp(xa, xb, .70), .31, -.60, c3, c4, false);
    }

    // ---------- esquerda: araras de latão com peças de Parte de Cima (t-shirts, camisas, hoodies, casacos)
    const COR_CIMA = [0xe6e2d8, 0x263c59, 0x7e2832, 0x2b5842, 0xc99636, 0x222529, 0xb5593c, 0x466d94, 0xb87280, 0x5b6440, 0xc8b89b, 0x7f858b].map(rgb);
    for (const [z0, z1] of [[-1.35, -3.1], [-3.35, -5.05]]) {
      // moldura e varão dourado + prateleira de cima
      b(X0, X0 + .46, 1.92, 1.96, z1, z0, MADC);
      b(X0 + .34, X0 + .37, 1.62, 1.65, z1, z0, OURO);
      for (const z of [z0, z1]) {
        b(X0 + .34, X0 + .37, 0, 1.92, z - .02, z + .02, OURO);
        b(X0, X0 + .37, 1.62, 1.65, z - .02, z + .02, OURO);
      }
      // peças penduradas em cabides
      const n = 10;
      for (let i = 0; i < n; i++) {
        const z = lerp(z0 - .14, z1 + .14, i / (n - 1)), col = COR_CIMA[(i + (z0 < -3 ? 5 : 0)) % COR_CIMA.length];
        b(X0 + .12, X0 + .52, 1.04, 1.56, z - .038, z + .038, col);
        b(X0 + .22, X0 + .42, 1.56, 1.62, z - .014, z + .014, col.map(v => v * .88));
        b(X0 + .34, X0 + .37, 1.62, 1.67, z - .006, z + .006, OURO);
      }
      // camisolas dobradas e caixas na prateleira superior
      for (let i = 0; i < 4; i++) {
        const z = lerp(z0 - .22, z1 + .22, i / 3);
        for (let k = 0; k < 3; k++) b(X0 + .08, X0 + .40, 1.96 + k * .06, 2.015 + k * .06, z - .14, z + .14, COR_CIMA[(i * 3 + k) % COR_CIMA.length]);
      }
    }

    // ---------- direita: prateleiras de Parte de Baixo (calças, calções, saias) + espelho de corpo inteiro
    const COR_BAIXO = [0x26354d, 0x46648c, 0x7b96b4, 0x1f2125, 0x9e8c72, 0x5c4636, 0x43513a, 0x6b262e, 0xdad4c6].map(rgb);
    for (const [z0, z1] of [[-1.35, -2.25], [-3.45, -4.95]]) {
      b(X1 - .42, X1, 0, 2.25, z0 - .03, z0, MADC);
      b(X1 - .42, X1, 0, 2.25, z1, z1 + .03, MADC);
      for (const y of [.12, .56, 1.0, 1.44, 1.88, 2.22]) {
        b(X1 - .42, X1, y, y + .035, z1, z0, MADC);
        if (y < 2) {
          const cols = Math.round((z0 - z1) / .38);
          for (let i = 0; i < cols; i++) {
            const z = lerp(z0 - .22, z1 + .22, cols > 1 ? i / (cols - 1) : .5);
            for (let k = 0; k < 3; k++) {
              const c = COR_BAIXO[(i * 3 + k + Math.round(y * 5)) % COR_BAIXO.length];
              b(X1 - .38, X1 - .06, y + .035 + k * .068, y + .098 + k * .068, z - .15, z + .15, c);
            }
          }
        }
      }
    }
    // espelho de corpo inteiro com moldura dourada entre as duas estantes (z = -2.35 .. -3.35)
    b(X1 - .04, X1, .12, 2.26, -3.35, -2.35, OURO);
    b(X1 - .048, X1 - .038, .19, 2.19, -3.28, -2.42, ESP);
    // pequena faixa de brilho diagonal no espelho
    b(X1 - .051, X1 - .049, .55, 1.95, -2.92, -2.72, rgb(0xe3edf2));

    // ---------- centro-fundo: vitrina iluminada de Óculos de Sol
    {
      const vx0 = 2.08, vx1 = 2.86, vz0 = -3.72, vz1 = -4.52;
      b(vx0, vx1, 0, .74, vz1, vz0, BCO);
      b(vx0 - .02, vx1 + .02, 0, .06, vz1 - .02, vz0 + .02, OURO);
      b(vx0 - .02, vx1 + .02, .74, .78, vz1 - .02, vz0 + .02, MADC);
      // estrutura de vidro por cima (.78 .. 1.08)
      for (const x of [vx0, vx1 - .025]) for (const z of [vz1, vz0 - .025]) b(x, x + .025, .78, 1.08, z, z + .025, OURO);
      b(vx0, vx1, 1.06, 1.085, vz1, vz0, OURO);
      vz(vx0 + .02, vx1 - .02, .78, 1.06, vz0 - .005, [0, 0, 1]);
      vz(vx0 + .02, vx1 - .02, .78, 1.06, vz1 + .005, [0, 0, -1]);
      lamp.box((vx0 + vx1) / 2, 1.05, (vz0 + vz1) / 2, .64, .016, .64, [1, .98, .92], { uv: [0, 0] });
      // expositores e mini óculos de sol lá dentro
      const ocCols = [0x16171a, 0x6b3e1f, 0xc9a048, 0xb8c2cc, 0x8f2026, 0x1e4c80].map(rgb);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const x = lerp(vx0 + .16, vx1 - .16, i / 2), z = lerp(vz0 - .22, vz1 + .22, j);
        b(x - .07, x + .07, .78, .85, z - .06, z + .06, CREME);
        const col = ocCols[(i + j * 3) % ocCols.length];
        b(x - .055, x - .01, .855, .89, z - .02, z + .02, PRETO);
        b(x + .01, x + .055, .855, .89, z - .02, z + .02, PRETO);
        b(x - .06, x + .06, .885, .90, z - .022, z + .022, col);
      }
      // espelho de mesa em cima da vitrina
      torno(2.47, 1.085, -4.12, [[.07, 0], [.07, .015], [.012, .02], [.012, .16]], OURO, 10);
      b(2.38, 2.56, 1.22, 1.42, -4.135, -4.105, OURO);
      b(2.395, 2.545, 1.235, 1.405, -4.104, -4.098, ESP);
    }

    // ---------- balcão de atendimento e caixa registadora (fundo esquerdo)
    b(.45, 2.85, 0, .96, -5.98, -5.44, BCO);
    b(.43, 2.87, .96, 1.02, -6.02, -5.40, MADC);
    b(.45, 2.85, 0, .07, -5.44, -5.42, OURO);
    b(.45, .52, 0, .96, ZF, -5.98, BCO);
    // caixa registadora, sacos de compras e jarra
    b(2.15, 2.55, 1.02, 1.15, -5.85, -5.56, PRETO);
    b(2.20, 2.50, 1.15, 1.34, -5.78, -5.74, rgb(0x282c32));
    for (const [x, z, c] of [[.75, -5.68, VERDE], [.98, -5.74, CREME], [1.18, -5.65, VERDE]]) b(x - .08, x + .08, 1.02, 1.28, z - .04, z + .04, c);
    torno(1.55, 1.02, -5.72, [[.06, 0], [.085, .1], [.045, .24], [.055, .26]], VERDE, 10);

    // ---------- provador (canto fundo-direito com cortina verde)
    b(3.62, 3.70, 0, 2.45, ZF, -5.42, PAREDE);
    b(3.66, X1, 2.28, 2.32, -5.48, -5.44, OURO);
    // dobras da cortina
    for (let i = 0; i < 6; i++) {
      const x = lerp(3.75, 4.78, i / 5);
      b(x - .08, x + .08, .08, 2.28, -5.50 - (i % 2) * .05, -5.44 - (i % 2) * .05, i % 2 ? VERDE : VERDE_E);
    }
    // banco dentro do provador
    b(4.15, 4.75, .42, .47, -6.55, -6.2, MADC);
    for (const x of [4.2, 4.7]) for (const z of [-6.5, -6.25]) b(x - .02, x + .02, 0, .42, z - .02, z + .02, OURO);

    // ---------- calhas e focos de teto
    for (const [x, z] of [[1.5, -1.5], [3.5, -1.5], [2.45, -3.7], [1.6, -5.8], [4.25, -5.8]]) {
      b(x - .22, x + .22, TETO - .04, TETO, z - .22, z + .22, BCO);
      lamp.box(x, TETO - .055, z, .28, .025, .28, [1, .98, .92], { uv: [0, 0] });
    }
    RUA.sign('h_saida', rx(PORTA[1]) + .22, rx(PORTA[0]) - .22, 2.52, 2.70, .02);

    // ---------- iluminação calculada por vértice
    for (const k of [g, gs]) for (let i = 0; i < k.nv; i++) {
      const x = k.p.a[i * 3], y = k.p.a[i * 3 + 1], z = k.p.a[i * 3 + 2];
      const nx2 = k.nr.a[i * 4] / 127, ny = k.nr.a[i * 4 + 1] / 127, nz = k.nr.a[i * 4 + 2] / 127;
      const L = [.20, .195, .185];
      for (const [X, H, Z, c, I] of LUZES) {
        const a = X - x, e = H - y, o = Z - z, D = a * a + e * e + o * o, l = Math.sqrt(D) || 1;
        const v = I * (.25 + .75 * Math.max(0, (a * nx2 + e * ny + o * nz) / l)) / (1 + .24 * D) * .68;
        for (let j = 0; j < 3; j++) L[j] += c[j] * v;
      }
      const s = 1 - .22 * clamp(1 - y / .45, 0, 1) * (Math.abs(ny) < .5 ? 1 : 0);
      for (let j = 0; j < 3; j++) k.c.a[i * 4 + j] = Math.min(255, k.c.a[i * 4 + j] * L[j] * s);
    }

    const bola = new THREE.Sphere(new THREE.Vector3(...this.mundo(2.5, -3.4).toSpliced(1, 0, this.FL + 1.5)), 6);
    const junta = (ge, m, far = 110, near) => {
      if (ge.empty) return;
      const k = new THREE.Mesh(ge.build(), m);
      k.boundingSphere = bola; k.frustumCulled = false; k.userData.far = far;
      if (near) k.userData.near = near;
      w.cull.push(k); raiz.add(k); return k;
    };
    const basico = (map, at) => new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest: at, side: THREE.DoubleSide });
    junta(g, basico(w.A.tex, .42));
    const sg = basico(w.S.tex, .3); sg.polygonOffset = true; sg.polygonOffsetFactor = sg.polygonOffsetUnits = -2;
    junta(gs, sg, 60);
    junta(lamp, new THREE.MeshBasicMaterial({ vertexColors: true }));
    const vm = junta(vidroG, w.mVidro, 45); if (vm) vm.renderOrder = 7;
    {
      const o = new Geo({ uv: 2 });
      o.box(2.5, 0, -.3, 4.7, ALT, .02, [.14, .16, .15], { uv: [0, 0] });
      junta(o, new THREE.MeshBasicMaterial({ vertexColors: true }), 1e9, 110);
    }

    // ---------- porta dupla de vidro animada (abre ao entrar)
    const [pa, pc] = PORTA;
    const vidroF = (x0, x1, y0, y1) => { const v = new THREE.PlaneGeometry(Math.abs(x1 - x0), y1 - y0); v.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); return v; };
    this.folhas = [[1, -1].map(s => {
      const l = (pc - pa) / 2 - .045, o = new THREE.Group(), q = new Geo({ uv: 2 });
      const t = (x0, x1, y0, y1, d = .022) => q.box(s * (x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, d * 2, ALU, pb, 0, 1, 1, true);
      t(0, .055, .02, 2.08); t(l - .055, l, .02, 2.08); t(0, l, .02, .16); t(0, l, 2.00, 2.08); t(0, l, 1.44, 1.47, .016);
      for (const z of [.05, -.05]) q.box(s * (l - .10), .92, z, .022, .42, .022, OURO, pb, 0, 1, 1, true);
      const v = new THREE.Mesh(vidroF(s * .055, s * (l - .055), .16, 2.00), w.mVidro);
      v.renderOrder = 7;
      o.add(new THREE.Mesh(q.build(), w.mat.dentro), v);
      o.position.set(s > 0 ? pa + .045 : pc - .045, 0, -.105);
      raiz.add(o); o.s = s; o.puxa = l - .10;
      return o;
    })];
    this.ruas = [new PortaDupla(pa, pc, -.105, this.folhas[0])];
  }

  tapa(x, z, X, Z) { const a = this.local({ x, z })[1], b = this.local({ x: X, z: Z })[1]; return b > -.12 && a < -.12 ? (-.12 - a) / (b - a) : 1; }

  passo(dt) {
    const G = this.G, P = G.P, F = this.F; if (!F) return;
    const d = Math.hypot(P.x - F.x(2.5, -3), P.z - F.z(2.5, -3));
    for (const o of this.folhas) for (const q of o) q.visible = d < 120;
    const antes = this.nivel;
    this.nivel = G.dentro ? 0 : this.zona(P);
    this.trava = 99;
    if (d > 60) return;
    const gente = [G.dentro || G.mont ? null : P, ...G.peds.filter(p => p.pose !== 'down' && (p.st === 'cop' || p.st === 'fight' || this.zona(p))), ...G.online.list].filter(p => p && p.y < this.FL + 2).map(p => { const [x, z] = this.local(p); return { p, x, z, eu: p === P }; });
    const som = (k, v) => G.snd.sfx(k, v);
    for (const q of this.ruas) { q.passo(dt, gente, som); this.trava = Math.min(this.trava, q.trava); }
    if (P.agarraPorta && (P.pose === 'down' || G.dentro)) P.agarra = P.agarra2 = P.agarraPorta = null;
    if (!antes && this.nivel && !(G.time - (this.olaT ?? -99) < 45) && !G.stars) {
      this.olaT = G.time;
      G.bubble(`${G.ola()}! ${pick(['Chegaram camisolas, calças e óculos de sol novos!', 'Entra, podes experimentar tudo ao espelho.', 'Fica à vontade na Boutique Pérola!'])}`, this.dona);
    }
    if (antes && !this.nivel && G.estilo?.origem === this) G.estilo.fecha(true);
    const L = this.nivel ? this.local(P) : null;
    this.dona.h = this.rot(L ? clamp(Math.atan2(L[0] - 1.65, L[1] + 6.28), -.9, .9) : 0);
  }

  limpa() { this.fechaCarta(); if (this.G.estilo?.origem === this) this.G.estilo.fecha(true); }

  rumo(p, alvo) {
    const F = this.F; if (!F || Math.abs(alvo.x - F.x(2.5, -3)) + Math.abs(alvo.z - F.z(2.5, -3)) > 60) return alvo;
    const a = this.zona(p), b = this.zona(alvo); if (a === b) return alvo;
    const [x, z] = this.local(p); if (!a && Math.hypot(x - 4.2, z) > 16) return alvo;
    const M = (X, Z) => { const [q, r] = this.mundo(X, Z); return { x: q, z: r, meio: 1 }; };
    const c = (PORTA[0] + PORTA[1]) / 2, al = Math.abs(x - c) < .35;
    return a ? (al || z > -.6 ? M(c, 1.3) : M(c, -1.1)) : (al && z < 1.6 ? M(c, -1.2) : M(c, 1.1));
  }

  abreLoja(aba = 'cima') {
    const G = this.G;
    const [px, pz] = this.mundo(2.55, -3.12);
    G.estilo?.abre({
      modo: 'boutique',
      aba,
      origem: this,
      titulo: 'Boutique Pérola',
      sub: 'Parte de cima, parte de baixo e óculos de sol',
      pos: { x: px, y: this.FL, z: pz, h: this.rot(0) },
      dona: this.dona,
      falas: ['Fica-te mesmo bem!', 'Boa escolha! Volta sempre.', 'Vais fazer sucesso na avenida.', 'Ficaste impecável!'],
    });
  }

  interage(E) {
    const G = this.G, [x, z] = this.local(G.P);
    if (x > 1.55 && x < 3.40 && z < -3.15 && z > -5.1) {
      if (E) this.abreLoja('oculos');
      return 'E: ver óculos de sol';
    }
    if (x < 1.55 && z < -1.15 && z > -5.1) {
      if (E) this.abreLoja('cima');
      return 'E: ver roupa de parte de cima';
    }
    if (x > 3.55 && z < -1.15 && z > -5.2) {
      if (E) this.abreLoja('baixo');
      return 'E: ver roupa de parte de baixo';
    }
    if (z < -4.55 && x < 3.45) {
      if (E) this.abreLoja('cima');
      return 'E: comprar roupa na Boutique Pérola';
    }
    if (E) this.abreLoja('cima');
    return 'E: experimentar roupa';
  }
}
