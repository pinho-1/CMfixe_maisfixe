// Convenção do jogo: +z local é a frente, +x é o lado do condutor.
const limite = (x, a, b) => Math.min(b, Math.max(a, x));
const drift = new Set(['z350','nismo','rx7','supra','m4','mustang','falcao','skyline']);
const pista = new Set(['gtr','impreza','evo','porsche','m4gts']);
export function perfil(v) {
  if (v.t.bike) return 'Duas rodas';
  if (drift.has(v.type)) return 'Drift';
  if (pista.has(v.type)) return 'Aderência';
  if (v.t.max >= 68) return 'Velocidade';
  return v.t.mass >= 1.8 ? 'Pesado' : 'Estrada';
}
export function dinamica(v) {
  const tipo = perfil(v), dano = limite((.85 - v.hp / v.t.hp) / .85, 0, 1);
  const solta = tipo === 'Drift', firme = tipo === 'Aderência', rapido = tipo === 'Velocidade';
  const fuga = solta && v.thr > .55 && v.speed > 7 ? Math.abs(v.st) : 0;
  return {
    motor: (1 + (v.tune || 0) * .12) * (1 - .55 * dano),
    ponta: (1 + (v.tune || 0) * .055) * (1 - .38 * dano),
    direcao: (solta ? 1.10 : rapido ? 1.02 : 1.08) * (1 - .23 * dano),
    grip: (firme ? 1.40 : rapido ? 1.28 : solta ? 1.02 - .25 * fuga : 1.18) * (1 - .37 * dano),
    travagem: (firme ? 1.09 : 1) * (1 - .28 * dano)
  };
}
export function acelerador(v, y, travar) {
  if (travar || y < 0 || v.crash > 2 || v.hp <= 0 || v.cp || v.fu || v.v < 1) v.cruise = 0;
  if (!v.cruise || y > 0) return y;
  const d = dinamica(v), alvo = v.cruise;
  const reserva = v.t.acc * d.motor * Math.max(.05, 1 - alvo / (v.t.max * d.ponta));
  return limite(.12 * alvo / reserva + (alvo - v.v) * .45, 0, 1);
}
export function amolga(v, x, z, imp) {
  if (v.ensaio || imp < 2.5 || v.t.bike) return;
  v.cruise = 0;
  const s = Math.sin(v.h), c = Math.cos(v.h), lat = x*c-z*s, lon = x*s+z*c;
  // Quatro zonas independentes. Os choques de raspão afetam o flanco.
  const i = Math.abs(lon) > Math.abs(lat) ? (lon > 0 ? 0 : 1) : (lat > 0 ? 2 : 3);
  const p = v.chapa ||= [0,0,0,0];
  p[i] = Math.min(100, p[i] + Math.round((imp - 1.8) * 4.6));
}
export const comprimento = t => t.m ? t.m.L / 2 : t.half * .8 + t.r;
// SAT nos quatro eixos locais. Resolvemos só o eixo de menor penetração.
export function contacto(a, b) {
  const dx = b.x-a.x, dz = b.z-a.z;
  if (Math.abs(dx)>6 || Math.abs(dz)>6 || Math.abs(a.y-b.y)>1.85) return null;
  const sa=Math.sin(a.h), ca=Math.cos(a.h), sb=Math.sin(b.h), cb=Math.cos(b.h);
  const la=comprimento(a.t), lb=comprimento(b.t);
  const wa=a.t.m?.W/2 || a.t.r, wb=b.t.m?.W/2 || b.t.r;
  const cos=Math.abs(sa*sb+ca*cb), sin=Math.abs(sa*cb-ca*sb);
  let o=Infinity, nx, nz;
  function eixo(x,z,r) {
    const d=dx*x+dz*z, gap=r-Math.abs(d);
    if (gap<=0) return false;
    if (gap<o) { o=gap; nx=d<0?-x:x; nz=d<0?-z:z; }
    return true;
  }
  if (!eixo(sa,ca,la+lb*cos+wb*sin) || !eixo(ca,-sa,wa+wb*cos+lb*sin) ||
      !eixo(sb,cb,lb+la*cos+wa*sin) || !eixo(cb,-sb,wb+wa*cos+la*sin)) return null;
  return {nx,nz,o,i:limite((dx*sa+dz*ca)/la,-1,1),j:limite(-(dx*sb+dz*cb)/lb,-1,1)};
}

