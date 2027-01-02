// サビ団戦の曲: 勝負すると鳴り、にげても勝っても 土地の曲へもどり、手放すか。node tools/gang-bgm.mjs 出力の頭 場面:土地…（例 g2-a:kuro g4-a:kaze g7-a:main）
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, ...ids] = process.argv.slice(2), port = 8500 + (process.pid % 700), srv = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' }, logLevel: 'error' });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] }), p = await (await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(40000);
const G = (f, a) => p.evaluate(f, a), ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, st = () => G(() => { const { song, ...o } = game.musicState(); return o; });
await p.goto(`http://localhost:${port}/`); await p.waitForSelector('#tapstart'); await p.touchscreen.tap(195, 300); await p.waitForFunction(() => game.musicState().now === 'main'); await begin(p, 'chochiko', 'c6-end'); await G(() => { game.setLv(50); game.foes.calm(1e9); game.quiet(); game.go(0.4, -21.5); }); await p.waitForFunction(() => game.musicState().now === 'field');
const talk = (f) => p.waitForFunction(f, null, { polling: 100 }), poke = "document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true }));";
for (const a of ids) for (const end of ['flee', 'win']) {
  const [id, land] = a.split(':'), snap = () => G(() => JSON.stringify([game.s.gold, game.s.party.order, game.s.party.xp, game.s.story.last]));
  await G(async ([id, land]) => { const s = game.s, L = game.story.STEPS, q = L.find((o) => o.id === id); s.story.last = L[L.indexOf(q) - 1].id; delete s.story.met; game.gang.drop(); if (land === 'kuro') await game.openKuro(); else if (land === 'isle') await game.openIsle(); else if (land !== 'main') await game.openSea(land); game.refresh(); game.go(q.x, q.z + 9, Math.PI); }, [id, land]);
  await p.waitForFunction((id) => game.gang.now?.c.key === id, id); await p.waitForTimeout(1500); const field = (await st()).now, was = await snap(); await G((id) => { const q = game.story.STEPS.find((o) => o.id === id); game.go(q.x, q.z + 3.1, Math.PI); }, id);
  await talk(`(() => { ${poke} return [...document.querySelectorAll('#sheet button')].some((b) => /勝負する！/.test(b.textContent)); })()`); ok((await st()).loaded.includes('gang'), `${id}: せりふの間に 曲を読んでおく`); await p.locator('#sheet button').filter({ hasText: /勝負する！/ }).click();
  await p.waitForFunction(() => game.mode === 'battle' && game.musicState().now === 'gang' && game.musicState().playing === 'started'); await p.waitForTimeout(1500); ok(!(await st()).loaded.includes('master'), `${id}（${end}）: サビ団戦の曲が鳴る`); if (end === 'flee') await p.screenshot({ path: `${out}-${id}.png` });
  await G((end) => { game.view.b.end(end); }, end); await p.waitForFunction(() => { document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); const b = [...document.querySelectorAll('#sheet button')].find((b) => b.offsetParent && /つぎ|とじる|すすむ|もどる|OK/.test(b.textContent)); b?.click(); return game.mode === 'walk' && game.musicState().now !== 'gang'; }, null, { polling: 120 }); await p.waitForTimeout(1900);
  const m = await st(); ok(!m.loaded.includes('gang') && m.now === field, `終わると もとの曲（${field}）にもどり、手放す ${m.now}`); if (end === 'flee') ok(was === await snap(), 'にげても、仲間・お金・物語は変わらない');
}
ok(!errs.length, errs.length ? errs.join('\n') : 'エラーなし'); await br.close(); await srv.close();
