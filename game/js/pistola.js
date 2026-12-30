import { quantas, gasta } from './inventario.js';
import { tiroNoCarro, parteVidro } from './vehicles.js';
import { fura, estoira } from './pneus.js';
import { sm } from './movimento.js';
import { vulto } from './escala.js';
import { armadoNoCarro, posArma, furaVidro, coneNoCarro, gastaCarro } from './janela.js';
import { THREE, clamp, lerp, damp, rnd, pick, dist } from './util.js';

// As armas: modelos, tiros e zonas do corpo.
// Quantos tiros deitam alguém abaixo, por zona. As zonas somam-se: um no corpo e dois nas pernas também chega.
export const TIROS = { cabeca: 1, corpo: 2, pernas: 3 };
// Uma linha por arma, pelo número que têm em ITENS (0 mãos, 1 Glock 18, 2 espingarda de calibre 12, 3 carabina .308). alcance: até onde acerta, em metros. pente: balas que cabem na arma. municao: o objeto do inventário que gasta ao recarregar. recarga: segundos.
// dano: que parte da vida tira em cada zona (1 mata). carro: o que tira à chapa. auto: a segurar, dispara em rajada ao fim de 'espera' segundos.
// chumbos e leque: quantos bagos saem e a abertura deles; perde: [a partir de quantos metros enfraquecem, onde chegam ao mínimo, mínimo]. umaUma: mete-se um cartucho de cada vez, e disparar interrompe.
// peito: dano se o tiro for ao meio do tronco (nos ombros e nos braços conta o de 'dano'). zoom: abertura da imagem a mirar, em graus (as outras ficam nos 62); luneta: a mesma coisa com a luneta montada, que se compra à parte (G.luneta). cicla: entre dois tiros mexe-se na bomba ou no ferrolho; sons e sai: em que altura desse gesto se ouve e salta o invólucro. D: a que distância fica a câmara a mirar. boca: do punho à ponta do cano
export const ARMAS = {
  0: { alcance: 1.9 },
  1: { alcance: 28, pente: 17, municao: 'balas', recarga: 1.5, auto: false, cadencia: .13, espera: .24, coice: .012, dano: { cabeca: 1, corpo: 1 / 2, pernas: 1 / 3 }, carro: 9, D: 1.9, boca: .62, som: 'tiro' },
  2: { alcance: 22, pente: 5, municao: 'cartuchos', recarga: .62, umaUma: 1, cadencia: .85, sai: .46, sons: [[.28, 'bomba']], coice: .05, chumbos: 9, leque: .05, perde: [3.5, 16, .2], dano: { cabeca: .34, corpo: .2, pernas: .15 }, carro: 4, D: 2.4, boca: 1.05, som: 'tiro12', cicla: 1 },
  3: { alcance: 130, pente: 4, municao: 'balas308', recarga: 4.2, cadencia: 2.15, sai: .45, sons: [[.25, 'ferroAbre'], [.55, 'ferroFecha']], coice: .04, dano: { cabeca: 1, corpo: 1 / 2, pernas: 1 / 2 }, peito: 1, zoom: 36, luneta: 10, carro: 26, D: 1.75, boca: 1.15, som: 'tiro308', cicla: 1, precisao: { mirarAndar: .034, parado: .036, andar: .055, correr: .11 }, precLuneta: .015 },
};
export const armada = G => !!ARMAS[G.weapon].pente;
const comPente = Object.keys(ARMAS).filter(k => ARMAS[k].pente);
// balas no carregador de cada arma: vazias até se comprarem, ou o que estava gravado
export const balas = L => Object.fromEntries(comPente.map(k => [k, Number.isInteger(L?.[k]) ? clamp(L[k], 0, ARMAS[k].pente) : 0]));
// Precisão: metade da abertura do cone de tiro, em radianos. A mira do ecrã desenha exatamente este cone.
export const PRECISAO = { mirar: 0, mirarAndar: .012, parado: .02, andar: .04, correr: .1, ar: .06, tiro: .012 };


// carregador, para a mão esquerda ao recarregar
export const PENTE = (() => { const P = [], N = [], C = []; for (const [w, h, d, y, c] of [[.022, .1, .04, 0, [.014, .014, .016]], [.012, .012, .03, .055, [.72, .42, .09]]]) { const q = new THREE.BoxGeometry(w, h, d).translate(0, y, 0).toNonIndexed().attributes; P.push(...q.position.array); N.push(...q.normal.array); for (let i = 0; i < q.position.count; i++) C.push(...c); } const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return g; })();

