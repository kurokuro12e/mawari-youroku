// 進化を実際に起こして確かめ、撮る。node tools/evolve.mjs 出力先 [倍率] [幅] [高さ] [1か2]（1=はじめの進化、2=進化後の戦闘と2回目。同時に走らせられる）
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = 1, w = 390, h = 844, part = 1] = process.argv.slice(2), port = 5681 + w % 7 + part * 10;
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = await preview({ preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(25000);
const G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/${n}.png` }), line = () => p.locator('#line').textContent(), idle = (ms) => p.waitForTimeout(ms);
const until = async (re) => { for (let i = 0; i < 160 && !re.test(await line()); i++) { if (await p.locator('#talk').isVisible()) await p.locator('#talk').dispatchEvent('pointerdown'); await idle(90); } };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.game?.ready', null, { timeout: 60000 }); await begin(p); await G(() => game.foes.calm(1e9));
const finish = async () => { for (let i = 0; i < 90 && await G(() => game.mode !== 'walk'); i++) { if (await p.locator('#talk').isVisible()) await p.locator('#talk').dispatchEvent('pointerdown'); await idle(90); } };
if (+part === 1) {
await p.locator('#menu').click(); await p.getByRole('button', { name: 'いちらん', exact: true }).click(); await idle(900); await shot('evo-list'); ok(/D/.test(await p.locator('#unit .rank').getAttribute('aria-label')) && /レベル8でバケチョウ/.test(await p.locator('#unit').textContent()), 'チョウチコはランクD、つぎの進化が分かる'); await p.getByRole('button', { name: 'とじる' }).click();
// 戦いに勝ってレベル8に → 野にもどると進化
await G(() => { const s = game.s; s.lv = 7; s.exp = 5 * 7 * 8 - 1; game.fight(game.foes.list[0], false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 2.5); await G(() => { const b = game.view.b; b.foes[0].hp = 1; b.hit(b.foes[0], 9, b.allies[1]); });
await until(/大きくなっていく/); await idle(1200); await shot('evo-1'); ok(await G(() => game.s.lv === 8 && !game.s.party.form.chochiko), '勝ってレベル8になると、進化が始まる'); await p.locator('#talk').dispatchEvent('pointerdown'); await idle(sc > 1 ? 1500 : 1300); await p.waitForFunction(() => document.getElementById('talk').hidden); await shot('evo-2');
await p.waitForFunction(() => /進化した/.test(document.getElementById('line').textContent)); await idle(1300); await shot('evo-3'); ok(await G(() => game.s.party.form.chochiko === 1) && /バケチョウ/.test(await p.locator('#unit').textContent()), 'バケチョウに進化し、名前とランクBが出る');
await finish(); ok(await G(() => game.mode === 'walk' && !document.getElementById('play').hidden && !document.getElementById('unit')), '野へもどって歩ける');
} else {
await G(() => { game.s.lv = 8; game.s.party.form.chochiko = 1; });
await G(() => { game.fight(game.foes.list[0], false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 3); await shot('evo-battle'); ok(/バケチョウ/.test(await p.locator('#fronts').textContent()), '戦闘でも進化した名前とランク'); await G(() => game.view.b.end('flee')); await p.waitForFunction(() => game.mode === 'walk');
await G(() => { game.s.lv = 20; }); await until(/ダイカエン.*進化した/); await idle(1200); await shot('evo-4'); await finish(); ok(await G(() => game.s.party.form.chochiko === 2), 'レベル20でダイカエン');
await p.reload(); await p.waitForFunction('window.game?.ready'); await p.getByRole('button', { name: /つづき/ }).click(); await p.waitForFunction(() => game.mode === 'walk'); ok(await G(() => game.s.party.form.chochiko === 2), '開き直しても姿が残る');
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3)); await br.close(); await srv.close();
