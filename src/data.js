// 物語・人・品物のデータ。文章はすべてオリジナル
export const ITEMS = {
  kizu: { name: 'きずぐすり', kind: 'use', price: 12, heal: 20, text: '仲間ひとりのHPを20かいふく。' },
  dango: { name: 'よもぎだんご', kind: 'use', price: 6, heal: 8, text: '仲間ひとりのHPを8かいふく。ミオの大好物。' },
  kinoken: { name: 'いさみの鈴', kind: 'weapon', price: 45, atk: 4, text: '輪につけると、隊みんなのこうげき+4。' },
  tabifuku: { name: 'まもりの組ひも', kind: 'armor', price: 38, def: 3, text: '輪につけると、隊みんなのしゅび+3。' },
  udewa: { name: 'めぐりの腕輪', kind: 'charm', price: 0, atk: 1, def: 2, text: '隊みんなのこうげき+1 しゅび+2。六つ輪の光がやどる。' },
  soyokaze: { name: 'そよかぜの羽根', kind: 'charm', price: 0, atk: 5, def: 3, text: '隊みんなのこうげき+5 しゅび+3。ヌシが残した、やさしい風。' },
};
export const SHOP = ['kizu', 'dango', 'kinoken', 'tabifuku'];
export const SLOTS = { weapon: '鈴', armor: 'ひも', charm: 'かざり' };
export const INN_PRICE = 8;

export const QUEST = {
  id: 'orbs',
  name: '六つ輪の玉さがし',
  reward: { gold: 120, exp: 12, item: 'udewa' },
  orbs: [
    { id: 'hana', x: 23, z: -40, where: '東の花の丘' },
    { id: 'mori', x: -24, z: -63, where: '西の森のあき地' },
    { id: 'tou', x: 8.5, z: -84, where: '塔のふもと' },
  ],
};

// 第一章のしめくくり。報酬は一度きり
export const NUSHI = { id: 'nushi', name: '大風のヌシ', reward: { gold: 300, exp: 40, item: 'soyokaze' }, x: 2, z: -83.6 };

// anim は待っているときの動き
export const NPCS = [
  { id: 'elder', model: 'elder', name: '長老トウジ', x: -7.2, z: 5.2, rot: 0.9 },
  { id: 'inn', model: 'inn', name: 'おかみハナエ', x: -8.3, z: -1.6, rot: 0.35, role: 'inn' },
  { id: 'shop', model: 'merchant', name: '道具屋ゴンゾ', x: 10.6, z: -0.6, rot: -0.35, role: 'shop' },
  { id: 'mio', model: 'child', name: 'ミオ', x: 3.4, z: 3.6, rot: -0.7 },
  { id: 'guard', model: 'guard', name: '門番ダイゴ', x: 1.9, z: -16.4, rot: -0.3 },
  { id: 'farmer', model: 'farmer', name: '粉ひきのサワ', x: -10.5, z: -30.5, rot: 0.8 },
];

