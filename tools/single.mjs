// 1ファイル版を作る。node tools/single.mjs → single/mawari-youroku.html（通信なしで開ける控え。大きいのでリポジトリには入れない。遊ぶ用は tools/site.mjs）
import { build } from 'vite';
import { gzipSync } from 'node:zlib'; import { enc7 } from '../src/b7.js'; import { packed } from './pack.mjs';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const { output } = await build({ logLevel: 'error', build: { write: false, modulePreload: false, assetsInlineLimit: 1e9, chunkSizeWarningLimit: 1e5, rolldownOptions: { output: { codeSplitting: false } } } });
const js = output.filter((o) => o.type === 'chunk'), css = output.filter((o) => o.fileName.endsWith('.css'));
if (js.length !== 1 || css.length !== 1) throw new Error('1つにまとまっていない: ' + output.map((o) => o.fileName));
const style = String(css[0].source).replace(/url\(\/fonts\/([\w-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync('public/fonts/' + f, 'base64')})`);
const models = [...readdirSync('public/models'), ...readdirSync('public/models/youkai').map((f) => 'youkai/' + f)].filter((f) => f.endsWith('.glb'));
const face = readdirSync('public/faces').map((f) => `<script type="text/plain" id="face-${f.slice(0, -5)}">data:image/webp;base64,${readFileSync('public/faces/' + f, 'base64')}</script>`).join('\n');
const glb = models.map((f) => `<script type="text/plain" id="glb-${f.slice(0, -4)}">${enc7(gzipSync(packed('public/models/' + f), { level: 9 }))}</script>`).join('\n');
const bgm = readdirSync('public/bgm').filter((f) => f.endsWith('.mp3')).map((f) => `<script type="text/plain" id="bgm-${f.slice(0, -4)}">${enc7(readFileSync('public/bgm/' + f))}</script>`).join('\n');
const se = readdirSync('public/se').filter((f) => f.endsWith('.mp3')).map((f) => `<script type="text/plain" id="se-${f.slice(0, -4)}">${enc7(readFileSync('public/se/' + f))}</script>`).join('\n');
let html = String(output.find((o) => o.fileName === 'index.html').source).replace(/<script[^>]*src=[^>]*><\/script>/g, '').replace(/<link[^>]*rel="(stylesheet|modulepreload)"[^>]*>/g, '');
html = html.replace('</head>', () => `<style>${style}</style>\n</head>`).replace('</body>', () => `<!--PACK-->\n${face}\n<script type="module">${js[0].code.replace(/<\/script/gi, '<\\/script')}</script>\n</body>`);
const left = html.match(/(?:src|href)="(?!data:|#|\$)[^"]+"|url\(\/[^)]*\)/g); if (left) throw new Error('外の読み込みが残っている: ' + left);
mkdirSync('single', { recursive: true }); html = html.replace('<!--PACK-->', () => `${glb}\n${bgm}\n${se}`); writeFileSync('single/mawari-youroku.html', html); const size = Buffer.byteLength(html); if (size > 98e6) throw new Error('GitHubの上限（100MB）に近すぎる'); console.log('single/mawari-youroku.html', (size / 1048576).toFixed(1) + 'MB');
