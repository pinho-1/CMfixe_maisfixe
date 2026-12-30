import { w, BT, DT, FT, GT, pb, P3, sg, bx, pole, beam, line, chao, quadF, sebe } from './places.js';
import { Fac } from './houses.js';
import { E } from './mats.js';
import { rgb, clamp, lerp, hash, TAU, dist, pick } from './util.js';
import { aceso, piso } from './entrar.js';
import { vidro } from './cafes.js';
import { Person, LOOK } from './actors.js';

// Extras do Estádio Capitão César Correia:
// - Arbustos retangulares contínuos a meia altura a contornar todos os caminhos à volta do estádio.
// - Pista de carros telecomandados em terra batida (sem carros por enquanto) no relvado a SO.
// - Campo de petanca coberto por toldo em cúpula sobre 4 postes nos 4 cantos (a NO).
// - Ginásio semicircular envidraçado + entrada lateral expandido sob a bancada Oeste (Sul) + NPC Olegário.
// - Sala de imprensa semicircular em alvenaria branca (sem vidro espelhado) expandida sob a bancada Oeste (Norte) + Matela + painel branco padrão.
// - Bar compacto debaixo da bancada Sul + expositor de pacotes de batatas + NPC (batatas fritas & ice teas).
// - Rouparia debaixo da bancada Norte com parede frontal + porta verde + prateleiras altas de camisolas + NPC Canário.
// - Portão Norte em chapa canelada vertical verde-escura com arame farpado, placa branca do emblema e muro branco com rodapé/pilares cinzentos virado para a Rua Dom Dinis.

const VG = rgb(0x1b5e36), VG2 = rgb(0x134728), VG3 = rgb(0x257444);
const BR = rgb(0xf4f5f2), BR2 = rgb(0xe5e6e0), BC = rgb(0xc8c7c1), BC2 = rgb(0xa8a7a1);
const FERRO = rgb(0x2b3034), ACO = rgb(0x9aa2a6), PRETO = rgb(0x1a1d20), MAD = rgb(0x7c5634), MADE = rgb(0x4f351e);
const VERM = rgb(0xc81e24), BORDO = rgb(0x6e1828), AM = rgb(0xe5b822), BORR = rgb(0x2d3136), ESP = rgb(0x9ab4c4);
const E14 = E(14), UP = [0, 1, 0];

const distSeg = (px, pz, ax, az, bx2, bz2) => {
  const dx = bx2 - ax, dz = bz2 - az, l2 = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
};

