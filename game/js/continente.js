// Supermercado Continente Bom Dia de Campo Maior (EN371, edifício 3882):
// Fachada principal com pala branca iluminada, friso contínuo de ripas de madeira clara com divisórias escuras,
// letras 3D vermelhas "CONTINENTE" no topo e "bom dia" laranja em relevo, loja Well's à direita da entrada
// envidraçada de portas automáticas, esplanada coberta da cafetaria/bar à esquerda com resguardos de vidro
// decorados com padrão de azulejo preto e branco, sebes aparadas, mesas brancas e cadeiras entrançadas,
// passeio com pilaretes metálicos, passadeira, lomba amarela/preta, parque de carrinhos e totem.
// O interior jogável está em continente_dentro.js.
import { THREE, rgb, TAU } from './util.js';
import { Fac } from './houses.js';
import { letras } from './letras.js';
import { vidro } from './cafes.js';
import { aceso, laje, trava } from './entrar.js';
import { w, BT, DT, FT, pb, bx, pole, beam, chao } from './places.js';

export const CONTINENTE = {
  continente: { skip: 1, open: 1, nof: [0, 1, 2, 3, 4] }
};

// Corrige dados base do mapa à volta do Continente antes de construir estradas e áreas:
// 1) Remove o polígono sobredimensionado de estacionamento (Area #19) que invadia passeios, relvado e árvores junto à rotunda
// 2) Converte as estradas de acesso/circulação do Continente de paralelos (surf=1) / asfalto velho (surf=5) para estrada de asfalto liso normal (surf=0)
export function preparaContinente(T) {
  const dec = r => {
    const o = []; let x = 0, z = 0;
    for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; o.push([x / T.q + T.x0, z / T.q + T.z0]); }
    return o;
  };
  if (Array.isArray(T.areas)) {
    T.areas = T.areas.filter(a => {
      if (a[0] !== 10 || !a[1]) return true;
      const pts = dec(a[1]);
      if (!pts.length) return true;
      const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const mz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      return !(mx > -445 && mx < -380 && mz > -335 && mz < -250);
    });
  }
  if (Array.isArray(T.roads)) {
    for (const r of T.roads) {
      if (r[2] !== 'service' || !Array.isArray(r[7])) continue;
      const P = r[7];
      let perto = false, tudoDentroParque = true;
      for (let i = 0; i < P.length; i += 2) {
        const x = P[i] / 10, z = P[i + 1] / 10;
        if (x > -450 && x < -382 && z > -326 && z < -236) perto = true;
        if (!(x > -438 && x < -392 && z > -325 && z < -270)) tudoDentroParque = false;
      }
      if (!perto) continue;
      r[8] = 0; // asfalto liso normal (sem paralelos!)
      r[9] = tudoDentroParque ? 0x65666a : 0x827f7b;
    }
  }
  if (Array.isArray(T.nivel)) {
    for (const nv of T.nivel) {
      if (nv[0] !== 1 || !nv[2]) continue;
      const pts = dec(nv[2]);
      if (pts.length && pts[0][0] > -425 && pts[0][0] < -405 && pts[0][1] > -242 && pts[0][1] < -225) {
        nv[0] = 0;
        nv[1] = 0x827f7b;
      }
    }
  }
}

// Dimensões partilhadas (em metros, no referencial da fachada F[4]: x da esquerda SE para a direita NW, z positivo para fora)
export const Z_FUNDO = -42.8;
export const Z_FRENTE = -1.6;
export const Z_CAFE = -4.0;
export const X_ESPL = [0.4, 15.6];
export const PORTA_MAIN = [18.0, 21.8];
export const PORTA_DIR = [42.0, 45.4];
export const PORTA_CAFE = [0.6, 2.9];
export const X_WELLS = [25.5, 37.5];
export const H_PALA = 3.25;
export const H_TETO = 5.15;
export const H_TOPO = 5.45;
export const ALT_PORTA = 2.55;

export const nivelContinente = (w0, F) => w0.T0(F.mx, F.mz) + 0.18;

const BCO = rgb(0xf4f3ef);
const BCO_PALA = rgb(0xf6f6f2);
const CINZA_CL = rgb(0xd4d2cb);
const CINZA_MD = rgb(0xa2a5a6);
const CINZA_ES = rgb(0x3a3d40);
const BRONZE = rgb(0x3b352f);
const PRETO = rgb(0x1f2124);
const INOX = rgb(0xc2c7ca);
const INOX_ES = rgb(0x8c9296);
const MADEIRA1 = rgb(0xd7a366);
const MADEIRA2 = rgb(0xc79053);
const MADEIRA_FD = rgb(0x5d4630);
const VERM = rgb(0xdc1f1a);
const AMAR = rgb(0xf0b822);
const VERDE_S = rgb(0x3b5928);
const VERDE_S2 = rgb(0x4d7033);
const TERRA_C = rgb(0xb8603a);
const RATTAN_E = rgb(0x32363b);
const RATTAN_B = rgb(0xb29a7c);

// ---------- criador de texturas em canvas (reutilizado pelo interior)
export function texCanvas(W, H, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  draw(g, W, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = o.aniso ?? 8;
  if (o.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(o.repeat[0], o.repeat[1]);
  }
  const m = o.basic
    ? new THREE.MeshBasicMaterial({ map: t, transparent: !!o.alpha, alphaTest: o.alphaTest || 0, side: o.side ?? THREE.DoubleSide, depthWrite: o.depthWrite ?? !o.alpha })
    : new THREE.MeshLambertMaterial({ map: t, transparent: !!o.alpha, alphaTest: o.alphaTest || 0, side: o.side ?? THREE.DoubleSide, depthWrite: o.depthWrite ?? !o.alpha, ...(o.emissive ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.emissive } : {}) });
  return { c, t, m };
}

// Desenha um módulo de azulejo português geométrico/floral (usado na esplanada, café e peixaria)
export function desenhaAzulejo(g, x, y, s, fg, bg, stroke) {
  if (bg) { g.fillStyle = bg; g.fillRect(x, y, s, s); }
  const cx = x + s / 2, cy = y + s / 2, r = s * 0.44;
  g.save();
  g.strokeStyle = fg; g.fillStyle = fg;
  g.lineWidth = Math.max(1.2, s * 0.045);
  // moldura subtil
  if (stroke) { g.strokeStyle = stroke; g.strokeRect(x + 1, y + 1, s - 2, s - 2); g.strokeStyle = fg; }
  // roseta central de 8 pétalas
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.beginPath();
    g.moveTo(0, -r * 0.16);
    g.quadraticCurveTo(r * 0.24, -r * 0.52, 0, -r * 0.88);
    g.quadraticCurveTo(-r * 0.24, -r * 0.52, 0, -r * 0.16);
    g.closePath();
    if (i % 2 === 0) g.fill(); else g.stroke();
    g.restore();
  }
  // círculo central
  g.beginPath(); g.arc(cx, cy, r * 0.2, 0, TAU); g.fillStyle = bg || '#ffffff'; g.fill(); g.stroke();
  g.beginPath(); g.arc(cx, cy, r * 0.09, 0, TAU); g.fillStyle = fg; g.fill();
  // ornamentos nos 4 cantos (unem-se nos azulejos vizinhos)
  for (const [qx, qy] of [[x, y], [x + s, y], [x + s, y + s], [x, y + s]]) {
    g.beginPath(); g.arc(qx, qy, r * 0.34, 0, TAU);
    g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip();
    g.beginPath(); g.arc(qx, qy, r * 0.36, 0, TAU); g.stroke();
    g.beginPath(); g.arc(qx, qy, r * 0.17, 0, TAU); g.fill();
    g.restore();
  }
  g.restore();
}

