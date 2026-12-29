// iPhone (iOS) do CMfixe:
// - Interface inspirada no iPhone (Dynamic Island, ecrã inicial iOS, Dock, iMessage, Telefone, Encontrar)
// - Troca de contactos (NameDrop) entre jogadores próximos na sala (tecla E ou pelo iPhone)
// - Telefone (voz WebRTC), Mensagens e Encontrar (localização) funcionam exclusivamente com contactos cujo número já foi trocado
import { $ } from './hud.js';
import { STATIONS } from './audio.js';
import { START } from './missions.js';
import { texto, naPagina } from './rede.js';
import { VERSAO, versao } from './versao.js';
import { clamp, dist } from './util.js';
import { TYPES } from './vehicles.js';
import { manda, naRua, arranjo } from './garagem.js';

const STORAGE = 'cmfixe-tel';
const NUM_STORAGE = 'cmfixe-num';
const MAX_MSGS = 120;
export const PROX_TROCA = 6;       // metros para trocar contacto pelo telemóvel (NameDrop)
export const PROX_RUA = 3.5;       // metros para o aviso "E: trocar contacto" na rua
const PROX_REDE = 10;              // margem de rede ao validar pedido recebido
const RTC_CFG = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
    { urls: ['stun:stun.cloudflare.com:3478'] },
  ],
};

const EMOJIS = ['👋', '😂', '🔥', '😎', '🚗', '👍', '❤️', '💀'];
const RAPIDAS = ['Onde estás?', 'Vem ter comigo!', 'Vamos dar uma volta?', 'Já aí vou!'];
const FUNDOS = [
  ['ios', 'Azul iOS', 'linear-gradient(135deg,#0d1b36,#2874ff,#32ade6)'],
  ['titanio', 'Titânio Pôr do Sol', 'linear-gradient(135deg,#1d1620,#ff375f,#ff9f0a)'],
  ['castelo', 'Noite no Castelo', 'linear-gradient(135deg,#0c1526,#243857,#8f6b32)'],
  ['planicie', 'Planície Aurora', 'linear-gradient(135deg,#091b1a,#16453f,#30d158)'],
];
const DESTAQUES = [
  ['azul', 'Azul iMessage', 'linear-gradient(135deg,#409cff,#0a84ff)'],
  ['verde', 'Verde SMS', 'linear-gradient(135deg,#5ef278,#30d158)'],
  ['roxo', 'Roxo', 'linear-gradient(135deg,#bf5af2,#9d4edd)'],
  ['ocre', 'Laranja', 'linear-gradient(135deg,#ff9f0a,#ff6b2b)'],
];
const TECLAS = [
  ['1', ''], ['2', 'ABC'], ['3', 'DEF'],
  ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'],
  ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'],
  ['*', ''], ['0', '+'], ['#', ''],
];
const BIA_NUM = '268 680 100';
const BIA_RESPOSTAS = [
  'Ai filho, cá vamos andando. Se precisares de alguma coisa já sabes onde moro!',
  'Olha que está um belo dia para passear pela Avenida.',
  'Passa no Ti Pereira antes que acabe o pão quente!',
  'A vila hoje está animada. Vê lá se não fazes asneiras à frente da Guarda.',
  'Quando estiveres perto de alguém na sala podes trocar contactos para ligares por aqui!',
];

const IC = {
  tel: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10 5h4M10.5 18.5h3"/></svg>',
  fone: '<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  desl: '<svg viewBox="0 0 24 24"><path d="M22 15.5c-2.8-2.6-6.2-4-10-4s-7.2 1.4-10 4l2.4 2.8a1.5 1.5 0 0 0 2 .2l2.2-1.5a1.5 1.5 0 0 0 .6-1.2v-1.2c1.8-.4 3.8-.4 5.6 0v1.2c0 .5.2.9.6 1.2l2.2 1.5a1.5 1.5 0 0 0 2-.2z"/></svg>',
  msg: '<svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.8 8.8 0 0 1-3.8-.9L3 21l1.9-5.3A8.5 8.5 0 1 1 21 11.5z"/></svg>',
  con: '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  enc: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  car: '<svg viewBox="0 0 24 24"><path d="M4 16.500v-4l2-5.200A2 2 0 0 1 7.900 6h8.200a2 2 0 0 1 1.900 1.300l2 5.200v4zM4 12.500h16M5.500 16.500V19M18.500 16.500V19"/><path d="M7.500 14.500h.01M16.500 14.500h.01"/></svg>',
  gps: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 1 1 13 0c0 5.3-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  seta: '<svg viewBox="0 0 24 24"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>',
  rad: '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  per: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/></svg>',
  def: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9c.2.7.8 1.1 1.5 1.1H21a2 2 0 1 1 0 4h-.1c-.7 0-1.3.4-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2M9 10h.01M15 10h.01"/></svg>',
  sil: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-9.3-5M6 8c0 7-3 9-3 9h14M13.7 21a2 2 0 0 1-3.4 0M2 2l20 20"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 19v3M8 22h8"/></svg>',
  micOff: '<svg viewBox="0 0 24 24"><path d="M2 2l20 20M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.7-1.3M5 10v1a7 7 0 0 0 11.9 5M12 19v3M8 22h8"/></svg>',
  som: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 15a7 7 0 0 0 14 0"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="1.5" fill="currentColor"/><circle cx="12" cy="6" r="1.5" fill="currentColor"/><circle cx="18" cy="6" r="1.5" fill="currentColor"/><circle cx="6" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="18" cy="12" r="1.5" fill="currentColor"/><circle cx="6" cy="18" r="1.5" fill="currentColor"/><circle cx="12" cy="18" r="1.5" fill="currentColor"/><circle cx="18" cy="18" r="1.5" fill="currentColor"/></svg>',
  del: '<svg viewBox="0 0 24 24"><path d="M21 6H9l-6 6 6 6h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zM18 9l-6 6M12 9l6 6"/></svg>',
  sala: '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
};

const iniciais = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase() || '?';
const horaJogo = c => `${String(Math.floor(c)).padStart(2, '0')}:${String(Math.floor((c % 1) * 60)).padStart(2, '0')}`;
const fmtDur = seg => `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(Math.floor(seg % 60)).padStart(2, '0')}`;
const limpaNum = v => typeof v === 'string' ? v.replace(/[^\d]/g, '').slice(0, 9) : '';
const fmtNum = v => { const d = limpaNum(v); return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : (d || '910 000 000'); };
const num = v => typeof v === 'number' && isFinite(v);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

function geraNumero() {
  try {
    const g = localStorage.getItem(NUM_STORAGE);
    if (g && limpaNum(g).length === 9) return fmtNum(g);
  } catch { }
  const pref = ['91', '92', '93', '96'][Math.floor(Math.random() * 4)];
  const b = new Uint32Array(1);
  if (crypto?.getRandomValues) crypto.getRandomValues(b);
  else b[0] = Math.floor(Math.random() * 1e9);
  const resto = String(1000000 + (b[0] % 9000000));
  const n = fmtNum(pref + resto);
  try { localStorage.setItem(NUM_STORAGE, n); } catch { }
  return n;
}

export class Telemovel {
  constructor(G) {
    this.G = G;
    this.aberto = false;
    this.ecra = 'home';       // 'home'|'telefone'|'mensagens'|'chat'|'contactos'|'encontrar'|'gps'|'radio'|'perfil'|'definicoes'
    this.telTab = 'contactos';// 'contactos'|'recentes'|'teclado'
    this.dial = '';
    this.chatId = null;
    this.extras = false;
    this.radioPe = false;
    this.meuNumero = geraNumero();

    // Mensagens
    this.seq = 0;
    this.vistas = new Set();
    this.taxa = new Map();
    this.taxaVoz = new Map();
    this.escrevendo = new Map();
    this.ultimoEsc = 0;
    this.convs = new Map();

    // Contactos trocados na gameplay (peerId -> { id, nome, num, cor })
    this.contactos = new Map();
    this.pedidosEnv = new Map();  // peerId -> timestamp
    this.pedidosRec = new Map();  // peerId -> { id, nome, num, cor, t }
    this.dropAtual = null;        // peerId a mostrar na folha NameDrop

    // Chamadas 1-para-1 (somente para quem temos número) com ligação WebRTC dedicada
    this.chamada = null;          // { id, peerId, nome, num, cor, estado: 'chama'|'recebe'|'ativa', dir: 'sai'|'ent', inicio, muda, alto, micOk, micErro, vozEst, remOk, somBloq, npc }
    this.minimizada = false;      // chamada ativa minimizada na Dynamic Island
    this.recentes = [];           // histórico de chamadas
    this.pc = null;               // RTCPeerConnection dedicada à voz da chamada ativa
    this.iceFila = [];            // candidatos ICE recebidos antes do remoteDescription
    this.micProm = null;          // promessa ativa de getUserMedia
    this.streamLocal = null;
    this.streamRemoto = null;
    this.audioRem = null;
    this.toqueInt = null;
    this.callTimeout = null;

    // Partilha de localização (Encontrar / Find My) — apenas entre contactos guardados
    this.partilhaTodos = false;   // partilhar a minha posição com todos os contactos guardados
    this.partilhaCom = new Set(); // peerIds (contactos) específicos com quem partilho a minha posição
    this.locRecebida = new Set(); // peerIds (contactos) que partilharam a localização comigo

    // Notificações & preferências
    this.notifT = 0;
    this.inBannerT = 0;
    this.ilhaT = 0;
    this.notifAlvo = null;
    this.inBannerAlvo = null;
    this.proxKey = '';
    this.prefs = this.lePrefs();

    this.iniciaConversasBase();
    this.montaDom();
    this.aplicaPrefs();
    this.desenha();
  }

