import { w, BT, DT, FT, GT, LT, A, S, pb, P3, vol, solid, sg, bx, pole, beam, line, chao, quadF, row, face } from './places.js';
import { Fac } from './houses.js';
import { E } from './mats.js';
import { rgb, clamp, lerp, hash, TAU } from './util.js';
import { aceso } from './entrar.js';
import { estadioExtras } from './estadio_extra.js';

// Estádio Capitão César Correia (S. C. Campomaiorense):
// - Bancadas Oeste (central coberta + cabines de imprensa), Norte (coberta + escadas amarelas), Sul (descoberta verde/branco) e Este (riscas diagonais verde/branco + "SCC" + escadas amarelas).
// - 4 túneis transitáveis por baixo das bancadas com acesso às escadas/bancadas.
// - Vedação hexagonal perimetral exterior a fechar todos os vãos entre bancadas.
// - Vedação hexagonal em torno do relvado com 4 portas abertas (uma em cada lado).
// - 2 estátuas de leões sentados em pedra sobre pilares a ladear o caminho de acesso.
// O relvado (gerado em world.js) mantém-se intacto.

const VG = rgb(0x1b5e36), VG2 = rgb(0x134728), VG3 = rgb(0x246e42);
const BR = rgb(0xf4f5f2), BC = rgb(0xc8c7c1), BC2 = rgb(0xa8a7a1), BC3 = rgb(0x888782);
const AM = rgb(0xe0b228), SCC = rgb(0x232d27), AZV = rgb(0x526e7e), ACO = rgb(0x8f979a), FERRO = rgb(0x3a4044);
const REDE = rgb(0x98a19e), W1 = [1, 1, 1], DK = rgb(0x24282b), GREY = rgb(0xc4c7c5);
const PEDRA_B = rgb(0xe6e4de), L1 = rgb(0xc8c5bc), L2 = rgb(0xb3b0a6), L3 = rgb(0x939088);
const E14 = E(14), E3 = { aF: [0, 0, 0, 3], aB: [0, 0, 0, .45] }, UP = [0, 1, 0];

const torre = (x, z, y, h, s0, s1, col = ACO, t = .06, st = 3) => {
  const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i, v) => { const s = lerp(s0, s1, v) / 2; return [x + K[i % 4][0] * s, y + h * v, z + K[i % 4][1] * s]; }, n = Math.max(2, Math.round(h / st));
  for (let i = 0; i < 4; i++) { beam(DT, at(i, 0), at(i, 1), t, col); for (let j = 0; j < n; j++) line(x, z, at(i, j / n), at(i + 1, (j + 1) / n), at(i + 1, j / n), at(i, (j + 1) / n), at(i, (j + 1) / n), at(i + 1, (j + 1) / n)); }
  w.addEdge(x - s0 / 2, z, x + s0 / 2, z, y + h, s0 / 2);
};

// ---------- Rede metálica de padrão hexagonal ('hex') com postes, travessas e porta opcional aberta
function hexRun(a, b, h, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .2) return;
  const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, at = s => [a[0] + dx * s, a[1] + dz * s];
  const yAt = p => o.y ?? w.H(p[0], p[1]), step = o.step || 3.2, col = o.col || REDE, pCol = o.post || ACO;
  const seg = (s0, s1) => {
    if (s1 - s0 < .15) return;
    const p0 = at(s0), p1 = at(s1), l = s1 - s0, n = Math.max(1, Math.round(l / step));
    w.railRun(p0[0], p0[1], p1[0], p1[1], 0, h, 'hex', 1.5, col, DT, o.y);
    for (let i = 0; i <= n; i++) {
      const q = at(lerp(s0, s1, i / n)), y = yAt(q);
      pole(q[0], y - .1, q[1], h + .14, .034, pCol, DT, 6);
      if (i) {
        const pr = at(lerp(s0, s1, (i - 1) / n)), yp = yAt(pr);
        for (const f of [.08, .52, .99]) beam(DT, [pr[0], yp + h * f, pr[1]], [q[0], y + h * f, q[1]], f > .9 ? .024 : .016, pCol);
      }
    }
    if (o.edge !== 0) w.addEdge(p0[0], p0[1], p1[0], p1[1], Math.max(yAt(p0), yAt(p1)) + h + .25, .06);
  };
  if (!o.gate) { seg(0, L); return; }
  const gc = L * (o.gate.t ?? .5), gw = o.gate.w || 2.4, g0 = Math.max(.4, gc - gw / 2), g1 = Math.min(L - .4, gc + gw / 2);
  seg(0, g0); seg(g1, L);
  // ombreiras, travessa superior e folha da porta aberta (82° para fora do relvado)
  const q0 = at(g0), q1 = at(g1), y0 = yAt(q0), y1 = yAt(q1), ym = Math.min(y0, y1), side = o.gate.dir || 1;
  for (const [q, y] of [[q0, y0], [q1, y1]]) pole(q[0], y - .1, q[1], h + .22, .05, VG, DT, 8);
  beam(DT, [q0[0], y0 + h + .04, q0[1]], [q1[0], y1 + h + .04, q1[1]], .036, VG);
  const nx = -dz * side, nz = dx * side, fl = gw - .2, ang = 82 * Math.PI / 180;
  const tip = [q0[0] + (dx * Math.cos(ang) + nx * Math.sin(ang)) * fl, q0[1] + (dz * Math.cos(ang) + nz * Math.sin(ang)) * fl];
  w.railRun(q0[0], q0[1], tip[0], tip[1], .05, h - .1, 'hex', 1.4, col, DT, ym);
  pole(tip[0], ym + .05, tip[1], h - .1, .026, VG, DT, 6);
  for (const f of [.06, .95]) beam(DT, [q0[0], ym + h * f, q0[1]], [tip[0], ym + h * f, tip[1]], .028, VG);
  w.addEdge(q0[0], q0[1], tip[0], tip[1], ym + h, .04);
}

