// はじまりの画面『カギキングの里』。ロゴも飾りも、ここで一から描くオリジナル（書体は使わず、文字は1画ずつ筆の形で作る）
const n1 = (v) => Math.round(v * 10) / 10;

// 点と太さの並びから、筆の一画をつくる。[x, y, 太さ, 1=角]
function brush(p) {
  const L = [], seg = (a, b, c, d) => { for (let i = 0; i < 10; i++) { const t = i / 10, f = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); L.push([f(0), f(1), f(2)]); } };
  const runs = [[]]; for (const q of p) { runs.at(-1).push(q); if (q[3]) runs.push([q]); }
  const out = [];
  for (const r of runs) {
    if (r.length < 2) continue; L.length = 0;
    for (let i = 0; i < r.length - 1; i++) seg(r[i - 1] || r[i], r[i], r[i + 1], r[i + 2] || r[i + 1]);
    L.push(r.at(-1)); const A = [], B = [];
    L.forEach((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * q[2] / 2, y = (b[0] - a[0]) / l * q[2] / 2; A.push(`${n1(q[0] + x)} ${n1(q[1] + y)}`); B.unshift(`${n1(q[0] - x)} ${n1(q[1] - y)}`); });
    out.push(`M${[...A, ...B].join('L')}Z`);
  }
  return out.join('');
}
const G = {
  カ: [[[6, 38, 17], [46, 32, 19], [90, 28, 22, 1], [86, 62, 21], [74, 92, 20], [52, 86, 7]], [[46, 2, 23], [44, 36, 20], [32, 70, 18], [4, 98, 9]]],
  ギ: [[[8, 40, 16], [42, 35, 18], [82, 26, 21]], [[2, 70, 17], [44, 63, 19], [94, 52, 23]]],
  キ: [[[8, 38, 16], [44, 32, 18], [86, 22, 21]], [[2, 68, 17], [46, 60, 19], [96, 48, 23]], [[34, 2, 23], [48, 48, 20], [62, 101, 13]]],
  ン: [[[4, 20, 13], [22, 27, 21], [38, 40, 17]], [[4, 90, 23], [40, 82, 21], [70, 58, 18], [96, 16, 9]]],
  グ: [[[34, 0, 22], [26, 28, 19], [2, 58, 9]], [[28, 22, 17], [56, 21, 18], [82, 18, 21, 1], [76, 50, 20], [54, 80, 18], [18, 101, 9]], [[84, -8, 10], [92, 6, 12]], [[100, -14, 10], [109, 0, 12]]],
  の: [[[54, 22, 13], [48, 56, 13], [26, 82, 13], [13, 60, 12], [28, 26, 13], [60, 17, 14], [88, 40, 15], [82, 72, 14], [58, 90, 7]]],
  里: [[[20, 10, 12], [21, 50, 12]], [[16, 12, 11], [82, 11, 12, 1], [79, 52, 12]], [[22, 31, 10], [78, 31, 10]], [[20, 50, 10], [80, 50, 10]], [[50, 12, 12], [50, 90, 13]], [[20, 70, 11], [80, 69, 12]], [[4, 91, 12], [50, 90, 13], [96, 89, 15]]],
};
const word = (k) => G[k].map(brush).join('');
// 「ギ」のたて棒は、大きな鍵。持ち手の輪・軸・歯
const KEYSHAPE = 'M13-12a27 27 0 1 1 54 0a27 27 0 1 1-54 0ZM28-12a12 12 0 1 0 24 0a12 12 0 1 0-24 0ZM35 13 51 12 59 66 75 63 77 74 61 77 62.500 85 79 82 81 94 64 97 66 107 50 110Z';

