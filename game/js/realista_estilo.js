// Peças e adaptações realistas para os modelos Rocketbox (game/gente/*.bin):
// - divisão limpa de corpos na cintura (parte de cima + parte de baixo + colarinho interior sem frestas)
// - calções masculinos e saia adaptada a partir dos corpos realistas
// - transferência de cabelo Rocketbox entre cabeças (mantendo sempre o rosto de Nelo ou Lídia) + coque texturado
// - barbas 3D moldadas à superfície exata do rosto com textura de fios e cor independente
// - óculos de sol (5 estilos) ajustados por raycast aos olhos, nariz e têmporas de cada género
import { THREE, TAU, clamp } from './util.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- mapas de roupa e cabelo para cada herói (mantendo 100% os modelos Rocketbox)
export const TOP_CORPO = {
  nelo: { tshirt: 'h9', polo: 'h5', camisa: 'h1', hoodie: 'h2', casaco: 'h7', colete: 'h3', alcas: 'h9', flanela: 'h12', trabalho: 'h11', bomber: 'h6', fazenda: 'h8' },
  lidia: { tshirt: 'm1', polo: 'm3', camisa: 'm2', hoodie: 'm5', casaco: 'm4', colete: 'm4', alcas: 'm1', flanela: 'm3', trabalho: 'm5', bomber: 'm2', fazenda: 'm4' },
};
export const BOT_CORPO = {
  nelo: { ganga: 'h9', chinos: 'h4', treino: 'h7', calcoes: 'h9', saia: 'm3', cargo: 'h13', botas: 'h12', fato: 'h1' },
  lidia: { ganga: 'm1', chinos: 'm4', treino: 'm2', calcoes: 'm5', saia: 'm3', cargo: 'm2', botas: 'm2', fato: 'm4' },
};
// estilo de cabelo -> fonte Rocketbox ('base' = nativo do próprio herói; 'careca' = sem cabelo)
// solid: extrair triângulos de cabelo do head; op: usar malha opacity; fade: degradê nas laterais;
// lift: elevação vertical (topete); bun: acrescentar coque texturado atrás
export const CAB_REAL = {
  nelo: {
    careca: { src: null, bald: 1 },
    curto: { src: 'base' },
    fade: { src: 'h1', fade: 1, op: 1, solid: 0, lift: -0.004 },
    topete: { src: 'h3', fade: 0, op: 1, solid: 0, lift: 0.007 },
    lado: { src: 'h6', op: 1, solid: 0, lift: 0.001 },
    caracois: { src: 'h5', op: 1, solid: 1, lift: 0 },
    medio: { src: 'm2', op: 1, solid: 1, lift: 0.003 },
    comprido: { src: 'm1', op: 1, solid: 1, lift: 0.002 },
    coque: { src: 'base', bun: 1 },
  },
  lidia: {
    careca: { src: null, bald: 1, clean: 1 },
    curto: { src: 'm4', clean: 1, op: 1, solid: 1, lift: 0 },
    fade: { src: 'h1', clean: 1, fade: 1, op: 1, solid: 1, lift: -0.002 },
    topete: { src: 'h3', clean: 1, op: 1, solid: 1, lift: 0.004 },
    lado: { src: 'm2', clean: 1, op: 1, solid: 1, lift: 0 },
    caracois: { src: 'h5', clean: 1, op: 1, solid: 1, lift: 0 },
    medio: { src: 'm5', clean: 1, op: 1, solid: 1, lift: 0 },
    comprido: { src: 'base' },
    coque: { src: 'm3', clean: 1, op: 0, solid: 1, bun: 1, lift: 0 },
  },
};
export const BARBA_ID = { nenhuma: 0, curta3: 1, bigode: 2, perilha: 3, aparada: 4, cheia: 5, real: 6 };
export const PELE_CAB = { h2: 0xc28f7b, m1: 0xd09d7f };

// ---------- leitura única dos pixéis da máscara de um modelo
function leMascara(parte) {
  if (parte._mk !== undefined) return parte._mk;
  const img = parte.mas?.image;
  if (!img) return parte._mk = null;
  const cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return parte._mk = { d: ctx.getImageData(0, 0, img.width, img.height).data, w: img.width, h: img.height };
}

function amostraMk(mk, u, v) {
  if (!mk) return [0, 0];
  const uu = ((u % 1) + 1) % 1, vv = ((v % 1) + 1) % 1;
  const x = Math.min(mk.w - 1, (uu * mk.w) | 0), y = Math.min(mk.h - 1, (vv * mk.h) | 0);
  const i = (y * mk.w + x) * 4;
  return [mk.d[i], mk.d[i + 1]];
}

// ---------- raycast de dentro para fora numa geometria (para barbas e óculos ajustados à pele)
function raio(g, o, d) {
  const p = g.attributes.position, I = g.index?.array;
  const r = new THREE.Ray(V3(...o), V3(...d).normalize());
  const a = V3(), b = V3(), c = V3(), h = V3();
  let m = 0;
  for (let i = 0, n = I ? I.length : p.count; i < n; i += 3) {
    const q = I ? I[i] : i, s = I ? I[i + 1] : i + 1, t = I ? I[i + 2] : i + 2;
    if (r.intersectTriangle(a.fromBufferAttribute(p, q), b.fromBufferAttribute(p, s), c.fromBufferAttribute(p, t), false, h)) {
      const dd = h.distanceTo(r.origin);
      if (dd > m) m = dd;
    }
  }
  return m > 0 ? r.origin.clone().addScaledVector(r.direction, m) : null;
}

// ---------- textura procedural de fios de cabelo/barba com contraste nítido e pontas desfiadas
let _texPelo = null;
export function texPelo() {
  if (_texPelo) return _texPelo;
  const S = 256, cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  let seed = 4271;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // Base suave central (menos sólida para deixar os fios respirar nas margens)
  const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0.0, 'rgba(95,95,95,0.0)');
  grad.addColorStop(0.22, 'rgba(115,115,115,0.52)');
  grad.addColorStop(0.55, 'rgba(135,135,135,0.78)');
  grad.addColorStop(0.82, 'rgba(110,110,110,0.48)');
  grad.addColorStop(1.0, 'rgba(85,85,85,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  // Centenas de fios escuros e claros com alto contraste (dá textura de pelo real mesmo em barbas pretas!)
  for (let i = 0; i < 1600; i++) {
    const x = rnd() * S, w = 0.65 + rnd() * 1.75;
    const y0 = rnd() * S * 0.28, y1 = S * (0.64 + rnd() * 0.36);
    const v = (52 + rnd() * 200) | 0;
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.45 + rnd() * 0.55})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.quadraticCurveTo(x + (rnd() - 0.5) * 10, (y0 + y1) * 0.5, x + (rnd() - 0.5) * 8, y1);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return _texPelo = t;
}