// ============================================================================================
// CONSTRUÇÃO 3D E COLISÕES DOS NOVOS ELEMENTOS (chamado no fim de estadio() em estadio.js)
// ============================================================================================
export function estadioExtras(ctx) {
  const { c, Y, fC, bnR, bsR, boxF, edge } = ctx;
  const salas = w.estadioSalas = {};
  const keepClear = []; // [x, z, r] zonas onde os arbustos nunca devem nascer (portas, túneis, leões, pista, petanca)
  const addClear = (x, z, r) => keepClear.push([x, z, r]);

  // leões roxos e acessos existentes (centrados nos acessos para nunca interromperem as sebes do lado oposto do caminho!)
  addClear(553.9, -82.8, 2.7); addClear(557.3, -80.0, 2.7);
  addClear(581.4, -100.0, 4.4); addClear(586.2, -101.9, 3.8); // túnel oeste + cruzamento
  addClear(615.6, -191.6, 4.4);                               // túnel norte
  addClear(677.2, -50.8, 4.2);                                // túnel sul (só do lado da bancada)
  addClear(708.5, -101.7, 5.2);                               // túnel este
  addClear(714.5, -98.5, 4.6); addClear(719.2, -95.2, 4.0);   // acesso do passeio Este ao túnel este (só lado da bancada!)
  addClear(526.2, -50.2, 4.4); addClear(528.1, -53.6, 3.2);   // boca do portão principal aberto

  // auxiliar: caixa alinhada a uma fachada com faces completas
  const mov = (f, u, d, y, L, h, D, col, T = DT) => T.at(f.x(u, d), f.z(u, d)).box(f.x(u, d), y, f.z(u, d), L, h, D, col, pb, f.rot);
  // auxiliar: sólido de revolução alinhado a uma fachada
  const cyl = (f, u, d, y, r, h, col, seg = 8, T = DT) => T.at(f.x(u, d), f.z(u, d)).lathe(f.x(u, d), y, f.z(u, d), [[r, 0], [r, h], [0, h + .001]], seg, col, pb);

  // ============================================================================================
  // 1. PISTA DE CARROS TELECOMANDADOS (rosa a SO — só a pista, sem carros por enquanto)
  // ============================================================================================
  {
    const ctrl = [
      [564.5, -75.5], [570.5, -75.0], [576.0, -69.5], [582.5, -60.5],
      [589.0, -52.5], [586.0, -47.0], [578.0, -49.0], [574.5, -56.5],
      [571.0, -61.5], [566.0, -56.0], [561.5, -55.5], [557.0, -61.0],
      [562.0, -65.0], [560.5, -71.5]
    ];
    const cr = (p0, p1, p2, p3, t) => {
      const t2 = t * t, t3 = t2 * t;
      return [
        .5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
      ];
    };
    const pts = [], sub = 6, nc = ctrl.length;
    for (let i = 0; i < nc; i++) {
      const p0 = ctrl[(i + nc - 1) % nc], p1 = ctrl[i], p2 = ctrl[(i + 1) % nc], p3 = ctrl[(i + 2) % nc];
      for (let s = 0; s < sub; s++) pts.push(cr(p0, p1, p2, p3, s / sub));
    }
    const N = pts.length, half = 1.05, curbW = .24;
    const norm = pts.map((q, i) => {
      const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      return [-dz / l, dx / l];
    });
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, p0 = pts[i], p1 = pts[j], n0 = norm[i], n1 = norm[j];
      const Q = (o0, o1) => [
        [p0[0] + n0[0] * o0, p0[1] + n0[1] * o0],
        [p0[0] + n0[0] * o1, p0[1] + n0[1] * o1],
        [p1[0] + n1[0] * o1, p1[1] + n1[1] * o1],
        [p1[0] + n1[0] * o0, p1[1] + n1[1] * o0]
      ];
      // terra batida da pista RC (k=2: textura de terra compactada + berma exterior em terra mais escura)
      chao(Q(-half - curbW - .28, half + curbW + .28), 2, rgb(0x9a7048), .084);
      chao(Q(-half, half), 2, rgb(0xb88658), .094);
      // corretores (zebras) vermelhos e brancos nos dois bordos
      const cZebra = i % 2 ? VERM : BR;
      chao(Q(-half - curbW, -half), 27, cZebra, .100);
      chao(Q(half, half + curbW), 27, cZebra, .100);
      // pequena bordadura baixa de proteção exterior nos troços largos
      if (i % 2 === 0) {
        const bx0 = [p0[0] + n0[0] * (half + curbW + .12), p0[1] + n0[1] * (half + curbW + .12)];
        const bx1 = [p1[0] + n1[0] * (half + curbW + .12), p1[1] + n1[1] * (half + curbW + .12)];
        const y0 = w.H(...bx0), y1 = w.H(...bx1);
        beam(DT, [bx0[0], y0 + .12, bx0[1]], [bx1[0], y1 + .12, bx1[1]], .045, i % 4 ? BR : VERM);
      }
      if (i % 4 === 0) addClear(p0[0], p0[1], 3.0);
    }
    // meta quadriculada e pórtico mini RC na reta principal (segmento 14)
    {
      const m = 14, p0 = pts[m], p1 = pts[(m + 1) % N], n0 = norm[m], n1 = norm[(m + 1) % N];
      for (let k = 0; k < 6; k++) {
        const a = lerp(-half, half, k / 6), b = lerp(-half, half, (k + 1) / 6);
        chao([
          [p0[0] + n0[0] * a, p0[1] + n0[1] * a], [p0[0] + n0[0] * b, p0[1] + n0[1] * b],
          [p1[0] + n1[0] * b, p1[1] + n1[1] * b], [p1[0] + n1[0] * a, p1[1] + n1[1] * a]
        ], 27, k % 2 ? PRETO : BR, .106);
      }
      const pL = [p0[0] - n0[0] * (half + .35), p0[1] - n0[1] * (half + .35)];
      const pR = [p0[0] + n0[0] * (half + .35), p0[1] + n0[1] * (half + .35)];
      const yL = w.H(...pL), yR = w.H(...pR);
      pole(pL[0], yL, pL[1], 1.55, .035, VERM, DT, 6);
      pole(pR[0], yR, pR[1], 1.55, .035, VERM, DT, 6);
      beam(DT, [pL[0], yL + 1.48, pL[1]], [pR[0], yR + 1.48, pR[1]], .06, BR);
    }
    // pequeno palanque de pilotos de madeira a olhar para a pista
    {
      const fP = new Fac(w, [571.6, -78.2], [575.4, -76.5]);
      const yP = Math.min(w.H(...fP.p), w.H(...fP.q));
      mov(fP, fP.L / 2, 0, yP, fP.L, .62, 1.15, MAD, BT);
      for (const u of [.15, fP.L - .15]) for (const d of [-.48, .48]) pole(fP.x(u, d), yP + .62, fP.z(u, d), .95, .035, FERRO, DT, 6);
      beam(DT, [fP.x(.15, .48), yP + 1.52, fP.z(.15, .48)], [fP.x(fP.L - .15, .48), yP + 1.52, fP.z(fP.L - .15, .48)], .03, FERRO);
      beam(DT, [fP.x(.15, -.48), yP + 1.52, fP.z(.15, -.48)], [fP.x(fP.L - .15, -.48), yP + 1.52, fP.z(fP.L - .15, -.48)], .03, FERRO);
      edge([fP.x(0, 0), fP.z(0, 0)], [fP.x(fP.L, 0), fP.z(fP.L, 0)], yP + 1.5, .58);
      addClear(fP.mx, fP.mz, 3.2);
    }
  }

  // ============================================================================================
  // 2. TERRENO DE PETANCA COBERTO POR TOLDO EM CÚPULA COM 4 POSTES NOS CANTOS (rosa a NO)
  // ============================================================================================
  {
    const cx = 568.5, cz = -111.0, Lp = 11.4, Wp = 5.8, ang = -.12;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const P = (u, v) => [cx + u * cs - v * sn, cz + u * sn + v * cs]; // u: E-O (largura), v: N-S (comprimento)
    const hu = Wp / 2, hv = Lp / 2;
    const K = [P(-hu, -hv), P(hu, -hv), P(hu, hv), P(-hu, hv)];
    const y0 = Math.max(...K.map(q => w.H(...q)));
    // terreno de gravilha fina/saibro compactado de petanca
    chao(K, 2, rgb(0xd8c69d), .098);
    // bordadura baixa de madeira em torno do campo (aberta a Este para entrar do caminho!)
    const bordo = (a, b) => {
      const f = new Fac(w, a, b), y = Math.min(w.H(...a), w.H(...b));
      mov(f, f.L / 2, 0, y, f.L, .18, .16, MAD, BT);
    };
    bordo(K[0], K[1]); // Norte
    bordo(K[2], K[3]); // Sul
    bordo(K[3], K[0]); // Oeste
    bordo(K[1], P(hu, -1.6)); // Este norte (deixa vão livre de 3,2 m a meio!)
    bordo(P(hu, 1.6), K[2]);  // Este sul
    // 4 postes firmes nos 4 cantos + vigas de remate no topo
    const hPost = 3.25, domeH = 1.65;
    const Kp = [P(-hu - .15, -hv - .15), P(hu + .15, -hv - .15), P(hu + .15, hv + .15), P(-hu - .15, hv + .15)];
    for (let i = 0; i < 4; i++) {
      const q = Kp[i], y = w.H(...q);
      pole(q[0], y - .2, q[1], hPost + .25, .105, VG2, DT, 8);
      w.addEdge(q[0] - .06, q[1], q[0] + .06, q[1], y + hPost, .12);
      const qn = Kp[(i + 1) % 4];
      beam(DT, [q[0], y0 + hPost - .06, q[1]], [qn[0], y0 + hPost - .06, qn[1]], .075, VG2);
    }
    // toldo em cúpula (grelha curva 8x6, visível por cima e por baixo, + arcos diagonais dos 4 postes até ao cume)
    const gD = DT.at(cx, cz), nu = 6, nv = 8;
    const domePt = (s, t) => {
      const u = lerp(-hu - .25, hu + .25, s), v = lerp(-hv - .25, hv + .25, t);
      const [x, z] = P(u, v);
      const su = Math.sin(s * Math.PI), sv = Math.sin(t * Math.PI);
      const h = y0 + hPost + domeH * (su * sv * .78 + Math.min(su, sv) * .22);
      return [x, h, z];
    };
    const cTop = rgb(0xf2efe5), cBot = rgb(0xdad5c8);
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = domePt(i / nu, j / nv), b = domePt((i + 1) / nu, j / nv);
        const d = domePt((i + 1) / nu, (j + 1) / nv), e = domePt(i / nu, (j + 1) / nv);
        gD.quad(a, e, d, b, cTop, pb, pb, pb, pb, UP);
        gD.quad(a, b, d, e, cBot, pb, pb, pb, pb, [0, -1, 0]);
      }
    }
    // arcos metálicos estruturais dos 4 postes até ao topo da cúpula
    for (const [cs0, ct0] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      for (let k = 0; k < 5; k++) {
        const t0 = k / 5, t1 = (k + 1) / 5;
        beam(DT, domePt(lerp(cs0, .5, t0), lerp(ct0, .5, t0)), domePt(lerp(cs0, .5, t1), lerp(ct0, .5, t1)), .045, ACO);
      }
    }
    addClear(cx, cz, 7.6);
  }

  // ============================================================================================
  // 3. AUXILIAR PARA SALAS SEMICIRCULARES + EXPANSÃO DEBAIXO DA BANCADA OESTE (banc_c)
  // ============================================================================================
  function salaSemicirculo(uc, ru, rd, doorSegs, o = {}) {
    const d0 = -10.6, dIn = o.dIn ?? -5.4, nSeg = 10, arc = [];
    for (let i = 0; i <= nSeg; i++) {
      const a = i / nSeg * Math.PI;
      arc.push([fC.x(uc - Math.cos(a) * ru, d0 - Math.sin(a) * rd), fC.z(uc - Math.cos(a) * ru, d0 - Math.sin(a) * rd)]);
    }
    const doorMid = arc[Math.floor((doorSegs[0] + doorSegs[doorSegs.length - 1] + 1) / 2)];
    const pInS = [fC.x(uc - ru, dIn), fC.z(uc - ru, dIn)];
    const pInN = [fC.x(uc + ru, dIn), fC.z(uc + ru, dIn)];
    const pInM = [fC.x(uc, dIn), fC.z(uc, dIn)];
    // cota do chão sempre acima do terreno natural em TODA a sala (inclusive debaixo da bancada!), mantendo o teto abaixo dos degraus
    const yOut = w.H(doorMid[0] - fC.nx * 2.1, doorMid[1] - fC.nz * 2.1);
    const yF = Math.max(w.H(doorMid[0], doorMid[1]), w.H(...pInS), w.H(...pInN), w.H(...pInM)) + .06;
    const H = 2.65, yT = yF + H;
    // polígono completo: semicírculo exterior + retângulo interior debaixo da bancada Oeste!
    const poly = [...arc, pInN, pInS];
    // chão transitável nivelado (piso regista em w.H para jogador e NPCs em toda a sala!)
    piso(poly, yF);
    const g = BT.at(...doorMid);
    const ctr = [fC.x(uc, d0 - rd * .38), fC.z(uc, d0 - rd * .38)];
    // 1) laje do chão, teto interior e cobertura plana exterior na parte semicircular (para fora)
    for (let i = 0; i < nSeg; i++) {
      const p0 = arc[i], p1 = arc[i + 1];
      g.tri([ctr[0], yF + .005, ctr[1]], [p1[0], yF + .005, p1[1]], [p0[0], yF + .005, p0[1]], o.floorCol || BC, E14, E14, E14, UP);
      g.tri([ctr[0], yT - .12, ctr[1]], [p0[0], yT - .12, p0[1]], [p1[0], yT - .12, p1[1]], BR2, E14, E14, E14, [0, -1, 0]);
      g.tri([ctr[0], yT + .12, ctr[1]], [p1[0], yT + .12, p1[1]], [p0[0], yT + .12, p0[1]], BC2, E14, E14, E14, UP);
    }
    g.tri([ctr[0], yF + .005, ctr[1]], [arc[0][0], yF + .005, arc[0][1]], [arc[nSeg][0], yF + .005, arc[nSeg][1]], o.floorCol || BC, E14, E14, E14, UP);
    g.tri([ctr[0], yT - .12, ctr[1]], [arc[nSeg][0], yT - .12, arc[nSeg][1]], [arc[0][0], yT - .12, arc[0][1]], BR2, E14, E14, E14, [0, -1, 0]);
    g.tri([ctr[0], yT + .12, ctr[1]], [arc[0][0], yT + .12, arc[0][1]], [arc[nSeg][0], yT + .12, arc[nSeg][1]], BC2, E14, E14, E14, UP);
    // 2) extensão retangular por DEBAIXO da bancada Oeste (d = d0 até dIn): chão, teto e paredes interiores!
    g.quad([arc[0][0], yF + .005, arc[0][1]], [pInS[0], yF + .005, pInS[1]], [pInN[0], yF + .005, pInN[1]], [arc[nSeg][0], yF + .005, arc[nSeg][1]], o.floorCol || BC, E14, E14, E14, E14, UP);
    g.quad([arc[nSeg][0], yT - .12, arc[nSeg][1]], [pInN[0], yT - .12, pInN[1]], [pInS[0], yT - .12, pInS[1]], [arc[0][0], yT - .12, arc[0][1]], BR2, E14, E14, E14, E14, [0, -1, 0]);
    // corpo superior do edifício de apoio atrás da bancada (acima do teto da sala, mantendo o exterior intacto!)
    boxF(fC, uc - ru, uc + ru, d0, -8.6, yT - .04, Y + 4.8, BR, 'ftbk');
    edge([fC.x(uc - ru, d0), fC.z(uc - ru, d0)], [fC.x(uc + ru, d0), fC.z(uc + ru, d0)], Y + 5.0, .18, yT - .12);
    // paredes interiores sob a bancada: fundo (d = dIn, virada a Oeste) e laterais (Sul e Norte) — colisão abaixo dos degraus de cima!
    const fBackIn = new Fac(w, pInN, pInS);     // normal aponta a Oeste (para dentro da sala!)
    const fSideS = new Fac(w, pInS, arc[0]);    // normal aponta a Norte (para dentro da sala!)
    const fSideN = new Fac(w, arc[nSeg], pInN); // normal aponta a Sul (para dentro da sala!)
    for (const fw of [fBackIn, fSideS, fSideN]) {
      fw.wall(0, fw.L, yF - .5, yF - .5, yT, yT, 0, BR, 14);
      edge(fw.p, fw.q, yT - .10, .12);
    }
    // pilares estruturais subtis nos dois extremos da abertura sob a bancada (enquadrando a transição semicírculo -> sob bancada)
    for (const uP of [uc - ru + .15, uc + ru - .15]) mov(fC, uP, d0 + .12, yF, .32, H - .1, .32, BR2, BT);
    // registo de teto de câmara + luzes LED no semicírculo e na zona sob a bancada
    (w.interiores ||= []).push({ em: (x, z) => w.inPoly(x, z, poly), y: yT - .18 });
    for (const [lu, ld] of [
      [uc - ru * .42, d0 - rd * .42], [uc, d0 - rd * .55], [uc + ru * .42, d0 - rd * .42],
      [uc - ru * .48, lerp(d0, dIn, .5)], [uc, lerp(d0, dIn, .5)], [uc + ru * .48, lerp(d0, dIn, .5)]
    ]) {
      const [lx, lz] = [fC.x(lu, ld), fC.z(lu, ld)];
      DT.at(lx, lz).box(lx, yT - .18, lz, 1.45, .04, .18, [1, .98, .94, 0], aceso(), fC.rot);
    }
    // paredes curvas exteriores (envidraçadas no ginásio, ou rebocadas com janelas na sala de imprensa)
    for (let i = 0; i < nSeg; i++) {
      const p0 = arc[i], p1 = arc[i + 1], fS = new Fac(w, p1, p0); // normal aponta para FORA (Oeste)
      const isDoor = doorSegs.includes(i);
      // platibanda superior contínua com friso verde
      boxF(fS, 0, fS.L, -.2, .05, yT - .42, yT + .16, BR, 'ftblrk');
      fS.box(DT, -.02, fS.L + .02, yT + .08, yT + .18, -.22, .08, VG, 'ftblr');
      if (isDoor) {
        // ombreiras metálicas da porta aberta + soleira inferior em betão até ao terreno
        boxF(fS, 0, fS.L, -.2, .05, yOut - .5, yF, BC2, 'ftblrk');
        for (const u of [0, fS.L - .08]) fS.box(DT, u, u + .08, yF, yT - .42, -.16, .02, FERRO, 'ftblr');
        edge(p0, p1, yT + .1, .1, yT - .45);
      } else if (o.glassWall) {
        // fachada envidraçada a toda a altura para fora (Ginásio!) com soco até ao terreno
        boxF(fS, 0, fS.L, -.2, .04, yOut - .6, yF + .26, BR, 'ftblrk');
        fS.box(DT, 0, .08, yF + .26, yT - .42, -.12, .02, FERRO, 'ftblr');
        fS.box(DT, fS.L - .08, fS.L, yF + .26, yT - .42, -.12, .02, FERRO, 'ftblr');
        fS.box(DT, 0, fS.L, yF + .26, yF + .32, -.12, .02, FERRO, 'ftb');
        vidro(fS, .08, fS.L - .08, yF + .32, yT - .42, -.05);
        edge(p0, p1, yT + .1, .12);
      } else {
        // parede branca rebocada maciça (Sala de Imprensa: sem fachada espelhada!) com soco cinzento até ao terreno
        boxF(fS, 0, fS.L, -.2, .04, yOut - .6, yF + .36, BC2, 'ftblrk');
        boxF(fS, 0, fS.L, -.2, .04, yF + .36, yT - .42, BR, 'ftblrk');
        edge(p0, p1, yT + .1, .12);
      }
    }
    // letreiro centrado e tangente por cima da porta dupla
    if (o.sign) {
      const pD0 = arc[doorSegs[0]], pD1 = arc[doorSegs[doorSegs.length - 1] + 1];
      const fChord = new Fac(w, pD1, pD0);
      const sag = (doorMid[0] - fChord.mx) * fChord.nx + (doorMid[1] - fChord.mz) * fChord.nz;
      sg(fChord, o.sign, fChord.L / 2, yT - .36, Math.min(2.9, fChord.L - .2), Math.max(.08, sag + .11));
    }
    // rampa / patamar pavimentado suave do exterior (yOut) até à soleira nivelada da sala (yF)
    {
      const pD0 = arc[doorSegs[0]], pD1 = arc[doorSegs[doorSegs.length - 1] + 1];
      const fRamp = new Fac(w, pD1, pD0);
      const sag = (doorMid[0] - fRamp.mx) * fRamp.nx + (doorMid[1] - fRamp.mz) * fRamp.nz;
      const dStart = sag - .15, dEnd = sag + 2.2;
      const rPoly = [[0, dStart], [fRamp.L, dStart], [fRamp.L, dEnd], [0, dEnd]].map(([u, d]) => [fRamp.x(u, d), fRamp.z(u, d)]);
      g.quad([rPoly[0][0], yF + .006, rPoly[0][1]], [rPoly[3][0], yOut + .02, rPoly[3][1]], [rPoly[2][0], yOut + .02, rPoly[2][1]], [rPoly[1][0], yF + .006, rPoly[1][1]], BC, E14, E14, E14, E14, UP);
      // laterais da rampa até ao terreno para não flutuar
      g.quad([rPoly[0][0], yOut - .4, rPoly[0][1]], [rPoly[3][0], yOut - .4, rPoly[3][1]], [rPoly[3][0], yOut + .02, rPoly[3][1]], [rPoly[0][0], yF + .006, rPoly[0][1]], BC2, E14, E14, E14, E14, [-fRamp.dx, 0, -fRamp.dz]);
      g.quad([rPoly[2][0], yOut - .4, rPoly[2][1]], [rPoly[1][0], yOut - .4, rPoly[1][1]], [rPoly[1][0], yF + .006, rPoly[1][1]], [rPoly[2][0], yOut + .02, rPoly[2][1]], BC2, E14, E14, E14, E14, [fRamp.dx, 0, fRamp.dz]);
      w.addTeto(rPoly, ([x, z]) => {
        const d = (x - fRamp.p[0]) * fRamp.nx + (z - fRamp.p[1]) * fRamp.nz;
        return lerp(yF + .006, yOut + .02, clamp((d - dStart) / (dEnd - dStart || 1), 0, 1));
      }, yOut - 1.0);
      addClear(fRamp.x(fRamp.L / 2, sag + 1.2), fRamp.z(fRamp.L / 2, sag + 1.2), 3.4);
    }
    return { poly, yF, yT, d0, dIn, uc, ru, rd, doorMid };
  }

  // ============================================================================================
  // 4. GINÁSIO ENVIDRAÇADO (ENTRADA LATERAL [7,8]) EXPANDIDO SOB A BANCADA OESTE (Sul) + MÁQUINAS + OLEGÁRIO
  // ============================================================================================
  {
    const G = salaSemicirculo(23.3, 7.2, 4.8, [7, 8], { floorCol: BORR, glassWall: true, sign: 'h_ginasio', dIn: -5.4 });
    const y = G.yF, dIn = G.dIn, d0 = G.d0;
    // grande espelho a todo o comprimento na parede interior do fundo (debaixo da bancada!)
    const fBack = new Fac(w, [fC.x(29.6, dIn - .08), fC.z(29.6, dIn - .08)], [fC.x(17.0, dIn - .08), fC.z(17.0, dIn - .08)]);
    fBack.plain(DT, .4, fBack.L - .4, y + .62, y + 2.38, .01, ESP);
    fBack.box(DT, .35, fBack.L - .35, y + .57, y + .63, 0, .03, ACO, 'ftb');
    fBack.box(DT, .35, fBack.L - .35, y + 2.37, y + 2.43, 0, .03, ACO, 'ftb');

    // auxiliar: barra com discos de pesos
    const barraPesos = (u, d, yh, len = 1.65) => {
      beam(DT, P3(fC, u - len / 2, d, yh), P3(fC, u + len / 2, d, yh), .018, ACO);
      for (const s of [-1, 1]) for (const [off, r] of [[len / 2 - .12, .21], [len / 2 - .21, .17]]) {
        mov(fC, u + s * off, d, yh - r, .045, r * 2, r * 2, PRETO);
      }
    };
    // 1) Estante larga de Halteres junto ao espelho (debaixo da bancada)
    {
      const u = 23.3, d = dIn - .62;
      mov(fC, u, d, y, 3.6, .78, .44, FERRO);
      for (const yh of [.36, .74]) for (let i = 0; i < 10; i++) {
        const hu = lerp(u - 1.55, u + 1.55, i / 9);
        mov(fC, hu, d - .04, y + yh, .08, .12, .24, PRETO);
        mov(fC, hu, d - .04, y + yh + .04, .035, .04, .14, ACO);
      }
      edge([fC.x(u - 1.8, d), fC.z(u - 1.8, d)], [fC.x(u + 1.8, d), fC.z(u + 1.8, d)], y + .9, .26);
    }
    // 2) Banco de Supino (Bench Press — sob a bancada, ala Sul)
    {
      const u = 18.4, d = dIn - 2.2;
      mov(fC, u, d, y + .42, .38, .08, 1.32, VERM);
      for (const o of [-.52, .52]) mov(fC, u, d + o, y, .32, .42, .08, FERRO);
      for (const s of [-.56, .56]) {
        mov(fC, u + s, d + .46, y, .06, 1.18, .06, FERRO);
        mov(fC, u + s, d + .28, y, .06, .06, .52, FERRO);
      }
      barraPesos(u, d + .46, y + 1.12, 1.75);
      edge([fC.x(u - .45, d), fC.z(u - .45, d)], [fC.x(u + .45, d), fC.z(u + .45, d)], y + 1.2, .55);
    }
    // 3) Rack de Agachamento (Squat / Power Rack — sob a bancada, ala Norte)
    {
      const u = 28.2, d = dIn - 2.1;
      for (const sx of [-.62, .62]) for (const sd of [-.55, .55]) mov(fC, u + sx, d + sd, y, .065, 2.18, .065, FERRO);
      for (const sx of [-.62, .62]) mov(fC, u + sx, d, y + 2.12, .065, .065, 1.16, FERRO);
      for (const sd of [-.55, .55]) mov(fC, u, d + sd, y + 2.12, 1.3, .065, .065, FERRO);
      for (const sx of [-.62, .62]) mov(fC, u + sx, d, y + .78, .05, .05, 1.12, VERM);
      barraPesos(u, d - .28, y + 1.32, 1.85);
      edge([fC.x(u - .65, d), fC.z(u - .65, d)], [fC.x(u + .65, d), fC.z(u + .65, d)], y + 2.1, .58);
    }
    // 4) Torre de Polia / Lat Pulldown (sob a bancada, centro-sul)
    {
      const u = 20.6, d = dIn - 1.5;
      mov(fC, u, d, y, .68, 2.18, .55, FERRO);
      for (let k = 0; k < 10; k++) mov(fC, u, d, y + .18 + k * .11, .44, .085, .3, k % 2 ? PRETO : rgb(0x2d3236));
      mov(fC, u, d - .55, y + 2.08, .09, .09, 1.1, FERRO);
      beam(DT, P3(fC, u - .58, d - .95, y + 1.88), P3(fC, u + .58, d - .95, y + 1.88), .018, ACO);
      mov(fC, u, d - .95, y + .44, .4, .08, .5, VERM);
      mov(fC, u, d - .95, y, .1, .44, .1, FERRO);
      edge([fC.x(u - .35, d - .45), fC.z(u - .35, d - .45)], [fC.x(u + .35, d - .45), fC.z(u + .35, d - .45)], y + 2.1, .55);
    }
    // 5) Prensa de Pernas / Peito (Leg Press — sob a bancada, centro-norte)
    {
      const u = 25.8, d = dIn - 1.75;
      mov(fC, u, d, y, .85, .14, 1.75, FERRO);
      mov(fC, u, d + .5, y + .14, .65, .75, .45, FERRO);
      mov(fC, u, d - .55, y + .38, .56, .1, .65, VERM);
      beam(DT, P3(fC, u, d - .35, y + .42), P3(fC, u, d + .45, y + 1.25), .055, ACO);
      mov(fC, u, d + .45, y + 1.05, .64, .44, .08, PRETO);
      edge([fC.x(u - .42, d), fC.z(u - .42, d)], [fC.x(u + .42, d), fC.z(u + .42, d)], y + 1.2, .7);
    }
    // 6) Crossover de Cabos (Multi-polia dupla, lado Sul sob a transição)
    {
      const u = 18.6, d = d0 + .4;
      for (const s of [-1.1, 1.1]) {
        mov(fC, u + s, d, y, .46, 2.22, .46, FERRO);
        for (let k = 0; k < 8; k++) mov(fC, u + s, d, y + .2 + k * .11, .3, .08, .24, k % 2 ? PRETO : rgb(0x2d3236));
      }
      mov(fC, u, d, y + 2.16, 2.45, .09, .14, FERRO);
      edge([fC.x(u - 1.15, d), fC.z(u - 1.15, d)], [fC.x(u - .85, d), fC.z(u - .85, d)], y + 2.2, .28);
      edge([fC.x(u + .85, d), fC.z(u + .85, d)], [fC.x(u + 1.15, d), fC.z(u + 1.15, d)], y + 2.2, .28);
    }
    // 7) Máquina de Peito / Peck-Deck (zona semicircular centro-norte, deixando a entrada lateral [7,8] 100% livre!)
    {
      const u = 25.2, d = d0 - 1.95;
      mov(fC, u, d, y, .72, 1.95, .68, FERRO);
      mov(fC, u, d - .55, y + .42, .44, .08, .48, VERM);
      mov(fC, u, d - .25, y + .48, .42, .62, .08, VERM);
      for (const s of [-.48, .48]) beam(DT, P3(fC, u + s, d - .1, y + 1.55), P3(fC, u + s, d - .55, y + 1.05), .028, ACO);
      edge([fC.x(u - .42, d - .2), fC.z(u - .42, d - .2)], [fC.x(u + .42, d - .2), fC.z(u + .42, d - .2)], y + 1.9, .45);
    }
    // 8) 2 Bancos inclinados de halteres no centro-frente e 2 passadeiras viradas para a fachada envidraçada (arco Sul/Centro)!
    for (const u of [21.6, 24.8]) {
      const d = d0 + 1.4;
      mov(fC, u, d, y + .38, .36, .08, 1.12, VERM);
      for (const o of [-.4, .4]) mov(fC, u, d + o, y, .28, .38, .08, FERRO);
    }
    for (const u of [19.6, 22.4]) {
      const d = d0 - 2.35;
      mov(fC, u, d, y, .78, .16, 1.75, PRETO);
      mov(fC, u, d - .74, y + .16, .76, 1.12, .16, FERRO);
      mov(fC, u, d - .72, y + 1.18, .72, .22, .26, rgb(0x222830));
      edge([fC.x(u, d - .8), fC.z(u, d - .8)], [fC.x(u, d + .8), fC.z(u, d + .8)], y + 1.2, .42);
    }
    salas.ginasio = {
      poly: G.poly, y,
      npc: { x: fC.x(24.2, d0 + .5), z: fC.z(24.2, d0 + .5), h: Math.atan2(-fC.nx * .75 + fC.dx * .65, -fC.nz * .75 + fC.dz * .65) }
    };
  }

  // ============================================================================================
  // 5. SALA DE IMPRENSA EXPANDIDA SOB A BANCADA OESTE (Norte) + BALCÃO DO MATELA + PAINEL BRANCO
  // ============================================================================================
  {
    const I = salaSemicirculo(76.2, 7.0, 4.8, [1, 2], { floorCol: rgb(0xdad8d2), glassWall: false, sign: 'h_sala_imp', dIn: -5.4 });
    const y = I.yF, dIn = I.dIn, d0 = I.d0;
    // PAINEL BRANCO DE CONFERÊNCIA DE IMPRENSA na parede funda sob a bancada (triângulos vermelhos, círculos cinzentos e listras verticais amarelas e bordôs)
    const fWall = new Fac(w, [fC.x(81.6, dIn - .09), fC.z(81.6, dIn - .09)], [fC.x(74.4, dIn - .09), fC.z(74.4, dIn - .09)]);
    fWall.box(DT, .05, fWall.L - .05, y + .20, y + 2.52, -.02, .02, BR, 'ftblr');
    fWall.sign('h_imprensa', .14, fWall.L - .14, y + .26, y + 2.46, .035, [1, 1, 1, .95]);

    // mesa da conferência de imprensa à frente do painel (sob a bancada), com toalha verde, 3 microfones e 3 cadeiras
    const tu = 78.0, td = dIn - 1.55;
    mov(fC, tu, td, y, 4.6, .76, .80, VG2);
    mov(fC, tu, td, y + .76, 4.66, .04, .84, BR);
    for (const o of [-1.4, 0, 1.4]) {
      // microfone + garrafa de água
      cyl(fC, tu + o, td - .22, y + .8, .055, .02, PRETO, 8);
      beam(DT, P3(fC, tu + o, td - .22, y + .82), P3(fC, tu + o, td - .08, y + 1.06), .012, PRETO);
      cyl(fC, tu + o, td - .08, y + 1.04, .025, .05, FERRO, 6);
      cyl(fC, tu + o + .28, td - .16, y + .8, .035, .22, rgb(0x8bc4d8), 7);
      // cadeira atrás da mesa
      mov(fC, tu + o, td + .66, y + .44, .46, .06, .44, PRETO);
      mov(fC, tu + o, td + .86, y + .44, .46, .48, .05, PRETO);
      cyl(fC, tu + o, td + .66, y, .035, .44, ACO, 6);
    }
    edge([fC.x(tu - 2.3, td), fC.z(tu - 2.3, td)], [fC.x(tu + 2.3, td), fC.z(tu + 2.3, td)], y + 1.0, .44);
    // 3 filas espaçosas de cadeiras de jornalistas viradas para o painel (sob a bancada até à transição!)
    for (const dRow of [dIn - 3.35, dIn - 4.45, dIn - 5.55]) {
      for (let i = 0; i < 5; i++) {
        const cu = lerp(75.2, 80.8, i / 4);
        mov(fC, cu, dRow, y + .42, .42, .05, .4, BORDO);
        mov(fC, cu, dRow - .18, y + .42, .42, .42, .04, BORDO);
        for (const sx of [-.17, .17]) for (const sd of [-.16, .16]) mov(fC, cu + sx, dRow + sd, y, .03, .42, .03, FERRO);
      }
    }
    // câmara de TV em tripé no fundo da sala virada para a mesa de imprensa
    {
      const cu = 78.0, cd = d0 - 1.65;
      for (const [ou, od] of [[-.26, -.22], [.26, -.22], [0, .28]]) beam(DT, P3(fC, cu + ou, cd + od, y), P3(fC, cu, cd, y + 1.42), .018, PRETO);
      mov(fC, cu, cd, y + 1.42, .24, .22, .46, PRETO);
      cyl(fC, cu, cd + .25, y + 1.48, .065, .08, FERRO, 8);
    }

    // BALCÃO DO MATELA À DIREITA DA PORTA DE ENTRADA (encostado à parede lateral Sul, deixando a entrada à frente livre!)
    const mu = 70.65, md = d0 + 1.45;
    mov(fC, mu, md, y, .64, 1.02, 1.9, MAD);
    mov(fC, mu, md, y + 1.02, .72, .05, 1.98, BR);
    // travessa com sandes mistas em cima do balcão!
    mov(fC, mu + .04, md - .28, y + 1.07, .4, .025, .62, ACO);
    for (let i = 0; i < 6; i++) {
      const su = mu - .03 + (i % 2) * .14, sd = md - .48 + Math.floor(i / 2) * .20;
      mov(fC, su, sd, y + 1.095, .12, .02, .12, rgb(0xd4a45e)); // pão baixo
      mov(fC, su, sd, y + 1.115, .11, .012, .11, AM);           // queijo
      mov(fC, su, sd, y + 1.127, .11, .01, .11, rgb(0xd98084)); // fiambre
      mov(fC, su, sd, y + 1.137, .12, .02, .12, rgb(0xc9964e)); // pão topo
    }
    edge([fC.x(mu, md - .95), fC.z(mu, md - .95)], [fC.x(mu, md + .95), fC.z(mu, md + .95)], y + 1.1, .35);

    salas.imprensa = {
      poly: I.poly, y,
      npc: { x: fC.x(mu - .82, md), z: fC.z(mu - .82, md), h: Math.atan2(fC.dx, fC.dz) },
      balcao: { x: fC.x(mu + .95, md), z: fC.z(mu + .95, md) }
    };
  }

  // ============================================================================================
  // 6. AUXILIAR PARA SALAS DEBAIXO DAS BANCADAS CURVAS (SEM ALTERAR AS BANCADAS!)
  // ============================================================================================
  function salaSobBancada(R, slStart, slEnd, doorSl, tRoom, signKey, floorCol, o = {}) {
    const Q = (q, t) => [c.x + q[2] * lerp(q[0], q[1], t), c.z + q[3] * lerp(q[0], q[1], t)];
    const iA = Q(R[slStart], tRoom), iB = Q(R[slEnd], tRoom);
    const oA = Q(R[slStart], 1), oB = Q(R[slEnd], 1);
    const d0 = Q(R[doorSl], 1), d1 = Q(R[doorSl + 1], 1);
    const nx = -(R[doorSl][2] + R[doorSl + 1][2]) / 2, nz = -(R[doorSl][3] + R[doorSl + 1][3]) / 2;
    const outDoor = [(d0[0] + d1[0]) / 2 - nx * 1.1, (d0[1] + d1[1]) / 2 - nz * 1.1];
    const yOut = w.H(...outDoor);
    const yF = Math.max(yOut, w.H(...iA), w.H(...iB), w.H((iA[0] + iB[0]) / 2, (iA[1] + iB[1]) / 2)) + .05;
    const yCeil = yF + 2.34;
    const poly = [iA, iB, oB, oA];
    piso(poly, yF);
    const g = BT.at(...outDoor);
    // chão e teto por baixo dos degraus (bem abaixo das bancadas!)
    g.quad([iA[0], yF + .005, iA[1]], [iB[0], yF + .005, iB[1]], [oB[0], yF + .005, oB[1]], [oA[0], yF + .005, oA[1]], floorCol, E14, E14, E14, E14, UP);
    g.quad([oA[0], yCeil, oA[1]], [oB[0], yCeil, oB[1]], [iB[0], yCeil, iB[1]], [iA[0], yCeil, iA[1]], BR2, E14, E14, E14, E14, [0, -1, 0]);
    (w.interiores ||= []).push({ em: (x, z) => w.inPoly(x, z, poly), y: yCeil - .08 });

    // paredes interiores: fundo (iA..iB) e duas laterais (iA..oA, oB..iB) — colisão abaixo do teto para não tocar nos degraus de cima!
    const fBack = new Fac(w, iA, iB); // normal aponta para FORA (direção da porta)
    const fLeft = new Fac(w, oA, iA);
    const fRight = new Fac(w, iB, oB);
    // garante que a normal de fBack aponta para dentro da sala (para o lado de oA/oB)
    const midOut = [(oA[0] + oB[0]) / 2, (oA[1] + oB[1]) / 2];
    const sBack = (midOut[0] - fBack.mx) * fBack.nx + (midOut[1] - fBack.mz) * fBack.nz;
    const fB = sBack >= 0 ? fBack : new Fac(w, iB, iA);
    const fL = sBack >= 0 ? fLeft : new Fac(w, iA, oA);
    const fR = sBack >= 0 ? fRight : new Fac(w, oB, iB);

    for (const fw of [fB, fL, fR]) {
      fw.wall(0, fw.L, yF - .5, yF - .5, yCeil + .06, yCeil + .06, 0, BR, 14);
      edge(fw.p, fw.q, yCeil - .05, .1);
    }
    // luzes LED no teto + letreiro sobre a porta + pavimentação exterior
    for (const frac of fB.L < 5 ? [.5] : [.3, .7]) {
      const lx = fB.x(fB.L * frac, 2.2), lz = fB.z(fB.L * frac, 2.2);
      DT.at(lx, lz).box(lx, yCeil - .06, lz, 1.3, .04, .18, [1, .97, .92, 0], aceso(), fB.rot);
    }
    // garante que a normal de fDoorOut aponta sempre PARA FORA (lado de outDoor) para o letreiro e a porta ficarem virados para fora!
    const fDoor0 = new Fac(w, d0, d1);
    const outDot = (outDoor[0] - fDoor0.mx) * fDoor0.nx + (outDoor[1] - fDoor0.mz) * fDoor0.nz;
    const fDoorOut = outDot >= 0 ? fDoor0 : new Fac(w, d1, d0);
    if (o.portaVerde) {
      // parede frontal branca a fechar o vão em torno de uma porta verde normal (não toda aberta!)
      const dw = 1.44, dh = 2.14, u0 = fDoorOut.L / 2 - dw / 2, u1 = fDoorOut.L / 2 + dw / 2;
      for (const [ua, ub] of [[0, u0], [u1, fDoorOut.L]]) {
        boxF(fDoorOut, ua, ub, -.18, .06, yOut - .5, yF + .36, BC2, 'ftblrk');
        boxF(fDoorOut, ua, ub, -.18, .06, yF + .36, yCeil + .08, BR, 'ftblrk');
        edge([fDoorOut.x(ua, -.06), fDoorOut.z(ua, -.06)], [fDoorOut.x(ub, -.06), fDoorOut.z(ub, -.06)], yCeil - .05, .12);
      }
      // bandeira/parede acima da porta
      boxF(fDoorOut, u0, u1, -.18, .06, yF + dh, yCeil + .08, BR, 'ftblrk');
      // caixilho metálico verde-escuro à volta da porta
      fDoorOut.box(DT, u0 - .02, u0 + .07, yF, yF + dh + .04, -.20, .09, VG2, 'ftblr');
      fDoorOut.box(DT, u1 - .07, u1 + .02, yF, yF + dh + .04, -.20, .09, VG2, 'ftblr');
      fDoorOut.box(DT, u0 - .02, u1 + .02, yF + dh - .04, yF + dh + .05, -.20, .09, VG2, 'ftblr');
      // folha de porta verde maciça almofadada (1,18 m x 2,10 m) entreaberta a 76° para fora — claramente visível como porta verde e com passagem livre (~1,15 m)!
      const hinge = [fDoorOut.x(u0 + .06, .04), fDoorOut.z(u0 + .06, .04)];
      const leafW = 1.18, leafH = dh - .05, ang = 76 * Math.PI / 180;
      const tip = [
        hinge[0] + (fDoorOut.dx * Math.cos(ang) + fDoorOut.nx * Math.sin(ang)) * leafW,
        hinge[1] + (fDoorOut.dz * Math.cos(ang) + fDoorOut.nz * Math.sin(ang)) * leafW
      ];
      const fLeaf = new Fac(w, hinge, tip);
      // folha verde-escura + moldura perimetral + 2 almofadas + puxador metálico nos dois lados
      mov(fLeaf, leafW / 2, 0, yF + .02, leafW, leafH, .055, VG);
      mov(fLeaf, leafW / 2, 0, yF + .02, leafW, .12, .068, VG2);
      mov(fLeaf, leafW / 2, 0, yF + leafH - .10, leafW, .12, .068, VG2);
      mov(fLeaf, leafW / 2, 0, yF + leafH * .44, leafW, .10, .068, VG2);
      for (const ul of [.05, leafW - .05]) mov(fLeaf, ul, 0, yF + .02, .10, leafH, .068, VG2);
      mov(fLeaf, leafW / 2, 0, yF + .18, leafW - .28, leafH * .34, .064, VG3);
      mov(fLeaf, leafW / 2, 0, yF + leafH * .54, leafW - .28, leafH * .38, .064, VG3);
      for (const s of [-1, 1]) {
        mov(fLeaf, leafW - .14, s * .045, yF + .96, .035, .14, .025, ACO);
        mov(fLeaf, leafW - .20, s * .065, yF + 1.01, .14, .026, .026, ACO);
      }
      edge(hinge, tip, yF + leafH, .05);
      if (signKey) sg(fDoorOut, signKey, fDoorOut.L / 2, yCeil + .12, Math.min(2.4, fDoorOut.L - .3), .22);
    } else {
      if (signKey) sg(fDoorOut, signKey, fDoorOut.L / 2, yCeil + .12, Math.min(2.6, fDoorOut.L - .2), .22);
      // aro escuro da porta aberta (Bar Sul)
      for (const u of [.05, fDoorOut.L - .13]) fDoorOut.box(DT, u, u + .08, yF, yCeil - .1, -.18, .16, FERRO, 'ftblr');
    }
    // rampa suave exterior até à soleira nivelada da sala
    {
      const rPoly = [d0, d1, [d1[0] - nx * 1.8, d1[1] - nz * 1.8], [d0[0] - nx * 1.8, d0[1] - nz * 1.8]];
      g.quad([rPoly[0][0], yF + .005, rPoly[0][1]], [rPoly[1][0], yF + .005, rPoly[1][1]], [rPoly[2][0], yOut + .02, rPoly[2][1]], [rPoly[3][0], yOut + .02, rPoly[3][1]], BC, E14, E14, E14, E14, UP);
      w.addTeto(rPoly, ([x, z]) => {
        const d = (x - fDoorOut.p[0]) * fDoorOut.nx + (z - fDoorOut.p[1]) * fDoorOut.nz;
        return lerp(yF + .005, yOut + .02, clamp(d / 1.8, 0, 1));
      }, yOut - 1.0);
    }
    chao([d0, d1, [d1[0] - nx * 3.0, d1[1] - nz * 3.0], [d0[0] - nx * 3.0, d0[1] - nz * 3.0]], 15, rgb(0xc8c3b8), .084);
    addClear((d0[0] + d1[0]) / 2 - nx * (o.portaVerde ? 1.6 : .6), (d0[1] + d1[1]) / 2 - nz * (o.portaVerde ? 1.6 : .6), o.portaVerde ? 3.8 : 3.0);
    return { poly, yF, yCeil, fB, fL, fR, fDoorOut, doorMid: [(d0[0] + d1[0]) / 2, (d0[1] + d1[1]) / 2], outDoor };
  }

  // ============================================================================================
  // 7. BAR SUL COMPACTO DEBAIXO DA BANCADA SUL (banc_s fatia 17 — metade direita) + EXPOSITOR BATATAS + NPC
  // ============================================================================================
  {
    const S = salaSobBancada(bsR, 17, 18, 17, .62, 'h_bar_est', rgb(0xd4cbb8));
    const { fB, yF: y } = S, L = fB.L;
    // balcão compacto do bar (com tampo e frente verde do clube)
    const bu0 = .28, bu1 = L - .96, bd = 2.15;
    mov(fB, (bu0 + bu1) / 2, bd, y, bu1 - bu0, 1.02, .62, VG);
    mov(fB, (bu0 + bu1) / 2, bd, y + 1.02, bu1 - bu0 + .08, .05, .7, BR);
    // garrafas/latas de Ice Tea em cima do balcão
    for (let i = 0; i < 5; i++) {
      const u = lerp(bu0 + .28, bu0 + 1.32, i / 4);
      cyl(fB, u, bd - .12, y + 1.07, .034, .18, i % 3 === 0 ? rgb(0xd98a22) : i % 3 === 1 ? rgb(0xe5c828) : rgb(0xb84a22), 7);
    }
    // caixa registadora
    mov(fB, bu1 - .38, bd - .08, y + 1.07, .34, .18, .28, PRETO);
    edge([fB.x(bu0, bd), fB.z(bu0, bd)], [fB.x(bu1, bd), fB.z(bu1, bd)], y + 1.1, .34);

    // EXPOSITOR DE PACOTES DE BATATAS FRITAS (estante alta com 5 prateleiras cheias de pacotes coloridos!)
    const chipCols = [rgb(0xe8c424), rgb(0xd62828), rgb(0x28924c), rgb(0xe87a24), rgb(0x2468c4)];
    const expositorBatatas = (u0, u1, d) => {
      mov(fB, (u0 + u1) / 2, d, y, u1 - u0, 1.88, .36, FERRO);
      for (let row = 0; row < 5; row++) {
        const yr = y + .28 + row * .31;
        mov(fB, (u0 + u1) / 2, d + .04, yr, u1 - u0 - .06, .03, .34, ACO);
        const nP = Math.max(3, Math.floor((u1 - u0 - .12) / .18));
        for (let k = 0; k < nP; k++) {
          const u = lerp(u0 + .12, u1 - .12, k / Math.max(1, nP - 1));
          const col = chipCols[(row * 3 + k) % chipCols.length];
          mov(fB, u, d + .08, yr + .03, .135, .21, .085, col);
          mov(fB, u, d + .126, yr + .095, .105, .07, .01, BR); // rótulo do pacote
        }
      }
    };
    expositorBatatas(.32, Math.min(2.15, L - 1.35), .24);     // expositor grande atrás do balcão
    expositorBatatas(L - .82, L - .16, 2.35);                 // expositor de pé ao lado do balcão (junto aos clientes!)
    edge([fB.x(L - .82, 2.35), fB.z(L - .82, 2.35)], [fB.x(L - .16, 2.35), fB.z(L - .16, 2.35)], y + 1.85, .22);
    // arca frigorífica de Ice Teas atrás do balcão
    mov(fB, L - .72, .36, y, .86, 1.85, .62, rgb(0xd8dfe2));
    mov(fB, L - .72, .68, y + .2, .70, 1.45, .04, rgb(0x7ca6b8));

    salas.bar = {
      poly: S.poly, y,
      npc: { x: fB.x((bu0 + bu1) / 2, 1.25), z: fB.z((bu0 + bu1) / 2, 1.25), h: Math.atan2(fB.nx, fB.nz) },
      balcao: { x: fB.x((bu0 + bu1) / 2, bd + .95), z: fB.z((bu0 + bu1) / 2, bd + .95) }
    };
  }

  // ============================================================================================
  // 8. ROUPARIA DEBAIXO DA BANCADA NORTE (banc_n fatias 6..7) + PORTA VERDE + PRATELEIRAS DE CAMISOLAS + CANÁRIO
  // ============================================================================================
  {
    const R = salaSobBancada(bnR, 6, 8, 7, .60, 'h_rouparia', rgb(0xd6d7d4), { portaVerde: true });
    const { fB, fL, doorMid, yF: y } = R, L = fB.L;
    // balcão da rouparia com folga nas extremidades
    const bu0 = .88, bu1 = L - .88, bd = 2.05;
    mov(fB, (bu0 + bu1) / 2, bd, y, bu1 - bu0, 1.0, .6, VG);
    mov(fB, (bu0 + bu1) / 2, bd, y + 1.0, bu1 - bu0 + .08, .05, .68, MAD);
    edge([fB.x(bu0, bd), fB.z(bu0, bd)], [fB.x(bu1, bd), fB.z(bu1, bd)], y + 1.1, .34);

    // 1) PRATELEIRAS ALTAS DE MADEIRA (5 níveis até 2,18 m — 3 níveis bem visíveis acima do balcão!)
    // ao longo de toda a parede de fundo atrás do Canário e do balcão:
    // Secção 0: camisolas bordô | Secção 1: listradas horizontais verdes e brancas | Secção 2: verdes completamente
    const uS0 = .30, uS1 = L - .30, shL = uS1 - uS0, shH = 2.18, dSh = .24;
    mov(fB, (uS0 + uS1) / 2, .05, y, shL, shH, .05, BR2); // painel traseiro claro para destacar as camisolas
    const tiers = [.14, .56, .98, 1.40, 1.82];
    for (const yP of [...tiers, shH]) mov(fB, (uS0 + uS1) / 2, dSh, y + yP, shL + .04, .042, .44, MAD);
    for (let k = 0; k <= 3; k++) {
      const up = lerp(uS0, uS1, k / 3);
      mov(fB, up, dSh, y, .055, shH + .04, .44, MADE);
    }
    const tipos = ['bordo', 'listras', 'verde'];
    for (let sec = 0; sec < 3; sec++) {
      const tipo = tipos[sec], b0 = lerp(uS0, uS1, sec / 3) + .16, b1 = lerp(uS0, uS1, (sec + 1) / 3) - .16;
      for (const yP of tiers) {
        for (let k = 0; k < 3; k++) {
          const u = lerp(b0 + .18, b1 - .18, k / 2);
          // pilha de 4 camisolas dobradas bem definidas em cada prateleira
          for (let st = 0; st < 4; st++) {
            const ys = y + yP + .045 + st * .068;
            if (tipo === 'listras') {
              mov(fB, u, dSh + .03, ys, .36, .031, .30, VG);
              mov(fB, u, dSh + .03, ys + .031, .36, .031, .30, BR);
            } else {
              mov(fB, u, dSh + .03, ys, .36, .058, .30, tipo === 'bordo' ? BORDO : VG);
            }
          }
        }
      }
    }

    // 2) Varão lateral na parede interior fechada (fL) com camisolas penduradas em cabides (1 de cada padrão!)
    const cabideNaParede = (fW, u, d, yh, tipo) => {
      mov(fW, u, d, yh + .58, .36, .02, .02, ACO);
      if (tipo === 'listras') {
        for (let b = 0; b < 5; b++) {
          const col = b % 2 === 0 ? VG : BR;
          mov(fW, u, d, yh + b * .108, .38, .106, .09, col);
          if (b >= 3) for (const s of [-.24, .24]) mov(fW, u + s, d, yh + b * .108, .12, .106, .085, col);
        }
      } else {
        const col = tipo === 'bordo' ? BORDO : VG;
        mov(fW, u, d, yh, .38, .54, .09, col);
        for (const s of [-.24, .24]) mov(fW, u + s, d, yh + .33, .12, .21, .085, col);
        mov(fW, u, d, yh + .53, .14, .028, .095, BR);
      }
    };
    const uR0 = .68, uR1 = Math.min(2.90, fL.L - .55), dRail = .32, yRail = y + 2.02;
    if (uR1 - uR0 > 1.4) {
      beam(DT, P3(fL, uR0, dRail, yRail), P3(fL, uR1, dRail, yRail), .018, ACO);
      for (const u of [uR0, uR1]) beam(DT, P3(fL, u, 0, yRail), P3(fL, u, dRail, yRail), .015, ACO);
      for (let i = 0; i < 3; i++) {
        cabideNaParede(fL, lerp(uR0 + .34, uR1 - .34, i / 2), dRail, yRail - .62, tipos[i]);
      }
    }

    // Canário posicionado alinhado com a porta verde, logo atrás do balcão e em frente às prateleiras altas!
    const uDoorOnB = (doorMid[0] - fB.p[0]) * fB.dx + (doorMid[1] - fB.p[1]) * fB.dz;
    const uCan = clamp(uDoorOnB, bu0 + .9, bu1 - .9);
    salas.rouparia = {
      poly: R.poly, y,
      npc: { x: fB.x(uCan, 1.2), z: fB.z(uCan, 1.2), h: Math.atan2(fB.nx, fB.nz) },
      balcao: { x: fB.x(uCan, bd + .95), z: fB.z(uCan, bd + .95) }
    };
  }

  // ============================================================================================
  // 9. PORTÃO NORTE ESTILO FOTO REAL (chapa canelada vertical verde-escura, arame farpado, placa branca do emblema, muro branco c/ rodapé e pilares cinzentos)
  // ============================================================================================
  {
    const pA = [616.2, -218.8], pB = [668.2, -190.6];
    // Fac(pB, pA): normal aponta NNE diretamente para a Rua Dom Dinis!
    const fN = new Fac(w, pB, pA);
    const gU1 = fN.L - 1.5, gU0 = gU1 - 7.4;
    const gLeafEnd = gU0 + 2.85; // folha esquerda (2,55 m) fechada junto ao muro; vão direito (~4,25 m) bem aberto!
    const yG = Math.min(w.H(fN.x(gU0, 0), fN.z(gU0, 0)), w.H(fN.x(gU1, 0), fN.z(gU1, 0)));

    // muro branco perimetral a Este do portão com rodapé cinzento (0,54 m) ao longo da Rua Dom Dinis
    const segMuro = (u0, u1) => {
      if (u1 - u0 < .4) return;
      const a = [fN.x(u0, 0), fN.z(u0, 0)], b = [fN.x(u1, 0), fN.z(u1, 0)];
      w.wallRun(...a, ...b, 2.85, .28, BR, 0, { H: .54, band: BC2, bk: 1, cap: rgb(0xdfded8) });
    };
    segMuro(0, gU0 - .30);
    // muro branco a fechar totalmente o vão entre o pilar Oeste do Portão Norte e a casa ao seu lado (bld[2891])!
    w.wallRun(fN.x(gU1 + .26, 0), fN.z(gU1 + .26, 0), 611.6, -219.9, 2.85, .28, BR, 0, { H: .54, band: BC2, bk: 1, cap: rgb(0xdfded8) });
    // suportes e arame farpado discretos no topo do muro branco junto ao portão (como na foto!)
    for (let u = gU0 - 8.5; u <= gU0 - .5; u += 2.6) {
      const yw = w.H(fN.x(u, 0), fN.z(u, 0)) + 2.85;
      beam(DT, P3(fN, u, 0, yw), P3(fN, u, .26, yw + .42), .015, FERRO);
    }
    for (const f of [.35, .68, 1.0]) {
      const y0 = w.H(fN.x(gU0 - 8.5, 0), fN.z(gU0 - 8.5, 0)) + 2.85 + .42 * f;
      const y1 = w.H(fN.x(gU0 - .3, 0), fN.z(gU0 - .3, 0)) + 2.85 + .42 * f;
      line(fN.x(gU0 - 4, 0), fN.z(gU0 - 4, 0), P3(fN, gU0 - 8.5, .26 * f, y0), P3(fN, gU0 - .3, .26 * f, y1));
    }

    // pilares grossos de betão cinzento rugoso (sem chapéu verde, igual à foto!)
    for (const u of [gU0, gU1]) {
      const x = fN.x(u, 0), z = fN.z(u, 0), y = w.H(x, z);
      BT.at(x, z).box(x, y - .5, z, .56, 3.72, .56, BC, E14, fN.rot);
      w.addEdge(x - .24, z, x + .24, z, y + 3.22, .30);
    }

    // função para desenhar folha de portão em chapa canelada vertical verde-escura + 3 suportes inclinados de arame farpado + placa branca do emblema!
    const VG_P = rgb(0x183021), VG_P2 = rgb(0x0f2016), VG_P3 = rgb(0x22412e);
    const folhaCorrugada = (a, b, y0, h, comPlaca) => {
      const fg = new Fac(w, a, b), L = fg.L;
      // chapa maciça a toda a altura + aro fino verde muito escuro
      mov(fg, L / 2, 0, y0, L, h, .048, VG_P);
      mov(fg, L / 2, 0, y0, L, .055, .072, VG_P2);
      mov(fg, L / 2, 0, y0 + h - .055, L, .055, .072, VG_P2);
      mov(fg, .028, 0, y0, .056, h, .072, VG_P2);
      mov(fg, L - .028, 0, y0, .056, h, .072, VG_P2);
      // caneluras (nervuras) verticais a toda a altura da chapa (cada ~11 cm)
      const nRib = Math.max(14, Math.round(L / .11));
      for (let i = 1; i < nRib; i++) {
        const u = lerp(.05, L - .05, i / nRib);
        mov(fg, u, 0, y0 + .05, .042, h - .10, .082, i % 2 ? VG_P3 : VG_P2);
      }
      // 3 suportes inclinados no topo + 3 fios de arame farpado esticados entre si
      const armUs = [L * .08, L * .50, L * .92], armD = .30, armH = .48;
      for (const u of armUs) beam(DT, P3(fg, u, 0, y0 + h), P3(fg, u, armD, y0 + h + armH), .016, VG_P2);
      for (const frac of [.34, .67, 1.0]) {
        line(fg.mx, fg.mz, P3(fg, armUs[0], armD * frac, y0 + h + armH * frac), P3(fg, armUs[2], armD * frac, y0 + h + armH * frac));
      }
      if (comPlaca) {
        // placa branca vertical centrada com o emblema circular (listras vermelhas/brancas + galgo) na face virada para a Rua Dom Dinis!
        const pw = .56, ph = .66, py = y0 + h * .47;
        mov(fg, L * .5, .044, py - .01, pw + .02, ph + .02, .016, BR);
        fg.sign('h_escudo_scc', L * .5 - pw / 2, L * .5 + pw / 2, py, py + ph, .058);
      }
      edge(a, b, y0 + h + .3, .06);
    };

    const hGate = 3.10;
    // Folha esquerda (u = gU0 + .30 .. gLeafEnd): FECHADA junto ao pilar cinzento e muro branco COM A PLACA BRANCA DO EMBLEMA!
    folhaCorrugada([fN.x(gU0 + .30, 0), fN.z(gU0 + .30, 0)], [fN.x(gLeafEnd, 0), fN.z(gLeafEnd, 0)], yG + .04, hGate, true);
    // Folha direita (2,55 m): ABERTA 104° para dentro junto ao pilar direito, deixando ~4,25 m totalmente livres para entrar!
    {
      const hinge = [fN.x(gU1 - .30, 0), fN.z(gU1 - .30, 0)], lf = 2.55;
      const angO = 104 * Math.PI / 180;
      const tip = [
        hinge[0] + (-fN.dx * Math.cos(angO) - fN.nx * Math.sin(angO)) * lf,
        hinge[1] + (-fN.dz * Math.cos(angO) - fN.nz * Math.sin(angO)) * lf
      ];
      folhaCorrugada(tip, hinge, yG + .04, hGate, false);
    }

    // pequeno murete/lancil cinzento baixo a ladear a relva à direita da folha (igual à foto, paralelo ao caminho de entrada!)
    {
      const cA = [fN.x(gLeafEnd, -.18), fN.z(gLeafEnd, -.18)];
      const cB = [cA[0] - 1.5, cA[1] + 8.4]; // paralelo ao acesso para o Túnel Norte, ~2,2 m a Este do eixo livre!
      w.wallRun(...cA, ...cB, .36, .22, BC2, 1, { cap: BC });
    }

    // pequeno patamar de entrada na boca do Portão Norte (o resto do passadiço até ao Túnel Norte é agora um footway real em T.roads!)
    const gEntry = [fN.x(lerp(gLeafEnd, gU1 - .30, .5), 0), fN.z(lerp(gLeafEnd, gU1 - .30, .5), 0)];
    addClear(gEntry[0], gEntry[1], 5.6);
  }

  // ============================================================================================
  // 9b. MUROS BRANCOS PERIMETRAIS A OESTE E NOROESTE (amarelo — veda traseiras das casas + liga casa 2883 à entrada!)
  // ============================================================================================
  {
    const muroTraseiras = [
      [533.0, -96.8], [539.5, -103.5], [543.5, -114.2], [545.8, -124.2],
      [549.4, -137.2], [549.2, -147.2], [552.6, -160.4], [555.2, -170.5],
      [565.4, -190.0], [564.8, -197.8], [571.8, -213.0], [572.4, -218.0],
      [571.0, -226.5], [576.5, -226.0], [580.4, -221.2], [585.6, -217.2],
      [594.6, -214.2], [599.2, -214.0]
    ];
    for (let i = 0; i + 1 < muroTraseiras.length; i++) {
      w.wallRun(...muroTraseiras[i], ...muroTraseiras[i + 1], 2.65, .28, BR, 0, { H: .45, band: BC2, bk: 1, cap: rgb(0xe4e3dd) });
    }
    // muro branco (tracejado a amarelo) desde o canto SO da casa 2883 até ao canto esquerdo do muro da entrada principal (alameda.js)!
    const muroEntradaOeste = [
      [523.6, -86.0], [518.0, -67.8], [514.0, -59.5], [510.9, -55.0]
    ];
    for (let i = 0; i + 1 < muroEntradaOeste.length; i++) {
      w.wallRun(...muroEntradaOeste[i], ...muroEntradaOeste[i + 1], 2.05, .28, BR, 0, { cap: rgb(0xe8e8e2) });
    }
  }

  // ============================================================================================
  // 9c. GRADEAMENTO 3D EM PAINEL ELETROSSOLDADO (azul — estilo foto: malha 55 mm, vincos 3D em V e pontas defensivas!)
  // ============================================================================================
  {
    const COR_GR = rgb(0xd4d6d2), COR_POSTE = rgb(0xb8bcb8);
    const grade3dRun = (pts, h = 2.05) => {
      for (let s = 0; s + 1 < pts.length; s++) {
        const a = pts[s], b = pts[s + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < .2) continue;
        const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = -dz, nz = dx;
        // painéis de malha 3D eletrossoldada ('grade3d')
        w.railRun(a[0], a[1], b[0], b[1], .03, h, 'grade3d', 2.2, COR_GR, DT);
        // postes metálicos quadrados a cada ~2,5 m + vincos horizontais 3D em V ligeiramente salientes
        const n = Math.max(1, Math.round(L / 2.5));
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), y = w.H(x, z);
          if (i > 0 || s === 0) {
            const rot = -Math.atan2(dz, dx);
            DT.at(x, z).box(x, y - .12, z, .056, h + .14, .056, COR_POSTE, pb, rot);
            DT.at(x, z).box(x, y + h + .01, z, .064, .025, .064, FERRO, pb, rot);
          }
          if (i > 0) {
            const tp = (i - 1) / n, xp = lerp(a[0], b[0], tp), zp = lerp(a[1], b[1], tp), yp = w.H(xp, zp);
            // 2 vincos 3D horizontais salientes (+4,2 cm) reproduzindo a dobra em V do painel da foto!
            for (const fV of [.29, .81]) {
              beam(DT, [xp + nx * .042, yp + .03 + h * fV, zp + nz * .042], [x + nx * .042, y + .03 + h * fV, z + nz * .042], .014, COR_GR);
            }
          }
        }
        edge(a, b, Math.max(w.H(...a), w.H(...b)) + h + .25, .06);
      }
    };
    const gradeAzul = [
      [535.3, -41.7], [544.5, -43.8], [555.3, -44.0],
      [644.4, 3.6], [651.0, 9.4], [661.5, 14.2],
      [672.5, 16.8], [677.2, 15.8], [679.8, 11.8], [683.8, -1.8], [691.0, -20.5],
      [697.0, -31.0], [700.5, -42.5], [704.0, -52.0], [710.8, -67.2], [717.8, -73.0],
      [719.2, -80.5]
    ];
    grade3dRun(gradeAzul, 2.05);
  }

  // ============================================================================================
  // 10. ARBUSTOS RETANGULARES CONTÍNUOS A MEIA ALTURA À VOLTA DO ESTÁDIO (SEM NUNCA INTERROMPER PASSADIÇOS!)
  // ============================================================================================
  {
    const paths = [
      // 0: nova entrada aberta do pórtico -> leões -> túnel oeste (polilinha contínua!)
      [[528.1, -53.6], [532.0, -57.6], [537.5, -61.5], [543.1, -65.7], [547.5, -72.0], [559.4, -85.8], [561.5, -88.3], [567.8, -93.4], [581.4, -100.0]],
      // 1: túnel oeste -> trás da bancada Oeste (sul) -> todo o lado Sul até SE
      [[581.4, -100.0], [587.6, -80.8], [592.5, -66.6], [605.1, -50.7], [618.7, -38.6], [633.0, -36.2], [637.3, -36.9], [640.6, -37.6], [663.7, -40.2], [670.0, -43.2], [680.2, -46.7], [687.4, -49.7], [693.7, -53.0]],
      // 2: trás da bancada Oeste (sul, lado interior até ao canto SO)
      [[581.4, -100.0], [587.6, -80.8], [592.5, -66.6], [605.1, -50.7], [618.7, -38.6], [633.0, -36.2]],
      // 3: trás da bancada Oeste (norte)
      [[581.4, -100.0], [570.9, -130.1], [571.2, -135.8], [571.2, -144.5], [570.1, -151.8]],
      // 4: este do estádio
      [[725.1, -90.9], [714.7, -121.1], [698.9, -169.5]],
      // 5: acesso norte desde o Portão Norte (Rua Dom Dinis) até ao Túnel Norte
      [[619.8, -216.9], [618.2, -208.0], [615.6, -195.5]]
    ];
    // recolhe TODOS os segmentos reais de passadiços e vias de w.roads na área do estádio para que NENHUM arbusto interrompa NENHUM passadiço!
    const roadSegs = [];
    for (const r of w.roads) {
      const pts = r.pts;
      if (!pts || pts.length < 2) continue;
      if (!pts.some(p => p.x >= 515 && p.x <= 740 && p.z >= -230 && p.z <= 25)) continue;
      const clr = Math.max(1.55, r.w / 2 + .62);
      for (let i = 0; i + 1 < pts.length; i++) {
        roadSegs.push([pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, clr]);
      }
    }
    // testa contra o mundo e TODOS os passadiços ANTES de plantar as sebes para que segmentos adjacentes nunca se bloqueiem entre si nem cortem cruzamentos!
    const podePonto = (x, z) => {
      if (keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) return false;
      for (const [ax, az, bx2, bz2, clr] of roadSegs) if (distSeg(x, z, ax, az, bx2, bz2) < clr) return false;
      if (w.push(x, z, .44, w.H(x, z) + .25).n) return false;
      return true;
    };
    // desloca uma polilinha com cantos em meia-esquadria (miter) para ligar perfeitamente nas curvas!
    const offsetPoly = (P, sd, off) => {
      const segN = [];
      for (let i = 0; i + 1 < P.length; i++) {
        const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dz) || 1;
        segN.push([-dz / l * sd, dx / l * sd]);
      }
      const out = [];
      for (let i = 0; i < P.length; i++) {
        if (i === 0) out.push([P[0][0] + segN[0][0] * off, P[0][1] + segN[0][1] * off]);
        else if (i === P.length - 1) out.push([P[i][0] + segN[i - 1][0] * off, P[i][1] + segN[i - 1][1] * off]);
        else {
          const n0 = segN[i - 1], n1 = segN[i];
          const mx = n0[0] + n1[0], mz = n0[1] + n1[1], ml = Math.hypot(mx, mz);
          if (ml < .1) out.push([P[i][0] + n0[0] * off, P[i][1] + n0[1] * off]);
          else {
            const bx = mx / ml, bz = mz / ml;
            const dot = clamp(bx * n0[0] + bz * n0[1], .55, 1);
            const distM = off / dot;
            out.push([P[i][0] + bx * distM, P[i][1] + bz * distM]);
          }
        }
      }
      return out;
    };
    // recolhe todos os troços contínuos primeiro e só depois planta as sebes ligadas (com sobreposição de 34 cm em cada junta!)
    const planned = [];
    const planeiaSebe = (P, sides, off = 1.85) => {
      for (const sd of sides) {
        const O = offsetPoly(P, sd, off);
        // amostra densa ao longo da polilinha deslocada (a cada 0,85 m) preservando todos os vértices de canto!
        const pts = [];
        for (let i = 0; i + 1 < O.length; i++) {
          const a = O[i], b = O[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const n = Math.max(1, Math.ceil(L / .85));
          for (let k = (i === 0 ? 0 : 1); k <= n; k++) pts.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), k === 0 || k === n]);
        }
        // agrupa pontos válidos consecutivos em corridas contínuas (sem folgas!)
        let run = [];
        const flush = () => {
          if (run.length >= 2) {
            // junta sub-segmentos colineares até ~2,8 m para acompanhar o terreno suavemente sem desperdício
            const simp = [run[0]];
            for (let i = 1; i < run.length - 1; i++) {
              const last = simp[simp.length - 1], cur = run[i];
              if (cur[2] || Math.hypot(cur[0] - last[0], cur[1] - last[1]) >= 2.6) simp.push(cur);
            }
            simp.push(run[run.length - 1]);
            for (let i = 0; i + 1 < simp.length; i++) {
              const a = simp[i], b = simp[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
              if (L < .35) continue;
              const rot = -Math.atan2(b[1] - a[1], b[0] - a[0]);
              planned.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L + .34, .62, .88, rot]);
            }
          }
          run = [];
        };
        for (const q of pts) {
          if (podePonto(q[0], q[1])) run.push(q);
          else flush();
        }
        flush();
      }
    };
    planeiaSebe(paths[0], [-1, 1], 1.92); // nova entrada aberta -> leões -> túnel oeste (ambos os lados contínuos)
    planeiaSebe(paths[1], [1], 1.92);     // bordo exterior Oeste-Sul -> Sul -> SE (com abertura limpa em cada cruzamento!)
    planeiaSebe(paths[2], [-1], 1.92);    // lado interior atrás da bancada Oeste (sul)
    planeiaSebe(paths[3], [-1, 1], 1.92); // atrás da bancada Oeste (norte)
    planeiaSebe(paths[4], [1], 2.02);     // este do estádio (bordo exterior contínuo)
    planeiaSebe([[720.0, -105.5], [714.7, -121.1], [698.9, -169.5]], [-1], 2.02); // este (bordo interior deixando livre a entrada do túnel Este!)
    planeiaSebe(paths[5], [-1, 1], 2.50); // acesso norte desde o Portão Norte (sem continuar da bancada Oeste para a bancada Norte!)
    for (const [x, z, L, D, h, rot] of planned) sebe(x, z, L, D, h, rot);
  }
}

