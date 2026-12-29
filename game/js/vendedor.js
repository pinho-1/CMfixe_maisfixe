import { THREE, Geo, TAU, rgb, pick, dist } from './util.js';
import { Person, LOOK, braco } from './actors.js';
import { CORPO } from './corpo.js';
import { ITENS, PRECO, quantas, mete } from './inventario.js';
import { ARMAS } from './pistola.js';

// O senhor parado no largo da Rua Zeca Afonso. É uma personagem inventada, como todas as do jogo: não tem nome, placa nem marca no mapa, e só ao pé dele se percebe o que traz na bolsa.
const LOOKV = { tipo: 'largo', skin: 0xc78c64, hair: 0x9b968c, top: 0x24262a, leg: 0x24262a, shoe: 0x1b1c1e }, RISCA = rgb(0x8f2f2a), COURO = rgb(0x6a3f1f), COUROE = rgb(0x432610), LATAO = rgb(0xb8964a), SALS = rgb(0xa8452a), SALSE = rgb(0x7d2c1a), LENTE = rgb(0x0b0c0e), FIO = rgb(0xd8c9a0);
// mão esquerda à frente do peito, a mostrar um saquinho: [para o lado, altura, para a frente] a partir dos pés
const MAO = [.17, 1.2, .43], COTOVELO = [.8, -.6, -.3], ERVA = rgb(0x5d8a3a), ERVAE = rgb(0x3d6226), PLASTICO = rgb(0xc9d6d2), PERTO = 2.1, CARTA = ['erva', 'pastilhas', 'compensam', 'analgesicos', 'piti', 'glock', 'balas'];
const OLA = ['Psst. Ó amigo, chega cá.', 'Boas. Precisas de alguma coisa?', 'Então, tudo em ordem?', 'Anda cá, que eu não mordo. A salsicha é que é minha.'];
const VENDA = ['Tu não me viste.', 'Boa escolha, sim senhor.', 'Guarda isso, guarda isso.', 'Troco? Aqui não há troco.', 'Volta sempre, mas disfarça.'];
const RUA = ['Isto hoje está fraco.', 'Quem é que me comeu metade da salsicha?', 'Eu? Eu estou só a apanhar sol.', 'O café ali da esquina é bom.', 'Não olhes para a bolsa, olha para mim.'];

// distância do eixo à superfície da peça, de dentro para fora
function raio(g, o, d) {
  const p = g.attributes.position, I = g.index?.array, r = new THREE.Ray(new THREE.Vector3(...o), new THREE.Vector3(...d).normalize()), [a, b, c, h] = [0, 0, 0, 0].map(() => new THREE.Vector3()); let m = 0;
  for (let i = 0, n = I ? I.length : p.count; i < n; i += 3) { const [q, s, t] = [0, 1, 2].map(k => I ? I[i + k] : i + k); if (r.intersectTriangle(a.fromBufferAttribute(p, q), b.fromBufferAttribute(p, s), c.fromBufferAttribute(p, t), false, h)) m = Math.max(m, h.distanceTo(r.origin)); }
  return r.origin.addScaledVector(r.direction, m).toArray();
}
const M = () => new THREE.Matrix4(), pt = (m, v) => new THREE.Vector3(...v).applyMatrix4(m).toArray();

