// めぐり灯。野の「けはい」にひそむ妖を、灯りで照らして見つける。決まりごと（場所・相手・もどる時刻）と、照らす遊びの画面
import { coast, inTown, onBridge, rng, streamDist, TOWER, wet, woods } from './land.js';
import { FOES } from './data.js';
import { GLINTS } from './glints.js';

export const REST = 420, REACH = 2.8, FEEL = 15;
const POOL = { wood: ['dongurin', 'karebaku', 'kagitcho'], shore: ['kozenigani', 'denchi', 'kozenigani'], hill: ['kagitcho', 'kakiguma', 'denchi'], field: ['kazekomori', 'kakiguma', 'karebaku', 'dongurin'] };
export const SPOTS = (() => {
  const r = rng(411), out = [];
  for (let k = 0; out.length < 20 && k < 6000; k++) {
    const x = -108 + r() * 216, z = -178 + r() * 218;
    if (coast(x, z) < 7 || inTown(x, z, 6) || wet(x, z) > 0.02 || onBridge(x, z) || streamDist(x, z) < 4 || Math.hypot(x - TOWER.x, z - TOWER.z) < 15 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 26) || GLINTS.some((o) => Math.hypot(o.x - x, o.z - z) < 5)) continue;
    out.push({ id: out.length, x, z, pool: POOL[coast(x, z) < 18 ? 'shore' : woods(x, z) > 0.4 ? 'wood' : Math.hypot(x - 74, z + 62) < 34 || Math.hypot(x - 54, z + 132) < 28 ? 'hill' : 'field'] });
  }
  return out;
})();
const memo = (s, o) => (s.hunt ??= {})[o.id];
export const hides = (s, o) => !(s.time < (memo(s, o)?.t ?? -1));
export const whoAt = (s, o) => o.pool[(o.id + (memo(s, o)?.n || 0)) % o.pool.length];
export function leave(s, o, found) { const m = memo(s, o); s.hunt[o.id] = { t: s.time + (found ? REST : 40), n: (m?.n || 0) + (found ? 1 : 0) }; }

const LV = ['E', 'D', 'C', 'B', 'A', 'S', 'SS'];
const WISP = '<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 5c5 12 22 17 22 38a22 24 0 0 1-44 0c0-9 5-13 8-20 2 5 4 6 6 6 1-9 3-16 8-24z" fill="#b79bff" stroke="#2a1626" stroke-width="4.500" stroke-linejoin="round"/><path d="M40 28c3 7 12 9 12 19a12 13 0 0 1-24 0c0-8 9-10 12-19z" fill="#efe6ff"/><ellipse cx="33.500" cy="47" rx="3.600" ry="5.600" fill="#2a1626"/><ellipse cx="46.500" cy="47" rx="3.600" ry="5.600" fill="#2a1626"/></svg>';
// 遊びの決まり。x,y は 0〜1。照らしている間だけ見つけた度が増え、はずすとゆっくり減る
export class Hunt {
  constructor(rank, rand = Math.random) { const k = LV.indexOf(rank); this.k = k; this.a = rand() * 6; this.t = 0; this.time = 15; this.got = 0; this.x = 0.5; this.y = 0.55; this.r = 0.2; this.sp = 0.5 + k * 0.16; this.need = 1.5 + k * 0.2; this.end = null; this.move(); }
  move() { const q = this.a + this.t * this.sp; this.wx = 0.5 + 0.35 * Math.sin(q * 1.3) * Math.cos(q * 0.37 + this.a); this.wy = 0.5 + 0.27 * Math.sin(q * 0.9 + 1.4 + this.a) + 0.05 * Math.sin(q * 3.1); }
  aim(x, y) { this.x = Math.min(0.96, Math.max(0.04, x)); this.y = Math.min(0.92, Math.max(0.1, y)); }
  // h=縦÷横。丸い灯りにするため
  step(dt, h = 1.2) {
    if (this.end) return this.end; this.t += dt; this.move(); this.on = Math.hypot(this.wx - this.x, (this.wy - this.y) * h) < this.r;
    this.got = Math.max(0, this.got + (this.on ? dt : -dt * 0.35)); this.time -= dt;
    if (this.got >= this.need) this.end = 'found'; else if (this.time <= 0) this.end = 'lost'; return this.end;
  }
}
export class SeekView {
  constructor(top, sheet, rank, sfx) {
    this.h = new Hunt(rank); this.sfx = sfx; const e = (this.el = document.createElement('div')); e.id = 'seek'; e.innerHTML = `<div class="swisp">${WISP}<i></i></div><div class="sdark"></div><div class="slamp"></div>`; top.append(e); [this.w, this.d, this.l] = e.children;
    const p = (this.pad = document.createElement('div')); p.className = 'seekpad'; p.innerHTML = '<b>めぐり灯</b><p>上の画面か、ここを指でなぞって<br>灯りを動かす。妖を照らしつづけよう</p><div class="oil"><i></i></div>'; const x = document.createElement('button'); x.textContent = 'やめる'; x.onclick = () => { this.h.end ??= 'quit'; }; sheet(p, x);
    this.oil = p.querySelector('i'); let last = null;
    const abs = (ev) => { const b = e.getBoundingClientRect(); this.h.aim((ev.clientX - b.left) / b.width, (ev.clientY - b.top) / b.height); };
    e.onpointerdown = (ev) => { ev.stopPropagation(); e.setPointerCapture?.(ev.pointerId); abs(ev); }; e.onpointermove = (ev) => { ev.stopPropagation(); if (ev.buttons || ev.pointerType !== 'mouse') abs(ev); };
    p.onpointerdown = (ev) => { p.setPointerCapture?.(ev.pointerId); last = [ev.clientX, ev.clientY]; }; p.onpointermove = (ev) => { if (!last) return; const b = e.getBoundingClientRect(); this.h.aim(this.h.x + (ev.clientX - last[0]) * 1.5 / b.width, this.h.y + (ev.clientY - last[1]) * 1.5 / b.height); last = [ev.clientX, ev.clientY]; }; p.onpointerup = p.onpointercancel = () => { last = null; };
    this.done = new Promise((r) => { this.fin = r; }); this.draw();
  }
  draw() {
    const h = this.h, b = this.el.getBoundingClientRect(), r = h.r * b.width, q = h.got / h.need, flick = 1 + 0.03 * Math.sin(h.t * 11);
    this.d.style.background = `radial-gradient(circle ${r * 1.5 * flick}px at ${h.x * 100}% ${h.y * 100}%,#ffe9a000 0,#ffe08a22 52%,#1b1440e0 78%,#130e30f2 100%)`;
    this.l.style.cssText = `left:${h.x * 100}%;top:${h.y * 100}%;width:${r * 2}px;height:${r * 2}px`; this.w.style.left = h.wx * 100 + '%'; this.w.style.top = h.wy * 100 + '%';
    this.w.style.opacity = h.on ? 1 : 0; this.w.style.setProperty('--q', q * 360 + 'deg'); this.w.classList.toggle('on', !!h.on); this.oil.style.width = Math.max(0, h.time / 15 * 100) + '%';
  }
  tick(dt) {
    if (this.over) return; const was = this.h.on, b = this.el.getBoundingClientRect(), end = this.h.step(dt, b.height / b.width); if (this.h.on && !was) this.sfx('tick', 6); this.draw();
    if (end) { this.over = true; this.el.classList.add(end); setTimeout(() => { this.el.remove(); this.fin(end); }, end === 'found' ? 520 : 60); }
  }
}
