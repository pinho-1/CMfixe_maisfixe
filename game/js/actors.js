import { THREE, clamp, lerp, rnd, pick, TAU } from './util.js';
import { CORPO, QUANTAS } from './corpo.js';
import { fazGente, SOLTAS } from './gente.js';
import { U } from './mats.js';

// Todas as pessoas são desenhadas com poucas malhas instanciadas: uma chamada por tipo de peça, sejam 5 ou 80 pessoas.
const M = () => new THREE.Matrix4(), R = M(), T = M(), S = M(), A = M(), B = M(), C = M(), D = M(), col = new THREE.Color();
// Cabeças, troncos, mãos e chapéus: três cores por pessoa (iA, iB) em vez de uma, para vir tudo numa só chamada de desenho
class Lote {
  constructor(geo, mat, n, scene) { const m = this.m = new THREE.InstancedMesh(geo, mat, n); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); geo.setAttribute('iA', this.a); geo.setAttribute('iB', this.b); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); }
  put(M, a, b = a) { const m = this.m, i = m.count; if (i >= m.instanceMatrix.count) return; m.setMatrixAt(i, M); this.a.setXYZ(i, a.r, a.g, a.b); this.b.setXYZ(i, b.r, b.g, b.b); m.count++; }
  end() { const m = this.m; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = this.a.needsUpdate = this.b.needsUpdate = true; } }
}
const LONGE = 18, BRANCO = new THREE.Color(1, 1, 1);

