// 画面に関係しない決まりごと（お金・道具・クエスト）。すべて { ok, msg } を返す
import { ITEMS, SHOP, INN_PRICE, QUEST, UNITS, FOES } from './data.js';

export const START = { x: 0, z: 9.5, rot: Math.PI };

// 隊の並び（輪の順）と、体力の割合。主人公の体力は hp に持つ
export const newParty = () => ({ order: ['hero', 'tomori', 'dotema', 'tsuyuha', 'kazane', 'rinne'], hp: { tomori: 1, dotema: 1, tsuyuha: 1, kazane: 1, rinne: 1 } });

export function newState() {
  return {
    v: 2, lv: 1, exp: 0, gold: 60, hp: 17, maxHp: 30, atk: 5, def: 3,
    items: { kizu: 1 }, equip: { weapon: null, armor: null, charm: null },
    quest: { orbs: { step: 0, got: [], claimed: false } },
    party: newParty(), wins: 0,
    pos: { ...START }, sound: 0.8, time: 0,
  };
}

export const count = (s, id) => s.items[id] || 0;
export function add(s, id, n = 1) {
  s.items[id] = Math.min(99, count(s, id) + n);
  if (s.items[id] <= 0) delete s.items[id];
}

export function stats(s) {
  let atk = s.atk, def = s.def;
  for (const id of Object.values(s.equip)) if (id) { atk += ITEMS[id].atk || 0; def += ITEMS[id].def || 0; }
  return { atk, def };
}

export function buy(s, id) {
  const it = ITEMS[id];
  if (!it || !SHOP.includes(id)) return { ok: false, msg: 'その品はあつかっていません。' };
  if (s.gold < it.price) return { ok: false, msg: 'お金が足りません。' };
  if (count(s, id) >= 99) return { ok: false, msg: 'これ以上は持てません。' };
  s.gold -= it.price;
  add(s, id);
  return { ok: true, msg: `${it.name}を買いました。` };
}

export function use(s, id) {
  const it = ITEMS[id];
  if (it?.kind !== 'use' || !count(s, id)) return { ok: false, msg: 'つかえません。' };
  if (s.hp >= s.maxHp) return { ok: false, msg: 'HPはまんたんです。' };
  const v = Math.min(it.heal, s.maxHp - s.hp);
  s.hp += v;
  add(s, id, -1);
  return { ok: true, msg: `HPが${v}かいふくした！` };
}

// 同じものをもう一度えらぶと外す。品物は持ち物に残し、数は変えない
export function equip(s, id) {
  const it = ITEMS[id];
  if (!it || !(it.kind in s.equip) || !count(s, id)) return { ok: false, msg: 'そうびできません。' };
  const on = s.equip[it.kind] !== id;
  s.equip[it.kind] = on ? id : null;
  return { ok: true, msg: on ? `${it.name}をそうびした！` : `${it.name}をはずした。` };
}

export function rest(s) {
  if (s.gold < INN_PRICE) return { ok: false, msg: 'お金が足りません。' };
  s.gold -= INN_PRICE;
  s.hp = s.maxHp;
  healParty(s);
  return { ok: true, msg: 'ぐっすりねむった！ HPまんたん！' };
}

export function accept(s) {
  const q = s.quest.orbs;
  if (q.step !== 0) return { ok: false };
  q.step = 1;
  return { ok: true, msg: `「${QUEST.name}」を引き受けた！` };
}

export function pickOrb(s, id) {
  const q = s.quest.orbs;
  if (q.step !== 1 || q.got.includes(id) || !QUEST.orbs.some((o) => o.id === id)) return { ok: false };
  q.got.push(id);
  return { ok: true, msg: `赤い玉を見つけた！（${q.got.length}／3）` };
}

// 報酬は一度きり。claimed を先に立ててから渡す
export function claim(s) {
  const q = s.quest.orbs;
  if (q.claimed || q.step !== 1 || q.got.length < QUEST.orbs.length) return { ok: false };
  q.claimed = true;
  q.step = 2;
  const r = QUEST.reward;
  s.gold += r.gold;
  add(s, r.item);
  const up = gainExp(s, r.exp) > 0;
  return { ok: true, up, msg: `${r.gold}ゴールドと「${ITEMS[r.item].name}」をもらった！` };
}

// ---- 成長と戦闘のあと
export const needExp = (lv) => 5 * lv * (lv + 1);              // 次のレベルに必要な合計
export function healParty(s) { for (const k of Object.keys(s.party.hp)) s.party.hp[k] = 1; }
export function gainExp(s, n) {
  s.exp += n;
  let up = 0;
  while (s.lv < 99 && s.exp >= needExp(s.lv)) { s.lv++; up++; s.maxHp += 6; s.atk += 2; s.def += 1; s.hp = s.maxHp; healParty(s); }
  return up;
}
export function unitStats(s, id) {
  if (id === 'hero') { const t = stats(s); return { max: s.maxHp, atk: t.atk + 1, def: t.def }; }
  const u = UNITS[id], n = s.lv - 1;
  return { max: Math.round(u.hp + u.hpUp * n), atk: u.atk + u.atkUp * n, def: u.def + u.defUp * n };
}
export function battleParty(s) {
  return s.party.order.map((id) => { const t = unitStats(s, id); return { id, ...t, hp: Math.max(1, Math.round(id === 'hero' ? s.hp : t.max * s.party.hp[id])) }; });
}
// allies: 戦闘が終わったときの [{id, hp, max}]。1つの戦闘につき一度だけ呼ぶ（token で二重取得を防ぐ）
export function finishBattle(s, { result, allies, foes, order, token }, rnd = Math.random) {
  if (token.used) return { ok: false };
  token.used = true;
  if (order) s.party.order = [...order];
  if (result === 'lose') {
    const lost = Math.floor(s.gold * 0.1);
    s.gold -= lost; s.hp = s.maxHp; healParty(s);
    return { ok: true, lost };
  }
  for (const a of allies) { const r = Math.max(0.1, a.hp / a.max); if (a.id === 'hero') s.hp = Math.max(1, Math.round(r * s.maxHp)); else s.party.hp[a.id] = r; }
  if (result !== 'win') return { ok: true };
  let gold = 0, exp = 0; const drops = [];
  for (const id of foes) { const f = FOES[id]; gold += f.gold; exp += f.exp; if (rnd() < f.drop[1]) { drops.push(f.drop[0]); add(s, f.drop[0]); } }
  s.gold += gold; s.wins++;
  return { ok: true, gold, exp, drops, up: gainExp(s, exp) };
}
