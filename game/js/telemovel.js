// Telemóvel estilo GTA 6: mensagens na sala, conversas privadas entre 2 jogadores,
// partilha de localização GPS, contactos, rádio, perfil e definições.
import { $ } from './hud.js';
import { STATIONS } from './audio.js';
import { START } from './missions.js';
import { texto, naPagina } from './rede.js';
import { VERSAO, versao } from './versao.js';
import { clamp, dist } from './util.js';
import { TYPES } from './vehicles.js';
import { manda, naRua, arranjo } from './garagem.js';

const STORAGE = 'cmfixe-tel';
const MAX_MSGS = 120;
const EMOJIS = ['👋', '😂', '🔥', '😎', '🚗', '👍', '❤️', '💀'];
const RAPIDAS = ['Onde estás?', 'Vem ter comigo!', 'Vamos dar uma volta?', 'Já aí vou!'];
const FUNDOS = [
  ['vice', 'Vice Alentejo', 'linear-gradient(135deg,#1d1433,#ff5e7e,#f49746)'],
  ['castelo', 'Noite no Castelo', 'linear-gradient(135deg,#0c1526,#243857,#8f6b32)'],
  ['avenida', 'Avenida Ocre', 'linear-gradient(135deg,#15181e,#46321c,#d9a441)'],
  ['planicie', 'Planície Aurora', 'linear-gradient(135deg,#091b1a,#16453f,#2db894)'],
];
const DESTAQUES = [
  ['vice', 'Vice', 'linear-gradient(135deg,#ff577f,#f49746)'],
  ['ocre', 'Ocre', 'linear-gradient(135deg,#d9a441,#e07b39)'],
  ['azul', 'Raia', 'linear-gradient(135deg,#3b82f6,#22c1d6)'],
  ['verde', 'Planície', 'linear-gradient(135deg,#22c55e,#14b8a6)'],
];
const BIA_RESPOSTAS = [
  'Ai filho, cá vamos andando. Se precisares de alguma coisa já sabes onde moro!',
  'Olha que está um belo dia para passear pela Avenida.',
  'Passa no Ti Pereira antes que acabe o pão quente!',
  'A vila hoje está animada. Vê lá se não fazes asneiras à frente da Guarda.',
  'Quando entrares numa sala com amigos podes mandar-lhes mensagens por aqui mesmo.',
];

// Ícones SVG inline simples e nítidos
const IC = {
  tel: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.8"/><path d="M10.5 5.5h3M11 18.5h2"/></svg>',
  msg: '<svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.8 8.8 0 0 1-3.8-.9L3 21l1.9-5.3A8.5 8.5 0 1 1 21 11.5z"/></svg>',
  con: '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  gps: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 1 1 13 0c0 5.3-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  rad: '<svg viewBox="0 0 24 24"><path d="M4.9 19.1A9 9 0 0 1 4.9 4.9M7.8 16.2a5 5 0 0 1 0-8.4M19.1 4.9a9 9 0 0 1 0 14.2M16.2 7.8a5 5 0 0 1 0 8.4"/><circle cx="12" cy="12" r="2"/></svg>',
  per: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.4-4 4.4-6 8-6s6.6 2 8 6"/></svg>',
  def: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9c.2.7.8 1.1 1.5 1.1H21a2 2 0 1 1 0 4h-.1c-.7 0-1.3.4-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  car: '<svg viewBox="0 0 24 24"><path d="M4 16.500v-4l2-5.200A2 2 0 0 1 7.900 6h8.200a2 2 0 0 1 1.900 1.300l2 5.200v4zM4 12.500h16M5.500 16.500V19M18.500 16.500V19"/><path d="M7.500 14.500h.01M16.500 14.500h.01"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2M9 10h.01M15 10h.01"/></svg>',
  off: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  sil: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-9.3-5M6 8c0 7-3 9-3 9h14M13.7 21a2 2 0 0 1-3.4 0M2 2l20 20"/></svg>',
  sala: '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
};

const iniciais = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase() || '?';
const horaJogo = c => `${String(Math.floor(c)).padStart(2, '0')}:${String(Math.floor((c % 1) * 60)).padStart(2, '0')}`;
const num = v => typeof v === 'number' && isFinite(v);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

export class Telemovel {
  constructor(G) {
    this.G = G;
    this.aberto = false;
    this.ecra = 'home';     // 'home' | 'mensagens' | 'chat' | 'contactos' | 'gps' | 'radio' | 'perfil' | 'definicoes'
    this.chatId = null;     // 'sala' | 'npc:bia' | peerId
    this.extras = false;    // gaveta de emojis/respostas rápidas aberta
    this.radioPe = false;   // ouvir rádio a pé (auscultadores)
    this.seq = 0;
    this.vistas = new Set();        // deduplicação de IDs de mensagens recebidas
    this.taxa = new Map();          // proteção simples contra flood por peer
    this.escrevendo = new Map();    // chatId -> Map(peerId -> { nome, ate })
    this.ultimoEsc = 0;
    this.notifT = 0;
    this.inBannerT = 0;
    this.ilhaT = 0;
    this.notifAlvo = null;
    this.inBannerAlvo = null;
    this.prefs = this.lePrefs();

    // Conversas: Map(id -> { id, tipo: 'sala'|'priv'|'npc', nome, cor, online, msgs: [], naoLidas: 0, ult: 0 })
    this.convs = new Map();
    this.iniciaConversasBase();
    this.montaDom();
    this.aplicaPrefs();
    this.desenha();
  }

