// くろがね村。船でわたる、さびに のまれた 鍵打ちの村の島。場所と住人の決まりだけ（画面を持たず、テストからも使う）。見た目は kuroview.js
// さびた妖を ひとり しずめるたびに、西（氷室）→東（火の見やぐら）→北（たたら場）の順に、村の色が もどる
export const KX = -2500, onKuro = (x) => x < -2300 && x > -2800, at = (x, z) => ({ x: KX + x, z });
export const PIER = { z0: 39, z1: 56 }, START = { x: 0, z: 51, rot: Math.PI }, GATE = { x: 0, z: 31 }, STONE = { x: 0, z: 6 }, SEA = -0.7;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// さびた妖の いる所。0=西の氷室 1=東の火の見やぐら 2=北の たたら場
export const LAIRS = [{ x: -21.5, z: -1, name: '氷室' }, { x: 21.5, z: -1, name: '火の見やぐら' }, { x: 0, z: -26.5, name: 'たたら場' }];
// 岸からの距離（正=陸）
export const coast = (x, z) => { const u = x / 45, v = (z + 3) / 47, a = Math.atan2(v, u); return (1 + 0.045 * Math.sin(3 * a + 0.8) + 0.03 * Math.sin(5 * a + 2) + 0.014 * Math.sin(9 * a) - Math.hypot(u, v)) * 45; };
const mound = (x, z, cx, cz, h, r) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / r);
// たたら場の横から海へ おちる、ほそい水の道
export const BROOK = [[9.4, -45], [9.2, -36], [10.5, -28], [18, -21.5], [28, -19], [38, -19.5], [48, -21]];
export const brook = (x, z) => { let d = 99; for (let i = 1; i < BROOK.length; i++) { const [a, b] = BROOK[i - 1], [c, e] = BROOK[i], u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };
function land(x, z) {
  const e = coast(x, z), hill = 4.3 * sm(-14, -25, z) * sm(25, 13, Math.abs(x)) + mound(x, z, -31, -2, 1.9, 130) + mound(x, z, 31, -2, 2.3, 130) + mound(x, z, -24, -24, 5.5, 90) + mound(x, z, 27, -33, 5, 90);
  const roll = 0.22 * (1 + Math.sin(x * 0.19 + 1) * Math.cos(z * 0.16)) * sm(5, 14, Math.hypot(x, z - 6));
  return -2.6 + 2.75 * sm(-7, 5, e) + (hill + roll) * sm(3, 13, e) - 0.55 * sm(1.7, 0.7, brook(x, z));
}
export const DECK = -0.05, kuroY = (wx, z) => { const x = wx - KX, h = land(x, z); return Math.abs(x) < 1.5 && z > PIER.z0 && z < PIER.z1 + 0.5 ? Math.max(h, DECK) : h; };
// 建物。[部品, x, z, 向き, 当たりの半径の並び（建物の向きにそった [横, 前, 半径]）]
const W = [[-1.5, 0, 2.5], [1.5, 0, 2.5]];
export const HOUSES = [
  ['house_a', -12.5, 22, 1.45, W], ['house_c', -17, 11.5, 1.75, W], ['house_b', -14.5, -11.5, 0.75, W],
  ['house_b', 12.8, 22, -1.45, W], ['house_a', 17.5, 12, -1.75, W], ['house_c', 14.5, -11.5, -0.7, W],
  ['ice', -30, -1, 1.571, [[0, 1, 4.4], [0, -2, 2.6]]], ['yagura', 29.5, -1, -1.571, [[0, 0, 2.6]]],
  ['forge', 0, -37, 0, [[-5, 0, 4.4], [0, 0, 4.7], [5, 0, 4.4], [-3.9, 4.8, 1.3], [3.9, 4.8, 1.3], [0, 4.6, 1.6]]],
];
export const PROPS = [['well', -7.6, 2.0, 0.5, 1.25], ['anvil', 7.0, 2.6, -0.5, 0.75], ['keys', 7.4, 14.2, -0.75, 1.3], ['cart', -8.4, 15.6, 0.9, 1.3], ['boat', 15.5, 37.5, 0.7, 1.9], ['boat', -17.5, 35, -2.3, 1.9], ['anvil', -5.6, -25.4, 0.7, 0.75], ['keys', 9.2, -24.2, -0.5, 1.3]];
const turned = (x, z, r, a, b) => [x + a * Math.cos(r) + b * Math.sin(r), z - a * Math.sin(r) + b * Math.cos(r)];
export const SOLID = [...HOUSES.flatMap(([, x, z, r, l]) => l.map(([a, b, m]) => [...turned(x, z, r, a, b), m])), ...PROPS.map(([, x, z, , m]) => [x, z, m]), [STONE.x, STONE.z, 2.55], [-3, GATE.z, 0.75], [3, GATE.z, 0.75], [9, -36, 1.6]];
// 村の木 [x, z, 大きさ]
export const TREES = [[-24, 21, 1.1], [-26, 12, 1.25], [24.5, 20, 1.15], [26, 11.5, 1.0], [-9, -4.5, 0.95], [9.5, -4.2, 1.0], [-20, 28.5, 0.9], [21, 29, 0.95], [-23, -14, 1.2], [24, -12.5, 1.15], [-12, -20.5, 1.05], [16.5, -27, 1.0], [-33, 9, 1.1], [34, 10, 1.05], [-14, -33, 1.2]];
for (const [x, z, k] of TREES) SOLID.push([x, z, 0.42 * k]);

// ---- 住人。zone: その一帯の さびが落ちると、自分の名前を思いだす（-1=はじめから おぼえている）
export const PEOPLE = [
  { id: 'suzu', model: 'child', name: 'スズ', zone: -1, lx: 1.9, z: 21.2, rot: 0.2, dye: { e4665a: 'f2f0ea', f6c03c: 'd8574a', '4e84c6': '3d5a8c', '5a669c': '6b3f34' } },
  { id: 'yukine', model: 'granny', name: '氷室番のユキネ', zone: 0, lx: -15.2, z: 3.4, rot: -1.9, dye: { '8a6cb8': '4f8fc4', f3d9ec: 'e8f4fc', d9d4e2: 'f4f4fa' } },
  { id: 'kikyo', model: 'inn', name: '宿のキキョウ', zone: 0, lx: -11.6, z: 15.6, rot: 1.3, dye: { '429c8a': '7d62b8', d87e3c: '3b3550', fca854: 'f3e2f8' } },
  { id: 'kanato', model: 'guard', name: '火の見番のカナト', zone: 1, lx: 17.2, z: 4.2, rot: 1.8, dye: { '4272ae': 'c8493f', d8deea: '3f4a78', e4a83c: 'f2e2b8', '6c4836': '2f2c40' } },
  { id: 'minato', model: 'farmer', name: '荷船のミナト', zone: 1, lx: 9.8, z: 30.5, rot: -0.6, dye: { cc544e: '2f7fa8', '78483c': 'b8683a', fce4a2: 'f4f4ee' } },
  { id: 'tessai', model: 'elder', name: '鍛冶のテッサイ', zone: 2, lx: 4.6, z: -20.6, rot: 0.3, dye: { '6c5aa8': '4a3f52', f0c65a: 'd8643a', e9e6ee: '8c8896' } },
].map((p) => ({ ...p, ...at(p.lx, p.z), stay: true, kuro: true, rust: p.zone >= 0 }));
const WORDS = {
  suzu: [
    ['わたし、スズ！ スズ、スズ、スズ。……ほら、三回。これで きょうも だいじょうぶ。', '氷室から、さむい声が するの。「ダレ、ダッケ」って。……あの子も、名前を わすれちゃったんだ。'],
    ['ユキネおばあちゃんが、わらった！ ……西のほう、色が もどってる！', '東の やぐらの鐘は、鳴りかたを わすれちゃったの。海のむこうの、朝の鐘が とまった日から、ずっと。'],
    ['カナト兄ちゃんの鐘、きこえた？ むかしは、毎日 きこえてたんだって。', '奥の たたら場だけ、まだ まっ赤なの。テッサイおじさん、ずっと 切れた糸を にぎってる。'],
    ['みんなの名前、ぜんぶ いえるよ！ ユキネ、キキョウ、カナト、テッサイ、にいちゃん。それから……{you}！', 'もう、三回 いわなくても、わすれないね。……でも いっちゃう。すきだから！'],
  ],
  yukine: [['……さむいねえ。だれかを、待っていた気が するんだが。', '手の しもやけが、なおらないんだよ。だれと いっしょに、氷を はこんだんだったかねえ……。'], ['わたしは ユキネ。この氷室を、五十年 守ってきた 氷室番だよ。', 'ヤマちゃんとは、子どものころからの 仲さ。この しもやけは、ふたりで 氷を はこんだ しるしなんだよ。']],
  kikyo: [['いらっしゃい……ませ？ ここは、なんの お店だったかしら……。', '帳面の名前が、みんな さびて 読めないの。わたしの名前も、どこかに あるはずなのに。'], ['いらっしゃいませ！ わたしは キキョウ。ここは、鍵を たのみに来た人の 宿なのよ。', '井戸の水を、どうぞ。さびが落ちて、つめたくて おいしいの。つかれも とれますよ。']],
  kanato: [['鐘が、あるんだ。……でも、いつ、なんのために 鳴らすんだっけ。', '上へ のぼろうと するたびに、わすれるんだ。どうして、のぼろうと したのかを。'], ['おれは カナト、火の見番だ！ 朝と、昼と、火事のとき。半鐘を 鳴らすのが おれの仕事さ。', '五彩の島の鐘が きこえた時、体が かってに うごいたんだ。……朝の音は、ひとりじゃ 鳴らせないんだな。']],
  minato: [['船が、ある。どこかへ、なにかを はこぶ船が。……どこへ、だったかな。', '潮の においは、なつかしいんだ。だれかが「おかえり」って、いってくれた気がして。'], ['おれは ミナト。スズの にいちゃんで、荷船の船のりさ。毎朝、あいつと 三回ずつ 名前を よびあってるよ。', 'さびが 海をわたったのは、おれの船が はこんだ鍵からかも しれねえな。……こんどは、ぴかぴかのを とどけるよ。']],
  tessai: [['……この糸。どこへ、つながって いたんだろうな。', '切れた糸の先を、ずっと見ている。空の、あのへんに、だれかが いたような……。'], ['おれは テッサイ。この たたら場の、鍛冶頭だ。', 'さいしょの鍵は、ここで 五百年前に 打たれた。ふたつで ひと組。……ひとつは 王、もうひとつは、名前を なくした友だちの鍵だ。', 'その名前を だれも よばなくなった日から、村の鍵が さびはじめた。……さびは、さみしさの 色なんだよ。']],
};
const FORGOT = { suzu: ['あれ……？ まいあさ いう名前が、ひとつ ふえてた気が するのに。', 'えっと、えっと……。ごめんね、だれだっけ？ わたし、スズ！'], other: ['おや、旅の人かい。くろがね村へ、ようこそ。', '……へんだな。この村の恩人の顔を、だれも 思いだせないんだ。'] };
// いま話すこと。off=さびが落ちた一帯 [西, 東, 北]、lost=だれもが主人公を わすれている間
export function wordsOf(id, off, lost) { if (lost) return FORGOT[id] || FORGOT.other; const p = PEOPLE.find((q) => q.id === id), n = off.filter(Boolean).length; return id === 'suzu' ? WORDS.suzu[n] : WORDS[id][off[p.zone] ? 1 : 0]; }
export const awake = (p, off) => p.zone < 0 || off[p.zone];
export const nameOf = (p, off) => (awake(p, off) ? p.name : '？？？');

// さびが落ちて、村に のこった妖。[だれ, 姿, x, z, 向き, 大きさ, 出る一帯, せりふ]
export const PALS = [
  { id: 'kakiguma', form: 1, name: 'コオリヤマ', x: -21.2, z: 3.6, rot: 1.2, k: 1.35, zone: 0, say: ['おいらは コオリヤマ！ へへ、自分の名前って、いいもんだな。', 'ユキネと、また 氷を はこんでるんだ。こんどは 忘れないように、氷に 名前を ほってある！'] },
  { id: 'denchi', form: 1, name: 'ボルトデンデン', x: 24.2, z: 4.0, rot: -1.0, k: 1.3, zone: 1, say: ['朝は 五彩の島の鐘、昼は ここの半鐘。いそがしいんだ、おいら！', 'カナトは、いいヤツだぞ。海ごしに 鐘で「おはよう」って いいあって、友だちに なったんだ。'] },
  { id: 'kazekomori', form: 1, name: 'オオダコバット', x: -5.4, z: -20.4, rot: 0.5, k: 1.3, zone: 2, say: ['糸が つながってるって、いいな。どこまで飛んでも、帰る所が わかるんだ。', 'テッサイは、子どものころ 毎日 おれを あげてくれた。……おぼえてたのに、さびが かくしてたんだ。'] },
];
// 立ちどまって しらべる所。a=さびている間、b=さびが落ちたあと
export const LOOKS = [
  { id: 'sign', x: 3.2, z: 32.2, zone: 1, a: ['門の字は、さびて 読めない。「く……が……村」。', 'つるされた鍵は、風が ふいても 音を たてない。'], b: ['「くろがね村　鍵打ちの里」。', 'つるされた鍵が、しゃらん、しゃらんと 鳴っている。'] },
  { id: 'rack', x: 6.3, z: 15.6, zone: 1, a: ['鍵かけの たな。名札の字が、ぜんぶ さびている。', 'だれの鍵か、もう だれにも わからない。'], b: ['鍵かけの たな。名札の字が、ちゃんと 読める。', '「トウジさま」「サワさま」。……めぐり里の人の 鍵も ある！'] },
  { id: 'anvil', x: 6.1, z: 3.7, zone: 1, a: ['大きな金床。つちを ふりおろしたまま、さびついている。'], b: ['大きな金床。子どもたちが、つちの音を まねして あそんでいる。'] },
  { id: 'stone', x: 0, z: 9.3, zone: 0, a: ['大きな鍵の 石碑。ふたつの名前が ならんで、ひとつだけ さびて 読めない。'], b: ['石碑の鍵が、あわく 光っている。「さいしょの鍵、ここに生まれる」。', 'ならんだ ふたつの名前。ひとつは「カギキング」。もうひとつは――'] },
  { id: 'furo', x: 0, z: -30.6, zone: 2, a: ['つめたい炉。鍵あなの形の口から、赤いさびが こぼれている。'], b: ['炉の火が、ごうごうと もえている。', '切るための火では ない。ふたつの鉄を、ひとつに むすぶ火だ。'] },
];
export const WELL = { x: -6.5, z: 3.4 };
// さびが のこっている一帯に うろつく、さびた小さな妖。in: いまの一帯の番号の時だけ いる
export const WILDS = [
  { id: 'kr1', kind: 'sabik', x: -10.5, z: 7.2, in: 0, lv: 9, move: 'roam', foes: ['sabik'] }, { id: 'kr2', kind: 'sabig', x: -13.5, z: -3.5, in: 0, lv: 10, move: 'chase', foes: ['sabig', 'sabik'] },
  { id: 'kr3', kind: 'sabiw', x: 10.5, z: 8.4, in: 1, lv: 15, move: 'flee', foes: ['sabiw', 'sabiw'] }, { id: 'kr4', kind: 'sabig', x: 13.5, z: -3.2, in: 1, lv: 16, move: 'chase', foes: ['sabig', 'sabiw'] },
  { id: 'kr5', kind: 'sabik', x: -4.5, z: -12.5, in: 2, lv: 20, move: 'roam', foes: ['sabik', 'sabig'] }, { id: 'kr6', kind: 'sabiw', x: 6.5, z: -14.5, in: 2, lv: 21, move: 'chase', foes: ['sabiw', 'sabig', 'sabiw'] },
].map((d) => ({ ...d, ...at(d.x, d.z), kuro: d.in }));

export function resolve(p, r = 0.36, off = [true, true, true]) {
  let x = p.x - KX, { z } = p;
  for (let k = 0; k < 2; k++) {
    for (const [cx, cz, m] of SOLID) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), w = m + r; if (d < w) { x = d > 1e-4 ? cx + dx / d * w : cx + w; z = d > 1e-4 ? cz + dz / d * w : cz; } }
    for (const q of PALS) if (off[q.zone]) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), w = 0.7 + r; if (d < w) { x = q.x + (dx / d || 0) * w; z = q.z + (dz / d || 1) * w; } }
    for (const q of PEOPLE) { const dx = x - q.lx, dz = z - q.z, d = Math.hypot(dx, dz), w = 0.3 + r; if (d < w) { x = q.lx + (dx / d || 0) * w; z = q.z + (dz / d || 1) * w; } }
    if (z > PIER.z0 && Math.abs(x) < 1.6) { x = Math.max(r - 1.5, Math.min(1.5 - r, x)); z = Math.min(z, PIER.z1 - r); continue; }      // 桟橋の上
    for (let i = 0; i < 8; i++) { const e = coast(x, z); if (e >= 2.2) break; const gx = coast(x + 0.5, z) - coast(x - 0.5, z), gz = coast(x, z + 0.5) - coast(x, z - 0.5), g = Math.hypot(gx, gz) || 1; x += gx / g * Math.min(2, 2.2 - e + 0.01); z += gz / g * Math.min(2, 2.2 - e + 0.01); }
  }
  p.x = KX + x; p.z = z; return p;
}
export function areaOf(wx, z) { const x = wx - KX; return z > 38 ? 'くろがねの浜' : z < -17 ? 'たたら場' : x < -18 && z < 8 ? '氷室の丘' : x > 18 && z < 8 ? '火の見の丘' : 'くろがね村'; }
export function reach(p, off) {
  const x = p.x - KX, { z } = p, d = (q) => Math.hypot(x - q.x, z - q.z); if (Math.hypot(x, z - 53.5) < 2.4) return { kind: 'boat', text: '船にのる', d: 1 };
  for (const q of PALS) if (off[q.zone] && d(q) < 2.1) return { kind: 'kuropal', id: q.id, text: 'はなす', d: d(q) };
  if (d(WELL) < 1.5) return off[0] ? { kind: 'kurowell', text: 'のむ', d: d(WELL) } : { kind: 'tell', lines: ['井戸の水は、さびの色。……のめそうに ない。'], text: 'しらべる', d: d(WELL) };
  if (off[1] && Math.hypot(x - 26, z + 1) < 1.8) return { kind: 'hansho', text: '鐘をつく', d: 1 };
  const l = LOOKS.find((q) => d(q) < 1.7); return l ? { kind: 'tell', lines: off[l.zone] ? l.b : l.a, text: 'しらべる', d: d(l) } : null;
}
// カメラと主人公の間に、大きな建物があるか
const TALL = [...HOUSES.flatMap(([, x, z, r, l]) => l.map(([a, b, m]) => [...turned(x, z, r, a, b), m + 0.8])), [-3, GATE.z, 1], [3, GATE.z, 1]];
export function hides(x0, y0, z0, x1, y1, z1) { for (let i = 2; i <= 10; i++) { const k = i / 10, x = x0 + (x1 - x0) * k - KX, y = y0 + (y1 - y0) * k, z = z0 + (z1 - z0) * k; if (y < land(x, z) + 5.2 && TALL.some(([a, b, m]) => Math.hypot(x - a, z - b) < m)) return true; } return false; }
