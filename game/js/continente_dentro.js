// Interior jogável do Supermercado Continente Bom Dia de Campo Maior:
// - Portas automáticas de correr (entrada principal dupla e porta telescópica do bar encostada ao pilar SE)
// - Cafetaria / Bar Bom Dia compacto (balcão reduzido para metade com 1 única vitrine de pastelaria, máquina de café,
//   virado para os vidros da esplanada fechada, parede divisória completa atrás com mural de grãos e óculo oval)
// - Padaria perpendicular à parede do bar (ao longo da parede SE), seguida do mural refrigerado de legumes e Peixaria
// - Loja Well's com entrada ampla virada para o interior do Continente
// - 6 Caixas numeradas + Balcão de Apoio ao Cliente "CONTINENTE" à direita logo a seguir às caixas + Self-Checkout
// - Produtos detalhados com texturas dedicadas e formas 3D em todas as secções (sem blocos coloridos simples):
//   malas ranhuradas, pastelaria, padaria, fruta, legumes, peixaria, talho, laticínios, congelados, fraldas,
//   bazarão (frigideiras, tachos, eletrodomésticos, loiça, toalhas), mercearia, bebidas, limpeza e beleza.
import { THREE, Geo, rgb, lerp, clamp, damp, pick, hash, TAU } from './util.js';
import { Sala } from './sala.js';
import { Person, LOOK } from './actors.js';
import { ITENS, guarda, cabe, cheio } from './inventario.js';
import {
  Z_FUNDO, Z_FRENTE, Z_CAFE, X_ESPL, PORTA_MAIN, PORTA_DIR, PORTA_CAFE,
  H_PALA, H_TETO, ALT_PORTA, nivelContinente, texCanvas, desenhaAzulejo
} from './continente.js';

const X0 = 0.4, X1 = 49.3, ZF = Z_FUNDO, TETO = H_TETO;
const Z_PAR_BAR = -12.35; // parede divisória atrás do balcão do bar

const BCO = rgb(0xf4f4f0);
const PAREDE = rgb(0xeeede8);
const CHAO_A = rgb(0xdad9d4);
const CHAO_B = rgb(0xd2d1cc);
const CINZA_CL = rgb(0xc4c6c8);
const CINZA_MD = rgb(0x888d92);
const CINZA_ES = rgb(0x3a3e42);
const PRETO = rgb(0x1c1e21);
const INOX = rgb(0xc2c8cc);
const MAD_CL = rgb(0xd8a86a);
const MAD_MD = rgb(0xb88044);
const MAD_ES = rgb(0x6b4526);
const VERM = rgb(0xdc1e1a);
const LARANJA = rgb(0xe66e1a);
const AMAR = rgb(0xf4c41c);
const VERDE_CX = rgb(0x1f7e44);
const VERDE_L = rgb(0x4c9a3c);
const AZUL_W = rgb(0x2ca0dc);
const GELO = rgb(0xe9f3f8);
const CREME = rgb(0xe6decb);

const CARTA_CAFE = [
  { n: 'Bica', p: 1, d: 'Café Delta tirado na hora', s: 14, f: 0 },
  { n: 'Menu Pequeno-Almoço', p: 2, d: 'Galão ou café + pastel de nata ou croissant', s: 38, f: 34 },
  { n: 'Tosta Mista + Sumo', p: 4, d: 'Em pão de forma tostado com sumo natural', s: 45, f: 44 },
  { n: 'Menu Refeição do Dia', p: 5, d: 'Sopa + prato quente + bebida (4,95 €)', s: 50, f: 75 },
  { n: 'Bolo ou Salgado', p: 2, d: 'Pastel de nata, bola de berlim ou rissol', s: 5, f: 28 },
  { n: 'Água e bolachas', p: 2, d: 'Para levar no inventário', leva: 'agua' }
];

const CARTA_CAIXA = [
  { n: 'Compras para a Casita', p: 25, d: '→ Despensa da Casita (+4 refeições em casa)', casa: 4 },
  { n: 'Fruta da época', p: 2, d: '→ Inventário em baixo, teclas 1–8 (+25 fome, +40 sede)', leva: 'fruta' },
  { n: 'Pão com queijo', p: 3, d: '→ Inventário em baixo, teclas 1–8 (+40 fome, +40 sede)', leva: 'merenda' },
  { n: 'Água e bolachas', p: 2, d: '→ Inventário em baixo, teclas 1–8 (+20 fome, +45 sede)', leva: 'agua' }
];

const CARTA_WELLS = [
  { n: 'Penso rápido / Curativo', p: 10, d: 'Trata feridas ou guarda no inventário', cura: 1 },
  { n: 'Compensam', p: 3, d: 'Para a azia (+20 vida)', leva: 'compensam' },
  { n: 'Analgésicos', p: 6, d: 'Para as dores (+50 vida)', leva: 'analgesicos' }
];

const MAX_CESTO = 12;
const MAX_CASA_DESPENSA = 12;
const CARTAO_KEY = 'cmfixe_cartao_continente';

const icCor = d => `<svg class="cor" viewBox="0 0 64 64" aria-hidden="true">${d}</svg>`;
const IC = {
  casa: icCor('<path d="M13 22h38l3 34H10z" fill="#dc1e1a" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><path d="M22 22v-5a10 10 0 0 1 20 0v5" fill="none" stroke="#f0d8a8" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="39" r="9" fill="#fff"/><path d="M36 35a5.5 5.5 0 1 0 0 8" fill="none" stroke="#dc1e1a" stroke-width="3.5" stroke-linecap="round"/>'),
  peixe: icCor('<path d="M12 32c8-13 25-15 37-4l8-8v24l-8-8c-12 11-29 9-37-4z" fill="#7aa6c4" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><path d="M18 32c7-6 18-7 27-2" fill="none" stroke="#d4eaf6" stroke-width="2.5" stroke-linecap="round"/><circle cx="22" cy="29" r="2.4" fill="#14171a"/>'),
  carne: icCor('<path d="M12 36c0-13 13-22 27-20 11 1 16 10 14 20-2 11-12 16-24 15-10-1-17-6-17-15z" fill="#b82824" stroke="#0b0e12" stroke-width="2"/><path d="M17 36c1-9 10-15 21-14 7 1 11 7 10 14-1 7-8 10-17 9-8-1-15-4-14-9z" fill="#d94e42"/><circle cx="36" cy="33" r="4.5" fill="#f4eee0" stroke="#0b0e12" stroke-width="1.5"/>'),
  legumes: icCor('<rect x="11" y="28" width="42" height="24" rx="3" fill="#2a8842" stroke="#0b0e12" stroke-width="2"/><circle cx="23" cy="24" r="9" fill="#52b240" stroke="#0b0e12" stroke-width="1.8"/><circle cx="35" cy="22" r="9" fill="#e6761e" stroke="#0b0e12" stroke-width="1.8"/><circle cx="44" cy="25" r="7" fill="#d82a24" stroke="#0b0e12" stroke-width="1.8"/><path d="M15 36h34M15 44h34" stroke="#185428" stroke-width="2"/>'),
  pizza: icCor('<path d="M32 9 54 51a38 38 0 0 1-44 0z" fill="#f0c048" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><path d="M13 46a35 35 0 0 0 38 0l3 5a38 38 0 0 1-44 0z" fill="#c88234" stroke="#0b0e12" stroke-width="1.8"/><circle cx="32" cy="28" r="4.2" fill="#c8241e"/><circle cx="25" cy="39" r="4.2" fill="#c8241e"/><circle cx="39" cy="38" r="4.2" fill="#c8241e"/>'),
  vinho: icCor('<path d="M27 8h10v11l6 9v26a3 3 0 0 1-3 3H24a3 3 0 0 1-3-3V28l6-9z" fill="#26482a" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><rect x="27" y="6" width="10" height="5" fill="#b81e24" stroke="#0b0e12" stroke-width="1.5"/><rect x="22" y="32" width="20" height="14" fill="#f4eedc" stroke="#0b0e12" stroke-width="1.2"/><circle cx="32" cy="39" r="3.5" fill="#8c1d28"/>'),
  cesto: icCor('<path d="M10 26h44l-5 27H15z" fill="#dc1e1a" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><path d="M20 26 26 12M44 26 38 12" stroke="#1e2226" stroke-width="3.5" stroke-linecap="round"/><path d="M21 34v13M32 34v13M43 34v13" stroke="#961210" stroke-width="2.6" stroke-linecap="round"/>'),
  pagar: icCor('<circle cx="32" cy="32" r="22" fill="#2b944e" stroke="#0b0e12" stroke-width="2"/><path d="M39 22a11 11 0 1 0 0 20M21 29h14M21 35h13" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>'),
  cartao: icCor('<rect x="8" y="16" width="48" height="32" rx="4" fill="#dc1e1a" stroke="#0b0e12" stroke-width="2"/><rect x="8" y="23" width="48" height="7" fill="#f0c028"/><rect x="14" y="35" width="14" height="7" rx="1.5" fill="#f4f2ea"/>'),
  promo: icCor('<path d="M12 28 32 10h20v20L32 52 12 32z" fill="#f0be20" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><circle cx="44" cy="19" r="3" fill="#dc1e1a"/><path d="M24 38 38 24" stroke="#dc1e1a" stroke-width="3.2" stroke-linecap="round"/><circle cx="25" cy="27" r="2.6" fill="#dc1e1a"/><circle cx="37" cy="37" r="2.6" fill="#dc1e1a"/>'),
  cafe: icCor('<path d="M14 24h28v16a12 12 0 0 1-12 12h-4a12 12 0 0 1-12-12z" fill="#f2efe6" stroke="#0b0e12" stroke-width="2"/><path d="M42 27h5a5 5 0 0 1 0 10h-5" fill="none" stroke="#f2efe6" stroke-width="3.5"/><path d="M22 18c0-3 3-3 3-6M31 18c0-3 3-3 3-6" fill="none" stroke="#e0b87a" stroke-width="2.6" stroke-linecap="round"/>'),
  info: icCor('<circle cx="32" cy="32" r="22" fill="#2c84c8" stroke="#0b0e12" stroke-width="2"/><circle cx="32" cy="21" r="3.2" fill="#fff"/><path d="M32 29v15" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>'),
  limpar: icCor('<circle cx="32" cy="32" r="22" fill="#c8382c" stroke="#0b0e12" stroke-width="2"/><path d="M22 22 42 42M42 22 22 42" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/>'),
  voltar: icCor('<circle cx="32" cy="32" r="22" fill="#4a525a" stroke="#0b0e12" stroke-width="2"/><path d="M38 20 24 32l14 12" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>')
};

function iconeItem(it, secId = '') {
  if (it.leva && ITENS[it.leva]?.icone) return ITENS[it.leva].icone;
  if (it.cura) return ITENS.penso?.icone || IC.pagar;
  if (it.casa) {
    if (secId === 'peixaria') return IC.peixe;
    if (secId === 'talho') return IC.carne;
    if (secId === 'legumes' || secId === 'frutaria') return IC.legumes;
    if (secId === 'congelados') return IC.pizza;
    if (secId === 'bebidas') return IC.vinho;
    return IC.casa;
  }
  return IC.cafe;
}

const fmtEuro = v => Number.isInteger(v) ? `${v} €` : `${v.toFixed(2).replace('.', ',')} €`;
const distBox = (x, z, x0, x1, z0, z1) => Math.hypot(
  x < x0 ? x0 - x : x > x1 ? x - x1 : 0,
  z < z0 ? z0 - z : z > z1 ? z - z1 : 0
);

function carregaCartao() {
  try {
    const raw = JSON.parse(localStorage.getItem(CARTAO_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        ativo: !!raw.ativo,
        saldo: Math.max(0, Math.round((Number(raw.saldo) || 0) * 100) / 100),
        poupado: Math.max(0, Math.round((Number(raw.poupado) || 0) * 100) / 100)
      };
    }
  } catch { /* sem storage */ }
  return { ativo: false, saldo: 0, poupado: 0 };
}

