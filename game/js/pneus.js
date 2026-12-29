// Pneus furados. Enquanto os pneus estão bons os carros andam como sempre (step em vehicles.js); com um furado, passa a contar cada roda por si, com as contas da dinâmica de veículos:
// - a carga em cada roda, que muda a travar e a curvar conforme a altura do centro de massa;
// - o ângulo de deriva de cada roda e a força lateral que daí vem (curva de Pacejka simplificada), limitada pelo atrito que a roda tem disponível (elipse de aderência);
// - a resistência ao rolamento, que num pneu vazio é mais de dez vezes maior e puxa o carro para esse lado.
// Daí sai o resto sem mais regras: à frente, foge para o lado do furo e deixa de virar; atrás, a traseira solta-se e, a partir de certa velocidade, roda sobre si. De lado em terra, a jante crava-se e o carro capota.
// Rodas: 0 e 1 à frente, 2 e 3 atrás; as ímpares são as do lado esquerdo (+x). v.fu: máscara dos furados, v.pr: pressão de cada um (1 a 0), v.jt: metros andados em vazio, v.ja: máscara dos que já perderam a borracha.
import { clamp, lerp, damp, rnd } from './util.js';

const G0 = 9.8, NOME = ['da frente direito', 'da frente esquerdo', 'de trás direito', 'de trás esquerdo'], tem = (m, k) => m >> k & 1;
export const NOME_PNEU = (t, k) => t.bike ? k < 2 ? 'da frente' : 'de trás' : NOME[k];
// de: segundos até ficar em vazio. Um pneu em andamento que leva um tiro rebenta: a lona rasga-se e fica sem ar num instante.
// c.sb: o solavanco do rebentamento, de 1 a 0 em segundo e meio: a roda fica atravessada, trava muito mais e o volante quase não manda
export function fura(v, k, de = 3) { if (v.t.bike) k &= 2; if (tem(v.fu, k)) { v.pd[k] = Math.min(v.pd[k], de); return false; } v.fu = (v.fu || 0) | 1 << k; (v.pr ||= [1, 1, 1, 1])[k] = .92; (v.pd ||= [3, 3, 3, 3])[k] = de; (v.jt ||= [0, 0, 0, 0])[k] = 0; v.sb = v.speed > 4 ? 1 : 0; v.sbk = k; if (v.t.bike && v.speed > 10) v.ab = .5; if (!v.wy) v.wy = v.yaw || 0; v.wake = 1; return true; }
export function remenda(v) { v.fu = v.ja = 0; v.pr = v.jt = v.pd = null; v.cp = v.cw = v.wy = 0; v.wake = 1; }
// o que se grava e o que vai pela rede
export const poePneus = (v, fu, ja) => { fu &= 15; ja &= fu; if ((v.fu || 0) === fu && (v.ja || 0) === ja) return; const de = v.fu || 0; v.fu = fu; v.ja = ja; v.pr = [0, 1, 2, 3].map(k => tem(fu, k) ? tem(de, k) ? v.pr?.[k] ?? 0 : .05 : 1); v.pd = [1, 1, 1, 1]; v.jt = [0, 1, 2, 3].map(k => tem(ja, k) ? 1e4 : 0); v.wake = 1; };
export const esvazia = (v, dt) => { if (v.fu) for (let k = 0; k < 4; k++) if (tem(v.fu, k)) v.pr[k] = Math.max(0, v.pr[k] - dt / v.pd[k]); };
// quanto desce cada canto: o pneu achata, e sem borracha fica-se na jante
const desce = (v, k) => tem(v.fu, k) ? v.t.wh[k >> 1][2] * (tem(v.ja, k) ? .29 : .17 * (1 - v.pr[k])) : 0;
export const cantos = v => { const [a, b, c, d] = [0, 1, 2, 3].map(k => desce(v, k)); if (v.t.bike) return { y: -(a + c) / 2, p: (a - c) / (v.t.half * 2.2), r: 0 }; const T = v.t.w - .18, L = v.t.wh[0][1] - v.t.wh[1][1]; return { y: -(a + b + c + d) / 4, p: (a + b - c - d) / 2 / L, r: (a + c - b - d) / 2 / T }; };

