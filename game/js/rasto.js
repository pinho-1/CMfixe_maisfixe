// O que os pneus deixam para trás: as marcas na estrada e os bocados de borracha.
// As marcas são uma fita por roda, feita de quadrados que ficam no chão; cada um apaga-se ao fim de DURA segundos, ou assim que se fica longe dele.
import { THREE, clamp, rnd } from './util.js';
import { U } from './mats.js';

const MAX = 3200, DURA = 45, LONGE = 150, BOCADOS = 110, tem = (m, k) => m >> k & 1;
// uma lasca de piso, dobrada e com as pontas rasgadas
function lasca() {
  const P = [], I = [], n = 4, m = 2; for (let l = 0; l < 2; l++) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n - .5, v = j / m - .5, r = 1 + .22 * Math.sin(i * 2.7 + j * 4.1) * (i === 0 || i === n || j !== 1 ? 1 : 0); P.push(u * r, .16 * (1 - 4 * u * u) + (l ? -.13 : 0) + .03 * Math.sin(i * 3 + j * 5), v * .62 * r); }
  const q = (a, b, c, d) => I.push(a, b, c, a, c, d), id = (l, i, j) => l * (n + 1) * (m + 1) + i * (m + 1) + j; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { q(id(0, i, j), id(0, i, j + 1), id(0, i + 1, j + 1), id(0, i + 1, j)); q(id(1, i, j), id(1, i + 1, j), id(1, i + 1, j + 1), id(1, i, j + 1)); }
  for (let i = 0; i < n; i++) for (const j of [0, m]) q(id(0, i, j), id(0, i + 1, j), id(1, i + 1, j), id(1, i, j)); for (let j = 0; j < m; j++) for (const i of [0, n]) q(id(0, i, j), id(0, i, j + 1), id(1, i, j + 1), id(1, i, j)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const h = g.toNonIndexed(); h.computeVertexNormals(); return h;
}
export class Rasto {
  constructor(scene) {
    const g = this.g = new THREE.BufferGeometry(), A = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(MAX * 4 * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.p = A('position', 3); this.d = A('aD', 4); this.e = A('aE', 1); this.d.array.fill(-1e6);   // aD: quando nasceu, força, tipo, metros ao longo da fita; aE: de que lado da fita
    const I = new Uint32Array(MAX * 6); for (let i = 0; i < MAX; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); g.setIndex(new THREE.BufferAttribute(I, 1)); this.n = this.usa = 0; this.fitas = new Map(); this.t = 0;
    const m = this.m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uNight: U.night }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
      vertexShader: 'attribute vec4 aD; attribute float aE; varying vec4 vD; varying float vE,vL; void main(){ vD=aD; vE=aE; vec4 q=modelViewMatrix*vec4(position,1.); vL=-q.z; gl_Position=projectionMatrix*q; }',
      fragmentShader: `varying vec4 vD; varying float vE,vL; uniform float uT,uNight; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float id=uT-vD.x; if(id>${DURA}.||id<-1.) discard; float e=abs(vE), k=vD.z, a=vD.y*(1.-smoothstep(${(DURA * .55).toFixed(1)},${DURA}.,id))*(1.-smoothstep(${(LONGE * .6).toFixed(1)},${LONGE}.,vL)), gr=.62+.55*n2(vec2(vD.w*9.,vE*7.)); vec3 c=vec3(.018,.018,.02);
        if(k<.5) a*=(1.-smoothstep(.72,1.,e))*(1.-.35*smoothstep(.05,.0,abs(e-.36)))*gr;                               // borracha queimada, com os sulcos
        else if(k<1.5) a*=(1.-smoothstep(.8,1.,e))*(.68+.6*smoothstep(.35,.75,e))*(.55+.7*n2(vec2(vD.w*4.,vE*3.)));    // pneu vazio: carrega nas bordas e vai aos soluços
        else if(k<2.5){ c=mix(vec3(.5,.49,.47),vec3(.2),step(.5,n2(vec2(vD.w*14.,vE*5.))))*(1.-.8*uNight); a*=(1.-smoothstep(.3,.9,e))*gr; }   // jante: risco claro no alcatrão
        else { c=vec3(.23,.16,.09)*(1.-.8*uNight); a*=(1.-smoothstep(.5,1.,e))*gr; }                                    // terra revolvida
        gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}` });
    const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; o.visible = false; scene.add(o);
    const b = this.b = new THREE.InstancedMesh(lasca(), new THREE.MeshLambertMaterial({ color: 0x1d1d1f, side: THREE.DoubleSide }), BOCADOS); b.count = 0; b.castShadow = true; b.frustumCulled = false; scene.add(b); this.L = []; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  // acrescenta um passo à fita desta roda. x, z: onde toca no chão; dx, dz: para onde vai; l: meia largura
  marca(G, id, x, z, y, dx, dz, l, a, tipo) {
    let f = this.fitas.get(id); if (f && (f.tipo !== tipo || G.time - f.t > .3 || Math.hypot(x - f.x, z - f.z) > 4)) f = null; const s = Math.hypot(dx, dz) || 1, nx = dz / s * l, nz = -dx / s * l, H = (X, Z) => G.w.H(X, Z, y) + .022, A = [x + nx, H(x + nx, z + nz), z + nz], B = [x - nx, H(x - nx, z - nz), z - nz];
    if (!f) { this.fitas.set(id, { x, z, A, B, a: 0, tipo, t: G.time, m: rnd(50) }); return; } const d = Math.hypot(x - f.x, z - f.z); f.t = G.time; if (d < .2) return; const i = this.n, p = this.p.array, D = this.d.array, m = f.m + d; this.n = (i + 1) % MAX; this.usa = Math.max(this.usa, i + 1);
    [[f.A, 1, f.a, f.m], [f.B, -1, f.a, f.m], [B, -1, a, m], [A, 1, a, m]].forEach(([P, e, q, w], k) => { const v = i * 4 + k; p.set(P, v * 3); D.set([G.time, q, tipo, w], v * 4); this.e.array[v] = e; }); Object.assign(f, { x, z, A, B, a, m }); this.novo = 1;
  }
  // que rodas deste carro estão a raspar
  carro(G, v, dt) {
    const s = v.speed; if (s < 1.2 || v.air || v.cp || v.slot && !v.fu) { return; } const t = v.t, S = Math.sin(v.h), C = Math.cos(v.h), f = v.vx * S + v.vz * C, u = -v.vx * C + v.vz * S, w = v.fu ? v.wy || 0 : v.rem ? 0 : v.yaw || 0; if (!v.fu && Math.abs(u) < 1.6 && !(v.hand && s > 3)) return;
    v.rid ||= ++this.t; for (let k = 0; k < 4; k++) { if (t.bike && k & 1) continue; const [, z, r] = t.wh[k >> 1], X = t.bike ? 0 : (k & 1 ? 1 : -1) * (t.trator ? .72 : t.w / 2 - .09), vr = u + w * z, vf = f + w * X, tras = k > 1, fl = tem(v.fu, k) && v.pr[k] < .7, ja = tem(v.ja, k); let a = clamp((Math.abs(vr) - 1.7) / 4.5, 0, .85) * (tras || Math.abs(u) > 3 ? 1 : .6), tipo = 0; if (v.hand && tras && s > 3) a = Math.max(a, .6);
      if (fl) { a = Math.max(a, ja ? .75 : clamp(.35 + s * .02, 0, .8)); tipo = ja ? 2 : 1; } if (v.rough && !ja) tipo = 3; if (a < .06) continue; const x = v.x + C * X + S * z, zz = v.z - S * X + C * z; this.marca(G, v.rid * 4 + k, x, zz, v.y + .3, v.vx + (-C) * w * z + S * w * X, v.vz + S * w * z + C * w * X, t.bike ? .05 : ja ? .055 : r * .33 * (fl ? 1.25 : 1), a, tipo); }
  }
  // bocados de borracha a saltar. n: quantos; f: força do rebentamento
  bocados(G, x, y, z, vx, vz, n, f, lado = [0, 0], g = 1) {
    if (Math.hypot(x - G.focus().x, z - G.focus().z) > 90) return; for (let i = 0; i < n; i++) { if (this.L.length >= BOCADOS) this.L.shift(); const a = rnd(6.283), e = rnd(.35, 1) * f; this.L.push({ x: x + rnd(-.1, .1), y: y + rnd(-.1, .15), z: z + rnd(-.1, .1), vx: vx * rnd(.35, .85) + Math.cos(a) * e + lado[0] * f * .8, vy: rnd(.35, 1.25) * f, vz: vz * rnd(.35, .85) + Math.sin(a) * e + lado[1] * f * .8, a: rnd(6), b: rnd(6), c: rnd(6), wa: rnd(-16, 16), wb: rnd(-12, 12), s: rnd(.07, .2) * g, l: rnd(.6, 1.7), t: 0, v: rnd(11, 17) }); }
  }
  passo(G, dt) {
    for (const v of G.cars) this.carro(G, v, dt); for (const v of G.online.cars) this.carro(G, v, dt); this.m.uniforms.uT.value = G.time; const f = G.focus();
    if ((this.lT = (this.lT || 0) - dt) < 0) { this.lT = 1.5; let ha = 0; const D = this.d.array, p = this.p.array; for (let i = 0; i < this.usa; i++) { if (D[i * 16] < -1e5) continue; if (G.time - D[i * 16] > DURA || Math.hypot(p[i * 12] - f.x, p[i * 12 + 2] - f.z) > LONGE + 15) { for (let k = 0; k < 4; k++) D[i * 16 + k * 4] = -1e6; this.novo = 1; } else ha = 1; } if (!ha) this.n = this.usa = 0; for (const [k, q] of this.fitas) if (G.time - q.t > 2) this.fitas.delete(k); }
    if (this.novo) { this.novo = 0; this.p.needsUpdate = this.d.needsUpdate = this.e.needsUpdate = true; } this.o.visible = this.usa > 0; this.g.setDrawRange(0, this.usa * 6);
    const L = this.L; for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; c.t += dt; if (c.t > c.v || Math.hypot(c.x - f.x, c.z - f.z) > LONGE) { L.splice(i, 1); continue; } if (c.pa) continue; c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.wa * dt; c.b += c.wb * dt; const h = G.w.H(c.x, c.z, c.y) + c.s * .12; if (c.y < h) { c.y = h; if (Math.abs(c.vy) < .9) { c.vy = 0; c.vx *= Math.exp(-7 * dt); c.vz *= Math.exp(-7 * dt); c.wa = c.wb = 0; c.a *= Math.exp(-12 * dt); c.b *= Math.exp(-12 * dt); if (Math.hypot(c.vx, c.vz) < .12) { c.pa = 1; c.a = c.b = 0; } } else { c.vy = -c.vy * .42; c.vx *= .6; c.vz *= .6; c.wa *= .5; c.wb *= .5; } } }
    L.forEach((c, i) => { const k = c.s * clamp((c.v - c.t) / 1.5, 0, 1); this.b.setMatrixAt(i, this.M.compose(this.V.set(c.x, c.y, c.z), this.Q.setFromEuler(this.E.set(c.a, c.c, c.b)), this.S.set(k * c.l, k, k))); }); this.b.count = L.length; this.b.visible = L.length > 0; if (L.length) this.b.instanceMatrix.needsUpdate = true;
  }
  limpa() { this.d.array.fill(-1e6); this.novo = 1; this.L.length = 0; this.fitas.clear(); this.n = this.usa = 0; }
}