export function talk(id, s) {
  const q = s.quest.orbs, n = q.got.length;
  const left = QUEST.orbs.filter((o) => !q.got.includes(o.id)).map((o) => o.where);
  switch (id) {
    case 'elder':
      if (!s.partner) return { lines: ['おお、目をさましたか、めぐり手よ。', 'その腰の輪は、妖と約束をかわす者のしるしじゃ。', 'ここに、おぬしを待っておった妖が三体おる。一体を、さいしょの相棒にえらんでやってくれ。'], starter: true };
      if (q.step === 0) return {
        lines: ['広場の「六つ輪」を見たかの。ゆうべの大風で、赤い玉が三つ、野に飛ばされてしもうた。', '輪が欠けると、里の灯りも人の縁もまわらなくなる。どうか、ひろい集めてくれんか。', '野には気の荒い妖もおる。おぬしは輪をまわし、鍵をひねればよい。扉がひらき、仲間が力を貸してくれる。', '戦って心が通えば、その妖も鍵をくれるじゃろう。まずは仲間を三体にするとよいぞ。'],
        ask: { text: '玉さがしを引き受けますか？', yes: 'accept', yesLabel: '引き受ける', noLabel: 'あとで', no: ['むりにとは言わん。気が向いたら、また声をかけておくれ。'] },
      };
      if (q.step === 1) return n < 3
        ? { lines: [`赤い玉は、あと${3 - n}つじゃ。`, `のこりは「${left[0]}」のあたりに落ちたはずじゃ。`] }
        : { lines: ['おお……三つともそろっておる！', 'さっそく六つ輪へもどすとしよう。'], done: 'claim' };
      if (s.quest.nushi.step === 0) return {
        lines: ['見なさい、六つ輪がまわりはじめた。……じゃが、風がまだおさまらん。', '大風のもとは、北の塔のふもとにおる「大風のヌシ」。胸の大ぶくろに風をためこむ、嵐の怪鳥じゃ。', 'ヌシが風を吸いこみはじめたら、わざをぶつけて、ふくろをしぼませるのじゃ。'],
        ask: { text: '大風のヌシをしずめに行きますか？', yes: 'nushi', yesLabel: '引き受ける', noLabel: 'したくする', no: ['うむ。鍵の順をととのえ、宿で休んでからでもよい。'] },
      };
      if (s.quest.nushi.step === 1) return { lines: ['ヌシは塔のふもとじゃ。遠くからでも見える、いちばん高い塔をめざすのじゃぞ。', '風を吸いこんだら、わざじゃ。わすれるでないぞ。'] };
      return { lines: ['風が、やさしくなったのう。おぬしと、仲間たちのおかげじゃ。', '塔の上の灯りが、ひとつともっておった。……つぎの道が、ひらくのかもしれん。'] };
    case 'mio':
      if (q.step === 0) return { lines: ['ねえねえ、腰の大きな輪っか、なあに？ かっこいい！', '長老さまが、あなたをさがしてたよ。むらさきの屋根のおうち！'] };
      if (q.step === 1) return { lines: [q.got.includes('hana') ? 'お花の丘の玉、見つけたんだね！ すごーい！' : 'あのね、赤いのがひゅーんって、東のお花の丘に落ちるの見たよ！'] };
      return { lines: [s.quest.nushi.step === 2 ? 'そよ風、きもちいいね！ あなたの妖さんも、にこにこしてる！' : '六つ輪、きらきらしてる！ ありがとう！'] };
    case 'guard':
      if (!s.partner) return { lines: ['この先の「そよぎ野」には、気の荒い妖もいる。', '先に長老トウジに会うといい。紫の丸屋根の家の前だ。'] };
      if (q.step === 1) return { lines: ['玉さがしか、ごくろうさん。', q.got.includes('tou') ? '塔まで行って帰ってきたのか。たいした足だ。' : '道なりに橋をわたって、ずっと北へ行くと塔がある。ふもとで何か光っていたぞ。'] };
      return { lines: ['ここから先は「そよぎ野」だ。', '道からはずれて、草原も森も川の中も、好きに歩いていい。高い塔や千年樹が目じるしだ。つかれたら宿で休めよ。'] };
    case 'farmer':
      if (q.step === 1 && !q.got.includes('mori')) return { lines: ['風車の羽根に、赤い玉がこつんと当たってねえ。', '川向こうの、西の森のほうへころがっていったよ。'] };
      return { lines: ['いい風だねえ。今日は粉がよくひけるよ。'] };
    case 'inn': return { lines: ['いらっしゃい！ 旅の宿「みかづき屋」だよ。'], open: 'inn' };
    case 'shop': return { lines: ['らっしゃい！ 旅の道具なら、なんでもござれだ。'], open: 'shop' };
  }
  return { lines: ['……'] };
}

