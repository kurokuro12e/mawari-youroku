// 大将の匂わせ。うわさ・石碑・残された跡・夢・遠くの気配。進み具合で、だんだん濃くなる（画面を持たず、テストからも使う）
import { LEGENDS, legendOf } from './data.js';
import { ruinOf } from './ruins.js';

// alias=正体がわかるまでの呼び名、part=模型の名前のうしろ、c=地図と文字の色、rim=影のふちの光
export const LORDS = {
  tenshou: { part: 'sky', alias: '雲の上のだれか', c: '#ffc21e', rim: 0xffc21e, eye: 0xffe27a },
  houou: { part: 'sun', alias: '日輪の中のだれか', c: '#ff7a1e', rim: 0xff6a1e, eye: 0xfff0a0 },
  quadra: { part: 'gear', alias: '石のおくのだれか', c: '#ff4a55', rim: 0x3a62e8, eye: 0xff2a3a },
};
export const lords = Object.keys(LORDS);
const got = (s, l) => l.need.filter((k) => k in s.party.hp).length;
// 0=まだ誰もいない 1=集まりはじめた 2=あと1体 3=遺跡で待っている 4=仲間になった
export const stage = (s, id) => { const l = legendOf(id), n = got(s, l); return id in s.party.hp ? 4 : n === l.need.length ? 3 : n === l.need.length - 1 ? 2 : n ? 1 : 0; };
export const share = (s, id) => { const l = legendOf(id); return got(s, l) / l.need.length; };
export function fix(s) { const o = (s.omen ??= {}); for (const k of ['told', 'found', 'dream']) if (!Array.isArray(o[k])) o[k] = []; if (!Number.isFinite(o.n)) o.n = 0; return o; }