// ---------- modelo: cano para +z, punho para baixo, origem no meio do punho
export const PISTOLA = (() => {
  const ACO = [.016, .017, .019], POLIMERO = [.009, .009, .01], P = [], N = [], C = [], junta = (pts, larg, cor, furo, z = 0) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); if (furo) s.holes.push(new THREE.Path(furo.map(p => new THREE.Vector2(...p)))); const b = .0035, g = new THREE.ExtrudeGeometry(s, { depth: larg - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, z - (larg - 2 * b) / 2).rotateY(-Math.PI / 2), q = g.index ? g.toNonIndexed() : g;
    P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) C.push(...cor);
  };
  junta([[-.052, .043], [.15, .043], [.158, .051], [.158, .078], [.15, .084], [-.046, .084], [-.052, .078]], .031, ACO); // corrediça de aço preto
  junta([[-.05, .028], [-.058, .041], [.146, .041], [.146, .022], [.082, .018], [.074, -.024], [.062, -.031], [.028, -.031], [.02, -.022], [-.006, -.098], [-.052, -.09], [-.03, .005]], .028, POLIMERO, [[.03, -.018], [.064, -.018], [.07, .014], [.03, .014]]); // punho e guarda-mato, de polímero
  for (const z of [-.0155, .0155]) { for (let i = 0; i < 4; i++) junta([[-.042 + i * .01, .05], [-.037 + i * .01, .05], [-.037 + i * .01, .078], [-.042 + i * .01, .078]], .0082, [.003, .003, .003], null, z); junta([[-.028, -.004], [.004, -.012], [-.014, -.084], [-.043, -.079]], .0082, [.004, .004, .004], null, z * .9); }
  junta([[.04, .066], [.082, .066], [.082, .0855], [.04, .0855]], .02, [.05, .052, .056], null, -.007); junta([[.044, .018], [.051, .018], [.049, -.01], [.043, -.012]], .008, [.02, .02, .022]); // janela e gatilho
  junta([[.158, .058], [.163, .058], [.163, .072], [.158, .072]], .015, [.015, .015, .016]); junta([[.134, .083], [.144, .083], [.144, .091], [.137, .091]], .006, [.6, .58, .5]); junta([[-.046, .083], [-.034, .083], [-.036, .092], [-.046, .092]], .02, [.03, .03, .034]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g.scale(1.12, 1.12, 1.12);
})();

// armas compridas: peças de perfil (z, y) e canos redondos
function comprida(faz) {
  const P = [], N = [], C = [], mete = (g, cor) => { const q = g.index ? g.toNonIndexed() : g; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) C.push(...cor); };
  const chapa = (pts, larg, cor, x = 0) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), b = Math.min(.005, larg / 4); mete(new THREE.ExtrudeGeometry(s, { depth: larg - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, x - (larg - 2 * b) / 2).rotateY(-Math.PI / 2), cor); };
  const cano = (z0, z1, y, r0, cor, r1 = r0, x = 0, n = 9) => mete(new THREE.CylinderGeometry(r1, r0, z1 - z0, n).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2), cor); faz(chapa, cano, mete);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const AZUL = [.013, .014, .017], NOGUEIRA = [.13, .05, .02], NOGCL = [.17, .07, .03], VERDE = [.035, .042, .022], BORR = [.02, .012, .01], BRILHO = [.3, .31, .33];
