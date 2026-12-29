import { pick, dist, clamp } from './util.js';
import { LOOK, Person } from './actors.js';

export const CAST = {
  bia: { name: 'Dona Bia', look: LOOK({ tipo: 'vizinha', skin: 0xe2b592, hair: 0xc9c5bd, long: true, top: 0x3a2f4a, leg: 0x22222a, skirt: true, fat: 1.2 }) },
  quim: { name: 'Quim da carrinha', look: LOOK({ tipo: 'velhote', skin: 0xc78c64, hair: 0x2a1d16, top: 0x4a5a3c, leg: 0x3a3a3e, hat: 0x5a4a38, boina: true, vest: 0x2a2a22, fat: 1.05 }) },
  toino: { name: 'Mister Toino', look: LOOK({ tipo: 'homem', skin: 0xc78c64, hair: 0x8c8a86, top: 0x6e2f2c, leg: 0x1b1c20, shoe: 0xe8e6e2, hat: 0x6e2f2c, fat: 1.14 }) },
  ze: { name: 'Zé Biela', look: LOOK({ tipo: 'mecanico', skin: 0xd9a27c, hair: null, top: 0x2f4f7a, leg: 0x2f4f7a, hat: 0x7a3430, barba: 0x2a1d16, fat: 1.18 }) },
};
// Poucas missões e curtas: a vizinha, o café, a bola e o carro. at(w) diz onde está a pessoa.
export const START = [
  { id: 'bomdia', who: 'bia', at: w => { const K = w.casita; return { x: K.x - K.tx * 3.1 - K.nx * .9, z: K.z - K.tz * 3.1 - K.nz * .9, h: Math.atan2(K.tx + K.nx * .7, K.tz + K.nz * .7), fix: 1 }; }, title: 'Bom dia, vizinhança', pay: 40, run: bomdia, desc: 'A tua primeira manhã na avenida.' },
  { id: 'cafe', who: 'quim', at: w => ({ x: w.delta.x, z: w.delta.z }), title: 'Café para a vila', pay: 150, run: cafe, need: 'bomdia', desc: 'Quatro entregas contra o relógio.' },
  { id: 'treino', who: 'toino', at: w => { const p = w.estadio.p, o = p.W / 2 + 1.6; return { x: p.x + p.vx * o, z: p.z + p.vz * o, h: Math.atan2(-p.vx, -p.vz), fix: 1 }; }, title: 'Treino no estádio', pay: 120, run: treino, need: 'bomdia', desc: 'Cinco golos ao guarda-redes no Capitão César Correia.' },
  { id: 'corrida', who: 'ze', at: () => ({ x: 178, z: -905 }), title: 'Volta à vila', pay: 500, run: corrida, need: 'cafe', desc: 'Três rivais, uma volta e um BMW M3 em jogo.' },
];
const S = (w, t) => ({ who: w === 'eu' ? 'eu' : CAST[w].name, t });

export function* say(G, lines) { for (const l of lines) { G.dialog(l); let t = 1.6 + l.t.length * .052; yield; while (t > 0) { t -= yield; if (G.hit('KeyE') || G.hit('Enter')) break; } } G.dialog(null); }
export function* goTo(G, x, z, o = {}) {
  const r = o.r || 5; G.target = { x, z, r, c: o.c || '#ffcf33', y: G.w.H(x, z) }; G.objText = o.text; G.reroute();
  for (; ;) { yield; if (G.timerOn && G.timer <= 0) throw 'Acabou o tempo.'; if (o.veh && o.veh.hp <= 0) throw 'O veículo ficou destruído.'; o.each?.(); const f = G.focus(), d = Math.hypot(f.x - x, f.z - z); if (o.veh && G.veh !== o.veh) { G.objText = 'Volta para o veículo.'; continue; } G.objText = o.text; if (o.foot && G.veh) { if (d < r + 4) G.objText = 'Sai do carro (F).'; continue; } if (d < r && (!G.veh || G.veh.speed < (o.sp || 4)) && (!o.clear || !G.stars)) break; if (d < r + 3 && o.clear && G.stars) G.objText = 'Livra-te da Guarda primeiro.'; }
  G.target = null; G.gps = null; G.snd.sfx('coin');
}
export function* board(G, v, text) { G.objText = text; v.keep = true; v.blip = true; G.target = null; while (G.veh !== v) { if (v.hp <= 0) throw 'O veículo ficou destruído.'; G.follow = v; yield; } G.follow = null; G.gps = null; v.blip = false; }
const spot = (G, x, z) => G.roadSpot(x, z);
// metros por estrada entre dois pontos, para dar tempo justo a cada entrega
const metros = (G, a, b) => { const r = G.w.route(a.x, a.z, b.x, b.z); if (!r) return dist(a, b) * 1.4; const p = G.w.routePts(r, b.x, b.z); let l = 0; for (let i = 1; i < p.length; i++) l += dist(p[i], p[i - 1]); return l; };

