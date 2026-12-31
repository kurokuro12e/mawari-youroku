// あわいの大空洞の見た目。はじめて おりる時に作る。場所の決まりは deep.js
// 床は、六角の石柱を1つの形のくり返しでならべる。すき間の下に、金の光がのぞく（金継ぎ）
import * as THREE from 'three';
import { ALTAR, CX, EXIT, PILLARS, WAYS, deepY, outside, resolve } from './deep.js';
import { addOutline, toonMaterial } from './toon.js';
import { Fall } from './weather.js';
import { Youkai } from './youkai.js';

const HEX = 1.0, STONE = [0x5f6a94, 0x525d88, 0x6f7aa4, 0x59648e, 0x7a83aa], GOLD = new THREE.Color(0xffc23a), HOT = new THREE.Color(0xfff2b0), DIM = new THREE.Color(0x4a4a5c), tone = new THREE.Color();
const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const glowTex = () => canvas(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 2, 64, 64, 64); k.addColorStop(0, '#ffffffcc'); k.addColorStop(0.35, '#ffffff55'); k.addColorStop(1, '#ffffff00'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
// 岩かべと天井。下は地の光で金色、上は水晶が星のように光る
const DOME = `varying vec3 vD; uniform float uT, uOn;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }
void main() {
  vec3 d = normalize(vD); float a = atan(d.x, d.z), y = d.y; vec2 c = vec2(a * 14.0, 0.0); float id = floor(c.x), e = abs(fract(c.x) - 0.5), top = 0.26 + 0.30 * h2(vec2(id, 1.0)), low = 0.02 + 0.20 * h2(vec2(id, 7.0));
  vec3 far = mix(vec3(0.16, 0.13, 0.20), vec3(0.030, 0.040, 0.085), smoothstep(-0.05, 0.55, y)); far += vec3(0.62, 0.36, 0.07) * exp(-max(y + 0.10, 0.0) * 6.5) * (0.55 + 0.45 * uOn);
  float wall = max(smoothstep(low + 0.012, low, y), smoothstep(top - 0.012, top, y)); vec3 w = mix(vec3(0.050, 0.054, 0.095), vec3(0.085, 0.090, 0.145), h2(vec2(id, 3.0))) * (1.0 - 0.55 * smoothstep(0.34, 0.5, e)); w += vec3(0.40, 0.22, 0.04) * exp(-max(y + 0.14, 0.0) * 8.0);
  vec3 col = mix(far, w, wall); vec2 q = vec2(a * 34.0, y * 40.0), i = floor(q); float s = h2(i), r = distance(fract(q), vec2(0.3 + 0.4 * fract(s * 7.0), 0.3 + 0.4 * fract(s * 13.0)));
  col += mix(vec3(1.0, 0.82, 0.40), vec3(0.50, 0.90, 1.0), fract(s * 5.0)) * step(0.90, s) * smoothstep(0.16, 0.0, r) * (0.45 + 0.55 * sin(uT * (0.6 + s) + s * 40.0)) * smoothstep(0.10, 0.30, y);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
export class Deep {
  constructor(world, parts) {
    this.w = world; this.t = 0; this.lamps = 0; this.lit = PILLARS.map(() => 0); this.on = 0; this.want = 0; this.look = null; this.flash = 0;
    const g = this.g = new THREE.Group(); g.position.x = CX; g.visible = false; world.scene.add(g); const m = this.m = toonMaterial({ vertexColors: true }), r = rng(11); this.glow = glowTex();
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 20), new THREE.ShaderMaterial({ uniforms: this.du = { uT: { value: 0 }, uOn: { value: 0 } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: DOME, side: THREE.BackSide, depthWrite: false })); this.dome.renderOrder = -9; g.add(this.dome);
    this.floor(parts.dp_hex, r); this.seams(r); this.walls(parts, r);
    // 四季の柱と、門
    this.gems = PILLARS.map((p) => {
      const o = this.put(parts['dp_' + p.id], p.x, 0, p.z, Math.atan2(-p.x, -p.z)), q = parts.glow_gem && new THREE.Mesh(parts.glow_gem, new THREE.MeshBasicMaterial({ color: DIM })); if (q) o.add(q);
      const h = this.halo(p.x * 0.94, 2.4, p.z * 0.94, 5.5, p.c), pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.glow, color: p.c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); pool.position.set(p.x, 0.16, p.z); g.add(pool); return { q, h, pool, c: new THREE.Color(p.c) };
    });
    const arch = this.put(parts.dp_arch, 0, 0, -25, 0); this.sign = parts.glow_arch && new THREE.Mesh(parts.glow_arch, new THREE.MeshBasicMaterial({ color: DIM.clone() })); if (this.sign) arch.add(this.sign);
    // とじている間の、石のとばり
    this.bars = [...Array(7)].map((_, i) => { const o = new THREE.Mesh(parts.dp_hex || new THREE.CylinderGeometry(0.9, 0.9, 3.2, 6), this.fm); o.position.set((i - 3) * 0.78, 0, -25 + (i % 2) * 0.5); o.scale.set(0.46, 1.25, 0.46); g.add(o); return o; });
    this.out = this.halo(EXIT.x, deepY(0, EXIT.z) + 2.4, EXIT.z + 3.5, 5, 0xbfe4ff); this.beams = [[0, 66.5, 2.2, 0xbfe4ff], [ALTAR.x, ALTAR.z, 7.0, 0xffd46a]].map(([x, z, w, c]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w, 46, 40, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.10, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, map: canvas(8, 128, (q) => { const k = q.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, '#fff'); k.addColorStop(0.75, '#777'); k.addColorStop(1, '#000'); q.fillStyle = k; q.fillRect(0, 0, 8, 128); }) })); b.position.set(x, deepY(x, z) + 23, z); g.add(b); return b; });
    this.fall = new Fall(world.scene, 260, [34, 16, 34]); this.map = this.paint();
  }
  halo(x, y, z, s, c) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); this.g.add(o); return o; }
  put(geo, x, y, z, r = 0, s = 1) { const o = new THREE.Mesh(geo || new THREE.CylinderGeometry(0.7, 0.9, 4, 6), geo ? this.m : toonMaterial({ color: 0x6a6e88 })); o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; const c = geo?.attributes.color; if (c) addOutline(o, 2, (i) => c.getW(i)); this.g.add(o); return o; }
  // 六角の床。歩ける所はほぼ平ら、ふちの外は がけになって落ちる
  floor(geo, r) {
    const L = [], sx = HEX * Math.sqrt(3), sz = HEX * 1.5; for (let j = -46; j <= 46; j++) for (let i = -18; i <= 18; i++) { const x = (i + (j & 1) * 0.5) * sx, z = j * sz - 2, d = outside(x, z); if (d < 4.6) L.push([x, z, d, r(), r()]); }
    const m = this.fm = toonMaterial({ vertexColors: true, gloss: 0.5 }), o = new THREE.InstancedMesh(geo || new THREE.CylinderGeometry(HEX, HEX, 3.2, 6).translate(0, -1.6, 0), m, L.length), k = new THREE.Matrix4(), c = new THREE.Color();
    L.forEach(([x, z, d, a, b], i) => { const lip = d > 0.2, h = deepY(x, z) + (lip ? (a - 0.8) * 0.9 - Math.max(0, d - 0.8) * (0.7 + b * 1.6) : (a - 0.5) * 0.07); k.makeScale(1, lip ? 3 : 1, 1).setPosition(x, h, z); o.setMatrixAt(i, k); c.set(STONE[(b * 5) | 0]).multiplyScalar(0.92 + 0.16 * a); if (!lip && Math.hypot(x, z) < 23.5) { const q = PILLARS.map((p) => Math.max(0, 1 - Math.hypot(x - p.x, z - p.z) / 9)); q.forEach((v, n) => c.lerp(tone.set(PILLARS[n].c), v * 0.42)); } if (d < -0.3 && d > -1.5) c.multiplyScalar(0.86); o.setColorAt(i, c); });
    o.receiveShadow = true; o.frustumCulled = false; this.g.add(o); this.cells = L.length;
  }
  // すき間の光。金の筋は、祭壇から広間へ、柱へ、坂へと走る
  seams(r) {
    const X0 = -30, Z0 = -70, W = 60, H = 140, k = 10, veins = []; const vein = (x, z, a, l, w) => { const q = [[x, z]]; for (let i = 0; i < l; i++) { a += (r() - 0.5) * 0.9; x += Math.sin(a) * 1.2; z += Math.cos(a) * 1.2; q.push([x, z]); if (w > 0.35 && r() < 0.16) vein(x, z, a + (r() < 0.5 ? 1 : -1) * 0.9, l * 0.4 | 0, w * 0.6); } veins.push([q, w]); };
    for (let i = 0; i < 9; i++) vein((r() - 0.5) * 8, -44 + r() * 5, (r() - 0.5) * 0.8, 60, 0.9); for (const p of PILLARS) for (let i = 0; i < 5; i++) vein(p.x, p.z, i * 1.257 + r(), 12, 0.7); for (let i = 0; i < 5; i++) vein((r() - 0.5) * 3, 58, Math.PI + (r() - 0.5) * 0.5, 30, 0.6);
    const t = canvas(W * k, H * k, (g) => { g.fillStyle = '#7a4412'; g.fillRect(0, 0, W * k, H * k); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[7, '#b86a1a99'], [4.2, '#f0a22ecc'], [2.2, '#fff0b0']]) for (const [q, v] of veins) { g.lineWidth = w * v * k * 0.62; g.strokeStyle = c; g.beginPath(); for (const [x, z] of q) g.lineTo((x - X0) * k, (z - Z0) * k); g.stroke(); } });
    const geo = new THREE.PlaneGeometry(W, H, 60, 140).rotateX(-Math.PI / 2).translate(0, 0, Z0 + H / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, deepY(p.getX(i), p.getZ(i)) - 0.11 - 9 * Math.min(1, Math.max(0, outside(p.getX(i), p.getZ(i)) + 0.4) / 1.6)); this.under = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, color: 0xffffff })); this.g.add(this.under);
  }
  // まわりの がけと、天井からさがる石柱・さかさの木
  walls(parts, r) {
    const set = (geo, list, line, glow) => { if (!geo) return; const o = new THREE.InstancedMesh(geo, this.m, list.length), k = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(); list.forEach(([x, y, z, a, n, h = n], i) => o.setMatrixAt(i, k.compose(v.set(x, y, z), q.setFromAxisAngle(up, a), s.set(n, h, n)))); o.frustumCulled = false; if (line) { const c = geo.attributes.color; addOutline(o, line, (i) => c.getW(i)); } this.g.add(o); if (glow) { const e = new THREE.InstancedMesh(glow, this.veinM ??= new THREE.MeshBasicMaterial({ color: GOLD.clone() }), list.length); e.instanceMatrix = o.instanceMatrix; e.frustumCulled = false; this.g.add(e); } };
    const big = [], low = [], hang = [], tree = [];
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + r() * 0.1, ex = Math.sin(a), ez = Math.cos(a), x = ex * (33 + r() * 7), z = ez * (74 + r() * 5) + 2; if (Math.abs(x) < 8 && z > 40) continue; big.push([x, deepY(0, z) - 5 + r() * 3, z, Math.atan2(-ex, -ez * 0.5), 1.25 + r() * 0.7]); }
    for (const s of [-1, 1]) big.push([s * 14, 3.5, -71, -s * 0.2, 1.9], [s * 24, 1, -62, -s * 0.7, 1.7], [s * 7, 9, 73, Math.PI - s * 0.3, 1.5]);
    for (const [x, z, w] of [[0, 0, 23], [0, -51, 14]]) for (let i = 0; i < w; i++) { const a = i / w * 6.283 + r() * 0.12, d = w + 2.4 + r() * 1.2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (outside(px, pz) < 1.9) continue; low.push([px, deepY(px, pz) - 0.7 + r() * 0.5, pz, a + r(), 0.85 + r() * 0.5]); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 10 + (i * 7.3) % 26, x = Math.sin(a) * d, z = Math.cos(a) * d * 1.9 - 4; hang.push([x, 27 + r() * 7, z, a, 1.0 + r() * 0.7, 1 + r() * 0.8]); }
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, x = Math.sin(a) * 17, z = Math.cos(a) * 26 - 8; tree.push([x, 21.5 + r() * 3, z, a * 3, 1.3 + r() * 0.5]); }
    set(parts.dp_cliff, big, 2.2, parts.glow_cliff); set(parts.dp_low, low, 2); set(parts.dp_hang, hang, 1.8); set(parts.dp_tree, tree, 1.8);
  }
  paint() {                                                            // 地図の絵
    const k = 8, n = 150, c = document.createElement('canvas'); c.width = c.height = n * k; const g = c.getContext('2d'), X = (v) => (v + n / 2) * k; g.fillStyle = '#1a1730'; g.fillRect(0, 0, c.width, c.height); g.lineCap = 'round';
    for (const [w, col] of [[1.6, '#2a1626'], [0.5, '#f0b93a'], [0, '#8286a0']]) for (const [a, b, d, e, r] of WAYS) { g.lineWidth = (r + w) * 2 * k; g.strokeStyle = col; g.beginPath(); g.moveTo(X(a), X(b)); g.lineTo(X(d) + 0.01, X(e)); g.stroke(); }
    for (const p of PILLARS) { for (const [r, col] of [[6.5, '66'], [2.4, 'ff']]) { g.fillStyle = '#' + p.c.toString(16).padStart(6, '0') + col; g.beginPath(); g.arc(X(p.x), X(p.z), r * k, 0, 7); g.fill(); } g.lineWidth = 5; g.strokeStyle = '#2a1626'; g.stroke(); } g.strokeStyle = '#ffd45a'; g.lineWidth = 7; g.beginPath(); g.arc(X(ALTAR.x), X(ALTAR.z), 6 * k, 0, 7); g.stroke(); return c;
  }
  // lamps=ともった柱の数 beast=祭壇に主がいる（ねむった石の姿）
  set(lamps, beast) { this.want = lamps; if (!this.g.visible) this.snap = true; this.beast = beast; if (beast && !this.y) { const y = this.y = new Youkai('kouten', 0, false); y.plain = true; y.obj.scale.setScalar(2.7); y.obj.position.set(ALTAR.x, deepY(0, ALTAR.z), ALTAR.z); y.wake(); this.g.add(y.obj); this.sleep(); } if (!beast && this.y) { this.g.remove(this.y.obj); this.y.sleep(); this.y = null; } }
  sleep() { this.awake = false; this.y.shade(0xffb83a, 0x1a1a24, 0x3c4260); this.y.nap = true; }
  wake() { if (this.awake || !this.y) return; this.awake = true; this.flash = 1; this.y.nap = false; this.y.unshade(); this.y.cheer(); }
  resolve(p, r) { return resolve(p, r, this.want, !!this.y); }
  mood() { const k = this.on, f = this.flash; return { sky: 0x0c1022, fog: k > 2.5 ? 0x33284a : 0x1a2146, near: 24, far: 118, key: 0xffdc9c, k: 1.75 + 0.14 * k + f * 1.6, hemi: 0xa8b4f0, low: 0xd08a2e, h: 1.20 + 0.10 * k + f * 0.6 }; }
  update(dt, p, cam, h) {
    this.g.visible = !!p; if (!p) { this.fall.obj.visible = false; return; } this.t += dt; const { t } = this, e = this.snap ? 1 : Math.min(1, dt * 1.4); this.snap = false; this.on += (this.want - this.on) * e; this.flash = Math.max(0, this.flash - dt * 0.5);
    this.gems.forEach((o, i) => { const to = i < this.want ? 1 : 0; this.lit[i] += (to - this.lit[i]) * e; const v = this.lit[i], b = 0.88 + 0.12 * Math.sin(t * 2.1 + i * 1.7); o.q?.material.color.copy(DIM).lerp(o.c, v).lerp(HOT, v * 0.30 * b); o.h.material.opacity = v * b; o.pool.material.opacity = v * 0.55 * b; });
    const go = Math.max(0, this.on - 3); this.sign?.material.color.copy(DIM).lerp(HOT, go); this.bars.forEach((o, i) => { o.position.y = 3.7 - go * (4.6 + (i % 3) * 0.3); }); const b = 0.62 + 0.10 * this.on * (0.8 + 0.2 * Math.sin(t * 1.3)) + this.flash * 0.7; this.under.material.color.setRGB(b, b, b); this.veinM?.color.copy(GOLD).multiplyScalar(0.55 + 0.12 * this.on + 0.08 * Math.sin(t * 1.1) + this.flash);
    this.du.uT.value = t; this.du.uOn.value = Math.min(1, this.on / 4 + this.flash); this.dome.position.set(cam.position.x - CX, 0, cam.position.z); this.beams[1].material.opacity = 0.03 + 0.10 * go + this.flash * 0.35; { const n = Math.min(1, Math.max(0, (Math.hypot(cam.position.x - CX, cam.position.z - 66.5) - 9) / 12)); this.beams[0].material.opacity = (0.10 + 0.02 * Math.sin(t)) * n; this.out.material.opacity = n; }
    const a = this.fall.u.uAm.value; a.set(0.62 + 0.09 * this.on, 0, 0, 0); this.fall.u.uEdge.value = 1e6; this.at ??= new THREE.Vector3(); this.at.set(p.x, deepY(0, p.z) + 5, p.z); this.fall.update(dt, this.at, cam, h);
    if (this.y) { this.y.obj.rotation.y = 0; this.y.update(this.awake ? dt : 0); }
  }
}
// 場面のカメラ。目ざめ=祭壇の前から、下から見上げる
export const WAKE = (L, E, t) => { const k = Math.min(1, t / 9), y = deepY(0, ALTAR.z); L.set(CX, y + 4.2 + 0.5 * k, ALTAR.z); E.set(CX + 3.4 - 2.6 * k, y + 1.3 + 0.7 * k, ALTAR.z + 19.5 - 2.5 * k); };
