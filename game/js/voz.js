// Chat de voz por proximidade (WebRTC + Web Audio espacializado).
// - Alcance realista: audível até ~30 m, atenuação suave com a distância, som estéreo relativo à câmara,
//   abafamento por paredes e carros fechados, e clareza total dentro do mesmo veículo.
// - Jogadores afastados (> 68 m) nem mantêm ligação de áudio aberta.
// - Push-to-talk estrito: só transmite enquanto a tecla V (computador) ou o botão tátil Voz (telemóvel) está premido;
//   ao soltar, o microfone corta de imediato e nada se ouve do outro lado.
import { $ } from './hud.js';
import { clamp, lerp } from './util.js';

export const DIST_PERTO = 3;      // metros com volume máximo (conversa próxima / mesmo carro)
export const DIST_MAX = 30;       // metros a partir dos quais não se ouve nada
export const DIST_LIGA = 48;      // metros para preparar ligação WebRTC antes de entrar na zona audível
export const DIST_DESLIGA = 68;   // metros para fechar a ligação WebRTC (histerese evita oscilações)
const TEMPO_DESLIGA_MS = 3500;    // espera fora de DIST_DESLIGA antes de desligar
const CAUDA_PTT_MS = 140;         // pequena cauda na receção para não cortar a última sílaba em trânsito
const EXPIRA_FALA_MS = 5500;      // segurança caso um peer caia a meio de uma frase sem enviar ptt:0

const RTC_CFG = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
    { urls: ['stun:stun.cloudflare.com:3478'] },
  ],
};

const IC_MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5 10.5v1a7 7 0 0 0 14 0v-1M12 18.5V22M8.5 22h7"/></svg>';
const IC_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M9 9.5v2a3 3 0 0 0 5.1 2.1M15 9.8V5.5a3 3 0 0 0-5.6-1.5M5 10.5v1a7 7 0 0 0 11.7 5.2M12 18.5V22M8.5 22h7"/></svg>';

const fechado = v => !!v && !v.t.bike && !v.t.open;

// Calcula ganho de proximidade (0..1) e corte de agudos (Hz) para uma distância real em metros.
export function atenuacaoVoz(dist3d, mesmoCarro, carrosFechados, tapado) {
  if (mesmoCarro) return { ganho: 1, freq: 18000 };
  if (dist3d >= DIST_MAX) return { ganho: 0, freq: 4800 };
  const t = clamp((dist3d - DIST_PERTO) / (DIST_MAX - DIST_PERTO), 0, 1);
  let ganho = (1 - t) ** 2.1;
  let freq = lerp(18000, 4800, t);
  if (carrosFechados === 2) {
    ganho *= 0.42;
    freq = Math.min(freq, 1400);
  } else if (carrosFechados === 1) {
    ganho *= 0.65;
    freq = Math.min(freq, 2400);
  }
  if (tapado) {
    ganho *= 0.45;
    freq = Math.min(freq, 1100);
  }
  return { ganho: ganho < 0.004 ? 0 : ganho, freq };
}

export class Voz {
  constructor(G) {
    this.G = G;
    this.vvol = 1;                  // volume independente das vozes (0..1.5), por baixo do volume geral
    this.peers = new Map();         // peerId -> estado WebRTC e nós de áudio
    this.taxa = new Map();          // controlo de taxa por peer
    this.semPcDesde = new Map();    // peerId -> instante em que entrou em alcance sem oferta recebida

    this.fonteTecla = false;        // tecla V premida
    this.fonteToque = false;        // botão tátil (ou clique no indicador) premido
    this.touchPid = null;           // pointerId ativo no botão tátil para suportar multitoque
    this.transmitindo = false;
    this.aPedirMic = false;
    this.micErro = '';
    this.avisoT = 0;

    this.streamLocal = null;
    this.micTrack = null;
    this.micProm = null;

    this.master = null;             // GainNode ligado a G.snd.out
    this.masterCtx = null;
    this.medSrc = null;
    this.medAna = null;
    this.medSil = null;
    this.medBuf = null;
    this.nivel = 0;

    this.proxT = 0;
    this.pulsoPttT = 0;
    this.quemChave = '';
    this.pertoN = 0;

    this.montaDom();
    this.atualizaVisibilidade();
  }

  get premido() {
    return this.fonteTecla || this.fonteToque;
  }

  setVol(v) {
    this.vvol = clamp(Number.isFinite(v) ? v : 1, 0, 1.5);
    if (this.master && this.masterCtx) {
      this.master.gain.setTargetAtTime(this.vvol, this.masterCtx.currentTime, 0.03);
    }
  }

