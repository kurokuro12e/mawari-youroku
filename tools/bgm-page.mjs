// 曲をまとめて聴くページを作る。node tools/bgm-page.mjs → play/bgm.html（通信なしで開ける。作者の試聴用で、配らない）
// くり返す所と音量は、ゲームと同じもの（src/audio.js の BGM）を使う
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
const code = readFileSync('src/audio.js', 'utf8').match(/^const BGM = (\{.*?\});/m)[1], BGM = new Function(`return ${code}`)();
const LIST = [
  ['main', 'メインテーマ', 'はじまりの画面', '#f2b638'], ['town', '里', 'めぐり里を歩いている時', '#ff8f5a'], ['field', '野', '野や塔を歩いている時', '#5fc454'], ['yoi', '宵あかり島', '夜の あそび場「宵あかり島」を歩いている時', '#b06ad8'], ['kuro', 'くろがね村', 'さびた村の島「くろがね村」を歩いている時', '#c8825a'], ['kaze', 'かざおり島', '砂漠の島「かざおり島」を歩いている時', '#f0a848'], ['hono', 'ほむら谷', '火の谷「ほむら谷」を歩いている時', '#e8603a'], ['yuki', 'しろあかり峰', '雪の峰「しろあかり峰」を歩いている時', '#7fc4e8'], ['battle', '通常戦闘', '野の妖・ランクAとの戦い', '#4b9be0'],
  ['boss', 'ボス戦', '大風のヌシ・巨大ヌシ・物語のボスとの戦い', '#7d8bd8'], ['rival', 'ライバル戦', 'ライバルとの勝負（6体の入れかえ戦も）', '#2fb8a6'], ['master', '輪守戦', '島の強者「輪守」との勝負', '#f07a4a'], ['gang', 'サビ団戦', 'さび色の組織「サビ団」との戦い（団員・幹部・首領）', '#b5562a'], ['quadra', 'クアドラ戦', '機神斬鬼クアドラとの戦い', '#d8324a'], ['houou', '鳳凰戦', '鳳凰との戦い', '#ff9a2e'], ['tenshou', '悟空戦', 'ゴクウテンセイとの戦い', '#ff6a2a'],
];
const files = readdirSync('public/bgm').map((f) => f.replace('.mp3', '')), lost = files.filter((f) => !LIST.some((l) => l[0] === f)); if (lost.length || LIST.some((l) => !files.includes(l[0]) || !BGM[l[0]])) throw new Error('一覧と曲のファイルが合わない: ' + lost);
const songs = LIST.map(([id, name, where, color]) => ({ id, name, where, color, loop: BGM[id].loop, db: BGM[id].db }));
const cards = songs.map((s) => `<li class="song" id="s-${s.id}" style="--c:${s.color}"><button class="play" aria-label="${s.name}を再生"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M7 4.2v15.6a1 1 0 0 0 1.5.9l12.6-7.8a1 1 0 0 0 0-1.8L8.5 3.3A1 1 0 0 0 7 4.2z"/><path class="i-stop" d="M6 4h4.4v16H6zM13.6 4H18v16h-4.4z"/></svg></button><div class="text"><h2>${s.name}</h2><p>${s.where}</p></div><div class="more"><div class="line"><input type="range" min="0" max="1000" value="0" aria-label="${s.name}の再生位置"><i class="mark"></i></div><div class="row"><span class="time">0:00</span><button class="seam">つなぎ目を聴く</button></div></div></li>`).join('\n');
const data = songs.map((s) => `<script type="text/plain" id="d-${s.id}">${readFileSync(`public/bgm/${s.id}.mp3`, 'base64')}</script>`).join('\n');
mkdirSync('play', { recursive: true }); const d = new Date(Date.now() + 9 * 3600e3), two = (n) => String(n).padStart(2, '0'), ver = `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} の版・全${songs.length}曲`;      // 日本時間。ゲームの はじまりの画面と同じ書き方
writeFileSync('play/bgm.html', `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#1d1b45"><title>カギキングの里 BGM試聴</title>
<style>
*{box-sizing:border-box;margin:0}html{background:#1d1b45;-webkit-text-size-adjust:100%}
body{font-family:"Hiragino Maru Gothic ProN","BIZ UDPGothic","Hiragino Sans","Noto Sans JP",sans-serif;color:#2a1626;max-width:520px;margin:0 auto;padding:calc(20px + env(safe-area-inset-top)) 14px calc(28px + env(safe-area-inset-bottom))}
header{color:#fff8e6;padding:0 4px 16px}h1{font-size:24px;font-weight:800;line-height:1.3}header p{font-size:14px;line-height:1.6;margin-top:6px;color:#d9d6f5}
#ver{font-weight:800;color:#ffe08a}ul{list-style:none;padding:0;display:grid;gap:10px}
.song{display:grid;grid-template-columns:56px 1fr;gap:0 14px;align-items:center;background:#fffaf0;border:3px solid #2a1626;border-radius:18px;padding:10px 12px}
.song.on{border-color:#f2b638}
button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.play{width:56px;height:56px;border-radius:50%;border:3px solid #2a1626;background:var(--c);display:grid;place-items:center;padding:0;box-shadow:inset 0 3px 0 #ffffff80,0 3px 0 #2a1626}.play:active{transform:translateY(2px);box-shadow:inset 0 3px 0 #ffffff80,0 1px 0 #2a1626}
.play svg{width:28px;height:28px;fill:#fff;stroke:#2a1626;stroke-width:1.6;paint-order:stroke;stroke-linejoin:round}.i-stop,.on .i-play{display:none}.on .i-stop{display:block}.wait .play{opacity:.55}
h2{font-size:19px;font-weight:800;line-height:1.3}.text p{font-size:13px;color:#6a5866;line-height:1.5}
.more{grid-column:1/-1;display:none;padding-top:8px}.on .more,.held .more{display:block}
.line{position:relative;height:44px;display:flex;align-items:center}input[type=range]{width:100%;height:44px;margin:0;accent-color:var(--c);background:none}
.mark{position:absolute;top:3px;width:2px;height:9px;background:#2a1626;border-radius:1px;pointer-events:none}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px}.time{font-size:14px;font-variant-numeric:tabular-nums}
.seam{min-height:44px;padding:0 16px;border-radius:12px;border:2px solid #2a1626;background:#fff;font-size:14px;font-weight:700}.seam:active{background:#ffe9b0}
button:focus-visible,input:focus-visible{outline:3px solid #4b9be0;outline-offset:2px}
footer{color:#d9d6f5;font-size:13px;line-height:1.7;padding:16px 4px 0}#err{color:#ffd0c8;font-size:14px;padding:0 4px 10px}#err:empty{display:none}
</style></head><body>
<header><h1>カギキングの里<br>BGM試聴</h1><p>ゲームと同じ音量・同じくり返しで流れます。1曲を再生すると、ほかの曲は止まります。</p><p id="ver">${ver}</p></header>
<p id="err" role="status"></p>
<ul>
${cards}
</ul>
<footer>「つなぎ目を聴く」は、くり返す所の6秒前から再生します。バーの上の小さな印が、くり返しで もどる所です。<br>音が出ない時は、スマホの消音スイッチと音量を確かめてください。</footer>
${data}
<script>
const SONGS = ${JSON.stringify(songs.map(({ id, loop, db }) => ({ id, loop, db })))};
let ctx, cur = null, seq = 0;                                     // cur = いま鳴っている（または止めてある）曲
const $ = (id) => document.getElementById(id), box = (s) => $('s-' + s.id), mmss = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const at = () => { if (!cur) return 0; if (!cur.src) return cur.pos; const [a, b] = cur.loop, t = cur.pos + ctx.currentTime - cur.from; return t < b ? t : a + (t - a) % (b - a); };
function halt() { if (!cur || !cur.src) return; cur.pos = at(); cur.src.onended = null; cur.src.stop(); cur.src.disconnect(); cur.src = null; box(cur).classList.remove('on'); box(cur).classList.add('held'); box(cur).querySelector('.play').setAttribute('aria-label', box(cur).querySelector('h2').textContent + 'を再生'); }
async function play(s, from) {
  const n = ++seq; $('err').textContent = ''; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume();
  halt(); const el = box(s);
  if (!cur || cur.id !== s.id) {
    if (cur) box(cur).classList.remove('held'); cur = null; document.querySelectorAll('.wait').forEach((e) => e.classList.remove('wait')); el.classList.add('wait');
    try {
      const bin = atob($('d-' + s.id).textContent), b = new Uint8Array(bin.length); for (let i = 0; i < b.length; i++) b[i] = bin.charCodeAt(i);
      const buf = await new Promise((ok, no) => { const p = ctx.decodeAudioData(b.buffer, ok, no); p && p.catch && p.catch(no); }); if (n !== seq) return;   // 読んでいる間に、ほかの曲が選ばれた
      cur = { ...s, buf, pos: 0 };
    } catch { if (n === seq) $('err').textContent = 'この曲を読み込めませんでした。もう一度おしてください。'; el.classList.remove('wait'); return; }
    el.classList.remove('wait'); el.querySelector('.mark').style.left = 'calc(8px + (100% - 16px) * ' + s.loop[0] / s.loop[1] + ')';
  }
  if (from !== undefined) cur.pos = from; const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = Math.pow(10, (s.db + 11) / 20); src.buffer = cur.buf; src.loop = true; src.loopStart = s.loop[0]; src.loopEnd = s.loop[1]; src.connect(g); g.connect(ctx.destination); src.start(0, cur.pos); cur.src = src; cur.from = ctx.currentTime;
  el.classList.add('on'); el.classList.remove('held'); el.querySelector('.play').setAttribute('aria-label', el.querySelector('h2').textContent + 'を止める');
}
for (const s of SONGS) {
  const el = box(s), bar = el.querySelector('input');
  el.querySelector('.play').onclick = () => (cur && cur.id === s.id && cur.src ? (seq++, halt()) : play(s));
  el.querySelector('.seam').onclick = () => play(s, s.loop[1] - 6);
  bar.oninput = () => { bar.held = true; el.querySelector('.time').textContent = mmss(bar.value / 1000 * s.loop[1]) + ' / ' + mmss(s.loop[1]); };
  bar.onchange = () => { bar.held = false; play(s, Math.min(bar.value / 1000, 0.999) * s.loop[1]); };
}
setInterval(() => { if (!cur) return; const bar = box(cur).querySelector('input'); if (bar.held) return; const t = at(); bar.value = t / cur.loop[1] * 1000; box(cur).querySelector('.time').textContent = mmss(t) + ' / ' + mmss(cur.loop[1]); }, 200);
document.addEventListener('touchend', () => { if (ctx && cur && cur.src && ctx.state !== 'running') ctx.resume(); });   // 画面を閉じて戻ったあとは、ふれると続きが鳴る
window.bgm = { get now() { return cur && cur.src ? cur.id : null; }, at, get peak() { return cur; }, get ctx() { return ctx; } };
</script></body></html>
`);
console.log(`play/bgm.html ${(statSync('play/bgm.html').size / 1e6).toFixed(1)}MB ${songs.length}曲`);
