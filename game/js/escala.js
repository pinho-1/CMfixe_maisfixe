// Escalar muros e telhados, deitar-se no chão e render-se.
// O mundo (world.js) guarda a altura de cada muro; w.beira diz se há algum à frente a que se possa deitar a mão e w.chao o que se pisa, contando com muros e telhados.
import { clamp, lerp, damp, wrap } from './util.js';
import { sm } from './movimento.js';

const ALCANCE = 2.75, PENDURA = 1.93;   // até que altura se chega a saltar do chão; distância dos pés às mãos quando se está pendurado
// tenta deitar a mão a um muro na direção a. Devolve true se começou a subir
export function agarraMuro(G, a) {
  const P = G.P, noAr = P.air ? 1 : 0; if (P.trepa || P.nada || P.rola || P.deitado || G.busy) return false; const q = G.w.beira(P.x, P.z, a, P.y, noAr ? PENDURA + .35 : ALCANCE, noAr ? .35 : .5); if (!q) return false;
  const dh = q.top - P.y, baixo = dh < 1.25, h = Math.atan2(q.dx, q.dz); P.trepa = { ...q, t: 0, dur: baixo ? .62 : lerp(1.15, 1.45, clamp((dh - 1.25) / 1.4, 0, 1)), baixo, x0: P.x, y0: P.y, z0: P.z, h0: P.h, h }; P.air = P.vy = P.prep = P.cai = P.agacha = P.baixo = P.baixa = P.torso = P.recarga = 0; P.vx = P.vz = P.anim = 0; P.setPose('trepa'); return true;
}
export function trepa(G, dt) {
  const P = G.P, T = P.trepa, a = T.t; T.t += dt / T.dur; const u = Math.min(1, T.t), som = (t, k, v) => { if (a < t && u >= t) G.snd.sfx(k, v); }; if (P.pose !== 'trepa') { P.trepa = P.agarra = P.agarra2 = null; return; }
  const V = T.baixo ? lerp(.42, 1, u) : u, S = Math.sin(T.h), C = Math.cos(T.h), fx = T.x - S * (T.g + .3), fz = T.z - C * (T.g + .3), chega = T.baixo ? sm(0, .3, u) : sm(0, .16, u), yp = Math.max(T.y0, T.top - PENDURA), pux = sm(.3, .68, V), cima = sm(.64, .93, V);
  som(T.baixo ? .06 : .14, 'step'); som(.45, 'roca'); som(.92, 'step');
  P.x = lerp(lerp(T.x0, fx, chega), T.lx, cima); P.z = lerp(lerp(T.z0, fz, chega), T.lz, cima); P.y = lerp(lerp(lerp(T.y0, yp, chega), Math.max(T.y0, T.top - .92), pux), T.ly, sm(.62, .84, V)); P.h = T.h0 + wrap(T.h - T.h0) * sm(0, .15, u); P.tr = V;
  const w = sm(.02, T.baixo ? .2 : .14, u) * (1 - sm(.8, .93, V)), m = s => [T.x - S * (T.g - .07) + C * .23 * s, T.top + .03, T.z - C * (T.g - .07) - S * .23 * s]; P.agarra = { g: 1, alvo: m(1), w, polo: [.7, -.5, -.6] }; P.agarra2 = { g: -1, alvo: m(-1), w, polo: [-.7, -.5, -.6] };
  if (u >= 1) { P.trepa = P.agarra = P.agarra2 = null; P.setPose(null); P.cai = .6; P.forca = .7; P.corre = 0; if (T.salta) { P.air = 1; P.vy = .6; P.vx = S * 2.2; P.vz = C * 2.2; P.cai = 0; } }
}
// ---------- deitado
export function deita(G) {
  const P = G.P; if (P.deitado) { P.deitado = 0; return; } if (P.air || P.nada || P.trepa || P.rola || P.prep || P.pose && P.pose !== 'aim' && P.pose !== 'hands') return; if (P.pose === 'hands') P.setPose(null); P.deitado = 1; P.baixo = 0; G.snd.sfx('rola', .5);
}
export function noChao(G, dt) {
  const P = G.P; if (P.deitado && (P.air || P.nada || P.trepa || P.pose && P.pose !== 'aim')) P.deitado = 0; P.deita = damp(P.deita || 0, P.deitado ? 1 : 0, P.deitado ? 6.5 : 7.5, dt); if (P.deita < .01 && !P.deitado) P.deita = 0; if (P.deita > .995) P.deita = 1;
}
// 1 em pé; deitado passa-se muito mais despercebido, ainda mais com a carabina, que dispara de longe
export const vulto = P => P.deita > .7 ? P.arma === 3 ? .3 : .5 : 1;
// ---------- mãos no ar: larga a arma e deixa de ser alvo; a Guarda prende sem disparar
export function rende(G) {
  const P = G.P; if (P.pose === 'hands') { P.setPose(null); return; } if (P.air || P.nada || P.trepa || P.rola || P.pose && P.pose !== 'aim' && P.pose !== 'dance') return; P.deitado = P.baixo = 0; P.recarga = 0; G.slot = -1; G.weapon = 0; G.aimU = 0; G.keys.delete('Aim'); P.setPose('hands'); if (G.stars && !(G.time - (G.rendT ?? -99) < 8)) { G.rendT = G.time; G.bubble('Rendo-me! Não disparem!'); }
}
