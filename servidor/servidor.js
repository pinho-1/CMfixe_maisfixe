// Servidor do CMfixe.
// - Serve os ficheiros do jogo a partir de uma cópia do repositório, que se atualiza sozinha (git), de X em X minutos
//   e, se o GitHub estiver configurado para avisar (webhook em /github), logo a seguir a cada mudança no main.
// - Liga os jogadores por WebSocket em /rede. Cada jogador manda o seu estado; o servidor junta, para cada um, os estados
//   novos dos outros num só envio, a cada 50 ms. Quem está perto chega sempre; quem está longe chega menos vezes por segundo.
//   Dos carros e das pessoas que cada jogador partilha (co e pe), cada um só recebe os que estão perto de si.
//   A voz por proximidade continua direta entre jogadores: só a negociação passa por aqui.
// - Em /saude responde com o estado e o tráfego (para o Homarr ou outro monitor).
// - Com CODIGO_DO_REPO=1, este próprio programa vem da pasta servidor/ do repositório (ver arranque.js) e reinicia-se quando ela muda no main.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { WebSocketServer } from 'ws';

const PORTA = +process.env.PORTA || 8080;
const JOGO = path.resolve(process.env.JOGO || '/dados/jogo');           // cópia do repositório
const SUBST = path.resolve(process.env.SUBST || '/app/substitui');      // ficheiros que substituem os do repositório
const REPO = process.env.REPO || 'https://github.com/rafaelvictorino04/CMfixe.git';
const RAMO = process.env.RAMO || 'main';
const ATUALIZA_MIN = Math.max(1, +process.env.ATUALIZA_MIN || 5);
const SEGREDO = process.env.WEBHOOK_SEGREDO || '';                      // o mesmo "Secret" do webhook no GitHub
const SEM_GIT = process.env.SEM_GIT === '1';
const CODIGO_DO_REPO = process.env.CODIGO_DO_REPO === '1', CODIGO_ATIVO = process.env.CODIGO_ATIVO || '', REG = path.join(path.dirname(JOGO), 'arranque.json');
const hashDe = f => { try { return crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 10); } catch { return ''; } };
const MAX_SALA = 60, MAX_POR_IP = 12, MAX_MSG = 64 * 1024;
// ritmo do envio dos outros jogadores, pela distância em metros: perto, sempre; a meia distância, ~3 por segundo; longe, ~1,4 por segundo.
// Os recados do jogo (tiros, dano) duram 1,5 s dentro do estado, por isso nunca se espera mais do que 0,7 s.
const TICK = 50, PERTO = 450, MEIO = 1500, R_COISAS = 450;   // R_COISAS: até onde chegam os carros e as pessoas de outro jogador (o jogo partilha até 380 m)
const espera = d => d < PERTO ? 0 : d < MEIO ? 300 : 700;

const log = (...a) => console.log(new Date().toISOString().slice(0, 19).replace('T', ' '), ...a);

// ---------- cópia do jogo (git) ----------
let pronto = false, rev = '', aAtualizar = null, outraVez = false;
const git = (args, cwd) => new Promise((ok, mal) => execFile('git', args, { cwd, timeout: 180000 }, (e, so, se) => e ? mal(new Error(se || e.message)) : ok(so.trim())));
async function atualizaJa() {
  try {
    if (!SEM_GIT) {
      if (!fs.existsSync(path.join(JOGO, '.git'))) {
        log('A descarregar o jogo de', REPO);
        fs.mkdirSync(path.dirname(JOGO), { recursive: true });
        await git(['clone', '--depth', '1', '--branch', RAMO, REPO, JOGO]);
      } else {
        await git(['fetch', '--depth', '1', 'origin', RAMO], JOGO);
        await git(['reset', '--hard', 'FETCH_HEAD'], JOGO);
      }
      const r = await git(['rev-parse', '--short', 'HEAD'], JOGO);
      if (r !== rev) { log('Jogo na versão', r); rev = r; cache.clear(); jaTem.clear(); }
      // o código do servidor no repositório mudou: reinicia para o usar (o Docker volta a arrancá-lo; o arranque.js escolhe a versão)
      if (CODIGO_DO_REPO) { const h = hashDe(path.join(JOGO, 'servidor', 'servidor.js')); let mau = ''; try { mau = JSON.parse(fs.readFileSync(REG, 'utf8')).mau || ''; } catch { } if (h && h !== CODIGO_ATIVO && h !== mau) { log('Há uma versão nova do servidor no repositório: a reiniciar para a usar.'); setTimeout(desliga, 500); } }
    }
  } catch (e) { log('Não deu para atualizar o jogo:', e.message.split('\n')[0]); }
  pronto = fs.existsSync(path.join(JOGO, 'game', 'index.html'));
}
// nunca correm duas atualizações ao mesmo tempo; um pedido a meio fica para logo a seguir
function atualiza() {
  if (aAtualizar) { outraVez = true; return aAtualizar; }
  return aAtualizar = atualizaJa().finally(() => { aAtualizar = null; if (outraVez) { outraVez = false; atualiza(); } });
}

