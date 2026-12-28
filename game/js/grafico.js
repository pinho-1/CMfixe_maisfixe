// Melhorias de aspeto, cada uma com o seu interruptor (0 desligada, 1 ligada), para se poderem comparar no mesmo sítio e à mesma hora.
// luz: sol, céu, sombras de contacto e brilho das luzes · relevo: chão, paredes e telhados · vidros: montras, janelas e pintura dos carros
// verde: árvores e relva · nitidez: portas, janelas e letreiros com o dobro da definição · gente: roupa e pele
import { THREE, hash } from './util.js';
import { details, signs } from './atlas.js';
import { U } from './mats.js';

export const LIGA = { luz: 0, relevo: 0, vidros: 0, verde: 0, nitidez: 0, gente: 0 };

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const tela = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false });
const PROF = 'uniform highp sampler2D tD; uniform vec2 px; uniform vec4 P; float zv(vec2 u){float d=texture2D(tD,u).x*2.-1.;return P.x/(d+P.y);} vec3 pv(vec2 u){float z=zv(u);return vec3((u*2.-1.)*P.zw*z,-z);}\n';   // z positivo para a frente

class Passes {
  constructor(ren) {
    this.ren = ren; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const u = this.u = { tD: { value: null }, px: { value: new THREE.Vector2() }, P: { value: new THREE.Vector4() } };
    // oclusão: quanto do céu fica tapado à volta de cada ponto, em dois tamanhos (cantos e pés; ruas estreitas e beirais)
    this.mA = tela(PROF + `void main(){ float z=zv(v); if(z>160.){gl_FragColor=vec4(1.);return;} vec3 p=pv(v), a=pv(v+vec2(px.x,0.))-p, b=p-pv(v-vec2(px.x,0.)), c=pv(v+vec2(0.,px.y))-p, d=p-pv(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0., W=0.; for(int i=0;i<18;i++){ float k=(float(i)+.5)/18., R=i%2==0?.45:1.7, r=min(R/(z*P.w)*.5,.22)*mix(.15,1.,k), t=g+float(i)*2.39996; vec2 q=v+vec2(cos(t)*px.x/px.y,sin(t))*r; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue;
        vec3 e=pv(q)-p; float l=length(e); o+=max(0.,dot(e,n)-.012*z*.12-.015)/(l+.001)*smoothstep(R*1.5,R*.5,l); W+=1.; }
      gl_FragColor=vec4(clamp(1.-2.3*o/max(W,1.),0.,1.)); gl_FragColor=mix(gl_FragColor,vec4(1.),smoothstep(70.,150.,z)); }`, u);
    this.mB = tela(PROF + 'uniform sampler2D tA; void main(){ float z=zv(v),s=0.,w=0.; for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){ vec2 q=v+(vec2(i,j)+.5)*px; float k=1./(1.+abs(zv(q)-z)*30./(1.+z*.1)); s+=texture2D(tA,q).x*k; w+=k; } gl_FragColor=vec4(s/w); }', { ...u, tA: { value: null } });
    // brilho à volta do que é mais claro (candeeiros, janelas acesas, sol)
    this.mC = tela('uniform sampler2D tC; uniform float n; void main(){ vec3 s=vec3(0.); for(int j=0;j<4;j++)for(int i=0;i<4;i++){ vec3 c=texture2D(tC,v+(vec2(i,j)-1.5)/vec2(textureSize(tC,0))*2.).rgb; float l=max(c.r,max(c.g,c.b)); s+=c*smoothstep(mix(.93,.7,n),1.,l); } gl_FragColor=vec4(s/16.,1.); }', { tC: { value: null }, n: U.night });
    this.mG = tela('uniform sampler2D tC; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-9;i<=9;i++){ float k=exp(-float(i*i)/28.); s+=texture2D(tC,v+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }', { tC: { value: null }, d: { value: new THREE.Vector2() } });
    this.mF = tela(`uniform sampler2D tC,tA,tB; uniform float n; void main(){ vec3 c=texture2D(tC,v).rgb; float a=texture2D(tA,v).x, l=dot(c,vec3(.3,.6,.1)); a=mix(a,1.,smoothstep(.6,1.,l)*.3); vec3 k=mix(vec3(1.),vec3(.62,.64,.72)*a+vec3(.38,.36,.28)*a*a,step(a,.999)); c*=mix(vec3(1.),pow(k,vec3(.95)),1.); c+=texture2D(tB,v).rgb*mix(.35,.6,n)*(1.-c*.7); gl_FragColor=vec4(c,1.); }`, { tC: { value: null }, tA: { value: null }, tB: { value: null }, n: U.night });
  }
  mede() { const s = this.ren.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y; if (this.W === w && this.H === h) return; this.W = w; this.H = h; for (const k of ['A', 'M', 'N', 'O', 'Q']) this[k]?.dispose();
    const t = new THREE.DepthTexture(w, h, THREE.UnsignedIntType), A = this.A = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture: t }); A.isXRRenderTarget = true; A.texture.colorSpace = THREE.SRGBColorSpace; A.texture.internalFormat = 'RGBA8';   // mesmas cores do ecrã, já com o tratamento de cor
    const o = { depthBuffer: false }; this.M = new THREE.WebGLRenderTarget(w, h, o); this.N = new THREE.WebGLRenderTarget(w, h, o); this.O = new THREE.WebGLRenderTarget(w >> 2, h >> 2, o); this.Q = new THREE.WebGLRenderTarget(w >> 2, h >> 2, o); }
  faz(m, alvo) { this.q.material = m; this.ren.setRenderTarget(alvo); this.ren.render(this.s, this.cam); }
  pinta(cena, cam) {
    const r = this.ren, u = this.u, e = cam.projectionMatrix.elements; this.mede(); r.setRenderTarget(this.A); r.render(cena, cam); const sh = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;
    u.tD.value = this.A.depthTexture; u.px.value.set(1 / this.W, 1 / this.H); u.P.value.set(-e[14], e[10] * -1 * -1, 1 / e[0], 1 / e[5]); u.P.value.x = e[14]; u.P.value.y = e[10]; // d = -e10 - e14/(-z) => z = e14/(-d... ) ver zv
    this.faz(this.mA, this.M); this.mB.uniforms.tA.value = this.M.texture; this.faz(this.mB, this.N);
    this.mC.uniforms.tC.value = this.A.texture; this.faz(this.mC, this.O); this.mG.uniforms.tC.value = this.O.texture; this.mG.uniforms.d.value.set(1.6 / this.O.width, 0); this.faz(this.mG, this.Q); this.mG.uniforms.tC.value = this.Q.texture; this.mG.uniforms.d.value.set(0, 1.6 / this.O.height); this.faz(this.mG, this.O);
    const F = this.mF.uniforms; F.tC.value = this.A.texture; F.tA.value = this.N.texture; F.tB.value = this.O.texture; this.faz(this.mF, null); r.shadowMap.needsUpdate = sh;
  }
}

