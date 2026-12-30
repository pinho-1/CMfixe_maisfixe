import { W } from './saosebastiao.js';
import { FOGOS } from './sebastiaocenario.js';
import { Person, randomLook, GANGA } from './actors.js';
import { ARMAS, gesto } from './pistola.js';
import { parteUm } from './vehicles.js';
import { $ } from './hud.js';
import { Animais } from './animais.js';
import { baixa } from './movimento.js';
import { clamp, lerp, rnd, pick, TAU, wrap, dist } from './util.js';

// A malta do Bairro de São Sebastião. Quem o jogo gera dentro do bairro é de lá: anda pelas ruas ou junta-se à volta do lume e da música, e mete-se com quem passa.
// Um crime dentro do bairro põe-nos todos contra o jogador, com pedras, facas, pistolas e caçadeiras, até ele morrer ou sair.
// Quem sai vivo fica marcado: durante MARCA segundos atacam-no se voltar, e os poucos que andam pela vila também, se o virem.
export const MARCA = 15 * 60;
const FOLGA = 14, LONGE = 135, FORA = 165, VILA = 2, VILA_MARCADO = 4, JUNTOS = .45, ABRIGAM = .7;   // JUNTOS: parte da gente nova que vai para os sítios de convívio. ABRIGAM: parte de quem tem arma de fogo que luta atrás de abrigos
// onde se juntam: [u, v, quantos cabem, pose]. Ficam em roda, virados uns para os outros
const GRUPOS = [[48.6, 13.2, 3, 'talk'], [54.4, 12.6, 2, null], ...FOGOS.map(([u, v]) => [u, v, 3, 'talk']), [1.2, 5, 2, 'talk'], [63, 3.2, 2, null], [100, 21, 2, 'talk'], [21, 21.2, 1, null]];
const FEROS = ['pedra', 'pistola', 'faca', 'pedra', 'cacadeira', 'faca', 'pistola', 'pedra'], NUM = { pistola: 1, cacadeira: 2 };

// o que dizem os guardas parados à entrada do bairro
const MEDOS = ['Ui, para ali não entro!', 'Se entro ali, conhecem-me logo pela cabeça.', 'Vai tu à frente, que eu cubro-te. Daqui.', 'O meu turno acaba mesmo aqui nesta esquina.', 'Eu? Eu tenho filhos para criar.', 'Isto já não é da nossa zona, pois não?', 'Ele há de sair. Eu espero. Tenho tempo.', 'Da última vez fiquei sem os pneus.', 'Põe no relatório que não vimos nada.', 'Pagam-me para multar carros, não é para isto.', 'Chama reforços. Muitos. E que vão eles.', 'Entrar ali? Nem com o carro emprestado!'];
export const BOCAS = ['Me cago na tua raça!', 'Cara dum sapo!', 'Baza daqui, ó cara dum sapo.', 'Me cago na tua raça, pá!', 'Que é que queres daqui, ó palhaço?', 'Estás perdido, ó totó?', 'Baza daqui, cromo.', 'Olha-me este parvalhão.', 'Ó artista, isto aqui não é para turistas.', 'Com essa cara até o espelho foge.', 'Estás a olhar para onde, ó morcão?', 'Ó nabo, a saída é por ali.', 'Tanta rua e tinhas de vir cheirar para esta.', 'Vieste de pijama ou é mesmo assim que andas?', 'Quem é que deixou entrar este banana?', 'Circula, pá, que me tapas o sol.', 'Que andar é esse, ó pato?', 'Cheira-me a medricas.'],
  GRITOS = ['Me cago na tua raça!', 'Anda cá, cara dum sapo!', 'Apanhem-no!', 'Daqui não sais inteiro!', 'Vais pagar por isso!', 'Cerquem o gajo!', 'No nosso bairro ninguém faz isso!', 'Anda cá, ó valente!', 'Tapem-lhe a saída!', 'Agora é que vais ver!'], VOLTOU = ['Olha quem ele é! Voltou!', 'Tiveste a lata de voltar?', 'É ele outra vez! Apanhem-no!'], VISTO = ['É este! O do bairro!', 'Pensavas que te esquecíamos?', 'Olha quem anda por aqui!'];

const X0 = .47, Z0 = .8827;   // os eixos das ruas, como em saosebastiao.js
// limites do bairro, nos eixos das ruas (ver saosebastiao.js), com o terreiro da sucata
const uv = (x, z) => [(x + 83) * X0 + (z - 636.7) * Z0, -(x + 83) * Z0 + (z - 636.7) * X0], CAIXAS = [[-8, 127, -31, 52], [71, 102, 50, 67]];
export const fora = (x, z) => { const [u, v] = uv(x, z); return Math.min(...CAIXAS.map(([a, b, c, d]) => Math.hypot(Math.max(a - u, 0, u - b), Math.max(c - v, 0, v - d)))); };

