// A água: andar na parte baixa, nadar, mergulhar com o fôlego contado, cair lá de cima, sair para a margem ou para o pontão, e os carros que lá vão parar.
// Serve a albufeira do Caia, a bacia do descarregador e as piscinas da vila (nessas, que são baixas, só se nada à superfície).
import { THREE, clamp, lerp, damp, wrap, rnd, dist } from './util.js';
import { C as CAIA } from './caia.js';

const PE = 1.3, FOLEGO = 34;                                                            // profundidade em que se perde o pé; segundos debaixo de água
const COR = new THREE.Color(0x1b4a4d), FUNDA = new THREE.Color(0x0b2529), NOITE = new THREE.Color(0x04090b);
export const onda = (x, z, t) => .038 * Math.sin(x * .7 + z * .5 - t * 1.5) + .022 * Math.sin(x * 1.3 - z * .9 + t * 1.1);
// a água neste ponto: { y, fundo } ou null; nas piscinas não há fundo para onde mergulhar
export function acha(w, x, z) {
  const a = CAIA.on && (x < w.x0 || CAIA.leste.em(x, z)) ? CAIA.agua(x, z) : null; if (a) return a;
  const s = w.swim.find(s => Math.abs(s.P[0][0] - x) < 70 && Math.abs(s.P[0][1] - z) < 70 && w.inPoly(x, z, s.P)); return s ? { y: s.y, fundo: null } : null;
}

// ---------- argolas que abrem à superfície, gotas e bolhas
class Aneis {
  constructor(cena) { const g = new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), m = this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 48); m.frustumCulled = false; m.renderOrder = 6; m.count = 0; m.setColorAt(0, new THREE.Color()); cena.add(m); this.L = []; this.M = new THREE.Matrix4(); this.C = new THREE.Color(); }
  poe(x, y, z, r = 1, vida = 1.4) { if (this.L.length > 47) this.L.shift(); this.L.push({ x, y: y + .015, z, r, vida, t: 0 }); }
  passo(dt, claro) { const m = this.m; this.L = this.L.filter(a => (a.t += dt) < a.vida); this.L.forEach((a, i) => { const u = a.t / a.vida, r = .12 + a.r * Math.sqrt(u); m.setMatrixAt(i, this.M.makeScale(r, 1, r).setPosition(a.x, a.y, a.z)); m.setColorAt(i, this.C.setScalar((1 - u) ** 1.6 * claro)); }); m.count = this.L.length; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
}
const aneis = G => G.aneis ||= new Aneis(G.scene);
export function espirra(G, x, y, z, f = 1) { const n = Math.min(70, 10 + f * 9 | 0); for (let i = 0; i < n; i++) { const v = 1 + Math.min(f, 5) * .55; G.smoke.emit({ x: x + rnd(-.25, .25), y: y + .08, z: z + rnd(-.25, .25), vx: rnd(-1, 1) * v, vy: rnd(.8, 1.9) * v, vz: rnd(-1, 1) * v, g: 9, life: rnd(.4, 1), s: .1 + rnd(0, .12), r: .9, gg: .96, b: 1, a: .75 }); } for (let i = 0; i < 1 + Math.min(3, f); i++) aneis(G).poe(x, y, z, .9 + f * .35 + i * .5, 1.1 + i * .35); }
const bolhas = (G, P, n, y = P.y + .1) => { for (let i = 0; i < n; i++) G.smoke.emit({ x: P.x + Math.sin(P.h) * .5 + rnd(-.12, .12), y, z: P.z + Math.cos(P.h) * .5 + rnd(-.12, .12), vx: rnd(-.12, .12), vy: rnd(.5, 1), vz: rnd(-.12, .12), g: -.6, life: rnd(.6, 1.4), s: .035 + rnd(0, .04), r: .8, gg: .95, b: 1, a: .7 }); };

