import { THREE, Geo, rgb, clamp, lerp, damp, rnd, pick, TAU, wrap, hash } from './util.js';

const DARK = rgb(0x17181a), GLASS = rgb(0x1c2830), CHR = rgb(0xb9bdc0), WHT = [1, 1, 1], P1 = { aP: 1 }, P0 = { aP: 0 };
// Carroçaria: secções ao longo do comprimento e uma cabine com vidros
function body(o) {
  const g = new Geo({ aP: 1 }), hw = o.w / 2, q = (a, b, c, d, col, e) => g.quad(a, b, c, d, col, e), S = o.sec.map(([z, yb, belt, top, wf]) => { const w = hw * (wf || 1); return [[w * .9, yb, z], [w, yb + .16, z], [w, belt, z], [w * .88, top, z]]; }), mir = p => [-p[0], p[1], p[2]];
  for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; for (let j = 0; j < 3; j++) { const c = j === 0 && !o.plain ? DARK : WHT, e = j === 0 && !o.plain ? P0 : P1; q(a[j], b[j], b[j + 1], a[j + 1], c, e); q(mir(b[j]), mir(a[j]), mir(a[j + 1]), mir(b[j + 1]), c, e); } q(a[3], b[3], mir(b[3]), mir(a[3]), WHT, P1); q(b[0], a[0], mir(a[0]), mir(b[0]), DARK, P0); }
  const F = S[S.length - 1], K = S[0]; for (let j = 0; j < 3; j++) { q(F[j], mir(F[j]), mir(F[j + 1]), F[j + 1], j ? WHT : DARK, j ? P1 : P0); q(mir(K[j]), K[j], K[j + 1], mir(K[j + 1]), j ? WHT : DARK, j ? P1 : P0); }
  const inset = (a, b, c, d, m, n, col, e = P0) => { const L = (p, r, t) => p.map((v, i) => lerp(v, r[i], t)), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1, O = p => p.map((x, i) => x + N[i] / l * .012), bl = (s, t) => O(L(L(a, b, s), L(d, c, s), t)); g.quad(bl(m, n), bl(1 - m, n), bl(1 - m, 1 - n), bl(m, 1 - n), col, e); };
  for (const c of o.cab) { // [z0,z1 base; z0,z1 teto; y base; y teto]
    const [b0, b1, t0, t1, yb, yt, fr = .92, tr = .76] = c, B = [[hw * fr, yb, b0], [hw * fr, yb, b1], [-hw * fr, yb, b1], [-hw * fr, yb, b0]], T = [[hw * tr, yt, t0], [hw * tr, yt, t1], [-hw * tr, yt, t1], [-hw * tr, yt, t0]], rc = o.roof ? rgb(o.roof) : WHT, re = o.roof ? P0 : P1;
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.quad(B[j], B[i], T[i], T[j], WHT, P1); if (!o.blind || i !== o.blind - 1) { if (i % 2 === 0) { const mid = t => t.map((v, k) => lerp(v[0], v[1], .5)); const bi = B[j], bj = B[i], M = bi.map((v, k) => (v + bj[k]) / 2), N = T[j].map((v, k) => (v + T[i][k]) / 2); if (o.van) { const front = i === 0 ? 1 : 0; front ? inset(bi, M.map((v, k) => lerp(bi[k], bj[k], .3)), N.map((v, k) => lerp(T[j][k], T[i][k], .3)), T[j], .1, .12, GLASS) : inset(M.map((v, k) => lerp(bi[k], bj[k], .7)), bj, T[i], N.map((v, k) => lerp(T[j][k], T[i][k], .7)), .1, .12, GLASS); } else { inset(bi, M, N, T[j], .07, .1, GLASS); inset(M, bj, T[i], N, .07, .1, GLASS); } } else inset(B[j], B[i], T[i], T[j], .06, .1, GLASS); } }
    g.quad(T[0], T[1], T[2], T[3], rc, re, re, re, re, [0, 1, 0]); if (o.roof) g.box(0, yt, (t0 + t1) / 2, hw * tr * 2.02, .03, t1 - t0 + .03, rc, P0);
  }
  const zf = o.sec[o.sec.length - 1][0], zb = o.sec[0][0], y = o.ly || .62; for (const s of [-1, 1]) { g.box(s * hw * .64, y, zf - .012, .34, .135, .06, rgb(0xeef1ee), P0); g.box(s * hw * .84, y + .015, zf - .012, .07, .1, .065, rgb(0xe8862a), P0); g.box(s * hw * .72, y + .02, zb + .015, .26, .18, .07, rgb(0xc01818), P0); g.box(s * (hw + .09), o.my || .92, o.mz ?? .55, .16, .12, .1, WHT, P1); }
  // matrículas: faixa azul à esquerda de quem lê e três grupos de letras
  for (const [Y, Z, s] of [[Math.max(.31, y - .16), zf + .045, 1], [y + .0, zb - .02, -1]]) { g.box(0, Y, Z, .52, .115, .04, rgb(0xf4f4f0), P0); g.box(s * -.236, Y + .004, Z + s * .021, .046, .107, .004, rgb(0x1c4fa8), P0); for (const k of [-1, 0, 1]) g.box(s * (k * .142 + .022), Y + .03, Z + s * .021, .1, .056, .004, DARK, P0); } g.box(0, y - .02, zf, hw * .7, .13, .05, DARK, P0); g.box(0, .3, zf - .02, o.w * .96, .16, .14, DARK, P0); g.box(0, .3, zb + .02, o.w * .96, .16, .14, DARK, P0);
  for (const [x, z, r] of o.wh) for (const s of [-1, 1]) { const n = 12, X = s * (hw + .006), c = [X, r, z]; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, R = r * 1.2; g.tri(c, [X, Math.max(.16, r + Math.sin(a) * R), z + Math.cos(a) * R], [X, Math.max(.16, r + Math.sin(b) * R), z + Math.cos(b) * R], DARK, P0, P0, P0, [s, 0, 0]); } }
  o.extra?.(g, hw); return g.build();
}
const car = (L, w, roof, o = {}) => { const h = L / 2, hd = o.hood || .86, r = o.r || .31; return Object.assign({ w, sec: [[-h, .3, .62, hd - .04, .93], [-h + .18, .22, .7, hd + .02, 1], [-h * .55, .2, .72, hd + .03], [h * .4, .2, .72, hd + .02], [h - .3, .22, .66, hd - .14, .98], [h, .3, .56, hd - .26, .88]], cab: [[-h + (o.sed ? .75 : .12), h * .46, -h + (o.sed ? 1.25 : .42), h * .1, hd, roof]], wh: [[0, h * .6, r], [0, -h * .6, r]], mz: h * .34, my: hd + .06, ly: hd - .41 }, o); };
export const TYPES = {
  sardinha: { name: 'Sardinha 1.2', acc: 6.4, max: 32, mass: 1, r: .8, half: 1.15, hp: 100, seat: [.33, .28, 0], ...car(3.7, 1.62, 1.42), cols: [0xecebe6, 0xecebe6, 0xb6babc, 0x7d858a, 0x34404a, 0x8e1f22, 0x2f5b8c, 0x1b1d20] },
  raposa: { name: 'Raposa Break', acc: 7, max: 37, mass: 1.15, r: .85, half: 1.4, hp: 110, seat: [.36, .24, -.1], ...car(4.3, 1.72, 1.42, { sed: 1 }), cols: [0x20262c, 0x9ba0a3, 0xeeede9, 0xeeede9, 0x24405e, 0x5a2424, 0x6b7074, 0x15171a] },
  falcao: { name: 'Falcão RS', acc: 12, max: 54, mass: 1.1, r: .86, half: 1.35, hp: 95, seat: [.36, .1, -.2], ...car(4.2, 1.82, 1.2, { sed: 1, hood: .76, r: .33, extra(g, hw) { g.box(0, .98, -1.98, hw * 1.8, .05, .32, WHT, P1); for (const s of [-1, 1]) { g.box(s * .6, .78, -1.98, .06, .22, .1, DARK, P0); g.box(s * .2, .775, .9, .22, .02, 2, rgb(0x16181a), P0); } } }), cols: [0xe0a818, 0xc8281e, 0x1e62b0, 0xf0f0ee] },
  guarda: { name: 'Patrulha da Guarda', acc: 9.4, max: 46, mass: 1.25, r: .86, half: 1.4, hp: 140, cop: 1, seat: [.36, .24, -.1], ...car(4.4, 1.76, 1.44, { sed: 1, extra(g, hw) { const G = rgb(0x1f6b3a); for (const s of [-1, 1]) g.box(s * (hw + .004), .5, -.1, .02, .2, 3.1, G, P0); g.box(0, 1.45, -.35, 1.1, .1, .26, rgb(0x202428), P0); g.box(.32, 1.5, -.35, .4, .1, .24, rgb(0x2a62ff), P0); g.box(-.32, 1.5, -.35, .4, .1, .24, rgb(0x2a62ff), P0); g.box(0, .895, 1.2, 1.1, .01, .5, G, P0); } }), cols: [0xf4f4f0] },
  taxi: { name: 'Táxi', acc: 7.4, max: 39, mass: 1.15, r: .85, half: 1.4, hp: 120, taxi: 1, seat: [.36, .24, -.1], ...car(4.4, 1.74, 1.44, { sed: 1, roof: 0x4fae8a, extra(g) { g.box(0, 1.48, -.35, .5, .16, .16, rgb(0xfff0b0), P0); } }), cols: [0x15171a] },
  ceifeira: { name: 'Ceifeira 4x4', acc: 7.8, max: 36, mass: 1.6, r: .92, half: 1.6, hp: 160, seat: [.38, .5, .2], w: 1.86, sec: [[-2.45, .5, .8, .98, 1], [-.4, .42, .84, 1], [1, .42, .86, 1.06], [2.2, .45, .8, .98, .98], [2.4, .5, .72, .82, .92]], cab: [[-.45, 1.25, -.35, .75, 1.02, 1.8]], wh: [[0, 1.5, .39], [0, -1.5, .39]], ly: .64, my: 1.12, mz: .95, extra(g, hw) { g.box(0, 1.0, -1.45, hw * 1.6, .03, 1.85, rgb(0x33312c), P0); for (const s of [-1, 1]) g.box(s * hw * .9, .96, -1.45, .1, .3, 2, WHT, P1); g.box(0, .96, -2.4, hw * 1.8, .3, .08, WHT, P1); g.box(.2, 1.02, -1.5, 1, .4, .8, rgb(0x8a6a3c), P0); }, cols: [0xe4e2da, 0x5b6166, 0x4a5a3c, 0x2f3f52, 0x8c2f26] },
  carrinha: { name: 'Carrinha de Entregas', acc: 6.2, max: 33, mass: 1.7, r: .95, half: 1.55, hp: 150, van: 1, seat: [.4, .5, .95], w: 1.86, plain: 1, sec: [[-2.3, .35, .95, 1.05, .97], [1.3, .3, .95, 1.05], [2.1, .32, .8, .92, .97], [2.35, .36, .7, .78, .9]], cab: [[-2.28, 1.62, -2.22, .95, 1.05, 2.1, .96, .88]], wh: [[0, 1.45, .34], [0, -1.45, .34]], ly: .58, my: 1.25, mz: 1.3, extra(g, hw) { const B = rgb(0x7a3b1c); for (const s of [-1, 1]) { g.box(s * (hw * .925), 1.28, -1.2, .03, .5, 1.6, B, P0); g.box(s * (hw * .945), 1.4, -1.2, .02, .26, .3, rgb(0xf4e4c4), P0); } }, cols: [0xf2f0ea, 0xf2f0ea, 0xe6e4dd, 0x7f97a6] },
  trator: { name: 'Trator Azinho 50', acc: 4.2, max: 14, mass: 2.6, r: .95, half: 1.0, hp: 260, trator: 1, seat: [0, .95, -.55], w: 1.0, plain: 1, open: 1, sec: [[-1.1, .7, 1, 1.1, .8], [-.1, .6, 1.05, 1.15, .8], [.1, .6, 1.25, 1.4, .72], [1.5, .62, 1.2, 1.32, .66], [1.62, .66, 1.1, 1.2, .6]], cab: [], wh: [[0, 1.15, .42], [0, -.75, .76]], ly: 1.05, my: -3, extra(g) { for (const s of [-1, 1]) { g.box(s * .72, 1.4, -.75, .42, .07, 1.2, WHT, P1); g.box(s * .5, 1.1, -1.05, .06, 1.35, .06, DARK, P0); g.box(s * .5, 1.1, -.0, .06, 1.35, .06, DARK, P0); } g.box(0, 2.43, -.5, 1.3, .07, 1.35, WHT, P1); g.box(-.25, 1.35, .9, .08, .9, .08, DARK, P0); g.box(0, 1.08, -.62, .5, .1, .5, DARK, P0); g.box(0, 1.08, -.88, .5, .5, .08, DARK, P0); }, cols: [0xc83a22, 0x2f6fae, 0x3f7a34] },
  zorra: { name: 'Zorra 50', acc: 7.5, max: 28, mass: .4, r: .42, half: .55, hp: 60, bike: 1, seat: [0, .78, -.25], w: .3, custom() { const g = new Geo({ aP: 1 }); g.box(0, .62, .12, .24, .22, .5, WHT, P1, 0, .7, .9); g.box(0, .74, -.38, .24, .09, .7, DARK, P0); g.box(0, .32, 0, .24, .28, .4, CHR, P0); g.box(0, .5, -.58, .1, .1, .5, WHT, P1); g.box(0, .55, .58, .07, .5, .08, CHR, P0); g.box(0, 1, .5, .66, .05, .05, DARK, P0); g.box(0, .84, .62, .16, .16, .12, rgb(0xfff2c8), P0); g.box(0, .62, -.86, .12, .08, .05, rgb(0xc01818), P0); g.box(0, .66, .66, .13, .05, .4, WHT, P1); g.box(.12, .28, -.45, .07, .08, .8, CHR, P0); return g.build(); }, wh: [[0, .62, .29], [0, -.62, .29]], cols: [0xc83028, 0x2458a0, 0xe0c040, 0x2f7a48] },
};
const wheelGeo = () => { const g = new Geo(), n = 14, P = (r, a, x) => [x, Math.sin(a) * r, Math.cos(a) * r]; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, D = [.055, .055, .06]; g.quad(P(1, a, -.5), P(1, b, -.5), P(1, b, .5), P(1, a, .5), D, {}, {}, {}, {}, [0, Math.sin(a), Math.cos(a)]); for (const s of [-1, 1]) { g.quad(P(1, a, s * .5), P(1, b, s * .5), P(.62, b, s * .52), P(.62, a, s * .52), D, {}, {}, {}, {}, [s, 0, 0]); g.tri([s * .45, 0, 0], P(.62, a, s * .52), P(.62, b, s * .52), i % 3 ? [.55, .56, .58] : [.22, .22, .24], {}, {}, {}, [s, 0, 0]); } } return g.build(); };

