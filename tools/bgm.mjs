// BGM候補を docs/bgm/*.mp3 に書き出す（ffmpegが必要）
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('docs/bgm', { recursive: true });
const srv = await createServer({ server: { port: 5733 }, logLevel: 'error' }); await srv.listen();
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5733/tools/bgm.html'); await p.waitForFunction('window.ready');
const only = process.argv.slice(2), names = await p.evaluate('names');
for (const n of only.length ? only : names) {
  const r = await p.evaluate((x) => make(x), n);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', '-', '-b:a', '128k', `docs/bgm/${n}.mp3`], { input: Buffer.from(r.b64, 'base64') });
  console.log(n, r.sec.toFixed(1) + '秒', 'peak', r.peak.toFixed(2), '不正値', r.bad);
}
await b.close(); await srv.close();
