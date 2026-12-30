// Painel interativo de personalização em direto: Boutique Pérola (roupa e óculos de sol) e CÜT Barbearia (cabelo, barba e cores).
import { THREE, damp, wrap, pick } from './util.js';
import {
  CORES_ROUPA, CORES_BAIXO, TOPS, BOTTOMS, OCULOS, CORES_OCULOS,
  ESTILOS_CABELO, ESTILOS_BARBA, CORES_PELO, PRECO_COR_CABELO, PRECO_COR_BARBA,
  chaveTop, chaveBot, chaveOc, chaveAc, chaveTenis, ACESS, coresAc, CORES_TENIS, PRECO_TENIS, serveA
} from './visual.js';

const hex = n => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// amostra de cor: lisa ou com o padrão desenhado (1 a 4 camuflados, 5 xadrez, 6 riscas, 7 tigre)
const amostra = c => `style="--c1:${hex(c.h)}${c.pad ? ';--c2:' + hex(c.c2) : ''}"`, classePad = c => c.pad ? ` pad p${c.pad < 5 ? 1 : c.pad}` : '';

const ABAS_BOUTIQUE = [
  { id: 'cima', n: 'Cima' },
  { id: 'baixo', n: 'Baixo' },
  { id: 'tenis', n: 'Ténis' },
  { id: 'ca', n: 'Cabeça' },
  { id: 'fa', n: 'Cara' },
  { id: 'oculos', n: 'Óculos' },
  { id: 'co', n: 'Coletes' },
  { id: 'lu', n: 'Luvas' },
  { id: 'fi', n: 'Fios' },
];
const ABAS_BARBEARIA = [
  { id: 'cabelo', n: 'Cabelo' },
  { id: 'barba', n: 'Barba' },
];

export class Estilo {
  constructor(G) {
    this.G = G;
    this.el = document.getElementById('estilo');
    this.aberto = false;
    this.cfg = null;
    this.modo = 'boutique';
    this.aba = 'cima';
    this.rascunho = null;
    this.antes = null;
    this.ang = 0;
    this.angAlvo = 0;
    this.girando = 0;
    this.arrasto = null;
    this.camPos = new THREE.Vector3();
    this.camAlvo = new THREE.Vector3();
    this.camInit = false;
    this._ligaEventos();
  }

  _ligaEventos() {
    const c = document.getElementById('c');
    if (c) {
      c.addEventListener('pointerdown', e => {
        if (!this.aberto || e.button === 2) return;
        this.arrasto = { id: e.pointerId, x: e.clientX };
        try { c.setPointerCapture(e.pointerId); } catch { }
      });
      c.addEventListener('pointermove', e => {
        if (!this.aberto || !this.arrasto || e.pointerId !== this.arrasto.id) return;
        const dx = e.clientX - this.arrasto.x;
        this.arrasto.x = e.clientX;
        this.angAlvo = wrap(this.angAlvo + dx * .011);
      });
      const solta = e => {
        if (this.arrasto && e.pointerId === this.arrasto.id) this.arrasto = null;
      };
      c.addEventListener('pointerup', solta);
      c.addEventListener('pointercancel', solta);
    }

    if (!this.el) return;
    this.el.addEventListener('click', e => {
      if (!this.aberto) return;
      const b = e.target.closest('button');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'fechar') { this.fecha(true); return; }
      if (act === 'aba') { this.mudaAba(b.dataset.id); return; }
      if (act === 'top') { this.escolhe({ ts: b.dataset.id }); return; }
      if (act === 'tc') { this.escolhe({ tc: +b.dataset.i }); return; }
      if (act === 'bot') { this.escolhe({ bs: b.dataset.id }); return; }
      if (act === 'bc') { this.escolhe({ bc: +b.dataset.i }); return; }
      if (act === 'te') { this.escolhe({ te: +b.dataset.i }); return; }
      if (act === 'ac') { const q = b.dataset.q, it = ACESS[q].itens.find(x => x.id === b.dataset.id); this.escolhe({ [q]: b.dataset.id, [q + 'c']: it ? Math.min(this.rascunho[q + 'c'] | 0, coresAc(it).length - 1) : 0 }); return; }
      if (act === 'acc') { this.escolhe({ [b.dataset.q + 'c']: +b.dataset.i }); return; }
      if (act === 'oc') { this.escolhe({ oc: b.dataset.id }); return; }
      if (act === 'occ') { this.escolhe({ occ: +b.dataset.i }); return; }
      if (act === 'hs') { this.escolhe({ hs: b.dataset.id }); return; }
      if (act === 'hc') { this.escolhe({ hc: +b.dataset.i }); return; }
      if (act === 'rs') { this.escolhe({ rs: b.dataset.id }); return; }
      if (act === 'rc') { this.escolhe({ rc: +b.dataset.i }); return; }
      if (act === 'igual') { this.escolhe({ rc: this.rascunho.hc }); return; }
      if (act === 'frente') { this.angAlvo = 0; this.G.snd.sfx('telTap'); return; }
      if (act === 'confirmar') { this.confirmar(); return; }
    });

