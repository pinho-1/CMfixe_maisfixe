import { clamp, lerp, damp, wrap } from './util.js';

// Corrida e salto: curvas de movimento e o peso do corpo ao arrancar, travar, virar, saltar e cair.
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = Math.PI / 180;
// Curva fechada que passa por [momento 0 a 1, graus]
const curva = L => { const n = L.length, t = i => L[(i % n + n) % n][0] + Math.floor(i / n), v = i => L[(i % n + n) % n][1] * G, m = L.map((_, i) => (v(i + 1) - v(i - 1)) / (t(i + 1) - t(i - 1))); return u => { let i = n - 1; while (i > 0 && L[i][0] > u) i--; const h = t(i + 1) - t(i), x = (u - t(i)) / h, a = x * x, b = a * x; return v(i) * (2 * b - 3 * a + 1) + m[i] * h * (b - 2 * a + x) + v(i + 1) * (3 * a - 2 * b) + m[(i + 1) % n] * h * (b - a); }; };
// Ângulos de uma perna durante uma passada, a contar do momento em que o pé toca no chão. coxa: positivo é para a frente; joelho: dobra; pe: positivo é ponta para baixo
const TROTE = { coxa: curva([[0, 29], [.1, 21], [.22, 1], [.36, -19], [.46, -15], [.58, 6], [.72, 33], [.84, 40], [.93, 34]]), joelho: curva([[0, 15], [.1, 33], [.18, 37], [.28, 25], [.36, 20], [.46, 48], [.6, 98], [.7, 90], [.83, 46], [.93, 16]]), pe: curva([[0, -9], [.07, 0], [.2, 3], [.29, 20], [.37, 48], [.48, 72], [.62, 62], [.77, 22], [.9, -6]]) };
const SPRINT = { coxa: curva([[0, 37], [.1, 20], [.19, -5], [.285, -28], [.37, -25], [.5, 8], [.64, 54], [.76, 68], [.88, 54]]), joelho: curva([[0, 22], [.09, 36], [.16, 33], [.24, 20], [.285, 17], [.38, 58], [.5, 112], [.61, 108], [.76, 72], [.89, 26]]), pe: curva([[0, -3], [.05, 2], [.14, 8], [.21, 28], [.29, 58], [.4, 88], [.54, 84], [.7, 38], [.87, 0]]) };
// Distância da anca à sola para uma perna com estes ângulos (a e b são os comprimentos da coxa e da canela)
export const altura = (l, k, p, a, b) => a * Math.cos(l) + b * Math.cos(l + k) + .075 * Math.cos(p) + (p > 0 ? .145 : -.07) * Math.sin(p);
// Pose das pernas a correr. J vai de 0 (trote) a 1 (a fundo); am encurta a passada de quem anda curto; c dobra mais os joelhos ao cair
export function corrida(ph, J, a, b, am, c) {
  const u = ph / (2 * Math.PI) - Math.floor(ph / (2 * Math.PI)), d = lerp(.36, .285, J), perna = v => { const x = f => lerp(TROTE[f](v), SPRINT[f](v), J); return [-x('coxa') * am - c * .35, x('joelho') * lerp(1, am, .6) + c * .7, x('pe')]; }, h = v => altura(...perna(v), a, b);
  const p1 = perna(u), p2 = perna((u + .5) % 1), v = u % .5; // a anca segue a perna que está apoiada; entre apoios, o corpo vai no ar
  const w = (v - d) / (.5 - d), anca = v < d ? h(v) : lerp(h(d), h(0), w) + lerp(.032, .05, J) * 4 * w * (1 - w); return { p1, p2, anca, d };
}
// Andar: calcanhar primeiro, joelho que cede ao receber o peso, perna estendida a passar por baixo do corpo, ponta do pé a empurrar e joelho recolhido no ar
const PASSO = { coxa: curva([[0, 26], [.1, 21], [.22, 9], [.36, -3], [.5, -13], [.6, -7], [.72, 14], [.83, 27], [.93, 28]]), joelho: curva([[0, 5], [.08, 15], [.16, 19], [.28, 12], [.4, 6], [.5, 15], [.61, 41], [.71, 62], [.82, 40], [.92, 9]]), pe: curva([[0, -17], [.06, -4], [.12, 0], [.34, 1], [.44, 9], [.53, 27], [.62, 52], [.72, 40], [.84, 2], [.93, -15]]) };
export function passeia(ph, a, b, am) {
  const u = ph / (2 * Math.PI) - Math.floor(ph / (2 * Math.PI)), perna = v => [-PASSO.coxa(v) * am, PASSO.joelho(v) * lerp(.35, 1, Math.min(1, am)) * Math.min(1, am * 2.5), PASSO.pe(v) * am], p1 = perna(u), p2 = perna((u + .5) % 1); return { p1, p2, anca: Math.max(altura(...p1, a, b), altura(...p2, a, b)) };
}
// Valores a espaços iguais, de 0 a 1, ligados por uma curva suave
const chaves = (A, u) => { const n = A.length - 1, x = clamp(u, 0, 1) * n, i = Math.min(n - 1, x | 0), t = x - i, p = A[i], q = A[i + 1], m = i ? (q - A[i - 1]) / 2 : 0, o = i < n - 1 ? (A[i + 2] - p) / 2 : 0, a = t * t, c = a * t; return p * (2 * c - 3 * a + 1) + m * (c - 2 * a + t) + q * (3 * a - 2 * c) + o * (c - a); };
// Pose do corpo no ar. u: 0 ao largar o chão, 1 ao cair. corre: salto em corrida. f é a perna que larga à frente e t a que larga atrás:
// a meio do voo trocam, com o joelho recolhido a passar por baixo do corpo, e cai-se com a outra. Os braços trocam com elas.
const SALTO = {
  f: [[-.95, -1.5, -.95, .2, .12], [1.15, 1.62, .95, .7, 1.45], [.15, .2, .3, .9, 1.3]], t: [[.55, .72, .1, -.95, -.6], [.2, .85, 1.7, 1.1, .22], [1.0, 1.25, .8, .1, -.14]],
  af: [[.75, .85, .1, -.75, -.7], [-1.35, -1.25, -1.5, -1.75, -1.65], [.16, .34, .5, .36, .16]], at: [[-.7, -1.05, -.4, .55, .7], [-1.7, -1.75, -1.55, -1.3, -1.3], [.14, .34, .52, .4, .18]], lean: [.2, .05, .12, .24, .28], tw: [-.3, -.36, -.05, .32, .3] };
