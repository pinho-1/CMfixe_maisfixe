import { Person } from './actors.js';
import { Vehicle, TYPES, parteVidro, banco, lugares } from './vehicles.js';
import { porta } from './montar.js';
import { TIROS } from './pistola.js';
import { VERSAO } from './versao.js';
import { liga, texto, codigo } from './rede.js';
import { THREE, clamp, damp, wrap, hash } from './util.js';
// Os outros jogadores da mesma sala: veem-se na vila e no mapa. Sem ligação, o jogo segue igual para uma pessoa.
// Cada um tem no seu computador o trânsito, os vizinhos e as missões. Pela rede passa o que cada jogador está a fazer, a Guarda que o persegue e os carros que ele deixou na rua.
// Quem manda em cada coisa é o computador do dono: um tiro ou um murro é um recado para ele (ev), e é ele que desconta a vida.
export const MAX_SALA = 12;
const CORES = ['#33d17a', '#4b9fff', '#ff6fae', '#b98cff', '#5fe3e0', '#ff5a4d', '#c8f06a', '#ffffff'], POSES = ['dance', 'aim', 'down', 'bench', 'swim', 'hands', 'talk'], ZONAS = ['cabeca', 'corpo', 'pernas', 'murro'], DANO = [100, 50, 34, 12], CARROS = Object.keys(TYPES), VIVO = 2, MORTO = 4, num = v => typeof v === 'number' && isFinite(v), r2 = v => Math.round(v * 100) / 100;
export class Online {
  constructor(G) { this.G = G; this.list = []; this.cars = []; this.map = new Map(); this.t = 0; this.n = null; this.ti = 0; this.sala = null; this.nome = 'Jogador'; this.agentes = []; this.ev = []; this.evN = 0; this.nid = 0; this.mu = 0; }
  // recado para outro jogador ('*' é para todos). Segue junto com o estado durante um segundo e meio, para não se perder
  manda(para, k, ...d) { if (this.lig) { this.ev.push({ t: performance.now(), e: [++this.evN, para, k, ...d] }); this.t = Math.min(this.t, .02); } }
  // ---------- lugares. Um carro diz-se pelo dono e pelo número que o dono lhe deu; se mudar de dono, guarda o nome antigo (origem) para quem vai lá dentro o encontrar
  refDe(v) { return v.rem ? [v.rem.o.idR, v.rem.nid || v.rem.vn || 0] : [this.lig?.eu() || '', v.nid ||= ++this.nid]; }
  acha(id, n) { const G = this.G, eu = this.lig?.eu() || '', o = v => v.origem && v.origem[0] === id && v.origem[1] === n; return this.cars.find(v => v.rem.o.idR === id && (v.rem.nid || v.rem.vn) === n) || (id === eu || !id ? G.cars.find(v => v.nid === n) : null) || this.cars.find(o) || G.cars.find(o) || null; }
  procura(L) { const G = this.G, v = L.v && !L.v.rem && G.cars.includes(L.v) ? L.v : this.acha(...L.ref); if (v) L.ref = this.refDe(v); return v; }
  ocupados(v) { const s = new Set(); for (const o of this.list) if (o.banco?.v === v) s.add(o.banco.n); if (this.G.lugar?.v === v) s.add(this.G.lugar.n); return s; }
  sentados() { const G = this.G, L = this.list.filter(o => o.banco).map(o => [o, o.banco.v, o.banco.n]); if (G.lugar?.v) L.push([G.P, G.lugar.v, G.lugar.n]); return L; }
  // dois jogadores no mesmo lugar: fica quem tem o código mais baixo
  disputa(L) { const eu = this.lig?.eu(); return !!eu && this.list.some(o => o.banco?.v === L.v && o.banco.n === L.n && o.idR < eu); }
  murro() { this.mu = (this.mu + 1) % 1e6; }
  // acertei em alguém que é de outro jogador (ele próprio ou um guarda dele)? z: zona do corpo, ou 'murro'. Diz se foi o golpe final
  fere(p, z) {
    const i = ZONAS.indexOf(z); if (p.to) { p.hpR = (p.hpR ?? 100) - DANO[i]; this.manda(p.idR, 'd', i); return { fim: p.hpR <= 0 }; }
    if (p.fant) { if (i < 3) p.tiros = (p.tiros || 0) + 1 / TIROS[z]; else p.hp -= 22; this.manda(p.fant.o.idR, 'p', p.fant.nid, i, p.fant.v ? 1 : 0); return { fim: p.tiros > .999 || p.hp <= 0 }; } return null;
  }
  chapa(v) { if (v.rem) this.manda(v.rem.o.idR, 'c', v.rem.nid); }
  vidro(v, k, u, w) { if (v.rem) { v.vpT = performance.now(); this.manda(v.rem.o.idR, 'v', v.rem.nid, k, r2(u), r2(w)); } }
  // entrar num carro que outro jogador deixou na rua: passa a ser meu e desaparece do lado dele
  adota(g) { const G = this.G, { o, nid } = g.rem, v = new Vehicle(g.type, g.x, g.z, g.h, G.w, g.col.getHex()); v.hp = g.hp; v.vp = g.vp; v.left = G.time; v.origem = [o.idR, nid]; v.vx = g.vx; v.vz = g.vz; G.cars.push(v); o.ign.set(nid, performance.now() + 5000); o.fc.delete(nid); this.junta(); this.manda(o.idR, 't', nid); return v; }
  // morri: os outros veem o corpo no sítio e quem foi
  caiu() { const G = this.G, P = G.P, u = P.ultimo, q = u && G.time - u.t < 8 && this.map.get(u.id) || null; P.ultimo = null; if (this.lig) { this.manda('*', 'x', r2(P.x), r2(P.y), r2(P.z), r2(wrap(P.h)), q ? q.idR : '', G.dentro ? 1 : 0); P.imune = G.time + 4; } return q; }
  recebe(o, e) {
    const G = this.G, P = G.P, [, para, k, a, b, c, d, g, h] = e, dele = Math.hypot(o.x - P.x, o.z - P.z), meu = n => n === 0 ? G.veh : G.cars.find(v => v.nid === n);
    if (k === 'x' && para === '*' && [a, b, c, d].every(num)) { if (!h) { const p = new Person(a, c, o.look, { scale: 1 }); p.y = b; p.h = d; p.st = 'walk'; p.route = []; G.peds.push(p); G.ko(p, { x: a - Math.sin(d), z: c - Math.cos(d) }, 1.2); p.morto = 1; } const q = this.map.get(g); if (g && g === this.lig?.eu()) { G.stats.ko++; G.hud.toast(`Deitaste abaixo ${o.tag}`, 'good'); } else if (q) G.hud.toast(`${q.tag} deitou abaixo ${o.tag}`); return; }
    if (para !== this.lig?.eu()) return;
    if (k === 'd' && DANO[a] && P.hp > 0 && !(P.imune > G.time) && dele < (a === 3 ? 6 : 50)) { P.ultimo = { id: o.idR, t: G.time }; G.hurt(DANO[a], o); if (a === 3 && !G.dentro && !G.mont) { P.vx += Math.sin(o.h) * 2.4; P.vz += Math.cos(o.h) * 2.4; } }
    else if (k === 'c') { const v = meu(a); if (v) v.hp -= 9; } else if (k === 'v' && b >= 0 && b < 6 && num(c) && num(d)) { const v = meu(a); if (v?.t.vid) { parteVidro(v, b | 0, clamp(c, -5, 5), clamp(d, -5, 5)); if (v === G.dentro) G.snd.sfx('vidro'); } }
    else if (k === 'p' && ZONAS[b]) { const v = c ? G.cars.find(v => v.nid === a) : null, p = c ? v?.driver : G.peds.find(p => p.nid === a && p.st === 'cop'); if (!p || p === P || p.morto) return; if (b === 3) { p.hp -= 22; if (p.hp <= 0 && !v) G.ko(p, o, 4.5); return; } p.tiros = (p.tiros || 0) + 1 / TIROS[ZONAS[b]]; if (p.tiros > .999) { if (v) G.mataNoCarro(v); else { if (p.pose === 'down') p.hp = 0; else G.ko(p, o, b ? 1.6 : 2.2); p.morto = 1; } } }
    else if (k === 't') { const v = G.cars.find(v => v.nid === a); if (v && v !== G.veh && v !== G.mont?.v && (!v.driver || v.driver.morto)) G.rm(v); }
  }
  // a Guarda que me persegue e os carros que deixei na rua, para os outros verem
  partilha() {
    const G = this.G, f = G.focus(), D = v => Math.hypot(v.x - f.x, v.z - f.z), id = v => v.nid ||= ++this.nid, C = G.cars.filter(v => v !== G.veh && (v === G.lugar?.v || v.chase && D(v) < 260 || v.left && D(v) < 160)).sort((a, b) => D(a) - D(b)).slice(0, 10), A = G.peds.filter(p => p.st === 'cop' && !p.gone).sort((a, b) => D(a) - D(b)).slice(0, 10);
    return [C.map(v => { const e = [id(v), CARROS.indexOf(v.type), r2(v.x), r2(v.y), r2(v.z), r2(wrap(v.h)), r2(v.vx), r2(v.vz), (v.siren ? 1 : 0) + (v.driver ? v.driver.morto ? MORTO : VIVO : 0), v.col.getHex(), r2(Math.max(0, v.hp / v.t.hp)), this.vidros(v), v.origem || 0]; return e; }), A.map(p => [id(p), r2(p.x), r2(p.y), r2(p.z), r2(wrap(p.h)), POSES.indexOf(p.pose), p.morto ? 1 : 0])];
  }
  vidros(v) { return v?.vp ? Object.entries(v.vp).flatMap(([k, q]) => q.map(([a, b]) => [+k, r2(a), r2(b)])).slice(0, 12) : 0; }
  // o contrário de vidros(). Um vidro que acabei de partir fica partido até o dono confirmar
  poeVidros(c, L) { if (!Array.isArray(L)) { if (!(performance.now() - c.vpT < 1500)) c.vp = null; return; } const k = JSON.stringify(L); if (k === c.vpK) return; c.vpK = k; c.vp = null; for (const q of L.slice(0, 12)) if (Array.isArray(q) && q[0] >= 0 && q[0] < 6 && num(q[1]) && num(q[2])) parteVidro(c, q[0] | 0, q[1], q[2]); }
  fantasmas(o, C, A, agora) {
    const G = this.G, W = Math.hypot, novos = (m, L, n, f) => { const vi = new Set(); for (const e of Array.isArray(L) ? L.slice(0, n) : []) if (Array.isArray(e) && Number.isInteger(e[0]) && f(e, vi)) vi.add(e[0]); for (const k of m.keys()) if (!vi.has(k)) m.delete(k); };
    novos(o.fc, C, 10, e => { const [nid, ti, x, y, z, h, vx, vz, fl, col, hp, vp, og] = e, ty = CARROS[ti]; if (!ty || ![x, y, z, h, vx, vz].every(num) || W(x, z) > 2500 || o.ign.get(nid) > agora) return false; let c = o.fc.get(nid); if (!c || c.type !== ty) { c = new Vehicle(ty, x, z, h, G.w, num(col) ? col & 0xffffff : 0xffffff); c.rem = { o, nid }; o.fc.set(nid, c); }
      c.para = { x, z, h, vx: clamp(vx, -70, 70), vz: clamp(vz, -70, 70), t: agora }; c.siren = fl & 1 ? 1 : 0; c.chase = c.siren; c.hp = c.t.hp * (num(hp) ? clamp(hp, 0, 1) : 1); this.poeVidros(c, vp); c.origem = Array.isArray(og) ? og : null; if (fl & (VIVO | MORTO)) { if (!c.driver) { c.driver = new Person(x, z, c.t.cop ? G.COP : undefined); c.driver.fant = { o, nid, v: 1 }; } if (fl & MORTO) c.driver.morto = c.driver.tomba = 1; } else c.driver = null; return true; });
    novos(o.fp, A, 10, e => { const [nid, x, y, z, h, ps, mo] = e; if (![x, y, z, h].every(num)) return false; let p = o.fp.get(nid); if (!p) { p = new Person(x, z, G.COP, { id: nid }); p.y = y; p.h = h; p.fant = { o, nid }; o.fp.set(nid, p); } p.para = { x, y, z, h }; const a = POSES[ps] || null; if (a === 'aim' && p.pose !== 'aim' && G.state === 'play') { const f = G.focus(), d = W(p.x - f.x, p.z - f.z); if (d < 120) { G.snd.sfx('shot', clamp(1.1 - d / 60, .05, 1)); for (let i = 1; i < 9; i++) { const t = i / 9; G.glow.emit({ x: p.x + (o.x - p.x) * t, y: p.y + 1.4 + (o.y - p.y - .2) * t, z: p.z + (o.z - p.z) * t, life: .09, s: .22, r: 1, gg: .85, b: .5 }); } } } p.setPose(a); if (mo) p.morto = 1; return true; });
  }
  junta() { this.list = [...this.map.values()]; this.cars = this.list.flatMap(o => o.car ? [o.car, ...o.fc.values()] : [...o.fc.values()]); this.agentes = this.list.flatMap(o => [...o.fp.values()]); }
  // sala: { c: código, nome, pub }. O jogo começa logo e a ligação faz-se por trás
  async entra(sala) {
    const G = this.G; this.sala = { ...sala }; const falha = t => { this.sala = null; this.lig = null; this.sync([]); G.hud.toast(t, 'bad'); };
    const R = this.rede = await liga(); if (!R) return falha('Não deu para ligar à sala. Estás a jogar sozinho.');
    const tenta = async n => { try { this.lig = await R.entra(sala.c, L => this.sync(L), c => { this.lig = null; this.sync([]); if (c === 'not_permitted' || n > 4) falha('Perdeste a ligação à sala.'); else setTimeout(() => tenta(n + 1), 4000); }); G.hud.toast(`Sala ${this.sala.nome || sala.c.toUpperCase()}. ${sala.fixa ? 'Os outros jogadores aparecem no mapa.' : `Código para os amigos: ${sala.c.toUpperCase()}`}`, 'good'); } catch (e) { console.warn(e); if (n < 2 && e?.code !== 'not_permitted') setTimeout(() => tenta(n + 1), 3000); else falha('Não deu para ligar à sala. Estás a jogar sozinho.'); } }; await tenta(0);
  }
  say(t) { this.msg = { t: t.slice(0, 80), i: Date.now() }; }
  tiro() { this.ti = (this.ti + 1) % 1e6; }
  estado() {
    const G = this.G, P = G.P, v = G.veh, f = v || P, S = this.sala, L = G.lugar; if (v) v.nid ||= ++this.nid; this.pol = this.partilha(); { const a = performance.now(); this.ev = this.ev.filter(q => a - q.t < 1500).slice(-24); } return { x: r2(f.x), y: r2(f.y), z: r2(f.z), h: r2(wrap(f.h)), vx: r2(f.vx || 0), vz: r2(f.vz || 0), c: v ? v.type : null, vn: v ? v.nid : 0, vo: v?.origem || 0, pa: L ? [...L.ref, L.n] : 0, cc: v ? v.col.getHex() : 0, p: v ? null : POSES.includes(P.pose) ? P.pose : null, f: (P.arma ? 1 : 0) + (P.baixo ? 2 : 0) + (P.air ? 4 : 0), r: P.rola ? r2(P.rola) : 0, mi: r2(P.mira || 0), ti: this.ti, mu: this.mu, hp: Math.max(0, Math.round(P.hp)), vd: v ? r2(Math.max(0, v.hp / v.t.hp)) : 1, vb: this.vidros(v), co: this.pol[0], pe: this.pol[1], ev: this.ev.map(q => q.e), ve: VERSAO, n: this.nome, he: G.hero, of: G.outfit, cb: G.cabelo ?? -1, m: this.msg || null, sn: S.nome || '', pb: S.pub ? 1 : 0 };
  }
  sync(L) {
    const G = this.G, seen = new Set(), agora = performance.now(); for (const { id, s } of L) {
      if (!s || !num(s.x) || !num(s.z) || !num(s.h) || seen.size >= 30) continue; seen.add(id); const x = clamp(s.x, -1500, 1500), z = clamp(s.z, -1700, 1300); let o = this.map.get(id); if (o && o.bruto === s) continue;
      if (!o) { o = new Person(x, z, G.aspeto('nelo', 0, -1), { scale: 1 }); o.y = num(s.y) ? s.y : G.w.H(x, z); o.cor = CORES[Math.floor(hash(id.charCodeAt(0) + id.charCodeAt(1) * 7.3, id.charCodeAt(2) + id.charCodeAt(3) * 3.1) * CORES.length)]; o.novo = 1; o.idR = id; o.fc = new Map(); o.fp = new Map(); o.ign = new Map(); this.map.set(id, o); } o.bruto = s;
      const nome = texto(s.n, 16) || 'Jogador'; if (o.tag !== nome) { o.tag = nome; if (o.novo) { o.novo = 0; o.ti = s.ti; G.hud.toast(nome + ' está na vila', 'good'); const v = num(s.ve) ? s.ve : 0; o.versao = v; if (v !== VERSAO) G.hud.toast(v > VERSAO ? `${nome} tem uma versão mais nova. Recarrega a página para jogarem os dois na mesma.` : `${nome} tem uma versão antiga e precisa de recarregar a página.`, 'bad'); } }
      const lk = [s.he, s.of, s.cb].join(); if (lk !== o.lk) { o.lk = lk; o.look = G.aspeto(s.he, num(s.of) ? s.of | 0 : 0, num(s.cb) ? s.cb | 0 : -1); }
      o.to = { x, z, y: num(s.y) ? clamp(s.y, -200, 600) : null, h: s.h, vx: num(s.vx) ? clamp(s.vx, -70, 70) : 0, vz: num(s.vz) ? clamp(s.vz, -70, 70) : 0, t: agora };
      const ty = typeof s.c === 'string' && Object.hasOwn(TYPES, s.c) ? s.c : null, cc = num(s.cc) ? s.cc & 0xffffff : 0xffffff; if (ty !== o.ty) { o.ty = ty; o.car = ty ? new Vehicle(ty, x, z, s.h, G.w, cc) : null; if (o.car) { o.x = x; o.z = z; o.h = s.h; o.car.driver = o; o.car.rem = { o, nid: 0, vn: 0 }; } else { o.x = x; o.z = z; o.y = o.to.y ?? o.y; } } else if (o.car) o.car.col.set(cc); if (o.car) { o.car.hp = o.car.t.hp * (num(s.vd) ? clamp(s.vd, 0, 1) : 1); this.poeVidros(o.car, s.vb); o.car.rem.vn = num(s.vn) ? s.vn : 0; o.car.origem = Array.isArray(s.vo) ? s.vo : null; } o.pa = !o.car && Array.isArray(s.pa) && typeof s.pa[0] === 'string' && num(s.pa[1]) && s.pa[2] >= 1 && s.pa[2] <= 3 ? s.pa : null;
      const F = num(s.f) ? s.f | 0 : 0; o.arma = !!(F & 1); o.baixo = !!(F & 2); if ((F & 4) && !o.air) { o.voo = 0; o.corre = o.anim > 3 ? 1 : 0; o.lado = 1; } o.air = F & 4 ? 1 : 0; if (num(s.r) && s.r > 0 && !o.rola && !(o.rolaF > agora)) { o.rola = clamp(s.r, .001, .99); o.rolaF = agora + 900; } o.miraA = num(s.mi) ? clamp(s.mi, -1.2, 1.2) : 0; o.poseA = POSES.includes(s.p) ? s.p : null;
      if (num(s.ti) && s.ti !== o.ti) { o.ti = s.ti; this.disparo(o); } if (num(s.mu) && s.mu !== o.mu) { if (o.mu !== undefined) { o.punch = .32; o.arm = !o.arm; } o.mu = s.mu; } o.hpR = num(s.hp) ? s.hp : 100;
      this.fantasmas(o, s.co, s.pe, agora);
      const E = Array.isArray(s.ev) ? s.ev.filter(e => Array.isArray(e) && num(e[0])) : []; if (o.evU === undefined) o.evU = E.reduce((m, e) => Math.max(m, e[0]), 0); for (const e of E) if (e[0] > o.evU) { o.evU = e[0]; this.recebe(o, e); }
      const m = s.m; if (m && typeof m.t === 'string' && m.i !== o.mi) { o.mi = m.i; const t = texto(m.t, 80); if (t) o.say = { t, u: G.time + 5 }; }
      if (this.sala && !this.sala.fixa) { const n = texto(s.sn, 24); if (n && !this.sala.nome) this.sala.nome = n; if (s.pb === 1 && !this.sala.dono) this.sala.pub = true; } }
    for (const [k, o] of this.map) if (!seen.has(k)) { this.map.delete(k); G.hud.toast((o.tag || 'Um jogador') + ' saiu'); } this.junta(); const n = this.list.length + 1; if (n !== this.n) { this.n = n; const e = document.getElementById('onl'); e.hidden = n < 2; e.textContent = n + ' na sala'; }
  }
  disparo(o) { const G = this.G, f = G.focus(), d = Math.hypot(o.x - f.x, o.z - f.z); if (d > 120 || G.state !== 'play') return; o.coice = 1; G.snd.sfx('tiro', clamp(1.1 - d / 90, .06, 1)); const S = Math.sin(o.h), C = Math.cos(o.h), p = { x: o.x + S * .62, y: o.y + 1.42, z: o.z + C * .62 }; G.glow.emit({ ...p, life: .05, s: .75, r: 1, gg: .8, b: .42 }); G.smoke.emit({ ...p, life: .5, s: .12, grow: .5, a: .3, vy: .4, r: .75, gg: .75, b: .75 }); }
  tick(dt) {
    if (!this.lig) return; const G = this.G, S = this.sala; if ((this.t -= dt) < 0) { this.t = .1; const e = this.estado(), k = JSON.stringify(e); if (k !== this.ult || (this.par = (this.par || 0) + 1) > 15) { this.ult = k; this.par = 0; this.lig.envia(e); } }
    if ((this.ta = (this.ta || 0) - dt) < 0) { this.ta = 2; this.rede.anuncia(S.pub && this.lig.primeiro() ? { c: S.c, s: S.nome || '', n: this.list.length + 1 } : null); }
    const agora = performance.now(); for (const o of this.list) {
      const q = o.to, a = Math.min(.35, (agora - q.t) / 1000), X = q.x + q.vx * a, Z = q.z + q.vz * a, px = o.x, pz = o.z, k = o.car ? 7 : 10; if (Math.hypot(X - o.x, Z - o.z) > 25) { o.x = X; o.z = Z; o.y = q.y ?? o.y; } else { o.x = damp(o.x, X, k, dt); o.z = damp(o.z, Z, k, dt); } o.h += wrap(q.h - o.h) * (1 - Math.exp(-11 * dt)); o.y = q.y === null ? G.w.H(o.x, o.z) : damp(o.y, q.y, 12, dt);
      const v = Math.min(8, Math.hypot(o.x - px, o.z - pz) / Math.max(dt, .001)); o.anim = damp(o.anim, v, 12, dt); if (o.anim < .15) o.anim = 0; o.setPose(o.poseA); o.baixa = damp(o.baixa || 0, o.baixo ? 1 : 0, 9, dt); if (o.baixa < .01) o.baixa = 0; o.mira = damp(o.mira || 0, o.miraA || 0, 12, dt); o.coice = Math.max(0, (o.coice || 0) - dt * 9); if (o.air) o.voo = Math.min(1, (o.voo || 0) + dt / .72); if (o.rola) { o.rola += dt / .83; if (o.rola >= 1) o.rola = 0; } o.tick(dt);
      if (o.say && o.say.u < G.time) o.say = null; if (o.car) { const c = o.car; c.spin += (q.vx * Math.sin(c.h) + q.vz * Math.cos(c.h)) * dt; c.vx = q.vx; c.vz = q.vz; c.x = o.x; c.z = o.z; c.h = o.h; c.v = Math.hypot(c.vx, c.vz); c.pousa(dt); if (c.porta) porta(c, dt, G); o.y = c.y; }
      for (const c of o.fc.values()) { const q = c.para, a = Math.min(.35, (agora - q.t) / 1000), X = q.x + q.vx * a, Z = q.z + q.vz * a; if (Math.hypot(X - c.x, Z - c.z) > 20) { c.x = X; c.z = Z; } else { c.x = damp(c.x, X, 7, dt); c.z = damp(c.z, Z, 7, dt); } c.h += wrap(q.h - c.h) * (1 - Math.exp(-11 * dt)); c.vx = q.vx; c.vz = q.vz; c.spin += (q.vx * Math.sin(c.h) + q.vz * Math.cos(c.h)) * dt; c.v = Math.hypot(c.vx, c.vz); c.pousa(dt); if (c.porta) porta(c, dt, G); }
      for (const p of o.fp.values()) { const q = p.para, px = p.x, pz = p.z; if (Math.hypot(q.x - p.x, q.z - p.z) > 15) { p.x = q.x; p.z = q.z; } else { p.x = damp(p.x, q.x, 9, dt); p.z = damp(p.z, q.z, 9, dt); } p.y = damp(p.y, q.y, 12, dt); p.h += wrap(q.h - p.h) * (1 - Math.exp(-11 * dt)); p.anim = damp(p.anim, Math.min(8, Math.hypot(p.x - px, p.z - pz) / Math.max(dt, .001)), 12, dt); if (p.anim < .15 || p.pose === 'down') p.anim = 0; p.tick(dt); } }
    for (const o of this.list) { const v = o.pa && this.acha(o.pa[0], o.pa[1]); if (!v || o.pa[2] >= lugares(v.t)) { o.banco = null; continue; } const n = o.pa[2], [x, y, z] = banco(v.t, n), S = Math.sin(v.h), C = Math.cos(v.h); o.banco = { v, n }; o.x = v.x + C * x + S * z; o.z = v.z - S * x + C * z; o.y = v.y + y; o.h = v.h; o.anim = 0; }
  }
  draw(crowd) { for (const o of this.list) if (!o.car && !o.banco) crowd.draw(o.pa ? { ...o, pose: 'passa', anim: 0 } : o); for (const p of this.agentes) crowd.draw(p); }
}
export { codigo };