// tudo por quilo de carro, por isso a massa não aparece. v, u: velocidade para a frente e para a direita; w: rotação para a direita
export function rodas(c, dt, th) {
  const t = c.t, a = t.wh[0][1], b = -t.wh[1][1], L = a + b, T = t.w - .18, hc = (t.cab?.[0]?.[5] || 1.4) * .385, k2 = a * b * 1.05 + .15, M4 = t.cara === 'alta' || c.type === 'ceifeira' ? 3 : ['falcao', 'aguia', 'lobo'].includes(c.type) ? 2 : 1, n = Math.max(1, Math.ceil(dt / .004)), e = dt / n, mole = c.rough ? 1 : 0;
  let w = c.wy || 0, X = c.vx, Z = c.vz, h = c.h, ax = c.fax || 0, ay = c.fay || 0, desl = 0, tomba = 0, v = 0, u = 0; const puxa = [0, 1].reduce((s, k) => s + (tem(c.fu, k) ? (k ? -1 : 1) * (1 - c.pr[k]) : 0), 0), sl = [0, 0, 0, 0];
  c.sac = (c.sac || rnd(9)) + dt; const sac = Math.sin(c.sac * 4.1) * .6 + Math.sin(c.sac * 7.3 + 2) * .5 + Math.sin(c.sac * 1.7 + 4) * .5;
  for (let i = 0; i < n; i++) {
    const fx = Math.sin(h), fz = Math.cos(h); v = X * fx + Z * fz; u = -X * fz + Z * fx; const av = Math.abs(v), sp = Math.hypot(v, u), sb = c.sb || 0, vv = Math.min(1, av / 9), lado = c.sbk & 1 ? -1 : 1, ang = c.st * .6 / (1 + av * .045) * (1 - .65 * sb) + puxa * (.05 + (c.sbk < 2 ? .22 * sb : 0)) * vv, atr = c.sbk > 1 ? -lado * .13 * sb * vv : 0; if (sb) c.sb = Math.max(0, sb - e / 1.5);
    const trava = th * v < -.5 ? 13 : 0, puxao = trava ? 0 : th * t.acc * (th < 0 ? .7 : 1) * Math.max(0, 1 - av / (th < 0 ? 9 : t.max * (mole ? .62 : 1))), motor = !th ? c.driver ? 1.6 : 5 : 0;
    const Nf = G0 * b / L - ax * hc / L, Nr = G0 * a / L + ax * hc / L, dN = ay * hc / T; let Fx = -.12 * v - (mole ? .25 * v : 0), Fy = 0, Mz = 0; const cap = [];
    for (let k = 0; k < 4; k++) { const f = k < 2, esq = k & 1, N = Math.max(0, (f ? Nf : Nr) / 2 + (esq ? .5 : -.5) * dN), p = tem(c.fu, k) ? c.pr[k] : 1, ja = tem(c.ja, k); cap.push({ N, p, ja, mu: (ja ? mole ? .8 : .42 : lerp(.52, 1.12, p) * (mole ? .72 : 1)), B: ja ? 3 : lerp(1.9, 10, p), cr: (ja ? mole ? .4 : .1 : lerp(mole ? .26 : .17, .012, p)) + (k === c.sbk ? .4 * (c.sb || 0) : 0) }); }
    for (let k = 0; k < 4; k++) {
      const f = k < 2, q = cap[k], px = f ? a : -b, py = (k & 1 ? -1 : 1) * T / 2, d = f ? ang : atr, cd = Math.cos(d), sd = Math.sin(d), vf = v - w * py, vr = u + w * px, vl = vf * cd + vr * sd, vs = -vf * sd + vr * cd, al = Math.atan2(vs, Math.abs(vl) + .6); sl[k] = Math.abs(vs);
      // de lado em chão mole, a roda faz um rego e agarra-se; a jante crava-se ainda mais
      let mu = q.mu; const crava = mole && Math.abs(vs) > 4 && sp > 6; if (crava) mu = q.ja ? 2.3 : 1.55; const lim = mu * q.N; let Fl = 0;
      const mot = M4 === 3 || M4 === (f ? 1 : 2), par = cap[k ^ 1]; if (mot && puxao) Fl += Math.sign(puxao) * Math.min(Math.abs(puxao) / (M4 === 3 ? 4 : 2), par.mu * par.N, lim * .95);   // diferencial aberto: as duas rodas do eixo só levam o que a pior aguenta
      const r = Math.min(1, Math.abs(vl) / .4) * Math.sign(vl); Fl -= r * (q.cr * q.N * (1 + (q.p < .4 ? .5 * Math.sin(c.spin / t.wh[f ? 0 : 1][2] + k) : 0)) + (mot || !c.driver ? motor / (M4 === 3 || !c.driver ? 4 : 2) : 0) + Math.min(trava * (f ? .31 : .19), lim * .9));
      let Fs; if (c.hand && !f) { const l = Math.hypot(vl, vs) || 1, m = Math.min(1, l / .5); Fl = -lim * .85 * vl / l * m; Fs = -lim * .85 * vs / l * m; } else { Fl = clamp(Fl, -lim, lim); Fs = -lim * Math.sin(1.4 * Math.atan(q.B * al)) * Math.sqrt(Math.max(.05, 1 - (Fl / lim || 0) ** 2)); }
      if (q.p < .4 && !q.ja) Fs += q.N * .3 * Math.min(1, sp / 14) * sac;   // a borracha solta dobra para um lado e para o outro
      const X1 = Fl * cd - Fs * sd, Y1 = Fl * sd + Fs * cd; Fx += X1; Fy += Y1; Mz += px * Y1 - py * X1;
    }
    { const s = c.w.T0(c.x + fx, c.z + fz) - c.w.T0(c.x - fx, c.z - fz); if (av > .3 || th) Fx -= s * 2.6; }
    ax += (Fx - ax) * Math.min(1, e * 12); ay += (Fy - ay) * Math.min(1, e * 12); if (Math.abs(ay) * hc > G0 * T / 2) tomba += e;
    if (sp < .35 && !th && Math.abs(w) < .3) { X = Z = w = 0; ax = ay = 0; } else { X += (fx * Fx - fz * Fy) * e; Z += (fz * Fx + fx * Fy) * e; w += Mz / k2 * e; w *= 1 - .25 * e; h -= w * e; }
    desl = Math.max(desl, Math.abs(u));
  }
  const fx = Math.sin(h), fz = Math.cos(h); v = X * fx + Z * fz; u = -X * fz + Z * fx; Object.assign(c, { h, vx: X, vz: Z, wy: w, yaw: w, fax: ax, fay: ay, skid: Math.max(Math.abs(u), ...sl.map(x => x * .6)) });
  for (let k = 0; k < 4; k++) if (tem(c.fu, k) && !tem(c.ja, k) && c.pr[k] < .2) { c.jt[k] += Math.abs(v) * dt * (.6 + Math.abs(v) / 18) + sl[k] * dt * 2; if (c.jt[k] > 420) { c.ja = (c.ja || 0) | 1 << k; c.solta = k; } }
  // já não cai só para um lado: começa a capotar para onde ia a deslizar
  if (tomba > dt * .8 && Math.abs(u) > 3.5) { c.tb = (c.tb || 0) + dt; if (c.tb > .1) { c.cp = Math.sign(u) * .12; c.cw = Math.sign(u) * clamp(Math.abs(u) * .3, 1.4, 3.4); c.tb = 0; } } else c.tb = Math.max(0, (c.tb || 0) - dt);
  return [v, u];
}