const m4 = () => new THREE.Matrix4(), MV = m4(), MW = m4(), T = m4(), R = m4(), Sc = m4(), cc = new THREE.Color(), MAX = 46;
export class Garage {
  constructor(scene) {
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x666666, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aP;').replace('#include <color_vertex>', 'vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb*=mix(vec3(1.),instanceColor.rgb,aP);\n#endif'); };
    this.m = {}; for (const k in TYPES) { const t = TYPES[k]; const m = this.m[k] = new THREE.InstancedMesh(t.custom ? t.custom() : body(t), mat, MAX); m.setColorAt(0, cc); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
    this.w = new THREE.InstancedMesh(wheelGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 400); this.w.frustumCulled = false; this.w.castShadow = true; scene.add(this.w);
  }
  draw(list) {
    for (const k in this.m) this.m[k].count = 0; let n = 0;
    for (const v of list) { const m = this.m[v.type], t = v.t; if (m.count >= MAX) continue; MV.makeRotationY(v.h).setPosition(v.x, v.y, v.z).multiply(R.makeRotationX(v.pitch)).multiply(R.makeRotationZ(v.roll)); v.mat.copy(MV); m.setMatrixAt(m.count, MV); m.setColorAt(m.count++, cc.copy(v.col).multiplyScalar(v.hp <= 0 ? .15 : 1));
      for (let i = 0; i < t.wh.length; i++) { const [, z, r] = t.wh[i]; for (const s of t.bike ? [0] : [-1, 1]) { if (n >= 400) break; const wd = t.bike ? .1 : t.trator ? (i ? .42 : .24) : .22; MW.copy(MV).multiply(T.makeTranslation(s * (t.trator ? .72 : t.w / 2 - .09), r, z)); if (!i) MW.multiply(R.makeRotationY(-v.st * .55)); MW.multiply(R.makeRotationX(v.spin / r)).multiply(Sc.makeScale(wd, r, r)); this.w.setMatrixAt(n++, MW); } } }
    for (const k in this.m) { this.m[k].instanceMatrix.needsUpdate = true; this.m[k].instanceColor.needsUpdate = true; } this.w.count = n; this.w.instanceMatrix.needsUpdate = true;
  }
}

export class Vehicle {
  constructor(type, x, z, h, w, color) { const t = this.t = TYPES[type]; Object.assign(this, { type, x, z, h, w, y: w.H(x, z), vx: 0, vz: 0, vy: 0, v: 0, lat: 0, st: 0, spin: 0, pitch: 0, roll: 0, hp: t.hp, thr: 0, steer: 0, hand: 0, driver: null, ai: null, col: new THREE.Color(color ?? pick(t.cols)), mat: new THREE.Matrix4(), hitT: 0, burn: 0, crash: 0, air: 0, skid: 0, idle: 0 }); this.pousa(); }
  // Chão debaixo dos eixos. O relevo é contínuo; os lancis e os patamares são degraus, por isso vão à parte (lf, lb, lr), para cada eixo os subir com calma.
  solo() {
    const w = this.w, { x, z } = this, a = this.t.half, S = Math.sin(this.h), C = Math.cos(this.h), tf = w.T0(x + S * a, z + C * a), tb = w.T0(x - S * a, z - C * a), tr = w.T0(x - C * .7, z + S * .7), tl = w.T0(x + C * .7, z - S * .7);
    return { tf, tb, r: Math.atan2(tl - tr, 1.4), lf: w.H(x + S * a, z + C * a) - tf, lb: w.H(x - S * a, z - C * a) - tb, lr: this.t.bike ? 0 : clamp(Math.atan2(w.H(x + C * .7, z - S * .7) - tl - w.H(x - C * .7, z + S * .7) + tr, 1.5), -.12, .12) };
  }
  // Suspensão: aproxima cada eixo do chão que tem por baixo. Sem dt, o carro fica logo assente: ao aparecer, ou quando é mudado de sítio.
  molas(dt) {
    const g = this.solo(), eixo = (de, para) => dt === undefined || Math.abs(para - de) > .6 ? para : damp(de, para, 15, dt); this.lf = eixo(this.lf, g.lf); this.lb = eixo(this.lb, g.lb); this.lr = dt === undefined ? g.lr : damp(this.lr, g.lr, 7, dt);
    this.mexe = Math.abs(this.lf - g.lf) + Math.abs(this.lb - g.lb) + Math.abs(this.lr - g.lr) > .006; g.y = (g.tf + g.tb + this.lf + this.lb) / 2 + .02; g.p = -Math.atan2(g.tf + this.lf - g.tb - this.lb, this.t.half * 2); g.r = this.t.bike ? 0 : g.r + this.lr; return g;
  }
  pousa(dt) { const g = this.molas(dt); this.y = g.y; this.pitch = g.p; this.roll = g.r; this.vy = this.air = 0; }
  get speed() { return Math.hypot(this.vx, this.vz); }
  step(dt, solid = true) {
    const t = this.t, w = this.w, on = this.hp > 0; let fx = Math.sin(this.h), fz = Math.cos(this.h), v = this.vx * fx + this.vz * fz, u = this.vx * -fz + this.vz * fx; this.crash = 0;
    const steerMax = t.bike ? .5 : .6; this.st = damp(this.st, clamp(this.steer, -1, 1), 9, dt);
    if (!this.air) {
      const th = on ? this.thr : 0; if (th * v < -.5) v += Math.sign(th) * 17 * dt; else if (th) v += th * t.acc * (th < 0 ? .7 : 1) * Math.max(0, 1 - Math.abs(v) / (th < 0 ? 9 : t.max * (this.rough ? .62 : 1))) * dt;
      const slope = w.T0(this.x + fx, this.z + fz) - w.T0(this.x - fx, this.z - fz); v -= slope * 2.6 * dt * (Math.abs(v) > .3 || th ? 1 : 0);
      if (this.hand) v -= Math.sign(v) * Math.min(Math.abs(v), 9 * dt); v -= v * (.12 + (this.rough ? .25 : 0)) * dt; if (!th) v -= Math.sign(v) * Math.min(Math.abs(v), (this.driver ? 1.6 : 5) * dt);
      const ang = this.st * steerMax / (1 + Math.abs(v) * .045); let yaw = v / (t.half * 2 * .95) * Math.tan(ang); const lim = (this.hand ? 17 : 12.5) / Math.max(4, Math.abs(v)); yaw = clamp(yaw, -lim, lim); if (this.hand && Math.abs(v) > 5) yaw *= 1.35;
      this.yaw = yaw; const nh = this.h + yaw * dt * -1; const wx = fx * v - fz * u, wz = fz * v + fx * u; this.h = nh; fx = Math.sin(nh); fz = Math.cos(nh); v = wx * fx + wz * fz; u = wx * -fz + wz * fx; const u0 = u; u *= Math.exp(-(this.hand ? 1.5 : this.rough ? 4 : 7.5) * dt); v += Math.sign(v) * Math.abs(u0 - u) * .22; this.skid = Math.abs(u);
    }
    this.v = v; this.lat = u; this.vx = fx * v - fz * u; this.vz = fz * v + fx * u;
    const D = Math.hypot(this.vx, this.vz) * dt, n = Math.max(1, Math.ceil(D / .7));
    // paredes: quem conduz bate e pára; os carros do trânsito afastam-se aos poucos, para não darem puxões nas esquinas apertadas
    for (let k = 0; k < n; k++) { this.x += this.vx * dt / n; this.z += this.vz * dt / n; if (solid) for (const s of t.half > .8 ? [1, -1, 0] : [1, -1]) { const ox = fx * s * t.half, oz = fz * s * t.half, h = w.push(this.x + ox, this.z + oz, t.r, this.y + .3); if (h.n) { const ex = h.px - ox - this.x, ez = h.pz - oz - this.z, m = this.ai?.kind === 'traffic' ? clamp(1.5 * dt / (Math.hypot(ex, ez) || 1), .3, 1) : 1; this.x += ex * m; this.z += ez * m; const vn = this.vx * h.x + this.vz * h.z; if (vn < 0) { this.vx -= h.x * vn * 1.25; this.vz -= h.z * vn * 1.25; this.vx *= 1 - .6 * dt; this.vz *= 1 - .6 * dt; this.crash = Math.max(this.crash, -vn); if (s) { const c = (fx * h.z - fz * h.x) * s; this.h += clamp(-vn, 0, 8) * .012 * -Math.sign(c); } } } } }
    const L = 700; this.x = clamp(this.x, w.x0 + 25, w.x0 + w.size - 25); this.z = clamp(this.z, w.z0 + 25, w.z0 + w.size - 25);
    const g = this.molas(dt); this.vy -= 13 * dt; let y = this.y + this.vy * dt;
    // As rodas acompanham o chão. Só levanta quem passa uma lomba muito depressa, ou quando o chão acaba.
    if (!this.air && y > g.y && y - g.y < .4 && (this.ai || this.vy < 2.4)) y = g.y;
    if (y <= g.y) { if (this.air > .35) this.crash = Math.max(this.crash, -this.vy * .5); y = g.y; this.vy = clamp((g.tf - g.tb) / (t.half * 2) * v, -6, 6); this.air = 0; } else this.air += dt; this.y = y;
    if (!this.air) { this.pitch = damp(this.pitch, g.p - clamp(this.thr * .02, -.03, .03), 14, dt); this.roll = damp(this.roll, t.bike ? clamp((this.yaw || 0) * v * .07, -.6, .6) : g.r - clamp((this.yaw || 0) * v * .006, -.07, .07), 12, dt); }
    this.spin += v * dt; if (this.crash > 4) this.hp -= (this.crash - 3) * 1.5 * (t.trator ? .4 : 1) * (this.tough === undefined ? 1 : Math.min(1, this.tough));
  }
}
// Choque entre dois veículos, com círculos à frente e atrás
export function bump(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 30 || Math.abs(a.y - b.y) > 2) return 0; let imp = 0;
  for (const i of [1, -1]) for (const j of [1, -1]) { const ax = a.x + Math.sin(a.h) * i * a.t.half * .8, az = a.z + Math.cos(a.h) * i * a.t.half * .8, bx = b.x + Math.sin(b.h) * j * b.t.half * .8, bz = b.z + Math.cos(b.h) * j * b.t.half * .8; let nx = bx - ax, nz = bz - az; const d = Math.hypot(nx, nz) || .01, o = a.t.r + b.t.r - d; if (o <= 0) continue; nx /= d; nz /= d; const ma = a.t.mass, mb = b.t.mass, k = mb / (ma + mb); a.x -= nx * o * k; a.z -= nz * o * k; b.x += nx * o * (1 - k); b.z += nz * o * (1 - k);
    const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn > 0) { const J = vn * 1.3; a.vx -= nx * J * k; a.vz -= nz * J * k; b.vx += nx * J * (1 - k); b.vz += nz * J * (1 - k); a.h += (i * (Math.sin(a.h) * nz - Math.cos(a.h) * nx)) * vn * .006 * k; b.h -= (j * (Math.sin(b.h) * nz - Math.cos(b.h) * nx)) * vn * .006 * (1 - k); imp = Math.max(imp, vn); } }
  return imp;
}

