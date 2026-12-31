// Casas à venda na Mobilária: a lista, a compra, a venda e o que se faz à porta da casa que é nossa.
// Nunca se escreve o número da porta: são casas verdadeiras da vila e aqui os donos e os preços são inventados.
// O que cada um comprou fica gravado no seu próprio jogo (campo lr da gravação). Enquanto o servidor não guardar os donos, dois jogadores podem ter a mesma moradia.
// Tipos: ap = apartamento (podem comprar todos), mo = moradia e es = casa especial (só uma por pessoa).
const DEG = 'Degolados', CM = 'Campo Maior';
// [id, foto, tipo, rua, terra, área, x, z, para onde olha quem chega à porta, preço, frase]
export const LARES = [
  ['dezembro', 0, 'ap', 'Rua 13 de Dezembro', CM, 58, 94.8, -22, 2.76, 12500, 'Prédio de varandas de ferro, a dois passos da Praça da República.'],
  ['portalegre', 1, 'ap', 'Rua de Portalegre', CM, 64, 512, -194.5, 2.37, 11000, 'Prédio de três pisos numa zona sossegada, com lugar para o carro à porta.'],
  ['moagem', 2, 'ap', 'Rua da Moagem', CM, 52, 297.7, -169, 2.54, 9500, 'Apartamento pequeno, perto dos cafés da Rua 25 de Abril.'],
  ['conde', 3, 'ap', "Rua Conde D'Avila", CM, 82, 151, 39.4, -1.48, 16000, 'Prédio antigo de paredes grossas, fresco no verão.'],
  ['badajoz', 4, 'mo', 'Rua de Badajoz', CM, 118, 251.6, -386.8, 2.35, 34000, 'Casa térrea comprida, de porta azul, numa rua larga.'],
  ['verde', 5, 'mo', 'Rua Dom Afonso Henriques', DEG, 105, -2667, -3205.5, .3, 26000, 'A casa verde com rodapé de pedra. Aldeia calma, boa vizinhança.'],
  ['louro', 6, 'mo', 'Av. Dr. Artur António Louro', DEG, 112, -2675.5, -3422.2, .82, 24000, 'Casa térrea de telha, na avenida.'],
  ['deus', 7, 'mo', 'Rua João de Deus', CM, 96, 79.7, -483.3, -1.62, 31000, 'Dois pisos e uma janela em arco. Sol de manhã.'],
  ['camoes', 8, 'mo', 'Rua Luís de Camões', DEG, 124, -2717.7, -3228, 1.93, 29500, 'Dois pisos com portadas claras e molduras cor de areia.'],
  ['seabra', 9, 'mo', 'Rua Visconde de Seabra', CM, 138, -110.3, -66.4, 1.14, 42000, 'Casa caiada de barra ocre, com varandas de ferro.'],
  ['costanilha', 10, 'mo', 'Rua da Costanilha Alta', CM, 102, -202.7, 72.7, -.89, 28000, 'Na encosta do castelo. A rua sobe, a vista compensa.'],
  ['ouguela', 11, 'mo', 'Rua de Ouguela', CM, 156, 626.5, -646.2, .67, 47500, 'Casa grande com alpendre de telha a toda a largura.'],
  ['estadio', 12, 'mo', 'Rua do Estádio', CM, 134, 653.7, -354.8, .76, 45000, 'Pátio à frente e o estádio a uns minutos a pé.'],
  ['portugal', 13, 'es', 'Rua Dom João de Portugal', CM, 210, 521.4, -412.7, -.77, 88000, 'Fachada comprida de dois pisos, cor de barro claro.'],
  ['elvas', 14, 'es', 'Rua de Elvas', CM, 196, 224.8, -353.8, -.73, 95000, 'A casa verde de esquina larga, com varandas. Não passa despercebida.'],
  ['praca', 15, 'es', 'Praça da República', CM, 184, 91.2, 56.8, -.28, 140000, 'Em plena Praça, com duas garagens por baixo. Não há outra assim.']
].map(([id, foto, t, rua, terra, m2, x, z, h, p, d]) => ({ id, foto, t, rua, terra, m2, x, z, h, p, d }));
export const TIPO = { ap: 'Apartamento', mo: 'Moradia', es: 'Casa especial' };
const PORID = new Map(LARES.map(l => [l.id, l]));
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
  const outra = l.t !== 'ap' && meus(G).find(q => q.t !== 'ap'); if (outra) return `Só se pode ter uma moradia. Vende primeiro a da ${outra.rua}.`;
  return G.money < l.p ? `Faltam ${eur(l.p - G.money)}.` : '';
}
export function compra(G, l) { if (impede(G, l) || !G.paga(l.p)) return false; G.lares.add(l.id); poeLares(G); G.save(); return true; }
export function vende(G, l) { if (!G.lares.delete(l.id)) return false; G.addMoney(venda(l)); poeLares(G); G.save(); return true; }
