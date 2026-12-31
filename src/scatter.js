// たくさんの同じ部品（木・草・花・岩）を、少ない描画回数で出す。近い・中くらい・遠いで細かさを変え、動いた時だけ並べなおす
import * as THREE from 'three';
import { addOutline, seeThrough } from './toon.js';

export class Scatter {
  // lods: [{ geo, far, line, shadow }]（近い順）
  constructor(scene, mat, items, lods) {
    this.items = items; this.lods = [];
    let from = 0;
    for (const l of lods) {
      if (!l.geo) continue;
      const cap = Math.min(items.length, l.cap || items.length), m = new THREE.InstancedMesh(l.geo, mat, cap);
      m.frustumCulled = false; m.castShadow = !!l.shadow; m.receiveShadow = !!l.shadow; m.count = 0;
      const c = l.geo.attributes.color, q = l.line ? addOutline(m, l.line, (i) => c.getW(i)) : null;
      if (q) { q.material = seeThrough(q.material.clone(), q.material); q.frustumCulled = false; }
      scene.add(m); this.lods.push({ m, q, from, far: l.far, cap }); from = l.far;
    }
    const d = new THREE.Object3D();
    for (const o of items) { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.r || 0, 0); d.scale.setScalar(o.s || 1); d.updateMatrix(); o.m = d.matrix.toArray(); }
  }
  // ax, az = 見ている向き。half = 画面のはしまでの角度（向きが少し変わるまで選びなおさないので、その分ゆとりを足してある）
  update(x, z, ax, az, half = 1.1) {
    for (const l of this.lods) l.n = 0;
    const max = this.lods.at(-1).far;
    for (const o of this.items) {
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz);
      if (d > max || (d > 12 && dx * ax + dz * az < d * Math.cos(Math.min(1.1, half + 4.5 / d)))) continue;        // 画面の外は描かない。大きな木のはしや影が切れないよう、近いほど広く見る
      for (const l of this.lods) if (d < l.far) { if (l.n < l.cap) l.m.instanceMatrix.array.set(o.m, 16 * l.n++); break; }
    }
    for (const l of this.lods) { l.m.count = l.n; l.m.visible = l.n > 0; if (l.q) l.q.count = l.n; l.m.instanceMatrix.needsUpdate = true; }
  }
}
