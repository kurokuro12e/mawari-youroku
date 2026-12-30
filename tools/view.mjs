// モデルの確認画像。node tools/view.mjs 出力先 倍率 名前=追加指定 ...
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, scale, ...specs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const port = 5300 + (process.pid % 300);
const server = await createServer({ server: { port }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(specs.map(async (s) => {
  const i = s.indexOf('='), name = s.slice(0, i), q = s.slice(i + 1);
  const p = await browser.newPage({ viewport: { width: 390, height: 520 }, deviceScaleFactor: Number(scale) });
  p.on('pageerror', (e) => console.log('ERR', name, e.message));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.text().slice(0, 600)));
  await p.goto(`http://localhost:${port}/viewer.html?shot=1&${q}`);
  await p.waitForFunction('window.ready', null, { timeout: 60000 }).catch(() => console.log('timeout', name));
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${name}.png` });
  console.log(name, '三角形', await p.evaluate('window.tris'));
}));
await browser.close();
await server.close();
