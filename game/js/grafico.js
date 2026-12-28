// Aspeto do jogo por cima dos materiais (mats.js), por partes que se ligam conforme a qualidade escolhida:
// cor: sol, céu e sombras mais ricos · cantos: sombra de contacto e brilho das luzes (o mais pesado) · relevo: chão, paredes e telhados
// luz: o sol que ressalta das paredes e do chão, e os candeeiros nas fachadas (ricochete.js)
// vidros: céu e casas refletidos · verde: tons e luz nas copas · relva: folhas a sério à volta de quem joga · gente: roupa e pele
import { THREE, hash, lerp } from './util.js';
import { U } from './mats.js';
import { PR, marcaLeve } from './nivel.js';
import { TEMPO } from './tempo.js';
import { Ricochete } from './ricochete.js';

export const LIGA = { cor: 1, cantos: 0, luz: 0, relevo: 0, vidros: 0, verde: 0, relva: 0, gente: 0 };
// baixa: só as cores. Automática: tudo num computador, e num telemóvel o que quase não pesa. Alta: tudo.
export const niveis = (q, tel) => { const b = q !== 'baixa', p = b && (!tel || q === 'alta'); Object.assign(LIGA, { cor: 1, cantos: +p, luz: p ? PR.luz : 0, relevo: +b, vidros: +b, verde: +b, relva: +p, gente: +b }); };
// quando a automática vê o jogo lento, tira primeiro o que mais pesa. Devolve se ainda havia o que tirar
export const alivia = () => { for (const k of ['cantos', 'luz', 'relva']) if (LIGA[k]) { LIGA[k] = 0; if (k === 'relva') marcaLeve(1); return true; } return false; };
// folha das portas e janelas com o dobro da definição, menos em telemóveis e na qualidade baixa
export const definicao = tel => { let q; try { q = JSON.parse(localStorage.getItem('raia2'))?.q; } catch { } return tel ? .5 : q === 'baixa' ? 1 : 2; };

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const tela = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false });
const PROF = 'uniform highp sampler2D tD; uniform vec2 px; uniform vec4 P; float zv(vec2 u){float d=texture2D(tD,u).x*2.-1.;return P.x/(d+P.y);} vec3 pv(vec2 u){u=(floor(u/px+.25)+.5)*px; float z=zv(u);return vec3((u*2.-1.)*P.zw*z,-z);}\n';   // z positivo para a frente

