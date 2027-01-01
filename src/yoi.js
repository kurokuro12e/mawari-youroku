// 宵あかり島。船でわたる、遊び場だけの島。場所の決まりだけ（画面を持たず、テストからも使う）。遊びと景品は yoigame.js

export const YX = -2000, onYoi = (x) => x < -1800 && x > -2300, at = (x, z) => ({ x: YX + x, z });
export const PLAZA = 18.5, ROAD = 3.3, PIER = { x: 0, z0: 38, z1: 50 }, START = { x: 0, z: 45, rot: Math.PI };
// 店。x,z=建物のまん中 r=当たり（円） dx,dz=立つ所
const shop = (id, name, text, a, d, r, s = 3.0) => ({ id, name, text, x: Math.sin(a) * d, z: Math.cos(a) * d, rot: a + Math.PI, r, sx: Math.sin(a) * (d - r - s * 0.45), sz: Math.cos(a) * (d - r - s * 0.45) });
export const SHOPS = [shop('slot', '鍵そろえ', 'あそぶ', -1.75, 14.6, 2.7), shop('wheel', '四季ぐるま', 'あそぶ', 1.75, 14.6, 2.7), shop('cards', 'めくり札', 'あそぶ', -0.86, 14.2, 2.2), shop('bank', '宵ふだ屋', 'かう', 0.86, 14.2, 2.2), shop('pond', '鬼火すくい', 'あそぶ', -2.42, 14.0, 2.1), shop('race', '妖かけっこ', 'あそぶ', 2.42, 14.0, 2.1), { id: 'prize', name: '景品やぐら', text: 'こうかん', x: 0, z: -19.4, rot: 0, r: 0, sx: 0, sz: -13.6 }];
// お客の妖に話しかけた時の ひとこと。話すたびに つぎへ
export const TALKS = {
  kakiguma: ['「カキッ。鍵そろえは、ふたつ そろった時が いちばん ドキドキする」', '「まわした時に、もう 絵は きまってるんだ。あわてて とめても、ゆっくりでも おなじ。たのしく とめよう」'],
  denchi: ['「ビリッ。かけっこの練習中！ 絶好調の日は、100回に 36回も 1着なんだよ」', '「鬼火すくいは、うでしだい。2つ 3つ かさなった所を ねらうんだ」'],
  dongurin: ['「はずれた ふだも、むだじゃないよ。150枚 たまると、面のかけらが もらえるんだ」', '「ひとつの遊びで 印を 3つ あつめると、面のかけらが ひとつ。印は、景品やぐらの『印帳』で 見られるよ」'],
  kozenigani: ['「チャリン。おみくじは 1日1回、ただ！ 朝になったら また 引けるよ」', '「遊びすぎたら、海をながめて ひとやすみ。花火は いつでも きれいだよ」'],
};
// お客の妖。[だれ, x, z, 向き, 大きさ]
export const GUESTS = [['kakiguma', -10.4, 5.2, -0.1, 1.45], ['denchi', -12.6, 1.1, -2.6, 1.4], ['dongurin', 11.9, 1.4, 2.7, 1.4], ['kozenigani', 7.6, 11.0, 1.9, 1.25]];
export function resolve(p, r = 0.36) {
  let x = p.x - YX, { z } = p; const l = Math.hypot(x, z), m = PLAZA - r;
  if (z > 16 && (Math.abs(x) < ROAD || l > PLAZA)) { const w = (z > 34 ? 1.25 : ROAD) - r; x = Math.max(-w, Math.min(w, x)); z = Math.min(z, PIER.z1 - r); } else if (l > m) { x *= m / l; z *= m / l; }
  for (const q of SHOPS) if (q.r) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), k = q.r + r; if (d < k) { x = q.x + (dx / d || 0) * k; z = q.z + (dz / d || 1) * k; } }
  for (const [, gx, gz] of GUESTS) { const dx = x - gx, dz = z - gz, d = Math.hypot(dx, dz), k = 0.55 + r; if (d < k) { x = gx + (dx / d || 0) * k; z = gz + (dz / d || 1) * k; } }
  if (z < -14.6 && Math.abs(x) < 9) z = -14.6;
  p.x = YX + x; p.z = z; return p;
}
export const areaOf = (x, z) => (z > 33 ? '宵あかりの桟橋' : z > 18 ? 'ともしび通り' : '宵あかり広場');
export function reach(p) {
  const x = p.x - YX; if (Math.hypot(x, p.z - 47.5) < 2.4) return { kind: 'boat', text: '船にのる', d: 1 };
  let best = null; for (const q of SHOPS) { const d = Math.hypot(x - q.sx, p.z - q.sz); if (d < 2.3 && (!best || d < best.d)) best = { kind: 'yoi', id: q.id, text: q.text, d }; } if (!best) for (const [id, gx, gz] of GUESTS) { const d = Math.hypot(x - gx, p.z - gz); if (d < 1.9) return { kind: 'guest', id, text: 'はなす', d }; } return best;
}
// カメラと主人公の間に店があるか（店のうしろや中へ、カメラが もぐらないように）
export function hides(x0, z0, x1, z1) { for (let i = 1; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8 - YX, z = z0 + (z1 - z0) * i / 8; if (SHOPS.some((q) => q.r && Math.hypot(x - q.x, z - q.z) < q.r + 0.7)) return true; } return false; }