// mapa do chão em quadrados de um metro, para darem a volta às casas em vez de esbarrarem nelas
const GU = -12, GV = -34, NU = 144, NV = 103, VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
class Mapa {
  constructor(w) { this.w = w; this.livre = new Uint8Array(NU * NV); this.d = new Uint16Array(NU * NV); this.fila = new Int32Array(NU * NV); this.n = 0; }
  // livre: 1 cabe lá uma pessoa, 2 e 4 não há parede até ao quadrado seguinte em u e em v
  passa(i, k) { const L = this.livre; return k === 0 ? L[i] & 2 : k === 1 ? L[i - 1] & 2 : k === 2 ? L[i] & 4 : L[i - NU] & 4; }
  // mede uns quantos quadrados de cada vez, para o jogo não prender
  mede(k = 700) { for (const F = NU * NV; k-- && this.n < F; this.n++) { const [x, z] = this.meio(this.n), y = this.w.T0(x, z) + .1; let m = this.w.push(x, z, .36, y + .2).n ? 0 : 1; for (const [k, j] of [[2, 1], [4, NU]]) { const [X, Z] = this.meio(this.n + j); if (this.w.ray(x, z, X, Z, y + .35, this.w.T0(X, Z) + .45) >= 1) m |= k; } this.livre[this.n] = m; } return this.n >= NU * NV; }
  meio(i) { return W(GU + i % NU + .5, GV + (i / NU | 0) + .5); }
  casa(x, z) { const [u, v] = uv(x, z), a = Math.floor(u - GU), b = Math.floor(v - GV); return a < 0 || b < 0 || a >= NU || b >= NV ? -1 : b * NU + a; }
  // distância a pé de cada quadrado até ao alvo
  espalha(f, carros) {
    const { d, fila, livre } = this; d.fill(65535); const s = this.casa(f.x, f.z); this.ok = 0; if (s < 0) return; let m = 0, n = 0;
    for (const v of carros) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const i = this.casa(v.x + a, v.z + b); if (i < 0 || !(livre[i] & 1)) continue; const [x, z] = this.meio(i), dx = x - v.x, dz = z - v.z, S = Math.sin(v.h), C = Math.cos(v.h); if (Math.abs(dx * S + dz * C) < v.t.half + v.t.r + .3 && Math.abs(dz * S - dx * C) < v.t.w / 2 + .35) d[i] = 65534; }
    // quem está em cima de um telhado ou encostado a uma parede conta pelos quadrados livres mais perto
    const su = s % NU, sv = s / NU | 0; for (let r = 0; r < 9 && !n; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const p = su + a, q = sv + b, i = q * NU + p; if (Math.max(Math.abs(a), Math.abs(b)) !== r || p < 0 || q < 0 || p >= NU || q >= NV || !(livre[i] & 1) || d[i] === 65534) continue; d[i] = r; fila[n++] = i; }
    while (m < n) { const i = fila[m++], u = i % NU, v = i / NU | 0; for (let k = 0; k < 4; k++) { const p = u + VIZ[k][0], q = v + VIZ[k][1], j = q * NU + p; if (p < 0 || q < 0 || p >= NU || q >= NV || !(livre[j] & 1) || d[j] !== 65535 || !this.passa(i, k)) continue; d[j] = d[i] + 1; fila[n++] = j; } } this.ok = n > 0;
  }
  // rumo a seguir a partir de um ponto, ou null se não houver caminho
  // devagar: bateu numa esquina, por isso passa pelo meio de cada quadrado em vez de cortar caminho
  rumo(p, devagar) {
    if (!this.ok) return null; const { d, livre } = this; let i = this.casa(p.x, p.z); if (i < 0) return null;
    // encostado a um muro ou a um carro: primeiro sai para o quadrado com caminho mais perto
    if (d[i] >= 65534) { let b = -1, bd = 9; const u = i % NU, v = i / NU | 0; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const q = u + a, r = v + c, j = r * NU + q; if (q < 0 || r < 0 || q >= NU || r >= NV || d[j] >= 65534) continue; const [x, z] = this.meio(j), l = Math.hypot(x - p.x, z - p.z); if (l < bd && this.w.ray(p.x, p.z, x, z, p.y + .35, p.y + .45) >= 1) { bd = l; b = j; } } if (b < 0) return null; const [x, z] = this.meio(b); return Math.atan2(x - p.x, z - p.z); }
    if (devagar && p.meioQ !== i) { const [x, z] = this.meio(i); if (Math.hypot(x - p.x, z - p.z) > .15) return Math.atan2(x - p.x, z - p.z); p.meioQ = i; }
    for (let passo = 0; passo < (devagar ? 1 : 2); passo++) { const u = i % NU, v = i / NU | 0; let b = -1, bd = d[i] >= 65534 ? 65534 : d[i]; for (let k = 0; k < 8; k++) { const [a, c] = VIZ[k], q = u + a, r = v + c, j = r * NU + q; if (q < 0 || r < 0 || q >= NU || r >= NV || !(livre[j] & 1) || d[j] >= bd || k < 4 && !this.passa(i, k) || k > 3 && !(d[v * NU + q] < 65534 && d[r * NU + u] < 65534 && this.passa(i, a > 0 ? 0 : 1) && this.passa(i, c > 0 ? 2 : 3) && this.passa(v * NU + q, c > 0 ? 2 : 3) && this.passa(r * NU + u, a > 0 ? 0 : 1))) continue; bd = d[j]; b = j; } if (b < 0) break; i = b; }
    const [x, z] = this.meio(i), l = Math.hypot(x - p.x, z - p.z); return l < .05 ? null : Math.atan2(x - p.x, z - p.z);
  }
}

export class Gangue {
  constructor(G) { this.G = G; this.mapa = new Mapa(G.w); this.pedras = []; this.bichos = new Animais(G); this.limpa(); }
  limpa() { this.hostil = false; this.marca = 0; this.t = this.tv = this.tb = this.tiroT = this.mT = this.bat = 0; this.cheio = this.avisou = false; this.pedras.length = 0; this.bichos.limpa(); if (this.G.peds) this.G.peds = this.G.peds.filter(p => !p.gang); }
  // o que se grava: quem sai do jogo a meio da perseguição fica marcado na mesma
  resto() { return this.G.morto ? 0 : this.hostil ? MARCA : Math.ceil(this.marca); }
  daqui() { return this.G.peds.filter(p => p.gang && !p.vila); }
  // está a atacar o jogador? Defender-se de quem ataca não é crime
  ataca(p) { return p.st === 'gang' && (this.hostil || !!p.vila); }

