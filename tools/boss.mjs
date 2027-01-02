// 390×844 で実際に操作して章ボスを通しで確かめ、画面を撮る。node tools/boss.mjs 出力先 [倍率]
import { begin as start } from './begin.mjs';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { port: 5633 }, logLevel: 'error' });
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
const begin = () => start(p);
await p.goto('http://localhost:5633/');
await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 90000 });
await begin(); await G(() => { game.foes.calm(1e9); const q = game.s.quest.orbs; q.step = 2; q.claimed = true; q.got = ['hana', 'mori', 'tou']; });   // 玉さがしのあとから
// 章ボス: 引き受けると塔の頂上に現れ、触れるといどむか選べる
ok(await G(() => game.s.quest.nushi.step === 0 && !game.foes.boss), '引き受けるまでヌシは出ない');
await meet('elder'); await tap('はなす'); await talkThrough(); await p.locator('.choices').waitFor(); await tap('引き受ける'); await talkThrough(); await p.waitForFunction(() => game.mode === 'walk');
await G(() => { game.s.tower.gate = true; }); await G(() => game.climb({ ...game.tower.at(4, 0, 6), rot: Math.PI })); await p.waitForFunction(() => game.mode === 'walk'); await G(() => { game.foes.calm(60); game.foes.list.find((f) => f.d.boss).calm = 0; }); await idle(900); await shot('boss-field');
await G(() => { const q = game.tower.at(4, 0, -1.4); game.go(q.x, q.z); }); await p.waitForFunction(() => !document.getElementById('talk').hidden); await talkThrough(); await p.locator('.choices').waitFor(); await shot('boss-ask'); await tap('ひきかえす'); await p.waitForFunction(() => game.mode === 'walk'); ok(await G(() => game.hero.p.z > -361), '戦わずに引き返せる'); await idle(1300);
await G(() => { const q = game.tower.at(4, 0, -1.4); game.go(q.x, q.z); }); await p.waitForFunction(() => !document.getElementById('talk').hidden); await talkThrough(); await p.locator('.choices').waitFor(); await tap('いどむ'); await p.waitForFunction(() => game.mode === 'battle'); await p.waitForFunction(() => game.view.time > 3.2); ok(await G(() => { const m = game.musicState(); return m.now === 'boss' && m.playing === 'started'; }), 'ヌシ戦で、ボスの曲が流れる'); await shot('boss-main');
// 部位: ふだ・「ねらう」・3Dの体の、どれからでもねらえる
await G(() => { const b = game.view.b, f = b.foes[0]; f.waves = []; f.stun = 0; f.wind = null; f.big = f.hide = 999; f.act = 999; b.allies.forEach((a) => { a.act = 999; a.hp = a.max; }); }); await idle(300);
const part = () => G(() => game.view.b.foes[0].part), tag = (k) => p.locator('.ptag').nth(k);
ok(await p.locator('.ptag').evaluateAll((l) => l.length === 4 && l.every((e) => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth && [...e.children].every((c) => c.scrollWidth <= c.clientWidth + 1); })), '部位のふだは4つ。押せる大きさで、はみ出さない');
ok(await p.locator('.ptag i, .ptag u').count() === 0 && await p.locator('.foe.boss>i').isVisible(), '部位に体力バーはなく、ボス全体のバーはある');
for (const k of [1, 2, 3, 0]) { await tag(k).click(); ok(await part() === k && await p.locator('.ptag.on').count() === 1, `ふだにふれて「${await tag(k).locator('b').textContent()}」をねらう`); } 
const at = await G(() => { const y = game.view.st.foes[0], r = document.getElementById('hud')?.getBoundingClientRect() || { left: 0, top: 0, width: innerWidth, height: document.getElementById('top').clientHeight }, v = y.part(2).project(game.view.st.cam); return [(v.x + 1) / 2 * document.getElementById('top').clientWidth, (1 - v.y) / 2 * document.getElementById('top').clientHeight]; }); await p.mouse.click(at[0], at[1]); ok(await part() === 2, '羽に じかにふれても、ねらえる');
// ねらう → 上の画面の、見えている所にふれる
const spot = (k, dx = 0, dy = 0) => G(([k, dx, dy]) => { const r = document.getElementById('top').getBoundingClientRect(), v = game.view.st.foes[0].part(k).project(game.view.st.cam); return [r.left + (v.x + 1) / 2 * r.width + dx, r.top + (1 - v.y) / 2 * r.height + dy]; }, [k, dx, dy]), aiming = () => G(() => !!game.view.aiming && !document.getElementById('aims').hidden);
for (const k of [1, 2, 3, 0]) { const was = await part(); await p.locator('#bAim').click(); await idle(120); ok(await aiming() && await part() === was && await p.locator('.spot').count() === 4, '「ねらう」で、4か所にしるしが出る（まだ ねらいは変わらない）'); if (k === 1) await shot('boss-aim'); const at = await spot(k); await p.mouse.click(at[0], at[1]); ok(await part() === k && !await aiming(), `見えている「${await tag(k).locator('b').textContent()}」にふれて、ねらう`); }
await p.locator('#bAim').click(); await p.locator('#bAim').click(); ok(!await aiming() && await part() === 0, 'もう一度押すと、やめられる'); await p.locator('#bAim').click(); await tag(2).click(); ok(await part() === 2 && !await aiming(), 'しるしが出ている間も、ふだで えらべる');
// 体の どこにふれても、その部位になる（中心から外れた所）
{ const n = await G(() => { const V = game.view, r = document.getElementById('top').getBoundingClientRect(), out = { hit: 0, bad: [] }, y = V.st.foes[0]; V.b.aimPart(0); const m = y.body.isSkinnedMesh ? y.body : null, x = m.geometry.attributes, v = m.position.clone(); for (let i = 0; i < x.position.count; i += 97) { const bone = y.rig.list[x.skinIndex.getX(i)].name, w = ['armR', 'head', 'armL'].findIndex((q) => bone.startsWith(q)); if (w < 0 || x.skinWeight.getX(i) < 0.9) continue; m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).project(V.st.cam); const X = r.left + (v.x + 1) / 2 * r.width, Y = r.top + (1 - v.y) / 2 * r.height; if (X < 4 || X > r.width - 4 || Y < 4 || Y > r.height * 0.58) continue; V.b.foes[0].part = (w + 1) % 4; V.touch({ clientX: X, clientY: Y }); V.b.foes[0].part === w ? out.hit++ : out.bad.push(w + '>' + V.b.foes[0].part); } return [out.hit, out.bad.length, out.bad.slice(0, 12).join(' ')]; }); console.log('  ', n.join(' / ')); ok(n[0] > n[1] * 2 && n[0] > 10, '羽先や頭のはしに ふれても、その部位になる（手前に別の部位がある所をのぞく）'); }
await tag(1).click(); await G(() => { const b = game.view.b; b.veil(b.foes[0], 99); }); await idle(900); ok(await part() !== 1 && await tag(1).locator('small').textContent() === 'かくれた', '頭をかくすと、ねらいが羽へうつる'); await tag(1).click(); ok(await part() !== 1, 'かくれた頭は、ねらえない'); await shot('boss-veil');
await G(() => { const b = game.view.b, f = b.foes[0]; f.part = 0; b.hit(f, f.parts[0].max * 0.6, b.allies[0], true); }); await idle(700); ok(await G(() => document.querySelector('.ptag.p0').classList.contains('weak') && game.view.st.foes[0].air.tint[0].w > 0.15), '弱った羽は、色がかわる'); await shot('boss-weak');
await G(() => { const b = game.view.b, f = b.foes[0]; b.hit(f, f.parts[0].hp, b.allies[0], true); }); await idle(800); ok(await G(() => { const b = game.view.b, f = b.foes[0]; return b.wings(f) === 1 && !(f.veil > 0) && f.part === 2; }), '羽が傷つくと、頭をかくせなくなる'); await shot('boss-wing');
await G(() => { const b = game.view.b, f = b.foes[0]; b.hit(f, f.parts[2].hp, b.allies[0], true); }); await idle(900); ok(await G(() => { const b = game.view.b, f = b.foes[0]; return f.stun > 0 && f.part === 1 && game.view.st.foes[0].obj.position.y < 0.3; }), '両方の羽が傷つくと、おちてくる'); await shot('boss-fall');
await G(() => { const f = game.view.b.foes[0]; f.stun = 0; f.parts.forEach((q) => { q.broken = 0; q.hp = q.max; }); f.part = 1; });
// お腹: ふくらんだ時だけ大ダメージ。やぶると大風が止まる
await G(() => { const b = game.view.b, f = b.foes[0]; f.bigs = 1; b.windUp(f); f.wind.t = f.wind.max = 60; }); await idle(900); ok(await G(() => document.querySelector('.ptag.p3').classList.contains('hot')), 'お腹がふくらむと、ふだが光って知らせる'); await tag(3).click(); await idle(300); await shot('boss-belly');
await G(() => { const b = game.view.b, f = b.foes[0]; b.hit(f, f.parts[3].max, b.allies[0], true); }); await idle(700); ok(await G(() => { const f = game.view.b.foes[0]; return !f.wind && f.stun > 0 && f.parts[3].broken > 0; }), 'お腹をやぶると、大風が止まる'); await shot('boss-torn');
ok(await G(() => { const r = document.querySelector('.foe.boss>i').getBoundingClientRect(), t = document.getElementById('top').getBoundingClientRect(); return r.height > r.width * 6 && r.right < 50 && r.bottom < t.bottom - 60; }), 'ボスの体力は、左に縦');
await G(() => { const f = game.view.b.foes[0]; f.stun = 0; f.parts[3].broken = 0; f.part = 1; });
await G(() => { const f = game.view.b.foes[0]; f.wind = { kind: 'gale', t: 60, max: 60, spun: 0, need: 138 }; }); await idle(900); await shot('boss-gale'); ok(await G(() => [...document.querySelectorAll('#warn span, #warn b')].every((e) => e.scrollWidth <= e.clientWidth + 1)), '予告の文字切れなし');
await G(() => { const b = game.view.b; b.hit(b.foes[0], 138, b.allies[0], true); }); ok(await G(() => game.view.b.foes[0].stun > 0 && !game.view.b.foes[0].wind), '吸いこみをわざで止める'); await idle(500); await shot('boss-stun');
const b0 = await G(() => game.s.gold); await G(() => { const b = game.view.b; b.foes[0].hp = 1; b.hit(b.foes[0], 5, b.allies[0]); });
let seen = false; for (let i = 0; i < 300 && await G(() => game.mode !== 'walk'); i++) { if (!seen && /おしまい/.test(await p.locator('#line').textContent()) && (seen = true)) await shot('boss-end'); await G(() => { document.getElementById('result')?.dispatchEvent(new Event('pointerdown', { bubbles: true })); if (!document.getElementById('talk').hidden) document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); }); await idle(80); } await p.waitForFunction(() => game.mode === 'walk');
ok(await G(() => game.s.gold) === b0 + 360 && await G(() => game.s.quest.nushi.claimed && game.s.items.soyokaze === 1 && game.foes.boss), '章ボスの報酬は一度だけ。ヌシとは、また戦える');
ok(!errs.length, `エラーなし ${errs.slice(0, 3).join(' | ')}`);
await b.close(); await srv.close();