function* bomdia(G) {
  const viz = G.hero === 'nelo' ? 'vizinho' : 'vizinha', door = n => G.shops.find(s => s.name === n), bia = G.npc.bomdia;
  yield* say(G, [S('bia', `Bom dia, ${viz}! Então, já dormiste na casa nova?`), S('eu', 'Que nem uma pedra, Dona Bia. Só me falta o pequeno-almoço.'), S('bia', 'Então fazes o teu e o meu. Traz pão do Ti Pereira e um pacote de café do Continente.'), S('bia', 'O BMW cinzento aí à porta é teu, e o Panda preto atrás dele também. Mas olha que a avenida a pé também se faz bem.')]);
  const p = door('Sabores do Ti Pereira'), c = door('Continente');
  yield* goTo(G, p.x, p.z, { text: 'Compra pão no Ti Pereira.', foot: true, r: 2.6 }); yield* say(G, [{ who: 'Ti Pereira', t: 'Dois pães de quilo, ainda a estalar. É para a Dona Bia? Então leva também uma boleima.' }]);
  yield* goTo(G, c.x, c.z, { text: 'Compra café no Continente.', foot: true, r: 3.4 }); G.hud.toast('Café no saco. Também trouxeste comida para a Casita.', 'good'); G.casa = Math.min(9, G.casa + 2);
  yield* goTo(G, bia.x, bia.z, { text: 'Leva tudo à Dona Bia, na Casita.', foot: true, r: 3 });
  G.fome = Math.min(100, G.fome + 30); G.sede = Math.min(100, G.sede + 30); yield* say(G, [S('bia', 'Que cheirinho! Senta-te, que o café faz-se num instante.'), S('bia', 'Quando tiveres fome já sabes: há restaurantes por essa vila fora. E em tua casa come-se de graça.'), S('eu', 'Obrigado por tudo, Dona Bia.'), S('bia', 'Vai conhecer a terra. O Quim anda à procura de quem lhe leve a carrinha, e o Mister precisa de quem marque golos.')]);
}
function* cafe(G) {
  yield* say(G, [S('quim', 'Sabes guiar uma carrinha? O rapaz das entregas ficou de cama.'), S('eu', 'Sei. E sei onde ficam quase todos os cafés.'), S('quim', 'Então são quatro paragens. O café quer-se fresco e os clientes não gostam de esperar.')]);
  const d = G.vanSpot, near = (x, z) => spot(G, x, z), v = G.spawnVeh('carrinha', d.x, d.z, d.h, 0xf2f0ea), door = n => G.shops.find(s => s.name === n); yield* board(G, v, 'Entra na carrinha (F).'); G.timerOn = true; G.timer = 25;
  const D = [['Pastelaria Periquito', 'à Pastelaria Periquito', 'Mesmo a tempo. A máquina já estava a chorar.'], ['Restaurante O Faisão', 'ao Restaurante O Faisão', 'Deixe aí ao balcão, faz favor.'], ['Hotel Campo Maior', 'ao Hotel Campo Maior', 'Os hóspedes agradecem. E eu também.'], ['Quiosque D. João I', 'ao Quiosque D. João I', 'Boa! Já tinha três pessoas à espera.']];
  for (let i = 0; i < D.length; i++) { const s = door(D[i][0]), q = near(s.x, s.z), mais = Math.round(metros(G, v, q) / 10.5 + 9); G.timer += mais; yield* goTo(G, q.x, q.z, { text: `Entrega ${i + 1} de ${D.length}: leva o café ${D[i][1]}.`, veh: v, r: 6.5 }); G.snd.sfx('door'); if (i < D.length - 1) G.hud.toast(`${D[i][0]}: ${D[i][2]}`, 'good'); }
  G.timerOn = false; yield* say(G, [{ who: D[3][0], t: D[3][2] }, S('quim', 'Já me ligaram todos a dizer bem. Quando quiseres mais, entra numa carrinha e carrega em J.')]);
}
function* treino(G) {
  yield* say(G, [S('toino', 'Tu aí! Tens cara de quem sabe rematar.'), S('eu', 'Jogava no recreio da escola.'), S('toino', 'Chega. Cinco golos em dois minutos. Corre com a bola, aponta com a câmara e remata com o botão esquerdo.')]);
  const b = G.balls.find(b => b.p === G.w.estadio.p), p = b.p, H = p.L / 2 - 1.2, P = G.P, s = Math.sign((P.x - p.x) * p.ux + (P.z - p.z) * p.uz) || 1; let n = 0; G.treino = s; G.onGolo = () => n++;
  Object.assign(b, { x: p.x + p.ux * s * (H - 14), z: p.z + p.uz * s * (H - 14), vx: 0, vy: 0, vz: 0, gol: 0 }); b.y = G.w.H(b.x, b.z) + .13; G.snd.sfx('apito'); G.timerOn = true; G.timer = 120; G.target = null; G.follow = null;
  try { while (n < 5) { G.objText = `Marca golos na baliza: ${n} de 5.`; G.target = { get x() { return b.x; }, get z() { return b.z; }, r: 1, c: '#ffffff' }; yield; if (G.timer <= 0) throw `Ficaste em ${n} de 5 golos.`; if (Math.hypot(P.x - p.x, P.z - p.z) > 130) throw 'Saíste do treino.'; } } finally { G.treino = 0; G.onGolo = null; G.target = null; }
  G.timerOn = false; G.snd.sfx('apito'); yield* say(G, [S('toino', 'Cinco! E o guarda-redes é dos bons.'), S('toino', 'A bola fica no campo. Vem jogar quando quiseres.')]);
}
// Volta: Humberto Delgado, Fonte Nova, Carvajais, Combatentes, bombeiros, estádio e meta na avenida, ao pé da Casita
const LOOP = [[178, -905], [98, -606], [-155, -325], [-366, -335], [-240, -215], [100, -163], [206, -112], [504, 64], [558, -234], [648, -373], [640, -455], [480, -487], [363, -403]];
function* corrida(G) {
  yield* say(G, [S('ze', 'Ouvi dizer que sabes guiar. Eu ouço muita coisa.'), S('ze', 'Uma volta à vila. Quem chegar primeiro fica com o M3.'), S('eu', 'E se eu perder?'), S('ze', 'Lavas-me a oficina até à Páscoa.')]);
  const CP = LOOP.map(([x, z]) => { const n = G.w.nearRoad(x, z, r => r.drive && r.w > 4.6 && r.cls !== 'track', 200), p = n.r.pts[n.i]; return { x: p.x, z: p.z }; }), R = []; let pts = []; for (let i = 0; i < CP.length - 1; i++) { const r = G.w.route(CP[i].x, CP[i].z, CP[i + 1].x, CP[i + 1].z); if (!r) continue; const nx = G.w.routePts(r, CP[i + 1].x, CP[i + 1].z, .4);
    // se o ponto calhou num beco, corta a ida e volta e passa o ponto para o cruzamento
    while (pts.length > 12 && nx.length > 4) { const e = pts[pts.length - 2]; let k = -1; for (let j = 1; j < 5 && j < nx.length; j++) if (dist(nx[j], e) < 3.4) k = j; if (k < 0) break; pts.pop(); nx.splice(0, k); CP[i] = { x: e.x, z: e.z }; } pts.push(...nx); }
  const a = pts[4], b = pts[9], h = Math.atan2(b.x - a.x, b.z - a.z), C = Math.cos(h), Sn = Math.sin(h), at = (s, f) => [a.x - C * s + Sn * f, a.z + Sn * s + Math.cos(h) * f], v = G.spawnVeh('falcao', ...at(1.6, -9), h, 0xe0a818), types = ['serie3', 'falcao', 'lebre']; v.tough = .15;
  types.forEach((t, i) => { const c = G.spawnVeh(t, ...at(i % 2 ? 1.6 : -1.6, i * 5.5 - 3), h); c.keep = true; c.driver = G.driver(); c.ai = { kind: 'race', route: pts.slice(8).map((p, j) => ({ x: p.x + Math.sin(j * .3 + i * 2) * .7, z: p.z })), go: false, max: 23 + i * 1.7 }; c.tough = .06; R.push(c); c.blip = '#e0245e'; });
  try {
    yield* board(G, v, 'Entra no BMW M3 (F).'); for (const s of ['3', '2', '1']) { G.hud.banner(s, '', 'count'); G.snd.tone(440, .2, 'square', .1); let t = .9; while (t > 0) { t -= yield; v.vx = v.vz = 0; } } G.hud.banner('Força!', ''); G.snd.tone(880, .5, 'square', .1); R.forEach(c => c.ai.go = true); G.line = pts;
    let pos = 1; for (let i = 1; i < CP.length; i++) yield* goTo(G, CP[i].x, CP[i].z, { r: 15, sp: 999, veh: v, text: `Ponto ${i} de ${CP.length - 1}.`, each() { const f = R.filter(c => c.ai && c.ai.kind === 'race' && c.ai.route.length < 4); pos = 1 + f.length; if (pos > 3 && i < CP.length - 1) throw 'Chegaram todos antes de ti.'; for (const c of R) if (c.ai) { const prog = pts.length - c.ai.route.length, mine = G.progress(pts, v); c.ai.max = clamp(21.5 + (mine - prog) * .1, 13, 27); } } });
    if (pos > 1) throw `Ficaste em ${pos}.º lugar.`; G.owned.add('falcao'); yield* say(G, [S('ze', 'Pronto, está bem. O M3 é teu. Fica guardado na MirandaCar, trata-o por senhor.')]);
  } finally { G.line = null; R.forEach(c => { c.keep = false; c.blip = null; c.ai = null; }); }
}

