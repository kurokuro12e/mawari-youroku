// 戦闘を指の操作で通しで確かめ、画面を撮る。node tools/battle.mjs 出力先 [倍率] [幅x高さ]
import { begin as start } from './begin.mjs';
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '1', wh = '390x844'] = process.argv.slice(2), [width, height] = wh.split('x').map(Number), port = 5620 + (width % 7);
const srv = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { port }, logLevel: 'error' });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width, height }, deviceScaleFactor: +scale, hasTouch: true, isMobile: true })).newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
const G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}/battle-${n}.png` });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const cut = () => G(() => [...document.querySelectorAll('#bottom button, #bhud button, #warn span, #warn b, .tag, .fcard, .foe')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (e.scrollWidth > e.clientWidth + 1 || (e.classList.contains('who') && e.scrollHeight > e.clientHeight + 1) || r.left < -1 || r.right > innerWidth + 1); }).map((e) => e.id + e.className + e.textContent));
const begin = () => start(p);
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 60000 });
await begin(); await G(() => { game.s.quest.orbs.step = 1; game.s.items.kizu = 2; });
await G(() => { game.go(9.5, -25, Math.PI); game.foes.list[0].p = { x: 9.4, z: -29.6 }; game.foes.list[0].goal = null; game.foes.list[0].wait = 9; }); await idle(900); await shot('field');
ok(await G(() => !game.train), '野を歩くのは主人公だけ');
// 歩いて触れる（背後から）
await G(() => { const f = game.foes.list[0]; f.calm = 0; f.rot = Math.PI; f.y.obj.rotation.y = Math.PI; f.goal = null; f.wait = 99; f.p = { x: 9.5, z: -28.2 }; game.go(9.5, -26.2, Math.PI); });
await p.keyboard.down('ArrowUp'); await p.waitForFunction(() => game.mode === 'battle', null, { timeout: 15000 }); await p.keyboard.up('ArrowUp');
ok(await G(() => game.view.b.foes[0].stun > 0), '触れると戦闘、背後からは先手');
for (let i = 0; i < 40; i++) { if (await G(() => { const d = game.stage.doors[game.view.b.at(1).id]; return d.on && d.u > 0.45; })) break; await idle(30); } await shot('door'); await p.waitForFunction(() => game.view.time > 3.2); await shot('main'); ok(await G(() => document.querySelectorAll('.slot').length === 6 && game.view.b.allies.every((a) => a.id in game.stage.allies) && game.hero.obj.parent !== game.stage.scene), '輪も戦場も妖だけ。主人公は映らない'); ok(!(await cut()).length, '文字切れなし ' + await cut());
// 輪をなぞる: 上から右へ約60度 = 時計回りに1マス
const r0 = await G(() => game.view.b.rot), c = await G(() => { const v = game.view, r = v.root.getBoundingClientRect(); return { x: r.left + v.cx, y: r.top + v.cy, R: v.R }; });
const pt = (a) => [c.x + Math.cos(a * Math.PI / 180) * c.R, c.y + Math.sin(a * Math.PI / 180) * c.R];
await p.mouse.move(...pt(-90)); await p.mouse.down(); for (let a = -85; a <= -30; a += 5) await p.mouse.move(...pt(a)); await idle(130); await p.mouse.up();
ok(await G(() => game.view.b.rot) === r0 + 1, 'なぞって1マス回る');
await p.locator('#turnL').click(); ok(await G(() => game.view.b.rot) === r0, '中央のボタンで戻る');
const force = (kind, x = {}) => G(([k, o]) => { const f = game.view.b.foes[0]; f.stun = 0; f.wind = { kind: k, t: 60, max: 60, spun: 0, ...o }; }, [kind, x]);
await force('lock', { unit: 0 }); await idle(500); await shot('lock'); ok(!(await cut()).length, '予告の文字切れなし ' + await cut());
await force('fog'); await idle(300); ok(!(await cut()).length, '霧の予告の文字切れなし ' + await cut());
await force('slam', { slot: 1 }); await idle(500); await shot('slam');
await G(() => { game.view.b.foes[0].wind = null; game.view.b.foes[0].stun = 9; game.view.b.allies.forEach((a, i) => (a.gauge = [100, 100, 60, 40, 100, 20][i])); }); await idle(450); await shot('ready'); ok(await G(() => document.querySelectorAll('.slot.ready').length) === 2 && await G(() => document.querySelectorAll('.slot.full').length) === 1 && !(await cut()).length, 'わざOKの表示 ' + await cut()); await G(() => game.view.b.allies.forEach((a) => (a.gauge = 0)));
await force('fog'); for (let i = 0; i < 3; i++) await p.locator('#turnR').click(); ok(await G(() => !game.view.b.foes[0].wind), '3回まわすと霧が消える');
await G(() => { const b = game.view.b; b.foes[0].big = 99; b.allies[1].hp = 9; b.allies[0].curse = true; if (b.isFront(b.allies[0])) b.rotate(3); }); await p.locator('#bSeal').click(); await p.locator('.pad.seal').waitFor(); await p.getByRole('button', { name: 'やめる' }).click(); ok(await G(() => game.view.b.unseal(0)), 'かいふう（くわしくは tune.mjs）');
// アイテム: 道具をえらぶ → 前衛3体から相手をえらぶ
const front = (k) => G((n) => { const a = game.view.b.front[n]; return { name: a.u.name, hp: a.hp, gauge: a.gauge, i: a.i }; }, k), who = (k) => p.locator(`.slot[data-pos="${k}"]`), gray = async (k) => await who(k).getAttribute('aria-disabled') === 'true', said = () => p.locator('#btext').textContent();
await G(() => { const b = game.view.b; b.rotate(-b.rot); b.foes[0].wind = null; b.foes[0].stun = 99; b.foes[0].hp = b.foes[0].max = 999; b.front.forEach((a, i) => { a.act = 99; a.shield = 0; a.hp = [a.max, a.max * 0.3, a.max * 0.6][i]; }); });
await p.locator('#bItem').click(); await idle(150); await shot('item'); await p.getByRole('button', { name: 'つかう' }).first().click(); await idle(150); await shot('item-who');
const wg = (pos) => p.locator('.wgrid button').nth(pos); ok(await wg(0).isDisabled() && await wg(1).isEnabled() && await wg(2).isEnabled() && !(await cut()).length, '道具の相手を、6体の顔から選ぶ（まんたんは押せない） ' + await cut());
ok(/まんたん/.test(await wg(0).innerText()) && await G(() => game.s.items.kizu) === 2, '選べない わけが出て、道具は減らない');
await p.getByRole('button', { name: 'もどる' }).click(); ok(await G(() => game.s.items.kizu) === 2, 'もどると道具は減らない'); await p.getByRole('button', { name: 'つかう' }).first().click();
const h1 = await front(1), h2 = await front(2); { const k = await G(() => game.view.b.front[2].i); await p.locator(`.wgrid button[data-key="${k}"]`).click(); } ok((await front(2)).hp >= h2.hp + 9 && (await front(1)).hp < h1.hp + 3 && await G(() => game.s.items.kizu) === 1, `選んだ${h2.name}だけがかいふくし、道具が1つ減る`); await idle(260); await shot('item-used'); ok(await G(() => [...document.querySelectorAll('.num')].every((e) => /^\+?\d+$/.test(e.textContent))), '回復の数字に小数が出ない');
// わざ: 前衛3体から、だれのわざかをえらぶ
const last = () => G(() => { const b = game.view.b, w = b.waza.bind(b); window.used = []; b.waza = (i, s) => { const r = w(i, s); if (r) window.used.push(b.allies[i].u.name); return r; }; }); await last();
await G(() => { const b = game.view.b; b.allies.forEach((a) => { a.gauge = 30; a.curse = false; }); b.front[1].gauge = b.front[2].gauge = 100; b.allies[4].gauge = 100; }); await idle(200); await p.locator('#bWaza').click(); await idle(150); await shot('waza-who');
ok(await gray(0) && !await gray(1) && !await gray(2) && await gray(3) && !(await cut()).length, 'わざを使う仲間を、輪の枠から選ぶ（たまっていない子は灰色） ' + await cut());
await who(0).click(); ok(/あと\d+%/.test(await said()) && await G(() => document.getElementById('quiz').hidden), 'たまっていない子にふれると理由が出る');
const now = () => G(() => game.view.b.time), moved = async () => { const t = await now(); await idle(500); return await now() - t; }; ok(await moved() > 0.1, 'わざを選んでいる間も、戦いは進む');
await G(() => { game.view.b.front[0].gauge = 100; }); await idle(150); ok(!await gray(0), '選んでいる間にたまると、その場で選べるようになる'); await G(() => { game.view.b.front[0].gauge = 30; });
await p.getByRole('button', { name: 'やめる' }).click(); ok((await front(2)).gauge === 100, 'やめても光は減らない');
const play = async (shotName) => { const pad = p.locator('.pad'), mash = await pad.evaluate((e) => e.classList.contains('mash')); if (shotName) { await idle(mash ? 0 : 450); if (mash) for (let i = 0; i < 8; i++) await pad.dispatchEvent('pointerdown'); await idle(120); await shot(shotName); } for (let i = 0; i < 14 && !await pad.evaluate((e) => e.classList.contains('end')).catch(() => true); i++) await pad.dispatchEvent('pointerdown').catch(() => {}); await p.waitForFunction(() => document.getElementById('quiz').hidden); };
await G(() => { game.view.force = { waza: 'time' }; }); await p.locator('#bWaza').click(); const w2 = await front(2); await who(2).click(); await play(); await p.waitForFunction(() => window.used.length); await idle(120); await shot('waza');
ok((await G(() => window.used.join())) === w2.name && (await front(2)).gauge < 60 && (await front(1)).gauge === 100, `選んだ${w2.name}のわざだけが出る`);
// 打っている間も敵・味方が動く。たおれたら中断、勝ったら閉じる
const mashUp = () => G(() => { game.view.force = { waza: 'mash' }; const b = game.view.b, f = b.foes[0]; b.allies.forEach((a) => { a.gauge = 0; a.curse = a.down = false; a.hp = a.max; }); const a = b.allies.find((x) => x.u.waza.game === 'mash'); while (b.slotOf(a.i) !== 1) b.rotate(1); a.gauge = 100; f.f = { ...f.f, curse: 0 }; f.stun = 0; f.wind = null; f.big = 99; f.act = 0.3; b.front.forEach((x) => { x.act = 0.3; }); return a.i; });
const mi = await mashUp(); await idle(600); await p.locator('#bWaza').click(); await who(1).click(); const s0 = await G(() => { const b = game.view.b; window.log = []; const q = b.push.bind(b); b.push = (t, d) => { window.log.push(t); q(t, d); }; b.foes[0].act = 0.3; b.front.forEach((x) => { x.act = 0.3; }); return b.time; }); await p.waitForFunction(() => window.log.includes('attack') && window.log.includes('bite'), null, { timeout: 9000 }).catch(() => {}); await shot('waza-live');
ok(await G(() => !document.getElementById('quiz').hidden && window.log.includes('attack') && window.log.includes('bite')) && await now() > s0, 'わざを打っている間も、敵と味方が攻撃しあう');
await G((i) => { const b = game.view.b; b.hurt(b.allies[i], 9999); }, mi); await p.waitForFunction(() => document.getElementById('quiz').hidden, null, { timeout: 2000 }); ok(!(await G(() => window.log.includes('waza'))) && /出せなかった/.test(await p.locator('#btext').textContent()), '打つ前にたおれると中断し、理由を知らせる');
const it = await (async () => { await p.locator('#bItem').click(); const m = await moved(); await p.getByRole('button', { name: 'とじる' }).click(); return m; })(); ok(it === 0, 'アイテムを選んでいる間は止まる');
await G(() => { const b = game.view.b; b.allies.forEach((a) => { a.down = false; a.hp = a.max; }); b.foes[0].stun = 99; });
const rear = await G(() => { const b = game.view.b; b.allies[4].gauge = 100; return b.can(4); }); ok(!rear, '後ろの仲間は、前に回すまで使えない');
for (const [g, n] of [['mash', 'mash'], ['time', 'timing']]) { await G((k) => { game.view.force = { waza: k }; const b = game.view.b; b.allies.forEach((a) => { a.gauge = 0; }); const a = b.allies.find((x) => x.u.waza.game === k); a.down = a.curse = false; while (b.slotOf(a.i) !== 1) b.rotate(1); a.gauge = 100; }, g); await idle(300); await p.locator('#bWaza').click(); await who(1).click(); await play(n); }
await G(() => { const f = game.view.b.foes[0]; f.stun = 0; f.big = 99; });
const g0 = await G(() => game.s.gold); await mashUp(); await p.locator('#bWaza').click(); await who(1).click(); await G(() => { const b = game.view.b; game.s.party.met.haniusa = 99; game.foes.list[0].d.foes = ['haniusa']; b.foes[0].hp = 1; b.front.forEach((x) => { x.act = 0.2; }); }); await p.waitForFunction(() => game.view.b?.result === 'win' && document.getElementById('quiz').hidden, null, { timeout: 6000 }); ok(true, 'わざを打っている間に勝つと、そのまま勝ちになる'); await p.locator('#result').waitFor(); await idle(1500); await shot('win'); ok(await G(() => { const e = document.getElementById('result'); return /\+12/.test(e.textContent) && e.lastChild.getBoundingClientRect().bottom <= innerHeight && e.querySelector('h2').getBoundingClientRect().top >= 0; }), '勝ったあとの1画面に、ゴールドとけいけん'); await p.locator('#result').click();
for (let i = 0; i < 30 && await G(() => game.mode === 'battle'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); if (/もらった/.test(await p.locator('#line').textContent())) await shot('friend'); await idle(120); } await p.waitForFunction(() => game.mode === 'walk');
ok(await G(() => game.s.party.hp.haniusa) === 1, '新しい仲間から鍵をもらう');
await p.locator('#menu').click(); await p.locator('.tres[data-id=haniusa]').click(); await p.locator('.thub button').click(); await p.locator('.tslot[data-id=karebaku]').click(); ok(await G(() => game.s.party.order[2]) === 'haniusa', '心が通った仲間を、隊に入れる'); await p.getByRole('button', { name: 'とじる' }).click();
ok(await G(() => game.s.gold) === g0 + 12 && await G(() => game.s.wins) === 1, '勝つとゴールドと経験、野へもどる');
ok(await G(() => game.foes.list[0].dead > 0 && game.hero.obj.parent && game.hero.obj.visible), 'たおした妖は野から消える');
// 2体と、敗北
await G(() => { const f = game.foes.list.find((q) => q.d.foes.length > 1); game.fight(f, false); }); await p.waitForFunction(() => game.mode === 'battle'); await idle(2600); await shot('two'); await p.locator('#bAim').click(); await idle(150); await shot('two-aim'); { const at = await G(() => { const V = game.view, r = document.getElementById('top').getBoundingClientRect(), v = V.fspot(1, 0.5).project(V.st.cam); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }); ok(await G(() => game.view.b.target) === 0 && await p.locator('.spot').count() === 2, '「ねらう」で、相手にしるしが出る'); await p.mouse.click(at[0], at[1]); } ok(await G(() => game.view.b.target) === 1 && await G(() => !game.view.aiming), '見えている相手にふれて、ねらいを変える');
await G(() => { game.view.b.allies.forEach((a, i) => i && game.view.b.hurt(a, 999)); game.view.b.hurt(game.view.b.allies[0], 999); }); await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 15000 }); await idle(400);
ok(await G(() => game.s.party.hp.chochiko === 1 && game.hero.p.z > -5), '負けると里へもどる'); await shot('lose');
await G(() => { game.fight(game.foes.list[2], false); }); await p.waitForFunction(() => game.mode === 'battle'); await idle(900); await G(() => { Math.random = () => 0.1; }); await p.locator('#flee').click(); await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 9000 }); ok(true, '逃げられる');
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3).join(' | ')); await br.close(); await srv.close();