  lePrefs() {
    const base = { bg: 'ios', ac: 'azul', silencioso: false, popups: true };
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

  guardaPrefs() { try { localStorage.setItem(STORAGE, JSON.stringify(this.prefs)); } catch { } }

  aplicaPrefs() {
    if (!this.raiz) return;
    this.raiz.dataset.bg = this.prefs.bg;
    this.raiz.dataset.ac = this.prefs.ac;
    if (this.elSil) this.elSil.hidden = !this.prefs.silencioso;
  }

  iniciaConversasBase() {
    if (!this.convs.has('npc:bia')) {
      this.convs.set('npc:bia', {
        id: 'npc:bia',
        tipo: 'npc',
        nome: 'Dona Bia',
        cor: '#ff9f0a',
        online: true,
        naoLidas: 0,
        ult: 1,
        msgs: [{
          id: 'bia-0',
          meu: false,
          de: 'npc:bia',
          nome: 'Dona Bia',
          cor: '#ff9f0a',
          t: `Vizinho, o teu iPhone novo (${this.meuNumero}) já está pronto! Quando encontrares outros jogadores na sala, aproxima-te para trocar contactos — só depois aparecem nas Mensagens, Telefone e Encontrar.`,
          hora: '09:00',
          ts: 1,
        }],
      });
    }
  }

  garanteGrupo() {
    const s = this.G.online.sala;
    if (!s) return null;
    let c = this.convs.get('grupo');
    if (!c) {
      c = {
        id: 'grupo',
        tipo: 'grupo',
        nome: 'Grupo dos Contactos',
        cor: '#0a84ff',
        online: !!this.G.online.lig,
        naoLidas: 0,
        ult: Date.now(),
        msgs: [{
          id: 'sys-grupo-' + s.c,
          sys: true,
          t: 'Mensagens enviadas aqui chegam apenas aos jogadores da sala de quem já tens o número.',
        }],
      };
      this.convs.set('grupo', c);
    } else {
      c.online = !!this.G.online.lig;
    }
    return c;
  }

  garantePrivada(peerId, nome, cor, online = true) {
    let c = this.convs.get(peerId);
    const o = this.G.online.map.get(peerId);
    const ct = this.contactos.get(peerId);
    const n = o?.tag || ct?.nome || nome || c?.nome || 'Jogador';
    const cr = o?.cor || ct?.cor || cor || c?.cor || '#0a84ff';
    if (!c) {
      c = { id: peerId, tipo: 'priv', nome: n, cor: cr, online: !!o || online, naoLidas: 0, ult: Date.now(), msgs: [] };
      this.convs.set(peerId, c);
    } else {
      c.nome = n;
      c.cor = cr;
      c.online = !!o || online;
    }
    return c;
  }

  // ---------- Contactos, Proximidade (NameDrop) e Localização (Encontrar)
  temContacto(peerId) { return this.contactos.has(peerId); }
  pedidoDe(peerId) { return this.pedidosRec.has(peerId); }
  pedidoPara(peerId) {
    const t = this.pedidosEnv.get(peerId);
    if (!t) return false;
    if (performance.now() - t > 30000) { this.pedidosEnv.delete(peerId); return false; }
    return true;
  }

  // Jogadores fisicamente próximos que ainda não estão nos contactos
  jogadoresPerto(raio = PROX_TROCA) {
    const f = this.G.focus();
    const res = [];
    for (const o of this.G.online.list) {
      if (Math.abs(o.y - f.y) > 2.4) continue;
      const d = dist(o, f);
      if (d <= raio) res.push({ o, d });
    }
    res.sort((a, b) => a.d - b.d);
    return res;
  }

  // Interação direta na rua (chamada por game.js interact)
  interagePerto(E) {
    const perto = this.jogadoresPerto(PROX_RUA).find(q => !this.temContacto(q.o.idR));
    if (!perto) return '';
    const { o } = perto;
    if (this.pedidoDe(o.idR)) {
      if (E) this.aceitaContacto(o.idR);
      return `E: aceitar contacto de ${o.tag}`;
    }
    if (this.pedidoPara(o.idR)) {
      return `Pedido de contacto enviado para ${o.tag}…`;
    }
    if (E) this.pedeContacto(o.idR);
    return `E: trocar contacto com ${o.tag}`;
  }

  pedeContacto(peerId) {
    const O = this.G.online, o = O.map.get(peerId);
    if (!O.lig || !o) { this.G.hud.toast('Esse jogador não está na sala.', 'bad'); return; }
    if (this.temContacto(peerId)) { this.G.hud.toast(`Já tens o número de ${o.tag}.`); return; }
    if (dist(o, this.G.focus()) > PROX_TROCA + 1.5) {
      this.G.hud.toast(`Aproxima-te mais de ${o.tag} para trocar contactos.`, 'bad');
      return;
    }
    // Se o outro já nos enviou pedido, aceita logo automaticamente
    if (this.pedidosRec.has(peerId)) {
      this.aceitaContacto(peerId);
      return;
    }
    this.pedidosEnv.set(peerId, performance.now());
    O.enviaTel(peerId, { k: 'cnt', ac: 'pede', num: this.meuNumero, n: O.nome });
    this.som('telTap');
    this.G.hud.toast(`Pedido de contacto enviado para ${o.tag}.`, 'good');
    if (this.aberto) this.desenha(true);
  }

  aceitaContacto(peerId) {
    const ped = this.pedidosRec.get(peerId);
    const O = this.G.online, o = O.map.get(peerId);
    if (!ped && !o) return;
    const nome = o?.tag || ped?.nome || 'Jogador';
    const numero = fmtNum(ped?.num || '');
    const cor = o?.cor || ped?.cor || '#0a84ff';
    this.contactos.set(peerId, { id: peerId, nome, num: numero, cor });
    const conv = this.garantePrivada(peerId, nome, cor, !!o);
    if (!conv.msgs.length) {
      this.poeMsg(conv, { id: 'sys-cnt-' + peerId, sys: true, t: `Contacto guardado (${numero}). Já podem trocar mensagens, ligar e partilhar localização.` });
    }
    this.pedidosRec.delete(peerId);
    this.pedidosEnv.delete(peerId);
    if (this.dropAtual === peerId) this.dropAtual = null;
    if (O.lig && o) {
      O.enviaTel(peerId, { k: 'cnt', ac: 'aceita', num: this.meuNumero, n: O.nome });
      if (this.partilhaTodos) O.enviaTel(peerId, { k: 'loc', on: 1, modo: 'priv', sil: 1 });
    }
    this.escondeNotif();
    this.som('telDrop');
    this.G.hud.toast(`Contacto guardado: ${nome} (${numero})`, 'good');
    this.atualizaBadges();
    if (this.aberto) this.desenha(true);
  }

  recusaContacto(peerId) {
    const O = this.G.online;
    this.pedidosRec.delete(peerId);
    if (this.dropAtual === peerId) this.dropAtual = null;
    if (O.lig && O.map.has(peerId)) {
      O.enviaTel(peerId, { k: 'cnt', ac: 'recusa', n: O.nome });
    }
    this.escondeNotif();
    this.som('telTap');
    this.atualizaBadges();
    if (this.aberto) this.desenha(true);
  }

  // Este jogador (já nos contactos) partilhou a sua localização comigo?
  veLocalizacao(peerId) {
    if (!this.temContacto(peerId)) return false;
    if (!this.G.online.map.has(peerId)) return false;
    return this.locRecebida.has(peerId);
  }

  estaAPartilharLoc() {
    return this.partilhaTodos || this.partilhaCom.size > 0;
  }

  togglePartilhaTodos() {
    const O = this.G.online;
    if (!O.lig) { this.G.hud.toast('Entra numa sala para partilhar a tua localização.', 'bad'); return; }
    if (this.contactos.size === 0) {
      this.G.hud.toast('Troca contactos primeiro para poderes partilhar a tua localização.', 'bad');
      return;
    }
    this.partilhaTodos = !this.partilhaTodos;
    for (const id of this.contactos.keys()) {
      if (!O.map.has(id)) continue;
      if (this.partilhaTodos) O.enviaTel(id, { k: 'loc', on: 1, modo: 'priv' });
      else if (!this.partilhaCom.has(id)) O.enviaTel(id, { k: 'loc', on: 0, modo: 'priv' });
    }
    this.som('telLoc');
    this.G.hud.toast(this.partilhaTodos ? 'A partilhar localização com os teus contactos.' : 'Deixaste de partilhar com todos os contactos.', this.partilhaTodos ? 'good' : '');
    this.atualizaEstadoTopo();
    if (this.aberto) this.desenha(true);
  }

  togglePartilhaCom(peerId) {
    const O = this.G.online, o = O.map.get(peerId);
    if (!O.lig || !o) return;
    if (!this.temContacto(peerId)) {
      this.G.hud.toast('Só podes partilhar localização com jogadores de quem tenhas o número.', 'bad');
      return;
    }
    const ativa = !this.partilhaCom.has(peerId);
    if (ativa) this.partilhaCom.add(peerId);
    else this.partilhaCom.delete(peerId);
    O.enviaTel(peerId, { k: 'loc', on: ativa ? 1 : 0, modo: 'priv' });
    this.som('telLoc');
    this.G.hud.toast(ativa ? `A partilhar localização com ${o.tag}.` : `Deixaste de partilhar localização com ${o.tag}.`, ativa ? 'good' : '');
    this.atualizaEstadoTopo();
    if (this.aberto) this.desenha(true);
  }

  paraTodaPartilha() {
    const O = this.G.online;
    const enviar = new Set(this.partilhaCom);
    if (this.partilhaTodos) {
      for (const id of this.contactos.keys()) enviar.add(id);
    }
    this.partilhaTodos = false;
    this.partilhaCom.clear();
    for (const id of enviar) {
      if (O.map.has(id)) O.enviaTel(id, { k: 'loc', on: 0, modo: 'priv' });
    }
    this.som('telTap');
    this.G.hud.toast('Partilha de localização desativada.');
    this.atualizaEstadoTopo();
    if (this.aberto) this.desenha(true);
  }

  // ---------- Chamadas 1-para-1 (Telefone + Voz WebRTC dedicada)
  emChamadaAtiva() {
    return !!this.chamada && this.chamada.estado === 'ativa' && !this.chamada.npc;
  }

  garanteAudioRem() {
    if (!this.audioRem) {
      const a = document.createElement('audio');
      a.autoplay = true;
      a.playsInline = true;
      a.muted = false;
      a.setAttribute('playsinline', '');
      a.style.display = 'none';
      document.body.append(a);
      this.audioRem = a;
    }
    return this.audioRem;
  }

  atualizaVolChamada() {
    if (!this.audioRem) return;
    const base = this.G.snd.vol ?? .8;
    this.audioRem.volume = clamp(base * (this.chamada?.alto ? 1 : .5), 0, 1);
  }

  atualizaTextoVozDom() {
    const elMic = $('tel-call-mic');
    if (elMic && this.chamada?.estado === 'ativa') elMic.textContent = this.textoEstadoVoz();
  }

  textoEstadoVoz() {
    const ch = this.chamada;
    if (!ch) return '';
    if (ch.npc) return 'Correio de voz · Campo Maior';
    if ((this.G.snd.vol ?? .8) <= 0.001) return 'Volume do jogo a 0% (aumenta no menu Esc)';
    if (ch.somBloq) return 'Som bloqueado pelo browser — carrega abaixo';
    if (ch.vozEst && ch.vozEst !== 'Voz ligada') {
      return ch.micErro ? `${ch.vozEst} · ${ch.micErro}` : ch.vozEst;
    }
    if (!ch.micOk) return ch.micErro ? `Só a ouvir (${ch.micErro})` : 'Só a ouvir (sem microfone)';
    if (ch.muda) return 'Microfone silenciado';
    return ch.remOk ? 'Voz ligada · microfone ativo' : 'Microfone ativo · a aguardar áudio';
  }

  async preparaMic(callId) {
    if (this.streamLocal) {
      const ativas = this.streamLocal.getAudioTracks().filter(t => t.readyState === 'live');
      if (ativas.length) {
        if (this.chamada?.id === callId) {
          this.chamada.micOk = true;
          this.chamada.micErro = '';
          for (const tr of ativas) tr.enabled = !this.chamada.muda;
        }
        return this.streamLocal;
      }
      this.streamLocal = null;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      if (this.chamada?.id === callId) {
        this.chamada.micOk = false;
        this.chamada.micErro = !window.isSecureContext ? 'usa localhost ou HTTPS p/ mic' : 'microfone indisponível';
        this.G.hud.toast(!window.isSecureContext
          ? 'Sem microfone: abre o jogo por localhost ou HTTPS para falar nas chamadas.'
          : 'Microfone indisponível neste dispositivo (vais apenas ouvir).', 'bad');
        this.atualizaTextoVozDom();
      }
      return null;
    }
    try {
      const st = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (!this.chamada || this.chamada.id !== callId) {
        st.getTracks().forEach(t => t.stop());
        return null;
      }
      this.streamLocal = st;
      this.chamada.micOk = true;
      this.chamada.micErro = '';
      for (const tr of st.getAudioTracks()) tr.enabled = !this.chamada.muda;
      if (this.aberto) this.desenha();
      return st;
    } catch (e) {
      if (this.chamada?.id === callId) {
        this.chamada.micOk = false;
        const n = e?.name || '';
        this.chamada.micErro = n === 'NotAllowedError' || n === 'PermissionDeniedError'
          ? 'microfone recusado'
          : n === 'NotFoundError' || n === 'DevicesNotFoundError'
            ? 'sem microfone'
            : n === 'NotReadableError'
              ? 'microfone ocupado'
              : 'erro no microfone';
        this.G.hud.toast(`Chamada sem microfone (${this.chamada.micErro}) — vais continuar a ouvir o outro jogador.`);
        if (this.aberto) this.desenha();
      }
      return null;
    }
  }

  criaPc(callId, peerId) {
    if (this.pc) {
      try { this.pc.onicecandidate = this.pc.ontrack = this.pc.onconnectionstatechange = this.pc.oniceconnectionstatechange = null; this.pc.close(); } catch { }
      this.pc = null;
    }
    const pc = new RTCPeerConnection(RTC_CFG);
    this.pc = pc;

    pc.onicecandidate = e => {
      if (!e.candidate || !this.chamada || this.chamada.id !== callId || this.pc !== pc) return;
      this.G.online.enviaTel(peerId, { k: 'call', ac: 'ice', id: callId, cand: e.candidate.toJSON() });
    };

    pc.ontrack = e => {
      if (!this.chamada || this.chamada.id !== callId || this.pc !== pc) return;
      const st = (e.streams && e.streams[0]) || new MediaStream([e.track]);
      this.streamRemoto = st;
      e.track.onunmute = () => {
        if (!this.chamada || this.chamada.id !== callId) return;
        this.chamada.remOk = true;
        this.tentaTocarAudioRem();
        this.atualizaTextoVozDom();
      };
      if (!e.track.muted) this.chamada.remOk = true;
      this.ligaAudioRemoto(st, callId);
    };

    const atualizaEst = () => {
      if (!this.chamada || this.chamada.id !== callId || this.pc !== pc) return;
      const cs = pc.connectionState || pc.iceConnectionState;
      if (cs === 'connected' || cs === 'completed') {
        this.chamada.vozEst = 'Voz ligada';
        this.tentaTocarAudioRem();
      } else if (cs === 'connecting' || cs === 'checking' || cs === 'new') {
        this.chamada.vozEst = 'A ligar voz…';
      } else if (cs === 'disconnected') {
        this.chamada.vozEst = 'A reconectar voz…';
      } else if (cs === 'failed') {
        this.chamada.vozEst = 'Falha na ligação de voz';
        if (this.aberto) this.desenha();
      }
      this.atualizaTextoVozDom();
    };
    pc.onconnectionstatechange = atualizaEst;
    pc.oniceconnectionstatechange = atualizaEst;
    return pc;
  }

  async esvaziaIce(pc, callId) {
    while (this.iceFila.length) {
      if (!this.chamada || this.chamada.id !== callId || this.pc !== pc || !pc.remoteDescription) return;
      const cand = this.iceFila.shift();
      try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch { }
    }
  }

  async iniciaVozOferta(callId, peerId) {
    if (!this.G.online.lig?.msg || !window.RTCPeerConnection) {
      if (this.chamada?.id === callId) {
        this.chamada.vozEst = 'Voz indisponível neste modo';
        this.atualizaTextoVozDom();
      }
      return;
    }
    if (this.chamada?.id === callId) {
      this.chamada.vozEst = 'A ligar voz…';
      this.atualizaTextoVozDom();
    }
    const st = await (this.micProm || this.preparaMic(callId));
    if (!this.chamada || this.chamada.id !== callId || this.chamada.estado !== 'ativa') return;

    const pc = this.criaPc(callId, peerId);
    const tr = st?.getAudioTracks?.()[0];
    if (tr) {
      tr.enabled = !this.chamada.muda;
      pc.addTrack(tr, st);
    } else {
      // Mesmo sem microfone, negocia receção de áudio para ouvir o outro jogador
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    try {
      const offer = await pc.createOffer();
      if (!this.chamada || this.chamada.id !== callId || this.pc !== pc) return;
      await pc.setLocalDescription(offer);
      this.G.online.enviaTel(peerId, { k: 'call', ac: 'sdp', id: callId, tipo: offer.type, sdp: offer.sdp });
    } catch {
      if (this.chamada?.id === callId) {
        this.chamada.vozEst = 'Erro ao iniciar voz';
        this.atualizaTextoVozDom();
      }
    }
  }

  async recebeSdp(peerId, d) {
    const ch = this.chamada;
    if (!ch || ch.peerId !== peerId || ch.npc) return;
    if (d.id && d.id !== ch.id) return;
    const callId = ch.id;
    const tipo = d.tipo === 'offer' || d.tipo === 'answer' ? d.tipo : '';
    if (!tipo || typeof d.sdp !== 'string' || !d.sdp) return;

    try {
      if (tipo === 'offer') {
        ch.vozEst = 'A ligar voz…';
        this.atualizaTextoVozDom();
        const st = await (this.micProm || this.preparaMic(callId));
        if (!this.chamada || this.chamada.id !== callId) return;
        const pc = this.pc || this.criaPc(callId, peerId);
        await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        if (!this.chamada || this.chamada.id !== callId || this.pc !== pc) return;

        const trLocal = st?.getAudioTracks?.()[0];
        const trAudio = pc.getTransceivers().find(t => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio');
        if (trLocal) {
          trLocal.enabled = !this.chamada.muda;
          if (trAudio) {
            await trAudio.sender.replaceTrack(trLocal);
            try { trAudio.sender.setStreams?.(st); } catch { }
            trAudio.direction = 'sendrecv';
          } else {
            pc.addTrack(trLocal, st);
          }
        } else if (trAudio) {
          trAudio.direction = 'recvonly';
        }

        await this.esvaziaIce(pc, callId);
        const answer = await pc.createAnswer();
        if (!this.chamada || this.chamada.id !== callId || this.pc !== pc) return;
        await pc.setLocalDescription(answer);
        this.G.online.enviaTel(peerId, { k: 'call', ac: 'sdp', id: callId, tipo: answer.type, sdp: answer.sdp });
      } else if (tipo === 'answer') {
        const pc = this.pc;
        if (!pc || pc.signalingState !== 'have-local-offer') return;
        await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp });
        if (!this.chamada || this.chamada.id !== callId || this.pc !== pc) return;
        await this.esvaziaIce(pc, callId);
      }
    } catch {
      if (this.chamada?.id === callId) {
        this.chamada.vozEst = 'Erro na ligação de voz';
        this.atualizaTextoVozDom();
      }
    }
  }

  recebeIce(peerId, d) {
    const ch = this.chamada;
    if (!ch || ch.peerId !== peerId || ch.npc) return;
    if (d.id && d.id !== ch.id) return;
    if (!d.cand || typeof d.cand !== 'object') return;
    if (this.pc && this.pc.remoteDescription) {
      this.pc.addIceCandidate(new RTCIceCandidate(d.cand)).catch(() => { });
    } else if (this.iceFila.length < 100) {
      this.iceFila.push(d.cand);
    }
  }

  ligaAudioRemoto(st, callId) {
    if (!this.chamada || this.chamada.id !== callId) return;
    const a = this.garanteAudioRem();
    if (a.srcObject !== st) a.srcObject = st;
    a.muted = false;
    this.atualizaVolChamada();
    this.tentaTocarAudioRem();
  }

  tentaTocarAudioRem() {
    const a = this.audioRem;
    if (!a || !a.srcObject || !this.chamada) return;
    a.muted = false;
    this.atualizaVolChamada();
    const p = a.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (this.chamada?.somBloq) {
          this.chamada.somBloq = false;
          if (this.aberto) this.desenha();
        }
      }).catch(() => {
        if (this.chamada && !this.chamada.somBloq) {
          this.chamada.somBloq = true;
          if (this.aberto) this.desenha();
        }
      });
    }
  }

  async tentaMicNovamente() {
    const ch = this.chamada;
    if (!ch || ch.npc || ch.estado !== 'ativa') return;
    const callId = ch.id;
    this.micProm = this.preparaMic(callId);
    const st = await this.micProm;
    if (!st || !this.chamada || this.chamada.id !== callId) return;
    const tr = st.getAudioTracks()[0];
    if (!tr || !this.pc) return;
    tr.enabled = !ch.muda;
    const trAudio = this.pc.getTransceivers().find(t => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio');
    if (trAudio) {
      await trAudio.sender.replaceTrack(tr);
      try { trAudio.sender.setStreams?.(st); } catch { }
      if (trAudio.direction !== 'sendrecv') {
        trAudio.direction = 'sendrecv';
        try {
          const offer = await this.pc.createOffer();
          if (!this.chamada || this.chamada.id !== callId || !this.pc) return;
          await this.pc.setLocalDescription(offer);
          this.G.online.enviaTel(ch.peerId, { k: 'call', ac: 'sdp', id: callId, tipo: offer.type, sdp: offer.sdp });
        } catch { }
      }
    }
    this.atualizaTextoVozDom();
    if (this.aberto) this.desenha();
  }

  reconectaVoz() {
    const ch = this.chamada;
    if (!ch || ch.npc || ch.estado !== 'ativa') return;
    ch.vozEst = 'A reconectar voz…';
    this.iceFila.length = 0;
    if (this.pc) {
      try { this.pc.onicecandidate = this.pc.ontrack = this.pc.onconnectionstatechange = this.pc.oniceconnectionstatechange = null; this.pc.close(); } catch { }
      this.pc = null;
    }
    if (ch.dir === 'sai') {
      this.iniciaVozOferta(ch.id, ch.peerId);
    } else {
      this.G.online.enviaTel(ch.peerId, { k: 'call', ac: 'reneg', id: ch.id });
    }
    if (this.aberto) this.desenha();
  }

  ligarPara(peerId) {
    if (this.chamada) {
      this.G.hud.toast('Já estás numa chamada.', 'bad');
      return;
    }

    // Chamada local para a Dona Bia (para testar o ecrã de chamada a solo)
    if (peerId === 'npc:bia') {
      const id = this.novoId();
      this.chamada = { id, peerId: 'npc:bia', nome: 'Dona Bia', num: BIA_NUM, cor: '#ff9f0a', estado: 'chama', dir: 'sai', inicio: 0, muda: false, alto: true, micOk: false, micErro: '', vozEst: '', remOk: false, somBloq: false, npc: true };
      this.minimizada = false;
      this.iniciaToque('telChama', 3000);
      this.desenha();
      this.callTimeout = setTimeout(() => {
        if (!this.chamada || this.chamada.id !== id) return;
        this.paraToque();
        this.chamada.estado = 'ativa';
        this.chamada.inicio = performance.now();
        this.som('telAtende');
        this.G.hud.toast('Dona Bia: "Estou? Olá vizinho! Se precisares aparece à porta!"', 'good');
        this.desenha();
      }, 2400);
      return;
    }

    const O = this.G.online, o = O.map.get(peerId), ct = this.contactos.get(peerId);
    if (!O.lig || !o) {
      this.G.hud.toast('Esse jogador não está online na sala.', 'bad');
      return;
    }
    if (!ct) {
      this.G.hud.toast(`Não tens o número de ${o.tag}. Aproxima-te para trocar contactos.`, 'bad');
      return;
    }

    const callId = this.novoId();
    this.chamada = {
      id: callId,
      peerId,
      nome: o.tag || ct.nome,
      num: ct.num,
      cor: o.cor || ct.cor || '#0a84ff',
      estado: 'chama',
      dir: 'sai',
      inicio: 0,
      muda: false,
      alto: true,
      micOk: false,
      micErro: '',
      vozEst: 'A chamar…',
      remOk: false,
      somBloq: false,
      npc: false,
    };
    this.minimizada = false;
    this.garanteAudioRem();
    this.G.snd.c?.resume?.().catch?.(() => { });
    // Pede logo o microfone dentro do clique do utilizador para evitar bloqueios e atrasos
    this.micProm = this.preparaMic(callId);
    O.enviaTel(peerId, { k: 'call', ac: 'chama', id: callId, num: this.meuNumero, n: O.nome });
    this.iniciaToque('telChama', 3400);
    this.callTimeout = setTimeout(() => {
      if (this.chamada?.id === callId && this.chamada.estado === 'chama') {
        O.enviaTel(peerId, { k: 'call', ac: 'desliga', id: callId });
        this.terminaChamada('Sem resposta', false);
      }
    }, 28000);
    this.atualizaEstadoChamadaHud();
    this.desenha();
  }

  atenderChamada() {
    const ch = this.chamada;
    if (!ch || ch.estado !== 'recebe') return;
    this.paraToque();
    clearTimeout(this.callTimeout);
    ch.estado = 'ativa';
    ch.inicio = performance.now();
    ch.vozEst = 'A preparar voz…';
    this.minimizada = false;
    this.escondeNotif();
    this.garanteAudioRem();
    this.G.snd.c?.resume?.().catch?.(() => { });
    this.micProm = this.preparaMic(ch.id);
    this.G.online.enviaTel(ch.peerId, { k: 'call', ac: 'atende', id: ch.id });
    this.som('telAtende');
    this.atualizaEstadoChamadaHud();
    if (!this.aberto) this.abre();
    else this.desenha();
  }

  desligarChamada(notificaPeer = true) {
    const ch = this.chamada;
    if (!ch) return;
    if (notificaPeer && !ch.npc && this.G.online.lig) {
      const ac = ch.estado === 'recebe' ? 'recusa' : 'desliga';
      this.G.online.enviaTel(ch.peerId, { k: 'call', ac, id: ch.id });
    }
    const mot = ch.estado === 'recebe' ? 'Recusada' : ch.estado === 'ativa' ? 'Terminada' : 'Cancelada';
    this.terminaChamada(mot, false);
  }

  terminaChamada(motivo = '', silencioso = false) {
    const ch = this.chamada;
    if (!ch) return;
    this.paraToque();
    clearTimeout(this.callTimeout);
    const dur = ch.estado === 'ativa' && ch.inicio ? Math.max(1, Math.round((performance.now() - ch.inicio) / 1000)) : 0;
    this.recentes.unshift({
      peerId: ch.peerId,
      nome: ch.nome,
      num: ch.num,
      cor: ch.cor,
      dir: ch.dir,
      estado: dur > 0 ? fmtDur(dur) : (motivo || 'Perdida'),
      perdida: ch.dir === 'ent' && dur === 0 && motivo !== 'Recusada',
      hora: horaJogo(this.G.clock),
    });
    if (this.recentes.length > 30) this.recentes.length = 30;

    this.paraAudioChamada(ch.peerId);
    this.chamada = null;
    this.minimizada = false;
    this.escondeNotif();
    if (!silencioso) this.som('telFim');
    if (motivo && motivo !== 'Terminada' && motivo !== 'Cancelada' && motivo !== 'Recusada') {
      this.G.hud.toast(`${ch.nome}: ${motivo}`);
    }
    this.atualizaEstadoChamadaHud();
    if (this.aberto) this.desenha();
  }

  recebeStream(peerId, st) {
    // Fallback caso venha stream externo e não exista ligação WebRTC dedicada
    if (this.pc || !this.chamada || this.chamada.peerId !== peerId || this.chamada.estado !== 'ativa') return;
    this.streamRemoto = st;
    this.ligaAudioRemoto(st, this.chamada.id);
  }

  paraAudioChamada(peerId) {
    this.iceFila.length = 0;
    this.micProm = null;
    if (this.pc) {
      try {
        this.pc.onicecandidate = this.pc.ontrack = this.pc.onconnectionstatechange = this.pc.oniceconnectionstatechange = null;
        this.pc.close();
      } catch { }
      this.pc = null;
    }
    if (this.streamLocal) {
      try { this.G.online.lig?.removeStream?.(this.streamLocal, peerId); } catch { }
      this.streamLocal.getTracks().forEach(t => t.stop());
      this.streamLocal = null;
    }
    this.streamRemoto = null;
    if (this.audioRem) {
      try { this.audioRem.pause(); this.audioRem.srcObject = null; } catch { }
    }
  }

  toggleMuteChamada() {
    if (!this.chamada) return;
    this.chamada.muda = !this.chamada.muda;
    if (this.streamLocal) {
      for (const tr of this.streamLocal.getAudioTracks()) tr.enabled = !this.chamada.muda;
    }
    this.tentaTocarAudioRem();
    this.som('telTap');
    this.desenha();
  }

  toggleAltifalante() {
    if (!this.chamada) return;
    this.chamada.alto = !this.chamada.alto;
    this.atualizaVolChamada();
    this.tentaTocarAudioRem();
    this.som('telTap');
    this.desenha();
  }

  iniciaToque(som, ms) {
    this.paraToque();
    const toca = () => {
      if (som === 'telToca' && this.prefs.silencioso) return;
      this.G.snd.sfx(som);
    };
    toca();
    this.toqueInt = setInterval(toca, ms);
  }

  paraToque() {
    if (this.toqueInt) { clearInterval(this.toqueInt); this.toqueInt = null; }
  }

  atualizaEstadoChamadaHud() {
    const ch = this.chamada;
    const ativo = !!ch;
    if (this.btnHud) this.btnHud.classList.toggle('em-chamada', ativo);
    const lbl = $('tel-hud-call');
    if (lbl) {
      if (!ch) lbl.textContent = '';
      else if (ch.estado === 'ativa') lbl.textContent = fmtDur((performance.now() - ch.inicio) / 1000);
      else if (ch.estado === 'chama') lbl.textContent = 'A chamar…';
      else lbl.textContent = 'A tocar…';
    }
    if (this.elIlha) {
      if (ch && (this.minimizada || !this.aberto)) {
        this.elIlha.classList.add('chamada');
        this.elIlhaTxt.textContent = ch.estado === 'ativa'
          ? `${ch.nome.slice(0, 9)} · ${fmtDur((performance.now() - ch.inicio) / 1000)}`
          : (ch.estado === 'chama' ? 'A chamar…' : 'Chamada');
      } else {
        this.elIlha.classList.remove('chamada');
      }
    }
  }

  // ---------- Criação do DOM
  montaDom() {
    this.btnHud = $('tel-btn');
    this.btnHud.innerHTML = `${IC.tel}<span class="tb-call" id="tel-hud-call"></span><span class="tk">T</span><span class="tb-bdg" id="tel-hud-bdg"></span>`;
    this.btnHud.addEventListener('click', e => { e.stopPropagation(); this.toggle(); });

    this.btnTouch = $('tel-tb');
    if (this.btnTouch) {
      this.btnTouch.innerHTML = 'iPhone<span class="tb-bdg" id="tel-tb-bdg"></span>';
      this.btnTouch.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.toggle(); });
    }

    this.notifEl = $('tel-notif');
    this.notifEl.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      e.stopPropagation();
      const alvo = this.notifAlvo;
      this.escondeNotif();
      if (alvo === '__call__') { this.minimizada = false; this.abre(); }
      else if (alvo?.startsWith('__drop__:')) { this.dropAtual = alvo.slice(9); this.abre(); }
      else if (alvo) this.abreEm(alvo);
      else this.abre();
    });

    const raiz = this.raiz = $('tel');
    raiz.innerHTML = `
      <div class="tel-ecra">
        <div class="tel-topo">
          <div class="tel-hora-esq">
            <span id="tel-st-hora">09:41</span>
            <span class="tel-loc-ic-st" id="tel-st-loc" hidden title="A partilhar localização">${IC.seta}</span>
            <span class="tel-sil" id="tel-st-sil" hidden title="Silencioso">${IC.sil}</span>
          </div>
          <button type="button" class="tel-ilha" id="tel-ilha" aria-label="Dynamic Island"><span class="lente"></span><span class="ilha-txt" id="tel-ilha-txt"></span></button>
          <div class="tel-dir">
            <span class="tel-sinal local" id="tel-st-sinal"><i></i><i></i><i></i><i></i></span>
            <span class="tel-rede" id="tel-st-rede">5G</span>
            <span class="tel-bat"><i></i></span>
          </div>
        </div>
        <button type="button" class="tel-inbanner" id="tel-inbanner"></button>
        <div class="tel-corpo" id="tel-corpo"></div>
        <div class="tel-rodape"><button type="button" class="tel-barra" id="tel-homebar" aria-label="Início ou guardar"></button></div>
      </div>`;

    this.elHora = $('tel-st-hora');
    this.elLocSt = $('tel-st-loc');
    this.elSil = $('tel-st-sil');
    this.elRede = $('tel-st-rede');
    this.elSinal = $('tel-st-sinal');
    this.elIlha = $('tel-ilha');
    this.elIlhaTxt = $('tel-ilha-txt');
    this.elInBanner = $('tel-inbanner');
    this.elCorpo = $('tel-corpo');

    for (const ev of ['mousedown', 'pointerdown', 'click', 'wheel']) {
      raiz.addEventListener(ev, e => e.stopPropagation(), ev === 'wheel' ? { passive: true } : undefined);
    }

    this.elIlha.addEventListener('click', () => {
      if (this.chamada) {
        this.minimizada = false;
        this.som('telTap');
        this.atualizaEstadoChamadaHud();
        this.desenha();
      }
    });

    $('tel-homebar').addEventListener('click', () => {
      this.som('telTap');
      if (this.dropAtual) { this.dropAtual = null; this.desenha(); return; }
      if (this.chamada && !this.minimizada) {
        if (this.chamada.estado === 'ativa') { this.minimizada = true; this.atualizaEstadoChamadaHud(); this.desenha(); }
        else this.fecha();
        return;
      }
      if (this.ecra === 'home') this.fecha();
      else this.ir('home');
    });

    this.elInBanner.addEventListener('click', () => {
      const alvo = this.inBannerAlvo;
      this.elInBanner.classList.remove('on');
      if (alvo?.startsWith('__drop__:')) { this.dropAtual = alvo.slice(9); this.desenha(); }
      else if (alvo) this.abreConversa(alvo);
    });
  }

  som(k) {
    if (this.prefs.silencioso && (k === 'telMsg' || k === 'telPriv' || k === 'telToca')) return;
    this.G.snd.sfx(k);
  }

  // ---------- Abrir / Fechar / Navegar
  toggle() {
    if (this.aberto) { this.fecha(); return; }
    if (this.chamada && this.chamada.estado === 'recebe') { this.minimizada = false; this.abre(); return; }
    if (this.notifEl?.classList.contains('on') && this.notifAlvo) {
      const alvo = this.notifAlvo;
      if (alvo === '__call__') { this.minimizada = false; this.abre(); }
      else if (alvo.startsWith('__drop__:')) { this.dropAtual = alvo.slice(9); this.abre(); }
      else this.abreEm(alvo);
      return;
    }
    this.abre();
  }

  abre() {
    if (this.G.stand?.aberto || this.G.malas?.aberto || this.G.morto) return;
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
    this.atualizaEstadoChamadaHud();
    if (this.ecra === 'chat' && this.chatId) this.marcaLida(this.chatId);
    this.desenha();
    if (this.ecra === 'chat' && !this.chamada && !this.dropAtual) this.focaInput();
  }

  abreEm(chatId) {
    if (chatId !== 'npc:bia' && chatId !== 'grupo' && !this.temContacto(chatId)) {
      this.abre();
      return;
    }
    this.ecra = 'chat';
    this.chatId = chatId;
    this.extras = false;
    this.dropAtual = null;
    if (this.chamada?.estado === 'ativa') this.minimizada = true;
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
    this.atualizaEstadoChamadaHud();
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
    if (this.dropAtual) { this.dropAtual = null; this.desenha(); return; }
    if (this.chamada && !this.minimizada) {
      if (this.chamada.estado === 'ativa') { this.minimizada = true; this.atualizaEstadoChamadaHud(); this.desenha(); }
      else this.fecha();
      return;
    }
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
    if (id === 'grupo') {
      if (!this.G.online.sala || this.contactos.size === 0) {
        this.G.hud.toast('Troca contactos com jogadores na sala antes de enviar mensagens.', 'bad');
        return;
      }
      this.garanteGrupo();
    } else if (id !== 'npc:bia') {
      if (!this.temContacto(id)) {
        const o = this.G.online.map.get(id);
        this.G.hud.toast(`Não tens o número de ${o?.tag || 'este jogador'}. Aproxima-te para trocar contactos.`, 'bad');
        return;
      }
      this.garantePrivada(id);
    }
    this.ecra = 'chat';
    this.chatId = id;
    this.extras = false;
    this.dropAtual = null;
    if (this.chamada?.estado === 'ativa') this.minimizada = true;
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
    if (!this.G.online.sala) {
      this.partilhaTodos = false;
      this.partilhaCom.clear();
      this.locRecebida.clear();
      if (this.chamada && !this.chamada.npc) this.terminaChamada('Ligação perdida', true);
    }
    for (const c of this.convs.values()) {
      if (c.tipo === 'priv') c.online = this.G.online.map.has(c.id);
      if (c.tipo === 'grupo') c.online = !!this.G.online.lig;
    }
    this.atualizaEstadoTopo();
    this.atualizaBadges();
    if (this.aberto) this.desenha(true);
  }

  aoEntrar(o) {
    const priv = this.convs.get(o.idR);
    if (priv) { priv.nome = o.tag; priv.cor = o.cor; priv.online = true; }
    const ct = this.contactos.get(o.idR);
    if (ct) {
      ct.nome = o.tag;
      ct.cor = o.cor;
      const gr = this.convs.get('grupo');
      if (gr) this.poeMsg(gr, { id: 'sys-in-' + o.idR + '-' + Date.now(), sys: true, t: `${o.tag} entrou na sala` });
    }
    // Reenvia estado de partilha de localização ao contacto que acabou de entrar
    if (this.temContacto(o.idR) && (this.partilhaTodos || this.partilhaCom.has(o.idR))) {
      this.G.online.enviaTel(o.idR, { k: 'loc', on: 1, modo: 'priv', sil: 1 });
    }
    this.atualizaEstadoTopo();
    if (this.aberto) this.desenha(true);
  }

  aoSair(o) {
    if (this.temContacto(o.idR)) {
      const gr = this.convs.get('grupo');
      if (gr && o.tag) this.poeMsg(gr, { id: 'sys-out-' + o.idR + '-' + Date.now(), sys: true, t: `${o.tag} saiu da sala` });
    }
    const priv = this.convs.get(o.idR);
    if (priv) priv.online = false;
    this.pedidosRec.delete(o.idR);
    this.pedidosEnv.delete(o.idR);
    this.locRecebida.delete(o.idR);
    this.partilhaCom.delete(o.idR);
    if (this.dropAtual === o.idR) this.dropAtual = null;
    if (this.chamada && this.chamada.peerId === o.idR) {
      this.terminaChamada('Saiu da sala', false);
    }
    for (const m of this.escrevendo.values()) m.delete(o.idR);
    this.atualizaEstadoTopo();
    this.atualizaBadges();
    if (this.aberto) this.desenha(true);
  }

  atualizaJogadores() {
    for (const o of this.G.online.list) {
      const priv = this.convs.get(o.idR);
      if (priv) { priv.nome = o.tag; priv.cor = o.cor; priv.online = true; }
      const ct = this.contactos.get(o.idR);
      if (ct) { ct.nome = o.tag; ct.cor = o.cor; }
    }
    this.atualizaEstadoTopo();
    if (this.aberto && ['mensagens', 'contactos', 'encontrar', 'telefone', 'home', 'chat'].includes(this.ecra)) {
      this.desenha(true);
    }
  }

  // ---------- Mensagens (Envio e Receção + Protocolos NameDrop / Chamadas / Localização)
  novoId() { return Date.now().toString(36) + '-' + (++this.seq).toString(36); }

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

    if (id === 'npc:bia') {
      const conv = this.convs.get('npc:bia');
      this.poeMsg(conv, { id: this.novoId(), meu: true, t, loc, hora: horaJogo(this.G.clock), ts: Date.now(), est: 2 });
      this.som('telEnv');
      this.desenha();
      this.focaInput();
      setTimeout(() => {
        const resp = BIA_RESPOSTAS[Math.floor(Math.random() * BIA_RESPOSTAS.length)];
        this.poeMsg(conv, { id: this.novoId(), meu: false, de: 'npc:bia', nome: 'Dona Bia', cor: '#ff9f0a', t: resp, hora: horaJogo(this.G.clock), ts: Date.now() });
        if (!this.aberto || this.ecra !== 'chat' || this.chatId !== 'npc:bia' || this.chamada) {
          conv.naoLidas++;
          this.notificaMsg('npc:bia', 'Dona Bia', '#ff9f0a', resp, false);
        } else {
          this.som('telMsg');
          this.desenha();
        }
        this.atualizaBadges();
      }, 1300);
      return;
    }

    const O = this.G.online;
    if (!O.lig) { this.G.hud.toast('Sem ligação à sala.', 'bad'); return; }
    const msgId = this.novoId();

    if (id === 'grupo') {
      const alvos = [...this.contactos.keys()].filter(pid => O.map.has(pid));
      if (!alvos.length) {
        this.G.hud.toast('Nenhum dos teus contactos está online na sala.', 'bad');
        return;
      }
      const conv = this.garanteGrupo();
      // Só envia para jogadores de quem temos o número guardado
      for (const pid of alvos) {
        O.enviaTel(pid, { k: 'm', id: msgId, p: 0, t, n: O.nome, ...(loc ? { loc } : {}) });
      }
      this.enviaEscrevendo(false);
      this.poeMsg(conv, { id: msgId, meu: true, t, loc, hora: horaJogo(this.G.clock), ts: Date.now(), est: 0 });
      this.som('telEnv');
      this.desenha();
      this.focaInput();
      return;
    }

    if (!this.temContacto(id)) {
      this.G.hud.toast('Não tens o número deste jogador. Troca contactos por perto primeiro.', 'bad');
      return;
    }
    if (!O.map.has(id)) { this.G.hud.toast('Esse jogador já saiu da sala.', 'bad'); return; }

    const conv = this.garantePrivada(id);
    O.enviaTel(id, { k: 'm', id: msgId, p: 1, t, n: O.nome, ...(loc ? { loc } : {}) });
    this.enviaEscrevendo(false);
    this.poeMsg(conv, { id: msgId, meu: true, t, loc, hora: horaJogo(this.G.clock), ts: Date.now(), est: 0 });
    this.som('telEnv');
    this.desenha();
    this.focaInput();
  }

  partilhaPinChat() {
    const f = this.G.focus();
    this.envia('', [Math.round(f.x), Math.round(f.z), this.ruaDe(f.x, f.z)]);
  }

  enviaEscrevendo(ativo) {
    const id = this.chatId;
    if (!id || id === 'npc:bia' || !this.G.online.lig?.msg) return;
    const agora = performance.now();
    if (ativo && agora - this.ultimoEsc < 2200) return;
    if (!ativo && !this.estaEscrevendo) return;
    this.estaEscrevendo = !!ativo;
    this.ultimoEsc = ativo ? agora : 0;
    if (id === 'grupo') {
      for (const pid of this.contactos.keys()) {
        if (this.G.online.map.has(pid)) this.G.online.enviaTel(pid, { k: 'esc', p: 0, on: ativo ? 1 : 0 });
      }
      return;
    }
    if (!this.temContacto(id) || !this.G.online.map.has(id)) return;
    this.G.online.enviaTel(id, { k: 'esc', p: 1, on: ativo ? 1 : 0 });
  }

  recebe(peerId, d, o) {
    if (!peerId || !d || typeof d !== 'object') return;
    const agora = performance.now();
    const ehSinalVoz = d.k === 'call' && (d.ac === 'ice' || d.ac === 'sdp') && this.chamada?.peerId === peerId;
    if (ehSinalVoz) {
      const tv = this.taxaVoz.get(peerId) || { t: agora, n: 0 };
      if (agora - tv.t > 2000) { tv.t = agora; tv.n = 0; }
      if (++tv.n > 150) return;
      this.taxaVoz.set(peerId, tv);
    } else {
      const tx = this.taxa.get(peerId) || { t: agora, n: 0 };
      if (agora - tx.t > 2000) { tx.t = agora; tx.n = 0; }
      if (++tx.n > 25) return;
      this.taxa.set(peerId, tx);
    }

    // 1. Troca de contactos (NameDrop)
    if (d.k === 'cnt') {
      const nome = o?.tag || texto(d.n || '', 16) || 'Jogador';
      const cor = o?.cor || '#0a84ff';
      const numero = fmtNum(d.num || '');
      if (d.ac === 'pede') {
        if (this.temContacto(peerId)) {
          this.G.online.enviaTel(peerId, { k: 'cnt', ac: 'aceita', num: this.meuNumero, n: this.G.online.nome });
          return;
        }
        if (o && dist(o, this.G.focus()) > PROX_REDE) return;
        this.pedidosRec.set(peerId, { id: peerId, nome, num: numero, cor, t: agora });
        // Se já tínhamos enviado pedido ao mesmo tempo, completa de imediato
        if (this.pedidoPara(peerId)) {
          this.aceitaContacto(peerId);
          return;
        }
        this.atualizaBadges();
        this.notificaDrop(peerId, nome, cor);
        if (this.aberto) this.desenha(true);
      } else if (d.ac === 'aceita') {
        this.contactos.set(peerId, { id: peerId, nome, num: numero, cor });
        const conv = this.garantePrivada(peerId, nome, cor, !!o);
        if (!conv.msgs.length) {
          this.poeMsg(conv, { id: 'sys-cnt-' + peerId, sys: true, t: `Contacto guardado (${numero}). Já podem trocar mensagens, ligar e partilhar localização.` });
        }
        if (this.partilhaTodos && this.G.online.lig && o) {
          this.G.online.enviaTel(peerId, { k: 'loc', on: 1, modo: 'priv', sil: 1 });
        }
        this.pedidosEnv.delete(peerId);
        this.pedidosRec.delete(peerId);
        this.som('telDrop');
        this.G.hud.toast(`${nome} aceitou! Número guardado: ${numero}`, 'good');
        this.atualizaBadges();
        if (this.aberto) this.desenha(true);
      } else if (d.ac === 'recusa') {
        this.pedidosEnv.delete(peerId);
        this.G.hud.toast(`${nome} recusou trocar contactos.`);
        if (this.aberto) this.desenha(true);
      }
      return;
    }

    // 2. Partilha de localização (Encontrar — apenas entre contactos guardados)
    if (d.k === 'loc') {
      if (!this.temContacto(peerId)) return;
      const nome = o?.tag || this.contactos.get(peerId)?.nome || 'Um contacto';
      const on = !!d.on;
      if (on) this.locRecebida.add(peerId);
      else this.locRecebida.delete(peerId);
      if (!d.sil) {
        this.som('telLoc');
        this.G.hud.toast(on ? `${nome} partilhou a localização contigo (visível no mapa).` : `${nome} deixou de partilhar a localização.`, on ? 'good' : '');
      }
      if (this.aberto && (this.ecra === 'encontrar' || this.ecra === 'contactos' || this.ecra === 'chat')) this.desenha(true);
      return;
    }

    // 3. Chamadas 1-para-1 (controlo + sinalização WebRTC SDP/ICE)
    if (d.k === 'call') {
      if (d.ac === 'sdp') { this.recebeSdp(peerId, d); return; }
      if (d.ac === 'ice') { this.recebeIce(peerId, d); return; }
      if (d.ac === 'reneg' && this.chamada?.peerId === peerId && this.chamada.estado === 'ativa') {
        if (!d.id || d.id === this.chamada.id) this.iniciaVozOferta(this.chamada.id, peerId);
        return;
      }
      const nome = o?.tag || this.contactos.get(peerId)?.nome || texto(d.n || '', 16) || 'Jogador';
      const cor = o?.cor || this.contactos.get(peerId)?.cor || '#0a84ff';
      const numero = fmtNum(d.num || this.contactos.get(peerId)?.num || '');
      if (d.ac === 'chama') {
        if (!this.temContacto(peerId)) {
          this.G.online.enviaTel(peerId, { k: 'call', ac: 'recusa', id: d.id || '' });
          return;
        }
        if (this.chamada) {
          this.G.online.enviaTel(peerId, { k: 'call', ac: 'ocupado', id: d.id || '' });
          return;
        }
        const callId = typeof d.id === 'string' && d.id ? d.id.slice(0, 40) : this.novoId();
        this.chamada = { id: callId, peerId, nome, num: numero, cor, estado: 'recebe', dir: 'ent', inicio: 0, muda: false, alto: true, micOk: false, micErro: '', vozEst: '', remOk: false, somBloq: false, npc: false };
        this.minimizada = false;
        this.iniciaToque('telToca', 2600);
        this.callTimeout = setTimeout(() => {
          if (this.chamada?.id === callId && this.chamada.estado === 'recebe') {
            this.terminaChamada('Chamada perdida', true);
          }
        }, 30000);
        this.atualizaEstadoChamadaHud();
        if (this.aberto) this.desenha();
        else this.notificaChamada(nome, numero, cor);
      } else if (d.ac === 'atende' && this.chamada?.peerId === peerId && this.chamada.estado === 'chama') {
        if (d.id && d.id !== this.chamada.id) return;
        this.paraToque();
        clearTimeout(this.callTimeout);
        this.chamada.estado = 'ativa';
        this.chamada.inicio = performance.now();
        this.chamada.vozEst = 'A ligar voz…';
        this.som('telAtende');
        this.iniciaVozOferta(this.chamada.id, peerId);
        this.atualizaEstadoChamadaHud();
        if (this.aberto) this.desenha();
      } else if (d.ac === 'recusa' && this.chamada?.peerId === peerId) {
        if (d.id && d.id !== this.chamada.id) return;
        this.terminaChamada('Chamada recusada', false);
      } else if (d.ac === 'ocupado' && this.chamada?.peerId === peerId) {
        if (d.id && d.id !== this.chamada.id) return;
        this.terminaChamada('Linha ocupada', false);
      } else if (d.ac === 'desliga' && this.chamada?.peerId === peerId) {
        if (d.id && d.id !== this.chamada.id) return;
        this.terminaChamada(this.chamada.estado === 'recebe' ? 'Chamada perdida' : 'Chamada terminada', false);
      }
      return;
    }

    // 4. Recibo de entrega / leitura (apenas para contactos guardados)
    if (d.k === 'ack') {
      if (!this.temContacto(peerId)) return;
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

    // 5. Indicador "a escrever" (apenas para contactos guardados)
    if (d.k === 'esc') {
      if (!this.temContacto(peerId)) return;
      const chatKey = d.p ? peerId : 'grupo';
      let mapa = this.escrevendo.get(chatKey);
      if (!mapa) { mapa = new Map(); this.escrevendo.set(chatKey, mapa); }
      if (d.on) mapa.set(peerId, { nome: o?.tag || 'Jogador', ate: agora + 4000 });
      else mapa.delete(peerId);
      if (this.aberto && (this.ecra === 'mensagens' || (this.ecra === 'chat' && this.chatId === chatKey))) this.desenha(true);
      return;
    }

    // 6. Mensagens de chat (apenas de quem nos deu o número!)
    if (d.k !== 'm') return;
    if (!this.temContacto(peerId)) return;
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
      loc = [clamp(Math.round(d.loc[0]), -7800, 3400), clamp(Math.round(d.loc[1]), -4800, 2300), texto(d.loc[2] || 'Localização', 48) || 'Localização'];
    }
    if (!t && !loc) return;

    const priv = !!d.p;
    const nome = o?.tag || this.contactos.get(peerId)?.nome || texto(d.n || '', 16) || 'Jogador';
    const cor = o?.cor || this.contactos.get(peerId)?.cor || '#0a84ff';
    const conv = priv ? this.garantePrivada(peerId, nome, cor, true) : this.garanteGrupo();
    if (!conv) return;

    this.escrevendo.get(conv.id)?.delete(peerId);
    this.poeMsg(conv, { id: rawId || this.novoId(), meu: false, de: peerId, nome, cor, t, loc, hora: horaJogo(this.G.clock), ts: Date.now() });

    const aVer = this.aberto && !this.dropAtual && (!this.chamada || this.minimizada) && this.ecra === 'chat' && this.chatId === conv.id;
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
      this.notificaMsg(conv.id, nome, cor, previa, priv);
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
    let n = this.pedidosRec.size;
    for (const c of this.convs.values()) n += c.naoLidas || 0;
    return n;
  }

  mensagensNaoLidas() {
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

  // ---------- Notificações (Mensagem, NameDrop e Chamada)
  pulsaIlha(txt) {
    if (!this.elIlha || (this.chamada && this.minimizada)) return;
    this.elIlhaTxt.textContent = txt;
    this.elIlha.classList.add('aviso');
    clearTimeout(this.ilhaT);
    this.ilhaT = setTimeout(() => this.elIlha.classList.remove('aviso'), 2800);
  }

  notificaMsg(chatId, nome, cor, previa, priv) {
    this.som(priv ? 'telPriv' : 'telMsg');
    this.pulsaIlha(priv ? 'iMessage' : 'Grupo');
    if (!this.prefs.popups || this.G.state !== 'play') return;

    if (this.aberto) {
      this.inBannerAlvo = chatId;
      this.elInBanner.textContent = '';
      const av = el('div', 'ib-av', iniciais(nome));
      av.style.background = cor;
      const c = el('div', 'ib-c');
      const h = el('div', 'ib-n');
      h.append(el('span', '', nome), el('small', '', priv ? 'Privada' : 'Grupo'));
      c.append(h, el('div', 'ib-t', previa));
      this.elInBanner.append(av, c);
      this.elInBanner.classList.add('on');
      clearTimeout(this.inBannerT);
      this.inBannerT = setTimeout(() => this.elInBanner.classList.remove('on'), 4200);
      return;
    }

    if (this.chamada?.estado === 'recebe') return;
    this.notifAlvo = chatId;
    const box = this.notifEl;
    box.className = priv ? 'priv' : '';
    box.textContent = '';
    const main = el('div', 'tn-main');
    const av = el('div', 'tn-av', iniciais(nome));
    av.style.background = cor;
    const c = el('div', 'tn-c');
    const h = el('div', 'tn-h');
    h.append(el('span', 'tn-n', nome), el('span', 'tn-tag', priv ? 'iMessage' : 'Grupo'));
    c.append(h, el('div', 'tn-t', previa), el('div', 'tn-f', document.body.classList.contains('touch') ? 'Toca para responder' : 'Carrega em T para responder'));
    main.append(av, c);
    box.append(main);
    requestAnimationFrame(() => box.classList.add('on'));
    clearTimeout(this.notifT);
    this.notifT = setTimeout(() => this.escondeNotif(), 5500);
  }

  notificaDrop(peerId, nome, cor) {
    this.som('telDrop');
    this.pulsaIlha('NameDrop');
    if (this.G.state !== 'play') return;
    if (this.aberto && !this.chamada) {
      this.dropAtual = peerId;
      this.desenha();
      return;
    }
    this.notifAlvo = '__drop__:' + peerId;
    const box = this.notifEl;
    box.className = 'drop';
    box.textContent = '';
    const main = el('div', 'tn-main');
    const av = el('div', 'tn-av', iniciais(nome));
    av.style.background = cor;
    const c = el('div', 'tn-c');
    const h = el('div', 'tn-h');
    h.append(el('span', 'tn-n', nome), el('span', 'tn-tag', 'NameDrop'));
    c.append(h, el('div', 'tn-t', 'Quer trocar contactos de iPhone contigo.'), el('div', 'tn-f', 'Carrega em E por perto ou aceita abaixo'));
    main.append(av, c);
    const acts = el('div', 'tn-acts');
    const bNo = el('button', 'tn-no', 'Recusar');
    bNo.type = 'button';
    bNo.addEventListener('click', e => { e.stopPropagation(); this.recusaContacto(peerId); });
    const bOk = el('button', 'tn-ok azul', 'Partilhar contacto');
    bOk.type = 'button';
    bOk.addEventListener('click', e => { e.stopPropagation(); this.aceitaContacto(peerId); });
    acts.append(bNo, bOk);
    box.append(main, acts);
    requestAnimationFrame(() => box.classList.add('on'));
    clearTimeout(this.notifT);
    this.notifT = setTimeout(() => this.escondeNotif(), 12000);
  }

  notificaChamada(nome, numero, cor) {
    if (this.G.state !== 'play') return;
    this.notifAlvo = '__call__';
    const box = this.notifEl;
    box.className = 'call';
    box.textContent = '';
    const main = el('div', 'tn-main');
    const av = el('div', 'tn-av', iniciais(nome));
    av.style.background = cor;
    const c = el('div', 'tn-c');
    const h = el('div', 'tn-h');
    h.append(el('span', 'tn-n', nome), el('span', 'tn-tag', 'Chamada'));
    c.append(h, el('div', 'tn-t', `${numero} está a ligar-te…`), el('div', 'tn-f', 'Carrega em T para abrir o iPhone'));
    main.append(av, c);
    const acts = el('div', 'tn-acts');
    const bNo = el('button', 'tn-no', 'Recusar');
    bNo.type = 'button';
    bNo.addEventListener('click', e => { e.stopPropagation(); this.desligarChamada(true); });
    const bOk = el('button', 'tn-ok', 'Atender');
    bOk.type = 'button';
    bOk.addEventListener('click', e => { e.stopPropagation(); this.atenderChamada(); });
    acts.append(bNo, bOk);
    box.append(main, acts);
    requestAnimationFrame(() => box.classList.add('on'));
    clearTimeout(this.notifT);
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

    // Relógio de chamada ativa (no ecrã de chamada, na Dynamic Island e no HUD)
    if (this.chamada?.estado === 'ativa') {
      const seg = Math.floor((performance.now() - this.chamada.inicio) / 1000);
      if (seg !== this._cSeg) {
        this._cSeg = seg;
        const d = fmtDur(seg);
        const ce = $('tel-call-dur');
        if (ce) ce.textContent = d;
        this.atualizaEstadoChamadaHud();
      }
    }

    // Atualiza ecrãs que dependem da distância a jogadores próximos ou localização (~2x/s)
    const agora = performance.now();
    if (this.aberto && !this.dropAtual && (!this.chamada || this.minimizada) && agora - (this._proxT || 0) > 600) {
      this._proxT = agora;
      if (this.ecra === 'contactos' || this.ecra === 'home') {
        const k = this.jogadoresPerto(PROX_TROCA).map(q => q.o.idR + ':' + (this.temContacto(q.o.idR) ? 1 : 0)).join(',');
        if (k !== this.proxKey) {
          this.proxKey = k;
          this.desenha(true);
        }
      } else if (this.ecra === 'encontrar' && agora - (this._encT || 0) > 1600) {
        this._encT = agora;
        if (this.G.online.list.some(o => this.veLocalizacao(o.idR))) this.desenha(true);
      }
    }

    // Expira indicadores "a escrever" antigos
    let expirou = false;
    for (const mapa of this.escrevendo.values()) {
      for (const [k, v] of mapa) if (v.ate < agora) { mapa.delete(k); expirou = true; }
    }
    if (expirou && this.aberto && (this.ecra === 'chat' || this.ecra === 'mensagens')) this.desenha(true);
  }

  atualizaEstadoTopo() {
    const O = this.G.online, ligado = !!O.lig;
    if (this.elRede) this.elRede.textContent = ligado ? '5G' : (O.sala ? '…' : 'SOS');
    if (this.elSinal) this.elSinal.className = 'tel-sinal ' + (ligado ? 'on' : 'local');
    if (this.elLocSt) this.elLocSt.hidden = !this.estaAPartilharLoc();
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

  ruaDe(x, z) {
    const G = this.G;
    const n = G.w.nearRoad(x, z, r => r.name >= 0, 45);
    if (n) return G.w.names[n.r.name];
    const m = G.marcos.find(q => Math.hypot(q.x - x, q.z - z) < q.r + 35);
    return m ? m.n : 'Campo Maior';
  }

  ruaAtual() { const f = this.G.focus(); return this.ruaDe(f.x, f.z); }

  textoEscrevendo(chatId) {
    const mapa = this.escrevendo.get(chatId);
    if (!mapa || !mapa.size) return '';
    const nomes = [...mapa.values()].map(v => v.nome);
    if (chatId !== 'grupo') return 'A escrever…';
    return nomes.length === 1 ? `${nomes[0]} está a escrever…` : `${nomes.slice(0, 2).join(' e ')} estão a escrever…`;
  }

  // ---------- Renderização dos Ecrãs iOS
  desenha(preservaInput = false) {
    if (!this.elCorpo) return;
    this.atualizaBadges();
    this.atualizaEstadoTopo();
    this.atualizaEstadoChamadaHud();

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
    else if (this.ecra === 'telefone') this.desenhaTelefone();
    else if (this.ecra === 'mensagens') this.desenhaMensagens();
    else if (this.ecra === 'chat') this.desenhaChat(rascunho, focado, selIni, selFim);
    else if (this.ecra === 'contactos') this.desenhaContactos();
    else if (this.ecra === 'encontrar') this.desenhaEncontrar();
    else if (this.ecra === 'gps') this.desenhaGps();
    else if (this.ecra === 'garagem') this.desenhaGaragem();
    else if (this.ecra === 'radio') this.desenhaRadio();
    else if (this.ecra === 'perfil') this.desenhaPerfil();
    else if (this.ecra === 'definicoes') this.desenhaDefinicoes();

    // Sobreposições de sistema iOS (Chamada em ecrã inteiro ou folha NameDrop)
    if (this.chamada && !this.minimizada) this.desenhaChamadaOverlay();
    if (this.dropAtual && this.pedidosRec.has(this.dropAtual)) this.desenhaDropOverlay();
  }

  cabecalho(titulo, subtitulo, acaoDir, subCls = '') {
    const hdr = el('div', 'tel-hdr');
    const back = el('button', 'tel-back');
    back.type = 'button';
    back.innerHTML = `${IC.back}<span>Voltar</span>`;
    back.addEventListener('click', () => this.voltar());
    const tit = el('div', 'tel-htit');
    tit.append(el('b', '', titulo));
    if (subtitulo) tit.append(el('small', subCls, subtitulo));
    hdr.append(back, tit);
    if (acaoDir) hdr.append(acaoDir);
    return hdr;
  }

  // ---------- 1. Ecrã Inicial iPhone
  desenhaHome() {
    const G = this.G, O = G.online;
    const home = el('div', 'tel-home');

    const hero = el('div', 'tel-hero');
    const top = el('div', 'tel-hero-top');
    const rel = el('div', 'tel-relogio', horaJogo(G.clock));
    rel.id = 'tel-hero-hora';
    const pill = el('div', 'tel-sala-pill' + (O.lig ? ' on' : ''));
    pill.append(el('i'), el('span', '', O.sala ? (O.sala.nome || `Sala ${O.sala.c.toUpperCase()}`) : 'Modo a solo'));
    top.append(rel, pill);
    const sub = el('div', 'tel-saldo-mini');
    sub.append(el('span', G.money < 0 ? 'tel-divida' : '', `${G.money.toLocaleString('pt-PT')} €`), el('span', '', this.meuNumero));
    hero.append(top, el('div', 'tel-local', `📍 ${this.ruaAtual()}`), sub);
    home.append(hero);

    // Aviso rápido de NameDrop quando há alguém perto sem contacto trocado ou pedido pendente
    const pedRec = [...this.pedidosRec.values()][0];
    const pertoSem = this.jogadoresPerto(PROX_TROCA).find(q => !this.temContacto(q.o.idR));
    if (pedRec) {
      const nd = el('button', 'tel-namedrop-home');
      nd.type = 'button';
      const ic = el('div', 'nd-ic');
      ic.innerHTML = IC.drop;
      const c = el('div', 'nd-c');
      c.append(el('b', '', `NameDrop · ${pedRec.nome}`), el('small', '', 'Toca para aceitar e guardar o número'));
      nd.append(ic, c);
      nd.addEventListener('click', () => { this.som('telTap'); this.dropAtual = pedRec.id; this.desenha(); });
      home.append(nd);
    } else if (pertoSem) {
      const nd = el('button', 'tel-namedrop-home');
      nd.type = 'button';
      const ic = el('div', 'nd-ic');
      ic.innerHTML = IC.drop;
      const c = el('div', 'nd-c');
      c.append(el('b', '', `${pertoSem.o.tag} está perto (${Math.max(1, Math.round(pertoSem.d))} m)`), el('small', '', 'Toca para trocar contactos (NameDrop)'));
      nd.append(ic, c);
      nd.addEventListener('click', () => this.pedeContacto(pertoSem.o.idR));
      home.append(nd);
    }

    // Cartão de mensagem por ler mais recente
    const naoLida = [...this.convs.values()].filter(c => c.naoLidas > 0).sort((a, b) => b.ult - a.ult)[0];
    if (naoLida) {
      const ult = [...naoLida.msgs].reverse().find(m => !m.sys);
      const pv = el('button', 'tel-previa');
      pv.type = 'button';
      const av = el('div', 'pv-av', naoLida.tipo === 'grupo' ? '💬' : iniciais(naoLida.nome));
      av.style.background = naoLida.cor;
      const pc = el('div', 'pv-c');
      const ph = el('div', 'pv-h');
      ph.append(el('span', '', naoLida.nome), el('span', '', ult?.hora || ''));
      const txt = ult ? (ult.t || `📍 ${ult.loc?.[2] || 'Localização'}`) : '';
      pc.append(ph, el('div', 'pv-t', (naoLida.tipo === 'grupo' && ult && !ult.meu ? ult.nome + ': ' : '') + txt));
      pv.append(av, pc, el('span', 'pv-cnt', String(naoLida.naoLidas)));
      pv.addEventListener('click', () => { this.som('telTap'); this.abreConversa(naoLida.id); });
      home.append(pv);
    }

    // Grelha de Apps iPhone (8 apps em 2 linhas de 4)
    const apps = el('div', 'tel-apps');
    const msgN = this.mensagensNaoLidas();
    const dropN = this.pedidosRec.size;
    const locN = O.list.filter(o => this.veLocalizacao(o.idR)).length;
    const ligaveis = O.list.filter(o => this.temContacto(o.idR)).length;

    const lista = [
      ['telefone', 'Telefone', 'ic-tel', IC.fone, ligaveis > 0 ? String(ligaveis) : '', 'verde'],
      ['mensagens', 'Mensagens', 'ic-msg', IC.msg, msgN > 0 ? String(msgN) : '', ''],
      ['contactos', 'Contactos', 'ic-con', IC.con, dropN > 0 ? String(dropN) : '', 'azul'],
      ['encontrar', 'Encontrar', 'ic-enc', IC.enc, locN > 0 ? String(locN) : '', 'verde'],
      ['gps', 'Mapas', 'ic-gps', IC.gps, '', ''],
      ['garagem', 'Garagem', 'ic-gar', IC.car, '', ''],
      ['radio', 'Música', 'ic-rad', IC.rad, '', ''],
      ['perfil', 'Carteira', 'ic-per', IC.per, '', ''],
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

    // Dock iPhone (4 ícones fixos)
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
    addDock('dk-tel', IC.fone, 'Telefone', () => { this.som('telTap'); this.ir('telefone'); });
    addDock('dk-msg', IC.msg, 'Mensagens', () => { this.som('telTap'); this.ir('mensagens'); }, msgN > 0 ? String(msgN) : '');
    addDock('dk-enc', IC.enc, 'Encontrar', () => { this.som('telTap'); this.ir('encontrar'); });
    addDock('dk-con', IC.con, 'Contactos', () => { this.som('telTap'); this.ir('contactos'); }, dropN > 0 ? String(dropN) : '');
    home.append(dock);

    this.elCorpo.append(home);
  }

  // ---------- 2. App Telefone (Ligar apenas para quem temos o número!)
  desenhaTelefone() {
    const O = this.G.online;
    const view = el('div', 'tel-app-view');
    const sub = `O teu n.º: ${this.meuNumero}`;
    view.append(this.cabecalho('Telefone', sub));

    if (this.telTab === 'contactos') {
      const sc = el('div', 'tel-scroll');
      const pad = el('div', 'tel-pad');

      // Jogadores na sala de quem JÁ temos o número (atualiza durante a gameplay)
      const comNumero = [...this.contactos.values()].sort((a, b) => {
        const ao = O.map.has(a.id) ? 1 : 0, bo = O.map.has(b.id) ? 1 : 0;
        return bo - ao || a.nome.localeCompare(b.nome);
      });

      if (comNumero.length > 0) {
        pad.append(el('div', 'tel-sec-lbl', `Números guardados (${comNumero.length}) · prontos a ligar`));
        for (const ct of comNumero) {
          const online = O.map.has(ct.id);
          const card = el('div', 'tel-card');
          const r = el('div', 'tel-row');
          const av = el('div', 'tel-av sm', iniciais(ct.nome));
          av.style.background = ct.cor;
          av.append(el('span', 'tel-dot' + (online ? ' on' : '')));
          const rc = el('div', 'tel-row-c');
          rc.append(el('b', '', ct.nome), el('small', 'num', `${ct.num} · ${online ? 'Na sala' : 'Offline'}`));
          const acts = el('div', 'tel-acts');
          const bLigar = el('button', 'tel-act ' + (online ? 'call' : 'off'));
          bLigar.type = 'button';
          bLigar.innerHTML = `${IC.fone}<span>Ligar</span>`;
          bLigar.disabled = !online;
          bLigar.addEventListener('click', () => this.ligarPara(ct.id));
          acts.append(bLigar);
          r.append(av, rc, acts);
          card.append(r);
          pad.append(card);
        }
      } else {
        const info = el('div', 'tel-card dest');
        info.append(
          el('b', '', 'Ainda não tens contactos guardados'),
          el('small', '', O.sala
            ? 'Só aparecem aqui jogadores de quem já tenhas o número. Aproxima-te de alguém na vila (< 6 m) e carrega em E ou usa NameDrop em Contactos.'
            : 'Entra numa sala para trocares números com outros jogadores e poderes ligar-lhes.'),
        );
        const bCon = el('button', 'tel-act pri', 'Ir a Contactos / NameDrop');
        bCon.type = 'button';
        bCon.addEventListener('click', () => { this.som('telTap'); this.ir('contactos'); });
        info.append(bCon);
        pad.append(info);
      }

      // Contacto local da Dona Bia (permite testar chamadas mesmo a solo)
      pad.append(el('div', 'tel-sec-lbl', 'Vila (Local)'));
      const bia = el('div', 'tel-card');
      const rb = el('div', 'tel-row');
      const avb = el('div', 'tel-av sm', 'DB');
      avb.style.background = '#ff9f0a';
      const rbc = el('div', 'tel-row-c');
      rbc.append(el('b', '', 'Dona Bia'), el('small', 'num', `${BIA_NUM} · Vizinha`));
      const bBia = el('button', 'tel-act call');
      bBia.type = 'button';
      bBia.innerHTML = `${IC.fone}<span>Ligar</span>`;
      bBia.addEventListener('click', () => this.ligarPara('npc:bia'));
      rb.append(avb, rbc, bBia);
      bia.append(rb);
      pad.append(bia);

      sc.append(pad);
      view.append(sc);
    } else if (this.telTab === 'recentes') {
      const sc = el('div', 'tel-scroll');
      const pad = el('div', 'tel-pad');
      if (!this.recentes.length) {
        pad.append(el('div', 'tel-vazio', 'Sem chamadas recentes.'));
      } else {
        for (const r0 of this.recentes) {
          const card = el('div', 'tel-card');
          const r = el('div', 'tel-row');
          const av = el('div', 'tel-av sm', iniciais(r0.nome));
          av.style.background = r0.cor;
          const rc = el('div', 'tel-row-c');
          const b = el('b', '', r0.nome);
          if (r0.perdida) b.style.color = '#ff453a';
          rc.append(b, el('small', '', `${r0.dir === 'sai' ? '↗ Efetuada' : '↙ Recebida'} · ${r0.estado} · ${r0.hora}`));
          const pode = r0.peerId === 'npc:bia' || (this.temContacto(r0.peerId) && O.map.has(r0.peerId));
          const btn = el('button', 'tel-act ' + (pode ? 'call' : 'off'));
          btn.type = 'button';
          btn.disabled = !pode;
          btn.innerHTML = IC.fone;
          btn.setAttribute('aria-label', `Ligar a ${r0.nome}`);
          btn.addEventListener('click', () => this.ligarPara(r0.peerId));
          r.append(av, rc, btn);
          card.append(r);
          pad.append(card);
        }
      }
      sc.append(pad);
      view.append(sc);
    } else {
      // Teclado numérico iPhone
      const dial = el('div', 'tel-dial');
      const vis = el('div', 'tel-dial-vis');
      const limpo = limpaNum(this.dial);
      const visNum = limpo.length > 6 ? `${limpo.slice(0, 3)} ${limpo.slice(3, 6)} ${limpo.slice(6)}` : limpo.length > 3 ? `${limpo.slice(0, 3)} ${limpo.slice(3)}` : this.dial;
      vis.append(el('div', 'tel-dial-num', visNum));
      const match = this.procuraPorNumero(limpo);
      const mEl = el('div', 'tel-dial-match' + (match ? '' : ' err'), match ? `${match.nome}${match.online ? '' : ' (Offline)'}` : (limpo.length >= 9 ? 'Número não encontrado nos contactos' : ''));
      vis.append(mEl);
      dial.append(vis);

      const grid = el('div', 'tel-dial-grid');
      for (const [d, subL] of TECLAS) {
        const k = el('button', 'tel-key');
        k.type = 'button';
        k.append(el('b', '', d));
        if (subL) k.append(el('small', '', subL));
        k.addEventListener('click', () => {
          if (this.dial.length < 11) {
            this.dial += d;
            this.som('telTap');
            this.desenha();
          }
        });
        grid.append(k);
      }
      dial.append(grid);

      const foot = el('div', 'tel-dial-foot');
      foot.append(el('span'));
      const bCall = el('button', 'tel-dial-call');
      bCall.type = 'button';
      bCall.setAttribute('aria-label', 'Ligar');
      bCall.innerHTML = IC.fone;
      bCall.disabled = !match || !match.online;
      bCall.addEventListener('click', () => {
        if (match?.online) {
          this.dial = '';
          this.ligarPara(match.id);
        }
      });
      const bDel = el('button', 'tel-dial-del');
      bDel.type = 'button';
      bDel.setAttribute('aria-label', 'Apagar');
      bDel.innerHTML = IC.del;
      bDel.style.visibility = this.dial ? 'visible' : 'hidden';
      bDel.addEventListener('click', () => { this.dial = this.dial.slice(0, -1); this.som('telTap'); this.desenha(); });
      foot.append(bCall, bDel);
      dial.append(foot);
      view.append(dial);
    }

    // Separadores inferiores estilo iPhone
    const tabs = el('div', 'tel-tabs');
    for (const [id, lbl, svg] of [['contactos', 'Contactos', IC.con], ['recentes', 'Recentes', IC.clock], ['teclado', 'Teclado', IC.grid]]) {
      const b = el('button', 'tel-tab' + (this.telTab === id ? ' on' : ''));
      b.type = 'button';
      b.innerHTML = `${svg}<span>${lbl}</span>`;
      b.addEventListener('click', () => { this.telTab = id; this.som('telTap'); this.desenha(); });
      tabs.append(b);
    }
    view.append(tabs);
    this.elCorpo.append(view);
  }

  procuraPorNumero(digitos) {
    if (!digitos || digitos.length < 3) return null;
    if (limpaNum(BIA_NUM) === digitos) return { id: 'npc:bia', nome: 'Dona Bia', online: true };
    for (const ct of this.contactos.values()) {
      if (limpaNum(ct.num) === digitos) return { id: ct.id, nome: ct.nome, online: this.G.online.map.has(ct.id) };
    }
    return null;
  }

  // ---------- Sobreposição: Ecrã de Chamada iPhone
  desenhaChamadaOverlay() {
    const ch = this.chamada;
    const scr = el('div', 'tel-call-scr');

    const top = el('div', 'tel-call-top');
    const avWrap = el('div', 'tel-call-av' + (ch.estado !== 'ativa' ? ' pulse' : ''));
    const av = el('div', 'tel-av lg', iniciais(ch.nome));
    av.style.background = ch.cor;
    avWrap.append(av);

    const est = el('div', 'tel-call-est', ch.estado === 'chama' ? 'A chamar…' : ch.estado === 'recebe' ? 'Chamada recebida…' : fmtDur((performance.now() - ch.inicio) / 1000));
    est.id = 'tel-call-dur';

    top.append(avWrap, el('b', '', ch.nome), el('div', 'tel-call-num', ch.num), est);
    if (ch.estado === 'ativa') {
      const micEl = el('div', 'tel-call-mic', this.textoEstadoVoz());
      micEl.id = 'tel-call-mic';
      top.append(micEl);
      if (ch.somBloq) {
        const bSom = el('button', 'tel-call-fix', '🔊 Ativar som da chamada');
        bSom.type = 'button';
        bSom.addEventListener('click', () => { this.tentaTocarAudioRem(); });
        top.append(bSom);
      } else if (!ch.npc && ch.vozEst === 'Falha na ligação de voz') {
        const bRec = el('button', 'tel-call-fix', 'Reconectar voz');
        bRec.type = 'button';
        bRec.addEventListener('click', () => this.reconectaVoz());
        top.append(bRec);
      } else if (!ch.npc && !ch.micOk && window.isSecureContext && navigator.mediaDevices?.getUserMedia) {
        const bMic = el('button', 'tel-call-fix sec', 'Ativar microfone');
        bMic.type = 'button';
        bMic.addEventListener('click', () => this.tentaMicNovamente());
        top.append(bMic);
      }
    } else if (ch.estado === 'chama' && !ch.npc && ch.micErro) {
      top.append(el('div', 'tel-call-mic', `Microfone: ${ch.micErro}`));
    }
    scr.append(top);

    if (ch.estado === 'ativa') {
      const grid = el('div', 'tel-call-grid');
      const addOpt = (svg, lbl, on, fn) => {
        const b = el('button', 'tel-call-opt' + (on ? ' on' : ''));
        b.type = 'button';
        const ci = el('span', 'ci');
        ci.innerHTML = svg;
        b.append(ci, el('small', '', lbl));
        b.addEventListener('click', fn);
        grid.append(b);
      };
      addOpt(ch.muda ? IC.micOff : IC.mic, ch.muda ? 'Sem som' : 'Silenciar', ch.muda, () => this.toggleMuteChamada());
      addOpt(IC.som, 'Altifalante', ch.alto, () => this.toggleAltifalante());
      addOpt(IC.msg, 'Mensagem', false, () => {
        this.minimizada = true;
        this.abreConversa(ch.peerId);
      });
      if (!ch.npc) {
        const part = this.partilhaTodos || this.partilhaCom.has(ch.peerId);
        addOpt(IC.enc, part ? 'Loc. ativa' : 'Localização', part, () => {
          if (this.partilhaTodos) this.G.hud.toast('Já estás a partilhar com todos os contactos.');
          else this.togglePartilhaCom(ch.peerId);
        });
      }
      addOpt(IC.tel, 'Minimizar', false, () => {
        this.minimizada = true;
        this.som('telTap');
        this.atualizaEstadoChamadaHud();
        this.desenha();
      });
      scr.append(grid);
    }

    const bot = el('div', 'tel-call-bot');
    if (ch.estado === 'recebe') {
      const bRec = el('button', 'tel-call-big vermelho');
      bRec.type = 'button';
      bRec.innerHTML = `<span>${IC.desl}</span><small>Recusar</small>`;
      bRec.addEventListener('click', () => this.desligarChamada(true));

      const bAt = el('button', 'tel-call-big verde');
      bAt.type = 'button';
      bAt.innerHTML = `<span>${IC.fone}</span><small>Atender</small>`;
      bAt.addEventListener('click', () => this.atenderChamada());
      bot.append(bRec, bAt);
    } else {
      const bFim = el('button', 'tel-call-big vermelho');
      bFim.type = 'button';
      bFim.innerHTML = `<span>${IC.desl}</span><small>Desligar</small>`;
      bFim.addEventListener('click', () => this.desligarChamada(true));
      bot.append(bFim);
    }
    scr.append(bot);
    this.elCorpo.append(scr);
  }

  // ---------- Sobreposição: Folha NameDrop (Troca de Contactos)
  desenhaDropOverlay() {
    const ped = this.pedidosRec.get(this.dropAtual);
    if (!ped) return;
    const scr = el('div', 'tel-drop-scr');
    scr.append(el('div', 'tel-drop-pill', 'NameDrop · Troca de contacto'));

    const mid = el('div', 'tel-drop-mid');
    const av = el('div', 'tel-av lg', iniciais(ped.nome));
    av.style.background = ped.cor;
    mid.append(
      av,
      el('b', '', ped.nome),
      el('p', '', `${ped.nome} aproximou o iPhone e quer trocar números contigo para poderem enviar mensagens, ligar e partilhar localização.`),
    );
    scr.append(mid);

    const acts = el('div', 'tel-drop-acts');
    const bOk = el('button', 'nd-ok', 'Aceitar e Partilhar o meu número');
    bOk.type = 'button';
    bOk.addEventListener('click', () => this.aceitaContacto(ped.id));
    const bNo = el('button', 'nd-no', 'Recusar');
    bNo.type = 'button';
    bNo.addEventListener('click', () => this.recusaContacto(ped.id));
    acts.append(bOk, bNo);
    scr.append(acts);
    this.elCorpo.append(scr);
  }

  // ---------- 3. App Mensagens (apenas contactos com número guardado)
  desenhaMensagens() {
    const O = this.G.online;
    if (O.sala && this.contactos.size >= 2) this.garanteGrupo();
    const view = el('div', 'tel-app-view');

    const btnCon = el('button', 'tel-hbtn');
    btnCon.type = 'button';
    btnCon.title = 'Contactos';
    btnCon.innerHTML = IC.con;
    btnCon.addEventListener('click', () => { this.som('telTap'); this.ir('contactos'); });

    const contactosOnline = O.list.filter(o => this.temContacto(o.idR));
    const sub = O.sala
      ? `${contactosOnline.length} ${contactosOnline.length === 1 ? 'contacto online' : 'contactos online'}`
      : 'Modo a solo';
    view.append(this.cabecalho('Mensagens', sub, btnCon));

    const sc = el('div', 'tel-scroll');

    if (contactosOnline.length > 0) {
      const strip = el('div', 'tel-online-strip');
      strip.append(el('div', 'tel-sec-lbl', 'Contactos online · mensagem privada'));
      const row = el('div', 'tel-strip-row');
      for (const o of contactosOnline) {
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
    } else if (O.sala && this.contactos.size === 0) {
      const info = el('div', 'tel-banner-info');
      info.append(el('span', '', 'Ainda não tens contactos guardados. Aproxima-te de alguém (< 6 m) e carrega em E ou abre Contactos para trocar números.'));
      const bCon = el('button', '', 'Contactos');
      bCon.type = 'button';
      bCon.addEventListener('click', () => { this.som('telTap'); this.ir('contactos'); });
      info.append(bCon);
      sc.append(info);
    } else if (O.sala) {
      const info = el('div', 'tel-banner-info');
      info.append(el('span', '', 'Nenhum dos teus contactos está online agora.'));
      const cp = el('button', '', 'Convidar');
      cp.type = 'button';
      cp.addEventListener('click', () => this.copiarConvite(cp));
      info.append(cp);
      sc.append(info);
    } else {
      const info = el('div', 'tel-banner-info');
      info.append(el('span', '', 'Estás a jogar sozinho. Entra numa sala para trocares contactos, mensagens e chamadas.'));
      sc.append(info);
    }

    const todas = [...this.convs.values()].filter(c => {
      if (c.tipo === 'npc') return true;
      if (c.tipo === 'priv') return this.temContacto(c.id);
      if (c.tipo === 'grupo') return !!O.sala && (this.contactos.size >= 2 || c.msgs.some(m => !m.sys));
      return false;
    });
    todas.sort((a, b) => {
      if (a.tipo === 'grupo') return -1;
      if (b.tipo === 'grupo') return 1;
      if (a.tipo === 'npc' && b.tipo !== 'npc') return 1;
      if (b.tipo === 'npc' && a.tipo !== 'npc') return -1;
      return (b.ult || 0) - (a.ult || 0);
    });

    const lista = el('div', 'tel-conv-list');
    for (const c of todas) {
      const row = el('button', 'tel-conv');
      row.type = 'button';

      const av = el('div', 'tel-av' + (c.tipo === 'grupo' ? ' sala' : ''));
      if (c.tipo === 'grupo') av.innerHTML = IC.sala;
      else {
        av.textContent = iniciais(c.nome);
        av.style.background = c.cor;
        if (c.tipo === 'priv') av.append(el('span', 'tel-dot' + (c.online ? ' on' : '')));
      }

      const cc = el('div', 'tel-conv-c');
      const top = el('div', 'tel-conv-top');
      const nm = el('div', 'tel-conv-nome');
      nm.append(el('span', '', c.nome));
      if (c.tipo === 'grupo') nm.append(el('span', 'tel-pill-tag', 'Contactos'));
      else if (c.tipo === 'priv') nm.append(el('span', 'tel-pill-tag priv', 'Privada'));
      else nm.append(el('span', 'tel-pill-tag npc', 'Vizinha'));

      const ult = [...c.msgs].reverse().find(m => !m.sys);
      top.append(nm, el('span', 'tel-conv-hora', ult?.hora || ''));

      const bot = el('div', 'tel-conv-bot');
      const esc = this.textoEscrevendo(c.id);
      let prevTxt = esc;
      if (!prevTxt) {
        if (!ult) prevTxt = c.tipo === 'priv' ? 'Conversa privada · escreve uma mensagem' : 'Só para os teus contactos da sala';
        else {
          const corpo = ult.t || `📍 ${ult.loc?.[2] || 'Localização'}`;
          prevTxt = ult.meu ? `Tu: ${corpo}` : (c.tipo === 'grupo' ? `${ult.nome}: ${corpo}` : corpo);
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
    if (!conv || (conv.tipo === 'priv' && !this.temContacto(conv.id))) { this.ir('mensagens'); return; }
    const view = el('div', 'tel-app-view');

    const priv = conv.tipo === 'priv';
    const grupo = conv.tipo === 'grupo';
    const o = priv ? O.map.get(conv.id) : null;
    if (priv) conv.online = !!o;
    const esc = this.textoEscrevendo(conv.id);
    const temNum = priv && this.temContacto(conv.id);
    const veLoc = priv && this.veLocalizacao(conv.id);
    const onlineGrupo = grupo ? [...this.contactos.keys()].filter(pid => O.map.has(pid)).length : 0;

    let sub = esc;
    if (!sub) {
      if (grupo) sub = `${onlineGrupo} ${onlineGrupo === 1 ? 'contacto online' : 'contactos online'}`;
      else if (priv) {
        if (o) {
          const ct = this.contactos.get(conv.id);
          if (veLoc) sub = `${ct ? ct.num + ' · ' : ''}📍 ${Math.round(dist(o, this.G.focus()))} m`;
          else sub = ct ? `${ct.num} · Online` : 'Online · Localização oculta';
        } else sub = 'Saiu da sala';
      } else sub = `${BIA_NUM} · Vizinha`;
    }

    let acaoDir = null;
    if (priv && o) {
      acaoDir = el('div', 'tel-hacts');
      const bCall = el('button', 'tel-hbtn ' + (temNum ? 'verde' : 'off'));
      bCall.type = 'button';
      bCall.title = temNum ? `Ligar a ${o.tag}` : `Troca contactos por perto para ligar a ${o.tag}`;
      bCall.innerHTML = IC.fone;
      bCall.addEventListener('click', () => this.ligarPara(o.idR));
      acaoDir.append(bCall);
      if (veLoc) {
        const bGps = el('button', 'tel-hbtn');
        bGps.type = 'button';
        bGps.title = `Marcar ${o.tag} no GPS`;
        bGps.innerHTML = IC.gps;
        bGps.addEventListener('click', () => this.marcaGps(o.x, o.z, o.tag));
        acaoDir.append(bGps);
      }
    } else if (conv.tipo === 'npc') {
      acaoDir = el('button', 'tel-hbtn verde');
      acaoDir.type = 'button';
      acaoDir.title = 'Ligar à Dona Bia';
      acaoDir.innerHTML = IC.fone;
      acaoDir.addEventListener('click', () => this.ligarPara('npc:bia'));
    } else if (grupo) {
      acaoDir = el('button', 'tel-hbtn');
      acaoDir.type = 'button';
      acaoDir.title = 'Contactos na sala';
      acaoDir.innerHTML = IC.con;
      acaoDir.addEventListener('click', () => { this.som('telTap'); this.ir('contactos'); });
    }

    view.append(this.cabecalho(conv.nome, sub, acaoDir, esc ? 'esc' : ''));

    const feed = el('div', 'tel-feed');
    if (priv) feed.append(el('div', 'tel-sys', `🔒 iMessage privado só entre ti e ${conv.nome}.`));

    for (const m of conv.msgs) {
      if (m.sys) { feed.append(el('div', 'tel-sys', m.t)); continue; }
      const item = el('div', 'tel-msg ' + (m.meu ? 'meu' : 'deles'));
      if (!m.meu && grupo) {
        const rem = el('button', 'tel-remet', m.nome);
        rem.type = 'button';
        rem.style.color = m.cor || '#64d2ff';
        rem.title = `Abrir conversa privada com ${m.nome}`;
        rem.addEventListener('click', () => { if (m.de && this.temContacto(m.de) && O.map.has(m.de)) { this.som('telTap'); this.abreConversa(m.de); } });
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
        tx.append(el('b', '', lnome), el('span', '', `${d} m · Marcar no GPS`));
        card.append(ic, tx);
        card.addEventListener('click', () => this.marcaGps(lx, lz, lnome));
        bolha.append(card);
      }
      item.append(bolha);

      const meta = el('div', 'tel-meta');
      meta.append(el('span', '', m.hora || ''));
      if (m.meu && !grupo) {
        meta.append(el('span', 'tel-chk' + (m.est >= 2 ? ' lida' : ''), m.est >= 1 ? '✓✓' : '✓'));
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

    const podeEnviar = conv.tipo === 'npc'
      || (!!O.lig && ((priv && conv.online && temNum) || (grupo && onlineGrupo > 0)));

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
    btnLoc.title = 'Enviar pin da tua localização atual';
    btnLoc.disabled = !podeEnviar;
    btnLoc.innerHTML = IC.gps;
    btnLoc.addEventListener('click', () => { if (podeEnviar) this.partilhaPinChat(); });

    const btnEm = el('button', 'tel-cbtn' + (this.extras ? ' on' : ''));
    btnEm.type = 'button';
    btnEm.title = 'Emojis e frases rápidas';
    btnEm.disabled = !podeEnviar;
    btnEm.innerHTML = IC.smile;
    btnEm.addEventListener('click', () => { this.som('telTap'); this.extras = !this.extras; this.desenha(true); });

    const inp = el('input');
    inp.id = 'tel-inp';
    inp.type = 'text';
    inp.maxLength = 240;
    inp.autocomplete = 'off';
    inp.disabled = !podeEnviar;
    inp.placeholder = !podeEnviar
      ? (priv ? `${conv.nome} saiu da sala` : (grupo ? 'Nenhum contacto online na sala' : 'Sem ligação à sala'))
      : (priv ? `iMessage para ${conv.nome}…` : 'Mensagem para os teus contactos…');
    inp.value = rascunho;
    inp.addEventListener('focus', () => this.G.keys.clear());
    inp.addEventListener('input', () => {
      if (inp.value.trim()) this.enviaEscrevendo(true);
      else this.enviaEscrevendo(false);
    });
    inp.addEventListener('keydown', e => {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); inp.blur(); this.fecha(); }
    });

    const send = el('button', 'tel-send');
    send.type = 'submit';
    send.disabled = !podeEnviar;
    send.setAttribute('aria-label', 'Enviar');
    send.innerHTML = IC.send;

    comp.append(btnLoc, btnEm, inp, send);
    view.append(comp);
    this.elCorpo.append(view);

    feed.scrollTop = feed.scrollHeight;
    if (focado && !inp.disabled) {
      inp.focus();
      try { inp.setSelectionRange(selIni, selFim); } catch { }
    }
    requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; });
  }

  // ---------- 4. App Contactos + NameDrop por Proximidade
  desenhaContactos() {
    const G = this.G, O = G.online;
    const view = el('div', 'tel-app-view');
    view.append(this.cabecalho('Contactos', `${this.contactos.size} ${this.contactos.size === 1 ? 'número guardado' : 'números guardados'}`));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    // O meu cartão (o meu nome + número + convite da sala)
    const meu = el('div', 'tel-card');
    const rm = el('div', 'tel-row');
    const avm = el('div', 'tel-av sala', iniciais(O.nome || 'J'));
    const rmc = el('div', 'tel-row-c');
    rmc.append(el('b', '', `${O.nome || 'Jogador'} (O meu cartão)`), el('small', 'num', this.meuNumero));
    rm.append(avm, rmc);
    if (O.sala) {
      const bConv = el('button', 'tel-act', 'Convidar');
      bConv.type = 'button';
      bConv.addEventListener('click', () => this.copiarConvite(bConv));
      rm.append(bConv);
    }
    meu.append(rm);
    pad.append(meu);

    // Pedidos de NameDrop recebidos
    if (this.pedidosRec.size > 0) {
      pad.append(el('div', 'tel-sec-lbl', 'Pedidos de NameDrop'));
      for (const ped of this.pedidosRec.values()) {
        const card = el('div', 'tel-card dest');
        const r = el('div', 'tel-row');
        const av = el('div', 'tel-av sm', iniciais(ped.nome));
        av.style.background = ped.cor;
        const rc = el('div', 'tel-row-c');
        rc.append(el('b', '', ped.nome), el('small', '', 'Quer trocar números contigo'));
        const acts = el('div', 'tel-acts');
        const bOk = el('button', 'tel-act pri', 'Aceitar');
        bOk.type = 'button';
        bOk.addEventListener('click', () => this.aceitaContacto(ped.id));
        const bNo = el('button', 'tel-act perigo', '✕');
        bNo.type = 'button';
        bNo.addEventListener('click', () => this.recusaContacto(ped.id));
        acts.append(bOk, bNo);
        r.append(av, rc, acts);
        card.append(r);
        pad.append(card);
      }
    }

    // Secção NameDrop: jogadores próximos (< 6m) sem número guardado ainda
    const perto = this.jogadoresPerto(PROX_TROCA).filter(q => !this.temContacto(q.o.idR) && !this.pedidosRec.has(q.o.idR));
    if (O.sala) {
      pad.append(el('div', 'tel-sec-lbl', 'Trocar contacto por perto (NameDrop)'));
      if (perto.length > 0) {
        for (const { o, d } of perto) {
          const card = el('div', 'tel-card dest');
          const r = el('div', 'tel-row');
          const av = el('div', 'tel-av sm', iniciais(o.tag));
          av.style.background = o.cor;
          av.append(el('span', 'tel-dot on'));
          const rc = el('div', 'tel-row-c');
          rc.append(el('b', '', o.tag || 'Jogador'), el('small', '', `Perto de ti · ${Math.max(1, Math.round(d))} m`));
          const env = this.pedidoPara(o.idR);
          const bTr = el('button', 'tel-act ' + (env ? 'off' : 'pri'), env ? 'Enviado…' : 'Trocar');
          bTr.type = 'button';
          bTr.disabled = env;
          bTr.addEventListener('click', () => this.pedeContacto(o.idR));
          r.append(av, rc, bTr);
          card.append(r);
          pad.append(card);
        }
      } else {
        const hint = el('div', 'tel-card');
        hint.append(el('small', '', 'Aproxima-te de outro jogador na vila (menos de 6 m) para trocar números de iPhone por aqui ou carregando em E.'));
        pad.append(hint);
      }
    }

    // Contactos guardados (com número!)
    if (this.contactos.size > 0) {
      pad.append(el('div', 'tel-sec-lbl', 'Os meus contactos'));
      for (const ct of this.contactos.values()) {
        const o = O.map.get(ct.id);
        const veLoc = this.veLocalizacao(ct.id);
        const card = el('div', 'tel-card');
        const r = el('div', 'tel-row');
        const av = el('div', 'tel-av sm', iniciais(ct.nome));
        av.style.background = ct.cor;
        av.append(el('span', 'tel-dot' + (o ? ' on' : '')));
        const rc = el('div', 'tel-row-c');
        const st = o ? (veLoc ? `📍 ${Math.round(dist(o, G.focus()))} m` : 'Na sala') : 'Offline';
        rc.append(el('b', '', ct.nome), el('small', 'num', `${ct.num} · ${st}`));
        const acts = el('div', 'tel-acts');
        const bCall = el('button', 'tel-act ' + (o ? 'call' : 'off'));
        bCall.type = 'button';
        bCall.disabled = !o;
        bCall.innerHTML = IC.fone;
        bCall.title = 'Ligar';
        bCall.addEventListener('click', () => this.ligarPara(ct.id));
        const bMsg = el('button', 'tel-act pri', 'Msg');
        bMsg.type = 'button';
        bMsg.addEventListener('click', () => { this.som('telTap'); this.abreConversa(ct.id); });
        acts.append(bCall, bMsg);
        r.append(av, rc, acts);
        card.append(r);
        pad.append(card);
      }
    }

    // Vizinha local
    pad.append(el('div', 'tel-sec-lbl', 'Vila'));
    const bia = el('div', 'tel-card');
    const rb = el('div', 'tel-row');
    const avb = el('div', 'tel-av sm', 'DB');
    avb.style.background = '#ff9f0a';
    const rbc = el('div', 'tel-row-c');
    rbc.append(el('b', '', 'Dona Bia'), el('small', 'num', `${BIA_NUM} · Vizinha`));
    const actsB = el('div', 'tel-acts');
    const bCallB = el('button', 'tel-act call');
    bCallB.type = 'button';
    bCallB.innerHTML = IC.fone;
    bCallB.addEventListener('click', () => this.ligarPara('npc:bia'));
    const bMsgB = el('button', 'tel-act', 'Msg');
    bMsgB.type = 'button';
    bMsgB.addEventListener('click', () => { this.som('telTap'); this.abreConversa('npc:bia'); });
    actsB.append(bCallB, bMsgB);
    rb.append(avb, rbc, actsB);
    bia.append(rb);
    pad.append(bia);

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }

  // ---------- 5. App Encontrar (Partilha Opcional de Localização apenas entre Contactos)
  desenhaEncontrar() {
    const G = this.G, O = G.online;
    const view = el('div', 'tel-app-view');
    const btnMapa = el('button', 'tel-hbtn');
    btnMapa.type = 'button';
    btnMapa.title = 'Abrir mapa da vila';
    btnMapa.innerHTML = IC.gps;
    btnMapa.addEventListener('click', () => { this.som('telTap'); this.fecha(true); G.toggleMap(); });
    view.append(this.cabecalho('Encontrar', this.estaAPartilharLoc() ? 'A partilhar localização' : 'Localização oculta', btnMapa));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    // Estado da minha localização
    const hero = el('div', 'tel-radar-hero');
    const dot = el('div', 'tel-radar-dot' + (this.estaAPartilharLoc() ? '' : ' off'));
    const htx = el('div', 'tel-row-c');
    const desc = this.partilhaTodos
      ? 'Visível no mapa para os teus contactos'
      : this.partilhaCom.size > 0
        ? `Visível para ${this.partilhaCom.size} ${this.partilhaCom.size === 1 ? 'contacto' : 'contactos'}`
        : 'Ninguém vê a tua posição no mapa';
    htx.append(el('b', '', this.ruaAtual()), el('small', '', desc));
    hero.append(dot, htx);
    pad.append(hero);

    if (!O.sala) {
      pad.append(el('div', 'tel-vazio', 'Entra numa sala online para trocares contactos e partilhares a tua localização no mapa.'));
      sc.append(pad);
      view.append(sc);
      this.elCorpo.append(view);
      return;
    }

    // Só depois de trocar números é que é permitido partilhar ou ver localizações
    if (this.contactos.size === 0) {
      const info = el('div', 'tel-card dest');
      info.append(
        el('b', '', 'Sem contactos para partilhar localização'),
        el('small', '', 'Só podes partilhar ou ver a localização de jogadores depois de trocarem números. Aproxima-te de alguém na vila (< 6 m) e carrega em E ou usa NameDrop em Contactos.'),
      );
      const bCon = el('button', 'tel-act pri', 'Ir a Contactos / NameDrop');
      bCon.type = 'button';
      bCon.addEventListener('click', () => { this.som('telTap'); this.ir('contactos'); });
      info.append(bCon);
      pad.append(info);
      sc.append(pad);
      view.append(sc);
      this.elCorpo.append(view);
      return;
    }

    // Controlo global: partilhar com todos os meus contactos
    const swRow = el('div', 'tel-toggle-row');
    const stx = el('div');
    stx.append(el('b', '', 'Partilhar com todos os contactos'), el('small', '', 'Mostra a tua posição no mapa aos contactos guardados'));
    const sw = el('button', 'tel-sw' + (this.partilhaTodos ? ' on' : ''));
    sw.type = 'button';
    sw.setAttribute('aria-pressed', String(this.partilhaTodos));
    sw.addEventListener('click', () => this.togglePartilhaTodos());
    swRow.append(stx, sw);
    pad.append(swRow);

    if (this.estaAPartilharLoc()) {
      const bStop = el('button', 'tel-act perigo', 'Parar toda a partilha de localização');
      bStop.type = 'button';
      bStop.style.justifyContent = 'center';
      bStop.style.padding = '9px 12px';
      bStop.addEventListener('click', () => this.paraTodaPartilha());
      pad.append(bStop);
    }

    // Secção: Contactos que estão a partilhar comigo agora (visíveis no meu mapa)
    const visiveis = O.list.filter(o => this.veLocalizacao(o.idR));
    pad.append(el('div', 'tel-sec-lbl', `A partilhar contigo (${visiveis.length})`));
    if (visiveis.length > 0) {
      for (const o of visiveis) {
        const d = Math.round(dist(o, G.focus()));
        const rua = this.ruaDe(o.x, o.z);
        const est = o.car ? 'De carro' : o.banco ? 'De boleia' : 'A pé';
        const card = el('div', 'tel-card verde');
        const r = el('div', 'tel-row');
        const av = el('div', 'tel-av sm', iniciais(o.tag));
        av.style.background = o.cor;
        av.append(el('span', 'tel-dot on'));
        const rc = el('div', 'tel-row-c');
        rc.append(el('b', '', o.tag || 'Jogador'), el('small', '', `${rua} · ${est} · ${d} m`));
        const bGps = el('button', 'tel-act pri', 'GPS');
        bGps.type = 'button';
        bGps.addEventListener('click', () => this.marcaGps(o.x, o.z, o.tag));
        r.append(av, rc, bGps);
        card.append(r);
        pad.append(card);
      }
    } else {
      const vz = el('div', 'tel-card');
      vz.append(el('small', '', 'Nenhum contacto está a partilhar a localização contigo agora.'));
      pad.append(vz);
    }

    // Secção: Partilha individual (apenas contactos guardados)
    const contactosOnline = O.list.filter(o => this.temContacto(o.idR));
    pad.append(el('div', 'tel-sec-lbl', 'Partilhar com contactos'));
    if (contactosOnline.length > 0) {
      for (const o of contactosOnline) {
        const ct = this.contactos.get(o.idR);
        const ativo = this.partilhaTodos || this.partilhaCom.has(o.idR);
        const row = el('div', 'tel-toggle-row');
        const av = el('div', 'tel-av sm', iniciais(o.tag));
        av.style.background = o.cor;
        const tx = el('div', 'tel-row-c');
        tx.append(
          el('b', '', o.tag || ct?.nome || 'Contacto'),
          el('small', '', this.partilhaTodos ? 'A ver via todos os contactos' : (this.partilhaCom.has(o.idR) ? 'Vê a tua posição no mapa' : 'Não vê a tua posição')),
        );
        const swi = el('button', 'tel-sw' + (ativo ? ' on' : ''));
        swi.type = 'button';
        swi.disabled = this.partilhaTodos;
        if (this.partilhaTodos) swi.style.opacity = '.6';
        swi.setAttribute('aria-pressed', String(ativo));
        swi.addEventListener('click', () => this.togglePartilhaCom(o.idR));
        row.append(av, tx, swi);
        pad.append(row);
      }
    } else {
      const vz = el('div', 'tel-card');
      vz.append(el('small', '', 'Nenhum dos teus contactos está online agora.'));
      pad.append(vz);
    }

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }

  // ---------- 6. Mapas / GPS Rápido
  desenhaGps() {
    const G = this.G;
    const view = el('div', 'tel-app-view');
    const btnMapa = el('button', 'tel-hbtn');
    btnMapa.type = 'button';
    btnMapa.title = 'Abrir mapa completo';
    btnMapa.innerHTML = IC.gps;
    btnMapa.addEventListener('click', () => { this.som('telTap'); this.fecha(true); G.toggleMap(); });
    view.append(this.cabecalho('Mapas', this.ruaAtual(), btnMapa));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    if (G.way) {
      const card = el('div', 'tel-card dest');
      const r = el('div', 'tel-row');
      const rc = el('div', 'tel-row-c');
      rc.append(el('b', '', 'Destino ativo no GPS'), el('small', '', `A ${Math.round(dist(G.way, G.focus()))} m`));
      const bClr = el('button', 'tel-act perigo', 'Limpar');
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
      ...(G.w.hutchTrabalho ? [['Hutchinson', G.w.hutchTrabalho.entrada[0], G.w.hutchTrabalho.entrada[1], 'Trabalho na fábrica']] : []),
      ['Posto da GNR', G.post.x, G.post.z, 'Guarda'],
      ['Centro de saúde', G.hosp.x, G.hosp.z, 'Tratamentos'],
      ...(G.w.degolados ? [['Degolados', G.w.degolados.x, G.w.degolados.z, 'Aldeia de Nossa Senhora da Graça dos Degolados, pela EN 371']] : []),
      ...(G.w.enxara ? [['Santuário da Enxara', G.w.enxara.x, G.w.enxara.z, 'Ermida, praça e parque junto ao Xévora']] : []),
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

  // ---------- 7. Música / Rádio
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
    view.append(this.cabecalho('Música & Rádio', stAtual ? `${stAtual.name} · ${stAtual.desc}` : 'Desligado'));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    const swRow = el('div', 'tel-toggle-row');
    const stx = el('div');
    stx.append(el('b', '', 'Ouvir a pé (AirPods)'), el('small', '', 'Toca a rádio mesmo fora do carro'));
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

    pad.append(el('div', 'tel-sec-lbl', 'Estações em direto'));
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
    off.addEventListener('click', () => { G.snd.st = STATIONS.length; this.radioPe = false; this.som('telTap'); this.desenha(); });
    pad.append(off);

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }

  // ---------- 8. Carteira / Perfil
  desenhaPerfil() {
    const G = this.G, O = G.online;
    const view = el('div', 'tel-app-view');
    view.append(this.cabecalho('Carteira', `${O.nome || 'Jogador'} · v${versao(VERSAO)}`));

    const sc = el('div', 'tel-scroll');
    const pad = el('div', 'tel-pad');

    const card = el('div', 'tel-card dest');
    const r = el('div', 'tel-row');
    const av = el('div', 'tel-av sala', iniciais(O.nome || 'J'));
    const rc = el('div', 'tel-row-c');
    rc.append(el('b', '', O.nome || 'Jogador'), el('small', 'num', `${this.meuNumero} · ${G.hero === 'lidia' ? 'Lídia' : 'Nelo'}`));
    r.append(av, rc);
    card.append(r);
    if (O.sala) {
      const bConv = el('button', 'tel-act pri', `Partilhar sala (${O.sala.c.toUpperCase()})`);
      bConv.type = 'button';
      bConv.style.justifyContent = 'center';
      bConv.addEventListener('click', () => this.copiarConvite(bConv));
      card.append(bConv);
    }
    pad.append(card);

    const grid = el('div', 'tel-stat-grid');
    for (const [lbl, val] of [
      ['Saldo', G.money.toLocaleString('pt-PT') + ' €'],
      ['Contactos', String(this.contactos.size)],
      ['Sítios', `${G.found.size} / ${G.total}`],
      ['Missões', `${G.done.size} / ${START.length}`],
      ['Serviços', String(G.stats.jobs || 0)],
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

  // ---------- 9. Definições iOS
  desenhaDefinicoes() {
    const view = el('div', 'tel-app-view');
    view.append(this.cabecalho('Definições', `iPhone · ${this.meuNumero}`));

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

    addSw('Modo silencioso', 'Desliga o toque de chamadas e mensagens', this.prefs.silencioso, () => { this.prefs.silencioso = !this.prefs.silencioso; });
    addSw('Notificações no ecrã', 'Mostra banners iOS quando chegam mensagens', this.prefs.popups, () => { this.prefs.popups = !this.prefs.popups; });

    pad.append(el('div', 'tel-sec-lbl', 'Fundo de ecrã'));
    const bgs = el('div', 'tel-swatches');
    for (const [id, nome, grad] of FUNDOS) {
      const b = el('button', 'tel-bg-opt' + (this.prefs.bg === id ? ' on' : ''), nome);
      b.type = 'button';
      b.style.background = grad;
      b.addEventListener('click', () => { this.prefs.bg = id; this.guardaPrefs(); this.aplicaPrefs(); this.som('telTap'); this.desenha(); });
      bgs.append(b);
    }
    pad.append(bgs);

    pad.append(el('div', 'tel-sec-lbl', 'Cor do iMessage'));
    const acs = el('div', 'tel-ac-row');
    for (const [id, nome, grad] of DESTAQUES) {
      const b = el('button', 'tel-ac-opt' + (this.prefs.ac === id ? ' on' : ''));
      b.type = 'button';
      b.title = nome;
      b.setAttribute('aria-label', nome);
      b.style.background = grad;
      b.addEventListener('click', () => { this.prefs.ac = id; this.guardaPrefs(); this.aplicaPrefs(); this.som('telTap'); this.desenha(); });
      acs.append(b);
    }
    pad.append(acs);

    sc.append(pad);
    view.append(sc);
    this.elCorpo.append(view);
  }
}