// ---------- ficheiros ----------
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const TEXTO = /^(text\/|application\/json|image\/svg|application\/octet-stream)/;
// avisa o jogo de que está a ser servido por este servidor, para usar /rede em vez do P2P
const AVISO = '<script>window.__servidor="/rede";</script>';
const cache = new Map();   // ficheiros de texto já comprimidos
const jaTem = new Map();

function caminho(url) {
  let p; try { p = decodeURIComponent(new URL(url, 'http://x').pathname); } catch { return null; }
  if (p === '/' || p === '/index.html') return 'index.html';
  if (!p.startsWith('/game/') || p.includes('\0')) return null;          // só se serve o jogo
  const partes = p.slice(1).split('/');
  if (partes.some(s => s.startsWith('.'))) return null;                  // nada de .git, .. ou ficheiros escondidos
  const rel = partes.join('/');
  return rel.endsWith('/') ? rel + 'index.html' : rel;
}
// depois de a ligação ao servidor entrar no repositório, a cópia em substitui/ deixa de ser usada sozinha
function jaNoJogo(rel) {
  if (!jaTem.has(rel)) { let t = ''; try { t = fs.readFileSync(path.join(JOGO, rel), 'utf8'); } catch { } jaTem.set(rel, /class PeloServidor[\s\S]*'E'/.test(t)); }
  return jaTem.get(rel);
}
function acha(rel) {
  for (const raiz of [SUBST, JOGO]) {
    if (raiz === SUBST && rel.endsWith('/rede.js') && jaNoJogo(rel)) continue;
    let f = path.join(raiz, rel);
    if (!f.startsWith(raiz + path.sep)) return null;
    try { let st = fs.statSync(f); if (st.isDirectory()) { f = path.join(f, 'index.html'); st = fs.statSync(f); } if (st.isFile()) return { f, st }; } catch { }
  }
  return null;
}
function webhook(req, res) {
  if (!SEGREDO) { res.writeHead(404); return res.end(); }
  let n = 0; const partes = [];
  req.on('data', c => { n += c.length; if (n > 1e6) req.destroy(); else partes.push(c); });
  req.on('end', () => {
    const corpo = Buffer.concat(partes), dada = Buffer.from(String(req.headers['x-hub-signature-256'] || '')), certa = Buffer.from('sha256=' + crypto.createHmac('sha256', SEGREDO).update(corpo).digest('hex'));
    if (dada.length !== certa.length || !crypto.timingSafeEqual(dada, certa)) { res.writeHead(401); return res.end('assinatura errada'); }
    const ev = req.headers['x-github-event'];
    let ref = ''; try { ref = JSON.parse(corpo.toString('utf8')).ref || ''; } catch { }
    if (ev === 'push' && ref === 'refs/heads/' + RAMO) { log('O GitHub avisou de uma mudança no', RAMO); setTimeout(atualiza, 2000); }
    res.writeHead(202); res.end('ok');
  });
}
function serve(req, res) {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/saude') {
    res.writeHead(pronto ? 200 : 503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: pronto, versao: rev, codigo: CODIGO_ATIVO || 'imagem', salas: salas.size, jogadores: jogadores(), entradaKBs: +(fluxo.ent / 1024).toFixed(1), saidaKBs: +(fluxo.sai / 1024).toFixed(1) }));
  }
  if (u.pathname === '/github' && req.method === 'POST') return webhook(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  if (!pronto) { res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '10' }); return res.end('O jogo ainda está a ser descarregado. Tenta daqui a um minuto.'); }
  if (u.pathname === '/game') { res.writeHead(301, { Location: '/game/' + u.search }); return res.end(); }
  const rel = caminho(req.url), a = rel && acha(rel);
  if (!a) { if (process.env.LOG404) log('404', req.url); res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Não encontrado'); }
  const ext = path.extname(a.f).toLowerCase(), tipo = TIPOS[ext] || 'application/octet-stream', html = ext === '.html';
  const etag = `"${a.st.size.toString(36)}-${a.st.mtimeMs.toString(36)}${html ? '-s' : ''}"`;
  const cab = { 'Content-Type': tipo, ETag: etag, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': /^(\.html|\.js|\.mjs|\.css|\.json)$/.test(ext) ? 'no-cache' : 'public, max-age=3600' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, cab); return res.end(); }
  const gz = TEXTO.test(tipo) && /\bgzip\b/.test(req.headers['accept-encoding'] || '') && a.st.size > 1024 && a.st.size < 64e6;
  if (!html && !gz) { cab['Content-Length'] = a.st.size; res.writeHead(200, cab); if (req.method === 'HEAD') return res.end(); return fs.createReadStream(a.f).pipe(res); }
  const k = a.f + etag + (gz ? 'gz' : '');
  let b = cache.get(k);
  if (!b) {
    b = fs.readFileSync(a.f);
    if (html) { const t = b.toString('utf8'), m = /<head[^>]*>/i.exec(t); b = Buffer.from(m ? t.slice(0, m.index + m[0].length) + AVISO + t.slice(m.index + m[0].length) : AVISO + t); }
    if (gz) b = zlib.gzipSync(b, { level: 6 });
    if (cache.size > 400) cache.clear();
    cache.set(k, b);
  }
  if (gz) { cab['Content-Encoding'] = 'gzip'; cab.Vary = 'Accept-Encoding'; }
  cab['Content-Length'] = b.length; res.writeHead(200, cab); res.end(req.method === 'HEAD' ? undefined : b);
}

// ---------- rede ----------
const texto = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const codigo = v => typeof v === 'string' ? v.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 12) : '';
const salas = new Map();        // código → Map(id → ws)
const atrio = new Set();        // quem está a ver a lista de salas
const anuncios = new Map();     // ws → { c, s, n }
const porIp = new Map();
const fluxo = { ent: 0, sai: 0, e: 0, s: 0 };   // bytes por segundo (antes da compressão)
const jogadores = () => { let n = 0; for (const s of salas.values()) n += s.size; return n; };
const novoId = () => crypto.randomBytes(12).toString('base64url');
const manda = (ws, s) => { if (ws.readyState === 1 && ws.bufferedAmount < 2 * 1024 * 1024) { ws.send(s); fluxo.s += s.length; } };

