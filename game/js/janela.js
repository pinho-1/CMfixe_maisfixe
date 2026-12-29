// Disparar de dentro de um veículo: braço de fora da janela no carro, uma mão no guiador na mota. Só com a pistola, que é o que se consegue segurar com uma mão.
import { banco, tiroNoCarro, parteVidro, quebra } from './vehicles.js';
import { noLugar, escolhe, LUGARES } from './inventario.js';
import { clamp, damp, wrap, lerp, rnd } from './util.js';

export const armadoNoCarro = G => !!G.dentro && G.weapon === 1 && G.dentro.hp > 0 && !G.troca;
const daPistola = G => { for (let i = 0; i < LUGARES; i++) if (noLugar(G, i)?.[0] === 'glock') return i; return -1; };
export const temPistola = G => daPistola(G) >= 0;
// sacar ou guardar; so = 1 só saca
export function saca(G, so) { if (G.weapon === 1) { if (!so) escolhe(G, -1); return; } const i = daPistola(G); if (i < 0) { if (!so) G.hud.toast('Para disparar daqui precisas da pistola.'); return; } if (G.slot !== i) escolhe(G, i); }

// p.ap: { w: 0 a 1, g: mão (1 a esquerda), l: sítio da arma nas medidas do veículo, yaw, fora, pel e tw: quanto roda a bacia e o tronco, r: o ângulo todo, vira: 0 a 1 }. É igual para mim e para os outros da sala.
// Para trás, o corpo vira-se mesmo: no carro o tronco roda para a janela, com as pernas no sítio, e dispara com a mão que fica de fora; na mota torce o tronco e a outra mão fica no guiador.
const TAU = Math.PI * 2;
export function aponta(p, v, n, yaw, on, dt) {
  let a = p.ap; if (!v || (!on && (!a || a.w < .03))) { p.ap = null; return; } const t = v.t, [bx, by, bz] = banco(t, n), mota = t.bike || t.open; a ||= p.ap = { w: 0, g: -1, l: null, pel: 0, tw: 0, r: 0 }; a.v = v; a.n = n; if (on) a.yaw = yaw;
  const r = wrap(a.yaw - v.h), s = Math.sin(r), c = Math.cos(r), g0 = a.g; let l, pel = 0, tw, R;
  if (mota) {
    if (s > .3) a.g = 1; else if (s < -.3) a.g = -1; a.fora = 1; R = a.g * r; if (R < -1.2) R += TAU; tw = a.g * clamp(R * .6, -.25, 1.4);
    l = [bx + a.g * .18 * Math.cos(tw) + s * .47, by + .5, bz + .06 - a.g * .18 * Math.sin(tw) + c * .47]; R *= a.g;
  } else {
    const S = bx >= 0 ? 1 : -1, cima = Math.max(t.cab[0][4] + .13, by + .52); a.fora = S * s > (a.fora ? -.42 : -.26); R = S * r;
    if (a.fora) { if (R < -1.6) R += TAU; const tras = clamp((R - 1.6) / .7, 0, 1); a.g = R > (a.g === S ? 2.05 : 1.75) ? -S : S; tw = S * clamp(R * .8, -.25, 2.45); l = [S * (t.w / 2 + .1 + .05 * tras), cima, bz + lerp(.24 + .14 * c, .06 + .28 * c, tras)]; }
    else { if (R > 1.6) R -= TAU; a.g = -S; tw = S * clamp(R * .7, -1.75, .1); l = [bx + s * .34, cima - .03, bz + .12 + .32 * c]; }
    R *= S;
  }
  if (a.g !== g0 && a.l) a.w = Math.min(a.w, .4); a.w = damp(a.w, on ? 1 : 0, on ? 13 : 9, dt); const k = a.l ? 10 : 99; a.pel = damp(a.pel, pel, k, dt); a.tw = damp(a.tw, tw, k, dt); a.r = damp(a.r, R, k, dt); a.vira = clamp((Math.abs(a.pel + a.tw) - .7) / 1.3, 0, 1); a.l = a.l ? a.l.map((x, i) => damp(x, l[i], 14, dt)) : l;
}
const ponto = (v, [x, y, z]) => { const M = v.mat.elements; return [0, 1, 2].map(i => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i]); };
export const posArma = a => ponto(a.v, a.l);
// onde a outra mão segura o volante (ver interior() em vehicles.js)
export const posVolante = (v, g) => { const t = v.t, p = t.porta; return ponto(v, [t.seat[0] + g * .15, (t.dy ?? p.ym - .04) + .02, (t.dz ?? Math.min(p.zf + .02, t.seat[2] + .95)) - .2]); };

// um vidro inteiro que se desfaz: por ser preciso tirar o braço de fora, por levar muitos tiros ou por um choque a sério. Fica assim até o carro ir à oficina
export function estilhaca(G, v, k) {
  const q = v.t.vid?.find(q => q.k === k); if (!q || v.vq >> k & 1) return; quebra(v, k); G.online.vidro(v, k, 99, 99); const d = Math.hypot(v.x - G.focus().x, v.z - G.focus().z); if (d > 70) return; G.snd.sfx('vidro', clamp(1.3 - d / 40, .1, 1.2));
  for (let i = 0; i < 26; i++) { const a = Math.random(), b = Math.random(), P = q.P[0].map((x, i) => lerp(lerp(x, q.P[1][i], a), lerp(q.P[3][i], q.P[2][i], a), b)), [x, y, z] = ponto(v, P); G.smoke.emit({ x, y, z, vx: v.vx * .8 + rnd(-1.6, 1.6), vy: rnd(-.2, 1.6), vz: v.vz * .8 + rnd(-1.6, 1.6), g: 9, life: rnd(.4, .8), s: rnd(.03, .07), a: .95, r: .82, gg: .92, b: .95 }); }
}
// o braço de fora não passa por um vidro inteiro
export function abreJanela(G) { const a = G.P.ap; if (a && a.fora && a.w > .45 && a.v.t.porta) estilhaca(G, a.v, (a.l[0] > 0 ? 2 : 4) + (a.n > 1 ? 1 : 0)); }
// disparar lá de dentro também gasta o carro, e mais ainda quando os tiros saem através dele; nunca chega para o fazer arder
export function gastaCarro(G) { const a = G.P.ap, v = a?.v; if (!v) return; const n = a.fora ? 1 : 3; if (v.rem) G.online.chapa(v, n); else v.hp = Math.max(Math.min(v.hp, v.t.hp * .12), v.hp - n); }
// o tiro atravessa o vidro do próprio carro quando a arma está do lado de dentro
export function furaVidro(G, o, d) { const a = G.P.ap; if (!a || a.fora || !a.v.t.porta) return; for (const e of tiroNoCarro(a.v, o, d).vid.slice(0, 1)) { parteVidro(a.v, e.k, e.u, e.w); G.online.vidro(a.v, e.k, e.u, e.w); G.snd.sfx('vidro', .8); } }
// abertura da mira: parado acerta-se como a pé; quanto mais depressa se vai, mais ela abre. Na mota treme mais, e à boleia treme menos do que a conduzir
export const coneNoCarro = (G, mira) => { const v = G.dentro, sp = v.speed; return clamp((mira ? .003 : .018) + (sp * .0013 + sp * sp * .00004) * (v.t.bike ? 1.5 : 1) * (G.veh ? 1 : .7) + Math.min(.02, (v.skid || 0) * .003), 0, .115); };
