// 実機iPhoneに近い条件（短い表示域＋ホームバーの余白34px）で、下画面の重なり・はみ出しを調べて撮る。node tools/phone.mjs 出力先 [倍率] [幅x高さ ...]
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = '1', ...sizes] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { port: 5671 }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: 390, height: 743 }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(25000);
const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 34 } });
await p.goto('http://localhost:5671/'); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 60000 }); await begin(p); await p.evaluate(() => game.foes.calm(1e9));
const tab = (n) => p.getByRole('button', { name: n, exact: true }).click();
// 同じ画面に並ぶ部品どうしが重なっていないか、画面や親からはみ出していないか
const bad = () => p.evaluate(() => {
  const R = (e) => e.getBoundingClientRect(), hit = (a, b) => { const x = R(a), y = R(b); return Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1; }, q = (s) => [...document.querySelectorAll(s)].filter((e) => R(e).width), out = [];
  const parts = q('#mtabs, #sheet .tring, #sheet .tslot, #sheet .tinfo, #sheet .twait, #sheet .zlist, #sheet .zukan > .tnote, #sheet .list, #sheet .head');
  parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { if (!a.contains(b) && !b.contains(a) && !(a.matches('.tslot') && b.matches('.tslot')) && hit(a, b)) out.push(`${a.className}×${b.className}`); }));
  const long = document.querySelector('.team'), scrolls = long && getComputedStyle(long).overflowY === 'auto'; const u = q('.uname, #unit > .tinfo, #unit > .uword'); if (u.length > 1 && hit(u[0], u[1])) out.push('名札×札'); const sh = document.getElementById('sheet'), end = R(sh).bottom + 1;
  for (const e of q('#sheet .tring, #sheet .tinfo, #sheet .twait, #sheet .tres, #sheet .zlist')) if (!scrolls && R(e).bottom > end) out.push('下にはみ出し ' + e.className);
  for (const e of q('#sheet .tinfo, #sheet .tinfo *, #unit .tinfo, #unit .tinfo *, #sheet .thub button, .mtab button')) if (!e.closest('i') && (e.scrollWidth > e.clientWidth + 1 && e.clientWidth || e.matches('.tinfo') && e.scrollHeight > e.clientHeight + 1)) out.push('文字切れ ' + e.className + e.textContent.slice(0, 8));
  return [...new Set(out)];
});
for (const wh of sizes.length ? sizes : ['390x743', '390x664', '375x553', '360x640', '390x844', '393x852', '430x932']) {
  const [width, height] = wh.split('x').map(Number); await p.setViewportSize({ width, height }); await p.waitForTimeout(250); await p.locator('#menu').click(); await p.waitForTimeout(700); let r = await bad(); ok(!r.length, `${wh} へんせい ${r}`); await p.screenshot({ path: `${out}/phone-team-${wh}.png` });
  await tab('入れかえ'); r = await bad(); ok(!r.length, `${wh} 入れかえ中 ${r}`); await tab('やめる'); await tab('いちらん'); await p.waitForTimeout(500); r = await bad(); ok(!r.length, `${wh} いちらん ${r}`); await p.screenshot({ path: `${out}/phone-list-${wh}.png` }); await tab('とじる');
}
ok(!errs.length, 'エラーなし ' + errs); await br.close(); await srv.close();
