import { quantas, gasta } from './inventario.js';
import { tiroNoCarro, parteVidro } from './vehicles.js';
import { THREE, clamp, lerp, damp, rnd, pick, dist } from './util.js';

// Glock 18: o modelo, os tiros e as zonas do corpo.
// Quantos tiros deitam alguém abaixo, por zona. As zonas somam-se: um no corpo e dois nas pernas também chega.
export const TIROS = { cabeca: 1, corpo: 2, pernas: 3 };
// Uma linha por arma, pelo número que têm em ITENS (0 mãos, 1 Glock 18). alcance: até onde acerta, em metros. pente: balas que cabem no carregador. municao: o objeto do inventário que gasta ao recarregar. recarga: segundos.
// auto: a segurar, dispara em rajada ao fim de 'espera' segundos. A pistola dá um tiro por clique; fica pronto para outras armas
export const ARMAS = {
  0: { alcance: 1.9 },
  1: { alcance: 28, pente: 17, municao: 'balas', recarga: 1.5, auto: false, cadencia: .13, espera: .24, coice: .012 },
};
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

// ---------- onde é que a bala acerta
// p.zonas: cápsulas [zona, ax, ay, az, bx, by, bz, raio] que actors.js mede no boneco desenhado, por isso seguem a pose (agachado, a correr, sentado)
const capsula = (o, d, z) => { // distância a que a linha o + d·t entra na cápsula, ou Infinity
  const [, ax, ay, az, bx, by, bz, r] = z, ux = bx - ax, uy = by - ay, uz = bz - az, wx = o.x - ax, wy = o.y - ay, wz = o.z - az, b = ux * d.x + uy * d.y + uz * d.z, c = ux * ux + uy * uy + uz * uz || 1e-6, e = wx * d.x + wy * d.y + wz * d.z, f = ux * wx + uy * wy + uz * wz, den = c - b * b, s = clamp(den < 1e-7 ? 0 : (f - b * e) / den, 0, 1), t = s * b - e;
  const D = Math.hypot(wx + d.x * t - ux * s, wy + d.y * t - uy * s, wz + d.z * t - uz * s); if (D > r) return Infinity; const h = Math.sqrt(r * r - D * D); return t + h < 0 ? Infinity : Math.max(0, t - h);
};
export function raio(G, o, d, max) {
  const w = G.w, vid = [], r = { t: max, tipo: null }, m = w.ray(o.x, o.z, o.x + d.x * max, o.z + d.z * max, o.y, o.y + d.y * max); if (m < 1) { r.t = m * max; r.tipo = 'parede'; }
  if (d.y < .15) for (let t = 0, p = 0; t <= r.t; p = t, t += .75) if (o.y + d.y * t < w.H(o.x + d.x * t, o.z + d.z * t, o.y)) { let a = p, b = t; for (let i = 0; i < 6; i++) { const c = (a + b) / 2; o.y + d.y * c < w.H(o.x + d.x * c, o.z + d.z * c, o.y) ? b = c : a = c; } r.t = b; r.tipo = 'chao'; break; }
  for (const v of [...G.cars, ...G.online.cars]) { if (Math.hypot(v.x - o.x, v.z - o.z) > r.t + 6) continue; const q = tiroNoCarro(v, o, d); if (q.t < r.t) { r.t = q.t; r.tipo = 'carro'; r.v = v; } for (const e of q.vid) vid.push({ ...e, v }); }
  const gente = (p, npc, carro) => { if (!p.zonas || p.zonaQ < G.crowd.quadro || (p.x - o.x) * d.x + (p.z - o.z) * d.z < -2) return; for (const z of p.zonas) { const t = capsula(o, d, z); if (t < r.t) { r.t = t; r.tipo = 'pessoa'; r.p = p; r.zona = z[0]; r.npc = npc; r.carro = carro; } } };
  for (const p of G.peds) if (!p.morto) gente(p, p.fixed); for (const k in G.npc) gente(G.npc[k], true); for (const v of [...G.cars, ...G.online.cars]) if (v.driver && v.driver !== G.P && !v.driver.morto) gente(v.driver, false, v); for (const p of G.online.list) if (!p.car) gente(p); for (const p of G.online.agentes) if (!p.morto) gente(p); r.vid = vid.filter(e => e.t < r.t); return r;   // a bala atravessa os vidros e parte-os
}
const mais = (o, d, t) => ({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }), rumo = (a, b) => { const l = dist3(a, b) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l, z: (b.z - a.z) / l }; }, dist3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