  // chamado por cada crime, tenha ou não sido visto pela Guarda
  crime(x) { this.bichos.assusta(x); if (fora(x.x, x.z) > 0 && fora(this.G.P.x, this.G.P.z) > 0) return; this.zanga(GRITOS); }
  zanga(frases) {
    if (this.hostil) return; const G = this.G; this.hostil = true; this.arma(); G.hud.toast('O bairro inteiro virou-se contra ti. Foge!', 'bad'); G.snd.sfx('bad');
    const L = this.daqui().filter(p => p.pose !== 'down').sort((a, b) => dist(a, G.focus()) - dist(b, G.focus())); L.forEach((p, i) => { p.cd = rnd(.5, 1.6) + i * .12; if (i < 3) G.bubble(pick(frases), p); });
  }
  // toda a gente do bairro larga o que está a fazer e vai atrás do jogador
  arma() { for (const p of this.daqui()) if (p.st !== 'gang' && p.pose !== 'down' && p.st !== 'puxado') { this.G.solta(p); p.st = 'gang'; p.cd = rnd(.5, 2); p.setPose(null); } }
  acalma() { this.hostil = false; for (const p of this.daqui()) { if (p.pose === 'aim') p.setPose(null); p.arma = 0; p.fero = null; p.volta = 0; this.larga1(p); } }

  passo(dt) {
    const G = this.G, f = G.focus(), d = fora(f.x, f.z); if (d < 260 && !this.mapa.pronto) this.mapa.pronto = this.mapa.mede();
    if (G.morto || G.maca) { if (this.hostil || this.marca) { this.acalma(); this.marca = 0; for (const p of G.peds) if (p.gang && p.vila) this.larga(p); } }
    else if (this.hostil) { if (d > FOLGA) { this.acalma(); this.marca = MARCA; G.hud.toast('Saíste vivo, mas ficaste marcado. Durante 15 minutos, quem for do bairro ataca-te se te vir.', 'bad'); G.save(); } }
    else if (this.marca > 0) { if (d <= 0) this.zanga(VOLTOU); else if ((this.marca -= dt) <= 0) { this.marca = 0; G.hud.toast('No bairro já se esqueceram de ti.', 'good'); } }
    if ((this.t -= dt) < 0) { this.t = .5; if (this.hostil) this.arma(); this.visita(d); if (!this.G.stars) this.calados = 1; this.parados(f); this.vigia(f); this.vila(f, d); this.mostra(); }
    if (this.hostil && this.mapa.pronto && (this.mT -= dt) < 0) { this.mT = .4; this.mapa.espalha(f, [...G.cars, ...G.online.cars].filter(v => v !== G.dentro && Math.abs(v.vx) + Math.abs(v.vz) < 1 && dist(v, f) < 90)); }
    this.voam(dt); this.bichos.passo(dt, this.hostil, (x, z) => { const i = this.mapa.casa(x, z); return i >= 0 && this.mapa.livre[i] & 1; }); if (d < 90) this.ambiente(dt, f);
  }

