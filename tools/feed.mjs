// 食べものをあげる場面の確認。node tools/feed.mjs 出力の頭 [幅] [高さ] [倍率]
import { begin } from './begin.mjs';
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots/feed', w = 390, h = 844, sc = 1] = process.argv.slice(2), sv = await preview({ preview: { port: 5660 + (w % 9) }, build: { outDir: process.env.DIST || 'dist' }, logLevel: 'error' });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
const G = (f, a) => p.evaluate(f, a), ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}-${n}.png` });
const cut = () => G(() => [...document.querySelectorAll('#bag button, #bag b, #bag small, .foe > b')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (e.scrollWidth > e.clientWidth + 2 || r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map((e) => e.className + e.textContent));
await p.goto(sv.resolvedUrls.local[0]); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 60000 }); await begin(p);
// foes を好きな顔ぶれにして、戦いに入る
const fight = async (foes) => {
  await G((l) => { Object.assign(game.s.items, { kizu: 3, dango: 3, imo: 3, niboshi: 3, ringo: 3 }); const f = game.foes.list[0]; f.d = { ...f.d, foes: l, kind: l[0] }; f.calm = 0; f.goal = null; f.wait = 99; f.p = { x: 9.5, z: -28.2 }; game.go(9.5, -26.2, Math.PI); }, foes);
  await p.keyboard.down('ArrowUp'); await p.waitForFunction(() => game.mode === 'battle', null, { timeout: 20000 }); await p.keyboard.up('ArrowUp'); await p.waitForFunction(() => game.view.time > 2.6, null, { timeout: 60000 });
  await G(() => { const b = game.view.b; b.foes.forEach((f) => { f.hp = f.max = 9999; f.act = 999; f.big = 999; }); b.allies.forEach((a) => { a.hp = a.max; a.act = 999; }); });
};
const items = () => G(() => ({ ...game.s.items })), fed = () => G(() => game.view.b.foes.map((f) => f.love || 0));
await fight(['kazekomori', 'karebaku', 'kazekomori']); await shot('battle'); ok(await p.locator('.foe .fav').count() === 3, '名ふだに、それぞれの大好物が出る'); ok(!(await cut()).length, '戦闘: 文字切れなし ' + await cut());
await p.locator('#bItem').click(); await idle(400); await shot('bag'); ok(await p.locator('.row.love').count() === 2, '持ちものの中で、いまの相手の大好物に印がつく'); ok(await p.locator('.row').first().evaluate((e) => e.classList.contains('love')), '大好物が上にならぶ');
const row = (n) => p.locator('.row', { hasText: n }); await row('りんごあめ').locator('.gv').click(); await idle(450); await shot('who'); ok(!(await cut()).length, '相手えらび: 文字切れなし ' + await cut());
const box = await p.locator('.mouth').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom, r.width]; })); ok(box.length === 3 && box.every((r, i) => r[1] - r[0] >= (h < 700 ? 48 : 56) && (!i || r[0] - box[i - 1][1] >= 8)), 'カードは高さ56以上（小さい画面は48以上）、すきま8以上 ' + box.map((r) => Math.round(r[1] - r[0])));
ok(await p.locator('.mouth.love').count() === 2 && /左の/.test(await p.locator('.mouth').first().textContent()), '大好物の相手が光り、左・まん中・右が分かる');
ok(await p.locator('.mouth .likes').count() === 3 && /りんごあめ/.test(await p.locator('.mouth').first().locator('.likes').textContent()) && /焼きいも/.test(await p.locator('.mouth').nth(1).locator('.likes').textContent()), 'どの相手にも、大好物の絵と名前が出る');
const tray = await p.locator('.fd').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), e.classList.contains('on')]; })); ok(tray.length === 4 && tray.every((r) => r[0] >= 60 && r[1] >= 50) && tray.filter((r) => r[2]).length === 1, '食べものは 4つの大きなボタン ' + tray.join(' '));
await p.locator('.fd[data-food=imo]').click(); await idle(250); await shot('change'); ok(await G(() => game.view.giving) === 'imo' && await p.locator('.mouth.love').count() === 1 && await p.locator('.mouth').nth(1).evaluate((e) => e.classList.contains('love')), '食べものをかえると、よろこぶ相手がかわる'); await p.locator('.fd[data-food=ringo]').click(); await idle(300); ok(JSON.stringify(await items()) === JSON.stringify({ ...await items(), ringo: 3, imo: 3 }), 'えらびなおしても、へらない');
const t0 = await G(() => game.view.b.time); await idle(500); ok(await G(() => game.view.b.time) === t0, 'えらぶ間は、戦いが止まる');
await p.locator('.mouth').nth(2).click(); await idle(700); await shot('eat'); ok(String(await fed()) === '0,0,1' && (await items()).ringo === 2, '右の1体だけにあげ、1つだけへる ' + await fed());
await idle(900); await p.locator('#bItem').click(); await idle(300); await row('ほくほく焼きいも').locator('.gv').click(); await idle(400); await shot('next'); if (process.argv[6] === 'shot') process.exit(); ok(await p.locator('.mouth').nth(2).isDisabled(), 'あげた相手は「おなかいっぱい」でえらべない');
// 上の画面の敵にふれてあげる
const at = await G(() => { const v = game.view.fspot(1, 0.5).project(game.view.st.cam), r = document.getElementById('top').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }); await p.mouse.click(...at); await idle(300); ok(String(await fed()) === '0,1,1' && (await items()).imo === 2, '上の画面の敵にふれてもあげられる ' + await fed());
await idle(1300); await p.locator('#bItem').click(); await idle(300); await row('にぼしせんべい').locator('.gv').click(); await idle(400); await p.locator('#bag .head button').click(); await idle(200); ok(await p.locator('.row').count() > 3, '「もどる」で持ちものへ'); await row('にぼしせんべい').locator('.gv').click(); await idle(300); await G(() => { game.view.give('niboshi'); document.querySelector('.mouth').click(); }); ok(!(await fed())[0], 'ひらいた直後の2度おしは数えない'); await idle(350); await p.locator('.mouth').first().click(); await idle(200); ok(String(await fed()) === '0.35,1,1', '好物でなくても、えらんだ1体にあげられる ' + await fed());
await idle(1200); await p.locator('#bItem').click(); await idle(300); ok(await row('りんごあめ').locator('.gv').isDisabled(), 'みんな食べたあとは、あげられない'); await row('よもぎだんご').getByText('つかう').waitFor(); await p.locator('#bag .head button').click(); await idle(200);
// これまでの操作
const rot = await G(() => game.view.b.rot); await p.locator('#turnR').click(); ok(await G(() => game.view.b.rot) !== rot, 'そのあとも、輪が回る'); await p.mouse.click(...at); ok(await G(() => game.view.b.foes.indexOf(game.view.b.foe)) === 1, 'そのあとも、敵にふれてねらえる');
ok(!errs.length, 'エラーなし ' + errs.join(' / ')); await br.close(); await sv.close(); process.exit();
