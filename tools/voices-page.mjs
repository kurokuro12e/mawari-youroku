// 声の聞き比べページを作る。node tools/voices-page.mjs 音のフォルダ → play/voices.html（作者の試聴用。ゲーム本編には入れていない）
// 音は tools/voices.py で作る。顔の絵は public/faces のもの
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { FOES, UNITS } from '../src/data.js';
const dir = process.argv[2], cast = JSON.parse(readFileSync('tools/voices.json', 'utf8')), ABC = ['a', 'b', 'c'], KIND = [['attack', 'こうげき'], ['waza', 'わざ'], ['hurt', 'やられた']];
const ROLE = { attack: 'こうげき役', guard: 'たて役', heal: 'いやし役', cheer: 'おうえん役' }, clips = {}; const clip = (id) => { clips[id] = readFileSync(`${dir}/${id}.mp3`, 'base64'); return id; };
const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), face = (id, name) => (existsSync(`public/faces/${id}.webp`) ? `<img alt="" src="data:image/webp;base64,${readFileSync(`public/faces/${id}.webp`, 'base64')}">` : `<span class="ini" aria-hidden="true">${esc([...name].pop())}</span>`);
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
const card = (id, name, sub, pic, heads, rows, tag) => `<li class="card" id="k-${id}" data-name="${esc(name)}"><div class="who">${pic}<div><h3>${esc(name)}</h3><p>${esc(sub)}</p></div></div>
<div class="grid"><span></span>${heads.map(([t, s], i) => `<button class="all" data-all="${rows.map((r) => r.ids[i]).join()}" aria-label="${esc(name)}の${t}を つづけて聞く"><b>${t}</b><small>${esc(s)}</small>${PLAY}</button>`).join('')}
${rows.map((r) => `<span class="k">${esc(r.label)}</span>${r.ids.map((c, i) => `<button class="one" data-c="${c}" aria-label="${esc(name)} ${heads[i][0]} ${esc(r.label)}">${esc(r.text[i])}</button>`).join('')}`).join('\n')}
<span class="k">えらぶ</span>${heads.map(([t], i) => `<button class="pick" data-p="${i}" aria-pressed="false">${tag[i]}にする</button>`).join('')}</div><button class="pick none" data-p="x" aria-pressed="false">どれも ちがう</button></li>`;
const people = cast.people.map((p) => card(`p-${p.id}`, p.name, p.note, face(p.face || p.id, p.name.replace(/（.*/, '')), p.voices.map((v, i) => [`声${i + 1}`, v.name]), p.lines.map(([label, text], li) => ({ label, text: [text, text, text], ids: ABC.map((c) => clip(`p-${p.id}-${c}-${li}`)) })), ['声1', '声2', '声3']));
const youkai = cast.youkai.map((y) => { const u = UNITS[y.id] || FOES[y.id]; return card(`y-${y.id}`, u.name, `ランク${(u.rank || FOES[y.id]?.rank)}${u.role ? `・${ROLE[u.role]}` : ''}`, face(y.id, u.name), [['A', 'ことば'], ['B', 'かけ声'], ['C', '鳴き声']], KIND.map(([k, label], i) => ({ label, text: [y.say[i], y.roar[i], '鳴き声'], ids: ABC.map((c) => clip(`y-${y.id}-${c}-${k}`)) })), ['A', 'B', 'C']); });
const names = [...new Set([...cast.people.flatMap((p) => p.voices.map((v) => v.name)), ...cast.youkai.flatMap((y) => [y.a[0], y.b[0]].map((n) => n.split('/')[0]))])];
mkdirSync('play', { recursive: true });
writeFileSync('play/voices.html', `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#1d1b45"><title>カギキングの里 声の聞き比べ</title>
<style>
*{box-sizing:border-box;margin:0}html{background:#1d1b45;-webkit-text-size-adjust:100%;scroll-padding-top:76px}
body{font-family:"Hiragino Maru Gothic ProN","BIZ UDPGothic","Hiragino Sans","Noto Sans JP",sans-serif;color:#2a1626;max-width:560px;margin:0 auto;padding:calc(20px + env(safe-area-inset-top)) 12px calc(110px + env(safe-area-inset-bottom))}
header{color:#fff8e6;padding:0 4px 14px}h1{font-size:24px;font-weight:800;line-height:1.3}header p{font-size:14px;line-height:1.7;margin-top:6px;color:#d9d6f5}header b{color:#ffd766}
button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
nav{position:sticky;top:0;z-index:3;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#1d1b45;padding:8px 0 10px}
nav button{min-height:48px;border-radius:14px;border:3px solid #2a1626;background:#8d88c4;font-weight:800;font-size:15px}nav button[aria-selected=true]{background:#f2b638}
ul{list-style:none;padding:0;display:grid;gap:14px}[hidden]{display:none!important}
.card{background:#fffaf0;border:3px solid #2a1626;border-radius:18px;padding:12px 10px}.card.set{border-color:#f2b638}
.who{display:flex;gap:12px;align-items:center;padding:0 2px 10px}.who img,.ini{width:60px;height:60px;border-radius:14px;object-fit:cover;background:#dcd6f2;flex:none}.ini{display:grid;place-items:center;font-size:28px;font-weight:800;color:#5b4f9a}h3{font-size:19px;line-height:1.3}.who p{font-size:13px;color:#6a5866;line-height:1.5}
.grid{display:grid;grid-template-columns:58px repeat(3,minmax(0,1fr));gap:6px;align-items:stretch}.k{font-size:12px;font-weight:700;align-self:center;line-height:1.35;color:#5a4856}
.all,.one,.pick{border:2px solid #2a1626;border-radius:12px;min-height:48px;padding:6px 4px;line-height:1.3}
.all{background:#4b9be0;color:#fff;position:relative;display:grid;justify-items:center;gap:1px;box-shadow:inset 0 2px 0 #ffffff70,0 2px 0 #2a1626}.all b{font-size:16px}.all small{font-size:11px;font-weight:700;overflow-wrap:anywhere}.all svg{width:16px;height:16px;fill:#fff}
.one{background:#fff;font-size:13px;font-weight:700;overflow-wrap:anywhere}.one.on,.all.on{background:#ffd766;color:#2a1626}.all.on svg{fill:#2a1626}.one:active,.pick:active{background:#ffe9b0}
.pick{background:#eee6da;font-size:13px;font-weight:800}.pick[aria-pressed=true]{background:#2fa86a;color:#fff}.none{width:100%;margin-top:6px;min-height:44px}
button:focus-visible{outline:3px solid #4b9be0;outline-offset:2px}
aside{position:fixed;left:0;right:0;bottom:0;background:#fffaf0;border-top:3px solid #2a1626;padding:8px 12px calc(8px + env(safe-area-inset-bottom));z-index:4}aside div{max-width:536px;margin:0 auto;display:flex;gap:8px;align-items:center}aside p{flex:1;font-size:14px;font-weight:700;line-height:1.4}aside button{min-height:48px;padding:0 16px;border-radius:14px;border:3px solid #2a1626;background:#f2b638;font-weight:800}aside #stop{background:#fff}
footer{color:#d9d6f5;font-size:13px;line-height:1.8;padding:20px 4px 0}footer h2{font-size:15px;color:#fff8e6;margin-top:12px}#out{width:100%;min-height:150px;margin-top:10px;border-radius:12px;padding:10px;font:inherit;font-size:14px}
#err{color:#ffd0c8;font-size:14px;padding:0 4px 8px}#err:empty{display:none}
</style></head><body>
<header><h1>カギキングの里<br>声の聞き比べ</h1><p>文字のボタンで1つずつ、青いボタンで上から つづけて聞けます。気に入った声を「にする」で えらび、さいごに下の「結果をコピー」で送ってください。<br><b>ゲームには、まだ入っていません。</b></p></header>
<p id="err" role="status"></p>
<nav role="tablist"><button role="tab" aria-selected="true" aria-controls="t-p" id="n-p">人の感嘆語（${people.length}人）</button><button role="tab" aria-selected="false" aria-controls="t-y" id="n-y">妖の攻撃（${youkai.length}体）</button></nav>
<ul id="t-p" role="tabpanel" aria-labelledby="n-p">
${people.join('\n')}
</ul>
<ul id="t-y" role="tabpanel" aria-labelledby="n-y" hidden>
${youkai.join('\n')}
</ul>
<footer><textarea id="out" readonly aria-label="えらんだ結果" hidden></textarea>
<h2>声の種類</h2>A ことば＝人の声で しゃべる。B かけ声＝人の声を 低く・高くしたり、うなりを足したもの。C 鳴き声＝このゲームのために 計算で作った、自作の音。
<h2>使うときの約束</h2>人の声と、AとBは、無料の音声合成ソフト「VOICEVOX」で作りました。ゲームに入れる時は、下の名前を ゲームの中に書く必要があります。Bのように声を変えてよいかは、えらんだあとに それぞれの規約で確かめます。Cは名前を書かずに使えます。<br>${names.map((n) => `VOICEVOX:${esc(n)}`).join('、')}
<h2>音が出ない時</h2>スマホの消音スイッチと音量を確かめてください。</footer>
<aside><div><p id="n">まだ えらんでいません</p><button id="stop" hidden>止める</button><button id="copy">結果をコピー</button></div></aside>
<script type="application/json" id="clips">${JSON.stringify(clips)}</script>
<script>
const $ = (id) => document.getElementById(id), all = (q, e = document) => [...e.querySelectorAll(q)], C = JSON.parse($('clips').textContent), KEY = 'kagiking-voice-test', bufs = {};
let ctx, src = null, seq = 0, picks = {}; try { picks = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
async function load(id) { if (bufs[id]) return bufs[id]; const s = atob(C[id]), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return (bufs[id] = await new Promise((ok, no) => { const p = ctx.decodeAudioData(b.buffer, ok, no); p && p.catch && p.catch(no); })); }
function halt() { seq++; if (src) { src.onended = null; try { src.stop(); } catch {} src = null; } all('.on').forEach((e) => e.classList.remove('on')); $('stop').hidden = true; }
async function play(ids, from) {
  halt(); const n = seq; $('err').textContent = ''; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); if (from) from.classList.add('on'); $('stop').hidden = ids.length < 2;
  try { for (const id of ids) { const b = await load(id); if (n !== seq) return; const e = document.querySelector('[data-c="' + id + '"]'); e.classList.add('on'); await new Promise((r) => { src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.onended = r; src.start(); window.voice = { id, at: ctx.currentTime, sec: b.duration }; }); if (n !== seq) return; e.classList.remove('on'); if (ids.length > 1) await new Promise((r) => setTimeout(r, 260)); if (n !== seq) return; } halt(); }
  catch { if (n === seq) { halt(); $('err').textContent = 'この声を読み込めませんでした。もう一度おしてください。'; scrollTo(0, 0); } }
}
function paint() { let n = 0; for (const k of all('.card')) { const v = picks[k.id]; if (v !== undefined) n++; k.classList.toggle('set', v !== undefined); all('.pick', k).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === v))); } $('n').textContent = n ? n + '／' + all('.card').length + ' えらんだ' : 'まだ えらんでいません'; }
const result = () => '【声の聞き比べの結果】\\n' + all('.card').filter((k) => picks[k.id] !== undefined).map((k) => k.dataset.name + '＝' + (picks[k.id] === 'x' ? 'どれもちがう' : all('.all', k)[picks[k.id]].querySelector('b').textContent + '（' + all('.all', k)[picks[k.id]].querySelector('small').textContent + '）')).join('\\n');
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.c) play([b.dataset.c]); else if (b.dataset.all) b.classList.contains('on') ? halt() : play(b.dataset.all.split(','), b);
  else if (b.dataset.p) { const k = b.closest('.card').id; if (picks[k] === b.dataset.p) delete picks[k]; else picks[k] = b.dataset.p; try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch {} paint(); }
});
for (const t of ['p', 'y']) $('n-' + t).onclick = () => { halt(); for (const o of ['p', 'y']) { $('t-' + o).hidden = o !== t; $('n-' + o).setAttribute('aria-selected', String(o === t)); } scrollTo(0, 0); };
$('stop').onclick = halt; $('copy').onclick = async () => { const t = result(), o = $('out'); o.value = t; o.hidden = false; try { await navigator.clipboard.writeText(t); $('n').textContent = 'コピーしました！'; setTimeout(paint, 1800); } catch { o.scrollIntoView(); o.focus(); o.select(); $('n').textContent = '文字を長おしして コピーしてください'; } };
paint();
</script></body></html>
`);
console.log(`play/voices.html ${(statSync('play/voices.html').size / 1e6).toFixed(1)}MB 声${Object.keys(clips).length}`);
