// Trotinetes elétricas de aluguer, em grupos no passeio, sobretudo na avenida. São de quem as apanhar.
import { hash, dist } from './util.js';
const SITIOS = [[144, -257], [215, -302], [349, -389], [420, -439], [511, -505], [612, -580], [690, -634], [855, -714], [97, -163], [216, -108], [-19, -277], [355, -753], [-126, -308]];
// está na faixa de rodagem (ou a menos de meio metro dela) de alguma rua? Conta a curva e as ruas do lado, e não só a rua do grupo
const naEstrada = (w, x, z) => w.roads.some(r => { if (!r.drive) return false; const R = r.w / 2 + .5, P = r.pts; for (let i = 0; i < P.length - 1; i++) { const a = P[i], dx = P[i + 1].x - a.x, dz = P[i + 1].z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < R) return true; } return false; });
export function trotinetes(G, put) {
  const w = G.w; for (const [x0, z0] of SITIOS) {
    const c = w.nearRoad(x0, z0, r => r.drive, 40); if (!c) continue; const P = c.r.pts, L = [];
    // procura, dos dois lados e para cá e para lá, um bocado de passeio livre com 2,5 m
    for (let k = 0; k < 40 && L.length < 3; k++) { L.length = 0; const sd = k & 1 ? -1 : 1, u0 = (k >> 2) * 1.6 * (k & 2 ? -1 : 1), i = Math.max(1, Math.min(P.length - 1, c.i)), a = P[i - 1], b = P[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, o = (c.r.w / 2 + .82) * sd;
      for (let j = 0; j < 4; j++) { const u = u0 + j * .62, x = a.x + tx * u - tz * o, z = a.z + tz * u + tx * o, r = hash(x, z); if (w.push(x, z, .55).n || naEstrada(w, x, z) || w.crossings.some(q => dist(q, { x, z }) < 4) || G.slots.some(s => s.type !== 'trotinete' && dist(s, { x, z }) < 2.6)) { L.length = 0; break; } if (j < 3 || r > .4) L.push([x, z, Math.atan2(tz * sd, -tx * sd) + .5 + (r - .5) * .35]); } }
    if (L.length > 2) for (const [x, z, h] of L) put(x, z, h, 'trotinete');
  }
}
