// 攻撃と必殺技に舞うもの。妖ごとの形と色を、その場で描いた小さな絵で出す
import * as THREE from 'three';
import { kind } from './data.js';
import { FX, slashes } from './motions.js';

const INK = '#2a1626', css = (n) => '#' + n.toString(16).padStart(6, '0'), tex = {};
const star = (g, n, r, q, rot = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2 + rot, d = i % 2 ? r * q : r; g.lineTo(48 + Math.cos(a) * d, 48 + Math.sin(a) * d); } g.closePath(); };
// 96×96 の中に描く形
const SHAPE = {
  flame: (g) => { g.beginPath(); g.moveTo(50, 8); g.bezierCurveTo(58, 30, 82, 42, 76, 66); g.bezierCurveTo(72, 86, 24, 88, 20, 64); g.bezierCurveTo(18, 48, 32, 44, 34, 28); g.bezierCurveTo(42, 34, 44, 38, 45, 42); g.bezierCurveTo(52, 32, 52, 20, 50, 8); g.closePath(); },
  rock: (g) => { g.beginPath(); g.moveTo(26, 30); g.quadraticCurveTo(48, 10, 72, 28); g.quadraticCurveTo(90, 50, 74, 74); g.quadraticCurveTo(46, 90, 22, 72); g.quadraticCurveTo(10, 48, 26, 30); g.closePath(); },
  shard: (g) => { g.beginPath(); for (const p of [[38, 8], [74, 24], [88, 46], [52, 88], [18, 62], [22, 30]]) g.lineTo(...p); g.closePath(); },
  drop: (g) => { g.beginPath(); g.moveTo(48, 8); g.bezierCurveTo(56, 34, 76, 44, 76, 62); g.bezierCurveTo(76, 90, 20, 90, 20, 62); g.bezierCurveTo(20, 44, 40, 34, 48, 8); g.closePath(); },
  bolt: (g) => { g.beginPath(); for (const p of [[58, 6], [22, 52], [44, 54], [34, 90], [76, 40], [52, 40], [70, 8]]) g.lineTo(...p); g.closePath(); },
  steam: (g) => { g.beginPath(); for (const [x, y, r] of [[34, 56, 20], [60, 58, 22], [48, 36, 20]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } },
  snow: (g) => star(g, 6, 40, 0.42), star: (g) => star(g, 4, 42, 0.34), spark: (g) => star(g, 8, 42, 0.40),
  wind: (g) => { g.beginPath(); g.arc(48, 52, 36, 3.3, 6.2); g.arc(48, 62, 32, 6.0, 3.5, true); g.closePath(); },
  leaf: (g) => { g.beginPath(); g.moveTo(14, 82); g.bezierCurveTo(6, 34, 42, 10, 84, 12); g.bezierCurveTo(88, 56, 60, 88, 14, 82); g.closePath(); },
  petal: (g) => { g.beginPath(); g.moveTo(48, 88); g.bezierCurveTo(8, 60, 18, 18, 40, 12); g.lineTo(48, 24); g.lineTo(56, 12); g.bezierCurveTo(78, 18, 88, 60, 48, 88); g.closePath(); },
  coin: (g) => { g.beginPath(); g.arc(48, 48, 36, 0, 7); g.closePath(); g.moveTo(58, 38); g.rect(38, 38, 20, 20); },
  feather: (g) => { g.beginPath(); g.moveTo(16, 86); g.bezierCurveTo(14, 44, 40, 12, 82, 10); g.bezierCurveTo(84, 50, 58, 72, 28, 74); g.closePath(); },
};
// 光るもの: 線をつけず、白い芯のまわりに色をにじませる。slash=三日月の太刀すじ、flash=はじける閃光
const GLOW = {
  slash: (g, c) => { const arc = (w) => { g.beginPath(); g.moveTo(14, 176); g.quadraticCurveTo(136, 150, 242, 40); g.quadraticCurveTo(150 + w, 150 + w * 1.1, 14, 176); g.closePath(); }; for (const [w, b, f, a] of [[26, 26, c, 0.9], [18, 14, c, 1], [8, 5, '#fff', 1]]) { g.shadowColor = c; g.shadowBlur = b; g.globalAlpha = a; g.fillStyle = f; arc(w); g.fill(); } },
  flash: (g, c) => {
    const h = g.createRadialGradient(128, 128, 4, 128, 128, 120); h.addColorStop(0, '#fff'); h.addColorStop(0.16, '#ffffffe8'); h.addColorStop(0.34, c + 'c0'); h.addColorStop(0.62, c + '40'); h.addColorStop(1, c + '00'); g.fillStyle = h; g.fillRect(0, 0, 256, 256);
    g.translate(128, 128); g.shadowColor = c; g.shadowBlur = 10; g.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const l = i % 3 === 0 ? 118 : i % 3 === 1 ? 74 : 92; g.save(); g.rotate(i * Math.PI / 6 + 0.13 * (i % 2)); g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(l * 0.4, -2.4, l, 0); g.quadraticCurveTo(l * 0.4, 2.4, 0, 5); g.fill(); g.restore(); }
  },
};
function glow(kind, a) {
  const id = kind + a; if (tex[id]) return tex[id]; const c = document.createElement('canvas'); c.width = c.height = 256; GLOW[kind](c.getContext('2d'), css(a)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (tex[id] = t);
}
function make(kind, a, b) {
  const id = [kind, a, b].join(); if (tex[id]) return tex[id]; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.lineJoin = 'round';
  SHAPE[kind](g); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); const k = g.createLinearGradient(20, 10, 60, 90); k.addColorStop(0, css(b)); k.addColorStop(0.55, css(a)); k.addColorStop(1, css(a)); g.fillStyle = k; g.fill('evenodd');
  g.save(); g.clip('evenodd'); g.globalAlpha = 0.75; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(36, 34, 12, 7, -0.7, 0, 7); g.fill(); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (tex[id] = t);
}
const R = (a) => (Math.random() - 0.5) * 2 * a;
// だれの演出か。分からない時（id が無い時）は、風の演出にする
const look = (q, id = kind(q)) => FX[id] || FX[id?.replace(/\d$/, '')] || FX.kazenushi;
export class Fx {
  constructor(scene) {
    this.sc = scene; this.live = []; this.free = []; this.rings = [];
    this.geo = new THREE.RingGeometry(0.90, 1, 64);
  }
  put(kind, a, b, p, v, o = {}) {
    if (this.live.length > 110) return; let s = this.free.pop(); if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })); this.sc.add(s); }
    s.material.map = GLOW[kind] ? glow(kind, a) : make(kind, a, b); s.material.depthTest = !o.over; s.renderOrder = 5; s.position.copy(p); s.visible = true;
    this.live.push({ s, v, g: o.g ?? -5, l: 0, L: o.life || 0.7, z: o.size || 0.3, r: o.rot ?? Math.random() * 6, w: o.spin ?? R(5), grow: o.grow || 0, to: o.to });
  }
  ring(p, col, size, flat, life = 0.45) {
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.position.copy(p); if (flat) m.rotation.x = -Math.PI / 2; m.renderOrder = 4; this.sc.add(m); this.rings.push({ m, l: 0, L: life, size });
  }
  // 力をためる: まわりから、うずをまいて集まる
  charge(id, p, dt, big = 1) {
    this.acc = (this.acc || 0) + dt * 34; const [k, a, b] = look(id);
    while (this.acc > 1) { this.acc--; const f = Math.random() * 6.28, r = (0.8 + Math.random() * 0.5) * big, q = new THREE.Vector3(p.x + Math.cos(f) * r, p.y + R(0.6) * big, p.z + Math.sin(f) * r * 0.6); this.put(k, a, b, q, new THREE.Vector3(-Math.sin(f) * 1.6, 0.8, Math.cos(f) * 1.2), { life: 0.42, size: 0.20 * big, g: 0, to: p.clone(), over: true }); }
  }
  // 大すいこみ: 手前から、土けむりと葉が 口へ流れこむ
  suck(p, dt) { this.sip = (this.sip || 0) + dt * 30; while (this.sip > 1) { this.sip--; const q = new THREE.Vector3(R(6), 0.2 + Math.random() * 2.4, 1.5 + Math.random() * 3), L = 0.75; this.put(Math.random() < 0.5 ? 'wind' : 'rock', 0xffd9a0, 0xffffff, q, p.clone().sub(q).divideScalar(L), { life: L, size: 0.3, g: 0, over: true }); } }
  // かたい岩に当たった時: するどい火花と、とびちる かけら
  clink(p, big) {
    const q = p.clone().add(new THREE.Vector3(0, 0, 0.6)); this.put('flash', 0xffc24a, 0xffc24a, q, new THREE.Vector3(), { life: 0.14, size: big ? 1.7 : 0.95, g: 0, spin: 0, over: true });
    for (let i = 0; i < (big ? 12 : 6); i++) { const f = Math.random() * 6.28, v = 3.2 + Math.random() * 3; this.put('spark', 0xffb02e, 0xfff3c0, q, new THREE.Vector3(Math.cos(f) * v, Math.sin(f) * v * 0.7 + 1.2, 0.8), { life: 0.24 + Math.random() * 0.14, size: 0.13 + Math.random() * 0.09, g: -9, over: true }); }
    for (let i = 0; i < (big ? 7 : 2); i++) this.put('shard', 0x5d6c92, 0xcfdcf2, q, new THREE.Vector3(R(2.2), 1.6 + Math.random() * 1.8, 0.6), { life: 0.6, size: 0.12 + Math.random() * 0.14, g: -11, over: true });
  }
  // 当たった所ではじける
  impact(id, p, big) {
    const [k, a, b] = look(id), n = big ? 20 : 5, z = big ? 1 : 0.55;
    if (slashes(id)) for (let i = 0; i < (big ? 4 : 1); i++) this.put('slash', a, a, p.clone().add(new THREE.Vector3(R(0.25) * z, R(0.25) * z, 0.5)), new THREE.Vector3(), { life: 0.20 + i * 0.08, size: (big ? 2.9 : 1.3), g: 0, spin: 0, rot: [0, 1.75, -0.55, 2.6][i] + R(0.15), over: true, grow: 0.5 });
    if (big || !slashes(id)) this.put('flash', a, a, p.clone().add(new THREE.Vector3(0, 0, 0.5)), new THREE.Vector3(), { life: big ? 0.30 : 0.18, size: big ? 2.5 : 1.0, g: 0, spin: 0.6, over: true, grow: 0.5 });
    for (let i = 0; i < n; i++) { const f = i / n * 6.28 + R(0.2), v = (1.8 + Math.random() * 1.8) * (big ? 1.35 : 0.9); this.put(k, a, b, p.clone(), new THREE.Vector3(Math.cos(f) * v, Math.sin(f) * v * 0.8 + 1.4, R(0.6) + 0.5), { life: big ? 0.85 : 0.45, size: (big ? 0.42 : 0.24) * (0.8 + Math.random() * 0.5), over: true }); }
    if (big) { this.ring(p, a, 1.7, false); this.ring(new THREE.Vector3(p.x, 0.06, p.z), b, 2.3, true, 0.6); }
  }
  // 仲間をつつむ: 足もとの輪から、立ちのぼる
  bless(id, p, col) {
    const [k, a, b] = look(id); this.ring(new THREE.Vector3(p.x, 0.06, p.z), col, 0.95, true, 0.7);
    for (let i = 0; i < 9; i++) { const f = i / 9 * 6.28; this.put(k, a, b, new THREE.Vector3(p.x + Math.cos(f) * 0.55, 0.1 + Math.random() * 0.3, p.z + Math.sin(f) * 0.4), new THREE.Vector3(-Math.sin(f) * 0.7, 1.3 + Math.random() * 0.9, Math.cos(f) * 0.4), { life: 0.95, size: 0.25, g: 0, over: i % 2 === 0 }); }
  }
  tick(dt) {
    this.live = this.live.filter((q) => {
      q.l += dt; const u = q.l / q.L; if (u >= 1) { q.s.visible = false; this.free.push(q.s); return false; }
      if (q.to) q.s.position.lerp(q.to, Math.min(1, dt * (2 + 9 * u))); q.v.y += q.g * dt; q.s.position.addScaledVector(q.v, dt * (q.to ? 1 - u : 1)); q.r += q.w * dt; q.s.material.rotation = q.r;
      const z = q.z * (1 + q.grow * u) * Math.min(1, u * 8 + 0.35); q.s.scale.set(z, z, 1); q.s.material.opacity = Math.min(1, (1 - u) * 2.6); return true;
    });
    this.rings = this.rings.filter((q) => { q.l += dt; const u = q.l / q.L; if (u >= 1) { this.sc.remove(q.m); q.m.material.dispose(); return false; } const e = 1 - (1 - u) ** 3; q.m.scale.setScalar(0.15 + q.size * e); q.m.material.opacity = 0.9 * (1 - u); return true; });
  }
  clear() { for (const q of this.live) { q.s.visible = false; this.free.push(q.s); } this.live = []; for (const q of this.rings) { this.sc.remove(q.m); q.m.material.dispose(); } this.rings = []; }
}
