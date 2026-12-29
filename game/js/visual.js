import { THREE } from './util.js';

// Catálogos de roupa (Boutique Pérola) e de cabelo/barba (CÜT Barbearia), mais conversão para o aspeto do boneco.
export const CORES_ROUPA = [
  { n: 'Marfim', h: 0xe6e2d8 },
  { n: 'Preto', h: 0x222529 },
  { n: 'Azul Marinho', h: 0x263c59 },
  { n: 'Azul Ganga', h: 0x466d94 },
  { n: 'Verde Garrafa', h: 0x2b5842 },
  { n: 'Verde Azeitona', h: 0x5b6440 },
  { n: 'Bordô', h: 0x7e2832 },
  { n: 'Terracota', h: 0xb5593c },
  { n: 'Mostarda', h: 0xc99636 },
  { n: 'Cinza Mescla', h: 0x7f858b },
  { n: 'Bege Areia', h: 0xc8b89b },
  { n: 'Rosa Velho', h: 0xb87280 },
];

export const CORES_BAIXO = [
  { n: 'Ganga Escura', h: 0x26354d },
  { n: 'Ganga Azul', h: 0x46648c },
  { n: 'Ganga Clara', h: 0x7b96b4 },
  { n: 'Preto', h: 0x1f2125 },
  { n: 'Cinza Chumbo', h: 0x4b4f56 },
  { n: 'Bege Caqui', h: 0x9e8c72 },
  { n: 'Castanho Terra', h: 0x5c4636 },
  { n: 'Verde Militar', h: 0x43513a },
  { n: 'Bordô', h: 0x6b262e },
  { n: 'Branco Crú', h: 0xdad4c6 },
];

export const TOPS = [
  { id: 'tshirt', n: 'T-shirt Básica', d: 'Manga curta, algodão', p: 14, slv: false, tronco: 'base' },
  { id: 'polo', n: 'Polo Clássico', d: 'Gola e botões, manga curta', p: 18, slv: false, tronco: 'gola' },
  { id: 'camisa', n: 'Camisa', d: 'Manga comprida com gola', p: 22, slv: true, tronco: 'gola' },
  { id: 'hoodie', n: 'Camisola c/ Capuz', d: 'Capuz e cordões, manga comprida', p: 28, slv: true, tronco: 'capuz' },
  { id: 'casaco', n: 'Casaco c/ Fecho', d: 'Fecho metálico e bolsos', p: 34, slv: true, tronco: 'fecho' },
  { id: 'colete', n: 'Camisa e Colete', d: 'Camisa clara sob colete aberto', p: 38, slv: true, tronco: 'colete', camada: true },
];

export const BOTTOMS = [
  { id: 'ganga', n: 'Calças de Ganga', d: 'Corte direito clássico', p: 22, shorts: false, saia: false, shoe: 0x2b241f },
  { id: 'chinos', n: 'Calças Chinos', d: 'Elegantes com sapato clássico', p: 25, shorts: false, saia: false, shoe: 0x4a3222 },
  { id: 'treino', n: 'Calças de Treino', d: 'Desportivas com ténis brancos', p: 20, shorts: false, saia: false, shoe: 0xdedbd2 },
  { id: 'calcoes', n: 'Calções', d: 'Frescos para o calor alentejano', p: 16, shorts: true, saia: false, shoe: 0xd8d3c6 },
  { id: 'saia', n: 'Saia', d: 'Corte fluido pelo joelho', p: 22, shorts: false, saia: true, shoe: 0x3b2c26 },
];

export const OCULOS = [
  { id: 'nenhum', n: 'Sem Óculos', d: 'Tirar os óculos de sol', p: 0 },
  { id: 'classico', n: 'Clássicos', d: 'Armação trapezoidal intemporal', p: 18 },
  { id: 'aviador', n: 'Aviador', d: 'Ponte dupla metálica, lente gota', p: 24 },
  { id: 'redondo', n: 'Redondos Vintage', d: 'Lentes redondas retro', p: 20 },
  { id: 'desporto', n: 'Desportivos', d: 'Viseira curva envolvente', p: 26 },
  { id: 'quadrado', n: 'Retangulares', d: 'Perfil fino e moderno', p: 22 },
];

export const CORES_OCULOS = [
  { n: 'Preto Clássico', a: 0x16171a, l: 0x101318 },
  { n: 'Tartaruga Âmbar', a: 0x6b3e1f, l: 0x3a2414 },
  { n: 'Dourado e Verde', a: 0xc9a048, l: 0x1c3d2d },
  { n: 'Prata e Azul', a: 0xb8c2cc, l: 0x1e4c80 },
  { n: 'Dourado e Castanho', a: 0xc9a04a, l: 0x4a2c16 },
  { n: 'Preto e Fogo', a: 0x1b1c20, l: 0x8f2026 },
  { n: 'Branco e Fumado', a: 0xeae8e1, l: 0x1f2228 },
  { n: 'Prata e Fumado', a: 0xaab2ba, l: 0x22262b },
];

