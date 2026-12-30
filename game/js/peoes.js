// Peões e movimento da terra: por onde se anda a pé, quanta gente e quantos carros há em cada sítio e a cada hora.
// Cada lado de cada rua dá um ou mais "carreiros": pontos seguidos no passeio (ou encostados à berma onde não há passeio), sem paredes,
// bancos, carros estacionados nem faixa de rodagem pelo meio, e só onde há casas. Fazem-se à medida que são precisos.
import { hash, clamp, lerp, dist, pick } from './util.js';

const CEL = 12, BARRAGEM = { x: -3690, z: 555 };
// parte do movimento máximo a cada hora do dia: [hora, fração]
const GENTE = [[0, .10], [1, .05], [2, .03], [5, .02], [6, .08], [7, .25], [8, .6], [9, .8], [11, 1], [13, .85], [14.5, .7], [16, .9], [17.5, 1], [19, .95], [20.5, .7], [22, .4], [23, .2], [24, .10]];
const CARROS = [[0, .12], [1, .06], [2, .03], [5, .04], [6, .2], [7, .6], [8, 1], [9.5, .75], [11, .7], [12.5, .95], [14, .8], [15.5, .65], [17, .95], [18, 1], [19.5, .75], [21, .4], [22.5, .22], [24, .12]];
export const ritmo = (T, h) => { h = (h % 24 + 24) % 24; const i = Math.max(1, T.findIndex(q => q[0] >= h)), [a, u] = T[i - 1], [b, v] = T[i]; return lerp(u, v, (h - a) / (b - a)); };