// ---- 石碑と、残された跡。{かくれた言葉|段階} は、その段階まで ■ で見える
export const CLUES = [
  { id: 'sky1', lord: 'tenshou', kind: 'stele', x: -6, z: -22.6, text: ['天の{雲|1}にすわり、あくびひとつで {嵐|2}をよぶ者あり。', '三つの{名所の主|1}と手をむすべ。さすれば、その{目|2}がひらく。'] },
  { id: 'sky2', lord: 'tenshou', kind: 'stele', x: 42, z: -122, text: ['{山|1}より長くのびる、赤い{棒|2}。', '{ひとふり|1}すれば、{星|2}がおちたという。'] },
  { id: 'sky3', lord: 'tenshou', kind: 'stele', x: -42.5, z: -129.5, text: ['ここは、天の大将の{昼寝|1}の座。', '起こすなら、三本の{鍵|1}をもて。{寝起き|2}は、すこぶる わるい。'] },
  { id: 'sky4', lord: 'tenshou', kind: 'trace', x: 66, z: -50, text: ['金色の、雲のかけらだ。ふれると、ぽかぽかとあたたかい。', 'だれかが、ここで ひと休みしていったのかな……？'] },
  { id: 'sky5', lord: 'tenshou', kind: 'trace', x: 17.5, z: -33.5, text: ['花の上に、金色の雲がひっかかっている。', '雲のまん中が、くぼんでいる。だれかが、あぐらをかいていたみたいだ。'] },
  { id: 'sky6', lord: 'tenshou', kind: 'trace', x: 42, z: 7, text: ['ちぎれた雲に、赤い毛が一本ついている。', '毛は、パチッと火花をちらして、空へとんでいった！'] },
  { id: 'sun1', lord: 'houou', kind: 'stele', x: 5, z: 39, text: ['{海|1}のむこうに、五つの{色|1}の島あり。', '五羽がそろえば、{夜|2}は{朝|2}にかわる。'] },
  { id: 'sun2', lord: 'houou', kind: 'stele', x: -9, z: -82, text: ['消えた{灯り|1}を、もういちど{灯す|2}者。', 'その{羽|1}は、燃えても{灰|2}にならぬ。'] },
  { id: 'sun3', lord: 'houou', kind: 'stele', x: 1005, z: 12.5, text: ['五色の{鈴|1}を、ならせ。', '{日輪|1}の中から、{神楽|2}の主が まいおりる。'] },
  { id: 'sun4', lord: 'houou', kind: 'trace', x: -21.5, z: -29, text: ['人の背ほどもある、大きな羽根がささっている！', '赤いのに、草は燃えていない。いったい、どんな大きさの鳥なんだ……？'] },
  { id: 'sun5', lord: 'houou', kind: 'trace', x: 12, z: -101, text: ['燃えるような羽根だ。耳を近づけると、しゃらん、と鈴の音がする。', '羽根の先は、船着き場のほう……海のむこうを、さしている。'] },
  { id: 'sun6', lord: 'houou', kind: 'trace', x: 1012, z: 42.5, text: ['まだあたたかい羽根だ。ついさっき、落ちたばかりらしい。', '見上げても、空にはだれもいない。……影だけが、すうっと横ぎった。'] },
  { id: 'gear1', lord: 'quadra', kind: 'stele', x: 17, z: -138.5, text: ['{とびら|1}を あけるな。{鍵|1}を さすな。', '中の{刃|2}は、まだ{回って|2}いる。'] },
  { id: 'gear2', lord: 'quadra', kind: 'stele', x: -59.5, z: 13.2, text: ['四つの{からくり|1}は、ひとりの{主|2}を まもるために つくられた。', '主は、{四本|1}の足で立ち、{血の色|2}の刀をぬく。'] },
  { id: 'gear3', lord: 'quadra', kind: 'stele', x: -57, z: -68, text: ['夜ごと、地の底で {歯車|1}が鳴る。', '{赤い一つ目|2}を見たら、{走れ|1}。'] },
  { id: 'gear4', lord: 'quadra', kind: 'trace', x: 7, z: -57, text: ['黒い歯車と、折れた刀だ。赤い筋が、かすかに光っている。', '……いま、歯車が ひとりでに、カチリと回った。'] },
  { id: 'gear5', lord: 'quadra', kind: 'trace', x: -31, z: -88, text: ['大きな刀きずのついた、鉄のかけらだ。', '切り口が、鏡みたいになめらかだ。四回、つづけて切られている……。'] },
  { id: 'gear6', lord: 'quadra', kind: 'trace', x: 1.5, z: -120, text: ['うまった歯車が、北をさしてふるえている。', '北から、低いうなり声が聞こえた気がする。ギ……ギギ……。'] },
];
export const read = (t, k) => t.replace(/\{(.+?)\|(\d)\}/g, (_, w, n) => (k >= +n ? w : '■'.repeat([...w].length)));
export const words = (s, c) => c.text.map((t) => read(t, stage(s, c.lord)));
export const cluesOf = (id) => CLUES.filter((c) => c.lord === id);
export const foundOf = (s, id) => cluesOf(id).filter((c) => fix(s).found.includes(c.id));
export function find(s, c) { const o = fix(s), fresh = !o.found.includes(c.id); if (fresh) o.found.push(c.id); return { fresh, n: foundOf(s, c.lord).length, all: cluesOf(c.lord).length }; }

