// A roda das rádios: segura-se o R dentro do carro, aponta-se a uma das quatro partes (três rádios e desligar) e larga-se. No telemóvel é o botão Rádio, a arrastar o dedo ou com dois toques.
import { $ } from './hud.js';
import { EMISSORAS } from './emissoras.js';
import { recarrega } from './pistola.js';
const R0 = 34, R1 = 97, FOLGA = 1.6, P = (r, a) => [r * Math.cos(a), r * Math.sin(a)].map(v => v.toFixed(2)).join(' '), rad = g => g * Math.PI / 180;
const MEIO = [-90, 0, 180, 90], OFF = EMISSORAS.length, PARTES = [...EMISSORAS, { name: 'Desligar' }];   // graus do meio de cada parte: em cima, à direita, à esquerda e, em baixo, desligar
const parte = m => { const a = rad(m - 45), b = rad(m + 45), f = r => FOLGA / r; return `M${P(R1, a + f(R1))}A${R1} ${R1} 0 0 1 ${P(R1, b - f(R1))}L${P(R0, b - f(R0))}A${R0} ${R0} 0 0 0 ${P(R0, a + f(R0))}Z`; };
export class Roda {
  constructor(G) {
    this.G = G; this.sel = -1; let avisou = null; G.snd.em.aoMudar = (S, est) => { if (est === 'toca') avisou = null; else if (est === 'barrado' && avisou !== 'b') { avisou = 'b'; G.hud.toast('Aqui não se ouvem as rádios: esta página bloqueia som de fora. No site do jogo ouvem-se.', 'bad'); } else if (est === 'erro' && avisou !== S) { avisou = S; G.hud.toast(`${S.name}: sem sinal.`, 'bad'); } }; const e = this.e = $('roda');
    e.innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true">${PARTES.map((s, i) => { const [x, y] = P(64, rad(MEIO[i])).split(' '), l = s.name.split(' '); return `<g data-i="${i}"><path d="${parte(MEIO[i])}"/><text class="${s.name.length > 8 ? 'p' : ''}" x="${x}" y="${+y - (l.length - 1) * 6 + 5}">${l.map((w, k) => `<tspan x="${x}" dy="${k ? 13 : 0}">${w}</tspan>`).join('')}</text><circle cx="${x}" cy="${+y + 13 + (l.length - 1) * 6}" r="2.4"/></g>`; }).join('')}</svg><div id="rodac"></div>`;
    this.g = [...e.querySelectorAll('g')]; for (const g of this.g) g.addEventListener('pointerdown', v => { if (!this.fixa) return; v.preventDefault(); v.stopPropagation(); this.sel = +g.dataset.i; this.fecha(true); }); e.addEventListener('pointerdown', () => { if (this.fixa) this.fecha(false); });
    const b = $('radb'); let id = null, x0, y0; b.addEventListener('pointerdown', v => { v.preventDefault(); if (this.aberta) { this.fecha(false); return; } if (!this.abre()) return; id = v.pointerId; x0 = v.clientX; y0 = v.clientY; try { b.setPointerCapture(id); } catch { } });
    b.addEventListener('pointermove', v => { if (v.pointerId === id && this.aberta) { this.x = (v.clientX - x0) * 1.3; this.y = (v.clientY - y0) * 1.3; this.escolhe(); } });
    const up = v => { if (v.pointerId !== id) return; id = null; if (!this.aberta) return; if (this.sel < 0) { this.fixa = 1; this.e.classList.add('fixa'); this.pinta(); } else this.fecha(true); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  pode() { const G = this.G; return G.state === 'play' && !!G.dentro && !G.morto && !G.tonto && !G.busy && !G.tel?.aberto; }
  // R em baixo. Com a pistola na mão e balas a faltar, um toque curto recarrega; a roda só abre se se segurar
  tecla(recarga) { if (!this.pode()) return; if (recarga) this.espera = .22; else this.abre(); }
  solta() { if (this.espera > 0) { this.espera = 0; if (this.pode()) recarrega(this.G); return; } if (this.aberta && !this.fixa) this.fecha(true); }
  abre() { if (this.aberta || !this.pode()) return false; this.aberta = true; this.fixa = 0; this.espera = 0; this.x = this.y = 0; this.sel = -1; this.e.classList.remove('fixa'); this.e.hidden = false; document.body.classList.add('roda'); this.G.keys.delete('Fire'); this.G.keys.delete('Aim'); this.pinta(); return true; }
  // rato preso: soma-se o movimento; rato solto: conta a posição em relação ao centro
  mexe(dx, dy) { if (this.fixa) return; this.x += dx; this.y += dy; const l = Math.hypot(this.x, this.y); if (l > 90) { this.x *= 90 / l; this.y *= 90 / l; } this.escolhe(); }
  aponta(X, Y) { const r = this.e.firstElementChild.getBoundingClientRect(), k = 200 / r.width; this.x = (X - r.left - r.width / 2) * k; this.y = (Y - r.top - r.height / 2) * k; this.escolhe(); }
  escolhe() { let s = -1; if (Math.hypot(this.x, this.y) > 26) { const a = Math.atan2(this.y, this.x) * 180 / Math.PI; s = MEIO.findIndex(m => Math.abs(((a - m + 540) % 360) - 180) <= 45.01); } if (s === this.sel) return; this.sel = s; if (s >= 0) this.G.snd.tone(700, .03, 'sine', .05); this.pinta(); }
  pinta() { const st = this.G.snd.st; this.g.forEach((g, i) => { g.classList.toggle('on', i === this.sel); g.classList.toggle('toca', i === st); }); const s = PARTES[this.sel] || EMISSORAS[st]; $('rodac').textContent = this.fixa ? 'Toca numa' : this.sel >= 0 ? s.name : s ? 'A dar' : 'Desligado'; }
  fecha(vale) { this.espera = 0; if (!this.aberta) return; this.aberta = false; this.fixa = 0; this.e.hidden = true; document.body.classList.remove('roda'); const G = this.G, s = PARTES[this.sel]; if (vale && s && G.snd.st !== this.sel) { G.snd.st = this.sel; G.hud.toast(this.sel === OFF ? 'Rádio desligada' : s.name); G.save(); } }
  passo(dt) { const G = this.G; if (G.dentro && !this.dica) { this.dica = 1; if (!document.body.classList.contains('touch')) G.hud.toast('Segura no R para escolher a rádio.'); } if (this.aberta && !this.pode()) this.fecha(false); if (this.espera > 0 && (this.espera -= dt) <= 0) { this.espera = 0; this.abre(); } }
}