  // ---------- Interface (Desktop + Telemóvel)
  montaDom() {
    const raiz = this.elRaiz = $('voz');
    if (raiz) {
      raiz.innerHTML =
        '<div id="voz-quem" aria-live="polite"></div>' +
        '<button id="voz-pill" type="button" aria-label="Chat de voz por proximidade (manter V premido para falar)">' +
          `<span class="voz-ic" id="voz-ic">${IC_MIC}</span>` +
          '<span class="voz-txt" id="voz-txt">Voz</span>' +
          '<span class="voz-bar" aria-hidden="true"><i></i></span>' +
          '<kbd class="voz-k">V</kbd>' +
        '</button>';
      this.elQuem = $('voz-quem');
      this.elPill = $('voz-pill');
      this.elIc = $('voz-ic');
      this.elTxt = $('voz-txt');

      this.ligaBotaoPtt(this.elPill);
    }

    const tc = this.elTc = $('voz-tc');
    if (tc) {
      tc.innerHTML =
        `<span class="voz-ring" aria-hidden="true"></span>` +
        `<span class="voz-ic" id="voz-tc-ic">${IC_MIC}</span>` +
        '<span class="voz-lbl" id="voz-tc-lbl">Voz</span>';
      this.elTcIc = $('voz-tc-ic');
      this.elTcLbl = $('voz-tc-lbl');
      this.ligaBotaoPtt(tc);
    }

    // Desbloqueia Web Audio e elementos remotos no primeiro gesto em telemóvel
    addEventListener('pointerdown', () => this.desbloqueiaAudio(), { passive: true });
  }

