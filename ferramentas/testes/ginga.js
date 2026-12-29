// ginga.js: Esc, escrever a palavra no teclado: deixa de se morrer; outra vez, volta ao normal. Cada dano é experimentado sem e com
await p.setViewportSize({ width: 1400, height: 760 }); await p.evaluate(() => sim(.3)); const out = []; await p.evaluate(async () => { window.VM = await import('/js/vehicles.js'); window.CA = await import('/js/caia.js'); });
const esc = async t => { await p.evaluate(() => { G.tel?.fecha?.(true); if (G.state === 'play') G.pause(true); }); await p.keyboard.type(t); const r = await p.evaluate(() => `${G.state}, imortal ${!!G.imortal}, vida ${G.P.hp}, "${document.getElementById('pstat').textContent}"`); return r; };
const volta = () => p.evaluate(() => { G.pause(false); sim(.1); });
const danos = {
  pancada: () => { G.hurt(500, { x: G.P.x + 1, z: G.P.z, t: 1 }, true); sim(6); },
  atropelado: () => { G.P.imune = 0; G.P.kT = -9; for (let i = 0; i < 4; i++) { G.P.kT = -9; if (G.P.pose !== 'down' || 1) G.hurt(90, { x: G.P.x + 1, z: G.P.z, vx: -20, vz: 0, t: 1 }, true); sim(1); } sim(6); },
  explosao: () => { const P = G.P, s = G.roadSpot(P.x, P.z), c = new VM.Vehicle('sardinha', s.x, s.z, s.h, G.w); G.cars.push(c); P.x = s.x; P.z = s.z; P.setPose(null); G.veh = c; c.driver = P; sim(.3); G.explode(c); sim(9); G.cars.splice(G.cars.indexOf(c), 1); },
  afogar: () => { const P = G.P, [x, z] = CA.P(-60, -140), de = [P.x, P.z]; P.x = x; P.z = z; P.y = CA.C.agua(x, z).y - 3; P.vx = P.vz = P.vy = 0; P.setPose(null); P.nada = P.sub = 0; P.ar = .1; G.keys.clear(); G.keys.add('ControlLeft'); sim(25); G.__txt = `sub ${P.sub || 0} ar ${P.ar.toFixed(2)} fundo a ${(CA.C.agua(x, z).y - P.y).toFixed(1)} m`; G.keys.clear(); if (!G.morto) { P.x = de[0]; P.z = de[1]; P.y = G.w.H(...de); P.nada = P.sub = 0; P.setPose(null); sim(.5); } },
  queda: () => { const s = G.roadSpot(G.P.x, G.P.z); G.P.x = s.x; G.P.z = s.z; G.P.setPose(null); G.P.y = G.w.H(s.x, s.z) + 60; sim(9); },
  fome: () => { G.fome = G.sede = 0; sim(20); G.fome = G.sede = 90; },
};
const mede = async n => p.evaluate(([n, f]) => { G.__txt = ''; const a = G.P.hp; (0, eval)('(' + f + ')')(); return `${n}: vida ${Math.round(a)} para ${Math.round(G.P.hp)}, ${G.morto ? 'MORREU' : 'vivo'}, pose ${G.P.pose}, no carro ${!!G.veh} ${G.__txt || ''}`; }, [n, danos[n].toString()]);
const acorda = () => p.evaluate(() => { if (G.morto) { sim(32); sim(14); } G.P.hp = 100; G.P.setPose(null); sim(.5); });
const lista = ['pancada', 'atropelado', 'explosao', 'queda', 'fome', 'afogar'], parte = process.env.PARTE;
if (parte !== '2') for (const n of lista) { out.push('normal  ' + await mede(n)); await acorda(); }
if (parte !== '1') {
out.push('A: ' + await esc('gimga')); out.push('B: ' + await esc('Ginga')); await p.screenshot({ path: '/tmp/f/gi1.png' }); await volta();
for (const n of lista) out.push('ginga  ' + await mede(n)); await p.evaluate(() => { sim(1); G.render(1 / 60, true); }); await p.screenshot({ path: '/tmp/f/gi2.png' });
out.push('dinheiro com ginga: ' + await esc('rafael') + ' ' + await p.evaluate(() => G.money)); await volta(); out.push('Esc de novo: ' + await esc('')); 
out.push('C: ' + await esc('ginga')); await volta(); out.push('normal  ' + await mede('pancada')); out.push('D, já no chão: ' + await esc('ginga')); await volta(); await p.evaluate(() => sim(33)); await p.evaluate(() => sim(14)); out.push('depois de acordar: ' + await p.evaluate(() => `${G.morto ? 'MORTO' : 'vivo'} vida ${G.P.hp} pose ${G.P.pose}`)); out.push('ginga  ' + await mede('pancada')); }
console.log(out.join('\n'));
