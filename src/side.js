// 寄り道の物語。レジェンド3組に1本ずつ。本編（story.js）とは別に進み、やらなくても本編は終わる（画面には触らない）
// s.side[id] = { n: いまの段, told: [もう話を聞いた仲間] }。段: 0 話を聞く 1 仲間をあつめる 2 めざめを待つ 3 大将と会う 4 勝ったあと 5 心が通うまで 6 むすび 7 おしまい
import { LEGENDS, NPCS, UNITS, SPAWNS, legendOf } from './data.js';
import { teamLv, add, gainExp } from './rules.js';
import { ruinOf } from './ruins.js';
import { WAKE, TRUST, beat, chapter, forgot, read } from './story.js';

export const TALES = [
  { id: 'tenshou', ch: 2, who: 'farmer', title: '雲の上の なかなおり', why: '大地の三獣と天の大将は、五百年前に けんか別れした。三本の鍵を いっしょに鳴らして、なかなおりさせよう。', gold: 600, exp: 250, gift: ['dango', 5],
    start: ['farmer|ねえ、めぐり手さん。うちの じいさんが、死ぬまで 気にしてた話が あってねえ。', 'farmer|むかし、天の大将と 三体の主は、いつも いっしょに 旅をしてたんだって。', 'farmer|ところが、さいごの桃を だれが食べたかで 大げんか。大将は 雲の上へ行ったきり、五百年さ。', 'farmer|三体とも あやまりたいのに、意地をはって ばらばらに くらしてる。', 'farmer|三本の鍵を いっしょに鳴らせば、音が 雲までとどく。……なかなおり、させてやっておくれ。'],
    each: {
      gouga: ['gouga|……桃を食ったのは、おれだ。', 'gouga|みんなが さがしてるのに、言いだせなかった。大将が うたがわれて、怒って行っちまった。', 'gouga|おれの鍵を鳴らせ。五百年ぶんの「ごめん」を、のせてな。'],
      suiryu: ['suiryu|わたしは、見ていました。剛牙が 桃を食べるところを。', 'suiryu|けれど、だまっていた。……水が にごるのが、こわかったのです。', 'suiryu|わたしの音も、つれて行ってください。'],
      rengesou: ['rengesou|うふふ……ほんとうはね、わたしも ひとくち 食べたの。', 'rengesou|みんなが「じぶんのせい」と思って、だれも言わないまま。花が、五百回も さいたわ。', 'rengesou|もう、いいわよね。いっしょに 呼びましょう。'] },
    maki: [[1, 'tabi']], gather: ['|三本の鍵が、輪の中で はじめて いっしょに鳴った。', '|音の中に、五百年前の けしきが うかんでくる。', 'gouga|……あの日、雲が のぼっていくのを、だまって見てた。', 'suiryu|よべば、とどいたかもしれません。けれど、声が 出なかった。', 'rengesou|赤いえりまきの 王さまがね、「あやまるのは、おそくても いい」って 言ってくれたの。', 'gouga|おそすぎたって、しかられるだろうな。……しかられに 行こうぜ。', '|雲の上で、だれかが ねがえりを うつ音がした。'], past: [[1, 'wakare']],
    after: ['tenshou|……桃ぉ？ あっはっは！ そんなこと、とっくに わすれてたぜ！', 'gouga|わすれてたのか！？ おれは 五百年、ねむれなかったんだぞ！', 'tenshou|オレはな、おまえらが 呼びに来るのを 待ってただけさ。……待ちくたびれて、寝ちまった。', '|四本の鍵が、いっしょに鳴った。……けんかの つづきみたいに、にぎやかに。'],
    end: ['farmer|おや、雲の上から 桃が ふってきたよ。四つ……いや、五つだ。', 'tenshou|ひとつは、{you}のぶんだ。こんどは、ちゃんと 分けて食おうぜ！', '|四体は 桃を まん中において、日がくれるまで 笑っていた。'],
    sum: '桃のけんかで 五百年はなれていた四体は、三本の鍵の音で なかなおりした。だれが食べたのかは、もう どうでもよくなった。' },
  { id: 'houou', ch: 3, who: 'mio', title: '朝をよぶ 五つの声', why: '日輪の鳥は、じぶんの声を五つに分けて ひなたちにあげ、灰になって ねむっている。五つの声を、ひとつの歌に もどそう。', gold: 1200, exp: 450, gift: ['dango', 8],
    start: ['mio|ねえねえ、島の鳥さんのうた、知ってる？ むかしは、五羽で ひとつの歌だったんだって！', 'mio|でもね、いまは みんな べつべつに うたってるの。', 'mio|長い夜に、日輪の鳥が じぶんの声を 五つに分けて、ひなたちに あげたんだって。', 'mio|声をあげちゃった お母さん鳥は、灰になって ねむってるの。どうしてそんなこと したのかは、だれも知らないの。', 'mio|五つの声が ひとつになったら、起きるかな？ ……わたし、聞いてみたいな！'],
    each: {
      shamo: ['shamo|コケッ！ おれの声は「のぼれ」。歌の はじまりは、おれに決まってる！', 'shamo|……だがな。ひとりで うたうと、歌が すぐ終わっちまうんだ。'],
      sagi: ['sagi|わたしの声は「ながれよ」。なみだの歌だと、言われます。', 'sagi|ほんとうは、母さまが くれた 子守唄なのです。'],
      raizuku: ['raizuku|ホウ。わしの声は「とどろけ」。うるさいと言われて、丘に ひっこんだのじゃ。', 'raizuku|きょうだいの声が 聞こえんように、耳をふさいで 寝ておった。'],
      fubuki: ['fubuki|ピィッ。ぼくの声は「とべ」。母さんが ねむった朝、ぼくは 空へ にげたんだ。', 'fubuki|灰を見るのが、こわかった。……もう、にげない。'],
      yata: ['yata|カァ……。おれの声は「ねむれ」。歌の おわりだ。', 'yata|おれが うたうと、夜が来る。だから、だれとも うたわなかった。', 'yata|……夜がなければ、朝は来ない。そう言ってくれるのか。'] },
    maki: [[1, 'uta']], gather: ['|五つの声が、鍵の輪の中で ひとつずつ かさなっていく。', '|さいごに 聞こえたのは、歌ではなく……長い夜の、しずけさだった。', 'yata|あの夜、朝の鐘が 鳴らなくなった。……鳴らしていた子が、泣いていたからだ。', 'sagi|母さまは、その子のために 朝をよぼうとして、声を ぜんぶ使ったのです。', 'shamo|……おれたち、おいていかれたと思ってた。ちがったんだな。', '|灰の中で、ちいさな火が ぱちりと はぜた。'], past: [[1, 'hai']],
    after: ['houou|きこえました。のぼれ、ながれよ、とどろけ、とべ、ねむれ。……じょうずに なりましたね。', 'shamo|母さん！ おれが いちばん でかい声だったろ！？', 'houou|ええ。でも、だれの声が欠けても、朝は来ませんでした。', 'houou|わたしが いなくても うたえるか、たしかめたかったのです。……いじわるな母で、ごめんなさい。', '|五羽は、はじめて 同じ枝にとまって うたった。'],
    end: ['mio|きこえる……！ ひとつの うただ！ お日さまが、おどってるみたい！', 'houou|あなたにも、声をひとつ。……「ともれ」。暗い道では、うたってください。', '|その朝から、島の歌は 六つの声で うたわれるようになった。'],
    sum: '五羽の声が ひとつの歌にもどり、灰の中から 母鳥が目をさました。朝の歌には、{you}の声も まじっている。' },
  { id: 'quadra', ch: 4, who: 'shop', title: '主のいない からくりたち', why: '四体のからくりは、主の さいごの言いつけを 四つに切れたまま おぼえている。言葉をつなげて、ほんとうの意味を とりもどそう。', gold: 2000, exp: 700, gift: ['dango', 10],
    start: ['shop|おう。ちょいと、商売ぬきの話を 聞いてくれ。', 'shop|おれの ご先祖は、からくり師でな。四体の からくりに、ひとり娘の おもりを させてた。', 'shop|娘には、まっ黒い ちいさな友だちも いたらしい。毎日、日がくれるまで あそんでたとよ。', 'shop|いくさの日、ご先祖は さいごの言いつけを のこした。……だが、その言葉が 伝わってねえ。', 'shop|四体は、四つに切れた言いつけを それぞれ おぼえてる。つなげりゃ、わかるはずだ。', 'shop|歯車の遺跡の大将は、四体の心を ひとつにした物。……意味も わからず、いまも 番をしてる。', 'shop|たのむ。言いつけの つづきを、聞かせてやってくれ。'],
    each: {
      hizan: ['hizan|おれの記録は、ひとことめ。「この子を」……そこで、切れている。', 'hizan|だれのことか、思いだせない。刀だけが、まだ ふるえている。'],
      koga: ['koga|おれの記録は「ひとりに」。……あとは、雑音だ。', 'koga|毎晩、灯台の下で だれかを待つ。だれを待っているのかも、わからずにな。'],
      itoguri: ['itoguri|わたしは「しないで」。ふふ、こわい言葉でしょう？', 'itoguri|だから、だれも 近づけないように してきたの。'],
      hizuchi: ['hizuchi|おれっちのは「おくれ」。なにを くれってんだか、さっぱりだ！', 'hizuchi|……でもよ。これを思いだすと、胸の火が あったかくなるんだ。'] },
    maki: [[1, 'komori']], gather: ['|四つの言葉が そろった、その時。鍵の奥から、古い夜の音が 聞こえてきた。', '？？？|――たのむ。もう、わたしは 帰れん。', '？？？|この子を……ひとりに……しないで……おくれ……。', 'hizan|扉の むこうで、泣き声がしていた。おれたちは 朝まで、扉の前に 立っていた。', 'itoguri|だれも、中へは 入らなかった。……それが、守ることだと 思っていたから。', 'hizuchi|なあ。……あの子、ひとりだったんじゃねえか？', '|歯車の遺跡の おくで、大きな影が、しずかに 立ちあがった。'], past: [[1, 'ikusa']],
    after: ['quadra|……主命、照合。「コノ子ヲ」「ヒトリニ」「シナイデ」「オクレ」。', '|つながった。――「この子を、ひとりに しないで おくれ」。', 'quadra|……守レ、デハ ナカッタ。斬レ、デモ ナカッタ。', 'hizan|おれたちは、遠ざけることが 守ることだと 思っていた。……逆だったんだな。', '|赤い一つ目が、はじめて やわらかく 光った。'],
    end: ['shop|そうか……「ひとりに しないで」か。ご先祖らしいや。', 'shop|その娘ってのが、おれの ひいひいばあさんさ。さいごまで、さびしがり屋だったとよ。', 'quadra|新シイ主命、登録。「{you}ヲ、ヒトリニ シナイ」。', '|それから四体と大将は、ときどき 店の番をしている。……客は、すこし へった。'],
    sum: '四つに切れた言いつけは「この子を、ひとりに しないで おくれ」だった。からくりたちは、新しい主命を 胸にきざんだ。' },
];
export const taleOf = (id) => TALES.find((t) => t.id === legendOf(id)?.id);
const has = (s, k) => k in s.party.hp, need = (t) => LEGENDS.find((l) => l.id === t.id).need;
// 前からの記録: もう めざめていた遺跡は、そのまま。ほかは、話を聞く所から（もう仲間にいる子の話は、つづけて聞ける）
export function fix(s, woke = () => false) {
  const o = (s.side ??= {});
  for (const t of TALES) {
    const q = (o[t.id] ??= { n: need(t).every((k) => has(s, k)) && !beat(s, t.id) && woke(t.id) ? 3 : 0, told: [] });
    if (!Number.isInteger(q.n) || q.n < 0 || q.n > 7) q.n = 0; if (!Array.isArray(q.told)) q.told = []; q.told = q.told.filter((k) => need(t).includes(k)); if (q.n > 1) q.told = [...need(t)];
  }
  return o;
}
export const open = (s, t) => chapter(s) >= t.ch;
export const talker = (s, npc) => (s.partner && !forgot(s) && TALES.find((t) => t.who === npc && open(s, t) && fix(s)[t.id].n === 0)) || null;
export function start(s, id) { const q = fix(s)[id]; if (q.n) return false; q.n = 1; return true; }
// いま起きること。scene=見せる場面、wake=遺跡がめざめる。なければ null
export function due(s) {
  if (!s.partner || forgot(s)) return null; const o = fix(s);
  for (const t of TALES) {
    const q = o[t.id]; if (!open(s, t) || !q.n || q.n > 6) continue;
    if (q.n === 1) { const k = need(t).find((k) => has(s, k) && !q.told.includes(k)); if (k) return { t, kind: 'each', who: k, lines: t.each[k], n: q.told.length + 1, all: need(t).length }; if (q.told.length === need(t).length) q.n = 2; }
    if (q.n === 2 && (beat(s, t.id) || teamLv(s) >= WAKE[t.id])) { q.n = 3; if (!beat(s, t.id) && !s.fought?.[t.id]) return { t, kind: 'wake' }; }
    if (q.n === 3 && beat(s, t.id)) q.n = 4; if (q.n === 4) return { t, kind: 'after', who: t.id, lines: t.after };
    if (q.n === 5 && has(s, t.id)) q.n = 6; if (q.n === 6) return { t, kind: 'end', who: t.id, lines: t.end };
  }
  return null;
}
// 場面をおえる。ごほうびは、むすびの時に一度だけ
export function finish(s, d) {
  const q = fix(s)[d.t.id]; if (d.kind === 'each') { if (q.n !== 1 || q.told.includes(d.who)) return { ok: false }; q.told.push(d.who); return { ok: true }; }
  if (d.kind === 'after') { if (q.n !== 4) return { ok: false }; q.n = 5; return { ok: true }; }
  if (d.kind !== 'end' || q.n !== 6) return { ok: false }; q.n = 7; s.gold += d.t.gold; add(s, ...d.t.gift); return { ok: true, gold: d.t.gold, gift: d.t.gift, exp: d.t.exp, up: gainExp(s, d.t.exp) };
}
const name = (id) => UNITS[id].name, npc = (id) => NPCS.find((n) => n.id === id);
// メニューの「やくそく」と地図に出す。at=地図の印
export function list(s) {
  const o = fix(s);
  return TALES.map((t) => {
    const q = o[t.id], l = LEGENDS.find((x) => x.id === t.id), ruin = ruinOf(t.id), got = need(t).filter((k) => has(s, k)).length, r = { id: t.id, title: t.title, group: l.group, n: q.n, open: open(s, t), done: q.n > 6, need: need(t), told: q.told, why: t.why, at: [] };
    if (!r.open) return { ...r, goal: `第${'一二三四'[t.ch - 1]}章から はじまる` };
    if (q.n === 0) return { ...r, goal: `${npc(t.who).name}の話を聞く`, at: [npc(t.who)] };
    if (q.n === 1) return { ...r, goal: `${l.group}と、鍵をかわす ${got}／${need(t).length}`, at: SPAWNS.filter((d) => d.guard && !d.lord && need(t).includes(d.kind) && !has(s, d.kind)) };
    if (q.n === 2) return { ...r, goal: `隊をレベル${WAKE[t.id]}くらいまで育てて、${ruin.name}の めざめを待つ` };
    if (q.n === 3) return { ...r, goal: `${ruin.name}で、大将に会う`, at: [ruin] };
    if (q.n < 7) return { ...r, goal: teamLv(s) < TRUST[t.id] ? `隊をレベル${TRUST[t.id]}まで育てて、もういちど ${name(t.id)}に会う` : `${name(t.id)}と、もういちど戦い、心を通わせる`, at: [ruin] };
    return { ...r, goal: 'おしまい', sum: read(s, ['|' + t.sum])[0][1] };
  });
}