    this.el.addEventListener('pointerdown', e => {
      const b = e.target.closest('button[data-rot]');
      if (!b || !this.aberto) return;
      e.preventDefault();
      this.girando = +b.dataset.rot;
    });
    const paraGiro = () => { this.girando = 0; };
    addEventListener('pointerup', paraGiro);
    addEventListener('pointercancel', paraGiro);
  }

  abre(cfg) {
    if (!this.el) return;
    const G = this.G, P = G.P;
    G.tel?.fecha(true);
    G.sala?.fechaCarta?.();
    if (this.aberto) this.fecha(true);

    this.cfg = cfg;
    this.modo = cfg.modo;
    this.origem = cfg.origem || null;
    this.aba = cfg.aba || (this.modo === 'barbearia' ? 'cabelo' : 'cima');
    this.rascunho = { ...G.visual };
    this.antes = {
      x: P.x, y: P.y, z: P.z, h: P.h, pose: P.pose,
      outfit: G.outfit,
      visual: { ...G.visual },
    };

    // Coloca o personagem no provador / cadeira do barbeiro
    const pos = cfg.pos;
    P.x = pos.x; P.y = pos.y; P.z = pos.z; P.h = pos.h;
    P.vx = P.vz = P.vy = P.anim = 0;
    P.baixo = P.baixa = P.deitado = P.deita = P.rola = 0;
    P.setPose(pos.pose || null);
    this.baseH = pos.h;
    this.ang = 0;
    this.angAlvo = 0;
    this.girando = 0;
    this.arrasto = null;
    this.camInit = false;

    this.aberto = true;
    document.exitPointerLock?.();
    G.keys.clear();
    document.body.classList.add('estilo-on');
    this.el.className = this.modo;
    this.el.hidden = false;

    // Pré-visualiza imediatamente (na boutique, tira qualquer fato especial para se ver a roupa)
    G.aplicaAspeto(this.rascunho, this.modo === 'barbearia' && G.outfit > 0);
    this.desenha();
    G.snd.sfx('telAbre');
  }

  fecha(cancelar = true) {
    if (!this.aberto) return;
    const G = this.G, P = G.P, cfg = this.cfg, antes = this.antes;

    if (cancelar && antes) {
      G.outfit = antes.outfit;
      G.aplicaAspeto(antes.visual, antes.outfit > 0);
    }

    if (cfg?.saida) {
      P.x = cfg.saida.x; P.y = cfg.saida.y; P.z = cfg.saida.z; P.h = cfg.saida.h;
      P.setPose(null);
    } else if (antes) {
      P.y = G.w.H(P.x, P.z, P.y);
      P.setPose(null);
    }
    P.vx = P.vz = P.anim = 0;
    G.camYaw = P.h;
    G.camPitch = .16;
    G.cam.fov = 62;
    G.cam.updateProjectionMatrix();

    this.aberto = false;
    this.cfg = null;
    this.origem = null;
    this.rascunho = null;
    this.antes = null;
    this.girando = 0;
    this.arrasto = null;
    document.body.classList.remove('estilo-on');
    if (this.el) this.el.hidden = true;
    G.keys.clear();
    if (cancelar) G.snd.sfx('telFecha');
  }

  mudaAba(id) {
    if (this.aba === id) return;
    this.aba = id;
    this.G.snd.sfx('telTap');
    this.desenha();
  }

  escolhe(patch) {
    if (!this.aberto || !this.rascunho) return;
    Object.assign(this.rascunho, patch);
    const G = this.G;
    G.aplicaAspeto(this.rascunho, this.modo === 'barbearia' && G.outfit > 0);
    G.snd.sfx('telTap');
    this.desenha();
  }

  conta() {
    const G = this.G, v = this.rascunho, cur = G.visual;
    const itens = [];
    let total = 0, mudou = false;

    if (this.modo === 'boutique') {
      const tiraFato = G.outfit > 0;
      const top = TOPS.find(x => x.id === v.ts) || TOPS[0];
      const bot = BOTTOMS.find(x => x.id === v.bs) || BOTTOMS[0];
      const oc = OCULOS.find(x => x.id === v.oc) || OCULOS[0];
      const kTop = chaveTop(v.ts, v.tc), kBot = chaveBot(v.bs, v.bc), kOc = chaveOc(v.oc, v.occ);
      const temTop = G.roupas.has(kTop), temBot = G.roupas.has(kBot), temOc = !kOc || G.roupas.has(kOc);

      if (tiraFato || v.ts !== cur.ts || v.tc !== cur.tc) {
        mudou = true;
        const p = temTop ? 0 : top.p;
        itens.push({ rot: `${top.n} (${CORES_ROUPA[v.tc].n})`, p, chave: temTop ? '' : kTop });
        total += p;
      }
      if (tiraFato || v.bs !== cur.bs || v.bc !== cur.bc) {
        mudou = true;
        const p = temBot ? 0 : bot.p;
        itens.push({ rot: `${bot.n} (${CORES_BAIXO[v.bc].n})`, p, chave: temBot ? '' : kBot });
        total += p;
      }
      if (v.oc !== cur.oc || (v.oc !== 'nenhum' && v.occ !== cur.occ)) {
        mudou = true;
        const p = temOc ? 0 : oc.p;
        const nome = v.oc === 'nenhum' ? 'Sem Óculos' : `Óculos ${oc.n} (${CORES_OCULOS[v.occ].n})`;
        itens.push({ rot: nome, p, chave: temOc ? '' : kOc });
        total += p;
      }
      if (v.te !== cur.te) {
        mudou = true;
        const k = chaveTenis(v.te), tem = !k || G.roupas.has(k), p = tem ? 0 : PRECO_TENIS;
        itens.push({ rot: v.te ? `Calçado: ${CORES_TENIS[v.te].n}` : 'Calçado de origem', p, chave: tem ? '' : k });
        total += p;
      }
      for (const q in ACESS) {
        if (v[q] === cur[q] && (!v[q] || v[q + 'c'] === cur[q + 'c'])) continue;
        mudou = true;
        const it = ACESS[q].itens.find(x => x.id === v[q]), k = chaveAc(q, v[q], v[q + 'c']), tem = !it || G.roupas.has(k), p = tem ? 0 : it.p;
        itens.push({ rot: it ? `${it.n} (${coresAc(it)[v[q + 'c']].n})` : ACESS[q].tira, p, chave: tem ? '' : k });
        total += p;
      }
    } else {
      const hs = ESTILOS_CABELO.find(x => x.id === v.hs) || ESTILOS_CABELO[0];
      const rs = ESTILOS_BARBA.find(x => x.id === v.rs) || ESTILOS_BARBA[0];
      if (v.hs !== cur.hs) {
        mudou = true;
        itens.push({ rot: `Corte: ${hs.n}`, p: hs.p });
        total += hs.p;
      }
      if (v.hc !== cur.hc) {
        mudou = true;
        itens.push({ rot: `Cor do cabelo: ${CORES_PELO[v.hc].n}`, p: PRECO_COR_CABELO });
        total += PRECO_COR_CABELO;
      }
      if (v.rs !== cur.rs) {
        mudou = true;
        itens.push({ rot: `Barba: ${rs.n}`, p: rs.p });
        total += rs.p;
      }
      if (v.rc !== cur.rc && v.rs !== 'nenhuma') {
        mudou = true;
        itens.push({ rot: `Cor da barba: ${CORES_PELO[v.rc].n}`, p: PRECO_COR_BARBA });
        total += PRECO_COR_BARBA;
      }
    }

    return { itens, total, mudou };
  }

  confirmar() {
    if (!this.aberto) return;
    const G = this.G, { itens, total, mudou } = this.conta();
    if (!mudou) { this.fecha(false); return; }
    if (total > 0 && !G.paga(total)) return;

    if (this.modo === 'boutique') {
      for (const it of itens) if (it.chave) G.roupas.add(it.chave);
      G.outfit = 0;
    }
    G.visual = { ...this.rascunho };
    G.aplicaAspeto(G.visual, this.modo === 'barbearia' && G.outfit > 0);
    G.save();

    if (this.modo === 'barbearia') {
      G.snd.sfx('corte');
      setTimeout(() => G.snd.sfx('ok'), 160);
      G.hud.toast(total > 0 ? `Novo visual na CÜT (${total} €).` : 'Visual atualizado.', 'good');
    } else {
      G.snd.sfx('ok');
      G.hud.toast(total > 0 ? `Compra feita na Boutique Pérola (${total} €).` : 'Roupa vestida.', 'good');
    }

    const dona = this.cfg?.dona, falas = this.cfg?.falas;
    if (dona && falas?.length) G.bubble(pick(falas), dona);
    this.fecha(false);
  }

  tecla(k) {
    if (!this.aberto) return;
    if (k === 'Escape' || k === 'KeyQ') { this.fecha(true); return; }
    if (k === 'Enter') { this.confirmar(); return; }
    const abas = this.modo === 'barbearia' ? ABAS_BARBEARIA : ABAS_BOUTIQUE;
    if (/^Digit[1-9]$/.test(k)) {
      const idx = +k[5] - 1;
      if (abas[idx]) this.mudaAba(abas[idx].id);
    }
  }

  passo(dt) {
    if (!this.aberto) return;
    const G = this.G, P = G.P;
    const esq = G.keys.has('KeyA') || G.keys.has('ArrowLeft') || this.girando < 0;
    const dir = G.keys.has('KeyD') || G.keys.has('ArrowRight') || this.girando > 0;
    const vel = (dir ? 1 : 0) - (esq ? 1 : 0);
    if (vel) this.angAlvo = wrap(this.angAlvo + vel * 2.2 * dt);
    this.ang = wrap(this.ang + wrap(this.angAlvo - this.ang) * (1 - Math.exp(-12 * dt)));
    P.h = wrap(this.baseH + this.ang);
    P.vx = P.vz = P.anim = 0;
  }

  camera(dt) {
    if (!this.aberto || !this.cfg) return;
    const G = this.G, P = G.P, c = G.cam, lidia = G.hero === 'lidia';
    const mob = innerWidth <= 780;
    let dist, camH, lookH, shift, fov;

    if (this.modo === 'barbearia') {
      // Sentado na cadeira do barbeiro (P.y = FL + 0.14): enquadramento focado na cabeça e barba (medidas Rocketbox)
      dist = mob ? 1.08 : 0.96;
      camH = lidia ? 1.24 : 1.32;
      lookH = (lidia ? 1.21 : 1.29) - (mob ? .14 : 0);
      shift = mob ? 0 : 0.21;
      fov = 42;
    } else if (this.aba === 'oculos' || this.aba === 'ca' || this.aba === 'fa') {
      // Zoom ao rosto na Boutique Pérola para ver os óculos de sol em detalhe (olhos Rocketbox: 1.686 H / 1.612 M)
      dist = mob ? 0.96 : 0.84;
      camH = lidia ? 1.61 : 1.68;
      lookH = (lidia ? 1.59 : 1.66) - (mob ? .12 : 0);
      shift = mob ? 0 : 0.19;
      fov = 42;
    } else if (this.aba === 'co' || this.aba === 'fi') {
      // Tronco: coletes e fios
      dist = mob ? 1.45 : 1.25;
      camH = lidia ? 1.36 : 1.42;
      lookH = (lidia ? 1.26 : 1.31) - (mob ? .17 : 0);
      shift = mob ? 0 : 0.27;
      fov = 44;
    } else if (this.aba === 'tenis') {
      dist = mob ? 1.45 : 1.3;
      camH = .62;
      lookH = .20 - (mob ? .32 : 0);
      shift = mob ? 0 : 0.27;
      fov = 44;
    } else {
      // Corpo inteiro na Boutique Pérola (parte de cima e parte de baixo)
      dist = mob ? 2.28 : 2.18;
      camH = lidia ? 1.02 : 1.06;
      lookH = (lidia ? 0.90 : 0.94) - (mob ? .24 : 0);
      shift = mob ? 0 : 0.45;
      fov = 50;
    }

    const fx = Math.sin(this.baseH), fz = Math.cos(this.baseH);
    const rx = fz, rz = -fx; // direita no ecrã para câmara a olhar de (pos + f*dist) para pos
    const px = P.x + fx * dist + rx * shift * .35;
    const py = P.y + camH;
    const pz = P.z + fz * dist + rz * shift * .35;
    const tx = P.x + rx * shift;
    const ty = P.y + lookH;
    const tz = P.z + rz * shift;

    if (!this.camInit) {
      this.camInit = true;
      this.camPos.set(px, py, pz);
      this.camAlvo.set(tx, ty, tz);
      c.fov = fov;
      c.updateProjectionMatrix();
    } else {
      const k = 9;
      this.camPos.set(damp(this.camPos.x, px, k, dt), damp(this.camPos.y, py, k, dt), damp(this.camPos.z, pz, k, dt));
      this.camAlvo.set(damp(this.camAlvo.x, tx, k, dt), damp(this.camAlvo.y, ty, k, dt), damp(this.camAlvo.z, tz, k, dt));
      if (Math.abs(c.fov - fov) > .08) {
        c.fov = damp(c.fov, fov, k, dt);
        c.updateProjectionMatrix();
      }
    }
    c.position.copy(this.camPos);
    c.lookAt(this.camAlvo);
  }

  desenha() {
    if (!this.el || !this.aberto) return;
    const G = this.G, v = this.rascunho, cfg = this.cfg;
    const abas = this.modo === 'barbearia' ? ABAS_BARBEARIA : ABAS_BOUTIQUE;
    const { itens, total, mudou } = this.conta();
    const semDinheiro = total > 0 && total > G.money;
    const prevScroll = this.el.querySelector('.est-body')?.scrollTop || 0;

    let corpo = '';
    if (this.modo === 'boutique' && this.aba === 'cima') {
      const topsVis = TOPS.filter(t => serveA(G.hero, t.id));
      corpo = `
        <div class="est-sec">
          <div class="est-sec-h"><span>Modelo</span><b>${esc((TOPS.find(x => x.id === v.ts) || TOPS[0]).n)}</b></div>
          <div class="est-grid">
            ${topsVis.map(t => {
              const tens = G.roupas.has(chaveTop(t.id, v.tc));
              const on = v.ts === t.id ? ' on' : '';
              return `<button type="button" class="est-card${on}" data-act="top" data-id="${t.id}">
                <div class="est-card-top"><strong>${esc(t.n)}</strong><span class="est-tag${tens ? ' tens' : ''}">${tens ? 'Tens' : t.p + ' €'}</span></div>
                <small>${esc(t.d)}</small>
              </button>`;
            }).join('')}
          </div>
        </div>
        <div class="est-sec">
          <div class="est-sec-h"><span>Cor</span><b>${esc(CORES_ROUPA[v.tc].n)}</b></div>
          <div class="est-cores">
            ${CORES_ROUPA.map((c, i) => {
              const tens = G.roupas.has(chaveTop(v.ts, i));
              return `<button type="button" class="est-cor${classePad(c)}${v.tc === i ? ' on' : ''}${tens ? ' owned' : ''}" data-act="tc" data-i="${i}" ${amostra(c)} title="${esc(c.n)}${tens ? ' (já tens)' : ''}" aria-label="${esc(c.n)}"></button>`;
            }).join('')}
          </div>
        </div>`;
    } else if (this.modo === 'boutique' && this.aba === 'baixo') {
      corpo = `
        <div class="est-sec">
          <div class="est-sec-h"><span>Modelo</span><b>${esc((BOTTOMS.find(x => x.id === v.bs) || BOTTOMS[0]).n)}</b></div>
          <div class="est-grid">
            ${BOTTOMS.filter(b => serveA(G.hero, b.id)).map(b => {
              const tens = G.roupas.has(chaveBot(b.id, v.bc));
              const on = v.bs === b.id ? ' on' : '';
              return `<button type="button" class="est-card${on}" data-act="bot" data-id="${b.id}">
                <div class="est-card-top"><strong>${esc(b.n)}</strong><span class="est-tag${tens ? ' tens' : ''}">${tens ? 'Tens' : b.p + ' €'}</span></div>
                <small>${esc(b.d)}</small>
              </button>`;
            }).join('')}
          </div>
        </div>
        <div class="est-sec">
          <div class="est-sec-h"><span>Cor</span><b>${esc(CORES_BAIXO[v.bc].n)}</b></div>
          <div class="est-cores">
            ${CORES_BAIXO.map((c, i) => {
              const tens = G.roupas.has(chaveBot(v.bs, i));
              return `<button type="button" class="est-cor${classePad(c)}${v.bc === i ? ' on' : ''}${tens ? ' owned' : ''}" data-act="bc" data-i="${i}" ${amostra(c)} title="${esc(c.n)}${tens ? ' (já tens)' : ''}" aria-label="${esc(c.n)}"></button>`;
            }).join('')}
          </div>
        </div>`;
    } else if (this.modo === 'boutique' && this.aba === 'oculos') {
      corpo = `
        <div class="est-sec">
          <div class="est-sec-h"><span>Estilo</span><b>${esc((OCULOS.find(x => x.id === v.oc) || OCULOS[0]).n)}</b></div>
          <div class="est-grid">
            ${OCULOS.map(o => {
              const k = chaveOc(o.id, v.occ);
              const tens = !k || G.roupas.has(k);
              const on = v.oc === o.id ? ' on' : '';
              const tag = o.id === 'nenhum' ? '<span class="est-tag gratis">Livre</span>' : `<span class="est-tag${tens ? ' tens' : ''}">${tens ? 'Tens' : o.p + ' €'}</span>`;
              return `<button type="button" class="est-card${on}" data-act="oc" data-id="${o.id}">
                <div class="est-card-top"><strong>${esc(o.n)}</strong>${tag}</div>
                <small>${esc(o.d)}</small>
              </button>`;
            }).join('')}
          </div>
        </div>
        ${v.oc !== 'nenhum' ? `
        <div class="est-sec">
          <div class="est-sec-h"><span>Armação e Lente</span><b>${esc(CORES_OCULOS[v.occ].n)}</b></div>
          <div class="est-cores oito">
            ${CORES_OCULOS.map((c, i) => {
              const tens = G.roupas.has(chaveOc(v.oc, i));
              return `<button type="button" class="est-cor dupla${v.occ === i ? ' on' : ''}${tens ? ' owned' : ''}" data-act="occ" data-i="${i}" style="--c1:${hex(c.a)};--c2:${hex(c.l)}" title="${esc(c.n)}${tens ? ' (já tens)' : ''}" aria-label="${esc(c.n)}"></button>`;
            }).join('')}
          </div>
        </div>` : `<div class="est-nota">Escolhe um modelo acima para experimentar os óculos de sol ao espelho.</div>`}`;
    } else if (this.modo === 'boutique' && this.aba === 'tenis') {
      corpo = `
        <div class="est-sec">
          <div class="est-sec-h"><span>Cor do calçado · ${PRECO_TENIS} €</span><b>${esc(CORES_TENIS[v.te].n)}</b></div>
          <div class="est-cores">
            ${CORES_TENIS.map((c, i) => {
              const tens = !i || G.roupas.has(chaveTenis(i));
              return `<button type="button" class="est-cor${i ? '' : ' nada'}${v.te === i ? ' on' : ''}${tens ? ' owned' : ''}" data-act="te" data-i="${i}" ${amostra(c)} title="${esc(c.n)}${tens ? ' (já tens)' : ''}" aria-label="${esc(c.n)}"></button>`;
            }).join('')}
          </div>
        </div>
        <div class="est-nota">O modelo vem com as calças: ténis, sapatos ou botas. Aqui escolhes a cor.</div>`;
    } else if (this.modo === 'boutique' && ACESS[this.aba]) {
      const q = this.aba, A = ACESS[q], it = A.itens.find(x => x.id === v[q]), cores = it ? coresAc(it) : null, cartao = (id, n, d, tag) => `<button type="button" class="est-card${v[q] === id ? ' on' : ''}" data-act="ac" data-q="${q}" data-id="${id}">
                <div class="est-card-top"><strong>${esc(n)}</strong>${tag}</div>
                <small>${esc(d)}</small>
              </button>`;
      corpo = `
        <div class="est-sec">
          <div class="est-sec-h"><span>Modelo</span><b>${esc(it ? it.n : A.tira)}</b></div>
          <div class="est-grid">
            ${cartao('', 'Nada', A.tira, '<span class="est-tag gratis">Livre</span>')}
            ${A.itens.map(x => { const tens = G.roupas.has(chaveAc(q, x.id, Math.min(v[q + 'c'] | 0, coresAc(x).length - 1))); return cartao(x.id, x.n, x.d, `<span class="est-tag${tens ? ' tens' : ''}">${tens ? 'Tens' : x.p + ' €'}</span>`); }).join('')}
          </div>
        </div>
        ${it ? `
        <div class="est-sec">
          <div class="est-sec-h"><span>Cor</span><b>${esc(cores[v[q + 'c']].n)}</b></div>
          <div class="est-cores">
            ${cores.map((c, i) => {
              const tens = G.roupas.has(chaveAc(q, it.id, i));
              return `<button type="button" class="est-cor${classePad(c)}${v[q + 'c'] === i ? ' on' : ''}${tens ? ' owned' : ''}" data-act="acc" data-q="${q}" data-i="${i}" ${amostra(c)} title="${esc(c.n)}${tens ? ' (já tens)' : ''}" aria-label="${esc(c.n)}"></button>`;
            }).join('')}
          </div>
        </div>` : ''}`;
    } else if (this.modo === 'barbearia' && this.aba === 'cabelo') {
      const corMudou = v.hc !== G.visual.hc;
      corpo = `
        <div class="est-sec">
          <div class="est-sec-h"><span>Estilo de Cabelo</span><b>${esc((ESTILOS_CABELO.find(x => x.id === v.hs) || ESTILOS_CABELO[0]).n)}</b></div>
          <div class="est-grid">
            ${ESTILOS_CABELO.map(h => {
              const atual = h.id === G.visual.hs;
              const on = v.hs === h.id ? ' on' : '';
              return `<button type="button" class="est-card${on}" data-act="hs" data-id="${h.id}">
                <div class="est-card-top"><strong>${esc(h.n)}</strong><span class="est-tag${atual ? ' tens' : ''}">${atual ? 'Atual' : h.p + ' €'}</span></div>
                <small>${esc(h.d)}</small>
              </button>`;
            }).join('')}
          </div>
        </div>
        <div class="est-sec">
          <div class="est-sec-h"><span>Cor do Cabelo ${corMudou ? '(+' + PRECO_COR_CABELO + ' €)' : ''}</span><b>${esc(CORES_PELO[v.hc].n)}</b></div>
          <div class="est-cores">
            ${CORES_PELO.map((c, i) => `<button type="button" class="est-cor${v.hc === i ? ' on' : ''}" data-act="hc" data-i="${i}" style="--c1:${hex(c.h)}" title="${esc(c.n)}" aria-label="${esc(c.n)}"></button>`).join('')}
          </div>
        </div>`;
    } else if (this.modo === 'barbearia' && this.aba === 'barba') {
      const corMudou = v.rc !== G.visual.rc && v.rs !== 'nenhuma';
      corpo = `
        <div class="est-sec">
          <div class="est-sec-h"><span>Estilo de Barba</span><b>${esc((ESTILOS_BARBA.find(x => x.id === v.rs) || ESTILOS_BARBA[0]).n)}</b></div>
          <div class="est-grid">
            ${ESTILOS_BARBA.map(r => {
              const atual = r.id === G.visual.rs;
              const on = v.rs === r.id ? ' on' : '';
              return `<button type="button" class="est-card${on}" data-act="rs" data-id="${r.id}">
                <div class="est-card-top"><strong>${esc(r.n)}</strong><span class="est-tag${atual ? ' tens' : ''}">${atual ? 'Atual' : r.p + ' €'}</span></div>
                <small>${esc(r.d)}</small>
              </button>`;
            }).join('')}
          </div>
        </div>
        ${v.rs !== 'nenhuma' ? `
        <div class="est-sec">
          <div class="est-sec-h">
            <span>Cor da Barba ${corMudou ? '(+' + PRECO_COR_BARBA + ' €)' : ''}</span>
            <button type="button" class="est-mini-btn" data-act="igual">Igual ao cabelo</button>
          </div>
          <div class="est-cores">
            ${CORES_PELO.map((c, i) => `<button type="button" class="est-cor${v.rc === i ? ' on' : ''}" data-act="rc" data-i="${i}" style="--c1:${hex(c.h)}" title="${esc(c.n)}" aria-label="${esc(c.n)}"></button>`).join('')}
          </div>
        </div>` : `<div class="est-nota">Escolhe um estilo de barba acima para escolher também a cor da barba.</div>`}`;
    }

    const resumoHtml = itens.length
      ? itens.map(it => `<div class="est-lin"><span>${esc(it.rot)}</span><b>${it.p ? it.p + ' €' : 'Grátis'}</b></div>`).join('')
      : `<div class="est-lin"><span>Sem alterações selecionadas</span><b>0 €</b></div>`;

    const txtOk = !mudou
      ? 'Manter atual'
      : semDinheiro
        ? `Faltam ${total - G.money} €`
        : total > 0
          ? `${this.modo === 'barbearia' ? 'Confirmar corte' : 'Comprar'} · ${total} €`
          : (this.modo === 'barbearia' ? 'Aplicar' : 'Vestir');

    this.el.innerHTML = `
      <div class="est-head">
        <h2>${esc(cfg.titulo)}</h2>
        <div class="est-sub">${esc(cfg.sub)}</div>
        <div class="est-saldo">Tens ${G.money} €</div>
        <button type="button" class="est-x" data-act="fechar" aria-label="Fechar">✕</button>
      </div>
      <div class="est-tabs" role="tablist">
        ${abas.map(a => `<button type="button" role="tab" aria-selected="${this.aba === a.id}" class="${this.aba === a.id ? 'on' : ''}" data-act="aba" data-id="${a.id}">${esc(a.n)}</button>`).join('')}
      </div>
      <div class="est-body">${corpo}</div>
      <div class="est-rot">
        <button type="button" data-rot="-1" aria-label="Rodar à esquerda">⟲</button>
        <button type="button" data-act="frente" title="Voltar à frente">Frente</button>
        <span>Arrasta ou usa A / D para rodar</span>
        <button type="button" data-rot="1" aria-label="Rodar à direita">⟳</button>
      </div>
      <div class="est-foot">
        <div class="est-resumo">${resumoHtml}</div>
        <div class="est-tot">
          <span>Total</span>
          <b class="${semDinheiro ? 'falta' : ''}">${total} €</b>
        </div>
        <div class="est-acoes">
          <button type="button" class="est-cancel" data-act="fechar">Cancelar</button>
          <button type="button" class="est-ok" data-act="confirmar"${semDinheiro ? ' disabled' : ''}>${esc(txtOk)}</button>
        </div>
      </div>`;

    const body = this.el.querySelector('.est-body');
    if (body) body.scrollTop = prevScroll;
  }
}
