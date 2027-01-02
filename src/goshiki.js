// そめいろ村。五彩の島の南、船着き場から続く道ぞいにある 染め物の村。場所と住人の決まりだけ（画面を持たず、テストからも使う）。見た目は goshikiview.js
// 朝の鐘が鳴らないと、大水門の番人が目をさまさず、村の水路に水が来ない。水がもどると、水路も水車も 動きだす
const X0 = 1000, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const at = (x, z) => ({ x: X0 + x, z });
export const VILLAGE = { x: X0, z: 36, r: 17 }, GATE = { x: X0 - 16, z: 16.5, rot: 0.75 }, FLAT = 0.72, HALF = 1.5, EDGE = 3.3;
const turned = (o, a, b) => ({ x: o.x + a * Math.cos(o.rot) + b * Math.sin(o.rot), z: o.z - a * Math.sin(o.rot) + b * Math.cos(o.rot) });
// 大水門の入り口の戸と、出てきた時に立つ所
export const DOOR = turned(GATE, 2.8, 1.3), OUT = { ...turned(GATE, 2.9, 4.0), rot: GATE.rot };
// 水路。大水門から 村を通って、南の浜へ
export const CANAL = (() => { let p = [[-16.5, 18.9], [-14, 21.3], [-8, 24.8], [-3, 28.6], [3, 31], [8, 34], [10.4, 39], [10.5, 46], [11.2, 52], [12.4, 58], [13, 63]]; for (let k = 0; k < 3; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; o.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); } o.push(p.at(-1)); p = o; } return p.map(([x, z]) => [x + X0, z]); })();
// いちばん近い水路の点まで: d=きょり, x,z=その点, n=そこから見た外むき
export function canalAt(x, z) {
  let m = 1e9, b = null; if (x < X0 - 24 || x > X0 + 21 || z < 11 || z > 70) return { d: 99, x, z, n: [1, 0] };
  for (let i = 1; i < CANAL.length; i++) { const [a, c] = CANAL[i - 1], [e, f] = CANAL[i], u = e - a, v = f - c, t = Math.min(1, Math.max(0, ((x - a) * u + (z - c) * v) / (u * u + v * v))), px = a + u * t, pz = c + v * t, d = Math.hypot(x - px, z - pz); if (d < m) { m = d; b = { x: px, z: pz, u, v }; } }
  const l = Math.hypot(b.u, b.v) || 1, s = (x - b.x) * b.v - (z - b.z) * b.u >= 0 ? 1 : -1; return { d: m, x: b.x, z: b.z, n: [b.v / l * s, -b.u / l * s] };
}
export const rim = (z) => FLAT + 0.06 - 0.98 * sm(48, 60, z);                    // 水路のふちの高さ。浜へ むかって さがる
// 橋。わたる向き rot、長さの半分 l、はばの半分 w、まん中の高さ h
export const BRIDGES = [{ part: 'gs_bridge', ...at(-0.7, 29.55), rot: -0.34, l: 2.7, w: 1.45, h: 0.46 }, { part: 'gs_plank', ...at(10.45, 43.5), rot: 1.571, l: 2.6, w: 0.9, h: 0.13 }];
const onBridge = (x, z) => { for (const b of BRIDGES) { const dx = x - b.x, dz = z - b.z, v = dx * Math.sin(b.rot) + dz * Math.cos(b.rot), u = dx * Math.cos(b.rot) - dz * Math.sin(b.rot); if (Math.abs(v) < b.l && Math.abs(u) < b.w + 0.3) return { b, u, v }; } return null; };
// 地面: 村は たいらにならし、水路のぶんを ほる
export const inVillage = (x, z) => sm(1.25, 0.85, Math.hypot(x - VILLAGE.x, z - VILLAGE.z) / VILLAGE.r);
export function shape(x, z, h) {
  h = lerp(h, FLAT, inVillage(x, z) * sm(68, 50, z)); const g = Math.hypot(x - GATE.x, z - GATE.z); h = lerp(h, FLAT + 0.06, sm(11, 6, g)); const c = canalAt(x, z); if (c.d > 5) return h;
  h = lerp(h, rim(c.z) - 0.06, sm(4.6, 3.2, c.d)); return h - 1.3 * sm(2.7, 1.9, c.d);
}
// 人が歩く高さ。水路のふちの石だたみと、橋の上
export function deck(x, z, h) {
  if (x < X0 - 24 || x > X0 + 21 || z < 11 || z > 64) return h; const c = canalAt(x, z); if (c.d < EDGE) h = Math.max(h, rim(c.z));
  const q = onBridge(x, z); return q ? Math.max(h, rim(q.b.z) - 0.06 + 0.08 + q.b.h * (1 - (q.v / q.b.l) ** 2)) : h;
}
// 水路には はいれない。橋の上では らんかんの内がわへ
export function resolve(p, r = 0.36) {
  if (p.x < X0 - 24 || p.x > X0 + 21 || p.z < 11 || p.z > 64) return p; const q = onBridge(p.x, p.z), m = HALF + 0.12 + r;
  if (q && Math.abs(q.v) < q.b.l - 0.5) { const k = Math.max(-q.b.w + r, Math.min(q.b.w - r, q.u)) - q.u; if (Math.abs(q.u) < q.b.w + 0.1) { p.x += k * Math.cos(q.b.rot); p.z -= k * Math.sin(q.b.rot); return p; } }
  const c = canalAt(p.x, p.z); if (c.d < m && c.z < 60) { p.x = c.x + c.n[0] * m; p.z = c.z + c.n[1] * m; } return p;
}
// 建物 [部品, x, z, 向き, 当たり [横, 前, 半径]…]
const W = [[-1.4, 0, 2.3], [1.4, 0, 2.3]];
export const HOUSES = [
  ['gs_work', -9.6, 35.6, 1.35, [[-3.0, 0.4, 2.1], [0, 1.2, 1.7], [3.0, 0.4, 2.1]]], ['gs_house', -10.6, 45.4, 1.5, W], ['gs_house', -8.6, 53.2, 1.95, W], ['gs_house', 7.6, 23.4, -0.85, W], ['gs_house', 17.6, 37.2, -1.65, W], ['gs_house', 17.2, 46.4, -1.45, W],
  ['gs_gate', GATE.x - X0, GATE.z, GATE.rot, [[-4.6, -0.6, 1.9], [-2, -0.9, 2.0], [0.4, -0.9, 2.0], [2.8, -0.9, 2.1], [4.8, -0.6, 1.7], [5.2, 0.7, 1.0], [-5.2, 0.7, 1.0]]],
];
export const PROPS = [
  ['gs_rack', -4.9, 40.2, 1.25, 0], ['gs_rack2', 6.3, 50.2, -1.5, 0], ['gs_rack', 16.2, 27.6, -0.75, 0], ['gs_rack2', 16.4, 22.6, -0.7, 0], ['gs_vat_r', -4.6, 33.0, 0.6, 0.95], ['gs_vat_y', -5.4, 31.0, 1.3, 0.95], ['gs_vat_b', -4.0, 35.3, 0.2, 0.95], ['gs_stall', 4.6, 37.6, -1.2, 1.5],
  ['gs_banner', -2.6, 56, 0, 0.3], ['gs_banner', 3.0, 56, 0, 0.3], ['gs_banner', -2.9, 24.2, 0, 0.3], ['gs_banner', 2.4, 22.6, 0, 0.3], ['gs_lamp', -2.7, 48.6, 0, 0.35], ['gs_lamp', 3.0, 50.8, 0, 0.35], ['gs_lamp', -2.7, 42.9, 0, 0.35], ['gs_lamp', 2.6, 33.9, 0, 0.35], ['gs_lamp', -6.3, 22.2, 0, 0.35], ['gs_lamp', 13.9, 42.0, 0, 0.35],
  ['dw_urn', -7.0, 48.6, 0.5, 0.9], ['dw_urn', 14.0, 48.6, -0.7, 0.9], ['dw_barrel', 6.9, 38.9, 0.4, 0.5],
];
export const MILL = { ...at(5.55, 32.5), rot: 0.54 + 1.571 };                      // 水車。水路をまたぐ
export const SOLID = [...HOUSES.flatMap(([, x, z, rot, l]) => l.map(([a, b, r]) => ({ ...turned({ x: x + X0, z, rot }, a, b), r }))), ...PROPS.filter((q) => q[4]).map(([, x, z, , r]) => ({ x: x + X0, z, r })), ...PROPS.filter(([k]) => k.startsWith('gs_rack')).flatMap(([, x, z, rot]) => [-2.5, 2.5].map((a) => ({ ...turned({ x: x + X0, z, rot }, a, 0), r: 0.3 })))];
export const near = (x, z) => inVillage(x, z) > 0.35 || Math.hypot(x - GATE.x, z - GATE.z) < 9.5 || canalAt(x, z).d < 4.2;

