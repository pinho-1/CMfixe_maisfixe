// Ligação entre jogadores. Há três caminhos com as mesmas funções: na página do Claude usa-se a sala que ela oferece; quando o jogo vem do servidor do grupo (pasta servidor/), liga-se a ele por WebSocket; no site, os browsers ligam-se diretamente uns aos outros (WebRTC, com a biblioteca Trystero) e não é preciso servidor.
// O átrio serve só para mostrar no menu que salas há e quanta gente têm. Cada sala tem a sua ligação à parte.
const APP = 'rafaelvictorino04.github.io/CMfixe', ATRIO = 'atrio-2';
const num = v => typeof v === 'number' && isFinite(v);
export const texto = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';
export const codigo = v => typeof v === 'string' ? v.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 12) : '';
// o que outro jogador diz da sala dele não é de confiança: limpa-se antes de usar
const limpa = d => { const c = codigo(d?.c), n = num(d?.n) ? Math.max(1, Math.min(99, d.n | 0)) : 1; return c.length > 2 ? { c, nome: texto(d.s, 24), n } : null; };
// junta anúncios da mesma sala
const junta = (L, soma) => { const m = new Map(); for (const d of L) { const s = limpa(d); if (!s) continue; const q = m.get(s.c); if (!q) m.set(s.c, s); else { q.n = soma ? q.n + s.n : Math.max(q.n, s.n); q.nome ||= s.nome; } } return [...m.values()]; };

class PelaPagina {
  constructor(r) { this.r = r; this.limite = 2900; }
  // cada jogador numa sala pública diz no átrio em qual está; a contagem é a soma
  ouve(f) { return this.r.onPeers(c => f(junta(c.peers.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.sala).map(p => ({ ...p.presence.sala, n: 1 })), true)), () => f(null)); }
  anuncia(d) { const k = JSON.stringify(d ? [d.c, d.s] : null); if (k === this.k) return; this.k = k; this.r.presence({ sala: d ? { c: d.c, s: d.s } : null }).catch(() => { }); }
  async entra(c, f, fim, onMsg, onStream) {
    let eu = ''; const s = await this.r.join('s-' + c); s.onPeers(q => { eu = q.peers.find(p => p.sameTab)?.peer || eu; f(q.peers.filter(p => !p.sameTab && p.kind === 'viewer').map(p => ({ id: p.peer, s: p.presence }))); }, e => fim(e.code));
    return { envia: d => { s.presence(d).catch(() => { }); }, primeiro: () => true, eu: () => eu, sai: () => s.leave().catch(() => { }) };
  }
}

