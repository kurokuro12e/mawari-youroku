// 物語の進み方。章・場面・ライバルとの勝負・ごほうび（画面には触らない）。全体のあらすじは docs/story.md
// 場面は順番に1つずつ。s.story.last = さいごに おえた場面。セーブに無ければ、いまの進み具合から決める
import { LEGENDS, NPCS, NUSHI, SPAWNS, UNITS, legendOf } from './data.js';
import { teamLv, add, gainExp } from './rules.js';
import { at } from './tower.js';
import { ruinOf } from './ruins.js';

// 主人公は2人から選ぶ。選ばなかったほうがライバルになる
export const CAST = {
  boy: { model: 'hero', name: 'カナメ', me: 'おれ', label: '男の子', key: '#2f9a90' },
  girl: { model: 'heroine', name: 'ツムギ', me: 'わたし', label: '女の子', key: '#e8455c' },
};
export const lookOf = (s) => (s.look === 'girl' ? 'girl' : 'boy'), rivalOf = (s) => CAST[lookOf(s) === 'girl' ? 'boy' : 'girl'];

export const CHAPTERS = [
  { n: 1, title: '大風と六つの鍵' }, { n: 2, title: 'さびた鍵' }, { n: 3, title: '五彩の島の、朝の歌' }, { n: 4, title: '歯車は、ねむらない' }, { n: 5, title: '塔のてっぺんの約束' }, { n: 6, title: 'ワスレナイデ' }, { n: 7, title: 'カギキングの里' },
];
const NUM = '一二三四五六'; export const chapterName = (n) => (n > 6 ? 'そのあとの物語' : `第${NUM[n - 1]}章`);

const has = (s, k) => k in s.party.hp, orbs = (s) => s.quest.orbs, nushi = (s) => s.quest.nushi.step;
const need = (i) => LEGENDS[i].need, all = (i) => (s) => need(i).every((k) => has(s, k)), left = (i) => (s) => SPAWNS.filter((d) => d.guard && !d.lord && need(i).includes(d.kind) && !has(s, d.kind));
const count = (s, i) => need(i).filter((k) => has(s, k)).length;
export const beat = (s, id) => has(s, id) || (s.party.met[id] || 0) > 0;
const man = (id) => NPCS.filter((n) => n.id === id), ruin = (id) => () => [ruinOf(id)];

// 大将が目をさます隊のレベルと、鍵をわたしてくれる隊のレベル。レジェンドは、章・組・強さ・勝負をへて、やっと仲間になる
export const WAKE = { tenshou: 13, houou: 19, quadra: 26 }, TRUST = { tenshou: 18, houou: 26, quadra: 34 };

/* 場面の種類
   when  … ok になったら、だまって次へ
   auto  … ok になったら、その場で lines を見せて次へ
   talk  … who に話しかけると lines
   go    … 場所へ行くと lines
   rival … 場所でライバルが待っている。lines → 勝負（foes, lv〜lv+room）→ 勝てば win、次へ
   wake  … ok になったら、大将 lord の遺跡がめざめる
   boss  … 場所へ行くと lines → 決戦（kind）→ 勝てば win、次へ
   lines は「だれ|せりふ」。r=ライバル、空=地の文。{r} ライバルの名前、{me} 自分のよび方、{you} 主人公の名前 */