// Catálogo de todas as secções compráveis do Continente & Well's (Bazarão excluído propositadamente!)
const SECCOES = {
  padaria: {
    nome: 'Padaria',
    sub: 'Pão fresco e pastelaria',
    itens: [
      { n: 'Pão alentejano quente', p: 2, d: '→ Inventário (1–8) · +38 fome', leva: 'pao_quente' },
      { n: 'Pão com queijo da padaria', p: 3, d: '→ Inventário (1–8) · +40 fome, +40 sede', leva: 'merenda' },
      { n: 'Saco de croissants & bolos', p: 3, d: '→ Inventário (1–8) · +30 fome', leva: 'chocolate' }
    ]
  },
  legumes: {
    nome: 'Legumes',
    sub: 'Mural refrigerado de frescos',
    itens: [
      { n: 'Salada pronta & tomate cherry', p: 2, d: '→ Inventário (1–8) · +25 fome, +40 sede', leva: 'fruta' },
      { n: 'Cabaz de legumes da horta', p: 4, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 }
    ]
  },
  frutaria: {
    nome: 'Frutaria',
    sub: 'Fruta da época e batata',
    itens: [
      { n: 'Laranja do Algarve & Maçã Gala', p: 2, d: '→ Inventário (1–8) · +25 fome, +40 sede', leva: 'fruta' },
      { n: 'Cacho de Banana da Madeira', p: 2, d: '→ Inventário (1–8) · +25 fome, +40 sede', leva: 'fruta' },
      { n: 'Saco de Batata & Cebola (3 kg)', p: 4, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 }
    ]
  },
  molhos: {
    nome: 'Molhos & Frutos Secos',
    sub: 'Temperos, azeites e frutos secos',
    itens: [
      { n: 'Mix de frutos secos & amendoins', p: 2, d: '→ Inventário (1–8) · +30 fome', leva: 'chocolate' },
      { n: 'Azeite alentejano & temperos', p: 6, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 }
    ]
  },
  queijos: {
    nome: 'Queijos & Take-Away',
    sub: 'Refeições prontas e queijaria',
    itens: [
      { n: 'Tabuleiro Frango & Salgados', p: 5, d: '→ Inventário (1–8) · +58 fome', leva: 'salgados' },
      { n: 'Queijo curado & pão rústico', p: 3, d: '→ Inventário (1–8) · +40 fome, +40 sede', leva: 'merenda' }
    ]
  },
  peixaria: {
    nome: 'Peixaria',
    sub: 'Peixe fresco e marisco no gelo',
    npc: 'peixeira',
    itens: [
      { n: 'Sardinha fresca da costa', p: 4, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 },
      { n: 'Dourada fresca de mar', p: 7, d: '→ Despensa da Casita · +2 refeições em casa', casa: 2 },
      { n: 'Lulas limpas & camarão', p: 8, d: '→ Despensa da Casita · +2 refeições em casa', casa: 2 }
    ]
  },
  talho: {
    nome: 'Talho & Charcutaria',
    sub: 'Carnes portuguesas e enchidos',
    npc: 'talhoNpc',
    itens: [
      { n: 'Tábua de presunto & chouriço', p: 4, d: '→ Inventário (1–8) · +58 fome', leva: 'salgados' },
      { n: 'Frango inteiro para assar', p: 5, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 },
      { n: 'Bifes de vaca & secretos', p: 8, d: '→ Despensa da Casita · +2 refeições em casa', casa: 2 }
    ]
  },
  laticinios: {
    nome: 'Laticínios',
    sub: 'Leite, iogurtes e manteigas',
    itens: [
      { n: 'Pack de iogurtes & leite fresco', p: 2, d: '→ Inventário (1–8) · +22 fome, +38 sede', leva: 'iogurte' },
      { n: 'Leite achocolatado fresco', p: 2, d: '→ Inventário (1–8) · +62 sede', leva: 'sumo' },
      { n: 'Queijo flamengo fatiado', p: 3, d: '→ Inventário (1–8) · +40 fome, +40 sede', leva: 'merenda' }
    ]
  },
  congelados: {
    nome: 'Congelados',
    sub: 'Croquetes, rissóis, pizzas e gelados',
    itens: [
      { n: 'Croquetes & Rissóis Continente', p: 4, d: '→ Inventário (1–8) · +58 fome', leva: 'salgados' },
      { n: 'Pote de gelado cremoso', p: 3, d: '→ Inventário (1–8) · +22 fome, +38 sede', leva: 'iogurte' },
      { n: 'Pizza congelada forno de pedra', p: 4, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 },
      { n: 'Medalhões de pescada & camarão', p: 7, d: '→ Despensa da Casita · +2 refeições em casa', casa: 2 }
    ]
  },
  fraldas: {
    nome: 'Fraldas & Bebé',
    sub: 'Puericultura e alimentação infantil',
    itens: [
      { n: 'Papa láctea & bolacha Maria', p: 2, d: '→ Inventário (1–8) · +22 fome, +38 sede', leva: 'iogurte' },
      { n: 'Toalhitas & cuidado suave', p: 4, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' },
      { n: 'Pack familiar de fraldas', p: 6, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 }
    ]
  },
  mercearia: {
    nome: 'Mercearia',
    sub: 'Massas, arroz, bolachas e conservas',
    itens: [
      { n: 'Bolachas & cereais Continente', p: 2, d: '→ Inventário (1–8) · +20 fome, +45 sede', leva: 'agua' },
      { n: 'Chocolate & batatas fritas', p: 2, d: '→ Inventário (1–8) · +30 fome', leva: 'chocolate' },
      { n: 'Pack arroz, massa & conservas', p: 6, d: '→ Despensa da Casita · +2 refeições em casa', casa: 2 }
    ]
  },
  bebidas: {
    nome: 'Bebidas & Garrafeira',
    sub: 'Águas, sumos e vinhos alentejanos',
    itens: [
      { n: 'Pack de água fresca', p: 2, d: '→ Inventário (1–8) · +20 fome, +45 sede', leva: 'agua' },
      { n: 'Sumo natural & refrigerante', p: 2, d: '→ Inventário (1–8) · +62 sede', leva: 'sumo' },
      { n: 'Vinho tinto alentejano', p: 5, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 }
    ]
  },
  limpeza: {
    nome: 'Limpeza',
    sub: 'Detergentes e higiene do lar',
    itens: [
      { n: 'Álcool & lenços desinfetantes', p: 3, d: '→ Inventário (1–8) · +20 vida', leva: 'compensam' },
      { n: 'Pack detergente & limpeza lar', p: 5, d: '→ Despensa da Casita · +1 refeição em casa', casa: 1 }
    ]
  },
  beleza: {
    nome: 'Beleza & Higiene',
    sub: 'Cuidado pessoal, champôs e cremes',
    itens: [
      { n: 'Champô & gel de banho', p: 4, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' },
      { n: 'Creme hidratante & protetor', p: 5, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' },
      { n: 'Kit primeiros cuidados', p: 7, d: '→ Inventário (1–8) · +50 vida', leva: 'analgesicos' }
    ]
  },
  impulso: {
    nome: 'Expositor das Caixas',
    sub: 'Snacks, pastilhas e bebidas frias',
    itens: [
      { n: 'Barra de chocolate & pastilhas', p: 2, d: '→ Inventário (1–8) · +30 fome', leva: 'chocolate' },
      { n: 'Lata energética fresca 33cl', p: 2, d: '→ Inventário (1–8) · +62 sede', leva: 'sumo' },
      { n: 'Batatas em tubo & água', p: 2, d: '→ Inventário (1–8) · +20 fome, +45 sede', leva: 'agua' }
    ]
  },
  wells_dermo: {
    nome: "Well's · Dermocosmética",
    sub: 'Cuidado dermatológico e solares',
    itens: [
      { n: 'Creme dermocosmético', p: 5, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' },
      { n: 'Protetor solar SPF50+', p: 6, d: '→ Inventário (1–8) · +50 vida', leva: 'analgesicos' }
    ]
  },
  wells_saude: {
    nome: "Well's · Saúde & Vitaminas",
    sub: 'Suplementos e farmácia',
    itens: [
      { n: 'Multivitamínico Well\'s', p: 5, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' },
      { n: 'Compensam', p: 3, d: '→ Inventário (1–8) · +20 vida', leva: 'compensam' },
      { n: 'Analgésicos', p: 6, d: '→ Inventário (1–8) · +50 vida', leva: 'analgesicos' }
    ]
  },
  wells_bebe: {
    nome: "Well's · Bebé & Puericultura",
    sub: 'Nutrição e cuidados infantis',
    itens: [
      { n: 'Leite infantil & papa', p: 3, d: '→ Inventário (1–8) · +22 fome, +38 sede', leva: 'iogurte' },
      { n: 'Creme calmante bebé', p: 5, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' }
    ]
  },
  wells_otica: {
    nome: "Well's · Ótica",
    sub: 'Colírios e cuidados oculares',
    itens: [
      { n: 'Gotas oculares hidratantes', p: 3, d: '→ Inventário (1–8) · +20 vida', leva: 'compensam' },
      { n: 'Kit cuidado ocular Well\'s', p: 5, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' }
    ]
  },
  wells_perfume: {
    nome: "Well's · Perfumaria",
    sub: 'Perfumes e coffrets',
    itens: [
      { n: 'Coffret bem-estar & perfume', p: 6, d: '→ Inventário (1–8) · +50 vida', leva: 'analgesicos' },
      { n: 'Água de colónia fresca', p: 4, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' }
    ]
  },
  wells_oral: {
    nome: "Well's · Higiene & Solares",
    sub: 'Higiene oral, banho e curativos',
    itens: [
      { n: 'Elixir & higiene oral', p: 4, d: '→ Inventário (1–8) · +35 vida', leva: 'vitaminas' },
      { n: 'Caixa de pensos rápidos', p: 9, d: '→ Inventário (1–8) · +100 vida', leva: 'penso' }
    ]
  }
};

const PROMO_SECS = ['padaria', 'frutaria', 'legumes', 'peixaria', 'talho', 'laticinios', 'congelados', 'mercearia', 'bebidas', 'queijos'];

// Caixas [x0, x1, z0, z1] de cada expositor comprável (Bazarão fica de fora!)
const ZONAS_SECCAO = [
  ['padaria', 0.44, 1.90, -19.2, -12.6],
  ['padaria', 4.14, 5.56, -18.26, -13.74],
  ['legumes', 0.44, 1.90, -34.6, -19.8],
  ['frutaria', 7.2, 12.2, -22.2, -19.4],
  ['frutaria', 14.4, 20.8, -22.2, -19.4],
  ['frutaria', 14.4, 20.8, -28.0, -25.0],
  ['frutaria', 5.6, 11.0, -33.6, -30.8],
  ['molhos', 5.6, 11.0, -28.0, -25.0],
  ['queijos', 14.2, 21.2, -33.6, -31.0],
  ['peixaria', 1.8, 13.8, -39.0, -36.3],
  ['talho', 15.2, 27.8, -39.0, -37.2],
  ['laticinios', 28.6, 40.0, -42.76, -41.54],
  ['congelados', 28.5, 33.3, -38.6, -36.2],
  ['congelados', 34.1, 38.9, -38.6, -36.2],
  ['fraldas', 40.6, 48.0, -42.76, -41.68],
  ['mercearia', 24.76, 26.04, -33.4, -18.08],
  ['mercearia', 29.16, 30.44, -33.4, -18.08],
  ['bebidas', 33.56, 34.84, -33.4, -18.08],
  ['bebidas', 13.0, 15.2, -14.8, -12.6],
  ['bebidas', 47.4, 49.1, -10.25, -4.15],
  ['limpeza', 37.96, 39.24, -33.4, -18.08],
  ['beleza', 42.76, 44.04, -32.4, -17.68],
  ['beleza', 48.28, 49.22, -33.8, -16.2],
  ['wells_dermo', 26.0, 31.0, -2.50, -1.96],
  ['wells_saude', 31.4, 37.2, -2.35, -1.80],
  ['wells_bebe', 25.60, 26.15, -8.1, -3.2],
  ['wells_otica', 36.85, 37.40, -8.1, -3.2],
  ['wells_perfume', 27.5, 30.6, -6.35, -5.55],
  ['wells_oral', 32.1, 35.2, -6.35, -5.55]
];

// Easter egg: resultados possíveis ao vasculhar os contentores do lixo no exterior
const LIXO_ESTRAGADO = [
  { hp: 16, f: 12, s: 0, msg: 'Comeste um iogurte fora de prazo do lixo! (-16 saúde, -12 fome)', fala: 'Argh! Este iogurte já tinha vida própria...' },
  { hp: 12, f: 16, s: 0, msg: 'A fruta do contentor estava podre! Dores de barriga (-12 saúde, -16 fome)', fala: 'Ui... não devia ter comido isto...' },
  { hp: 10, f: 0, s: 20, msg: 'Bebida morna e azeda do lixo! Ficaste com mais sede (-10 saúde, -20 sede)', fala: 'Blergh! Que sabor horrível!' },
  { hp: 22, f: 10, s: 12, msg: 'Croquete de há 3 dias! Intoxicação ligeira (-22 saúde, -10 fome, -12 sede)', fala: 'Nunca mais provo nada tirado do contentor...' }
];
const LIXO_BOM = [
  { id: 'pao_quente', f: 24, s: 0, msg: 'Achaste um pão ainda embalado das sobras da padaria!', fala: 'Ainda está macio e fechado! Que achado.' },
  { id: 'fruta', f: 18, s: 22, msg: 'Encontraste fruta quase intacta (só um toque)!', fala: 'Olha, está perfeitamente boa!' },
  { id: 'agua', f: 16, s: 24, msg: 'Achaste um pacote de bolachas fechado no contentor!', fala: 'Fechado de fábrica! Sorte a minha.' },
  { id: 'iogurte', f: 16, s: 20, msg: 'Iogurte no último dia de validade, ainda fresquinho!', fala: 'Mesmo a tempo de não ir para o lixo.' }
];

// ---------- desenhador detalhado de prateleiras de supermercado (garrafas, caixas, frascos, packs, etiquetas de preço)
function makeShelfMat(kind, repX = 4) {
  const isWhite = kind === 'beleza' || kind === 'wells' || kind === 'laticinios' || kind === 'fraldas';
  const rows = kind === 'bazarao' || kind === 'fraldas' ? 4 : 5;
  return texCanvas(512, 320, (g, W, H) => {
    g.fillStyle = kind === 'laticinios' ? '#dce8ef' : isWhite ? '#e7e9eb' : '#2d3136';
    g.fillRect(0, 0, W, H);
    const rH = H / rows;

    const bottle = (x, yB, bw, bh, body, cap, lbl) => {
      const nw = bw * 0.38, sh = bh * 0.24, bH = bh - sh;
      g.fillStyle = body;
      g.fillRect(x, yB - bH, bw, bH);
      g.beginPath();
      g.moveTo(x, yB - bH); g.lineTo(x + (bw - nw) / 2, yB - bh + 5);
      g.lineTo(x + (bw + nw) / 2, yB - bh + 5); g.lineTo(x + bw, yB - bH);
      g.closePath(); g.fill();
      g.fillStyle = cap; g.fillRect(x + (bw - nw) / 2 - 1, yB - bh, nw + 2, 6);
      g.fillStyle = lbl; g.fillRect(x + 1, yB - bH * 0.72, bw - 2, bH * 0.42);
      g.fillStyle = 'rgba(20,24,28,0.45)'; g.fillRect(x + 3, yB - bH * 0.56, bw - 6, 3);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x + 2, yB - bH + 2, Math.max(2, bw * 0.18), bH - 4);
    };

    const box = (x, yB, bw, bh, bg, stripe, accent) => {
      g.fillStyle = bg; g.fillRect(x, yB - bh, bw, bh);
      g.fillStyle = stripe; g.fillRect(x, yB - bh, bw, bh * 0.32);
      if (accent) {
        g.fillStyle = accent;
        g.beginPath(); g.arc(x + bw * 0.5, yB - bh * 0.40, Math.min(bw, bh) * 0.22, 0, TAU); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x + 4, yB - bh + 4, bw - 8, 4);
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1; g.strokeRect(x + 0.5, yB - bh + 0.5, bw - 1, bh - 1);
    };

    const jar = (x, yB, bw, bh, body, lid, lbl) => {
      g.fillStyle = body; g.fillRect(x + 1, yB - bh + 6, bw - 2, bh - 6);
      g.fillStyle = lid; g.fillRect(x, yB - bh, bw, 7);
      g.fillStyle = lbl; g.fillRect(x + 2, yB - bh * 0.62, bw - 4, bh * 0.38);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 3, yB - bh + 8, 3, bh - 10);
    };

    const jug = (x, yB, bw, bh, body, cap, lbl) => {
      g.fillStyle = body; g.fillRect(x, yB - bh + 7, bw, bh - 7);
      g.fillStyle = isWhite ? '#e7e9eb' : '#2d3136';
      g.fillRect(x + bw * 0.66, yB - bh + 12, bw * 0.20, bh * 0.36);
      g.fillStyle = cap; g.fillRect(x + bw * 0.20, yB - bh, bw * 0.30, 8);
      g.fillStyle = lbl; g.fillRect(x + 2, yB - bh * 0.52, bw * 0.62, bh * 0.34);
    };

    const carton = (x, yB, bw, bh, bg, band, cap) => {
      g.fillStyle = bg; g.fillRect(x, yB - bh + 6, bw, bh - 6);
      g.fillStyle = band; g.fillRect(x, yB - bh * 0.62, bw, bh * 0.34);
      g.fillStyle = cap; g.fillRect(x + bw * 0.3, yB - bh, bw * 0.4, 6);
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; g.strokeRect(x + 0.5, yB - bh + 6.5, bw - 1, bh - 7);
    };

    for (let r = 0; r < rows; r++) {
      const yTop = r * rH, yShelf = (r + 1) * rH - 8;
      const sg = g.createLinearGradient(0, yTop, 0, yTop + 16);
      sg.addColorStop(0, 'rgba(0,0,0,0.34)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sg; g.fillRect(0, yTop, W, 16);

      let x = 4, idx = 0;
      while (x < W - 10) {
        const s = hash(r * 19 + idx * 7, kind.length * 13);
        const yB = yShelf, maxH = rH - 14;
        if (kind === 'bebidas') {
          if (r === 0) {
            const pal = [['#1c8f42', '#e8e8e4', '#115e2a'], ['#c81e1a', '#1e1e20', '#ffffff'], ['#e87818', '#f5b822', '#fff2cc'], ['#2a78c8', '#1a4f96', '#d8f0ff']];
            const c = pal[Math.floor(idx / 3) % pal.length];
            bottle(x, yB, 17, maxH * 0.92, c[0], c[1], c[2]); x += 19;
          } else if (r === 1) {
            const pal = [['#c8e6f4', '#2274c4', '#2a80d0'], ['#d4eef8', '#c82026', '#d4242a'], ['#227c3e', '#d4b840', '#f4f0dc']];
            const c = pal[Math.floor(idx / 4) % pal.length];
            bottle(x, yB, 16, maxH * 0.90, c[0], c[1], c[2]); x += 18;
          } else if (r === 2) {
            const pal = [['#f08a1a', '#e84814', '#ffffff'], ['#e8c426', '#3a8c32', '#ffffff'], ['#d63042', '#8c1424', '#ffffff'], ['#5ca832', '#2b6a20', '#f4f2cc']];
            const c = pal[Math.floor(idx / 3) % pal.length];
            carton(x, yB, 22, maxH * 0.84, c[0], c[1], c[2]); x += 24;
          } else if (r === 3) {
            const pal = [['#223c24', '#8e1c24', '#f2ead4'], ['#2a241c', '#c89e32', '#f6f2e8'], ['#1d3220', '#1c1d20', '#e8d8b0']];
            const c = pal[Math.floor(idx / 3) % pal.length];
            bottle(x, yB, 15, maxH * 0.94, c[0], c[1], c[2]); x += 17;
          } else {
            const c = idx % 2 ? ['#1f6ab4', '#d8eefa', '#ffffff'] : ['#2a7838', '#f2c828', '#d41e1a'];
            box(x, yB, 42, maxH * 0.78, c[0], c[1], c[2]); x += 45;
          }
        } else if (kind === 'beleza') {
          if (r === 0) {
            const c = idx % 6 < 3 ? ['#e8bc2c', '#222426', '#ffffff'] : ['#222428', '#d8a62a', '#e8be3a'];
            bottle(x, yB, 16, maxH * 0.90, c[0], c[1], c[2]); x += 18;
          } else if (r === 1) {
            const c = idx % 8 < 5 ? ['#c81c24', '#9e141a', '#f2d8d8'] : ['#d85a7a', '#f2f0ee', '#ffffff'];
            bottle(x, yB, 15, maxH * 0.92, c[0], c[1], c[2]); x += 17;
          } else if (r === 2) {
            if (idx % 6 < 3) { bottle(x, yB, 16, maxH * 0.86, '#58b4ac', '#2e8880', '#eef8f6'); x += 18; }
            else { jar(x, yB, 22, maxH * 0.62, '#9a7ec8', '#6a4ea0', '#f4f0fa'); x += 24; }
          } else if (r === 3) {
            if (idx % 5 < 3) { bottle(x, yB, 18, maxH * 0.84, '#f5f4f0', '#3884c4', '#dcebf6'); x += 20; }
            else { jar(x, yB, 24, maxH * 0.54, '#f2eee6', '#d87624', '#e8903a'); x += 26; }
          } else {
            const c = idx % 4 < 2 ? ['#322624', '#c87228', '#e8a248'] : ['#26588c', '#183a62', '#d4e8f8'];
            bottle(x, yB, 17, maxH * 0.82, c[0], c[1], c[2]); x += 19;
          }
        } else if (kind === 'laticinios') {
          if (r === 0) {
            const pal = [['#f4f5f6', '#1e6ec0', '#1e6ec0'], ['#f4f5f6', '#d42024', '#d42024'], ['#f4f5f6', '#268c44', '#268c44']];
            const c = pal[Math.floor(idx / 4) % pal.length];
            carton(x, yB, 20, maxH * 0.90, c[0], c[1], c[2]); x += 22;
          } else if (r === 1) {
            const pal = [['#f5f4f0', '#e44e7a', '#f2a4bc'], ['#f5f4f0', '#f0c028', '#fae078'], ['#f5f4f0', '#329854', '#86d29e'], ['#f5f4f0', '#7e48a4', '#c49ee0']];
            const c = pal[Math.floor(idx / 2) % pal.length];
            box(x, yB, 30, maxH * 0.58, c[0], c[1], c[2]); x += 33;
          } else if (r === 2) {
            const pal = [['#f2921e', '#ffffff', '#e85814'], ['#6e3c20', '#f2c82a', '#f6e8cc'], ['#d83444', '#ffffff', '#f8d8dc']];
            const c = pal[Math.floor(idx / 3) % pal.length];
            bottle(x, yB, 17, maxH * 0.86, c[0], c[1], c[2]); x += 19;
          } else if (r === 3) {
            const pal = [['#f2cf38', '#d49a18', '#ffffff'], ['#f4f2ea', '#2678b8', '#d8ecf8'], ['#e8b644', '#b42224', '#f8e6b0']];
            const c = pal[Math.floor(idx / 2) % pal.length];
            box(x, yB, 32, maxH * 0.52, c[0], c[1], c[2]); x += 35;
          } else {
            const c = idx % 2 ? ['#1e64b4', '#f2f4f6', '#d82024'] : ['#c8a87a', '#9e7c50', '#f2e8cc'];
            box(x, yB, 46, maxH * 0.72, c[0], c[1], c[2]); x += 49;
          }
        } else if (kind === 'fraldas') {
          if (r < 2) {
            const pal = [['#6a3298', '#f2c828', '#ffffff'], ['#1f78c4', '#46b2e8', '#ffffff'], ['#269668', '#f4f2ea', '#f0b822'], ['#e8edf2', '#2684c8', '#52b4e8']];
            const c = pal[Math.floor(idx / 2) % pal.length];
            box(x, yB, 46, maxH * 0.88, c[0], c[1], c[2]); x += 49;
          } else if (r === 2) {
            const pal = [['#3698d4', '#ffffff', '#88d4f6'], ['#d86a98', '#ffffff', '#f6b8d0'], ['#48a878', '#ffffff', '#a4e0c0']];
            const c = pal[idx % pal.length];
            box(x, yB, 34, maxH * 0.62, c[0], c[1], c[2]); x += 37;
          } else {
            const pal = [['#dce4ec', '#2268b0', '#f0c028'], ['#f0e6cc', '#d88624', '#ffffff']];
            const c = pal[idx % pal.length];
            jar(x, yB, 28, maxH * 0.84, c[0], c[1], c[2]); x += 31;
          }
        } else if (kind === 'limpeza') {
          if (r === 0) {
            box(x, yB, 44, maxH * 0.86, '#f4f5f6', '#2882c8', '#e6f2fa');
            g.strokeStyle = 'rgba(0,0,0,0.16)'; g.strokeRect(x + 14, yB - maxH * 0.86, 16, maxH * 0.86);
            x += 47;
          } else if (r === 1 || r === 2) {
            const pal = [['#246cc0', '#e82624', '#f4f2ea'], ['#72349e', '#f2c828', '#f0e2fa'], ['#269856', '#ffffff', '#dcf4e4'], ['#e8781e', '#1e4fa0', '#fff0d8']];
            const c = pal[Math.floor(idx / 2) % pal.length];
            jug(x, yB, 28, maxH * 0.88, c[0], c[1], c[2]); x += 31;
          } else {
            const pal = [['#f2d028', '#1e68b4', '#ffffff'], ['#26a474', '#ffffff', '#d4f4e8'], ['#d83242', '#202224', '#ffffff']];
            const c = pal[Math.floor(idx / 3) % pal.length];
            bottle(x, yB, 18, maxH * 0.84, c[0], c[1], c[2]); x += 20;
          }
        } else if (kind === 'wells') {
          const pal = [['#f8fafc', '#2694d0', '#70c2ea'], ['#f8fafc', '#e67824', '#f6c288'], ['#f8fafc', '#2ca064', '#94dbb4'], ['#f8fafc', '#d85c88', '#f4b4ca'], ['#e8f2f8', '#1e6ca0', '#ffffff']];
          const c = pal[(r + Math.floor(idx / 3)) % pal.length];
          if ((r + idx) % 3 === 0) { bottle(x, yB, 15, maxH * 0.82, c[0], c[1], c[2]); x += 18; }
          else { box(x, yB, 24, maxH * 0.78, c[0], c[1], c[2]); x += 27; }
        } else if (kind === 'bazarao') {
          if (r === 0) {
            const pal = [['#f0f0ec', '#d42024', '#383c42'], ['#e8eef2', '#1e6eb8', '#222428'], ['#f4ece0', '#e0781e', '#4a4e54']];
            const c = pal[idx % pal.length];
            box(x, yB, 46, maxH * 0.88, c[0], c[1], c[2]); x += 50;
          } else if (r === 1) {
            for (let k = 0; k < 4; k++) {
              g.fillStyle = idx % 2 ? '#26292d' : '#b8c0c4';
              g.fillRect(x, yB - 9 - k * 10, 42, 7);
              g.fillStyle = '#d42420'; g.fillRect(x + 42, yB - 8 - k * 10, 14, 4);
            }
            x += 62;
          } else if (r === 2) {
            const cols = ['#2a4c78', '#d89a28', '#b85038', '#4a7a5c', '#e6ded0'];
            for (let k = 0; k < 3; k++) {
              g.fillStyle = cols[(idx + k) % cols.length];
              g.fillRect(x, yB - 14 - k * 14, 48, 12);
              g.strokeStyle = 'rgba(0,0,0,0.18)'; g.strokeRect(x, yB - 14 - k * 14, 48, 12);
            }
            x += 54;
          } else {
            const c = idx % 2 ? ['#3680b8', '#ffffff', '#88c4ec'] : ['#e6e4de', '#3a3e42', '#d49a38'];
            box(x, yB, 48, maxH * 0.76, c[0], c[1], c[2]); x += 52;
          }
        } else {
          if (r === 0) {
            const pal = [['#f0c020', '#d41e1a', '#ffffff'], ['#1e5ea8', '#f2c828', '#ffffff'], ['#c8221e', '#1e1e20', '#f0a822'], ['#6e3c20', '#e8b648', '#f8ecd0']];
            const c = pal[Math.floor(idx / 2) % pal.length];
            box(x, yB, 34, maxH * 0.90, c[0], c[1], c[2]); x += 37;
          } else if (r === 1) {
            const pal = [['#2460a8', '#f2cc2c', '#f4e08a'], ['#c82622', '#f4f2ea', '#e8a828'], ['#287c44', '#f2e8cc', '#d49a28']];
            const c = pal[Math.floor(idx / 3) % pal.length];
            box(x, yB, 24, maxH * 0.80, c[0], c[1], c[2]); x += 26;
          } else if (r === 2) {
            if (idx % 5 < 3) { bottle(x, yB, 15, maxH * 0.92, '#3d5824', '#c89a28', '#f4e8b4'); x += 17; }
            else { jar(x, yB, 20, maxH * 0.72, '#c8261e', '#f2f0ea', '#f4e8c4'); x += 22; }
          } else if (r === 3) {
            const pal = [['#d88824', '#6e3218', '#f8e6b8'], ['#247044', '#f2c824', '#ffffff'], ['#c83028', '#f2c824', '#ffffff']];
            const c = pal[Math.floor(idx / 2) % pal.length];
            box(x, yB, 28, maxH * 0.76, c[0], c[1], c[2]); x += 31;
          } else {
            const pal = [['#1e64a8', '#c8ced2', '#f2c828'], ['#d02820', '#c8ced2', '#f8f6f0'], ['#2c8848', '#c8ced2', '#f0d864']];
            const c = pal[Math.floor(idx / 3) % pal.length];
            jar(x, yB, 22, maxH * 0.56, c[0], c[1], c[2]); x += 24;
          }
        }
        idx++;
        if (s > 0.88) x += 4;
      }

      g.fillStyle = isWhite ? '#f4f4f0' : '#4a4e54';
      g.fillRect(0, yShelf, W, 4);
      g.fillStyle = kind === 'wells' ? '#2ca0dc' : '#f0c01c';
      g.fillRect(0, yShelf + 3, W, 6);
      for (let tx = 14; tx < W - 20; tx += 64) {
        g.fillStyle = '#ffffff'; g.fillRect(tx, yShelf + 3, 24, 6);
        g.fillStyle = '#1c1e20'; g.fillRect(tx + 3, yShelf + 5, 16, 2);
      }
    }
  }, { basic: true, repeat: [repX, 1] }).m;
}

// ---------- texturas detalhadas de artigos expostos (zero blocos coloridos lisos!)
function makeTexSet() {
  const makeAzPB = repX => texCanvas(256, 256, (g, W, H) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      desenhaAzulejo(g, i * 128, j * 128, 128, '#2b2e33', '#ecebe6', '#c6c5be');
    }
  }, { basic: true, repeat: [repX, 1] }).m;

  const azPBBar = makeAzPB(5);
  const azPBPeixe = makeAzPB(14);

  const azPBCol = texCanvas(256, 512, (g, W, H) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      desenhaAzulejo(g, i * 128, j * 128, 128, '#2b2e33', '#eeede8', '#c8c7c0');
    }
  }, { basic: true, repeat: [1, 2] }).m;

  const azVerde = texCanvas(256, 256, (g, W, H) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      desenhaAzulejo(g, i * 128, j * 128, 128, '#2d684a', '#edf2ee', '#b5cbc0');
    }
  }, { basic: true, repeat: [8, 2] }).m;

  const muralCafe = texCanvas(512, 360, (g, W, H) => {
    g.fillStyle = '#241710'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 280; i++) {
      const x = hash(i, 1.3) * W, y = hash(i, 2.7) * H;
      const rx = 14 + hash(i, 3.1) * 12, ry = rx * 0.68, ang = hash(i, 4.9) * TAU;
      const l = 0.72 + hash(i, 5.5) * 0.52;
      g.save(); g.translate(x, y); g.rotate(ang);
      g.fillStyle = `rgb(${56 * l | 0},${34 * l | 0},${22 * l | 0})`;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(18,10,5,0.75)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(-rx * 0.7, 0); g.quadraticCurveTo(0, ry * 0.25, rx * 0.7, 0); g.stroke();
      g.strokeStyle = 'rgba(130,86,52,0.22)'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(-rx * 0.15, -ry * 0.22, rx * 0.55, ry * 0.35, 0, Math.PI, TAU); g.stroke();
      g.restore();
    }
    const gr = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.65);
    gr.addColorStop(0, 'rgba(12,6,3,0.18)'); gr.addColorStop(1, 'rgba(8,4,2,0.68)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#e0201a'; g.font = '900 66px Arial,Helvetica,sans-serif';
    g.fillText('CONTINENTE', W / 2, H * 0.48);
    g.fillStyle = '#f28b18'; g.font = 'italic 700 56px "Segoe Script",Georgia,serif';
    g.fillText('bom dia', W * 0.63, H * 0.66);
  }, { basic: true }).m;

  const menuPoster = (titulo, preco, linha1, linha2, corTop) => texCanvas(256, 384, (g, W, H) => {
    g.fillStyle = '#2d282c'; g.fillRect(0, 0, W, H);
    g.fillStyle = corTop; g.fillRect(0, 0, W, 82);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 22px Arial,sans-serif'; g.fillText('MENU', W / 2, 26);
    g.font = '900 24px Arial,sans-serif'; g.fillText(titulo, W / 2, 56, W - 20);
    g.fillStyle = '#ede6d8'; g.beginPath(); g.arc(W / 2, 166, 62, 0, TAU); g.fill();
    g.fillStyle = '#d69642'; g.beginPath(); g.arc(W / 2, 166, 46, 0, TAU); g.fill();
    g.fillStyle = '#8b451c'; g.beginPath(); g.arc(W / 2 + 12, 160, 22, 0, TAU); g.fill();
    g.fillStyle = '#f2b824'; g.font = '900 48px Arial,sans-serif'; g.fillText(preco, W / 2, 272);
    g.fillStyle = '#ecebe6'; g.font = '600 20px Arial,sans-serif';
    g.fillText(linha1, W / 2, 322, W - 20);
    g.fillText(linha2, W / 2, 352, W - 20);
  }, { basic: true }).m;

  // Tabuleiro ilustrado da vitrine de pastelaria do bar (croissants, pastéis de nata, bolas de berlim, donuts)
  const pastelariaTab = texCanvas(512, 192, (g, W, H) => {
    g.fillStyle = '#d4d8dc'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#9aa0a6'; g.lineWidth = 4; g.strokeRect(4, 4, W - 8, H - 8);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) {
      const cx = 36 + i * 62, cy = 48 + j * 88;
      if (i < 2) {
        // pastel de nata caramelizado
        g.fillStyle = '#c88430'; g.beginPath(); g.arc(cx, cy, 22, 0, TAU); g.fill();
        g.fillStyle = '#f2c84a'; g.beginPath(); g.arc(cx, cy, 16, 0, TAU); g.fill();
        g.fillStyle = '#5a2d12'; g.beginPath(); g.arc(cx - 5, cy - 3, 5, 0, TAU); g.fill();
        g.beginPath(); g.arc(cx + 6, cy + 4, 4, 0, TAU); g.fill();
      } else if (i < 4) {
        // croissant folhado dourado
        g.fillStyle = '#d68a2c'; g.beginPath(); g.ellipse(cx, cy, 24, 14, -0.25, 0, TAU); g.fill();
        g.strokeStyle = '#9e5c16'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(cx - 10, cy - 10); g.lineTo(cx - 6, cy + 10); g.moveTo(cx + 4, cy - 11); g.lineTo(cx + 8, cy + 10); g.stroke();
      } else if (i < 6) {
        // bola de berlim polvilhada
        g.fillStyle = '#d89a42'; g.beginPath(); g.arc(cx, cy, 22, 0, TAU); g.fill();
        g.fillStyle = '#f6e28a'; g.fillRect(cx - 20, cy - 3, 40, 6);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(cx, cy - 6, 12, 0, TAU); g.fill();
      } else {
        // donut glacé chocolate/rosa
        g.fillStyle = j ? '#4a2618' : '#e07298'; g.beginPath(); g.arc(cx, cy, 21, 0, TAU); g.fill();
        g.fillStyle = '#d4d8dc'; g.beginPath(); g.arc(cx, cy, 7, 0, TAU); g.fill();
      }
    }
    // etiquetas pequenas de preço à frente
    for (let i = 0; i < 6; i++) {
      g.fillStyle = '#1e2022'; g.fillRect(22 + i * 82, H - 20, 44, 16);
      g.fillStyle = '#ffffff'; g.font = '700 11px Arial,sans-serif'; g.textAlign = 'center';
      g.fillText(['0,45€', '0,99€', '1,10€', '0,89€', '1,25€', '0,75€'][i], 44 + i * 82, H - 8);
    }
  }, { basic: true }).m;

  // Fundo quente da Padaria (cestos de pão rústico, baguetes, papo-secos e fornos)
  const padariaFundo = texCanvas(512, 256, (g, W, H) => {
    g.fillStyle = '#4e321c'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 4; r++) {
      const yB = (r + 1) * 64 - 8;
      g.fillStyle = '#7a502c'; g.fillRect(0, yB - 24, W, 24);
      // entrançado de verga nos cestos
      g.strokeStyle = '#5c381a'; g.lineWidth = 2;
      for (let x = 0; x < W; x += 14) { g.beginPath(); g.moveTo(x, yB - 24); g.lineTo(x + 8, yB); g.stroke(); }
      for (let i = 0; i < 11; i++) {
        const cx = 24 + i * 46;
        g.fillStyle = i % 2 ? '#d8983c' : '#c47c28';
        g.beginPath(); g.ellipse(cx, yB - 26, 20, 14, 0, 0, TAU); g.fill();
        g.fillStyle = '#f2d492'; g.fillRect(cx - 10, yB - 31, 20, 3);
      }
      g.fillStyle = '#c8924e'; g.fillRect(0, yB, W, 5);
      g.fillStyle = '#221f1d'; g.fillRect(18, yB - 6, 48, 12); g.fillRect(210, yB - 6, 48, 12); g.fillRect(390, yB - 6, 48, 12);
    }
  }, { basic: true, repeat: [2, 1] }).m;

  // Mural refrigerado de legumes em cestos de verga pretos com etiquetas de preço (Foto 9!)
  const legumesMural = texCanvas(1024, 320, (g, W, H) => {
    g.fillStyle = '#181a1c'; g.fillRect(0, 0, W, H);
    const items = [
      ['#56ad36', '#86d254', 'ALFACE', '1,29'], ['#3a1834', '#5c2c54', 'BERINGELA', '1,99'],
      ['#78be44', '#a4dc68', 'AIPO', '2,09'], ['#4e8e42', '#e4ece0', 'ALHO FR.', '1,99'],
      ['#6a222c', '#983644', 'ALF. ROXA', '2,49'], ['#e03c22', '#f46a44', 'TOMATE', '1,79'],
      ['#2d7432', '#4c9e4c', 'ESPINAFRE', '2,29'], ['#ea761c', '#f8a244', 'CENOURA', '0,95'],
      ['#2c5a2c', '#467c42', 'BRÓCOLOS', '1,89'], ['#62a838', '#90cc5a', 'COUVE', '0,99']
    ];
    for (let r = 0; r < 4; r++) {
      const yB = (r + 1) * 80 - 10;
      for (let i = 0; i < 10; i++) {
        const bx = 6 + i * 102, bw = 96;
        const it = items[(i + r * 3) % items.length];
        // monte de verduras / legumes dentro do cesto
        for (let k = 0; k < 14; k++) {
          const px = bx + 10 + hash(k + i * 7, r * 11) * (bw - 20);
          const py = yB - 20 - hash(r * 5 + k, i * 13) * 32;
          g.fillStyle = k % 2 ? it[0] : it[1];
          g.beginPath(); g.ellipse(px, py, 10 + hash(k, i) * 7, 8 + hash(i, k) * 5, hash(k, r) * 3, 0, TAU); g.fill();
        }
        // cesto preto entrançado à frente
        g.fillStyle = '#202226'; g.fillRect(bx, yB - 22, bw, 20);
        g.strokeStyle = '#383c42'; g.lineWidth = 1.5;
        for (let s = 4; s < bw; s += 8) { g.beginPath(); g.moveTo(bx + s, yB - 22); g.lineTo(bx + s, yB - 2); g.stroke(); }
        g.beginPath(); g.moveTo(bx, yB - 14); g.lineTo(bx + bw, yB - 14); g.moveTo(bx, yB - 7); g.lineTo(bx + bw, yB - 7); g.stroke();
        // etiqueta preta estilo ardósia Continente (Foto 9!)
        g.fillStyle = '#141618'; g.fillRect(bx + 18, yB - 24, 52, 24);
        g.fillStyle = '#ffffff'; g.fillRect(bx + 20, yB - 22, 48, 8);
        g.fillStyle = '#d4201c'; g.beginPath(); g.arc(bx + 63, yB - 18, 3, 0, TAU); g.fill();
        g.fillStyle = '#ffffff'; g.font = '900 13px Arial,sans-serif'; g.textAlign = 'center';
        g.fillText('€ ' + it[3], bx + 44, yB - 3);
      }
      g.fillStyle = '#34383d'; g.fillRect(0, yB, W, 6);
    }
  }, { basic: true, repeat: [2, 1] }).m;

  // Caixotes verdes de fruta vistos de cima (laranjas, maçãs, bananas, pêras, ananás — Foto 8!)
  const frutaTopo = (c1, c2, c3) => texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#1a6838'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#154e2a'; g.fillRect(10, 10, W - 20, H - 20);
    for (let i = 0; i < 65; i++) {
      const px = 22 + hash(i, 3.1) * (W - 44), py = 22 + hash(i, 7.3) * (H - 44);
      const r = 13 + hash(i, 5.7) * 9;
      g.fillStyle = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(px - r * 0.28, py - r * 0.28, r * 0.35, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1.5; g.stroke();
    }
  }, { basic: true }).m;

  // Cama de gelo da Peixaria com peixe prateado, salmão, camarão, polvo e etiquetas (Foto 5!)
  const peixariaGelo = texCanvas(1024, 256, (g, W, H) => {
    g.fillStyle = '#e8f2f8'; g.fillRect(0, 0, W, H);
    // textura de gelo picado
    for (let i = 0; i < 400; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.75)' : 'rgba(180,210,228,0.45)';
      g.fillRect(hash(i, 1) * W, hash(i, 2) * H, 14, 10);
    }
    // camarão alaranjado à esquerda
    for (let i = 0; i < 38; i++) {
      const px = 24 + hash(i, 4) * 145, py = 26 + hash(i, 5) * 185;
      g.fillStyle = '#f07c54'; g.beginPath(); g.ellipse(px, py, 16, 7, hash(i, 6) * 3, 0, TAU); g.fill();
    }
    // douradas e robalos prateados ao centro
    for (let i = 0; i < 24; i++) {
      const px = 200 + (i % 8) * 52 + hash(i, 3) * 12, py = 46 + Math.floor(i / 8) * 66;
      g.fillStyle = i % 3 ? '#889aa6' : '#6c7e8c';
      g.beginPath(); g.ellipse(px, py, 26, 11, -0.15, 0, TAU); g.fill();
      g.fillStyle = '#dce6ec'; g.beginPath(); g.ellipse(px, py + 3, 20, 4, -0.15, 0, TAU); g.fill();
      g.fillStyle = '#181a1c'; g.beginPath(); g.arc(px - 16, py - 2, 2.5, 0, TAU); g.fill();
    }
    // postas de salmão rosado
    for (let i = 0; i < 14; i++) {
      const px = 650 + (i % 5) * 40, py = 48 + Math.floor(i / 5) * 62;
      g.fillStyle = '#f08262'; g.beginPath(); g.ellipse(px, py, 18, 12, 0.2, 0, TAU); g.fill();
      g.strokeStyle = '#ffd8cc'; g.lineWidth = 2; g.beginPath(); g.moveTo(px - 10, py - 6); g.lineTo(px + 10, py + 6); g.stroke();
    }
    // amêijoas e marisco à direita
    for (let i = 0; i < 45; i++) {
      g.fillStyle = i % 2 ? '#787e84' : '#9aa0a6';
      g.beginPath(); g.arc(870 + hash(i, 8) * 130, 30 + hash(i, 9) * 185, 8, 0, TAU); g.fill();
    }
    // etiquetas pretas de preço
    for (const [px, pr] of [[95, '9,99€'], [310, '12,99€'], [480, '6,49€'], [710, '10,99€'], [910, '8,99€']]) {
      g.fillStyle = '#1a1c20'; g.fillRect(px, 198, 66, 36);
      g.fillStyle = '#ffffff'; g.font = '800 18px Arial,sans-serif'; g.textAlign = 'center'; g.fillText(pr, px + 33, 222);
    }
  }, { basic: true }).m;

  // Caixote laranja de sardinhas no gelo (Foto 5!)
  const sardinhasGelo = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#e6f0f6'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 36; i++) {
      const x = 24 + hash(i, 1.4) * (W - 48), y = 24 + hash(i, 2.8) * (H - 48), ang = hash(i, 4.1) * TAU;
      g.save(); g.translate(x, y); g.rotate(ang);
      g.fillStyle = '#6c8294'; g.beginPath(); g.ellipse(0, 0, 34, 7, 0, 0, TAU); g.fill();
      g.fillStyle = '#dbe6ee'; g.beginPath(); g.ellipse(0, 2, 28, 3, 0, 0, TAU); g.fill();
      g.restore();
    }
  }, { basic: true }).m;

  // Painel traseiro do Talho: azulejo branco, câmara de maturação com carnes penduradas, enchidos e preços
  const talhoFundo = texCanvas(1024, 384, (g, W, H) => {
    g.fillStyle = '#f2f1ed'; g.fillRect(0, 0, W, H);
    // azulejo metro branco de talho
    g.strokeStyle = '#d4d6d8'; g.lineWidth = 2;
    for (let y = 0; y < H; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      const off = (y / 32) % 2 ? 32 : 0;
      for (let x = off; x < W; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
    }
    // faixa superior bordô "TALHO · CARNE PORTUGUESA"
    g.fillStyle = '#6c1e20'; g.fillRect(0, 0, W, 56);
    g.fillStyle = '#ffffff'; g.font = '900 30px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('TALHO TRADICIONAL · CARNE PORTUGUESA · CHARCUTARIA', W / 2, 29);
    // 2 câmaras frigoríficas envidraçadas com carnes penduradas lá dentro
    for (const [cx, cw] of [[36, 390], [598, 390]]) {
      g.fillStyle = '#242628'; g.fillRect(cx - 8, 72, cw + 16, 286);
      g.fillStyle = '#dcdad4'; g.fillRect(cx, 80, cw, 270);
      g.fillStyle = '#9aa0a6'; g.fillRect(cx, 98, cw, 10);
      for (let i = 0; i < 6; i++) {
        const mx = cx + 34 + i * 62;
        g.strokeStyle = '#5c6066'; g.lineWidth = 4; g.beginPath(); g.moveTo(mx, 102); g.lineTo(mx, 134); g.stroke();
        // peças de carne / presuntos / costeletões
        g.fillStyle = i % 3 === 0 ? '#9c2422' : i % 3 === 1 ? '#b83c34' : '#7a3424';
        g.beginPath(); g.ellipse(mx, 204, 24, 68, 0, 0, TAU); g.fill();
        g.fillStyle = '#f2ded4'; g.beginPath(); g.ellipse(mx - 6, 198, 8, 34, 0.15, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2; g.stroke();
      }
      // reflexo de vidro na câmara
      g.fillStyle = 'rgba(220,240,250,0.18)'; g.fillRect(cx, 80, cw, 270);
      g.strokeStyle = '#3a3e42'; g.lineWidth = 6; g.strokeRect(cx + cw / 2, 80, 2, 270);
    }
    // ardósia central com cortes e preços
    g.fillStyle = '#1b1d20'; g.fillRect(452, 76, 120, 278);
    g.strokeStyle = '#8b5a2b'; g.lineWidth = 6; g.strokeRect(452, 76, 120, 278);
    g.fillStyle = '#f2c438'; g.font = '900 18px Arial,sans-serif'; g.fillText('PREÇOS/KG', 512, 106);
    const pr = [['VACA', '11,99€'], ['PORCO', '5,49€'], ['FRANGO', '3,29€'], ['CHOURIÇO', '4,99€'], ['PRESUNTO', '14,90€']];
    pr.forEach(([nm, pv], idx) => {
      g.fillStyle = '#f4f2ea'; g.font = '700 14px Arial,sans-serif'; g.fillText(nm, 512, 142 + idx * 42);
      g.fillStyle = '#ff9848'; g.font = '900 18px Arial,sans-serif'; g.fillText(pv, 512, 160 + idx * 42);
    });
  }, { basic: true }).m;

  // Prateleira ilustrada de Molhos, Temperos & Frutos Secos (sem bloco preto!)
  const molhosSecos = texCanvas(512, 256, (g, W, H) => {
    g.fillStyle = '#f0ebe0'; g.fillRect(0, 0, W, H);
    const rows = 3, rH = H / rows;
    for (let r = 0; r < rows; r++) {
      const yB = (r + 1) * rH - 8;
      let x = 8, idx = 0;
      while (x < W - 18) {
        if (r === 0) {
          // sacos kraft de frutos secos (amêndoa, noz, passa, pistácio)
          const bg = ['#d4a464', '#c88c44', '#a86a34', '#e0b872'][idx % 4];
          const acc = ['#5a8c32', '#c82820', '#6a3688', '#d87818'][idx % 4];
          g.fillStyle = bg; g.fillRect(x, yB - 62, 34, 62);
          g.fillStyle = acc; g.fillRect(x, yB - 62, 34, 16);
          g.fillStyle = '#f6f2e8'; g.beginPath(); g.arc(x + 17, yB - 28, 10, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.22)'; g.strokeRect(x, yB - 62, 34, 62);
          x += 38;
        } else {
          // frascos e garrafas de molhos (ketchup, maionese, mostarda, barbecue, azeite)
          const pal = [['#c81e1a', '#f2f0ea', '#ffffff'], ['#f4e8b0', '#2068b4', '#e8c422'], ['#e8b61c', '#222426', '#c81e1a'], ['#4a2418', '#e87818', '#f6e2b4'], ['#3c5824', '#c89828', '#f4e6b4']];
          const c = pal[(idx + r * 2) % pal.length];
          g.fillStyle = c[0]; g.fillRect(x + 2, yB - 50, 20, 50);
          g.fillStyle = c[1]; g.fillRect(x + 6, yB - 62, 12, 12);
          g.fillStyle = c[2]; g.fillRect(x + 4, yB - 36, 16, 22);
          x += 26;
        }
        idx++;
      }
      g.fillStyle = '#c89858'; g.fillRect(0, yB, W, 5);
      g.fillStyle = '#f0c01c'; g.fillRect(0, yB + 3, W, 5);
    }
  }, { basic: true, repeat: [3, 1] }).m;

  // Ecrã e identificação das caixas Self-Checkout
  const selfCheck = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#1b6ca8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.fillRect(14, 14, W - 28, 134);
    g.fillStyle = '#dc1e1a'; g.font = '900 24px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CONTINENTE', W / 2, 46);
    g.fillStyle = '#222428'; g.font = '800 26px Arial,sans-serif'; g.fillText('SELF', W / 2, 86);
    g.fillText('CHECKOUT', W / 2, 118);
    g.fillStyle = '#22a854'; g.fillRect(28, 174, W - 56, 52);
    g.fillStyle = '#ffffff'; g.font = '900 24px Arial,sans-serif'; g.fillText('INICIAR', W / 2, 200);
  }, { basic: true }).m;

  // Vitrina do Talho & Charcutaria (tabuleiros pretos com bifes, costeletas, frango, chouriços e queijos)
  const talhoVitrina = texCanvas(1024, 256, (g, W, H) => {
    g.fillStyle = '#eae8e2'; g.fillRect(0, 0, W, H);
    const cuts = [
      ['#b22626', '#f2d8d0', 'VACA'], ['#cc4438', '#f6ded4', 'PORCO'], ['#d87a52', '#f8ece2', 'FRANGO'],
      ['#94201c', '#e8b8a8', 'NOVILHO'], ['#8c2a22', '#c85838', 'CHOURIÇO'], ['#e8c456', '#f8e69a', 'QUEIJO']
    ];
    for (let i = 0; i < 10; i++) {
      const tx = 10 + i * 101, c = cuts[i % cuts.length];
      g.fillStyle = '#1e2022'; g.fillRect(tx, 22, 92, 180);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = c[0]; g.beginPath(); g.ellipse(tx + 46, 52 + k * 30, 34, 12, 0, 0, TAU); g.fill();
        g.strokeStyle = c[1]; g.lineWidth = 2; g.beginPath(); g.moveTo(tx + 24, 50 + k * 30); g.lineTo(tx + 66, 54 + k * 30); g.stroke();
      }
      g.fillStyle = '#1a1c20'; g.fillRect(tx + 14, 210, 64, 30);
      g.fillStyle = '#ffffff'; g.font = '800 13px Arial,sans-serif'; g.textAlign = 'center'; g.fillText(c[2], tx + 46, 230);
    }
  }, { basic: true }).m;

  // Mala de viagem ranhurada com medalhão circular central (fiel à Foto 6!)
  const makeMalaMat = (hex, medHex = '#3cb4c8') => texCanvas(192, 256, (g, W, H) => {
    g.fillStyle = hex; g.fillRect(0, 0, W, H);
    // moldura do fecho-éclair
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16);
    // nervuras horizontais da mala rígida
    for (let y = 26; y < H - 24; y += 16) {
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(16, y, W - 32, 4);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(16, y + 4, W - 32, 4);
    }
    // medalhão central circular (como nas malas cinzentas da Foto 6!)
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.arc(W / 2, H * 0.48, 30, 0, TAU); g.fill();
    g.fillStyle = medHex; g.beginPath(); g.arc(W / 2, H * 0.48, 22, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 3; g.stroke();
  }, { basic: true }).m;

  // Expositor de impulso detalhado nas caixas (pastilhas, chocolates, pilhas, isqueiros, snacks e bebidas mini!)
  const impulsoCaixa = texCanvas(320, 320, (g, W, H) => {
    g.fillStyle = '#24272c'; g.fillRect(0, 0, W, H);
    // Prateleira 1 (topo): pastilhas elásticas Trident/Mentos + blister de pilhas Duracell (preto/cobre) + isqueiros
    const y0 = 72;
    for (let i = 0; i < 6; i++) {
      g.fillStyle = ['#2ca8e0', '#34b47c', '#f0f4f8', '#e86898', '#246cc0', '#48c4a8'][i];
      g.fillRect(8 + i * 26, 14, 21, 52);
      g.fillStyle = '#ffffff'; g.fillRect(10 + i * 26, 26, 17, 14);
    }
    for (let i = 0; i < 4; i++) {
      const bx = 172 + i * 35;
      g.fillStyle = '#181a1c'; g.fillRect(bx, 12, 30, 54);
      g.fillStyle = '#c87228'; g.fillRect(bx + 2, 14, 26, 16);
      g.fillStyle = '#f2c828'; g.fillRect(bx + 5, 38, 20, 8);
    }
    g.fillStyle = '#f0c01c'; g.fillRect(0, y0 - 2, W, 6);
    // Prateleira 2: chocolates (KitKat, Twix, Snickers, Milka, Kinder)
    const y1 = 150;
    const chocs = [['#d81e1a', '#ffffff'], ['#e8b220', '#5a2e16'], ['#3a2016', '#f2f0ea'], ['#72449e', '#ffffff'], ['#e84220', '#ffffff'], ['#1d5ca8', '#f2cc28']];
    for (let i = 0; i < 9; i++) {
      const c = chocs[i % chocs.length], bx = 8 + i * 34;
      g.fillStyle = c[0]; g.fillRect(bx, 90, 29, 54);
      g.fillStyle = c[1]; g.fillRect(bx + 3, 108, 23, 14);
    }
    g.fillStyle = '#f0c01c'; g.fillRect(0, y1 - 2, W, 6);
    // Prateleira 3: latas energéticas & águas frias mini 33cl
    const y2 = 230;
    for (let i = 0; i < 10; i++) {
      const bx = 8 + i * 30;
      g.fillStyle = ['#1c5ca8', '#c4ccd2', '#d82024', '#268e46', '#e8881e'][i % 5];
      g.fillRect(bx, 168, 24, 56);
      g.fillStyle = '#ffffff'; g.fillRect(bx + 2, 186, 20, 14);
    }
    g.fillStyle = '#f0c01c'; g.fillRect(0, y2 - 2, W, 6);
    // Prateleira 4 (base): tubos de batatas, lenços de papel e sacos reutilizáveis dobrados
    for (let i = 0; i < 7; i++) {
      const bx = 10 + i * 44;
      g.fillStyle = i < 4 ? ['#dc2420', '#2ea054', '#e8781c', '#1e78c4'][i] : '#eef4fa';
      g.fillRect(bx, 248, 36, 62);
      g.fillStyle = i < 4 ? '#f2ce28' : '#2484c8'; g.fillRect(bx + 4, 268, 28, 16);
    }
    g.fillStyle = '#f0c01c'; g.fillRect(0, H - 6, W, 6);
  }, { basic: true }).m;

  const topoImpulso = texCanvas(256, 64, (g, W, H) => {
    g.fillStyle = '#dc1e1a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f4c81e'; g.fillRect(0, H - 10, W, 10);
    g.fillStyle = '#ffffff'; g.font = '900 28px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('IMPERDÍVEIS · CAIXA', W / 2, H / 2 - 4, W - 18);
  }, { basic: true }).m;

  // Caixa de pequeno eletrodoméstico Bazarão (torradeira / cafeteira / chaleira)
  const caixaEletro = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#f2f1ed'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d81e1a'; g.fillRect(0, 0, W, 52);
    g.fillStyle = '#ffffff'; g.font = '900 26px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('KASA · BAZARÃO', W / 2, 34);
    // desenho do eletrodoméstico (cafeteira / torradeira metálica)
    g.fillStyle = '#2a2e34'; g.fillRect(58, 76, 140, 118);
    g.fillStyle = '#b8c2c8'; g.fillRect(72, 92, 112, 82);
    g.fillStyle = '#d81e1a'; g.beginPath(); g.arc(172, 180, 7, 0, TAU); g.fill();
    g.fillStyle = '#1e2022'; g.font = '800 22px Arial,sans-serif'; g.fillText('19,99 €', W / 2, 230);
    g.strokeStyle = '#c8c6be'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
  }, { basic: true }).m;

  // Embalagem de fraldas detalhada para a fila frontal 3D (Dodot / Continente Bebé)
  const fraldaPack = (bg, acc, sizeTxt) => texCanvas(192, 256, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 56);
    g.fillStyle = acc; g.fillRect(0, 52, W, 16);
    g.fillStyle = bg; g.font = '900 26px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('FRALDAS', W / 2, 36);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(W / 2, 148, 52, 0, TAU); g.fill();
    g.fillStyle = bg; g.font = '900 44px Arial,sans-serif'; g.fillText(sizeTxt, W / 2, 162);
    g.fillStyle = acc; g.fillRect(22, 214, W - 44, 24);
  }, { basic: true }).m;

  // Saco reutilizável verde-azul "FOOD" pendurado no topo de Beleza (Foto 3!)
  const sacoFood = texCanvas(128, 160, (g, W, H) => {
    g.fillStyle = '#5c8e8c'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#365a58'; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, 24, 22, Math.PI, TAU); g.stroke();
    g.fillStyle = '#e89038'; g.beginPath(); g.arc(W / 2, 82, 28, 0, TAU); g.fill();
    g.fillStyle = '#c81e1a'; g.font = '900 28px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('FOOD', W / 2, 138);
  }, { basic: true }).m;

  const promoTudo = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#f2cb1e'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#da1e1a';
    g.beginPath(); g.moveTo(22, 62); g.lineTo(W - 22, 62); g.lineTo(W - 22, 198);
    g.lineTo(W / 2, 228); g.lineTo(22, 198); g.closePath(); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#c81c18'; g.font = '900 44px Arial,sans-serif'; g.fillText('TUDO', W / 2, 34);
    g.fillStyle = '#ffffff'; g.font = '800 24px Arial,sans-serif';
    g.fillText('AOS PREÇOS', W / 2, 102);
    g.font = '900 40px Arial,sans-serif'; g.fillText('MAIS', W / 2, 144);
    g.font = '900 36px Arial,sans-serif'; g.fillText('BAIXOS', W / 2, 184);
    g.fillStyle = '#da1e1a'; g.beginPath(); g.arc(W - 32, H - 28, 22, 0, TAU); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 5;
    g.beginPath(); g.arc(W - 32, H - 28, 12, 0.5, TAU - 0.5); g.stroke();
  }, { basic: true }).m;

  const promoTudoTop = texCanvas(384, 160, (g, W, H) => {
    g.fillStyle = '#da1e1a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f2cb1e'; g.fillRect(10, 74, W - 20, H - 84);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '900 46px Arial,sans-serif'; g.fillText('TUDO', W / 2, 38, W - 24);
    g.fillStyle = '#c81c18'; g.font = '900 28px Arial,sans-serif'; g.fillText('AOS PREÇOS MAIS BAIXOS', W / 2, 114, W - 32);
  }, { basic: true }).m;

  const promoFrigideiras = texCanvas(256, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#c42420'; g.beginPath(); g.arc(W / 2, H / 2, 122, 0, TAU); g.fill();
    g.strokeStyle = '#f4f2ea'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 20px Arial,sans-serif'; g.fillText('NOVA COLEÇÃO', W / 2, 54);
    g.font = '800 18px Arial,sans-serif'; g.fillText('DE FRIGIDEIRAS', W / 2, 78);
    g.fillStyle = '#1b1d20'; g.beginPath(); g.ellipse(W / 2 - 14, 148, 56, 28, -0.1, 0, TAU); g.fill();
    g.strokeStyle = '#525860'; g.lineWidth = 4; g.stroke();
    g.strokeStyle = '#1b1d20'; g.lineWidth = 12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(W / 2 + 34, 142); g.lineTo(W / 2 + 94, 118); g.stroke();
    g.fillStyle = '#ffdc38'; g.font = '900 26px Arial,sans-serif'; g.fillText('BAZARÃO', W / 2, 206);
  }, { basic: true, alpha: true, alphaTest: 0.1 }).m;

  const bannerTeto = texCanvas(320, 180, (g, W, H) => {
    g.fillStyle = '#d81e1a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 26px Arial,sans-serif'; g.fillText('OS PREÇOS MAIS BAIXOS', W / 2, 54, W - 28);
    g.fillStyle = '#ffdc38'; g.font = '900 36px Arial,sans-serif'; g.fillText('TODOS OS DIAS', W / 2, 118, W - 28);
  }, { basic: true }).m;

  const placaSeccao = (texto, cor = '#df681a', bg = null) => texCanvas(640, 128, (g, W, H) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } else g.clearRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 84px Arial,Helvetica,sans-serif';
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillText(texto, W / 2 + 4, H / 2 + 5, W - 32);
    g.fillStyle = cor; g.fillText(texto, W / 2, H / 2, W - 32);
  }, { basic: true, alpha: !bg, alphaTest: bg ? 0 : 0.08 }).m;

  const balcaoConti = texCanvas(512, 180, (g, W, H) => {
    g.fillStyle = '#f5f5f2'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dc1d1a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 72px Arial,Helvetica,sans-serif'; g.fillText('CONTINENTE', W / 2, H / 2 - 12, W - 24);
    g.fillStyle = '#e67818'; g.font = '700 32px Arial,sans-serif'; g.fillText('APOIO AO CLIENTE', W / 2, H - 34);
  }, { basic: true }).m;

  const placaApoio = texCanvas(320, 120, (g, W, H) => {
    g.fillStyle = '#e66c1a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 30px Arial,sans-serif'; g.fillText('APOIO AO', W / 2, 42);
    g.fillText('CLIENTE', W / 2, 82);
  }, { basic: true }).m;

  const filaUnica = texCanvas(192, 256, (g, W, H) => {
    g.fillStyle = '#1e1c1a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d4d0c8'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
    g.fillStyle = '#f4f2ec'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 44px Arial,sans-serif'; g.fillText('FILA', W / 2, 76);
    g.fillText('ÚNICA', W / 2, 130);
    g.strokeStyle = '#f4f2ec'; g.lineWidth = 5;
    g.beginPath(); g.arc(W / 2, 198, 28, 0, TAU); g.stroke();
    g.font = '900 36px Arial,sans-serif'; g.fillText('→', W / 2, 199);
  }, { basic: true }).m;

  const caixaNum = n => texCanvas(160, 128, (g, W, H) => {
    g.fillStyle = '#dc1e1a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.fillRect(6, 6, W - 12, 34);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#dc1e1a'; g.font = '900 22px Arial,sans-serif'; g.fillText('CAIXA', W / 2, 23);
    g.fillStyle = '#ffffff'; g.font = '900 66px Arial,sans-serif'; g.fillText(String(n), W / 2, 86);
  }, { basic: true }).m;

  const wellsHeader = texCanvas(1024, 96, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, '#1e88c4'); gr.addColorStop(1, '#4cb8e8');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(54, H / 2, 30, 0, TAU); g.fill();
    g.fillStyle = '#24a862'; g.fillRect(46, H / 2 - 18, 16, 36); g.fillRect(36, H / 2 - 8, 36, 16);
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = 'italic 700 64px Georgia,serif'; g.fillText("Well's", 104, H / 2);
    g.font = '700 26px Arial,sans-serif'; g.fillText('SAÚDE · BELEZA · BEM-ESTAR · PARAFARMÁCIA', 340, H / 2 + 2, W - 360);
  }, { basic: true }).m;

  const promoPeixe = (pct, preco, nome) => texCanvas(160, 220, (g, W, H) => {
    g.fillStyle = '#f2ce22'; g.fillRect(0, 0, W, 80);
    g.fillStyle = '#ffffff'; g.fillRect(0, 80, W, H - 80);
    g.strokeStyle = '#1f2124'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#1f2124'; g.font = '900 44px Arial,sans-serif'; g.fillText(pct, W / 2, 44);
    g.font = '700 20px Arial,sans-serif'; g.fillText(nome, W / 2, 112, W - 20);
    g.fillStyle = '#d61c1a'; g.font = '900 46px Arial,sans-serif'; g.fillText(preco, W / 2, 168);
  }, { basic: true }).m;

  const precoFruta = (nome, preco) => texCanvas(256, 128, (g, W, H) => {
    g.fillStyle = '#181a1d'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.fillRect(8, 8, W - 16, 36);
    g.fillStyle = '#181a1d'; g.font = '900 24px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(nome, W / 2, 26, W - 24);
    g.fillStyle = '#ffffff'; g.font = '900 46px Arial,sans-serif'; g.fillText(preco, W / 2, 86);
  }, { basic: true }).m;

  // Textura vazada/ranhurada dos cestos de compras vermelhos Continente + placa "CESTOS DE COMPRAS"
  const cestoMalha = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#c81c18'; g.fillRect(0, 0, W, H);
    // furos verticais típicos dos cestos plásticos
    for (let j = 0; j < 7; j++) for (let i = 0; i < 11; i++) {
      const x = 10 + i * 22, y = 24 + j * 30;
      g.fillStyle = '#6e0d0b'; g.fillRect(x, y, 12, 18);
      g.fillStyle = '#e2342c'; g.fillRect(x + 12, y, 2, 18);
    }
    // rebordo superior mais claro + logo branco central
    g.fillStyle = '#e22a24'; g.fillRect(0, 0, W, 20);
    g.fillStyle = '#c81c18'; g.fillRect(52, 92, W - 104, 58);
    g.fillStyle = '#ffffff'; g.font = '900 22px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CONTINENTE', W / 2, 121, W - 116);
  }, { basic: true }).m;

  const placaCestos = texCanvas(192, 256, (g, W, H) => {
    g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dc1e1a'; g.fillRect(0, 0, W, 72);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 28px Arial,sans-serif'; g.fillText('CESTOS', W / 2, 26);
    g.font = '700 18px Arial,sans-serif'; g.fillText('DE COMPRAS', W / 2, 54);
    // ícone de cesto vermelho com pegas
    g.strokeStyle = '#222428'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(54, 134); g.lineTo(74, 96); g.moveTo(138, 134); g.lineTo(118, 96); g.stroke();
    g.fillStyle = '#dc1e1a';
    g.beginPath(); g.moveTo(38, 132); g.lineTo(154, 132); g.lineTo(140, 204); g.lineTo(52, 204); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) g.fillRect(62 + i * 20, 146, 8, 44);
    g.fillStyle = '#2a2d32'; g.font = '700 16px Arial,sans-serif'; g.fillText('RETIRE AQUI', W / 2, 232);
  }, { basic: true }).m;

  const wellsLateral = texCanvas(384, 256, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#eef7fb'); gr.addColorStop(1, '#bfe3f4');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#2ca0dc'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    g.fillStyle = '#2ca0dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 700 72px Georgia,serif'; g.fillText("Well's", W / 2, 76);
    g.fillStyle = '#1b6d9c'; g.font = '700 24px Arial,sans-serif';
    g.fillText('SAÚDE · ÓTICA · BELEZA', W / 2, 148);
    g.fillStyle = '#22a05e'; g.fillRect(72, 184, W - 144, 42);
    g.fillStyle = '#ffffff'; g.font = '800 20px Arial,sans-serif'; g.fillText('ENTRADA PELO INTERIOR →', W / 2, 205);
  }, { basic: true }).m;

  // Embalagens realistas para os artigos 3D dentro das arcas congeladoras (croquetes, rissóis, pizzas, gelados, pescada, ervilhas, camarão)
  const pkgPizza = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#b81d18'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#261a14'; g.fillRect(10, 48, W - 20, H - 58);
    // pizza circular com massa dourada, molho, queijo e pepperoni
    g.fillStyle = '#d49a4a'; g.beginPath(); g.arc(W / 2, 148, 86, 0, TAU); g.fill();
    g.fillStyle = '#c8281c'; g.beginPath(); g.arc(W / 2, 148, 74, 0, TAU); g.fill();
    g.fillStyle = '#f2d468'; g.beginPath(); g.arc(W / 2, 148, 69, 0, TAU); g.fill();
    for (let i = 0; i < 11; i++) {
      const a = i * 0.58, r = i % 2 ? 44 : 24;
      g.fillStyle = '#a81e18'; g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, 148 + Math.sin(a) * r, 11, 0, TAU); g.fill();
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3;
      g.fillStyle = '#2f7c34'; g.beginPath(); g.ellipse(W / 2 + Math.cos(a) * 34, 148 + Math.sin(a) * 34, 10, 5, a, 0, TAU); g.fill();
    }
    g.fillStyle = '#ffffff'; g.font = '900 26px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('PIZZA FORNO', W / 2, 33);
  }, { basic: true }).m;

  const pkgCroquetes = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#c85a1c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f4ead8'; g.fillRect(14, 52, W - 28, H - 68);
    // croquetes dourados + rissóis em meia-lua panados
    for (let i = 0; i < 5; i++) {
      const cx = 56 + (i % 3) * 68, cy = 96 + Math.floor(i / 3) * 58;
      g.fillStyle = '#b46220'; g.beginPath(); g.ellipse(cx, cy, 26, 13, -0.2, 0, TAU); g.fill();
      g.fillStyle = '#d88832'; g.beginPath(); g.ellipse(cx - 2, cy - 2, 22, 9, -0.2, 0, TAU); g.fill();
    }
    // rissóis dourados em meia-lua em baixo
    for (let i = 0; i < 3; i++) {
      const rx = 62 + i * 66, ry = 198;
      g.fillStyle = '#c87e28'; g.beginPath(); g.arc(rx, ry, 24, Math.PI, TAU); g.closePath(); g.fill();
      g.strokeStyle = '#965414'; g.lineWidth = 3; g.stroke();
    }
    g.fillStyle = '#ffffff'; g.font = '900 22px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('CROQUETES & RISSÓIS', W / 2, 33, W - 20);
  }, { basic: true }).m;

  const pkgPescada = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#185ea0'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e6f4fa'; g.fillRect(14, 54, W - 28, H - 70);
    for (let i = 0; i < 4; i++) {
      const y = 84 + i * 38;
      g.fillStyle = '#f8f6f0'; g.beginPath(); g.ellipse(W / 2, y, 76, 15, 0.05 * (i % 2 ? 1 : -1), 0, TAU); g.fill();
      g.strokeStyle = '#c4d2dc'; g.lineWidth = 2; g.stroke();
    }
    g.fillStyle = '#f2d028'; g.beginPath(); g.arc(196, 198, 22, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; g.font = '900 24px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('PESCADA FILETES', W / 2, 35, W - 18);
  }, { basic: true }).m;

  const pkgErvilhas = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#1f7c3c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#eef8ee'; g.fillRect(16, 54, W - 32, H - 70);
    for (let i = 0; i < 70; i++) {
      const px = 28 + hash(i, 2.3) * (W - 56), py = 66 + hash(i, 5.1) * (H - 96);
      g.fillStyle = i % 2 ? '#4ca836' : '#72c848';
      g.beginPath(); g.arc(px, py, 9, 0, TAU); g.fill();
    }
    g.fillStyle = '#ffffff'; g.font = '900 24px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('ERVILHAS TENRAS', W / 2, 35, W - 18);
  }, { basic: true }).m;

  const pkgGelados = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#5e2c84'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f6ebf8'; g.fillRect(14, 52, W - 28, H - 68);
    // 3 bolas de gelado (morango, baunilha, chocolate)
    for (const [cx, cy, c] of [[86, 152, '#f088a8'], [170, 152, '#6a3c24'], [128, 118, '#f6e6b4']]) {
      g.fillStyle = c; g.beginPath(); g.arc(cx, cy, 42, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.arc(cx - 12, cy - 12, 14, 0, TAU); g.fill();
    }
    g.fillStyle = '#ffffff'; g.font = '900 26px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('GELADO CREMOSO', W / 2, 34, W - 18);
  }, { basic: true }).m;

  const pkgCamarao = texCanvas(256, 256, (g, W, H) => {
    g.fillStyle = '#124c7a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e8f4fa'; g.fillRect(14, 52, W - 28, H - 68);
    for (let i = 0; i < 16; i++) {
      const px = 42 + (i % 4) * 56, py = 82 + Math.floor(i / 4) * 38;
      g.strokeStyle = '#ee6a42'; g.lineWidth = 11; g.lineCap = 'round';
      g.beginPath(); g.arc(px, py, 14, 0.3, Math.PI * 1.45); g.stroke();
    }
    g.fillStyle = '#ffffff'; g.font = '900 24px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('CAMARÃO COZIDO', W / 2, 34, W - 18);
  }, { basic: true }).m;

  const etqArca = texCanvas(512, 48, (g, W, H) => {
    g.fillStyle = '#1d2228'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f2c41c'; g.fillRect(0, 0, W, 8);
    g.fillStyle = '#2ea8e0'; g.fillRect(8, 12, 74, 28);
    g.fillStyle = '#ffffff'; g.font = '900 18px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('-18°C', 45, 27);
    const items = ['CROQUETES 2,49€', 'PIZZA 3,19€', 'GELADOS 2,99€', 'PESCADA 4,49€'];
    items.forEach((txt, i) => {
      g.fillStyle = '#f6f6f0'; g.font = '700 13px Arial,sans-serif';
      g.fillText(txt, 140 + i * 102, 27, 96);
    });
  }, { basic: true }).m;

  // 6 texturas distintas para os expositores da Well's (Dermocosmética, Saúde/Vitaminas, Bebé, Ótica, Perfumaria, Higiene/Solares)
  const makeWellsMat = (tipo, repX = 2) => texCanvas(512, 320, (g, W, H) => {
    const bgMap = { dermo: '#eef4f8', saude: '#edf5ef', bebe: '#f2f0f6', otica: '#f4f8fc', perfume: '#26242a', oral: '#ebf4f6' };
    g.fillStyle = bgMap[tipo] || '#eef2f5'; g.fillRect(0, 0, W, H);
    const rows = 4, rH = H / rows;
    for (let r = 0; r < rows; r++) {
      const yB = (r + 1) * rH - 10, maxH = rH - 16;
      if (tipo === 'otica' && r < 3) {
        // Painéis iluminados com óculos de sol e armações alinhadas em pinos + espelho oval central!
        g.fillStyle = '#ffffff'; g.fillRect(8, r * rH + 6, W - 16, rH - 16);
        g.strokeStyle = '#cfe0ec'; g.lineWidth = 2; g.strokeRect(8, r * rH + 6, W - 16, rH - 16);
        for (let i = 0; i < 6; i++) {
          const gx = 48 + i * 82, gy = r * rH + rH * 0.46;
          if (i === 3 && r === 1) {
            // espelho oval de prova
            g.fillStyle = '#d4ecf8'; g.beginPath(); g.ellipse(gx, gy, 24, 30, 0, 0, TAU); g.fill();
            g.strokeStyle = '#9aa6b0'; g.lineWidth = 4; g.stroke();
            continue;
          }
          const fCol = ['#1a1c20', '#6a3e22', '#c89e38', '#1e4e8c', '#8c2238', '#2c3036'][(i + r * 2) % 6];
          const lCol = r === 0 ? 'rgba(28,32,38,0.82)' : r === 1 ? 'rgba(72,46,24,0.72)' : 'rgba(200,232,248,0.55)';
          g.fillStyle = lCol; g.strokeStyle = fCol; g.lineWidth = 4;
          g.beginPath(); g.roundRect(gx - 28, gy - 11, 24, 18, 6); g.fill(); g.stroke();
          g.beginPath(); g.roundRect(gx + 4, gy - 11, 24, 18, 6); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(gx - 4, gy - 4); g.lineTo(gx + 4, gy - 4); g.stroke();
        }
      } else {
        let x = 10, idx = 0;
        while (x < W - 18) {
          if (tipo === 'dermo') {
            if (r === 0) {
              // aerossóis altos de água termal (branco/azul-claro)
              g.fillStyle = '#f8fafc'; g.fillRect(x, yB - maxH * 0.94, 18, maxH * 0.94);
              g.fillStyle = idx % 3 ? '#2ca0dc' : '#e67824'; g.fillRect(x, yB - maxH * 0.56, 18, maxH * 0.24);
              g.fillStyle = '#dce4ec'; g.fillRect(x + 3, yB - maxH, 12, 8); x += 22;
            } else if (r === 1) {
              // caixas clínicas brancas com faixa minimalista (Vichy / La Roche-Posay)
              g.fillStyle = '#ffffff'; g.fillRect(x, yB - maxH * 0.82, 28, maxH * 0.82);
              g.fillStyle = ['#1f86cc', '#e87822', '#26a06a', '#243c64'][idx % 4];
              g.fillRect(x, yB - maxH * 0.82, 28, 12);
              g.strokeStyle = '#c8d2dc'; g.strokeRect(x, yB - maxH * 0.82, 28, maxH * 0.82); x += 32;
            } else if (r === 2) {
              // frascos conta-gotas & água micelar (rosa/azul/verde Bioderma)
              const c = ['#e88ca8', '#68bce6', '#56ba94'][idx % 3];
              g.fillStyle = 'rgba(235,245,252,0.95)'; g.fillRect(x, yB - maxH * 0.78, 20, maxH * 0.78);
              g.fillStyle = c; g.fillRect(x + 4, yB - maxH * 0.90, 12, 10); g.fillRect(x + 2, yB - maxH * 0.52, 16, 16);
              x += 24;
            } else {
              // potes de creme facial + tubos protetor solar laranja
              g.fillStyle = idx % 2 ? '#f6f6f2' : '#f08622'; g.fillRect(x, yB - maxH * 0.62, 26, maxH * 0.62);
              g.fillStyle = idx % 2 ? '#2ca0dc' : '#ffffff'; g.fillRect(x, yB - maxH * 0.62, 26, 9); x += 30;
            }
          } else if (tipo === 'saude') {
            if (r < 2) {
              // frascos âmbar de vitaminas + tubos altos efervescentes
              if (idx % 3 === 0) {
                g.fillStyle = ['#ee781c', '#f0be20', '#d82824'][idx % 3]; g.fillRect(x, yB - maxH * 0.92, 14, maxH * 0.92);
                g.fillStyle = '#ffffff'; g.fillRect(x, yB - maxH * 0.96, 14, 6); x += 18;
              } else {
                g.fillStyle = '#7c4418'; g.fillRect(x, yB - maxH * 0.76, 22, maxH * 0.76);
                g.fillStyle = '#f8f6f0'; g.fillRect(x + 2, yB - maxH * 0.56, 18, 22);
                g.fillStyle = '#ffffff'; g.fillRect(x + 3, yB - maxH * 0.86, 16, 8); x += 26;
              }
            } else {
              // caixas de farmácia, chás medicinais e estojos de primeiros socorros com cruz verde
              g.fillStyle = '#ffffff'; g.fillRect(x, yB - maxH * 0.78, 38, maxH * 0.78);
              g.fillStyle = idx % 2 ? '#249856' : '#1e78b8'; g.fillRect(x, yB - maxH * 0.78, 38, 14);
              g.fillStyle = '#249856'; g.fillRect(x + 16, yB - 28, 6, 18); g.fillRect(x + 10, yB - 22, 18, 6);
              g.strokeStyle = '#c4d4c8'; g.strokeRect(x, yB - maxH * 0.78, 38, maxH * 0.78); x += 42;
            }
          } else if (tipo === 'bebe') {
            if (r < 2) {
              // latas de leite infantil pastel/dourado
              const c = ['#8ecae8', '#f2d688', '#a8d8c4', '#f2b8cc'][idx % 4];
              g.fillStyle = '#f6f7f8'; g.fillRect(x, yB - maxH * 0.86, 36, maxH * 0.86);
              g.fillStyle = c; g.fillRect(x, yB - maxH * 0.64, 36, maxH * 0.42);
              g.fillStyle = '#d4a848'; g.fillRect(x - 1, yB - maxH * 0.90, 38, 6); x += 42;
            } else {
              // biberões, loções pastel e blisters de chupetas
              const c = ['#7ec4e8', '#f0a6c0', '#8cd4b4', '#f4d278'][idx % 4];
              g.fillStyle = c; g.fillRect(x, yB - maxH * 0.76, 22, maxH * 0.76);
              g.fillStyle = '#ffffff'; g.fillRect(x + 5, yB - maxH * 0.92, 12, 12); x += 27;
            }
          } else if (tipo === 'otica') {
            // prateleira inferior da Ótica: soluções para lentes de contacto e estojos rígidos
            if (idx % 2) {
              g.fillStyle = '#f4f8fc'; g.fillRect(x, yB - maxH * 0.88, 22, maxH * 0.88);
              g.fillStyle = '#1e84c8'; g.fillRect(x, yB - maxH * 0.52, 22, 18);
              g.fillStyle = '#1e84c8'; g.fillRect(x + 6, yB - maxH * 0.96, 10, 7); x += 26;
            } else {
              g.fillStyle = '#1f2836'; g.fillRect(x, yB - 24, 44, 24);
              g.fillStyle = '#d8b464'; g.fillRect(x + 12, yB - 14, 20, 4); x += 48;
            }
          } else if (tipo === 'perfume') {
            if (r < 2) {
              // frascos de perfume em vidro colorido com tampa dourada/preta
              const c = ['#e8a8b8', '#d8a448', '#82c8c4', '#b88ed8', '#f2d498'][idx % 5];
              g.fillStyle = c; g.fillRect(x + 2, yB - maxH * 0.68, 24, maxH * 0.68);
              g.fillStyle = '#d8b24c'; g.fillRect(x + 8, yB - maxH * 0.88, 12, 12);
              g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + 5, yB - maxH * 0.64, 5, maxH * 0.55); x += 34;
            } else {
              // batons, vernizes e paletas de maquilhagem sobre fundo escuro elegante
              const c = ['#c82234', '#d85c78', '#b44868', '#e28c68', '#882438'][idx % 5];
              g.fillStyle = '#18181c'; g.fillRect(x, yB - maxH * 0.58, 18, maxH * 0.58);
              g.fillStyle = c; g.fillRect(x + 3, yB - maxH * 0.84, 12, 18); x += 24;
            }
          } else {
            // Higiene oral, capilar & solares (elixir bucal, escovas elétricas, champôs, protetor solar)
            if (r === 0) {
              const c = ['#1c7ed0', '#20a878', '#6a42a8'][idx % 3];
              g.fillStyle = c; g.fillRect(x, yB - maxH * 0.86, 24, maxH * 0.86);
              g.fillStyle = '#ffffff'; g.fillRect(x + 2, yB - maxH * 0.56, 20, 22);
              g.fillStyle = '#1c2024'; g.fillRect(x + 6, yB - maxH * 0.94, 12, 7); x += 28;
            } else if (r === 1) {
              g.fillStyle = '#f8fafc'; g.fillRect(x, yB - maxH * 0.86, 32, maxH * 0.86);
              g.fillStyle = idx % 2 ? '#1e6ec4' : '#e67c1c'; g.fillRect(x, yB - maxH * 0.86, 32, 18); x += 36;
            } else {
              const c = ['#f0981c', '#f4c824', '#2694c8', '#d83238'][idx % 4];
              g.fillStyle = c; g.fillRect(x, yB - maxH * 0.82, 20, maxH * 0.82);
              g.fillStyle = '#ffffff'; g.fillRect(x + 3, yB - maxH * 0.54, 14, 18); x += 24;
            }
          }
          idx++;
        }
      }
      g.fillStyle = tipo === 'perfume' ? '#3a3640' : '#ffffff'; g.fillRect(0, yB, W, 5);
      g.fillStyle = tipo === 'perfume' ? '#d4aa42' : tipo === 'saude' ? '#249856' : tipo === 'bebe' ? '#7ec4e8' : tipo === 'oral' ? '#e8821e' : '#2ca0dc';
      g.fillRect(0, yB + 4, W, 6);
    }
  }, { basic: true, repeat: [repX, 1] }).m;

  const wellsSecTop = (titulo, cor) => texCanvas(512, 64, (g, W, H) => {
    g.fillStyle = cor; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff'; g.font = '800 30px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(titulo, W / 2, H / 2 + 1, W - 28);
  }, { basic: true }).m;

  return {
    azPBBar, azPBPeixe, azPBCol, azVerde, muralCafe, pastelariaTab, padariaFundo, legumesMural,
    peixariaGelo, sardinhasGelo, talhoFundo, talhoVitrina, molhosSecos, selfCheck, impulsoCaixa, topoImpulso, caixaEletro, sacoFood,
    cestoMalha, placaCestos, wellsLateral, pkgPizza, pkgCroquetes, pkgPescada, pkgErvilhas, pkgGelados, pkgCamarao, etqArca,
    promoTudo, promoTudoTop, promoFrigideiras, bannerTeto, balcaoConti, placaApoio,
    filaUnica, wellsHeader,
    wellsSecTop,
    shWellsDermo: makeWellsMat('dermo', 2),
    shWellsSaude: makeWellsMat('saude', 3),
    shWellsBebe: makeWellsMat('bebe', 2),
    shWellsOtica: makeWellsMat('otica', 2),
    shWellsPerfume: makeWellsMat('perfume', 2),
    shWellsOral: makeWellsMat('oral', 2),
    frutaCitrinos: frutaTopo('#ee8218', '#f4c824', '#d86614'),
    frutaMacaPera: frutaTopo('#d42822', '#82b434', '#e8a828'),
    frutaBatata: frutaTopo('#c8a464', '#a87842', '#9e3848'),
    malaCinza: makeMalaMat('#5a646c', '#36b8cc'),
    malaPreta: makeMalaMat('#24272b', '#889098'),
    malaAmarela: makeMalaMat('#f0bc1c', '#24272b'),
    malaTurquesa: makeMalaMat('#1c98b0', '#e8f6fa'),
    malaCastanha: makeMalaMat('#5a3a30', '#c8a074'),
    fraldaRoxa: fraldaPack('#6a3298', '#f2c828', 'T4'),
    fraldaAzul: fraldaPack('#1f78c4', '#4ec4ee', 'T3'),
    fraldaVerde: fraldaPack('#269668', '#f0c428', 'T5'),
    menuPeq: menuPoster('PEQUENO-ALMOÇO', '1,80 €', 'Café ou Galão', '+ Pastel / Croissant', '#d97820'),
    menuRef: menuPoster('REFEIÇÃO', '4,95 €', 'Sopa + Prato do Dia', '+ Bebida', '#c42228'),
    placaSeccao, caixaNum, promoPeixe, precoFruta,
    shMercearia: makeShelfMat('mercearia', 6),
    shBebidas: makeShelfMat('bebidas', 6),
    shLimpeza: makeShelfMat('limpeza', 6),
    shBeleza: makeShelfMat('beleza', 6),
    shBelezaWall: makeShelfMat('beleza', 8),
    shLaticinios: makeShelfMat('laticinios', 5),
    shFraldas: makeShelfMat('fraldas', 4),
    shBazarao: makeShelfMat('bazarao', 3)
  };
}

