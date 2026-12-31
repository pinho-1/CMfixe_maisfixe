// Painel das casas da Mobilária: ver, encontrar no mapa, comprar e vender. A lista e as regras estão em lares.js.
import { LARES, TIPO, lar, eur, venda, meus, impede, compra, vende, cheia } from './lares.js';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ABAS = [['todas', 'Todas'], ['minhas', 'Minhas'], ['ap', 'Apartamentos'], ['mo', 'Moradias'], ['es', 'Especiais']];
const SO = LARES.length === 1 ? LARES[0].id : null;   // com uma casa só não há lista
const foto = l => `background-position:${l.foto % 4 / 3 * 100}% ${(l.foto / 4 | 0) / 3 * 100}%`;

export class Mercado {
  constructor(G) {
    this.G = G; this.aberto = false; this.el = document.getElementById('mercado'); if (!this.el) { this.el = document.createElement('aside'); this.el.id = 'mercado'; this.el.hidden = true; this.el.setAttribute('aria-label', 'Casas à venda'); (document.getElementById('estilo')?.parentNode || document.body).appendChild(this.el); }
    this.el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !this.aberto) return; const { a, id } = b.dataset; if (a === 'fechar') this.fecha(); else if (a === 'aba') this.muda(id); else if (a === 'casa') { this.sel = id; this.certo = 0; this.G.snd.sfx('telTap'); this.desenha(); } else if (a === 'volta') { this.sel = null; this.certo = 0; this.desenha(); } else if (a === 'mapa') this.leva(lar(this.sel)); else if (a === 'compra' || a === 'vende') this.negocio(a, lar(this.sel)); });
  }
  abre(casa, aba = 'todas') {
    const G = this.G; if (this.aberto) return; G.tel?.fecha(true); G.sala?.fechaCarta?.(); this.casa = casa; this.aba = aba; this.sel = SO; this.certo = 0; this.aberto = true; document.exitPointerLock?.(); G.keys.clear(); G.P.vx = G.P.vz = G.P.anim = 0; document.body.classList.add('estilo-on'); this.vista = casa.vista(aba === 'minhas'); this.el.hidden = false; this.desenha(); G.snd.sfx('telAbre');
  }
  fecha(calado) { if (!this.aberto) return; const G = this.G; this.aberto = false; this.el.hidden = true; document.body.classList.remove('estilo-on'); G.keys.clear(); G.cam.fov = 62; G.cam.updateProjectionMatrix(); G.camYaw = G.P.h; G.camPitch = .16; if (calado === true) return; G.snd.sfx('telTap'); if (G.state === 'play' && !matchMedia('(pointer:coarse)').matches) try { document.getElementById('c').requestPointerLock?.()?.catch?.(() => { }); } catch { } }
  tecla(k) { if (k === 'Escape' || k === 'KeyQ') { if (this.sel && !SO) { this.sel = null; this.certo = 0; this.desenha(); } else this.fecha(); return; } if (!SO && /^Digit[1-5]$/.test(k)) this.muda(ABAS[+k[5] - 1][0]); }
  muda(id) { this.aba = id; this.sel = null; this.certo = 0; this.G.snd.sfx('telTap'); this.desenha(); this.el.querySelector('.mc-lista')?.scrollTo(0, 0); }
  camera() { const c = this.G.cam, [a, b] = this.vista; c.position.set(...a); if (c.fov !== 56) { c.fov = 56; c.updateProjectionMatrix(); } c.lookAt(...b); if (innerWidth > 780) c.rotateY(-.3); else if (innerHeight > innerWidth) c.rotateX(-.42); }
  leva(l) { const G = this.G; this.fecha(); G.way = { x: l.x, z: l.z }; G.gps = null; G.navigate(); G.hud.toast(`${TIPO[l.t]} na ${l.rua}. O caminho está no mapa.`, 'good'); }
  // o primeiro toque pergunta, o segundo assina
  negocio(a, l) {
    const G = this.G, q = this.casa.agente, compro = a === 'compra'; if (compro && impede(G, l)) return; if (this.certo !== a) { this.certo = a; G.snd.sfx('telTap'); this.desenha(); return; } this.certo = 0;
    if (compro ? compra(G, l) : vende(G, l)) { G.snd.sfx('ok'); G.bubble(compro ? 'Parabéns! Aqui tem a chave do quartel.' : 'Está vendida. Volte sempre.', q); G.hud.toast(compro ? `Tens a chave da casa da ${l.rua}. Está no mapa com um H verde.` : `Vendeste a casa por ${eur(venda(l))}.`, 'good'); if (!compro) this.sel = SO; } this.desenha();
  }
  desenha() {
    const G = this.G, l = this.sel && lar(this.sel), lista = this.aba === 'todas' ? LARES : this.aba === 'minhas' ? meus(G) : LARES.filter(q => q.t === this.aba), topo = this.el.querySelector('.mc-lista')?.scrollTop || 0;
    const cab = `<header><h2>Mobilária</h2><span class="mc-din">Tens ${eur(G.money)}</span><button class="mc-x" data-a="fechar" aria-label="Fechar">×</button></header>`;
    if (l) {
      const meu = G.lares.has(l.id), nao = meu ? cheia(G) ? 'Tira primeiro as coisas do armário.' : '' : impede(G, l); this.el.innerHTML = `${cab}<div class="mc-ficha">${SO ? '' : '<button class="mc-volta" data-a="volta">‹ Todas as casas</button>'}<div class="mc-foto${SO ? ' so' : ''}" style="${foto(l)}"></div><h3>${TIPO[l.t]}, ${esc(l.rua)}</h3><p class="mc-onde">${esc(l.terra)} · ${l.m2} m²${meu ? ' · <b>é tua</b>' : ''}</p><p>${esc(l.d)}</p><ul><li>A porta abre com a chave que recebes aqui.</li><li>Na cama podes dormir e guardar o jogo.</li><li>No armário cabem 20 coisas.</li></ul></div>
      <footer><strong>${eur(meu ? venda(l) : l.p)}</strong>${nao ? `<em>${esc(nao)}</em>` : ''}<div><button data-a="mapa">Ver no mapa</button>${meu ? `<button class="mc-sim" data-a="vende" ${nao ? 'disabled' : ''}>${this.certo === 'vende' ? 'Confirmar a venda' : 'Vender'}</button>` : `<button class="mc-sim" data-a="compra" ${nao ? 'disabled' : ''}>${this.certo === 'compra' ? 'Assinar e pagar' : 'Comprar'}</button>`}</div></footer>`; return;
    }
    this.el.innerHTML = `${cab}<nav>${ABAS.map(([k, n]) => `<button data-a="aba" data-id="${k}" class="${k === this.aba ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="mc-lista">${lista.map(q => `<button data-a="casa" data-id="${q.id}"><i style="${foto(q)}"></i><span><b>${esc(q.rua)}</b><small>${TIPO[q.t]} · ${esc(q.terra)} · ${q.m2}&nbsp;m²</small></span><strong class="${G.lares.has(q.id) ? 'sua' : q.p > G.money ? 'cara' : ''}">${G.lares.has(q.id) ? 'É tua' : eur(q.p)}</strong></button>`).join('') || '<p class="mc-nada">Ainda não tens nenhuma casa.</p>'}</div>`; const n = this.el.querySelector('.mc-lista'); if (n) n.scrollTop = topo;
  }
}
