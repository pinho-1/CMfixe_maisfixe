const o = await p.evaluate(() => {
  const w = G.w, C = 6, D = new Map(); let nt = 0;
  w.group.traverse(m => { if (!m.isMesh || !m.geometry.attributes.aK || !m.geometry.attributes.aA) return; const P = m.geometry.attributes.position.array, I = m.geometry.index.array;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2]; const s = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (s >= -1e-7) continue; nt++;
      const t = [ax, az, bx, bz, cx, cz]; for (let x = Math.floor(Math.min(ax, bx, cx) / C); x <= Math.floor(Math.max(ax, bx, cx) / C); x++) for (let z = Math.floor(Math.min(az, bz, cz) / C); z <= Math.floor(Math.max(az, bz, cz) / C); z++) { const k = x * 100003 + z; let L = D.get(k); if (!L) D.set(k, L = []); L.push(t); } } });
  const tem = (x, z) => { const L = D.get(Math.floor(x / C) * 100003 + Math.floor(z / C)); if (!L) return false; const e = .004; for (const t of L) { const s = (i, j) => (t[j] - t[i]) * (z - t[i + 1]) - (t[j + 1] - t[i + 1]) * (x - t[i]); if (s(0, 2) <= e && s(2, 4) <= e && s(4, 0) <= e) return true; } return false; };
  let n = 0; const F = [];
  for (const r of w.roads) { if (!r.drive) continue; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l; for (let k = .25; k < l; k += .9) for (const u of [-r.w / 2 + .15, -r.w / 4, 0, r.w / 4, r.w / 2 - .15]) { n++; const x = a.x + ux * k - uz * u, z = a.z + uz * k + ux * u; if (!tem(x, z)) F.push([+x.toFixed(1), +z.toFixed(1), r.name || '', r.kind, r.i]); } } }
  const G2 = []; for (const f of F) { const g = G2.find(g => Math.hypot(g[0] - f[0], g[1] - f[1]) < 8); if (g) g[5]++; else G2.push([...f, 1]); } G2.sort((a, b) => b[5] - a[5]);
  return { nt, n, faltam: F.length, sitios: G2.length, L: G2.slice(0, 60) };
}); console.log(o.nt, 'triângulos', o.n, 'pontos', o.faltam, 'sem piso em', o.sitios, 'sítios'); for (const l of o.L) console.log(JSON.stringify(l));