let listaAnt = '';
function lista() {
  const m = new Map();
  for (const d of anuncios.values()) { const n = Math.min(99, Math.max(d.n, salas.get(d.c)?.size || 0)), q = m.get(d.c); if (!q) m.set(d.c, { c: d.c, s: d.s, n }); else { q.n = Math.max(q.n, n); q.s ||= d.s; } }
  return JSON.stringify({ t: 'salas', L: [...m.values()].slice(0, 200) });
}
function mostraSalas(ws) { const s = lista(); if (ws) return manda(ws, s); if (s === listaAnt) return; listaAnt = s; for (const w of atrio) manda(w, s); }

function sai(ws) {
  if (atrio.delete(ws) | anuncios.delete(ws)) mostraSalas();
  const S = ws.sala && salas.get(ws.sala); if (!S) return;
  S.delete(ws.id); if (!S.size) salas.delete(ws.sala);
  const s = JSON.stringify({ t: 'saiu', id: ws.id }); for (const w of S.values()) { w.visto.delete(ws.id); manda(w, s); }
  ws.sala = null; mostraSalas();
}

function recebe(ws, raw) {
  // limite de mensagens: 150 por segundo com folga para picos
  const agora = Date.now(); ws.fichas = Math.min(300, ws.fichas + (agora - ws.tf) * .15); ws.tf = agora;
  if (ws.fichas < 1) { if (++ws.excesso > 3000) ws.close(4008, 'demasiadas mensagens'); return; }
  ws.fichas--; fluxo.e += raw.length;
  let m; try { m = JSON.parse(raw); } catch { return; }
  if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
  ws.disse = true;
  if (m.t === 'atrio') { atrio.add(ws); return mostraSalas(ws); }
  if (m.t === 'anuncia') {
    const d = m.d, c = codigo(d?.c);
    if (c.length > 2) anuncios.set(ws, { c, s: texto(d.s, 24), n: Number.isFinite(d.n) ? Math.max(1, Math.min(99, d.n | 0)) : 1 }); else anuncios.delete(ws);
    return mostraSalas();
  }
  if (m.t === 'entra') {
    if (ws.sala) return;
    const c = codigo(m.c); if (c.length < 3) return ws.close(4000, 'sala inválida');
    let S = salas.get(c); if (!S) salas.set(c, S = new Map());
    if (S.size >= MAX_SALA) return ws.close(4003, 'sala cheia');
    Object.assign(ws, { id: novoId(), sala: c, ultS: null, seq: 0, x: undefined, z: undefined, visto: new Map() });
    // quem entra recebe logo o último estado de cada um que já lá está
    const peers = [];
    for (const w of S.values()) { peers.push(`{"id":${JSON.stringify(w.id)},"s":${w.ultS || 'null'}}`); if (w.seq) ws.visto.set(w.id, { seq: w.seq, t: agora }); }
    manda(ws, `{"t":"ola","id":${JSON.stringify(ws.id)},"peers":[${peers.join(',')}]}`);
    const s = JSON.stringify({ t: 'entrou', id: ws.id }); for (const w of S.values()) manda(w, s);
    S.set(ws.id, ws); return mostraSalas();
  }
  const S = ws.sala && salas.get(ws.sala); if (!S) return;
  if (m.t === 'e') {   // estado do jogador: guarda-se e segue no próximo envio
    const d = m.d; if (!d || typeof d !== 'object' || Array.isArray(d)) return;
    ws.ultS = JSON.stringify(d); ws.seq++;
    const { co, pe, ...resto } = d; ws.base = JSON.stringify(resto); ws.co = coisas(co); ws.pe = coisas(pe);
    if (Number.isFinite(d.x) && Number.isFinite(d.z)) { ws.x = d.x; ws.z = d.z; }
    return;
  }
  if (m.t === 'm' || m.t === 'v') {   // telemóvel e negociação da voz, para um jogador ou para todos: seguem logo
    if (!m.d || typeof m.d !== 'object') return;
    const s = JSON.stringify({ t: m.t, de: ws.id, d: m.d });
    if (typeof m.a === 'string') { const w = S.get(m.a); if (w && w !== ws) manda(w, s); }
    else for (const w of S.values()) if (w !== ws) manda(w, s);
  }
}