export const STEPS = [
  // ---- 第一章
  { id: 'c1-a', ch: 1, kind: 'when', ok: (s) => orbs(s).step >= 2 || orbs(s).got.length >= 1 },
  { id: 'r1', ch: 1, kind: 'rival', x: 3.2, z: -26, goal: '門の先で待つ子に、会ってみる', gone: (s) => nushi(s) >= 1, foes: ['kagitcho'], lv: 2, room: 2, gold: 60, exp: 15, gift: ['kizu', 2],
    lines: ['r|あっ、いた！ きみが、もうひとりの「めぐり手」？', 'r|{me}は {r}。同じ日に、同じ鍵の輪をもらったんだ。長老、輪を2つも かくしてたんだよ。', 'r|もう赤い玉を見つけたの？ ……先をこされた！ くやしい！', 'r|ねえ、勝負しよう。どっちの約束が強いか、いま、ここで！'],
    again: ['r|さっきのつづき、やる？ {me}は、いつでもいいよ！'],
    win: ['r|ま、負けた……！ いまのは、カギッチョが あくびしてたから！', 'r|きみの名前、おぼえたよ。{you}、だね。', 'r|つぎに会うのは、北の塔。先についたほうが えらいんだからね！'] },
  { id: 'c1-b', ch: 1, kind: 'when', ok: (s) => nushi(s) >= 1 },
  { id: 'r2', ch: 1, kind: 'rival', x: 6.6, z: -76.6, block: true, goal: '六灯の塔へむかう', gone: (s) => nushi(s) >= 2, foes: ['kagitcho', 'kazekomori'], lv: 5, room: 3, gold: 120, exp: 30, gift: ['dango', 2],
    lines: ['r|おそい！ ……って言いたいけど、{me}も いま来たところ。', 'r|ヌシは、この塔のてっぺん。せまい階段だから、のぼれるのは ひと組だけだ。', 'r|どっちが行くか、勝負で決めよう！'],
    again: ['r|まだ、塔はゆずれない。もう一回だ！'],
    win: ['r|……わかった。行ってきて。', 'r|{me}は、ふもとの人たちを 風から守ってる。ここは、まかせて。', 'r|でも、ぜったい帰ってきてよ。勝ちにげは、ゆるさないから！'] },
  { id: 'c1-c', ch: 1, kind: 'when', ok: (s) => nushi(s) >= 2 },
  { id: 'c1-end', ch: 1, kind: 'auto', ok: () => true, end: 1, next: '黒い鍵の さびは、もう 広がりはじめていた。',
    lines: ['|ヌシがはきだした風の中から、なにかが ころがり落ちた。', '|さびだらけの、黒い鍵。……持ち主の名前が、けずれて消えている。', `${NUSHI.name}|それが、のどに つかえてたんだ。だれの鍵か、だって？`, `${NUSHI.name}|……おかしいな。思いだせない。とても だいじな名前だった気が するのに。`] },
  // ---- 第二章
  { id: 'c2-a', ch: 2, kind: 'talk', who: 'elder', goal: '長老トウジに、黒い鍵を見せる', gold: 100,
    lines: ['elder|こ、これは……「さび鍵」じゃ。', 'elder|妖との約束を わすれると、鍵は さびて、名前が消える。……しかも、さびは うつるのじゃ。', 'elder|北の名所の主たちも、ちかごろ 気が立っておるという。剛牙、スイリュウ、レンゲソウ。', 'elder|力をしめし、三体と鍵をかわすのじゃ。約束が ふえれば、さびは おそくなる。', 'elder|{r}も、鍵を見るなり とびだして行ったぞい。ふだんとは ちがう顔を しておった。'] },
  { id: 'r3', ch: 2, kind: 'rival', x: -16, z: -40, goal: 'そよぎ野で、{r}に話を聞く', foes: ['kagitcho', 'kazekomori', 'kozenigani'], lv: 9, room: 3, gold: 250, exp: 120, gift: ['kizu', 4],
    first: ['r|きみが、大風のヌシをしずめた「めぐり手」？ {me}は {r}。同じ日に、同じ輪をもらったんだ。'],
    lines: ['r|さび鍵のこと、聞いたよ。ばあちゃんの蔵にも、同じのが あったんだ。', 'r|だれの鍵か聞いたら、ばあちゃん、泣いてた。……なのに「なんで泣いたか、思いだせない」って。', 'r|だから、{me}が さびの元をつきとめる。きみより先に！', 'r|その前に、どれだけ強くなったか 見せてもらうよ！'],
    again: ['r|まだ終わってない。鍵は、折れるまでは 鍵なんだ！'],
    win: ['r|つよい……。その子たち、きみのことが ほんとに好きなんだね。', 'r|ばあちゃんの日記に、「さびの元は、雲の上が知る」って書いてあった。北の山の、雲居の遺跡だと思う。', 'r|三体の主の鍵が、とびらを開けるんだって。……教えたのは、おあいこにするためだからね！'] },
  { id: 'c2-b', ch: 2, kind: 'when', ok: all(0), stars: left(0), goal: (s) => `三体の主に勝って、鍵をかわす ${count(s, 0)}／3` },
  { id: 'c2-c', ch: 2, kind: 'wake', lord: 'tenshou', ok: (s) => teamLv(s) >= WAKE.tenshou || beat(s, 'tenshou'), goal: (s) => `仲間をレベル${WAKE.tenshou}くらいまで育てて、雲居の遺跡にそなえる` },
  { id: 'c2-d', ch: 2, kind: 'when', ok: (s) => beat(s, 'tenshou'), stars: ruin('tenshou'), goal: '雲居の遺跡で、天の大将に力をしめす' },
  { id: 'c2-end', ch: 2, kind: 'auto', ok: () => true, end: 2, exp: 200, next: 'そのころ、海のむこうの島で、朝の歌が止まった。',
    lines: ['tenshou|……いい目だ。ずうっと前の、あいつに そっくりだぜ。', 'tenshou|あいつって？ 「カギキング」さ。すべての妖と約束をかわした、いちばん さいしょの めぐり手だ。', 'tenshou|あいつは さいごに、でっかい扉を閉めた。中に なにを閉じこめたのか……ちぇっ、オレも思いだせねえ。', 'tenshou|日輪の鳥なら、その鍵の名前を てらせるかもな。海をこえた、五彩の島だ。'] },
  // ---- 第三章
  { id: 'c3-a', ch: 3, kind: 'talk', who: 'guard', goal: '門番ダイゴに、海のむこうの話を聞く', gold: 200,
    lines: ['guard|海のむこうを見たか。五彩の島から、毎朝きこえた歌が、三日前から聞こえん。', 'guard|島の五色の鳥が、歌い方を わすれたらしい。……さびが、海をこえたんだ。', 'guard|里の南の船着き場から、渡し舟が出る。船頭には、話をつけておいた。', 'guard|{r}なら、けさの舟で もう行ったぞ。'] },
  { id: 'r4', ch: 3, kind: 'rival', x: 1002.6, z: 47, goal: '南の船着き場から、五彩の島へわたる', foes: ['kagitcho', 'kazekomori2', 'kozenigani'], lv: 14, room: 4, gold: 400, exp: 260, gift: ['dango', 5],
    lines: ['r|来たね。……しずかでしょ、この島。鳥たちが、朝の歌をわすれちゃったんだ。', 'r|五羽ぜんぶと約束をかわせば、日輪の鳥が よみがえるって。きみなら、できるよ。', 'r|……ねえ。カギッチョが さっき、{me}の名前を まちがえたんだ。', 'r|気のせい、だよね。……うん、勝負しよう。体を動かせば、わすれる！'],
    again: ['r|もう一回。こんどは、よそ見しない！'],
    win: ['r|あはは、やっぱり強いや。……カギッチョ、だいじょうぶ？', 'カギッチョ|カギ……？ カギッ、カギッ。', 'r|……ほら、元気だよ。{me}は、先に里へ帰ってる。鳥たちのこと、おねがいね。'] },
  { id: 'c3-b', ch: 3, kind: 'when', ok: all(1), stars: left(1), goal: (s) => `五色の鳥と、鍵をかわす ${count(s, 1)}／5` },
  { id: 'c3-c', ch: 3, kind: 'wake', lord: 'houou', ok: (s) => teamLv(s) >= WAKE.houou || beat(s, 'houou'), goal: (s) => `仲間をレベル${WAKE.houou}くらいまで育てて、日輪の遺跡にそなえる` },
  { id: 'c3-d', ch: 3, kind: 'when', ok: (s) => beat(s, 'houou'), stars: ruin('houou'), goal: '日輪の遺跡で、夜明けの大将に会う' },
  { id: 'c3-end', ch: 3, kind: 'auto', ok: () => true, end: 3, exp: 300, next: '里にもどると、{r}のすがたは、どこにも なかった。',
    lines: ['houou|その黒い鍵を、火にかざしてごらんなさい。……ほら、文字が ひとつだけ うかびます。', '|さびの下から、「ワ」の一文字が 光った。', 'houou|これは、カギキングの いちばん さいしょの友だちの鍵。王は「ずっと いっしょだ」と約束しました。', 'houou|けれど、人の命は みじかい。……王は、友だちを のこして いなくなったのです。', 'houou|ひとり のこされた子は、いまも 扉のむこうで、約束を まっています。'] },
  // ---- 第四章
  { id: 'c4-a', ch: 4, kind: 'talk', who: 'inn', goal: 'おかみハナエに、{r}のことを聞く', gold: 300,
    lines: ['inn|ああ、よかった！ {r}がね、朝になったら いなかったの。ふとんも、つめたいままで。', 'inn|ゆうべ、へやから声がしたのよ。「{me}だよ、{r}だよ」って、なんども、なんども。', 'inn|……カギッチョちゃんがね、{r}のことを、すっかり わすれてしまったみたい。', '|つくえの上に、書きおきが あった。', '|「わすれることを、切りすてる刀がある。歯車の遺跡へ 行く。さがさないで」'] },
  { id: 'c4-b', ch: 4, kind: 'when', ok: all(2), stars: left(2), goal: (s) => `遺跡を守る からくり四機と、鍵をかわす ${count(s, 2)}／4` },
  { id: 'c4-c', ch: 4, kind: 'when', ok: (s) => teamLv(s) >= WAKE.quadra || beat(s, 'quadra'), goal: (s) => `仲間をレベル${WAKE.quadra}くらいまで育てて、歯車の遺跡にそなえる` },
  { id: 'r5', ch: 4, kind: 'rival', x: 13.5, z: -133, goal: '歯車の遺跡の前で、{r}を止める', foes: ['kazekomori2', 'kakiguma2', 'kozenigani'], lv: 21, room: 5, gold: 700, exp: 420, gift: ['dango', 8],
    lines: ['r|……来ないでって、書いたのに。', 'r|この奥の「クアドラ」は、切れない物は ないんだって。さびも、わすれることも、きっと切れる。', 'r|カギッチョに、もういちど {me}の名前を 呼んでほしいんだ。それだけなんだ！', 'r|止めるなら、きみでも 本気でいく！'],
    again: ['r|……まだだ。まだ、あきらめない！'],
    win: ['r|どうして……。どうして、きみには 勝てないの。', 'r|{me}は、カギッチョしか しんじてなかった。ほかの子の声を、ちゃんと聞いてなかった。……だから、かな。', '|ゴゴゴゴ……！ 遺跡のおくで、なにかが 目をさました！', 'r|うそ、まだ なにも していないのに……！ {you}、あぶない、下がって！'] },
  { id: 'c4-d', ch: 4, kind: 'wake', lord: 'quadra', ok: () => true },
  { id: 'c4-e', ch: 4, kind: 'when', ok: (s) => beat(s, 'quadra'), stars: ruin('quadra'), goal: '歯車の遺跡で、暴走するクアドラを止める' },
  { id: 'c4-end', ch: 4, kind: 'auto', ok: () => true, end: 4, exp: 500, next: 'その夜、六灯の塔の灯りが、ひとつずつ 消えていった。',
    lines: ['quadra|……主命、思イ出シタ。「扉ヲ、守レ」。', 'quadra|扉ノ中ニ 在ルノハ、敵デハ ナイ。王ノ、友ダチダ。', 'quadra|サビハ、ソノ者ノ ナミダ。……切ッテモ、止マラヌ。', '|気がつくと、{r}のすがたが ない。ふところに しまった黒い鍵も、なくなっていた。', 'quadra|急ゲ。鍵ヲ 持ツ者ガ、塔ヘ 向カッタ。'] },
  // ---- 第五章
  { id: 'c5-a', ch: 5, kind: 'talk', who: 'elder', goal: '長老トウジに、さいごの扉のことを聞く', gold: 500,
    lines: ['elder|……とうとう、話す時が来たか。「さいごの扉」は、六灯の塔の、てっぺんの空にある。', 'elder|六つ輪も、六つの灯りも、もとは扉を閉じておくための錠前じゃった。この里は、錠前の番をする里なのじゃ。', 'elder|じゃが、なぜ閉じたのかは、だれも おぼえておらん。……わしらは、わすれた事さえ、わすれておった。', 'elder|{r}を ひとりにしてはならん。さあ、行くのじゃ！'] },
  { id: 'r6', ch: 5, kind: 'rival', ...at(4, 0, -1.5), roof: true, goal: '六灯の塔のてっぺんで、{r}を止める', foes: ['kazekomori2', 'kakiguma2', 'denchi2'], lv: 25, room: 6, gold: 1000, exp: 600, gift: ['dango', 10],
    lines: ['r|……来ると思ってた。きみは、いつも来るから。', 'r|この鍵で扉をあければ、みんなが わすれた物が、ぜんぶ もどる。カギッチョも、ばあちゃんも！', 'r|じゃまするなら……{me}の ぜんぶで、止めてみせる！'],
    again: ['r|……立つんだね。{me}も、まだ立てる！'],
    win: ['r|……わかってたんだ。ひとりで開けちゃ いけないって。', 'r|きみのまわりには、いつも だれかがいる。{me}は、ずっと それが うらやましかった。', 'r|……ごめん。鍵、返すよ。', '|その時、黒い鍵が ひとりでに うかびあがり、空の一点に すいこまれた！', '|ガチャリ――。', 'r|空が、ひらいていく……！'] },
  { id: 'c5-end', ch: 5, kind: 'auto', ok: () => true, end: 5, exp: 500, next: '里のだれもが、きみの名前を わすれていた。',
    lines: ['|空いっぱいの 大きな扉。そのすきまから、黒い風が ふきだした。', '？？？|ワ……ス……レ……ナ……イ……デ……', '|黒い風は、里のほうへ ながれていく。'] },
  // ---- 第六章
  { id: 'c6-a', ch: 6, kind: 'talk', who: 'mio', goal: '里のようすを、たしかめる',
    lines: ['mio|……？ こんにちは！ はじめまして！ わたし、ミオ！', 'mio|おなまえ、なあに？ ……ふしぎ。はじめて会ったのに、なみだが出てくるの。', 'mio|これ、あげる。ポケットに入ってた、赤い玉のかけら。だれかに、ありがとうって言いたくて、とっておいたの。', '|里のだれも、{you}のことを おぼえていなかった。'], gift: ['dango', 5] },
  { id: 'c6-b', ch: 6, kind: 'meet', x: 1.8, z: 7.2, goal: '六つ輪の前の、{r}と話す',
    lines: ['r|{you}！ ……よかった。{me}は、きみを おぼえてる。', 'r|負けた回数、ぜんぶ 数えてたから。わすれたくても、わすれられないよ。', 'r|黒い風のもとは、扉の中の「ワスレ」。あれも、わすれられた妖なんだ。', 'r|三つの遺跡の大将に、灯りをわけてもらおう。その灯りが あれば、扉のおくまで 声が とどくはず。', 'r|{me}は、里のみんなの そばにいる。なんども、なんども、自己紹介するよ！'] },
  { id: 'c6-c', ch: 6, kind: 'go', near: 'tenshou', goal: '雲居の遺跡で、灯りをわけてもらう（1／3）', exp: 300, heal: true,
    lines: ['tenshou|よう。……へっ、わすれるもんかよ。あれだけ なぐりあった相手をな。', 'tenshou|オレの灯りを持ってけ。五百年ねてた分、元気だけは あまってるぜ！', '|金の灯りが、輪にともった。'] },
  { id: 'c6-d', ch: 6, kind: 'go', near: 'houou', goal: '日輪の遺跡で、灯りをわけてもらう（2／3）', exp: 300, heal: true,
    lines: ['houou|あなたの名は、五羽の歌に きざみました。だから、消えません。', 'houou|王の友の、ほんとうの名を 呼んであげて。……ワスレは、名前では ないのです。', '|朱の灯りが、輪にともった。'] },
  { id: 'c6-e', ch: 6, kind: 'go', near: 'quadra', goal: '歯車の遺跡で、灯りをわけてもらう（3／3）', exp: 300, heal: true,
    lines: ['quadra|記録、消去不能。オマエノ名ハ、鋼ニ ホッタ。', 'quadra|扉ヲ 守ル役目ハ、オワリダ。……行ケ。友ダチヲ、出シテヤレ。', '|青い灯りが、輪にともった。三つの灯りが、ひとつの声に なっていく。'] },
  { id: 'r7', ch: 6, kind: 'rival', x: 6.6, z: -76.6, goal: '六灯の塔のふもとで、{r}と合流する', foes: ['kagitcho', 'kazekomori2', 'kakiguma2'], lv: 29, room: 6, gold: 1200, exp: 700, gift: ['kizu', 10],
    lines: ['r|待ってた。……ねえ、さいごの前に、ひとつだけ おねがい。', 'r|勝負して。カギッチョが、「やる」って言うんだ。{me}の名前は まだ思いだせないのに、きみとの勝負は おぼえてる。', 'r|かなしい勝負じゃなくて、いちばん はじめみたいな、たのしいやつ！'],
    again: ['r|あはは、もう一回！ まだまだ、いけるよ！'],
    win: ['カギッチョ|カギ……カギッ！ ……{r}！ {r}、カギッ！！', 'r|……いま、{me}の名前……！', 'r|そっか。わすれても、なくなったわけじゃ ないんだ。いっしょに笑ったら、また出てくるんだ。', 'r|行こう、{you}。扉の中の子にも、教えてあげなくちゃ！'] },
  { id: 'c6-f', ch: 6, kind: 'boss', ...at(4, 0, -1.5), roof: true, boss: 'wasure', goal: '塔のてっぺんで、扉の中のワスレに会う', gold: 3000, exp: 1000,
    lines: ['|空の扉が、大きく ひらいている。', 'ワスレ|……ダレ。……ダレモ、ワタシヲ、オボエテ イナイ。', 'ワスレ|ナラ、ミンナ、ワスレテ シマエ。……ワタシモ、アノヒトノ カオヲ、モウ、オモイダセナイ……！', 'r|{you}、声をとどけて！ 里のみんなは、{me}と カギッチョが 守る！'],
    again: ['ワスレ|……マダ、イタノ。……ドウシテ、カエッテ クルノ。'],
    win: ['|三つの灯りが重なり、黒い鍵の さびが、はらはらと落ちていく。', '|さびの下から、名前が あらわれた。――「ワスレナ」。', 'ワスレナ|……ああ。それ、わたしの名前。あのひとが、つけてくれたの。「わすれないよ」って。', 'ワスレナ|あのひとは、わたしが かなしみで 里をのみこまないように、扉をしめたのね。……まもって、くれてたんだ。', '|{you}は、ワスレナの鍵を 輪に通した。', 'ワスレナ|……あたたかい。もう、ひとりじゃ、ないのね。'] },
  { id: 'c6-end', ch: 6, kind: 'auto', ok: () => true, end: 6, clear: true,
    lines: ['|黒い風がやみ、六つの灯りが、いっせいに ともった。', 'mio|あっ！ {you}！ おかえりなさい！！', 'elder|おお、思いだしたとも。わしらの、だいじな めぐり手じゃ。', 'elder|いちばん多く約束をかわし、いちばん約束を わすれない者。……それを、この里では「カギキング」と呼ぶのじゃ。', 'r|おめでとう、カギキング。……でもね。', 'r|負けっぱなしは、{me}の約束に ないんだ。つぎは、勝つからね！'] },
  // ---- そのあと
];
const LAST = STEPS.length - 1, IDX = Object.fromEntries(STEPS.map((q, i) => [q.id, i]));
export const wins = (s) => s.story?.won || 0;
export function fix(s) {
  const o = (s.story ??= { last: nushi(s) >= 2 ? 'c1-end' : null, won: 0, lost: 0 });
  if (o.last !== null && !(o.last in IDX)) o.last = nushi(s) >= 2 ? 'c1-end' : null; for (const k of ['won', 'lost']) if (!Number.isFinite(o[k])) o[k] = 0;
  return o;
}
const index = (s) => { const l = s.story ? s.story.last : nushi(s) >= 2 ? 'c1-end' : null; return l === null || !(l in IDX) ? 0 : IDX[l] + 1; };
export const current = (s) => STEPS[index(s)] || null;
export const chapter = (s) => current(s)?.ch ?? 7;
export const cleared = (s) => index(s) > LAST;
// だまって進む場面を、すすめる。変わったら true
export function settle(s) {
  let on = false; fix(s);
  for (let q; (q = current(s)) && ((q.kind === 'when' && q.ok(s)) || q.gone?.(s)); on = true) s.story.last = q.id;
  return on;
}
// 場面をおえる。ごほうびは、進む時に一度だけ
export function finish(s, id) {
  const q = current(s); if (!q || q.id !== id) return { ok: false };
  fix(s); s.story.last = q.id; if (q.kind === 'rival') s.story.won++; if (q.gold) s.gold += q.gold; if (q.gift) add(s, ...q.gift); if (q.clear) s.story.clear = true;
  const up = q.exp ? gainExp(s, q.exp) : []; settle(s); return { ok: true, up, gold: q.gold || 0, gift: q.gift || null, exp: q.exp || 0 };
}
const fill = (s, t) => { const r = rivalOf(s); return t.replaceAll('{r}', r.name).replaceAll('{me}', r.me).replaceAll('{you}', s.name || 'きみ'); };
const NAMES = Object.fromEntries(NPCS.map((n) => [n.id, n.name]));
export const read = (s, lines = []) => lines.map((l) => { const i = l.indexOf('|'), w = l.slice(0, i); return [w === 'r' ? rivalOf(s).name : NAMES[w] || UNITS[w]?.name || w, fill(s, l.slice(i + 1))]; });
export const intro = (s, q) => read(s, q.seen ? q.again : s.story?.met === q.id ? q.again || q.lines : [...(q.first && !wins(s) ? q.first : []), ...q.lines]);
// いまの目的と、地図の星。null なら、第一章のもとの決まりを使う
export function goal(s) { const q = current(s); if (!q) return nushi(s) >= 2 ? `${rivalOf(s).name}と、また勝負する` : null; const g = typeof q.goal === 'function' ? q.goal(s) : q.goal; return g ? fill(s, g) : null; }
export function stars(s) {
  const q = current(s); if (!q) return []; if (q.stars) return q.stars(s); if (q.who) return man(q.who); if (q.near) return ruin(q.near)(); return q.x === undefined ? [] : [{ x: q.x, z: q.z }];
}
// いまライバルが立っている所。物語のあとは、里の広場にいる
export const HOME = { x: 1.8, z: 7.2 };
export function stand(s) { const q = current(s); if (!q) return { ...HOME, step: null }; return q.kind === 'rival' || q.kind === 'meet' ? { x: q.x, z: q.z, step: q } : null; }
export const levelOf = (s, q) => Math.max(q.lv, Math.min(teamLv(s) - 1, q.lv + q.room));
// 物語のあとの、いつでもできる勝負。隊に合わせて強くなる
export const again = (s) => ({ id: 'free', foes: ['kagitcho', 'kazekomori2', 'denchi2'], lv: Math.max(30, teamLv(s)), room: 0 });
export const blocks = (s) => { const q = current(s); return !!q?.block; };      // 塔の入り口に、ライバルが立っている
export const roof = (s) => !!current(s)?.roof;                                   // 頂上で、物語の場面が待っている（ヌシは席をはずす）
export const forgot = (s) => chapter(s) === 6 && index(s) > IDX['c6-a'];          // 里の人が、主人公をわすれている

