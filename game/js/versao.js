// Número da versão, à vista no menu. Sobe um a cada alteração que vá para o site, para se saber se estão todos na mesma.
export const VERSAO = 4;
// o site já tem uma versão mais nova do que a que está aberta?
export async function haNova() { try { const t = await (await fetch(new URL('versao.js', import.meta.url), { cache: 'no-store' })).text(), m = /VERSAO = (\d+)/.exec(t); return m && +m[1] > VERSAO ? +m[1] : 0; } catch { return 0; } }
// volta a pedir todos os ficheiros do jogo, em vez dos que o browser guardou, e recarrega
export async function atualiza() { const L = new Set([location.href.split('#')[0], ...performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(new URL('..', import.meta.url).href))]); await Promise.allSettled([...L].map(u => fetch(u, { cache: 'reload' }))); location.reload(); }
