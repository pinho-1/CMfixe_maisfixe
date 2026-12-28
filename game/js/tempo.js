// O tempo que faz: sol, chuva ou nevoeiro. Sai do relógio do mundo real, por isso é igual para todos os que estão a jogar, sem gastar rede.
import { clamp, damp } from './util.js';
export const TEMPO = { modo: 'auto', chuva: 0, nevoa: 0, molhado: 0, seco: 0 };   // de 0 a 1; seco: 1 quando a câmara está debaixo de tecto
const BLOCO = 480, acaso = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, rampa = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const chove = n => acaso(n) < .2 && !(acaso(n - 1) < .2);   // um bloco de 8 minutos em cada seis, mais ou menos, e nunca dois seguidos
// o que o mundo tem no instante s (segundos), às h horas do jogo
export function previsao(s, h) {
  const n = Math.floor(s / BLOCO), t = s - n * BLOCO, ch = chove(n) ? rampa(t, 0, 45) * (1 - rampa(t, BLOCO - 45, BLOCO)) : 0;
  const mo = Math.max(chove(n) ? rampa(t, 5, 70) : 0, chove(n - 1) ? 1 - rampa(t, 10, 150) : 0);   // o chão demora a secar
  const manha = rampa(h, 4.5, 6) * (1 - rampa(h, 8.6, 10.2)), ne = !chove(n) && acaso(Math.floor(s / 2880) + 500) < .45 ? manha : 0;   // um dia do jogo são 48 minutos
  return { chuva: ch, molhado: mo, nevoa: ne * (1 - mo) };
}
export function passaTempo(G, dt) {
  const T = TEMPO, m = T.modo, o = m === 'auto' ? previsao(Date.now() / 1000, G.clock) : { chuva: +(m === 'chuva'), molhado: +(m === 'chuva'), nevoa: +(m === 'nevoa') };
  const v = m === 'auto' && T.junto ? 3 : .9; for (const k of ['chuva', 'molhado', 'nevoa']) { T[k] = damp(T[k], o[k], v, dt); if (Math.abs(T[k] - o[k]) < .004) T[k] = o[k]; } T.junto = m === 'auto';
  const c = G.cam.position, t = G.w.tecto?.(c.x, c.z, c.y); T.seco = damp(T.seco, G.sala.nivel || (t && c.y < t) ? 1 : 0, 8, dt);
  G.snd.chuva?.(T.chuva * (1 - .72 * Math.max(T.seco, G.dentro && !G.dentro.t.bike ? .8 : 0)));
}
