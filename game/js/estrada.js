// Acidentes e atropelamentos: quanto magoa um choque, quem vai lá dentro e quem é apanhado na rua.
import { rnd, clamp, dist, damp } from './util.js';
import { limiarQueda } from './conducao.js';
import { parteUm } from './vehicles.js';
import { sangra } from './pistola.js';
import { desiste } from './montar.js';
import { estilhaca } from './janela.js';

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
    G.shake = Math.min(1, Math.max(G.shake || 0, m * .06)); if (!v.rem && v.t.vid) { if (m > 11) { estilhaca(G, v, 0); if (m > 16) for (const k of [2, 4]) if (Math.random() < .6) estilhaca(G, v, k); } else if (m > 7 && parteUm(v)) G.snd.sfx('vidro', .8); }
    if (de?.driver?.jog) G.P.ultimo = { id: de.driver.idR, t: G.time }; G.hurt(n, de || v); if (v.t.bike && m > limiarQueda(v)) cai(G, v); desmaia(G, danoChoque(m, p));
  } else if (d && d !== G.P && !d.jog && !d.fant && !d.morto) {
    d.vidaC = (d.vidaC ?? 100) - n; const eu = de && de === G.dentro; if (v.t.bike && m > 6.5) { const { ax, az, x, y, z } = v; G.eject(v); d.x = x; d.z = z; G.ko(d, { x: x - ax, z: z - az }, 5); lanca(d, { ax, az, y }); v.caida = 1; if (d.vidaC <= 0) d.morto = 1; } else if (d.vidaC <= 0) G.mataNoCarro(v); else return;
    if (eu) { if (d.vidaC <= 0) G.stats.ko++; G.crime(d.vidaC <= 0 ? 1.6 : .8); }
  }
}
// uma pancada que tire mais de um quinto da vida põe a pessoa uns segundos sem sentidos: ecrã às escuras, som abafado e ninguém ao volante. Quanto mais forte, mais tempo
export function desmaia(G, n) { if (n < 20 || G.P.hp <= 0) return; G.stand?.fecha(); const T = clamp(1 + n * .035, 1.7, 4.2); if (G.tonto) { G.tonto.T = Math.max(G.tonto.T, G.tonto.t + T); return; } G.tonto = { t: 0, T }; G.snd.zumbe(T + 1.2); G.tel?.fecha(true); if (G.carta) G.sala.fechaCarta(); }
export function passaTonto(G, dt) {
  const q = G.tonto, P = G.P, e = document.getElementById('zonzo'); P.tomba = damp(P.tomba || 0, q || G.morto ? 1 : 0, q || G.morto ? 9 : 3.5, dt); if (P.tomba < .01) P.tomba = 0;
  const ar = P.pose === 'down' && P.cai > 0 && P.cai < 1; if (q) { if (!ar) q.t += dt; if (P.hp <= 0 || G.state !== 'play') { G.tonto = null; G.acorda = 0; } else if (q.t >= q.T) { G.tonto = null; G.acorda = P.pose === 'down' ? .8 : 1.6; G.keys.clear(); } } else if (G.acorda > 0) G.acorda = Math.max(0, G.acorda - dt);
  // escurece de repente; perto do fim, os olhos abrem e fecham duas vezes antes de se voltar a ver
  let o = 0, b = 0; if (G.tonto) { const f = q.T - q.t; o = Math.min(1, q.t * 9); if (f < 1.1) o = f > .75 ? .55 + (f - .75) * 1.2 : f > .5 ? .95 : f * 1.7; o = Math.min(.97, o); b = 9; if (P.pose === 'down') { o = ar ? 0 : .34 + .3 * o; b = ar ? 0 : 1.5; } } else if (G.acorda > 0) { o = .22 * G.acorda / 1.6; b = 6 * G.acorda / 1.6; }
  o = Math.round(o * 50) / 50; b = Math.round(b * 2) / 2; if (G.zoO !== o || G.zoB !== b) { G.zoO = o; G.zoB = b; e.hidden = !o && !b; e.style.setProperty('--o', o); e.style.setProperty('--b', b + 'px'); }
}
// da mota vai-se pelo ar, e a mota fica caída. Se a pancada matou, ainda se vê a queda antes do Posto Médico
function cai(G, v) {
  const P = G.P; if (G.veh === v) { G.veh = null; v.driver = null; v.thr = v.steer = 0; v.hand = 0; v.left = G.time; } else G.lugar = null; v.caida = Math.random() < .5 ? 1 : -1; P.kT = G.time; P.ap = null; if (P.hp <= 0) G.morreT = 2.8; lanca(P, v); sangra(G, P, { x: P.x + (v.ax??v.vx), z: P.z + (v.az??v.vz) }, .8);
}
// p sai disparado da mota v, com a velocidade que ela trazia
export function lanca(p, v) { const vx=v.ax??v.vx, vz=v.az??v.vz, sp = Math.hypot(vx, vz); p.setPose('down'); p.poseT = 0; p.ergue = p.sobe = 0; p.cai = .001; p.y = v.y + .62; p.vx = vx * .72; p.vz = vz * .72; p.vy = clamp(1.7 + sp * .11, 2, 4.4); p.caiT = (p.vy + Math.sqrt(p.vy * p.vy + 12)) / 9.8; if (sp > 1) p.h = Math.atan2(v.ax, v.az); }
// quem está no chão ou a caminho dele. chao: altura do chão em x, z
export function tomba(G, p, dt, chao) {
  const w = G.w, n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz) * dt / .2)); for (let i = 0; i < n; i++) { const X = p.x + p.vx * dt / n, Z = p.z + p.vz * dt / n, h = w.push(X, Z, .32, p.y + .2); if (Math.hypot(h.px - X, h.pz - Z) > .02) { p.vx = (h.px - p.x) / dt * n * .5; p.vz = (h.pz - p.z) / dt * n * .5; } p.x = h.px; p.z = h.pz; }
  const voa = p.cai > 0 && p.cai < 1 && p.vy !== null; for (const c of [...G.cars, ...G.online.cars]) { // no ar rola por cima dos carros; contra os altos, ou já no chão, é empurrado para o lado
    if (Math.abs(c.x - p.x) > 5 || Math.abs(c.z - p.z) > 5 || c.t.bike) continue; const K = !c.t.van && !c.t.trator && c.t.cab?.[0], f = (p.x - c.x) * Math.sin(c.h) + (p.z - c.z) * Math.cos(c.h), alto = K ? (f > K[0] - .35 && f < K[1] + .35 ? K[5] - .12 : K[4] - .2) : 9; if (voa && p.y > c.y + alto) { if (Math.abs(f) < c.t.half + 1 && Math.abs((p.x - c.x) * Math.cos(c.h) - (p.z - c.z) * Math.sin(c.h)) < c.t.w / 2 + .5) p.caiT += dt * 1.1; continue; }
    const o = G.carPush(c, p, .3); if (!o) continue; const l = Math.hypot(...o) || 1, m = Math.min(l, 12 * dt); p.x += o[0] / l * m; p.z += o[1] / l * m; if (voa && K && (p.sobe = (p.sobe || 0) + dt) < .45) { p.vy = Math.max(p.vy, 4); p.vx *= 1 - .8 * dt; p.vz *= 1 - .8 * dt; p.caiT += dt; continue; }
    const v = p.vx * o[0] / l + p.vz * o[1] / l; if (v < 0) { p.vx -= o[0] / l * v * 1.2; p.vz -= o[1] / l * v * 1.2; }
  }
  const y = chao(p.x, p.z, p.y); if (p.cai > 0 && p.cai < 1) {
    if (p.vy !== null) { p.vy -= 9.8 * dt; p.y += p.vy * dt; if (p.y <= y && p.vy < 0) { p.y = y; p.vy = null; p.caiV = Math.max(1.1, (1 - p.cai) / .16); p.poseT = 0; p.vx *= .6; p.vz *= .6; const d = dist(p, G.focus()); if (d < 40) { G.snd.sfx('hit', 1 - d / 45); for (let i = 0; i < 5; i++) G.smoke.emit({ x: p.x + rnd(-.4, .4), y: y + .1, z: p.z + rnd(-.4, .4), vy: .5, life: .8, s: .25, grow: .8, a: .28, r: .72, gg: .66, b: .56 }); } if (p === G.P) G.shake = Math.max(G.shake || 0, .4); } else { p.cai = Math.min(.9, p.cai + dt / p.caiT * .9); return true; } }
    p.y = Math.max(y, p.y - 7 * dt); p.cai = Math.min(1, p.cai + dt * p.caiV); if (p.cai >= .99) p.cai = 1; }
  p.y = Math.max(y, p.y - 7 * dt); const k = Math.exp(-(p.cai ? 2.4 : 3) * dt); p.vx *= k; p.vz *= k; return false;
}
// levantar-se, ao fim de `espera` segundos no chão; devolve true quando já está de pé
export function ergue(p, dt, espera, T = 2.1) { if (p.cai > 0 && p.cai < 1 || !(p.ergue > 0) && p.poseT < espera) return false; p.vx = p.vz = 0; p.ergue = (p.ergue || .001) + dt / T; if (p.ergue < 1) return false; p.setPose(null); return true; }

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