const CHO = { value: 0 };   // quanta chuva se vê à frente da câmara
const RISCA = `float risca(vec2 u,float e,float vel){ u.x+=u.y*.07; vec2 g=u*vec2(e*1.7,e*.085); g.y+=t*vel+hh(vec2(floor(g.x),e))*31.; vec2 id=floor(g), f=fract(g); float r=hh(id+e); return step(.72,r)*smoothstep(.5,.0,abs(f.x-.5)*(6.+r*4.))*smoothstep(0.,.25,f.y)*smoothstep(1.,.5,f.y); }`;
// chuva por cima da imagem, para quando não há sombras de contacto (telemóveis e qualidade baixa)
class Veu {
  constructor(ren) { this.ren = ren; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.m = tela('uniform float t,n,cho,asp; float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n' + RISCA + 'void main(){ vec2 u=vec2(v.x*asp,v.y); gl_FragColor=vec4(vec3(.80,.85,.90)*mix(1.,.55,n),(risca(u,60.,2.4)*.12+risca(u+7.,24.,1.6)*.15)*cho); }', { t: U.time, n: U.night, cho: CHO, asp: { value: 1 } }); this.m.transparent = true; const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(q); }
  pinta(cam) { const r = this.ren, a = r.autoClear, s = r.shadowMap.needsUpdate; this.m.uniforms.asp.value = cam.aspect; r.autoClear = false; r.shadowMap.needsUpdate = false; r.render(this.s, this.cam); r.autoClear = a; r.shadowMap.needsUpdate = s; }
}
class Passes {
  constructor(ren) {
    this.ren = ren; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const u = this.u = { tD: { value: null }, px: { value: new THREE.Vector2() }, P: { value: new THREE.Vector4() } };
    // oclusão: quanto do céu fica tapado à volta de cada ponto, em dois tamanhos (cantos e pés; ruas estreitas e beirais)
    this.mA = tela(PROF + `void main(){ float z=zv(v); if(z>160.){gl_FragColor=vec4(1.);return;} vec3 p=pv(v), a=pv(v+vec2(px.x,0.))-p, b=p-pv(v-vec2(px.x,0.)), c=pv(v+vec2(0.,px.y))-p, d=p-pv(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0., W=0.; for(int i=0;i<18;i++){ float k=(float(i)+.5)/18., R=i%2==0?.45:1.7, r=min(R/(z*P.w)*.5,.22)*mix(.15,1.,k), t=g+float(i)*2.39996; vec2 q=v+vec2(cos(t)*px.x/px.y,sin(t))*r; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue;
        vec3 e=pv(q)-p; float l=length(e); o+=max(0.,dot(e,n)-.012*z*.12-.015)/(l+.001)*smoothstep(R*1.5,R*.5,l); W+=1.; }
      gl_FragColor=vec4(clamp(1.-2.*o/max(W,1.),0.,1.)); gl_FragColor=mix(gl_FragColor,vec4(1.),smoothstep(70.,150.,z)); }`, u);
    this.mB = tela(PROF + 'uniform sampler2D tA; void main(){ float z=zv(v),s=0.,w=0.; for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){ vec2 q=v+(vec2(i,j)+.5)*px*2.; float k=1./(1.+abs(zv(q)-z)*30./(1.+z*.1)); s+=texture2D(tA,q).x*k; w+=k; } gl_FragColor=vec4(s/w); }', { ...u, tA: { value: null } });
    // brilho à volta do que é mais claro (candeeiros, janelas acesas, sol)
    this.mC = tela('uniform sampler2D tC; uniform float n; void main(){ vec3 s=vec3(0.); for(int j=0;j<4;j++)for(int i=0;i<4;i++){ vec3 c=texture2D(tC,v+(vec2(i,j)-1.5)/vec2(textureSize(tC,0))*2.).rgb; float l=max(c.r,max(c.g,c.b)); s+=c*smoothstep(mix(.93,.7,n),1.,l); } gl_FragColor=vec4(s/16.,1.); }', { tC: { value: null }, n: U.night });
    this.mG = tela('uniform sampler2D tC; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-9;i<=9;i++){ float k=exp(-float(i*i)/28.); s+=texture2D(tC,v+d*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }', { tC: { value: null }, d: { value: new THREE.Vector2() } });
    this.mF = tela(`${PROF + `uniform vec3 cima,hor; uniform float t,nn; uniform mat3 rot;
      float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      vec3 molhado(vec3 c,float m,sampler2D tC){ float z=zv(v); vec3 p=pv(v), V=normalize(p); vec3 w=p*rot; vec2 xz=w.xz+mun.xz; float q=smoothstep(.50,.62,vv(xz*.42)*.62+vv(xz*1.5)*.38); // poças
        vec2 on=vec2(vv(xz*5.+t*2.)-.5,vv(xz*5.+9.-t*2.)-.5)*.010; for(int i=0;i<2;i++){ vec2 g=xz*(3.+float(i)*1.7)+float(i)*7., id=floor(g); float r=hh(id), f=fract(t*1.4+r*9.); vec2 e=fract(g)-.5-(vec2(hh(id+3.),hh(id+8.))-.5)*.5; float l=length(e); on+=e/(l+.01)*sin((l-f*.45)*60.)*smoothstep(.08,0.,abs(l-f*.45))*(1.-f)*.10; }
        vec2 ps=(vec2(vv(xz*21.),vv(xz*21.+40.))-.5)*.16; vec3 N=normalize(cima+rot*vec3(1.,0.,0.)*(mix(ps.x,on.x,q))+rot*vec3(0.,0.,1.)*(mix(ps.y,on.y,q))), R=reflect(V,N); if(dot(R,cima)<.02) R=normalize(R+cima*(.03-dot(R,cima)));
        float fr=pow(1.-clamp(-dot(V,cima),0.,1.),3.), k=mix(.10+.50*fr,.26+.66*fr,q)*m; vec3 rc=mix(hor,ceu,pow(clamp(dot(R,cima),0.,1.),.5)); float s=.25, g=hh(gl_FragCoord.xy+fract(t)); float ach=0.; vec2 uh=v;
        for(int i=0;i<34;i++){ float d=s*(1.+.16*g); vec3 a=p+R*d; float za=-a.z; if(za<.1) break; vec2 u=.5+.5*a.xy/(P.zw*za); if(u.x<0.||u.x>1.||u.y>1.||u.y<0.) break; float zz=zv(u); if(za>zz+.02*zz*.1&&za-zz<.35+s*.32){ ach=1.; uh=u; break; } s*=1.17; }
        if(ach>.5){ vec2 b=vec2(0.,mix(.012,.0025,q)); vec3 h=vec3(0.); for(int i=-2;i<3;i++) h+=texture2D(tC,uh+b*float(i)+vec2(.0015*float(i*i-2),0.)).rgb; h*=.2; float bo=smoothstep(0.,.06,uh.x)*smoothstep(1.,.94,uh.x)*smoothstep(1.,.93,uh.y); rc=mix(rc,h,bo); }
        return mix(c*mix(mix(.62,.50,q),mix(.95,.72,q),nn),rc,k); }
      float risca(vec2 u,float e,float vel){ u.x+=u.y*.07; vec2 g=u*vec2(e*1.7,e*.085); g.y+=t*vel+hh(vec2(floor(g.x),e))*31.; vec2 id=floor(g), f=fract(g); float r=hh(id+e); return step(.72,r)*smoothstep(.5,.0,abs(f.x-.5)*(6.+r*4.))*smoothstep(0.,.25,f.y)*smoothstep(1.,.5,f.y); }`.replace('uniform mat3 rot;','uniform mat3 rot; uniform vec3 mun,ceu;').replace(/float risca[^]*$/, '') + RISCA}
      uniform sampler2D tC,tA,tB; uniform float n,cho,mol; void main(){ vec4 c4=texture2D(tC,v); vec3 c=c4.rgb; if(mol>.01&&c4.a<.98) c=molhado(c,clamp((1.-c4.a)*2.,0.,1.),tC); float a=texture2D(tA,v).x, l=dot(c,vec3(.3,.6,.1)); a=mix(a,1.,smoothstep(.6,1.,l)*.3); vec3 k=mix(vec3(1.),vec3(.62,.62,.64)*a+vec3(.38,.38,.36)*a*a,step(a,.999)); c*=k; c+=texture2D(tB,v).rgb*mix(.35,.38,n)*(1.-c*.7); if(cho>.004){ vec2 uv2=vec2(v.x*px.y/px.x,v.y); float ch=risca(uv2,70.,2.4)*.10+risca(uv2+3.,38.,1.9)*.13+risca(uv2+7.,20.,1.5)*.12; c=mix(c,vec3(.80,.85,.90)*mix(1.,.55,n),ch*cho); } gl_FragColor=vec4(c,1.); }`, { ...u, cho: CHO, mol: U.mol, tC: { value: null }, tA: { value: null }, tB: { value: null }, n: U.night, nn: U.night, cima: { value: new THREE.Vector3() }, hor: { value: new THREE.Color() }, ceu: { value: new THREE.Color() }, t: U.time, rot: { value: new THREE.Matrix3() }, mun: { value: new THREE.Vector3() } });
  }
  larga() { for (const k of ['A', 'M', 'N', 'O', 'Q']) this[k]?.dispose(); this.W = 0; }
  mede() { const s = this.ren.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y; if (this.W === w && this.H === h) return; this.W = w; this.H = h; this.larga(); this.W = w;
    const t = new THREE.DepthTexture(w, h, THREE.UnsignedIntType), A = this.A = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture: t }); A.isXRRenderTarget = true; A.texture.colorSpace = THREE.SRGBColorSpace; A.texture.internalFormat = 'RGBA8';   // mesmas cores do ecrã, já com o tratamento de cor
    const o = { depthBuffer: false }; this.M = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o); this.N = new THREE.WebGLRenderTarget(w, h, o); this.O = new THREE.WebGLRenderTarget(w >> 2, h >> 2, o); this.Q = new THREE.WebGLRenderTarget(w >> 2, h >> 2, o); }
  faz(m, alvo) { this.q.material = m; this.ren.setRenderTarget(alvo); this.ren.render(this.s, this.cam); }
  pinta(cena, cam) {
    const r = this.ren, u = this.u, e = cam.projectionMatrix.elements; this.mede(); r.setRenderTarget(this.A); r.render(cena, cam); const sh = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false;
    u.tD.value = this.A.depthTexture; u.px.value.set(1 / this.W, 1 / this.H); u.P.value.set(e[14], e[10], 1 / e[0], 1 / e[5]);
    this.faz(this.mA, this.M); this.mB.uniforms.tA.value = this.M.texture; this.faz(this.mB, this.N);
    this.mC.uniforms.tC.value = this.A.texture; this.faz(this.mC, this.O); this.mG.uniforms.tC.value = this.O.texture; this.mG.uniforms.d.value.set(1.6 / this.O.width, 0); this.faz(this.mG, this.Q); this.mG.uniforms.tC.value = this.Q.texture; this.mG.uniforms.d.value.set(0, 1.6 / this.O.height); this.faz(this.mG, this.O);
    const F = this.mF.uniforms; F.tC.value = this.A.texture; F.tA.value = this.N.texture; F.tB.value = this.O.texture; if (U.mol.value > .01) { F.rot.value.setFromMatrix4(cam.matrixWorldInverse); F.cima.value.set(0, 1, 0).applyMatrix3(F.rot.value); F.mun.value.copy(cam.position); const s = v => v.convertLinearToSRGB(); s(F.hor.value.copy(U.hor.value)); s(F.ceu.value.copy(U.top.value)); } this.faz(this.mF, null); r.shadowMap.needsUpdate = sh;
  }
}

