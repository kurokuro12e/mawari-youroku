// 390×844 で実際に操作して通しで確かめ、画面を撮る。node tools/play.mjs 出力先 [倍率]
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = await preview({ preview: { port: 5611 }, logLevel: 'error' });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(scale), hasTouch: true, isMobile: true });
const p = await ctx.newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 500)));
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const G = (f, a) => p.evaluate(f, a);
const idle = (ms) => p.waitForTimeout(ms);
const tap = (t) => p.getByRole('button', { name: t, exact: true }).click();
async function talkThrough() { for (let i = 0; i < 40 && await p.locator('#talk').isVisible(); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await idle(70); if (await p.locator('.choices').isVisible()) return; } }
async function meet(id, dx = 0.2, dz = 1.4) { await G(([i, x, z]) => { const n = game.npcs.find((q) => q.d.id === i); game.go(n.d.x + x, n.d.z + z, Math.PI); }, [id, dx, dz]); await p.waitForFunction(() => !document.getElementById('act').disabled); }
async function begin(id = 'トモリ') { await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.locator('.pick', { hasText: id }).click(); await p.locator('.go').click(); await p.getByRole('button', { name: 'いっしょに行く' }).click(); for (let i = 0; i < 40 && await p.evaluate(() => game.mode === 'pick'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(90); } await p.waitForFunction(() => game.mode === 'walk'); }
await p.goto('http://localhost:5611/');
await p.waitForFunction('window.game?.ready', null, { timeout: 90000 });
await idle(700); await shot('game-title');
await begin(); await G(() => game.foes.calm(1e9));   // 戦闘は tools/battle.mjs で確かめる
 await idle(900); await shot('game-town');
// スティックを指で動かす
const st = await p.locator('#stick').boundingBox(), cx = st.x + st.width / 2, cy = st.y + st.height / 2;
const z0 = await G(() => game.hero.p.z);
await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 14, cy - 44, { steps: 3 }); await idle(1500); await shot('game-walk'); await p.mouse.up();
ok(await G(() => game.hero.p.z) < z0 - 1, 'スティックで歩ける');
await meet('elder'); await tap('はなす'); await idle(1500); await shot('game-talk');
await talkThrough(); await idle(200); await shot('game-quest'); await tap('引き受ける'); await talkThrough();
ok(await G(() => game.s.quest.orbs.step) === 1, 'クエストを引き受けた');
await meet('shop'); await tap('はなす'); await talkThrough(); await idle(400);
await p.getByRole('button', { name: /きずぐすり/ }).click(); await idle(300); await shot('game-shop'); await tap('店を出る');
ok(await G(() => game.s.gold) === 48, '買い物でお金が減る');
await G(() => { game.s.party.hp.tomori = 0.3; }); await meet('inn'); await tap('はなす'); await talkThrough(); await idle(200); await shot('game-inn'); await tap('とまる'); await p.waitForFunction(() => game.mode === 'walk');
ok(await G(() => Object.values(game.s.party.hp).every((v) => v === 1) && game.s.gold === 40), '宿屋で回復');
await G(() => game.go(0.4, -21.5)); await idle(900); await shot('game-field');
await G(() => game.go(-1.5, -43.5)); await idle(900); await shot('game-bridge');
await G(() => game.go(18.4, -36.6, 2.2)); await idle(1200); await shot('game-flower');
await G(() => game.go(4.6, -73.5)); await idle(900); await shot('game-tower');
for (const [x, z] of [[23, -40], [-24, -63], [8.5, -84]]) { await G(([a, c]) => game.go(a + 0.3, c + 0.3), [x, z]); await idle(350); }
ok(await G(() => game.s.quest.orbs.got.length) === 3, '玉を三つ拾った');
await p.locator('#menu').click(); await idle(200); await shot('game-keys'); await tap('やくそく'); await idle(150); await shot('game-menu'); await tap('とじる');
const g0 = await G(() => game.s.gold);
await meet('elder'); await tap('はなす'); await idle(100); await talkThrough();
for (let i = 0; i < 60 && await G(() => game.mode !== 'walk'); i++) { if (/もどった/.test(await p.locator('#line').textContent())) { await idle(900); await shot('game-clear'); } await p.locator('#talk').dispatchEvent('pointerdown').catch(() => {}); await idle(i < 14 ? 220 : 90); }
ok(await G(() => game.s.gold) === g0 + 120, '報酬は120G');
await meet('elder'); await tap('はなす'); await talkThrough(); await p.locator('.choices').waitFor(); await tap('したくする'); await talkThrough(); await p.waitForFunction(() => game.mode === 'walk');
ok(await G(() => game.s.gold) === g0 + 120, 'もう一度話しても二重にもらえない');
// 橋以外では川を渡れない・建物に入れない
ok(await G(() => { const q = { x: 12, z: -44 }; for (let i = 0; i < 200; i++) { q.z -= 0.08; game.world.resolve(q); } return q.z > -51; }), '川は橋でしか渡れない');
ok(await G(() => { const q = { x: -1.5, z: -44 }; for (let i = 0; i < 200; i++) { q.z -= 0.08; game.world.resolve(q); } return q.z < -58; }), '橋は渡れる');
// 記録: 読み直して続きから。壊しても復旧する
await p.reload(); await p.waitForFunction('window.game?.ready', null, { timeout: 90000 }); await idle(300); await tap('つづきから');
ok(await G(() => game.s.quest.orbs.claimed && game.s.items.udewa === 1), 'つづきから再開');
await G(() => { window.game = null; localStorage.setItem('mawari.save', 'こわれた'); });
await p.evaluate(() => { document.addEventListener('visibilitychange', (e) => e.stopImmediatePropagation(), true); addEventListener('pagehide', (e) => e.stopImmediatePropagation(), true); });
const p2 = await ctx.newPage(); await p2.goto('http://localhost:5611/'); await p2.waitForFunction('window.game?.ready', null, { timeout: 90000 }); await p2.waitForTimeout(400);
ok(/復旧/.test(await p2.locator('#toast').textContent()), '壊れた記録をバックアップから復旧し、画面で知らせる');
const info = await p2.evaluate(() => { game.renderer.info.autoReset = true; return { ...game.renderer.info.render }; });
console.log('描画', JSON.stringify(info));
ok(!errs.length, `エラーなし ${errs.slice(0, 3).join(' | ')}`);
await b.close(); await srv.close();