export const ESPINGARDA = comprida((chapa, cano, mete) => {
  chapa([[-.36, -.085], [-.355, .04], [-.1, .062], [-.03, .07], [.0, .02], [-.045, -.062], [-.085, -.05], [-.13, -.02]], .036, NOGUEIRA); chapa([[-.378, -.088], [-.373, .042], [-.355, .04], [-.36, -.085]], .038, BORR);
  chapa([[-.05, .022], [-.04, .085], [.19, .09], [.21, .08], [.21, .022]], .036, AZUL); chapa([[.05, .055], [.13, .055], [.13, .078], [.05, .078]], .006, BRILHO, -.019); chapa([[-.005, .022], [.0, -.018], [.07, -.018], [.085, .022], [.078, .022], [.066, -.01], [.006, -.01], [.003, .022]], .01, AZUL); chapa([[.03, .02], [.04, .02], [.034, -.004]], .007, BRILHO);
  cano(.2, .86, .073, .0125, AZUL); cano(.2, .7, .042, .0135, AZUL); cano(.7, .72, .042, .015, AZUL); chapa([[.2, .087], [.85, .087], [.85, .092], [.2, .092]], .007, AZUL); mete(new THREE.BoxGeometry(.006, .008, .006).translate(0, .096, .845), [.7, .5, .2]);
  cano(.32, .52, .042, .024, NOGCL); for (let i = 0; i < 6; i++) cano(.335 + i * .03, .342 + i * .03, .042, .0255, NOGUEIRA);
});
export const CARABINA = comprida((chapa, cano, mete) => {
  chapa([[-.36, -.095], [-.355, .035], [-.12, .05], [-.03, .05], [.02, .04], [.44, .043], [.45, .012], [.2, -.004], [.09, -.004], [.01, .0], [-.03, -.055], [-.075, -.055], [-.12, -.03]], .038, VERDE); chapa([[-.38, -.098], [-.375, .037], [-.355, .035], [-.36, -.095]], .04, BORR);
  cano(-.06, .2, .058, .016, AZUL); cano(.2, .94, .06, .0125, AZUL, .009); chapa([[.03, .062], [.12, .062], [.12, .0745], [.03, .0745]], .02, [.004, .004, .005], -.004); chapa([[.9, .066], [.925, .066], [.922, .09], [.912, .09]], .006, [.7, .45, .15]); for (const x of [-.007, .007]) chapa([[.19, .07], [.205, .07], [.205, .09], [.19, .09]], .006, AZUL, x);
  chapa([[.085, -.03], [.085, .0], [.16, .0], [.16, -.026]], .022, AZUL); chapa([[.0, .0], [.004, -.034], [.07, -.034], [.082, .0], [.075, .0], [.065, -.027], [.01, -.027], [.007, .0]], .009, AZUL); chapa([[.032, .0], [.041, .0], [.036, -.02]], .007, BRILHO);
});
// ferrolho, com o eixo ao meio do cilindro: roda para cima e corre para trás
export const FERROLHO = comprida((chapa, cano, mete) => { cano(-.1, .1, 0, .0115, BRILHO); cano(-.115, -.1, 0, .014, AZUL); mete(new THREE.CylinderGeometry(.0055, .0055, .066, 6).rotateZ(-1.1).translate(-.036, -.018, -.03), BRILHO); mete(new THREE.SphereGeometry(.0135, 8, 6).translate(-.068, -.034, -.03), AZUL); });
// luneta, nas medidas da carabina
export const LUNETA = comprida((chapa, cano, mete) => {
  cano(-.04, .2, .115, .0135, AZUL); cano(-.09, -.04, .115, .02, AZUL, .0165); cano(.2, .235, .115, .0135, AZUL, .024); cano(.235, .3, .115, .024, AZUL); cano(.3, .302, .115, .021, [.05, .09, .16]); cano(-.092, -.09, .115, .017, [.05, .09, .16]); mete(new THREE.CylinderGeometry(.01, .01, .026, 8).translate(0, .135, .08), AZUL); for (const z of [.0, .15]) chapa([[z, .07], [z + .022, .07], [z + .022, .108], [z, .108]], .02, AZUL);
});
// cartucho de caça, na mão que carrega
export const CARTUCHO = comprida((chapa, cano, mete) => { mete(new THREE.CylinderGeometry(.0105, .0105, .05, 8).translate(0, .012, 0), [.5, .03, .03]); mete(new THREE.CylinderGeometry(.0115, .0115, .014, 8).translate(0, -.018, 0), [.7, .45, .1]); });
// invólucro de latão
export const CAPSULA = comprida((chapa, cano) => { cano(-.026, .012, 0, .0078, [.62, .36, .08]); cano(.012, .018, 0, .0078, [.62, .36, .08], .0052); cano(.018, .028, 0, .0052, [.5, .28, .06]); cano(-.029, -.026, 0, .0086, [.42, .24, .06]); });
// pedra da rua e faca, na mão de quem ataca (gangue.js)
export const PEDRA = comprida((chapa, cano, mete) => { mete(new THREE.IcosahedronGeometry(.058, 0).scale(1, .8, 1.2), [.3, .27, .23]); });
export const FACA = comprida((chapa, cano) => { cano(-.09, .035, 0, .014, [.03, .025, .02]); chapa([[.035, -.017], [.035, .017], [.16, .017], [.235, -.004], [.2, -.017]], .005, [.62, .64, .66]); });
export const CANA = comprida((chapa, cano, mete) => { cano(-.3, .12, .0, .014, [.25, .15, .07]); cano(.12, 1.9, 0, .009, [.03, .1, .11], .002); for (const z of [.5, .9, 1.25, 1.55, 1.85]) cano(z, z + .02, 0, .0105 - z * .003, [.6, .5, .12]); cano(.02, .07, -.045, .028, AZUL); chapa([[.0, -.02], [.05, -.02], [.05, 0], [.0, 0]], .01, BRILHO); });

