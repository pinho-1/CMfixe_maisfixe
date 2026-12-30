// As duas pinturas de parede do Bairro de São Sebastião, em letra gorda: contorno, volume, cor em degradé e brilhos. Sem fundo, para assentarem na cal.
import { hash } from './util.js';
const peca = (t, n, [c0, c1, c2], fundo, volume) => (c, w, h) => {
  const s = h * .66, L = [...t]; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = c.lineCap = 'round'; c.font = `900 ${s}px "Arial Black",Impact,Arial,sans-serif`;
  const la = L.map(q => c.measureText(q).width * .84), k = Math.min(1, w * .84 / la.reduce((a, b) => a + b)); let x = w / 2 - la.reduce((a, b) => a + b) * k / 2; const P = L.map((q, i) => { const p = [q, x + la[i] * k / 2, h * (.49 + (i % 2 ? .035 : -.035)), (hash(n, i) - .5) * .2]; x += la[i] * k; return p; });
  const letras = f => { for (const [q, X, Y, a] of P) { c.save(); c.translate(X, Y); c.rotate(a); c.scale(k * 1.08, 1.16); f(q); c.restore(); } };
  // mancha de tinta por trás, em bolas
  c.fillStyle = fundo; for (let i = 0; i < 26; i++) { const t2 = i / 25, r = h * (.17 + hash(i, n) * .15); c.globalAlpha = .9; c.beginPath(); c.arc(w * (.08 + t2 * .84), h * (.5 + Math.sin(i * 2.4) * .17), r, 0, 7); c.fill(); } c.globalAlpha = 1;
  const e = s * .012; for (let i = 9; i >= 0; i--) { c.save(); c.translate(i * e, i * e); c.strokeStyle = i ? volume : '#0d0e12'; c.lineWidth = s * .17; letras(q => c.strokeText(q, 0, 0)); c.restore(); }
  letras(q => { const g = c.createLinearGradient(0, -s * .42, 0, s * .42); g.addColorStop(0, c0); g.addColorStop(.52, c1); g.addColorStop(1, c2); c.fillStyle = g; c.fillText(q, 0, 0); });
  // dentro de cada letra: bolhas em baixo e um brilho em cima
  letras(q => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = s * .018; c.strokeText(q, 0, 0); });
  P.forEach(([, X, Y], i) => { c.fillStyle = '#ffffff'; const a = X - la[i] * k * .24, b = Y - s * .31; c.beginPath(); c.ellipse(a, b, s * .06, s * .026, -.4, 0, 7); c.fill(); c.beginPath(); c.arc(a + s * .1, b - s * .012, s * .016, 0, 7); c.fill(); });
  for (const [X, Y, r] of [[.07, .2, .1], [.94, .24, .08]]) { c.save(); c.translate(w * X, h * Y); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const R = h * r * (i % 2 ? .22 : 1), A = i * Math.PI / 4; c.lineTo(Math.cos(A) * R, Math.sin(A) * R); } c.fill(); c.restore(); } c.restore();
};
export const GRAFITIS = [['g_7370', '', { w: 470, h: 190, pre: peca('7370', 4, ['#ffe36b', '#f58a2a', '#c4252f'], '#2c5c8f', '#1c2f52') }], ['g_bairro', '', { w: 560, h: 180, pre: peca('BAIRRO', 9, ['#d7fbf0', '#3fb9b1', '#1f4f95'], '#8c2230', '#3b0f1b') }]];