export const ESTILOS_CABELO = [
  { id: 'careca', n: 'Rapado / Careca', d: 'Corte rente à máquina zero', p: 8 },
  { id: 'curto', n: 'Curto Clássico', d: 'Natural e bem aparado', p: 10 },
  { id: 'fade', n: 'Degradê (Fade)', d: 'Lados rapados e topo com volume', p: 14 },
  { id: 'topete', n: 'Topete', d: 'Penteado para trás com crista', p: 15 },
  { id: 'lado', n: 'Repartido ao Lado', d: 'Risca marcada, estilo clássico', p: 14 },
  { id: 'caracois', n: 'Caracóis', d: 'Volume encaracolado no topo', p: 14 },
  { id: 'medio', n: 'Médio c/ Franja', d: 'Mais comprido, com franja solta', p: 15 },
  { id: 'comprido', n: 'Comprido Solto', d: 'Cabelo comprido pelos ombros', p: 16 },
  { id: 'coque', n: 'Coque / Apanhado', d: 'Puxado para trás com coque', p: 15 },
];

export const ESTILOS_BARBA = [
  { id: 'nenhuma', n: 'Sem Barba', d: 'Barbeado à navalha', p: 6 },
  { id: 'curta3', n: 'Barba de 3 Dias', d: 'Por fazer, curta e natural', p: 6 },
  { id: 'bigode', n: 'Bigode Clássico', d: 'Bigode cheio bem desenhado', p: 8 },
  { id: 'perilha', n: 'Perilha', d: 'Bigode ligado ao queixo', p: 9 },
  { id: 'aparada', n: 'Barba Aparada', d: 'Contornos certos de barbearia', p: 10 },
  { id: 'cheia', n: 'Barba Cheia', d: 'Barba cerrada e volumosa', p: 12 },
  { id: 'real', n: 'Bigode e Mosca', d: 'Estilo Van Dyke elegante', p: 10 },
];

export const CORES_PELO = [
  { n: 'Preto', h: 0x171412 },
  { n: 'Castanho Escuro', h: 0x2c1d15 },
  { n: 'Castanho Médio', h: 0x4e3320 },
  { n: 'Castanho Claro', h: 0x785332 },
  { n: 'Mel Dourado', h: 0xa87c3e },
  { n: 'Loiro Claro', h: 0xd4b66a },
  { n: 'Ruivo Cobre', h: 0x9e4320 },
  { n: 'Grisalho', h: 0x7d7c7a },
  { n: 'Platinado', h: 0xd9d6ce },
  { n: 'Azul Noite', h: 0x264b8c },
  { n: 'Verde Esmeralda', h: 0x2a7a52 },
  { n: 'Bordô Vinho', h: 0x7a1f36 },
];

export const PRECO_COR_CABELO = 8;
export const PRECO_COR_BARBA = 6;

const clampI = (i, a) => Math.max(0, Math.min(a.length - 1, Number.isInteger(i) ? i : 0));
const byId = (a, id) => a.find(x => x.id === id) || a[0];

// Aspeto inicial de cada herói
export function visualPadrao(hero) {
  if (hero === 'lidia') {
    return { ts: 'tshirt', tc: 8, bs: 'ganga', bc: 0, oc: 'nenhum', occ: 0, hs: 'comprido', hc: 2, rs: 'nenhuma', rc: 2 };
  }
  return { ts: 'colete', tc: 7, bs: 'ganga', bc: 0, oc: 'nenhum', occ: 0, hs: 'curto', hc: 1, rs: 'curta3', rc: 1 };
}

export function normalizaVisual(v, hero) {
  const b = visualPadrao(hero);
  if (!v || typeof v !== 'object') return b;
  return {
    ts: TOPS.some(x => x.id === v.ts) ? v.ts : b.ts,
    tc: clampI(v.tc, CORES_ROUPA),
    bs: BOTTOMS.some(x => x.id === v.bs) ? v.bs : b.bs,
    bc: clampI(v.bc, CORES_BAIXO),
    oc: OCULOS.some(x => x.id === v.oc) ? v.oc : b.oc,
    occ: clampI(v.occ, CORES_OCULOS),
    hs: ESTILOS_CABELO.some(x => x.id === v.hs) ? v.hs : b.hs,
    hc: clampI(v.hc, CORES_PELO),
    rs: ESTILOS_BARBA.some(x => x.id === v.rs) ? v.rs : b.rs,
    rc: clampI(v.rc, CORES_PELO),
  };
}