// A curvatura é limitada pela aderência lateral. O ângulo das rodas
// deriva desse mesmo raio, com Ackermann nas duas rodas da frente.
export function direcaoCarro(v,speed,dt,d) {
  const s=Math.abs(speed), eixo=2*v.t.half;
  const comando=v.st*(.86+.14*Math.abs(v.st));
  const ang=comando*.59*d.direcao/(1+.016*s);
  const tipo=perfil(v), drift=tipo==='Drift';
  const aderencia=(tipo==='Aderência'?31:tipo==='Velocidade'?28:drift?25:tipo==='Pesado'?21:26)
    *(v.rough?.65:1)*(1-.22*Math.max(0,1-v.hp/v.t.hp));
  const pedido=speed/eixo*Math.tan(ang), lim=aderencia/Math.max(3,s*.85);
  const normal=lim*Math.tanh(pedido/lim);
  const solta=v.hand&&s>5;
  const deslize=solta?(drift?1.95:1.55):drift&&v.thr>.6?1.13:1;
  const alvo=normal*deslize;
  const yaw=(v.yaw||0)+(alvo-(v.yaw||0))*(1-Math.exp(-(solta?12:23)*dt));
  v.angulo=s<1?ang:limite(Math.atan(eixo*yaw/speed),-.64,.64);
  return yaw;
}
export function rodaDianteira(v,lado) {
  const a=v.angulo??(v.st*.55/(1+.05*v.speed));
  const tan=Math.tan(a);
  return -Math.atan(tan/(1+lado*v.t.w*tan/(4*v.t.half)));
}
export function curvaMota(v,speed,dt) {
  const s=Math.abs(speed), leve=v.t.mass<.56, pista=v.type==='r1'||v.type==='panigale';
  const peso=v.type==='gs1250', comando=v.st*(.9+.1*Math.abs(v.st));
  const ang=comando*(leve?.6:peso?.48:.54)/(1+.018*s);
  const maxLat=(pista?34:peso?27:leve?30:32)*(v.rough?.69:1);
  const lim=Math.min(2.35,maxLat/Math.max(2,s));
  const alvo=lim*Math.tanh(speed*Math.tan(ang)/(2*v.t.half*lim))*(v.hand?1.13:1);
  const yaw=(v.yaw||0)+(alvo-(v.yaw||0))*(1-Math.exp(-(peso?17:leve?24:21)*dt));
  // A inclinação segue a aceleração lateral, mesmo ao travar ou inverter a curva.
  v.inclinacao=limite(Math.atan(yaw*speed/21),-.78,.78);
  return yaw;
}
// m/s; uma saída a passo ou a trote não se deve transformar numa queda.
export const velocidadeSaida = v => v.t.bike ? 4.5 : 6.5;
export const limiarQueda = v => v.t.pe ? 6.5 : v.fu ? 8 : 9.5;
export function pedeSaida(G) {
  const v=G.dentro;
  if (!v?.t.bike || v.t.pe || v.speed<5 || v.hp<=0 || v.burn || G.prova) return false;
  G.saidaMota={v,t:0};
  G.hud.toast('Mantém F premido para saltar da mota.');
  return true;
}
export function verificaSaida(G,dt) {
  const q=G.saidaMota;
  if (!q) return;
  if (G.dentro!==q.v || G.busy || !G.keys.has('KeyF')) { G.saidaMota=null; return; }
  q.t+=dt;
  if (q.t>=.42 || q.v.hp<=0) { G.saidaMota=null; G.leave(); }
}