// carros (co) e pessoas (pe) que um jogador partilha: cada um guardado já em texto, com a posição (posições 2 e 3)
const coisas = L => Array.isArray(L) ? L.slice(0, 120).map(e => [JSON.stringify(e), Array.isArray(e) ? +e[2] : NaN, Array.isArray(e) ? +e[3] : NaN]) : null;
const R2 = R_COISAS * R_COISAS;
function paraQuem(s, r) {
  if ((!s.co && !s.pe) || r.x === undefined) return s.ultS;
  const perto = L => { let t = ''; for (const q of L) { const dx = q[1] - r.x, dz = q[2] - r.z; if (!(dx * dx + dz * dz >= R2)) t += (t ? ',' : '') + q[0]; } return '[' + t + ']'; };
  return s.base.slice(0, -1) + (s.base.length > 2 ? ',' : '') + (s.co ? '"co":' + perto(s.co) : '') + (s.co && s.pe ? ',' : '') + (s.pe ? '"pe":' + perto(s.pe) : '') + '}';
}
// a cada 50 ms, cada jogador recebe numa só mensagem os estados novos dos outros, pelo ritmo da distância
function envia() {
  const agora = Date.now();
  for (const S of salas.values()) {
    if (S.size < 2) continue;
    for (const r of S.values()) {
      if (r.readyState !== 1 || r.bufferedAmount > 256 * 1024) continue;   // ligação lenta: fica para o próximo, com o estado mais recente
      let txt = '';
      for (const s of S.values()) {
        if (s === r || !s.seq) continue;
        const v = r.visto.get(s.id); if (v && v.seq === s.seq) continue;
        const d = r.x === undefined || s.x === undefined ? 0 : Math.hypot(s.x - r.x, s.z - r.z);
        if (v && agora - v.t < espera(d)) continue;
        txt += (txt ? ',[' : '[') + JSON.stringify(s.id) + ',' + paraQuem(s, r) + ']';
        if (v) { v.seq = s.seq; v.t = agora; } else r.visto.set(s.id, { seq: s.seq, t: agora });
      }
      if (txt) { const m = '{"t":"E","L":[' + txt + ']}'; r.send(m); fluxo.s += m.length; }
    }
  }
}

