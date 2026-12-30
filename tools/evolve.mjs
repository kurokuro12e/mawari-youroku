// 進化を実際に起こして確かめ、撮る。node tools/evolve.mjs 出力先 [倍率] [幅] [高さ] [1か2] [相棒]（1=はじめの進化、2=進化後の戦闘と2回目。同時に走らせられる）
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = 1, w = 390, h = 844, part = 1, id = 'chochiko'] = process.argv.slice(2), port = 5731 + w % 7 + part * 10 + 30 * ['chochiko', 'kasakura', 'haniusa'].indexOf(id);
const [n1, n2, n3, word] = { chochiko: ['チョウチコ', 'バケチョウ', 'ダイカエン', /大きくなっていく/], kasakura: ['カサクラ', 'バケカサ', 'アマノカイオウ', /うずをまいて/], haniusa: ['ハニウサ', 'ドグウサ', 'シンツチオウ', /うなりをあげて/] }[id];
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = await preview({ preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(25000);
const G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/${n.replace('evo', 'evo-' + id)}.png` }), line = () => p.locator('#line').textContent(), idle = (ms) => p.waitForTimeout(ms);
const until = async (re) => { for (let i = 0; i < 160 && !re.test(await line()); i++) { if (await p.locator('#talk').isVisible()) await p.locator('#talk').dispatchEvent('pointerdown'); await idle(90); } };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.game?.ready', null, { timeout: 60000 }); await begin(p, id); await G((id) => { game.foes.calm(1e9); const y = game.s.party; y.order = ['kozenigani', id, 'dongurin', 'kagitcho', null, null]; y.hp = Object.fromEntries(y.order.filter(Boolean).map((k) => [k, 1])); }, id);   // ほかの子は進化しないタネにして、1体ずつ見る
const finish = async () => { for (let i = 0; i < 90 && await G(() => game.mode !== 'walk'); i++) { if (await p.locator('#talk').isVisible()) await p.locator('#talk').dispatchEvent('pointerdown'); await idle(90); } };
if (+part === 1) {
await p.locator('#menu').click(); await p.getByRole('button', { name: 'いちらん', exact: true }).click(); await idle(900); await shot('evo-list'); ok(/D/.test(await p.locator('#unit .rank').getAttribute('aria-label')) && new RegExp(`レベル15で${n2}`).test(await p.locator('#unit').textContent()), n1 + 'はランクD、つぎの進化が分かる'); await p.getByRole('button', { name: 'とじる' }).click();
// 戦いに勝ってレベル15に → 野にもどると進化
await G(() => { const s = game.s; s.lv = 14; s.exp = 5 * 14 * 15 - 1; game.fight(game.foes.list[0], false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 2.5); await G(() => { const b = game.view.b; b.foes[0].hp = 1; b.hit(b.foes[0], 9, b.allies[1]); });
await until(word); await idle(1200); await shot('evo-1'); ok(await G((id) => game.s.lv === 15 && !game.s.party.form[id], id), '勝ってレベル15になると、進化が始まる'); await p.locator('#talk').dispatchEvent('pointerdown'); await idle(sc > 1 ? 1500 : 1300); await p.waitForFunction(() => document.getElementById('talk').hidden); await shot('evo-2'); { const r = await G(() => { const a = document.getElementById('view').getBoundingClientRect(); return [a.top, a.height, innerHeight]; }); ok(r[0] === 0 && r[1] === r[2], '進化は全画面 ' + r); }
await p.waitForFunction(() => /進化した/.test(document.getElementById('line').textContent)); await idle(1300); await shot('evo-3'); ok(await G((id) => game.s.party.form[id] === 1, id) && (await p.locator('#unit').textContent()).includes(n2), n2 + 'に進化し、名前とランクBが出る');
await finish(); ok(await G(() => game.mode === 'walk' && !document.getElementById('play').hidden && !document.getElementById('unit')), '野へもどって歩ける');
} else {
await G((id) => { game.s.lv = 15; game.s.party.form[id] = 1; }, id);
await G(() => { game.fight(game.foes.list[0], false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 3); await shot('evo-battle'); ok((await p.locator('#fronts').textContent()).includes(n2), '戦闘でも進化した名前とランク'); await G(() => game.view.b.end('flee')); await p.waitForFunction(() => game.mode === 'walk');
await G(() => { game.s.lv = 30; }); await until(new RegExp(n3 + '.*進化した')); await idle(1200); await shot('evo-4'); await finish(); ok(await G((id) => game.s.party.form[id] === 2, id), 'レベル30で' + n3);
await p.reload(); await p.waitForFunction('window.game?.ready'); await p.getByRole('button', { name: 'つづきから' }).click(); await p.getByRole('button', { name: 'この日記でつづける' }).click(); await p.waitForFunction(() => game.mode === 'walk'); ok(await G((id) => game.s.party.form[id] === 2, id), '開き直しても姿が残る');
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3)); await br.close(); await srv.close();
