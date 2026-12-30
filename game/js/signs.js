import { hash } from './util.js';
import { GRAFITIS } from './grafitis.js';
import { RISCOS } from './riscosposto.js';

// Letreiros: nomes reais das casas de Campo Maior, escritos em letra simples e em cores próximas das que se veem na rua.
const P = {
  r: [['#7a1f1c', '#f6e7c4', 'e'], ['#2a2725', '#e9c46a', 'e'], ['#f6f1e4', '#8a1f1b', 'e'], ['#1f3d2b', '#f3e6c8', 'e'], ['#efe3c8', '#4a2c17', 't'], ['#fbfaf6', '#20405f', 't']],
  c: [['#c4122a', '#ffffff', 's'], ['#3a2216', '#f0d9a8', 'e'], ['#f8f4ea', '#c4122a', 's'], ['#23211f', '#f4f0e6', 't'], ['#f2c84b', '#4a2210', 't']],
  l: [['#ffffff', '#1d3f8c', 's'], ['#22313f', '#ffffff', 't'], ['#f5f2ea', '#a6213a', 'e'], ['#2a6f5e', '#ffffff', 't'], ['#f2c230', '#1d1d1d', 's'], ['#ece8df', '#33302b', 'e'], ['#8c2f5e', '#ffffff', 't']],
  s: [['#ffffff', '#2b2f33', 's'], ['#1d4f91', '#ffffff', 's'], ['#e9ecee', '#1b5e8a', 't'], ['#30373c', '#ffffff', 't'], ['#f7f6f2', '#2f6a45', 't']],
  o: [['#f1c40f', '#1b1b1b', 's'], ['#1c2b3a', '#ffffff', 's'], ['#c0392b', '#ffffff', 's']], m: [['#c8202a', '#ffffff', 's'], ['#1f7a3a', '#ffffff', 's'], ['#f7c21a', '#b3121f', 's']],
  b: [['#0b5fa5', '#ffffff', 's']], f: [['#ffffff', '#0a8f3c', 's']], q: [['#c4122a', '#ffffff', 's']], g: [['#2e7d32', '#fff7d6', 't']]
};
const cruz = (c, w, h) => { c.fillStyle = '#0a9c43'; const s = h * .7, y = h * .15, x = h * .2; c.fillRect(x + s * .33, y, s * .34, s); c.fillRect(x, y + s * .33, s, s * .34); };
// Desenhos simples ao lado do nome: chávena, espiga, fatia de piza e talheres.
const copo = (c, w, h, k) => { const s = h * .62, x = h * .16, y = h * .3; c.fillStyle = c.strokeStyle = k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y); c.quadraticCurveTo(x + s * .96, y + s * .62, x + s * .66, y + s * .68); c.lineTo(x + s * .34, y + s * .68); c.quadraticCurveTo(x + s * .04, y + s * .62, x, y); c.fill(); c.lineWidth = h * .055; c.beginPath(); c.arc(x + s * 1.02, y + s * .24, s * .17, -1.5, 1.7); c.stroke(); c.beginPath(); c.ellipse(x + s * .5, y + s * .8, s * .62, s * .07, 0, 0, 7); c.fill(); c.lineWidth = h * .04; for (const o of [.32, .62]) { c.beginPath(); c.moveTo(x + s * o, y - h * .05); c.bezierCurveTo(x + s * (o - .13), y - h * .11, x + s * (o + .15), y - h * .16, x + s * o, y - h * .22); c.stroke(); } };
const espiga = (c, w, h, k) => { const x = h * .5; c.strokeStyle = c.fillStyle = k; c.lineWidth = h * .035; c.beginPath(); c.moveTo(x, h * .9); c.lineTo(x, h * .2); c.stroke(); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { c.save(); c.translate(x + s * h * .1, h * (.24 + i * .09)); c.rotate(s * .55); c.beginPath(); c.ellipse(0, 0, h * .045, h * .1, 0, 0, 7); c.fill(); c.restore(); } };
const fatia = (c, w, h, k) => { const x = h * .5; c.fillStyle = '#e9b049'; c.beginPath(); c.moveTo(x, h * .88); c.lineTo(x - h * .32, h * .24); c.quadraticCurveTo(x, h * .08, x + h * .32, h * .24); c.fill(); c.strokeStyle = '#a9652a'; c.lineWidth = h * .08; c.beginPath(); c.moveTo(x - h * .33, h * .24); c.quadraticCurveTo(x, h * .08, x + h * .33, h * .24); c.stroke(); c.fillStyle = '#b3202a'; for (const [a, b] of [[-.12, .34], [.13, .37], [0, .56]]) { c.beginPath(); c.arc(x + h * a, h * b, h * .065, 0, 7); c.fill(); } };
const talher = (c, w, h, k) => { const x = h * .36, X = h * .64; c.strokeStyle = c.fillStyle = k; c.lineWidth = h * .055; c.beginPath(); c.moveTo(x, h * .9); c.lineTo(x, h * .42); c.stroke(); c.lineWidth = h * .035; for (const o of [-.08, 0, .08]) { c.beginPath(); c.moveTo(x + h * o, h * .14); c.lineTo(x + h * o, h * .42); c.stroke(); } c.beginPath(); c.arc(x, h * .4, h * .095, 0, 3.15); c.fill(); c.lineWidth = h * .055; c.beginPath(); c.moveTo(X, h * .9); c.lineTo(X, h * .5); c.stroke(); c.beginPath(); c.moveTo(X - h * .03, h * .54); c.lineTo(X - h * .03, h * .12); c.quadraticCurveTo(X + h * .13, h * .2, X + h * .09, h * .54); c.fill(); };
// Cafés e restaurantes: letreiro maior, em duas linhas. Sem fundo (bg vazio), são letras soltas na parede.
const G = (t, sub, bg, fg, f = 's', o = {}) => ({ t, sub, bg, fg, f, w: 460, h: 88, ...o }), ic = pre => ({ pre, x0: 84 });
// Café Fidalgo: a primeira palavra fina e o nome a cheio, como nos toldos; o painel turístico é um esboço do que está ao canto
const doisPesos = (a, b) => (c, w, h, k) => { c.fillStyle = k; c.textBaseline = 'middle'; c.textAlign = 'left'; const F = 'Arial,Helvetica,sans-serif', mede = s => { c.font = `${s * .84}px ${F}`; const x = c.measureText(a + ' ').width; c.font = `bold ${s}px ${F}`; return [x, c.measureText(b).width]; }; let s = h * .92, m = mede(s); while (m[0] + m[1] > w * .97) m = mede(s *= .96); const x = w - m[0] - m[1] - 2; c.font = `${s * .84}px ${F}`; c.fillText(a, x, h * .55); c.font = `bold ${s}px ${F}`; c.fillText(b, x + m[0], h * .54); };
const painel = (c, w, h) => { for (const [x, k] of [[14, '#7fa3b8'], [66, '#b8323c'], [118, '#d9d8d2']]) { c.fillStyle = k; c.fillRect(x, 12, 26, 14); } c.fillStyle = '#5b5f63'; c.fillRect(8, 42, w - 16, 1.5); c.fillStyle = '#eceae4'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = 'bold 15px Arial,sans-serif'; c.fillText('Mosteiro da', 10, 58); c.fillText('N.ª Conceição', 20, 77); c.fillRect(w - 32, 56, 20, 20); };
const seta = a => (c, w, h) => { c.fillStyle = '#eceae4'; c.beginPath(); c.arc(w / 2, h / 2, w * .46, 0, 7); c.fill(); c.translate(w / 2, h / 2); c.rotate(a); c.strokeStyle = '#15171a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -8); c.moveTo(-6, -2); c.lineTo(0, -8); c.lineTo(6, -2); c.stroke(); };
const CASA = {
  'Pastelaria Periquito': G('Pastelaria Periquito', '', '', '#efe4cc', 'e', { h: 46 }), 'Julius Bar': G('Julius', 'BAR', '', '#ecd9ac', 'e'), 'Manuela Receitas com Amor': G('Manuela, receitas com amor', '', '', '#fdf3f1', 'e', { st: 'italic bold', h: 46 }), 'Coffee Queen': G('COFFEE QUEEN · GELATARIA', '', '', '#ecd9ac', 'e', { h: 46 }),
  'Churraria O Galhetas': G('O Galhetas', 'CHURRARIA', '#f4f2ec', '#a8202a', 't'), 'Bar Fantástico': G('Fantástico', 'BAR', '#1f4a33', '#f3e3b0', 'e'), 'Tavares Bar Terraza': G('Tavares', 'BAR TERRAZA', '#c4122a', '#ffffff', 't', ic(copo)), 'Tallentus Kafe Bar': G('TALLENTUS', 'KAFE BAR', '#17191b', '#e9b949', 't'),
  'Pastelaria Ibérica': G('ibérica', 'PASTELARIA', '#ecebe8', '#474b50', 's', { w: 206, h: 96, st: '' }), 'Vila Bar': G('VILA BAR', 'CAFÉ', '#1f5b3a', '#ffffff', 's', ic(copo)), 'Cafetaria J': G('CAFETARIA J', '', '#e2d9c6', '#35373a', 's', { w: 330, h: 52, st: '' }), 'Quiosque D. João I': G('Quiosque D. João I', 'CAFÉ · JORNAIS · REVISTAS', '#1d4f91', '#ffffff', 't'),
  'Sabores do Ti Pereira': G('Sabores do Ti Pereira', 'PÃO · BOLOS', '#f3e3c3', '#6b3a17', 'e', ic(espiga)), 'Casa do Benfica': G('CASA DO BENFICA', 'EM CAMPO MAIOR', '', '#b81324', 's'), 'Bar dos Bombeiros': G('BAR DOS BOMBEIROS', '', '#b5151f', '#ffffff', 's', { h: 64 }),
  'Plano B': G('PLANO B', 'RESTAURANTE', '#23402f', '#f0e6c8', 't'), 'Restaurante Trindade': G('Trindade', 'RESTAURANTE', '#23402f', '#f3d98a', 'e'), 'Super Doner Kebab': G('SUPER DONER KEBAB', '', '#f2c230', '#b3121f', 'b', { st: '', h: 72 }), 'À do Toni': G('À do Toni', 'MERCEARIA', '#f3ead6', '#6b2a1c', 'e'), 'Pizzaria Sabor Brazil': G('Sabor Brazil', 'PIZZARIA', '#1f8a4a', '#ffe34d', 't', ic(fatia)),
  'Cervejaria Bom Ambiente': G('Cervejaria BOM AMBIENTE', '', '', '#5a4a34', 't', { h: 46 }), 'Pizaria Cardoso': G('PIZARIA CARDOSO', '', '', '#a01f26', 't', { w: 330, h: 46 }), "Germano's Bar": G("Germano's Bar", '', '', '#4a4a48', 't', { w: 300, h: 46, st: '' }),
  'Grab & Go': G('Grab & Go', 'FOOD / DRINKS', '#e2602a', '#ffffff', 't', { w: 460, h: 110 }), 'Perinuga': G('PERINUGA', 'Café Concerto', '#e6e9f0', '#3b56b8', 'b', { st: '', w: 340, h: 96 }),
  'Taberna O Ministro': G('O Ministro', 'TABERNA', '#3a2112', '#f1d9a6', 'e'), 'Raízes do Alentejo': G('Raízes do Alentejo', 'RESTAURANTE', '', '#7a3a1c', 'e'), 'Petiscos do Bairro': G('Petiscos do Bairro', '', '#8a1f1b', '#f6e7c4', 'e', { h: 64 }), 'Pizzaria Lagartini': G('Lagartini', 'PIZZARIA', '#1f7a3a', '#ffffff', 't', ic(fatia)), 'Pantanal Grill': G('Pantanal', 'GRILL', '#1f3d2b', '#f2b632', 'e'),
  'Frangos da Vila': G('Frangos da Vila', 'CHURRASQUEIRA', '#f2b632', '#8a1f1b', 't', ic(talher)), 'Hospedaria Jardim': G('Jardim', 'GELATARIA · HOSPEDARIA', '#fbf0ee', '#a83b5a', 'e', { st: 'italic bold' }), 'Palacete Encanto Maior': G('Encanto Maior', 'PALACETE', '', '#f3e2c0', 'e', { st: 'italic bold', h: 52 }), 'Restaurante Primavera': G('Primavera', 'RESTAURANTE', '#f8f4ea', '#2f7a43', 't'), 'Restaurante O Faisão': G('O Faisão', 'RESTAURANTE', '', '#5a2a17', 'e'),
  'Pastelaria Fortaleza': G('Pastelaria Fortaleza', '', '', '#5a3418', 'e', { h: 46 }), 'Pastelaria Gulbenkian': G('GULBENKIAN', '', '', '#5a3418', 't', { w: 330, h: 46 }), 'Azeitona Tapas Bar': G('Azeitona', 'TAPAS · BAR', '#4d5a2b', '#f3ecd0', 'e', { st: 'italic bold' }), 'Quiosque O Badalo': G('O Badalo', 'QUIOSQUE · CAFÉ', '#b8182a', '#ffffff', 'e', ic(copo)), 'Sabores de Sempre': G('Sabores de Sempre', 'PADARIA · PASTELARIA', '#6b3a17', '#f6e3bd', 'e', ic(espiga)),
  'O Tarro': G('O Tarro', 'RESTAURANTE', '#6b3f20', '#f4e3b8', 'e'), 'O Forno': G('O Forno', 'RESTAURANTE', '#8a3a1c', '#fbe9c4', 'e'), 'Encontros Improváveis': G('"ENCONTROS IMPROVÁVEIS"', '', '#17181a', '#f4f4f2', 's', { h: 46 }), 'Aperta Restaurante': G('APERTA', 'RESTAURANTE', '', '#23262a', 't'), 'Bella Vitta Pizzas': G('Bella Vitta', 'PIZZAS', '#ffffff', '#c4202a', 'e', ic(fatia)), 'Car Zone copas & tapas': G('CAR ZONE', 'COPAS & TAPAS', '#1b1d1f', '#f2b632', 'b', { st: '' })
};
const OWN = { 'B travel': { t: 'B  travel', bg: '#1556c8', fg: '#ffffff' }, 'Papelaria Raminhas': { t: 'PAPELARIA RAMINHAS', bg: '#1f6a4a', fg: '#f2f2ea' },
  'Talho Isabel Maria': { t: 'TALHO', bg: '#1f6a4a', fg: '#f2f2ea' }, 'K84 Barbearia': { t: 'K84 BARBEARIA', bg: '#33373b', fg: '#f2f2ee' }, 'Barbearia JR': { t: 'JR BARBEARIA', bg: '#1b1c1e', fg: '#e8dcc0' }, 'Novo Banco': { t: 'novobanco', bg: '#12808a', fg: '#ffffff' }, 'Little Katy Land': { bg: '#cdbd9c', fg: '#ffffff', f: 'e' }, 'Loja Chinesa': { t: 'LOJA CHINESA', bg: '#c8202a', fg: '#ffe34d' },
  'CTT Correios': { bg: '#df0024', fg: '#ffffff' }, 'Ponto CTT': { bg: '#df0024', fg: '#ffffff' }, 'Crédito Agrícola': { bg: '#ffffff', fg: '#0a7d3e' }, 'Caixa Geral de Depósitos': { bg: '#0a63a8', fg: '#ffffff' }, 'Universal Seguros': { bg: '#1d3f8c', fg: '#ffffff', t: 'UNIVERSAL' },
  'Amanhecer': { bg: '#1f8a3f', fg: '#ffe34d' }, 'Coviran': { bg: '#ffffff', fg: '#0a7a3b' }, 'Fidelidade': { bg: '#ffffff', fg: '#d3121f' }, 'Junta de Freguesia': { bg: '#f1ece0', fg: '#2a2724', f: 'e', t: 'JUNTA DE FREGUESIA' }, 'Camponesa Cafés': { bg: '#5b2f16', fg: '#f4d9a0', f: 'e' }, 'Cafés Silveira': { bg: '#20140d', fg: '#e9b949', f: 'e' },
  'Casa do Benfica': { bg: '#c4122a', fg: '#ffffff' }, 'Rádio Campo Maior': { bg: '#143a6b', fg: '#ffffff' }, 'Santa Casa da Misericórdia': { bg: '#f1ece0', fg: '#5a1f1c', f: 'e' }, 'Bar dos Bombeiros': { bg: '#b5151f', fg: '#ffffff' }, 'Encanto Maior': { bg: '#f7f1e2', fg: '#7a4b25', f: 'c' }, 'Taberna O Ministro': { bg: '#3a2112', fg: '#f1d9a6', f: 'e' },
  'Boutique Pérola': { bg: '#276d53', fg: '#ffffff', f: 't' }
};
// Caça e Pesca. Letra gótica desenhada à pena: cada traço é uma linha seguida com um aparo largo a 40 graus. [largura, traços], com a linha de baixo em y = 0 e o topo das maiúsculas em 10
const GOT = {
  C: [7.5, [[6.8, 8.2, 5.2, 9.8, 2.6, 9, 1, 6.5, 1, 3.4, 2.6, .8, 5, .2, 7, 1.8], [3.8, 8.6, 3.6, 1.2], [6.8, 8.4, 6.6, 6.6]]], P: [7.6, [[.4, 8.6, 2, 9.8, 2.2, .4, .8, -.6], [2, 9.2, 4.6, 9.9, 6.8, 8.4, 6.6, 5.8, 4.6, 4.6, 2.2, 5], [4.2, 9.4, 4.2, 5]]], S: [6, []],
  a: [5, [[1, 5.4, 2.8, 6.4, 4, 5.2, 4, 1, 5, .3], [4, 3.6, 1.6, 3, .9, 1.6, 2, .3, 4, 1.3]]], c: [4.2, [[3.8, 5.2, 2.6, 6.3, 1, 4.8, 1, 1.4, 2.4, .2, 3.9, 1.2]]], e: [4.4, [[1, 3.2, 3.6, 4.5, 2.6, 6.3, 1, 4.8, 1, 1.4, 2.4, .2, 4, 1.3]]], s: [4.2, [[3.7, 5.3, 2.4, 6.3, 1, 5, 3.6, 2, 2.4, .2, .7, 1.2]]],
  '&': [7.5, [[6.8, .4, 2.2, 7.4, 2.8, 9.4, 4.4, 9, 4.2, 7, 1, 3.4, 1.2, 1, 3, .1, 5, 1, 6.6, 4]]]
};
GOT['ç'] = [4.2, [...GOT.c[1], [2.4, 0, 3, -1.2, 1.8, -2.2]]];
const gotico = (c, t, x, y, s, cor) => { c.fillStyle = cor; const nx = Math.cos(.7) * .62, ny = Math.sin(.7) * .62; for (const l of t) { const [w, T] = GOT[l] || [3, []]; for (const p of T) for (let i = 0; i + 3 < p.length; i += 2) { const P = (a, b, k) => [x + (a + nx * k) * s, y - (b + ny * k) * s], q = [P(p[i], p[i + 1], 1), P(p[i + 2], p[i + 3], 1), P(p[i + 2], p[i + 3], -1), P(p[i], p[i + 1], -1)]; c.beginPath(); q.forEach(([a, b], k) => k ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.fill(); c.strokeStyle = cor; c.lineWidth = s * .16; c.stroke(); } x += (w + .5) * s; } };
const tabuleta = (c, w, h) => { c.strokeStyle = '#2a2b2d'; c.lineWidth = 2; c.strokeRect(7, 7, w - 14, h - 14); gotico(c, 'Caça', 22, 62, 4.3, '#1c1d1f'); gotico(c, '&', 78, 104, 3.6, '#1c1d1f'); gotico(c, 'Pesca', 52, 148, 4.3, '#1c1d1f'); c.fillStyle = '#3a3c3f'; c.textAlign = 'center'; c.font = '9px Arial,Helvetica,sans-serif'; c.fillText('ARTIGOS DE CAÇA E PESCA', w / 2, h - 18); };
// autocolantes de marcas que não existem, uns por cima dos outros
const MARCAS = [['TRUTA', '#1f4fa8', '#fff'], ['LEBRE', '#fff', '#c8202a'], ['RIO+', '#1d8a4c', '#fff'], ['ANZOL', '#f2c22e', '#1b1b1b'], ['PATO', '#fff', '#1d3f8c'], ['CARPA', '#c8202a', '#fff'], ['XARA', '#1b1c1e', '#f2c22e'], ['MONTADO', '#fff', '#2a6a3a'], ['ISCO', '#2a9ad0', '#fff'], ['PERDIZ', '#e8e4d8', '#8a2a1c'], ['BARBO', '#223a5a', '#8fd0e8'], ['CAIA', '#fff', '#1d7ab0']];
const colados = (W, H, sem, l, a) => (c, w, h) => { c.save(); c.beginPath(); c.rect(-3, -3, w + 6, h + 6); c.clip(); let n = sem * 50; for (let v = 0; v < 2; v++) for (let y = -a * .3; y < h + a * .4; y += a * .62) for (let x = -l * .4; x < w + l * .3;) { const r = k => hash(++n, k), [t, f, k] = MARCAS[r(3) * MARCAS.length | 0], q = l * (.55 + r(5) * .6), b = a * (.45 + r(7) * .5); if (v && r(9) < .45) { x += q * .8; continue; } c.save(); c.translate(x + q / 2, y + a / 2 + (r(11) - .5) * a * .4); c.rotate((r(13) - .5) * .16); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-q / 2 + 1, -b / 2 + 1.5, q, b); c.fillStyle = f; if (r(15) < .16) { c.beginPath(); c.ellipse(0, 0, q / 2, b / 2, 0, 0, 7); c.fill(); } else c.fillRect(-q / 2, -b / 2, q, b); c.strokeStyle = k; c.lineWidth = 1.4; if (r(17) < .4) c.strokeRect(-q / 2 + 2.5, -b / 2 + 2.5, q - 5, b - 5); c.fillStyle = k; let s = b * .62; c.textAlign = 'center'; c.textBaseline = 'middle'; const e = r(19) < .4 ? 'italic ' : ''; do { c.font = `${e}bold ${s}px Arial,Helvetica,sans-serif`; s *= .92; } while (c.measureText(t).width > q * .84 && s > 4); c.fillText(t, 0, 1); c.restore(); x += q * .84; } c.restore(); };
const cartaz = (c, w, h) => { c.fillStyle = '#3c8a46'; c.fillRect(0, h * .62, w, h * .38); c.fillStyle = '#2f6a8a'; c.beginPath(); c.ellipse(w * .5, h * .48, 52, 19, -.1, 0, 7); c.fill(); c.beginPath(); c.moveTo(w * .24, h * .52); c.lineTo(w * .08, h * .34); c.lineTo(w * .1, h * .72); c.fill(); c.fillStyle = '#cfe0e4'; c.beginPath(); c.ellipse(w * .5, h * .55, 44, 9, -.08, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(w * .69, h * .42, 3.5, 0, 7); c.fill(); c.fillStyle = '#1d5a2c'; c.textAlign = 'center'; c.font = 'bold 17px Arial,Helvetica,sans-serif'; c.fillText('BOA PESCARIA', w / 2, 18); c.fillStyle = '#f6f3e0'; c.font = 'bold 13px Arial,Helvetica,sans-serif'; c.fillText('ISCO VIVO', w / 2, h - 12); };

// Letreiro da barbearia CÜT (baseado na fotografia real): "hairstyle for man   CÜT   estética & bem-estar"
const cutLogo = (c, w, h) => {
  const cx = w * .455, y0 = h * .11, H = h * .79, st = Math.max(4, h * .095);
  c.fillStyle = '#1f2124';
  // C alto e estreito
  const cw = h * .46, cx0 = cx - h * .95;
  c.fillRect(cx0, y0, st, H);
  c.fillRect(cx0, y0, cw, st);
  c.fillRect(cx0, y0 + H - st, cw, st);
  // Ü alto e estreito com dois pontos quadrados em cima
  const uw = h * .46, ux0 = cx - uw / 2, dot = st * 1.15, uy0 = y0 + dot + st * .7;
  c.fillRect(ux0 + st * .55, y0, dot, dot);
  c.fillRect(ux0 + uw - st * .55 - dot, y0, dot, dot);
  c.fillRect(ux0, uy0, st, y0 + H - uy0);
  c.fillRect(ux0 + uw - st, uy0, st, y0 + H - uy0);
  c.fillRect(ux0, y0 + H - st, uw, st);
  // T alto e estreito
  const tw = h * .48, tx0 = cx + h * .48;
  c.fillRect(tx0, y0, tw, st);
  c.fillRect(tx0 + tw / 2 - st / 2, y0, st, H);
  // Textos laterais finos em cinzento
  c.fillStyle = '#6c7075';
  c.textBaseline = 'middle';
  c.font = `300 ${Math.round(h * .25)}px "Segoe UI","Helvetica Neue",Arial,sans-serif`;
  c.textAlign = 'right';
  c.fillText('hairstyle for man', cx0 - h * .28, h * .53);
  c.textAlign = 'left';
  c.fillText('estética & bem-estar', tx0 + tw + h * .28, h * .53);
};
// Painel branco da sala de imprensa do estádio: triângulos vermelhos, círculos de contorno cinzento e listras verticais amarelas e bordôs
const painelImprensa = (c, w, h) => {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  // listras verticais amarelas e bordôs distribuídas em pares limpos pelo fundo branco
  const stepX = w / 8;
  for (let i = 0; i < 8; i++) {
    const x = i * stepX + 12;
    c.fillStyle = '#e5b822';
    c.fillRect(x, 0, 7, h);
    c.fillStyle = '#6e1828';
    c.fillRect(x + 11, 0, 7, h);
  }
  // padrão regular de triângulos vermelhos e círculos de contorno cinzento sobre o branco
  const cols = 8, rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const cx = (col + .62) * (w / cols), cy = (r + .5) * (h / rows);
      if ((r + col) % 2 === 0) {
        // triângulo vermelho preenchido
        const s = 15, up = (r % 2 === 0) ? 1 : -1;
        c.fillStyle = '#cf1e28';
        c.beginPath();
        c.moveTo(cx, cy - s * up);
        c.lineTo(cx + s * .95, cy + s * .75 * up);
        c.lineTo(cx - s * .95, cy + s * .75 * up);
        c.closePath();
        c.fill();
      } else {
        // círculo de contorno cinzento
        c.strokeStyle = '#8a9096';
        c.lineWidth = 3.2;
        c.beginPath();
        c.arc(cx, cy, 13.5, 0, Math.PI * 2);
        c.stroke();
      }
    }
  }
  c.strokeStyle = '#d4d8dc';
  c.lineWidth = 4;
  c.strokeRect(2, 2, w - 4, h - 4);
};
// Placa branca com emblema circular (listras verticais vermelho/branco + galgo) do portão Norte (Rua Dom Dinis)
const escudoScc = (c, w, h) => {
  c.fillStyle = '#f4f3ee';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#c8c7c0';
  c.lineWidth = 3;
  c.strokeRect(2, 2, w - 4, h - 4);
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * .36;
  // aro metálico exterior do emblema circular
  c.beginPath(); c.arc(cx, cy, r + 6, 0, Math.PI * 2); c.fillStyle = '#8b8d8e'; c.fill();
  c.beginPath(); c.arc(cx, cy, r + 3, 0, Math.PI * 2); c.fillStyle = '#d8b454'; c.fill();
  // interior circular às riscas verticais vermelhas e brancas
  c.save();
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#f7f6f1'; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  c.fillStyle = '#c42428';
  const sw = r * 2 / 7;
  for (let i = 0; i < 7; i += 2) c.fillRect(cx - r + i * sw, cy - r, sw, r * 2);
  c.restore();
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.strokeStyle = '#2d3033'; c.lineWidth = 2.4; c.stroke();
  // faixa horizontal clara + silhueta de galgo em corrida ao centro
  c.fillStyle = '#eef0ec';
  c.fillRect(cx - r - 5, cy - 9, (r + 5) * 2, 18);
  c.strokeStyle = '#3c4044'; c.lineWidth = 2;
  c.strokeRect(cx - r - 5, cy - 9, (r + 5) * 2, 18);
  c.fillStyle = '#34383c';
  c.beginPath();
  c.moveTo(cx - r + 2, cy + 5);
  c.lineTo(cx - r * .55, cy - 1);
  c.lineTo(cx + r * .35, cy - 5);
  c.lineTo(cx + r * .72, cy - 7);
  c.lineTo(cx + r * .92, cy - 4);
  c.lineTo(cx + r * .62, cy - 1);
  c.lineTo(cx + r * .78, cy + 6);
  c.lineTo(cx + r * .48, cy + 2);
  c.lineTo(cx - r * .25, cy + 3);
  c.lineTo(cx - r * .62, cy + 7);
  c.closePath();
  c.fill();
};
// Edifícios de referência: [chave, texto, estilo]
const HERO = [
  ['h_cut', '', { w: 720, h: 76, bg: '#f6f6f3', pre: cutLogo }],
  ['h_22b', '22 B', { w: 78, h: 36, fg: '#ffffff', f: 's', st: 'bold' }],
  ['h_cutmat', 'CÜT', { w: 120, h: 52, bg: '#1e2022', fg: '#cfd3d6', f: 's' }],
  ['h_dhl', 'DHL', { w: 72, h: 28, bg: '#f2c400', fg: '#c8102e', f: 'b', st: 'italic' }],
  ['h_perola', 'Boutique Pérola', { w: 360, h: 64, bg: '#276d53', fg: '#f6efe2', f: 't', bd: '#c8a45a' }],
  ['h_cont', 'CONTINENTE', { w: 700, h: 104, fg: '#e2001a', f: 'b', st: '' }], ['h_contt', 'CONTINENTE', { w: 300, h: 60, bg: '#e2001a', fg: '#ffffff', f: 'b', st: '' }], ['h_inter', 'Intermarché', { w: 520, h: 110, bg: '#f4f4f2', fg: '#d8121e', f: 'b', st: '' }], ['h_intert', 'SUPER', { w: 160, h: 50, bg: '#20201f', fg: '#ffffff' }],
  ['h_galp', 'galp', { w: 220, h: 90, bg: '#f26a1b', fg: '#ffffff', f: 't' }], ['h_sauto', 'serviço auto', { w: 460, h: 74, bg: '#f26a1b', fg: '#ffffff', f: 't', bd: '#1f5b3a' }], ['h_fds', 'Fim de semana + desconto', { w: 460, h: 80, bg: '#f7c915', fg: '#3a2c86', f: 'b' }], ['h_preco', '95   1,739\nG    1,612', { w: 180, h: 110, bg: '#15181a', fg: '#ffb43a' }], ['h_delta', 'Delta Cafés', { w: 440, h: 110, bg: '#c4122a', fg: '#ffffff', f: 'e' }], ['h_deltar', 'Delta Cafés', { w: 440, h: 100, fg: '#c4122a', f: 'e' }], ['h_par', 'Delta Cafés      Delta Cafés', { w: 512, h: 34, bg: '#b9101f', fg: '#ffffff', f: 'e' }],
  ['h_gnr', 'GUARDA NACIONAL REPUBLICANA', { w: 560, h: 46, bg: '#f3f1ea', fg: '#1d3b2a' }], ['h_gnr2', 'GNR', { w: 150, h: 80, bg: '#1e5a37', fg: '#ffffff', bd: '#e8c64a' }], ['h_cult', 'CENTRO CULTURAL', { w: 620, h: 70, fg: '#3a332b', f: 'e' }], ['h_nab', 'NABEIRO', { w: 420, h: 84, fg: '#1f7a43', f: 'b', st: '' }], ['h_tec', 'TecniDelta', { w: 360, h: 84, bg: '#5d7280', fg: '#ffffff' }],
  ['h_cub', 'CAFÉS CUBANO', { w: 560, h: 84, fg: '#e2b53c', f: 'e' }], ['h_esc', 'ESCOLA SECUNDÁRIA DE CAMPO MAIOR', { w: 640, h: 48, bg: '#eef2f5', fg: '#1d3f6c' }], ['h_cesc', 'CENTRO ESCOLAR\nCOMENDADOR RUI NABEIRO', { w: 520, h: 100, bg: '#f7f5ee', fg: '#39424a' }], ['h_pisc', 'PISCINAS MUNICIPAIS', { w: 480, h: 58, bg: '#f7f7f4', fg: '#0f6d9c' }], ['h_pcob', 'PISCINA COBERTA', { w: 440, h: 58, fg: '#0f6d9c' }],
  ['h_pav', 'PAVILHÃO RUI NABEIRO', { w: 420, h: 40, fg: '#3f4448' }], ['h_est', 'ESTÁDIO CAPITÃO CÉSAR CORREIA', { w: 640, h: 56, bg: '#f7f8f5', fg: '#1b5e36' }], ['h_scc', 'S. C. CAMPOMAIORENSE', { w: 460, h: 56, bg: '#1b5e36', fg: '#ffffff' }],
  ['h_imprensa', '', { w: 640, h: 280, bg: '#ffffff', pre: painelImprensa }], ['h_escudo_scc', '', { w: 120, h: 140, bg: '#f4f3ee', pre: escudoScc }], ['h_bar_est', 'BAR DO ESTÁDIO', { w: 340, h: 56, bg: '#1b5e36', fg: '#ffffff' }], ['h_ginasio', 'GINÁSIO', { w: 260, h: 56, bg: '#1f2326', fg: '#f4f5f2' }], ['h_sala_imp', 'SALA DE IMPRENSA', { w: 380, h: 56, bg: '#f7f8f5', fg: '#6e1828', bd: '#6e1828' }], ['h_rouparia', 'ROUPARIA', { w: 280, h: 56, bg: '#1b5e36', fg: '#ffffff' }], ['h_bomb', 'BOMBEIROS VOLUNTÁRIOS DE CAMPO MAIOR', { w: 640, h: 48, bg: '#f7f5ee', fg: '#b5151f' }], ['h_hotel', 'HOTEL CAMPO MAIOR', { w: 460, h: 64, fg: '#3a3f44', f: 'e' }], ['h_cc', 'CENTRO COMUNITÁRIO', { w: 440, h: 52, fg: '#1d4f9c' }],
  ['h_tur', 'POSTO DE TURISMO', { w: 400, h: 52, bg: '#f4efe2', fg: '#7a3a1c', f: 'e' }], ['h_lojac', 'LOJA DO CIDADÃO', { w: 400, h: 52, fg: '#20466f' }], ['h_cam', 'CÂMARA MUNICIPAL', { w: 400, h: 44, fg: '#4a4238', f: 'e' }], ['h_mus', 'MUSEU ABERTO', { w: 360, h: 50, fg: '#5a4630', f: 'e' }], ['h_lag', 'LAGAR MUSEU', { w: 320, h: 50, fg: '#5a4630', f: 'e' }], ['h_bib', 'BIBLIOTECA MUNICIPAL', { w: 420, h: 48, fg: '#5a4630', f: 'e' }],
  ['h_despt', 'O Despertar', { w: 420, h: 112, fg: '#d8402a', f: 'c', st: '' }], ['h_jinf', 'JARDIM DE INFÂNCIA', { w: 380, h: 40, fg: '#4a4f55' }], ['h_scm', 'Santa Casa da Misericórdia\nde\nCAMPO MAIOR', { w: 420, h: 104, fg: '#33383d', f: 'e' }],
  ['h_dep', 'Delta Cafés\nDepartamento Comercial', { w: 440, h: 110, bg: '#f5f3ee', fg: '#c4122a', f: 'e' }], ['h_cct', 'Contact Center Delta', { w: 400, h: 60, bg: '#c4122a', fg: '#ffffff' }], ['h_campus', 'CAMPUS RUI NABEIRO', { w: 440, h: 56, fg: '#7a2a1c' }], ['h_ji', 'O DESPERTAR\nJARDIM DE INFÂNCIA', { w: 360, h: 90, bg: '#ffffff', fg: '#d0692a', f: 't' }], ['h_clube', 'CLUBE DE SAÚDE', { w: 380, h: 56, fg: '#a4131f' }], ['h_hutch', 'HUTCHINSON', { w: 460, h: 70, fg: '#1d3f8c', f: 'b', st: '' }],
  ['h_bvcm', 'B. V. C. M.', { w: 380, h: 60, fg: '#8b9093', f: 'b', st: '' }], ['h_alice', 'Coração Delta', { w: 420, h: 58, fg: '#d9f0e8', st: '' }],
  ['h_cova', 'Estamos aqui', { w: 260, h: 90, bg: '#1f9a57', fg: '#e9f6ee', f: 'e' }], ['h_cov', 'COVIRAN', { w: 460, h: 90, fg: '#0f8a48', f: 'b', st: 'italic' }], ['h_covs', 'Supermercados', { w: 260, h: 40, fg: '#444a47', st: 'italic' }], ['h_covt', 'AO SERVIÇO DA HABITAÇÃO\nDE CAMPO MAIOR', { w: 420, h: 84, fg: '#2c2f31' }], ['h_jog', 'JOGOS', { w: 150, h: 46, bg: '#1f9a57', fg: '#ffffff' }], ['h_casita', 'Casita', { w: 260, h: 120, bg: '#fbfaf5', fg: '#1d47a0', f: 'c', bd: '#1d47a0', pad: .7 }], ['h_33b', '33 B', { w: 110, h: 64, bg: '#fbfaf5', fg: '#1d47a0', f: 'e', bd: '#1d47a0' }], ['h_vila', 'Campo Maior', { w: 380, h: 90, bg: '#ffffff', fg: '#111111', bd: '#111111' }], ['h_vilafim', 'Campo Maior', { w: 380, h: 90, bg: '#ffffff', fg: '#111111', bd: '#c1121f' }],
  ['d_elvas', '↑  ELVAS   PORTALEGRE', { w: 420, h: 56, bg: '#ffffff', fg: '#111111', bd: '#111111' }], ['d_bad', 'BADAJOZ  →', { w: 300, h: 56, bg: '#ffffff', fg: '#111111', bd: '#111111' }], ['d_oug', 'OUGUELA  →', { w: 300, h: 56, bg: '#ffffff', fg: '#111111', bd: '#111111' }], ['d_cent', '←  CENTRO   CASTELO', { w: 400, h: 56, bg: '#ffffff', fg: '#111111', bd: '#111111' }], ['d_int', '←  Intermarché', { w: 300, h: 56, bg: '#f6f6f2', fg: '#d8121e', bd: '#d8121e' }], ['d_zi', 'ZONA INDUSTRIAL  →', { w: 380, h: 56, bg: '#ffffff', fg: '#111111', bd: '#111111' }], ['d_esp', 'ESPANHA', { w: 240, h: 56, bg: '#1b55ab', fg: '#ffffff', bd: '#ffffff' }], ['d_n371', 'N 371', { w: 140, h: 50, bg: '#1b55ab', fg: '#ffffff', bd: '#ffffff' }], ['d_n373', 'N 373', { w: 140, h: 50, bg: '#1b55ab', fg: '#ffffff', bd: '#ffffff' }],
  ['h_fidc', '', { w: 210, h: 30, fg: '#eceae6', pre: doisPesos('CAFÉ', 'FIDALGO') }], ['h_fids', '', { w: 300, h: 30, fg: '#eceae6', pre: doisPesos('SNACK-BAR', 'FIDALGO') }], ['h_fidx', '', { w: 48, h: 48, pre: (c, w, h) => { c.fillStyle = '#eceae6'; c.beginPath(); c.arc(24, 24, 22, 0, 7); c.fill(); copo(c, 48, 46, '#1b1c1e'); } }], ['h_fidp', '', { w: 164, h: 92, bg: '#15171a', pre: painel }], ['h_fidn', '', { w: 32, h: 32, bg: '#15171a', pre: seta(0) }], ['h_fide', '', { w: 32, h: 32, bg: '#15171a', pre: seta(Math.PI / 2) }],
  ['h_saida', '', { w: 84, h: 36, bg: '#12803f', pre: (c, w, h) => { c.fillStyle = c.strokeStyle = '#fff'; c.fillRect(8, 5, 18, 26); c.lineWidth = 4; c.beginPath(); c.moveTo(62, 7); c.lineTo(62, 27); c.moveTo(54, 19); c.lineTo(62, 28); c.lineTo(70, 19); c.stroke(); c.beginPath(); c.arc(38, 10, 4, 0, 7); c.fill(); c.lineWidth = 5; c.beginPath(); c.moveTo(37, 14); c.lineTo(35, 23); c.lineTo(41, 31); c.moveTo(35, 23); c.lineTo(29, 29); c.stroke(); } }], ['h_fidw', 'Fidalgo', { w: 220, h: 56, fg: '#17181a', f: 'c', st: 'italic bold' }],
  ['h_cpt', '', { w: 190, h: 190, bg: '#f4f3ee', pre: tabuleta }], ['h_cpa', '', { w: 620, h: 170, bg: '#e8e6de', pre: colados(620, 170, 5, 90, 46) }], ['h_cpv', '', { w: 96, h: 200, bg: '#efeee9', pre: colados(96, 200, 11, 62, 40) }], ['h_cpp', '', { w: 180, h: 112, bg: '#e8d23c', pre: cartaz }],
  ['h_arr', 'ARRUMOS', { w: 130, h: 32, bg: '#efe9da', fg: '#3a2a1c' }],
  ['h_mort', 'CASA MORTUÁRIA', { w: 420, h: 46, fg: '#c3c7c9' }],
  ['h_dlt', 'O CAFÉ\nDA SUA VIDA', { w: 132, h: 42, fg: '#7a3a34', st: '', x0: 44, pre: (c, w, h) => { c.fillStyle = '#c62430'; c.beginPath(); c.moveTo(2, h - 3); c.lineTo(20, 3); c.lineTo(38, h - 3); c.fill(); } }], ['h_1998', 'servir desde\n1998', { w: 168, h: 50, fg: '#f4f3f0', st: 'italic bold' }],
  // centro: Julius, Taberna O Ministro, Tabacaria, Grab & Go e Perinuga
  ['h_jul', "Juliu's", { w: 306, h: 128, fg: '#1a1b1d', f: 'c', st: 'italic bold' }], ['h_julb', 'Bar', { w: 198, h: 128, fg: '#1a1b1d', f: 'c', st: 'italic bold' }], ['h_jult', 'um café com história…', { w: 300, h: 40, fg: '#1a1b1d', f: 'c', st: 'italic' }],
  ['h_min', 'TABERNA  O MINISTRO', { w: 400, h: 34, bg: '#16181a', fg: '#ecebe6' }], ['h_mint', 'TABERNA', { w: 230, h: 60, bg: '#b98a55', fg: '#2a1a0e', f: 't' }], ['h_mino', 'O MINISTRO', { w: 300, h: 60, bg: '#b98a55', fg: '#2a1a0e', f: 't' }], ['h_minp', 'PRATO DO DIA\nPETISCOS\nVINHO DA CASA', { w: 170, h: 110, bg: '#1d2220', fg: '#f1efe6', f: 'c', st: 'italic' }],
  ...GRAFITIS, ...RISCOS,
  ['h_clin', 'CLÍNICA MÉDICO DENTÁRIA', { w: 560, h: 70, bg: '#23407f', fg: '#ffffff' }], ['h_rev', 'JORNAIS\nREVISTAS\nTABACO', { w: 120, h: 150, bg: '#e8b62c', fg: '#8f1a1c' }], ['h_jogos', 'JOGOS\nSANTA CASA', { w: 170, h: 80, bg: '#1f7a43', fg: '#ffffff' }],
  ['h_disc', 'DISCOTECA\nBAR  PUB', { w: 330, h: 96, bg: '#2743a0', fg: '#f2d23a', f: 'b', st: '' }], ['h_vende', 'VENDE', { w: 200, h: 170, bg: '#26241f', fg: '#d8b765' }], ['h_24h', 'ABERTO 24 H', { w: 200, h: 40, bg: '#1d1d1f', fg: '#ffffff' }],
  ['h_cafe', 'CAFÉ', { w: 120, h: 40, bg: '#c4122a', fg: '#ffffff' }], ['h_farm', '+', { w: 90, h: 90, bg: '#0a9c43', fg: '#ffffff' }], ['h_taxi', 'TÁXI', { w: 110, h: 46, bg: '#1b55ab', fg: '#ffffff', bd: '#ffffff' }], ['h_wc', 'WC', { w: 70, h: 40, bg: '#1b55ab', fg: '#ffffff' }], ['h_snr', 'SANTA BEATRIZ DA SILVA', { w: 260, h: 34, fg: '#4a4238', f: 'e' }], ['h_rui', 'COMENDADOR RUI NABEIRO', { w: 280, h: 34, fg: '#4a4238', f: 'e' }], ['h_desp', 'PROIBIDO JOGAR À BOLA', { w: 240, h: 34, bg: '#f7f5ee', fg: '#444444' }], ['h_parque', 'PARQUE COBERTO', { w: 300, h: 50, bg: '#1b55ab', fg: '#ffffff', bd: '#ffffff' }], ['h_ev', 'Carregamento elétrico', { w: 260, h: 40, bg: '#1f8a4a', fg: '#ffffff' }]
];
export function SHOPSIGN(T) {
  const o = T.shops.map(([t, k], i) => { if (k === 'x') return null; if (CASA[t]) return ['t' + i, CASA[t].t, CASA[t]]; const s = OWN[t], h = hash(i, t.length), p = P[k] || P.l, [bg, fg, f] = p[h * p.length | 0]; return ['t' + i, s?.t || t, { bg: s?.bg || bg, fg: s?.fg || fg, f: s ? s.f || 's' : f, ...(k === 'f' ? { x0: 46, pre: cruz } : {}), bd: h > .6 && !s ? fg : null }]; });
  return [...o.filter(Boolean), ...HERO];
}
