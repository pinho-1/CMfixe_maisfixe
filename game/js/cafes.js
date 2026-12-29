// Cafés, pastelarias e restaurantes: cada casa com a sua frente. Vãos verdadeiros cortados na parede, caixilhos, vidro, sala com balcão à vista, toldo, letreiro e esplanada.
// Para corrigir uma casa basta mudar a linha dela em CAFES.
import { THREE, rgb, lerp, clamp, hash, TAU } from './util.js';
import { U, E } from './mats.js';
import { COR as C, Fac } from './houses.js';
import { toldo, pano } from './fachada.js';

const W1 = [1, 1, 1], ALU = rgb(0xb9bfc1), BCO = rgb(0xf0f0ec), PTO = rgb(0x24272a), BRZ = rgb(0x5a4436), VRD = rgb(0x1f4a33), MAD = rgb(0x7a4c2a), VIN = rgb(0x7c1f27), CINZ = rgb(0x6f777c), PEDRA = rgb(0xcfc6b6), MARM = rgb(0xd9d6ce);
const CX = { alu: ALU, branco: BCO, preto: PTO, bronze: BRZ, verde: VRD, madeira: MAD, vinho: VIN, cinza: CINZ, castC: rgb(0x9a6a3c), azul: rgb(0x2b5e9e), verdeP: rgb(0x14251d) };

