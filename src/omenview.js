// 大将の匂わせの見た目。石碑・残された跡・遺跡に立つ影・空と地面の気配。決まりと言葉は omens.js
import * as THREE from 'three';
import { heightAt } from './world.js';
import { ruinOf, STEP } from './ruins.js';
import { CLUES, LORDS, lords, stage } from './omens.js';
import { Youkai } from './youkai.js';

const DIM = new THREE.Color(0x857a66), WHITE = new THREE.Color(0xffffff), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
// 上から見た大きな鳥。両の翼と、ながい尾羽
const birdTex = () => paint(768, 768, (g) => {
  g.scale(3, 3); g.fillStyle = '#1a1230'; g.translate(128, 0);
  for (const s of [1, -1]) {
    g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(30, 62, 60, 30, 122, 44); for (let i = 0; i < 6; i++) { const x = 122 - i * 18, y = 62 + i * 15; g.lineTo(x - 2, y + 14); g.lineTo(x - 15, y + 4); } g.lineTo(0, 150); g.closePath(); g.fill();
    for (const [a, l] of [[5, 244], [20, 226], [36, 200]]) { g.beginPath(); g.moveTo(0, 130); g.quadraticCurveTo(a * 0.3 + 10, 180, a, l); g.quadraticCurveTo(a * 0.3 - 6, 190, -4, 140); g.fill(); g.beginPath(); g.ellipse(a, l - 4, 6, 10, -a / 60, 0, 7); g.fill(); } g.restore();
  }
  g.beginPath(); g.ellipse(0, 96, 20, 52, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 40, 11, 18, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, 28); g.lineTo(0, 8); g.lineTo(6, 28); g.fill();
});
// 金色の雲。上に、図鑑の影の絵とおなじ姿が、あぐらをかいている
const cloudTex = (src) => {
  const t = paint(512, 256, () => {}), g = t.image.getContext('2d'), draw = (im) => {
    g.clearRect(0, 0, 512, 256); const tail = g.createLinearGradient(0, 0, 330, 0); tail.addColorStop(0, '#ffd84a00'); tail.addColorStop(1, '#ffd84acc'); g.fillStyle = tail; for (const [y, h, x] of [[200, 20, 0], [224, 10, 70], [178, 9, 110]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(260, y - h, 360, y - h); g.lineTo(360, y + h); g.quadraticCurveTo(260, y + h, x, y); g.fill(); }
    if (im) { g.imageSmoothingQuality = 'high'; g.drawImage(im, 296, 0, 210, 210); }
    const puff = (o, c) => { g.fillStyle = c; for (const [x, y, r] of [[330, 206, 30], [370, 200, 34], [420, 202, 36], [466, 208, 28], [396, 216, 38]]) { g.beginPath(); g.arc(x, y - o, r - Math.abs(o) * 0.5, 0, 7); g.fill(); } }; puff(-3, '#c9781a'); puff(2, '#ffc02e'); puff(12, '#ffe58a'); t.needsUpdate = true;
  };
  draw(); if (src) { const im = new Image(); im.onload = () => draw(im); im.src = src; } return t;
};
const eyeTex = () => paint(256, 128, (g) => { const h = g.createRadialGradient(128, 64, 2, 128, 64, 126); h.addColorStop(0, '#ff5a4acc'); h.addColorStop(0.35, '#ff1e2a66'); h.addColorStop(1, '#ff002000'); g.fillStyle = h; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ff2a3a'; g.beginPath(); g.moveTo(44, 64); g.quadraticCurveTo(128, 22, 212, 64); g.quadraticCurveTo(128, 106, 44, 64); g.fill(); g.fillStyle = '#fff2e0'; g.beginPath(); g.ellipse(128, 64, 11, 19, 0, 0, 7); g.fill(); });
const sparkTex = () => paint(64, 64, (g) => { const h = g.createRadialGradient(32, 32, 1, 32, 32, 31); h.addColorStop(0, '#fff'); h.addColorStop(0.3, '#ffe9a0'); h.addColorStop(1, '#ff8a1e00'); g.fillStyle = h; g.fillRect(0, 0, 64, 64); });

const N = 16, SPAN = 23, tmp = new THREE.Vector3();
export class Omens {
  // get: () => 小物の表を約束する
  constructor(world, get, shade) {
    this.shadeSrc = shade; this.w = world; this.get = get; this.t = 0; this.shake = 0; this.act = null; this.force = null; this.s = null;
    for (const c of CLUES) world.rounds.push({ x: c.x, z: c.z, r: c.kind === 'stele' ? 0.78 : 0.42 });
    this.list = CLUES.map((c) => ({ c, on: 0 }));
    this.ghosts = lords.map((id) => { const y = new Youkai(id, 0, false), r = ruinOf(id); y.plain = true; y.shade(LORDS[id].rim, LORDS[id].eye); y.obj.position.set(r.x, r.y + STEP, r.z); y.obj.scale.setScalar(1.5); y.obj.visible = false; world.scene.add(y.obj); return { id, r, y, v: 0, seen: false }; });
  }
  set(s) { this.s = s; for (const q of this.list) q.to = s.omen?.found.includes(q.c.id) ? 1 : 0; }
  load() { return (this.job ??= this.get().then((a) => { Object.assign(this.w.a, a); for (const q of this.list) this.build(q); })); }
  build(q) {
    const { c } = q, k = LORDS[c.lord].part, y = heightAt(c.x, c.z) - 0.05, stone = c.kind === 'stele', r = stone ? 0 : 0.45 * Math.sin(c.x * 7.3);
    q.m = this.w.one(`${c.kind}_${k}`, c.x, c.z, { y, r, line: 2, s: stone ? 1.12 : 1.15 }); q.m.visible = false;
    if (stone && this.w.a['mark_' + k]) { q.glow = new THREE.Mesh(this.w.a['mark_' + k], new THREE.MeshBasicMaterial({ color: DIM.clone() })); q.m.add(q.glow); }
    if (!stone) { q.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: (this.spark ??= sparkTex()), color: LORDS[c.lord].c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); q.spark.position.set(0, 0.9, 0.2); q.m.add(q.spark); }
  }
  // 手のとどく石碑か跡
  near(p, d = 1.95) { let best = d, r = null; for (const c of CLUES) { const k = Math.hypot(c.x - p.x, c.z - p.z); if (k < best) { best = k; r = c; } } return r; }
  // 気配をひとつ見せる。鳥の影・金色の雲・地鳴りと赤い目
  fire(kind, p, yaw) {
    this.end(); const f = [-Math.sin(yaw), -Math.cos(yaw)], q = { kind, t: 0, x: p.x, z: p.z, f, long: { bird: 3.6, cloud: 4.2, quake: 2.6 }[kind], side: Math.random() < 0.5 ? 1 : -1 };
    if (kind === 'bird') {
      if (!this.bird) { const g = new THREE.PlaneGeometry(SPAN, SPAN, N, N).rotateX(-Math.PI / 2); this.flat = g.attributes.position.array.slice(); this.bird = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: birdTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.bird.frustumCulled = false; this.bird.renderOrder = 1; this.w.scene.add(this.bird); }
      q.o = this.bird; q.dir = yaw + q.side * 0.42;
    } else {
      const k = kind === 'cloud' ? 'cloud' : 'eye'; this[k] ??= new THREE.Sprite(new THREE.SpriteMaterial({ map: k === 'cloud' ? cloudTex(this.shadeSrc) : eyeTex(), transparent: true, depthWrite: false, fog: false })); this.w.scene.add(this[k]); q.o = this[k];
      if (k === 'cloud') { this[k].material.map.repeat.x = q.side; this[k].material.map.offset.x = q.side < 0 ? 1 : 0; this[k].material.map.wrapS = THREE.RepeatWrapping; }
    }
    q.o.visible = true; this.act = q; this.fly(0);
  }
  end() { if (this.act) this.act.o.visible = false; this.act = null; this.shake = 0; }
  fly(dt) {
    const q = this.act; if (!q) return; q.t += dt; const k = q.t / q.long; if (k >= 1) { this.end(); return; }
    if (q.kind === 'bird') {
      const d = (k - 0.5) * 74, sx = -Math.sin(q.dir), sz = -Math.cos(q.dir), cx = q.x + q.f[0] * 6 + sx * d, cz = q.z + q.f[1] * 6 + sz * d, a = this.bird.geometry.attributes.position, beat = 1 + 0.10 * Math.sin(q.t * 7), c = Math.cos(q.dir), n = Math.sin(q.dir);
      for (let i = 0; i < a.count; i++) { const u = this.flat[i * 3] * beat, v = this.flat[i * 3 + 2], x = cx + u * c + v * n, z = cz - u * n + v * c; a.setXYZ(i, x, heightAt(x, z) + 0.28, z); }
      a.needsUpdate = true; this.bird.material.opacity = 0.6 * sm(0, 0.12, k) * sm(1, 0.88, k);
    } else if (q.kind === 'cloud') {
      const d = (k - 0.5) * 92 * q.side; q.o.position.set(q.x + q.f[0] * 66 - q.f[1] * d, heightAt(q.x, q.z) + 15.5 + 2.2 * Math.sin(k * 7), q.z + q.f[1] * 66 + q.f[0] * d); q.o.scale.set(26, 13, 1); q.o.material.opacity = sm(0, 0.08, k) * sm(1, 0.92, k);
    } else {
      this.shake = 0.16 * sm(0, 0.1, k) * sm(0.75, 0.3, k); const o = 0.06 + 0.94 * sm(0.25, 0.36, k) * sm(0.92, 0.82, k) * (Math.abs(k - 0.6) < 0.018 ? 0.15 : 1), x = q.x + q.f[0] * 44 - q.f[1] * 5 * q.side, z = q.z + q.f[1] * 44 + q.f[0] * 5 * q.side;
      q.o.position.set(x, Math.max(heightAt(x, z), heightAt(q.x, q.z)) + 6.4, z); q.o.scale.set(9, 4.5 * o, 1); q.o.material.opacity = sm(0.22, 0.32, k) * sm(0.95, 0.85, k);
    }
  }
  // 影が消えた時に、その大将の名前を返す
  update(dt, p, live) {
    this.t += dt; this.fly(dt); if (!this.s) return null; let gone = null; if (p) this.load();
    for (const q of this.list) {
      if (!q.m) continue; q.m.visible = !p || Math.hypot(q.c.x - p.x, q.c.z - p.z) < 85; if (!q.m.visible) continue; q.on += (q.to - q.on) * Math.min(1, dt * 2);
      if (q.glow) q.glow.material.color.copy(DIM).lerp(tmpC.set(LORDS[q.c.lord].c), q.on).lerp(WHITE, q.on * (0.15 + 0.15 * Math.sin(this.t * 2.3)));
      if (q.spark) { const k = 0.5 + 0.5 * Math.sin(this.t * 2.6 + q.c.x); q.spark.scale.setScalar((0.28 + 0.3 * k) * (1 - 0.5 * q.on)); q.spark.material.opacity = (0.45 + 0.5 * k) * (1 - 0.7 * q.on); q.spark.position.y = 0.75 + 0.5 * k; }
    }
    for (const g of this.ghosts) {
      const k = stage(this.s, g.id), on = this.force === g.id, d = p ? Math.hypot(g.r.x - p.x, g.r.z - p.z) : 999, can = on || (k < 3 && !this.force && d < 64);
      if (can) g.y.wake(); else if (g.y.body || g.want) { g.y.sleep(); g.v = 0; } g.want = can; g.y.obj.visible = can && g.v > 0.01; if (!can) { g.seen = false; continue; }
      const to = on ? 1 : sm(12, 16.5, d) * sm(60, 50, d); g.v += (to - g.v) * Math.min(1, dt * (to < g.v ? 3.2 : 1.6));
      if (g.v > 0.5) g.seen = true; if (g.seen && !on && live && d < 12.5 && g.v < 0.3) { g.seen = false; gone = g.id; }
      if (!g.y.obj.visible) continue; g.y.veil(g.v * [0.10, 0.62, 0.94][Math.min(2, k)], g.v); g.y.obj.position.y = g.r.y + STEP + (1 - g.v) * 0.5; g.y.update(dt);
    }
    return gone;
  }
}
const tmpC = new THREE.Color();