// fato de treino com uma risca larga, bolsa à cintura com a salsicha de fora e óculos escuros: tudo numa só malha, por cima do boneco
function acessorios(Q) {
  const g = new Geo(), faixa = (L, c) => { for (let i = 0; i < L.length - 1; i++) g.quad(L[i][0], L[i][1], L[i + 1][1], L[i + 1][0], c); }, U = [1, 1, 1];
  const risca = (geo, m, s, y0, y1, r) => { const L = []; for (let i = 0; i <= 14; i++) { const y = y0 + (y1 - y0) * i / 14, q = [-.2, .2].map(a => { const v = raio(geo, [0, y, 0], [s * Math.cos(a), 0, Math.sin(a) * s]); return pt(m, [v[0] * 1.07, v[1], v[2] * 1.07]); }); L.push(q); } faixa(L, r); };
  const peca = (par, x, y, z, rx, rz, len, r) => { const o = M().multiplyMatrices(par, M().makeTranslation(x, y, z)).multiply(M().makeRotationX(rx)); if (rz) o.multiply(M().makeRotationZ(rz)); return [o, M().multiplyMatrices(o, M().makeScale(r, len, r))]; };
  const A = M().makeTranslation(0, Q.perna, 0), u = .28 * Q.br, v = .235 * Q.br;
  if (!Q.O) for (const s of [-1, 1]) { // riscas das mangas (no corpo realista já vêm na roupa) e das pernas, com os ângulos de quem está parado (ver draw em actors.js)
    const [c, cg] = peca(A, s * Q.px, 0, 0, 0, s * (.06 * .4 + Q.ab), .43 * Q.q, Q.coxa); risca(CORPO.coxa, cg, s, -.1, -1, RISCA); const [, kg] = peca(c, 0, -.43 * Q.q, 0, 0, 0, .405 * Q.q, .068 * Q.lm); risca(CORPO.canela, kg, s, 0, -.93, RISCA);
    const [a, z, e, f] = s > 0 ? braco(A, [Q.ox, Q.oy, Q.oz], u, v + .085 * Q.mao, MAO, COTOVELO) : [.03, s * .15, -.2, 0];
    const [b, bg] = peca(A, s * Q.ox, Q.oy, Q.oz, a, z, u, .06 * Q.lm); risca(CORPO.manga, bg, s, .02, -1, RISCA); const [, pg] = peca(b, 0, -u, 0, e, f, v, .048 * Q.lm); risca(CORPO.punho, pg, s, 0, -.8, RISCA);
  }
  // cinto da bolsa à volta da barriga, um pouco descaído para o lado dela
  const T = Q.tronco, cx = a => .13 - .035 * Math.sin(a), volta = (a, dy, k) => { const p = raio(T, [0, cx(a) + dy, .01], [Math.sin(a), 0, Math.cos(a)]); return pt(A, [p[0] * k, p[1], .01 + (p[2] - .01) * k]); }, N = 26;
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; g.quad(volta(a, -.018, 1.03), volta(b, -.018, 1.03), volta(b, .018, 1.03), volta(a, .018, 1.03), COUROE); g.quad(volta(a, .018, 1.03), volta(b, .018, 1.03), volta(b, .018, .97), volta(a, .018, .97), COUROE); }
  // bolsa: corpo arredondado, pala, fecho e bolso da frente
  const a0 = -.5, base = volta(a0, 0, 1.0), h = a0 * .8, B = M().makeRotationY(h).setPosition(base[0], base[1] - .02, base[2] + .012), P = (x, y, z) => pt(B, [x, y, z]);
  const bloco = (w, h0, h1, z0, z1, c, r = .03, cima = 1) => { // caixa de cantos redondos, vista de frente
    const L = []; for (const [sx, sy, a] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let k = 0; k <= 3; k++) { const q = (a + k * 30) * Math.PI / 180; L.push([sx * (w / 2 - r) + Math.cos(q) * r, (sy > 0 ? h1 - r : h0 + r) + Math.sin(q) * r]); }
    const n = L.length, m = [(0), (h0 + h1) / 2], e = .82, f = L.map(([x, y]) => P(x * e, m[1] + (y - m[1]) * e, z1)), t = L.map(([x, y]) => P(x, y, z1 - (z1 - z0) * .35)), d = L.map(([x, y]) => P(x, y, z0)), o = P(0, m[1], z1 + .004); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(o, f[i], f[j], c); g.quad(f[i], t[i], t[j], f[j], c.map(q => q * .92)); g.quad(t[i], d[i], d[j], t[j], c.map(q => q * .8)); } };
  bloco(.25, -.085, .085, -.03, .075, COURO); bloco(.18, -.07, .025, .06, .098, COURO.map(q => q * 1.12), .022); const barra = (x, y, z, w, hh, d, c) => { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + p * w / 2, y + q * hh / 2]), F = v.map(q => P(q[0], q[1], z + d)), T0 = v.map(q => P(q[0], q[1], z)); g.quad(...F, c); for (let i = 0; i < 4; i++) g.quad(T0[i], T0[(i + 1) % 4], F[(i + 1) % 4], F[i], c.map(q => q * .85)); };
  barra(0, .045, .076, .2, .007, .004, LATAO); barra(.085, .03, .078, .008, .03, .006, LATAO); barra(0, -.003, .096, .13, .006, .004, LATAO);
  // a salsicha: sai do fecho e dobra-se para fora, com a ponta atada por um cordel
  { const c = new THREE.CatmullRomCurve3([[-.03, .02, .03], [-.036, .1, .036], [-.05, .165, .05], [-.085, .222, .062]].map(q => new THREE.Vector3(...q))), n = 12, m = 9, F = c.computeFrenetFrames(n, false), R = []; for (let j = 0; j <= n; j++) { const t = j / n, q = c.getPoint(t), r = .0235 * (t > .86 ? Math.sqrt(Math.max(.03, 1 - ((t - .86) / .15) ** 2)) : 1); R.push(Array.from({ length: m }, (_, i) => { const a = i / m * TAU, d = F.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[j], Math.sin(a)); return { p: P(...q.clone().addScaledVector(d, r).toArray()), n: d.transformDirection(B).toArray(), k: j % 3 === 1 ? SALSE : SALS }; })); }
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const [a, b, d, e] = [R[j][i], R[j][(i + 1) % m], R[j + 1][(i + 1) % m], R[j + 1][i]].map(q => g.vert(q.p, q.n, q.k)); g.idx(a, b, d); g.idx(a, d, e); } const f = c.getPoint(1), t = c.getTangent(1); for (const [k, w, col] of [[.004, .013, FIO], [.014, .008, SALSE], [.022, .013, SALSE]]) barra(f.x + t.x * k, f.y + t.y * k, f.z - w / 2, w, w * .7, w, col); }
  // saquinho de fecho pendurado nos dedos, com a erva no fundo
  { const [x, y, z] = [MAO[0] - .01, MAO[1] - .03, MAO[2] + .035], L = .052, q = (y0, y1, d0, d1, c, l0 = L, l1 = L) => { for (const s of [-1, 1]) { g.quad([x - l0, y0, z + s * d0], [x + l0, y0, z + s * d0], [x + l1, y1, z + s * d1], [x - l1, y1, z + s * d1], c); g.quad([x + s * l0, y0, z - d0], [x + s * l0, y0, z + d0], [x + s * l1, y1, z + d1], [x + s * l1, y1, z - d1], c.map(v => v * .85)); } };
    q(y - .15, y - .125, .012, .024, ERVAE, L * .92); q(y - .125, y - .085, .024, .02, ERVA); q(y - .085, y - .012, .017, .004, PLASTICO); q(y - .012, y, .005, .005, rgb(0xe4574a)); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .012 + (i % 3) * .004, c = [x + Math.cos(a) * .034, y - .1 + Math.sin(a * 1.7) * .022, z + (i % 2 ? 1 : -1) * .02]; for (const [p, k] of [[[r, 0, 0], [0, r, 0]], [[0, r, 0], [-r, 0, 0]], [[-r, 0, 0], [0, -r, 0]], [[0, -r, 0], [r, 0, 0]]]) g.tri([c[0], c[1], c[2] + (i % 2 ? r : -r)], [c[0] + p[0], c[1] + p[1], c[2]], [c[0] + k[0], c[1] + k[1], c[2]], i % 4 ? ERVA : ERVAE); } }
  // óculos escuros
  { const H = M().multiplyMatrices(A, M().makeTranslation(0, Q.py, Q.pz)), [ex, y, ez] = Q.olho, z0 = ez + .031, f = x => z0 - 6 * x * x, n = 16, aro = (x, y, z) => pt(H, [x, y, z]);
    for (const s of [-1, 1]) {
      const L = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a), x = s * (ex + .002) + Math.sign(c) * Math.abs(c) ** .7 * .028, yy = y - .003 + Math.sign(q) * Math.abs(q) ** .7 * (q > 0 ? .017 : .022); return [x, yy, f(x)]; }), o = aro(s * (ex + .002), y - .002, f(ex) + .004);
      for (let i = 0; i < n; i++) g.tri(o, aro(...L[i]), aro(...L[(i + 1) % n]), LENTE);
      const e = L.reduce((m, p) => s * p[0] > s * m[0] ? p : m), l = raio(Q.perto, [0, y, -.012], [s, 0, 0]), b = [l[0] * 1.03, y + .006, -.012], t = [l[0] * 1.04, y + .006, ez * .55], h = (p, k) => aro(p[0], p[1] + k, p[2]), P0 = [e[0], y + .008, e[2]];
      for (const [p, q] of [[P0, t], [t, b]]) g.quad(h(p, .004), h(p, -.004), h(q, -.004), h(q, .004), LENTE);
    }
    g.quad(aro(-.014, y + .012, f(0) + .002), aro(.014, y + .012, f(0) + .002), aro(.014, y + .005, f(0) + .002), aro(-.014, y + .005, f(0) + .002), LENTE); }
  return g.build();
}

