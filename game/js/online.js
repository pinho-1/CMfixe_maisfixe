import { Person, LOOK } from './actors.js';
import { Vehicle, TYPES } from './vehicles.js';
import { clamp, damp, wrap, pick } from './util.js';
// Quem tiver a página aberta ao mesmo tempo aparece na vila. Sem ligação, o jogo segue igual para uma pessoa.
const TOP = [0xe23b4e, 0x4b8fe0, 0xffd23e, 0x58c27a, 0xb06be0, 0xff8a2a, 0xffffff];
export class Online {
  constructor(G) { this.G = G; this.list = []; this.cars = []; this.map = new Map(); this.t = 0; this.n = null; }
  async start() { if (this.room || !window.claude?.use) return; try { const r = await window.claude.use('room'); if (!r) return; this.room = r; r.onPeers(c => this.sync(c.peers), () => { this.room = null; this.sync([]); }); } catch { this.room = null; } }
  say(t) { this.msg = { t: t.slice(0, 80), i: Date.now() }; }
  sync(peers) {
    const seen = new Set(); for (const p of peers) { if (p.sameTab || p.kind !== 'viewer') continue; const s = p.presence, num = v => typeof v === 'number' && isFinite(v); if (!num(s.x) || !num(s.z) || !num(s.h)) continue; seen.add(p.peer); let o = this.map.get(p.peer);
      if (!o) { const k = this.map.size % TOP.length; o = new Person(s.x, s.z, LOOK({ tipo: ['nelo', 'lidia', 'rapaz', 'mulher', 'homem', 'esguio', 'mecanico'][k], skin: 0xd9a27c, hair: 0x2a1d16, top: TOP[k], leg: 0x2a3448 })); o.tag = 'Jogador ' + (this.map.size + 2); this.map.set(p.peer, o); this.G.hud?.toast(o.tag + ' chegou à vila', 'good'); } o.cima = s.a === 1; o.to = { x: clamp(s.x, -1500, 1500), z: clamp(s.z, -1700, 1300), h: s.h }; const ty = typeof s.v === 'string' && Object.hasOwn(TYPES, s.v) ? s.v : null; if (ty !== o.ty) { o.ty = ty; o.car = ty ? new Vehicle(ty, s.x, s.z, s.h, this.G.w, 0x33d17a) : null; if (o.car) o.car.driver = o; } o.dance = s.d === 1; const m = s.m; if (m && typeof m.t === 'string' && m.i !== o.mi) { o.mi = m.i; o.say = { t: m.t.slice(0, 80), u: this.G.time + 5 }; } }
    for (const [k, o] of this.map) if (!seen.has(k)) this.map.delete(k); this.list = [...this.map.values()]; this.cars = this.list.map(o => o.car).filter(Boolean); const n = this.list.length + 1; if (n !== this.n) { this.n = n; const e = document.getElementById('onl'); e.hidden = n < 2; e.textContent = n + ' na vila'; }
  }
  tick(dt) {
    if (!this.room) return; this.t -= dt; const G = this.G, f = G.veh || G.P; if (this.t < 0) { this.t = .1; this.room.presence({ x: +f.x.toFixed(2), z: +f.z.toFixed(2), h: +f.h.toFixed(3), v: G.veh ? G.veh.type : null, d: G.P.pose === 'dance' ? 1 : null, a: G.sala.nivel === 3 ? 1 : null, m: this.msg || null }).catch(() => { }); }
    for (const o of this.list) { const far = Math.hypot(o.to.x - o.x, o.to.z - o.z); const px = o.x, pz = o.z; if (far > 25) { o.x = o.to.x; o.z = o.to.z; } else { o.x = damp(o.x, o.to.x, 9, dt); o.z = damp(o.z, o.to.z, 9, dt); } o.h += wrap(o.to.h - o.h) * (1 - Math.exp(-9 * dt)); o.y = G.w.H(o.x, o.z, o.cima ? 1e4 : 0); o.anim = clamp(Math.hypot(o.x - px, o.z - pz) / Math.max(dt, .001), 0, 7); if (o.anim < .2) o.anim = 0; o.setPose(o.dance ? 'dance' : null); o.tick(dt); if (o.car) { const c = o.car; c.spin += o.anim * dt * 3; c.x = o.x; c.z = o.z; c.h = o.h; c.pousa(dt); } }
  }
  draw(crowd) { for (const o of this.list) if (!o.car || o.car.t.bike || o.car.t.open) { if (o.car) crowd.draw({ ...o, y: o.y + .02 + o.car.t.seat[1], pose: o.car.t.bike ? 'ride' : 'sit', anim: 0 }); else crowd.draw(o); } }
}
