// 島の歩きやすさと地図を確かめ、景色を撮る。node tools/field.mjs 出力先 [倍率] [幅] [高さ]
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '1'] = process.argv.slice(2);
const PORT = 5641 + +(process.argv[4] || 0) % 7;
mkdirSync(out, { recursive: true });
const srv = await preview({ preview: { port: PORT }, logLevel: 'error' });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: +(process.argv[4] || 390), height: +(process.argv[5] || 844) }, deviceScaleFactor: Number(scale), hasTouch: true, isMobile: true });
const p = await ctx.newPage(), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 500)));
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; };
const G = (f, a) => p.evaluate(f, a);
const idle = (ms) => p.waitForTimeout(ms);
const tap = (t) => p.getByRole('button', { name: t, exact: true }).click();
async function begin(id = 'トモリ') { await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.locator('.pick', { hasText: id }).click(); await p.locator('.go').click(); await p.getByRole('button', { name: 'いっしょに行く' }).click(); for (let i = 0; i < 40 && await p.evaluate(() => game.mode === 'pick'); i++) { await p.locator('#talk').dispatchEvent('pointerdown'); await p.waitForTimeout(90); } await p.waitForFunction(() => game.mode === 'walk'); }
await p.goto(`http://localhost:${PORT}/`);
await p.waitForFunction('window.game?.ready', null, { timeout: 90000 });
await begin(); await G(() => game.foes.calm(1e9));
// どこへでも歩いて行ける: まっすぐ目ざして歩き（木や岩にあたったら横へよける）、着けるかを見る
const walk = (from, to, near) => G(([[x, z], [tx, tz], near]) => {
  const q = { x, z }; let side = 1, stuck = 0;
  for (let i = 0; i < 9000; i++) { const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); if (d < near) return 0; const a = Math.atan2(dx, dz) + (stuck > 0 ? side * 1.2 : 0), ox = q.x, oz = q.z; q.x += Math.sin(a) * 0.12; q.z += Math.cos(a) * 0.12; game.world.resolve(q); if (stuck > 0) stuck--; else if (Math.hypot(tx - q.x, tz - q.z) > d - 0.02) { stuck = 26; if (Math.hypot(q.x - ox, q.z - oz) < 0.02) side = -side; } }
  return `${q.x.toFixed(1)},${q.z.toFixed(1)}`;
}, [from, to, near]);
ok(await walk([12, -40], [12, -60], 1) === 0, '川は、橋のない所も歩いて渡れる');
const LM = { 六灯の塔: [2, -91], 千年樹: [-66, -64], 見晴らしの丘: [74, -62], みさきの灯台: [-72, 10], かがみ湖の小島: [66, 4], 立ち岩: [54, -132], 北西の丘: [-46, -142], 風車: [-14, -34], 花の丘: [23, -40] }, bad = [];
for (const [n, to] of Object.entries(LM)) { const e = await walk(to[1] < -30 ? [to[0] < 0 ? -9 : 11, -23] : [to[0] < 0 ? -23 : 23, 6], to, 8); if (e) bad.push(`${n}(${e})`); }
for (const to of [[0, 40], [0, -30], [32, -8], [-32, -8]]) { const e = await walk([0, 4], to, 2); if (e) bad.push(`里の外(${to}) ${e}`); }
ok(!bad.length, `里の四方へ出られ、どの目印へも道なしで歩いて行ける ${bad.join(' ')}`);
const seas = await G(() => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * Math.PI / 4, q = { x: 0, z: -66 }; let d = 0; q.x += Math.sin(a) * 92; q.z += Math.cos(a) * 92; for (let i = 0; i < 1400; i++) { q.x += Math.sin(a) * 0.12; q.z += Math.cos(a) * 0.12; game.world.resolve(q); d = Math.max(d, game.wet(q.x, q.z)); } return +d.toFixed(2); }));
console.log('歩いて入れた水の深さ', seas); ok(seas.every((d) => d > 0.5 && d < 1.05), '島のどの向きも、海へ入れて、深くなると止まる');
await G(() => game.go(4, 34)); await p.locator('#mapbox').click(); await idle(300); await shot('game-map'); const innerH = p.viewportSize().height, big = (await p.locator('#map').boundingBox()).height; await p.locator('#mapbox').click(); await idle(150);
ok(big > innerH * 0.38 && (await p.locator('#map').boundingBox()).height < big * 0.75, '地図にふれると大きくなり、もう一度でもどる');
ok(!/Lv|レベル/.test(await p.locator('#play, #goal').first().textContent()) && !await p.locator('#lv').count(), '野の画面に主人公のレベルは出ない');
for (const [n, x, z, y] of [['ring', 56, -52, -1.06], ['tree', -64, -30, 0.06], ['river', 20, -44.5, 1.35], ['lake', 42, 9, -1.4], ['cape', -46, 13, 1.45], ['wood', -46, -88, 0.5], ['view', 66, -55, 1.05], ['rocks', 38, -116, -0.79], ['tower', 1, -62, 0]]) { await G(([a, c, w]) => { game.camState.yaw = w; game.go(a, c, w + Math.PI); }, [x, z, y]); await idle(900); await shot(`field-${n}`); }
await G(() => { game.camState.yaw = 0; });
ok(!errs.length, `エラーなし ${errs.slice(0, 3).join(' | ')}`);
await b.close(); await srv.close();
