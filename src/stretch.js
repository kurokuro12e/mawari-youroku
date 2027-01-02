// 音の高さを変えずに、時間だけを ちぢめる・のばす（WSOLA）。短い切れはしを、波の形が つながる所をさがして重ねる
// ch=[左, 右] sr=細かさ from=始める所（秒） hit=当たる所（秒） rate=速さ。当たるところから後ろは、そのまま（余韻は ちぢめない）
export function stretch(ch, sr, from, hit, rate) {
  const H = Math.round(hit * sr), a = Math.max(0, Math.min(H, Math.round(from * sr))), lead = Math.round((H - a) / rate), n = lead + ch[0].length - H, out = ch.map(() => new Float32Array(n));
  if (Math.abs(rate - 1) < 0.02) { ch.forEach((c, k) => out[k].set(c.subarray(H - lead))); return { ch: out, lead: lead / sr }; }
  const W = Math.round(0.032 * sr / 2) * 2, h = W / 2, R = Math.round(0.007 * sr), w = Float32Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / W)), L = ch[0], sum = new Float32Array(lead + W);
  let prev = a; for (let o = -h; o < lead; o += h) {
    const goal = Math.round(a + (o + h) * rate) - h; let best = goal;
    if (o > -h) { let top = -Infinity; const nat = prev + h; for (let d = -R; d <= R; d += 4) { const s = goal + d; if (s < 0 || s + W > L.length || nat + W > L.length) continue; let c = 0, e = 1e-6; for (let i = 0; i < W; i += 6) { c += L[s + i] * L[nat + i]; e += L[s + i] ** 2; } c /= Math.sqrt(e); if (c > top) { top = c; best = s; } } }
    for (let i = 0; i < W; i++) { const t = o + i, s = best + i; if (t < 0 || t >= lead || s < 0 || s >= H) continue; sum[t] += w[i]; for (let k = 0; k < ch.length; k++) out[k][t] += ch[k][s] * w[i]; } prev = best;
  }
  for (let t = 0; t < lead; t++) if (sum[t] > 0.05) for (const c of out) c[t] /= sum[t];
  const f = Math.min(lead, Math.round(0.004 * sr)); for (let k = 0; k < ch.length; k++) { for (let i = 1; i <= f; i++) out[k][lead - i] *= i / f; for (let i = 1; i <= f; i++) out[k][lead - i] += ch[k][H - i] * (1 - i / f); out[k].set(ch[k].subarray(H), lead); }
  return { ch: out, lead: lead / sr };
}
