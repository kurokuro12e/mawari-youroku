// お金の使い道: 島ごとの店・鍵みがき・みなみ通りの普請・めぐり手の家。画面は持たず、テストからも使う
// 記録は どれも「あってもなくてもよい」項目: s.polish={妖:段} / s.town={built,day,crop,pat} / s.mine={got,room,song}。前からの記録は、そのまま読める
import { ITEMS, SHOP } from './data.js';

const list = (v) => (Array.isArray(v) ? v : []), whole = (v) => (Number.isInteger(v) && v > 0 ? v : 0), give = (s, id, n = 1) => { s.items[id] = (s.items[id] || 0) + n; };
export const GEAR = ['weapon', 'armor', 'charm'], isGear = (id) => GEAR.includes(ITEMS[id]?.kind);

// ---- 店。who=店の人（話しかけると、ひらく）
export const SHOPS = {
  sato: { name: 'ゴンゾの道具屋', bye: '店を出る', ids: SHOP },
  kuro: { name: '氷室のひえひえ売店', bye: '店を出る', ids: ['tetsusuzu', 'tetsuhimo', 'yakucha', 'joukizu', 'bento', 'niboshi'] },
  isle: { name: 'アヤの 染めもの屋', bye: '店を出る', ids: ['mizusuzu', 'goshiki', 'yakucha', 'joukizu', 'tokukizu', 'bento', 'dango'] },
  kaze: { name: '風待ち酒場の売店', bye: '店を出る', ids: ['kazesuzu', 'nawahimo', 'nakayoshi', 'yakucha', 'tokukizu', 'bento', 'ringo'] },
  hono: { name: '湯もりの みやげ屋', bye: '店を出る', ids: ['hisuzu', 'hikaridama', 'yakucha', 'tokukizu', 'mantan', 'bento', 'imo'] },
  yuki: { name: '甘酒屋の たな', bye: '店を出る', ids: ['yukihimo', 'manabi', 'yakucha', 'hoshicha', 'mantan', 'bento', 'dango'] },
  hoshi: { name: '星ひろいの宝箱', bye: '店を出る', ids: ['hoshisuzu', 'hoshihimo', 'hoshicha', 'mantan', 'bento'] },
  market: { name: '旅の市', bye: 'もどる', ids: ['manekko', 'yakucha', 'bento'] },
};
export const KEEPERS = { yukine: 'kuro', gs_aya: 'isle', kz_fumi: 'kaze', hn_yuno: 'hono', yk_kotsu: 'yuki', hs_hoshino: 'hoshi' };
// 旅の市は、日がかわるごとに3品が2割引き。行ったことのある島の品だけが とどく
export const OFF = 0.2;
export function deals(s) {
  const been = list(s.been), pool = [...new Set(['joukizu', 'tokukizu', 'mantan', ...Object.entries(SHOPS).filter(([k]) => been.some((b) => String(b).split(':')[0] === k)).flatMap(([, q]) => q.ids)])].filter((id) => !SHOPS.market.ids.includes(id) && !(isGear(id) && s.items[id] > 0));
  let r = (whole(s.town?.day) + 1) * 7919; const out = []; while (out.length < 3 && pool.length) { r = (r * 48271) % 2147483647; out.push(pool.splice(r % pool.length, 1)[0]); } return out;
}
export const stock = (s, shop = 'sato') => (shop === 'market' ? [...deals(s), ...SHOPS.market.ids] : SHOPS[shop]?.ids || []);
export const priceOf = (s, shop, id) => (shop === 'market' && !SHOPS.market.ids.includes(id) ? Math.round(ITEMS[id].price * (1 - OFF)) : ITEMS[id].price);
export function buy(s, id, shop = 'sato', n = 1) {
  const it = ITEMS[id]; if (!it || !stock(s, shop).includes(id) || !(n >= 1)) return { ok: false, msg: 'その品はあつかっていません。' };
  if (isGear(id)) { n = 1; if (s.items[id] > 0) return { ok: false, msg: 'もう持っています。' }; }
  const cost = priceOf(s, shop, id) * n; if (s.gold < cost) return { ok: false, msg: 'お金が足りません。' };
  if ((s.items[id] || 0) + n > 99) return { ok: false, msg: 'これ以上は持てません。' };
  s.gold -= cost; give(s, id, n); return { ok: true, cost, msg: n > 1 ? `${it.name}を ${n}こ 買いました。` : `${it.name}を買いました。` };
}

// ---- 鍵みがき。鍵1本（妖の種類ごと）に5段。1段ごとに、その鍵の仲間みんなの体力・こうげき・しゅびが2%ずつ
export const POLISH = [150, 400, 900, 1800, 3500], SHINE = 0.02, SHINES = ['くもった鍵', 'ふいた鍵', 'つやめく鍵', 'きらめく鍵', 'まばゆい鍵', 'かがやきの鍵'];
export const shineOf = (s, k) => Math.min(POLISH.length, whole(s.polish?.[k]));
export const shinePow = (s, k) => 1 + SHINE * shineOf(s, k);
export function polish(s, k, have) {
  const n = shineOf(s, k); if (!have.includes(k)) return { ok: false, msg: 'その鍵は、まだ持っていません。' }; if (n >= POLISH.length) return { ok: false, msg: 'もう、これいじょうは みがけません。' };
  if (s.gold < POLISH[n]) return { ok: false, msg: 'お金が足りません。' }; s.gold -= POLISH[n]; (s.polish ??= {})[k] = n + 1; return { ok: true, n: n + 1, msg: `鍵が「${SHINES[n + 1]}」に なった！` };
}

