// Trabalho na Fábrica Hutchinson (Rua A 3): chefe de turno, limite de turnos por tempo de jogo
// e 2 mini-jogos de fabrico de peças de borracha (moldagem de pneus e extrusão/corte de tiras).
import { Person, LOOK } from './actors.js';
import { clamp, pick, rnd } from './util.js';

export const MAX_TURNOS = 4;        // máximo de tarefas pagas por janela de tempo de jogo
export const JANELA_HORAS = 6;      // duração da janela em horas no jogo (1h = 2 min reais -> 6h = 12 min reais)

const CHEFE_LOOK = LOOK({
  tipo: 'mecanico', skin: 0xd29c76, hair: 0x3b2c20,
  top: 0x244c84, leg: 0x23385a, vest: 0xd9a420, hat: 0x244c84, shoe: 0x1c1e22, fat: 1.08
});

export function fmtHorasJogo(h) {
  const mins = Math.max(1, Math.ceil(h * 60));
  const hh = Math.floor(mins / 60), mm = mins % 60;
  return hh ? (mm ? `${hh}h ${String(mm).padStart(2, '0')}m` : `${hh}h`) : `${mm}m`;
}

export class FabricaHutchinson {
  constructor(G) {
    this.G = G;
    this.ativo = null; // null | { tipo: 'pneus'|'tiras', ... }
    this.olaT = -99;
    this.info = G.w.hutchTrabalho || null;
    this.montaChefe();
    this.montaDom();
  }

  montaChefe() {
    const I = this.info;
    if (!I) return;
    const p = new Person(I.chefe[0], I.chefe[1], CHEFE_LOOK, { scale: 1 });
    p.h = I.chefeH;
    p.y = I.y;
    p.fixed = true;
    p.pose = 'talk';
    this.chefe = this.G.npc.hutch_chefe = p;
  }

  montaDom() {
    const m = document.createElement('div');
    m.id = 'fab-modal';
    m.hidden = true;
    m.innerHTML = `
      <div id="fab-box" role="dialog" aria-modal="true" aria-labelledby="fab-tit">
        <div class="fab-head">
          <div>
            <h2 id="fab-tit">Fábrica Hutchinson</h2>
            <div class="fab-sub" id="fab-sub"></div>
            <div class="fab-badge" id="fab-badge"></div>
          </div>
          <button type="button" class="fab-close" id="fab-x" aria-label="Fechar">✕</button>
        </div>
        <div class="fab-stats">
          <div class="fab-stat"><span id="fab-s1l">Peças</span><b id="fab-s1v">0 / 3</b></div>
          <div class="fab-stat"><span id="fab-s2l">Qualidade</span><b id="fab-s2v">100%</b></div>
          <div class="fab-stat"><span id="fab-s3l">Fase</span><b id="fab-s3v">Pressão</b></div>
        </div>
        <div class="fab-stage"><canvas id="fab-cv" width="560" height="310"></canvas></div>
        <div class="fab-msg" id="fab-msg"></div>
        <div class="fab-res" id="fab-res" hidden></div>
        <div class="fab-actions">
          <button type="button" id="fab-act">Acionar</button>
          <button type="button" id="fab-cancel">Sair</button>
        </div>
        <div class="fab-hint" id="fab-hint">Espaço, E ou clique para acionar · Esc ou Q para sair</div>
      </div>`;
    document.body.append(m);
    this.el = {
      modal: m,
      tit: m.querySelector('#fab-tit'),
      sub: m.querySelector('#fab-sub'),
      badge: m.querySelector('#fab-badge'),
      s1l: m.querySelector('#fab-s1l'), s1v: m.querySelector('#fab-s1v'),
      s2l: m.querySelector('#fab-s2l'), s2v: m.querySelector('#fab-s2v'),
      s3l: m.querySelector('#fab-s3l'), s3v: m.querySelector('#fab-s3v'),
      cv: m.querySelector('#fab-cv'),
      msg: m.querySelector('#fab-msg'),
      res: m.querySelector('#fab-res'),
      act: m.querySelector('#fab-act'),
      cancel: m.querySelector('#fab-cancel'),
      x: m.querySelector('#fab-x'),
      hint: m.querySelector('#fab-hint'),
    };
    this.ctx = this.el.cv.getContext('2d');
    const acao = e => { e.preventDefault(); e.stopPropagation(); this.acao(); };
    this.el.act.addEventListener('pointerdown', acao);
    this.el.cv.addEventListener('pointerdown', e => { if (this.ativo && !this.ativo.fim) acao(e); });
    this.el.cancel.addEventListener('click', () => this.fecha());
    this.el.x.addEventListener('click', () => this.fecha());
  }

  // ---------- controlo de limite de turnos por tempo no jogo
  ativos() {
    const G = this.G, agora = G.tempoJogo || 0;
    if (!Array.isArray(G.hutchTurnos)) G.hutchTurnos = [];
    G.hutchTurnos = G.hutchTurnos.filter(t => typeof t === 'number' && isFinite(t) && t <= agora + .02 && agora - t < JANELA_HORAS);
    return G.hutchTurnos;
  }

