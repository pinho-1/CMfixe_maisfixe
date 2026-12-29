// Barbearia CÜT (edifício 1704, Avenida dos Combatentes da Grande Guerra), modelada a partir das duas fotografias reais:
// Por fora: letreiro branco "hairstyle for man  CÜT  estética & bem-estar", pilares de azulejo branco, frente toda em vidro com porta dupla (22 B),
// murete baixo de azulejo antracite à direita e poste de barbeiro rotativo na montra.
// Por dentro: pavimento bege brilhante, parede de fundo cinzento-ardósia com letras 3D prateadas "CÜT" e balcão branco de receção,
// espelho comprido e bancada escura à direita com 3 cadeiras de barbeiro, poltronas cinzentas e árvore em cesto de verga ao centro,
// corredor ao fundo e zona de lavagem com divisória envidraçada à esquerda.
// Medidas em metros na parede da rua (F[0]): X para a direita de quem olha da rua, Z negativo para dentro, Y a contar do chão da loja.
import { THREE, Geo, rgb, lerp, clamp, pick, hash, TAU } from './util.js';
import { Fac, guarda, COR as C } from './houses.js';
import { vidro } from './cafes.js';
import { Person, LOOK } from './actors.js';
import { PortaDupla } from './portas.js';
import { Sala } from './sala.js';

export const CASA_BARBEARIA = 1704;
export const LOJA_BARBEARIA = 8;

const VAO = [1.90, 9.20], PORTA = [2.75, 4.35], JAN = [4.95, 9.20];
const ALT = 2.62, JBASE = .64, TETO = 3.05;
const X0 = 1.75, X1 = 9.35, ZF = -8.18, CORR = [3.35, 4.65, -9.65];
const NIVEL = F => Math.max(F.gy(2.5), F.gy(5.5), F.gy(8.5)) + .05;

export const BARBEARIA = {
  [CASA_BARBEARIA]: {
    bare: 1, loja: 1, one: 1, oca: 1, wall: C.branco, wk: 0, roof: 'gable', rid: 0, sl: .26, over: .32,
    furos: (F, i) => i ? [] : [{ a: VAO[0], b: VAO[1], y0: NIVEL(F) - .05, y1: NIVEL(F) + ALT }]
  }
};

const W1 = [1, 1, 1], BCO = rgb(0xf4f4f1), PAREDE = rgb(0xf2f2ee), CINZA_WALL = rgb(0x6c7177), PRATA = rgb(0xd4d9de), CROMO = rgb(0xc6ccd0), ALU = rgb(0xaeb5ba);
const PRETO = rgb(0x181a1d), ANTR = rgb(0x282b30), SOFA = rgb(0x3b3f44), ESP = rgb(0xd2dde4), VERM = rgb(0xa8202a), AZUL = rgb(0x1c4da0), CESTO = rgb(0xb88f52), MAD = rgb(0x7c5434);
const LUZES = [
  [3.4, 2.95, -2.0, [1, .99, .97], 1.15], [7.2, 2.95, -2.0, [1, .99, .97], 1.25],
  [3.4, 2.95, -5.0, [1, .99, .97], 1.10], [7.2, 2.95, -5.0, [1, .99, .97], 1.30],
  [6.4, 2.95, -7.2, [1, .98, .96], 1.15], [2.5, 2.95, -7.2, [1, .98, .96], .95],
  [4.0, 2.92, -8.8, [1, .97, .93], .80]
];

