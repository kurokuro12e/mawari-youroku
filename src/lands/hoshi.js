// ほしふり台。第六章の場所。「むすび扉」をくぐって着く、雲の上の 天文台と 星の庭。いつも夜で、星が ふってくる
const W = [[0, 0, 2.75]], star = (g, x, y, r, k = 0.46, a = 0) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * Math.PI / 5, m = i % 2 ? r * k : r; g.lineTo(x + Math.sin(q) * m, y - Math.cos(q) * m); } g.closePath(); };
export const hoshi = {
  id: 'hoshi', x: -5000, name: 'ほしふり台', sub: '雲の上の天文台と、星の庭', part: 'hs_', file: 'hoshi', theme: 'stars', size: [47, 48], wave: [0.05, 1.4, 0.05, 0.6], steep: 5,
  gate: { x: 26, z: -70, rot: -0.5, open: 'c5-a' },
  steps: [{ z: (x) => 12 + 1.8 * Math.sin(x * 0.10 + 4), h: 3.2, gate: 9, w: 3.0 }, { z: (x) => -13 + 1.8 * Math.sin(x * 0.11 + 2), h: 4.6, gate: -8, w: 3.0 }],
  hills: [[-33, 24, 2.0, 90], [33, 20, 1.6, 90], [34, -6, 2.0, 80], [-30, -28, 1.6, 90]], flat: [[0, 28, 7], [8, -28, 11], [-21, -1, 8], [20, 1, 6]],
  ways: [[[[0, 45], [-0.5, 36], [0, 28], [5, 21], [9, 12], [6, 4], [0, 0], [-5, -6], [-8, -13], [-3, -20], [4, -25], [8, -28]], 3.2], [[[0, 28], [-8, 27], [-16, 25.5]], 2.2], [[[0, 28], [8, 29], [17, 27.5]], 2.2], [[[0, 0], [-10, -1], [-21, -1]], 2.4], [[[3, 2], [11, 2], [20, 1]], 2.2], [[[0, -22], [-10, -25], [-19, -27]], 2.0]],
  plaza: [[0, 28, 4.2], [8, -26.5, 5.4], [20, 1, 3.4]],
  build: [['great', 9, -38.5, 0, [[0, 0, 7.5], [-6.6, 1.2, 1.5], [6.6, 1.2, 1.5]], 15], ['house', 18, 28.6, -1.3, W, 6], ['house', 11, 36.5, -2.3, W, 6], ['house', -18, 26.8, 1.3, W, 6], ['house', -11.5, 36.2, 2.3, W, 6]],
  props: [['lamp', 3.0, 38.5, 3.14, 0.4], ['lamp', -3.4, 38.5, 0, 0.4], ['lamp', 6.6, 23.4, 3.14, 0.4], ['lamp', 12.6, 13.8, 3.14, 0.4], ['lamp', 4.4, 9.0, 0, 0.4], ['lamp', -1.6, 4.0, 0, 0.4], ['lamp', -3.6, -8.8, 0, 0.4], ['lamp', -11.8, -14.4, 0, 0.4], ['lamp', -1.8, -23.6, 0, 0.4], ['lamp', -12.6, 2.4, 0, 0.4], ['lamp', -13.0, -4.4, 0, 0.4], ['lamp', 2.0, -29.0, 0, 0.4], ['lamp', 15.0, -28.0, 3.14, 0.4],
    ['dial', 20, 1, 0.3, 1.6, 1.1], ['scope', 24.8, 4.6, 2.2, 0.8, 1.25], ['scope', -22.5, -29.5, 0.6, 0.8, 1.35], ['scope', -4.8, 31.4, -0.8, 0.8, 1.1], ['bench', 20.5, 6.4, 3.14, 0.9], ['bench', -17.6, -29.6, 0.5, 0.9], ['bench', 4.6, 31.8, -0.6, 0.9],
    ['crystal', -36, 9, 0.4, 1.2, 1.3], ['crystal', 36, 11, 1.2, 1.2, 1.3], ['crystal', -34, -13, 0.9, 1.2, 1.5], ['crystal', 30, -19, 2.4, 1.2, 1.5], ['crystal', -28, 8.5, 0.3, 1.1, 0.9], ['crystal', 28, -9, 2.7, 1.1, 0.9], ['crystal', -8, -39, 0.2, 1.2, 1.3], ['crystal', 24.5, -35, 1.6, 1.2, 1.4], ['crystal', -14.5, 9.0, 1.9, 1.0, 0.8],
    ['star', -27.5, 18.5, 0.4, 1.4, 1.2], ['star', 14, -7.5, 1.4, 1.3, 1.0], ['star', -14, -35, 2.4, 1.4, 1.1], ['star', 31.5, 27.5, 0.2, 1.3, 1.0]],
  trees: [[-25, 23, 1.15], [26, 21.5, 1.1], [-28, 31, 1.0], [26, 33, 1.0], [-15, 18.0, 1.05], [0, 17.5, 0.95], [18.5, 17, 1.1], [29, 1.5, 1.2], [24, -8.5, 1.0], [6.5, -9.5, 1.0], [-15.5, -19.5, 1.05], [15, -17.6, 0.95], [21, -21, 1.15], [-27, -21, 1.1], [-26, -33, 1.0], [-6.5, 41, 0.85], [6.6, 40.4, 0.85], [-37, -3, 1.0], [34, 14.5, 0.9], [13.5, 8.5, 0.95], [-31, 13.5, 1.0], [-9, 6.8, 0.9]],
  rocks: [[38, 2, 1.2], [-38, 3, 1.3], [37, -12, 1.2], [-33, -22, 1.3], [-9, 12 + 4.6, 0.9], [2.4, -7, 0.8]],
  people: [
    { id: 'hs_hoshino', from: 'hs-3', model: 'child', name: '星ひろいのスバル', lx: -3.8, z: 25.2, rot: 0.5, dye: { e4665a: '6a5ad8', f6c03c: 'ffe27a', '4e84c6': '58d0e8', '5a669c': '3a3a7c' }, lines: ['ねえ、見て！ また ひとつ、おちてきた！', 'ここは ほしふり台。ふってきた星を ひろって、みがいて、空へ かえす所だよ。', 'でもね、このごろ、かえしても かえしても、すぐ 消えちゃうの。'], after: ['星が、もとの場所に もどっていくよ！', 'おじさんの星の となりに、{you}の星も かざっておくね。「またね」って 光るやつ！'] },
    { id: 'hs_tsuzuri', model: 'granny', name: '星図をつづるミチル', lx: -14.0, z: 22.6, rot: 0.3, dye: { '8a6cb8': '3f4aa8', f3d9ec: 'e8e0ff', d9d4e2: 'f4f4fa' }, lines: ['わたしは、星の地図を ぬっているの。ひと針が、ひとつの星。', '五百年まえの 地図には、いまは ない星が ひとつ、ぬってあるのよ。……名前の所だけ、糸が ぬけていてねえ。'], after: ['ぬけていた糸が、みつかったよ。……そう、こういう名前だったんだねえ。', '地図は、できあがり。でも、針は おかないよ。星は、これからも ふえるからね。'] },
    { id: 'hs_toki', model: 'farmer', name: '天文台守のカナタ', lx: 13.4, z: -25.0, rot: -0.7, dye: { cc544e: '4a44a8', '78483c': '2c2c5c', fce4a2: 'f4e8ff', '8a5430': '6a4a78' }, lines: ['この望遠鏡は、ひとつの方向しか 見ない。……さいごの扉が ある空だ。', 'むかしの だれかが、そう決めて、ねじを とめた。「わすれないように」とな。'], after: ['ねじを、はずしたよ。この望遠鏡は、もう どこを見ても いいんだ。', 'さて、きょうは どの星から 見ようか。'] },
  ],
  looks: [
    { id: 'sign', x: 2.6, z: 36.0, lines: ['「ほしふり台　星が おちてきたら、頭に 気をつけて」。'] },
    { id: 'dial', x: 20, z: 4.0, r: 1.9, lines: ['星の暦。三つの輪が、ちがう速さで まわっている。', '輪の かさなる日に、しるしが ひとつ。……六つの灯りが、ぜんぶ ともった夜の日付だ。'] },
    { id: 'scope', x: -21.2, z: -27.6, r: 1.8, lines: ['小さな望遠鏡を のぞくと、雲の切れまに、めぐり里の 灯りが見えた。', '長老の家の えんとつから、けむりが ひとすじ。……ちゃんと、あそこに ある。'] },
    { id: 'great', x: 9, z: -29.0, r: 2, lines: ['おおきな天文台。われた まる屋根から、望遠鏡が 空の一点を にらんでいる。', '台座に、小さな字。「あの子が、さびしくないように。見ているよ」。'] },
  ],
  rest: { x: 15.4, z: 31.2, r: 1.8, act: '星のお茶をのむ', lines: '星の実を うかべた お茶で、ほっと ひといき。みんなの傷が なおった！' },
  came: 'c5-p', stops: [['sato', '星ひろいの里', 0, 32.5, Math.PI, 'c5-p'], ['koyomi', '星の暦', 16.6, 2.2, Math.PI / 2, 'c5-p'], ['za', '輪守の星座', -15.8, -1, -Math.PI / 2], ['dai', '天文台', 6.4, -24.2, Math.PI, 'c5-p']],
  area: (x, z) => (z > 39 ? 'むすび扉の道' : z < -14 ? '天文台の丘' : z < 11 ? (x < -12 ? '輪守の星座' : x > 13 ? '星の暦' : '星の庭') : '星ひろいの里'),
  wilds: [
    ['hoshimoguri', 24, 16.5 + 8, 37, 'roam', ['hoshimoguri', 'yozorayagi']], ['yozorayagi', -23, 17.5, 37, 'flee', ['yozorayagi']], ['hoshimoguri', -2, 7.5, 38, 'chase', ['hoshimoguri', 'hoshimoguri']], ['haniusa3', 25, -2.5, 38, 'roam', ['haniusa3', 'hoshimoguri']],
    ['yozorayagi', -26, -9, 39, 'roam', ['yozorayagi', 'hoshimoguri']], ['chochiko3', 15, -16.5 + 5, 39, 'chase', ['chochiko3', 'hoshimoguri']], ['hoshimoguri', -19, -22, 40, 'chase', ['hoshimoguri', 'yozorayagi', 'hoshimoguri']], ['kasakura3', 26, -27, 40, 'roam', ['kasakura3', 'yozorayagi']], ['yozorayagi', -11, -30, 41, 'chase', ['yozorayagi', 'hoshimoguri', 'yozorayagi']],
  ],
  master: {
    id: 'yozuki', place: 'ほしふり台', name: '星の輪守ヨヅキ', model: 'yozuki', lx: -21, z: -4.4, rot: 0, lv: 41, style: 'deep', gold: 1800, mark: '星のしるし', tough: [0.80, 0.74], color: 0x8a6af0,
    foes: ['hoshimoguri', 'momoguruma2', 'kamakurashi2', 'yozorayagi', 'kamaimori2', 'andokojo2'],
    lines: ['やあ。きみが来ることは、星に 書いてあったよ。……うそ。足音で わかった。', 'ぼくは 星の輪守、ヨヅキ。星座はね、はなれた星を、だれかが 線で むすんだ物なんだ。', '六つの星を、どう むすぶか。輪も、それと おなじさ。', 'さあ、きみの星座を 見せて。ぼくのは――すこし、まぶしいよ！'],
    win: ['……まいったな。そんな むすび方、どの星図にも のってないよ。', 'これは「星のしるし」。きみの星座に、ひとつ 足しておいて。'], lose: ['星は、くもりの夜にも ちゃんと あるよ。またおいで。'], again: ['ああ、きみか。今夜は 空が すんでいる。いい勝負に なりそうだ。'],
  },
  look: {
    icons: { great: ['hoshi:dai', 1.5], house: ['hoshi:ie', 0.78] }, mapTree: 'star', water: 'cloud',
    grass: ['#4460b8', '#3c56ae', '#4c7cc4', '#5a5cc6'], sand: [120, 112, 200], wet: [92, 84, 176], rock: [[92, 84, 148], [74, 68, 128], [114, 104, 172]], way: ['#8a6a3c', '#e8c46a', '#ffe6a0'], stone: ['#8f8cc8', '#7c78b8', '#a4a0d8', '#6c68a8'], ring: ['#ffd75a', '#5a48c0'], slab: { way: ['#8f8cc8', '#a4a0d8'] },
    sky: [0x05041c, 0x3c2a7c, 0x8a78d0, 0x241a58], sun: 0x000000, cloud: 0.10, drift: 0.012, star: 1.6, aurora: 0, sea: [0x3a3488, 0x7a68c8, 0xc8b0f0], mood: { sky: 0x3a3488, fog: 0x6a58b0, near: 60, far: 240, key: 0xe4dcff, k: 1.95, hemi: 0xc4b8ff, low: 0x6a70c8, h: 1.75 }, lamp: 0xffffff,
    far: { lo: 0x2c2868, hi: 0x5a4aa0, top: 0x9a84d8, tall: 30, snow: 0.5, peak: { a: Math.PI + 0.6, h: 54, w: 0.3 } },
    plants: { grass: 190, rock: 24, bush: 26, flower_r: 46, flower_w: 60 }, tint: (c, y) => { const l = c.g; if (c.g > c.r * 1.12 && c.g > c.b * 1.12) c.setRGB(0.16 + 0.30 * l, 0.30 + 0.46 * l, 0.58 + 0.42 * l); else c.lerp({ r: 0.72, g: 0.62, b: 1.0 }, 0.25 + 0.25 * Math.min(1, Math.max(0, y * 1.6))); }, boulder: (c) => { const l = (c.r + c.g + c.b) / 3; c.setRGB(l * 0.62, l * 0.58, l * 1.05); },
    // 星座の輪（輪守の場所）と、草の中で光る 星のつぶ
    pond: [0x3a2f9a, 0xa8c8ff],
    wild: (g, X, Z, k, r) => { for (let i = 0; i < 3200; i++) { const x = X(-114 + r() * 228), z = Z(-134 + r() * 180); g.fillStyle = ['#ffe89a', '#9ae8ff', '#ffb4dc', '#ffffff'][i % 4] + (i % 3 ? '90' : 'd8'); g.beginPath(); g.arc(x, z, k * (0.08 + r() * 0.13), 0, 7); g.fill(); } },
    draw: (g, X, Z, k, r) => {
      const cx = X(-21), cz = Z(-1), R = 7.0 * k; g.save(); for (let i = 0; i < 900; i++) { const x = X(-46 + r() * 92), z = Z(-46 + r() * 92); g.fillStyle = ['#ffe89a', '#9ae8ff', '#ffb4dc', '#ffffff'][i % 4] + (i % 3 ? '90' : 'd8'); g.beginPath(); g.arc(x, z, 1 + r() * 2.2, 0, 7); g.fill(); }
      for (const [q, c] of [[1.06, '#d8a83a'], [1, '#1c1a54'], [0.93, '#28267a']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, cz, R * q, 0, 7); g.fill(); } const m = g.createRadialGradient(cx, cz, 0, cx, cz, R * 0.9); m.addColorStop(0, '#7a5ae0c0'); m.addColorStop(1, '#7a5ae000'); g.fillStyle = m; g.beginPath(); g.arc(cx, cz, R * 0.9, 0, 7); g.fill();
      for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * 0.9; g.fillStyle = '#ffffff' + (i % 3 ? '80' : 'e0'); g.beginPath(); g.arc(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 0.8 + r() * 1.8, 0, 7); g.fill(); }
      const P = [...Array(6)].map((_, i) => { const a = i * Math.PI / 3 - 0.3; return [cx + Math.cos(a) * R * 0.72, cz + Math.sin(a) * R * 0.72]; }); g.strokeStyle = '#ffe89a'; g.lineWidth = 3.5; g.lineCap = 'round'; for (const q of [0.72, 0.98]) { g.beginPath(); g.arc(cx, cz, R * q, 0, 7); g.stroke(); } g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[(i + 2) % 6]); g.stroke(); }
      for (const [x, z] of P) { star(g, x, z, 17); g.fillStyle = '#ffd75a'; g.strokeStyle = '#3a2410'; g.lineWidth = 3; g.fill(); g.stroke(); } star(g, cx, cz, 24); g.fillStyle = '#fff6c8'; g.fill(); g.stroke(); g.restore();
    },
  },
};
