// 試聴ページの確認。node tools/bgm-page-check.mjs 出力 [倍率]
import { createRequire } from 'node:module'; import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, sc = 1] = process.argv.slice(2), ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const br = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }), p = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = [], net = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('request', (r) => /^https?:/.test(r.url()) && net.push(r.url())); p.setDefaultTimeout(20000);
await p.addInitScript(() => { window.live = new Set(); const S = AudioBufferSourceNode.prototype, a = S.start, b = S.stop; S.start = function (...q) { live.add(this); return a.apply(this, q); }; S.stop = function (...q) { live.delete(this); return b.apply(this, q); }; });
await p.goto('file://' + resolve('play/bgm.html')); await p.screenshot({ path: `${out}/bgm-top.png` }); const names = await p.locator('h2').allTextContents(); ok(names.join() === 'メインテーマ,里,野,通常戦闘,ボス戦,ライバル戦,クアドラ戦,鳳凰戦,悟空戦', '9曲が名前付きでならぶ');
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('button')].filter((b) => b.offsetHeight).every((b) => b.offsetHeight >= 44)), '横にはみ出さず、ボタンは44px以上');
for (const id of ['main', 'town', 'field', 'battle', 'boss', 'rival', 'quadra', 'houou', 'tenshou']) {
  await p.locator(`#s-${id} .play`).tap(); await p.waitForFunction((k) => window.bgm.now === k, id); const t = await p.evaluate(() => bgm.at()); await p.waitForTimeout(350); ok(await p.evaluate((t) => live.size === 1 && document.querySelectorAll('.song.on').length === 1 && bgm.ctx.state === 'running' && bgm.at() > t, t), `${id}: 鳴って、ほかは止まる`);
}
await p.screenshot({ path: `${out}/bgm-play.png`, fullPage: true });
await p.locator('#s-houou .seam').scrollIntoViewIfNeeded().catch(() => {}); await p.locator('#s-tenshou .seam').tap(); await p.waitForTimeout(300); const a = await p.evaluate(() => bgm.at()); ok(a > 106 && a < 108, `つなぎ目の6秒前から鳴る（${a.toFixed(1)}秒）`); await p.waitForFunction(() => bgm.at() < 60); ok(await p.evaluate(() => bgm.at() > 43 && live.size === 1), 'くり返しで、もどる');
await p.locator('#s-tenshou .play').tap(); ok(await p.evaluate(() => live.size === 0 && bgm.now === null), 'もう一度おすと止まる'); const h = await p.evaluate(() => bgm.at()); await p.locator('#s-tenshou .play').tap(); await p.waitForFunction(() => bgm.now); ok(await p.evaluate((h) => Math.abs(bgm.at() - h) < 1.5, h), '止めた所から、つづきが鳴る');
await p.locator('#s-main .play').tap(); await p.locator('#s-town .play').tap(); await p.waitForFunction(() => bgm.now === 'town'); await p.waitForTimeout(800); ok(await p.evaluate(() => live.size === 1 && bgm.now === 'town'), 'つづけておしても、鳴るのは最後の1曲だけ');
ok(!net.length && !errs.length, '通信なし・エラーなし ' + errs.slice(0, 2)); await br.close();
