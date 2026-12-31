// 宵あかり島の見た目。はじめて船でわたる時に作る。場所の決まりは yoi.js
import * as THREE from 'three';
import { PIER, PLAZA, ROAD, GUESTS, SHOPS, YX, resolve } from './yoi.js';
import { SEASONS } from './yoigame.js';
import { Youkai } from './youkai.js';
import { addOutline, toonMaterial } from './toon.js';

const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, WARM = 0xffb85c;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const NOISE = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }`;
// 宵の空: 群青から紫、海ぎわは うっすら赤い。大きな月と、流れる雲
const SKY = `varying vec3 vD; uniform float uT; ${NOISE}
void main() { vec3 d = normalize(vD); float y = d.y, a = atan(d.x, d.z);
  vec3 c = mix(vec3(0.42, 0.17, 0.34), vec3(0.115, 0.085, 0.30), smoothstep(0.0, 0.20, y)); c = mix(c, vec3(0.022, 0.026, 0.110), smoothstep(0.14, 0.75, y));
  vec2 q = vec2(a * 40.0, y * 46.0), i = floor(q); float s = h2(i), r = distance(fract(q), vec2(0.25 + 0.5 * fract(s * 7.0), 0.25 + 0.5 * fract(s * 13.0))); c += mix(vec3(1.0, 0.86, 0.62), vec3(0.72, 0.86, 1.0), fract(s * 5.0)) * step(0.86, s) * smoothstep(0.12, 0.0, r) * (0.55 + 0.45 * sin(uT * (0.7 + s) + s * 40.0)) * smoothstep(0.08, 0.30, y);
  vec3 m = normalize(vec3(-0.34, 0.46, -0.82)); float g = distance(d, m), w = smoothstep(0.112, 0.108, g); c += vec3(1.0, 0.74, 0.42) * 0.38 * exp(-g * 5.5); c = mix(c, vec3(1.0, 0.90, 0.66) - 0.10 * smoothstep(0.45, 0.6, ns((d.xy - m.xy) * 26.0)), w);
  float k = ns(vec2(a * 3.0 + uT * 0.008, y * 16.0)) * 0.65 + ns(vec2(a * 9.0 + uT * 0.014, y * 38.0)) * 0.35; k = smoothstep(0.52, 0.80, k) * smoothstep(0.02, 0.10, y) * smoothstep(0.62, 0.20, y); c = mix(c, vec3(0.36, 0.22, 0.46) + vec3(0.40, 0.24, 0.10) * exp(-g * 3.5), k * 0.72);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
// 夜の海: 島の灯りと月の道が、波にゆれて のびる
const SEA = `varying vec3 vP; uniform float uT; uniform vec3 uC; ${NOISE}
void main() { vec2 p = vP.xz; float w = ns(vec2(p.x * 0.35, p.y * 1.5 + uT * 0.5)) * 0.6 + ns(vec2(p.x * 0.9 - uT * 0.3, p.y * 3.4)) * 0.4, far = length(p - uC.xz);
  vec3 c = mix(vec3(0.020, 0.030, 0.105), vec3(0.055, 0.075, 0.21), w); float r = length(p), isle = exp(-max(r - 19.0, 0.0) * 0.075); c += vec3(1.0, 0.46, 0.13) * isle * (0.05 + 1.05 * smoothstep(0.56, 0.80, w));
  vec2 m = normalize(vec2(-0.34, -0.82)), v = normalize(p - uC.xz); float path = smoothstep(0.985, 1.0, dot(v, m)); c += vec3(1.0, 0.80, 0.50) * path * smoothstep(0.50, 0.78, w) * 0.75;
  float foam = smoothstep(0.9, 0.0, abs(r - 19.9 - 0.4 * sin(uT * 0.9 + atan(p.x, p.y) * 9.0))) * step(0.45, w); c += vec3(0.55, 0.50, 0.70) * foam * 0.45;
  c = mix(c, vec3(0.42, 0.17, 0.34) * 0.72, smoothstep(60.0, 210.0, far)); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
export class Yoi {
  constructor(world, parts) {
    this.w = world; this.t = 0; this.p = parts; this.spin = 0; this.speed = 0.35; const g = this.g = new THREE.Group(); g.position.x = YX; g.visible = false; world.scene.add(g); this.m = toonMaterial({ vertexColors: true }); this.lamp = new THREE.MeshBasicMaterial({ color: WARM, vertexColors: true, fog: false }); this.bulb = new THREE.MeshBasicMaterial({ color: 0xffe9a0, vertexColors: true, fog: false });
    this.glow = canvas(128, 128, (q) => { const k = q.createRadialGradient(64, 64, 2, 64, 64, 64); k.addColorStop(0, '#ffffffb0'); k.addColorStop(0.4, '#ffffff3c'); k.addColorStop(1, '#ffffff00'); q.fillStyle = k; q.fillRect(0, 0, 128, 128); });
    const V = 'varying vec3 vD, vP; void main() { vD = position; vP = (modelMatrix * vec4(position, 1.0)).xyz - vec3(' + YX.toFixed(1) + ', 0.0, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(240, 40, 24), new THREE.ShaderMaterial({ uniforms: this.su = { uT: { value: 0 } }, vertexShader: V, fragmentShader: SKY, side: THREE.BackSide, depthWrite: false })); this.dome.renderOrder = -9; g.add(this.dome);
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(232, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.wu = { uT: this.su.uT, uC: { value: new THREE.Vector3() } }, vertexShader: V, fragmentShader: SEA })); this.sea.position.y = -0.95; g.add(this.sea);
    this.deck(); this.put('yo_palace', 0, -21.2, 0); this.put('yo_gate', 0, 21.5, 0); this.put('yo_boat', 4.2, 45, 0.04, -0.75); for (const s of [-1, 1]) this.put('yo_fox', s * 7.2, -13.6, -s * 0.35);
    for (const q of SHOPS) if (q.r) { const o = this.put('yo_' + q.id, q.x, q.z, q.rot); if (q.id === 'wheel' && parts.yo_disc) { const d = this.disc = this.mesh(parts.yo_disc); d.position.set(0, 2.95, 0.10); o.add(d); } }
    const r = rng(5), lamps = [], rails = [], rocks = [], pines = []; for (const z of [34, 29, 24.5]) for (const s of [-1, 1]) lamps.push([s * (ROAD + 0.1), 0, z, 0, 1]); for (const z of [39.5, 44]) lamps.push([-1.7, 0, z, 1.571, 0.8]); for (const a of [0.42, -0.42, 1.31, -1.31, 2.3, -2.3]) lamps.push([Math.sin(a) * 17.2, 0, Math.cos(a) * 17.2, a, 1.12]);
    for (let i = 0; i < 58; i++) { const a = i / 58 * 6.283, x = Math.sin(a) * (PLAZA + 0.25), z = Math.cos(a) * (PLAZA + 0.25); if (z > 16 && Math.abs(x) < ROAD + 0.8 || z < -15 && Math.abs(x) < 10) continue; rails.push([x, 0, z, a, 1]); } for (let z = 20; z < 34; z += 2) for (const s of [-1, 1]) rails.push([s * (ROAD + 0.25), 0, z, 1.571, 1]);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * 0.1; if (Math.abs(Math.sin(a)) < 0.22 && Math.cos(a) > 0) continue; rocks.push([Math.sin(a) * 19.6, -0.35 - r() * 0.3, Math.cos(a) * 19.6, a, 0.7 + r() * 0.5]); } for (const [x, z, k] of [[-13.6, -14.6, 1.7], [13.6, -14.6, 1.8], [-16.4, -7.5, 1.2], [16.4, -7.5, 1.2]]) pines.push([x, 0, z, r() * 6, k]);
    this.many('yo_lamp', lamps); this.many('yo_rail', rails); this.many('yo_rock', rocks); this.many('yo_pine', pines);
    this.halos = []; for (const [x, , z, , k] of lamps) this.halo(x, 2.7 * k, z, 3.4, 0xff9a3a, 0.55); for (const q of SHOPS) if (q.r) this.halo(q.x * 0.9, 3.0, q.z * 0.9, 8, { slot: 0xff7a4a, wheel: 0xffc24a, cards: 0xff6a8a, bank: 0x8a9aff }[q.id], 0.30); this.halo(0, 6, -17, 22, 0xff9a3a, 0.30); this.map = this.paint(); this.flies(r);
    // 遊びに来ている妖たち。店の前で、ときどき はしゃぐ
    this.pals = GUESTS.map(([id, x, z, rot, k]) => { const y = new Youkai(id, 0, false); y.obj.scale.setScalar(k); y.obj.position.set(x, 0, z); y.obj.rotation.y = rot; g.add(y.obj); return { y, hop: 2 + r() * 5, x, z, rot }; });
  }
  // 島にいる間だけ、モデルを読んで動かす
  crowd(on) { for (const q of this.pals) on ? q.y.wake() : q.y.sleep(); }
  mesh(geo) { const o = new THREE.Mesh(geo, this.m); o.castShadow = o.receiveShadow = true; const c = geo.attributes.color; addOutline(o, 2, (i) => c.getW(i)); return o; }
  put(id, x, z, rot, y = 0) { const geo = this.p[id], o = geo ? this.mesh(geo) : new THREE.Mesh(new THREE.BoxGeometry(3, 3, 2).translate(0, 1.5, 0), toonMaterial({ color: 0xc8503c })), e = this.p[id.replace('yo_', 'glow_')]; o.position.set(x, y, z); o.rotation.y = rot; if (e) o.add(new THREE.Mesh(e, id === 'yo_slot' || id === 'yo_wheel' ? this.bulb : this.lamp)); this.g.add(o); if (id === 'yo_boat') this.boat = o; return o; }
  many(id, list) { const geo = this.p[id]; if (!geo) return; const o = new THREE.InstancedMesh(geo, this.m, list.length), k = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); list.forEach(([x, y, z, a, s], i) => o.setMatrixAt(i, k.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s)))); o.frustumCulled = false; o.receiveShadow = true; const c = geo.attributes.color; addOutline(o, 1.8, (i) => c.getW(i)); this.g.add(o); const e = this.p[id.replace('yo_', 'glow_')]; if (e) { const m = new THREE.InstancedMesh(e, this.lamp, list.length); m.instanceMatrix = o.instanceMatrix; m.frustumCulled = false; this.g.add(m); } }
  halo(x, y, z, s, c, k) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: k })); o.position.set(x, y, z); o.scale.setScalar(s); this.g.add(o); this.halos.push([o, k]); }
  // 広場の床: 板ばりに、四季の輪と、きつねの紋。灯りの だまりも いっしょに描く
  deck() {
    const n = 1536, k = n / 40, X = (v) => (v + 20) * k, r = rng(3), t = canvas(n, n, (g) => {
      g.fillStyle = '#7c4a3a'; g.fillRect(0, 0, n, n); for (let j = 0; j < 58; j++) { const y = j * n / 58; for (let i = 0, x = -r() * 200; x < n; i++) { const w = 150 + r() * 170; g.fillStyle = ['#8a5440', '#7d4b3b', '#955e46', '#84503e', '#704334'][r() * 5 | 0]; g.fillRect(x + 1.5, y + 1.5, w - 3, n / 58 - 3); g.fillStyle = '#ffffff12'; g.fillRect(x + 2, y + 2, w - 4, 3); g.fillStyle = '#2a162455'; g.beginPath(); g.arc(x + 9, y + 13, 2.4, 0, 7); g.arc(x + w - 9, y + 13, 2.4, 0, 7); g.fill(); x += w; } }
      const c = n / 2, ring = (a, b, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, a * k, 0, 7); g.arc(c, c, b * k, 0, 7, true); g.fill('evenodd'); };
      ring(9.6, 9.25, '#f0b93a'); ring(9.25, 7.0, '#2d2a66'); ring(7.0, 6.7, '#f0b93a'); ring(6.7, 0, '#a83a34'); ring(18.4, 17.7, '#a83a34'); ring(17.7, 17.5, '#f0b93a');
      for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, q = SEASONS[(i / 12) | 0], x = c + Math.sin(a) * 8.1 * k, y = c - Math.cos(a) * 8.1 * k; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = q.c; if (i % 3 === 1) { for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(Math.sin(j * 1.257) * 15, -Math.cos(j * 1.257) * 15, 13, 16, j * 1.257, 0, 7); g.fill(); } g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(0, -20); g.lineTo(9, 0); g.lineTo(0, 20); g.lineTo(-9, 0); g.fill(); } g.restore(); }
      g.save(); g.translate(c, c); g.scale(k * 4.6, k * 4.6); const poly = (q, col) => { g.fillStyle = col; for (const s of [1, -1]) { g.beginPath(); for (const [x, y] of q) g.lineTo(x * s, -y); g.fill(); } }; poly([[0, -0.80], [0.20, -0.62], [0.40, -0.22], [0.62, 0.10], [0.60, 0.42], [0.72, 1.02], [0.34, 0.74], [0, 0.66]], '#fff2da'); poly([[0.44, 0.56], [0.63, 0.86], [0.58, 0.50]], '#d8402c'); poly([[0.12, 0.0], [0.30, 0.05], [0.52, 0.26], [0.28, 0.20]], '#241636'); poly([[0.16, 0.24], [0.34, 0.33], [0.50, 0.44], [0.30, 0.42]], '#d8402c'); poly([[0.24, -0.26], [0.42, -0.13], [0.46, -0.02], [0.28, -0.15]], '#d8402c'); poly([[0, -0.66], [0.09, -0.56], [0, -0.52]], '#241636'); poly([[0, 0.30], [0.07, 0.42], [0, 0.56]], '#f0b93a'); g.restore();
      g.globalCompositeOperation = 'lighter'; const pool = (x, z, q, col) => { const e = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), q * k); e.addColorStop(0, col); e.addColorStop(1, '#000'); g.fillStyle = e; g.fillRect(0, 0, n, n); }; for (const q of SHOPS) pool(q.sx, q.sz, q.r ? 5.5 : 8, '#5a2c10'); for (const a of [0.42, -0.42, 1.31, -1.31, 2.3, -2.3]) pool(Math.sin(a) * 16.5, Math.cos(a) * 16.5, 4, '#5a3210'); g.globalCompositeOperation = 'multiply'; const v = g.createRadialGradient(c, c, 9 * k, c, c, 19 * k); v.addColorStop(0, '#fff'); v.addColorStop(1, '#a898c8'); g.fillStyle = v; g.fillRect(0, 0, n, n);
    });
    const m = toonMaterial({ map: t, gloss: 0.35 }), geo = new THREE.CircleGeometry(PLAZA + 0.5, 72).rotateX(-Math.PI / 2), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 20) / 40, 1 - (p.getZ(i) + 20) / 40); const o = new THREE.Mesh(geo, m); o.receiveShadow = true; this.g.add(o);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA + 0.5, PLAZA + 0.2, 1.1, 72, 1, true).translate(0, -0.56, 0), toonMaterial({ color: 0x7a2a34 })); this.g.add(side);
    const road = (w, z0, z1, y) => { const e = new THREE.BoxGeometry(w * 2, 0.9, z1 - z0).translate(0, y - 0.45, (z0 + z1) / 2), q = e.attributes.uv, a = e.attributes.position; for (let i = 0; i < a.count; i++) q.setXY(i, a.getZ(i) / 40 % 1 * 0.9 + 0.02, 0.03 + (a.getX(i) + w) / 40); const b = new THREE.Mesh(e, m); b.receiveShadow = true; this.g.add(b); };
    road(ROAD + 0.45, 17.5, 34.4, -0.015); road(1.5, 34, PIER.z1 + 0.4, -0.02); const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 19).rotateX(-Math.PI / 2).translate(0, 0.012, 25), toonMaterial({ color: 0xa83a34 })); cloth.receiveShadow = true; this.g.add(cloth); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 19).rotateX(-Math.PI / 2).translate(s * 1.28, 0.02, 25), toonMaterial({ color: 0xf0b93a })); this.g.add(b); }
    for (let z = 36; z < 50; z += 3.4) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 2.4, 12).translate(s * 1.5, -0.6, z), toonMaterial({ color: 0x5a3040 })); this.g.add(b); }
  }
  // 海から空へ のぼっていく、小さな灯り
  flies(r) { const n = 90, a = new Float32Array(n * 3); this.fly = [...Array(n)].map((_, i) => { const q = r() * 6.283, d = 6 + r() * 34; return [Math.sin(q) * d, r() * 16, Math.cos(q) * d, 0.25 + r() * 0.5, r() * 6]; }); const g = this.fg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ map: this.glow, color: 0xffb050, size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); o.frustumCulled = false; this.g.add(o); }
  paint() {
    const k = 8, n = 130, c = document.createElement('canvas'); c.width = c.height = n * k; const g = c.getContext('2d'), X = (v) => (v + n / 2) * k; g.fillStyle = '#17194a'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#2f3586'; g.lineWidth = 5; for (let i = 0; i < 46; i++) { const x = (i * 197) % (n * k), y = (i * 331) % (n * k); g.beginPath(); g.arc(x, y, 20, 3.6, 5.8); g.stroke(); }
    for (const [w, col] of [[1.8, '#241636'], [0.8, '#f0b93a'], [0, '#8d5744']]) { g.fillStyle = col; g.fillRect(X(-ROAD - w), X(16), (ROAD + w) * 2 * k, (18.5 + w) * k); g.fillRect(X(-1.4 - w), X(33), (1.4 + w) * 2 * k, (17.4 + w) * k); g.beginPath(); g.arc(X(0), X(0), (PLAZA + w) * k, 0, 7); g.fill(); }
    g.lineWidth = 2.1 * k; SEASONS.slice(0, 4).forEach((q, i) => { g.strokeStyle = q.c; g.beginPath(); g.arc(X(0), X(0), 8 * k, i * 1.571 - 1.571, (i + 1) * 1.571 - 1.571); g.stroke(); }); g.fillStyle = '#a83a34'; g.beginPath(); g.arc(X(0), X(0), 6.6 * k, 0, 7); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#241636'; g.fillStyle = '#d8402c'; g.beginPath(); g.roundRect(X(-9.5), X(-25.5), 19 * k, 8.6 * k, 12); g.fill(); g.stroke(); g.textAlign = 'center'; const tag = (t, x, z, s = 21) => { g.font = `900 ${s}px Mawari, sans-serif`; g.lineWidth = 7; g.strokeStyle = '#241636'; g.strokeText(t, X(x), X(z)); g.fillStyle = '#fff6da'; g.fillText(t, X(x), X(z)); }; for (const q of SHOPS) { if (q.r) { g.fillStyle = { slot: '#e2573f', wheel: '#f2b638', cards: '#e0609a', bank: '#4b5fc4' }[q.id]; g.lineWidth = 6; g.beginPath(); g.arc(X(q.x), X(q.z), q.r * k, 0, 7); g.fill(); g.stroke(); } tag(q.name, Math.max(-11, Math.min(11, q.x)), q.r ? q.z + 4.4 : q.z - 1.2); } return c;
  }
  resolve(p, r) { return resolve(p, r); }
  mood() { return { sky: 0x2a1840, fog: 0x4a2450, near: 45, far: 190, key: 0xffcf96, k: 1.75, hemi: 0xa89af0, low: 0xb8683a, h: 1.30 }; }
  update(dt, p, cam) {
    if (!!p !== this.g.visible) this.crowd(!!p); this.g.visible = !!p; if (!p) return; for (const q of this.pals) { const x = p.x - YX - q.x, z = p.z - q.z, l = Math.hypot(x, z); if ((q.hop -= dt) < 0) { q.hop = 4 + Math.random() * 6; q.y.cheer(); } const a = (l < 3 ? Math.atan2(x, z) : q.rot) - q.y.obj.rotation.y; q.y.obj.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 5); q.y.update(dt); } const t = this.t += dt; this.su.uT.value = t; this.wu.uC.value.set(cam.position.x - YX, 0, cam.position.z); this.dome.position.set(cam.position.x - YX, 0, cam.position.z);
    const f = 0.95 + 0.05 * Math.sin(t * 2.3); this.lamp.color.setHex(WARM).multiplyScalar(f * 1.08); this.bulb.color.setHex(Math.floor(t * 2.4) % 2 ? 0xffe9a0 : 0xffb04a); this.halos.forEach(([o, k], i) => { o.material.opacity = k * (0.90 + 0.10 * Math.sin(t * 1.9 + i * 1.3)); }); if (this.disc) this.disc.rotation.z -= dt * this.speed; if (this.boat) { this.boat.position.y = -0.75 + 0.06 * Math.sin(t * 0.9); this.boat.rotation.z = 0.02 * Math.sin(t * 0.7); }
    const a = this.fg.attributes.position; this.fly.forEach(([x, y, z, v, q], i) => a.setXYZ(i, x + Math.sin(t * 0.4 + q) * 0.8, (y + t * v) % 16 - 0.6, z + Math.cos(t * 0.33 + q) * 0.8)); a.needsUpdate = true;
  }
}
