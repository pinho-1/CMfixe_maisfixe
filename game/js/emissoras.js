// O rádio do carro: emissões em direto das próprias rádios, tocadas a partir do endereço de cada uma. O jogo não guarda nem volta a emitir nada.
// u: os endereços por ordem; se um falhar passa-se ao seguinte. Gasta internet só enquanto o rádio está ligado.
import { clamp } from './util.js';
const TRITON = 'https://playerservices.streamtheworld.com/api/livestream-redirect/';
export const EMISSORAS = [
  { name: 'RFM', desc: 'em direto, Portugal', u: [TRITON + 'RFM.mp3', TRITON + 'RFMAAC.aac'] },
  { name: 'Rádio Comercial', desc: 'em direto, Portugal', u: ['https://stream-icy.bauermedia.pt/comercial.mp3', 'https://stream-hls.bauermedia.pt/comercial.aac/playlist.m3u8'] },
  { name: 'LOS40', desc: 'em direto, Espanha', u: [TRITON + 'LOS40.mp3'] },
];
const NADA = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==', LIMITE = 10e3, DESCANSO = 12e3;
export class Emissao {
  constructor(som) { this.som = som; this.S = null; this.est = 'fora'; this.v = 0; this.alvo = 0; this.visto = -1e9; }
  // tem de correr dentro de um clique: o iPhone só deixa tocar um elemento em que a pessoa já tenha mexido
  prepara() {
    if (this.a) return; const a = this.a = new Audio(); a.preload = 'none'; a.src = NADA; a.play()?.catch?.(() => { });
    a.addEventListener('playing', () => { if (this.est !== 'liga') return; this.est = 'toca'; this.muda(); }); a.addEventListener('error', () => { if (this.est === 'liga' || this.est === 'toca') this.falha(); }); a.addEventListener('ended', () => { if (this.est === 'toca') this.falha(); });
    // há páginas que não deixam tocar som de outros sítios (a versão de teste, por exemplo): aí não vale a pena insistir
    document.addEventListener('securitypolicyviolation', e => { if (/media-src|default-src/.test(e.effectiveDirective) && !/^data/.test(e.blockedURI) && !this.barrado) { this.barrado = true; this.est = 'barrado'; this.muda(); } });
    setInterval(() => this.passo(), 60);
  }
  muda() { this.aoMudar?.(this.S, this.est); }
  // chamado a cada quadro com a rádio que devia estar a ouvir-se (ou nada)
  pede(S, vol) { this.visto = performance.now(); this.alvo = S ? vol : 0; if (S && S !== this.S) { this.S = S; this.i = 0; this.liga(); } }
  liga() { const a = this.a; if (!a) return; this.v = 0; if (this.barrado) { this.est = 'barrado'; this.muda(); return; } this.est = 'liga'; this.desde = performance.now(); a.src = this.S.u[this.i]; const p = a.play(); p?.catch?.(e => { if (e?.name === 'NotAllowedError') this.est = 'toque'; }); this.muda(); }
  falha() { if (this.barrado) return; if (++this.i < this.S.u.length) { this.liga(); return; } this.est = 'erro'; this.desde = performance.now(); this.v = 0; this.muda(); }
  larga() { if (!this.S) return; this.S = null; this.est = 'fora'; this.v = 0; const a = this.a; a.pause(); a.removeAttribute('src'); a.load(); this.muda(); }
  // o volume sobe e desce aos poucos. Sem quem peça (pausa, saiu do carro), cala-se, e ao fim de uns segundos larga a emissão para não gastar internet
  passo() {
    const t = performance.now(), s = this.som, a = this.a, ativo = t - this.visto < 3000 && !document.hidden && s.querRadio;
    if (this.S) { if (ativo) this.calado = t; else if (t - (this.calado || t) > 6000) this.larga(); }
    if (this.S && ativo && this.est === 'liga' && t - this.desde > LIMITE) this.falha(); if (this.S && ativo && this.est === 'erro' && t - this.desde > DESCANSO) { this.i = 0; this.liga(); }
    const q = ativo && this.est === 'toca' ? this.alvo : 0; this.v += clamp(q - this.v, -.06, .035); const abafa = s.out && s.vol > .01 ? clamp(s.out.gain.value / s.vol, 0, 1) : 1; a.muted = this.v < .004 && this.est !== 'fora'; a.volume = clamp(this.v * s.vol * abafa, 0, 1);
    s.chiado(ativo && (this.est === 'liga' || this.est === 'toca' && this.v < q * .5) ? this.alvo : 0);
  }
}