// ---------- relva a sério: tufos só onde o chão é relvado, e só à volta de quem joga
const RA = 3.5, CEL = 16;
class Relva {
  constructor(w, cena) {
    this.w = w; this.g = new Map(); const topo = new Map(), T = []; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const corre = f => w.group.traverse(o => { const g = o.geometry, K = g?.attributes.aK; if (!o.isMesh || !K) return; const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, C = g.attributes.color; for (let i = 0; i < n; i += 3) { const q = ix ? ix.getX(i) : i, r = ix ? ix.getX(i + 1) : i + 1, s = ix ? ix.getX(i + 2) : i + 2; a.fromBufferAttribute(p, q); b.fromBufferAttribute(p, r); c.fromBufferAttribute(p, s); f(Math.round(K.getX(q)) % 32, C, q); } });
    const pontos = f => { const x0 = Math.floor(Math.min(a.x, b.x, c.x) * RA), x1 = Math.ceil(Math.max(a.x, b.x, c.x) * RA), z0 = Math.floor(Math.min(a.z, b.z, c.z) * RA), z1 = Math.ceil(Math.max(a.z, b.z, c.z) * RA), D = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(D) < 1e-6) return; for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const x = i / RA, z = j / RA, u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / D, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / D; if (u < -.02 || v < -.02 || u + v > 1.02) continue; f((i + 20000) * 40000 + j + 20000, x, a.y * u + b.y * v + c.y * (1 - u - v), z); } };
    corre((k, C, q) => { if (k !== 17) return; const co = [C.getX(q), C.getY(q), C.getZ(q)]; pontos((id, x, y, z) => { const o = topo.get(id); if (!o || o.y < y) topo.set(id, { x, y, z, co }); }); });
    corre(k => { if (k === 17) return; pontos((id, x, y) => { const o = topo.get(id); if (o && y > o.y - .004) topo.delete(id); }); });
    for (const o of topo.values()) { if (w.push(o.x, o.z, .12).n) continue; const k = Math.floor(o.x / CEL) + ',' + Math.floor(o.z / CEL); (this.g.get(k) || this.g.set(k, []).get(k)).push(o); } this.total = topo.size;
    // um tufo: sete folhas dobradas
    const P = [], N = [], H = []; for (let i = 0; i < 7; i++) { const t = i * 2.4, s = .5 + hash(i, 1) * .5, X = Math.cos(t), Z = Math.sin(t), r = .035 + hash(i, 2) * .09, h = .75 * s + .2, l = .10 + hash(i, 5) * .16, q = .011, B = [X * r, 0, Z * r], M = [X * (r + l * .3), h * .6, Z * (r + l * .3)], E = [X * (r + l), h, Z * (r + l)], v = (p, k) => [p[0] - Z * q * k, p[1], p[2] + X * q * k]; for (const [p, y] of [[v(B, -1), 0], [v(B, 1), 0], [v(M, .8), .6], [v(B, -1), 0], [v(M, .8), .6], [v(M, -.8), .6], [v(M, -.8), .6], [v(M, .8), .6], [E, 1]]) { P.push(...p); N.push(X * .25, 1, Z * .25); H.push(y); } }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1));
    const m = this.mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uTime; varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=aH; transformed.xz+=aH*aH*.05*vec2(sin(uTime*1.9+instanceMatrix[3].x*.7),cos(uTime*1.5+instanceMatrix[3].z*.6));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.62,1.32,vH);'); };
    this.grupo = new THREE.Group(); cena.add(this.grupo); this.m = new Map();
  }
  passo(x, z) {
    const R = 38, i0 = Math.floor((x - R) / CEL), i1 = Math.floor((x + R) / CEL), j0 = Math.floor((z - R) / CEL), j1 = Math.floor((z + R) / CEL), ha = new Set(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(), c = new THREE.Color();
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i + ',' + j, L = this.g.get(k); if (!L) continue; ha.add(k); if (this.m.has(k)) continue; const m = new THREE.InstancedMesh(this.geo, this.mat, L.length); L.forEach((o, n) => { const h = hash(o.x, o.z), t = hash(o.z, o.x), e = .10 + .10 * h * h + .05 * t; M.compose(V.set(o.x + (h - .5) * .24, o.y - .01, o.z + (t - .5) * .24), Q.setFromEuler(E.set(0, h * 40, 0)), S.set(1, e, 1)); m.setMatrixAt(n, M); const s = Math.max(0, hash(Math.floor(o.x / 2.2), Math.floor(o.z / 2.2)) - .55) * .9 + (t > .86 ? .4 : 0); m.setColorAt(n, c.setRGB(o.co[0] * (1.0 + .5 * s), o.co[1] * (1.06 + .1 * s), o.co[2] * (.86 - .1 * s))); }); m.receiveShadow = true; m.computeBoundingSphere(); this.grupo.add(m); this.m.set(k, m); }
    for (const [k, m] of this.m) if (!ha.has(k)) { this.grupo.remove(m); m.dispose(); this.m.delete(k); }
  }
}