// ---------- limpa falhas na máscara de mangas do blazer feminino (m4c)
export function limpaMascaraM4(tex) {
  const img = tex?.image;
  if (!img) return tex;
  const w = img.width, h = img.height, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const im = ctx.getImageData(0, 0, w, h), d = im.data, orig = new Uint8ClampedArray(d);
  // Preenche integralmente as duas mangas do blazer (sem tocar nas mãos acima de 0.27 nem nas calças abaixo de 0.55)
  for (let y = Math.floor(h * 0.28); y < Math.floor(h * 0.52); y++) {
    for (let x = Math.floor(w * 0.03); x < Math.floor(w * 0.97); x++) {
      const i = (y * w + x) * 4;
      if (orig[i + 1] > 40) continue;
      if (x < w * 0.34 || x > w * 0.66) { d[i] = 255; continue; }
      // Fecha pequenos pontos pretos nos ombros/lapelas sem pintar a camisa interior ao centro
      if (orig[i] < 180 && !(x > w * 0.42 && x < w * 0.58 && y > h * 0.36)) {
        const rad = Math.max(6, Math.round(w / 24));
        let l = 0, r = 0;
        for (let k = 1; k <= rad; k += 2) {
          if (x - k >= 0 && orig[(y * w + x - k) * 4] > 180) l = 1;
          if (x + k < w && orig[(y * w + x + k) * 4] > 180) r = 1;
        }
        if (l && r) d[i] = 255;
      }
    }
  }
  ctx.putImageData(im, 0, 0);
  const nt = new THREE.CanvasTexture(cv);
  nt.flipY = false; nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.anisotropy = 4;
  nt.needsUpdate = true;
  return nt;
}

// ---------- máscara completa: tapa falhas de tinta, tira a roupa das botas e marca no azul os sapatos (em baixo) e os braços (em cima)
const BRACOS_LISOS = { h9c: 1, m1c: 1 };
export function corrigeMascara(tex, geo, k) {
  const img = tex?.image; if (!img) return tex;
  const w = img.width, h = img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
  const im = ctx.getImageData(0, 0, w, h), d = im.data, p = geo.attributes.position, uv = geo.attributes.uv, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, I = geo.index.array, n = p.count;
  for (let i = 2; i < d.length; i += 4) d[i] = 0;
  // ilhas do mapa: vértices ligados por triângulos
  const pai = new Uint16Array(n).map((_, i) => i), acha = a => { while (pai[a] !== a) a = pai[a] = pai[pai[a]]; return a; }; for (let i = 0; i < I.length; i += 3) { const a = acha(I[i]); pai[acha(I[i + 1])] = a; pai[acha(I[i + 2])] = a; }
  const D = new Map(); for (let i = 0; i < n; i++) { const a = acha(i), y = p.getY(i), o = D.get(a) || D.set(a, { n: 0, a: 9, b: 0, x: 0, r: 0, g: 0 }).get(a), t = (Math.min(h - 1, uv.getY(i) * h | 0) * w + Math.min(w - 1, uv.getX(i) * w | 0)) * 4; o.n++; o.a = Math.min(o.a, y); o.b = Math.max(o.b, y); o.x += Math.abs(p.getX(i)); o.r += d[t]; o.g += d[t + 1]; }
  // o que pintar em cada ilha: [vermelho, verde, azul] (-1 fica como está)
  const que = o => { if (o.b < .175 && !/^m[34]/.test(k)) return o.a > .015 && o.n < 31 && o.x / o.n < .128 ? [0, 255, 0] : [0, 0, 255]; if (k === 'h12c' && o.b < .3) return [0, 0, 255]; if (/^(h3|h6|h8|h11|h12|m2|m3)c/.test(k) && o.x / o.n > .3 && o.a > .97 && (o.r / o.n > 90 || o.n < 60)) return [255, -1, -1]; /* mangas e punhos */ if (/^(h5|h9|m4|m5)c/.test(k)) { if (k !== 'h9c' && o.a > .8 && o.r / o.n > 90) return [255, -1, -1]; if (k !== 'h5c' && o.b < 1.05 && o.g / o.n > 90) return [-1, 255, -1]; } return null; };
  for (const o of D.values()) o.q = que(o);
  const braco = BRACOS_LISOS[k] ? i => { let s = 0; for (let j = 0; j < 4; j++) { const b = J.array[i * 4 + j]; if (b >= 11 && b < 17) s += W.array[i * 4 + j]; } return s; } : null;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2], q = D.get(acha(a)).q, A = braco && !q ? [braco(a), braco(b), braco(c)] : null; if (!q && !(A && A[0] + A[1] + A[2])) continue;
    const X = [a, b, c].map(v => uv.getX(v) * w - .5), Y = [a, b, c].map(v => uv.getY(v) * h - .5), ar = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(ar) < 1e-6) continue; const f = .9 / Math.sqrt(Math.abs(ar)); // margem de um pixel
    for (let y = Math.max(0, Math.floor(Math.min(...Y) - 1)); y <= Math.min(h - 1, Math.max(...Y) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...X) - 1)); x <= Math.min(w - 1, Math.max(...X) + 1); x++) {
      const u = ((X[1] - x) * (Y[2] - y) - (X[2] - x) * (Y[1] - y)) / ar, v = ((X[2] - x) * (Y[0] - y) - (X[0] - x) * (Y[2] - y)) / ar, z = 1 - u - v; if (u < -f || v < -f || z < -f) continue;
      const t = (y * w + x) * 4; if (q) for (let j = 0; j < 3; j++) { if (q[j] >= 0) d[t + j] = q[j]; } else d[t + 2] = Math.max(d[t + 2], u * A[0] + v * A[1] + z * A[2]);
    }
  }
  ctx.putImageData(im, 0, 0); const nt = new THREE.CanvasTexture(cv); nt.flipY = false; nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.anisotropy = 4; return nt;
}
// cor da pele do braço logo abaixo da manga, para o ombro da camisola de alças ser da mesma cor
const mediaBraco = (cor, mas, g) => { const px = t => { const i = t.image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0); return { d: q.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; }, C = px(cor), M = px(mas), p = g.attributes.position, uv = g.attributes.uv, s = [0, 0, 0]; let n = 0; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)); if (x < .28 || x > .50) continue; const a = (t, o) => ((Math.min(t.h - 1, uv.getY(i) * t.h | 0) * t.w + Math.min(t.w - 1, uv.getX(i) * t.w | 0)) * 4 + o), c = C.d; if (M.d[a(M, 0)] > 40 || c[a(C, 0)] < 90) continue; n++; for (let o = 0; o < 3; o++) s[o] += (c[a(C, o)] / 255) ** 2.2; } return n ? s.map(v => v / n) : [.5, .3, .2]; };
export const corBraco = { h9c: mediaBraco, m1c: mediaBraco };
// manga da t-shirt encostada ao braço, para a camisola de alças não ficar com o volume da manga
export function semMangas(parte) {
  return parte._alcas ||= divideCorpo(parte, true, parte.id).map(g0 => {
    const g = g0.clone(), p = g0.attributes.position.clone(), J = g0.attributes.skinIndex, W = g0.attributes.skinWeight; g.setAttribute('position', p);
    for (const [s, l] of [['L', 1], ['R', -1]]) {
      const a = V3(...parte.H.j[s + ' UpperArm']), b = V3(...parte.H.j[s + ' Forearm']), e = b.clone().sub(a), c = e.length(); e.normalize();
      const mk = leMascara(parte), uv = g0.attributes.uv; let bn = 0, br = 0, hem = 0; for (let i = 0; i < p.count; i++) { const v = V3().fromBufferAttribute(p, i); if (v.x * l < .2) continue; const t = v.clone().sub(a).dot(e) / c, m = v.sub(a.clone().addScaledVector(e, t * c)).length(); if (t < 0 || t > .98) continue; if (amostraMk(mk, uv.getX(i), uv.getY(i))[0] > 120) hem = Math.max(hem, t); else if (t > .55 && t < .9) { bn++; br += m; } } const rb = bn ? br / bn : parte.fem ? .036 : .044; hem = clamp(hem, .3, .95);
      for (let i = 0; i < p.count; i++) { const v = V3().fromBufferAttribute(p, i); if (v.x * l < .12 || v.y < 1.1) continue; let w = 0; for (let j = 0; j < 4; j++) if (J.array[i * 4 + j] >= 11 && J.array[i * 4 + j] < (parte.fem ? 19 : 17)) w += W.array[i * 4 + j]; const t = v.clone().sub(a).dot(e) / c; if (t < .05 || t > .95) continue; const o = a.clone().addScaledVector(e, t * c), d = v.sub(o), m = d.length(), R = rb * (1 + (parte.fem ? .10 : .30) * Math.max(0, 1 - t / hem)), k = clamp((t - .05) / (parte.fem ? .12 : .22), 0, 1) * clamp((w - (parte.fem ? 70 : 150)) / 90, 0, 1); if (m > R) { d.multiplyScalar((m + (R + (m - R) * .04 - m) * k) / m); p.setXYZ(i, o.x + d.x, o.y + d.y, o.z + d.z); } }
    }
    return g;
  });
}