// ---------- onde é que a bala acerta
// p.zonas: cápsulas [zona, ax, ay, az, bx, by, bz, raio] que actors.js mede no boneco desenhado, por isso seguem a pose (agachado, a correr, sentado)
let LD = 0;   // a que distância do meio da cápsula passou a última linha medida (0 ao centro, 1 na borda)
const capsula = (o, d, z) => { // distância a que a linha o + d·t entra na cápsula, ou Infinity
  const [, ax, ay, az, bx, by, bz, r] = z, ux = bx - ax, uy = by - ay, uz = bz - az, wx = o.x - ax, wy = o.y - ay, wz = o.z - az, b = ux * d.x + uy * d.y + uz * d.z, c = ux * ux + uy * uy + uz * uz || 1e-6, e = wx * d.x + wy * d.y + wz * d.z, f = ux * wx + uy * wy + uz * wz, den = c - b * b, s = clamp(den < 1e-7 ? 0 : (f - b * e) / den, 0, 1), t = s * b - e;
  const D = Math.hypot(wx + d.x * t - ux * s, wy + d.y * t - uy * s, wz + d.z * t - uz * s); LD = D / r; if (D > r) return Infinity; const h = Math.sqrt(r * r - D * D); return t + h < 0 ? Infinity : Math.max(0, t - h);
};
export function raio(G, o, d, max) {
  const w = G.w, vid = [], r = { t: max, tipo: null }, m = w.ray(o.x, o.z, o.x + d.x * max, o.z + d.z * max, o.y, o.y + d.y * max); if (m < 1) { r.t = m * max; r.tipo = 'parede'; }
  if (d.y < .15) for (let t = 0, p = 0; t <= r.t; p = t, t += .75) if (o.y + d.y * t < w.H(o.x + d.x * t, o.z + d.z * t, o.y)) { let a = p, b = t; for (let i = 0; i < 6; i++) { const c = (a + b) / 2; o.y + d.y * c < w.H(o.x + d.x * c, o.z + d.z * c, o.y) ? b = c : a = c; } r.t = b; r.tipo = 'chao'; break; }
  for (const v of [...G.cars, ...G.online.cars]) { if (v === G.dentro || Math.hypot(v.x - o.x, v.z - o.z) > r.t + 6) continue; const q = tiroNoCarro(v, o, d); if (q.t < r.t) { r.t = q.t; r.tipo = 'carro'; r.v = v; r.pneu = q.pneu; } for (const e of q.vid) vid.push({ ...e, v }); }
  const gente = (p, npc, carro) => { if (!p.zonas || p.zonaQ < G.crowd.quadro || (p.x - o.x) * d.x + (p.z - o.z) * d.z < -2) return; for (const z of p.zonas) { const t = capsula(o, d, z); if (t < r.t) { r.t = t; r.tipo = 'pessoa'; r.p = p; r.zona = z[0]; r.meio = z[7] > .1 ? LD : 1; r.npc = npc; r.carro = carro; } } };
  for (const p of G.peds) if (!p.morto) gente(p, p.fixed); for (const k in G.npc) gente(G.npc[k], true); for (const v of [...G.cars, ...G.online.cars]) if (v !== G.dentro && v.driver && v.driver !== G.P && !v.driver.morto) gente(v.driver, false, v); for (const p of G.online.list) if (!p.car && !(p.banco && p.banco.v === G.dentro)) gente(p); for (const p of G.online.agentes) if (!p.morto) gente(p); r.vid = vid.filter(e => e.t < r.t); return r;   // a bala atravessa os vidros e parte-os
}
const mais = (o, d, t) => ({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }), rumo = (a, b) => { const l = dist3(a, b) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l, z: (b.z - a.z) / l }; }, dist3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