// ---------- as casas, uma a uma
// v: vãos da esquerda para a direita (letra e largura em metros; um número com sinal menos é parede): M montra, T montra até ao chão, J janela, K janela de atendimento, P porta de vidro, Q porta de vidro aberta,
//    D porta dupla de vidro, E porta dupla com uma folha aberta, W porta de madeira aberta, Z porta dupla de madeira aberta, F porta com fitas
// ar: parede do edifício (omissão: a dos dados); u: centro na parede (omissão: o dos dados); h: altura dos vãos; cx: caixilho; mold: moldura pintada; rev: revestimento à volta [cor, altura (0 = até acima), material, folga dos lados]; deg: degraus
// t: toldo [braco | capota | pala, cor ou risca, fundo]; l: letreiro [caixa | placa | letras | sanefa | bandeira, largura, quanto sobe]; i: sala {chao, par, lam, balc, costas, mesas, luz}
// e: esplanada {n mesas, cad, ps chapéu, d afastamento, guarda, relva, coberta, pos}; m: outras peças [nome, u, d]
export const CAFES = {
  // --- vistos na rua
  1: { ar: 3, u: 9.3, ml: .15, v: 'D1.8 -.9 T2.5 -.4 T2.4', h: 2.55, cx: 'bronze', t: ['braco', 0x26282a, 3], l: ['sanefa', 2.6, 0], i: { chao: 0xcbb894, par: 0xf1e2c4, balc: 0x6b4327, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 5, cad: 'rat', guarda: ['grade', 0x8d9396], d: 1.25, s: 1.95 }, m: [['ementa', 7.55, 0], ['gelad', 13.9, 0]] },
  53: { u: 3.35, v: 'M2.3 -.85 P1', cx: 'cinza', t: ['braco', 0x8b9196, 1.3], l: ['caixa', 3.1, .1], i: { chao: 0xcfcac0, par: 0xf4efe4, balc: 0x8b9196, costas: 'prat', lam: 1, mesas: 1 }, e: { n: 3, cad: 'verm' }, m: [['gelad', 4, 0], ['cavalete', 6.6, 1]] },
  71: { u: 2.31, v: 'Z1.6', h: 2.35, cx: 'verde', l: ['placa', 1.9, .06], i: { chao: 0x9c5a44, par: 0xf3ead6, balc: 0x6b4327, costas: 'prat', mesas: 1, luz: 'pend' }, e: { n: 2, cad: 'verm' }, m: [['ementa', 3.75, 0]] },
  82: { u: 4.95, h: 2.35, v: 'M2.8 -2.75 D1.7', cx: 'alu', l: ['caixa', 3.6, .08], i: { chao: 0xd8cfbd, par: 0xf6ecd8, balc: 0xa9793f, costas: 'prat', mesas: 2 }, e: { n: 5, livre: 1, cad: 'alu', ps: 'verm', d: 2.3 }, m: [['gelad', 5.2, 0], ['arca', 4.55, .4]] },
  97: { u: 5.2, h: 2.2, v: 'J1.6 -.8 D1.7 -.8 J1.6', cx: 'vinho', mold: 0x8c1d25, l: ['letras', 3.4, .1], i: { chao: 0xc9c2b4, par: 0xf4efe6, balc: 0xb3202a, costas: 'prat', mesas: 2 }, e: { n: 3, cad: 'verm', ps: 'verm' }, m: [['bandeiras', 9.2, 0]] },
  35: { ar: 3, u: 3.05, h: 2.1, v: 'P.9 -.25 K2.8', cx: 'branco', aba: 0x3f9dab, i: { chao: 0xcfc8ba, par: 0xf4f1e8, balc: 0xe9e9e4, costas: 'prat', mesas: 0 }, e: { n: 0 }, m: [['arca', .6, .45], ['cavalete', 5.75, 1.1]] },
  111: { u: 2.3, h: 2.4, v: 'D1.9', cx: 'alu', mold: 0x93b5d0, t: ['braco', 0xdccfb2, 1.3], l: ['sanefa', 2.6, 0], i: { chao: 0xd8cbb2, par: 0xf6ecd8, balc: 0xb98a55, costas: 'pao', mesas: 0 }, e: { n: 0 }, m: [['ementa', 3.75, 0], ['gelad', .75, 0]] },
  112: { u: 4.45, v: 'D1.6 -.35 M2.2 -.35 M2.2', cx: 'alu', t: ['braco', 0xdccfb2, 1.6], l: ['sanefa', 1.2, 0], i: { chao: 0xcfc8ba, par: 0xf4efe2, balc: 0x9a6a3c, costas: 'prat', mesas: 2 }, e: { n: 4, livre: 1, cad: 'alu', ps: 'bege', d: 2.4, piso: [22, 0xd9d0c0, .15, 8.9, 4.6] }, m: [['cavalete', .8, 1.1]] },
  113: { u: 4.6, h: 2.15, v: 'J1.1 -1 Z1.4 -1 J1.1', cx: 'castC', l: ['placa', 2.3, .1], i: { chao: 0x9c5a44, par: 0xf1e8d2, balc: 0x5f6a35, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 5, livre: 1, cad: 'mad', ps: 'bege', d: 3.6, eixo: 1, s: 2.9 }, m: [['barrica', 5.75, .5], ['ementa', 3.35, 0], ['vaso', 1.1, .4]] },
  114: { ed: -1, u: 1.6, h: 2.15, v: 'K2.5', cx: 'alu', t: ['braco', 0xb8182a, 1.1], i: { chao: 0xcfc8ba, par: 0xf3eee2, balc: 0xb3202a, costas: 'prat', mesas: 0 }, e: { n: 0 }, m: [['arca', 3.9, -.3], ['cavalete', -.6, .9]] },
  115: { oca: 1, alto: .13, ar: 2, u: 3.825, h: 2.5, v: 'D1.4 -2.45 D1.8', cx: 'verdeP', i: { chao: 0x9b8f7c, par: 0xefe6d2, balc: 0x4a3324, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 0 }, m: [] },   // Café Fidalgo: o resto da frente está em fidalgo.js
  // --- por confirmar na rua
  22: { v: 'M1.55 -.75 E1.4', cx: 'preto', l: ['letras', 2.1, .1], rev: [0x3a3d40, 0, 14, .3], i: { chao: 0x6e5a48, par: 0x8a6f5a, balc: 0x33261c, costas: 'prat', mesas: 1, luz: 'pend' }, e: { n: 2, cad: 'preto', ps: 'preto' }, m: [['ementa', 2.375, 0]] },
  25: { u: 3.1, v: 'J1.7 -.35 P1', cx: 'branco', mold: 0xb8607a, t: ['capota', 0xb8607a, .9], l: ['sanefa', 1.9, 0], i: { chao: 0xd9c9b0, par: 0xf7e6e2, balc: 0xf3efe6, costas: 'pao', mesas: 0 }, e: { n: 1, cad: 'bca' }, m: [['ementa', 5.3, 0], ['vaso', .75, .35], ['vaso', 5.75, .35]] },
  38: { u: 3.1, v: 'D1.6 T2.5', h: 2.6, cx: 'preto', t: ['braco', 0x2a2526, 1.5], l: ['sanefa', 2.6, 0], i: { chao: 0xcbb99c, par: 0xf4dfe0, balc: 0x4a3324, costas: 'prat', gel: 1, mesas: 2, luz: 'pend' }, e: { n: 4, livre: 1, cad: 'rat', ps: 'bege', d: 2.3 }, m: [['cavalete', 5.4, 1.1], ['cone', .75, .5], ['gelad', 5.55, 0]] },
  76: { u: 2.45, v: 'T1.9 D1.6', cx: 'preto', l: ['caixa', 2.6, .2], i: { chao: 0x7f6a55, par: 0xd9c8ae, balc: 0x3b2c22, costas: 'prat', mesas: 1, luz: 'pend' }, e: { n: 5, cad: 'preto', coberta: [-.6, 4.7, 1.8, 5.3], relva: 1 }, m: [['cavalete', 5.6, .8]] },
  84: { u: 6.6, v: 'J1.8 -.4 F1 -.4 J1.8', cx: 'alu', t: ['braco', 'awnG', 1.4], l: ['caixa', 3, .1], rev: [0x7c8a92, 1], i: { chao: 0xc6beb0, par: 0xf3eee2, balc: 0x7d5230, costas: 'prat', lam: 1, mesas: 2 }, e: { n: 4, livre: 1, cad: 'bca', ps: 'verm', d: 2.6 }, m: [['gelad', 9.6, 0], ['arca', 3.6, .4], ['bolas', 9.9, .35]] },
  85: { u: 11.2, v: 'M2.1 Q1 M2.1', cx: 'branco', l: ['caixa', 3.3, .28], i: { chao: 0xd4cdbf, par: 0xf5f0e4, balc: 0x9a6a3c, costas: 'prat', mesas: 2 }, e: { n: 3, livre: 1, cad: 'alu', ps: 'verm', d: 2.4 }, m: [['carac', 9.35, 0], ['vaso', 8.2, .4]] },
  86: { u: 10.9, v: 'K1.6 -.3 P1 M1.7', cx: 'alu', t: ['braco', 'awnR', 1.2], l: ['caixa', 3.2, .1], i: { chao: 0xcfc8ba, par: 0xf3efe6, balc: 0x7a5a3a, costas: 'jornais', mesas: 0 }, e: { n: 2, cad: 'verm' }, m: [['jornais', 13.8, .3], ['gelad', 8.1, 0], ['bolas', 7.6, .35]] },
  66: { u: 3.2, v: 'M1.9 -.2 P1', cx: 'branco', l: ['placa', 2.7, .24], i: { chao: 0xd7cdbb, par: 0xf6ead2, balc: 0xb98a55, costas: 'pao', mesas: 0 }, e: { n: 0 }, m: [['ementa', 5.2, 0]] },
  96: { u: 17.6, v: 'M2.4 -.3 D1.6 -.3 M2.4', cx: 'branco', l: ['placa', 3.8, .3], rev: [0xd9cdb6, 3.3], i: { chao: 0xd7cdbb, par: 0xf4e8d0, balc: 0xb98a55, costas: 'pao', mesas: 1 }, e: { n: 2, cad: 'mad' }, m: [['vaso', 13.6, .4]] },
  108: { u: 5, v: 'J1.6 -.5 E1.5 -.5 J1.6', cx: 'alu', mold: 0x7b1c22, l: ['placa', 3.2, .3], i: { chao: 0xc3bbac, par: 0xf2ece0, balc: 0xb5151f, costas: 'prat', lam: 1, mesas: 2 }, e: { n: 3, cad: 'verm', ps: 'verm' }, m: [['arca', 1.6, .4]] },
  // --- restaurantes vistos na rua
  7: { u: 1.95, v: 'W1.1', cx: 'verde', l: ['placa', 1.8, .3], i: { chao: 0x8e5b44, par: 0xf2e6cc, balc: 0x5f3d25, costas: 'prat', mesas: 1, luz: 'pend' }, e: { n: 0 }, m: [['ementa', 2.95, 0]] },
  12: { u: 8.05, h: 2.35, v: 'T2.4 -1.2 W1.15', cx: 'verde', mold: 0xd89c2e, l: ['placa', 2.8, .06], i: { chao: 0x8e5b44, par: 0xf4e7c8, balc: 0x6b4327, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 0 }, m: [['ementa', 8.65, 0]] },
  31: { u: 5.4, v: 'P1', cx: 'alu', l: ['caixa', 2.6, .16], i: { chao: 0xc9b7a6, par: 0xf1e2cf, balc: 0xb3202a, costas: 'prat', mesas: 1 }, e: { n: 2, cad: 'verm' }, m: [['ementa', 6.3, 0]] },
  58: { u: 2.55, v: 'W1 -.35 M2.2', cx: 'castC', l: ['placa', 2.4, .22], i: { chao: 0x9c5a44, par: 0xf4ead2, balc: 0x7a4c2a, costas: 'prat', mesas: 1, luz: 'pend' }, e: { n: 2, cad: 'mad' }, m: [['ementa', 4.72, 0]] },
  107: { u: 8.1, v: 'M2.4', cx: 'verde', l: ['caixa', 3, .3], i: { chao: 0xcabfa9, par: 0xf4e8c8, balc: 0x2f8f57, costas: 'prat', mesas: 2 }, e: { n: 2, cad: 'verm' }, m: [['ementa', 6.35, 0]] },
  // --- restaurantes por confirmar
  0: { u: 3.1, v: 'J1.2 -.5 Z1.5 -.5 J1.2', cx: 'madeira', mold: 0xb9b0a0, l: ['placa', 2.6, .26], i: { chao: 0x8e4f3a, par: 0xefe0c2, balc: 0x4f3220, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 3, cad: 'mad' }, m: [['barrica', 4.75, .5]] },
  6: { v: 'J1.4 -.45 W1.1 -.45 J1.4', cx: 'madeira', mold: 0xd89c2e, l: ['letras', 3.2, .3], i: { chao: 0x9c5a44, par: 0xf3e6c8, balc: 0x6b4327, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 5, cad: 'mad', ps: 'bege', d: 2.4 }, m: [['barrica', 5.9, .5], ['vaso', .7, .4]] },
  10: { v: 'F1 -.3 J1.5', cx: 'alu', l: ['caixa', 2.4, .16], i: { chao: 0xc6beb0, par: 0xf3eee2, balc: 0x7d5230, costas: 'prat', lam: 1, mesas: 1 }, e: { n: 2, cad: 'verm' }, m: [['carac', 3.95, 0]] },
  19: { v: 'M2 -.2 P1', cx: 'branco', t: ['braco', 'awnG', 1.2], l: ['caixa', 3, .1], i: { chao: 0xcfc0a4, par: 0xf4e2bf, balc: 0xb3202a, costas: 'prat', mesas: 2 }, e: { n: 2, cad: 'bca' }, m: [['ementa', 1.1, 0]] },
  23: { v: 'T2.3 -.25 E1.5', cx: 'verde', t: ['braco', 0x1f6a45, 1.4], l: ['caixa', 3, .1], i: { chao: 0xb58f66, par: 0xf0dfb4, balc: 0x7a4c2a, costas: 'prat', mesas: 2 }, e: { n: 3, cad: 'mad', ps: 'verde' }, m: [['ementa', 6.85, 0]] },
  26: { v: 'K1.9 -.25 P1', cx: 'alu', t: ['braco', 'awnO', 1.2], l: ['caixa', 3.1, .1], i: { chao: 0xcfcac0, par: 0xf8f0dc, balc: 0xd9a12e, costas: 'prat', lam: 1, mesas: 0 }, e: { n: 2, cad: 'verm' }, m: [['ementa', 6.1, 0], ['cavalete', 6.8, 1]] },
  42: { v: 'J1.5 -.3 P1.05', cx: 'branco', mold: 0xe3a6b4, l: ['placa', 2.5, .22], i: { chao: 0xd9cdb8, par: 0xf8ecec, balc: 0xe3a6b4, costas: 'prat', gel: 1, mesas: 1 }, e: { n: 2, cad: 'bca' }, m: [['cone', .6, .45], ['gelad', 4.35, 0]] },
  54: { v: 'T2.2 -.25 D1.6', cx: 'castC', t: ['capota', 0x7a4b25, 1], l: ['sanefa', 1.9, 0], i: { chao: 0xcdb48d, par: 0xf5e8cd, balc: 0xc6a476, costas: 'pao', mesas: 2, luz: 'pend' }, e: { n: 3, cad: 'rat', ps: 'bege' }, m: [] },
  56: { ed: 1335, ar: 0, u: 3.3, v: 'J1.6 -.35 P1', cx: 'verde', l: ['placa', 2.6, .22], i: { chao: 0xc6beb0, par: 0xf4efe2, balc: 0x2f7a43, costas: 'prat', mesas: 2 }, e: { n: 2, cad: 'bca' }, m: [['ementa', 5.35, 0]] },
  57: { v: 'J1.5 -.5 Z1.5', cx: 'madeira', mold: 0xb9b0a0, l: ['letras', 3, .26], i: { chao: 0x8e4f3a, par: 0xf1e2c2, balc: 0x5a3a24, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 0 }, m: [['ementa', 5.75, 0]] },
  68: { v: 'W1.1 -.45 J1.6', cx: 'madeira', mold: 0xd89c2e, l: ['placa', 2.4, .26], i: { chao: 0x9c5a44, par: 0xf4e7c8, balc: 0x6b4327, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 2, cad: 'mad' }, m: [['ementa', 3, 0]] },
  69: { v: 'J1.4 -.4 W1.1 -.4 J1.4', cx: 'verde', l: ['placa', 2.4, .26], i: { chao: 0x9c5a44, par: 0xf4e7c8, balc: 0x6b4327, costas: 'pao', mesas: 2, luz: 'pend' }, e: { n: 2, cad: 'mad' }, m: [] },
  74: { v: 'J.9 -.5 Z1.4 -.5 J.9', cx: 'madeira', l: ['placa', 2.3, .2], i: { chao: 0x7d4a38, par: 0xead9b8, balc: 0x4a2f1e, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 3, cad: 'mad' }, m: [['barrica', 4.7, .5]] },
  93: { v: 'T2.4 -.2 D1.7', cx: 'preto', l: ['letras', 3.2, .24], i: { chao: 0x8f7a62, par: 0xd9cbb2, balc: 0x3b2c22, costas: 'prat', mesas: 2, luz: 'pend' }, e: { n: 3, cad: 'preto', ps: 'preto' }, m: [['cavalete', 25, 1]] },
  94: { v: 'M2.4 -.2 P1', cx: 'branco', t: ['braco', 'awnR', 1.2], l: ['caixa', 3.2, .1], i: { chao: 0xcfc0a4, par: 0xf4e2bf, balc: 0x2f8f57, costas: 'prat', mesas: 1 }, e: { n: 2, cad: 'bca' }, m: [['ementa', 44.14, 0]] },
  99: { v: 'M2.2 -.2 E1.5', cx: 'preto', l: ['caixa', 3.2, .24], i: { chao: 0x54504c, par: 0x6d6864, balc: 0x23262a, costas: 'prat', mesas: 1, luz: 'pend' }, e: { n: 3, livre: 1, cad: 'preto', ps: 'preto', d: 2.3, piso: [14, 0xbdb8ae, 0, 9.1, 5.2] }, m: [['cavalete', 5.2, 1.1]] }
};

