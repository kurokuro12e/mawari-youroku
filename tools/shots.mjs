// 見本のスクリーンショットを撮る。node tools/shots.mjs [出力先] [倍率] [view[:追加の指定]...]
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'docs/screenshots', scale = '2', ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all((only.length ? only : ['front', 'side', 'back', 'field']).map(async (spec) => {
  const [view, extra = ''] = spec.split(':');
  const page = await browser.newPage({ viewport: { width: 390, height: view === 'field' || view === 'walk' ? 464 : 520 }, deviceScaleFactor: Number(scale) });
  page.on('pageerror', (e) => console.error('ERR', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
  await page.goto(`http://localhost:5199/?shot=1&view=${view}&${extra}`);
  await page.waitForFunction('window.ready', null, { timeout: 90000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/hero-${view}${extra ? '-' + extra.replace(/\W+/g, '_') : ''}.png` });
  console.log(view, extra, await page.evaluate('window.heroTris'));
  await page.close();
}));
await browser.close();
await server.close();
