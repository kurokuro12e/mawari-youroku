// 物語・人・品物のデータ。文章はすべてオリジナル
export const ITEMS = {
  kizu: { name: 'きずぐすり', kind: 'use', price: 12, heal: 20, text: 'HPを20かいふくする。' },
  dango: { name: 'よもぎだんご', kind: 'use', price: 6, heal: 8, text: 'HPを8かいふくする。ミオの大好物。' },
  kinoken: { name: 'かしの木刀', kind: 'weapon', price: 45, atk: 4, text: 'こうげき+4。手になじむ重さ。' },
  tabifuku: { name: 'あつでの旅衣', kind: 'armor', price: 38, def: 3, text: 'しゅび+3。夜風にもつよい。' },
  udewa: { name: 'めぐりの腕輪', kind: 'charm', price: 0, atk: 1, def: 2, text: 'こうげき+1 しゅび+2。六つ輪の光がやどる。' },
};
export const SHOP = ['kizu', 'dango', 'kinoken', 'tabifuku'];
export const SLOTS = { weapon: 'ぶき', armor: 'ふく', charm: 'かざり' };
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
      if (q.step === 0) return {
        lines: ['おお、目をさましたか、めぐり手よ。', '広場の「六つ輪」を見たかの。ゆうべの大風で、赤い玉が三つ、野に飛ばされてしもうた。', '輪が欠けると、里の灯りも人の縁もまわらなくなる。どうか、ひろい集めてくれんか。'],
        ask: { text: '玉さがしを引き受けますか？', yes: 'accept', yesLabel: '引き受ける', noLabel: 'あとで', no: ['むりにとは言わん。気が向いたら、また声をかけておくれ。'] },
      };
      if (q.step === 1) return n < 3
        ? { lines: [`赤い玉は、あと${3 - n}つじゃ。`, `のこりは「${left[0]}」のあたりに落ちたはずじゃ。`] }
        : { lines: ['おお……三つともそろっておる！', 'さっそく六つ輪へもどすとしよう。'], done: 'claim' };
      return { lines: ['見なさい、六つ輪がまわりはじめた。', '塔のほうから、よくない気配がする。つぎの旅のしたくをしておくのじゃぞ。'] };
    case 'mio':
      if (q.step === 0) return { lines: ['ねえねえ、その羽、ほんもの？ さわってもいい？', '長老さまが、あなたをさがしてたよ。むらさきの屋根のおうち！'] };
      if (q.step === 1) return { lines: [q.got.includes('hana') ? 'お花の丘の玉、見つけたんだね！ すごーい！' : 'あのね、赤いのがひゅーんって、東のお花の丘に落ちるの見たよ！'] };
      return { lines: ['六つ輪、きらきらしてる！ ありがとう！'] };
    case 'guard':
      if (q.step === 1) return { lines: ['玉さがしか、ごくろうさん。', q.got.includes('tou') ? '塔まで行って帰ってきたのか。たいした足だ。' : '道なりに橋をわたって、ずっと北へ行くと塔がある。ふもとで何か光っていたぞ。'] };
      return { lines: ['ここから先は「そよぎ野」だ。', '道にそって行けば、まよわない。つかれたら宿で休めよ。'] };
    case 'farmer':
      if (q.step === 1 && !q.got.includes('mori')) return { lines: ['風車の羽根に、赤い玉がこつんと当たってねえ。', '川向こうの、西の森のほうへころがっていったよ。'] };
      return { lines: ['いい風だねえ。今日は粉がよくひけるよ。'] };
    case 'inn': return { lines: ['いらっしゃい！ 旅の宿「みかづき屋」だよ。'], open: 'inn' };
    case 'shop': return { lines: ['らっしゃい！ 旅の道具なら、なんでもござれだ。'], open: 'shop' };
  }
  return { lines: ['……'] };
}
