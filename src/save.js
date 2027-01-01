// セーブ。日記は3冊。1冊ごとに、最新1つ＋バックアップ2つ。壊れていたら新しい順に復旧する
import { kind, UNITS } from './data.js';
import { needExp } from './rules.js';

export const VERSION = 12, SLOTS = [1, 2, 3];
const keys = (n) => ['', '.bak1', '.bak2'].map((k) => `mawari.save${n > 1 ? n : ''}${k}`);   // 日記1は、1冊だけだった時の記録をそのまま使う

function sum(t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// 版3までの、はじめの6体
const OLD = ['tomori', 'dotema', 'tsuyuha', 'kazane', 'rinne', 'fuwari'], oldParty = () => ({ order: [...OLD], hp: Object.fromEntries(OLD.map((k) => [k, 1])), met: {} });
// 相棒の入れかわり。体力・親しさ・姿はそのまま引きつぐ
function rename({ party: p, partner, ...d }, to) {
  const n = (k) => to[k] || k, map = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [n(k), x]));
  return { ...d, partner: partner && n(partner), party: { ...p, order: p.order.map(n), hp: map(p.hp), met: map(p.met), form: map(p.form) } };
}
// 版が上がったら、1つ前の形から直す手順を足す
const MIGRATE = {
  11: (d) => ({ ...d, v: 12 }),   // 同じ妖を何体も仲間にできる形に（dongurin~2）。前からの仲間は、そのまま1体目
  10: ({ lv = 1, exp = 0, party: p, ...d }) => ({ ...d, v: 11, party: { ...p, xp: Object.fromEntries(Object.keys(p.hp).map((k) => [k, Math.max(exp, needExp(lv - 1))])) } }),   // 隊で1つだったレベルを、妖ごとに。みんな前のレベルのまま
  9: (d) => ({ ...d, v: 10, name: '' }),   // 日記に名前がつくように
  8: (d) => rename({ ...d, v: 9 }, { kazane: 'kazekomori', rinne: 'dongurin', fuwari: 'denchi', kinoko: 'karebaku', togemari: 'kakiguma' }),   // 仮の姿だった5体を、役割の近い妖に入れかえ
  1: (d) => ({ ...d, v: 2, party: oldParty(), wins: 0 }),
  2: ({ hp, maxHp, atk, def, ...d }) => ({ ...d, v: 3, party: oldParty() }),   // 主人公が戦わなくなり、鍵の仲間6体に
  3: (d) => ({ ...d, v: 4, quest: { ...d.quest, nushi: { step: 0, claimed: false } } }),   // 章ボスを追加
  7: (d) => rename({ ...d, v: 8 }, { dotema: 'haniusa', tsuyuha: 'kasakura' }),   // 土と水の相棒も、進化する子に
  6: ({ party: p, ...d }) => rename({ ...d, v: 7, party: { ...p, form: {} } }, { tomori: 'chochiko' }),   // トモリがチョウチコに。進化を追加
  5: (d) => ({ ...d, v: 6 }),   // 仲間なしで始まる形に。前からの記録は、仲間も相棒もそのまま
  4: (d) => ({ ...d, v: 5, partner: 'tomori' }),   // 最初の相棒を3体から選ぶ形に。前からの記録はトモリが相棒
};

const num = (v) => Number.isFinite(v);
function okParty({ partner, party: p }) {                       // 輪は6枠。あいた枠は null。相棒がいないのは、まだ誰もいない時だけ
  if (p?.order?.length !== 6 || !p.hp || !p.met || !p.form || !p.xp || Object.values(p.xp).some((x) => !num(x) || x < 0)) return false;
  if (Object.entries(p.form).some(([k, f]) => !Number.isInteger(f) || f < 0 || f > (UNITS[k]?.evo?.length ?? 0))) return false;
  const on = p.order.filter((k) => k !== null);
  if (Object.keys(p.hp).some((k) => k.includes('~') && (!/^[a-z0-9]+~[2-9]$/.test(k) || !(k in UNITS) || !(kind(k) in p.hp) || !num(p.hp[k])))) return false;
  return new Set(on).size === on.length && on.every((k) => k in UNITS && num(p.hp[k])) && (partner === null ? !Object.keys(p.hp).length : partner in UNITS && num(p.hp[partner]) && on.length > 0);
}
export function valid(d) {
  return !!d && typeof d.name === 'string' && d.name.length <= 12 && okParty(d) && num(d.gold) && d.gold >= 0 && !!d.items && !!d.equip
    && Array.isArray(d.quest?.orbs?.got) && num(d.quest.nushi?.step) && num(d.pos?.x) && num(d.pos?.z);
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
  constructor(storage) { this.st = storage; this.slot = 1; }
  // 3冊ぶんの中身。data=記録（ない時は null）、at=つけた日、broken=こわれていた
  all() { return SLOTS.map((n) => ({ n, ...this.load(n) })); }

  // backup: 節目（宿・クエスト等）では古いものを1つずつずらして残す
  save(state, backup = false) {
    const KEYS = keys(this.slot);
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

  load(n = this.slot) {
    const KEYS = keys(n);
    try {
      for (let i = 0; i < KEYS.length; i++) {
        const t = this.st.getItem(KEYS[i]);
        const d = t && decode(t);
        if (d) return { data: d, at: JSON.parse(t).at, from: i, broken: i > 0 };
      }
      return { data: null, broken: KEYS.some((k) => this.st.getItem(k)) };
    } catch { return { data: null, broken: false, blocked: true }; }
  }
}