// ---------- relva a sério: tufos só onde o chão é relvado, e só à volta de quem joga
const RA = 3.5, CEL = 16, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(), c = new THREE.Color();
class Relva {
  constructor(w, cena) {
    this.w = w; this.g = new Map(); const topo = new Map(), T = []; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const corre = f => w.group.traverse(o => { const g = o.geometry, K = g?.attributes.aK; if (!o.isMesh || !K) return; const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, C = g.attributes.color; for (let i = 0; i < n; i += 3) { const q = ix ? ix.getX(i) : i, r = ix ? ix.getX(i + 1) : i + 1, s = ix ? ix.getX(i + 2) : i + 2; a.fromBufferAttribute(p, q); b.fromBufferAttribute(p, r); c.fromBufferAttribute(p, s); f(Math.round(K.getX(q)) % 32, C, q); } });
    const pontos = f => { const x0 = Math.floor(Math.min(a.x, b.x, c.x) * RA), x1 = Math.ceil(Math.max(a.x, b.x, c.x) * RA), z0 = Math.floor(Math.min(a.z, b.z, c.z) * RA), z1 = Math.ceil(Math.max(a.z, b.z, c.z) * RA), D = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(D) < 1e-6) return; for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const x = i / RA, z = j / RA, u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / D, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / D; if (u < -.02 || v < -.02 || u + v > 1.02) continue; f((i + 20000) * 40000 + j + 20000, x, a.y * u + b.y * v + c.y * (1 - u - v), z); } };
    corre((k, C, q) => { if (k !== 17) return; const co = [C.getX(q), C.getY(q), C.getZ(q)]; pontos((id, x, y, z) => { const o = topo.get(id); if (!o || o.y < y) topo.set(id, { x, y, z, co }); }); });
    const perto = new Set(); for (const o of topo.values()) perto.add((Math.floor(o.x / 8) + 9999) * 20000 + Math.floor(o.z / 8) + 9999);   // o resto da vila não interessa
    const toca = () => { for (let i = Math.floor(Math.min(a.x, b.x, c.x) / 8); i <= Math.floor(Math.max(a.x, b.x, c.x) / 8); i++) for (let j = Math.floor(Math.min(a.z, b.z, c.z) / 8); j <= Math.floor(Math.max(a.z, b.z, c.z) / 8); j++) if (perto.has((i + 9999) * 20000 + j + 9999)) return true; return false; };
    corre(k => { if (k === 17 || !toca()) return; pontos((id, x, y) => { const o = topo.get(id); if (o && y > o.y - .004) topo.delete(id); }); });
    for (const o of topo.values()) { if (w.push(o.x, o.z, .12).n) continue; const k = Math.floor(o.x / CEL) + ',' + Math.floor(o.z / CEL); (this.g.get(k) || this.g.set(k, []).get(k)).push(o); } for (const L of this.g.values()) L.sort((a, b) => hash(a.x, a.z) - hash(b.x, b.z));   // ao acaso, para ao longe se desenhar só uma parte
    // um tufo: sete folhas dobradas
    const P = [], N = [], H = []; for (let i = 0; i < 7; i++) { const t = i * 2.4, s = .5 + hash(i, 1) * .5, X = Math.cos(t), Z = Math.sin(t), r = .035 + hash(i, 2) * .09, h = .75 * s + .2, l = .10 + hash(i, 5) * .16, q = .011, B = [X * r, 0, Z * r], M = [X * (r + l * .3), h * .6, Z * (r + l * .3)], E = [X * (r + l), h, Z * (r + l)], v = (p, k) => [p[0] - Z * q * k, p[1], p[2] + X * q * k]; for (const [p, y] of [[v(B, -1), 0], [v(B, 1), 0], [v(M, .8), .6], [v(B, -1), 0], [v(M, .8), .6], [v(M, -.8), .6], [v(M, -.8), .6], [v(M, .8), .6], [E, 1]]) { P.push(...p); N.push(X * .25, 1, Z * .25); H.push(y); } }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1));
    const m = this.mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uTime; varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=aH; transformed.xz+=aH*aH*.05*vec2(sin(uTime*1.9+instanceMatrix[3].x*.7),cos(uTime*1.5+instanceMatrix[3].z*.6));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.62,1.32,vH);'); };
    this.grupo = new THREE.Group(); cena.add(this.grupo); this.m = new Map();
  }
  passo(x, z) {
    if (!this.falta && Math.hypot(x - this.x, z - this.z) < 1.5) return; this.x = x; this.z = z; const R = 38, i0 = Math.floor((x - R) / CEL), i1 = Math.floor((x + R) / CEL), j0 = Math.floor((z - R) / CEL), j1 = Math.floor((z + R) / CEL), ha = new Set(), P = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i + ',' + j, L = this.g.get(k); if (!L) continue; const d = Math.hypot(Math.max(0, Math.abs(x - (i + .5) * CEL) - CEL / 2), Math.max(0, Math.abs(z - (j + .5) * CEL) - CEL / 2)); if (d > R) continue; ha.add(k); const m = this.m.get(k); if (m) m.count = Math.ceil(L.length * (d < 10 ? 1 : d < 22 ? .55 : .3)); else P.push([d, k, L]); }
    for (const [k, m] of this.m) if (!ha.has(k)) { this.grupo.remove(m); m.dispose(); this.m.delete(k); }
    P.sort((a, b) => a[0] - b[0]); for (const [, k, L] of P.splice(0, this.m.size ? 1 : 99)) this.planta(k, L); this.falta = P.length > 0 || !this.pronto; this.pronto = !P.length;   // um quadrado por imagem, para não haver soluços
  }
  planta(k, L) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, L.length); L.forEach((o, n) => { const h = hash(o.x, o.z), t = hash(o.z, o.x), e = .10 + .10 * h * h + .05 * t; M.compose(V.set(o.x + (h - .5) * .24, o.y - .01, o.z + (t - .5) * .24), Q.setFromEuler(E.set(0, h * 40, 0)), S.set(1, e, 1)); m.setMatrixAt(n, M); const s = Math.max(0, hash(Math.floor(o.x / 2.2), Math.floor(o.z / 2.2)) - .55) * .9 + (t > .86 ? .4 : 0); m.setColorAt(n, c.setRGB(o.co[0] * (1 + .5 * s), o.co[1] * (1.06 + .1 * s), o.co[2] * (.86 - .1 * s))); });
    m.receiveShadow = true; m.computeBoundingSphere(); this.grupo.add(m); this.m.set(k, m);
  }
}

