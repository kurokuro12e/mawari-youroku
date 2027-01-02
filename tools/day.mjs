// 昼・夕方・夜・朝の確認。node tools/day.mjs 出力 倍率 1|2 [幅 高さ]  1=景色 2=夜の妖・夜の戦い・宿
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, sc = 1, part = '1', w = 390, h = 844] = process.argv.slice(2), port = 9400 + (process.pid % 200);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => /THREE.*(error|Shader)/i.test(m.text()) && errs.push(m.text().slice(0, 300))); p.setDefaultTimeout(30000);
const G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/day-${n}.png` }), idle = (ms) => p.waitForTimeout(ms);
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices'))); await begin(p); await G(() => { game.quiet(); game.foes.calm(1e9); game.setLv(8); });
const clock = (t) => G((t) => { game.s.clock = t; }, t), go = (x, z, yaw = 0) => G(([x, z, y]) => { game.go(x, z); game.camState.yaw = y; }, [x, z, yaw]);
if (part === '1') {
  for (const [n, t] of [['noon', 100], ['dusk', 260], ['night', 350], ['dawn', 463]]) { await clock(t); await go(0, 9); await idle(700); await shot('town-' + n); await clock(t); await go(4.5, -68); await idle(700); await shot('field-' + n); }
  await clock(279); await p.waitForFunction(() => /夜になった/.test(document.getElementById('toast').textContent)); ok(true, '夜になると、知らせが出る'); await clock(350); await go(60, 18, 0.4); await idle(900); await shot('shore-night'); ok(await G(() => game.world.night.visible), '星と月が出る');
}
if (part === '2') {
  const list = () => G(() => game.foes.list.filter((f) => f.d.when === 'night').map((f) => { const q = game.world.resolve({ x: f.d.x, z: f.d.z }, 0.45); return { id: f.d.id, open: game.foes.open(f), off: Math.hypot(q.x - f.d.x, q.z - f.d.z), wet: game.wet(f.d.x, f.d.z) }; }));
  await idle(200); let l = await list(); ok(l.length > 4 && l.every((f) => !f.open), '昼は、夜の妖がいない'); ok(l.every((f) => f.off < 0.1 && !f.wet), '夜の妖は、歩ける場所に出る ' + l.filter((f) => f.off >= 0.1 || f.wet).map((f) => f.id));
  await clock(330); await idle(300); l = await list(); ok(l.every((f) => f.open), '夜になると、出てくる'); await go(-16, -22); await p.waitForFunction(() => { const f = game.foes.list.find((q) => q.d.id === 'n1'); return f.y.body && f.y.obj.visible && f.pals.every((q) => q.y.body); }); await idle(900); await shot('foes');
  await G(() => { const f = game.foes.list.find((q) => q.d.id === 'n1'); game.fight(f, false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 2.6); await shot('battle'); ok(await G(() => game.stage.arena.own[0].material.color.b > game.stage.arena.own[0].material.color.r * 1.3), '戦いの背景も、夜の色');
  await G(() => { const b = game.view.b; for (const f of b.foes) b.hit(f, 1e7, b.allies.find((a) => !a.empty), true); }); const tap = async () => { await G(() => { document.getElementById('result')?.dispatchEvent(new Event('pointerdown', { bubbles: true })); if (!document.getElementById('talk').hidden) document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); }); await idle(70); }; for (let i = 0; i < 300 && await G(() => game.mode !== 'walk'); i++) await tap();
  for (const [name, want] of [['とまる', 'day'], ['夜まで休む', 'night']]) {
    await G(() => { game.s.gold = 500; game.s.omen.dream = ['x']; }); await go(-7.8, -0.3); await p.locator('#act').click(); const b = p.getByRole('button', { name, exact: true }), no = p.getByRole('button', { name: 'あとで', exact: true }); for (let i = 0; i < 120 && !await b.isVisible(); i++) { if (await no.isVisible()) await no.click(); await tap(); } if (want === 'night') await shot('inn'); await b.click(); for (let i = 0; i < 200 && await G(() => game.mode !== 'walk'); i++) await tap(); ok(await G(() => game.day.partOf(game.s.clock)) === want, `宿で「${name}」と、${want === 'day' ? '朝' : '夜'}になる`);
  }
  await G(() => dispatchEvent(new Event('pagehide'))); ok(await G(() => JSON.parse(JSON.parse(localStorage.getItem('mawari.save')).data).clock > 290), '時刻も、日記に残る');
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 2)); await br.close(); await srv.close();