// ---------- Estátua de leão sentado em pedra sobre pilar moldado (padrão clássico de pedra cinzenta)
function leaoEstatua(x, z, rot) {
  const y = w.H(x, z), gB = BT.at(x, z), gD = DT.at(x, z), C = Math.cos(rot), Sn = Math.sin(rot);
  // pilar de pedra com soco, fuste e capitel moldado
  gB.box(x, y - .3, z, .96, .46, .96, PEDRA_B, E14, rot);
  gB.box(x, y + .16, z, .82, .12, .82, L1, E14, rot);
  gB.box(x, y + .28, z, .64, .9, .64, PEDRA_B, E14, rot);
  gB.box(x, y + 1.18, z, .78, .08, .78, L1, E14, rot);
  gB.box(x, y + 1.26, z, .88, .1, .88, PEDRA_B, E14, rot);
  const H0 = y + 1.36;
  // colisão maciça do pilar
  w.addEdge(x - .08, z, x + .08, z, H0 + .95, .44);
  for (const [a, b] of [[-.44, -.44], [.44, -.44], [.44, .44], [-.44, .44]].map((p, i, arr) => [p, arr[(i + 1) % 4]])) {
    const W = p => [x + p[0] * C + p[1] * Sn, z - p[0] * Sn + p[1] * C];
    w.addEdge(...W(a), ...W(b), H0 + .95, .06);
  }
  // transform local do leão (+z frente, +x direita, +y cima)
  const P = (lx, ly, lz) => [x + lx * C + lz * Sn, H0 + ly, z - lx * Sn + lz * C];
  const lth = (lx, ly, lz, prof, seg, col) => { const p = P(lx, ly, lz); gD.lathe(p[0], p[1], p[2], prof, seg, col, pb, true, rot); };
  const boxL = (lx, ly, lz, W, H, D, col, tx = 1, tz = tx) => { const p = P(lx, ly, lz); gD.box(p[0], p[1], p[2], W, H, D, col, pb, rot, tx, tz); };
  // plinto oval e corpo sentado erguido
  lth(0, 0, .02, [[.27, 0], [.26, .055], [0, .06]], 12, L2);
  lth(0, .05, -.08, [[.19, 0], [.21, .14], [.18, .31], [.14, .45], [0, .49]], 10, L1);
  lth(0, .27, .02, [[.15, 0], [.19, .14], [.18, .29], [.13, .39], [0, .41]], 10, L1);
  // ancas traseiras dobradas, patas traseiras e cauda enrolada à direita
  for (const s of [-1, 1]) {
    lth(s * .145, .05, -.1, [[.095, 0], [.12, .12], [.105, .24], [.05, .3], [0, .31]], 8, L2);
    boxL(s * .145, .05, .02, .088, .065, .15, L1, .85, .85);
    // patas dianteiras direitas e garras pousadas à frente
    lth(s * .086, .07, .12, [[.046, 0], [.044, .18], [.054, .35], [.06, .43], [0, .45]], 8, L1);
    boxL(s * .086, .05, .185, .094, .062, .135, L1, .86, .84);
    for (const t of [-.022, .022]) boxL(s * .086 + t, .055, .245, .01, .048, .024, L3);
  }
  // cauda junto à anca direita
  for (let i = 0; i < 4; i++) lth(.195 + (i === 3 ? -.02 : 0), .09 + i * .035, -.16 + i * .045, [[.024, 0], [.026, .035], [0, .05]], 6, L2);
  // juba volumosa ondulada a emoldurar a cabeça e cair sobre o peito e ombros
  lth(0, .41, .04, [[.17, 0], [.22, .1], [.235, .24], [.215, .36], [.155, .44], [0, .46]], 12, L2);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU, rx = Math.sin(a) * .17, rz = Math.cos(a) * .15 + .035, front = Math.cos(a) > .2;
    const hLock = front ? .28 : .34, yLock = front ? .38 : .43, rLock = front ? .062 : .072;
    lth(rx, yLock, rz, [[rLock * .45, 0], [rLock, hLock * .48], [rLock * .82, hLock * .85], [0, hLock]], 7, i % 2 ? L1 : L2);
  }
  // cabeça altiva, focinho esculpido, sobrancelhas, olhos e orelhas redondas
  lth(0, .65, .08, [[.11, 0], [.135, .08], [.13, .16], [.09, .21], [0, .22]], 10, L1);
  boxL(0, .71, .195, .108, .076, .12, L1, .88, .9);
  for (const s of [-1, 1]) {
    lth(s * .042, .685, .225, [[.038, 0], [.042, .032], [0, .054]], 7, L1);
    boxL(s * .054, .784, .178, .046, .024, .04, L2);
    boxL(s * .054, .762, .185, .022, .016, .018, L3);
    lth(s * .106, .82, .06, [[.03, 0], [.035, .038], [0, .052]], 6, L2);
  }
  boxL(0, .668, .192, .084, .038, .095, L2, .85, .85);
  boxL(0, .746, .25, .044, .03, .024, L3, .75, .75);
}

// ---------- Peças comuns das bancadas
function degrau(g, a0, a1, b0, b1, y0, y1, cR, cT, nx, nz) {
  g.quad([a0[0], y0, a0[1]], [a1[0], y0, a1[1]], [a1[0], y1, a1[1]], [a0[0], y1, a0[1]], cR, E14, E14, E14, E14, [nx, 0, nz]);
  g.quad([a0[0], y1, a0[1]], [a1[0], y1, a1[1]], [b1[0], y1, b1[1]], [b0[0], y1, b0[1]], cT, E14, E14, E14, E14, UP);
}

