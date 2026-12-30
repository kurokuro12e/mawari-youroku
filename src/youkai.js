// 妖の見た目と動き。骨は使わず、跳ねる・伸び縮みする・傾く動きで見せる（最初の相棒3体は承認待ちの見本、ほかは仮の姿）
import * as THREE from 'three';
import { toonMaterial, addOutline } from './toon.js';
import { UNITS } from './data.js';

const mat = toonMaterial({ vertexColors: true });
const base = {};
const PLAIN = { tomori: 0xff8a3c, dotema: 0xa7a2b8, tsuyuha: 0x7fdcea, kazane: 0x7a63c4, rinne: 0xf2b638, kinoko: 0xd8478a, togemari: 0x7f9a3a, fuwagumo: 0xe4def8, kazenushi: 0x2b4a86 };
export function setYoukai(gltf) { gltf?.scene.traverse((o) => { if (o.isMesh) base[o.name] = o.geometry; }); }
function build(id) {
  let m;
  if (base[id]?.isMesh) m = base[id];
  else if (base[id]) {
    const g = base[id], c = g.attributes.color; m = new THREE.Mesh(g, mat);
    addOutline(m, 2.3, c && ((i) => c.getW(i))); base[id] = m;
  } else { m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14).translate(0, 0.44, 0), toonMaterial({ color: PLAIN[id] })); addOutline(m, 2.3); base[id] = m; }
  m.castShadow = true;   // 自分の影で顔が暗くならないよう、影は受けない
  return m.clone();
}
export class Youkai {
  constructor(name) { const id = UNITS[name]?.model || name; this.id = id; this.obj = new THREE.Group(); this.body = build(id); this.obj.add(this.body);
    // 見本の作り方の妖は、目・閉じた目・炎が別の部品
    for (const k of ['eye', 'shut', 'flame', 'sac']) if (base[`${id}@${k}`]) { const p = build(`${id}@${k}`); this.body.add(p); this[k] = p; if (k === 'flame') { p.geometry.boundingBox || p.geometry.computeBoundingBox(); this.root = 0.655; } }
    this.blink = 1 + Math.random() * 3; this.t = Math.random() * 6; this.lunge = this.shake = this.fall = this.pop = 0; this.move = 0; this.down = false; this.float = id === 'fuwagumo' || id === 'kazane' ? 0.16 : 0; }
  attack() { this.lunge = 1; }
  hurt() { this.shake = 1; }
  cheer() { this.pop = 1; }
  update(dt) {
    this.t += dt * (this.move > 0.1 ? 11 : 3.2);
    for (const [k, v] of [['lunge', 2.8], ['shake', 3.2], ['pop', 2]]) this[k] = Math.max(0, this[k] - dt * v);
    this.fall += ((this.down ? 1 : 0) - this.fall) * Math.min(1, dt * 7);
    if (this.shut) { if ((this.blink -= dt) < -0.12) this.blink = 2 + Math.random() * 3; const c = this.down || this.blink < 0 || this.shake > 0.3; this.shut.visible = c; this.eye.visible = !c; }
    if (this.flame) {                                          // 炎は根元を中心に、ゆらぎながら伸び縮みする
      const w = this.t, big = 1 + 0.05 * Math.sin(w * 1.7) + 0.22 * Math.sin(this.lunge * Math.PI) + 0.2 * Math.sin(this.pop * Math.PI) - 0.3 * this.fall, r = this.root;
      const f = this.flame; f.rotation.set(0.05 * Math.sin(w * 1.1) + (this.move > 0.1 ? -0.22 : 0), 0, 0.06 * Math.sin(w * 0.9)); f.scale.set(1 - (big - 1) * 0.3, big, 1 - (big - 1) * 0.3); f.position.y = r - r * big;
    }
    if (this.sac) { const k = 1 + 0.03 * Math.sin(this.t) + 0.55 * (this.puff || 0); this.sac.scale.setScalar(k); this.sac.position.set(0, 0.65 * (1 - k), 0.16 * (1 - k)); }   // 胸の大ぶくろ
    const b = this.body, s = Math.sin(this.t), up = this.move > 0.1 ? Math.abs(s) : 0, l = Math.sin(this.lunge * Math.PI), p = Math.sin(this.pop * Math.PI), a = 1 - this.fall;
    const q = (this.move > 0.1 ? (up - 0.4) * 0.12 : s * 0.035) * a + p * 0.16 - this.shake * 0.18 + l * 0.08 - this.fall * 0.28;
    b.scale.set(1 - q * 0.55, 1 + q, 1 - q * 0.55);
    b.position.set(Math.sin(this.shake * 22) * this.shake * 0.12, up * 0.17 + p * 0.35 + l * 0.25 + this.float * a * (1 + 0.4 * s), l * 0.75);
    b.rotation.set(l * 0.35 - this.shake * 0.25, 0, this.fall * 1.35 + (this.move > 0.1 ? Math.sin(this.t * 0.5) * 0.08 : 0));
  }
}
