// そめいろ村と水路の見た目。Isle（isleview.js）が はじめに作る。場所は goshiki.js
import * as THREE from 'three';
import { BRIDGES, CANAL, EDGE, GATE, HALF, HOUSES, MILL, PROPS, SOLID, rim } from './goshiki.js';
import { toonMaterial } from './toon.js';

const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
// 石だたみ（上2/3）と、水路の内がわの石積み（下1/3）
const stone = () => tex(512, 384, (g) => { const r = rng(5), C = ['#d6dfe4', '#c4d0d8', '#e2e9ec', '#b6c4ce']; g.fillStyle = '#8495a4'; g.fillRect(0, 0, 512, 384); for (let j = 0; j < 6; j++) for (let i = -1; i < 6; i++) { const low = j > 3, h = 64, w = 102, x = i * w + (j % 2) * 51, y = j * h; g.fillStyle = low ? ['#8fa3b2', '#7f94a5', '#9db0bd'][Math.floor(r() * 3)] : C[Math.floor(r() * 4)]; for (const o of [0, 512]) { g.beginPath(); g.roundRect(x + 4 + (x < 0 ? o : 0), y + 4, w - 8, h - 8, 13); g.fill(); } } });
const waterMat = () => new THREE.ShaderMaterial({ transparent: true, fog: false, toneMapped: false, uniforms: { uT: { value: 0 }, uOn: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uT, uOn; varying vec2 vU;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { float head = uOn * 1.15; if (vU.y > head) discard; float s = vU.y * 60.0, e = abs(vU.x - 0.5) * 2.0; float a = n(vec2(vU.x * 5.0, s * 0.55 - uT * 1.9) + n(vec2(vU.x * 3.0, s * 0.3 - uT * 0.9)) * 1.2);
  vec3 c = mix(vec3(0.16, 0.52, 0.86), vec3(0.36, 0.78, 0.96), smoothstep(0.35, 0.55, a)); c = mix(c, vec3(0.93, 1.0, 1.0), smoothstep(0.70, 0.76, a)); c = mix(c, vec3(0.95, 1.0, 1.0), smoothstep(0.86, 0.93, e + 0.07 * n(vec2(s * 1.5 - uT * 2.0, 1.0)))); c = mix(c, vec3(1.0), smoothstep(0.045, 0.0, head - vU.y) * step(uOn, 0.999)); gl_FragColor = vec4(c, 0.93);
#include <colorspace_fragment>
}` });
export class Village {
  constructor(w) {
    this.w = w; this.t = 0; this.on = 0; this.want = 0; this.sway = [];
    const bright = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), glow = (k, m) => { const g = w.a[k.replace('gs_', 'gsl_')]; if (g && g !== w.a[k]) m.add(new THREE.Mesh(g, bright)); };
    for (const [k, x, z, r] of HOUSES) { const m = w.one(k, GATE.x + 16 + x, z, { r, line: 2, y: rim(0) - 0.08, round: 0.01 }); glow(k, m); }
    PROPS.forEach(([k, x, z, r], i) => { const m = w.one(k, GATE.x + 16 + x, z, { r, line: 1.8, round: 0.01 }); glow(k, m); if (/rack|banner/.test(k)) this.sway.push([m, r, i, k === 'gs_banner' ? 0.10 : 0.022]); });
    for (const b of BRIDGES) w.one(b.part, b.x, b.z, { r: b.rot, line: 1.8, y: rim(b.z) - 0.04, round: 0.01 });
    w.one('dw_millbox', MILL.x, MILL.z, { r: MILL.rot, y: 0.0, line: 1.8, round: 0.01 }).scale.set(1.75, 1, 1); this.mill = w.one('dw_mill', MILL.x, MILL.z, { r: MILL.rot, y: 1.32, line: 1.8, round: 0.01 }); this.mill.rotation.order = 'YXZ';
    for (const o of SOLID) w.rounds.push({ ...o }); this.canal(w);
  }
  // 水路: 石だたみのふち・石積みの かべ・底・水。道すじに そって、ひとつづきに 作る
  canal(w) {
    const P = CANAL, n = P.length, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const side = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v); return [v / l, -u / l]; });
    const strip = (sect, mat, uv) => { const p = [], t = [], ix = [], m = sect(0).length; for (let i = 0; i < n; i++) sect(i).forEach(([a, y, u]) => { p.push(P[i][0] + side[i][0] * a, y, P[i][1] + side[i][1] * a); t.push(...uv(u, len[i], i)); }); for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; w.scene.add(o); return o; };
    const half = (s) => strip((i) => { const y = rim(P[i][1]), l = [[EDGE + 0.5, y - 0.75, 1], [EDGE, y, 0.97], [HALF + 0.34, y, 0.45], [HALF + 0.30, y + 0.13, 0.42], [HALF, y + 0.13, 0.34], [HALF - 0.04, y - 0.95, 0.02]].map(([a, h, u]) => [a * s, h, u]); return s > 0 ? l.reverse() : l; }, toonMaterial({ map: this.stone ??= stone(), side: THREE.DoubleSide }), (u, l) => [l / 4.2, u]);
    half(1); half(-1); strip((i) => { const y = rim(P[i][1]) - 0.86; return [[-HALF, y, 0], [0, y - 0.05, 0.5], [HALF, y, 1]]; }, toonMaterial({ map: tex(256, 256, (g) => { const r = rng(9); g.fillStyle = '#b79a72'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.fillStyle = ['#a58760', '#c9ae86', '#8f9aa0', '#d8c49c'][i % 4]; g.beginPath(); g.ellipse(r() * 256, r() * 256, 5 + r() * 12, 4 + r() * 8, r() * 3, 0, 7); g.fill(); } g.strokeStyle = '#8a6c4a'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 46, y += (r() - 0.5) * 46); g.stroke(); } }), side: THREE.DoubleSide }), (u, l) => [u, l / 3]);
    this.water = strip((i) => { const y = rim(P[i][1]) - 0.40; return [[-HALF, y, 0], [HALF, y, 1]]; }, waterMat(), (u, l) => [u, l / len.at(-1)]); this.water.material.side = THREE.DoubleSide; this.water.visible = false;
  }
  // 水が流れているか。now=すぐに
  flow(on, now) { this.want = +!!on; if (now) this.on = this.want; }
  update(dt) {
    this.t += dt; this.on += Math.sign(this.want - this.on) * Math.min(Math.abs(this.want - this.on), dt / 4.2); const t = this.t, u = this.water.material.uniforms; u.uT.value = t; u.uOn.value = this.on; this.water.visible = this.on > 0.001;
    this.mill.rotation.x += dt * 0.95 * sm(0.45, 0.8, this.on); for (const [m, r, i, k] of this.sway) m.rotation.y = r + k * Math.sin(t * 1.3 + i * 1.7);
  }
}
