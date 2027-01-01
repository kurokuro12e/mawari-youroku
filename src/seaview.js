// 章ごとにわたる島の見た目。はじめて船でわたる時に作る。場所と決まりは sea.js と lands/*.js、島ごとの動く物は seamove.js
import * as THREE from 'three';
import { DECK, PIER, SEA, brook, coast, land, people, resolve, seaY } from './sea.js';
import { MOVES } from './seamove.js';
import { groundDetail } from './detail.js';
import { addOutline, toonMaterial } from './toon.js';

export const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, lerp = (a, b, t) => a + (b - a) * t;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rgb = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); }, clamp = (v) => Math.min(1, Math.max(0, v));
// もとの部品の色相を ずらす（雪の草、星の草など）。keep より暗い緑だけ
const dyed = new Map();
export function tinted(geo, f, key) { const k = key + geo.uuid; if (dyed.has(k)) return dyed.get(k); const g = geo.clone(), a = g.attributes.color.clone(), c = new THREE.Color(); for (let i = 0; i < a.count; i++) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)); f(c, g.attributes.position.getY(i)); a.setXYZ(i, c.r, c.g, c.b); } g.setAttribute('color', a); dyed.set(k, g); return g; }

// 地面の細かな草・岩の模様（detail.js）が読む、場所の値を わたす
const placed = (m, x) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW, vSN;').replace('#include <project_vertex>', `#include <project_vertex>\nvSW = (modelMatrix * vec4(transformed, 1.0)).xyz - vec3(${x.toFixed(1)}, 0.0, 0.0); vSN = mat3(modelMatrix) * objectNormal;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW, vSN;'); }; m.customProgramCacheKey = () => 'sea' + x; return m; };
const NOISE = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }
float fb(vec2 p) { return ns(p) * 0.5 + ns(p * 2.1 + 4.0) * 0.27 + ns(p * 4.3 + 9.0) * 0.15 + ns(p * 8.7) * 0.08; }`;
const V = (x) => `varying vec3 vD, vP; varying vec2 vU; void main() { vD = position; vU = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz - vec3(${x.toFixed(1)}, 0.0, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// 空。うえの色・地平の色・雲の多さと流れ・太陽。夜の島は星と天の川、雪の島は極光、火の島は灰の雲
const SKY = `varying vec3 vD; uniform float uT, uN, uDrift, uStar, uAur; uniform vec3 uTop, uLow, uC1, uC2, uSun; ${NOISE}
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.0); vec2 q = d.xz / (y + 0.16) * 1.15; float n = fb(q + vec2(uT * uDrift, uT * uDrift * 0.2)), m = fb(q * 1.7 + vec2(uT * uDrift * 1.6, n * 1.6));
  vec3 c = mix(uLow, uTop, smoothstep(0.0, 0.58, y)); float sun = distance(d, normalize(vec3(-0.45, 0.42, -0.80)));
  if (uStar > 0.0) { vec2 a = vec2(atan(d.x, d.z) * 26.0, d.y * 34.0), i = floor(a), f = fract(a) - 0.5; float h = h2(i); vec2 o = vec2(h2(i + 3.1), h2(i + 7.7)) * 0.7 - 0.35; float s = smoothstep(0.10 + 0.10 * h2(i + 1.7), 0.0, length(f - o)) * step(0.62, h) * (0.65 + 0.35 * sin(uT * (1.0 + 3.0 * h) + h * 40.0)); float band = exp(-pow(dot(d, normalize(vec3(0.62, 0.48, 0.30))) * 3.4, 2.0)); c += band * (vec3(0.16, 0.16, 0.34) + vec3(0.34, 0.20, 0.36) * fb(d.xz * 5.0 + d.y * 3.0)) * uStar; c += (vec3(0.9, 0.95, 1.0) * s + vec3(1.0, 0.9, 0.8) * step(0.9965, h2(floor(a * 3.4))) * 0.5 * band) * uStar * smoothstep(0.02, 0.14, d.y); }
  if (uAur > 0.0) { float u = atan(d.x, -d.z); for (int i = 0; i < 3; i++) { float k = float(i), b = 0.30 + 0.13 * k + 0.07 * sin(u * (2.2 + k) + uT * 0.16 + k * 2.0) + 0.03 * sin(u * 7.0 - uT * 0.3), g = d.y - b, ray = 0.55 + 0.45 * sin(u * 42.0 + 6.0 * sin(u * 5.0 + uT * 0.2) + k); c += mix(vec3(0.20, 0.95, 0.62), vec3(0.62, 0.34, 0.95), smoothstep(0.0, 0.26, g)) * smoothstep(-0.015, 0.02, g) * exp(-max(g, 0.0) * 9.0) * ray * uAur * (0.62 - 0.14 * k); } }
  float cl = smoothstep(0.60 - 0.16 * uN, 0.72 - 0.10 * uN, n) * smoothstep(0.02, 0.14, y) * step(0.001, uN); c = mix(c, mix(uC2, uC1, smoothstep(0.50, 0.72, m + n * 0.25)), cl * 0.92);
  c += uSun * (smoothstep(0.072, 0.060, sun) + exp(-sun * 7.0) * 0.35) * (1.0 - cl * 0.6) * (1.0 - uStar); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
const WATER = (l) => `varying vec3 vP; uniform float uT; uniform vec3 uC, uDeep, uSea, uShoal, uFog; ${NOISE}
float coast(vec2 p) { float u = p.x / ${l.size[0].toFixed(1)}, v = (p.y + 1.0) / ${l.size[1].toFixed(1)}, t = atan(v, u); return (1.0 + ${l.wave[0].toFixed(3)} * sin(3.0 * t + ${l.wave[1].toFixed(2)}) + ${l.wave[2].toFixed(3)} * sin(5.0 * t + ${l.wave[3].toFixed(2)}) + 0.014 * sin(9.0 * t) - length(vec2(u, v))) * ${l.size[0].toFixed(1)}; }
void main() { vec2 p = vP.xz; float w = ns(vec2(p.x * 0.30 + uT * 0.10, p.y * 0.9 + uT * 0.22)) * 0.6 + ns(vec2(p.x * 0.9 - uT * 0.3, p.y * 2.4 + uT * 0.16)) * 0.4, e = coast(p), far = length(p - uC.xz), n = ns(p * 0.5);
  vec3 c = mix(uDeep, uSea, w); c = mix(c, uShoal, smoothstep(-11.0, -1.0, e + n * 2.0) * 0.72); c += uShoal * 0.5 * smoothstep(0.72, 0.80, w); float f = e + 4.2 + 0.9 * sin(uT * 0.8 + n * 5.0); c = mix(c, vec3(1.0) * ${(l.look.foam ?? 0.97).toFixed(2)}, (smoothstep(0.55, 0.0, abs(f)) * 0.75 + smoothstep(-1.1, 0.6, f - 1.6) * 0.45) * (0.6 + 0.4 * ns(p * 2.2 + uT * 0.3)));
  gl_FragColor = vec4(mix(c, uFog, smoothstep(70.0, 218.0, far)), 1.0);
  #include <colorspace_fragment>
}`;
export class Sea {
  constructor(world, l, parts) {
    this.w = world; this.l = l; this.p = parts; this.t = 0; this.Y = (x, z) => seaY(l.x + x, z); this.uT = { value: 0 }; this.tick = []; const g = this.g = new THREE.Group(), k = l.look; g.position.x = l.x; g.visible = false; world.scene.add(g);
    this.m = toonMaterial({ vertexColors: true }); this.lit = new THREE.MeshBasicMaterial({ color: k.lamp ?? 0xffe2a0, vertexColors: true, fog: false });
    this.glow = canvas(128, 128, (q) => { const o = q.createRadialGradient(64, 64, 2, 64, 64, 64); o.addColorStop(0, '#ffffffc0'); o.addColorStop(0.4, '#ffffff44'); o.addColorStop(1, '#ffffff00'); q.fillStyle = o; q.fillRect(0, 0, 128, 128); });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(240, 40, 24), new THREE.ShaderMaterial({ uniforms: this.su = { uT: this.uT, uTop: { value: rgb(k.sky[0]) }, uLow: { value: rgb(k.sky[1]) }, uC1: { value: rgb(k.sky[2]) }, uC2: { value: rgb(k.sky[3]) }, uSun: { value: rgb(k.sun) }, uN: { value: k.cloud }, uDrift: { value: k.drift }, uStar: { value: k.star || 0 }, uAur: { value: k.aurora || 0 } }, vertexShader: V(l.x), fragmentShader: SKY, side: THREE.BackSide, depthWrite: false })); this.dome.renderOrder = -9; g.add(this.dome);
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(232, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.wu = { uT: this.uT, uC: { value: new THREE.Vector3() }, uDeep: { value: rgb(k.sea[0]) }, uSea: { value: rgb(k.sea[1]) }, uShoal: { value: rgb(k.sea[2]) }, uFog: { value: rgb(k.mood.fog) } }, vertexShader: V(l.x), fragmentShader: WATER(l) })); this.sea.position.y = SEA; g.add(this.sea);
    this.land(); this.build(); this.plants(); this.map = document.createElement('canvas'); this.paint(); MOVES[l.id]?.(this);
  }
  mesh(geo, m = this.m, line = 2) { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; const c = geo.attributes.color; if (line) addOutline(o, line, (i) => c.getW(i)); return o; }
  geo(id) { return this.p[this.l.part + id]; }
  put(id, x, z, rot = 0, y = this.Y(x, z), s = 1) { const geo = this.geo(id), o = geo ? this.mesh(geo) : new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2).translate(0, 1, 0), this.m), e = this.p[this.l.part.slice(0, 2) + 'l_' + id]; o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(s); if (e) o.add(new THREE.Mesh(e, this.lit)); this.g.add(o); return o; }
  many(geo, list, line = 1.8, mat = this.m) { if (!geo || !list.length) return null; const o = new THREE.InstancedMesh(geo, mat, list.length), k = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); list.forEach(([x, z, a, s, y], i) => o.setMatrixAt(i, k.compose(new THREE.Vector3(x, y ?? this.Y(x, z), z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s)))); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = !!line; const c = geo.attributes.color; if (line) addOutline(o, line, (i) => c.getW(i)); this.g.add(o); return o; }
  halo(x, y, z, s, c, k) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: k })); o.position.set(x, y, z); o.scale.setScalar(s); this.g.add(o); return o; }
  // 地面。高さと かたむきから、がけは 岩の しま、ゆるい所は草、ひくい所は砂に 塗りわける
  land() {
    const { l } = this, W = 118, X0 = -59, Z0 = -60, k = 15, n = W * k, X = (v) => (v - X0) * k, Z = (v) => (v - Z0) * k, r = rng(41 + l.x), c = l.look, q4 = 4, N = W * q4 + 2, H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = land(l, X0 + i / q4, Z0 + j / q4);
    const tex = canvas(n, n, (g) => {
      g.fillStyle = c.grass[0]; g.fillRect(0, 0, n, n); for (let i = 0; i < 1100; i++) { g.fillStyle = c.grass[1 + i % 3]; g.beginPath(); g.ellipse(r() * n, r() * n, 18 + r() * 42, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
      const way = (p, w) => { for (const [v, col] of [[w + 0.5, c.way[0]], [w, c.way[1]], [w * 0.55, c.way[2]]]) { g.lineWidth = v * k; g.strokeStyle = col; g.beginPath(); p.forEach(([x, z], i) => (i ? g.quadraticCurveTo(X(p[i - 1][0]), Z(p[i - 1][1]), X((p[i - 1][0] + x) / 2), Z((p[i - 1][1] + z) / 2)) : g.moveTo(X(x), Z(z)))); g.lineTo(X(p.at(-1)[0]), Z(p.at(-1)[1])); g.stroke(); } }; g.lineCap = g.lineJoin = 'round'; for (const [p, w] of l.ways) way(p, w);
      for (const s of l.brooks || []) for (const [w, col] of [[4.4, c.bank?.[0] || '#b9a884'], [3.2, c.bank?.[1] || '#7d8a8a']]) { g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); for (const [x, z] of s) g.lineTo(X(x), Z(z)); g.stroke(); }
      // まるい石だたみ。輪の玉が ならぶ
      for (const [cx, cz, R] of l.plaza || []) { g.fillStyle = '#5c566c'; g.beginPath(); g.arc(X(cx), Z(cz), (R + 0.3) * k, 0, 7); g.fill(); for (let q = 0; q < R - 0.3; q += 0.95) { const m = Math.max(1, Math.round((q + 0.5) * 6.283 / 1.2)); for (let i = 0; i < m; i++) { const a = i / m * 6.283 + q, b = a + 6.283 / m - 0.05 / (q + 0.6); g.fillStyle = q > R - 1.4 ? c.ring[i % 2] : c.stone[r() * 4 | 0]; g.beginPath(); g.arc(X(cx), Z(cz), Math.min(R, q + 0.88) * k, a, b); g.arc(X(cx), Z(cz), q * k + 1, b, a, true); g.fill(); } } }
      c.draw?.(g, X, Z, k, r);
      const d = g.getImageData(0, 0, n, n), a = d.data; for (let j = 0; j < n; j++) { const gj = Math.min(N - 2, (j / k * q4) | 0); for (let i = 0; i < n; i++) { const gi = Math.min(N - 2, (i / k * q4) | 0), o = gj * N + gi, h = H[o], sl = Math.hypot(H[o + 1] - h, H[o + N] - h) * q4, x = X0 + i / k, z = Z0 + j / k, p = (j * n + i) * 4; if (h < -2.5) continue;
        const wob = 0.5 * Math.sin(x * 2.1 + z * 0.7) + 0.5 * Math.sin(z * 2.9 - x), t = clamp((sl - 0.95 + wob * 0.12) / 0.28); let low = 0; if (h < 1.1) { const e = coast(l, x, z) + 0.9 * Math.sin(x * 0.7) * Math.cos(z * 0.6); low = clamp((7.6 - e) / 1.6); const w = clamp((0.8 - e) / 1.5); for (let s = 0; s < 3; s++) a[p + s] = lerp(lerp(a[p + s], c.sand[s], low), c.wet[s], w); }
        if (t > 0) { const v = h * 1.35 + wob * 0.35 + 0.3 * Math.sin(x * 0.8), b = c.rock[((v | 0) % 3 + 3) % 3], s = 0.90 + 0.16 * (v - Math.floor(v)) + 0.05 * Math.sin(i * 0.9) * Math.sin(j * 0.23 + i * 0.05); for (let m = 0; m < 3; m++) a[p + m] = lerp(a[p + m], b[m] * s, t); } } } g.putImageData(d, 0, 0);
      for (const [, x, z, , s] of l.build) { const R = Math.max(...s.map(([u, v, m]) => Math.hypot(u, v) + m)) + 1.5, e = g.createRadialGradient(X(x), Z(z), R * 0.3 * k, X(x), Z(z), R * k); e.addColorStop(0, '#2a204a66'); e.addColorStop(1, '#2a204a00'); g.fillStyle = e; g.fillRect(X(x) - R * k, Z(z) - R * k, 2 * R * k, 2 * R * k); }
    });
    this.art = tex.image; const S = 0.72, M = Math.round(W / S), geo = new THREE.PlaneGeometry(W, W, M, M).rotateX(-Math.PI / 2).translate(0, 0, Z0 + W / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, this.Y(p.getX(i), p.getZ(i)) - (Math.abs(p.getX(i)) < 2.4 && p.getZ(i) > PIER.z0 - 1 ? 0.35 : 0)); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, placed(groundDetail(toonMaterial({ map: tex })), l.x)); o.receiveShadow = true; this.g.add(o);
  }
  build() {
    const { l } = this, a = this.w.a; this.at = {}; for (const [id, x, z, r] of l.build) { const o = this.put(id, x, z, r, this.Y(x, z) - 0.1); (this.at[id] ??= []).push(o); } const by = {}; for (const [id, x, z, r, , s] of l.props || []) (by[id] ??= []).push([x, z, r, s || 1]); for (const [id, v] of Object.entries(by)) { this.many(this.geo(id), v, 1.8); const e = this.p[l.part.slice(0, 2) + 'l_' + id]; if (e) this.many(e, v, 0, this.lit); } this.props = by;
    if (a.pier) { const z = (PIER.z0 + PIER.z1) / 2, k = new THREE.Box3().setFromBufferAttribute(a.pier.attributes.position), o = this.mesh(a.pier); o.scale.z = (PIER.z1 - PIER.z0 + 0.6) / (k.max.z - k.min.z); o.position.set(0, DECK, z); this.g.add(o); } if (a.boat) { const o = this.boat = this.mesh(a.boat); o.position.set(2.5, SEA - 0.05, PIER.z1 - 3); o.rotation.y = Math.PI; this.g.add(o); }
    const rock = l.look.boulder ? tinted(a.boulder, l.look.boulder, l.id + 'b') : a.boulder; if (rock) { const r = rng(9), v = (l.rocks || []).map(([x, z, s]) => [x, z, x, s, this.Y(x, z) - 0.5 * s]); for (const t of l.steps || []) for (let x = -44; x < 44; x += 2.6 + r() * 3) { const z = t.z(x) + 0.5 + r() * 0.5; if (coast(l, x, z) > 3 && Math.abs(x - t.gate) > t.w + 1.4) { const s = 0.34 + r() * 0.34; v.push([x, z, r() * 6, s, this.Y(x, z + 0.9) - 0.35 * s]); } } this.many(rock, v, 2); }
  }
  plants() {
    const { l } = this, a = this.w.a, c = l.look, r = rng(17 + l.x), full = solidsOf(l); this.many(this.geo('tree'), l.trees.map(([x, z, s]) => [x, z, l.look.lean ? (x % 3) * 0.2 : x * 2, s]));
    const near = (x, z, w) => l.ways.some(([p, q]) => p.some((b, i) => { if (!i) return false; const e = p[i - 1], u = b[0] - e[0], v = b[1] - e[1], t = clamp(((x - e[0]) * u + (z - e[1]) * v) / (u * u + v * v)); return Math.hypot(x - e[0] - u * t, z - e[1] - v * t) < q / 2 + w; }));
    const spot = (n, e = 9) => { const v = []; for (let i = 0; i < 14000 && v.length < n; i++) { const x = (r() - 0.5) * 92, z = -50 + r() * 92; if (coast(l, x, z) < e || (l.brooks && brook(l, x, z) < 2.4) || near(x, z, 0.5) || (l.plaza || []).some(([q, w, R]) => Math.hypot(x - q, z - w) < R + 0.6) || full.some(([q, w, R]) => Math.hypot(x - q, z - w) < R + 0.4) || (l.steps || []).some((t) => Math.abs(z - t.z(x)) < 1.5)) continue; v.push([x, z, r() * 6.3, 0.8 + r() * 0.7]); } return v; };
    const t = (n) => (a[n] && c.tint ? tinted(a[n], c.tint, l.id + n) : a[n]), put = (n, q, line, e) => this.many(t(n), spot(q, e), line); const f = { grass: 560, rock: 24, bush: 16, flower_r: 50, flower_w: 70, ...c.plants }; put('grass', f.grass, 0); put('rock', f.rock, 1.6, 4); put('bush', f.bush, 1.8); put('flower_r', f.flower_r, 0); put('flower_w', f.flower_w, 0); this.spot = spot;
  }
  resolve(p, r = 0.36) { resolve(p, r); for (const q of this.w.rounds) if (Math.abs(q.x - this.l.x) < 200) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), w = q.r + r; if (d < w) { p.x = q.x + (dx / d || 0) * w; p.z = q.z + (dz / d || 1) * w; } } return p; }
  mood() { return this.l.look.mood; }
  paint() {
    const { l } = this, c = l.look, k = 8, n = 130, o = this.map; o.width = o.height = n * k; const g = o.getContext('2d'), X = (v) => (v + n / 2) * k, css = (h) => '#' + h.toString(16).padStart(6, '0'); g.fillStyle = css(c.sea[1]); g.fillRect(0, 0, o.width, o.height); g.strokeStyle = css(c.sea[2]) + '99'; g.lineWidth = 5; for (let i = 0; i < 52; i++) { const x = (i * 197) % (n * k), y = (i * 331) % (n * k); g.beginPath(); g.arc(x, y, 20, 3.6, 5.8); g.stroke(); }
    const shore = (m) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.2832; let d = 20; while (coast(l, Math.cos(a) * d, Math.sin(a) * d) > m && d < 70) d += 0.4; g.lineTo(X(Math.cos(a) * d), X(Math.sin(a) * d)); } g.closePath(); }; for (const [m, col] of [[-1.5, css(c.sea[2])], [0, '#2a1626'], [1, `rgb(${c.sand})`]]) { g.fillStyle = col; shore(m); g.fill(); }
    g.save(); shore(4.5); g.clip(); g.fillStyle = c.grass[0]; g.fillRect(0, 0, o.width, o.height); const sh = ['#ffffff26', '#ffffff30'], rk = `rgb(${c.rock[1]})`; (l.steps || []).forEach((t, i) => { const top = (off) => { g.beginPath(); for (let x = -60; x <= 60; x += 2) g.lineTo(X(x), X(t.z(x) + off)); }; top(0); g.lineTo(X(60), 0); g.lineTo(X(-60), 0); g.closePath(); g.fillStyle = sh[i % 2]; g.fill(); top(0.5); g.lineWidth = 15; g.strokeStyle = '#2a1626'; g.stroke(); top(0.5); g.lineWidth = 9; g.strokeStyle = rk; g.stroke(); });
    for (const s of l.brooks || []) for (const [w, col] of [[3.2, '#2a1626'], [2.2, c.flow || '#4fb4e4']]) { g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); for (const [x, z] of s) g.lineTo(X(x), X(z)); g.stroke(); } for (const [x, z, R] of l.pits || []) { g.fillStyle = c.pit || '#4fb4e4'; g.strokeStyle = '#2a1626'; g.lineWidth = 6; g.beginPath(); g.arc(X(x), X(z), R * k, 0, 7); g.fill(); g.stroke(); } g.restore();
    g.lineCap = g.lineJoin = 'round'; for (const e of [1.3, 0]) for (const [p, w] of l.ways) { g.lineWidth = (w + e) * k; g.strokeStyle = e ? c.way[0] : c.way[1]; g.beginPath(); for (const [x, z] of p) g.lineTo(X(x), X(z)); g.stroke(); } g.lineWidth = 3 * k; g.strokeStyle = '#8a5a34'; g.beginPath(); g.moveTo(X(0), X(44)); g.lineTo(X(0), X(57)); g.stroke();
    g.strokeStyle = '#2a1626'; g.lineWidth = 6; for (const [x, z, R] of l.plaza || []) { g.fillStyle = c.stone[0]; g.beginPath(); g.arc(X(x), X(z), R * 0.85 * k, 0, 7); g.fill(); g.stroke(); g.strokeStyle = c.ring[0]; g.beginPath(); g.arc(X(x), X(z), R * 0.55 * k, 0, 7); g.stroke(); g.strokeStyle = '#2a1626'; }
    for (const [x, z, s] of l.trees) { g.fillStyle = c.leaf || '#3f9f58'; g.lineWidth = 5; g.beginPath(); g.arc(X(x), X(z), 11 * s, 0, 7); g.fill(); g.stroke(); } for (const [id, x, z, , s] of l.build) { const R = Math.max(...s.map(([u, v, m]) => Math.hypot(u, v) + m * 0.8)); g.fillStyle = c.roof?.[id] || '#e2573f'; g.lineWidth = 6; g.beginPath(); g.arc(X(x), X(z), R * k, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffff40'; g.beginPath(); g.arc(X(x) - R * 2.4, X(z) - R * 2.4, R * k * 0.4, 0, 7); g.fill(); }
    g.textAlign = 'center'; for (const [t, x, z] of l.names || []) { g.font = '900 27px Mawari, sans-serif'; g.lineWidth = 8; g.strokeStyle = '#2a1626'; g.strokeText(t, X(x), X(z)); g.fillStyle = '#fff6da'; g.fillText(t, X(x), X(z)); }
  }
  // p=見ている所（島の外にいる時は null で、とめる）
  update(dt, p, cam) {
    this.g.visible = !!p; if (!p) return; const t = this.t += dt; this.uT.value = t; const x = cam.position.x - this.l.x, { z } = cam.position; this.wu.uC.value.set(x, 0, z); this.dome.position.set(x, 0, z);
    if (this.boat) { this.boat.position.y = SEA - 0.05 + 0.06 * Math.sin(t * 0.9); this.boat.rotation.z = 0.02 * Math.sin(t * 0.7); } for (const f of this.tick) f(dt, t, p.x - this.l.x, p.z);
  }
}
import { solids as solidsOf } from './sea.js';
export { people };