// ---------- classe principal do interior jogável (extensão de Sala)
export class Continente extends Sala {
  monta(G) {
    this.G = G;
    this.nivel = 0;
    const w = this.w = G.w, B = w.B.continente;
    if (!B) return;
    const F = this.F = B.F[4];
    this.FL = nivelContinente(w, F);
    this.R0 = Math.atan2(F.nx, F.nz);
    this.luzTipo = 2;
    this.luzBox = [X0 - 0.3, X1 + 0.3, ZF - 0.3, -0.2];
    this.luzY = [-0.2, TETO + 0.2];
    this.luzCor = [0.95, 0.94, 0.91];

    this.g = new THREE.Group();
    this.g.position.set(F.p[0], this.FL, F.p[1]);
    this.g.rotation.y = this.R0;
    [this.cx, this.cz] = this.mundo(F.L / 2, ZF / 2);
    w.group.add(this.g);

    this.moveis = [];
    this.lugares = [];
    this.cesto = [];
    this.cartao = carregaCartao();
    this.npcSecT = -99;
    // Posições mundiais exatas dos contentores do lixo exteriores (ecopontos/orgânicos em street.js + caixote do passeio em continente.js)
    const ex = F.x(51.4, 10.5), ez = F.z(51.4, 10.5), ea = F.rot - Math.PI / 2;
    const ec = Math.cos(ea), es = Math.sin(ea);
    this.lixoSpots = [
      { id: 'organico', nome: 'contentor do lixo', r: 2.25, cd: -99, pts: [2.0, 3.5].map(u => [ex + u * ec, ez - u * es]) },
      { id: 'ecoponto', nome: 'ecoponto exterior', r: 2.10, cd: -99, pts: [-2.3, -0.95, 0.4].map(u => [ex + u * ec, ez - u * es]) },
      { id: 'passeio', nome: 'caixote do passeio', r: 1.95, cd: -99, pts: [[F.x(38.6, 0.55), F.z(38.6, 0.55)]] }
    ];
    this.constroi();
    this.paredes();
    this.chao();
    this.gente();
    this.g.updateMatrixWorld(true);
    this.inv = this.g.matrixWorld.clone().invert();
  }