const PARADO = {
  f: [[.04, -.35, -1.12, -.9, -.34], [.06, .6, 1.62, 1.2, .5], [.85, .75, .45, .12, -.05]], t: [[.08, -.1, -.72, -.62, -.28], [.08, .5, 1.45, 1.05, .46], [.9, .85, .6, .25, 0]],
  af: [[-1.7, -2.15, -1.35, -.7, -.45], [-.75, -.95, -1.25, -1.15, -.85], [.12, .3, .52, .62, .46]], at: [[-1.55, -2.0, -1.2, -.62, -.4], [-.8, -1.0, -1.3, -1.2, -.9], [.14, .34, .58, .66, .48]], lean: [-.08, -.06, .2, .26, .2], tw: [0, .06, .1, .05, 0] };
export function voo(u, corre, g) { const S = corre ? SALTO : PARADO, o = { g }; for (const k in S) o[k] = Array.isArray(S[k][0]) ? S[k].map(A => chaves(A, u)) : chaves(S[k], u); return o; }
// Passos por segundo (em radianos). Agachado, os passos são mais curtos e seguidos
export const cadencia = (v, baixo) => v < .1 ? 0 : (v < 1.8 ? 3.6 + v * 1.75 : 6.75 + (v - 1.8) * .95) * (baixo ? 1.3 : 1);
// Pés de quem anda agachado: [frente, altura do tornozelo, inclinação] de cada pé. Parado, fica um pé à frente e o outro atrás, na ponta
export function furtivo(ph, v, len) {
  const d = lerp(.6, .5, sm(1.5, 3.1, v)), w = sm(.05, .7, v), E = Math.min(len * 1.22, v * d * 2 * Math.PI / Math.max(1, cadencia(v, 1))), pe = (u, z0, p0) => { let z, y = 0, p; if (u < d) { const t = u / d; z = lerp(.5, -.5, t) * E; p = t < .12 ? lerp(-.12, 0, t / .12) : .62 * sm(.55, 1, t); } else { const t = (u - d) / (1 - d); z = lerp(-.5, .5, sm(0, 1, t)) * E; y = .13 * Math.sin(Math.PI * t ** .85); p = lerp(.62, -.12, sm(.1, .9, t)); } z = lerp(z0, z + .04, w); y *= w; p = lerp(p0, p, w); return [z, y + .075 * Math.cos(p) + (p > 0 ? .145 : -.07) * Math.sin(p), p]; };
  const u = ph / (2 * Math.PI) - Math.floor(ph / (2 * Math.PI)); return [pe(u, .27 * len, 0), pe((u + .5) % 1, -.2 * len, .62)];
}

