// Pinturas de parede: só nomes e frases inventados, sem fundo, para assentarem na cal.
import { hash } from './util.js';
const tag = (t, cor, borda, n, o = {}) => (c, w, h) => {
  c.save(); c.translate(w / 2, h * .46); c.rotate((hash(n, 1) - .5) * .12); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const L = t.split('\n'); let s = h * (o.s || .7) / L.length; const F = () => c.font = `${o.st || 'italic 900'} ${s}px ${o.f || 'Impact,"Arial Black",Arial,sans-serif'}`; F(); while (Math.max(...L.map(q => c.measureText(q).width)) > w * .86) { s *= .95; F(); }
  L.forEach((q, i) => { const y = (i - (L.length - 1) / 2) * s * 1.05; if (borda) { c.strokeStyle = borda; c.lineWidth = s * .2; c.strokeText(q, 0, y); } c.fillStyle = cor; c.fillText(q, 0, y); }); c.restore();
  c.fillStyle = borda || cor; for (let i = 0; i < 7; i++) { const x = w * (.16 + hash(n, i + 3) * .68), y = h * (.55 + hash(i, n) * .12); c.fillRect(x, y, 2.4, h * (.1 + hash(n, i + 11) * .26)); }   // tinta a escorrer
};
const G = (k, n, t, w, h, cor, borda, o) => ['g_' + k, '', { w, h, pre: tag(t, cor, borda, n, o) }], MAO = { f: '"Segoe Print","Comic Sans MS",cursive', st: 'bold', s: .8 };
export const GRAFITIS = [
  G('kaos', 1, 'KAOS', 300, 116, '#e8e4da', '#1b1c20'), G('zona', 2, 'ZONA SUL', 380, 116, '#d9412c', '#17181b'), G('7370', 3, '7370', 280, 116, '#2f7fc4', '#101216'), G('rato', 4, 'RATO', 280, 116, '#e6b422', '#2a1b4a'), G('fumo', 5, 'FUMO', 290, 116, '#58b04a', '#14181a'),
  G('nada', 6, 'ninguém viu nada', 330, 60, '#1d1e22', '', MAO), G('fora', 7, 'AQUI NÃO', 260, 60, '#a51d1d', '', MAO), G('vend', 8, 'VENDE-SE\nPEÇAS', 200, 90, '#1d1e22', '', MAO)
];
export const GRANDES = ['g_kaos', 'g_zona', 'g_7370', 'g_rato', 'g_fumo'], FRASES = ['g_nada', 'g_fora', 'g_vend'];