// ---------- quem anda: entra e sai da água. Devolve a água em que está, se não tiver pé (ou se for piscina)
export function molha(G, dt) {
  const P = G.P, w = G.w, a = acha(w, P.x, P.z), chao = a && a.fundo !== null ? w.H(P.x, P.z, P.y) : 0, prof = !a ? 0 : a.fundo === null ? 9 : a.y - chao; P.vau = 0; P.chaoA = chao;
  if (P.ar === undefined) P.ar = 1; if (!P.sub && !G.afunda) { P.ar = Math.min(1, P.ar + dt / 3.2); P.afoga = 0; }
  const tem = a && (a.fundo === null ? P.y < a.y + .2 : P.nada ? prof > PE - .14 || P.sub : prof > PE && P.y < a.y - (P.air ? .5 : PE - .08));
  if (tem && !P.nada) {
    const v = Math.max(0, -(P.vy || 0)); P.nada = 1; P.air = 0; P.prep = P.cai = 0; P.sub = 0; P.mv = 0; G.snd.sfx('agua', clamp(.5 + v * .12, .5, 1.6)); espirra(G, P.x, a.y, P.z, 1 + v * .55);
    if (a.fundo !== null) { if (P.y < a.y - 1.7) { P.sub = 1; P.y = Math.max(P.y, chao + .4); } else if (v > 3.4) { P.sub = 1; P.mv = -Math.min(7.5, v * .62); P.y = a.y - .45; } if (v > 19) { G.hurt((v - 19) * 3.2); G.bubble('Ai! Que chapa!'); } } P.vy = 0;
  } else if (!tem && P.nada) { P.nada = P.sub = 0; P.picada = 0; if (P.pose === 'swim') P.setPose(null); if (a) P.y = chao; }
  if (a && !P.nada && a.fundo !== null && P.y < a.y - .04) { // com pé: a água prende as pernas
    if (P.air) { if (P.y < a.y - .1 && !P.molhou) { P.molhou = 1; espirra(G, P.x, a.y, P.z, .6 + Math.max(0, -P.vy) * .3); G.snd.sfx('agua', .7); } } else P.molhou = 0;
    P.vau = clamp((a.y - P.y) / PE, 0, 1); if (P.anim > .4 && (P.vauT = (P.vauT || 0) - dt * P.anim) < 0) { P.vauT = .75; aneis(G).poe(P.x, a.y, P.z, .5 + P.anim * .16, 1); if (P.anim > 1.4) { espirra(G, P.x, a.y, P.z, .1); } G.snd.sfx('agua', .16 + P.anim * .03); }
  } else if (!a) P.molhou = 0;
  return P.nada ? a : null;
}
export const trava = P => lerp(1, .42, P.vau || 0);
// ---------- a nadar. a: a água; m: quanto se carrega; fy: para a frente (+) ou para trás
export function nada(G, dt, a, m, fy, run) {
  const P = G.P, K = G.keys, desce = !G.busy && (K.has('ControlLeft') || K.has('ControlRight')), sobe = !G.busy && K.has('Space'), t = G.time; P.agacha = P.prep = P.cai = 0;
  if (!P.sub && desce && a.fundo !== null && a.y - P.chaoA > 1.5) { P.sub = 1; P.mv = -1.5; P.y = Math.min(P.y, a.y - .5); if (P.pose !== 'swim') P.y = a.y - .5; G.snd.sfx('agua', .6); espirra(G, P.x, a.y, P.z, .4); }
  if (P.sub) {
    P.setPose('swim'); const sp = Math.hypot(P.vx, P.vz), alvo = (desce ? -1.7 : 0) + (sobe ? 2.1 : 0) + (m > .1 && !desce && !sobe ? -Math.sin(clamp(G.camPitch - .16, -1, 1)) * sp * 1.25 * Math.sign(fy || 1) : m > .1 || desce || sobe ? 0 : .3);
    P.mv = damp(P.mv, alvo, P.mv < -2.2 ? 1.6 : 3.2, dt); P.y += P.mv * dt; const fundo = P.chaoA + .32; if (P.y < fundo) { P.y = fundo; if (P.mv < 0) P.mv = 0; } P.picada = damp(P.picada || 0, clamp(-P.mv * .34, -.75, .85), 5, dt);
    P.ar -= dt / FOLEGO * (run && m > .1 ? 1.6 : 1); if (Math.random() < dt * (P.ar < .3 ? 9 : 3.5)) bolhas(G, P, 1 + (P.mv < -2 ? 4 : 0)); if (P.y > a.y - .42 && P.mv > -.2 && !desce) { P.sub = 0; P.picada = 0; G.snd.sfx('agua', .55); espirra(G, P.x, a.y, P.z, .5); if (P.ar < .45) G.snd.noise(.5, 1500, .16, 'bandpass'); }
  } else {
    P.picada = damp(P.picada || 0, 0, 6, dt); P.setPose(m > .1 ? 'swim' : null); const o = a.fundo === null ? 0 : onda(P.x, P.z, t); P.y = damp(P.y, a.fundo === null || m > .1 ? a.y + o + (m > .1 ? a.fundo === null ? -.13 : .05 : -1.32) : Math.max(P.chaoA, a.y + o - 1.36), 5, dt);
    if (m > .1 && Math.random() < dt * (run ? 20 : 12)) G.smoke.emit({ x: P.x + rnd(-.4, .4), y: a.y + .05, z: P.z + rnd(-.4, .4), vx: rnd(-.7, .7), vy: rnd(.6, 1.7), vz: rnd(-.7, .7), g: 7, life: .5, s: .15, r: .92, gg: .98, b: 1, a: .8 }); if ((P.anT = (P.anT || 0) - dt) < 0) { P.anT = m > .1 ? run ? .3 : .42 : 1.1; aneis(G).poe(P.x - Math.sin(P.h) * (m > .1 ? .5 : 0), a.y, P.z - Math.cos(P.h) * (m > .1 ? .5 : 0), m > .1 ? 1.3 : .8, m > .1 ? 1.6 : 1.9); }
    if (m > .1 && P.poseT > .9) { P.poseT = .01; G.snd.sfx('agua', run ? .4 : .28); }
  }
  sufoca(G, dt);
}
function sufoca(G, dt) { const P = G.P; if (G.imortal) { P.ar = 1; return; } if (P.ar < .28 && !P.aviso) { P.aviso = 1; G.hud.toast('Estás a ficar sem ar. Sobe com Espaço.', 'bad'); } if (P.ar > .5) P.aviso = 0; if (P.ar <= 0) { P.ar = 0; if ((P.afoga = (P.afoga || 0) + dt) > .9) { P.afoga = 0; P.hp -= 11; P.hurtT = G.time; G.snd.sfx('hit', .5); bolhas(G, P, 8); } } }

