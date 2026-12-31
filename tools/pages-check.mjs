// 公開ページが遊べるかの確認。node tools/pages-check.mjs URL 出力 [倍率]
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [url, out, sc = 1] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = [], bad = [], host = new URL(url).host, far = []; p.setDefaultTimeout(30000);
p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => r.status() >= 400 && bad.push(r.status() + ' ' + r.url())); p.on('requestfailed', (r) => bad.push('失敗 ' + r.url())); p.on('request', (r) => /^http/.test(r.url()) && new URL(r.url()).host !== host && far.push(r.url()));
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` }), t0 = Date.now();
await p.goto(url); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 90000 }); ok(true, `はじまりの画面が出る（${((Date.now() - t0) / 1000).toFixed(1)}秒）`);
await begin(p); await p.evaluate(() => { game.foes.calm(1e9); game.quiet(); }); ok(await p.evaluate(() => game.mode === 'walk'), '里を歩ける'); await p.waitForTimeout(1500);
const st = await p.evaluate(() => ({ x: game.hero.p.x, z: game.hero.p.z })); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(900); await shot('town-walk'); await p.keyboard.up('ArrowDown'); ok(await p.evaluate((s) => Math.hypot(game.hero.p.x - s.x, game.hero.p.z - s.z) > .3, st), '動かせる');
await p.waitForTimeout(700); await shot('town-face');
// 顔を見る時だけ、カメラを近くに寄せて撮る（遊んでいる時の距離ではない）
for (const [n, yaw] of [['near-front', 0], ['near-side', .6]]) { await p.evaluate((y) => { Object.assign(game.camState, { dist: 2.9, tilt: -.02, yaw: y }); }, yaw); await p.waitForTimeout(1600); await shot(n); }
await p.evaluate(() => Object.assign(game.camState, { dist: 7.6, tilt: 0, yaw: 0 }));
await p.waitForFunction(() => { const m = game.musicState(); return m.now === 'town' && m.playing === 'started'; }); ok(true, '里の曲が鳴る');
await p.evaluate(() => { game.fight({ d: { kind: 'dongurin', foes: ['dongurin'], found: true }, p: { ...game.hero.p }, y: { obj: {} } }, true); }); await p.waitForFunction(() => game.mode === 'battle'); await p.waitForTimeout(3500); await shot('battle'); ok(true, '戦いに入れる');
ok(!bad.length && !far.length, '読めないファイル・よそへの通信なし ' + [...bad, ...far].slice(0, 3)); ok(!errs.length, 'エラーなし ' + errs.slice(0, 2)); await b.close();
