// わざの見せ場。戦いを止めて、構え → 体の大きな動き → 決めわざ（motions.js の WAZA）を、つづけて見せる
import { BANG, WAZA, motionOf } from './motions.js';
const P = Math.PI, T = P * 2, k = (t, o) => [t, o], SPIN = ['ry', 'fx', 'fz'];
// ---- 構え（0.62秒）。こちらを むいて、力をためる
export const STANCE = {
  low: [k(0.16, { y: 0.14, oR: 0.5, oL: 0.5 }), k(0.40, { s: -0.22, be: 0.35, tw: -0.55, aR: -0.7, aL: 0.8, rx: 0.06 }), k(0.62, { s: -0.24, be: 0.42, tw: -0.8, aR: -0.9, aL: 1.0, rx: 0.06 })],                        // 低く身がまえる
  sumo: [k(0.18, { rz: 0.30, kR: 1.1, oR: 1.0, oL: 0.5, y: 0.05 }), k(0.31, { s: -0.20 }), k(0.49, { rz: -0.30, kL: 1.1, oL: 1.0, oR: 0.5, y: 0.05 }), k(0.62, { s: -0.24, be: 0.2, oR: 0.4, oL: 0.4 })],             // どすん、どすんと 四股をふむ
  twirl: [k(0.18, { aR: 1.5, wR: -0.6, tw: -0.4 }), k(0.42, { ry: T, aR: 1.9, oR: 0.7, aL: 0.5, y: 0.16 }), k(0.62, { ry: T, aR: 0.7, wR: 0.7, be: 0.25, tw: -0.7, s: -0.14, aL: -0.4 })],                           // 得物を ひとまわし
  roar: [k(0.20, { s: -0.22, be: 0.55, rx: 0.10, hd: 0.5 }), k(0.38, { s: 0.16, be: -0.6, rx: -0.25, oR: 1.1, oL: 1.1, ja: 1.2, hd: -0.6, fl: 1 }), k(0.46, { s: 0.16, be: -0.6, rx: -0.25, oR: 1.1, oL: 1.1, ja: 1.2, hd: -0.6, x: 0.07, fl: 1 }), k(0.54, { s: 0.16, be: -0.6, rx: -0.25, oR: 1.1, oL: 1.1, ja: 1.2, hd: -0.6, x: -0.07, fl: 1 }), k(0.62, { s: 0.06, be: -0.3, oR: 0.7, oL: 0.7, ja: 0.4 })],   // のけぞって ほえる
  float: [k(0.28, { y: 0.34, oR: 0.5, oL: 0.5, fl: 1.0, s: 0.05 }), k(0.62, { y: 0.62, oR: 1.2, oL: 1.2, be: -0.35, fl: 1.4, rx: -0.12 })],                                                                     // ふわりと うかぶ
  paw: [k(0.14, { be: 0.5, hd: 0.5, kR: 1.2, aR: 0.9, rx: 0.10 }), k(0.27, { be: 0.55, hd: 0.5, kR: -0.3, aR: -0.3, rx: 0.14, go: -0.03 }), k(0.41, { be: 0.5, hd: 0.5, kR: 1.2, aR: 0.9, rx: 0.10 }), k(0.53, { be: 0.55, hd: 0.5, kR: -0.3, aR: -0.3, rx: 0.14 }), k(0.62, { s: -0.20, rx: 0.16, be: 0.3 })],   // 前足で 地をかく
  shake: [k(0.16, { s: -0.24, be: 0.2 }), k(0.25, { s: -0.26, x: 0.09, rz: 0.08 }), k(0.34, { s: -0.27, x: -0.09, rz: -0.08 }), k(0.43, { s: -0.28, x: 0.09, rz: 0.08 }), k(0.52, { s: -0.29, x: -0.09, rz: -0.08 }), k(0.62, { s: -0.30 })],   // ぶるぶる、力をためる
  wing: [k(0.24, { be: 0.55, s: -0.16, fl: 0.2, aR: 0.6, aL: 0.6 }), k(0.48, { be: -0.45, s: 0.14, fl: 2.0, y: 0.22, oR: 1.1, oL: 1.1, rx: -0.18 }), k(0.62, { be: -0.5, s: 0.10, fl: 2.2, y: 0.30, oR: 1.2, oL: 1.2, rx: -0.22 })],       // 大きく ひろげる
  pray: [k(0.26, { be: 0.75, aR: 0.9, aL: 0.9, s: -0.08, hd: 0.5 }), k(0.46, { be: 0.1, aR: 1.3, aL: 1.3 }), k(0.62, { be: -0.4, aR: 1.9, aL: 1.9, y: 0.14, s: 0.08, hd: -0.4, rx: -0.10 })],                                  // いのって、天をあおぐ
  hop: [k(0.14, { y: 0.36, rz: 0.22, oR: 1.1, oL: 0.3 }), k(0.28, { s: -0.18 }), k(0.42, { y: 0.36, rz: -0.22, oL: 1.1, oR: 0.3 }), k(0.54, { s: -0.20 }), k(0.62, { s: -0.10, y: 0.05 })],                          // ぴょん、ぴょん
  pose: [k(0.14, { s: -0.18, tw: -0.5 }), k(0.40, { ry: T, y: 0.42, oR: 0.8, oL: 0.8 }), k(0.52, { ry: T, s: -0.12, oR: 1.2, aL: 1.6, rz: 0.16 }), k(0.62, { ry: T, s: 0.04, oR: 1.3, aL: 1.8, rz: 0.18, kL: 0.4 })],    // くるりと回って 見得をきる
  tip: [k(0.20, { go: -0.10, rx: 0.22, s: -0.08, be: 0.3 }), k(0.44, { rx: -0.50, y: 0.24, be: -0.4, kR: 0.9, kL: 0.5, hd: -0.5, aR: 1.4, aL: 1.4 }), k(0.62, { rx: 0.10, s: -0.18, be: 0.2 })],                      // 立ち上がって 身をおこす
};
// ---- 体の大きな動き（0.8秒）。ふみこむ・とぶ・回る・ふる
export const MOVE = {
  zig: [k(0.20, { x: -0.75, go: 0.12, rz: 0.32, be: 0.3, kR: 0.8 }), k(0.40, { x: 0.75, go: 0.25, rz: -0.32, be: 0.3, kL: 0.8 }), k(0.60, { x: -0.45, go: 0.38, rz: 0.25, be: 0.3, kR: 0.8 }), k(0.80, { go: 0.36, s: -0.18, be: 0.3 })],   // いなずまの足さばき
  leap: [k(0.16, { s: -0.30, be: 0.3 }), k(0.48, { y: 1.25, go: 0.20, ry: T, s: 0.16, aR: 1.7, aL: 1.7, fl: 1.6 }), k(0.68, { y: 0, go: 0.34, ry: T, s: -0.26, be: 0.35, aR: 0.5, aL: 0.5 }), k(0.80, { go: 0.34, ry: T, s: -0.12 })],       // 高くとび、回って ふみこむ
  slash: [k(0.16, { tw: -1.2, aR: 1.5, oR: 0.6, go: 0.08, y: 0.06 }), k(0.32, { tw: 1.2, aR: 0.2, wR: 0.8, go: 0.20, be: 0.35, kR: 0.7 }), k(0.48, { tw: 1.3, aL: 1.5, oL: 0.6, go: 0.24, y: 0.06 }), k(0.64, { tw: -1.2, aL: 0.2, wL: 0.8, go: 0.36, be: 0.35, kL: 0.7 }), k(0.80, { tw: -0.5, s: -0.12, go: 0.36 })],   // 右、左と ふりぬく
  wheel: [k(0.14, { s: -0.22, rz: -0.25, oR: 1 }), k(0.48, { fz: P * 1.25, y: 0.55, go: 0.20, oR: 1.2, oL: 1.2 }), k(0.70, { fz: T, go: 0.34, s: -0.22 }), k(0.80, { fz: T, go: 0.34, s: -0.06 })],                 // 側転
  flip: [k(0.16, { s: -0.30, be: 0.3 }), k(0.48, { fx: P * 1.15, y: 1.15, go: 0.20, aR: 0.9, aL: 0.9 }), k(0.68, { fx: T, go: 0.34, s: -0.26, be: 0.35 }), k(0.80, { fx: T, go: 0.34, s: -0.08 })],                 // 前へ 宙返り
  back: [k(0.16, { s: -0.28, go: 0.02 }), k(0.46, { fx: -P * 1.1, y: 1.1, go: -0.10, kR: 1, kL: 1 }), k(0.66, { fx: -T, s: -0.26, go: -0.08, be: 0.3 }), k(0.80, { fx: -T, s: -0.14, go: 0.05, be: 0.4 })],         // うしろへ 宙返りして、にらむ
  gyre: [k(0.18, { s: -0.20, tw: -0.9 }), k(0.46, { ry: T * 1.2, y: 0.55, oR: 1.3, oL: 1.3, fl: 1.4, go: 0.12 }), k(0.80, { ry: T * 3, y: 0.55, oR: 1.3, oL: 1.3, fl: 1.6, go: 0.25 })],                        // 大きく回りつづける
  dance: [k(0.16, { rz: 0.26, x: -0.30, y: 0.28, oR: 1.3, aL: 0.9, kL: 0.7 }), k(0.30, { s: -0.14, x: -0.3 }), k(0.46, { rz: -0.26, x: 0.30, y: 0.28, oL: 1.3, aR: 0.9, kR: 0.7 }), k(0.60, { s: -0.14, x: 0.3 }), k(0.80, { ry: T, y: 0.20, oR: 1.0, oL: 1.0 })],   // 右へ、左へ、おどる
  rush: [k(0.14, { go: -0.16, rx: 0.16, s: -0.20, hd: 0.5, be: 0.3 }), k(0.32, { go: 0.10, rx: -0.28, y: 0.42, kR: 1.0, kL: 0.6, be: -0.3 }), k(0.46, { go: 0.18, rx: 0.18, s: -0.14, hd: 0.4, be: 0.4 }), k(0.62, { go: 0.32, rx: -0.28, y: 0.42, kR: 0.6, kL: 1.0, be: -0.3 }), k(0.80, { go: 0.38, rx: 0.16, s: -0.10, hd: 0.5, be: 0.4 })],   // けりだして 突きすすむ
  pound: [k(0.20, { rx: -0.62, y: 0.34, be: -0.4, kR: 1.0, kL: 0.8, aR: 1.9, aL: 1.9, hd: -0.5 }), k(0.34, { rx: 0.16, s: -0.24, be: 0.4, aR: 0.3, aL: 0.3, hd: 0.4 }), k(0.58, { rx: -0.66, y: 0.40, be: -0.4, kR: 0.8, kL: 1.0, aR: 1.9, aL: 1.9, hd: -0.5 }), k(0.72, { rx: 0.16, s: -0.26, be: 0.4, aR: 0.3, aL: 0.3 }), k(0.80, { s: -0.10 })],   // 立ち上がって 二ど、大地をうつ
  swoop: [k(0.28, { x: -1.0, y: 0.75, rz: -0.75, fl: 1.5, go: 0.12, oR: 1, oL: 1 }), k(0.56, { x: 1.0, y: 0.50, rz: 0.75, go: 0.34, fl: 1.5, oR: 1, oL: 1 }), k(0.80, { y: 0.70, go: 0.28, fl: 1.2, rx: -0.3 })],                // 右へ左へ、まいとぶ
  wave: [k(0.18, { si: 0.55, x: -0.22, be: 0.2, s: 0.06, aR: 1.1 }), k(0.38, { si: -0.55, x: 0.22, y: 0.16, be: -0.2, aL: 1.1 }), k(0.58, { si: 0.55, x: -0.22, y: 0.30, be: 0.2, aR: 1.6, oL: 0.8 }), k(0.80, { y: 0.34, be: -0.4, s: 0.12, oR: 1.0, oL: 1.0 })],   // 波のように しなり、のび上がる
  drum: [k(0.10, { tw: -0.5, aR: 1.5, be: -0.1 }), k(0.20, { tw: 0.3, aR: 0.1, be: 0.4, s: -0.14 }), k(0.32, { tw: 0.5, aL: 1.5, be: -0.1 }), k(0.42, { tw: -0.3, aL: 0.1, be: 0.4, s: -0.14 }), k(0.60, { y: 0.55, aR: 1.9, aL: 1.9, be: -0.3, s: 0.12 }), k(0.72, { aR: 0.2, aL: 0.2, be: 0.5, s: -0.24 }), k(0.80, { s: -0.08 })],   // とん、とん、どん と うつ
  rise: [k(0.18, { s: -0.26, be: 0.3 }), k(0.52, { y: 1.15, s: 0.14, fl: 1.8, oR: 1.2, oL: 1.2, be: -0.3, ry: P }), k(0.80, { y: 1.0, ry: T, fl: 1.6, oR: 1.3, oL: 1.3, aR: 0.6, aL: 0.6 })],                         // 高く まい上がる
  roll: [k(0.16, { s: -0.30, be: 0.6 }), k(0.46, { fx: T, go: 0.18, y: 0.10, be: 0.8, s: -0.12 }), k(0.74, { fx: T * 2, go: 0.36, y: 0.10, be: 0.8, s: -0.12 }), k(0.80, { fx: T * 2, go: 0.36, s: -0.16 })],         // 体をまるめて ころがる
};
// 姿ごとの 組み合わせ。おなじ組は ふたつとない
export const ACTS = {
  chochiko: 'hop wheel', chochiko2: 'twirl slash', chochiko3: 'roar leap', haniusa: 'sumo drum', haniusa2: 'twirl drum', haniusa3: 'pose leap', kasakura: 'shake gyre', kasakura2: 'twirl wave', kasakura3: 'pray gyre',
  kazekomori: 'wing swoop', kazekomori2: 'wing back', denchi: 'shake wave', denchi2: 'roar flip', karebaku: 'roar dance', karebaku2: 'pray dance', kakiguma: 'sumo dance', kakiguma2: 'roar pound', dongurin: 'hop dance', dongurin2: 'hop drum',
  kozenigani: 'low zig', kozenigani2: 'sumo zig', kakashimaru: 'hop gyre', kakashimaru2: 'twirl leap', momoguruma: 'float gyre', momoguruma2: 'wing gyre', yuokegame: 'tip wave', yuokegame2: 'sumo pound', kamaimori: 'shake rush', kamaimori2: 'roar rush',
  kamakurashi: 'shake dance', kamakurashi2: 'roar drum', andokojo: 'pose dance', andokojo2: 'pose rise', yozorayagi: 'pray rise', yozorayagi2: 'float dance', hoshimoguri: 'low roll', hoshimoguri2: 'low leap', kagitcho: 'pose flip', kagitcho2: 'low back',
  gouga: 'paw rush', suiryu: 'tip gyre', rengesou: 'float rise', tenshou: 'twirl gyre', shamo: 'low flip', sagi: 'wing wave', raizuku: 'shake rise', fubuki: 'wing rise', yata: 'float wave', houou: 'wing dance', hizan: 'low swoop',
  koga: 'paw zig', itoguri: 'tip dance', hizuchi: 'sumo drum2', quadra: 'pose slash4', enten: 'roar swoop', touten: 'paw pound', kouten: 'tip pound', kakegane: 'pose gyre', enten2: 'roar rise', touten2: 'roar pound2', kouten2: 'pray pound',
};
MOVE.drum2 = [...MOVE.drum.slice(0, 4), k(0.60, { y: 0.75, ry: T, aR: 1.9, aL: 1.9, s: 0.12 }), k(0.72, { ry: T, aR: 0.2, aL: 0.2, be: 0.5, s: -0.28 }), k(0.80, { ry: T, s: -0.08 })];      // さいごは 回って うつ
MOVE.pound2 = [...MOVE.pound.slice(0, 2), k(0.56, { y: 0.95, rx: -0.3, s: 0.10, hd: -0.5, kR: 0.8, kL: 0.8 }), k(0.70, { rx: 0.18, s: -0.30, hd: 0.5 }), k(0.80, { s: -0.10 })];                // さいごは 体ごと とびおりる
MOVE.slash4 = [0, 1, 2, 3].flatMap((i) => { const d = i % 2 ? -1 : 1, [a, w, o] = i % 2 ? ['aL', 'wL', 'kL'] : ['aR', 'wR', 'kR'], t = i * 0.19; return [k(0.08 + t, { tw: -1.25 * d, [a]: 1.7, x: -0.34 * d, y: 0.16, go: 0.05 + i * 0.08 }), k(0.18 + t, { tw: 1.25 * d, [a]: 0.1, [w]: 0.9, x: 0.34 * d, go: 0.12 + i * 0.08, be: 0.4, [o]: 0.7 })]; }).concat([k(0.80, { s: -0.14, go: 0.36, tw: -0.6 })]);      // 四連。右・左・右・左と ふみこんで斬る
const A = 0.62, B = 0.80;
export const CUE = { move: A, last: A + B, back: A + B + 0.3, bang: A + B + BANG };      // 動きだす・決めわざに入る・戦闘画面へもどる・当たる（秒）
const BEND = { karebaku: 0.25 };                                      // 背を曲げると 前足が地面にうまる姿は、曲げを小さく
const cache = {};
// 1つの表につなぐ。face=こちらを むく度合い（1=正面）。たすける技（heal/shield/cheer）は、ずっと こちらむき
export function cineOf(id, form = 0, kind = 'one') {
  const key = `${id}|${form}|${kind}`; if (cache[key]) return cache[key];
  const name = form ? id + (form + 1) : id, [s, m] = (ACTS[name] || ACTS[id] || 'low leap').split(' '), help = !['one', 'all'].includes(kind), base = { ry: 0, fx: 0, fz: 0 }, out = []; let go = 0;
  let add = (list, t0, face, soft) => { const l = { ...base }; for (const [t, o] of list) { const q = { ...o, face: face(t) }; for (const n of SPIN) { if (o[n] !== undefined) l[n] = base[n] + o[n]; q[n] = l[n]; } if (help) delete q.go; else if (soft && t <= BANG) q.go = Math.max(q.go || 0, go); else if (!soft) go = q.go || 0; if (!q.face) delete q.face; out.push([+(t0 + t).toFixed(3), q]); } for (const n of SPIN) base[n] = Math.round(l[n] / T) * T; };
  const big = (o) => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, v * ({ y: 1.3, tw: 1.15, be: 1.15, x: 1.2, s: 1.1, rz: 1.1, aR: 1.08, aL: 1.08, oR: 1.1, oL: 1.1, kR: 1.2, kL: 1.2 }[n] || 1)]));
  const sink = BEND[name]; if (sink) { const was = add; add = (list, ...r) => was(list.map(([t, o]) => [t, { ...o, ...(o.be && { be: o.be * sink }), ...(o.hd && { hd: o.hd * sink }) }]), ...r); }
  add(STANCE[s], 0, () => 1); add(MOVE[m], A, (t) => (help ? 0.9 : t < 0.15 ? 0.66 : 0.46)); const w = motionOf('waza', id, form), end = w.at(-1)[0]; add(w.map(([t, o]) => [t, big(o)]), A + B, (t) => (t >= end ? 0 : help ? 0.9 : t <= BANG ? 0.34 : 0.2), true);
  return (cache[key] = out);
}
// 速さ ×1・×2・×3 での、見せ場の はやさ。ふれると 早送り
export const showRate = (speed, hurry) => (hurry ? 3.2 : [1, 1.4, 2][speed - 1] || 1);
export const shapes = () => Object.keys(WAZA).filter((n) => ACTS[n]);