// Textura do vidro da esplanada com faixa superior em padrão de azulejo português fosco (como na foto noturna)
let _matAzVidro = null;
function matAzulejoVidro() {
  if (_matAzVidro) return _matAzVidro;
  _matAzVidro = texCanvas(512, 400, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    // parte inferior: vidro quase limpo com leve brilho frio
    g.fillStyle = 'rgba(205, 224, 232, 0.20)';
    g.fillRect(0, H * 0.56, W, H * 0.44);
    // parte superior: vidro fosco translúcido com padrão ornamental de azulejo quadrado
    g.fillStyle = 'rgba(232, 236, 238, 0.60)';
    g.fillRect(0, 0, W, H * 0.56);
    g.fillStyle = 'rgba(42, 46, 52, 0.78)';
    g.fillRect(0, H * 0.555, W, 5);
    g.fillRect(0, 2, W, 5);
    const sz = 112;
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 5; i++) {
        desenhaAzulejo(g, i * sz - 24, j * sz, sz, 'rgba(38, 42, 48, 0.80)', null, 'rgba(70, 76, 82, 0.28)');
      }
    }
    // brilho diagonal suave
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, 'rgba(255,255,255,0.16)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    gr.addColorStop(1, 'rgba(255,255,255,0.10)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }, { alpha: true, depthWrite: false, emissive: 0.14 }).m;
  return _matAzVidro;
}

// Textura do letreiro cursivo laranja "bom dia" sobre as ripas de madeira
function matBomDia() {
  return texCanvas(640, 170, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 700 124px "Segoe Script","Brush Script MT","Comic Sans MS",Georgia,cursive';
    // sombra espessa para simular volume 3D
    g.lineJoin = 'round';
    g.fillStyle = 'rgba(45, 22, 6, 0.65)';
    g.fillText('bom dia', W / 2 + 7, H / 2 + 10);
    g.strokeStyle = '#c85a08'; g.lineWidth = 10;
    g.strokeText('bom dia', W / 2 + 3, H / 2 + 4);
    const gr = g.createLinearGradient(0, 20, 0, H - 20);
    gr.addColorStop(0, '#ffbe38');
    gr.addColorStop(0.55, '#f28c14');
    gr.addColorStop(1, '#d96908');
    g.fillStyle = gr;
    g.fillText('bom dia', W / 2, H / 2);
  }, { alpha: true, alphaTest: 0.08, emissive: 0.25 }).m;
}

// Textura do painel da montra Well's ("Well's · Em família sentimo-nos Well's.")
function matWellsPainel() {
  return texCanvas(1024, 420, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#eef7fb');
    gr.addColorStop(0.55, '#cdeaf6');
    gr.addColorStop(1, '#7fc9ea');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // onda azul Well's em baixo
    g.fillStyle = '#2996cf';
    g.beginPath(); g.moveTo(0, H * 0.78);
    g.bezierCurveTo(W * 0.3, H * 0.68, W * 0.68, H * 0.88, W, H * 0.74);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.fillStyle = '#1b7db5';
    g.beginPath(); g.moveTo(0, H * 0.86);
    g.bezierCurveTo(W * 0.35, H * 0.94, W * 0.72, H * 0.80, W, H * 0.88);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    // retrato luminoso estilizado em família à esquerda (como na foto 2)
    for (const [cx, cy, r, col] of [
      [190, 185, 76, '#e8c4b0'], [310, 165, 64, '#f0d2be'],
      [260, 255, 66, '#e4baa4'], [380, 248, 52, '#f2d6c4']
    ]) {
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath(); g.arc(cx, cy, r + 14, 0, TAU); g.fill();
      g.fillStyle = col;
      g.beginPath(); g.arc(cx, cy, r * 0.66, 0, TAU); g.fill();
      g.fillStyle = '#5e4336';
      g.beginPath(); g.arc(cx, cy - r * 0.16, r * 0.64, Math.PI * 1.05, Math.PI * 1.95); g.fill();
      g.strokeStyle = '#9a5a4a'; g.lineWidth = 3.5;
      g.beginPath(); g.arc(cx, cy + r * 0.08, r * 0.24, 0.2, Math.PI - 0.2); g.stroke();
    }
    // logótipo "Well's" à direita
    g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillStyle = '#2597d0';
    g.font = 'italic 700 94px "Segoe Script","Georgia",serif';
    g.fillText("Well's", W - 76, 102);
    g.font = '600 38px Arial,Helvetica,sans-serif';
    g.fillStyle = '#1d6f9e';
    g.fillText('Em família', W - 76, 200);
    g.fillText('sentimo-nos', W - 76, 246);
    g.font = 'italic 700 40px Georgia,serif';
    g.fillText("Well's.", W - 76, 294);
    // "Well's" branco na onda inferior
    g.textAlign = 'left';
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.font = 'italic 700 40px Georgia,serif';
    g.fillText("Well's", 42, H - 34);
  }, { emissive: 0.22 }).m;
}

// Faixa azul ondulada na base dos vidros da montra Well's
function matWellsFaixa() {
  return texCanvas(1024, 112, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#2ca0dc';
    g.beginPath(); g.moveTo(0, 32);
    g.bezierCurveTo(W * 0.28, 6, W * 0.65, 52, W, 22);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.fillStyle = '#1e7cb4';
    g.beginPath(); g.moveTo(0, 68);
    g.bezierCurveTo(W * 0.35, 92, W * 0.72, 46, W, 74);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.font = 'italic 700 42px Georgia,serif';
    g.fillText("Well's", 36, 86);
    g.fillText("Well's", 740, 86);
    g.font = '600 24px Arial,sans-serif';
    g.fillText('SAÚDE · BELEZA · BEM-ESTAR', 280, 84);
  }, { alpha: true, alphaTest: 0.05, emissive: 0.2 }).m;
}

// Textura para o totem exterior na rotunda ("CONTINENTE bom dia · Well's · Cafetaria")
function matTotem() {
  return texCanvas(320, 640, (g, W, H) => {
    g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, W, H);
    // topo vermelho Continente
    g.fillStyle = '#dc1c1a'; g.fillRect(0, 0, W, 250);
    // símbolo circular C
    g.strokeStyle = '#ffffff'; g.lineWidth = 14;
    g.beginPath(); g.arc(W / 2, 72, 34, 0.55, TAU - 0.55); g.stroke();
    g.beginPath(); g.arc(W / 2, 72, 16, 0.6, TAU - 0.6); g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 42px Arial,Helvetica,sans-serif';
    g.fillText('CONTINENTE', W / 2, 152);
    g.fillStyle = '#ffb530';
    g.font = 'italic 700 48px "Segoe Script",Georgia,serif';
    g.fillText('bom dia', W / 2, 208);
    // faixa madeira clara
    g.fillStyle = '#d49d5e'; g.fillRect(0, 250, W, 22);
    // bloco Well's
    g.fillStyle = '#2996cf'; g.fillRect(16, 294, W - 32, 118);
    g.fillStyle = '#ffffff';
    g.font = 'italic 700 58px Georgia,serif';
    g.fillText("Well's", W / 2, 355);
    // bloco Cafetaria & Esplanada
    g.fillStyle = '#38322e'; g.fillRect(16, 430, W - 32, 92);
    g.fillStyle = '#f5e7ce';
    g.font = '700 28px Arial,sans-serif';
    g.fillText('CAFETARIA', W / 2, 464);
    g.fillStyle = '#f29a32';
    g.font = '600 22px Arial,sans-serif';
    g.fillText('ESPLANADA', W / 2, 498);
    // horário
    g.fillStyle = '#2a2d30';
    g.font = '700 24px Arial,sans-serif';
    g.fillText('TODOS OS DIAS', W / 2, 562);
    g.fillStyle = '#dc1c1a';
    g.font = '900 30px Arial,sans-serif';
    g.fillText('08:00 – 21:00', W / 2, 602);
  }, { emissive: 0.25 }).m;
}