// prepara a relva durante o carregamento (cerca de um segundo num computador lento), menos onde não vai aparecer
export const semeia = (G, tel) => { if (definicao(tel) > 1) { G._relva = new Relva(G.w, G.scene); G._relva.grupo.visible = false; } };
// no fim do arranque, já com carros e pessoas feitos: a luz indireta entra em todos os materiais
export const acende = G => { if (PR.luz) G._ric = new Ricochete(G, G._relva ? [G._relva.mat] : []);
  G.scene.traverse(o => { const m = o.material; if (!m || m.blending !== THREE.AdditiveBlending) return; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }); };   // o alfa diz se o chão está molhado: as luzes por cima não lhe mexem
export function pinta(G) {
  const L = LIGA; U.fx.value.set(L.relevo, L.vidros, L.verde, L.gente); CHO.value = TEMPO.chuva * (1 - TEMPO.seco); U.poca.value = L.cantos ? 0 : U.mol.value;
  if (G._ric) { if (L.luz) { G.w.poolMat.color.setScalar(U.night.value * .07); G._ric.passo(); } else G._ric.apaga(); }
  if (L.relva) { const p = G.cam.position; (G._relva ||= new Relva(G.w, G.scene)).grupo.visible = true; G._relva.passo(p.x, p.z); } else if (G._relva) G._relva.grupo.visible = false;
  if (L.cantos) { (G._pas ||= new Passes(G.ren)).pinta(G.scene, G.cam); return; } if (G._pas) { G._pas.larga(); G._pas = null; }
  G.ren.render(G.scene, G.cam); if (CHO.value > .004) (G._veu ||= new Veu(G.ren)).pinta(G.cam);
}

