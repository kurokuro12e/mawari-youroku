import { at } from './tower.js';
import { RUINS } from './ruins.js';
import { LANDS } from './isle.js';
import { WILDS } from './kuro.js';
import { WILDS as SEAS } from './sea.js';
import { WILDS as DUNWILDS, denOf, markOf } from './dun.js';
// 物語・人・品物のデータ。文章はすべてオリジナル
export const ITEMS = {
  kizu: { name: 'きずぐすり', kind: 'use', price: 12, heal: 20, text: '仲間ひとりのHPを20かいふく。' },
  // 上の薬。効き目が大きいほど、戦いでは つぎの道具まで長く待つ（wait 秒。なければ6）
  joukizu: { name: '上きずぐすり', kind: 'use', price: 36, heal: 60, text: 'HPを60かいふく。よもぎを 煮つめた薬。' },
  tokukizu: { name: '特上きずぐすり', kind: 'use', price: 90, heal: 150, wait: 8, text: 'HPを150かいふく。わき水で ねりあげた薬。' },
  mantan: { name: 'まんてん丸', kind: 'use', price: 220, heal: 9999, wait: 12, text: 'HPを ぜんぶ かいふく。星の光を とじこめた丸薬。' },
  dango: { name: 'よもぎだんご', kind: 'use', price: 6, heal: 8, text: '仲間ひとりのHPを8かいふく。戦いであげると、ドングリンとハニウサがよろこぶ。' },
  imo: { name: 'ほくほく焼きいも', kind: 'food', price: 10, text: '戦いであげる。カレバクとチョウチコの大好物。' },
  niboshi: { name: 'にぼしせんべい', kind: 'food', price: 10, text: '戦いであげる。デンチウナギ、コゼニガニ、カサクラの大好物。' },
  ringo: { name: 'りんごあめ', kind: 'food', price: 14, text: '戦いであげる。カゼコウモリ、カキグマ、カギッチョの大好物。' },
  kinoken: { name: 'いさみの鈴', kind: 'weapon', price: 45, atk: 4, text: '輪につけると、隊みんなのこうげき+4。' },
  tabifuku: { name: 'まもりの組ひも', kind: 'armor', price: 38, def: 3, text: '輪につけると、隊みんなのしゅび+3。' },
  hotaru: { name: 'ほたる根付', text: 'ほたるの光が入った根付。輪につけると、みんなが少し強くなる', kind: 'charm', atk: 3, def: 2 },
  udewa: { name: 'めぐりの腕輪', kind: 'charm', price: 0, atk: 1, def: 2, text: '隊みんなのこうげき+1 しゅび+2。六つ輪の光がやどる。' },
  soyokaze: { name: 'そよかぜの羽根', kind: 'charm', price: 0, atk: 5, def: 3, text: '隊みんなのこうげき+5 しゅび+3。ヌシが残した、やさしい風。' },
  iwajo: { name: 'ヌシのかけら', kind: 'charm', price: 0, atk: 7, def: 6, text: '隊みんなのこうげき+7 しゅび+6。ヤマクジラの よろいから はがれた、青い かけら。ほんのり あたたかい。' },
  // 季節の主と心をかわすための品。戦いの間だけ、季節のいちばん深い姿に目ざめさせる。使っても、なくならない
  furin: { name: '夏越しの風鈴', kind: 'awake', for: 'enten', text: '冬の主が、夏の主へおくった風鈴。戦いで鳴らすと、エンテンカブトが「大暑の姿」になる。' },
  dorei: { name: '四季の土鈴', kind: 'awake', for: 'kouten', text: '四つの季節の土をまぜて焼いた、素焼きの鈴。戦いで鳴らすと、コウテンジシが「大地の姿」になる。' },
  // 宵あかり島の景品。宵ふだとだけ、こうかんできる
  menkake: { name: '宵ぎつねの面のかけら', kind: 'piece', text: '白い面の、われたかけら。5つ集めて 宵あかり島でつなぐと、面のあるじが あらわれる。' },
  bakasuzu: { name: '化かし鈴', kind: 'weapon', price: 0, atk: 9, text: '輪につけると、隊みんなのこうげき+9。鳴らすと、音が うしろから聞こえる。' },
  yoibaori: { name: '宵の組ひも', kind: 'armor', price: 0, def: 8, text: '輪につけると、隊みんなのしゅび+8。夕やけの色を そめこんだ ひも。' },
  kanzashi: { name: '月みかんざし', kind: 'charm', price: 0, atk: 7, def: 5, text: '隊みんなのこうげき+7 しゅび+5。満月の夜だけ、ほんのり光る。' },
  yoiaruji: { name: '宵あるじの小提灯', kind: 'charm', price: 0, atk: 10, def: 9, text: '隊みんなのこうげき+10 しゅび+9。五つの遊びの印を ぜんぶ集めた人だけの、小さな灯り。' },
  // 島ごとの店の品。みんなに効く薬は、戦いでは つぎの道具まで長い
  yakucha: { name: 'みんなの薬茶', kind: 'use', price: 130, heal: 40, all: true, wait: 9, text: '仲間みんなのHPを40かいふく。大きな急須で ふるまう、にがあまいお茶。' },
  hoshicha: { name: '星くずの薬茶', kind: 'use', price: 420, heal: 160, all: true, wait: 12, text: '仲間みんなのHPを160かいふく。ふりそそぐ星の粉を、ひとつまみ。' },
  bento: { name: '旅のごちそう弁当', kind: 'food', any: true, price: 90, text: '戦いであげる。どんな妖も「大好物！」とよろこぶ、ごうかな弁当。' },
  tetsusuzu: { name: 'くろがねの鈴', kind: 'weapon', price: 320, atk: 6, text: '輪につけると、隊みんなのこうげき+6。たたら場で打った、ひくく ひびく鈴。' },
  tetsuhimo: { name: 'くろがねの組ひも', kind: 'armor', price: 300, def: 5, text: '輪につけると、隊みんなのしゅび+5。鉄の糸を あみこんだ、じょうぶな ひも。' },
  kazesuzu: { name: '風切りの鈴', kind: 'weapon', price: 900, atk: 8, text: '輪につけると、隊みんなのこうげき+8。砂あらしの中でも、まっすぐ とどく音。' },
  mizusuzu: { name: 'せせらぎの鈴', kind: 'weapon', price: 560, atk: 7, text: '輪につけると、隊みんなのこうげき+7。ふると、水のながれる音がする。' },
  goshiki: { name: '五色の組ひも', kind: 'armor', price: 520, def: 6, text: '輪につけると、隊みんなのしゅび+6。そめいろ村の 五つの色で あんである。' },
  nawahimo: { name: '投げなわの組ひも', kind: 'armor', price: 850, def: 7, text: '輪につけると、隊みんなのしゅび+7。カウボーイたちの結び方で あんである。' },
  hisuzu: { name: '大窯の火鈴', kind: 'weapon', price: 1900, atk: 11, text: '輪につけると、隊みんなのこうげき+11。ふると、火の粉のような音が ちる。' },
  yukihimo: { name: '雪ばなの組ひも', kind: 'armor', price: 1800, def: 10, text: '輪につけると、隊みんなのしゅび+10。雪の結しょうが、とけずに のこっている。' },
  hoshisuzu: { name: '流れ星の鈴', kind: 'weapon', price: 3600, atk: 14, text: '輪につけると、隊みんなのこうげき+14。ひとふりごとに、星がひとつ ながれる。' },
  hoshihimo: { name: '天の川の組ひも', kind: 'armor', price: 3400, def: 13, text: '輪につけると、隊みんなのしゅび+13。夜空を ほそく ほそく よった ひも。' },
  manekko: { name: 'まねき狸の根付', kind: 'charm', price: 600, atk: 2, def: 2, perk: { k: 'gold', v: 0.2 }, text: '輪につけると、戦いでもらうゴールドが 2割ふえる。こうげき+2 しゅび+2。' },
  nakayoshi: { name: 'なかよしの匂い袋', kind: 'charm', price: 1000, atk: 3, def: 3, perk: { k: 'heart', v: 0.25 }, text: '輪につけると、妖と心が通いやすくなる。こうげき+3 しゅび+3。' },
  hikaridama: { name: 'ひかりの勾玉', kind: 'charm', price: 2200, atk: 5, def: 4, perk: { k: 'light', v: 15 }, text: '輪につけると、わざの光が たまった状態で戦いがはじまる。こうげき+5 しゅび+4。' },
  manabi: { name: '学びの巻物かざり', kind: 'charm', price: 1600, atk: 3, def: 3, perk: { k: 'exp', v: 0.15 }, text: '輪につけると、戦いでもらう経験値が 1割5分ふえる。こうげき+3 しゅび+3。' },
  andon: { name: '冬越しの行灯', kind: 'awake', for: 'touten', text: '夏の主が、冬の主へおくった行灯。戦いでともすと、トウテンギュウが「大寒の姿」になる。' },
};
// 妖の大好物。あげると、勝ったあとに心が通いやすい
export const LIKES = { dongurin: 'dango', haniusa: 'dango', karebaku: 'imo', chochiko: 'imo', denchi: 'niboshi', kozenigani: 'niboshi', kasakura: 'niboshi', kazekomori: 'ringo', kakiguma: 'ringo', kagitcho: 'ringo', kakashimaru: 'imo', momoguruma: 'ringo', yuokegame: 'dango', kamaimori: 'imo', kamakurashi: 'niboshi', andokojo: 'niboshi', yozorayagi: 'ringo', hoshimoguri: 'imo' };
export const isFood = (id) => id === 'dango' || ITEMS[id]?.kind === 'food';
// 薬の効き目の言葉
export const healText = (id) => (ITEMS[id].heal >= 9999 ? 'ぜんぶ' : String(ITEMS[id].heal));
export const SHOP = ['kizu', 'joukizu', 'tokukizu', 'mantan', 'dango', 'imo', 'niboshi', 'ringo', 'kinoken', 'tabifuku'];
export const SLOTS = { weapon: '鈴', armor: 'ひも', charm: 'かざり' };
export const INN_PRICE = 8;

export const QUEST = {
  id: 'orbs',
  name: '六つ輪の玉さがし',
  reward: { gold: 120, item: 'udewa' },
  orbs: [
    { id: 'hana', x: 23, z: -40, where: '東の花の丘' },
    { id: 'mori', x: -24, z: -63, where: '西の森のあき地' },
    { id: 'tou', x: 8.5, z: -84, where: '塔のふもと' },
  ],
};

