// 声の聞き比べページの確認。node tools/voices-page-check.mjs 出力フォルダ [URL]
import { createRequire } from 'node:module'; import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2], url = process.argv[3] || 'file://' + resolve('play/voices.html'), ok = (c, t) => console.log(c ? 'OK' : 'NG', t);
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
for (const [w, h] of [[390, 844], [360, 640]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.goto(url);
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('button')].filter((e) => e.offsetParent).every((e) => e.scrollWidth <= e.clientWidth + 1 && e.offsetHeight >= 44));
  await p.screenshot({ path: `${out}/voices-${w}-hito.png` }); ok(await wide(), `${w} 人: はみ出しなし・ボタン44px以上`);
  await p.locator('[data-c]').first().click(); await p.waitForFunction(() => window.voice?.id === 'p-boy-a-0'); ok(true, '1つ鳴る'); await p.locator('.all').nth(1).click(); await p.waitForFunction(() => window.voice?.id === 'p-boy-b-1', null, { timeout: 8000 }); ok(await p.locator('#stop').isVisible(), 'つづけて鳴る'); await p.locator('#stop').click(); ok(await p.locator('.on').count() === 0, '止まる');
  await p.locator('#n-y').click(); ok(await p.locator('#t-y .card').count() === 38, '妖38体'); await p.screenshot({ path: `${out}/voices-${w}-you.png` }); ok(await wide(), `${w} 妖: はみ出しなし`);
  await p.locator('#k-y-chochiko [data-p="2"]').click(); await p.locator('#k-y-haniusa [data-p="x"]').click(); ok(/2／44/.test(await p.locator('#n').innerText()), 'えらぶ'); await p.reload(); ok(/2／44/.test(await p.locator('#n').innerText()), '開きなおしても のこる'); await p.locator('#copy').click(); ok(/チョウチコ＝C（鳴き声）\nハニウサ＝どれもちがう/.test(await p.locator('#out').inputValue()), '結果の文');
  if (w === 390) { const bad = await p.evaluate(async () => { const x = new OfflineAudioContext(1, 1, 24000), q = []; for (const [id, s] of Object.entries(C)) { const d = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), u = await x.decodeAudioData(d.buffer), a = u.getChannelData(0); let m = 0, e = 0; for (const v of a) { m = Math.max(m, Math.abs(v)); e += v * v; } if (m > 0.999 || m < 0.15 || Math.sqrt(e / a.length) < 0.03 || u.duration > 2.8 || u.duration < 0.12) q.push([id, m.toFixed(2), Math.sqrt(e / a.length).toFixed(3), u.duration.toFixed(2)].join(' ')); } return q; }); ok(!bad.length, `全部の音が読めて、小さすぎ・割れ・長すぎがない ${bad.slice(0, 12).join(' / ')}`); }
  ok(!err.length, `エラーなし ${err}`); await c.close();
}
await b.close();
