// O que se escolhe ao abrir o jogo, conforme a qualidade gravada e o aparelho: são peças que ficam feitas de uma vez (geometria e materiais).
// O que se liga e desliga a meio do jogo está em LIGA (grafico.js).
let q; try { q = JSON.parse(localStorage.getItem('raia2'))?.q; } catch { }
let leve; try { leve = localStorage.getItem('raia-leve') === '1'; } catch { }
const tel = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches, b = q !== 'baixa', p = b && (q === 'alta' || (!tel && !leve));
// fachadas: portas e janelas recuadas · arvores: ramos à vista e copas em cachos · luz: ressalto do sol e candeeiros nas paredes
export const PR = { fachadas: +b, arvores: +p, luz: +p, ...(globalThis.__proto || {}) };
// a automática viu que este computador não aguenta: da próxima vez abre já mais leve. Escolher outra qualidade limpa isto
export const marcaRealce = v => { try { localStorage.setItem('raia-realce', v); } catch { } }, realceMax = () => { try { return +(localStorage.getItem('raia-realce') ?? 2); } catch { return 2; } };
export const marcaLeve = v => { if (!v) try { localStorage.removeItem('raia-realce'); } catch { } try { v ? localStorage.setItem('raia-leve', '1') : localStorage.removeItem('raia-leve'); } catch { } };