class Direta {
  constructor(T) { this.T = T; this.cfg = { appId: APP, identity: 'none', relayConfig: { warnOnRelayFailure: false, ...(window.__reles ? { urls: window.__reles } : { redundancy: 6 }) } }; this.salas = new Map(); this.f = null; }
  abre() { if (this.at) return; const L = this.at = this.T.joinRoom(this.cfg, ATRIO), A = this.av = L.makeAction('sala'), diz = () => this.f?.(junta(this.salas.values(), false)); A.onMessage((d, { peerId }) => { d ? this.salas.set(peerId, d) : this.salas.delete(peerId); diz(); }); L.onPeerJoin(({ peerId }) => { if (this.meu) A.send(this.meu, { target: peerId }).catch(() => { }); }); L.onPeerLeave(({ peerId }) => { this.salas.delete(peerId); diz(); }); }
  fecha() { const L = this.at; if (!L) return; this.at = this.av = null; this.salas.clear(); this.k = null; this.fim = L.leave().catch(() => { }); }
  ouve(f) { this.f = f; this.abre(); f([]); return () => { this.f = null; if (!this.meu) this.fecha(); }; }
  // só um jogador de cada sala fica no átrio a anunciá-la, para as ligações não crescerem com a vila toda
  async anuncia(d) { const k = d && JSON.stringify(d); if (!d) { this.meu = null; if (!this.f) this.fecha(); return; } if (this.k === k && this.at) return; await this.fim; this.meu = d; this.abre(); this.k = k; this.av.send(d).catch(() => { }); }
  async entra(c, f, fim, onMsg, onStream, onVoz) {
    const R = this.T.joinRoom(this.cfg, 's-' + c), A = R.makeAction('eu'), M = R.makeAction('tel'), V = R.makeAction('voz'), L = new Map(), diz = () => f([...L].map(([id, s]) => ({ id, s }))); let eu = '', ult = null; R.getSelf().then(s => eu = s.peerId);
    A.onMessage((s, { peerId }) => { if (s && typeof s === 'object') { L.set(peerId, s); diz(); } }); M.onMessage((d, { peerId }) => { if (d && typeof d === 'object') onMsg?.(peerId, d); }); V.onMessage((d, { peerId }) => { if (d && typeof d === 'object') onVoz?.(peerId, d); }); R.onPeerStream((st, { peerId }) => { if (st) onStream?.(peerId, st); }); R.onPeerJoin(({ peerId }) => { if (ult) A.send(ult, { target: peerId }).catch(() => { }); }); R.onPeerLeave(({ peerId }) => { L.delete(peerId); diz(); });
    return { envia: d => { ult = d; A.send(d).catch(() => { }); }, msg: (d, alvo) => M.send(d, alvo ? { target: alvo } : undefined).catch(() => { }), voz: (d, alvo) => V.send(d, alvo ? { target: alvo } : undefined).catch(() => { }), addStream: (s, alvo) => Promise.resolve(R.addStream(s, alvo ? { target: alvo } : undefined)).catch(() => { }), removeStream: (s, alvo) => { try { R.removeStream(s, alvo ? { target: alvo } : undefined); } catch { } }, primeiro: () => !!eu && Object.keys(R.getPeers()).every(p => eu < p), eu: () => eu, sai: () => R.leave().catch(() => { }) };
  }
}

