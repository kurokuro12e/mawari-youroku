// ライバルとの勝負。いつ・どこで・どんな隊で会うかと、勝ち負けの記録（画面には触らない）
// 名前・姿・せりふは、作者が案をえらんでから足す。ゲームには、まだつないでいない
import { LEGENDS } from './data.js'; import { teamLv, add } from './rules.js';
const nushi = (s) => s.quest.nushi.step, has = (s, k) => k in s.party.hp, legends = (s) => LEGENDS.filter((l) => has(s, l.id)).length;
// 5回会う。foes: 隊（先頭がいちばんの仲間）、lv: 最低のレベル。隊が育っていれば、room まで追いついてくる
export const MEETS = [
  { id: 'hashi', where: '里の門の先', due: (s) => s.quest.orbs.step === 1 && s.quest.orbs.got.length >= 1, foes: ['kazekomori', 'kakiguma'], lv: 2, room: 2, gold: 60, gift: ['kizu', 2] },
  { id: 'tou', where: '六灯の塔のふもと', due: (s) => nushi(s) === 1, foes: ['kazekomori', 'kakiguma', 'denchi'], lv: 4, room: 3, gold: 120, gift: ['dango', 2] },
  { id: 'kaze', where: 'そよぎ野', due: (s) => nushi(s) >= 2, foes: ['kazekomori', 'kagitcho', 'kozenigani'], lv: 8, room: 4, gold: 250, gift: ['kizu', 4] },
  { id: 'mori', where: '千年樹', due: (s) => nushi(s) >= 2 && LEGENDS.some((l) => l.need.some((k) => has(s, k))), foes: ['kagitcho', 'kozenigani', 'dongurin'], lv: 13, room: 5, gold: 500, gift: ['dango', 5] },
  { id: 'iseki', where: '遺跡の前', due: (s) => legends(s) >= 1, foes: ['kagitcho', 'kozenigani', 'denchi'], lv: 17, room: 8, gold: 1000, gift: ['dango', 8] },
];
export const wins = (s) => s.rival?.won || 0;
// いま会える勝負。順番どおりに1つずつ。勝つまでは、次へ進まない
export const next = (s) => { const m = MEETS[wins(s)]; return m && m.due(s) ? m : null; };
export const levelOf = (s, m) => Math.max(m.lv, Math.min(teamLv(s) - 2, m.lv + m.room));
// 勝負の結果。ごほうびは、1つの勝負につき一度だけ
export function settle(s, id, result) {
  const m = next(s); if (!m || m.id !== id) return { ok: false };
  s.rival ??= { won: 0, lost: 0 };
  if (result === 'lose') { s.rival.lost++; return { ok: true, won: false }; }
  if (result !== 'win') return { ok: true, won: false };
  s.rival.won++; s.gold += m.gold; for (let i = 0; i < m.gift[1]; i++) add(s, m.gift[0]);
  return { ok: true, won: true, gold: m.gold, gift: m.gift, last: s.rival.won === MEETS.length };
}