// ---------- sair da água para um sítio mais alto: pontão, muro baixo ou laje
export function borda(G, a) {
  const P = G.P, w = G.w; if (!P.nada || P.sub || a.fundo === null) return null; const S = Math.sin(P.h), C = Math.cos(P.h);
  for (const e of w.escadasAgua || []) if (Math.hypot(e.x - P.x, e.z - P.z) < 1.25) return { x: e.tx, y: e.y, z: e.tz };
  for (const r of [.4, .65, .9, 1.15]) { const x = P.x + S * r, z = P.z + C * r, h = w.chao(x, z, a.y + 1.2); if (h > a.y + .06 && h < a.y + 1.15) { const X = x + S * .3, Z = z + C * .3, y = w.chao(X, Z, a.y + 1.2); if (y > a.y && y < a.y + 1.2 && !w.push(X, Z, .24, y + .3).n) return { x: X, y, z: Z }; } } return null;
}
export function trepaBorda(G, b) { const P = G.P; P.ica = { t: 0, x: P.x, y: P.y, z: P.z, b, de: P.pose === 'swim' ? 1.1 : 0 }; P.y -= P.ica.de; P.ica.y = P.y; P.vx = P.vz = 0; P.h = Math.atan2(b.x - P.x, b.z - P.z); P.setPose(null); G.snd.sfx('agua', .6); espirra(G, P.x, P.y + 1.3, P.z, .4); }
export function ica(G, dt) { const P = G.P, q = P.ica, b = q.b; q.t += dt / 1.05; const s = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, u = s(q.t / .72), v = s((q.t - .42) / .58); P.y = lerp(q.y, b.y, u); P.x = lerp(q.x, b.x, v); P.z = lerp(q.z, b.z, v); P.vx = P.vz = P.anim = 0; P.baixa = Math.sin(clamp(q.t, 0, 1) * Math.PI) * .9; if (Math.random() < dt * 22) G.smoke.emit({ x: P.x + rnd(-.2, .2), y: P.y + rnd(.2, 1.4), z: P.z + rnd(-.2, .2), vx: 0, vy: -.4, vz: 0, g: 8, life: .5, s: .05, r: .9, gg: .97, b: 1, a: .8 }); if (q.t >= 1) { P.ica = null; P.nada = P.sub = 0; P.air = 0; P.vy = 0; P.baixa = 0; P.y = b.y; } }