// ---- 段階を踏んで、仲間になる
const group = (id) => LEGENDS.findIndex((l) => l.id === id || l.need.includes(id));
// ランクAの主が鍵をかわしてくれるのは、その章に入ってから
export const opens = (s, id) => chapter(s) >= group(id) + 2;
export const wakes = (s, id) => { const l = legendOf(id), i = group(id); return l.need.every((k) => has(s, k)) && (beat(s, id) || !!s.fought?.[id] || chapter(s) > i + 2 || index(s) > IDX[['c2-c', 'c3-c', 'c4-d'][i]]); };
// レジェンドが鍵をわたすのは、物語で力をしめしたあと、隊がじゅうぶん育ってから
export const trusts = (s, id) => chapter(s) > group(id) + 2 && teamLv(s) >= TRUST[id];
export const canSail = (s) => chapter(s) >= 3 || LEGENDS[1].need.some((k) => has(s, k));
export function why(s, id) {                                     // まだ仲間にならない わけ
  const l = legendOf(id); if (l.id !== id) return opens(s, id) ? null : 'まだ、鍵をかわす時ではないようだ。物語が進めば、心をひらいてくれるだろう。';
  return trusts(s, id) ? null : teamLv(s) >= TRUST[id] ? '力は、みとめてくれた。……もういちど会いに来れば、心をひらいてくれるかもしれない。' : `力は、みとめてくれた。だが、レジェンドの鍵は重い。隊がレベル${TRUST[id]}になったら、また来よう。`;
}