// Pelo servidor do grupo: cada jogador tem uma ligação WebSocket e o servidor reenvia as mensagens aos outros da sala.
// O servidor guarda o último estado de cada jogador, manda-o a quem entra e junta os estados novos num só envio a cada 50 ms (os de quem está longe, menos vezes).
// A voz continua direta entre jogadores; só a negociação passa por aqui.
class PeloServidor {
  constructor(url) { this.url = url; this.f = null; this.meu = null; this.k = null; }
  static testa(url) { return new Promise(r => { let w; try { w = new WebSocket(url); } catch { return r(false); } const t = setTimeout(() => { const ok = w.readyState === 1; try { w.close(1000); } catch { } r(ok); }, 4000); w.onopen = () => { clearTimeout(t); w.close(1000); r(true); }; w.onerror = () => { clearTimeout(t); r(false); }; }); }
  abre() {
    if (this.w) return; const w = this.w = new WebSocket(this.url), manda = o => { if (w.readyState === 1) w.send(JSON.stringify(o)); };
    w.onopen = () => { manda({ t: 'atrio' }); if (this.meu) manda({ t: 'anuncia', d: this.meu }); };
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m?.t === 'salas' && Array.isArray(m.L)) this.f?.(junta(m.L, false)); };
    w.onclose = () => { if (this.w !== w) return; this.w = null; if (!this.f && !this.meu) return; this.f?.([]); setTimeout(() => { if (!this.w && (this.f || this.meu)) this.abre(); }, 3000); };
  }
  fecha() { const w = this.w; this.w = null; try { w?.close(1000); } catch { } }
  ouve(f) { this.f = f; this.abre(); f([]); return () => { this.f = null; if (!this.meu) this.fecha(); }; }
  anuncia(d) { const k = d ? JSON.stringify(d) : null; if (k === this.k) return; this.k = k; this.meu = d || null; if (!d && !this.f) return this.fecha(); this.abre(); if (this.w.readyState === 1) this.w.send(JSON.stringify({ t: 'anuncia', d: this.meu })); }
  entra(c, f, fim, onMsg, onStream, onVoz) {
    return new Promise((ok, mal) => {
      const w = new WebSocket(this.url), L = new Map(), P = new Set(), diz = () => f([...L].map(([id, s]) => ({ id, s }))), manda = o => { if (w.readyState === 1) w.send(JSON.stringify(o)); };
      let eu = '', aberta = false, saiu = false; const t = setTimeout(() => { if (!aberta) { try { w.close(); } catch { } mal(new Error('O servidor não respondeu.')); } }, 8000);
      const api = { envia: d => manda({ t: 'e', d }), msg: (d, alvo) => manda({ t: 'm', d, a: alvo }), voz: (d, alvo) => manda({ t: 'v', d, a: alvo }), addStream: () => Promise.resolve(), removeStream: () => { }, primeiro: () => !!eu && [...P].every(p => eu < p), eu: () => eu, sai: () => { saiu = true; try { w.close(1000); } catch { } return Promise.resolve(); } };
      w.onopen = () => manda({ t: 'entra', c });
      w.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return; const de = typeof m.de === 'string' ? m.de : '';
        if (m.t === 'ola') { eu = String(m.id || ''); for (const p of Array.isArray(m.peers) ? m.peers : []) { if (typeof p?.id !== 'string') continue; P.add(p.id); if (p.s && typeof p.s === 'object') L.set(p.id, p.s); } aberta = true; clearTimeout(t); ok(api); diz(); }
        else if (m.t === 'entrou' && typeof m.id === 'string') P.add(m.id);
        else if (m.t === 'saiu') { P.delete(m.id); if (L.delete(m.id)) diz(); }
        else if (m.t === 'E' && Array.isArray(m.L)) { let n = 0; for (const q of m.L) if (Array.isArray(q) && typeof q[0] === 'string' && q[1] && typeof q[1] === 'object') { P.add(q[0]); L.set(q[0], q[1]); n++; } if (n) diz(); }   // estados novos dos outros, juntos pelo servidor
        else if (m.t === 'e' && de && m.d && typeof m.d === 'object') { P.add(de); L.set(de, m.d); diz(); }
        else if (m.t === 'm' && de && m.d && typeof m.d === 'object') onMsg?.(de, m.d);
        else if (m.t === 'v' && de && m.d && typeof m.d === 'object') onVoz?.(de, m.d);
      };
      w.onclose = e => { clearTimeout(t); if (saiu) return; const code = e.code === 4003 ? 'not_permitted' : 'closed'; if (!aberta) return mal(Object.assign(new Error('O servidor recusou a ligação.'), { code })); L.clear(); P.clear(); fim(code); };
    });
  }
}

// servidor do grupo (pasta servidor/ no repositório de quem o corre). O jogo liga-se a ele em qualquer site; se não responder em 4 segundos, liga-se diretamente aos outros. Com ?p2p no endereço, salta-se o servidor.
const SERVIDOR = 'https://server.tailaad751.ts.net/rede';
// devolve a ligação, ou null se aqui não se puder jogar com outros
let pronta; export const liga = () => pronta ||= (async () => {
  try { if (window.claude?.use) { const r = await window.claude.use('room'); return r ? new PelaPagina(r) : null; } const srv = !/[?&]p2p(=|&|$)/.test(location.search) && (window.__servidor || SERVIDOR); if (srv && window.WebSocket) { const u = new URL(srv, location.href); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; if (await PeloServidor.testa(u.href)) return new PeloServidor(u.href); console.warn('O servidor do jogo não respondeu: a ligar diretamente aos outros jogadores.'); } if (!window.RTCPeerConnection || !window.WebSocket || !crypto?.subtle) return null; return new Direta(await import('../lib/trystero.min.js')); } catch (e) { console.warn('Sem ligação a outros jogadores.', e); return null; }
})();
export const naPagina = () => !!window.claude?.use;