// ---------- capotar. c.cp: ângulo (positivo para a direita), c.cw: rapidez. O carro é um contorno que rola no chão: a altura do centro de massa em cada ângulo diz se cai para um lado ou para o outro
const contorno = t => { const W = t.w / 2, c = t.cab?.[0], H = c ? c[5] : 1.4; return [[-W, .1], [W, .1], [W * 1.02, c ? c[4] : 1], [W * (c?.[7] ?? .76), H], [-W * (c?.[7] ?? .76), H], [-W * 1.02, c ? c[4] : 1]]; };
export const levanta = (t, cp) => { const S = Math.sin(cp), C = Math.cos(cp); let m = 0, i = 0, b = Infinity; contorno(t).forEach(([x, y], k) => { const q = x * S + y * C; if (q < b) { b = q; i = k; } }); m = cp ? -b + .1 * Math.abs(Math.cos(cp / 2)) : 0; return [m, i]; };
const altCm = (t, cp) => levanta(t, cp)[0] + (t.cab?.[0]?.[5] || 1.4) * .385 * Math.cos(cp);
export function capota(c, dt) {
  const t = c.t, fx0 = Math.sin(c.h), fz0 = Math.cos(c.h); let v = c.vx * fx0 + c.vz * fz0, u = -c.vx * fz0 + c.vz * fx0; c.h -= (c.wy || 0) * dt; c.wy = damp(c.wy || 0, 0, 1.6, dt); c.yaw = c.wy; const n = Math.ceil(dt / .004), e = dt / n, sp = Math.hypot(v, u), mu = c.rough ? .75 : .5;
  if (c.cw) for (let i = 0; i < n; i++) {
    const y = altCm(t, c.cp), g = -(altCm(t, c.cp + .01) - altCm(t, c.cp - .01)) / .02 * G0, at = Math.abs(u) > .4 ? Math.sign(u) * mu * G0 * y : 0, q = levanta(t, c.cp)[1]; c.cw += (g + at) / 1.35 * e; c.cw *= 1 - .35 * e; c.cp += c.cw * e; u -= Math.sign(u) * Math.min(Math.abs(u), mu * G0 * e * .8);
    if (Math.abs(c.cw) < .6 && Math.abs(u) < 1.2 && altCm(t, c.cp + .07) > y && altCm(t, c.cp - .07) > y) { c.cw *= 1 - 9 * e; if (Math.abs(c.cw) < .08) { c.cw = 0; c.cp = Math.atan2(Math.sin(c.cp), Math.cos(c.cp)); if (Math.abs(c.cp) < .3) c.cp = 0; break; } }
    if (levanta(t, c.cp)[1] !== q) { const m = Math.abs(c.cw); c.cw *= .74; c.bate = Math.max(c.bate || 0, m * 3); if (m < .55 && Math.abs(u) < 1.2) { c.cw = 0; c.cp = Math.atan2(Math.sin(c.cp), Math.cos(c.cp)); if (Math.abs(c.cp) < .3) c.cp = 0; break; } }
  }
  v -= Math.sign(v) * Math.min(Math.abs(v), mu * G0 * Math.abs(v) / (sp || 1) * dt); if (!c.cw) u -= Math.sign(u) * Math.min(Math.abs(u), mu * G0 * dt); const fx = Math.sin(c.h), fz = Math.cos(c.h); c.vx = fx * v - fz * u; c.vz = fz * v + fx * u; c.skid = Math.min(6, sp); return [v, u];
}
export const virado = v => !!v.cp && !v.cw;

