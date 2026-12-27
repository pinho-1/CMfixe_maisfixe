import { THREE, Geo, rgb, clamp, lerp, damp, rnd, pick, TAU, wrap, hash } from './util.js';

// Todas as pessoas são desenhadas com poucas malhas instanciadas: uma chamada por tipo de peça, sejam 5 ou 80 pessoas.
const M = () => new THREE.Matrix4(), R = M(), T = M(), S = M(), A = M(), B = M(), C = M(), D = M(), col = new THREE.Color();
const part = f => { const g = new Geo(); f(g); return g.build(); }, W = [1, 1, 1];
const GEO = {
  limb: part(g => g.lathe(0, -1, 0, [[.01, -.06], [.62, 0], [.8, .1], [1, .86], [.82, 1.02], [.01, 1.1]], 7, W)),
  torso: part(g => { const P = [[.02, -.03, .02], [.155, 0, .1], [.15, .16, .098], [.195, .38, .12], [.175, .49, .1], [.07, .55, .07], [.01, .56, .01]]; const n = 10; for (let i = 0; i < n; i++) for (let j = 0; j < P.length - 1; j++) { const q = (k, a) => { const t = a / n * TAU, [w, h, d] = P[k]; return [Math.cos(t) * w, h, Math.sin(t) * d]; }, N = (k, a) => { const t = a / n * TAU; return [Math.cos(t) * .8, .1, Math.sin(t)]; }; const v = [[j, i], [j + 1, i], [j + 1, i + 1], [j, i + 1]].map(([k, a]) => g.vert(q(k, a), N(k, a), W)); g.idx(v[0], v[1], v[2]); g.idx(v[0], v[2], v[3]); } }),
  head: part(g => { g.lathe(0, 0, 0, [[.045, -.06], [.05, .02], [.085, .05], [.108, .12], [.105, .2], [.07, .26], [.01, .275]], 10, W); g.box(0, .125, .105, .024, .04, .03, [.9, .85, .85]); for (const s of [-1, 1]) { g.box(s * .04, .15, .098, .022, .018, .012, [.07, .06, .06]); g.box(s * .04, .178, .1, .034, .008, .012, [.25, .2, .18]); g.box(s * .106, .12, 0, .02, .05, .03, W); } g.box(0, .085, .096, .042, .01, .014, [.62, .4, .4]); }),
  hair: part(g => { g.lathe(0, 0, -.012, [[.108, .13], [.119, .19], [.09, .27], [.01, .292]], 10, W); g.box(0, .07, -.075, .19, .13, .07, W); }),
  long: part(g => { g.lathe(0, 0, -.012, [[.11, .13], [.121, .19], [.09, .27], [.01, .292]], 10, W); g.box(0, -.08, -.085, .21, .3, .07, W, {}, 0, 1.02); }),
  hat: part(g => { g.lathe(0, .17, 0, [[.13, 0], [.135, .05], [.1, .1], [.01, .11]], 10, W); g.box(0, .175, .12, .16, .018, .09, W); }),
  skirt: part(g => g.lathe(0, -.62, 0, [[.24, 0], [.2, .3], [.15, .64]], 10, W)),
};
const CAP = { limb: 1300, torso: 170, head: 90, hair: 90, long: 90, hat: 90, skirt: 90 };

