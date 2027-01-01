// くろがね村を縦画面で撮って確かめる。node tools/kuro.mjs 出力 倍率 部分（rust fine ferry tale2 tale3 tale4 old fight） 幅 高さ
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'shots', sc = 1, part = 'rust', w = 390, h = 844] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const port = 7000 + (process.pid % 700), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 500))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 600))); p.setDefaultTimeout(40000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', String(m).slice(0, 900)); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
const tap = () => G(() => { const t = document.getElementById('talk'); if (!t.hidden) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
const line = async (re) => { for (let i = 0; i < 260; i++) { if (await G((r) => { const t = document.getElementById('talk'); return !t.hidden && new RegExp(r).test(t.textContent); }, re)) return true; await tap(); await idle(70); } return false; };
const until = async (f, n = 260) => { for (let i = 0; i < n; i++) { if (await G(f)) return true; await tap(); await idle(70); } return false; };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
await begin(p, 'chochiko', 'c6-end');
const start = (last, lv = 14, met = null) => G(([last, lv, met]) => { const s = game.s; s.clock = 90; s.story = { last, won: 3, lost: 0, met }; game.setLv(lv); game.foes.calm(1e9); game.quiet(); game.refresh(); }, [last, lv, met]);
const go = async (x, z, yaw = Math.PI, tilt = 0) => { await G(([x, z, y, t]) => { game.go(-2500 + x, z, y); game.cam.yaw = y - Math.PI; game.cam.tilt = t; }, [x, z, yaw, tilt]); await idle(1100); };
const land = async () => { await G(() => game.openKuro()); };
const ferry = async (name, far) => { await p.locator('#act').click(); ok(await until(() => [...document.querySelectorAll('#sheet button')].some((b) => /やめる/.test(b.textContent)), 400), '船の行き先が出る'); const l = await G(() => [...document.querySelectorAll('#sheet button')].map((b) => b.textContent.trim())); await shot(`ferry-${name}`); await p.locator('#sheet button').filter({ hasText: far }).first().click(); return l; };
if (part === 'rust' || part === 'fine') {
  const fine = part === 'fine'; await start(fine ? 'c4-end' : 'c2-p', 14); await land(); await go(0, 51); await idle(1200); await shot(`${part}-pier`); await go(0, 38); await shot(`${part}-gate`); await go(0, 24); await shot(`${part}-street`); await go(0, 13); await shot(`${part}-stone`); await go(-12, -1, 4.71); await shot(`${part}-ice`); await go(12, -1, 1.57); await shot(`${part}-yagura`); await go(0, -12); await shot(`${part}-forge`); await go(-3, -23, 2.9); await shot(`${part}-forge2`); await go(12, -24, 2.2); await shot(`${part}-brook`); await go(-9, 9, 3.6); await shot(`${part}-well`); await go(0, -18, 0); await shot(`${part}-back`);
  await go(0, 20); await p.locator('#mapbox').click(); await idle(700); await shot(`${part}-map`); await p.locator('#mapx').click(); ok(true, JSON.stringify(await G(() => ({ calls: game.calls?.(), info: game.info?.() }))));
}
ok(!errs.length, `エラーなし ${errs.slice(0, 3).join(' / ')}`); await br.close(); server.httpServer.close(); process.exit(process.exitCode || 0);