// ---------- divisão de um corpo Rocketbox em parte de cima / parte de baixo (para os 3 LODs)
export function divideCorpo(parte, isTop, key) {
  const ck = isTop ? '_topGeos' : '_botGeos';
  if (parte[ck]) return parte[ck];
  const mk = leMascara(parte), fem = parte.fem;
  const out = parte.P[0].geo.map(src => {
    const p = src.attributes.position, uv = src.attributes.uv, si = src.attributes.skinIndex, sw = src.attributes.skinWeight;
    const I = src.index.array, nv = p.count;
    const cls = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) {
      let wLeg = 0, wArm = 0, wUp = 0;
      for (let j = 0; j < 4; j++) {
        const b = si.array[i * 4 + j], w = sw.array[i * 4 + j] / 255;
        if (b >= 5 && b <= 10) wLeg += w;
        else if (b >= 11) wArm += w;
        else if (b >= 2) wUp += w;
      }
      const y = p.getY(i);
      const [mr, mg] = amostraMk(mk, uv.getX(i), uv.getY(i));
      // m1c tem um pequeno cinto castanho na cintura: deixá-lo na parte de baixo para a t-shirt assentar limpa sobre saia/calções
      if (key === 'm1' && y < 0.942 && mr < 90) { cls[i] = 2; continue; }
      if (isTop && y > .6 && (mr > mg + 25 || mg > mr + 25)) { cls[i] = mr > mg || wArm > .25 ? 1 : 2; continue; } // em cima fica a peça inteira, até à bainha, e nada das calças
      if (wArm > 0.25 || wUp > 0.5 || y > (fem ? 1.07 : 1.06)) cls[i] = 1;
      else if (wLeg > 0.5 || y < (fem ? 0.85 : 0.80)) cls[i] = 2;
      else if (mr > mg + 25) cls[i] = 1;
      else if (mg > mr + 25) cls[i] = 2;
      else cls[i] = y >= (fem ? 0.945 : 0.925) ? 1 : 2;
    }
    const idx = [];
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2];
      const nTop = (cls[a] === 1) + (cls[b] === 1) + (cls[c] === 1);
      const cos = key === 'h13' ? .935 : key === 'h1' ? .93 : key === 'h12' ? .95 : key === 'm4' ? .985 : 9; // cós que furava a camisola
      if (isTop ? nTop >= 2 : nTop <= 1 && Math.min(p.getY(a), p.getY(b), p.getY(c)) < cos) idx.push(a, b, c);
    }
    const g = src.clone();
    if (!isTop) {
      // Colarinho interior na cintura (sobe 7 cm e encolhe 3% para dentro) — garante ZERO frestas entre qualquer topo e qualquer baixo!
      const edgeCnt = new Map(), edgeDir = new Map();
      const addE = (u, v) => {
        const k = u < v ? u * 65536 + v : v * 65536 + u;
        edgeCnt.set(k, (edgeCnt.get(k) || 0) + 1);
        edgeDir.set(k, [u, v]);
      };
      for (let i = 0; i < idx.length; i += 3) { addE(idx[i], idx[i + 1]); addE(idx[i + 1], idx[i + 2]); addE(idx[i + 2], idx[i]); }
      const waistEdges = [];
      for (const [k, cnt] of edgeCnt) {
        if (cnt !== 1) continue;
        const [u, v] = edgeDir.get(k);
        if (p.getY(u) > 0.82 && p.getY(v) > 0.82 && Math.abs(p.getX(u)) < 0.27 && Math.abs(p.getX(v)) < 0.27) waistEdges.push([u, v]);
      }
      const curto = /^h1[23]?$/.test(key); // estes já foram cortados abaixo do cós: o forro tapa o resto
      if (waistEdges.length) {
        if (curto) waistEdges.length = 0;
        const extraV = new Map(), extraList = [];
        const pelZ = parte.H.j.Pelvis[2];
        const getTop = vi => {
          if (extraV.has(vi)) return extraV.get(vi);
          const ni = nv + extraList.length;
          extraV.set(vi, ni);
          extraList.push(vi);
          return ni;
        };
        const newIdx = idx.slice();
        for (const [u, v] of waistEdges) {
          const u2 = getTop(u), v2 = getTop(v);
          newIdx.push(u, v2, v, u, u2, v2);
        }
        const tot = nv + extraList.length;
        const np = new Float32Array(tot * 3), nn = new Int8Array(tot * 3), nu = new Uint16Array(tot * 2), nJ = new Uint8Array(tot * 4), nw = new Uint8Array(tot * 4);
        np.set(p.array); nn.set(src.attributes.normal.array); nu.set(uv.array); nJ.set(si.array); nw.set(sw.array);
        for (let k = 0; k < extraList.length; k++) {
          const vi = extraList[k], ti = nv + k;
          const x = p.getX(vi), y = p.getY(vi), z = p.getZ(vi);
          const colF = fem ? 0.82 : 0.90;
          np[ti * 3] = x * colF; np[ti * 3 + 1] = fem ? Math.min(0.965, y + 0.032) : Math.max(y + 0.075, 1.00); np[ti * 3 + 2] = pelZ + (z - pelZ) * colF;
          nn[ti * 3] = src.attributes.normal.array[vi * 3]; nn[ti * 3 + 1] = src.attributes.normal.array[vi * 3 + 1]; nn[ti * 3 + 2] = src.attributes.normal.array[vi * 3 + 2];
          nu[ti * 2] = uv.array[vi * 2]; nu[ti * 2 + 1] = uv.array[vi * 2 + 1];
          nJ[ti * 4] = 1; nJ[ti * 4 + 1] = 0; nJ[ti * 4 + 2] = 0; nJ[ti * 4 + 3] = 0;
          nw[ti * 4] = 160; nw[ti * 4 + 1] = 95; nw[ti * 4 + 2] = 0; nw[ti * 4 + 3] = 0;
        }
        // Recua ligeiramente a cintura alta para dentro para nenhum cinto ou saia atravessar camisolas justas por fora
        const yCut = fem ? 0.885 : curto ? 0.85 : 0.89;
        const shrinkMax = fem ? 0.14 : curto ? 0.2 : 0.08;
        for (let i = 0; i < nv; i++) {
          const y = np[i * 3 + 1];
          if (y > yCut) {
            const t = clamp((y - yCut) / 0.085, 0, 1);
            const f = 1 - shrinkMax * t;
            np[i * 3] *= f;
            np[i * 3 + 2] = pelZ + (np[i * 3 + 2] - pelZ) * f;
          }
        }
        g.setAttribute('position', new THREE.BufferAttribute(np, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true));
        g.setAttribute('uv', new THREE.BufferAttribute(nu, 2, true));
        g.setAttribute('skinIndex', new THREE.BufferAttribute(nJ, 4, false));
        g.setAttribute('skinWeight', new THREE.BufferAttribute(nw, 4, true));
        g.setIndex(newIdx);
        return g;
      }
    }
    if (isTop && key === 'h12') {
      // camisa curta, feita para ir metida nas calças: estica-se um palmo para cair por fora de qualquer outras
      const tp = p.clone(), pz = parte.H.j.Pelvis[2]; for (let i = 0; i < nv; i++) { let br = 0; for (let k = 0; k < 4; k++) if (si.array[i * 4 + k] >= 11) br += sw.array[i * 4 + k]; const y = p.getY(i), t = clamp((1.16 - y) / .17, 0, 1); if (br > 60 || !t || Math.abs(p.getX(i)) > .26) continue; const f = 1 + .05 * t; tp.setXYZ(i, p.getX(i) * f, y - .085 * t * t, pz + (p.getZ(i) - pz) * f); } g.setAttribute('position', tp);
    }
    if (isTop && key === 'm1') {
      // Alarga ligeiramente a bainha inferior da t-shirt feminina para assentar limpa sobre saias e calções
      const tp = g.attributes.position.clone(), pelZ = parte.H.j.Pelvis[2];
      g.setAttribute('position', tp);
      for (let i = 0; i < nv; i++) {
        const y = tp.getY(i);
        if (y < 0.985 && y > 0.88) {
          const f = 1 + 0.065 * clamp((0.985 - y) / 0.075, 0, 1);
          tp.setXYZ(i, tp.getX(i) * f, y, pelZ + (tp.getZ(i) - pelZ) * f);
        }
      }
      tp.needsUpdate = true;
    }
    g.setIndex(idx);
    return g;
  });
  return parte[ck] = out;
}