// ---------- disparar
export const pode = G => armada(G) && G.state === 'play' && (!G.dentro || armadoNoCarro(G)) && !G.mont && !G.busy && !G.P.nada && G.P.pose !== 'down' && !(G.P.comeT > 0);
export const mira = G => pode(G) && (G.keys.has('Aim') || G.time < (G.aimU || 0));
export function gatilho(G, dt) {
  const P = G.P; P.arma = armada(G) ? G.weapon : 0; P.cana = !P.arma && G.mochila[G.slot]?.[0] === 'cana'; gesto(G, P, ARMAS[G.weapon], dt, 1); P.lunM = !!G.luneta; P.coice = Math.max(0, (P.coice || 0) - dt * 9); P.mira = Math.atan2(.2 - Math.sin(G.camPitch) * 10, Math.cos(G.camPitch) * 10); G.balaT = Math.max(0, (G.balaT || 0) - dt); abre(G, dt); if (!pode(G)) { G.rajada = 0; P.recarga = 0; G.lun = 0; return; }
  const W = ARMAS[G.weapon]; if ((G.alT = (G.alT || 0) - dt) < 0) { G.alT = .1; const [o, d] = centro(G); G.aoAlcance = !!raio(G, o, d, W.alcance).tipo; }
  G.lun = W.luneta && G.luneta && G.keys.has('Aim') && !P.rola && !P.recarga && !(P.ciclo > .07 && P.ciclo < .8) ?   // tira-se o olho da luneta para puxar o ferrolho
    Math.min(1, (G.lun || 0) + dt * 6) : 0;
  if (P.rola) { G.rajada = 0; P.recarga = 0; return; }
  if (P.recarga > 0 && W.umaUma && G.pente[G.weapon] > 0 && G.pressed.has('Fire')) P.recarga = 0;
  if (P.recarga > 0) { const a = P.recarga; P.recarga += dt / W.recarga; for (const [t, s] of [[.14, 1], [.62, 1.3], [.84, .8]]) if (a < t && P.recarga >= t) { G.snd.sfx('pente', s); if (t === .62) { G.pente[G.weapon] += gasta(G, W.municao, W.umaUma ? 1 : W.pente - G.pente[G.weapon]); G.save(); } } if (P.recarga >= 1) { P.recarga = 0; if (W.umaUma) { if (G.pente[G.weapon] < W.pente && quantas(G, W.municao)) { P.recarga = .001; return; } G.snd.sfx('bomba'); } } else return; }
  if (G.hit('Fire') && G.balaT <= 0) { G.rajada = 1; G.gatT = G.time; dispara(G); } else if (!G.keys.has('Fire')) G.rajada = 0; else if (W.auto && G.rajada && G.time - G.gatT > W.espera && G.balaT <= 0) { G.rajada++; dispara(G); }
}
// Gesto entre dois tiros (bomba da espingarda, ferrolho da carabina): p.ciclo vai de 1 a 0. Serve para o jogador e para os outros da sala
export function gesto(G, p, W, dt, vol) {
  if (!(p.ciclo > 0)) return; const a = 1 - p.ciclo; p.ciclo = W.cicla ? Math.max(0, p.ciclo - dt / W.cadencia) : 0; if (!W.cicla) return; const b = 1 - p.ciclo;
  for (const [t, k] of W.sons) if (a < t && b >= t) G.snd.sfx(k, vol); if (a < W.sai && b >= W.sai) salta(G, p, p.arma);
}
// fases do ferrolho, de 0 a 1: a mão sai do punho, levanta a alavanca, puxa atrás, empurra, baixa e volta ao punho
export const ferrolho = t => ({ mao: sm(.1, .23, t) * (1 - sm(.79, .93, t)), alto: sm(.23, .32, t) * (1 - sm(.68, .77, t)), tras: sm(.34, .46, t) * (1 - sm(.54, .67, t)) });

