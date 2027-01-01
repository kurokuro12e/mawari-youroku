// 再戦の強さ。本気は体力をふやすだけでなく、大技の種類・れんぞく・ふだんの攻め方が、相手ごとに変わる（画面を持たない）
export const GRADES = {
  easy: { name: 'てかげん', hp: 0.75, atk: 0.68, gain: 0.6, heart: 0.5, text: 'こうげきが弱く、大技もゆっくり。ごほうびは少なめ' },
  usual: { name: 'いつもどおり', hp: 1, atk: 1, gain: 1, heart: 1, text: 'はじめて戦った時と同じ強さ' },
  honki: { name: '本気', hp: 1.12, atk: 1.05, gain: 1.8, heart: 1.5, text: '' },
};
// ふだんの攻め方のくせ
export const HABITS = {
  rush: { name: 'れんげき', text: 'つづけて2回おそってくる' }, wide: { name: 'なぎはらい', text: 'ふだんの攻撃が、前の3体みんなに当たる' },
  wall: { name: 'かたい守り', text: 'わざを当てるまで、ふつうの攻撃がききにくい' }, sap: { name: 'ひかり吸い', text: '攻撃されると、わざの光がへる' }, seal: { name: 'ふういん', text: '攻撃で、ふういんされやすい' },
};
// [くせ, 大技の順, 攻撃の強さ, 隊のレベルに追いつく時の のび]
export const HONKI = {
  shamo: ['rush', ['swap', 'twin', 'still'], 1.3, 0.07], sagi: ['seal', ['fog', 'still', 'swap'], 1.5, 0.07], raizuku: ['wall', ['twin', 'charge', 'slam'], 1.42, 0.07], fubuki: ['rush', ['swap', 'still', 'lock'], 1.56, 0.08], yata: ['seal', ['swap', 'fog', 'still'], 1.4, 0.07],
  hizan: ['rush', ['still', 'swap', 'twin'], 1.34, 0.08], koga: ['wall', ['twin', 'slam', 'charge'], 1.32, 0.07], itoguri: ['seal', ['still', 'fog', 'swap'], 1.55, 0.07], hizuchi: ['wall', ['charge', 'twin', 'fog'], 1.42, 0.065],
  gouga: ['wide', ['twin', 'charge', 'slam'], 1.45, 0.075], suiryu: ['sap', ['fog', 'charge', 'swap'], 1.68, 0.075], rengesou: ['sap', ['still', 'swap', 'fog'], 1.68, 0.08],
  iwato: ['wide', ['press', 'sweep', 'inhale', 'still', 'sweep', 'press', 'twin'], 1.06, 0.05],
  tenshou: ['rush', ['still', 'twin', 'swap', 'charge', 'fog'], 1.4, 0.05], houou: ['wide', ['charge', 'fog', 'twin', 'still', 'swap'], 1.14, 0.055], quadra: ['wall', ['twin', 'still', 'swap', 'charge', 'fog'], 0.96, 0.028], kazenushi: ['wide', ['gale', 'twin', 'still', 'swap', 'fog'], 2.7, 0.09],
};
// 本気の相手は、隊のレベルに追いついてくる
export const honkiLv = (lv, team) => Math.max(lv, team || 0);
// 本気をたのんだ時のひとこと
export const HONKI_SAY = {
  shamo: 'コケーッ！ いいだろう、とさかの先まで 燃やしてやる！', sagi: '……では、しずかに、まいります。', raizuku: 'ホウ……。いかずちを、まるごと 落としてよいのだな。', fubuki: 'ふぶきの中で、目をあけていられるかな？', yata: 'カカッ！ よいやみの、いちばん深い所へ ようこそ。',
  hizan: 'キィン……。鞘は、いらぬな。', koga: 'グルルル……！ 牙を、ぜんぶ見せてやる。', itoguri: 'カタ、カタ……。糸を、ぜんぶ使うわ。', hizuchi: 'ジジジッ！ 火力、いっぱいだ！', gouga: 'ガハハ！ その言葉を、待っておったぞ！', suiryu: '川の底まで、つきあってもらおう。', rengesou: '花びらの数だけ、お相手しましょう。',
  tenshou: 'へへっ、本気でいいんだな？ 目を はなすなよ！', houou: 'よかろう。太陽の いちばん熱い所を、見せよう。', quadra: '……リミッター、解除。くるがいい。', iwato: '「……ヨカロウ。大地ゴト、ユラシテヤル。」', kazenushi: 'ゴオオオ……！ ふくろの底まで、ぜんぶ出すぞ！',
};
