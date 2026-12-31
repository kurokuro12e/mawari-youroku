// 妖の動きをコマ送りの一枚にする。node tools/motion.mjs 出力.png "ids=shamo,koga&kind=waza&n=8"
import { createRequire } from 'node:module'; import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, query] = process.argv.slice(2);
const srv = await createServer({ server: { port: 8500 + (process.pid % 900), hmr: false }, logLevel: 'error' }); await srv.listen();
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage({ viewport: { width: 400, height: 400 } }); p.setDefaultTimeout(100000); p.on('pageerror', (e) => { console.log('NG', e.message); process.exitCode = 1; }); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 400)));
await p.goto(`http://localhost:${srv.config.server.port}/motion.html?${query}`); await Promise.race([p.waitForFunction(() => window.ready), new Promise((_, no) => p.on('pageerror', no))]); console.log((await p.evaluate(() => window.info)).join(' | ')); await p.locator('canvas').screenshot({ path: out }); await br.close(); await srv.close();
