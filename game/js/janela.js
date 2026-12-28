// Disparar de dentro de um veículo: braço de fora da janela no carro, uma mão no guiador na mota. Só com a pistola, que é o que se consegue segurar com uma mão.
import { banco, tiroNoCarro, parteVidro } from './vehicles.js';
import { noLugar, escolhe, LUGARES } from './inventario.js';
import { clamp, damp, wrap } from './util.js';

export const armadoNoCarro = G => !!G.dentro && G.weapon === 1 && G.dentro.hp > 0 && !G.troca;
const daPistola = G => { for (let i = 0; i < LUGARES; i++) if (noLugar(G, i)?.[0] === 'glock') return i; return -1; };
export const temPistola = G => daPistola(G) >= 0;
// sacar ou guardar; so = 1 só saca
export function saca(G, so) { if (G.weapon === 1) { if (!so) escolhe(G, -1); return; } const i = daPistola(G); if (i < 0) { if (!so) G.hud.toast('Para disparar daqui precisas da pistola.'); return; } if (G.slot !== i) escolhe(G, i); }

// p.ap: { w: 0 a 1, g: mão (1 a esquerda), l: sítio da arma nas medidas do veículo, yaw, fora }. É igual para mim e para os outros da sala
export function aponta(p, v, n, yaw, on, dt) {
  let a = p.ap; if (!v || (!on && (!a || a.w < .03))) { p.ap = null; return; } const t = v.t, [bx, by, bz] = banco(t, n); a ||= p.ap = { w: 0, g: -1, l: null }; a.v = v; a.n = n; a.w = damp(a.w, on ? 1 : 0, on ? 13 : 9, dt); if (on) a.yaw = yaw;
  const r = wrap(a.yaw - v.h), s = Math.sin(r), c = Math.cos(r); let l;
  if (t.bike || t.open) { if (s > .3) a.g = 1; else if (s < -.3) a.g = -1; a.fora = 1; l = [bx + a.g * .16 + s * .46, by + .5, bz + .12 + c * .46]; }
  else { const S = a.g = bx >= 0 ? 1 : -1; a.fora = S * s > (a.fora ? -.42 : -.26); l = a.fora ? [S * (t.w / 2 + .1), Math.max(t.cab[0][4] + .13, by + .52), bz + .24 + .14 * c] : [bx + s * .32, Math.max(t.cab[0][4] + .1, by + .5), bz + .3 + .12 * c]; }
  a.l = a.l ? a.l.map((x, i) => damp(x, l[i], 14, dt)) : l;
}
export const posArma = a => { const M = a.v.mat.elements, [x, y, z] = a.l; return [0, 1, 2].map(i => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i]); };
// o tiro atravessa o vidro do próprio carro quando a arma está do lado de dentro
export function furaVidro(G, o, d) { const a = G.P.ap; if (!a || a.fora || !a.v.t.porta) return; for (const e of tiroNoCarro(a.v, o, d).vid.slice(0, 1)) { parteVidro(a.v, e.k, e.u, e.w); G.online.vidro(a.v, e.k, e.u, e.w); G.snd.sfx('vidro', .8); } }
// abertura da mira: a andar depressa é mais difícil, e na mota ainda mais
export const coneNoCarro = (G, mira) => { const v = G.dentro; return clamp((mira ? .006 : .02) + v.speed * (v.t.bike ? .0016 : .0011) * (G.veh ? 1 : .7), 0, .07); };