// ---------- frente do edifício 1704 na Avenida dos Combatentes (chamada em places.js)
export function barbearia(w) {
  const casa = w.B[CASA_BARBEARIA]; if (!casa) return;
  const { BT, DT, FT } = w, F = casa.F[0], L = F.L, N = NIVEL(F), E = casa.eave, g = u => F.gy(u);

  // atualiza a entrada de descoberta/mapa para a porta da CÜT
  const sh = w.shopAt.find(s => s.i === LOJA_BARBEARIA);
  if (sh) {
    sh.text = 'CÜT Barbearia';
    sh.u = (PORTA[0] + PORTA[1]) / 2;
    sh.a = VAO[0]; sh.b = VAO[1];
    sh.x = F.x(sh.u, 1.1); sh.z = F.z(sh.u, 1.1);
    sh.y = N; sh.N = N;
  }

  // porta residencial verde escura à esquerda (como na fotografia real)
  {
    const a = .28, b = 1.24, y0 = Math.min(g(a), g(b)), t = N + 2.24;
    F.cut(DT, 'door1', a, b, N + .02, t, .03, rgb(0x1b462f));
    F.box(DT, a - .06, b + .06, y0 - .2, N + .02, 0, .09, rgb(0xd0cbc0), 'ftlr');
  }

  // pilares laterais forrados a azulejo branco (1.50..1.90 e 9.20..9.60)
  for (const [a, b] of [[1.50, VAO[0]], [VAO[1], 9.60]]) {
    F.box(DT, a, b, Math.min(g(a), g(b)) - .25, N + ALT + .04, -.04, .055, rgb(0xf0f0ec), 'ftblr');
    for (let y = N + .32; y < N + ALT; y += .36) F.box(DT, a, b, y, y + .012, .055, .06, rgb(0xd2d3cf), 'f');
  }
  // intercomunicador no pilar esquerdo
  F.box(FT, 1.62, 1.76, N + 1.26, N + 1.48, .055, .085, rgb(0xdfe0dc), 'ftblr');
  F.box(FT, 1.65, 1.73, N + 1.38, N + 1.45, .085, .09, ANTR, 'f');

  // murete baixo de azulejo antracite quadrado por baixo da montra direita (4.95..9.20)
  {
    const a = JAN[0], b = JAN[1], y0 = Math.min(g(a), g(b)) - .25, y1 = N + JBASE;
    F.box(DT, a, b, y0, y1 - .04, -.16, .045, ANTR, 'ftblr');
    // linhas da grelha de azulejos escuros quadrados
    const cols = 12;
    for (let i = 1; i < cols; i++) {
      const u = lerp(a, b, i / cols);
      F.box(DT, u - .007, u + .007, y0, y1 - .04, .045, .05, rgb(0x464a50), 'f');
    }
    F.box(DT, a, b, N + .28, N + .294, .045, .05, rgb(0x464a50), 'f');
    // peitoril branco em cima do murete
    F.box(DT, a - .02, b + .02, y1 - .04, y1 + .015, -.18, .065, BCO, 'ftblr');
  }

  // vidros fixos da fachada (lateral esquerdo, painel central e montra direita)
  F.box(DT, VAO[0], VAO[1], N + ALT - .04, N + ALT, -.12, -.04, ALU, 'ftblr');
  F.box(DT, VAO[0], PORTA[0], N, N + .04, -.12, -.04, ALU, 'ftblr');
  F.box(DT, PORTA[1], JAN[0], N, N + .04, -.12, -.04, ALU, 'ftblr');
  F.box(DT, VAO[0], VAO[0] + .035, N, N + ALT, -.12, -.04, ALU, 'ftblr');
  F.box(DT, VAO[1] - .035, VAO[1], N + JBASE, N + ALT, -.12, -.04, ALU, 'ftblr');
  // faixa branca fosca horizontal no vidro esquerdo e painel central (alinha com a da porta)
  for (const [a, b] of [[VAO[0] + .03, PORTA[0]], [PORTA[1], JAN[0]]]) {
    vidro(F, a, b, N + .04, N + ALT - .04, -.08);
    F.box(DT, a, b, N + 1.00, N + 1.045, -.075, -.068, rgb(0xededeb), 'f');
  }
  // autocolante amarelo DHL no canto superior esquerdo da montra (como na foto real)
  F.sign('h_dhl', VAO[0] + .12, VAO[0] + .48, N + 2.36, N + 2.50, -.065, [1, 1, 1, .9]);
  // vidro grande da montra direita
  vidro(F, JAN[0], JAN[1] - .035, N + JBASE + .015, N + ALT - .04, -.08);
  // soleira da porta
  F.box(DT, PORTA[0] - .04, PORTA[1] + .04, Math.min(g(PORTA[0]), g(PORTA[1])) - .25, N - .002, -.16, .08, rgb(0xdedcd6), 'ftlr');

  // letreiro largo branco "hairstyle for man  CÜT  estética & bem-estar"
  {
    const a = 1.44, b = 9.66, y0 = N + ALT + .01, y1 = y0 + .82;
    F.box(DT, a, b, y0, y1, 0, .24, BCO, 'ftblr');
    F.sign('h_cut', a + .04, b - .04, y0 + .03, y1 - .03, .246, [1, 1, 1, .35]);
  }

  // extremo direito do rés do chão (9.60..L): rodapé escuro e janela
  F.box(DT, 9.60, L, Math.min(g(9.6), g(L)) - .25, N + JBASE, 0, .03, ANTR, 'ftblr');
  F.cut(DT, 'winB', 10.05, 11.15, N + .95, N + 2.25, .035, C.bco, .5);

  // primeiro andar: três sacadas com grade preta e beirado (coerente com a Avenida dos Combatentes)
  const y1 = N + 3.68;
  guarda(F, 0, L, y1);
  for (const c of [2.4, 5.8, 9.2]) {
    F.box(BT, c - .88, c + .88, y1 - .12, y1 + .02, 0, .62, BCO, 'ftblr');
    F.cut(DT, 'rail2', c - .84, c + .84, y1 + .02, y1 + .98, .58, PRETO);
    F.cut(DT, 'balD', c - .54, c + .54, y1 + .04, Math.min(E - .25, y1 + 2.15), .035, C.bco, hash(c, 5) < .5 ? .7 : 0);
  }
  F.box(BT, 0, L, E - .18, E - .02, 0, .2, BCO, 'fb');
  (w.luzCafe ||= []).push([F.x(5.5, 1.4), F.gy(5.5, 1.4), F.z(5.5, 1.4), 6.2]);
}

// ---------- interior jogável da Barbearia CÜT
export class Barbearia extends Sala {
  monta(G) {
    this.G = G; this.nivel = 0; const w = this.w = G.w, B = w.B[CASA_BARBEARIA];
    if (!B) return;
    const F = this.F = B.F[0];
    this.FL = NIVEL(F);
    this.R0 = Math.atan2(F.nx, F.nz);
    this.luzTipo = 2;
    this.luzBox = [X0 - .2, X1 + .2, CORR[2] - .2, -.08];
    this.luzY = [-.2, TETO + .15];
    this.luzCor = [.89, .89, .88];
    this.g = new THREE.Group();
    this.g.position.set(F.p[0], this.FL, F.p[1]);
    this.g.rotation.y = this.R0;
    [this.cx, this.cz] = this.mundo(5.5, -4.2);
    w.group.add(this.g);
    this.constroi();
    this.paredes();
    this.chao();
    this.gente();
    this.g.updateMatrixWorld(true);
    this.inv = this.g.matrixWorld.clone().invert();
  }

  dentroDe(x, z) {
    if (z < -.02 && z > ZF - .08 && x > X0 - .06 && x < X1 + .06) return true;
    if (z <= ZF + .05 && z > CORR[2] - .05 && x > CORR[0] - .05 && x < CORR[1] + .05) return true;
    return false;
  }
  zona(p) {
    const F = this.F; if (!F || Math.abs(p.x - F.mx) > 15 || Math.abs(p.z - F.mz) > 15 || p.y > this.FL + 2.6) return 0;
    return this.dentroDe(...this.local(p)) ? 1 : 0;
  }
  teto() { return this.FL + TETO; }

