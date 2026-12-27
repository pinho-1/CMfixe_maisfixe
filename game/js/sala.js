// Interior do Café Fidalgo: sala com balcão, porta dos arrumos, escadas e o armazém de cima, onde se vendem balas.
// Fica num canto vazio do mapa e entra-se com um escurecer rápido, como nos interiores do GTA. Lá dentro a vila não se desenha.
// Medidas em metros a contar da parede da rua: X para a direita de quem entra, Z negativo para dentro, Y a contar do chão da sala.
// Para o resto do jogo (guarda, trânsito, mapa, gravação) quem está lá dentro conta como estando à porta: ver focus() em game.js.
import { THREE, Geo, rgb, lerp, clamp, damp, wrap, pick, hash } from './util.js';
import { Fac } from './houses.js';
import { CASA_FIDALGO } from './fidalgo.js';
import { Person, LOOK } from './actors.js';
import { PISTOLA } from './pistola.js';
import { mete } from './inventario.js';

const OX = -1330, OZ = -1500, OY = 60, L = 10, PF = -7.2, SOBE0 = -8, SOBE1 = -12.4, ALTO = 3, FUNDO = -18.2, E0 = 8.2, E1 = 9.6, A0 = 2.4, A1 = 9.8, TETO = 2.95, TETO2 = 5.5;
const PORTAS = [1.7, 5.75], ARR = [8.4, 9.4], BAL = [1.9, 7, -4.7]; // portas da rua, porta dos arrumos, balcão
const chao = z => z > SOBE0 ? 0 : z < SOBE1 ? ALTO : ALTO * (SOBE0 - z) / (SOBE0 - SOBE1);
const MAD = rgb(0x6b4327), MADC = rgb(0x9a6a3c), CREME = rgb(0xefe6d2), PRETO = rgb(0x191a1c), FERRO = rgb(0x26282b), MARM = rgb(0xd9d5cc), VERM = rgb(0x8d2230), BCO = rgb(0xf2f0ea), REB = rgb(0xb9b0a0), CART = rgb(0xb08a58), JUTA = rgb(0xa58c62), VERDE = rgb(0x3f4a34), W1 = [1, 1, 1];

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
const BALAS = [{ n: '17 balas de pistola', p: 10, d: 'Um carregador', q: 17 }, { n: '50 balas de pistola', p: 25, d: 'Caixa inteira, sai mais em conta', q: 50 }];

export class Sala {
  constructor(G) {
    this.G = G; this.dentro = null; const w = this.w = G.w, casa = w.B[CASA_FIDALGO], F = casa.F[2];
    // sítio à frente de cada porta, do lado da rua
    this.fora = PORTAS.map(u => { const h = w.push(F.x(u, .95), F.z(u, .95), .34); return { x: h.px, z: h.pz, y: w.H(h.px, h.pz), h: Math.atan2(F.nx, F.nz), vx: 0, vz: 0, speed: 0 }; });
    const H = w.H; w.H = (x, z) => x < OX + 12 && z < OZ + 2 && x > OX - 2 && z > OZ - 20 ? OY + chao(z - OZ) : H(x, z);   // o chão lá de dentro
    this.constroi(); this.gente();
  }
  cabe(p) { return p.x < OX + 12 && p.z < OZ + 2 && p.x > OX - 2 && p.z > OZ - 20; }
  teto() { return OY + (this.G.P.z - OZ > PF ? TETO : TETO2); }

  // ---------- gente da casa
  gente() {
    const N = this.G.npc, cria = (k, x, z, h, look, o = {}) => { const p = N[k] = new Person(OX + x, OZ + z, LOOK(look), { scale: 1, ...o }); p.h = h; p.fixed = true; p.y = this.w.H(p.x, p.z); return p; };
    this.zulmira = cria('fid_balcao', 4.3, -6, 0, { tipo: 'mulher', skin: 0xd9a27c, hair: 0x3a2418, top: 0x7a1f2b, leg: 0x2b2d31, shoe: 0x1d1a18 });
    this.chico = cria('fid_balas', 4.55, -16.35, .6, { tipo: 'mecanico', skin: 0xb98360, hair: 0x1a1512, top: 0x2c3329, leg: 0x23262a, shoe: 0x17181a, hat: 0x1d1f20, boina: false });
    const c1 = cria('fid_c1', 9.15, -3.35, -Math.PI / 2, { tipo: 'velhote', skin: 0xc08e6c, hair: 0x8c8a86, top: 0xb9ae95, leg: 0x4b4238, shoe: 0x2a1f18, hat: 0x35322e, boina: true }); c1.setPose('bench'); c1.quieto = 1;
    const c2 = cria('fid_c2', 6.1, -4.1, Math.PI, { tipo: 'homem', skin: 0xd9a27c, hair: 0x46301f, top: 0x33475c, leg: 0x37383b, shoe: 0x2a1f18 }); c2.quieto = 1; this.cl = [c1, c2];
  }