// Forro: um tubo liso da cor da peça por dentro da cintura, para nunca se ver o corpo a faltar entre a bainha e as calças. Desenha-se recuado (realista.js): só aparece onde não há mais nada à frente
export function forro(parte) {
  if (parte._forro) return parte._forro; const fem = parte.fem, src = parte.P[0].geo[0], p = src.attributes.position, si = src.attributes.skinIndex.array, sw = src.attributes.skinWeight.array, pz = parte.H.j.Pelvis[2], Y = fem ? [1.07, 1.0, .95, .91] : [1.08, 1.02, .96, .90], n = 28, tr = [];
  for (let i = 0; i < p.count; i++) { let br = 0; for (let k = 0; k < 4; k++) if (si[i * 4 + k] >= 11) br += sw[i * 4 + k]; const y = p.getY(i); if (br < 40 && y > .84 && y < 1.15 && Math.abs(p.getX(i)) < .25) tr.push(i); }
  const P = [], N = [], J = [], W = [], I = []; for (const y of Y) { let a = 0, f = 0, b = 0; for (const i of tr) if (Math.abs(p.getY(i) - y) < .035) { a = Math.max(a, Math.abs(p.getX(i))); f = Math.max(f, p.getZ(i) - pz); b = Math.max(b, pz - p.getZ(i)); } a = Math.min(a, fem ? .165 : .185); for (let k = 0; k < n; k++) { const t = k / n * TAU, S = Math.sin(t), C = Math.cos(t), r = (Math.abs(S) ** 2.4 + Math.abs(C) ** 2.4) ** (-1 / 2.4) * .90, x = S * r * a, z = pz + C * r * (C > 0 ? f : b); let v = tr[0], m = 9; for (const i of tr) { const d = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2 + (p.getZ(i) - z) ** 2; if (d < m) { m = d; v = i; } } P.push(x, y, z); N.push(S, 0, C); for (let o = 0; o < 4; o++) { J.push(si[v * 4 + o]); W.push(sw[v * 4 + o] / 255); } } }
  for (let q = 0; q < Y.length - 1; q++) for (let k = 0; k < n; k++) { const a = q * n + k, b = q * n + (k + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(J), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); g.setIndex(I); return parte._forro = [g, g, g];
}

// ---------- calções masculinos realistas (esculpidos a partir das pernas de h9c: bainha no joelho + perna nua afinada)
export function calcoesMasc(parte, key) {
  if (parte._calcoesGeos) return parte._calcoesGeos;
  const base = divideCorpo(parte, false, key);
  const calf = parte.H.j['L Calf'], foot = parte.H.j['L Foot'];
  const kneeY = 0.495, ankleY = 0.072;
  return parte._calcoesGeos = base.map(src => {
    const g = src.clone();
    const pos = g.attributes.position.clone();
    g.setAttribute('position', pos);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const side = x >= 0 ? 1 : -1;
      const cx = side * Math.abs(calf[0]) * (y < 0.25 ? 0.97 : 1.0);
      const cz = calf[2] - 0.006 + (foot[2] - calf[2]) * clamp((kneeY - y) / (kneeY - ankleY), 0, 1) * 0.42;
      if (y >= kneeY - 0.004 && y <= kneeY + 0.030) {
        // Bainha subtil dos calções a sobressair ligeiramente
        const f = 1.035;
        pos.setXYZ(i, cx + (x - cx) * f, y, cz + (z - cz) * f);
      } else if (y < kneeY - 0.004 && y > ankleY) {
        // Afinar toda a perna até ao interior do ténis (sem bainha de ganga no tornozelo!)
        const t = clamp((kneeY - y) / 0.055, 0, 1);
        const low = clamp((0.30 - y) / 0.16, 0, 1);
        const anklePinch = clamp((0.145 - y) / 0.06, 0, 1);
        const backCurve = Math.sin(clamp((y - ankleY) / (kneeY - ankleY), 0, 1) * Math.PI) * 0.006;
        const r = 1 - (0.25 * t + 0.17 * low + 0.14 * anklePinch);
        pos.setXYZ(i, cx + (x - cx) * r, y, cz + (z - cz) * r - backCurve);
      }
    }
    pos.needsUpdate = true;
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return g;
  });
}

