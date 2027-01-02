// からくり四機の ねぐら。近くへ行った時に はじめて読み、遠い時は 描かない。形は tools/blender/lair.py
import * as THREE from 'three';
import { ground } from './land.js';

// at=場所（data.js の q1〜q4 と同じ） solid=当たり [x, z, 半径]
const ring = (n, r, k, lo, hi) => [...Array(n)].map((_, i) => { const t = (lo + (hi - lo) * i / (n - 1)) * Math.PI / 180; return [r * Math.cos(t), -r * Math.sin(t), k]; });
export const LAIRS = [
  { id: 'hizan', x: 74, z: -78, solid: [...ring(7, 3.75, 0.62, 18, 162), [3.15, 1.3, 0.55], [-3.15, 1.3, 0.55]] },
  { id: 'koga', x: -80, z: 0, solid: [[3, -2.3, 0.8], [-3, -2.3, 0.8], [2.1, -2.6, 0.4], [-2.1, -2.6, 0.4], [1.35, -2.6, 0.4], [-1.35, -2.6, 0.4]] },
  { id: 'itoguri', x: -57, z: -53, solid: [...ring(6, 3.75, 0.5, 4, 176), ...ring(5, 3.75, 0.6, 30, 150), [3.1, 1.2, 0.45], [-3.1, 1.2, 0.45]] },
  { id: 'hizuchi', x: 31, z: -33, solid: [[0, -3.3, 2.0], [-3, -1.9, 0.55], [-3.55, -0.9, 0.5], [3.05, -1.9, 0.55], [3.5, -0.3, 0.6]] },
];
// ねぐらの中か。m=ゆとり
export const inLair = (x, z, m = 0) => LAIRS.some((l) => Math.hypot(l.x - x, l.z - z) < 4.4 + m);
// ねぐらの正面（南）。木で かくれないように あけておく
export const inFront = (x, z) => LAIRS.some((l) => Math.abs(l.x - x) < 4.2 && z > l.z && z < l.z + 13);
// 土台を、地面の うねりに そわせる
const bend = (geo, l) => { const g = geo.clone(), p = g.attributes.position, y = ground(l.x, l.z); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + ground(l.x + p.getX(i), l.z + p.getZ(i)) - y); return g; };

const NEAR = 75, FINE = 26;      // FINE=ふちどりと影も 描く近さ
export class Lairs {
  constructor(world, load) { this.w = world; this.load = load; this.g = {}; }
  update(p, t) {
    const near = LAIRS.filter((l) => Math.hypot(l.x - p.x, l.z - p.z) < NEAR);
    if (near.length && !this.job) this.job = this.load().then((g) => { this.parts = {}; g.scene.traverse((q) => { if (q.isMesh) this.parts[q.name] = q.geometry; }); }).catch(() => { this.job = null; });
    for (const l of LAIRS) { const on = near.includes(l); if (on && this.parts && !this.g[l.id]) this.build(l); const g = this.g[l.id]; if (g) { g.visible = on; const o = g.children[0], d = Math.hypot(l.x - p.x, l.z - p.z) < FINE; if (o) { o.castShadow = d; for (const c of o.children) c.visible = d; } } }
    if (this.fire && this.g.hizuchi.visible) this.fire.color.setScalar(0.88 + 0.12 * Math.sin(t * 7) * Math.sin(t * 3.1));
  }
  build(l) {
    const g = this.g[l.id] = new THREE.Group(), y = ground(l.x, l.z), a = this.w.a, name = `lr_${l.id}`; if (!this.parts[name]) return; a[name] = bend(this.parts[name], l); g.add(this.w.one(name, l.x, l.z, { line: 2 }));
    const e = this.parts[`glow_${l.id}`]; if (e) { const m = new THREE.Mesh(e, this.fire = new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.set(l.x, y, l.z); g.add(m); }
    for (const [x, z, r] of l.solid) this.w.rounds.push({ x: l.x + x, z: l.z + z, r }); this.w.scene.add(g);
  }
}