  // ---------- construção
  constroi() {
    const { w } = this, g = new Geo({ uv: 2 }), gs = new Geo({ uv: 2 }), pb = w.pb, R = w.A.r, T = { at: () => g }, pw = { A: w.A, S: w.S, one: w.one, pb, GT: { at: () => gs }, H: w.H, T0: w.H };
    const b = (x0, x1, y0, y1, z0, z1, c) => g.box(OX + (x0 + x1) / 2, OY + y0, OZ + (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, pb, 0, 1, 1, true);
    const P = (x, y, z) => [OX + x, OY + y, OZ + z], fac = (x0, z0, x1, z1) => new Fac(pw, [OX + x0, OZ + z0], [OX + x1, OZ + z1]);
    const lisa = (f, u0, u1, y0, y1, c, d = 0) => f.plain(T, u0, u1, OY + y0, OY + y1, d, c), corta = (f, it, u0, u1, y0, y1, d = .02, c = W1) => f.cut(T, it, u0, u1, OY + y0, OY + y1, d, c), rep = (f, it, u0, u1, y0, y1, m, d = .02, c = W1) => { const n = Math.max(1, Math.round((u1 - u0) / m)); for (let i = 0; i < n; i++) corta(f, it, lerp(u0, u1, i / n), lerp(u0, u1, (i + 1) / n), y0, y1, d, c); };
    const torno = (x, y, z, prof, c, n = 10) => g.lathe(OX + x, OY + y, OZ + z, prof, n, c, pb), aresta = (x0, z0, x1, z1, top = 9, th = .06) => w.addEdge(OX + x0, OZ + z0, OX + x1, OZ + z1, OY + top, th);
    // chão de ladrilho com desenho, teto e vigas
    { const r = R.ladr, m = 1.25; for (let x = 0; x < L - .01; x += m) for (let z = 0; z > PF + .01; z -= m) { const X = Math.min(L, x + m), Z = Math.max(PF, z - m), U = lerp(r[0], r[2], (X - x) / m), V = lerp(r[1], r[3], (z - Z) / m); g.quad(P(x, 0, z), P(X, 0, z), P(X, 0, Z), P(x, 0, Z), rgb(0xd2c3a8), { uv: [r[0], r[1]] }, { uv: [U, r[1]] }, { uv: [U, V] }, { uv: [r[0], V] }, [0, 1, 0]); } }
    g.quad(P(0, TETO, 0), P(L, TETO, 0), P(L, TETO, PF), P(0, TETO, PF), rgb(0xf4efe3), pb, pb, pb, pb, [0, -1, 0]); for (let x = .9; x < L; x += 1.65) b(x - .08, x + .08, TETO - .17, TETO, PF, 0, MAD);
    // paredes da sala: rodapé de tijolo como cá fora, remate de madeira e cal por cima
    const RUA = fac(L, 0, 0, 0), ESQ = fac(0, 0, 0, PF), DIR = fac(L, PF, L, 0), FUN = fac(0, PF, L, PF);
    const parede = (f, u0, u1) => { lisa(f, u0, u1, 0, TETO, CREME); rep(f, 'tijV', u0, u1, 0, .44, .85, .012); rep(f, 'tijV', u0, u1, .44, .88, .85, .012); f.box(T, u0, u1, OY + .88, OY + .95, 0, .035, MAD, 'ftb'); };
    parede(ESQ, 0, ESQ.L); parede(DIR, 0, DIR.L); parede(FUN, 0, ARR[0]); parede(FUN, ARR[1], L); lisa(FUN, ARR[0], ARR[1], 2.15, TETO, CREME);
    // parede da rua com as duas portas; o vidro acende conforme a hora
    const luz = new Geo({ uv: 2 }); let u = 0; for (const [x, l] of [[PORTAS[1], 1.8], [PORTAS[0], 1.4]]) { const a = L - x - l / 2, c = a + l; parede(RUA, u, a); u = c; lisa(RUA, a, c, 2.42, TETO, CREME); for (const [p, q] of [[a - .1, a + .05], [c - .05, c + .1], [(a + c) / 2 - .06, (a + c) / 2 + .06]]) RUA.box(T, p, q, OY, OY + 2.5, 0, .08, PRETO, 'flr'); for (const [p, q] of [[0, .24], [2.02, 2.1], [2.36, 2.5]]) RUA.box(T, a - .1, c + .1, OY + p, OY + q, 0, .08, PRETO, 'ftb'); for (const s of [-1, 1]) RUA.box(T, (a + c) / 2 + s * .11 - .012, (a + c) / 2 + s * .11 + .012, OY + .95, OY + 1.35, .08, .13, rgb(0xb9bfc1), 'ftblr'); const v0 = [.55, .53, .5], v1 = [.98, .98, 1], X = (q, y) => [RUA.x(q, .01), OY + y, RUA.z(q, .01)], e = { uv: [0, 0] }; const i = [luz.vert(X(a, 0), [0, 0, -1], v0, e), luz.vert(X(c, 0), [0, 0, -1], v0, e), luz.vert(X(c, 2.45), [0, 0, -1], v1, e), luz.vert(X(a, 2.45), [0, 0, -1], v1, e)]; luz.idx(i[0], i[2], i[1]); luz.idx(i[0], i[3], i[2]); } parede(RUA, u, L);
    corta(RUA, 'horas', L - PORTAS[1] + .3, L - PORTAS[1] + .55, 1.35, 1.68, .03);
    // balcão: frente de ripas, tampo de mármore, vitrina dos bolos
    const [c0, c1, cz] = BAL, FB = fac(c0, cz, c1, cz); b(c0, c1, 0, 1.04, cz - .62, cz, MAD); for (let x = c0 + .12; x < c1 - .05; x += .24) b(x, x + .16, .14, .96, cz, cz + .025, MADC); b(c0 - .06, c1 + .06, 1.04, 1.1, cz - .68, cz + .1, MARM); b(c0, c1, .06, .12, cz + .1, cz + .13, rgb(0xb08a3c)); b(c0, c1, 0, .1, cz, cz + .02, PRETO);
    b(c1 - .07, c1, 0, 1.04, PF, cz - .6, MAD); b(c1 - .1, c1 + .03, 1.04, 1.1, PF, cz - .6, MARM); b(c0, c0 + .07, 0, 1.04, PF, cz - .6, MAD); b(c0 - .03, c0 + .1, 1.04, 1.1, PF, cz - .6, MARM);
    b(2.15, 3.75, 1.1, 1.14, cz - .58, cz - .1, PRETO); b(2.15, 3.75, 1.5, 1.54, cz - .58, cz - .1, PRETO); corta(FB, 'bolos', .25, 1.85, 1.14, 1.5, -.1); for (const x of [2.15, 3.72]) b(x, x + .03, 1.14, 1.5, cz - .58, cz - .1, PRETO);
    { const x = 5.1; torno(x, 1.1, cz - .28, [[.08, 0], [.05, .04], [.04, .36], [0, .4]], rgb(0xd8c06a)); b(x - .03, x + .03, 1.36, 1.5, cz - .22, cz - .08, VERM); b(6.25, 6.62, 1.1, 1.34, cz - .55, cz - .2, PRETO); b(6.28, 6.59, 1.34, 1.52, cz - .52, cz - .46, FERRO); for (const [q, c] of [[4.15, BCO], [4.35, BCO], [5.75, rgb(0xe0b040)]]) torno(q, 1.1, cz - .1, c === BCO ? [[.06, 0], [.065, .012], [.035, .016], [.04, .06], [0, .055]] : [[.032, 0], [.038, .13], [0, .12]], c, 8); b(4.6, 4.72, 1.1, 1.2, cz - .16, cz - .06, VERM); }
    // atrás do balcão: bancada, máquina do café, garrafas, ementa e televisão
    b(c0 + .1, c1 - .1, 0, .92, PF, PF + .5, rgb(0x4a3324)); b(c0 + .1, c1 - .1, .92, .97, PF, PF + .54, MARM); rep(FUN, 'azii', c0 + .1, c1 - .1, .97, 1.36, .4, .015); rep(FUN, 'prat', 2.1, 5.1, 1.45, 2.35, 1.5, .2); b(2.05, 5.15, 1.4, 1.45, PF, PF + .24, MAD); b(2.05, 5.15, 2.35, 2.4, PF, PF + .24, MAD);
    b(5.35, 6.35, .97, 1.5, PF + .06, PF + .48, rgb(0xa7adaf)); corta(FUN, 'maqc', 5.35, 6.35, .97, 1.5, .485); corta(FUN, 'ementa', 5.3, 5.85, 1.66, 2.42, .03); corta(FUN, 'ementa', 6, 6.55, 1.66, 2.42, .03);
    DIR.box(T, 1.5, 2.7, OY + 1.82, OY + 2.52, .04, .1, FERRO, 'ftblr'); corta(DIR, 'tvf', 1.53, 2.67, 1.85, 2.49, .105);
    b(.12, .84, 0, 1.95, PF, PF + .62, rgb(0xa51e26)); corta(FUN, 'frigo', .13, .83, .02, 1.94, .625); b(.95, 1.8, 0, 2.08, PF, PF + .03, rgb(0x33433a)); corta(FUN, 'door1', 1, 1.75, .02, 2.04, .035, rgb(0x6a4a30)); FUN.sign('h_wc', 1.22, 1.53, OY + 1.55, OY + 1.73, .05, [1, 1, 1, .9]);
    for (const [f, a, y, l] of [[ESQ, 1.1, 1.45, .85], [ESQ, 2.6, 1.5, .7], [DIR, 3.6, 1.4, .95], [DIR, 5.6, 1.5, .7]]) corta(f, 'quadr', a, a + l, y, y + l * .7, .025); corta(ESQ, 'gelad', 4, 4.5, 1.2, 1.92, .025); FUN.box(T, 7.5, 7.98, OY + 1.3, OY + 1.95, 0, .03, MAD, 'ftblr'); corta(FUN, 'cartaz', 7.53, 7.95, 1.33, 1.92, .035);
    // porta dos arrumos (folha à parte, que abre) e aro
    for (const [p, q] of [[ARR[0] - .09, ARR[0]], [ARR[1], ARR[1] + .09]]) b(p, q, 0, 2.2, PF - .1, PF + .03, MAD); b(ARR[0] - .09, ARR[1] + .09, 2.1, 2.2, PF - .1, PF + .03, MAD);
    { const d = new Geo({ uv: 2 }), r = R.door1, c = rgb(0x5a3c28), Q = (x, y, z) => [x, y, z], uv = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map(uv => ({ uv })); for (const [z, n] of [[.022, 1], [-.022, -1]]) d.quad(Q(0, .02, z), Q(1, .02, z), Q(1, 2.1, z), Q(0, 2.1, z), c, ...uv, [0, 0, n]); d.box(.98, .02, 0, .04, 2.08, .044, c, pb); d.box(.5, 2.08, 0, 1, .02, .044, c, pb); for (const z of [.05, -.05]) d.box(.9, 1, z, .1, .025, .025, rgb(0xb9a15a), pb); const s = new Geo({ uv: 2 }), q = w.S.r.h_arr; s.face(.28, .026, .72, .026, 1.5, 1.61, 0, 1, q, W1); this.porta = new THREE.Group(); this.porta.position.set(OX + ARR[0], OY, OZ + PF); for (const [ge, m] of [[d, w.mat.dentro], [s, w.mat.sign]]) { const k = new THREE.Mesh(ge.build(), m); k.receiveShadow = true; this.porta.add(k); } this.pa = 0; this.pq = 0; }
    // mesas, cadeiras e bancos do balcão
    this.lugares = []; const cadeira = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h), q = (a, d, y0, y1, l, e, k) => g.box(OX + x + a * c + d * s, OY + y0, OZ + z - a * s + d * c, l, y1 - y0, e, k, pb, h); q(0, 0, .43, .47, .42, .42, MADC); q(0, -.19, .47, .92, .4, .035, MAD); for (const a of [-.17, .17]) for (const d of [-.17, .17]) q(a, d, 0, .43, .04, .04, MAD); };
    for (const [x, z, ch] of [[3.55, -1.6, [-1, 1]], [8.35, -1.55, [-1, 1]], [8.35, -3.35, [-1, 1]], [.85, -3.1, [1]]]) { torno(x, 0, z, [[.24, 0], [.22, .03], [.035, .05], [.035, .72]], FERRO); torno(x, .72, z, [[.4, 0], [.41, .02], [.4, .035], [0, .035]], MARM, 16); aresta(x - .05, z, x + .05, z, .9, .33); if (hash(x, z) < .8) { torno(x + .12, .755, z - .08, [[.055, 0], [.06, .012], [.032, .015], [.036, .055], [0, .05]], BCO, 8); b(x - .17, x - .07, .755, .86, z + .06, z + .12, VERM); } for (const s of ch) { const X = x + s * .8, h = s > 0 ? -Math.PI / 2 : Math.PI / 2; cadeira(X, z, h); this.lugares.push({ x: OX + X, z: OZ + z, h, p: s > 0 && z < -3 && x > 5 ? 1 : null }); } }
    for (const x of [4.4, 5.25, 6.1]) { torno(x, 0, cz + .55, [[.19, 0], [.19, .02], [.025, .04], [.025, .7], [.17, .71], [.17, .78], [0, .79]], x === 5.25 ? VERM : PRETO, 12); if (x !== 6.1) aresta(x - .03, cz + .55, x + .03, cz + .55, .8, .15); }
    // candeeiros
    this.lamp = []; const lampada = new Geo({ uv: 2 }), pend = (x, y, z, h, c = PRETO) => { torno(x, y, z, [[.19, 0], [.17, .05], [.05, .19], [.012, .22], [.012, h]], c, 14); lampada.lathe(OX + x, OY + y - .02, OZ + z, [[0, 0], [.075, .03], [.06, .1]], 8, [1, .93, .74], { uv: [0, 0] }); this.lamp.push([OX + x, OY + y, OZ + z]); };
    for (const x of [2.9, 4.5, 6.1]) pend(x, 1.98, cz + .1, .95); for (const [x, z] of [[3.55, -1.6], [8.35, -1.55], [8.35, -3.35]]) pend(x, 2.02, z, .92, VERM);

