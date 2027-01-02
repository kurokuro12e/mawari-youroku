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

// まとめて描く部品（InstancedMesh）の、画面に入る分だけを 前へ つめて描く。kids = おなじ並びを つかう ふちどり・灯り
export class Sift {
  constructor(mesh, kids = []) { this.m = mesh; this.kids = [...mesh.children.filter((o) => o.isInstancedMesh), ...kids]; const g = mesh.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); this.r = g.boundingSphere.radius + g.boundingSphere.center.length(); this.n = mesh.count; this.take(); }
  take() { this.all = this.m.instanceMatrix.array.slice(0, this.n * 16); this.show(this.n); }      // ならびを 書きかえたあとに よぶ
  show(n) { this.m.count = n; for (const k of this.kids) k.count = n; }
  update(x, z, ax, az, half = 1.1) {
    const a = this.all, out = this.m.instanceMatrix.array; let n = 0;
    for (let i = 0; i < a.length; i += 16) {
      const dx = a[i + 12] - x, dz = a[i + 14] - z, d = Math.hypot(dx, dz), r = this.r * Math.hypot(a[i], a[i + 1], a[i + 2]);
      if (half < 3 && d > 12 + r && dx * ax + dz * az < d * Math.cos(Math.min(3.1, half + Math.asin(Math.min(1, (r + 4) / d))))) continue;
      for (let j = 0; j < 16; j++) out[n * 16 + j] = a[i + j]; n++;
    }
    this.show(n); this.m.instanceMatrix.needsUpdate = true;
  }
}
// 少し動くか、向きが変わった時だけ、描く物を 選びなおす。at = まえに 選んだ時の ようす（なければ 必ず 選ぶ）
export function gaze(at, cam, x, z, sets) {
  const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, ax = -e[8] / l, az = -e[10] / l, a = Math.atan2(ax, az), d = at && Math.atan2(Math.sin(a - at.a), Math.cos(a - at.a)); if (at && Math.hypot(x - at.x, z - at.z) < 2 && Math.abs(d) < 0.12 && at.up === e[9] > 0.6) return at;
  const half = e[9] > 0.6 ? 3.2 : Math.min(1.1, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + 0.16); for (const q of sets) q.update(x, z, ax, az, half); return { x, z, a, up: e[9] > 0.6 };
}
