// 相棒の3段階を、戦闘と一覧で撮る。node tools/forms.mjs 出力先 [倍率] [段階0〜2] [相棒]
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = 1, f = 0, id = 'chochiko'] = process.argv.slice(2), port = 5721 + +f + 3 * ['chochiko', 'kasakura', 'haniusa'].indexOf(id);
const srv = await preview({ preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +sc }); p.setDefaultTimeout(60000); p.on('pageerror', (e) => { console.log('NG', e.message); process.exitCode = 1; });
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices'))); await begin(p, id); await p.evaluate(([n, id]) => { game.foes.calm(1e9); game.setLv([1, 15, 30][n]); game.s.party.form[id] = n; }, [+f, id]);
await p.locator('#menu').click(); await p.getByRole('button', { name: 'いちらん', exact: true }).click(); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${id}${+f + 1}-list.png` }); await p.getByRole('button', { name: 'とじる' }).click();
await p.evaluate(() => { game.fight(game.foes.list[0], false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 3.4); await p.screenshot({ path: `${out}/${id}${+f + 1}-battle.png` });
const calls = await p.evaluate(() => game.renderer.info.render.triangles); console.log('OK', `${id} 段階${+f + 1} 戦闘の描画 ${calls} 三角形`); await br.close(); await srv.close();
