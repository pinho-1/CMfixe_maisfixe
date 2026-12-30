// Morrer: fica-se no chão (ou caído ao volante) meio minuto, com o ecrã cinzento, e só depois se acorda numa maca do centro de saúde (maca.js), com a conta dos tratamentos já descontada.
// Quem não tiver dinheiro que chegue fica a dever: o saldo passa abaixo de zero e o que ganhar a seguir vai pagando.
import { TESTE, prepara } from './teste.js';
import { $ } from './hud.js';
import { desiste } from './montar.js';
export const ESPERA = 30, TRATAMENTOS = 60;
import { deitaNaMaca, livre } from './maca.js';
const eur = v => v.toLocaleString('pt-PT') + ' €';

export function morre(G) {
  if (G.morto) return; const P = G.P, q = G.online.caiu(), v = G.dentro; G.morto = { t: 0, r: performance.now(), s: -1, agua: null };
  G.paraTudo(); G.keys.clear(); G.touch.x = G.touch.y = 0; G.setStarsQ(); G.tBust = 0; G.prompt2 = null; P.hp = 0; P.rola = 0; P.ap = null; P.trepa = P.agarra = P.agarra2 = null; P.baixo = P.baixa = P.deitado = 0; P.air = 0;
  if (P.nada) { G.morto.agua = P.y + 1.05; P.nada = 0; } if (G.sitQ) { G.sitQ.p = null; G.sitQ = null; }
  if (!v && P.pose !== 'down') { P.setPose('down'); P.ergue = P.cai = 0; } if (G.veh) { G.veh.thr = G.veh.steer = 0; } G.snd.zumbe(3);
  $('mquem').textContent = q ? `Quem o deitou abaixo: ${q.tag}` : ''; $('mconta').textContent = `Tratamentos: ${eur(TRATAMENTOS)}`; const f = G.money - TRATAMENTOS; $('mdiv').textContent = f < 0 ? `O dinheiro não chega: o saldo fica em ${eur(f)}` : '';
  $('morte').hidden = false; document.body.classList.add('morto'); G.save();
}
// Sozinho, o tempo pára com a pausa. Numa sala o mundo continua, e conta o relógio verdadeiro
export function passaMorte(G, dt) {
  const m = G.morto, P = G.P; if (!m) return; const a = performance.now(); m.t += G.online.sala ? (a - m.r) / 1000 : dt; m.r = a; P.hp = 0;
  if (!G.dentro && P.pose !== 'down') { P.setPose('down'); P.ergue = P.cai = 0; } G.camYaw += dt * .07;
  const s = Math.max(0, Math.ceil(ESPERA - m.t)); if (s !== m.s) { m.s = s; $('mt').textContent = `0:${String(s).padStart(2, '0')}`; $('mbar').style.transform = `scaleX(${Math.min(1, m.t / ESPERA)})`; }
  if (m.t >= ESPERA) acorda(G);
}
function fecha(G) { G.morto = null; $('morte').hidden = true; document.body.classList.remove('morto'); }
export function acorda(G) {
  fecha(G); G.keys.clear(); const M = TESTE ? null : livre(G); G.respawn(M ? { ...M, h: M.h - Math.PI / 2 } : G.hosp, 'Centro de saúde', '', 0); if (M) deitaNaMaca(G, M); G.addMoney(-TRATAMENTOS, true); G.P.imune = G.time + (M ? 11 : 4);
  $('bs').textContent = `Tratamentos: ${eur(TRATAMENTOS)}.${G.money < 0 ? ` A dever ${eur(-G.money)}.` : ''}`; G.save(); if (TESTE) prepara(G);
}
export { fecha as fechaMorte };