  restantes() { return Math.max(0, MAX_TURNOS - this.ativos().length); }

  esperaHoras() {
    const L = this.ativos();
    if (L.length < MAX_TURNOS) return 0;
    return Math.max(0, JANELA_HORAS - ((this.G.tempoJogo || 0) - Math.min(...L)));
  }

  registaTurno() {
    const L = this.ativos();
    L.push(this.G.tempoJogo || 0);
    this.G.hutchTurnos = L.slice(-MAX_TURNOS);
    this.G.save();
  }

  // ---------- interação no mundo 3D
  passo(dt) {
    const G = this.G, I = this.info;
    if (I && !G.dentro && !this.ativo && I.emFabrica(G.P.x, G.P.z)) {
      if (G.time - this.olaT > 65 && !G.stars) {
        this.olaT = G.time;
        const r = this.restantes();
        G.bubble(r > 0
          ? `Bom trabalho! Tens ${r} de ${MAX_TURNOS} turnos livres na prensa de pneus ou na linha de tiras.`
          : `Turno cheio (${MAX_TURNOS}/${MAX_TURNOS}). Próxima vaga daqui a ${fmtHorasJogo(this.esperaHoras())} no jogo.`, this.chefe);
      }
    }
    if (!this.ativo) return;
    if (this.ativo.tipo === 'pneus') this.tickPneus(dt);
    else this.tickTiras(dt);
    this.desenha();
  }

  interage(E) {
    const G = this.G, I = this.info, P = G.P;
    if (!I || G.dentro || G.veh || this.ativo || !I.emFabrica(P.x, P.z)) return '';
    const d = pt => Math.hypot(P.x - pt[0], P.z - pt[1]);
    const r = this.restantes(), esp = this.esperaHoras();
    const estado = r > 0 ? `${r}/${MAX_TURNOS} turnos` : `cheio · volta em ${fmtHorasJogo(esp)}`;

    if (d(I.pneus) < 2.25) {
      if (E) this.tentaAbrir('pneus');
      return r > 0
        ? `E: Moldar pneus (Prensa hidráulica · ${estado})`
        : `Prensa de pneus — limite atingido (${estado})`;
    }
    if (d(I.tiras) < 2.25) {
      if (E) this.tentaAbrir('tiras');
      return r > 0
        ? `E: Produzir tiras de borracha (Linha de extrusão · ${estado})`
        : `Linha de tiras de borracha — limite atingido (${estado})`;
    }
    if (d(I.chefe) < 2.35) {
      if (E) {
        if (r > 0) {
          G.bubble(`Podes usar a prensa de pneus ou a linha de tiras. Ainda tens ${r} ${r === 1 ? 'turno disponível' : 'turnos disponíveis'} nestas ${JANELA_HORAS}h de jogo.`, this.chefe);
          G.hud.toast(`Hutchinson: ${r} de ${MAX_TURNOS} turnos livres (renova a cada ${JANELA_HORAS}h no jogo).`);
        } else {
          G.bubble(`Já fizeste os ${MAX_TURNOS} turnos permitidos! Descansa e volta daqui a ${fmtHorasJogo(esp)} de tempo de jogo.`, this.chefe);
          G.hud.toast(`Limite de turno atingido (${MAX_TURNOS}/${MAX_TURNOS}). Volta em ${fmtHorasJogo(esp)} no jogo.`, 'bad');
        }
      }
      return 'E: Falar com o Eng.º Rui (Chefe de Turno)';
    }
    return '';
  }

  desenhaAneis(ring) {
    const G = this.G, I = this.info;
    if (!I || G.dentro || this.ativo) return;
    const f = G.focus(), dH = Math.hypot(f.x - I.entrada[0], f.z - I.entrada[1]);
    if (dH > 65) return;
    const livre = this.restantes() > 0;
    if (I.emFabrica(f.x, f.z) || dH < 32) {
      ring(I.pneus[0], I.pneus[1], .72, 1.35, livre ? '#3b82f6' : '#78828d');
      ring(I.tiras[0], I.tiras[1], .72, 1.35, livre ? '#22c55e' : '#78828d');
    }
    if (!I.emFabrica(f.x, f.z) && dH < 48) {
      ring(I.entrada[0], I.entrada[1], .85, 1.2, '#3568ae');
    }
  }

  tentaAbrir(tipo) {
    const G = this.G;
    if (G.stars > 0) {
      G.hud.toast('Com a Guarda à tua procura não podes entrar de turno!', 'bad');
      G.bubble('Resolve os problemas com a Guarda antes de mexeres nas máquinas.', this.chefe);
      return;
    }
    if (G.mission || G.jobOn) {
      G.hud.toast('Termina primeiro a atividade que tens em curso.', 'bad');
      return;
    }
    if (this.restantes() <= 0) {
      const esp = fmtHorasJogo(this.esperaHoras());
      G.snd.sfx('bad');
      G.hud.toast(`Limite de ${MAX_TURNOS} turnos por ${JANELA_HORAS}h no jogo atingido. Próxima vaga em ${esp}.`, 'bad');
      G.bubble(`Já chegaste ao limite de ${MAX_TURNOS} turnos. Volta daqui a ${esp} no jogo.`, this.chefe);
      return;
    }
    this.abre(tipo);
  }