// luz do dia: sol mais quente, sombras puxadas ao azul do céu, céu mais fundo. gold vai de 0 a 1 ao fim da tarde
const T = { sol: 0xffd08c, tarde: 0xff8a3a, ceu: 0xb0ceff, chao: 0xd2c0a2, topo: 0x1f62ae, hor: 0xe6dcc6, hor2: 0xf2a45c, lua: 0x8ea6dc, noite: 0x56689a }; for (const k in T) T[k] = new THREE.Color(T[k]);
const NU = { ceu: 0xc3ccd6, chao: 0x7e7f80, topo: 0x68747f, topo2: 0x7a6f74, hor: 0xa3abb0, hor2: 0xb09a90, nev: 0xd9dcdc, nev2: 0xf0bd92, nevCeu: 0xe6e6e2 }; for (const k in NU) NU[k] = new THREE.Color(NU[k]); const A1 = new THREE.Color(), A2 = new THREE.Color();
export function afina(G, k, gold) {
  const S = G.skyU, n = 1 - k; G.sun.shadow.normalBias = .3;
  if (n > .5) G.sun.color.copy(T.lua); G.sun.intensity *= 1 + .30 * k; G.sun.color.lerp(gold > .4 ? T.tarde : T.sol, (.55 - .1 * gold) * k); G.hemi.intensity *= 1 - .06 * k; G.hemi.color.lerp(T.ceu, .4 * k * (1 - gold * .5)); G.hemi.groundColor.lerp(T.chao, .6 * k); if (n > .5) G.hemi.color.lerp(T.noite, .3 * n);
  if (LIGA.luz) G.hemi.intensity *= 1 - .22 * k * (1 - gold) + .16 * gold;
  S.top.value.lerp(T.topo, .75 * k * (1 - gold)); S.hor.value.lerp(T.hor, .45 * k * (1 - gold)).lerp(T.hor2, .35 * gold);
  // céu tapado e nevoeiro, por cima da luz de sempre
  const c = TEMPO.chuva, v = TEMPO.nevoa, l = .10 + .90 * k, F = G.fog; U.mol.value = TEMPO.molhado; U.nuv.value = Math.max(c, v * .8); let f0 = G.view * .2, f1 = G.view; const ate = (a, b, t) => A1.copy(a).lerp(b, t).multiplyScalar(l);
  if (c > 0) { G.sun.intensity *= lerp(1, k > .1 ? .16 : .5, c); G.hemi.color.lerp(NU.ceu, .8 * k * c); G.hemi.groundColor.lerp(NU.chao, .8 * k * c); S.top.value.lerp(ate(NU.topo, NU.topo2, gold * .5), c); S.hor.value.lerp(ate(NU.hor, NU.hor2, gold * .6), c); f0 = lerp(f0, 10, c); f1 = lerp(f1, Math.min(f1, 420), c); }
  if (v > 0) { G.sun.intensity *= lerp(1, lerp(.7, .5, k), v); G.hemi.intensity *= 1 + .16 * k * v; const q = A2.copy(ate(NU.nev, NU.nev2, gold * .4)); S.hor.value.lerp(q, v); S.top.value.lerp(q, .85 * v); f0 = lerp(f0, 0, v); f1 = lerp(f1, 80, Math.sqrt(v)); G.hemi.color.lerp(NU.nevCeu, .5 * k * v); }
  F.near = f0; F.far = f1; F.color.copy(S.hor.value);
}
export const encobre = () => 1 - .88 * TEMPO.chuva;   // o disco do sol por trás das nuvens
