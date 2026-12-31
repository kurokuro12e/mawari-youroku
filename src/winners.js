// 勝ったあとの表彰台。いちばん活躍した子を まんなかに、いっしょに戦った2体が両わきで とびはねる
import * as THREE from 'three';
import { toonMaterial, toonLights, addOutline } from './toon.js';
import { Youkai, extent, faceKey } from './youkai.js';

// いちばん活躍した子から順に3体。与えたダメージと、いやした分で くらべる
export const score = (a) => (a.dealt || 0) + 0.8 * (a.cured || 0) + 0.01 * (a.out || 0);
export const podium = (allies) => allies.filter((a) => !a.empty).sort((a, b) => score(b) - score(a)).slice(0, 3).map((a) => a.id);

const COLS = [0xff6a5a, 0xffd23f, 0x2fbfa8, 0xff9ec4, 0xffffff];
// 晴れた空と、草の丘。むずかしい飾りは置かず、3体が いちばん目立つように
function backdrop() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 64; c.height = 512; const q = g.createLinearGradient(0, 0, 0, 512); for (const [t, k] of [[0, '#4fb0ee'], [0.42, '#8fd3f7'], [0.62, '#dff5ff'], [1, '#fff6d8']]) q.addColorStop(t, k); g.fillStyle = q; g.fillRect(0, 0, 64, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const flat = (o) => new THREE.MeshBasicMaterial({ depthWrite: false, toneMapped: false, ...o }), m = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), flat({ map: t })); m.position.set(0, 3, -14);
  const s = new THREE.Shape(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = a + Math.PI / 12; s.moveTo(0, 0); s.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); s.lineTo(Math.cos(b) * 40, Math.sin(b) * 40); s.lineTo(0, 0); }
  const f = new THREE.Mesh(new THREE.ShapeGeometry(s), flat({ color: 0xffffff, transparent: true, opacity: 0.2, side: THREE.DoubleSide })); f.position.set(0, 1.4, -13.5);
  const hill = [[-5.2, -3.4, -11, 6.4, 0x8fd487], [5.6, -4.2, -10, 7, 0x7cc878]].map(([x, y, z, r, col]) => { const h = new THREE.Mesh(new THREE.CircleGeometry(r, 48), flat({ color: col })); h.position.set(x, y, z); return h; });
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.4, 72), toonMaterial({ color: 0x74c65a })); lawn.position.set(0, -0.2, -3.2); lawn.receiveShadow = true; return [m, f, ...hill, lawn];
}
export class Winners {
  constructor(list) {                                           // list: [{ id, form }]
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 0.2, 80); this.t = 0; const { key } = toonLights(this.scene, 1024); key.position.set(2.5, 7, 6); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: 1, far: 20 }); key.shadow.camera.updateProjectionMatrix(); this.key = key;
    const set = backdrop(); this.fan = set[1]; this.scene.add(...set);
    this.list = list.map((q, i) => {
      const g = new THREE.Group(), h = [0.62, 0.34, 0.20][i], r = i ? 0.74 : 0.84; g.position.set([0, -1.42, 1.42][i], 0, [0.15, 0, 0][i]);
      for (const [R, H, Y, c] of [[r, h, h / 2, [0xf2b638, 0xd9e3ee, 0xe0925a][i]], [r * 1.08, 0.12, h, 0xfffaf0], [r * 1.1, 0.14, 0.07, 0xb9713c]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R, H, 48), toonMaterial({ color: c, gloss: 0.6 })); m.position.y = Y; m.userData.own = true; m.castShadow = m.receiveShadow = true; addOutline(m, 2.2); g.add(m); }
      const y = new Youkai(q.id, q.form); y.plain = true; const e = extent(faceKey(q.id, q.form)) || { h: 1.2, w: 0.7 }, k = Math.min((i ? 1.18 : 1.62) / e.h, (i ? 0.78 : 0.98) / e.w, i ? 1.35 : 1.7); y.obj.scale.setScalar(k); y.obj.position.y = h + 0.06; y.obj.rotation.y = i ? (i === 1 ? 0.32 : -0.32) : 0; g.add(y.obj); this.scene.add(g); g.scale.setScalar(0.001);
      return { y, g, i, next: 0.5 + i * 0.22, base: y.obj.rotation.y };
    });
    // 紙ふぶき
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.17), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 90); this.bits.frustumCulled = false; this.d = new THREE.Object3D(); this.bit = [...Array(90)].map((_, i) => ({ x: (Math.random() - 0.5) * 6, y: -1 + Math.random() * 6.5, z: -2 + Math.random() * 3.6, v: 0.8 + Math.random() * 0.8, s: Math.random() * 6, w: 2 + Math.random() * 4 })); const c = new THREE.Color(); this.bit.forEach((_, i) => this.bits.setColorAt(i, c.set(COLS[i % 5]))); this.scene.add(this.bits);
  }
  // top・low: 上と下の、札にかくれる割合。残りのまんなかに3体が入る
  resize(a, top, low) {
    const h = Math.max(0.2, 1 - top - low), t = Math.tan(THREE.MathUtils.degToRad(15)), v = a / h, d = Math.max(3.0 / (2 * t), 4.95 / (2 * t * v)); this.cam.position.set(0, 1.35 + d * 0.13, d); this.cam.lookAt(0, 1.16, 0); this.cam.aspect = v; this.cam.setViewOffset(v, 1, 0, -top / h, v, 1 / h); this.cam.updateProjectionMatrix();
  }
  tick(dt) {
    this.t += dt; this.fan.rotation.z += dt * 0.07;
    for (const q of this.list) {
      const k = Math.min(1, Math.max(0, (this.t - 0.12 * (2 - q.i)) / 0.32)), s = k <= 0 ? 0.001 : 1 + 0.18 * Math.sin(k * Math.PI) * (1 - k) - (1 - k) ** 3; q.g.scale.setScalar(Math.max(0.001, s));
      if (this.t > q.next) { q.next = this.t + (q.i ? 1.5 : 1.15) + Math.random() * 0.35; q.y.cheer(); } q.y.obj.rotation.y = q.base + 0.16 * Math.sin(this.t * 2.2 + q.i * 2); q.y.update(dt);
    }
    this.bit.forEach((b, i) => { b.y -= b.v * dt; if (b.y < -1.2) b.y = 5.5; this.d.position.set(b.x + 0.25 * Math.sin(this.t * 1.4 + b.s), b.y, b.z); this.d.rotation.set(this.t * b.w + b.s, this.t * b.w * 0.7, b.s); this.d.updateMatrix(); this.bits.setMatrixAt(i, this.d.matrix); }); this.bits.instanceMatrix.needsUpdate = true;
  }
  close() { for (const q of this.list) q.y.sleep(); this.key.shadow.map?.dispose(); this.bits.dispose(); this.scene.traverse((o) => { if (o.isMesh && (o.parent === this.scene || o.userData.own)) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose?.(); } }); }
}