  lePrefs() {
    const base = { bg: 'vice', ac: 'vice', silencioso: false, popups: true };
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE));
      if (s && typeof s === 'object') {
        if (FUNDOS.some(f => f[0] === s.bg)) base.bg = s.bg;
        if (DESTAQUES.some(d => d[0] === s.ac)) base.ac = s.ac;
        base.silencioso = !!s.silencioso;
        base.popups = s.popups !== false;
      }
    } catch { }
    return base;
  }

  guardaPrefs() {
    try { localStorage.setItem(STORAGE, JSON.stringify(this.prefs)); } catch { }
  }

  aplicaPrefs() {
    if (!this.raiz) return;
    this.raiz.dataset.bg = this.prefs.bg;
    this.raiz.dataset.ac = this.prefs.ac;
    if (this.elSil) this.elSil.hidden = !this.prefs.silencioso;
  }

  iniciaConversasBase() {
    // Conversa local atmosférica com a Dona Bia (útil em modo sozinho ou para dar vida ao telemóvel)
    if (!this.convs.has('npc:bia')) {
      this.convs.set('npc:bia', {
        id: 'npc:bia',
        tipo: 'npc',
        nome: 'Dona Bia',
        cor: '#d9a441',
        online: true,
        naoLidas: 0,
        ult: 1,
        msgs: [{
          id: 'bia-0',
          meu: false,
          de: 'npc:bia',
          nome: 'Dona Bia',
          cor: '#d9a441',
          t: 'Vizinho, já tens o número novo a funcionar! Se entrares numa sala com amigos, podem mandar mensagens em grupo ou privadas por aqui.',
          hora: '09:00',
          ts: 1,
        }],
      });
    }
  }

  garanteSala() {
    const s = this.G.online.sala;
    if (!s) return null;
    let c = this.convs.get('sala');
    const titulo = s.nome ? `Sala · ${s.nome}` : `Sala ${s.c.toUpperCase()}`;
    if (!c) {
      c = {
        id: 'sala',
        tipo: 'sala',
        nome: titulo,
        cor: '#ff577f',
        online: true,
        naoLidas: 0,
        ult: Date.now(),
        msgs: [{
          id: 'sys-sala-' + s.c,
          sys: true,
          t: `Ligado à sala ${s.nome || s.c.toUpperCase()}. Todas as pessoas na sala veem estas mensagens.`,
        }],
      };
      this.convs.set('sala', c);
    } else {
      c.nome = titulo;
      c.online = !!this.G.online.lig;
    }
    return c;
  }

  garantePrivada(peerId, nome, cor, online = true) {
    let c = this.convs.get(peerId);
    const o = this.G.online.map.get(peerId);
    const n = o?.tag || nome || c?.nome || 'Jogador';
    const cr = o?.cor || cor || c?.cor || '#4b9fff';
    if (!c) {
      c = {
        id: peerId,
        tipo: 'priv',
        nome: n,
        cor: cr,
        online: !!o || online,
        naoLidas: 0,
        ult: Date.now(),
        msgs: [],
      };
      this.convs.set(peerId, c);
    } else {
      c.nome = n;
      c.cor = cr;
      c.online = !!o || online;
    }
    return c;
  }

  // ---------- Criação do DOM
  montaDom() {
    // Botão HUD compacto (desktop)
    this.btnHud = $('tel-btn');
    this.btnHud.innerHTML = `${IC.tel}<span class="tk">T</span><span class="tb-bdg" id="tel-hud-bdg"></span>`;
    this.btnHud.addEventListener('click', e => { e.stopPropagation(); this.toggle(); });

    // Botão touch (barra superior móvel)
    this.btnTouch = $('tel-tb');
    if (this.btnTouch) {
      this.btnTouch.innerHTML = 'Telemóvel<span class="tb-bdg" id="tel-tb-bdg"></span>';
      this.btnTouch.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.toggle(); });
    }

    // Banner flutuante quando o telemóvel está fechado
    this.notifEl = $('tel-notif');
    this.notifEl.addEventListener('click', e => {
      e.stopPropagation();
      const alvo = this.notifAlvo;
      this.escondeNotif();
      if (alvo) this.abreEm(alvo);
      else this.abre();
    });

    // Chassi e ecrã do telemóvel
    const raiz = this.raiz = $('tel');
    raiz.innerHTML = `
      <div class="tel-ecra">
        <div class="tel-topo">
          <div class="tel-hora-esq">
            <span id="tel-st-hora">09:00</span>
            <span class="tel-sil" id="tel-st-sil" hidden>${IC.sil}</span>
          </div>
          <div class="tel-ilha" id="tel-ilha"><span class="lente"></span><span class="ilha-txt" id="tel-ilha-txt"></span></div>
          <div class="tel-dir">
            <span class="tel-rede" id="tel-st-rede">LOCAL</span>
            <span class="tel-sinal local" id="tel-st-sinal"><i></i><i></i><i></i><i></i></span>
            <span class="tel-bat"><i></i></span>
          </div>
        </div>
        <button type="button" class="tel-inbanner" id="tel-inbanner"></button>
        <div class="tel-corpo" id="tel-corpo"></div>
        <div class="tel-rodape"><button type="button" class="tel-barra" id="tel-homebar" aria-label="Ecrã inicial ou fechar"></button></div>
      </div>`;

    this.elHora = $('tel-st-hora');
    this.elSil = $('tel-st-sil');
    this.elRede = $('tel-st-rede');
    this.elSinal = $('tel-st-sinal');
    this.elIlha = $('tel-ilha');
    this.elIlhaTxt = $('tel-ilha-txt');
    this.elInBanner = $('tel-inbanner');
    this.elCorpo = $('tel-corpo');

    // Evita que cliques ou scroll dentro do telemóvel escapem para a cena 3D
    for (const ev of ['mousedown', 'pointerdown', 'click', 'wheel']) {
      raiz.addEventListener(ev, e => e.stopPropagation(), ev === 'wheel' ? { passive: true } : undefined);
    }

    $('tel-homebar').addEventListener('click', () => {
      this.som('telTap');
      if (this.ecra === 'home') this.fecha();
      else this.ir('home');
    });

    this.elInBanner.addEventListener('click', () => {
      const alvo = this.inBannerAlvo;
      this.elInBanner.classList.remove('on');
      if (alvo) this.abreConversa(alvo);
    });
  }

  som(k) {
    if (this.prefs.silencioso && (k === 'telMsg' || k === 'telPriv')) return;
    this.G.snd.sfx(k);
  }

  // ---------- Abrir / Fechar / Navegar
  toggle() {
    if (this.G.stand?.aberto || this.G.malas?.aberto) return;
    if (this.aberto) { this.fecha(); return; }
    if (this.notifEl?.classList.contains('on') && this.notifAlvo) this.abreEm(this.notifAlvo);
    else this.abre();
  }

  abre() {
    if (this.G.state !== 'play' || this.G.carta) return;
    if (this.aberto) return;
    this.aberto = true;
    this.escondeNotif();
    document.body.classList.add('tel-on');
    this.raiz.classList.add('aberto');
    this.raiz.setAttribute('aria-hidden', 'false');
    document.exitPointerLock?.();
    this.G.drag = false;
    this.G.keys.clear();
    this.som('telAbre');
    this.atualizaEstadoTopo();
    if (this.ecra === 'chat' && this.chatId) this.marcaLida(this.chatId);
    this.desenha();
    if (this.ecra === 'chat') this.focaInput();
  }

  abreEm(chatId) {
    this.ecra = 'chat';
    this.chatId = chatId;
    this.extras = false;
    if (!this.aberto) this.abre();
    else { this.marcaLida(chatId); this.desenha(); this.focaInput(); }
  }

  fecha(silencioso = false) {
    if (!this.aberto) return;
    this.enviaEscrevendo(false);
    this.aberto = false;
    this.extras = false;
    document.body.classList.remove('tel-on');
    this.raiz.classList.remove('aberto');
    this.raiz.setAttribute('aria-hidden', 'true');
    const a = document.activeElement;
    if (a && this.raiz.contains(a)) a.blur();
    if (!silencioso) {
      this.som('telFecha');
      if (this.G.state === 'play' && !this.G.carta && !document.body.classList.contains('touch')) {
        try { $('c').requestPointerLock?.()?.catch?.(() => { }); } catch { }
      }
    }
  }

  voltar() {
    if (!this.aberto) return;
    this.som('telTap');
    if (this.ecra === 'chat') {
      this.enviaEscrevendo(false);
      this.extras = false;
      this.ecra = 'mensagens';
      this.chatId = null;
      this.desenha();
    } else if (this.ecra !== 'home') {
      this.ecra = 'home';
      this.desenha();
    } else {
      this.fecha();
    }
  }

  ir(ecra) {
    if (this.ecra === 'chat' && ecra !== 'chat') this.enviaEscrevendo(false);
    this.ecra = ecra;
    this.extras = false;
    if (ecra !== 'chat') this.chatId = null;
    this.desenha();
  }

  abreConversa(id) {
    if (id === 'sala') this.garanteSala();
    else if (id !== 'npc:bia') this.garantePrivada(id);
    this.ecra = 'chat';
    this.chatId = id;
    this.extras = false;
    this.marcaLida(id);
    this.desenha();
    this.focaInput();
  }

  focaInput() {
    if (document.body.classList.contains('touch')) return;
    requestAnimationFrame(() => {
      const inp = $('tel-inp');
      if (inp && !inp.disabled) inp.focus();
    });
  }

  // ---------- Eventos da Rede / Sala (chamados por online.js)
  aoMudarSala() {
    if (this.G.online.sala) {
      this.garanteSala();
    }
    for (const c of this.convs.values()) {
      if (c.tipo === 'priv') c.online = this.G.online.map.has(c.id);
      if (c.tipo === 'sala') c.online = !!this.G.online.lig;
    }
    this.atualizaEstadoTopo();
    this.atualizaBadges();
    if (this.aberto) this.desenha(true);
  }

  aoEntrar(o) {
    const sala = this.garanteSala();
    if (sala) {
      this.poeMsg(sala, { id: 'sys-in-' + o.idR + '-' + Date.now(), sys: true, t: `${o.tag} entrou na sala` });
    }
    const priv = this.convs.get(o.idR);
    if (priv) {
      priv.nome = o.tag;
      priv.cor = o.cor;
      priv.online = true;
    }
    this.atualizaEstadoTopo();
    if (this.aberto) this.desenha(true);
  }

  aoSair(o) {
    const sala = this.convs.get('sala');
    if (sala && o.tag) {
      this.poeMsg(sala, { id: 'sys-out-' + o.idR + '-' + Date.now(), sys: true, t: `${o.tag} saiu da sala` });
    }
    const priv = this.convs.get(o.idR);
    if (priv) priv.online = false;
    // limpa indicador "a escrever" desse jogador
    for (const m of this.escrevendo.values()) m.delete(o.idR);
    this.atualizaEstadoTopo();
    if (this.aberto) this.desenha(true);
  }

  atualizaJogadores() {
    for (const o of this.G.online.list) {
      const priv = this.convs.get(o.idR);
      if (priv) { priv.nome = o.tag; priv.cor = o.cor; priv.online = true; }
    }
    this.atualizaEstadoTopo();
    if (this.aberto && (this.ecra === 'mensagens' || this.ecra === 'contactos' || this.ecra === 'home' || this.ecra === 'chat')) {
      this.desenha(true);
    }
  }

  // ---------- Protocolo de Mensagens (Envio e Receção)
  novoId() {
    return Date.now().toString(36) + '-' + (++this.seq).toString(36);
  }

  poeMsg(conv, msg) {
    conv.msgs.push(msg);
    if (conv.msgs.length > MAX_MSGS) conv.msgs.splice(0, conv.msgs.length - MAX_MSGS);
    if (!msg.sys) conv.ult = msg.ts || Date.now();
  }

  envia(textoBruto, loc) {
    const id = this.chatId;
    if (!id) return;
    const t = texto(textoBruto || '', 240);
    if (!t && !loc) return;

    // Conversa local com a Dona Bia
    if (id === 'npc:bia') {
      const conv = this.convs.get('npc:bia');
      const m = { id: this.novoId(), meu: true, t, loc, hora: horaJogo(this.G.clock), ts: Date.now(), est: 2 };
      this.poeMsg(conv, m);
      this.som('telEnv');
      this.desenha();
      this.focaInput();
      setTimeout(() => {
        const resp = BIA_RESPOSTAS[Math.floor(Math.random() * BIA_RESPOSTAS.length)];
        this.poeMsg(conv, { id: this.novoId(), meu: false, de: 'npc:bia', nome: 'Dona Bia', cor: '#d9a441', t: resp, hora: horaJogo(this.G.clock), ts: Date.now() });
        if (!this.aberto || this.ecra !== 'chat' || this.chatId !== 'npc:bia') {
          conv.naoLidas++;
          this.notifica('npc:bia', 'Dona Bia', '#d9a441', resp, false);
        } else {
          this.som('telMsg');
          this.desenha();
        }
        this.atualizaBadges();
      }, 1300);
      return;
    }

    const O = this.G.online;
    if (!O.lig) {
      this.G.hud.toast('Sem ligação à sala.', 'bad');
      return;
    }

    const priv = id !== 'sala';
    if (priv && !O.map.has(id)) {
      this.G.hud.toast('Esse jogador já saiu da sala.', 'bad');
      return;
    }

    const conv = priv ? this.garantePrivada(id) : this.garanteSala();
    const msgId = this.novoId();
    const payload = {
      k: 'm',
      id: msgId,
      p: priv ? 1 : 0,
      t,
      n: O.nome,
      ...(loc ? { loc } : {}),
    };

    O.enviaTel(priv ? id : '*', payload);
    this.enviaEscrevendo(false);

    this.poeMsg(conv, {
      id: msgId,
      meu: true,
      t,
      loc,
      hora: horaJogo(this.G.clock),
      ts: Date.now(),
      est: 0, // 0 enviada, 1 entregue, 2 lida
    });
    this.som('telEnv');
    this.desenha();
    this.focaInput();
  }

  partilhaLocalizacao() {
    const G = this.G, f = G.focus();
    const n = G.w.nearRoad(f.x, f.z, r => r.name >= 0, 45);
    let rua = n ? G.w.names[n.r.name] : '';
    if (!rua) {
      const m = G.marcos.find(q => Math.hypot(q.x - f.x, q.z - f.z) < q.r + 35);
      rua = m ? m.n : 'Campo Maior';
    }
    this.envia('', [Math.round(f.x), Math.round(f.z), rua]);
  }

  enviaEscrevendo(ativo) {
    const id = this.chatId;
    if (!id || id === 'npc:bia' || !this.G.online.lig?.msg) return;
    const agora = performance.now();
    if (ativo && agora - this.ultimoEsc < 2200) return;
    if (!ativo && !this.estaEscrevendo) return;
    this.estaEscrevendo = !!ativo;
    this.ultimoEsc = ativo ? agora : 0;
    const priv = id !== 'sala';
    if (priv && !this.G.online.map.has(id)) return;
    this.G.online.enviaTel(priv ? id : '*', { k: 'esc', p: priv ? 1 : 0, on: ativo ? 1 : 0 });
  }

  recebe(peerId, d, o) {
    if (!peerId || !d || typeof d !== 'object') return;
    const agora = performance.now();

    // Limite de taxa por jogador (anti-spam)
    const tx = this.taxa.get(peerId) || { t: agora, n: 0 };
    if (agora - tx.t > 2000) { tx.t = agora; tx.n = 0; }
    if (++tx.n > 20) return;
    this.taxa.set(peerId, tx);

    // Recibo de entrega / leitura
    if (d.k === 'ack') {
      const conv = this.convs.get(peerId);
      if (!conv) return;
      const ids = Array.isArray(d.ids) ? d.ids.slice(0, 50) : (typeof d.id === 'string' ? [d.id] : []);
      const nivel = d.r ? 2 : 1;
      let mudou = false;
      for (const id of ids) {
        const m = conv.msgs.find(q => q.meu && q.id === id);
        if (m && (m.est || 0) < nivel) { m.est = nivel; mudou = true; }
      }
      if (mudou && this.aberto && this.ecra === 'chat' && this.chatId === peerId) this.desenha(true);
      return;
    }

    // Indicador "a escrever..."
    if (d.k === 'esc') {
      const chatKey = d.p ? peerId : 'sala';
      let mapa = this.escrevendo.get(chatKey);
      if (!mapa) { mapa = new Map(); this.escrevendo.set(chatKey, mapa); }
      if (d.on) mapa.set(peerId, { nome: o?.tag || 'Jogador', ate: agora + 4000 });
      else mapa.delete(peerId);
      if (this.aberto && (this.ecra === 'mensagens' || (this.ecra === 'chat' && this.chatId === chatKey))) {
        this.desenha(true);
      }
      return;
    }

    // Mensagem de chat (sala ou privada)
    if (d.k !== 'm') return;
    const rawId = typeof d.id === 'string' ? d.id.slice(0, 40) : '';
    const chave = peerId + '|' + rawId;
    if (rawId && this.vistas.has(chave)) return;
    if (rawId) {
      this.vistas.add(chave);
      if (this.vistas.size > 600) {
        const it = this.vistas.values();
        for (let i = 0; i < 200; i++) this.vistas.delete(it.next().value);
      }
    }

    const t = texto(d.t || '', 240);
    let loc = null;
    if (Array.isArray(d.loc) && num(d.loc[0]) && num(d.loc[1])) {
      loc = [clamp(Math.round(d.loc[0]), -1500, 1500), clamp(Math.round(d.loc[1]), -1700, 1300), texto(d.loc[2] || 'Localização', 48) || 'Localização'];
    }
    if (!t && !loc) return;

    const priv = !!d.p;
    const nome = o?.tag || texto(d.n || '', 16) || 'Jogador';
    const cor = o?.cor || '#4b9fff';
    const conv = priv ? this.garantePrivada(peerId, nome, cor, true) : this.garanteSala();
    if (!conv) return;

    // Limpa indicador "a escrever" desse jogador nesta conversa
    this.escrevendo.get(conv.id)?.delete(peerId);

    const msg = {
      id: rawId || this.novoId(),
      meu: false,
      de: peerId,
      nome,
      cor,
      t,
      loc,
      hora: horaJogo(this.G.clock),
      ts: Date.now(),
    };
    this.poeMsg(conv, msg);

    const aVer = this.aberto && this.ecra === 'chat' && this.chatId === conv.id;
    if (priv && rawId && this.G.online.lig?.msg) {
      this.G.online.enviaTel(peerId, { k: 'ack', id: rawId, r: aVer ? 1 : 0 });
    }

    const previa = t || `📍 ${loc[2]}`;
    if (aVer) {
      this.som(priv ? 'telPriv' : 'telMsg');
      this.desenha(true);
    } else {
      conv.naoLidas++;
      this.atualizaBadges();
      this.notifica(conv.id, nome, cor, previa, priv);
      if (this.aberto) this.desenha(true);
    }
  }

  marcaLida(chatId) {
    const conv = this.convs.get(chatId);
    if (!conv) return;
    if (conv.naoLidas > 0) {
      conv.naoLidas = 0;
      if (conv.tipo === 'priv' && this.G.online.lig?.msg && this.G.online.map.has(chatId)) {
        const ids = conv.msgs.filter(m => !m.meu && m.id).slice(-25).map(m => m.id);
        if (ids.length) this.G.online.enviaTel(chatId, { k: 'ack', ids, r: 1 });
      }
      this.atualizaBadges();
    }
  }

  totalNaoLidas() {
    let n = 0;
    for (const c of this.convs.values()) n += c.naoLidas || 0;
    return n;
  }

  atualizaBadges() {
    const n = this.totalNaoLidas();
    const txt = n > 0 ? (n > 99 ? '99+' : String(n)) : '';
    const b1 = $('tel-hud-bdg');
    const b2 = $('tel-tb-bdg');
    if (b1) b1.textContent = txt;
    if (b2) b2.textContent = txt;
  }

  notifica(chatId, nome, cor, previa, priv) {
    this.som(priv ? 'telPriv' : 'telMsg');

    // Pulsa a Dynamic Island
    if (this.elIlha) {
      this.elIlhaTxt.textContent = priv ? 'Msg privada' : 'Msg na sala';
      this.elIlha.classList.add('aviso');
      clearTimeout(this.ilhaT);
      this.ilhaT = setTimeout(() => this.elIlha.classList.remove('aviso'), 2800);
    }

    if (!this.prefs.popups || this.G.state !== 'play') return;

    if (this.aberto) {
      // Banner discreto no topo dentro do ecrã do telemóvel
      this.inBannerAlvo = chatId;
      this.elInBanner.textContent = '';
      const av = el('div', 'ib-av', iniciais(nome));
      av.style.background = cor;
      const c = el('div', 'ib-c');
      const h = el('div', 'ib-n');
      h.append(el('span', '', nome), el('small', '', priv ? 'Privada' : 'Sala'));
      c.append(h, el('div', 'ib-t', previa));
      this.elInBanner.append(av, c);
      this.elInBanner.classList.add('on');
      clearTimeout(this.inBannerT);
      this.inBannerT = setTimeout(() => this.elInBanner.classList.remove('on'), 4200);
      return;
    }

    // Banner flutuante no HUD quando o telemóvel está guardado
    this.notifAlvo = chatId;
    const box = this.notifEl;
    box.className = priv ? 'priv' : '';
    box.textContent = '';
    const av = el('div', 'tn-av', iniciais(nome));
    av.style.background = cor;
    const c = el('div', 'tn-c');
    const h = el('div', 'tn-h');
    h.append(el('span', 'tn-n', nome), el('span', 'tn-tag', priv ? '🔒 Privada' : 'Sala'));
    c.append(h, el('div', 'tn-t', previa), el('div', 'tn-f', document.body.classList.contains('touch') ? 'Toca para responder' : 'Carrega em T ou clica para responder'));
    box.append(av, c);
    requestAnimationFrame(() => box.classList.add('on'));
    clearTimeout(this.notifT);
    this.notifT = setTimeout(() => this.escondeNotif(), 5500);
  }

  escondeNotif() {
    clearTimeout(this.notifT);
    this.notifEl?.classList.remove('on');
  }

  // ---------- Atualização contínua (chamado no ciclo de jogo)
  tick() {
    const h = horaJogo(this.G.clock);
    if (h !== this._h) {
      this._h = h;
      if (this.elHora) this.elHora.textContent = h;
      const hr = $('tel-hero-hora');
      if (hr) hr.textContent = h;
    }
    // Expirar indicadores "a escrever" antigos
    const agora = performance.now();
    let expirou = false;
    for (const mapa of this.escrevendo.values()) {
      for (const [k, v] of mapa) {
        if (v.ate < agora) { mapa.delete(k); expirou = true; }
      }
    }
    if (expirou && this.aberto && (this.ecra === 'chat' || this.ecra === 'mensagens')) {
      this.desenha(true);
    }
  }

  atualizaEstadoTopo() {
    const O = this.G.online;
    const ligado = !!O.lig;
    if (this.elRede) this.elRede.textContent = ligado ? 'RAIA 5G' : (O.sala ? 'A LIGAR' : 'LOCAL');
    if (this.elSinal) this.elSinal.className = 'tel-sinal ' + (ligado ? 'on' : 'local');
  }

  // ---------- Utilidades de GPS e Convite
  marcaGps(x, z, nome) {
    const G = this.G;
    G.way = { x, z };
    G.gps = null;
    G.navigate();
    this.som('telTap');
    G.hud.toast(`GPS marcado: ${nome}`, 'good');
  }

  async copiarConvite(btn) {
    const s = this.G.online.sala;
    if (!s) return;
    const u = naPagina() ? null : `${location.origin}${location.pathname}#sala=${s.c}`;
    try {
      await navigator.clipboard.writeText(u || s.c.toUpperCase());
      if (btn) btn.textContent = 'Copiado!';
      this.G.hud.toast(u ? 'Ligação da sala copiada.' : `Código ${s.c.toUpperCase()} copiado.`, 'good');
    } catch {
      this.G.hud.toast(`Código da sala: ${s.c.toUpperCase()}`);
    }
  }

  ruaAtual() {
    const G = this.G, f = G.focus();
    const n = G.w.nearRoad(f.x, f.z, r => r.name >= 0, 45);
    if (n) return G.w.names[n.r.name];
    const m = G.marcos.find(q => Math.hypot(q.x - f.x, q.z - f.z) < q.r + 35);
    return m ? m.n : 'Campo Maior';
  }

  textoEscrevendo(chatId) {
    const mapa = this.escrevendo.get(chatId);
    if (!mapa || !mapa.size) return '';
    const nomes = [...mapa.values()].map(v => v.nome);
    if (chatId !== 'sala') return 'A escrever…';
    return nomes.length === 1 ? `${nomes[0]} está a escrever…` : `${nomes.slice(0, 2).join(' e ')} estão a escrever…`;
  }

  // ---------- Renderização dos Ecrãs
  desenha(preservaInput = false) {
    if (!this.elCorpo) return;
    this.atualizaBadges();
    this.atualizaEstadoTopo();

    // Preserva o texto escrito se for uma atualização ao vivo enquanto se escreve no chat
    let rascunho = '', focado = false, selIni = 0, selFim = 0;
    const inpAnt = $('tel-inp');
    if (preservaInput && inpAnt && this.ecra === 'chat') {
      rascunho = inpAnt.value;
      focado = document.activeElement === inpAnt;
      selIni = inpAnt.selectionStart || 0;
      selFim = inpAnt.selectionEnd || 0;
    }

    this.elCorpo.textContent = '';
    if (this.ecra === 'home') this.desenhaHome();
    else if (this.ecra === 'mensagens') this.desenhaMensagens();
    else if (this.ecra === 'chat') this.desenhaChat(rascunho, focado, selIni, selFim);
    else if (this.ecra === 'contactos') this.desenhaContactos();
    else if (this.ecra === 'gps') this.desenhaGps();
    else if (this.ecra === 'garagem') this.desenhaGaragem();
    else if (this.ecra === 'radio') this.desenhaRadio();
    else if (this.ecra === 'perfil') this.desenhaPerfil();
    else if (this.ecra === 'definicoes') this.desenhaDefinicoes();
  }

  desenhaHome() {
    const G = this.G, O = G.online;
    const home = el('div', 'tel-home');

    // Widget principal (hora, localização, sala)
    const hero = el('div', 'tel-hero');
    const top = el('div', 'tel-hero-top');
    const rel = el('div', 'tel-relogio', horaJogo(G.clock));
    rel.id = 'tel-hero-hora';
    const nJog = O.list.length + 1;
    const pill = el('div', 'tel-sala-pill' + (O.lig ? ' on' : ''));
    pill.append(el('i'), el('span', '', O.sala ? `${O.sala.nome || O.sala.c.toUpperCase()} · ${nJog}` : 'Modo a solo'));
    top.append(rel, pill);
    hero.append(
      top,
      el('div', 'tel-local', `📍 ${this.ruaAtual()}`),
      el('div', 'tel-saldo-mini', `${G.money.toLocaleString('pt-PT')} € · ${O.nome || 'Jogador'}`),
    );
    home.append(hero);

    // Cartão rápido para a conversa com mensagens por ler mais recente
    const naoLida = [...this.convs.values()].filter(c => c.naoLidas > 0).sort((a, b) => b.ult - a.ult)[0];
    if (naoLida) {
      const ult = [...naoLida.msgs].reverse().find(m => !m.sys);
      const pv = el('button', 'tel-previa');
      pv.type = 'button';
      const av = el('div', 'pv-av', naoLida.tipo === 'sala' ? '💬' : iniciais(naoLida.nome));
      av.style.background = naoLida.cor;
      const pc = el('div', 'pv-c');
      const ph = el('div', 'pv-h');
      ph.append(el('span', '', naoLida.nome), el('span', '', ult?.hora || ''));
      const txt = ult ? (ult.t || `📍 ${ult.loc?.[2] || 'Localização'}`) : '';
      pc.append(ph, el('div', 'pv-t', (naoLida.tipo === 'sala' && ult && !ult.meu ? ult.nome + ': ' : '') + txt));
      pv.append(av, pc, el('span', 'pv-cnt', String(naoLida.naoLidas)));
      pv.addEventListener('click', () => { this.som('telTap'); this.abreConversa(naoLida.id); });
      home.append(pv);
    }

    // Grelha de aplicações
    const apps = el('div', 'tel-apps');
    const naoLidas = this.totalNaoLidas();
    const onlineOutros = O.list.length;
    const lista = [
      ['mensagens', 'Mensagens', 'ic-msg', IC.msg, naoLidas > 0 ? String(naoLidas) : '', ''],
      ['contactos', 'Contactos', 'ic-con', IC.con, onlineOutros > 0 ? String(onlineOutros) : '', 'azul'],
      ['gps', 'GPS', 'ic-gps', IC.gps, '', ''],
      ['garagem', 'Garagem', 'ic-gar', IC.car, '', ''],
      ['radio', 'Rádio', 'ic-rad', IC.rad, '', ''],
      ['perfil', 'Perfil', 'ic-per', IC.per, '', ''],
      ['definicoes', 'Definições', 'ic-def', IC.def, '', ''],
    ];
    for (const [id, nome, cls, svg, bdg, bCls] of lista) {
      const b = el('button', 'tel-app');
      b.type = 'button';
      const ic = el('div', 'tel-ic ' + cls);
      ic.innerHTML = svg;
      if (bdg) ic.append(el('span', 'tel-bdg' + (bCls ? ' ' + bCls : ''), bdg));
      b.append(ic, el('span', '', nome));
      b.addEventListener('click', () => { this.som('telTap'); this.ir(id); });
      apps.append(b);
    }
    home.append(apps);

    // Dock inferior
    const dock = el('div', 'tel-dock');
    const addDock = (cls, svg, label, fn, bdg) => {
      const b = el('button', cls);
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.innerHTML = svg;
      if (bdg) b.append(el('span', 'tel-bdg', bdg));
      b.addEventListener('click', fn);
      dock.append(b);
    };
    addDock('dk-msg', IC.msg, 'Mensagens', () => { this.som('telTap'); this.ir('mensagens'); }, naoLidas > 0 ? String(naoLidas) : '');
    addDock('dk-con', IC.con, 'Contactos', () => { this.som('telTap'); this.ir('contactos'); });
    addDock('dk-map', IC.gps, 'Mapa da vila', () => { this.som('telTap'); this.fecha(true); G.toggleMap(); });
    addDock('dk-off', IC.off, 'Guardar telemóvel', () => this.fecha());
    home.append(dock);

    this.elCorpo.append(home);
  }

  cabecalho(titulo, subtitulo, acaoDir, subCls = '') {
    const hdr = el('div', 'tel-hdr');
    const back = el('button', 'tel-back');
    back.type = 'button';
    back.setAttribute('aria-label', 'Voltar');
    back.innerHTML = IC.back;
    back.addEventListener('click', () => this.voltar());
    const tit = el('div', 'tel-htit');
    tit.append(el('b', '', titulo));
    if (subtitulo) tit.append(el('small', subCls, subtitulo));
    hdr.append(back, tit);
    if (acaoDir) hdr.append(acaoDir);
    return hdr;
  }

  desenhaMensagens() {
    const O = this.G.online;
    if (O.sala) this.garanteSala();
    const view = el('div', 'tel-app-view');

    const btnCon = el('button', 'tel-hbtn');
    btnCon.type = 'button';
    btnCon.title = 'Nova conversa privada';
    btnCon.setAttribute('aria-label', 'Nova conversa privada');
    btnCon.innerHTML = IC.con;
    btnCon.addEventListener('click', () => { this.som('telTap'); this.ir('contactos'); });

    const sub = O.sala
      ? `${O.sala.nome || O.sala.c.toUpperCase()} · ${O.list.length + 1} na sala`
      : 'Modo a solo';
    view.append(this.cabecalho('Mensagens', sub, btnCon));

    const sc = el('div', 'tel-scroll');

    // Faixa rápida de jogadores online na sala para iniciar conversa privada com 1 clique
    if (O.list.length > 0) {
      const strip = el('div', 'tel-online-strip');
      strip.append(el('div', 'tel-sec-lbl', 'Online na sala · clica para conversa privada'));
      const row = el('div', 'tel-strip-row');
      for (const o of O.list) {
        const b = el('button', 'tel-chip-jog');
        b.type = 'button';
        const av = el('div', 'tel-av', iniciais(o.tag));
        av.style.background = o.cor;
        av.append(el('span', 'tel-dot on'));
        b.append(av, el('span', '', o.tag || 'Jogador'));
        b.addEventListener('click', () => { this.som('telTap'); this.abreConversa(o.idR); });
        row.append(b);
      }
      strip.append(row);
      sc.append(strip);
    } else if (O.sala) {
      const info = el('div', 'tel-banner-info');
      info.append(el('span', '', `Ainda estás sozinho na sala (${O.sala.c.toUpperCase()}). Convida amigos para trocarem mensagens!`));
      const cp = el('button', '', 'Convidar');
      cp.type = 'button';
      cp.addEventListener('click', () => this.copiarConvite(cp));
      info.append(cp);
      sc.append(info);
    } else {
      const info = el('div', 'tel-banner-info');
      info.append(el('span', '', 'Estás a jogar sozinho. Entra numa sala no menu inicial para falar com outros jogadores em grupo ou em privado.'));
      sc.append(info);
    }

    // Lista de conversas: Sala primeiro, depois privadas ordenadas por atividade, depois Dona Bia
    const todas = [...this.convs.values()].filter(c => c.tipo !== 'sala' || !!O.sala);
    todas.sort((a, b) => {
      if (a.tipo === 'sala') return -1;
      if (b.tipo === 'sala') return 1;
      if (a.tipo === 'npc' && b.tipo !== 'npc') return 1;
      if (b.tipo === 'npc' && a.tipo !== 'npc') return -1;
      return (b.ult || 0) - (a.ult || 0);
    });

    const lista = el('div', 'tel-conv-list');
    for (const c of todas) {
      const row = el('button', 'tel-conv');
      row.type = 'button';

      const av = el('div', 'tel-av' + (c.tipo === 'sala' ? ' sala' : ''));
      if (c.tipo === 'sala') av.innerHTML = IC.sala;
      else {
        av.textContent = iniciais(c.nome);
        av.style.background = c.cor;
        if (c.tipo === 'priv') av.append(el('span', 'tel-dot' + (c.online ? ' on' : '')));
      }

      const cc = el('div', 'tel-conv-c');
      const top = el('div', 'tel-conv-top');
      const nm = el('div', 'tel-conv-nome');
      nm.append(el('span', '', c.nome));
      if (c.tipo === 'sala') nm.append(el('span', 'tel-pill-tag', 'Sala'));
      else if (c.tipo === 'priv') nm.append(el('span', 'tel-pill-tag priv', 'Privada'));
      else nm.append(el('span', 'tel-pill-tag npc', 'Vizinha'));

      const ult = [...c.msgs].reverse().find(m => !m.sys);
      top.append(nm, el('span', 'tel-conv-hora', ult?.hora || ''));

      const bot = el('div', 'tel-conv-bot');
      const esc = this.textoEscrevendo(c.id);
      let prevTxt = esc;
      if (!prevTxt) {
        if (!ult) prevTxt = c.tipo === 'priv' ? 'Conversa privada · escreve uma mensagem' : 'Sem mensagens ainda';
        else {
          const corpo = ult.t || `📍 ${ult.loc?.[2] || 'Localização'}`;
          prevTxt = ult.meu ? `Tu: ${corpo}` : (c.tipo === 'sala' ? `${ult.nome}: ${corpo}` : corpo);
        }
      }
      bot.append(el('span', 'tel-conv-prev' + (esc ? ' esc' : ''), prevTxt));
      if (c.naoLidas > 0) bot.append(el('span', 'tel-conv-bdg', String(c.naoLidas)));

      cc.append(top, bot);
      row.append(av, cc);
      row.addEventListener('click', () => { this.som('telTap'); this.abreConversa(c.id); });
      lista.append(row);
    }

    sc.append(lista);
    view.append(sc);
    this.elCorpo.append(view);
  }

  desenhaChat(rascunho = '', focado = false, selIni = 0, selFim = 0) {
    const O = this.G.online, conv = this.convs.get(this.chatId);
    if (!conv) { this.ir('mensagens'); return; }
    const view = el('div', 'tel-app-view');

    const priv = conv.tipo === 'priv';
    const o = priv ? O.map.get(conv.id) : null;
    if (priv) conv.online = !!o;
    const esc = this.textoEscrevendo(conv.id);

    let sub = esc;
    if (!sub) {
      if (conv.tipo === 'sala') sub = `${O.list.length + 1} ${O.list.length === 0 ? 'jogador' : 'jogadores'} na sala`;
      else if (priv) {
        if (o) {
          const d = Math.round(dist(o, this.G.focus()));
          sub = `🔒 Privada · Online · ${d} m`;
        } else sub = '🔒 Privada · Saiu da sala';
      } else sub = 'Vizinha da Casita · Local';
    }

    let acaoDir = null;
    if (priv && o) {
      acaoDir = el('button', 'tel-hbtn');
      acaoDir.type = 'button';
      acaoDir.title = `Marcar ${o.tag} no GPS`;
      acaoDir.setAttribute('aria-label', `Marcar ${o.tag} no GPS`);
      acaoDir.innerHTML = IC.gps;
      acaoDir.addEventListener('click', () => this.marcaGps(o.x, o.z, o.tag));
    } else if (conv.tipo === 'sala') {
      acaoDir = el('button', 'tel-hbtn');
      acaoDir.type = 'button';
      acaoDir.title = 'Jogadores na sala';
      acaoDir.setAttribute('aria-label', 'Jogadores na sala');
      acaoDir.innerHTML = IC.con;
      acaoDir.addEventListener('click', () => { this.som('telTap'); this.ir('contactos'); });
    }

    view.append(this.cabecalho(conv.nome, sub, acaoDir, esc ? 'esc' : ''));

    // Feed de mensagens
    const feed = el('div', 'tel-feed');
    if (priv) {
      feed.append(el('div', 'tel-sys', `🔒 Conversa privada só entre ti e ${conv.nome}.`));
    }

    for (const m of conv.msgs) {
      if (m.sys) {
        feed.append(el('div', 'tel-sys', m.t));
        continue;
      }
      const item = el('div', 'tel-msg ' + (m.meu ? 'meu' : 'deles'));
      if (!m.meu && conv.tipo === 'sala') {
        const rem = el('button', 'tel-remet', m.nome);
        rem.type = 'button';
        rem.style.color = m.cor || '#8fb0c4';
        rem.title = `Abrir conversa privada com ${m.nome}`;
        rem.addEventListener('click', () => {
          if (m.de && O.map.has(m.de)) {
            this.som('telTap');
            this.abreConversa(m.de);
          }
        });
        item.append(rem);
      }

      const bolha = el('div', 'tel-bolha');
      if (m.t) bolha.append(document.createTextNode(m.t));
      if (m.loc) {
        const [lx, lz, lnome] = m.loc;
        const d = Math.round(Math.hypot(lx - this.G.focus().x, lz - this.G.focus().z));
        const card = el('button', 'tel-loc');
        card.type = 'button';
        const ic = el('div', 'tel-loc-ic');
        ic.innerHTML = IC.gps;
        const tx = el('div', 'tel-loc-txt');
        tx.append(el('b', '', lnome), el('span', '', `${d} m · Clica para marcar GPS`));
        card.append(ic, tx);
        card.addEventListener('click', () => this.marcaGps(lx, lz, lnome));
        bolha.append(card);
      }
      item.append(bolha);

      const meta = el('div', 'tel-meta');
      meta.append(el('span', '', m.hora || ''));
      if (m.meu && conv.tipo !== 'sala') {
        const chk = el('span', 'tel-chk' + (m.est >= 2 ? ' lida' : ''), m.est >= 1 ? '✓✓' : '✓');
        meta.append(chk);
      }
      item.append(meta);
      feed.append(item);
    }

    if (esc) {
      const eb = el('div', 'tel-esc-bolha');
      const dots = el('span', 'tel-dots');
      dots.innerHTML = '<i></i><i></i><i></i>';
      eb.append(dots, el('span', '', esc));
      feed.append(eb);
    }

    view.append(feed);

    const podeEnviar = conv.tipo === 'npc' || (!!O.lig && (!priv || conv.online));

    // Gaveta de emojis e respostas rápidas
    if (this.extras && podeEnviar) {
      const ex = el('div', 'tel-extras');
      const em = el('div', 'tel-emojis');
      for (const e of EMOJIS) {
        const b = el('button', '', e);
        b.type = 'button';
        b.addEventListener('click', () => {
          const inp = $('tel-inp');
          if (!inp) return;
          inp.value = (inp.value + e).slice(0, 240);
          inp.focus();
          this.enviaEscrevendo(true);
        });
        em.append(b);
      }
      const rp = el('div', 'tel-rapidas');
      for (const fr of RAPIDAS) {
        const b = el('button', '', fr);
        b.type = 'button';
        b.addEventListener('click', () => { this.extras = false; this.envia(fr); });
        rp.append(b);
      }
      ex.append(em, rp);
      view.append(ex);
    }

    // Barra de composição
    const comp = el('form', 'tel-comp');
    comp.addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('tel-inp');
      if (!inp || !podeEnviar) return;
      const val = inp.value;
      inp.value = '';
      this.envia(val);
    });

    const btnLoc = el('button', 'tel-cbtn');
    btnLoc.type = 'button';
    btnLoc.title = 'Partilhar a tua localização GPS';
    btnLoc.setAttribute('aria-label', 'Partilhar localização');
    btnLoc.disabled = !podeEnviar;
    btnLoc.innerHTML = IC.gps;
    btnLoc.addEventListener('click', () => { if (podeEnviar) this.partilhaLocalizacao(); });

    const btnEm = el('button', 'tel-cbtn' + (this.extras ? ' on' : ''));
    btnEm.type = 'button';
    btnEm.title = 'Emojis e frases rápidas';
    btnEm.setAttribute('aria-label', 'Emojis');
    btnEm.disabled = !podeEnviar;
    btnEm.innerHTML = IC.smile;
    btnEm.addEventListener('click', () => {
      this.som('telTap');
      this.extras = !this.extras;
      this.desenha(true);
    });

    const inp = el('input');
    inp.id = 'tel-inp';
    inp.type = 'text';
    inp.maxLength = 240;
    inp.autocomplete = 'off';
    inp.disabled = !podeEnviar;
    inp.placeholder = !podeEnviar
      ? (priv ? `${conv.nome} saiu da sala` : 'Sem ligação à sala')
      : (priv ? `Mensagem privada para ${conv.nome}…` : 'Escreve para a sala…');
    inp.value = rascunho;
    inp.addEventListener('focus', () => this.G.keys.clear());
    inp.addEventListener('input', () => {
      if (inp.value.trim()) this.enviaEscrevendo(true);
      else this.enviaEscrevendo(false);
    });
    inp.addEventListener('keydown', e => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        inp.blur();
        this.fecha();
      }
    });

    const send = el('button', 'tel-send');
    send.type = 'submit';
    send.disabled = !podeEnviar;
    send.setAttribute('aria-label', 'Enviar');
    send.innerHTML = IC.send;

    comp.append(btnLoc, btnEm, inp, send);
    view.append(comp);
    this.elCorpo.append(view);

    // Faz scroll para o fundo e restaura o foco de forma síncrona (evita perder teclas)
    feed.scrollTop = feed.scrollHeight;
    if (focado && !inp.disabled) {
      inp.focus();
      try { inp.setSelectionRange(selIni, selFim); } catch { }
    }
    requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; });
  }

  desenhaContactos() {
    const G = this.G, O = G.online;
    const view = el('div', 'tel-app-view');
    view.append(this.cabecalho('Contactos', O.sala ? `${O.list.length} outros jogadores na sala` : 'Sem sala ativa'));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    if (O.sala) {
      const card = el('div', 'tel-card');
      const r = el('div', 'tel-row');
      const rc = el('div', 'tel-row-c');
      rc.append(el('b', '', O.sala.nome || `Sala ${O.sala.c.toUpperCase()}`), el('small', '', `Código: ${O.sala.c.toUpperCase()} · ${O.list.length + 1} online`));
      const acts = el('div', 'tel-acts');
      const bSala = el('button', 'tel-act pri', 'Chat');
      bSala.type = 'button';
      bSala.addEventListener('click', () => { this.som('telTap'); this.abreConversa('sala'); });
      const bConv = el('button', 'tel-act', 'Convidar');
      bConv.type = 'button';
      bConv.addEventListener('click', () => this.copiarConvite(bConv));
      acts.append(bSala, bConv);
      r.append(rc, acts);
      card.append(r);
      pad.append(card);
    }

    if (O.list.length > 0) {
      pad.append(el('div', 'tel-sec-lbl', 'Jogadores na sala'));
      for (const o of O.list) {
        const d = Math.round(dist(o, G.focus()));
        const est = o.car ? 'De carro' : o.banco ? 'De boleia' : 'A pé';
        const card = el('div', 'tel-card');
        const r = el('div', 'tel-row');
        const av = el('div', 'tel-av sm', iniciais(o.tag));
        av.style.background = o.cor;
        av.append(el('span', 'tel-dot on'));
        const rc = el('div', 'tel-row-c');
        rc.append(el('b', '', o.tag || 'Jogador'), el('small', '', `${est} · a ${d} m`));
        const acts = el('div', 'tel-acts');
        const bMsg = el('button', 'tel-act pri', 'Privada');
        bMsg.type = 'button';
        bMsg.addEventListener('click', () => { this.som('telTap'); this.abreConversa(o.idR); });
        const bGps = el('button', 'tel-act', 'GPS');
        bGps.type = 'button';
        bGps.addEventListener('click', () => this.marcaGps(o.x, o.z, o.tag));
        acts.append(bMsg, bGps);
        r.append(av, rc, acts);
        card.append(r);
        pad.append(card);
      }
    } else {
      pad.append(el('div', 'tel-vazio', O.sala
        ? 'Ainda não há outros jogadores nesta sala. Partilha o código com amigos para conversarem aqui!'
        : 'Estás a jogar sozinho. Sai para o menu e entra numa sala para veres outros jogadores aqui.'));
    }

    // Contacto local da Dona Bia
    pad.append(el('div', 'tel-sec-lbl', 'Vila'));
    const bia = el('div', 'tel-card');
    const rb = el('div', 'tel-row');
    const avb = el('div', 'tel-av sm', 'DB');
    avb.style.background = '#d9a441';
    const rbc = el('div', 'tel-row-c');
    rbc.append(el('b', '', 'Dona Bia'), el('small', '', 'Vizinha · Av. Calouste Gulbenkian'));
    const bBia = el('button', 'tel-act', 'SMS');
    bBia.type = 'button';
    bBia.addEventListener('click', () => { this.som('telTap'); this.abreConversa('npc:bia'); });
    rb.append(avb, rbc, bBia);
    bia.append(rb);
    pad.append(bia);

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }

  desenhaGps() {
    const G = this.G;
    const view = el('div', 'tel-app-view');
    const btnMapa = el('button', 'tel-hbtn');
    btnMapa.type = 'button';
    btnMapa.title = 'Abrir mapa completo';
    btnMapa.innerHTML = IC.gps;
    btnMapa.addEventListener('click', () => { this.som('telTap'); this.fecha(true); G.toggleMap(); });
    view.append(this.cabecalho('GPS Rápido', this.ruaAtual(), btnMapa));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    if (G.way) {
      const card = el('div', 'tel-card');
      const r = el('div', 'tel-row');
      const rc = el('div', 'tel-row-c');
      rc.append(el('b', '', 'Destino ativo no GPS'), el('small', '', `A ${Math.round(dist(G.way, G.focus()))} m`));
      const bClr = el('button', 'tel-act', 'Limpar');
      bClr.type = 'button';
      bClr.addEventListener('click', () => { G.way = null; G.gps = null; this.som('telTap'); this.desenha(); });
      r.append(rc, bClr);
      card.append(r);
      pad.append(card);
    }

    const locais = [
      ['Casita', G.w.casita.dx, G.w.casita.dz, 'A tua casa'],
      ['Praça da República', G.w.praca.x, G.w.praca.z, 'Centro da vila'],
      ...(G.casas?.[0]?.F ? [['Café Fidalgo', G.casas[0].F.mx, G.casas[0].F.mz, 'Café e armazém']] : []),
      ...(G.casas?.[1]?.F ? [['Caça e Pesca', G.casas[1].F.mx, G.casas[1].F.mz, 'Armas e pesca']] : []),
      ...(G.w.hutchTrabalho ? [['Fábrica Hutchinson', G.w.hutchTrabalho.entrada[0], G.w.hutchTrabalho.entrada[1], 'Trabalho · Rua A 3']] : []),
      ['Posto da GNR', G.post.x, G.post.z, 'Guarda'],
      ['Clínica', G.hosp.x, G.hosp.z, 'Posto médico'],
      ...G.marcos.slice(0, 6).map(m => [m.n, m.x, m.z, 'Marco da vila']),
    ];
    const vistos = new Set();
    pad.append(el('div', 'tel-sec-lbl', 'Destinos em Campo Maior'));
    for (const [nome, x, z, desc] of locais) {
      if (vistos.has(nome)) continue;
      vistos.add(nome);
      const card = el('div', 'tel-card');
      const r = el('div', 'tel-row');
      const rc = el('div', 'tel-row-c');
      rc.append(el('b', '', nome), el('small', '', `${desc} · ${Math.round(Math.hypot(x - G.focus().x, z - G.focus().z))} m`));
      const bIr = el('button', 'tel-act pri', 'Ir');
      bIr.type = 'button';
      bIr.addEventListener('click', () => { this.marcaGps(x, z, nome); this.desenha(); });
      r.append(rc, bIr);
      card.append(r);
      pad.append(card);
    }

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }

  // os carros comprados: onde estão, e pedir que os tragam (garagem.js)
  desenhaGaragem() {
    const G = this.G, view = el('div', 'tel-app-view'), sc = el('div', 'tel-scroll'), pad = el('div', 'tel-pad');
    view.append(this.cabecalho('Garagem', G.garagem.length ? `${G.garagem.length} em teu nome` : 'Nenhum carro em teu nome'));
    if (!G.garagem.length) pad.append(el('div', 'tel-vazio', 'Ainda não compraste nenhum carro. O stand é na MirandaCar, na estrada N373.'));
    for (const q of G.garagem) {
      const v = naRua(G, q), card = el('div', 'tel-card'), r = el('div', 'tel-row'), rc = el('div', 'tel-row-c'), acts = el('div', 'tel-acts'), cor = el('div', 'tel-av sm');
      cor.style.background = '#' + (v ? v.col.getHex() : q.c).toString(16).padStart(6, '0');
      const b = (t, cls, fn) => { const e = el('button', cls, t); e.type = 'button'; e.addEventListener('click', fn); acts.append(e); };
      rc.append(el('b', '', TYPES[q.t].name), el('small', '', `${q.p} · ${q.av ? 'para arranjar' : v ? v === G.dentro ? 'vais nele' : `a ${Math.round(dist(v, G.focus()))} m` : 'guardado'}`));
      if (v && v !== G.dentro) b('GPS', 'tel-act', () => this.marcaGps(v.x, v.z, TYPES[q.t].name));
      if (v !== G.dentro || !v) b(q.av ? `Arranjar, ${arranjo(q)} €` : 'Trazer', 'tel-act pri', () => { const t = manda(G, q); if (t) G.hud.toast(t); this.som('telTap'); this.desenha(); });
      r.append(cor, rc, acts); card.append(r); pad.append(card);
    }
    if (!G.garagem.length) { const s = G.shops.find(s => /miranda/i.test(s.name)); if (s) { const b = el('button', 'tel-act pri', 'Marcar o stand no GPS'); b.type = 'button'; b.addEventListener('click', () => this.marcaGps(s.x, s.z, 'MirandaCar')); pad.append(b); } }
    sc.append(pad); view.append(sc); this.elCorpo.append(view);
  }

  desenhaRadio() {
    const G = this.G;
    const view = el('div', 'tel-app-view');
    const stAtual = STATIONS[G.snd.st];
    view.append(this.cabecalho('Rádio', stAtual ? `${stAtual.name} · ${stAtual.desc}` : 'Desligado'));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    const swRow = el('div', 'tel-toggle-row');
    const stx = el('div');
    stx.append(el('b', '', 'Ouvir a pé (auscultadores)'), el('small', '', 'Toca a rádio escolhida mesmo fora do carro'));
    const sw = el('button', 'tel-sw' + (this.radioPe ? ' on' : ''));
    sw.type = 'button';
    sw.setAttribute('aria-pressed', String(this.radioPe));
    sw.addEventListener('click', () => {
      this.radioPe = !this.radioPe;
      if (this.radioPe && !STATIONS[G.snd.st]) G.snd.st = 0;
      this.som('telTap');
      this.desenha();
    });
    swRow.append(stx, sw);
    pad.append(swRow);

    pad.append(el('div', 'tel-sec-lbl', 'Estações de Campo Maior'));
    const tocando = (!!G.dentro && G.dentro.hp > 0) || this.radioPe;
    STATIONS.forEach((s, i) => {
      const ativo = G.snd.st === i;
      const b = el('button', 'tel-radio-item' + (ativo ? ' on' : ''));
      b.type = 'button';
      const info = el('div');
      info.append(el('b', '', s.name), el('small', '', s.desc));
      b.append(info);
      if (ativo && tocando) {
        const eq = el('span', 'tel-eq');
        eq.innerHTML = '<i></i><i></i><i></i>';
        b.append(eq);
      }
      b.addEventListener('click', () => {
        G.snd.st = i;
        if (!G.dentro) this.radioPe = true;
        this.som('telTap');
        this.desenha();
      });
      pad.append(b);
    });

    const off = el('button', 'tel-radio-item' + (!stAtual ? ' on' : ''));
    off.type = 'button';
    const oinfo = el('div');
    oinfo.append(el('b', '', 'Rádio desligado'), el('small', '', 'Silêncio'));
    off.append(oinfo);
    off.addEventListener('click', () => {
      G.snd.st = STATIONS.length;
      this.radioPe = false;
      this.som('telTap');
      this.desenha();
    });
    pad.append(off);

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }

  desenhaPerfil() {
    const G = this.G, O = G.online;
    const view = el('div', 'tel-app-view');
    view.append(this.cabecalho('Perfil', `${O.nome || 'Jogador'} · Versão ${versao(VERSAO)}`));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    const card = el('div', 'tel-card');
    const r = el('div', 'tel-row');
    const av = el('div', 'tel-av sala', iniciais(O.nome || 'J'));
    const rc = el('div', 'tel-row-c');
    rc.append(el('b', '', O.nome || 'Jogador'), el('small', '', `${G.hero === 'lidia' ? 'Lídia' : 'Nelo'} · ${O.sala ? `Sala ${O.sala.nome || O.sala.c.toUpperCase()}` : 'A jogar sozinho'}`));
    r.append(av, rc);
    card.append(r);
    if (O.sala) {
      const bConv = el('button', 'tel-act pri', `Partilhar sala (${O.sala.c.toUpperCase()})`);
      bConv.type = 'button';
      bConv.addEventListener('click', () => this.copiarConvite(bConv));
      card.append(bConv);
    }
    pad.append(card);

    const grid = el('div', 'tel-stat-grid');
    for (const [lbl, val] of [
      ['Dinheiro', G.money.toLocaleString('pt-PT') + ' €'],
      ['Sítios', `${G.found.size} / ${G.total}`],
      ['Missões', `${G.done.size} / ${START.length}`],
      ['Serviços', String(G.stats.jobs || 0)],
      ['Golos', String(G.golos || 0)],
      ['Distância', `${(G.stats.km || 0).toFixed(1)} km`],
    ]) {
      const s = el('div', 'tel-stat');
      s.append(el('span', '', lbl), el('b', '', val));
      grid.append(s);
    }
    pad.append(grid);

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }

  desenhaDefinicoes() {
    const view = el('div', 'tel-app-view');
    view.append(this.cabecalho('Definições', 'Personalizar o telemóvel'));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    const addSw = (titulo, desc, val, fn) => {
      const row = el('div', 'tel-toggle-row');
      const tx = el('div');
      tx.append(el('b', '', titulo), el('small', '', desc));
      const sw = el('button', 'tel-sw' + (val ? ' on' : ''));
      sw.type = 'button';
      sw.setAttribute('aria-pressed', String(!!val));
      sw.addEventListener('click', () => { fn(); this.guardaPrefs(); this.aplicaPrefs(); this.som('telTap'); this.desenha(); });
      row.append(tx, sw);
      pad.append(row);
    };

    addSw('Modo silencioso', 'Desliga o som das mensagens recebidas', this.prefs.silencioso, () => { this.prefs.silencioso = !this.prefs.silencioso; });
    addSw('Notificações no ecrã', 'Mostra aviso quando chegam mensagens', this.prefs.popups, () => { this.prefs.popups = !this.prefs.popups; });

    pad.append(el('div', 'tel-sec-lbl', 'Fundo de ecrã'));
    const bgs = el('div', 'tel-swatches');
    for (const [id, nome, grad] of FUNDOS) {
      const b = el('button', 'tel-bg-opt' + (this.prefs.bg === id ? ' on' : ''), nome);
      b.type = 'button';
      b.style.background = grad;
      b.addEventListener('click', () => {
        this.prefs.bg = id;
        this.guardaPrefs();
        this.aplicaPrefs();
        this.som('telTap');
        this.desenha();
      });
      bgs.append(b);
    }
    pad.append(bgs);

    pad.append(el('div', 'tel-sec-lbl', 'Cor das mensagens'));
    const acs = el('div', 'tel-ac-row');
    for (const [id, nome, grad] of DESTAQUES) {
      const b = el('button', 'tel-ac-opt' + (this.prefs.ac === id ? ' on' : ''));
      b.type = 'button';
      b.title = nome;
      b.setAttribute('aria-label', nome);
      b.style.background = grad;
      b.addEventListener('click', () => {
        this.prefs.ac = id;
        this.guardaPrefs();
        this.aplicaPrefs();
        this.som('telTap');
        this.desenha();
      });
      acs.append(b);
    }
    pad.append(acs);

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }
}
