// Inventário: sete lugares em baixo, ao centro. Os três primeiros são os punhos, a fisga e a pistola; os outros quatro guardam o que se compra.
// Para criar um objeto novo, acrescenta-se aqui e dá-se com guarda(G, 'nome').
import { ARMAS, recarrega } from './pistola.js';
const svg = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
export const ITENS = {
  punhos: { nome: 'Punhos', icone: svg('<path d="M8 13.5a2.6 2.6 0 0 1 4.3-2 2.7 2.7 0 0 1 4.6-.4 2.7 2.7 0 0 1 4.5.8 2.5 2.5 0 0 1 3.6 2.3v5.3c0 4.2-3 7-7.2 7h-2.300c-3.6 0-5.7-1.7-6.7-4.700L7.4 18c-.4-1.2.1-2.1.6-2.500z"/><path class="t" d="M12.3 12v4.200M16.9 11.600v4.600M21.4 12.400v3.800M8.2 17.400h7.600a2.3 2.3 0 0 1 0 4.600h-2.6"/>') },
  fisga: { nome: 'Fisga', icone: svg('<path d="M14.3 28V19.200c-3.8-1-6-3.9-6-8.200V6.500h3.300V11c0 3.2 1.5 5 4.4 5s4.4-1.8 4.4-5V6.500h3.300V11c0 4.3-2.2 7.2-6 8.200V28z"/><path class="l" d="M9.9 8.200C12 11 20 11 22.1 8.2"/>') },
  pistola: { nome: 'Pistola', icone: svg('<path d="M4 9.200h22.500l1.500 1.300v4.200h-9.300c-.4 2.900-1.700 4.300-4.300 4.300h-2l1.500 7.500-6 1.200-2.700-12.200H4z"/><path class="l" d="M13 15h4.600c-.4 1.800-1.200 2.700-2.900 2.700h-1.300z"/><path class="t" d="M4 12.900h24M6.500 9.500v3M8.500 9.500v3"/>') },
  agua: { nome: 'Água e bolachas', fome: 20, sede: 45, frase: 'Água fresca e bolachas.', icone: svg('<path d="M13.3 4h5.400v3.200c0 1.5 3 2.6 3 6V26a2 2 0 0 1-2 2h-7.400a2 2 0 0 1-2-2V13.200c0-3.4 3-4.5 3-6z"/><path class="t" d="M13.3 7h5.400M10.3 15.500h11.400M10.3 21.500h11.4"/>') },
  merenda: { nome: 'Pão com queijo', fome: 40, sede: 40, frase: 'Pão alentejano, queijo e água.', icone: svg('<path d="M4.5 14.500C4.5 9.5 9.6 7 16 7s11.5 2.5 11.5 7.500c0 .8-.6 1.3-1.4 1.300H5.900c-.8 0-1.4-.5-1.4-1.300zM5 21.500h22v1.300c0 1.8-1.4 3.2-3.2 3.200H8.200C6.4 26 5 24.6 5 22.800z"/><path d="M4.2 17.300h23.600l-3.3 2.9-3-1.6-3.3 1.800z"/>') },
  fruta: { nome: 'Fruta', fome: 25, sede: 40, frase: 'Fruta da época, docinha.', icone: svg('<path d="M16 11.200c1.6-1.2 3.2-1.5 4.7-1.3 3.3.4 5.3 3.3 5.3 7 0 5.2-3.6 11.1-7.2 11.1-1 0-1.7-.5-2.8-.5s-1.8.5-2.8.5C9.6 28 6 22.1 6 16.900c0-3.7 2-6.6 5.3-7 1.5-.2 3.1.1 4.7 1.300z"/><path d="M16.4 9.300c-.2-3 1.7-5.1 5-5.3.1 3.2-1.8 5.2-5 5.300z"/>') },
  penso: { nome: 'Penso', vida: 100, frase: 'Penso posto. Ficaste como novo.', icone: svg('<path d="M12.5 5h7a1 1 0 0 1 1 1v5.500H26a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-5.500V26a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-5.500H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h5.500V6a1 1 0 0 1 1-1z"/>') },
  balas: { nome: 'Balas de pistola', max: 150, icone: svg('<path d="M5.5 14.500c0-3.800 1.100-6.600 2.500-8.500 1.400 1.900 2.500 4.700 2.500 8.500z"/><path d="M5.5 16h5v9.500h-5z"/><path d="M5.0 26.500h6v1.800h-6z"/><path d="M13.5 14.500c0-3.800 1.100-6.600 2.500-8.500 1.400 1.900 2.500 4.700 2.500 8.500z"/><path d="M13.5 16h5v9.500h-5z"/><path d="M13.0 26.500h6v1.800h-6z"/><path d="M21.5 14.500c0-3.800 1.100-6.600 2.500-8.500 1.400 1.900 2.500 4.700 2.500 8.500z"/><path d="M21.5 16h5v9.500h-5z"/><path d="M21.0 26.500h6v1.800h-6z"/>') },
};
const LUGARES = 4, MAX = 5, cheio = id => ITENS[id].max || MAX;
export const FIXOS = ['punhos', 'fisga', 'pistola'], TOTAL = FIXOS.length + LUGARES, F = FIXOS.length;
export const vazio = () => Array(LUGARES).fill(null);
// lê o que estava gravado, sem confiar no que lá vem
export const abre = L => vazio().map((_, i) => { const q = Array.isArray(L) ? L[i] : null; return Array.isArray(q) && Object.hasOwn(ITENS, q[0]) && !FIXOS.includes(q[0]) && q[1] >= 1 ? [q[0], Math.min(cheio(q[0]), q[1] | 0)] : null; });
export const noLugar = (G, i) => i < F ? [FIXOS[i], 0] : G.mochila[i - F];
export const cabe = (G, id) => { const q = G.mochila.find(q => q?.[0] === id); return q ? q[1] < cheio(id) : G.mochila.includes(null); };
// balas: um monte só, que as armas vão gastando ao recarregar
export const quantas = (G, id) => G.mochila.find(q => q?.[0] === id)?.[1] || 0;
export function gasta(G, id, n) { const i = G.mochila.findIndex(q => q?.[0] === id), q = G.mochila[i]; if (!q) return 0; const k = Math.min(n, q[1]); if ((q[1] -= k) < 1) G.mochila[i] = null; return k; }
export const poe = (L, id, n) => { const i = L.indexOf(null); if (i < 0) return false; L[i] = [id, n]; return true; };
// mete n unidades de uma vez; com prova = 1 só diz se cabem
export function mete(G, id, n, prova) { const q = G.mochila.find(q => q?.[0] === id); if (q ? q[1] + n > cheio(id) : !G.mochila.includes(null)) return false; if (prova) return true; if (q) q[1] += n; else G.mochila[G.mochila.indexOf(null)] = [id, n]; G.hud.saltaSlot(G.mochila.findIndex(q => q?.[0] === id) + F); return true; }
export const temUsaveis = L => L.some(q => q && ITENS[q[0]].frase);
export function guarda(G, id) {
  if (!cabe(G, id)) return false; const q = G.mochila.find(q => q?.[0] === id); let i; if (q) { q[1]++; i = G.mochila.indexOf(q); } else { i = G.mochila.indexOf(null); G.mochila[i] = [id, 1]; } G.hud.saltaSlot(i + F);
  if (!G.jaGuardou) { G.jaGuardou = 1; G.hud.toast(document.body.classList.contains('touch') ? 'Guardado. Toca no objeto para o escolher e outra vez para o usar.' : `Guardado. Carrega em ${i + F + 1} para o escolher e outra vez para o usar.`); } return true;
}
export function escolhe(G, i) { if (G.veh || G.mont || G.P.pose === 'down') return;
  if (noLugar(G, i)?.[0] === 'balas') { if (ARMAS[G.weapon].municao === 'balas') recarrega(G); else G.hud.toast('Balas de pistola. Escolhe a pistola e recarrega.'); return; } // as balas não se levam na mão: tocar nelas recarrega
  if (G.slot === i) { if (i >= F) usa(G); return; } G.slot = i; G.weapon = i < F ? i : 0; if (G.P.pose === 'aim') G.P.setPose(null); G.aimU = 0; G.P.recarga = 0; if (document.body.classList.contains('touch')) G.keys.delete('Aim'); G.hud.nomeSlot(); }
// o lugar seguinte que não esteja vazio
export function segue(G) { let i = G.slot; do i = (i + 1) % TOTAL; while (!noLugar(G, i) || noLugar(G, i)[0] === 'balas'); if (i !== G.slot) escolhe(G, i); }
export function usa(G) {
  const q = noLugar(G, G.slot), P = G.P, o = q && ITENS[q[0]]; if (!o?.frase || P.comeT > 0 || G.busy || P.nada || P.air) return; if (o.vida ? P.hp > 97 : G.fome > 94 && G.sede > 94 && P.hp > 95) { G.hud.toast(o.vida ? 'Estás bem de saúde. Guarda-o para quando precisares.' : 'Estás cheio. Guarda isso para logo.'); return; }
  P.comeT = 1.15; P.comeV = !o.vida; if (P.pose === 'dance') P.setPose(null); if (o.vida) P.hp = Math.min(100, P.hp + o.vida); else { G.fome = Math.min(100, G.fome + o.fome); G.sede = Math.min(100, G.sede + o.sede); P.hp = Math.min(100, P.hp + 15); }
  G.snd.sfx('ok'); G.hud.toast(o.frase, 'good'); if (--q[1] < 1) G.mochila[G.slot - F] = null; G.save();
}