// ---- 仲間。1体に鍵1本。強さは「はじめの値 + レベルごとの伸び」。主人公は戦わず、輪をまわして指揮する
// 最初に選ぶ相棒。属性と役割がそれぞれ違う。まだ進化前
export const STARTERS = {
  chochiko: { elem: 'ひ', color: '#ff7a2f', line: 'ひとつ目の提灯のお化けと、狐火がひとつになった子。うれしいと舌がぺろり。', dots: [5, 2, 3] },
  dotema: { elem: 'つち', color: '#8f83cf', line: 'のんびりやの石の子獅子。みんなの前に立つと、たのもしい。', dots: [2, 5, 2] },
  tsuyuha: { elem: 'みず', color: '#35b8ee', line: 'やさしいひなの水竜。しっぽのしずくで、いたいのを治す。', dots: [2, 3, 5] },
};
// rank: E→D→C→B→A→S。チョウチコは進化で D→B→S。ほかの相棒は進化前なのでE。mag=ようりょく（わざと、いやしの強さ）
export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
export const UNITS = {
  chochiko: { name: 'チョウチコ', rank: 'D', role: 'attack', roleName: 'こうげき', hp: 24, hpUp: 4.5, atk: 8, atkUp: 2, mag: 8, magUp: 2, def: 2, defUp: 0.5, spd: 0.95, waza: { name: 'ちょうちん火', kind: 'one', power: 4.6, game: 'mash' }, friend: 'みつけた！ ぼくも、いっしょに行きたいな！',
    // 進化: lv になると、その姿へ。k は能力の倍率。書いていないものは前のまま
    evo: [{ lv: 8, name: 'バケチョウ', rank: 'B', k: 1.3, waza: { name: 'おおほむら', kind: 'one', power: 5, game: 'mash' } },
      { lv: 20, name: 'ダイカエン', rank: 'S', k: 1.75, waza: { name: '大火炎ぐるま', kind: 'all', power: 3.4, game: 'mash' } }] },
  dotema: { name: 'ドテマ', rank: 'E', role: 'guard', roleName: 'たて', hp: 44, hpUp: 8, atk: 5, atkUp: 1, mag: 4, magUp: 1, def: 6, defUp: 1.3, spd: 0.7, waza: { name: '土手がまえ', kind: 'shield', power: 1, game: 'mash' }, friend: '……まってた。となりを、あるいてもいい？' },
  tsuyuha: { name: 'ツユハ', rank: 'E', role: 'heal', roleName: 'いやし', hp: 26, hpUp: 5, atk: 4, atkUp: 1, mag: 9, magUp: 2, def: 3, defUp: 0.6, spd: 0.85, waza: { name: 'あさつゆ', kind: 'heal', power: 0.55, game: 'time' }, friend: '鍵の音、きこえたの！ わたしも、つれていって？' },
  kazane: { name: 'カザネ', rank: 'C', role: 'attack', roleName: 'はやわざ', hp: 22, hpUp: 4, atk: 5, atkUp: 1.4, mag: 5, magUp: 1.4, def: 2, defUp: 0.5, spd: 1.6, waza: { name: 'つむじ羽', kind: 'all', power: 2.0, game: 'mash' }, friend: '風よりはやいきみ、気にいった！ いっしょに飛ぼう！' },
  rinne: { name: 'リンネ', rank: 'C', role: 'cheer', roleName: 'はげまし', hp: 27, hpUp: 5, atk: 4, atkUp: 1.1, mag: 9, magUp: 2, def: 3, defUp: 0.7, spd: 0.9, waza: { name: 'めぐりの音', kind: 'cheer', power: 1, game: 'time' }, friend: 'りんりん……いい音の輪ね。わたしの音も、くわえて？' },
  fuwari: { model: 'fuwagumo', name: 'フワリ', rank: 'C', role: 'attack', roleName: 'こうげき', hp: 27, hpUp: 5, atk: 6, atkUp: 1.7, mag: 6, magUp: 1.7, def: 3, defUp: 0.7, spd: 1.0, waza: { name: 'ころころ雷', kind: 'all', power: 2.3, game: 'time' }, friend: 'ふわあ……きみのそば、あったかい。ついてくね。' },
  kinoko: { name: 'ハラペコダケ', rank: 'D', role: 'heal', roleName: 'いやし', hp: 34, hpUp: 6, atk: 5, atkUp: 1.2, mag: 8, magUp: 1.8, def: 3, defUp: 0.7, spd: 0.75, waza: { name: 'おすそわけ', kind: 'heal', power: 0.6, game: 'mash' }, friend: 'おなか、いっぱいになった……。ともだちになって！' },
  togemari: { name: 'トゲマリ', rank: 'D', role: 'guard', roleName: 'たて', hp: 38, hpUp: 7, atk: 7, atkUp: 1.4, mag: 7, magUp: 1.4, def: 5, defUp: 1.1, spd: 0.75, waza: { name: 'いがぐり返し', kind: 'one', power: 4.0, game: 'time' }, friend: 'おまえ、なかなかやるな。ついていってやる！' },
};
// 鍵。形と色が仲間ごとに違う。promise はかわした約束
export const KEYS = {
  chochiko: { name: 'ともしびの鍵', color: '#e8552f', promise: '「くらい道は、ぼくが先に歩くよ」' },
  dotema: { name: 'どての鍵', color: '#6cc24f', promise: '「つかれたら、背中でひとやすみしな」' },
  tsuyuha: { name: 'あさつゆの鍵', color: '#4cc4dc', promise: '「いたいときは、すぐ言うこと！」' },
  kazane: { name: 'かぜきりの鍵', color: '#8a6fd6', promise: '「呼ばれたら、いちばんに飛んでいく」' },
  rinne: { name: 'すずなりの鍵', color: '#f2b638', promise: '「さみしい夜は、鈴を鳴らしてね」' },
  fuwari: { name: 'くもまの鍵', color: '#c3cdf4', promise: '「雨の日は、かさのかわりになるよ」' },
  kinoko: { name: 'はらぺこの鍵', color: '#d8478a', promise: '「おやつは、かならずはんぶんこ」' },
  togemari: { name: 'いがぐりの鍵', color: '#a4b23a', promise: '「せなかは、まかせておけ」' },
};
export const FOES = {
  kinoko: { name: 'ハラペコダケ', rank: 'D', hp: 280, atk: 11, def: 2, spd: 0.62, exp: 5, gold: 9, drop: ['dango', 0.3], big: ['fog', 'lock'], curse: 0.3 },
  togemari: { name: 'トゲマリ', rank: 'D', hp: 235, atk: 12, def: 3, spd: 0.75, exp: 6, gold: 11, drop: ['kizu', 0.25], big: ['slam', 'lock'], curse: 0 },
  fuwagumo: { name: 'フワグモ', rank: 'C', hp: 185, atk: 10, def: 1, spd: 0.8, exp: 9, gold: 18, drop: ['kizu', 0.4], big: ['fog', 'slam'], curse: 0.45 },
  kazane: { name: 'カザネ', rank: 'C', hp: 190, atk: 9, def: 1, spd: 1.15, exp: 10, gold: 16, drop: ['kizu', 0.35], big: ['lock', 'fog'], curse: 0 },
  rinne: { name: 'リンネ', rank: 'C', hp: 215, atk: 10, def: 2, spd: 0.8, exp: 10, gold: 18, drop: ['kizu', 0.35], big: ['fog', 'slam'], curse: 0.2 },
  kazenushi: { name: '大風のヌシ', rank: 'A', boss: true, hp: 1150, atk: 15, def: 4, spd: 0.85, exp: 0, gold: 0, drop: ['kizu', 0], big: ['lock', 'gale', 'slam', 'gale', 'fog'], curse: 0.15 },
};
// 予告つきの大技。避け方がそれぞれ違う
export const BIGS = {
  lock: { name: 'ねらいうち', time: 4.2, hint: '印の仲間を、うしろへ回せ！' },
  slam: { name: 'ずどんおとし', time: 4.4, hint: '印の場所へ、たて役を回せ！' },
  gale: { name: '大ぶくろ', time: 9, hint: 'わざで、しぼませろ！' },
  fog: { name: 'のろいの霧', time: 4.6, hint: '輪を3回まわして、吹きはらえ！' },
};
// move: roam うろうろ / chase 近づくと追う / flee 近づくと逃げる
export const SPAWNS = [
  { id: 'k1', kind: 'kinoko', x: 9, z: -29.5, move: 'roam', foes: ['kinoko'] },
  { id: 'k2', kind: 'kinoko', x: -8, z: -66, move: 'roam', foes: ['kinoko', 'fuwagumo'] },
  { id: 't1', kind: 'togemari', x: 15.5, z: -45.5, move: 'chase', foes: ['togemari'] },
  { id: 't2', kind: 'togemari', x: 10, z: -65, move: 'chase', foes: ['togemari', 'kinoko'] },
  { id: 't3', kind: 'togemari', x: -4, z: -76, move: 'chase', foes: ['togemari', 'togemari'] },
  { id: 'f1', kind: 'fuwagumo', x: -8, z: -40, move: 'flee', foes: ['fuwagumo'] },
  { id: 'f2', kind: 'fuwagumo', x: 17, z: -76, move: 'flee', foes: ['fuwagumo', 'fuwagumo'] },
  { id: 'k3', kind: 'kinoko', x: -48, z: -78, move: 'roam', foes: ['kinoko', 'kinoko'] },
  { id: 'k4', kind: 'kinoko', x: 30, z: 31, move: 'roam', foes: ['kinoko'] },
  { id: 'k5', kind: 'kinoko', x: -26, z: -140, move: 'roam', foes: ['kinoko', 'togemari'] },
  { id: 'k6', kind: 'kinoko', x: 82, z: -104, move: 'roam', foes: ['kinoko', 'kinoko'] },
  { id: 't4', kind: 'togemari', x: -40, z: -30, move: 'chase', foes: ['togemari'] },
  { id: 't5', kind: 'togemari', x: 46, z: -72, move: 'chase', foes: ['togemari', 'fuwagumo'] },
  { id: 't6', kind: 'togemari', x: 40, z: -118, move: 'chase', foes: ['togemari', 'togemari'] },
  { id: 't7', kind: 'togemari', x: -76, z: -44, move: 'chase', foes: ['togemari', 'kinoko'] },
  { id: 'f3', kind: 'fuwagumo', x: 62, z: -46, move: 'flee', foes: ['fuwagumo', 'fuwagumo'] },
  { id: 'f4', kind: 'fuwagumo', x: 38, z: 14, move: 'flee', foes: ['fuwagumo'] },
  { id: 'f5', kind: 'fuwagumo', x: -58, z: 22, move: 'flee', foes: ['fuwagumo'] },
  { id: 'f6', kind: 'fuwagumo', x: 12, z: -138, move: 'flee', foes: ['fuwagumo', 'kinoko'] },
  { id: 'z1', kind: 'kazane', x: 58, z: -56, move: 'flee', foes: ['kazane'] },
  { id: 'z2', kind: 'kazane', x: -52, z: 2, move: 'flee', foes: ['kazane'] },
  { id: 'r1', kind: 'rinne', x: 41, z: 4, move: 'roam', foes: ['rinne'] },
  { id: 'r2', kind: 'rinne', x: -54, z: -52, move: 'roam', foes: ['rinne'] },
  { id: 'nushi', kind: 'kazenushi', x: NUSHI.x, z: NUSHI.z, move: 'stay', foes: ['kazenushi'], boss: true },
];