// ---- 里の人のうわさ。人ごと・大将ごとに、[まだ誰もいない, 集まりはじめた, あと1体] の三段階
export const RUMORS = {
  elder: {
    tenshou: ['北の山の雲居の遺跡には、天の大将が眠っておるという。……いびきで、雲がうずをまくそうじゃ。', '名所の主と約束をかわしたか。ゆうべ、北の雲が、ごろりと寝がえりをうちおったわい。', 'あと一本で、三本の鍵がそろう。わしのひげまで、ピリピリしてきたぞい。'],
    houou: ['五つの火をともすと、消えた命も灯る。……わしのじいさまの、そのまたじいさまの話じゃ。', '海のむこうの空が、ほんのり明るい。五色の鳥が、だれかを呼んでおるのじゃ。', '五色の羽が、あと一枚。そろう朝には、お日さまが二つのぼるそうじゃ。'],
    quadra: ['北のはての石の歯車。……あれには、ちかよるでない。わけは、だれも教えてくれなんだ。', 'からくりの妖は、なにかをまもっておるのか、とじこめておるのか……。', '四つめの鍵を手にしたら、心してかかれ。石のおくの者は、敵と味方のくべつがつかぬ。'],
  },
  mio: {
    tenshou: ['ねえ、きのうね、金色の雲がぴゅーんって！ だれか、のってたよ。ほんとだもん！', '金色の雲のひと、こっちに手をふってた！ しっぽがあったよ！', '雲のひとね、もうすぐ起きるんだって。……夢で、そう言ってたの。'],
    houou: ['おっきな鳥の影がね、里をぜんぶかくしちゃったの。上を見たら、だれもいなかったの。', '赤い羽をひろったの！ まくらに入れたら、あったかい夢を見たよ。', '鳥さんのうた、きこえる？ しゃらん、しゃらん。……五つめの鈴を、まってるみたい。'],
    quadra: ['夜にね、地面に耳をつけるとね。カチ、カチ、カチ……って。', 'カチカチの音、速くなってるの。だれかが、走ってるみたい。', 'まどの外に、赤いお目めが、ひとつ……。ねえ、今日、いっしょにいてくれる？'],
  },
  guard: {
    tenshou: ['見張りをしていて、山より長い棒を見た。……まばたきしたら、もう無かった。', '夜空で、だれかが星をついている。棒の先が、赤く光っていたぞ。', '北の空の雲が、ずっとうごかん。……あそこに、だれかすわっている。'],
    houou: ['夜の見張りで、いちどだけ朝が来た。ほんの、ひと呼吸の間だ。信じなくていい。', 'また夜が明るくなった。今度は、羽の形に見えた。', '海の上に、火の輪がうかんでいる。船乗りが、こわがって船を出さん。'],
    quadra: ['北の道で、岩が まっ二つになっていた。刀きずだ。……人にできる事じゃない。', '刀きずが、ふえている。しかも、だんだん里に近い。', '昨夜、赤い一つ目と 目が合った。……おれは動けなかった。気をつけろ。'],
  },
  farmer: {
    tenshou: ['粉をほしていたら、雲がおりてきて ひとふくろ消えたよ。かわりに、桃の種がひとつ。', 'また桃の種だよ。こんどは、三つならべてあってねえ。なにかの合図かい？', '風車が、さかさに回りだしたよ。空の上で、だれかが のびをしたんだねえ。'],
    houou: ['風車のうらを見たかい？ でっかい羽根がささってるんだ。こわくて、さわれないよ。', '夜なのに、風車の影がのびるんだよ。海のほうから、光がさしてねえ。', 'かれた麦が、ひと晩で青くなったよ。なにか、とても やさしいものが来るねえ。'],
    quadra: ['橋のむこうに、歯車が落ちてたよ。うちの風車のじゃないねえ。……まだ、動いてたんだ。', 'ひき臼が、ひとりでに回るんだよ。地面の下の、なにかに合わせてねえ。', '地面の下の音が、とまったよ。……とまったほうが、こわいねえ。'],
  },
  inn: {
    tenshou: ['きのうの お客さん、朝にはいなかったの。ふとんに、金色の雲が ひとかけら。', 'お昼寝のお客さまがね、「あと五百年」って寝言を言ってたの。', '予約の手紙が来たのよ。「もうすぐ起きる。めし、大盛り」ですって。'],
    houou: ['消したはずの灯りが、朝になると ぜんぶ ついているの。不思議でしょう？', '五色の羽で、おふとんを作ったらって？ ふふ、五羽目が見つかったらね。', '歌が聞こえるの。灯りが、いっせいに ゆれるのよ。お迎えの したくみたい。'],
    quadra: ['北から来たお客さん、ふるえてたわ。「石の中に、だれかいる」って。', '夜中に、ギギ……って音がするの。お床の下からよ。', '北へ行くの？ ……かならず、帰ってきてね。約束よ。'],
  },
  shop: {
    tenshou: ['「のびる棒はあるか」って客が来てな。のびない棒しかねえって言ったら、雲で帰ったぜ。', 'あの雲の客、また来たぜ。足あとが、どこにもねえんだ。', '北の空が金色だ。大物の おでましだな。……つけは、はらってもらうぜ。'],
    houou: ['燃えない火の羽根、買わねえかって？ よせやい。あれは、売り物にしちゃ いけねえ。', '船乗りの話じゃ、島のまん中の輪が、ひとりでに あったまってるそうだ。', '五色の鈴が あと一つ、だってな。……鳴る時は、おれも空を見てるぜ。'],
    quadra: ['黒い刀を仕入れたんだがな。朝には、じぶんで箱から出てやがった。', '黒い刀が、北へむかって動きだした。……主のところへ帰るんだとよ。', '悪いことは言わねえ。北へ行くなら、きずぐすりを山ほど持ってけ。'],
  },
};
const LIT = { tenshou: '北の山に、金色の光の柱が！ 雲居の遺跡に、だれかがおりてきたんだ！', houou: '海のむこうに、火の色の柱が立ってる！ 日輪の遺跡だ！', quadra: '北のはてに、赤い柱が……。歯車の遺跡で、なにかが あばれている！' };
// いま聞けるうわさ。npc ごとに、話す大将の順をずらす
export function rumors(s, npc) {
  const i = Object.keys(RUMORS).indexOf(npc); if (i < 0 || !s.partner) return [];
  return lords.map((_, k) => lords[(i + k) % 3]).filter((id) => stage(s, id) < 4).map((id) => { const k = stage(s, id); return { key: `${npc}-${id}-${k}`, lord: id, text: k === 3 ? LIT[id] : RUMORS[npc][id][k] }; });
}
export const fresh = (s, npc) => rumors(s, npc).some((r) => !fix(s).told.includes(r.key));
// 1回の会話で1つ。まだ聞いていないものから
export function rumor(s, npc) { const l = rumors(s, npc), o = fix(s); if (!l.length) return null; const r = l.find((q) => !o.told.includes(q.key)) || l[o.n++ % l.length]; if (!o.told.includes(r.key)) o.told.push(r.key); return r; }
// その大将の匂わせに、もう気づいているか
export const known = (s, id) => stage(s, id) > 0 || fix(s).told.some((k) => k.split('-')[1] === id) || foundOf(s, id).length > 0;

