// 技の動きと効果音を合わせて見る試聴サイト。戦闘画面は本編と同じもの（src/battleview.js）を そのまま使い、音だけを ここで重ねる。本編には 何も足さない
import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { toonMaterial, outlineUniforms, litAtNight } from '../../src/toon.js'; import { plantDetail } from '../../src/detail.js'; import { seasoned } from '../../src/weather.js'; import { ready, setFetcher, missing, modelKey, allKeys, trim } from '../../src/youkai.js'; import { Stage, BattleView } from '../../src/battleview.js'; import { Battle } from '../../src/battle.js'; import { CUE } from '../../src/cine.js'; import { effectOf } from '../../src/wazabg.js'; import * as R from '../../src/rules.js'; import { UNITS, FOES, kind } from '../../src/data.js';
import { LEN, PLANS, render } from './se.js'; import './lab.css';
const $ = (id) => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, PUB = '../../public/', FOE = ['kakiguma', 'karebaku'];
// ---- 技の一覧。姿ごとに1つ
const LIST = Object.entries(UNITS).flatMap(([id, u]) => [[id, 0, u], ...(u.evo || []).map((e, i) => [id, i + 1, e]), ...(u.peak ? [[id, 1, { ...u, ...u.peak, waza: u.peak.waza || u.waza }, true]] : [])]).map(([id, form, u, peak]) => ({ id, form, peak: !!peak, key: form ? id + (form + 1) : id, name: u.name, waza: u.waza }));
const KIND = { one: '1体', all: '全体', heal: '回復', shield: '守り', cheer: '応援' };
let notes = {}; try { notes = JSON.parse(localStorage.getItem('waza-se') || '{}') || {}; } catch { /* 覚えられなくても 聴ける */ }
const keep = () => { try { localStorage.setItem('waza-se', JSON.stringify(notes)); } catch { say('この端末では 印を保存できません。結果は コピーで のこしてください'); } };
const note = (k) => (notes[k] ||= { plan: 'a', ok: 0, memo: '' });
let at = 0, slow = false, loop = false, bgmOn = false, run = null, busy = 0, sayT = 0;
const say = (t) => { $('lsay').textContent = t; $('lsay').className = 'on'; clearTimeout(sayT); sayT = setTimeout(() => { $('lsay').className = ''; }, 2600); };
// ---- 画面（本編と同じ描き方）
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), glb = (n) => loader.loadAsync(`models/${n}.glb`), faces = Object.fromEntries(allKeys().map((k) => [k, `${PUB}faces/${k}.webp`])); setFetcher(glb);
let stage, view, last = 0;
function resize() { const b = $('top').getBoundingClientRect(); if (!b.height || !stage) return; renderer.setSize(b.width, b.height, false); stage.cam.aspect = b.width / b.height; stage.cam.updateProjectionMatrix(); view.resize(); outlineUniforms.uRes.value.set(b.width, b.height); paint(); }
// ---- 音
let ctx, gain, song = null; const made = new Map();
function wakeAudio() { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.gain.value = 0.9; gain.connect(ctx.destination); } if (ctx.state !== 'running') ctx.resume(); }
const sound = (q, plan) => { const k = q.key + plan; if (!made.has(k)) { const p = render(q.key, q.waza.kind, plan); p.catch(() => made.delete(k)); made.set(k, p); if (made.size > 12) made.delete(made.keys().next().value); } return made.get(k); };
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
    const now = clock(); if (now >= 0) { if (!run.on) begin(); let n = 0; while (run.sim < now && n++ < 40) { const d = Math.min(1 / 60, now - run.sim); run.sim += d; view.tick(d); } pace(run.rate); } else view.tick(dt); mark(now); if (now > LEN - 0.35) { const again = loop; stop(); if (again) play(); }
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
  const q = LIST[at], n = note(q.key); $('lface').src = faces[modelKey(q.id, q.form)]; $('lname').textContent = q.waza.name; $('lunit').textContent = `${q.name}・${effectOf(q.waza)}`; $('lnum').textContent = `${at + 1}/${LIST.length}`; $('labout').textContent = SAY(q.key); for (const e of document.querySelectorAll('#lplan button')) e.setAttribute('aria-pressed', e.dataset.p === n.plan); $('lok').setAttribute('aria-pressed', n.ok === 1); $('lng').setAttribute('aria-pressed', n.ok === -1); $('lmemo').value = n.memo;
}
import { SOUND } from './se.js'; const SAY = (k) => SOUND[k].say;
function list(only = null) {
  const box = $('llist'); box.replaceChildren(...LIST.map((q, i) => { if (only && q.waza.kind !== only) return null; const n = notes[q.key], e = el('button', 'li' + (i === at ? ' now' : '')), im = el('img'); im.src = faces[modelKey(q.id, q.form)]; im.alt = ''; im.loading = 'lazy'; const d = el('div'); d.append(el('b', '', q.waza.name), el('span', '', `${q.name}・${KIND[q.waza.kind]}`)); e.append(im, d, el('i', n?.ok === 1 ? 'ok' : n?.ok === -1 ? 'ng' : '', n?.ok ? `${n.ok === 1 ? '合ってる' : '直したい'} ${n.plan.toUpperCase()}` : '')); e.onclick = () => { sheet(false); wakeAudio(); open(i, true); }; return e; }).filter(Boolean)); for (const e of document.querySelectorAll('#lkind button')) e.setAttribute('aria-pressed', (e.dataset.k || null) === only); const done = LIST.filter((q) => notes[q.key]?.ok); $('lsum').textContent = `印をつけた技 ${done.length}/${LIST.length}`; $('lcopy').disabled = !LIST.some((q) => notes[q.key]?.ok || notes[q.key]?.memo);
}
function sheet(on) { $('lsheet').hidden = !on; if (on) { stop(); list(); document.querySelector('.li.now')?.scrollIntoView({ block: 'center' }); } }
async function copy() {
  const t = ['技の効果音の感想', ...LIST.filter((q) => notes[q.key]?.ok || notes[q.key]?.memo).map((q) => { const n = notes[q.key]; return `・${q.waza.name}（${q.name}）: 案${n.plan.toUpperCase()} ${n.ok === 1 ? '合ってる' : n.ok === -1 ? '直したい' : 'まだ'}${n.memo ? ` 「${n.memo}」` : ''}`; })].join('\n');
  try { await navigator.clipboard.writeText(t); say('コピーしました。そのまま送ってください'); } catch { const a = $('ltext'); a.hidden = false; a.value = t; a.focus(); a.select(); say('下の文を 長おしして コピーしてください'); }
}
const change = (f) => { const n = note(LIST[at].key); f(n); keep(); head(); };
$('lplay').onclick = () => (run ? (++busy, stop()) : play()); $('lprev').onclick = () => { wakeAudio(); open(at - 1, true); }; $('lnext').onclick = () => { wakeAudio(); open(at + 1, true); };
for (const [k, [n, t]] of Object.entries(PLANS)) { const e = el('button', ''); e.dataset.p = k; e.append(el('b', '', `${k.toUpperCase()} ${n}`), el('small', '', t)); e.onclick = () => { change((q) => { q.plan = k; }); paint(); play(); }; $('lplan').append(e); }
$('lslow').onclick = () => { slow = !slow; $('lslow').setAttribute('aria-pressed', slow); if (run) play(); }; $('lloop').onclick = () => { loop = !loop; $('lloop').setAttribute('aria-pressed', loop); if (loop && !run) play(); }; $('lbgm').onclick = () => bgm(!bgmOn);
$('lok').onclick = () => change((n) => { n.ok = n.ok === 1 ? 0 : 1; }); $('lng').onclick = () => change((n) => { n.ok = n.ok === -1 ? 0 : -1; }); $('lmemo').onchange = () => change((n) => { n.memo = $('lmemo').value.trim().slice(0, 80); });
$('lopen').onclick = () => sheet(true); $('lclose').onclick = () => sheet(false); $('lcopy').onclick = copy; for (const [k, n] of [['', 'ぜんぶ'], ...Object.entries(KIND)]) { const e = el('button', '', n); e.dataset.k = k; e.onclick = () => list(k || null); $('lkind').append(e); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { ++busy; stop(); ctx?.suspend(); } else if (bgmOn) ctx?.resume(); }); document.addEventListener('touchend', () => { if (ctx && ctx.state !== 'running' && (run || bgmOn)) ctx.resume(); });
$('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); say('画面の表示が止まりました。ページを読み込み直してください'); });
// ---- はじめ
(async () => {
  const w = await glb('world').catch(() => null), parts = {}; w?.scene.traverse((o) => { if (o.isMesh) parts[o.name] = o.geometry; }); await document.fonts?.ready; stage = new Stage(parts, seasoned(plantDetail(litAtNight(toonMaterial({ vertexColors: true })), 0.55, false), 'lit')); view = new BattleView(stage, faces); new ResizeObserver(resize).observe($('top')); resize();
  const i = LIST.findIndex((q) => q.key === location.hash.slice(1)), first = i >= 0 ? i : LIST.findIndex((q) => q.key === 'quadra'); await open(first, false); $('loading').hidden = true; say('▶ をおすと 音が出ます。出ない時は 本体の消音を切ってください'); resize(); requestAnimationFrame(frame);
})().catch((e) => { console.error(e); $('loading').textContent = '読み込めませんでした。ページを開き直してください'; });
window.lab = { LIST, FOES, open, play, stop, render, get run() { return run; }, get view() { return view; }, get b() { return b; }, get ctx() { return ctx; }, get notes() { return notes; }, kind };
