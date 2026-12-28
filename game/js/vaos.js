// portas e janelas metidas para dentro da parede: cada recorte leva a sua moldura na folha, as medidas em metros e quanto recua
import { THREE } from './util.js';
const RECUO = { winF: .24, winM: .24, winR: .24, winS: .2, roll: .2, door1: .24, door2: .25, doorV: .24, doorA: .2, gar1: .25, gar2: .25, shop1: .28, shop2: .28, shop3: .28, sdoor: .25 };
export function vaos(w, g) {
  const K = new Map(), ch = (u, v) => Math.round(u * 4e5) + ',' + Math.round(v * 4e5); for (const k in RECUO) { const r = w.A.r[k]; if (r) K.set(ch(r[0], r[1]), [r, RECUO[k]]); }
  const p = g.attributes.position, u = g.attributes.uv, n = p.count, R = new Float32Array(n * 4), M = new Float32Array(n * 3), T = new Float32Array(n * 3); let q = 0;
  for (let i = 0; i + 3 < n; i++) { const c = [0, 1, 2, 3].map(j => [u.getX(i + j), u.getY(i + j)]), a = Math.min(...c.map(v => v[0])), b = Math.min(...c.map(v => v[1])), e = K.get(ch(a, b)); if (!e) continue; const [r, d] = e, W = Math.max(...c.map(v => v[0])), H = Math.max(...c.map(v => v[1])); if (Math.abs(W - r[2]) > 1e-5 || Math.abs(H - r[3]) > 1e-5) continue;
    const P = (x, y) => c.findIndex(v => Math.abs(v[0] - x) < 1e-5 && Math.abs(v[1] - y) < 1e-5) + i, o = P(a, b), x = P(W, b), y = P(a, H); if (o < i || x < i || y < i) continue; const V = j => new THREE.Vector3().fromBufferAttribute(p, j), O = V(o), X = V(x).sub(O), Y = V(y).sub(O), lx = X.length(), ly = Y.length(); if (lx < .35 || ly < .35 || Math.abs(Y.y) < ly * .95) continue; X.divideScalar(lx);
    for (let j = i; j < i + 4; j++) { R.set([a, b, W, H], j * 4); M.set([lx, ly, Math.min(d, lx * .3)], j * 3); T.set([X.x, X.y, X.z], j * 3); } i += 3; q++; }
  g.setAttribute('aRe', new THREE.BufferAttribute(R, 4)); g.setAttribute('aMe', new THREE.BufferAttribute(M, 3)); g.setAttribute('aTa', new THREE.BufferAttribute(T, 3)); globalThis.__vaos = (globalThis.__vaos || 0) + q; return g;
}
