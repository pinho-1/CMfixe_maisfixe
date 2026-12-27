import { THREE, clamp, damp } from './util.js';
import { sm } from './movimento.js';

// Portas de estabelecimentos por onde se passa a pé. Quem chega estende o braço, empurra a folha pelo puxador e ela roda com o avanço do corpo;
// larga-a ao passar e a porta volta sozinha, a baloiçar um pouco. A correr, abre-se com o ombro.
// Para usar noutra casa: new PortaDupla(a, c, z, folhas) nas medidas da casa (a e c são os lados do vão, z o plano da porta) e chamar passo() a cada instante.
// folhas: dois THREE.Group com o eixo na dobradiça, s = 1 à esquerda de quem olha da rua e s = -1 à direita, l é a largura e puxa a distância do puxador à dobradiça.
const V = new THREE.Vector3(), ALCANCE = .76, CORPO = .3;
export class PortaDupla {
  constructor(a, c, z, folhas) { Object.assign(this, { a, c, z, m: (a + c) / 2, folhas }); for (const f of folhas) { f.ang = 0; f.vel = 0; } }
  // gente: [{ p: pessoa, x, z }] nas medidas da casa. som(nome, volume)
  passo(dt, gente, som) {
    const alvo = this.folhas.map(() => 0), presa = this.folhas.map(() => false); let trava = 99;
    for (const { p, x, z, eu } of gente) {
      const d = z - this.z, lado = p.ladoPorta && p.ladoPorta.q === this ? p.ladoPorta.l : Math.sign(d) || 1, dist = d * lado; // lado de onde veio: 1 rua, -1 dentro
      if (x < this.a - .15 || x > this.c + .15 || dist > 1.25 || dist < -1) { if (p.ladoPorta?.q === this) p.ladoPorta = null; continue; }
      if (!p.ladoPorta) p.ladoPorta = { q: this, l: lado }; const anda = p.anim > .35, corre = p.anim > 4.7, livre = !p.air && !p.rola && !(p.pose && p.pose !== 'aim') && !(p.arma && p.pose === 'aim') && !(p.recarga > 0) && !(p.comeT > 0), maos = [];
      this.folhas.forEach((f, i) => {
        if (f.s > 0 ? x > this.m + .27 : x < this.m - .27) return; const mao = livre && anda && (f.s > 0 ? x < this.m + .17 : x > this.m - .17), av = (mao ? ALCANCE : CORPO) - dist;   // quanto já avançou contra a folha
        if (av > 0 && (anda || dist < CORPO)) { const t = Math.asin(clamp(av / (f.puxa + .02), 0, .995)) * -lado; if (Math.abs(t) > Math.abs(alvo[i])) alvo[i] = t; presa[i] = true; if (!f.tocou) { f.tocou = 1; som('door', corre ? .9 : .5); if (corre) som('hit', .25); } if (eu && Math.abs(f.ang) < 1.15 && dist > -.1) trava = Math.min(trava, corre ? 4.4 : 2.2); }
        if (!mao || dist < -.15) return; const w = (1 - sm(.8, 1.24, dist)) * (1 - sm(.95, 1.3, Math.abs(f.ang))); if (w < .01) return;
        V.set(f.s * f.puxa, 1.1 + (corre ? .16 : 0), .06 * lado); f.localToWorld(V); const lat = (V.x - p.x) * Math.cos(p.h) - (V.z - p.z) * Math.sin(p.h); maos.push({ lat, alvo: V.toArray(), w, f });
      });
      // a folha do lado esquerdo do corpo com a mão esquerda, a outra com a direita; só uma folha, a mão que estiver mais a jeito
      maos.sort((q, r) => q.lat - r.lat); const e = (1 - sm(.35, .9, dist)) * sm(-.4, -.1, dist), M = maos.map((m, i) => ({ g: maos.length > 1 ? (i ? 1 : -1) : m.lat > .02 ? 1 : -1, alvo: m.alvo, w: corre ? Math.min(1, m.w * 1.2) : m.w, polo: [(maos.length > 1 ? (i ? 1 : -1) : m.lat > .02 ? 1 : -1) * .8, -.55, -.5], empurra: (corre ? .85 : .4) * e / maos.length }));
      if (M.length) { p.agarra = M[0]; p.agarra2 = M[1] || null; p.agarraPorta = this; } else this.solta(p);
    }
    this.folhas.forEach((f, i) => {
      if (presa[i]) { const n = damp(f.ang, Math.sign(alvo[i]) === Math.sign(f.ang) || Math.abs(f.ang) < .3 ? (Math.abs(alvo[i]) > Math.abs(f.ang) ? alvo[i] : f.ang) : f.ang, 22, dt); f.vel = (n - f.ang) / Math.max(dt, .001); f.ang = n; }
      else { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let k = 0; k < n; k++) { f.vel += (-15 * f.ang - 4.6 * f.vel) * h; f.ang += f.vel * h; } if (f.tocou && Math.abs(f.ang) < .02 && Math.abs(f.vel) < .12) { f.ang = f.vel = 0; f.tocou = 0; som('door', .18); } }
      f.ang = clamp(f.ang, -1.52, 1.52); f.rotation.y = -f.s * f.ang;   // ang negativo abre para dentro
    });
    this.trava = trava;
  }
  solta(p) { if (p.agarraPorta === this) { p.agarra = p.agarra2 = p.agarraPorta = null; } }
}

