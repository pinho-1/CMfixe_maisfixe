// Carros parados em mau estado. gasto: 1 ainda anda, com pneus vazios e vidros partidos; 2 é sucata, já não pega.
import { hash } from './util.js';
import { poePneus } from './pneus.js';
import { quebra } from './vehicles.js';
const FERRUGEM = [0x6b4630, 0x7d5a42, 0x5c625f, 0x57402f];
export function gasta(v, g) {
  const r = i => hash(v.x + i, v.z), t = v.t; if (t.bike) return;
  if (g > 1) { v.hp = 0; v.dead = 1; v.sucata = r(9) < .3 ? .15 : .8; /* queimado, ou só ferrugento */ v.col.set(FERRUGEM[r(8) * 4 | 0]); poePneus(v, 15, r(1) < .5 ? 6 : 9); v.capo = !t.van && r(7) < .65 ? .75 + r(6) * .3 : 0; /* capô aberto, com o motor à vista */ for (let k = 0; k < 6; k++) if (r(k + 2) < .75) quebra(v, k); }
  else { v.hp = t.hp * .5; poePneus(v, 1 << (r(1) * 4 | 0), 0); quebra(v, 1 + (r(2) * 5 | 0)); }
}
