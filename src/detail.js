// 地面・草木・岩の、近くで見た細かさ。形は増やさず、1枚の模様（512×512）を色の計算の中で重ねるだけ
// 模様の中身: r=草の葉の重なり g=土と石のつぶ・ひび b=木の葉のかたまり a=ゆっくりした濃淡
import * as THREE from 'three';

const N = 512, rnd = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
const sheets = {};
function sheet(f, name) { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round'; f(g); if (name) sheets[name] = c; return g.getImageData(0, 0, N, N).data; }
// 一枚絵（戦いの背景）に重ねる模様。grass / soil / leaf
export const patternOf = (name) => { detailTexture(); return sheets[name]; };
// はしが つながるように、まわりへも同じ物を描く
const wrap = (x, y, r, f) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (x + a > -r && x + a < N + r && y + b > -r && y + b < N + r) f(x + a, y + b); };
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
let made = null;
export function detailTexture() {
  if (made) return made;
  const grass = sheet((g) => { const r = rnd(3); for (let i = 0; i < 2300; i++) { const k = i / 2300, x = r() * N, y = r() * N, h = 11 + r() * 15, b = (r() - 0.5) * 13, v = Math.round(70 + k * 95 + r() * 34); wrap(x, y, 34, (X, Y) => { g.fillStyle = grey(v); g.beginPath(); g.moveTo(X - 2.6, Y); g.quadraticCurveTo(X - 1 + b * 0.3, Y - h * 0.6, X + b, Y - h); g.quadraticCurveTo(X + 2 + b * 0.3, Y - h * 0.5, X + 2.6, Y); g.fill(); }); } }, 'grass');
  const soil = sheet((g) => { const r = rnd(8); for (let i = 0; i < 160; i++) { const x = r() * N, y = r() * N, s = 14 + r() * 40, v = r() < 0.5 ? 104 : 152; wrap(x, y, s, (X, Y) => { const q = g.createRadialGradient(X, Y, 0, X, Y, s); q.addColorStop(0, grey(v, 0.4)); q.addColorStop(1, grey(v, 0)); g.fillStyle = q; g.fillRect(X - s, Y - s, s * 2, s * 2); }); }
    for (let i = 0; i < 46; i++) { const p = [[r() * N, r() * N]]; let a = r() * 6.28; for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 1.5; p.push([p[k][0] + Math.cos(a) * 15, p[k][1] + Math.sin(a) * 15]); } wrap(p[0][0], p[0][1], 90, (X, Y) => { g.strokeStyle = grey(84, 0.6); g.lineWidth = 1.6; g.beginPath(); for (const [x, y] of p) g.lineTo(X + x - p[0][0], Y + y - p[0][1]); g.stroke(); }); }
    for (let i = 0; i < 420; i++) { const x = r() * N, y = r() * N, s = 1.6 + r() ** 3 * 8, e = 0.65 + r() * 0.3, t = r() * 3, v = 138 + r() * 60; wrap(x, y, 12, (X, Y) => { g.fillStyle = grey(70, 0.55); g.beginPath(); g.ellipse(X + 1, Y + s * 0.35, s * 1.08, s * e, t, 0, 7); g.fill(); g.fillStyle = grey(v); g.beginPath(); g.ellipse(X, Y, s, s * e, t, 0, 7); g.fill(); g.fillStyle = grey(226, 0.6); g.beginPath(); g.ellipse(X - s * 0.25, Y - s * 0.25, s * 0.45, s * 0.3, t, 0, 7); g.fill(); }); } }, 'soil');
  const leaf = sheet((g) => { const r = rnd(5); for (let i = 0; i < 900; i++) { const k = i / 900, x = r() * N, y = r() * N, s = 13 + r() * 13, a = r() * 6.28, v = Math.round(66 + k * 90 + r() * 40); wrap(x, y, 30, (X, Y) => { g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = grey(52, 0.4); g.beginPath(); g.ellipse(1, 3, s, s * 0.5, 0, 0, 7); g.fill(); g.fillStyle = grey(v); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.85, s, 0); g.quadraticCurveTo(0, s * 0.85, -s, 0); g.fill(); g.strokeStyle = grey(v + 26, 0.7); g.lineWidth = 1.4; g.beginPath(); g.moveTo(-s * 0.8, 0); g.lineTo(s * 0.8, 0); g.stroke(); g.restore(); }); } }, 'leaf');
  const wave = sheet((g) => { const r = rnd(9); for (let i = 0; i < 90; i++) { const x = r() * N, y = r() * N, s = 50 + r() * 90, v = r() < 0.5 ? 20 : 236; wrap(x, y, s, (X, Y) => { const q = g.createRadialGradient(X, Y, 0, X, Y, s); q.addColorStop(0, grey(v, 0.34)); q.addColorStop(1, grey(v, 0)); g.fillStyle = q; g.fillRect(X - s, Y - s, s * 2, s * 2); }); } });
  const d = new Uint8Array(N * N * 4); [[grass, 46], [soil, 34], [leaf, 50], [wave, 44]].forEach(([a, dev], k) => {       // まん中の明るさ128・ばらつき dev に、そろえる（色が白っぽくならない）
    let m = 0, v = 0; const n = N * N; for (let i = 0; i < a.length; i += 4) m += a[i] / n; for (let i = 0; i < a.length; i += 4) v += (a[i] - m) ** 2 / n; const s = dev / Math.sqrt(v); for (let i = 0; i < a.length; i += 4) d[i + k] = Math.min(255, Math.max(0, 128 + (a[i] - m) * s)); });
  made = new THREE.DataTexture(d, N, N); made.wrapS = made.wrapT = THREE.RepeatWrapping; made.magFilter = THREE.LinearFilter; made.minFilter = THREE.LinearMipmapLinearFilter; made.generateMipmaps = true; made.flipY = false; made.anisotropy = 4; made.needsUpdate = true; return made;
}
const add = (m, at, code) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.uDet = { value: detailTexture() }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet;').replace(at, `${at}\n${code}`); }; return m; };
// 地面: 草は葉の重なり、道や砂は小石とひび、急な斜面は岩はだ。草と土のさかい目は、葉の形で ぎざぎざに
// bloom: 地面の絵で青みを足した所に、花を1輪ずつ くっきり咲かせる
// strata: 崖を 赤い地層に（砂漠の島）
export const groundDetail = (m, bloom = false, strata = false) => add(m, '#include <map_fragment>', `{
  vec4 d = texture2D(uDet, vec2(vSW.x, -vSW.z) * 0.19); float wv = texture2D(uDet, vSW.xz * 0.021).a - 0.5, up = normalize(vSN).y;
  vec3 c = diffuseColor.rgb; ${bloom ? 'float fd = smoothstep(0.24, 0.55, c.b / max(c.g, 0.01)) * smoothstep(1.7, 2.4, c.g / max(c.r, 0.01)) * step(-0.12, vSW.y); c = mix(c, vec3(c.r, c.g, c.g * 0.16), step(0.01, fd));' : ''}
  float q = c.g / max(c.r, 0.01), gr = smoothstep(1.14, 1.24, q + (d.r - 0.5) * 0.30), mid = 1.0 - smoothstep(0.0, 0.42, abs(q - 1.22)), cold = smoothstep(0.96, 1.06, c.b / max(c.r, 0.01));
  vec3 gc = mix(c, c * vec3(0.78, 1.0, 0.74), mid * 0.8), sc = mix(c, c * vec3(1.12, 0.94, 0.86), mid * 0.8);
  gc *= mix(vec3(0.30, 0.52, 0.46), vec3(1.56, 1.36, 1.22), d.r); gc *= vec3(1.0 + wv * 0.62, 1.0 + wv * 0.22, 1.0 - wv * 0.16);
  sc *= mix(0.42, 1.56, d.g) * (1.0 + wv * 0.22); sc = mix(sc, c * mix(0.72, 1.28, d.g), cold);
  float st = smoothstep(0.80, 0.70, up + (d.g - 0.5) * 0.22 + (d.r - 0.5) * 0.10); vec3 rk = mix(vec3(0.20, 0.15, 0.13), vec3(0.62, 0.52, 0.42), d.g) * (0.9 + 0.2 * sin(vSW.y * 7.0 + wv * 9.0));
  ${strata ? 'float ly = vSW.y * 1.9 + wv * 1.1 + 0.16 * sin(vSW.x * 0.9) + 0.10 * sin(vSW.x * 2.7 + vSW.z), li = floor(ly), lf = ly - li, lh = fract(sin(li * 12.9898) * 43758.5); rk = mix(vec3(0.50, 0.11, 0.045), vec3(0.86, 0.34, 0.13), lh) * mix(0.62, 1.34, d.g) * (0.72 + 0.28 * smoothstep(0.0, 0.16, lf)) * (1.0 + 0.16 * smoothstep(0.80, 0.98, lf));' : ''}
  diffuseColor.rgb = mix(mix(sc, gc, gr), rk, st * 0.85);
  ${bloom ? `if (fd > 0.01) { vec2 p = vSW.xz * 2.1, i = floor(p), f = fract(p); float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), k = fract(h * 57.3); vec2 v = f - 0.5 - (vec2(fract(h * 7.3), fract(h * 13.7)) - 0.5) * 0.42; float r = length(v), z = 0.23 + 0.09 * k, e = fwidth(r) * 1.2, on = step(h, fd * 1.05), far = smoothstep(0.10, 0.34, e);
    vec3 fc = k < 0.27 ? vec3(1.0, 0.24, 0.17) : k < 0.56 ? vec3(1.0, 0.93, 0.80) : k < 0.80 ? vec3(1.0, 0.66, 0.10) : vec3(0.62, 0.34, 0.92); float a = atan(v.y, v.x) * 5.0 + h * 40.0, w = z * (0.76 + 0.24 * cos(a));
    float s = smoothstep(e, -e, r - w - 0.035); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.45, s * on * (1.0 - far)); s = smoothstep(e, -e, r - w); fc *= 0.72 + 0.34 * smoothstep(0.0, z, r); fc = mix(fc, vec3(0.95, 0.50, 0.04), smoothstep(e, -e, r - z * 0.30));
    diffuseColor.rgb = mix(diffuseColor.rgb, fc, on * mix(s, 0.42, far)); }` : ''} }`);
