// 妖の顔の絵を3Dの姿から撮り、public/faces に劣化なしの webp で置く。node tools/faces.mjs [python]
// モデルや背景の色、撮る位置（battleview.js の LOOK）を変えたら作り直す
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await createServer({ server: { port: 5290 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await browser.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5290/'); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')), null, { timeout: 90000 });
const out = await p.evaluate(() => game.faces()); mkdirSync('public/faces', { recursive: true });
for (const [k, v] of Object.entries(out)) writeFileSync(`public/faces/${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
await browser.close(); await server.close();
execFileSync(process.argv[2] || 'python3', ['-I', '-c', "import glob,os\nfrom PIL import Image\nfor f in glob.glob('public/faces/*.png'):\n    Image.open(f).convert('RGB').save(f[:-3]+'webp', lossless=True, method=6); os.remove(f)"]);
console.log(Object.keys(out).length, '枚');
