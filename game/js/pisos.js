// Pavimentos e alvenaria: nove camadas de 4,8 m que se repetem sem costura, desenhadas pedra a pedra ao carregar.
// Cada camada diz quanto um ponto é mais claro ou mais escuro do que a cor da rua (128 = igual), por isso ao longe fica exatamente a cor da rua.
// 0 cubos, 1 calçada miúda, 2 pedra irregular com argamassa, 3 pedra solta, 4 lajeta de betão, 5 pavê, 6 alvenaria da muralha, 7 gretas, manchas e remendos, 8 asfalto
import { THREE, rng } from './util.js';

const M = 4.8, V = [-M, 0, M];

const pedra = (c, P, cor, r) => {                     // polígono de cantos redondos, repetido nas orlas
  let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); }
  c.fillStyle = cor;
  for (const X of V) if (b + X > 0 && a + X < M) for (const Y of V) if (e + Y > 0 && d + Y < M) {
    c.beginPath(); const n = P.length;
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], o = P[(i + n - 1) % n], s = Math.min(.5, r / (Math.hypot(o[0] - p[0], o[1] - p[1]) || 1)), t = Math.min(.5, r / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1));
      const x = p[0] + (o[0] - p[0]) * s + X, y = p[1] + (o[1] - p[1]) * s + Y; if (i) c.lineTo(x, y); else c.moveTo(x, y);
      c.quadraticCurveTo(p[0] + X, p[1] + Y, p[0] + (q[0] - p[0]) * t + X, p[1] + (q[1] - p[1]) * t + Y);
    }
    c.fill();
  }
};
const cor = (m, t) => `rgb(${128 * m * t[0] | 0},${128 * m * t[1] | 0},${128 * m * t[2] | 0})`;
const pico = (P, k) => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } x /= P.length; y /= P.length; return P.map(p => [x + (p[0] - x) * k, y + (p[1] - y) * k]); };
const escolhe = (R, L) => { let v = R(); for (const [p, t] of L) if ((v -= p) < 0) return t; return L[0][1]; };

// fiadas de pedras retangulares: altura, largura mínima e máxima, junta e desacerto dos cantos
const fiadas = (c, R, h, a, b, j, d, r, tinta) => {
  const n = Math.round(M / h); h = M / n;
  for (let i = 0; i < n; i++) {
    const L = []; let s = 0; while (s < M - a * .5) { const v = a + (b - a) * R(); L.push(v); s += v; }
    const k = M / s; let x = R() * a; const q = () => (R() - .5) * d;
    for (const v of L) { const l = v * k, P = [[x + j + q(), i * h + j + q()], [x + l - j + q(), i * h + j + q()], [x + l - j + q(), i * h + h - j + q()], [x + j + q(), i * h + h - j + q()]]; tinta(P, r); x += l; }
  }
};
// pedras irregulares: células de Voronoi de uma grelha n por m desacertada, afastadas de j umas das outras
const soltas = (c, R, n, m, jx, jy, j, off, tinta, r) => {
  const w = M / n, h = M / m, S = []; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) S.push([(x + .5 + (off && y % 2 ? .5 : 0) + (R() - .5) * jx) * w, (y + .5 + (R() - .5) * jy) * h]);
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
    const [sx, sy] = S[y * n + x]; let P = [[sx - 2 * w, sy - 2 * h], [sx + 2 * w, sy - 2 * h], [sx + 2 * w, sy + 2 * h], [sx - 2 * w, sy + 2 * h]];
    for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) {
      if (!u && !v) continue; const X = x + u, Y = y + v, q = S[((Y + m) % m) * n + (X + n) % n], qx = q[0] + Math.floor(X / n) * M, qy = q[1] + Math.floor(Y / m) * M, l = Math.hypot(qx - sx, qy - sy) || 1, nx = (qx - sx) / l, ny = (qy - sy) / l, D = nx * sx + ny * sy + l / 2 - j, o = [];
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], e = nx * a[0] + ny * a[1] - D, f = nx * b[0] + ny * b[1] - D; if (e <= 0) o.push(a); if (e * f < 0) { const t = e / (e - f); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
      P = o; if (P.length < 3) break;
    }
    if (P.length > 2) tinta(P, r);
  }
};
const dupla = (c, R, esc, var_, cores, brilho = 1.09, dentro = .72) => (P, r) => { const t = escolhe(R, cores), m = esc + (R() - .5) * var_; pedra(c, P, cor(m, t), r); pedra(c, pico(P, dentro), cor(m * brilho, t), r); };

