// 里の人の頼みごと。物語とは別の、小さなやくそく。画面を持たず、テストからも使う
import { ITEMS } from './data.js';

// open: たのまれはじめる時期（いちどに たくさんの「！」が出ないように）
// kind: bring=品をとどける / beat=その妖に勝つ / glint=きらきらを拾う / seek=めぐり灯で見つける / pet=広場の仲間をなでる / seen=名所をめぐる / friend=仲間の数
export const REQUESTS = [
  { id: 'mio1', npc: 'mio', name: 'ミオと、りんごあめ', kind: 'bring', item: 'ringo', n: 2, reward: { gold: 40, exp: 10, item: 'kizu', count: 2 }, goal: 'りんごあめを2つ、ミオにとどける',
    ask: ['あのね、りんごあめが食べたいの。', '二つほしいな。ひとつは、広場にあそびに来る妖さんのぶん！'], wait: 'りんごあめ、まだかなあ。道具屋さんにもあるし、野にも落ちてるんだって！', done: ['わあ、りんごあめだ！ ありがとう！', 'はい、これあげる。おうちの薬箱にあったの！'] },
  { id: 'farmer1', npc: 'farmer', name: '粉ぶくろの番', kind: 'beat', foe: 'karebaku', n: 3, reward: { gold: 60, exp: 16, item: 'imo', count: 3 }, goal: 'カレバクに3回勝つ',
    ask: ['カレバクたちが、粉のにおいにつられて来るんだよ。', 'わるい子じゃないんだけどねえ。三びきほど、力くらべで気をそらしておくれ。'], wait: 'カレバクは、風車の東や、橋の向こうの草原にいるよ。', done: ['おかげで、粉ぶくろがぶじだったよ。', '焼きいもをお食べ。あの子たちも、これが大好きなんだ。'] },
  { id: 'guard1', npc: 'guard', name: 'めぐり島の見まわり', kind: 'seen', n: 4, reward: { gold: 80, exp: 20, item: 'kizu', count: 3 }, goal: '名所を4か所みつける',
    ask: ['島の名所を見まわりたいが、おれは門をはなれられん。', 'かわりに四か所ほど見てきてくれないか。前に見た所も数えていい。'], wait: '高い所にのぼると、つぎの名所が見つけやすいぞ。', done: ['ほう、四か所も回ったか。いい足だ。', '見まわりの手当だ。とっておけ。'] },
  { id: 'inn1', npc: 'inn', name: 'みかづき屋の朝ごはん', kind: 'bring', item: 'niboshi', n: 3, reward: { gold: 50, exp: 14, item: 'dango', count: 3 }, goal: 'にぼしせんべいを3つ、ハナエにとどける',
    ask: ['朝ごはんのだしに使う、にぼしせんべいが切れちゃったの。', '三つ、とどけてもらえないかしら。'], wait: 'にぼしせんべいは、海や湖のそばで見つかるわ。道具屋さんにもあるわよ。', done: ['まあ、いいにおい！ これでおいしいだしがとれるわ。', 'よもぎだんごを作ったの。みんなで食べてね。'] },
  { id: 'shop1', npc: 'shop', name: 'ゴンゾの落とし物', kind: 'glint', n: 6, reward: { gold: 120, exp: 14 }, goal: '野のきらきらを6つひろう',
    ask: ['野に、きらきら光る物が落ちてるだろう？ あれは大風で飛んだ荷だ。', '拾った物はやる。六つひろって、どのへんに落ちてたか教えてくれ。'], wait: 'きらきらは、地図に黄色い点で出るぜ。', done: ['なるほど、そんな所まで飛んでたか！', '助かったぜ。こいつは礼だ。'] },
  { id: 'mio2', npc: 'mio', name: 'かくれんぼの妖さん', kind: 'seek', n: 3, after: 'mio1', reward: { gold: 70, exp: 24, item: 'hotaru', count: 1 }, goal: 'めぐり灯で、かくれた妖を3体みつける',
    ask: ['あのね、野にかくれんぼしてる妖さんがいるの。', 'むらさきのもやもやを見たら、「さがす」ってしてみて。三人みつけたら、教えてね！'], wait: 'もやもやの近くだと、ボタンが「さがす」になるよ！', done: ['三人もみつけたの！ すごーい！', 'これ、わたしの宝物。ほたるの光が入ってるの。あげる！'] },
  { id: 'farmer2', npc: 'farmer', name: '夜ふかしコウモリ', kind: 'beat', foe: 'kazekomori', n: 4, after: 'farmer1', reward: { gold: 90, exp: 28, item: 'ringo', count: 3 }, goal: 'カゼコウモリに4回勝つ',
    ask: ['こんどはカゼコウモリが、風車の羽根にぶら下がって回るんだよ。', '目を回して落ちる前に、四ひきほど、遊び相手になってやっておくれ。'], wait: 'カゼコウモリは、近づくと逃げるよ。後ろからそっとね。', done: ['風車がかるくなったよ。みんな、遊びつかれて眠ってるさ。', 'りんごあめを持っておいき。'] },
  { id: 'guard2', npc: 'guard', name: 'にぎやかな輪', kind: 'friend', n: 8, after: 'guard1', reward: { gold: 200, exp: 40, item: 'kizu', count: 5 }, goal: '妖8体と、約束をかわす',
    ask: ['鍵束が、ずいぶん鳴るようになったな。', '八体の妖と約束をかわしためぐり手は、もう長いこといない。おまえなら、なれるかもしれん。'], wait: '好きな食べものをあげると、心が通いやすいそうだ。', done: ['八本の鍵……。いい音だ。', '門番のおれからも、祝わせてくれ。'] },
  // 屋台や広場の人たち（folks.js）
  { id: 'cook1', open: (s) => s.quest.orbs.step >= 2, npc: 'cook', name: 'あまいあめの、ひみつ', kind: 'bring', item: 'dango', n: 3, reward: { gold: 60, exp: 14, item: 'ringo', count: 3 }, goal: 'よもぎだんごを3つ、ゴロウにとどける',
    ask: ['新しいあめを作りたいんだがね。よもぎの香りが、どうしても出ねえんだ。', 'よもぎだんごを三つ、もってきてくれねえか。味見は、あんたの妖たちにたのむよ。'], wait: 'だんごは、道具屋にもあるし、野でも手に入るよ。', done: ['おっ、この香りだ！ ……よし、「よもぎあめ」のできあがりだ。', 'こいつは礼だよ。名物りんごあめ、もっていきな！'] },
  { id: 'florist1', open: (s) => s.quest.orbs.step >= 2, npc: 'florist', name: '花の丘の、ひるね番', kind: 'glint', n: 8, reward: { gold: 90, exp: 18, item: 'kizu', count: 3 }, goal: '野のきらきらを8つひろう',
    ask: ['花のたねが、風で野じゅうに飛んでしまってね。', 'きらきら光っているのが、それだよ。八つひろってもらえると、来年の花だんが いっぱいになるんだ。'], wait: 'きらきらは、日がかわると また光りだすよ。', done: ['ありがとう！ これで、里じゅうに花がさくよ。', 'たねのほかに混ざっていた物は、きみがもっていて。'] },
  { id: 'yuzu1', npc: 'yuzu', name: 'なでなで名人', kind: 'pet', n: 5, reward: { gold: 40, exp: 14, item: 'dango', count: 4 }, goal: '広場の仲間を、5回なでる',
    ask: ['ねえねえ、広場にあそびに来る妖さん、なでたことある？', 'ユズね、五回なでたら「なでなで名人」なの！ あなたも、なってみて！'], wait: '妖さんは、輪っかのまわりで あそんでるよ！', done: ['わあ！ あなたも、なでなで名人だ！', '名人には、これあげる。妖さんと わけっこしてね！'] },
  { id: 'granny1', open: (s) => s.wins >= 4, npc: 'granny', name: 'むかしの、どんぐり', kind: 'beat', foe: 'dongurin', n: 3, reward: { gold: 80, exp: 24, item: 'imo', count: 4 }, goal: 'ドングリンに3回勝つ',
    ask: ['わかいころ、ドングリンと よく力くらべをしたもんさ。', 'もう足がいうことをきかなくてねえ。かわりに三回、相手をしてやっておくれでないかい。'], wait: 'ドングリンは、木のしげった所がすきだよ。', done: ['そうかいそうかい、あの子たちは 元気だったかい。', 'ふふ。なんだか、わたしまで わかがえった気がするよ。'] },
  { id: 'smith1', open: (s) => Object.keys(s.party.hp).length >= 3, npc: 'smith', name: '鍵の音をきかせてくれ', kind: 'friend', n: 6, reward: { gold: 120, exp: 26, item: 'kizu', count: 3 }, goal: '妖6体と、約束をかわす',
    ask: ['鍵ってのはな、一本じゃ鳴らねえ。何本もあつまって、はじめて歌うんだ。', '六本そろった音を、おれにきかせてくれ。鍵屋の、一生のたのみだ。'], wait: '輪にはめた鍵も、しまってある鍵も数えていいぞ。', done: ['……ちりん、ちりん。ああ、いい音だ。', 'おれも、まけてられねえな。これは、耳の保養代だ。'] },
  { id: 'aunt1', open: (s) => !!s.req?.mio2?.done, npc: 'aunt', name: '飛んでいった、せんたく物', kind: 'seek', n: 4, reward: { gold: 100, exp: 28, item: 'ringo', count: 3 }, goal: 'めぐり灯で、かくれた妖を4体みつける',
    ask: ['かくれんぼずきの妖が、せんたく物をかぶって かくれてるみたいなのよ。', 'むらさきのもやを「さがす」で照らして、四体ほど見つけてもらえない？'], wait: 'もやは、野のあちこちにあるわ。近づくと「けはい」がするの。', done: ['あらまあ、うちの人のもも引き！ こんなところに！', '妖さんたちには、新しい布をあげることにするわ。ありがとうね。'] },
  { id: 'carter1', open: (s) => (s.seen || []).length >= 3, npc: 'carter', name: '荷車の、とおり道', kind: 'seen', n: 7, reward: { gold: 150, exp: 32, item: 'niboshi', count: 4 }, goal: '名所を7か所みつける',
    ask: ['荷をはこぶ新しい道を さがしてるんだ。', 'おまえさん、あちこち歩いてるだろう。名所を七か所まわって、道のようすを教えてくれ。'], wait: '前に見つけた名所も、数えていいぜ。', done: ['なるほど、そっちは橋で、こっちは坂か。たすかったぜ！', 'これで、灯台のじいさんにも やさいがとどく。'] },
  { id: 'cook2', open: (s) => s.quest.nushi.step >= 2, npc: 'cook', name: '氷あめの、つくりかた', kind: 'beat', foe: 'kakiguma', n: 3, after: 'cook1', reward: { gold: 110, exp: 30, item: 'ringo', count: 4 }, goal: 'カキグマに3回勝つ',
    ask: ['つぎは「氷あめ」だ。カキグマの雪みたいに、ふわっと つめたいやつを作りてえ。', '三回ほど力くらべをして、雪のふらせかたを見てきてくれ！'], wait: 'カキグマは、川をこえて塔へ行く道の あたりにいるぜ。', done: ['ほうほう、頭の上から ふらせるのか。……よし、わかった！', '里の夏は、これで決まりだな！'] },
];
const at = (s, id) => (s.req ??= {})[id];                        // { n: 数えた数, done: 受け取ったか }
export const active = (s) => REQUESTS.filter((q) => at(s, q.id) && !at(s, q.id).done);
export const finished = (s) => REQUESTS.filter((q) => at(s, q.id)?.done);
// その人の、いまの頼みごと（1人1つずつ順に）。相棒がいない間は、たのまれない
export const requestOf = (s, npc) => (s.partner ? REQUESTS.find((q) => q.npc === npc && !at(s, q.id)?.done && (!q.after || at(s, q.after)?.done) && (!q.open || at(s, q.id) || q.open(s))) : null) || null;
export function progress(s, q) {
  const n = q.kind === 'bring' ? s.items[q.item] || 0 : q.kind === 'seen' ? (s.seen || []).length : q.kind === 'friend' ? Object.keys(s.party.hp).length : at(s, q.id)?.n || 0;
  return Math.min(q.n, n);
}
// new=たのみたい / wait=とちゅう / done=わたせる / null=なし
export const stateOf = (s, npc) => { const q = requestOf(s, npc); return !q ? null : !at(s, q.id) ? 'new' : progress(s, q) >= q.n ? 'done' : 'wait'; };
export function take(s, id) { const q = REQUESTS.find((r) => r.id === id); if (!q || requestOf(s, q.npc) !== q || at(s, id)) return { ok: false }; s.req[id] = { n: 0, done: false }; return { ok: true, msg: `「${q.name}」を引き受けた！` }; }
// できごとを数える。進んだものを返す
export function tally(s, kind, key) {
  const out = [];
  for (const q of active(s)) if (q.kind === kind && (kind !== 'beat' || q.foe === key) && at(s, q.id).n < q.n) { at(s, q.id).n++; out.push(q); }
  return out;
}
// 報酬は一度きり。done を先に立ててから渡す
export function deliver(s, id, add, gain) {
  const q = REQUESTS.find((r) => r.id === id), a = q && at(s, id); if (!a || a.done || progress(s, q) < q.n) return { ok: false };
  a.done = true; if (q.kind === 'bring') add(s, q.item, -q.n);
  const r = q.reward; s.gold += r.gold; if (r.item) add(s, r.item, r.count);
  return { ok: true, up: gain(s, r.exp), msg: `${r.gold}ゴールド${r.item ? `と「${ITEMS[r.item].name}」${r.count > 1 ? `${r.count}つ` : ''}` : ''}をもらった！` };
}
