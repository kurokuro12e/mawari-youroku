// 島ごとの、動く物。風車・たこ・溶岩・雪・流れ星など。v は seaview.js の Sea
import * as THREE from 'three';
import { addOutline } from './toon.js';

const rnd = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, tau = Math.PI * 2;
// 風の すじ。くるりと 巻いて 消える
function gusts(v, n = 12, color = 0xffffff) {
  const r = rnd(5), K = 26, l = []; for (let i = 0; i < n; i++) { const g = new THREE.BufferGeometry(), a = new Float32Array(K * 6), ix = []; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); for (let j = 0; j < K - 1; j++) ix.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); g.setIndex(ix); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); o.frustumCulled = false; v.g.add(o); l.push({ o, a, t: r() * 4, x: 0, z: 0, y: 0, s: 1 }); }
  v.tick.push((dt, t, px, pz) => { for (const q of l) { q.t += dt; if (q.t > 2.6 || !q.s0) { q.s0 = 1; q.t = -Math.random() * 1.8; q.x = px - 14 + Math.random() * 20; q.z = pz - 13 + Math.random() * 18; q.y = v.Y(q.x, q.z) + 0.8 + Math.random() * 4.5; q.s = 0.8 + Math.random() * 0.7; q.c = Math.random() < 0.55; } const u = q.t / 2.6; q.o.material.opacity = u > 0 ? 0.62 * Math.sin(Math.PI * u) : 0; if (u <= 0) continue; for (let j = 0; j < K; j++) { const k = Math.max(0, Math.min(1, u * 1.5 - j / K * 0.42)), s = k * 11 * q.s, w = 0.055 * Math.sin(Math.PI * j / (K - 1)); let x = s, y = 0.35 * Math.sin(s * 0.8 + q.x); if (q.c && k > 0.55) { const a = (k - 0.55) / 0.45 * 5.4; x = 11 * q.s * 0.55 + Math.sin(a) * 0.9 * (1 - a * 0.1); y += 0.9 - Math.cos(a) * 0.9 * (1 - a * 0.1); } q.a.set([q.x + x, q.y + y - w, q.z, q.x + x, q.y + y + w, q.z], j * 6); } q.o.geometry.attributes.position.needsUpdate = true; } });
}
// まいちる つぶ。fall=落ちる速さ（負なら のぼる） drift=横に流れる速さ
function motes(v, { n = 220, size = 0.2, color = 0xffffff, fall = 0.5, drift = 1, tall = 11, opacity = 0.8, add = false }) {
  const r = rnd(7), a = new Float32Array(n * 3), b = [...Array(n)].map(() => [r() * 40, r() * tall, r() * 40, 0.5 + r(), r() * 6]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ map: v.glow, size, color, transparent: true, depthWrite: false, fog: false, opacity, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); o.frustumCulled = false; v.g.add(o);
  const w = (q, c) => c + ((q - c) % 40 + 60) % 40 - 20; v.tick.push((dt, t, px, pz) => { b.forEach(([x, y, z, k, q], i) => { const X = w(x + t * k * drift, px), Z = w(z + Math.sin(t * 0.5 + q) * 1.2, pz); a[i * 3] = X; a[i * 3 + 1] = Math.max(v.Y(X, Z), -0.7) + ((y - t * k * fall) % tall + tall) % tall + 0.05; a[i * 3 + 2] = Z; }); g.attributes.position.needsUpdate = true; }); return o;
}
const child = (v, host, id, [x, y, z], line = 1.8) => { const geo = v.geo(id); if (!geo || !host) return null; const o = v.mesh(geo, v.m, line); o.position.set(x, y, z); host.add(o); return o; };
export const MOVES = {
  // 風の島: 風車がまわり、たこが ならんで空に あがる
  kaze(v) {
    const sails = [...(v.at.mill || []).map((h, i) => [child(v, h, 'sail', [0, 6.75, 2.45]), 1.1 + i * 0.3]), [child(v, v.at.great?.[0], 'gsail', [0, 13.2, 4.55]), 0.42]].filter(([o]) => o); v.tick.push((dt) => { for (const [o, k] of sails) o.rotation.z -= dt * k; });
    const pins = v.props.pin || [], geo = v.geo('pinv'); if (geo) { const o = new THREE.InstancedMesh(geo, v.m, pins.length), k = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), c = geo.attributes.color; o.frustumCulled = false; o.castShadow = true; addOutline(o, 1.5, (i) => c.getW(i)); v.g.add(o); v.tick.push((dt, t) => { pins.forEach(([x, z, a], i) => { e.set(0, a, -t * (4.5 + i % 3) - i, 'YXZ'); p.set(x + Math.sin(a) * 0.14, v.Y(x, z) + 1.95, z + Math.cos(a) * 0.14); o.setMatrixAt(i, k.compose(p, q.setFromEuler(e), s)); }); o.instanceMatrix.needsUpdate = true; }); }
    const g = child(v, v.g, 'gate', [-0.8, v.Y(-0.8, 34.5), 34.5], 2); if (g) g.rotation.y = 0.02;
    for (const [x, z, h] of [[-26.5, 25, 5.2], [26, 15.6, 5.2], [14.6, -3.5, 3.4], [-8.5, -24, 4.6], [9.5, -33, 4.6]]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, h, 8).translate(0, h / 2, 0), new THREE.MeshToonMaterial({ color: 0x7a4e32 })); pole.position.set(x, v.Y(x, z), z); pole.castShadow = true; v.g.add(pole); const o = child(v, v.g, 'sock', [x, v.Y(x, z) + h, z]); if (o) v.tick.push((dt, t) => { o.rotation.set(0, 0.25 * Math.sin(t * 0.9 + x), 0.10 * Math.sin(t * 2.3 + z) + 0.05); }); }
    // たこ [絵, 高さ, 糸のもと x, z, ひろがり, 大きさ]
    for (const [id, h, x, z, w, s] of [['kite1', 15, 3.2, -24.8, 7, 1.7], ['kite2', 12, -6.5, 23.4, 6, 1.25], ['kite3', 14.5, 8.6, 22.8, 8, 1.2], ['kite2', 17, -22, -24, 9, 1.5], ['kite3', 11, 25, -20, 7, 1.15], ['kite1', 21, 12, 34, 9, 1.3]]) {
      const o = child(v, v.g, id, [x, h, z]); if (!o) continue; o.scale.setScalar(s); const y0 = v.Y(x, z) + 1.1, line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xfff6e0, fog: false })); line.frustumCulled = false; v.g.add(line); const a = line.geometry.attributes.position;
      v.tick.push((dt, t) => { const q = t * 0.5 + x, X = x + w * 0.9 + 2.2 * Math.sin(q), Y = y0 + h + 1.2 * Math.sin(q * 1.7), Z = z - w * 0.5 + 1.8 * Math.cos(q * 0.8); o.position.set(X, Y, Z); o.rotation.set(0.35, 0.3 * Math.sin(q), 0.16 * Math.sin(q * 2.3)); for (let i = 0; i < 24; i++) { const k = i / 23; a.setXYZ(i, x + (X - x) * k, y0 + (Y - y0) * k - Math.sin(k * Math.PI) * 1.6, z + (Z - z) * k); } a.needsUpdate = true; });
    }
    gusts(v, 14); motes(v, { n: 130, size: 0.17, color: 0xfff2b0, fall: 0.35, drift: 4.2, opacity: 0.85 });
  },
};
export { gusts, motes, child, rnd, tau };