// ---------- disparar
export const pode = G => G.weapon === 1 && G.state === 'play' && !G.dentro && !G.mont && !G.busy && !G.P.nada && G.P.pose !== 'down' && !(G.P.comeT > 0);
export const mira = G => pode(G) && (G.keys.has('Aim') || G.time < (G.aimU || 0));
export function gatilho(G, dt) {
  const P = G.P; P.arma = G.weapon === 1; P.coice = Math.max(0, (P.coice || 0) - dt * 9); P.mira = Math.atan2(.2 - Math.sin(G.camPitch) * 10, Math.cos(G.camPitch) * 10); G.balaT = Math.max(0, (G.balaT || 0) - dt); abre(G, dt); if (!pode(G)) { G.rajada = 0; P.recarga = 0; return; }
  const W = ARMAS[G.weapon]; if ((G.alT = (G.alT || 0) - dt) < 0) { G.alT = .1; const [o, d] = centro(G); G.aoAlcance = !!raio(G, o, d, W.alcance).tipo; }
  if (P.rola) { G.rajada = 0; P.recarga = 0; return; }
  if (P.recarga > 0) { const a = P.recarga; P.recarga += dt / W.recarga; for (const [t, s] of [[.14, 1], [.62, 1.3], [.84, .8]]) if (a < t && P.recarga >= t) { G.snd.sfx('pente', s); if (t === .62) { G.pente[G.weapon] += gasta(G, W.municao, W.pente - G.pente[G.weapon]); G.save(); } } if (P.recarga >= 1) P.recarga = 0; else return; }
  if (G.hit('Fire') && G.balaT <= 0) { G.rajada = 1; G.gatT = G.time; dispara(G); } else if (!G.keys.has('Fire')) G.rajada = 0; else if (W.auto && G.rajada && G.time - G.gatT > W.espera && G.balaT <= 0) { G.rajada++; dispara(G); }
}
// enche o carregador com as balas do inventário, se faltar pelo menos uma. Se não chegarem, mete as que houver. Trocar de arma, cair ou entrar num carro antes de o carregador entrar cancela
export function recarrega(G) { const W = ARMAS[G.weapon]; if (!pode(G) || G.P.rola || G.P.recarga > 0 || G.pente[G.weapon] >= W.pente) return false; if (!quantas(G, W.municao)) { G.hud.toast('Não tens mais balas.', 'bad'); return false; } G.P.recarga = .001; G.rajada = 0; return true; }
// linha do centro da mira, a começar à altura do jogador para não acertar no que está atrás dele
const altura = P => P.y + lerp(1.32, .85, P.baixa || 0);
function centro(G) { const P = G.P, c = G.cam.position, d = new THREE.Vector3(); G.cam.getWorldDirection(d); return [mais(c, d, Math.max(0, (P.x - c.x) * d.x + (altura(P) - c.y) * d.y + (P.z - c.z) * d.z)), { x: d.x, y: d.y, z: d.z }]; }
// quanto está aberta a mira: alarga depressa e fecha devagar
function abre(G, dt) {
  const P = G.P, v = P.anim, A = PRECISAO, m = G.keys.has('Aim') && pode(G), a = m ? A.mirarAndar * clamp((v - .1) / 1.6, 0, 1) : v < 3.7 ? lerp(A.parado, A.andar, clamp((v - .1) / 3, 0, 1)) : lerp(A.andar, A.correr, clamp((v - 3.8) / 2.4, 0, 1)); let q = a * (1 - .35 * (P.baixa || 0)) + (P.air ? A.ar : 0);
  if (P.rola) q = A.correr;
  G.recuo = m ? 0 : Math.max(0, (G.recuo || 0) - dt * .045); G.cone = damp(G.cone ?? q, q, q > (G.cone ?? 0) ? 16 : 9, dt); if (q === 0 && G.cone < .0012) G.cone = 0;
}
export const cone = G => Math.min(.13, (G.cone || 0) + (G.recuo || 0));
function dispara(G) {
  const P = G.P, W = ARMAS[G.weapon]; if (G.pente[G.weapon] < 1) { G.rajada = 0; G.balaT = .25; G.snd.sfx('seco'); if (G.time - (G.secoT ?? -9) > 4) { G.secoT = G.time; G.hud.toast(!quantas(G, W.municao) ? 'Ficaste sem balas.' : document.body.classList.contains('touch') ? 'Sem balas. Toca em Recarga.' : 'Sem balas. Carrega no R para recarregar.'); } return; }
  G.pente[G.weapon]--; G.balaT = W.cadencia; G.aimU = G.time + .9; if (P.pose !== 'aim') P.setPose('aim'); P.h = G.camYaw;
  const peito = { x: P.x, y: altura(P), z: P.z }; let [o, d] = centro(G), r = raio(G, o, d, W.alcance);
  if (r.tipo !== 'pessoa' && document.body.classList.contains('touch')) { // no telemóvel, um tiro que passa rente vai ao tronco
    let b = null, ba = .07; for (const p of [...G.peds, ...G.cars.map(v => v.driver), ...G.online.list, ...G.online.agentes]) { const z = p && p !== P && !p.morto && !p.fixed && p.zonaQ >= G.crowd.quadro && p.zonas?.find(z => z[0] === 'corpo'); if (!z) continue; const q = rumo(o, { x: (z[1] + z[4]) / 2, y: (z[2] + z[5]) / 2, z: (z[3] + z[6]) / 2 }), a = Math.acos(clamp(q.x * d.x + q.y * d.y + q.z * d.z, -1, 1)); if (a < ba && dist(p, P) < 45) { const e = raio(G, o, q, W.alcance); if (e.p === p) { ba = a; b = [q, e]; } } } if (b) [d, r] = b; }
  const ab = cone(G); if (ab > 0) { // a bala cai num ponto ao acaso dentro da mira
    const a = rnd(Math.PI * 2), t = Math.tan(ab) * Math.sqrt(rnd()), h = Math.hypot(d.x, d.z) || 1, u = Math.cos(a) * t, v = Math.sin(a) * t, X = d.z / h, Z = -d.x / h, e = { x: d.x + X * u - d.x * d.y / h * v, y: d.y + h * v, z: d.z + Z * u - d.z * d.y / h * v }, l = Math.hypot(e.x, e.y, e.z); d = { x: e.x / l, y: e.y / l, z: e.z / l }; r = raio(G, o, d, W.alcance); }
  let q = mais(o, d, r.t); const boca = { x: P.x + Math.sin(P.h) * .62 - Math.cos(P.h) * .06, y: peito.y + .1 + Math.sin(P.mira) * .6, z: P.z + Math.cos(P.h) * .62 + Math.sin(P.h) * .06 };
  // se houver uma parede ou um carro entre a arma e o alvo, a bala fica aí
  const f = rumo(peito, q), e = raio(G, peito, f, Math.max(.01, dist3(peito, q) - .12)); if (e.tipo && e.tipo !== 'chao' && !(e.tipo === 'pessoa' && e.p === r.p)) { r = e; q = mais(peito, f, e.t); }
  P.coice = 1; G.online.tiro(); G.camPitch = clamp(G.camPitch - W.coice, -.55, 1.25); G.camYaw += rnd(-.004, .004); if (!G.keys.has('Aim')) G.recuo = Math.min(.04, (G.recuo || 0) + PRECISAO.tiro); G.snd.sfx('tiro');
  G.glow.emit({ ...boca, life: .05, s: .75, r: 1, gg: .8, b: .42 }); G.glow.emit({ ...boca, life: .09, s: .35, r: 1, gg: .95, b: .8 }); G.smoke.emit({ ...boca, life: .5, s: .12, grow: .5, a: .3, vy: .4, r: .75, gg: .75, b: .75 });
  G.smoke.emit({ x: boca.x - Math.sin(P.h) * .2, y: boca.y + .05, z: boca.z - Math.cos(P.h) * .2, vx: -Math.cos(P.h) * rnd(1.2, 2), vy: rnd(1.4, 2.2), vz: Math.sin(P.h) * rnd(1.2, 2), g: 9, life: .5, s: .045, r: .85, gg: .62, b: .22 }); // cápsula
  const L = dist3(boca, q), n = Math.min(10, L | 0), u = rumo(boca, q); for (let i = 1; i <= n; i++) G.glow.emit({ ...mais(boca, u, L * i / (n + 1)), life: .05, s: .09, r: 1, gg: .85, b: .55 });
  if (r.tipo === 'carro') G.desprende(r.v); for (const e of r.vid) G.desprende(e.v);
  if (r.vid.length) { G.snd.sfx('vidro'); for (const e of r.vid) { parteVidro(e.v, e.k, e.u, e.w); G.online.vidro(e.v, e.k, e.u, e.w); if (e.v.ai?.kind === 'traffic') e.v.ai.scared = 8; } }
  if (r.tipo === 'pessoa') acerta(G, r, q, d); else if (r.tipo) { const t = r.tipo === 'chao' ? [.62, .55, .45] : [.8, .78, .73]; if (r.tipo === 'carro') { r.v.hp -= 9; G.online.chapa(r.v); if (r.v.driver && r.v.ai?.kind === 'traffic') r.v.ai.scared = 6; } for (let i = 0; i < 4; i++) G.smoke.emit({ ...q, vx: rnd(-1, 1) - d.x, vy: rnd(.3, 1.6), vz: rnd(-1, 1) - d.z, g: 3, life: rnd(.25, .5), s: .1, grow: .5, a: .7, r: t[0], gg: t[1], b: t[2] }); if (r.tipo === 'carro') for (let i = 0; i < 5; i++) G.glow.emit({ ...q, vx: rnd(-3, 3), vy: rnd(0, 3), vz: rnd(-3, 3), g: 9, life: .2, s: .08, r: 1, gg: .8, b: .4 }); }
  for (const p of G.peds) if (p !== r.p && dist(p, P) < 32 && ['walk', 'stand', 'seat', 'wait'].includes(p.st)) G.scare(p, P, 9);
  if (G.time - (G.tiroC ?? -9) > 3) { G.tiroC = G.time; G.crime(1); }
}
function acerta(G, r, q, d) {
  const p = r.p, P = G.P; if (r.npc) { G.bubble(pick(['Vira isso para lá!', 'Tem juízo, rapaz!']), p); return; }
  for (let i = 0; i < 5; i++) G.smoke.emit({ ...q, vx: rnd(-.8, .8) + d.x, vy: rnd(-.2, 1.1), vz: rnd(-.8, .8) + d.z, g: 5, life: rnd(.2, .4), s: .09, grow: .25, a: .8, r: .42, gg: .05, b: .04 });
  { const m = G.online.fere(p, r.zona); if (m) { const cop = !!p.cop; G.snd.sfx('hit', .5); G.hud.acerto(r.zona, m.fim); if (m.fim) { if (cop) p.morto = 1; G.crime(cop ? 3 : 1.6); } else G.crime(cop ? 1.5 : .8); return; } }   // é de outro jogador: quem desconta a vida é ele
  p.tiros = (p.tiros || 0) + 1 / TIROS[r.zona]; G.snd.sfx('hit', .5); const fim = p.tiros > .999; G.hud.acerto(r.zona, fim);
  if (r.carro) { const v = r.carro, cop = p.look.tipo === 'gnr'; if (v.ai?.kind === 'traffic') v.ai.scared = 12; if (fim) { G.mataNoCarro(v); G.stats.ko++; G.crime(cop ? 3 : 1.6); } else G.crime(cop ? 1.5 : .8); return; }
  if (fim) { const luta = p.st === 'fight', cop = p.st === 'cop'; if (p.pose === 'down') p.hp = 0; else G.ko(p, P, r.zona === 'cabeca' ? 2.2 : 1.6); p.morto = 1; p.say = null; G.stats.ko++; if (!luta) G.crime(cop ? 3 : 1.6); }
  else if (p.pose !== 'down') { p.x += d.x * .12; p.z += d.z * .12; if (p.st === 'cop') G.crime(1.5); else if (p.st !== 'fight') { G.scare(p, P, 12); G.crime(.8); } }
}
