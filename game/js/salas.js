import { $ } from './hud.js';
import { liga, naPagina, texto, codigo } from './rede.js';
import { MAX_SALA } from './online.js';
import { entra } from './entrada.js';
import { VERSAO, versao, haNova, atualiza } from './versao.js';
// Menu de entrada: as salas abertas, criar uma sala, entrar com um código ou jogar sozinho.
const FIXAS = [['avenida', 'Avenida'], ['praca', 'Praça'], ['castelo', 'Castelo']], LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
const guardado = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { } return null; };
const novoCodigo = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => LETRAS[b % LETRAS.length]).join('');
const convite = c => naPagina() ? null : `${location.origin}${location.pathname}#sala=${c}`;
export class Salas {
  constructor(G) {
    this.G = G; this.abertas = []; const on = (i, f) => $(i).addEventListener('click', f), nome = $('nome'); nome.value = guardado('cmfixe-nome') || ''; nome.addEventListener('change', () => guardado('cmfixe-nome', texto(nome.value, 16)));
    on('criar', () => this.criar(true)); on('naocria', () => this.criar(false)); on('sozinho', () => this.joga(null));
    for (const [i, f] of [['fcria', () => this.joga({ c: novoCodigo(), nome: texto($('nsala').value, 24) || `Sala de ${this.nome()}`, pub: $('publica').checked, dono: true })], ['fcod', () => { const c = codigo($('cod').value); if (c.length < 3) { this.aviso('Escreve o código que o teu amigo te deu.'); $('cod').focus(); } else this.joga(this.sala(c)); }]]) $(i).addEventListener('submit', e => { e.preventDefault(); f(); });
    const n = $('new'); n.hidden = !G.saved; on('new', () => { if (!this.sabe) { this.sabe = 1; n.textContent = 'Apagar dinheiro, arma e missões? Carrega outra vez'; } else { G.saved = false; n.disabled = true; n.textContent = 'Vais começar do zero'; } });
    on('convida', () => this.convida()); const m = /[#&]sala=([^&]+)/.exec(location.hash); if (m) { let c = ''; try { c = codigo(decodeURIComponent(m[1])); } catch { } if (c.length > 2) { this.chamado = c; $('cod').value = c.toUpperCase(); } }
    $('ipnota').hidden = naPagina(); $('vers').textContent = 'Versão ' + versao(VERSAO); $('vers').disabled = true; haNova().then(n => { if (!n) return; const b = $('vers'); b.textContent = `Versão ${versao(VERSAO)}. Atualizar para a ${versao(n)}`; b.disabled = false; b.classList.add('nova'); b.addEventListener('click', () => { b.textContent = 'A atualizar…'; b.disabled = true; atualiza(); }); }); this.desenha(); this.procura();
  }
  nome() { return texto($('nome').value, 16) || (this.anon ||= 'Jogador ' + (100 + Math.random() * 900 | 0)); }
  aviso(t) { $('sest').textContent = t; }
  sala(c) { const f = FIXAS.find(q => q[0] === c), a = this.abertas.find(q => q.c === c); return f ? { c, nome: f[1], pub: true, fixa: true } : { c, nome: a?.nome || '', pub: !!a }; }
  criar(v) { $('fcria').hidden = !v; $('escolhe').hidden = v; if (v) { $('nsala').placeholder = `Sala de ${this.nome()}`; $('nsala').focus(); } }
  async procura() {
    this.aviso('A procurar salas…'); const R = await liga(); if (this.saiu) return; if (!R) { this.semRede = 1; this.desenha(); this.aviso('Sem ligação. Podes jogar sozinho.'); return; }
    this.para = R.ouve(L => { if (this.saiu) return; if (!L) { this.abertas = []; this.semRede = 1; } else this.abertas = L; this.desenha(); const n = this.abertas.reduce((s, q) => s + q.n, 0); this.aviso(!L ? 'Perdeu-se a ligação. Podes jogar sozinho.' : n ? `${n} ${n === 1 ? 'jogador' : 'jogadores'} nas salas` : 'Ninguém nas salas para já'); });
  }
  desenha() {
    const ul = $('salas'), L = [...FIXAS.map(([c, nome]) => ({ c, nome, n: this.abertas.find(q => q.c === c)?.n || 0 })), ...this.abertas.filter(q => !FIXAS.some(f => f[0] === q.c)).sort((a, b) => b.n - a.n).slice(0, 40)]; if (this.chamado) { const q = L.findIndex(q => q.c === this.chamado), s = q < 0 ? { c: this.chamado, nome: 'Sala do teu amigo', n: 0 } : L.splice(q, 1)[0]; s.chama = 1; L.unshift(s); }
    const k = JSON.stringify([L, this.semRede]); if (k === this.k) return; this.k = k; const foco = document.activeElement?.dataset?.c; ul.textContent = '';
    for (const s of L) { const b = document.createElement('button'), m = (n, t, c) => { const e = document.createElement(n); e.textContent = t; if (c) e.className = c; b.append(e); }; b.type = 'button'; b.dataset.c = s.c; b.className = 'sala' + (s.n ? ' gente' : '') + (s.chama ? ' chama' : ''); b.disabled = !!this.semRede || s.n >= MAX_SALA; m('b', s.nome || `Sala ${s.c.toUpperCase()}`); m('span', s.n >= MAX_SALA ? 'Cheia' : s.n ? `${s.n} de ${MAX_SALA}` : s.chama ? 'Convite' : 'Vazia'); m('i', 'Entrar'); b.addEventListener('click', () => this.joga(this.sala(s.c))); ul.append(b); if (s.c === foco) b.focus(); }
    $('criar').disabled = !!this.semRede; $('entrac').disabled = !!this.semRede;
  }
  joga(s) {
    if (this.saiu) return; this.saiu = 1; const G = this.G; guardado('cmfixe-nome', texto($('nome').value, 16)); G.online.nome = this.nome(); document.activeElement?.blur?.(); const novo = !G.saved; G.begin(G.saved); this.para?.(); if (s) G.online.entra(s); entra(G, s ? s.nome || `Sala ${s.c.toUpperCase()}` : 'Campo Maior', novo);
  }
  // no menu de pausa
  pausa() { const s = this.G.online.sala, e = $('psala'); $('convida').hidden = !s; e.hidden = !s; if (!s) return; e.textContent = `${s.nome || 'Sala'}. Código ${s.c.toUpperCase()}. ${[this.G.online.nome + ' (tu)', ...this.G.online.list.map(o => o.tag + (o.versao === VERSAO ? '' : ' (outra versão)'))].join(', ')}. Versão ${versao(VERSAO)}`; $('convida').textContent = convite(s.c) ? 'Convidar amigos' : 'Copiar o código da sala'; }
  async convida() {
    const s = this.G.online.sala; if (!s) return; const u = convite(s.c), b = $('convida'); try { if (u && navigator.share && document.body.classList.contains('touch')) { await navigator.share({ title: 'CMfixe', text: `Entra na minha sala em Campo Maior. Código: ${s.c.toUpperCase()}`, url: u }); return; } await navigator.clipboard.writeText(u || s.c.toUpperCase()); b.textContent = u ? 'Ligação copiada' : 'Código copiado'; } catch (e) { if (e?.name !== 'AbortError') b.textContent = `Código: ${s.c.toUpperCase()}`; }
  }
}