  chao() {
    const { w, F, FL } = this, H = w.H;
    w.H = (X, Z, y) => {
      const a = X - F.mx, b = Z - F.mz;
      if (a * a + b * b > 140) return H(X, Z, y);
      const [x, z] = this.local({ x: X, z: Z });
      if (this.dentroDe(x, z)) return FL;
      if (z > -.02 && z < .55 && x > PORTA[0] - .06 && x < PORTA[1] + .06) {
        return Math.max(H(X, Z, y), lerp(FL, H(X, Z, y), clamp((z - .1) / .42, 0, 1)));
      }
      return H(X, Z, y);
    };
  }

  paredes() {
    const { w, FL, F } = this;
    const A = (x0, z0, x1, z1, topo = 6.8, base = -9, th = .05) => {
      const e = w.addEdge(...this.mundo(x0, z0), ...this.mundo(x1, z1), FL + topo, th);
      if (e) e.bot = FL + base;
      return e || {};
    };
    for (const e of w.ocas || []) e.top = -Infinity;
    // contorno do edifício 1704, com a porta dupla da CÜT aberta
    A(0, -.08, PORTA[0] - .06, -.08, 6.8, -9, .08);
    A(PORTA[1] + .06, -.08, F.L, -.08, 6.8, -9, .08);
    A(PORTA[0] - .1, -.08, PORTA[1] + .1, -.08, 6.8, ALT + .05, .1);
    A(PORTA[0], -.05, PORTA[1], -.05, ALT).largo = .325;
    // laterais e traseiras do edifício 1704
    const P = w.B[CASA_BARBEARIA].P;
    for (let i = 1; i < P.length; i++) w.addEdge(...P[i], ...P[(i + 1) % P.length], FL + 6.8, .05);

    // paredes interiores da barbearia
    A(X0, 0, X0, ZF, 3.3);
    A(X1, 0, X1, ZF, 3.3);
    A(X0, ZF, CORR[0], ZF, 3.3);
    A(CORR[1], ZF, X1, ZF, 3.3);
    A(CORR[0], ZF, CORR[0], CORR[2], 3.3);
    A(CORR[1], ZF, CORR[1], CORR[2], 3.3);
    A(CORR[0], CORR[2], CORR[1], CORR[2], 3.3);

    // mobiliário interior
    A(8.88, -1.2, 8.88, -7.55, 1.0, -9, .24);      // bancada do espelho
    A(5.55, -7.55, 7.55, -7.55, 1.1, -9, .32);     // receção
    A(4.30, -4.15, 4.30, -5.30, .95, -9, .62);     // poltronas de espera
    A(4.25, -3.45, 4.25, -3.48, 1.6, -9, .30);     // vaso da planta
    A(1.75, -6.85, 3.35, -6.85, 2.6, -9, .08);     // divisória da lavagem
    A(2.40, -5.65, 2.40, -6.15, 1.1, -9, .45);     // lavatório de cabelo
    A(2.05, -3.75, 2.05, -4.75, 1.1, -9, .30);     // zona da cadeira vermelha
    // cadeiras de barbeiro (não bloqueiam o centro da sala)
    for (const z of [-2.15, -4.25, -6.05]) A(8.05, z - .05, 8.05, z + .05, .95, -9, .32);
  }

  gente() {
    const N = this.G.npc, [X, Z] = this.mundo(7.30, -5.05);
    const p = this.barbeiro = N.barb_barbeiro = new Person(X, Z, LOOK({
      tipo: 'nelo', skin: 0xd9a27c, hair: 0x1b1714, barba: 0x1b1714,
      cabEstilo: 'fade', barbaEstilo: 'aparada', troncoEstilo: 'gola',
      top: 0x1c1e22, leg: 0x26292e, shoe: 0x17181a, slv: false
    }), { scale: 1 });
    p.h = this.rot(-1.1);
    p.fixed = true;
    p.quieto = 1;
    p.y = this.FL;
    p.casa = 1;
  }

