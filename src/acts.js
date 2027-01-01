// わざと かいふうの、指の操作。毎回ちがう物が出る。どれも、している間も戦いは進む
// run(種類, 台, 設定) → 止める関数。設定: seal=かいふう（失敗しても やりなおせる） art=まん中の絵 clock=戦いの時刻 step(0〜1)=進み done(出来 0〜1)=おわり sfx
export const WAZA_ACTS = ['mash', 'time', 'trace', 'rub', 'order', 'hold', 'flick'], SEAL_ACTS = ['turn', 'trace', 'rub', 'time', 'order', 'flick'];
export const HINTS = {
  waza: { mash: '光るまで連打！', time: '輪が重なった時に押せ！', trace: '光の道を なぞれ！', rub: 'こすって、力をよびだせ！', order: '1から じゅんに押せ！', hold: '押しつづけて、金の輪で はなせ！', flick: '矢じるしの向きへ はらえ！' },
  seal: { turn: '鍵を回せ！', trace: '印の道を、ゆびで なぞれ！', rub: '鍵のさびを、こすり落とせ！', time: '光が重なる時に、3回押せ！', order: '灯を 1から じゅんに押せ！', flick: 'お札を、矢の向きへ はがせ！' },
};
// 直前と同じ物は、つづけて出さない
export const pick = (list, last, rnd = Math.random) => { const l = list.filter((k) => k !== last); return l[Math.min(l.length - 1, Math.floor(rnd() * l.length))]; };
export const limitOf = (k) => (k === 'rub' ? 5.6 : 4.2);                                           // わざの操作の長さ（戦いの時間。秒）
export const near = (v) => Math.max(0, 1 - Math.max(0, Math.abs(v - 1) - 0.07) * 2.2);   // 輪の大きさと、的（1）との近さ

const TAU = Math.PI * 2, along = (f, n = 60) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), poly = (p) => p.slice(1).flatMap((q, i) => { const a = p[i], d = Math.hypot(q[0] - a[0], q[1] - a[1]), n = Math.max(1, Math.round(d / 6)); return Array.from({ length: n }, (_, k) => [a[0] + (q[0] - a[0]) * (k + (i ? 1 : 0)) / n, a[1] + (q[1] - a[1]) * (k + (i ? 1 : 0)) / n]); }).concat([p.at(-1)]);
const SHAPES = [
  () => poly([[-78, 40], [-34, -46], [0, 38], [36, -46], [78, 40]]),                         // やまなみ
  () => poly([[-66, -52], [30, -40], [-34, 12], [66, 2], [-14, 62]]),                        // いなずま
  () => along((t) => [-82 + 164 * t, Math.sin(t * TAU * 1.25) * 44]),                       // なみ
  () => along((t) => { const r = 66 - 52 * t, a = -1.2 + t * TAU * 1.7; return [Math.cos(a) * r * 1.1, Math.sin(a) * r]; }, 90),   // うず
  () => along((t) => { const a = -Math.PI / 2 + t * TAU; return [Math.cos(a) * 62 * 1.15, Math.sin(a) * 56]; }, 80),   // わ
  () => poly([[0, -60], [40, 56], [-66, -16], [66, -16], [-40, 56]]),                        // ほし
];
export function shape(rnd = Math.random) { const p = SHAPES[Math.min(SHAPES.length - 1, Math.floor(rnd() * SHAPES.length))](), f = rnd() < 0.5 ? -1 : 1; return p.map(([x, y]) => [x * f, y]); }
// なぞった線 a→b で、つぎの点へどこまで進むか。すこしの はみ出しは ゆるす
export function follow(path, i, a, b, wide = 19) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
  for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; for (let g = 0; i < path.length && g < 4; g++) { if (Math.hypot(path[i][0] - x, path[i][1] - y) > wide) break; i++; } }
  return i;
}
// かいふうの道。1本だけ、なだらかな線
const EASY = [
  () => along((t) => [-72 + 144 * t, 30 - 62 * Math.sin(t * Math.PI)]),                       // やま
  () => along((t) => [-72 + 144 * t, -30 + 62 * Math.sin(t * Math.PI)]),                      // たに
  () => along((t) => [-72 + 144 * t, Math.sin(t * TAU) * 30]),                                // なみ
  () => along((t) => [-66 + 132 * t, 38 - 76 * t - 14 * Math.sin(t * Math.PI)]),              // さか
];
export function easy(rnd = Math.random) { const p = EASY[Math.min(EASY.length - 1, Math.floor(rnd() * EASY.length))](); return rnd() < 0.5 ? p.map(([x, y]) => [-x, y]) : p; }
// かいふう用の、やさしい判定。太い指でもよいよう幅を広く取り、いちばん近い所の前後をぬる。向きも順番も問わず、とぎれても続きから
export const GLIDE = { wide: 38, near: 4, enough: 0.85 };
export function glide(path, seen, a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
  for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; let best = -1, d = GLIDE.wide; path.forEach((p, j) => { const q = Math.hypot(p[0] - x, p[1] - y); if (q <= d) { d = q; best = j; } }); if (best >= 0) for (let j = Math.max(0, best - GLIDE.near); j <= Math.min(path.length - 1, best + GLIDE.near); j++) seen.add(j); }
  return Math.min(1, seen.size / path.length / GLIDE.enough);
}
const WAYS = [['→', 1, 0, 0], ['←', -1, 0, 180], ['↑', 0, -1, -90], ['↓', 0, 1, 90]];
export const swipe = (dx, dy, w) => { const d = Math.hypot(dx, dy); return d ? (dx * WAYS[w][1] + dy * WAYS[w][2]) / d : 0; };

