// 宵あかり島を縦画面で撮って確かめる。node tools/yoi.mjs 出力 倍率 部分（island games cards prize）
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'shots', sc = 1, part = 'island', w = 390, h = 844] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const port = 6300 + (process.pid % 700), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300))); p.setDefaultTimeout(40000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
const tap = () => G(() => { const t = document.getElementById('talk'); if (!t.hidden) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
const line = async (re) => { for (let i = 0; i < 260; i++) { if (await G((r) => { const t = document.getElementById('talk'); return !t.hidden && new RegExp(r).test(t.textContent); }, re)) return true; await tap(); await idle(70); } return false; };
const until = async (f, n = 260) => { for (let i = 0; i < n; i++) { if (await G(f)) return true; await tap(); await idle(70); } return false; };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
await begin(p, 'chochiko', 'c6-end');
const go = async (x, z, yaw = Math.PI) => { await G(([x, z, y]) => { game.go(-2000 + x, z, y); game.cam.yaw = y - Math.PI; }, [x, z, yaw]); await idle(900); }, press = (t) => p.locator('.yoi').getByRole('button', { name: t }).first().click();
const rig = (v) => G((v) => { Math.random = v === null ? (window.rnd0 ?? Math.random) : (window.rnd0 ??= Math.random, () => v); }, v);
await G(() => { const s = game.s; s.gold = 3000; s.clock = 90; s.story = { last: 'c3-end', won: 3, lost: 0 }; game.setLv(14); game.foes.calm(1e9); game.quiet(); game.go(0.5, 51.5, 0); game.refresh(); }); await idle(700);
await until(() => game.mode === 'walk' && !document.getElementById('act').disabled); await p.locator('#act').click(); ok(await until(() => [...document.querySelectorAll('#sheet button')].some((b) => /宵あかり島/.test(b.textContent))), '船の行き先に 宵あかり島がある'); await shot('ferry'); await p.getByRole('button', { name: /宵あかり島/ }).click();
ok(await until(() => game.mode === 'walk' && game.hero.p.x < -1900), '船でわたる'); await idle(1500);
if (part === 'island') {
  await shot('pier'); await go(0, 30); await shot('road'); await go(0, 12); await shot('plaza'); await go(0, -4); await shot('palace'); await go(-6, 2, 4.5); await shot('slot-booth'); await go(6, 2, 1.8); await shot('wheel-booth'); await go(-5, 4, 5.4); await shot('cards-booth'); await go(5, 4, 0.86); await shot('bank-booth'); await go(0, 6); await p.locator('#mapbox').click(); await idle(700); await shot('map');
}
const enter = async (id) => { await G((id) => { const q = game.yoi.SHOPS.find((o) => o.id === id); game.go(-2000 + q.sx, q.sz, 0); }, id); await idle(500); await p.locator('#act').click(); await p.waitForSelector('.yoi'); await idle(500); };
if (part === 'games') {
  await enter('bank'); await press(/100枚/); await idle(300); await shot('bank'); ok(await G(() => game.book().chip === 100 && game.s.gold === 2000), '100枚を 1000Gで買う'); await press('とじる');
  await enter('slot'); await shot('slot'); await rig(0.03); await press(/でまわす|で まわす/); await idle(700); await shot('slot-run'); for (const i of [0, 1, 2]) { await p.locator('.ystops button').nth(i).click(); await idle(250); } await idle(1100); await shot('slot-hit'); ok(await G(() => game.book().chip === 120), 'そろって 5倍'); await rig(null); await idle(1200); await press('とじる');
  await enter('wheel'); await shot('wheel'); await rig(0.95); await press(/^金/); await press(/まわす/); await idle(5600); await shot('wheel-hit'); ok(await G(() => game.book().chip === 195), '金に とまって16倍'); await rig(null); await idle(1200); await press('とじる');
}
if (part === 'cards') {
  await G(() => { game.book().chip = 60; }); await enter('cards'); await shot('cards'); await rig(0.5); await press(/はじめる/); await idle(400); await shot('cards-1'); await rig(0.9); await press(/大きい/); await idle(1700); await shot('cards-2'); ok(await G(() => game.book().hand?.n === 1), '1回当てて つづく'); await press(/おりる/); await idle(1500); ok(await G(() => !game.book().hand && game.book().chip === 64), 'おりて うけとる'); await shot('cards-3'); await press('とじる'); ok(await G(() => game.mode === 'walk'), '広場へもどる');
}
if (part === 'prize') {
  await G(() => { game.book().chip = 420; }); await enter('prize'); await shot('prize'); for (let i = 0; i < 5; i++) { await press(/宵ぎつねの面のかけら/); await idle(200); } await idle(500); await shot('prize-ready'); await press(/よびだす/); ok(await line('うきあがる'), 'かけらが つながる'); await idle(700); await shot('fox-1'); ok(await line('ぼくは'), 'カケガネがあらわれる'); await idle(1500); await shot('fox-2'); ok(await line('仲間になった'), '仲間になる'); await idle(700); await shot('fox-3'); ok(await until(() => game.mode === 'walk'), 'おわる'); ok(await G(() => 'kakegane' in game.s.party.hp && game.hero.p.x < -1900), '島にもどる');
  await go(0, 46); await p.locator('#act').click(); await p.getByRole('button', { name: '船にのる' }).click(); ok(await until(() => game.mode === 'walk' && game.hero.p.x > -100), '船で帰る');
}
ok(!errs.length, `エラーなし ${errs.join(' / ')}`); await br.close(); server.httpServer.close(); process.exit(process.exitCode || 0);
