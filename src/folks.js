// 里のにぎわい: 歩きまわる里の人と、広場へ あそびに来る仲間の妖。決まりと言葉だけ（画面は folkview.js）
import { UNITS, ITEMS } from './data.js';
import { ground, inTown } from './land.js';

// route: 歩いてまわる所（1つだけなら その場に立つ）。call: ときどき手をふって よびこむ。home: 夜は家に帰る
export const FOLKS = [
  { id: 'cook', model: 'cook', name: 'あめ屋のゴロウ', x: 5.4, z: -9.55, rot: 0, call: true, stay: true, up: 0.34 },
  { id: 'florist', model: 'florist', name: '花屋のソウ', x: -6.1, z: -9.65, rot: 0, call: true, stay: true, up: 0.34 },
  { id: 'granny', model: 'granny', name: 'フミばあ', x: -4.3, z: 9.0, rot: 2.6, speed: 0.75, pause: 7, home: true, route: [[-4.3, 9.0], [-5.6, 11.8], [-2.2, 13.2], [-1.6, 9.6]] },
  { id: 'yuzu', model: 'yuzu', name: 'ユズ', x: 5.2, z: -3.4, rot: 0, speed: 3.6, pause: 1.4, home: true, route: [[4.2, -3.6], [-0.8, -5.6], [-5.0, -2.6], [-4.9, 2.2], [-0.6, 5.6], [4.6, 1.4]] },
  { id: 'smith', model: 'guard', dye: { '4272ae': '7d4f9e', d8deea: 'f0dcae', e4a83c: '5b3a72', '6c4836': 'b8783a', '36427e': '4a4668' }, name: '鍵屋のテツ', x: 15.5, z: -10.5, rot: -0.7, stay: true },
  { id: 'aunt', model: 'inn', dye: { '429c8a': 'd8588a', d87e3c: '5b3a2e', fca854: 'f3d27a' }, name: 'せんたくのキヨ', x: -13.6, z: 2.4, rot: 1.9, stay: true },
  { id: 'genza', model: 'elder', dye: { '6c5aa8': '2f62a8', f0c65a: 'e2573f', e9e6ee: '5a4a44' }, name: '棟梁のゲンザ', x: -4.3, z: 19.4, rot: 0.6, stay: true },
  { id: 'carter', model: 'farmer', dye: { cc544e: '4f86c0', '78483c': '3c3648', fce4a2: 'fbeed0' }, name: '荷はこびのマツ', x: 9.0, z: 3.0, rot: -1.2, speed: 1.15, pause: 5, route: [[9.0, 2.6], [15.4, 0.6], [9.2, -1.7]] },
];
const L = {
  cook: (s) => (s.quest.orbs.step < 2 ? ['へい、らっしゃい！ ……と言いてえが、大風で屋根が飛びそうでな。', '名物りんごあめは、道具屋のゴンゾのところにも おいてもらってるよ。'] : ['へい、らっしゃい！ りんごあめは、里の名物さ。', '妖にあげると、ほっぺが落ちそうな顔をするんだよ。戦いのとちゅうで あげてみな！']),
  florist: () => ['この花はね、花の丘から分けてもらったんだ。', '丘には、妖たちも昼寝に来るよ。ねている子を見つけたら、そっと近づいてごらん。'],
  granny: () => ['わたしが子どものころはねえ、夜になると 妖と人が、この輪のまわりでおどったもんだよ。', 'おまえさんの鍵束、いい音がするねえ。ちりん、ちりんと。'],
  yuzu: () => ['きゃはは！ つかまえてみてー！', 'あのね、妖さんと おにごっこしてたの。あの子たち、すっごく はやいんだよ！'],
  smith: () => ['鍵のことなら、おれに聞きな。妖の鍵は、約束のしるしに 妖が自分でこしらえる。だから一本ずつ、形がちがう。', 'おれにできるのは、みがくことさ。よくみがいた鍵は、持ちぬしの妖まで 強くするんだぜ。'],
  aunt: () => ['あら、こんにちは。きょうは よくかわきそうだわ。', '大風の日は、せんたく物が灯台まで飛んでいったのよ。ほんとよ？'],
  genza: (s) => (s.town?.built?.length >= 7 ? ['見ろ、この通りを！ おれの大工人生で、いちばんの しごとだ。', 'ぜんぶ、おまえさんが あつめた お金で建ったんだぜ。'] : s.town?.built?.length ? ['よう、だんな！ 通りが にぎやかに なってきたな。', 'つぎは、なにを建てる？ 金は かかるが、腕は たしかだぜ。'] : ['おれは 大工の棟梁、ゲンザ。門の南は、ごらんのとおり、なんにもない 草っぱらだ。', 'ここに、りっぱな通りを作りたいんだが……先立つ物が なくてなあ。力を かしてくれるかい？']),
  carter: () => ['よっこらせ。畑のやさいを、宿と屋台にとどけるところさ。', '東の道をまっすぐ行くと、かがみ湖だ。水辺の妖は、水のそばにしか いないぜ。'],
};
// 夜、家にいるときの話と、家の中だけで会う人
const HOME = {
  granny: () => ['おや、よう来たね。火のそばへ おすわり。', '夜の野はね、昼とは ちがう子たちが歩いているよ。こわがらんで、よく見てごらん。'],
  yuzu: () => ['しーっ！ ほんとは、もう ねる時間なの。', 'ねえ、ときどき ふえの音がするの、きこえる？ ……ユズだけ なのかなあ。'],
};
Object.assign(L, {
  scholar: (s) => (s.quest.nushi.step === 2 ? ['大風のヌシは、わるい妖ではなかった。……では、だれが あの風をおこさせたのだろう？', '日記の、にじんだページ。あそこに 答えがあるはずなんだ。'] : ['ぼくは、里の古い話をしらべているんだ。本だなは、自由に見ていいよ。', 'おかしいんだ。どの本も、同じ年のページだけが 読めなくなっている。']),
  guest: () => ['旅のとちゅうで、ひと休みさ。ここのごはんは 日本一……いや、島いちばんだね。', '灯台の方から来たんだが、夜の海に 光る船を見たよ。のっていたのは、人じゃなかったなあ。'],
  novice: () => ['いらっしゃいませっ！ 親方は、おもてで お客さんを待ってます！', 'ぼく、いつか「なまえのない鍵」に あう錠前を見つけるのが夢なんです！'],
});
const LOST = { scholar: 'きみは……旅の人かい？ 本なら、自由に読んでいいよ。', guest: 'やあ。きみも旅の人かい。', novice: 'いらっしゃいませっ！ はじめての お客さんですね！', genza: 'よう、旅の人かい。この通り、だれが建てたんだったかな……。', cook: 'へい、らっしゃい！ お客さん、はじめてだね？', florist: 'こんにちは。はじめて見る顔だね。旅の人かな。', granny: 'おや……。どこかで、鍵の音を聞いた気がするねえ。', yuzu: 'おにいちゃんたち、だあれ？', smith: '見ない顔だな。……だが、いい鍵束だ。', aunt: 'あら、旅の方？ ごゆっくりね。', carter: 'よう、旅の人。道にまよったのかい？' };
export const linesOf = (s, id, lost, home) => (home && !lost && HOME[id] ? HOME[id](s) : lost ? [LOST[id].replace('おにいちゃんたち', 'あなた')] : L[id](s));
export const isFolk = (id) => id in L;