  abre(tipo) {
    const G = this.G;
    G.tel?.fecha(true);
    G.sala?.fechaCarta?.();
    G.keys.clear();
    G.P.vx = G.P.vz = 0;
    document.exitPointerLock?.();

    if (tipo === 'pneus') this.iniciaPneus();
    else this.iniciaTiras();

    const r = this.restantes();
    this.el.badge.textContent = `Turnos disponíveis: ${r} / ${MAX_TURNOS} (limite por ${JANELA_HORAS}h no jogo)`;
    this.el.res.hidden = true;
    this.el.cancel.hidden = false;
    this.el.hint.hidden = false;
    this.el.modal.hidden = false;
    G.snd.sfx('blip');
    this.atualizaHud();
    this.desenha();
  }

  fecha(silencioso = false) {
    if (!this.ativo) return;
    this.ativo = null;
    this.el.modal.hidden = true;
    if (!silencioso && this.G.state === 'play' && !document.body.classList.contains('touch')) {
      try { document.getElementById('c').requestPointerLock?.()?.catch?.(() => { }); } catch { }
    }
  }

  tecla(k) {
    if (!this.ativo) return;
    if (k === 'Escape' || k === 'KeyQ') { this.fecha(); return; }
    if (k === 'Space' || k === 'KeyE' || k === 'Enter') {
      if (this.ativo.fim) this.fecha();
      else this.acao();
    }
  }

  acao() {
    if (!this.ativo) return;
    if (this.ativo.fim) { this.fecha(); return; }
    if (this.ativo.tipo === 'pneus') this.acaoPneus();
    else this.acaoTiras();
  }

  setMsg(t, cls = '') {
    this.el.msg.textContent = t;
    this.el.msg.className = 'fab-msg' + (cls ? ' ' + cls : '');
  }

  // ============================================================================
  // MINI-JOGO 1: PRENSA HIDRÁULICA DE MOLDAGEM DE PNEUS
  // ============================================================================
  iniciaPneus() {
    this.el.tit.textContent = 'Prensa Hidráulica de Pneus';
    this.el.sub.textContent = 'Molda e vulcaniza 3 pneus de borracha parando o indicador na zona verde.';
    this.el.s1l.textContent = 'Pneus';
    this.el.s2l.textContent = 'Qualidade';
    this.el.s3l.textContent = 'Etapa';
    this.ativo = {
      tipo: 'pneus',
      total: 3,
      pneu: 0,           // 0..2
      fase: 0,           // 0 = Pressão (fechar molde), 1 = Vulcanização (calor)
      pos: .12,          // 0..1 posição do ponteiro
      dir: 1,
      zMin: .36,
      zMax: .64,
      pausa: 0,          // pequena pausa visual após cada ação
      prensa: 0,         // 0 aberta -> 1 fechada
      calor: 0,          // 0..1 brilho térmico
      particulas: [],
      resultados: [],    // qualidade final (0..100) de cada pneu
      passoAtual: [],    // [scorePressao, scoreVulc] do pneu atual
      flash: 0,
      flashCor: '#4ade80',
      fim: false,
    };
    this.preparaZonaPneu();
    this.setMsg('Pneu 1: fecha a prensa na zona verde de pressão!');
  }

  preparaZonaPneu() {
    const a = this.ativo;
    const largura = a.fase === 0 ? (.28 - a.pneu * .03) : (.24 - a.pneu * .025);
    const centro = rnd(.32, .68);
    a.zMin = clamp(centro - largura / 2, .12, .88 - largura);
    a.zMax = a.zMin + largura;
    a.vel = (a.fase === 0 ? .88 : 1.08) + a.pneu * .18;
    a.pos = a.dir > 0 ? .06 : .94;
  }

  tickPneus(dt) {
    const a = this.ativo;
    // partículas de vapor e faíscas
    for (let i = a.particulas.length - 1; i >= 0; i--) {
      const q = a.particulas[i];
      q.x += q.vx * dt; q.y += q.vy * dt; q.vida -= dt; q.r += q.dr * dt;
      if (q.vida <= 0) a.particulas.splice(i, 1);
    }
    if (a.flash > 0) a.flash = Math.max(0, a.flash - dt * 2.8);
    const alvoPrensa = a.fase === 1 || a.pausa > 0 && a.fase === 0 ? 1 : 0;
    a.prensa += (alvoPrensa - a.prensa) * Math.min(1, dt * 11);
    const alvoCalor = a.fase === 1 ? 1 : 0;
    a.calor += (alvoCalor - a.calor) * Math.min(1, dt * 6);
    if (a.fim) return;
    if (a.pausa > 0) {
      a.pausa -= dt;
      if (a.pausa <= 0) {
        if (a.proximoPasso) { const fn = a.proximoPasso; a.proximoPasso = null; fn(); }
      }
      return;
    }
    a.pos += a.dir * a.vel * dt;
    if (a.pos >= 1) { a.pos = 1; a.dir = -1; }
    else if (a.pos <= 0) { a.pos = 0; a.dir = 1; }
  }

