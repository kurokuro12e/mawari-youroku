// 遺跡の見た目。ねむり→めざめ→しずまり で、刻まれた模様・光の柱・うかぶ石がかわる。模型は近づいた時に読む
import * as THREE from 'three';
import { RUINS, STEP, solids } from './ruins.js';

const DIM = new THREE.Color(0x857a66), WHITE = new THREE.Color(0xffffff);
function beamTex() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, '#fff0'); k.addColorStop(0.45, '#ffffff66'); k.addColorStop(0.93, '#fff'); k.addColorStop(1, '#ffffffa0'); g.fillStyle = k; g.fillRect(0, 0, 4, 256); return new THREE.CanvasTexture(c);
}
export class Ruins {
  // get: () => 部品の表を約束する
  constructor(world, get) {
    this.w = world; this.get = get; this.t = 0; const tex = beamTex();
    this.list = RUINS.map((d) => {
      world.rounds.push(...solids(d)); world.boxes.push({ x: d.x, z: d.z - 5.6, w: 10.4, d: 2.2, h: d.y + 7 });
      const col = new THREE.Color(d.light), beam = new THREE.Group();
      for (const [a, o] of [[1.3, 0.55], [2.6, 0.32]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(a * 1.25, a, 64, 28, 1, true).translate(0, 32, 0), new THREE.MeshBasicMaterial({ map: tex, color: col.clone().lerp(WHITE, a < 2 ? 0.3 : 0), transparent: true, opacity: o, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.userData.o = o; beam.add(m); }
      beam.position.set(d.x, d.y + STEP - 0.05, d.z - 7.6);   // 石のしるしのうしろから立つ。大将の姿をかくさない
      beam.visible = false; world.scene.add(beam);
      return { d, col, beam, on: 0, to: 0, call: 0, wake: 0 };
    });
  }
  // part(大将) は、組がどこまで集まったか（0〜1）。そろう前から、模様がすこしずつ光り、石がうきかける
  state(have, waiting, part = () => 0) { for (const r of this.list) { r.to = waiting.includes(r.d.legend) ? 1 : r.d.legend in have ? 0.55 : 0.42 * part(r.d.legend); r.wake = waiting.includes(r.d.legend) ? 1 : 0; } }
  // その場所の近くの遺跡を、読み終えるまで待つ
  need(p, far = 150) { const l = this.list.filter((r) => !r.job && Math.hypot(r.d.x - p.x, r.d.z - p.z) < far); for (const r of l) r.job = this.get().then((a) => this.build(r, a)); return Promise.all(this.list.filter((r) => Math.hypot(r.d.x - p.x, r.d.z - p.z) < far).map((r) => r.job)); }
  build(r, parts) {
    const { d } = r, w = this.w, y = d.y + STEP; Object.assign(w.a, parts);
    w.one('ruin_' + d.part, d.x, d.z, { y, line: 2.2 });
    const g = parts['glow_' + d.part]; if (g) { r.glow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: DIM.clone() })); r.glow.position.set(d.x, y, d.z); w.scene.add(r.glow); }
    r.rocks = parts.chunk ? [...Array(8)].map((_, i) => { const f = Math.PI + ((i + 0.5) / 8 - 0.5) * 3.7, k = 8.6 + 0.9 * Math.sin(i * 2.3), m = w.one('chunk', d.x + Math.sin(f) * k, d.z + Math.cos(f) * k, { y: d.y + 0.2, r: i * 1.7, s: 0.6 + 0.35 * ((i * 0.37) % 1), line: 2 }); return { m, h: 3.0 + 3.0 * ((i * 0.618) % 1), f }; }) : [];
  }
  update(dt, p) {
    this.t += dt; if (p) this.need(p, 120);
    for (const r of this.list) {
      r.on += (r.to - r.on) * Math.min(1, dt * 1.6); r.call += (r.wake - r.call) * Math.min(1, dt * 1.1);
      r.beam.visible = r.call > 0.02 && (!p || p.x > 500 === r.d.x > 500);
      if (r.beam.visible) { const q = 0.9 + 0.1 * Math.sin(this.t * 2.2); r.beam.scale.set(q, r.call, q); for (const m of r.beam.children) m.material.opacity = m.userData.o * r.call * (0.85 + 0.15 * Math.sin(this.t * 3.1)); }
      if (r.glow) r.glow.material.color.copy(DIM).lerp(r.col, Math.min(1, r.on * 1.6)).lerp(WHITE, r.on * (0.12 + 0.12 * Math.sin(this.t * 2.4)));
      for (const o of r.rocks || []) { o.m.position.y = r.d.y + 0.2 + r.on * (o.h + 0.22 * Math.sin(this.t * 1.3 + o.f * 3)); o.m.rotation.y += dt * 0.35 * r.on; }
    }
  }
}