// ---- 里の普請。門の南の みなみ通りに、ひとつずつ建つ。[x, z] は まん中、use=さわる所
export const WORKS = [
  { id: 'street', name: '石だたみの通り', price: 600, x: 0, z: 22, text: '門の外の みなみ通りに、石だたみと 花かごの柱がならぶ。ほかの普請は、この通りが できてから。' },
  { id: 'house', name: 'めぐり手の家', price: 3000, x: -8.4, z: 23.4, text: 'きみだけの家。いつでも ただで休めて、家具をかざれる。', box: [4.5, 4.0] },
  { id: 'bath', name: 'ほっこり足湯', price: 1200, x: 8.6, z: 23.6, text: 'いつでも ただで入れる足湯。つかると、仲間みんなの体力が ぜんぶもどる。', act: 'つかる', use: [8.6, 26.1], ring: 1.8 },
  { id: 'field', name: 'みのりの畑', price: 1800, x: -8.6, z: 31.2, text: '毎朝、妖の好きな食べものが 4つ みのる。', act: 'とる', use: [-8.6, 33.7], box: [5.0, 3.6] },
  { id: 'market', name: '旅の市', price: 2600, x: 8.8, z: 31.4, text: '島じゅうの品がとどく店。毎日かわる3品が 2割引き。', act: 'みる', use: [8.8, 33.3], box: [5.0, 1.9] },
  { id: 'cat', name: '金のまねき狸', price: 5000, x: -4.6, z: 38.4, text: '戦いでもらうゴールドが、ずっと1割ふえる。毎日1回、おなかをなでると おこづかいも。', act: 'なでる', use: [-4.6, 40.2], ring: 1.15 },
  { id: 'yagura', name: '花火やぐら', price: 8000, x: 6.6, z: 38.6, text: '好きなときに、里の夜空へ 花火を打ちあげられる。', act: '花火', use: [6.3, 41.0], box: [2.9, 2.6] },
];
export const workOf = (id) => WORKS.find((w) => w.id === id), built = (s, id) => list(s.town?.built).includes(id);
export const locked = (s, w) => (w.id !== 'street' && !built(s, 'street') ? '石だたみの通りが できてから' : '');
export function build(s, id) {
  const w = workOf(id); if (!w || built(s, id)) return { ok: false, msg: 'もう できあがっています。' }; const no = locked(s, w); if (no) return { ok: false, msg: `${no}。` };
  if (s.gold < w.price) return { ok: false, msg: 'お金が足りません。' }; s.gold -= w.price; const t = (s.town ??= {}); t.built = [...list(t.built), id]; if (id === 'field') t.crop = true; if (id === 'house') s.mine ??= { got: [] };
  return { ok: true, msg: `「${w.name}」が できあがった！` };
}
export const boost = (s, k) => (k === 'gold' && built(s, 'cat') ? 0.1 : 0) + Object.values(s.equip || {}).reduce((a, id) => a + (ITEMS[id]?.perk?.k === k ? ITEMS[id].perk.v : 0), 0);
// 日がかわる
export function dawn(s) { const t = s.town; if (!t) return; t.day = whole(t.day) + 1; t.pat = false; if (built(s, 'field')) t.crop = true; }
const CROPS = ['dango', 'imo', 'niboshi', 'ringo'];
export function harvest(s) { if (!built(s, 'field') || !s.town.crop) return null; s.town.crop = false; const d = whole(s.town.day), got = {}; for (let i = 0; i < 4; i++) { const id = CROPS[(d + (i >> 1) * 1 + (i === 3 ? 2 : 0)) % 4]; got[id] = (got[id] || 0) + 1; give(s, id); } return got; }
export function pat(s) { if (!built(s, 'cat') || s.town.pat) return 0; s.town.pat = true; const g = 60 + 20 * ((whole(s.town.day) * 5) % 8); s.gold += g; return g; }
// 通りで いまできること
export function reach(s, p) {
  let b = null, m = 1.5; for (const w of WORKS) { if (w.id === 'house' ? built(s, w.id) : w.id === 'street') continue; const on = built(s, w.id), [x, z] = on ? w.use : [w.x, w.z + 1.9], d = Math.hypot(x - p.x, z - p.z); if (d < m) { m = d; b = { kind: on ? 'work' : 'lot', text: on ? (w.id === 'field' && !s.town.crop ? 'ながめる' : w.act) : 'しらべる', w, d }; } } return b;
}

