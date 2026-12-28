// O que cada qualidade liga. Há quatro prontas e a personalizada, em que se escolhe cada parte (menu Gráficos, opcoes.js).
// res: resolução · som: sombras · luz · tex: texturas · veg: vegetação · dist: distância a que se vê · vila: pormenor de casas e árvores, feito uma vez ao abrir
export const PARTES = ['res', 'som', 'luz', 'tex', 'veg', 'dist', 'vila'];
const Q = {
  alta: { res: 2, som: 2, luz: 2, tex: 2, veg: 2, dist: 2, vila: 2 }, media: { res: 1, som: 1, luz: 1, tex: 1, veg: 1, dist: 1, vila: 1 }, baixa: { res: 0, som: 0, luz: 0, tex: 0, veg: 0, dist: 0, vila: 0 },
  auto: { res: 1, som: 2, luz: 2, tex: 2, veg: 2, dist: 1, vila: 2 }, movel: { res: 1, som: 1, luz: 0, tex: 1, veg: 1, dist: 1, vila: 1 } };
const le = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const tel = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
// a automática viu que este computador não aguenta: da próxima vez abre já mais leve. Escolher outra qualidade limpa isto
export const marcaRealce = v => { try { localStorage.setItem('raia-realce', v); } catch { } }, realceMax = () => +(le('raia-realce') ?? 2);
export const marcaLeve = v => { try { if (v) localStorage.setItem('raia-leve', '1'); else for (const k of ['raia-leve', 'raia-realce']) localStorage.removeItem(k); } catch { } };
// as partes de uma qualidade; meu é o que quem joga escolheu à mão
export const partes = (q, meu) => {
  if (q === 'pers' && meu) { const o = {}; for (const k of PARTES) o[k] = [0, 1, 2].includes(meu[k]) ? meu[k] : Q.media[k]; return o; } if (Q[q] && q !== 'auto' && q !== 'movel') return { ...Q[q] };
  if (tel) return { ...Q.movel }; const r = realceMax(), o = { ...Q.auto }; if (r < 2) { o.som = o.luz = 1; if (r < 1) o.tex = 1; } if (le('raia-leve') === '1') o.veg = o.vila = 1; return o;
};
// por norma vem tudo no máximo; só nos telemóveis é que é automática, para não irem abaixo. Os jogos gravados antes disto (sem qn) tinham a automática sem ninguém a ter escolhido
export const qualDe = s => !s?.q || (s.q === 'auto' && !s.qn) ? (tel ? 'auto' : 'alta') : s.q;
let g; try { g = JSON.parse(le('raia2')); } catch { }
// o que fica feito de uma vez ao abrir: fachadas (portas e janelas recuadas), arvores (ramos à vista e copas em cachos), folha (definição das portas e janelas) e relva
const p = partes(qualDe(g), g?.gr); export const PR = { fachadas: +(p.vila > 0), arvores: +(p.vila > 1), folha: tel ? .5 : p.tex ? 2 : 1, relva: +(p.veg > 1), ...(globalThis.__proto || {}) };
