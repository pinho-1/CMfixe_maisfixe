// A mala dos carros: abre-se com E por trás do carro e troca-se de coisas entre ela e o inventário, a arrastar ou com um toque.
// v.ml: o que lá está, com o mesmo feitio do inventário ([objeto, quantos] ou null por lugar). v.mala: a tampa, { a: abertura 0 a 1, to: 1 aberta }.
// Nos carros comprados fica gravado com o carro (garagem.js); nos outros dura enquanto o carro andar por ali.
import { TYPES, medeMala } from './vehicles.js';
import { ITENS, LUGARES, cheio } from './inventario.js';
import { conduz } from './garagem.js';
import { clamp, damp } from './util.js';
import { virado } from './pneus.js';

const CABEM = { nismo: 4, m4gts: 6, f458: 3, huracan: 2, sf90: 2, veyron: 1, wrangler: 6, landcruiser: 14, x6: 11, range: 13, cayenne: 13, g63: 13, z350: 4, impreza: 7, evo: 7, rx7: 4, mustang: 7, skyline: 7, m4: 7, supra: 5, grilo: 4, sardinha: 6, lebre: 6, falcao: 4, aguia: 3, raposa: 8, taxi: 8, guarda: 8, lobo: 10, cegonha: 10, javali: 12, ceifeira: 12, carrinha: 16, master: 20, bm118: 7, panda: 6, corsa: 6, classea: 7, serie3: 8, a4: 9, gtr: 5, porsche: 3, urus: 12, ferrari: 3, mclaren: 3, lambo: 2, f40: 2, bugatti: 1, p206: 6, punto: 6, golf4: 7, saxo: 5, ibiza: 6, fiesta: 6, c2cv: 5, uno: 5, classec: 9, passat: 11, serie5: 10, a6: 10, golf7: 7, focus: 7, octavia: 11 };
export const espaco = t => CABEM[t] || 0;
export const abreMala = (t, L) => Array.from({ length: espaco(t) }, (_, i) => { const q = Array.isArray(L) ? L[i] : null; return Array.isArray(q) && Object.hasOwn(ITENS, q[0]) && q[1] >= 1 ? [q[0], Math.min(cheio(q[0]), q[1] | 0)] : null; });
export const temCoisas = v => !!v?.ml?.some(Boolean);
export const mexeTampa = (v, dt) => { const m = v.mala; if (!m) return; m.a = clamp(m.a + (m.to ? 2.1 : -2.8) * dt, 0, 1); if (!m.to && m.a <= 0) v.mala = null; };

// de e para: listas; i e j: lugares. inv: a lista que é o inventário, onde só há um monte de cada coisa. Devolve true se alguma coisa mudou
export function passa(de, i, para, j, inv, n) {
  const q = de[i]; if (!q || de === para && i === j) return false; const [id] = q, max = cheio(id); n = Math.min(n ?? q[1], q[1]); const junta = k => { const c = Math.min(n, max - para[k][1]); if (c < 1) return false; para[k][1] += c; if ((q[1] -= c) < 1) de[i] = null; return true; };
  const ja = para === inv && de !== inv ? para.findIndex(o => o?.[0] === id) : -1; if (ja >= 0) return junta(ja);
  if (j === undefined) { j = para.findIndex(o => o?.[0] === id && o[1] < max); if (j < 0) j = para.indexOf(null); if (j < 0) return false; }
  const o = para[j]; if (!o) { if (n < q[1]) { if (para === inv && de === inv) return false; para[j] = [id, n]; q[1] -= n; } else { para[j] = q; de[i] = null; } return true; }
  if (o[0] === id) return junta(j); if (n < q[1] || de === inv && para !== inv && inv.some((x, k) => k !== i && x?.[0] === o[0])) return false; para[j] = q; de[i] = o; return true;
}