  ligaBotaoPtt(btn) {
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      if (this.touchPid !== null && this.touchPid !== e.pointerId) return;
      this.touchPid = e.pointerId;
      try { btn.setPointerCapture(e.pointerId); } catch { }
      this.ativa('toque');
    });
    const solta = e => {
      if (this.touchPid !== null && e.pointerId !== this.touchPid) return;
      this.touchPid = null;
      this.desativa('toque');
    };
    btn.addEventListener('pointerup', solta);
    btn.addEventListener('pointercancel', solta);
    btn.addEventListener('lostpointercapture', solta);
  }

  avisa(txt, tipo = '') {
    const agora = performance.now();
    if (agora - this.avisoT < 2800) return;
    this.avisoT = agora;
    this.G.hud.toast(txt, tipo);
  }

  atualizaVisibilidade() {
    const emSala = !!this.G.online?.sala;
    document.body.classList.toggle('voz-sala', emSala);
    if (this.elRaiz) this.elRaiz.hidden = !emSala;
    this.atualizaHud();
  }

  atualizaHud() {
    const emSala = !!this.G.online?.sala;
    const ligado = !!this.G.online?.lig?.voz;
    const falando = this.transmitindo;
    const pede = this.aPedirMic;
    const erro = !falando && !pede && !!this.micErro;
    const ic = erro ? IC_OFF : IC_MIC;

    if (this.elPill) {
      this.elPill.classList.toggle('fala', falando);
      this.elPill.classList.toggle('pede', pede);
      this.elPill.classList.toggle('erro', erro);
      this.elPill.classList.toggle('off', emSala && !ligado);
      this.elPill.setAttribute('aria-pressed', String(falando));
      if (this.elIc && this.elIc.dataset.e !== String(erro)) {
        this.elIc.dataset.e = String(erro);
        this.elIc.innerHTML = ic;
      }
      if (this.elTxt) {
        const semWebRtc = !!this.G.online?.lig && !ligado;
        const txt = falando
          ? (this.pertoN > 0 ? `A falar · ${this.pertoN}` : 'A falar')
          : pede ? 'A ativar…'
            : erro ? 'Sem mic'
              : semWebRtc ? 'Indisponível'
                : !ligado ? 'A ligar…'
                  : 'Voz';
        if (this.elTxt.textContent !== txt) this.elTxt.textContent = txt;
      }
    }

    if (this.elTc) {
      this.elTc.classList.toggle('fala', falando);
      this.elTc.classList.toggle('pede', pede);
      this.elTc.classList.toggle('erro', erro);
      this.elTc.classList.toggle('off', emSala && !ligado);
      this.elTc.setAttribute('aria-pressed', String(falando));
      if (this.elTcIc && this.elTcIc.dataset.e !== String(erro)) {
        this.elTcIc.dataset.e = String(erro);
        this.elTcIc.innerHTML = ic;
      }
      if (this.elTcLbl) {
        const lbl = falando ? 'Fala' : pede ? 'Mic…' : erro ? 'Sem mic' : 'Voz';
        if (this.elTcLbl.textContent !== lbl) this.elTcLbl.textContent = lbl;
      }
    }

    if (!falando) this.poeNivel(0);
  }

  poeNivel(v) {
    const q = Math.round(clamp(v, 0, 1) * 100) / 100;
    if (q === this.nivel) return;
    this.nivel = q;
    const s = String(q);
    if (this.elPill) this.elPill.style.setProperty('--niv', s);
    if (this.elTc) this.elTc.style.setProperty('--niv', s);
  }

  // ---------- Push-to-Talk (Teclado e Toque)
  carregaTecla() {
    this.ativa('tecla');
  }

  soltaTecla() {
    this.desativa('tecla');
  }

  soltaTudo() {
    this.fonteTecla = false;
    this.fonteToque = false;
    this.touchPid = null;
    this.aplicaTransmissao(false);
  }

  ativa(origem) {
    const G = this.G;
    if (G.state !== 'play') return;
    this.desbloqueiaAudio();

    if (!G.online.sala) {
      this.avisa('Entra numa sala para usar o chat de voz.');
      return;
    }
    if (!G.online.lig?.voz) {
      this.avisa(G.online.lig ? 'O chat de voz só funciona nas salas diretas.' : 'A ligar à sala…');
      return;
    }
    if (G.tel?.emChamadaAtiva()) {
      this.avisa('Estás numa chamada no iPhone.');
      return;
    }

    if (origem === 'tecla') this.fonteTecla = true;
    else this.fonteToque = true;

    if (this.micTrack && this.micTrack.readyState === 'live') {
      this.aplicaTransmissao(true);
      return;
    }

    this.atualizaHud();
    this.garanteMic();
  }

  desativa(origem) {
    if (origem === 'tecla') this.fonteTecla = false;
    else this.fonteToque = false;
    if (!this.premido) this.aplicaTransmissao(false);
  }

  aplicaTransmissao(on) {
    const ativo = !!(
      on &&
      this.premido &&
      this.micTrack &&
      this.micTrack.readyState === 'live' &&
      this.G.online.lig?.voz &&
      this.G.state === 'play' &&
      !this.G.tel?.emChamadaAtiva()
    );

    if (this.micTrack) this.micTrack.enabled = ativo;

    const mudou = ativo !== this.transmitindo;
    this.transmitindo = ativo;

    if (ativo) {
      for (const p of this.peers.values()) this.anexaMicNoPeer(p, true);
    }

    if (mudou) {
      this.pulsoPttT = performance.now();
      for (const peerId of this.peers.keys()) {
        this.envia(peerId, { k: 'ptt', on: ativo ? 1 : 0 });
      }
    }

    this.atualizaHud();
  }

  // ---------- Microfone e Medidor de Nível Local
  async garanteMic() {
    if (this.micTrack && this.micTrack.readyState === 'live') return this.streamLocal;
    if (this.micProm) return this.micProm;

    if (!navigator.mediaDevices?.getUserMedia) {
      this.micErro = !window.isSecureContext ? 'precisa de HTTPS ou localhost' : 'indisponível';
      this.avisa(
        !window.isSecureContext
          ? 'Microfone bloqueado: abre o jogo por HTTPS ou localhost para falar (continuas a ouvir quem está perto).'
          : 'Microfone indisponível neste dispositivo (continuas a ouvir quem está perto).',
        'bad',
      );
      this.atualizaHud();
      return null;
    }

    this.aPedirMic = true;
    this.micErro = '';
    this.atualizaHud();

    this.micProm = (async () => {
      try {
        const st = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false,
        });
        const tr = st.getAudioTracks()[0];
        if (!tr || !this.G.online.sala || this.G.tel?.emChamadaAtiva()) {
          st.getTracks().forEach(t => t.stop());
          return null;
        }
        // Mantém o microfone silenciado se o jogador largou o comando durante o pedido de permissão
        tr.enabled = this.premido;
        this.streamLocal = st;
        this.micTrack = tr;
        this.micErro = '';

        tr.onended = () => {
          if (this.micTrack !== tr) return;
          this.limpaMicLocal();
          this.soltaTudo();
        };

        this.ligaMedidor(st);

        if (this.premido) {
          this.aplicaTransmissao(true);
        } else {
          for (const p of this.peers.values()) this.anexaMicNoPeer(p, true);
          const mob = document.body.classList.contains('touch');
          this.avisa(
            mob
              ? 'Microfone pronto! Mantém o botão Voz premido para falar.'
              : 'Microfone pronto! Mantém V premido para falar.',
            'good',
          );
          this.atualizaHud();
        }
        return st;
      } catch (e) {
        const n = e?.name || '';
        this.micErro =
          n === 'NotAllowedError' || n === 'PermissionDeniedError' ? 'permissão recusada'
            : n === 'NotFoundError' || n === 'DevicesNotFoundError' ? 'sem microfone'
              : n === 'NotReadableError' ? 'microfone ocupado'
                : 'erro no microfone';
        this.avisa(`Não deu para ativar o microfone (${this.micErro}). Continuas a ouvir quem está perto.`, 'bad');
        this.soltaTudo();
        return null;
      } finally {
        this.aPedirMic = false;
        this.micProm = null;
        this.atualizaHud();
      }
    })();

    return this.micProm;
  }

  ligaMedidor(st) {
    this.desligaMedidor();
    const c = this.G.snd.c;
    if (!c || !st) return;
    try {
      const src = c.createMediaStreamSource(st);
      const ana = c.createAnalyser();
      ana.fftSize = 256;
      ana.smoothingTimeConstant = 0.55;
      // Nó de ganho 0 garante processamento no Safari/iOS sem eco local
      const sil = c.createGain();
      sil.gain.value = 0;
      src.connect(ana);
      ana.connect(sil);
      sil.connect(c.destination);
      this.medSrc = src;
      this.medAna = ana;
      this.medSil = sil;
      this.medBuf = new Uint8Array(ana.fftSize);
    } catch { }
  }

  desligaMedidor() {
    for (const n of [this.medSrc, this.medAna, this.medSil]) {
      try { n?.disconnect(); } catch { }
    }
    this.medSrc = this.medAna = this.medSil = this.medBuf = null;
  }

  limpaMicLocal() {
    this.desligaMedidor();
    if (this.streamLocal) {
      this.streamLocal.getTracks().forEach(t => { try { t.stop(); } catch { } });
      this.streamLocal = null;
    }
    this.micTrack = null;
  }

  // Chamado pelo iPhone ao iniciar/atender chamada: liberta o microfone para evitar conflitos em telemóveis
  cederMic() {
    this.soltaTudo();
    if (!this.streamLocal) return;
    this.limpaMicLocal();
    for (const p of this.peers.values()) {
      const tr = this.transceiverAudio(p.pc);
      if (tr?.sender?.track) {
        tr.sender.replaceTrack(null).catch(() => { });
      }
    }
  }

  // ---------- Web Audio Master & Desbloqueio
  garanteMaster() {
    const snd = this.G.snd;
    const c = snd?.c;
    if (!c || !snd.out) return null;
    if (this.master && this.masterCtx === c) return this.master;
    const g = c.createGain();
    g.gain.value = this.vvol;
    g.connect(snd.out);
    this.master = g;
    this.masterCtx = c;
    return g;
  }

  desbloqueiaAudio() {
    const snd = this.G.snd;
    if (this.G.state === 'play') {
      if (!snd.c) snd.start();
      if (snd.c?.state === 'suspended') snd.c.resume().catch(() => { });
    }
    for (const p of this.peers.values()) {
      if (p.audioEl && p.audioEl.paused && p.audioEl.srcObject) {
        p.audioEl.play().catch(() => { });
      }
      if (p.stream && !p.srcNode && snd.c) this.montaAudioPeer(p);
    }
    if (this.streamLocal && !this.medAna && snd.c) this.ligaMedidor(this.streamLocal);
  }

  // ---------- Gestão de Ligações WebRTC (Perfect Negotiation)
  envia(peerId, d) {
    this.G.online.enviaVoz(peerId, d);
  }

  transceiverAudio(pc) {
    if (!pc?.getTransceivers) return null;
    return pc.getTransceivers().find(t => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio') || null;
  }

  garantePeer(peerId) {
    let p = this.peers.get(peerId);
    if (p) return p;
    if (!window.RTCPeerConnection || !this.G.online.lig?.voz) return null;
    const eu = this.G.online.lig.eu();
    if (!eu || eu === peerId) return null;

    const pc = new RTCPeerConnection(RTC_CFG);
    p = {
      id: peerId,
      pc,
      polite: eu < peerId,
      makingOffer: false,
      ignoreOffer: false,
      settingRemote: false,
      precisaNegociar: false,
      iceFila: [],
      stream: null,
      audioEl: null,
      srcNode: null,
      filterNode: null,
      gainNode: null,
      panNode: null,
      falando: false,
      falaAte: 0,
      ultPttRec: 0,
      longeDesde: 0,
      tapado: false,
      rayT: 0,
      ganhoAtual: 0,
      reTentaT: 0,
    };
    this.peers.set(peerId, p);
    this.semPcDesde.delete(peerId);

    pc.onicecandidate = e => {
      if (!e.candidate || this.peers.get(peerId) !== p) return;
      this.envia(peerId, { k: 'ice', cand: e.candidate.toJSON() });
    };

    pc.ontrack = e => {
      if (this.peers.get(peerId) !== p) return;
      const st = (e.streams && e.streams[0]) || new MediaStream([e.track]);
      p.stream = st;
      this.ligaStreamRemoto(p, st);
    };

    const aoMudarEstado = () => {
      if (this.peers.get(peerId) !== p) return;
      const st = pc.connectionState || pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') {
        if (this.transmitindo) this.envia(peerId, { k: 'ptt', on: 1 });
      } else if (st === 'failed') {
        const agora = performance.now();
        if (agora - p.reTentaT > 4000) {
          p.reTentaT = agora;
          if (!p.polite) this.negocia(p, true);
          else this.envia(peerId, { k: 'oi' });
        }
      }
    };
    pc.onconnectionstatechange = aoMudarEstado;
    pc.oniceconnectionstatechange = aoMudarEstado;

    return p;
  }

  async iniciaPeer(peerId) {
    const p = this.garantePeer(peerId);
    if (!p) return;
    await this.anexaMicNoPeer(p, true);
  }

  async anexaMicNoPeer(p, podeNegociar) {
    if (!p || this.peers.get(p.id) !== p) return;
    const pc = p.pc;
    let tr = this.transceiverAudio(pc);
    const temMic = !!(this.micTrack && this.micTrack.readyState === 'live');

    if (temMic) {
      this.micTrack.enabled = this.transmitindo;
      if (tr) {
        if (tr.sender.track !== this.micTrack && p.anexandoMic !== this.micTrack) {
          p.anexandoMic = this.micTrack;
          try { await tr.sender.replaceTrack(this.micTrack); } catch { }
          try { tr.sender.setStreams?.(this.streamLocal); } catch { }
          if (this.peers.get(p.id) !== p) return;
        }
        if (tr.direction !== 'sendrecv') {
          tr.direction = 'sendrecv';
          if (podeNegociar) this.negocia(p);
        }
      } else {
        try {
          pc.addTransceiver(this.micTrack, { direction: 'sendrecv', streams: [this.streamLocal] });
        } catch {
          try { pc.addTrack(this.micTrack, this.streamLocal); } catch { }
        }
        if (podeNegociar) this.negocia(p);
      }
    } else if (!tr && podeNegociar) {
      try {
        pc.addTransceiver('audio', { direction: 'recvonly' });
        this.negocia(p);
      } catch { }
    }
  }

  async negocia(p, iceRestart = false) {
    if (!p || this.peers.get(p.id) !== p) return;
    const pc = p.pc;
    if (p.makingOffer || pc.signalingState !== 'stable') {
      p.precisaNegociar = true;
      return;
    }
    p.makingOffer = true;
    p.precisaNegociar = false;
    try {
      const offer = await pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
      if (this.peers.get(p.id) !== p || pc.signalingState !== 'stable') return;
      await pc.setLocalDescription(offer);
      this.envia(p.id, { k: 'sdp', desc: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
    } catch { } finally {
      p.makingOffer = false;
    }
  }

  async recebeSdp(peerId, desc) {
    if (!desc || (desc.type !== 'offer' && desc.type !== 'answer')) return;
    if (typeof desc.sdp !== 'string' || !desc.sdp || desc.sdp.length > 32768) return;

    const p = this.garantePeer(peerId);
    if (!p) return;
    const pc = p.pc;
    const prontoParaOferta = !p.makingOffer && (pc.signalingState === 'stable' || p.settingRemote);
    const colisao = desc.type === 'offer' && !prontoParaOferta;
    p.ignoreOffer = !p.polite && colisao;
    if (p.ignoreOffer) return;

    p.settingRemote = true;
    try {
      if (colisao) {
        await Promise.all([
          pc.setLocalDescription({ type: 'rollback' }),
          pc.setRemoteDescription(desc),
        ]);
      } else {
        await pc.setRemoteDescription(desc);
      }
      p.settingRemote = false;
      if (this.peers.get(peerId) !== p) return;

      if (desc.type === 'offer') {
        await this.anexaMicNoPeer(p, false);
        if (this.peers.get(peerId) !== p) return;
        const answer = await pc.createAnswer();
        if (this.peers.get(peerId) !== p) return;
        await pc.setLocalDescription(answer);
        this.envia(peerId, { k: 'sdp', desc: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
      }
      await this.esvaziaIce(p);
      // Garante que o stream remoto fica ligado mesmo se ontrack não voltar a disparar numa renegociação
      const trRec = this.transceiverAudio(pc);
      if (trRec?.receiver?.track && (trRec.currentDirection === 'recvonly' || trRec.currentDirection === 'sendrecv')) {
        if (!p.stream || !p.stream.getAudioTracks().includes(trRec.receiver.track)) {
          p.stream = new MediaStream([trRec.receiver.track]);
          this.ligaStreamRemoto(p, p.stream);
        }
      }
    } catch {
      p.settingRemote = false;
    }

    if (this.peers.get(peerId) === p && p.precisaNegociar && pc.signalingState === 'stable') {
      this.negocia(p);
    }
  }

  async esvaziaIce(p) {
    while (p.iceFila.length) {
      if (this.peers.get(p.id) !== p || !p.pc.remoteDescription) return;
      const cand = p.iceFila.shift();
      try { await p.pc.addIceCandidate(new RTCIceCandidate(cand)); } catch { }
    }
  }

  recebeIce(peerId, cand) {
    const p = this.peers.get(peerId);
    if (!p || !cand || typeof cand !== 'object' || p.ignoreOffer) return;
    if (p.pc.remoteDescription) {
      p.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => { });
    } else if (p.iceFila.length < 100) {
      p.iceFila.push(cand);
    }
  }

  // ---------- Áudio Espacializado do Peer Remoto
  ligaStreamRemoto(p, st) {
    if (!p.audioEl) {
      const a = document.createElement('audio');
      a.autoplay = true;
      a.playsInline = true;
      a.setAttribute('playsinline', '');
      a.muted = true; // no Chrome força o descodificador WebRTC sem duplicar som fora da Web Audio API
      a.style.display = 'none';
      document.body.append(a);
      p.audioEl = a;
    }
    if (p.audioEl.srcObject !== st) p.audioEl.srcObject = st;
    p.audioEl.play().catch(() => { });
    this.montaAudioPeer(p);
  }

  desmontaAudioPeer(p) {
    for (const n of [p.srcNode, p.filterNode, p.gainNode, p.panNode]) {
      try { n?.disconnect(); } catch { }
    }
    p.srcNode = p.filterNode = p.gainNode = p.panNode = null;
  }

  montaAudioPeer(p) {
    if (!p.stream) return;
    const master = this.garanteMaster();
    const c = this.masterCtx;
    if (!master || !c) return;

    this.desmontaAudioPeer(p);
    try {
      const src = c.createMediaStreamSource(p.stream);
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 18000;
      flt.Q.value = 0.7;

      const gain = c.createGain();
      gain.gain.value = 0;

      const pan = c.createStereoPanner ? c.createStereoPanner() : null;
      src.connect(flt);
      flt.connect(gain);
      if (pan) {
        gain.connect(pan);
        pan.connect(master);
      } else {
        gain.connect(master);
      }

      p.srcNode = src;
      p.filterNode = flt;
      p.gainNode = gain;
      p.panNode = pan;
      if (p.audioEl) p.audioEl.muted = true;
    } catch { }
  }

  fechaPeer(peerId) {
    const p = this.peers.get(peerId);
    this.semPcDesde.delete(peerId);
    const o = this.G.online.map.get(peerId);
    if (o) o.falaVoz = 0;
    if (!p) return;
    this.peers.delete(peerId);
    try {
      p.pc.onicecandidate = p.pc.ontrack = p.pc.onconnectionstatechange = p.pc.oniceconnectionstatechange = null;
      p.pc.close();
    } catch { }
    this.desmontaAudioPeer(p);
    if (p.audioEl) {
      try { p.audioEl.pause(); p.audioEl.srcObject = null; p.audioEl.remove(); } catch { }
      p.audioEl = null;
    }
  }

  // ---------- Mensagens da Rede e Eventos da Sala
  recebe(peerId, d, o) {
    if (!peerId || !d || typeof d !== 'object') return;
    if (!this.G.online.map.has(peerId)) return;

    const agora = performance.now();
    const tx = this.taxa.get(peerId) || { t: agora, n: 0 };
    if (agora - tx.t > 2000) { tx.t = agora; tx.n = 0; }
    if (++tx.n > 180) return;
    this.taxa.set(peerId, tx);

    if (d.k === 'ptt') {
      const p = this.peers.get(peerId);
      if (!p) return;
      const on = !!d.on;
      if (on) {
        p.falando = true;
        p.ultPttRec = agora;
      } else {
        if (p.falando) p.falaAte = agora + CAUDA_PTT_MS;
        p.falando = false;
      }
      return;
    }

    // Rejeita pedidos de ligação de jogadores longe demais (protege alcance realista)
    if (o) {
      const f = this.G.focus();
      if (Math.hypot(o.x - f.x, o.z - f.z) > DIST_DESLIGA + 20) return;
    }

    if (d.k === 'oi') {
      const eu = this.G.online.lig?.eu();
      if (eu && eu > peerId && !this.peers.has(peerId)) this.iniciaPeer(peerId);
      return;
    }
    if (d.k === 'sdp') { this.recebeSdp(peerId, d.desc); return; }
    if (d.k === 'ice') { this.recebeIce(peerId, d.cand); }
  }

  aoMudarSala() {
    if (!this.G.online.sala || !this.G.online.lig?.voz) {
      this.soltaTudo();
      for (const id of [...this.peers.keys()]) this.fechaPeer(id);
      this.semPcDesde.clear();
      this.taxa.clear();
      if (!this.G.online.sala) {
        this.limpaMicLocal();
        this.micErro = '';
      }
    }
    this.atualizaVisibilidade();
    this.atualizaQuemFala([]);
  }

  aoEntrar() {
    this.proxT = 0;
  }

  aoSair(o) {
    this.fechaPeer(o.idR);
    this.taxa.delete(o.idR);
  }

  // ---------- Ciclo de Atualização (Proximidade, Atenuação, Estéreo e Medidor)
  tick(dt) {
    const G = this.G, O = G.online;
    if (!O.sala || !O.lig?.voz) return;

    const agora = performance.now();
    const f = G.focus();
    const eu = O.lig.eu();

    // Se o estado do jogo deixou de ser 'play' ou entrou em chamada, corta transmissão
    if (this.premido && (G.state !== 'play' || G.tel?.emChamadaAtiva())) {
      this.soltaTudo();
    }

    // Medidor local de volume da voz enquanto o comando está premido
    if (this.transmitindo && this.medAna && this.medBuf) {
      this.medAna.getByteTimeDomainData(this.medBuf);
      let soma = 0;
      for (let i = 0; i < this.medBuf.length; i++) {
        const s = (this.medBuf[i] - 128) / 128;
        soma += s * s;
      }
      const rms = Math.sqrt(soma / this.medBuf.length);
      this.poeNivel(lerp(this.nivel, clamp(rms * 5.2, 0.08, 1), 0.45));
    } else if (this.nivel > 0) {
      this.poeNivel(0);
    }

    // Batimento cardíaco leve enquanto fala, para sincronizar peers que acabaram de entrar no alcance
    if (this.transmitindo && agora - this.pulsoPttT > 1800) {
      this.pulsoPttT = agora;
      for (const peerId of this.peers.keys()) this.envia(peerId, { k: 'ptt', on: 1 });
    }

    // 1. Gestão de ligações por proximidade (~4x/s)
    if ((this.proxT -= dt) <= 0) {
      this.proxT = 0.25;
      let pertoAudivel = 0;
      for (const o of O.list) {
        const id = o.idR;
        const d = Math.hypot(o.x - f.x, o.z - f.z);
        if (d <= DIST_MAX) pertoAudivel++;
        const p = this.peers.get(id);

        if (d <= DIST_LIGA) {
          if (p) {
            p.longeDesde = 0;
          } else if (eu) {
            if (eu > id) {
              this.iniciaPeer(id);
            } else {
              const de = this.semPcDesde.get(id);
              if (!de) this.semPcDesde.set(id, agora);
              else if (agora - de > 2200) {
                this.semPcDesde.set(id, agora);
                this.envia(id, { k: 'oi' });
              }
            }
          }
        } else {
          this.semPcDesde.delete(id);
          if (p && d > DIST_DESLIGA) {
            if (!p.longeDesde) p.longeDesde = agora;
            else if (agora - p.longeDesde > TEMPO_DESLIGA_MS) this.fechaPeer(id);
          } else if (p) {
            p.longeDesde = 0;
          }
        }
      }
      if (pertoAudivel !== this.pertoN) {
        this.pertoN = pertoAudivel;
        if (this.transmitindo) this.atualizaHud();
      }
    }

    // 2. Atualização contínua de ganho espacial, filtro de oclusão e panorâmica estéreo
    const cam = G.cam;
    const e = cam?.matrixWorld?.elements;
    const vEu = G.dentro;
    const chamadaPeer = G.tel?.emChamadaAtiva() ? G.tel.chamada?.peerId : null;
    const c = this.masterCtx;
    const now = c ? c.currentTime : 0;
    const aOuvir = [];

    for (const [id, p] of this.peers) {
      const o = O.map.get(id);
      if (!o) { this.fechaPeer(id); continue; }

      // Garante ligação à Web Audio API se o AudioContext foi criado depois do ontrack
      if (p.stream && !p.srcNode && G.snd.c) this.montaAudioPeer(p);

      // Segurança contra estado preso se o remoto caiu sem mandar ptt:0
      if (p.falando && agora - p.ultPttRec > EXPIRA_FALA_MS) {
        p.falando = false;
        p.falaAte = 0;
      }

      const vEle = o.car || o.banco?.v || null;
      const mesmoCarro = !!vEu && vEu === vEle;
      const dx = o.x - f.x, dy = o.y - f.y, dz = o.z - f.z;
      const dist3d = mesmoCarro ? 0.8 : Math.hypot(dx, dy * 1.2, dz);

      // Verifica se há parede ou edifício entre os dois jogadores (~10x/s quando dentro do alcance)
      if (!mesmoCarro && dist3d < DIST_MAX && agora - p.rayT > 100) {
        p.rayT = agora;
        p.tapado = G.w.ray(f.x, f.z, o.x, o.z, f.y + 1.5, o.y + 1.5) < 1;
      } else if (mesmoCarro || dist3d >= DIST_MAX) {
        p.tapado = false;
      }

      const carrosFechados = mesmoCarro ? 0 : (fechado(vEu) ? 1 : 0) + (fechado(vEle) ? 1 : 0);
      const { ganho: base, freq } = atenuacaoVoz(dist3d, mesmoCarro, carrosFechados, p.tapado);

      const ativo = (p.falando || agora < p.falaAte) && id !== chamadaPeer;
      const ganho = ativo ? base * 1.15 : 0;
      const sobe = ganho > p.ganhoAtual;
      p.ganhoAtual = ganho;

      if (p.gainNode && c) {
        p.gainNode.gain.setTargetAtTime(ganho, now, sobe ? 0.022 : 0.045);
        if (p.filterNode) p.filterNode.frequency.setTargetAtTime(freq, now, 0.06);
        if (p.panNode && e) {
          const pan = mesmoCarro || dist3d < 1.2
            ? clamp((dx * e[0] + dy * e[1] + dz * e[2]) / 3.5, -0.35, 0.35)
            : clamp((dx * e[0] + dy * e[1] + dz * e[2]) / Math.max(2.5, dist3d), -1, 1) * 0.82;
          p.panNode.pan.setTargetAtTime(pan, now, 0.05);
        }
      } else if (p.audioEl) {
        // Fallback caso Web Audio API não esteja disponível
        const vFinal = clamp(ganho * this.vvol * (G.snd.vol ?? 0.8), 0, 1);
        p.audioEl.muted = vFinal < 0.005;
        p.audioEl.volume = vFinal;
      }

      const visivel = p.falando && id !== chamadaPeer && base > 0.02;
      o.falaVoz = visivel ? base : 0;
      if (visivel) aOuvir.push([o.idR, o.tag || 'Jogador', o.cor || '#33d17a', Math.round(dist3d)]);
    }

    this.atualizaQuemFala(aOuvir);
  }

  atualizaQuemFala(lista) {
    if (!this.elQuem) return;
    const chave = lista.map(q => q[0] + ':' + q[1]).join('|');
    if (chave === this.quemChave) return;
    this.quemChave = chave;
    this.elQuem.textContent = '';
    for (const [, nome, cor] of lista.slice(0, 4)) {
      const e = document.createElement('div');
      e.className = 'voz-fala-item';
      const dot = document.createElement('i');
      dot.style.background = cor;
      const sp = document.createElement('span');
      sp.textContent = nome;
      e.append(dot, sp);
      this.elQuem.append(e);
    }
  }
}