// ---------- olhos: a câmara fica toda por cima ou toda por baixo da superfície
export function olho(G, x, y, z) { const a = CAIA.on && (x < G.w.x0 || CAIA.leste.em(x, z)) ? CAIA.agua(x, z) : null, P = G.P, dentro = P.sub || G.afunda; if (!a) return y; if (dentro) return Math.max(Math.min(y, a.y - .3), a.fundo + .35); return Math.max(y, a.y + .28); }
export function vista(G, dt) {
  const c = G.cam, p = c.position, a = CAIA.on && (p.x < G.w.x0 || CAIA.leste.em(p.x, p.z)) && p.y < -1 ? CAIA.agua(p.x, p.z) : null, s = a && p.y < a.y - .02 ? 1 : 0, F = G.fog, n = G.nite || 0; aneis(G).passo(dt, .25 + .75 * (1 - n));
  if (s !== G.sobA) { G.sobA = s; G.dome.visible = !s; G.ovA ||= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'sobagua' })); G.ovA.classList.toggle('on', !!s); G.scene.background = s ? new THREE.Color() : null; if (G.snd.out && G.snd.abafa) G.snd.abafa(s); if (!s) { F.far = 1; } }
  if (!s) return; const f = clamp((a.y - p.y) / 9, 0, 1); F.color.copy(COR).lerp(FUNDA, f).lerp(NOITE, n * .85); G.scene.background.copy(F.color); F.near = .4; F.far = lerp(30, 17, f); if (c.far !== 60) { c.far = 60; c.updateProjectionMatrix(); }
}

// ---------- carros: boiam uns segundos com a frente a descer, o motor cala-se e vão ao fundo. Devolve a altura a que ficam, ou null se não há água que chegue
export function boia(v, dt, w, chao) {
  if (!CAIA.on || v.x > w.x0 && !CAIA.leste.em(v.x, v.z)) return null; const a = CAIA.agua(v.x, v.z); if (!a || v.y > a.y + .15) { if (!a) v.agua = 0; return null; } const prof = a.y - chao; if (prof < .35) return null;
  const k = Math.exp(-(prof > .9 ? 1.5 : .8) * dt); v.vx *= k; v.vz *= k; if (prof < .95) return null; if (!v.agua) { v.agua = .001; v.caiu = Math.max(0, -v.vy); } v.agua += dt; if (v.agua > 1.6) v.afogado = 1; const cheio = Math.max(0, v.agua - 5); return { y: Math.max(chao, a.y - .5 - cheio * .42 + onda(v.x, v.z, v.agua) * 1.4), nariz: clamp(v.agua * .035, 0, .2) * (cheio > 3 ? Math.max(0, 1 - (cheio - 3) * .2) : 1), fundo: a.y - chao, a };
}
// quem está dentro de um carro a afundar
export function preso(G, dt) {
  const v = G.dentro, P = G.P; let af = 0; for (const c of G.cars) { if (!c.agua) continue; const a = CAIA.agua(c.x, c.z); if (!a) continue; if (!c.splash) { c.splash = 1; for (const s of [-1, 0, 1]) espirra(G, c.x + Math.sin(c.h) * s * 1.4, a.y, c.z + Math.cos(c.h) * s * 1.4, 4); G.snd.sfx('agua', 1.6); if (c === v) G.hud.toast('O carro está a meter água. Sai com F.', 'bad'); } if (c.agua > 3 && c.agua < 26 && Math.random() < dt * 14) G.smoke.emit({ x: c.x + rnd(-.8, .8), y: Math.min(a.y, c.y + 1.2), z: c.z + rnd(-1, 1), vx: rnd(-.1, .1), vy: .9, vz: rnd(-.1, .1), g: -.4, life: 1, s: .1, r: .85, gg: .95, b: 1, a: .6 }); if (c === v && c.y + 1.25 < a.y) af = 1; }
  G.afunda = af; if (af) { P.ar = (P.ar ?? 1) - dt / FOLEGO; sufoca(G, dt); } else if (v) P.ar = Math.min(1, (P.ar ?? 1) + dt / 3.2);
}
