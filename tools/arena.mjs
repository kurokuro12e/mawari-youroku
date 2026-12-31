// 戦闘の背景5種を撮る。node tools/arena.mjs 出力先 [倍率] [幅 高さ]
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = '1', w = '390', h = '844'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const port = 6600 + Number(w), srv = await preview({ preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.setDefaultTimeout(20000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a);
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices'))); await begin(p); await G(() => game.foes.calm(1e9));
for (const [n, x, z, foe] of [['field', 0.4, -30, 'kazekomori'], ['wood', -60, -90, 'dongurin'], ['shore', 66, 24, 'kozenigani'], ['hill', 74, -52, 'kagitcho'], ['storm', 0, -76, 'kazenushi']]) {
  await G(([x, z, foe]) => { game.go(x, z); game.fight({ d: { foes: [foe] }, theme: foe === 'kazenushi' ? 'storm' : null, p: {}, y: { obj: {} } }, false); }, [x, z, foe]); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 1.9);
  ok(await G(() => game.stage.arena.theme) === n && await G(() => !game.stage.plain.visible), `${n} の背景`); await p.screenshot({ path: `${out}/arena-${n}.png` }); await G(() => game.view.b.end('flee')); await p.waitForFunction(() => game.mode === 'walk'); ok(await G(() => game.stage.plain.visible), '終わると、ふだんの舞台');
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 2)); await br.close(); await srv.close();