    // ---------- escadas
    const DEG = 16, h = ALTO / DEG, p = (SOBE0 - SOBE1) / DEG, D = rgb(0x7d7468); b(E0, E1, -.04, 0, SOBE0, PF, rgb(0x8a8378)); for (let i = 0; i < DEG; i++) { const z = SOBE0 - i * p; b(E0, E1, Math.max(0, i * h - .3), (i + 1) * h, z - p, z, i % 2 ? D : rgb(0x857c70)); b(E0, E1, (i + 1) * h - .03, (i + 1) * h + .004, z - .02, z + .02, MAD); }
    const EE = fac(E0, PF, E0, SOBE1), ED = fac(E1, SOBE1, E1, PF), EF = fac(E1, PF - .07, E0, PF - .07); for (const f of [EE, ED]) lisa(f, 0, f.L, -.1, TETO2, REB); lisa(EF, 0, E1 - ARR[1], 0, TETO2, REB); lisa(EF, E1 - ARR[0], E1 - E0, 0, TETO2, REB); lisa(EF, E1 - ARR[1], E1 - ARR[0], 2.1, TETO2, REB); g.quad(P(E0, TETO2, PF), P(E1, TETO2, PF), P(E1, TETO2, SOBE1), P(E0, TETO2, SOBE1), rgb(0xa39a8c), pb, pb, pb, pb, [0, -1, 0]);
    for (let i = 0; i < 12; i++) { const a = lerp(SOBE0, SOBE1, i / 12), c = lerp(SOBE0, SOBE1, (i + 1) / 12); for (const o of [0, .035]) g.quad(P(E1 - .06, chao(a) + .92 + o, a), P(E1 - .06, chao(c) + .92 + o, c), P(E1 - .11, chao(c) + .92 + o, c), P(E1 - .11, chao(a) + .92 + o, a), MAD, pb, pb, pb, pb, [0, 1, 0]); g.quad(P(E1 - .11, chao(a) + .92, a), P(E1 - .11, chao(c) + .92, c), P(E1 - .11, chao(c) + .955, c), P(E1 - .11, chao(a) + .955, a), MAD, pb, pb, pb, pb, [-1, 0, 0]); } pend(8.9, 4.5, -10.2, 1);

