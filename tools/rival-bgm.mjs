// ライバル戦の曲: 勝負のたびに鳴り、終わると野の曲へもどり、セーブも変わらないか。node tools/rival-bgm.mjs 出力の頭 勝負のid…
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, ...ids] = process.argv.slice(2), port = 8500 + (process.pid % 700), srv = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' }, logLevel: 'error' });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] }), p = await (await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(40000);
const G = (f, a) => p.evaluate(f, a), ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, st = () => G(() => { const { song, ...o } = game.musicState(); return o; });
await p.goto(`http://localhost:${port}/`); await p.waitForSelector('#tapstart'); await p.touchscreen.tap(195, 300); await p.waitForFunction(() => game.musicState().now === 'main'); await begin(p, 'chochiko', 'c6-end'); await G(() => { game.foes.calm(1e9); game.quiet(); game.go(0.4, -21.5); }); await p.waitForFunction(() => game.musicState().now === 'field');
for (const id of ids) {
  const was = await G(() => JSON.stringify([game.s.gold, game.s.party, game.s.story]));
  await G((id) => { game.duel(id); }, id); await p.waitForFunction(() => game.mode === 'battle' && game.musicState().now === 'rival' && game.musicState().playing === 'started'); await p.waitForTimeout(900); const m = await st(); ok(m.want === 'rival' && m.loaded.includes('rival'), `${id}: ライバル戦の曲が鳴る`); await p.screenshot({ path: `${out}-${id}.png` });
  await G(() => game.view.b.end('flee')); await p.waitForFunction(() => { document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); return game.mode === 'walk'; }, null, { polling: 100 }); await p.waitForFunction(() => game.musicState().now === 'field'); await p.waitForTimeout(1800); ok(!(await st()).loaded.includes('rival'), '終わると野の曲にもどり、曲を手放す');
  ok(was === await G(() => JSON.stringify([game.s.gold, game.s.party, game.s.story])), 'にげても、仲間・お金・物語は変わらない');
}
ok(!errs.length, errs.length ? errs.join('\n') : 'エラーなし'); await br.close(); await srv.close();
