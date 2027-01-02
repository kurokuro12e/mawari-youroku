// 技の動きと効果音を合わせて見る試聴サイト。戦闘画面は本編と同じもの（src/battleview.js）を そのまま使い、音だけを ここで重ねる。本編には Bの音が入っている（public/se/）
import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { toonMaterial, outlineUniforms, litAtNight } from '../../src/toon.js'; import { plantDetail } from '../../src/detail.js'; import { seasoned } from '../../src/weather.js'; import { ready, setFetcher, missing, modelKey, allKeys, trim } from '../../src/youkai.js'; import { Stage, BattleView } from '../../src/battleview.js'; import { Battle } from '../../src/battle.js'; import { CUE } from '../../src/cine.js'; import { effectOf } from '../../src/wazabg.js'; import * as R from '../../src/rules.js'; import { UNITS, FOES, kind } from '../../src/data.js';
import META from './se.json'; import './lab.css';
// 音は tools/selab/foley.py が作った物。1つの技に 動き・技・きれいな響き の3本が、4.6秒ずつ続けて入っている
const LEN = 4.6, SR = 44100, PLANS = { a: ['本物の音', '鉄・火・水・風の そのままの音'], b: ['きれいな響き', '本物の音に 弦や鐘を そえる'], g: ['Geminiの音', '自分で作った音を 入れて聞く'] };
const $ = (id) => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, PUB = '../../public/', FOE = ['kakiguma', 'karebaku'];
// ---- 技の一覧。姿ごとに1つ
const LIST = Object.entries(UNITS).flatMap(([id, u]) => [[id, 0, u], ...(u.evo || []).map((e, i) => [id, i + 1, e]), ...(u.peak ? [[id, 1, { ...u, ...u.peak, waza: u.peak.waza || u.waza }, true]] : [])]).map(([id, form, u, peak]) => ({ id, form, peak: !!peak, key: form ? id + (form + 1) : id, name: u.name, waza: u.waza }));
const KIND = { one: '1体', all: '全体', heal: '回復', shield: '守り', cheer: '応援' };
let notes = {}; try { notes = JSON.parse(localStorage.getItem('waza-se2') || '{}') || {}; } catch { /* 覚えられなくても 聴ける */ }
const keep = () => { try { localStorage.setItem('waza-se2', JSON.stringify(notes)); } catch { say('この端末では 印を保存できません。結果は コピーで のこしてください'); } };
const TAG = (n) => (n.plan === 'g' ? 'Gemini' : n.plan.toUpperCase()), note = (k) => (notes[k] ||= { plan: 'b', ok: 0, memo: '' });
let at = 0, slow = false, loop = false, bgmOn = false, run = null, busy = 0, sayT = 0;
const say = (t) => { $('lsay').textContent = t; $('lsay').className = 'on'; clearTimeout(sayT); sayT = setTimeout(() => { $('lsay').className = ''; }, 2600); };
// ---- 画面（本編と同じ描き方）
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), glb = (n) => loader.loadAsync(`../models/${n}.glb`), faces = Object.fromEntries(allKeys().map((k) => [k, `${PUB}faces/${k}.webp`])); setFetcher(glb);
let stage, view, last = 0;
function resize() { const b = $('top').getBoundingClientRect(); if (!b.height || !stage) return; renderer.setSize(b.width, b.height, false); stage.cam.aspect = b.width / b.height; stage.cam.updateProjectionMatrix(); view.resize(); outlineUniforms.uRes.value.set(b.width, b.height); paint(); }
// ---- 音
let ctx, gain, song = null; const made = new Map();
function wakeAudio() { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); gain = ctx.createGain(); gain.gain.value = 0.9; gain.connect(ctx.destination); } if (ctx.state !== 'running') ctx.resume(); }
const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, SR), stems = new Map(), blank = (n) => off.createBuffer(2, n, SR);
const decode = (b) => new Promise((ok, ng) => { const p = off.decodeAudioData(b, ok, ng); p?.catch?.(ng); });
function parts3(key) {        // 3本に分ける。ブラウザによって 頭に すき間が入るので、長さを見て はぶく
  if (!stems.has(key)) { const p = fetch(`se/${key}.mp3`).then((r) => { if (!r.ok) throw new Error(key); return r.arrayBuffer(); }).then(decode).then((b) => { const n = Math.round(LEN * SR), gap = b.length >= n * 3 + 1105 ? 1105 : 0; return [0, 1, 2].map((i) => [0, 1].map((c) => b.getChannelData(Math.min(c, b.numberOfChannels - 1)).subarray(gap + i * n, gap + (i + 1) * n))); }); p.catch(() => stems.delete(key)); stems.set(key, p); if (stems.size > 8) stems.delete(stems.keys().next().value); } return stems.get(key);
}
const loud = (ch) => { const w = SR / 10; let top = 0; for (let i = 0; i + w <= ch[0].length; i += w / 2) { let e = 0; for (let j = i; j < i + w; j += 2) e += ch[0][j] ** 2 + ch[1][j] ** 2; top = Math.max(top, e / w); } return Math.sqrt(top); };
async function build(key, plan) {
  const [m, h, pretty] = await parts3(key), n = m[0].length, buf = blank(n), out = [buf.getChannelData(0), buf.getChannelData(1)], add = (x, g) => { for (const c of [0, 1]) for (let i = 0; i < Math.min(n, x[c].length); i++) out[c][i] += x[c][i] * g; }; let marks = META[key].marks;
  if (plan !== 'g') { add(m, 1); add(h, 1); if (plan === 'b') add(pretty, 1); return { buf, marks }; }
  const g = await clip(key); if (!g) return { buf, marks: [[CUE.bang, '当たる']], none: true }; if (g.mix) add(m, 1); else marks = [[CUE.bang, '当たる']];
  const from = Math.round((g.at - CUE.bang) * SR), x = g.ch.map((c) => { const o = new Float32Array(n); for (let i = Math.max(0, -from); i < n && i + from < c.length; i++) o[i] = c[i + from] * Math.min(1, (n - i) / (SR * 0.4), i / 400); return o; }); add(x, 0.24 / Math.max(loud(x), 0.01)); let top = 0; for (const c of out) for (const v of c) top = Math.max(top, Math.abs(v)); if (top > 0.95) for (const c of out) for (let i = 0; i < n; i++) { const a = Math.abs(c[i]); if (a > 0.6) c[i] = Math.sign(c[i]) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } return { buf, marks };
}
// ---- Geminiなどで作った音を、この端末の中だけに しまう（どこへも送らない）
const store = (mode, f) => new Promise((ok, ng) => { const o = indexedDB.open('waza-se', 1); o.onupgradeneeded = () => o.result.createObjectStore('clip'); o.onerror = () => ng(o.error); o.onsuccess = () => { const t = o.result.transaction('clip', mode), r = f(t.objectStore('clip')); t.oncomplete = () => { ok(r.result); o.result.close(); }; t.onerror = t.onabort = () => { ng(t.error); o.result.close(); }; }; });
const clips = new Map(); async function clip(key) { if (!clips.has(key)) { const d = await store('readonly', (s) => s.get(key)).catch(() => null); if (!d) return null; const b = await decode(d.data.slice(0)); clips.set(key, { ...d, ch: [0, 1].map((c) => b.getChannelData(Math.min(c, b.numberOfChannels - 1))) }); } return clips.get(key); }
const saveClip = (key, g) => store('readwrite', (s) => s.put({ data: g.data, name: g.name, at: g.at, mix: g.mix, hits: g.hits }, key)).catch(() => say('この端末には しまえませんでした。ページを閉じると 消えます'));
function peaks(ch) {        // 音が 急に大きくなる所を さがす（いちばん はっきりした順に 8つまで）
  const w = 441, n = Math.floor(ch[0].length / w), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w; j < (i + 1) * w; j += 2) s += ch[0][j] ** 2 + ch[1][j] ** 2; e[i] = Math.sqrt(s / w); }
  const c = []; for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = 0; j < 12; j++) { a += e[i + j] || 0; b += e[i - 1 - j] || 0; } c.push([(a - b) / 12 * (a / (b + a * 0.1 + 1e-4)) ** 0.5, i * w / SR]); } c.sort((x, y) => y[0] - x[0]); const o = []; for (const [v, t] of c) { if (v <= 0 || o.length > 7) break; if (o.every((q) => Math.abs(q - t) > 0.7)) o.push(t); } return o.length ? o : [0];
}
async function take(file) {
  const key = LIST[at].key; if (!file) return; if (file.size > 60e6) return say('大きすぎます。60MBまでの音を えらんでください'); say('読み込んでいます'); try { const data = await file.arrayBuffer(), b = await decode(data.slice(0)), ch = [0, 1].map((c) => b.getChannelData(Math.min(c, b.numberOfChannels - 1))), hits = peaks(ch), g = { data, name: file.name, hits, at: hits[0], mix: true, ch }; clips.set(key, g); fresh(key); await saveClip(key, g); note(key).plan = 'g'; keep(); gem(); head(); paint(); say('入れました。「動きと合わせて聞く」を おしてください'); } catch { say('この音は 開けませんでした。mp3・m4a・wav・mp4 を ためしてください'); }
}
const fresh = (key) => made.delete(key + 'g');
const ASK = (q) => `「${q.waza.name}」という技の効果音を作ってください。\n\n・音の中身: ${META[q.key].say}。\n・映画の効果音のような、本物の音にしてください。\n・歌、声、メロディ、ドラムのリズムは入れないでください。ピコピコした電子音も使わないでください。\n・流れ: 2秒かけて高まり、一度だけ強く当たり、2秒かけて余韻がきれいに消えます。\n・そのあと1秒 無音にして、少しずつちがう音で 同じ流れを くり返してください。`;
async function gem() { const q = LIST[at], g = await clip(q.key).catch(() => null); if (q !== LIST[at]) return; $('gname').textContent = q.waza.name; $('gask').textContent = ASK(q); $('gedit').hidden = !g; $('gpick').textContent = g ? '別の音に かえる' : '音のファイルを えらぶ'; if (g) { $('gfile').textContent = g.name; $('gwhere').textContent = `当たりに使う所: ${g.at.toFixed(2)}秒（候補 ${g.hits.length}こ）`; $('gmix').setAttribute('aria-pressed', g.mix); } }
const fix = async (f) => { const k = LIST[at].key, g = await clip(k); if (!g) return; f(g); fresh(k); gem(); paint(); saveClip(k, g); };
const sound = (q, plan) => { const k = q.key + plan; if (!made.has(k)) { const p = build(q.key, plan); p.catch(() => made.delete(k)); made.set(k, p); if (made.size > 12) made.delete(made.keys().next().value); } return made.get(k); };
async function bgm(on) {
  bgmOn = on; $('lbgm').setAttribute('aria-pressed', on); if (!on) { song?.src?.stop(); if (song) song.src = null; return; } wakeAudio();
  try { song ||= { buf: await fetch(`${PUB}bgm/battle.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)) }; if (!bgmOn || song.src) return; const s = song.src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.25; s.buffer = song.buf; s.loop = true; s.connect(g); g.connect(ctx.destination); s.start(); } catch { song = null; bgmOn = false; $('lbgm').setAttribute('aria-pressed', false); say('曲を読み込めませんでした'); }
}
// ---- 戦いの用意。まん中に その技の子、両わきに 味方。敵の時計は動かさない
let b, s; function setup(q) {
  const mates = ['haniusa', 'kasakura', 'chochiko'].filter((k) => k !== q.id).slice(0, 2); s = R.newState(); s.partner = 'none'; s.fast = 1; s.party.order = [mates[0], q.id, mates[1], null, null, null]; for (const k of [q.id, ...mates]) { s.party.hp[k] = 1; s.party.form[k] = k === q.id && !q.peak ? q.form : 0; } R.setLv?.(s, 30);
  const team = R.battleParty(s); b = new Battle({ allies: team, foes: FOE, lv: 20, rnd: () => 0.5 }); if (q.peak) { const a = b.allies[1]; Object.assign(a, { u: { ...a.u, ...a.u.peak, hp: a.u.hp, peak: null }, form: 1 }); }
  view.start(b, s, { theme: 'field', waza() {} }); view.pause = 1; reset();
}
function reset() {
  b.ev.length = 0; b.result = null; for (const f of b.foes) { f.hp = f.max = 2600; f.big = 1e9; f.stun = 0; } const q = LIST[at], raise = q.waza.raise; b.allies.forEach((a, i) => { if (a.empty) return; a.gauge = i === 1 ? 100 : 0; a.cast = a.curse = false; a.shield = a.cheer = 0; a.down = !!raise && i !== 1; a.hp = a.down ? 0 : a.max * 0.45; }); for (const e of view.hud.querySelectorAll('.num')) e.remove();
}
const ask = (x) => { const i = (x + LIST.length) % LIST.length; return i; };
async function open(i, auto) {
  stop(); at = ask(i); const q = LIST[at], my = ++busy; head(); location.replace('#' + q.key); $('lab').classList.add('load'); sound(q, note(q.key).plan).catch(() => {}); const keys = [modelKey(q.id, q.form), ...[...FOE, 'haniusa', 'kasakura', 'chochiko'].map((k) => modelKey(k))]; await ready(keys); if (my !== busy) return;
  if (missing(keys).length) say('姿を読み込めませんでした。通信を確かめて、もう一度えらんでください'); setup(q); trim(keys, 10); $('lab').classList.remove('load'); await paint(); if (auto) play();
}
// ---- 再生。音の時計に、動きを合わせる（コマが落ちても ずれない）
async function play() {
  if ($('lab').classList.contains('load')) return; wakeAudio(); stop(); const q = LIST[at], my = ++busy, r = await sound(q, note(q.key).plan).catch(() => null); if (my !== busy) return; if (!r) return say('音を作れませんでした。もう一度おしてください');
  reset(); view.unstage(); const rate = slow ? 0.5 : 1, src = ctx.createBufferSource(); src.buffer = r.buf; src.playbackRate.value = rate; src.connect(gain); const t0 = ctx.currentTime + 0.12; src.start(t0); run = { q, src, t0, rate, sim: 0, on: false, wall: performance.now() + 120, hit: null }; $('lplay').classList.add('on'); $('lplay').setAttribute('aria-label', '止める');
}
function stop() { if (!run) return; try { run.src.stop(); } catch { /* もう終わっている */ } run = null; view?.unstage(); $('cutin').className = ''; $('lplay').classList.remove('on'); $('lplay').setAttribute('aria-label', '再生'); mark(-1); }
const clock = () => { const r = run; if (ctx.state === 'running') return (ctx.currentTime - r.t0 - Math.min(0.3, ctx.outputLatency || ctx.baseLatency || 0)) * r.rate; return (performance.now() - r.wall) / 1000 * r.rate; };
function begin() {
  const a = b.allies[1]; b.begin(1); view.caster = 1; view.cutin(a, a.u.waza.name); view.stage(a); view.bang = () => { view.bang = null; if (run) { run.hit = clock(); run.hitAt = run.sim; } b.waza(1, 1); }; run.on = true;
}
const pace = (r) => { if (r === 1) return; for (const e of [$('cutin'), ...view.hud.querySelectorAll('.num')]) for (const n of e.getAnimations()) n.playbackRate = r; };
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!stage || !b || document.hidden) return;
  if (run) {
    const now = clock(); if (now >= 0) { if (!run.on) begin(); let n = 0; while (run.sim < now && n++ < 40) { const d = Math.min(1 / 60, now - run.sim); run.sim += d; view.tick(d); } pace(run.rate); } else view.tick(dt); mark(now); if (now > LEN - 0.1) { const again = loop; stop(); if (again) play(); }
  } else view.tick(dt);
  b.gauge = 0; renderer.render(stage.scene, stage.cam);
}
// ---- 音の形と、動きの区切り
let wave = null; async function paint() {
  const q = LIST[at], k = q.key + note(q.key).plan, r = await sound(q, note(q.key).plan).catch(() => null); if (!r || k !== LIST[at].key + note(LIST[at].key).plan) return; const c = $('lwave'), B = c.getBoundingClientRect(), p = Math.min(3, devicePixelRatio || 1); if (!B.width) return; c.width = B.width * p; c.height = B.height * p; const g = c.getContext('2d'); g.scale(p, p); const W = B.width, H = B.height, X = (t) => t / LEN * W, base = H - 21;
  for (const [a, z, f, n] of [[0, CUE.move, '#3b3a7c', 'かまえ'], [CUE.move, CUE.last, '#4a3a86', '大きな動き'], [CUE.last, CUE.back, '#6a3a80', '決め'], [CUE.back, LEN, '#2c5a78', '戦闘画面']]) { g.fillStyle = f; g.fillRect(X(a), 0, X(z) - X(a), H); g.fillStyle = '#e9e4ff'; g.font = '700 11px sans-serif'; g.textBaseline = 'middle'; if (X(z) - X(a) > 24) g.fillText(n, X(a) + 4, 9); }
  const d = r.buf.getChannelData(0), e = r.buf.getChannelData(1), n = Math.floor(W / 2); g.fillStyle = '#ffd878'; for (let i = 0; i < n; i++) { let m = 0; const i0 = Math.floor(i / n * d.length), i1 = Math.floor((i + 1) / n * d.length); for (let j = i0; j < i1; j += 7) m = Math.max(m, Math.abs(d[j]), Math.abs(e[j])); const h = Math.max(1, m * (base - 20)); g.fillRect(i * 2, base - h, 1.4, h); }
  g.fillStyle = '#ff7a5a'; g.fillRect(X(CUE.bang) - 1, 17, 2, H - 17); let end = -9; g.font = '700 11px sans-serif'; for (const [t, w] of r.marks.filter((m) => m[1] !== 'しるし').sort((a, z) => (z[1] === '当たる') - (a[1] === '当たる') || a[0] - z[0]).reduce((l, m) => { const w = g.measureText(m[1]).width, x = Math.max(2, Math.min(W - w - 2, X(m[0]) - w / 2)); if (!l.some((o) => x < o.x + o.w + 4 && x + w + 4 > o.x)) l.push({ x, w, s: m[1] }); return l; }, []).map((o) => [o.x, o.s])) { g.fillStyle = w === '当たる' ? '#ffb09a' : '#fff6e0'; g.fillText(w, t, H - 9); end = t; }
}
const mark = (t) => { const e = $('lhead'); e.hidden = t < 0; if (t >= 0) e.style.transform = `translateX(${Math.min(1, t / LEN) * $('lwave').clientWidth}px)`; };
// ---- 下の操作
function head() {
  const q = LIST[at], n = note(q.key); $('lface').src = faces[modelKey(q.id, q.form)]; $('lname').textContent = q.waza.name; $('lunit').textContent = `${q.name}・${effectOf(q.waza)}`; $('lnum').textContent = `${at + 1}/${LIST.length}`; $('labout').textContent = META[q.key].say; for (const e of document.querySelectorAll('#lplan button')) e.setAttribute('aria-pressed', e.dataset.p === n.plan); $('lok').setAttribute('aria-pressed', n.ok === 1); $('lng').setAttribute('aria-pressed', n.ok === -1); $('lmemo').value = n.memo;
}
function list(only = null) {
  const box = $('llist'); box.replaceChildren(...LIST.map((q, i) => { if (only && q.waza.kind !== only) return null; const n = notes[q.key], e = el('button', 'li' + (i === at ? ' now' : '')), im = el('img'); im.src = faces[modelKey(q.id, q.form)]; im.alt = ''; im.loading = 'lazy'; const d = el('div'); d.append(el('b', '', q.waza.name), el('span', '', `${q.name}・${KIND[q.waza.kind]}`)); e.append(im, d, el('i', n?.ok === 1 ? 'ok' : n?.ok === -1 ? 'ng' : '', n?.ok ? `${n.ok === 1 ? '合ってる' : '直したい'} ${TAG(n)}` : '')); e.onclick = () => { sheet(false); wakeAudio(); open(i, true); }; return e; }).filter(Boolean)); for (const e of document.querySelectorAll('#lkind button')) e.setAttribute('aria-pressed', (e.dataset.k || null) === only); const done = LIST.filter((q) => notes[q.key]?.ok); $('lsum').textContent = `印をつけた技 ${done.length}/${LIST.length}`; $('lcopy').disabled = !LIST.some((q) => notes[q.key]?.ok || notes[q.key]?.memo);
}
function sheet(on) { $('lsheet').hidden = !on; if (on) { stop(); list(); document.querySelector('.li.now')?.scrollIntoView({ block: 'center' }); } }
async function copy() {
  const t = ['技の効果音の感想', ...LIST.filter((q) => notes[q.key]?.ok || notes[q.key]?.memo).map((q) => { const n = notes[q.key]; return `・${q.waza.name}（${q.name}）: ${n.plan === 'g' ? 'Gemini' : '案' + n.plan.toUpperCase()} ${n.ok === 1 ? '合ってる' : n.ok === -1 ? '直したい' : 'まだ'}${n.memo ? ` 「${n.memo}」` : ''}`; })].join('\n');
  try { await navigator.clipboard.writeText(t); say('コピーしました。そのまま送ってください'); } catch { const a = $('ltext'); a.hidden = false; a.value = t; a.focus(); a.select(); say('下の文を 長おしして コピーしてください'); }
}
const change = (f) => { const n = note(LIST[at].key); f(n); keep(); head(); };
$('lplay').onclick = () => (run ? (++busy, stop()) : play()); $('lprev').onclick = () => { wakeAudio(); open(at - 1, true); }; $('lnext').onclick = () => { wakeAudio(); open(at + 1, true); };
for (const [k, [n, t]] of Object.entries(PLANS)) { const e = el('button', ''); e.dataset.p = k; e.append(el('b', '', k === 'g' ? n : `${k.toUpperCase()} ${n}`), el('small', '', t)); e.onclick = async () => { const same = note(LIST[at].key).plan === k; wakeAudio(); if (k === 'g' && (same || !await clip(LIST[at].key).catch(() => null))) { stop(); await gem(); $('lgem').hidden = false; return; } change((q) => { q.plan = k; }); paint(); play(); }; $('lplan').append(e); }
$('lslow').onclick = () => { slow = !slow; $('lslow').setAttribute('aria-pressed', slow); if (run) play(); }; $('lloop').onclick = () => { loop = !loop; $('lloop').setAttribute('aria-pressed', loop); if (loop && !run) play(); }; $('lbgm').onclick = () => bgm(!bgmOn);
$('lok').onclick = () => change((n) => { n.ok = n.ok === 1 ? 0 : 1; }); $('lng').onclick = () => change((n) => { n.ok = n.ok === -1 ? 0 : -1; }); $('lmemo').onchange = () => change((n) => { n.memo = $('lmemo').value.trim().slice(0, 80); });
$('gclose').onclick = () => { $('lgem').hidden = true; }; $('gpick').onclick = () => $('ginput').click(); $('ginput').onchange = (e) => { take(e.target.files[0]); e.target.value = ''; }; $('gplay').onclick = () => { $('lgem').hidden = true; change((n) => { n.plan = 'g'; }); paint(); play(); };
$('gcopy').onclick = async () => { try { await navigator.clipboard.writeText($('gask').textContent); say('お願い文を コピーしました。Geminiに はってください'); } catch { const r = document.createRange(); r.selectNodeContents($('gask')); getSelection().removeAllRanges(); getSelection().addRange(r); say('文を 長おしして コピーしてください'); } };
$('gother').onclick = () => fix((g) => { g.at = g.hits[(g.hits.findIndex((h) => Math.abs(h - g.at) < 0.35) + 1) % g.hits.length]; }); $('gback').onclick = () => fix((g) => { g.at = Math.max(0, g.at - 0.03); }); $('gfore').onclick = () => fix((g) => { g.at += 0.03; }); $('gmix').onclick = () => fix((g) => { g.mix = !g.mix; });
$('gdel').onclick = async () => { const k = LIST[at].key; clips.delete(k); fresh(k); await store('readwrite', (s) => s.delete(k)).catch(() => {}); change((n) => { if (n.plan === 'g') n.plan = 'b'; }); gem(); paint(); say('この技の Geminiの音を はずしました'); };
$('lopen').onclick = () => sheet(true); $('lclose').onclick = () => sheet(false); $('lcopy').onclick = copy; for (const [k, n] of [['', 'ぜんぶ'], ...Object.entries(KIND)]) { const e = el('button', '', n); e.dataset.k = k; e.onclick = () => list(k || null); $('lkind').append(e); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { ++busy; stop(); ctx?.suspend(); } else if (bgmOn) ctx?.resume(); }); document.addEventListener('touchend', () => { if (ctx && ctx.state !== 'running' && (run || bgmOn)) ctx.resume(); });
$('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); say('画面の表示が止まりました。ページを読み込み直してください'); });
// ---- はじめ
(async () => {
  const w = await glb('world').catch(() => null), parts = {}; w?.scene.traverse((o) => { if (o.isMesh) parts[o.name] = o.geometry; }); await document.fonts?.ready; stage = new Stage(parts, seasoned(plantDetail(litAtNight(toonMaterial({ vertexColors: true })), 0.55, false), 'lit')); view = new BattleView(stage, faces); new ResizeObserver(resize).observe($('top')); resize();
  const i = LIST.findIndex((q) => q.key === location.hash.slice(1)), first = i >= 0 ? i : LIST.findIndex((q) => q.key === 'quadra'); await open(first, false); $('loading').hidden = true; say('▶ をおすと 音が出ます。出ない時は 本体の消音を切ってください'); resize(); requestAnimationFrame(frame);
})().catch((e) => { console.error(e); $('loading').textContent = '読み込めませんでした。ページを開き直してください'; });
window.lab = { LIST, FOES, open, play, stop, render: (k, kind, plan) => build(k, plan), take, clip, get run() { return run; }, get view() { return view; }, get b() { return b; }, get ctx() { return ctx; }, get notes() { return notes; }, kind };