export class Crowd {
  constructor(scene) {
    this.m = {}; this.l = {}; this.olho = null; const orla = (s, extra) => { s.uniforms.uNight = U.night; if (extra) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; attribute vec3 iA,iB;').replace('#include <color_vertex>', 'vColor=color; vColor.rgb*=aS<.5?vec3(1.):aS<1.5?iA:iB;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', 'float orla=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.)*clamp(dot(normalize(vNormal),viewMatrix[1].xyz)*.6+.5,0.,1.); totalEmissiveRadiance+=(diffuseColor.rgb*.5+.05)*orla*mix(vec3(.62,.72,.9),vec3(.10,.13,.24),uNight);'); };
    // luz de recorte do céu nas orlas, para as pessoas se destacarem do fundo
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), mat3 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => orla(s); mat3.onBeforeCompile = s => orla(s, true); mat3.customProgramCacheKey = () => 'gente';
    for (const k in CORPO) { const m = this.m[k] = new THREE.InstancedMesh(CORPO[k], mat, QUANTAS[k]); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, col); scene.add(m); }
    this.T = fazGente(); const lote = (g, n) => new Lote(g, mat3, n, scene); for (const k in this.T) { const t = this.T[k]; for (const [q, n] of [['perto', 60], ['longe', 90], ['tronco', 110], ['anca', 110], ['saia', 110]]) if (t[q]) this.l[k + q] = lote(t[q], n); } for (const k in SOLTAS) this.l[k] = lote(SOLTAS[k](), k === 'mao' ? 120 : k === 'luva' ? 300 : 90);
  }
  // cam: a cabeça e as mãos têm menos pormenor ao longe
  begin(cam) { this.olho = cam; for (const k in this.m) this.m[k].count = 0; for (const k in this.l) this.l[k].m.count = 0; }
  put(k, m, c) { const q = this.m[k]; if (q.count >= q.instanceMatrix.count) return; q.setMatrixAt(q.count, m); q.setColorAt(q.count++, c); }
  end() { for (const k in this.m) { const m = this.m[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } for (const k in this.l) this.l[k].end(); }
  limb(tipo, par, x, y, z, rx, rz, len, r, c, out) { out.multiplyMatrices(par, T.makeTranslation(x, y, z)); R.makeRotationX(rx); out.multiply(R); if (rz) out.multiply(R.makeRotationZ(rz)); this.put(tipo, S.multiplyMatrices(out, B.makeScale(r, len, r)), c); }
  draw(p) {
    const L = p.look, Q = this.T[L.tipo === 'gnr' ? (p.id % 3 ? 'cabo' : 'guarda') : L.tipo] || this.T.homem, [bal, passo, parado] = Q.jeito, larg = 1 + ((L.fat || 1) - 1) * .35, k = p.scale || 1, sp = p.anim, ph = p.phase; let z1 = 0, f1 = 0, z2 = 0, f2 = 0, hip = Q.perna, lean = 0, l1 = 0, l2 = 0, k1 = 0, k2 = 0, a1 = 0, a2 = 0, e1 = -.18, e2 = -.18, sx = .06, tw = 0, bob = 0, root = 0;
    const s = Math.sin(ph), c = Math.cos(ph), run = clamp((sp - 1.8) / 3, 0, 1), am = clamp(sp / 1.4, 0, 1) * lerp(.52 * passo, .95, run);
    l1 = -s * am; l2 = s * am; k1 = Math.max(0, c) * am * lerp(.9, 1.7, run); k2 = Math.max(0, -c) * am * lerp(.9, 1.7, run); a1 = s * am * .85; a2 = -s * am * .85; e1 = e2 = -.2 - run * 1.25; lean = run * .2; bob = Math.abs(c) * .035 * am;
    if (sp < .1) { bob = Math.sin(p.t * 1.7 + p.id) * .004; a1 = a2 = .03; }
    const st = p.pose, calmo = !st && !p.air && !(p.punch > 0) && !(p.kick > 0); let baston = 0, some = 0;
    // cada um tem o seu modo de estar parado: mãos nas ancas, no bolso ou apoiado na bengala
    if (calmo && sp < .1) { if (parado === 'ancas') { z1 = z2 = .72; f1 = f2 = -1.5; a1 = a2 = .12; e1 = e2 = -.35; } else if (parado === 'bolso') { a1 = .22; e1 = -.62; z1 = .16; f1 = -.2; some = 1; } }
    if (calmo && parado === 'bengala' && sp < 2.4) { baston = 1; a2 = -.38 - (sp < .1 ? 0 : s * am * .3); e2 = -.75; }
    if (st === 'sit') { hip = .02; l1 = l2 = -1.45; k1 = k2 = 1.25; a1 = a2 = -1.0; e1 = e2 = -.5; sx = .04; bob = 0; }
    else if (st === 'ride') { hip = .02; l1 = l2 = -1.1; k1 = k2 = 1.5; a1 = a2 = -1.05; e1 = e2 = -.25; sx = .16; lean = .22; bob = 0; }
    else if (st === 'bench') { hip = Math.min(.5, .1 + .43 * Q.q); l1 = l2 = -1.5; k1 = k2 = 1.45; a1 = a2 = -.5; e1 = e2 = -.7; bob = 0; }
    else if (st === 'down') { root = -1.5 * clamp(p.poseT * 3.4, 0, 1); hip = lerp(Q.perna, .16, clamp(p.poseT * 3.4, 0, 1)); l1 = -.3; l2 = .15; k1 = .6; k2 = .2; a1 = -.6; a2 = .5; sx = .4; bob = 0; lean = 0; }
    else if (st === 'hands') { a1 = a2 = -2.7; e1 = e2 = -.5; }
    else if (st === 'aim') { a1 = -1.5; a2 = -1.35; e1 = -.05; e2 = -1.3; }
    else if (st === 'talk') { a1 = -.45 + Math.sin(p.t * 3.1) * .25; e1 = -1.15 + Math.sin(p.t * 4.3) * .35; }
    else if (st === 'dance') { const q = p.t * 5 + p.id; a1 = a2 = -2.4 + Math.sin(q) * .25; e1 = e2 = -.7; l1 = Math.sin(q) * .3; k1 = Math.max(0, -Math.sin(q)) * .8; k2 = Math.max(0, Math.sin(q)) * .8; tw = Math.sin(q * .5) * .5; bob = Math.abs(Math.sin(q)) * .05; }
    else if (st === 'swim') { root = 1.42; hip = 0; bob = Math.sin(p.t * 5) * .03; l1 = Math.sin(p.t * 9) * .32; l2 = -l1; k1 = k2 = .16; a1 = -p.t * 4.4; a2 = a1 + Math.PI; e1 = e2 = -.25; tw = Math.sin(p.t * 4.4) * .3; lean = 0; sx = .1; }
    else if (st === 'cheer') { a1 = a2 = -2.8 + Math.sin(p.t * 9 + p.id) * .25; e1 = e2 = -.2; bob = Math.abs(Math.sin(p.t * 7 + p.id)) * .12; }
    if (p.punch > 0) { const q = Math.sin(clamp(1 - p.punch / .32, 0, 1) * Math.PI); if (p.arm) { a2 = -1.55 * q; e2 = -1.6 * (1 - q); a1 = -.7; e1 = -1.8; } else { a1 = -1.55 * q; e1 = -1.6 * (1 - q); a2 = -.7; e2 = -1.8; } tw = (p.arm ? -1 : 1) * .5 * q; }
    if (p.kick > 0) { const q = 1 - p.kick / .3; l2 = q < .35 ? q * 2.2 : lerp(.77, -1.35, (q - .35) / .65); k2 = q < .35 ? q * 3 : lerp(1.05, .05, (q - .35) / .65); l1 = .12; k1 = .15; a1 = -.9 * q; a2 = .5 * q; lean = -.12; }
    if (p.air) { l1 = -.7; l2 = .3; k1 = 1; k2 = .5; a1 = -.9; a2 = -.6; }
    const gin = calmo ? s * bal * am * 1.6 : 0; A.makeRotationY(p.h); A.setPosition(p.x, p.y + (hip + bob) * k, p.z); if (p.roll || gin) A.multiply(R.makeRotationZ((p.roll || 0) + gin)); if (p.pitch) A.multiply(R.makeRotationX(p.pitch)); if (root) A.multiply(R.makeRotationX(root)); A.multiply(R.makeScale(k * larg, k, k * larg));
    const o = this.olho, perto = !o || (p.x - o.x) ** 2 + (p.z - o.z) ** 2 < LONGE * LONGE, n = Q.nome, l = this.l, sentado = st === 'sit' || st === 'ride' || st === 'bench', saia = Q.saia && !sentado, dois = L.vest || (Q.dois ? DOIS.setRGB(...Q.dois) : L.top);
    // pernas: cada par é [lado, coxa, joelho]
    if (saia) l[n + 'saia'].put(A, L.leg, dois); else l[n + 'anca'].put(A, L.leg);
    for (const [x, c1, c2] of [[Q.px, l1, k1], [-Q.px, l2, k2]]) { const q = saia ? .6 : 1, nu = saia || Q.saia; this.limb('coxa', A, x, 0, 0, c1 * q, Math.sign(x) * (sx * .4 + Q.ab), .43 * Q.q, saia ? .066 * Q.lm : Q.coxa, saia ? L.skin : L.leg, C); this.limb('canela', C, 0, -.43 * Q.q, 0, c2 * q, 0, .405 * Q.q, (nu || L.shorts ? .055 : .068) * Q.lm, nu || L.shorts ? L.skin : L.leg, D); C.copy(D); D.multiplyMatrices(C, T.makeTranslation(0, -.405 * Q.q + .005, .012)); const r = clamp(-(c1 + c2) * .35, -.3, .45); if (r) D.multiply(R.makeRotationX(r)); this.put('sapato', D, L.shoe); }
    C.multiplyMatrices(A, R.makeRotationX(lean)); if (tw) C.multiply(R.makeRotationY(tw)); l[n + 'tronco'].put(C, L.top, dois);
    const u = .28 * Q.br, v = .235 * Q.br, m = Q.lm; for (const [x, a, e, za, fa, d] of [[-Q.ox, a1, e1, z1, f1, some], [Q.ox, a2, e2, z2, f2, 0]]) {
      const g = Math.sign(x), z = g * (sx + .09 + za); if (L.slv) { this.limb('manga', C, x, Q.oy, Q.oz, a, z, u, .06 * m, L.top, D); this.limb('punho', D, 0, -u, 0, e, g * fa, v, .048 * m, L.top, R1); } else { this.limb('braco', C, x, Q.oy, Q.oz, a, z, u, .05 * m, L.skin, D); this.put('curta', S.multiplyMatrices(D, B.makeScale(.062 * m, u, .062 * m)), L.top); this.limb('antebraco', D, 0, -u, 0, e, g * fa, v, .044 * m, L.skin, R1); }
      if (d) continue; S.multiplyMatrices(R1, T.makeTranslation(0, -v, 0)).multiply(B.makeScale(Q.mao * (g > 0 ? -1 : 1), Q.mao, Q.mao)); l[perto ? 'mao' : 'luva'].put(S, L.skin); if (baston && x > 0) { const E = S.elements, X = E[12], Y = E[13] - .06, Z = E[14]; B.makeRotationY(p.h).setPosition(X, Y, Z).multiply(R.makeScale(1, Math.max(.2, Y - p.y - .02), 1)); l.bengala.put(B, BRANCO); } }
    D.multiplyMatrices(C, T.makeTranslation(0, Q.py, Q.pz)); if (p.nod) D.multiply(R.makeRotationX(p.nod)); l[n + (perto ? 'perto' : 'longe')].put(D, L.skin, L.hair || L.barba || CINZA);
    if (L.hat) { const [w, h, f, y, z] = Q.chapeu; D.multiply(T.makeTranslation(0, y, z)).multiply(B.makeScale(w, h, f)); l[L.boina ? 'boina' : 'bone'].put(D, L.hat); }
  }
}
const R1 = M(), DOIS = new THREE.Color(), CINZA = new THREE.Color(0x4a4038);
const c3 = h => new THREE.Color(h), SK = [0xe8b894, 0xd9a27c, 0xc78c64, 0xf0c6a4, 0xa8714c, 0x7a4c32].map(c3), HR = [0x2a1d16, 0x46301f, 0x1a1512, 0x6b4a2c, 0x8c8a86, 0xc9c5bd, 0xa8783c].map(c3), TOP = [0xd8d3c6, 0x33475c, 0x6e2f2c, 0x46584a, 0xa88544, 0x4c4f54, 0x9a5f45, 0x758a99, 0x25282c, 0x8d6a70, 0x5a5064, 0x7d7a5c].map(c3), LEG = [0x2b3646, 0x37383b, 0x62564a, 0x202226, 0x4b566a, 0x7d715f].map(c3);
// quem anda na vila: [tipo, peso, idoso, mulher]
const POVO = [['homem', 5, 0, 0], ['nelo', 2, 0, 0], ['rapaz', 4, 0, 0], ['mecanico', 3, 0, 0], ['esguio', 2, 0, 0], ['velhote', 4, 1, 0], ['mulher', 6, 0, 1], ['lidia', 4, 0, 1], ['vizinha', 4, 1, 1], ['avo', 3, 1, 1]], SOMA = POVO.reduce((s, p) => s + p[1], 0);
export function randomLook(o = {}) {
  let r = Math.random() * SOMA, i = 0; while ((r -= POVO[i][1]) > 0) i++; const [tipo, , old, fem] = POVO[i], chapeu = tipo === 'velhote' ? .85 : tipo === 'homem' || tipo === 'esguio' ? .3 : 0;
  return Object.assign({ tipo, skin: SK[Math.random() * (Math.random() < .8 ? 4 : 6) | 0], hair: old ? HR[4 + (Math.random() * 2 | 0)] : HR[Math.random() * 4 | 0], top: pick(TOP), leg: pick(LEG), shoe: c3(pick([0x1d1a18, 0x4a3424, tipo === 'rapaz' ? 0xc9c4b6 : 0x2b241f])), slv: tipo === 'rapaz' || old || Math.random() < .5, shorts: !fem && !old && Math.random() < .15, hat: Math.random() < chapeu ? c3(pick([0x35322e, 0x4d4236, 0x2b3646])) : null, boina: old || Math.random() < .5, vest: null, fat: rnd(.94, 1.08) }, o);
}
export const LOOK = (o) => { const r = { tipo: 'homem', shoe: c3(0x1d1a18), slv: true, fat: 1 }; for (const k in o) r[k] = typeof o[k] === 'number' && k !== 'fat' ? c3(o[k]) : o[k]; return r; };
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
