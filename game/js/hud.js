import { ITENS, noLugar, escolhe, TOTAL } from './inventario.js';
import { cone } from './pistola.js';
import { clamp, TAU, lerp } from './util.js';
export const $ = i => document.getElementById(i);
const fmt = v => v.toLocaleString('pt-PT') + ' €';

export class Hud {
  constructor(G) { this.G = G; this.last = {}; this.mini = $('mini').getContext('2d'); this.big = $('bigmap'); this.zoom = 1; this.cx = 0; this.cz = 0; }
  set(id, v, html) { if (this.last[id] === v) return; this.last[id] = v; $(id).textContent = v; }
  cls(id, c, on) { const k = id + c; if (this.last[k] === on) return; this.last[k] = on; $(id).classList.toggle(c, on); }
  // Planta da vila, desenhada uma vez com os mesmos dados do chão e das casas
  prerender() {
    const { w } = this.G, S = 2048, k = S / w.size, c = this.map = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), X = v => (v - w.x0) * k, Z = v => (v - w.z0) * k; this.k = k; x.fillStyle = '#2b3130'; x.fillRect(0, 0, S, S);
    const poly = (P, col) => { x.fillStyle = col; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(X(p[0]), Z(p[1])) : x.moveTo(X(p[0]), Z(p[1]))); x.closePath(); x.fill(); }, run = (a, i0) => { const P = []; for (let i = i0; i < a.length; i += 2) P.push([a[i] / 10, a[i + 1] / 10]); return P; };
    for (const a of w.T.parks) poly(run(a, 0), '#3a4a38'); for (const [t, ...R] of w.T.areas) poly(w.dec(R[0]), t === 17 ? '#3a4a38' : t === 10 ? '#4a4f52' : '#454a4b'); x.fillStyle = '#46593f'; for (const [a, b] of w.T.trees) x.fillRect(X(a / 10) - .7, Z(b / 10) - .7, 1.5, 1.5);
    x.lineCap = x.lineJoin = 'round'; for (const pass of [0, 1]) for (const r of w.roads) { if (pass && !r.drive) continue; const mj = ['primary', 'secondary', 'tertiary'].includes(r.cls); x.strokeStyle = pass ? (r.cls === 'track' ? '#6a6452' : mj ? '#c2a468' : '#a3a7a6') : (r.drive ? '#1c2122' : '#5c6160'); x.lineWidth = Math.max(r.w, 4) * k + (pass ? 0 : r.drive ? 2 : 0); x.beginPath(); r.pts.forEach((p, i) => i ? x.lineTo(X(p.x), Z(p.z)) : x.moveTo(X(p.x), Z(p.z))); x.stroke(); }
    const HE = new Set(Object.values(w.T.hero)); w.T.b.forEach(([t, , , , C], i) => poly(run(C, 0), HE.has(i) ? '#9a7038' : t === 2 ? '#5b534b' : t === 1 ? '#565b5e' : '#5e5852')); for (const p of w.pitch) poly(p.P, p.sp === 0 ? '#4d7044' : p.sp === 1 ? '#46687a' : '#7d5446'); for (const s of w.swim) poly(s.P, '#4f87a0');
    for (const f of [w.matriz, w.camara]) { const D = f === w.matriz ? 44 : 15; poly([[-f.L / 2, 0], [f.L / 2, 0], [f.L / 2, -D], [-f.L / 2, -D]].map(([u, d]) => f.P(u, d)), '#9a7038'); }
    x.strokeStyle = '#8a7654'; x.lineWidth = 2.6; for (const [t, ...C] of w.T.walls) { if (t > 1 && t !== 5 && t !== 6) continue; x.beginPath(); for (const [a, b] of run(C, 0)) x.lineTo(X(a), Z(b)); x.stroke(); }
  }
  blip(c, x, y, b, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 2; c.strokeStyle = '#121416'; c.fillStyle = b.c; c.beginPath(); if (b.k === 'sq') c.rect(-5, -5, 10, 10); else if (b.k === 'dot') c.arc(0, 0, 3.6, 0, TAU); else c.arc(0, 0, b.t ? 8.5 : 6.5, 0, TAU); c.fill(); c.stroke(); if (b.t) { c.fillStyle = b.tc || '#fff'; c.font = '700 12px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.t, 0, .5); } c.restore(); }
  drawMini() {
    const { G } = this, c = this.mini, S = 220, H = S / 2, f = G.focus(), h = G.camYaw, z = G.veh ? clamp(1.5 - G.veh.speed * .018, .85, 1.5) : 1.9; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(H, H, H - 3, 0, TAU); c.clip(); c.fillStyle = '#2b3130'; c.fillRect(0, 0, S, S);
    c.translate(H, H + 22); c.rotate(h + Math.PI); c.scale(z / this.k, z / this.k); const X = v => (v - G.w.x0) * this.k, Z = v => (v - G.w.z0) * this.k; c.translate(-X(f.x), -Z(f.z)); c.drawImage(this.map, 0, 0);
    if (G.gps) { c.strokeStyle = '#d9a441'; c.lineWidth = 5 * this.k / z * 1; c.lineJoin = 'round'; c.beginPath(); for (const p of G.gps) c.lineTo(X(p.x), Z(p.z)); c.stroke(); } c.restore();
    const C = Math.cos(h + Math.PI), Sn = Math.sin(h + Math.PI); c.save(); c.beginPath(); c.arc(H, H, H - 3, 0, TAU); c.clip();
    for (const b of G.blips()) { let dx = (b.x - f.x) * z, dy = (b.z - f.z) * z, x = dx * C - dy * Sn, y = dx * Sn + dy * C; const cy = y + 22, d = Math.hypot(x, cy); if (d > H - 13) { if (!b.edge) continue; x *= (H - 13) / d; y = cy * (H - 13) / d - 22; } this.blip(c, H + x, H + y + 22, b, b.s); } c.restore();
    c.save(); c.translate(H, H + 22); c.rotate(h + Math.PI - f.h + Math.PI); c.fillStyle = '#fff'; c.strokeStyle = '#121416'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
    c.lineWidth = 3; c.strokeStyle = '#121416'; c.beginPath(); c.arc(H, H, H - 3, 0, TAU); c.stroke(); const nx = H + Math.sin(-(h + Math.PI)) * -(H - 14) * -1, a = h + Math.PI; c.fillStyle = '#fff'; c.font = '700 15px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('N', H + Math.sin(a) * (H - 13), H - Math.cos(a) * (H - 13)); c.fillText('N', H + Math.sin(a) * (H - 13), H - Math.cos(a) * (H - 13));
  }
  openMap() { const f = this.G.focus(); this.cx = f.x; this.cz = f.z; this.zoom = 1.5; $('map').hidden = false; this.drawBig(); }
  drawBig() {
    const { G } = this, C = this.big, d = Math.min(2, devicePixelRatio), W = C.clientWidth, H = C.clientHeight; if (C.width !== W * d | 0) { C.width = W * d; C.height = H * d; } const c = C.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#2b3130'; c.fillRect(0, 0, W, H); const z = this.zoom, X = v => W / 2 + (v - this.cx) * z, Z = v => H / 2 + (v - this.cz) * z; this.un = (px, py) => ({ x: (px - W / 2) / z + this.cx, z: (py - H / 2) / z + this.cz });
    c.imageSmoothingQuality = 'high'; c.drawImage(this.map, X(G.w.x0), Z(G.w.z0), G.w.size * z, G.w.size * z);
    if (G.gps) { c.strokeStyle = '#d9a441'; c.lineWidth = 5; c.beginPath(); for (const p of G.gps) c.lineTo(X(p.x), Z(p.z)); c.stroke(); }
    if (z > .9) { const used = [], seen = new Set(); c.font = '600 13px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const r of [...G.w.roads].sort((a, b) => b.len - a.len)) { if (r.name < 0 || r.len * z < 60) continue; const p = r.pts[r.pts.length >> 1], q = r.pts[Math.min(r.pts.length - 1, (r.pts.length >> 1) + 1)], x = X(p.x), y = Z(p.z); if (x < 0 || y < 0 || x > W || y > H || seen.has(r.name) || used.some(u => Math.hypot(u[0] - x, u[1] - y) < 62)) continue; const n = G.w.names[r.name]; if (c.measureText(n).width > r.len * z * 1.35) continue; used.push([x, y]); seen.add(r.name); let a = Math.atan2(q.z - p.z, q.x - p.x); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; c.save(); c.translate(x, y); c.rotate(a); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#161a1c'; c.strokeText(n, 0, 0); c.fillStyle = '#ece7da'; c.fillText(n, 0, 0); c.restore(); } }
    for (const b of G.blips(true)) { const sh = b.t && b.t !== '!' && !'G+H'.includes(b.t); this.blip(c, X(b.x), Z(b.z), sh && z < 1.7 ? { ...b, t: '', k: 'dot' } : b, sh ? (z < 1.7 ? .75 : .95) : 1.15); }
    // nomes dos sítios conhecidos (azul) e por conhecer (castanho)
    { const box = []; c.font = '700 14px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [i, m] of G.marcos.entries()) { const x = X(m.x), y = Z(m.z) - 14, l = c.measureText(m.n).width / 2 + 7; if (x < -l || y < -9 || x > W + l || y > H + 9 || box.some(b => Math.abs(b[0] - x) < b[2] + l && Math.abs(b[1] - y) < 21)) continue; box.push([x, y, l]); c.fillStyle = G.found.has('m' + i) ? '#3d6078' : '#5a4632'; c.beginPath(); c.roundRect(x - l, y - 10, l * 2, 20, 6); c.fill(); c.fillStyle = '#fff'; c.fillText(m.n, x, y + .5); } }
    if (z > 3.2) { c.font = '600 12px "Barlow Condensed",sans-serif'; for (const s of G.shops) { if (s.big) continue; const x = X(s.x), y = Z(s.z) + 15; if (x < 0 || y < 0 || x > W || y > H) continue; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#161a1c'; c.strokeText(s.name, x, y); c.fillStyle = '#ece7da'; c.fillText(s.name, x, y); } }
    const f = G.focus(); c.save(); c.translate(X(f.x), Z(f.z)); c.rotate(Math.PI - f.h); c.fillStyle = '#d9a441'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  // ---------- inventário
  slots() {
    const { G } = this, k = G.slot + '|' + JSON.stringify(G.mochila); this.cls('inv', 'off', !!G.veh || !!G.dlg); if (this.last.inv === k) return; const e = $('slots'); this.last.inv = k;
    if (!e.children.length) for (let i = 0; i < TOTAL; i++) { const b = document.createElement('button'); b.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); if (G.state === 'play' && !G.busy) escolhe(G, i); }); e.append(b); }
    [...e.children].forEach((b, i) => { const q = noLugar(G, i), o = q && ITENS[q[0]]; b.innerHTML = `<i>${i + 1}</i>${o ? o.icone : ''}${q?.[1] ? `<b>${q[1]}</b>` : ''}`; b.className = (i === G.slot ? 'on' : '') + (o ? '' : ' nada'); b.setAttribute('aria-label', `Lugar ${i + 1}: ${o ? o.nome + (q[1] ? ', ' + q[1] : '') : 'vazio'}`); b.setAttribute('aria-pressed', i === G.slot); });
  }
  nomeSlot() { const q = noLugar(this.G, this.G.slot), e = $('invn'); e.textContent = q ? ITENS[q[0]].nome : 'Vazio'; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  // a mira abre à medida do cone de tiro: a distância do centro aos riscos é onde a bala pode cair
  mira() { const { G } = this, m = document.body; if (this.last.arma !== G.weapon) { this.last.arma = G.weapon; m.classList.toggle('arma', G.weapon > 0); } this.cls('mirar', 'on', G.keys.has('Aim')); if (G.weapon !== 2) return; const v = Math.round(Math.tan(cone(G)) / Math.tan(G.cam.fov * Math.PI / 360) * innerHeight / 2 * 2) / 2 + 3; if (v !== this.last.ab) { this.last.ab = v; $('cross').style.setProperty('--ab', v + 'px'); } }
  acerto(zona, fim) { const e = $('hm'); e.className = fim ? 'fim' : zona; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  saltaSlot(i) { this.slots(); const b = $('slots').children[i]; b?.animate?.([{ background: '#d9a441cc' }, { background: '#0b0d0f94' }], { duration: 700, easing: 'ease-out' }); }
  toast(t, k = '') { const e = document.createElement('div'); e.className = 'toast ' + k; e.textContent = t; $('toasts').append(e); setTimeout(() => e.remove(), 4200); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); }
  banner(t, s, k = '') { const b = $('banner'); b.className = k; $('bt').textContent = t; $('bs').textContent = s || ''; b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; clearTimeout(this.bT); this.bT = setTimeout(() => b.hidden = true, 4600); }
  street(n) { if (this.last.st === n) return; this.last.st = n; const e = $('street'); if (!n) return; e.textContent = n; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  money(v) { this.set('money', fmt(v)); }
  frame() {
    const { G } = this, P = G.P; $('hpb').style.transform = `scaleX(${clamp(P.hp / 100, 0, 1)})`; $('fob').style.transform = `scaleX(${clamp(G.fome / 100, 0, 1)})`; $('seb').style.transform = `scaleX(${clamp(G.sede / 100, 0, 1)})`; this.cls('fo', 'low', G.fome < 20); this.cls('se', 'low', G.sede < 20); this.money(G.money); const h = Math.floor(G.clock), m = Math.floor((G.clock % 1) * 60 / 5) * 5; this.set('clock', String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'));
    const s = G.stars; if (this.last.stars !== s) { this.last.stars = s;[...$('stars').children].forEach((e, i) => e.classList.toggle('on', i < s)); $('stars').hidden = !s; } this.cls('stars', 'ev', G.evade > 0 && s > 0);
    if (G.veh) { this.set('spd', String(Math.round(G.veh.speed * 3.6))); $('vhb').style.transform = `scaleX(${clamp(G.veh.hp / G.veh.t.hp, 0, 1)})`; } this.cls('car', 'on', !!G.veh); this.slots(); this.set('fps', G.verFps ? `${Math.round(1000 / G.frameMs)} fps, imagem a ${Math.round(G.res * 100)}%` : ''); this.cls('cross', 'on', !G.veh && G.weapon > 0); this.cls('cross', 'p', G.weapon === 2); this.mira(); this.set('fire', G.weapon === 2 ? 'Disparar' : 'Bater');
    this.set('obj', G.objText || ''); this.cls('obj', 'on', !!G.objText); this.set('timer', G.timer > 0 && G.timerOn ? Math.floor(G.timer / 60) + ':' + String(Math.floor(G.timer % 60)).padStart(2, '0') : ''); this.cls('timer', 'low', G.timer < 15); this.set('prompt', G.prompt || ''); this.cls('prompt', 'on', !!G.prompt);
  }
}