// Textura dos pequenos quadros pretos da cafetaria na parede da esplanada
function matQuadroEsplanada(titulo, linha1, linha2) {
  return texCanvas(256, 160, (g, W, H) => {
    g.fillStyle = '#1d2022'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#6a5b48'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f0a638'; g.font = '700 28px Arial,sans-serif';
    g.fillText(titulo, W / 2, 42);
    g.fillStyle = '#f4f2ea'; g.font = 'italic 600 24px Georgia,serif';
    g.fillText(linha1, W / 2, 88);
    g.fillText(linha2, W / 2, 124);
  }, { emissive: 0.16 }).m;
}

// Coloca uma chapa plana orientada segundo uma fachada Fac
function chapaFac(f, u0, u1, y0, y1, d, mat, order = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(u1 - u0, y1 - y0), mat);
  m.geometry.rotateY(Math.atan2(f.nx, f.nz)).translate(f.x((u0 + u1) / 2, d), (y0 + y1) / 2, f.z((u0 + u1) / 2, d));
  if (order) m.renderOrder = order;
  m.userData.far = 260;
  w.cull.push(m);
  w.group.add(m);
  return m;
}

// Caixa fechada nas 6 faces orientada segundo uma fachada Fac (para pilares, caixilhos, floreiras e lombas vistos dos dois lados)
function fbox(f, T, u0, u1, y0, y1, d0, d1, col) {
  const x = f.x((u0 + u1) / 2, (d0 + d1) / 2), z = f.z((u0 + u1) / 2, (d0 + d1) / 2);
  T.at(x, z).box(x, y0, z, Math.abs(u1 - u0), y1 - y0, Math.abs(d1 - d0), col, pb, f.rot, 1, 1, true);
}

// Cadeira de esplanada em vime entrançado (antracite ou bege, fiel à foto noturna)
function cadeiraEsplanada(x, z, a, y, cor) {
  const g = FT.at(x, z), c = Math.cos(a), s = Math.sin(a);
  const P = (u, d) => [x + u * c + d * s, z - u * s + d * c];
  const B = (u, d, y0, L, h, D, k) => { const [X, Z] = P(u, d); g.box(X, y + y0, Z, L, h, D, k, pb, a); };
  const esc = cor.map(v => v * 0.80);
  // pernas ligeiramente abertas
  for (const u of [-0.19, 0.19]) {
    B(u, 0.17, 0, 0.032, 0.44, 0.032, esc);
    B(u, -0.19, 0, 0.032, 0.84, 0.032, esc);
  }
  // assento e encosto com textura em malha entrançada
  B(0, 0, 0.43, 0.43, 0.04, 0.42, cor);
  B(0, -0.195, 0.50, 0.43, 0.36, 0.032, cor);
  // ripinhas do entrançado (horizontais e verticais alternadas)
  for (let i = 0; i < 4; i++) B(0, -0.176, 0.53 + i * 0.075, 0.38, 0.035, 0.012, esc);
  for (let i = -2; i <= 2; i++) B(i * 0.075, -0.214, 0.52, 0.034, 0.32, 0.012, esc);
  // barra topo curva
  B(0, -0.195, 0.85, 0.44, 0.032, 0.04, cor);
}

// Mesa quadrada branca da esplanada com pé central, cinzeiro de barro e porta-guardanapos
function mesaEsplanada(x, z, a, y, cadeiras, alt = 0.74) {
  const g = FT.at(x, z);
  // base de alumínio em cruz + coluna central
  g.box(x, y, z, 0.46, 0.025, 0.06, INOX_ES, pb, a);
  g.box(x, y, z, 0.06, 0.025, 0.46, INOX_ES, pb, a);
  g.lathe(x, y + 0.02, z, [[0.032, 0], [0.032, alt - 0.04]], 8, INOX, pb);
  // tampo branco fino quadrado (0.86 x 0.86 m)
  g.box(x, y + alt - 0.03, z, 0.86, 0.032, 0.86, BCO, pb, a);
  // porta-guardanapos de inox e cinzeiro de barro castanho-terracota (como na foto)
  const c = Math.cos(a), s = Math.sin(a);
  g.box(x + 0.08 * c + 0.06 * s, y + alt + 0.002, z - 0.08 * s + 0.06 * c, 0.10, 0.12, 0.05, INOX, pb, a + 0.2);
  g.lathe(x - 0.10 * c - 0.06 * s, y + alt + 0.002, z + 0.10 * s - 0.06 * c, [[0.055, 0], [0.065, 0.03], [0.05, 0.032], [0, 0.015]], 10, TERRA_C, pb);
  trava([x - 0.18, z], [x + 0.18, z], y + alt, 0.34);
  for (const [ox, oz, rot, bege] of cadeiras) {
    const X = x + ox * c + oz * s, Z = z - ox * s + oz * c;
    const h = Math.atan2(x - X, z - Z);
    cadeiraEsplanada(X, Z, h, y, bege ? RATTAN_B : RATTAN_E);
    w.chairs.push([X, Z, h]);
  }
}

