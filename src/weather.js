// 島の天気。季節の主が目ざめると、西は炎天、東は吹雪、さかい目は嵐。しずまると春の花ふぶきになる
// 地面・草木・屋根の色は、材質の中で場所ごとに変える（物は増やさない）。ふる物は1枚の点の集まりで、動きは絵の計算だけで出す
import * as THREE from 'three';

// uSe: 炎天・雪・さかい目の x・春　　さかい目は、里のまん中から塔の方へ ななめに走る
export const SKEW = 0.3, seasonUniforms = { uSe: { value: new THREE.Vector4(0, 0, 0, 0) } };
export const sideAt = (x, z, edge = 0) => { const t = Math.min(1, Math.max(0, (x - edge + z * SKEW + 9) / 18)); return t * t * (3 - 2 * t); };   // 0=夏の側 1=冬の側
// still: 季節の色はのせず、模様に使う座標（vSW・vSN）だけ渡す
export function seasoned(m, name, still = false) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.();
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); Object.assign(s.uniforms, seasonUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW, vSN;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 sp = vec4(transformed, 1.0); vec3 sn = objectNormal;
        #ifdef USE_INSTANCING
          sp = instanceMatrix * sp; sn = mat3(instanceMatrix) * sn;
        #endif
        vSW = (modelMatrix * sp).xyz; vSN = mat3(modelMatrix) * sn; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW, vSN; uniform vec4 uSe;').replace('#include <color_fragment>', `#include <color_fragment>
      if (${still ? 'false && ' : ''}uSe.x + uSe.y + uSe.w > 0.002 && abs(vSW.x) < 300.0) {
        float w = sin(vSW.x * 0.9 + vSW.z * 0.6) * 0.5 + sin(vSW.x * 0.37 - vSW.z * 0.81) * 0.5, side = smoothstep(-5.0, 5.0, vSW.x - uSe.z + vSW.z * ${SKEW.toFixed(2)} + w * 2.6);
        vec3 c = diffuseColor.rgb; float g = smoothstep(1.02, 1.32, c.g / max(max(c.r, c.b), 0.01)), l = dot(c, vec3(0.3, 0.6, 0.1)), ho = uSe.x * (1.0 - side), co = uSe.y * side;
        c = mix(c, mix(vec3(1.62, 0.62, 0.24), vec3(1.46, 0.88, 0.30), smoothstep(0.26, 0.62, l + w * 0.07)) * (l + 0.05), ho * g * (0.62 + 0.24 * w)); c = mix(c, c * vec3(1.12, 0.94, 0.80), ho * (1.0 - g) * 0.7);
        float up = smoothstep(0.22, 0.52, normalize(vSN).y + w * 0.10); c = mix(c, vec3(l) * vec3(0.86, 1.0, 1.22), co * 0.42); c = mix(c, vec3(0.86, 0.93, 1.0), co * up * 0.95);
        vec2 q = vSW.xz * 2.6, i = floor(q); float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5); vec2 o = vec2(fract(h * 7.3), fract(h * 13.7)) * 0.6 + 0.2;
        c = mix(c, h > 0.5 ? vec3(1.0, 0.52, 0.66) : vec3(1.0, 0.93, 0.95), uSe.w * g * step(0.35, fract(h * 3.1)) * step(0.5, vSN.y) * smoothstep(0.17, 0.12, distance(fract(q), o)));
        diffuseColor.rgb = c; }`);
  };
  m.customProgramCacheKey = () => `season-${name || key}`; return m;
}

// ふる物。uAm: 火の粉・雪・花びら・雨 の量
const VERT = `attribute vec4 seed; uniform float uT, uPx, uEdge; uniform vec3 uC, uB; uniform vec4 uAm; varying vec4 vK; varying float vR;
void main() {
  vec3 p = position; vec2 xz = uC.xz + (fract(position.xz - uC.xz / uB.xz) - 0.5) * uB.xz;
  float side = step(0.0, xz.x - uEdge + xz.y * ${SKEW.toFixed(2)} + (seed.x - 0.5) * 9.0), k = uAm.z > seed.y ? 2.0 : uAm.w > seed.y ? 3.0 : side > 0.5 ? 1.0 : 0.0;
  float on = k > 2.5 ? 1.0 : k > 1.5 ? 1.0 : step(seed.y, k > 0.5 ? uAm.y : uAm.x * 0.55), v = k > 2.5 ? -9.0 : k > 1.5 ? -0.75 : k > 0.5 ? -1.5 - seed.z : 0.7 + seed.z;
  float y = uC.y + (fract(position.y + v * uT / uB.y - uC.y / uB.y) - 0.5) * uB.y, a = uT * (0.7 + seed.w) + seed.x * 6.28;
  xz += (k > 1.5 ? vec2(sin(a) * 0.9, cos(a * 0.8) * 0.6) : vec2(sin(a), cos(a * 0.7)) * 0.45); 
  vec4 m = viewMatrix * vec4(xz.x, y, xz.y, 1.0); gl_Position = projectionMatrix * m;
  float s = k > 2.5 ? 0.30 : k > 1.5 ? 0.19 : k > 0.5 ? 0.09 + 0.08 * seed.z : 0.07 + 0.05 * seed.z;
  gl_PointSize = on * min(uPx * s / max(0.6, -m.z), uPx * 0.06); vK = vec4(k, on * smoothstep(0.9, 2.4, -m.z), seed.zw); vR = a * 1.7;
}`;
const FRAG = `varying vec4 vK; varying float vR;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); vec4 c;
  if (vK.x > 2.5) { float d = smoothstep(0.10, 0.0, abs(q.x + q.y * 0.08)); c = vec4(0.80, 0.90, 1.0, d * 0.55); }
  else if (vK.x > 1.5) { float s = sin(vR), k = cos(vR); q = mat2(k, -s, s, k) * q; q.x /= 0.45 + 0.4 * abs(sin(vR * 0.7)); float d = length(q * vec2(1.0, 0.92 + 0.35 * q.y)); c = vec4(mix(vec3(1.0, 0.62, 0.74), vec3(1.0, 0.90, 0.94), vK.z), smoothstep(0.95, 0.82, d)); }
  else if (vK.x > 0.5) c = vec4(0.97, 0.99, 1.0, smoothstep(1.0, 0.55, r) * 0.95);
  else c = vec4(mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.86, 0.40), smoothstep(0.7, 0.1, r)), smoothstep(1.0, 0.1, r) * (0.55 + 0.45 * sin(vR * 3.0)));
  c.a *= vK.y; if (c.a < 0.02) discard; gl_FragColor = c;
  #include <colorspace_fragment>
}`;
export class Fall {
  constructor(scene, n = 420, box = [30, 15, 30]) {
    let q = 5; const r = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, p = [], e = []; for (let i = 0; i < n; i++) { p.push(r(), r(), r()); e.push(r(), r(), r(), r()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(e, 4));
    this.u = { uT: { value: 0 }, uPx: { value: 800 }, uEdge: { value: 0 }, uC: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3(...box) }, uAm: { value: new THREE.Vector4() } };
    this.obj = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false })); this.obj.frustumCulled = false; this.obj.renderOrder = 5; this.obj.visible = false; scene.add(this.obj);
  }
  // at: まん中。h: 画面の高さ（点の大きさのもと）
  update(dt, at, cam, h) { const a = this.u.uAm.value; this.obj.visible = a.x + a.y + a.z + a.w > 0.01; if (!this.obj.visible) return; this.u.uT.value = (this.u.uT.value + dt) % 3000; this.u.uC.value.copy(at); this.u.uPx.value = h / (2 * Math.tan(cam.fov * Math.PI / 360)); }
}

// 割れた空。野をかこむ1枚の空に、西の炎天と東の吹雪、さかい目のうずと いなずまを描く
const SKY = `varying vec3 vD; uniform vec4 uA; uniform vec3 uP; uniform float uT, uN, uF, uSplit;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + 1.0), f.x), f.y); }
float fb(vec2 p) { return ns(p) * 0.55 + ns(p * 2.1 + 7.0) * 0.29 + ns(p * 4.3 + 3.0) * 0.16; }
void main() {
  vec3 d = normalize(vD); float up = max(d.y, 0.0); vec2 q = d.xz / (0.22 + up), v = vec2(atan(d.x, -d.z) * 2.6, up * 5.0);
  float n = fb(q * 0.9 + vec2(uT * 0.03, uT * 0.012)), m = fb(vec2(v.x * 1.7 + uT * 0.02, v.y * 2.2)); vec3 w = uP + d * 150.0; float s = (w.x + w.z * 0.06) / 17.0 + (fb(vec2(v.y * 1.9, 2.0)) - 0.5) * 1.5, side = mix(uSplit, smoothstep(-0.55, 0.55, s + (n - 0.5) * 1.1), step(0.01, min(uA.x, uA.y)));
  float t = smoothstep(0.0, 0.62, up); vec3 hot = mix(vec3(1.0, 0.50, 0.17), vec3(0.62, 0.07, 0.05), t), ice = mix(vec3(0.72, 0.86, 1.0), vec3(0.13, 0.27, 0.62), t);
  hot = mix(hot, vec3(1.0, 0.70, 0.34), smoothstep(0.50, 0.62, m) * 0.6); hot = mix(hot, vec3(0.40, 0.04, 0.05), smoothstep(0.56, 0.72, n) * 0.5 * t); ice = mix(ice, vec3(0.95, 0.98, 1.0), smoothstep(0.46, 0.60, m) * 0.6); ice = mix(ice, vec3(0.12, 0.20, 0.46), smoothstep(0.56, 0.72, n) * 0.55 * t);
  vec3 c = mix(hot, ice, side); float e = exp(-s * s * 3.2) * uA.z * min(uA.x, uA.y); c = mix(c, mix(vec3(0.20, 0.13, 0.36), vec3(0.46, 0.34, 0.66), smoothstep(0.40, 0.62, n)), e * 0.86 * smoothstep(0.02, 0.16, up));
  float z = abs(s + (abs(fract(v.y * 1.6) - 0.5) - 0.25) * 0.9 + (abs(fract(v.y * 4.1 + 0.3) - 0.5) - 0.25) * 0.4); c += vec3(0.86, 0.78, 1.0) * (smoothstep(0.045, 0.0, z) + exp(-z * 7.0) * 0.45) * e * (0.35 + 0.65 * uF) * smoothstep(0.03, 0.2, up);
  c = mix(c, c * vec3(0.30, 0.32, 0.52), uN); gl_FragColor = vec4(c, smoothstep(-0.02, 0.07, d.y) * clamp(max(uA.x * (1.0 - side), uA.y * side) * 1.0, 0.0, 1.0));
  #include <colorspace_fragment>
}`;
const mixHex = (a, b, f) => [16, 8, 0].reduce((v, s) => v | Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * f) << s, 0);
const HOT = { sky: 0xff9a4a, fog: 0xffc27a, key: 0xffd9a0, hemi: 0xffe0b8, low: 0xe0a070, tint: 0xffb070 }, ICE = { sky: 0xb4c8e0, fog: 0xd4e2f0, key: 0xdcecff, hemi: 0xd8e8ff, low: 0xa8bce0, tint: 0xc4d8f4 }, GALE = { sky: 0x4a3a78, fog: 0x7a6aa0, key: 0xf0dcff, hemi: 0xb8b0e0, low: 0x8878b0, tint: 0x9088c0 }, SPRING = { sky: 0xa8dcff, fog: 0xffe0ea, key: 0xfff0e0, hemi: 0xffeef4, low: 0xf0c4d8, tint: 0xfff0f4 };
// 野の天気。want（story.js の climate）へ、ゆっくり近づく
export class Weather {
  constructor(scene) {
    this.su = { uA: { value: new THREE.Vector4() }, uP: { value: new THREE.Vector3() }, uT: { value: 0 }, uN: { value: 0 }, uF: { value: 0 }, uSplit: { value: 0 } }; this.sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), new THREE.ShaderMaterial({ uniforms: this.su, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SKY, side: THREE.BackSide, transparent: true, depthWrite: false })); this.sky.renderOrder = -9; this.sky.frustumCulled = false; this.sky.visible = false; scene.add(this.sky);
    this.fall = new Fall(scene); this.now = { heat: 0, cold: 0, storm: 0, spring: 0 }; this.flash = 0; this.next = 5; }
  set(want) { Object.assign(this.now, want); }
  update(dt, want, p, cam, h, out) {
    const n = this.now; for (const k in n) n[k] += ((want[k] || 0) - n[k]) * Math.min(1, dt * 0.9); const on = out && Math.abs(p.x) < 300, u = seasonUniforms.uSe.value; u.set(n.heat, n.cold, 0, n.spring);
    const near = Math.exp(-((p.x + p.z * SKEW) ** 2) / 420); this.gale = on ? n.storm * near : 0;
    if (this.gale > 0.4 && (this.next -= dt) < 0) { this.next = 5 + Math.random() * 6; this.flash = 1; } this.flash = Math.max(0, this.flash - dt * 2.2); const k = this.su; this.sky.visible = on && n.heat + n.cold > 0.02; if (this.sky.visible) { this.sky.position.copy(cam.position); k.uP.value.copy(p); k.uA.value.set(n.heat, n.cold, n.storm, 0); k.uSplit.value = sideAt(p.x, p.z); k.uT.value = (k.uT.value + dt) % 2000; k.uF.value = this.flash; }
    this.fall.u.uAm.value.set(on ? n.heat : 0, on ? n.cold : 0, on ? n.spring * 0.42 : 0, this.gale * 0.4); this.fall.u.uEdge.value = 0; this.at = this.at || new THREE.Vector3(); this.at.set(p.x, 3 + (cam.position.y - 3) * 0.5, p.z); this.fall.update(dt, this.at, cam, h);
  }
  // 時刻の空に、天気の色を重ねる
  tint(o, p) {
    const n = this.now; this.su.uN.value = o.n; if (n.heat + n.cold + n.spring < 0.01 || Math.abs(p.x) > 300) return o; const side = sideAt(p.x, p.z), dim = 1 - 0.55 * o.n, r = { ...o }, lay = (c, k) => { if (k > 0.003) for (const q in c) r[q] = mixHex(r[q], c[q], Math.min(1, k)); };
    const he = n.heat * (1 - side), co = n.cold * side, g = this.gale * 0.85; lay(HOT, he * 0.85 * dim); lay(ICE, co * 0.9 * dim); lay(SPRING, n.spring * 0.55 * dim); lay(GALE, g);
    r.near = o.near + (12 - o.near) * co * 0.9 + (34 - o.near) * he * 0.6 - Math.max(0, o.near - 26) * g * 0.6; r.far = o.far + (118 - o.far) * co * 0.9 + (200 - o.far) * he * 0.6; r.far += (150 - r.far) * g * 0.7;
    r.k = o.k * (1 + 0.16 * he - 0.12 * co - 0.22 * g) + this.flash * 0.9; r.h = o.h * (1 - 0.12 * g) + this.flash * 0.5; if (this.flash > 0.02) r.sky = mixHex(r.sky, 0xe8e0ff, this.flash * 0.6); return r;
  }
}
