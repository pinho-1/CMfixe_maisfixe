// Acidentes e atropelamentos: quanto magoa um choque, quem vai lá dentro e quem é apanhado na rua.
import { rnd, clamp, dist } from './util.js';
import { parteUm } from './vehicles.js';
import { sangra } from './pistola.js';
import { desiste } from './montar.js';

const r2d = v => Math.round(v * 100) / 100;
// m: velocidade que o carro perdeu de repente, em m/s; prot: proteção do carro (vehicles.js), de 0 a 1.
// Num carro pequeno, bater a 50 km/h numa parede tira perto de um terço da vida e a 90 km/h mata; num jipe aguenta-se quase até aos 130.
export const danoChoque = (m, prot = 0) => m < 5.5 ? 0 : 1.1 * (m - 5) ** 1.7 * (1 - prot);
// apanhado a pé: a 30 km/h dói, a 65 km/h já ninguém se levanta
export const danoAtropelo = (sp, v) => sp ** 1.6 * (v?.t.bike ? .6 : 1) * (v?.ai || v?.driver?.fant ? .6 : 1);

// v bateu. de: o outro carro, se foi contra outro. Um choque dura vários quadros: conta só o pior deles
export function batida(G, v, m, de) {
  if (m < 5.5) return; if (de?.chase) m *= .7; if (v.chase) m *= .5; if (!(G.time - (v.btT ?? -9) < .7)) { v.btT = G.time; v.btM = 0; } if (m <= v.btM) return;
  const p = v.t.prot, n = danoChoque(m, p) - danoChoque(v.btM, p), d = v.driver; v.btM = m;
  if (!v.rem) for (const o of G.online.list) if (o.banco?.v === v) G.online.manda(o.idR, 'b', Math.round(m * 10) / 10);   // quem vai à boleia de outro computador sente o mesmo choque
  if (v === G.dentro) {
    G.shake = Math.min(1, Math.max(G.shake || 0, m * .06)); if (m > 7 && !v.rem && parteUm(v)) G.snd.sfx('vidro', .8);
    if (de?.driver?.jog) G.P.ultimo = { id: de.driver.idR, t: G.time }; G.hurt(n, de || v); if (v.t.bike && m > 6.5) cai(G, v);
  } else if (d && d !== G.P && !d.jog && !d.fant && !d.morto) {
    d.vidaC = (d.vidaC ?? 100) - n; const eu = de && de === G.dentro; if (v.t.bike && m > 6.5) { G.eject(v); G.ko(d, { x: d.x - v.ax, z: d.z - v.az }, 5); if (d.vidaC <= 0) d.morto = 1; } else if (d.vidaC <= 0) G.mataNoCarro(v); else return;
    if (eu) { if (d.vidaC <= 0) G.stats.ko++; G.crime(d.vidaC <= 0 ? 1.6 : .8); }
  }
}
// da mota vai-se pelo ar
function cai(G, v) {
  const P = G.P; if (G.veh === v) { G.veh = null; v.driver = null; v.thr = v.steer = 0; v.hand = 0; v.left = G.time; } else G.lugar = null; P.y = G.w.H(P.x, P.z, v.y) + .3; P.setPose('down'); P.kT = G.time; P.vx = v.ax * .75; P.vz = v.az * .75; P.ap = null; sangra(G, P, { x: P.x + v.ax, z: P.z + v.az }, .8);
}

// o meu carro contra jogadores a pé: quem conduz vê que lhes bateu e manda-lhes o recado; eles descontam a vida
export function atropela(G, v) {
  const sp = v.speed; if (sp < 4) return; for (const o of G.online.list) {
    if (o.car || o.banco || o.pose === 'down' || (o.hpS ?? 100) <= 0 || Math.abs(o.x - v.x) > 5 || Math.abs(o.z - v.z) > 5 || G.time - (o.atT ?? -9) < 1.3 || !G.carPush(v, o, .28)) continue;
    o.atT = G.time; G.online.manda(o.idR, 'r', r2d(sp), r2d(v.vx), r2d(v.vz), v.t.bike ? 1 : 0); G.snd.sfx('hit', 1); G.snd.sfx('crash', .25); G.shake = Math.min(.6, sp * .03); sangra(G, o, v, clamp(sp / 14, .4, 1.2)); v.vx *= .92; v.vz *= .92; G.crime(1.1); for (const q of G.peds) if (dist(q, o) < 16) G.scare(q, o);
  }
}
// fui apanhado por um carro. s: { sp, vx, vz, bike, id }
export function colhido(G, s) {
  const P = G.P; if (G.dentro || P.hp <= 0 || P.imune > G.time || G.time - (P.kT ?? -9) < 1) return; desiste(G); if (G.carta) G.sala.fechaCarta(); G.tel?.fecha(true); P.trepa = null; if (G.sitQ) { G.sitQ.p = null; G.sitQ = null; }
  P.ultimo = { id: s.id, t: G.time }; G.shake = .7; G.hurt(danoAtropelo(s.sp, s.bike ? { t: { bike: 1 } } : null), { x: P.x - s.vx, z: P.z - s.vz, vx: s.vx * 1.1, vz: s.vz * 1.1, t: 1 }, true); P.vx += rnd(-1, 1); P.vz += rnd(-1, 1);
}
