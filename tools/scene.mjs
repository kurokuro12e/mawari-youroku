// 景色の見くらべと、重さの測定。node tools/scene.mjs 出力 倍率 [場所の名前…]。描画回数・三角形・1枚を描く時間（平均。パソコン上の簡易描画なので、前後の比べっこ用）
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'shots', sc = 1, ...only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const SPOTS = { town: [0.5, 11, Math.PI], field: [0.5, -40, 2.6], hill: [19, -34, Math.PI], woods: [-52, -54, -2.3], lake: [55, 12, 1.9], shore: [-60, 16, -1.9], north: [44, -112, 2.4], pier: [0, 40, 0.3] }, MORE = { night: [0.5, -40, 2.6], dusk: [55, 12, 1.9], sunset: [0, 40, 0.3], isle: [1000, 30, Math.PI], isle2: [985, -10, 2.2], kuro: [-2500, 30, Math.PI], kurofine: [-2500, 12, 2.2], summer: [-20, -50, 2.6], winter: [30, -50, 3.6] };
const port = 6900 + (process.pid % 800), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 600)));
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 90000 }); await begin(p, 'chochiko', 'c6-end'); await p.evaluate(() => { game.foes.calm(1e9); game.quiet(); });
for (const [k, [x, z, r]] of Object.entries({ ...SPOTS, ...(only.length ? MORE : {}) })) { if (only.length && !only.includes(k)) continue;
  await p.evaluate(async (k) => { const s = game.s; s.clock = k === 'night' ? 350 : k === 'dusk' || k === 'sunset' ? 260 : 100; if (k.startsWith('isle')) await game.openIsle(); if (k.startsWith('kuro')) { s.story.last = k === 'kuro' ? 'c2-b' : 'c6-end'; await game.openKuro(); game.refresh(); } if (k === 'summer') { s.story.last = 'n-c'; game.refresh(); } }, k);
  await p.evaluate(([x, z, r]) => { game.go(x, z, r); game.cam.yaw = r + Math.PI; game.foes.calm(1e9); }, [x, z, r]); await p.waitForTimeout(1800); await p.screenshot({ path: `${out}/${k}.png` });
  const m = await p.evaluate(async () => { const R = game.renderer, f = R.render.bind(R); let last = null; const gl = R.getContext(), px = new Uint8Array(4), t = []; R.render = (s, c) => { const a = performance.now(); f(s, c); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); last = [R.info.render.calls, R.info.render.triangles]; }; await new Promise((r) => setTimeout(r, 2500)); R.render = f; t.sort((a, b) => a - b); return { calls: last[0], tris: last[1], ms: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), n: t.length, tex: R.info.memory.textures }; });
  console.log(k.padEnd(6), JSON.stringify(m)); }
console.log(errs.length ? 'NG ' + errs[0] : 'OK エラーなし'); await br.close(); server.httpServer.close(); process.exit();
