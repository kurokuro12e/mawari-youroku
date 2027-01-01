// 宵あかり島の、体を動かす2つの遊び: 妖かけっこ・鬼火すくい。枠と共通の部品は yoiui.js（c）から受けとる
import { UNITS } from './data.js';
import * as Y from './yoigame.js';
import { art, btn, el } from './ui.js';

const wait = (t) => new Promise((r) => setTimeout(r, t)), COLORS = ['#e8553c', '#4a8af0', '#3fae5a', '#f2b02a', '#b060e0'], MOOD = ['絶好調', '好調', 'ふつう', 'のんびり', 'ねむそう'];
const face = (id) => `<img alt="" src="${art.faces[id] || ''}">`;

// ---- 妖かけっこ
export function race(c) {
  const { io, s, hall, foot, say, tell, lock, purse } = c; let on = 0, last = null;
  const draw = () => {
    const l = Y.lineup(s), list = el('div', 'yrunners'); io.save();
    l.forEach((q, i) => { const o = btn('', () => { if (c.busy) return; io.sfx('ok'); on = i; draw(); }, i === on ? 'on' : ''); o.style.setProperty('--c', COLORS[i]); o.setAttribute('aria-pressed', i === on); o.innerHTML = `<i>${i + 1}</i>${face(q.id)}<span><b>${UNITS[q.id].name}</b><small>${MOOD[q.rank]}・100回に ${q.w}回 1着</small></span><em>×${q.x}</em>`; list.append(o); });
    const play = btn(`${UNITS[l[on].id].name}に ${c.bet}枚`, run, 'main'); play.disabled = c.busy || s.casino.chip < c.bet; hall.replaceChildren(list); foot.replaceChildren(say, c.board(), c.bets(draw), play);
  };
  const run = async () => {
    if (c.busy) return; const r = Y.race(s, c.bet, on); if (!r) return; io.save(); lock(true); purse(s.casino.chip - r.win - c.extra(r)); const mine = on;
    const box = el('div', 'yrace'), field = el('div', 'yfield'), note = el('p', 'ynote ylive', '位置について……'), rank = el('div', 'yrank'); box.append(field);
    const lanes = r.line.map((q, i) => { const a = el('div', `ylane${i === mine ? ' mine' : ''}`), k = el('div', 'yrun'); k.style.setProperty('--c', COLORS[i]); k.innerHTML = `<div>${face(q.id)}<i>${i + 1}</i></div>`; a.append(k); field.append(a); return k; }); field.append(el('div', 'ygoal'), el('div', 'ystart'));
    hall.replaceChildren(box); foot.replaceChildren(note, rank, say); tell(`${UNITS[r.line[mine].id].name}を おうえんしよう！`);
    const W = box.clientWidth, L = W * 3.1, x0 = 14, x1 = L - 178, T = []; field.style.width = `${L}px`; r.order.forEach((i, n) => { T[i] = 7.2 + n * 0.26 + Math.random() * 0.12; });
    const ph = T.map(() => [Math.random() * 6, 0.05 + Math.random() * 0.05, 1.3 + Math.random()]), at = (i, t) => { const u = Math.min(1, t / T[i]); return u + Math.sin(ph[i][0] + u * 6.28 * ph[i][2]) * ph[i][1] * 4 * u * (1 - u); };
    for (const k of ['3', '2', '1']) { note.textContent = k; io.sfx('tick', 2); await wait(430); } note.textContent = 'スタート！'; io.sfx('dodge'); box.classList.add('go');
    let t = 0, was = performance.now(), lead = -1, said = 0, step = 0, done = 0; const end = T[r.order[0]];
    await new Promise((fin) => { const f = (now) => {
      if (!box.isConnected) { fin(); return; } t += Math.min(0.05, (now - was) / 1000); was = now; const p = lanes.map((_, i) => at(i, t)), top = p.indexOf(Math.max(...p)), px = (u) => x0 + (x1 - x0) * u;
      lanes.forEach((k, i) => { k.style.transform = `translateX(${px(p[i]) + Math.max(0, t - T[i]) * 60}px)`; }); field.style.transform = `translateX(${-Math.max(0, Math.min(L - W, px(Math.max(...p) * 0.6 + p[mine] * 0.4) - W * 0.45))}px)`;
      if ((step -= 1) < 0) { step = 9; io.sfx('step'); } if (t < end && top !== lead && t - said > 0.9) { said = t; lead = top; note.textContent = `${t / end > 0.75 ? 'さいごの直線！　' : ''}${UNITS[r.line[top].id].name}が 前に出た！`; io.sfx('turn', 1); }
      for (const i of r.order.slice(done)) if (t >= T[i]) { done++; const e = el('span', i === mine ? 'mine' : ''); e.style.setProperty('--c', COLORS[i]); e.innerHTML = `<small>${done}着</small>${face(r.line[i].id)}`; rank.append(e); io.sfx(done === 1 ? 'door' : 'tick', 1); if (done === 1) { box.classList.add('end'); note.textContent = `ゴール！　1着は ${UNITS[r.line[i].id].name}！`; } } else break;
      if (done < 5) requestAnimationFrame(f); else fin(); }; requestAnimationFrame(f); });
    tell(r.hit ? `1着 まちがいなし！　${r.win}枚！` : `${UNITS[r.line[mine].id].name}は ${r.order.indexOf(mine) + 1}着。よく はしったね`, r.hit ? 'win' : ''); await c.after(r); last = btn('つぎの組を 見る', () => { on = 0; tell('だれを おうえんする？'); draw(); }, 'main'); lock(false); foot.append(last);
  };
  tell(c.poor() ? '宵ふだ屋で、ふだを買ってこよう' : 'だれを おうえんする？'); draw();
}

