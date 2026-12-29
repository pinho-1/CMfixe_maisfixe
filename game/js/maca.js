// Acordar no centro de saúde: deitado na maca de um gabinete, senta-se, roda para a beira, pára um instante com a mão na cabeça e põe-se de pé.
// São uns segundos em que não se manda no boneco: a câmara está no canto do gabinete e no fim corta para trás dele. O corpo está em actors.js, na pose 'maca'.
import { clamp, lerp, dist } from './util.js';
import { $ } from './hud.js';
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const DURA = 7;   // segundos da cena
// onde está a anca ao segundo t: M.h é para onde apontam os pés, e a saída é para a esquerda de quem está deitado
export function sitio(M, t) { const s = M.h - Math.PI / 2, a = .22 * sm(2.9, 3.9, t) + .47 * sm(5.3, 6.4, t); return { x: M.x + Math.sin(s) * a, z: M.z + Math.cos(s) * a, h: M.h - Math.PI / 2 * sm(2.8, 3.9, t) }; }
// a maca livre: a do gabinete da médica, ou outra se já lá estiver um colega
export function livre(G) { const L = G.w.saude?.macas || []; return L.find(m => !G.online.list.some(o => dist(o, m) < 1.6 && Math.abs(o.y - m.y) < 2)) || L[0]; }
export function deitaNaMaca(G, M) {
  const P = G.P, q = sitio(M, 0); G.maca = { M, t: 0 }; Object.assign(P, { x: q.x, z: q.z, y: M.y, h: q.h, vx: 0, vz: 0, mc: 0 }); P.setPose('maca'); P.mc = 0; G.camYaw = M.h - Math.PI / 2; G.camPitch = .16; G.cy = G.cH = G.cF = undefined; G.cO = null;
  document.body.classList.add('maca'); const e = $('acordar'); e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
}
export function passaMaca(G, dt) {
  const c = G.maca, P = G.P; if (!c) return; c.t += dt; G.keys.clear(); G.touch.x = G.touch.y = 0; if (c.t > 2.4) $('acordar').hidden = true;
  if (c.t >= DURA) { largaMaca(G); return; }
  Object.assign(P, sitio(c.M, c.t), { y: c.M.y, vx: 0, vz: 0, mc: c.t });
}
export function largaMaca(G) { if (!G.maca) return; G.maca = null; $('acordar').hidden = true; document.body.classList.remove('maca'); if (G.P.pose === 'maca') G.P.setPose(null); }
// dentro da ala dos gabinetes a câmara não sai pelas janelas: até onde pode ir, de 0 a 1, entre o boneco (tx, tz) e o sítio onde queria ficar
export function tapaSaude(G, tx, tz, ex, ez) {
  const q = G.w.saude; if (!q || tx < 267.7 || tx > 277 || tz > -798.1 || tz < -824 || Math.abs(G.P.y - q.y) > 2) return 1;
  let t = 1; if (ex < 267.72) t = Math.min(t, (tx - 267.72) / (tx - ex)); if (ez > -798.2) t = Math.min(t, (-798.2 - tz) / (ez - tz)); return Math.max(0, t);
}
// a câmara da cena, por cima da que o jogo já calculou
export function camaraMaca(G) {
  const m = G.maca; if (!m) return; const { M, t } = m, c = G.cam, s = M.h - Math.PI / 2, k = sm(0, DURA, t) * .35, a = 2.5 - k, b = .95 - k * .4, S = Math.sin, C = Math.cos;
  const x = M.x + S(s) * a + S(M.h) * b, y = M.y + 1.72, z = M.z + C(s) * a + C(M.h) * b, P = G.P; const alto = lerp(.85, 1.25, sm(5.2, 6.6, t));
  c.position.set(x, y, z); c.lookAt(P.x, M.y + alto, P.z);
}