// ---- 里の人の、章ごとのひとこと
const CHAT = {
  2: { mio: '長老さま、むずかしい顔してたの。黒い鍵って、こわいもの？', guard: '北の主たちが、やけに ほえている。……さびのせいか。', farmer: 'うちの風車の鍵も、すこし さびてきてねえ。だれにもらった鍵だったかねえ。', inn: '宿帳の名前が、一行だけ 読めなくなってるの。だれが泊まったのかしら。', shop: 'さび落としは、置いてねえよ。……あれば、おれが使いたいくらいだ。', elder: '三体の主と鍵をかわすのじゃ。力をしめせば、きっと こたえてくれる。' },
  3: { mio: '朝の歌、きこえないの。鳥さん、かぜ ひいちゃったのかな。', guard: '渡し舟は、里の南から出る。……島を、たのんだ。', farmer: '朝の歌がないと、パンがふくらまなくてねえ。', inn: '歌で目をさます お客さまばかりだったの。みんな、ねぼうよ。', shop: '島へ行くなら、くすりを多めにな。鳥は、速いぜ。', elder: '五色の鳥は、あかつきの歌い手。歌が消えれば、夜が長くなる……。' },
  4: { mio: 'カギッチョちゃん、わたしのことも、わすれちゃったのかな……。', guard: '{r}は、北へ走っていった。声をかけたが、ふりむきもしなかった。', farmer: 'あの子、いつも ここで パンを食べてたんだよ。……いつもの席、あけてあるからね。', inn: 'ふとん、ほしておいたわ。{r}が帰ってきたら、すぐ ねられるように。', shop: '{r}に、つけで 刀のさやを売っちまった。……止めりゃ、よかったぜ。', elder: 'からくりは、扉の番人。力ずくでは、さびは とれん……。' },
  5: { mio: 'お空に、ひびが入ってるよ……。', guard: '塔の灯りが、ひとつずつ 消えていく。急げ！', farmer: '風車が、止まったよ。風が、息をひそめてるんだねえ。', inn: '{r}を、つれて帰ってきてね。ごはん、ふたり分 つくっておくから。', shop: '代金はいい。持てるだけ、持っていけ。……と言いたいが、半分は はらえ。', elder: 'てっぺんじゃ。{r}を、ひとりにしては ならん！' },
  7: { mio: 'カギキング！ カギキング！ ……えへへ、呼んでみたかったの！', guard: '門は、いつでも開けておく。きみの帰る里だからな。', farmer: 'さびが とれたら、思いだしたよ。風車の鍵は、死んだ じいさんが くれたんだった。', inn: '宿帳の名前、読めるようになったの。……「ワスレナ」ですって。', shop: 'カギキング割引？ ……ねえよ。まあ、茶くらいは出す。', elder: '約束は、ふえるほど重い。じゃが、おぬしの輪は 軽やかに鳴るのう。' },
};
const LOST = { elder: ['はて……どなたじゃったかの。見事な鍵の輪じゃ。旅のお方かの？', 'なぜじゃろう。おぬしに、だいじな事を たのんだ気がするのじゃが……。'], mio: ['こんにちは！ はじめまして！ わたし、ミオ！', '……あれ？ さっきも、言った？'], guard: ['止まれ。見ない顔だな。', '……いや、通れ。なぜか、おまえは だいじょうぶな気がする。'], farmer: ['はじめまして、だよねえ？ でも、あんたの好きな焼きぐあいは、手が おぼえてるんだよ。'], inn: ['いらっしゃいませ。はじめての お客さまね。……あら、おふとんが、もう しいてある。'], shop: ['いらっしゃい。一見さんかい？ ……変だな。つけの帳面に、知らねえ名前がある。'] };
export function chat(s, id) { if (forgot(s)) return LOST[id] || null; const t = CHAT[chapter(s)]?.[id]; return t ? [fill(s, t)] : null; }
// これまでの あらすじ（メニューの やくそく）
export const SUM = ['', '六つ輪の玉をあつめ、塔のてっぺんで 大風のヌシをしずめた。ヌシののどから、名前の消えた黒い鍵が 出てきた。', '三体の主と鍵をかわし、雲居の遺跡で、いちばん さいしょの めぐり手「カギキング」の話を聞いた。', '五色の鳥の歌をとりもどし、黒い鍵が、王の さいしょの友だちの鍵だと わかった。', 'カギッチョに わすれられた{r}を追い、暴走するクアドラを止めた。黒い鍵は、{r}が持ちさった。', '塔のてっぺんで{r}を止めたが、さいごの扉が ひらき、里のみんなは {you}を わすれてしまった。', '王の友だち「ワスレナ」の名前を とりもどし、{you}は「カギキング」と呼ばれるようになった。'];
export const recap = (s) => { const n = chapter(s) - 1; return CHAPTERS.slice(0, n).map((c) => ({ name: `${chapterName(c.n)}「${c.title}」`, text: fill(s, SUM[c.n]) })); };