  dentroDe(x, z) {
    if (x < X0 - 0.1 || x > X1 + 0.1 || z < ZF - 0.1) return false;
    return x < X_ESPL[1] ? z < Z_CAFE + 0.05 : z < Z_FRENTE + 0.05;
  }

  zona(p) {
    const F = this.F;
    if (!F || Math.abs(p.x - this.cx) > 38 || Math.abs(p.z - this.cz) > 38 || p.y > this.FL + TETO - 0.2 || p.y < this.FL - 0.8) return 0;
    return this.dentroDe(...this.local(p)) ? 1 : 0;
  }

  teto() { return this.FL + TETO; }

  chao() {
    const { w, FL, cx, cz } = this, H = w.H;
    w.H = (X, Z, y) => {
      const a = X - cx, b = Z - cz;
      if (a * a + b * b > 1700 || (y !== undefined && y < 1e8 && y > FL + H_TETO - 0.3)) return H(X, Z, y);
      const [x, z] = this.local({ x: X, z: Z });
      if (x >= -0.2 && x <= this.F.L + 0.2 && z >= ZF - 0.3 && z <= 1.12) return FL;
      if (x >= -0.2 && x <= this.F.L + 0.2 && z > 1.12 && z <= 1.62) {
        return Math.max(H(X, Z, y), lerp(FL, H(X, Z, y), clamp((z - 1.12) / 0.50, 0, 1)));
      }
      return H(X, Z, y);
    };
  }

  tapa(x, z, X, Z) {
    const [a, p] = this.local({ x, z }), [c, q] = this.local({ x: X, z: Z });
    const limF = a < X_ESPL[1] ? Z_CAFE - 0.08 : Z_FRENTE - 0.08;
    let t = 1;
    if (p < limF && q > limF) t = Math.min(t, (limF - p) / (q - p));
    for (const [u, v, L, s] of [[a, c, X0 + 0.12, -1], [a, c, X1 - 0.12, 1], [p, q, ZF + 0.12, -1]]) {
      if (s * (v - L) > 0 && s * (u - L) < 0) t = Math.min(t, (L - u) / (v - u));
    }
    return clamp(t, 0, 1);
  }

  // ---------- colisões das paredes frontais, parede do bar, Well's e mobiliário
  paredes() {
    const { w, FL } = this;
    const A = (x0, z0, x1, z1, topo = H_TETO, base = -4, th = 0.06) => {
      const e = w.addEdge(...this.mundo(x0, z0), ...this.mundo(x1, z1), FL + topo, th);
      if (e) e.bot = FL + base;
      return e || {};
    };
    // frente da cafetaria (z = Z_CAFE, porta encostada ao pilar SE [0.6..2.9])
    A(X0, Z_CAFE, PORTA_CAFE[0] - 0.05, Z_CAFE, H_PALA + 0.2, -4, 0.08);
    A(PORTA_CAFE[1] + 0.05, Z_CAFE, X_ESPL[1], Z_CAFE, H_PALA + 0.2, -4, 0.08);
    A(PORTA_CAFE[0], Z_CAFE, PORTA_CAFE[1], Z_CAFE, ALT_PORTA).largo = 0.325;
    // transição entre o recuo da esplanada e a entrada principal (x = 15.6)
    A(X_ESPL[1], Z_CAFE, X_ESPL[1], Z_FRENTE, H_PALA + 0.2, -4, 0.08);
    // frente principal + Well's + 2.ª entrada direita (z = Z_FRENTE, vãos abertos em PORTA_MAIN e PORTA_DIR)
    A(X_ESPL[1], Z_FRENTE, PORTA_MAIN[0] - 0.05, Z_FRENTE, H_PALA + 0.2, -4, 0.08);
    A(PORTA_MAIN[0], Z_FRENTE, PORTA_MAIN[1], Z_FRENTE, ALT_PORTA).largo = 0.325;
    A(PORTA_MAIN[1] + 0.05, Z_FRENTE, PORTA_DIR[0] - 0.05, Z_FRENTE, H_PALA + 0.2, -4, 0.08);
    A(PORTA_DIR[0], Z_FRENTE, PORTA_DIR[1], Z_FRENTE, ALT_PORTA).largo = 0.325;
    A(PORTA_DIR[1] + 0.05, Z_FRENTE, this.F.L, Z_FRENTE, H_PALA + 0.2, -4, 0.08);
    // paredes interiores de contorno
    A(X0, Z_CAFE, X0, ZF, H_TETO, -4, 0.08);
    A(X1, Z_FRENTE, X1, ZF, H_TETO, -4, 0.08);
    A(X0, ZF, X1, ZF, H_TETO, -4, 0.08);
    // parede divisória curta atrás do balcão do bar (z = -12.35, x = 0.4..6.0)
    A(X0, Z_PAR_BAR, 6.0, Z_PAR_BAR, H_TETO, -4, 0.14);
    // divisórias da Well's: entrada ampla virada para o interior do Continente (-z em z = -8.6, vão 27.0..36.0)
    A(25.5, -8.6, 25.5, Z_FRENTE, 2.95, -4, 0.08);
    A(37.5, -8.6, 37.5, Z_FRENTE, 2.95, -4, 0.08);
    A(25.5, -8.6, 27.0, -8.6, 2.95, -4, 0.08);
    A(36.0, -8.6, 37.5, -8.6, 2.95, -4, 0.08);
    // mobiliário interior
    for (const [x0, z0, x1, z1, h, th] of this.moveis) A(x0, z0, x1, z1, h, -4, th);
  }

  // ---------- funcionários e clientes dentro do supermercado
  gente() {
    const N = this.G.npc;
    const cria = (k, x, z, h, look, pose = null) => {
      const [X, Z] = this.mundo(x, z);
      const p = N[k] = new Person(X, Z, LOOK(look), { scale: 1 });
      p.h = this.rot(h);
      p.fixed = true;
      p.quieto = 1;
      p.y = this.FL;
      if (pose) p.setPose(pose);
      return p;
    };
    // Funcionária da Cafetaria atrás do balcão compacto à esquerda, virada para +z (para os vidros)
    this.barista = cria('cont_bar', 3.4, -10.95, 0, {
      tipo: 'mulher', skin: 0xd9a582, hair: 0x3b2416, top: 0xd61e1a, leg: 0x202226, shoe: 0x1c1c1e, slv: false
    }, 'talk');
    // Operadoras de Caixa com polo vermelho Continente
    this.caixasNpc = [
      cria('cont_cx1', 18.05, -13.1, -Math.PI / 2, { tipo: 'mulher', skin: 0xe2b08e, hair: 0x2a1c14, top: 0xd81c1a, leg: 0x22262c, shoe: 0x1c1d20, slv: true }),
      cria('cont_cx3', 25.45, -13.1, -Math.PI / 2, { tipo: 'lidia', skin: 0xd49c78, hair: 0x5c3a22, top: 0xd81c1a, leg: 0x22262c, shoe: 0x1c1d20, slv: true }),
      cria('cont_cx5', 32.85, -13.1, -Math.PI / 2, { tipo: 'homem', skin: 0xc99672, hair: 0x1f1916, top: 0xd81c1a, leg: 0x22262c, shoe: 0x1c1d20, slv: true })
    ];
    // Funcionária do Balcão de Apoio ao Cliente (à direita, logo a seguir às caixas!)
    this.apoioNpc = cria('cont_apoio', 39.7, -13.7, 0, {
      tipo: 'mulher', skin: 0xdcb08e, hair: 0x322218, top: 0xd81c1a, leg: 0x22262c, shoe: 0x1c1d20, slv: false
    }, 'talk');
    // Farmacêutica na Well's virada para a entrada interior (-z)
    this.wellsNpc = cria('cont_wells', 33.7, -2.95, Math.PI, {
      tipo: 'mulher', skin: 0xe0b292, hair: 0x4b301c, top: 0xf6f7f5, leg: 0x2a4d6e, shoe: 0xf0f0ec, slv: false
    }, 'talk');
    // Peixeira e Talhante
    this.peixeira = cria('cont_peixe', 7.8, -40.2, 0, {
      tipo: 'mulher', skin: 0xd29c78, hair: 0x2c1e16, top: 0xbcbab2, leg: 0x26292d, shoe: 0x1a1c1e, slv: true
    });
    this.talhoNpc = cria('cont_talho', 21.4, -40.2, 0, {
      tipo: 'homem', skin: 0xc8926e, hair: 0x3b2a1e, top: 0xf2f2ee, leg: 0x242629, shoe: 0x1a1c1e, slv: true
    });
    // Clientes a fazer compras
    this.clientes = [
      cria('cont_cl1', 12.2, -23.0, -0.7, { tipo: 'vizinha', skin: 0xdca884, hair: 0x7c746b, top: 0x385e86, leg: 0x2c3038, shoe: 0x2a2018 }),
      cria('cont_cl2', 31.8, -24.5, 1.4, { tipo: 'homem', skin: 0xc9946e, hair: 0x231a14, top: 0x4b6a48, leg: 0x2d323a, shoe: 0xdedbd2 }),
      cria('cont_cl3', 45.6, -22.0, -1.6, { tipo: 'lidia', skin: 0xe2b290, hair: 0x4a2f1d, top: 0xc8745c, leg: 0x283448, shoe: 0xf0ede6 }),
      cria('cont_cl4', 42.5, -35.0, 2.2, { tipo: 'homem', skin: 0xd2a07a, hair: 0x38281c, top: 0x344a62, leg: 0x242830, shoe: 0x2c221a })
    ];
    if (this.lugares.length > 2) {
      const q = this.lugares[1];
      const [lx, lz] = this.local(q);
      const c = cria('cont_barcl', lx, lz, 0, { tipo: 'velhote', skin: 0xc4906e, hair: 0x928e88, top: 0x8f826a, leg: 0x3a3630, shoe: 0x251e18, boina: true, hat: 0x35322e }, 'bench');
      c.x = q.x; c.z = q.z; c.h = q.h; q.p = c;
      this.clientes.push(c);
    }
  }

