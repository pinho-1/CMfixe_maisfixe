// Modo de teste do Bairro de São Sebastião: só com ?teste (ou #teste) no fim do endereço. Começa-se à entrada do bairro, com dinheiro, armas e as barras cheias.
// Lê o jogo gravado, mas nunca grava por cima dele.
import { ARMAS, balas } from './pistola.js';
import { vazio, poe } from './inventario.js';

export const TESTE = /[?#&]teste\b/.test(location.search + location.hash);
const ENTRADA = [-81.1, 640.2], KIT = [['glock', 1], ['balas', 40], ['carabina', 1], ['balas308', 30]];   // sem caçadeira e com lugar para mais balas, para se poder apanhar a de quem morre
export function prepara(G) {
  const P = G.P, [x, z] = ENTRADA, L = vazio(); G.money = Math.max(G.money, 1e5); G.fome = G.sede = 100; G.gangue.marca = 0; G.intro = 0; for (const [id, n] of KIT) poe(L, id, n); G.mochila = L; G.slot = -1; G.weapon = 0; G.pente = balas(Object.fromEntries(Object.keys(ARMAS).map(k => [k, k === '2' ? 0 : ARMAS[k].pente || 0])));
  P.x = x; P.z = z; P.y = G.w.H(x, z); P.h = G.camYaw = Math.atan2(.47, .8827); P.hp = 100; P.vx = P.vz = 0; P.setPose(null); G.fresh = 0; G.hud.banner('Modo de teste', 'Bairro de São Sebastião. Nada disto fica gravado.');
}