const N = [1, 1, 1], GRANITO = [[.62, N], [.17, [1.05, 1, .93]], [.12, [.95, 1, 1.05]], [.09, [1.09, .98, .87]]];
const CAMADAS = [
  c => { const R = rng(.11); fundo(c, .46, [1.0, 1.02, .88]); fiadas(c, R, .114, .094, .134, .0075, .014, .026, dupla(c, R, 1, .42, GRANITO)); },
  c => { const R = rng(.12); fundo(c, .48, [1.02, .98, .88]); fiadas(c, R, .088, .068, .112, .0068, .018, .02, dupla(c, R, 1, .24, [[.50, [1.04, 1, .90]], [.22, [1.14, 1.14, 1.12]], [.18, [1.0, .91, .76]], [.10, [.80, .82, .84]]], 1.06)); },
  c => { const R = rng(.13); fundo(c, .50, [1.02, .98, .90]); soltas(c, R, 33, 33, .92, .92, .0100, 1, dupla(c, R, 1, .16, [[.52, [1.22, 1.20, 1.13]], [.22, [1.12, 1.03, .88]], [.11, [.78, .68, .56]], [.09, [.58, .59, .60]], [.06, [1.10, .92, .84]]], 1.05, .72), .028); },
  c => { const R = rng(.14); fundo(c, .56, [1.03, .97, .86]); soltas(c, R, 40, 40, .9, .9, .008, 1, dupla(c, R, 1.02, .44, [[.46, N], [.26, [1.08, .99, .86]], [.16, [.88, .92, .97]], [.12, [1.12, .93, .82]]], 1.13, .62), .05); },
  c => { const R = rng(.15); fundo(c, .66, [1.02, 1, .95]); for (let i = 0; i < 24; i++) for (let k = 0; k < 12; k++) { const x = k * .4 + i % 2 * .2, y = i * .2, m = .94 + R() * .12, t = [1, 1 - R() * .02, 1 - R() * .05]; pedra(c, [[x + .004, y + .004], [x + .396, y + .004], [x + .396, y + .196], [x + .004, y + .196]], cor(m * .92, t), .006); pedra(c, [[x + .013, y + .013], [x + .387, y + .013], [x + .387, y + .187], [x + .013, y + .187]], cor(m, t), .006); } },
  c => { const R = rng(.16); fundo(c, .62, [1.02, 1, .94]); for (let i = 0; i < 48; i++) for (let k = 0; k < 24; k++) { const x = k * .2 + i % 2 * .1, y = i * .1, m = .88 + R() * .24; pedra(c, [[x + .004, y + .004], [x + .196, y + .004], [x + .196, y + .096], [x + .004, y + .096]], cor(m, N), .008); } },
  c => { // pedras de muitos tamanhos com argamassa clara: primeiro as pequenas, depois as grandes por cima
    const R = rng(.17), T = [[.38, [1.04, 1, .92]], [.2, [1.08, .94, .84]], [.2, [.87, .90, .93]], [.10, [1.18, 1.19, 1.16]], [.12, [.72, .69, .65]]], t = dupla(c, R, .96, .26, T, 1.07, .7); fundo(c, 1.24, [1.03, 1.01, .95]); soltas(c, R, 27, 43, .86, .8, .012, 1, (P, r) => { if (R() < .9) t(P, r); }, .022);
    soltas(c, R, 13, 25, .8, .7, .016, 1, (P, r) => { if (R() < .52) return; pedra(c, pico(P, 1.1), cor(1.2, [1.03, 1.01, .95]), r); t(P, r); }, .045); },
  c => { // vermelho: gretas; verde: manchas largas; azul: remendos
    const R = rng(.18); c.fillStyle = 'rgb(255,128,0)'; c.fillRect(0, 0, M, M); c.globalCompositeOperation = 'lighter'; c.globalCompositeOperation = 'source-over';
    const rep = f => { for (const X of V) for (const Y of V) { c.save(); c.translate(X, Y); f(); c.restore(); } };
    for (let i = 0; i < 150; i++) { const x = R() * M, y = R() * M, r = .18 + R() * .62, s = R() < .5, a = .05 + R() * .11; rep(() => { if (x + r < 0 || x - r > M || y + r < 0 || y - r > M) return; const g = c.createRadialGradient(x, y, 0, x, y, r), q = s ? '255,255,0' : '255,0,0'; g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }); }
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = R() * M, y = R() * M, w = .22 + R() * .5, h = .09 + R() * .2, a = R() * 3; rep(() => { c.translate(x, y); c.rotate(a); c.fillStyle = 'rgb(0,0,255)'; c.fillRect(-w / 2, -h / 2, w, h); }); }
    c.globalCompositeOperation = 'multiply'; c.lineCap = 'round'; for (let i = 0; i < 46; i++) {            // gretas quebradas, ora ao longo ora através, com ramos curtos
      const d0 = R() * 6.3, risca = (x, y, d, n, L) => { const P = [[x, y]]; let a = d; for (let k = 0; k < n; k++) { if (R() < .55) a = d + (R() - .5) * 1.7; const p = P[P.length - 1], l = .012 + R() * .03; P.push([p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]); if (L > .004 && R() < .07) risca(...P[P.length - 1], d + (R() < .5 ? 1.2 : -1.2), 5 + R() * 9, L * .6); }
        rep(() => { c.strokeStyle = 'rgb(95,255,255)'; c.lineWidth = L; c.beginPath(); P.forEach((p, k) => k ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); }); };
      risca(R() * M, R() * M, d0, 14 + R() * 40, .0042 + R() * .003);
    }
    c.globalCompositeOperation = 'source-over';
  },
  c => { const R = rng(.19); fundo(c, 1, N); for (let i = 0; i < 5200; i++) { const x = R() * M, y = R() * M, r = .005 + R() * .009, t = R(); c.fillStyle = cor(t < .55 ? .72 + R() * .2 : 1.12 + R() * .4, t > .9 ? [1.06, 1, .92] : N); c.fillRect(x - r, y - r, 2 * r, 2 * r); } },
];
const fundo = (c, m, t) => { c.fillStyle = cor(m, t); c.fillRect(0, 0, M, M); };
const GRAO = [.13, .10, .09, .13, .10, .10, .12, 0, .26];        // aspereza de cada camada