// ---------- jogador
// Velocidade com peso: arranca aos poucos, trava em mais tempo quando vai a fundo e curva a direito pela frente do corpo
export function anda(P, a, sp, m, dt, mira) {
  const v = Math.hypot(P.vx, P.vz), dif = m > .1 ? wrap(a - P.h) : 0; if (P.air) { // no ar também se muda de direção: o corpo roda e o balanço vai atrás; sem comando, segue o embalo
    if (m > .1) { if (!mira) P.h += dif * (1 - Math.exp(-6.5 * dt)); const q = Math.min(sp, Math.max(v, 2.8)); P.vx = damp(P.vx, Math.sin(a) * q, 3.8, dt); P.vz = damp(P.vz, Math.cos(a) * q, 3.8, dt); } else { const q = Math.exp(-.4 * dt); P.vx *= q; P.vz *= q; } return; }
  if (m > .1 && !mira) P.h += dif * (1 - Math.exp(-lerp(13, 7.5, sm(2, 6.5, v)) * dt)); if (P.agacha > .25 && !P.corre) sp *= .3;
  const alvo = sp * (mira ? 1 : clamp(.3 + .7 * Math.cos(dif), .22, 1)), k = m > .1 ? alvo > v ? lerp(9, 3.6, sm(2.5, 6, v)) : 7 : lerp(12, 6.5, sm(2, 6.5, v)), n = damp(v, m > .1 ? alvo : 0, k, dt);
  if (mira || v < .4) { const q = m > .1 ? alvo : 0; P.vx = damp(P.vx, Math.sin(a) * q, 11, dt); P.vz = damp(P.vz, Math.cos(a) * q, 11, dt); } else { const r = 1 - Math.exp(-14 * dt), x = P.vx / v, z = P.vz / v, h = m > .1 ? P.h : Math.atan2(x, z), X = lerp(x, Math.sin(h), r), Z = lerp(z, Math.cos(h), r), l = Math.hypot(X, Z) || 1; P.vx = X / l * n; P.vz = Z / l * n; }
  P.acel = damp(P.acel || 0, clamp((Math.hypot(P.vx, P.vz) - v) / Math.max(dt, .001) * .022, -.3, .2), 8, dt);
}
// Descer e levantar do agachamento, com uma mola: assenta um pouco abaixo e volta. O tronco vai à frente a descer e atrás a subir
export function baixa(P, dt) {
  const t = P.baixo ? 1 : 0, h = Math.min(dt, .04), w = t ? 12.5 : 11, z = t ? .7 : .95; P.vb = (P.vb || 0) + (w * w * (t - (P.baixa || 0)) - 2 * z * w * (P.vb || 0)) * h; P.baixa = Math.max(0, (P.baixa || 0) + P.vb * h); P.torso = damp(P.torso || 0, t, t ? 15 : 7.5, dt); if (!t && P.baixa < .006 && P.torso < .01) P.baixa = P.torso = P.vb = 0;
}
// Salto: agacha (mais parado, quase nada a correr), larga o chão, voa e dobra os joelhos ao cair
export function salta(P, pede, chao, dt, som) {
  const v = Math.hypot(P.vx, P.vz); if (pede && P.baixo) P.baixo = 0; else if (pede && !P.air && !P.prep && !(P.cai > .55)) { P.corre = v > 2.4 ? 1 : 0; P.dur = P.corre ? .07 : .2; P.prep = 1e-4; P.cai = 0; P.lado = Math.sin(P.phase) > 0 ? -1 : 1; }
  if (P.prep) { P.prep += dt; P.agacha = sm(0, 1, P.prep / P.dur) * (P.corre ? .45 : 1); if (P.prep >= P.dur) { P.prep = 0; P.vy = 4.7; P.air = 1; P.alto = P.y; } }
  if (P.air) { P.agacha = damp(P.agacha || 0, 0, 16, dt); P.vy -= 13 * dt; P.y += P.vy * dt; P.voo = clamp((4.7 - P.vy) / 9.4, 0, 1); if (P.y <= chao) { P.y = chao; P.air = 0; P.cai = 1; P.forca = clamp(-P.vy / 5.2, .5, 1.5); P.vy = 0; if (P.corre) P.phase = P.lado > 0 ? Math.PI : 0; som(); } } // cai com a perna que passou para a frente, para a corrida seguir sem saltos
  else { P.y = chao; if (P.cai > 0) { P.cai = Math.max(0, P.cai - dt / (P.corre ? .34 : .56)); const t = 1 - P.cai; P.agacha = Math.min(1.15, (t < .2 ? sm(0, .2, t) : 1 - sm(.2, 1, t)) * P.forca * (P.corre ? .6 : 1)); } else if (!P.prep) P.agacha = 0; }
}
// A disparar, o tronco fica virado para a mira e as pernas para onde se anda; para trás, os passos fazem-se ao contrário
export function pernas(P, mira, dt) {
  const v = Math.hypot(P.vx, P.vz); let r = 0; if (mira && v > .4) { r = wrap(Math.atan2(P.vx, P.vz) - P.h); if (Math.abs(r) > (P.re < 0 ? 1.4 : 1.75)) { P.re = -1; r = wrap(r + Math.PI); } else P.re = 1; } else P.re = 1; P.vira = damp(P.vira || 0, r, 11, dt); if (Math.abs(P.vira) < .005) P.vira = 0;
}
// Rolamento a mirar: u vai de 0 a 1. O corpo vira-se para onde rola, dá a volta e acaba outra vez virado para a mira. Se for para trás, rola de costas
const ROLA = .82, giro = wrap;
export function comecaRola(P, a, cam) { P.rola = 1e-3; P.rolaA = a; P.rolaT = Math.abs(giro(a - cam)) > 1.9 ? -1 : 1; P.recarga = 0; P.agacha = P.prep = P.cai = 0; }
export function rola(P, cam, dt) {
  const a = P.rola, u = P.rola = a + dt / ROLA; if (a < .84 && u >= .84) P.poseT = 0; if (u >= 1) { P.rola = 0; P.h = cam; return; }
  P.h = cam + giro(P.rolaA - cam + (P.rolaT < 0 ? Math.PI : 0)) * sm(0, .16, u) * (1 - sm(.76, 1, u)); const v = 4.6 * (1 - .6 * sm(.55, 1, u)); P.vx = damp(P.vx, Math.sin(P.rolaA) * v, 16, dt); P.vz = damp(P.vz, Math.cos(P.rolaA) * v, 16, dt); P.acel = 0;
}