// ---- 地図の？。気づいた大将の遺跡と、組の子のいる所。見つけていない石碑と跡は、近くに来た時だけ
export function doubts(s, spawns) {
  const out = [];
  for (const id of lords) {
    const k = stage(s, id), c = LORDS[id].c; if (k > 2) continue;
    if (known(s, id)) { const r = ruinOf(id); out.push({ x: r.x, z: r.z, c, big: true }); for (const n of legendOf(id).need) if (!(n in s.party.hp)) { const d = spawns.find((q) => q.legend && !q.lord && q.kind === n); if (d) out.push({ x: d.x, z: d.z, c }); } }
    for (const q of cluesOf(id)) if (!fix(s).found.includes(q.id)) out.push({ x: q.x, z: q.z, c, near: true });
  }
  return out;
}

// ---- 仲間がそろう前の演出。組の子が1体ふえるごとに、遺跡のようすが変わる
const STIR = {
  tenshou: [['遠くの山で、雲がうずをまきはじめた……。', 'むにゃ……。いま、鍵の音が したか……？'], ['雲のうずが、大きくなっていく。だれかが、のびをした！', 'ふあぁ……。あと一本。あと一本そろったら、起きてやるよ……。']],
  houou: [['石の輪の中に、小さな火がともった。', '……ひとつ。だれかが、わたしの鈴を……。'], ['火が、羽の形にゆらめいている。', '……ふたつ。なつかしい、風のにおい……。'], ['輪の中から、しゃらん、と鈴の音がひびく。', '……みっつ。もうすこし、もうすこしです……。'], ['まっ赤な翼の影が、輪いっぱいにひろがった！', '……よっつ。さいごの鈴を、ならしてください。わたしは、ここに います……。']],
  quadra: [['石の歯車が、カチリ、と ひとつ回った。', '……ギ。'], ['歯車のおくで、赤い光が またたいた。', '……封印、二。……ノコリ、二。'], ['石のとびらに、内がわから刀きずが走った！', 'ギギ……。敵ハ、ドコダ……。主ハ……ドコダ……！']],
};
// 組の子 friend が入った時に見せるもの。そろった時や、かかわりのない子なら null
export function stir(s, friend) { const l = LEGENDS.find((q) => q.need.includes(friend)); if (!l || stage(s, l.id) > 2) return null; const n = got(s, l), t = STIR[l.id][n - 1]; return t && { id: l.id, n, need: l.need.length, look: t[0], voice: t[1] }; }