// 第一章のしめくくり。報酬は一度きり
// 巨大ヌシ: 山のような大きさの敵。大地そのものを なわばりにする者で、約束の鍵を持たないので、仲間にはならない
export const TITANS = {
  iwato: { name: 'ヤマクジラ', item: 'iwajo', gold: 800,
    sleep: ['青く光る、つるりとした山だ。……手をあてると、ほんのり あたたかい。', 'ずっと おくのほうで、ドクン、と音がした気がする。'],
    wake: ['山が、ゆっくりと 息をしている……！', '……ちがう。山じゃない。クジラだ！', 'ゴゴゴゴ……。「……チイサイ、ノニ、オオキナ、ニオイ。」'], ask: '巨大ヌシに いどみますか？', again: ['ゴゴ……。「……マタ、キタカ。ドント、ブツカッテ、コイ。」'],
    done: ['ゴゴゴ……。「……ハハ。ヒサシブリニ、ヨク、ユレタ。」', '「ワレノ、ナワバリハ、大地ゼンブ。ヤクソクノ、カギハ、モタヌ。トモニハ、ユケヌ。……ダガ、ココニ、イル。」'], bye: ['ゴゴゴ……。「……ヨイ、風ダッタ。」'] },
};
export const NUSHI = { id: 'nushi', name: '大風のヌシ', reward: { gold: 300, item: 'soyokaze' }, ...at(4, 0, -3.4) };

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
        lines: ['見なさい、六つ輪がまわりはじめた。……じゃが、風がまだおさまらん。', '大風のもとは、北の「六灯の塔」のてっぺんにおる「大風のヌシ」。胸の大ぶくろに風をためこむ、嵐の怪鳥じゃ。', '塔の六つの灯りは、風に消されてしもうた。灯りをともしながら、上へのぼるのじゃ。', 'ヌシが風を吸いこみはじめたら、わざをぶつけて、ふくろをしぼませるのじゃ。'],
        ask: { text: '大風のヌシをしずめに行きますか？', yes: 'nushi', yesLabel: '引き受ける', noLabel: 'したくする', no: ['うむ。鍵の順をととのえ、宿で休んでからでもよい。'] },
      };
      if (s.quest.nushi.step === 1) return { lines: ['ヌシは塔のてっぺんじゃ。中へ入り、消えた灯りをともして、階段をのぼるのじゃぞ。', '風を吸いこんだら、わざじゃ。わすれるでないぞ。'] };
      return { lines: ['風が、やさしくなったのう。おぬしと、仲間たちのおかげじゃ。', '塔の上の灯りが、ひとつともっておった。……つぎの道が、ひらくのかもしれん。', 'そうじゃ、古い言いつたえがある。立ち岩、かがみ湖の小島、北西の蓮の池。三つの名所の主と約束をかわした者のもとへ、天の大将がおりてくる、とな。'] };
    case 'mio':
      if (q.step === 0) return { lines: ['ねえねえ、腰の大きな輪っか、なあに？ かっこいい！', '長老さまが、あなたをさがしてたよ。むらさきの屋根のおうち！'] };
      if (q.step === 1) return { lines: [q.got.includes('hana') ? 'お花の丘の玉、見つけたんだね！ すごーい！' : 'あのね、赤いのがひゅーんって、東のお花の丘に落ちるの見たよ！'] };
      return { lines: [s.quest.nushi.step === 2 ? 'そよ風、きもちいいね！ あなたの妖さんも、にこにこしてる！' : '六つ輪、きらきらしてる！ ありがとう！'] };
    case 'guard':
      if (!s.partner) return { lines: ['この先の「そよぎ野」には、気の荒い妖もいる。', '先に長老トウジに会うといい。紫の丸屋根の家の前だ。'] };
      if (q.step === 1) return { lines: ['玉さがしか、ごくろうさん。', q.got.includes('tou') ? '塔まで行って帰ってきたのか。たいした足だ。' : '道なりに橋をわたって、ずっと北へ行くと塔がある。ふもとで何か光っていたぞ。'] };
      return { lines: ['ここから先は「そよぎ野」だ。', '道からはずれて、草原も森も川の中も、好きに歩いていい。高い塔や千年樹が目じるしだ。つかれたら宿で休めよ。', 'ただし、立ち岩とかがみ湖の小島、北西の蓮の池には、とびきり強い主がいる。いどむなら、仲間をきたえてからだ。'] };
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
  haniusa: { elem: 'つち', color: '#b9793c', line: 'はにわのつぼに入った、のんびりうさぎ。頭のふた葉は、うれしいとのびる。', dots: [2, 5, 2] },
  kasakura: { elem: 'みず', color: '#35b8ee', line: '雨の日に生まれた、番傘のくらげ。ぬれた手でなでて、いたいのを治す。', dots: [2, 3, 5] },
};
// rank: E→D→C→B→A→S→SS（SSはレジェンドだけ）。相棒3体は進化で D→B→S。mag=ようりょく（わざと、いやしの強さ）
export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S', 'SS'];
export const EVO = [15, 30];                                    // 相棒と、はじめの野の妖が進化するレベル。土地の妖は、それぞれの evo に
// 同じ妖を何体も仲間にできる。1体目は「dongurin」、2体目からは「dongurin~2」と、うしろに番号がつく。
// 姿・鍵・顔の表は、番号のついた名前でも、もとの妖の行が引ける
export const kind = (id) => (typeof id === 'string' ? id.split('~')[0] : id);
export const nth = (id) => +(id.split('~')[1] || 1);
export const byKind = (t) => new Proxy(t, { get: (o, k) => o[kind(k)], has: (o, k) => kind(k) in o });
export const UNITS = byKind({
  chochiko: { name: 'チョウチコ', wisp: [0x4fa8f0, 0xffb53e, 0xfff0c0], grow: 'の灯りが、どんどん大きくなっていく……！', rank: 'D', role: 'attack', roleName: 'こうげき', hp: 24, hpUp: 4.5, atk: 8, atkUp: 2, mag: 8, magUp: 2, def: 2, defUp: 0.5, spd: 0.95, waza: { name: 'ちょうちん火', kind: 'one', power: 4.6, game: 'mash' }, friend: 'みつけた！ ぼくも、いっしょに行きたいな！',
    // 進化: lv になると、その姿へ。k は能力の倍率。書いていないものは前のまま
    evo: [{ lv: EVO[0], name: 'バケチョウ', rank: 'B', k: 1.3, waza: { name: 'おおほむら', kind: 'one', power: 5, game: 'mash' } },
      { lv: EVO[1], name: 'ダイカエン', rank: 'S', k: 1.75, waza: { name: '大火炎ぐるま', kind: 'all', power: 3.4, game: 'mash' } }] },
  haniusa: { name: 'ハニウサ', wisp: [0xd98a45, 0xffd27a, 0x8fd46a], grow: 'の足もとで、大地がうなりをあげている……！', rank: 'D', role: 'guard', roleName: 'たて', hp: 44, hpUp: 8, atk: 5, atkUp: 1, mag: 4, magUp: 1, def: 6, defUp: 1.3, spd: 0.7, waza: { name: 'つぼごもり', kind: 'shield', power: 1, game: 'mash' }, friend: '……まってた。となりを、あるいてもいい？',
    evo: [{ lv: EVO[0], name: 'ドグウサ', rank: 'B', k: 1.3, waza: { name: '土ぐるみ', kind: 'shield', power: 1.2, game: 'mash' } },
      { lv: EVO[1], name: 'シンツチオウ', rank: 'S', k: 1.75, waza: { name: '大地の大よろい', kind: 'shield', power: 1.45, game: 'mash' } }] },
  kasakura: { name: 'カサクラ', wisp: [0x4fa8f0, 0x9be4ff, 0xffffff], grow: 'のまわりに、水がうずをまいて集まってくる……！', rank: 'D', role: 'heal', roleName: 'いやし', hp: 26, hpUp: 5, atk: 4, atkUp: 1, mag: 9, magUp: 2, def: 3, defUp: 0.6, spd: 0.85, waza: { name: 'しずくなで', kind: 'heal', power: 0.55, game: 'time' }, friend: '鍵の音、きこえたの！ わたしも、つれていって？',
    evo: [{ lv: EVO[0], name: 'バケカサ', rank: 'B', k: 1.3, waza: { name: '水ふでの雨', kind: 'heal', power: 0.65, game: 'time' } },
      { lv: EVO[1], name: 'アマノカイオウ', rank: 'S', k: 1.75, waza: { name: '天の大うず', kind: 'heal', power: 0.8, game: 'time' } }] },
  // 野で出会う系統。どの子も、決まったレベルで進化する（名所で待つAとレジェンドだけは「タネ」）
  kazekomori: { name: 'カゼコウモリ', wisp: [0xb48af0, 0xe8483a, 0xffffff], grow: 'のまわりを、つむじ風がまきあがる……！', rank: 'D', role: 'attack', roleName: 'はやわざ', hp: 22, hpUp: 4, atk: 5, atkUp: 1.4, mag: 5, magUp: 1.4, def: 2, defUp: 0.5, spd: 1.45, waza: { name: 'たこあげ風', kind: 'all', power: 1.9, game: 'mash' }, friend: 'ぱたぱた！ 糸のさき、きみがもっててくれる？',
    evo: [{ lv: EVO[0], name: 'オオダコバット', rank: 'A', k: 1.5, waza: { name: '大だこ嵐', kind: 'all', power: 2.6, game: 'mash' } }] },
  denchi: { name: 'デンチウナギ', wisp: [0xffe14a, 0x5b9cf0, 0xffffff], grow: 'の体に、ばちばちと力がたまっていく……！', rank: 'C', role: 'attack', roleName: 'こうげき', hp: 28, hpUp: 5, atk: 6, atkUp: 1.7, mag: 7, magUp: 1.8, def: 3, defUp: 0.7, spd: 0.95, waza: { name: 'びりびりプラグ', kind: 'one', power: 4.6, game: 'time' }, friend: 'じゅうでん、まんたん！ どこまでも、いっしょだよ。',
    evo: [{ lv: EVO[1], name: 'ボルトデンデン', rank: 'S', k: 1.7, waza: { name: '万雷うねり', kind: 'all', power: 3.4, game: 'time' } }] },
  karebaku: { name: 'カレバク', wisp: [0xffb347, 0xe0502e, 0xffe9a0], grow: 'のなべが、ぐつぐつと煮えたってきた……！', rank: 'D', role: 'heal', roleName: 'いやし', hp: 33, hpUp: 6, atk: 4, atkUp: 1.1, mag: 8, magUp: 1.8, def: 3, defUp: 0.8, spd: 0.7, waza: { name: 'ほかほか一皿', kind: 'heal', power: 0.55, game: 'mash' }, friend: 'むにゃ……いいにおい、するでしょ。たべていく？',
    evo: [{ lv: EVO[0], name: 'マハラバク', rank: 'A', k: 1.5, waza: { name: '王さまの大なべ', kind: 'heal', power: 0.72, game: 'mash' } }] },
  kakiguma: { name: 'カキグマ', wisp: [0xbfe8fa, 0xff6f92, 0xffffff], grow: 'の足もとから、まっ白にこおっていく……！', rank: 'D', role: 'guard', roleName: 'たて', hp: 40, hpUp: 7.5, atk: 6, atkUp: 1.3, mag: 5, magUp: 1.1, def: 5, defUp: 1.2, spd: 0.7, waza: { name: 'しゃりしゃり壁', kind: 'shield', power: 1, game: 'time' }, friend: 'ひんやり、すき？ とけないうちに、いっしょにいこ。',
    evo: [{ lv: EVO[1], name: 'コオリヤマ', rank: 'S', k: 1.75, waza: { name: '氷山くずし', kind: 'all', power: 3.2, game: 'mash' } }] },
  dongurin: { name: 'ドングリン', wisp: [0xf0913a, 0x7cb848, 0xffe070], grow: 'のまわりで、落ち葉が つぎつぎに 舞いあがる……！', rank: 'C', role: 'cheer', roleName: 'はげまし', hp: 30, hpUp: 5.5, atk: 5, atkUp: 1.3, mag: 8, magUp: 1.9, def: 4, defUp: 0.9, spd: 0.9, waza: { name: '木の葉おんど', kind: 'cheer', power: 1, game: 'mash' }, friend: 'ころころ、ぽん！ きみのポケット、あったかそう！',
    evo: [{ lv: 25, name: 'クヌギダヌキ', rank: 'A', k: 1.5, waza: { name: '森の大おんど', kind: 'cheer', power: 1.25, game: 'mash' } }] },
  kozenigani: { name: 'コゼニガニ', wisp: [0xffc62e, 0xee5240, 0xfff3b0], grow: 'の体から、金の光が じゃらじゃらと あふれだす……！', rank: 'C', role: 'guard', roleName: 'たて', hp: 38, hpUp: 7, atk: 7, atkUp: 1.5, mag: 6, magUp: 1.3, def: 6, defUp: 1.3, spd: 0.75, waza: { name: 'ちゃりん返し', kind: 'one', power: 4.2, game: 'time' }, friend: 'ちゃりん！ きみには、一枚まけといてやるカニ。',
    evo: [{ lv: 25, name: 'オオバンガニ', rank: 'A', k: 1.5, waza: { name: '大判がえし', kind: 'one', power: 5, game: 'time' } }] },
  // 名所で待つ妖（A）を組ごとに仲間にすると、レジェンド（SS）があらわれる。レジェンドは、よび出される3体だけ。どちらも進化はしない
  gouga: { name: '剛牙', rank: 'A', role: 'guard', roleName: 'たて', hp: 64, hpUp: 11.5, atk: 9.5, atkUp: 2, mag: 8, magUp: 1.8, def: 8.5, defUp: 1.8, spd: 0.75, waza: { name: '九つ歯の大突進', kind: 'one', power: 5, game: 'mash' }, friend: 'ブオオッ！ いい腕だ。この牙、おまえにあずけよう。' },
  suiryu: { name: 'スイリュウ', rank: 'A', role: 'heal', roleName: 'いやし', hp: 48, hpUp: 9, atk: 7, atkUp: 1.6, mag: 13, magUp: 2.9, def: 5, defUp: 1.1, spd: 0.9, waza: { name: 'みなもの大皿', kind: 'heal', power: 0.72, game: 'time' }, friend: '……しずかな、いい目だ。わが水は、おまえと流れよう。' },
  rengesou: { name: 'レンゲソウ', rank: 'A', role: 'cheer', roleName: 'はげまし', hp: 45, hpUp: 8.5, atk: 8, atkUp: 2, mag: 13.5, magUp: 3, def: 5, defUp: 1.1, spd: 1.1, waza: { name: '千輪の蓮あかり', kind: 'cheer', power: 1, game: 'time' }, friend: 'しゃらん……。花が、あなたの方をむきました。ともにまいりましょう。' },
  tenshou: { name: 'ゴクウテンセイ', legend: true, wisp: [0xff6a3a, 0xffc93a, 0xfff6c0], rank: 'SS', role: 'attack', roleName: 'こうげき', hp: 50, hpUp: 9.3, atk: 16, atkUp: 4, mag: 16, magUp: 4, def: 5.5, defUp: 1.3, spd: 1.25, waza: { name: '如意棒大旋風', kind: 'all', power: 3.4, game: 'mash' }, friend: 'よう、めぐり手！ 三つの鍵の音、雲の上まで聞こえたぜ。' },
  // 五色の鳥（A）と、五体そろうと舞いおりる鳳凰（SS）
  shamo: { name: 'ホムラシャモ', rank: 'A', role: 'attack', roleName: 'こうげき', hp: 50, hpUp: 9, atk: 12, atkUp: 2.8, mag: 11, magUp: 2.6, def: 5, defUp: 1.1, spd: 1.05, waza: { name: '紅蓮けづめ', kind: 'one', power: 5.6, game: 'mash' }, friend: 'コケーッ！ いい気合いだ！ つぎの勝負も、となりで見せてもらうぞ！' },
  sagi: { name: 'シズクサギ', rank: 'A', role: 'heal', roleName: 'いやし', hp: 46, hpUp: 8.8, atk: 7, atkUp: 1.7, mag: 13.5, magUp: 3, def: 4.5, defUp: 1, spd: 0.95, waza: { name: '千のしずく', kind: 'heal', power: 0.74, game: 'time' }, friend: 'ぽつん……。あなたの足音は、雨のように やさしいのね。' },
  raizuku: { name: 'ライズク', rank: 'A', role: 'guard', roleName: 'たて', hp: 62, hpUp: 11.2, atk: 9, atkUp: 2, mag: 9.5, magUp: 2.1, def: 8, defUp: 1.7, spd: 0.8, waza: { name: '雷雲がくれ', kind: 'shield', power: 1.4, game: 'time' }, friend: 'ホホウ。ねむい夜は、わしの雲で ひるねでもするか。' },
  fubuki: { name: 'フブキダカ', rank: 'A', role: 'attack', roleName: 'はやわざ', hp: 43, hpUp: 8, atk: 10.5, atkUp: 2.5, mag: 11, magUp: 2.6, def: 4.5, defUp: 1, spd: 1.4, waza: { name: '白銀いっせん', kind: 'all', power: 2.7, game: 'time' }, friend: 'ピィーッ！ 風より速い目を、おまえに かそう。' },
  yata: { name: 'ヨイノヤタ', rank: 'A', role: 'cheer', roleName: 'はげまし', hp: 46, hpUp: 8.6, atk: 8.5, atkUp: 2, mag: 13, magUp: 2.9, def: 5, defUp: 1.1, spd: 1.1, waza: { name: '宵の道しるべ', kind: 'cheer', power: 1, game: 'mash' }, friend: 'カァ。三本めの足は、道にまよった子のためにある。……ついてこい。' },
  houou: { name: 'カグラホウオウ', legend: true, wisp: [0x3aa0ff, 0xffc93a, 0xffffff], rank: 'SS', role: 'heal', roleName: 'いやし', hp: 58, hpUp: 10.5, atk: 13, atkUp: 3.2, mag: 18, magUp: 4.4, def: 6.5, defUp: 1.5, spd: 1.15, waza: { name: '五彩の舞', kind: 'heal', power: 1, raise: 0.5, game: 'time' }, friend: '五つの色が、あなたのもとで ひとつになりました。この翼も、ともに。' },
  hizan: { name: '飛斬', rank: 'A', role: 'attack', roleName: 'はやわざ', hp: 47, hpUp: 8.6, atk: 13, atkUp: 3, mag: 12, magUp: 2.7, def: 4.5, defUp: 1.1, spd: 1.45, waza: { name: '羽刃乱舞', kind: 'all', power: 1.4, game: 'timing' }, friend: 'キィン……。おまえの風なら、この刃をあずけてもいい。' },
  koga: { name: '鋼牙', rank: 'A', role: 'attack', roleName: 'こうげき', hp: 56, hpUp: 10, atk: 15, atkUp: 3.4, mag: 10, magUp: 2.2, def: 6, defUp: 1.4, spd: 1.05, waza: { name: '鉄くだき', kind: 'one', power: 5.4, game: 'mash' }, friend: 'グルル……ワオーン！ 今日から、おまえの番犬だ。' },
  itoguri: { name: '糸繰', rank: 'A', role: 'cheer', roleName: 'はげまし', hp: 50, hpUp: 9, atk: 9.5, atkUp: 2.1, mag: 13.5, magUp: 3, def: 5.5, defUp: 1.2, spd: 1.1, waza: { name: 'からくり糸', kind: 'cheer', power: 1.45, game: 'time' }, friend: 'カタカタ……。みんなの力を、糸でつないであげる。' },
  hizuchi: { name: '火槌', rank: 'A', role: 'guard', roleName: 'たて', hp: 64, hpUp: 11.6, atk: 11, atkUp: 2.4, mag: 9, magUp: 2, def: 8, defUp: 1.7, spd: 0.75, waza: { name: '火花のとりで', kind: 'shield', power: 1.4, game: 'time' }, friend: 'ドカンとは、いかねえぞ！ おまえを守るために、この火をつかう！' },
  quadra: { name: '機神斬鬼クアドラ', legend: true, wisp: [0xb00a1c, 0x2548b8, 0xff5a5a], rank: 'SS', role: 'attack', roleName: 'こうげき', hp: 60, hpUp: 10.8, atk: 18.5, atkUp: 4.2, mag: 13, magUp: 3, def: 7.5, defUp: 1.7, spd: 1.1, waza: { name: '四連・血桜斬', kind: 'one', power: 7, game: 'mash' }, friend: '……起動。四つの魂、ひとつの刃。主よ、命じてくれ。' },
  // 季節の主。夏と冬の、対になる2体。peak=戦いの間だけの、特別な姿（furin・andon で目ざめる）
  enten: { name: 'エンテンカブト', season: '夏の主', wisp: [0xff4a1a, 0xffb02a, 0xfff2b0], rank: 'SS', role: 'attack', roleName: 'こうげき', hp: 58, hpUp: 10.4, atk: 17, atkUp: 4.1, mag: 16, magUp: 3.9, def: 7, defUp: 1.6, spd: 1.0, waza: { name: '入道雲くずし', kind: 'one', power: 5.6, game: 'mash' }, friend: 'ゴウ……！ この角にのこる風鈴の音を、おまえは聞きわけた。夏の盛りは、おまえのものだ。',
    peak: { by: 'furin', word: '大暑', name: 'エンテンカブト・大暑', hp: 1.3, k: 1.42, waza: { name: '大暑・日輪大落とし', kind: 'all', power: 3.3, game: 'mash' }, say: '日ざしが 仲間をふるいたたせる！' } },
  kouten: { name: 'コウテンジシ', season: '大地の主', wisp: [0x8a5a1e, 0xffc83a, 0xbff06a], rank: 'SS', role: 'heal', roleName: 'いやし', hp: 74, hpUp: 12.8, atk: 13, atkUp: 3, mag: 17, magUp: 4.1, def: 9, defUp: 2.0, spd: 0.82, waza: { name: '地ならしの金継ぎ', kind: 'heal', power: 0.85, game: 'time' }, friend: '……よく来た、めぐり手。割れたものは、継げばよい。その継ぎ目こそ、いちばん強い。……ともに、歩もう。',
    peak: { by: 'dorei', word: '大地', name: 'コウテンジシ・大地', hp: 1.42, k: 1.40, waza: { name: '大地・四季ひとめぐり', kind: 'all', power: 3.1, game: 'time' }, say: '大地の息吹が、仲間の傷をふさいでいく！' } },
  touten: { name: 'トウテンギュウ', season: '冬の主', wisp: [0x2a6ad8, 0x9fe4ff, 0xffffff], rank: 'SS', role: 'guard', roleName: 'たて', hp: 72, hpUp: 12.6, atk: 13.5, atkUp: 3.1, mag: 15, magUp: 3.6, def: 9, defUp: 2, spd: 0.8, waza: { name: 'しんしん雪ぶすま', kind: 'shield', power: 1.6, game: 'time' }, friend: '……しずかな手だ。この行灯の火が消えぬかぎり、おまえの寒い夜に、わたしが立とう。',
    peak: { by: 'andon', word: '大寒', name: 'トウテンギュウ・大寒', hp: 1.45, k: 1.36, waza: { name: '大寒・白夜の大とばり', kind: 'all', power: 3.0, game: 'time' }, say: 'こごえる風が 相手の足をとめる！' } },
  // 宵あかり島だけの妖。野にも出ない。面のかけらを5つ つなぐと会える
  kakegane: { name: 'カケガネ', isle: 'yoi', wisp: [0x6a3ad0, 0xffc83a, 0xff7a4a], rank: 'S', role: 'attack', roleName: 'はやわざ', hp: 44, hpUp: 8.4, atk: 13, atkUp: 3.1, mag: 14, magUp: 3.3, def: 4.8, defUp: 1.1, spd: 1.42, waza: { name: '化かし札・九尾の舞', kind: 'all', power: 1.55, game: 'timing' }, friend: 'コン。……いい目をしているね。この勝負、きみに かけてみよう。' },
  // 土地ごとの妖。その場所へ行くと出会える
  kakashimaru: { name: 'カカシマル', wisp: [0xffd24a, 0x3f6fb8, 0xfff0c0], grow: 'の足もとから、金の稲穂が のびていく……！', land: 'kaze', rank: 'C', role: 'guard', roleName: 'たて', hp: 39, hpUp: 7.3, atk: 6, atkUp: 1.4, mag: 6, magUp: 1.4, def: 6, defUp: 1.3, spd: 0.72, waza: { name: 'いなほの壁', kind: 'shield', power: 1.1, game: 'time' }, friend: 'ぴょん、ぴょん！ 一本足でも、どこまでも ついていくぞい。',
    evo: [{ lv: 28, name: 'ミノリムシャ', rank: 'A', k: 1.5, waza: { name: '万作いなほ陣', kind: 'shield', power: 1.35, game: 'time' } }] },
  momoguruma: { name: 'モモグルマ', wisp: [0x48c8b4, 0xffc83a, 0xffffff], grow: 'のかざぐるまが、うなりを あげて 回りだした……！', land: 'kaze', rank: 'B', role: 'attack', roleName: 'はやわざ', hp: 31, hpUp: 5.8, atk: 7.5, atkUp: 2, mag: 8, magUp: 2, def: 3, defUp: 0.8, spd: 1.28, waza: { name: 'つむじ風の舞', kind: 'all', power: 1.9, game: 'mash' }, friend: 'くるくる〜！ いい風だね。きみの肩、とまってもいい？',
    evo: [{ lv: 30, name: 'ハヤテグルマ', rank: 'S', k: 1.6, waza: { name: '大つむじ風車', kind: 'all', power: 3, game: 'mash' } }] },
  yuokegame: { name: 'ユオケガメ', wisp: [0x7fe0e4, 0xffd23a, 0xffffff], grow: 'の背中から、もうもうと湯けむりが立ちのぼる……！', land: 'hono', rank: 'C', role: 'heal', roleName: 'いやし', hp: 40, hpUp: 7.2, atk: 5, atkUp: 1.2, mag: 9, magUp: 2.1, def: 5, defUp: 1.2, spd: 0.66, waza: { name: 'ぽかぽかゆず湯', kind: 'heal', power: 0.55, game: 'time' }, friend: 'いい湯だな〜。つかれたら、ぼくの背中で ひとっぷろ、どうぞ。',
    evo: [{ lv: 34, name: 'ゴクラクガメ', rank: 'A', k: 1.5, waza: { name: '極楽ろてん湯', kind: 'heal', power: 0.72, game: 'time' } }] },
  kamaimori: { name: 'カマイモリ', wisp: [0xff7a1e, 0xffd84a, 0xff4a1e], grow: 'の窯が、まっ赤にもえあがっていく……！', land: 'hono', rank: 'B', role: 'attack', roleName: 'こうげき', hp: 38, hpUp: 7, atk: 8.5, atkUp: 2.1, mag: 9, magUp: 2.1, def: 5, defUp: 1.1, spd: 0.92, waza: { name: '大窯ばくえん', kind: 'all', power: 2.1, game: 'mash' }, friend: 'グルル……。おまえの火は、消えんな。よし、この窯で いっしょに 焼こうぜ。',
    evo: [{ lv: 36, name: 'カマドリュウ', rank: 'S', k: 1.65, waza: { name: '登り窯ばくえん', kind: 'all', power: 3.3, game: 'mash' } }] },
  kamakurashi: { name: 'カマクラシ', wisp: [0xdff4ff, 0x6fa0e8, 0xffd870], grow: 'のまわりに、雪が つぎつぎと つみあがる……！', land: 'yuki', rank: 'B', role: 'guard', roleName: 'たて', hp: 48, hpUp: 8.8, atk: 6.5, atkUp: 1.5, mag: 7, magUp: 1.6, def: 7.5, defUp: 1.6, spd: 0.62, waza: { name: 'ぬくぬく雪の家', kind: 'shield', power: 1.25, game: 'time' }, friend: 'きゅう。おうち、ふたり用なの。……きみが、ふたりめ！',
    evo: [{ lv: 37, name: 'ユキシロトド', rank: 'S', k: 1.65, waza: { name: '雪の城がため', kind: 'shield', power: 1.45, game: 'time' } }] },
  andokojo: { name: 'アンドコジョ', wisp: [0x3fd8b8, 0xa06cf0, 0xffdc86], grow: 'の灯りに、空から極光がおりてくる……！', land: 'yuki', rank: 'B', role: 'cheer', roleName: 'はげまし', hp: 33, hpUp: 6.2, atk: 7, atkUp: 1.7, mag: 10, magUp: 2.3, def: 3.8, defUp: 0.9, spd: 1.16, waza: { name: '雪夜の道しるべ', kind: 'cheer', power: 1.25, game: 'time' }, friend: 'カチ、カチ。火の用心！ きみの夜道、わたしが てらしてあげる。',
    evo: [{ lv: 38, name: 'トモシビテン', rank: 'S', k: 1.65, waza: { name: '極光の道しるべ', kind: 'cheer', power: 1.4, game: 'time' } }] },
  yozorayagi: { name: 'ヨゾラヤギ', wisp: [0x5a4cc0, 0xffd84a, 0xbfeaff], grow: 'の毛の星座が、ひとつ、またひとつ、光りだした……！', land: 'hoshi', rank: 'B', role: 'heal', roleName: 'いやし', hp: 36, hpUp: 6.8, atk: 6.5, atkUp: 1.6, mag: 10.5, magUp: 2.4, def: 4.6, defUp: 1.1, spd: 0.94, waza: { name: '星ふる子守歌', kind: 'heal', power: 0.66, game: 'time' }, friend: 'メェ〜。ねむれない夜は、いっしょに 星を かぞえてあげる。',
    evo: [{ lv: 40, name: 'テンモンヤギ', rank: 'S', k: 1.65, waza: { name: '十二星の暦', kind: 'heal', power: 0.86, game: 'time' } }] },
  hoshimoguri: { name: 'ホシモグリ', wisp: [0x6a5cc0, 0xff7fa8, 0xffd84a], grow: 'の頭の上に、大きな流れ星が おちてくる……！', land: 'hoshi', rank: 'B', role: 'attack', roleName: 'こうげき', hp: 39, hpUp: 7.2, atk: 9.5, atkUp: 2.4, mag: 7, magUp: 1.7, def: 5.2, defUp: 1.2, spd: 0.98, waza: { name: 'ほしくず ほりほり', kind: 'one', power: 4.6, game: 'mash' }, friend: 'ここ掘れ、キラキラ！ いちばん光るやつ、きみに あげる！',
    evo: [{ lv: 41, name: 'リュウセイモグ', rank: 'S', k: 1.65, waza: { name: '流星おおつめ落とし', kind: 'one', power: 6.4, game: 'mash' } }] },
  kagitcho: { name: 'カギッチョ', wisp: [0xffd23a, 0x4db848, 0xe8404e], grow: 'の大鍵が、カチリ、とひとりでに回った……！', rank: 'B', role: 'cheer', roleName: 'はげまし', hp: 29, hpUp: 5.5, atk: 6, atkUp: 1.5, mag: 9, magUp: 2.1, def: 3, defUp: 0.8, spd: 1.15, waza: { name: 'ひみつの錠前', kind: 'cheer', power: 1, game: 'time' }, friend: '……みつかっちゃった。ひみつの鍵、きみにあずけるよ。',
    evo: [{ lv: 30, name: 'カギシノビ', rank: 'S', k: 1.6, waza: { name: '千本かぎの術', kind: 'cheer', power: 1.4, game: 'time' } }] },
});
// 鍵。形と色が仲間ごとに違う。promise はかわした約束
export const KEYS = byKind({
  chochiko: { name: 'ともしびの鍵', color: '#f3a34a', promise: '「くらい道は、ぼくが先に歩くよ」' },
  haniusa: { name: 'ふたばの鍵', color: '#c8783c', promise: '「ぼくが前にいるから、だいじょうぶ」' },
  kasakura: { name: 'あまやどりの鍵', color: '#4fb0ea', promise: '「雨の日は、傘に入れてあげるね」' },
  kazekomori: { name: 'たこいとの鍵', color: '#a86be0', promise: '「糸は、はなさないでいてね」' },
  denchi: { name: 'いなずまの鍵', color: '#ffd52e', promise: '「つかれたら、じゅうでんしてあげる」' },
  karebaku: { name: 'おなべの鍵', color: '#d9782e', promise: '「はらがへったら、なべのふたをあけて」' },
  kakiguma: { name: 'ひとさじの鍵', color: '#f4507a', promise: '「あつい日は、ぼくにくっついていいよ」' },
  dongurin: { name: 'どんぐりの鍵', color: '#8a5630', promise: '「秋になったら、宝もののありかを教える」' },
  kozenigani: { name: 'ぜにがたの鍵', color: '#ee5240', promise: '「かりは、かならず返すカニ」' },
  kakegane: { name: '宵ぎつねの鍵', color: '#8a4ae0', promise: '「うそは つくけど、うらぎりは しないよ」' },
  kakashimaru: { name: 'いなほの鍵', color: '#4674c4', promise: '「田んぼも、おまえも、まとめて まもるぞい」' },
  momoguruma: { name: 'かざぐるまの鍵', color: '#2fb89a', promise: '「風がふいたら、いちばんに 知らせるね」' },
  yuokegame: { name: 'ゆずの湯の鍵', color: '#e6a24a', promise: '「いそがない日も、つくろうね」' },
  kamaimori: { name: '火のくちの鍵', color: '#c4562e', promise: '「さむい夜は、おれの窯のそばへ来い」' },
  kamakurashi: { name: 'ふたり部屋の鍵', color: '#9cc8f0', promise: '「ざぶとん、ひとつ あけておくね」' },
  andokojo: { name: 'ゆきあかりの鍵', color: '#a83a48', promise: '「まよったら、あかりを見て」' },
  yozorayagi: { name: '星かぞえの鍵', color: '#5a4cc0', promise: '「ねむれない夜は、星を はんぶんこ」' },
  hoshimoguri: { name: 'ほりだし星の鍵', color: '#ff9a3a', promise: '「いちばん光るのを、さいしょに 見せるね」' },
  kagitcho: { name: 'みどりの古鍵', color: '#4db848', promise: '「この鍵があう扉、いっしょにさがそう」' },
  gouga: { name: 'くろがねの鍵', color: '#7d5a48', promise: '「道がふさがれたら、おれが突きやぶる」' },
  suiryu: { name: 'みなもの鍵', color: '#2c9cb8', promise: '「かわいた日には、皿の水をわけよう」' },
  rengesou: { name: 'はすの鍵', color: '#f58ab4', promise: '「泥の中でも、花のさく道をてらします」' },
  tenshou: { name: 'きんとの鍵', color: '#ff8a24', promise: '「よべば、雲にのって一番にかけつける」' },
  shamo: { name: 'あかねの鍵', color: '#d0202a', promise: '「夜があける時は、かならず声をあげる」' },
  sagi: { name: 'あまつゆの鍵', color: '#2f7fe0', promise: '「なみだの日は、翼のかげで雨やどりを」' },
  raizuku: { name: 'とどろきの鍵', color: '#f2b428', promise: '「こわい夢は、わしが雷でおいはらう」' },
  fubuki: { name: 'はつゆきの鍵', color: '#a8d8fa', promise: '「空の上から、かならず見つける」' },
  yata: { name: 'よいやみの鍵', color: '#4a3a90', promise: '「どんな夜道でも、三歩さきを飛んでいく」' },
  houou: { name: 'ごさいの鍵', color: '#ff5a2a', promise: '「消えた灯りも、また灯しましょう」' },
  hizan: { name: 'はがねばの鍵', color: '#a8b8d8', promise: '「おまえの道を、先に切りひらく」' },
  koga: { name: 'てつきばの鍵', color: '#5a6c94', promise: '「夜の番は、おれにまかせろ」' },
  itoguri: { name: 'あやいとの鍵', color: '#9a90c8', promise: '「切れない糸で、つないでおくね」' },
  hizuchi: { name: 'ひばなの鍵', color: '#5f7aa8', promise: '「どんな爆風も、おれが止める」' },
  enten: { name: 'なつごしの鍵', color: '#ff6a1c', promise: '「さむい朝は、おれの背で あたたまれ」' },
  kouten: { name: 'あわいの鍵', color: '#c8962a', promise: '「割れたら、わたしが 継ごう」' },
  touten: { name: 'ふゆごしの鍵', color: '#5fb8f0', promise: '「つかれた夏は、わたしの雪で ねむれ」' },
  quadra: { name: 'きしんの鍵', color: '#2f4cb8', promise: '「この一刀、主のためだけに」' },
});
// レジェンドの組。need がそろうと id が解放される。where は一覧に出す、うわさの場所
export const LEGENDS = [{ group: '大地の三獣', yet: { gouga: 'グハハ、やるな！ だが、鍵はまだ やれん。また来い！', suiryu: '……みごとな流れ。けれど、心をひらくには まだ早い。', rengesou: 'うふふ、いい目。もういちど、花の前でお会いしましょう。', tenshou: 'おっと、いまのは ねぼけてただけだぜ。もう一回やろうや！' }, dare: 'へへっ、いい音の鍵だ。だがな、力を見せてもらうまでは つかねえぜ。オレと ひと勝負だ！', calm: '「はっはっは！ まいった、まいった！」　金色の雲が、おどるように ゆれた。', bells: '三本', sky: '空がひらいて、金色の雲がおりてくる！', id: 'tenshou', need: ['gouga', 'suiryu', 'rengesou'], where: { gouga: '立ち岩', suiryu: 'かがみ湖の小島', rengesou: '北西の蓮の池' },
  meet: { gouga: 'ブルルル……。おれの岩場に、ふみこむやつは だれだ！', suiryu: '……水がさわぐ。わたしの島に、何用だ。', rengesou: 'しゃらん……。あなたの心、この花にうつしてみせて。', tenshou: 'ふあぁ……。三本の鍵の音で、目がさめちまった。オレをよんだのは、おまえか？' } },
{ group: '五色の鳥', yet: { shamo: 'コケッ！ いい けりだ！ だが、おれは もっと強いぞ！', sagi: '……しずくが、ひとつ落ちた。まだ、しずまりません。', raizuku: 'ホウ、ホウ……。もうひとねむりしたら、また相手をしてやろう。', fubuki: 'ピィッ！ まだ飛べる！ つぎは、負けない！', yata: 'カァ……。おまえの闇、もうすこし見てみたい。', houou: 'よい灯りです。けれど、わたしの羽は まだ、おりたがりません。' }, dare: 'その心の灯りが ほんものか……わたしの炎で、たしかめましょう。', calm: '炎が、あたたかい光に かわっていく……。', bells: '五本', sky: '五色の羽がうずをまいて、空から神楽の鈴が聞こえる！', id: 'houou', need: ['shamo', 'sagi', 'raizuku', 'fubuki', 'yata'], where: { shamo: '五彩の島・ほのおの野', sagi: '五彩の島・しずくの池', raizuku: '五彩の島・いかずちの丘', fubuki: '五彩の島・ゆきの峰', yata: '五彩の島・よいやみの森' },
  meet: { shamo: 'コケーッ！ この丘の一番けづめに、いどむ気か！', sagi: '……しずかに。しずくの音が、きこえなくなるでしょう。', raizuku: 'ホウ……。わしのひるねを じゃまするのは、どこのどいつだ。', fubuki: 'ピィーッ！ この空は、わが つばさのもの！', yata: 'カァ……。よいやみの森へ、ひとりで来るとはな。', houou: '五色の鈴が、わたしをよんでいる……。鍵をならしたのは、あなたですね。' } },
{ group: 'からくり四機', yet: { hizan: 'キィン……。いい太刀すじだ。もうひと勝負、あずけておく。', koga: 'グルル……。強いな。だが、まだ しっぽはふらん。', itoguri: 'カタ……。糸が、一本だけ ほどけたわ。続きは、またね。', hizuchi: 'ジジッ……。火が、よわまっちまった。たきつけて、また来な！', quadra: 'ギ、ギギ……。損傷、確認。……マダ……止マラ、ナイ……！' }, calm: '赤い光が、すうっと しずまっていく……。', bells: '四本', sky: '歯車のまわる音がひびき、赤い一つ目が、やみの中で光る！', id: 'quadra', need: ['hizan', 'koga', 'itoguri', 'hizuchi'], rage: '歯車の遺跡', where: { hizan: '見晴らしの丘', koga: 'みさきの灯台', itoguri: '千年樹', hizuchi: '花の丘' },
  meet: { hizan: 'キィィン！ この丘の風は、おれの刃で切りきざむ！', koga: 'グルルル……。だれだ。ここから先は、とおさん！', itoguri: 'カタ、カタ……。わたしの糸に、かかったわね。', hizuchi: 'ジジジ……。おう、近よると、やけどするぜ！', quadra: 'ギ、ギギ……。敵影、確認。斬ル……斬ル……！' } }];