const letter = (k, x, y, s, r, fill, extra = '') => ({ k, d: word(k), x, y, s, r, fill, extra });
const LETTERS = [
  letter('カ', 30, 76, 1.5, -5, 'gA'), letter('ギ', 196, 68, 1.5, 3, 'gA', KEYSHAPE),
  letter('キ', 14, 246, 1.18, -6, 'gB'), letter('ン', 143, 246, 1.12, 0, 'gB'), letter('グ', 263, 244, 1.14, 5, 'gB'),
];
const at = (l) => `translate(${l.x} ${l.y}) rotate(${l.r} 50 50) scale(${l.s})`;
const DAKU = 'M77-10 88-14 97 5 87 9ZM98-18 109-22 118-3 108 1Z';
const shape = (l) => l.d + (l.k === 'ギ' ? DAKU : '');
const layer = (w, c, dy = 0) => LETTERS.map((l) => `<path transform="translate(0 ${dy}) ${at(l)}" d="${shape(l)}${l.extra}" fill="${c}" stroke="${c}" stroke-width="${n1(w / l.s)}"/>`).join('');

const face = (l, i) => `<g transform="${at(l)}"><clipPath id="lc${i}"><path d="${shape(l)}"/></clipPath><mask id="lm${i}" maskUnits="userSpaceOnUse" x="-40" y="-60" width="220" height="220"><path d="${shape(l)}" fill="#fff"/><path d="${shape(l)}" transform="translate(2.400 3.200)" fill="#000"/></mask><path d="${shape(l)}" fill="url(#${l.fill})"/>
<g clip-path="url(#lc${i})"><path mask="url(#lm${i})" d="${shape(l)}" fill="#fff" opacity=".9"/><path d="M-20-40H150V34Q70 58-20 44Z" fill="#fff" opacity=".2"/></g>
${l.extra ? `<path d="${l.extra}" fill="none" stroke="#2a1626" stroke-width="8"/><circle cx="40" cy="-12" r="13" fill="#2a1626"/><path d="${l.extra}" fill="url(#gK)"/><path d="M20-13a20 20 0 0 1 24-18M43 20 54 86" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".85"/>` : ''}</g>`;

const crown = `<g transform="translate(20 22) rotate(-13)"><g stroke="#2a1626" stroke-width="7" stroke-linejoin="round"><path d="M4 62-4 18 22 36 40 4 58 36 84 18 76 62Z" fill="url(#gK)"/><path d="M3 58q37-9 74 0v13q-37-9-74 0Z" fill="#c8323c"/><g fill="#ffe9a0" stroke-width="5"><circle cx="-4" cy="15" r="7"/><circle cx="40" cy="0" r="8.500"/><circle cx="84" cy="15" r="7"/></g></g><path d="M11 50 7 32l14 9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><path d="M40 30a7 7 0 0 1 3.500 13l2 9h-11l2-9A7 7 0 0 1 40 30Z" fill="#2a1626"/></g>`;

// 「の里」は、六つの玉がついた鍵の輪のふだに
const badge = `<g transform="translate(300 424) scale(1.120)"><circle r="66" fill="#2a1626" cy="6"/><circle r="62" fill="#2a1626"/><circle r="55" fill="url(#gK)"/><circle r="45" fill="#2a1626"/><circle r="41.500" fill="url(#gT)"/><path d="M-37-10A39 39 0 0 1 37-10Q0-24-37-10Z" fill="#fff" opacity=".25"/>
${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i * 60 + 30) * Math.PI / 180, x = n1(Math.cos(a) * 55), y = n1(Math.sin(a) * 55); return `<circle cx="${x}" cy="${y}" r="10" fill="${i % 2 ? '#fff6e0' : '#e2573f'}" stroke="#2a1626" stroke-width="4"/><circle cx="${x - 3}" cy="${y - 3}" r="2.600" fill="#fff" opacity=".9"/>`; }).join('')}
${['の', '里'].map((k, i) => `<g transform="translate(${i ? -4 : -40} ${i ? -23 : -12}) scale(${i ? .45 : .37})" stroke-linejoin="round"><path d="${word(k)}" fill="#2a1626" stroke="#2a1626" stroke-width="22"/><path d="${word(k)}" fill="#fff6e0" stroke="#fff6e0" stroke-width="2"/></g>`).join('')}</g>`;