// ---------- motas: com um pneu vazio a direção abana cada vez mais; acima de certa velocidade já não se segura
export function abana(c, dt, th) { // devolve quanto roda a mais, e marca a queda
  const f = tem(c.fu, 0) ? 1 - c.pr[0] : 0, r = tem(c.fu, 2) ? 1 - c.pr[2] : 0, s = Math.abs(c.v), k = f * 1.5 + r; c.ab = clamp((c.ab || 0) + (s > (f ? 9 : 14) ? k * (s - (f ? 9 : 14)) * .045 : -1.2) * dt, 0, 1); if (c.ab >= 1) { c.ab = 0; c.perde = 1; } return Math.sin(c.spin * 1.6) * (.12 + 1.5 * c.ab) * k * Math.min(1, s / 7);
}

// ---------- o que se vê, ouve e sente
export function marcas(G, v, dt) {
  if (v.rem) esvazia(v, dt);
  const d = Math.hypot(v.x - G.focus().x, v.z - G.focus().z), me = v === G.dentro; if (d > 80 || !v.fu) return; const s = v.speed, M = v.mat.elements, em = k => { const [, z, r] = v.t.wh[k >> 1], x = v.t.bike ? 0 : (k & 1 ? 1 : -1) * (v.t.w / 2 - .09); return [0, 1, 2].map(i => M[i] * x + M[4 + i] * r * .15 + M[8 + i] * z + M[12 + i]); };
  if (v.solta !== undefined) { const [x, y, z] = em(v.solta); G.rasto.bocados(G, x, y + .1, z, v.vx, v.vz, 16, 2.6, [0, 0], 1.7); v.solta = undefined; }   // a borracha solta-se toda e fica-se na jante
  if (!v.cp && !v.air) for (let k = 0; k < 4; k++) { if (!tem(v.fu, k)) continue; if (tem(v.ja, k)) { if (s > 2.5 && Math.random() < Math.min(.95, s * .09)) { const [x, y, z] = em(k); for (let i = 0; i < 3; i++) G.glow.emit({ x, y: y + .02, z, vx: -v.vx * .15 + rnd(-1.6, 1.6), vy: rnd(.4, 2.6), vz: -v.vz * .15 + rnd(-1.6, 1.6), g: 9, life: rnd(.2, .5), s: rnd(.05, .1), r: 1, gg: .72, b: .25 }); } }
    else if (v.pr[k] < .4 && s > 4 && Math.random() < s * dt * .45) { const [x, y, z] = em(k); G.rasto.bocados(G, x, y + .05, z, v.vx, v.vz, 1, 1.7); } else if (v.pr[k] < .4 && s > 5 && Math.random() < s * .012) { const [x, y, z] = em(k); G.smoke.emit({ x, y: y + .1, z, vx: rnd(-1, 1), vy: rnd(.6, 2.2), vz: rnd(-1, 1), g: 7, life: rnd(.4, .8), s: rnd(.05, .13), a: .95, r: .04, gg: .04, b: .045 }); } }
  if (me) { const m = s * .012 * (v.ja ? 1.3 : 1); G.shake = Math.max(G.shake || 0, Math.min(.28, m)); if (s > 1.5 && !v.cp && (v.flT = (v.flT || 0) - dt * s) < 0) { v.flT = 2; G.snd.sfx(v.ja ? 'jante' : 'borracha', clamp(s / 16, .15, 1)); } }
}
export function estoira(G, v, k, de) {
  const [, z, r] = v.t.wh[k >> 1], x = v.t.bike ? 0 : (k & 1 ? 1 : -1) * v.t.w / 2, S = Math.sin(v.h), C = Math.cos(v.h), X = v.x + C * x + S * z, Z = v.z - S * x + C * z, d = Math.hypot(X - G.focus().x, Z - G.focus().z); if (d < 90) G.snd.sfx(de < .5 ? 'estoiro' : 'pneu', clamp(1.2 - d / 60, .08, 1));
  { const l = v.t.bike ? 0 : Math.sign(x), sp = Math.min(1, v.speed / 14), L = [C * l, -S * l]; G.rasto.bocados(G, X, v.y + r, Z, v.vx, v.vz, 20, 2.3 + 1.4 * sp, L);   // lascas de piso para o lado de fora, pó preto e uma baforada de ar
    for (let i = 0; i < 26; i++) { const a = rnd(6.283), e = rnd(1, 5); G.smoke.emit({ x: X, y: v.y + r, z: Z, vx: v.vx * .6 + Math.cos(a) * e + L[0] * 2, vy: rnd(-.5, 4), vz: v.vz * .6 + Math.sin(a) * e + L[1] * 2, g: 9, drag: .6, life: rnd(.35, .9), s: rnd(.05, .13), a: 1, r: .03, gg: .03, b: .034 }); }
    for (let i = 0; i < 7; i++) G.smoke.emit({ x: X, y: v.y + r * .7, z: Z, vx: v.vx * .5 + rnd(-1.2, 1.2) + L[0] * 1.5, vy: rnd(.2, 1.2), vz: v.vz * .5 + rnd(-1.2, 1.2) + L[1] * 1.5, drag: 1.8, life: rnd(.6, 1.2), s: .3, grow: 1.7, a: .42, r: .2, gg: .2, b: .21 }); if (v === G.dentro) G.shake = Math.max(G.shake || 0, .75); }
  for (let i = 0; i < 9; i++) G.smoke.emit({ x: X, y: v.y + r, z: Z, vx: (v.t.bike ? 0 : C * Math.sign(x) * 2) + rnd(-1, 1), vy: rnd(0, 1.2), vz: (v.t.bike ? 0 : -S * Math.sign(x) * 2) + rnd(-1, 1), drag: 2, life: rnd(.35, .8), s: .16, grow: .9, a: .4, r: .8, gg: .79, b: .76 });
  if (v === G.dentro) G.hud.toast(`Pneu ${NOME_PNEU(v.t, k)} furado. ${v.t.bike ? 'Abranda antes que ela te atire ao chão.' : 'Larga o acelerador e segura o volante.'}`, 'bad');
}
