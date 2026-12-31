// 読み込みのしくみを確かめる: 画面、読んだ量、手放し、失敗からの立ち直り。node tools/load.mjs 出力先 [倍率]
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite'; import { readdirSync, statSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = 1] = process.argv.slice(2), port = 5890;
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = await preview({ preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +sc }), errs = [], got = {}; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(40000);
let slow = 0, dead = null;
await p.route(/\.(glb|webp|mp3)$/, async (r) => { const f = new URL(r.request().url()).pathname; if (dead?.test(f)) return r.abort(); if (slow && f.endsWith('.glb')) await new Promise((x) => setTimeout(x, slow * (0.4 + Math.random()))); got[f] = statSync('dist' + f).size; return r.continue(); });
const G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/load-${n}.png` }), mb = (re) => (Object.entries(got).filter(([f]) => re.test(f)).reduce((t, [, n]) => t + n, 0) / 1048576).toFixed(2), idle = (ms) => p.waitForTimeout(ms);
slow = 1500; await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => +document.getElementById('pct')?.textContent >= 40); await idle(300); await shot('boot'); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
const all = readdirSync('public/models/youkai').reduce((t, f) => t + statSync('public/models/youkai/' + f).size, 0) / 1048576;
ok(!Object.keys(got).some((f) => /youkai/.test(f)), `はじまりの画面までに妖のモデルは読まない（モデル ${mb(/glb/)}MB。妖ぜんぶは ${all.toFixed(1)}MB）`);
await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.getByRole('button', { name: 'この名前でいく' }).click(); await p.waitForFunction(() => game.mode === 'walk'); console.log('   歩きだすまでの妖', mb(/youkai/), 'MB', await G(() => game.loaded().join(' ')));
await G(() => { const s = game.s; s.partner = 'chochiko'; s.party.order = ['kakiguma', 'chochiko', 'karebaku', 'kazekomori', 'dongurin', 'denchi']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); game.foes.calm(1e9); });
await G(() => { game.fight({ d: { foes: ['kagitcho', 'dongurin'] }, p: {}, y: { obj: {} } }, false); }); await p.waitForFunction(() => !document.getElementById('loading').hidden && +document.getElementById('pct').textContent >= 30); await idle(300); await shot('battle');
await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 2.5); ok(await G(() => game.view.st.foes.every((y) => y.body && y.id === y.want) && document.getElementById('loading').hidden), '戦いの前に、出る妖がそろう'); await G(() => game.view.b.end('flee')); await p.waitForFunction(() => game.mode === 'walk');
// 電波がとぎれた → もう一度
slow = 0; dead = /kazenushi/; await G(() => { game.fight({ d: { foes: ['kazenushi'] }, p: {}, y: { obj: {} } }, false); }); const b = p.locator('#loading button'); await b.waitFor({ state: 'visible' }); await idle(300); await shot('retry');
dead = null; await b.click(); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 1); ok(await G(() => game.view.st.foes[0].id === 'kazenushi'), '読めなくても、もう一度で続けられる'); await G(() => game.view.b.end('flee')); await p.waitForFunction(() => game.mode === 'walk');
// 野を一周: 読んだままためこまない
let max = 0; for (const [x, z] of [[-22, -50], [-78, -22], [-34, 14], [-58, 32], [46, 24], [52, -20], [56, -90], [28, -92], [88, -68], [-8, -116], [-44, -120], [-84, -78]]) { await G(([x, z]) => game.go(x, z + 4), [x, z]); await idle(700); max = Math.max(max, (await G(() => game.loaded())).length); }
await G(() => document.getElementById('menu').click()); await idle(400); await p.getByRole('button', { name: 'いちらん', exact: true }).click(); await idle(500); await p.getByRole('button', { name: 'とじる' }).click(); await idle(600);
const n = (await G(() => game.loaded())).length, geo = await G(() => game.renderer.info.memory.geometries); ok(n <= 20, `野を一周したあと、持っているのは ${n} 種（最大 ${max}、ぜんぶで ${readdirSync('public/models/youkai').length}）、形の数 ${geo}`);
console.log('   ここまでに読んだ妖', mb(/youkai/), 'MB'); ok(!errs.length, 'エラーなし ' + errs.slice(0, 3)); await br.close(); await srv.close();
