// A patrulha: persegue, trava, para, e só com o carro parado é que os guardas saem, um por cada porta. A pé correm atrás de quem fugiu ou disparam (copWalk em game.js).
// Se a pessoa se afasta, voltam ao carro, entram e a perseguição continua. v.ai: { kind: 'cop', para: 1 a travar, out: 1 com gente cá fora }. v.driver vai ao volante e v.colega ao lado.
import { dist, pick, clamp } from './util.js';
import { desce, sobe, agente, larga, portaDe } from './montar.js';

const vivo = p => !p.gone && !p.morto && p.st === 'cop', meus = (G, v) => G.peds.filter(p => p.car === v && vivo(p));
const farda = (G, p, v) => { p.st = 'cop'; p.hp = 70; p.car = v; p.look = G.COP; p.back = null; p.leaving = 0; p.bt = 0; p.cd = 1.1; p.route = []; p.vx = p.vz = 0; p.tomba = 0; };
// põe cá fora quem está no lugar n; se as duas portas estiverem encostadas a uma parede, aparece ao lado do carro
function sai(G, v, n) {
  const p = n ? v.colega : v.driver; if (n) v.colega = null; else v.driver = null; farda(G, p, v); G.peds.push(p); if (!desce(G, v, p, n)) { const s = n ? -1 : 1, h = G.w.push(v.x + Math.cos(v.h) * s * 1.7, v.z - Math.sin(v.h) * s * 1.7, .32, v.y + .3); p.x = h.px; p.z = h.pz; p.y = G.w.H(p.x, p.z, v.y); p.h = v.h; p.setPose(null); }
}
// devolve true enquanto o carro está parado por causa disto
export function patrulha(G, v, dt) {
  const f = G.focus(), d = dist(v, f), A = v.ai, foge = G.dentro ? f.speed : 0;
  if (!A.out) {
    A.tapa = v.speed < .9 && A.lento < 1.2 ? (A.tapa || 0) + dt : 0;   // tapado por outra patrulha: param ali mesmo
    if (!(G.stars && (A.para ? d < 33 && foge < 5.5 : foge < 2.5 && (d < 13 && v.speed < 13 || d < 32 && A.tapa > .7)))) { A.para = 0; A.pt = 0; return false; }
    A.para = 1; const s = Math.abs(v.v); v.steer *= .9; v.thr = s > .9 ? -Math.sign(v.v) : 0; v.hand = s > .9 ? 0 : 1; A.pt = v.speed < .3 && !v.air ? (A.pt || 0) + dt : 0; if (A.pt > .2) { A.out = 1; A.disse = 0; } return true;
  }
  v.thr = v.steer = 0; v.hand = 1; const m = meus(G, v), longe = !G.stars || d > 38 || foge > 7 && d > 16;
  if (longe) { for (const p of m) if (!p.back && !p.dc && p.pose !== 'down') { p.back = v; p.bt = 0; } }
  else {
    if (d < 26) for (const p of m) if (p.back && !p.dc) p.back = null;
    if (v.speed < .5 && !v.tranca && !v.porta && !v.cp) { if (v.driver && !v.driver.morto) { sai(G, v, 0); return true; } if (v.colega) { sai(G, v, 1); return true; } }
  }
  if (m.some(p => p.pose !== 'down' || p.dc)) return true; if (longe && v.driver && !v.tranca) { if (G.stars) { A.out = A.para = A.pt = 0; } return !G.stars; }
  if (!v.driver && !v.colega && !m.length) { v.ai = null; v.siren = 0; v.left = G.time; } return true;   // já não há quem o conduza
}
// a caminho do carro. Devolve a velocidade; p.rumo é para onde vai
export function volta(G, p, dt) {
  const v = p.back; if (!G.cars.includes(v) || v.ai?.kind !== 'cop' || v.hp <= 0 || v.cp) { p.back = p.car = null; if (!G.stars) p.leaving = 0; return 0; }
  const n = v.driver || v.tranca && v.tranca !== p && v.tranca.dc?.n === 0 && ['abre', 'entra'].includes(v.tranca.dc.fase) ? 1 : 0; p.bt += dt; if (n && v.colega) { p.gone = 1; return 0; } const { s, em } = portaDe(G, v, p, n), D = Math.hypot(em[0] - p.x, em[1] - p.z); p.rumo = Math.atan2(em[0] - p.x, em[1] - p.z); if (D < .6 && !v.tranca && !v.porta) { p.anim = 0; sobe(G, v, p, n, s); return 0; } if (p.bt > 9 && D < 6 && !v.tranca) { senta(G, p, v, n); return 0; } if (p.bt > 22) p.gone = 1; return D > .5 ? Math.min(5.2, 1.5 + D * 2.5) : 0;
}
function senta(G, p, v, n) { larga(p); const i = G.peds.indexOf(p); if (i >= 0) G.peds.splice(i, 1); p.st = null; p.back = null; p.agarra = null; p.setPose(null); p.anim = 0; if (n) v.colega = p; else v.driver = p; }
// a meio de entrar ou sair
export function porta(G, p, dt) {
  const { v, n } = p.dc, r = agente(G, p, dt); if (r === 'dentro') senta(G, p, v, n); else if (r === 'fora') { p.back = null; if (G.stars && v.ai && !v.ai.disse) { v.ai.disse = 1; G.bubble(pick(['Alto! É a Guarda!', 'Documentos, se faz favor!', 'Parado aí!']), p); } }
}
// abranda para não levar os colegas à frente
export function cuidado(G, v) { const S = Math.sin(v.h), C = Math.cos(v.h), g = 4 + v.speed * .8; let m; for (const p of [...G.peds, ...G.cars]) { if (p === v || (p.t ? !p.t.cop : p.st !== 'cop' || p.pose === 'down')) continue; const x = p.x - v.x, z = p.z - v.z; if (Math.abs(x) > 24 || Math.abs(z) > 24) continue; const f = x * S + z * C, l = Math.abs(x * C - z * S), r = p.t ? p.t.half + .6 : .4; if (f > 0 && f < g + r && l < v.t.w / 2 + (p.t ? .8 : .7)) m = Math.min(m ?? 99, Math.max(0, (f - v.t.half - r - 1.2) * 1.1)); } if (v.ai) v.ai.lento = m; return m; }
// o colega não fica dentro de um carro que já não é da patrulha
export function colega(G, v) { if (!v.colega || v.ai && v.ai.kind !== 'morto' || v.speed > .6 || v.tranca || v.porta) return; if (G.mont?.v === v || G.veh === v) { const p = v.colega; v.colega = null; farda(G, p, v); G.peds.push(p); const h = G.w.push(v.x - Math.cos(v.h) * 1.7, v.z + Math.sin(v.h) * 1.7, .32, v.y + .3); p.x = h.px; p.z = h.pz; p.y = G.w.H(p.x, p.z, v.y); p.h = v.h; p.car = null; } else { const p = v.colega; sai(G, v, 1); p.car = null; } }
