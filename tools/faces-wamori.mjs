// 輪守の顔の絵を撮る。node tools/faces-wamori.mjs のあと、png を 劣化なしの webp にする（faces.mjs と同じ）
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const C = { sorane: 'a8ecf0', kagari: 'ffc08a', mizore: 'bcd8ff', yozuki: 'b8a8f0', itsuka: 'd8d4ec', hagane: 'c8ccdc', iroha: 'ffe2a8', sabi_a: 'f0c8a0', sabi_b: 'bfe4d4', nejima: 'ffe6a8', kusarina: 'e0c4ec', kannuki: 'f4c49c', tozashi: 'bccbe4', rusu: 'c4bcf4' }, only = process.argv[2]?.split(',');      // サビ団も ここで撮る。名前を渡すと、その人だけ
const server = await createServer({ server: { port: 5291 }, logLevel: 'error' }); await server.listen(); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [n, c] of Object.entries(C)) { if (only && !only.includes(n)) continue; const hat = n.startsWith('sabi_') || n === 'yozuki'; const p = await b.newPage({ viewport: { width: 192, height: 192 } }); await p.goto(`http://localhost:5291/viewer.html?shot=1&m=models/${n === 'rusu' ? 'farmer' : n}.glb${n === 'rusu' ? '&metal=1' : ''}&view=face&fy=${hat ? 1.32 : n === 'nejima' ? 1.16 : n === 'kannuki' ? 1.42 : n === 'tozashi' ? 1.36 : 1.27}&fh=${hat ? 0.72 : 0.60}&yaw=-0.25&bg=${c}`); await p.waitForFunction('window.ready'); await p.waitForTimeout(300); await p.screenshot({ path: `public/faces/${n}.png` }); await p.close(); }
await b.close(); await server.close();
