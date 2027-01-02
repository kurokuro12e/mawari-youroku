// 効果音（すべてその場で合成するオリジナル）と、作者が用意した曲
// loop=くり返す所（秒）。tools/bgm_loop.py が出した値。db=効果音がうもれない大きさ
import { dec7 } from './b7.js';
const BGM = { battle: { loop: [2936104 / 44100, 5708104 / 44100], db: -11 }, field: { loop: [3490000 / 44100, 6312400 / 44100], db: -14, keep: true }, yoi: { loop: [515014 / 44100, 4748614 / 44100], db: -13.2, keep: true, later: true, land: true }, kuro: { loop: [2684691 / 44100, 7447491 / 44100], db: -13.2, keep: true, later: true, land: true }, kaze: { loop: [1831971 / 44100, 4953481 / 44100], db: -13.2, keep: true, later: true, land: true }, hono: { loop: [790198 / 44100, 4089099 / 44100], db: -13.6, keep: true, later: true, land: true }, yuki: { loop: [1103611 / 44100, 7252144 / 44100], db: -13, keep: true, later: true, land: true }, town: { loop: [1222721 / 44100, 5456211 / 44100], db: -14, keep: true }, boss: { loop: [1071851 / 44100, 6069851 / 44100], db: -11, later: true }, tenshou: { loop: [1927978 / 44100, 4951978 / 44100], db: -12.3, later: true, once: true }, houou: { loop: [2907511 / 44100, 4600951 / 44100], db: -12.5, later: true, once: true }, quadra: { loop: [2854271 / 44100, 7310911 / 44100], db: -11.5, later: true, once: true }, master: { loop: [99225 / 44100, 5220646 / 44100], db: -11, later: true, once: true }, gang: { loop: [518616 / 44100, 3958636 / 44100], db: -11, later: true, once: true }, rival: { loop: [1120948 / 44100, 3629748 / 44100], db: -11, later: true, once: true }, main: { loop: [1674701 / 44100, 3384458 / 44100], db: -12.5, later: true, once: true } };   // keep=次は続きから鳴らす  later=いる時に読む（曲を広げるとメモリを使うため）  once=たまにしか鳴らない曲。鳴り終えたら手放す
const songs = {}; let want = null, now = null;
let T, bus, mus, ready = false, vol = 0.8, starting;
const v = {};
let stale = false, dead = false, checking = false;              // stale=画面を閉じたあと、鳴っているかまだ確かめていない  dead=戻しても鳴らなかった
export async function startAudio() {
  if (ready || starting) return starting;
  return (starting = (async () => {
    T = await import('tone');
    await Promise.race([T.start(), new Promise((r) => setTimeout(r, 1200))]);   // 許しが出るまで待ち続ける機種では、先に用意だけして、次のタップで鳴らす
    make(); stale = raw().state !== 'running';
    ready = true; setVolume(vol); for (const k of Object.keys(songs)) if (songs[k].buf && !songs[k].p) hook(k); turnMusic(); for (const k of Object.keys(BGM)) if (!BGM[k].later) load(k);
  })().catch(() => { starting = null; }));
}
const raw = () => T.getContext().rawContext;
function make() {
  bus = new T.Volume(0).toDestination(); mus = new T.Volume(0).connect(bus);      // mus=曲だけの大きさ
  const rev = new T.Reverb({ decay: 1.6, wet: 0.22 }).connect(bus);
  v.blip = new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.03 }, volume: -20 }).connect(bus);
  v.ui = new T.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.002, decay: 0.07, sustain: 0, release: 0.04 }, volume: -22 }).connect(bus);
  v.bell = new T.PolySynth(T.FMSynth, { harmonicity: 3.01, modulationIndex: 6, envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.4 }, volume: -15 }).connect(rev);
  v.kane = new T.PolySynth(T.FMSynth, { harmonicity: 1.47, modulationIndex: 3.2, envelope: { attack: 0.003, decay: 4.6, sustain: 0, release: 2.4 }, modulationEnvelope: { attack: 0.002, decay: 1.6, sustain: 0.1, release: 1 }, volume: -9 }).connect(rev);
  v.horn = new T.PolySynth(T.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 16 }, envelope: { attack: 0.09, decay: 0.3, sustain: 0.75, release: 0.7 }, volume: -17 }).connect(new T.Filter(760, 'lowpass').connect(rev));
  v.pad = new T.PolySynth(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.02, decay: 0.3, sustain: 0.3, release: 0.6 }, volume: -14 }).connect(rev);
  v.galeF = new T.Filter({ frequency: 420, type: 'bandpass', Q: 1.1 }).connect(bus); v.gale = new T.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.22, decay: 1.0, sustain: 0 }, volume: -9 }).connect(v.galeF);      // 風
  v.step = new T.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.002, decay: 0.05, sustain: 0 }, volume: -24 }).connect(bus);
  v.thud = new T.MembraneSynth({ pitchDecay: 0.03, octaves: 3, envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.05 }, volume: -12 }).connect(bus);
}
// 32kHzで広げて、メモリを3割へらす（曲のファイルには、それより高い音がほぼ入っていない）
async function decode(b) {
  try { return await new OfflineAudioContext(2, 1, 32000).decodeAudioData(b.slice(0)); } catch { return T.getContext().decodeAudioData(b); }
}
// 1ファイル版（tools/single.mjs）では、曲がページの中に入っている
async function load(name) {
  if (songs[name]) return; songs[name] = {};
  try {
    const e = document.getElementById(`bgm-${name}`), b = e ? dec7(e.textContent).buffer : await fetch(`bgm/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    const buf = await decode(b); if (!BGM[name].once && !BGM[name].land) e?.remove();   // 手ばなす曲は、また読めるように残しておく
    songs[name] = { buf, at: 0 }; if (ready) { hook(name); turnMusic(); }
  } catch { delete songs[name]; }                                // 曲が読めなくても、効果音だけで遊べる。次に鳴らすとき読み直す
}
function hook(name) {
  const { loop, db, keep } = BGM[name], p = (songs[name].p = new T.Player(new T.ToneAudioBuffer(songs[name].buf)).connect(mus));
  p.volume.value = db; p.loop = true; p.setLoopPoints(...loop); p.fadeOut = 0.5; if (keep) p.fadeIn = 0.8;
}
// いまの曲がどこまで進んだかを覚える
function mark() {
  const o = songs[now], { loop: [a, b], keep } = BGM[now]; if (!keep) return;
  let t = o.at + T.now() - o.from; if (t >= b) t = a + (t - a) % (b - a); o.at = t;
}
function turnMusic() {
  if (!ready || want === now) return;
  if (now) {
    songs[now].p.stop(); mark(); const k = now; now = null;
    if (BGM[k].once) setTimeout(() => { if (now === k || want === k) return; songs[k]?.p.dispose(); delete songs[k]; }, 1500);
  }
  if (!want) return;
  if (songs[want]?.p) { const o = songs[want]; o.from = T.now(); o.p.start(undefined, o.at); now = want; } else load(want);
}
export function music(name = null) { want = name; try { turnMusic(); } catch { now = null; } }
export const preload = (name) => load(name);                       // 音の許しが出る前に、読むところまで済ませておく
export const readySong = (name) => { if (ready) load(name); };     // 戦いの前のセリフの間に読んでおく
export const dropSong = (k) => { if (now !== k && want !== k && songs[k]?.buf) { songs[k].p?.dispose(); delete songs[k]; } };   // 読んだけれど、鳴らさなかった曲を手放す
// 野の曲。土地の曲（land）は、その土地を はなれたら、音が消えおわるのを待って 手放す
let left = 0; export function fieldMusic(name = 'field') {
  music(name);   // いま鳴っている曲は dropSong が のこす
  if (!left && Object.keys(songs).some((k) => BGM[k].land && k !== name)) left = setTimeout(() => { left = 0; for (const k of Object.keys(songs)) if (BGM[k].land) dropSong(k); }, 1500);
}
export const musicState = () => ({ want, now, playing: now ? songs[now].p.state : 'stopped', loaded: Object.keys(songs).filter((k) => songs[k].p), song: now && songs[now].p, at: now && songs[now].at });
// 画面を閉じている間は、曲も止める
export function pauseAudio(off) {
  if (!ready) return;
  if (!off) return wake();
  stale = true; try { raw().suspend()?.catch?.(() => {}); } catch { /* もう止まっている */ }
}
// 戻ってきた時と、タップのたびに呼ぶ。iPhoneは、指を離した時（touchend・click）でないと音を戻せない。
// 戻したのに時計が進まない（鳴っているふりで止まっている）ときは、次のタップで音の土台から作り直す
export function wake(tap = false) {
  if (!ready || document.hidden) return;
  if (raw().state !== 'running') stale = true;
  if (!stale) return;
  if (tap && dead && !checking) rebuild();
  const c = raw(); try { c.resume()?.catch?.(() => {}); } catch { /* 次のタップで、もう一度 */ }
  if (!tap || checking) return;
  checking = true; const at = c.currentTime;
  setTimeout(() => { checking = false; if (document.hidden || c !== raw()) return; stale = dead = !(c.state === 'running' && c.currentTime > at); }, 400);
}
function rebuild() {
  const old = raw(); dead = false; if (now) { mark(); now = null; }
  T.setContext(new T.Context()); make(); setVolume(vol);
  for (const k of Object.keys(songs)) if (songs[k].buf) hook(k);
  try { turnMusic(); } catch { now = null; }
  try { old.close()?.catch?.(() => {}); } catch { /* 閉じられなくても、新しいほうで鳴る */ }
}
// 技の音（wazase.js）のための土台と、その間だけ曲を少し下げる
export const audioBase = () => (ready && vol > 0 && raw().state === 'running' ? { T, out: bus, ctx: raw() } : null);
export function duck(sec) { if (!ready) return; const g = mus.volume, t = raw().currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(-5, t + 0.15); g.setValueAtTime(-5, t + Math.max(0.2, sec)); g.linearRampToValueAtTime(0, t + Math.max(0.2, sec) + 0.7); }
export function setVolume(x) { vol = x; if (ready) { bus.mute = x <= 0; bus.volume.value = x > 0 ? 20 * Math.log10(x) : -60; } }
const seq = (inst, notes, gap, len) => { const t = T.now() + 0.01; notes.forEach((n, i) => inst.triggerAttackRelease(n, len, t + i * gap)); };
export function sfx(name, x = 0) {
  if (!ready || vol <= 0) return;
  try {
    const t = T.now() + 0.005;
    if (name === 'talk') v.blip.triggerAttackRelease([520, 430, 640, 580, 390, 470][x % 6], 0.03, t);
    else if (name === 'ok') seq(v.ui, ['E5', 'B5'], 0.05, 0.05);
    else if (name === 'back') seq(v.ui, ['B4', 'E4'], 0.05, 0.05);
    else if (name === 'no') seq(v.ui, ['D#4', 'D4'], 0.09, 0.08);
    else if (name === 'buy') seq(v.bell, ['A5', 'E6'], 0.07, 0.1);
    else if (name === 'orb') seq(v.bell, ['D5', 'A5', 'C6', 'G6'], 0.08, 0.3);
    // 宵あかり島の遊び
    else if (name === 'lever') { v.thud.triggerAttackRelease('C3', 0.05, t); v.ui.triggerAttackRelease(190, 0.05, t + 0.05); v.step.triggerAttackRelease(0.10, t + 0.10); }
    else if (name === 'reel') { v.thud.triggerAttackRelease('E3', 0.05, t); v.ui.triggerAttackRelease('B5', 0.02, t + 0.01); }
    else if (name === 'reach') seq(v.bell, ['E5', 'F#5', 'A5', 'B5', 'C#6', 'E6'], 0.09, 0.12);
    else if (name === 'coin') seq(v.bell, ['B5', 'E6', 'G#6', 'B6'], 0.055, 0.08);
    else if (name === 'jackpot') { [0, 0.16, 0.32].forEach((d) => v.thud.triggerAttackRelease('D2', 0.12, t + d)); v.pad.triggerAttackRelease(['D4', 'F#4', 'A4', 'E5'], 1.6, t + 0.45); seq(v.bell, ['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'E6', 'F#6', 'A6', 'B6', 'A6', 'D7'], 0.10, 0.3); }
    else if (name === 'stamp') { v.thud.triggerAttackRelease('G2', 0.12, t); seq(v.bell, ['A5', 'D6'], 0.12, 0.35); }
    else if (name === 'wind') { v.galeF.frequency.cancelScheduledValues(t); v.galeF.frequency.setValueAtTime(320, t); v.galeF.frequency.linearRampToValueAtTime(1100, t + 0.4); v.galeF.frequency.linearRampToValueAtTime(380, t + 1.2); v.gale.triggerAttackRelease(1.2, t, x || 1); }
    else if (name === 'splash') v.step.triggerAttackRelease(0.09, t);
    else if (name === 'scoop') { v.step.triggerAttackRelease(0.07, t); seq(v.bell, ['A5', 'C6', 'E6', 'G6'].slice(0, Math.min(4, x + 1)), 0.05, 0.08); }
    else if (name === 'boom') { v.thud.triggerAttackRelease(x ? 'C2' : 'G1', 0.28, t); v.step.triggerAttackRelease(0.5, t + 0.04); }
    else if (name === 'kane') { const q = x || 1; v.kane.triggerAttackRelease('D3', 4, t, q); v.kane.triggerAttackRelease(['A3', 'F4'], 2.6, t + 0.01, q * 0.34); if (q > 0.6) v.thud.triggerAttackRelease('D2', 0.1, t); }   // 島の鐘。x=大きさ（遠いほど小さく）
    // こだまの氷穴: 角ぶえ・鏡に はねる音・氷の鈴・鏡をまわす音
    else if (name === 'horn') { v.horn.triggerAttackRelease(['D3', 'D4'], 0.34, t, 0.8); v.horn.triggerAttackRelease(['A3', 'A2'], 0.95, t + 0.30, 1); }
    else if (name === 'ping') v.kane.triggerAttackRelease('D5', 1.2, t, 0.22);
    else if (name === 'rin') v.kane.triggerAttackRelease([['A5', 'E6'], ['D6', 'A6'], ['E6', 'B6'], ['F#6', 'D7']][x % 4], 2.6, t, 0.34);
    else if (name === 'mirror') { v.step.triggerAttackRelease(0.16, t); v.step.triggerAttackRelease(0.14, t + 0.14); v.kane.triggerAttackRelease('A6', 1, t + 0.24, 0.10); }
    else if (name === 'quest') { v.pad.triggerAttackRelease(['D4', 'A4'], 0.3, t); seq(v.bell, ['D5', 'E5', 'A5'], 0.12, 0.3); }
    else if (name === 'clear') { v.pad.triggerAttackRelease(['D4', 'A4', 'E5'], 0.9, t + 0.45); seq(v.bell, ['A4', 'D5', 'E5', 'A5', 'B5', 'E6'], 0.11, 0.4); }
    else if (name === 'inn') { v.pad.triggerAttackRelease(['G3', 'D4', 'B4'], 1.2, t); seq(v.bell, ['B5', 'G5', 'A5', 'D5'], 0.32, 0.6); }
    else if (name === 'turn') v.ui.triggerAttackRelease(x > 0 ? 'A4' : 'F#4', 0.03, t);
    else if (name === 'knock') { for (const k of [0, 0.16, 0.42]) v.thud.triggerAttackRelease('A3', 0.04, t + k); }
    else if (name === 'door') { v.ui.triggerAttackRelease('C6', 0.02, t); v.thud.triggerAttackRelease('G2', 0.06, t + 0.09); v.bell.triggerAttackRelease(['A5', 'E6'], 0.2, t + 0.16); }
    else if (name === 'tick') v.ui.triggerAttackRelease(300 + x * 45, 0.03, t);
    else if (name === 'hit') v.thud.triggerAttackRelease('A2', 0.05, t);
    else if (name === 'clink') { v.ui.triggerAttackRelease(x ? 1480 : 1860 + Math.random() * 240, 0.02, t); v.bell.triggerAttackRelease(x ? ['B6', 'F7'] : 'F7', 0.03, t + 0.012, x ? 0.7 : 0.4); }   // 固い岩に はじかれる音
    else if (name === 'hurt') v.thud.triggerAttackRelease('D2', 0.08, t);
    else if (name === 'smash') { v.thud.triggerAttackRelease('A1', 0.2, t); v.step.triggerAttackRelease(0.12, t); }
    else if (name === 'heal') seq(v.bell, ['G5', 'D6'], 0.07, 0.15);
    else if (name === 'ready') seq(v.bell, ['A4', 'E5', 'A5'], 0.05, 0.12);
    else if (name === 'warn') seq(v.ui, ['A#5', 'E5', 'A#5', 'E5'], 0.1, 0.07);
    else if (name === 'dodge') seq(v.bell, ['E5', 'B5', 'F#6'], 0.05, 0.12);
    else if (name === 'beat') seq(v.ui, ['E4', 'B3', 'E3'], 0.07, 0.07);
    else if (name === 'meet') seq(v.pad, ['D4', 'G#4', 'D5'], 0.09, 0.14);
    else if (name === 'win') { v.pad.triggerAttackRelease(['G3', 'D4', 'B4'], 0.7, t + 0.4); seq(v.bell, ['D5', 'G5', 'A5', 'D6'], 0.13, 0.3); }
    else if (name === 'lose') seq(v.pad, ['E4', 'D4', 'B3', 'G3'], 0.3, 0.4);
    else if (name === 'omen') { v.pad.triggerAttackRelease(['D3', 'G#3', 'C#4'], 1.1, t); seq(v.bell, ['G#5', 'D5'], 0.3, 0.5); }       // 正体のわからない気配
    else if (name === 'bird') { [0, 0.42, 0.84].forEach((d) => { v.step.triggerAttackRelease(0.22, t + d); v.thud.triggerAttackRelease('C2', 0.12, t + d); }); seq(v.bell, ['A5', 'E6', 'B5', 'F#6'], 0.17, 0.3); }
    else if (name === 'cloud') { seq(v.bell, ['E5', 'G5', 'A5', 'C6', 'D6', 'E6'], 0.07, 0.25); v.pad.triggerAttackRelease(['A3', 'E4'], 0.6, t); }
    else if (name === 'quake') { [0, 0.16, 0.34, 0.6].forEach((d, i) => v.thud.triggerAttackRelease(['A1', 'F1', 'G1', 'D1'][i], 0.3, t + d)); v.pad.triggerAttackRelease(['D3', 'D#3'], 1.0, t + 0.5); }
    else if (name === 'step') v.step.triggerAttackRelease(0.04, t);
  } catch { /* 音が重なって鳴らせないときは、その一音だけあきらめる */ }
}