// ---------- medidas de uma frente: vãos, soleira e altura
const chaoEm = (f, u, d) => { const x = f.x(u, d), z = f.z(u, d); return Math.max(f.w.T0(x, z) + .09, f.w.H(x, z) + .015); };   // terreno ou calçada, o que ficar por cima
export function medida(f, s, top) {
  const K = CAFES[s[0]], J = []; let u = 0; for (const q of K.v.split(' ')) { if (q[0] === '-') { u += +q.slice(1); continue; } if (J.length && u === J.at(-1).b) u += .2; const l = +q.slice(1); J.push({ t: q[0], a: u, b: u + l }); u += l; }
  const c = clamp(K.u ?? s[5] / 10, Math.min(u / 2 + .2, f.L / 2), Math.max(f.L - u / 2 - .2, f.L / 2)); for (const j of J) { j.a += c - u / 2; j.b += c - u / 2; }
  const po = J.filter(j => 'PQDEWZF'.includes(j.t)), G = j => Math.max(f.gy(j.a), f.gy((j.a + j.b) / 2), f.gy(j.b)), N = Math.max((po.length ? Math.max(...po.map(G)) : f.gy(c)) + .04, ...(po.length ? po : J).map(j => chaoEm(f, (j.a + j.b) / 2, -.4) + .02)) + (K.deg || 0) * .16 + (K.alto || 0), y1 = Math.min(N + (K.h || 2.45), top - .22);
  for (const j of J) { const m = Math.min(f.gy(j.a), f.gy(j.b)); j.y1 = y1; j.y0 = { M: N + .42, T: Math.max(N + .06, m + .1), J: N + .95, K: N + 1.05 }[j.t] ?? N; if (j.y1 - j.y0 < .5) j.y1 = j.y0 + .5; }
  return { K, J, N, y1, a: J[0].a, b: J.at(-1).b, c };
}
export const furosDe = (f, s, top) => medida(f, s, top).J.map(j => ({ a: j.a, b: j.b, y0: j.t === 'M' || j.t === 'T' || j.t === 'J' || j.t === 'K' ? j.y0 : j.y0 - .05, y1: j.y1 }));

// ---------- peças
const lum = (w, c, l) => l ? [c[0], c[1], c[2], 1 - l] : c, texel = w => { const r = w.A.r.luzp; return { uv: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2] }; };
// caixa de dentro da sala, acesa pela luz dela
function cx(f, T, u0, u1, y0, y1, d0, d1, c, faces = 'ftlr', l = .8) {
  const g = f.g(T), e = texel(f.w), k = lum(f.w, c, l), P = (u, y, d) => [f.x(u, d), y, f.z(u, d)], q = (a, b, m, n, N) => g.quad(a, b, m, n, k, e, e, e, e, N);
  if (faces.includes('f')) q(P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), [f.nx, 0, f.nz]); if (faces.includes('t')) q(P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), [0, 1, 0]); if (faces.includes('b')) q(P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), [0, -1, 0]);
  if (faces.includes('l')) q(P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), [-f.dx, 0, -f.dz]); if (faces.includes('r')) q(P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), [f.dx, 0, f.dz]);
}
// superfície deitada (chão ou teto) com um desenho repetido de passo m
function deitado(f, T, it, u0, u1, d0, d1, y, c, m, l, ny = 1) { const w = f.w, g = f.g(T), r = w.A.r[it], P = (u, d) => [f.x(u, d), typeof y === 'function' ? y(d) : y, f.z(u, d)], nu = Math.max(1, Math.ceil((u1 - u0) / m)), nd = Math.max(1, Math.ceil((d1 - d0) / m)), k = lum(w, c, l); for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) { const a = lerp(u0, u1, i / nu), b = lerp(u0, u1, (i + 1) / nu), p = lerp(d0, d1, j / nd), q = lerp(d0, d1, (j + 1) / nd), e = (s, t) => ({ uv: [r[s ? 2 : 0], r[t ? 3 : 1]] }); ny > 0 ? g.quad(P(a, q), P(b, q), P(b, p), P(a, p), k, e(0, 0), e(1, 0), e(1, 1), e(0, 1), [0, 1, 0]) : g.quad(P(a, p), P(b, p), P(b, q), P(a, q), k, e(0, 0), e(1, 0), e(1, 1), e(0, 1), [0, -1, 0]); } }
const repete = (f, T, it, u0, u1, y0, y1, d, c, m, l) => { const n = Math.max(1, Math.round((u1 - u0) / m)); for (let i = 0; i < n; i++) f.cut(T, it, lerp(u0, u1, i / n), lerp(u0, u1, (i + 1) / n), y0, y1, d, c, l); };
export const vidro = (f, u0, u1, y0, y1, d) => (f.w.vidros ||= []).push([f.x(u0, d), y0, f.z(u0, d)], [f.x(u1, d), y0, f.z(u1, d)], [f.x(u1, d), y1, f.z(u1, d)], [f.x(u0, d), y1, f.z(u0, d)], [f.nx, 0, f.nz]);