// ---------- Estádio Capitão César Correia
export function estadio(baliza, cesto) {
  const p = w.pitch.find(q => q.sp === 0 && q.k === 8), c = p, Y = w.H(c.x, c.z);
  w.estadio = { x: c.x, z: c.z, p };
  const pt = (U, V) => [c.x + p.ux * U + p.vx * V, c.z + p.uz * U + p.vz * V];

  // balizas e restantes campos desportivos da vila (mantidos exatamente iguais)
  for (const q of w.pitch) {
    const a = Math.atan2(q.ux, q.uz);
    if (q.sp === 0) for (const s of [-1, 1]) { const o = s * (q.L / 2 - 1.2); baliza(q.x + q.ux * o, q.z + q.uz * o, a + (s > 0 ? Math.PI : 0)); }
    else if (q.sp === 3) for (const s of [-1, 1]) { const o = s * (q.L / 2 - 1.2), X2 = q.x + q.ux * o, Z2 = q.z + q.uz * o; if (q.L > 26) baliza(X2, Z2, a + (s > 0 ? Math.PI : 0), 3, 2, 1, .04); cesto(q.x + q.ux * (o + s * .9), q.z + q.uz * (o + s * .9), a + (s > 0 ? Math.PI : 0)); }
    else { const h = q.sp === 1 ? .95 : .9, V = q.sp === 1 ? 6.4 : Math.min(5, q.W / 2), n0 = [q.x - q.vx * V, q.z - q.vz * V], n1 = [q.x + q.vx * V, q.z + q.vz * V]; w.railRun(...n0, ...n1, 0, h, 'mesh', 1.6, W1); w.addEdge(...n0, ...n1, w.H(...n0) + h, .05); for (const n of [n0, n1]) pole(n[0], w.H(...n), n[1], 1.05, .05, DK); if (q.sp === 2) for (let i = 0; i < 4; i++) { const A2 = q.P[i], B2 = q.P[(i + 1) % 4]; w.railRun(...A2, ...B2, 0, 3, 'mesh', 2.4, ACO); w.addEdge(...A2, ...B2, w.H(...A2) + 3, .06); pole(A2[0], w.H(...A2), A2[1], 3.1, .05, DK); } }
  }

  // auxiliar para superfícies transitáveis numa fachada reta f (d vai de 0 na frente até -D atrás)
  const addSlope = (f, u0, u1, d0, d1, h0, h1, beira) => {
    const poly = [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => [f.x(u, d), f.z(u, d)]);
    w.addTeto(poly, ([x, z]) => {
      const d = (x - f.p[0]) * f.nx + (z - f.p[1]) * f.nz;
      return lerp(h0, h1, clamp((d - d0) / (d1 - d0 || 1), 0, 1));
    }, beira);
  };
  const edge = (a, b, top, th = .1, bot) => { const e = w.addEdge(...a, ...b, top, th); if (e && bot !== undefined) e.bot = bot; return e; };

  // auxiliar para caixa completa no referencial de uma fachada f (com face traseira)
  const boxF = (f, u0, u1, d0, d1, y0, y1, col, faces = 'ftblrk') => {
    const fs = faces.replace('k', '');
    if (fs) f.box(BT, u0, u1, y0, y1, d0, d1, col, fs);
    if (faces.includes('k')) new Fac(w, f.q, f.p).box(BT, f.L - u1, f.L - u0, y0, y1, -d1, -d0, col, 'f');
  };
  // murete lateral inclinado (ex. faces brancas dos vomitórios a acompanhar a pendente dos degraus)
  const mureteIncl = (f, u0, u1, dBack, dFront, yBot, yBack, yFront, col) => {
    const g = f.g(BT), P = (u, d, y) => [f.x(u, d), y, f.z(u, d)];
    g.quad(P(u0, dBack, yBot), P(u0, dFront, yBot), P(u0, dFront, yFront), P(u0, dBack, yBack), col, E14, E14, E14, E14, [-f.dx, 0, -f.dz]);
    g.quad(P(u1, dFront, yBot), P(u1, dBack, yBot), P(u1, dBack, yBack), P(u1, dFront, yFront), col, E14, E14, E14, E14, [f.dx, 0, f.dz]);
    g.quad(P(u0, dFront, yBot), P(u1, dFront, yBot), P(u1, dFront, yFront), P(u0, dFront, yFront), col, E14, E14, E14, E14, [f.nx, 0, f.nz]);
    g.quad(P(u1, dBack, yBot), P(u0, dBack, yBot), P(u0, dBack, yBack), P(u1, dBack, yBack), col, E14, E14, E14, E14, [-f.nx, 0, -f.nz]);
    g.quad(P(u0, dFront, yFront), P(u1, dFront, yFront), P(u1, dBack, yBack), P(u0, dBack, yBack), col, E14, E14, E14, E14, UP);
  };

  // auxiliar para construir um túnel transitável por baixo de uma bancada reta f (d = -dBack até 0)
  function tunelReto(f, u0, u1, dVom, dBack, yCeil, yTopBack, colBack, bandCol, outOff = 0) {
    const P = (u, d) => [f.x(u, d), f.z(u, d)], g = f.g(BT), pOut = P((u0 + u1) / 2, -dBack - 1.2), hOut = Math.min(Y, w.H(...pOut));
    // chão em rampa contínua e suave desde o recinto interior (Y) até ao exterior (hOut)
    g.quad([f.x(u0, .2), Y + .01, f.z(u0, .2)], [f.x(u1, .2), Y + .01, f.z(u1, .2)], [f.x(u1, -dBack - 1.2), hOut + .02, f.z(u1, -dBack - 1.2)], [f.x(u0, -dBack - 1.2), hOut + .02, f.z(u0, -dBack - 1.2)], BC2, E14, E14, E14, E14, UP);
    addSlope(f, u0 - .05, u1 + .05, .25, -dBack - 1.3, Y + .01, hOut + .02, hOut - 1.5);
    // teto interior do túnel e registo de teto da câmara
    g.quad(P3(f, u0, -dBack, yCeil), P3(f, u1, -dBack, yCeil), P3(f, u1, -dVom, yCeil), P3(f, u0, -dVom, yCeil), BC, E14, E14, E14, E14, [0, -1, 0]);
    const tPoly = quadF(f, u0 - .1, u1 + .1, -dBack - .1, -dVom + .1);
    (w.interiores ||= []).push({ em: (x, z) => w.inPoly(x, z, tPoly), y: yCeil - .06 });
    // luzes quentes no teto do túnel
    for (const frac of [.28, .68]) {
      const dm = lerp(-dVom, -dBack, frac), [lx, lz] = P((u0 + u1) / 2, dm);
      DT.at(lx, lz).box(lx, yCeil - .06, lz, 1.2, .04, .18, [1, .97, .9, 0], aceso(), f.rot);
    }
    // paredes laterais do túnel (colisão abaixo de yCeil - 0.1 para deixar andar livremente nos degraus de cima!)
    for (const [u, s] of [[u0, 1], [u1, -1]]) {
      const n = [f.dx * s, 0, f.dz * s];
      g.quad(P3(f, u, -dBack, hOut - .5), P3(f, u, -dVom, hOut - .5), P3(f, u, -dVom, yCeil), P3(f, u, -dBack, yCeil), BC, E14, E14, E14, E14, n);
      edge(P(u, -dBack), P(u, -dVom), yCeil - .1, .08);
      // muretes brancos inclinados do vomitório à frente do túnel (como nas fotos 3, 5 e 6!)
      const d0 = -dVom, d1 = -.25, wIn = s > 0 ? u - .24 : u, wOut = s > 0 ? u : u + .24;
      mureteIncl(f, wIn, wOut, d0, d1, hOut - .5, yCeil + .95, Y + .95, BR);
      edge(P(u, d0), P(u, d1), yCeil + .95, .09);
    }
    // friso verde por cima da boca exterior do túnel (rente à fachada, sem tapar o letreiro!) e colisão do lintel
    if (bandCol) boxF(f, u0 - .15, u1 + .15, -dBack - outOff - .05, -dBack - outOff + .02, yCeil - .02, yCeil + .22, bandCol, 'ftblrk');
    edge(P(u0, -dBack - .15), P(u1, -dBack - .15), yTopBack, .15, yCeil - .08);
    // ligação pavimentada exterior curta
    chao(quadF(f, u0 - .3, u1 + .3, -dBack - 4.0, -dBack + .1), 15, rgb(0xc8c3b8), .082);
  }

  // ============================================================================================
  // 1. BANCADA OESTE / CENTRAL (banc_c) — Fotos 3 (esq.), 4 (dir.) e 6
  // Coberta a verde-escuro, riscas verde/branco, 4 vomitórios + túnel azul oeste, cabine de imprensa e 2 torres de câmara
  // ============================================================================================
  const cantos = {};
  let fC;
  {
    const f = fC = w.B.banc_c.F[15], L = f.L, U0 = 3, U1 = L - 3, N = 10, r = .44, D = 8.4, stepD = D / N, Htop = N * r;
    const t0 = 48.0, t1 = 51.4, kOver = 6, dVom = kOver * stepD, dBack = 10.6, yCeil = Y + 2.55, yRoofB = Y + 7.2, yRoofF = Y + 8.4;
    // zonas de expansão sob a bancada Oeste para o Ginásio (Sul) e Sala de Imprensa (Norte), mantendo os degraus 100% inalterados!
    const gU0 = 16.1, gU1 = 30.5, iU0 = 69.2, iU1 = 83.2, dRoomIn = -5.4;
    cantos.cS = [f.x(U0, -dBack), f.z(U0, -dBack)]; cantos.cN = [f.x(U1, -dBack), f.z(U1, -dBack)];
    const g = f.g(BT), stairs = [18, 36, 46.4, 53.0, 65, 82]; // escadas amarelas (incluindo dos dois lados do túnel oeste!)
    const isStair = u => stairs.some(s => Math.abs(u - s) < .85);

    // murete branco frontal da bancada com corrimão verde (interrompido nos vomitórios e escadas)
    const segs = [[U0, 17.1], [18.9, 35.1], [36.9, 45.5], [53.9, 64.1], [65.9, 81.1], [82.9, U1]];
    for (const [a, b] of segs) {
      boxF(f, a, b, -.24, .04, Y - .4, Y + .88, BR, 'ftlrk');
      f.box(DT, a, b, Y + .88, Y + .96, -.26, .06, VG, 'ftblr');
      edge([f.x(a, -.1), f.z(a, -.1)], [f.x(b, -.1), f.z(b, -.1)], Y + .96, .12);
    }

    // degraus e lugares verde/branco ao longo de toda a bancada (recortados no túnel oeste)
    const drawBand = (a, b, kStart) => {
      for (let k = kStart; k < N; k++) {
        const d0 = -k * stepD, d1 = -(k + 1) * stepD, y0 = Y + k * r - (k ? 0 : .5), y1 = Y + (k + 1) * r;
        const nSub = Math.max(1, Math.round((b - a) / 1.5));
        for (let i = 0; i < nSub; i++) {
          const sa = lerp(a, b, i / nSub), sb = lerp(a, b, (i + 1) / nSub), sm = (sa + sb) / 2, st = isStair(sm);
          degrau(g, [f.x(sa, d0), f.z(sa, d0)], [f.x(sb, d0), f.z(sb, d0)], [f.x(sa, d1), f.z(sa, d1)], [f.x(sb, d1), f.z(sb, d1)], y0, y1, st ? AM : (k % 2 ? VG : BR), st ? AM : (k % 2 ? BC : BR), f.nx, f.nz);
          if (!st) f.box(DT, sa + .08, sb - .08, y1, y1 + .28, (d0 + d1) / 2 - .22, (d0 + d1) / 2 + .1, k % 2 ? VG : BR, 'ft');
        }
      }
    };
    drawBand(U0, t0, 0);
    drawBand(t1, U1, 0);
    drawBand(t0, t1, kOver); // filas superiores a passar por cima do túnel oeste!
    // superfícies transitáveis (rampas contínuas nos degraus + pontes por cima do túnel e das salas sob a bancada)
    for (const [a, b] of [[U0, gU0 + .1], [gU1 - .1, t0], [t1, iU0 + .1], [iU1 - .1, U1]]) addSlope(f, a, b, 0, -D, Y, Y + Htop, Y - .5);
    for (const [a, b] of [[gU0 - .1, gU1 + .1], [iU0 - .1, iU1 + .1]]) {
      addSlope(f, a, b, 0, dRoomIn, Y, Y + (-dRoomIn / D) * Htop, Y - .5);
      addSlope(f, a, b, dRoomIn + .2, -D, Y + (-(dRoomIn + .2) / D) * Htop, Y + Htop, Y + 2.35);
    }
    addSlope(f, t0, t1, -dVom, -D, Y + kOver * r, Y + Htop, Y + 2.35);

    // muretes brancos inclinados nos outros 4 acessos/vomitórios (foto 6)
    for (const uv of [18, 36, 65, 82]) {
      for (const s of [-1, 1]) mureteIncl(f, uv + s * .95 - .12, uv + s * .95 + .12, -4.6, -.3, Y - .2, Y + 2.9, Y + .95, BR);
      boxF(f, uv - .95, uv + .95, -5.0, -4.5, Y + 1.5, Y + 2.5, BC2, 'f');
    }

    // paredes laterais nas pontas Norte e Sul da bancada Oeste
    for (const [u, s] of [[U0, -1], [U1, 1]]) {
      boxF(f, s < 0 ? u - .3 : u, s < 0 ? u : u + .3, -dBack, 0, Y - 1, Y + Htop + 1.1, BR, 'ftlrk');
      edge([f.x(u, 0), f.z(u, 0)], [f.x(u, -dBack), f.z(u, -dBack)], Y + Htop + 1.2, .18);
    }

    // edifício de apoio atrás da bancada Oeste (aberto em baixo no túnel oeste, no Ginásio e na Sala de Imprensa!)
    for (const [a, b] of [[U0, gU0], [gU1, t0], [t1, iU0], [iU1, U1]]) {
      vol(f, a, b, -dBack, -D - .2, Y - 1.2, Y + Htop + .4, BR, 0, { H: 1.0, band: VG, top: 10, tcol: GREY });
      edge([f.x(a, -dBack), f.z(a, -dBack)], [f.x(b, -dBack), f.z(b, -dBack)], Y + Htop + .6, .18);
      edge([f.x(a, -D - .15), f.z(a, -D - .15)], [f.x(b, -D - .15), f.z(b, -D - .15)], Y + Htop + 1.1, .15, Y + Htop - .5);
    }
    for (const [a, b] of [[gU0, gU1], [iU0, iU1]]) {
      edge([f.x(a, -D - .15), f.z(a, -D - .15)], [f.x(b, -D - .15), f.z(b, -D - .15)], Y + Htop + 1.1, .15, Y + Htop - .5);
    }
    // cobertura do edifício de apoio sobre a zona do túnel oeste
    boxF(f, t0, t1, -dBack, -D - .2, yCeil, Y + Htop + .4, BR, 'ftbk');
    // fachada traseira com janelas (pulando as zonas das salas semicirculares do Ginásio e Sala de Imprensa) e letreiro verde/branco
    const bkC = new Fac(w, [f.x(U1, -dBack), f.z(U1, -dBack)], [f.x(U0, -dBack), f.z(U0, -dBack)]);
    // em bkC: u_bk = U1 - u_f; Sala de Imprensa ocupa u_f = 69.2..83.2 -> u_bk ≈ 14.5..28.5; Ginásio ocupa u_f = 16.0..30.6 -> u_bk ≈ 67.1..81.7
    row(bkC, 'winF', BR, 5, 2, 13.5, Y + 1.7, 1.8, 1.15);
    row(bkC, 'winF', BR, 5, 30, bkC.L / 2 - 4, Y + 1.7, 1.8, 1.15);
    row(bkC, 'winF', BR, 5, bkC.L / 2 + 4, 65.5, Y + 1.7, 1.8, 1.15);
    row(bkC, 'winF', BR, 5, 83, bkC.L - 2, Y + 1.7, 1.8, 1.15);
    sg(bkC, 'h_est', bkC.L / 2, Y + 3.45, 16, .09);

    // TÚNEL AZUL OESTE (liga diretamente ao caminho de (581.4,-100)!)
    tunelReto(f, t0, t1, dVom, dBack, yCeil, Y + Htop + .4, BR, VG);

    // cobertura metálica verde-escura em consola sobre a bancada Oeste (fotos 3 e 4)
    const rA = U0 + 3, rB = U1 - 3;
    g.quad(P3(f, rA, 1.8, yRoofF), P3(f, rB, 1.8, yRoofF), P3(f, rB, -D - .9, yRoofB), P3(f, rA, -D - .9, yRoofB), VG2, E3, E3, E3, E3, UP);
    g.quad(P3(f, rA, -D - .9, yRoofB - .15), P3(f, rB, -D - .9, yRoofB - .15), P3(f, rB, 1.8, yRoofF - .15), P3(f, rA, 1.8, yRoofF - .15), rgb(0x28362e), E14, E14, E14, E14, [0, -1, 0]);
    f.box(DT, rA, rB, yRoofF - .22, yRoofF + .42, 1.68, 1.9, VG, 'ftblr');
    f.box(DT, rA, rB, yRoofF + .36, yRoofF + .48, 1.7, 1.92, BR, 'ftblr');
    sg(f, 'h_scc', L / 2, yRoofF - .14, 6.2, 1.94);
    for (let i = 0; i <= 11; i++) {
      const u = lerp(rA + 1, rB - 1, i / 11);
      beam(DT, P3(f, u, -D - .4, Y + Htop), P3(f, u, -D - .4, yRoofB), .11, VG2);
      beam(DT, P3(f, u, -D - .7, yRoofB - .05), P3(f, u, 1.75, yRoofF - .05), .09, VG2);
      beam(DT, P3(f, u, -D - .4, yRoofB - 1.7), P3(f, u, -3.5, lerp(yRoofB, yRoofF, .55)), .06, ACO);
    }

    // CABINE DE IMPRENSA CENTRAL ELEVADA + 2 TORRES DE CÂMARA BRANCAS (visíveis nas fotos 1, 3, 4 e 6!)
    const cabine = (uA, uB, d0, d1, yBase, yCab, hCab, nWin) => {
      const cols = uB - uA > 8 ? [uA + .4, lerp(uA, uB, .35), lerp(uA, uB, .65), uB - .4] : [uA + .3, uB - .3];
      for (const u of cols) for (const d of [d0 + .3, d1 - .3]) beam(DT, P3(f, u, d, yBase), P3(f, u, d, yCab), .08, FERRO);
      for (const hM of [lerp(yBase, yCab, .38), lerp(yBase, yCab, .72), yCab - .05]) {
        for (const d of [d0 + .3, d1 - .3]) beam(DT, P3(f, cols[0], d, hM), P3(f, cols.at(-1), d, hM), .055, FERRO);
        for (const u of cols) beam(DT, P3(f, u, d0 + .3, hM), P3(f, u, d1 - .3, hM), .05, FERRO);
      }
      // cruzes de contraventamento na estrutura metálica
      for (let i = 0; i + 1 < cols.length; i++) for (const d of [d0 + .3, d1 - .3]) {
        line(...P3(f, cols[i], d, yBase).filter((_, k) => k !== 1), P3(f, cols[i], d, yBase), P3(f, cols[i + 1], d, yCab), P3(f, cols[i + 1], d, yBase), P3(f, cols[i], d, yCab));
      }
      // corpo branco envidraçado da cabine
      boxF(f, uA, uB, d0, d1, yCab, yCab + hCab * .38, BR, 'ftblrk');
      boxF(f, uA, uB, d0, d1, yCab + hCab * .86, yCab + hCab, BR, 'ftblrk');
      boxF(f, uA - .25, uB + .25, d0 - .25, d1 + .25, yCab + hCab, yCab + hCab + .18, BR, 'ftblrk');
      // faixa panorâmica de vidros na frente e nos lados + pilares brancos
      boxF(f, uA + .1, uB - .1, d0 + .1, d1 - .1, yCab + hCab * .38, yCab + hCab * .86, AZV, 'flrk');
      for (let i = 0; i <= nWin; i++) {
        const u = lerp(uA + .08, uB - .08, i / nWin);
        f.box(DT, u - .06, u + .06, yCab + hCab * .36, yCab + hCab * .88, d1 - .06, d1 + .04, BR, 'flr');
      }
      // topo com guarda metálica
      for (const d of [d0 + .05, d1 - .05]) beam(DT, P3(f, uA, d, yCab + hCab + .85), P3(f, uB, d, yCab + hCab + .85), .025, ACO);
    };
    cabine(42.5, 57.0, -10.8, -8.0, Y + Htop + .3, Y + 9.2, 2.35, 8);    // grande cabine central
    cabine(21.5, 26.5, -10.6, -8.1, Y + Htop + .3, Y + 9.0, 1.95, 3);    // torre câmara sul
    cabine(74.0, 79.0, -10.6, -8.1, Y + Htop + .3, Y + 9.0, 1.95, 3);    // torre câmara norte
  }

  // ============================================================================================
  // 2. BANCADA ESTE / NASCENTE (banc_e) — Foto 5
  // 12 degraus com pontas em declive, riscas diagonais verde/branco, letras "SCC", 5 escadas amarelas,
  // parapeito branco com barra verde, mastros e túnel azul no topo SE
  // ============================================================================================
  {
    const f = w.B.banc_e.F[6], L = f.L, U0 = 2, U1 = L - 2, Nmax = 12, r = .45, stepD = 1.05;
    const nSl = 56, iT0 = 49, iT1 = 51; // 2 fatias exatas (~3,23 m) alinhadas ao milímetro para o túnel SE!
    const t0 = lerp(U0, U1, iT0 / nSl), t1 = lerp(U0, U1, iT1 / nSl), kOver = 6, dVom = kOver * stepD, yCeil = Y + 2.55;
    const g = f.g(BT), stairs = [16, 31, 47, 63, 76, 85.4];
    const isStair = u => stairs.some(s => Math.abs(u - s) < .82);
    // número de degraus em função de u (pontas inclinadas como na foto 5; constante = 9 sobre o túnel SE para boca lisa!)
    const nAt = u => u < 16 ? Math.max(4, Math.round(lerp(4, Nmax, (u - U0) / (16 - U0)))) : u >= t0 - .05 && u <= t1 + .05 ? 9 : u > t1 ? Math.max(5, Math.round(lerp(8, 5, (u - t1) / (U1 - t1)))) : u > 76 ? Math.max(9, Math.round(lerp(Nmax, 9, (u - 76) / (t0 - 76)))) : Nmax;
    // bitmap 5 linhas x 13 colunas (0,9 m/col) para "S  C  C" bem legível em fundo branco (foto 5!)
    const SCC_MAP = ['1110011100111', '1000010000100', '1110010000100', '0010010000100', '1110011100111'];
    const sccU0 = 33.15, sccStep = .9, sccU1 = sccU0 + 13 * sccStep;
    const isSCC = (u, k) => {
      if (k < 1 || k > 5 || u < sccU0 || u >= sccU1) return false;
      const col = Math.floor((u - sccU0) / sccStep), row = 5 - k;
      return col >= 0 && col < 13 && SCC_MAP[row][col] === '1';
    };

    // degraus por fatias para acompanhar as pontas em declive, riscas diagonais verdes/brancas e escadas amarelas
    let prevBack = null;
    cantos.eN = [f.x(U0, -nAt(U0) * stepD - .18), f.z(U0, -nAt(U0) * stepD - .18)];
    cantos.eS = [f.x(U1, -nAt(U1) * stepD - .18), f.z(U1, -nAt(U1) * stepD - .18)];
    for (let i = 0; i < nSl; i++) {
      const a = lerp(U0, U1, i / nSl), b = lerp(U0, U1, (i + 1) / nSl), um = (a + b) / 2;
      const inTun = i >= iT0 && i < iT1, nS = nAt(um), k0 = inTun ? kOver : 0, st = !inTun && isStair(um);
      const nSub = (!st && b > sccU0 && a < sccU1) ? 3 : 1;
      for (let k = k0; k < nS; k++) {
        const d0 = -k * stepD, d1 = -(k + 1) * stepD, y0 = Y + k * r - (k ? 0 : .5), y1 = Y + (k + 1) * r;
        const bay = um < 16 ? 0 : um < 31 ? 1 : um < 47 ? 2 : um < 63 ? 3 : um < 76 ? 4 : 5;
        const diag = Math.floor(i * .75 + (bay % 2 ? k : -k) * .65);
        for (let j = 0; j < nSub; j++) {
          const sa = lerp(a, b, j / nSub), sb = lerp(a, b, (j + 1) / nSub), sm = (sa + sb) / 2;
          const inSccBg = !st && sm >= sccU0 - .7 && sm <= sccU1 + .7 && k >= 1 && k <= 6;
          const scc = !st && isSCC(sm, k);
          const verde = !st && !inSccBg && (Math.abs(diag) % 5 < 2 || k >= nS - 2);
          const cR = st ? AM : scc ? SCC : verde ? VG : BC2;
          const cT = st ? AM : scc ? SCC : verde ? VG3 : BR;
          degrau(g, [f.x(sa, d0), f.z(sa, d0)], [f.x(sb, d0), f.z(sb, d0)], [f.x(sa, d1), f.z(sa, d1)], [f.x(sb, d1), f.z(sb, d1)], y0, y1, cR, cT, f.nx, f.nz);
          if (!st) f.box(DT, sa + .04, sb - .04, y1, y1 + .26, (d0 + d1) / 2 - .22, (d0 + d1) / 2 + .08, scc ? SCC : verde ? VG : BR, 'ft');
        }
      }
      // parapeito branco traseiro com faixa grossa verde-escura no topo (foto 5!)
      const dTop = -nS * stepD, yTop = Y + nS * r + 1.15;
      const curA = [f.x(a, dTop - .18), f.z(a, dTop - .18)], curB = [f.x(b, dTop - .18), f.z(b, dTop - .18)];
      if (prevBack && Math.hypot(curA[0] - prevBack[0], curA[1] - prevBack[1]) > .2) {
        const dMin = Math.min(prevBack[2], dTop), dMax = Math.max(prevBack[2], dTop);
        boxF(f, a - .18, a + .18, dMin - .35, dMax, Y - 1.2, Math.max(prevBack[3], yTop), BR, 'ftlrk');
        edge([prevBack[0], prevBack[1]], curA, Math.max(prevBack[3], yTop), .16);
      }
      if (!inTun) {
        boxF(f, a, b, dTop - .35, dTop, Y - 1.2, yTop, BR, 'ftk');
        f.box(DT, a, b, yTop - .35, yTop + .02, dTop - .38, dTop + .03, VG, 'ftb');
        edge(curA, curB, yTop, .16);
      } else {
        // parede acima do túnel SE (sobre a boca exterior)
        boxF(f, a, b, dTop - .35, dTop, yCeil, yTop, BR, 'ftk');
        f.box(DT, a, b, yTop - .35, yTop + .02, dTop - .38, dTop + .03, VG, 'ftb');
      }
      prevBack = [curB[0], curB[1], dTop, yTop];
      // superfícies transitáveis
      if (!inTun) addSlope(f, a, b, 0, dTop, Y, Y + nS * r, Y - .5);
      else addSlope(f, a, b, -dVom, dTop, Y + kOver * r, Y + nS * r, Y + 2.35);
    }
    // paredes de topo Norte e Sul da bancada Este + murete baixo frontal branco/verde
    for (const u of [U0, U1]) {
      const nS = nAt(u), dTop = -nS * stepD, yTop = Y + nS * r + 1.15;
      boxF(f, u - .18, u + .18, dTop - .35, 0, Y - 1.2, yTop, BR, 'ftlrk');
      edge([f.x(u, 0), f.z(u, 0)], [f.x(u, dTop - .2), f.z(u, dTop - .2)], yTop, .18);
    }
    for (const [a, b] of [[U0, 15.1], [16.9, 30.1], [31.9, 46.1], [47.9, 62.1], [63.9, 75.1], [76.9, t0 - .1], [86.3, U1]]) {
      boxF(f, a, b, -.22, .04, Y - .3, Y + .78, BR, 'ftlrk');
      f.box(DT, a, b, Y + .78, Y + .86, -.24, .06, VG, 'ftblr');
    }
    // fila de mastros brancos finos no topo da bancada Este (foto 5!)
    for (let u = 18; u <= 74; u += 4.6) pole(f.x(u, -Nmax * stepD - .18), Y + Nmax * r + 1.1, f.z(u, -Nmax * stepD - .18), 3.6, .032, BR, DT, 6);

    // TÚNEL AZUL ESTE (no extremo SE da bancada Este, com acesso direto às escadas!)
    const dBackE = 9 * stepD;
    tunelReto(f, t0, t1, dVom, dBackE, yCeil, Y + 9 * r + 1.15, BR, VG, .35);
  }

  // ============================================================================================
  // 3. BANCADAS CURVAS: NORTE (banc_n, coberta verde, foto 3) e SUL (banc_s, descoberta, foto 4 & 5)
  // ============================================================================================
  function curvaBancada(b, cfg) {
    const { N, r, roof, tunSlice, stairSlices, greenRows, rearSign, extraVom, room } = cfg;
    let angs = b.P.map(q => Math.atan2(q[1] - c.z, q[0] - c.x));
    const m = Math.atan2(b.cz - c.z, b.cx - c.x);
    angs = angs.map(v => { v -= m; while (v > Math.PI) v -= TAU; while (v < -Math.PI) v += TAU; return v; });
    const a0 = Math.min(...angs) + .015, a1 = Math.max(...angs) - .015, n = 24, R = [];
    for (let i = 0; i <= n; i++) {
      const t = m + lerp(a0, a1, i / n), dx = Math.cos(t), dz = Math.sin(t), h = [];
      b.P.forEach((q, j) => {
        const o = b.P[(j + 1) % b.P.length], ex = o[0] - q[0], ez = o[1] - q[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return;
        const s = ((q[0] - c.x) * ez - (q[1] - c.z) * ex) / den, u = ((q[0] - c.x) * dz - (q[1] - c.z) * dx) / den;
        if (s > 0 && u >= -.001 && u <= 1.001) h.push(s);
      });
      if (h.length > 1) R.push([Math.min(...h), Math.max(...h), dx, dz]);
    }
    const P = (q, t) => [c.x + q[2] * lerp(q[0], q[1], t), c.z + q[3] * lerp(q[0], q[1], t)];
    const kOver = Math.ceil(2.5 / r), yCeil = Y + kOver * r - .04, yt = Y + N * r + 1.05;
    const roofHiB = Y + N * r + 2.8, roofHiF = Y + N * r + 3.6;

    for (let i = 0; i + 1 < R.length; i++) {
      const A3 = R[i], B3 = R[i + 1], g = BT.at(...P(A3, .5));
      const inTun = i === tunSlice, isSt = !inTun && stairSlices.includes(i);
      const q0 = P(A3, 1), q1 = P(B3, 1), i0 = P(A3, 0), i1 = P(B3, 0);
      const rMid = (A3[0] + B3[0]) / 2, rOut = (A3[1] + B3[1]) / 2, nx = -(A3[2] + B3[2]) / 2, nz = -(A3[3] + B3[3]) / 2;

      // degraus de betão (em cima do túnel apenas os degraus k >= kOver!)
      for (let k = inTun ? kOver : 0; k < N; k++) {
        const cR = isSt ? AM : (greenRows && k % 2 ? VG : BC2);
        const cT = isSt ? AM : (greenRows && k % 2 ? VG3 : (k % 2 ? BC : BR));
        degrau(g, P(A3, k / N), P(B3, k / N), P(A3, (k + 1) / N), P(B3, (k + 1) / N), Y + k * r - (k ? 0 : .5), Y + (k + 1) * r, cR, cT, nx, nz);
        if (!isSt && greenRows) {
          const m0 = P(A3, (k + .5) / N), m1 = P(B3, (k + .5) / N), fS = new Fac(w, m0, m1);
          fS.box(DT, .15, fS.L - .15, Y + (k + 1) * r, Y + (k + 1) * r + .24, -.16, .16, k % 2 ? VG : BR, 'ft');
        }
      }
      // superfície transitável da fatia (com sobreposição tangencial de 8 cm para nunca haver fresta entre fatias!)
      const padQ = (a, b, c2, d2, e = .08) => {
        const ex = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l * e, (q[1] - p[1]) / l * e]; };
        const e0 = ex(a, b), e1 = ex(d2, c2);
        return [[a[0] - e0[0], a[1] - e0[1]], [b[0] + e0[0], b[1] + e0[1]], [c2[0] + e1[0], c2[1] + e1[1]], [d2[0] - e1[0], d2[1] - e1[1]]];
      };
      const polyAll = padQ(i0, i1, q1, q0);
      const yRad = ([x, z]) => {
        const rr = Math.hypot(x - c.x, z - c.z);
        return Y + clamp((rr - rMid) / (rOut - rMid || 1), 0, 1) * (N * r);
      };
      if (!inTun) {
        const inRoom = room && i >= room.slStart && i < room.slEnd;
        const isRoomDoor = room && i === room.doorSl;
        if (inRoom) {
          // bancada inalterada por cima, mas separada em 2 superfícies para quem está na sala debaixo não saltar para cima dos degraus!
          const m0 = P(A3, room.tRoom), m1 = P(B3, room.tRoom);
          const m0b = P(A3, room.tRoom - .03), m1b = P(B3, room.tRoom - .03);
          w.addTeto(padQ(i0, i1, m1, m0), yRad, Y - .5);
          w.addTeto(padQ(m0b, m1b, q1, q0), yRad, Y + room.tRoom * N * r - .35);
        } else {
          w.addTeto(polyAll, yRad, Y - .5);
        }
        if (isRoomDoor) {
          // entrada sob a bancada (Bar Sul / Rouparia): abre só o vão inferior abaixo do teto da sala, mantendo a bancada intacta!
          const outDoor = [(q0[0] + q1[0]) / 2 - nx * 1.1, (q0[1] + q1[1]) / 2 - nz * 1.1];
          const iA = P(R[room.slStart], room.tRoom), iB = P(R[room.slEnd], room.tRoom);
          const yRoomF = Math.max(w.H(...outDoor), w.H(...iA), w.H(...iB), w.H((iA[0] + iB[0]) / 2, (iA[1] + iB[1]) / 2)) + .05;
          const yDoorCeil = yRoomF + 2.34;
          const fb = new Fac(w, q0, q1);
          boxF(fb, 0, fb.L, -.16, .16, yDoorCeil, yt, BR, 'ftbk');
          fb.box(DT, -.1, fb.L + .1, yt - .18, yt + .04, -.2, .2, VG, 'ftblr');
          fb.box(DT, -.1, fb.L + .1, yDoorCeil - .04, yDoorCeil + .16, -.2, .2, VG, 'ftblr');
          edge(q0, q1, yt, .16, yDoorCeil - .08);
        } else {
          // muro traseiro branco com faixa verde-escura no topo
          w.wallRun(...q0, ...q1, yt, .26, BR, 0, { cap: VG, lvl: 0 });
        }
        // segundo vomitório visual branco inclinado (Bancada Sul, foto 4)
        if (extraVom === i) {
          const tv = .55, ev0 = P(A3, tv), ev1 = P(B3, tv), yBack = Y + tv * N * r + .9, yFr = Y + .9, th = .12;
          for (const [eIn, eVom] of [[i0, ev0], [i1, ev1]]) {
            const fv = new Fac(w, eVom, eIn), gV = fv.g(BT), pV = (u, d, y) => [fv.x(u, d), y, fv.z(u, d)];
            gV.quad(pV(0, -th, Y - .3), pV(fv.L, -th, Y - .3), pV(fv.L, -th, yFr), pV(0, -th, yBack), BR, E14, E14, E14, E14, [-fv.nx, 0, -fv.nz]);
            gV.quad(pV(fv.L, th, Y - .3), pV(0, th, Y - .3), pV(0, th, yBack), pV(fv.L, th, yFr), BR, E14, E14, E14, E14, [fv.nx, 0, fv.nz]);
            gV.quad(pV(0, -th, yBack), pV(fv.L, -th, yFr), pV(fv.L, th, yFr), pV(0, th, yBack), BR, E14, E14, E14, E14, UP);
            gV.quad(pV(fv.L, -th, Y - .3), pV(fv.L, th, Y - .3), pV(fv.L, th, yFr), pV(fv.L, -th, yFr), BR, E14, E14, E14, E14, [fv.dx, 0, fv.dz]);
          }
        }
      } else {
        // ---------- TÚNEL AZUL TRANSITÁVEL POR BAIXO DA BANCADA CURVA ----------
        const tVom = kOver / N, v0 = P(A3, tVom), v1 = P(B3, tVom);
        const o0 = [q0[0] - nx * 1.8, q0[1] - nz * 1.8], o1 = [q1[0] - nx * 1.8, q1[1] - nz * 1.8];
        const outMid = [(o0[0] + o1[0]) / 2, (o0[1] + o1[1]) / 2];
        const hOut = Math.min(Y, w.H(...outMid));
        // ponte dos degraus de cima (transitável a partir dos degraus adjacentes!)
        w.addTeto([v0, v1, q1, q0], yRad, Y + kOver * r - .25);
        // chão em rampa contínua e suave de i0..i1 (Y) até o0..o1 (hOut) — sempre acima do terreno!
        g.quad([i0[0], Y + .01, i0[1]], [i1[0], Y + .01, i1[1]], [o1[0], hOut + .02, o1[1]], [o0[0], hOut + .02, o0[1]], BC2, E14, E14, E14, E14, UP);
        w.addTeto([i0, i1, o1, o0], ([x, z]) => {
          const rr = Math.hypot(x - c.x, z - c.z);
          return lerp(Y + .01, hOut + .02, clamp((rr - rMid) / (rOut + 1.8 - rMid || 1), 0, 1));
        }, hOut - 1.5);
        // teto do túnel, luzes e registo da câmara
        g.quad([v0[0], yCeil, v0[1]], [q0[0], yCeil, q0[1]], [q1[0], yCeil, q1[1]], [v1[0], yCeil, v1[1]], BC, E14, E14, E14, E14, [0, -1, 0]);
        const tunPoly = [v0, v1, q1, q0];
        (w.interiores ||= []).push({ em: (x, z) => w.inPoly(x, z, tunPoly), y: yCeil - .06 });
        for (const fL of [.3, .7]) {
          const lx = lerp((v0[0] + v1[0]) / 2, (q0[0] + q1[0]) / 2, fL), lz = lerp((v0[1] + v1[1]) / 2, (q0[1] + q1[1]) / 2, fL);
          DT.at(lx, lz).box(lx, yCeil - .06, lz, 1.1, .04, .18, [1, .97, .9, 0], aceso(), -Math.atan2(q1[1] - q0[1], q1[0] - q0[0]));
        }
        // paredes laterais do túnel (normais viradas PARA DENTRO do túnel!) + muretes brancos inclinados do vomitório
        for (const [eIn, eVom, eOut, flip] of [[i0, v0, q0, 1], [i1, v1, q1, -1]]) {
          const fw = new Fac(w, flip > 0 ? eVom : eOut, flip > 0 ? eOut : eVom);
          fw.wall(0, fw.L, hOut - .5, hOut - .5, yCeil, yCeil, 0, BC, 14);
          edge(eOut, eVom, yCeil - .1, .09);
          // murete branco inclinado do vomitório à frente do túnel (fotos 3, 4 e 5!)
          const fv = new Fac(w, eVom, eIn);
          const gV = fv.g(BT), pV = (u, d, y) => [fv.x(u, d), y, fv.z(u, d)], yBack = yCeil + .95, yFr = Y + .95, th = .13;
          gV.quad(pV(0, -th, hOut - .5), pV(fv.L, -th, hOut - .5), pV(fv.L, -th, yFr), pV(0, -th, yBack), BR, E14, E14, E14, E14, [-fv.nx, 0, -fv.nz]);
          gV.quad(pV(fv.L, th, hOut - .5), pV(0, th, hOut - .5), pV(0, th, yBack), pV(fv.L, th, yFr), BR, E14, E14, E14, E14, [fv.nx, 0, fv.nz]);
          gV.quad(pV(0, -th, yBack), pV(fv.L, -th, yFr), pV(fv.L, th, yFr), pV(0, th, yBack), BR, E14, E14, E14, E14, UP);
          gV.quad(pV(fv.L, -th, hOut - .5), pV(fv.L, th, hOut - .5), pV(fv.L, th, yFr), pV(fv.L, -th, yFr), BR, E14, E14, E14, E14, [fv.dx, 0, fv.dz]);
          edge(eVom, eIn, yBack, .1);
        }
        // parede traseira apenas ACIMA do túnel (permite entrar por baixo!)
        const fb = new Fac(w, q0, q1);
        boxF(fb, 0, fb.L, -.16, .16, yCeil, yt, BR, 'ftbk');
        fb.box(DT, -.1, fb.L + .1, yt - .18, yt + .04, -.2, .2, VG, 'ftblr');
        fb.box(DT, -.1, fb.L + .1, yCeil - .04, yCeil + .2, -.2, .2, VG, 'ftblr');
        edge(q0, q1, yt, .16, yCeil - .08);
        // pavimentação curta à entrada exterior do túnel
        chao([q0, q1, [q1[0] - nx * 4.2, q1[1] - nz * 4.2], [q0[0] - nx * 4.2, q0[1] - nz * 4.2]], 15, rgb(0xc8c3b8), .082);
      }

      // cobertura verde-escura da Bancada Norte (foto 3!)
      if (roof) {
        const rf0 = P(A3, -.12), rf1 = P(B3, -.12), rb0 = P(A3, 1.06), rb1 = P(B3, 1.06);
        g.quad([rf0[0], roofHiF, rf0[1]], [rf1[0], roofHiF, rf1[1]], [rb1[0], roofHiB, rb1[1]], [rb0[0], roofHiB, rb0[1]], VG2, E3, E3, E3, E3, UP);
        g.quad([rb0[0], roofHiB - .14, rb0[1]], [rb1[0], roofHiB - .14, rb1[1]], [rf1[0], roofHiF - .14, rf1[1]], [rf0[0], roofHiF - .14, rf0[1]], rgb(0x28362e), E14, E14, E14, E14, [0, -1, 0]);
        const fr = new Fac(w, rf0, rf1);
        fr.box(DT, -.04, fr.L + .04, roofHiF - .26, roofHiF + .22, -.08, .12, VG, 'ftb');
        if (i % 3 === 0 || i === R.length - 2) {
          const pB = P(A3, 1.0), pF = P(A3, -.08);
          beam(DT, [pB[0], Y + N * r, pB[1]], [pB[0], roofHiB, pB[1]], .1, VG2);
          beam(DT, [pB[0], roofHiB - .06, pB[1]], [pF[0], roofHiF - .06, pF[1]], .08, VG2);
        }
      }

      // paredes fechadas nas duas pontas extremas da bancada curva
      if (i === 0 || i === R.length - 2) {
        const [e0, e1] = i === 0 ? [i0, q0] : [i1, q1];
        for (let k = 0; k < N; k++) {
          const s = [lerp(e0[0], e1[0], k / N), lerp(e0[1], e1[1], k / N)], t = [lerp(e0[0], e1[0], (k + 1) / N), lerp(e0[1], e1[1], (k + 1) / N)];
          g.quad([s[0], Y - .6, s[1]], [t[0], Y - .6, t[1]], [t[0], Y + (k + 1) * r + .9, t[1]], [s[0], Y + (k + 1) * r + .9, s[1]], BR, E14);
        }
        edge(e0, e1, yt, .16);
      }
    }
    if (rearSign) {
      const s = b.F.slice(2, 7).sort((p2, q2) => q2.L - p2.L)[0];
      if (s) sg(s, 'h_est', s.L / 2, Y + 2.8, Math.min(17, s.L - 1), .18);
    }
    return { ends: [P(R[0], 1), P(R[R.length - 1], 1)], R };
  }

  // Bancada Norte (coberta, 10 degraus, escadas amarelas, túnel azul norte na fatia 11, rouparia debaixo das fatias 6..7)
  const { ends: [nW, nE], R: bnR } = curvaBancada(w.B.banc_n, { N: 10, r: .44, roof: true, tunSlice: 11, stairSlices: [2, 6, 10, 12, 17, 21], greenRows: false, rearSign: false, room: { slStart: 6, slEnd: 8, doorSl: 7, tRoom: .60 } });
  // Bancada Sul (descoberta, 8 degraus verde/branco, 2 vomitórios, túnel azul sul na fatia 9, bar compacto debaixo da fatia 17)
  const { ends: [sE, sW], R: bsR } = curvaBancada(w.B.banc_s, { N: 8, r: .42, roof: false, tunSlice: 9, stairSlices: [8, 10, 16], greenRows: true, rearSign: true, extraVom: 16, room: { slStart: 17, slEnd: 18, doorSl: 17, tRoom: .62 } });

  // ============================================================================================
  // 4. DELINEADO A VERDE — Redes hexagonais exteriores (3 m) a fechar os 4 vãos entre bancadas
  // ============================================================================================
  const verdeRuns = [
    [cantos.cN, [573.5, -158.5], nW],     // vão NO (banc_c -> banc_n, por fora da torre NO sem pisar o passeio)
    [nE, [675.5, -184.5], cantos.eN],     // vão NE (banc_n -> banc_e, por fora da torre NE)
    [sE, [713.5, -83.0], cantos.eS],      // vão SE (banc_s -> sul da banc_e, por fora da torre SE e deixando a boca do túnel SE livre!)
    [cantos.cS, [611.5, -52.5], sW]       // vão SO (banc_c -> banc_s, deixando o passeio exterior livre)
  ];
  for (const poly of verdeRuns) {
    for (let i = 0; i + 1 < poly.length; i++) hexRun(poly[i], poly[i + 1], 3.0, { step: 3.4, col: REDE, post: ACO });
  }

  // ============================================================================================
  // 5. DELINEADO A VERMELHO — Rede hexagonal à volta do relvado com 4 portas abertas (N, S, E, O)
  // ============================================================================================
  {
    const Uf = 56.8, Vf = 39.5, Uc = 52.0, Vc = 34.0, hRed = 2.2;
    // 4 lados principais (cada um com 1 porta aberta de 2,4 m no centro para aceder ao relvado)
    hexRun(pt(-Uc, Vf), pt(Uc, Vf), hRed, { y: Y, gate: { t: .5, w: 2.4, dir: -1 } });   // Oeste (em frente ao Toino e bancos)
    hexRun(pt(Uc, -Vf), pt(-Uc, -Vf), hRed, { y: Y, gate: { t: .5, w: 2.4, dir: -1 } }); // Este
    hexRun(pt(Uf, Vc), pt(Uf, -Vc), hRed, { y: Y, gate: { t: .5, w: 2.4, dir: -1 } });   // Norte
    hexRun(pt(-Uf, -Vc), pt(-Uf, Vc), hRed, { y: Y, gate: { t: .5, w: 2.4, dir: -1 } }); // Sul
    // 4 cantos chanfrados que fecham o anel em torno do relvado
    for (const [a, b] of [
      [pt(Uc, Vf), pt(Uf, Vc)], [pt(Uf, -Vc), pt(Uc, -Vf)],
      [pt(-Uc, -Vf), pt(-Uf, -Vc)], [pt(-Uf, Vc), pt(-Uc, Vf)]
    ]) hexRun(a, b, hRed, { y: Y });
  }

  // ============================================================================================
  // 6. PONTOS ROXOS — 2 Estátuas de leões sentados em pedra sobre pilares a ladear o caminho
  // ============================================================================================
  {
    const angLeao = Math.atan2(-.653, .757); // virados para quem sobe o caminho desde a entrada
    leaoEstatua(553.9, -82.8, angLeao);
    leaoEstatua(557.3, -80.0, angLeao);
  }

  // ============================================================================================
  // 7. PUBLICIDADE, BANCOS DE SUPLENTES (verde/branco), TORRES DE LUZ, MARCADOR E SINTÉTICO
  // ============================================================================================
  {
    const a = Math.atan2(p.vx, p.vz), keys = ['h_delta', 'h_nab', 'h_cub', 'h_delta', 'h_galp', 'h_inter', 'h_contt', 'h_delta']; let n = 0;
    const bd = (x, z, t) => {
      let j = n * 7 % w.T.shops.length; while (!S['t' + j]) j = (j + 1) % w.T.shops.length;
      const k = n % 3 === 1 ? 't' + j : keys[n % keys.length], L = 5.4, h = .95, y = w.H(x, z), nx = Math.sin(t), nz = Math.cos(t), r = S[k], ww = Math.min(L - .3, h * .86 * r.k);
      bx(x, y, z, L, h, .08, t, n % 2 ? W1 : rgb(0xf3f1ea));
      GT.at(x, z).face(x + nx * .06 - nz * ww / 2, z + nz * .06 + nx * ww / 2, x + nx * .06 + nz * ww / 2, z + nz * .06 - nx * ww / 2, y + h / 2 - ww / r.k / 2, y + h / 2 + ww / r.k / 2, nx, nz, r, W1); n++;
    };
    for (let i = 0; i < 14; i++) { const u = (i - 6.5) * 6.6; for (const s of [-1, 1]) { if ((s > 0 && Math.abs(u) < 9) || (s < 0 && Math.abs(u) < 4)) continue; bd(p.x + p.ux * u + p.vx * s * (p.W / 2 + 1.6), p.z + p.uz * u + p.vz * s * (p.W / 2 + 1.6), a + (s > 0 ? Math.PI : 0)); } }
    const e = Math.atan2(p.ux, p.uz);
    for (let i = 0; i < 9; i++) { const v = (i - 4) * 6.6; if (Math.abs(v) < 1) continue; for (const s of [-1, 1]) bd(p.x + p.vx * v + p.ux * s * (p.L / 2 + 2.6), p.z + p.vz * v + p.uz * s * (p.L / 2 + 2.6), e + (s > 0 ? Math.PI : 0)); }
    // bancos de suplentes brancos/creme com assentos verdes (como nas fotos 3 e 5!)
    for (const s of [-1, 1]) {
      const x = p.x + p.ux * s * 9 + p.vx * (p.W / 2 + 2.8), z = p.z + p.uz * s * 9 + p.vz * (p.W / 2 + 2.8), t = a + Math.PI;
      const f = new Fac(w, [x - Math.cos(t) * 2.8, z + Math.sin(t) * 2.8], [x + Math.cos(t) * 2.8, z - Math.sin(t) * 2.8]), y = w.H(x, z);
      f.box(DT, 0, 5.6, y, y + 2, -1.1, -1.02, rgb(0xe8e5d8)); f.box(DT, 0, 5.6, y + 2, y + 2.08, -1.1, .4, BR);
      for (const u of [0, 5.52]) f.box(DT, u, u + .08, y, y + 2, -1.1, .1, rgb(0xe8e5d8));
      f.box(DT, .2, 5.4, y + .4, y + .5, -.95, -.5, VG); solid(f, 0, 5.6, -1.1, .1, y + 2);
    }
  }
  // 4 torres de iluminação em treliça
  for (const [x, z] of [[577, -157], [672, -186], [706, -84], [604, -62]]) {
    const y = w.H(x, z); torre(x, z, y, 24, 1.7, .7, ACO, .07, 2.4); const a = Math.atan2(c.x - x, c.z - z);
    bx(x, y + 24, z, 3.4, 2.2, .3, a, ACO);
    for (let i = -2; i < 3; i++) for (const h of [.3, 1.2]) bx(x + Math.cos(a) * i * .66 + Math.sin(a) * .2, y + 24 + h, z - Math.sin(a) * i * .66 + Math.cos(a) * .2, .5, .6, .12, a, [1, 1, .95, 0]);
  }
  // marcador (posicionado junto ao canto SO/Sul livre das portas do relvado, como na foto 4)
  {
    const [x, z] = pt(-59.5, 22), y = w.H(x, z), a = Math.atan2(p.ux, p.uz);
    for (const s of [-2, 2]) pole(x + Math.cos(a) * s, y, z - Math.sin(a) * s, 5, .12, ACO);
    bx(x, y + 3.6, z, 5.6, 2.4, .3, a, DK); face('h_scc', x + Math.sin(a) * .17, z + Math.cos(a) * .17, y + 5.2, 4.6, a);
    for (const s of [-1.3, 1.3]) bx(x + Math.cos(a) * s + Math.sin(a) * .16, y + 3.9, z - Math.sin(a) * s + Math.cos(a) * .16, .8, 1, .04, a, [1, .75, .2, 0]);
  }
  // rede à volta do campo sintético
  const q = w.pitch.find(t => t.k === 9);
  if (q) {
    w.sintetico = { x: q.x, z: q.z, p: q };
    const O = (s, t) => [q.x + q.ux * s * (q.L / 2 + 3) + q.vx * t * (q.W / 2 + 3), q.z + q.uz * s * (q.L / 2 + 3) + q.vz * t * (q.W / 2 + 3)], K4 = [O(-1, -1), O(1, -1), O(1, 1), O(-1, 1)];
    for (let i = 0; i < 4; i++) {
      const a = K4[i], b = K4[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 6);
      for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n); pole(x, w.H(x, z), z, 3, .045, rgb(0x2d5f45)); }
      const g0 = i === 3 ? .12 : -1;
      for (let k = 0; k < n; k++) {
        if (g0 > 0 && k === (n >> 1)) continue;
        const s = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], t = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)];
        w.railRun(...s, ...t, 0, 2.9, 'mesh', 2.9, rgb(0x3d7a5c)); w.addEdge(...s, ...t, w.H(...s) + 2.9, .05);
      }
    }
  }

  // ============================================================================================
  // 8. EXTRAS DO ESTÁDIO (arbustos, pista RC, petanca, ginásio, sala de imprensa, bar sul, rouparia e portão Rua Dom Dinis)
  // ============================================================================================
  estadioExtras({ c, p, Y, pt, fC, bnR, bsR, boxF, edge });
}
