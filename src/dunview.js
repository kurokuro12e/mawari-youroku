// ダンジョンの見た目。はじめて入る時に作り、階ごとに組み立てる。図面と仕掛けの決まりは dun.js / dunmaps.js
// 床・岩かべ・あなは 1枚のなめらかな面。主人公とカメラの間の岩かべは、ひくく しずんで 中が見える
import * as THREE from 'three';
import { CELL, FAR, cellAt, fix, floorOf, groundY, holeAt, iceAt, isOpenGate, openAt, resolve, ride, rocksOf, flagOn } from './dun.js';
import { floorDetail, groundDetail } from './detail.js';
import { addOutline, cutaway, toonMaterial } from './toon.js';

const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true })); return c; }, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// 土地の色。床・床のふち・岩かべ・岩の上・おく。mood: 空気の色
export const TINTS = {
  mine: { floor: '#a88a6c', edge: '#6b5248', wall: '#7a6672', rim: '#a8909a', top: '#4a3c50', deep: '#1c1622', line: '#3a2a34', slab: ['#96795f', '#b2957a', '#a08468'], mood: { sky: 0x1a1420, fog: 0x2a1f2c, near: 17, far: 44, key: 0xffd9a8, k: 1.55, hemi: 0xc9a8b8, low: 0x6a4838, h: 1.25 } },
  ice: { floor: '#9db4cc', edge: '#5f7ba4', wall: '#6f97c4', rim: '#c8ecff', top: '#3d5c8c', deep: '#101c38', line: '#24406c', slab: ['#8ea8c4', '#adc4da', '#98b2cc'], mood: { sky: 0x0f1a34, fog: 0x1f3a62, near: 17, far: 46, key: 0xd8f0ff, k: 1.6, hemi: 0xa8d0f4, low: 0x3c5a8c, h: 1.35 } },
};
const ICEC = ['#7fd6ff', '#3fa4ea', '#f4feff'];                       // すべる氷: あかるい所・ふかい所・ふち
const uCut = { value: new THREE.Vector4(0, 0, 0, 1) };                 // 主人公と目の位置（階の中の座標）
// 主人公の手前にある岩かべを しずめる
const SINK = `uniform vec4 uCut; float sinkOf(vec2 p) { vec2 a = uCut.xy, d = uCut.zw - a; float l = dot(d, d), t = clamp(dot(p - a, d) / max(l, 0.01), 0.0, 1.0), e = distance(p, a + d * t); return mix(1.0, mix(0.10, 1.0, smoothstep(1.9, 4.6, e)), smoothstep(0.05, 0.20, t)); }`;
function sinking(m) {
  const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    f.call(m, s, r); s.uniforms.uCut = uCut;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SINK}\nvarying vec3 vSW, vSN;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nif (transformed.y > 0.3) transformed.y = 0.3 + (transformed.y - 0.3) * sinkOf(transformed.xz);').replace('#include <project_vertex>', '#include <project_vertex>\nvSW = position; vSN = objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW, vSN;');
  }; m.customProgramCacheKey = () => 'dunland'; return m;
}
const glowTex = () => tex(canvas(128, 128, (q) => { const k = q.createRadialGradient(64, 64, 2, 64, 64, 64); k.addColorStop(0, '#ffffffc8'); k.addColorStop(0.35, '#ffffff55'); k.addColorStop(1, '#ffffff00'); q.fillStyle = k; q.fillRect(0, 0, 128, 128); }));
const flameTex = () => tex(canvas(96, 128, (g) => { const drop = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + w * 0.35, y - h * 0.62, x + w, y - h * 0.42, x + w * 0.72, y - h * 0.1); g.quadraticCurveTo(x, y + h * 0.16, x - w * 0.72, y - h * 0.1); g.bezierCurveTo(x - w, y - h * 0.42, x - w * 0.28, y - h * 0.52, x, y - h); g.fill(); }; drop(48, 110, 44, 104, '#e23a1a'); drop(48, 110, 34, 82, '#ff8a22'); drop(48, 110, 22, 56, '#ffd24a'); drop(48, 110, 11, 30, '#fffbe0'); }));

