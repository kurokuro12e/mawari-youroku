// 画面に関係しない決まりごと（お金・道具・クエスト）。すべて { ok, msg } を返す
import { ITEMS, SHOP, INN_PRICE, QUEST } from './data.js';

export const START = { x: 0, z: 9.5, rot: Math.PI };

export function newState() {
  return {
    v: 1, lv: 1, exp: 0, gold: 60, hp: 17, maxHp: 30, atk: 5, def: 3,
    items: { kizu: 1 }, equip: { weapon: null, armor: null, charm: null },
    quest: { orbs: { step: 0, got: [], claimed: false } },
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
  s.exp += r.exp;
  add(s, r.item);
  const up = s.lv === 1 && s.exp >= 10;
  if (up) { s.lv = 2; s.maxHp += 6; s.hp = s.maxHp; s.atk += 2; s.def += 1; }
  return { ok: true, up, msg: `${r.gold}ゴールドと「${ITEMS[r.item].name}」をもらった！` };
}
