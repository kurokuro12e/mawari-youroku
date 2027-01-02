// ダンジョンの見た目。はじめて入る時に作り、階ごとに組み立てる。図面と仕掛けの決まりは dun.js / dunmaps.js
// 床・岩かべ・あなは 1枚のなめらかな面。主人公とカメラの間の岩かべは、ひくく しずんで 中が見える
import * as THREE from 'three';
import { CELL, FAR, LEVELS, WINDS, windy, windOf, fly, RAFT, rafty, tideOf, wet, cellAt, fix, floorOf, groundY, geyserAt, holeAt, iceAt, isOpenGate, openAt, resolve, ride, rocksOf, flagOn, noisy, faceOf, starry, trod, tied } from './dun.js';
import { floorDetail, groundDetail } from './detail.js';
import { addOutline, cutaway, toonMaterial } from './toon.js';

const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true })); return c; }, tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// 土地の色。床・床のふち・岩かべ・岩の上・おく。mood: 空気の色
export const TINTS = {
  mine: { floor: '#a88a6c', edge: '#6b5248', wall: '#7a6672', rim: '#a8909a', top: '#4a3c50', deep: '#1c1622', line: '#3a2a34', slab: ['#96795f', '#b2957a', '#a08468'], mood: { sky: 0x1a1420, fog: 0x2a1f2c, near: 17, far: 44, key: 0xffd9a8, k: 1.55, hemi: 0xc9a8b8, low: 0x6a4838, h: 1.25 } },
  ice: { floor: '#9db4cc', edge: '#5f7ba4', wall: '#6f97c4', rim: '#c8ecff', top: '#3d5c8c', deep: '#101c38', line: '#24406c', slab: ['#8ea8c4', '#adc4da', '#98b2cc'], mood: { sky: 0x0f1a34, fog: 0x1f3a62, near: 17, far: 46, key: 0xd8f0ff, k: 1.6, hemi: 0xa8d0f4, low: 0x3c5a8c, h: 1.35 } },
};
Object.assign(TINTS, {
  magma: { floor: '#7c5a58', edge: '#4a2c34', wall: '#5c3a46', rim: '#7e4c4e', top: '#2c1822', deep: '#e0480f', line: '#2a141c', slab: ['#6e4e4e', '#8e6a64', '#785654'], pool: ['#c8300e', '#ff7a1e', '#ffd24a'], sky3: ['#14070e', '#34101a', '#a63a1e'], dust: 0xff9a4a, mood: { sky: 0x1e0c12, fog: 0x43181c, near: 17, far: 48, key: 0xffcfa0, k: 1.6, hemi: 0xe0a0a0, low: 0xa03c20, h: 1.35 } },
  water: { floor: '#a9bcc8', edge: '#6d8898', wall: '#6f8ba0', rim: '#a4c4cc', top: '#2f4a66', deep: '#16385c', line: '#3a5468', shelf: '#6fa4a0', bed: '#4f7f8c', slab: ['#98aebc', '#bccdd6', '#a0b6c4'], dust: 0xbff4ff, mood: { sky: 0x10283e, fog: 0x1f5068, near: 18, far: 50, key: 0xf4fbff, k: 1.65, hemi: 0xb4e0f0, low: 0x3c7080, h: 1.4 } },
  wind: { floor: '#e6b280', edge: '#b4694a', wall: '#c8704a', rim: '#f2b684', top: '#6e3440', deep: '#3d8f9c', line: '#8a4a38', slab: ['#dba270', '#f0c496', '#d49668'], mist: ['#2f7488', '#7ecfd0', '#e8fff6'], dust: 0xfff6d8, mood: { sky: 0x2f6c80, fog: 0x6cb4b8, near: 24, far: 62, key: 0xfff0d4, k: 1.85, hemi: 0xd8f0ec, low: 0xb87850, h: 1.45 } },
  echo: { floor: '#8aa9da', edge: '#4f74b4', wall: '#4c7cc4', rim: '#c4e8ff', top: '#2c4a86', deep: '#1d3f86', line: '#4668a4', slab: ['#7c9cd0', '#9cb9e4', '#86a6d8'], mist: ['#1f4a94', '#5a96dc', '#c4e8ff'], dust: 0xe0f6ff, mood: { sky: 0x17305e, fog: 0x3c69a8, near: 20, far: 54, key: 0xe8f4ff, k: 1.5, hemi: 0xa8c8ff, low: 0x4a68b8, h: 1.3 } },
  star: { floor: '#7f86dc', edge: '#c9b8ff', wall: '#4a46a8', rim: '#8f84ee', top: '#1f1c5a', deep: '#17154a', line: '#4a4aa4', slab: ['#727ad2', '#949cea', '#7a82d8'], mist: ['#16144e', '#35309c', '#7a5ce0'], void: '#231f5e', dust: 0xfff0b8, mood: { sky: 0x17154a, fog: 0x2c2a78, near: 26, far: 66, key: 0xf4ecff, k: 1.6, hemi: 0xc8c0ff, low: 0x5048b0, h: 1.4 } },
  // 大将の すみか。sky3=空の 上・中・地平 sea=下に ひろがる物の色 [かげ・おもて・ふち]
  sky: { floor: '#fbeac6', edge: '#ffffff', wall: '#fff6e0', rim: '#f4dcb4', top: '#3f8fdc', deep: '#e8c48c', line: '#e0c492', slab: ['#f4deb2', '#fff4dc', '#f0d8a8'], sky3: ['#1e62c8', '#7cc4f6', '#fff2c0'], sea: ['#f0b860', '#fff4d4', '#ffffff'], dust: 0xffe08a, mood: { sky: 0x7cc4f6, fog: 0xffeec4, near: 60, far: 200, key: 0xfff0cc, k: 1.75, hemi: 0xfff0d8, low: 0xffd890, h: 1.25 } },
  sun: { floor: '#e8955a', edge: '#ffd27a', wall: '#f0a050', rim: '#d8643a', top: '#8a2436', deep: '#a83a2a', line: '#a84a30', slab: ['#dd8448', '#f4a86a', '#d87a44'], sky3: ['#8a1e3a', '#f0662c', '#ffdf7a'], sea: ['#c83a24', '#ff9a3a', '#ffe88a'], sol: '#fff2b0', dust: 0xffd05a, mood: { sky: 0xf0662c, fog: 0xffb45a, near: 60, far: 200, key: 0xffe0a8, k: 2.05, hemi: 0xffd0a0, low: 0xff8a4a, h: 1.5 } },
  frost: { floor: '#a8d4f0', edge: '#f4fbff', wall: '#c4e4f8', rim: '#8abce4', top: '#123a70', deep: '#5a94cc', line: '#5a8cc0', slab: ['#98c8ea', '#bfe2f6', '#a4d0ee'], sky3: ['#0a1c4c', '#2c68b4', '#a8e4f4'], sea: ['#173f7c', '#4f9ad0', '#dff6ff'], dust: 0xe8f8ff, mood: { sky: 0x2c68b4, fog: 0x8cc8ec, near: 50, far: 180, key: 0xeef8ff, k: 1.85, hemi: 0xc4e4ff, low: 0x5a90d0, h: 1.45 } },
  gear: { floor: '#5e6680', edge: '#8a94b4', wall: '#49506c', rim: '#343a54', top: '#1c1830', deep: '#171226', line: '#2a2c42', slab: ['#555d78', '#6c7592', '#4e566e'], sky3: ['#0c0816', '#2a0f28', '#8a2434'], sea: ['#12091a', '#3a1026', '#c0303a'], dust: 0xff6a4a, mood: { sky: 0x140b1c, fog: 0x3a1428, near: 40, far: 150, key: 0xffd8d0, k: 1.75, hemi: 0xb0a8d8, low: 0xa03a48, h: 1.45 } },
});
// 下に ひろがる 雲の海・溶岩。段のついた ゆっくりした もよう
const seaMat = (c, far, size, up) => { const u = { uT: { value: 0 }, A: { value: new THREE.Color(c[0]) }, B: { value: new THREE.Color(c[1]) }, D: { value: new THREE.Color(c[2]) }, F: { value: new THREE.Color(far || c[0]) }, uK: { value: far ? 1 : 0 }, uS: { value: size }, uUp: { value: up } }; return new THREE.ShaderMaterial({ uniforms: u, fog: false, toneMapped: false, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uT, uK, uS, uUp; uniform vec3 A, B, D, F; varying vec2 vP;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { vec2 p = vP * uS + vec2(uT * 0.05, uT * 0.02) * uUp; float a = n(p + 1.6 * vec2(n(p * 0.8 + uT * 0.04), n(p * 0.8 + 7.0))) * 0.62 + n(p * 2.3 - uT * 0.05 * uUp) * 0.28 + n(p * 5.1) * 0.10; vec3 c = mix(A, B, smoothstep(0.34, 0.50, a)); c = mix(c, D, smoothstep(0.60, 0.68, a)); c = mix(c, F, uK * smoothstep(26.0, 105.0, length(vP))); gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` }); };
const domeMat = (L) => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { A: { value: new THREE.Color(L.sky3[0]) }, B: { value: new THREE.Color(L.sky3[1]) }, D: { value: new THREE.Color(L.sky3[2]) }, S: { value: new THREE.Color(L.sol || '#000000') }, uS: { value: L.sol ? 1 : 0 } }, vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 A, B, D, S; uniform float uS; varying vec3 vD; void main() { vec3 d = normalize(vD); vec3 c = mix(D, B, smoothstep(-0.02, 0.20, d.y)); c = mix(c, A, smoothstep(0.18, 0.75, d.y)); float a = acos(clamp(dot(d, normalize(vec3(0.0, 0.16, -1.0))), -1.0, 1.0)); c = mix(c, S, uS * 0.45 * smoothstep(0.75, 0.25, a)); c = mix(c, S, uS * smoothstep(0.300, 0.292, a)); gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` });
// 水かさの かわる水面。地面の高さの絵から、ふかさの色と 岸の泡を 作る
const tideMat = (map, W, H) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: { value: 0 }, uY: { value: 0 }, uRun: { value: 0 }, tH: { value: map }, uS: { value: new THREE.Vector2(W, H) } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uT, uY, uRun; uniform sampler2D tH; uniform vec2 uS; varying vec2 vP;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { float g = texture2D(tH, vec2(vP.x / uS.x + 0.5, 0.5 - vP.y / uS.y)).r * 7.0 - 5.0, d = uY - g; if (d < 0.0) discard; vec2 p = vP * 0.55; float a = n(p * 1.3 + 1.5 * vec2(n(p + uT * 0.16), n(p + 5.0 - uT * 0.13)) + uT * 0.05), b = n(vP * 1.1 + uT * 0.25);
  vec3 c = mix(vec3(0.33, 0.80, 0.88), vec3(0.14, 0.52, 0.80), smoothstep(0.1, 1.2, d)); c = mix(c, vec3(0.07, 0.31, 0.60), smoothstep(1.1, 3.4, d)); c = mix(c, c * 1.22 + 0.04, smoothstep(0.50, 0.60, a)); c = mix(c, vec3(0.86, 0.99, 1.0), 0.85 * smoothstep(0.045, 0.0, abs(a - 0.52)) * smoothstep(0.35, 0.6, b));
  float edge = 0.10 + 0.10 * b + 0.05 * sin(uT * 1.6 + vP.x + vP.y) + uRun * 0.05; c = mix(c, vec3(0.95, 1.0, 1.0), smoothstep(edge, edge - 0.06, d)); c = mix(c, vec3(1.0), uRun * 0.55 * smoothstep(0.58, 0.66, n(vP * 1.7 - uT * 1.9))); gl_FragColor = vec4(c, mix(0.72, 0.95, smoothstep(0.0, 1.6, d)));
#include <colorspace_fragment>
}` });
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
  reset(s) { const st = fix(s, this.f.d.id), n = this.now; n.rocks = rocksOf(st, this.f); n.stones.forEach((o, i) => o.position.set(...this.at(n.rocks[i]))); for (const o of n.parts) o.k = this.want(o, st); this.still(1); if (n.base) n.map = this.chart(); if (n.pond) { const k = tideOf(st, this.f); n.level = LEVELS[k]; if (n.door) n.doorV = +(k === this.f.flood); n.map = this.paint(this.f, n.L); } n.cartAt = this.f.things.find((o) => o.t === 'cart' && Array.isArray(o.to)) || this.f.things.find((o) => o.t === 'cart'); this.rails(st); this.park(); }
  at(k) { return [(k.q + 0.5) * CELL - this.f.w * CELL / 2, 0, (k.r + 0.5) * CELL - this.f.h * CELL / 2]; }
  want(o, st) { const q = o.o; return q.t === 'gate' || q.t === 'lock' ? +isOpenGate(st, this.f, q) : q.t === 'lever' ? +flagOn(st, this.f, q.flag) : +st.got.includes(q.id); }
  build(f) {
    const g = this.g = new THREE.Group(), L = TINTS[f.tint || f.d.look], n = this.now = { g, halos: [], parts: [], stones: [], rocks: [], flames: [], tracks: [], jets: [], seas: [], spin: [], L }; this.f = f; this.floors.set(f, n); g.position.set(f.d.x, 0, -f.i * FAR); this.w.scene.add(g);
    this.land(f, L); const X = (o) => o.x - f.d.x, Z = (o) => o.z + f.i * FAR, st = { got: [], flag: {} }; void st;
    for (const o of f.deco) { const q = this.mesh(o.k, X(o), Z(o), o.rot, { s: o.s || 1, line: 1.7 }), l = o.k.startsWith('dw_') ? this.a[o.k.replace('dw_', 'dwl_')] : /^d[khs]_/.test(o.k) ? this.a[o.k.replace('_', 'l_')] : this.a[o.k.replace('dm_', 'dng_')]; if (l) { const e = new THREE.Mesh(l, this.bright); q.add(e); } }
    for (const l of f.lights) { this.halo(X(l), l.y, Z(l), l.small ? 1.8 : 3.0, l.c); const q = this.pool(X(l), Z(l), l.small ? 4.5 : 9, l.c); if (f.d.air) q.material.opacity = f.d.stage === 'gear' ? 0.3 : 0.12; }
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
      if (o.t === 'up' && f.d.air) { for (const [s, k] of [[1.5, 0.9], [1.05, 0.5]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(s, 0.07, 10, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fffbe8', toneMapped: false })); q.position.set(x, 0.12 * k, z); g.add(q); } this.pool(x, z, 7, L.sol || '#ffe0a0').material.opacity = 0.16; } else if (o.t === 'up') { const r = Math.atan2(...([[0, -1], [0, 1], [1, 0], [-1, 0]].find(([a, b]) => !wall(a, b)) || [0, -1])); this.mesh('dn_up', x, z, r); const e = this.a.dng_up && new THREE.Mesh(this.a.dng_up, (this.beam ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.FrontSide, transparent: true, opacity: 0.55, depthWrite: false }))); if (e && !(Math.abs(r) > 3)) { e.position.set(x, 0, z); e.rotation.y = r; g.add(e); } this.pool(x, z, 9, '#fff0c0'); this.halo(x, 1.8, z, 4.2, '#fff0c0'); }
      if (o.t === 'lift') { this.mesh('dn_lift', x, z, 0); this.pool(x, z, 6, '#ffe08a'); }
    }
    for (const o of f.things) if (o.t === 'geyser') n.jets.push(this.jet(o, X(o), Z(o)));
    if (L.pool && f.seat && L.sky3) { const q = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), domeMat(L)); q.renderOrder = -5; q.position.y = -6; g.add(q); }      // 大広間は 奥まで見わたせるので、岩の天井の色で おおう
    if (L.pool) { const W = f.w * CELL, q = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, f.h * CELL - 1).rotateX(-Math.PI / 2), seaMat(L.pool, null, 0.42, 1.6)); q.position.y = -1.15; g.add(q); n.seas.push(q); for (const x of f.falls || []) { const z = -f.h * CELL / 2 + 6.2, e = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7, 8, 14).rotateX(-Math.PI / 2), seaMat(L.pool, null, 0.8, -26)), a = e.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const v = a.getZ(i) / 7 + 0.5; a.setX(i, a.getX(i) * (0.55 + 0.5 * v * v) + 0.12 * Math.sin(v * 9 + a.getX(i))); a.setY(i, 0.9 * v * v * v); } e.rotation.x = Math.PI / 2 - 0.12; e.position.set(x, 2.1, z); g.add(e); n.seas.push(e); this.halo(x, 0.4, z + 1.2, 6.5, '#ff7a2a'); this.halo(x, 3.6, z + 0.8, 4.5, '#ff5a1a'); } }
    if (f.d.air) this.stage(f, L); if (wet(f)) this.basin(f, n); if (windy(f)) this.winds(f, n); if (noisy(f)) this.echoes(f, n); if (starry(f)) this.skyway(f, n);
    this.track(f);
    { const c = 90, r = rng(7 + f.i), a = new Float32Array(c * 3); n.bits = [...Array(c)].map(() => [r() * 26, r() * 6, r() * 26, 0.3 + r() * 0.8, r() * 6]); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); n.dust = new THREE.Points(q, new THREE.PointsMaterial({ map: this.glow, size: f.tint === 'ice' ? 0.20 : 0.15, color: L.dust || (f.tint === 'ice' ? 0xe0f6ff : 0xffd89a), transparent: true, opacity: 0.75, depthWrite: false, fog: false })); n.dust.frustumCulled = false; g.add(n.dust); }
    n.map = this.paint(f, L); if (starry(f)) { n.base = n.map; n.map = this.chart(); }
  }
  // 水門の中: 水面・浮き橋・輪・水車・はすの葉
  basin(f, n) {
    const W = f.w * CELL, H = f.h * CELL, k = 4, c = canvas(W * k, H * k, (g) => { const im = g.createImageData(W * k, H * k); let o = 0; for (let j = 0; j < H * k; j++) for (let i = 0; i < W * k; i++, o += 4) { im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.max(0, Math.min(255, (groundY(f, f.x0 + (i + 0.5) / k, f.z0 + (j + 0.5) / k, false) + 5) / 7 * 255)); im.data[o + 3] = 255; } g.putImageData(im, 0, 0); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; const q = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), tideMat(t, W, H)); q.renderOrder = 2; this.g.add(q); n.pond = q; n.level = LEVELS[f.tide]; n.floats = []; n.valves = []; n.mills = []; const r = rng(41 + f.i * 13);
    for (let e = 0; e < f.h; e++) for (let i = 0; i < f.w; i++) { const s = cellAt(f, i, e), [x, , z] = this.at({ q: i, r: e }), deep = (a, b) => cellAt(f, i + a, e + b) === '~';
      if (rafty(s)) { const side = [1, -1].some((a) => rafty(cellAt(f, i + a, e)) || (!deep(a, 0) && cellAt(f, i + a, e) !== '#')) && ![1, -1].some((b) => rafty(cellAt(f, i, e + b))); n.floats.push({ o: this.mesh(s === '^' ? 'dw_raft' : 'dw_raft2', x, z, side ? Math.PI / 2 : 0, { m: this.solid, line: 1.4 }), up: RAFT, max: s === '-' ? LEVELS[1] + RAFT : 9, p: 0 }); }
      else if (s === '~' && !f.things.some((o) => o.q === i && o.r === e) && r() < 0.15) n.floats.push({ o: this.mesh(r() < 0.8 ? 'dw_lily' : 'dw_barrel', x + (r() - 0.5), z + (r() - 0.5), r() * 6, { m: this.solid, line: 1.3, s: 0.95 + r() * 0.4 }), up: 0.02, max: 9, p: r() * 6, swim: 1 }); }
    for (const o of f.things) { const x = o.x - f.d.x, z = o.z + f.i * FAR;
      if (o.t === 'valve') { this.mesh('dw_base', x, z, 0, { m: this.solid, line: 1.6 }); this.mesh(`dw_m${o.to}`, x, z, 0, { m: this.solid, line: 1 }); const w = this.mesh(`dw_hand${o.to}`, x, z, 0, { y: 1.98, m: this.solid, line: 1.6, s: 1.15 }); n.valves.push({ o, w, v: 0 }); }
      if (o.t === 'plug') { this.mesh('dw_urn', x, z, 0, { s: 1.7, m: this.solid, line: 1.9 }); n.pour = { o, k: new THREE.Group(), halo: this.halo(x, 1.6, z, 4.2, '#8af4ff') }; const t = this.pourT ??= (() => { const e = tex(canvas(64, 64, (g) => { g.fillStyle = '#8fe4fa'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 7; i++) { g.fillStyle = ['#e8ffff', '#5cc4ec', '#c4f6ff'][i % 3]; g.fillRect(0, i * 9, 64, 3 + i % 3); } })); e.wrapS = e.wrapT = THREE.RepeatWrapping; e.repeat.set(5, 1); return e; })(); const c = new THREE.CatmullRomCurve3([[0, 1.95, -0.3], [0, 2.1, -0.95], [0, 1.2, -1.75], [0, -0.3, -2.3], [0, -2.4, -2.6]].map((p) => new THREE.Vector3(...p))); for (const [r, a] of [[0.34, 0.5], [0.24, 1]]) n.pour.k.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, r, 14), new THREE.MeshBasicMaterial({ map: t, transparent: a < 1, opacity: a, toneMapped: false }))); n.pour.k.position.set(x, 0, z); this.g.add(n.pour.k); }
      if (o.t === 'prop') { this.mesh(o.part, x, z, 0, { m: this.solid, line: 1.6 }); const e = this.a[o.part.replace('dm_', 'dng_')]; if (e && e !== this.a[o.part]) { const q = new THREE.Mesh(e, this.bright); q.position.set(x, 0, z); g.add(q); this.halo(x, 3, z + 0.6, 7, '#ffb04a'); } }
      if (o.t === 'mill') { const y = -0.45; this.mesh('dw_millbox', x, z, 0, { y: y - 1.25, m: this.solid, line: 1.7 }); n.mills.push({ o, w: this.mesh('dw_mill', x, z, 0, { y, m: this.solid, line: 1.7 }), v: 0 }); }
      if (o.t === 'big') { this.mesh('dw_big', x, z - 0.6, 0, { m: this.solid, line: 2 }); n.door = this.mesh('dw_bigdoor', x, z - 0.6, 0, { m: this.solid, line: 2 }); n.doorV = 0; } }
  }
  // 風穴の中: 風見・舞い台・ふき流し・風ぐるま・谷の底の もや・風の戸
  winds(f, n) {
    const W = f.w * CELL, H = f.h * CELL, g = this.g, S = { m: this.solid }, turn = (id, x, y, z, line = 1.7, to) => this.mesh(id, x, z, 0, { y, line, ...S, ...(to ? { to } : {}) }); n.vanes = []; n.pads = []; n.wheels = []; n.socks = []; n.leaves = []; n.ang = null;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, H - 1).rotateX(-Math.PI / 2), seaMat(n.L.mist, null, 0.16, 7)); q.position.y = -4.2; g.add(q); n.seas.push(q);
    for (const o of f.things) { const x = o.x - f.d.x, z = o.z + f.i * FAR;
      if (o.t === 'vane') { this.mesh('dk_vane', x, z, 0, { ...S, line: 1.7 }); if (this.a.dkl_vane) { const e = new THREE.Mesh(this.a.dkl_vane, this.bright); e.position.set(x, 0, z); g.add(e); } n.vanes.push(turn('dk_arrow', x, 2.06, z)); this.halo(x, 1.5, z, 3.0, '#a8f4ea'); }
      if (o.t === 'pad') { const e = this.mesh('dk_pad', x, z, 0, { ...S, line: 1.3 }); e.castShadow = false; const k = this.a.dkl_pad ? new THREE.Mesh(this.a.dkl_pad, this.bright) : new THREE.Group(); k.position.set(x, 0, z); g.add(k); n.pads.push({ o, k, p: this.pool(x, z, 5.5, '#a8f4ea') }); }
      if (o.t === 'pole') { this.mesh('dk_pole', x, z, 0, { ...S, line: 1.5 }); n.socks.push(turn('dk_sock', x, 2.5, z)); }
      if (o.t === 'gate' && o.dir !== undefined) n.wheels.push({ o, w: this.mesh('dk_wheel', x, z + 0.72, 0, { y: 3.5, ...S, line: 1.6, s: 1.15 }), v: 0 });
      if (o.t === 'wdoor') { const y = 0.1, e = this.mesh('dk_door', x, z, 0, { y, ...S, line: 2 }); void e; for (let i = 0; i < 6; i++) { const k = this.mesh('dk_leaf', x, z, 0, { y: y + 3.1, ...S, line: 1.5 }); k.rotation.z = i * Math.PI / 3; n.leaves.push(k); } n.seal = this.mesh('dk_lock', x, z + 0.55, 0, { y: y + 3.1, ...S, line: 1.7 }); n.doorV = 0; this.halo(x, 3.2, z + 0.5, 7, '#a8f4ea'); } }
    { const c = 70, r = rng(19 + f.i), a = new Float32Array(c * 6), e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(a, 3)); n.lines = [...Array(c)].map(() => [r() * 34, 0.5 + r() * 3.6, r() * 34, 7 + r() * 7, 0.7 + r() * 1.5]); n.stream = new THREE.LineSegments(e, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); n.stream.frustumCulled = false; g.add(n.stream); }
    this.sail ??= (() => { const o = new THREE.Mesh(this.a.dk_sail || new THREE.BoxGeometry(2.6, 0.1, 1).translate(0, 1.3, 0), this.solid); o.castShadow = true; if (this.a.dk_sail) addOutline(o, 1.8, (i) => this.a.dk_sail.attributes.color.getW(i)); return o; })();
  }
  gust() { this.sync(); this.now.puff = 1; }
  // こだまの氷穴: ラッパ・まわる鏡・鈴・声の わ。声の通った道は、つぎに 鏡を まわすまで うすく のこる
  echoes(f, n) {
    const g = this.g, S = { m: this.solid }, lit = (id, to) => { if (!this.a[id]) return null; const e = new THREE.Mesh(this.a[id], this.bright); to.add(e); return e; }; n.mirrors = []; n.bells = []; n.horns = []; n.trail = null;
    if (f.cells.includes('~')) { const q = new THREE.Mesh(new THREE.PlaneGeometry(f.w * CELL - 1, f.h * CELL - 1).rotateX(-Math.PI / 2), seaMat(n.L.mist, null, 0.16, 4)); q.position.y = -4.2; g.add(q); n.seas.push(q); }
    for (const o of f.things) { const x = o.x - f.d.x, z = o.z + f.i * FAR;
      if (o.t === 'mirror') { const e = this.mesh('dh_base', x, z, 0, { ...S, line: 1.5 }); e.castShadow = false; const m = this.mesh('dh_mirror', x, z, 0, { ...S, line: 1.8 }); lit('dhl_mirror', m); n.mirrors.push({ o, m, v: null, k: 0, p: this.pool(x, z, 5, '#a8e4ff') }); }
      if (o.t === 'horn') { const r = Math.atan2(...WINDS[o.to]), m = this.mesh('dh_horn', x, z, r, { ...S, line: 1.7 }); n.horns.push({ o, m, v: 0 }); this.halo(x, 1.4, z, 3.2, '#ffe6a8'); }
      if (o.t === 'chime') { this.mesh('dh_post', x - 0.8, z, 0, { ...S, line: 1.5 }); const b = new THREE.Group(); b.position.set(x, 2.52, z); g.add(b); this.mesh('dh_bell', 0, 0, 0, { ...S, line: 1.6, to: b }); const l = lit('dhl_bell', b); n.bells.push({ o, b, l, v: 0, t: 9, h: this.halo(x, 1.75, z, 3.4, '#ffe27a') }); }
      if (o.t === 'pillar') this.mesh('dh_pillar', x, z, o.q * 1.7, { line: 2 });
      if (o.t === 'bigbell') { const m = this.mesh('dh_oomirror', x, z, 0, { ...S, line: 2 }); lit('dhl_oomirror', m); n.big = this.halo(x, 2.7, z + 0.6, 7.5, '#a8e4ff'); } }
  }
  // 声を 鳴らす。cam={x,z} を動かして、画面が 声を 追いかける。on={ bell(i), turn() }
  shout(r, cam, on) {
    const n = this.now, f = this.f, pts = r.path.map(([q, e]) => { const [x, , z] = this.at({ q, r: e }); return new THREE.Vector3(x, 1.25, z); }), L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
    this.hush(); const h = n.horns.find((q) => q.o === r.o); if (h) h.v = 1; this.ringMat ??= new THREE.MeshBasicMaterial({ color: '#ffe98a', transparent: true, opacity: 1, depthWrite: false, fog: false, toneMapped: false });
    const geo = this.a.dh_coil || new THREE.TorusGeometry(0.5, 0.045, 10, 40), c = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(geo, i ? this.ringMat.clone() : this.ringMat); if (i) m.material.opacity = 0.75 - i * 0.17; this.g.add(m); return m; });
    const total = L[L.length - 1], dots = Math.max(1, Math.floor(total / 0.75)), tg = new THREE.BufferGeometry(), ta = new Float32Array(dots * 3); const at = (d) => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = Math.min(1, Math.max(0, (d - L[i - 1]) / Math.max(0.01, L[i] - L[i - 1]))); return [pts[i - 1].clone().lerp(pts[i], k), pts[i].clone().sub(pts[i - 1])]; };
    for (let i = 0; i < dots; i++) { const [p] = at(1.1 + i * 0.75); ta.set([p.x, 0.55, p.z], i * 3); } tg.setAttribute('position', new THREE.BufferAttribute(ta, 3)); tg.setDrawRange(0, 0);
    n.trail = new THREE.Points(tg, new THREE.PointsMaterial({ map: this.glow, size: 0.85, color: '#ffe9a0', transparent: true, opacity: 0.95, depthWrite: false, fog: false })); n.trail.frustumCulled = false; this.g.add(n.trail);
    return new Promise((done) => { this.voice = { r, c, L, at, total, d: 0, cam, on, hit: 0, turn: 0, dots, v: Math.max(15, total / 4.2), done }; });
  }
  hush() { const n = this.now; if (n.trail) { n.trail.removeFromParent(); n.trail.geometry.dispose(); n.trail.material.dispose(); n.trail = null; } }
  ringing(dt) {
    const n = this.now, f = this.f, t = this.t; if (!n.mirrors) return; const st = fix(this.s, f.d.id);
    for (const m of n.mirrors) { const to = faceOf(st, m.o) ? -Math.PI / 4 : Math.PI / 4; m.v ??= to; m.v += (to - m.v) * Math.min(1, dt * 6); m.m.rotation.y = m.v; m.k = Math.max(0, m.k - dt * 1.6); m.p.material.opacity = 0.34 + 0.08 * Math.sin(t * 2.4 + m.o.q) + 0.6 * m.k; m.m.scale.setScalar(1 + 0.05 * m.k * Math.sin(t * 40)); }
    for (const b of n.bells) { const on = flagOn(st, f, b.o.flag); b.t += dt; const a = 0.55 * Math.exp(-b.t * 1.1); b.b.rotation.z = a * Math.sin(b.t * 9) + 0.025 * Math.sin(t * 1.7 + b.o.q); b.b.rotation.x = a * 0.5 * Math.sin(b.t * 7.3); const u = on || b.t < 2.2; if (b.l) b.l.visible = u; b.v += ((u ? 1 : 0) - b.v) * Math.min(1, dt * 6); b.h.material.opacity = 0.75 * b.v; }
    for (const h of n.horns) { h.v = Math.max(0, h.v - dt * 1.3); const k = 0.13 * h.v * Math.sin(h.v * 22); h.m.scale.set(1 + k, 1 - k * 0.7, 1 + k); }
    if (n.trail && !this.voice) n.trail.material.opacity = 0.42 + 0.14 * Math.sin(t * 3); if (n.big) n.big.material.opacity = 0.35 + 0.12 * Math.sin(t * 1.3) + (st.boss ? 0.3 : 0);
    const V = this.voice; if (!V) return; V.d += V.v * dt; const { r, L } = V;
    V.c.forEach((m, i) => { const d = V.d - i * 0.95; m.visible = d > 0.6 && V.d - i * 0.95 < V.total; if (!m.visible) return; const [p, g] = V.at(d); m.position.copy(p); m.rotation.y = Math.atan2(g.x, g.z); m.scale.setScalar(1.05 + Math.min(0.75, d * 0.05) + 0.10 * Math.sin(t * 24 - i)); });
    n.trail.geometry.setDrawRange(0, Math.min(V.dots, Math.max(0, Math.floor((V.d - 1.1) / 0.75)))); { const [p] = V.at(Math.min(V.d, V.total)), k = Math.min(1, dt * 11), x = p.x + f.d.x, z = p.z - f.i * FAR; V.cam.x += (x - V.cam.x) * k; V.cam.z += (z - V.cam.z) * k; }
    while (V.turn < r.turns.length && L[r.turns[V.turn].at] <= V.d) { const m = n.mirrors.find((q) => q.o === r.turns[V.turn].o); if (m) m.k = 1; V.on.turn?.(V.turn); V.turn++; }
    while (V.hit < r.hits.length && L[r.hits[V.hit].at] <= V.d) { const b = n.bells.find((q) => q.o === r.hits[V.hit].o); if (b) b.t = 0; V.on.bell?.(V.hit); V.hit++; }
    if (V.d > V.total + 2.9) { for (const m of V.c) { m.removeFromParent(); if (m.material !== this.ringMat) m.material.dispose(); } this.voice = null; V.done(); }
  }
  // 星の迷い路: 星の橋・島のしるし・むすんだ糸・足もとの 夜空・おくの しごと場
  skyway(f, n) {
    const g = this.g, S = { m: this.solid }, lit = (id, to, y = 0) => { const e = new THREE.Mesh(this.a[id], this.bright); e.position.y = y; if (this.a[id]) to.add(e); return e; }, thread = (this.threadMat ??= new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.95, depthWrite: false, fog: false, toneMapped: false })), W = f.w * CELL, H = f.h * CELL;
    { const q = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, H - 1).rotateX(-Math.PI / 2), seaMat(n.L.mist, null, 0.10, 3)); q.position.y = -6.2; g.add(q); n.seas.push(q); const r = rng(61 + f.i), c = 420, a = new Float32Array(c * 3), b = new Float32Array(c * 3), C = ['#fff6c8', '#ffe27a', '#bfe8ff', '#e0c8ff'].map((v) => new THREE.Color(v)); for (let i = 0; i < c; i++) { a.set([(r() - 0.5) * (W - 4), -5.9 + r() * 2.6, (r() - 0.5) * (H - 4)], i * 3); const k = C[Math.floor(r() * 4)]; b.set([k.r, k.g, k.b], i * 3); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(a, 3)); e.setAttribute('color', new THREE.BufferAttribute(b, 3)); g.add(new THREE.Points(e, new THREE.PointsMaterial({ map: this.glow, size: 1.25, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); }
    n.ways = f.spans.map((s) => {
      const side = s.cells[0][1] === s.ends[0].r && s.cells[0][1] === s.ends[1].r, mid = s.ends.map((e) => { const c = s.cells.find(([q, r]) => Math.abs(q - e.q) + Math.abs(r - e.r) === 1); return this.at({ q: e.q * 2 - c[0], r: e.r * 2 - c[1] }); }), [p, q] = mid, l = Math.hypot(q[0] - p[0], q[2] - p[2]);
      const tiles = s.cells.map(([a, b], i) => { const [x, , z] = this.at({ q: a, r: b }), o = this.mesh(s.n > 1 ? 'ds_twin' : 'ds_tile', x, z, side ? Math.PI / 2 : 0, { y: 0.02, ...S, line: 1.5 }); const k = s.n > 1 ? [-0.66, 0.66].map((u) => { const e = lit('dsl_tile', o); e.scale.setScalar(0.62); e.position.set(0, 0.03, u); return e; }) : [lit('dsl_tile', o)]; return { o, k, i }; });
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, l), thread.clone()); t.position.set((p[0] + q[0]) / 2, 0.20, (p[2] + q[2]) / 2); t.rotation.y = Math.atan2(q[0] - p[0], q[2] - p[2]); t.visible = false; g.add(t); return { s, tiles, t, v: 1, w: 0, mid }; });
    const seen = new Set(); n.knots = []; for (const w of n.ways) for (const [x, , z] of w.mid) { const k = `${x},${z}`; if (seen.has(k)) continue; seen.add(k); const o = this.mesh('ds_node', x, z, 0, { y: 0.05, ...S, line: 1 }); o.castShadow = false; lit('dsl_node', o); n.knots.push(this.pool(x, z, 7.5, '#ffe08a')); }
    for (const o of f.things) if (o.t === 'bench') { const x = o.x - f.d.x, z = o.z + f.i * FAR; this.mesh('ds_bench', x, z, 0, { ...S, line: 1.8 }); const e = new THREE.Group(); e.position.set(x, 0, z); g.add(e); lit('dsl_bench', e); n.cogs = [[-3.5, 1.9, -0.1, 0.72, 1], [3.45, 2.9, -0.1, 0.9, -0.8], [3.0, 1.2, 0.0, 0.5, 1.44]].map(([a, y, b, s, v]) => [this.mesh('ds_gear', x + a, z + b, 0, { y, s, ...S, line: 1.6 }), v]); this.halo(x, 2.8, z + 0.8, 7.5, '#a8a0ff'); this.halo(x - 1.0, 1.9, z + 0.9, 2.6, '#ffe08a'); }
    n.fall = 0;
  }
  // 橋の いまの姿。わたった橋は しずんで きえ、金の糸だけが のこる
  twinkle(dt, snap = false) {
    const n = this.now, f = this.f, t = this.t; if (!n.ways) return; const st = fix(this.s, f.d.id), done = tied(st, f), u = done ? null : trod(st, f); n.fall = Math.max(0, (n.fall || 0) - dt * 0.45);
    for (const w of n.ways) {
      const c = done ? w.s.n : u[w.s.i], on = done || c < w.s.n; w.v += ((on ? 1 : 0) - w.v) * (snap ? 1 : Math.min(1, dt * (on ? 3.2 : 4.5))); w.w = Math.max(0, w.w - dt * 1.2); const v = w.v;
      for (const { o, k, i } of w.tiles) { o.visible = v > 0.02; o.position.y = 0.02 - (1 - v) * (2.2 + 0.5 * i) + 0.025 * Math.sin(t * 1.6 + w.s.i * 2 + i); o.scale.setScalar(Math.max(0.01, v)); k.forEach((e, j) => { e.visible = done || j >= c; }); }
      w.t.visible = c > 0; w.t.material.opacity = (c < w.s.n && !done ? 0.55 : 0.92) + 0.08 * Math.sin(t * 3 + w.s.i); w.t.scale.x = 1 + 2.4 * w.w + 2 * n.fall;
    }
    n.knots.forEach((o, i) => { o.material.opacity = (done ? 0.55 : 0.30) + 0.08 * Math.sin(t * 2 + i) + 0.5 * n.fall; }); for (const [o, v] of n.cogs || []) o.rotation.z += v * dt * 0.7;
  }
  // 橋を わたりきった・もどした: 地図を かきなおす
  link(i, done) { const n = this.now, w = n.ways?.[i]; if (w) w.w = 1; if (done) n.fall = 1; this.sync(); n.map = this.chart(); }
  // 地図の上に、のこっている橋と むすんだ糸を かさねる（下の絵は 使いまわす）
  chart() {
    const n = this.now, f = this.f, b = n.base, k = b.width / f.w, st = fix(this.s, f.d.id), done = tied(st, f), u = done ? null : trod(st, f); return canvas(b.width, b.height, (g) => {
      g.drawImage(b, 0, 0); g.lineCap = 'butt'; const C = ({ q, r }) => [(q + 0.5) * k, (r + 0.5) * k], line = (s, c, w) => { const [a, e] = s.ends.map(C), l = Math.hypot(e[0] - a[0], e[1] - a[1]), x = (e[0] - a[0]) / l * k * 0.42, y = (e[1] - a[1]) / l * k * 0.42; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0] + x, a[1] + y); g.lineTo(e[0] - x, e[1] - y); g.stroke(); };
      for (const s of f.spans) { const c = done ? 0 : u[s.i]; if (!done && c >= s.n) { line(s, '#ffd84a', k * 0.12); continue; } line(s, '#2a1626', k * 0.86); line(s, done ? '#ffd84a' : s.n - c > 1 ? '#e6ecff' : '#f0dcb4', k * 0.62); if (!done && s.n - c > 1) line(s, '#7a6ad0', k * 0.14); }
    });
  }
  // 流れ星に のって、はじめの所へ もどる
  comet(x, y, z) { const g = this.g; if (x === undefined) { this.shoot?.removeFromParent(); return; } const o = (this.shoot ??= (() => { const e = new THREE.Group(), m = new THREE.Mesh(this.a.dsl_star || new THREE.SphereGeometry(0.4), this.bright); m.position.y = -0.92; e.add(m); this.halo(0, 0, 0, 4.2, '#ffe27a', e); return e; })()); if (o.parent !== g) g.add(o); o.position.set(x - this.f.d.x, y, z + this.f.i * FAR); o.rotation.y = 0.4 * Math.sin(this.t * 9); }
  // 風の向きに あわせて、矢・ふき流し・風の すじを うごかす
  blow(dt, x, z) {
    const n = this.now, f = this.f, t = this.t; if (!n.vanes) return; const st = fix(this.s, f.d.id), w = windOf(st, f), calm = !!n.leaves.length && st.boss, a = Math.atan2(WINDS[w][0], WINDS[w][1]); n.ang ??= a; n.ang += Math.atan2(Math.sin(a - n.ang), Math.cos(a - n.ang)) * Math.min(1, dt * 4); n.puff = Math.max(0, (n.puff || 0) - dt * 0.7);
    for (const o of n.vanes) o.rotation.y = n.ang + 0.06 * Math.sin(t * 5); for (const [i, o] of n.socks.entries()) { o.rotation.y = n.ang + 0.13 * Math.sin(t * 4.2 + i); o.rotation.x = 0.07 * Math.sin(t * 6.1 + i * 2); }
    for (const q of n.pads) { const on = !!fly(st, f, q.o); q.k.visible = on; q.k.rotation.y = a; q.p.visible = on; q.p.material.opacity = 0.42 + 0.16 * Math.sin(t * 4); q.k.position.y = 0.04 * Math.sin(t * 4); }
    for (const q of n.wheels) { q.v += ((w === q.o.dir ? 4.2 : 0) - q.v) * Math.min(1, dt * 1.8); q.w.rotation.z -= q.v * dt; }
    if (n.leaves.length) { n.doorV += ((st.boss ? 1 : 0) - n.doorV) * Math.min(1, dt * 1.1); n.leaves.forEach((o, i) => { const b = i * Math.PI / 3, k = n.doorV; o.scale.set(1 - 0.72 * k, 1, 1); o.position.z = (n.doorZ ??= o.position.z) - 0.25 * k; o.rotation.z = b + 0.9 * k; }); n.seal.visible = n.doorV < 0.05; }
    const dx = Math.sin(n.ang), dz = Math.cos(n.ang), p = n.stream.geometry.attributes.position, k = (calm ? 0.5 : 1) * (1 + 1.6 * n.puff), m = (q, c) => ((q - c) % 34 + 51) % 34 - 17; n.stream.material.opacity = 0.34 + 0.4 * n.puff; n.lines.forEach((q, i) => { q[0] += dx * q[3] * dt * k; q[2] += dz * q[3] * dt * k; const X = x + m(q[0], x), Z = z + m(q[2], z), y = q[1] + 0.12 * Math.sin(t * 2 + i), l = q[4] * (1 + n.puff); p.setXYZ(i * 2, X, y, Z); p.setXYZ(i * 2 + 1, X - dx * l, y, Z - dz * l); }); p.needsUpdate = true;
  }
  // のり帆で とぶ。毎フレーム 位置を返し、着いたら done
  glide(o, e, lift) { const [a, , b] = this.at(o), [c, , d] = this.at(e), l = Math.hypot(c - a, d - b); this.g.add(this.sail); return new Promise((done) => { this.air = { a, b, c, d, l, u: 0, rot: Math.atan2(c - a, d - b), lift, T: 0.75 + l / 9.5, done }; }); }
  flying(dt) {
    const r = this.air; if (!r) return null; r.u = Math.min(1, r.u + dt / r.T); const u = r.u, k = u * u * (3 - 2 * u), x = r.a + (r.c - r.a) * k, z = r.b + (r.d - r.b) * k, y = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7 * (1.25 + 0.03 * r.l); r.lift(Math.max(0, y) - groundY(this.f, x + this.f.d.x, z - this.f.i * FAR)); this.sail.position.set(x, Math.max(0, y) + 1.62, z); this.sail.rotation.set(0.10 * Math.sin(u * 9), r.rot, 0.07 * Math.sin(u * 13)); this.sail.scale.setScalar(Math.min(1, u * 9, (1 - u) * 12) || 0.001);
    const out = { x: x + this.f.d.x, z: z - this.f.i * FAR, rot: r.rot }; if (u >= 1) { this.air = null; this.sail.removeFromParent(); r.done(); } return out;
  }
  // 輪を まわす / 水を うごかしはじめる
  turn(o) { const v = this.now.valves?.find((q) => q.o === o); if (v) v.v = 9; }
  flow() { this.sync(); this.now.map = this.paint(this.f, this.now.L); }
  tides(dt) {
    const n = this.now, f = this.f, t = this.t; if (!n.pond) return 0; const now = tideOf(fix(this.s, f.d.id), f), to = LEVELS[now], d = to - n.level, go = Math.sign(d) * Math.min(Math.abs(d), dt * 0.95), run = Math.min(1, Math.abs(d) * 3); n.level += go; n.run = (n.run || 0) + (run - (n.run || 0)) * Math.min(1, dt * 4); const u = n.pond.material.uniforms; u.uT.value = t; u.uY.value = n.level; u.uRun.value = n.run; n.pond.position.y = n.level;
    for (const q of n.floats) { q.o.position.y = Math.min(n.level + q.up + (q.swim ? 0.03 : 0.012) * Math.sin(t * 1.4 + q.p), q.max); if (q.swim) { q.o.rotation.y += dt * 0.06 + n.run * dt * 1.2; } else q.o.rotation.z = 0.03 * n.run * Math.sin(t * 5 + q.o.position.x); }
    for (const v of n.valves) { v.v = Math.max(0, v.v - dt * 4.5); v.w.rotation.z += v.v * dt; } for (const m of n.mills) { m.v += ((now === m.o.lv && run < 0.3 ? 1.25 : 0) - m.v) * Math.min(1, dt * 1.6); m.w.rotation.x += m.v * dt; }
    if (n.pour) { const on = flagOn(fix(this.s, f.d.id), f, n.pour.o.flag); n.pour.k.visible = on; n.pour.halo.visible = !on; if (on) this.pourT.offset.x = -t * 1.6 % 1; }
    if (n.door) { n.doorV += ((now === f.flood ? 1 : 0) - n.doorV) * Math.min(1, dt * 0.9); n.door.position.y = 4.4 * n.doorV; } return n.run;
  }
  // 大将の舞台と、まわりの けしき
  stage(f, L) {
    const n = this.now, g = this.g, x = f.seat.x - f.d.x, z = f.seat.z, k = f.d.stage, o = this.mesh('den_' + k, x, z, 0, { y: 0.02, line: 2.1, m: this.solid }); void o;
    const e = this.a['glowden_' + k]; if (e) { const q = new THREE.Mesh(e, this.bright); q.position.set(x, 0.03, z); g.add(q); }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 48, 32), domeMat(L)); sky.renderOrder = -5; sky.position.y = -6; g.add(sky); const sea = new THREE.Mesh(new THREE.CircleGeometry(180, 64).rotateX(-Math.PI / 2), seaMat(L.sea, L.sky3[2], k === 'gear' ? 0.05 : 0.085, 2)); sea.position.y = -6.6; g.add(sea); n.seas.push(sea);
    const r = rng(k.length * 31 + 5), far = [[-19, -3, -22, 4.2], [20, -2, -26, 5], [-27, 3, -44, 6.5], [30, 5, -50, 7], [-15, -5, 6, 3], [17, -4.5, 10, 3.2], [2, 9, -64, 7.5], [-38, -3, -10, 5.5], [40, 0, -16, 6]];
    if (k === 'gear') for (const [a, b, c, s] of far) { const t = 10 + Math.floor(r() * 7), R = s * 1.15, sh = new THREE.Shape(); for (let i = 0; i < t; i++) for (const [u, v] of [[0, 1], [0.22, 1], [0.32, 1.18], [0.62, 1.18], [0.72, 1]]) { const w = (i + u) / t * 6.2832; sh[i + u ? 'lineTo' : 'moveTo'](Math.cos(w) * R * v, Math.sin(w) * R * v); } const hole = new THREE.Path(); hole.absarc(0, 0, R * 0.45, 0, 6.2832, true); sh.holes.push(hole); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 40 }), toonMaterial({ color: r() < 0.4 ? 0x8a5a3a : 0x4c5474 })); q.position.set(a, b, c); q.rotation.y = (r() - 0.5) * 0.7; addOutline(q, 2); g.add(q); n.spin.push([q, (r() < 0.5 ? -1 : 1) * (0.10 + r() * 0.16)]); }
    else for (const [a, b, c, s] of far) { const q = this.mesh('dm_kumo', a, c, r() * 0.8 - 0.4, { y: b, s, line: 2, m: k === 'sun' ? (this.warm ??= toonMaterial({ vertexColors: true, color: 0xffb070 })) : this.solid }); q.castShadow = false; n.seas.push({ cloud: q, y: b, p: r() * 6 }); }
  }
  // ふき出す湯
  jet(o, x, z) {
    this.mesh('dn_geyser', x, z, 0, { m: this.solid, line: 1.5 }); const q = new THREE.Group(); q.position.set(x, 0.2, z); this.g.add(q); const t = (this.jetT ??= tex(canvas(64, 128, (g) => { const k = g.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, '#ffffff00'); k.addColorStop(0.3, '#ffffffcc'); k.addColorStop(1, '#d8fbff'); g.fillStyle = k; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(0,0,0,${0.18 + (i % 3) * 0.1})`; g.fillRect((i * 23) % 64, 0, 3 + i % 4, 128); } })));
    const col = [[0.34, 3.4, 0xffffff, 0.95], [0.52, 2.7, 0xa8f0ff, 0.55]].map(([r, h, c, a]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r, h, 24, 1, true).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map: t, color: c, transparent: true, opacity: a, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false })); q.add(m); return m; });
    const balls = [...Array(9)].map((_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xf4ffff, transparent: true, depthWrite: false, fog: false })); m.userData.p = i / 9; q.add(m); return m; }); return { o, q, col, balls };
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
        if (k > 0.5) { c = mix(C.edge, C.floor, sm(0.5, 0.86, k + n * 0.06)); c = mix(c, c.map((v) => v * 1.1), n * 0.5); { const e = icy ? iceAt(f, x, z) : 0; if (e > 0.3) c = mix(c, e > 0.56 ? mix(ic[1], ic[0], sm(0.6, 0.95, e) * (0.35 + 0.65 * n)) : ic[2], sm(0.34, 0.44, e)); } if (C.shelf) { const y = groundY(f, x, z, false); c = mix(c, C.shelf, 0.85 * sm(-0.14, -0.5, y)); c = mix(c, C.bed, sm(-1.1, -1.8, y)); c = mix(c, C.deep, sm(-2.3, -3.6, y)); } else if (h > 0.3) c = mix(c, C.deep, sm(0.36, 0.60, h)); if (L.pool && h > 0.04) c = mix(c, [255, 138, 48], 0.62 * sm(0.04, 0.42, h)); if (L.mist && h > 0.1) c = mix(c, C.edge, 0.75 * sm(0.14, 0.36, h) * sm(0.62, 0.44, h)); }
        else { c = k > 0.3 ? mix(C.wall, C.edge, sm(0.34, 0.5, k) * 0.6) : k > 0.12 ? mix(C.rim, C.wall, sm(0.14, 0.27, k)) : mix(C.top, C.rim, sm(0.03, 0.13, k)); if (L.mist) c = mix(c, k * 9 % 1 < 0.5 ? C.rim : C.edge, 0.5 * sm(0.05, 0.12, k) * sm(0.5, 0.42, k)); c = mix(c, C.deep, sm(0.05, 0.0, k)); }
        a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255;
      } g.putImageData(im, 0, 0);
    });
    const q = 17, r = rng(13 + f.i * 7), t = tex(canvas(W * q, H * q, (g) => {
      g.imageSmoothingQuality = 'high'; g.drawImage(c0, 0, 0, W * q, H * q); const P = (i, j) => [(i + r()) * CELL * q, (j + r()) * CELL * q];
      for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) { const c = cellAt(f, i, j);
        if (c === '_') { g.strokeStyle = '#ffffffa0'; g.lineCap = 'round'; for (let k = 0; k < 2; k++) { const [x, y] = P(i, j), l = 14 + r() * 26; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.6); g.stroke(); } continue; }
        if (!'.+;,'.includes(c)) continue;
        if (wet(f)) {                                                  // 組んだ石だたみ。水につかる所は 苔の色、ところどころに 五色の石
          const s = q * CELL / 2, C = c === '.' ? L.slab : c === ';' ? ['#6fa39e', '#82b3aa', '#629590'] : ['#4c7d8a', '#5b8d97', '#426f7e']; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const x = (i * 2 + a) * s + ((j * 2 + b) % 2 ? s / 2 : 0), y = (j * 2 + b) * s; if (openAt(f, f.x0 + (x + s / 2) / q, f.z0 + (y + s / 2) / q) < 0.66) continue; g.fillStyle = L.line + '90'; g.beginPath(); g.roundRect(x, y, s, s, 5); g.fill(); g.fillStyle = C[Math.floor(r() * 3)]; g.beginPath(); g.roundRect(x + 1.5, y + 1, s - 3, s - 3.5, 5); g.fill(); g.fillStyle = '#ffffff2e'; g.beginPath(); g.roundRect(x + 3, y + 2, s - 7, 3.5, 2); g.fill();
            if (c === '.' && r() < 0.07) { const u = x + s / 2, v = y + s / 2; g.fillStyle = L.line; g.beginPath(); g.arc(u, v, s * 0.30, 0, 7); g.fill(); g.fillStyle = ['#e4604c', '#f4c84a', '#5cb46c', '#4a94e0', '#9468cc'][Math.floor(r() * 5)]; g.beginPath(); g.arc(u, v, s * 0.25, 0, 7); g.fill(); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(u, v, s * 0.10, 0, 7); g.fill(); } } continue;
        }
        for (let k = 0; k < 5; k++) { const [x, y] = P(i, j), z = 5 + r() * 11; g.fillStyle = L.line + '66'; g.beginPath(); g.ellipse(x + 1, y + 2, z + 1, z * 0.74 + 1, r() * 3, 0, 7); g.fill(); g.fillStyle = L.slab[Math.floor(r() * 3)]; g.beginPath(); g.ellipse(x, y, z, z * 0.72, r() * 3, 0, 7); g.fill(); g.fillStyle = '#ffffff22'; g.beginPath(); g.ellipse(x - z * 0.2, y - z * 0.25, z * 0.5, z * 0.28, 0, 0, 7); g.fill(); }
        if (r() < 0.3) { g.strokeStyle = L.line + '88'; g.lineWidth = 1.6; let [x, y] = P(i, j), a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 1.4; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); } }
      if (L.pool) for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) if (cellAt(f, i, j) === '.' && r() < 0.34) { let [x, y] = P(i, j), b = r() * 6.28; const l = [[x, y]]; for (let k = 0; k < 6; k++) { b += (r() - 0.5) * 1.5; x += Math.cos(b) * 15; y += Math.sin(b) * 15; l.push([x, y]); } g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[11, '#ff5a1a2a'], [5, '#e8420ecc'], [2.2, '#ffc858']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); l.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } }   // 溶岩の光る ひび
      // 灯りのまわりは、床も岩かべも あたたかい色に
      g.globalCompositeOperation = 'soft-light'; for (const l of f.lights) { const x = (l.x - f.x0) * q, y = (l.z - f.z0) * q, R = (l.small ? 3.4 : 8) * q, k = g.createRadialGradient(x, y, 2, x, y, R); k.addColorStop(0, l.c); k.addColorStop(0.45, l.c + '99'); k.addColorStop(1, l.c + '00'); g.fillStyle = k; g.fillRect(x - R, y - R, R * 2, R * 2); }
    }));
    const nx = Math.round(W / 0.5), nz = Math.round(H / 0.5), geo = new THREE.PlaneGeometry(W, H, nx, nz).rotateX(-Math.PI / 2), p = geo.attributes.position, zo = -f.i * FAR;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), o = openAt(f, x + f.d.x, z + zo), b = sm(0.5, 0.3, o) * sm(0.0, 0.1, o) * 0.34; p.setY(i, groundY(f, x + f.d.x, z + zo, false)); p.setX(i, x + b * Math.sin(z * 2.7 + x * 0.9)); p.setZ(i, z + b * Math.sin(x * 2.9 + z * 1.1)); } geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, sinking(f.tint === 'ice' || f.d.air || L.pool || L.mist || wet(f) ? floorDetail(toonMaterial({ map: t }), 'stone') : groundDetail(toonMaterial({ map: t })))); o.receiveShadow = true; this.g.add(o); this.now.land = o;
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
    this.pull = this.tides(dt); this.still(1 - Math.exp(-dt * 5)); n.stones.forEach((o, i) => { const [a, , b] = this.at(n.rocks[i]), k = Math.min(1, dt * 3.4 / Math.max(0.001, Math.hypot(a - o.position.x, b - o.position.z))); o.position.x += (a - o.position.x) * k; o.position.z += (b - o.position.z) * k; });
    for (const [o, s, a] of n.halos) o.scale.setScalar(s * (1 + 0.05 * Math.sin(t * 7 + a) + 0.04 * Math.sin(t * 11.3 + a * 2))); for (const [o, s, a] of n.flames) { const w = 1 + 0.10 * Math.sin(t * 13 + a), h = 1 + 0.16 * Math.sin(t * 9.1 + a * 2); o.scale.set(s * 0.95 * w, s * 1.3 * h, 1); }
    { const a = n.dust.geometry.attributes.position; n.bits.forEach(([u, v, w, k, e], i) => { const m = (q, c) => ((q - c) % 26 + 39) % 26 - 13; a.setXYZ(i, x + m(u + t * k * 0.35 + Math.sin(t * 0.5 + e), x), 0.3 + ((v + t * k * (f.tint === 'ice' ? -0.5 : 0.18)) % 6 + 6) % 6, z + m(w + Math.cos(t * 0.4 + e), z)); }); a.needsUpdate = true; }
    for (const q of n.seas) if (q.cloud) q.cloud.position.y = q.y + 0.5 * Math.sin(t * 0.35 + q.p); else q.material.uniforms.uT.value = t;
    for (const [q, v] of n.spin) q.rotation.z += v * dt; this.blow(dt, x, z); this.ringing(dt); this.twinkle(dt); { const r = this.flying(dt); if (r) return r; }
    for (const j of n.jets) { const w = geyserAt(j.o, t), up = w.k === 'blow'; j.col.forEach((m, i) => { m.visible = up; m.scale.set(1 + 0.07 * Math.sin(t * 31 + i), Math.max(0.01, w.v * (1 + 0.06 * Math.sin(t * 23 + i * 2))), 1 + 0.07 * Math.cos(t * 29)); m.rotation.y = t * (i ? 3 : -4); }); for (const m of j.balls) { const k = (t * (up ? 1.5 : 0.9) + m.userData.p) % 1, a = m.userData.p * 40; m.visible = w.k !== 'rest'; m.position.set(Math.sin(a) * (up ? 0.3 + k * 0.9 : 0.34), up ? 2.6 * w.v + k * 1.3 : 0.05 + k * 0.5, Math.cos(a) * (up ? 0.3 + k * 0.9 : 0.34)); m.scale.setScalar(up ? 1.1 + k : 0.5 * (1 - k) + 0.15); m.material.opacity = (1 - k) * 0.9; } }
    const r = this.run; if (!r) return null; const left = r.l - r.d; r.v += ((left < 3 ? 2.2 : 9) - r.v) * Math.min(1, dt * 2.6); r.d = Math.min(r.l, r.d + r.v * dt); const u = r.d / r.l, c = r.c.getPointAt(u), g = r.c.getTangentAt(u); n.cart.position.set(c.x, 0.2 + Math.abs(Math.sin(t * 17)) * 0.025 * r.v / 9, c.z); n.cart.rotation.y = Math.atan2(g.x, g.z);
    const out = { x: c.x + f.d.x, z: c.z - f.i * FAR, rot: Math.atan2(g.x, g.z), v: r.v }; if (r.d >= r.l) { this.run = null; n.cartAt = r.to; r.done(r.to); } return out;
  }
  // 地図の絵
  paint(f, L) {
    const k = 16, W = f.w * CELL, H = f.h * CELL; return canvas(W * k / 2, H * k / 2, (g) => {
      const q = k / 2, im = g.createImageData(W * q, H * q), a = im.data, col = { '.': rgb('#f0dcb4'), '+': rgb('#f0dcb4'), _: rgb('#bfeaff'), '~': rgb('#f0dcb4'), '=': rgb('#2c2440'), '%': rgb('#c98a4a') }, now = wet(f) ? tideOf(fix(this.s, f.d.id), f) : 0, sea = { '~': rgb('#3f8fd8'), ';': rgb(now < 2 ? '#dcc79a' : '#5cb4e8'), ',': rgb(now < 1 ? '#c4ad84' : '#4a9fe0'), '^': rgb(now === 2 ? '#e0533a' : '#3f8fd8'), '-': rgb(now === 1 ? '#f4c63a' : '#3f8fd8') }, ink = rgb('#2a1626'), bg = rgb(L.top), rim = rgb(L.rim); let o = 0;
      for (let j = 0; j < H * q; j++) for (let i = 0; i < W * q; i++, o += 4) { const x = f.x0 + (i + 0.5) / q, z = f.z0 + (j + 0.5) / q, v = openAt(f, x, z); if (wet(f)) { const s = cellAt(f, Math.floor((x - f.x0) / CELL), Math.floor((z - f.z0) / CELL)), c = v > 0.56 ? sea[s] || col['.'] : v > 0.40 ? ink : v > 0.2 ? rim : bg; a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255; continue; } let c = v > 0.56 ? col[cellAt(f, Math.floor((x - f.x0) / CELL), Math.floor((z - f.z0) / CELL))] || col['.'] : v > 0.40 ? ink : v > 0.2 ? rim : bg, hk = v > 0.56 && cellAt(f, Math.floor((x - f.x0) / CELL), Math.floor((z - f.z0) / CELL)) !== '=' ? holeAt(f, x, z) : 0; if (hk > 0.5 && cellAt(f, Math.floor((x - f.x0) / CELL), Math.floor((z - f.z0) / CELL)) !== '%') c = L.pool ? rgb('#f0642a') : L.void ? rgb(L.void) : L.mist ? rgb('#5fb4bc') : rgb('#2c2440'); else if (hk > 0.42 && (L.pool || L.void)) c = ink; a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; a[o + 3] = 255; } g.putImageData(im, 0, 0);
      g.strokeStyle = '#8a5a34'; g.lineWidth = 4; g.setLineDash([3, 4]); for (let r = 0; r < f.h; r++) for (let c = 0; c < f.w; c++) for (const [u, v] of [[1, 0], [0, 1]]) if ('+='.includes(cellAt(f, c, r)) && '+='.includes(cellAt(f, c + u, r + v))) { g.beginPath(); g.moveTo((c + 0.5) * CELL * q, (r + 0.5) * CELL * q); g.lineTo((c + u + 0.5) * CELL * q, (r + v + 0.5) * CELL * q); g.stroke(); }
    });
  }
}
