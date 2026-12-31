// Arranque do servidor do CMfixe: escolhe que versão do servidor.js corre.
// Com CODIGO_DO_REPO=1, e se o repositório já tiver a pasta servidor/, corre a versão de lá, que é a do main.
// Se essa versão cair 5 vezes seguidas em menos de 2 minutos, volta à que veio na imagem até o main mudar outra vez.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const DADOS = path.dirname(path.resolve(process.env.JOGO || '/dados/jogo'));
const DO_REPO = path.join(DADOS, 'jogo', 'servidor', 'servidor.js'), REG = path.join(DADOS, 'arranque.json');
let ficheiro = path.join(AQUI, 'servidor.js');

if (process.env.CODIGO_DO_REPO === '1' && fs.existsSync(DO_REPO)) {
  const h = crypto.createHash('sha1').update(fs.readFileSync(DO_REPO)).digest('hex').slice(0, 10);
  let a = {}; try { a = JSON.parse(fs.readFileSync(REG, 'utf8')); } catch { }
  const mesma = a.h === h, n = mesma ? (a.n || 0) + 1 : 1, t = mesma && a.t ? a.t : Date.now();
  if (a.mau === h || (n > 5 && Date.now() - t < 120000)) {
    console.log(`A versão do servidor no repositório (${h}) não aguentou o arranque. A usar a que veio na imagem.`);
    fs.writeFileSync(REG, JSON.stringify({ ...a, mau: h }));
  } else {
    // o servidor.js do repositório vai buscar o "ws" a /dados/node_modules
    try { fs.symlinkSync(path.join(AQUI, 'node_modules'), path.join(DADOS, 'node_modules'), 'dir'); } catch { }
    fs.writeFileSync(REG, JSON.stringify({ h, t, n, mau: a.mau || '' }));
    process.env.CODIGO_ATIVO = h; ficheiro = DO_REPO;
  }
}
await import(ficheiro);
