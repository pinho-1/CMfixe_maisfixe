import { $ } from './hud.js';
import { naPagina } from './rede.js';
import { VERSAO, versao, haNova, naMain, atualiza } from './versao.js';
// As versões no menu: a de quem joga e a da main. Quem tiver uma mais antiga vê uma janela e só joga depois de atualizar.
// Se não der para saber qual é a da main (sem internet, por exemplo), ninguém fica impedido de jogar.
const ESPERA = 300000;
export class Versoes {
  constructor(aoVer) {
    this.main = 0; this.site = 0; this.aoVer = aoVer; const d = this.d = $('velha'); d.addEventListener('cancel', e => e.preventDefault()); d.addEventListener('close', () => { if (this.velha && !this.fim) this.mostra(); });   // o Esc carregado duas vezes fecha a janela à força: volta a abrir
    $('vatual').addEventListener('click', () => this.atualizar()); $('vers').addEventListener('click', () => this.velha && this.mostra());
    this.escreve(); this.ve(); this.rel = setInterval(() => { if (!document.hidden) this.ve(); }, 60000); this.volta = () => { if (!document.hidden) this.ve(); }; document.addEventListener('visibilitychange', this.volta);
  }
  get nova() { return Math.max(this.main, this.site); }
  get velha() { return this.nova > VERSAO && !this.solta; }
  // o site pode ser mais rápido a mudar do que a cópia da main que o GitHub mostra, e vice-versa: conta a maior das duas
  async ve() { const [m, s] = await Promise.all([naMain(), haNova()]); if (this.fim) return; this.main = m || this.main; this.site = s; this.sabe = 1; this.escreve(); if (this.velha) this.mostra(); }
  escreve() {
    const b = $('vers'), m = naPagina() && !this.main ? 'só se vê no site do jogo' : this.nova ? versao(Math.max(this.main, this.site)) : this.sabe ? 'sem ligação' : 'a ver…'; b.replaceChildren(...[['A tua versão', versao(VERSAO)], ['Versão na main', m]].map(([t, v]) => { const s = document.createElement('span'), e = document.createElement('b'); e.textContent = v; s.append(t + ' ', e); return s; })); b.disabled = !this.velha; b.classList.toggle('nova', this.velha);
  }
  mostra() {
    if (this.fim) return; $('vtem').textContent = versao(VERSAO); $('vha').textContent = versao(this.nova); if (!this.d.open) { this.d.showModal(); $('vatual').focus(); } this.aoVer?.();
  }
  // a versão nova chega à main um ou dois minutos antes de chegar ao site: enquanto não chega, recarregar não servia de nada
  async atualizar() {
    const b = $('vatual'), n = $('vnota'); b.disabled = true; b.textContent = 'A atualizar…'; n.textContent = ''; this.site = await haNova(); if (this.site) { await atualiza(); return; }
    n.textContent = `A ${versao(this.nova)} ainda está a chegar ao site, o que demora um ou dois minutos. Atualiza sozinho assim que chegar.`; b.textContent = 'À espera…'; clearInterval(this.esp); const t = Date.now();
    this.esp = setInterval(async () => { if (await haNova()) { clearInterval(this.esp); atualiza(); } else if (Date.now() - t > ESPERA) { clearInterval(this.esp); this.solta = 1; this.d.close(); this.escreve(); } }, 10000);   // o site não a recebeu: quem lá joga está todo nesta, por isso deixa jogar
  }
  para() { this.fim = 1; clearInterval(this.rel); clearInterval(this.esp); document.removeEventListener('visibilitychange', this.volta); if (this.d.open) this.d.close(); }
}