// ---------- saia Rocketbox feminina (m3c) adaptada ao esqueleto masculino se o Nelo escolher saia
export function saiaMasc(femParte, mascParte) {
  if (femParte._saiaMascGeos) return femParte._saiaMascGeos;
  const base = divideCorpo(femParte, false, 'm3');
  const fP = femParte.H.j.Pelvis, mP = mascParte.H.j.Pelvis;
  const sy = mP[1] / fP[1];
  const dz = mP[2] - fP[2];
  return femParte._saiaMascGeos = base.map(src => {
    const g = src.clone();
    const pos = g.attributes.position.clone();
    g.setAttribute('position', pos);
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, pos.getX(i) * 1.06, pos.getY(i) * sy, pos.getZ(i) * 1.04 + dz);
    }
    pos.needsUpdate = true;
    return g;
  });
}

// ---------- extração limpa de cabelo Rocketbox (triângulos de cabelo + malha opacity) para qualquer cabeça alvo
export function extraiCabelo(src, dst, opts = {}) {
  const k = `_hair_${dst.fem ? 'f' : 'm'}_${opts.lift || 0}_${opts.solid ? 1 : 0}`;
  if (src[k]) return src[k];
  const mk = leMascara(src);
  const sEye = src.H.olho, dEye = dst.H.olho;
  const diffG = src.fem !== dst.fem;
  const sx = diffG ? (dst.fem ? 0.94 : 1.06) : 1.0;
  const sy = diffG ? (dst.fem ? 0.96 : 1.04) : 1.0;
  const sz = diffG ? (dst.fem ? 0.95 : 1.05) : 1.0;
  const lift = opts.lift || 0;

  const xform = (g, pushOut = 0) => {
    const out = g.clone();
    const p = out.attributes.position.clone();
    const n = out.attributes.normal;
    out.setAttribute('position', p);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (diffG) {
        x *= sx;
        y = (y - sEye[1]) * sy + dEye[1];
        z = (z - sEye[2]) * sz + dEye[2];
      }
      if (lift) y += lift;
      if (pushOut && n) {
        x += n.getX(i) * pushOut;
        y += n.getY(i) * pushOut;
        z += n.getZ(i) * pushOut;
      }
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
    return out;
  };

  const solidGeos = opts.solid ? src.P[0].geo.map(g0 => {
    const p0 = g0.attributes.position, uv = g0.attributes.uv, I = g0.index.array;
    const isH = new Uint8Array(p0.count);
    for (let i = 0; i < p0.count; i++) {
      const [mr] = amostraMk(mk, uv.getX(i), uv.getY(i));
      const x = p0.getX(i), y = p0.getY(i), z = p0.getZ(i);
      // Exclui rosto frontal inferior (sobrancelhas, nariz, boca, barba)
      const frontLower = z > sEye[2] - 0.042 && y < sEye[1] + 0.022 && Math.abs(x) < 0.070;
      // Para o estilo 'coque' (sobre m3k), recorta a ponta da trança abaixo/atrás do coque mantendo a coroa lisa
      const braid = opts.bun && (y < sEye[1] - 0.035 || z < sEye[2] - 0.152);
      if (mr > 85 && !frontLower && !braid) isH[i] = 1;
    }
    const idx = [];
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2];
      if (isH[a] && isH[b] && isH[c]) idx.push(a, b, c);
    }
    const g = xform(g0, 0.0024);
    g.setIndex(idx);
    return g;
  }) : null;

  const opPart = src.P.find(q => q.nome === 'opacity');
  const opGeos = opPart ? opPart.geo.map(g0 => xform(g0, 0.0012)) : null;
  return src[k] = { solidGeos, opGeos };
}