    // ---------- armazém de cima
    const n = 22; for (let i = 0; i < n; i++) { const x = lerp(A0, A1, i / n), X = lerp(A0, A1, (i + 1) / n), k = .82 + hash(i, 4) * .3; g.quad(P(x, ALTO, SOBE1), P(X, ALTO, SOBE1), P(X, ALTO, FUNDO), P(x, ALTO, FUNDO), MADC.map(v => v * k * .8), pb, pb, pb, pb, [0, 1, 0]); b(X - .006, X + .006, ALTO, ALTO + .002, FUNDO, SOBE1, PRETO); }
    const AE = fac(A0, SOBE1, A0, FUNDO), AD = fac(A1, FUNDO, A1, SOBE1), AF = fac(A0, FUNDO, A1, FUNDO), AR = fac(A1, SOBE1, A0, SOBE1); for (const f of [AE, AD, AF]) lisa(f, 0, f.L, ALTO, TETO2, REB); lisa(AR, 0, A1 - E1, ALTO, TETO2, REB); lisa(AR, A1 - E0, A1 - A0, ALTO, TETO2, REB); g.quad(P(A0, TETO2, SOBE1), P(A1, TETO2, SOBE1), P(A1, TETO2, FUNDO), P(A0, TETO2, FUNDO), rgb(0x8f8678), pb, pb, pb, pb, [0, -1, 0]); for (let z = SOBE1 - .9; z > FUNDO; z -= 1.4) b(A0, A1, TETO2 - .2, TETO2, z - .09, z + .09, MAD);
    for (const f of [AE, AF, AD]) f.box(T, 0, f.L, OY + ALTO, OY + ALTO + .12, 0, .025, MAD, 'ftb');
    // mesa do Chico, com a mercadoria
    const mx = 5.15, mz = -15.35; this.mesa = { x: OX + mx, z: OZ + mz }; b(mx - .95, mx + .95, ALTO + .74, ALTO + .8, mz - .4, mz + .4, MADC); for (const x of [-.86, .78]) for (const z of [-.32, .24]) b(mx + x, mx + x + .08, ALTO, ALTO + .74, mz + z, mz + z + .08, MAD); b(mx - .7, mx + .75, ALTO + .8, ALTO + .806, mz - .3, mz + .3, rgb(0x39423a));
    const caixa = (x, y, z, s = 1, c = VERDE) => { b(x - .12 * s, x + .12 * s, y, y + .1 * s, z - .08 * s, z + .08 * s, c); b(x - .121 * s, x + .121 * s, y + .03 * s, y + .055 * s, z - .081 * s, z + .081 * s, rgb(0xc9b04a)); }; for (const [x, y, z] of [[-.5, 0, -.1], [-.5, .1, -.1], [-.5, 0, .1], [-.22, 0, -.12], [.55, 0, .12], [.55, .1, .12]]) caixa(mx + x, ALTO + .806 + y, mz + z); for (let i = 0; i < 9; i++) { const x = mx - .16 + (i % 5) * .035, z = mz + .12 + (i / 5 | 0) * .04; torno(x, ALTO + .806, z, [[.009, 0], [.009, .028], [.005, .04], [0, .044]], rgb(0xc9973a), 6); }
    // estantes, caixotes, sacas de café e o cofre
    for (const [f, a, k] of [[AE, .5, 0], [AE, 2.7, 1], [AF, 4.6, 2]]) { for (const y of [.05, .7, 1.35, 2]) f.box(T, a, a + 1.9, OY + ALTO + y, OY + ALTO + y + .04, .02, .5, MADC, 'ftblr'); for (const q of [a, a + 1.85]) f.box(T, q, q + .05, OY + ALTO, OY + ALTO + 2.1, .02, .5, MAD, 'ftblr'); for (const y of [.09, .74, 1.39]) for (let i = 0; i < 4; i++) { const r = hash(i + k * 5, y * 9), q = a + .1 + i * .44, l = .26 + r * .13, e = .2 + hash(y, i + k) * .3; if (r < .15) continue; f.box(T, q, q + l, OY + ALTO + y, OY + ALTO + y + e, .08, .42, r < .45 ? CART : r < .7 ? VERDE : r < .85 ? rgb(0x7a2a2a) : rgb(0x5f6a72), 'ftlr'); } aresta(...(f === AE ? [A0 + .25, SOBE1 - a, A0 + .25, SOBE1 - a - 1.9] : [A0 + a, FUNDO + .25, A0 + a + 1.9, FUNDO + .25]), 9, .25); }
    for (const [x, z, s, c] of [[9.1, -17.5, .9, CART], [8.3, -17.65, .7, MADC], [9.15, -17.45, .6, MADC], [9.2, -16.5, .75, MADC]]) { const y = x === 9.15 ? ALTO + .81 : ALTO; b(x - s / 2, x + s / 2, y, y + s * .9, z - s / 2, z + s / 2, c); for (const q of [.12, .72]) b(x - s / 2 - .01, x + s / 2 + .01, y + s * q, y + s * q + .06, z - s / 2 - .01, z + s / 2 + .01, MAD); if (y === ALTO) aresta(x - s * .2, z, x + s * .2, z, 9, s * .5); }
    for (const [x, z, y] of [[9.2, -13.6, 0], [9.15, -14.25, 0], [9.2, -13.9, .34]]) torno(x, ALTO + y, z, [[.26, 0], [.33, .1], [.32, .28], [.2, .38], [.1, .42], [.13, .48], [0, .46]], JUTA, 9); aresta(9.2, -13.6, 9.2, -14.25, 9, .3);
    AF.box(T, 7, 7.75, OY + ALTO, OY + ALTO + .95, 0, .6, rgb(0x3b4246), 'ftlr'); { const x = AF.x(7.55, .6), z = AF.z(7.55, .6); g.box(x, OY + ALTO + .5, z + .02, .12, .12, .04, rgb(0xb9bfc1), pb); } aresta(A0 + 7, FUNDO + .3, A0 + 7.75, FUNDO + .3, 9, .3); b(3.4, 7, ALTO + .003, ALTO + .012, -16.9, -14.1, rgb(0x5e2226)); b(3.55, 6.85, ALTO + .012, ALTO + .016, -16.75, -14.25, rgb(0x7a3034)); pend(mx, ALTO + 1.75, mz, .72); corta(AD, 'mapa', 2.4, 3.3, ALTO + .95, ALTO + 2.1, .02, [.8, .78, .72]);

