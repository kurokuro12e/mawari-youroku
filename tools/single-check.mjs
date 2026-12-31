// 1ファイル版を、通信を切った状態でファイルとして直接開き、通しで確かめる。node tools/single-check.mjs [出力先]
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2];
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, offline: true }), p = await cx.newPage(), errs = [], net = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300))); p.on('request', (r) => /^https?:/.test(r.url()) && net.push(r.url()));
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), open = async () => { const t = Date.now(); await p.goto(pathToFileURL('play/mawari-youroku.html').href); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 60000 }); return Date.now() - t; };
console.log('起動', await open(), 'ms（この機械での値。スマホの値ではない）'); if (out) await p.screenshot({ path: `${out}/single-title.png` });
await p.getByRole('button', { name: '冒険をはじめる' }).tap(); await p.getByRole('button', { name: 'この名前でいく' }).tap(); await p.waitForFunction(() => game.mode === 'walk'); await G(() => game.go(-7, 6.6)); await p.waitForFunction(() => !document.getElementById('act').disabled); await p.locator('#act').tap();
const next = async (q) => { for (let i = 0; i < 80 && !await p.locator(q).isVisible(); i++) { if (await p.locator('#talk').isVisible()) await p.locator('#talk').dispatchEvent('pointerdown').catch(() => {}); await p.waitForTimeout(90); } };
await next('.picks'); await p.locator('.pick', { hasText: 'ハニウサ' }).tap(); await p.locator('.go').tap(); await p.getByRole('button', { name: 'いっしょに行く' }).tap(); await next('.choices'); await p.getByRole('button', { name: '引き受ける' }).tap(); for (let i = 0; i < 80 && await G(() => game.mode !== 'walk'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(90); }
await p.waitForFunction(() => game.mode === 'walk'); ok(await G(() => game.s.partner === 'haniusa'), '長老から相棒を選ぶ'); ok(await G(() => document.fonts.check('700 16px Mawari')), '文字の形も中に入っている');
const z = await G(() => ({ ...game.hero.p })), k = await p.locator('#stick').boundingBox(); await p.mouse.move(k.x + k.width / 2, k.y + k.height / 2); await p.mouse.down(); await p.mouse.move(k.x + k.width / 2, k.y + k.height / 2 - 45, { steps: 4 }); await p.waitForTimeout(700); await p.mouse.up();
ok(await G((a) => Math.hypot(game.hero.p.x - a.x, game.hero.p.z - a.z) > 0.5, z), 'スティックで歩ける');
const d = await p.locator('#dash').boundingBox(); await p.keyboard.down('ArrowDown'); await p.mouse.move(d.x + 40, d.y + 40); await p.mouse.down(); await p.waitForTimeout(600); ok(await G(() => game.hero.speed > 6.5), 'ダッシュで走れる'); await p.mouse.up(); await p.keyboard.up('ArrowDown');
await G(() => { game.fight(game.foes.list[0], false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 3); await p.waitForFunction(() => game.musicState().playing === 'started', null, { timeout: 20000 }); ok(true, '戦闘の曲が鳴る');
const r = await G(() => game.view.b.rot); await p.locator('#turnR').tap(); ok(await G(() => game.view.b.rot) === r + 1, '戦闘で輪が回る');
await G(() => { game.view.b.foes[0].hp = 1; }); for (let i = 0; i < 200 && await G(() => game.mode === 'battle'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(100); } const g = await G(() => game.s.gold); ok(g > 60, '勝って報酬をもらう');
await open(); await p.getByRole('button', { name: 'つづきから' }).tap(); await p.getByRole('button', { name: 'けってい' }).tap(); await p.waitForFunction(() => game.mode === 'walk'); ok(await G(() => game.s.gold) === g, '閉じて開き直しても、つづきから遊べる');
ok(!net.length, '通信なし ' + net.slice(0, 2)); ok(!errs.length, 'エラーなし ' + errs.slice(0, 3).join(' | ')); await br.close();