// a sala que se vê pela montra: chão de ladrilho, balcão com vitrina, prateleiras, máquina de café, mesas, candeeiros e televisão
function sala(f, M, sem, funda) {
  const N0 = M.N, dec = (() => { let k = 0; for (let u = M.a - .5; u < M.b + .6; u += .5) for (let d = .6; d < Math.min(funda, 4.2); d += .4) k = Math.max(k, (chaoEm(f, u, -d) - N0) / d); return Math.min(k, .16); })(), piso = d => N0 - d * dec;   // d é negativo para dentro
  const { w } = f, DT = w.IT, FT = w.IT, k = M.K.i, H = (a, b = 0) => hash(sem + a * 1.7, b + 3.1), D = Math.min(funda, 4.2), A = Math.max(.14, M.a - (M.K.ml ?? .7)), B = Math.min(f.L - .14, M.b + .7), L = B - A, N = piso(-D + 1.4), T = M.y1 + .32, par = rgb(k.par), ch = rgb(k.chao), bal = rgb(k.balc), tet = rgb(0xf1ece0), esc = v => v.map(t => t * .5);
  // caixa da sala: abre em leque a partir dos vãos, para que nenhuma face fique de perfil mesmo atrás da parede (via-se um risco)
  const V1 = -.75, F1 = -.6, a0 = M.a - .01, b0_ = M.b + .01, y0 = N0 - .03, tt = M.y1 + .005, X = (u, y, d) => [f.x(u, d), y, f.z(u, d)];
  for (const [g, e, esb, m] of [[f.g(w.BT), E(0, .4), esc, .03], [f.g(DT), texel(w), c => lum(w, c, .85), 0]]) {
    const p = esb(par), t = esb(m ? par : tet), Q = (a, b, c, d, k, n) => g.quad(a, b, c, d, k, e, e, e, e, n), aa = A - m, bb = B + m, dd = -D - m, T1 = T + m;
    Q(X(aa, y0, dd), X(bb, y0, dd), X(bb, T1, dd), X(aa, T1, dd), p, [f.nx, 0, f.nz]); Q(X(aa, y0, V1), X(aa, y0, dd), X(aa, T1, dd), X(aa, T1, V1), p, [f.dx, 0, f.dz]); Q(X(bb, y0, dd), X(bb, y0, V1), X(bb, T1, V1), X(bb, T1, dd), p, [-f.dx, 0, -f.dz]);
    Q(X(a0 - m, y0, -.16), X(aa, y0, V1), X(aa, T1, V1), X(a0 - m, T1, -.16), p, [f.dx * .64, 0, f.dz * .64]); Q(X(bb, y0, V1), X(b0_ + m, y0, -.16), X(b0_ + m, T1, -.16), X(bb, T1, V1), p, [-f.dx * .64, 0, -f.dz * .64]);
    Q(X(aa, T1, dd), X(bb, T1, dd), X(bb, T1, V1), X(aa, T1, V1), t, [0, -1, 0]); Q(X(aa, T1, V1), X(bb, T1, V1), X(b0_, tt + m, -.16), X(a0, tt + m, -.16), t, [0, -1, 0]);
    if (m) Q(X(aa, y0, F1), X(bb, y0, F1), X(bb, y0, dd), X(aa, y0, dd), esb(ch), [0, 1, 0]);
  }
  deitado(f, FT, 'ladr', A, B, -D, F1, d => piso(d) + .005, ch, 1.35, .8); for (const j of M.J) if (!'MJK'.includes(j.t)) deitado(f, FT, 'ladr', j.a, j.b, F1, -.15, d => piso(d) + .005, ch, 1.35, .8);
  const esq = new Fac(w, [f.x(A, V1), f.z(A, V1)], [f.x(A, -D), f.z(A, -D)]), dir = new Fac(w, [f.x(B, -D), f.z(B, -D)], [f.x(B, V1), f.z(B, V1)]);
  for (const q of [esq, dir]) if (k.lam) repete(q, FT, 'azii', 0, q.L, N, N + 1.25, .008, W1, 1.25, .8); else q.cut(FT, 'luzp', 0, q.L, N, N + 1, .008, bal.map(v => v * .5 + .28), .75);
  if (k.lam) repete(f, DT, 'azii', A, B, N, N + 1.25, -D + .008, W1, 1.25, .85);
  // balcão ao fundo, do lado da porta que não tapa
  const s = H(1) < .5, cb = Math.min(L - .5, Math.max(2.1, L * .62)), b0 = s ? A + .1 : B - .1 - cb, b1 = b0 + cb, fr = -D + 1.72, tr = -D + 1.12, bolos = k.costas !== 'jornais';
  cx(f, FT, b0, b1, N, N + .66, tr, fr, bal, 'fl' + 'r'); cx(f, FT, b0 - .02, b1 + .02, N, N + .1, tr, fr + .01, PTO, 'f'); if (bolos) { const n = Math.max(1, Math.round((cb - .7) / 1.5)); for (let i = 0; i < n; i++) f.cut(DT, k.gel ? 'cuvetes' : 'bolos', lerp(b0, b1 - .7, i / n), lerp(b0, b1 - .7, (i + 1) / n), N + .66, N + 1.14, fr, W1, .95); cx(f, FT, b1 - .7, b1, N + .66, N + 1.14, tr, fr, bal, 'flr'); } else cx(f, FT, b0, b1, N + .66, N + 1.14, tr, fr, bal.map(v => v * .9), 'flr');
  cx(f, FT, b0 - .04, b1 + .04, N + 1.14, N + 1.18, tr - .04, fr + .05, rgb(0x55504a), 'ftlr');
  // costas do balcão: armário, prateleiras, máquina de café
  cx(f, FT, b0, b1, N, N + .95, -D, -D + .46, bal.map(v => v * .72), 'ft'); { const n = Math.max(1, Math.round(cb / 2.1)); for (let i = 0; i < n; i++) f.cut(DT, k.costas, lerp(b0 + .06, b1 - .06, i / n), lerp(b0 + .06, b1 - .06, (i + 1) / n), N + 1.34, Math.min(T - .12, N + 2.24), -D + .05, W1, .95); }
  if (k.costas !== 'jornais') { const m = b0 + cb * (s ? .24 : .7); cx(f, FT, m - .4, m + .4, N + .95, N + 1.42, -D + .06, -D + .5, rgb(0xa7adaf), 'tlr'); f.cut(FT, 'maqc', m - .4, m + .4, N + .95, N + 1.42, -D + .505, W1, .9); }
  // em cima do balcão: caixa registadora, torre de cerveja, campânula
  { const m = b1 - .36; cx(f, FT, m - .16, m + .16, N + 1.18, N + 1.4, tr + .1, tr + .42, PTO); const t = b0 + cb * .45, g = f.g(FT), e = texel(w); g.lathe(f.x(t, fr - .28), N + 1.18, f.z(t, fr - .28), [[.05, 0], [.035, .34], [0, .38]], 6, lum(w, rgb(0xd8c06a), .8), e); cx(f, FT, t - .03, t + .03, N + 1.36, N + 1.5, fr - .32, fr - .16, rgb(0xb3202a)); g.lathe(f.x(b0 + .35, fr - .3), N + 1.18, f.z(b0 + .35, fr - .3), [[.15, 0], [.15, .1], [.1, .19], [0, .23]], 8, lum(w, rgb(0xe6d9c0), .8), e); }
  // quem está ao balcão
  if (H(5) < .8) { const u = b0 + cb * (.3 + H(6) * .4), d = -D + .82, x = f.x(u, d), z = f.z(u, d), g = f.g(FT), e = texel(w), p = [rgb(0xf2f0ea), rgb(0x23262a), rgb(0xb3202a), rgb(0x3b5f86)][H(7) * 4 | 0], pe = [rgb(0xd9a582), rgb(0xc58d68), rgb(0xe6b999)][H(8) * 3 | 0], ca = [rgb(0x2a1f18), rgb(0x5a4030), rgb(0x8f8b86)][H(9) * 3 | 0]; g.lathe(x, N + .8, z, [[.17, 0], [.2, .38], [.21, .58], [.1, .68], [.055, .7]], 8, lum(w, p, .8), e); g.lathe(x, N + 1.49, z, [[.05, 0], [.095, .06], [.105, .15], [.08, .24], [0, .28]], 8, lum(w, pe, .8), e); g.lathe(x - f.nx * .015, N + 1.62, z - f.nz * .015, [[.112, 0], [.1, .11], [0, .17]], 8, lum(w, ca, .8), e); for (const o of [-.25, .25]) cx(f, FT, u + o - .045, u + o + .045, N + 1.08, N + 1.42, d - .05, d + .08, p, 'flr'); }
  // frigorífico, televisão, ementa, quadros
  const v0 = s ? b1 + .25 : A + .12, v1 = s ? B - .12 : b0 - .25; if (v1 - v0 > .6) { const u = s ? v1 - .64 : v0; cx(f, FT, u, u + .64, N, N + 1.92, -D, -D + .6, rgb(0xa51e26), 'lr'); f.cut(FT, 'frigo', u, u + .64, N, N + 1.92, -D + .6, W1, 1); if (v1 - v0 > 1.35) f.cut(FT, 'ementa', s ? u - .62 : u + .74, s ? u - .1 : u + 1.26, N + 1.3, N + 2.04, -D + .02, W1, .9); }
  { const q = s ? dir : esq, a = s ? 1.1 : q.L - 2, o = s ? esq : dir; if (q.L > 2.2) q.cut(FT, 'tvf', a, a + .92, N + 1.75, N + 2.28, .09, W1, 1); if (q.L > 3) q.cut(FT, 'quadr', s ? q.L - .85 : .2, s ? q.L - .2 : .85, N + 1.4, N + 1.87, .02, W1, .8); if (o.L > 1.2) o.cut(FT, 'quadr', o.L * .4, o.L * .4 + .7, N + 1.4, N + 1.9, .02, W1, .8); }
  // bancos ao balcão e mesas junto à montra
  if (D > 3) for (let i = 0; i < 3; i++) { const u = lerp(b0 + .5, b1 - .5, i / 2), g = f.g(FT); g.lathe(f.x(u, fr + .42), N, f.z(u, fr + .42), [[.17, 0], [.17, .02], [.025, .04], [.025, .68], [.17, .69], [.17, .75], [0, .76]], 7, lum(w, i % 2 ? bal : bal.map(v => v * .8), .75), texel(w)); }
  const jan = M.J.filter(j => 'MTJ'.includes(j.t)); for (let i = 0; i < k.mesas; i++) { const j = jan[i % Math.max(1, jan.length)], u = j ? lerp(j.a, j.b, jan.length < k.mesas ? (i + .5) / k.mesas : .5) : A + .6 + (L - 1.2) * i, d = -1.05 - H(i, 2) * .25; if (fr + .75 > d - .3 || M.J.some(q => !'MTJK'.includes(q.t) && u > q.a - .3 && u < q.b + .3)) continue; const g = f.g(FT), N = piso(d); g.lathe(f.x(u, d), N, f.z(u, d), [[.2, 0], [.2, .02], [.03, .04], [.03, .72], [.34, .73], [.34, .76], [0, .76]], 9, lum(w, bal, .75), texel(w)); for (const o of [-.62, .62]) cadeiraSala(f, u + o, d, N, o > 0 ? 1 : -1, bal.map(v => v * .85)); cx(f, FT, u - .05, u + .05, N + .76, N + .88, d - .04, d + .04, rgb(0xf1efe8)); }
  // luz: candeeiros pendentes ou calhas de luz branca
  if (k.luz === 'pend') for (let i = 0; i < 3; i++) { const u = lerp(b0 + .35, b1 - .35, i / 2), d = fr - .1, g = f.g(FT), x = f.x(u, d), z = f.z(u, d), e = texel(w); f.lines([u, N + 2.12, d], [u, T, d]); g.lathe(x, N + 1.88, z, [[.13, 0], [.05, .2], [0, .24]], 8, lum(w, rgb(0x2b2622), .3), e); g.lathe(x, N + 1.83, z, [[0, 0], [.06, .04], [.05, .1]], 6, lum(w, [1, .95, .8], 1), e); }
  else for (const d of [-1.3, -D + 1.2]) cx(f, FT, A + L * .2, B - L * .2, T - .06, T - .01, d - .07, d + .07, [1, 1, .97], 'fb', 1);
}
function cadeiraSala(f, u, d, N, s, c) { cx(f, FTde(f), u - .19, u + .19, N + .42, N + .46, d - .19, d + .19, c); cx(f, FTde(f), s > 0 ? u + .16 : u - .19, s > 0 ? u + .19 : u - .16, N + .46, N + .86, d - .19, d + .19, c); for (const a of [-.17, .14]) for (const b of [-.17, .14]) cx(f, FTde(f), u + a, u + a + .03, N, N + .42, d + b, d + b + .03, c, 'flr'); }
const FTde = f => f.w.IT;

