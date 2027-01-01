// 野に立つ季節の主。物語の間、山のような大きさで見える。ふたつがそろう所では、ぶつかり合い、しずまると角をあわせる
import * as THREE from 'three';
import { FOES } from './data.js';
import { markOf } from './dun.js';
import { Youkai, ready } from './youkai.js';
import { heightAt } from './world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SIZE = 2.0, OUT = 5.7, HIT_AT = 4.0, KISS = 4.15, ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const DUEL = ['n-h', 'n-j', 'n-r', 'n-k', 'n-l1', 'n-l2', 'n-l3', 'n-l4', 'n-m', 'n-n', 'n-o'], CAST = { duel: 2, shade: 2, calm: 3, rise: 3, held: 3 }, LORD = { z: -8.2, size: 2.75, deep: 11 };
export const RIFT = { x: 18, z: -61 };                                // ふたつの主が ぶつかる所
export class Giants {
  constructor(scene, boom) { this.scene = scene; this.boom = boom; this.key = null; this.list = []; this.t = 0; this.shot = null; this.form = 0; }
  // だれを、どう立たせるか
  want(q) { if (this.shot) return this.shot; if (!q) return null; if (DUEL.includes(q.id)) return 'duel'; if (q.boss === 'taisho') return 'held'; if (q.id === 'n-end') return 'calm'; if (q.id === 'g5-t') return 'natsu'; return q.kind === 'boss' && FOES[q.boss].season ? q.boss : null; }
  clear() { for (const y of this.list) { this.scene.remove(y.obj); y.sleep(); } this.list = []; this.key = null; }
  make(key, q) {
    const two = CAST[key], who = two ? ['enten', 'touten', 'kouten'].slice(0, two) : [FOES[key].of]; this.clear(); ready(who); this.key = key; this.t = 0; if (key === 'held') this.form = 1;
    this.list = who.map((id) => { const y = new Youkai(id, 0, false); y.plain = true; y.obj.scale.setScalar(id === 'kouten' ? LORD.size : SIZE); if (key === 'shade') y.shade(id === 'enten' ? 0xff6a1e : 0x8fd8ff, id === 'enten' ? 0xffd23a : 0xdff6ff); y.wake(); this.scene.add(y.obj); return y; });
    if (!two) this.at = q.id === 'g5-t' ? markOf('hono') : { x: q.x, z: q.z }; this.pose(0);
  }
  // 大地の主。k: 0=地の底 1=地上。せり上がる間は、まわりの土もふるえる
  lord(dt, k) { const y = this.list[2], z = RIFT.z + LORD.z; if (!y) return; y.obj.visible = k > 0.001; y.obj.position.set(RIFT.x + (k < 1 ? Math.sin(this.t * 47) * 0.05 : 0), heightAt(RIFT.x, z) - LORD.deep * (1 - k), z); y.obj.rotation.y = 0; y.update(dt); }
  pose(dt) {
    const up = this.key === 'held' ? 1 : this.key === 'rise' && this.up != null ? ease(0.1, 2.6, this.t - this.up) : 0;
    if (up > 0) {                                                      // 大地の主があらわれると、ふたつの主は とびのいて、動きを止める
      this.t += dt; this.list.slice(0, 2).forEach((y, i) => { const s = i ? 1 : -1, x = RIFT.x + s * (HIT_AT + 1.7 * Math.min(1, up * 1.6)); y.obj.position.set(x, heightAt(x, RIFT.z), RIFT.z); y.obj.rotation.y = -s * (Math.PI / 2 + 0.75 * up); y.move = up < 0.6 ? 1 : 0; if (y.form !== this.form) y.setForm(this.form); y.update(dt * (up < 1 ? 1 : 0.35)); });
      this.lord(dt, up); if (this.key === 'rise' && up >= 1 && !this.roar) { this.roar = true; this.list[2].cheer(); this.boom?.(RIFT); } return;
    }
    if (this.key === 'duel' || this.key === 'rise') { this.roar = false; if (this.list[2]) this.list[2].obj.visible = false;                                         // にらみ合い、かけ寄って、角でぶつかる
      const t = (this.t += dt) % 4.2, was = t - dt, rush = ease(1.7, 2.12, t), back = ease(2.95, 4.0, t), d = OUT - (OUT - HIT_AT) * rush * (1 - back), push = t > 2.1 && t < 2.95 ? Math.sin(t * 38) * 0.07 : 0;
      if (was < 1.62 && t >= 1.62) for (const y of this.list) { y.goal.set(0, 0, 1.4); y.attack(); } if (was < 2.12 && t >= 2.12) this.boom?.(RIFT);
      this.list.slice(0, 2).forEach((y, i) => { const s = i ? 1 : -1, x = RIFT.x + s * d + push; y.obj.position.set(x, heightAt(x, RIFT.z), RIFT.z); y.obj.rotation.y = -s * Math.PI / 2; y.move = (t > 1.68 && t < 2.1) || t > 2.95 ? 1 : 0; if (y.form !== this.form) y.setForm(this.form); y.update(dt); });
    } else if (this.key === 'calm') {
      this.t += dt; this.lord(dt, 1); this.list.slice(0, 2).forEach((y, i) => { const s = i ? 1 : -1, x = RIFT.x + s * (OUT - (OUT - KISS) * ease(0, 2.4, this.t)); y.obj.position.set(x, heightAt(x, RIFT.z), RIFT.z); y.obj.rotation.y = -s * Math.PI / 2; y.move = this.t < 2.2 ? 0.5 : 0; y.update(dt * 0.8); });
    } else if (this.key === 'shade') {                                 // 空にうかぶ、ふたつの影。里の屋根のむこうに そびえる
      this.t += dt; this.list.forEach((y, i) => { const s = i ? 1 : -1, k = ease(0, 1.6, this.t - (this.seen?.[i] ?? 1e9)); y.obj.visible = k > 0.01; y.obj.scale.setScalar(4.7); y.obj.position.set(s * 7.4, 10.5 + 2.2 * k + 0.3 * Math.sin(this.t * 0.8 + i * 2), -62); y.obj.rotation.y = -s * 0.5; y.veil(k * 0.96, k); y.update(dt * 0.35); });
    } else { const y = this.list[0], { x, z } = this.at; y.obj.position.set(x, heightAt(x, z), z); if (this.hero) y.obj.rotation.y = Math.atan2(this.hero.x - x, this.hero.z - z); y.update(dt); }
  }
  update(dt, q, hero) {
    const k = this.want(q), p = CAST[k] ? RIFT : q; this.hero = hero; const far = k && k !== 'shade' && Math.hypot(p.x - hero.x, p.z - hero.z) > 74;
    if (!k || far) { if (this.key) this.clear(); return; } if (this.key !== k) this.make(k, q); this.pose(dt);
  }
}
// 里の雪だるま。東に2体、さかい目に、半分とけた1体。1つの形にまとめる
export function snowmen(mat) {
  const parts = [], put = (g, x, y, z, c, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz))); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); parts.push(g); }, ball = (r) => new THREE.SphereGeometry(r, 28, 20);
  const one = (x, z, k, melt) => { const h = heightAt(x, z), s = melt ? 0.62 : 1; if (melt) put(ball(0.95), x, h, z, '#cfe8ff', 1.25, 0.07, 1.05); put(ball(0.50 * k), x, h + 0.40 * k * s, z, '#f6fbff', melt ? 1.18 : 1, s, melt ? 1.18 : 1); const y = h + (melt ? 0.72 : 1.02) * k, t = melt ? 0.10 : 0; put(ball(0.34 * k), x + t, y, z, '#ffffff', 1, melt ? 0.86 : 1, 1); for (const e of [-1, 1]) put(ball(0.045 * k), x + t + e * 0.12 * k, y + 0.06 * k, z + 0.31 * k, '#2a1626'); put(new THREE.ConeGeometry(0.06 * k, 0.26 * k, 14), x + t, y - 0.02 * k, z + 0.42 * k, '#ff8a2a', 1, 1, 1, Math.PI / 2 + (melt ? 0.5 : 0)); put(new THREE.TorusGeometry(0.30 * k, 0.07 * k, 12, 30), x + t * 0.6, y - 0.27 * k, z, melt ? '#e2573f' : '#2f8fd0', 1, 1, 1, Math.PI / 2); put(new THREE.CylinderGeometry(0.20 * k, 0.24 * k, 0.26 * k, 22), x + t, y + 0.40 * k, z, '#c8402f', 1, 1, 1, 0, melt ? -0.34 : 0.12); };
  one(9.6, 7.4, 1.0); one(10.9, 8.2, 0.72); one(-1.9, 13.2, 1.0, true); const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = true; return m;
}
// 場面のカメラ。L=見る所、E=目の場所、t=秒
export const VIEWS = {
  omen: (L, E, t) => { L.set(0, 9.5 + 0.3 * t, -30); E.set(Math.sin(t * 0.12) * 1.2, 2.4, 14.5 - 0.12 * Math.min(12, t)); },
  clash: (L, E, t) => { const a = 0.92 - 0.05 * Math.min(9, t), d = 26 - 0.45 * Math.min(12, t), y = heightAt(RIFT.x, RIFT.z); L.set(RIFT.x, y + 2.2, RIFT.z); E.set(RIFT.x + Math.sin(a) * d, y + 6.6 - 0.14 * Math.min(12, t), RIFT.z + Math.cos(a) * d); },
  rise: (L, E, t) => { const k = Math.min(1, t / 14), y = heightAt(RIFT.x, RIFT.z); L.set(RIFT.x, y + 3.6 + 1.2 * k, RIFT.z - 4); E.set(RIFT.x + 4 - 3.4 * k, y + 5.4 - k, RIFT.z + 29 - 5 * k); },
  haru: (L, E, t) => { const a = -0.42 + 0.06 * Math.min(9, t), d = 27 - 0.4 * Math.min(12, t), y = heightAt(RIFT.x, RIFT.z); L.set(RIFT.x, y + 4.2, RIFT.z - 3); E.set(RIFT.x + Math.sin(a) * d, y + 5.6, RIFT.z + Math.cos(a) * d); },
};
export const HARU = VIEWS.haru;