export class Vendedor {
  constructor(G) {
    this.G = G; const { x, z } = G.w.zeca, p = this.p = G.npc.largo = new Person(x, z, LOOK(LOOKV), { scale: 1 }); p.h = -.6; p.fixed = true; G.w.addEdge(x - .03, z, x + .03, z, G.w.H(x, z) + 1.7, .3); this.ruaT = 12;
    const m = this.m = new THREE.Mesh(acessorios(G.crowd.T.largo), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.visible = false; m.frustumCulled = true; G.scene.add(m);
    G.crowd.real.espera.push(r => { const q = r.medidasDe(p); if (q) { m.geometry.dispose(); m.geometry = acessorios(q); } return !!q; });   // quando chega o corpo realista, a bolsa e os óculos ajustam-se a ele
  }
  passo(dt) {
    const G = this.G, P = G.P, p = this.p, d = dist(P, p); this.m.visible = d < 70 || !!G.dentro && dist(G.dentro, p) < 70; if (this.m.visible) { this.m.position.set(p.x, p.y, p.z); this.m.rotation.y = p.h; const s = Math.sin(p.h), c = Math.cos(p.h), [a, b, e] = MAO; p.agarra = { g: 1, w: 1, polo: COTOVELO, alvo: [p.x + a * c + e * s, p.y + b, p.z - a * s + e * c] }; }
    this.fuma(dt); if (this.meu && (!G.carta || d > PERTO + .7)) { if (G.carta === this.meu) G.sala.fechaCarta(); this.meu = null; } if (d > 9 || G.dentro) { this.viu = 0; return; }
    if (!this.viu && d < 5) { this.viu = 1; if (!(G.time - (this.olaT ?? -99) < 40)) { this.olaT = G.time; G.bubble(pick(OLA), p); } this.ruaT = 14; } else if (!G.carta && (this.ruaT -= dt) < 0) { this.ruaT = 15 + Math.random() * 12; G.bubble(pick(RUA), p); }
  }
  // o que aparece a quem está ao pé dele
  interage(E) { const G = this.G; if (dist(G.P, this.p) > PERTO || G.P.nada || G.P.pose === 'down') return ''; if (E) this.abre(); return 'E: comprar (comédia garantida)'; }
  abre(n = 0) {
    const G = this.G, S = G.sala, diz = () => G.bubble(pick(VENDA), this.p); G.P.h = Math.atan2(this.p.x - G.P.x, this.p.z - G.P.z);
    S.abreCarta('Ora vê lá isto', 'O que ele tem na bolsa', CARTA.map(id => ({ id, n: ITENS[id].nome, d: ITENS[id].nota, p: PRECO[id], pt: id === 'balas' ? '0,50 €' : id === 'glock' && quantas(G, id) ? 'Já tens' : null })), i => {
      const antes = G.money; if (i.id === 'balas') { S.quantos('balas', () => { const c = CARTA.indexOf('balas'); this.abre(c); if (G.money < antes) diz(); }); return; }
      if (i.id === 'glock') { this.glock(i.p); if (G.money < antes) { this.abre(CARTA.indexOf('glock')); diz(); } return; }
      G.leva(i.p, i.id, `${i.n} no inventário.`); if (G.money < antes) diz();
    }); this.meu = G.carta; if (n) S.marca(n);
  }
  glock(preco) {
    const G = this.G; if (quantas(G, 'glock')) { G.hud.toast('Já tens uma Glock 18.'); return; } if (!mete(G, 'glock', 1, 1)) { G.hud.toast('Não tens lugar no inventário.', 'bad'); return; } if (!G.paga(preco)) return;
    mete(G, 'glock', 1); G.pente[1] = ARMAS[1].pente; G.hud.toast('Glock 18 no inventário, com o carregador cheio.', 'good'); G.save();
  }
  // baforadas de quem acabou de fumar
  fuma(dt) {
    const G = this.G, P = G.P; if (!(P.fumoT > 0)) return; P.fumoT -= dt; if ((this.f = (this.f || 0) - dt) > 0 || P.fumoT > 5.4) return; this.f = P.fumoT % 1.8 < .5 ? .05 : .16; const s = Math.sin(P.h), c = Math.cos(P.h), a = () => (Math.random() - .5) * .16;
    G.smoke.emit({ x: P.x + s * .17, y: P.y + 1.52, z: P.z + c * .17, vx: s * .35 + a(), vy: .22 + a(), vz: c * .35 + a(), drag: 1.1, life: 1.9, s: .07, grow: .32, a: .3, r: .86, gg: .87, b: .85 });
  }
}
