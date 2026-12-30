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
void main() {
  float up = q.y * .5 + .5, x = q.x + .05 * sin(q.y * 3. - t * 2.6) * up;
  float n = vn(vec2(x * 6.4, q.y * 1.25 - t * 2.1)), m = vn(vec2(x * 11. + 7., q.y * 2.4 - t * 3.4)), lick = abs(n * 2. - 1.) * .68 + m * .32;   // たてに長い炎の舌
  float w = .74 * sqrt(max(0., 1. - pow(abs(q.y + .34) / (q.y > -.34 ? 1.22 : .62), q.y > -.34 ? 1.35 : 2.4)));      // 卵形。上はとがる
  float d = (w - abs(x)) - lick * (.12 + .38 * up) + .07 * power, e = .014;
  float a = smoothstep(0., e, d), b = smoothstep(.055, .055 + e, d), c = smoothstep(.125, .125 + e, d), core = smoothstep(.16, .62, d);
  vec3 col = mix(mix(vec3(.80, .06, .02), vec3(1., .30, .01), b), vec3(1., .66, .05), c); col = mix(col, vec3(1., .88, .36), core);
  float halo = .34 * smoothstep(-.26, 0., d) * (1. - a), edge = smoothstep(1., .90, abs(q.x)) * smoothstep(1., .93, abs(q.y));
  gl_FragColor = vec4(mix(vec3(1., .42, .04), col, a), max(halo, a * mix(.95, .86, core)) * edge * min(1., power));
  #include <colorspace_fragment>
}`;
const spark = `${noise}
void main() {
  float a = 0.; vec3 col = vec3(0.);
  for (int i = 0; i < 16; i++) {
    float k = float(i), r = h1(vec2(k, 3.7)), v = fract(t * (.22 + .20 * r) + h1(vec2(k, 9.1)));
    vec2 p = vec2((h1(vec2(k, 1.3)) * 2. - 1.) * (.92 - .35 * v) + .07 * sin(t * 2.4 + k * 2.), v * 2. - 1.), d = (q - p) * vec2(1., 1.1);
    float z = (.010 + .016 * r) * sin(v * 3.1416) * (.7 + .5 * power), g = smoothstep(z, z * .55, length(d)), o = .42 * smoothstep(z * 3.2, 0., length(d));
    col = mix(col, mix(vec3(1., .42, .04), vec3(1., .96, .55), g), max(g, o)); a = max(a, max(g, o));
  }
  gl_FragColor = vec4(col, a * min(1., power));
  #include <colorspace_fragment>
}`;
export class Aura {
  constructor() {
    this.obj = new THREE.Group(); this.u = { t: { value: Math.random() * 20 }, power: { value: 1 } };
    for (const [frag, box, off] of [[flame, [2.9, 2.75, 1.16, 0], -0.95], [spark, [2.0, 2.2, 1.0, 0], 0.75]]) {
      const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { ...this.u, box: { value: new THREE.Vector4(...box) }, off: { value: off } }, transparent: true, depthWrite: false }));
      m.frustumCulled = false; m.name = 'line'; this.obj.add(m);
    }
  }
  update(dt, power) { this.u.t.value += dt * (0.8 + 0.4 * power); this.u.power.value = power; this.obj.visible = power > 0.02; }
  dispose() { this.obj.removeFromParent(); for (const m of this.obj.children) m.material.dispose(); }
}