export class Peoes {
  constructor(G) {
    this.G = G; const w = this.w = G.w, junta = (m, x, z, q) => { const k = this.k(x, z); let a = m.get(k); if (!a) m.set(k, a = []); a.push(q); };
    this.vias = new Map(); for (const r of w.roads) if (r.drive && r.cls !== 'track') for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / CEL) || 1, S = [r, a.x, a.z, b.x, b.z], v = new Set(); for (let j = 0; j <= n; j++) { const x = lerp(a.x, b.x, j / n), z = lerp(a.z, b.z, j / n), k = this.k(x, z); if (!v.has(k)) { v.add(k); junta(this.vias, x, z, S); } } }
    this.casas = new Map(); for (const k in w.B) { const b = w.B[k]; if (b?.cx === undefined) continue; const q = Math.floor(b.cx / 45) + ',' + Math.floor(b.cz / 45); this.casas.set(q, (this.casas.get(q) || 0) + 1); }
    this.vagas = new Map(); for (const s of G.slots) if (s.type !== 'trotinete') junta(this.vagas, s.x, s.z, s); this.C = new Map();
  }
  k(x, z) { return Math.floor(x / CEL) + ',' + Math.floor(z / CEL); }
  *volta(m, x, z) { const i = Math.floor(x / CEL), j = Math.floor(z / CEL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = m.get((i + a) + ',' + (j + b)); if (L) yield* L; } }
  // quantas casas há à volta (quadrado de uns 135 m)
  densidade(x, z) { const i = Math.floor(x / 45), j = Math.floor(z / 45); let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += this.casas.get((i + a) + ',' + (j + b)) || 0; return n; }
  sitio(x, z) { const w = this.w, d = q => q ? Math.hypot(q.x - x, q.z - z) : 1e9; return d(w.enxara) < 260 ? 'enxara' : d(BARRAGEM) < 300 ? 'barragem' : this.densidade(x, z) < 3 ? 'campo' : d(w.degolados) < 800 ? 'degolados' : 'vila'; }
  // quanta gente a andar, quanta sentada e quantos carros a circular deve haver aqui a esta hora
  quantos(f, low) {
    const h = this.G.clock, s = this.sitio(f.x, f.z), c = clamp(this.densidade(f.x, f.z) / 26, 0, 1), g = ritmo(GENTE, h), v = ritmo(CARROS, h), [p, b, a] = { vila: [16 + 24 * c, 13, 11 + 8 * c], degolados: [7 + 7 * c, 5, 5], enxara: [5, 3, 2], barragem: [4, 3, 2], campo: [0, 0, 8] }[s], vez = Math.floor(h * 5), int = (q, i) => Math.floor(q + hash(vez, i)), k = low ? .47 : 1;
    return { sitio: s, gente: int(p * g * k, 1), sentados: int(b * g * (low ? .4 : 1), 2), carros: int(a * (s === 'campo' ? v ** 1.35 : v) * (low ? .56 : 1), 3) };   // entre terras, de madrugada, quase ninguém
  }
  // por esta rua anda gente a pé?
  serve(r) { return r.pe ??= r.len > 6 && r.cls !== 'steps' && (!/^(primary|secondary|unclassified|track|service)$/.test(r.cls) || r.sw > .8 || (() => { const m = r.pts[r.pts.length >> 1]; return r.cls !== 'primary' && r.cls !== 'secondary' && /enxara|barragem/.test(this.sitio(m.x, m.z)); })()); }
  // está dentro da faixa de rodagem de alguma rua (menos f metros junto à berma)? sem conta a rua r
  naFaixa(x, z, r = null, f = .15) { for (const [q, ax, az, bx, bz] of this.volta(this.vias, x, z)) { if (q === r) continue; const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), R = q.w / 2 - f; if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < R * R) return true; } return false; }
  livre(x, z, r) {
    if (this.w.push(x, z, .3).n || this.naFaixa(x, z, r)) return false;
    for (const s of this.volta(this.vagas, x, z)) { const dx = x - s.x, dz = z - s.z, S = Math.sin(s.h), C = Math.cos(s.h); if (Math.abs(dx * S + dz * C) < 2.75 && Math.abs(-dx * C + dz * S) < 1.2) return false; } return true;
  }
  recto(a, b) { return this.w.ray(a.x, a.z, b.x, b.z) >= 1; }
  // carreiros do lado l (1 ou -1) da rua r, no sentido a → b
  carreiros(r, l) {
    const k = r.i * 2 + (l > 0 ? 1 : 0); let L = this.C.get(k); if (L) return L; this.C.set(k, L = []); if (!this.serve(r)) return L;
    const P = r.pts, m = r.w / 2, s = r.sw || 0, O = !r.drive || r.cls === 'track' ? [.4, 0, .8, -.4, 1.2] : (s > 2 ? [.6, .45, .75, .3, .9, .15].map(q => m + s * q) : s > 0 ? [.55, .75, .35, 1, .2].map(q => m + Math.max(.2, s * q)) : [.3, .65, 1, 0, -.3].map(q => m + q)); let run = [], ant = O[0];
    const fecha = () => { let c = 0; for (let i = 1; i < run.length; i++) c += dist(run[i], run[i - 1]); if (c > 7) { run.r = r; run.l = l; run.c = c; L.push(run); } run = []; };
    let tot = 0; const Q = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z); if (d < .01) continue; const A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 2)], n = Math.max(1, Math.round(d / 2)); for (let j = 0; j < n; j++) { const t = j / n; let ux = lerp(b.x - A.x, B.x - a.x, t), uz = lerp(b.z - A.z, B.z - a.z, t); const q = Math.hypot(ux, uz) || 1; Q.push([lerp(a.x, b.x, t), lerp(a.z, b.z, t), ux / q, uz / q]); } tot += d; }
    for (const [x, z, ux, uz] of Q) {
      let p = null; if (!r.drive || this.densidade(x, z) >= 3 || /enxara|barragem/.test(this.sitio(x, z))) for (const o of [...O].sort((a, b) => Math.abs(a - ant) + O.indexOf(a) * .12 - Math.abs(b - ant) - O.indexOf(b) * .12)) { const q = { x: x - uz * o * l, z: z + ux * o * l }; if (this.livre(q.x, q.z, r) && (!run.length || dist(q, run.at(-1)) < 4.5 && this.recto(run.at(-1), q))) { p = q; ant = o; break; } }
      if (p) { if (!run.length || dist(p, run.at(-1)) > .9) run.push(p); } else fecha();
    }
    fecha(); return L;
  }
  ambos(r) { return [...this.carreiros(r, 1), ...this.carreiros(r, -1)]; }
  // o ponto de carreiro mais perto de (x, z), nesta rua ou nas que houver à volta
  perto(x, z, r = null, max = 30) {
    let b = null, bd = max; const ve = r => { for (const c of this.ambos(r)) c.forEach((q, i) => { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = { c, i, d }; } }); };
    if (r) ve(r); if (!b) { const n = this.w.nearRoad(x, z, q => this.serve(q) && this.ambos(q).length > 0, max + 8); if (n) ve(n.r); } return b;
  }
  // põe a pessoa a andar pelo carreiro c a partir do ponto i; s: 1 no sentido da rua, -1 ao contrário
  poe(p, c, i, s) { const r = c.r; p.c = c; p.cs = s; p.r = r; p.side = c.l * s; p.to = s > 0 ? r.b : r.a; p.route = (s > 0 ? c.slice(i) : c.slice(0, i + 1).reverse()).map(q => ({ x: q.x, z: q.z })); p.tq = p.nq = 0; }
  // rota pela rua r, a afastar-se do cruzamento from (também serve para dar meia volta). Falso se não houver por onde
  rota(p, r, from) { const n = this.perto(p.x, p.z, r, 60); if (!n) { p.route = []; p.c = null; return false; } this.poe(p, n.c, n.i, n.c.r === r ? from === r.a ? 1 : -1 : Math.random() < .5 ? 1 : -1); return true; }
  // chegou ao fim do carreiro: continua por um que comece aqui ao pé, de preferência sem atravessar a rua; se não houver, volta para trás
  segue(p) {
    const w = this.w, c = p.c; if (!c) { const n = this.perto(p.x, p.z); if (n) this.poe(p, n.c, n.i, Math.random() < .5 ? 1 : -1); else p.st = 'stand', p.stT = 20; return; }
    const R = new Set([c.r]); for (const i of [c.r.a, c.r.b]) { const n = w.nodes[i]; if (Math.hypot(n.x - p.x, n.z - p.z) < 25) for (const e of n.e) { R.add(e); if (e.len < 14) for (const j of [e.a, e.b]) for (const q of w.nodes[j].e) R.add(q); } }
    const L = []; for (const r of R) for (const q of this.ambos(r)) if (q !== c) for (const [i, s] of [[0, 1], [q.length - 1, -1]]) { const d = Math.hypot(q[i].x - p.x, q[i].z - p.z); if (d > 15 || !this.recto(p, q[i])) continue; let f = 0; const n = Math.ceil(d); for (let j = 1; j < n; j++) if (this.naFaixa(lerp(p.x, q[i].x, j / n), lerp(p.z, q[i].z, j / n))) f++; L.push([d + f * 1.6 + Math.random() * 9, q, i, s, f]); }
    if (!L.length || Math.random() < .04) { this.poe(p, c, p.cs > 0 ? c.length - 1 : 0, -p.cs); return; }
    L.sort((a, b) => a[0] - b[0]); const [, q, i, s, f] = L[0]; this.poe(p, q, i, s); if (f > 1) p.route[0].olha = 1;   // vai atravessar: primeiro olha
  }
  // vem algum carro para o sítio onde vai atravessar?
  vemCarro(p, q) { const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; for (const v of [...this.G.cars, ...this.G.online.cars]) { if (v.speed < 1.5) continue; const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz); if (d < 5 + v.speed * 2 && (dx * v.vx + dz * v.vz) > 0) return true; } return false; }
  // não consegue passar (carro mal parado, alguém no caminho): contorna, e à terceira volta para trás. Nunca atravessa paredes
  preso(p) {
    p.nq = (p.nq || 0) + 1; if (p.nq < 3) { const s = p.nq === 1 ? 1 : -1; for (const [l, f] of [[1.3, .8], [1.9, 1.4], [2.6, 1.2]]) for (const u of [s, -s]) { const S = Math.sin(p.h), C = Math.cos(p.h), q = { x: p.x - C * l * u + S * f, z: p.z + S * l * u + C * f }; if (!this.w.push(q.x, q.z, .3).n && this.recto(p, q) && !this.G.cars.some(v => dist(v, q) < 6 && this.G.carPush(v, { x: q.x, z: q.z, y: p.y }, .25))) { while (p.route.length > 1 && Math.hypot(p.route[0].x - p.x, p.route[0].z - p.z) < 3.2) p.route.shift(); p.route.unshift(q); return; } } }
    if (p.c && p.nq < 5) { const c = p.c, n = p.nq, m = this.perto(p.x, p.z, c.r, 12); if (m) this.poe(p, m.c, m.i, -p.cs); else this.segue(p); p.nq = n; } else p.sai = 1;
  }
}