const logo = `<svg id="logo" viewBox="-10 0 424 500" role="img" aria-label="カギキングの里"><defs>
<linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff3a6"/><stop offset=".45" stop-color="#ffc93a"/><stop offset="1" stop-color="#f0801f"/></linearGradient>
<linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff9a78"/><stop offset=".45" stop-color="#e83f3f"/><stop offset="1" stop-color="#a81345"/></linearGradient>
<linearGradient id="gK" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff6c4"/><stop offset=".5" stop-color="#f7bd37"/><stop offset="1" stop-color="#c97a18"/></linearGradient>
<linearGradient id="gT" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4fc9b8"/><stop offset="1" stop-color="#14666f"/></linearGradient></defs>
<g stroke-linejoin="round">${layer(38, '#1b0f2b', 9)}${layer(36, '#2a1626')}${layer(27, '#fff6e0')}${layer(15, '#2a1626', 3)}${layer(13, '#2a1626')}</g>${LETTERS.map(face).join('')}${crown}${badge}</svg>`;

// 桜の花。飾りにも、草の波のしぶきにも使う
const bloom = (x, y, s, r = 0, a = '#ffc2d4', b = '#f0789c') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${[0, 72, 144, 216, 288].map((q) => `<path transform="rotate(${q})" d="M0 0C-9-5-9-15-3.500-18L0-14.500 3.500-18C9-15 9-5 0 0Z" fill="${a}" stroke="#5a1f3f" stroke-width="2.600" stroke-linejoin="round"/>`).join('')}<circle r="4" fill="${b}"/><circle r="1.700" fill="#ffe9a0"/></g>`;
const HOLE = 'M0-9a7 7 0 0 1 4 12.700L6.500 13h-13L-4 3.700A7 7 0 0 1 0-9Z';
const goldKey = (x, y, s, r, i = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="fkey" style="animation-delay:${-i * .8}s"><path d="M0-10V34M0 20h10M0 30h12" fill="none" stroke="#2a1626" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><g fill="#2a1626"><circle cx="-8" cy="-16" r="11.500"/><circle cx="8" cy="-16" r="11.500"/><circle cy="-29" r="11.500"/></g><path d="M0-10V34M0 20h10M0 30h12" fill="none" stroke="#f7bd37" stroke-width="5" stroke-linecap="round"/><g fill="none" stroke="#f7bd37" stroke-width="5"><circle cx="-8" cy="-16" r="6"/><circle cx="8" cy="-16" r="6"/><circle cy="-29" r="6"/></g><path d="M-1.500-8V30" stroke="#fff6c4" stroke-width="1.600"/></g></g>`;