export class Dungeon {
  constructor(world, parts) { this.w = world; this.a = parts; this.t = 0; this.floors = new Map(); this.f = null; this.glow = glowTex(); this.flame = flameTex(); this.m = cutaway(toonMaterial({ vertexColors: true })); this.solid = toonMaterial({ vertexColors: true }); this.bright = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.bright.fog = false; }
  mesh(id, x, z, rot = 0, { y = 0, s = 1, line = 1.9, m = this.m, to = this.g } = {}) {
    const geo = this.a[id], o = new THREE.Mesh(geo || new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), geo ? m : this.solid); o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; if (geo && line) { const c = geo.attributes.color; addOutline(o, line, (i) => c.getW(i)); const l = o.children[0]; if (m === this.m && l) l.material = (this.lines ??= {})[line] ??= cutaway(l.material); } to.add(o); return o;
  }
  halo(x, y, z, s, c, to = this.g) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.6 })); o.position.set(x, y, z); o.scale.setScalar(s); to.add(o); (this.now.halos).push([o, s, Math.random() * 6]); return o; }
  pool(x, z, s, c, to = this.g) { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); o.position.set(x, 0.05, z); to.add(o); return o; }
  // 階を出す。はじめての階は組み立てる。ほかの階は かくす（2つまで のこす）
  show(f, s) {
    if (this.f === f && this.s === s) return; this.s = s; this.f = f; for (const [k, v] of this.floors) v.g.visible = k === f;
    if (!this.floors.has(f)) { if (this.floors.size > 1) { const [k, v] = this.floors.entries().next().value; this.w.scene.remove(v.g); v.land.geometry.dispose(); v.land.material.map.dispose(); this.floors.delete(k); } this.build(f); }
    this.now = this.floors.get(f); this.g = this.now.g; this.reset(s);
  }
  // 記録にあわせて、戸・岩・灯りを すぐその姿にする
  reset(s) { const st = fix(s, this.f.d.id), n = this.now; n.rocks = rocksOf(st, this.f); n.stones.forEach((o, i) => o.position.set(...this.at(n.rocks[i]))); for (const o of n.parts) o.k = this.want(o, st); this.still(1); n.cartAt = this.f.things.find((o) => o.t === 'cart' && Array.isArray(o.to)) || this.f.things.find((o) => o.t === 'cart'); this.rails(st); this.park(); }
  at(k) { return [(k.q + 0.5) * CELL - this.f.w * CELL / 2, 0, (k.r + 0.5) * CELL - this.f.h * CELL / 2]; }
  want(o, st) { const q = o.o; return q.t === 'gate' || q.t === 'lock' ? +isOpenGate(st, this.f, q) : q.t === 'lever' ? +flagOn(st, this.f, q.flag) : +st.got.includes(q.id); }
  build(f) {
    const g = this.g = new THREE.Group(), L = TINTS[f.tint || f.d.look], n = this.now = { g, halos: [], parts: [], stones: [], rocks: [], flames: [], tracks: [], L }; this.f = f; this.floors.set(f, n); g.position.set(f.d.x, 0, -f.i * FAR); this.w.scene.add(g);
    this.land(f, L); const X = (o) => o.x - f.d.x, Z = (o) => o.z + f.i * FAR, st = { got: [], flag: {} }; void st;
    for (const o of f.deco) { const q = this.mesh(o.k, X(o), Z(o), o.rot, { s: o.s || 1, line: 1.7 }), l = this.a[o.k.replace('dm_', 'dng_')]; if (l) { const e = new THREE.Mesh(l, this.bright); q.add(e); } }
    for (const l of f.lights) { this.halo(X(l), l.y, Z(l), l.small ? 1.8 : 3.0, l.c); this.pool(X(l), Z(l), l.small ? 4.5 : 9, l.c); }
    const part = (o, obj, kind) => n.parts.push({ o, obj, kind, k: 0, v: 0 });
    for (const o of f.things) {
      const x = X(o), z = Z(o), wall = (a, b) => cellAt(f, o.q + a, o.r + b) === '#', side = wall(-1, 0) && wall(1, 0) ? 0 : Math.PI / 2, face = Math.atan2(...([[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => !wall(a, b)) || [0, 1]));
      if (o.t === 'gate') { if (o.ice) { part(o, this.mesh('dn_icewall', x, z, side, { m: this.solid }), 'melt'); } else { this.mesh('dn_jamb', x, z, side); part(o, this.mesh('dn_gate', x, z, side), 'drop'); } }
      if (o.t === 'lock') { this.mesh('dn_jamb', x, z, side); const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = side; g.add(q); const a = this.mesh('dn_leaf', -1.38, 0, 0, { to: q }), b = this.mesh('dn_leaf', 1.38, 0, 0, { to: q }); b.scale.x = -1; b.material = this.flip ??= (() => { const m = this.m.clone(); m.onBeforeCompile = this.m.onBeforeCompile; m.customProgramCacheKey = this.m.customProgramCacheKey; m.side = THREE.DoubleSide; return m; })(); b.children.forEach((c) => c.removeFromParent()); const k = this.mesh('dn_lock', 0, 0.24, 0, { y: 1.0, to: q }); part(o, [a, b, k], 'leaf'); }
      if (o.t === 'plate') { const q = this.mesh('dn_plate', x, z, 0, { line: 1.2, m: this.solid }); q.castShadow = false; }
      if (o.t === 'rock') n.stones.push(this.mesh('dn_rock', x, z, 0, { line: 2.2 }));
      if (o.t === 'lamp') { this.mesh('dn_brazier', x, z); const q = new THREE.Group(); q.position.set(x, 0, z); g.add(q); if (this.a.dng_coal) q.add(new THREE.Mesh(this.a.dng_coal, this.bright)); this.fire(q, 0, 1.45, 0, 1.25); this.halo(0, 1.9, 0, 4.4, '#ff9a3a', q); this.pool(0, 0, 13, '#ff8a3a', q); part(o, q, 'grow'); }
      if (o.t === 'lever') { this.mesh('dn_lever', x, z, 0); part(o, this.mesh('dn_stick', x, z, 0, { y: 0.52 }), 'tilt'); }
      if (o.t === 'chest') { const r = face; this.mesh('dn_chest', x, z, r); const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = r; g.add(q); part(o, this.mesh('dn_lid', 0, -0.40, 0, { y: 0.58, to: q }), 'lid'); if (o.key) this.halo(x, 1.0, z, 3.2, '#ffd84a'); }
      if (o.t === 'sign') this.mesh('dn_sign', x, z, face * 0.5);
      if (o.t === 'reset') this.mesh('dn_bell', x, z, 0);
      if (o.t === 'spring') { const q = this.a.tw_spring ? 'tw_spring' : null; if (q) this.mesh(q, x, z, 0, { s: 0.72 }); this.halo(x, 1.3, z, 3.6, '#9fe8ff'); this.pool(x, z, 8, '#7fd8ff'); }
      if (o.t === 'down') { this.mesh('dn_down', x, z, Math.atan2(...([[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => !wall(a, b) && !f.things.some((t) => t.q === o.q + a && t.r === o.r + b)) || [0, 1]))); this.halo(x, 1.3, z, 3.4, '#8fd8ff'); }
      if (o.t === 'up') { const r = Math.atan2(...([[0, -1], [0, 1], [1, 0], [-1, 0]].find(([a, b]) => !wall(a, b)) || [0, -1])); this.mesh('dn_up', x, z, r); const e = this.a.dng_up && new THREE.Mesh(this.a.dng_up, (this.beam ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.FrontSide, transparent: true, opacity: 0.55, depthWrite: false }))); if (e && !(Math.abs(r) > 3)) { e.position.set(x, 0, z); e.rotation.y = r; g.add(e); } this.pool(x, z, 9, '#fff0c0'); this.halo(x, 1.8, z, 4.2, '#fff0c0'); }
      if (o.t === 'lift') { this.mesh('dn_lift', x, z, 0); this.pool(x, z, 6, '#ffe08a'); }
    }
    this.track(f);
    { const c = 90, r = rng(7 + f.i), a = new Float32Array(c * 3); n.bits = [...Array(c)].map(() => [r() * 26, r() * 6, r() * 26, 0.3 + r() * 0.8, r() * 6]); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); n.dust = new THREE.Points(q, new THREE.PointsMaterial({ map: this.glow, size: f.tint === 'ice' ? 0.20 : 0.15, color: f.tint === 'ice' ? 0xe0f6ff : 0xffd89a, transparent: true, opacity: 0.75, depthWrite: false, fog: false })); n.dust.frustumCulled = false; g.add(n.dust); }
    n.map = this.paint(f, L);
  }
  fire(to, x, y, z, s) { for (let i = 0; i < 2; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flame, transparent: true, depthWrite: false, fog: false })); o.center.set(0.5, 0.1); o.position.set(x + (i ? 0.16 : -0.08), y, z + (i ? -0.05 : 0.05)); to.add(o); this.now.flames.push([o, s * (i ? 0.72 : 1), i * 2.1 + x]); } }
  // 線路。となりの線路へ つながる向きに、まっすぐ・曲がりを えらぶ。分かれ道は、切りかえで かわる
  track(f) {
    const rail = (q, r) => '+='.includes(cellAt(f, q, r)), n = this.now, D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let r = 0; r < f.h; r++) for (let q = 0; q < f.w; q++) {
      if (!rail(q, r)) continue; const [x, , z] = this.at({ q, r }), on = D.map(([a, b]) => rail(q + a, r + b)), k = on.filter(Boolean).length, pit = cellAt(f, q, r) === '=';
      const put = (a, b) => { if (a === undefined) return null; if (b === undefined || (a + 2) % 4 === b) return this.mesh('dm_rail', x, z, a % 2 ? Math.PI / 2 : 0, { line: 1.2, m: this.solid }); const lo = (a + 1) % 4 === b ? a : b; return this.mesh('dm_curve', x, z, { 0: Math.PI / 2, 1: 0, 2: -Math.PI / 2, 3: Math.PI }[lo], { line: 1.2, m: this.solid }); };      // 曲がりの部品は 南から入り 東へ出る
      if (pit) this.mesh('dm_trestle', x, z, on[1] || on[3] ? Math.PI / 2 : 0, { line: 1.6, m: this.solid });
      const way = on.map((v, i) => (v ? i : -1)).filter((i) => i >= 0); if (k < 3) put(...way); else { const stem = way.find((i) => !way.includes((i + 2) % 4)) ?? way[0]; n.tracks.push({ q, r, list: way.filter((i) => i !== stem).map((i) => ({ d: D[i], o: put(stem, i) })) }); }
    }
    if (f.things.some((o) => o.t === 'cart')) n.cart = this.mesh('dm_cart', 0, 0, 0, { m: this.solid, line: 2 });
    for (let r = 0; r < f.h; r++) for (let q = 0; q < f.w; q++) if (cellAt(f, q, r) === '%') { const [x, , z] = this.at({ q, r }); this.mesh('dm_plank', x, z, '%~'.includes(cellAt(f, q, r - 1)) && cellAt(f, q - 1, r) === '~' ? 0 : '%.'.includes(cellAt(f, q - 1, r)) && '%.'.includes(cellAt(f, q + 1, r)) ? Math.PI / 2 : 0, { m: this.solid, line: 1.4 }); }
  }
  rails(st) { const o = this.f.things.find((q) => q.t === 'cart' && Array.isArray(q.to)); if (!o) return; const p = ride(st, this.f, o).path; for (const t of this.now.tracks) { const i = p.findIndex(([q, r]) => q === t.q && r === t.r), nx = p[i + 1]; for (const l of t.list) if (l.o) l.o.visible = !!nx && nx[0] === t.q + l.d[0] && nx[1] === t.r + l.d[1]; } }
  park() { const n = this.now; if (!n.cart || !n.cartAt) return; const [x, , z] = this.at(n.cartAt), p = ride(fix(this.s, this.f.d.id), this.f, n.cartAt).path; n.cart.position.set(x, 0.2, z); n.cart.rotation.y = p[1] && p[1][0] !== p[0][0] ? Math.PI / 2 : 0; }
  // 乗り場のうち、主人公に近い方へ トロッコを置く
  near(p) { const c = this.f.things.filter((o) => o.t === 'cart').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (c) { this.now.cartAt = c; this.park(); } }
  // 走らせる。毎フレーム hero の位置を返し、着いたら done
  go(o) { const r = ride(fix(this.s, this.f.d.id), this.f, o); return new Promise((done) => { const c = new THREE.CatmullRomCurve3(r.path.map(([q, e]) => { const [x, , z] = this.at({ q, r: e }); return new THREE.Vector3(x, 0, z); }), false, 'catmullrom', 0.3); this.run = { c, l: c.getLength(), d: 0, v: 0, to: r.to, done }; }); }
  // 床と岩かべ。色の絵は、あらい計算を なめらかに のばし、石や ひびを こまかく描きたす
  land(f, L) {
    const W = f.w * CELL, H = f.h * CELL, q0 = 4, c0 = canvas(W * q0, H * q0, (g) => {
      const im = g.createImageData(W * q0, H * q0), a = im.data, C = Object.fromEntries(Object.entries(L).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, rgb(v)])), ic = ICEC.map(rgb), icy = f.cells.includes('_'); let o = 0;
      for (let j = 0; j < H * q0; j++) for (let i = 0; i < W * q0; i++, o += 4) {
        const x = f.x0 + (i + 0.5) / q0, z = f.z0 + (j + 0.5) / q0, k = openAt(f, x, z), h = holeAt(f, x, z), n = Math.sin(x * 0.7 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.6) * 0.5 + 0.5; let c;
        if (k > 0.5) { c = mix(C.edge, C.floor, sm(0.5, 0.86, k + n * 0.06)); c = mix(c, c.map((v) => v * 1.1), n * 0.5); { const e = icy ? iceAt(f, x, z) : 0; if (e > 0.3) c = mix(c, e > 0.56 ? mix(ic[1], ic[0], sm(0.6, 0.95, e) * (0.35 + 0.65 * n)) : ic[2], sm(0.34, 0.44, e)); } if (h > 0.3) c = mix(c, C.deep, sm(0.36, 0.60, h)); }
        else { c = k > 0.3 ? mix(C.wall, C.edge, sm(0.34, 0.5, k) * 0.6) : k > 0.12 ? mix(C.rim, C.wall, sm(0.14, 0.27, k)) : mix(C.top, C.rim, sm(0.03, 0.13, k)); c = mix(c, C.deep, sm(0.05, 0.0, k)); }
        a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255;
      } g.putImageData(im, 0, 0);
    });
    const q = 17, r = rng(13 + f.i * 7), t = tex(canvas(W * q, H * q, (g) => {
      g.imageSmoothingQuality = 'high'; g.drawImage(c0, 0, 0, W * q, H * q); const P = (i, j) => [(i + r()) * CELL * q, (j + r()) * CELL * q];
      for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) { const c = cellAt(f, i, j);
        if (c === '_') { g.strokeStyle = '#ffffffa0'; g.lineCap = 'round'; for (let k = 0; k < 2; k++) { const [x, y] = P(i, j), l = 14 + r() * 26; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.6); g.stroke(); } continue; }
        if (c !== '.' && c !== '+') continue; for (let k = 0; k < 5; k++) { const [x, y] = P(i, j), z = 5 + r() * 11; g.fillStyle = L.line + '66'; g.beginPath(); g.ellipse(x + 1, y + 2, z + 1, z * 0.74 + 1, r() * 3, 0, 7); g.fill(); g.fillStyle = L.slab[Math.floor(r() * 3)]; g.beginPath(); g.ellipse(x, y, z, z * 0.72, r() * 3, 0, 7); g.fill(); g.fillStyle = '#ffffff22'; g.beginPath(); g.ellipse(x - z * 0.2, y - z * 0.25, z * 0.5, z * 0.28, 0, 0, 7); g.fill(); }
        if (r() < 0.3) { g.strokeStyle = L.line + '88'; g.lineWidth = 1.6; let [x, y] = P(i, j), a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 1.4; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); } }
      // 灯りのまわりは、床も岩かべも あたたかい色に
      g.globalCompositeOperation = 'soft-light'; for (const l of f.lights) { const x = (l.x - f.x0) * q, y = (l.z - f.z0) * q, R = (l.small ? 3.4 : 8) * q, k = g.createRadialGradient(x, y, 2, x, y, R); k.addColorStop(0, l.c); k.addColorStop(0.45, l.c + '99'); k.addColorStop(1, l.c + '00'); g.fillStyle = k; g.fillRect(x - R, y - R, R * 2, R * 2); }
    }));
    const nx = Math.round(W / 0.5), nz = Math.round(H / 0.5), geo = new THREE.PlaneGeometry(W, H, nx, nz).rotateX(-Math.PI / 2), p = geo.attributes.position, zo = -f.i * FAR;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), o = openAt(f, x + f.d.x, z + zo), b = sm(0.5, 0.3, o) * sm(0.0, 0.1, o) * 0.34; p.setY(i, groundY(f, x + f.d.x, z + zo, false)); p.setX(i, x + b * Math.sin(z * 2.7 + x * 0.9)); p.setZ(i, z + b * Math.sin(x * 2.9 + z * 1.1)); } geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, sinking(f.tint === 'ice' ? floorDetail(toonMaterial({ map: t }), 'stone') : groundDetail(toonMaterial({ map: t })))); o.receiveShadow = true; this.g.add(o); this.now.land = o;
  }
  still(k) {                                                          // 戸・ふた・灯りを、いまの姿へ近づける
    const n = this.now; n.parts.forEach((o) => { o.v += (o.k - o.v) * k; if (Math.abs(o.k - o.v) < 0.002) o.v = o.k; const v = o.v;
      if (o.kind === 'drop') o.obj.position.y = -3.35 * v; else if (o.kind === 'melt') { o.obj.scale.set(1 + v * 0.15, Math.max(0.001, 1 - v), 1 + v * 0.15); o.obj.visible = v < 0.98; } else if (o.kind === 'leaf') { o.obj[0].rotation.y = 1.9 * v; o.obj[1].rotation.y = -1.9 * v; o.obj[2].visible = v < 0.02; }
      else if (o.kind === 'tilt') o.obj.rotation.z = 0.55 - 1.1 * v; else if (o.kind === 'lid') o.obj.rotation.x = -1.75 * v; else if (o.kind === 'grow') { o.obj.scale.setScalar(Math.max(0.001, v)); o.obj.visible = v > 0.02; } });
  }
  sync() { const st = fix(this.s, this.f.d.id); for (const o of this.now.parts) o.k = this.want(o, st); this.rails(st); }
  resolve(p, r = 0.36) { return resolve(p, r, this.s, floorOf(p.x, p.z) === this.f ? this.now?.rocks : undefined); }
  mood() { return this.now.L.mood; }
  update(dt, p, cam) {
    if (!p || !this.f) { for (const v of this.floors.values()) v.g.visible = false; return null; } const n = this.now, f = this.f; n.g.visible = true; this.t += dt; const t = this.t, x = p.x - f.d.x, z = p.z + f.i * FAR; uCut.value.set(x, z, cam.position.x - f.d.x, cam.position.z + f.i * FAR);
    this.still(1 - Math.exp(-dt * 5)); n.stones.forEach((o, i) => { const [a, , b] = this.at(n.rocks[i]), k = Math.min(1, dt * 3.4 / Math.max(0.001, Math.hypot(a - o.position.x, b - o.position.z))); o.position.x += (a - o.position.x) * k; o.position.z += (b - o.position.z) * k; });
    for (const [o, s, a] of n.halos) o.scale.setScalar(s * (1 + 0.05 * Math.sin(t * 7 + a) + 0.04 * Math.sin(t * 11.3 + a * 2))); for (const [o, s, a] of n.flames) { const w = 1 + 0.10 * Math.sin(t * 13 + a), h = 1 + 0.16 * Math.sin(t * 9.1 + a * 2); o.scale.set(s * 0.95 * w, s * 1.3 * h, 1); }
    { const a = n.dust.geometry.attributes.position; n.bits.forEach(([u, v, w, k, e], i) => { const m = (q, c) => ((q - c) % 26 + 39) % 26 - 13; a.setXYZ(i, x + m(u + t * k * 0.35 + Math.sin(t * 0.5 + e), x), 0.3 + ((v + t * k * (f.tint === 'ice' ? -0.5 : 0.18)) % 6 + 6) % 6, z + m(w + Math.cos(t * 0.4 + e), z)); }); a.needsUpdate = true; }
    const r = this.run; if (!r) return null; const left = r.l - r.d; r.v += ((left < 3 ? 2.2 : 9) - r.v) * Math.min(1, dt * 2.6); r.d = Math.min(r.l, r.d + r.v * dt); const u = r.d / r.l, c = r.c.getPointAt(u), g = r.c.getTangentAt(u); n.cart.position.set(c.x, 0.2 + Math.abs(Math.sin(t * 17)) * 0.025 * r.v / 9, c.z); n.cart.rotation.y = Math.atan2(g.x, g.z);
    const out = { x: c.x + f.d.x, z: c.z - f.i * FAR, rot: Math.atan2(g.x, g.z), v: r.v }; if (r.d >= r.l) { this.run = null; n.cartAt = r.to; r.done(r.to); } return out;
  }
  // 地図の絵
  paint(f, L) {
    const k = 16, W = f.w * CELL, H = f.h * CELL; return canvas(W * k / 2, H * k / 2, (g) => {
      const q = k / 2, im = g.createImageData(W * q, H * q), a = im.data, col = { '.': rgb('#f0dcb4'), '+': rgb('#f0dcb4'), _: rgb('#bfeaff'), '~': rgb('#2c2440'), '=': rgb('#2c2440'), '%': rgb('#c98a4a') }, ink = rgb('#2a1626'), bg = rgb(L.top), rim = rgb(L.rim); let o = 0;
      for (let j = 0; j < H * q; j++) for (let i = 0; i < W * q; i++, o += 4) { const x = f.x0 + (i + 0.5) / q, z = f.z0 + (j + 0.5) / q, v = openAt(f, x, z), c = v > 0.56 ? col[cellAt(f, Math.floor((x - f.x0) / CELL), Math.floor((z - f.z0) / CELL))] || col['.'] : v > 0.40 ? ink : v > 0.2 ? rim : bg; a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255; } g.putImageData(im, 0, 0);
      g.strokeStyle = '#8a5a34'; g.lineWidth = 4; g.setLineDash([3, 4]); for (let r = 0; r < f.h; r++) for (let c = 0; c < f.w; c++) for (const [u, v] of [[1, 0], [0, 1]]) if ('+='.includes(cellAt(f, c, r)) && '+='.includes(cellAt(f, c + u, r + v))) { g.beginPath(); g.moveTo((c + 0.5) * CELL * q, (r + 0.5) * CELL * q); g.lineTo((c + u + 0.5) * CELL * q, (r + v + 0.5) * CELL * q); g.stroke(); }
    });
  }
}
