import { Person } from './actors.js';
import { Vehicle, TYPES } from './vehicles.js';
import { liga, texto, codigo } from './rede.js';
import { THREE, clamp, damp, wrap, hash } from './util.js';
// Os outros jogadores da mesma sala: veem-se na vila e no mapa. Sem ligação, o jogo segue igual para uma pessoa.
// Cada um tem no seu computador o trânsito, os vizinhos e as missões; o que passa pela rede é só o que cada jogador está a fazer.
export const MAX_SALA = 12;
const CORES = ['#33d17a', '#4b9fff', '#ff6fae', '#b98cff', '#5fe3e0', '#ff5a4d', '#c8f06a', '#ffffff'], POSES = ['dance', 'aim', 'down', 'bench', 'swim', 'hands', 'talk'], num = v => typeof v === 'number' && isFinite(v), r2 = v => Math.round(v * 100) / 100;
export class Online {
  constructor(G) { this.G = G; this.list = []; this.cars = []; this.map = new Map(); this.t = 0; this.n = null; this.ti = 0; this.sala = null; this.nome = 'Jogador'; }
  // sala: { c: código, nome, pub }. O jogo começa logo e a ligação faz-se por trás
  async entra(sala) {
    const G = this.G; this.sala = { ...sala }; const falha = t => { this.sala = null; this.lig = null; this.sync([]); G.hud.toast(t, 'bad'); };
    const R = this.rede = await liga(); if (!R) return falha('Não deu para ligar à sala. Estás a jogar sozinho.');
    const tenta = async n => { try { this.lig = await R.entra(sala.c, L => this.sync(L), c => { this.lig = null; this.sync([]); if (c === 'not_permitted' || n > 4) falha('Perdeste a ligação à sala.'); else setTimeout(() => tenta(n + 1), 4000); }); G.hud.toast(`Sala ${this.sala.nome || sala.c.toUpperCase()}. ${sala.fixa ? 'Os outros jogadores aparecem no mapa.' : `Código para os amigos: ${sala.c.toUpperCase()}`}`, 'good'); } catch (e) { console.warn(e); if (n < 2 && e?.code !== 'not_permitted') setTimeout(() => tenta(n + 1), 3000); else falha('Não deu para ligar à sala. Estás a jogar sozinho.'); } }; await tenta(0);
  }
  say(t) { this.msg = { t: t.slice(0, 80), i: Date.now() }; }
  tiro() { this.ti = (this.ti + 1) % 1e6; }
  estado() {
    const G = this.G, P = G.P, v = G.veh, f = v || P, S = this.sala; return { x: r2(f.x), y: r2(f.y), z: r2(f.z), h: r2(wrap(f.h)), vx: r2(f.vx || 0), vz: r2(f.vz || 0), c: v ? v.type : null, cc: v ? v.col.getHex() : 0, p: v ? null : POSES.includes(P.pose) ? P.pose : null, f: (P.arma ? 1 : 0) + (P.baixo ? 2 : 0) + (P.air ? 4 : 0), r: P.rola ? r2(P.rola) : 0, mi: r2(P.mira || 0), ti: this.ti, n: this.nome, he: G.hero, of: G.outfit, cb: G.cabelo ?? -1, m: this.msg || null, sn: S.nome || '', pb: S.pub ? 1 : 0 };
  }
  sync(L) {
    const G = this.G, seen = new Set(), agora = performance.now(); for (const { id, s } of L) {
      if (!s || !num(s.x) || !num(s.z) || !num(s.h) || seen.size >= 30) continue; seen.add(id); const x = clamp(s.x, -1500, 1500), z = clamp(s.z, -1700, 1300); let o = this.map.get(id); if (o && o.bruto === s) continue;
      if (!o) { o = new Person(x, z, G.aspeto('nelo', 0, -1), { scale: 1 }); o.y = num(s.y) ? s.y : G.w.H(x, z); o.cor = CORES[Math.floor(hash(id.charCodeAt(0) + id.charCodeAt(1) * 7.3, id.charCodeAt(2) + id.charCodeAt(3) * 3.1) * CORES.length)]; o.novo = 1; this.map.set(id, o); } o.bruto = s;
      const nome = texto(s.n, 16) || 'Jogador'; if (o.tag !== nome) { o.tag = nome; if (o.novo) { o.novo = 0; o.ti = s.ti; G.hud.toast(nome + ' está na vila', 'good'); } }
      const lk = [s.he, s.of, s.cb].join(); if (lk !== o.lk) { o.lk = lk; o.look = G.aspeto(s.he, num(s.of) ? s.of | 0 : 0, num(s.cb) ? s.cb | 0 : -1); }
      o.to = { x, z, y: num(s.y) ? clamp(s.y, -200, 600) : null, h: s.h, vx: num(s.vx) ? clamp(s.vx, -70, 70) : 0, vz: num(s.vz) ? clamp(s.vz, -70, 70) : 0, t: agora };
      const ty = typeof s.c === 'string' && Object.hasOwn(TYPES, s.c) ? s.c : null, cc = num(s.cc) ? s.cc & 0xffffff : 0xffffff; if (ty !== o.ty) { o.ty = ty; o.car = ty ? new Vehicle(ty, x, z, s.h, G.w, cc) : null; if (o.car) o.car.driver = o; else { o.x = x; o.z = z; o.y = o.to.y ?? o.y; } } else if (o.car) o.car.col.set(cc);
      const F = num(s.f) ? s.f | 0 : 0; o.arma = !!(F & 1); o.baixo = !!(F & 2); if ((F & 4) && !o.air) { o.voo = 0; o.corre = o.anim > 3 ? 1 : 0; o.lado = 1; } o.air = F & 4 ? 1 : 0; if (num(s.r) && s.r > 0 && !o.rola && !(o.rolaF > agora)) { o.rola = clamp(s.r, .001, .99); o.rolaF = agora + 900; } o.miraA = num(s.mi) ? clamp(s.mi, -1.2, 1.2) : 0; o.poseA = POSES.includes(s.p) ? s.p : null;
      if (num(s.ti) && s.ti !== o.ti) { o.ti = s.ti; this.disparo(o); }
      const m = s.m; if (m && typeof m.t === 'string' && m.i !== o.mi) { o.mi = m.i; const t = texto(m.t, 80); if (t) o.say = { t, u: G.time + 5 }; }
      if (this.sala && !this.sala.fixa) { const n = texto(s.sn, 24); if (n && !this.sala.nome) this.sala.nome = n; if (s.pb === 1 && !this.sala.dono) this.sala.pub = true; } }
    for (const [k, o] of this.map) if (!seen.has(k)) { this.map.delete(k); G.hud.toast((o.tag || 'Um jogador') + ' saiu'); } this.list = [...this.map.values()]; this.cars = this.list.map(o => o.car).filter(Boolean); const n = this.list.length + 1; if (n !== this.n) { this.n = n; const e = document.getElementById('onl'); e.hidden = n < 2; e.textContent = n + ' na sala'; }
  }
  disparo(o) { const G = this.G, f = G.focus(), d = Math.hypot(o.x - f.x, o.z - f.z); if (d > 120 || G.state !== 'play') return; o.coice = 1; G.snd.sfx('tiro', clamp(1.1 - d / 90, .06, 1)); const S = Math.sin(o.h), C = Math.cos(o.h), p = { x: o.x + S * .62, y: o.y + 1.42, z: o.z + C * .62 }; G.glow.emit({ ...p, life: .05, s: .75, r: 1, gg: .8, b: .42 }); G.smoke.emit({ ...p, life: .5, s: .12, grow: .5, a: .3, vy: .4, r: .75, gg: .75, b: .75 }); }
  tick(dt) {
    if (!this.lig) return; const G = this.G, S = this.sala; if ((this.t -= dt) < 0) { this.t = .1; const e = this.estado(), k = JSON.stringify(e); if (k !== this.ult || (this.par = (this.par || 0) + 1) > 15) { this.ult = k; this.par = 0; this.lig.envia(e); } }
    if ((this.ta = (this.ta || 0) - dt) < 0) { this.ta = 2; this.rede.anuncia(S.pub && this.lig.primeiro() ? { c: S.c, s: S.nome || '', n: this.list.length + 1 } : null); }
    const agora = performance.now(); for (const o of this.list) {
      const q = o.to, a = Math.min(.35, (agora - q.t) / 1000), X = q.x + q.vx * a, Z = q.z + q.vz * a, px = o.x, pz = o.z, k = o.car ? 7 : 10; if (Math.hypot(X - o.x, Z - o.z) > 25) { o.x = X; o.z = Z; o.y = q.y ?? o.y; } else { o.x = damp(o.x, X, k, dt); o.z = damp(o.z, Z, k, dt); } o.h += wrap(q.h - o.h) * (1 - Math.exp(-11 * dt)); o.y = q.y === null ? G.w.H(o.x, o.z) : damp(o.y, q.y, 12, dt);
      const v = Math.min(8, Math.hypot(o.x - px, o.z - pz) / Math.max(dt, .001)); o.anim = damp(o.anim, v, 12, dt); if (o.anim < .15) o.anim = 0; o.setPose(o.poseA); o.baixa = damp(o.baixa || 0, o.baixo ? 1 : 0, 9, dt); if (o.baixa < .01) o.baixa = 0; o.mira = damp(o.mira || 0, o.miraA || 0, 12, dt); o.coice = Math.max(0, (o.coice || 0) - dt * 9); if (o.air) o.voo = Math.min(1, (o.voo || 0) + dt / .72); if (o.rola) { o.rola += dt / .83; if (o.rola >= 1) o.rola = 0; } o.tick(dt);
      if (o.say && o.say.u < G.time) o.say = null; if (o.car) { const c = o.car; c.spin += (q.vx * Math.sin(c.h) + q.vz * Math.cos(c.h)) * dt; c.vx = q.vx; c.vz = q.vz; c.x = o.x; c.z = o.z; c.h = o.h; c.pousa(dt); o.y = c.y; } }
  }
  draw(crowd) { for (const o of this.list) if (!o.car) crowd.draw(o); }
}
export { codigo };
