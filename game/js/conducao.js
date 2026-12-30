// Convenção do jogo: +z local é a frente, +x é o lado do condutor.
const limite = (x, a, b) => Math.min(b, Math.max(a, x));
const drift = new Set(['z350','nismo','rx7','supra','m4','mustang','falcao']);
const pista = new Set(['gtr','impreza','evo','skyline','porsche','m4gts']);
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
    direcao: (solta ? 1.13 : rapido ? .92 : 1) * (1 - .23 * dano),
    grip: (firme ? 1.28 : rapido ? 1.15 : solta ? .88 - .42 * fuga : 1) * (1 - .37 * dano),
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
  if (imp < 3 || v.t.bike) return;
  v.cruise = 0;
  const s = Math.sin(v.h), c = Math.cos(v.h), lat = x*c-z*s, lon = x*s+z*c;
  // Quatro zonas independentes. Os choques de raspão afetam o flanco.
  const i = Math.abs(lon) > Math.abs(lat) ? (lon > 0 ? 0 : 1) : (lat > 0 ? 2 : 3);
  const p = v.chapa ||= [0,0,0,0];
  p[i] = Math.min(100, p[i] + Math.round((imp - 2) * 3));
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

// A baixa velocidade manda o guiador. Com velocidade, a inclinação limita
// a aceleração lateral. O travão traseiro deixa deslizar mas reduz a aderência.
export function curvaMota(v, speed, dt) {
  const s=Math.abs(speed), leve=v.t.mass<.56, pista=v.type==='r1'||v.type==='panigale';
  const peso=v.type==='gs1250', resposta=peso?7:leve?13:10;
  const comando=v.st*(.7+.3*Math.abs(v.st));
  const inclinacao=pista?.84:peso?.69:leve?.65:.77;
  const alvo=comando*inclinacao*Math.min(1,s/7);
  v.inclinacao=(v.inclinacao||0)+(alvo-(v.inclinacao||0))*(1-Math.exp(-resposta*dt));
  const guiador=s*Math.tan(comando*(leve?.57:.48))/(2*v.t.half*(1+.085*s));
  const aberta=(pista?15.6:14.8)*Math.tan(v.inclinacao)/Math.max(4,s);
  const k=limite((s-3)/6,0,1);
  const giro=guiador*(1-k)+aberta*k;
  return Math.sign(speed)*limite(giro,-2.25,2.25)*(v.rough?.77:1)*(v.hand?1.12:1);
}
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
