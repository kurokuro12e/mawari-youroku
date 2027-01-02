// 章ごとにわたる島の見た目。はじめて船でわたる時に作る。場所と決まりは sea.js と lands/*.js、島ごとの動く物は seamove.js
import * as THREE from 'three';
import { BOX, DECK, PIER, SEA, SOFT, brook, coast, core, grown, land, lift, people, resolve, seaY, wayDist } from './sea.js';
import { Scatter } from './scatter.js';
import { MOVES } from './seamove.js';
import { groundDetail } from './detail.js';
import { addOutline, seeThrough, toonMaterial } from './toon.js';
import { place, treeAt } from './mapart.js';

export const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, lerp = (a, b, t) => a + (b - a) * t;
const MAPK = 6;                                                       // 地図の細かさ（1mあたり。minimap.js と同じ）
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rgb = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); }, clamp = (v) => Math.min(1, Math.max(0, v));
// もとの部品の色相を ずらす（雪の草、星の草など）。keep より暗い緑だけ
const dyed = new Map();
export function tinted(geo, f, key) { const k = key + geo.uuid; if (dyed.has(k)) return dyed.get(k); const g = geo.clone(), a = g.attributes.color.clone(), c = new THREE.Color(); for (let i = 0; i < a.count; i++) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)); f(c, g.attributes.position.getY(i)); a.setXYZ(i, c.r, c.g, c.b); } g.setAttribute('color', a); dyed.set(k, g); return g; }

