import { THREE } from './util.js';

// Catálogos de roupa (Boutique Pérola) e de cabelo/barba (CÜT Barbearia), mais conversão para o aspeto do boneco.
const CAMOS = [
  { n: 'Camuflado Floresta', h: 0x5a6340, pad: 1, c2: 0x2e2013 },
  { n: 'Camuflado Deserto', h: 0xb8a37a, pad: 2, c2: 0x7d5f3c },
  { n: 'Camuflado Urbano', h: 0x7b7d80, pad: 3, c2: 0x26282b },
  { n: 'Camuflado Noite', h: 0x2b3a55, pad: 4, c2: 0x11151d },
];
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
  { n: 'Vermelho', h: 0xb01c24 },
  { n: 'Azul Vivo', h: 0x1f55b5 },
  { n: 'Roxo', h: 0x5a2f86 },
  { n: 'Laranja', h: 0xd9681c },
  ...CAMOS,
  { n: 'Xadrez Vermelho', h: 0xa81e26, pad: 5, c2: 0x141414 },
  { n: 'Xadrez Verde', h: 0x3f7a4a, pad: 5, c2: 0x141414 },
  { n: 'Riscas Marinho', h: 0x22345a, pad: 6, c2: 0xd2cfc4 },
  { n: 'Riscas Vermelhas', h: 0x9c2028, pad: 6, c2: 0xd2cfc4 },
  { n: 'Tigre Laranja', h: 0xc06a1e, pad: 7, c2: 0x141414 },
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
  ...CAMOS,
  { n: 'Vermelho', h: 0xa01c24 },
  { n: 'Azul Vivo', h: 0x1f4fa5 },
  { n: 'Xadrez Escuro', h: 0x6e2a2a, pad: 5, c2: 0x141414 },
];

export const TOPS = [
  { id: 'tshirt', n: 'T-shirt Básica', d: 'Manga curta, algodão', p: 14, slv: false, tronco: 'base' },
  { id: 'polo', n: 'Camisola de Malha', d: 'Malha clássica de meia-estação', p: 18, slv: false, tronco: 'gola' },
  { id: 'camisa', n: 'Camisa', d: 'Manga comprida, corte casual', p: 22, slv: true, tronco: 'gola' },
  { id: 'hoodie', n: 'Camisola c/ Capuz', d: 'Capuz e cordões, manga comprida', p: 28, slv: true, tronco: 'capuz' },
  { id: 'casaco', n: 'Casaco', d: 'Fecho desportivo ou blazer', p: 34, slv: true, tronco: 'fecho' },
  { id: 'colete', n: 'Blazer e Camisa', d: 'Casaco aberto sobre camisa', p: 38, slv: true, tronco: 'colete', camada: true },
  { id: 'alcas', n: 'Camisola de Alças', d: 'Sem mangas, para o verão', p: 12, slv: false, tronco: 'base', semMangas: true },
  { id: 'flanela', n: 'Camisa de Flanela', d: 'Aos quadrados, manga comprida', p: 26, slv: true, tronco: 'gola' },
  { id: 'trabalho', n: 'Casaco de Trabalho', d: 'Ganga grossa com botões', p: 36, slv: true, tronco: 'fecho' },
  { id: 'bomber', n: 'Colete e Camisola', d: 'Colete de bolsos sobre manga comprida', p: 42, slv: true, tronco: 'fecho' },
  { id: 'fazenda', n: 'Blazer de Fazenda', d: 'Lã aos quadradinhos', p: 46, slv: true, tronco: 'colete' },
];

