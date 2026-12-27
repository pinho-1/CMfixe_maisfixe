// Inventário: cinco lugares em baixo, ao centro, para o que se compra: comida, pensos, balas e armas. Sem nada escolhido (lugar -1), anda-se de mãos livres e bate-se com elas.
// Para criar um objeto novo, acrescenta-se aqui e dá-se com guarda(G, 'nome'). arma: o número dela em ARMAS (pistola.js). max: quantos cabem num lugar.
import { ARMAS, recarrega } from './pistola.js';
const svg = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
// desenhos a cores, com luz de um lado e sombra do outro
const cor = d => `<svg class="cor" viewBox="0 0 64 64" aria-hidden="true">${d}</svg>`;
const bala = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a} 0 24)"><path d="M-6.500 17C-6.500 8-3.600 1 0 1s6.500 7 6.500 16z" fill="#c4683a"/><path d="M-4.200 16C-4.200 9.500-2.700 4.500-.8 3.200-1.400 7-1.500 11-1.500 16z" fill="#f0a878"/><path d="M6.500 17C6.500 9.500 4.500 3.500 1.900 1.700 3.300 6 3.600 11 3.600 17z" fill="#84401f"/><path d="M-7.200 16.500H7.200V41H-7.200z" fill="#d6992f"/><path d="M-5 16.500h3.400V41H-5z" fill="#ffdf8a"/><path d="M3.700 16.500h3.500V41H3.700z" fill="#93621a"/><path d="M-5.900 41H5.900v2.200H-5.900z" fill="#6b4512"/><path d="M-7.600 43.200H7.600v3.600H-7.600z" fill="#d6992f"/><path d="M-5 43.200h3.400v3.600H-5z" fill="#ffdf8a"/><path d="M-6.500 17C-6.500 8-3.600 1 0 1s6.500 7 6.500 16h.7v24H5.900v2.200h1.700v3.600H-7.600v-3.600h1.700V41h-1.300V17z" fill="none" stroke="#0b0e12" stroke-width="1.500" stroke-linejoin="round"/></g>`;
export const ITENS = {
  glock: { nome: 'Glock 18', max: 1, arma: 1, icone: cor('<g transform="rotate(-9 32 32)"><path d="M6.500 24 4.500 20.700h51v4.800l-16 1-2 10.500-3 1.800H26l-2-2.300-6.500 19-11.500-2 5.500-23.700zM26.500 35.500H35l1.500-8h-10z" fill="#1d1e21" fill-rule="evenodd" stroke="#686d74" stroke-width="1.600" stroke-linejoin="round"/><path d="M13.300 30.500 22 32.500 15.700 52.600 8.500 51.300z" fill="#0c0d0e"/><path d="M12.200 36.500l8.300 1.600M11 41.500l8 1.500M9.800 46.500l7.700 1.500" stroke="#3b3e43" stroke-width="1.500" fill="none"/><path d="M8 22.500h46" stroke="#4d5157" stroke-width="1.500"/><path d="M30.500 27.500c.3 2.700-.2 4.700-1.700 6.500" stroke="#686d74" stroke-width="2.200" fill="none" stroke-linecap="round"/><path d="M6 20.300v-8.800L7.500 10h49l2 1.500v6.800l-2 2zM7.800 10V7.700h3V10zM52 10V8h2.600v2z" fill="#2a2c30" stroke="#686d74" stroke-width="1.600" stroke-linejoin="round"/><path d="M7.300 11.200h49.500" stroke="#8d939b" stroke-width="1.700"/><path d="M6.800 18.900h50.400" stroke="#101113" stroke-width="1.800"/><path d="M9.500 13v5M12 13v5M14.500 13v5M17 13v5" stroke="#0a0b0c" stroke-width="1.200"/><path d="M29 11.700h10.500V15H29z" fill="#5b6067"/></g>') },
  agua: { nome: 'Água e bolachas', fome: 20, sede: 45, frase: 'Água fresca e bolachas.', icone: svg('<path d="M13.3 4h5.400v3.200c0 1.5 3 2.6 3 6V26a2 2 0 0 1-2 2h-7.400a2 2 0 0 1-2-2V13.200c0-3.4 3-4.5 3-6z"/><path class="t" d="M13.3 7h5.400M10.3 15.500h11.400M10.3 21.500h11.4"/>') },
  merenda: { nome: 'Pão com queijo', fome: 40, sede: 40, frase: 'Pão alentejano, queijo e água.', icone: svg('<path d="M4.5 14.500C4.5 9.5 9.6 7 16 7s11.5 2.5 11.5 7.500c0 .8-.6 1.3-1.4 1.300H5.900c-.8 0-1.4-.5-1.4-1.300zM5 21.500h22v1.300c0 1.8-1.4 3.2-3.2 3.200H8.200C6.4 26 5 24.6 5 22.800z"/><path d="M4.2 17.300h23.600l-3.3 2.9-3-1.6-3.3 1.800z"/>') },
  fruta: { nome: 'Fruta', fome: 25, sede: 40, frase: 'Fruta da época, docinha.', icone: svg('<path d="M16 11.200c1.6-1.2 3.2-1.5 4.7-1.3 3.3.4 5.3 3.3 5.3 7 0 5.2-3.6 11.1-7.2 11.1-1 0-1.7-.5-2.8-.5s-1.8.5-2.8.5C9.6 28 6 22.1 6 16.900c0-3.7 2-6.6 5.3-7 1.5-.2 3.1.1 4.7 1.300z"/><path d="M16.4 9.300c-.2-3 1.7-5.1 5-5.3.1 3.2-1.8 5.2-5 5.300z"/>') },
  penso: { nome: 'Penso', vida: 100, frase: 'Penso posto. Ficaste como novo.', icone: svg('<path d="M12.5 5h7a1 1 0 0 1 1 1v5.500H26a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-5.500V26a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-5.500H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h5.500V6a1 1 0 0 1 1-1z"/>') },
  balas: { nome: '9 mm Luger', max: 80, icone: cor(bala(17, 13, -10) + bala(47, 13, 10) + bala(32, 8, 0)) },
};
export const LUGARES = 5; const MAX = 5, cheio = id => ITENS[id].max || MAX;
export const vazio = () => Array(LUGARES).fill(null);
// lê o que estava gravado, sem confiar no que lá vem
export const abre = L => vazio().map((_, i) => { const q = Array.isArray(L) ? L[i] : null; return Array.isArray(q) && Object.hasOwn(ITENS, q[0]) && q[1] >= 1 ? [q[0], Math.min(cheio(q[0]), q[1] | 0)] : null; });
export const noLugar = (G, i) => G.mochila[i] || null;
export const cabe = (G, id) => { const q = G.mochila.find(q => q?.[0] === id); return q ? q[1] < cheio(id) : G.mochila.includes(null); };
// balas: um monte só, que as armas vão gastando ao recarregar
export const quantas = (G, id) => G.mochila.find(q => q?.[0] === id)?.[1] || 0;
export function gasta(G, id, n) { const i = G.mochila.findIndex(q => q?.[0] === id), q = G.mochila[i]; if (!q) return 0; const k = Math.min(n, q[1]); if ((q[1] -= k) < 1) G.mochila[i] = null; return k; }
export const poe = (L, id, n) => { const i = L.indexOf(null); if (i < 0) return false; L[i] = [id, n]; return true; };
// mete n unidades de uma vez; com prova = 1 só diz se cabem
export function mete(G, id, n, prova) { const q = G.mochila.find(q => q?.[0] === id); if (q ? q[1] + n > cheio(id) : !G.mochila.includes(null)) return false; if (prova) return true; if (q) q[1] += n; else G.mochila[G.mochila.indexOf(null)] = [id, n]; G.hud.saltaSlot(G.mochila.findIndex(q => q?.[0] === id)); return true; }
export const temUsaveis = L => L.some(q => q && ITENS[q[0]].frase);
export function guarda(G, id) {
  if (!cabe(G, id)) return false; const q = G.mochila.find(q => q?.[0] === id); let i; if (q) { q[1]++; i = G.mochila.indexOf(q); } else { i = G.mochila.indexOf(null); G.mochila[i] = [id, 1]; } G.hud.saltaSlot(i);
  if (!G.jaGuardou) { G.jaGuardou = 1; G.hud.toast(document.body.classList.contains('touch') ? 'Guardado. Toca no objeto para o escolher e outra vez para o usar.' : `Guardado. Carrega em ${i + 1} para o escolher e outra vez para o usar.`); } return true;
}
// escolher um lugar vazio, ou outra vez a arma que está na mão, deixa as mãos livres
export function escolhe(G, i) {
  if (G.dentro || G.mont || G.P.pose === 'down') return; const id = noLugar(G, i)?.[0], o = ITENS[id];
  if (id === 'balas') { if (ARMAS[G.weapon].municao === 'balas') recarrega(G); else G.hud.toast(quantas(G, 'glock') ? 'Escolhe a Glock 18 e recarrega.' : 'Falta-te a arma.'); return; } // as balas não se levam na mão: tocar nelas recarrega
  if (G.slot === i && o?.frase) { usa(G); return; } if (!o && G.slot < 0) return;
  G.slot = !o || G.slot === i ? -1 : i; G.weapon = G.slot < 0 ? 0 : o.arma || 0; if (G.P.pose === 'aim') G.P.setPose(null); G.aimU = 0; G.P.recarga = 0; if (document.body.classList.contains('touch')) G.keys.delete('Aim'); G.hud.nomeSlot();
}
// o que vem a seguir; depois do último, mãos livres
export function segue(G) { let i = G.slot; do i++; while (i < LUGARES && (!noLugar(G, i) || noLugar(G, i)[0] === 'balas')); if (i < LUGARES) escolhe(G, i); else escolhe(G, -1); }
export function usa(G) {
  const q = noLugar(G, G.slot), P = G.P, o = q && ITENS[q[0]]; if (!o?.frase || P.comeT > 0 || G.busy || P.nada || P.air) return; if (o.vida ? P.hp > 97 : G.fome > 94 && G.sede > 94 && P.hp > 95) { G.hud.toast(o.vida ? 'Estás bem de saúde. Guarda-o para quando precisares.' : 'Estás cheio. Guarda isso para logo.'); return; }
  P.comeT = 1.15; P.comeV = !o.vida; if (P.pose === 'dance') P.setPose(null); if (o.vida) P.hp = Math.min(100, P.hp + o.vida); else { G.fome = Math.min(100, G.fome + o.fome); G.sede = Math.min(100, G.sede + o.sede); P.hp = Math.min(100, P.hp + 15); }
  G.snd.sfx('ok'); G.hud.toast(o.frase, 'good'); if (--q[1] < 1) { G.mochila[G.slot] = null; G.slot = -1; } G.save();
}