// ---------- invólucros que saltam da arma: caem, batem uma ou duas vezes no chão e desaparecem
export function salta(G, p, arma) {
  const J = p.janela && G.crowd.quadro - p.janelaQ < 40 ? p.janela : [p.x + Math.sin(p.h) * .45, p.y + 1.45 - .5 * (p.baixa || 0), p.z + Math.cos(p.h) * .45], S = Math.sin(p.h), K = Math.cos(p.h), l = rnd(1.5, 2.1), t = rnd(-.5, -.1), L = G.capsulas ||= []; if (L.length > 20) L.shift();
  L.push({ k: arma === 2 ? 'cartucho' : 'capsula', e: arma === 3 ? 1.75 : arma === 2 ? 1.35 : 1.05, x: J[0], y: J[1], z: J[2], vx: -K * l + S * t, vy: rnd(1.9, 2.5), vz: S * l + K * t, t: 0, r: rnd(6), s: p.h, vr: rnd(14, 24) * (Math.random() < .5 ? 1 : -1), n: 0 });
}
export function capsulas(G, dt) {
  const L = G.capsulas; if (!L?.length) return; for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; c.t += dt; if (c.t > 1.7) { L.splice(i, 1); continue; } c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.vr * dt; const h = G.w.H(c.x, c.z, c.y) + .015; if (c.y < h) { c.y = h; if (c.vy < -.6) { if (c.n++ < 2) G.snd.sfx(c.k, clamp(.9 - dist(c, G.focus()) / 14, 0, 1) / c.n); } c.vy = Math.abs(c.vy) * .36; c.vx *= .5; c.vz *= .5; c.vr *= .55; } }
}
// enche o carregador com as balas do inventário, se faltar pelo menos uma. Se não chegarem, mete as que houver. Trocar de arma, cair ou entrar num carro antes de o carregador entrar cancela
export function recarrega(G) { const W = ARMAS[G.weapon]; if (!pode(G) || G.P.rola || G.P.recarga > 0 || G.pente[G.weapon] >= W.pente) return false; if (!quantas(G, W.municao)) { G.hud.toast(W.umaUma ? 'Não tens mais cartuchos.' : 'Não tens mais balas.', 'bad'); return false; } G.P.recarga = .001; G.rajada = 0; return true; }
// linha do centro da mira, a começar à altura do jogador para não acertar no que está atrás dele
const altura = P => P.y + lerp(lerp(1.32, .85, P.baixa || 0), .34, P.deita || 0);
function centro(G) { const P = G.P, c = G.cam.position, d = new THREE.Vector3(); G.cam.getWorldDirection(d); return [mais(c, d, Math.max(0, (P.x - c.x) * d.x + (altura(P) - c.y) * d.y + (P.z - c.z) * d.z)), { x: d.x, y: d.y, z: d.z }]; }
// quanto está aberta a mira: alarga depressa e fecha devagar
function abre(G, dt) {
  const P = G.P, v = P.anim, W = ARMAS[G.weapon], m = G.keys.has('Aim') && pode(G); if (G.dentro) { G.recuo = Math.max(0, (G.recuo || 0) - dt * .045); const q = coneNoCarro(G, m); G.cone = damp(G.cone ?? q, q, 9, dt); return; } let A = PRECISAO; if (W.leque) { const q = W.leque * (m ? .94 : 1) + .006 * clamp(v / 6, 0, 1) + (P.air ? .01 : 0); G.recuo = 0; G.cone = damp(G.cone ?? q, q, 12, dt); return; }   // o leque do chumbo é quase sempre o mesmo, com ou sem mira
  if (W.precisao) A = { ...A, ...W.precisao, ...(G.lun > .5 ? { mirarAndar: W.precLuneta } : null) };
  const a = m ? A.mirarAndar * clamp((v - .1) / 1.6, 0, 1) : v < 3.7 ? lerp(A.parado, A.andar, clamp((v - .1) / 3, 0, 1)) : lerp(A.andar, A.correr, clamp((v - 3.8) / 2.4, 0, 1)); let q = a * (1 - .35 * (P.baixa || 0)) * (1 - .65 * (P.deita || 0)) + (P.air ? A.ar : 0);
  if (P.rola) q = A.correr;
  G.recuo = m ? 0 : Math.max(0, (G.recuo || 0) - dt * .045); G.cone = damp(G.cone ?? q, q, q > (G.cone ?? 0) ? 16 : W.precisao ? 5 : 9, dt); if (q === 0 && G.cone < .0012) G.cone = 0;
}
export const cone = G => Math.min(.13, (G.cone || 0) + (G.recuo || 0));
// que parte da vida tira este tiro
const golpe = (W, r) => { let g = W.peito && r.zona === 'corpo' && r.meio < .62 ? W.peito : W.dano[r.zona]; if (W.perde) g *= lerp(1, W.perde[2], clamp((r.d - W.perde[0]) / (W.perde[1] - W.perde[0]), 0, 1)); return g; };
function dispara(G) {
  const P = G.P, W = ARMAS[G.weapon]; if (G.pente[G.weapon] < 1) { G.rajada = 0; G.balaT = .25; G.snd.sfx('seco'); if (G.time - (G.secoT ?? -9) > 4) { G.secoT = G.time; G.hud.toast(!quantas(G, W.municao) ? `Ficaste sem ${W.umaUma ? 'cartuchos' : 'balas'}.` : document.body.classList.contains('touch') ? 'Vazia. Toca em Recarga.' : 'Vazia. Carrega no R para recarregar.'); } return; }
  G.pente[G.weapon]--; G.balaT = W.cadencia; G.aimU = G.time + Math.max(.9, W.cadencia); const noCarro = G.dentro && P.ap; if (G.dentro && !noCarro) { G.pente[G.weapon]++; return; } if (!noCarro) { if (P.pose !== 'aim') P.setPose('aim'); P.h = G.camYaw; }
  const zoom = G.lun > .5, mao = noCarro && posArma(P.ap), peito = mao ? { x: mao[0], y: mao[1], z: mao[2] } : zoom ? { ...G.cam.position } : { x: P.x, y: altura(P), z: P.z }; if (zoom) { peito.x = G.cam.position.x; peito.y = G.cam.position.y; peito.z = G.cam.position.z; } let [o, d] = centro(G), r = raio(G, o, d, W.alcance);
  if (r.tipo !== 'pessoa' && document.body.classList.contains('touch')) { // no telemóvel, um tiro que passa rente vai ao tronco
    let b = null, ba = .07 * Math.min(1, G.cam.fov / 55); for (const p of [...G.peds, ...G.cars.map(v => v.driver), ...G.online.list, ...G.online.agentes]) { const z = p && p !== P && !p.morto && !p.fixed && p.zonaQ >= G.crowd.quadro && p.zonas?.find(z => z[0] === 'corpo'); if (!z) continue; const q = rumo(o, { x: (z[1] + z[4]) / 2, y: (z[2] + z[5]) / 2, z: (z[3] + z[6]) / 2 }), a = Math.acos(clamp(q.x * d.x + q.y * d.y + q.z * d.z, -1, 1)); if (a < ba && dist(p, P) < Math.max(45, zoom ? 110 : 0)) { const e = raio(G, o, q, W.alcance); if (e.p === p) { ba = a; b = [q, e]; } } } if (b) [d, r] = b; }
  // cada bala, ou cada bago de chumbo, cai num ponto ao acaso dentro da mira
  const ab = cone(G), S = [], rm = mao && rumo(peito, mais(o, d, Math.max(3, r.t))), boca = mao ? mais(peito, rm, .22) : { x: P.x + Math.sin(P.h) * W.boca - Math.cos(P.h) * .06, y: altura(P) + .1 + Math.sin(P.mira) * W.boca, z: P.z + Math.cos(P.h) * W.boca + Math.sin(P.h) * .06 };
  for (let n = 0; n < (W.chumbos || 1); n++) {
    let D = d, R = r; if (ab > 0) { const a = rnd(Math.PI * 2), t = Math.tan(ab) * Math.sqrt(rnd()), h = Math.hypot(d.x, d.z) || 1, u = Math.cos(a) * t, v = Math.sin(a) * t, X = d.z / h, Z = -d.x / h, e = { x: d.x + X * u - d.x * d.y / h * v, y: d.y + h * v, z: d.z + Z * u - d.z * d.y / h * v }, l = Math.hypot(e.x, e.y, e.z); D = { x: e.x / l, y: e.y / l, z: e.z / l }; R = raio(G, o, D, W.alcance); }
    let q = mais(o, D, R.t); const f = rumo(peito, q), e = raio(G, peito, f, Math.max(.01, dist3(peito, q) - .12)); if (e.tipo && e.tipo !== 'chao' && !(e.tipo === 'pessoa' && e.p === R.p)) { R = e; q = mais(peito, f, e.t); }   // se houver uma parede ou um carro entre a arma e o alvo, a bala fica aí
    R.d = dist3(peito, q); S.push([R, q, D]);
  }
  if (mao) { furaVidro(G, peito, rm); gastaCarro(G); } P.coice = 1; if (W.cicla) P.ciclo = 1; else salta(G, P, G.weapon); G.online.tiro(); G.camPitch = clamp(G.camPitch - W.coice * (1 - .5 * (P.deita || 0)), -.55, 1.25); G.camYaw += rnd(-.004, .004); if (!G.keys.has('Aim')) G.recuo = Math.min(.04, (G.recuo || 0) + PRECISAO.tiro); G.snd.sfx(W.som);
  const gr = W.boca > 1 ? 1.7 : 1; G.glow.emit({ ...boca, life: .05, s: .75 * gr, r: 1, gg: .8, b: .42 }); G.glow.emit({ ...boca, life: .09, s: .35, r: 1, gg: .95, b: .8 }); G.smoke.emit({ ...boca, life: .5 * gr, s: .12 * gr, grow: .5 * gr, a: .3, vy: .4, r: .75, gg: .75, b: .75 });
  const quem = new Map(), chapas = new Map(), furos = new Map(); for (const [r, q, d] of S) {
    const L = dist3(boca, q), n = Math.min(W.chumbos ? 3 : 10, L | 0), u = rumo(boca, q); if (!zoom || L > 20) for (let i = 1; i <= n; i++) G.glow.emit({ ...mais(boca, u, L * i / (n + 1)), life: .05, s: W.chumbos ? .05 : .09, r: 1, gg: .85, b: .55 });
    for (const e of r.vid) { G.desprende(e.v); const k = e.v.type + e.v.x + '|' + e.k, m = furos.get(k) || 0; if (m > 1) continue; furos.set(k, m + 1); if (!m) G.snd.sfx('vidro', W.chumbos ? .7 : 1); parteVidro(e.v, e.k, e.u, e.w); G.online.vidro(e.v, e.k, e.u, e.w); if (e.v.ai?.kind === 'traffic') e.v.ai.scared = 8; }
    if (r.tipo === 'pessoa') { const g = golpe(W, r), h = quem.get(r.p); if (!h) quem.set(r.p, { r, q, d, g, m: g }); else { h.g += g; if (g > h.m) { h.m = g; h.r = r; h.q = q; } } continue; } if (!r.tipo) continue;
    const t = r.tipo === 'chao' ? [.62, .55, .45] : [.8, .78, .73]; if (r.tipo === 'carro' && r.pneu >= 0) { G.desprende(r.v); const de = W.boca > 1 ? .08 : .16; if (r.v.ai?.kind === 'traffic') r.v.ai.scared = 8; r.v.puT = performance.now(); if (fura(r.v, r.pneu, de)) { estoira(G, r.v, r.pneu, de); G.online.pneu(r.v, r.pneu, de); } } else if (r.tipo === 'carro') { G.desprende(r.v); r.v.hp -= W.carro; chapas.set(r.v, (chapas.get(r.v) || 0) + W.carro); if (r.v.driver && r.v.ai?.kind === 'traffic') r.v.ai.scared = 6; }
    for (let i = 0; i < (W.chumbos ? 1 : 4); i++) G.smoke.emit({ ...q, vx: rnd(-1, 1) - d.x, vy: rnd(.3, 1.6), vz: rnd(-1, 1) - d.z, g: 3, life: rnd(.25, .5), s: .1, grow: .5, a: .7, r: t[0], gg: t[1], b: t[2] }); if (r.tipo === 'carro') for (let i = 0; i < (W.chumbos ? 1 : 5); i++) G.glow.emit({ ...q, vx: rnd(-3, 3), vy: rnd(0, 3), vz: rnd(-3, 3), g: 9, life: .2, s: .08, r: 1, gg: .8, b: .4 });
  }
  for (const [v, n] of chapas) G.online.chapa(v, n); for (const h of quem.values()) acerta(G, h);
  for (const p of G.peds) if (!quem.has(p) && dist(p, P) < (W.boca > 1 ? 50 : 32) * vulto(P) && ['walk', 'stand', 'seat', 'wait'].includes(p.st)) G.scare(p, P, 9);
  if (G.time - (G.tiroC ?? -9) > 3) { G.tiroC = G.time; G.crime(1); }
}
// espirro de sangue no sítio do impacto: gotas que seguem a direção do golpe, umas poucas para trás e uma névoa fina. Desaparece no ar, não fica nada no chão
// q: onde; d: direção do golpe; k: força, à volta de 1
export function sangue(G, q, d, k = 1) {
  const f = dist(q, G.focus()); if (f > 90) return; const n = Math.round((f > 35 ? 9 : 24) * k), m = f > 25 ? 1.5 : 1;
  for (let i = 0; i < n; i++) { const tras = i % 5 < 2 ? 1 : -.62, v = rnd(1, 4.4) * tras * (.75 + .35 * k), e = rnd(.5, 1.9), t = rnd(.36, .54); G.smoke.emit({ x: q.x, y: q.y, z: q.z, vx: d.x * v + rnd(-e, e), vy: (d.y || 0) * v + rnd(0, 2.3), vz: d.z * v + rnd(-e, e), g: 9, drag: 1.2, life: rnd(.32, .62), s: rnd(.035, .085) * m, a: 1, r: t, gg: .012, b: .016 }); }
  for (let i = 0; i < 3; i++) G.smoke.emit({ x: q.x, y: q.y, z: q.z, vx: -d.x * rnd(.6, 1.8) + rnd(-.5, .5), vy: rnd(.1, .9), vz: -d.z * rnd(.6, 1.8) + rnd(-.5, .5), g: 1.2, drag: 3, life: rnd(.24, .4), s: .13 * m, grow: 1.1 * k, a: .55, r: .4, gg: .02, b: .025 });
}
// o mesmo em alguém atingido de quem só se sabe de onde veio o golpe
export function sangra(G, p, de, k = 1) { const x = p.x - de.x, z = p.z - de.z, l = Math.hypot(x, z) || 1, a = p.y + lerp(lerp(1.22, .8, p.baixa || 0), .28, p.deita || 0), d = { x: x / l, y: 0, z: z / l }; p.sangT = G.time; sangue(G, { x: p.x - d.x * .1 + rnd(-.1, .1), y: a + rnd(-.12, .18), z: p.z - d.z * .1 + rnd(-.1, .1) }, d, k); }
function acerta(G, { r, q, d, g }) {
  const p = r.p, P = G.P, crime = h => G.crime(vulto(P) < 1 && dist(p, P) > 30 ? Math.min(h, 1.3) : h); g = Math.min(1, g); if (r.npc) { G.bubble(pick(['Vira isso para lá!', 'Tem juízo, rapaz!']), p); return; }
  sangue(G, q, d, .55 + .6 * g); p.sangT = G.time;
  { const m = G.online.fere(p, r.zona, g, G.weapon); if (m) { const cop = !!p.cop; G.snd.sfx('hit', .5); G.hud.acerto(r.zona, m.fim); if (m.fim) { if (cop) p.morto = 1; crime(cop ? 3 : 1.6); } else crime(cop ? 1.5 : .8); return; } }   // é de outro jogador: quem desconta a vida é ele
  p.tiros = (p.tiros || 0) + g; G.snd.sfx('hit', .5); const fim = p.tiros > .999; G.hud.acerto(r.zona, fim);
  if (r.carro) { const v = r.carro, cop = p.look.tipo === 'gnr'; if (v.ai?.kind === 'traffic') v.ai.scared = 12; if (fim) { G.mataNoCarro(v); G.stats.ko++; crime(cop ? 3 : 1.6); } else crime(cop ? 1.5 : .8); return; }
  if (fim) { const luta = p.st === 'fight' || G.gangue.ataca(p), cop = p.st === 'cop'; if (p.pose === 'down') p.hp = 0; else G.ko(p, P, G.weapon === 2 ? 5 : r.zona === 'cabeca' ? 2.2 : 1.6); p.morto = 1; p.say = null; G.stats.ko++; if (!luta) crime(cop ? 3 : 1.6); }
  else if (p.pose !== 'down') { p.x += d.x * .12; p.z += d.z * .12; if (p.st === 'cop') crime(1.5); else if (p.st !== 'fight') { G.scare(p, P, 12); crime(.8); } }
}