// 季節の主。レジェンドとは別の、対の2体。本編の「ふたつの空」のあと、それぞれの野で待っている
export const SEASON = { c: '#ffb06a', group: '季節の主', id: 'season', need: ['enten', 'touten', 'kouten'], where: { enten: '夏の主の間（ほむら谷・大窯の地下洞の おく）', touten: '氷の玉座（しろあかり峰・氷の湖の底）', kouten: 'あわいの大空洞（立ち岩の下）' },
  meet: { enten: 'ゴゴゴ……。おお、めぐり手か。角がうずいておった。ひと汗、かいていけ！', touten: '……足音で、わかった。よく来た。すこし、体を あたためてゆくか。', kouten: 'ズズズ……。……四つの灯りが、よく見える。さあ、その足で しっかり立て。おまえの重さを、大地に見せよ。' },
  yet: { enten: 'ガハハ！ いい汗だ！ だが、夏の盛りは まだこれからよ。また来い！', touten: '……見事だ。だが、雪は いそぐと とける。また、おいで。', kouten: '……よい 踏みごたえだ。大地は、にげぬ。いつでも、また おりてこい。' } };
export const LEGEND = LEGENDS[0], legendOf = (id) => [...LEGENDS, SEASON].find((l) => l.id === id || l.need.includes(id));
export const FOES = {
  shamo: { name: 'ホムラシャモ', rank: 'A', guard: true, lv: 14, hp: 2000, atk: 38, def: 6, spd: 0.9, exp: 75, gold: 120, drop: ['kizu', 1], big: ['slam', 'slam', 'lock'], curse: 0 },
  sagi: { name: 'シズクサギ', rank: 'A', guard: true, lv: 14, hp: 2000, atk: 32, def: 7, spd: 0.85, exp: 75, gold: 120, drop: ['kizu', 1], big: ['fog', 'lock', 'fog'], curse: 0.15 },
  raizuku: { name: 'ライズク', rank: 'A', guard: true, lv: 14, hp: 2300, atk: 35, def: 8, spd: 0.7, exp: 75, gold: 120, drop: ['kizu', 1], big: ['slam', 'fog', 'lock'], curse: 0.05 },
  fubuki: { name: 'フブキダカ', rank: 'A', guard: true, lv: 14, hp: 1900, atk: 34, def: 6, spd: 1.05, exp: 75, gold: 120, drop: ['kizu', 1], big: ['lock', 'slam', 'lock'], curse: 0 },
  yata: { name: 'ヨイノヤタ', rank: 'A', guard: true, lv: 14, hp: 2000, atk: 34, def: 7, spd: 0.95, exp: 75, gold: 120, drop: ['kizu', 1], big: ['fog', 'lock', 'slam'], curse: 0.2 },
  hizan: { name: '飛斬', rank: 'A', guard: true, lv: 21, hp: 3100, atk: 55, def: 12, spd: 1.05, exp: 130, gold: 180, drop: ['kizu', 1], big: ['lock', 'slam', 'lock'], curse: 0 },
  koga: { name: '鋼牙', rank: 'A', guard: true, lv: 21, hp: 3500, atk: 59, def: 13, spd: 0.85, exp: 130, gold: 180, drop: ['kizu', 1], big: ['slam', 'lock', 'slam'], curse: 0 },
  itoguri: { name: '糸繰', rank: 'A', guard: true, lv: 21, hp: 3400, atk: 51, def: 12, spd: 0.95, exp: 130, gold: 180, drop: ['kizu', 1], big: ['fog', 'lock', 'fog'], curse: 0.2 },
  hizuchi: { name: '火槌', rank: 'A', guard: true, lv: 21, hp: 3900, atk: 57, def: 14, spd: 0.7, exp: 130, gold: 180, drop: ['kizu', 1], big: ['slam', 'fog', 'slam'], curse: 0 },
  // 遺跡で戦う大将。lv は、いどむ目安のレベル
  tenshou: { name: 'ゴクウテンセイ', rank: 'SS', guard: true, lord: true, lv: 15, hp: 4900, atk: 43, def: 8, spd: 1.1, exp: 160, gold: 200, drop: ['kizu', 1], big: ['slam', 'lock', 'slam', 'fog', 'lock'], curse: 0.05, call: [[0.7, 'gouga', 'suiryu'], [0.36, 'rengesou']], big2: ['twin', 'lock', 'still', 'slam', 'fog'], cry: 'でてこい、大地の三獣！' },
  houou: { name: 'カグラホウオウ', rank: 'SS', guard: true, lord: true, lv: 20, hp: 7400, atk: 58, def: 11, spd: 1, exp: 240, gold: 300, drop: ['kizu', 1], big: ['fog', 'slam', 'lock', 'fog', 'slam'], curse: 0.12, call: [[0.76, 'shamo', 'sagi'], [0.5, 'raizuku', 'fubuki'], [0.26, 'yata']], big2: ['charge', 'fog', 'still', 'slam', 'lock'], cry: '五色の鳥よ、ここへ！' },
  quadra: { name: '暴走クアドラ', rank: 'SS', guard: true, lord: true, rage: true, lv: 30, hp: 11500, atk: 114, def: 22, spd: 1, exp: 90, gold: 200, drop: ['kizu', 1], big: ['lock', 'slam', 'fog', 'slam', 'lock'], curse: 0.1, call: [[0.7, 'hizan', 'koga'], [0.38, 'itoguri', 'hizuchi']], big2: ['twin', 'swap', 'still', 'charge', 'lock'], cry: '四機、集合。敵ヲ、カコメ。' },
  gouga: { name: '剛牙', rank: 'A', guard: true, lv: 9, hp: 1500, atk: 27, def: 5, spd: 0.7, exp: 45, gold: 80, drop: ['kizu', 1], big: ['slam', 'lock', 'slam'], curse: 0 },
  suiryu: { name: 'スイリュウ', rank: 'A', guard: true, lv: 9, hp: 1400, atk: 25, def: 4, spd: 0.85, exp: 45, gold: 80, drop: ['kizu', 1], big: ['fog', 'slam', 'lock'], curse: 0.1 },
  rengesou: { name: 'レンゲソウ', rank: 'A', guard: true, lv: 9, hp: 1300, atk: 23, def: 3, spd: 1, exp: 45, gold: 80, drop: ['kizu', 1], big: ['lock', 'fog', 'lock'], curse: 0.2 },
  // 相棒の3体。はじめの姿は野に出ず、相棒に選んだ時だけ手に入る（下の数字は、つよさの基準）
  chochiko: { name: 'チョウチコ', rank: 'D', hp: 220, atk: 11, def: 1, spd: 0.95, exp: 8, gold: 13, drop: ['kizu', 0.3], big: ['lock', 'fog'], curse: 0.1 },
  haniusa: { name: 'ハニウサ', rank: 'D', hp: 280, atk: 10, def: 3, spd: 0.65, exp: 8, gold: 13, drop: ['dango', 0.35], big: ['slam', 'lock'], curse: 0 },
  kasakura: { name: 'カサクラ', rank: 'D', hp: 230, atk: 10, def: 1, spd: 0.8, exp: 8, gold: 13, drop: ['kizu', 0.35], big: ['fog', 'slam'], curse: 0.15 },
  // 相棒の進化形。物語の後半だけ、野に出る。of=もとの子 form=進化の段
  chochiko2: { of: 'chochiko', form: 1, name: 'バケチョウ', rank: 'B', hp: 250, atk: 12, def: 2, spd: 0.95, exp: 13, gold: 24, drop: ['kizu', 0.5], big: ['lock', 'fog', 'lock'], curse: 0.15 },
  haniusa2: { of: 'haniusa', form: 1, name: 'ドグウサ', rank: 'B', hp: 310, atk: 11, def: 4, spd: 0.68, exp: 13, gold: 24, drop: ['dango', 0.5], big: ['slam', 'lock', 'slam'], curse: 0 },
  kasakura2: { of: 'kasakura', form: 1, name: 'バケカサ', rank: 'B', hp: 255, atk: 11, def: 2, spd: 0.85, exp: 13, gold: 24, drop: ['kizu', 0.5], big: ['fog', 'slam', 'fog'], curse: 0.2 },
  chochiko3: { of: 'chochiko', form: 2, name: 'ダイカエン', rank: 'S', hp: 245, atk: 9.5, def: 2, spd: 0.95, exp: 20, gold: 45, drop: ['kizu', 1], big: ['lock', 'slam', 'fog', 'lock'], curse: 0.15 },
  haniusa3: { of: 'haniusa', form: 2, name: 'シンツチオウ', rank: 'S', hp: 370, atk: 12, def: 5, spd: 0.72, exp: 20, gold: 45, drop: ['dango', 1], big: ['slam', 'lock', 'slam', 'fog'], curse: 0 },
  kasakura3: { of: 'kasakura', form: 2, name: 'アマノカイオウ', rank: 'S', hp: 310, atk: 12, def: 3, spd: 0.88, exp: 20, gold: 45, drop: ['kizu', 1], big: ['fog', 'slam', 'lock', 'fog'], curse: 0.2 },
  kazekomori: { name: 'カゼコウモリ', rank: 'D', hp: 200, atk: 10, def: 1, spd: 1.1, exp: 7, gold: 12, drop: ['kizu', 0.3], big: ['lock', 'fog'], curse: 0.1 },
  denchi: { name: 'デンチウナギ', rank: 'C', hp: 240, atk: 11, def: 2, spd: 0.85, exp: 10, gold: 18, drop: ['kizu', 0.35], big: ['lock', 'slam'], curse: 0 },
  karebaku: { name: 'カレバク', rank: 'D', hp: 290, atk: 10, def: 2, spd: 0.62, exp: 7, gold: 14, drop: ['dango', 0.5], big: ['fog', 'slam'], curse: 0.15 },
  kakiguma: { name: 'カキグマ', rank: 'D', hp: 240, atk: 11, def: 2, spd: 0.65, exp: 8, gold: 13, drop: ['kizu', 0.3], big: ['slam', 'fog'], curse: 0 },
  dongurin: { name: 'ドングリン', rank: 'C', hp: 235, atk: 10, def: 2, spd: 0.8, exp: 9, gold: 15, drop: ['dango', 0.35], big: ['fog', 'lock'], curse: 0.15 },
  kozenigani: { name: 'コゼニガニ', rank: 'C', hp: 250, atk: 12, def: 4, spd: 0.72, exp: 9, gold: 40, drop: ['kizu', 0.3], big: ['slam', 'lock'], curse: 0 },
  // 土地ごとの妖
  kakashimaru: { name: 'カカシマル', rank: 'C', hp: 262, atk: 11, def: 4, spd: 0.72, exp: 12, gold: 24, drop: ['imo', 0.4], big: ['slam', 'fog'], curse: 0.05 },
  momoguruma: { name: 'モモグルマ', rank: 'B', hp: 235, atk: 11.5, def: 2, spd: 1.12, exp: 14, gold: 28, drop: ['ringo', 0.4], big: ['lock', 'fog', 'lock'], curse: 0.15 },
  yuokegame: { name: 'ユオケガメ', rank: 'C', hp: 290, atk: 10.5, def: 4, spd: 0.62, exp: 13, gold: 28, drop: ['dango', 0.45], big: ['fog', 'slam'], curse: 0 },
  kamaimori: { name: 'カマイモリ', rank: 'B', hp: 330, atk: 13, def: 4, spd: 0.85, exp: 19, gold: 44, drop: ['kizu', 0.6], big: ['lock', 'slam', 'fog', 'lock'], curse: 0.1 },
  kamakurashi: { name: 'カマクラシ', rank: 'B', hp: 335, atk: 11, def: 5, spd: 0.6, exp: 16, gold: 32, drop: ['niboshi', 0.5], big: ['slam', 'fog', 'slam'], curse: 0 },
  andokojo: { name: 'アンドコジョ', rank: 'B', hp: 285, atk: 12.5, def: 3, spd: 1.08, exp: 19, gold: 46, drop: ['kizu', 0.6], big: ['lock', 'fog', 'lock', 'slam'], curse: 0.2 },
  yozorayagi: { name: 'ヨゾラヤギ', rank: 'B', hp: 310, atk: 12.5, def: 3.5, spd: 0.94, exp: 21, gold: 48, drop: ['ringo', 0.5], big: ['fog', 'lock', 'fog', 'slam'], curse: 0.15 },
  hoshimoguri: { name: 'ホシモグリ', rank: 'B', hp: 340, atk: 13.5, def: 4, spd: 0.9, exp: 22, gold: 56, drop: ['kizu', 0.6], big: ['slam', 'lock', 'slam', 'fog'], curse: 0.05 },
  kagitcho: { name: 'カギッチョ', rank: 'B', hp: 260, atk: 12, def: 3, spd: 0.95, exp: 14, gold: 30, drop: ['kizu', 0.5], big: ['lock', 'fog'], curse: 0.25 },
  // ライバルだけが連れている進化形。野には出ない
  // 進化した姿（ライバル・輪守の隊で使う）。能力は進化前と同じ＝つり合いは、その勝負の tough で決める
  kakashimaru2: { of: 'kakashimaru', form: 1, name: 'ミノリムシャ', rank: 'A', hp: 262, atk: 11, def: 4, spd: 0.72, exp: 12, gold: 24, drop: ['imo', 0.4], big: ['slam', 'fog'], curse: 0.05 },
  momoguruma2: { of: 'momoguruma', form: 1, name: 'ハヤテグルマ', rank: 'S', hp: 235, atk: 11.5, def: 2, spd: 1.12, exp: 14, gold: 28, drop: ['ringo', 0.4], big: ['lock', 'fog', 'lock'], curse: 0.15 },
  yuokegame2: { of: 'yuokegame', form: 1, name: 'ゴクラクガメ', rank: 'A', hp: 290, atk: 10.5, def: 4, spd: 0.62, exp: 13, gold: 28, drop: ['dango', 0.45], big: ['fog', 'slam'], curse: 0 },
  kamaimori2: { of: 'kamaimori', form: 1, name: 'カマドリュウ', rank: 'S', hp: 330, atk: 13, def: 4, spd: 0.85, exp: 19, gold: 44, drop: ['kizu', 0.6], big: ['lock', 'slam', 'fog', 'lock'], curse: 0.1 },
  kamakurashi2: { of: 'kamakurashi', form: 1, name: 'ユキシロトド', rank: 'S', hp: 335, atk: 11, def: 5, spd: 0.6, exp: 16, gold: 32, drop: ['niboshi', 0.5], big: ['slam', 'fog', 'slam'], curse: 0 },
  andokojo2: { of: 'andokojo', form: 1, name: 'トモシビテン', rank: 'S', hp: 285, atk: 12.5, def: 3, spd: 1.08, exp: 19, gold: 46, drop: ['kizu', 0.6], big: ['lock', 'fog', 'lock', 'slam'], curse: 0.2 },
  yozorayagi2: { of: 'yozorayagi', form: 1, name: 'テンモンヤギ', rank: 'S', hp: 310, atk: 12.5, def: 3.5, spd: 0.94, exp: 21, gold: 48, drop: ['ringo', 0.5], big: ['fog', 'lock', 'fog', 'slam'], curse: 0.15 },
  hoshimoguri2: { of: 'hoshimoguri', form: 1, name: 'リュウセイモグ', rank: 'S', hp: 340, atk: 13.5, def: 4, spd: 0.9, exp: 22, gold: 56, drop: ['kizu', 0.6], big: ['slam', 'lock', 'slam', 'fog'], curse: 0.05 },
  dongurin2: { of: 'dongurin', form: 1, name: 'クヌギダヌキ', rank: 'A', hp: 235, atk: 10, def: 2, spd: 0.8, exp: 9, gold: 15, drop: ['dango', 0.35], big: ['fog', 'lock'], curse: 0.15 },
  kozenigani2: { of: 'kozenigani', form: 1, name: 'オオバンガニ', rank: 'A', hp: 250, atk: 12, def: 4, spd: 0.72, exp: 9, gold: 40, drop: ['kizu', 0.3], big: ['slam', 'lock'], curse: 0 },
  kagitcho2: { of: 'kagitcho', form: 1, name: 'カギシノビ', rank: 'S', hp: 260, atk: 12, def: 3, spd: 0.95, exp: 14, gold: 30, drop: ['kizu', 0.5], big: ['lock', 'fog'], curse: 0.25 },
  karebaku2: { of: 'karebaku', form: 1, name: 'マハラバク', rank: 'A', hp: 290, atk: 10, def: 2, spd: 0.62, exp: 7, gold: 14, drop: ['dango', 0.5], big: ['fog', 'slam'], curse: 0.15 },
  kazekomori2: { of: 'kazekomori', form: 1, name: 'オオダコバット', rank: 'A', hp: 215, atk: 9, def: 2, spd: 1.08, exp: 12, gold: 0, drop: ['kizu', 0], big: ['lock', 'fog', 'lock'], curse: 0.15 },
  kakiguma2: { of: 'kakiguma', form: 1, name: 'コオリヤマ', rank: 'S', hp: 260, atk: 9.5, def: 3, spd: 0.7, exp: 14, gold: 0, drop: ['kizu', 0], big: ['slam', 'fog', 'slam'], curse: 0 },
  denchi2: { of: 'denchi', form: 1, name: 'ボルトデンデン', rank: 'S', hp: 245, atk: 9.5, def: 2, spd: 0.9, exp: 14, gold: 0, drop: ['kizu', 0], big: ['lock', 'slam', 'lock'], curse: 0.1 },
  // さいごの敵。名前をわすれられた妖
  // 本編の さびた妖。rust=さび色の姿で出る
  sabi2: { of: 'kakiguma', form: 1, rust: true, name: 'さびた 雪の妖', rank: 'A', boss: true, lv: 12, hp: 3700, atk: 33, def: 6, spd: 0.8, exp: 200, gold: 120, drop: ['kizu', 1], big: ['slam', 'fog', 'slam', 'lock'], curse: 0.08, call: [[0.68, 'kazekomori', 'karebaku'], [0.34, 'kakiguma', 'kakiguma']], big2: ['slam', 'still', 'fog', 'twin'], cry: 'サムイ……。ミンナ、サビロ……。' },
  sabi3: { of: 'denchi', form: 1, rust: true, name: 'さびた 鐘つき', rank: 'S', boss: true, lv: 19, hp: 7000, atk: 43, def: 9, spd: 0.95, exp: 360, gold: 220, drop: ['kizu', 1], big: ['lock', 'slam', 'fog', 'lock'], curse: 0.1, call: [[0.7, 'denchi', 'denchi'], [0.36, 'kazekomori2', 'denchi']], big2: ['charge', 'lock', 'still', 'twin'], cry: 'ビリリ……。アサハ、コナイ……。' },
  sabi4: { of: 'kazekomori', form: 1, rust: true, name: 'さびた つばさ', rank: 'S', boss: true, lv: 26, hp: 10500, atk: 70, def: 14, spd: 1.1, exp: 560, gold: 350, drop: ['kizu', 1], big: ['fog', 'lock', 'gale', 'slam'], curse: 0.15, call: [[0.72, 'kazekomori2', 'kazekomori2'], [0.38, 'kakiguma2', 'kazekomori2']], big2: ['twin', 'gale', 'still', 'lock'], cry: 'イトヲ……ダレカ……！' },
  // くろがね村に うろつく、さびた小さな妖。勝つと さびが落ち、もとの妖として 仲間になることもある
  sabik: { of: 'karebaku', form: 0, rust: true, name: 'さびた カレバク', rank: 'D', hp: 300, atk: 10.5, def: 3, spd: 0.6, exp: 9, gold: 18, drop: ['dango', 0.5], big: ['fog', 'slam'], curse: 0.2 },
  sabig: { of: 'kakiguma', form: 0, rust: true, name: 'さびた カキグマ', rank: 'D', hp: 250, atk: 11.5, def: 3, spd: 0.62, exp: 10, gold: 17, drop: ['kizu', 0.35], big: ['slam', 'fog'], curse: 0.1 },
  sabiw: { of: 'kazekomori', form: 0, rust: true, name: 'さびた カゼコウモリ', rank: 'D', hp: 210, atk: 10.5, def: 2, spd: 1.05, exp: 9, gold: 16, drop: ['kizu', 0.35], big: ['lock', 'fog'], curse: 0.2 },
  // 季節の主。sumer/huyu は本編で あらぶっている時、enten/touten は心を かわしたあとの手合わせ
  enten: { name: 'エンテンカブト', rank: 'SS', guard: true, season: true, lv: 36, hp: 13200, atk: 128, def: 24, spd: 0.95, exp: 420, gold: 420, drop: ['kizu', 1], big: ['slam', 'charge', 'lock', 'twin', 'still'], curse: 0 },
  kouten: { name: 'コウテンジシ', rank: 'SS', guard: true, season: true, lv: 38, hp: 15600, atk: 126, def: 28, spd: 0.85, exp: 480, gold: 480, drop: ['kizu', 1], big: ['slam', 'still', 'swap', 'twin', 'lock'], curse: 0 },
  touten: { name: 'トウテンギュウ', rank: 'SS', guard: true, season: true, lv: 36, hp: 14400, atk: 118, def: 28, spd: 0.8, exp: 420, gold: 420, drop: ['kizu', 1], big: ['fog', 'slam', 'still', 'lock', 'charge'], curse: 0.1 },
  natsu: { of: 'enten', form: 0, name: '夏の主', rank: 'SS', boss: true, season: true, lv: 30, hp: 14400, atk: 113, def: 15, spd: 0.95, exp: 700, gold: 360, drop: ['kizu', 1], big: ['slam', 'lock', 'charge', 'slam'], curse: 0.05, call: [[0.62, 'karebaku', 'chochiko2']], big2: ['charge', 'twin', 'lock', 'still'], cry: 'アツク、ナレ……！' },
  fuyu: { of: 'touten', form: 0, name: '冬の主', rank: 'SS', boss: true, season: true, lv: 32, hp: 15500, atk: 134, def: 17, spd: 0.85, exp: 760, gold: 380, drop: ['kizu', 1], big: ['fog', 'slam', 'still', 'lock'], curse: 0.12, call: [[0.62, 'kakiguma', 'kakiguma2']], big2: ['still', 'fog', 'twin', 'lock'], cry: 'シズカニ、ネムレ……。' },
  // ぶつかり合って、いちばん深い姿になった2体。夏をしずめると、冬が前に出る
  taisho: { of: 'enten', form: 1, name: '夏の主・大暑', rank: 'SS', boss: true, season: true, peak: true, lv: 40, hp: 15600, atk: 170, def: 17, spd: 1, exp: 650, gold: 300, drop: ['kizu', 1], big: ['slam', 'charge', 'twin', 'lock'], curse: 0.05, next: 'daikan', turn: { word: '大寒', arena: 'winter', say: 'こんどは、冬の主だ！ しずめて、思い出させよう！' } },
  awai: { of: 'kouten', form: 0, name: '大地の主', rank: 'SS', boss: true, season: true, lv: 37, hp: 19500, atk: 146, def: 20, spd: 0.82, exp: 1000, gold: 420, drop: ['kizu', 2], big: ['slam', 'still', 'twin', 'lock'], curse: 0, big2: ['slam', 'swap', 'twin', 'still'], cry: 'ソノ手デ、ツナイデ ミセヨ……！' },
  daikan: { of: 'touten', form: 1, name: '冬の主・大寒', rank: 'SS', boss: true, season: true, peak: true, lv: 40, hp: 16400, atk: 165, def: 19, spd: 0.9, exp: 650, gold: 300, drop: ['kizu', 1], big: ['fog', 'still', 'twin', 'swap'], curse: 0.12 },
  wasure: { name: 'ワスレ', rank: 'SS', boss: true, lv: 46, hp: 17000, atk: 164, def: 23, spd: 1.05, exp: 0, gold: 0, drop: ['kizu', 0], big: ['fog', 'lock', 'slam', 'fog', 'lock', 'twin'], curse: 0.3, call: [[0.8, 'kakiguma2', 'denchi2'], [0.54, 'raizuku', 'koga'], [0.27, 'tenshou']], keys: true, strong: 1.45, cry: '鍵ヨ、ヒラケ', next: 'wasure2' },
  // 第2形態。手が本体を守り、大技も「むき・まつ・わざ」で切りぬける物に変わる
  wasure2: { name: 'ワスレ・開眼', rank: 'SS', boss: true, lv: 46, hp: 19000, atk: 170, def: 23, spd: 1.05, exp: 0, gold: 0, drop: ['kizu', 0], big: ['order', 'still', 'doom', 'order', 'swap', 'still'], curse: 0.2, call: [[1, 'wasurete', 'wasurete'], [0.74, 'houou'], [0.48, 'wasurete', 'wasurete'], [0.22, 'quadra']], keys: true, strong: 1.45, cry: 'スベテ、ワスレヨ' },
  wasurete: { name: '忘却の手', rank: 'S', guard: true, hand: true, hp: 600, atk: 40, def: 12, spd: 0.8, exp: 0, gold: 0, drop: ['kizu', 0], big: ['lock'], curse: 0.2 },
  // 巨大ヌシ。大地を およぐ、山のような よろいクジラ。鍵を持たないので仲間にはならない（boss なので、心の通う判定もない）
  iwato: { name: 'ヤマクジラ', rank: 'SS', boss: true, titan: true, lv: 22, hp: 11500, parts: 'giant', atk: 84, def: 14, spd: 0.7, exp: 420, gold: 700, drop: ['kizu', 2], big: ['press', 'sweep', 'inhale', 'press', 'sweep', 'still'], curse: 0, rise: 0.5, big2: ['sweep', 'press', 'still', 'inhale', 'press', 'twin'], roar: 'モット……ユラスゾ……！' },
  kazenushi: { name: '大風のヌシ', rank: 'A', boss: true, lv: 10, hp: 2800, parts: true, atk: 13, def: 4, spd: 0.85, exp: 60, gold: 60, drop: ['kizu', 0], big: ['lock', 'gale', 'slam', 'gale', 'fog'], curse: 0.15, call: [[0.68, 'kazekomori', 'kazekomori'], [0.34, 'kazekomori2']], big2: ['gale', 'twin', 'lock', 'gale', 'still'], cry: '風の子たち、手をかしてくれ！' },
};
// 予告つきの大技。避け方がそれぞれ違う
export const BIGS = {
  lock: { name: 'ねらいうち', time: 4.2, hint: '印の仲間を、うしろへ回せ！' },
  slam: { name: 'ずどんおとし', time: 4.4, hint: '印の場所へ、たて役を回せ！' },
  // 巨大ヌシだけが使う、大きな体の技
  press: { name: 'ふみつぶし', time: 5, hint: '大きな影の中へ、たて役を回せ！' }, sweep: { name: 'なぎはらい', time: 4.6, hint: 'ひれが来る瞬間に、輪をまわせ！' }, inhale: { name: '大すいこみ', time: 9, hint: 'あいた口をねらえ！' },
  gale: { name: '大ぶくろ', time: 9, hint: 'ふくらんだ お腹をねらえ！' },
  fog: { name: 'ふういんの霧', time: 4.6, hint: '輪を3回まわして、吹きはらえ！' },
  // ここから下は、本気の相手だけが使う
  swap: { name: 'まどわし撃ち', time: 4.6, hint: '印がうつる！ よく見て、うしろへ！' },
  twin: { name: '二段おとし', time: 4.2, hint: 'つづけて2回！ たて役を回せ！' },
  still: { name: 'にらみの構え', time: 4.2, hint: '輪を、うごかすな！' },
  charge: { name: '力ため', time: 8, hint: 'こうげきで、くずせ！' },
  // ワスレの第2形態だけが使う
  order: { name: 'さかさの神託', time: 5.4, hint: '' }, doom: { name: 'おわりの鐘', time: 13, hint: 'わざを出して、鐘を止めろ！' },
};
// その相手が、戦いのとちゅうで呼ぶ仲間と、つぎの姿（モデルを先に読むため）
export const kinOf = (id) => { const f = FOES[id]; return [...new Set([...(f?.call || []).flatMap((w) => w.slice(1)), ...(f?.next ? [f.next, ...kinOf(f.next)] : [])])]; };
// 野の妖のレベル。FOES の強さはレベル3の時のもの。里から遠いほど高く、強さも、もらえるけいけんも増える
export const BASE = 3;
export const wildLv = (d) => (d.guard || d.boss ? null : d.lv ?? (d.x === undefined ? BASE : Math.min(12, Math.max(1, Math.round(Math.hypot(d.x, d.z + 8) / 13)))));
// レベル13からは「つわもの」。ふつうの妖より ずっと強く、けいけんも多い
export function grown(id, lv) {
  const f = FOES[id], n = lv ? lv - BASE : 0, e = Math.max(0, n + BASE - 12);
  return { ...f, lv: lv || f.lv || null, hp: f.hp * (1 + 0.1 * n + 0.5 * e), atk: f.atk * (1 + 0.055 * n + 0.32 * e), exp: Math.round(f.exp * (1 + 0.13 * n + 0.25 * e)), gold: Math.round(f.gold * (1 + 0.08 * n)) };
}
// 見た目でわかる強さ。隊の平均レベルとくらべて 0=ふつう 1=すこし強い 2=つよい 3=きけん
export const threat = (lv, mine) => (lv - mine >= 8 ? 3 : lv - mine >= 4 ? 2 : lv - mine >= 2 ? 1 : 0);
// move: roam うろうろ / chase 近づくと追う / flee 近づくと逃げる
export const SPAWNS = [
  { id: 'k1', kind: 'karebaku', x: 9, z: -29.5, move: 'roam', foes: ['karebaku'] },
  { id: 'k2', kind: 'karebaku', x: -8, z: -66, move: 'roam', foes: ['karebaku', 'kazekomori'] },
  { id: 't1', kind: 'kakiguma', x: 15.5, z: -45.5, move: 'chase', foes: ['kakiguma'] },
  { id: 't2', kind: 'kakiguma', x: 10, z: -65, move: 'chase', foes: ['kakiguma', 'karebaku'] },
  { id: 't3', kind: 'kakiguma', x: -4, z: -76, move: 'chase', foes: ['kakiguma', 'kakiguma'] },
  { id: 'f1', kind: 'kazekomori', x: -8, z: -40, move: 'flee', foes: ['kazekomori'] },
  { id: 'f2', kind: 'kazekomori', x: 17, z: -76, move: 'flee', foes: ['kazekomori', 'kazekomori'] },
  { id: 'k3', kind: 'dongurin', x: -48, z: -78, move: 'roam', foes: ['dongurin', 'dongurin'] },
  { id: 'k4', kind: 'dongurin', x: 30, z: 31, move: 'roam', foes: ['dongurin'], nap: true },
  { id: 'k5', kind: 'karebaku', x: -26, z: -140, move: 'roam', foes: ['karebaku', 'kakiguma'] },
  { id: 'k6', kind: 'dongurin', x: 82, z: -104, move: 'roam', foes: ['dongurin', 'dongurin'] },
  { id: 't4', kind: 'kakiguma', x: -40, z: -30, move: 'chase', foes: ['kakiguma'] },
  { id: 't5', kind: 'kozenigani', x: 46, z: -72, move: 'chase', foes: ['kozenigani', 'kazekomori'] },
  { id: 't6', kind: 'kakiguma', x: 40, z: -118, move: 'chase', foes: ['kakiguma', 'kakiguma'] },
  { id: 't7', kind: 'kozenigani', x: -76, z: -44, move: 'chase', foes: ['kozenigani', 'karebaku'] },
  { id: 'f3', kind: 'kazekomori', x: 62, z: -46, move: 'flee', foes: ['kazekomori', 'kazekomori'] },
  { id: 'f4', kind: 'denchi', x: 38, z: 14, move: 'flee', foes: ['denchi'] },
  { id: 'f5', kind: 'kazekomori', x: -58, z: 22, move: 'flee', foes: ['kazekomori'] },
  { id: 'f6', kind: 'kazekomori', x: 12, z: -138, move: 'flee', foes: ['kazekomori', 'karebaku'] },
  // つわもの。体が大きく、気をまとっている
  { id: 'e1', kind: 'kozenigani', x: 83.7, z: -5.4, lv: 15, move: 'roam', foes: ['kozenigani'] },
  { id: 'e2', kind: 'kakiguma', x: -41.8, z: -92, lv: 18, move: 'roam', foes: ['kakiguma', 'kakiguma'], nap: true },
  { id: 'e3', kind: 'denchi', x: 38.9, z: -103, lv: 20, move: 'roam', foes: ['denchi'] },
  { id: 'e4', kind: 'kagitcho', x: 67.8, z: -112.2, lv: 23, move: 'roam', foes: ['kagitcho'] },
  { id: 'e5', kind: 'kozenigani', x: -89.6, z: -111.6, lv: 26, move: 'roam', foes: ['kozenigani', 'kozenigani'] },
  { id: 'e6', kind: 'kazekomori', x: -12.3, z: -132.6, lv: 28, move: 'roam', foes: ['kazekomori', 'kazekomori', 'kazekomori'] },
  { id: 's1', kind: 'kazekomori', x: -23.3, z: -36.8, move: 'roam', foes: ['kazekomori'] },
  { id: 's2', kind: 'karebaku', x: -35.4, z: -2.2, move: 'roam', foes: ['karebaku'], nap: true },
  { id: 's3', kind: 'denchi', x: 33.6, z: -3.9, move: 'flee', foes: ['denchi'] },
  { id: 's4', kind: 'kagitcho', x: 25.4, z: -124.8, move: 'chase', foes: ['kagitcho', 'kazekomori'] },
  { id: 's5', kind: 'dongurin', x: 71.7, z: -26.8, move: 'chase', foes: ['dongurin', 'dongurin'] },
  { id: 's6', kind: 'kozenigani', x: -75.9, z: 17.7, move: 'flee', foes: ['kozenigani', 'kozenigani'] },
  // 相棒の進化形。物語の後半（late＝大風のヌシをしずめたあと）にだけ出る。前半と同じ場所で出会わないよう、里から遠い所に
  { id: 'x1', kind: 'chochiko2', x: -62, z: -84, lv: 16, late: true, move: 'chase', foes: ['chochiko2'] },
  { id: 'x2', kind: 'haniusa2', x: 90, z: -44, lv: 17, late: true, move: 'roam', foes: ['haniusa2'], nap: true },
  { id: 'x3', kind: 'kasakura2', x: -92, z: -6, lv: 16, late: true, move: 'flee', foes: ['kasakura2'] },
  { id: 'x4', kind: 'chochiko2', x: 14, z: -106, lv: 19, late: true, move: 'chase', foes: ['chochiko2', 'kazekomori'] },
  { id: 'x5', kind: 'haniusa2', x: -58, z: -134, lv: 20, late: true, move: 'chase', foes: ['haniusa2', 'karebaku'] },
  { id: 'x6', kind: 'kasakura2', x: 84, z: -92, lv: 19, late: true, move: 'roam', foes: ['kasakura2', 'denchi'] },
  { id: 'x7', kind: 'chochiko3', x: 1030, z: 24, lv: 31, late: true, move: 'chase', foes: ['chochiko3'] },
  { id: 'x8', kind: 'haniusa3', x: 996, z: -40, lv: 32, late: true, move: 'roam', foes: ['haniusa3'] },
  { id: 'x9', kind: 'kasakura3', x: 972, z: 24, lv: 31, late: true, move: 'roam', foes: ['kasakura3'] },
  // 季節の主。本編で しずめたあとに
  { id: 'se1', kind: 'enten', ...markOf('hono'), guard: true, season: true, move: 'stay', foes: ['enten'] },
  { id: 'se2', kind: 'touten', ...markOf('den_touten'), guard: true, season: true, move: 'stay', foes: ['touten'] },
  { id: 'se3', kind: 'kouten', x: -1500, z: -53, guard: true, season: true, move: 'roam', foes: ['kouten'] },
  // 7系統。それぞれ、ふんいきの合う場所に
  { id: 'b1', kind: 'kazekomori', x: -22, z: -52, move: 'flee', foes: ['kazekomori'] },
  { id: 'b2', kind: 'kazekomori', x: -78, z: -20, move: 'chase', foes: ['kazekomori', 'kazekomori'] },
  { id: 'd1', kind: 'denchi', x: 52, z: -20, move: 'roam', foes: ['denchi'], nap: true },
  { id: 'd2', kind: 'denchi', x: 56, z: -92, move: 'chase', foes: ['denchi', 'kazekomori'] },
  { id: 'c1', kind: 'karebaku', x: -34, z: 14, move: 'roam', foes: ['karebaku'], nap: true },
  { id: 'c2', kind: 'karebaku', x: 28, z: -92, move: 'roam', foes: ['karebaku', 'karebaku'] },
  { id: 'i1', kind: 'kakiguma', x: -8, z: -118, move: 'roam', foes: ['kakiguma'], nap: true },
  { id: 'i2', kind: 'kakiguma', x: -44, z: -122, move: 'chase', foes: ['kakiguma', 'kakiguma'] },
  { id: 'o1', kind: 'dongurin', x: -28, z: -72, move: 'flee', foes: ['dongurin'] },
  { id: 'o2', kind: 'dongurin', x: 32, z: -58, move: 'roam', foes: ['dongurin', 'kakiguma'], nap: true },
  { id: 'kz1', kind: 'kozenigani', x: 46, z: 24, move: 'chase', foes: ['kozenigani'] },
  { id: 'kz2', kind: 'kozenigani', x: -58, z: 34, move: 'chase', foes: ['kozenigani', 'kozenigani'] },
  { id: 'h1', kind: 'kagitcho', x: 88, z: -70, move: 'flee', foes: ['kagitcho'] },
  { id: 'h2', kind: 'kagitcho', x: -84, z: -80, move: 'flee', foes: ['kagitcho', 'dongurin'] },
  { id: 'l1', kind: 'gouga', x: 53, z: -120, move: 'stay', foes: ['gouga'], guard: true },
  { id: 'l2', kind: 'suiryu', x: 65.4, z: 7, move: 'stay', foes: ['suiryu'], guard: true },
  { id: 'l3', kind: 'rengesou', x: -34, z: -107.5, move: 'stay', foes: ['rengesou'], guard: true },
  { id: 'q1', kind: 'hizuchi', x: 31, z: -33, move: 'stay', foes: ['hizuchi'], guard: true },
  { id: 'q2', kind: 'koga', x: -80, z: 0, move: 'stay', foes: ['koga'], guard: true },
  { id: 'q3', kind: 'itoguri', x: -57, z: -53, move: 'stay', foes: ['itoguri'], guard: true },
  { id: 'q4', kind: 'hizan', x: 74, z: -78, move: 'stay', foes: ['hizan'], guard: true },
  // 巨大ヌシ。野のまん中で、山のように ねむっている。大風のヌシをしずめるまでは、ただの岩山に見える
  { id: 'titan1', kind: 'iwato', x: -51, z: -11, move: 'stay', foes: ['iwato'], titan: true },
  { id: 'nushi', kind: 'kazenushi', x: NUSHI.x, z: NUSHI.z, move: 'stay', foes: ['kazenushi'], boss: true },
  // 夜だけ出てくる妖
  { id: 'n1', kind: 'kazekomori', x: -16, z: -28, lv: 4, move: 'chase', foes: ['kazekomori', 'kazekomori', 'kazekomori'], when: 'night' },
  { id: 'n2', kind: 'karebaku', x: 12, z: -53, lv: 5, move: 'roam', foes: ['karebaku', 'kazekomori'], when: 'night' },
  { id: 'n3', kind: 'denchi', x: 24, z: -16, lv: 5, move: 'flee', foes: ['denchi'], when: 'night' },
  { id: 'n4', kind: 'kagitcho', x: -46, z: -62, lv: 8, move: 'chase', foes: ['kagitcho', 'kazekomori'], when: 'night' },
  { id: 'n5', kind: 'kagitcho', x: 62, z: -62, lv: 10, move: 'flee', foes: ['kagitcho', 'kagitcho'], when: 'night' },
  { id: 'n6', kind: 'karebaku', x: -20, z: -100, lv: 9, move: 'roam', foes: ['karebaku', 'karebaku'], when: 'night' },
  // 六灯の塔の中。番人（keeper）をたおすと、頂上への とびらがひらく
  { id: 'tw1', kind: 'karebaku', ...at(0, 9.4, 3.1), lv: 6, move: 'roam', foes: ['karebaku', 'kazekomori'] },
  { id: 'tw2', kind: 'kakiguma', ...at(0, 1.5, -10), lv: 6, move: 'chase', foes: ['kakiguma', 'kakiguma'] },
  { id: 'tw3', kind: 'kazekomori', ...at(1, 5.6, 10), lv: 7, move: 'flee', foes: ['kazekomori', 'kazekomori'] },
  { id: 'tw4', kind: 'karebaku', ...at(1, 2, -10), lv: 7, move: 'chase', foes: ['karebaku', 'kazekomori'] },
  { id: 'tw5', kind: 'denchi', ...at(2, 0, 0), lv: 7, move: 'roam', foes: ['denchi', 'kazekomori'] },
  { id: 'tw6', kind: 'kagitcho', ...at(3, 0, -5.4), lv: 9, move: 'stay', foes: ['kagitcho', 'kazekomori', 'kazekomori'], keeper: true },
  // 大将は、組がそろうと遺跡に現れる。暴走する大将（rage）は、とめるまで仲間にならない
  ...RUINS.map((r, i) => ({ id: 'u' + i, kind: r.legend, ...markOf(denOf(r.legend).id), move: 'stay', foes: [r.legend], guard: true, lord: true, ...(LEGENDS.find((l) => l.id === r.legend).rage ? { rage: true } : {}) })),
  // 五彩の島
  ...LANDS.map((l, i) => ({ id: 'g' + i, kind: l.bird, x: l.x, z: l.z, move: 'stay', foes: [l.bird], guard: true })),
  { id: 'v1', kind: 'karebaku', x: 1031, z: 45, lv: 8, move: 'roam', foes: ['karebaku', 'dongurin'], nap: true },
  { id: 'v2', kind: 'denchi', x: 1022, z: 4, lv: 9, move: 'chase', foes: ['denchi', 'denchi'] },
  { id: 'v3', kind: 'kakiguma', x: 1012, z: -26, lv: 10, move: 'chase', foes: ['kakiguma', 'kakiguma', 'kakiguma'] },
  { id: 'v4', kind: 'kagitcho', x: 976, z: -24, lv: 11, move: 'flee', foes: ['kagitcho', 'kazekomori'] },
  { id: 'v5', kind: 'kozenigani', x: 966, z: 45, lv: 9, move: 'chase', foes: ['kozenigani', 'kozenigani'] },
  ...WILDS,                                                          // くろがね村の、さびた妖。組の番号がずれないよう、いつも最後に足す
  ...SEAS,                                                           // 章ごとの島の妖
  ...DUNWILDS,                                                       // ダンジョンの妖
];

// ねている妖の、起きかけぐあい（0〜1で目をさます）。走る足音は遠くまでひびき、ゆっくりなら気づかれない
export function stir(n, d, speed, dt) { const k = speed > 4.6 && d < 7 ? 1.8 : speed > 2.6 && d < 3.5 ? 0.45 : -0.3; return Math.min(1, Math.max(0, n + k * dt)); }