const srv = http.createServer(serve);
// compressão das mensagens: os estados repetem as mesmas chaves, por isso ficam várias vezes mais pequenos
const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG, perMessageDeflate: { threshold: 256, zlibDeflateOptions: { level: 3, memLevel: 7 }, serverMaxWindowBits: 13, concurrencyLimit: 8 } });
srv.on('upgrade', (req, sock, head) => {
  if (new URL(req.url, 'http://x').pathname !== '/rede') return sock.destroy();
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
  if ((porIp.get(ip) || 0) >= MAX_POR_IP) { sock.write('HTTP/1.1 429 Too Many Requests\r\n\r\n'); return sock.destroy(); }
  wss.handleUpgrade(req, sock, head, ws => {
    porIp.set(ip, (porIp.get(ip) || 0) + 1);
    Object.assign(ws, { ip, vivo: true, fichas: 300, tf: Date.now(), excesso: 0, disse: false, sala: null, visto: new Map() });
    ws.on('pong', () => { ws.vivo = true; });
    ws.on('message', (d, bin) => { if (!bin) recebe(ws, d.toString()); });
    ws.on('close', () => { sai(ws); const n = (porIp.get(ip) || 1) - 1; n ? porIp.set(ip, n) : porIp.delete(ip); });
    ws.on('error', () => { });
    setTimeout(() => { if (!ws.disse) ws.close(4001, 'sem mensagem'); }, 10000);
  });
});
setInterval(envia, TICK);
// mantém as ligações vivas e fecha as que deixaram de responder
setInterval(() => { for (const ws of wss.clients) { if (!ws.vivo) { ws.terminate(); continue; } ws.vivo = false; ws.ping(); } }, 25000);
setInterval(() => mostraSalas(), 2000);
setInterval(() => { fluxo.ent = fluxo.e / 5; fluxo.sai = fluxo.s / 5; fluxo.e = fluxo.s = 0; }, 5000);
setInterval(() => { const n = jogadores(); if (n) log(`${n} jogadores em ${salas.size} salas, ${(fluxo.sai / 1024).toFixed(0)} KB/s a sair`); }, 600000);

await atualiza();
if (!SEM_GIT) setInterval(atualiza, ATUALIZA_MIN * 60000);
srv.listen(PORTA, () => log(`Servidor do CMfixe na porta ${PORTA}${pronto ? '' : ' (o jogo ainda não está pronto)'}${SEGREDO ? ', com aviso do GitHub em /github' : ''}, código ${CODIGO_ATIVO ? 'do repositório (' + CODIGO_ATIVO + ')' : 'da imagem'}`));
function desliga() { for (const ws of wss.clients) ws.close(1012, 'servidor a reiniciar'); srv.close(); setTimeout(() => process.exit(0), 300); }
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, desliga);
// a versão do repositório aguentou 2 minutos: deixa de contar como arranque falhado
if (CODIGO_ATIVO) setTimeout(() => { let r = {}; try { r = JSON.parse(fs.readFileSync(REG, 'utf8')); } catch { } try { fs.writeFileSync(REG, JSON.stringify({ ...r, h: CODIGO_ATIVO, t: Date.now(), n: 0 })); } catch { } }, 120000);
