// 大将の匂わせ。うわさ・夢・遠くの気配。進み具合で、だんだん濃くなる（画面を持たず、テストからも使う）
import { LEGENDS, legendOf } from './data.js';
import { ruinOf } from './ruins.js';
import { wakes } from './story.js';

// alias=正体がわかるまでの呼び名、part=模型の名前のうしろ、c=地図と文字の色、rim=影のふちの光
export const LORDS = {
  tenshou: { part: 'sky', alias: '雲の上のだれか', c: '#ffc21e', rim: 0xffc21e, eye: 0xffe27a },
  houou: { part: 'sun', alias: '日輪の中のだれか', c: '#ff7a1e', rim: 0xff6a1e, eye: 0xfff0a0 },
  quadra: { part: 'gear', alias: '石のおくのだれか', c: '#ff4a55', rim: 0x3a62e8, eye: 0xff2a3a },
};
export const lords = Object.keys(LORDS);
const got = (s, l) => l.need.filter((k) => k in s.party.hp).length;
// 0=まだ誰もいない 1=集まりはじめた 2=あと1体 3=遺跡で待っている 4=仲間になった
export const stage = (s, id) => { const l = legendOf(id), n = got(s, l); return id in s.party.hp ? 4 : wakes(s, id) ? 3 : n >= l.need.length - 1 ? 2 : n ? 1 : 0; };
export const share = (s, id) => { const l = legendOf(id); return got(s, l) / l.need.length; };
export function fix(s) { const o = (s.omen ??= {}); for (const k of ['told', 'dream']) if (!Array.isArray(o[k])) o[k] = []; delete o.found; if (!Number.isFinite(o.n)) o.n = 0; return o; }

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
// 鍵はそろったが、まだ目をさまさない時
const FULL = { tenshou: '雲居の三本の鍵は、もう そろってる。……あとは、きみの隊が 強くなるのを、待っているみたいだ。', houou: '五色の鍵は、そろったね。日輪の鳥は、きみの隊が 強くなるのを 待っているのかも。', quadra: '四本の鍵が、カタカタ鳴ってる。……まだ 早い、って言っているみたいだ。' };
const LIT = { tenshou: '北の山に、金色の光の柱が！ 雲居の遺跡に、だれかがおりてきたんだ！', houou: '海のむこうに、火の色の柱が立ってる！ 日輪の遺跡だ！', quadra: '北のはてに、赤い柱が……。歯車の遺跡で、なにかが あばれている！' };
// いま聞けるうわさ。npc ごとに、話す大将の順をずらす
export function rumors(s, npc) {
  const i = Object.keys(RUMORS).indexOf(npc); if (i < 0 || !s.partner) return [];
  return lords.map((_, k) => lords[(i + k) % 3]).filter((id) => stage(s, id) < 4).map((id) => { const k = stage(s, id), full = k === 2 && share(s, id) === 1; return { key: `${npc}-${id}-${full ? 'f' : k}`, lord: id, text: k === 3 ? LIT[id] : full ? FULL[id] : RUMORS[npc][id][k] }; });
}
export const fresh = (s, npc) => rumors(s, npc).some((r) => !fix(s).told.includes(r.key));
// 1回の会話で1つ。まだ聞いていないものから
export function rumor(s, npc) { const l = rumors(s, npc), o = fix(s); if (!l.length) return null; const r = l.find((q) => !o.told.includes(q.key)) || l[o.n++ % l.length]; if (!o.told.includes(r.key)) o.told.push(r.key); return r; }
// 聞いたうわさのうち、その大将のいちばん新しいもの
export function heard(s, id) { const k = fix(s).told.filter((q) => q.split('-')[1] === id).at(-1); if (!k) return null; const [npc, , n] = k.split('-'); return n === 'f' ? FULL[id] : RUMORS[npc]?.[id][n] || LIT[id]; }
// その大将の匂わせに、もう気づいているか
export const known = (s, id) => stage(s, id) > 0 || fix(s).told.some((k) => k.split('-')[1] === id);

// ---- 地図の？。気づいた大将の遺跡と、組の子のいる所
export function doubts(s, spawns) {
  const out = [];
  for (const id of lords) {
    const k = stage(s, id), c = LORDS[id].c; if (k > 2) continue;
    if (known(s, id)) { const r = ruinOf(id); out.push({ x: r.x, z: r.z, c, big: true }); for (const n of legendOf(id).need) if (!(n in s.party.hp)) { const d = spawns.find((q) => q.guard && !q.lord && q.kind === n); if (d) out.push({ x: d.x, z: d.z, c }); } }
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
export function stir(s, friend) { const l = LEGENDS.find((q) => q.need.includes(friend)); if (!l || got(s, l) === l.need.length) return null; const n = got(s, l), t = STIR[l.id][n - 1]; return t && { id: l.id, n, need: l.need.length, look: t[0], voice: t[1] }; }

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