  emiteVapor(x, y, cor, n = 12) {
    const a = this.ativo;
    for (let i = 0; i < n; i++) {
      a.particulas.push({
        x: x + rnd(-55, 55), y: y + rnd(-10, 10),
        vx: rnd(-45, 45), vy: rnd(-75, -22),
        r: rnd(5, 11), dr: rnd(12, 24),
        vida: rnd(.45, .85), max: .85, cor
      });
    }
  }

  acaoPneus() {
    const a = this.ativo, G = this.G;
    if (a.pausa > 0 || a.fim) return;
    const c = (a.zMin + a.zMax) / 2, meia = (a.zMax - a.zMin) / 2, erro = Math.abs(a.pos - c);
    let score, txt, cls;
    if (erro <= meia * .42) {
      score = 100; txt = a.fase === 0 ? 'Pressão perfeita!' : 'Vulcanização impecável!'; cls = 'good';
      a.flashCor = '#facc15'; G.snd.sfx('coin');
      this.emiteVapor(210, 185, 'rgba(235,245,255,', 14);
    } else if (erro <= meia) {
      score = 78; txt = a.fase === 0 ? 'Boa pressão no molde.' : 'Pneu bem vulcanizado.'; cls = 'good';
      a.flashCor = '#4ade80'; G.snd.sfx('prensa');
      this.emiteVapor(210, 185, 'rgba(220,232,240,', 10);
    } else {
      score = 20; txt = a.fase === 0 ? 'Pressão desajustada — borracha deformada!' : 'Temperatura errada — pneu defeituoso!'; cls = 'bad';
      a.flashCor = '#f87171'; G.snd.sfx('bad');
      this.emiteVapor(210, 185, 'rgba(90,92,98,', 14);
    }
    a.flash = 1;
    a.passoAtual.push(score);
    this.setMsg(txt, cls);
    a.pausa = .55;

    if (a.fase === 0) {
      a.proximoPasso = () => {
        a.fase = 1;
        this.preparaZonaPneu();
        this.setMsg(`Pneu ${a.pneu + 1}: vulcaniza a borracha na temperatura certa!`);
        this.atualizaHud();
      };
    } else {
      const qual = Math.round((a.passoAtual[0] + a.passoAtual[1]) / 2);
      a.resultados.push(qual);
      a.passoAtual = [];
      a.proximoPasso = () => {
        a.pneu++;
        if (a.pneu >= a.total) {
          this.terminaPneus();
        } else {
          a.fase = 0;
          this.preparaZonaPneu();
          this.setMsg(`Pneu ${a.pneu + 1}: fecha a prensa na zona verde de pressão!`);
          this.atualizaHud();
        }
      };
    }
    this.atualizaHud();
  }

  terminaPneus() {
    const a = this.ativo;
    const aprovados = a.resultados.filter(v => v >= 55).length;
    const media = Math.round(a.resultados.reduce((s, v) => s + v, 0) / a.resultados.length);
    const ganhou = aprovados >= 2;
    const pay = ganhou ? Math.round(32 + (media / 100) * 24) : 0;
    this.finaliza(ganhou, pay, {
      titulo: ganhou ? 'Lote de Pneus Aprovado!' : 'Lote Rejeitado no Controlo',
      detalhe: ganhou
        ? `Produziste ${aprovados} de ${a.total} pneus aprovados com ${media}% de qualidade média.`
        : `Apenas ${aprovados} de ${a.total} pneus passaram (${media}% qualidade). Este ensaio não gastou turno — tenta outra vez!`
    });
  }

  // ============================================================================
  // MINI-JOGO 2: LINHA DE EXTRUSÃO E CORTE DE TIRAS DE BORRACHA
  // ============================================================================
  iniciaTiras() {
    this.el.tit.textContent = 'Linha de Tiras de Borracha';
    this.el.sub.textContent = 'Corta 6 tiras vedantes quando cada marca amarela passar sob o laser da guilhotina.';
    this.el.s1l.textContent = 'Aprovadas';
    this.el.s2l.textContent = 'Refugo';
    this.el.s3l.textContent = 'Precisão';
    // gerar sequência de 9 marcas com comprimentos realistas variados (juntas, vedantes, frisos)
    const marcas = [];
    let x = 225;
    for (let i = 0; i < 9; i++) {
      marcas.push({ x, estado: 'pendente', w: 0 });
      x -= rnd(118, 175);
    }
    this.ativo = {
      tipo: 'tiras',
      meta: 6,
      maxRefugo: 3,
      aprovadas: 0,
      refugo: 0,
      somaPrec: 0,
      laserX: 385,
      tolPerfeito: 12,
      tolBom: 28,
      vel: 118,          // px/s no tapete
      rolo: 0,           // animação do tapete
      lamina: 0,         // 0 cima -> 1 em baixo
      marcas,
      cortadas: [],      // tiras já cortadas a deslizar para a caixa final
      flash: 0,
      flashCor: '#4ade80',
      fim: false,
    };
    this.setMsg('Acompanha o tapete e corta cada tira sob o laser vermelho!');
  }