// caixilho com vidro; as portas têm folha própria
function vaoCafe(f, j, M, col, mad) {
  const { w } = f, { DT, FT } = w, { a, b, y0, y1, t } = j, N = M.N, B = (u0, u1, p, q, d0 = -.15, d1 = -.09, c = col, F = 'ftblr') => f.box(DT, u0, u1, p, q, d0, d1, c, F), porta = !'MTJK'.includes(t), e = .055, tr = y1 - N > 2.42 ? N + 2.1 : 0, L = b - a;
  // lados do vão, de cal ou de pedra
  const k = M.K.mold ? rgb(M.K.mold) : C.brancoS, mv = k.map(v => v * .86); f.box(DT, a - .001, a, y0, y1, -.16, 0, mv, 'r'); f.box(DT, b, b + .001, y0, y1, -.16, 0, mv, 'l'); f.box(DT, a, b, y1, y1 + .001, -.16, 0, mv.map(v => v * .8), 'b');
  B(a, a + e, y0, y1); B(b - e, b, y0, y1); B(a, b, y1 - e, y1);
  if (!porta) {
    B(a, b, y0, y0 + e); f.box(FT, a - .06, b + .06, y0 - .05, y0, -.16, t === 'K' ? .34 : .06, t === 'K' ? rgb(0xc9c4b8) : PEDRA, 'ftblr'); const n = Math.max(1, Math.round(L / (t === 'J' ? .85 : 1.25))); for (let i = 1; i < n; i++) { const u = lerp(a, b, i / n); B(u - e / 2, u + e / 2, y0, y1); }
    if (t === 'K') { const m = lerp(a, b, .5); vidro(f, a + e, m, y0 + e, y1 - e, -.12); if (M.K.aba) { const c = rgb(M.K.aba), g = f.g(DT), pb = w.pb, P = (u, d, y) => [f.x(u, d), y, f.z(u, d)], h = y1 + .02, H = h + .3, A = P(a, .02, h), Z = P(b, .02, h), Y = P(b, .92, H), X = P(a, .92, H); g.quad(X, Y, Z, A, c, pb, pb, pb, pb, [0, 1, 0]); g.quad(A, Z, Y, X, c.map(v => v * .8), pb, pb, pb, pb, [0, -1, 0]); f.box(DT, a, b, H - .02, H + .03, .9, .94, BCO, 'ftblr'); for (const u of [a + .03, b - .03]) f.lines([u, y1 - .55, .02], [u, H - .01, .9]); } }
    else { if (t !== 'J' && y1 - y0 > 1.9) B(a, b, y1 - .5, y1 - .5 + e * .8); vidro(f, a + e, b - e, y0 + e, y1 - e, -.12); }
    return;
  }
  f.box(FT, a - .04, b + .04, Math.min(f.gy(a), f.gy(b)) - .2, N, -.2, .1, MARM, 'ftlr'); if (M.K.deg) f.box(FT, a - .2, b + .2, f.gy((a + b) / 2) - .2, N - .16, 0, .4, MARM, 'ftlr');
  const top = tr || y1 - e; if (tr) { B(a, b, tr, tr + e); if (mad && t !== 'P') f.plain(DT, a + e, b - e, tr + e, y1 - e, -.12, col.map(v => v * .8)); else vidro(f, a + e, b - e, tr + e, y1 - e, -.12); }
  // uma folha fechada, de vidro
  const folha = (p, q, pega) => { const s = .085; B(p, p + s, N, top, -.14, -.095); B(q - s, q, N, top, -.14, -.095); B(p, q, top - s, top, -.14, -.095); B(p, q, N, N + .24, -.14, -.095); vidro(f, p + s, q - s, N + .24, top - s, -.115); const h = pega > 0 ? q - s - .07 : p + s + .05; f.box(FT, h, h + .025, N + .95, N + 1.35, -.09, -.04, ALU, 'flrtb'); };
  // folha aberta para dentro, encostada ao lado do vão
  const aberta = (u, s, l, it, c) => { const q = s > 0 ? new Fac(w, [f.x(u, -.14), f.z(u, -.14)], [f.x(u + .1, -.14 - l), f.z(u + .1, -.14 - l)]) : new Fac(w, [f.x(u - .1, -.14 - l), f.z(u - .1, -.14 - l)], [f.x(u, -.14), f.z(u, -.14)]); if (it) { q.cut(DT, it, 0, q.L, N, top, .02, c, .25); q.cut(DT, it, 0, q.L, N, top, -.02, c, .25); } else { for (const [x0, x1, z0, z1] of [[0, .08, N, top], [q.L - .08, q.L, N, top], [0, q.L, top - .08, top], [0, q.L, N, N + .24]]) q.box(DT, x0, x1, z0, z1, -.02, .02, col, 'ftblr'); vidro(q, .08, q.L - .08, N + .24, top - .08, 0); } };
  const m = (a + b) / 2;
  if (t === 'P') { folha(a + e, b - e, 1); f.cut(FT, 'horas', m - .13, m + .09, N + 1.38, N + 1.68, -.093, W1); }
  else if (t === 'Q') aberta(a + e, 1, L - 2 * e, null);
  else if (t === 'D') { folha(a + e, m, 1); folha(m, b - e, -1); f.cut(FT, 'horas', m + .2, m + .42, N + 1.38, N + 1.68, -.093, W1); }
  else if (t === 'E') { folha(a + e, m, 1); aberta(b - e, -1, L / 2 - e, null); f.cut(FT, 'horas', a + .3, a + .52, N + 1.38, N + 1.68, -.093, W1); }
  else if (t === 'W') aberta(a + e, 1, L - 2 * e, 'door1', col);
  else if (t === 'Z') { aberta(a + e, 1, L / 2 - e, 'door1', col); aberta(b - e, -1, L / 2 - e, 'door1', col); }
  else if (t === 'F') f.cut(DT, 'fitas', a + e, b - e, N + .03, top - .02, -.07, W1);
}

// toldo de braços ou capota, com sanefa recortada
function toldoCafe(f, a, b, y, [tipo, cor, D]) {
  const { w } = f, { DT, FT } = w, risca = typeof cor === 'string' ? cor : null, c = risca ? W1 : rgb(cor), it = risca || 'awn', k = risca ? { awnR: rgb(0xc4202a), awnG: rgb(0x1f7a45), awnO: rgb(0xd9862e), awnA: W1 }[risca] : c.map(v => v * .94);
  if (tipo === 'pala') { f.box(w.BT, a, b, y - .1, y + .04, 0, D, c, 'ftblr'); return y - .1; }
  if (tipo === 'capota') {
    const n = 5, H = D * .82, y0 = y - H, g = f.g(DT), P = (u, i) => { const t = i / n * Math.PI / 2; return [f.x(u, .03 + Math.sin(t) * D), y0 + Math.cos(t) * H, f.z(u, .03 + Math.sin(t) * D)]; }, pb = w.pb, nn = i => { const t = (i + .5) / n * Math.PI / 2; return [f.nx * Math.sin(t), Math.cos(t), f.nz * Math.sin(t)]; };
    for (let i = 0; i < n; i++) { const m = i % 2 ? c : c.map(v => Math.min(1, v * 1.06)); g.quad(P(a, i + 1), P(b, i + 1), P(b, i), P(a, i), m, pb, pb, pb, pb, nn(i)); for (const [u, s] of [[a, -1], [b, 1]]) g.tri([f.x(u, .03), y0, f.z(u, .03)], P(u, i), P(u, i + 1), c.map(v => v * .85), pb, pb, pb, [f.dx * s, 0, f.dz * s]); }
    const m = Math.max(1, Math.round((b - a) / 1.4)); for (let i = 0; i < m; i++) f.cut(DT, 'sanefa', lerp(a, b, i / m), lerp(a, b, (i + 1) / m), y0 - .24, y0 + .01, D + .035, k); return y0 - .24;
  }
  const q = .2 + D * .22; toldo(f, a, b, y, D, c, q, it); f.box(DT, a - .03, b + .03, y - .05, y + .1, 0, .14, BCO, 'ftblr'); f.box(DT, a, b, y - q - .035, y - q + .02, D - .04, D + .01, BCO, 'ftb');
  const m = Math.max(1, Math.round((b - a) / 1.4)); if (!risca) for (let i = 0; i < m; i++) f.cut(DT, 'sanefa', lerp(a, b, i / m), lerp(a, b, (i + 1) / m), y - q - .27, y - q - .01, D + .012, k);
  for (const u of [a + .25, b - .25]) { const s = u < (a + b) / 2 ? 1 : -1; f.lines([u, y - .06, .1], [u + s * .32, y - q * .55, D * .5], [u + s * .32, y - q * .55, D * .5], [u, y - q - .02, D - .03]); f.lines([u + .02, y - .08, .1], [u + s * .32 + .02, y - q * .55 - .02, D * .5], [u + s * .32 + .02, y - q * .55 - .02, D * .5], [u + .02, y - q - .04, D - .03]); }
  return y - q - .27;
}

