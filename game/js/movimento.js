import { clamp, lerp, damp, wrap } from './util.js';

// Corrida e salto: curvas de movimento e o peso do corpo ao arrancar, travar, virar, saltar e cair.
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = Math.PI / 180;
// Curva fechada que passa por [momento 0 a 1, graus]
const curva = L => { const n = L.length, t = i => L[(i % n + n) % n][0] + Math.floor(i / n), v = i => L[(i % n + n) % n][1] * G, m = L.map((_, i) => (v(i + 1) - v(i - 1)) / (t(i + 1) - t(i - 1))); return u => { let i = n - 1; while (i > 0 && L[i][0] > u) i--; const h = t(i + 1) - t(i), x = (u - t(i)) / h, a = x * x, b = a * x; return v(i) * (2 * b - 3 * a + 1) + m[i] * h * (b - 2 * a + x) + v(i + 1) * (3 * a - 2 * b) + m[(i + 1) % n] * h * (b - a); }; };
// Ângulos de uma perna durante uma passada, a contar do momento em que o pé toca no chão. coxa: positivo é para a frente; joelho: dobra; pe: positivo é ponta para baixo
const TROTE = { coxa: curva([[0, 29], [.1, 21], [.22, 1], [.36, -19], [.46, -15], [.58, 6], [.72, 33], [.84, 40], [.93, 34]]), joelho: curva([[0, 15], [.1, 33], [.18, 37], [.28, 25], [.36, 20], [.46, 48], [.6, 88], [.7, 82], [.83, 44], [.93, 16]]), pe: curva([[0, -9], [.07, 0], [.2, 3], [.29, 20], [.37, 48], [.48, 72], [.62, 62], [.77, 22], [.9, -6]]) };
const SPRINT = { coxa: curva([[0, 37], [.1, 20], [.19, -5], [.285, -28], [.37, -25], [.5, 8], [.64, 54], [.76, 68], [.88, 54]]), joelho: curva([[0, 22], [.09, 36], [.16, 33], [.24, 20], [.285, 17], [.38, 58], [.5, 112], [.61, 108], [.76, 72], [.89, 26]]), pe: curva([[0, -3], [.05, 2], [.14, 8], [.21, 28], [.29, 58], [.4, 88], [.54, 84], [.7, 38], [.87, 0]]) };
// Distância da anca à sola para uma perna com estes ângulos (a e b são os comprimentos da coxa e da canela)
export const altura = (l, k, p, a, b) => a * Math.cos(l) + b * Math.cos(l + k) + .075 * Math.cos(p) + (p > 0 ? .145 : -.07) * Math.sin(p);
// Pose das pernas a correr. J vai de 0 (trote) a 1 (a fundo); am encurta a passada de quem anda curto; c dobra mais os joelhos ao cair
export function corrida(ph, J, a, b, am, c) {
  const u = ph / (2 * Math.PI) - Math.floor(ph / (2 * Math.PI)), d = lerp(.36, .285, J), perna = v => { const x = f => lerp(TROTE[f](v), SPRINT[f](v), J); return [-x('coxa') * am - c * .35, x('joelho') * lerp(1, am, .6) + c * .7, x('pe')]; }, h = v => altura(...perna(v), a, b);
  const p1 = perna(u), p2 = perna((u + .5) % 1), v = u % .5; // a anca segue a perna que está apoiada; entre apoios, o corpo vai no ar
  const w = (v - d) / (.5 - d), anca = v < d ? h(v) : lerp(h(d), h(0), w) + lerp(.02, .035, J) * 4 * w * (1 - w); return { p1, p2, anca, d };
}
// Pose do corpo no ar. u: 0 ao largar o chão, 1 ao cair. corre: salto em corrida, com a perna g (1 ou -1) à frente
export function voo(u, corre, g) {
  const sobe = sm(0, .35, u), desce = sm(.5, .95, u), meio = sobe * (1 - desce), K = (a, b, c) => lerp(lerp(a, b, sobe), c, desce);
  const cor = { f: [K(-.75, -1.22, -.5), K(1.0, 1.28, .22), K(.1, .15, -.12)], t: [K(.5, .62, .05), K(.25, 1.0, 1.05), K(1.0, 1.25, .9)], lean: K(.16, .1, .2), af: [K(-.5, -1.05, -.45), K(-1.3, -.95, -1.1), K(.12, .4, .3)], at: [K(.6, .75, .35), K(-1.2, -.75, -1.0), K(.15, .5, .35)], tw: K(.25, .3, .1) };
  const par = { f: [K(0, -.78, -.34), K(.08, 1.12, .52), K(.75, .35, 0)], t: [K(.05, -.5, -.26), K(.1, .98, .46), K(.8, .5, .05)], lean: K(-.04, .16, .24), af: [K(-1.5, -.85, -.55), K(-.7, -.7, -.6), K(.1, .5, .35)], at: [K(-1.4, -.7, -.5), K(-.75, -.75, -.6), K(.1, .55, .38)], tw: 0 };
  const m = (x, y) => Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], corre)) : lerp(x, y, corre), o = {}; for (const k in cor) o[k] = m(par[k], cor[k]); o.meio = meio; o.g = g; return o;
}

