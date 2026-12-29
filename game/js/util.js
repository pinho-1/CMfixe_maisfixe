import * as THREE from '../lib/three.module.min.js';
export { THREE };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
// Gerador pseudoaleatório com semente (a vila sai sempre igual).
export const rng = s => { let a = (s * 4294967296) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const TAU = Math.PI * 2;
export const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Junta triângulos em arrays tipados que crescem. Cada vértice leva posição, normal, cor e os atributos extra pedidos
// (número: Float32 com esse tamanho; 'b4': 4 bytes normalizados).
class Buf {
  constructor(T, n = 768) { this.a = new T(n); this.n = 0; }
  need(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  cut() { return this.a.slice(0, this.n); }
}
const ZERO = [0, 0, 0, 0];
export class Geo {
  constructor(extra = {}) { this.p = new Buf(Float32Array); this.nr = new Buf(Int8Array); this.c = new Buf(Uint8Array); this.i = new Buf(Uint32Array); this.x = {}; this.sz = {}; this.nv = 0; for (const k in extra) { const b = typeof extra[k] === 'string'; this.sz[k] = b ? +extra[k][1] : extra[k]; this.x[k] = new Buf(b ? Uint8Array : Float32Array); } }
  vert(p, n, c, e = {}) {
    let b = this.p; b.need(3); b.a[b.n++] = p[0]; b.a[b.n++] = p[1]; b.a[b.n++] = p[2];
    b = this.nr; b.need(4); for (let i = 0; i < 3; i++) b.a[b.n++] = Math.round(clamp(n[i], -1, 1) * 127); b.a[b.n++] = 0;
    b = this.c; b.need(4); for (let i = 0; i < 3; i++) b.a[b.n++] = clamp(c[i] * 255 + .5, 0, 255); b.a[b.n++] = c.length > 3 ? clamp(c[3] * 255 + .5, 0, 255) : 255;
    for (const k in this.sz) { const v = e[k] ?? ZERO, q = this.sz[k]; b = this.x[k]; b.need(q); const u8 = b.a instanceof Uint8Array; for (let i = 0; i < q; i++) { const w = q === 1 ? v : v[i]; b.a[b.n++] = u8 ? clamp(w * 255 + .5, 0, 255) : w; } }
    return this.nv++;
  }
  idx(a, b, c) { const q = this.i; q.need(3); q.a[q.n++] = a; q.a[q.n++] = b; q.a[q.n++] = c; }
  static nrm(a, b, c) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return n; }
  tri(a, b, c, col, ea = {}, eb = ea, ec = ea, n) {
    const m = Geo.nrm(a, b, c); let f = false; if (!n) n = m; else f = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0;
    const i = this.vert(a, n, col, ea), j = this.vert(b, n, col, eb), k = this.vert(c, n, col, ec); f ? this.idx(i, k, j) : this.idx(i, j, k);
  }
  quad(a, b, c, d, col, ea = {}, eb = ea, ec = ea, ed = ea, n) {
    const m = Geo.nrm(a, b, c); let f = false; if (!n) n = m; else f = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0;
    const i = this.vert(a, n, col, ea), j = this.vert(b, n, col, eb), k = this.vert(c, n, col, ec), l = this.vert(d, n, col, ed); if (f) { this.idx(i, k, j); this.idx(i, l, k); } else { this.idx(i, j, k); this.idx(i, k, l); }
  }
  // Retângulo vertical de (x0,z0) a (x1,z1), entre as alturas y0 e y1, com a janela de textura r = [u0, v0, u1, v1].
  face(x0, z0, x1, z1, y0, y1, nx, nz, r, c) {
    const p = this.p, n = this.nr, k = this.c, t = this.x.uv, i = this.i, v = this.nv; p.need(12); n.need(16); k.need(16); t.need(8); i.need(6);
    const P = p.a; let o = p.n; P[o++] = x0; P[o++] = y0; P[o++] = z0; P[o++] = x1; P[o++] = y0; P[o++] = z1; P[o++] = x1; P[o++] = y1; P[o++] = z1; P[o++] = x0; P[o++] = y1; P[o++] = z0; p.n = o;
    const a = clamp(c[0] * 255 + .5, 0, 255), b = clamp(c[1] * 255 + .5, 0, 255), d = clamp(c[2] * 255 + .5, 0, 255), e = c.length > 3 ? c[3] * 255 : 255, X = nx * 127, Z = nz * 127;
    for (let j = 0; j < 4; j++) { n.a[n.n++] = X; n.a[n.n++] = 0; n.a[n.n++] = Z; n.a[n.n++] = 0; k.a[k.n++] = a; k.a[k.n++] = b; k.a[k.n++] = d; k.a[k.n++] = e; }
    const U = t.a; o = t.n; U[o++] = r[0]; U[o++] = r[1]; U[o++] = r[2]; U[o++] = r[1]; U[o++] = r[2]; U[o++] = r[3]; U[o++] = r[0]; U[o++] = r[3]; t.n = o;
    const I = i.a; o = i.n; if ((z1 - z0) * nx - (x1 - x0) * nz < 0) { I[o++] = v; I[o++] = v + 1; I[o++] = v + 2; I[o++] = v; I[o++] = v + 2; I[o++] = v + 3; } else { I[o++] = v; I[o++] = v + 2; I[o++] = v + 1; I[o++] = v; I[o++] = v + 3; I[o++] = v + 2; } i.n = o; this.nv += 4;
  }
  // Caixa orientada: centro da base (x,y,z), tamanho (w,h,d), rotação em Y, com topo opcionalmente mais estreito.
  box(x, y, z, w, h, d, col, e = {}, rot = 0, tx = 1, tz = tx, bottom = false) {
    const C = Math.cos(rot), S = Math.sin(rot), P = (a, b, c) => [x + a * C + c * S, y + b, z - a * S + c * C];
    const a = w / 2, b = d / 2, A = a * tx, B = b * tz;
    const v = [P(-a, 0, -b), P(a, 0, -b), P(a, 0, b), P(-a, 0, b), P(-A, h, -B), P(A, h, -B), P(A, h, B), P(-A, h, B)];
    this.quad(v[3], v[2], v[6], v[7], col, e); this.quad(v[1], v[0], v[4], v[5], col, e);
    this.quad(v[2], v[1], v[5], v[6], col, e); this.quad(v[0], v[3], v[7], v[4], col, e);
    this.quad(v[7], v[6], v[5], v[4], col, e); if (bottom) this.quad(v[0], v[1], v[2], v[3], col, e);
  }
  // Sólido de revolução: perfil [[raio, altura], ...]
  lathe(x, y, z, prof, seg, col, e = {}, smooth = true, rot = 0) {
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, h0] = prof[j], [r1, h1] = prof[j + 1], l = Math.hypot(r1 - r0, h1 - h0) || 1, nr = (h1 - h0) / l, ny = (r0 - r1) / l; let pa, pd;
      for (let i = 0; i <= seg; i++) {
        const a = rot + i / seg * TAU, c = Math.cos(a), s = Math.sin(a), A = [x + c * r0, y + h0, z + s * r0], D = [x + c * r1, y + h1, z + s * r1];
        if (smooth) { const n = [c * nr, ny, s * nr], va = this.vert(A, n, col, e), vd = this.vert(D, n, col, e); if (i) { this.idx(pa, pd, vd); this.idx(pa, vd, va); } pa = va; pd = vd; }
        else { if (i) this.quad(pa, pd, D, A, col, e); pa = A; pd = D; }
      }
    }
  }
  get empty() { return !this.nv; }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p.cut(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nr.cut(), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(this.c.cut(), 4, true));
    for (const k in this.sz) { const a = this.x[k].cut(); g.setAttribute(k, new THREE.BufferAttribute(a, this.sz[k], a instanceof Uint8Array)); }
    g.setIndex(new THREE.BufferAttribute(this.nv > 65535 ? this.i.cut() : Uint16Array.from(this.i.cut()), 1)); g.computeBoundingSphere(); return g;
  }
}
export const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// Divide a vila em quadrados para que só se desenhe o que está à vista.
export class Tiles {
  constructor(size, make) { this.s = size; this.make = make; this.m = new Map(); }
  at(x, z) { const k = Math.floor(x / this.s) + ',' + Math.floor(z / this.s); let g = this.m.get(k); if (!g) this.m.set(k, g = this.make()); return g; }
  values() { return [...this.m.values()]; }
  clear() { this.m.clear(); }
}
