import { pb } from './places.js';

// Letras em relevo, feitas de traços espessos: para nomes colados às paredes (betão, metal) sem gastar espaço na folha dos letreiros.
// Cada letra é uma lista de traços numa caixa de 0 a 1; o primeiro número é a largura.
const arco = (cx, cy, rx, ry, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const O = w => [arco(w / 2, .5, w / 2, .5, 0, 360, 14)], P = w => [[[0, 0], [0, 1], [w * .55, 1], ...arco(w * .55, .74, w * .45, .26, 90, -90), [0, .48]]];
const FORMAS = {
  A: [.8, [[0, 0], [.4, 1], [.8, 0]], [[.15, .33], [.65, .33]]], B: [.62, ...P(.56), [[.3, .48], [.34, .48], ...arco(.34, .24, .28, .24, 90, -90), [0, 0]]], C: [.78, arco(.42, .5, .42, .5, 50, 310, 12)], D: [.74, [[0, 0], [0, 1], [.3, 1], ...arco(.3, .5, .44, .5, 90, -90, 8), [0, 0]]],
  E: [.58, [[.58, 1], [0, 1], [0, 0], [.58, 0]], [[0, .52], [.5, .52]]], F: [.55, [[.55, 1], [0, 1], [0, 0]], [[0, .52], [.48, .52]]], G: [.82, [...arco(.42, .5, .42, .5, 50, 320, 12), [.8, .46], [.5, .46]]], H: [.7, [[0, 0], [0, 1]], [[.7, 0], [.7, 1]], [[0, .5], [.7, .5]]], I: [.04, [[.02, 0], [.02, 1]]],
  J: [.45, [[.45, 1], [.45, .25], ...arco(.22, .24, .23, .24, 0, -160, 5)]], L: [.52, [[0, 1], [0, 0], [.52, 0]]], M: [.86, [[0, 0], [.06, 1], [.43, .2], [.8, 1], [.86, 0]]], N: [.72, [[0, 0], [0, 1], [.72, 0], [.72, 1]]], O: [.92, ...O(.92)], P: [.6, ...P(.6)], Q: [.92, ...O(.92), [[.55, .25], [.95, -.06]]],
  R: [.64, ...P(.6), [[.3, .48], [.64, 0]]], S: [.56, [...arco(.28, .75, .27, .25, 40, 270, 7), ...arco(.28, .25, .28, .25, 90, -140, 7)]], T: [.68, [[0, 1], [.68, 1]], [[.34, 1], [.34, 0]]], U: [.7, [[0, 1], [0, .33], ...arco(.35, .34, .35, .34, 180, 360, 7), [.7, 1]]], V: [.78, [[0, 1], [.39, 0], [.78, 1]]], K: [.66, [[0, 0], [0, 1]], [[.62, 1], [.02, .42]], [[.22, .6], [.66, 0]]], W: [1.05, [[0, 1], [.26, 0], [.52, .8], [.79, 0], [1.05, 1]]], Y: [.74, [[0, 1], [.37, .46], [.74, 1]], [[.37, .46], [.37, 0]]], 4: [.62, [[.46, 0], [.46, 1], [0, .3], [.62, .3]]], '&': [.72, [[.72, 0], [.16, .72], ...arco(.33, .8, .19, .2, 190, -10, 6), [.12, .42], ...arco(.27, .24, .27, .24, 130, 300, 5), [.7, .42]]], X: [.7, [[0, 0], [.7, 1]], [[0, 1], [.7, 0]]], Z: [.64, [[0, 1], [.64, 1], [0, 0], [.64, 0]]]
};
{ const agudo = [[.42, 1.13], [.6, 1.32]], til = [[.12, 1.14], [.28, 1.24], [.46, 1.14], [.62, 1.24]], junta = (l, x, t) => [FORMAS[l][0], ...FORMAS[l].slice(1), t.map(([a, b]) => [a + x, b])]; Object.assign(FORMAS, { 'Á': junta('A', -.08, agudo), 'É': junta('E', -.2, agudo), 'Í': junta('I', -.42, agudo), 'Ó': junta('O', 0, agudo), 'Ú': junta('U', -.12, agudo), 'Ã': junta('A', .03, til), 'Õ': junta('O', .09, til), 'Ç': junta('C', 0, [[.42, 0], [.5, -.12], [.36, -.24]]), 'Â': junta('A', 0, [[.24, 1.12], [.4, 1.28], [.56, 1.12]]), 'Ê': junta('E', 0, [[.14, 1.12], [.3, 1.28], [.46, 1.12]]), '.': [.08, [[.04, 0], [.04, .05]]], '-': [.34, [[0, .48], [.34, .48]]],
  1: [.3, [[0, .78], [.26, 1], [.26, 0]]], 2: [.56, [...arco(.28, .72, .28, .28, 160, -40, 8), [0, 0], [.58, 0]]], 3: [.56, [...arco(.27, .75, .26, .25, 140, -90, 7), ...arco(.27, .26, .28, .26, 90, -140, 8)]], 4: [.62, [[.46, 0], [.46, 1], [0, .3], [.62, .3]]] }); }
const PASSO = .2, ESPACO = .42;
const largura = t => [...t].reduce((s, c) => s + (c === ' ' ? ESPACO : FORMAS[c][0] + PASSO), -PASSO);
// f: parede; de u0 a u1, assentes em y, com altura h e a face a d da parede; e: espessura do traço em relação à altura
export function letras(T, f, texto, u0, u1, y, h, d, cor, e = .085) {
  const k = (u1 - u0) / largura(texto), r = h * e / 2, fora = [f.x(0, 1) - f.x(0, 0), 0, f.z(0, 1) - f.z(0, 0)], g = T.at(f.x(u0, 0), f.z(u0, 0)), R = (q, o) => [f.x(q[0], o), q[1], f.z(q[0], o)]; let u = u0;
  const tira = T0 => {
    const t = T0.filter((p, i) => !i || Math.hypot(p[0] - T0[i - 1][0], p[1] - T0[i - 1][1]) > 1e-6);
    const n = t.length, fecha = Math.hypot(t[0][0] - t[n - 1][0], t[0][1] - t[n - 1][1]) < 1e-6, dir = (i, j) => { const a = t[j][0] - t[i][0], b = t[j][1] - t[i][1], l = Math.hypot(a, b) || 1; return [a / l, b / l]; }, E = [], D = [];
    for (let i = 0; i < n; i++) { // cada canto é cortado em meia-esquadria; nas pontas soltas o traço avança meia espessura
      const a = i ? dir(i - 1, i) : fecha ? dir(n - 2, n - 1) : dir(0, 1), b = i < n - 1 ? dir(i, i + 1) : fecha ? dir(0, 1) : dir(n - 2, n - 1), m = [-a[1] - b[1], a[0] + b[0]], l = Math.hypot(...m) || 1, c = Math.max(.42, (-a[1] * m[0] + a[0] * m[1]) / l), q = r / c / l, s = fecha ? 0 : i === 0 ? -r : i === n - 1 ? r : 0;
      E.push([t[i][0] + m[0] * q + a[0] * s, t[i][1] + m[1] * q + a[1] * s]); D.push([t[i][0] - m[0] * q + a[0] * s, t[i][1] - m[1] * q + a[1] * s]);
    }
    for (let i = 0; i + 1 < n; i++) { const p = dir(i, i + 1), face = (a, b, o, O, N) => g.quad(R(a, o), R(b, o), R(b, O), R(a, O), cor, pb, pb, pb, pb, N); g.quad(R(D[i], d), R(D[i + 1], d), R(E[i + 1], d), R(E[i], d), cor, pb, pb, pb, pb, fora); const lado = s => [(f.x(1, 0) - f.x(0, 0)) * -p[1] * s, p[0] * s, (f.z(1, 0) - f.z(0, 0)) * -p[1] * s]; face(E[i], E[i + 1], d, 0, lado(1)); face(D[i + 1], D[i], d, 0, lado(-1)); }
  };
  for (const c of texto) { if (c === ' ') { u += ESPACO * k; continue; } const [l, ...tr] = FORMAS[c]; for (const t of tr) tira(t.map(([p, q]) => [u + p * k, y + q * h])); u += (l + PASSO) * k; }
}
