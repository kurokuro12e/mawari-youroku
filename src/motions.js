// 妖ごとの、攻撃と必殺技の動き（画面を持たない）。時刻と姿勢の表で、間はなめらかにつなぐ
// 姿勢: go=相手への近さ(0〜1) x/y=横・高さ(m) rx/ry/rz=足もとを軸にした回転 fx/fz=体のまん中を軸にした宙返り s=のび縮み
//       tw=ねじり be=おじぎ si=横へのしなり aR/aL=腕を前へふる oR/oL=腕を横へ上げる wR/wL=手首を前へたおす kR/kL/kC=足でける re=頭が前へのびる fl=羽ばたき
export const HIT = 0.2, BANG = 0.8;                                // 当たる瞬間（秒）。攻撃と必殺技
const P = Math.PI, T = P * 2, k = (t, o) => [t, o];
// ---- ふつうの攻撃: ためて(0.1) 当てて(0.2) もどる(0.56)
const hit = (a, b, c = {}) => [k(0.10, a), k(HIT, b), k(0.31, { ...b, ...c })];
export const ATTACK = {
  chochiko: hit({ go: -0.05, be: -0.4, s: -0.10 }, { go: 0.34, y: 0.16, be: 0.75, s: 0.08 }),                    // 頭つき
  chochiko2: hit({ tw: -0.6, aR: 1.1, wR: -0.5, be: -0.15 }, { go: 0.30, y: 0.08, tw: 0.7, aR: 0.5, wR: 1.3, be: 0.25 }),          // たいまつをふりおろす
  chochiko3: hit({ tw: 0.7, aR: 0.3, aL: -0.7 }, { go: 0.36, y: 0.10, tw: -0.9, aL: 1.7, be: 0.2 }, { tw: 0.8, aR: 1.7, aL: 0.3 }),   // 左右の爪火
  haniusa: hit({ y: 0.42, s: 0.12, oR: 0.8, oL: 0.8 }, { go: 0.30, y: 0, s: -0.24, be: 0.2 }),                    // はねて、どすん
  haniusa2: hit({ tw: -0.6, aR: 1.2, wR: -0.5, be: -0.2 }, { go: 0.30, tw: 0.5, aR: 0.4, wR: 1.3, be: 0.35 }),       // すきで打つ
  haniusa3: hit({ go: -0.06, tw: -0.7, aR: -0.25, wR: 1.1 }, { go: 0.42, tw: 0.6, aR: 0.55, wR: 1.95, aL: -0.4, be: 0.2 }),   // やりを突く
  kasakura: hit({ s: -0.18, ry: -0.8 }, { go: 0.28, y: 0.18, ry: T * 0.6, s: 0.08 }, { ry: T }).concat([k(0.56, { ry: T })]),            // かさ回し
  kasakura2: hit({ tw: -0.9, si: 0.2, aR: 0.8, wR: -0.3 }, { go: 0.28, y: 0.08, tw: 1.0, si: -0.25, be: 0.2, aR: 0.4, wR: 1.2 }),   // ふでで、はらう
  kasakura3: hit({ tw: -0.5, aR: 1.0, wR: -0.4, be: -0.2 }, { go: 0.24, tw: 0.5, aR: 0.4, wR: 1.3, be: 0.3 }),      // つえで打つ
  kazekomori: hit({ y: 0.28, rx: -0.3, fl: 1 }, { go: 0.48, y: -0.08, rx: 0.55, rz: 0.35, fl: 0.4 }),             // 急降下
  kazekomori2: hit({ y: 0.30, rx: -0.35, rz: -0.4, fl: 1 }, { go: 0.50, y: 0, rx: 0.5, rz: 0.5, fl: 0.3 }),
  denchi: hit({ s: -0.16, be: -0.5 }, { go: 0.22, be: 0.95, re: 0.12 }),                                          // かみつく
  denchi2: hit({ be: -0.45, tw: -0.4, aR: -0.5 }, { go: 0.24, be: 0.75, tw: 0.4, aR: 1.0, aL: 0.6 }),
  karebaku: hit({ go: -0.06, rx: 0.12 }, { go: 0.36, y: 0.06, rx: -0.28, re: 0.12 }),                             // 鼻でかち上げ
  karebaku2: hit({ tw: -0.6, aR: -0.5 }, { go: 0.26, y: 0.08, tw: 0.7, aR: 1.3, be: 0.25 }),
  kakiguma: hit({ rx: -0.30, s: 0.08 }, { go: 0.30, y: 0.08, rx: 0.5, s: -0.08 }),                                // もたれかかる
  kakiguma2: hit({ tw: -0.8, aR: -0.5, oR: 0.5 }, { go: 0.32, tw: 0.9, aR: 1.5, be: 0.3 }),                       // ごう腕
  dongurin: hit({ s: -0.16, fx: -0.5 }, { go: 0.40, y: 0.10, fx: T * 0.75 }, { fx: T, go: 0.3 }).concat([k(0.56, { fx: T })]),          // ころがり
  dongurin2: hit({ aL: -0.6, be: -0.3, s: -0.06 }, { go: 0.34, aL: 1.5, be: 0.45, tw: -0.4, s: 0.06 }, { aL: 1.2 }),             // 大つえで ぽかり
  kozenigani: hit({ x: -0.12, tw: -0.4, oR: 0.5, oL: 0.5 }, { go: 0.34, x: 0.05, tw: 0.35, aR: 1.1, aL: 1.1 }),   // はさむ
  kozenigani2: hit({ x: -0.18, oR: 0.8, oL: 0.8, rx: -0.12 }, { go: 0.44, x: 0.08, aR: 1.4, aL: 1.4, rx: 0.12, s: -0.05 }, { aR: 1.1, aL: 1.1 }),   // 大ばさみで ばちん
  kakashimaru: hit({ y: 0.10, tw: -0.9, s: -0.10 }, { go: 0.32, y: 0.12, tw: 1.3, rz: -0.12 }, { tw: 1.6 }),               // とびはねて、うでを ぶんと回す
  kakashimaru2: hit({ go: -0.10, tw: -0.9, aR: -0.2, wR: 1.2, be: -0.15 }, { go: 0.52, y: 0.06, tw: 0.7, aR: 0.55, wR: 1.75, oL: 0.5, be: 0.3, s: 0.05 }, { aR: 0.45, go: 0.46 }),              // 大やりで ひとつき
  momoguruma: hit({ y: 0.34, rx: -0.3, oR: 0.4, oL: 0.4 }, { go: 0.46, y: 0.05, rx: 0.55, rz: 0.3, aR: 0.4, aL: 0.4 }),   // ひまくで すべり下りる
  momoguruma2: hit({ y: 0.55, rx: -0.5, oR: 0.6, oL: 0.6, s: 0.06 }, { go: 0.62, y: 0.08, rx: 0.75, fz: 0, aR: 0.9, aL: 0.9, s: -0.08 }, { go: 0.5, y: 0.25 }),   // 高くから 急こうか
  yuokegame: hit({ go: -0.06, rx: -0.14, re: -0.06 }, { go: 0.34, rx: 0.20, re: 0.16 }),                        // 首をのばして、こつん
  yuokegame2: hit({ rx: -0.46, y: 0.20, be: -0.3, re: -0.05 }, { go: 0.40, y: 0, rx: 0.16, be: 0.25, s: -0.14, re: 0.14 }, { s: -0.05 }),          // 前足をあげて、どすんと ふみつける
  kamaimori: hit({ go: -0.08, rx: -0.14, tw: -0.3 }, { go: 0.44, y: 0.04, rx: 0.16, tw: 0.35, re: 0.10 }),        // ふみこんで かみつく
  kamaimori2: hit({ go: -0.14, rx: -0.26, tw: -0.7, be: -0.5, re: -0.08 }, { go: 0.58, y: 0.08, rx: 0.24, tw: 0.6, be: 0.35, re: 0.24, s: 0.06 }, { re: 0.16, tw: -0.2 }),   // 長い首で、がぶり
  kamakurashi: hit({ rx: -0.28, y: 0.14, s: 0.06 }, { go: 0.34, y: 0, rx: 0.16, s: -0.12 }, { go: 0.30 }),         // すべりこんで、家ごと どすん
  kamakurashi2: hit({ rx: -0.55, y: 0.14, aR: 1.3, aL: 1.3, be: -0.3, s: 0.08 }, { go: 0.46, y: 0, rx: 0.30, aR: 0.2, aL: 0.2, be: 0.45, s: -0.12, re: 0.12 }, { rx: 0.20 }),  // のび上がって、氷の牙を ふりおろす
  andokojo: hit({ be: -0.3, oR: 0.6, oL: 0.6, y: 0.10 }, { go: 0.36, y: 0.12, be: 0.5, aR: 0.9, aL: 0.9, tw: 0.3 }),   // ひょうし木で、カチン
  andokojo2: hit({ tw: -0.9, aL: -0.7, y: 0.14 }, { go: 0.42, y: 0.16, tw: 0.9, aL: 1.5, aR: 0.5, be: 0.2 }, { tw: 1.1 }),      // 雪の杖を ひとふり
  kagitcho: hit({ tw: 0.8, aL: -0.4, be: -0.2 }, { go: 0.32, y: 0.14, tw: -0.9, aL: 1.4, be: 0.4 }),              // 鍵でたたく
  kagitcho2: hit({ go: 0.10, y: 0.30, tw: 0.9, aR: -0.9 }, { go: 0.58, y: 0.10, tw: -1.0, aR: 1.6, be: 0.3 }, { go: 0.5, tw: -1.2 }),   // すがたを消すほど はやく、鍵で きりぬける
  gouga: hit({ go: -0.10, rx: 0.12, s: -0.06 }, { go: 0.46, rx: -0.22, re: 0.08 }),                               // 突進
  suiryu: hit({ ry: -0.7, si: 0.2 }, { go: 0.24, ry: P * 0.95, si: -0.2 }, { ry: P * 1.3 }).concat([k(0.56, { ry: T })]),               // しっぽ打ち
  rengesou: hit({ s: -0.10, be: -0.2 }, { go: 0.36, y: 0.24, rx: 0.25, be: 0.25 }),                               // 花とび
  tenshou: hit({ go: -0.06, ry: -0.9, y: 0.12 }, { go: 0.40, ry: T * 0.55, y: 0.10, rx: 0.18 }, { ry: T }).concat([k(0.56, { ry: T })]),   // 雲にのって棒をふる
  shamo: hit({ s: -0.14, be: 0.2, kL: -0.5 }, { go: 0.42, y: 0.32, rx: -0.6, fl: 1, kL: 0.5, kR: 0.7 }),                 // けづめげり
  sagi: hit({ s: 0.08, be: -0.45 }, { go: 0.24, be: 0.95, re: 0.15 }),                                            // くちばし
  raizuku: hit({ y: 0.26, s: 0.10, fl: 1 }, { go: 0.32, y: 0, rx: 0.35, s: -0.12 }),                              // のしかかり
  fubuki: hit({ y: 0.34, rx: -0.4, fl: 1 }, { go: 0.52, y: 0.02, rx: 0.35, rz: -0.35 }),                          // つかみかかる
  yata: hit({ tw: -0.6, be: -0.2, kC: -0.4 }, { go: 0.32, y: 0.16, rx: -0.4, tw: 0.4, fl: 0.8, kC: 0.7 }),           // 三本足のけり
  houou: hit({ y: 0.24, si: 0.15, fl: 0.6 }, { go: 0.24, y: 0.05, rx: 0.4, fl: 1.4 }),                            // 羽の風
  hizan: hit({ rz: -0.7, x: -0.2, fl: 0.6 }, { go: 0.52, x: 0.12, rz: 0.9, ry: 0.4 }),                            // すれちがい斬り
  enten: hit({ go: -0.06, rx: -0.10, hd: -0.35, el: 0.5, aR: 0.5, aL: 0.5, ja: 0.4 }, { go: 0.42, rx: 0.16, hd: 0.75, el: 1, aR: -0.2, aL: -0.2, ja: 1 }, { hd: -0.6, rx: -0.16, el: 0.7 }),   // 大角ですくい上げる
  touten: hit({ go: -0.08, hd: 0.55, rx: 0.03, kR: 0.8 }, { go: 0.46, hd: 0.25, rx: 0.05, ja: 0.6 }, { hd: -0.75, rx: -0.10, ja: 1 }),   // ひづめでかき、角で突き上げる
  kouten: hit({ go: -0.05, hd: -0.35, rx: -0.16, kR: 1.5, ja: 0.8 }, { go: 0.34, hd: 0.45, rx: 0.12, kR: -0.5, s: -0.06, ja: 1 }, { hd: -0.2, rx: -0.02, ja: 1 }),   // 前足をふり上げ、大地をふみぬく
  kakegane: hit({ tw: -0.7, aR: -0.5, oR: 0.4, x: -0.12 }, { go: 0.40, x: 0.10, y: 0.10, tw: 0.9, aR: 1.5, wR: 0.6, be: 0.15 }, { tw: 1.1, aL: 0.8 }),   // すべりこんで、札で なぎはらう
  koga: hit({ go: -0.08, rx: -0.10, s: -0.10 }, { go: 0.42, y: 0.16, rx: 0.28, re: 0.12 }),                       // かみつき
  itoguri: hit({ rx: -0.42, y: 0.05, aR: 0.7, aL: 0.6 }, { go: 0.30, rx: 0.2, s: -0.08, aR: -0.7, aL: -0.8 }),       // 前あしで突く
  hizuchi: hit({ tw: -0.7, aR: -0.6 }, { go: 0.32, tw: 0.9, aR: 1.6, rx: 0.15 }),                                 // 鉄のこぶし
  quadra: hit({ tw: -0.8, aR: -0.7, oR: 0.6 }, { go: 0.40, tw: 0.9, aR: 1.3, be: 0.2 }),                          // ひと太刀
  wasure2: hit({ y: 0.16, aR: -0.9, aL: -0.9, be: -0.25 }, { go: 0.42, y: 0.02, aR: 1.3, aL: 1.3, be: 0.45 }), wasurete: hit({ y: -0.10, be: -0.35 }, { go: 0.5, y: 0.06, be: 0.7 }),
  wasure: hit({ y: 0.10, aR: -0.6, aL: -0.6, be: -0.2 }, { go: 0.30, y: 0.04, aR: 1.1, aL: 1.1, be: 0.35 }),       // 長いそでで つつみこむ
  iwato: [k(0.10, { aR: 0.9, tw: 0.25, rx: -0.05 }), k(HIT, { aR: 0.75, go: 0.14, tw: -0.25, rx: 0.08, ja: 0.5 }), k(0.42, { aR: 0.5, go: 0.10, tw: -0.15, rx: 0.06 }), k(0.8, {})],   // 大きな手の指さきで、ずんと つく
  kazenushi: hit({ tw: -0.5, oR: 0.6, s: 0.05 }, { go: 0.24, tw: 0.6, aR: 1.0, aL: 0.7, be: 0.3 }),
};
// ---- 必殺技: 大きくためて、0.8秒で決まる
export const WAZA = {
  chochiko: [k(0.22, { s: -0.22, be: -0.3 }), k(0.55, { s: 0.22, y: 0.45, ry: P }), k(BANG, { go: 0.78, y: 0.10, ry: T, be: 0.8, s: 0 }), k(1.0, { go: 0.72, s: -0.18, be: 0.3 }), k(1.5, { ry: T })],
  chochiko2: [k(0.3, { tw: -1.0, aR: -0.7, be: -0.25 }), k(0.55, { y: 0.55, ry: P, aR: 1.0, tw: -0.6 }), k(BANG, { go: 0.72, y: 0.05, ry: T, tw: 0.8, aR: 0.6, wR: 1.4, be: 0.4 }), k(1.05, { go: 0.66, tw: 0.6, aR: 0.4, wR: 1.3 }), k(1.5, { ry: T })],
  chochiko3: [k(0.25, { s: -0.12, be: 0.35, aR: 0.4, aL: 0.4 }), k(0.5, { y: 0.55, ry: T * 0.6, oR: 1.1, oL: 1.1 }), k(BANG, { y: 0.75, go: 0.2, ry: T * 2, oR: 1.3, oL: 1.3 }), k(1.05, { y: 0.35, ry: T * 2.75, oR: 1.0, oL: 1.0 }), k(1.55, { ry: T * 3 })],
  haniusa: [k(0.2, { y: 0.4, s: 0.14, oR: 0.9, oL: 0.9 }), k(0.38, { y: 0, s: -0.36 }), k(0.5, { s: -0.34, x: 0.06 }), k(0.6, { s: -0.36, x: -0.06 }), k(0.68, { s: -0.36, x: 0 }), k(BANG, { y: 0.35, s: 0.24, oR: 1.1, oL: 1.1 }), k(1.1, { y: 0, s: -0.1 }), k(1.4, {})],
  haniusa2: [k(0.3, { aR: 1.3, be: -0.35, s: 0.08 }), k(0.55, { y: 0.55, aR: 1.6, aL: 1.6, wR: -0.4, be: -0.4 }), k(BANG, { y: 0, aR: 0.5, aL: 0.6, wR: 1.7, be: 0.55, s: -0.14 }), k(1.1, { aR: 0.4, aL: 0.4, wR: 1.6, be: 0.5 }), k(1.5, {})],
  haniusa3: [k(0.25, { tw: -0.6, aR: 0.4, wR: 0.4 }), k(0.55, { y: 0.30, aR: 1.0, wR: 1.0, aL: 0.8, be: -0.3, s: 0.08 }), k(BANG, { y: 0, aR: 0, wR: 0, aL: 0.4, be: 0.25, s: -0.12 }), k(1.15, { oL: 0.7, s: 0.03 }), k(1.55, {})],
  kasakura: [k(0.2, { s: -0.25 }), k(0.5, { y: 0.55, ry: T, s: 0.12 }), k(BANG, { y: 0.75, ry: T * 2.2, s: 0.05 }), k(1.15, { y: 0.35, ry: T * 2.9 }), k(1.5, { ry: T * 3, s: 0 })],
  kasakura2: [k(0.25, { tw: -1.1, si: 0.3, aR: 0.8, wR: 0.4 }), k(0.45, { tw: 1.0, si: -0.3, y: 0.12, aR: 0.3, wR: 1.1 }), k(0.62, { tw: -0.9, si: 0.25, y: 0.2, aR: 1.0, wR: 0.2 }), k(BANG, { tw: 0.5, y: 0.4, si: 0, be: -0.25, s: 0.10, aR: 1.5, wR: 1.0, oL: 0.9 }), k(1.15, { y: 0.1, be: -0.15, aR: 1.0, wR: 0.8 }), k(1.5, {})],
  kasakura3: [k(0.3, { be: 0.3, aR: -0.3, wR: 0.2, s: -0.06 }), k(0.6, { y: 0.35, aR: 1.1, wR: 1.0, aL: 0.9, be: -0.3, si: 0.2 }), k(BANG, { y: 0.45, aR: 1.4, wR: 1.3, aL: 1.3, oL: 0.5, be: -0.3, si: -0.2, tw: 0.3 }), k(1.2, { y: 0.2, aR: 0.8, wR: 0.7, aL: 0.6, tw: -0.3 }), k(1.6, {})],
  kazekomori: [k(0.25, { x: -0.6, y: 0.5, rz: 0.6, fl: 1.2 }), k(0.55, { x: 0.7, y: 0.7, rz: -0.7, go: 0.2, fl: 1.2 }), k(BANG, { x: 0, y: 0.25, go: 0.7, rz: 0, rx: 0.5, fl: 1.6 }), k(1.1, { y: 0.55, go: 0.4, rx: -0.3, fl: 1 }), k(1.5, {})],
  kazekomori2: [k(0.28, { y: 0.7, rx: -0.5, fl: 1.4 }), k(0.55, { y: 0.8, fz: P, go: 0.25 }), k(BANG, { y: 0.15, fz: T, go: 0.75, rx: 0.5, fl: 1.5 }), k(1.1, { y: 0.6, go: 0.45, rx: -0.4, fl: 1, fz: T }), k(1.55, { fz: T })],
  denchi: [k(0.3, { s: -0.32 }), k(0.4, { s: -0.32, x: 0.05 }), k(0.48, { s: -0.32, x: -0.05 }), k(0.6, { s: 0.30, y: 0.4, be: -0.5, x: 0 }), k(BANG, { go: 0.62, y: 0.12, be: 1.0, re: 0.2, s: 0.05 }), k(1.05, { go: 0.55, be: 0.6 }), k(1.5, {})],
  denchi2: [k(0.28, { s: -0.14, be: 0.4, aR: 0.8, aL: 0.8 }), k(0.55, { y: 0.8, fx: P * 1.1, go: 0.15 }), k(BANG, { y: 0.35, fx: T, go: 0.42, be: 0.6, aR: 1.5, aL: 1.5 }), k(1.1, { go: 0.3, be: -0.4, oR: 1, oL: 1, fx: T }), k(1.55, { fx: T })],
  karebaku: [k(0.18, { y: 0.16, rz: 0.12 }), k(0.32, { y: 0, rz: 0, s: -0.1 }), k(0.46, { y: 0.18, rz: -0.12 }), k(0.6, { y: 0, rz: 0, s: -0.14 }), k(BANG, { y: 0.2, rx: -0.45, s: 0.10 }), k(1.1, { rx: -0.35, y: 0.05 }), k(1.5, {})],
  karebaku2: [k(0.25, { tw: -0.8, aR: 0.5, aL: -0.4, s: -0.06 }), k(0.45, { tw: 0.8, aR: -0.4, aL: 0.5 }), k(0.62, { s: -0.14, be: 0.35 }), k(BANG, { y: 0.45, s: 0.14, oR: 0.8, oL: 0.8, be: -0.25 }), k(1.1, { y: 0.05, s: -0.06, oR: 0.5, oL: 0.5 }), k(1.5, {})],
  kakiguma: [k(0.22, { rz: 0.3 }), k(0.42, { rz: -0.3 }), k(0.6, { rz: 0, s: -0.26 }), k(BANG, { y: 0.4, s: 0.20 }), k(1.05, { y: 0, s: -0.16 }), k(1.4, {})],
  kakiguma2: [k(0.3, { aR: 0.7, aL: 0.7, be: -0.4, s: 0.06 }), k(0.55, { y: 0.6, go: 0.25, aR: 1.1, aL: 1.1, be: -0.45 }), k(BANG, { y: 0, go: 0.5, aR: 0.7, aL: 0.7, be: 0.7, s: -0.16 }), k(1.1, { go: 0.45, be: 0.5, aR: 0.6, aL: 0.6 }), k(1.6, {})],
  dongurin: [k(0.2, { y: 0.25, rz: 0.25, oR: 0.8 }), k(0.38, { y: 0, rz: -0.25, oL: 0.8 }), k(0.56, { y: 0.45, fz: P, oR: 0.5, oL: 0.5 }), k(BANG, { y: 0.35, fz: T, oR: 1.2, oL: 1.2, s: 0.10 }), k(1.05, { y: 0, s: -0.12, fz: T }), k(1.45, { fz: T })],
  dongurin2: [k(0.18, { aR: 1.0, be: -0.2 }), k(0.28, { aR: 0.2, be: 0.1, s: -0.05 }), k(0.38, { aR: 1.0, be: -0.2 }), k(0.48, { aR: 0.2, be: 0.1, s: -0.05 }), k(0.64, { y: 0.40, aL: 1.4, oR: 1.0, be: -0.3 }), k(BANG, { y: 0, aL: 0.8, oR: 1.2, s: -0.10 }), k(1.1, { rz: 0.12, oR: 0.8, aL: 1.0 }), k(1.35, { rz: -0.12, oR: 0.8, aL: 1.0 }), k(1.65, {})],   // ぽん、ぽん。腹つづみで 大おんど
  kozenigani: [k(0.2, { x: -0.45, rz: 0.1, oR: 0.6 }), k(0.4, { x: 0.45, rz: -0.1, oL: 0.6 }), k(0.58, { x: 0, y: 0.5, ry: P, go: 0.35 }), k(BANG, { go: 0.76, y: 0.1, ry: T, aR: 1.4, aL: 1.4 }), k(1.05, { go: 0.7, aR: 0.4, aL: 0.4 }), k(1.5, { ry: T })],
  kozenigani2: [k(0.18, { x: -0.5, rz: 0.08, oR: 0.8 }), k(0.36, { x: 0.5, rz: -0.08, oL: 0.8 }), k(0.56, { x: 0, y: 0.45, rx: -0.5, oR: 1.1, oL: 1.1, go: 0.20 }), k(BANG, { go: 0.70, y: 0.04, rx: 0.30, aR: 1.7, aL: 1.7, s: -0.08 }), k(1.1, { go: 0.60, rx: 0.10, aR: 0.8, aL: 0.8 }), k(1.6, {})],   // 横ばしりで まどわせ、大判ごと のしかかる
  kakashimaru: [k(0.16, { y: 0.35, s: 0.06 }), k(0.3, { y: 0, s: -0.16 }), k(0.46, { y: 0.45, ry: P, s: 0.08 }), k(0.62, { y: 0.1, ry: T, s: -0.08 }), k(BANG, { y: 0, ry: T, oR: 0.7, oL: 0.7, s: 0.12 }), k(1.1, { ry: T, oR: 0.5, oL: 0.5 }), k(1.5, { ry: T })],   // とんで回って、大きく通せんぼ
  kakashimaru2: [k(0.18, { y: 0.30, aR: 0.6 }), k(0.32, { y: 0, s: -0.14, aR: -0.4 }), k(0.5, { y: 0.55, ry: P, aR: 1.0, oL: 0.8 }), k(0.66, { y: 0.35, ry: T, aR: 1.8 }), k(BANG, { y: 0, ry: T, aR: 0.9, oR: 0.6, oL: 1.0, s: 0.12, be: -0.15 }), k(1.15, { ry: T, oL: 0.7, aR: 0.6 }), k(1.6, { ry: T })],   // やりを地につき、稲穂の陣をしく
  momoguruma: [k(0.2, { s: -0.2, be: 0.3 }), k(0.45, { y: 0.75, ry: P, oR: 0.5, oL: 0.5 }), k(0.64, { y: 0.9, ry: T, rz: 0.2, aR: 0.8, aL: 0.8 }), k(BANG, { y: 0.35, ry: T * 1.5, go: 0.5, rx: 0.45, aR: 1, aL: 1 }), k(1.1, { y: 0.2, ry: T * 2, go: 0.35 }), k(1.6, { ry: T * 2 })],   // つむじ風になって まわる
  momoguruma2: [k(0.2, { s: -0.16, be: 0.3, aR: 0.5, aL: 0.5 }), k(0.42, { y: 1.0, ry: P, oR: 0.7, oL: 0.7 }), k(0.62, { y: 1.15, ry: T, rx: -0.3, oR: 0.9, oL: 0.9 }), k(BANG, { y: 0.45, ry: T * 2, go: 0.45, rx: 0.5, aR: 1.2, aL: 1.2, s: 0.08 }), k(1.15, { y: 0.35, ry: T * 3, go: 0.35 }), k(1.7, { ry: T * 3 })],   // まい上がり、たつまきになって 落ちる
  yuokegame: [k(0.25, { s: -0.14, re: -0.08 }), k(0.45, { rz: 0.16, y: 0.06 }), k(0.62, { rz: -0.16, y: 0.06 }), k(BANG, { s: 0.16, y: 0.22, re: 0.14 }), k(1.05, { y: 0, s: -0.10 }), k(1.5, {})],   // ざぶん、と湯をゆらす
  yuokegame2: [k(0.25, { rx: 0.12, s: -0.14, be: 0.4, re: -0.06 }), k(0.48, { rx: -0.55, y: 0.30, be: -0.5, re: 0.08 }), k(0.64, { rx: -0.66, y: 0.40, rz: 0.08, be: -0.6 }), k(BANG, { rx: 0.14, y: 0, be: 0.3, s: -0.20, re: 0.16 }), k(1.05, { s: 0.12, be: -0.4, re: 0.06 }), k(1.3, { s: -0.04 }), k(1.65, {})],   // 立ち上がって どすん。湯が ふき上がる
  kamaimori: [k(0.25, { s: -0.16, rx: 0.10, go: -0.08 }), k(0.4, { s: -0.16, x: 0.04 }), k(0.52, { s: -0.18, x: -0.04 }), k(0.66, { rx: -0.34, y: 0.12, s: 0.08 }), k(BANG, { go: 0.28, rx: 0.12, s: 0.18, re: 0.12 }), k(1.1, { go: 0.24, s: 0.04 }), k(1.6, {})],   // 息をためて、窯から どかん
  kamaimori2: [k(0.24, { s: -0.14, rx: 0.16, be: 0.5, go: -0.12, re: -0.08 }), k(0.40, { s: -0.12, x: 0.10, rx: 0.10, be: 0.4, tw: 0.6, go: -0.12 }), k(0.52, { s: -0.06, x: -0.10, rx: -0.15, tw: -0.6, go: -0.12 }), k(0.68, { rx: -0.72, y: 0.34, s: 0.10, be: -0.7, re: 0.06 }), k(BANG, { go: 0.38, y: 0, rx: 0.16, be: 0.30, s: 0.12, re: 0.28 }), k(1.0, { go: 0.38, rx: 0.08, be: 0.1, tw: 0.45, re: 0.24 }), k(1.25, { go: 0.34, rx: 0.06, be: 0.1, tw: -0.45, re: 0.20 }), k(1.7, {})],   // 三つの窯を たきあげて 立ち上がり、火を なぎはらう
  kamakurashi: [k(0.22, { rz: 0.14 }), k(0.42, { rz: -0.14 }), k(0.6, { s: -0.22 }), k(BANG, { y: 0.30, s: 0.20, rx: -0.12 }), k(1.05, { y: 0, s: -0.14 }), k(1.45, {})],
  kamakurashi2: [k(0.20, { rz: 0.16, aR: 1.0, tw: 0.3 }), k(0.38, { rz: -0.16, aL: 1.0, tw: -0.3 }), k(0.60, { rx: -0.75, y: 0.42, aR: 1.8, aL: 1.8, oR: 0.4, oL: 0.4, be: -0.5, s: 0.12 }), k(BANG, { rx: 0.18, y: 0, be: 0.5, s: -0.20, aR: 0.1, aL: 0.1 }), k(1.05, { s: 0.12, rx: -0.20, be: -0.35, oR: 0.6, oL: 0.6 }), k(1.3, { s: -0.03, oR: 0.3, oL: 0.3 }), k(1.65, {})],   // 両ひれで 地をうち、雪の城を たてる
  andokojo: [k(0.2, { be: 0.25, aR: 0.9, aL: 0.9 }), k(0.34, { be: -0.1, oR: 0.6, oL: 0.6 }), k(0.46, { be: 0.25, aR: 1.0, aL: 1.0 }), k(0.62, { y: 0.45, ry: P, oR: 0.8, oL: 0.8 }), k(BANG, { y: 0.10, ry: T, s: 0.12, be: -0.25, oR: 1.0, oL: 1.0 }), k(1.1, { ry: T, be: -0.1 }), k(1.5, { ry: T })],   // カチ、カチと鳴らして、灯りをかかげる
  andokojo2: [k(0.22, { be: 0.35, aL: 0.5, tw: 0.4 }), k(0.42, { y: 0.35, ry: P, aL: 1.0, oR: 0.8 }), k(0.60, { y: 0.60, ry: T, aL: 1.8, oR: 1.0, be: -0.2 }), k(BANG, { y: 0.30, ry: T, aL: 2.1, oR: 1.2, be: -0.35, s: 0.10 }), k(1.2, { y: 0.12, ry: T, aL: 1.5, oR: 0.8, be: -0.2 }), k(1.65, { ry: T })],   // 杖を かかげて、極光を よぶ
  kagitcho: [k(0.25, { s: -0.2, tw: 0.8, aL: -0.5 }), k(0.55, { y: 0.7, ry: P * 1.2, aL: 1.0 }), k(BANG, { y: 0.1, ry: T, aL: 1.8, be: 0.35 }), k(0.95, { y: 0, tw: -0.8, aL: 1.6, s: -0.1 }), k(1.5, { ry: T })],
  kagitcho2: [k(0.20, { s: -0.16, be: 0.4, aR: 0.6, aL: 0.6 }), k(0.40, { y: 1.0, fx: P, aR: 0.4, aL: 0.4, s: -0.06 }), k(0.58, { y: 0.9, fx: T, oR: 1.0, oL: 1.0 }), k(BANG, { y: 0.02, fx: T, aR: 1.5, aL: 1.5, be: 0.35, s: -0.12 }), k(1.15, { fx: T, aR: 1.1, aL: 1.1, be: 0.1, tw: 0.4 }), k(1.6, { fx: T })],   // 宙返りして 印をむすび、千の鍵を ひらく
  gouga: [k(0.16, { go: -0.10, rx: 0.10 }), k(0.3, { go: -0.05, rx: 0 }), k(0.46, { go: -0.20, rx: 0.16, s: -0.10 }), k(BANG, { go: 0.86, rx: -0.12, re: 0.12, s: 0 }), k(0.98, { go: 0.82, y: 0.25, rx: -0.45 }), k(1.6, {})],
  suiryu: [k(0.3, { be: 0.25, s: -0.12, si: 0.25 }), k(0.55, { rx: -0.40, y: 0.15, si: -0.25 }), k(BANG, { rx: -0.55, y: 0.35, si: 0.1, s: 0.10 }), k(1.05, { rx: 0, y: 0, be: 0.35, s: -0.10 }), k(1.5, {})],
  rengesou: [k(0.25, { be: 0.4, s: -0.08 }), k(0.55, { y: 0.55, ry: P, rx: -0.2 }), k(BANG, { y: 0.75, ry: T, rx: -0.3, s: 0.06 }), k(1.15, { y: 0.1, be: 0.3 }), k(1.55, { ry: T })],
  tenshou: [k(0.25, { go: -0.08, y: 0.45, ry: -0.8 }), k(0.55, { y: 0.55, ry: T * 1.2, go: 0.3 }), k(BANG, { y: 0.25, ry: T * 2.6, go: 0.62, rx: 0.2 }), k(1.05, { y: 0.35, ry: T * 3.7, go: 0.5 }), k(1.6, { ry: T * 4 })],
  shamo: [k(0.22, { s: -0.20, be: 0.35 }), k(0.55, { y: 0.95, fx: -P, go: 0.3, fl: 1.2 }), k(BANG, { y: 0.40, fx: -T, go: 0.80, rx: -0.7, fl: 1.5, kL: 0.5, kR: 0.8 }), k(1.0, { y: 0.25, go: 0.66, rx: -0.3, fx: -T }), k(1.5, { fx: -T })],
  sagi: [k(0.3, { be: 0.5, s: -0.08 }), k(0.55, { be: -0.3, s: 0.10, ry: P, y: 0.15, fl: 1.2 }), k(BANG, { ry: T, y: 0.40, be: -0.35, s: 0.12, fl: 1.8 }), k(1.15, { y: 0.08, be: 0.15, fl: 0.8 }), k(1.55, { ry: T })],
  raizuku: [k(0.25, { s: -0.18, fl: 0.3 }), k(0.55, { s: 0.16, y: 0.35, fl: 1.5, tw: 0.5 }), k(BANG, { y: 0.05, s: -0.12, fl: 2, tw: -0.4 }), k(1.1, { s: 0.10, fl: 1.2 }), k(1.5, {})],
  fubuki: [k(0.28, { y: 0.9, rx: -0.6, fl: 1.6 }), k(0.55, { y: 1.05, fz: P, go: 0.25 }), k(BANG, { y: 0.02, go: 0.88, fz: T, rx: 0.7 }), k(1.05, { y: 0.8, go: 0.5, rx: -0.5, fl: 1.4, fz: T }), k(1.6, { fz: T })],
  yata: [k(0.3, { be: 0.55, fl: 0.2 }), k(0.55, { be: -0.3, y: 0.35, tw: 0.6, fl: 1.4 }), k(BANG, { y: 0.55, be: -0.25, tw: -0.3, rx: -0.15, fl: 2 }), k(1.15, { y: 0.05, be: 0.4 }), k(1.55, {})],
  houou: [k(0.3, { y: -0.05, be: 0.4, fl: 0.4 }), k(0.58, { y: 0.75, ry: P, si: 0.25, fl: 1.6 }), k(BANG, { y: 0.95, ry: T, be: -0.3, fl: 2.2 }), k(1.2, { y: 0.4, si: -0.2, fl: 1.4 }), k(1.65, { ry: T })],
  hizan: [k(0.22, { x: -0.8, y: 0.35, rz: -0.9, go: 0.1 }), k(0.45, { x: 0.8, go: 0.55, rz: 0.9, y: 0.25 }), k(0.62, { x: -0.6, go: 0.35, rz: -0.9, y: 0.45 }), k(BANG, { x: 0.1, go: 0.88, rz: 0.5, y: 0.05, fz: T }), k(1.05, { x: 0.5, go: 0.5, y: 0.6, rx: -0.4, fz: T, fl: 1 }), k(1.55, { fz: T })],
  kakegane: [k(0.20, { y: 0.10, aR: 1.0, aL: 1.0, oR: 0.5, oL: 0.5, be: -0.15, s: -0.06 }), k(0.42, { y: 0.55, ry: P * 1.4, aR: 0.4, aL: 0.4, oR: 1.2, oL: 1.2, go: 0.20 }), k(0.62, { y: 0.80, ry: T, aR: 1.9, aL: 1.5, be: -0.35, go: 0.34 }), k(BANG, { y: 0.16, ry: T, go: 0.62, aR: 0.5, aL: 1.6, tw: 0.8, be: 0.40, kR: 0.5 }), k(1.10, { go: 0.58, ry: T, tw: 0.6, aR: 0.6, aL: 1.2, be: 0.1 }), k(1.7, { ry: T })],   // 宙で一回り、九尾をひらいて 札をはなつ
  koga: [k(0.3, { go: -0.12, s: -0.18, rx: -0.08 }), k(0.42, { go: -0.12, s: -0.18, x: 0.05 }), k(0.6, { go: 0.45, y: 0.65, rx: -0.3, x: 0 }), k(BANG, { go: 0.80, y: 0.12, rx: 0.42, re: 0.18 }), k(0.92, { go: 0.78, rx: -0.12, re: 0 }), k(1.02, { go: 0.80, rx: 0.36, re: 0.16 }), k(1.6, {})],
  itoguri: [k(0.28, { ry: -0.45, rx: -0.25, y: 0.05 }), k(0.55, { ry: 0.45, rx: -0.40, y: 0.10 }), k(BANG, { ry: 0, rx: -0.55, y: 0.28, s: 0.08, aR: 0.9, aL: 0.8 }), k(1.05, { rx: 0.15, s: -0.12 }), k(1.5, {})],
  hizuchi: [k(0.2, { aR: 1.2, aL: -0.6, tw: 0.4 }), k(0.36, { aR: -0.6, aL: 1.2, tw: -0.4 }), k(0.56, { y: 0.5, oR: 1.0, oL: 1.0, s: 0.08 }), k(BANG, { y: 0, s: -0.18, aR: 1.0, aL: 1.0 }), k(1.1, { s: 0.04, oR: 0.7, oL: 0.7 }), k(1.5, {})],
  enten: [k(0.24, { s: -0.06, hd: 0.5, el: 0.2, rx: 0.08 }), k(0.5, { s: 0.05, rx: -0.20, hd: -0.55, el: 1.5, oR: 0.9, oL: 0.9, ja: 1, y: 0.10 }), k(0.64, { rx: -0.24, hd: -0.6, el: 1.6, oR: 1.0, oL: 1.0, y: 0.32, go: 0.1 }), k(BANG, { go: 0.52, y: 0, rx: 0.22, hd: 0.7, el: 0.9, aR: 1.0, aL: 1.0, ja: 0.6, s: -0.08 }), k(1.15, { go: 0.46, rx: -0.06, hd: -0.5, el: 1.7, oR: 0.6, oL: 0.6, ja: 1 }), k(1.75, {})],   // 羽をひらき、角をふりおろす
  touten: [k(0.18, { hd: 0.6, kR: 1.0, s: -0.03 }), k(0.32, { hd: 0.6, kL: 1.0, s: -0.03 }), k(0.56, { rx: -0.42, hd: -0.45, kR: 0.8, kL: 0.8, ja: 1, y: 0.06 }), k(BANG, { go: 0.40, rx: 0.10, hd: 0.7, s: -0.10, ja: 0.3 }), k(0.96, { go: 0.40, hd: 0.45, s: -0.02 }), k(1.2, { go: 0.34, rx: -0.10, hd: -0.75, ja: 1 }), k(1.8, {})],   // 前足で立ち上がり、大地をふみぬく
  kouten: [k(0.20, { hd: 0.5, s: -0.05, ja: 0.1 }), k(0.42, { hd: -0.7, rx: -0.10, ja: 1.2, s: 0.04 }), k(0.60, { rx: -0.46, hd: -0.5, kR: 1.1, kL: 0.9, ja: 1.2, y: 0.10 }), k(BANG, { go: 0.22, rx: 0.12, hd: 0.7, s: -0.14, ja: 0.4 }), k(1.0, { go: 0.22, rx: 0.02, hd: -0.45, ja: 1.2 }), k(1.45, { hd: -0.2, ja: 0.6 }), k(1.9, {})],   // ほえて立ちあがり、大地を打つ
  quadra: [k(0.22, { go: -0.08, tw: -0.9, aR: -0.7, s: -0.06 }), k(0.42, { go: 0.55, tw: 1.0, aR: 1.2 }), k(0.58, { go: 0.66, tw: -0.9, aR: 0.4, oR: 0.8 }), k(0.68, { go: 0.70, y: 0.5, ry: P, tw: -0.8, aR: 1.7 }), k(BANG, { go: 0.76, y: 0, ry: T, tw: 0.9, aR: 1.0, be: 0.4 }), k(1.1, { go: 0.72, tw: 0.9, aR: 0.9, be: 0.25 }), k(1.65, { ry: T })],
  wasure2: [k(0.28, { y: 0.30, aR: -1.0, aL: -1.0, be: -0.35 }), k(0.58, { y: 0.55, s: 0.14, aR: -1.3, aL: -1.3, be: -0.4 }), k(BANG, { y: 0.02, go: 0.42, aR: 1.4, aL: 1.4, be: 0.55, s: -0.08 }), k(1.15, { go: 0.24, y: 0.08, aR: 0.6, aL: 0.6, be: 0.25 }), k(1.7, {})],
  wasure: [k(0.28, { y: 0.22, aR: -0.8, aL: -0.8, be: -0.3 }), k(0.58, { y: 0.42, s: 0.10, aR: -1.0, aL: -1.0, be: -0.35 }), k(BANG, { y: 0.05, go: 0.34, aR: 1.2, aL: 1.2, be: 0.5, s: -0.08 }), k(1.15, { go: 0.2, y: 0.08, aR: 0.5, aL: 0.5, be: 0.2 }), k(1.7, {})],
  iwato: [k(0.22, { aR: 1.7, aL: 1.7, rx: -0.12, hd: -0.4 }), k(0.55, { aR: 2.3, aL: 2.3, rx: -0.26, hd: -0.6, ja: 1.4, y: 0.05 }), k(BANG, { aR: 0.6, aL: 0.6, go: 0.16, rx: 0.18, hd: 0.4, s: -0.07, ja: 0.5 }), k(1.25, { aR: 0.5, aL: 0.5, go: 0.14, rx: 0.10, hd: -0.3, ja: 1.2 }), k(1.9, {})],   // 両手を ふりあげ、大地を打つ
  kazenushi: [k(0.25, { s: 0.10, oR: 0.7, oL: 0.7, be: -0.25 }), k(0.55, { y: 0.55, oR: 1.0, oL: 1.0, be: -0.35 }), k(BANG, { y: 0, go: 0.35, aR: 1.2, aL: 1.2, be: 0.5, s: -0.14 }), k(1.1, { go: 0.25, be: 0.3, aR: 0.6, aL: 0.6 }), k(1.6, {})],
};
// 技の色と、舞うもの
export const FX = {
  iwato: ['shard', 0x56668f, 0xcfdcf2], kouten: ['rock', 0xffc42e, 0x7fe05a], enten: ['flame', 0xff5a14, 0xffd23a], touten: ['snow', 0x9fe0ff, 0xffffff],
  chochiko: ['flame', 0xffa22e, 0xff5a1e], haniusa: ['rock', 0xc98a4a, 0xffd27a], kasakura: ['drop', 0x5ac8ff, 0xe6fbff], kazekomori: ['wind', 0xb9a0ff, 0xffffff], denchi: ['bolt', 0xffe23a, 0x7ab8ff], karebaku: ['steam', 0xffc46a, 0xffffff], kakiguma: ['snow', 0x9fe4ff, 0xffffff],
  dongurin: ['leaf', 0x6cc84a, 0xf0a030], kozenigani: ['coin', 0xffcf3a, 0xfff3b0], kagitcho: ['star', 0xffd23a, 0x7fe05a], kakashimaru: ['leaf', 0xffd24a, 0xa8d85a], momoguruma: ['leaf', 0x5fe0c0, 0xffc83a], yuokegame: ['drop', 0x7fe0e4, 0xffe27a], kamaimori: ['flame', 0xff7a1e, 0xffd84a], kamakurashi: ['snow', 0xdff4ff, 0xffb04a], andokojo: ['star', 0xffc85a, 0xdff0ff], gouga: ['rock', 0xa8896a, 0xffe0b0], suiryu: ['drop', 0x35c8d8, 0xdffcff], rengesou: ['petal', 0xff86b8, 0xfff0f6], tenshou: ['flame', 0xffc62e, 0xff6a1e],
  shamo: ['flame', 0xff5a22, 0xffc03a], sagi: ['drop', 0x3aa6ff, 0xd8f2ff], raizuku: ['bolt', 0xffd42e, 0xb89aff], fubuki: ['snow', 0xbfe6ff, 0xffffff], yata: ['feather', 0x7a56d8, 0xffc94a], houou: ['feather', 0xff7a2a, 0xffe05a], hizan: ['feather', 0x9fb8e8, 0xffffff], kakegane: ['feather', 0xff6a1e, 0xffe08a], koga: ['spark', 0xb8d0ff, 0xff5a3a],
  itoguri: ['star', 0xc08aff, 0xffffff], hizuchi: ['spark', 0xff8a2a, 0xffe27a], quadra: ['petal', 0xd8142e, 0x3a62e8], wasure: ['star', 0xd8a83a, 0x8a1c3a], wasure2: ['star', 0xff2a3a, 0x2a0410], wasurete: ['star', 0xff3a4a, 0xe8dcff], kazenushi: ['wind', 0xa8d8f0, 0xffffff],
};
const SLASH = new Set(['kakegane', 'hizan', 'koga', 'quadra', 'fubuki', 'tenshou', 'kazekomori']); export const slashes = (id) => SLASH.has(id);
// その姿の動き。姿ごとのものがなければ、前の姿のものを使う
const pick = (t, id, form) => { for (let f = form; f >= 0; f--) { const m = t[f ? id + (f + 1) : id]; if (m) return m; } return t.kakiguma; };
export const motionOf = (kind, id, form = 0) => pick(kind === 'waza' ? WAZA : ATTACK, id, form);
// 巨大ヌシの大技。0=画面の左の手（体の右手）、2=右の手。まず右手の動きを書き、左手はうら返して作る
const G0 = {
  press: [k(0.24, { aR: 1.15, oR: -0.28, rx: -0.12, hd: -0.1, tw: 0.25 }), k(0.55, { aR: 1.5, oR: -0.28, rx: -0.20, hd: -0.2, tw: 0.3, ja: 0.7 }), k(BANG, { aR: 0.40, oR: -0.42, wR: 0.75, rx: 0.20, hd: 0.1, tw: -0.12, s: -0.05 }), k(1.5, { aR: 0.38, oR: -0.42, wR: 0.75, rx: 0.16, hd: -0.1, tw: -0.08 }), k(2.1, {})],
  sweep: [k(0.28, { oR: 0.95, aR: 0.85, tw: 0.42, rx: -0.05 }), k(0.52, { oR: 1.1, aR: 0.9, tw: 0.5, rx: -0.06, ja: 0.6 }), k(BANG, { oR: 0.1, aR: 1.05, go: 0.14, tw: -0.45, rx: 0.14, hd: 0.2 }), k(1.05, { oR: -0.5, aR: 1.0, go: 0.12, tw: -0.55, rx: 0.1 }), k(1.7, {})],
  inhale: [k(0.3, { ja: 1.5, hd: -0.3, rx: -0.08, s: 0.06 }), k(BANG, { ja: 1.7, hd: -0.1, go: 0.14, s: 0.09 }), k(1.3, { ja: 0.1, hd: 0.3, s: -0.05 }), k(1.8, {})],
};
const flip = (m) => m.map(([t, o]) => [t, Object.fromEntries(Object.entries(o).map(([n, v]) => [/^[aowk][RL]$/.test(n) ? n[0] + (n[1] === 'R' ? 'L' : 'R') : n, ['tw', 'ry', 'rz', 'x', 'si'].includes(n) ? -v : v]))]);
export const GIANT = { press0: G0.press, press2: flip(G0.press), sweep0: G0.sweep, sweep2: flip(G0.sweep), inhale: G0.inhale };
export const KEYS = ['go', 'x', 'y', 'rx', 'ry', 'rz', 'fx', 'fz', 's', 'tw', 'be', 'si', 'aR', 'aL', 'oR', 'oL', 'wR', 'wL', 'kR', 'kL', 'kC', 're', 'fl', 'ja', 'hd', 'el'];
export const spanOf = (m, kind) => Math.max(m.at(-1)[0], kind === 'waza' ? 1.4 : 0.56);
// 時刻 t の姿勢。書いていない姿勢は 0。回転は、ひとまわりした向きのまま終わってよい
export function poseAt(m, kind, t, out = {}) {
  const end = spanOf(m, kind), N = m.length; let i = 0; while (i < N && m[i][0] <= t) i++;
  const ta = i ? m[i - 1][0] : 0, tb = i < N ? m[i][0] : end + 1e-6, u = Math.min(1, Math.max(0, (t - ta) / (tb - ta))), e = u * u * (3 - 2 * u);
  // i番めの表の値（-1=はじめ、N=おわり）
  const at = (n, j) => {
    if (j < 0) return 0; if (j < N && m[j][1][n] !== undefined) return m[j][1][n]; if (!SPIN.has(n)) return 0;
    let v = 0; for (let q = Math.min(j, N) - 1; q >= 0; q--) if (m[q][1][n] !== undefined) { v = m[q][1][n]; break; }
    return j >= N - 1 ? Math.round(v / T) * T : v;                    // さいごは、いちばん近い正面へもどる
  };
  for (const n of KEYS) { const p = at(n, i - 1); out[n] = p + (at(n, i) - p) * e; }
  return out;
}
const SPIN = new Set(['ry', 'fx', 'fz']);
