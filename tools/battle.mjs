// 戦闘を指の操作で通しで確かめ、画面を撮る。node tools/battle.mjs 出力先 [倍率] [幅x高さ]
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '1', wh = '390x844'] = process.argv.slice(2), [width, height] = wh.split('x').map(Number), port = 5620 + (width % 7);
const srv = await preview({ preview: { port }, logLevel: 'error' });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width, height }, deviceScaleFactor: +scale, hasTouch: true, isMobile: true })).newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
const G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}/battle-${n}.png` });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const cut = () => G(() => [...document.querySelectorAll('#bottom button, #bhud button, #warn span, #warn b, .tag, .fcard, .foe')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (e.scrollWidth > e.clientWidth + 1 || r.left < -1 || r.right > innerWidth + 1); }).map((e) => e.id + e.className + e.textContent));
async function begin(id = 'トモリ') { await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.locator('.pick', { hasText: id }).click(); await p.locator('.go').click(); await p.getByRole('button', { name: 'いっしょに行く' }).click(); for (let i = 0; i < 40 && await p.evaluate(() => game.mode === 'pick'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(90); } await p.waitForFunction(() => game.mode === 'walk'); }
await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.game?.ready', null, { timeout: 60000 });
await begin(); await G(() => { game.s.quest.orbs.step = 1; game.s.items.kizu = 2; });
await G(() => { game.go(9.5, -25, Math.PI); game.foes.list[0].p = { x: 9.4, z: -29.6 }; game.foes.list[0].goal = null; game.foes.list[0].wait = 9; }); await idle(900); await shot('field');
ok(await G(() => game.train.list.filter((y) => y.obj.visible).length) === 6, '仲間6体がついてくる');
// 歩いて触れる（背後から）
await G(() => { const f = game.foes.list[0]; f.calm = 0; f.rot = Math.PI; f.y.obj.rotation.y = Math.PI; f.goal = null; f.wait = 99; f.p = { x: 9.5, z: -28.2 }; game.go(9.5, -26.2, Math.PI); });
await p.keyboard.down('ArrowUp'); await p.waitForFunction(() => game.mode === 'battle', null, { timeout: 15000 }); await p.keyboard.up('ArrowUp');
ok(await G(() => game.view.b.foes[0].stun > 0), '触れると戦闘、背後からは先手');
for (let i = 0; i < 40; i++) { if (await G(() => { const d = game.stage.doors[game.view.b.at(1).id]; return d.on && d.u > 0.45; })) break; await idle(30); } await shot('door'); await p.waitForFunction(() => game.view.time > 3.2); await shot('main'); ok(await G(() => document.querySelectorAll('.slot').length === 6 && game.view.b.allies.every((a) => a.id in game.stage.allies) && game.hero.obj.parent !== game.stage.scene), '輪も戦場も妖だけ。主人公は映らない'); ok(!(await cut()).length, '文字切れなし ' + await cut());
// 輪をなぞる: 上から右へ約60度 = 時計回りに1マス
const r0 = await G(() => game.view.b.rot), c = await G(() => { const v = game.view, r = v.root.getBoundingClientRect(); return { x: r.left + v.cx, y: r.top + v.cy, R: v.R }; });
const pt = (a) => [c.x + Math.cos(a * Math.PI / 180) * c.R, c.y + Math.sin(a * Math.PI / 180) * c.R];
await p.mouse.move(...pt(-90)); await p.mouse.down(); for (let a = -85; a <= -30; a += 5) await p.mouse.move(...pt(a)); await p.mouse.up();
ok(await G(() => game.view.b.rot) === r0 + 1, 'なぞって1マス回る');
await p.locator('#turnL').click(); ok(await G(() => game.view.b.rot) === r0, '中央のボタンで戻る');
const force = (kind, x = {}) => G(([k, o]) => { const f = game.view.b.foes[0]; f.stun = 0; f.wind = { kind: k, t: 60, max: 60, spun: 0, ...o }; }, [kind, x]);
await force('lock', { unit: 0 }); await idle(500); await shot('lock'); ok(!(await cut()).length, '予告の文字切れなし ' + await cut());
await force('slam', { slot: 1 }); await idle(500); await shot('slam');
await G(() => { game.view.b.foes[0].wind = null; game.view.b.foes[0].stun = 9; game.view.b.allies.forEach((a, i) => (a.gauge = [100, 100, 60, 40, 100, 20][i])); }); await idle(450); await shot('ready'); ok(await G(() => document.querySelectorAll('.slot.ready').length) === 3 && !(await cut()).length, 'わざOKの表示 ' + await cut()); await G(() => game.view.b.allies.forEach((a) => (a.gauge = 0)));
await force('fog'); for (let i = 0; i < 3; i++) await p.locator('#turnR').click(); ok(await G(() => !game.view.b.foes[0].wind), '3回まわすと霧が消える');
await G(() => { const b = game.view.b; b.foes[0].big = 99; b.allies[1].hp = 9; b.allies[0].curse = true; }); await p.locator('#bHarai').click(); ok(await G(() => !game.view.b.allies[0].curse), 'おはらい');
await p.locator('#bItem').click(); await idle(150); await shot('item'); await p.getByRole('button', { name: 'つかう' }).first().click(); ok(await G(() => game.s.items.kizu) === 1, '道具を使うと減る');
await G(() => { game.view.b.allies[0].gauge = 100; }); await idle(200); await p.locator('#bWaza').click(); const pad = p.locator('.pad'); for (let i = 0; i < 8; i++) await pad.dispatchEvent('pointerdown'); await idle(120); await shot('mash'); for (let i = 0; i < 6; i++) await pad.dispatchEvent('pointerdown'); await p.waitForFunction(() => document.getElementById('quiz').hidden); await idle(180); await shot('waza');
ok(await G(() => game.view.b.allies[0].gauge) < 60, '必殺技でゲージを使う');
await G(() => { game.view.b.allies.forEach((a) => (a.gauge = a.id === 'fuwari' ? 100 : 0)); }); await p.locator('#bWaza').click(); await idle(450); await shot('timing'); await p.locator('.pad').dispatchEvent('pointerdown'); await p.waitForFunction(() => document.getElementById('quiz').hidden);
const g0 = await G(() => game.s.gold); await G(() => { game.s.party.met.dotema = 2; game.view.b.foes[0].hp = 1; }); await p.waitForFunction(() => !document.getElementById('talk').hidden, null, { timeout: 20000 }); await idle(1200); await shot('win');
for (let i = 0; i < 30 && await G(() => game.mode === 'battle'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); if (/もらった/.test(await p.locator('#line').textContent())) await shot('friend'); await idle(120); } await p.waitForFunction(() => game.mode === 'walk');
ok(await G(() => game.s.party.hp.dotema) === 1, '新しい仲間から鍵をもらう');
await p.locator('#menu').click(); await p.getByRole('button', { name: 'どての鍵' }).click(); await idle(150); await shot('collection'); await p.getByRole('button', { name: '輪に通す' }).click(); await idle(150); await shot('keys'); ok(!(await cut()).length, '鍵の画面の文字切れなし ' + await cut()); await p.getByRole('button', { name: 'はらぺこの鍵' }).click(); ok(await G(() => game.s.party.order[2]) === 'dotema', '輪の鍵を入れかえる'); await p.getByRole('button', { name: 'とじる' }).click();
ok(await G(() => game.s.gold) === g0 + 9 && await G(() => game.s.wins) === 1, '勝つとゴールドと経験、野へもどる');
ok(await G(() => game.foes.list[0].dead > 0 && game.hero.obj.parent === game.train.list[0].obj.parent), 'たおした妖は野から消える');
// 2体と、敗北
await G(() => { const f = game.foes.list.find((q) => q.d.foes.length > 1); game.fight(f, false); }); await p.waitForFunction(() => game.mode === 'battle'); await idle(2600); await shot('two'); await p.locator('#bAim').click(); ok(await G(() => game.view.b.target) === 1, 'ねらいを変える');
await G(() => { game.view.b.allies.forEach((a, i) => i && game.view.b.hurt(a, 999)); game.view.b.hurt(game.view.b.allies[0], 999); }); await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 15000 }); await idle(400);
ok(await G(() => game.s.party.hp.tomori === 1 && game.hero.p.z > -5), '負けると里へもどる'); await shot('lose');
await G(() => { game.fight(game.foes.list[2], false); }); await p.waitForFunction(() => game.mode === 'battle'); await idle(900); await G(() => { Math.random = () => 0.1; }); await p.locator('#flee').click(); await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 9000 }); ok(true, '逃げられる');
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3).join(' | ')); await br.close(); await srv.close();
