// 里の人の頼みごと。物語とは別の、小さなやくそく。画面を持たず、テストからも使う
import { ITEMS } from './data.js';

// kind: bring=品をとどける / beat=その妖に勝つ / glint=きらきらを拾う / seek=めぐり灯で見つける / seen=名所をめぐる / friend=仲間の数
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
];
const at = (s, id) => (s.req ??= {})[id];                        // { n: 数えた数, done: 受け取ったか }
export const active = (s) => REQUESTS.filter((q) => at(s, q.id) && !at(s, q.id).done);
export const finished = (s) => REQUESTS.filter((q) => at(s, q.id)?.done);
// その人の、いまの頼みごと（1人1つずつ順に）。相棒がいない間は、たのまれない
export const requestOf = (s, npc) => (s.partner ? REQUESTS.find((q) => q.npc === npc && !at(s, q.id)?.done && (!q.after || at(s, q.after)?.done)) : null) || null;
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
