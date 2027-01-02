// くろがね村の見た目。はじめて船でわたる時に作る。場所と住人の決まりは kuro.js
// 建物も地面も、さびる前の色で作ってある。さびは材質が上から重ね、妖をしずめると、その場所から 輪が広がるように 落ちていく
import { place } from './mapart.js';
import * as THREE from 'three';
import { gaze, Sift } from './scatter.js';
import { BROOK, DECK, GATE, HOUSES, KX, LAIRS, PALS, PIER, PROPS, SEA, STONE, TREES, brook, coast, kuroY, resolve } from './kuro.js';
import { groundDetail } from './detail.js';
import { Youkai } from './youkai.js';
import { addOutline, toonMaterial } from './toon.js';

const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, Y = (x, z) => kuroY(KX + x, z), lerp = (a, b, t) => a + (b - a) * t, tmp = new THREE.Color(), tm2 = new THREE.Color();
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const FULL = 90;                                             // 輪が、島のはしまで とどく大きさ
const uR = { value: new THREE.Vector3() }, uWave = { value: 0 }, uTime = { value: 0 };
const V2 = (q) => `vec2(${q.x.toFixed(1)}, ${q.z.toFixed(1)})`;
// 1=もとの色 0=さびている
const CLEAR = `uniform vec3 uR; uniform float uWave;
float kh2(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float kn2(vec3 x) { vec3 i = floor(x), w = fract(x); w = w * w * (3.0 - 2.0 * w); return mix(mix(mix(kh2(i), kh2(i + vec3(1,0,0)), w.x), mix(kh2(i + vec3(0,1,0)), kh2(i + vec3(1,1,0)), w.x), w.y), mix(mix(kh2(i + vec3(0,0,1)), kh2(i + vec3(1,0,1)), w.x), mix(kh2(i + vec3(0,1,1)), kh2(i + vec3(1,1,1)), w.x), w.y), w.z); }
vec2 kClear(vec2 p) { float n = smoothstep(-10.5, -15.5, p.y + sin(p.x * 0.45) * 0.9), e = smoothstep(-1.4, 1.4, p.x + sin(p.y * 0.42) * 1.2); vec3 w = vec3((1.0 - n) * (1.0 - e), (1.0 - n) * e, n), d = vec3(distance(p, ${V2(LAIRS[0])}), distance(p, ${V2(LAIRS[1])}), distance(p, ${V2(LAIRS[2])})), q = smoothstep(vec3(0.0), vec3(6.0), uR - d); return vec2(dot(w, q), dot(w, q * (1.0 - q) * 4.0)); }`;
// 材質に さびを重ねる。ground=地面（草は枯れ、土は鉄さびの砂になる）
function rusty(m, kind, ground = false, always = false) {
  const f = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r); s.uniforms.uR = always ? { value: new THREE.Vector3() } : uR; s.uniforms.uWave = uWave;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW, vSN;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 kp = vec4(transformed, 1.0); vec3 kq = objectNormal;
      #ifdef USE_INSTANCING
        kp = instanceMatrix * kp; kq = mat3(instanceMatrix) * kq;
      #endif
      vSW = (modelMatrix * kp).xyz - vec3(${KX.toFixed(1)}, 0.0, 0.0); vSN = mat3(modelMatrix) * kq;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSW, vSN;\n${CLEAR}`).replace('#include <opaque_fragment>', 'outgoingLight += kGlow;\n#include <opaque_fragment>').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 kGlow = vec3(0.0);
      { vec2 k = kClear(vSW.xz); float a = 1.0 - k.x; kGlow = vec3(1.0, 0.62, 0.18) * k.y * uWave * 0.9;
        if (a > 0.004) { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.55, 0.15));
          ${ground ? `float n = kn2(vSW * vec3(0.55, 0.2, 0.55) + 3.0) * 0.55 + kn2(vSW * vec3(1.9, 0.4, 1.9)) * 0.28 + kn2(vSW * vec3(6.5, 1.0, 6.5)) * 0.17;
          vec3 dull = mix(vec3(l), c, 0.16) * vec3(0.66, 0.56, 0.50);` : `float n = kn2(vSW * vec3(1.5, 0.42, 1.5) + 9.0) * 0.52 + kn2(vSW * vec3(4.6, 1.5, 4.6)) * 0.30 + kn2(vSW * vec3(15.0, 6.0, 15.0)) * 0.18;
          vec3 dull = mix(vec3(l), c, 0.42) * vec3(0.88, 0.76, 0.66);`}
          float t = mix(1.05, ${ground ? '0.50' : '0.455'}, a), r = smoothstep(t, t + 0.07, n), pit = smoothstep(t + 0.19, t + 0.25, n), rim = r * (1.0 - smoothstep(t + 0.07, t + 0.13, n));
          vec3 rust = mix(vec3(0.36, 0.095, 0.028), ${ground ? 'vec3(0.50, 0.20, 0.075)' : 'vec3(0.80, 0.29, 0.06)'}, smoothstep(0.36, 0.66, kn2(vSW * vec3(2.6, 0.9, 2.6) + 30.0) * 0.6 + n * 0.45)) * (0.55 + 0.85 * sqrt(max(l, 0.0)));
          c = mix(c, dull, smoothstep(0.0, 0.5, a)); c = mix(c, rust, r * ${ground ? '0.72' : '0.94'}); c = mix(c, vec3(0.13, 0.038, 0.022) + 0.10 * l, pit * 0.62); c = mix(c, vec3(0.17, 0.045, 0.02), rim * 0.45); diffuseColor.rgb = c; } }`);
  };
  m.customProgramCacheKey = () => 'kuro' + kind; return m;
}
// 空: さびている間は、鉄さび色の雲が たれこめる。もどると、高い青空に 白い雲
const SKY = `varying vec3 vD; uniform float uT, uK;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }
float fb(vec2 p) { return ns(p) * 0.5 + ns(p * 2.1 + 4.0) * 0.27 + ns(p * 4.3 + 9.0) * 0.15 + ns(p * 8.7) * 0.08; }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.0); vec2 q = d.xz / (y + 0.16) * 1.15;
  float n = fb(q + vec2(uT * 0.012, 0.0)), m = fb(q * 1.7 + vec2(uT * 0.02, n * 1.6)); vec3 bad = mix(vec3(0.62, 0.30, 0.13), vec3(0.24, 0.10, 0.085), smoothstep(0.0, 0.42, y)); bad = mix(bad, vec3(0.185, 0.085, 0.070), smoothstep(0.42, 0.70, m) * 0.75 * smoothstep(0.02, 0.18, y)); bad += vec3(0.50, 0.25, 0.08) * smoothstep(0.52, 0.32, m) * 0.42 * smoothstep(0.03, 0.2, y);
  float sun = distance(d, normalize(vec3(-0.45, 0.42, -0.80))); bad += vec3(0.85, 0.42, 0.12) * (smoothstep(0.085, 0.075, sun) * 0.45 + exp(-sun * 5.0) * 0.30);
  vec3 ok = mix(vec3(0.74, 0.90, 0.97), vec3(0.15, 0.44, 0.86), smoothstep(0.0, 0.60, y)); float c = smoothstep(0.52, 0.66, n) * smoothstep(0.02, 0.14, y); ok = mix(ok, mix(vec3(0.74, 0.83, 0.94), vec3(1.0), smoothstep(0.55, 0.72, m + n * 0.25)), c * 0.92); ok += vec3(1.0, 0.9, 0.6) * (smoothstep(0.075, 0.062, sun) + exp(-sun * 7.0) * 0.35);
  gl_FragColor = vec4(mix(bad, ok, uK), 1.0);
  #include <colorspace_fragment>
}`;
const WATER = `varying vec3 vP; uniform float uT; uniform vec3 uC; ${CLEAR}
void main() { vec2 p = vP.xz; float w = kn2(vec3(p.x * 0.30, uT * 0.35, p.y * 0.9)) * 0.6 + kn2(vec3(p.x * 0.9 - uT * 0.3, uT * 0.3, p.y * 2.4)) * 0.4, far = length(p - uC.xz), r = length((p + vec2(0.0, 3.0)) * vec2(1.0, 0.957)), a = 1.0 - kClear(p).x; a *= smoothstep(95.0, 44.0, r + 6.0 * kn2(vec3(p * 0.14, 2.0)));
  vec3 good = mix(vec3(0.045, 0.34, 0.56), vec3(0.14, 0.60, 0.74), w), bad = mix(vec3(0.27, 0.085, 0.035), vec3(0.50, 0.19, 0.065), w); good = mix(good, vec3(0.36, 0.80, 0.80), smoothstep(54.0, 44.0, r) * 0.6); good += vec3(0.5, 0.55, 0.5) * smoothstep(0.72, 0.80, w); bad += vec3(0.42, 0.22, 0.10) * smoothstep(0.72, 0.80, w); vec3 open = mix(good, mix(vec3(0.13, 0.13, 0.15), vec3(0.30, 0.24, 0.22), w), 1.0 - min(1.0, dot(uR, vec3(0.0037)))), c = mix(open, bad, a);
  c = mix(c, mix(vec3(0.56, 0.27, 0.12), vec3(0.72, 0.89, 0.96), min(1.0, dot(uR, vec3(0.0037)))), smoothstep(70.0, 215.0, far)); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
const STREAM = `varying vec2 vU; varying vec3 vP; uniform float uT; ${CLEAR}
void main() { float w = kn2(vec3(vU.x * 5.0, vU.y * 1.3 - uT * 1.6, 1.0)) * 0.6 + kn2(vec3(vU.x * 11.0, vU.y * 3.0 - uT * 2.6, 4.0)) * 0.4, e = smoothstep(0.30, 0.5, abs(vU.x - 0.5)); vec3 good = mix(vec3(0.10, 0.48, 0.72), vec3(0.45, 0.85, 0.94), w) + step(0.66, w + e * 0.28) * 0.35, bad = mix(vec3(0.30, 0.09, 0.03), vec3(0.62, 0.25, 0.08), w); gl_FragColor = vec4(mix(bad, good, kClear(vP.xz).x), 1.0);
  #include <colorspace_fragment>
}`;
const zoneOf = (x, z) => (z < -13 ? 2 : x < 0 ? 0 : 1);
export class Kuro {
  constructor(world, parts) {
    this.w = world; this.p = parts; this.t = 0; this.off = [false, false, false]; this.r = [0, 0, 0]; const g = this.g = new THREE.Group(); g.position.x = KX; g.visible = false; world.scene.add(g);
    this.m = rusty(toonMaterial({ vertexColors: true }), 'wall'); this.plain = toonMaterial({ vertexColors: true }); this.arena = rusty(toonMaterial({ vertexColors: true }), 'arena', false, true); this.lamps = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0x20120f, vertexColors: true, fog: false }));
    this.glow = canvas(128, 128, (q) => { const k = q.createRadialGradient(64, 64, 2, 64, 64, 64); k.addColorStop(0, '#ffffffc0'); k.addColorStop(0.4, '#ffffff44'); k.addColorStop(1, '#ffffff00'); q.fillStyle = k; q.fillRect(0, 0, 128, 128); });
    const V = `varying vec3 vD, vP; varying vec2 vU; void main() { vD = position; vU = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz - vec3(${KX.toFixed(1)}, 0.0, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(240, 40, 24), new THREE.ShaderMaterial({ uniforms: this.su = { uT: uTime, uK: { value: 0 } }, vertexShader: V, fragmentShader: SKY, side: THREE.BackSide, depthWrite: false })); this.dome.renderOrder = -9; g.add(this.dome);
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(232, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.wu = { uT: uTime, uC: { value: new THREE.Vector3() }, uR, uWave }, vertexShader: V, fragmentShader: WATER })); this.sea.position.y = SEA; g.add(this.sea);
    this.land(); this.stream(V); this.build(); this.plants(); this.dust(); this.smoke(); this.map = document.createElement('canvas'); this.paint();
    this.pals = PALS.map((q) => { const y = new Youkai(q.id, q.form, false); y.obj.scale.setScalar(q.k); y.obj.position.set(q.x, Y(q.x, q.z), q.z); y.obj.rotation.y = q.rot; y.obj.visible = false; g.add(y.obj); return { y, q, hop: 3 }; });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, depthWrite: false })); this.ring.visible = false; g.add(this.ring); this.toll = 99;
  }
  mesh(geo, m = this.m, line = 2) { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; const c = geo.attributes.color; if (line) addOutline(o, line, (i) => c.getW(i)); return o; }
  put(id, x, z, rot, y = Y(x, z), s = 1) { const geo = this.p['kr_' + id], o = geo ? this.mesh(geo) : new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2).translate(0, 1, 0), this.plain), e = this.p['glow_' + id]; o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(s); if (e) o.add(new THREE.Mesh(e, this.lamps[zoneOf(x, z)])); this.g.add(o); return o; }
  many(id, list, line = 1.8) { const geo = this.p['kr_' + id]; if (!geo) return null; const o = new THREE.InstancedMesh(geo, this.m, list.length), k = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); list.forEach(([x, z, a, s], i) => o.setMatrixAt(i, k.compose(new THREE.Vector3(x, Y(x, z), z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s)))); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const c = geo.attributes.color; if (line) addOutline(o, line, (i) => c.getW(i)); this.g.add(o); (this.sets ??= []).push(new Sift(o)); return o; }
  halo(x, y, z, s, c, k, zone) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 })); o.position.set(x, y, z); o.scale.setScalar(s); this.g.add(o); (this.halos ??= []).push([o, k, zone]); return o; }
  // 地面。さびる前の色の絵に、草の葉と小石の細かさを重ねる
  land() {
    const W = 118, X0 = -59, Z0 = -60, k = 15, n = W * k, X = (v) => (v - X0) * k, Z = (v) => (v - Z0) * k, r = rng(41), tex = canvas(n, n, (g) => {
      g.fillStyle = '#7fd458'; g.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { g.fillStyle = ['#70c84c', '#92e268', '#84d85c'][i % 3]; g.beginPath(); g.ellipse(r() * n, r() * n, 18 + r() * 42, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
      const q = g.getImageData(0, 0, n, n), a = q.data; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X0 + i / k, z = Z0 + j / k; if (coast(x, z) > 12) continue; const e = coast(x, z) + 0.9 * Math.sin(x * 0.7) * Math.cos(z * 0.6), t = Math.min(1, Math.max(0, (8.6 - e) / 1.6)), w = Math.min(1, Math.max(0, (0.8 - e) / 1.5)), o = (j * n + i) * 4; for (const [c, col] of [[0, 246], [1, 228], [2, 178]]) a[o + c] = lerp(lerp(a[o + c], col, t), [196, 176, 132][c], w); } g.putImageData(q, 0, 0);
      g.lineCap = g.lineJoin = 'round'; const way = (p, w) => { for (const [v, c] of [[w + 0.5, '#a07a4e'], [w, '#e4c88e'], [w * 0.55, '#eed6a0']]) { g.lineWidth = v * k; g.strokeStyle = c; g.beginPath(); p.forEach(([x, z], i) => (i ? g.quadraticCurveTo(X(p[i - 1][0]), Z(p[i - 1][1]), X((p[i - 1][0] + x) / 2), Z((p[i - 1][1] + z) / 2)) : g.moveTo(X(x), Z(z)))); g.lineTo(X(p.at(-1)[0]), Z(p.at(-1)[1])); g.stroke(); } };
      for (const s of [-1, 1]) { way([[0, 24], [s * 5, 22.5], [s * 9, 22]], 2.0); way([[s * 3, 10], [s * 9, 11.5], [s * 13, 11.5]], 2.0); way([[s * 3, 2], [s * 10, -1], [s * 17, -1], [s * 25, -1]], 2.7); way([[s * 2, -3], [s * 7, -7], [s * 11, -8.5]], 1.9); } way([[0, 43], [0.6, 34], [-0.6, 26], [0, 18], [0, 6]], 3.6); way([[0, 2], [0.8, -7], [-0.7, -15], [0, -23], [0, -30]], 3.6);
      const slab = (x, z, s, c) => { g.save(); g.translate(X(x), Z(z)); g.rotate((r() - 0.5) * 0.3); g.fillStyle = '#6b6a80'; g.beginPath(); g.roundRect(-s * 0.55 * k - 2, -s * 0.4 * k - 1, s * 1.1 * k + 4, s * 0.8 * k + 5, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-s * 0.55 * k, -s * 0.4 * k, s * 1.1 * k, s * 0.8 * k, 6); g.fill(); g.fillStyle = '#ffffff26'; g.fillRect(-s * 0.45 * k, -s * 0.34 * k, s * 0.9 * k, 3); g.restore(); }, tone = () => ['#b9b8ca', '#a9a8bc', '#c8c7d6', '#b0afc4'][r() * 4 | 0];
      for (let z = 30; z > 13; z -= 1.15) for (const x of [-1, 0.2, 1.3]) slab(x + (r() - 0.5) * 0.3, z + (r() - 0.5) * 0.25, 1.0 + r() * 0.25, tone()); for (let z = -2; z > -30; z -= 1.15) for (const x of [-1, 0.2, 1.3]) slab(x + (r() - 0.5) * 0.3, z + (r() - 0.5) * 0.25, 1.0 + r() * 0.25, tone());
      g.fillStyle = '#6b6a80'; g.beginPath(); g.arc(X(STONE.x), Z(STONE.z), 6.7 * k, 0, 7); g.fill(); for (let ring = 2; ring < 6.4; ring += 0.9) { const c = Math.round(ring * 6.283 / 1.15); for (let i = 0; i < c; i++) { const a = i / c * 6.283 + ring, b = a + 6.283 / c - 0.05 / ring * 2; g.fillStyle = ring > 5.5 ? (i % 2 ? '#4a5f8c' : '#d9b04a') : tone(); g.beginPath(); g.arc(X(STONE.x), Z(STONE.z), (ring + 0.82) * k, a, b); g.arc(X(STONE.x), Z(STONE.z), ring * k, b, a, true); g.fill(); } }
      g.fillStyle = '#8c8698'; g.beginPath(); g.ellipse(X(0), Z(-28.5), 9 * k, 4 * k, 0, 0, 7); g.fill(); for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = Math.sqrt(r()); slab(Math.cos(a) * d * 8.2, -28.5 + Math.sin(a) * d * 3.4, 0.9 + r() * 0.3, tone()); }
      g.lineWidth = 3.0 * k; g.strokeStyle = '#b9a884'; g.beginPath(); for (const [x, z] of BROOK) g.lineTo(X(x), Z(z)); g.stroke(); g.lineWidth = 2.2 * k; g.strokeStyle = '#7d8a8a'; g.stroke();
      for (const [, x, z, , l] of HOUSES) { const e = g.createRadialGradient(X(x), Z(z), 2 * k, X(x), Z(z), (l.length > 3 ? 9 : 5.4) * k); e.addColorStop(0, '#3a2a4a66'); e.addColorStop(1, '#3a2a4a00'); g.fillStyle = e; g.fillRect(X(x) - 10 * k, Z(z) - 10 * k, 20 * k, 20 * k); }
    });
    this.art = tex.image; const S = 0.85, N = Math.round(W / S), geo = new THREE.PlaneGeometry(W, W, N, N).rotateX(-Math.PI / 2).translate(0, 0, Z0 + W / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Y(p.getX(i), p.getZ(i)) - (Math.abs(p.getX(i)) < 2.4 && p.getZ(i) > PIER.z0 - 1 ? 0.35 : 0)); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, rusty(groundDetail(toonMaterial({ map: tex })), 'land', true)); o.receiveShadow = true; this.g.add(o);
  }
  stream(V) {
    const c = new THREE.CatmullRomCurve3(BROOK.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = 70, pos = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const a = c.getPointAt(i / n), t = c.getTangentAt(i / n); for (const s of [-1, 1]) { const x = a.x - t.z * s * 1.25, z = a.z + t.x * s * 1.25; pos.push(x, Math.max(SEA + 0.03, Y(a.x, a.z) + 0.30), z); uv.push(s / 2 + 0.5, i / n * 62); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uT: uTime, uR, uWave }, vertexShader: V, fragmentShader: STREAM, side: THREE.DoubleSide })); this.g.add(o);
  }
  build() {
    for (const [id, x, z, r] of HOUSES) { const o = this.put(id, x, z, r, Y(x, z) - (id === 'forge' ? 0 : 0.08)); if (id === 'yagura' && this.p.kr_hansho) { const b = this.bell = this.mesh(this.p.kr_hansho); b.position.set(0, 9.7, 0); o.add(b); } if (id.startsWith('house') && this.p.kr_vane && id !== 'house_b') { const v = this.mesh(this.p.kr_vane, this.m, 1.6), h = id === 'house_a' ? [1.5, 5.45, -0.7] : [0, 7.35, 0]; v.position.set(...h); o.add(v); (this.vanes ??= []).push(v); } }
    for (const [id, x, z, r] of PROPS) { const o = this.put(id, x, z, r); if (id === 'boat') { o.rotation.z = 0.16; o.position.y -= 0.12; } }
    this.put('stone', STONE.x, STONE.z, 0); this.put('gate', GATE.x, GATE.z, 0); this.wheel = this.put('wheel', 7.95, -36.4, 0, Y(6, -36.4) + 1.55);
    const r = rng(8), lamps = [[-2.9, 26, 0], [2.9, 20.5, 3.14], [-2.9, 15.5, 0], [-9.5, 0.9, -1.57], [9.5, 0.9, -1.57], [-16.5, 0.9, -1.57], [16.5, 0.9, -1.57], [-2.9, -6, 0], [2.9, -11, 3.14], [-2.9, -16.5, 0], [-7.6, -27, 0], [7.4, -22, 3.14]], geo = this.p.glow_lamp; this.many('lamp', lamps.map(([x, z, a]) => [x, z, a, 1]), 1.6);
    for (const [x, z, a] of lamps) { const k = zoneOf(x, z), X = x + 0.62 * Math.cos(a), Z = z - 0.62 * Math.sin(a), h = Y(x, z); if (geo) { const o = new THREE.Mesh(geo, this.lamps[k]); o.position.set(x, h, z); o.rotation.y = a; this.g.add(o); } this.halo(X, h + 2.35, Z, 2.6, 0xffb050, 0.5, k); }
    this.halo(0, Y(0, -33) + 2.6, -31.6, 9, 0xff7a2a, 0.75, 2); this.halo(0, Y(0, 6) + 3.2, 6.9, 4.5, 0x8fd0ff, 0.5, 0);
    const fence = []; for (const s of [-1, 1]) { for (let x = 4.8; x < 15; x += 2.02) fence.push([s * x, 31, 0, 1]); for (let z = -4; z > -13; z -= 2.02) fence.push([s * 3.9, z, 1.571, 1]); } this.many('fence', fence, 1.6);
    // 桟橋と、むかえの船。世界の部品を、村の材質で
    const a = this.w.a; if (a.pier) { const z = (PIER.z0 + PIER.z1) / 2, k = new THREE.Box3().setFromBufferAttribute(a.pier.attributes.position), o = this.mesh(a.pier); o.scale.z = (PIER.z1 - PIER.z0 + 0.6) / (k.max.z - k.min.z); o.position.set(0, DECK, z); this.g.add(o); } if (a.boat) { const o = this.boat = this.mesh(a.boat, this.plain); o.position.set(2.5, SEA - 0.05, PIER.z1 - 3); o.rotation.y = Math.PI; this.g.add(o); }
    if (this.p.kr_kite) { const o = this.kite = this.mesh(this.p.kr_kite, this.m, 1.8); this.string = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xfff6e0, fog: false })); this.string.frustumCulled = false; this.g.add(o, this.string); }
    if (this.p.glow_stone) { const o = new THREE.Mesh(this.p.glow_stone, this.mark = new THREE.MeshBasicMaterial({ color: 0x2a1410, fog: false })); o.position.set(STONE.x, Y(STONE.x, STONE.z), STONE.z); this.g.children.find((q) => q.geometry === this.p.kr_stone)?.children.filter((q) => q.geometry === this.p.glow_stone).forEach((q) => q.removeFromParent()); this.g.add(o); } void r;
    // 村をかこむ岩山
    const rocks = [[-27, -27, 2.6], [-20, -37, 2.3], [-33, -18, 1.9], [23, -36, 2.5], [31, -28, 2.1], [14, -45, 1.9], [-11, -45, 2.0], [-38, -8, 1.3], [39, -9, 1.4], [-36, 20, 1.0], [37, 19, 1.1], [-27, 31, 0.8], [29, 29, 0.9]]; if (a.boulder) for (const [x, z, s] of rocks) { const o = this.mesh(a.boulder, this.m, 2.2); o.position.set(x, Y(x, z) - 0.5 * s, z); o.scale.set(s, s * 1.35, s); o.rotation.y = x; this.g.add(o); }
  }
  plants() {
    const r = rng(17); this.many('tree', TREES.map(([x, z, s]) => [x, z, x * 2, s])); this.leafed = TREES.map(([x, z, s]) => ({ x, z, s, y: Y(x, z), k: zoneOf(x, z) })); const geo = this.p.kr_leaf; if (geo) { const o = this.leaf = new THREE.InstancedMesh(geo, this.m, TREES.length); o.frustumCulled = false; o.castShadow = true; const c = geo.attributes.color; addOutline(o, 1.8, (i) => c.getW(i)); this.g.add(o); this.sets.push(this.leafs = new Sift(o)); } this.leaves();
    const a = this.w.a, spot = (n, f) => { const l = []; for (let i = 0; i < 9000 && l.length < n; i++) { const x = (r() - 0.5) * 88, z = -47 + r() * 88; if (coast(x, z) < 9 || brook(x, z) < 2 || Math.hypot(x, z - 6) < 7.4 || Math.abs(x) < 2.8 || (Math.abs(z + 1) < 2.4 && Math.abs(x) < 27) || HOUSES.some((h) => Math.hypot(x - h[1], z - h[2]) < (h[0] === 'forge' ? 9.5 : 4.4)) || (Math.abs(z + 28.5) < 4.6 && Math.abs(x) < 9.5)) continue; if (f && !f(x, z)) continue; l.push([x, z, r() * 6.3, 0.8 + r() * 0.7]); } return l; };
    const inst = (g, l, line) => { if (!g || !l.length) return; const was = this.p.kr_tmp; this.p.kr_tmp = g; const o = this.many('tmp', l, line); this.p.kr_tmp = was; if (o && !line) o.castShadow = false; return o; };
    inst(a.grass, spot(520), 0); inst(a.rock, spot(26), 1.6); inst(a.bush, spot(16), 1.8); const fl = (n, q) => { const o = inst(a[n], spot(q), 0); if (o) { o.visible = false; (this.blooms ??= []).push(o); } }; fl('flower_r', 46); fl('flower_w', 60);
  }
  // 木の葉。さびている間は 枝だけ。色がもどると、ふくらんで しげる
  leaves() { const o = this.leaf; if (!o) return; const k = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), c = new THREE.Vector3(); this.leafed.forEach((e, i) => { const l = LAIRS[e.k], t = Math.min(1, Math.max(0, (this.r[e.k] - Math.hypot(e.x - l.x, e.z - l.z)) / 9)), s = e.s * (t ? 0.25 + 0.75 * t * (1 + 0.25 * Math.sin(t * 3.14)) : 0.001); o.setMatrixAt(i, k.compose(v.set(e.x, e.y + e.s * 3.4 * (1 - s / e.s), e.z), q.setFromAxisAngle(up, e.x * 2), c.set(s, s, s))); }); o.instanceMatrix.needsUpdate = true; this.leafs.take(); this.seenAt = null; }
  // 風にまう さびの粉。もどった村では、花びらに かわる
  dust() { const n = 260, r = rng(5), a = new Float32Array(n * 3); this.bits = [...Array(n)].map(() => [r() * 40, r() * 11, r() * 40, 0.4 + r(), r() * 6]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.specks = new THREE.Points(g, new THREE.PointsMaterial({ map: this.glow, size: 0.20, transparent: true, depthWrite: false, fog: false })); this.specks.frustumCulled = false; this.g.add(this.specks); }
  // 煙突と たたら場の けむり
  smoke() { const t = canvas(64, 64, (g) => { const k = g.createRadialGradient(32, 32, 4, 32, 32, 31); k.addColorStop(0, '#ffffffd0'); k.addColorStop(0.7, '#ffffff80'); k.addColorStop(1, '#ffffff00'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }); this.puffs = []; const turn = (h, a, b) => [h[1] + a * Math.cos(h[3]) + b * Math.sin(h[3]), h[2] - a * Math.sin(h[3]) + b * Math.cos(h[3])]; for (const h of HOUSES) { const at = h[0] === 'forge' ? [[-4.2, -0.8, 10.6, 1.9], [4.2, -0.8, 10.6, 1.9]] : h[0] === 'house_a' ? [[1.5, -0.7, 5.6, 0.8]] : []; for (const [a, b, y, s] of at) { const [x, z] = turn(h, a, b); for (let i = 0; i < 6; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 })); this.g.add(o); this.puffs.push({ o, x, z, y: Y(h[1], h[2]) + y, s, t: i / 6, k: zoneOf(h[1], h[2]) }); } } } }
  // off=さびが落ちた一帯。now=すぐに その姿にする（すでに終わった物語）。そうでなければ、輪が広がる
  set(off, now) { this.off = [...off]; if (now) { off.forEach((on, i) => (this.r[i] = on ? FULL : 0)); this.leaves(); this.sync(); this.paint(); } }
  get busy() { return this.off.some((on, i) => on && this.r[i] < FULL); }
  sync() { uR.value.set(...this.r); const n = this.r.reduce((a, b) => a + b, 0) / FULL / 3; this.k = n; this.su.uK.value = n * n * (3 - 2 * n); this.lamps.forEach((m, i) => m.color.setHex(0x20120f).lerp(tmp.setHex(i === 2 ? 0xff9a3a : 0xffd68a), Math.min(1, this.r[i] / 30))); this.mark?.color.setHex(0x2a1410).lerp(tmp.setHex(0xbfe8ff), Math.min(1, this.r[0] / 40)); for (const o of this.blooms || []) o.visible = n > 0.99; }
  ringBell(f) { if (this.toll < 1.5) return false; this.toll = 0; f(); return true; }
  resolve(p, r = 0.36) { resolve(p, r, this.off); for (const q of this.w.rounds) if (q.x < -2300 && q.x > -2800) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz), w = q.r + r; if (d < w) { p.x = q.x + (dx / d || 0) * w; p.z = q.z + (dz / d || 1) * w; } } return p; }
  // 名前を わすれている人は、さびた色に くすむ
  dull(root, on) { root.traverse((o) => { if (!o.isMesh || o.name === 'line' || o.name === 'facepaint') return; o.userData.fine ??= o.material; o.material = on ? (this.grim ??= toonMaterial({ vertexColors: true, color: 0xb58468 })) : o.userData.fine; }); }
  mood() { const k = this.su.uK.value, mix = (a, b) => tmp.setHex(a).lerp(tm2.setHex(b), k).getHex(); return { sky: mix(0x6a3420, 0xa8d8f0), fog: mix(0x8a4c2c, 0xbfe2f0), near: lerp(30, 70, k), far: lerp(150, 260, k), key: mix(0xffc890, 0xfff2dc), k: lerp(1.75, 2.2, k), hemi: mix(0xe0b898, 0xdfeaff), low: mix(0x7a4430, 0xb8a078), h: lerp(1.45, 1.75, k) }; }
  paint() {
    const k = 8, n = 130, c = this.map; c.width = c.height = n * k; const g = c.getContext('2d'), X = (v) => (v + n / 2) * k, lane = (v) => (v - 0) * k, done = this.off.every(Boolean); g.fillStyle = done ? '#3fa9d8' : '#5c4a4a'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = done ? '#7fd0ec' : '#84645a'; g.lineWidth = 5; for (let i = 0; i < 52; i++) { const x = (i * 197) % (n * k), y = (i * 331) % (n * k); g.beginPath(); g.arc(x, y, 20, 3.6, 5.8); g.stroke(); }
    const shore = (m) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.2832; let d = 20; while (coast(Math.cos(a) * d, Math.sin(a) * d) > m && d < 70) d += 0.4; g.lineTo(X(Math.cos(a) * d), X(Math.sin(a) * d)); } g.closePath(); }; for (const [m, col] of [[-1.5, done ? '#8fe0ea' : '#8a5038'], [0, '#2a1626'], [1, '#f2dfae']]) { g.fillStyle = col; shore(m); g.fill(); }
    g.save(); shore(5); g.clip(); const side = [['#b4c98a', -65, -14, 65, 79], ['#b4c98a', 0, -14, 65, 79], ['#b4c98a', -65, -65, 130, 51]]; side.forEach(([, x, z, w, h], i) => { g.fillStyle = this.off[i] ? '#8cd866' : '#8f6a50'; g.fillRect(X(x), X(z), lane(w), lane(h)); if (!this.off[i]) { const r = rng(i + 3); for (let q = 0; q < 130; q++) { g.fillStyle = ['#8a4424', '#c0703c', '#6e4a38'][q % 3] + '99'; g.beginPath(); g.ellipse(X(x + r() * w), X(z + r() * h), 6 + r() * 16, 4 + r() * 9, r() * 3, 0, 7); g.fill(); } } }); g.restore();
    g.lineCap = g.lineJoin = 'round'; const line = (p, w, col) => { g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); for (const [x, z] of p) g.lineTo(X(x), X(z)); g.stroke(); }; line(BROOK, 1.8, this.off[2] ? '#4fb4e4' : '#6a2c18'); for (const [w, col] of [[4.2, '#7a5636'], [2.9, '#f0d9a2']]) { line([[0, 50], [0, -28]], w, col); line([[-25, -1], [25, -1]], w * 0.85, col); line([[-10, 22], [10, 22]], w * 0.7, col); line([[-14, 11.5], [14, 11.5]], w * 0.7, col); line([[0, -3], [-11, -9]], w * 0.7, col); line([[0, -3], [11, -9]], w * 0.7, col); } line([[0, 42], [0, 55]], 3, '#8a5a34');
    g.fillStyle = '#7a7990'; g.strokeStyle = '#2a1626'; g.lineWidth = 6; g.beginPath(); g.arc(X(0), X(6), 5.4 * k, 0, 7); g.fill(); g.stroke(); g.fillStyle = this.off[0] ? '#bfe8ff' : '#a06a4a'; g.beginPath(); g.arc(X(0), X(6), 2.2 * k, 0, 7); g.fill(); g.stroke();
    for (const [id, x, z, r, l] of [...HOUSES].sort((a, b) => a[2] - b[2])) { const on = this.off[zoneOf(x, z)]; if (on) { const [n, s] = { ice: ['kuro:himuro', 0.95], yagura: ['kuro:yagura', 1.05], forge: ['kuro:tatara', 1.5] }[id] || ['ie', 0.72]; place(g, n, X(x), X(z) + 20 * s, s); continue; } const w = id === 'forge' ? 13.5 : 6, h = id === 'forge' ? 8 : 5; g.save(); g.translate(X(x), X(z)); g.rotate(-r); g.fillStyle = on ? { ice: '#a8dcf4', yagura: '#e2573f', forge: '#f08a3a' }[id] || '#4b6aa8' : '#6e3420'; g.lineWidth = 6; g.beginPath(); g.roundRect(-w / 2 * k, -h / 2 * k, w * k, h * k, 10); g.fill(); g.stroke(); g.fillStyle = '#ffffff30'; g.fillRect(-w / 2 * k + 6, -h / 2 * k + 6, w * k - 12, 8); g.restore(); void l; }
    g.textAlign = 'center'; for (const [t, x, z] of this.off.every(Boolean) ? [] : [['氷室', -30, 5.6], ['火の見やぐら', 31, 5.6], ['たたら場', 0, -43.5]]) { g.font = '900 27px Mawari, sans-serif'; g.lineWidth = 8; g.strokeStyle = '#2a1626'; g.strokeText(t, X(x), X(z)); g.fillStyle = '#fff6da'; g.fillText(t, X(x), X(z)); }
  }
  crowd(on) { for (const q of this.pals) { const show = on && this.off[q.q.zone] && this.r[q.q.zone] > 30; if (show === q.on) continue; q.on = show; q.y.obj.visible = show; show ? q.y.wake() : q.y.sleep(); } }
  update(dt, p, cam) {
    this.g.visible = !!p; this.crowd(!!p); if (!p) return; this.seenAt = gaze(this.seenAt, cam, p.x - KX, p.z, this.sets); const t = this.t += dt; uTime.value = t; this.wu.uC.value.set(cam.position.x - KX, 0, cam.position.z); this.dome.position.set(cam.position.x - KX, 0, cam.position.z);
    if (this.busy) { uWave.value = 1; this.off.forEach((on, i) => { if (on && this.r[i] < FULL) this.r[i] = Math.min(FULL, this.r[i] + dt * (7 + this.r[i] * 0.42)); }); this.sync(); this.leaves(); if (!this.busy) this.paint(); } else if (uWave.value > 0) uWave.value = Math.max(0, uWave.value - dt);
    const lit = (k) => Math.min(1, this.r[k] / 30); for (const [o, k, z] of this.halos) o.material.opacity = k * lit(z) * (0.9 + 0.1 * Math.sin(t * 5 + o.position.x));
    const north = lit(2), dx = p.x - KX; if (this.wheel) this.wheel.rotation.x += dt * 0.7 * north; for (const [i, v] of (this.vanes || []).entries()) v.rotation.y = this.k > 0.2 ? Math.sin(t * 0.5 + i * 2) * 0.9 + 0.5 : 0.7 + i;
    this.toll += dt; if (this.bell) { this.bell.rotation.x = this.toll < 6 ? 0.34 * Math.exp(-this.toll * 0.6) * Math.sin(this.toll * 5) : 0; const u = this.toll / 2.2; this.ring.visible = u < 1; if (u < 1) { this.ring.position.set(29.5, Y(29.5, -1) + 8.6, -1); this.ring.scale.setScalar(1 + 12 * u); this.ring.material.opacity = 0.8 * (1 - u); } }
    if (this.boat) { this.boat.position.y = SEA - 0.05 + 0.06 * Math.sin(t * 0.9); this.boat.rotation.z = 0.02 * Math.sin(t * 0.7); }
    if (this.kite) { const u = north, x = lerp(5.6, 9 + 2.5 * Math.sin(t * 0.5), u), z = lerp(-33.0, -27 + 1.5 * Math.cos(t * 0.37), u), y = lerp(Y(0, -33) + 4.7, 15.5 + 0.9 * Math.sin(t * 0.8), u); this.kite.position.set(x, y, z); this.kite.rotation.set(lerp(-0.9, 0.35, u), lerp(0.5, 0.3 * Math.sin(t * 0.5), u), lerp(0.7, 0.14 * Math.sin(t * 1.1), u)); this.kite.scale.setScalar(1.15); this.string.visible = u > 0.5; if (this.string.visible) { const a = this.string.geometry.attributes.position, h = [4.9, Y(4.6, -20.6) + 1.0, -20.4]; for (let i = 0; i < 24; i++) { const k = i / 23; a.setXYZ(i, lerp(h[0], x, k), lerp(h[1], y + 0.8, k) - Math.sin(k * 3.14) * 1.4, lerp(h[2], z, k)); } a.needsUpdate = true; } }
    const a = this.specks.geometry.attributes.position, w = (v, c) => c + ((v - c) % 40 + 60) % 40 - 20, good = this.su.uK.value; this.bits.forEach(([x, y, z, v, q], i) => { const X = w(x + t * v * 1.3, dx), Z = w(z + Math.sin(t * 0.4 + q) * 1.2, p.z); a.setXYZ(i, X, Math.max(Y(X, Z), SEA) + (good > 0.5 ? ((y - t * v * 0.5) % 11 + 11) % 11 : y + Math.sin(t * v + q) * 0.5) + 0.1, Z); }); a.needsUpdate = true; this.specks.material.color.setHex(good > 0.5 ? 0xffd0e0 : 0xe8823a); this.specks.material.opacity = good > 0.5 ? 0.7 : 0.62;
    for (const q of this.puffs) { q.t = (q.t + dt * 0.17) % 1; const on = lit(q.k); q.o.material.opacity = on * 0.55 * Math.sin(q.t * 3.14); q.o.position.set(q.x + q.t * 2.2 * q.s, q.y + q.t * 5 * q.s, q.z + 0.3 * Math.sin(t + q.t * 6)); q.o.scale.setScalar(q.s * (0.8 + 1.6 * q.t)); }
    for (const q of this.pals) if (q.on) { const x = dx - q.q.x, z = p.z - q.q.z, l = Math.hypot(x, z); if ((q.hop -= dt) < 0) { q.hop = 5 + Math.random() * 6; q.y.cheer(); } const e = (l < 4 ? Math.atan2(x, z) : q.q.rot) - q.y.obj.rotation.y; q.y.obj.rotation.y += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 5); q.y.update(dt); }
  }
}
