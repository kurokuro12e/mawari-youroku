// 技の効果音（きれいな響き）。public/se/ の音を、見せ場（cine.js）の動きの時計に合わせて鳴らす。音は tools/selab/foley.py で作ったオリジナル
// 中の時刻は見せ場と同じ: 構え 0 / 大きな動き 0.62 / 当たる 2.22
import { audioBase, duck } from './audio.js'; import { dec7 } from './b7.js'; import { CUE } from './cine.js'; import { UNITS } from './data.js'; import { stretch } from './stretch.js';
const SR = 32000, LEN = 4.6, HIT = CUE.bang, GAIN = 0.85, bufs = new Map();
const KEYS = new Set(Object.entries(UNITS).flatMap(([id, u]) => [id, ...(u.evo || []).map((_, i) => id + (i + 2)), ...(u.peak ? [id + 2] : [])]));
export const seKey = (id, form = 0) => { const k = form ? id + (form + 1) : id; return KEYS.has(k) ? k : null; }; export const seKeys = () => [...KEYS];
export const seNow = () => [...need];
let cur = null, need = [], busy = false, tries = 0;
// この戦いで使う分だけ読む。使わなくなった分は手ばなす
export function seNeed(keys) { need = [...new Set(keys.filter(Boolean))]; for (const k of bufs.keys()) if (!need.includes(k)) bufs.delete(k); tries = 0; pump(); }
async function pump() {
  if (busy) return; busy = true;
  for (let k; (k = need.find((q) => !bufs.has(q)));) {
    try {
      const e = document.getElementById('se-' + k), d = e ? dec7(e.textContent).buffer : await fetch(`se/${k}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
      const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, SR), b = await new Promise((ok, ng) => { const p = c.decodeAudioData(d, ok, ng); p?.catch?.(ng); }), gap = b.length >= LEN * SR + 1105 ? 1105 : 0;   // 頭に すき間が入る機種では、はぶく
      if (need.includes(k)) bufs.set(k, [0, 1].map((i) => b.getChannelData(Math.min(i, b.numberOfChannels - 1)).slice(gap, gap + LEN * SR)));
    } catch { if (++tries > 3) break; await new Promise((r) => setTimeout(r, 800)); }          // 読めなくても、前からある効果音で遊べる
  }
  busy = false;
}
export const seHas = (k) => !!k && bufs.has(k) && !!audioBase();
function launch(key, t, rate, gain) {
  const A = audioBase(), { T, out, ctx } = A, now = ctx.currentTime, lag = Math.min(0.15, ctx.outputLatency || ctx.baseLatency || 0), from = Math.min(t + lag * rate, HIT), q = stretch(bufs.get(key), SR, from, HIT, rate), buf = new OfflineAudioContext(2, 1, SR).createBuffer(2, q.ch[0].length, SR); q.ch.forEach((c, i) => buf.copyToChannel(c, i));
  const src = new T.ToneBufferSource({ url: new T.ToneAudioBuffer(buf), fadeIn: from > 0.05 ? 0.02 : 0.002, fadeOut: 0.04, onended: () => src.dispose() }).connect(out); src.start(now, 0, undefined, GAIN * gain);
  return { key, src, ctx, rate, gain, from, lag, t0: now, hitAt: now + q.lead, end: now + buf.duration, seen: [[now, t]] };
}
const drop = (o, f = 0.04) => { try { o.src.fadeOut = f; o.src.stop(o.ctx.currentTime); } catch { /* もう終わっている */ } };
// 鳴らす。t=見せ場の時刻のどこから rate=速さ。鳴らせたら true
export function sePlay(key, t = 0, rate = 1, gain = 1) {
  if (!seHas(key)) return false; try { if (cur) drop(cur, 0.12); cur = null; cur = launch(key, t, rate, gain); cur.moves = 0; duck(cur.hitAt - cur.t0 + 1.1); return true; } catch { cur = null; return false; }
}
// 見せ場のあいだ、毎コマ呼ぶ。速さが変わった・動きと ずれた時は、いまの所から つなぎ直す
export function seFollow(t, rate) {
  const o = cur; if (!o || t >= HIT - 0.1) return; const now = o.ctx.currentTime; if (o.ctx !== audioBase()?.ctx) { cur = null; return; } o.seen.push([now, t]); while (o.seen.length > 2 && now - o.seen[0][0] > 0.35) o.seen.shift();
  const at = o.from + (now - o.t0) * o.rate - o.lag * o.rate, off = Math.abs(at - t), turned = Math.abs(rate - (o.want ?? o.rate)) > 0.05; if (!turned && (off < 0.07 || now - o.t0 < 0.3)) return;
  const [n0, s0] = o.seen[0], real = now - n0 > 0.2 && !turned ? Math.min(4, Math.max(0.35, (t - s0) / (now - n0))) : rate, use = Math.abs(real / rate - 1) < 0.08 ? rate : real;      // コマ落ちで動きが おそい機種では、音も その速さに
  try { const n = launch(o.key, t, use, o.gain); n.want = rate; n.moves = o.moves + 1; drop(o, 0.03); cur = n; duck(n.hitAt - n.t0 + 1.1); } catch { cur = null; }
}
// 当たる前に 技が中断したときだけ止める。当たったあとの余韻は のこす
export function seCut() { if (cur && cur.ctx.currentTime < cur.hitAt - 0.05) { drop(cur, 0.12); cur = null; } }
// 技の音が 当たっている所。この間は、前からある効果音（当たり・回復）を重ねない
export const seBusy = () => !!cur && cur.ctx === audioBase()?.ctx && cur.ctx.currentTime < cur.hitAt + 0.7;
export const seState = () => cur && { key: cur.key, rate: cur.rate, moves: cur.moves, hitIn: cur.hitAt - cur.ctx.currentTime, left: cur.end - cur.ctx.currentTime };