// ============================================================================================
// CONTROLADOR DOS 4 NPCs E INTERAÇÕES DO ESTÁDIO (Olegário, Matela, Canário e Bar Sul)
// ============================================================================================
const CARTA_BAR = [
  { n: 'Batatas fritas', p: 2, d: 'Pacote estaladiço', f: 28, s: 0 },
  { n: 'Batatas fritas (XL)', p: 3, d: 'Pacote grande para o jogo', f: 46, s: 0 },
  { n: 'Ice Tea de Pêssego', p: 2, d: 'Bem fresquinho', f: 0, s: 46 },
  { n: 'Ice Tea de Limão', p: 2, d: 'Com sabor a limão', f: 0, s: 46 },
  { n: 'Ice Tea de Manga', p: 2, d: 'Doce e fresco', f: 0, s: 46 }
];

const OLEGARIO_FALAS = [
  'Hoje é dia de peito e bíceps! Pernas? Isso fica para a semana.',
  'Olha este cabedal! Treina superior que o resto vem por acréscimo.',
  'Mais vinte quilos na barra que isto ainda está leve!',
  'Aqui no ginásio do estádio não se falha um treino de ombros!'
];

export class EstadioNpcs {
  constructor(G) {
    this.G = G;
    const S = G.w.estadioSalas;
    if (!S) return;
    this.S = S;
    const cria = (id, pos, look, nome) => {
      const p = G.npc[id] = new Person(pos.x, pos.z, LOOK(look), { scale: 1 });
      p.h = pos.h; p.y = pos.y ?? G.w.H(pos.x, pos.z); p.fixed = true; p.casa = 1;
      p._nome = nome;
      return p;
    };
    if (S.bar) {
      this.bar = cria('est_bar', { ...S.bar.npc, y: S.bar.y }, {
        tipo: 'mulher', skin: 0xd9a27c, hair: 0x3a2418, top: 0x1b5e36, leg: 0x26292d, shoe: 0x1a1a1c, slv: false
      }, 'Bar do Estádio');
    }
    if (S.ginasio) {
      // Olegário: tronco bem largo e pernas finas!
      this.olegario = cria('est_olegario', { ...S.ginasio.npc, y: S.ginasio.y }, {
        tipo: 'homem', skin: 0xd29c74, hair: 0x1f1916, top: 0x1f2622, leg: 0x3c4248, shoe: 0xdadcd8,
        slv: false, shorts: true, troncoW: 1.62, pernaW: .54
      }, 'Olegário');
      this.olegario.scale = 1.04;
    }
    if (S.imprensa) {
      this.matela = cria('est_matela', { ...S.imprensa.npc, y: S.imprensa.y }, {
        tipo: 'homem', skin: 0xd9a47e, hair: 0x5d5750, top: 0xf4f5f2, vest: 0x1b5e36, leg: 0x2a2f36, shoe: 0x1d1a18, slv: true
      }, 'Matela');
    }
    if (S.rouparia) {
      this.canario = cria('est_canario', { ...S.rouparia.npc, y: S.rouparia.y }, {
        tipo: 'velhote', skin: 0xc89470, hair: 0x8c8a86, top: 0x1b5e36, leg: 0x2d3238, shoe: 0x1d1a18, slv: true
      }, 'Canário');
    }
    this.naRouparia = false;
    this.meuCarta = null;
  }

