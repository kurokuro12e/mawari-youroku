// 下画面のスティック（指を置いた所が中心）・キーボード・上画面の見回し
export class Input {
  constructor(pad, knob, view) {
    this.x = this.y = 0; this.keys = new Set(); this.look = 0; this.enabled = true;
    let id = null, ox = 0, oy = 0;
    const R = 46;
    const base = pad.querySelector('.stick-base');
    const end = () => { id = null; this.x = this.y = 0; base.style.transform = knob.style.transform = ''; pad.classList.remove('on'); };
    pad.addEventListener('pointerdown', (e) => {
      if (id !== null) return;
      e.preventDefault(); id = e.pointerId; try { pad.setPointerCapture(id); } catch { /* 試験用の指 */ }
      const b = pad.getBoundingClientRect(), m = 62;
      ox = Math.min(b.right - m, Math.max(b.left + m, e.clientX)); oy = Math.min(b.bottom - m, Math.max(b.top + m, e.clientY));
      base.style.transform = `translate(${ox - (b.left + b.width / 2)}px,${oy - (b.top + b.height / 2)}px)`;
      pad.classList.add('on'); move(e);
    });
    const move = (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
      dx *= k; dy *= k; knob.style.transform = `translate(${dx}px,${dy}px)`;
      const m = Math.min(1, d / R); this.x = m < 0.16 ? 0 : dx / R; this.y = m < 0.16 ? 0 : dy / R;
    };
    pad.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, (e) => e.pointerId === id && end());
    let vid = null, vx = 0;
    view.addEventListener('pointerdown', (e) => { if (vid === null) { vid = e.pointerId; vx = e.clientX; } });
    addEventListener('pointermove', (e) => { if (e.pointerId === vid) { this.look += (e.clientX - vx) * 0.008; vx = e.clientX; } });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (e.pointerId === vid) vid = null; });
    addEventListener('keydown', (e) => this.keys.add(e.code)); addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); end(); });
    this.reset = end;
  }
  get move() {
    if (!this.enabled) return [0, 0];
    const k = (a, b) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    let x = this.x + k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), y = this.y + k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW');
    const d = Math.hypot(x, y); return d > 1 ? [x / d, y / d] : [x, y];
  }
}