// ---------- Trabalhos: dá para repetir sem fim
export const JOBS = {
  taxi: { name: 'Taxista', go: ['Vai buscar o cliente.', 'Leva o cliente ao destino.'], pay: .09, base: 12, lines: ['À Praça, se faz favor, e sem buracos.', 'Ande lá que a minha irmã já tem a açorda na mesa.', 'Isto antes fazia-se a pé.', 'Conheço o seu pai. E o seu avô. E o cão do seu avô.', 'Se for pela muralha chega mais depressa.'] },
  carrinha: { name: 'Distribuidor de café', go: ['Carrega as sacas.', 'Entrega o café.'], pay: .085, base: 14, lines: ['Pese bem isso.', 'Finalmente! Já estava a beber chá.', 'Deixe à porta e não acorde o gato.'] },
  trator: { name: 'Apanha da azeitona', go: ['Vai buscar as caixas ao olival.', 'Leva a azeitona ao lagar.'], pay: .16, base: 25, lines: ['Este ano vem boa.', 'Cuidado com o reboque imaginário.', 'Azeite novo, pão quente. Não é preciso mais.'] },
};
export function* job(G, k) {
  const J = JOBS[k], v = G.veh; let n = 0; G.hud.toast(`Trabalho: ${J.name}. Carrega em J para largar.`);
  for (; ;) {
    const f = G.focus(), A = G.randomSpot(f, k === 'trator' ? 180 : 90, k === 'trator' ? 1000 : 330, k === 'trator'); const p = k === 'taxi' ? new Person(A.sx, A.sz) : null; if (p) { p.st = 'wait'; p.keep = true; G.peds.push(p); }
    try { yield* goTo(G, A.x, A.z, { veh: v, text: J.go[0], r: 6, sp: 2 }); } finally { if (p) p.gone = true; } G.snd.sfx('door'); const B = G.randomSpot(A, 220, 650), D = dist(A, B); G.timerOn = true; G.timer = 26 + D / (k === 'trator' ? 6 : 9.5); G.bubble(pick(J.lines)); const full = G.timer;
    yield* goTo(G, B.x, B.z, { veh: v, text: J.go[1], r: 6, sp: 2 }); n++; const pay = Math.round(J.base + D * J.pay + G.timer / full * 20 + n * 3); G.timerOn = false; G.addMoney(pay); G.hud.toast(`Serviço ${n} feito: mais ${pay} €`, 'good'); G.stats.jobs++; G.save();
    if (k === 'taxi') { const o = new Person(B.sx, B.sz); G.peds.push(o); }
  }
}
