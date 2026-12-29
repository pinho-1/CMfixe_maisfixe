// Frente da Boutique Pérola na parede F[3] do edifício 1650 (módulo separado de Sala para evitar ciclos com houses.js).
import { rgb } from './util.js';
import { vidro } from './cafes.js';

export const CASA_BOUTIQUE = 1650;
export const LOJA_BOUTIQUE = 3;
export const BOUTIQUE_VAOS = {
  X0: .08, X1: 4.92, ZF: -6.8, TETO: 2.98,
  JAN1: [.22, 1.72], JAN2: [1.90, 3.40], PORTA: [3.60, 4.82], ALT: 2.38, JBASE: .36,
};
export const nivelBoutique = F => Math.max(F.gy(.3), F.gy(2.5), F.gy(4.4)) + .04;

const PEDRA = rgb(0xd0c5b0), ALU = rgb(0xb8bec2);

export function frenteBoutique(w, F, s, top) {
  const { DT } = w, { JAN1, JAN2, PORTA, ALT, JBASE } = BOUTIQUE_VAOS;
  const N = nivelBoutique(F), y1 = Math.min(N + ALT, top - .66), yJ = N + JBASE, g = u => F.gy(u);
  const a = .05, b = 4.95;

  // moldura exterior em pedra bege (igual à frente original da Boutique Pérola)
  for (const [p, q] of [[a, JAN1[0]], [JAN1[1], JAN2[0]], [JAN2[1], PORTA[0]], [PORTA[1], b]]) {
    F.box(DT, p, q, Math.min(g(p), g(q)) - .25, y1 + .14, 0, .05, PEDRA, 'ftblr');
  }
  F.box(DT, a, b, y1, y1 + .14, 0, .05, PEDRA, 'ftblr');

  for (const [p, q] of [JAN1, JAN2]) {
    F.box(DT, p, q, Math.min(g(p), g(q)) - .25, yJ, -.16, .05, PEDRA, 'ftblr');
    const e = .05, m = (p + q) / 2;
    F.box(DT, p, p + e, yJ, y1, -.14, -.07, ALU, 'ftblr');
    F.box(DT, q - e, q, yJ, y1, -.14, -.07, ALU, 'ftblr');
    F.box(DT, m - .022, m + .022, yJ, y1, -.13, -.08, ALU, 'ftblr');
    F.box(DT, p, q, yJ, yJ + e, -.14, -.07, ALU, 'ftblr');
    F.box(DT, p, q, y1 - e, y1, -.14, -.07, ALU, 'ftblr');
    F.box(DT, p - .002, p, yJ, y1, -.18, 0, PEDRA.map(v => v * .85), 'r');
    F.box(DT, q, q + .002, yJ, y1, -.18, 0, PEDRA.map(v => v * .85), 'l');
    F.box(DT, p, q, y1, y1 + .002, -.18, 0, PEDRA.map(v => v * .8), 'b');
    vidro(F, p + e, q - e, yJ + e, y1 - e, -.105);
  }

  // aro da porta e soleira de pedra
  F.box(DT, PORTA[0], PORTA[1], Math.min(g(PORTA[0]), g(PORTA[1])) - .25, N - .002, -.18, .08, PEDRA, 'ftlr');
  F.box(DT, PORTA[0], PORTA[0] + .045, N, y1, -.16, -.05, ALU, 'ftblr');
  F.box(DT, PORTA[1] - .045, PORTA[1], N, y1, -.16, -.05, ALU, 'ftblr');
  F.box(DT, PORTA[0], PORTA[1], y1 - .045, y1, -.16, -.05, ALU, 'ftblr');
  F.box(DT, PORTA[0], PORTA[1], N + 2.08, N + 2.13, -.14, -.07, ALU, 'ftblr');
  vidro(F, PORTA[0] + .045, PORTA[1] - .045, N + 2.13, y1 - .045, -.105);

  // letreiro verde "Boutique Pérola" por cima das montras
  const sy0 = y1 + .17, sy1 = Math.min(top - .03, sy0 + .54), su0 = .18, su1 = 4.82;
  F.box(DT, su0 - .03, su1 + .03, sy0 - .03, sy1 + .03, 0, .09, rgb(0x28322e), 'tblr');
  F.sign('t' + s[0], su0, su1, sy0, sy1, .095, [1, 1, 1, .35]);

  (w.luzCafe ||= []).push([F.x(2.5, 1.2), F.gy(2.5, 1.2), F.z(2.5, 1.2), 4.6]);
  w.shopAt.push({
    i: s[0], text: s[1], type: s[2], f: F, u: 2.5, a, b,
    x: F.x((PORTA[0] + PORTA[1]) / 2, 1.1), z: F.z((PORTA[0] + PORTA[1]) / 2, 1.1),
    h: Math.atan2(-F.nx, -F.nz), y: N, N, boutique: 1
  });
  return [a, b, [
    { a: JAN1[0], b: JAN1[1], y0: yJ, y1 },
    { a: JAN2[0], b: JAN2[1], y0: yJ, y1 },
    { a: PORTA[0], b: PORTA[1], y0: N - .05, y1 },
  ]];
}