// ---- 広場へ あそびに来る妖。日がかわるごとに顔ぶれも かわる。隊の外にいる子から先に
export const GUESTS = 3;
export function guests(s, turn = 0) {
  const all = Object.keys(s.party.hp), out = all.filter((id) => !s.party.order.includes(id)), team = s.party.order.filter((id) => id && all.includes(id));
  const roll = (l) => l.map((_, i) => l[(i + turn) % l.length]); return [...roll(out), ...roll(team)].slice(0, GUESTS);
}
const SAY = {
  attack: ['ぶんぶんと 腕をふりまわして、やる気まんまんだ！', 'かけっこの とちゅうみたい。'], guard: ['どっしりと すわって、日なたぼっこをしている。', '里の子どもたちを、見まもっているみたい。'],
  heal: ['うっとりと 目をほそめている。', '花だんの花に、水をあげていたみたい。'], cheer: ['くるくる おどって、うれしそう！', '里の人の話を、にこにこ聞いている。'],
};
export const petLine = (id, n) => { const l = SAY[UNITS[id].role] || SAY.cheer; return l[n % l.length]; };
// なでると、一日に一度だけ おみやげをくれる。二度は もらえない
const GIFTS = ['dango', 'ringo', 'imo', 'niboshi', 'kizu'];
export function gift(s, add, rnd = Math.random) {
  if (s.gift) return null; const id = GIFTS[Math.floor(rnd() * GIFTS.length)]; s.gift = true; add(s, id, 1); return ITEMS[id].name;
}
export const inSquare = (x, z) => inTown(x, z) && Number.isFinite(ground(x, z));
