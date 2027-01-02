// 友達に遊んでもらう公開用の中身を作る。node tools/pages.mjs 出力先（完成したゲームだけ。素材の元・道具・記録は入れない）
import { cpSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs'; import { build } from 'vite';
const out = process.argv[2]; if (!out) throw new Error('出力先を書いてください');
for (const f of ['assets', 'bgm', 'faces', 'fonts', 'models', 'se']) rmSync(`${out}/${f}`, { recursive: true, force: true });
await build({ base: './', logLevel: 'error', build: { outDir: out, emptyOutDir: false } });
const pkg = JSON.parse(readFileSync('package.json')).dependencies, lic = (n) => readdirSync(`node_modules/${n}`).find((f) => /^licen[sc]e/i.test(f));
writeFileSync(`${out}/LICENSES.txt`, `カギキングの里で使っているもの\n\n${Object.keys(pkg).map((n) => `==== ${n} ${pkg[n]} ====\n${readFileSync(`node_modules/${n}/${lic(n)}`, 'utf8').trim()}\n`).join('\n')}\n==== M PLUS Rounded 1c（使う文字だけに絞ったもの） ====\n${readFileSync('public/fonts/LICENSE.txt', 'utf8').trim()}\n`);
writeFileSync(`${out}/README.md`, '# カギキングの里\n\nスマホの縦画面で遊ぶ、オリジナルのRPGです。\n\n- キャラクター・モデル・効果音: オリジナル\n- BGM: Geminiで生成\n- 使っている部品と書体の利用条件: `LICENSES.txt`\n\nゲームの中身（モデル・絵・曲・プログラム）の転載や再利用は、ご遠慮ください。\n');
writeFileSync(`${out}/.nojekyll`, '');
