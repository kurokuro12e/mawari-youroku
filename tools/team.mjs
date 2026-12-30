// 隊編成の画面を操作して確かめ、撮る。node tools/team.mjs 出力先 [倍率] [幅] [高さ]
import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'); const [S = 'docs/screenshots', sc = 1, w = 390, h = 844] = process.argv.slice(2), port = 5651 + w % 7;
const errs = [], ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const srv = await preview({ preview: { port: +port }, logLevel: 'error' }); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc }); p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(15000);
await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.game?.ready', null, { timeout: 60000 }); await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.locator('.pick').first().click(); await p.locator('.go').click(); await p.getByRole('button', { name: 'いっしょに行く' }).click();
for (let i = 0; i < 40 && await p.evaluate(() => game.mode === 'pick'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(90); }
await p.evaluate(() => { game.foes.calm(1e9); game.s.party.hp.dotema = 0.6; game.s.lv = 3; }); await p.locator('#menu').click(); const shot = async (n) => { await p.waitForTimeout(900); await p.screenshot({ path: `${S}/${n}.png` }); };

const order = () => p.evaluate(() => game.s.party.order.join()), cut = () => p.evaluate(() => [...document.querySelectorAll('#sheet *, #unit *, #fronts *, #foecards *')].filter((e) => !e.closest('svg') && e.children.length < 3 && e.clientWidth && (e.scrollWidth > e.clientWidth + 1 || (e.matches('button') && e.scrollHeight > e.clientHeight + 6))).map((e) => e.className + e.textContent)), unit = () => p.locator('#unit').textContent();
await shot('team');
ok(await p.locator('.tslot').count() === 6 && await p.locator('.tslot .rank').count() === 6 && /トモリ/.test(await unit()) && /レベル3/.test(await unit()), '輪の6枠にランクつきで並び、上に選んだ妖の名前とレベル');
const info = await p.locator('.tinfo').textContent(); ok(['HP', 'ちから', 'ようりょく', 'まもり', 'すばやさ', 'スキル', 'おおほむら'].every((k) => info.includes(k)), '能力とスキルを表示');
ok(!(await cut()).length, '文字切れなし ' + await cut());
await p.locator('.tslot').nth(0).click(); await shot('team-other'); ok(/トゲマリ/.test(await unit()), '枠にふれると、その妖にかわる');
const o0 = await order(); await p.locator('.thub button').click(); await shot('team-swap'); await p.locator('.tslot').nth(4).click(); const o1 = (await order()).split(','); ok(o1[0] === o0.split(',')[4] && o1[4] === 'togemari', '輪の中で場所を入れかえる');
await p.locator('.tres[data-id]').first().click(); ok(/ひかえ/.test(await unit()) && /36／60/.test(await p.locator('.thp').textContent()), 'ひかえの仲間も見られ、へったHPが分かる'); await p.locator('.thub button').click(); await p.locator('.tslot').nth(2).click(); await shot('team-in'); ok((await order()).split(',')[2] === 'dotema' && new Set((await order()).split(',')).size === 6, 'ひかえの仲間を隊に入れる');
ok(!(await cut()).length, '文字切れなし（入れかえ後） ' + await cut());
await p.getByRole('button', { name: 'もちもの' }).click(); await p.waitForTimeout(200); ok(!await p.locator('#unit').count(), 'ほかのタブでは野の画面にもどる'); await p.getByRole('button', { name: 'とじる' }).click(); const cs = await p.evaluate(() => game.mode); ok(cs === 'walk', 'とじると歩ける');
for (const [n, i] of [['rank-battle', 1], ['rank-boss', -1]]) { await p.evaluate((k) => { game.fight(game.foes.list.at(k), false); }, i); if (i < 0) { for (let k = 0; k < 20 && !await p.getByRole('button', { name: 'いどむ' }).isVisible(); k++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(120); } await p.getByRole('button', { name: 'いどむ' }).click(); } await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 3); await shot(n); ok(await p.locator('#fronts .rank').count() === 3 && await p.locator('#foecards .rank').count() >= 1 && !(await cut()).length, `戦闘の名札にランク（${await p.locator('#foecards .rank').first().getAttribute('aria-label')}） ` + await cut()); if (i > 0) { await p.evaluate(() => { game.view.b.allies.forEach((a) => { a.gauge = 100; }); }); await p.locator('#bWaza').click(); await shot('rank-who'); ok(await p.locator('.who .rank').count() === 3, 'わざの相手えらびにもランク'); await p.getByRole('button', { name: 'やめる' }).click(); } await p.evaluate(() => game.view.b.end('flee')); await p.waitForFunction(() => game.mode === 'walk'); }
ok(!errs.length, 'エラーなし ' + errs.join(' | '));
await b.close(); await srv.close();
