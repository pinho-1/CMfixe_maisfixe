// Revistar quem morreu: E ao pé do corpo passa para o inventário a arma e as balas que a pessoa levava, e o dinheiro que tinha no bolso.
import { ITENS, mete, quantas, cheio } from './inventario.js';
import { ARMAS } from './pistola.js';
import { GANGA } from './actors.js';
import { dist, hash } from './util.js';

const ARMA = { pistola: ['glock', 'balas', 5, 14], cacadeira: ['espingarda', 'cartuchos', 3, 8] }, FEROS = ['pistola', 'faca', 'pedra', 'pedra'], entre = (a, b, t) => Math.floor(a + (b - a + 1) * t);
// o que a pessoa trazia. Fica decidido da primeira vez que se vê, e o que não couber no inventário continua no corpo
function bolsos(p) {
  if (p.bolsos) return p.bolsos; const r = i => hash((p.sem || 1) % 9973 + i, (p.nid || 0) + 7), cop = p.cop || p.st === 'cop' || p.look?.tipo === 'gnr', gang = p.gang || p.sem > GANGA, fe = cop ? 'pistola' : p.fe || (gang ? FEROS[r(1) * 4 | 0] : ''), b = p.bolsos = { din: cop ? entre(15, 45, r(2)) : gang ? entre(15, 90, r(2)) : entre(3, 40, r(2)), L: [] };
  if (ARMA[fe]) { const [a, m, x, y] = ARMA[fe]; b.L.push([a, 1], [m, entre(x, y, r(3))]); } else if (fe === 'faca') b.L.push(['faca', 1]); return b;
}
const frase = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} e ${L.at(-1)}`;
export function revista(G, E) {
  const P = G.P; if (G.dentro || G.mont || P.nada || P.air || P.pose === 'down') return ''; let p = null, bd = 1.7; for (const q of [...G.peds, ...G.online.agentes]) { if (!q.morto || q.pose !== 'down' || q.revistado || Math.abs(q.y - P.y) > 1.4) continue; const d = dist(q, P); if (d < bd) { bd = d; p = q; } } if (!p) return '';
  if (!E) return 'E: revistar'; const b = bolsos(p), tem = [], fica = []; if (b.din) { G.addMoney(b.din); tem.push(`${b.din} €`); b.din = 0; }
  b.L = b.L.filter(([id, n]) => { const o = ITENS[id]; if (o.max === 1) { if (quantas(G, id)) return false; if (!mete(G, id, 1)) { fica.push(o.nome); return true; } if (o.arma) G.pente[o.arma] = 0; tem.unshift(o.nome); return false; }
    const c = Math.min(n, cheio(id) - quantas(G, id)); if (c < 1) return false; if (!mete(G, id, c)) { fica.push(o.nome); return true; } tem.push(`${c} ${id === 'balas' ? 'balas' : 'cartuchos'}`); return false; });
  if (!b.L.length) p.revistado = 1; P.h = Math.atan2(p.x - P.x, p.z - P.z); if (tem.length) G.hud.toast(`Apanhaste ${frase(tem)}.`, 'good'); if (fica.length) G.hud.toast(`Não tens lugar para isto: ${frase(fica)}.`, 'bad'); else if (!tem.length) G.hud.toast('Não trazia nada que te sirva.'); G.save(); return p.revistado ? '' : 'E: revistar';
}