  passo(dt) {
    if (!this.S) return;
    const G = this.G, P = G.P, w = G.w;
    // fecha a carta do bar se o jogador se afastar
    if (this.meuCarta && (!G.carta || (this.bar && dist(P, this.bar) > 4.2))) {
      if (G.carta === this.meuCarta) G.sala.fechaCarta();
      this.meuCarta = null;
    }
    // mostra o nome dos NPCs por cima quando o jogador está perto/dentro da respetiva sala
    for (const n of [this.olegario, this.matela, this.canario]) {
      if (n) n.tag = dist(P, n) < 8.5 && Math.abs(P.y - n.y) < 2.2 ? n._nome : '';
    }
    // Canário: fala "Vai para o bilhar grande" SEMPRE que entra um jogador na rouparia!
    if (this.S.rouparia && this.canario) {
      const dentro = !G.dentro && Math.abs(P.y - this.S.rouparia.y) < 1.8 && w.inPoly(P.x, P.z, this.S.rouparia.poly);
      if (dentro && !this.naRouparia) {
        G.bubble('Vai para o bilhar grande', this.canario);
      }
      this.naRouparia = dentro;
    }
  }

  interage(E) {
    if (!this.S) return '';
    const G = this.G, P = G.P;
    if (G.dentro || P.nada || P.pose === 'down') return '';

    // 1) Bar Sul — vender batatas fritas e ice teas
    if (this.bar && this.S.bar && Math.abs(P.y - this.S.bar.y) < 1.6 && (dist(P, this.S.bar.balcao) < 2.2 || dist(P, this.bar) < 2.5)) {
      if (E) this.abreBar();
      return 'E: comprar batatas fritas ou Ice Tea';
    }
    // 2) Matela (Sala de Imprensa) — oferecer sandes mistas grátis!
    if (this.matela && this.S.imprensa && Math.abs(P.y - this.S.imprensa.y) < 1.6 && (dist(P, this.S.imprensa.balcao) < 2.2 || dist(P, this.matela) < 2.5)) {
      if (E) {
        P.h = Math.atan2(this.matela.x - P.x, this.matela.z - P.z);
        if (P.comeT > 0) return 'E: aceitar sandes mista do Matela (grátis)';
        G.fome = Math.min(100, G.fome + 38);
        P.hp = Math.min(100, P.hp + 15);
        P.comeT = 1.15; P.comeV = 1;
        G.snd.sfx('ok');
        G.bubble(pick(['Toma lá uma sandes mista, é oferta da casa!', 'Serve-te, está acabadinha de fazer!', 'Uma sandes mista para ganhar forças!']), this.matela);
        G.hud.toast('Comeste uma sandes mista oferecida pelo Matela.', 'good');
        G.save();
      }
      return 'E: aceitar sandes mista do Matela (grátis)';
    }
    // 3) Olegário (Ginásio)
    if (this.olegario && this.S.ginasio && Math.abs(P.y - this.S.ginasio.y) < 1.6 && dist(P, this.olegario) < 2.6) {
      if (E) {
        P.h = Math.atan2(this.olegario.x - P.x, this.olegario.z - P.z);
        G.bubble(pick(OLEGARIO_FALAS), this.olegario);
      }
      return 'E: falar com Olegário';
    }
    // 4) Canário (Rouparia)
    if (this.canario && this.S.rouparia && Math.abs(P.y - this.S.rouparia.y) < 1.6 && (dist(P, this.S.rouparia.balcao) < 2.2 || dist(P, this.canario) < 2.5)) {
      if (E) {
        P.h = Math.atan2(this.canario.x - P.x, this.canario.z - P.z);
        G.bubble('Vai para o bilhar grande', this.canario);
      }
      return 'E: falar com Canário';
    }
    return '';
  }

  abreBar() {
    const G = this.G, P = G.P;
    P.h = Math.atan2(this.bar.x - P.x, this.bar.z - P.z);
    G.sala.abreCarta('Bar do Estádio', 'Batatas fritas e Ice Teas', CARTA_BAR, item => {
      if (P.comeT > 0) return;
      if (G.fome > 95 && G.sede > 95 && P.hp > 95) { G.hud.toast('Já estás cheio. Volta mais logo.'); return; }
      if (!G.paga(item.p)) return;
      G.fome = Math.min(100, G.fome + item.f);
      G.sede = Math.min(100, G.sede + item.s);
      P.hp = Math.min(100, P.hp + 12 + item.f * .3);
      P.comeT = 1.15; P.comeV = 1;
      G.bubble(pick(['Aqui tens, bom jogo!', 'Fresquinho, aproveita!', 'Força Campomaiorense!']), this.bar);
      G.save();
    });
    this.meuCarta = G.carta;
  }
}
