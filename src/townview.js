// みなみ通りの見た目。お金を出して建てたものが、門の南に ならんでいく。決まりは money.js
import * as THREE from 'three';
import { WORKS, built } from './money.js';
import { PATHS, ground } from './land.js';
import { addOutline, toonMaterial } from './toon.js';
import { Yoi } from './yoiview.js';

const SEE = 75, pathX = (z) => { const c = PATHS.find((p) => p.some(([, q]) => q > 30)); if (!c) return 0; for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return 0; };
const PAVE = Array.from({ length: 9 }, (_, i) => 19.6 + i * 2.95), LAMPS = [[-3.0, 20.6, 1], [3.0, 20.6, 0], [-3.0, 28.4, 1], [3.0, 28.4, 0], [-3.0, 35.6, 1], [3.0, 35.6, 0]];
// 家・足湯などの建つ所。木や岩は、はじめから よけておく
export const clearOf = (x, z) => z > 18 && z < 45 && (Math.abs(x) < 4.2 || WORKS.some((w) => w.id !== 'street' && Math.abs(x - w.x) < 3.9 && Math.abs(z - w.z) < 3.8));

class Fire { constructor(scene, glow) { this.g = new THREE.Group(); this.g.position.set(1, 0, 26); scene.add(this.g); this.glow = glow; this.shells(); this.far = 1e9; } get busy() { return this.wait.length > 0 || this.sky.some(Boolean); } }
for (const k of ['shells', 'fete', 'burst', 'sparks']) Fire.prototype[k] = Yoi.prototype[k];

export class Street {
  constructor(world) { this.w = world; this.t = 0; this.g = new THREE.Group(); this.g.visible = false; world.scene.add(this.g); this.m = toonMaterial({ vertexColors: true }); this.shown = {}; this.solid = new Set(); }
  // parts は、里の近くへ はじめて来た時に読む
  ready(parts, s) { this.p = parts; this.set(s); }
  mesh(name, x, z, { r = 0, y = ground(x, z), s = 1, line = 2 } = {}) { const geo = this.p[name], o = geo ? new THREE.Mesh(geo, this.m) : new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2).translate(0, 0.8, 0), toonMaterial({ color: 0xd9a566 })); o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; if (geo) { const c = geo.attributes.color; addOutline(o, line, (i) => c.getW(i)); } return o; }
  // いまの記録に合わせる。pop=いま建ったもの（ぽんと ふくらんで出る）
  set(s, pop) {
    for (const w of WORKS) {
      const on = built(s, w.id); this.collide(w, on); if (!this.p) continue; const key = on ? 'on' : 'lot', had = this.shown[w.id]; if (had?.key === key) { if (had.crop) had.crop.visible = !!s.town?.crop; continue; } if (had) this.g.remove(had.o);
      const o = new THREE.Group(), q = { key, o, w }; this.shown[w.id] = q; this.g.add(o);
      if (w.id === 'street') { if (!on) continue; for (const z of PAVE) { const x = pathX(z), y = ground(x, z), m = this.mesh('tw_pave', x, z, { line: 1, y }); m.castShadow = false; m.rotation.x = Math.atan2(ground(x, z - 1) - ground(x, z + 1), 2); m.rotation.z = Math.atan2(ground(x + 1, z) - ground(x - 1, z), 2); o.add(m); } for (const [x, z, k] of LAMPS) o.add(this.mesh('tw_lamp', pathX(z) + x, z, { r: k ? 0 : 0 })); }
      else if (!on) { if (built(s, 'street')) o.add(this.mesh('tw_lot', w.x, w.z, { line: 1.8 })); else q.key = 'none'; }
      else { o.add(this.mesh(`tw_${w.id}`, w.x, w.z, { line: 2.2 })); if (w.id === 'field') { q.crop = this.mesh('tw_crop', w.x, w.z, { line: 1.8 }); q.crop.visible = !!s.town?.crop; o.add(q.crop); } if (w.id === 'bath') { q.steam = this.steam(w); o.add(...q.steam); } }
      if (pop === w.id) q.pop = 0;
    }
  }
  collide(w, on) {
    if (!on || this.solid.has(w.id)) return; this.solid.add(w.id);
    if (w.box) this.w.boxes.push({ x: w.x, z: w.z, w: w.box[0], d: w.box[1], h: w.id === 'house' ? 4.2 : 1.4 }); if (w.ring) this.w.rounds.push({ x: w.x, z: w.z, r: w.ring });
    if (w.id === 'bath') for (const [x, z] of [[-2.15, -1.62], [2.15, -1.62], [-2.15, 1.62], [2.15, 1.62]]) this.w.rounds.push({ x: w.x + x, z: w.z + z, r: 0.2 }); if (w.id === 'street') for (const [x, z] of LAMPS) this.w.rounds.push({ x: pathX(z) + x, z, r: 0.25 });
  }
  glow() { return (this.tex ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 1, 32, 32, 32); k.addColorStop(0, '#ffffffc0'); k.addColorStop(0.4, '#ffffff48'); k.addColorStop(1, '#ffffff00'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })()); }
  steam(w) { return Array.from({ length: 7 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow(), transparent: true, depthWrite: false, opacity: 0.5, fog: false })); o.userData = { i, x: w.x + Math.cos(i * 2.4) * 0.9, z: w.z + Math.sin(i * 2.4) * 0.8, y: ground(w.x, w.z) + 0.5 }; return o; }); }
  fireworks(boom) { this.fire ??= new Fire(this.w.scene, this.glow()); this.fire.boom = boom; this.fire.fete(9); }
  update(dt, x, z) {
    this.t += dt; if (this.fire) this.fire.sparks(dt); this.g.visible = Math.hypot(x, z - 30) < SEE; if (!this.g.visible) return;
    for (const q of Object.values(this.shown)) {
      if (q.pop !== undefined) { q.pop += dt; const k = Math.min(1, q.pop / 0.7), e = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; q.o.scale.setScalar(Math.max(0.01, e)); const { x: a, z: b } = q.w, y = ground(a, b); q.o.position.set(a * (1 - e), y * (1 - e), b * (1 - e)); if (k >= 1) { delete q.pop; q.o.scale.setScalar(1); q.o.position.set(0, 0, 0); } }
      if (q.steam) for (const o of q.steam) { const u = (this.t * 0.28 + o.userData.i / 7) % 1; o.position.set(o.userData.x + Math.sin(u * 5 + o.userData.i) * 0.2, o.userData.y + u * 1.5, o.userData.z); o.scale.setScalar(0.5 + u * 1.1); o.material.opacity = 0.42 * Math.sin(u * Math.PI); }
    }
  }
}
