// 敵ひと組の戦闘画面を撮る。node tools/solo.mjs 出力の頭 幅 高さ 倍率 組…（組は kakashimaru2 や gouga+kagitcho2+denchi2）
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, w = 390, h = 844, sc = 1, ...sets] = process.argv.slice(2), port = 8500 + (process.pid % 700), srv = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' }, logLevel: 'error' });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => { console.log('NG', e.stack.slice(0, 400)); process.exitCode = 1; }); p.setDefaultTimeout(60000);
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices'))); await begin(p, 'chochiko', 'c6-end'); await p.evaluate(() => { game.foes.calm(1e9); game.quiet(); });
for (const q of sets) {
  await p.evaluate((ids) => { const s = game.s; s.party.order = ['chochiko', 'haniusa', 'kasakura', null, null, null]; s.party.hp = { chochiko: 1, haniusa: 1, kasakura: 1 }; s.party.form = { chochiko: 2, haniusa: 2, kasakura: 2 }; game.setLv(45); game.fight({ d: { foes: ids }, p: {}, y: { obj: {} } }, false); }, q.split('+'));
  await p.waitForFunction((n) => game.mode === 'battle' && game.view.b?.foes.length === n && (game.view.b.foes.forEach((f) => { f.hp = f.max = 1e9; }), true), q.split('+').length); await p.waitForFunction(() => game.view.time > 1.6); await p.screenshot({ path: `${out}-${q}.png` }); console.log('OK', q);
  await p.evaluate(() => game.view.b.end('flee')); for (let i = 0; i < 300 && !(await p.evaluate(() => game.mode === 'walk')); i++) { await p.evaluate(() => { const t = document.getElementById('talk'); if (!t.hidden) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await p.waitForTimeout(80); }
}
await br.close(); await srv.close();
