import { equipa, equipamento, cabine, ouveCabine, pedido } from './habitaculo.js';
import { Person } from './actors.js';
import { Vehicle, TYPES, parteVidro, quebra, banco, lugares } from './vehicles.js';
import { porta } from './montar.js';
import { TIROS, ARMAS, gesto, salta, sangra } from './pistola.js';
import { VERSAO } from './versao.js';
import { aponta, posArma } from './janela.js';
import { batida, colhido } from './estrada.js';
import { fura, estoira, poePneus, marcas } from './pneus.js';
import { abreMala, temCoisas } from './mala.js';
import { donoDe } from './garagem.js';
import { liga, texto, codigo } from './rede.js';
import { THREE, clamp, damp, wrap, hash } from './util.js';
import { empacotaVisual } from './visual.js';
// Os outros jogadores da mesma sala: veem-se na vila e no mapa. Sem ligação, o jogo segue igual para uma pessoa.
// O trânsito, os vizinhos e a Guarda são os mesmos para todos: cada computador trata dos que nasceram lá e mostra-os aos outros, e a conta de quantos há na rua inclui os de toda a gente.
// Os carros parados nascem iguais em todo o lado (ver populate em game.js) e só passam pela rede quando alguém lhes mexe. As missões, as bolas e quem está dentro das casas são de cada um.
// Quem manda em cada coisa é o computador do dono: um tiro ou um murro é um recado para ele (ev), e é ele que desconta a vida.
export const MAX_SALA = 50;
const CORES = ['#33d17a', '#4b9fff', '#ff6fae', '#b98cff', '#5fe3e0', '#ff5a4d', '#c8f06a', '#ffffff'], POSES = ['dance', 'aim', 'down', 'bench', 'swim', 'hands', 'talk', 'trepa', 'puxado', 'galga', 'cai', 'ergue', 'maca'], ZONAS = ['cabeca', 'corpo', 'pernas', 'murro'], DANO = [100, 50, 34, 12], CARROS = Object.keys(TYPES), VIVO = 2, MORTO = 4, num = v => typeof v === 'number' && isFinite(v), r2 = v => Math.round(v * 100) / 100;
export class Online {
  constructor(G) { this.G = G; this.list = []; this.cars = []; this.map = new Map(); this.t = 0; this.n = null; this.ti = 0; this.sala = null; this.nome = 'Jogador'; this.agentes = []; this.ev = []; this.evN = 0; this.nid = 0; this.mu = 0; this.de = 0; this.wt = 0; this.vagas = new Map(); }
  // recado para outro jogador ('*' é para todos). Segue junto com o estado durante um segundo e meio, para não se perder
  manda(para, k, ...d) { if (this.lig) { this.ev.push({ t: performance.now(), e: [++this.evN, para, k, ...d] }); this.t = Math.min(this.t, .02); } }
  // mensagens do telemóvel: em WebRTC usa canal próprio (privadas, chamadas e contactos vão só ao destinatário); no modo página cai em ev
  enviaTel(alvo, d) {
    if (!this.lig) return false;
    if (this.lig.msg) { this.lig.msg(d, alvo === '*' ? undefined : alvo); return true; }
    if (d.k === 'm') { this.manda(alvo, 'tm', d.id, d.p ? 1 : 0, d.t || '', d.loc || 0); return true; }
    if (d.k === 'cnt') { this.manda(alvo, 'tn', d.ac || '', d.num || '', d.n || ''); return true; }
    if (d.k === 'call') { this.manda(alvo, 'tc', d.ac || '', d.id || '', d.num || '', d.n || ''); return true; }
    if (d.k === 'loc') { this.manda(alvo, 'tl', d.on ? 1 : 0, d.modo || 'priv', d.sil ? 1 : 0); return true; }
    return false;
  }
  recebeTel(peerId, d) {
    if (!d || typeof d !== 'object') return;
    const o = this.map.get(peerId);
    this.G.tel?.recebe(peerId, d, o);
  }
  recebeStream(peerId, st) {
    this.G.tel?.recebeStream(peerId, st);
  }
  enviaVoz(alvo, d) {
    if (!this.lig?.voz) return false;
    this.lig.voz(d, alvo === '*' ? undefined : alvo);
    return true;
  }
  recebeVoz(peerId, d) {
    if (!d || typeof d !== 'object') return;
    this.G.voz?.recebe(peerId, d, this.map.get(peerId));
  }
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
  // g: que parte da vida tira (0 a 1); arma: com qual
  fere(p, z, g, arma) {
    const i = ZONAS.indexOf(z); if (p.jog) { const n = g ? Math.ceil(g * 100 - .01) : DANO[i]; p.hpR = (p.hpR ?? 100) - n; this.manda(p.idR, 'd', i, n, arma || 0); return { fim: p.hpR <= 0 }; }
    if (p.fant) { if (i < 3) p.tiros = (p.tiros || 0) + (g || 1 / TIROS[z]); else p.hp -= 22; this.manda(p.fant.o.idR, 'p', p.fant.nid, i, p.fant.v ? 1 : 0, i < 3 ? Math.ceil((g || 1 / TIROS[z]) * 1000) / 1000 : 0); return { fim: p.tiros > .999 || p.hp <= 0 }; } return null;
  }
  chapa(v, n) { if (v.rem) this.manda(v.rem.o.idR, 'c', v.rem.nid, n); }
  vidro(v, k, u, w) { if (v.rem) { v.vpT = performance.now(); this.manda(v.rem.o.idR, 'v', v.rem.nid, k, r2(u), r2(w)); } }
  pneu(v, k, de) { if (v.rem) this.manda(v.rem.o.idR, 'u', v.rem.nid, k, de); }
  // [furados, sem borracha, virado, o que está na mala]
  extra(v) { const m = temCoisas(v) ? v.ml.map(q => q || 0) : 0; const pack = equipamento(v); return v.fu || v.cp || m || pack ? [v.fu || 0, v.ja || 0, v.cp ? r2(Math.atan2(Math.sin(v.cp), Math.cos(v.cp))) : 0, m, pack] : 0; }
  poeExtra(c, L) { equipa(c,L?.[4]); const [f, j, p, m] = Array.isArray(L) ? L : [0, 0, 0, 0]; if (!(performance.now() - c.puT < 1500)) { const de = c.fu || 0; poePneus(c, f | 0, j | 0); if (c.exV) for (let k = 0; k < 4; k++) if ((c.fu & ~de) >> k & 1) estoira(this.G, c, k, .1); } c.exV = 1; c.cp = num(p) ? p : 0; c.ml = Array.isArray(m) ? abreMala(c.type, m) : null; }
  // entrar num carro que outro jogador deixou na rua: passa a ser meu e desaparece do lado dele
  adota(g) { const { o, nid } = g.rem, v = this.copia(g, o); this.manda(o.idR, 't', nid); return v; }
  copia(g, o) { const G = this.G, { nid } = g.rem, v = new Vehicle(g.type, g.x, g.z, g.h, G.w, g.col.getHex()); equipa(v,equipamento(g)); v.hp = g.hp; v.vp = g.vp; v.vq = g.vq; if (g.fu) poePneus(v, g.fu, g.ja || 0); v.cp = g.cp || 0; if (g.ml) { v.ml = abreMala(g.type, g.ml); v.guarda = temCoisas(v) ? 1 : 0; } v.dono = g.dono; v.vaga = g.vaga; v.left = G.time; if (g.driver?.fant && !g.driver.morto) { v.driver = new Person(g.x, g.z, g.t.cop ? G.COP : undefined, { sem: g.driver.sem }); v.driver.h = g.h; v.left = 0; v.ai = this.rota(v); } v.origem = [o.idR, nid]; v.vx = g.vx; v.vz = g.vz; G.cars.push(v); o.ign.set(nid, performance.now() + 5000); o.fc.delete(nid); this.junta(); return v; }
  rota(v) { const G = this.G, n = G.w.nearRoad(v.x, v.z, r => r.drive && r.w > 4.5, 80); return n ? { kind: 'traffic', route: [], r: n.r, to: Math.sin(v.h) * (n.r.pts.at(-1).x - n.r.pts[0].x) + Math.cos(v.h) * (n.r.pts.at(-1).z - n.r.pts[0].z) > 0 ? n.r.b : n.r.a, max: 9 } : null; }
  // um jogador foi-se embora: o que ele tinha na rua fica com quem estiver mais perto, para nada desaparecer à frente de ninguém
  herda(o) {
    const G = this.G, eu = this.lig?.eu() || '', f = G.focus(), meu = v => { let d = Math.hypot(v.x - f.x, v.z - f.z), id = eu; for (const q of this.map.values()) { if (q === o) continue; const e = Math.hypot(v.x - q.x, v.z - q.z); if (e < d || e === d && q.idR < id) { d = e; id = q.idR; } } return id === eu && d < 170; };
    for (const c of o.fc.values()) if (meu(c) && !c.chase && !c.dono) { const v = this.copia(c, o); v.hand = v.driver ? 0 : 1; } for (const p of o.fp.values()) if (!p.cop && meu(p)) { const q = new Person(p.x, p.z, undefined, { sem: p.sem }); q.y = p.y; q.h = p.h; q.st = 'walk'; q.side = 1; q.sp = 1.2; if (p.pose === 'down') { G.peds.push(q); q.route = []; G.ko(q, p, 0); if (p.morto) q.morto = 1; continue; } const n = G.w.nearRoad(p.x, p.z, r => r.cls !== 'primary' && r.cls !== 'steps', 60); if (!n) continue; G.pedRoute(q, n.r, n.r.a); q.route.splice(0, Math.max(0, q.route.reduce((b, a, i) => Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(q.route[b].x - p.x, q.route[b].z - p.z) ? i : b, 0))); if (q.route.length) G.peds.push(q); }
  }
  // distância ao jogador mais próximo, contando comigo; com fora = 1, só aos outros
  perto(x, z, fora) { let d = 1e9; if (!fora) { const f = this.G.focus(); d = Math.hypot(x - f.x, z - f.z); } for (const o of this.list) d = Math.min(d, Math.hypot(x - o.x, z - o.z)); return d; }
  // lugar de estacionamento de onde alguém tirou o carro
  vazia(i) { return this.vagas.get(i) > this.G.time || this.list.some(o => o.sl.includes(i)); }
  // morri: os outros já me veem caído (hp a zero); isto diz-lhes quem foi. O 1 do fim: não é preciso outro corpo no sítio
  caiu() { const G = this.G, P = G.P, u = P.ultimo, q = u && G.time - u.t < 8 && this.map.get(u.id) || null; P.ultimo = null; if (this.lig) { this.manda('*', 'x', r2(P.x), r2(P.y), r2(P.z), r2(wrap(P.h)), q ? q.idR : '', 1); } return q; }
  recebe(o, e) {
    const G = this.G, P = G.P, [, para, k, a, b, c, d, g, h] = e, dele = Math.hypot(o.x - P.x, o.z - P.z), meu = n => n === 0 ? G.veh : G.cars.find(v => v.nid === n);
    if (k === 'x' && para === '*' && [a, b, c, d].every(num)) { if (!h) { const p = new Person(a, c, o.look, { scale: 1 }); p.y = b; p.h = d; p.st = 'walk'; p.route = []; G.peds.push(p); G.ko(p, { x: a - Math.sin(d), z: c - Math.cos(d) }, 1.2); p.morto = 1; } const q = this.map.get(g); if (g && g === this.lig?.eu()) { G.stats.ko++; G.hud.toast(`Deitaste abaixo ${o.tag}`, 'good'); } else if (q) G.hud.toast(`${q.tag} deitou abaixo ${o.tag}`); return; }
    if (k === 'tm' && (para === '*' || para === this.lig?.eu())) { this.recebeTel(o.idR, { k: 'm', id: a, p: b ? 1 : 0, t: c, loc: d || undefined, n: o.tag }); return; }
    if (k === 'tn' && para === this.lig?.eu()) { this.recebeTel(o.idR, { k: 'cnt', ac: a, num: b, n: c || o.tag }); return; }
    if (k === 'tc' && para === this.lig?.eu()) { this.recebeTel(o.idR, { k: 'call', ac: a, id: b, num: c, n: d || o.tag }); return; }
    if (k === 'tl' && (para === '*' || para === this.lig?.eu())) { this.recebeTel(o.idR, { k: 'loc', on: a ? 1 : 0, modo: b || 'priv', sil: c ? 1 : 0 }); return; }
    if (para !== this.lig?.eu()) return;
    if (k === 'cab') return pedido(G,o,a,b,c);
    if (k === 'd' && DANO[a] && P.hp > 0 && !(P.imune > G.time) && dele < (a === 3 ? 6 : (ARMAS[c]?.pente ? ARMAS[c] : ARMAS[1]).alcance + 22)) { P.ultimo = { id: o.idR, t: G.time }; G.hurt(a < 3 && num(b) ? clamp(b, 1, 100) : DANO[a], o); if (a === 3 && !G.dentro && !G.mont) { P.vx += Math.sin(o.h) * 2.4; P.vz += Math.cos(o.h) * 2.4; } }
    else if (k === 'c') { const v = meu(a); if (v) v.hp -= num(b) ? clamp(b, 1, 40) : 9; } else if (k === 'v' && b >= 0 && b < 6 && num(c) && num(d)) { const v = meu(a); if (v?.t.vid) { if (c === 99) quebra(v, b | 0); else parteVidro(v, b | 0, clamp(c, -5, 5), clamp(d, -5, 5)); if (v === G.dentro) G.snd.sfx('vidro'); } }
    else if (k === 'u' && b >= 0 && b < 4 && num(c)) { const v = meu(a), de = clamp(c, .2, 5); if (v && fura(v, b | 0, de)) estoira(G, v, b | 0, de); }
    else if (k === 'p' && ZONAS[b]) { const v = c ? G.cars.find(v => v.nid === a) : null, p = c ? v?.driver : G.peds.find(p => p.nid === a); if (!p || p === P || p.morto) return; if (!c) sangra(G, p, o, b === 3 ? .35 : .9); if (b === 3) { p.hp -= 22; if (p.hp <= 0 && !v) G.ko(p, o, 4.5); else if (!v) G.scare(p, o, 8); return; } p.tiros = (p.tiros || 0) + (num(d) && d > 0 ? Math.min(1, d) : 1 / TIROS[ZONAS[b]]); if (p.tiros > .999) { if (v) G.mataNoCarro(v); else { if (p.pose === 'down') p.hp = 0; else G.ko(p, o, b ? 1.6 : 2.2); p.morto = 1; } } else if (v) { if (v.ai?.kind === 'traffic') v.ai.scared = 12; } else G.scare(p, o, 12); }
    else if (k === 'r') { if ([a, b, c].every(num) && dele < 16 + Math.abs(a) * .6) colhido(G, { sp: clamp(a, 0, 60), vx: clamp(b, -60, 60), vz: clamp(c, -60, 60), bike: d, id: o.idR }); }   // o carro dele apanhou-me
    else if (k === 'b') { const v = G.lugar?.v; if (v?.rem && v.rem.o === o && num(a)) batida(G, v, clamp(a, 0, 60)); }
    else if (k === 't') { const v = G.cars.find(v => v.nid === a); if (v && v !== G.veh && v !== G.mont?.v) G.rm(v); } else if (k === 'a') { G.crime(a ? 2 : 1.1); G.stats.ko++; }
  }
  // o que há na rua perto dos outros jogadores e é tratado aqui: carros, pessoas e lugares de onde alguém tirou o carro
  partilha() {
    const G = this.G, id = v => v.nid ||= ++this.nid, L = (A, max, n) => A.map(v => [this.perto(v.x, v.z, 1), v]).filter(q => q[0] < max).map(q => [q[0] - (q[1].siren || q[1].chase || q[1].st === 'cop' ? 1e3 : 0), q[1]]).sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]), C = L(G.cars.filter(v => v !== G.veh && !v.slot && !v.gone), 380, 26), A = L(G.peds.filter(p => !p.gone && !(p.dc && p.m?.q > .45)), 115, 60), g = v => Math.round(wrap(v) * 100) / 100, m = v => Math.round(v * 10) / 10;
    const co = C.map(v => { const e = [id(v), CARROS.indexOf(v.type), r2(v.x), r2(v.z), g(v.h), m(v.vx), m(v.vz), (v.siren ? 1 : 0) + (v.driver ? v.driver.morto ? MORTO : VIVO : 0) + (v.dead ? 8 : 0) + (v.mala?.to ? 16 : 0), v.col.getHex(), r2(Math.max(0, v.hp / v.t.hp)), v.driver?.sem || 0, v.vaga ?? -1]; const x = this.extra(v); if (v.vp || v.vq || v.origem || v.dono || x) e.push(this.vidros(v), v.origem || 0); if (v.dono || x) e.push(v.dono || 0); if (x) e.push(x); return e; });
    const pe = A.map(p => { const e = [id(p), p.st === 'cop' || p.look === G.COP ? 0 : p.sem || 1, r2(p.x), r2(p.z), g(p.h), POSES.indexOf(p.pose), p.morto ? 1 : 0]; if (Math.abs(p.y - G.w.H(p.x, p.z)) > .25) e.push(r2(p.y)); return e; });
    // a sala do Claude só leva 4 KB de cada vez: se não couber, ficam de fora os que estão mais longe
    const cabe = this.rede?.limite || 14000; let t = JSON.stringify(co).length + JSON.stringify(pe).length; while (t > cabe && pe.length + co.length) { const q = pe.length > co.length * 1.5 ? pe.pop() : co.pop() || pe.pop(); t -= JSON.stringify(q).length + 1; }
    for (const [i, q] of this.vagas) if (G.time > q) this.vagas.delete(i); for (const v of [...G.cars]) if (v.vaga >= 0 && !v.slot) this.vagas.set(v.vaga, G.time + 45); return { co, pe, sl: [...this.vagas.keys()].slice(0, 40), wt: this.wt = this.wt + 1 & 0xffff };
  }
  vidros(v) { if (!v?.vp && !v?.vq) return 0; const L = []; for (let k = 0; k < 6; k++) if (v.vq >> k & 1) L.push([k, 99, 99]); return [...L, ...Object.entries(v.vp || {}).flatMap(([k, q]) => q.map(([a, b]) => [+k, r2(a), r2(b)]))].slice(0, 18); }   // 99: o vidro todo desfeito
  // o contrário de vidros(). Um vidro que acabei de partir fica partido até o dono confirmar
  poeVidros(c, L) { if (!Array.isArray(L)) { if (!(performance.now() - c.vpT < 1500)) { c.vp = c.vn = c.vpK = null; c.vq = 0; } return; } const k = JSON.stringify(L); if (k === c.vpK) return; c.vpK = k; c.vp = c.vn = null; c.vq = 0; for (const q of L.slice(0, 18)) if (Array.isArray(q) && q[0] >= 0 && q[0] < 6 && num(q[1]) && num(q[2])) q[1] === 99 ? quebra(c, q[0] | 0) : parteVidro(c, q[0] | 0, q[1], q[2]); }
  fantasmas(o, C, A, agora) {
    const G = this.G, W = Math.hypot, novos = (m, L, n, f) => { const vi = new Set(); for (const e of Array.isArray(L) ? L.slice(0, n) : []) if (Array.isArray(e) && Number.isInteger(e[0]) && f(e, vi)) vi.add(e[0]); for (const k of m.keys()) if (!vi.has(k)) m.delete(k); };
    novos(o.fc, C, 40, e => { const [nid, ti, x, z, h, vx, vz, fl, col, hp, sem, vaga, vp, og, dn, ex] = e, ty = CARROS[ti]; if (!ty || ![x, z, h, vx, vz].every(num) || W(x, z) > 9000 || o.ign.get(nid) > agora) return false; let c = o.fc.get(nid); if (!c || c.type !== ty) { c = new Vehicle(ty, x, z, h, G.w, num(col) ? col & 0xffffff : 0xffffff); c.rem = { o, nid }; o.fc.set(nid, c); } else if (num(col)) c.col.set(col & 0xffffff);
      c.para = { x, z, h, vx: clamp(vx, -70, 70), vz: clamp(vz, -70, 70), t: agora }; c.vaga = Number.isInteger(vaga) ? vaga : -1; if (c.vaga >= 0 && o.idR < (this.lig?.eu() || '')) { const v = G.cars.find(v => v.vaga === c.vaga && !v.slot && v !== G.veh && v !== G.mont?.v && v !== G.lugar?.v); if (v) G.rm(v); } c.siren = fl & 1 ? 1 : 0; c.chase = c.siren; c.hp = c.t.hp * (num(hp) ? clamp(hp, 0, 1) : 1); this.poeVidros(c, vp); this.poeExtra(c, ex); if (fl & 16) c.mala = { a: c.mala?.a || 0, to: 1 }; else if (c.mala) c.mala.to = 0; c.origem = Array.isArray(og) ? og : null; c.dono = donoDe(dn); if (fl & 8 && c.dead === 0) G.rebenta(c); c.dead = fl & 8 ? 1 : 0;
      if (fl & (VIVO | MORTO)) { if (!c.driver) { c.driver = new Person(x, z, c.t.cop ? G.COP : undefined, { sem: sem | 0 || 1 }); c.driver.fant = { o, nid, v: 1 }; c.driver.cop = c.t.cop; } if (fl & MORTO) c.driver.morto = c.driver.tomba = 1; } else c.driver = null; return true; });
    novos(o.fp, A, 80, e => { const [nid, sem, x, z, h, ps, mo, y] = e; if (![x, z, h].every(num)) return false; let p = o.fp.get(nid); if (p && p.sem !== (sem | 0)) p = null; const Y = num(y) ? y : null; if (!p) { p = new Person(x, z, sem ? undefined : G.COP, sem ? { sem: sem | 0 } : { scale: 1 }); p.sem = sem | 0; p.cop = !sem; p.y = Y ?? G.w.H(x, z); p.h = h; p.fant = { o, nid }; o.fp.set(nid, p); }
      const q = p.para, d = q ? (agora - q.t) / 1000 : 0, k = d > .05 && d < 1 && W(x - q.x, z - q.z) < 6 ? 1 / d : 0; p.para = { x, y: Y, z, h, t: agora, vx: k * (x - (q?.x ?? x)), vz: k * (z - (q?.z ?? z)) }; const a = POSES[ps] || null;
      if (a === 'aim' && p.pose !== 'aim' && G.state === 'play') { const f = G.focus(), d = W(p.x - f.x, p.z - f.z); if (d < 120) { G.snd.sfx('shot', clamp(1.1 - d / 60, .05, 1)); for (let i = 1; i < 9; i++) { const t = i / 9; G.glow.emit({ x: p.x + (o.x - p.x) * t, y: p.y + 1.4 + (o.y - p.y - .2) * t, z: p.z + (o.z - p.z) * t, life: .09, s: .22, r: 1, gg: .85, b: .5 }); } } } p.st = p.cop ? 'cop' : a === 'bench' ? 'seat' : 'walk'; p.setPose(a); p.morto = mo ? 1 : 0; return true; });
  }
  junta() { this.list = [...this.map.values()]; this.cars = this.list.flatMap(o => o.car ? [o.car, ...o.fc.values()] : [...o.fc.values()]); this.agentes = this.list.flatMap(o => [...o.fp.values()]); }
  // sala: { c: código, nome, pub }. O jogo começa logo e a ligação faz-se por trás
  async entra(sala) {
    const G = this.G; this.sala = { ...sala }; G.voz?.aoMudarSala(); const falha = t => { this.sala = null; this.lig = null; this.sync([]); G.tel?.aoMudarSala(); G.voz?.aoMudarSala(); G.hud.toast(t, 'bad'); };
    const R = this.rede = await liga(); if (!R) return falha('Não deu para ligar à sala. Estás a jogar sozinho.');
    const tenta = async n => { try { this.de = Date.now(); this.lig = await R.entra(sala.c, L => this.sync(L), c => { this.lig = null; this.sync([]); G.tel?.aoMudarSala(); G.voz?.aoMudarSala(); if (c === 'not_permitted' || n > 4) falha('Perdeste a ligação à sala.'); else setTimeout(() => tenta(n + 1), 4000); }, (peerId, d) => this.recebeTel(peerId, d), (peerId, st) => this.recebeStream(peerId, st), (peerId, d) => this.recebeVoz(peerId, d)); G.tel?.aoMudarSala(); G.voz?.aoMudarSala(); G.hud.toast(`Sala ${this.sala.nome || sala.c.toUpperCase()}. ${sala.fixa ? 'Usa o telemóvel (T) para trocar contactos e partilhar localização.' : `Código para os amigos: ${sala.c.toUpperCase()}`}`, 'good'); } catch (e) { console.warn(e); if (n < 2 && e?.code !== 'not_permitted') setTimeout(() => tenta(n + 1), 3000); else falha('Não deu para ligar à sala. Estás a jogar sozinho.'); } }; await tenta(0);
  }
  say(t) { this.msg = { t: t.slice(0, 80), i: Date.now() }; }
  tiro() { this.ti = (this.ti + 1) % 1e6; }
  estado() {
    const G = this.G, P = G.P, v = G.veh, f = v || P, S = this.sala, L = G.lugar; if (v) v.nid ||= ++this.nid; this.par2 = !this.par2; const mundo = this.par2 && this.list.length ? this.partilha() : null; { const a = performance.now(); this.ev = this.ev.filter(q => a - q.t < 1500).slice(-24); } return { x: r2(f.x), y: r2(f.y), z: r2(f.z), h: r2(wrap(f.h)), vx: r2(f.vx || 0), vz: r2(f.vz || 0), c: v ? v.type : null, vn: v ? v.nid : 0, vo: v?.origem || 0, pa: L ? [...L.ref, L.n] : 0, cc: v ? v.col.getHex() : 0, p: v ? null : P.pose === 'down' ? P.ergue > 0 ? 'ergue' : P.cai > 0 && P.cai < 1 ? 'cai' : 'down' : POSES.includes(P.pose) ? P.pose : null, f: (P.arma ? 1 : 0) + (P.baixo ? 2 : 0) + (P.air ? 4 : 0) + (P.cana ? 8 : 0) + (P.recarga > 0 ? 16 : 0) + (P.lunM ? 32 : 0) + (P.deitado ? 64 : 0) + (G.tonto || G.morto || G.maca ? 128 : 0), ar: P.arma || 0, r: P.rola ? r2(P.rola) : 0, mi: r2(P.mira || 0), ti: this.ti, mu: this.mu, hp: Math.max(0, Math.round(P.hp)), vd: v ? r2(Math.max(0, v.hp / v.t.hp)) : 1, vb: this.vidros(v), cab: cabine(G), ex: v ? this.extra(v) : 0, dn: v?.dono || 0, av: G.dentro && P.ap?.w > .3 ? r2(P.ap.yaw) : null, de: this.de, ...(mundo || {}), ev: this.ev.map(q => q.e), ve: VERSAO, n: this.nome, he: G.hero, of: G.outfit, cb: G.cabelo ?? -1, ap: empacotaVisual(G.visual), m: this.msg || null, sn: S.nome || '', pb: S.pub ? 1 : 0 };
  }
  sync(L) {
    const G = this.G, seen = new Set(), agora = performance.now(), entraram = [], sairam = []; let mudouNome = false; for (const { id, s } of L) {
      if (!s || !num(s.x) || !num(s.z) || !num(s.h) || seen.size >= 60) continue; seen.add(id); const x = clamp(s.x, -7800, 3400), z = clamp(s.z, -4800, 2300); let o = this.map.get(id); if (o && o.bruto === s) continue;
      if (!o) { o = new Person(x, z, G.aspeto('nelo', 0, -1), { scale: 1 }); o.y = num(s.y) ? s.y : G.w.H(x, z); o.cor = CORES[Math.floor(hash(id.charCodeAt(0) + id.charCodeAt(1) * 7.3, id.charCodeAt(2) + id.charCodeAt(3) * 3.1) * CORES.length)]; o.novo = 1; o.jog = 1; o.sl = []; o.idR = id; o.fc = new Map(); o.fp = new Map(); o.ign = new Map(); this.map.set(id, o); } o.bruto = s;
      const nome = texto(s.n, 16) || 'Jogador'; if (o.tag !== nome) { o.tag = nome; if (o.novo) { o.novo = 0; o.ti = s.ti; G.hud.toast(nome + ' está na vila', 'good'); entraram.push(o); const v = num(s.ve) ? s.ve : 0; o.versao = v; if (v !== VERSAO) G.hud.toast(v > VERSAO ? `${nome} tem uma versão mais nova. Recarrega a página para jogarem os dois na mesma.` : `${nome} tem uma versão antiga e precisa de recarregar a página.`, 'bad'); } else mudouNome = true; }
      const lk = [s.he, s.of, s.cb, Array.isArray(s.ap) ? s.ap.join('.') : ''].join(); if (lk !== o.lk) { o.lk = lk; o.look = G.aspeto(s.he, num(s.of) ? s.of | 0 : 0, num(s.cb) ? s.cb | 0 : -1, s.ap); }
      o.to = { x, z, y: num(s.y) ? clamp(s.y, -200, 600) : null, h: s.h, vx: num(s.vx) ? clamp(s.vx, -70, 70) : 0, vz: num(s.vz) ? clamp(s.vz, -70, 70) : 0, t: agora };
      const ty = typeof s.c === 'string' && Object.hasOwn(TYPES, s.c) ? s.c : null, cc = num(s.cc) ? s.cc & 0xffffff : 0xffffff; if (ty !== o.ty) { o.ty = ty; o.car = ty ? new Vehicle(ty, x, z, s.h, G.w, cc) : null; if (o.car) { o.x = x; o.z = z; o.h = s.h; o.car.driver = o; o.car.rem = { o, nid: 0, vn: 0 }; } else { o.x = x; o.z = z; o.y = o.to.y ?? o.y; } } else if (o.car) o.car.col.set(cc); if (o.car) { o.car.hp = o.car.t.hp * (num(s.vd) ? clamp(s.vd, 0, 1) : 1); this.poeVidros(o.car, s.vb); this.poeExtra(o.car, s.ex); ouveCabine(G,o.car,s.cab); o.car.rem.vn = num(s.vn) ? s.vn : 0; o.car.origem = Array.isArray(s.vo) ? s.vo : null; o.car.dono = donoDe(s.dn); } o.av = num(s.av) ? s.av : null; o.pa = !o.car && Array.isArray(s.pa) && typeof s.pa[0] === 'string' && num(s.pa[1]) && s.pa[2] >= 1 && s.pa[2] <= 3 ? s.pa : null;
      const F = num(s.f) ? s.f | 0 : 0; o.arma = F & 1 ? ARMAS[s.ar]?.pente ? s.ar : 1 : 0; o.cana = !!(F & 8); o.lunM = !!(F & 32); o.deitado = F & 64 ? 1 : 0; o.tonto = F & 128 ? 1 : 0; if (!(F & 16)) o.recarga = 0; else if (!o.recarga) o.recarga = .001; o.baixo = !!(F & 2); if ((F & 4) && !o.air) { o.voo = 0; o.corre = o.anim > 3 ? 1 : 0; o.lado = 1; } o.air = F & 4 ? 1 : 0; if (num(s.r) && s.r > 0 && !o.rola && !(o.rolaF > agora)) { o.rola = clamp(s.r, .001, .99); o.rolaF = agora + 900; } o.miraA = num(s.mi) ? clamp(s.mi, -1.2, 1.2) : 0; o.poseA = POSES.includes(s.p) ? s.p : null;
      if (num(s.ti) && s.ti !== o.ti) { o.ti = s.ti; this.disparo(o); } if (num(s.mu) && s.mu !== o.mu) { if (o.mu !== undefined) { o.punch = .32; o.arm = !o.arm; } o.mu = s.mu; } { const n = num(s.hp) ? s.hp : 100; if (n < (o.hpS ?? 100) - 2 && !o.car && !o.banco && !(G.time - (o.sangT ?? -9) < .8)) sangra(G, o, { x: o.x + Math.sin(o.h), z: o.z + Math.cos(o.h) }, .7); o.hpR = o.hpS = n; }
      // as pessoas e os carros vêm em metade das mensagens; wt diz se são novos
      if (s.wt !== undefined && s.wt !== o.wt) { const novo = o.wt === undefined; o.wt = s.wt; o.sl = Array.isArray(s.sl) ? s.sl.slice(0, 60).filter(Number.isInteger) : []; for (const v of [...G.cars]) if (v.slot && o.sl.includes(v.slot.i) && v !== G.mont?.v) G.rm(v); this.fantasmas(o, s.co, s.pe, agora); if (novo) G.cede(o, num(s.de) ? s.de : 0); }
      const E = Array.isArray(s.ev) ? s.ev.filter(e => Array.isArray(e) && num(e[0])) : []; if (o.evU === undefined) o.evU = E.reduce((m, e) => Math.max(m, e[0]), 0); for (const e of E) if (e[0] > o.evU) { o.evU = e[0]; this.recebe(o, e); }
      const m = s.m; if (m && typeof m.t === 'string' && m.i !== o.mi) { o.mi = m.i; const t = texto(m.t, 80); if (t) o.say = { t, u: G.time + 5 }; }
      if (this.sala && !this.sala.fixa) { const n = texto(s.sn, 24); if (n && !this.sala.nome) { this.sala.nome = n; mudouNome = true; } if (s.pb === 1 && !this.sala.dono) this.sala.pub = true; } }
    for (const [k, o] of this.map) if (!seen.has(k)) { if (this.lig) this.herda(o); this.map.delete(k); G.hud.toast((o.tag || 'Um jogador') + ' saiu'); sairam.push(o); } this.junta(); const n = this.list.length + 1; if (n !== this.n) { this.n = n; const e = document.getElementById('onl'); e.hidden = n < 2; e.textContent = n + ' na sala'; mudouNome = true; } for (const o of entraram) { G.tel?.aoEntrar(o); G.voz?.aoEntrar(o); } for (const o of sairam) { G.tel?.aoSair(o); G.voz?.aoSair(o); } if (mudouNome) G.tel?.atualizaJogadores();
  }
  disparo(o) { const G = this.G, W = ARMAS[o.arma || 1]; for (const p of G.peds) if (Math.hypot(p.x - o.x, p.z - o.z) < (W.boca > 1 ? 50 : 32) && ['walk', 'stand', 'seat', 'wait'].includes(p.st)) G.scare(p, o, 9); const f = G.focus(), d = Math.hypot(o.x - f.x, o.z - f.z); if (d > 160 || G.state !== 'play') return; o.coice = 1; if (W.cicla) o.ciclo = 1; else salta(G, o, 1); G.snd.sfx(W.som, clamp(1.1 - d / (W.boca > 1 ? 130 : 90), .06, 1)); const A = o.ap && posArma(o.ap), yaw = A ? o.ap.yaw : o.h, S = Math.sin(yaw), C = Math.cos(yaw), p = A ? { x: A[0] + S * .22, y: A[1] + .08, z: A[2] + C * .22 } : { x: o.x + S * W.boca, y: o.y + 1.42, z: o.z + C * W.boca }; G.glow.emit({ ...p, life: .05, s: .75, r: 1, gg: .8, b: .42 }); G.smoke.emit({ ...p, life: .5, s: .12, grow: .5, a: .3, vy: .4, r: .75, gg: .75, b: .75 }); }
  tick(dt) {
    if (!this.lig) return; const G = this.G, S = this.sala; if ((this.t -= dt) < 0) { this.t = .1; const e = this.estado(), k = JSON.stringify(e); if (k !== this.ult || (this.par = (this.par || 0) + 1) > 15) { this.ult = k; this.par = 0; this.lig.envia(e); } }
    if ((this.ta = (this.ta || 0) - dt) < 0) { this.ta = 2; this.rede.anuncia(S.pub && this.lig.primeiro() ? { c: S.c, s: S.nome || '', n: this.list.length + 1 } : null); }
    const agora = performance.now(); for (const o of this.list) {
      const q = o.to, a = Math.min(.35, (agora - q.t) / 1000), X = q.x + q.vx * a, Z = q.z + q.vz * a, px = o.x, pz = o.z, k = o.car ? 7 : 10; if (Math.hypot(X - o.x, Z - o.z) > 25) { o.x = X; o.z = Z; o.y = q.y ?? o.y; } else { o.x = damp(o.x, X, k, dt); o.z = damp(o.z, Z, k, dt); } o.h += wrap(q.h - o.h) * (1 - Math.exp(-11 * dt)); o.y = q.y === null ? G.w.H(o.x, o.z) : damp(o.y, q.y, 12, dt);
      const v = Math.min(8, Math.hypot(o.x - px, o.z - pz) / Math.max(dt, .001)); o.anim = damp(o.anim, v, 12, dt); if (o.anim < .15) o.anim = 0; { const q = o.poseA, c = q === 'cai', g = q === 'ergue'; o.setPose(c || g ? 'down' : q); o.mc = q === 'maca' ? (o.mc || 0) + dt : 0; if (c) o.cai = Math.min(.95, (o.cai || .001) + dt / .95); else if (o.cai) o.cai = Math.min(1, o.cai + dt * 4); o.ergue = g ? Math.min(.999, (o.ergue || .001) + dt / 2.1) : 0; if (o.pose === 'down') o.anim = 0; } o.tomba = damp(o.tomba || 0, o.tonto || 0, 6, dt); if (o.tomba < .01) o.tomba = 0; o.baixa = damp(o.baixa || 0, o.baixo ? 1 : 0, 9, dt); if (o.baixa < .01) o.baixa = 0; o.deita = damp(o.deita || 0, o.deitado, 7, dt); if (o.deita < .01) o.deita = 0; o.mira = damp(o.mira || 0, o.miraA || 0, 12, dt); o.coice = Math.max(0, (o.coice || 0) - dt * 9); { const W = ARMAS[o.arma || 0]; if (o.ciclo > 0) gesto(G, o, W, dt, clamp(.8 - Math.hypot(o.x - G.focus().x, o.z - G.focus().z) / 25, 0, 1)); if (o.recarga > 0) o.recarga = W.umaUma ? (o.recarga + dt / W.recarga) % 1 || .001 : Math.min(.999, o.recarga + dt / (W.recarga || 1)); } if (o.air) o.voo = Math.min(1, (o.voo || 0) + dt / .72); if (o.rola) { o.rola += dt / .83; if (o.rola >= 1) o.rola = 0; } o.tick(dt);
      if (o.say && o.say.u < G.time) o.say = null; if (o.car) { const c = o.car; c.spin += (q.vx * Math.sin(c.h) + q.vz * Math.cos(c.h)) * dt; c.vx = q.vx; c.vz = q.vz; c.x = o.x; c.z = o.z; c.h = o.h; c.v = Math.hypot(c.vx, c.vz); const roll=c.roll; c.pousa(dt); if (c.t.bike) c.roll=damp(roll,c.curva||0,12,dt); if (c.fu) marcas(G, c, dt); if (c.porta) porta(c, dt, G); o.y = c.y; }
      for (const c of o.fc.values()) { const q = c.para, a = Math.min(.45, (agora - q.t) / 1000), X = q.x + q.vx * a, Z = q.z + q.vz * a; if (Math.hypot(X - c.x, Z - c.z) > 20) { c.x = X; c.z = Z; } else { c.x = damp(c.x, X, 7, dt); c.z = damp(c.z, Z, 7, dt); } c.h += wrap(q.h - c.h) * (1 - Math.exp(-11 * dt)); c.vx = q.vx; c.vz = q.vz; c.spin += (q.vx * Math.sin(c.h) + q.vz * Math.cos(c.h)) * dt; c.v = Math.hypot(c.vx, c.vz); c.pousa(dt); if (c.fu) marcas(G, c, dt); if (c.porta) porta(c, dt, G); }
      for (const p of o.fp.values()) { const q = p.para, px = p.x, pz = p.z, a = Math.min(.4, (agora - q.t) / 1000), X = q.x + q.vx * a, Z = q.z + q.vz * a; if (Math.hypot(X - p.x, Z - p.z) > 15) { p.x = X; p.z = Z; } else { p.x = damp(p.x, X, 8, dt); p.z = damp(p.z, Z, 8, dt); } p.y = q.y === null ? G.w.H(p.x, p.z) : damp(p.y, q.y, 12, dt); p.h += wrap(q.h - p.h) * (1 - Math.exp(-11 * dt)); p.anim = damp(p.anim, Math.min(8, Math.hypot(p.x - px, p.z - pz) / Math.max(dt, .001)), 12, dt); if (p.anim < .15 || p.pose === 'down') p.anim = 0; p.tick(dt); } }
    for (const o of this.list) { const v = o.pa && this.acha(o.pa[0], o.pa[1]); if (!v || o.pa[2] >= lugares(v.t)) { o.banco = null; continue; } const n = o.pa[2], [x, y, z] = banco(v.t, n), S = Math.sin(v.h), C = Math.cos(v.h); o.banco = { v, n }; o.x = v.x + C * x + S * z; o.z = v.z - S * x + C * z; o.y = v.y + y; o.h = v.h; o.anim = 0; }
    for (const o of this.list) { const v = o.car || o.banco?.v; aponta(o, v, o.car ? 0 : o.banco?.n || 0, o.av, !!v && o.av !== null && o.av !== undefined, dt); }
  }
  draw(crowd, vis) { for (const o of this.list) if (!o.car && !o.banco) crowd.draw(o.pa ? { ...o, pose: 'passa', anim: 0 } : o); for (const p of this.agentes) if (vis(p, 4, 130)) crowd.draw(p); }
}
export { codigo };