const el = (n, c, t, p) => { const e = document.createElement(n); if (c) e.className = c; if (t !== undefined) e.textContent = t; if (p) p.append(e); return e; };
export class Malas {
  constructor(G) { this.G = G; this.v = null; this.d = null; }
  get aberto() { return !!this.v; }
  // o carro que tenho à frente, se estou por trás dele
  atras() {
    const { G } = this, P = G.P; let b = null, bd = 1.35; for (const v of [...G.cars, ...G.online.cars]) { if (Math.abs(v.x - P.x) > 5 || Math.abs(v.z - P.z) > 5 || !espaco(v.type) || v.speed > .8 || v.hp <= 0 || Math.abs(v.y - P.y) > 1.4) continue; const S = Math.sin(v.h), C = Math.cos(v.h), dx = P.x - v.x, dz = P.z - v.z, f = dx * S + dz * C, l = Math.abs(dx * C - dz * S), d = TYPES[v.type].sec[0][0] - f; if (l > v.t.w / 2 + .1 || d < -.3 || d > bd) continue; bd = d; b = v; } return b;
  }
  interage(E) {
    const { G } = this, P = G.P; if (G.dentro || G.mont || P.nada || P.pose && P.pose !== 'aim') return '';
    for (const v of G.cars) if (virado(v) && Math.hypot(v.x - P.x, v.z - P.z) < 3.4) { if (E && !v.driver) { v.endireita = 1; P.h = Math.atan2(v.x - P.x, v.z - P.z); G.snd.sfx('crash', .25); } return v.driver ? '' : 'E: pôr o carro direito'; }
    let v = this.atras(); if (!v) return ''; if (v.fechado || v.ensaio) return 'Mala trancada'; if (E) { if (v.driver) G.hud.toast('Está alguém ao volante.'); else if (!conduz(v)) G.hud.toast(`A mala está trancada. Este carro é de ${v.dono[1]}.`, 'bad'); else this.abre(v); } return `E: abrir a mala${conduz(v) ? '   F: conduzir' : ''}`;
  }
  abre(v) {
    const { G } = this, P = G.P; if (v.rem) v = G.online.adota(v); G.desprende(v); v.ml = abreMala(v.type, v.ml); this.v = v; v.hand = 1; v.porta = null; v.mala = { a: v.mala?.a || 0, to: 1 }; G.slot = -1; G.weapon = 0; if (P.pose) P.setPose(null); P.vx = P.vz = P.anim = 0; P.baixo = 0; G.keys.clear(); G.tel?.fecha(true); document.exitPointerLock?.();
    const S = Math.sin(v.h), C = Math.cos(v.h), z = TYPES[v.type].sec[0][0] - .62, l = clamp((P.x - v.x) * C - (P.z - v.z) * S, -.3, .3), x = v.x + C * l + S * z, Z = v.z - S * l + C * z; if (!G.w.push(x, Z, .3).n) { P.x = x; P.z = Z; } P.h = v.h; this.t = 0; G.camYaw = v.h + .78; G.camPitch = .44; G.camIdle = 0; G.snd.sfx('mala'); this.monta(); document.body.classList.add('na-mala'); this.mostra();
  }
  // o armário de uma casa: a mesma troca de coisas, sem carro. ao: o que fazer quando se fecha
  abreArmario(nome, L, ao) { const { G } = this, P = G.P; this.v = { armario: 1, ml: L, t: { name: nome }, ao }; G.slot = -1; G.weapon = 0; P.vx = P.vz = P.anim = 0; G.keys.clear(); G.tel?.fecha(true); document.exitPointerLock?.(); G.snd.sfx('door'); this.monta(); document.body.classList.add('na-mala'); this.mostra(); }
  fecha() {
    const v = this.v, { G } = this; if (!v) return; this.v = null; this.solta(); if (v.mala) v.mala.to = 0; G.P.agarra = null; this.e.hidden = true; document.body.classList.remove('na-mala'); G.snd.sfx('door'); G.camIdle = 0; if (v.armario) v.ao?.(); else if (v.meu) v.meu.ma = v.ml.some(Boolean) ? v.ml : 0; else if (temCoisas(v)) v.guarda = 1; else v.guarda = 0; G.save();
    if (G.state === 'play' && !document.body.classList.contains('touch')) try { document.getElementById('c').requestPointerLock?.()?.catch?.(() => { }); } catch { }
  }
  passo(dt) {
    const { G } = this, P = G.P; for (const v of [...G.cars, ...G.online.cars]) mexeTampa(v, dt); for (const v of G.cars) if (v.endireita) { v.cp = damp(v.cp, 0, 4, dt); if (Math.abs(v.cp) < .02) { v.cp = v.cw = v.endireita = 0; v.wake = 1; G.snd.sfx('crash', .3); } }
    const v = this.v; if (!v) return; if (v.armario) { if (P.pose === 'down' || P.hp <= 0 || G.time - (P.hurtT ?? -9) < .2 || G.state !== 'play') this.fecha(); return; } if (!G.cars.includes(v) || v.speed > 1.5 || v.hp <= 0 || P.pose === 'down' || P.hp <= 0 || G.time - (P.hurtT ?? -9) < .2 || G.state !== 'play') { this.fecha(); return; }
    // uma mão acompanha a tampa enquanto ela sobe e volta ao lado do corpo
    this.t += dt; const m = medeMala(v.t), a = v.mala.a, w = Math.min(1, this.t * 6) * (1 - clamp((a - .55) / .35, 0, 1)); if (w > .01) { const c = Math.cos(m.ang * m.curva(a)), s = Math.sin(m.ang * m.curva(a)), y0 = m.pega[0] - m.eixo[0], z0 = m.pega[1] - m.eixo[1], Y = m.eixo[0] + y0 * c - z0 * s, Z = m.eixo[1] + y0 * s + z0 * c, M = v.mat.elements; P.agarra = { g: -1, alvo: [0, 1, 2].map(i => M[i] * -.12 + M[4 + i] * Y + M[8 + i] * Z + M[12 + i]), w, polo: [-.7, -.6, -.3] }; } else P.agarra = null;
  }