const luz = l => [1, 1, 1, 1 - l];   // quanto acende à noite
// letreiro: caixa de luz, placa, letras soltas, na sanefa do toldo ou bandeirola de topo
function letreiro(f, i, c, y, [tipo, lg, sobe], M, lim) {
  const { w } = f, k = 't' + i, r = w.S.r[k]; if (!r) return; const y0 = y + (sobe ?? .2), L = Math.min(lg, f.L - .4, tipo === 'sanefa' ? .235 * r.k : tipo === 'bandeira' ? 99 : Math.max(.2, lim - y0) * r.k), h = L / r.k, a = clamp(c - L / 2, .12, Math.max(.12, f.L - L - .12)), b = a + L, fora = M.K.t ? M.K.t[2] + (M.K.t[0] === 'capota' ? .055 : .03) : 0;
  if (tipo === 'placa' || tipo === 'letras') M.sig = [a, b, y0 - .04, y0 + h + (tipo === 'placa' ? .17 : .07)];   // por onde os cabos da parede não podem passar
  if (tipo === 'bandeira') { const q = [f.x(M.b + .25, .14), f.z(M.b + .25, .14)], p = [f.x(M.b + .25, .14 + L), f.z(M.b + .25, .14 + L)], y1 = M.y1 + .05; for (const [m, n] of [[q, p], [p, q]]) { const e = new Fac(w, m, n); e.sign(k, 0, L, y1, y1 + h, .055); e.box(w.DT, 0, L, y1 - .02, y1 + h + .02, 0, .05, BCO, 'ftblr'); } f.box(w.FT, M.b + .235, M.b + .265, y1 + h + .02, y1 + h + .05, 0, L * .8, PTO); return y1 + h; }
  if (tipo === 'caixa') { f.box(w.DT, a - .035, b + .035, y0 - .035, y0 + h + .035, 0, .17, ALU, 'ftblr'); f.sign(k, a, b, y0, y0 + h, .176, luz(.95)); f.box(w.FT, a + .1, b - .1, y0 + h + .035, y0 + h + .07, .02, .06, PTO, 'ft'); }
  else if (tipo === 'placa') { f.box(w.DT, a - .03, b + .03, y0 - .03, y0 + h + .03, 0, .05, MAD, 'ftblr'); f.sign(k, a, b, y0, y0 + h, .056, luz(.6)); for (const u of [lerp(a, b, .22), lerp(a, b, .78)]) { f.box(w.FT, u - .012, u + .012, y0 + h + .1, y0 + h + .12, 0, .34, PTO); f.box(w.FT, u - .06, u + .06, y0 + h + .04, y0 + h + .12, .26, .4, PTO); } }
  else f.sign(k, a, b, y0, y0 + h, tipo === 'sanefa' ? fora : .035, luz(tipo === 'sanefa' ? .3 : .4));
  return y0 + h;
}

// peças soltas junto à parede ou no passeio
function pecaCafe(f, [nome, u, d], N) {
  const { w } = f, { DT, FT } = w; if (u < .1 && d < .2 || u > f.L - .1 && d < .2) return; const x = f.x(u, d), z = f.z(u, d), y = w.H(x, z), pb = w.pb, g = FT.at(x, z), g0 = f.gy(clamp(u, .1, f.L - .1)), livre = d < .2 || !w.push(x, z, .2).n;
  if (!livre && d > .7) return;
  if (nome === 'ementa') { f.box(DT, u - .28, u + .28, g0 + 1.2, g0 + 1.98, 0, .035, MAD, 'ftblr'); f.cut(DT, 'ementa', u - .26, u + .26, g0 + 1.22, g0 + 1.96, .04, W1); }
  else if (nome === 'gelad') { f.box(DT, u - .25, u + .25, g0 + .98, g0 + 1.72, 0, .025, BCO, 'ftblr'); f.cut(DT, 'gelad', u - .24, u + .24, g0 + 1, g0 + 1.7, .03, W1); }
  else if (nome === 'carac') f.cut(DT, 'carac', u - .24, u + .24, g0 + 1.35, g0 + 1.66, -.105, W1);   // folha colada no vidro
  else if (nome === 'cavalete') { for (const s of [1, -1]) { const q = s > 0 ? new Fac(w, [f.x(u - .3, d), f.z(u - .3, d)], [f.x(u + .3, d), f.z(u + .3, d)]) : new Fac(w, [f.x(u + .3, d), f.z(u + .3, d)], [f.x(u - .3, d), f.z(u - .3, d)]), r = w.A.r.ementa, G = q.g(DT), P = (a, h, o) => [q.x(a, o), y + h, q.z(a, o)]; G.quad(P(0, .06, .22), P(.6, .06, .22), P(.6, .95, .02), P(0, .95, .02), W1, { uv: [r[0], r[1]] }, { uv: [r[2], r[1]] }, { uv: [r[2], r[3]] }, { uv: [r[0], r[3]] }, [q.nx * .97, .22, q.nz * .97]); } }
  else if (nome === 'arca') { g.box(x, y, z, 1.05, .86, .62, rgb(0xf3f5f6), pb, f.rot); g.box(x, y + .86, z, 1.09, .07, .66, rgb(0x2a6cc0), pb, f.rot); f.cut(FT, 'gelad', u - .24, u + .24, y + .1, y + .8, d + .315, W1); w.push && w.addEdge(f.x(u - .5, d), f.z(u - .5, d), f.x(u + .5, d), f.z(u + .5, d), y + .95, .31); }
  else if (nome === 'bolas') { for (const [o, c] of [[-.2, 0xc4202a], [.2, 0xe0b030]]) { const X = f.x(u + o, d), Z = f.z(u + o, d); g.box(X, y, Z, .3, .62, .3, rgb(c), pb, f.rot); g.lathe(X, y + .62, Z, [[.16, 0], [.19, .14], [.16, .3], [0, .34]], 8, rgb(0xcfe0e6), pb); g.lathe(X, y + .94, Z, [[.17, 0], [.1, .08], [0, .1]], 8, rgb(c), pb); } }
  else if (nome === 'cone') { g.lathe(x, y, z, [[.27, 0], [.27, .07], [.06, .1], [.07, .3], [.2, .98], [.22, 1.02], [.2, 1.05]], 10, rgb(0xd29a55), pb); for (const [o, r, h, c] of [[-.09, .15, 1.04, 0xf1a9b8], [.09, .15, 1.04, 0xf6ecd2], [0, .15, 1.24, 0x6b3f22]]) { const X = x + f.dx * o, Z = z + f.dz * o; g.lathe(X, y + h, Z, [[r * .7, 0], [r, r * .55], [r * .9, r * 1.15], [r * .5, r * 1.65], [0, r * 1.8]], 9, rgb(c), pb); } w.addEdge(x - .05, z, x + .05, z, y + 1.2, .26); }
  else if (nome === 'vaso') { g.box(x, y, z, .48, .44, .48, rgb(0x9a5a3c), pb, f.rot); const r = w.A.r.lfSm, c = rgb(0x7fa35a); for (let i = 0; i < 3; i++) { const a = f.rot + i * TAU / 6, X = Math.cos(a) * .42, Z = -Math.sin(a) * .42, n = [Math.sin(a) * .5, .85, Math.cos(a) * .5]; g.quad([x - X, y + .34, z - Z], [x + X, y + .34, z + Z], [x + X, y + 1.12, z + Z], [x - X, y + 1.12, z - Z], c, { uv: [r[0], r[1]] }, { uv: [r[2], r[1]] }, { uv: [r[2], r[3]] }, { uv: [r[0], r[3]] }, n); } }
  else if (nome === 'barrica') { g.lathe(x, y, z, [[.27, 0], [.35, .3], [.35, .6], [.27, .9], [.42, .92], [.42, .96], [0, .97]], 10, rgb(0x7a4c2a), pb); for (const h of [.2, .7]) g.lathe(x, y + h, z, [[.338, 0], [.348, .05]], 10, rgb(0x2b2d2e), pb); w.addEdge(x - .05, z, x + .05, z, y + .95, .36); }
  else if (nome === 'jornais') { g.box(x, y, z, .9, 1.45, .36, rgb(0x4c5356), pb, f.rot); f.cut(FT, 'jornais', u - .43, u + .43, y + .25, y + 1.42, d + .19, W1); w.addEdge(f.x(u - .4, d), f.z(u - .4, d), f.x(u + .4, d), f.z(u + .4, d), y + 1.5, .2); }
  else if (nome === 'bandeiras') for (const [o, c] of [[-.4, 0xc4122a], [.4, 0xf4f2ec]]) { const Y = g0 + 2.55; f.box(FT, u + o - .012, u + o + .012, Y - .02, Y + .02, 0, 1.15, ALU); const G = f.g(DT), k = rgb(c), P = (q, h) => [f.x(u + o + Math.sin(q * 5) * .05, q), h, f.z(u + o + Math.sin(q * 5) * .05, q)]; for (let i = 0; i < 3; i++) { const p = .25 + i * .3, q = p + .3; G.quad(P(p, Y - .62), P(q, Y - .62), P(q, Y), P(p, Y), k, pb, pb, pb, pb, [f.dx, 0, f.dz]); } }
}