export class Crowd {
  constructor(scene) {
    this.m = {}; const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const k in GEO) { const m = this.m[k] = new THREE.InstancedMesh(GEO[k], mat, CAP[k]); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, col); scene.add(m); }
  }
  begin() { for (const k in this.m) this.m[k].count = 0; }
  put(k, m, c) { const q = this.m[k]; if (q.count >= CAP[k]) return; q.setMatrixAt(q.count, m); q.setColorAt(q.count++, c); }
  end() { for (const k in this.m) { const m = this.m[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  limb(par, x, y, z, rx, rz, len, r, c, out) { out.multiplyMatrices(par, T.makeTranslation(x, y, z)); R.makeRotationX(rx); out.multiply(R); if (rz) out.multiply(R.makeRotationZ(rz)); this.put('limb', S.multiplyMatrices(out, B.makeScale(r, len, r)), c); }
  draw(p) {
    const L = p.look, k = p.scale || 1, sp = p.anim, ph = p.phase; let hip = .9, lean = 0, l1 = 0, l2 = 0, k1 = 0, k2 = 0, a1 = 0, a2 = 0, e1 = -.18, e2 = -.18, sx = .06, tw = 0, bob = 0, root = 0;
    const s = Math.sin(ph), c = Math.cos(ph), run = clamp((sp - 1.8) / 3, 0, 1), am = clamp(sp / 1.4, 0, 1) * lerp(.52, .95, run);
    l1 = -s * am; l2 = s * am; k1 = Math.max(0, c) * am * lerp(.9, 1.7, run); k2 = Math.max(0, -c) * am * lerp(.9, 1.7, run); a1 = s * am * .85; a2 = -s * am * .85; e1 = e2 = -.2 - run * 1.25; lean = run * .2; bob = Math.abs(c) * .035 * am;
    if (sp < .1) { bob = Math.sin(p.t * 1.7 + p.id) * .004; a1 = a2 = .03; }
    const st = p.pose;
    if (st === 'sit') { hip = .02; l1 = l2 = -1.45; k1 = k2 = 1.25; a1 = a2 = -1.0; e1 = e2 = -.5; sx = .04; bob = 0; }
    else if (st === 'ride') { hip = .02; l1 = l2 = -1.1; k1 = k2 = 1.5; a1 = a2 = -1.05; e1 = e2 = -.25; sx = .16; lean = .22; bob = 0; }
    else if (st === 'bench') { hip = .47; l1 = l2 = -1.5; k1 = k2 = 1.45; a1 = a2 = -.5; e1 = e2 = -.7; bob = 0; }
    else if (st === 'down') { root = -1.5 * clamp(p.poseT * 3.4, 0, 1); hip = lerp(.9, .16, clamp(p.poseT * 3.4, 0, 1)); l1 = -.3; l2 = .15; k1 = .6; k2 = .2; a1 = -.6; a2 = .5; sx = .4; bob = 0; lean = 0; }
    else if (st === 'hands') { a1 = a2 = -2.7; e1 = e2 = -.5; }
    else if (st === 'aim') { a1 = -1.5; a2 = -1.35; e1 = -.05; e2 = -1.3; }
    else if (st === 'talk') { a1 = -.45 + Math.sin(p.t * 3.1) * .25; e1 = -1.15 + Math.sin(p.t * 4.3) * .35; }
    else if (st === 'dance') { const q = p.t * 5 + p.id; a1 = a2 = -2.4 + Math.sin(q) * .25; e1 = e2 = -.7; l1 = Math.sin(q) * .3; k1 = Math.max(0, -Math.sin(q)) * .8; k2 = Math.max(0, Math.sin(q)) * .8; tw = Math.sin(q * .5) * .5; bob = Math.abs(Math.sin(q)) * .05; }
    else if (st === 'swim') { root = 1.42; hip = 0; bob = Math.sin(p.t * 5) * .03; l1 = Math.sin(p.t * 9) * .32; l2 = -l1; k1 = k2 = .16; a1 = -p.t * 4.4; a2 = a1 + Math.PI; e1 = e2 = -.25; tw = Math.sin(p.t * 4.4) * .3; lean = 0; sx = .1; }
    else if (st === 'cheer') { a1 = a2 = -2.8 + Math.sin(p.t * 9 + p.id) * .25; e1 = e2 = -.2; bob = Math.abs(Math.sin(p.t * 7 + p.id)) * .12; }
    if (p.punch > 0) { const q = Math.sin(clamp(1 - p.punch / .32, 0, 1) * Math.PI); if (p.arm) { a2 = -1.55 * q; e2 = -1.6 * (1 - q); a1 = -.7; e1 = -1.8; } else { a1 = -1.55 * q; e1 = -1.6 * (1 - q); a2 = -.7; e2 = -1.8; } tw = (p.arm ? -1 : 1) * .5 * q; }
    if (p.kick > 0) { const q = 1 - p.kick / .3; l2 = q < .35 ? q * 2.2 : lerp(.77, -1.35, (q - .35) / .65); k2 = q < .35 ? q * 3 : lerp(1.05, .05, (q - .35) / .65); l1 = .12; k1 = .15; a1 = -.9 * q; a2 = .5 * q; lean = -.12; }
    if (p.air) { l1 = -.7; l2 = .3; k1 = 1; k2 = .5; a1 = -.9; a2 = -.6; }
    A.makeRotationY(p.h); A.setPosition(p.x, p.y + (hip + bob) * k, p.z); if (p.roll) A.multiply(R.makeRotationZ(p.roll)); if (p.pitch) A.multiply(R.makeRotationX(p.pitch)); if (root) A.multiply(R.makeRotationX(root)); if (k !== 1) A.multiply(R.makeScale(k * (L.fat || 1), k, k * (L.fat || 1))); else if (L.fat) A.multiply(R.makeScale(L.fat, 1, L.fat));
    if (L.skirt) { this.put('skirt', A, L.leg); this.limb(A, .085, 0, 0, l1 * .5, 0, .84, .055, L.skin, C); this.put('limb', D.multiplyMatrices(C, T.makeTranslation(0, -.84, .05)).multiply(B.makeScale(.05, .07, .1)), L.shoe); this.limb(A, -.085, 0, 0, l2 * .5, 0, .84, .055, L.skin, C); this.put('limb', D.multiplyMatrices(C, T.makeTranslation(0, -.84, .05)).multiply(B.makeScale(.05, .07, .1)), L.shoe); }
    else for (const [x, l, n] of [[.088, l1, k1], [-.088, l2, k2]]) { this.limb(A, x, .02, 0, l, x > 0 ? sx * .5 : -sx * .5, .45, .082, L.leg, C); this.limb(C, 0, -.44, 0, n, 0, .43, .062, L.shorts ? L.skin : L.leg, D); this.put('limb', S.multiplyMatrices(D, T.makeTranslation(0, -.4, .055)).multiply(B.makeScale(.056, .085, .125)), L.shoe); }
    C.multiplyMatrices(A, R.makeRotationX(lean)); if (tw) C.multiply(R.makeRotationY(tw)); this.put('torso', C, L.top); if (L.vest) this.put('torso', D.copy(C).multiply(B.makeScale(1.07, .93, 1.12)), L.vest);
    for (const [x, a, e] of [[-.205, a1, e1], [.205, a2, e2]]) { this.limb(C, x, .46, 0, a, x > 0 ? sx + .05 : -sx - .05, .29, .054, L.top, D); this.limb(D, 0, -.285, 0, e, 0, .25, .043, L.slv ? L.top : L.skin, R1); this.put('limb', S.multiplyMatrices(R1, T.makeTranslation(0, -.23, 0)).multiply(B.makeScale(.042, .1, .035)), L.skin); }
    D.multiplyMatrices(C, T.makeTranslation(0, .57, .01)); if (p.nod) D.multiply(R.makeRotationX(p.nod)); this.put('head', D, L.skin); if (L.hair) this.put(L.long ? 'long' : 'hair', D, L.hair); if (L.hat) this.put('hat', D, L.hat);
  }
}
const R1 = M();
const c3 = h => new THREE.Color(h), SK = [0xe8b894, 0xd9a27c, 0xc78c64, 0xf0c6a4, 0xa8714c, 0x7a4c32].map(c3), HR = [0x2a1d16, 0x46301f, 0x1a1512, 0x6b4a2c, 0x8c8a86, 0xc9c5bd, 0xa8783c].map(c3), TOP = [0xf2f0ea, 0x2f4f7a, 0x8a2f2f, 0x3c6b4a, 0xd9a83a, 0x50545c, 0xc96f4a, 0x7fa6c9, 0x232830, 0xd98fa8, 0x6a5a8c].map(c3), LEG = [0x2a3448, 0x3a3a3e, 0x6a5a48, 0x1f2126, 0x5a6478, 0x8a7c66].map(c3);
export function randomLook(o = {}) {
  const old = Math.random() < .3, fem = Math.random() < .5; return Object.assign({ skin: SK[Math.random() * (Math.random() < .8 ? 4 : 6) | 0], hair: Math.random() < .06 && !fem ? null : old ? HR[4 + (Math.random() * 2 | 0)] : HR[Math.random() * 4 | 0], long: fem && Math.random() < .75, top: pick(TOP), leg: pick(LEG), shoe: c3(pick([0x1d1a18, 0x4a3424, 0xe8e6e2])), slv: Math.random() < .55, skirt: fem && Math.random() < .35, shorts: !fem && Math.random() < .2, hat: !fem && Math.random() < (old ? .6 : .12) ? c3(pick([0x3a3a3c, 0x5a4a38, 0x2a3448, 0xa03030])) : null, vest: Math.random() < .14 ? pick(LEG) : null, fat: rnd(.92, old ? 1.28 : 1.12) }, o);
}
export const LOOK = (o) => { const r = { shoe: c3(0x1d1a18), slv: true, fat: 1 }; for (const k in o) r[k] = typeof o[k] === 'number' && k !== 'fat' ? c3(o[k]) : o[k]; return r; };
let ID = 0;
export class Person {
  constructor(x, z, look, o = {}) { Object.assign(this, { x, z, y: 0, h: rnd(TAU), look: look || randomLook(), t: rnd(10), id: ++ID, phase: rnd(6), anim: 0, pose: null, poseT: 0, punch: 0, hp: 60, vx: 0, vz: 0, vy: 0, say: null, scale: rnd(.95, 1.05) }, o); }
  tick(dt) { this.t += dt; this.poseT += dt; this.phase += dt * (this.anim < .1 ? 0 : 3.6 + this.anim * 1.75); if (this.punch > 0) this.punch -= dt; if (this.kick > 0) this.kick -= dt; }
  setPose(p) { if (this.pose !== p) { this.pose = p; this.poseT = 0; } }
}

// Partículas: um conjunto aditivo (luzes, faíscas, fogo de artifício) e um normal (fumo, pó, pétalas)
export class FX {
  constructor(scene, add, max) {
    this.max = max; this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 4); this.s = new Float32Array(max); this.live = []; const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 1));
    this.u = { k: { value: 500 } }; const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'attribute vec4 aC;attribute float aS;varying vec4 v;uniform float k;void main(){v=aC;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(aS*k/max(.1,-q.z),420.);}', fragmentShader: `varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=${add ? 'pow(max(0.,1.-d),2.2)' : 'smoothstep(1.,.35,d)'};gl_FragColor=vec4(v.rgb,v.a*a);\n#include <colorspace_fragment>\n}` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 10; scene.add(o); this.n = 0;
  }
  begin() { this.n = 0; }
  dot(x, y, z, s, r, g, b, a = 1) { const i = this.n; if (i >= this.max) return; this.n++; this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.s[i] = s; this.c[i * 4] = r; this.c[i * 4 + 1] = g; this.c[i * 4 + 2] = b; this.c[i * 4 + 3] = a; }
  emit(o) { if (this.live.length < this.max * .7) this.live.push(Object.assign({ vx: 0, vy: 0, vz: 0, g: 0, life: 1, s: .5, grow: 0, a: 1, drag: 0 }, o, { t: 0 })); }
  end(dt) {
    const L = this.live; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.life) { L[i] = L[L.length - 1]; L.pop(); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; this.dot(p.x, p.y, p.z, p.s + p.grow * p.t, p.r, p.gg, p.b, p.a * (1 - p.t / p.life)); }
    this.g.setDrawRange(0, this.n); for (const k of ['position', 'aC', 'aS']) this.g.attributes[k].needsUpdate = true;
  }
}
