// 1ファイル版の中に、モデルや曲を 文字として入れる詰め方。1文字に7ビット（base64は6ビット）なので、そのぶん小さい
// HTMLの中で 形が変わってしまう3つの文字（NUL・CR・<）だけ、別の文字に おきかえる
const SWAP = [0, 13, 60], TO = 0xC0;
export function enc7(b) {
  const out = []; let v = 0, n = 0, s = []; const put = (c) => { const k = SWAP.indexOf(c); s.push(k < 0 ? c : TO + k); if (s.length > 8000) { out.push(String.fromCharCode(...s)); s = []; } };
  for (const x of b) { v = v << 8 | x; n += 8; while (n >= 7) { n -= 7; put(v >> n & 127); } v &= 127; } if (n) put(v << 7 - n & 127); out.push(String.fromCharCode(...s)); return out.join('');
}
export function dec7(t) {
  const b = new Uint8Array(Math.floor(t.length * 7 / 8)); let v = 0, n = 0, j = 0;
  for (let i = 0; i < t.length; i++) { let c = t.charCodeAt(i); if (c >= TO) c = SWAP[c - TO]; v = v << 7 | c; n += 7; if (n >= 8) { n -= 8; b[j++] = v >> n; v &= 127; } } return b;
}