// ---------- a frente inteira; devolve o espaço que ocupa na parede e os buracos
export function frenteCafe(w, f, s, top, B, lim = top - .2) {
  const M = medida(f, s, top), { K, J, N, y1, a, b } = M, i = s[0], col = CX[K.cx] || ALU, mad = K.cx === 'madeira' || K.cx === 'verde' || K.cx === 'castC'; M.K = K;
  // fundo livre atrás da parede
  let funda = 4.2; if (B?.P) { const x = f.x(M.c, -.05), z = f.z(M.c, -.05); B.P.forEach((p, n) => { const q = B.P[(n + 1) % B.P.length], ex = q[0] - p[0], ez = q[1] - p[1], den = -f.nx * ez + f.nz * ex; if (Math.abs(den) < 1e-6) return; const t = ((p[0] - x) * ez - (p[1] - z) * ex) / den, v = ((p[0] - x) * -f.nz - (p[1] - z) * -f.nx) / den; if (t > .2 && v > -.01 && v < 1.01) funda = Math.min(funda, t - .25); }); }
  if (K.mold) { const c = rgb(K.mold), l = .13; for (const j of J) { const y0 = 'MTJK'.includes(j.t) ? j.y0 - .05 : N; f.plain(w.DT, j.a - l, j.a, y0, y1 + l, .014, c); f.plain(w.DT, j.b, j.b + l, y0, y1 + l, .014, c); f.plain(w.DT, j.a, j.b, y1, y1 + l, .014, c); } }
  if (K.rev) { const [cor, alt, k = 14, mg = .45] = K.rev, u0 = Math.max(.02, a - mg), u1 = Math.min(f.L - .02, b + mg), t = alt ? N + alt : Math.min(top - .25, y1 + 1), g = Math.min(f.gy(u0), f.gy(u1)) - .3; pano(u0, u1, g, t, t, furosDe(f, s, top), (p, q, m0, m1, t0, t1) => f.wall(p, q, m0, m1, t0, t1, .016, rgb(cor), k, { u0: 0, seed: .4 })); for (let u = u0, L = [...J.filter(j => j.y0 < t && j.y1 > t), { a: u1, b: u1 }], n = 0; n < L.length; u = L[n++].b) if (L[n].a - u > .02) f.box(w.DT, u, L[n].a, t, t + .05, 0, .04, PEDRA, 'ftlr'); }
  if (!K.oca) { if (funda > 1.6) sala(f, M, i * 7.3 + 1, funda); for (const j of J) vaoCafe(f, j, M, col, mad); }   // oca: tem interior a sério
  let y = y1 + .06; if (K.t) { const yt = Math.min(top - .06, y1 + (K.t[0] === 'capota' ? .12 + K.t[2] * .82 : .34)), p = K.t[0] === 'capota' ? .12 : .3; const y0 = toldoCafe(f, Math.max(.05, a - p), Math.min(f.L - .05, b + p), yt, K.t); y = K.l?.[0] === 'sanefa' ? y0 + .005 : yt + .06; }
  if (K.l) letreiro(f, i, (a + b) / 2, y, K.l, M, lim);
  const da = J.find(j => !'MTJK'.includes(j.t)) || J[0], du = (da.a + da.b) / 2; f.box(w.FT, da.b + .2, da.b + .32, N + 2.05, N + 2.25, 0, .16, PTO); f.w.FT.at(f.x(da.b + .26, .1), f.z(da.b + .26, .1)).box(f.x(da.b + .26, .1), N + 1.93, f.z(da.b + .26, .1), .1, .12, .1, [1, .93, .75, 0], texel(w), f.rot); (w.luzCafe ||= []).push([f.x(M.c, 1.1), f.gy(M.c, 1.1), f.z(M.c, 1.1), Math.max(3, (b - a) * .75 + 1.4)]);
  w.shopAt.push({ i, text: s[1], type: s[2], f, u: M.c, a, b, x: f.x(du, 1.1), z: f.z(du, 1.1), h: Math.atan2(-f.nx, -f.nz), y: f.gy(du) + .02, cafe: K, N, J, funda, sig: M.sig }); return [a, b, furosDe(f, s, top)];
}

// quiosque solto no largo: quatro paredes, com a frente dele no primeiro lado; devolve as paredes
export function quiosqueCafe(w, i, x, z, a, L, D, h, cor) {
  const S = Math.sin(a), K = Math.cos(a), y = w.H(x, z), pt = (u, d) => [x + u * K + d * S, z - u * S + d * K], P = [pt(-L / 2, D / 2), pt(L / 2, D / 2), pt(L / 2, -D / 2), pt(-L / 2, -D / 2)], F = P.map((p, n) => new Fac(w, p, P[(n + 1) % 4])), s = [i, ...w.T.shops[i]], top = y + h;
  F.forEach((f, n) => { pano(0, f.L, y - .4, top, top, n ? [] : furosDe(f, s, top), (u0, u1, m0, m1, t0, t1) => f.wall(u0, u1, m0, m1, t0, t1, 0, cor, 14, { u0: 0, seed: .3 })); w.addEdge(...f.p, ...f.q, top); });
  frenteCafe(w, F[0], s, top, { P }, top - .1); return F;
}

