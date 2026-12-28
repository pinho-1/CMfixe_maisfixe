import { THREE, clamp, lerp, rnd, pick, TAU, rng } from './util.js';
import { CORPO, QUANTAS } from './corpo.js';
import { fazGente, SOLTAS } from './gente.js';
import { U } from './mats.js';
import { PISTOLA, PENTE } from './pistola.js';
import { sm, corrida, altura, voo, cadencia, furtivo } from './movimento.js';

// Todas as pessoas são desenhadas com poucas malhas instanciadas: uma chamada por tipo de peça, sejam 5 ou 80 pessoas.
const M = () => new THREE.Matrix4(), R = M(), T = M(), S = M(), A = M(), B = M(), C = M(), D = M(), col = new THREE.Color();
// Cabeças, troncos, mãos e chapéus: três cores por pessoa (iA, iB) em vez de uma, para vir tudo numa só chamada de desenho
class Lote {
  constructor(geo, mat, n, scene) { const m = this.m = new THREE.InstancedMesh(geo, mat, n); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); geo.setAttribute('iA', this.a); geo.setAttribute('iB', this.b); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); }
  put(M, a, b = a) { const m = this.m, i = m.count; if (i >= m.instanceMatrix.count) return; m.setMatrixAt(i, M); this.a.setXYZ(i, a.r, a.g, a.b); this.b.setXYZ(i, b.r, b.g, b.b); m.count++; }
  end() { const m = this.m; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = this.a.needsUpdate = this.b.needsUpdate = true; } }
}
// Perna que chega a um ponto: dado o tornozelo (baixo, frente) a contar da anca, devolve os ângulos da coxa e do joelho
const alcanca = (y, z, a, b) => { const d = clamp(Math.hypot(y, z), Math.abs(a - b) + .02, a + b - .003); return [-(Math.atan2(z, y) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))), Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))]; };
// Braço que leva a mão a um ponto do mundo. par: matriz do tronco; o: ombro; u, v: braço e antebraço (com a mão); polo: para onde aponta o cotovelo. Devolve [a, z, e, f]
const IV = M(), P3 = new THREE.Vector3(), braco = (par, o, u, v, alvo, polo) => {
  const t = P3.set(...alvo).applyMatrix4(IV.copy(par).invert()), d = [t.x - o[0], t.y - o[1], t.z - o[2]], L = Math.hypot(...d) || .01, l = clamp(L, Math.abs(u - v) + .03, u + v - .004), n = d.map(q => q / L), c = (u * u + l * l - v * v) / (2 * u * l), s = Math.sqrt(Math.max(0, 1 - c * c)), k = polo[0] * n[0] + polo[1] * n[1] + polo[2] * n[2], b = polo.map((q, i) => q - n[i] * k), m = Math.hypot(...b) || 1;
  const U = n.map((q, i) => q * c + b[i] / m * s), F = n.map((q, i) => (q * l - U[i] * u) / v), z = Math.asin(clamp(U[0], -1, 1)), a = Math.atan2(-U[2], -U[1]), y1 = F[1] * Math.cos(a) + F[2] * Math.sin(a), z1 = -F[1] * Math.sin(a) + F[2] * Math.cos(a), x2 = F[0] * Math.cos(z) + y1 * Math.sin(z), y2 = -F[0] * Math.sin(z) + y1 * Math.cos(z);
  return [a, z, Math.atan2(-z1, -y2), Math.asin(clamp(x2, -1, 1))];
};
const LONGE = 18, BRANCO = new THREE.Color(1, 1, 1);

// dentro do Café Fidalgo (sala.js) as pessoas apanham a luz das salas, e não a do sol. m leva do mundo às medidas da casa
export const CASA = { m: { value: new THREE.Matrix4() }, on: { value: 0 } };
const DENTRO_V = 'vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvCasa=(uCasa*(modelMatrix*wq)).xyz;', DENTRO_F = `if(uCasaOn>1.5){ if(vCasa.z<-.12&&vCasa.z>-6.1&&vCasa.x>-.7&&vCasa.x<8.2&&vCasa.y>-.2&&vCasa.y<3.){ vec3 nw=inverseTransformDirection(normal,viewMatrix); outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.66,.67,.66)*(.5+.6*max(nw.y,0.)+.2*abs(nw.x)),1.-smoothstep(-1.15,-.12,vCasa.z)); } } else if(uCasaOn>.5&&vCasa.z<-.12&&vCasa.z>-7.2&&vCasa.x>0.&&vCasa.x<9.4&&vCasa.y>-.2&&vCasa.y<6.1){ vec3 nw=inverseTransformDirection(normal,viewMatrix); float cima=step(3.15,vCasa.y)*(1.-step(8.2,vCasa.x)*step(-5.92,vCasa.z)), esc=step(8.2,vCasa.x)*step(vCasa.z,-1.75)*(1.-cima), fundo=1.-smoothstep(2.6,3.7,vCasa.x);
      vec3 li=mix(mix(mix(vec3(.50,.52,.56),vec3(.46,.17,.15),fundo),vec3(.62,.52,.40),esc),vec3(.74,.62,.46),cima); outgoingLight=mix(outgoingLight,diffuseColor.rgb*li*(.46+.62*max(nw.y,0.)+.2*abs(nw.x)),mix(1.-smoothstep(-1.15,-.12,vCasa.z),1.,cima)); }\n#include <opaque_fragment>`;