// ---------- deitar e levantar: [momento, altura da anca, anca para a frente, inclinação do corpo, tronco, cabeça, pé esquerdo z e inclinação, pé direito z e inclinação, mãos à frente, mãos ao alto, peso das mãos]
// agacha-se, põe as mãos no chão, estica uma perna para trás e depois a outra, e baixa o peito até ficar nos cotovelos. A levantar faz o caminho ao contrário
const DEITA = [[0, 1, 0, 0, 0, 0, 0, 0, 0, 0, .3, .5, 0], [.2, .56, -.1, .12, .82, -.45, .12, 0, -.2, .55, .46, .14, .45], [.36, .50, -.04, .42, .82, -.7, .12, .1, -.52, .85, .56, .05, 1], [.56, .47, .0, .92, .38, -.75, -.5, .9, -.74, .95, .55, .05, 1], [.76, .30, .0, 1.26, .06, -.8, -.82, 1.05, -.86, 1.1, .56, .05, 1], [1, .175, 0, 1.5, -.36, -.92, -.9, 1.5, -.92, 1.5, .70, .055, 1]];
export function deitar(u) { let i = 0; while (i < DEITA.length - 2 && u > DEITA[i + 1][0]) i++; const a = DEITA[i], b = DEITA[i + 1], p = DEITA[i - 1] || a, q = DEITA[i + 2] || b, h = b[0] - a[0], x = clamp((u - a[0]) / h, 0, 1), x2 = x * x, x3 = x2 * x; return a.map((v, k) => { const m = p === a ? 0 : (b[k] - p[k]) / (b[0] - p[0]), n = q === b ? 0 : (q[k] - a[k]) / (q[0] - a[0]); return v * (2 * x3 - 3 * x2 + 1) + m * h * (x3 - 2 * x2 + x) + b[k] * (3 * x2 - 2 * x3) + n * h * (x3 - x2); }); }