// ---------- cabeça limpa da Lídia (remove cabelo comprido pendurado de m1k e fecha a nuca com crânio liso de h10k)
export function cabecaLimpaLidia(m1k, h10k) {
  if (m1k._cleanLidia) return m1k._cleanLidia;
  const mk = leMascara(m1k), eye = m1k.H.olho;
  const faceGeos = m1k.P[0].geo.map(g0 => {
    const p0 = g0.attributes.position, uv = g0.attributes.uv, I = g0.index.array;
    const hang = new Uint8Array(p0.count);
    for (let i = 0; i < p0.count; i++) {
      const [mr] = amostraMk(mk, uv.getX(i), uv.getY(i));
      const x = p0.getX(i), y = p0.getY(i), z = p0.getZ(i);
      if (mr > 70 && (y < eye[1] + 0.020 || z < eye[2] - 0.038 || Math.abs(x) > 0.074)) hang[i] = 1;
    }
    const idx = [];
    for (let i = 0; i < I.length; i += 3) {
      if (!hang[I[i]] && !hang[I[i + 1]] && !hang[I[i + 2]]) idx.push(I[i], I[i + 1], I[i + 2]);
    }
    const g = g0.clone();
    g.setIndex(idx);
    return g;
  });

  // Crânio traseiro/superior: duas versões — uma à medida da cabeça (para careca) e outra 4% encolhida por dentro (para penteados, nunca fura o cabelo!)
  const makeSkull = shrink => h10k.P[0].geo.map(bSrc => {
    const g = bSrc.clone();
    const bp = g.attributes.position.clone(), bI = g.index.array;
    g.setAttribute('position', bp);
    const hEye = h10k.H.olho;
    const sx = 0.905 * shrink, sy = 0.945 * shrink, sz = 0.915 * shrink;
    const cy = eye[1] + 0.012, cz = eye[2] - 0.068;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i) * sx;
      const y = (bp.getY(i) - hEye[1]) * sy + eye[1] - 0.002;
      const z = (bp.getZ(i) - hEye[2]) * sz + eye[2] - 0.007;
      bp.setXYZ(i, x, shrink < 1 ? cy + (y - cy) * shrink : y, shrink < 1 ? cz + (z - cz) * shrink : z);
    }
    bp.needsUpdate = true;
    const skIdx = [];
    for (let i = 0; i < bI.length; i += 3) {
      let ok = true;
      for (let j = 0; j < 3; j++) {
        const vi = bI[i + j], y = bp.getY(vi), z = bp.getZ(vi);
        if (y < eye[1] - 0.178 || (z > eye[2] - 0.028 && y < eye[1] + 0.048)) ok = false;
      }
      if (ok) skIdx.push(bI[i], bI[i + 1], bI[i + 2]);
    }
    g.setIndex(skIdx);
    return g;
  });

  return m1k._cleanLidia = {
    faceGeos,
    skullBald: makeSkull(1.0),
    skullUnder: makeSkull(0.955),
  };
}

// ---------- cabeça careca lisa para o Nelo (projeta o couro cabeludo de h2k sobre o crânio liso de h10k)
export function cabecaCareca(headParte, h10k) {
  if (headParte._baldGeos) return headParte._baldGeos;
  const mk = leMascara(headParte), eye = headParte.H.olho, neck = headParte.H.j.Neck;
  const h10Geo = h10k.P[0].geo[0], cz = neck[2] + 0.015, cy = eye[1] + 0.006;
  return headParte._baldGeos = headParte.P[0].geo.map(src => {
    const g = src.clone();
    const p = g.attributes.position.clone(), uv = g.attributes.uv;
    g.setAttribute('position', p);
    for (let i = 0; i < p.count; i++) {
      const [mr] = amostraMk(mk, uv.getX(i), uv.getY(i));
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const dy = y - eye[1];
      if (mr > 60 && (dy > 0.022 || z < eye[2] - 0.055)) {
        const w = clamp((mr - 60) / 140, 0, 1) * clamp((dy - 0.005) / 0.035 + (eye[2] - 0.045 - z) * 14, 0, 1);
        const dir = [x, y - cy, z - cz];
        const len = Math.hypot(...dir);
        if (len > 0.01) {
          const hit = raio(h10Geo, [0, cy, cz], dir);
          if (hit) {
            const hd = Math.hypot(hit.x, hit.y - cy, hit.z - cz);
            if (hd < len) {
              const t = w * 0.96;
              p.setXYZ(i, x + (hit.x - x) * t, y + (hit.y - y) * t, z + (hit.z - z) * t);
            }
          }
        }
      }
    }
    p.needsUpdate = true;
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    return g;
  });
}

// ---------- atribui skinning fixo ao osso Head (4) a qualquer geometria de cabeça (barba ou coque)
function ligaCabeca(g) {
  const n = g.attributes.position.count;
  const sI = new Uint8Array(n * 4), sW = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { sI[i * 4] = 4; sW[i * 4] = 255; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(sI, 4, false));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sW, 4, true));
  return g;
}

// ---------- coque texturado realista (para o estilo 'coque' no topo traseiro da cabeça)
export function coqueGeo(headParte) {
  if (headParte._bunGeo) return headParte._bunGeo;
  const eye = headParte.H.olho, neck = headParte.H.j.Neck;
  const g = new THREE.SphereGeometry(0.044, 18, 14);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(x, z), twist = 1 + 0.06 * Math.sin(a * 5 + y * 55);
    p.setXYZ(i, x * 1.08 * twist, y * 0.92, z * 0.94 * twist);
    uv.setXY(i, uv.getX(i) * 4, 0.22 + uv.getY(i) * 0.56);
  }
  p.needsUpdate = true; uv.needsUpdate = true;
  g.computeVertexNormals();
  // Coloca na parte de trás/alta da cabeça (ligeiramente mais alto e compacto no homem)
  g.translate(0, eye[1] + (headParte.fem ? 0.052 : 0.058), neck[2] - (headParte.fem ? 0.088 : 0.095));
  return headParte._bunGeo = ligaCabeca(g);
}