  tickTiras(dt) {
    const a = this.ativo, G = this.G;
    if (a.flash > 0) a.flash = Math.max(0, a.flash - dt * 3);
    if (a.lamina > 0) a.lamina = Math.max(0, a.lamina - dt * 6.5);
    for (let i = a.cortadas.length - 1; i >= 0; i--) {
      const c = a.cortadas[i];
      c.x += (a.vel + 90) * dt;
      c.y += c.vy * dt;
      c.vy += c.ok ? 0 : 280 * dt;
      if (c.x > 610 || c.y > 340) a.cortadas.splice(i, 1);
    }
    if (a.fim) return;

    const vel = a.vel + a.aprovadas * 9;
    a.rolo = (a.rolo + vel * dt) % 28;
    for (const m of a.marcas) {
      m.x += vel * dt;
      if (m.estado === 'pendente' && m.x > a.laserX + a.tolBom + 12) {
        m.estado = 'falhou';
        a.refugo++;
        a.flash = 1; a.flashCor = '#f87171';
        G.snd.sfx('bad');
        this.setMsg('Deixaste passar a marca — tira foi para refugo!', 'bad');
        a.cortadas.push({ x: a.laserX + 20, y: 175, len: 68, ok: false, vy: -30 });
        this.atualizaHud();
        this.verificaFimTiras();
      }
    }
    // garantir marcas suficientes caso faltem
    const pendentes = a.marcas.filter(m => m.estado === 'pendente');
    if (!a.fim && pendentes.length < 3) {
      const minX = a.marcas.reduce((mn, m) => Math.min(mn, m.x), 90);
      a.marcas.push({ x: Math.min(85, minX) - rnd(120, 170), estado: 'pendente' });
    }
  }

  acaoTiras() {
    const a = this.ativo, G = this.G;
    if (a.fim) return;
    a.lamina = 1;
    // marca pendente mais próxima do laser
    let alvo = null, bd = 1e9;
    for (const m of a.marcas) {
      if (m.estado !== 'pendente') continue;
      const d = Math.abs(m.x - a.laserX);
      if (d < bd) { bd = d; alvo = m; }
    }
    if (alvo && bd <= a.tolBom) {
      alvo.estado = 'cortada';
      const perf = bd <= a.tolPerfeito;
      a.aprovadas++;
      a.somaPrec += perf ? 100 : 76;
      a.flash = 1;
      a.flashCor = perf ? '#facc15' : '#4ade80';
      G.snd.sfx(perf ? 'coin' : 'corte');
      this.setMsg(perf ? `Corte perfeito! (${a.aprovadas}/${a.meta})` : `Tira aprovada! (${a.aprovadas}/${a.meta})`, 'good');
      a.cortadas.push({ x: a.laserX + 8, y: 174, len: clamp(Math.round(rnd(58, 92)), 58, 92), ok: true, vy: 0 });
    } else {
      if (alvo && bd < 75) alvo.estado = 'falhou';
      a.refugo++;
      a.flash = 1;
      a.flashCor = '#f87171';
      G.snd.sfx('bad');
      this.setMsg('Corte fora da medida! Peça desperdiçada.', 'bad');
      a.cortadas.push({ x: a.laserX + 8, y: 175, len: 46, ok: false, vy: -45 });
    }
    this.atualizaHud();
    this.verificaFimTiras();
  }

  verificaFimTiras() {
    const a = this.ativo;
    if (a.fim) return;
    if (a.aprovadas >= a.meta) {
      const prec = Math.max(40, Math.round(a.somaPrec / a.aprovadas - a.refugo * 8));
      const pay = Math.round(32 + (prec / 100) * 24);
      this.finaliza(true, pay, {
        titulo: 'Lote de Tiras Concluído!',
        detalhe: `Cortaste ${a.aprovadas} tiras de borracha aprovadas (${a.refugo} refugo · ${prec}% de precisão).`
      });
    } else if (a.refugo >= a.maxRefugo) {
      this.finaliza(false, 0, {
        titulo: 'Demasiado Refugo na Linha',
        detalhe: `Atingiste ${a.refugo} cortes fora da medida. Este ensaio não gastou turno — tenta novamente!`
      });
    }
  }

