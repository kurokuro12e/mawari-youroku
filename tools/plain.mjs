// 意味の切れ目の改行に対応していないブラウザ（古い Safari など）のつもりで、会話の改行を確かめる。node tools/plain.mjs 出力
import { createRequire } from 'node:module'; import { preview } from 'vite'; import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.argv[2] || 'docs/screenshots', sv = await preview({ preview: { port: 5790 }, logLevel: 'error' });
const b = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] }), p = await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage(); p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(() => { const o = CSS.supports.bind(CSS); CSS.supports = (a, v) => v === 'auto-phrase' ? false : o(a, v); });
await p.goto(sv.resolvedUrls.local[0]); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, {timeout:60000}); await begin(p,'chochiko',null);
console.log(await p.evaluate(()=>document.documentElement.className));
await p.evaluate(()=>{ const n=game.npcs[0].obj.position; game.go(n.x+.5,n.z+1.4,Math.PI); }); await p.waitForTimeout(600); await p.locator('#act').click(); await p.waitForTimeout(900);
for (let i=0;i<4;i++){ await p.evaluate(()=>{const t=document.getElementById('talk'); t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}); await p.waitForTimeout(300); console.log(i, await p.evaluate(()=>document.getElementById('line').innerText)); await p.screenshot({path:`${S}/pl${i}.png`}); if(i<3) await p.evaluate(()=>{const t=document.getElementById('talk'); t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}); await p.waitForTimeout(200);}
await b.close(); await sv.close(); process.exit();
