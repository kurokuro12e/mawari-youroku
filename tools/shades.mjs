// 図鑑に出すレジェンドの影の絵を、3Dの姿から撮る。node tools/shades.mjs [python] → public/faces/shade-名前.webp
import { createRequire } from 'node:module'; import { createServer } from 'vite'; import { writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright'), port = 5700 + (process.pid % 200), srv = await createServer({ server: { port }, logLevel: 'error' }); await srv.listen();
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`http://localhost:${port}/viewer.html`);
const out = await p.evaluate(async () => {
  const { shades } = await import('/src/shades.js'); return shades();
});
for (const [k, v] of Object.entries(out)) writeFileSync(`public/faces/shade-${k}.png`, Buffer.from(v.split(',')[1], 'base64')); await br.close(); await srv.close();
execFileSync(process.argv[2] || 'python3', ['-I', '-c', "import glob,os\nfrom PIL import Image\nfor f in glob.glob('public/faces/shade-*.png'):\n    Image.open(f).resize((112,112),3).save(f[:-3]+'webp',quality=86,method=6); os.remove(f)"]); console.log(Object.keys(out).length, '枚');
