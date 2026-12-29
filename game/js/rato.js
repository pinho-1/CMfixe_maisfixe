// Com o rato preso, o browser no Windows manda às vezes um movimento enorme que ninguém fez (mais com ratos de 1000 Hz), e a câmara virava-se sozinha.
// Um gesto a sério cresce ao longo de vários eventos; o salto falso vem sozinho. Um salto só passa se o evento seguinte for para o mesmo lado.
const FOLGA = 80, VEZES = 2, PARADO = 200; // píxeis, vezes o movimento recente, milissegundos
export class Rato {
  constructor() { this.saltos = 0; this.ritmo = 0; this.t = 0; this.duvida = null; }
  bom(dx, dy, t) {
    if (t - this.t > PARADO) { this.ritmo = 0; this.duvida = null; } this.t = t;
    const d = Math.hypot(dx, dy), q = this.duvida; this.duvida = null;
    if (d > FOLGA + VEZES * this.ritmo && !(q && q.dx * dx + q.dy * dy > .5 * d * q.d)) { this.duvida = { dx, dy, d }; this.saltos++; console.info(`Rato: salto ignorado (${dx}, ${dy})`); return false; }
    this.ritmo = Math.max(d, this.ritmo * .7); return true;
  }
}
