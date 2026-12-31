import { readdirSync, writeFileSync } from 'node:fs'; import { packed } from './tools/pack.mjs';
// 版の日付（日本時間）。はじまりの画面に出し、どの版で遊んでいるか分かるようにする
const d = new Date(Date.now() + 9 * 3600e3), two = (n) => String(n).padStart(2, '0');
// ビルドの最後に、写したモデルを小さくしたものへ入れかえる（public の元は変えない）
let out = '', write = true; const small = { name: 'small-models', apply: 'build', configResolved(c) { out = c.build.outDir; write = c.build.write !== false; }, closeBundle() { if (write) for (const s of ['', 'youkai/']) for (const f of readdirSync('public/models/' + s)) if (f.endsWith('.glb')) writeFileSync(`${out}/models/${s}${f}`, packed(`public/models/${s}${f}`)); } };
export default { plugins: [small], build: { outDir: process.env.DIST || 'dist' }, define: { __BUILT__: JSON.stringify(`${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} の版`) } };