export class Crowd {
  constructor(scene) {
    this.m = {}; this.l = {}; this.olho = null; const orla = (s, extra) => { s.uniforms.uNight = U.night; s.uniforms.uCasa = CASA.m; s.uniforms.uCasaOn = CASA.on; if (extra) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; attribute vec3 iA,iB;').replace('#include <color_vertex>', 'vColor=color; vColor.rgb*=aS<.5?vec3(1.):aS<1.5?iA:iB;'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uCasa; varying vec3 vCasa;').replace('#include <project_vertex>', '#include <project_vertex>\n' + DENTRO_V); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', DENTRO_F).replace('#include <common>', '#include <common>\nuniform float uNight,uCasaOn; varying vec3 vCasa;').replace('#include <emissivemap_fragment>', 'float orla=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.)*clamp(dot(normalize(vNormal),viewMatrix[1].xyz)*.6+.5,0.,1.); totalEmissiveRadiance+=(diffuseColor.rgb*.5+.05)*orla*mix(vec3(.62,.72,.9),vec3(.10,.13,.24),uNight);'); };
    // luz de recorte do céu nas orlas, para as pessoas se destacarem do fundo
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), mat3 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => orla(s); mat3.onBeforeCompile = s => orla(s, true); mat3.customProgramCacheKey = () => 'gente';
    for (const k in CORPO) { const m = this.m[k] = new THREE.InstancedMesh(CORPO[k], mat, QUANTAS[k]); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, col); scene.add(m); }
    for (const [k, g] of [['pistola', PISTOLA], ['pente', PENTE]]) { const m = this.m[k] = new THREE.InstancedMesh(g, mat, 24); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, col); scene.add(m); } this.quadro = 0;
    this.T = fazGente(); const lote = (g, n) => new Lote(g, mat3, n, scene); for (const k in this.T) { const t = this.T[k]; for (const [q, n] of [['perto', 60], ['longe', 90], ['tronco', 110], ['anca', 110], ['saia', 110]]) if (t[q]) this.l[k + q] = lote(t[q], n); } for (const k in SOLTAS) this.l[k] = lote(SOLTAS[k](), k === 'mao' ? 120 : k === 'luva' ? 300 : 90);
  }
  // cam: a cabeça e as mãos têm menos pormenor ao longe
  begin(cam) { this.olho = cam; this.quadro++; for (const k in this.m) this.m[k].count = 0; for (const k in this.l) this.l[k].m.count = 0; }
  put(k, m, c) { const q = this.m[k]; if (q.count >= q.instanceMatrix.count) return; q.setMatrixAt(q.count, m); q.setColorAt(q.count++, c); }
  end() { for (const k in this.m) { const m = this.m[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } for (const k in this.l) this.l[k].end(); }
  limb(tipo, par, x, y, z, rx, rz, len, r, c, out) { out.multiplyMatrices(par, T.makeTranslation(x, y, z)); R.makeRotationX(rx); out.multiply(R); if (rz) out.multiply(R.makeRotationZ(rz)); this.put(tipo, S.multiplyMatrices(out, B.makeScale(r, len, r)), c); }
  // zonas do corpo para os tiros (pistola.js), medidas no próprio boneco: m é a matriz da peça, a e b as pontas
  zona(p, tipo, m, ax, ay, az, bx, by, bz, r) { const i = this.nz++, z = p.zonas[i] ||= [], e = m.elements, f = (o, x, y, z2) => { for (let k = 0; k < 3; k++) z[o + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z2 + e[12 + k]; }; z[0] = tipo; f(1, ax, ay, az); f(4, bx, by, bz); z[7] = r; }
  draw(p) {
    p.zonas ||= []; p.zonaQ = this.quadro; this.nz = 0;
    const L = p.look, Q = this.T[L.tipo === 'gnr' ? (p.id % 3 ? 'cabo' : 'guarda') : L.tipo] || this.T.homem, [bal, passo, parado] = Q.jeito, larg = 1 + ((L.fat || 1) - 1) * .35, k = p.scale || 1, sp = p.anim, ph = p.phase; let z1 = 0, f1 = 0, z2 = 0, f2 = 0, hip = Q.perna, lean = 0, l1 = 0, l2 = 0, k1 = 0, k2 = 0, a1 = 0, a2 = 0, e1 = -.18, e2 = -.18, sx = .06, tw = 0, bob = 0, root = 0;
    const s = Math.sin(ph), c = Math.cos(ph), run = clamp((sp - 1.8) / 3, 0, 1), am = clamp(sp / 1.4, 0, 1) * lerp(.52 * passo, .95, run);
    l1 = -s * am; l2 = s * am; k1 = Math.max(0, c) * am * lerp(.9, 1.7, run); k2 = Math.max(0, -c) * am * lerp(.9, 1.7, run); a1 = s * am * .85; a2 = -s * am * .85; e1 = e2 = -.2 - run * 1.25; lean = run * .2; bob = Math.abs(c) * .035 * am;
    if (sp < .1) { bob = Math.sin(p.t * 1.7 + p.id) * .004; a1 = a2 = .03; }
    // correr: as pernas seguem as curvas de movimento.js e a altura da anca vem da perna apoiada, por isso os pés não escorregam nem flutuam
    const ro = p.rola || 0, rl = ro ? sm(0, .1, ro) * (1 - sm(.9, 1, ro)) : 0, bx = p.air || p.pose === 'down' ? 0 : (p.baixa || 0) * (1 - rl), rb = p.pose === 'swim' || p.air ? 0 : (1 - rl) * sm(1.9, 3.1, sp) * (1 - sm(0, .6, bx)), cr = p.agacha || 0, ca = .43 * Q.q, cn = .405 * Q.q; let r1 = 0, r2 = 0, pf = rb, pel = 0, anca = 0, inc = 0, nod = p.nod || 0, w1 = 0, w2 = 0, olha = 0, rolo = 0; const maos = {}; // maos: pontos que as mãos agarram, por lado
    if (rb > 0) {
      const J = sm(3.7, 6.3, sp), q = (Q.saia ? .66 : 1) * lerp(passo, 1, .65) * (1 + .04 * Math.sin(ph * .31 + p.id)), { p1, p2, anca: hq, d } = corrida(ph, J, ca, cn, q, cr), fr = Math.cos(ph + .2), ap = Math.cos(ph - Math.PI * d);
      hip = lerp(hip, hq, rb); bob *= 1 - rb; l1 = lerp(l1, p1[0], rb); l2 = lerp(l2, p2[0], rb); k1 = lerp(k1, p1[1], rb); k2 = lerp(k2, p2[1], rb); r1 = p1[2]; r2 = p2[2];
      // o tronco roda ao contrário das ancas; a bacia desce do lado da perna que vai no ar e o peso passa para a que apoia
      pel = -lerp(.08, .13, J) * fr * rb; tw = lerp(.17, .3, J) * fr * rb; inc = .05 * ap * rb; anca = .02 * ap * rb; lean = lerp(lean, lerp(.09, .22, J) + Math.cos(2 * ph - 1) * .018, rb);
      const br = lerp(.46, .84, J) * lerp(passo, 1, .5), x = Math.cos(ph + .05); a1 = lerp(a1, .16 - x * br, rb); a2 = lerp(a2, .16 + x * br, rb); e1 = lerp(e1, -1.5 - lerp(.2, .42, J) * x, rb); e2 = lerp(e2, -1.5 + lerp(.2, .42, J) * x, rb); z1 = -.1 * Math.max(0, x) * rb; z2 = -.1 * Math.max(0, -x) * rb; f1 = (-.16 - .3 * Math.max(0, x)) * rb; f2 = (-.16 - .3 * Math.max(0, -x)) * rb;
    }
    if (!p.air && p.acel) lean += p.acel * rb; // inclina-se para a frente a arrancar e para trás a travar
    if (cr > 0 && rb < 1 && !p.air) { // agachar antes do salto e ao cair, com os pés no sítio
      const w = 1 - rb, y = .075 + (ca + cn) * (1 - .3 * cr), m = sm(0, .25, cr) * w, [L1, K1] = alcanca(y - .075, .07, ca, cn), [L2, K2] = alcanca(y - .075, -.05, ca, cn), z = p.prep ? .8 : -.35; hip = lerp(hip, y, m); l1 = lerp(l1, L1, m); k1 = lerp(k1, K1, m); l2 = lerp(l2, L2, m); k2 = lerp(k2, K2, m); pf = Math.max(pf, m); if (rb < .01) r1 = r2 = 0;
      lean += .5 * cr * w; nod -= .25 * cr * w; a1 = lerp(a1, z * cr, m); a2 = lerp(a2, z * cr, m); e1 = lerp(e1, -.55, m); e2 = lerp(e2, -.55, m); z1 += (p.prep ? .05 : .3) * cr * w; z2 += (p.prep ? .05 : .3) * cr * w;
    }
    const st = p.pose, calmo = !st && !p.air && !(p.punch > 0) && !(p.kick > 0); let baston = 0, some = 0; const pist = st === 'aim' && !(ro > .12 && ro < .84) && (p.arma || p.look.tipo === 'gnr'), rec = p.arma && p.recarga > 0 && (!st || st === 'aim') ? p.recarga : 0;
    // cada um tem o seu modo de estar parado: mãos nas ancas, no bolso ou apoiado na bengala
    if (calmo && sp < .1) { if (parado === 'ancas') { z1 = z2 = .72; f1 = f2 = -1.5; a1 = a2 = .12; e1 = e2 = -.35; } else if (parado === 'bolso') { a1 = .22; e1 = -.62; z1 = .16; f1 = -.2; some = 1; } }
    if (calmo && parado === 'bengala' && sp < 2.4) { baston = 1; a2 = -.38 - (sp < .1 ? 0 : s * am * .3); e2 = -.75; }
    if (bx > .01) { // agachado: o tronco baixa primeiro e as ancas a seguir; ao levantar, empurra com as pernas e o tronco endireita no fim
      const v = sm(.05, .7, sp), qt = 1 - v, bt = (p.torso ?? bx) * (pist ? .45 : 1), len = ca + cn, m = sm(0, .35, bx), [P1, P2] = furtivo(ph, sp, len), x = Math.cos(ph + .15) * v, ar = Math.sin(p.t * 1.7), pesa = Math.sin(p.t * .55 + p.id) * qt, h = lerp(Q.perna, .075 + len * (lerp(.565, .7, v) + .01 * ar * qt + .024 * v * Math.cos(2 * ph + 1.2)), bx); hip = lerp(hip, h, m); bob *= 1 - m;
      const [L1, K1] = alcanca(hip - P1[1], P1[0] + .02 * pesa, ca, cn), [L2, K2] = alcanca(hip - P2[1], P2[0] + .02 * pesa, ca, cn); l1 = lerp(l1, L1, m); k1 = lerp(k1, K1, m); l2 = lerp(l2, L2, m); k2 = lerp(k2, K2, m); r1 = lerp(r1, P1[2], m); r2 = lerp(r2, P2[2], m); pf = Math.max(pf, m); w1 = lerp(.07, .13, qt) * bx; w2 = lerp(.07, .2, qt) * bx;
      // tronco quase deitado sobre a coxa da frente; ombros e ancas rodam ao contrário e o peso passa de um pé para o outro
      lean = lerp(lean, lerp(.98, .86, v) + .02 * ar * qt + .035 * v * Math.cos(2 * ph + .4), bt); nod -= (lerp(.98, .86, v) - .16) * bt * .92; pel = lerp(pel, .12 * qt - .15 * x, bx); tw = lerp(tw, -.2 * qt + .3 * x, bt); inc = (.07 * Math.cos(ph - 1.6) * v + .025 * pesa) * bx; anca = (.028 * Math.cos(ph - 1.6) * v + .02 * pesa) * bx; some = 0;
      olha = (Math.sin(p.t * .62 + p.id) * .5 + Math.sin(p.t * .23) * .25) * qt * sm(.8, 1, bx); // parado, vai espreitando para os lados
      if (st !== 'aim' && !(p.punch > 0)) { a1 = lerp(a1, -.98 - .42 * x, bt); a2 = lerp(a2, -.92 + .42 * x, bt); e1 = lerp(e1, -1.05 - .3 * x, bt); e2 = lerp(e2, -.95 + .3 * x, bt); z1 = lerp(z1, .16, bx); z2 = lerp(z2, .16, bx); f1 = lerp(f1, -.35, bx); f2 = lerp(f2, -.35, bx);
        const w = qt * sm(.55, .98, Math.min(bx, bt)), S = Math.sin(p.h), Co = Math.cos(p.h); if (w > 0) { maos[1] = { joelho: 1, w, polo: [.8, -.1, -.6] }; maos[-1] = { alvo: [p.x + (S * .43 - Co * .17) * k, p.y + (.13 + .008 * ar) * k, p.z + (Co * .43 + S * .17) * k], w, polo: [-.55, .1, -.8] }; } } } // parado: um antebraço no joelho e os dedos da outra mão junto ao chão
    if (st === 'volante') { hip = .02; l1 = l2 = -1.5; k1 = k2 = .48; a1 = a2 = -1.05; e1 = e2 = -.45; sx = .03; bob = 0; const q = p.tomba || 0; if (q) { lean = .62 * q; nod += .55 * q; inc = .16 * q; a1 = a2 = lerp(-1.05, -.35, q); e1 = e2 = lerp(-.45, -.2, q); } }
    else if (st === 'passa') { hip = .02; l1 = l2 = -1.65; k1 = k2 = .5; a1 = a2 = -.5; e1 = e2 = -.75; sx = .02; bob = 0; olha = Math.sin(p.t * .5 + p.id) * .28; }
    else if (st === 'sit') { hip = .02; l1 = l2 = -1.45; k1 = k2 = 1.25; a1 = a2 = -1.0; e1 = e2 = -.5; sx = .04; bob = 0; }
    else if (st === 'ride') { hip = .02; l1 = l2 = -1.1; k1 = k2 = 1.5; a1 = a2 = -1.05; e1 = e2 = -.25; sx = .16; lean = .22; bob = 0; }
    else if (st === 'monta' && p.m) { // entre estar de pé e sentado ao volante: entra primeiro a perna de dentro, com a cabeça baixa
      const { q, r, s: g, k: tp } = p.m, mota = tp === 'mota', dentro = sm(.02, .55, q), fora = sm(.42, 1, q), B1 = Math.sin(clamp(q / .55, 0, 1) * Math.PI), B2 = Math.sin(clamp((q - .42) / .58, 0, 1) * Math.PI), L0 = mota ? -1.1 : tp === 'carro' ? -1.5 : -1.45, K0 = mota ? 1.5 : tp === 'carro' ? .48 : 1.25, sobe = tp === 'trator' ? .75 : .3;
      hip = lerp(Q.perna, .02, mota ? sm(.35, 1, q) : tp === 'trator' ? sm(.1, .75, q) : sm(.25, .95, q)); const cai = Math.sin(clamp(q / .9, 0, 1) * Math.PI) * (mota ? .1 : .5), leg = (e, b) => [L0 * e - sobe * b - cai * .5 * (1 - e), K0 * e + (sobe + .25) * b + cai * (1 - e)]; let i, o;
      if (mota) { const v = Math.sin(clamp(q / .7, 0, 1) * Math.PI); i = [lerp(0, L0, sm(.3, .8, q)) + .35 * v, lerp(0, K0, sm(.3, .9, q)) + .5 * v]; o = [L0 * sm(.5, 1, q), K0 * sm(.5, 1, q)]; g > 0 ? w2 = 1.05 * v : w1 = 1.05 * v; } else { i = leg(dentro, B1); o = leg(fora, B2); }
      [[l1, k1], [l2, k2]] = g > 0 ? [o, i] : [i, o]; const z = Math.sin(q * Math.PI); lean = (mota ? .25 : tp === 'trator' ? .3 : .62) * z + (mota ? .22 * q : 0); nod = tp === 'carro' ? .35 * z : 0; sx = lerp(.06, mota ? .16 : .04, q); bob = 0;
      // o braço do lado da porta puxa o puxador; depois os dois vão ao volante
      const vo = sm(.35, .95, q), A0 = mota ? -1.05 : -1, E0 = mota ? -.25 : -.5, puxa = p.m.puxa || 0, pux = p.m.alvo ? [lerp(.03, .62, puxa), lerp(-.18, -1.85, puxa)] : [lerp(0, -1.0, r), lerp(-.18, -.55, r)], apoia = tp === 'trator' ? -1.9 * z : -.35 * z; const x = [lerp(pux[0], A0, vo), lerp(pux[1], E0, vo)], y = [lerp(.03, A0, vo) + apoia, lerp(-.18, E0, vo) - .3 * z];
      if (g > 0) { [a2, e2] = x; [a1, e1] = y; } else { [a1, e1] = x; [a2, e2] = y; }
      if (p.m.alvo) { // inclina-se para o puxador e depois recua o ombro e o cotovelo com o peso do corpo
        const v = 1 - vo, al = r * (1 - puxa); maos[g] = { alvo: p.m.alvo, w: p.m.garra, polo: [g * .75, -.35, -.7] }; lean += (.42 * al + .05 * puxa) * v; nod -= (.2 * al - .12 * puxa) * v; tw = -g * (.32 * al - .42 * puxa) * v; const b = .16 * al * v; if (q < .02) { const [L, K] = alcanca((ca + cn) * (1 - b * .5), .1, ca, cn), [L2, K2] = alcanca((ca + cn) * (1 - b * .5), -.12, ca, cn), m = sm(0, .3, r); hip = lerp(hip, .075 + (ca + cn) * (1 - b * .5), m); [[l1, k1], [l2, k2]] = g > 0 ? [[lerp(0, L, m), lerp(0, K, m)], [lerp(0, L2, m), lerp(0, K2, m)]] : [[lerp(0, L2, m), lerp(0, K2, m)], [lerp(0, L, m), lerp(0, K, m)]]; } } }
    else if (st === 'bench') { hip = Math.min(.5, .1 + .43 * Q.q); l1 = l2 = -1.5; k1 = k2 = 1.45; a1 = a2 = -.5; e1 = e2 = -.7; bob = 0; }
    else if (st === 'down') { root = -1.5 * clamp(p.poseT * 3.4, 0, 1); hip = lerp(Q.perna, .16, clamp(p.poseT * 3.4, 0, 1)); l1 = -.3; l2 = .15; k1 = .6; k2 = .2; a1 = -.6; a2 = .5; sx = .4; bob = 0; lean = 0; }
    else if (st === 'hands') { a1 = a2 = -2.7; e1 = e2 = -.5; }
    else if (st === 'aim') { if (pist) { olha = 0; nod -= rec ? 0 : (p.mira || 0) * .75; } a1 = -1.5; a2 = -1.35; e1 = -.05; e2 = -1.3; }
    else if (st === 'talk') { a1 = -.45 + Math.sin(p.t * 3.1) * .25; e1 = -1.15 + Math.sin(p.t * 4.3) * .35; }
    else if (st === 'dance') { const q = p.t * 5 + p.id; a1 = a2 = -2.4 + Math.sin(q) * .25; e1 = e2 = -.7; l1 = Math.sin(q) * .3; k1 = Math.max(0, -Math.sin(q)) * .8; k2 = Math.max(0, Math.sin(q)) * .8; tw = Math.sin(q * .5) * .5; bob = Math.abs(Math.sin(q)) * .05; }
    else if (st === 'swim') { root = 1.42; hip = 0; bob = Math.sin(p.t * 5) * .03; l1 = Math.sin(p.t * 9) * .32; l2 = -l1; k1 = k2 = .16; a1 = -p.t * 4.4; a2 = a1 + Math.PI; e1 = e2 = -.25; tw = Math.sin(p.t * 4.4) * .3; lean = 0; sx = .1; }
    else if (st === 'cheer') { a1 = a2 = -2.8 + Math.sin(p.t * 9 + p.id) * .25; e1 = e2 = -.2; bob = Math.abs(Math.sin(p.t * 7 + p.id)) * .12; }
    if (p.punch > 0) { const q = Math.sin(clamp(1 - p.punch / .32, 0, 1) * Math.PI); if (p.arm) { a2 = -1.55 * q; e2 = -1.6 * (1 - q); a1 = -.7; e1 = -1.8; } else { a1 = -1.55 * q; e1 = -1.6 * (1 - q); a2 = -.7; e2 = -1.8; } tw = (p.arm ? -1 : 1) * .5 * q; }
    if (p.kick > 0) { const q = 1 - p.kick / .3; l2 = q < .35 ? q * 2.2 : lerp(.77, -1.35, (q - .35) / .65); k2 = q < .35 ? q * 3 : lerp(1.05, .05, (q - .35) / .65); l1 = .12; k1 = .15; a1 = -.9 * q; a2 = .5 * q; lean = -.12; }
    if (p.air && st !== 'swim') { // no ar: perna da frente dobrada e braços abertos a equilibrar
      const o = voo(p.voo || 0, p.corre || 0, p.lado || 1), e = Math.abs((p.voo || 0) * 2 - 1); if (o.g > 0) { [l1, k1, r1] = o.f; [l2, k2, r2] = o.t; } else { [l2, k2, r2] = o.f; [l1, k1, r1] = o.t; } pf = 1; lean = o.lean; tw = o.tw * o.g; nod = -o.lean * .5 + .12 * (p.voo || 0); if (o.g > 0) { [a1, e1, z1] = o.af; [a2, e2, z2] = o.at; } else { [a2, e2, z2] = o.af; [a1, e1, z1] = o.at; }
      hip = lerp(Q.perna, Math.max(altura(l1, k1, r1, ca, cn), altura(l2, k2, r2, ca, cn)), sm(.4, 1, e)); bob = 0; }
    if (p.agarra) { // mão numa porta: 'fora' debruça o tronco para o lado dela, 'empurra' põe o peso do corpo para a frente
      const G = p.agarra, f = G.fora || 0, b = G.empurra || 0; maos[G.g] = G; rolo = -G.g * .62 * f; lean += .3 * f + .3 * b; nod -= .12 * f + .14 * b; tw += -G.g * (.18 * f + .3 * b); olha += G.g * .35 * f; const H = p.agarra2; if (H) { maos[H.g] = H; lean += .3 * (H.empurra || 0); nod -= .14 * (H.empurra || 0); tw += -H.g * .3 * (H.empurra || 0); } }
    if (p.comeT > 0 && !p.agarra && (!st || st === 'aim')) { const t = 1 - p.comeT / 1.15, w = sm(0, .22, t) * (1 - sm(.78, 1, t)); maos[-1] = { local: p.comeV ? [-.03, Q.py + .085 + .012 * Math.sin(p.t * 16), Q.pz + .2] : [.14, Q.oy - .13, .17], alvo: 1, w, polo: [-.7, -.6, -.3] }; nod -= (p.comeV ? .16 : -.25) * w; some = 0; } // leva à boca, ou põe o penso no braço
    if (p.vira) { pel += p.vira; tw -= p.vira; } if (p.re < 0 && bx < .5) lean *= -.3;
    if (ro) { // rolamento: encolhe-se, dá a volta sobre as costas e a altura da anca vem do ponto do corpo que toca no chão
      const w = sm(0, .2, ro) * (1 - sm(.74, 1, ro)), f = (a, b) => lerp(a, b, w); l1 = f(l1, -1.72); k1 = f(k1, 2.35); l2 = f(l2, -1.5); k2 = f(k2, 2.2); pf = 1; r1 = r2 = 0; lean = f(lean, 1.05 + .15 * Math.sin(Math.PI * ro) ** 2); nod = f(nod, .7 + .55 * Math.sin(Math.PI * ro) ** 2); tw = f(tw, -.25); olha = 0; some = 0; a1 = f(a1, -1.05); e1 = f(e1, -1.45); a2 = f(a2, -1.1); e2 = f(e2, -1.75); z1 = f(z1, .12); z2 = f(z2, .1);
      root = TAU * sm(.05, .86, ro) * (p.rolaT || 1); inc += .28 * Math.sin(Math.PI * clamp(ro / .8, 0, 1)); bob = 0;
      const co = Math.cos(root), se = Math.sin(root), cl = Math.cos(lean), sl = Math.sin(lean), T3 = (y, z) => [y * cl - z * sl, y * sl + z * cl], cy = Q.py + .16 * Math.cos(nod) - .05 * Math.sin(nod), cz = Q.pz + .16 * Math.sin(nod) + .05 * Math.cos(nod), P7 = [[0, 0, Q.coxa + .05], [...T3(Q.oy, Q.oz), .15], [...T3(Q.oy * .5, 0), .2], [...T3(cy, cz), .17]]; for (const [l, q] of [[l1, k1], [l2, k2]]) { const y = -ca * Math.cos(l), z = -ca * Math.sin(l); P7.push([y, z, .08], [y - cn * Math.cos(l + q), z - cn * Math.sin(l + q), .075]); }
      let h = 0; for (const [y, z, r] of P7) h = Math.max(h, r - (y * co - z * se)); hip = lerp(hip, h, rl);
    }
    if (rec) { some = 0; nod += .3 * sm(.02, .15, rec) * (1 - sm(.7, .9, rec)); }
    const gin = (calmo ? s * bal * am * 1.6 * (1 - rb * .5) : 0) - (p.inc || 0); A.makeRotationY(p.h + pel); A.setPosition(p.x, p.y + (hip + bob) * k, p.z); if (p.roll || gin || inc) A.multiply(R.makeRotationZ((p.roll || 0) + gin + inc)); if (anca) A.multiply(T.makeTranslation(anca, 0, 0)); if (p.pitch) A.multiply(R.makeRotationX(p.pitch)); if (root) A.multiply(R.makeRotationX(root)); A.multiply(R.makeScale(k * larg, k, k * larg));
    const o = this.olho, perto = !o || (p.x - o.x) ** 2 + (p.z - o.z) ** 2 < LONGE * LONGE, n = Q.nome, l = this.l, sentado = st === 'sit' || st === 'passa' || st === 'volante' || st === 'monta' && p.m?.q > .3 || st === 'ride' || st === 'bench', saia = Q.saia && !sentado, dois = L.vest || (Q.dois ? DOIS.setRGB(...Q.dois) : L.top);
    // pernas: cada par é [lado, coxa, joelho]
    if (saia) { l[n + 'saia'].put(A, L.leg, dois); this.zona(p, 'pernas', A, 0, -.08, .01, 0, -.4 * Q.q, .02, .17 * k); } else l[n + 'anca'].put(A, L.leg);
    for (const [x, c1, c2, rr, ww] of [[Q.px, l1, k1, r1, w1], [-Q.px, l2, k2, r2, w2]]) { const q = saia ? lerp(.6, 1, pf) : 1, nu = saia || Q.saia; this.limb('coxa', A, x, 0, 0, c1 * q, Math.sign(x) * ((sx * .4 + Q.ab) * (1 - rb * .75) + ww), .43 * Q.q, saia ? .066 * Q.lm : Q.coxa, saia ? L.skin : L.leg, C); this.limb('canela', C, 0, -.43 * Q.q, 0, c2 * q, 0, .405 * Q.q, (nu || L.shorts ? .055 : .068) * Q.lm, nu || L.shorts ? L.skin : L.leg, D); this.zona(p, 'pernas', C, 0, 0, 0, 0, -.43 * Q.q, 0, Math.max(.085, Q.coxa * .95) * k); this.zona(p, 'pernas', D, 0, 0, 0, 0, -.43 * Q.q, .02, .08 * k); if (x > 0 && maos[1]?.joelho) { const E = D.elements; maos[1].alvo = [E[12] + Math.sin(p.h) * .03 * k, E[13] + .085 * k, E[14] + Math.cos(p.h) * .03 * k]; } C.copy(D); D.multiplyMatrices(C, T.makeTranslation(0, -.405 * Q.q + .005, .012)); const r = lerp(clamp(-(c1 + c2) * .35, -.3, .45), clamp(rr - (c1 + c2) * q, -.6, .85), pf); if (r) D.multiply(R.makeRotationX(r)); this.put('sapato', D, L.shoe); }
    C.multiplyMatrices(A, R.makeRotationX(lean)); if (lean > .15) C.multiply(T.makeTranslation(0, -.03 * (lean - .15), -.06 * (lean - .15))); // o casaco cobre sempre o cós das calças
    if (tw) C.multiply(R.makeRotationY(tw)); if (inc || rolo) C.multiply(R.makeRotationZ(rolo - inc * 1.5)); l[n + 'tronco'].put(C, L.top, dois); this.zona(p, 'corpo', C, 0, .06, Q.oz * .5, 0, Q.oy - .04, Q.oz, (Q.ox + .025) * k);
    let gv = null; if (rec) { // recarregar: a pistola vem ao peito, a mão esquerda vai ao cinto buscar o carregador, mete-o por baixo e puxa a corrediça
      const S = Math.sin(p.h), K = Math.cos(p.h), w = sm(0, .1, rec) * (1 - sm(.93, 1, rec)), bate = Math.max(0, 1 - Math.abs(rec - .62) / .06) * .025, pt = (x, y, z) => P3.set(x, y, z).applyMatrix4(C).toArray(), g = pt(-.07, Q.oy - .03 + bate, Q.oz + .37), base = [.0, -.13, -.03], K7 = [[0, [0, -.03, 0]], [.14, base], [.3, 0], [.42, 0], [.56, base], [.62, [0, -.05, 0]], [.74, [.02, .09, .03]], [.86, [.02, .09, -.07]], [1, [.03, -.03, .02]]], cinto = pt(Q.ox + .02, .1, .13);
      const lug = q => q ? [g[0] + K * q[0] + S * q[2], g[1] + q[1], g[2] - S * q[0] + K * q[2]] : cinto; let i = 0; while (i < K7.length - 2 && rec > K7[i + 1][0]) i++; const u = sm(K7[i][0], K7[i + 1][0], rec), a = lug(K7[i][1]), b = lug(K7[i + 1][1]), e = a.map((q, j) => lerp(q, b[j], u)); const v = .42; gv = [S * Math.cos(v), Math.sin(v), K * Math.cos(v)];
      maos[-1] = { alvo: g, w, polo: [-.6, -.8, -.2] }; maos[1] = { alvo: e, w, polo: [.8, -.6, -.3] }; if (rec > .36 && rec < .62) { B.makeRotationY(p.h).multiply(R.makeRotationX(-v)).setPosition(e[0], e[1] + .05, e[2]); this.put('pente', B, BRANCO); }
    } else if (pist) { // pistola à frente dos olhos, com as duas mãos
      const v = (p.mira || 0) + .13 * (p.coice || 0), cv = Math.cos(v), S = Math.sin(p.h), K = Math.cos(p.h), d = gv = [S * cv, Math.sin(v), K * cv], o = P3.set(0, Q.oy + .1, Q.oz).applyMatrix4(C), g = [o.x, o.y, o.z].map((q, i) => q + (d[i] * (.5 - .05 * (p.coice || 0)) + (i === 0 ? -K : i === 2 ? S : 0) * .04) * k), w = sm(0, .13, p.poseT) * (ro && ro < .5 ? 1 - sm(0, .12, ro) : 1);
      maos[-1] = { alvo: g, w, polo: [-.6, -.8, -.1] }; maos[1] = { alvo: [g[0] + (K * .045 + d[0] * .02) * k, g[1] - .035 * k, g[2] + (-S * .045 + d[2] * .02) * k], w, polo: [.8, -.8, -.1] }; }
    const u = .28 * Q.br, v = .235 * Q.br, m = Q.lm; for (const [x, a0, e0, za, fa0, d] of [[-Q.ox, a1, e1, z1, f1, some], [Q.ox, a2, e2, z2, f2, 0]]) {
      const g = Math.sign(x), H = maos[g]; let a = a0, e = e0, z = g * (sx + .09 + za), fa = fa0; if (H?.w > 0 && H.alvo) { const [A2, Z2, E2, F2] = braco(C, [x, Q.oy, Q.oz], u, v + .085 * Q.mao, H.local ? P3.set(...H.local).applyMatrix4(C).toArray() : H.alvo, H.polo); a = lerp(a, A2, H.w); z = lerp(z, Z2, H.w); e = lerp(e, E2, H.w); fa = lerp(fa, g * F2, H.w); } if (L.slv) { this.limb('manga', C, x, Q.oy, Q.oz, a, z, u, .06 * m, L.top, D); this.limb('punho', D, 0, -u, 0, e, g * fa, v, .048 * m, L.top, R1); } else { this.limb('braco', C, x, Q.oy, Q.oz, a, z, u, .05 * m, L.skin, D); this.put('curta', S.multiplyMatrices(D, B.makeScale(.062 * m, u, .062 * m)), L.top); this.limb('antebraco', D, 0, -u, 0, e, g * fa, v, .044 * m, L.skin, R1); }
      this.zona(p, 'corpo', R1, 0, 0, 0, 0, -v, 0, .05 * k);
      if (g < 0 && (pist || rec || p.arma && !(p.comeT > 0) && !p.nada && st !== 'swim' && st !== 'monta' && st !== 'volante' && st !== 'passa' && st !== 'sit' && st !== 'ride' && !p.agarra)) { S.multiplyMatrices(R1, T.makeTranslation(0, -v - .058 * Q.mao, .02)); if (gv && (rec ? rec > .05 && rec < .96 : p.poseT > .07 && !(ro > .06 && ro < .5))) { const E = S.elements, [X, Y, Z] = gv, K = Math.cos(p.h), H = Math.sin(p.h), cv = Math.hypot(X, Z); B.set(K, -H * Y, X, E[12], 0, cv, Y, E[13], -H, -K * Y, Z, E[14], 0, 0, 0, 1); } else B.copy(S).multiply(R.makeRotationX(1.05)); this.put('pistola', B, BRANCO); }
      if (d) continue; S.multiplyMatrices(R1, T.makeTranslation(0, -v, 0)).multiply(B.makeScale(Q.mao * (g > 0 ? -1 : 1) * (1 + .15 * rb), Q.mao * (1 - .4 * Math.max(rb * .9, p.air ? .45 : 0, bx * .54, pist || g < 0 && p.arma ? 1 : 0)), Q.mao)); l[perto ? 'mao' : 'luva'].put(S, L.skin); if (baston && x > 0) { const E = S.elements, X = E[12], Y = E[13] - .06, Z = E[14]; B.makeRotationY(p.h).setPosition(X, Y, Z).multiply(R.makeScale(1, Math.max(.2, Y - p.y - .02), 1)); l.bengala.put(B, BRANCO); } }
    D.multiplyMatrices(C, T.makeTranslation(0, Q.py, Q.pz)); if (rb > 0 || p.air || bx > 0) D.multiply(R.makeRotationY(-(tw + pel) * .85)); if (olha) D.multiply(R.makeRotationY(olha)); if (rolo) D.multiply(R.makeRotationZ(-rolo * .7)); if (nod + lean * .8 * rb) D.multiply(R.makeRotationX(nod - lean * .8 * rb)); l[n + (perto ? 'perto' : 'longe')].put(D, L.skin, L.hair || L.barba || CINZA); if (!Q.cab) { const g = l[n + 'perto'].m.geometry; g.computeBoundingBox(); const b = g.boundingBox; Q.cab = [b.max.y - .13, clamp((b.min.z + b.max.z) / 2 - .02, .02, .12)]; } this.zona(p, 'cabeca', D, 0, .05, Q.cab[1], 0, Q.cab[0], Q.cab[1], .142 * k);
    if (L.hat) { const [w, h, f, y, z] = Q.chapeu; D.multiply(T.makeTranslation(0, y, z)).multiply(B.makeScale(w, h, f)); l[L.boina ? 'boina' : 'bone'].put(D, L.hat); }
  }
}
const R1 = M(), DOIS = new THREE.Color(), CINZA = new THREE.Color(0x4a4038);
const c3 = h => new THREE.Color(h), SK = [0xe8b894, 0xd9a27c, 0xc78c64, 0xf0c6a4, 0xa8714c, 0x7a4c32].map(c3), HR = [0x2a1d16, 0x46301f, 0x1a1512, 0x6b4a2c, 0x8c8a86, 0xc9c5bd, 0xa8783c].map(c3), TOP = [0xd8d3c6, 0x33475c, 0x6e2f2c, 0x46584a, 0xa88544, 0x4c4f54, 0x9a5f45, 0x758a99, 0x25282c, 0x8d6a70, 0x5a5064, 0x7d7a5c].map(c3), LEG = [0x2b3646, 0x37383b, 0x62564a, 0x202226, 0x4b566a, 0x7d715f].map(c3);
// quem anda na vila: [tipo, peso, idoso, mulher]
const POVO = [['homem', 5, 0, 0], ['nelo', 2, 0, 0], ['rapaz', 4, 0, 0], ['mecanico', 3, 0, 0], ['esguio', 2, 0, 0], ['velhote', 4, 1, 0], ['mulher', 6, 0, 1], ['lidia', 4, 0, 1], ['vizinha', 4, 1, 1], ['avo', 3, 1, 1]], SOMA = POVO.reduce((s, p) => s + p[1], 0);
// o mesmo número dá sempre a mesma pessoa: é o que se manda aos outros jogadores
export function randomLook(o = {}, sem = 1 + Math.random() * 999999 | 0) {
  const R = rng(sem / 1e6), pk = a => a[R() * a.length | 0]; let r = R() * SOMA, i = 0; while ((r -= POVO[i][1]) > 0) i++; const [tipo, , old, fem] = POVO[i], chapeu = tipo === 'velhote' ? .85 : tipo === 'homem' || tipo === 'esguio' ? .3 : 0;
  return Object.assign({ tipo, skin: SK[R() * (R() < .8 ? 4 : 6) | 0], hair: old ? HR[4 + (R() * 2 | 0)] : HR[R() * 4 | 0], top: pk(TOP), leg: pk(LEG), shoe: c3(pk([0x1d1a18, 0x4a3424, tipo === 'rapaz' ? 0xc9c4b6 : 0x2b241f])), slv: tipo === 'rapaz' || old || R() < .5, shorts: !fem && !old && R() < .15, hat: R() < chapeu ? c3(pk([0x35322e, 0x4d4236, 0x2b3646])) : null, boina: old || R() < .5, vest: null, fat: .94 + R() * .14 }, o);
}
export const LOOK = (o) => { const r = { tipo: 'homem', shoe: c3(0x1d1a18), slv: true, fat: 1 }; for (const k in o) r[k] = typeof o[k] === 'number' && k !== 'fat' ? c3(o[k]) : o[k]; return r; };
let ID = 0;
export class Person {
  constructor(x, z, look, o = {}) { const sem = look ? 0 : o.sem || 1 + Math.random() * 999999 | 0; Object.assign(this, { sem, x, z, y: 0, h: rnd(TAU), look: look || randomLook({}, sem), t: rnd(10), id: ++ID, phase: rnd(6), anim: 0, pose: null, poseT: 0, punch: 0, hp: 60, vx: 0, vz: 0, vy: 0, say: null, scale: look ? rnd(.95, 1.05) : .95 + (sem % 101) / 1000 }, o); }
  tick(dt) { this.t += dt; this.poseT += dt; this.phase += dt * cadencia(this.anim, this.baixa > .5) * (this.re || 1); if (this.punch > 0) this.punch -= dt; if (this.kick > 0) this.kick -= dt; }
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