  // ---------- quem está onde
  passa(r) { return r.bairro ??= r.pts.some(q => fora(q.x, q.z) < 3); }   // esta rua toca no bairro?
  la(q) { return fora(q.x, q.z) <= 0; }
  // Chamado por cada pessoa que o jogo gera na rua (populate): se calhou dentro do bairro, é de lá. visto(x, z) diz se aí aparecia à frente dos olhos do jogador
  adota(p, visto) {
    if (!this.la(p)) return; const G = this.G; p.sem = GANGA + 1 + (Math.random() * 9e5 | 0); p.look = randomLook({}, p.sem); p.gang = 1; p.fe = pick(FEROS);
    if (p.st !== 'seat' && Math.random() < JUNTOS) { const L = this.sitios().filter(q => !visto(q.x, q.z) && !G.peds.some(o => dist(o, q) < .8) && !G.online.agentes.some(o => dist(o, q) < .8)); if (L.length) { const q = pick(L); Object.assign(p, { x: q.x, z: q.z, y: G.w.H(q.x, q.z), h: q.h, base: q, st: 'gang', quieto: 1 }); p.setPose(q.danca ? 'dance' : q.pose); } }
    if (this.hostil) { p.st = 'gang'; p.quieto = 0; p.cd = rnd(1, 3); if (p.seat) { G.solta(p); p.setPose(null); } }
  }
  sitios() { const w = this.G.w; return this.lugares ||= GRUPOS.flatMap(([u, v, n, pose], g) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + g, r = n > 1 ? 1.35 : 0, [cx, cz] = W(u, v), [x, z] = W(u + Math.cos(a) * r, v + Math.sin(a) * r), q = { x, z }; for (let k = 0; k < 4; k++) { const h = w.push(q.x, q.z, .4, w.T0(q.x, q.z) + .3); if (!h.n) break; q.x = h.px; q.z = h.pz; } return { ...q, h: n > 1 ? Math.atan2(cx - q.x, cz - q.z) : rnd(TAU), pose: i % 2 ? null : pose, danca: g === 0 && i === 2 }; })); }
  // os bichos mudam de cada vez que se chega ao bairro
  visita(d) {
    if (d > FORA) { if (this.cheio) { this.cheio = false; this.bichos.limpa(); } return; } if (d > LONGE || this.cheio || !this.mapa.pronto) return; this.cheio = true; const w = this.G.w;
    this.bichos.chega((t, n) => { for (let k = 0; k < 40; k++) { const c = t === 'cao', [x, z] = c ? W(rnd(5, 110), rnd(-20, 44)) : !n ? W(rnd(14, 60), rnd(-31.5, -28.5)) : Math.random() < .6 ? W(rnd(75, 98), rnd(52, 63)) : W(rnd(2, 18), rnd(42, 50)), i = this.mapa.casa(x, z); if (i >= 0 && this.mapa.livre[i] & 1 && !w.push(x, z, c ? .5 : 1.1, w.T0(x, z) + .3).n && !this.G.cars.some(v => Math.hypot(v.x - x, v.z - z) < 4) && this.tem(x, z)) return { x, z }; } return null; });
  }
  // dá para lá chegar a pé a partir da rua? (há quadrados livres fechados dentro das casas)
  tem(x, z) { const [a, b] = W(3, 0); if (!this.rua) { this.mapa.espalha({ x: a, z: b }, []); this.rua = this.mapa.d.slice(); } return this.rua[this.mapa.casa(x, z)] < 65534; }
  // quem é do bairro dá meia volta quando sai, e quem não é (guardas incluídos) não entra
  vigia(f) {
    const G = this.G; for (const p of G.peds) { if (p.st !== 'walk' || p.vila || !p.r || p.pose === 'down') continue; const e = fora(p.x, p.z), mau = p.gang ? e > 3 : e <= 0; if (!mau) { if (p.gang ? e <= 0 : e > 5) p.virou = 0; continue; } if (p.virou) continue; p.virou = 1; p.side *= -1; const x = p.x, z = p.z; G.pedRoute(p, p.r, p.to); let b = 0; p.route.forEach((q, i) => { if (Math.hypot(q.x - x, q.z - z) < Math.hypot(p.route[b].x - x, p.route[b].z - z)) b = i; }); p.route.splice(0, b); }
    if (G.dentro && f.speed > 6 || G.morto || this.hostil || G.time < this.tb) return; let b = null, bd = 7.5; for (const p of G.peds) if (p.gang && !p.vila && p.pose !== 'down' && ['walk', 'stand', 'seat', 'gang'].includes(p.st)) { const e = dist(p, f); if (e < bd) { bd = e; b = p; } } if (b) this.boca(b);
  }
  boca(p) { this.tb = this.G.time + rnd(2.4, 4.2); this.fila = this.fila?.length ? this.fila : [...BOCAS].sort(() => Math.random() - .5); this.G.bubble(this.fila.pop(), p); }

  // ---------- a Guarda também tem medo do bairro: pára à entrada e espera cá fora
  // carro da patrulha: devolve true enquanto está parado por causa disto
  trava(v, f, dt) {
    const e = fora(v.x, v.z); if (e > 60 || v.ai.out) return false; const la = this.la(f), l = 7 + v.speed * 1.15, S = Math.sin(v.h), K = Math.cos(v.h); let perto = e <= 1; for (const k of [.35, .7, 1]) if (fora(v.x + S * l * k, v.z + K * l * k) < 3) perto = true;
    if (!la && !v.ai.route?.slice(0, 6).some(q => fora(q.x, q.z) < 2)) return false; if (!perto) { v.ai.medo = 0; return false; }
    v.ai.medo = (v.ai.medo || 0) + dt; if (!la) { v.ai.rt -= dt; if (v.ai.rt < 0) return false; if (v.ai.medo > 8 && dist(v, f) > 70) { this.G.rm(v); return true; } }
    const s = Math.abs(v.v); v.steer *= .9; v.thr = s > .9 ? -Math.sign(v.v) : 0; v.hand = s > .9 ? 0 : 1; if (la && !this.avisou && dist(v, f) < 90) { this.avisou = true; this.G.hud.toast('A Guarda não se mete no bairro. Ficou à espera cá fora.'); } if (la && s < 1) this.lamenta(v, f); return true;
  }
  // um guarda de cada vez, com a fala de quem está no carro por cima do tejadilho. Em cada busca as duas primeiras são sempre as mesmas, e ouvem-se de qualquer ponto do bairro (bubbles, em game.js)
  lamenta(q, f) { const G = this.G; if (G.stars && this.calados !== 0) { this.calados = this.tg = 0; this.filaG = null; } if (G.time < (this.tg || 0) || G.morto || dist(q, f) > 160) return; if (!this.filaG?.length) { const [a, b, ...o] = MEDOS; this.filaG = this.filaG ? [...MEDOS].sort(() => Math.random() - .5) : [...o.sort(() => Math.random() - .5), b, a]; } this.tg = G.time + (this.filaG.length === MEDOS.length ? 4.5 : G.stars ? rnd(6, 10) : rnd(12, 20)); G.bubble(this.filaG.pop(), q); q.say.longe = 1; }
  // acabou a busca com o carro à porta: fica ali encostado, sem sirene, e some-se quando ninguém estiver a olhar. Se voltar a haver busca, segue
  espera(v) { if (fora(v.x, v.z) > 45) return false; v.ai = { kind: 'espera', era: v.ai, t: this.G.time + 25 }; v.thr = 0; v.hand = 1; return true; }
  parados(f) { const G = this.G; for (const v of [...G.cars]) if (v.ai?.kind === 'espera') { v.thr = 0; v.hand = 1; const dx = v.x - f.x, dz = v.z - f.z, d = Math.hypot(dx, dz); if (G.time > v.ai.t && d > 28 && (dx * Math.sin(G.camYaw) + dz * Math.cos(G.camYaw)) / d < .2) G.rm(v); else if (this.la(f)) this.lamenta(v, f); } }
  // guarda a pé: devolve o rumo de saída se já lá estiver dentro, 'para' à beira do bairro, ou null
  medo(p, a) { const e = fora(p.x, p.z); if (e > 4) return null; if (e <= 0) { const [u, v] = uv(p.x, p.z), L = [[u + 8, -1, 0], [127 - u, 1, 0], [v + 31, 0, -1], [52 - v, 0, 1]].sort((a, b) => a[0] - b[0])[0]; return Math.atan2(L[1] * X0 - L[2] * Z0, L[1] * Z0 + L[2] * X0); } return fora(p.x + Math.sin(a) * 2, p.z + Math.cos(a) * 2) < e ? 'para' : null; }

  // Pela vila andam poucos, a passear como os outros. Só atacam quem estiver marcado
  vila(f, d) {
    const G = this.G, L = G.peds.filter(p => p.vila); for (const p of L) { if (p.pose === 'down') continue; const e = dist(p, f); if (p.st === 'gang') { if (e > 75 || !this.marca || G.morto) this.larga(p); } else if (this.marca > 0 && p.st === 'walk' && !G.morto && e < (G.dentro ? 15 : 30) && !(f.speed > 9) && this.ve(p, f)) { p.st = 'gang'; p.setPose(null); p.cd = rnd(.6, 1.4); G.bubble(pick(VISTO), p); } }
    if (d < 60 || (this.tv -= .5) > 0) return; this.tv = 6; if (L.length >= (this.marca > 0 ? VILA_MARCADO : VILA) || Math.random() < .4) return;
    const c = G.peds.find(p => p.st === 'walk' && !p.gang && !p.keep && p.sem && p.pose !== 'down' && dist(p, f) > 55 && fora(p.x, p.z) > 60 && G.w.ray(p.x, p.z, f.x, f.z, p.y + 1.5, f.y + 1.5) < 1); if (c) { c.sem = GANGA + 1 + (Math.random() * 9e5 | 0); c.look = randomLook({}, c.sem); c.gang = c.vila = 1; c.fe = pick(['pedra', 'faca', 'pedra', 'pistola', 'faca', 'cacadeira']); }
  }
  larga(p) { if (p.st !== 'gang') return; p.st = 'flee'; p.ft = 0; p.fa = p.h; p.arma = 0; p.baixa = 0; this.larga1(p); p.fero = null; if (p.pose === 'aim') p.setPose(null); }
  ve(p, f) { return this.limpo(p.x, p.z, p.y + 1.45, f.x, f.z, f.y + this.alto()); }
  // linha de vista entre dois pontos: param-na as paredes, os muros e os carros (um carro só tapa quem estiver baixo, uma carrinha tapa também quem está de pé)
  limpo(x, z, y, X, Z, Y) {
    const G = this.G, dx = X - x, dz = Z - z, l2 = dx * dx + dz * dz || 1; if (G.w.ray(x, z, X, Z, y, Y) < 1) return false;
    for (const L of [G.cars, G.online.cars]) for (const v of L) { if (v === G.dentro || v.t.bike) continue; const t = clamp(((v.x - x) * dx + (v.z - z) * dz) / l2, 0, 1), a = x + dx * t - v.x, b = z + dz * t - v.z; if (a * a + b * b > 9) continue;
      const S = Math.sin(v.h), C = Math.cos(v.h), M = [v.t.half + v.t.r - .1, v.t.w / 2 - .05], O = [(x - v.x) * S + (z - v.z) * C, (x - v.x) * C - (z - v.z) * S], D = [dx * S + dz * C, dx * C - dz * S]; let p = 0, q = 1; for (let i = 0; i < 2; i++) { if (Math.abs(D[i]) < 1e-6) { if (Math.abs(O[i]) > M[i]) q = -1; continue; } const m = (-M[i] - O[i]) / D[i], n = (M[i] - O[i]) / D[i]; p = Math.max(p, Math.min(m, n)); q = Math.min(q, Math.max(m, n)); }
      if (p < q && lerp(y, Y, (p + q) / 2) < v.y + (v.t.van ? 2.1 : 1.2)) return false; } return true;
  }
  alto() { const P = this.G.P; return this.G.dentro ? 1 : lerp(lerp(1.3, .85, P.baixa || 0), .35, P.deita || 0); }   // quem se agacha atrás de um muro deixa de estar à vista

  // ---------- o que faz cada um: devolve a velocidade e o rumo
  anda(p, dt) {
    const G = this.G, P = G.P, f = G.focus(), d = dist(p, f); p.cd = (p.cd ?? 1) - dt; if (p.baixo || p.baixa) baixa(p, dt); if (p.coice > 0) p.coice = Math.max(0, p.coice - dt * 8); if (p.arma) gesto(G, p, ARMAS[p.arma], dt, clamp(1 - d / 25, 0, 1));
    if (!this.ataca(p) || G.morto || G.maca) return this.sossego(p, dt, d);
    if (p.pose && p.pose !== 'aim') p.setPose(null); const T = G.sala.rumo(p, P), alvo = Math.atan2(T.x - p.x, T.z - p.z), cima = Math.abs(f.y - p.y) > 1.5;
    if (!p.fe) p.fe = 'pedra'; const fe = p.fe === 'faca' && (cima || G.dentro && f.speed > 3) ? 'pedra' : p.fe; p.arma = NUM[fe] || 0; p.fero = p.arma ? null : fe;
    const ve = !T.meio && d < 40 && (p.veT = (p.veT ?? rnd(.2)) - dt) < 0 ? (p.veT = .2, p.vejo = this.ve(p, f)) : p.vejo && !T.meio && d < 40, conversa = G.dlg || G.busy && !G.mont;
    if (p.aimT > 0) { p.aimT -= dt; if (p.aimT <= 0 && p.pose === 'aim') p.setPose(null); return { sp: 0, a: alvo }; }
    if (p.arma && !p.vila && (p.tat ??= Math.random() < ABRIGAM) && !T.meio && !conversa) { const r = this.abriga(p, f, d, dt, alvo); if (r) return r; } else if (p.ab) this.larga1(p);
    const [min, max] = fe === 'pistola' ? [9, 28] : fe === 'cacadeira' ? [5, 15] : fe === 'pedra' ? [6, 19] : [0, 0];
    if (max && ve && d < max && !conversa) {
      if (p.arma && p.cd < .45 && p.pose !== 'aim') p.setPose('aim');
      if (p.cd < 0 && Math.abs(wrap(alvo - p.h)) < .3 && G.time > this.tiroT) { this.tiroT = G.time + (p.arma ? .4 : .15); if (p.arma) this.dispara(p, f, d); else this.atira(p, f, d); return { sp: 0, a: alvo }; }
      if (p.pose === 'aim' || p.cd < .45) return { sp: 0, a: alvo }; if (d < min + 4) return d < min * .6 ? { sp: 2.4, a: alvo + Math.PI * .8 } : { sp: 1.6, a: alvo + (p.id % 2 ? 1.5 : -1.5) };   // entre ataques vai mudando de sítio
    } else if (p.pose === 'aim') p.setPose(null);
    // corpo a corpo: faca, ou o que tiver na mão
    if (d < (G.dentro ? 2.4 : 1.6) && !cima && this.ve(p, f)) { if (p.cd < 0 && !conversa && P.pose !== 'down') { p.cd = rnd(.9, 1.6); p.punch = .32; p.arm = false; const n = fe === 'faca' ? 11 : 6; if (G.dentro) this.noCarro(3, n * .4, p); else G.hurt(n, p); } return { sp: 0, a: alvo }; }
    let a = null; if (d > 4 || !ve) { a = p.vila || T.meio ? null : this.mapa.rumo(p, p.desT > 0); if (cima && !p.vila && !max && d < 5) return { sp: 0, a: alvo }; } if (a === null) { a = alvo; if (p.desT > 0) { p.desT -= dt; a += p.desS * 1.3; } } else if (p.desT > 0) { p.desT -= dt; if (d < 1.2) p.desT = 0; } if (d < 1.2) return { sp: 0, a: alvo };
    return { sp: d > 6 ? 4.9 - p.id % 5 * .12 : 3.2, a: a + this.aparta(p) };
  }
  // ---------- parte de quem tem arma de fogo não corre para o jogador: esconde-se atrás de um muro, de uma esquina ou de um carro, espreita, dispara e volta a baixar-se
  // p.ab: { x, z: onde se esconde; X, Z: de onde dispara; cima: levanta-se por cima do abrigo, em vez de sair para o lado; f: o que está a fazer }
  larga1(p) { p.ab = null; p.baixo = 0; }
  // está escondido do jogador, agachado neste sítio?
  tapado(x, z, f) { return !this.limpo(x, z, this.G.w.T0(x, z) + .85, f.x, f.z, f.y + 1.4); }
  procura(p, f) {
    const G = this.G, w = G.w, M = this.mapa, max = p.arma === 2 ? 13 : 24, bom = p.arma === 2 ? 8 : 13; let b = null, bd = 1e9; for (let k = 0; k < 26; k++) {
      const a = rnd(TAU), r = rnd(.5, 11), i = M.casa(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r); if (i < 0 || !(M.livre[i] & 1) || M.d[i] >= 65534) continue; const [x, z] = M.meio(i), e = Math.hypot(x - f.x, z - f.z), n = Math.hypot(x - p.x, z - p.z) + Math.abs(e - bom) * .5; if (n >= bd || e < 6 || e > max || G.peds.some(q => q !== p && q.ab && q.pose !== 'down' && Math.hypot(q.ab.x - x, q.ab.z - z) < 1.4)) continue;
      const y = w.T0(x, z), Y = f.y + 1.2; if (!this.tapado(x, z, f) || !this.limpo(p.x, p.z, p.y + .4, x, z, y + .4)) continue; if (this.limpo(x, z, y + 1.45, f.x, f.z, Y)) { b = { x, z, X: x, Z: z, cima: 1 }; bd = n; continue; }
      for (const s of [-1, 1]) { const X = x + s * (f.z - z) / e * 1.05, Z = z - s * (f.x - x) / e * 1.05, h = w.T0(X, Z); if (w.push(X, Z, .32, h + .2).n || !this.limpo(x, z, y + .4, X, Z, h + .4) || !this.limpo(X, Z, h + 1.45, f.x, f.z, Y)) continue; b = { x, z, X, Z }; bd = n; break; } } return b;
  }
  abriga(p, f, d, dt, alvo) {
    const G = this.G; p.abT = (p.abT || 0) - dt; let A = p.ab; if (d < 4.5 || d > 32 || G.dentro && f.speed > 4) { if (A) this.larga1(p); return null; }
    if (!A) { if (p.abT > 0 || G.time < (this.abG || 0) || !this.mapa.ok) return null; this.abG = G.time + .1; p.abT = rnd(1, 2); A = p.ab = this.procura(p, f); if (!A) return null; A.f = 'vai'; A.t = 5; A.ate = G.time + rnd(9, 16); A.nada = 0; if (p.pose === 'aim') p.setPose(null); }
    const ir = (x, z, sp) => { const e = Math.hypot(x - p.x, z - p.z); return e < .28 ? null : { sp: e < 1 ? Math.min(sp, 2.2) : sp, a: Math.atan2(x - p.x, z - p.z) }; }, quieto = { sp: 0, a: alvo }; A.t -= dt;
    if (A.f === 'vai') { const r = ir(A.x, A.z, 4.9); if (r) { p.baixo = 0; if (A.t < 0) { this.larga1(p); return null; } return r; } A.f = 'baixo'; A.t = rnd(.6, 1.5); }
    if (A.f === 'baixo') { p.baixo = 1; if (p.pose === 'aim') p.setPose(null); if ((A.v = (A.v || 0) - dt) < 0) { A.v = .4; if (!this.tapado(p.x, p.z, f) || G.time > A.ate) { this.larga1(p); p.abT = 0; return quieto; } } if (A.t < 0) { A.f = 'espreita'; A.t = 2.8; A.n = p.arma === 2 ? 1 : rnd() < .5 ? 2 : 3; A.deu = 0; p.cd = Math.max(p.cd, .5); } return quieto; }
    // espreita: levanta-se ou dá um passo para o lado, faz pontaria e só dispara se estiver a ver
    const volta = () => { if (!A.deu && ++A.nada > 1) { this.larga1(p); p.abT = rnd(2, 4); return; } A.f = 'vai'; A.t = 3; if (p.pose === 'aim') p.setPose(null); }; if (A.t < 0 || A.n < 1 || G.time - (p.sangT ?? -9) < .25) { volta(); return quieto; }
    if (!A.cima) { const r = ir(A.X, A.Z, 2.4); if (r && !A.deu) return r; } p.baixo = 0; if ((p.baixa || 0) > .3) return quieto; if (p.pose !== 'aim') p.setPose('aim'); if (p.cd < 0 && Math.abs(wrap(alvo - p.h)) < .15 && G.time > this.tiroT && this.ve(p, f)) { this.tiroT = G.time + .3; this.dispara(p, f, d, .12); p.cd = p.arma === 2 ? 1 : rnd(.55, .95); A.deu = 1; A.n--; } return quieto;
  }
  aparta(p) { for (const q of this.G.peds) if (q !== p && q.gang && q.pose !== 'down' && Math.abs(q.x - p.x) < .75 && Math.abs(q.z - p.z) < .75) return Math.sin(Math.atan2(q.x - p.x, q.z - p.z) - p.h) > 0 ? -.7 : .7; return 0; }
  sossego(p, dt, d) {
    const G = this.G, P = G.P; p.arma = 0; p.fero = null; if (p.ab || p.baixo) this.larga1(p); if (p.vila || !p.base) { this.larga(p); return { sp: 0, a: p.h }; } const q = p.base, e = dist(p, q);
    if (e > .7 && !(p.quieto && e < 2.5)) { p.quieto = 0; p.volta = (p.volta || 0) + dt; if (p.volta > 14 && d > 38) { p.x = q.x; p.z = q.z; p.volta = 0; return { sp: 0, a: q.h }; } let a = Math.atan2(q.x - p.x, q.z - p.z); if (p.desT > 0) { p.desT -= dt; a += p.desS * 1.4; } if (p.pose) p.setPose(null); return { sp: e > 8 ? 2.6 : 1.3, a }; }
    p.volta = 0; if (!p.quieto) { p.quieto = 1; p.setPose(q.danca ? 'dance' : q.pose); if (d > 25 && p.hp > 0) p.hp = 60; } if (G.morto || G.dentro && d > 5 || d > 7.5) return { sp: 0, a: q.h };
    return { sp: 0, a: Math.atan2(P.x - p.x, P.z - p.z) };
  }

  // ---------- ataques
  dispara(p, f, d, calma = 0) {
    const G = this.G, c = p.arma === 2, W = ARMAS[p.arma], y = f.y + this.alto(), S = Math.sin(p.h), K = Math.cos(p.h), b = { x: p.x + S * W.boca, y: p.y + 1.42, z: p.z + K * W.boca }, som = clamp(1.15 - d / 45, .15, 1), sai = G.w.ray(p.x, p.z, b.x, b.z, p.y + 1.42) >= 1 && this.ve(p, f); p.setPose('aim'); p.aimT = c ? .9 : .5; p.cd = c ? rnd(2.2, 3.6) : rnd(1.1, 2.2); p.mira = Math.atan2(y - p.y - 1.4, d); p.coice = 1; p.ciclo = c ? 1 : 0;
    G.snd.sfx(W.som, som); G.glow.emit({ ...b, life: .06, s: c ? 1.1 : .7, r: 1, gg: .8, b: .42 }); G.smoke.emit({ ...b, life: .5, s: .12, grow: .6, a: .3, vy: .4, r: .75, gg: .75, b: .75 });
    const acerta = sai && Math.random() < clamp((c ? .72 : .5) - d * (c ? .02 : .009) - (f.speed || Math.hypot(f.vx || 0, f.vz || 0)) * .03 - (G.P.baixa || 0) * .1 + calma, .08, .7), ex = acerta ? 0 : rnd(-1.3, 1.3), ez = acerta ? 0 : rnd(-1.3, 1.3), ey = acerta ? 0 : rnd(-.3, .8), para = G.w.ray(p.x, p.z, f.x + ex, f.z + ez, p.y + 1.42, y + ey); for (let i = 1; i < 9; i++) { const t = i / 9; if (t > para) break;   // o risco da bala acaba na parede
      G.glow.emit({ x: lerp(b.x, f.x + ex, t), y: lerp(b.y, y + ey, t), z: lerp(b.z, f.z + ez, t), life: .08, s: c ? .1 : .16, r: 1, gg: .85, b: .5 }); }
    if (acerta) { const n = c ? lerp(20, 6, clamp(d / 15, 0, 1)) : 7; if (G.dentro) this.noCarro(c ? 8 : 5, n * .4, p); else G.hurt(n, p); }
  }
  noCarro(chapa, n, p) { const G = this.G, v = G.dentro; if (!v) return; if (!v.rem) v.hp -= chapa; if (parteUm(v)) G.snd.sfx('vidro', .6); if (v.t.bike || v.t.open ? Math.random() < .7 : Math.random() < .35) G.hurt(n, p); }
  atira(p, f, d) { const G = this.G; p.punch = .32; p.arm = false; p.cd = rnd(1.8, 3.4); const t = d / 15, e = .25 + d * .035, x = f.x + (f.vx || 0) * t * .7 + rnd(-e, e), z = f.z + (f.vz || 0) * t * .7 + rnd(-e, e), y0 = p.y + 1.7; this.pedras.push({ k: 'pedra', e: 1, x: p.x, y: y0, z: p.z, vx: (x - p.x) / t, vz: (z - p.z) / t, vy: (f.y + 1 - y0 + 4.9 * t * t) / t, t: 0, s: p.h, r: 0, vr: rnd(6, 12), de: p }); }
  voam(dt) {
    const G = this.G, w = G.w, L = this.pedras, f = G.focus(); for (let i = L.length - 1; i >= 0; i--) { const c = L[i], X = c.x + c.vx * dt, Z = c.z + c.vz * dt, Y = c.y + c.vy * dt; c.t += dt; c.vy -= 9.8 * dt; c.r += c.vr * dt; if (c.t > 1.69) { L.splice(i, 1); continue; }
      if (w.ray(c.x, c.z, X, Z, c.y, Y) < 1) { c.vx *= -.25; c.vz *= -.25; c.bateu = 1; continue; } c.x = X; c.z = Z; c.y = Y; const h = w.H(X, Z, Y) + .04; if (Y < h) { c.y = h; c.vy = Math.abs(c.vy) * .3; c.vx *= .5; c.vz *= .5; c.vr *= .5; c.bateu = 1; }
      if (c.bateu || G.morto) continue; const e = Math.hypot(X - f.x, Z - f.z); if (G.dentro ? e < 1.9 && Y < f.y + 1.7 : e < .5 && Y > f.y && Y < f.y + 1.85 && w.ray(X, Z, f.x, f.z, Y) >= 1) { c.bateu = 1; c.vx *= -.2; c.vz *= -.2; if (G.dentro) { G.snd.sfx('crash', .25); this.noCarro(2, 3, c.de); } else G.hurt(5, c.de); } }
  }

  // ---------- fogueiras nos bidões e música na garagem
  ambiente(dt, f) {
    const G = this.G; if ((this.fT = (this.fT || 0) - dt) < 0) { this.fT = .045; for (const [u, v, alto] of FOGOS) { const [x, z] = W(u, v); if (Math.hypot(x - f.x, z - f.z) > 70) continue; const y = G.w.T0(x, z) + alto + .05, l = alto < .5 ? .26 : .14; if (Math.random() < .12) G.glow.emit({ x, y: y + .25, z, life: .5, s: 3.4, a: .13 + .1 * G.nite, r: 1, gg: .42, b: .12 }); G.glow.emit({ x: x + rnd(-l, l), y, z: z + rnd(-l, l), vy: rnd(.9, 1.9), life: rnd(.4, .75), s: rnd(.55, .85) * (alto < .5 ? 1.5 : 1), grow: -.5, a: .9, r: 1, gg: rnd(.35, .6), b: .1 }); if (Math.random() < .25) G.smoke.emit({ x, y: y + .7, z, vx: rnd(-.1, .3), vy: 1, life: 2, s: .25, grow: .6, a: .22, r: .2, gg: .19, b: .18 }); } }
    const s = G.snd; if (this.hostil || !s.c) { this.bat = 0; return; } const [x, z] = W(...FOGOS.som), g = clamp(1 - Math.hypot(x - f.x, z - f.z) / 42, 0, 1) ** 1.6 * s.vm * (G.dentro ? .4 : 1), agora = s.c.currentTime; if (g < .01) { this.bat = 0; return; }
    // batida lenta, marcada com uma folga à frente para não falhar quando o jogo perde imagens
    if (!this.bat || this.bat < agora - .3) { this.bat = agora + .05; this.nb = 0; } while (this.bat < agora + .25) { const n = this.nb++ % 32, at = this.bat - agora; if ([0, 6, 10, 16, 22, 27].includes(n)) s.tone(92, .22, 'sine', .34 * g, 42, at); if (n % 16 === 8) { s.noise(.13, 1800, .2 * g, 'bandpass', at); s.tone(190, .08, 'triangle', .1 * g, 120, at); } if (n % 2 === 0 || n === 29 || n === 31) s.noise(.03, 7500, .05 * g, 'highpass', at); const b = { 0: 55, 6: 55, 10: 65.4, 16: 49, 22: 49, 27: 58.3 }[n]; if (b) s.tone(b * 2, .3, 'triangle', .13 * g, b * 2, at); if (n % 8 === 4) for (const q of n < 16 ? [220, 261.6, 329.6] : [196, 246.9, 293.7]) s.tone(q, .2, 'triangle', .028 * g, q, at); this.bat += 60 / 88 / 4; }
  }
  // quanto falta para o esquecerem
  mostra() { let e = this.el; if (!e) { e = this.el = document.createElement('div'); e.id = 'marcado'; e.hidden = true; $('tr').append(e); } const m = Math.ceil(this.marca), t = this.hostil ? 'Sai do bairro!' : m > 0 ? `Marcado ${m / 60 | 0}:${String(m % 60).padStart(2, '0')}` : ''; if (t !== this.txt) { this.txt = t; e.hidden = !t; e.textContent = t; } }
}
