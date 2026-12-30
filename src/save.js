// セーブ。最新1つ＋バックアップ2つ。壊れていたら新しい順に復旧する
import { UNITS } from './data.js';

export const VERSION = 5;
const KEYS = ['mawari.save', 'mawari.save.bak1', 'mawari.save.bak2'];

function sum(t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// 版3までの、はじめの6体
const OLD = ['tomori', 'dotema', 'tsuyuha', 'kazane', 'rinne', 'fuwari'], oldParty = () => ({ order: [...OLD], hp: Object.fromEntries(OLD.map((k) => [k, 1])), met: {} });
// 版が上がったら、1つ前の形から直す手順を足す
const MIGRATE = { 1: (d) => ({ ...d, v: 2, party: oldParty(), wins: 0 }),
  2: ({ hp, maxHp, atk, def, ...d }) => ({ ...d, v: 3, party: oldParty() }),   // 主人公が戦わなくなり、鍵の仲間6体に
  3: (d) => ({ ...d, v: 4, quest: { ...d.quest, nushi: { step: 0, claimed: false } } }),   // 章ボスを追加
  4: (d) => ({ ...d, v: 5, partner: 'tomori' }),   // 最初の相棒を3体から選ぶ形に。前からの記録はトモリが相棒
};

const num = (v) => Number.isFinite(v);
export function valid(d) {
  return !!d && d.partner in UNITS && num(d.gold) && d.gold >= 0 && num(d.lv) && !!d.items && !!d.equip
    && Array.isArray(d.quest?.orbs?.got) && num(d.quest.nushi?.step) && d.party?.order?.length === 6 && new Set(d.party.order).size === 6 && d.party.order.every((k) => num(d.party.hp?.[k])) && !!d.party.met && num(d.pos?.x) && num(d.pos?.z);
}

export function decode(text) {
  try {
    const e = JSON.parse(text);
    if (sum(e.data) !== e.sum || e.v > VERSION) return null;
    let d = JSON.parse(e.data);
    for (let v = e.v; v < VERSION; v++) d = MIGRATE[v](d);
    return valid(d) ? d : null;
  } catch { return null; }
}
export const encode = (state, at = Date.now()) => {
  const data = JSON.stringify(state);
  return JSON.stringify({ v: VERSION, at, sum: sum(data), data });
};

export class Saver {
  constructor(storage) { this.st = storage; this.last = 0; }

  // backup: 節目（宿・クエスト等）では古いものを1つずつずらして残す
  save(state, backup = false) {
    try {
      const text = encode(state);
      if (!decode(text)) return { ok: false, msg: 'データがおかしいため、保存しませんでした' };
      const cur = this.st.getItem(KEYS[0]);
      if (backup && cur && decode(cur)) {
        const b = this.st.getItem(KEYS[1]);
        if (b && decode(b)) this.st.setItem(KEYS[2], b);
        this.st.setItem(KEYS[1], cur);
      }
      this.st.setItem(KEYS[0], text);
      if (this.st.getItem(KEYS[0]) !== text) throw new Error('read back');
      return { ok: true };
    } catch {
      return { ok: false, msg: '保存できませんでした。端末の空き容量や、プライベートモードを確認してください' };
    }
  }

  load() {
    try {
      for (let i = 0; i < KEYS.length; i++) {
        const t = this.st.getItem(KEYS[i]);
        const d = t && decode(t);
        if (d) return { data: d, from: i, broken: i > 0 };
      }
      return { data: null, broken: KEYS.some((k) => this.st.getItem(k)) };
    } catch { return { data: null, broken: false, blocked: true }; }
  }
}