  constroi() {
    const { w, g: raiz } = this, g = new Geo({ uv: 2 }), gs = new Geo({ uv: 2 }), lamp = new Geo({ uv: 2 }), vidroG = new Geo({ uv: 2 });
    const pb = w.pb, R = w.A.r, T = { at: () => g }, pw = { A: w.A, S: w.S, one: w.one, pb, GT: { at: () => gs } };
    const b = (x0, x1, y0, y1, z0, z1, c) => g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), c, pb, 0, 1, 1, true);
    const fac = (x0, z0, x1, z1) => new Fac(pw, [x0, z0], [x1, z1]);
    const torno = (x, y, z, prof, c, n = 12) => g.lathe(x, y, z, prof, n, c, pb);
    const malha = (o, U, V, n, c, m = .55) => {
      const nu = Math.max(1, Math.round(Math.hypot(...U) / m)), nv = Math.max(1, Math.round(Math.hypot(...V) / m));
      const Q = (i, j) => o.map((q, k) => q + U[k] * i / nu + V[k] * j / nv);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) g.quad(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1), c, pb, pb, pb, pb, n);
    };
    const muro = (f, u0, u1, y0, y1, c = PAREDE) => malha([f.x(u0), y0, f.z(u0)], [f.dx * (u1 - u0), 0, f.dz * (u1 - u0)], [0, y1 - y0, 0], [f.nx, 0, f.nz], c);
    const vz = (a, c, y0, y1, z, n = [0, 0, 1]) => {
      const q = [[a, y0], [c, y0], [c, y1], [a, y1]].map(([x, y]) => vidroG.vert([x, y, z], n, W1, { uv: [0, 0] }));
      vidroG.idx(q[0], q[1], q[2]); vidroG.idx(q[0], q[2], q[3]);
    };

    // ---------- pavimento: ladrilho grande bege/cinza quente (como na fotografia real)
    const nx = 12, nz = 13;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const xa = lerp(X0, X1, i / nx), xb = lerp(X0, X1, (i + 1) / nx), za = lerp(0, ZF, j / nz), zb = lerp(0, ZF, (j + 1) / nz);
      const t = .94 + hash(i * 3 + j, j * 7 + i) * .09;
      const col = rgb(0xd7d1c5).map(v => v * t);
      g.quad([xa, .003, za], [xb, .003, za], [xb, .003, zb], [xa, .003, zb], col, pb, pb, pb, pb, [0, 1, 0]);
    }
    // linhas finas do ladrilho + piso do corredor
    for (let i = 1; i < nx; i++) { const x = lerp(X0, X1, i / nx); b(x - .004, x + .004, .003, .005, ZF, 0, rgb(0xbab3a6)); }
    for (let j = 1; j < nz; j++) { const z = lerp(0, ZF, j / nz); b(X0, X1, .003, .005, z - .004, z + .004, rgb(0xbab3a6)); }
    malha([CORR[0], .003, ZF], [CORR[1] - CORR[0], 0, 0], [0, 0, CORR[2] - ZF], [0, 1, 0], rgb(0xd4cec2), .6);
    // tapete preto "CÜT" à entrada (como na foto exterior)
    b(3.05, 4.05, .004, .012, -.92, -.35, PRETO);
    gs.quad([3.20, .014, -.48], [3.90, .014, -.48], [3.90, .014, -.80], [3.20, .014, -.80], W1, { uv: [w.S.r.h_cutmat[0], w.S.r.h_cutmat[1]] }, { uv: [w.S.r.h_cutmat[2], w.S.r.h_cutmat[1]] }, { uv: [w.S.r.h_cutmat[2], w.S.r.h_cutmat[3]] }, { uv: [w.S.r.h_cutmat[0], w.S.r.h_cutmat[3]] }, [0, 1, 0]);

    // ---------- teto branco com focos embutidos
    malha([X0, TETO, -.14], [X1 - X0, 0, 0], [0, 0, ZF + .14], [0, -1, 0], BCO, .65);
    malha([CORR[0], TETO, ZF], [CORR[1] - CORR[0], 0, 0], [0, 0, CORR[2] - ZF], [0, -1, 0], BCO, .65);
    for (const [x, z] of [[3.4, -2.0], [7.2, -2.0], [3.4, -5.0], [7.2, -5.0], [6.4, -7.2], [2.5, -7.2], [4.0, -8.8]]) {
      torno(x, TETO - .015, z, [[.11, 0], [.11, .016]], CROMO, 12);
      lamp.lathe(x, TETO - .022, z, [[0, 0], [.09, .008], [.09, .014]], 10, [1, .99, .96], { uv: [0, 0] });
    }

    // ---------- paredes interiores
    const RUA = fac(X1, -.14, X0, -.14), ESQ = fac(X0, -.14, X0, ZF), DIR = fac(X1, ZF, X1, -.14);
    const FUN_E = fac(X0, ZF, CORR[0], ZF), FUN_D = fac(CORR[1], ZF, X1, ZF);
    const COR_E = fac(CORR[0], ZF, CORR[0], CORR[2]), COR_D = fac(CORR[1], CORR[2], CORR[1], ZF), COR_F = fac(CORR[0], CORR[2], CORR[1], CORR[2]);
    const rx = x => X1 - x;
    muro(ESQ, 0, ESQ.L, 0, TETO, PAREDE);
    muro(DIR, 0, DIR.L, 0, TETO, PAREDE);
    muro(FUN_E, 0, FUN_E.L, 0, TETO, rgb(0xe6e4df));
    muro(FUN_D, 0, FUN_D.L, 0, TETO, CINZA_WALL);          // parede cinzento-ardósia icónica do fundo!
    muro(COR_E, 0, COR_E.L, 0, TETO, PAREDE);
    muro(COR_D, 0, COR_D.L, 0, TETO, PAREDE);
    muro(COR_F, 0, COR_F.L, 0, TETO, PAREDE);
    // parede da rua por dentro (acima dos vãos e atrás do murete baixo)
    muro(RUA, 0, RUA.L, ALT, TETO, PAREDE);
    muro(RUA, rx(VAO[1]), rx(JAN[0]), 0, JBASE, PAREDE);
    muro(RUA, 0, rx(VAO[1]), 0, ALT, PAREDE);
    muro(RUA, rx(VAO[0]), RUA.L, 0, ALT, PAREDE);

    // ---------- LETRAS 3D PRATEADAS "CÜT" NA PAREDE CINZENTA DE FUNDO (como na fotografia real!)
    {
      const z0 = ZF + .01, z1 = ZF + .055, y0 = 1.66, y1 = 2.86, th = .10;
      // C (x: 5.28 .. 5.96)
      b(5.28, 5.28 + th, y0, y1, z0, z1, PRATA);
      b(5.28, 5.96, y1 - th, y1, z0, z1, PRATA);
      b(5.28, 5.96, y0, y0 + th, z0, z1, PRATA);
      // Ü (x: 6.26 .. 6.94) com os dois pontos quadrados em cima
      const uy1 = y1 - .20;
      b(6.26, 6.26 + th, y0, uy1, z0, z1, PRATA);
      b(6.94 - th, 6.94, y0, uy1, z0, z1, PRATA);
      b(6.26, 6.94, y0, y0 + th, z0, z1, PRATA);
      b(6.34, 6.47, y1 - .13, y1, z0, z1, PRATA);
      b(6.73, 6.86, y1 - .13, y1, z0, z1, PRATA);
      // T (x: 7.24 .. 7.92)
      b(7.24, 7.92, y1 - th, y1, z0, z1, PRATA);
      b(7.53, 7.63, y0, y1, z0, z1, PRATA);
      // pequena planta pendente junto ao U (pormenor da fotografia!)
      for (const [px, py, s] of [[6.18, 2.78, .08], [6.22, 2.66, .07], [6.16, 2.55, .06], [6.24, 2.46, .05]]) {
        b(px - s, px + s, py - s, py + s, z0 + .02, z1 + .05, rgb(0x3f6b3a));
      }
    }

    // ---------- BALCÃO BRANCO DE RECEÇÃO (mesmo por baixo do CÜT, almofadado clássico como na foto)
    {
      const rx0 = 5.55, rx1 = 7.55, rz0 = -7.28, rz1 = -7.85;
      b(rx0, rx1, 0, 1.04, rz1, rz0, BCO);
      b(rx0 - .05, rx1 + .05, 1.02, 1.08, rz1 - .04, rz0 + .05, rgb(0xf8f8f5));
      b(rx0 - .04, rx1 + .04, 0, .09, rz1 - .02, rz0 + .035, rgb(0xe4e4df));
      // molduras almofadadas na frente do balcão
      for (let i = 0; i < 3; i++) {
        const a = lerp(rx0 + .12, rx1 - .12, i / 3) + .04, c = lerp(rx0 + .12, rx1 - .12, (i + 1) / 3) - .04;
        b(a, c, .16, .88, rz0, rz0 + .018, rgb(0xe2e2dd));
        b(a + .04, c - .04, .20, .84, rz0 + .018, rz0 + .03, BCO);
      }
      // monitor preto e frasco branco em cima da receção
      b(6.28, 6.72, 1.08, 1.12, -7.68, -7.48, PRETO);
      b(6.24, 6.76, 1.12, 1.44, -7.62, -7.56, PRETO);
      torno(7.38, 1.08, -7.42, [[.04, 0], [.04, .18], [.016, .2], [.016, .24]], BCO, 8);
    }

    // ---------- CORREDOR DO FUNDO (portas e carrinho de madeira como na foto)
    {
      COR_F.cut(T, 'door1', .16, 1.14, 0, 2.08, .02, rgb(0xdddad2));
      // pequeno carrinho de madeira à vista no corredor
      const tx = 3.85, tz = -8.92;
      for (const x of [-.22, .22]) for (const z of [-.16, .16]) b(tx + x - .016, tx + x + .016, .04, .82, tz + z - .016, tz + z + .016, MAD);
      for (const y of [.12, .46, .78]) b(tx - .24, tx + .24, y, y + .025, tz - .18, tz + .18, MAD);
    }

    // ---------- PAREDE DIREITA: ESPELHO COMPRIDO, BANCADA ESCURA, MINI BARBER POLE E 3 CADEIRAS DE BARBEIRO
    // bancada escura corrida
    b(8.84, X1, .78, .85, -7.55, -1.20, ANTR);
    for (let z = -1.7; z > -7.3; z -= 1.4) b(8.92, X1, .62, .78, z - .025, z + .025, BCO);
    // espelho comprido de ponta a ponta
    b(X1 - .028, X1, .87, 2.40, -7.58, -1.18, CROMO);
    b(X1 - .036, X1 - .026, .90, 2.37, -7.54, -1.22, ESP);
    for (const z of [-2.4, -4.6, -6.4]) b(X1 - .040, X1 - .037, 1.15, 2.15, z - .32, z + .15, rgb(0xe7eff4));

    // expositor de mesa com mini poste de barbeiro no fundo da bancada (como na foto!)
    {
      const px = 9.06, pz = -6.72;
      torno(px, .85, pz, [[.08, 0], [.08, .03], [.05, .04], [.05, .44], [.075, .48], [.075, .58], [0, .62]], BCO, 10);
      for (let i = 0; i < 4; i++) torno(px, .92 + i * .09, pz, [[.11, 0], [.11, .016]], i % 2 ? VERM : AZUL, 10);
      // máquinas, tesouras e frascos espalhados na bancada
      for (const z of [-2.1, -4.15, -5.9]) {
        b(8.94, 9.18, .85, .89, z - .26, z - .04, PRETO);
        torno(9.06, .85, z + .16, [[.032, 0], [.032, .16], [.016, .20]], ANTR, 8);
        torno(9.08, .85, z + .28, [[.028, 0], [.028, .12], [.014, .16]], CROMO, 8);
      }
    }

    // função de desenhar cadeira de barbeiro clássica virada para +X (espelho) ou estilizada
    const cadeiraBarbeiro = (x, z, estilo, alvoGeo = g) => {
      const bx = (x0, x1, y0, y1, z0, z1, c) => alvoGeo.box((x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), c, pb, 0, 1, 1, true);
      const tn = (X, Y, Z, pr, c, n = 12) => alvoGeo.lathe(X, Y, Z, pr, n, c, pb);
      if (estilo === 'moderna') {
        // cadeira curva preta junto à receção
        tn(x, 0, z, [[.27, 0], [.26, .03], [.05, .06], [.05, .48]], CROMO, 14);
        bx(x - .26, x + .26, .48, .58, z - .26, z + .26, PRETO);
        bx(x - .28, x - .18, .58, .96, z - .26, z + .26, PRETO);
        for (const s of [-1, 1]) bx(x - .24, x + .16, .60, .82, z + s * .22 - .04, z + s * .22 + .04, PRETO);
        return;
      }
      // cadeira hidráulica clássica (base cromada + colarinho branco opcional + estofo preto + braços cromados + pousa-pés)
      tn(x, 0, z, [[.32, 0], [.30, .04], [.075, .08], [.075, .44]], CROMO, 16);
      if (estilo === 'hero') tn(x, .40, z, [[.26, 0], [.29, .06], [.29, .14], [.26, .16]], BCO, 16);
      bx(x - .29, x + .29, .54, .65, z - .29, z + .29, PRETO);
      // encosto: na cadeira interativa ('hero') fica à altura dos ombros (.65..1.05) para deixar 360° da cabeça e nuca visíveis!
      const encTopo = estilo === 'hero' ? 1.05 : 1.18;
      bx(x - .31, x - .19, .64, encTopo, z - .28, z + .28, PRETO);
      if (estilo !== 'hero') {
        // encosto de cabeça clássico nas outras cadeiras
        bx(x - .27, x - .23, 1.18, 1.25, z - .03, z + .03, CROMO);
        bx(x - .30, x - .19, 1.24, 1.35, z - .13, z + .13, PRETO);
      }
      // braços cromados com almofada preta
      for (const s of [-1, 1]) {
        const zp = z + s * .31;
        bx(x - .26, x + .28, .78, .82, zp - .025, zp + .025, CROMO);
        bx(x - .20, x + .24, .82, .85, zp - .035, zp + .035, PRETO);
        bx(x + .22, x + .26, .56, .80, zp - .02, zp + .02, CROMO);
        bx(x - .26, x - .22, .56, .80, zp - .02, zp + .02, CROMO);
      }
      // apoio de pés metálico
      bx(x + .30, x + .54, .22, .26, z - .22, z + .22, CROMO);
      bx(x + .26, x + .34, .24, .54, z - .18, z - .14, CROMO);
      bx(x + .26, x + .34, .24, .54, z + .14, z + .18, CROMO);
    };

    cadeiraBarbeiro(8.05, -2.15, 'classica');
    cadeiraBarbeiro(8.05, -6.05, 'moderna');

    // ---------- CADEIRA PRINCIPAL INTERATIVA (grupo giratório separado para rodar com o jogador se necessário)
    {
      const cg = new Geo({ uv: 2 });
      cadeiraBarbeiro(0, 0, 'hero', cg);
      for (let i = 0; i < cg.nv; i++) {
        for (let j = 0; j < 3; j++) cg.c.a[i * 4 + j] = Math.min(255, cg.c.a[i * 4 + j] * .88);
      }
      this.cadeiraHero = new THREE.Mesh(cg.build(), new THREE.MeshBasicMaterial({ map: w.A.tex, vertexColors: true, side: THREE.DoubleSide }));
      this.cadeiraHero.position.set(8.05, 0, -4.25);
      raiz.add(this.cadeiraHero);
    }

    // ---------- ÁREA DE ESPERA AO CENTRO-ESQUERDA: DUAS POLTRONAS CINZENTAS + ÁRVORE EM CESTO DE VERGA
    const poltrona = (x, z, rot) => {
      const c = Math.cos(rot), s = Math.sin(rot);
      const q = (a, d, y0, l, h, e, col) => g.box(x + a * c + d * s, y0, z - a * s + d * c, l, h, e, col, pb, rot);
      q(0, 0, .14, .82, .28, .76, SOFA);
      q(0, -.28, .42, .82, .38, .18, SOFA);
      for (const a of [-.34, .34]) q(a, .04, .42, .14, .26, .66, SOFA.map(v => v * .92));
      for (const a of [-.34, .34]) for (const d of [-.30, .30]) q(a, d, 0, .045, .14, .045, CROMO);
    };
    poltrona(4.30, -4.18, 0);
    poltrona(4.30, -5.22, Math.PI);

    // árvore interior (fícus) em cesto entrançado de verga (exatamente como na fotografia!)
    {
      const fx = 4.25, fz = -3.42;
      torno(fx, 0, fz, [[.17, 0], [.22, .12], [.20, .26], [.15, .34]], CESTO, 12);
      torno(fx, .28, fz, [[.03, 0], [.022, .85], [.016, 1.55]], rgb(0x523b26), 7);
      const r = R.lfSm, leafC = rgb(0x4f7d3a);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, y = .75 + (i / 15) * 1.15, rad = .14 + Math.sin(i / 15 * Math.PI) * .28;
        const cx = fx + Math.cos(a) * rad * .6, cz = fz + Math.sin(a) * rad * .6, sz = .26 + hash(i, 3) * .12;
        const dx = Math.cos(a + 1.57) * sz, dz = Math.sin(a + 1.57) * sz;
        g.quad([cx - dx, y - sz * .7, cz - dz], [cx + dx, y - sz * .7, cz + dz], [cx + dx, y + sz * .7, cz + dz], [cx - dx, y + sz * .7, cz - dz], leafC, { uv: [r[0], r[1]] }, { uv: [r[2], r[1]] }, { uv: [r[2], r[3]] }, { uv: [r[0], r[3]] }, [Math.cos(a), .4, Math.sin(a)]);
      }
    }

    // ---------- ZONA DE LAVAGEM E ESTÉTICA À ESQUERDA (foto real: divisória branca com vidro, lavatório preto, cadeira vermelha)
    b(X0, 3.35, 0, 1.32, -6.92, -6.78, PAREDE);
    b(X0, 3.35, 2.38, TETO, -6.92, -6.78, PAREDE);
    vz(X0 + .04, 3.32, 1.32, 2.38, -6.85, [0, 0, 1]);
    // sala de trás visível através da divisória envidraçada
    b(X0 + .12, 2.95, 1.45, 2.15, ZF, ZF + .38, rgb(0x3b2c22));
    b(X0 + .2, 2.9, .1, .95, ZF, ZF + .42, BCO);
    // lavatório de cabeça reclinável preto
    {
      const lx = 2.42, lz = -5.78;
      b(lx - .30, lx + .30, 0, .42, lz - .38, lz + .45, PRETO);
      b(lx - .30, lx + .30, .42, .68, lz - .36, lz - .05, PRETO);
      b(lx - .30, lx + .30, .38, .48, lz - .05, lz + .45, PRETO);
      torno(lx, .66, lz - .48, [[.16, 0], [.28, .18], [.29, .26], [.24, .28], [0, .14]], PRETO, 14);
      torno(lx, .90, lz - .64, [[.018, 0], [.018, .12], [.04, .14]], CROMO, 8);
    }
    // estação lateral esquerda: armário preto na parede, bancada e cadeira vermelha cromada
    b(X0, X0 + .34, 1.35, 2.28, -4.65, -3.95, PRETO);
    b(X0, X0 + .40, 0, .84, -4.85, -3.75, ANTR);
    b(X0, X0 + .40, .84, .88, -4.85, -3.75, BCO);
    torno(2.15, 0, -4.25, [[.24, 0], [.23, .03], [.045, .05], [.045, .48]], CROMO, 12);
    b(1.96, 2.36, .48, .58, -4.45, -4.05, VERM);
    b(2.26, 2.36, .58, .98, -4.45, -4.05, VERM);

    // ---------- POSTE DE BARBEIRO ROTATIVO NA MONTRA DIREITA (como na fotografia exterior!)
    {
      const bp = this.barberPole = new THREE.Group();
      bp.position.set(8.88, 1.48, -.32);
      const pg = new Geo({ uv: 2 }), cyl = new THREE.CylinderGeometry(.085, .085, .64, 18, 12, true);
      const P = cyl.attributes.position, N2 = cyl.attributes.normal, I = cyl.index.array;
      const u = [];
      for (let i = 0; i < P.count; i++) {
        const px = P.getX(i), py = P.getY(i), pz = P.getZ(i);
        const ang = Math.atan2(px, pz) + py * 9.5;
        const s = ((ang / TAU) % 1 + 1) % 1;
        const col = s < .28 ? VERM : s < .5 ? BCO : s < .78 ? AZUL : BCO;
        u.push(pg.vert([px, py, pz], [N2.getX(i), N2.getY(i), N2.getZ(i)], col, pb));
      }
      for (let i = 0; i < I.length; i += 3) pg.idx(u[I[i]], u[I[i + 1]], u[I[i + 2]]);
      const caps = new Geo({ uv: 2 });
      caps.lathe(0, .32, 0, [[.10, 0], [.10, .06], [.08, .09], [.095, .14], [.07, .20], [0, .22]], 12, CROMO, pb);
      caps.lathe(0, -.46, 0, [[0, 0], [.07, .02], [.10, .08], [.10, .14]], 12, CROMO, pb);
      bp.add(new THREE.Mesh(pg.build(), new THREE.MeshBasicMaterial({ vertexColors: true })));
      const holder = new THREE.Group();
      holder.position.copy(bp.position);
      holder.add(new THREE.Mesh(caps.build(), new THREE.MeshBasicMaterial({ vertexColors: true })));
      raiz.add(bp, holder);
    }

    RUA.sign('h_saida', rx(PORTA[1]) + .22, rx(PORTA[0]) - .22, 2.70, 2.90, .02);

    // ---------- luz calculada por vértice
    for (const k of [g, gs]) for (let i = 0; i < k.nv; i++) {
      const x = k.p.a[i * 3], y = k.p.a[i * 3 + 1], z = k.p.a[i * 3 + 2];
      const nx2 = k.nr.a[i * 4] / 127, ny = k.nr.a[i * 4 + 1] / 127, nz = k.nr.a[i * 4 + 2] / 127;
      const L = [.24, .24, .24];
      for (const [X, H, Z, c, I] of LUZES) {
        const a = X - x, e = H - y, o = Z - z, D = a * a + e * e + o * o, l = Math.sqrt(D) || 1;
        const v = I * (.26 + .74 * Math.max(0, (a * nx2 + e * ny + o * nz) / l)) / (1 + .20 * D) * .62;
        for (let j = 0; j < 3; j++) L[j] += c[j] * v;
      }
      const s = 1 - .18 * clamp(1 - y / .45, 0, 1) * (Math.abs(ny) < .5 ? 1 : 0);
      for (let j = 0; j < 3; j++) k.c.a[i * 4 + j] = Math.min(255, k.c.a[i * 4 + j] * L[j] * s);
    }

    const bola = new THREE.Sphere(new THREE.Vector3(...this.mundo(5.5, -4.5).toSpliced(1, 0, this.FL + 1.5)), 8);
    const junta = (ge, m, far = 120, near) => {
      if (ge.empty) return;
      const k = new THREE.Mesh(ge.build(), m);
      k.boundingSphere = bola; k.frustumCulled = false; k.userData.far = far;
      if (near) k.userData.near = near;
      w.cull.push(k); raiz.add(k); return k;
    };
    const basico = (map, at) => new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest: at, side: THREE.DoubleSide });
    junta(g, basico(w.A.tex, .42));
    const sg = basico(w.S.tex, .3); sg.polygonOffset = true; sg.polygonOffsetFactor = sg.polygonOffsetUnits = -2;
    junta(gs, sg, 65);
    junta(lamp, new THREE.MeshBasicMaterial({ vertexColors: true }));
    const vm = junta(vidroG, w.mVidro, 45); if (vm) vm.renderOrder = 7;
    {
      const o = new Geo({ uv: 2 });
      o.box((VAO[0] + VAO[1]) / 2, 0, -.3, VAO[1] - VAO[0], ALT, .02, [.18, .18, .18], { uv: [0, 0] });
      junta(o, new THREE.MeshBasicMaterial({ vertexColors: true }), 1e9, 120);
    }

    // ---------- porta dupla de vidro sem aro (com puxadores cromados, faixa branca e "22 B", igual à fotografia!)
    const [pa, pc] = PORTA;
    const vidroF = (x0, x1, y0, y1) => { const v = new THREE.PlaneGeometry(Math.abs(x1 - x0), y1 - y0); v.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); return v; };
    this.folhas = [[1, -1].map(s => {
      const l = (pc - pa) / 2 - .015, o = new THREE.Group(), q = new Geo({ uv: 2 });
      // ferragens de topo/base, faixa fosca horizontal e puxadores tubulares cromados
      q.box(s * .06, .01, 0, .12, .05, .04, CROMO, pb, 0, 1, 1, true);
      q.box(s * .06, ALT - .09, 0, .12, .05, .04, CROMO, pb, 0, 1, 1, true);
      q.box(s * l / 2, 1.00, 0, l - .02, .045, .012, rgb(0xf0f0ec), pb, 0, 1, 1, true);
      for (const z of [.06, -.06]) {
        q.box(s * (l - .11), .82, z, .026, .48, .026, CROMO, pb, 0, 1, 1, true);
        q.box(s * (l - .11), .86, z * .5, .022, .022, .06, CROMO, pb, 0, 1, 1, true);
        q.box(s * (l - .11), 1.24, z * .5, .022, .022, .06, CROMO, pb, 0, 1, 1, true);
      }
      const v = new THREE.Mesh(vidroF(0, s * l, .02, ALT - .05), w.mVidro);
      v.renderOrder = 7;
      o.add(new THREE.Mesh(q.build(), w.mat.dentro), v);
      // número "22 B" na folha direita
      if (s < 0) {
        const sg2 = new Geo({ uv: 2 });
        sg2.face(-.55, .012, -.18, .012, 2.08, 2.25, 0, 1, w.S.r.h_22b, W1);
        o.add(new THREE.Mesh(sg2.build(), sg));
      }
      o.position.set(s > 0 ? pa + .01 : pc - .01, 0, -.08);
      raiz.add(o); o.s = s; o.puxa = l - .11;
      return o;
    })];
    this.ruas = [new PortaDupla(pa, pc, -.08, this.folhas[0])];
  }

  tapa(x, z, X, Z) { const a = this.local({ x, z })[1], b = this.local({ x: X, z: Z })[1]; return b > -.12 && a < -.12 ? (-.12 - a) / (b - a) : 1; }

  passo(dt) {
    const G = this.G, P = G.P, F = this.F; if (!F) return;
    if (this.barberPole) this.barberPole.rotation.y += dt * 2.1;
    const d = Math.hypot(P.x - F.mx, P.z - F.mz);
    for (const o of this.folhas) for (const q of o) q.visible = d < 120;
    const antes = this.nivel;
    this.nivel = G.dentro ? 0 : this.zona(P);
    this.trava = 99;
    // roda suavemente a cadeira principal: acompanha a rotação do jogador quando sentado no menu, ou fica virada para o espelho
    if (this.cadeiraHero) {
      const noMenu = G.estilo?.aberto && G.estilo?.origem === this;
      const alvo = noMenu ? Math.PI + (G.estilo.ang || 0) : 0;
      const dif = Math.atan2(Math.sin(alvo - this.cadeiraHero.rotation.y), Math.cos(alvo - this.cadeiraHero.rotation.y));
      this.cadeiraHero.rotation.y += dif * (1 - Math.exp(-(noMenu ? 14 : 8) * dt));
    }
    if (d > 60) return;
    const gente = [G.dentro || G.mont ? null : P, ...G.peds.filter(p => p.pose !== 'down' && (p.st === 'cop' || p.st === 'fight' || this.zona(p))), ...G.online.list].filter(p => p && p.y < this.FL + 2).map(p => { const [x, z] = this.local(p); return { p, x, z, eu: p === P }; });
    const som = (k, v) => G.snd.sfx(k, v);
    for (const q of this.ruas) { q.passo(dt, gente, som); this.trava = Math.min(this.trava, q.trava); }
    if (P.agarraPorta && (P.pose === 'down' || G.dentro)) P.agarra = P.agarra2 = P.agarraPorta = null;
    if (!antes && this.nivel && !(G.time - (this.olaT ?? -99) < 45) && !G.stars) {
      this.olaT = G.time;
      G.bubble(`${G.ola()}! ${pick(['Bem-vindo à CÜT! Senta-te na cadeira.', 'Fazemos corte, barba ou os dois?', 'Hoje saís daqui novo em folha!'])}`, this.barbeiro);
    }
    if (antes && !this.nivel && G.estilo?.origem === this) G.estilo.fecha(true);
    const L = this.nivel ? this.local(P) : null;
    this.barbeiro.h = this.rot(L ? clamp(Math.atan2(L[0] - 7.30, L[1] + 5.05), -Math.PI, Math.PI) : -1.1);
  }

  limpa() { this.fechaCarta(); if (this.G.estilo?.origem === this) this.G.estilo.fecha(true); }

  rumo(p, alvo) {
    const F = this.F; if (!F || Math.abs(alvo.x - F.mx) + Math.abs(alvo.z - F.mz) > 60) return alvo;
    const a = this.zona(p), b = this.zona(alvo); if (a === b) return alvo;
    const [x, z] = this.local(p); if (!a && Math.hypot(x - 3.55, z) > 16) return alvo;
    const M = (X, Z) => { const [q, r] = this.mundo(X, Z); return { x: q, z: r, meio: 1 }; };
    const c = (PORTA[0] + PORTA[1]) / 2, al = Math.abs(x - c) < .38;
    return a ? (al || z > -.6 ? M(c, 1.3) : M(c, -1.1)) : (al && z < 1.6 ? M(c, -1.2) : M(c, 1.1));
  }

  abreBarbearia(aba = 'cabelo') {
    const G = this.G;
    const [px, pz] = this.mundo(8.05, -4.25);
    const [sx, sz] = this.mundo(7.00, -4.25);
    G.estilo?.abre({
      modo: 'barbearia',
      aba,
      origem: this,
      titulo: 'CÜT Barbearia',
      sub: 'Estilo de cabelo, barba e coloração',
      pos: { x: px, y: this.FL + .14, z: pz, h: this.rot(-Math.PI / 2), pose: 'bench' },
      saida: { x: sx, y: this.FL, z: sz, h: this.rot(Math.PI / 2) },
      dona: this.barbeiro,
      falas: ['Ficaste um brinco!', 'Esse corte ficou impecável!', 'Barba e cabelo no ponto!', 'Volta sempre à CÜT!'],
    });
  }

  interage(E) {
    const G = this.G, [x, z] = this.local(G.P);
    if (x > 6.2 && z < -1.1 && z > -7.2) {
      if (E) this.abreBarbearia('cabelo');
      return 'E: sentar na cadeira do barbeiro';
    }
    if (x > 5.0 && x < 8.0 && z <= -6.2) {
      if (E) this.abreBarbearia('cabelo');
      return 'E: cortar cabelo e barba na CÜT';
    }
    if (x > 1.7 && x < 3.4 && z < -4.8 && z > -6.8) {
      if (E) G.bubble('Primeiro senta-te na cadeira, depois lavamos o cabelo!', this.barbeiro);
      return 'E: lavatório';
    }
    if (E) this.abreBarbearia('cabelo');
    return 'E: cortar cabelo e barba';
  }
}
