// メインテーマと、里・野・戦闘の曲を確かめる: 始まり・くり返しのつなぎ目・切りかわり・続きから鳴る・画面を閉じた時。node tools/bgm-check.mjs [つなぎ目の音の出力.wav]
import { begin as start } from './begin.mjs';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), wav = process.argv[2];
const srv = await preview({ preview: { port: 5661 }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'] });
const p = await (await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const G = (f, a) => p.evaluate(f, a), ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, st = () => G(() => { const { song, ...o } = game.musicState(); return o; });
const fight = async (id) => { await G((k) => { game.fight(game.foes.list.find((f) => f.d.id === k), false); }, id); await p.waitForFunction(() => game.mode === 'battle'); }, out = async () => { await p.waitForFunction(() => { document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); return game.mode === 'walk'; }, null, { polling: 100 }); };
await p.addInitScript(() => { for (const t of ['touchend', 'click']) addEventListener(t, () => { window.fingerUp = performance.now(); }, true); }); await p.goto('http://localhost:5661/'); await p.waitForSelector('#tapstart');
// はじまりの画面: ふれるまでは鳴らず、ふれるとメインテーマ。名前を決める間も続き、冒険が始まると手放す
ok((await G(() => game.musicState().now)) === null, 'ふれる前は、まだ鳴らない'); await p.waitForTimeout(800); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); await p.touchscreen.tap(195, 300); const t0 = Date.now(); await p.waitForFunction(() => game.musicState().now === 'main' && game.musicState().playing === 'started'); console.log('ふれてから鳴るまで', Date.now() - t0, 'ms');
ok(await p.locator('#tapstart').count() === 0 && await p.getByRole('button', { name: '冒険をはじめる' }).isVisible(), 'ふれると、メインテーマが鳴り、えらぶボタンが出る'); await seam('メインテーマ', wav && wav.replace('.wav', '-main.wav'));
await p.getByRole('button', { name: '冒険をはじめる' }).tap(); await p.waitForTimeout(500); ok((await st()).now === 'main' && await G(async () => { const c = game.musicState().song.context.rawContext, a = c.currentTime; await new Promise((r) => setTimeout(r, 300)); return c.currentTime > a; }), '名前を決める間も、流れつづける'); await p.reload(); await p.waitForSelector('#tapstart'); await p.touchscreen.tap(195, 300); await p.waitForFunction(() => game.musicState().now === 'main');
await start(p);
await p.waitForFunction(() => game.musicState().loaded.includes('battle')); await p.waitForFunction(() => game.musicState().loaded.length === 3 && !game.musicState().loaded.includes('main')); ok(true, '冒険が始まると、メインテーマは手放す（メモリをあける）'); ok((await st()).now === 'town' && (await st()).playing === 'started', '里で、里の曲が鳴る'); await p.waitForTimeout(1500); await seam('里', wav && wav.replace('.wav', '-town.wav'));
await G(() => { game.foes.calm(1e9); game.go(0.4, -21.5); }); await p.waitForFunction(() => game.musicState().now === 'field'); await p.waitForTimeout(1500); ok((await st()).playing === 'started' && (await st()).at === 0, '野に出ると、野の曲に切りかわる'); await seam('野', wav && wav.replace('.wav', '-field.wav'));
await fight('k2'); await p.waitForTimeout(600); ok((await st()).now === 'battle' && (await st()).playing === 'started', '通常戦闘で、戦闘の曲に切りかわる'); await seam('戦闘', wav);
// 本物の再生の部品と設定のまま、くり返しの前後を先取りして書き出し、元の曲の続き方とくらべる
async function seam(name, wav) {
const r = await G(async () => {
  const pl = game.musicState().song, buf = pl.buffer.get(), sr = buf.sampleRate, [a, b] = [pl.loopStart, pl.loopEnd], len = 8, c = new OfflineAudioContext(2, len * sr, sr), s = c.createBufferSource();
  s.buffer = buf; s.loop = pl.loop; s.loopStart = a; s.loopEnd = b; s.connect(c.destination); s.start(0, b - 4); const o = await c.startRendering(), x = o.getChannelData(0), y = buf.getChannelData(0);
  const step = (d, i, n) => { let m = 0; for (let k = i - n; k < i + n; k++) m = Math.max(m, Math.abs(d[k + 1] - d[k])); return m; }, rms = (d, i, n) => { let q = 0; for (let k = i; k < i + n; k++) q += d[k] * d[k]; return Math.sqrt(q / n); };
  const seam = 4 * sr; let e = 0, w = 0; for (let k = -Math.round(sr * .1); k < sr * .5; k++) { const t = y[Math.round(b * sr) + k]; e += (x[seam + k] - t) ** 2; w += t * t; }
  const f = Array.from({ length: x.length }, (_, k) => [x[k], o.getChannelData(1)[k]]).flat();
  return { loop: b - a, dur: buf.duration, jump: step(x, seam, 60), usual: step(x, seam - sr, sr / 2), before: rms(x, seam - sr / 2, sr / 2), after: rms(x, seam, sr / 2), err: Math.sqrt(e / w), sr, f };
});
if (wav) { const d = Buffer.from(Int16Array.from(r.f, (v) => Math.max(-1, Math.min(1, v)) * 32767).buffer), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.sr, 24); h.writeUInt32LE(r.sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); writeFileSync(wav, Buffer.concat([h, d])); }
delete r.f; console.log(JSON.stringify(r)); ok(r.jump <= r.usual, name + 'の曲: つなぎ目にプチッという段差がない'); ok(r.err < 0.15, `つなぎ目のあとが、とぎれず続く演奏と同じ（ちがい ${(r.err * 100).toFixed(1)}%）`);
}
await G(() => game.music('quadra')); await p.waitForFunction(() => game.musicState().now === 'quadra' && game.musicState().playing === 'started'); await seam('クアドラ戦', wav && wav.replace('.wav', '-quadra.wav')); await G(() => game.music('battle')); await p.waitForFunction(() => game.musicState().now === 'battle'); await p.waitForTimeout(1800); ok(!(await st()).loaded.includes('quadra'), 'クアドラ戦の曲は、鳴り終えると手放す');
await G(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }); await p.waitForTimeout(300); const ctx = () => G(() => game.musicState().song.context.rawContext.state); ok(await ctx() === 'suspended', '画面を閉じている間は止まる');
await G(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }); await p.waitForTimeout(300); ok(await ctx() === 'running', '戻ると続きが鳴る');
await G(() => game.view.b.end('flee')); await p.waitForTimeout(100); ok((await st()).now !== 'battle', '戦闘が終わると止まる'); await out(); await p.waitForFunction(() => game.musicState().now === 'field'); const at = (await st()).at; ok(at > 1 && at < 60, `野の曲は、続き（${at.toFixed(1)}秒）から鳴る`);
await G(() => game.go(0, 9)); await p.waitForFunction(() => game.musicState().now === 'town'); const bt = (await st()).at; ok(bt > 1, `里にもどると、里の曲が続き（${bt.toFixed(1)}秒）から鳴る`); await G(() => game.go(0.4, -21.5)); await p.waitForFunction(() => game.musicState().now === 'field');
await fight('k2'); await p.waitForTimeout(300); ok((await st()).playing === 'started', '次の戦闘でも、また頭から鳴る'); await G(() => game.view.b.end('flee')); await out();
// iPhoneのきまりをまねる: 指を離した時でないと音を戻せない。画面を閉じて戻り、タップしたらまた鳴るか
const hide = (h) => G((v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }, h), tap = () => p.touchscreen.tap(195, 200);
const moving = () => G(async () => { const c = game.musicState().song.context.rawContext, a = c.currentTime; await new Promise((r) => setTimeout(r, 300)); return c.state === 'running' && c.currentTime > a && game.musicState().playing === 'started'; });
await p.waitForFunction(() => game.mode === 'walk' && game.musicState().now); await p.waitForTimeout(5200);
await G(() => { const P = AudioContext.prototype, r = P.resume; P.resume = function () { return performance.now() - (window.fingerUp || -1e9) < 500 ? r.call(this) : Promise.reject(new DOMException('gesture', 'NotAllowedError')); }; });
await hide(true); await p.waitForTimeout(300); await hide(false); await p.waitForTimeout(300); ok(!await moving(), '（まね）戻っただけでは、音が戻らない機種'); await tap(); await p.waitForTimeout(600); ok(await moving(), '閉じて戻ったあと、タップ1回でまた曲が流れる');
await p.waitForTimeout(300); await G(() => { const c = game.musicState().song.context.rawContext; window.oldAudio = c; c.resume = () => Promise.resolve(); (c._nativeContext || c).resume = () => Promise.resolve(); });
const was = await st(); await hide(true); await p.waitForTimeout(300); await hide(false); await tap(); await p.waitForTimeout(600); await tap(); await p.waitForTimeout(700); ok(await moving() && await G(() => game.musicState().song.context.rawContext !== window.oldAudio), '音の土台がこわれた機種でも、2回めのタップで作り直して流れる'); ok((await st()).now === was.now && (await st()).at > 0, '作り直しても、同じ曲の続きから');
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3)); await br.close(); await srv.close();