// ---------- esplanadas
const CADEIRA = { alu: [ALU, rgb(0xc7cccd)], verm: [rgb(0xb5202c), rgb(0xb5202c)], bca: [BCO, BCO], mad: [MAD, rgb(0x9a6a3c)], preto: [PTO, rgb(0x33373a)], rat: [rgb(0x3a2d24), rgb(0x5b4636)] }, PS = { verm: rgb(0xc4122a), bege: rgb(0xe9dfc8), preto: rgb(0x2a2c2e), verde: rgb(0x1f6a45), bco: rgb(0xf2efe6) };
export function cadeiraRua(w, x, z, a, tipo, y = w.H(x, z)) { const [fe, as] = CADEIRA[tipo] || CADEIRA.alu, g = w.FT.at(x, z), pb = w.pb, c = Math.cos(a), s = Math.sin(a), P = (u, d) => [x + u * c + d * s, z - u * s + d * c], bx = (u, d, y0, L, h, D, k) => { const [X, Z] = P(u, d); g.box(X, y + y0, Z, L, h, D, k, pb, a); }; bx(0, 0, .43, .43, .035, .42, as); for (const h of [.56, .7, .84]) bx(0, -.2, h, .42, .085, .025, as); for (const u of [-.2, .2]) { bx(u, -.2, 0, .028, .93, .028, fe); bx(u, .18, 0, .028, .66, .028, fe); bx(u, 0, .64, .04, .025, .42, fe); } }
export function mesaRua(w, x, z, a, tipo, n = 3) {
  const y = w.H(x, z), g = w.FT.at(x, z), pb = w.pb, [fe, as] = CADEIRA[tipo] || CADEIRA.alu, qd = tipo === 'bca' || tipo === 'mad' || tipo === 'rat'; g.lathe(x, y, z, [[.23, 0], [.2, .03], [.03, .05], [.03, .7]], 7, fe, pb); if (qd) g.box(x, y + .7, z, .7, .035, .7, tipo === 'rat' ? rgb(0x8f7a62) : as, pb, a); else g.lathe(x, y + .7, z, [[.36, 0], [.37, .015], [.36, .03], [0, .03]], 12, as, pb);
  const h = hash(x, z); if (h < .7) { g.lathe(x + .1, y + .735, z - .06, [[.05, 0], [.055, .012], [.03, .014], [.034, .05], [0, .045]], 7, W1, pb); g.box(x - .12, y + .735, z + .1, .1, .1, .05, rgb(0xb3202a), pb, a); } if (h < .4) g.lathe(x - .05, y + .735, z - .16, [[.03, 0], [.034, .13], [0, .12]], 7, rgb(0xe0b040), pb);
  for (let i = 0; i < n; i++) { const b = a + i * TAU / n + (qd && n === 4 ? 0 : .5), X = x + Math.sin(b) * .72, Z = z + Math.cos(b) * .72; if (w.push(X, Z, .22).n) continue; w.chairs.push([X, Z, b + Math.PI]); cadeiraRua(w, X, Z, b + Math.PI, tipo, y); }
}
// cobertura leve sobre a esplanada: prumos, lona, resguardos de vidro e luzes penduradas
function coberta(w, f, [u0, u1, d0, d1], K) {
  const P = (u, d) => [f.x(u, d), f.z(u, d)], y = Math.max(...[[u0, d0], [u1, d0], [u0, d1], [u1, d1]].map(q => w.H(...P(...q)))), T = y + 2.75, n = Math.max(1, Math.round((u1 - u0) / 2.9)), g = f.g(w.DT), pb = w.pb, L = rgb(0x3a3d40), Q = (u, d, h) => [f.x(u, d), h, f.z(u, d)];
  for (let i = 0; i <= n; i++) for (const d of [d0, d1]) { const [x, z] = P(lerp(u0, u1, i / n), d), h = w.H(x, z); w.DT.at(x, z).box(x, h - .05, z, .09, T - h + (d === d0 ? .32 : .05), .09, PTO, pb, f.rot); w.addEdge(x - .04, z, x + .04, z, T, .06); }
  g.quad(Q(u0 - .1, d1 + .12, T), Q(u1 + .1, d1 + .12, T), Q(u1 + .1, d0 - .05, T + .32), Q(u0 - .1, d0 - .05, T + .32), L, pb, pb, pb, pb, [0, 1, 0]); f.box(w.DT, u0 - .1, u1 + .1, T - .14, T + .02, d1 + .08, d1 + .13, PTO, 'ftblr'); for (const u of [u0 - .1, u1 + .1]) g.quad(Q(u, d0, T - .02), Q(u, d1 + .12, T - .14), Q(u, d1 + .12, T), Q(u, d0, T + .32), PTO, pb, pb, pb, pb, [f.dx, 0, f.dz]);
  // resguardos: vidro baixo dos lados e à frente, com uma entrada
  const lado = (p, q) => { const e = new Fac(w, P(...p), P(...q)), m = Math.max(1, Math.round(e.L / 1.45)); for (let i = 0; i < m; i++) { const a = e.L * i / m + .05, b = e.L * (i + 1) / m - .05, h = Math.min(e.gy(a, 0), e.gy(b, 0)); vidro(e, a, b, h + .12, h + 1.3, 0); for (const t of [h + .08, h + 1.3]) e.box(w.FT, a, b, t, t + .04, -.02, .02, ALU, 'ftb'); e.box(w.FT, a - .02, a + .01, h, h + 1.34, -.02, .02, ALU, 'flr'); e.box(w.FT, b - .01, b + .02, h, h + 1.34, -.02, .02, ALU, 'flr'); } w.addEdge(...e.p, ...e.q, w.H(...e.p) + 1.3, .05); };
  const m = lerp(u0, u1, .5); lado([u0, d0], [u0, d1]); lado([u1, d1], [u1, d0]); lado([u0, d1], [m - .9, d1]); lado([m + .9, d1], [u1, d1]);
  for (const d of [lerp(d0, d1, .33), lerp(d0, d1, .7)]) { const k = 9; for (let i = 0; i < k; i++) { const s = t => T + .05 - Math.sin(((t * 3) % 1) * Math.PI) * .2, a = i / k, b = (i + 1) / k; f.lines([lerp(u0, u1, a), s(a), d], [lerp(u0, u1, b), s(b), d]); w.FT.at(...P(lerp(u0, u1, a), d)).box(f.x(lerp(u0, u1, a), d), s(a) - .07, f.z(lerp(u0, u1, a), d), .05, .06, .05, [1, .92, .7, 0], texel(w)); } }
}
export function esplanadaCafe(w, s, perto) {
  const K = s.cafe, e = K.e || { n: 0 }, f = s.f, D = e.d || 1.75, pis = (x, z) => w.onPav(x, z) || e.livre && !w.naRua(x, z, .5), liga = (u, d) => { for (let q = .7; q < d; q += .5) if (!pis(f.x(u, q), f.z(u, q))) return false; return true; }, ok = (x, z, r = .8) => pis(x, z) && !w.naRua(x, z, 1) && !w.push(x, z, r).n && !perto(x, z, e.guarda ? .6 : .9), W = e.coberta; w.seats ||= [];
  for (const p of K.m || []) pecaCafe(f, p, s.N);
  if (W) { const [u0, u1, d0, d1] = W, P = [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => [f.x(u, d), f.z(u, d)]); if (P.every(p => !w.push(...p, .1).n)) { coberta(w, f, W, K);  let k = 0; for (const d of [lerp(d0, d1, .27), lerp(d0, d1, .74)]) for (let i = 0; i < 3 && k < e.n; i++) { const u = lerp(u0 + 1.15, u1 - 1.15, (i + (d > lerp(d0, d1, .5) ? .0 : .0)) / 2), x = f.x(u, d), z = f.z(u, d); if (d > lerp(d0, d1, .5) && i === 1 || w.push(x, z, .6).n || perto(x, z, .7)) continue; mesaRua(w, x, z, hash(x, z) * 6, e.cad, 4); w.seats.push([x, z]); k++; } return; } }
  const porta = u => w.soleiras.some(q => q[0] === f && u + .85 > q[1] && u - .85 < q[2]);   // portas dos vizinhos na mesma parede
  if (!e.n) return; const m = (s.a + s.b) / 2, du = (s.x - f.p[0]) * f.dx + (s.z - f.p[1]) * f.dz, us = []; for (let i = 0; i < 9; i++) { const u = m + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (e.s || 2.35), o = e.guarda ? -.3 : 2.6; if (u > s.a - o && u < s.b + o) us.push(u); } let k = 0; const feitas = [];
  for (const d0 of e.guarda ? [D, D - .35] : [D, D - .5, D + 1.9]) for (const u of us) { if (k >= e.n) break; if (Math.abs(u - du) < 1.25 && (d0 < 2.6 || e.eixo) || d0 < 2.6 && porta(u)) continue; const x = f.x(u, d0), z = f.z(u, d0); if (feitas.some(q => Math.hypot(q[0] - x, q[1] - z) < (e.s || 2.35) - .25) || !ok(x, z) || !liga(u, d0 + .8)) continue; mesaRua(w, x, z, e.cad === 'bca' || e.cad === 'mad' || e.cad === 'rat' ? f.rot : hash(x, z) * 6, e.cad, e.cad === 'mad' ? 4 : 3); if (e.ps && d0 > (K.t ? K.t[2] + 1.3 : 1.6)) w.parasol(x, z, f.rot, PS[e.ps], e.ps === 'verm'); w.seats.push([x, z]); feitas.push([x, z, u, d0]); k++; }
  // passeio estreito: mesa encostada à parede com duas cadeiras ao lado
  if (!k) { const L = []; for (let u = Math.max(.75, s.a - 2.4); u <= Math.min(f.L - .75, s.b + 2.4); u += .15) L.push(u); L.sort((p, q) => Math.abs(p - du) - Math.abs(q - du));
    for (const u of L) { if (k >= Math.min(2, e.n) || Math.abs(u - du) < 1.45 || porta(u) || (K.m || []).some(p => p[2] > .2 && Math.abs(p[1] - u) < 1.25)) continue; const x = f.x(u, .5), z = f.z(u, .5); if (feitas.some(q => Math.abs(q[2] - u) < 2.2) || !pis(x, z) || !pis(f.x(u, .95), f.z(u, .95)) || w.naRua(x, z, .4) || perto(x, z, .7) || w.push(f.x(u, .62), f.z(u, .62), .55).n || [-.72, .72].some(o => w.push(f.x(u + o, .5), f.z(u + o, .5), .25).n)) continue; mesaRua(w, x, z, Math.atan2(f.dx, f.dz) - .5, e.cad, 2); w.seats.push([x, z]); feitas.push([x, z, u, .5]); k++; } }
  // resguardo à volta das mesas: grade ou floreiras
  if (e.guarda && feitas.length && feitas[0][3] > 1) { const u0 = Math.min(...feitas.map(q => q[2])) - 1.15, u1 = Math.max(...feitas.map(q => q[2])) + 1.15, d1 = Math.max(...feitas.map(q => q[3])) + .85, cor = rgb(e.guarda[1]), P = (u, d) => [f.x(u, d), f.z(u, d)], R = [[P(u0, .5), P(u0, d1)], [P(u0, d1), P(du - .8, d1)], [P(du + .8, d1), P(u1, d1)], [P(u1, d1), P(u1, .5)]]; for (const [p, q] of R) if (Math.hypot(q[0] - p[0], q[1] - p[1]) > .5 && pis(...p) && pis(...q)) { w.railRun(...p, ...q, 0, .98, 'rail2', 1.1, cor); w.addEdge(...p, ...q, Math.max(w.H(...p), w.H(...q)) + 1, .05); } }
}

// ---------- vidro: uma só malha por quadrícula, com um reflexo fingido do céu e das casas em frente
export function vidros(w) {
  const V = w.vidros || []; if (!V.length) return; const m = w.mVidro = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { n: U.night }, vertexShader: 'varying vec3 vP,vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP,vN;uniform float n;void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);float c=dot(V,N);if(c<0.){N=-N;c=-c;}vec3 R=reflect(-V,N);float a=atan(R.x,R.z),y=R.y,k=fract(a*2.3),t=.17+.09*step(.4,k)+.06*step(.75,fract(a*4.1));
      vec3 ceu=mix(vec3(.86,.91,.96),vec3(.34,.56,.90),smoothstep(.12,.75,y)),casa=mix(vec3(.90,.88,.83),vec3(.62,.60,.57),step(.72,fract(a*11.))*step(.03,y)*step(y,t*.7)),chao=vec3(.52,.49,.45),q=mix(chao,mix(casa,ceu,smoothstep(t-.01,t+.01,y)),smoothstep(-.02,.02,y));
      float f=.13+.6*pow(1.-c,2.6);q*=1.-.93*n;float r=fract((vP.x+vP.z)*.9+vP.y*.55);f+=.05*smoothstep(.0,.08,r)*smoothstep(.34,.26,r);gl_FragColor=vec4(q,f*(1.-.35*n));\n#include <colorspace_fragment>\n}` });
  const Q = new Map(); for (let i = 0; i < V.length; i += 5) { const k = Math.floor(V[i][0] / 150) + ',' + Math.floor(V[i][2] / 150); (Q.get(k) || Q.set(k, []).get(k)).push(i); }
  for (const L of Q.values()) { const p = [], n = [], id = []; L.forEach((i, j) => { for (let k = 0; k < 4; k++) { p.push(...V[i + k]); n.push(...V[i + 4]); } id.push(j * 4, j * 4 + 1, j * 4 + 2, j * 4, j * 4 + 2, j * 4 + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(id); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.renderOrder = 7; o.userData.far = 170; w.cull.push(o); w.group.add(o); }
}