// ---------- barbas 3D realistas moldadas à superfície exata da cabeça Rocketbox
export function barbaGeoReal(headParte, estilo) {
  const cache = headParte._barbas ||= {};
  if (cache[estilo]) return cache[estilo];
  const g0 = headParte.P[0].geo[0];
  const eye = headParte.H.olho, neck = headParte.H.j.Neck;
  const cz = neck[2] + 0.025;
  const mouthY = eye[1] - 0.072;
  const pos = [], norm = [], uvs = [], col = [], idx = [];

  // Constrói uma camada orgânica com espessura zero nas margens + alpha suave nas pontas (color.r = edge, color.g = luz)
  const addShell = (ang0, ang1, yTopFn, yBotFn, thickFn, nu = 28, nv = 12, uvRepX = 5, dropK = 0.65, edgeFn = null) => {
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) {
      const tv = j / nv;
      for (let i = 0; i <= nu; i++) {
        const tu = i / nu;
        const a = ang0 + (ang1 - ang0) * tu;
        const yt = yTopFn(a), yb = yBotFn(a);
        const y = yt + (yb - yt) * tv;
        const dir = [Math.sin(a), -0.07 * tv, Math.cos(a)];
        const hit = raio(g0, [0, y, cz], dir) || V3(Math.sin(a) * 0.06, y, cz + Math.cos(a) * 0.08);
        const th = thickFn(a, tv, tu);
        const n = V3(Math.sin(a), -0.18 * tv, Math.cos(a)).normalize();
        const pt = hit.clone().addScaledVector(n, th);
        if (th > 0.007) pt.y -= (th - 0.007) * dropK * tv;
        if (tv > 0.78) pt.z -= (tv - 0.78) * 0.020 * Math.cos(a);
        pos.push(pt.x, pt.y, pt.z);
        norm.push(n.x, n.y, n.z);
        uvs.push(tu * uvRepX, tv);
        // edgeFade em col.r (desfia pontas laterais e margem superior para nunca parecer fita cortada!)
        const sideE = Math.sin(clamp(tu, 0, 1) * Math.PI);
        const edge = edgeFn ? edgeFn(a, tu, tv) : clamp(sideE * 2.6, 0, 1) * clamp(tv * 4.5, 0.25, 1);
        const shade = 0.78 + 0.22 * (1 - tv * 0.65) * Math.cos(a * 0.6);
        col.push(edge, shade, 1);
      }
    }
    const st = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * st + i, b = a + 1, c = a + st, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  };

  // Bigode fino e natural em arco que acompanha o lábio superior e afina em pontas desfiadas nos cantos
  const addStache = (thick = 0.0048, height = 0.0095, wide = 0.38, upTip = 0) => {
    addShell(-wide, wide,
      a => {
        const u = Math.abs(a) / wide;
        return mouthY + 0.0150 - 0.0020 * Math.exp(-u * u * 16) - 0.0070 * u * u + upTip * Math.max(0, u - 0.62);
      },
      a => {
        const u = Math.abs(a) / wide;
        return mouthY + 0.0150 - height * (1 - 0.32 * u * u) - 0.0085 * u ** 1.6 + upTip * 1.3 * Math.max(0, u - 0.62);
      },
      (a, tv) => {
        const u = Math.abs(a) / wide;
        const sideTaper = Math.max(0, 1 - u ** 1.85);
        const vTaper = Math.sin(clamp(tv, 0, 1) * Math.PI);
        return 0.0005 + thick * sideTaper * vTaper;
      }, 26, 7, 4.5, 0.25,
      (a, tu, tv) => Math.pow(Math.sin(clamp(tu, 0, 1) * Math.PI), 0.72) * Math.sin(clamp(tv, 0, 1) * Math.PI) * 1.25);
  };

  if (estilo === 'bigode') {
    addStache(0.0056, 0.0098, 0.40, 0);
  } else if (estilo === 'perilha') {
    addStache(0.0048, 0.0115, 0.40, 0);
    addShell(-0.36, 0.36,
      a => mouthY - 0.001 - 0.012 * Math.cos((a / 0.36) * Math.PI * 0.5) ** 2,
      a => mouthY - 0.047 + 0.014 * (a / 0.36) ** 2,
      (a, tv) => {
        const u = Math.abs(a) / 0.36;
        const sideTaper = Math.max(0, 1 - u ** 2.2);
        const topTaper = Math.sin(clamp(tv * 1.2, 0, 1) * Math.PI * 0.5);
        return 0.0005 + (0.0045 + 0.0038 * tv) * sideTaper * topTaper;
      }, 24, 9, 4.2);
  } else if (estilo === 'aparada') {
    addStache(0.0045, 0.0115, 0.43, 0);
    // Barba bem aparada: rente à mandíbula (2.5 a 5 mm), contornos limpos de barbearia
    addShell(-1.22, 1.22,
      a => {
        const aa = Math.abs(a);
        const lipDip = aa < 0.34 ? -0.014 * Math.cos((aa / 0.34) * Math.PI * 0.5) : 0;
        return mouthY + 0.001 + lipDip + 0.041 * clamp((aa - 0.35) / 0.82, 0, 1);
      },
      a => mouthY - 0.052 + 0.022 * (Math.abs(a) / 1.22) ** 1.85,
      (a, tv) => {
        const u = Math.abs(a) / 1.22;
        const sideTaper = Math.max(0, 1 - clamp((u - 0.72) / 0.28, 0, 1) ** 1.5);
        const topTaper = clamp(tv / 0.26, 0, 1);
        return 0.0004 + (0.0032 + 0.0034 * tv * (1 - u * 0.45)) * sideTaper * topTaper;
      }, 38, 11, 8.0);
  } else if (estilo === 'cheia') {
    addStache(0.0068, 0.0135, 0.45, 0);
    // Barba cheia natural e arredondada (sem bico artificial)
    addShell(-1.28, 1.28,
      a => {
        const aa = Math.abs(a);
        const lipDip = aa < 0.32 ? -0.012 * Math.cos((aa / 0.32) * Math.PI * 0.5) : 0;
        return mouthY + 0.004 + lipDip + 0.046 * clamp((aa - 0.32) / 0.85, 0, 1);
      },
      a => mouthY - 0.068 + 0.032 * (Math.abs(a) / 1.28) ** 1.7,
      (a, tv) => {
        const u = Math.abs(a) / 1.28;
        const sideTaper = Math.max(0, 1 - clamp((u - 0.74) / 0.26, 0, 1) ** 1.5);
        const topTaper = clamp(tv / 0.24, 0, 1);
        const bulk = (1 - u * 0.55) * (0.0065 + 0.0165 * Math.sin(tv * Math.PI * 0.68));
        return 0.0006 + bulk * sideTaper * topTaper;
      }, 40, 13, 9.0, 0.72);
  } else if (estilo === 'real') {
    addStache(0.0052, 0.0085, 0.41, 0.007);
    addShell(-0.22, 0.22,
      a => mouthY - 0.0115 - 0.0055 * (Math.abs(a) / 0.22),
      a => mouthY - 0.050 + 0.020 * (Math.abs(a) / 0.22) ** 1.35,
      (a, tv) => {
        const u = Math.abs(a) / 0.22;
        const sideTaper = Math.max(0, 1 - u ** 1.7);
        const topTaper = clamp(tv / 0.22, 0, 1);
        return 0.0005 + (0.0052 + 0.0068 * tv) * sideTaper * topTaper;
      }, 18, 9, 3.2);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return cache[estilo] = ligaCabeca(g);
}