// ---- 住人
export const PEOPLE = [
  { id: 'gs_aya', model: 'inn', name: '染め頭のアヤ', lx: -4.6, z: 37.7, rot: 1.1, dye: { '429c8a': '2f5f9e', d87e3c: 'e4503c', fca854: 'fff0d0' } },
  { id: 'gs_beni', model: 'child', name: '染め見習いのベニ', lx: 2.5, z: 26.4, rot: -0.5, dye: { e4665a: 'fff7e4', f6c03c: 'e4503c', '4e84c6': '8a5cc4', '5a669c': '2f5f9e' } },
  { id: 'gs_sumi', model: 'granny', name: '糸つむぎのスミ', lx: -6.4, z: 42.6, rot: 1.0, dye: { '8a6cb8': 'd8704a', f3d9ec: 'fff0c8', d9d4e2: 'f2ecf6' } },
  { id: 'gs_kiha', model: 'farmer', name: '草畑のキハダ', lx: 13.4, z: 45.3, rot: -1.0, dye: { cc544e: '4a9a58', '78483c': '7a5a34', fce4a2: 'ffe9a0', '8a5430': '6a4a30' } },
  { id: 'gs_nagi', model: 'guard', name: '水門番のナギ', lx: -9.4, z: 18.6, rot: 0.9, dye: { '4272ae': '7a56b8', d8deea: 'e8f0fa', e4a83c: 'f6bd3c', '6c4836': '3a3050' } },
].map((p) => ({ ...p, ...at(p.lx, p.z), stay: true, gs: true }));
// 0=水が来ない 1=水がもどった 2=朝の鐘も もどった
const WORDS = {
  gs_aya: [['そめいろ村へ、ようこそ。……と言いたいけれど、水路は このとおり、からっぽなの。', '朝の鐘が鳴ると、水門が あく。それが、百年つづいた この村の朝だったのよ。'], ['見て、この水！ かめも 布も、みんな 息をふきかえしたわ。', '染めたての ひもと 鈴が あるの。見ていって！'], ['鐘の音と、水の音。やっと、この村の朝が 帰ってきたわ。', 'あなたの布も、いつか 染めさせてね。……何色が 似あうかしら。']],
  gs_beni: [['ぼく、染め見習いの ベニ！ まぜる色は、ぜんぶ おぼえたよ。', '赤と青で むらさき、青と黄で みどり、赤と黄で だいだい！ ……でも、水がないと 染められないや。'], ['水だ、水だー！ 水車が まわってる！', 'あの大きな輪で、布を たたいて 洗うんだよ。ぼくより ずっと 力もち！'], ['毎朝、鐘といっしょに とび起きてるよ！', 'いつか ぼくの色を つくるんだ。名前は もう きめてある。「{you}いろ」！']],
  gs_sumi: [['糸車は まわるけどねえ。染める水が なくっちゃ、みんな まっ白のままさ。', '鐘の音がしない朝は、なんだか 一日が はじまらないよ。'], ['ほら、流れの音。糸も、よろこんで ふくらんどる。', '色はね、水が えらぶのさ。人は ちょっと 手つだうだけ。'], ['おはようさん。今日の鐘は、よくひびいたねえ。', '五色の綱で 鳴らす音は、五つ かさなって きこえるんだよ。耳を すましてごらん。']],
  gs_kiha: [['草畑も、からからだ。染め草は 水が いのちなのに。', '水門の中は、水かさで 道が かわる 迷路みたいな所でね。子どものころ、よく まよったもんだ。'], ['これで 畑が 生きかえる！ ありがとうよ！', 'あかねは 赤、きはだは 黄、あいは 青。島じゅうの色は、この三つから できてるんだ。'], ['朝つゆと 鐘の音。染め草は、その ふたつで 育つんだ。', '水門の輪には、もう さわったかい？ 水を 高くしたり 低くしたり、なかなか おもしろいだろう。']],
  gs_nagi: [['ここは 五彩の大水門。……鐘が鳴らないと、中の からくりが 目をさまさないんだ。', '番をして 十年。こんなに しずかな水門は、はじめてだ。'], ['いい音だろう？ 水門が、息をしている音だ。', '中は、いつでも 見ていってくれ。とりのこした 宝箱が あるかもしれないぞ。'], ['朝いちばんに デンデンと 鐘をつくのが、おれの 新しい仕事さ。', '「おはよう、じいちゃん」って 言うんだ。……へんじは ないけど、朝は ちゃんと 来るんだよな。']],
};
const FORGOT = ['おや、旅の人かい。そめいろ村へ、ようこそ。', '……ふしぎだな。この布、だれかと 染めた気がするのに。だれだったろう。'];
export const wordsOf = (id, n, lost) => (lost ? FORGOT : WORDS[id][n]);

// ---- 色まぜ。赤・黄・青の かめから、1つか2つ
export const DYES = { r: { name: 'あかね', color: '#e4503c' }, y: { name: 'きはだ', color: '#f8c63a' }, b: { name: 'あい', color: '#3a86dc' } };
export const MIX = { r: ['あか', '#e4503c'], y: ['きいろ', '#f8c63a'], b: ['あお', '#3a86dc'], ry: ['だいだい', '#f28a34'], by: ['みどり', '#4aae5c'], br: ['むらさき', '#8a5cc4'] };
export const mixOf = (l) => MIX[[...l].sort().join('')] || null;
