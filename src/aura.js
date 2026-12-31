// レジェンドの大将がまとう気。うしろに立ちのぼる炎の幕と、前に舞い上がる火の粉。いつもカメラの方を向く板2まいで描く
import * as THREE from 'three';

const plane = new THREE.PlaneGeometry(1, 1);
const vert = `uniform vec4 box; uniform float off; varying vec2 q;
void main() {
  float s = length(modelMatrix[0].xyz); vec3 c = (modelMatrix * vec4(0., 0., 0., 1.)).xyz, r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])), f = normalize(vec3(viewMatrix[0][2], 0., viewMatrix[2][2]));
  q = position.xy * 2.; gl_Position = projectionMatrix * viewMatrix * vec4(c + (r * position.x * box.x + vec3(0., 1., 0.) * (box.z + position.y * box.y) + f * off) * s, 1.);
}`;
const noise = `varying vec2 q; uniform float t, power;
float h1(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }`;
const flame = `${noise}
uniform vec3 c0, c1, c2, c3;
void main() {
  float up = q.y * .5 + .5, x = q.x + .05 * sin(q.y * 3. - t * 2.6) * up;
  float n = vn(vec2(x * 6.4, q.y * 1.25 - t * 2.1)), m = vn(vec2(x * 11. + 7., q.y * 2.4 - t * 3.4)), lick = abs(n * 2. - 1.) * .68 + m * .32;   // たてに長い炎の舌
  float w = .74 * sqrt(max(0., 1. - pow(abs(q.y + .34) / (q.y > -.34 ? 1.22 : .62), q.y > -.34 ? 1.35 : 2.4)));      // 卵形。上はとがる
  float d = (w - abs(x)) - lick * (.12 + .38 * up) + .07 * power, e = .014;
  float a = smoothstep(0., e, d), b = smoothstep(.055, .055 + e, d), c = smoothstep(.125, .125 + e, d), core = smoothstep(.16, .62, d);
  vec3 col = mix(mix(c0, c1, b), c2, c); col = mix(col, c3, core);
  float halo = .34 * smoothstep(-.26, 0., d) * (1. - a), edge = smoothstep(1., .90, abs(q.x)) * smoothstep(1., .93, abs(q.y));
  gl_FragColor = vec4(mix(mix(c1, c2, .3), col, a), max(halo, a * mix(.95, .86, core)) * edge * min(1., power));
  #include <colorspace_fragment>
}`;
const spark = `${noise}
uniform vec3 c1, c2, c3;
void main() {
  float a = 0.; vec3 col = vec3(0.);
  for (int i = 0; i < 16; i++) {
    float k = float(i), r = h1(vec2(k, 3.7)), v = fract(t * (.22 + .20 * r) + h1(vec2(k, 9.1)));
    vec2 p = vec2((h1(vec2(k, 1.3)) * 2. - 1.) * (.92 - .35 * v) + .07 * sin(t * 2.4 + k * 2.), v * 2. - 1.), d = (q - p) * vec2(1., 1.1);
    float z = (.010 + .016 * r) * sin(v * 3.1416) * (.7 + .5 * power), g = smoothstep(z, z * .55, length(d)), o = .42 * smoothstep(z * 3.2, 0., length(d));
    col = mix(col, mix(mix(c1, c2, .3), mix(c3, vec3(1.), .3), g), max(g, o)); a = max(a, max(g, o));
  }
  gl_FragColor = vec4(col, a * min(1., power));
  #include <colorspace_fragment>
}`;
// 大将ごとの気の色（ふち→外→中→しん）と大きさ
const sun = `${noise}
uniform vec3 c0, c1, c2, c3;
void main() {
  float r = length(q), a = atan(q.y, q.x); vec2 u = q / max(r, 1e-3);
  float n = vn(u * 5.5 + vec2(r * 2.6 - t * .85, t * .3)), m = vn(u * 12. + vec2(-t * .7, r * 5. - t * 1.5)), lick = n * .7 + m * .3;      // ふちから噴き上がる炎の輪
  float ray = max(pow(.5 + .5 * cos(a * 12. + t * .22), 5.), .62 * pow(.5 + .5 * cos(a * 12. + 3.1416 - t * .16), 7.));               // まわる光の筋。長短が入れかわる
  float R = .50 + .02 * power, e = .010, d = R + .20 * lick * lick * (.7 + .5 * power) - r, s = R + (.16 + .26 * ray) * (.8 + .25 * power) - r;
  float cor = smoothstep(0., e, d), disc = smoothstep(0., e, R - .012 - r), in1 = smoothstep(0., e, R * .80 - r + .02 * n), core = smoothstep(R * .74, R * .30, r);
  vec3 col = mix(c0, c1, smoothstep(.0, .10, d)); col = mix(col, c2, disc); col = mix(col, mix(c2, c3, .62), in1); col = mix(col, c3, core);
  float beam = smoothstep(0., .02, s) * step(.02, ray) * .62 * (1. - smoothstep(.55, .98, r)), halo = .50 * pow(max(0., 1. - max(0., r - R) / .48), 2.2);
  float al = max(cor, max(beam, halo)); col = mix(mix(c1, c2, .75), col, cor);
  gl_FragColor = vec4(col, al * smoothstep(1., .93, r) * min(1., power));
  #include <colorspace_fragment>
}`;
export const AURAS = {
  tenshou: { col: [[0.80, 0.06, 0.02], [1, 0.30, 0.01], [1, 0.66, 0.05], [1, 0.88, 0.36]], k: 1 },
  quadra: { col: [[0.03, 0.02, 0.09], [0.08, 0.16, 0.62], [0.42, 0.01, 0.05], [0.72, 0.03, 0.07]], k: 1.15 },   // 漆黒→青→血の赤
  houou: { col: [[0.98, 0.34, 0.02], [1, 0.55, 0.03], [1, 0.78, 0.14], [1, 0.97, 0.72]], k: 1.32, back: [sun, [4.1, 4.1, 1.42, 0], -0.62] },   // せなかに背負う太陽
};
// 野の妖の強さをしめす気。黄=すこし強い、だいだい=つよい、赤むらさき=きけん
Object.assign(AURAS, {
  threat1: { col: [[0.85, 0.55, 0.02], [1, 0.80, 0.10], [1, 0.93, 0.35], [1, 1, 0.75]], k: 0.92 },
  threat2: { col: [[0.70, 0.08, 0.01], [1, 0.30, 0.02], [1, 0.55, 0.08], [1, 0.82, 0.35]], k: 1.05 },
  threat3: { col: [[0.10, 0.01, 0.12], [0.50, 0.02, 0.40], [0.86, 0.05, 0.30], [1, 0.42, 0.62]], k: 1.22 },
});
export class Aura {
  constructor(id = 'tenshou') {
    const { col, k, back = [flame, [2.9, 2.75, 1.16, 0].map((v) => v * AURAS[id].k), -0.95] } = AURAS[id];
    this.obj = new THREE.Group(); this.u = { t: { value: Math.random() * 20 }, power: { value: 1 }, ...Object.fromEntries(col.map((c, i) => ['c' + i, { value: new THREE.Vector3(...c) }])) };
    for (const [frag, box, off] of [back, [spark, [2.0, 2.2, 1.0, 0].map((v) => v * k), 0.75]]) {
      const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { ...this.u, box: { value: new THREE.Vector4(...box) }, off: { value: off } }, transparent: true, depthWrite: false }));
      m.frustumCulled = false; m.name = 'line'; this.obj.add(m);
    }
  }
  update(dt, power) { this.u.t.value += dt * (0.8 + 0.4 * power); this.u.power.value = power; this.obj.visible = power > 0.02; }
  dispose() { this.obj.removeFromParent(); for (const m of this.obj.children) m.material.dispose(); }
}
