// 最初の相棒を選ぶ場面。戦闘の草原を借りて、石の台に3体を並べる。選ばれた子が前へ出てくる
import * as THREE from 'three';
import { toonMaterial, addOutline } from './toon.js';
import { Youkai } from './youkai.js';

export class Pick {
  constructor(stage, ids) {
    this.st = stage; this.sel = null; this.t = 0; this.all = new THREE.Group(); stage.scene.add(this.all);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.2, 120); this.cam.position.set(0, 2.05, 8.2); this.cam.lookAt(0, 0.42, 0);
    const stone = toonMaterial({ color: 0xb9b2d6 }), gold = toonMaterial({ color: 0xffc02e });
    this.list = ids.map((id, i) => {
      const g = new THREE.Group(), y = new Youkai(id);
      for (const [r, h, z, m] of [[0.60, 0.16, 0.08, stone], [0.50, 0.07, 0.19, gold]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, h, 12), m); c.position.y = z; c.castShadow = c.receiveShadow = true; addOutline(c, 2); g.add(c); }
      y.obj.position.y = 0.225; g.add(y.obj); this.all.add(g); g.position.set((i - 1) * 1.22, 0, 0.2); g.scale.setScalar(0.92); return { id, i, g, y };
    });
  }
  resize(a) { this.cam.aspect = a; this.cam.updateProjectionMatrix(); }
  select(id) { this.sel = id; this.list.find((o) => o.id === id).y.cheer(); }
  cheer() { this.list.find((o) => o.id === this.sel).y.cheer(); }
  tick(dt) {
    this.t += dt; const n = this.list.length, k = this.list.findIndex((o) => o.id === this.sel), e = Math.min(1, dt * 7);
    for (const o of this.list) {
      const d = k < 0 ? 0 : ((o.i - k + n + 1) % n) - 1, on = d === 0 && k >= 0, x = k < 0 ? (o.i - 1) * 1.22 : d * 1.30, z = k < 0 ? 0.2 : on ? 1.6 : -1.1, s = k < 0 ? 0.92 : on ? 1.32 : 0.86;
      o.g.position.x += (x - o.g.position.x) * e; o.g.position.z += (z - o.g.position.z) * e; o.g.scale.setScalar(o.g.scale.x + (s - o.g.scale.x) * e);
      o.y.obj.rotation.y = -o.g.position.x * 0.16 + (on ? Math.sin(this.t * 0.8) * 0.28 : 0); o.y.update(dt);
    }
  }
  close() { this.st.scene.remove(this.all); }
}
