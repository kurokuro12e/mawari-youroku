// 390×844 で実際に操作して章ボスを通しで確かめ、画面を撮る。node tools/boss.mjs 出力先 [倍率]
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = await preview({ preview: { port: 5633 }, logLevel: 'error' });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(scale), hasTouch: true, isMobile: true });
const p = await ctx.newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 500)));
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const G = (f, a) => p.evaluate(f, a);
const idle = (ms) => p.waitForTimeout(ms);
const tap = (t) => p.getByRole('button', { name: t, exact: true }).click();
async function talkThrough() { let seen = false; for (let i = 0; i < 40 && await p.locator('#talk').isVisible(); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await idle(70); if (await p.locator('.choices').isVisible()) return; } }
async function meet(id, dx = 0.2, dz = 1.4) { await G(([i, x, z]) => { const n = game.npcs.find((q) => q.d.id === i); game.go(n.d.x + x, n.d.z + z, Math.PI); }, [id, dx, dz]); await p.waitForFunction(() => !document.getElementById('act').disabled); }
async function begin(id = 'トモリ') { await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.locator('.pick', { hasText: id }).click(); await p.locator('.go').click(); await p.getByRole('button', { name: 'いっしょに行く' }).click(); for (let i = 0; i < 40 && await p.evaluate(() => game.mode === 'pick'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(90); } await p.waitForFunction(() => game.mode === 'walk'); }
await p.goto('http://localhost:5633/');
await p.waitForFunction('window.game?.ready', null, { timeout: 90000 });
await begin(); await G(() => { game.foes.calm(1e9); const q = game.s.quest.orbs; q.step = 2; q.claimed = true; q.got = ['hana', 'mori', 'tou']; });   // 玉さがしのあとから
// 章ボス: 引き受けると塔のふもとに現れ、触れるといどむか選べる
ok(await G(() => game.s.quest.nushi.step === 0 && !game.foes.boss), '引き受けるまでヌシは出ない');
await meet('elder'); await tap('はなす'); await talkThrough(); await p.locator('.choices').waitFor(); await tap('引き受ける'); await talkThrough(); await p.waitForFunction(() => game.mode === 'walk');
await G(() => { game.go(2.3, -76.5); game.foes.calm(60); game.foes.list.at(-1).calm = 0; }); await idle(900); await shot('boss-field');
await G(() => game.go(2, -81.6)); await p.waitForFunction(() => !document.getElementById('talk').hidden); await talkThrough(); await p.locator('.choices').waitFor(); await shot('boss-ask'); await tap('ひきかえす'); await p.waitForFunction(() => game.mode === 'walk'); ok(await G(() => game.hero.p.z > -79.5), '戦わずに引き返せる'); await idle(1300);
await G(() => game.go(2, -81.6)); await p.waitForFunction(() => !document.getElementById('talk').hidden); await talkThrough(); await p.locator('.choices').waitFor(); await tap('いどむ'); await p.waitForFunction(() => game.mode === 'battle'); await p.waitForFunction(() => game.view.time > 3.2); await shot('boss-main');
await G(() => { const f = game.view.b.foes[0]; f.wind = { kind: 'gale', t: 60, max: 60, spun: 0, need: 138 }; }); await idle(900); await shot('boss-gale'); ok(await G(() => [...document.querySelectorAll('#warn span, #warn b')].every((e) => e.scrollWidth <= e.clientWidth + 1)), '予告の文字切れなし');
await G(() => { const b = game.view.b; b.hit(b.foes[0], 138, b.allies[0], true); }); ok(await G(() => game.view.b.foes[0].stun > 0 && !game.view.b.foes[0].wind), '吸いこみをわざで止める'); await idle(500); await shot('boss-stun');
const b0 = await G(() => game.s.gold); await G(() => { const b = game.view.b; b.foes[0].hp = 1; b.hit(b.foes[0], 5, b.allies[0]); }); await p.waitForFunction(() => !document.getElementById('talk').hidden, null, { timeout: 20000 });
let seen = false; for (let i = 0; i < 40 && await G(() => game.mode === 'battle'); i++) { if (!seen && /おしまい/.test(await p.locator('#line').textContent()) && (seen = true)) await shot('boss-end'); await p.locator('#talk').dispatchEvent('pointerdown').catch(() => {}); await idle(110); } await p.waitForFunction(() => game.mode === 'walk');
ok(await G(() => game.s.gold) === b0 + 300 && await G(() => game.s.quest.nushi.claimed && game.s.items.soyokaze === 1 && !game.foes.boss), '章ボスの報酬は一度だけ、ヌシは消える');
ok(!errs.length, `エラーなし ${errs.slice(0, 3).join(' | ')}`);
await b.close(); await srv.close();