// ---------- jogador
// Velocidade com peso: arranca aos poucos, trava em mais tempo quando vai a fundo e curva a direito pela frente do corpo
export function anda(P, a, sp, m, dt, mira) {
  const v = Math.hypot(P.vx, P.vz), dif = m > .1 ? wrap(a - P.h) : 0; if (P.air) { P.vx = damp(P.vx, Math.sin(a) * sp, 1.6, dt); P.vz = damp(P.vz, Math.cos(a) * sp, 1.6, dt); return; }
  if (m > .1 && !mira) P.h += dif * (1 - Math.exp(-lerp(13, 7.5, sm(2, 6.5, v)) * dt)); if (P.agacha > .25 && !P.corre) sp *= .3;
  const alvo = sp * (mira ? 1 : clamp(.3 + .7 * Math.cos(dif), .22, 1)), k = m > .1 ? alvo > v ? lerp(9, 3.6, sm(2.5, 6, v)) : 7 : lerp(12, 6.5, sm(2, 6.5, v)), n = damp(v, m > .1 ? alvo : 0, k, dt);
  if (mira || v < .4) { const q = m > .1 ? alvo : 0; P.vx = damp(P.vx, Math.sin(a) * q, 11, dt); P.vz = damp(P.vz, Math.cos(a) * q, 11, dt); } else { const r = 1 - Math.exp(-14 * dt), x = P.vx / v, z = P.vz / v, h = m > .1 ? P.h : Math.atan2(x, z), X = lerp(x, Math.sin(h), r), Z = lerp(z, Math.cos(h), r), l = Math.hypot(X, Z) || 1; P.vx = X / l * n; P.vz = Z / l * n; }
  P.acel = damp(P.acel || 0, clamp((Math.hypot(P.vx, P.vz) - v) / Math.max(dt, .001) * .022, -.3, .2), 8, dt);
}
// Salto: agacha (mais parado, quase nada a correr), larga o chão, voa e dobra os joelhos ao cair
export function salta(P, pede, chao, dt, som) {
  const v = Math.hypot(P.vx, P.vz); if (pede && !P.air && !P.prep && !(P.cai > .55)) { P.corre = v > 2.4 ? 1 : 0; P.dur = P.corre ? .06 : .14; P.prep = 1e-4; P.cai = 0; P.lado = Math.sin(P.phase) > 0 ? -1 : 1; }
  if (P.prep) { P.prep += dt; P.agacha = sm(0, 1, P.prep / P.dur) * (P.corre ? .45 : 1); if (P.prep >= P.dur) { P.prep = 0; P.vy = 4.7; P.air = 1; P.alto = P.y; } }
  if (P.air) { P.agacha = damp(P.agacha || 0, 0, 16, dt); P.vy -= 13 * dt; P.y += P.vy * dt; P.voo = clamp((4.7 - P.vy) / 9.4, 0, 1); if (P.y <= chao) { P.y = chao; P.air = 0; P.cai = 1; P.forca = clamp(-P.vy / 5.2, .5, 1.5); P.vy = 0; if (P.corre) P.phase = P.lado > 0 ? 0 : Math.PI; som(); } } // cai com o pé que ia à frente, para a corrida seguir sem saltos
  else { P.y = chao; if (P.cai > 0) { P.cai = Math.max(0, P.cai - dt / (P.corre ? .3 : .42)); const t = 1 - P.cai; P.agacha = Math.min(1.15, (t < .2 ? sm(0, .2, t) : 1 - sm(.2, 1, t)) * P.forca * (P.corre ? .6 : 1)); } else if (!P.prep) P.agacha = 0; }
}