// 草木と岩: 緑は葉のかたまり、灰色は石のつぶ、茶色は たての木はだ
// leafy: 緑のほか、紫や黄の木にも葉を出す（建物には使わない）
export const plantDetail = (m, k = 1, leafy = true) => add(m, '#include <color_fragment>', `{
  vec3 c = diffuseColor.rgb, n = abs(normalize(vSN)); float hi = max(max(c.r, c.g), c.b), sa = 1.0 - min(min(c.r, c.g), c.b) / max(hi, 0.01), br = smoothstep(1.6, 2.2, c.r / max(c.g, 0.01)) * smoothstep(1.25, 1.7, c.r / max(c.b, 0.01)), gr = ${leafy ? 'smoothstep(0.45, 0.65, sa) * (1.0 - br)' : '0.0'};
  vec2 uv = n.y > 0.72 ? vSW.xz : vec2(vSW.x * step(n.x, n.z) + vSW.z * step(n.z, n.x), vSW.y); uv *= mix(vec2(0.30), vec2(0.80, 0.14), step(0.5, br));
  vec4 d = texture2D(uDet, uv); vec3 lf = c * mix(vec3(0.24, 0.44, 0.42), vec3(1.66, 1.48, 1.16), d.b), rk = c * mix(0.42, 1.54, d.g);
  diffuseColor.rgb = mix(c, mix(rk, lf, gr), ${k.toFixed(2)}); }`);

