// Carros comprados: ficam registados em nome de quem os pagou, com matrícula própria. Só o dono os conduz; os amigos podem ir à boleia.
// G.garagem é a lista dos meus: { t: modelo, c: cor, p: matrícula, av: 1 se está para arranjar, x, z, h: onde ficou }. No carro que está na rua, v.meu aponta para o registo e v.dono = [código do dono, nome, matrícula] segue pela rede.
import { TYPES, Vehicle, lugares } from './vehicles.js';
import { dist, pick } from './util.js';
import { texto } from './rede.js';

export const PRECOS = { zorra: 350, grilo: 600, sardinha: 950, zorra125: 1400, raposa: 1500, carrinha: 2200, cegonha: 2400, lebre: 3400, ceifeira: 3600, lobo: 5800, javali: 7500, falcao: 9000, aguia: 16000 }, MAX_CARROS = 8;
const LETRAS = 'ABCDEFGHJLMNPQRSTUVXZ', le = () => { try { return localStorage.getItem('cmfixe-id'); } catch { return null; } };
export const euSou = (() => { let id = le(); if (!/^[a-z0-9]{8,20}$/.test(id || '')) { id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''); try { localStorage.setItem('cmfixe-id', id); } catch { } } return id; })();
const matricula = () => { const l = () => pick([...LETRAS]) + pick([...LETRAS]); return `${l()}-${String(Math.random() * 100 | 0).padStart(2, '0')}-${l()}`; };
// o que vem da rede ou do que está gravado
export const donoDe = d => Array.isArray(d) && typeof d[0] === 'string' && /^[A-Z]{2}-\d\d-[A-Z]{2}$/.test(d[2]) ? [d[0].slice(0, 20), texto(d[1], 16) || 'Jogador', d[2]] : null;
export const abreGaragem = L => (Array.isArray(L) ? L : []).filter(q => q && Object.hasOwn(PRECOS, q.t) && /^[A-Z]{2}-\d\d-[A-Z]{2}$/.test(q.p)).slice(0, MAX_CARROS).map(q => ({ t: q.t, c: q.c & 0xffffff, p: q.p, av: q.av ? 1 : 0, hp: q.hp > 0 && q.hp <= 1 ? q.hp : 1, vd: Array.isArray(q.vd) ? q.vd.slice(0, 18) : 0, ...([q.x, q.z, q.h].every(Number.isFinite) ? { x: q.x, z: q.z, h: q.h } : null) }));
const estado = (G, v) => Object.assign(v.meu, { hp: Math.round(Math.max(.15, Math.min(1, v.hp / v.t.hp)) * 100) / 100, vd: G.online?.vidros(v) || 0 });   // chapa e vidros ficam como estão até irem à oficina
export const grava = G => { for (const v of G.cars) if (v.meu) Object.assign(estado(G, v), { x: Math.round(v.x * 10) / 10, z: Math.round(v.z * 10) / 10, h: Math.round(v.h * 100) / 100 }); return G.garagem; };
export const conduz = v => !v.dono || v.dono[0] === euSou;
export const recusa = (G, v) => G.hud.toast(`Este carro é de ${v.dono[1]} (${v.dono[2]}). Só o dono o conduz.`, 'bad');
export const rotulo = v => v.dono ? v.dono[0] === euSou ? `${v.t.name}, o teu` : `${v.t.name} de ${v.dono[1]}, ${v.dono[2]}` : '';
const nome = G => texto(G.online?.nome, 16) || 'Jogador';

// põe um carro meu na rua, em (x, z), e tira-o de onde estava
export function poeNaRua(G, q, s) {
  for (const v of [...G.cars]) if (v.meu === q) { estado(G, v); G.rm(v); } for (const o of [...G.cars]) if (o !== G.dentro && !o.keep && !o.meu && dist(o, s) < 4.6) G.rm(o);
  const v = new Vehicle(q.t, s.x, s.z, s.h, G.w, q.c); v.meu = q; v.dono = [euSou, nome(G), q.p]; v.hand = 1; v.left = G.time; v.hp = v.t.hp * (q.hp || 1); if (q.vd) G.online.poeVidros(v, q.vd); G.cars.push(v); return v;
}
// ao começar a jogar, os carros aparecem onde ficaram
export function estaciona(G) { if (G.owned.has('falcao')) { G.owned.delete('falcao'); if (G.garagem.length < MAX_CARROS) G.garagem.push({ t: 'falcao', c: 0xe0a818, p: matricula(), av: 0 }); } for (const q of G.garagem) if (q.x !== undefined && !q.av && !G.w.push(q.x, q.z, .6).n && !G.cars.some(v => v.meu === q || dist(v, q) < 3)) poeNaRua(G, q, q); }
export const naRua = (G, q) => G.cars.find(v => v.meu === q);
// ardeu: fica por arranjar até se pagar
export function perdeu(G, v) { if (!v.meu) return; v.meu.av = 1; v.meu.hp = 1; v.meu.vd = 0; delete v.meu.x; delete v.meu.z; delete v.meu.h; const q = v.meu; v.meu = null; G.hud.toast(`O teu ${TYPES[q.t].name} ardeu. Paga o arranjo no telemóvel, em Garagem.`, 'bad'); G.save(); }
export const arranjo = q => Math.max(30, Math.round(PRECOS[q.t] * .08));

