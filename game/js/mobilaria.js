// Prédio da Rua 25 de Abril com as lojas todas: cabeleireiro, informática, a porta de vidro e a Mobilária, e por cima a Informeeting.
// Segue a fotografia e o Street View (outubro de 2024): rés do chão em granito cinzento com rodapé de pedra clara, caixilhos vermelhos, toldos bege, faixa vermelha e amarela no primeiro andar.
// Os nomes vão em letra simples; os emblemas das marcas não foram copiados. O interior da Mobilária está em mobilaria_dentro.js.
// Medidas: u ao longo da frente, da esquerda para a direita de quem olha da rua; d para fora; alturas a contar do chão da Mobilária.
import { THREE, Geo, rgb, lerp, hash } from './util.js';
import { fac, fachada, quadro, moldura, grelha, caixa } from './entrar.js';
import { w, BT, DT, FT, pb, beam } from './places.js';
import { COR as C } from './houses.js';
import { LISO } from './casco.js';

export const CASA_MOB = 1729, VIZINHA = 2737;
export const MOB = { X0: 8.22, X1: 12.93, ZF: -11.2, ZM: -8, TETO: 2.86, JAN: [8.72, 10.78, .74, 2.34], PORTA: [11.06, 12.34], ALT: 2.4 };
const GRAN = rgb(0x9a9c9e), GRANE = rgb(0x85888b), CLARA = rgb(0xd3cec2), BRANCO = rgb(0xf3f2ee), VERM = rgb(0xb01c26), BEGE = rgb(0xe3d9c3), ALU = rgb(0xa9adb0), PRETO = rgb(0x1b1c1e), CAIXA = rgb(0xe9e7e0);
export const MOBILARIA = { [CASA_MOB]: { bare: 1, one: 1, open: 1, oca: 1, nochim: 1, nof: [1], h: 7.36, wall: BRANCO, wk: LISO, roof: 'gable', rid: 1, sl: .16, over: .12, rc: rgb(0xb4684a) } };

export function preparaMobilaria(T) {
  T.shops[62][2] = CASA_MOB;                             // a Informeeting é o primeiro andar deste prédio, não a casa do lado
  T.b[VIZINHA][1] = 39; T.vis[VIZINHA] = { n: 1, r: 'gable', w: 'branco', f: 'cinza', b: ['cinza', .6], u: ['winB', 'bco'], d: 'castanho', E: { 1: 'w w d w' } };
}

