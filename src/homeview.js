// 家の中の見た目。はじめて入る時に作る。場所の決まりは homes.js
import * as THREE from 'three';
import { HD, HOMES, HW, HX, homeAt } from './homes.js';
import { addOutline, toonMaterial } from './toon.js';

const AIR = { room_inn: 0x33203a, room_hall: 0x2a2148, room_smith: 0x2a1c30, room_fumi: 0x2f2038, room_cook: 0x1f2c3c };
const GLOW = { lamp: [0, 0.2, 0.1, 2.6], hearth: [0, 0.6, 0.55, 3.6], forge: [0, 1.15, 0, 3.4], stove: [0, 0.4, 0.55, 2.2] };
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 2, 64, 64, 64); k.addColorStop(0, '#ffe9a8cc'); k.addColorStop(0.35, '#ffb04a55'); k.addColorStop(1, '#ff8a1e00'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
// 間取りの絵（小さい地図に使う）
function plan(h) {
  const k = 48, n = 14, c = document.createElement('canvas'); c.width = c.height = n * k; const g = c.getContext('2d'), X = (v) => (v + n / 2) * k, box = (x, z, w, d, col, r = 8) => { g.beginPath(); g.roundRect(X(x - w / 2), X(z - d / 2), w * k, d * k, r); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a1626'; g.stroke(); };
  g.fillStyle = '#1d1838'; g.fillRect(0, 0, c.width, c.height); box(0, 0, HW * 2 + 0.5, HD * 2 + 0.5, '#7a5238', 16); box(0, 0, HW * 2, HD * 2, '#d9a566'); g.strokeStyle = '#b9834a'; g.lineWidth = 3; for (let z = -2.7; z < 3.2; z += 0.6) { g.beginPath(); g.moveTo(X(-HW) + 5, X(z)); g.lineTo(X(HW) - 5, X(z)); g.stroke(); }
  g.beginPath(); g.arc(X(0), X(0.25), 1.5 * k, 0, 7); g.fillStyle = '#c86a7a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#ffe0a8'; g.stroke(); box(0, HD, 1.7, 0.6, '#ffd84a');
  for (const [x, z, w, d] of h.solid) box(x, z, w, d, '#8f6cc0'); return c;
}
export class Homes {
  constructor(world, parts) {
    this.t = 0; this.parts = parts; this.world = world; this.m = toonMaterial({ vertexColors: true }), this.tex = glowTex(); this.glows = [];
    this.maps = HOMES.map(plan);
    this.groups = HOMES.map((h) => this.fit(h));
  }
  // 1軒ぶんの部屋と家具
  fit(h) {
    const { world, parts, m, tex } = this;
      const g = new THREE.Group(); g.position.set(HX, 0, h.z); g.visible = false; world.scene.add(g);
      for (const [name, x, z, r = 0, y = 0] of [[h.room, 0, 0], ...h.put]) {
        const geo = parts[name]; if (!geo) { const q = new THREE.Mesh(new THREE.BoxGeometry(name === h.room ? 9 : 1, name === h.room ? 0.1 : 0.8, name === h.room ? 7 : 1), toonMaterial({ color: 0xd9a566 })); q.position.set(x, name === h.room ? -0.05 : 0.4, z); g.add(q); continue; }
        const o = new THREE.Mesh(geo, m), c = geo.attributes.color; o.position.set(x, y, z); o.rotation.y = r * Math.PI / 180; o.castShadow = o.receiveShadow = true; addOutline(o, 2, (i) => c.getW(i)); o.name = name; o.userData.x = x; g.add(o);
        const l = GLOW[name]; if (l) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(x + l[0], y + l[1], z + l[2]); s.scale.setScalar(l[3]); s.userData.k = l[3]; g.add(s); this.glows.push(s); }
      }
    return g;
  }
  // めぐり手の家の、家具がかわった時に 並べなおす
  renew(h) { const old = this.groups[h.i]; this.world.scene.remove(old); this.glows = this.glows.filter((o) => !old.children.includes(o)); h.air = AIR[h.room]; this.groups[h.i] = this.fit(h); this.maps[h.i] = plan(h); }
  mood(p) { const h = homeAt(p.x, p.z); return h && { sky: h.air, fog: h.air, near: 40, far: 90 }; }
  update(dt, p) { this.t += dt; const h = p && homeAt(p.x, p.z); this.groups.forEach((g, i) => { g.visible = i === h?.i; }); if (h) this.glows.forEach((s, i) => { s.scale.setScalar(s.userData.k * (1 + 0.05 * Math.sin(this.t * 7 + i) + 0.03 * Math.sin(this.t * 19 + i * 3))); }); if (h) for (const o of this.groups[h.i].children) if (o.name === 'mk_fish') o.position.x = o.userData.x + Math.sin(this.t * 0.7) * 0.28; }
}
