// 390×844 で実際に操作して最初の相棒えらびと、3体の戦闘での後ろ姿を確かめ、画面を撮る。node tools/starters.mjs 出力先 [倍率]
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '1', wh = '390x844'] = process.argv.slice(2), [width, height] = wh.split('x').map(Number), port = 5644 + width % 7;
mkdirSync(out, { recursive: true });
const srv = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { port }, logLevel: 'error' });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: Number(scale), hasTouch: true, isMobile: true });
const p = await ctx.newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 500)));
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const G = (f, a) => p.evaluate(f, a);
const idle = (ms) => p.waitForTimeout(ms);
const tap2 = (q) => p.locator(q).click();
const tap = (t) => p.getByRole('button', { name: t, exact: true }).click();
async function talkThrough() { let seen = false; for (let i = 0; i < 40 && await p.locator('#talk').isVisible(); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await idle(70); if (await p.locator('.choices').isVisible()) return; } }
async function meet(id, dx = 0.2, dz = 1.4) { await G(([i, x, z]) => { const n = game.npcs.find((q) => q.d.id === i); game.go(n.d.x + x, n.d.z + z, Math.PI); }, [id, dx, dz]); await p.waitForFunction(() => !document.getElementById('act').disabled); }
const cut = () => G(() => [...document.querySelectorAll('#bottom button, #bottom p, #bottom small, #pickhead')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (e.scrollWidth > e.clientWidth + 1 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight); }).map((e) => e.className + e.textContent));
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 60000 });
await tap('冒険をはじめる'); await tap('男の子'); await tap('この子にする'); await tap('この名前でいく'); await p.waitForFunction(() => game.mode === 'walk'); await G(() => { game.s.lesson = 1; });   // れんしゅうは tools/lesson.mjs で見る
ok(await G(() => game.s.partner === null && !Object.keys(game.s.party.hp).length), 'はじめは、仲間が誰もいない');
await G(() => { const f = game.foes.list[0]; game.go(f.p.x, f.p.z); }); await idle(900); ok(await G(() => game.mode === 'walk'), '仲間がいない間は、妖にふれても戦いにならない');
await tap2('#menu'); await idle(300); await shot('none-team'); ok(/まだ仲間がいない/.test(await p.locator('#sheet').textContent()), '編成は空の表示'); await tap('とじる');
await meet('elder'); await tap('はなす'); await idle(1300); await shot('elder-talk'); for (let i = 0; i < 40 && !await p.locator('.picks').isVisible(); i++) { if (await p.locator('#talk').isVisible()) await p.locator('#talk').dispatchEvent('pointerdown'); await idle(90); } await p.locator('.picks').waitFor(); await idle(900); await shot('pick-0'); ok(await p.locator('.pick').count() === 3 && await p.locator('.go').isDisabled(), '3体が並び、選ぶまで決められない'); ok(!(await cut()).length, '文字切れなし ' + await cut());
for (const [n, id] of [['チョウチコ', 'chochiko'], ['ハニウサ', 'haniusa'], ['カサクラ', 'kasakura']]) { await p.locator('.pick', { hasText: n }).click(); await idle(1300); await shot('pick-' + id); ok(!(await cut()).length, n + ' 文字切れなし ' + await cut()); }
await p.locator('.go').click(); await tap('もうすこし見る'); ok(await p.locator('.picks').isVisible(), '決める前にもどれる');
await p.locator('.pick', { hasText: 'カサクラ' }).click(); await p.locator('.go').click(); await tap('いっしょに行く'); await p.waitForFunction(() => !document.getElementById('talk').hidden); await idle(900); await shot('pick-key');
for (let i = 0; i < 60 && !await p.locator('.choices').isVisible(); i++) { if (await p.locator('#talk').isVisible()) await p.locator('#talk').dispatchEvent('pointerdown').catch(() => {}); await idle(90); } await idle(500); await shot('elder-quest'); await tap('引き受ける'); await talkThrough(); await p.waitForFunction(() => game.mode === 'walk'); await idle(500); await shot('pick-walk');
ok(await G(() => game.s.partner === 'kasakura' && game.s.party.order[1] === 'kasakura' && Object.keys(game.s.party.hp).length === 1 && game.s.quest.orbs.step === 1), '選んだ1体だけが仲間になり、玉さがしが始まる');
await p.locator('#menu').click(); await idle(900); await shot('one-team'); await tap('いちらん'); await idle(900); await shot('one-list'); await tap('とじる');
for (const id of ['chochiko', 'haniusa', 'kasakura']) {                          // 後ろ姿は、相棒を入れかえて撮る
  await G((k) => { const o = game.s.party; delete o.hp[game.s.partner]; o.hp[k] = 1; o.order[1] = k; game.s.partner = k; game.foes.list[0].dead = 0; game.fight(game.foes.list[0], false); }, id);
  await p.waitForFunction(() => game.mode === 'battle'); await p.waitForFunction(() => game.view.time > 3); await G(() => { const b = game.view.b; b.foes[0].stun = 99; b.allies.forEach((a) => (a.act = 99)); }); await idle(1100); await shot('back-' + id);
  await G(() => game.view.b.end('flee')); await p.waitForFunction(() => game.mode === 'walk'); await idle(150);
}
// ひとりだけの戦い → 心が通う寸前まで勝ってあれば、仲間になる
await G(() => { const o = game.s.party; o.hp = { kasakura: 1 }; o.met.karebaku = 99; o.order = [null, 'kasakura', null, null, null, null]; game.s.partner = 'kasakura'; const f = game.foes.list.find((q) => q.d.kind === 'karebaku'); f.dead = 0; game.fight(f, false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 3); await shot('one-battle'); await p.locator('#bWaza').click(); await idle(300); await shot('one-waza'); await tap('やめる');
await p.locator('#turnR').click(); await p.locator('#turnL').click(); await G(() => { const b = game.view.b; b.foes[0].hp = 1; b.hit(b.foes[0], 5, b.allies[1]); }); for (let i = 0; i < 150 && await G(() => game.mode === 'battle'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await idle(110); } await p.waitForFunction(() => game.mode === 'walk');
ok(await G(() => game.s.party.order.filter(Boolean).length === 2 && game.s.party.hp.karebaku === 1), '勝つと仲間がふえ、あいた枠に入る');
ok(!errs.length, `エラーなし ${errs.slice(0, 3).join(' | ')}`);
await b.close(); await srv.close();