// Porta de uma folha só, que se abre com E: a mão vai à maçaneta, roda-a e empurra. Abre para o lado contrário ao de quem a abre.
export class PortaSimples {
  constructor(folha, puxa) { this.f = folha; this.puxa = puxa; this.pa = 0; this.pq = 0; this.dir = 1; this.t = 0; }
  // lado: de que lado está a pessoa, 1 à frente e -1 atrás
  // ponto: onde a pessoa se deve chegar para alcançar a maçaneta (opcional)
  mexe(p, lado, ponto) { const abre = !this.pq; if (abre && Math.abs(this.pa) < .05) this.dir = lado; this.g = { p, t: 0, lado, abre, ponto }; }
  passo(dt, som) {
    const g = this.g; if (g) {
      g.t += dt; const p = g.p, T = 1; if (g.ponto && g.t < .34 && Math.hypot(g.ponto[0] - p.x, g.ponto[1] - p.z) < 1) { p.x = damp(p.x, g.ponto[0], 9, dt); p.z = damp(p.z, g.ponto[1], 9, dt); } if (!g.feito && g.t > .3) { g.feito = 1; this.pq = g.abre ? 1 : 0; som('door'); }
      this.f.localToWorld(V.set(this.puxa, 1.02, .07 * g.lado)); const longe = Math.hypot(V.x - p.x, V.z - p.z), w = sm(0, .24, g.t) * (1 - sm(.6, T, g.t)) * (1 - sm(.92, 1.25, longe)), lat = (V.x - p.x) * Math.cos(p.h) - (V.z - p.z) * Math.sin(p.h);
      g.m ??= lat > 0 ? 1 : -1; if (w > .01 && !p.air && !p.rola) { p.agarra = { g: g.m, alvo: V.toArray(), w, polo: [g.m * .8, -.5, -.6], empurra: .15 * sm(.05, .24, g.t) * (1 - sm(.6, T, g.t)) + .6 * sm(.3, .5, g.t) * (1 - sm(.6, T, g.t)) }; p.agarraPorta = this; } else if (p.agarraPorta === this) p.agarra = p.agarraPorta = null;
      if (g.t > T || p.pose === 'down') { this.pq = g.feito ? this.pq : +!g.abre; if (p.agarraPorta === this) p.agarra = p.agarraPorta = null; this.g = null; }
    }
    this.pa = damp(this.pa, this.pq, this.pq ? 4.6 : 7, dt); if (this.pa < .003) this.pa = 0; this.f.rotation.y = this.dir * this.pa * 1.5;
  }
}