// Condução automática por perseguição de pontos. route: lista de {x,z}
// pode já apontar ao ponto seguinte do caminho? só se não houver uma esquina de casa ou a ponta de um muro pelo meio
const passa = (v, p, q) => { const dx = p.x - v.x, dz = p.z - v.z; if (dx * dx + dz * dz < 5 || dx * Math.sin(v.h) + dz * Math.cos(v.h) < 0) return true; const X = q.x - v.x, Z = q.z - v.z, l = Math.hypot(X, Z) || 1, m = v.t.r * .8 / l; return [1, -1].every(s => v.w.ray(v.x - Z * m * s, v.z + X * m * s, q.x - Z * m * s, q.z + X * m * s, v.y + .6, v.y + .6) >= 1); };
export function drive(v, dt, route, o = {}) {
  const sp = v.speed, look = 3.5 + sp * .55; while (route.length > 1 && Math.hypot(route[0].x - v.x, route[0].z - v.z) < look && (o.race || passa(v, route[0], route[1]))) route.shift(); if (!route.length) { v.thr = 0; v.hand = 1; return; }
  const p = route[0], a = wrap(Math.atan2(p.x - v.x, p.z - v.z) - v.h); let max = o.max || 11; max *= clamp(1.35 - Math.abs(a), .3, 1);
  // trava antes das curvas: raio de cada curva à frente e distância que falta
  for (let i = 0, D = Math.hypot(p.x - v.x, p.z - v.z); i < route.length - 4 && D < 5 + sp * sp / 11; i++) { const A = route[i], B = route[i + 2], C = route[i + 4], l1 = Math.hypot(B.x - A.x, B.z - A.z), l2 = Math.hypot(C.x - B.x, C.z - B.z), t = Math.abs(wrap(Math.atan2(C.x - B.x, C.z - B.z) - Math.atan2(B.x - A.x, B.z - A.z))); if (t > .12) max = Math.min(max, Math.sqrt((o.race ? 6.5 : 4) * Math.max(3, (l1 + l2) / 2) / t + 2 * 5.5 * Math.max(0, D - 2))); D += Math.hypot(route[i + 1].x - A.x, route[i + 1].z - A.z); }
  if (o.slow !== undefined) max = Math.min(max, o.slow);
  if (v.rev > 0) { v.rev -= dt; v.thr = -.8; v.steer = -(v.rs || 1); v.hand = 0; return; }
  if (Math.abs(a) > 2.1 && sp < 6) { v.thr = -.6; v.steer = Math.sign(a); v.hand = 0; return; }
  v.steer = clamp(-a * 1.9, -1, 1); const e = max - v.v; v.thr = e > 0 ? clamp(e * .5, .12, 1) : e < -1.5 ? -clamp(-e * .25, 0, 1) : 0; if (max < .3 && sp < 1.2) { v.thr = 0; v.hand = 1; } else v.hand = 0;
  if (sp < .7 && max > 2) { v.idle += dt; if (v.idle > 1.6) { v.idle = 0; v.rev = 1.1; v.rs = Math.sign(a) || 1; } } else v.idle = 0;
}