    // malhas; as peças de metal usam o mesmo modelo de pistola do jogo
    const S = this.g = new THREE.Group(); S.visible = false; for (const [ge, m] of [[g, w.mat.dentro], [gs, w.mat.sign], [luz, this.mLuz = new THREE.MeshBasicMaterial({ vertexColors: true })], [lampada, new THREE.MeshBasicMaterial({ vertexColors: true })]]) { if (ge.empty) continue; const k = new THREE.Mesh(ge.build(), m); k.receiveShadow = ge === g; S.add(k); }
    for (const [x, z, a] of [[.12, -.12, 1.9], [.3, .1, 1.3]]) { const k = new THREE.Mesh(PISTOLA, w.lam); k.position.set(OX + mx + x, OY + ALTO + .825, OZ + mz + z); k.rotation.set(0, a, Math.PI / 2, 'YXZ'); S.add(k); } S.add(this.porta); this.G.scene.add(S);

    // ---------- paredes que travam
    aresta(0, 0, L, 0); aresta(0, 0, 0, PF); aresta(L, 0, L, PF); aresta(0, PF, ARR[0], PF); aresta(ARR[1], PF, L, PF); aresta(E0, PF, E0, SOBE1); aresta(E1, PF, E1, SOBE1); aresta(A0, SOBE1, E0, SOBE1); aresta(E1, SOBE1, A1, SOBE1); aresta(A0, SOBE1, A0, FUNDO); aresta(A1, SOBE1, A1, FUNDO); aresta(A0, FUNDO, A1, FUNDO);
    aresta(c0, cz, c1, cz, 1.05); aresta(c0, cz, c0, PF, 1.05); aresta(c1, cz, c1, PF, 1.05); aresta(.12, PF + .6, .84, PF + .6, 9); aresta(mx - .75, mz, mx + .75, mz, ALTO + .75, .36); this.trinco = aresta(ARR[0], PF, ARR[1], PF); this.tr = this.trinco.top;
  }

  // ---------- entrar e sair
  entra(i) { const G = this.G; if (this.tr2) return; if (G.stars) { G.hud.toast('Com a Guarda atrás de ti, ninguém te abre a porta.', 'bad'); return; } this.muda(() => { this.dentro = this.fora[i]; G.P.x = OX + PORTAS[i]; G.P.z = OZ - 1.55; G.P.h = G.camYaw = Math.PI; this.g.visible = true; G.w.group.visible = false; this.zulT = .7; }); }
  sai(i) { this.muda(() => { const f = this.fora[i]; this.limpa(); Object.assign(this.G.P, { x: f.x, z: f.z, h: f.h }); this.G.camYaw = f.h; }); }
  limpa() { if (!this.dentro) return; const G = this.G; this.dentro = null; this.fechaCarta(); this.g.visible = false; G.w.group.visible = true; G.cullT = 0; this.pa = this.pq = 0; this.trinco.top = this.tr; G.P.recarga = 0; if (G.sitQ) { G.sitQ.p = null; G.sitQ = null; } }
  muda(f) { this.tr2 = { t: 0, f }; this.G.snd.sfx('door'); }
  passo(dt) {
    const G = this.G, P = G.P, T = this.tr2; if (T) { T.t += dt; if (T.f && T.t > .22) { T.f(); T.f = null; P.vx = P.vz = P.anim = P.rola = 0; P.air = P.prep = P.cai = 0; if (P.pose) P.setPose(null); P.y = G.w.H(P.x, P.z); G.cy = G.cL = G.cD = G.cF = G.cH = undefined; G.cO = null; G.camPitch = .16; G.save(); } G.$fade.style.opacity = T.t < .22 ? T.t / .22 : Math.max(0, 1 - (T.t - .3) / .25); if (T.t > .56) { this.tr2 = null; G.$fade.style.opacity = 0; } }
    if (!this.dentro) return; if (this.zulT > 0 && (this.zulT -= dt) <= 0) G.bubble(`${G.ola()}! O que vai ser?`, this.zulmira);
    const px = P.x - OX, pz = P.z - OZ; if (this.pq && Math.hypot(px - 8.9, pz - PF) > 3.2) { this.pq = 0; G.snd.sfx('door'); } this.pa = damp(this.pa, this.pq, 7, dt); this.porta.rotation.y = this.pa * 1.62; this.trinco.top = this.pa > .6 ? -Infinity : this.tr;
    if ((this.cT = (this.cT ?? 9) - dt) < 0) { this.cT = 16 + Math.random() * 14; if (pz > PF && !G.carta) G.bubble(pick(['Hoje o café está bom.', 'Ó Zulmira, muda lá o canal.', 'Isto é que vai um frio.', 'O Campomaiorense joga em casa?', 'Mais uma e vou à vida.']), pick(this.cl)); }
  }
  // o que se pode fazer onde se está: devolve o texto a mostrar
  interage(E) {
    const G = this.G, P = G.P, x = P.x - OX, z = P.z - OZ; if (P.pose === 'bench') return 'Anda para te levantares';
    if (z > -1.15) for (const [i, p] of PORTAS.entries()) if (Math.abs(x - p) < .95) { if (E) this.sai(i); return 'E: sair para a rua'; }
    if (z > BAL[2] - .1 && z < BAL[2] + 1.25 && x > BAL[0] - .3 && x < BAL[1] + .3) { if (E) this.pede(); return 'E: pedir ao balcão'; }
    if (x > ARR[0] - .4 && x < ARR[1] + .4 && Math.abs(z - PF) < 1.3) { if (E) { this.pq = this.pq ? 0 : 1; G.snd.sfx('door'); if (this.pq && !this.avisou && z > PF) { this.avisou = 1; G.bubble('Lá em cima é com o Chico. Eu cá não sei de nada.', this.zulmira); } } return this.pq ? 'E: fechar a porta' : 'E: abrir a porta dos arrumos'; }
    if (z < SOBE1 && Math.hypot(P.x - this.mesa.x, (P.z - this.mesa.z) * 1.2) < 1.75) { if (E) this.compra(); return 'E: falar com o Chico'; }
    if (x < 2 && z < -5.7) { if (E) G.bubble('Está ocupado!', this.cl[1]); return 'E: casa de banho'; }
    const q = this.lugares.find(q => !q.p && Math.hypot(q.x - P.x, q.z - P.z) < .95); if (q) { if (E) { P.x = q.x; P.z = q.z; P.h = q.h; P.vx = P.vz = 0; P.setPose('bench'); q.p = P; G.sitQ = q; } return 'E: sentar'; }
    return '';
  }

  // ---------- balcão e Chico
  pede() {
    const G = this.G, P = G.P; P.h = Math.PI; this.abreCarta('Café Fidalgo', 'Ao balcão', CARTA, i => {
      if (i.leva) { G.leva(i.p, i.leva, `${i.n} no inventário.`); return; } if (P.comeT > 0) return; if (G.fome > 94 && G.sede > 94 && P.hp > 95) { G.hud.toast('Estás cheio. Volta mais logo.'); return; } if (!G.paga(i.p)) return;
      G.fome = Math.min(100, G.fome + i.f); G.sede = Math.min(100, G.sede + i.s); P.hp = Math.min(100, P.hp + 15 + i.f * .4); P.comeT = 1.15; P.comeV = 1; G.bubble(pick(['Aqui tem!', 'É para já.', 'Bom proveito!']), this.zulmira); G.save();
      if (!this.dica) { this.dica = 1; setTimeout(() => this.dentro && G.bubble('Se precisares de mais alguma coisa... a porta dos arrumos está encostada.', this.zulmira), 3500); }
    });
  }
  compra() {
    const G = this.G; G.P.h = Math.atan2(this.chico.x - G.P.x, this.chico.z - G.P.z); if (!this.viu) { this.viu = 1; G.bubble('Quem te mandou cá? Bom, dinheiro é dinheiro.', this.chico); } else G.bubble(pick(['Outra vez tu?', 'Fala baixo.', 'O que precisas?']), this.chico);
    this.abreCarta('Chico', 'Não me viste aqui', BALAS, i => { if (!mete(G, 'balas', i.q, 1)) { G.hud.toast('Não te cabem mais balas.', 'bad'); return; } if (!G.paga(i.p)) return; mete(G, 'balas', i.q); G.hud.toast(`${i.q} balas no inventário.`, 'good'); G.save(); });
  }
  abreCarta(t, s, L, f) {
    const G = this.G, e = document.getElementById('carta'), ul = document.getElementById('cartal'); document.getElementById('cartat').textContent = t; ul.textContent = ''; G.carta = { L, f, i: 0, s }; document.body.classList.add('compra'); G.P.vx = G.P.vz = 0;
    L.forEach((q, i) => { const b = document.createElement('button'), m = (n, x) => { const o = document.createElement(n); o.textContent = x; b.append(o); }; m('i', i + 1); m('span', q.n); m('small', q.d); m('b', q.p + ' €'); b.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); this.marca(i); this.escolhe(); }); ul.append(b); }); this.marca(0); e.hidden = false; G.snd.sfx('blip');
  }
  marca(i) { const c = this.G.carta; if (!c) return; c.i = (i + c.L.length) % c.L.length; document.getElementById('cartas').textContent = `${c.s}. Tens ${this.G.money} €`; [...document.getElementById('cartal').children].forEach((b, k) => b.classList.toggle('on', k === c.i)); }
  escolhe() { const c = this.G.carta; if (c) { c.f(c.L[c.i]); this.marca(c.i); } }
  fechaCarta() { if (!this.G.carta) return; this.G.carta = null; document.getElementById('carta').hidden = true; document.body.classList.remove('compra'); }
  tecla(k) {
    const c = this.G.carta; if (k === 'Escape' || k === 'KeyF' || k === 'KeyQ' || k === 'Backspace') this.fechaCarta(); else if (/^(Digit|Numpad)[1-9]$/.test(k)) { const i = k.at(-1) - 1; if (i < c.L.length) { this.marca(i); this.escolhe(); } } else if (k === 'ArrowDown' || k === 'KeyS') this.marca(c.i + 1); else if (k === 'ArrowUp' || k === 'KeyW') this.marca(c.i - 1); else if (k === 'Enter' || k === 'KeyE' || k === 'Space') this.escolhe();
  }

  // ---------- luz e câmara
  luz(G) { if (!this.dentro) return; const c = G.P.z - OZ < PF ? clamp((PF - (G.P.z - OZ)) / 5, 0, 1) : 0, P = G.P, d = 1 - (this.noite = Math.min(1, G.nite ?? 0)); G.sun.target.position.set(P.x, P.y, P.z); G.sun.position.set(P.x + 20, P.y + 90, P.z + 34); G.sun.color.setRGB(1, .9, .74); G.sun.intensity = lerp(1.5, 1.05, c); G.hemi.color.setRGB(1, .95, .86); G.hemi.groundColor.setRGB(.62, .5, .38); G.hemi.intensity = lerp(1.75, 1.15, c); this.mLuz.color.setRGB(lerp(.07, 1, d), lerp(.09, 1, d), lerp(.15, 1, d)); }
  brilho(g) { if (this.dentro) for (const l of this.lamp) g.dot(l[0], l[1] - .03, l[2], .85, 1, .78, .45, .5); }
}
