// 戦いの速さ。×1 は ゆっくり（じっさいの時間の0.6倍）。ボタンで ×1→×2→×3→×1 とかわる
export const BASE = 0.6;
// 日記の fast: むかしは true/false（×2/×1）。いまは 1〜3。どちらも読める
export const speedOf = (s) => (s.fast === true ? 2 : s.fast === 2 || s.fast === 3 ? s.fast : 1);
export const nextSpeed = (s) => (speedOf(s) % 3) + 1;
// いま戦いを進める速さ。よける・操作する・姿が変わる間は、速くしすぎない。対戦は ふたりとも おなじ ×1
export function paceOf(s, b, acting = false) {
  if (b.rest > 0) return 1; const r = BASE * (b.vs ? 1 : speedOf(s));
  return acting || b.foes.some((f) => f.wind) ? Math.min(1, r) : r;
}
