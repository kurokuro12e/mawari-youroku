// 家の中。里の5軒に入れる。場所・家具の当たり・しらべる所・住んでいる人の決まり（見た目は homeview.js）
export const HX = -700, STEP = 60, HW = 4.2, HD = 3.3;                 // 家は x=-700 の線に、60mおきにならぶ
export const onHome = (x) => x < -500 && x > -820, indoors = (x) => x < -500;
// door=外の戸口（家の前） put=[部品, x, z, 向き(度), 高さ] solid=[x, z, 幅, 奥行き]
export const HOMES = [
  { id: 'hall', name: '長老の家', door: [-11.5, 11.9], room: 'room_hall', air: 0x2a2148,
    put: [['orrery', 0, -2.15], ['shelf', -2.7, -2.95], ['shelf', 2.7, -2.95], ['table', -2.3, 0.5], ['stool', -3.2, 1.0], ['stool', -1.3, 1.1], ['plant', 3.6, 1.9], ['lamp', -1.35, -2.9, 0, 2.25], ['lamp', 1.35, -2.9, 0, 2.25], ['frame', 4.14, -0.2, -90, 1.95]],
    solid: [[0, -2.15, 1.3, 1.1], [-2.7, -2.95, 1.6, 0.8], [2.7, -2.95, 1.6, 0.8], [-2.3, 0.5, 1.4, 1.4], [3.6, 1.9, 0.7, 0.7]],
    look: [
      { id: 'orrery', x: 0, z: -1.3, text: ['六つ輪の ひな形だ。指でおすと、からからと まわる。', '台に、小さな字がほってある。「輪は、六つの約束でまわる。ひとつ欠けても、輪は止まる」'] },
      { id: 'book', x: -2.7, z: -2.25, text: ['古い日記が、ならんでいる。', '『大風の年。里の子がひとり、鍵を持って 塔へのぼった。……その子の名を、だれも思い出せない』', 'そのページだけ、文字がにじんでいる。'] },
      { id: 'legend', x: 2.7, z: -2.25, text: ['『三つの遺跡に、三つの大きな影あり。南に空、西に火、東に鉄』', '『影は、三つの鍵をもつ者の前にだけ、すがたを見せる』'], item: 'kizu' }] },
  { id: 'inn', name: 'みかづき屋', door: [-10.5, -4.05], room: 'room_inn', air: 0x33203a,
    put: [['bed', -3.3, -2.05], ['bed', -1.3, -2.05], ['counter', 2.45, -1.75], ['table', -2.4, 1.05], ['stool', -3.3, 1.6], ['stool', -1.4, 1.6], ['plant', 3.7, 2.0], ['lamp', 0.35, -2.9, 0, 2.2], ['frame', 2.9, -3.2, 0, 2.1]],
    solid: [[-3.3, -2.05, 1.35, 2.3], [-1.3, -2.05, 1.35, 2.3], [2.45, -1.75, 2.8, 0.95], [-2.4, 1.05, 1.4, 1.4], [3.7, 2.0, 0.7, 0.7]],
    look: [
      { id: 'bell', x: 2.45, z: -0.95, text: ['ちりーん。……「はーい、外にいるよー！」と、おかみの声がした。', '宿帳がひらいている。いちばん古いページに、小さな手形がひとつ。名前のところは、白いままだ。'] },
      { id: 'bed', x: -1.3, z: -0.6, text: ['おひさまのにおいがする、ふかふかの ふとんだ。', 'おや。まくらの下に、だれかの忘れ物……？'], item: 'dango' }] },
  { id: 'smith', name: '鍵屋の工房', door: [13.25, -10.95], room: 'room_smith', air: 0x2a1c30,
    put: [['forge', -3.05, -2.55], ['keywall', 0, -3.15], ['bench2', 2.75, -2.7], ['anvil', -2.2, -0.7], ['shelf', 3.85, 0.3, -90], ['plant', -3.7, 2.0]],
    solid: [[-3.05, -2.55, 1.9, 1.3], [0, -3.15, 3.0, 0.4], [2.75, -2.7, 2.1, 0.95], [-2.2, -0.7, 1.1, 0.8], [3.85, 0.3, 0.8, 1.7], [-3.7, 2.0, 0.7, 0.7]],
    look: [
      { id: 'keys', x: 0, z: -2.7, text: ['かべいっぱいに、鍵がならんでいる。', '赤い鍵、氷の鍵、花の鍵……。ひとつだけ、なにも かかっていない くぎがある。', '札には「なまえのない鍵」と書いてある。'] },
      { id: 'anvil', x: -1.35, z: -0.4, text: ['打ちかけの鍵が、まだ赤く光っている。', 'さわると、あちち！ ……やけどするところだった。'] },
      { id: 'bench', x: 2.75, z: -1.95, text: ['図面がひろげてある。「六本の輪を、もうひとつ大きくする方法」？', 'わきに「見習いへ。たべていいぞ」と、包みがおいてある。……見習いさんが「どうぞ」と言ってくれた。'], item: 'imo' }] },
  { id: 'fumi', name: 'フミばあの家', door: [11.2, 9.05], room: 'room_fumi', air: 0x2f2038,
    put: [['hearth', -0.55, -2.85], ['bed', 3.3, -2.0], ['shelf', -3.85, -0.9, 90], ['table', -2.0, 1.2], ['stool', -2.9, 1.8], ['stool', -1.0, 1.7], ['plant', 1.95, -2.8], ['frame', -4.14, 1.4, 90, 1.95]],
    solid: [[-0.55, -2.85, 2.0, 1.2], [3.3, -2.0, 1.35, 2.3], [-3.85, -0.9, 0.8, 1.7], [-2.0, 1.2, 1.4, 1.4], [1.95, -2.8, 0.7, 0.7]],
    look: [
      { id: 'fire', x: -0.55, z: -1.95, text: ['ぱちぱちと、火がはぜている。あたたかい。', 'だんろの上に、古い鍵がかざってある。そっと耳をちかづけると……ちりん、と鳴った。'] },
      { id: 'album', x: -3.2, z: -0.9, text: ['おどりの絵が、はさんである。妖と人が、手をつないで 輪のまわりをまわっている。', 'はしっこに、顔のところだけ 白くぬけた子がいる。'], item: 'niboshi' }] },
  { id: 'cook', name: 'ゴロウとユズの家', door: [6.4, -11.45], room: 'room_cook', air: 0x1f2c3c,
    put: [['stove', -0.9, -2.7], ['larder', -3.1, -3.0], ['bed', 3.35, -2.0], ['toys', -3.3, 1.5, 20], ['table', 2.2, 1.0], ['stool', 1.2, 1.6], ['stool', 3.2, 1.6], ['plant', -3.75, -0.6]],
    solid: [[-0.9, -2.7, 2.0, 1.0], [-3.1, -3.0, 1.75, 0.6], [3.35, -2.0, 1.35, 2.3], [-3.0, 1.45, 1.7, 0.8], [2.2, 1.0, 1.4, 1.4], [-3.75, -0.6, 0.7, 0.7]],
    look: [
      { id: 'pan', x: -0.9, z: -1.95, text: ['りんごが、あまいみつの中で くつくつ煮えている。いいにおい！', '「ひとつなら たべてよし。ゴロウ」と、はり紙がしてある。'], item: 'ringo' },
      { id: 'toys', x: -2.6, z: 0.85, text: ['ユズのおもちゃ箱だ。', '絵日記がある。『きょう、ふえの音がした。きれいな おとだった。でも おとうちゃんは、きこえないって』'] }] },
  // お金で建てる、めぐり手の家。中の並びは money.js の interior() で きまる
  { id: 'mine', name: 'めぐり手の家', door: [-8.4, 26.3], room: 'room_inn', air: 0x33203a, off: true, put: [], solid: [], look: [] },
];
export const MINE = HOMES.at(-1);
HOMES.forEach((h, i) => { h.i = i; h.z = -i * STEP; });
export const homeAt = (x, z) => (onHome(x) ? HOMES[Math.max(0, Math.min(HOMES.length - 1, Math.round(-z / STEP)))] : null);
export const spot = (h, x, z) => ({ x: HX + x, z: h.z + z });
export const enter = (h) => ({ ...spot(h, 0, 2.2), rot: Math.PI }), leave = (h) => ({ x: h.door[0], z: h.door[1] + 0.7, rot: 0 });
// 留守の家。戸をたたける
export const KNOCK = [{ x: -5.35, z: -11.2, text: '……返事がない。花屋のソウは、お店に出ているようだ。' }, { x: -13.55, z: -10.8, text: '……返事がない。キヨさんは、せんたく物をほしに行っているようだ。' }];
export function resolve(p, r = 0.36) {
  const h = homeAt(p.x, p.z), o = { x: p.x - HX, z: p.z - h.z };
  for (let k = 0; k < 2; k++) for (const [x, z, w, d] of h.solid) { const hx = w / 2 + r, hz = d / 2 + r, dx = o.x - x, dz = o.z - z; if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) o.x = x + Math.sign(dx || 1) * hx; else o.z = z + Math.sign(dz || 1) * hz; } }
  const mat = Math.abs(o.x) < 0.95; o.x = Math.max(-HW + r, Math.min(HW - r, o.x)); o.z = Math.max(-HD + r, Math.min(mat ? 3.3 : 2.75, o.z)); p.x = HX + o.x; p.z = h.z + o.z; return p;
}
export const atExit = (p) => { const h = homeAt(p.x, p.z); return !!h && Math.abs(p.x - HX) < 1 && p.z - h.z > 3.0; };
// いま できること。家の中=しらべる・でる、外=はいる・たたく
export function reach(p) {
  const h = homeAt(p.x, p.z);
  if (h) { let b = null, m = 1.0; for (const o of h.look) { const d = Math.hypot(HX + o.x - p.x, h.z + o.z - p.z); if (d < m) { m = d; b = { kind: 'look', text: o.act || 'しらべる', o, h, d }; } } return b || (Math.abs(p.x - HX) < 1.1 && p.z - h.z > 2.3 ? { kind: 'leave', text: 'でる', h, d: 1 } : null); }
  for (const q of HOMES) { if (q.off) continue; const d = Math.hypot(q.door[0] - p.x, q.door[1] - p.z); if (d < 1.15) return { kind: 'home', text: 'はいる', h: q, d }; }
  for (const q of KNOCK) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 1) return { kind: 'knock', text: 'たたく', o: q, d }; } return null;
}
// 見つけた物は、1か所1回だけ
export function find(s, h, o, add) { s.homes ??= []; const k = `${h.id}-${o.id}`; if (!o.item || s.homes.includes(k)) return null; s.homes.push(k); add(s, o.item, 1); return o.item; }
const in_ = (id, x, z) => spot(HOMES.find((h) => h.id === id), x, z);
// 家の中にいる人。night=夜だけ家にいる（昼は里を歩いている人）
export const FAMILY = [
  { id: 'scholar', model: 'florist', dye: { a86642: '3d4a78', '60ae6c': '7a4f9c', '6c905a': '55407a', f69cb4: 'f0c65a' }, name: 'ものしりのカイ', ...in_('hall', 2.5, -0.6), rot: -0.5, stay: true },
  { id: 'guest', model: 'farmer', dye: { cc544e: '3f8f7a', '78483c': '8a4a2c', fce4a2: 'f3c6d2', '8a5430': '3b4470' }, name: '旅の人ナギ', ...in_('inn', -0.2, 1.3), rot: 0.3, stay: true },
  { id: 'novice', model: 'child', dye: { e4665a: 'f0a83c', '5a669c': '5b3a72', '4e84c6': '7d4f9e', f6c03c: 'e8e2f4' }, name: '見習いのリク', ...in_('smith', 0.9, -0.9), rot: -0.2, stay: true },
  { id: 'granny', model: 'granny', name: 'フミばあ', ...in_('fumi', 0.9, -0.9), rot: -0.2, stay: true, night: true },
  { id: 'yuzu', model: 'yuzu', name: 'ユズ', ...in_('cook', -0.6, 0.6), rot: 0.2, stay: true, night: true },
];
