// 一日の時間。昼→夕方→夜→朝。1周8分で、野や里を歩いている間だけ進む
export const LEN = 480, MORNING = 20, EVENING = 300;
// t: 時刻、sky/fog: 空、key/hemi/low: 日ざしと空と地面からの光、k/h: その強さ、tint: 遠くの島や戦いの背景にかける色、n: 夜の深さ
const DAY = { sky: 0x9fdcf7, fog: 0xb4e4f2, key: 0xfff3dc, hemi: 0xdfe6ff, low: 0xc9b4d8, k: 2.1, h: 1.75, tint: 0xffffff, n: 0 };
const DUSK = { sky: 0xf79a6c, fog: 0xf8c094, key: 0xffd2a4, hemi: 0xffe2d4, low: 0xbc98c0, k: 1.95, h: 1.5, tint: 0xffc09a, n: 0.4 };
const NIGHT = { sky: 0x1d2c68, fog: 0x32478c, key: 0xa9c0ff, hemi: 0x8ea2ec, low: 0x5c62a8, k: 1.4, h: 1.6, tint: 0x5668b4, n: 1 };
const DAWN = { sky: 0xf6b9c0, fog: 0xf8d2c8, key: 0xffd2b0, hemi: 0xe8d4f0, low: 0xc0a0cc, k: 1.8, h: 1.6, tint: 0xffd0cc, n: 0.3 };
const KEYS = [[0, DAY], [225, DAY], [255, DUSK], [268, DUSK], [292, NIGHT], [448, NIGHT], [464, DAWN], [480, DAY]];
const mix = (a, b, f) => [16, 8, 0].reduce((v, s) => v | Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * f) << s, 0);
export function airAt(t) {
  const x = ((t % LEN) + LEN) % LEN, i = KEYS.findIndex((k, j) => j && x <= k[0]), [t0, a] = KEYS[i - 1], [t1, b] = KEYS[i], f = (x - t0) / (t1 - t0), o = { near: 70, far: 300 };
  for (const k of ['sky', 'fog', 'key', 'hemi', 'low', 'tint']) o[k] = mix(a[k], b[k], f); for (const k of ['k', 'h', 'n']) o[k] = a[k] + (b[k] - a[k]) * f; return o;
}
export const partOf = (t) => { const x = ((t % LEN) + LEN) % LEN; return x < 235 ? 'day' : x < 280 ? 'dusk' : x < 456 ? 'night' : 'dawn'; };
export const NEWS = { dusk: '日がくれてきた……', night: '夜になった。夜だけの妖が出てくる', dawn: '東の空が、明るくなってきた', day: null };
export const fixDay = (s) => { if (!(s.clock >= 0 && s.clock < LEN)) s.clock = MORNING; };