const NS = 'http://www.w3.org/2000/svg', svg = (html) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', '-100 -80 200 160'); e.setAttribute('class', 'act'); e.setAttribute('aria-hidden', 'true'); e.innerHTML = html; return e; }, el = (c, t) => { const e = document.createElement('i'); e.className = c; if (t !== undefined) e.textContent = t; return e; };
const line = (p) => 'M' + p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L');

export function run(kind, box, o) {
  const rnd = o.rnd || Math.random, limit = o.limit || limitOf(kind), t0 = o.clock(), w0 = performance.now(); let live = true, now = 0, id = null, last = null, start = null;
  const on = {}, step = (p) => { now = Math.min(1, p); o.step?.(now); }, stop = () => { live = false; clearInterval(T); box.onpointerdown = box.onpointermove = box.onpointerup = box.onpointercancel = null; }, done = (s) => { if (!live) return; stop(); o.done(Math.max(0, Math.min(1, s))); };
  const bad = () => { o.sfx('no'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); };
  // 台のまん中を (0,0)、短いほうの はしを 80 とした場所
  const at = (e) => { const r = box.getBoundingClientRect(), s = Math.min(r.width / 200, r.height / 160) || 1; return [(e.clientX - r.left - r.width / 2) / s, (e.clientY - r.top - r.height / 2) / s]; };
  const loop = (f) => { const g = () => { if (!live) return; f(performance.now() - w0); requestAnimationFrame(g); }; g(); };
  box.onpointerdown = (e) => { if (id !== null && on.move) return; e.preventDefault(); id = e.pointerId; try { box.setPointerCapture(id); } catch { /* 試験用の指 */ } last = start = at(e); on.down?.(last); };
  box.onpointermove = (e) => { if (e.pointerId !== id || !live) return; const p = at(e), a = last; last = p; on.move?.(a, p); };
  box.onpointerup = box.onpointercancel = (e) => { if (e.pointerId !== id) return; id = null; if (live) on.up?.(at(e)); };
  let over = () => done(now);
  const T = setInterval(() => { if (!o.seal && (o.clock() - t0 > limit || performance.now() - w0 > 14000)) over(); }, 60);   // 重い端末でも損をしないよう、戦いの時間で数える

  if (kind === 'mash') {
    const bar = el('fill'), t = document.createElement('em'); t.textContent = '連打！'; box.append(bar, t); let n = 0; const need = 14;
    on.down = () => { id = null; n++; o.sfx('tick', n); bar.style.height = Math.min(100, n / need * 100) + '%'; step(n / need); if (n >= need) done(1); };
  } else if (kind === 'time') {
    if (o.art) { const k = el('art'); k.innerHTML = o.art; box.append(k); } const goal = el('goal'), mv = el('mv'); box.append(goal, mv); let n = 0, q = performance.now(); const val = () => 1.9 - 1.5 * (((performance.now() - q) % 1150) / 1150);
    loop(() => { mv.style.transform = `scale(${val()})`; });
    on.down = () => { id = null; const s = near(val()); if (!o.seal) return done(s); if (s < 0.62) return bad(); n++; q = performance.now(); o.sfx('door'); step(n / 3); if (n > 2) done(1); };
  } else if (kind === 'trace' && o.seal) {
    // かいふう: 1本の道を1回。どちらの はしから なぞってもよく、指をはなしても続きから
    const p = easy(rnd), seen = new Set(), s = svg(`<path class="road" d="${line(p)}"/><path class="road in" d="${line(p)}"/><path class="lit" d=""/><circle class="to" r="15" cx="${p.at(-1)[0]}" cy="${p.at(-1)[1]}"/><circle class="here" r="17" cx="${p[0][0]}" cy="${p[0][1]}"/><g class="guide"><circle r="10"/><animateMotion dur="1.500s" repeatCount="indefinite" path="${line(p)}"/></g>`); s.classList.add('wide'); box.append(s); box.path = p;
    const go = (a, b) => {
      const was = seen.size, q = glide(p, seen, a, b); if (seen.size === was) return; s.querySelectorAll('.guide,.to,.here').forEach((e) => e.remove()); s.querySelector('.lit').setAttribute('d', q >= 1 ? line(p) : p.map((c, j) => (seen.has(j) ? `${seen.has(j - 1) ? 'L' : 'M'}${c[0].toFixed(1)} ${c[1].toFixed(1)}` : '')).join(''));
      if (Math.floor(seen.size / 7) > Math.floor(was / 7)) o.sfx('tick', Math.floor(seen.size / 7)); step(q); if (q >= 1) done(1);
    };
    on.down = (a) => go(a, a); on.move = go;
  } else if (kind === 'trace') {
    let i = 0, p = null; const s = svg(''); box.append(s);
    p = shape(rnd); s.innerHTML = `<path class="road" d="${line(p)}"/><path class="road in" d="${line(p)}"/><path class="lit" d=""/><circle class="to" r="9" cx="${p.at(-1)[0]}" cy="${p.at(-1)[1]}"/><circle class="here" r="11" cx="${p[0][0]}" cy="${p[0][1]}"/>`; box.path = p;
    const go = (a, b) => {
      const was = i; i = follow(p, i, a, b); if (i === was) return; const [, , lit, , here] = s.children, h = p[Math.min(i, p.length - 1)]; lit.setAttribute('d', line(p.slice(0, i))); here.setAttribute('cx', h[0]); here.setAttribute('cy', h[1]); if (Math.floor(i / 7) > Math.floor(was / 7)) o.sfx('tick', Math.floor(i / 7));
      step(i / p.length); if (i >= p.length) done(1);
    };
    on.down = (a) => go(a, a); on.move = go;
  } else if (kind === 'rub') {
    const W = 11, H = 9, seen = new Set(), c = document.createElement('canvas'), k = el('art big'), g = (c.width = 400, c.height = 320, c.getContext('2d')); k.innerHTML = o.art || ''; c.className = 'rust'; const rubs = svg('<path class="rubs" d="M-58-30 58-14-58 6 58 24-40 40"/><path class="rubs h" d="M-26 26-46 42-20 52z"/>'); rubs.classList.add('hint'); box.append(k, c, rubs);
    g.fillStyle = o.seal ? '#6e4326' : '#2b2a5e'; g.fillRect(0, 0, 400, 320); for (let i = 0; i < 260; i++) { g.fillStyle = (o.seal ? ['#8a5630', '#5a341c', '#a86a34'] : ['#3a3a7a', '#22214c', '#4a4a92'])[i % 3]; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(rnd() * 400, rnd() * 320, 8 + rnd() * 26, 5 + rnd() * 14, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 74;
    const go = (a, b) => {
      g.beginPath(); g.moveTo((a[0] + 100) * 2, (a[1] + 80) * 2); g.lineTo((b[0] + 100) * 2 + 0.01, (b[1] + 80) * 2); g.stroke(); const was = seen.size, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
      for (let q = 0; q <= n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, y = a[1] + (b[1] - a[1]) * q / n; for (let u = 0; u < W; u++) for (let v = 0; v < H; v++) if (Math.hypot((u + 0.5) / W * 200 - 100 - x, (v + 0.5) / H * 160 - 80 - y) < 19) seen.add(u * H + v); }
      if (seen.size === was) return; if (Math.floor(seen.size / 5) > Math.floor(was / 5)) o.sfx('tick', Math.floor(seen.size / 5)); step(seen.size / (W * H * (o.seal ? 0.66 : 0.5))); rubs.remove(); if (now >= 1) { c.style.opacity = 0; done(1); }
    };
    on.down = (a) => go(a, a); on.move = go;
  } else if (kind === 'order') {
    const n = o.seal ? 6 : 5, spots = [[-70, -44], [0, -50], [70, -44], [-72, 6], [0, 2], [72, 6], [-46, 54], [46, 54]].map((p) => [p, rnd()]).sort((a, b) => a[1] - b[1]).slice(0, n).map(([p]) => [p[0] + (rnd() - 0.5) * 10, p[1] + (rnd() - 0.5) * 8]); let i = 0, miss = 0; box.spots = spots;
    const s = svg(spots.map((p, k) => `<g class="numb${k ? '' : ' next'}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><circle r="19"/><text y="8">${k + 1}</text></g>`).join('')); box.append(s);
    on.down = (a) => { id = null; const k = spots.findIndex((p) => Math.hypot(p[0] - a[0], p[1] - a[1]) < 25); if (k < 0 || k < i) return; if (k !== i) { miss++; return bad(); } s.children[i].setAttribute('class', 'numb on'); i++; s.children[i]?.setAttribute('class', 'numb next'); o.sfx('tick', i * 2); step(i / n); if (i >= n) done(1 - miss * 0.12); };
    over = () => done(i / n - miss * 0.12);
  } else if (kind === 'hold') {
    const goal = el('goal'), ball = el('ball'), t = document.createElement('em'); t.textContent = '押しつづけろ！'; box.append(ball, goal, t); let h = 0; const val = () => (h ? 0.25 + (performance.now() - h) / 1300 : 0.25);
    loop(() => { const v = Math.min(1.45, val()); ball.style.transform = `scale(${v})`; ball.classList.toggle('ok', near(v) > 0.9); if (v >= 1.45) done(0.1); });
    on.down = () => { h = performance.now(); t.textContent = '金の輪で はなせ！'; o.sfx('tick', 2); }; on.up = () => { if (h) done(near(val())); }; over = () => done(h ? near(val()) : 0);
  } else if (kind === 'flick') {
    const n = 3; let i = 0, miss = 0, w = -1, used = false; const card = el('card'); box.append(card);
    const next = () => { let q; do { q = Math.floor(rnd() * 4) % 4; if (q === w) q = (q + 1 + Math.floor(rnd() * 3)) % 4; } while (q === w); w = q; box.dataset.to = WAYS[w][0]; card.className = 'card'; card.style.cssText = ''; card.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><path transform="rotate(${WAYS[w][3]})" d="M-36-13H4v-22L40 0 4 35V13h-40z"/></svg>`; void card.offsetWidth; card.classList.add('in'); }; next();
    on.down = () => { used = false; }; on.move = (a, b) => {
      if (used) return; const dx = b[0] - start[0], dy = b[1] - start[1]; if (Math.hypot(dx, dy) < 24) return; used = true; if (swipe(dx, dy, w) < 0.7) { miss++; return bad(); }
      const f = card.cloneNode(true); f.className = 'card out'; f.style.setProperty('--x', WAYS[w][1] * 260 + 'px'); f.style.setProperty('--y', WAYS[w][2] * 260 + 'px'); box.append(f); setTimeout(() => f.remove(), 320); i++; o.sfx(o.seal ? 'door' : 'tick', i * 3); step(i / n); if (i >= n) { card.hidden = true; done(1 - miss * 0.12); } else next();
    };
    over = () => done(i / n - miss * 0.12);
  }
  return stop;
}