// ---- 宿で見る夢。いちばん近づいている大将から。同じ夢は二度見ない
const DREAM = {
  tenshou: [['……金色の雲の上に、だれかの背中が見える。', 'ぐう……。ぐう……。'], ['……雲の上の背中が、すこしだけ ふりむいた。', 'おまえ……、いい鍵を 持ってるな。'], ['……すぐ目の前に、だれかが あぐらをかいている！', '起きたら、うでだめしだ。わすれるなよ。']],
  houou: [['……まっくらな空に、小さな火がひとつ、とんでいる。', 'しゃらん……。'], ['……火は、大きな鳥の形をしている。あたたかい。', 'こちらですよ……。海の、むこう……。'], ['……五色の羽が、空いっぱいに ひろがった。', 'もうすぐ、会えますね。']],
  quadra: [['……くらやみの中で、歯車の回る音がする。', 'カチ……。カチ……。カチ……。'], ['……赤い一つ目が、こちらを見ている。体が、動かない。', '……オマエハ、敵カ。'], ['……四本の足音が、だんだん近づいてくる！', 'トメテ……クレ……。']],
};
export function dream(s) {
  if (!s.partner) return null; const o = fix(s), l = lords.filter((id) => known(s, id) && stage(s, id) < 3 && !o.dream.includes(`${id}-${stage(s, id)}`)).sort((a, b) => share(s, b) - share(s, a)); if (!l.length) return null;
  const id = l[0], k = stage(s, id); o.dream.push(`${id}-${k}`); return { id, look: DREAM[id][k][0], voice: DREAM[id][k][1] };
}

// ---- 野を歩いている時の気配。kind は画面の見せ方
const SIGN = { tenshou: ['cloud', ['空を、金色の雲が よこぎった！', '金色の雲から、いびきが聞こえた……', '雲の上から、だれかが こちらを見ている！']], houou: ['bird', ['大きな鳥の影が、通りすぎた……', '影から、しゃらん、と鈴の音がした', '火の粉をまいて、巨大な影が とんでいく！']], quadra: ['quake', ['ズズン……。地面の下で、なにかが動いた', '遠くで、赤い光が またたいた……', '赤い一つ目が、こちらを見ている！']] };
export function sign(s, n, isle) { const l = lords.filter((id) => stage(s, id) < 3 && (!isle || id === 'houou')); if (!l.length) return null; const id = l[n % l.length]; return { id, kind: SIGN[id][0], text: SIGN[id][1][stage(s, id)] }; }
export const GONE = { tenshou: '……雲の上に、だれかがいた気がする', houou: '……輪の中に、翼の影が見えた気がする', quadra: '……赤い一つ目が、やみに消えた' };
export const gap = (s) => (lords.some((id) => stage(s, id) === 2) ? 38 : 62);