// むすび扉。輪の中で 光のうずが まわる。parts=sea_door.glb
export function knotDoor(parts, glow) {
  if (!parts?.dr_door) return null; const g = new THREE.Group(), m = toonMaterial({ vertexColors: true }), o = new THREE.Mesh(parts.dr_door, m), c = parts.dr_door.attributes.color; o.castShadow = o.receiveShadow = true; addOutline(o, 2, (i) => c.getW(i)); const T = { value: 0 };
  const pane = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.ShaderMaterial({ uniforms: { uT: T }, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vU; uniform float uT; void main() { float r = length(vU), a = atan(vU.y, vU.x), s = sin(a * 3.0 + r * 7.0 - uT * 1.6), q = sin(a * 5.0 - r * 11.0 + uT * 1.1); vec3 c = mix(vec3(0.30, 0.24, 0.72), vec3(0.42, 0.82, 0.98), smoothstep(-0.9, 0.9, s + q * 0.35)); c = mix(vec3(1.0, 0.98, 0.86), c, smoothstep(0.02, 0.55, r + 0.05 * sin(uT * 2.0))); c += 0.35 * smoothstep(0.86, 1.0, r); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` })); pane.position.set(0, 2.35, 0); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0x9ad8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.45 })); h.scale.setScalar(6.5); h.position.set(0, 2.35, 0.3); g.add(o, pane, h); g.turn = (t) => { T.value = t; h.material.opacity = 0.36 + 0.10 * Math.sin(t * 2.1); }; g.clear = (c) => { const x = c.x - g.position.x - (g.parent?.position.x || 0), z = c.z - g.position.z; return Math.hypot(x, z) > 11 || x * Math.sin(g.rotation.y) + z * Math.cos(g.rotation.y) > 0.5; }; return g;      // カメラが扉のうしろへ回ったら、前が見えるように消す
}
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
float core(vec2 p) { float u = p.x / ${l.size[0].toFixed(1)}, v = (p.y + 1.0) / ${l.size[1].toFixed(1)}, t = atan(v, u); return (1.0 + ${l.wave[0].toFixed(3)} * sin(3.0 * t + ${l.wave[1].toFixed(2)}) + ${l.wave[2].toFixed(3)} * sin(5.0 * t + ${l.wave[3].toFixed(2)}) + 0.014 * sin(9.0 * t) - length(vec2(u, v))) * ${l.size[0].toFixed(1)}; }
float lobe(vec2 p, vec4 q, float i) { vec2 a = (p - q.xy) / q.zw; float t = atan(a.y, a.x); return (1.0 + 0.06 * sin(3.0 * t + i * 2.1) + 0.035 * sin(5.0 * t + i) - length(a)) * min(q.z, q.w); }
float join(float e, float d) { float h = max(${SOFT.toFixed(1)} - abs(e - d), 0.0) / ${SOFT.toFixed(1)}; return max(e, d) + h * h * ${(SOFT * 0.25).toFixed(2)}; }
float coast(vec2 p) { float e = core(p); ${(l.lobes || []).map((q, i) => `e = join(e, lobe(p, vec4(${q.map((v) => v.toFixed(1)).join(', ')}), ${i}.0));`).join(' ')} return e; }
void main() { vec2 p = vP.xz; float w = ns(vec2(p.x * 0.30 + uT * 0.10, p.y * 0.9 + uT * 0.22)) * 0.6 + ns(vec2(p.x * 0.9 - uT * 0.3, p.y * 2.4 + uT * 0.16)) * 0.4, e = coast(p), far = length(p - uC.xz), n = ns(p * 0.5);
  vec3 c = mix(uDeep, uSea, w); c = mix(c, uShoal, smoothstep(-11.0, -1.0, e + n * 2.0) * 0.72); c += uShoal * 0.5 * smoothstep(0.72, 0.80, w); float f = e + 4.2 + 0.9 * sin(uT * 0.8 + n * 5.0); c = mix(c, vec3(1.0) * ${(l.look.foam ?? 0.97).toFixed(2)}, (smoothstep(0.55, 0.0, abs(f)) * 0.75 + smoothstep(-1.1, 0.6, f - 1.6) * 0.45) * (0.6 + 0.4 * ns(p * 2.2 + uT * 0.3)));
  gl_FragColor = vec4(mix(c, uFog, smoothstep(90.0, 226.0, far)), 1.0);
  #include <colorspace_fragment>
}`;
// 溶岩。くらい かたまりの すきまが、明るく 光って 流れる（湖・川・たまりで ともに使う）
const LAVA = (fog) => `varying vec3 vP; uniform float uT; uniform vec3 uC, uDeep, uSea, uShoal, uFog; ${NOISE}
void main() { vec2 p = vP.xz; float a = fb(p * 0.13 + vec2(uT * 0.035, uT * 0.02)), b = fb(p * 0.34 + a * 2.6 - vec2(uT * 0.06, uT * 0.015)), d = fb(p * 1.3 + b * 2.0), v = abs(b - 0.46) * 2.0 + (d - 0.5) * 0.20, hot = smoothstep(0.22, 0.0, v), warm = smoothstep(0.50, 0.06, v);
  vec3 c = mix(uDeep * (0.75 + 0.6 * d), uSea, warm); c = mix(c, uShoal, hot); c += uSea * 0.18 * (0.5 + 0.5 * sin(uT * 0.9 + a * 12.0)); c = pow(c, vec3(1.55)) * 1.12; float far = length(p - uC.xz);
  gl_FragColor = vec4(${fog ? 'mix(c, uFog, smoothstep(80.0, 226.0, far))' : 'c * 1.06'}, 1.0);
  #include <colorspace_fragment>
}`;
// 遠くをかこむ山並み。ここだけは海ではなく、山の中だと わかるように
function ridges(f, seed) {
  const N = f.mesa ? 420 : 220, M = f.mesa ? 22 : 12, r = rng(seed), ph = [...Array(8)].map(() => r() * 6.28), pos = [], col = [], ix = [], c = new THREE.Color(), lo = new THREE.Color(f.lo), hi = new THREE.Color(f.hi), top = new THREE.Color(f.top), n = (a) => 0.5 + 0.22 * Math.sin(a * 3 + ph[0]) + 0.17 * Math.sin(a * 7 + ph[1]) + 0.13 * Math.sin(a * 13 + ph[2]) + 0.09 * Math.sin(a * 23 + ph[3]) + 0.05 * Math.sin(a * 41 + ph[4]);
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, u = j / M, R = 118 + 62 * u + 6 * Math.sin(a * 5 + ph[5]) * (1 - u), q = f.peak, da = q ? Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)) / q.w : 9, k = Math.max(0, 1 - Math.abs(da)); let h = f.tall * (0.35 + 0.8 * n(a)) * Math.pow(u, 1.25) * (1 + 0.16 * Math.sin(a * 34 + u * 9 + ph[6]) * (1 - u) + 0.10 * Math.sin(a * 61 - u * 14)); if (q) h = Math.max(h, q.h * Math.pow(u, 1.15) * Math.min(1, Math.pow(k, 1.1) * 1.32) * (1 + 0.07 * Math.sin(a * 50 + u * 6))); if (f.mesa) { const w = n(a), e = Math.min(1, Math.max(0, (w - 0.46) * 14)), b = Math.min(1, Math.max(0, (w - 0.60) * 16)), lift = Math.min(1, Math.max(0, (u - 0.30) / 0.16)); h = f.tall * (0.10 + 0.05 * Math.sin(a * 9) + lift * (0.50 * e + 0.55 * b)); }
    pos.push(Math.sin(a) * R, h - 4, Math.cos(a) * R); const t = f.mesa ? 0.18 + 0.5 * ((Math.floor(h / 3.1) * 0.37) % 1) + 0.14 * u : Math.min(1, h / (f.tall * 1.1)), s = 0.9 + 0.16 * Math.sin(a * 47 + u * 11 + ph[7]); c.copy(lo).lerp(hi, Math.min(1, t * 1.5)).lerp(top, Math.max(0, (t - (f.snow ?? 0.62)) * 3.2) > 1 ? 1 : Math.max(0, (t - (f.snow ?? 0.62)) * 3.2)); col.push(c.r * s, c.g * s, c.b * s); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// 雲の海。もこもこした 雲の頭に、うえからの光と かげ
const CLOUD = `varying vec3 vP; uniform float uT; uniform vec3 uC, uDeep, uSea, uShoal, uFog; ${NOISE}
void main() { vec2 p = vP.xz; vec2 q = p * 0.045 + vec2(uT * 0.012, uT * 0.005); float a = fb(q), b = fb(q * 2.3 + a * 1.8 + vec2(-uT * 0.01, 0.0)), h = a * 0.62 + b * 0.38, e = fb((p + vec2(-2.4, -2.0)) * 0.045 + vec2(uT * 0.012, uT * 0.005)) * 0.62 + fb(((p + vec2(-2.4, -2.0)) * 0.045 + vec2(uT * 0.012, uT * 0.005)) * 2.3 + a * 1.8 + vec2(-uT * 0.01, 0.0)) * 0.38, s = clamp((h - e) * 7.0 + 0.5, 0.0, 1.0);
  vec3 c = mix(uDeep, uSea, smoothstep(0.30, 0.56, h)); c = mix(c, uShoal, smoothstep(0.44, 0.66, h) * (0.35 + 0.65 * s)); float far = length(p - uC.xz);
  gl_FragColor = vec4(mix(c, uFog, smoothstep(70.0, 224.0, far)), 1.0);
  #include <colorspace_fragment>
}`;
const LIQUID = { lava: LAVA(true), cloud: CLOUD };
export class Sea {
  constructor(world, l, parts) {
    this.w = world; this.l = l; this.p = parts; this.t = 0; this.Y = (x, z) => seaY(l.x + x, z); this.uT = { value: 0 }; this.tick = []; const g = this.g = new THREE.Group(), k = l.look; g.position.x = l.x; g.visible = false; world.scene.add(g);
    this.m = toonMaterial({ vertexColors: true }); this.lit = new THREE.MeshBasicMaterial({ color: k.lamp ?? 0xffe2a0, vertexColors: true, fog: false });
    this.glow = canvas(128, 128, (q) => { const o = q.createRadialGradient(64, 64, 2, 64, 64, 64); o.addColorStop(0, '#ffffffc0'); o.addColorStop(0.4, '#ffffff44'); o.addColorStop(1, '#ffffff00'); q.fillStyle = o; q.fillRect(0, 0, 128, 128); });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(240, 40, 24), new THREE.ShaderMaterial({ uniforms: this.su = { uT: this.uT, uTop: { value: rgb(k.sky[0]) }, uLow: { value: rgb(k.sky[1]) }, uC1: { value: rgb(k.sky[2]) }, uC2: { value: rgb(k.sky[3]) }, uSun: { value: rgb(k.sun) }, uN: { value: k.cloud }, uDrift: { value: k.drift }, uStar: { value: k.star || 0 }, uAur: { value: k.aurora || 0 } }, vertexShader: V(l.x), fragmentShader: SKY, side: THREE.BackSide, depthWrite: false })); this.dome.renderOrder = -9; g.add(this.dome);
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(232, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.wu = { uT: this.uT, uC: { value: new THREE.Vector3() }, uDeep: { value: rgb(k.sea[0]) }, uSea: { value: rgb(k.sea[1]) }, uShoal: { value: rgb(k.sea[2]) }, uFog: { value: rgb(k.mood.fog) } }, vertexShader: V(l.x), fragmentShader: LIQUID[k.water] || WATER(l) })); this.sea.position.y = SEA; g.add(this.sea);
    if (k.far) { const o = new THREE.Mesh(ridges(k.far, 7 - l.x), new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.frustumCulled = false; this.ridge = o; o.scale.set(1.42, 1.25, 1.42); g.add(o); }
    this.sets = []; this.leaf = seeThrough(toonMaterial({ vertexColors: true }));
    this.land(); if (k.water === 'cloud') this.bank(); if (k.water === 'lava') this.lava(); this.build(); this.plants(); this.map = document.createElement('canvas'); this.paint(); MOVES[l.id]?.(this);
  }
  mesh(geo, m = this.m, line = 2) { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; const c = geo.attributes.color; if (line) addOutline(o, line, (i) => c.getW(i)); return o; }
  geo(id) { return this.p[this.l.part + id]; }
  put(id, x, z, rot = 0, y = this.Y(x, z), s = 1) { const geo = this.geo(id), o = geo ? this.mesh(geo) : new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2).translate(0, 1, 0), this.m), e = this.p[this.l.part.slice(0, 2) + 'l_' + id]; o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(s); if (e) o.add(new THREE.Mesh(e, this.lit)); this.g.add(o); return o; }
  many(geo, list, line = 1.8, mat = this.m) { if (!geo || !list.length) return null; const o = new THREE.InstancedMesh(geo, mat, list.length), k = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); list.forEach(([x, z, a, s, y], i) => o.setMatrixAt(i, k.compose(new THREE.Vector3(x, y ?? this.Y(x, z), z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s)))); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = !!line; const c = geo.attributes.color; if (line) addOutline(o, line, (i) => c.getW(i)); this.g.add(o); return o; }
  halo(x, y, z, s, c, k) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: k })); o.position.set(x, y, z); o.scale.setScalar(s); this.g.add(o); return o; }
  // 地面。高さと かたむきから、がけは 岩の しま、ゆるい所は草、ひくい所は砂に 塗りわける
  land() {
    const { l } = this, b = BOX, near = { x0: -59, z0: -60, w: 118, h: 118, k: 15 }, far = { x0: b.x0, z0: b.z0, w: b.x1 - b.x0, h: b.z1 - b.z0, k: 6 }, soil = (tex) => placed(groundDetail(toonMaterial({ map: tex }), false, !!l.look.strata), l.x);
    this.sheet(near, 4, 0.72, 29.5, soil(this.soil(near, 4))); if (l.lobes) this.sheet(far, 2, 1.6, 40, soil(this.soil(far, 2)), near);
  }
  // 地面の形。四角い かたまりに分けて、画面の外と 水の底は 描かない。inner=この中は 別の細かい地面がある
  sheet(a, q, step, size, m, inner) {
    const nx = Math.round(a.w / step), nz = Math.round(a.h / step), sx = a.w / nx, sz = a.h / nz, W = nx + 1, H = new Float32Array(W * (nz + 1)), y0 = (x, z) => this.Y(x, z) - (Math.abs(x) < 2.4 && z > PIER.z0 - 1 ? 0.35 : 0) - (inner ? 0.05 : 0); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * W + i] = y0(a.x0 + i * sx, a.z0 + j * sz) - (this.l.lobes && !inner && (!i || !j || i === nx || j === nz) ? 0.4 : 0);
    const per = Math.max(1, Math.round(size / step)); for (let cj = 0; cj < nz; cj += per) for (let ci = 0; ci < nx; ci += per) {
      const at = new Map(), pos = [], nor = [], uv = [], ix = [], v = (i, j) => { const k = j * W + i; if (!at.has(k)) { at.set(k, at.size); const x = a.x0 + i * sx, z = a.z0 + j * sz, h = H[k], dx = (H[i < nx ? k + 1 : k] - H[i ? k - 1 : k]) / (sx * (i && i < nx ? 2 : 1)), dz = (H[j < nz ? k + W : k] - H[j ? k - W : k]) / (sz * (j && j < nz ? 2 : 1)), n = Math.hypot(dx, 1, dz); pos.push(x, h, z); nor.push(-dx / n, 1 / n, -dz / n); uv.push(i / nx, 1 - j / nz); } return at.get(k); };
      for (let j = cj; j < Math.min(nz, cj + per); j++) for (let i = ci; i < Math.min(nx, ci + per); i++) { const k = j * W + i; if (Math.max(H[k], H[k + 1], H[k + W], H[k + W + 1]) < SEA - 0.5) continue; if (inner) { const x = a.x0 + i * sx, z = a.z0 + j * sz; const q = 2.5; if (x > inner.x0 + q && x + sx < inner.x0 + inner.w - q && z > inner.z0 + q && z + sz < inner.z0 + inner.h - q) continue; } const p = v(i, j), r = v(i + 1, j), t = v(i, j + 1), u = v(i + 1, j + 1); ix.push(p, t, r, r, t, u); }
      if (!ix.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const o = new THREE.Mesh(g, m); o.receiveShadow = true; this.g.add(o);
    }
  }
  // 地面の絵。a=うつす範囲と 1mあたりの画素、q4=高さを しらべる細かさ
  soil({ x0: X0, z0: Z0, w: W, h: D, k }, q4) {
    const { l } = this, n = W * k, nz = D * k, X = (v) => (v - X0) * k, Z = (v) => (v - Z0) * k, r = rng(41 + l.x), c = l.look, N = W * q4 + 2, M = D * q4 + 2, H = new Float32Array(N * M); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) H[j * N + i] = land(l, X0 + i / q4, Z0 + j / q4);
    return canvas(n, nz, (g) => {
      g.fillStyle = c.grass[0]; g.fillRect(0, 0, n, nz); { const q = rng(43 + l.x); for (let i = 0; i < 3800; i++) { const x = BOX.x0 + q() * 236, z = BOX.z0 + q() * 196, a = (1.2 + q() * 2.8) * k, b = (0.8 + q() * 2) * k, t = q() * 3; if (x < X0 - 4 || x > X0 + W + 4 || z < Z0 - 4 || z > Z0 + D + 4) continue; g.fillStyle = c.grass[1 + i % 3]; g.beginPath(); g.ellipse(X(x), Z(z), a, b, t, 0, 7); g.fill(); } }
      const way = (p, w) => { for (const [v, col] of [[w + 0.5, c.way[0]], [w, c.way[1]], [w * 0.55, c.way[2]]]) { g.lineWidth = v * k; g.strokeStyle = col; g.beginPath(); p.forEach(([x, z], i) => (i ? g.quadraticCurveTo(X(p[i - 1][0]), Z(p[i - 1][1]), X((p[i - 1][0] + x) / 2), Z((p[i - 1][1] + z) / 2)) : g.moveTo(X(x), Z(z)))); g.lineTo(X(p.at(-1)[0]), Z(p.at(-1)[1])); g.stroke(); } }; g.lineCap = g.lineJoin = 'round'; for (const [p, w] of [...l.ways].reverse()) way(p, w);
      for (const s of l.brooks || []) for (const [w, col] of [[4.4, c.bank?.[0] || '#b9a884'], [3.2, c.bank?.[1] || '#7d8a8a']]) { g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); for (const [x, z] of s) g.lineTo(X(x), Z(z)); g.stroke(); }
      for (const [x, z, R] of l.pools || []) for (const [q, col] of [[R + 2.6, `rgb(${c.sand})`], [R + 0.6, `rgb(${c.wet})`]]) { g.fillStyle = col; g.beginPath(); g.arc(X(x), Z(z), q * k, 0, 7); g.fill(); }
      if (l.wide?.lake) this.frozen(g, X, Z, k, l.wide.lake);
      // まるい石だたみ。輪の玉が ならぶ
      if (k > 10) for (const [cx, cz, R] of l.plaza || []) { g.fillStyle = '#5c566c'; g.beginPath(); g.arc(X(cx), Z(cz), (R + 0.3) * k, 0, 7); g.fill(); for (let q = 0; q < R - 0.3; q += 0.95) { const m = Math.max(1, Math.round((q + 0.5) * 6.283 / 1.2)); for (let i = 0; i < m; i++) { const a = i / m * 6.283 + q, b = a + 6.283 / m - 0.05 / (q + 0.6); g.fillStyle = q > R - 1.4 ? c.ring[i % 2] : c.stone[r() * 4 | 0]; g.beginPath(); g.arc(X(cx), Z(cz), Math.min(R, q + 0.88) * k, a, b); g.arc(X(cx), Z(cz), q * k + 1, b, a, true); g.fill(); } } }
      if (k > 10) c.draw?.(g, X, Z, k, r); else c.wild?.(g, X, Z, k, r);
      const d = g.getImageData(0, 0, n, nz), a = d.data; for (let j = 0; j < nz; j++) { const gj = Math.min(M - 2, (j / k * q4) | 0); for (let i = 0; i < n; i++) { const gi = Math.min(N - 2, (i / k * q4) | 0), o = gj * N + gi, h = H[o]; if (h < -2.5) continue; const sl = Math.hypot(H[o + 1] - h, H[o + N] - h) * q4, x = X0 + i / k, z = Z0 + j / k, p = (j * n + i) * 4;
        const wob = 0.5 * Math.sin(x * 2.1 + z * 0.7) + 0.5 * Math.sin(z * 2.9 - x), t = clamp((sl - 0.95 + wob * 0.12) / 0.28); let low = 0; if (h < 1.7) { const e = coast(l, x, z) + 0.9 * Math.sin(x * 0.7) * Math.cos(z * 0.6); low = clamp((7.6 - e) / 1.6) * clamp((1.7 - h + wob * 0.15) / 0.8); const w = clamp((0.8 - e) / 1.5); if (low || w) for (let s = 0; s < 3; s++) a[p + s] = lerp(lerp(a[p + s], c.sand[s], low), c.wet[s], w); }
        if (t > 0) { const v = h * 1.35 + wob * 0.35 + 0.3 * Math.sin(x * 0.8), b = c.rock[((v | 0) % 3 + 3) % 3], s = 0.90 + 0.16 * (v - Math.floor(v)) + 0.05 * Math.sin(x * 13.5) * Math.sin(z * 3.45 + x * 0.75); for (let m = 0; m < 3; m++) a[p + m] = lerp(a[p + m], b[m] * s, t); } } } g.putImageData(d, 0, 0);
      for (const [, x, z, , s] of l.build) { const R = Math.max(...s.map(([u, v, m]) => Math.hypot(u, v) + m)) + 1.5, e = g.createRadialGradient(X(x), Z(z), R * 0.3 * k, X(x), Z(z), R * k); e.addColorStop(0, '#2a204a66'); e.addColorStop(1, '#2a204a00'); g.fillStyle = e; g.fillRect(X(x) - R * k, Z(z) - R * k, 2 * R * k, 2 * R * k); }
    });
  }
  // こおった湖
  frozen(g, X, Z, k, [x, z, R]) { const r = rng(5), cx = X(x), cz = Z(z); g.save(); for (const [q, c] of [[1.08, '#c4d6f2'], [1, '#86bdea'], [0.9, '#a0d4f4'], [0.66, '#bde6fa']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.283, w = R * k * q * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7)); g.lineTo(cx + Math.cos(a) * w * 1.25, cz + Math.sin(a) * w * 0.9); } g.fill(); } g.strokeStyle = '#ffffffb8'; g.lineCap = 'round'; for (let i = 0; i < 34; i++) { let a = r() * 6.283, u = cx + Math.cos(a) * R * k * r(), v = cz + Math.sin(a) * R * k * 0.75 * r(); g.lineWidth = k * (0.10 + r() * 0.12); g.beginPath(); g.moveTo(u, v); for (let j = 0; j < 5; j++) { a += (r() - 0.5) * 1.1; u += Math.cos(a) * k * 1.3; v += Math.sin(a) * k * 1.3; g.lineTo(u, v); } g.stroke(); } g.restore(); }
  // たくさんの同じ部品。近くは そのままの形、遠くは かんたんな形（tools/lods.mjs）。list=[x, z, 向き, 大きさ, 高さ]
  strew(id, geo, list, { line = 1.8, near = 27, mid = 66, far = 170, shadow = true, lods } = {}) {
    if (!geo || !list.length) return null; const items = list.map(([x, z, a, s, y]) => ({ x, z, y: y ?? this.Y(x, z), r: a, s })), m = id && this.geo(id + '_mid'), f = id && this.geo(id + '_far');
    const o = new Scatter(this.g, this.leaf, items, lods || [{ geo, far: near, line, shadow }, ...(m ? [{ geo: m, far: mid }] : []), { geo: f || m || geo, far }]); this.sets.push(o); return o;
  }
  // 少し動くか、向きが変わった時だけ、描く物を 選びなおす
  pick(cam, x, z) { const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, ax = -e[8] / l, az = -e[10] / l, a = Math.atan2(ax, az), o = this.seenAt, d = o && Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a)); if (o && Math.hypot(x - o.x, z - o.z) < 2 && Math.abs(d) < 0.12) return; this.seenAt = { x, z, a }; const half = e[9] > 0.6 ? 3.2 : Math.min(1.1, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + 0.16); for (const q of this.sets) q.update(x, z, ax, az, half); }
  // 岸をつつむ 雲のかたまり。まるい雲が、ゆっくり ふくらんだり しぼんだり
  bank() {
    const { l } = this, k = l.look, r = rng(77), n = l.lobes ? 260 : 150, geo = new THREE.SphereGeometry(1, 14, 10), m = new THREE.MeshToonMaterial({ color: k.sea[2], emissive: k.sea[0], emissiveIntensity: 0.25 }), o = new THREE.InstancedMesh(geo, m, n), q = new THREE.Matrix4(), id = new THREE.Quaternion(), at = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.1, far = r(), ox = l.lobes ? 0 : 0, oz = l.lobes ? -36 : 0; let d = 30; while (coast(l, ox + Math.cos(a) * d, oz + Math.sin(a) * d) > -2.5 - far * 9 && d < 170) d += 0.5; const x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d; if (Math.abs(x) < 7 && z > 30) continue; at.push([x, z, 1.9 + r() * 2.6, r() * 6]); } o.count = at.length; o.frustumCulled = false; this.g.add(o);
    this.tick.push((dt, t) => { at.forEach(([x, z, s, f], i) => { const u = 1 + 0.07 * Math.sin(t * 0.5 + f); o.setMatrixAt(i, q.compose(new THREE.Vector3(x + 0.6 * Math.sin(t * 0.11 + f), SEA - 0.5 + 0.2 * Math.sin(t * 0.3 + f), z), id, new THREE.Vector3(s * 1.5 * u, s * 0.62 * u, s * 1.2 * u))); }); o.instanceMatrix.needsUpdate = true; });
  }
  // 溶岩の川と たまり。地面に そって ながれ、がけでは 滝になる
  lava() {
    const { l } = this, m = this.flow = new THREE.ShaderMaterial({ uniforms: this.wu, vertexShader: V(l.x), fragmentShader: LAVA(false), side: THREE.DoubleSide }), W5 = [-1.75, -0.9, 0, 0.9, 1.75];
    for (const s of l.brooks || []) { const c = new THREE.CatmullRomCurve3(s.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.ceil(c.getLength() / 0.5), pos = [], ix = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), y = land(l, p.x, p.z) + 0.30; for (const w of W5) pos.push(p.x - t.z * w, y, p.z + t.x * w); if (i < n) for (let j = 0; j < 4; j++) { const a = i * 5 + j; ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ix); this.g.add(new THREE.Mesh(g, m)); }
    for (const [x, z, r, d] of l.pits || []) { const o = new THREE.Mesh(new THREE.CircleGeometry(r + 0.7, 40).rotateX(-Math.PI / 2), m); o.position.set(x, land(l, x, z) + d * 0.6, z); this.g.add(o); this.halo(x, o.position.y + 1.2, z, r * 4, 0xff7a2a, 0.35); }
    for (const [x, z] of l.bridges || []) { const b = this.geo('bridge'); if (b) { const o = this.mesh(b); o.position.set(x, this.Y(x, z) - 0.30, z); this.g.add(o); } }
  }
  build() {
    const { l } = this, a = this.w.a; this.at = {}; for (const [id, x, z, r] of l.build) { const o = this.put(id, x, z, r, this.Y(x, z) - 0.1); (this.at[id] ??= []).push(o); } const by = {}; for (const [id, x, z, r, , s] of l.props || []) (by[id] ??= []).push([x, z, r, s || 1]); for (const [id, v] of Object.entries(by)) { this.strew(id, this.geo(id), v, id === 'butte' || id === 'arch' || id === 'pillar' ? { near: 44, mid: 110, far: 260 } : {}); const e = this.p[l.part.slice(0, 2) + 'l_' + id]; if (e) this.many(e, v, 0, this.lit); } this.props = by;
    if (l.gate) this.knot(); else if (a.pier) { const z = (PIER.z0 + PIER.z1) / 2, k = new THREE.Box3().setFromBufferAttribute(a.pier.attributes.position), o = this.mesh(a.pier); o.scale.z = (PIER.z1 - PIER.z0 + 0.6) / (k.max.z - k.min.z); o.position.set(0, DECK, z); this.g.add(o); } if (a.boat && !l.gate) { const o = this.boat = this.mesh(a.boat); o.position.set(2.5, SEA - 0.05, PIER.z1 - 3); o.rotation.y = Math.PI; this.g.add(o); }
    const rock = l.look.boulder ? tinted(a.boulder, l.look.boulder, l.id + 'b') : a.boulder; if (rock) { const r = rng(9), v = [...(l.rocks || []), ...grown(l).rocks].map(([x, z, s]) => [x, z, x, s, this.Y(x, z) - 0.5 * s]); for (const t of l.steps || []) for (let x = -44; x < 44; x += 2.6 + r() * 3) { const z = t.z(x) + 0.5 + r() * 0.5; if (coast(l, x, z) > 3 && Math.abs(x - t.gate) > t.w + 1.4) { const s = 0.34 + r() * 0.34; v.push([x, z, r() * 6, s, this.Y(x, z + 0.9) - 0.35 * s]); } } this.strew(null, rock, v, { line: 2, near: 30, far: 120 }); }
    this.pools(); if (l.wide?.afloat) { const v = l.wide.afloat.map(([x, h, z, s]) => [x, z, x, s, h]), e = this.p[l.part.slice(0, 2) + 'l_float']; this.strew('float', this.geo('float'), v, { near: 46, mid: 120, far: 300, shadow: false }); if (e) this.many(e, v, 0, this.lit); }
  }
  // 水場。すんだ水に、空の色の さざなみ
  pools() {
    const { l } = this, k = l.look, m = this.pond = new THREE.ShaderMaterial({ uniforms: { uT: this.uT, uA: { value: rgb(k.pond?.[0] ?? 0x1f8fb0) }, uB: { value: rgb(k.pond?.[1] ?? 0x8fe8e0) } }, vertexShader: V(l.x), fragmentShader: `varying vec3 vP; varying vec2 vU; uniform float uT; uniform vec3 uA, uB; ${NOISE}
void main() { float d = length(vU - 0.5) * 2.0, n = ns(vP.xz * 0.9 + vec2(uT * 0.25, uT * 0.1)) * 0.6 + ns(vP.xz * 2.3 - uT * 0.2) * 0.4; vec3 c = mix(uA, uB, smoothstep(0.35, 1.0, d + n * 0.25 - 0.1) * 0.75); c += uB * 0.45 * smoothstep(0.70, 0.78, n); c = mix(c, vec3(1.0), smoothstep(0.05, 0.0, abs(d - 0.90 - 0.03 * sin(uT + n * 6.0))) * 0.7); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` });
    for (const [x, z, R] of l.pools || []) { const o = new THREE.Mesh(new THREE.CircleGeometry(R + 0.2, 40).rotateX(-Math.PI / 2), m); o.position.set(x, this.Y(x, z) + 0.72, z); this.g.add(o); }
  }
  // 着いた所。石の道の先に、帰りの「むすび扉」
  knot() {
    const { l } = this, k = l.look, s = k.slab || { way: k.stone }, n = 9, geo = new THREE.BoxGeometry(3.3, 0.5, (PIER.z1 - PIER.z0) / n - 0.06); for (let i = 0; i < n; i++) { const o = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: s.way[i % s.way.length] })); o.position.set(0, DECK - 0.27, PIER.z0 + (i + 0.5) * (PIER.z1 - PIER.z0) / n); o.receiveShadow = true; this.g.add(o); } const o = knotDoor(this.w.knot, this.glow); if (o) { o.position.set(0, DECK - 0.02, PIER.z1 + 0.9); o.rotation.y = Math.PI; this.g.add(o); this.tick.push((dt, t) => o.turn(t)); this.door = o; } const b = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.4, 1.6, 36), new THREE.MeshToonMaterial({ color: k.stone[1] })); b.position.set(0, DECK - 0.84, PIER.z1 + 1.0); b.receiveShadow = true; this.g.add(b);
  }
  plants() {
    const { l } = this, a = this.w.a, c = l.look, r = rng(17 + l.x), full = solidsOf(l), wood = grown(l).trees, turn = (x) => (l.look.lean ? (x % 3) * 0.2 : x * 2); const kinds = {}; for (const [x, z, s, k] of [...l.trees, ...wood]) (kinds[k || 'tree'] ??= []).push([x, z, turn(x), s]); for (const [k, v] of Object.entries(kinds)) this.strew(k, this.geo(k), v, { far: 210 });
    const t = (n) => (a[n] && c.tint ? tinted(a[n], c.tint, l.id + n) : a[n]), f = { grass: 560, rock: 24, bush: 16, flower_r: 50, flower_w: 70, ...c.plants };
    // 内側の草花と、外まわりの草花。外は ひろいので、群れを つくって生やす
    const open = (x, z, e) => coast(l, x, z) >= e && !(l.brooks && brook(l, x, z) < 2.4) && !(l.pools || []).some(([q, w, R]) => Math.hypot(x - q, z - w) < R + 1) && !(l.wide?.lake && Math.hypot((x - l.wide.lake[0]) / 1.25, (z - l.wide.lake[1]) / 0.9) < l.wide.lake[2] * 1.1) && wayDist(l, x, z) > 0.5 && !(l.plaza || []).some(([q, w, R]) => Math.hypot(x - q, z - w) < R + 0.6) && !full.some(([q, w, R]) => Math.abs(x - q) < R + 0.4 && Math.hypot(x - q, z - w) < R + 0.4) && !(l.steps || []).some((t) => Math.abs(z - t.z(x)) < 1.5);
    const spot = (n, e = 9) => { const v = []; for (let i = 0; i < 14000 && v.length < n; i++) { const x = (r() - 0.5) * 92, z = -50 + r() * 92; if (core(l, x, z) > 1.5 && open(x, z, Math.min(e, 9))) v.push([x, z, r() * 6.3, 0.8 + r() * 0.7]); } return v; };
    const wide = (n, e, lump) => { const v = []; if (!l.lobes) return v; for (let i = 0; i < n * 9 && v.length < n; i++) { const x = BOX.x0 + r() * 236, z = BOX.z0 + r() * 180; if (core(l, x, z) > 1.5 || (lump && Math.sin(x * 0.13 + lump) + Math.sin(z * 0.16 + lump * 2) + 0.5 * Math.sin((x + z) * 0.31) < 0.25) || !open(x, z, e)) continue; v.push([x, z, r() * 6.3, 0.9 + r() * 0.9]); } return v; };
    const put = (n, q, o, e = 9, k = 3, lump = 0) => this.strew(null, t(n), [...spot(q, e), ...wide(Math.round(q * k), Math.min(e, 7), lump)], { ...o, near: undefined, lods: o.lods(t(n)) });
    put('grass', f.grass, { lods: (g) => [{ geo: g, far: 48 }] }, 9, 4.5); put('rock', f.rock, { lods: (g) => [{ geo: g, far: 24, line: 1.6, shadow: true }, { geo: g, far: 70 }] }, 4, 2.5); put('bush', f.bush, { lods: (g) => [{ geo: g, far: 26, line: 1.8, shadow: true }, { geo: g, far: 90 }] }, 9, 3.2); put('flower_r', f.flower_r, { lods: (g) => [{ geo: g, far: 44 }] }, 9, 4, 1); put('flower_w', f.flower_w, { lods: (g) => [{ geo: g, far: 44 }] }, 9, 4, 3);
  }
  resolve(p, r = 0.36) { resolve(p, r); for (const q of this.w.rounds) if (Math.abs(q.x - this.l.x) < 200) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), w = q.r + r; if (d < w) { p.x = q.x + (dx / d || 0) * w; p.z = q.z + (dz / d || 1) * w; } } return p; }
  mood() { return this.l.look.mood; }
  paint() {
    const { l } = this, c = l.look, k = MAPK, n = 250, o = this.map; o.width = o.height = n * k; const g = o.getContext('2d'), X = (v) => (v + 125) * k, Z = (v) => (v + 165) * k, css = (h) => '#' + h.toString(16).padStart(6, '0'); g.fillStyle = css(c.sea[1]); g.fillRect(0, 0, o.width, o.height); g.strokeStyle = css(c.sea[2]) + '99'; g.lineWidth = 5; for (let i = 0; i < 52; i++) { const x = (i * 197) % (n * k), y = (i * 331) % (n * k); g.beginPath(); g.arc(x, y, 20, 3.6, 5.8); g.stroke(); }
    // 岸・砂・草・台地の ぬりわけ。入り組んだ岸でも くずれないよう、1点ずつ 岸からの距離で決める
    { const q = 3, m = n * q, e = document.createElement('canvas'), E = e.getContext('2d'); e.width = e.height = m; const d = E.createImageData(m, m), a = d.data, hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], cols = [hex(css(c.sea[2])), [42, 22, 38], c.sand, hex(c.grass[0])], at = [-1.5, 0, 1, 4.5], steps = l.steps || [];
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const wx = x / q - 125, wz = y / q - 165, v = coast(l, wx, wz); if (v < -1.8) continue; const o = (y * m + x) * 4; let r = cols[0][0], g1 = cols[0][1], b = cols[0][2], al = clamp((v + 1.8) / 0.4); for (let k1 = 1; k1 < 4; k1++) { const t = clamp((v - at[k1]) / 0.35 + 0.5); if (!t) break; r += (cols[k1][0] - r) * t; g1 += (cols[k1][1] - g1) * t; b += (cols[k1][2] - b) * t; } if (v > 4.5 && wz < 30) for (const t of steps) if (wz < t.z(wx)) { const u = 0.17 * clamp(lift(l, wx, wz) * 2.2 - 0.5); r += (255 - r) * u; g1 += (255 - g1) * u; b += (255 - b) * u; } a[o] = r; a[o + 1] = g1; a[o + 2] = b; a[o + 3] = al * 255; }
      E.putImageData(d, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(e, 0, 0, o.width, o.height); }
    g.save(); const rk = `rgb(${c.rock[1]})`; g.lineCap = 'round'; for (const t of l.steps || []) for (const [w, col] of [[12, '#2a1626'], [7, rk]]) for (const sd of [-1, 1]) { g.beginPath(); g.lineWidth = w; g.strokeStyle = col; for (let x = t.gate + sd * t.w; Math.abs(x) < 54 && lift(l, x, t.z(x)) > 0.5; x += sd * 1.5) g.lineTo(X(x), Z(t.z(x) + 0.5)); g.stroke(); }
    for (const s of l.brooks || []) for (const [w, col] of [[3.2, '#2a1626'], [2.2, c.flow || '#4fb4e4']]) { g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); for (const [x, z] of s) g.lineTo(X(x), Z(z)); g.stroke(); } const disc = (x, z, R, col, sx = 1, sz = 1) => { g.fillStyle = col; g.strokeStyle = '#2a1626'; g.lineWidth = 5; g.beginPath(); g.ellipse(X(x), Z(z), R * k * sx, R * k * sz, 0, 0, 7); g.fill(); g.stroke(); }; for (const [x, z, R] of l.pools || []) disc(x, z, R, css(c.pond?.[1] ?? 0x8fe8e0)); if (l.wide?.lake) disc(...l.wide.lake, '#a0d4f4', 1.25, 0.9); for (const [x, z, R] of l.pits || []) { g.fillStyle = c.pit || '#4fb4e4'; g.strokeStyle = '#2a1626'; g.lineWidth = 6; g.beginPath(); g.arc(X(x), Z(z), R * k, 0, 7); g.fill(); g.stroke(); } g.restore();
    g.lineCap = g.lineJoin = 'round'; for (const e of [1.3, 0]) for (const [p, w] of l.ways) { g.lineWidth = (w + e) * k; g.strokeStyle = e ? c.way[0] : c.way[1]; g.beginPath(); for (const [x, z] of p) g.lineTo(X(x), Z(z)); g.stroke(); } g.lineWidth = 3 * k; g.strokeStyle = l.gate ? c.stone[2] : '#8a5a34'; g.beginPath(); g.moveTo(X(0), Z(44)); g.lineTo(X(0), Z(57)); g.stroke();
    g.strokeStyle = '#2a1626'; g.lineWidth = 6; for (const [x, z, R] of l.plaza || []) { g.fillStyle = c.stone[0]; g.beginPath(); g.arc(X(x), Z(z), R * 0.85 * k, 0, 7); g.fill(); g.stroke(); g.strokeStyle = c.ring[0]; g.beginPath(); g.arc(X(x), Z(z), R * 0.55 * k, 0, 7); g.stroke(); g.strokeStyle = '#2a1626'; }
    // 木と建物は、北から順に 小さな絵で置く
    for (const [z, f] of [...l.trees.map(([x, z, s]) => [z, () => treeAt(g, c.mapTree || 'round', X(x), Z(z) + 6, 0.95 * s)]), ...grown(l).trees.map(([x, z, s]) => [z, () => treeAt(g, c.mapTree || 'round', X(x), Z(z) + 6, 0.95 * s)]), ...l.build.map(([id, x, z]) => [z, () => { const [n, s] = c.icons[id] || ['hut', 0.7]; place(g, n, X(x), Z(z) + 10, s * 0.78); }])].sort((a, b) => a[0] - b[0])) f();
    g.textAlign = 'center'; for (const [t, x, z] of l.names || []) { g.font = '900 27px Mawari, sans-serif'; g.lineWidth = 8; g.strokeStyle = '#2a1626'; g.strokeText(t, X(x), Z(z)); g.fillStyle = '#fff6da'; g.fillText(t, X(x), Z(z)); }
  }
  // p=見ている所（島の外にいる時は null で、とめる）
  update(dt, p, cam) {
    this.g.visible = !!p; if (!p) return; const t = this.t += dt; this.uT.value = t; const x = cam.position.x - this.l.x, { z } = cam.position; this.wu.uC.value.set(x, 0, z); this.dome.position.set(x, 0, z); this.sea.position.set(x, SEA, z); this.pick(cam, x, z); if (this.door) this.door.visible = this.door.clear(cam.position); if (this.ridge) this.ridge.position.set(x * 0.25, 0, -36 + z * 0.25);
    if (this.boat) { this.boat.position.y = SEA - 0.05 + 0.06 * Math.sin(t * 0.9); this.boat.rotation.z = 0.02 * Math.sin(t * 0.7); } for (const f of this.tick) f(dt, t, p.x - this.l.x, p.z);
  }
}
import { solids as solidsOf } from './sea.js';
export { people };
