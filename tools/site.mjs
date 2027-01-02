// 遊ぶ用のページを作る。node tools/site.mjs → play/mawari-youroku.html（軽い入口）と play/{assets,models,bgm,se,faces,fonts}
// はじめに要る分だけ読み、妖・島・曲・技の音は 使う時に読む。URLは前と同じなので、日記（セーブ）もそのまま。変わったファイルだけ書きかえる
import { build } from 'vite'; import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path';
const T = mkdtempSync(join(tmpdir(), 'play-')), P = 'play', DIRS = ['models', 'bgm', 'se', 'faces', 'fonts'], walk = (d, at = '') => (existsSync(join(d, at)) ? readdirSync(join(d, at), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d, join(at, e.name)) : [join(at, e.name)])) : []);
await build({ base: './', logLevel: 'error', build: { outDir: T, emptyOutDir: true, chunkSizeWarningLimit: 1e5 } });
let n = 0, all = 0; const put = (f, to) => { const b = readFileSync(join(T, f)), o = join(P, to); all += b.length; if (b.length > 45e6) throw new Error(f + ' が大きすぎる（GitHubの上限は100MB）'); if (/(^|\/)[_.]/.test(to)) throw new Error(to + ' は、公開のしくみが 読みとばす名前'); if (existsSync(o) && readFileSync(o).equals(b)) return; mkdirSync(dirname(o), { recursive: true }); writeFileSync(o, b); n++; };
// プログラムは、1つ前の版の分も のこす（開いたままの人が、あとから読む部品を なくさないように）
const list = join(P, 'assets/now.json'), was = existsSync(list) ? JSON.parse(readFileSync(list)) : [], now = walk(join(T, 'assets')); for (const f of walk(join(P, 'assets'))) if (f !== 'now.json' && !was.includes(f) && !now.includes(f)) rmSync(join(P, 'assets', f));
for (const f of now) put(join('assets', f), join('assets', f)); writeFileSync(list, JSON.stringify(now));
for (const d of DIRS) { const fs = walk(join(T, d)); for (const f of walk(join(P, d))) if (!fs.includes(f)) rmSync(join(P, d, f)); for (const f of fs) put(join(d, f), join(d, f)); }
const left = readFileSync(join(T, 'index.html'), 'utf8').match(/(?:src|href)="\/[^"]*"/g); if (left) throw new Error('場所が合わない: ' + left); put('index.html', 'mawari-youroku.html'); rmSync(T, { recursive: true });
console.log(`play/ 全部で ${(all / 1e6).toFixed(1)}MB・書きかえ ${n}本・入口 ${(statSync(join(P, 'mawari-youroku.html')).size / 1e3).toFixed(0)}KB`);
