// Menus de Música e de Gráficos, dentro da pausa. Os gráficos também se abrem a partir do menu de entrada.
import { $ } from './hud.js';
import { PARTES, partes, marcaLeve } from './nivel.js';
import { STATIONS } from './audio.js';
const NOMES = { alta: 'Máxima', auto: 'Automática', media: 'Média', baixa: 'Baixa', pers: 'Personalizada' };
const LINHAS = {
  res: ['Resolução', ['Baixa', 'Normal', 'Máxima']], som: ['Sombras', ['Desligadas', 'Normais', 'Nítidas']], luz: ['Luz', ['Simples', 'Boa', 'Completa'], 'Luz que ressalta das paredes, cantos sombreados e bruma ao longe'],
  tex: ['Texturas', ['Simples', 'Boas', 'Completas'], 'Relevo das pedras e telhas e brilho dos materiais'], veg: ['Vegetação', ['Simples', 'Boa', 'Com relva'], ''], dist: ['Distância de visão', ['Curta', 'Média', 'Longa']], vila: ['Casas e árvores', ['Simples', 'Boas', 'Completas'], 'Só muda quando voltares a abrir o jogo'] };
const cria = (n, t, c) => { const e = document.createElement(n); if (t) e.textContent = t; if (c) e.className = c; return e; };
export class Opcoes {
  constructor(G) {
    this.G = G; const on = (i, f) => $(i).addEventListener('click', f); on('omus', () => this.abre('musica')); on('ogra', () => this.abre('graficos')); on('mgra', () => this.abre('graficos')); on('ovolta', () => this.fecha());
    // gráficos
    const q = $('gq'); for (const k in NOMES) { const o = cria('option', NOMES[k]); o.value = k; q.append(o); } q.addEventListener('change', () => this.qualidade(q.value)); this.s = {};
    for (const k of PARTES) { const [n, op, nota] = LINHAS[k], l = cria('label', '', 'opt'), t = cria('span', n), s = cria('select'); if (nota) t.append(cria('small', nota)); op.forEach((x, i) => { const o = cria('option', x); o.value = i; s.append(o); }); s.addEventListener('change', () => this.parte(k, +s.value)); l.append(t, s); $('gpartes').append(l); this.s[k] = s; }
    $('gfps').addEventListener('change', () => { G.verFps = $('gfps').checked; G.save(); });
    // música
    const m = $('mest'); STATIONS.forEach((x, i) => { const o = cria('option', `${x.name}, ${x.desc}`); o.value = i; m.append(o); }); m.addEventListener('change', () => { G.snd.st = +m.value; this.guarda(); });
    $('monde').addEventListener('change', () => { const v = $('monde').value; if (v === 'nunca') { G.snd.st = STATIONS.length; G.tel.radioPe = false; } else { if (!STATIONS[G.snd.st]) G.snd.st = +m.value || 0; G.tel.radioPe = v === 'sempre'; } this.guarda(); }); $('mvol').addEventListener('input', () => { G.snd.volMusica(+$('mvol').value); this.guarda(); });
  }
  // no menu de entrada ainda não há jogo para gravar: junta-se só a escolha ao que já lá está
  guarda() { const G = this.G; if (G.state === 'menu') try { const s = JSON.parse(localStorage.getItem('raia2')); if (s) localStorage.setItem('raia2', JSON.stringify({ ...s, q: G.qual, qn: 1, gr: G.graf })); } catch { } else G.save(); this.mostra(); }
  qualidade(q) { const G = this.G; if (q === 'pers') G.graf = partes(G.qual, G.graf); G.qual = q; marcaLeve(0); G.quality(); this.guarda(); this.nota(); }
  parte(k, v) { const G = this.G; G.graf = { ...partes(G.qual, G.graf), [k]: v }; G.qual = 'pers'; G.quality(); this.guarda(); this.nota(); }
  nota() { const G = this.G; $('gnota').hidden = partes(G.qual, G.graf).vila === this.vila; }
  mostra() {
    const G = this.G, p = partes(G.qual, G.graf), st = STATIONS[G.snd.st]; this.vila ??= p.vila; $('gq').value = G.qual; for (const k of PARTES) this.s[k].value = p[k]; $('gfps').checked = !!G.verFps;
    $('mvol').value = G.snd.vm; $('monde').value = !st ? 'nunca' : G.tel.radioPe ? 'sempre' : 'carro'; if (st) $('mest').value = G.snd.st; $('mest').disabled = !st;
  }
  // com o jogo em pausa o som está parado: aqui ouve-se só a música, para se acertar o volume
  ouve(v) { clearInterval(this.t); const S = this.G.snd; if (!v) { S.radio(false); if (this.G.state === 'pause') setTimeout(() => { if (this.G.state === 'pause' && !this.aberto) S.c?.suspend(); }, 350); return; } S.engine(0, false); S.loops(0, 0, 0); S.c?.resume(); this.t = setInterval(() => S.radio(true), 80); }
  abre(k) { this.aberto = k; this.mostra(); this.nota(); $('otit').textContent = k === 'musica' ? 'Música' : 'Gráficos'; $('pmus').hidden = k !== 'musica'; $('pgra').hidden = k === 'musica'; $('opcoes').hidden = false; if (k === 'musica') this.ouve(true); $(k === 'musica' ? 'mvol' : 'gq').focus(); $('opcoes').firstElementChild.scrollTop = 0; }
  fecha() { if (!this.aberto) return false; const k = this.aberto; this.aberto = null; $('opcoes').hidden = true; if (k === 'musica') this.ouve(false); this.G.save(); return true; }
}
