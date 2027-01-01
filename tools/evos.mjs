// 野と土地の妖の進化を、実際に起こして確かめ、撮る。node tools/evos.mjs 出力の頭 幅 高さ 倍率 妖のid…
// 一覧の「つぎの進化」→ レベルが届く → 演出 → 進化した姿 → 戦闘（ならび・攻撃・必殺技）→ 開き直しても残る。組を分ければ同時に走らせられる
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, w = 390, h = 844, sc = 1, ...ids] = process.argv.slice(2), port = 8500 + (process.pid % 700), srv = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' }, logLevel: 'error' });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.setDefaultTimeout(40000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}-${n}.png` }), line = () => p.locator('#line').textContent();
const tap = () => G(() => { const t = document.getElementById('talk'); if (!t.hidden) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
const until = async (f, n = 400, a) => { for (let i = 0; i < n; i++) { if (await G(f, a)) return true; await tap(); await idle(70); } return false; };
const ready = () => p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
await p.goto(`http://localhost:${port}/`); await ready(); await begin(p, 'chochiko', 'c6-end'); await p.evaluate(() => { game.natural = true; }); await G(() => { game.foes.calm(1e9); game.quiet(); });
for (const id of ids) {
  const e = await G((id) => { const u = game.units[id], s = game.s; s.party.order = [id, null, null, null, null, null]; s.party.hp = { [id]: 1 }; s.party.form = {}; s.partner = id; game.setLv(u.evo[0].lv - 1); game.refresh(); return { ...u.evo[0], old: u.name, was: u.rank }; }, id); await idle(400); ok(await G(() => game.mode === 'walk'), `${e.old} レベル${e.lv - 1}では まだ進化しない`);
  await p.locator('#menu').click(); await p.getByRole('button', { name: 'いちらん', exact: true }).click(); await idle(1100); await shot(id + '-list'); ok((await p.locator('#unit').textContent()).includes(`レベル${e.lv}で${e.name}`), `つぎの進化が 読める: レベル${e.lv}で${e.name}`); await p.getByRole('button', { name: 'とじる', exact: true }).last().click(); await p.waitForFunction(() => game.mode === 'walk');
  await G(() => game.setLv(game.units[game.s.partner].evo[0].lv)); await p.waitForFunction(() => !document.getElementById('talk').hidden && /……！/.test(document.getElementById('line').textContent)); await idle(900); await shot(id + '-1'); ok((await line()).startsWith(e.old), '演出のはじまり: ' + await line()); await tap(); await p.waitForFunction(() => document.getElementById('talk').hidden); await idle(1500); await shot(id + '-2');
  await p.waitForFunction(() => /進化した/.test(document.getElementById('line').textContent) && !document.getElementById('talk').hidden); await idle(1100); await shot(id + '-3'); const t = await p.locator('#unit').textContent(); ok(await G((id) => game.s.party.form[id] === 1, id) && t.includes(e.name), `${e.name}に 進化した（ランク${e.was}→${e.rank}）`);
  const r = await G(() => { const u = document.getElementById('unit').getBoundingClientRect(), v = document.getElementById('view').getBoundingClientRect(); return [v.top, v.height - innerHeight, u.left >= 0 && u.right <= innerWidth]; }); ok(!r[0] && !r[1] && r[2], '全画面で、はみ出さない');
  ok(await until(() => game.mode === 'walk'), '野へもどる');
  await G((id) => { const s = game.s; s.party.order = [id, 'chochiko', 'haniusa', null, null, null]; s.party.hp = { [id]: 1, chochiko: 1, haniusa: 1 }; s.party.form = { [id]: 1, chochiko: 2, haniusa: 2 }; game.setLv(40); game.fight({ d: { foes: [id + '2', id] }, p: {}, y: { obj: {} } }, false); }, id); await p.waitForFunction(() => game.mode === 'battle' && game.view.b?.foes.length === 2 && (game.view.b.foes.forEach((f) => { f.hp = f.max = 1e9; }), true)); await p.waitForFunction(() => game.view.time > 2.2);
  ok(await G(() => game.view.st.foes.every((y) => y.body && y.id === y.want)), '敵としても 進化した姿で出る'); await shot(id + '-b0');
  for (const k of ['attack', 'waza']) { await G((k) => game.view.st.foes[0].play(k), k); await idle(k === 'waza' ? 420 : 110); await shot(`${id}-${k}`); await idle(1300); }
  await G(() => game.view.b.end('flee')); ok(await until(() => game.mode === 'walk'), 'もどる');
}
await G((ids) => { const s = game.s; s.party.order = [...ids, null, null, null, null, null].slice(0, 6); s.party.hp = Object.fromEntries(ids.map((k) => [k, 1])); s.party.form = Object.fromEntries(ids.map((k) => [k, 1])); s.partner = ids[0]; game.setLv(40); game.save?.(); game.refresh(); }, ids);
await p.locator('#menu').click(); await idle(2200); await shot(ids[0] + '-team'); await p.getByRole('button', { name: 'とじる', exact: true }).last().click();
ok(!errs.length, errs.length ? errs.join('\n') : 'エラーなし'); await br.close(); await srv.close();