// 戦いの床。stone=石だたみ snow=雪 plank=板の間（草と砂は groundDetail）
export const floorDetail = (m, kind) => add(m, '#include <map_fragment>', `{
  vec3 c = diffuseColor.rgb; float wv = texture2D(uDet, vSW.xz * 0.024).a - 0.5;
  ${kind === 'plank' ? 'vec4 d = texture2D(uDet, vec2(vSW.x * 0.05, vSW.z * 0.62)); c *= mix(0.62, 1.40, d.g) * (1.0 + wv * 0.3);' : kind === 'snow' ? 'vec4 d = texture2D(uDet, vSW.xz * 0.11); c *= mix(vec3(0.90, 0.95, 1.0), vec3(1.05), smoothstep(0.35, 0.62, d.g)); c *= 1.0 + wv * vec3(0.24, 0.18, 0.10);' : 'vec4 d = texture2D(uDet, vSW.xz * 0.21); c *= mix(0.55, 1.44, d.g) * (1.0 + wv * 0.34);'}
  diffuseColor.rgb = c; }`);

// ---- 空: 地平線へ明るくなる色と、ゆっくり流れる入道雲。何かにかくれた所は描かない
function paintClouds() {
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = rnd(23);
  const puff = (x, y, w, h) => { const n = 7 + Math.floor(w / 26), b = []; for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, s = h * (0.34 + 0.5 * (1 - t * t)) * (0.72 + r() * 0.5); b.push([x + t * w * 0.5, y - s * 0.62, s]); } for (let i = 0; i < n * 0.7; i++) { const t = (r() * 2 - 1) * 0.55, s = h * (0.24 + r() * 0.24); b.push([x + t * w * 0.5, y - h * (0.6 + (1 - Math.abs(t)) * 0.5) + s * 0.3, s]); }
    for (const o of [-W, 0, W]) { g.save(); g.beginPath(); g.rect(o + x - w, y - h * 3, w * 2, h * 3); g.clip(); for (const [col, dx, dy, k] of [['#9fc4e6', 0, 0, 1], ['#d4e6f6', 0.10, -0.12, 0.93], ['#ffffff', 0.20, -0.25, 0.80]]) { g.fillStyle = col; for (const [X, Y, s] of b) { g.beginPath(); g.arc(o + X + s * dx, Y + s * dy, s * k, 0, 7); g.fill(); } } g.restore(); } };
  for (let i = 0; i < 9; i++) puff((i + r() * 0.6) * W / 9, H * (0.90 + r() * 0.05), 130 + r() * 150, 44 + r() * 52); for (let i = 0; i < 9; i++) puff((i + 0.4 + r() * 0.5) * W / 9, H * (0.34 + r() * 0.3), 60 + r() * 90, 16 + r() * 18);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
export function skyDome() {
  const u = { uC: { value: paintClouds() }, uSky: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uTint: { value: new THREE.Color() }, uT: { value: 0 }, uK: { value: 1 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(390, 32, 16, 0, 6.2832, 0, 1.72), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uC; uniform vec3 uSky, uFog, uTint; uniform float uT, uK;
    void main() { vec3 d = normalize(vD); float up = max(d.y, 0.0); vec3 c = mix(mix(uFog, vec3(1.0), 0.18), uSky * vec3(0.62, 0.80, 0.98), smoothstep(0.0, 0.62, up)); c = mix(c, uSky, 0.35);
      float a = atan(d.x, -d.z) / 6.2832; vec4 q = texture2D(uC, vec2(a * 2.0 + uT * 0.0012, (up - 0.015) / 0.42), -0.5) * step(0.015, up) * step(up, 0.43);
      c = mix(c, q.rgb / max(q.a, 0.01) * uTint, min(q.a, 1.0) * uK); gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }` }));
  m.renderOrder = 9; m.frustumCulled = false; m.u = u; return m;
}