export async function pavimentos(small, tick) {
  const S = small ? 384 : 768, cv = document.createElement('canvas'), D = new Uint8Array(S * S * 4 * CAMADAS.length); cv.width = cv.height = S;
  const c = cv.getContext('2d', { willReadFrequently: true });
  for (let k = 0; k < CAMADAS.length; k++) {
    c.setTransform(S / M, 0, 0, S / M, 0, 0); CAMADAS[k](c);
    const p = c.getImageData(0, 0, S, S).data, o = k * S * S * 4, m = [1, 1, 1], g = GRAO[k]; let v = 7919 + k;
    if (g) { const s = [0, 0, 0]; for (let i = 0; i < p.length; i += 4) { s[0] += p[i]; s[1] += p[i + 1]; s[2] += p[i + 2]; } for (let i = 0; i < 3; i++) m[i] = 128 * S * S / s[i]; }
    for (let i = 0; i < p.length; i += 4) { v = Math.imul(v, 1103515245) + 12345 | 0; const n = 1 + ((v >>> 16 & 255) / 255 - .5) * 2 * g; for (let j = 0; j < 3; j++) D[o + i + j] = Math.min(255, p[i + j] * m[j] * n); D[o + i + 3] = 255; }
    if (k % 3 === 2) await tick();
  }
  const t = new THREE.DataArrayTexture(D, S, S, CAMADAS.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 2 : 4; t.needsUpdate = true;
  return t;
}
