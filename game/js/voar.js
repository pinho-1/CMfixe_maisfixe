// Voar: liga-se com a palavra escrita no menu de pausa. Espaço levanta voo e sobe, C desce, WASD para onde se olha, Shift depressa.
// No chão anda-se como sempre; pousar é descer até tocar nele (ou num telhado).
import { clamp, damp, wrap } from './util.js';
import { C as CAIA } from './caia.js';

const CIMO = 260;   // até que altura acima do chão
export function pousa(P) { if (!P.voa) return; P.voa = 0; P.picada = 0; P.vy = 0; if (P.pose === 'swim') P.setPose(null); }
// devolve true enquanto vai no ar, e então quem anda a pé não faz mais nada
export function voa(G, dt) {
  const P = G.P, w = G.w, K = G.keys, livre = !G.busy, sobe = livre && G.voar && K.has('Space'), desce = livre && K.has('KeyC') || !G.voar;
  if (!P.voa) {
    if (!G.voar || !livre || P.nada || P.ica || P.trepa || P.rola || P.deitado || G.sala.nivel || !G.hit('Space')) return false;
    P.voa = 1; P.mv = 3; P.air = P.prep = P.cai = P.agacha = P.baixo = P.baixa = 0; P.setPose(null); G.snd.sfx('step');
  }
  let [x, y] = G.axes(); if (!livre) x = y = 0; const m = Math.min(1, Math.hypot(x, y)), run = K.has('ShiftLeft') || K.has('ShiftRight'), a = G.camYaw + Math.atan2(-x, y), v = m > .1 ? m * (run ? 42 : 15) : 0;
  P.vx = damp(P.vx, Math.sin(a) * v, 4, dt); P.vz = damp(P.vz, Math.cos(a) * v, 4, dt); P.mv = damp(P.mv || 0, (sobe ? run ? 24 : 9 : 0) - (desce ? run ? 24 : 10 : 0), 5, dt); if (v) P.h += wrap(a - P.h) * (1 - Math.exp(-10 * dt));
  const y0 = P.y; P.y = Math.min(P.y + P.mv * dt, Math.max(P.y, w.H(P.x, P.z, P.y) + CIMO));
  // aos bocadinhos, para não atravessar paredes quando vai depressa
  const n = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vz) * dt / .25)); for (let i = 0; i < n; i++) { P.x += P.vx * dt / n; P.z += P.vz * dt / n; const h = w.push(P.x, P.z, .32, P.y + .2); P.x = h.px; P.z = h.pz; }
  CAIA.limita(P, 20, w); P.setPose(v ? 'swim' : null); P.picada = damp(P.picada || 0, v ? clamp(-P.mv * .05, -.7, .7) : 0, 5, dt); P.anim = 0; P.air = 0; P.vy = 0; P.alto = P.y;
  const g = w.chao(P.x, P.z, Math.max(P.y, y0)), A = CAIA.on && (P.x < w.x0 || CAIA.leste.em(P.x, P.z)) ? CAIA.agua(P.x, P.z) : null;
  if (P.y <= g + .02) { P.y = g; if (P.mv <= 0 && !sobe) { pousa(P); return false; } P.mv = Math.max(0, P.mv); }
  if (A && P.y < A.y + .15) { if (desce) { P.y = A.y + .15; pousa(P); return false; } P.y = A.y + .15; P.mv = Math.max(0, P.mv); }
  return true;
}
