// チョウチコの3段階を、戦闘と一覧で撮る。node tools/forms.mjs 出力先 [倍率] [段階0〜2]
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = 1, f = 0] = process.argv.slice(2), port = 5721 + +f;
const srv = await preview({ preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +sc }); p.setDefaultTimeout(60000); p.on('pageerror', (e) => { console.log('NG', e.message); process.exitCode = 1; });
await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.game?.ready'); await begin(p); await p.evaluate((n) => { game.foes.calm(1e9); game.s.lv = [1, 8, 20][n]; game.s.party.form.chochiko = n; }, +f);
await p.locator('#menu').click(); await p.getByRole('button', { name: 'いちらん', exact: true }).click(); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/form${+f + 1}-list.png` }); await p.getByRole('button', { name: 'とじる' }).click();
await p.evaluate(() => { game.fight(game.foes.list[0], false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 3.4); await p.screenshot({ path: `${out}/form${+f + 1}-battle.png` });
const calls = await p.evaluate(() => game.renderer.info.render.triangles); console.log('OK', `段階${+f + 1} 戦闘の描画 ${calls} 三角形`); await br.close(); await srv.close();
