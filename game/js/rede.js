// Ligação entre jogadores. Há dois caminhos com as mesmas funções: na página do Claude usa-se a sala que ela oferece; no site, os browsers ligam-se diretamente uns aos outros (WebRTC, com a biblioteca Trystero) e não é preciso servidor.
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

// devolve a ligação, ou null se aqui não se puder jogar com outros
let pronta; export const liga = () => pronta ||= (async () => {
  try { if (window.claude?.use) { const r = await window.claude.use('room'); return r ? new PelaPagina(r) : null; } if (!window.RTCPeerConnection || !window.WebSocket || !crypto?.subtle) return null; return new Direta(await import('../lib/trystero.min.js')); } catch (e) { console.warn('Sem ligação a outros jogadores.', e); return null; }
})();
export const naPagina = () => !!window.claude?.use;