// pelo telemóvel: trazem-no para a rua mais perto
export function manda(G, q) {
  if (G.dentro) return 'Sai primeiro do carro.'; if (G.stars) return 'Com a Guarda atrás de ti, ninguém te leva o carro.'; if (G.gen) return 'Acaba primeiro o que estás a fazer.'; if (G.time < (G.garT || 0)) return `Já vai outro a caminho. Espera ${Math.ceil(G.garT - G.time)} segundos.`;
  if (q.av) { if (!G.paga(arranjo(q))) return ''; q.av = 0; }
  const f = G.focus(), n = G.roadSpot(f.x, f.z); let s = n; for (const [a, b] of [[8, 0], [-8, 0], [13, 0], [-13, 0], [0, 0]]) { const X = n.x + Math.sin(n.h) * a, Z = n.z + Math.cos(n.h) * a, p = G.roadSpot(X, Z); if (!G.w.push(p.x, p.z, 1).n && dist(p, f) > 3.5 && ![...G.cars, ...G.online.cars].some(c => (c.dono || c.driver || c.keep) && c.meu !== q && dist(c, p) < 5)) { s = p; break; } }
  poeNaRua(G, q, s); G.garT = G.time + 20; G.snd.sfx('horn'); G.save(); return `O teu ${TYPES[q.t].name} está ali na rua.`;
}

// ---------- MirandaCar
const NOMES = (() => { const c = h => { const r = h >> 16 & 255, g = h >> 8 & 255, b = h & 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 510, s = M - m; if (s < 26 || s < M * .16) return l < .16 ? 'Preto' : l < .4 ? 'Cinzento-escuro' : l < .78 ? 'Cinzento' : 'Branco'; let H = M === r ? ((g - b) / s + 6) % 6 : M === g ? (b - r) / s + 2 : (r - g) / s + 4; H *= 60; const n = H < 14 || H > 340 ? 'Vermelho' : H < 38 ? l < .35 ? 'Castanho' : 'Laranja' : H < 66 ? l > .75 ? 'Creme' : 'Amarelo' : H < 170 ? 'Verde' : H < 255 ? 'Azul' : 'Bordô'; return n + (l > .62 && n !== 'Creme' ? '-claro' : l < .22 && n !== 'Castanho' ? '-escuro' : ''); }; return c; })();
const bola = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="#${c.toString(16).padStart(6, '0')}" stroke="#ffffff80" stroke-width="1.5"/></svg>`;
const ficha = t => { const k = TYPES[t], n = Math.round(k.prot * 5); return `${Math.round(k.max * 3.6 * .9 / 5) * 5} km/h, ${lugares(k)} ${lugares(k) > 1 ? 'lugares' : 'lugar'}, proteção ${n} em 5`; };
export function stand(G, s) {
  const S = G.sala, tit = 'MirandaCar', L = [];
  if (G.garagem.length) L.push({ n: 'Vender um dos meus', d: 'Dão-te metade do preço', pt: `${G.garagem.length}`, vende: 1 });
  for (const t in PRECOS) L.push({ n: TYPES[t].name, d: ficha(t), p: PRECOS[t], t });
  const volta = () => { const m = G.carta?.i || 0; stand(G, s); S.marca(m); };
  S.abreCarta(tit, 'Carros à venda', L, q => {
    if (q.vende) { S.abreCarta(tit, 'Qual queres vender?', G.garagem.map(q => ({ n: TYPES[q.t].name, d: q.p, p: Math.round(PRECOS[q.t] * (q.av ? .3 : .5)), q })), o => { const v = naRua(G, o.q); if (v && v === G.dentro) return; if (v) G.rm(v); G.garagem = G.garagem.filter(q => q !== o.q); G.addMoney(o.p); G.hud.toast(`Vendeste o ${o.n}.`, 'good'); G.save(); S.fechaCarta(); }); return; }
    if (G.garagem.length >= MAX_CARROS) { G.hud.toast(`Já tens ${MAX_CARROS} carros. Vende um primeiro.`, 'bad'); return; } if (G.money < q.p) { G.hud.toast(`Não chega. Faltam ${q.p - G.money} €.`, 'bad'); return; }
    const cores = [...new Set(TYPES[q.t].cols)], us = {}; S.abreCarta(q.n, 'Que cor?', cores.map(c => { let n = NOMES(c); us[n] = (us[n] || 0) + 1; if (us[n] > 1) n += ' ' + us[n]; return { n, p: q.p, c, ic: bola(c) }; }), o => {
      if (!G.paga(q.p)) return; const r = { t: q.t, c: o.c, p: matricula(), av: 0 }; G.garagem.push(r); S.fechaCarta(); poeNaRua(G, r, G.roadSpot(s.x, s.z)); G.snd.sfx('ok'); G.hud.banner(TYPES[q.t].name, `Matrícula ${r.p}, em nome de ${nome(G)}`, 'win'); G.hud.toast('Está à porta. No telemóvel, em Garagem, podes pedi-lo onde estiveres.', 'good'); G.save();
    });
  });
}
