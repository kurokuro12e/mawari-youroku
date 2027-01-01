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
      // 石のしるしの まん中に ひらく、すみかへの入り口
      const [gy, gz, gr] = { sky: [4.15, -4.98, 2.5], sun: [3.75, -5.0, 2.2], gear: [2.75, -5.3, 1.5] }[d.part], gate = new THREE.Mesh(new THREE.CircleGeometry(gr, 56), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uC: { value: col.clone() } }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT, uK; uniform vec3 uC; varying vec2 vU; void main() { float r = length(vU), a = atan(vU.y, vU.x), s = sin(a * 3.0 + r * 9.0 - uT * 2.2), b = smoothstep(-0.1, 0.25, s); vec3 c = mix(uC * 0.62, uC, b); c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.75, 0.0, r) * 0.85 + 0.25 * smoothstep(0.55, 0.8, s)); gl_FragColor = vec4(c, uK * smoothstep(1.0, 0.9, r) * 0.94);\n#include <colorspace_fragment>\n}' }));
      gate.position.set(d.x, d.y + STEP + gy, d.z + gz); gate.visible = false; world.scene.add(gate);
      return { d, col, beam, gate, on: 0, to: 0, call: 0, wake: 0, door: 0, open: 0 };
    });
  }
  // part(大将) は、組がどこまで集まったか（0〜1）。そろう前から、模様がすこしずつ光り、石がうきかける
  state(have, waiting, part = () => 0, risen = waiting) { for (const r of this.list) { r.open = risen.includes(r.d.legend) ? 1 : 0; r.to = waiting.includes(r.d.legend) ? 1 : r.d.legend in have ? 0.55 : 0.42 * part(r.d.legend); r.wake = waiting.includes(r.d.legend) ? 1 : 0; } }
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
      r.door += (r.open - r.door) * Math.min(1, dt * 1.4); r.gate.visible = r.door > 0.02 && (!p || Math.hypot(p.x - r.d.x, p.z - r.d.z) < 140); if (r.gate.visible) { r.gate.material.uniforms.uT.value = this.t; r.gate.material.uniforms.uK.value = r.door; r.gate.scale.setScalar(0.2 + 0.8 * r.door); }
      if (r.glow) r.glow.material.color.copy(DIM).lerp(r.col, Math.min(1, r.on * 1.6)).lerp(WHITE, r.on * (0.12 + 0.12 * Math.sin(this.t * 2.4)));
      for (const o of r.rocks || []) { o.m.position.y = r.d.y + 0.2 + r.on * (o.h + 0.22 * Math.sin(this.t * 1.3 + o.f * 3)); o.m.rotation.y += dt * 0.35 * r.on; }
    }
  }
}