export function pinta(G) {
  const L = LIGA, f = U.fx.value; f.set(L.relevo, L.vidros, L.verde, L.gente);
  if (L.verde) { G._relva ||= new Relva(G.w, G.scene); G._relva.grupo.visible = true; const p = G.cam.position; G._relva.passo(p.x, p.z); } else if (G._relva) G._relva.grupo.visible = false;
  const w = G.w; if (!!L.nitidez !== !!G._nit) { G._nit = !!L.nitidez; if (!G._fin) { const a = details(2), T = w.T, tx = a.tex; tx.anisotropy = 16; G._fin = { a: tx, a0: w.A.tex }; } for (const m of [w.mat.cut, w.mat.dentro, w.mat.leaf]) m.map = G._nit ? G._fin.a : G._fin.a0; w.S.tex.anisotropy = G._nit ? 16 : 4; w.S.tex.needsUpdate = true; }
  if (L.luz) { (G._pas ||= new Passes(G.ren)).pinta(G.scene, G.cam); } else G.ren.render(G.scene, G.cam);
}

// luz do dia com a melhoria ligada: sol mais quente e forte, sombras mais azuis, céu mais fundo
export function afina(G, day, gold) {
  U.luz.value = LIGA.luz; if (!LIGA.luz) { if (G._luz) { G._luz = 0; G.sun.shadow.normalBias = .6; } return; } G._luz = 1; G.sun.shadow.normalBias = .3;
  const n = 1 - day, k = day; G.sun.intensity *= 1 + .30 * k; G.sun.color.lerp(new THREE.Color(gold > .4 ? 0xff8a3a : 0xffd08c), (.55 - .1 * gold) * k); G.hemi.intensity *= 1 - .20 * k; G.hemi.color.lerp(new THREE.Color(0x9cc0ff), .5 * k * (1 - gold * .5)); G.hemi.groundColor.lerp(new THREE.Color(0xd6a873), .6 * k);
  G.skyU.top.value.lerp(new THREE.Color(0x1f62ae), .75 * k * (1 - gold)); G.skyU.hor.value.lerp(new THREE.Color(0xe6dcc6), .45 * k * (1 - gold)); if (gold) G.skyU.hor.value.lerp(new THREE.Color(0xf2a45c), .35 * gold); G.fog.color.copy(G.skyU.hor.value);
  if (n > .5) { G.sun.color.set(0x8ea6dc); G.hemi.color.lerp(new THREE.Color(0x56689a), .3 * n); }
}