// ---- 鬼火すくい
const INK = '#241636', TONE = { ao: ['#dffcff', '#5cc8ff', '#2a6ae8'], aka: ['#fff0d0', '#ff8a4a', '#e2382a'], kin: ['#ffffff', '#ffe27a', '#f0a81e'] };
function fire(g, f, t) {
  const z = f.k === 'kin' ? 17 : f.k === 'aka' ? 14 : 13, [a, b, d] = TONE[f.k], w = Math.sin(t * 7 + f.q * 3) * 2; g.save(); g.translate(f.x, f.y);
  const h = g.createRadialGradient(0, 0, 2, 0, 0, z * 2.5); h.addColorStop(0, b + 'aa'); h.addColorStop(1, b + '00'); g.fillStyle = h; g.fillRect(-z * 2.5, -z * 2.5, z * 5, z * 5);
  const drop = (k) => { g.beginPath(); g.moveTo(w * k, -z * 1.75 * k); g.bezierCurveTo(z * 0.5 * k, -z * 0.8 * k, z * k, -z * 0.5 * k, z * k, z * 0.15 * k); g.bezierCurveTo(z * k, z * 1.1 * k, -z * k, z * 1.1 * k, -z * k, z * 0.15 * k); g.bezierCurveTo(-z * k, -z * 0.6 * k, -z * 0.4 * k, -z * 0.7 * k, w * k, -z * 1.75 * k); g.closePath(); };
  drop(1); g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke(); g.fillStyle = d; g.fill(); drop(0.80); g.fillStyle = b; g.fill(); g.translate(0, z * 0.14); drop(0.5); g.fillStyle = a; g.fill(); g.fillStyle = INK; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * z * 0.34, 0, 2.1, 3.2, 0, 0, 7); g.fill(); } g.restore();
}
function net(g, x, y, k, paper) {
  const R = Y.POND.r; g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.lineWidth = 13; g.strokeStyle = INK; g.beginPath(); g.moveTo(R * 0.7, R * 0.7); g.lineTo(R * 1.7, R * 1.8); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#ff7a5a'; g.stroke();
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = `rgba(255,250,240,${0.30 + paper * 0.0035})`; g.fill(); const n = Math.floor((100 - paper) / 16); g.fillStyle = '#16205cdd'; for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.6, d = R * (0.25 + (i % 3) * 0.22); g.beginPath(); for (let j = 0; j < 7; j++) { const q = j / 7 * 6.283, e = (5 + i * 0.9) * (j % 2 ? 0.6 : 1.15); g.lineTo(Math.cos(a) * d + Math.cos(q) * e, Math.sin(a) * d + Math.sin(q) * e); } g.fill(); }
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4.5; g.strokeStyle = '#ff7a5a'; g.stroke(); g.restore();
}
export function pond(c) {
  const { io, s, hall, foot, say, tell, lock, purse } = c, P = Y.POND, box = el('div', 'ypond'), cv = document.createElement('canvas'), hud = el('div', 'yphud'), g = cv.getContext('2d'); cv.setAttribute('aria-label', '鬼火の池'); box.append(cv); let w = new Y.Pond(), live = false, alive = true, poi = null, fx = [], t = 0;
  hud.innerHTML = '<span><small>のこり時間</small><i><b class="t"></b></i></span><span><small>網の紙</small><i><b class="p"></b></i></span><em><b>0</b>点</em>'; const [bt, bp, pt] = ['.t', '.p', 'em b'].map((q) => hud.querySelector(q));
  const paint = () => {
    const k = cv.clientWidth / P.w, d = Math.min(2, devicePixelRatio || 1), cw = Math.round(cv.clientWidth * d), ch = Math.round(cv.clientHeight * d); if (!cw) return; if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } g.setTransform(k * d, 0, 0, k * d, 0, 0);
    const b = g.createRadialGradient(160, 120, 20, 160, 170, 260); b.addColorStop(0, '#2c4aa8'); b.addColorStop(0.6, '#1c2a74'); b.addColorStop(1, '#131748'); g.fillStyle = b; g.fillRect(0, 0, P.w, P.h); for (let i = -4; i <= 4; i++) { const y = i * 7.6, w = Math.sqrt(Math.max(0, 36 * 36 - y * y)); g.fillStyle = '#f2d692c8'; g.beginPath(); g.ellipse(228 + Math.sin(t * 1.6 + i) * 3, 80 + y, w, 2.9, 0, 0, 7); g.fill(); }
    g.lineWidth = 2; for (let i = 0; i < 13; i++) { const x = (i * 97 + t * 9) % 380 - 30, y = (i * 61) % P.h; g.strokeStyle = '#8fb4ff30'; g.beginPath(); g.ellipse(x, y, 20 + i % 4 * 6, 5, 0, 3.5, 5.9); g.stroke(); }
    for (const [x, y, r] of [[18, 300, 30], [52, 322, 22], [300, 20, 24]]) { g.fillStyle = '#2f8a5a'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, 0.5, 6.1); g.closePath(); g.fill(); g.stroke(); }
    for (const f of w.fires) fire(g, f, t); for (const q of fx) { if (q.k) { g.save(); g.globalAlpha = 1 - q.l * 0.4; const u = q.l * q.l; fire(g, { ...q, x: q.x + (160 - q.x) * u, y: q.y + (-40 - q.y) * u - Math.sin(q.l * 3.14) * 40 }, t); g.restore(); } else { g.strokeStyle = `rgba(220,240,255,${0.8 * (1 - q.l)})`; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, P.r * (0.8 + q.l * 1.1), 0, 7); g.stroke(); } if (q.p) { g.globalAlpha = 1 - q.l; g.font = '900 24px Mawari,sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = INK; g.lineJoin = 'round'; g.strokeText(`+${q.p}`, q.x, q.y - 30 - q.l * 24); g.fillStyle = '#ffe27a'; g.fillText(`+${q.p}`, q.x, q.y - 30 - q.l * 24); g.globalAlpha = 1; } }
    if (poi) net(g, poi.x, poi.y, 1.25 - 0.3 * Math.sin(Math.min(1, poi.l) * 3.14), w.paper);
  };
  const dip = (e) => { e.preventDefault?.(); if (!live) return; const q = cv.getBoundingClientRect(), x = (e.clientX - q.left) / q.width * P.w, y = (e.clientY - q.top) / q.height * P.h, got = w.dip(x, y); if (!got) return; poi = { x, y, l: 0 }; fx.push({ x, y, l: 0, p: got.reduce((a, f) => a + Y.FIRES[f.k].p, 0) }); for (const f of got) fx.push({ ...f, l: 0 }); io.sfx(got.length ? 'scoop' : 'splash', got.length); pt.textContent = w.pts; if (got.some((f) => f.k === 'kin')) tell('金の鬼火を すくった！', 'win'); }; cv.addEventListener('pointerdown', dip); c.dip = dip;
  let was = performance.now(); const loop = (now) => { if (!box.isConnected && !alive) return; const dt = Math.min(0.05, (now - was) / 1000); was = now; t += dt; if (live) w.step(dt); else for (const f of w.fires) f.q += dt; if (poi && (poi.l += dt / 0.3) > 1 && !live) poi = null; fx = fx.filter((q) => (q.l += dt / (q.k ? 0.5 : 0.6)) < 1); bt.style.width = `${Math.max(0, 100 - w.t / P.time * 100)}%`; bp.style.width = `${w.paper}%`; bp.className = w.paper < 30 ? 'p low' : 'p'; if (cv.isConnected) paint(); if (alive) requestAnimationFrame(loop); }; requestAnimationFrame(loop); c.end.then(() => { alive = false; });
  const draw = () => { const tb = el('div', 'ycatch'); tb.innerHTML = [...Y.CATCH].reverse().map((q) => `<span><small>${q.p}点から</small><b>×${q.x}</b></span>`).join(''); const play = btn(`${c.bet}枚で すくう`, start, 'main'); play.disabled = c.busy || s.casino.chip < c.bet; hall.replaceChildren(hud, box, say); foot.replaceChildren(tb, c.board(), c.bets(draw), play); };
  const start = async () => {
    if (c.busy || !Y.wade(s, c.bet)) return; io.save(); lock(true); purse(); w = new Y.Pond(); pt.textContent = 0; fx = []; draw(); const note = el('p', 'ynote ylegend'); note.innerHTML = '<b class="ao">青 1点</b><b class="aka">赤 2点</b><b class="kin">金 5点</b><br>水面を さわると、そこへ網をおろす。まとめて すくうと お得。すくうほど 紙が いたむよ'; foot.replaceChildren(note); tell('よーい……'); await wait(900); tell('すくえ！'); io.sfx('dodge'); live = true;
    await new Promise((f) => { const q = setInterval(() => { if (w.over || !box.isConnected) { clearInterval(q); f(); } }, 60); }); live = false; io.sfx(w.paper <= 0 ? 'no' : 'door'); const r = Y.haul(s, w.pts); io.save(); await wait(450); tell(`${w.paper <= 0 ? '紙が やぶれた！　' : 'おしまい！　'}${r.pts}点で ${r.win}枚`, r.win ? 'win' : ''); await c.after(r); lock(false); draw();
  };
  tell(c.poor() ? '宵ふだ屋で、ふだを買ってこよう' : 'うでしだい！ 網で 鬼火を すくおう'); draw();
}