// folha única com os letreiros todos, para se desenharem de uma vez
const REG = {}, LF = 2048, AF = 1024;
const reg = (k, x, y, l, a) => { REG[k] = [x, y, l, a]; return REG[k]; };
function folha() {
  const c = document.createElement('canvas'); c.width = LF; c.height = AF; const g = c.getContext('2d'), FO = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';
  const area = (k, x, y, l, a, cor, f) => { reg(k, x, y, l, a); g.save(); g.beginPath(); g.rect(x, y, l, a); g.clip(); g.translate(x, y); g.fillStyle = cor; g.fillRect(0, 0, l, a); f?.(l, a); g.restore(); };
  const txt = (t, x, y, f, cor, al = 'center') => { g.font = f; g.fillStyle = cor; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const pano = (l, a) => { for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,104,78,${.02 + hash(i, 3) * .035})`; g.fillRect(hash(i, 1) * l, 0, 3 + hash(i, 2) * 22, a); } };
  area('mob', 0, 0, 1100, 128, '#e4dcc9', (l, a) => { pano(l, a); txt('MOBILÁRIA', 640, 48, `600 74px ${FO}`, '#1d3b34'); txt('Sociedade de Mediação Imobiliária', 640, 102, `500 34px ${FO}`, '#1d3b34'); });
  area('ter', 0, 136, 900, 128, '#e2d8c1', (l, a) => { pano(l, a); txt('Teresa Lopes Cabeleireiro', l / 2, 66, 'italic 66px "Brush Script MT","Segoe Script","Comic Sans MS",cursive', '#3a3a38'); });
  area('aux', 910, 136, 900, 128, '#e4dcc9', (l, a) => { pano(l, a); txt('auxitecla', 520, 60, `italic 600 88px ${FO}`, '#b3242c'); txt('informática', 770, 78, `500 36px ${FO}`, '#55565a'); });
  area('fai', 0, 272, 2048, 116, '#b32636', (l, a) => { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,220,220,${hash(i, 5) * .06})`; g.fillRect(hash(i, 6) * l, 0, 40, a); } ['Seguros', 'Projectos', 'Contabilidade', 'Informática', 'Consultoria', 'Formação'].forEach((t, i) => txt(t, l * (i + .5) / 6, 60, `italic 500 60px ${FO}`, '#f3d9c0')); g.fillStyle = 'rgba(255,240,230,.5)'; g.fillRect(l / 2 - 1, 0, 3, a); });
  area('inf', 0, 396, 1000, 170, '#ead08e', (l, a) => { txt('informeeting', l / 2, 88, `italic 600 128px ${FO}`, '#a5283a'); });
  area('pla', 1010, 396, 760, 190, '#f1efea', (l, a) => { g.strokeStyle = '#1f6a50'; g.lineWidth = 9; g.strokeRect(4, 4, l - 8, a - 8); txt('MOBILÁRIA', l / 2, 84, `700 112px ${FO}`, '#8e1f2c'); txt('SOCIEDADE DE MEDIAÇÃO IMOBILIÁRIA, LDA', l / 2, 160, `600 30px ${FO}`, '#8a6a3a'); });
  area('vin', 1780, 396, 200, 130, '#c23a3e', (l, a) => { txt('informeeting', l / 2, a / 2, `italic 600 36px ${FO}`, '#f3dfb0'); }); area('seg', 1780, 534, 200, 130, '#1f4a94', (l, a) => { g.fillStyle = '#e8ecf2'; g.fillRect(8, 8, l - 16, 74); txt('SEGUROS', l / 2, 46, `700 46px ${FO}`, '#1f4a94'); txt('mediação', l / 2, 104, `500 28px ${FO}`, '#fff'); });
  area('tel', 0, 574, 520, 100, '#1f9cc0', (l, a) => { txt('NET · TV · VOZ', l / 2, a / 2, `700 54px ${FO}`, '#fff'); });
  // montra da informática: cartaz colorido, anúncios e uma mesa de portáteis
  area('mon', 0, 682, 640, 342, '#23272c', (l, a) => { g.fillStyle = '#c9d6d8'; g.fillRect(200, 70, 330, 190); for (let i = 0; i < 26; i++) { g.fillStyle = ['#7fb7a8', '#e0a08e', '#8fa9c4', '#e6d9b0', '#c46a5c'][i % 5]; g.fillRect(200 + hash(i, 1) * 290, 70 + hash(i, 2) * 160, 24 + hash(i, 3) * 40, 16 + hash(i, 4) * 40); } g.fillStyle = '#c8362f'; g.fillRect(20, 120, 190, 170); ['REPARAÇÕES', 'PORTÁTEIS', 'TINTEIROS', 'REDES'].forEach((t, i) => txt(t, 32, 146 + i * 38, `600 32px ${FO}`, '#fff', 'left')); g.fillStyle = '#e9ecee'; for (let i = 0; i < 4; i++) { g.fillRect(552, 40 + i * 62, 70, 48); g.fillStyle = i % 2 ? '#3f6fa8' : '#3a3d42'; g.fillRect(558, 46 + i * 62, 58, 30); g.fillStyle = '#e9ecee'; } g.fillStyle = '#17191c'; g.fillRect(0, 292, l, 50); for (let i = 0; i < 7; i++) { g.fillStyle = '#4a4e55'; g.fillRect(40 + i * 86, 282, 54, 10); } });
  // porta do cabeleireiro, vista pelo vidro
  area('cab', 650, 682, 420, 342, '#262a2c', (l, a) => { const q = g.createLinearGradient(0, 0, 0, a); q.addColorStop(0, '#37505a'); q.addColorStop(.5, '#2b2f30'); q.addColorStop(1, '#6b4a3a'); g.fillStyle = q; g.fillRect(0, 0, l, a); g.fillStyle = '#cfd6d6'; g.fillRect(60, 120, 80, 110); g.fillStyle = '#1b1d1f'; g.fillRect(250, 190, 70, 90); g.fillRect(240, 160, 14, 70); g.fillStyle = '#55794a'; for (let i = 0; i < 16; i++) g.fillRect(30 + hash(i, 1) * 60, 250 + hash(i, 2) * 50, 16, 7); txt('Teresa', 100, 60, 'italic 44px "Brush Script MT",cursive', '#d5dcdc'); g.save(); g.translate(388, 170); g.rotate(-Math.PI / 2); txt('cabeleireiro', 0, 0, `500 58px ${FO}`, '#cfd8d8'); g.restore(); });
  area('ala', 1080, 682, 96, 120, '#1a1a18', (l, a) => { g.fillStyle = '#e8c832'; g.fillRect(6, 6, l - 12, 26); g.fillRect(6, 92, l - 12, 20); txt('ALARME', l / 2, 20, `700 22px ${FO}`, '#1a1a18'); txt('24 H', l / 2, 62, `700 34px ${FO}`, '#e8c832'); });
  area('avi', 1184, 682, 170, 300, '#f0efec', (l, a) => { txt('HORÁRIO', l / 2, 30, `700 34px ${FO}`, '#1d3b34'); ['2ª a 6ª feira', '9h30 – 13h00', '15h00 – 19h00', '', 'Sábado', '9h30 – 13h00'].forEach((t, i) => txt(t, l / 2, 80 + i * 32, `500 26px ${FO}`, '#33373a')); g.strokeStyle = '#1d3b34'; g.lineWidth = 3; g.strokeRect(6, 6, l - 12, a - 12); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
}

export function mobilaria() {
  const f = w.B[CASA_MOB]?.F[1]; if (!f) return; const L = f.L, { JAN, PORTA, ALT } = MOB, Z = Math.max(f.gy(PORTA[0]), f.gy(PORTA[1]), f.gy(9.6)) + .06, T1 = 3.42, EA = w.B[CASA_MOB].eave - Z, baixo = Math.min(f.gy(0), f.gy(L)) - .5;
  const mat = folha(), pl = new Geo({ uv: 2 }), W1 = [1, 1, 1], uv = (k, a, b) => { const [x, y, l, h] = REG[k]; return { uv: [(x + 1 + a * (l - 2)) / LF, 1 - (y + 1 + (1 - b) * (h - 2)) / AF] }; };
  // cola um pedaço da folha na parede: d em baixo e e em cima, para os panos inclinados
  const cola = (q, k, u0, u1, y0, y1, d, e = d, c = W1) => pl.quad([q.x(u0, d), Z + y0, q.z(u0, d)], [q.x(u1, d), Z + y0, q.z(u1, d)], [q.x(u1, e), Z + y1, q.z(u1, e)], [q.x(u0, e), Z + y1, q.z(u0, e)], c, uv(k, 0, 0), uv(k, 1, 0), uv(k, 1, 1), uv(k, 0, 1), [q.nx, 0, q.nz]);

  // ---------- paredes: granito em baixo, cal em cima, com os vãos nos sítios da fotografia
  const cinz = { ml: CLARA, mL: .1, ms: .03, c: VERM, e: .055 };
  fachada(f, baixo, Z + T1, [
    ['j', 1.35, 3.0, 0, 2.38, { c: VERM, n: 2, int: 0, fundo: rgb(0x23282a), peit: 0, e: .05 }],
    ['j', 4.3, 6.05, .76, 2.34, { ...cinz, n: 1, fundo: PRETO }],
    ['p', 6.98, 7.86, 0, 2.42, { c: ALU, vd: 0, ml: CLARA, mL: .09 }],
    ['j', JAN[0], JAN[1], JAN[2], JAN[3], { ...cinz, n: 1, int: 1 }],
    ['o', PORTA[0], PORTA[1], 0, ALT, { c: ALU, ml: CLARA, mL: .1, sol: CLARA }]
  ], GRAN, LISO, { z: Z, y: Z, gy: Z });
  const alto = { ml: GRAN, mL: .13, ms: .04, c: VERM, e: .06, curt: 1, cc: rgb(0xb9c3c4), fundo: rgb(0x4c5a60), peit: 0 };
  fachada(f, Z + T1, Z + EA, [
    ['j', 1.25, 2.95, 4.12, 5.42, { ...alto, n: 2 }], ['j', 4.36, 5.02, 4.12, 5.4, { ...alto, n: 2 }], ['j', 5.42, 6.1, 4.12, 5.4, { ...alto, n: 2 }],
    ['j', 8.72, 9.84, 4.2, 5.52, { ...alto, n: 2 }], ['j', 10.9, 12.05, 4.2, 5.52, { ...alto, n: 2 }]
  ], BRANCO, LISO, { z: Z, livre: 1, gy: Z });
  // painel de tijolo de vidro
  f.box(DT, 6.9, 7.74, Z + 3.72, Z + 5.52, 0, .02, rgb(0xaebfc6), 'ftblr'); moldura(f, 6.9, 7.74, Z + 3.72, Z + 5.52, GRAN, .13, .05); for (let i = 0; i <= 6; i++) f.box(DT, 6.9 + i * .14 - .009, 6.9 + i * .14 + .009, Z + 3.72, Z + 5.52, .02, .032, CAIXA, 'flr'); for (let i = 0; i <= 13; i++) f.box(DT, 6.9, 7.74, Z + 3.72 + i * .1385 - .009, Z + 3.72 + i * .1385 + .009, .02, .032, CAIXA, 'ftb'); for (let i = 0; i < 6; i++) for (let j = 0; j < 13; j++) if (hash(i, j) < .6) f.box(DT, 6.94 + i * .14, 7.01 + i * .14, Z + 3.77 + j * .1385, Z + 3.82 + j * .1385, .02, .026, rgb(0xd7e4e8), 'f');
  // rodapé de pedra clara, juntas do granito, calha branca com os cabos e cornija
  { const V = [[1.25, 3.1, 0], [6.89, 7.95, 0], [PORTA[0] - .1, PORTA[1] + .1, 0]]; let u = 0; for (const [a, b] of [...V, [L, L]]) { if (a > u + .02) { f.box(BT, u, a, baixo, Z + .62, 0, .035, CLARA, 'ftlr'); for (let k = Math.ceil(u / .62); k * .62 < a; k++) if (k * .62 > u + .05) f.box(DT, k * .62 - .004, k * .62 + .004, Z - .2, Z + .62, .035, .037, rgb(0xaaa598), 'f'); } u = b; } }
  for (const y of [1.55, 2.62]) for (const [a, b] of [[0, 1.2], [3.1, 4.15], [6.2, 6.85], [8, 8.58]]) f.box(DT, a, b, Z + y, Z + y + .008, 0, .003, GRANE, 'f'); for (const u of [.6, 3.6, 6.5, 8.25, 12.75]) f.box(DT, u, u + .008, Z + .62, Z + T1, 0, .003, GRANE, 'f');
  f.box(DT, 0, L - .25, Z + 2.93, Z + 3.03, 0, .06, BRANCO, 'ftblr'); beam(DT, [f.x(0, .08), Z + 3.05, f.z(0, .08)], [f.x(L - .3, .08), Z + 3.04, f.z(L - .3, .08)], .012, PRETO); f.box(BT, 0, L, Z + EA - .2, Z + EA - .02, 0, .1, BRANCO, 'ftblr');
  // cunhais e a emenda com o telhado
  f.box(BT, 0, L, Z + T1 - .03, Z + T1 + .02, 0, .03, GRANE, 'ftblr');

  // ---------- toldos: caixa, pano inclinado e a aba com o nome
  const toldo = (a, b, y, D, q, k, g0 = 0, g1 = 1) => { f.box(DT, a - .05, b + .05, y, y + .12, 0, .16, BRANCO, 'ftblr'); const g = f.g(DT), P = (u, d, h) => [f.x(u, d), Z + h, f.z(u, d)], yb = y - q, N = [f.nx * .35, .92, f.nz * .35], n = 6; const Y = y - Z; for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), r = lerp(a, b, (i + 1) / n), c = BEGE.map(v => v * (.97 + hash(i, a) * .06)); g.quad(P(p, D, Y - q), P(r, D, Y - q), P(r, .1, Y + .06), P(p, .1, Y + .06), c, pb, pb, pb, pb, N); g.quad(P(r, D, Y - q - .02), P(p, D, Y - q - .02), P(p, .1, Y + .04), P(r, .1, Y + .04), c.map(v => v * .72), pb, pb, pb, pb, [0, -1, 0]); }
    for (const [u, s] of [[a, -1], [b, 1]]) { g.tri(P(u, .1, Y + .05), P(u, D, Y - q), P(u, .1, Y - q), BEGE.map(v => v * .86), pb, pb, pb, [f.dx * s, 0, f.dz * s]); beam(DT, P(u, .05, Y - .42), P(u, D - .02, Y - q), .014, rgb(0xd9d9d4)); }
    cola(f, k, a, b, Y - q - .3, Y - q + .005, D + .012); g.quad(P(b, D, Y - q - .3), P(a, D, Y - q - .3), P(a, D, Y - q), P(b, D, Y - q), BEGE.map(v => v * .7), pb, pb, pb, pb, [-f.nx, 0, -f.nz]); };
  toldo(1.0, 3.35, Z + 2.92, .95, .42, 'ter'); toldo(4.05, 6.45, Z + 2.92, .85, .34, 'aux'); toldo(8.32, 12.5, Z + 2.92, 1.0, .4, 'mob');

  // ---------- primeiro andar: faixa vermelha, painel amarelo, placa da Mobilária com telheiro verde e placas de topo
  f.box(DT, 4.95, 11.35, Z + 5.68, Z + 6.06, 0, .12, VERM.map(v => v * .9), 'ftblr'); cola(f, 'fai', 4.95, 11.35, 5.68, 6.06, .134); f.box(DT, 6.6, 9.55, Z + 6.07, Z + 6.56, 0, .08, rgb(0xd9c284), 'ftblr'); cola(f, 'inf', 6.6, 9.55, 6.07, 6.56, .094);
  f.box(DT, 8.86, 11.6, Z + 3.34, Z + 3.98, 0, .1, rgb(0x1f6a50), 'ftblr'); cola(f, 'pla', 8.88, 11.58, 3.36, 3.96, .116); f.box(DT, 8.8, 11.66, Z + 3.99, Z + 4.05, 0, .3, rgb(0x1d4f3a), 'ftblr'); for (let i = 0; i < 20; i++) caixa(f.x(8.88 + i * .142, .17), Z + 4.05, f.z(8.88 + i * .142, .17), .1, .045, .28, f.rot, rgb(i % 3 ? 0x2a6648 : 0x8a5a34), DT);
  for (const [k, y, D] of [['vin', 4.7, .62], ['seg', 3.72, .78]]) { const p = [f.x(.22, .06), f.z(.22, .06)], q = [f.x(.22, D), f.z(.22, D)], a = fac(q, p), b = fac(p, q), m = Math.hypot(q[0] - p[0], q[1] - p[1]); a.box(DT, 0, m, Z + y, Z + y + .5, -.05, .05, rgb(0xd9d6cc), 'ftblr'); cola(a, k, .02, m - .02, y + .02, y + .48, .064); cola(b, k, .02, m - .02, y + .02, y + .48, .064); }

  // ---------- rés do chão: o que se vê nos vidros, puxadores, correio, contadores, alarmes e tubo de queda
  cola(f, 'cab', 1.4, 2.95, .04, 2.33, -.135); f.box(DT, 1.22, 1.36, Z, Z + 2.4, -.1, .02, VERM, 'ftlr'); f.box(DT, 2.99, 3.05, Z, Z + 2.4, -.1, .02, VERM, 'ftlr'); for (const u of [2.06, 2.29]) f.box(DT, u - .012, u + .012, Z + .95, Z + 1.35, -.07, -.045, rgb(0xc9a45a), 'ftblr'); f.box(BT, 1.25, 3.1, baixo, Z + .01, -.12, .05, CLARA, 'ft');
  cola(f, 'mon', 4.36, 5.99, .82, 2.28, -.135); f.plain(DT, 7.06, 7.78, Z + .1, Z + 2.02, -.07, rgb(0x5f7377)); quadro(f, 7.02, 7.82, Z + .04, Z + 2.06, -.06, ALU, .05); cola(f, 'tel', 7.0, 7.84, 2.08, 2.36, -.055); f.box(DT, 7.1, 7.13, Z + .92, Z + 1.3, -.05, -.02, ALU, 'ftblr'); cola(f, 'avi', 7.5, 7.7, 1.45, 1.8, -.06);
  const cx = (u0, u1, y0, y1, c = CAIXA, d = .07) => f.box(DT, u0, u1, Z + y0, Z + y1, 0, d, c, 'ftblr'); cx(6.3, 6.62, 1.42, 1.86, rgb(0xd8c48e), .13); cx(6.68, 6.85, 1.2, 1.72); f.box(DT, 6.735, 6.795, Z + 1.38, Z + 1.6, .07, .075, PRETO, 'f'); cx(8.02, 8.18, 1.35, 1.78); f.box(DT, 8.07, 8.13, Z + 1.48, Z + 1.68, .07, .075, PRETO, 'f'); cx(8.2, 8.55, 1.2, 1.78); cx(.75, 1.1, .95, 1.4, CAIXA, .1); cx(3.4, 3.6, 1.3, 1.75); f.box(DT, 3.46, 3.54, Z + 1.42, Z + 1.62, .07, .075, PRETO, 'f'); cx(3.24, 3.32, .72, .9, rgb(0xe6d9a8), .02);
  cx(12.56, 12.86, 1.12, 1.62, rgb(0xf4f3f0), .16); f.box(DT, 12.64, 12.78, Z + 1.52, Z + 1.545, .16, .163, PRETO, 'f'); cola(f, 'ala', 12.55, 12.82, 2.02, 2.36, .012); cola(f, 'ala', 6.66, 6.86, 2.5, 2.74, .012); for (const [u, y] of [[.62, .72], [8.24, .88], [6.45, .42]]) { const [x, z] = [f.x(u, .02), f.z(u, .02)]; for (let i = 0; i < 6; i++) caixa(x, Z + y - .1 + i * .035, z, [.12, .19, .22, .22, .19, .12][i], .034, .03, f.rot, PRETO, DT); }
  { const P = (u, d, y) => [f.x(u, d), Z + y, f.z(u, d)]; for (const [a, b] of [[P(12.72, .14, EA - .1), P(12.72, .14, 3.95)], [P(12.72, .14, 3.95), P(12.98, .1, 3.62)], [P(12.98, .1, 3.62), P(12.98, .1, -.1)]]) beam(DT, a, b, .05, rgb(0xeceae4)); for (let i = 0; i < 4; i++) { let p = P(12.9, .12, 3.05); for (let k = 1; k <= 5; k++) { const q = P(12.9 + k * .07 * (i % 2 ? 1 : -1.6) * hash(i, k), .12 + hash(k, i) * .08, 3.05 + (hash(i, k + 4) - .5) * .3); beam(DT, p, q, .008, PRETO); p = q; } } }
  // sinal luminoso dentro da montra e entrada de luz para a noite
  (w.luzCafe ||= []).push([f.x(10.4, .9), Z, f.z(10.4, .9), 4.2]); (w.luzCafe ||= []).push([f.x(5.2, .8), Z, f.z(5.2, .8), 2.6]);
  { const m = new THREE.Mesh(pl.build(), mat); m.userData.far = 160; m.geometry.computeBoundingSphere(); m.boundingSphere = m.geometry.boundingSphere; w.cull.push(m); w.group.add(m); }
  const s = (i, a, b) => { const u = (a + b) / 2; w.shopAt.push({ so: 1, i, text: w.T.shops[i][0], type: 's', f, u, a, b, x: f.x(u, 1.1), z: f.z(u, 1.1), h: Math.atan2(-f.nx, -f.nz), y: Z }); }; s(18, ...PORTA); s(62, 6.98, 7.86); w.mobilaria = { f, Z };
}