export const BOTTOMS = [
  { id: 'ganga', n: 'Calças de Ganga', d: 'Corte direito clássico', p: 22, shorts: false, saia: false, shoe: 0x2b241f },
  { id: 'chinos', n: 'Calças Chinos', d: 'Elegantes com sapato clássico', p: 25, shorts: false, saia: false, shoe: 0x4a3222 },
  { id: 'treino', n: 'Calças de Treino', d: 'Desportivas com ténis brancos', p: 20, shorts: false, saia: false, shoe: 0xdedbd2 },
  { id: 'calcoes', n: 'Calções', d: 'Frescos para o calor alentejano', p: 16, shorts: true, saia: false, shoe: 0xd8d3c6 },
  { id: 'saia', n: 'Saia', d: 'Corte fluido pelo joelho', p: 22, shorts: false, saia: true, shoe: 0x3b2c26 },
  { id: 'cargo', n: 'Calças Cargo', d: 'Bolsos nas pernas e botas', p: 30, shorts: false, saia: false, shoe: 0x1a1a1c },
  { id: 'botas', n: 'Ganga com Botas', d: 'Bainha dobrada e botas altas', p: 32, shorts: false, saia: false, shoe: 0x17171a },
  { id: 'fato', n: 'Calças de Fato', d: 'Corte direito, sapato preto', p: 28, shorts: false, saia: false, shoe: 0x141416 },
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

// há modelos que só existem no corpo do Nelo; na Lídia seriam iguais a outros
const SO_NELO = new Set(['alcas', 'colete', 'flanela', 'trabalho', 'bomber', 'fazenda', 'cargo', 'botas', 'fato']);
export const serveA = (hero, id) => hero !== 'lidia' || !SO_NELO.has(id);
// ---------- acessórios: [id do campo] peças e cores
const BASICAS = [{ n: 'Preto', h: 0x17181b }, { n: 'Vermelho', h: 0xb01c24 }, { n: 'Azul', h: 0x1f4fae }, { n: 'Branco', h: 0xe4e1d8 }, { n: 'Verde Militar', h: 0x4a5636 }, { n: 'Cinza', h: 0x6d7176 }, { n: 'Bege', h: 0xb5a27c }, { n: 'Amarelo', h: 0xd9ac1e }, { n: 'Roxo', h: 0x5a2f86 }, { n: 'Rosa', h: 0xd0688c }, { n: 'Verde', h: 0x1f7a42 }, { n: 'Laranja', h: 0xd9601a }];
export const CORES_ACESS = [...BASICAS, ...CAMOS], CORES_METAL = [{ n: 'Ouro', h: 0xd8a02c }, { n: 'Prata', h: 0xb9bec4 }, { n: 'Ouro Rosa', h: 0xc98667 }], CORES_VIVAS = [{ n: 'Amarelo Fluorescente', h: 0xc8e614 }, { n: 'Laranja Fluorescente', h: 0xf0641a }];
export const ACESS = {
  fa: { n: 'Cara', tira: 'Cara destapada', itens: [
    { id: 'ski', n: 'Ski Mask', d: 'Três buracos, em malha', p: 24 }, { id: 'ski1', n: 'Ski Mask Aberta', d: 'Só os olhos à vista', p: 24 }, { id: 'bandana', n: 'Bandana na Cara', d: 'Lenço atado, do nariz para baixo', p: 14 }, { id: 'cirurgica', n: 'Máscara', d: 'De pano, com elásticos', p: 6 }] },
  ca: { n: 'Cabeça', tira: 'Cabeça descoberta', itens: [
    { id: 'bone', n: 'Boné', d: 'Pala para a frente', p: 16 }, { id: 'bonetras', n: 'Boné para Trás', d: 'Pala na nuca', p: 16 }, { id: 'gorro', n: 'Gorro', d: 'Malha com dobra', p: 15 }, { id: 'lenco', n: 'Bandana na Cabeça', d: 'Atada atrás, cobre o cabelo', p: 14 }, { id: 'testa', n: 'Fita na Testa', d: 'Bandana dobrada em fita', p: 10 }, { id: 'pescador', n: 'Chapéu de Pescador', d: 'Aba a toda a volta', p: 18 }] },
  co: { n: 'Coletes', tira: 'Sem colete', itens: [
    { id: 'balistico', n: 'Colete à Prova de Bala', d: 'Placas à frente e atrás. Só aspeto', p: 90 }, { id: 'tatico', n: 'Colete Tático', d: 'Com bolsas e rádio. Só aspeto', p: 120 }, { id: 'refletor', n: 'Colete Refletor', d: 'O das obras e das avarias', p: 9, cores: 'vivas' }] },
  lu: { n: 'Mãos', tira: 'Mãos à vista', itens: [
    { id: 'luvas', n: 'Luvas', d: 'Justas, de tecido', p: 12 }, { id: 'semdedos', n: 'Luvas sem Dedos', d: 'Deixam as pontas livres', p: 12 }] },
  fi: { n: 'Fios', tira: 'Sem fio', itens: [
    { id: 'fio', n: 'Fio com Medalha', d: 'Fininho, pelo peito', p: 45, cores: 'metal' }, { id: 'corrente', n: 'Corrente Grossa', d: 'Elos largos', p: 110, cores: 'metal' }] },
};
export const coresAc = it => it?.cores === 'metal' ? CORES_METAL : it?.cores === 'vivas' ? CORES_VIVAS : CORES_ACESS;
export const CORES_TENIS = [{ n: 'De origem', h: 0x3a3a3a }, { n: 'Branco', h: 0xe8e6e0 }, { n: 'Preto', h: 0x141416 }, { n: 'Vermelho', h: 0xb01c24 }, { n: 'Azul', h: 0x1f4fae }, { n: 'Verde', h: 0x1f7a42 }, { n: 'Amarelo', h: 0xd9ac1e }, { n: 'Rosa', h: 0xd0688c }, { n: 'Castanho', h: 0x5a3820 }, { n: 'Laranja', h: 0xd9601a }], PRECO_TENIS = 28;
export const chaveAc = (q, id, c) => id ? `ac:${q}:${id}:${c}` : '', chaveTenis = i => i ? `tenis:${i}` : '';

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
  { id: 'maquina', n: 'Máquina 3', d: 'Todo curto e por igual', p: 9 },
  { id: 'fadealto', n: 'Degradê Alto', d: 'Lados na pele, topo comprido', p: 16 },
  { id: 'franja', n: 'Franja à Frente', d: 'Topo com textura para a testa', p: 15 },
  { id: 'crista', n: 'Crista', d: 'Moicano ao alto, lados rentes', p: 18 },
  { id: 'mullet', n: 'Mullet', d: 'Curto à frente, comprido atrás', p: 16 },
  { id: 'afro', n: 'Afro', d: 'Volume redondo e cheio', p: 18 },
  { id: 'trancas', n: 'Tranças Rasteiras', d: 'Filas de tranças da testa à nuca', p: 26 },
  { id: 'rastas', n: 'Rastas', d: 'Rastas soltas pelos ombros', p: 28 },
  { id: 'rabo', n: 'Rabo de Cavalo', d: 'Apanhado atrás, comprido', p: 15 },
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
    return { ts: 'tshirt', tc: 9, bs: 'ganga', bc: 0, oc: 'nenhum', occ: 0, hs: 'comprido', hc: 2, rs: 'nenhuma', rc: 2 };
  }
  return { ts: 'hoodie', tc: 7, bs: 'ganga', bc: 0, oc: 'nenhum', occ: 0, hs: 'curto', hc: 1, rs: 'curta3', rc: 1 };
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
    te: clampI(v.te, CORES_TENIS),
    ...Object.fromEntries(Object.keys(ACESS).flatMap(q => { const it = ACESS[q].itens.find(x => x.id === v[q]); return [[q, it ? it.id : ''], [q + 'c', it ? clampI(v[q + 'c'], coresAc(it)) : 0]]; })),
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
    Math.max(0, ESTILOS_BARBA.findIndex(x => x.id === v.rs)), v.rc | 0, v.te | 0,
    ...Object.keys(ACESS).flatMap(q => [ACESS[q].itens.findIndex(x => x.id === v[q]) + 1, v[q + 'c'] | 0]),
  ];
}

