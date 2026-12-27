import {chromium} from '/home/user/game/node_modules/playwright-core/index.mjs';
const src=(await import('fs')).readFileSync('/home/user/scripts/play.mjs','utf8'); const m=src.match(/chromium\.launch\(([\s\S]*?)\);/); 
const b=await chromium.launch(eval('('+m[1]+')')); const p=await b.newPage(); p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))}); p.on('pageerror',e=>console.log('PE',e.stack.slice(0,900)));
await p.addInitScript(()=>{window.__manual=1}); await p.goto('http://localhost:8099/index.html'); await p.waitForTimeout(12000); console.log(await p.evaluate(()=>window.G?.state), await p.evaluate(()=>[G.w?.S.used, G.w?.A.used])); await b.close();