  // ---------- conclusão comum (pagamento + atualização de limite)
  finaliza(ganhou, pay, txt) {
    const a = this.ativo, G = this.G;
    a.fim = true;
    if (ganhou && pay > 0) {
      this.registaTurno();
      G.addMoney(pay);
      G.stats.jobs++;
      G.snd.sfx('ok');
      G.save();
    } else {
      G.snd.sfx('bad');
    }
    const r = this.restantes(), esp = this.esperaHoras();
    this.el.badge.textContent = r > 0
      ? `Turnos disponíveis: ${r} / ${MAX_TURNOS} (limite por ${JANELA_HORAS}h no jogo)`
      : `Turnos esgotados (${MAX_TURNOS}/${MAX_TURNOS}) · Próxima vaga em ${fmtHorasJogo(esp)}`;
    this.el.res.hidden = false;
    this.el.res.className = 'fab-res ' + (ganhou ? 'win' : 'fail');
    this.el.res.innerHTML = `
      <h3>${txt.titulo}</h3>
      <p>${txt.detalhe}</p>
      ${ganhou ? `<div class="fab-pay">+${pay} €</div>` : ''}
      <p style="font-size:15px;color:#9cb2c9">${r > 0 ? `Ainda tens ${r} de ${MAX_TURNOS} turnos livres.` : `Atingiste o limite de ${MAX_TURNOS} turnos por ${JANELA_HORAS}h no jogo. Volta em ${fmtHorasJogo(esp)}.`}</p>`;
    this.el.act.textContent = 'Continuar';
    this.el.cancel.hidden = true;
    this.el.hint.hidden = true;
    this.setMsg('');
    if (ganhou) {
      G.hud.toast(`Fábrica Hutchinson: +${pay} € (${r}/${MAX_TURNOS} turnos restantes)`, 'good');
      G.bubble(r > 0 ? `Bom lote! +${pay} € na conta.` : `Excelente turno! Já fizeste os ${MAX_TURNOS} turnos permitidos por agora.`, this.chefe);
    }
  }

  atualizaHud() {
    const a = this.ativo;
    if (!a || a.fim) return;
    if (a.tipo === 'pneus') {
      const done = a.resultados.length;
      const med = done ? Math.round(a.resultados.reduce((s, v) => s + v, 0) / done) : 100;
      this.el.s1v.textContent = `${Math.min(a.total, a.pneu + 1)} / ${a.total}`;
      this.el.s2v.textContent = done ? `${med}%` : '—';
      this.el.s3v.textContent = a.fase === 0 ? 'Pressão' : 'Vulcanização';
      this.el.act.textContent = a.fase === 0 ? 'Fechar Prensa (Espaço)' : 'Vulcanizar Borracha (Espaço)';
    } else {
      const prec = a.aprovadas ? Math.round(a.somaPrec / a.aprovadas) : 100;
      this.el.s1v.textContent = `${a.aprovadas} / ${a.meta}`;
      this.el.s2v.textContent = `${a.refugo} / ${a.maxRefugo}`;
      this.el.s3v.textContent = a.aprovadas ? `${prec}%` : '—';
      this.el.act.textContent = 'Cortar Tira (Espaço)';
    }
  }

  // ---------- desenho em Canvas 2D
  desenha() {
    const a = this.ativo, c = this.ctx, W = 560, H = 310;
    c.clearRect(0, 0, W, H);
    // fundo industrial com grelha subtil
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#121821'); bg.addColorStop(1, '#0c1016');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 1;
    for (let x = 28; x < W; x += 28) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 28; y < H; y += 28) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

    if (a.tipo === 'pneus') this.desenhaPneus(c, W, H);
    else this.desenhaTiras(c, W, H);