// ---------- óculos de sol realistas (5 estilos) em coordenadas relativas ao Neck da cabeça Rocketbox
// Devolve BufferGeometry compatível com o Lote do actors.js (position, normal, color, aS: 1=armação, 2=lente)
export function oculosRealGeo(headParte, estilo) {
  const g0 = headParte.P[0].geo[0];
  const [ex, ey0, ez0] = headParte.H.olho, neck = headParte.H.j.Neck;
  // Converte para espaço local de Neck (mesma origem que matriz D em actors.js!)
  const ey = ey0 - neck[1], ez = ez0 - neck[2];
  const noseW = raio(g0, [0, ey0 - 0.005, neck[2] + 0.02], [0, 0, 1]);
  const zFront = (noseW ? noseW.z - neck[2] : ez + 0.03) + 0.014;
  const templeW = raio(g0, [0, ey0, neck[2] + 0.01], [1, 0, 0]);
  const tw = (templeW ? templeW.x : (headParte.fem ? 0.079 : 0.085)) + 0.004;
  const earZ = -0.008;
  const curveZ = x => zFront - 1.95 * x * x;

  const pos = [], nrm = [], col = [], aS = [], idx = [];
  const pushGeo = (geo, slot, shade = 1) => {
    const p = geo.attributes.position, n = geo.attributes.normal, I = geo.index?.array;
    const base = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nrm.push(n ? n.getX(i) : 0, n ? n.getY(i) : 0, n ? n.getZ(i) : 1);
      col.push(shade, shade, shade);
      aS.push(slot);
    }
    if (I) for (let i = 0; i < I.length; i++) idx.push(base + I[i]);
    else for (let i = 0; i < p.count; i++) idx.push(base + i);
  };

  const addTube = (pts, r, slot = 1, closed = false, segs = 16) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V3(...p)), closed);
    const tg = new THREE.TubeGeometry(c, segs, r, 7, closed);
    pushGeo(tg, slot, 0.96);
    tg.dispose();
  };

  const addLens = (s, contourFn, rimR) => {
    const N = 24, pts = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, [lx, ly] = contourFn(a, s);
      const x = s * (ex + 0.002) + lx, y = ey - 0.002 + ly;
      pts.push(V3(x, y, curveZ(x)));
    }
    const cx = s * (ex + 0.002), cy = ey - 0.002, cz0 = curveZ(cx) + 0.002;
    const lPos = [cx, cy, cz0], lIdx = [];
    for (let i = 0; i < N; i++) {
      lPos.push(pts[i].x, pts[i].y, pts[i].z);
      lIdx.push(0, i + 1, ((i + 1) % N) + 1);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
    lg.setIndex(lIdx);
    lg.computeVertexNormals();
    pushGeo(lg, 2, 0.92);
    lg.dispose();
    addTube(pts, rimR, 1, true, 26);
    return pts.reduce((m, p) => s * p.x > s * m.x ? p : m);
  };

  const addArms = (outerPts, yOff, r) => {
    for (const [s, p] of [[-1, outerPts[0]], [1, outerPts[1]]]) {
      addTube([
        [p.x, ey + yOff, p.z],
        [s * tw, ey + yOff, (p.z + earZ) * 0.52],
        [s * tw, ey + yOff - 0.002, earZ],
        [s * (tw - 0.005), ey + yOff - 0.022, earZ - 0.024],
      ], r, 1, false, 14);
    }
  };

  if (estilo === 'classico') {
    const out = [-1, 1].map(s => addLens(s, a => {
      const c = Math.cos(a), sn = Math.sin(a);
      const sx = Math.sign(c) * Math.abs(c) ** 0.54 * 0.026;
      const sy = Math.sign(sn) * Math.abs(sn) ** 0.54 * (sn > 0 ? 0.0165 : 0.0195);
      return [sx + (sn > 0 ? s * 0.003 : 0), sy];
    }, 0.0031));
    addTube([[-0.014, ey + 0.007, curveZ(0) + 0.001], [0, ey + 0.009, curveZ(0) + 0.002], [0.014, ey + 0.007, curveZ(0) + 0.001]], 0.0029);
    addArms(out, 0.009, 0.0025);
  } else if (estilo === 'aviador') {
    const out = [-1, 1].map(s => addLens(s, a => {
      const c = Math.cos(a), sn = Math.sin(a);
      const sx = Math.sign(c) * Math.abs(c) ** 0.72 * 0.0265;
      // Gota suave mais caída do lado exterior (estilo clássico aviador)
      const drop = sn < 0 ? 0.0235 + 0.003 * Math.max(0, s * c) : 0.0155;
      const sy = Math.sign(sn) * Math.abs(sn) ** 0.76 * drop;
      return [sx, sy];
    }, 0.0018));
    addTube([[-0.019, ey + 0.0125, curveZ(0) + 0.001], [0, ey + 0.0145, curveZ(0) + 0.002], [0.019, ey + 0.0125, curveZ(0) + 0.001]], 0.0017);
    addTube([[-0.012, ey + 0.0055, curveZ(0) + 0.001], [0, ey + 0.0072, curveZ(0) + 0.002], [0.012, ey + 0.0055, curveZ(0) + 0.001]], 0.0015);
    addArms(out, 0.007, 0.0017);
  } else if (estilo === 'redondo') {
    const out = [-1, 1].map(s => addLens(s, a => [Math.cos(a) * 0.022, Math.sin(a) * 0.022], 0.0024));
    addTube([[-0.012, ey + 0.004, curveZ(0) + 0.001], [0, ey + 0.009, curveZ(0) + 0.002], [0.012, ey + 0.004, curveZ(0) + 0.001]], 0.0022);
    addArms(out, 0.004, 0.0019);
  } else if (estilo === 'desporto') {
    const nu = 24, vPos = [], vIdx = [], topPts = [];
    for (let i = 0; i <= nu; i++) {
      const t = (i / nu) * 2 - 1, x = t * (tw * 0.90);
      const z = zFront + 0.004 - 2.9 * x * x;
      const yT = ey + 0.017 - 0.005 * t * t;
      const yB = ey - 0.017 + 0.010 * Math.exp(-t * t * 18) + 0.007 * t * t;
      vPos.push(x, yT, z, x, yB, z);
      topPts.push([x, yT + 0.001, z + 0.001]);
      if (i < nu) { const k = i * 2; vIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const vg = new THREE.BufferGeometry();
    vg.setAttribute('position', new THREE.Float32BufferAttribute(vPos, 3));
    vg.setIndex(vIdx); vg.computeVertexNormals();
    pushGeo(vg, 2, 0.92); vg.dispose();
    addTube(topPts, 0.0030, 1, false, 24);
    addArms([V3(-tw * 0.87, ey + 0.010, zFront - 0.015), V3(tw * 0.87, ey + 0.010, zFront - 0.015)], 0.009, 0.0032);
  } else {
    // quadrado
    const out = [-1, 1].map(s => addLens(s, a => {
      const c = Math.cos(a), sn = Math.sin(a);
      return [Math.sign(c) * Math.abs(c) ** 0.35 * 0.0265, Math.sign(sn) * Math.abs(sn) ** 0.35 * 0.0145];
    }, 0.0026));
    addTube([[-0.014, ey + 0.006, curveZ(0) + 0.001], [0, ey + 0.007, curveZ(0) + 0.002], [0.014, ey + 0.006, curveZ(0) + 0.001]], 0.0025);
    addArms(out, 0.006, 0.0024);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setIndex(idx);
  return g;
}