  // ---------- construção de toda a geometria interior
  constroi() {
    const { w, g: raiz } = this;
    const g = new Geo({ uv: 2 }), lamp = new Geo({ uv: 2 }), pb = w.pb, LU = { uv: [0, 0] };
    const tex = makeTexSet();
    const bola = new THREE.Sphere(new THREE.Vector3(this.cx, this.FL + 2.5, this.cz), 36);

    const b = (x0, x1, y0, y1, z0, z1, c, rot = 0) =>
      g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), c, pb, rot, 1, 1, true);
    const lbox = (x0, x1, y0, y1, z0, z1, c) =>
      lamp.box((x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), c, LU, 0, 1, 1, true);
    const torno = (x, y, z, prof, c, n = 8) => g.lathe(x, y, z, prof, n, c, pb);
    const garrafa3D = (x, y, z, r, h, cBody, cCap = BCO) => {
      torno(x, y, z, [[r, 0], [r, h * 0.62], [r * 0.36, h * 0.82], [r * 0.36, h * 0.94], [0, h * 0.94]], cBody, 7);
      torno(x, y + h * 0.92, z, [[r * 0.40, 0], [r * 0.40, h * 0.09], [0, h * 0.09]], cCap, 6);
    };
    const viga = (p, q, r, c) => {
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1;
      const v = Math.abs(d[1] / l) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cr = (a, b2) => {
        const res = [a[1] * b2[2] - a[2] * b2[1], a[2] * b2[0] - a[0] * b2[2], a[0] * b2[1] - a[1] * b2[0]];
        const m = Math.hypot(...res) || 1; return res.map(o => o / m * r);
      };
      const e1 = cr(d, v), e2 = cr(d, e1), M = (a, o, s) => [a[0] + o[0] * s, a[1] + o[1] * s, a[2] + o[2] * s];
      for (const [o, n] of [[e1, e2], [e2, e1]]) {
        g.quad(M(p, o, -1), M(q, o, -1), M(q, o, 1), M(p, o, 1), c, pb, pb, pb, pb, n.map(k => k / r));
      }
    };
    const decal = (x, y, z, W, H, rotY, mat, order = 0, rotX = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
      m.position.set(x, y, z); m.rotation.y = rotY;
      if (rotX) m.rotation.x = rotX;
      if (order) m.renderOrder = order;
      m.boundingSphere = bola; m.frustumCulled = false; m.userData.far = 220;
      w.cull.push(m); raiz.add(m); return m;
    };
    const travaBox = (x0, z0, x1, z1, h = 1.6) => {
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, dx = Math.abs(x1 - x0), dz = Math.abs(z1 - z0);
      if (dx >= dz) this.moveis.push([x0 + dz * 0.45, mz, x1 - dz * 0.45, mz, h, dz / 2]);
      else this.moveis.push([mx, z0 + dx * 0.45, mx, z1 - dx * 0.45, h, dx / 2]);
    };

    // ---------- 1. PAVIMENTO EM LADRILHO CLARO CINZA-BEGE (sem faixa aberta junto ao vidro da cafetaria!)
    {
      const tile = 1.6;
      const nx = Math.round((X1 - X0) / tile), nz = Math.round((Math.abs(ZF) - 1.6) / tile);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const xa = lerp(X0, X1, i / nx), xb = lerp(X0, X1, (i + 1) / nx);
        const zb = lerp(ZF, Z_FRENTE, j / nz);
        let za = lerp(ZF, Z_FRENTE, (j + 1) / nz);
        if (xb <= X_ESPL[1] + 0.02) {
          if (zb >= Z_CAFE - 0.01) continue;
          za = Math.min(za, Z_CAFE);
        }
        const k = 0.96 + hash(i * 5 + j, j * 3 + i) * 0.06;
        const c = ((i + j) % 2 ? CHAO_A : CHAO_B).map(v => v * k);
        g.quad([xa, 0.003, za], [xb, 0.003, za], [xb, 0.003, zb], [xa, 0.003, zb], c, pb, pb, pb, pb, [0, 1, 0]);
      }
      b(PORTA_MAIN[0] - 0.1, PORTA_MAIN[1] + 0.1, 0.004, 0.016, -4.1, Z_FRENTE - 0.05, rgb(0x34383d));
      b(PORTA_DIR[0] - 0.1, PORTA_DIR[1] + 0.1, 0.004, 0.016, -4.1, Z_FRENTE - 0.05, rgb(0x34383d));
    }

    // ---------- 2. PAREDES INTERIORES E TETO INDUSTRIAL DE TRELIÇAS BRANCAS
    {
      const wall = (x0, z0, x1, z1, y0, y1, nx, nz, c = PAREDE, seg = 3.5) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / seg));
        for (let i = 0; i < n; i++) {
          const t0 = i / n, t1 = (i + 1) / n;
          const ax = lerp(x0, x1, t0), az = lerp(z0, z1, t0), bx2 = lerp(x0, x1, t1), bz2 = lerp(z0, z1, t1);
          g.quad([ax, y0, az], [bx2, y0, bz2], [bx2, y1, bz2], [ax, y1, az], c, pb, pb, pb, pb, [nx, 0, nz]);
        }
      };
      wall(X0, ZF, X0, Z_CAFE, 0, TETO, 1, 0);
      wall(X1, Z_FRENTE, X1, ZF, 0, TETO, -1, 0);
      wall(X1, ZF, X0, ZF, 0, TETO, 0, 1);
      wall(X0, Z_CAFE, X_ESPL[1], Z_CAFE, H_PALA - 0.04, TETO + 0.04, 0, -1);
      wall(X_ESPL[1], Z_FRENTE, X1, Z_FRENTE, H_PALA - 0.04, TETO + 0.04, 0, -1);
      // Parede superior de fecho por cima do vidro de transição para a esplanada (x = 15.6, z = -4.0..-1.6, y = H_PALA..TETO)!
      b(X_ESPL[1] - 0.08, X_ESPL[1] + 0.08, H_PALA - 0.04, TETO + 0.04, Z_CAFE - 0.06, Z_FRENTE + 0.06, PAREDE);
      wall(46.6, Z_FRENTE, X1, Z_FRENTE, 0, H_PALA, 0, -1);
      b(X0, X0 + 0.08, 0.14, 0.28, ZF, -12.6, CINZA_MD);
      b(X1 - 0.08, X1, 0.14, 0.28, ZF, -9.5, CINZA_MD);

      g.quad([X0, TETO, Z_CAFE], [X_ESPL[1], TETO, Z_CAFE], [X_ESPL[1], TETO, ZF], [X0, TETO, ZF], rgb(0xe4e6e4), pb, pb, pb, pb, [0, -1, 0]);
      g.quad([X_ESPL[1], TETO, Z_FRENTE], [X1, TETO, Z_FRENTE], [X1, TETO, ZF], [X_ESPL[1], TETO, ZF], rgb(0xe4e6e4), pb, pb, pb, pb, [0, -1, 0]);

      const trussC = rgb(0xebebea);
      for (const zT of [-5.8, -11.2, -16.6, -22.0, -27.4, -32.8, -38.2, -41.8]) {
        b(X0, X1, TETO - 0.16, TETO - 0.06, zT - 0.06, zT + 0.06, trussC);
        b(X0, X1, TETO - 0.88, TETO - 0.80, zT - 0.05, zT + 0.05, trussC);
        const step = 2.6;
        for (let x = X0; x < X1 - step * 0.5; x += step) {
          const xn = Math.min(X1, x + step), xm = (x + xn) / 2;
          viga([x, TETO - 0.84, zT], [xm, TETO - 0.12, zT], 0.025, trussC);
          viga([xm, TETO - 0.12, zT], [xn, TETO - 0.84, zT], 0.025, trussC);
        }
      }
      for (const xD of [7.5, 19.5, 31.8, 43.2]) {
        const yD = TETO - 1.02, rD = 0.28, n = 8;
        for (let i = 0; i < n; i++) {
          const a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
          const y0 = yD + Math.sin(a0) * rD, y1 = yD + Math.sin(a1) * rD;
          const xa = xD + Math.cos(a0) * rD, xb = xD + Math.cos(a1) * rD;
          g.quad([xa, y0, -4.5], [xb, y1, -4.5], [xb, y1, -41.6], [xa, y0, -41.6], CINZA_CL, pb, pb, pb, pb, [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0]);
        }
      }
      for (const xL of [4.2, 11.4, 18.2, 24.4, 30.2, 36.2, 42.0, 47.0]) {
        const zStart = xL < X_ESPL[1] ? -4.8 : -2.6;
        b(xL - 0.06, xL + 0.06, 3.96, 4.02, -41.2, zStart, BCO);
        lbox(xL - 0.055, xL + 0.055, 3.92, 3.965, -41.2, zStart, [1, 0.99, 0.96]);
      }
      for (const [xB, zB] of [[18.5, -13.5], [27.0, -13.5], [35.5, -13.5], [27.2, -25.5], [36.0, -25.5], [44.8, -25.5]]) {
        b(xB - 0.012, xB + 0.012, 3.55, 4.30, zB - 0.012, zB + 0.012, INOX);
        decal(xB, 3.22, zB, 1.25, 0.72, 0, tex.bannerTeto);
      }
      for (const [px, pz] of [[15.6, -15.6], [28.2, -15.6], [15.6, -28.0], [28.2, -28.0], [38.2, -28.0]]) {
        b(px - 0.17, px + 0.17, 0, TETO, pz - 0.17, pz + 0.17, BCO);
        b(px - 0.19, px + 0.19, 0, 0.35, pz - 0.19, pz + 0.19, CINZA_MD);
        travaBox(px - 0.19, pz - 0.19, px + 0.19, pz + 0.19, 3.2);
      }
    }

    // ---------- 3. CAFETARIA / BAR BOM DIA — DESVIADO PARA A ESQUERDA, BALCÃO E PAREDE COMPACTOS + 1 VITRINE!
    {
      // Parede divisória curta atrás do bar (z = -12.35, x = 0.4..6.0 — apenas o necessário para o balcão!)
      b(X0, 6.0, 0, TETO, Z_PAR_BAR - 0.12, Z_PAR_BAR + 0.12, BCO);
      // Teto falso rebaixado quente sobre a zona compacta do balcão
      b(X0, 6.0, 3.24, 3.34, Z_PAR_BAR + 0.10, -8.6, BCO);
      // Face +z da parede atrás do bar: mural de café, porta com óculo oval, faixa de azulejo e UV zapper
      const zW = Z_PAR_BAR + 0.15;
      decal(1.62, 2.02, zW, 2.05, 1.48, 0, tex.muralCafe);
      b(2.85, 3.98, 0, 2.22, Z_PAR_BAR + 0.11, Z_PAR_BAR + 0.16, CINZA_CL);
      b(2.93, 3.90, 0.02, 2.16, Z_PAR_BAR + 0.13, Z_PAR_BAR + 0.19, BCO);
      b(3.22, 3.60, 0.95, 1.78, Z_PAR_BAR + 0.18, Z_PAR_BAR + 0.21, PRETO);
      b(3.27, 3.55, 1.01, 1.72, Z_PAR_BAR + 0.19, Z_PAR_BAR + 0.22, rgb(0x3a4850));
      decal(4.56, 1.65, zW, 0.68, 2.95, 0, tex.azPBCol);
      b(5.15, 5.75, 2.56, 2.94, Z_PAR_BAR + 0.12, Z_PAR_BAR + 0.32, INOX);
      lbox(5.21, 5.69, 2.63, 2.87, Z_PAR_BAR + 0.30, Z_PAR_BAR + 0.34, [0.20, 0.85, 1.0]);
      // Extintor vermelho junto à porta SE para a esplanada (Foto 10!)
      torno(X0 + 0.20, 0.04, -4.45, [[0.09, 0], [0.095, 0.54], [0.04, 0.62], [0.03, 0.68]], VERM, 10);
      b(X0 + 0.02, X0 + 0.05, 1.85, 2.12, -4.60, -4.32, VERM);
      // Bancada de serviço inox encostada à parede traseira compacta
      b(4.05, 5.88, 0, 0.90, Z_PAR_BAR + 0.12, Z_PAR_BAR + 0.72, CINZA_CL);
      b(4.05, 5.88, 0.90, 0.95, Z_PAR_BAR + 0.12, Z_PAR_BAR + 0.76, INOX);

      // Balcão compacto da Cafetaria encostado mais à esquerda (x = 1.4..5.4, 4,0 m — à medida exata do equipamento!)
      b(1.4, 5.4, 0, 0.96, -10.30, -9.40, BCO);
      b(1.35, 5.45, 0.96, 1.01, -10.35, -9.35, rgb(0xe4e2dc));
      decal(3.4, 0.45, -9.38, 3.92, 0.86, 0, tex.azPBBar);
      // Retorno lateral direito a fechar a zona de serviço
      b(5.26, 5.42, 0, 0.96, -11.35, -9.40, BCO);

      // APENAS 1 VITRINE DE BOLOS E PASTELARIA (x = 1.62..3.52 — contínua, sem divisões!)
      b(1.62, 3.52, 1.01, 1.04, -10.18, -9.44, INOX);
      b(1.62, 3.52, 1.38, 1.41, -10.18, -9.44, rgb(0xc8d8de));
      for (const xSep of [1.62, 3.52]) b(xSep - 0.02, xSep + 0.02, 1.01, 1.42, -10.20, -9.42, INOX);
      // Tabuleiros ilustrados + bolos/croissants/pastéis de nata 3D arredondados
      decal(2.57, 1.046, -9.81, 1.82, 0.68, 0, tex.pastelariaTab, 0, -Math.PI / 2);
      decal(2.57, 1.225, -9.81, 1.82, 0.56, 0, tex.pastelariaTab, 0, -Math.PI / 2);
      b(1.66, 3.48, 1.205, 1.22, -10.12, -9.50, rgb(0xc6d4da));
      for (let x = 1.80; x < 3.40; x += 0.28) {
        const cB = [rgb(0xe09c38), rgb(0xc87a24), rgb(0xf0c858), rgb(0x7a4220)][Math.floor(hash(x, 2) * 4)];
        torno(x, 1.045, -9.74, [[0.08, 0], [0.09, 0.05], [0.05, 0.09], [0, 0.10]], cB, 7);
        torno(x + 0.07, 1.225, -9.86, [[0.075, 0], [0.085, 0.045], [0.04, 0.085], [0, 0.09]], cB, 7);
      }
      // Vidro frontal translúcido da vitrine única
      {
        const mV = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 0.42), w.mVidro);
        mV.position.set(2.57, 1.22, -9.41); mV.renderOrder = 7;
        mV.boundingSphere = bola; mV.frustumCulled = false; mV.userData.far = 220;
        w.cull.push(mV); raiz.add(mV);
      }

      // Máquina de café expresso + chávenas + laranjas + tabuleiro de sumos + caixa registadora (x = 3.64..5.36)
      b(3.66, 4.56, 1.01, 1.48, -10.18, -9.54, INOX);
      b(3.70, 4.52, 1.48, 1.54, -10.14, -9.58, PRETO);
      for (let i = 0; i < 4; i++) torno(3.80 + i * 0.20, 1.54, -9.86, [[0.032, 0], [0.036, 0.07], [0, 0.07]], BCO, 8);
      for (let i = 0; i < 4; i++) torno(3.82 + i * 0.16, 1.54, -9.66, [[0.04, 0], [0.048, 0.04], [0.02, 0.08]], LARANJA, 7);
      b(4.60, 4.84, 1.01, 1.03, -10.08, -9.54, INOX);
      for (let i = 0; i < 4; i++) {
        garrafa3D(4.72, 1.03, -9.98 + i * 0.12, 0.034, 0.22, [VERM, LARANJA, VERDE_L, AMAR][i], BCO);
      }
      b(4.88, 5.36, 1.01, 1.32, -10.08, -9.62, PRETO);

      // 3 candeeiros suspensos + 2 menus sobre o balcão compacto
      for (const xP of [2.1, 3.4, 4.7]) {
        b(xP - 0.015, xP + 0.015, 2.52, 3.24, -9.87, -9.84, PRETO);
        torno(xP, 2.28, -9.85, [[0.20, 0], [0.16, 0.16], [0.04, 0.25]], rgb(0x282a26), 12);
        lamp.lathe(xP, 2.27, -9.85, [[0.001, 0], [0.14, 0.01]], 10, [1, 0.94, 0.78], LU);
      }
      decal(2.65, 2.66, -9.82, 0.60, 0.90, 0, tex.menuPeq);
      decal(4.25, 2.66, -9.82, 0.60, 0.90, 0, tex.menuRef);

      // Separador "FILA ÚNICA →" proporcional ao balcão compacto
      for (const xSt of [1.55, 3.45, 5.35]) {
        torno(xSt, 0, -8.15, [[0.14, 0], [0.14, 0.03], [0.025, 0.04], [0.025, 0.92]], PRETO, 8);
      }
      b(1.55, 5.35, 0.80, 0.86, -8.16, -8.14, PRETO);
      b(5.15, 5.55, 0.92, 1.38, -8.20, -8.10, PRETO);
      decal(5.35, 1.15, -8.08, 0.36, 0.44, 0, tex.filaUnica);
      travaBox(1.35, -10.35, 5.45, -9.35, 1.45);
      travaBox(1.55, -8.20, 5.55, -8.10, 0.95);

      // Mesas interiores da cafetaria na zona ampla à direita do bar (deixando a porta SE [0.6..2.9] totalmente livre!)
      const cadCafe = (x, z, h, cor) => {
        const s = Math.sin(h), c = Math.cos(h);
        const P = (u, d) => [x + u * c + d * s, z - u * s + d * c];
        const B = (u, d, y0, L2, H2, D2, col) => {
          const [px, pz] = P(u, d); g.box(px, y0, pz, L2, H2, D2, col, pb, h, 1, 1, true);
        };
        B(0, 0, 0.44, 0.42, 0.035, 0.42, cor);
        B(0, -0.19, 0.47, 0.40, 0.42, 0.032, cor);
        for (const u of [-0.17, 0.17]) for (const d of [-0.17, 0.17]) B(u, d, 0, 0.025, 0.44, 0.025, INOX);
      };
      const mesaCafe = (mx, mz, cores) => {
        for (const ox of [-0.36, 0.36]) for (const oz of [-0.36, 0.36]) b(mx + ox - 0.02, mx + ox + 0.02, 0, 0.72, mz + oz - 0.02, mz + oz + 0.02, INOX);
        b(mx - 0.42, mx + 0.42, 0.72, 0.755, mz - 0.42, mz + 0.42, MAD_CL);
        b(mx - 0.05, mx + 0.05, 0.755, 0.87, mz - 0.03, mz + 0.03, INOX);
        travaBox(mx - 0.40, mz - 0.40, mx + 0.40, mz + 0.40, 0.78);
        const dirs = [[0, -0.68, 0], [0, 0.68, Math.PI], [-0.68, 0, Math.PI / 2], [0.68, 0, -Math.PI / 2]];
        dirs.forEach(([ox, oz, h], idx) => {
          if (cores[idx] === null) return;
          cadCafe(mx + ox, mz + oz, h, cores[idx]);
          const [wx, wz] = this.mundo(mx + ox, mz + oz);
          this.lugares.push({ x: wx, z: wz, h: this.rot(h), p: null });
        });
      };
      const pal = [LARANJA, BCO, MAD_MD];
      for (const [mx, mz, k] of [
        [6.8, -6.0, 0], [10.0, -6.0, 1], [13.2, -6.0, 2], [8.6, -9.2, 1], [12.0, -9.2, 0]
      ]) {
        mesaCafe(mx, mz, [pal[k % 3], pal[(k + 1) % 3], pal[(k + 2) % 3], pal[k % 3]]);
      }
    }

    // ---------- 4. LOJA WELL'S INTEGRADA — PAREDE ESQUERDA SÓLIDA (COSTAS DO EXPOSITOR DE MALAS) + ENTRADA PARA O INTERIOR (-z)
    {
      // Parede esquerda sólida completa da Well's (x = 25.5, de z = -8.65 até à montra frontal)
      b(25.44, 25.56, 0, 3.05, -8.65, Z_FRENTE, BCO);
      b(37.42, 37.56, 0, 3.05, -8.65, Z_FRENTE, BCO);
      b(25.44, 27.0, 0, 3.05, -8.68, -8.52, BCO);
      b(36.0, 37.56, 0, 3.05, -8.68, -8.52, BCO);
      b(25.44, 37.56, 2.45, 3.05, -8.68, -8.52, BCO);
      decal(31.50, 2.75, -8.70, 11.6, 0.58, Math.PI, tex.wellsHeader);
      decal(31.50, 2.75, -8.50, 11.6, 0.58, 0, tex.wellsHeader);
      for (const xG of [27.35, 31.50, 35.65]) {
        b(xG - 0.04, xG + 0.04, 0, 1.50, -8.62, -8.48, BCO);
        b(xG - 0.03, xG + 0.03, 0.30, 1.35, -8.59, -8.51, AZUL_W);
        travaBox(xG - 0.05, -8.63, xG + 0.05, -8.47, 1.50);
      }
      // 6 expositores heterogéneos na Well's (Dermocosmética, Saúde/Vitaminas, Bebé, Ótica, Perfumaria, Higiene/Solares)
      const estWells = (x0, x1, z0, z1, hW, face, tipo, titulo, corHex, corTop) => {
        const Lx = Math.abs(x1 - x0), Lz = Math.abs(z1 - z0);
        const alongX = Lx >= Lz;
        const dark = tipo === 'perfume';
        const frameC = dark ? rgb(0x28262e) : BCO;
        const matMap = { dermo: tex.shWellsDermo, saude: tex.shWellsSaude, bebe: tex.shWellsBebe, otica: tex.shWellsOtica, perfume: tex.shWellsPerfume, oral: tex.shWellsOral };
        const shMat = matMap[tipo];
        const topMat = tex.wellsSecTop(titulo, corHex);
        b(x0, x1, 0, 0.16, z0, z1, frameC);
        b(x0, x1, hW - 0.14, hW, z0, z1, corTop);

        const poeArtigo = (px, py, pz, k, idx) => {
          if (tipo === 'dermo') {
            if (k === 3) torno(px, py, pz, [[0.032, 0], [0.032, 0.21], [0.022, 0.23], [0, 0.235]], idx % 3 ? BCO : AZUL_W, 8);
            else if (k === 1) torno(px, py, pz, [[0.056, 0], [0.058, 0.08], [0.052, 0.095], [0, 0.096]], idx % 2 ? BCO : rgb(0x66bce6), 8);
            else garrafa3D(px, py, pz, 0.036, 0.19, idx % 3 === 0 ? LARANJA : idx % 3 === 1 ? rgb(0xe88ea8) : BCO, AZUL_W);
          } else if (tipo === 'saude') {
            if (k >= 2) {
              if (idx % 3 === 0) torno(px, py, pz, [[0.024, 0], [0.024, 0.19], [0, 0.195]], [LARANJA, AMAR, VERM][idx % 3], 7);
              else garrafa3D(px, py, pz, 0.040, 0.16, rgb(0x7c4418), BCO);
            } else {
              torno(px, py, pz, [[0.052, 0], [0.052, 0.15], [0, 0.155]], idx % 2 ? rgb(0x289858) : BCO, 8);
            }
          } else if (tipo === 'bebe') {
            if (k >= 2) torno(px, py, pz, [[0.066, 0], [0.066, 0.185], [0.068, 0.195], [0, 0.196]], [rgb(0x8ecae8), rgb(0xf2d688), rgb(0xa6d8c4), BCO][idx % 4], 9);
            else garrafa3D(px, py, pz, 0.038, 0.18, [rgb(0xf2b4cc), rgb(0x86c8e8), BCO][idx % 3], AMAR);
          } else if (tipo === 'otica') {
            if (k === 0) garrafa3D(px, py, pz, 0.038, 0.21, BCO, AZUL_W);
            else if (k === 1) b(px - 0.045, px + 0.045, py, py + 0.045, pz - 0.09, pz + 0.09, idx % 2 ? PRETO : rgb(0x1e4c80));
            else {
              // expositor individual de óculos de sol (haste + 2 lentes 3D!)
              torno(px, py, pz, [[0.035, 0], [0.012, 0.02], [0.012, 0.08]], BCO, 6);
              b(px - 0.025, px + 0.025, py + 0.075, py + 0.125, pz - 0.085, pz - 0.01, idx % 2 ? PRETO : rgb(0x6e4222));
              b(px - 0.025, px + 0.025, py + 0.075, py + 0.125, pz + 0.01, pz + 0.085, idx % 2 ? PRETO : rgb(0x6e4222));
            }
          } else if (tipo === 'perfume') {
            if (k >= 2) {
              const pCol = [rgb(0xe89eb0), rgb(0xd8a848), rgb(0x7ec8c2), rgb(0xb88ed8), BCO][idx % 5];
              torno(px, py, pz, [[0.046, 0], [0.052, 0.10], [0.018, 0.13], [0.026, 0.16], [0, 0.165]], pCol, 8);
            } else {
              torno(px, py, pz, [[0.022, 0], [0.022, 0.07], [0.016, 0.11], [0, 0.115]], idx % 2 ? VERM : rgb(0xd85c78), 7);
            }
          } else {
            if (k === 3) garrafa3D(px, py, pz, 0.044, 0.21, [AZUL_W, rgb(0x22a878), rgb(0x6a42a8)][idx % 3], PRETO);
            else if (k === 1) torno(px, py, pz, [[0.036, 0], [0.036, 0.19], [0.028, 0.21], [0, 0.215]], idx % 2 ? LARANJA : AMAR, 8);
            else garrafa3D(px, py, pz, 0.038, 0.20, idx % 2 ? BCO : rgb(0x48b0a8), BCO);
          }
        };

        const hLbl = 0.125, wLbl = hLbl * 8.0; // proporção exata 8:1 do canvas 512x64 (zero texto esticado!)
        if (alongX) {
          const zm = (z0 + z1) / 2;
          const posX = Lx > 4.2 ? [lerp(x0, x1, 0.28), lerp(x0, x1, 0.72)] : [(x0 + x1) / 2];
          b(x0, x1, 0.16, hW - 0.14, zm - 0.04, zm + 0.04, frameC);
          b(x0, x0 + 0.04, 0.16, hW - 0.14, z0, z1, frameC);
          b(x1 - 0.04, x1, 0.16, hW - 0.14, z0, z1, frameC);
          if (face === 'both' || face === '-z') {
            decal((x0 + x1) / 2, 0.16 + (hW - 0.30) / 2, zm - 0.055, Lx - 0.08, hW - 0.30, Math.PI, shMat);
            for (const px of posX) decal(px, hW - 0.07, z0 - 0.012, wLbl, hLbl, Math.PI, topMat);
          }
          if (face === 'both' || face === '+z') {
            decal((x0 + x1) / 2, 0.16 + (hW - 0.30) / 2, zm + 0.055, Lx - 0.08, hW - 0.30, 0, shMat);
            for (const px of posX) decal(px, hW - 0.07, z1 + 0.012, wLbl, hLbl, 0, topMat);
          }
          for (let k = 0; k < 4; k++) {
            const yy = 0.20 + k * ((hW - 0.42) / 4);
            b(x0, x1, yy, yy + 0.028, z0, z1, frameC);
            let idx = 0;
            for (let x = x0 + 0.26; x < x1 - 0.24; x += 0.38) {
              if (face !== '+z') poeArtigo(x, yy + 0.028, z0 + 0.11, k, idx);
              if (face !== '-z') poeArtigo(x, yy + 0.028, z1 - 0.11, k, idx + 3);
              idx++;
            }
          }
        } else {
          const xm = (x0 + x1) / 2;
          const posZ = Lz > 4.2 ? [lerp(z0, z1, 0.28), lerp(z0, z1, 0.72)] : [(z0 + z1) / 2];
          b(xm - 0.04, xm + 0.04, 0.16, hW - 0.14, z0, z1, frameC);
          b(x0, x1, 0.16, hW - 0.14, z0, z0 + 0.04, frameC);
          b(x0, x1, 0.16, hW - 0.14, z1 - 0.04, z1, frameC);
          if (face === '+x' || face === 'both') {
            decal(xm + 0.055, 0.16 + (hW - 0.30) / 2, (z0 + z1) / 2, Lz - 0.08, hW - 0.30, Math.PI / 2, shMat);
            for (const pz of posZ) decal(x1 + 0.012, hW - 0.07, pz, wLbl, hLbl, Math.PI / 2, topMat);
          }
          if (face === '-x' || face === 'both') {
            decal(xm - 0.055, 0.16 + (hW - 0.30) / 2, (z0 + z1) / 2, Lz - 0.08, hW - 0.30, -Math.PI / 2, shMat);
            for (const pz of posZ) decal(x0 - 0.012, hW - 0.07, pz, wLbl, hLbl, -Math.PI / 2, topMat);
          }
          for (let k = 0; k < 4; k++) {
            const yy = 0.20 + k * ((hW - 0.42) / 4);
            b(x0, x1, yy, yy + 0.028, z0, z1, frameC);
            let idx = 0;
            for (let z = z0 + 0.28; z < z1 - 0.24; z += 0.42) {
              if (face !== '-x') poeArtigo(x1 - 0.11, yy + 0.028, z, k, idx);
              if (face !== '+x') poeArtigo(x0 + 0.11, yy + 0.028, z, k, idx + 2);
              idx++;
            }
          }
        }
        travaBox(x0, z0, x1, z1, hW);
      };
      estWells(26.0, 31.0, -2.50, -1.96, 1.92, 'both', 'dermo', 'DERMOCOSMÉTICA', '#2ca0dc', AZUL_W);
      estWells(31.4, 37.2, -2.35, -1.80, 2.25, '-z', 'saude', 'SAÚDE · VITAMINAS', '#249856', rgb(0x249856));
      estWells(25.60, 26.15, -8.1, -3.2, 2.15, '+x', 'bebe', 'BEBÉ & PUERICULTURA', '#5eb6e4', rgb(0x5eb6e4));
      estWells(36.85, 37.40, -8.1, -3.2, 2.15, '-x', 'otica', "ÓTICA WELL'S", '#1b4f82', rgb(0x1b4f82));
      estWells(27.5, 30.6, -6.35, -5.55, 1.38, 'both', 'perfume', 'PERFUMARIA', '#7e488c', rgb(0x7e488c));
      estWells(32.1, 35.2, -6.35, -5.55, 1.38, 'both', 'oral', 'HIGIENE & SOLARES', '#e67c1c', LARANJA);
      b(31.6, 35.8, 0, 1.02, -4.20, -3.50, BCO);
      b(31.55, 35.85, 1.02, 1.08, -4.25, -3.45, AZUL_W);
      b(33.4, 34.0, 1.08, 1.38, -4.02, -3.72, PRETO);
      travaBox(31.6, -4.25, 35.8, -3.45, 1.15);
    }

    // ---------- 5. DUAS ENTRADAS, EXPOSITOR DE MALAS DE COSTAS PARA A WELL'S E PALETES DE GARRAFAS À DIREITA
    {
      // Pórticos de segurança nas duas entradas (principal + 2.ª entrada direita)
      for (const xG of [18.1, 20.0, 21.7, 42.1, 43.7, 45.3]) {
        b(xG - 0.05, xG + 0.05, 0, 1.55, -4.85, -4.65, INOX);
        b(xG - 0.04, xG + 0.04, 0.25, 1.38, -4.80, -4.70, VERM);
        travaBox(xG - 0.06, -4.86, xG + 0.06, -4.64, 1.55);
      }
      // Expositor promocional de bicicletas/trotinetes junto à montra direita da entrada (Foto 2!)
      b(22.4, 25.1, 0, 0.16, -3.1, -1.9, AMAR);
      for (let i = 0; i < 4; i++) {
        const bx2 = 22.8 + i * 0.62;
        torno(bx2, 0.16, -2.5, [[0.18, 0], [0.18, 0.05], [0.04, 0.06], [0.04, 0.72]], [VERM, AZUL_W, AMAR, VERDE_L][i], 10);
        b(bx2 - 0.16, bx2 + 0.16, 0.85, 0.90, -2.7, -2.3, PRETO);
      }
      travaBox(22.4, -3.1, 25.1, -1.9, 0.95);

      // Expositor de malas de viagem À DIREITA da entrada, DE COSTAS PARA A PAREDE DA WELL'S (x = 23.62..25.40, z = -8.4..-3.8)!
      {
        const x0 = 23.62, x1 = 25.40, z0 = -8.4, z1 = -3.8;
        b(x0, x1, 0, 0.16, z0, z1, AMAR);
        b(x0 + 0.06, x1 - 0.04, 0.16, 0.19, z0 + 0.06, z1 - 0.06, BCO);
        const malaSpec = [
          [AMAR, tex.malaAmarela], [PRETO, tex.malaPreta], [rgb(0x5b646c), tex.malaCinza],
          [rgb(0x5b646c), tex.malaCinza], [PRETO, tex.malaPreta], [rgb(0x1f9cb4), tex.malaTurquesa],
          [rgb(0x5c3c34), tex.malaCastanha]
        ];
        // fila inferior virada para -x (quem entra na loja vê logo à direita!)
        malaSpec.forEach(([col, mat], i) => {
          const mz = lerp(z0 + 0.34, z1 - 0.34, i / (malaSpec.length - 1));
          for (const oz of [-0.14, 0.14]) torno(x0 + 0.32, 0.19, mz + oz, [[0.035, 0], [0.035, 0.05]], PRETO, 6);
          b(x0 + 0.10, x0 + 0.56, 0.24, 0.92, mz - 0.23, mz + 0.23, col);
          decal(x0 + 0.088, 0.58, mz, 0.44, 0.66, -Math.PI / 2, mat);
          b(x0 + 0.29, x0 + 0.37, 0.92, 0.99, mz - 0.08, mz + 0.08, PRETO);
        });
        // degrau superior encostado à parede da Well's (x = 24.42..25.38) com malas rígidas viradas para -x
        b(x0 + 0.78, x1 - 0.02, 0.19, 0.72, z0 + 0.10, z1 - 0.10, BCO);
        for (let i = 0; i < 6; i++) {
          const mz = lerp(z0 + 0.48, z1 - 0.48, i / 5);
          const col = i === 4 ? PRETO : i === 5 ? rgb(0x1c96ad) : rgb(0x596268);
          const mat = i === 4 ? tex.malaPreta : i === 5 ? tex.malaTurquesa : tex.malaCinza;
          for (const oz of [-0.16, 0.16]) torno(x0 + 1.24, 0.72, mz + oz, [[0.038, 0], [0.038, 0.05]], AZUL_W, 6);
          b(x0 + 0.90, x1 - 0.10, 0.77, 1.48, mz - 0.25, mz + 0.25, col);
          decal(x0 + 0.888, 1.12, mz, 0.48, 0.69, -Math.PI / 2, mat);
          b(x0 + 1.22, x0 + 1.32, 1.48, 1.58, mz - 0.10, mz + 0.10, PRETO);
        }
        travaBox(x0, z0, x1, z1, 1.50);
      }

      // Pilhas realistas de cestos de compras Continente empilhados sobre bases com rodas na lateral direita da Well's!
      {
        const pilhaCestos = (cx, cz, nCestos, comRodas = false) => {
          const bw = comRodas ? 0.44 : 0.48, bd = comRodas ? 0.38 : 0.34;
          const hw = bw / 2, hd = bd / 2;
          // base metálica preta com 4 rodízios no chão
          for (const ox of [-hw + 0.05, hw - 0.05]) for (const oz of [-hd + 0.05, hd - 0.05]) {
            torno(cx + ox, 0, cz + oz, [[0.026, 0], [0.026, 0.055]], PRETO, 6);
          }
          b(cx - hw, cx + hw, 0.055, 0.085, cz - hd, cz + hd, CINZA_ES);
          // corpo empilhado de cestos encaixados com rebordos vermelhos visíveis a cada 6,5 cm
          const hBase = 0.085, hStep = comRodas ? 0.085 : 0.062;
          const yTopBase = hBase + (nCestos - 1) * hStep;
          const hTop = comRodas ? 0.34 : 0.24;
          // pilha encaixada inferior com malha furada nas 4 faces + frisos salientes de cada cesto
          b(cx - hw + 0.02, cx + hw - 0.02, hBase, yTopBase, cz - hd + 0.02, cz + hd - 0.02, rgb(0xb81816));
          for (let i = 0; i < nCestos; i++) {
            const yy = hBase + i * hStep;
            b(cx - hw - 0.01, cx + hw + 0.01, yy + 0.018, yy + 0.042, cz - hd - 0.01, cz + hd + 0.01, VERM);
          }
          if (yTopBase - hBase > 0.14) {
            const ym = (hBase + yTopBase) / 2, hm = yTopBase - hBase - 0.02;
            decal(cx + hw - 0.006, ym, cz, bd - 0.04, hm, Math.PI / 2, tex.cestoMalha);
            decal(cx, ym, cz + hd - 0.006, bw - 0.04, hm, 0, tex.cestoMalha);
            decal(cx, ym, cz - hd + 0.006, bw - 0.04, hm, Math.PI, tex.cestoMalha);
          }
          // cesto do topo realmente OCO (4 paredes finas + fundo interior + pegas pretas dobradas ou pega telescópica!)
          const yT0 = yTopBase, yT1 = yT0 + hTop, t = 0.024;
          b(cx - hw + 0.01, cx + hw - 0.01, yT0, yT0 + 0.02, cz - hd + 0.01, cz + hd - 0.01, rgb(0x9c1412));
          b(cx - hw, cx - hw + t, yT0, yT1, cz - hd, cz + hd, VERM);
          b(cx + hw - t, cx + hw, yT0, yT1, cz - hd, cz + hd, VERM);
          b(cx - hw, cx + hw, yT0, yT1, cz - hd, cz - hd + t, VERM);
          b(cx - hw, cx + hw, yT0, yT1, cz + hd - t, cz + hd, VERM);
          // rebordo superior mais largo do cesto do topo
          b(cx - hw - 0.012, cx + hw + 0.012, yT1 - 0.024, yT1 + 0.006, cz - hd - 0.012, cz - hd + t, VERM);
          b(cx - hw - 0.012, cx + hw + 0.012, yT1 - 0.024, yT1 + 0.006, cz + hd - t, cz + hd + 0.012, VERM);
          b(cx - hw - 0.012, cx - hw + t, yT1 - 0.024, yT1 + 0.006, cz - hd, cz + hd, VERM);
          b(cx + hw - t, cx + hw + 0.012, yT1 - 0.024, yT1 + 0.006, cz - hd, cz + hd, VERM);
          decal(cx + hw + 0.010, (yT0 + yT1) / 2, cz, bd - 0.02, hTop - 0.02, Math.PI / 2, tex.cestoMalha);
          decal(cx, (yT0 + yT1) / 2, cz + hd + 0.010, bw - 0.02, hTop - 0.02, 0, tex.cestoMalha);
          decal(cx, (yT0 + yT1) / 2, cz - hd - 0.010, bw - 0.02, hTop - 0.02, Math.PI, tex.cestoMalha);
          if (comRodas) {
            // pega telescópica preta dos cestos de puxar com rodas!
            for (const oz of [-0.08, 0.08]) b(cx - hw + 0.01, cx - hw + 0.032, yT1, yT1 + 0.34, cz + oz - 0.012, cz + oz + 0.012, PRETO);
            b(cx - hw + 0.005, cx - hw + 0.042, yT1 + 0.32, yT1 + 0.365, cz - 0.11, cz + 0.11, PRETO);
          } else {
            // duas asas pretas dobradas sobre os rebordos laterais do cesto de mão
            b(cx - hw + 0.03, cx + hw - 0.03, yT1 + 0.004, yT1 + 0.028, cz - hd + 0.02, cz - hd + 0.055, PRETO);
            b(cx - hw + 0.03, cx + hw - 0.03, yT1 + 0.004, yT1 + 0.028, cz + hd - 0.055, cz + hd - 0.02, PRETO);
          }
        };
        // 3 pilhas encostadas à parede direita da Well's (x = 37.56): 2 de cestos de mão + 1 de cestos com rodas + placa "CESTOS"
        pilhaCestos(37.90, -3.15, 11, false);
        pilhaCestos(37.90, -3.72, 9, false);
        pilhaCestos(37.90, -4.34, 7, true);
        // suporte metálico com placa "CESTOS DE COMPRAS"
        torno(37.86, 0, -2.56, [[0.14, 0], [0.14, 0.03], [0.022, 0.04], [0.022, 1.02]], CINZA_ES, 8);
        b(37.84, 37.88, 1.02, 1.46, -2.74, -2.38, BCO);
        decal(37.892, 1.24, -2.56, 0.34, 0.42, Math.PI / 2, tex.placaCestos);
        // painel Well's na parede lateral branca (para dar acabamento à parede da Foto 3)
        decal(37.58, 1.65, -6.4, 1.95, 1.30, Math.PI / 2, tex.wellsLateral);
        travaBox(37.60, -4.60, 38.22, -2.42, 1.15);
      }
      for (const pz of [-9.4, -7.2, -5.0]) {
        b(47.4, 49.1, 0, 0.16, pz - 0.85, pz + 0.85, AMAR);
        decal(47.38, 0.52, pz, 1.65, 0.78, -Math.PI / 2, tex.promoTudo);
        // packs reais de garrafas de água 3D empilhadas em 2 camadas (zero blocos lisos!)
        for (let tier = 0; tier < 2; tier++) {
          const yy = 0.16 + tier * 0.34;
          b(47.52, 48.98, yy, yy + 0.02, pz - 0.78, pz + 0.78, rgb(0xd4eef8));
          for (let gx = 47.66; gx <= 48.86; gx += 0.24) for (let gz = pz - 0.64; gz <= pz + 0.66; gz += 0.26) {
            garrafa3D(gx, yy + 0.02, gz, 0.055, 0.30, rgb(0xbce2f4), AZUL_W);
          }
        }
        travaBox(47.4, pz - 0.85, 49.1, pz + 0.85, 1.0);
      }
    }

    // ---------- 6. CAIXAS DE PAGAMENTO + BALCÃO DE APOIO AO CLIENTE À DIREITA A SEGUIR ÀS CAIXAS + SELF-CHECKOUT
    {
      // Ilha baixa promocional de vinhos entre a cafetaria e a Caixa 1 (Foto 7!)
      b(13.0, 15.2, 0, 0.74, -14.8, -12.6, CINZA_ES);
      b(12.96, 15.24, 0.74, 0.78, -14.84, -12.56, MAD_CL);
      for (let gx = 13.25; gx < 15.05; gx += 0.24) for (let gz = -14.55; gz < -12.75; gz += 0.28) {
        garrafa3D(gx, 0.78, gz, 0.036, 0.30, hash(gx, gz) < 0.6 ? rgb(0x223a24) : rgb(0x5a281e), hash(gz, gx) < 0.5 ? VERM : AMAR);
      }
      travaBox(12.96, -14.84, 15.24, -12.56, 1.10);

      const caixaX = [17.4, 21.1, 24.8, 28.5, 32.2, 35.9];
      caixaX.forEach((cx, idx) => {
        const z0 = -15.3, z1 = -11.7;
        b(cx - 0.42, cx + 0.42, 0, 0.86, z0, z1, CINZA_ES);
        b(cx - 0.36, cx + 0.36, 0.86, 0.90, z0 + 0.1, z0 + 2.15, PRETO);
        b(cx - 0.38, cx + 0.38, 0.86, 0.90, z0 + 2.15, z1 - 0.08, INOX);
        b(cx - 0.24, cx + 0.24, 0.90, 1.00, z0 + 1.15, z0 + 1.24, BCO);
        b(cx + 0.05, cx + 0.35, 0.90, 1.26, z0 + 2.02, z0 + 2.24, BCO);
        b(cx + 0.10, cx + 0.30, 1.02, 1.22, z0 + 1.98, z0 + 2.02, rgb(0x28343c));
        lbox(cx - 0.14, cx + 0.04, 0.91, 0.925, z0 + 2.04, z0 + 2.18, [1.0, 0.15, 0.12]);
        b(cx - 0.48, cx - 0.34, 0.98, 1.14, z0 + 2.12, z0 + 2.26, PRETO);
        // Mini expositor de impulso 3D encostado à caixa (4 prateleiras abertas com pastilhas, pilhas, isqueiros, chocolates, latas frias, snacks e lenços!)
        {
          const rz0 = z0 + 0.22, rz1 = z0 + 1.54, rxB = cx - 0.44, rxF = cx - 0.66;
          // estrutura fechada (base + costas + 2 laterais + cabeçalho vermelho "IMPERDÍVEIS")
          b(rxF, cx - 0.42, 0, 0.24, rz0, rz1, CINZA_ES);
          b(rxB, cx - 0.42, 0.24, 1.24, rz0, rz1, CINZA_ES);
          b(rxF, cx - 0.42, 0.24, 1.24, rz0, rz0 + 0.03, CINZA_ES);
          b(rxF, cx - 0.42, 0.24, 1.24, rz1 - 0.03, rz1, CINZA_ES);
          b(rxF, cx - 0.42, 1.24, 1.40, rz0, rz1, VERM);
          decal(rxF - 0.012, 1.32, (rz0 + rz1) / 2, rz1 - rz0 - 0.04, 0.14, -Math.PI / 2, tex.topoImpulso);
          // fundo ilustrado rente às costas (zero espaço oco!)
          decal(rxB - 0.012, 0.74, (rz0 + rz1) / 2, rz1 - rz0 - 0.08, 0.98, -Math.PI / 2, tex.impulsoCaixa);
          // 4 prateleiras salientes com friso amarelo de preços + artigos 3D realistas!
          for (const yy of [0.24, 0.49, 0.74, 0.99]) {
            b(rxF, rxB, yy, yy + 0.022, rz0 + 0.03, rz1 - 0.03, CINZA_MD);
            b(rxF - 0.008, rxF, yy - 0.008, yy + 0.018, rz0 + 0.04, rz1 - 0.04, AMAR);
          }
          // Prateleira 4 (topo, y=1.01): frascos de pastilhas elásticas + blisters de pilhas (preto/cobre) + isqueiros coloridos
          for (let i = 0; i < 4; i++) {
            const gz = rz0 + 0.14 + i * 0.13;
            torno(rxF + 0.09, 1.012, gz, [[0.032, 0], [0.034, 0.085], [0.030, 0.10], [0, 0.102]], [AZUL_W, VERDE_L, BCO, rgb(0xe86898)][i], 7);
          }
          for (let i = 0; i < 3; i++) {
            const pz = rz0 + 0.68 + i * 0.13; // pilhas Duracell (corpo preto + topo cobre)
            b(rxF + 0.06, rxF + 0.12, 1.012, 1.11, pz - 0.04, pz + 0.04, PRETO);
            b(rxF + 0.056, rxF + 0.124, 1.11, 1.145, pz - 0.04, pz + 0.04, rgb(0xc87428));
          }
          for (let i = 0; i < 4; i++) {
            const lz = rz0 + 1.08 + i * 0.09; // isqueiros BIC
            b(rxF + 0.07, rxF + 0.11, 1.012, 1.095, lz - 0.02, lz + 0.02, [VERM, AMAR, AZUL_W, VERDE_L][i]);
            b(rxF + 0.075, rxF + 0.105, 1.095, 1.118, lz - 0.015, lz + 0.015, INOX);
          }
          // Prateleira 3 (y=0.76): barras de chocolate + ovos Kinder 3D
          const chCol = [VERM, rgb(0x6e3a1c), AMAR, rgb(0x72449e), VERM, rgb(0x1d5ca8)];
          for (let i = 0; i < 6; i++) {
            const cz = rz0 + 0.14 + i * 0.14;
            b(rxF + 0.05, rxF + 0.16, 0.762, 0.805, cz - 0.048, cz + 0.048, chCol[i]);
            b(rxF + 0.05, rxF + 0.16, 0.805, 0.848, cz - 0.048, cz + 0.048, chCol[(i + 2) % chCol.length]);
          }
          for (let i = 0; i < 3; i++) {
            const kz = rz0 + 1.02 + i * 0.14; // ovos de chocolate em cápsula
            torno(rxF + 0.10, 0.762, kz, [[0.02, 0], [0.042, 0.045], [0.036, 0.085], [0, 0.105]], i % 2 ? LARANJA : BCO, 7);
          }
          // Prateleira 2 (y=0.51): mini latas energéticas & águas frescas 33cl
          for (let i = 0; i < 7; i++) {
            const bz = rz0 + 0.14 + i * 0.17;
            if (i < 4) torno(rxF + 0.10, 0.512, bz, [[0.032, 0], [0.032, 0.145], [0.028, 0.155], [0, 0.155]], [AZUL_W, VERM, INOX, VERDE_L][i], 8);
            else garrafa3D(rxF + 0.10, 0.512, bz, 0.034, 0.18, [rgb(0xbce4f6), LARANJA, AMAR][i - 4], BCO);
          }
          // Prateleira 1 (base, y=0.26): tubos cilíndricos de batatas fritas + pacotes de lenços de papel
          for (let i = 0; i < 4; i++) {
            const sz = rz0 + 0.16 + i * 0.16;
            torno(rxF + 0.10, 0.262, sz, [[0.042, 0], [0.042, 0.17], [0.044, 0.185], [0, 0.185]], [VERM, VERDE_L, LARANJA, AZUL_W][i], 8);
          }
          for (let i = 0; i < 3; i++) {
            const tz = rz0 + 0.88 + i * 0.18;
            b(rxF + 0.05, rxF + 0.16, 0.262, 0.34, tz - 0.065, tz + 0.065, BCO);
            b(rxF + 0.048, rxF + 0.162, 0.34, 0.41, tz - 0.065, tz + 0.065, rgb(0xd8ecf8));
          }
        }
        torno(cx + 0.30, 0.86, z0 + 2.35, [[0.028, 0], [0.028, 1.95]], INOX, 8);
        b(cx + 0.02, cx + 0.58, 2.55, 2.98, z0 + 2.24, z0 + 2.46, VERM);
        decal(cx + 0.30, 2.76, z0 + 2.47, 0.54, 0.42, 0, tex.caixaNum(idx + 1));
        decal(cx + 0.30, 2.76, z0 + 2.23, 0.54, 0.42, Math.PI, tex.caixaNum(idx + 1));
        torno(cx + 0.72, 0, z0 + 2.15, [[0.20, 0], [0.03, 0.06], [0.03, 0.62], [0.18, 0.64], [0.18, 0.68]], PRETO, 8);
        travaBox(cx - 0.66, z0, cx + 0.42, z1, 1.38);
      });

      // BALCÃO DE APOIO AO CLIENTE "CONTINENTE" — À DIREITA, LOGO A SEGUIR ÀS CAIXAS (x = 38.0..41.4, z = -14.6..-12.2)!
      {
        const ax0 = 38.0, ax1 = 41.4, az0 = -14.6, az1 = -12.2;
        b(ax0, ax1, 0, 1.05, az1 - 0.85, az1, BCO);
        b(ax0 - 0.04, ax1 + 0.04, 1.05, 1.11, az1 - 0.90, az1 + 0.05, CINZA_CL);
        // retorno lateral esquerdo a enquadrar o balcão de apoio
        b(ax0, ax0 + 0.55, 0, 1.05, az0, az1 - 0.85, BCO);
        b(ax0 - 0.04, ax0 + 0.58, 1.05, 1.11, az0 - 0.04, az1 - 0.85, CINZA_CL);
        // painel frontal "CONTINENTE · APOIO AO CLIENTE" virado para quem entra (+z)
        decal((ax0 + ax1) / 2, 0.56, az1 + 0.02, 3.25, 0.92, 0, tex.balcaoConti);
        // monitor POS + suporte de folhetos em cima do balcão
        b(39.4, 40.0, 1.11, 1.44, az1 - 0.60, az1 - 0.42, PRETO);
        b(38.3, 38.8, 1.11, 1.38, az1 - 0.45, az1 - 0.18, VERM);
        // placa suspensa laranja "APOIO AO CLIENTE" dupla face por cima do balcão
        b(39.68, 39.72, 3.45, 4.30, -13.02, -12.98, INOX);
        b(38.96, 40.44, 2.86, 3.44, -13.02, -12.98, LARANJA);
        decal(39.70, 3.15, -12.965, 1.45, 0.54, 0, tex.placaApoio);
        decal(39.70, 3.15, -13.035, 1.45, 0.54, Math.PI, tex.placaApoio);
        travaBox(ax0, az1 - 0.90, ax1, az1 + 0.04, 1.15);
        travaBox(ax0, az0, ax0 + 0.58, az1 - 0.85, 1.15);
      }

      // Caixas automáticas / Self-Checkout à direita do Apoio ao Cliente (ecrã nos dois lados + leitor + balança)
      for (const sx of [43.4, 45.4]) {
        b(sx - 0.45, sx + 0.45, 0, 0.88, -14.2, -13.0, CINZA_ES);
        b(sx - 0.44, sx + 0.44, 0.88, 0.92, -14.18, -13.02, INOX);
        b(sx - 0.28, sx + 0.28, 0.92, 1.58, -13.78, -13.48, BCO);
        decal(sx, 1.26, -13.468, 0.46, 0.46, 0, tex.selfCheck);
        decal(sx, 1.26, -13.792, 0.46, 0.46, Math.PI, tex.selfCheck);
        torno(sx + 0.34, 0.92, -13.62, [[0.025, 0], [0.025, 1.05]], INOX, 8);
        lbox(sx + 0.24, sx + 0.44, 1.96, 2.10, -13.72, -13.52, [0.2, 0.95, 0.4]);
        travaBox(sx - 0.45, -14.2, sx + 0.45, -13.0, 1.58);
      }
    }

    // ---------- 7. ZONA MERCADO (PADARIA PERPENDICULAR À PAREDE DO BAR, LEGUMES, FRUTARIA, PEIXARIA, TALHO)
    {
      const faixaMad = (x0, z0, x1, z1, y0, y1) => {
        b(x0, x1, y0, y1, z0, z1, MAD_ES);
        const horiz = Math.abs(x1 - x0) > Math.abs(z1 - z0);
        for (let i = 0; i < 6; i++) {
          const yy = y0 + 0.04 + i * ((y1 - y0 - 0.08) / 6);
          if (horiz) b(x0, x1, yy, yy + 0.08, z0 - 0.04, z1 + 0.04, i % 2 ? MAD_CL : MAD_MD);
          else b(x0 - 0.04, x1 + 0.04, yy, yy + 0.08, z0, z1, i % 2 ? MAD_CL : MAD_MD);
        }
      };
      // Remate de ripas de madeira nas costas da parede curta do bar (z = -12.5) + moldura do teto do Mercado
      faixaMad(0.6, Z_PAR_BAR - 0.22, 5.9, Z_PAR_BAR - 0.12, 2.65, 3.65);
      faixaMad(0.6, -17.4, 24.0, -17.15, 3.65, 4.30);
      faixaMad(23.8, -42.4, 24.05, -17.15, 3.65, 4.30);
      faixaMad(0.6, -42.45, 28.4, -42.15, 3.15, 4.25);
      for (const mx of [4.8, 10.2, 15.6, 20.8]) for (const mz of [-20.5, -26.5, -33.0, -38.5]) {
        b(mx - 0.015, mx + 0.015, 3.20, 4.25, mz - 0.015, mz + 0.015, INOX);
        torno(mx, 2.94, mz, [[0.22, 0], [0.16, 0.16], [0.05, 0.26]], CINZA_CL, 10);
        lamp.lathe(mx, 2.93, mz, [[0.001, 0], [0.17, 0.01]], 8, [1, 0.96, 0.86], LU);
      }
      decal(12.2, 3.96, -17.06, 4.4, 1.05, 0, tex.placaSeccao('Mercado', '#e66c1a'));
      decal(7.8, 3.65, -42.06, 4.6, 1.10, 0, tex.placaSeccao('Peixaria', '#e66c1a'));
      decal(21.4, 3.65, -42.06, 5.2, 1.10, 0, tex.placaSeccao('Talho · Charcutaria', '#e66c1a'));

      // 7a. PADARIA — PERPENDICULAR À PAREDE DO BAR (ao longo da parede SE x = 0.45..1.90, z = -19.2..-12.6, virada para +x!)
      {
        const z0 = -19.2, z1 = -12.6;
        decal(X0 + 0.08, 3.10, (z0 + z1) / 2, 4.2, 0.92, Math.PI / 2, tex.placaSeccao('Padaria', '#e66c1a'));
        b(X0 + 0.04, 0.72, 0, 2.48, z0, z1, MAD_ES);
        b(X0 + 0.04, 1.88, 0, 0.48, z0, z1, MAD_ES);
        b(X0 + 0.04, 1.92, 2.42, 2.54, z0, z1, MAD_ES);
        b(X0 + 0.04, 1.88, 0.48, 2.42, z0, z0 + 0.05, MAD_ES);
        b(X0 + 0.04, 1.88, 0.48, 2.42, z1 - 0.05, z1, MAD_ES);
        lbox(1.62, 1.84, 2.36, 2.42, z0 + 0.15, z1 - 0.15, [1, 0.88, 0.65]);
        decal(0.735, 1.46, (z0 + z1) / 2, z1 - z0 - 0.12, 1.92, Math.PI / 2, tex.padariaFundo);
        // 4 níveis de prateleiras de madeira com pães rústicos, broas e baguetes 3D!
        for (let k = 0; k < 4; k++) {
          const yy = 0.54 + k * 0.44;
          b(0.78, 1.86, yy, yy + 0.04, z0 + 0.08, z1 - 0.08, MAD_CL);
          for (let z = z0 + 0.36; z < z1 - 0.30; z += 0.46) {
            const cPao = [rgb(0xd49644), rgb(0xb8762c), rgb(0xe4b25c), rgb(0xa86422)][Math.floor(hash(z, k) * 4)];
            torno(1.26, yy + 0.04, z, [[0.14, 0], [0.16, 0.08], [0.11, 0.15], [0, 0.17]], cPao, 7);
            torno(1.62, yy + 0.04, z + 0.14, [[0.10, 0], [0.12, 0.06], [0.06, 0.12], [0, 0.13]], rgb(0xe0a64c), 7);
          }
        }
        travaBox(X0 + 0.04, z0, 1.90, z1, 2.50);

        // Ilha de pão self-service paralela à padaria (também perpendicular à parede do bar: x = 4.2..5.5, z = -18.2..-13.8)
        b(4.2, 5.5, 0, 0.86, -18.2, -13.8, MAD_MD);
        b(4.14, 5.56, 0.86, 0.92, -18.26, -13.74, MAD_CL);
        for (let z = -17.8; z < -14.0; z += 0.72) {
          b(4.36, 5.34, 0.92, 1.05, z - 0.30, z + 0.30, MAD_ES);
          for (const ox of [4.62, 5.08]) {
            torno(ox, 1.03, z - 0.12, [[0.11, 0], [0.12, 0.07], [0, 0.13]], rgb(0xdc9e46), 7);
            torno(ox, 1.03, z + 0.12, [[0.10, 0], [0.11, 0.06], [0, 0.12]], rgb(0xc48032), 7);
          }
        }
        travaBox(4.14, -18.26, 5.56, -13.74, 1.15);
      }

      // 7b. Mural Refrigerado de Legumes em cestos de verga pretos com painel ilustrado + legumes 3D (Foto 9!)
      {
        const z0 = -34.6, z1 = -19.8;
        b(X0 + 0.04, 1.85, 0, 0.36, z0, z1, CREME);
        b(X0 + 0.04, 0.82, 0.36, 2.32, z0, z1, PRETO);
        b(X0 + 0.04, 1.85, 0.36, 2.32, z0, z0 + 0.06, CINZA_ES);
        b(X0 + 0.04, 1.85, 0.36, 2.32, z1 - 0.06, z1, CINZA_ES);
        b(X0 + 0.04, 1.92, 2.32, 2.48, z0, z1, BCO);
        lbox(1.70, 1.86, 2.26, 2.32, z0 + 0.1, z1 - 0.1, [0.96, 1.0, 0.96]);
        decal(0.835, 1.34, (z0 + z1) / 2, z1 - z0 - 0.16, 1.94, Math.PI / 2, tex.legumesMural);
        const vegCols = [
          rgb(0x4fa636), rgb(0x3a1c36), rgb(0x7ac448), rgb(0xdc3824),
          rgb(0xe87622), rgb(0x2c6e34), rgb(0x723238), rgb(0x98c852)
        ];
        for (let tier = 0; tier < 4; tier++) {
          const yy = 0.44 + tier * 0.44;
          b(0.94, 1.82, yy, yy + 0.03, z0 + 0.08, z1 - 0.08, CINZA_ES);
          for (let i = 0; i < 16; i++) {
            const zc = lerp(z0 + 0.52, z1 - 0.52, i / 15);
            b(1.12, 1.76, yy + 0.03, yy + 0.15, zc - 0.40, zc + 0.40, rgb(0x202224));
            const vc = vegCols[(i + tier * 3) % vegCols.length];
            for (const oz of [-0.18, 0.18]) {
              torno(1.44, yy + 0.13, zc + oz, [[0.16, 0], [0.20, 0.10], [0.13, 0.19], [0, 0.21]], vc, 7);
            }
            b(1.80, 1.84, yy - 0.04, yy + 0.08, zc - 0.10, zc + 0.10, PRETO);
            b(1.84, 1.85, yy + 0.02, yy + 0.06, zc - 0.07, zc + 0.07, BCO);
          }
        }
        travaBox(X0, z0, 1.90, z1, 2.45);
      }

      // 7c. Ilhas de Frutaria com caixotes verdes detalhados, fruta 3D e placas de preço impressas (Fotos 8 e 11)
      const ilhaFruta = (x0, x1, z0, z1, frutas, topMat, nomeP, precoP) => {
        b(x0, x1, 0, 0.72, z0, z1, MAD_MD);
        b(x0 - 0.05, x1 + 0.05, 0.72, 0.80, z0 - 0.05, z1 + 0.05, CINZA_ES);
        const nx = Math.max(3, Math.round((x1 - x0) / 0.78));
        const nz = Math.max(2, Math.round((z1 - z0) / 0.86));
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          const xa = lerp(x0 + 0.06, x1 - 0.06, i / nx), xb = lerp(x0 + 0.06, x1 - 0.06, (i + 1) / nx);
          const za = lerp(z0 + 0.06, z1 - 0.06, j / nz), zb = lerp(z0 + 0.06, z1 - 0.06, (j + 1) / nz);
          b(xa + 0.02, xb - 0.02, 0.80, 0.96, za + 0.02, zb - 0.02, VERDE_CX);
          decal((xa + xb) / 2, 0.965, (za + zb) / 2, (xb - xa) - 0.06, (zb - za) - 0.06, 0, topMat, 0, -Math.PI / 2);
          const fc = frutas[(i + j * 2) % frutas.length];
          for (const fx of [lerp(xa, xb, 0.32), lerp(xa, xb, 0.68)]) {
            for (const fz of [lerp(za, zb, 0.34), lerp(za, zb, 0.66)]) {
              torno(fx, 0.96, fz, [[0.08, 0], [0.10, 0.07], [0.05, 0.14], [0, 0.15]], fc, 7);
            }
          }
        }
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        torno(mx, 0.80, mz, [[0.02, 0], [0.02, 0.95]], INOX, 6);
        const pm = tex.precoFruta(nomeP, precoP);
        decal(mx, 1.65, mz + 0.02, 0.72, 0.36, 0, pm);
        decal(mx, 1.65, mz - 0.02, 0.72, 0.36, Math.PI, pm);
        travaBox(x0 - 0.05, z0 - 0.05, x1 + 0.05, z1 + 0.05, 1.15);
      };
      const palFruta = [rgb(0xe87a1a), rgb(0xd42c24), rgb(0x88b434), rgb(0xf0cb28), rgb(0xc98a32), rgb(0x5a8c32)];
      ilhaFruta(7.2, 12.2, -22.2, -19.4, palFruta, tex.frutaCitrinos, 'LARANJA ALGARVE', '1,29 €/kg');
      ilhaFruta(14.4, 20.8, -22.2, -19.4, [palFruta[1], palFruta[2], palFruta[3], palFruta[0]], tex.frutaMacaPera, 'MAÇÃ ROYAL GALA', '1,69 €/kg');
      ilhaFruta(14.4, 20.8, -28.0, -25.0, [palFruta[3], palFruta[0], palFruta[5], palFruta[1]], tex.frutaCitrinos, 'BANANA MADEIRA', '1,39 €/kg');
      // Ilha aberta de Molhos, Temperos & Frutos Secos (espinha fina central + prateleiras em degrau — SEM bloco preto!)
      {
        const x0 = 5.6, x1 = 11.0, z0 = -28.0, z1 = -25.0, zm = (z0 + z1) / 2;
        // caixotes de madeira na base (Foto 8)
        b(x0, x1, 0, 0.46, z0, z1, MAD_CL);
        b(x0 + 0.06, x1 - 0.06, 0.46, 0.50, z0 + 0.06, z1 - 0.06, MAD_MD);
        // espinha central + tampos laterais de madeira a fechar os topos das prateleiras
        b(x0 + 0.16, x1 - 0.16, 0.50, 1.56, zm - 0.05, zm + 0.05, MAD_ES);
        b(x0 + 0.16, x0 + 0.22, 0.50, 1.56, zm - 1.25, zm + 1.25, MAD_MD);
        b(x1 - 0.22, x1 - 0.16, 0.50, 1.56, zm - 1.25, zm + 1.25, MAD_MD);
        decal((x0 + x1) / 2, 1.03, zm - 0.065, x1 - x0 - 0.46, 1.02, Math.PI, tex.molhosSecos);
        decal((x0 + x1) / 2, 1.03, zm + 0.065, x1 - x0 - 0.46, 1.02, 0, tex.molhosSecos);
        // 3 prateleiras abertas em degrau com frascos e garrafas de molhos 3D totalmente visíveis!
        const palM = [VERM, AMAR, rgb(0x3c5824), rgb(0xd87822), rgb(0x6e3a1c), rgb(0xf0e4b0)];
        [[0.56, 1.25], [0.90, 0.98], [1.24, 0.72]].forEach(([yy, halfD], tier) => {
          b(x0 + 0.16, x1 - 0.16, yy, yy + 0.032, zm - halfD, zm + halfD, MAD_CL);
          b(x0 + 0.16, x1 - 0.16, yy - 0.012, yy + 0.025, zm - halfD - 0.01, zm - halfD, AMAR);
          b(x0 + 0.16, x1 - 0.16, yy - 0.012, yy + 0.025, zm + halfD, zm + halfD + 0.01, AMAR);
          for (let x = x0 + 0.36; x < x1 - 0.32; x += 0.36) {
            const col = palM[Math.floor(hash(x, tier * 7) * palM.length)];
            for (const side of [-1, 1]) {
              const zp = zm + side * (halfD - 0.16);
              if (tier === 2) torno(x, yy + 0.032, zp, [[0.068, 0], [0.072, 0.14], [0.056, 0.17], [0, 0.18]], col, 8);
              else garrafa3D(x, yy + 0.032, zp, 0.042, 0.24, col, BCO);
            }
          }
        });
        travaBox(x0, z0, x1, z1, 1.56);
      }
      // Fila 3 do Mercado: Batatas/Cebolas + Ilha refrigerada aberta de Queijos & Take-Away com cuba funda 3D
      ilhaFruta(5.6, 11.0, -33.6, -30.8, [rgb(0xc8a466), rgb(0xb87638), rgb(0xa83848)], tex.frutaBatata, 'BATATA & CEBOLA', '0,99 €/kg');
      {
        const x0 = 14.2, x1 = 21.2, z0 = -33.6, z1 = -31.0, zm = (z0 + z1) / 2;
        // cuba refrigerada funda (paredes exteriores 0..0.88, fundo inox a y = 0.60!)
        b(x0, x1, 0, 0.60, z0, z1, CINZA_ES);
        b(x0, x1, 0.60, 0.88, z0, z0 + 0.10, CINZA_ES);
        b(x0, x1, 0.60, 0.88, z1 - 0.10, z1, CINZA_ES);
        b(x0, x0 + 0.10, 0.60, 0.88, z0, z1, CINZA_ES);
        b(x1 - 0.10, x1, 0.60, 0.88, z0, z1, CINZA_ES);
        b(x0 + 0.10, x1 - 0.10, 0.60, 0.64, z0 + 0.10, z1 - 0.10, rgb(0xe4ecf0));
        b(x0 + 0.10, x1 - 0.10, 0.64, 0.86, zm - 0.04, zm + 0.04, INOX);
        // divisórias metálicas + queijos redondos, tabuleiros de frango/take-away e saladas 3D dentro da cuba!
        for (let i = 0; i < 8; i++) {
          const cx = lerp(x0 + 0.48, x1 - 0.48, i / 7);
          if (i > 0) b(cx - 0.44, cx - 0.42, 0.64, 0.85, z0 + 0.11, z1 - 0.11, INOX);
          // lado -z: queijos redondos empilhados (flamengo, bola, fresco)
          for (let s = 0; s < 2; s++) {
            torno(cx, 0.64 + s * 0.10, z0 + 0.64, [[0.18, 0], [0.18, 0.095], [0, 0.10]], i % 3 === 0 ? rgb(0xe8be46) : i % 3 === 1 ? rgb(0xd4462c) : BCO, 10);
          }
          // lado +z: tabuleiros take-away de alumínio/preto com salgados, frango assado e saladas
          for (const oz of [-0.40, -0.82]) {
            b(cx - 0.24, cx + 0.24, 0.64, 0.72, z1 + oz - 0.16, z1 + oz + 0.16, i % 2 ? INOX : PRETO);
            torno(cx, 0.72, z1 + oz, [[0.14, 0], [0.16, 0.06], [0.09, 0.10], [0, 0.11]], i % 3 === 0 ? rgb(0xc46e28) : i % 3 === 1 ? rgb(0x529c3c) : rgb(0xd8963a), 8);
          }
        }
        // resguardo baixo de vidro transparente à volta da ilha
        for (const [gx, gz, gw, ry] of [[(x0 + x1) / 2, z1 - 0.05, x1 - x0, 0], [(x0 + x1) / 2, z0 + 0.05, x1 - x0, Math.PI]]) {
          const mV = new THREE.Mesh(new THREE.PlaneGeometry(gw, 0.16), w.mVidro);
          mV.position.set(gx, 0.96, gz); mV.rotation.y = ry; mV.renderOrder = 7;
          mV.boundingSphere = bola; mV.frustumCulled = false; mV.userData.far = 220;
          w.cull.push(mV); raiz.add(mV);
        }
        travaBox(x0, z0, x1, z1, 1.05);
      }

      // 7d. Peixaria com cama de gelo ilustrada + peixes 3D fusiformes + ervas + caixotes de sardinhas (Foto 5!)
      {
        const x0 = 1.8, x1 = 13.8, zF = -37.2, zB = -39.0;
        decal(7.8, 1.6, ZF + 0.04, 12.6, 3.0, 0, tex.azVerde);
        b(2.2, 13.4, 0, 0.92, ZF + 0.1, ZF + 0.95, INOX);
        b(x0, x1, 0, 0.92, zB, zF, CINZA_ES);
        decal((x0 + x1) / 2, 0.44, zF + 0.02, x1 - x0 - 0.2, 0.72, 0, tex.azPBPeixe);
        b(x0 + 0.08, x1 - 0.08, 0.92, 1.12, zB + 0.08, zF - 0.06, GELO);
        decal((x0 + x1) / 2, 1.126, (zB + zF) / 2, x1 - x0 - 0.22, zF - zB - 0.20, 0, tex.peixariaGelo, 0, -Math.PI / 2);
        // peixes e mariscos 3D esculpidos sobre o gelo + vasos de coentros/manjericão
        const peixeC = [rgb(0x8a9aa6), rgb(0xe87b64), rgb(0x6e7b84), rgb(0xf08c68)];
        for (let i = 0; i < 14; i++) {
          const px = lerp(x0 + 0.55, x1 - 0.55, i / 13);
          torno(px, 1.12, zF - 0.46, [[0.03, 0], [0.11, 0.05], [0.09, 0.08], [0, 0.10]], peixeC[i % peixeC.length], 7);
          if (i % 4 === 1) {
            torno(px, 1.12, zF - 0.18, [[0.06, 0], [0.075, 0.14]], rgb(0x6e4a32), 8);
            torno(px, 1.24, zF - 0.18, [[0.07, 0], [0.11, 0.08], [0.04, 0.16], [0, 0.17]], VERDE_L, 7);
          }
        }
        // 3 caixotes laranja com gelo, sardinhas ilustradas e garrafas de vinho branco (Foto 5!)
        for (let k = 0; k < 3; k++) {
          const cx = 3.2 + k * 1.12;
          b(cx - 0.48, cx + 0.48, 0, 0.56, zF + 0.08, zF + 0.88, LARANJA);
          b(cx - 0.42, cx + 0.42, 0.54, 0.60, zF + 0.14, zF + 0.82, GELO);
          if (k < 2) {
            decal(cx, 0.605, zF + 0.48, 0.82, 0.66, 0, tex.sardinhasGelo, 0, -Math.PI / 2);
          } else {
            for (let s = 0; s < 5; s++) garrafa3D(cx - 0.30 + s * 0.15, 0.60, zF + 0.48, 0.036, 0.28, rgb(0xe8dc7a), AMAR);
          }
        }
        decal(4.8, 2.30, zF + 0.05, 0.55, 0.75, 0, tex.promoPeixe('50%', '€ 1,99', 'SARDINHA'));
        decal(8.0, 2.30, zF + 0.05, 0.55, 0.75, 0, tex.promoPeixe('40%', '€ 6,49', 'LULA'));
        decal(11.2, 2.30, zF + 0.05, 0.55, 0.75, 0, tex.promoPeixe('31%', '€ 5,49', 'DOURADA'));
        travaBox(x0, zB, x1, zF + 0.90, 1.35);
      }

      // 7e. Talho & Charcutaria: vitrine envidraçada transparente (sem barra branca!) + fundo ornamentado com carnes!
      {
        const x0 = 15.2, x1 = 27.8, zF = -37.2, zB = -39.0;
        // Parede traseira ornamentada com câmaras frigoríficas de carnes, ardósia de preços e iluminação LED
        decal((x0 + x1) / 2, 1.94, ZF + 0.05, x1 - x0 - 0.2, 2.08, 0, tex.talhoFundo);
        lbox(x0 + 0.4, x1 - 0.4, 2.94, 3.00, ZF + 0.10, ZF + 0.35, [1.0, 0.94, 0.88]);
        // Bancada traseira inox com cepo de talho em madeira, fiambreira e balança
        b(x0 + 0.3, x1 - 0.3, 0, 0.92, ZF + 0.10, ZF + 0.95, INOX);
        b(17.8, 19.0, 0.92, 1.06, ZF + 0.20, ZF + 0.86, MAD_CL); // cepo de madeira
        b(24.3, 25.1, 0.92, 1.18, ZF + 0.24, ZF + 0.80, CINZA_CL); // fiambreira
        torno(24.7, 1.06, ZF + 0.52, [[0.14, 0], [0.14, 0.04], [0, 0.05]], INOX, 10);
        // Varão inox contínuo atrás do balcão com carnes, costeletões, chouriços e presuntos 3D pendurados!
        b(x0 + 0.5, x1 - 0.5, 2.44, 2.49, ZF + 0.78, ZF + 0.86, INOX);
        for (const px of [16.2, 17.3, 18.4, 19.6, 20.8]) {
          // peças de vaca e lombo penduradas no gancho inox
          b(px - 0.012, px + 0.012, 2.24, 2.46, ZF + 0.81, ZF + 0.83, INOX);
          torno(px, 1.56, ZF + 0.82, [[0.04, 0], [0.16, 0.18], [0.19, 0.46], [0.10, 0.68], [0.03, 0.72]], Math.round(px) % 2 ? rgb(0xa22424) : rgb(0xb83830), 8);
        }
        for (const px of [21.7, 22.3, 22.9]) {
          // enchidos / chouriços em fieira
          b(px - 0.01, px + 0.01, 2.26, 2.46, ZF + 0.81, ZF + 0.83, INOX);
          for (let k = 0; k < 3; k++) {
            torno(px, 1.72 + k * 0.18, ZF + 0.82, [[0.04, 0], [0.058, 0.07], [0.04, 0.15]], rgb(0x7c2018), 7);
          }
        }
        for (let i = 0; i < 5; i++) {
          // presuntos curados à direita
          const px = 23.6 + i * 0.82;
          b(px - 0.012, px + 0.012, 2.28, 2.46, ZF + 0.81, ZF + 0.83, INOX);
          torno(px, 1.64, ZF + 0.82, [[0.03, 0], [0.13, 0.22], [0.15, 0.48], [0.05, 0.68]], rgb(0x6e3624), 8);
        }

        // Balcão base bordô + tabuleiro branco de exposição com cortes ilustrados e carnes/queijos 3D
        b(x0, x1, 0, 0.94, zB, zF, rgb(0x4a2424));
        b(x0, x1, 0.94, 1.00, zB, zF + 0.04, CINZA_ES);
        b(x0 + 0.06, x1 - 0.06, 1.00, 1.05, zB + 0.08, zF - 0.08, BCO);
        decal((x0 + x1) / 2, 1.056, (zB + zF) / 2, x1 - x0 - 0.20, zF - zB - 0.22, 0, tex.talhoVitrina, 0, -Math.PI / 2);
        // Cortes de carne 3D em tabuleiros pretos (esquerda/centro) e queijos redondos (direita) dentro da vitrine
        for (let i = 0; i < 7; i++) {
          const cx = 15.9 + i * 0.92;
          b(cx - 0.34, cx + 0.34, 1.05, 1.09, zF - 0.86, zF - 0.22, PRETO);
          const mc = [rgb(0xb22826), rgb(0xcc4438), rgb(0xd87a52), rgb(0x98201e)][i % 4];
          for (const oz of [-0.66, -0.40]) {
            torno(cx - 0.14, 1.09, zF + oz, [[0.11, 0], [0.13, 0.04], [0.07, 0.07], [0, 0.08]], mc, 7);
            torno(cx + 0.14, 1.09, zF + oz, [[0.11, 0], [0.13, 0.04], [0.07, 0.07], [0, 0.08]], mc, 7);
          }
        }
        for (let i = 0; i < 6; i++) {
          torno(22.6 + i * 0.85, 1.05, zF - 0.55, [[0.18, 0], [0.18, 0.12], [0, 0.12]], i % 2 ? rgb(0xe8be46) : rgb(0xd4763c), 10);
        }

        // VITRINE TRANSPARENTE DE VIDRO (frente, tampo superior de vidro e laterais — sem barra branca opaca!)
        const addVidro = (px, py, pz, Wv, Hv, rotY = 0, rotX = 0) => {
          const mV = new THREE.Mesh(new THREE.PlaneGeometry(Wv, Hv), w.mVidro);
          mV.position.set(px, py, pz); mV.rotation.y = rotY;
          if (rotX) mV.rotation.x = rotX;
          mV.renderOrder = 7; mV.boundingSphere = bola; mV.frustumCulled = false; mV.userData.far = 220;
          w.cull.push(mV); raiz.add(mV);
        };
        addVidro((x0 + x1) / 2, 1.31, zF + 0.015, x1 - x0, 0.62, 0, 0);                        // vidro frontal
        addVidro((x0 + x1) / 2, 1.62, zF - 0.45, x1 - x0, 0.94, 0, -Math.PI / 2);               // tampo superior de vidro transparente
        addVidro(x0 + 0.01, 1.31, zF - 0.45, 0.94, 0.62, -Math.PI / 2, 0);                      // lateral esquerda de vidro
        addVidro(x1 - 0.01, 1.31, zF - 0.45, 0.94, 0.62, Math.PI / 2, 0);                       // lateral direita de vidro
        // perfis finíssimos escuros (2,5 cm) a segurar os vidros da vitrine
        for (let mx = x0; mx <= x1 + 0.05; mx += (x1 - x0) / 4) {
          b(mx - 0.014, mx + 0.014, 1.00, 1.63, zF - 0.01, zF + 0.02, CINZA_ES);
          b(mx - 0.014, mx + 0.014, 1.605, 1.63, zF - 0.92, zF + 0.02, CINZA_ES);
        }
        b(x0, x1, 1.608, 1.632, zF - 0.01, zF + 0.02, CINZA_ES);
        b(x0, x1, 1.608, 1.632, zF - 0.93, zF - 0.90, CINZA_ES);
        travaBox(x0, zB, x1, zF, 1.62);
      }
    }

    // ---------- 8. LATICÍNIOS, CONGELADOS, FRALDAS, BAZARÃO, MERCEARIA, BEBIDAS & BELEZA
    {
      decal(34.2, 3.85, ZF + 0.08, 4.6, 1.05, 0, tex.placaSeccao('Laticínios', '#df681a'));
      decal(44.8, 3.85, ZF + 0.08, 4.4, 1.05, 0, tex.placaSeccao('Fraldas', '#df681a'));
      decal(44.4, 3.72, -35.2, 4.6, 1.05, 0, tex.placaSeccao('Bazarão', '#df681a'));
      decal(42.2, 3.35, -36.8, 1.35, 1.35, 0, tex.promoFrigideiras);
      decal(X1 - 0.06, 3.85, -24.5, 4.4, 1.05, -Math.PI / 2, tex.placaSeccao('Beleza', '#df681a'));

      // 8a. LATICÍNIOS — Mural frigorífico com painel detalhado + pacotes de leite com tampa, iogurtes, garrafas e queijos 3D
      {
        const x0 = 28.6, x1 = 40.0, zF = ZF + 1.22;
        b(x0, x1, 0, 0.28, ZF + 0.04, zF, CINZA_ES);
        b(x0, x1, 0.28, 2.42, ZF + 0.04, ZF + 0.36, rgb(0xd8e8f0));
        b(x0, x1, 2.42, 2.62, ZF + 0.04, zF + 0.06, BCO);
        lbox(x0 + 0.2, x1 - 0.2, 2.36, 2.42, zF - 0.16, zF, [0.92, 0.98, 1.0]);
        decal((x0 + x1) / 2, 1.34, ZF + 0.375, x1 - x0 - 0.12, 2.08, 0, tex.shLaticinios);
        const latPal = [rgb(0x1e6ec0), rgb(0xd42024), rgb(0x268c44), rgb(0xe8a828), rgb(0xe45a82)];
        for (let tier = 0; tier < 5; tier++) {
          const yy = 0.28 + tier * 0.41;
          b(x0 + 0.06, x1 - 0.06, yy, yy + 0.03, ZF + 0.44, zF - 0.04, BCO);
          b(x0 + 0.06, x1 - 0.06, yy - 0.015, yy + 0.025, zF - 0.04, zF - 0.02, AMAR);
          for (let x = x0 + 0.36; x < x1 - 0.30; x += 0.46) {
            const col = latPal[Math.floor(hash(x, tier) * latPal.length)];
            if (tier === 2) garrafa3D(x, yy + 0.03, zF - 0.20, 0.042, 0.24, col, BCO);
            else if (tier === 1) torno(x, yy + 0.03, zF - 0.20, [[0.10, 0], [0.10, 0.09], [0, 0.09]], rgb(0xebd058), 9);
            else if (tier === 3) {
              // copos de iogurte 3D agrupados
              for (const ox of [-0.06, 0.06]) torno(x + ox, yy + 0.03, zF - 0.20, [[0.036, 0], [0.046, 0.09], [0, 0.092]], BCO, 7);
            } else {
              // garrafas de leite 1L com tampa colorida
              garrafa3D(x, yy + 0.03, zF - 0.20, 0.046, 0.24, BCO, col);
            }
          }
        }
        for (let mx = x0; mx <= x1 + 0.05; mx += (x1 - x0) / 4) b(mx - 0.04, mx + 0.04, 0, 2.62, ZF + 0.04, zF + 0.02, CINZA_ES);
        travaBox(x0, ZF + 0.04, x1, zF + 0.04, 2.60);
      }

      // 8b. CONGELADOS — 2 Arcas Congeladoras com CUBA FUNDA REAL (52 cm), divisórias metálicas, embalagens 3D dentro e portas de vidro deslizantes!
      {
        const arcaCong = (x0, x1, z0, z1, arcaIdx) => {
          const zm = (z0 + z1) / 2;
          // Base inferior + 4 paredes exteriores escuras + revestimento interior branco gelado (cuba aberta de y=0.38 a 0.88!)
          b(x0, x1, 0, 0.36, z0, z1, CINZA_ES);
          b(x0, x1, 0.36, 0.88, z0, z0 + 0.11, CINZA_ES);
          b(x0, x1, 0.36, 0.88, z1 - 0.11, z1, CINZA_ES);
          b(x0, x0 + 0.11, 0.36, 0.88, z0, z1, CINZA_ES);
          b(x1 - 0.11, x1, 0.36, 0.88, z0, z1, CINZA_ES);
          // Interior branco gelado (fundo + paredes internas + divisória longitudinal central)
          b(x0 + 0.11, x1 - 0.11, 0.36, 0.40, z0 + 0.11, z1 - 0.11, GELO);
          b(x0 + 0.11, x1 - 0.11, 0.40, 0.86, z0 + 0.11, z0 + 0.14, rgb(0xdfeef6));
          b(x0 + 0.11, x1 - 0.11, 0.40, 0.86, z1 - 0.14, z1 - 0.11, rgb(0xdfeef6));
          b(x0 + 0.11, x1 - 0.11, 0.40, 0.86, zm - 0.04, zm + 0.04, rgb(0xd4e6f0));
          // Friso de etiquetas de preço e temperatura (-18°C) nos dois bordos exteriores
          decal((x0 + x1) / 2, 0.80, z1 + 0.012, x1 - x0 - 0.16, 0.11, 0, tex.etqArca);
          decal((x0 + x1) / 2, 0.80, z0 - 0.012, x1 - x0 - 0.16, 0.11, Math.PI, tex.etqArca);

          // 6 compartimentos de cada lado (12 por arca!) com grelhas divisórias e artigos 3D reais empilhados lá dentro!
          const nDiv = 6, cw = (x1 - x0 - 0.24) / nDiv;
          for (let side = 0; side < 2; side++) {
            const zc = side === 0 ? (z0 + 0.14 + zm - 0.04) / 2 : (zm + 0.04 + z1 - 0.14) / 2;
            for (let i = 0; i < nDiv; i++) {
              const xa = x0 + 0.12 + i * cw, xb = xa + cw, xc = (xa + xb) / 2;
              if (i > 0) b(xa - 0.01, xa + 0.01, 0.40, 0.84, zc - 0.44, zc + 0.44, INOX);
              const kind = (i + side * 3 + arcaIdx * 2) % 6;
              if (kind === 0) {
                // CROQUETES & RISSÓIS: caixas empilhadas + sacos com croquetes e rissóis 3D dourados visíveis!
                for (let k = 0; k < 3; k++) {
                  const yy = 0.40 + k * 0.11;
                  b(xc - 0.30, xc + 0.30, yy, yy + 0.095, zc - 0.36, zc + 0.02, rgb(0xd4782a), (k - 1) * 0.08);
                  b(xc - 0.28, xc + 0.28, yy, yy + 0.09, zc + 0.06, zc + 0.38, rgb(0xc85c1e), (1 - k) * 0.06);
                }
                decal(xc, 0.725, zc - 0.17, 0.56, 0.36, 0, tex.pkgCroquetes, 0, -Math.PI / 2);
                // croquetes e rissóis 3D dourados em tabuleiro transparente aberto ao lado
                b(xc - 0.26, xc + 0.26, 0.70, 0.73, zc + 0.08, zc + 0.36, rgb(0xf4eee0));
                for (const ox of [-0.15, 0, 0.15]) for (const oz of [0.15, 0.28]) {
                  torno(xc + ox, 0.73, zc + oz, [[0.045, 0], [0.055, 0.03], [0.035, 0.065], [0, 0.07]], rgb(0xc87a24), 7);
                }
              } else if (kind === 1) {
                // PIZZAS CONGELADAS: 2 pilhas de 5 caixas quadradas planas de pizza com tampa ilustrada realista!
                for (const oz of [-0.20, 0.20]) {
                  for (let k = 0; k < 5; k++) {
                    const yy = 0.40 + k * 0.065;
                    b(xc - 0.24, xc + 0.24, yy, yy + 0.055, zc + oz - 0.17, zc + oz + 0.17, k % 2 ? rgb(0xc4201a) : rgb(0xdc3224), (hash(i, k) - 0.5) * 0.12);
                  }
                  decal(xc, 0.724, zc + oz, 0.44, 0.32, 0, tex.pkgPizza, 0, -Math.PI / 2);
                }
              } else if (kind === 2) {
                // GELADOS: potes cilíndricos de gelado + caixas familiares empilhadas
                for (let k = 0; k < 2; k++) {
                  const yy = 0.40 + k * 0.16;
                  for (const ox of [-0.17, 0.17]) for (const oz of [-0.20, 0.20]) {
                    const gCol = [rgb(0xf094b4), rgb(0x6e3e26), rgb(0xf4e4a8), rgb(0x68b86a)][Math.floor(hash(ox + i, oz + k) * 4)];
                    torno(xc + ox, yy, zc + oz, [[0.095, 0], [0.115, 0.135], [0.12, 0.15], [0, 0.15]], gCol, 9);
                  }
                }
                b(xc - 0.26, xc + 0.26, 0.68, 0.76, zc - 0.34, zc - 0.04, rgb(0x5e2c84));
                decal(xc, 0.768, zc - 0.19, 0.48, 0.28, 0, tex.pkgGelados, 0, -Math.PI / 2);
              } else if (kind === 3) {
                // PESCADA & BACALHAU: caixas azuis de filetes + medalhões brancos em tabuleiros
                for (let k = 0; k < 3; k++) {
                  const yy = 0.40 + k * 0.105;
                  b(xc - 0.30, xc + 0.30, yy, yy + 0.09, zc - 0.36, zc + 0.36, k % 2 ? rgb(0x1c66a8) : rgb(0x287bc4), (k - 1) * 0.05);
                }
                decal(xc, 0.715, zc - 0.16, 0.54, 0.32, 0, tex.pkgPescada, 0, -Math.PI / 2);
                decal(xc, 0.715, zc + 0.18, 0.54, 0.32, 0, tex.pkgPescada, 0, -Math.PI / 2);
              } else if (kind === 4) {
                // ERVILHAS & LEGUMES CONGELADOS: sacos almofadados verdes empilhados com volume 3D
                for (let k = 0; k < 3; k++) {
                  const yy = 0.40 + k * 0.10;
                  for (const oz of [-0.20, 0.20]) {
                    b(xc - 0.28, xc + 0.28, yy, yy + 0.085, zc + oz - 0.15, zc + oz + 0.15, rgb(0x228442), (k - 1) * 0.09);
                  }
                }
                for (const ox of [-0.14, 0.14]) {
                  torno(xc + ox, 0.68, zc + 0.20, [[0.10, 0], [0.12, 0.04], [0.06, 0.08], [0, 0.085]], rgb(0x369a48), 7);
                }
                decal(xc, 0.695, zc - 0.20, 0.52, 0.28, 0, tex.pkgErvilhas, 0, -Math.PI / 2);
              } else {
                // CAMARÃO & MARISCO: sacos e tabuleiros azul-marinho com camarão coral-laranja 3D
                for (let k = 0; k < 3; k++) {
                  const yy = 0.40 + k * 0.10;
                  b(xc - 0.29, xc + 0.29, yy, yy + 0.085, zc - 0.36, zc + 0.36, rgb(0x165282), (1 - k) * 0.05);
                }
                decal(xc, 0.705, zc - 0.16, 0.52, 0.32, 0, tex.pkgCamarao, 0, -Math.PI / 2);
                for (const ox of [-0.14, 0.02, 0.16]) torno(xc + ox, 0.69, zc + 0.20, [[0.06, 0], [0.08, 0.04], [0.04, 0.075], [0, 0.08]], rgb(0xee6e44), 7);
              }
            }
          }

          // Calhas de inox + PORTAS DE VIDRO DESLIZANTES TRANSPARENTES (deixa ver o interior 3D fundo!)
          b(x0, x1, 0.88, 0.92, z0 - 0.01, z0 + 0.06, INOX);
          b(x0, x1, 0.88, 0.92, z1 - 0.06, z1 + 0.01, INOX);
          b(x0, x1, 0.88, 0.92, zm - 0.04, zm + 0.04, INOX);
          b(x0 - 0.01, x0 + 0.06, 0.88, 0.92, z0, z1, INOX);
          b(x1 - 0.06, x1 + 0.01, 0.88, 0.92, z0, z1, INOX);
          // 4 vidros transparentes deslizantes por lado (ligeiramente desfasados em altura + pegas metálicas)
          const paneW = (x1 - x0 - 0.12) / 4;
          for (const zPane of [(z0 + 0.05 + zm - 0.03) / 2, (zm + 0.03 + z1 - 0.05) / 2]) {
            const paneD = (z1 - z0) / 2 - 0.08;
            for (let p = 0; p < 4; p++) {
              const px = x0 + 0.06 + (p + 0.5) * paneW, py = p % 2 ? 0.896 : 0.908;
              const mV = new THREE.Mesh(new THREE.PlaneGeometry(paneW + 0.02, paneD), w.mVidro);
              mV.position.set(px, py, zPane); mV.rotation.x = -Math.PI / 2; mV.renderOrder = 7;
              mV.boundingSphere = bola; mV.frustumCulled = false; mV.userData.far = 220;
              w.cull.push(mV); raiz.add(mV);
              // perfil metálico da pega lateral da porta deslizante
              b(px - paneW / 2 + 0.01, px - paneW / 2 + 0.035, py - 0.005, py + 0.015, zPane - paneD / 2 + 0.04, zPane + paneD / 2 - 0.04, INOX);
            }
          }
          travaBox(x0, z0, x1, z1, 0.94);
        };
        arcaCong(28.5, 33.3, -38.6, -36.2, 0);
        arcaCong(34.1, 38.9, -38.6, -36.2, 1);
      }

      // 8c. FRALDAS & BEBÉ — Estante traseira direita com packs impressos ("FRALDAS T3/T4/T5") e latas 3D (Foto 3!)
      {
        const x0 = 40.6, x1 = 49.0, zF = ZF + 1.12;
        b(x0, x1, 0, 0.18, ZF + 0.04, zF, BCO);
        b(x0, x1, 0.18, 2.38, ZF + 0.04, ZF + 0.24, rgb(0xe4e6ea));
        b(x0, x0 + 0.05, 0.18, 2.38, ZF + 0.04, zF, BCO);
        b(x1 - 0.05, x1, 0.18, 2.38, ZF + 0.04, zF, BCO);
        decal((x0 + x1) / 2, 1.28, ZF + 0.255, x1 - x0 - 0.12, 2.16, 0, tex.shFraldas);
        const fPacks = [[rgb(0x6a3298), tex.fraldaRoxa], [rgb(0x1f78c4), tex.fraldaAzul], [rgb(0x269668), tex.fraldaVerde]];
        for (let k = 0; k < 4; k++) {
          const yy = 0.20 + k * 0.52;
          b(x0, x1, yy, yy + 0.035, ZF + 0.24, zF, BCO);
          b(x0, x1, yy - 0.014, yy + 0.024, zF, zF + 0.01, AMAR);
          for (let x = x0 + 0.44; x < x1 - 0.38; x += 0.72) {
            if (k === 0) {
              // latas cilíndricas de leite infantil 3D
              torno(x, yy + 0.035, zF - 0.22, [[0.085, 0], [0.085, 0.24], [0, 0.25]], rgb(0xdce6ee), 9);
            } else {
              const [col, mat] = fPacks[Math.floor(hash(x, k) * 3)];
              b(x - 0.19, x + 0.19, yy + 0.035, yy + 0.42, zF - 0.36, zF - 0.08, col);
              decal(x, yy + 0.225, zF - 0.068, 0.37, 0.37, 0, mat);
            }
          }
        }
        travaBox(x0, ZF + 0.04, x1, zF, 2.38);
      }

      // 8d. BAZARÃO — Frigideiras 3D, tachos, pratos empilhados, toalhas dobradas e caixas ilustradas de eletrodomésticos
      {
        const ilhaBazar = (x0, x1, z0, z1, tipo) => {
          b(x0, x1, 0, 0.78, z0, z1, CINZA_ES);
          b(x0 - 0.04, x1 + 0.04, 0.78, 0.84, z0 - 0.04, z1 + 0.04, AMAR);
          decal((x0 + x1) / 2, 0.40, z1 + 0.02, Math.min(2.2, x1 - x0 - 0.1), 0.72, 0, tex.promoTudo);
          decal((x0 + x1) / 2, 0.40, z0 - 0.02, Math.min(2.2, x1 - x0 - 0.1), 0.72, Math.PI, tex.promoTudo);
          if (tipo === 'cozinha') {
            for (let x = x0 + 0.45; x < x1 - 0.35; x += 0.68) {
              for (let s = 0; s < 3; s++) {
                torno(x, 0.84 + s * 0.075, z0 + 0.58, [[0.18, 0], [0.22, 0.06], [0.20, 0.065]], PRETO, 10);
                b(x + 0.18, x + 0.44, 0.88 + s * 0.075, 0.91 + s * 0.075, z0 + 0.56, z0 + 0.60, VERM);
              }
              torno(x, 0.84, z1 - 0.58, [[0.16, 0], [0.16, 0.22], [0.17, 0.24], [0, 0.26]], INOX, 10);
              b(x - 0.04, x + 0.04, 1.09, 1.13, z1 - 0.62, z1 - 0.54, PRETO);
            }
          } else {
            // pratos cerâmicos empilhados 3D + caixas ilustradas de eletrodomésticos KASA
            for (let i = 0; i < 3; i++) {
              const x = lerp(x0 + 0.46, x1 - 0.46, i / 2);
              for (let k = 0; k < 5; k++) {
                torno(x, 0.84 + k * 0.04, z0 + 0.58, [[0.13, 0], [0.18, 0.032], [0, 0.035]], k % 2 ? BCO : rgb(0x4a7a98), 10);
              }
              b(x - 0.21, x + 0.21, 0.84, 1.26, z1 - 0.84, z1 - 0.28, BCO);
              decal(x, 1.05, z1 - 0.268, 0.41, 0.41, 0, tex.caixaEletro);
              decal(x, 1.05, z1 - 0.852, 0.41, 0.41, Math.PI, tex.caixaEletro);
            }
          }
          travaBox(x0 - 0.04, z0 - 0.04, x1 + 0.04, z1 + 0.04, 1.25);
        };
        // Ilhas bem afastadas da prateleira da parede (1,8 m de corredor livre até x = 48.32!)
        ilhaBazar(40.2, 42.9, -38.6, -36.4, 'cozinha');
        ilhaBazar(44.0, 46.5, -38.6, -36.4, 'lar');
        // Estante aberta de parede Bazarão (x = 48.32..49.22, z = -40.2..-35.0, fechada nas pontas!)
        b(48.32, 49.22, 0, 0.20, -40.2, -35.0, CINZA_ES);
        b(49.00, 49.22, 0.20, 2.25, -40.2, -35.0, CINZA_ES);
        b(48.30, 49.22, 0.20, 2.25, -40.2, -40.14, CINZA_ES);
        b(48.30, 49.22, 0.20, 2.25, -35.06, -35.0, CINZA_ES);
        decal(48.985, 1.22, -37.6, 5.0, 2.02, -Math.PI / 2, tex.shBazarao);
        for (let k = 0; k < 4; k++) {
          const yy = 0.24 + k * 0.50;
          b(48.30, 49.02, yy, yy + 0.032, -40.1, -35.1, CINZA_MD);
          b(48.29, 48.30, yy - 0.012, yy + 0.025, -40.0, -35.2, AMAR);
          for (let z = -39.7; z < -35.4; z += 0.78) {
            if (k === 1) torno(48.54, yy + 0.032, z, [[0.14, 0], [0.16, 0.06], [0, 0.07]], PRETO, 8);
            else if (k === 2) torno(48.54, yy + 0.032, z, [[0.12, 0], [0.12, 0.16], [0, 0.18]], INOX, 8);
            else {
              b(48.40, 48.68, yy + 0.032, yy + 0.34, z - 0.18, z + 0.18, BCO);
              decal(48.388, yy + 0.186, z, 0.35, 0.30, -Math.PI / 2, tex.caixaEletro);
            }
          }
        }
        travaBox(48.30, -40.2, 49.22, -35.0, 2.25);
      }

      // 8e. Gôndolas dos 5 corredores: núcleo sólido + tampos finais fechados + 2 filas de produtos 3D (ZERO interior oco!)
      const gondola = (cx, z0, z1, branca, shelfMat, tipo3D, paleta) => {
        const hw = 0.64, hG = 2.08, Lz = z1 - z0;
        const frameC = branca ? BCO : CINZA_ES;
        const backC = branca ? rgb(0xebebea) : rgb(0x3a3e44);
        b(cx - hw, cx + hw, 0, 0.16, z0, z1, frameC);
        // Núcleo central cheio (cx ± 0.22) + painéis laterais a fechar os 2 topos da gôndola (elimina túnel vazio!)
        b(cx - 0.22, cx + 0.22, 0.16, hG, z0 + 0.02, z1 - 0.02, backC);
        b(cx - hw, cx + hw, 0.16, hG, z0 - 0.02, z0 + 0.04, frameC);
        b(cx - hw, cx + hw, 0.16, hG, z1 - 0.04, z1 + 0.02, frameC);
        // Fundo ilustrado colado ao núcleo (1,4 cm de folga — sem qualquer espaço vazio atrás!)
        decal(cx - 0.234, 0.16 + (hG - 0.16) / 2, (z0 + z1) / 2, Lz - 0.08, hG - 0.16, -Math.PI / 2, shelfMat);
        decal(cx + 0.234, 0.16 + (hG - 0.16) / 2, (z0 + z1) / 2, Lz - 0.08, hG - 0.16, Math.PI / 2, shelfMat);

        for (let k = 0; k < 5; k++) {
          const yy = 0.18 + k * 0.37;
          b(cx - hw, cx + hw, yy, yy + 0.032, z0 + 0.02, z1 - 0.02, frameC);
          b(cx - hw - 0.006, cx - hw, yy - 0.012, yy + 0.024, z0 + 0.04, z1 - 0.04, AMAR);
          b(cx + hw, cx + hw + 0.006, yy - 0.012, yy + 0.024, z0 + 0.04, z1 - 0.04, AMAR);

          for (let z = z0 + 0.34; z < z1 - 0.28; z += 0.62) {
            for (const side of [-1, 1]) {
              const col = paleta[Math.floor(hash(cx * 3 + z + side * 7, k * 5) * paleta.length)];
              const col2 = paleta[Math.floor(hash(cx * 5 + z + side * 3, k * 7 + 1) * paleta.length)];
              // 2 filas em profundidade (frente + trás) para prateleira cheia vista de qualquer ângulo!
              for (const [depthOff, cItem] of [[hw - 0.12, col], [hw - 0.28, col2]]) {
                const xp = cx + side * depthOff;
                if (tipo3D === 'garrafas') {
                  garrafa3D(xp, yy + 0.032, z - 0.11, 0.042, 0.26, cItem, BCO);
                  garrafa3D(xp, yy + 0.032, z + 0.11, 0.042, 0.26, cItem, AMAR);
                } else if (tipo3D === 'beleza') {
                  if (k === 2 || k === 3) {
                    torno(xp, yy + 0.032, z, [[0.062, 0], [0.065, 0.12], [0.060, 0.14], [0, 0.14]], cItem, 8);
                  } else {
                    garrafa3D(xp, yy + 0.032, z - 0.10, 0.036, 0.22, cItem, BCO);
                    garrafa3D(xp, yy + 0.032, z + 0.10, 0.036, 0.22, cItem, PRETO);
                  }
                } else if (tipo3D === 'limpeza') {
                  if (k === 4) {
                    torno(xp, yy + 0.032, z - 0.10, [[0.068, 0], [0.068, 0.22], [0, 0.22]], BCO, 8);
                    torno(xp, yy + 0.032, z + 0.10, [[0.068, 0], [0.068, 0.22], [0, 0.22]], BCO, 8);
                  } else {
                    garrafa3D(xp, yy + 0.032, z, 0.062, 0.27, cItem, VERM);
                  }
                } else {
                  if (k === 2 || k === 4) garrafa3D(xp, yy + 0.032, z, 0.040, 0.26, k === 2 ? rgb(0x3a5624) : cItem, AMAR);
                  else torno(xp, yy + 0.032, z, [[0.060, 0], [0.060, 0.16], [0.054, 0.18], [0, 0.18]], cItem, 8);
                }
              }
            }
          }
        }
        // Topo promocional amarelo/vermelho "TUDO" com artigos 3D em cima (garrafas/frascos/latas — zero blocos!)
        b(cx - hw, cx + hw, 0, 0.92, z1, z1 + 0.72, AMAR);
        decal(cx, 0.46, z1 + 0.73, hw * 1.92, 0.88, 0, tex.promoTudo);
        for (const ox of [-0.42, -0.14, 0.14, 0.42]) {
          for (const oz of [0.22, 0.50]) {
            garrafa3D(cx + ox, 0.92, z1 + oz, 0.052, 0.28, paleta[Math.abs(Math.round(ox * 10)) % paleta.length], BCO);
          }
        }
        b(cx - 0.48, cx + 0.48, hG, hG + 0.42, z1 - 0.04, z1 + 0.02, VERM);
        decal(cx, hG + 0.21, z1 + 0.03, 0.90, 0.38, 0, tex.promoTudoTop);
        if (branca) {
          // sacos reutilizáveis "FOOD" pendurados no topo de Beleza (Foto 3!)
          for (const sy of [0.95, 1.38]) decal(cx - hw - 0.03, sy, z1 + 0.08, 0.30, 0.38, -Math.PI / 2, tex.sacoFood);
        }
        travaBox(cx - hw, z0, cx + hw, z1 + 0.72, hG);
      };

      gondola(25.4, -33.4, -18.8, false, tex.shMercearia, 'mercearia', [VERM, AMAR, rgb(0x2e64a8), rgb(0xd98026), BCO, rgb(0x528c3a)]);
      gondola(29.8, -33.4, -18.8, false, tex.shMercearia, 'mercearia', [rgb(0x2a6a38), AMAR, VERM, rgb(0xe4b84a), rgb(0x3a6e9e), BCO]);
      gondola(34.2, -33.4, -18.8, false, tex.shBebidas, 'garrafas', [rgb(0x1f8e42), rgb(0x2268b8), VERM, LARANJA, rgb(0x2b4a2a), rgb(0xc8e4f2)]);
      gondola(38.6, -33.4, -18.8, false, tex.shLimpeza, 'limpeza', [rgb(0x6c3898), rgb(0x2c7ac4), rgb(0x2ea062), BCO, AMAR, LARANJA]);
      gondola(43.4, -32.4, -18.4, true, tex.shBeleza, 'beleza', [rgb(0xc82228), rgb(0x9a7ad0), rgb(0x66b8b0), BCO, rgb(0xe8be46), rgb(0x522e7a)]);

      // Parede direita (NW): estante branca aberta comprida de Beleza (fechada nas pontas e fundo colado!)
      {
        const x0 = 48.32, x1 = 49.22;
        b(x0, x1, 0, 0.20, -33.8, -16.2, BCO);
        b(49.00, x1, 0.20, 2.25, -33.8, -16.2, BCO);
        b(x0 - 0.04, x1, 0.20, 2.25, -33.8, -33.74, BCO);
        b(x0 - 0.04, x1, 0.20, 2.25, -16.26, -16.2, BCO);
        decal(48.985, 1.22, -25.0, 17.4, 2.04, -Math.PI / 2, tex.shBelezaWall);
        const palWall = [rgb(0xcc242a), rgb(0x9476c8), rgb(0x64bab2), rgb(0xf0c858), BCO, rgb(0x6c3694)];
        for (let k = 0; k < 5; k++) {
          const yy = 0.22 + k * 0.39;
          b(x0 - 0.04, 49.02, yy, yy + 0.032, -33.7, -16.3, BCO);
          b(x0 - 0.046, x0 - 0.04, yy - 0.01, yy + 0.025, -33.6, -16.4, AMAR);
          for (let z = -33.2; z < -16.6; z += 0.68) {
            const col = palWall[Math.floor(hash(z * 2, k * 3) * palWall.length)];
            if (k === 1 || k === 2) torno(48.50, yy + 0.032, z, [[0.06, 0], [0.064, 0.12], [0, 0.13]], col, 8);
            else garrafa3D(48.50, yy + 0.032, z, 0.038, 0.22, col, BCO);
          }
        }
        travaBox(x0 - 0.04, -33.8, x1, -16.2, 2.25);
      }
    }

    // ---------- 9. ILUMINAÇÃO INTERIOR UNIFORME E AGRADÁVEL
    for (let i = 0; i < g.nv; i++) {
      const x = g.p.a[i * 3], y = g.p.a[i * 3 + 1], z = g.p.a[i * 3 + 2];
      const nx = g.nr.a[i * 4] / 127, ny = g.nr.a[i * 4 + 1] / 127, nz = g.nr.a[i * 4 + 2] / 127;
      const up = 0.68 + 0.32 * Math.max(0, ny) + 0.14 * Math.abs(nx) + 0.10 * Math.abs(nz);
      const ao = 0.86 + 0.14 * clamp(y / 1.4, 0, 1);
      const quente = (x < 16 && z > -13) || (x < 24 && z < -12.4 && z > -35) ? 1 : 0;
      const wells = x > 25 && x < 38 && z > -9.0 ? 1 : 0;
      const rM = (quente ? 1.03 : wells ? 0.98 : 1.00) * up * ao;
      const gM = (quente ? 0.99 : wells ? 1.01 : 1.00) * up * ao;
      const bM = (quente ? 0.92 : wells ? 1.04 : 0.99) * up * ao;
      g.c.a[i * 4] = Math.min(255, g.c.a[i * 4] * rM);
      g.c.a[i * 4 + 1] = Math.min(255, g.c.a[i * 4 + 1] * gM);
      g.c.a[i * 4 + 2] = Math.min(255, g.c.a[i * 4 + 2] * bM);
    }

    const junta = (ge, m, far = 210) => {
      if (ge.empty) return;
      const k = new THREE.Mesh(ge.build(), m);
      k.boundingSphere = bola; k.frustumCulled = false; k.userData.far = far;
      w.cull.push(k); raiz.add(k); return k;
    };
    this.mSala = new THREE.MeshBasicMaterial({ map: w.A.tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
    junta(g, this.mSala, 220);
    junta(lamp, new THREE.MeshBasicMaterial({ vertexColors: true }), 220);

    // ---------- 10. PORTAS DE CORRER AUTOMÁTICAS (ENTRADA PRINCIPAL DUPLA + PORTA TELESCÓPICA SE DO BAR PARA A DIREITA)
    const fazPortaCorrer = (x0, x1, zPos, modo = 'dupla') => {
      const m = (x0 + x1) / 2, wFolha = (x1 - x0) / 2;
      const folhas = [-1, 1].map((s, idx) => {
        const grp = new THREE.Group();
        const q = new Geo({ uv: 2 });
        const fr = (a, c2, p, q2, col = CINZA_ES) => q.box((a + c2) / 2, p, 0, Math.abs(c2 - a), q2 - p, 0.045, col, pb, 0, 1, 1, true);
        fr(0, s * wFolha, 0.02, 0.14);
        fr(0, s * wFolha, ALT_PORTA - 0.08, ALT_PORTA);
        fr(0, s * 0.06, 0.02, ALT_PORTA);
        fr(s * (wFolha - 0.06), s * wFolha, 0.02, ALT_PORTA);
        fr(s * 0.06, s * (wFolha - 0.06), 1.08, 1.13, BCO);
        const vg = new THREE.PlaneGeometry(wFolha - 0.12, ALT_PORTA - 0.22);
        vg.translate(s * wFolha / 2, (0.14 + ALT_PORTA - 0.08) / 2, 0);
        const mV = new THREE.Mesh(vg, w.mVidro); mV.renderOrder = 7;
        grp.add(new THREE.Mesh(q.build(), w.mat.dentro), mV);
        const zOff = modo === 'dir' && idx === 0 ? -0.05 : modo === 'esq' && idx === 1 ? -0.05 : 0;
        grp.position.set(m, 0, zPos + zOff);
        raiz.add(grp);
        return grp;
      });
      return { x0, x1, m, z: zPos, maxSlide: wFolha * 0.90, modo, open: 0, folhas, somToc: 0 };
    };
    this.portas = [
      fazPortaCorrer(PORTA_MAIN[0], PORTA_MAIN[1], Z_FRENTE - 0.055, 'dupla'),
      fazPortaCorrer(PORTA_DIR[0], PORTA_DIR[1], Z_FRENTE - 0.055, 'dupla'),
      fazPortaCorrer(PORTA_CAFE[0], PORTA_CAFE[1], Z_CAFE - 0.055, 'dir')
    ];
    this.folhas = this.portas.map(p => p.folhas);
    this.ruas = [];
  }

  // ---------- atualização por frame: portas automáticas de correr + cumprimentos
  passo(dt) {
    {
      const c = this.G.carta;
      if (c?.seg) {
        if (c.segK && !this.G.keys.has(c.segK)) c.seg = 0;
        else if ((c.segT -= dt) < 0) { c.segT = 0.07; this.poeN(c.n + c.seg); }
      }
    }
    const G = this.G, P = G.P, f = G.focus();
    const d = Math.hypot(f.x - this.cx, f.z - this.cz);
    const vis = d < 180;
    for (const p of this.portas) for (const fl of p.folhas) fl.visible = vis;
    const antes = this.nivel;
    this.nivel = G.dentro ? 0 : this.zona(P);
    this.trava = 99;

    // Pórticos anti-furto: tentar sair do Continente sem pagar remove todos os artigos do cesto!
    if (antes && !this.nivel) {
      this.fechaCarta();
      if (this.cesto.length) {
        const n = this.cesto.length;
        this.cesto = [];
        const [lx] = this.local(P);
        const npc = lx < X_ESPL[1] ? this.barista : lx > 36 ? this.apoioNpc : this.caixasNpc[0];
        G.snd.sfx('bad');
        G.hud.toast(`Alarme nos pórticos! Tentaste sair sem pagar — ${n} ${n === 1 ? 'artigo foi retirado' : 'artigos foram retirados'} na saída.`, 'bad');
        if (npc) G.bubble(pick([
          'Pii-pii! Eh lá, faltou passar na caixa! Artigos retidos.',
          'Alarme nos pórticos! Não pode levar artigos sem pagar.',
          'Desculpe, os artigos por pagar ficam aqui no supermercado!'
        ]), npc);
      }
      this.atualizaCestoHud();
    }
    if (d > 75) return;

    // Ignora peões sentados nas mesas da cafetaria/esplanada (pose 'bench') para não prenderem a porta aberta!
    const gente = [G.dentro || G.mont ? null : P, ...G.peds.filter(p => p.pose !== 'down' && p.pose !== 'bench' && Math.hypot(p.x - this.cx, p.z - this.cz) < 42), ...G.online.list]
      .filter(p => p && p.y < this.FL + 3.2)
      .map(p => this.local(p));

    for (const pr of this.portas) {
      const mX = pr.modo === 'dir' ? 0.35 : 0.65;
      const mZ = pr.modo === 'dir' ? 1.95 : 2.35;
      const xMin = pr.modo === 'dir' ? Math.max(X0 + 0.05, pr.x0 - mX) : pr.x0 - mX;
      const perto = gente.some(([gx, gz]) => gx > xMin && gx < pr.x1 + mX && Math.abs(gz - pr.z) < mZ);
      if (perto && !pr.somToc && pr.open < 0.15) { pr.somToc = 1; G.snd.sfx('door', 0.28); }
      if (!perto && pr.open < 0.05) pr.somToc = 0;
      pr.open = damp(pr.open, perto ? 1 : 0, perto ? 5.5 : 3.8, dt);
      if (pr.modo === 'dir') {
        // porta telescópica junto ao pilar SE: ambas as folhas deslizam para a direita (+x, atrás do vidro fixo!)
        pr.folhas[0].position.x = pr.m + pr.open * pr.maxSlide * 2.04;
        pr.folhas[1].position.x = pr.m + pr.open * pr.maxSlide;
      } else if (pr.modo === 'esq') {
        pr.folhas[0].position.x = pr.m - pr.open * pr.maxSlide;
        pr.folhas[1].position.x = pr.m - pr.open * pr.maxSlide * 1.92;
      } else {
        pr.folhas[0].position.x = pr.m - pr.open * pr.maxSlide;
        pr.folhas[1].position.x = pr.m + pr.open * pr.maxSlide;
      }
    }

    if (!antes && this.nivel && !(G.time - (this.olaT ?? -99) < 50) && !G.stars) {
      this.olaT = G.time;
      const [lx] = this.local(P);
      const promoSec = SECCOES[this.promoHoje()];
      if (lx < X_ESPL[1]) G.bubble(`${G.ola()}! Bem-vindo à cafetaria do Continente.`, this.barista);
      else G.bubble(`${G.ola()}! Bem-vindo ao Continente Bom Dia. Hoje há promo em ${promoSec.nome}!`, this.caixasNpc[0]);
    }

    // Tecla B: ver / gerir cesto em qualquer ponto do Continente (sem ter de voltar à pilha de cestos!)
    if (this.nivel && !G.busy && G.hit('KeyB')) {
      if (this.cesto.length) this.abreCesto();
      else G.hud.toast('O teu cesto está vazio. Aproxima-te de uma secção e carrega em E para apanhar artigos.');
    }
    this.atualizaCestoHud();
  }

  tecla(k) {
    if (k === 'KeyB' && !this.G.carta?.n) {
      if (this._emCesto) { this.fechaCarta(); return; }
      if (this.cesto.length) { this.abreCesto(); return; }
    }
    super.tecla(k);
  }

  abreCarta(t, s, L, f) {
    this.garanteEstilo();
    super.abreCarta(t, s, L, f);
    document.getElementById('cartal')?.classList.add('conti-menu');
  }

  fechaCarta() {
    this._emCesto = false;
    document.getElementById('cartal')?.classList.remove('conti-menu');
    super.fechaCarta();
  }

  limpa() {
    this.fechaCarta();
    this.cesto = [];
    this.atualizaCestoHud();
  }

  // ---------- estilos do painel do cesto e barras de altura 100% uniforme nos menus do Continente
  garanteEstilo() {
    if (document.getElementById('cont-cesto-css')) return;
    const st = document.createElement('style');
    st.id = 'cont-cesto-css';
    st.textContent =
      '#cont-cesto-hud{position:absolute;left:22px;bottom:262px;width:min(264px,42vw);max-height:36vh;overflow:auto;' +
      'background:#0b0d0fdb;border-left:3px solid #dc1e1a;border-radius:3px;padding:9px 12px;text-shadow:none;' +
      'pointer-events:auto;cursor:pointer;color:#ece7da;font-family:"Barlow Condensed","Arial Narrow",sans-serif}' +
      '#cont-cesto-hud .ch{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #ffffff22;padding-bottom:4px;margin-bottom:5px}' +
      '#cont-cesto-hud .ch b{font-size:19px;letter-spacing:.03em;text-transform:uppercase;color:#fff}' +
      '#cont-cesto-hud .ch span{font-size:20px;font-weight:700;color:#d9a441}' +
      '#cont-cesto-hud .cl{display:grid;gap:3px;font-size:16px;line-height:1.15}' +
      '#cont-cesto-hud .cr{display:flex;justify-content:space-between;gap:8px}' +
      '#cont-cesto-hud .cr i{font-style:normal;color:#ffffffb8;white-space:nowrap}' +
      '#cont-cesto-hud .cf{margin-top:6px;padding-top:4px;border-top:1px solid #ffffff1a;font-size:14px;color:#ffffff99}' +
      '.touch #cont-cesto-hud{top:238px;bottom:auto;width:min(220px,46vw)}' +
      '#cartal.conti-menu button,#cartal.conti-menu.densa button,#cartal.conti-menu button.ic,#cartal.conti-menu.densa button.ic{' +
      'grid-template-columns:20px 40px minmax(0,1fr) auto;grid-template-rows:1fr 1fr;column-gap:9px;row-gap:1px;' +
      'height:56px;min-height:56px;max-height:56px;padding:6px 14px;align-items:center;box-sizing:border-box}' +
      '#cartal.conti-menu button i{grid-column:1;grid-row:1/3;align-self:center}' +
      '#cartal.conti-menu button svg,#cartal.conti-menu.densa button svg{' +
      'width:34px;height:34px;grid-column:2;grid-row:1/3;justify-self:center;align-self:center;display:block}' +
      '#cartal.conti-menu button svg:not(.cor){fill:currentColor}' +
      '#cartal.conti-menu button svg .t{fill:none;stroke:#14171a;stroke-width:1.6}' +
      '#cartal.conti-menu button.on svg .t{stroke:#fff}' +
      '#cartal.conti-menu button span,#cartal.conti-menu.densa button span{' +
      'grid-column:3;grid-row:1;font-size:18.5px;font-weight:700;line-height:1.1;align-self:end;' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#cartal.conti-menu button small,#cartal.conti-menu.densa button small{' +
      'grid-column:3;grid-row:2;font-size:13.5px;line-height:1.1;opacity:.75;align-self:start;' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#cartal.conti-menu button b,#cartal.conti-menu.densa button b{' +
      'grid-column:4;grid-row:1/3;font-size:19px;white-space:nowrap;align-self:center}';
    document.head.append(st);
  }

  // ---------- painel lateral em tempo real com os artigos no cesto (visível sem sair do corredor!)
  criaCestoHud() {
    if (this._cestoEl) return this._cestoEl;
    this.garanteEstilo();
    const hud = document.getElementById('hud');
    if (!hud) return null;
    const el = document.createElement('div');
    el.id = 'cont-cesto-hud';
    el.hidden = true;
    el.title = 'Clica ou carrega em B para gerir o cesto';
    el.addEventListener('pointerdown', v => {
      v.preventDefault();
      v.stopPropagation();
      if (this.G.state === 'play' && this.nivel && this.cesto.length) {
        if (this._emCesto) this.fechaCarta();
        else this.abreCesto();
      }
    });
    hud.append(el);
    this._cestoEl = el;
    return el;
  }

  atualizaCestoHud() {
    const G = this.G;
    const vis = !!(this.nivel && this.cesto.length && G.state === 'play' && !G.morto && !G.maca);
    const key = vis
      ? `1|${this.cesto.map(it => `${it.n}:${it.p}`).join('|')}`
      : '0';
    if (this._cestoHudKey === key) return;
    this._cestoHudKey = key;
    const el = vis ? this.criaCestoHud() : this._cestoEl;
    if (!el) return;
    el.hidden = !vis;
    if (!vis) return;

    // Agrupa artigos repetidos para leitura limpa
    const grp = new Map();
    for (const it of this.cesto) {
      const k = `${it.n}|${it.p}`;
      const cur = grp.get(k);
      if (cur) cur.q++;
      else grp.set(k, { n: it.n, p: it.p, q: 1 });
    }
    el.textContent = '';
    const ch = document.createElement('div'); ch.className = 'ch';
    const tb = document.createElement('b'); tb.textContent = `Cesto (${this.cesto.length}/${MAX_CESTO})`;
    const ts = document.createElement('span'); ts.textContent = `${this.totalCesto()} €`;
    ch.append(tb, ts);
    const cl = document.createElement('div'); cl.className = 'cl';
    for (const it of grp.values()) {
      const row = document.createElement('div'); row.className = 'cr';
      const nm = document.createElement('span'); nm.textContent = `${it.q}× ${it.n}`;
      const pr = document.createElement('i'); pr.textContent = `${it.q * it.p} €`;
      row.append(nm, pr);
      cl.append(row);
    }
    const cf = document.createElement('div'); cf.className = 'cf';
    cf.textContent = 'B: ver/retirar · Paga na caixa antes de sair';
    el.append(ch, cl, cf);
  }

  // ---------- helpers de compras, promoções do dia e Cartão Continente
  promoHoje() {
    const idx = Math.floor((this.G.tempoJogo || 0) / 12) % PROMO_SECS.length;
    return PROMO_SECS[Math.max(0, idx)];
  }

  precoItem(secId, item) {
    return secId === this.promoHoje() ? Math.max(1, Math.round(item.p * 0.7)) : item.p;
  }

  totalCesto() {
    return this.cesto.reduce((acc, it) => acc + it.p, 0);
  }

  resumoCesto() {
    const n = this.cesto.length;
    return n ? `Cesto: ${n} ${n === 1 ? 'artigo' : 'artigos'} (${this.totalCesto()} €)` : '';
  }

  salvaCartao() {
    try { localStorage.setItem(CARTAO_KEY, JSON.stringify(this.cartao)); } catch { /* sem storage */ }
  }

  acumulaCartao(valorPago, avisa = false) {
    if (!this.cartao.ativo || valorPago <= 0) return 0;
    const ganho = Math.round(valorPago * 10) / 100;
    if (ganho <= 0) return 0;
    this.cartao.saldo = Math.round((this.cartao.saldo + ganho) * 100) / 100;
    this.salvaCartao();
    if (avisa) this.G.hud.toast(`Cartão Continente: +${fmtEuro(ganho)} em saldo (total ${fmtEuro(this.cartao.saldo)}).`, 'good');
    return ganho;
  }

  seccaoPerto(x, z) {
    // Bazarão (ilhas e estante de parede) explicitamente excluído das compras!
    if (x > 39.5 && z > -39.8 && z < -34.6) return null;
    let best = null, bestD = 1.28;
    for (const [id, x0, x1, z0, z1] of ZONAS_SECCAO) {
      const d = distBox(x, z, x0, x1, z0, z1);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }

  // ---------- easter egg exterior: vasculhar contentores do lixo do Continente
  entrada(E) {
    const G = this.G, P = G.P;
    if (this.nivel || G.dentro || G.mont || P.pose === 'down' || P.pose === 'bench' || !this.lixoSpots) return '';
    let alvo = null, alvoPt = null, bestD = 99;
    for (const sp of this.lixoSpots) {
      for (const pt of sp.pts) {
        const d = Math.hypot(P.x - pt[0], P.z - pt[1]);
        if (d < sp.r && d < bestD) { bestD = d; alvo = sp; alvoPt = pt; }
      }
    }
    if (!alvo) return '';
    if (G.time < alvo.cd) return `${alvo.nome[0].toUpperCase() + alvo.nome.slice(1)} já vasculhado — volta mais logo`;
    if (E) this.vasculhaLixo(alvo, alvoPt);
    return `E: vasculhar ${alvo.nome}`;
  }

  vasculhaLixo(spot, pt) {
    const G = this.G, P = G.P;
    spot.cd = G.time + 45;
    P.h = Math.atan2(pt[0] - P.x, pt[1] - P.z);
    P.comeT = 0.85; P.comeV = 1;
    const r = Math.random();

    // 42% azar: comida estragada que afeta saúde, fome e/ou sede!
    if (r < 0.42) {
      const a = pick(LIXO_ESTRAGADO);
      if (a.hp) { P.hp = Math.max(8, P.hp - a.hp); P.hurtT = G.time; }
      if (a.f) G.fome = Math.max(4, G.fome - a.f);
      if (a.s) G.sede = Math.max(4, G.sede - a.s);
      G.snd.sfx('bad');
      G.hud.toast(a.msg, 'bad');
      G.bubble(a.fala, P);
    } else if (r < 0.75) {
      // 33% sorte: sobras embaladas / fruta ainda aproveitável
      const b = pick(LIXO_BOM);
      if (cabe(G, b.id)) {
        guarda(G, b.id);
        G.snd.sfx('ok');
        G.hud.toast(`${b.msg} Guardado no inventário.`, 'good');
      } else {
        G.fome = Math.min(100, G.fome + b.f);
        G.sede = Math.min(100, G.sede + b.s);
        G.snd.sfx('ok');
        G.hud.toast(`${b.msg} Comeste logo ali.`, 'good');
      }
      G.bubble(b.fala, P);
    } else if (r < 0.90) {
      // 15% moedas perdidas junto ao contentor
      const moedas = 1 + Math.floor(Math.random() * 3);
      G.addMoney(moedas);
      G.hud.toast(`Encontraste ${moedas} € caídos junto ao ${spot.nome}!`, 'good');
      G.bubble('Olha, moedas perdidas junto ao lixo!', P);
    } else {
      // 10% só lixo seco
      G.snd.sfx('blip');
      G.hud.toast('Só caixas de cartão molhadas e sacos vazios.');
      G.bubble('Nada que se aproveite aqui...', P);
    }

    // Peão próximo a olhar pode reagir!
    const ped = G.peds.find(q => q.pose !== 'down' && Math.hypot(q.x - P.x, q.z - P.z) < 8.5);
    if (ped && Math.random() < 0.55) {
      setTimeout(() => G.bubble(pick(['Eh pá, não comas coisas do lixo!', 'Mas o que é que está ali a fazer?!', 'Coitado, a ver os contentores do Continente...']), ped), 900);
    }
    G.save();
  }

  rumo(p, alvo) {
    if (Math.hypot(alvo.x - this.cx, alvo.z - this.cz) > 65) return alvo;
    const a = this.zona(p), b = this.zona(alvo);
    if (a === b) return alvo;
    const [x, z] = this.local(p), [ax, az] = this.local(alvo);
    const M = (X, Z) => { const [q, r] = this.mundo(X, Z); return { x: q, z: r, meio: 1 }; };
    const emEspl = (u, v) => u > X0 && u < X_ESPL[1] && v > Z_CAFE && v < 0.15;
    // A esplanada é fechada por fora: só usa a porta SE do bar para entrar/sair da esplanada!
    const usaCafe = emEspl(x, z) || emEspl(ax, az);
    const cMain = (PORTA_MAIN[0] + PORTA_MAIN[1]) / 2, cDir = (PORTA_DIR[0] + PORTA_DIR[1]) / 2, cCafe = (PORTA_CAFE[0] + PORTA_CAFE[1]) / 2;
    const usaDir = !usaCafe && Math.abs(x - cDir) < Math.abs(x - cMain);
    const c = usaCafe ? cCafe : usaDir ? cDir : cMain, zp = usaCafe ? Z_CAFE : Z_FRENTE;
    return a ? M(c, zp + 2.0) : M(c, zp - 2.0);
  }

  // ---------- interações dentro do Continente: Secções, Cesto, Cafetaria, Caixas, Self-Checkout, Apoio ao Cliente, Well's e Cadeiras
  interage(E) {
    const G = this.G, P = G.P, [x, z] = this.local(P);
    if (P.pose === 'bench') return 'Anda para te levantares';

    // Balcão compacto da Cafetaria / Bar Bom Dia (desviado para a esquerda)
    if (x > 1.2 && x < 5.7 && z > -9.6 && z < -7.4) {
      if (E) this.abreCafe();
      return 'E: pedir na Cafetaria Continente';
    }
    // Balcão de Apoio ao Cliente "CONTINENTE" (Cartão Continente, promo do dia e gestão do cesto!)
    if (x > 37.8 && x < 41.8 && z > -13.0 && z < -10.6) {
      if (E) this.abreApoio();
      return 'E: Apoio ao Cliente & Cartão Continente';
    }
    // Caixas tradicionais (1 a 6)
    if (x > 16.0 && x < 37.2 && z < -11.0 && z > -16.0) {
      if (E) this.abreCaixa(false);
      return this.cesto.length
        ? `E: pagar cesto na caixa (${this.totalCesto()} €) ou compra rápida`
        : 'E: passar na caixa do Continente';
    }
    // Self-Checkout dedicado
    if (x > 42.4 && x < 46.6 && z < -11.0 && z > -16.0) {
      if (E) this.abreCaixa(true);
      return this.cesto.length
        ? `E: pagar no Self-Checkout (${this.totalCesto()} €)`
        : 'E: usar o Self-Checkout do Continente';
    }
    // Balcão da Well's (virado para a entrada interior -z)
    if (x > 31.2 && x < 36.2 && z > -5.05 && z < -3.7) {
      if (E) this.abreWells();
      return this.cesto.length
        ? `E: atendimento / pagar cesto na Well's (${this.totalCesto()} €)`
        : "E: atendimento Well's";
    }
    // Pilhas de cestos empilhados junto à entrada direita da Well's (ver / devolver cesto)
    if (x > 37.3 && x < 39.4 && z > -5.1 && z < -2.1) {
      if (E) {
        if (this.cesto.length) this.abreCesto();
        else G.hud.toast('Apanha artigos nas prateleiras com E e usa a tecla B a qualquer altura para ver o cesto!');
      }
      return this.cesto.length
        ? 'E: devolver / gerir cesto'
        : 'E: cestos de compras Continente';
    }
    // Cadeiras interiores da Cafetaria
    const q = this.lugares.find(s => !s.p && Math.hypot(s.x - P.x, s.z - P.z) < 0.95);
    if (q) {
      if (E) {
        P.x = q.x; P.z = q.z; P.h = q.h; P.vx = P.vz = 0;
        P.setPose('bench'); q.p = P; G.sitQ = q;
      }
      return 'E: sentar na cafetaria';
    }
    // Prateleiras e expositores das várias secções (excluindo Bazarão!)
    const secId = this.seccaoPerto(x, z);
    if (secId) {
      const sec = SECCOES[secId];
      const tagPromo = secId === this.promoHoje() ? ' [PROMO -30%]' : '';
      if (E) this.abreSeccao(secId);
      return `E: apanhar em ${sec.nome}${tagPromo}`;
    }
    // Lembrete discreto enquanto o jogador caminha com artigos por pagar no cesto
    if (this.cesto.length) {
      return 'B: ver/retirar cesto · Paga numa caixa antes de sair';
    }
    return '';
  }

  // ---------- menu de apanhar artigos numa secção (com ícones alinhados e altura uniforme)
  abreSeccao(secId, volta = null) {
    this._emCesto = false;
    const sec = SECCOES[secId];
    if (!sec) return;
    const isPromo = secId === this.promoHoje();
    const lista = sec.itens.map(it => {
      const preco = this.precoItem(secId, it);
      return {
        n: preco < it.p ? `${it.n} (PROMO)` : it.n,
        p: preco,
        pt: `Apanhar · ${preco} €`,
        d: it.d,
        ic: iconeItem(it, secId),
        _item: it
      };
    });
    if (this.cesto.length) {
      lista.push({
        n: 'Ver / retirar artigos do cesto',
        p: 0,
        pt: 'Tecla B',
        d: 'Os artigos do cesto só podem ser usados após pagar na caixa',
        ic: IC.cesto,
        _verCesto: true
      });
    }
    if (volta) {
      lista.push({ n: 'Voltar', p: 0, pt: '←', d: 'Regressar ao menu anterior', ic: IC.voltar, _voltar: true });
    }
    const subTxt = () => {
      const base = isPromo ? `${sec.sub} · PROMOÇÃO DO DIA` : sec.sub;
      return this.cesto.length ? `${base} · ${this.resumoCesto()}` : `${base} (paga na caixa)`;
    };
    const prev = this.G.carta;
    if (prev) prev.i = 0;
    this.abreCarta(sec.nome, subTxt(), lista, op => {
      if (op._voltar) { volta(); return; }
      if (op._verCesto) { this.abreCesto(() => this.abreSeccao(secId, volta)); return; }
      this.apanhaItem(secId, op._item);
      if (this.G.carta) this.G.carta.s = subTxt();
    });
    document.getElementById('cartaf').textContent = 'Setas/números e E para apanhar. B para ver cesto. Q para sair';
  }

  apanhaItem(secId, item) {
    const G = this.G, sec = SECCOES[secId];
    if (this.cesto.length >= MAX_CESTO) {
      G.hud.toast(`O cesto já tem ${MAX_CESTO} artigos. Vai pagar à caixa ou carrega em B para retirar algo!`, 'bad');
      G.snd.sfx('bad');
      return;
    }
    const preco = this.precoItem(secId, item);
    this.cesto.push({
      n: item.n,
      p: preco,
      d: item.d,
      sec: sec.nome,
      secId,
      leva: item.leva || null,
      casa: item.casa || 0,
      promo: preco < item.p
    });
    this.atualizaCestoHud();
    G.snd.sfx('blip');
    G.hud.toast(`+1 ${item.n} no cesto (${preco} €) — paga na caixa antes de sair.`);
    if (sec.npc && this[sec.npc] && G.time - this.npcSecT > 8) {
      this.npcSecT = G.time;
      G.bubble(pick(['Aqui tem, fresquinho do dia! Pague na caixa.', 'Boa escolha! Leve para a caixa.']), this[sec.npc]);
    }
  }

  // ---------- gestão do cesto por pagar (acessível em qualquer lado com a tecla B!)
  abreCesto(volta = null, sel = 0) {
    const G = this.G;
    const prev = G.carta;
    if (!this.cesto.length) {
      this._emCesto = false;
      if (volta) { if (prev) prev.i = 0; volta(); return; }
      this.fechaCarta();
      G.hud.toast('O teu cesto está vazio.');
      return;
    }
    this._emCesto = true;
    const lista = this.cesto.map((it, idx) => ({
      n: it.n,
      p: it.p,
      pt: `Retirar · ${it.p} €`,
      d: `${it.sec} · ${it.casa ? 'vai p/ Despensa da Casita' : 'vai p/ Inventário (1–8)'} · por pagar`,
      ic: iconeItem(it, it.secId),
      _idx: idx
    }));
    lista.push({
      n: 'Devolver todos os artigos do cesto',
      p: 0,
      pt: 'Esvaziar',
      d: 'Pousa tudo nas prateleiras e sai sem alarme',
      ic: IC.limpar,
      _esvaziar: true
    });
    if (volta) {
      lista.push({ n: 'Voltar', p: 0, pt: '←', d: 'Regressar ao menu anterior', ic: IC.voltar, _voltar: true });
    }
    if (prev) prev.i = Math.max(0, Math.min(sel, lista.length - 1));
    this.abreCarta(
      `Cesto de Compras (${this.cesto.length}/${MAX_CESTO})`,
      `Total por pagar: ${this.totalCesto()} € · Não consumível antes da caixa`,
      lista,
      op => {
        if (op._voltar) { this._emCesto = false; volta(); return; }
        if (op._esvaziar) {
          this.cesto = [];
          this.atualizaCestoHud();
          G.snd.sfx('blip');
          G.hud.toast('Cesto devolvido. Já podes sair à vontade.');
          if (volta) { this._emCesto = false; volta(); }
          else this.fechaCarta();
          return;
        }
        const rem = this.cesto.splice(op._idx, 1)[0];
        this.atualizaCestoHud();
        if (rem) {
          G.snd.sfx('blip');
          G.hud.toast(`Retiraste ${rem.n} do cesto.`);
        }
        if (!this.cesto.length) {
          if (volta) { this._emCesto = false; volta(); }
          else this.fechaCarta();
        } else {
          this.abreCesto(volta, Math.min(op._idx, this.cesto.length - 1));
        }
      }
    );
    document.getElementById('cartaf').textContent = 'E para retirar um artigo do cesto. B ou Q para fechar';
  }

  // ---------- validação de espaço e pagamento integral do cesto
  cabeCesto() {
    const G = this.G;
    const sim = G.mochila.map(q => q ? [q[0], q[1]] : null);
    let totalCasa = 0;
    for (const it of this.cesto) {
      if (it.leva) {
        const q = sim.find(s => s?.[0] === it.leva && s[1] < cheio(it.leva));
        if (q) q[1]++;
        else {
          const livre = sim.indexOf(null);
          if (livre < 0) {
            return { ok: false, msg: `Mochila sem espaço para "${it.n}". Retira artigos do cesto ou usa algo do inventário.` };
          }
          sim[livre] = [it.leva, 1];
        }
      }
      if (it.casa) totalCasa += it.casa;
    }
    if (totalCasa > 0 && G.casa + totalCasa > MAX_CASA_DESPENSA) {
      const cabeC = Math.max(0, MAX_CASA_DESPENSA - G.casa);
      return {
        ok: false,
        msg: cabeC > 0
          ? `Na despensa da Casita só cabem mais ${cabeC} refeições (tens ${totalCasa} no cesto).`
          : 'A despensa da Casita já está cheia! Retira os artigos de despensa do cesto.'
      };
    }
    return { ok: true, totalCasa };
  }

  pagarCesto(usarCartao = false, selfCheckout = false, emWells = false) {
    const G = this.G;
    if (!this.cesto.length) return false;
    const cap = this.cabeCesto();
    if (!cap.ok) { G.hud.toast(cap.msg, 'bad'); G.snd.sfx('bad'); return false; }

    const total = this.totalCesto();
    const dispCartao = usarCartao && this.cartao.ativo ? Math.floor(this.cartao.saldo) : 0;
    const desconto = Math.min(total, dispCartao);
    const aPagar = Math.max(0, total - desconto);

    if (aPagar > 0 && G.money < aPagar) {
      G.hud.toast(`Não chega. Faltam ${aPagar - G.money} € (podes retirar artigos do cesto).`, 'bad');
      return false;
    }
    if (aPagar > 0) G.addMoney(-aPagar);
    if (desconto > 0) {
      this.cartao.saldo = Math.round((this.cartao.saldo - desconto) * 100) / 100;
      this.cartao.poupado = Math.round((this.cartao.poupado + desconto) * 100) / 100;
      this.salvaCartao();
    }

    let nInv = 0, nCasa = 0;
    const nTotal = this.cesto.length;
    for (const it of this.cesto) {
      if (it.leva && guarda(G, it.leva)) nInv++;
      if (it.casa) { G.casa += it.casa; nCasa += it.casa; }
    }
    this.cesto = [];
    this.atualizaCestoHud();
    const ganho = this.acumulaCartao(aPagar, false);
    G.snd.sfx('ok');

    const partes = [];
    if (nInv) partes.push(`${nInv} ${nInv === 1 ? 'artigo foi' : 'artigos foram'} para o inventário (teclas 1–8 em baixo)`);
    if (nCasa) partes.push(`+${nCasa} ${nCasa === 1 ? 'refeição foi' : 'refeições foram'} para a despensa da Casita (total: ${G.casa})`);
    const extraCartao = desconto > 0
      ? ` · descontaste ${desconto} € em Cartão`
      : ganho > 0 ? ` · +${fmtEuro(ganho)} no Cartão Continente` : '';
    G.hud.toast(`Pago (${aPagar} €): ${partes.join(' e ')}${extraCartao}.`, 'good');

    if (emWells) {
      G.bubble('Tudo registado na Well\'s! Boas compras.', this.wellsNpc);
    } else if (selfCheckout) {
      G.hud.toast(`Self-Checkout: ${nTotal} ${nTotal === 1 ? 'artigo validado' : 'artigos validados'}. Podes sair pelos pórticos!`, 'good');
    } else {
      G.bubble(pick([
        'Tudo pago! Já pode passar nos pórticos à vontade.',
        this.cartao.ativo ? 'Saldo acumulado no seu Cartão Continente! Obrigado.' : 'Obrigado, volte sempre! Faça o Cartão Continente no Apoio ao Cliente.',
        'Fica tudo no saco. Bom regresso!'
      ]), this.caixasNpc[0]);
    }
    G.save();
    return true;
  }

  // ---------- Balcão de Apoio ao Cliente (Cartão Continente + Promoção do Dia + Cesto)
  abreApoio() {
    this._emCesto = false;
    const G = this.G;
    const promoSec = SECCOES[this.promoHoje()];
    const lista = [];
    if (!this.cartao.ativo) {
      lista.push({
        n: 'Aderir ao Cartão Continente',
        p: 0,
        pt: 'Grátis',
        d: 'Acumula 10% em saldo em TODAS as compras e desconta nas caixas!',
        ic: IC.cartao,
        _aderir: true
      });
    } else {
      lista.push({
        n: `Saldo Cartão Continente: ${fmtEuro(this.cartao.saldo)}`,
        p: 0,
        pt: `Poupado: ${fmtEuro(this.cartao.poupado)}`,
        d: 'Desconta euros inteiros ao pagar o cesto nas caixas ou Well\'s',
        ic: IC.cartao,
        _infoCartao: true
      });
    }
    lista.push({
      n: `Promoção do Dia: ${promoSec.nome}`,
      p: 0,
      pt: '-30% nas prateleiras',
      d: `Vai às prateleiras de ${promoSec.nome} para aproveitar o desconto de hoje!`,
      ic: IC.promo,
      _promo: true
    });
    if (this.cesto.length) {
      lista.push({
        n: `Gerir / devolver cesto (${this.cesto.length})`,
        p: 0,
        pt: `${this.totalCesto()} €`,
        d: 'Retira artigos ou esvazia o cesto antes de sair',
        ic: IC.cesto,
        _cesto: true
      });
    }
    lista.push({
      n: 'Pedir informações da loja',
      p: 0,
      pt: 'Falar',
      d: 'Dicas sobre as secções, Well\'s e Cafetaria',
      ic: IC.info,
      _falar: true
    });

    const sub = this.cartao.ativo
      ? `Cartão Continente ativo (${fmtEuro(this.cartao.saldo)} em saldo)`
      : 'Apoio ao Cliente · Fidelização e informações';
    const prev = G.carta;
    if (prev) prev.i = 0;
    this.abreCarta('Apoio ao Cliente · Continente', sub, lista, op => {
      if (op._aderir) {
        this.cartao.ativo = true;
        this.cartao.saldo = Math.round((this.cartao.saldo + 1) * 100) / 100; // bónus de boas-vindas 1 €!
        this.salvaCartao();
        G.snd.sfx('ok');
        G.hud.toast('Cartão Continente ativado! Recebeste 1 € de boas-vindas + 10% em saldo nas compras.', 'good');
        G.bubble('Bem-vindo ao Cartão Continente! Já tem 1 € de oferta em saldo.', this.apoioNpc);
        this.abreApoio();
        return;
      }
      if (op._infoCartao) {
        G.bubble(`Tem ${fmtEuro(this.cartao.saldo)} disponíveis em Cartão Continente. Pode descontar logo na caixa!`, this.apoioNpc);
        return;
      }
      if (op._promo) {
        G.bubble(`Hoje a promoção especial é na secção de ${promoSec.nome}! Apanhe diretamente nas prateleiras.`, this.apoioNpc);
        return;
      }
      if (op._cesto) {
        this.abreCesto(() => this.abreApoio());
        return;
      }
      G.bubble(pick([
        'A Well\'s fica mesmo aqui à frente e a Cafetaria do lado oposto, com esplanada.',
        'Pode apanhar artigos nas secções e pagar nas caixas ou no Self-Checkout, ou comprar diretamente na caixa.',
        'Lembre-se de pagar o cesto antes de passar nos pórticos de saída!',
        'No Bazarão os artigos são só de exposição por agora, mas todas as outras secções estão disponíveis.'
      ]), this.apoioNpc);
    });
    document.getElementById('cartaf').textContent = 'Número ou setas e E para escolher. Q para sair';
  }

  abreCafe() {
    this._emCesto = false;
    const G = this.G, P = G.P;
    const listaCafe = CARTA_CAFE.map(q => ({ ...q, ic: q.leva ? iconeItem(q) : IC.cafe }));
    this.abreCarta('Cafetaria Continente Bom Dia', 'Ao balcão', listaCafe, i => {
      if (i.leva) {
        const antes = G.money;
        const ganho = this.cartao.ativo ? Math.round(i.p * 10) / 100 : 0;
        const extra = ganho > 0 ? ` (+${fmtEuro(ganho)} no Cartão Continente)` : '';
        G.leva(i.p, i.leva, `${i.n} no inventário${extra}.`);
        if (G.money < antes) this.acumulaCartao(antes - G.money, false);
        return;
      }
      if (P.comeT > 0) return;
      if (G.fome > 94 && G.sede > 94 && P.hp > 95) { G.hud.toast('Estás cheio. Volta mais logo.'); return; }
      if (!G.paga(i.p)) return;
      G.fome = Math.min(100, G.fome + i.f);
      G.sede = Math.min(100, G.sede + i.s);
      P.hp = Math.min(100, P.hp + 15 + i.f * 0.35);
      P.comeT = 1.1; P.comeV = 1;
      const ganho = this.acumulaCartao(i.p, false);
      if (ganho > 0) G.hud.toast(`Cartão Continente: +${fmtEuro(ganho)} em saldo.`, 'good');
      G.bubble(pick(['Aqui tem, bom proveito!', 'Sai quentinho!', 'Pode levar para a esplanada pela porta ali ao lado.']), this.barista);
      G.save();
    });
  }

  abreCaixa(selfCheckout = false) {
    this._emCesto = false;
    const G = this.G;
    const lista = [];
    const total = this.totalCesto();
    const dispCartao = this.cartao.ativo ? Math.floor(this.cartao.saldo) : 0;

    // Se houver artigos no cesto, oferece pagamento imediato (com ou sem desconto Cartão Continente) e edição do cesto
    if (this.cesto.length) {
      if (dispCartao >= 1) {
        const desc = Math.min(total, dispCartao);
        const finalP = total - desc;
        lista.push({
          n: `Pagar cesto c/ Cartão (${this.cesto.length} ${this.cesto.length === 1 ? 'artigo' : 'artigos'})`,
          p: finalP,
          pt: finalP > 0 ? `${finalP} € (-${desc} €)` : `Grátis (-${desc} €)`,
          d: `Usa ${desc} € do teu saldo Cartão Continente (total original ${total} €)`,
          ic: IC.cartao,
          _pagarCesto: true,
          _usarCartao: true
        });
      }
      lista.push({
        n: `Pagar cesto (${this.cesto.length} ${this.cesto.length === 1 ? 'artigo' : 'artigos'})`,
        p: total,
        pt: `${total} €`,
        d: this.cartao.ativo ? 'Paga tudo e acumula +10% no Cartão Continente' : 'Transfere os artigos do cesto para o inventário / Casita',
        ic: IC.pagar,
        _pagarCesto: true,
        _usarCartao: false
      });
      lista.push({
        n: 'Ver / retirar artigos do cesto',
        p: 0,
        pt: `${this.cesto.length} itens`,
        d: 'Consulta o que apanhaste ou remove artigos antes de pagar',
        ic: IC.cesto,
        _verCesto: true
      });
    }

    // Mantém TODAS as opções diretas atuais das caixas intactas (com ícones uniformes!)
    for (const q of CARTA_CAIXA) {
      lista.push({ ...q, ic: iconeItem(q) });
    }
    // Acesso rápido ao expositor de impulso encostado à caixa
    lista.push({
      n: 'Expositor da caixa (snacks & bebidas)',
      p: 0,
      pt: 'Ver',
      d: 'Chocolates, pastilhas, latas energéticas e batatas em tubo',
      ic: ITENS.chocolate.icone,
      _impulso: true
    });

    const titulo = selfCheckout ? 'Self-Checkout · Continente' : 'Continente Bom Dia';
    const sub = this.cesto.length
      ? `${selfCheckout ? 'Pagamento automático' : 'Caixas de pagamento'} · ${this.resumoCesto()}`
      : this.cartao.ativo
        ? `${selfCheckout ? 'Pagamento automático' : 'Caixas de pagamento'} · Cartão: ${fmtEuro(this.cartao.saldo)}`
        : (selfCheckout ? 'Pagamento automático' : 'Caixas de pagamento');

    const prev = G.carta;
    if (prev) prev.i = 0;
    this.abreCarta(titulo, sub, lista, i => {
      if (i._pagarCesto) {
        if (this.pagarCesto(i._usarCartao, selfCheckout, false)) this.fechaCarta();
        return;
      }
      if (i._verCesto) { this.abreCesto(() => this.abreCaixa(selfCheckout)); return; }
      if (i._impulso) { this.abreSeccao('impulso', () => this.abreCaixa(selfCheckout)); return; }
      if (i.casa) {
        if (G.casa > 5) { G.hud.toast('A despensa da Casita já está cheia.'); return; }
        if (!G.paga(i.p)) return;
        G.casa += i.casa;
        const ganho = this.acumulaCartao(i.p, false);
        const extra = ganho > 0 ? ` (+${fmtEuro(ganho)} no Cartão Continente)` : '';
        G.hud.toast(`Compras feitas. Tens ${G.casa} refeições na Casita${extra}.`, 'good');
        if (!selfCheckout) G.bubble(pick(['Tem Cartão Continente?', 'Obrigado, volte sempre!', 'Fica tudo no saco.']), this.caixasNpc[0]);
        G.save();
        return;
      }
      if (i.leva) {
        const antes = G.money;
        const ganho = this.cartao.ativo ? Math.round(i.p * 10) / 100 : 0;
        const extra = ganho > 0 ? ` (+${fmtEuro(ganho)} no Cartão Continente)` : '';
        G.leva(i.p, i.leva, `${i.n} no inventário${extra}.`);
        if (G.money < antes) this.acumulaCartao(antes - G.money, false);
      }
    });
  }

  abreWells() {
    this._emCesto = false;
    const G = this.G, P = G.P;
    const lista = [];
    const total = this.totalCesto();
    const dispCartao = this.cartao.ativo ? Math.floor(this.cartao.saldo) : 0;

    if (this.cesto.length) {
      if (dispCartao >= 1) {
        const desc = Math.min(total, dispCartao);
        const finalP = total - desc;
        lista.push({
          n: `Pagar cesto c/ Cartão (${this.cesto.length})`,
          p: finalP,
          pt: finalP > 0 ? `${finalP} € (-${desc} €)` : `Grátis (-${desc} €)`,
          d: `Usa ${desc} € do Cartão Continente no pagamento do cesto`,
          ic: IC.cartao,
          _pagarCesto: true,
          _usarCartao: true
        });
      }
      lista.push({
        n: `Pagar cesto (${this.cesto.length} ${this.cesto.length === 1 ? 'artigo' : 'artigos'})`,
        p: total,
        pt: `${total} €`,
        d: 'Paga os artigos apanhados nas prateleiras aqui no balcão Well\'s',
        ic: IC.pagar,
        _pagarCesto: true,
        _usarCartao: false
      });
      lista.push({
        n: 'Ver / retirar artigos do cesto',
        p: 0,
        pt: `${this.cesto.length} itens`,
        d: 'Consulta ou retira artigos do cesto',
        ic: IC.cesto,
        _verCesto: true
      });
    }

    // Mantém TODAS as opções diretas atuais da Well's intactas (com ícones uniformes!)
    for (const q of CARTA_WELLS) {
      lista.push({ ...q, ic: iconeItem(q) });
    }

    const sub = this.cesto.length ? `Saúde e bem-estar · ${this.resumoCesto()}` : 'Saúde e bem-estar';
    const prev = G.carta;
    if (prev) prev.i = 0;
    this.abreCarta("Well's · Continente", sub, lista, i => {
      if (i._pagarCesto) {
        if (this.pagarCesto(i._usarCartao, false, true)) this.fechaCarta();
        return;
      }
      if (i._verCesto) { this.abreCesto(() => this.abreWells()); return; }
      if (i.cura) {
        if (P.hp > 97) {
          const antes = G.money;
          const ganho = this.cartao.ativo ? Math.round(i.p * 10) / 100 : 0;
          const extra = ganho > 0 ? ` (+${fmtEuro(ganho)} no Cartão)` : '';
          G.leva(i.p, 'penso', `Penso no inventário${extra}.`);
          if (G.money < antes) this.acumulaCartao(antes - G.money, false);
          return;
        }
        if (!G.paga(i.p)) return;
        P.hp = 100;
        const ganho = this.acumulaCartao(i.p, false);
        const extra = ganho > 0 ? ` (+${fmtEuro(ganho)} no Cartão)` : '';
        G.hud.toast(`Curativo aplicado. Ficaste como novo${extra}.`, 'good');
        G.bubble('As melhoras! Qualquer coisa estamos aqui.', this.wellsNpc);
        G.save();
        return;
      }
      if (i.leva) {
        const antes = G.money;
        const ganho = this.cartao.ativo ? Math.round(i.p * 10) / 100 : 0;
        const extra = ganho > 0 ? ` (+${fmtEuro(ganho)} no Cartão)` : '';
        G.leva(i.p, i.leva, `${i.n} no inventário${extra}.`);
        if (G.money < antes) this.acumulaCartao(antes - G.money, false);
      }
    });
  }
}
