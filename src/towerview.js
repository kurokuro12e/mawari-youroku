// 六灯の塔の中の見た目。はじめて入る時に作る。場所と仕掛けの決まりは tower.js
import { SEA } from './mapart.js';
import * as THREE from 'three';
import { turn, BLOW, BRIDGE_W, CHESTS, DOWN, FLOORS, HUB, IR, ISLES, LAMPS, LANES, LEVERS, LIFT, PILLARS, R, SPRING, UP, WALLS, blow, fix, floorAt, laneAt, lit, open, resolve, shaded } from './tower.js';
import { addOutline, cutUniforms, cutaway, toonMaterial } from './toon.js';

const TINT = [0xfff1dc, 0xd6f0f4, 0xe2d8fa, 0xffdccc, 0xffffff], SKY = [0x3a3354, 0x28455c, 0x231c48, 0x4a2c40];
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const glowTex = () => canvas(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 2, 64, 64, 64); k.addColorStop(0, '#fff2b8cc'); k.addColorStop(0.35, '#ffb84a66'); k.addColorStop(1, '#ff8a1e00'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
const gustTex = () => canvas(256, 32, (g) => { const k = g.createLinearGradient(0, 0, 256, 0); k.addColorStop(0, '#fff0'); k.addColorStop(0.7, '#ffffff'); k.addColorStop(1, '#fff0'); const q = g.createLinearGradient(0, 0, 256, 0); q.addColorStop(0, '#2f9ac000'); q.addColorStop(0.6, '#2f9ac0'); q.addColorStop(1, '#2f9ac000'); g.lineCap = 'round'; for (const [w, c] of [[17, q], [9, k]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(10, 18); g.bezierCurveTo(90, 6, 150, 26, 244, 15); g.stroke(); } });
const cloudTex = () => canvas(256, 128, (g) => { for (const [o, c] of [[0, '#c4d4ee'], [9, '#ffffff']]) { g.fillStyle = c; for (const [x, y, r] of [[50, 84, 26], [92, 66, 36], [140, 58, 42], [186, 72, 32], [216, 88, 20], [130, 88, 34]]) { g.beginPath(); g.arc(x, y - o, r - o * 0.6, 0, 7); g.fill(); } } });
// 階の地図。壁・灯り・仕掛けのほかに、床の形をはっきり
function paintFloor(f) {
  const k = 16, n = 40, c = document.createElement('canvas'); c.width = c.height = n * k; const g = c.getContext('2d'), X = (v) => (v + n / 2) * k;
  g.fillStyle = f.open ? '#7fb8e8' : '#1d1838'; g.fillRect(0, 0, c.width, c.height); const disc = (x, z, r, col, w = 0) => { g.beginPath(); g.arc(X(x), X(z), r * k, 0, 7); g.fillStyle = col; g.fill(); if (w) { g.lineWidth = w * k; g.strokeStyle = '#2a1626'; g.stroke(); } };
  if (f.i === 2) { disc(0, 0, f.r, '#3a3068', 0.8); for (const [x, z] of ISLES) disc(x, z, IR, '#d6cdf0', 0.35); disc(0, 0, HUB, '#f0d890', 0.35); } else disc(0, 0, f.r, ['#eadcc0', '#bfe0e6', '', '#f2d2c2', '#e6e0ee'][f.i], 0.9);
  if (f.i === 1) for (const l of LANES) { g.save(); g.beginPath(); g.arc(X(0), X(0), (f.r - 0.5) * k, 0, 7); g.clip(); g.fillStyle = '#7cc4d8'; g.fillRect(0, X(l.z0), c.width, (l.z1 - l.z0) * k); g.fillStyle = '#e8fbff'; for (let x = -12; x < 14; x += 5) { const z = (l.z0 + l.z1) / 2; g.beginPath(); g.moveTo(X(x), X(z - 0.9)); g.lineTo(X(x + 1.7), X(z)); g.lineTo(X(x), X(z + 0.9)); g.fill(); } g.restore(); }
  g.lineCap = 'round'; for (const [w, col] of [[1.5, '#2a1626'], [0.8, '#8a7fb0']]) { g.lineWidth = w * k; g.strokeStyle = col; for (const [a, b, d, e] of WALLS[f.i]) { g.beginPath(); g.moveTo(X(a), X(b)); g.lineTo(X(d), X(e)); g.stroke(); } }
  for (const [x, z] of PILLARS[f.i]) disc(x, z, 0.7, '#8a7fb0', 0.3); return c;
}
export class Tower {
  // parts: 部品の表。world.map は、頂上から見おろす島の絵に使う
  constructor(world, parts, s) {
    this.w = world; this.a = parts; this.t = 0; this.s = s; this.wind = 0; const mat = (c) => toonMaterial({ vertexColors: true, color: c }); this.mats = TINT.map(mat); this.glow = glowTex();
    this.lamps = {}; this.chests = {}; this.doors = []; this.maps = FLOORS.map(paintFloor);
    this.groups = FLOORS.map((f) => { const g = new THREE.Group(); g.position.set(f.x, 0, f.z); g.visible = false; world.scene.add(g); return g; });
    FLOORS.forEach((f, i) => this.build(f, this.groups[i], this.mats[i]));
    const cut = new Map(); for (const g of this.groups) g.traverse((o) => { if (o.isMesh && o.material.vertexColors | o.name === 'line') { if (!cut.has(o.material)) cut.set(o.material, cutaway(o.material)); o.material = cut.get(o.material); } });
    this.arm = turn(s); this.set(s);
  }
  part(g, name, m, x, z, { y = 0, r = 0, s = 1, line = 2, shadow = true } = {}) {
    const geo = this.a[name]; if (!geo) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 24), toonMaterial({ color: 0xb8b0cc })); q.position.set(x, y + 0.5, z); if (!/floor|roof|shell/.test(name)) g.add(q); return q; }
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); o.castShadow = shadow; o.receiveShadow = true; const c = geo.attributes.color; if (line) addOutline(o, line, (i) => c.getW(i)); g.add(o); return o;
  }
  build(f, g, m) {
    const i = f.i, put = (...q) => this.part(g, ...q);
    if (f.open) this.roof(g, m); else {
      put('shell_room', m, 0, 0, { line: 0, shadow: false });
      for (const a of [0.16, Math.PI + 0.16]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.55, R + 0.55, 6.6, 40, 1, true, a, Math.PI - 0.32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8d84ac).multiply(new THREE.Color(TINT[i])), side: THREE.BackSide })); b.position.y = 3.3; g.add(b); }   // 石のすき間のおく
      if (i === 2) this.bridge(g, m); else put('tw_floor', m, 0, 0, { line: 0, shadow: false });
      put('tw_arch', m, 0, -14.6, { s: 1.0 }); put('tw_stair', m, 0, -14.7, { line: 1.4, shadow: false }); this.doors[i] = put('tw_door', m, 0, -14.6); put('tw_arch', m, 0, 14.6, { r: Math.PI });
    }
    // 出口の案内。どの階でも、遠くから見える
    const ex = this.sign(i ? '下の階へ' : 'そとへ', '#ffd84a', true); ex.position.set(0, i === 4 ? 3.3 : 2.9, i === 4 ? 13.2 : 14.0); g.add(ex); (this.signs ??= []).push(ex); if (!f.open) { const u = this.sign('上の階へ', '#8fe0ff', false); u.position.set(0, 2.9, -13.6); g.add(u); this.ups ??= []; this.ups[i] = u; }
    // 壁は、2mずつの石をならべる
    for (const [x0, z0, x1, z1] of WALLS[i]) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2), r = -Math.atan2(z1 - z0, x1 - x0); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, q = put('tw_wall', m, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, { r }); q.scale.x = l / n / 2; } }
    for (const [x, z] of PILLARS[i]) put('tw_pillar', m, x, z);
    for (const l of LAMPS) if (l.f === i) {
      put('tw_lamp', m, l.x, l.z); const q = new THREE.Group(); q.position.set(l.x, 0, l.z); if (this.a.glow_flame) q.add(new THREE.Mesh(this.a.glow_flame, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.position.y = 1.95; h.scale.setScalar(4.6); q.add(h);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); pool.position.y = 0.03; q.add(pool); g.add(q); this.lamps[l.id] = { q, h, on: 0, to: 0 };
    }
    for (const c of CHESTS) if (c.f === i) { const r = c.x > 0 ? -0.5 : 0.5; put('tw_chest', m, c.x, c.z, { r }); const lid = new THREE.Group(); lid.position.set(c.x - Math.sin(r) * 0.34, 0.5, c.z - Math.cos(r) * 0.34); lid.rotation.y = r; const o = this.part(lid, 'tw_lid', m, 0, 0); g.add(lid); this.chests[c.id] = { o, on: 0, to: 0 }; }
    if (i === SPRING.f) { put('tw_spring', m, SPRING.x, SPRING.z); }
    for (const l of LIFT) if (l.f === i) put('tw_lift', m, l.x, l.z);
    if (i === 1) {
      this.gusts = LANES.map((l, k) => { put('tw_vent', m, -14.1, (l.z0 + l.z1) / 2, { s: 1.15 }); return [...Array(18)].map((_, n) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: (this.gust ??= gustTex()), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); o.rotation.x = -0.75; o.visible = false; g.add(o); return { o, k, u: (n * 0.618) % 1, z: l.z0 + 0.5 + ((n * 0.37) % 1) * (l.z1 - l.z0 - 1), y: 0.35 + ((n * 0.71) % 1) * 1.5, v: 0.8 + ((n * 0.29) % 1) * 0.5 }; }); });
    }
  }
  sign(text, col, down) {
    const t = canvas(384, 176, (c) => { c.font = '900 52px Mawari, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#2a1626'; c.fillStyle = col; c.beginPath(); c.roundRect(28, 8, 328, 88, 26); c.fill(); c.stroke(); c.beginPath(); const y = down ? 104 : 164, k = down ? 1 : -1; c.moveTo(150, y); c.lineTo(234, y); c.lineTo(192, y + 56 * k); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2a1626'; c.fillText(text, 192, 71); });
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, fog: false })); o.scale.set(2.5, 1.146, 1); o.renderOrder = 6; return o;
  }
  bridge(g, m) {
    const deep = new THREE.Mesh(new THREE.CircleGeometry(R + 0.4, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvas(256, 256, (c) => { const k = c.createRadialGradient(128, 128, 10, 128, 128, 128); k.addColorStop(0, '#0c0820'); k.addColorStop(0.7, '#1e1648'); k.addColorStop(1, '#3a2f74'); c.fillStyle = k; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#6a5ac044'; c.lineWidth = 3; for (let r = 24; r < 128; r += 18) { c.beginPath(); c.arc(128, 128, r, r, r + 4.6); c.stroke(); } }) })); deep.position.y = -7; g.add(deep); this.deep = deep;
    for (const [i, [x, z]] of ISLES.entries()) this.part(g, 'tw_isle', m, x, z, { r: i * 1.3 }); this.part(g, 'tw_hub', m, 0, 0);
    this.span = new THREE.Group(); g.add(this.span); this.part(this.span, 'tw_bridge', m, 0, 0, { r: Math.PI }); this.part(this.span, 'tw_bridge', m, 0, 0, { r: -Math.PI / 2 });   // 南と東
    for (const l of LEVERS) this.part(g, 'tw_lever', m, l.x, l.z, { r: Math.atan2(-l.x, -l.z) + Math.PI });
  }
  // 頂上。はるか下に、めぐり島と雲の海
  roof(g, m) {
    this.part(g, 'tw_roof', m, 0, 0, { line: 1.8 }); this.part(g, 'tw_down', m, 0, 13.25); this.part(g, 'tw_arch', m, 0, 13.9, { r: Math.PI, s: 1.28 }); this.fires = this.a.glow_roof ? new THREE.Mesh(this.a.glow_roof, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })) : new THREE.Group(); g.add(this.fires);
    const m0 = this.w.map, back = document.createElement('canvas'); back.width = m0.width; back.height = m0.height; const q0 = back.getContext('2d'); q0.fillStyle = SEA; q0.fillRect(0, 0, back.width, back.height); q0.drawImage(m0, 0, 0);
    const t = new THREE.CanvasTexture(back); t.colorSpace = THREE.SRGBColorSpace; const isle = new THREE.Mesh(new THREE.PlaneGeometry(300 * 304 / 264, 304 * 308 / 268).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, fog: false, transparent: true })); isle.position.set(0, -70, -40); const sea = new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4f97d6, fog: false })); sea.position.set(0, -71, -40); g.add(sea, isle); this.below = [sea, isle];
    const c = cloudTex(); this.clouds = [...Array(34)].map((_, i) => { const f = i * 2.4, d = 32 + (i * 17.3) % 95, o = new THREE.Sprite(new THREE.SpriteMaterial({ map: c, transparent: true, depthWrite: false, fog: false })); o.position.set(Math.sin(f) * d, -13 - (i * 7.7) % 15, Math.cos(f) * d); const s = 16 + (i * 5.3) % 18; o.scale.set(s, s / 2, 1); g.add(o); return o; });
    this.swirl = new THREE.Group(); for (let i = 0; i < 26; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.5), new THREE.MeshBasicMaterial({ map: (this.gust ??= gustTex()), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 0.55 })); const f = i / 26 * 6.283, d = 7 + (i * 3.1) % 8; o.position.set(Math.sin(f) * d, 0.8 + (i * 1.7) % 6, Math.cos(f) * d); o.rotation.y = f; this.swirl.add(o); } this.swirl.position.z = -2; g.add(this.swirl);
  }
  // カメラの向き。手前の物をすかすのに使う
  view(p, eye) { const x = eye.x - p.x, z = eye.z - p.z, l = Math.hypot(x, z) || 1; cutUniforms.uCut.value.set(p.x, p.z, x / l, z / l); for (const o of [...this.signs, ...this.ups]) if (o.parent.visible) o.material.opacity = Math.max(0, Math.min(1, (Math.hypot(o.parent.position.x + o.position.x - eye.x, o.parent.position.z + o.position.z - eye.z) - 5.5) / 2.5)); }
  set(s) {
    this.s = s; const t = fix(s); for (const [id, q] of Object.entries(this.lamps)) q.to = t.lamps.includes(id) ? 1 : 0; for (const [id, q] of Object.entries(this.chests)) q.to = t.chests.includes(id) ? 1 : 0; this.calm = s.quest.nushi.step === 2;
  }
  snap() { for (const q of [...Object.values(this.lamps), ...Object.values(this.chests)]) q.on = q.to; this.doors.forEach((d, i) => { d.userData.k = open(this.s, i) ? 1 : 0; }); this.arm = turn(this.s); }
  get turning() { const d = this.arm - turn(this.s); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.02; }
  resolve(p, r) { return resolve(p, r, this.s); }
  // 空と霧の色。塔の外では null
  mood(p) { const f = p && floorAt(p.x, p.z).i; return p == null ? null : f === 4 ? (this.calm ? { sky: 0x8fd4f6, fog: 0xb4e4f2, near: 70, far: 320 } : { sky: 0x6f7fc4, fog: 0x8f98cc, near: 40, far: 260 }) : { sky: SKY[f], fog: SKY[f], near: 26, far: 74 }; }
  // 風でふきとばされたら 'blown' を返す。p は主人公の場所で、風のぶんだけ動かす
  update(dt, p, live) {
    this.t += dt; const f = p ? floorAt(p.x, p.z).i : -1; this.groups.forEach((g, i) => { g.visible = i === f; }); if (f < 0) return null; let out = null;
    for (const q of Object.values(this.lamps)) { q.on += (q.to - q.on) * Math.min(1, dt * 3.5); q.q.visible = q.on > 0.02; const k = q.on * (1 + 0.05 * Math.sin(this.t * 9) + 0.03 * Math.sin(this.t * 23)); q.q.children[0].scale.set(q.on, k, q.on); q.h.material.opacity = 0.85 * k; }
    for (const q of Object.values(this.chests)) { q.on += (q.to - q.on) * Math.min(1, dt * 5); q.o.rotation.x = -1.9 * q.on; }
    this.doors.forEach((d, i) => { const k = d.userData.k = (d.userData.k ?? 0) + ((open(this.s, i) ? 1 : 0) - (d.userData.k ?? 0)) * Math.min(1, dt * 1.8); d.position.y = 4.3 * k; d.visible = k < 0.96; });
    this.signs.forEach((o, i) => { o.position.y = (i === 4 ? 3.3 : 2.9) + 0.12 * Math.sin(this.t * 3); }); this.ups.forEach((o, i) => { o.visible = open(this.s, i); o.position.y = 2.9 + 0.12 * Math.sin(this.t * 3 + 1); });
    if (f === 1) {
      this.wind = 0; LANES.forEach((l, k) => { const b = blow(k, this.t); for (const q of this.gusts[k]) { q.u = (q.u + dt * q.v * (b === 1 ? 0.62 : 0.12)) % 1; q.o.visible = b > 0; const x = -13.4 + q.u * 27; q.o.position.set(x, q.y, q.z + 0.3 * Math.sin(this.t * 5 + q.u * 9)); q.o.scale.x = b === 1 ? 3.4 : 1.2; q.o.material.opacity = (b === 1 ? 0.8 : 0.35) * Math.min(1, q.u * 6, (1 - q.u) * 6); } });
      if (live) { const x = p.x - FLOORS[1].x, z = p.z - FLOORS[1].z, k = laneAt(x, z); if (k >= 0 && blow(k, this.t) === 1 && !shaded(x, z)) { this.wind = 1; if (x > 12.7) out = 'blown'; else p.x += BLOW.v * dt; } }
    }
    if (f === 2) { const to = turn(this.s), d = Math.atan2(Math.sin(to - this.arm), Math.cos(to - this.arm)); this.arm += Math.sign(d) * Math.min(Math.abs(d), dt * 1.5); this.span.rotation.y = this.arm; this.deep.rotation.y += dt * 0.12; }
    if (f === 4) { this.clouds.forEach((o, i) => { o.position.x += dt * (0.7 + (i % 5) * 0.25) * (this.calm ? 0.5 : 2.4); if (o.position.x > 130) o.position.x = -130; o.material.color.set(this.calm ? 0xffffff : 0xaab2dc); }); this.swirl.visible = !this.calm; this.swirl.rotation.y += dt * 1.5; this.fires.scale.y = 1 + 0.015 * Math.sin(this.t * 11); this.below[1].material.color.set(this.calm ? 0xffffff : 0xa8b0d8); this.below[0].material.color.set(this.calm ? 0x4f97d6 : 0x40609c); }
    return out;
  }
}