// ---- めぐり手の家。買った家具は、決まった場所に かざられる。at=[x, z, 向き(度)] solid=[x, z, 幅, 奥行き] look=さわる所
export const FURN = [
  { id: 'clock', name: 'からくり時計', price: 800, part: 'mk_clock', at: [-1.75, -2.85, 0], solid: [-1.75, -2.85, 1.0, 0.8], look: [-1.75, -2.0], act: 'まわす', text: '針をまわすと、朝・夕方・夜を えらべる ふしぎな時計。' },
  { id: 'sofa', name: 'ふかふかソファ', price: 600, part: 'mk_sofa', at: [-3.45, 0.75, 90], solid: [-3.45, 0.75, 1.2, 2.4], look: [-2.45, 0.75], act: 'すわる', text: '仲間と ならんで すわれる、赤いソファ。今日の仲間の ひとことが聞ける。' },
  { id: 'plush', name: '大きなぬいぐるみ', price: 900, part: 'mk_plush', at: [-3.5, 2.55, 50], solid: [-3.5, 2.55, 1.0, 1.0], look: [-2.75, 2.2], act: 'だっこ', text: 'ぎゅっとすると、いいにおいがする たぬきのぬいぐるみ。' },
  { id: 'horn', name: '花のちくおんき', price: 1500, part: 'mk_horn', at: [1.55, -2.65, 0], solid: [1.55, -2.65, 1.1, 1.1], look: [1.55, -1.75], act: 'きく', text: '家の中でかかる曲を、いままで聞いた曲から えらべる。' },
  { id: 'tank', name: '虹色の水そう', price: 1800, part: 'mk_tank', at: [-0.1, -2.8, 0], solid: [-0.1, -2.8, 2.0, 0.9], look: [-0.1, -1.95], act: 'ながめる', text: '三びきの魚が、ゆらゆら泳ぐ。ながめていると、心がしずかになる。' },
  { id: 'scope', name: '真ちゅうの望遠鏡', price: 2200, part: 'mk_scope', at: [3.45, 1.55, 0], solid: [3.45, 1.55, 0.9, 0.9], look: [2.6, 1.75], act: 'のぞく', text: 'まどから、まだ見ぬ島のほうを のぞける。' },
  { id: 'rack', name: '鍵かざりの棚', price: 2600, part: 'mk_rack', at: [3.1, -2.95, 0], solid: [3.1, -2.95, 2.1, 0.5], look: [3.1, -2.2], act: 'みる', text: 'あつめた鍵の数が、ひと目でわかる かざり棚。' },
  { id: 'gold', name: '黄金の大鍵', price: 12000, part: 'mk_gold', at: [0, -0.35, 0], solid: [0, -0.35, 1.2, 1.2], look: [0, 0.75], act: 'みあげる', text: '家のまん中で かがやく、六つ玉の大鍵。お金もちの あかし。' },
];
// 部屋の色。はじめの色は ただ
export const ROOMS = [{ id: 'room_inn', name: 'はちみつ色の部屋', price: 0 }, { id: 'room_hall', name: 'すみれ色の部屋', price: 500 }, { id: 'room_fumi', name: 'さくら色の部屋', price: 500 }, { id: 'room_cook', name: 'わかば色の部屋', price: 500 }, { id: 'room_smith', name: '職人の部屋', price: 500 }];
export const mineOf = (s) => ({ got: list(s.mine?.got), room: ROOMS.some((r) => r.id === s.mine?.room) ? s.mine.room : ROOMS[0].id, song: typeof s.mine?.song === 'string' ? s.mine.song : null });
export function furnish(s, id) {
  const f = FURN.find((q) => q.id === id) || ROOMS.find((q) => q.id === id), m = mineOf(s), room = f && !f.part; if (!f || !built(s, 'house')) return { ok: false, msg: 'その品はあつかっていません。' };
  const own = !f.price || m.got.includes(id); if (own && !room) return { ok: false, msg: 'もう かざってあります。' }; if (own && m.room === id) return { ok: false, msg: 'いまの部屋の色です。' };
  if (!own) { if (s.gold < f.price) return { ok: false, msg: 'お金が足りません。' }; s.gold -= f.price; m.got = [...m.got, id]; }
  s.mine = { ...s.mine, got: m.got, ...(room && { room: id }) }; return { ok: true, paid: !own, msg: room ? `${f.name}に もようがえした！` : `「${f.name}」を かざった！` };
}
// 家の中の並び（homes.js の形）。はじめから、ベッドと つくえがある
export function interior(s) {
  const m = mineOf(s), f = FURN.filter((q) => m.got.includes(q.id));
  return { room: m.room, put: [['bed', -3.35, -2.05], ['mk_nook', 3.55, -0.55, -90], ...f.map((q) => [q.part, ...q.at]), ...(m.got.includes('tank') ? [['mk_fish', -0.1, -2.8]] : [])],
    solid: [[-3.35, -2.05, 1.35, 2.3], [3.55, -0.55, 0.9, 1.6], ...f.map((q) => q.solid)],
    look: [{ id: 'bed', x: -2.5, z: -1.2, act: 'やすむ' }, { id: 'nook', x: 2.65, z: -0.55, act: '家具をえらぶ' }, ...f.map((q) => ({ id: q.id, x: q.look[0], z: q.look[1], act: q.act }))] };
}
