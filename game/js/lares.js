// Casas à venda na Mobilária: a lista, a compra, a venda e o que se faz à porta da casa que é nossa.
// Nunca se escreve o número da porta: são casas verdadeiras da vila e aqui os donos e os preços são inventados.
// O que cada um comprou fica gravado no seu próprio jogo (campo lr da gravação). Enquanto o servidor não guardar os donos, dois jogadores podem ter a mesma moradia.
// Por agora só está à venda a casa do quartel (qt). Já há regras para mais: ap = apartamento (os que se quiser), mo = moradia e es = casa especial (só uma por pessoa).
// [id, foto, tipo, rua, terra, área, x, z, para onde olha quem chega à porta, preço, frase]
export const LARES = [
  ['quartel', 10, 'qt', 'Rua do Castelo', 'Campo Maior', 16, 0, 0, 0, 7500, 'Um dos vãos do antigo quartel, encostado à muralha do castelo. Um quarto só, de teto abobadado, com uma cama e um armário.']
].map(([id, foto, t, rua, terra, m2, x, z, h, p, d]) => ({ id, foto, t, rua, terra, m2, x, z, h, p, d }));
export const TIPO = { qt: 'Casa do quartel', ap: 'Apartamento', mo: 'Moradia', es: 'Casa especial' };
const PORID = new Map(LARES.map(l => [l.id, l]));
// o sítio da porta só se sabe depois de o mundo estar feito
export function situaLares(w) { const q = w.casaQuartel, l = PORID.get('quartel'); if (!q) return; const u = q.m + .18; l.x = q.f.x(u, 1.1); l.z = q.f.z(u, 1.1); l.h = Math.atan2(-q.f.nx, -q.f.nz); }
export const lar = id => PORID.get(id);
export const eur = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' €';
export const venda = l => Math.round(l.p * .8 / 100) * 100;   // o que a Mobilária dá por uma casa nossa

// as casas de cada um: G.lares é um conjunto de ids
export const meus = G => LARES.filter(l => G.lares.has(l.id));
export const lerLares = v => new Set((Array.isArray(v) ? v : []).filter(k => PORID.has(k)));
// a porta de cada casa comprada passa a ser um sítio onde se pode carregar no E, com um H verde no mapa
export function poeLares(G) {
  G.shops = G.shops.filter(s => s.k !== 'lar'); for (const l of meus(G)) { const h = G.w.push(l.x, l.z, .36); G.shops.push({ k: 'lar', lar: l.id, x: h.px, z: h.pz, h: l.h, y: G.w.H(h.px, h.pz), name: `A tua casa, ${l.rua}`, t: 'H', c: '#2f7a48', big: 1 }); }
}
// porque é que não se pode comprar, ou nada se se puder
export function impede(G, l) {
  if (G.lares.has(l.id)) return 'Já é tua.';
  const outra = 'moes'.includes(l.t) && meus(G).find(q => 'moes'.includes(q.t)); if (outra) return `Só se pode ter uma moradia. Vende primeiro a da ${outra.rua}.`;
  return G.money < l.p ? `Faltam ${eur(l.p - G.money)}.` : '';
}
export function compra(G, l) { if (impede(G, l) || !G.paga(l.p)) return false; G.lares.add(l.id); poeLares(G); G.save(); return true; }
// uma casa com coisas no armário não se vende
export const cheia = G => G.armario.some(Boolean);
export function vende(G, l) { if (cheia(G) || !G.lares.delete(l.id)) return false; G.addMoney(venda(l)); poeLares(G); G.save(); return true; }