// 上の飾り: 光る錠前のあかりと、小旗、桜の枝
const LOCK = [['#ffe9a8', '#f3a92e'], ['#ff8f6b', '#c92f3a'], ['#7fe3d0', '#1f8a86'], ['#c79af0', '#6b3aa6'], ['#ffe9a8', '#f3a92e']];
const BODY = ['M-22 24Q-22 18-16 18H16Q22 18 22 24V46Q22 66 0 72-22 66-22 46Z', 'M0 17A27 27 0 1 1 0 71 27 27 0 1 1 0 17Z', 'M-24 20H24L19 58 0 73-19 58Z', 'M0 17A27 27 0 1 1 0 71 27 27 0 1 1 0 17Z', 'M-22 24Q-22 18-16 18H16Q22 18 22 24V46Q22 66 0 72-22 66-22 46Z'];
const rope = (x) => { const u = (x + 10) / 420; return 14 + 76 * u * (1 - u); };
const lock = (i) => { const x = 60 + i * 70; return `<g transform="translate(${x} ${n1(rope(x) - 1)})"><g class="lamp" style="animation-delay:${-i * .8}s"><circle cy="45" r="54" fill="url(#oG)"/><path d="M-13 22V11a13 12 0 0 1 26 0V22" fill="none" stroke="#2a1626" stroke-width="11"/><path d="M-13 22V11a13 12 0 0 1 26 0V22" fill="none" stroke="#f7bd37" stroke-width="5"/><path d="${BODY[i]}" fill="url(#lk${i})" stroke="#2a1626" stroke-width="9" stroke-linejoin="round"/><path d="${BODY[i]}" fill="url(#lk${i})" stroke="#f7bd37" stroke-width="3.500" stroke-linejoin="round"/><circle cy="44" r="17" fill="#fffbe0" opacity=".55"/><path transform="translate(0 43)" d="${HOLE}" fill="#2a1626"/><path d="M-14 30Q-17 42-12 53" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/><path d="M0 75v7" stroke="#2a1626" stroke-width="4"/><path d="M-5 82H5L7 97H-7Z" fill="#e2573f" stroke="#2a1626" stroke-width="3" stroke-linejoin="round"/></g></g>`; };
const flag = (x, c, k) => { const y = n1(rope(x)); return `<g transform="translate(${x} ${y}) rotate(${n1((200 - x) * -.035)})"><path d="M-13 0H13L0 29Z" fill="${c}" stroke="#2a1626" stroke-width="3.500" stroke-linejoin="round"/><path d="M-9 4H9" stroke="#fff" stroke-width="2.500" opacity=".6"/>${k ? `<path transform="translate(0 11) scale(.42)" d="${HOLE}" fill="#fff6e0"/>` : '<circle cy="11" r="3.500" fill="#fff6e0"/>'}</g>`; };
const FC = ['#e2573f', '#2f9c93', '#f2b638', '#8c5fc4'];
const twig = `<g transform="translate(-6 -6) scale(.74)"><path d="M-14 30C20 34 46 22 78-2M22 27C34 40 40 48 52 54M46 17C58 22 66 22 80 18" fill="none" stroke="#2a1626" stroke-width="9" stroke-linecap="round"/><path d="M-14 30C20 34 46 22 78-2M22 27C34 40 40 48 52 54M46 17C58 22 66 22 80 18" fill="none" stroke="#7a4636" stroke-width="4" stroke-linecap="round"/>${bloom(8, 30, 1, 10)}${bloom(34, 14, .85, 40, '#ffd7e2')}${bloom(30, 42, .8, 0)}${bloom(54, 56, .62, 20, '#ffd7e2')}${bloom(62, 4, .75, 30)}${bloom(82, 18, .55, 0)}</g>`;
const lamps = `<svg id="lamps" viewBox="0 0 400 130" aria-hidden="true"><defs><radialGradient id="oG"><stop stop-color="#ffe2a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>${LOCK.map(([a, b], i) => `<linearGradient id="lk${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>
<path d="M-10 14Q200 52 410 14" fill="none" stroke="#2a1626" stroke-width="7"/><path d="M-10 14Q200 52 410 14" fill="none" stroke="#d9a441" stroke-width="3" stroke-dasharray="7 4"/>${[82, 108, 152, 178, 222, 248, 292, 318].map((x, i) => flag(x, FC[(i * 3 + 1) % 4], i % 2)).join('')}${[0, 1, 2, 3, 4].map(lock).join('')}${twig}<g transform="translate(400 0) scale(-1 1)">${twig}</g></svg>`;

// 草の大波。わらびのように巻いた草の波に、しぶきのかわりの桜が咲く
const curl = 'M-40 900V40C-10 4 48-8 92 16 132 38 140 84 112 104 92 118 66 106 68 86 70 72 86 70 92 80 98 60 80 50 62 58 36 70 38 108 62 138 84 178 118 214 138 300L144 900H-40Z';
const blade = Array.from({ length: 26 }, (_, i) => { const x = -36 + (i * 47) % 150, y = 150 + i * 13; return `M${x} ${y}q5-13 15-17M${x + 3} ${y}q0-11 4-19`; }).join('');
const streak = 'M-40 66C-8 30 44 14 82 32M-40 100C-14 58 24 42 52 48M-40 140C-22 96 6 74 28 78';
const spray = [[70, 6, .62], [91, 13, .82], [112, 25, .7], [128, 46, .95], [131, 72, .7], [118, 95, .85], [97, 107, .62], [78, 104, .5]];
const wave = (k, x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="wv" style="animation-delay:${-k * 1.1}s"><path d="${curl}" fill="url(#${a})" stroke="#17303a" stroke-width="6.500" stroke-linejoin="round"/><g clip-path="url(#wc)" fill="none" stroke="${b}" stroke-linecap="round"><path d="${streak}" stroke-width="7" opacity=".85"/><path d="${blade}" stroke-width="4" opacity=".7"/></g>${spray.map(([p, q, r], i) => bloom(p, q, r * 1.05, i * 31 + k * 20, i % 3 === 1 ? '#fff1f4' : i % 2 ? '#ffb3ca' : '#ffcfdc')).join('')}</g></g>`;
const side = wave(0, 0, 0, 1.06, 'w1', '#5fc7a0') + goldKey(150, 62, .8, 28, 1) + wave(1, -34, 104, 1, 'w2', '#a6e27c') + wave(2, -62, 204, .95, 'w3', '#e6f79a');
const waves = (c) => `<svg class="waves ${c}" viewBox="0 0 230 420" preserveAspectRatio="xMinYMax meet" aria-hidden="true"><defs><clipPath id="wc"><path d="${curl}"/></clipPath>${[['w1', '#2f9a83', '#175a5c'], ['w2', '#5cb85a', '#23774f'], ['w3', '#a5d84e', '#3f9a4c']].map(([i, a, b]) => `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="380"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>${side}</svg>`;

// 空と里。月のまわりを、鍵穴の輪が回る。鍵穴の城と、かやぶきの家
const hut = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#2a1626" stroke-width="4" stroke-linejoin="round"><path d="M-30 0V-32H30V0Z" fill="#fff0cf"/><path d="M-46-28C-30-40-20-60-14-74H14C20-60 30-40 46-28 20-22-20-22-46-28Z" fill="#c98a45"/><path d="M-17-78H17V-70H-17Z" fill="#8a5230"/><path d="M-20-32Q-10-50-7-62M0-30V-62M20-32Q10-50 7-62" fill="none" stroke="#8a5230" stroke-width="3"/><path d="M-7 0V-19H7V0Z" fill="#3a6ea8"/><g fill="#ffd36b" stroke-width="3"><path d="M-24-20h11v10h-11ZM13-20h11v10H13Z"/></g></g>`;
const castle = `<g transform="translate(176 640)" stroke="#2a1626" stroke-width="5" stroke-linejoin="round"><path d="M-62 0V-44H-42V0ZM42 0V-44H62V0Z" fill="#f3e2ba"/><path d="M-68-42-52-72-36-42ZM36-42 52-72 68-42Z" fill="#e2573f"/><path d="M-38 0-24-62A40 40 0 1 1 24-62L38 0Z" fill="url(#gK)"/><path d="M-25-3-13-62A27 27 0 1 1 13-62L25-3Z" fill="none" stroke="#a8641a" stroke-width="3"/><path transform="translate(0 -72) scale(1.750)" d="${HOLE}" fill="#2a1626" stroke="none"/><path d="M-10 0V-20a10 10 0 0 1 20 0V0Z" fill="#7a2f2a" stroke-width="4"/><path d="M-22-130-28-156-12-146 0-164 12-146 28-156 22-130Z" fill="url(#gK)" stroke-width="4.500"/></g>`;
const cloud = (x, y, s, o) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 30H120a13 13 0 0 0 0-26H98A24 24 0 0 0 52-6 18 18 0 0 0 22 4H0a13 13 0 0 0 0 26Z" fill="#ffd9a0" opacity="${o}"/>`;
const rim = Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 200 330) translate(200 138)">${i % 3 ? '<path d="M-13 0H13M-6-6V6M6-6V6" stroke="#8a4a2a" stroke-width="4" stroke-linecap="round" fill="none"/>' : `<circle r="19" fill="#ffd98a" stroke="#8a4a2a" stroke-width="4"/><path transform="scale(.95)" d="${HOLE}" fill="#8a4a2a"/>`}</g>`).join('');
const FL = ['#fff6e0', '#ffb3ca', '#ffd36b', '#b7a2ff'];
const flowers = Array.from({ length: 34 }, (_, i) => { const x = n1(118 + (i * 61.700) % 170), y = n1(672 + (i * 37.300) % 180); return Math.abs(x - 200) < 34 + (y - 650) * .16 ? '' : `<g transform="translate(${x} ${y}) scale(${n1(.7 + (y - 660) / 260)})"><path d="M0-4.500A4.500 4.500 0 1 1 .1-4.500ZM-5 1A4 4 0 1 1-4.900 1ZM5 1A4 4 0 1 1 5.100 1Z" fill="${FL[i % 4]}" stroke="#23563f" stroke-width="1.500"/><circle cy="0" r="2" fill="#e2873f"/></g>`; }).join('');
const scene = `<svg id="oscene" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2b1a55"/><stop offset=".3" stop-color="#8a2f6b"/><stop offset=".55" stop-color="#ee7a45"/><stop offset=".72" stop-color="#ffcf6e"/></linearGradient><radialGradient id="moon"><stop stop-color="#fffbe0"/><stop offset=".75" stop-color="#ffe28a"/><stop offset="1" stop-color="#ffc04d"/></radialGradient><linearGradient id="field" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8fcf5a"/><stop offset=".5" stop-color="#3f9a56"/></linearGradient></defs>
<path fill="url(#sky)" d="M-300-200H700V1100H-300Z"/><g class="rays" fill="#fff3b8" opacity=".17">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 200 330)" d="M200 330 145-420H255Z"/>`).join('')}</g>
<circle cx="200" cy="330" r="210" fill="#e8913a"/><circle cx="200" cy="330" r="204" fill="#ffc861"/><circle cx="200" cy="330" r="178" fill="#e8913a"/><circle cx="200" cy="330" r="173" fill="url(#moon)"/><g class="rays rim">${rim}</g>${cloud(-52, 214, 1.1, .85)}${cloud(318, 262, 1, .85)}${cloud(-36, 482, 1.2, .8)}${cloud(300, 500, 1.15, .8)}
<path d="M-300 660V570Q-60 520 70 576 200 540 330 572 520 510 700 580V660Z" fill="#a8506e"/><path d="M-300 660V604Q-40 570 90 606 220 580 340 604 520 570 700 610V660Z" fill="#4f8f6e" stroke="#2a4a4a" stroke-width="4"/>
${castle}<path d="M-300 634Q200 620 700 634V1100H-300Z" fill="url(#field)" stroke="#23563f" stroke-width="5"/><path d="M166 628C160 660 226 690 206 730 170 780 150 830 140 1100H280C290 860 262 800 244 742 236 706 188 670 188 628Z" fill="#ffe2a6" stroke="#b5763a" stroke-width="4"/><path d="M186 662h12M212 706h14M196 752h20M214 800h20M190 830h16" stroke="#d9a466" stroke-width="5" stroke-linecap="round"/>${hut(116, 668, .74)}${hut(262, 670, .78)}${flowers}</svg>`;

// 桜の花びらが、風にのって流れる
const petals = Array.from({ length: 14 }, (_, i) => `<i class="spk" style="left:${(i * 37 + 9) % 97}%;top:${(i * 23 + 8) % 70 - 6}%;animation-delay:${-i * .9}s;animation-duration:${7 + i % 4}s"></i>`).join('');
export const openingHtml = `${scene}${waves('l')}${waves('r')}${petals}${lamps}<div class="logo">${logo}</div><small id="ver"></small>`;