// ---------- fachada, cobertura, paredes exteriores, esplanada e zona frontal do Continente
export function continenteFora(w0) {
  const b = w0.B.continente;
  if (!b) return;
  const f = b.F[4], L = f.L;
  const FL = nivelContinente(w0, f);
  const baseY = FL - 0.8;
  const yPala = FL + H_PALA;
  const yTopo = FL + H_TOPO;

  // ponto de referência para o mapa, GPS e missão da Dona Bia (logo à porta principal)
  const uEnt = (PORTA_MAIN[0] + PORTA_MAIN[1]) / 2;
  w0.contDoor = { x: f.x(uEnt, 0.6), z: f.z(uEnt, 0.6) };

  // ---------- 1. PAREDES EXTERIORES LATERAIS E TRASEIRA (F[0], F[1], F[2], F[3])
  const sides = [b.F[0], b.F[1], b.F[2], b.F[3]];
  for (const q of sides) {
    // rodapé cinza liso (0..1.1m) + chapa metálica vertical cinza-claro (1.1..5.05m) + platibanda escura (5.05..5.45m)
    q.wall(0, q.L, baseY, baseY, FL + 1.1, FL + 1.1, 0, CINZA_MD, 14, { gy: FL });
    q.wall(0, q.L, FL + 1.1, FL + 1.1, yTopo - 0.4, yTopo - 0.4, 0, CINZA_CL, 3, { gy: FL });
    q.box(DT, -0.08, q.L + 0.08, yTopo - 0.4, yTopo + 0.05, -0.15, 0.22, CINZA_ES, 'ftblr');
    q.box(DT, -0.12, q.L + 0.12, yTopo + 0.05, yTopo + 0.14, -0.20, 0.26, PRETO, 'ftblr');
  }
  // janelas altas e letreiro na lateral SE (F[3], voltada para quem chega da N373)
  {
    const s = b.F[3];
    for (let i = 0; i < 4; i++) {
      const u = 2.0 + i * 4.1;
      if (u + 2.4 < s.L - 0.8) s.cut(DT, 'winM', u, u + 2.4, FL + 2.45, FL + 3.45, 0.04, rgb(0x9fb4bd));
    }
    // friso de madeira e letreiro CONTINENTE + bom dia na lateral SE
    s.box(DT, 0.5, s.L - 0.2, FL + 3.7, yTopo - 0.42, 0, 0.12, MADEIRA_FD, 'ftblr');
    for (let i = 0; i < 8; i++) {
      const yy = FL + 3.75 + i * 0.16;
      s.box(DT, 0.6, s.L - 0.3, yy, yy + 0.12, 0.12, 0.18, i % 2 ? MADEIRA1 : MADEIRA2, 'ftb');
    }
    letras(DT, s, 'CONTINENTE', s.L * 0.26, s.L * 0.78, FL + 4.02, 0.96, 0.28, VERM, 0.18);
    chapaFac(s, s.L * 0.64, s.L * 0.64 + 2.5, FL + 3.38, FL + 4.04, 0.26, matBomDia());
  }
  // cais de cargas / portão de serviço na lateral NW (F[0], zona traseira)
  {
    const nw = b.F[0];
    nw.cut(DT, 'roll', nw.L - 10.5, nw.L - 6.0, FL - 0.05, FL + 3.4, 0.05, rgb(0x888d90));
    nw.box(DT, nw.L - 11.0, nw.L - 5.5, FL + 3.45, FL + 3.62, 0, 1.4, CINZA_ES, 'ftblr');
    for (let i = 0; i < 4; i++) {
      const u = 4.0 + i * 7.2;
      nw.cut(DT, 'winM', u, u + 2.6, FL + 3.2, FL + 4.1, 0.04, rgb(0x9fb4bd));
    }
  }

  // ---------- 2. COBERTURA PLANA E EQUIPAMENTOS DE AVAC NO TELHADO
  laje(b.P, yTopo, rgb(0xc2c5c3), 10);
  const tetoWalk = w0.addTeto(b.P, () => yTopo, yTopo, 0.15);
  // paredes exteriores laterais/traseira: colisão com teto escalável
  for (const q of sides) {
    const e = w0.addEdge(...q.p, ...q.q, yTopo + 0.3, 0.12);
    if (e) e.tel = tetoWalk;
  }
  // unidades de climatização e claraboias no telhado
  for (const [u, d, W2, D2, H2] of [
    [12, -16, 4.2, 2.8, 1.35], [24, -18, 4.8, 3.0, 1.45],
    [36, -16, 4.2, 2.8, 1.35], [22, -32, 5.2, 3.2, 1.50], [38, -32, 4.0, 2.6, 1.25]
  ]) {
    bx(f.x(u, d), yTopo, f.z(u, d), W2, H2, D2, f.rot, rgb(0xb8bcbe), DT);
    bx(f.x(u, d), yTopo + H2, f.z(u, d), W2 * 0.85, 0.14, D2 * 0.85, f.rot, CINZA_ES, DT);
  }

  // ---------- 3. FACHADA PRINCIPAL F[4]: PALA BRANCA, FRISO DE RIPAS DE MADEIRA E LETREIROS 3D
  // Pala branca saliente que cobre a esplanada (z = -4.0..+0.48) e a entrada/Well's (z = -1.6..+0.48)
  f.box(BT, -0.15, X_ESPL[1] + 0.1, yPala, yPala + 0.14, Z_CAFE - 0.1, 0.48, BCO_PALA, 'ftblr');
  f.box(BT, X_ESPL[1], L + 0.15, yPala, yPala + 0.14, Z_FRENTE - 0.1, 0.48, BCO_PALA, 'ftblr');
  // face inferior luminosa da pala (branca limpa)
  {
    const g = f.g(DT), V = (u, d) => [f.x(u, d), yPala - 0.004, f.z(u, d)];
    g.quad(V(-0.1, Z_CAFE), V(X_ESPL[1], Z_CAFE), V(X_ESPL[1], 0.46), V(-0.1, 0.46), [0.95, 0.95, 0.93, 0.65], aceso(), aceso(), aceso(), aceso(), [0, -1, 0]);
    g.quad(V(X_ESPL[1], Z_FRENTE), V(L + 0.1, Z_FRENTE), V(L + 0.1, 0.46), V(X_ESPL[1], 0.46), [0.95, 0.95, 0.93, 0.65], aceso(), aceso(), aceso(), aceso(), [0, -1, 0]);
  }
  // focos LED embutidos no teto da pala (sobre a esplanada em 2 filas e ao longo do passeio da entrada/Well's)
  for (let u = 1.6; u < X_ESPL[1] - 0.5; u += 2.8) {
    for (const d of [-3.1, -0.9]) {
      const x = f.x(u, d), z = f.z(u, d);
      DT.at(x, z).lathe(x, yPala - 0.025, z, [[0.001, 0], [0.11, 0.005], [0.13, 0.02]], 10, [1, 0.97, 0.88, 0], aceso());
    }
    (w0.luzCafe ||= []).push([f.x(u, -2.0), FL, f.z(u, -2.0), 4.4, FL - 0.1]);
  }
  for (let u = X_ESPL[1] + 1.5; u < L - 1.2; u += 3.4) {
    const x = f.x(u, -0.55), z = f.z(u, -0.55);
    DT.at(x, z).lathe(x, yPala - 0.025, z, [[0.001, 0], [0.11, 0.005], [0.13, 0.02]], 10, [1, 0.97, 0.90, 0], aceso());
    if (u < 39) (w0.luzCafe ||= []).push([f.x(u, 0.2), FL, f.z(u, 0.2), 4.6, FL - 0.1]);
  }

  // Corpo superior da fachada: fundo castanho escuro atrás das ripas + 12 ripas horizontais de madeira clara + remates escuros
  fbox(f, DT, -0.15, L + 0.15, yPala + 0.14, yTopo, -0.18, 0.18, MADEIRA_FD);
  fbox(f, DT, -0.22, L + 0.22, yPala + 0.10, yPala + 0.22, 0.16, 0.44, BRONZE);
  fbox(f, DT, -0.22, L + 0.22, yTopo - 0.24, yTopo + 0.08, -0.20, 0.46, BRONZE);
  for (let i = 0; i < 12; i++) {
    const yy0 = yPala + 0.26 + i * 0.142;
    f.box(DT, -0.10, L + 0.10, yy0, yy0 + 0.105, 0.18, 0.34, i % 2 ? MADEIRA1 : MADEIRA2, 'ftb');
  }
  // divisórias verticais escuras no friso de madeira (como na foto 2)
  const modulos = [0, 6.2, 12.4, 15.6, 21.8, 28.0, 34.2, 40.4, 45.0, L];
  for (const u of modulos) {
    fbox(f, DT, u - 0.08, u + 0.08, yPala + 0.14, yTopo + 0.06, 0.16, 0.39, BRONZE);
  }
  // topo da pala nas pontas (para fechar lateralmente o volume sobre a esplanada e a direita)
  fbox(f, DT, -0.16, 0.06, yPala + 0.10, yTopo + 0.06, Z_CAFE - 0.1, 0.38, BRONZE);
  fbox(f, DT, L - 0.06, L + 0.16, yPala + 0.10, yTopo + 0.06, Z_FRENTE - 0.1, 0.38, BRONZE);

  // Letras 3D vermelhas "CONTINENTE" no topo da fachada (como na foto 2: altas, volumosas e visíveis da rotunda)
  {
    const c0 = 20.0, c1 = 34.4, yL = yTopo + 0.12, hL = 1.65;
    // base metálica discreta + letras 3D extrudidas de d=0..0.38
    fbox(f, DT, c0 - 0.2, c1 + 0.2, yTopo + 0.06, yTopo + 0.14, 0.04, 0.38, CINZA_ES);
    letras(DT, f, 'CONTINENTE', c0, c1, yL, hL, 0.38, VERM, 0.20);
    // tirantes de aço por trás das letras
    for (const u of [c0 + 1.2, c0 + 4.8, c0 + 8.4, c0 + 11.8, c1 - 1.0]) {
      beam(DT, [f.x(u, -0.7), yTopo, f.z(u, -0.7)], [f.x(u, 0.12), yL + hL * 0.72, f.z(u, 0.12)], 0.032, INOX_ES);
    }
    // letreiro cursivo laranja "bom dia" por baixo, montado sobre as ripas de madeira (proporção exata 3.77:1)
    chapaFac(f, 28.6, 33.7, yPala + 0.24, yPala + 1.59, 0.39, matBomDia());
  }

  // Pilares estruturais escuros na borda da pala (como nas fotos 2 e 4, fechados nas 6 faces — livre na 2.ª entrada!)
  for (const u of [0.52, 6.2, 12.4, 15.6, 37.5, 46.4, L - 0.35]) {
    fbox(f, DT, u - 0.11, u + 0.11, FL - 0.2, yPala + 0.04, -0.02, 0.22, BRONZE);
    trava([f.x(u - 0.06, 0.10), f.z(u - 0.06, 0.10)], [f.x(u + 0.06, 0.10), f.z(u + 0.06, 0.10)], yPala, 0.12);
  }

  // ---------- 4. PAREDE DE VIDRO DA FACHADA (CAFETARIA, ENTRADA PRINCIPAL, WELL'S E ALA DIREITA)
  // 4a. Frente envidraçada da Cafetaria (z = Z_CAFE, x = 0.4..15.6), com porta deslizante encostada ao pilar SE [0.6..2.9]
  {
    const zc = Z_CAFE;
    // travessas superior, bandeira e rodapé metálico (6 faces fechadas para vista exterior e interior)
    fbox(f, DT, X_ESPL[0], X_ESPL[1], yPala - 0.08, yPala + 0.02, zc - 0.06, zc + 0.06, CINZA_ES);
    fbox(f, DT, X_ESPL[0], X_ESPL[1], FL + ALT_PORTA, FL + ALT_PORTA + 0.08, zc - 0.06, zc + 0.06, CINZA_ES);
    fbox(f, DT, X_ESPL[0], PORTA_CAFE[0], FL - 0.04, FL + 0.08, zc - 0.06, zc + 0.06, CINZA_ES);
    fbox(f, DT, PORTA_CAFE[1], X_ESPL[1], FL - 0.04, FL + 0.08, zc - 0.06, zc + 0.06, CINZA_ES);
    // prumos verticais + vidros transparentes fixos (vê-se o balcão do bar virado para os vidros!)
    const prumos = [0.4, PORTA_CAFE[0], PORTA_CAFE[1], 5.1, 7.2, 9.3, 11.4, 13.5, X_ESPL[1]];
    for (const u of prumos) fbox(f, DT, u - 0.05, u + 0.05, FL, yPala, zc - 0.06, zc + 0.06, CINZA_ES);
    vidro(f, PORTA_CAFE[1] + 0.05, X_ESPL[1] - 0.05, FL + 0.08, FL + ALT_PORTA, zc);
    vidro(f, X_ESPL[0] + 0.05, X_ESPL[1] - 0.05, FL + ALT_PORTA + 0.08, yPala - 0.08, zc);
    // caixa preta do motor das portas automáticas da esplanada (encostada ao pilar em x = 0.4)
    fbox(f, DT, X_ESPL[0], PORTA_CAFE[1] + 0.20, FL + ALT_PORTA + 0.02, FL + ALT_PORTA + 0.20, zc - 0.06, zc + 0.14, PRETO);
    // dois quadros pretos pequenos na fachada de vidro logo ao lado da porta (como na foto 4)
    chapaFac(f, PORTA_CAFE[1] + 0.45, PORTA_CAFE[1] + 1.15, FL + 1.90, FL + 2.32, zc + 0.08, matQuadroEsplanada('PEQUENO-ALMOÇO', 'Café + Pastel', '1,80 €'));
    chapaFac(f, PORTA_CAFE[1] + 0.45, PORTA_CAFE[1] + 1.15, FL + 1.38, FL + 1.78, zc + 0.08, matQuadroEsplanada('MENU DO DIA', 'Sopa + Prato', '4,95 €'));
    // parede lateral envidraçada de transição entre o recuo da esplanada (z=-4.0) e a linha da entrada (z=-1.6) em x = 15.6
    const trans = new Fac(w0, [f.x(X_ESPL[1], Z_FRENTE), f.z(X_ESPL[1], Z_FRENTE)], [f.x(X_ESPL[1], Z_CAFE), f.z(X_ESPL[1], Z_CAFE)]);
    fbox(trans, DT, 0, trans.L, yPala - 0.08, yPala + 0.02, -0.06, 0.06, CINZA_ES);
    fbox(trans, DT, 0, trans.L, FL + ALT_PORTA, FL + ALT_PORTA + 0.08, -0.06, 0.06, CINZA_ES);
    fbox(trans, DT, 0, trans.L, FL - 0.04, FL + 0.08, -0.06, 0.06, CINZA_ES);
    fbox(trans, DT, trans.L / 2 - 0.04, trans.L / 2 + 0.04, FL, yPala, -0.06, 0.06, CINZA_ES);
    vidro(trans, 0.05, trans.L - 0.05, FL + 0.08, yPala - 0.08, 0);
  }

  // 4b. Entrada Principal + Montra Well's + 2.ª Entrada envidraçada à direita (z = Z_FRENTE, x = 15.6..46.6)
  {
    const zf = Z_FRENTE;
    fbox(f, DT, X_ESPL[1], 46.6, yPala - 0.08, yPala + 0.02, zf - 0.06, zf + 0.06, CINZA_ES);
    fbox(f, DT, X_ESPL[1], 46.6, FL + ALT_PORTA, FL + ALT_PORTA + 0.08, zf - 0.06, zf + 0.06, CINZA_ES);
    fbox(f, DT, X_ESPL[1], PORTA_MAIN[0], FL - 0.04, FL + 0.08, zf - 0.06, zf + 0.06, CINZA_ES);
    fbox(f, DT, PORTA_MAIN[1], PORTA_DIR[0], FL - 0.04, FL + 0.08, zf - 0.06, zf + 0.06, CINZA_ES);
    fbox(f, DT, PORTA_DIR[1], 46.6, FL - 0.04, FL + 0.08, zf - 0.06, zf + 0.06, CINZA_ES);
    const prumos = [15.6, PORTA_MAIN[0], PORTA_MAIN[1], 25.0, 28.2, 31.3, 34.4, 37.5, 40.0, PORTA_DIR[0], PORTA_DIR[1], 46.6];
    for (const u of prumos) fbox(f, DT, u - 0.06, u + 0.06, FL, yPala, zf - 0.06, zf + 0.06, CINZA_ES);
    // vidros transparentes ao lado das portas + montra Well's esquerda + vidro lateral da 2.ª entrada
    vidro(f, 15.66, PORTA_MAIN[0] - 0.06, FL + 0.08, FL + ALT_PORTA, zf);
    vidro(f, PORTA_MAIN[1] + 0.06, 31.24, FL + 0.08, FL + ALT_PORTA, zf);
    vidro(f, 37.56, PORTA_DIR[0] - 0.06, FL + 0.08, FL + ALT_PORTA, zf);
    vidro(f, PORTA_DIR[1] + 0.06, 46.54, FL + 0.08, FL + ALT_PORTA, zf);
    vidro(f, 15.66, 46.54, FL + ALT_PORTA + 0.08, yPala - 0.08, zf);
    // caixas pretas dos sensores/motores das duas entradas automáticas
    fbox(f, DT, PORTA_MAIN[0] - 0.25, PORTA_MAIN[1] + 0.25, FL + ALT_PORTA + 0.02, FL + ALT_PORTA + 0.22, zf - 0.06, zf + 0.16, PRETO);
    fbox(f, DT, PORTA_DIR[0] - 0.25, PORTA_DIR[1] + 0.25, FL + ALT_PORTA + 0.02, FL + ALT_PORTA + 0.22, zf - 0.06, zf + 0.16, PRETO);
    // faixa azul ondulada Well's na base do vidro (25.0..31.3) + grande painel gráfico Well's (31.3..37.5)
    chapaFac(f, 25.06, 31.24, FL + 0.08, FL + 0.72, zf + 0.07, matWellsFaixa(), 8);
    chapaFac(f, 31.36, 37.44, FL + 0.08, FL + ALT_PORTA - 0.02, zf + 0.07, matWellsPainel());
    // remate lateral direito (46.6..L) atrás do parque de carrinhos
    f.wall(46.6, L, baseY, baseY, yPala, yPala, zf, CINZA_CL, 3, { gy: FL });
  }

  // ---------- 5. ESPLANADA DO BAR / CAFETARIA (x = 0.4..15.6, z = -4.0..+0.25) — FIEL À FOTO 4
  // Chão de ladrilho claro contínuo na esplanada e no passeio coberto da entrada
  {
    const quadP = (u0, u1, d0, d1) => [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => [f.x(u, d), f.z(u, d)]);
    laje(quadP(0.0, X_ESPL[1], Z_CAFE - 0.02, 1.15), FL + 0.004, rgb(0xdad8d2), 7);
    laje(quadP(X_ESPL[1], L, Z_FRENTE - 0.02, 1.15), FL + 0.004, rgb(0xd4d2cc), 7);
    // lancil de betão à frente do passeio
    f.box(BT, -0.1, L + 0.1, FL - 0.35, FL + 0.005, 1.06, 1.22, rgb(0xa8a6a0), 'ftlr');
    // rampas rebaixadas diante das duas entradas para acesso fluido a pé e com carrinhos
    f.box(BT, 17.8, 23.4, FL - 0.35, FL - 0.04, 1.16, 1.52, rgb(0x9a9994), 'ftlr');
    f.box(BT, 41.6, 45.8, FL - 0.35, FL - 0.04, 1.16, 1.52, rgb(0x9a9994), 'ftlr');
  }
  // Resguardos de vidro decorados com azulejo preto e branco + floreiras com sebes aparadas (esplanada fechada por fora, acesso só pelo interior do bar!)
  {
    const matAz = matAzulejoVidro();
    const resguardo = (u0, u1) => {
      fbox(f, DT, u0, u1, FL, FL + 0.12, 0.06, 0.14, INOX_ES);
      for (const u of [u0 + 0.03, u1 - 0.03]) {
        fbox(f, DT, u - 0.03, u + 0.03, FL, FL + 1.66, 0.06, 0.14, INOX);
      }
      chapaFac(f, u0 + 0.04, u1 - 0.04, FL + 0.12, FL + 1.64, 0.10, matAz, 7);
    };
    const floreira = (u0, u1) => {
      const m = (u0 + u1) / 2, W2 = u1 - u0;
      fbox(f, DT, u0, u1, FL, FL + 0.44, -0.22, 0.24, CINZA_ES);
      fbox(f, DT, u0 + 0.05, u1 - 0.05, FL + 0.42, FL + 0.46, -0.18, 0.20, rgb(0x4b3b2c));
      w0.wbox(f.x(m, 0.0), FL + 0.44, f.z(m, 0.0), W2 - 0.06, 1.05, 0.56, f.rot, VERDE_S, 9, { v0: 0 });
      w0.wbox(f.x(m, 0.02), FL + 1.15, f.z(m, 0.02), W2 - 0.18, 0.42, 0.46, f.rot, VERDE_S2, 9, { v0: 0 });
      trava([f.x(u0, 0.0), f.z(u0, 0.0)], [f.x(u1, 0.0), f.z(u1, 0.0)], FL + 1.55, 0.28);
    };
    // frente toda fechada de ponta a ponta (x = 0.42..15.58), sem entradas pelo exterior
    floreira(0.45, 1.85);
    resguardo(1.88, 3.95);
    floreira(3.98, 5.35);
    resguardo(5.38, 7.45);
    floreira(7.48, 8.85);
    resguardo(8.88, 10.95);
    floreira(10.98, 12.35);
    resguardo(12.38, 14.35);
    floreira(14.38, 15.55);
    trava([f.x(0.40, 0.10), f.z(0.40, 0.10)], [f.x(15.60, 0.10), f.z(15.60, 0.10)], FL + 1.70, 0.14);

    // lateral SE totalmente fechada (x = 0.42, z = -4.0..+0.12)
    const latE = new Fac(w0, [f.x(0.42, 0.12), f.z(0.42, 0.12)], [f.x(0.42, Z_CAFE), f.z(0.42, Z_CAFE)]);
    fbox(latE, DT, 0, latE.L, FL, FL + 0.12, -0.04, 0.04, INOX_ES);
    for (const u of [0.03, latE.L / 2, latE.L - 0.03]) fbox(latE, DT, u - 0.03, u + 0.03, FL, FL + 1.66, -0.04, 0.04, INOX);
    chapaFac(latE, 0.04, latE.L / 2 - 0.04, FL + 0.12, FL + 1.64, 0, matAz, 7);
    chapaFac(latE, latE.L / 2 + 0.04, latE.L - 0.04, FL + 0.12, FL + 1.64, 0, matAz, 7);
    trava(latE.p, latE.q, FL + 1.70, 0.12);

    // lateral NW entre a divisória de vidro da entrada (z = -1.6) e a frente da esplanada (z = +0.12) — fecha o acesso pelo passeio!
    const latD = new Fac(w0, [f.x(15.58, Z_FRENTE), f.z(15.58, Z_FRENTE)], [f.x(15.58, 0.12), f.z(15.58, 0.12)]);
    fbox(latD, DT, 0, latD.L, FL, FL + 0.12, -0.04, 0.04, INOX_ES);
    for (const u of [0.03, latD.L - 0.03]) fbox(latD, DT, u - 0.03, u + 0.03, FL, FL + 1.66, -0.04, 0.04, INOX);
    chapaFac(latD, 0.04, latD.L - 0.04, FL + 0.12, FL + 1.64, 0, matAz, 7);
    trava(latD.p, latD.q, FL + 1.70, 0.12);
  }

  // Mesas brancas quadradas e cadeiras entrançadas (2 filas sob a pala iluminada, sentáveis!)
  {
    const aF = f.rot;
    // fila exterior (junto aos vidros e sebes, z = -0.95)
    for (const [u, mix] of [[3.6, 0], [6.8, 1], [10.0, 0], [13.2, 1]]) {
      mesaEsplanada(f.x(u, -0.95), f.z(u, -0.95), aF, FL, [
        [-0.68, 0, 0, mix], [0.68, 0, 0, 1 - mix], [0, -0.66, 0, 0]
      ]);
    }
    // fila interior (junto ao vidro do café, z = -3.05, deixando a porta SE [0.6..2.9] completamente livre)
    for (const [u, mix] of [[6.0, 1], [9.4, 0], [12.8, 0]]) {
      mesaEsplanada(f.x(u, -3.05), f.z(u, -3.05), aF, FL, [
        [-0.68, 0, 0, 1 - mix], [0.68, 0, 0, mix], [0, 0.66, 0, mix]
      ]);
    }
    // carro de inox de recolha de tabuleiros (no canto exterior SE junto à floreira, livre da porta)
    {
      const x = f.x(1.15, -0.95), z = f.z(1.15, -0.95);
      const g = FT.at(x, z);
      for (const ox of [-0.26, 0.26]) for (const oz of [-0.22, 0.22]) {
        const px = x + ox * Math.cos(aF) + oz * Math.sin(aF), pz = z - ox * Math.sin(aF) + oz * Math.cos(aF);
        g.box(px, FL + 0.08, pz, 0.025, 1.38, 0.025, INOX, pb, aF);
        g.lathe(px, FL, pz, [[0.04, 0], [0.04, 0.08]], 6, PRETO, pb);
      }
      for (let i = 0; i < 6; i++) g.box(x, FL + 0.24 + i * 0.20, z, 0.54, 0.018, 0.44, INOX_ES, pb, aF);
      g.box(x, FL + 1.44, z, 0.56, 0.025, 0.48, INOX, pb, aF);
      trava([x - 0.12, z], [x + 0.12, z], FL + 1.45, 0.26);
    }
  }

  // ---------- 6. PILARETES METÁLICOS, PASSADEIRA, LOMBA E PARQUE DE CARRINHOS (FOTO 2)
  // Pilaretes cilíndricos de inox ao longo do passeio (z = +0.96, livres diante das duas entradas)
  for (let u = 15.2; u < L - 0.6; u += 1.85) {
    if ((u > 17.8 && u < 22.8) || (u > 41.4 && u < 46.0)) continue;
    const x = f.x(u, 0.96), z = f.z(u, 0.96);
    pole(x, FL - 0.02, z, 0.88, 0.058, INOX, DT, 10);
    DT.at(x, z).lathe(x, FL + 0.84, z, [[0.06, 0], [0.058, 0.04], [0.001, 0.055]], 10, BCO, pb);
    w0.addEdge(x - 0.03, z, x + 0.03, z, FL + 0.9, 0.07);
  }
  // Tapete de asfalto homogéneo em TODO o estacionamento (faixa frontal + parque sob toldos + zonas abertas SE) com marcas consistentes!
  {
    const quadP = (u0, u1, d0, d1) => [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => [f.x(u, d), f.z(u, d)]);
    const yRoad = w0.T0(f.mx, f.mz) + 0.074;
    const ASF_COR = rgb(0x65666a);
    const TINTA_B = rgb(0xd8dada);
    const asfAt = () => ({ aA: [0, 0, 99, 0], aK: 0 });
    // Faixa frontal de circulação com o MESMO asfalto liso (0x65666a) do parque principal
    chao(quadP(-1.0, L + 1.0, 1.22, 6.2), 0, ASF_COR, 0.074, asfAt);
    // passadeira branca principal (6 faixas) + passadeira diante da 2.ª entrada (4 faixas), lisas em tinta de estrada
    for (let i = 0; i < 6; i++) {
      const u0 = 18.2 + i * 0.92;
      chao(quadP(u0, u0 + 0.50, 1.65, 5.15), 0, TINTA_B, 0.082, asfAt);
    }
    for (let i = 0; i < 4; i++) {
      const u0 = 42.1 + i * 0.88;
      chao(quadP(u0, u0 + 0.46, 1.65, 5.15), 0, TINTA_B, 0.082, asfAt);
    }
    // linha de paragem e linha amarela contínua (como na foto 2)
    chao(quadP(24.0, 24.18, 1.6, 5.3), 0, TINTA_B, 0.082, asfAt);
    chao(quadP(14.5, 48.0, 5.72, 5.92), 0, AMAR, 0.083, asfAt);
    // lomba redutora de velocidade amarela e preta (x = 25.4)
    for (let i = 0; i < 8; i++) {
      const d0 = 1.65 + i * 0.45;
      fbox(f, DT, 25.20, 25.62, yRoad - 0.01, yRoad + 0.068, d0, d0 + 0.45, i % 2 ? AMAR : PRETO);
    }
    // seta direcional branca lisa no asfalto (x = 28.5..31.5)
    chao(quadP(28.5, 31.2, 3.28, 3.52), 0, TINTA_B, 0.082, asfAt);
    chao(quadP(28.2, 29.1, 2.98, 3.82), 0, TINTA_B, 0.082, asfAt);
  }

  // Parque de carrinhos sob a pala no extremo direito (x = 46.6..49.4, livre da 2.ª entrada!)
  {
    const aF = f.rot;
    for (const u of [46.6, 48.0, 49.4]) {
      for (const d of [-1.25, 0.15]) pole(f.x(u, d), FL, f.z(u, d), 0.92, 0.03, INOX, FT, 8);
      beam(FT, [f.x(u, -1.25), FL + 0.88, f.z(u, -1.25)], [f.x(u, 0.15), FL + 0.88, f.z(u, 0.15)], 0.025, INOX);
      beam(FT, [f.x(u, -1.25), FL + 0.42, f.z(u, -1.25)], [f.x(u, 0.15), FL + 0.42, f.z(u, 0.15)], 0.022, INOX);
    }
    // 2 filas compactas de carrinhos de compras com pega vermelha Continente
    for (const uRow of [47.3, 48.7]) {
      for (let i = 0; i < 6; i++) {
        const d = -1.05 + i * 0.24;
        const x = f.x(uRow, d), z = f.z(uRow, d), g = FT.at(x, z);
        g.box(x, FL + 0.42, z, 0.56, 0.46, 0.52, INOX, pb, aF);
        g.box(x, FL + 0.08, z, 0.52, 0.04, 0.48, INOX_ES, pb, aF);
        g.box(f.x(uRow, d + 0.26), FL + 0.92, f.z(uRow, d + 0.26), 0.58, 0.055, 0.055, VERM, pb, aF);
      }
      trava([f.x(uRow - 0.35, -1.2), f.z(uRow - 0.35, -1.2)], [f.x(uRow + 0.35, 0.15), f.z(uRow + 0.35, 0.15)], FL + 0.95, 0.4);
    }
    // caixote do lixo preto junto ao passeio (como na foto 2)
    const lx = f.x(38.6, 0.55), lz = f.z(38.6, 0.55);
    DT.at(lx, lz).lathe(lx, FL, lz, [[0.20, 0], [0.24, 0.72], [0.26, 0.78], [0.22, 0.94], [0, 0.96]], 10, PRETO, pb);
    w0.addEdge(lx - 0.1, lz, lx + 0.1, lz, FL + 0.95, 0.22);
  }

  // ---------- 7. TOTEM EXTERIOR JUNTO À ROTUNDA E CIPRESTES NA LATERAL SE
  {
    const tx = -397, tz = -322, ty = w0.H(tx, tz), ang = f.rot + Math.PI / 2;
    const g = DT.at(tx, tz);
    // base cinza e corpo vertical alto do totem Continente Bom Dia
    bx(tx, ty - 0.1, tz, 1.9, 0.35, 0.65, ang, CINZA_ES);
    bx(tx, ty + 0.25, tz, 1.65, 7.8, 0.42, ang, rgb(0xe6e6e2));
    bx(tx, ty + 7.95, tz, 1.72, 0.18, 0.48, ang, VERM);
    const mt = matTotem();
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 3.12), mt);
      const nx = Math.sin(ang) * s, nz = Math.cos(ang) * s;
      m.geometry.rotateY(ang + (s < 0 ? Math.PI : 0)).translate(tx + nx * 0.225, ty + 6.3, tz + nz * 0.225);
      m.userData.far = 350; w0.cull.push(m); w0.group.add(m);
    }
    w0.addEdge(tx - 0.8, tz, tx + 0.8, tz, ty + 8.1, 0.35);
  }
  // ---------- 8. PAVIMENTO HOMOGÉNEO DE TODOS OS ESTACIONAMENTOS + MARCAS BRANCAS CONSISTENTES (TOLDOS + ZONA ABERTA SE)
  {
    const ASF_COR = rgb(0x65666a);
    const TINTA_B = rgb(0xd8dada);
    const asfAt = () => ({ aA: [0, 0, 99, 0], aK: 0 });

    // 8a. Tapete de asfalto liso ESTRITAMENTE dentro dos limites reais do parque sob os toldos
    // (sem invadir passeios, lancis, árvores nem o relvado da rotunda!)
    chao([
      [-440.2, -313.2], [-437.4, -315.4], [-419.8, -324.4], [-416.2, -323.5],
      [-408.5, -310.8], [-403.5, -303.6], [-399.8, -297.6], [-392.4, -285.8],
      [-392.0, -282.8], [-392.5, -273.6], [-403.8, -265.2], [-413.0, -270.0]
    ], 0, ASF_COR, 0.060, asfAt);

    // 8b. Marcas brancas consistentes (0,11 m x 2,55 m x 5,0 m) exatamente alinhadas sob os 4 toldos de largos.js!
    const ux = 0.806, uz = -0.591, vx = -uz, vz = ux, LW = 0.055;
    for (const [cx, cz, Lc, Dc] of [[-421.3, -310.5, 18.7, 10.6], [-413.8, -298.6, 18.7, 10.6], [-406.5, -285.8, 18.7, 10.0], [-401.1, -273.1, 12.7, 7.6]]) {
      const k = Math.floor((Lc - 0.6) / 2.55), meioL = k * 2.55 / 2, prof = Math.min(5.0, Dc / 2 + 0.15);
      const Q = (u, v) => [cx + ux * u + vx * v, cz + uz * u + vz * v];
      const ret = (u0, u1, v0, v1) => [Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1)];
      // linha central contínua sob os pilares em V + separadores perpendiculares de todos os lugares dos dois lados
      chao(ret(-meioL, meioL, -LW, LW), 0, TINTA_B, 0.066, asfAt);
      for (let i = 0; i <= k; i++) {
        const u = -meioL + i * 2.55;
        chao(ret(u - LW, u + LW, -prof, prof), 0, TINTA_B, 0.066, asfAt);
      }
    }

    // 8c. Parque aberto (sem toldos) na zona de terra/relva SE com o MESMO asfalto (0x65666a) e as MESMAS marcas (0,11 m x 2,55 m x 5,0 m)!
    const ox = -409.8, oz = -262.2, tx = -0.5584, tz = 0.8296, nx = -0.8296, nz = -0.5584;
    const P = (s, n) => [ox + tx * s + nx * n, oz + tz * s + nz * n];
    const quadSN = (s0, s1, n0, n1) => [P(s0, n0), P(s1, n0), P(s1, n1), P(s0, n1)];

    // Zona A: interior completo da gota SE (entre Road 169 e Road 171)
    chao([
      [-412.6, -269.6], [-410.8, -266.2], [-410.6, -263.6], [-411.4, -261.2],
      [-424.6, -242.0], [-426.6, -241.4], [-430.4, -244.4], [-433.0, -247.6],
      [-434.2, -251.4], [-432.6, -255.8], [-430.4, -259.2]
    ], 0, ASF_COR, 0.060, asfAt);

    // Zona B: bolsa aberta do lado nascente da Road 169 (onde estava a placa Elvas/Portalegre)
    chao([
      [-408.2, -268.2], [-407.2, -265.6], [-407.0, -263.4], P(0.0, -1.9),
      P(22.2, -1.9), P(22.2, -8.4), P(-2.0, -8.4), [-402.0, -266.8]
    ], 0, ASF_COR, 0.060, asfAt);

    const pintaFila = (sIni, nLug, nFront, nBack, dirCar) => {
      const passo = 2.55, sFim = sIni + nLug * passo;
      // linha traseira contínua + separadores brancos lisos com largura idêntica (0,11 m) às filas dos toldos
      chao(quadSN(sIni, sFim, nBack - LW, nBack + LW), 0, TINTA_B, 0.066, asfAt);
      for (let i = 0; i <= nLug; i++) {
        const s = sIni + i * passo;
        chao(quadSN(s - LW, s + LW, Math.min(nFront, nBack), Math.max(nFront, nBack)), 0, TINTA_B, 0.066, asfAt);
      }
      const nMid = (nFront + nBack) / 2, hCar = Math.atan2(nx * dirCar, nz * dirCar);
      for (let i = 0; i < nLug; i++) {
        const sc = sIni + (i + 0.5) * passo, [cx, cz] = P(sc, nMid);
        const [bxp, bzp] = P(sc, nBack + Math.sign(nFront - nBack) * 0.55);
        bx(bxp, w0.H(bxp, bzp) - 0.01, bzp, 1.55, 0.11, 0.16, -Math.atan2(tz, tx), CINZA_MD, FT);
        w0.vagas.push([cx, cz, hCar, 0.55]);
      }
    };
    pintaFila(0.4, 8, 2.2, 7.2, -1);
    pintaFila(10.6, 4, 12.6, 7.6, 1);
    pintaFila(0.6, 8, -2.2, -7.2, 1);
  }

  // regista a pala e o interior no teto da câmara para não furar a cobertura
  const polyPala = [[0, Z_CAFE], [X_ESPL[1], Z_CAFE], [X_ESPL[1], 0.5], [0, 0.5]].map(([u, d]) => [f.x(u, d), f.z(u, d)]);
  const polyEnt = [[X_ESPL[1], Z_FRENTE], [L, Z_FRENTE], [L, 0.5], [X_ESPL[1], 0.5]].map(([u, d]) => [f.x(u, d), f.z(u, d)]);
  (w0.interiores ||= []).push(
    { em: (x, z) => w0.inPoly(x, z, polyPala), y: yPala },
    { em: (x, z) => w0.inPoly(x, z, polyEnt), y: yPala },
    { em: (x, z) => w0.inPoly(x, z, b.P), y: FL + H_TETO }
  );
}