    if (a.flash > 0) {
      c.save();
      c.strokeStyle = a.flashCor;
      c.globalAlpha = a.flash * .65;
      c.lineWidth = 8;
      c.strokeRect(4, 4, W - 8, H - 8);
      c.restore();
    }
  }

  desenhaPneus(c, W, H) {
    const a = this.ativo;
    // indicadores dos 3 pneus no topo esquerdo
    for (let i = 0; i < a.total; i++) {
      const cx = 56 + i * 62, cy = 36, r = a.resultados[i];
      c.save();
      c.beginPath(); c.arc(cx, cy, 17, 0, Math.PI * 2);
      c.fillStyle = r === undefined ? (i === a.pneu ? '#243448' : '#181e27') : r >= 55 ? '#1e462c' : '#4a1d1d';
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = r === undefined ? (i === a.pneu ? '#d9a441' : '#3a424d') : r >= 85 ? '#facc15' : r >= 55 ? '#4ade80' : '#f87171';
      c.stroke();
      c.beginPath(); c.arc(cx, cy, 7, 0, Math.PI * 2);
      c.fillStyle = '#0d1116'; c.fill();
      c.fillStyle = '#ece7da'; c.font = '700 12px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(r === undefined ? `${i + 1}` : `${r}%`, cx, cy + 28);
      c.restore();
    }

    // prensa hidráulica industrial (lado esquerdo/centro)
    const mx = 205;
    // base da prensa
    c.fillStyle = '#3c4652'; c.fillRect(mx - 125, 244, 250, 40);
    c.fillStyle = '#d9a441'; c.fillRect(mx - 125, 240, 250, 7);
    // listas de segurança na base
    c.fillStyle = '#181c22';
    for (let x = mx - 118; x < mx + 115; x += 22) c.fillRect(x, 240, 10, 7);
    // colunas metálicas laterais
    c.fillStyle = '#7e8994';
    c.fillRect(mx - 108, 92, 16, 152);
    c.fillRect(mx + 92, 92, 16, 152);
    // cabeçote superior azul Hutchinson
    c.fillStyle = '#265392'; c.fillRect(mx - 122, 72, 244, 34);
    c.fillStyle = '#ece7da'; c.font = '700 14px "Barlow Condensed",sans-serif'; c.textAlign = 'center';
    c.fillText('HUTCHINSON · PRENSA DE PNEUS', mx, 94);

    // molde inferior e pneu em borracha
    c.fillStyle = '#4c5560'; c.fillRect(mx - 82, 214, 164, 26);
    // brilho térmico de vulcanização
    if (a.calor > .05) {
      const g = c.createRadialGradient(mx, 198, 12, mx, 198, 96);
      g.addColorStop(0, `rgba(255,118,32,${.42 * a.calor})`);
      g.addColorStop(1, 'rgba(255,80,10,0)');
      c.fillStyle = g; c.fillRect(mx - 100, 115, 200, 120);
    }
    // borracha do pneu (comprime ligeiramente com a prensa e ganha rasto na fase 1)
    const squash = a.prensa * 8;
    const ty = 178 + squash * .5, th = 36 - squash * .4;
    c.fillStyle = '#191b1f';
    c.beginPath(); c.roundRect(mx - 68, ty, 136, th, 12); c.fill();
    c.strokeStyle = a.calor > .4 ? '#ff8b3d' : '#3d444d'; c.lineWidth = 2; c.stroke();
    // ranhuras do piso do pneu
    c.fillStyle = '#2d3138';
    for (let x = mx - 54; x <= mx + 46; x += 16) c.fillRect(x, ty + 6, 8, th - 12);

    // pistão hidráulico + prato superior móvel
    const py = 106 + a.prensa * 42;
    c.fillStyle = '#9aa5b0'; c.fillRect(mx - 22, 106, 44, py - 106 + 18);
    c.fillStyle = '#53606e'; c.fillRect(mx - 86, py + 12, 172, 22);
    c.fillStyle = a.fase === 1 ? '#d95b26' : '#d9a441';
    c.fillRect(mx - 76, py + 30, 152, 7);

    // partículas de vapor
    for (const q of a.particulas) {
      c.fillStyle = q.cor + clamp(q.vida / q.max * .65, 0, .7) + ')';
      c.beginPath(); c.arc(q.x, q.y, q.r, 0, Math.PI * 2); c.fill();
    }

    // manómetro / barra vertical do lado direito
    const gx = 415, gy = 38, gw = 54, gh = 224;
    c.fillStyle = '#0a0e13'; c.strokeStyle = '#3c4856'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(gx, gy, gw, gh, 6); c.fill(); c.stroke();

    // zona verde (ótima) + núcleo dourado (perfeito)
    const y0 = gy + (1 - a.zMax) * gh, zh = (a.zMax - a.zMin) * gh;
    c.fillStyle = 'rgba(34, 197, 94, 0.34)'; c.fillRect(gx + 3, y0, gw - 6, zh);
    c.fillStyle = 'rgba(250, 204, 21, 0.48)'; c.fillRect(gx + 3, y0 + zh * .29, gw - 6, zh * .42);
    c.strokeStyle = '#4ade80'; c.lineWidth = 2; c.strokeRect(gx + 3, y0, gw - 6, zh);

    // escala lateral
    c.fillStyle = '#9aa5b4'; c.font = '700 13px "Barlow Condensed",sans-serif'; c.textAlign = 'left';
    c.fillText(a.fase === 0 ? '200 bar' : '190 °C', gx + gw + 12, gy + 12);
    c.fillText(a.fase === 0 ? '100 bar' : '145 °C', gx + gw + 12, gy + gh / 2 + 4);
    c.fillText(a.fase === 0 ? '0 bar' : '90 °C', gx + gw + 12, gy + gh - 4);
    c.textAlign = 'center'; c.fillStyle = a.fase === 0 ? '#7dd3fc' : '#fb923c'; c.font = '700 16px "Barlow Condensed",sans-serif';
    c.fillText(a.fase === 0 ? 'PRESSÃO' : 'CALOR', gx + gw / 2, gy - 12);

    // ponteiro móvel
    const ny = gy + (1 - a.pos) * gh;
    c.fillStyle = '#ffffff';
    c.fillRect(gx - 6, ny - 3, gw + 11, 6);
    c.fillStyle = '#d9a441';
    c.beginPath(); c.moveTo(gx - 15, ny); c.lineTo(gx - 4, ny - 6.5); c.lineTo(gx - 4, ny + 6.5); c.closePath(); c.fill();
  }

  desenhaTiras(c, W, H) {
    const a = this.ativo;
    const beltY = 178, beltH = 44;

    // título técnico superior
    c.fillStyle = '#9cb2c9'; c.font = '700 14px "Barlow Condensed",sans-serif'; c.textAlign = 'left';
    c.fillText('EXTRUSORA', 22, 68);
    c.textAlign = 'center'; c.fillStyle = '#facc15';
    c.fillText('ZONA DE CORTE LASER', a.laserX, 54);
    c.textAlign = 'right'; c.fillStyle = '#4ade80';
    c.fillText('APROVADAS →', W - 18, 134);
    c.fillStyle = '#f87171';
    c.fillText('REFUGO ↓', W - 18, 286);

    // corpo do tapete rolante
    c.fillStyle = '#2d353e'; c.fillRect(72, beltY + 12, W - 92, beltH);
    c.fillStyle = '#1b2026'; c.fillRect(76, beltY + 16, W - 100, beltH - 12);
    // ripas móveis do tapete
    c.fillStyle = '#333c47';
    for (let x = 78 + (a.rolo % 28); x < W - 28; x += 28) c.fillRect(x, beltY + 18, 5, beltH - 16);
    // rolos nas pontas e pernas
    for (const rx of [96, 220, 344, 468, 520]) {
      c.fillStyle = '#5a6672'; c.beginPath(); c.arc(rx, beltY + beltH + 6, 9, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1e242b'; c.beginPath(); c.arc(rx, beltY + beltH + 6, 3.5, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#46515d';
    c.fillRect(104, beltY + beltH + 14, 12, 58);
    c.fillRect(462, beltY + beltH + 14, 12, 58);

    // zona de tolerância (verde + dourado) por trás do tapete
    c.fillStyle = 'rgba(34,197,94,0.16)';
    c.fillRect(a.laserX - a.tolBom, 66, a.tolBom * 2, beltY + beltH - 46);
    c.fillStyle = 'rgba(250,204,21,0.22)';
    c.fillRect(a.laserX - a.tolPerfeito, 66, a.tolPerfeito * 2, beltY + beltH - 46);

    // tira contínua de borracha a sair da extrusora até à lâmina
    c.fillStyle = '#14161a';
    c.fillRect(88, beltY - 6, a.laserX - 88, 22);
    c.strokeStyle = '#3b424c'; c.lineWidth = 1.5; c.strokeRect(88, beltY - 6, a.laserX - 88, 22);
    // frisos longitudinais do perfil de borracha
    c.fillStyle = '#2a2f36';
    c.fillRect(88, beltY - 1, a.laserX - 88, 3);
    c.fillRect(88, beltY + 7, a.laserX - 88, 3);

    // marcas amarelas de corte na tira de borracha
    for (const m of a.marcas) {
      if (m.x < 88 || m.x > a.laserX + 44) continue;
      const cor = m.estado === 'cortada' ? '#4ade80' : m.estado === 'falhou' ? '#f87171' : '#facc15';
      c.fillStyle = cor;
      c.fillRect(m.x - 3, beltY - 10, 6, 30);
      if (m.estado === 'pendente') {
        c.beginPath(); c.moveTo(m.x, beltY - 18); c.lineTo(m.x - 6, beltY - 27); c.lineTo(m.x + 6, beltY - 27); c.closePath(); c.fill();
      }
    }

    // tiras já cortadas a deslizar para a caixa de aprovadas ou a cair para refugo
    for (const t of a.cortadas) {
      c.fillStyle = t.ok ? '#191d22' : '#3a1d1f';
      c.fillRect(t.x, t.y, t.len, 20);
      c.strokeStyle = t.ok ? '#4ade80' : '#f87171';
      c.lineWidth = 2; c.strokeRect(t.x, t.y, t.len, 20);
    }

    // bocal da extrusora (lado esquerdo)
    c.fillStyle = '#265392'; c.fillRect(10, 128, 76, 114);
    c.fillStyle = '#4b5563'; c.fillRect(72, 166, 22, 34);
    c.fillStyle = '#9ca3af';
    c.beginPath(); c.moveTo(16, 78); c.lineTo(78, 78); c.lineTo(62, 128); c.lineTo(32, 128); c.closePath(); c.fill();

    // pórtico da guilhotina pneumática e feixe laser
    c.fillStyle = '#d9a441';
    c.fillRect(a.laserX - 24, 62, 48, 28);
    c.fillStyle = '#1b2026'; c.fillRect(a.laserX - 18, 68, 36, 16);
    // linha laser vertical
    c.strokeStyle = '#ef4444'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(a.laserX, 90); c.lineTo(a.laserX, beltY + 18); c.stroke();
    // lâmina de corte móvel
    const ly = 90 + a.lamina * (beltY - 72);
    c.fillStyle = '#cbd5e1'; c.fillRect(a.laserX - 4, ly, 8, 34);
    c.fillStyle = '#dc2626'; c.fillRect(a.laserX - 10, ly - 10, 20, 12);

    // caixas de recolha (aprovadas à direita, refugo em baixo)
    c.fillStyle = '#183625'; c.strokeStyle = '#4ade80'; c.lineWidth = 2;
    c.fillRect(W - 58, beltY - 12, 52, 62); c.strokeRect(W - 58, beltY - 12, 52, 62);
    c.fillStyle = '#4ade80'; c.font = '700 22px "Barlow Condensed",sans-serif'; c.textAlign = 'center';
    c.fillText(String(a.aprovadas), W - 32, beltY + 26);
  }
}