  // ---------- menu
  monta() {
    if (this.e) return; const e = this.e = document.getElementById('mala'); this.p = ['inv', 'car'].map(k => { const p = el('section', 'ml-p ml-' + k, undefined, e), h = el('header', '', undefined, p), t = el('b', '', '', h), n = el('span', '', '', h), g = el('div', 'ml-g', undefined, p); return { p, t, n, g }; });
    const x = el('button', 'ml-x', '✕', this.p[1].p.firstChild); x.setAttribute('aria-label', 'Fechar'); x.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); this.fecha(); }); this.nota = el('div', 'ml-nota', '', e); this.fant = el('div', 'ml-fant', undefined, e); this.fant.hidden = true;
    e.addEventListener('pointerdown', v => this.pega(v)); addEventListener('pointermove', v => this.arrasta(v)); addEventListener('pointerup', v => this.larga(v)); addEventListener('pointercancel', () => this.solta()); e.addEventListener('contextmenu', v => v.preventDefault());
  }
  lista(k) { return k ? this.v.ml : this.G.mochila; }
  mostra() {
    const { G, v } = this; this.e.hidden = false; const T = document.body.classList.contains('touch'); this.nota.textContent = T ? 'Arrasta de um lado para o outro, ou toca para passar logo.' : 'Arrasta de um lado para o outro, ou clica para passar logo. Shift leva metade. E ou Q para fechar.';
    [0, 1].forEach(k => { const L = this.lista(k), p = this.p[k]; p.t.textContent = k ? v.armario ? v.t.name : `Mala, ${v.t.name}` : 'Inventário'; p.n.textContent = `${L.filter(Boolean).length} de ${k ? L.length : LUGARES}`; p.g.textContent = ''; L.forEach((q, i) => { const o = q && ITENS[q[0]], b = el('button', o ? '' : 'nada', undefined, p.g); b.type = 'button'; b.dataset.i = i; b.dataset.l = k; if (o) { b.innerHTML = G.luneta && o.iconeL || o.icone; el('small', '', o.nome, b); if (o.max !== 1) el('b', '', q[1], b); } b.setAttribute('aria-label', o ? `${o.nome}, ${q[1]}` : 'Lugar vazio'); }); });
  }
  sitio(e) { const b = e?.closest?.('[data-l]'); return b && this.e.contains(b) ? [+b.dataset.l, +b.dataset.i, b] : null; }
  pega(v) { if (!this.v || v.button > 0) return; v.preventDefault(); v.stopPropagation(); const s = this.sitio(v.target); if (!s || !this.lista(s[0])[s[1]]) return; try { v.target.releasePointerCapture?.(v.pointerId); } catch { } this.d = { id: v.pointerId, k: s[0], i: s[1], b: s[2], x: v.clientX, y: v.clientY, mex: 0, meio: v.shiftKey }; }
  arrasta(v) {
    const d = this.d; if (!d || v.pointerId !== d.id) return; if (!d.mex) { if (Math.hypot(v.clientX - d.x, v.clientY - d.y) < 7) return; d.mex = 1; const q = this.lista(d.k)[d.i]; this.fant.innerHTML = d.b.querySelector('svg').outerHTML; el('b', '', ITENS[q[0]].max === 1 ? '' : d.meio ? Math.ceil(q[1] / 2) : q[1], this.fant); this.fant.hidden = false; d.b.classList.add('sai'); this.G.snd.sfx('telTap'); }
    this.fant.style.transform = `translate(${v.clientX}px,${v.clientY}px)`; const s = this.sitio(document.elementFromPoint(v.clientX, v.clientY)); if (d.alvo !== s?.[2]) { d.alvo?.classList.remove('alvo'); d.alvo = s?.[2]; d.alvo?.classList.add('alvo'); }
  }
  larga(v) {
    const d = this.d; if (!d || v.pointerId !== d.id) return; const q = this.lista(d.k)[d.i], n = q && (d.meio || v.shiftKey) ? Math.ceil(q[1] / 2) : undefined; let ok = 0; if (!d.mex) ok = this.leva(d.k, d.i, n); else { const p = document.elementFromPoint(v.clientX, v.clientY), s = this.sitio(p), pn = this.p.findIndex(o => o.p.contains(p)); if (s) ok = s[0] === d.k && s[1] === d.i ? 2 : passa(this.lista(d.k), d.i, this.lista(s[0]), s[1], this.G.mochila, n); else if (pn >= 0 && pn !== d.k) ok = passa(this.lista(d.k), d.i, this.lista(pn), undefined, this.G.mochila, n); else ok = 2; } this.solta(); this.fim(ok);
  }
  leva(k, i, n) { return passa(this.lista(k), i, this.lista(1 - k), undefined, this.G.mochila, n); }
  fim(ok) { if (ok === 2) return; if (ok) { this.G.snd.sfx('ok', .5); this.mostra(); } else { this.G.snd.sfx('bad'); this.G.hud.toast('Não cabe aí.', 'bad'); } }
  solta() { const d = this.d; if (!d) return; d.b.classList.remove('sai'); d.alvo?.classList.remove('alvo'); this.fant.hidden = true; this.d = null; }
  tecla(k) { const c = /^Digit([1-8])$/.exec(k); if (['Escape', 'KeyE', 'KeyQ', 'KeyF', 'Backspace'].includes(k)) this.fecha(); else if (c && this.G.mochila[c[1] - 1]) this.fim(this.leva(0, c[1] - 1)); }
}