// Chaves de posse para o guarda-roupa da Boutique Pérola
export const chaveTop = (ts, tc) => `top:${ts}:${tc}`;
export const chaveBot = (bs, bc) => `bot:${bs}:${bc}`;
export const chaveOc = (oc, occ) => oc === 'nenhum' ? '' : `oc:${oc}:${occ}`;

export function posseInicial(hero) {
  const v = visualPadrao(hero);
  return [chaveTop(v.ts, v.tc), chaveBot(v.bs, v.bc)];
}

// Empacotamento curto para sincronizar na rede (online.js)
export function empacotaVisual(v) {
  if (!v) return null;
  return [
    Math.max(0, TOPS.findIndex(x => x.id === v.ts)), v.tc | 0,
    Math.max(0, BOTTOMS.findIndex(x => x.id === v.bs)), v.bc | 0,
    Math.max(0, OCULOS.findIndex(x => x.id === v.oc)), v.occ | 0,
    Math.max(0, ESTILOS_CABELO.findIndex(x => x.id === v.hs)), v.hc | 0,
    Math.max(0, ESTILOS_BARBA.findIndex(x => x.id === v.rs)), v.rc | 0,
  ];
}

export function desempacotaVisual(a, hero) {
  if (!Array.isArray(a) || a.length < 10) return null;
  return normalizaVisual({
    ts: TOPS[clampI(a[0], TOPS)].id, tc: a[1] | 0,
    bs: BOTTOMS[clampI(a[2], BOTTOMS)].id, bc: a[3] | 0,
    oc: OCULOS[clampI(a[4], OCULOS)].id, occ: a[5] | 0,
    hs: ESTILOS_CABELO[clampI(a[6], ESTILOS_CABELO)].id, hc: a[7] | 0,
    rs: ESTILOS_BARBA[clampI(a[8], ESTILOS_BARBA)].id, rc: a[9] | 0,
  }, hero);
}

// Aplica um objeto visual sobre um `look` base (HERO[hero])
export function aplicaVisual(look, v, fatoCaca = false) {
  if (!v) return look;
  const top = byId(TOPS, v.ts), bot = byId(BOTTOMS, v.bs), oc = byId(OCULOS, v.oc);
  const corTop = CORES_ROUPA[clampI(v.tc, CORES_ROUPA)].h;
  const corBot = CORES_BAIXO[clampI(v.bc, CORES_BAIXO)].h;
  const corOc = CORES_OCULOS[clampI(v.occ, CORES_OCULOS)];
  const corCab = CORES_PELO[clampI(v.hc, CORES_PELO)].h;
  const corBrb = CORES_PELO[clampI(v.rc, CORES_PELO)].h;

  // Cabelo, barba e óculos aplicam-se sempre (mesmo com o fato de caça)
  look.cabEstilo = v.hs;
  look.barbaEstilo = v.rs;
  look.hair = new THREE.Color(corCab);
  look.barba = new THREE.Color(corBrb);
  if (oc.id !== 'nenhum') {
    look.oculos = oc.id;
    look.ocCor = new THREE.Color(corOc.a);
    look.ocLente = new THREE.Color(corOc.l);
  } else {
    look.oculos = null;
    look.ocCor = null;
    look.ocLente = null;
  }

  if (fatoCaca) {
    look.troncoEstilo = 'colete';
    look.slv = true;
    look.shorts = false;
    look.saia = false;
    return look;
  }

  // Parte de cima
  look.troncoEstilo = top.tronco;
  look.slv = top.slv;
  if (top.camada) {
    // Camisa clara/escura por baixo conforme a cor do colete
    const claro = v.tc === 0 || v.tc === 10;
    look.top = new THREE.Color(claro ? 0x262a30 : 0xe8e4da);
    look.vest = new THREE.Color(corTop);
  } else {
    look.top = new THREE.Color(corTop);
    look.vest = null;
  }

  // Parte de baixo
  look.leg = new THREE.Color(corBot);
  look.shorts = bot.shorts;
  look.saia = bot.saia;
  look.shoe = new THREE.Color(bot.shoe);
  return look;
}

// Os corpos realistas (realista.js) só têm a roupa e o cabelo de origem. Quem escolhe outra coisa aparece com o boneco de peças, onde as escolhas se veem.
// Mudar só a cor do cabelo não obriga a isso, porque o corpo realista também a sabe pintar.
export function soPecas(v, hero, fatoCaca = false) {
  const b = visualPadrao(hero), cara = v.oc !== 'nenhum' || v.hs !== b.hs || v.rs !== b.rs || (v.rs !== 'nenhuma' && v.rc !== b.rc);
  return cara || !fatoCaca && (v.ts !== b.ts || v.tc !== b.tc || v.bs !== b.bs || v.bc !== b.bc);
}