export function desempacotaVisual(a, hero) {
  if (!Array.isArray(a) || a.length < 10) return null;
  return normalizaVisual({
    ts: TOPS[clampI(a[0], TOPS)].id, tc: a[1] | 0,
    bs: BOTTOMS[clampI(a[2], BOTTOMS)].id, bc: a[3] | 0,
    oc: OCULOS[clampI(a[4], OCULOS)].id, occ: a[5] | 0,
    hs: ESTILOS_CABELO[clampI(a[6], ESTILOS_CABELO)].id, hc: a[7] | 0,
    rs: ESTILOS_BARBA[clampI(a[8], ESTILOS_BARBA)].id, rc: a[9] | 0, te: a[10] | 0,
    ...Object.fromEntries(Object.keys(ACESS).flatMap((q, i) => [[q, ACESS[q].itens[(a[11 + i * 2] | 0) - 1]?.id || ''], [q + 'c', a[12 + i * 2] | 0]])),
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
  look.vis = v;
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

  // acessórios e sapatos
  { const ac = {}, K = []; for (const q in ACESS) { if (fatoCaca && /ca|co/.test(q)) continue; const it = ACESS[q].itens.find(x => x.id === v[q]); if (!it) continue; const c = coresAc(it)[v[q + 'c']] || coresAc(it)[0]; ac[q] = [it.id, c]; K.push(q + it.id + c.n); } look.ac = K.length ? ac : null; look.chaveAc = K.join(); }
  look.tenis = v.te ? new THREE.Color(CORES_TENIS[v.te].h) : null; look.padT = look.padB = 0; look.semMangas = false;

  if (fatoCaca) {
    look.troncoEstilo = 'colete';
    look.slv = true;
    look.shorts = false;
    look.saia = false;
    return look;
  }

  // Parte de cima
  look.troncoEstilo = top.tronco;
  look.slv = top.slv; look.padT = CORES_ROUPA[clampI(v.tc, CORES_ROUPA)].pad || 0; look.padB = CORES_BAIXO[clampI(v.bc, CORES_BAIXO)].pad || 0; look.semMangas = !!top.semMangas;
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

// Todas as roupas, óculos, cabelos e barbas agora funcionam diretamente nos modelos realistas (realista.js + realista_estilo.js).
export function soPecas() { return false; }
