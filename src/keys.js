// 約束の鍵（絵は keyart.js）と、仲間が出てくる扉。扉の飾りと鍵も、同じ絵から立体にする
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonMaterial, addOutline } from './toon.js';
import { KEYS } from './data.js';
import { ART, keySvg } from './keyart.js';
export { keySvg };

const ink = 1.9;
function solid(shape, depth, mat, bevel = 0.018) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 });
  const m = new THREE.Mesh(g, mat); addOutline(m, ink); return m;
}
const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - w); s.absarc(0, h - w, w, 0, Math.PI, false); s.lineTo(-w, 0); return s; };
const wood = toonMaterial({ color: 0x8b5433 }), glow = new THREE.MeshBasicMaterial({ color: 0xfff3b8 });

// 鍵の頭を、絵の層を重ねた浮き彫りにする。層の色は頂点に持たせて、1つの形にまとめる
const paint = toonMaterial({ vertexColors: true }), flat = new THREE.MeshBasicMaterial({ vertexColors: true }), relief = {}, loader = new SVGLoader();
function crestOf(id) {
  const [a, b] = relief[id] ??= (() => {
    const out = [[], []], k = 0.0052; let z = 0;
    for (const [c, d, kind] of ART[id].head) {
      if (kind === 'l') continue; const n = kind === 'n'; z += n ? 0.0015 : 0.004;
      for (const path of loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths) for (const sub of path.subPaths) {
        const pts = sub.getPoints(8).map((q) => new THREE.Vector2(q.x * k, -q.y * k)); if (pts.length < 3) continue; const s = new THREE.Shape(pts);
        let g = n ? new THREE.ShapeGeometry(s) : new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 2 }); g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
        if (n && g.attributes.normal.getZ(0) < 0) g.scale(1, 1, -1);
        g.translate(0, 0, n ? z + 0.0275 : z); const col = new THREE.Color(c), m = g.attributes.position.count, v = new Float32Array(m * 3); for (let i = 0; i < m; i++) col.toArray(v, i * 3); g.setAttribute('color', new THREE.BufferAttribute(v, 3)); out[n ? 1 : 0].push(g);
      }
    }
    return out.map((l) => (l.length ? mergeGeometries(l) : null));
  })();
  const o = new THREE.Group(), m = new THREE.Mesh(a, paint); addOutline(m, ink); o.add(m); if (b) o.add(new THREE.Mesh(b, flat)); return o;
}

// 仲間の扉。せり上がる → 鍵が回る → ひらく → 消える
export class Door {
  constructor(id) {
    const o = (this.obj = new THREE.Group()), col = toonMaterial({ color: new THREE.Color(KEYS[id].color) });
    const f = arch(0.62, 1.62); f.holes.push(arch(0.47, 1.44)); o.add(solid(f, 0.16, col));
    this.light = new THREE.Mesh(new THREE.ShapeGeometry(arch(0.47, 1.44), 14), glow); this.light.position.z = 0.02; o.add(this.light);
    this.leaf = new THREE.Group(); this.leaf.position.set(-0.46, 0, 0.10); o.add(this.leaf);
    const leaf = solid(arch(0.45, 1.41), 0.05, wood, 0.012); leaf.position.x = 0.46; this.leaf.add(leaf);
    const crest = crestOf(id); crest.position.set(0.46, 0.98, 0.07); this.leaf.add(crest);
    this.key = new THREE.Group(); this.key.position.set(0.68, 0.60, 0.12); this.leaf.add(this.key);
    const k = crestOf(id); k.scale.setScalar(0.8); k.position.z = 0.22; const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10).rotateX(Math.PI / 2), col); rod.position.z = 0.11; this.key.add(k, rod);
    o.traverse((m) => { if (m.isMesh && m.name !== 'line' && m !== this.light) m.castShadow = true; }); this.stop();
  }
  start(delay, time) { this.on = true; this.u = 0; this.wait = delay; this.time = time; this.rung = false; this.obj.visible = false; }
  stop() { this.on = false; this.u = 0; this.obj.visible = false; }
  // 仲間がどれだけ出てきたか 0〜1 を返す
  update(dt, x, z) {
    if (this.wait > 0) { this.wait -= dt; return 0; }
    this.u = Math.min(1, this.u + dt / this.time); const s = (a, b) => { const t = Math.min(1, Math.max(0, (this.u - a) / (b - a))); return t * t * (3 - 2 * t); };
    const up = s(0, 0.16) * (1 - s(0.86, 1)); this.obj.visible = up > 0.01; this.obj.position.set(x, 0, z); this.obj.scale.set(0.9 * (0.6 + 0.4 * up), 0.9 * up + 0.001, 0.9);
    this.key.rotation.z = -Math.PI / 2 * s(0.16, 0.38); this.leaf.rotation.y = -1.9 * s(0.38, 0.58);
    if (this.u >= 1) this.stop();
    return this.on ? s(0.48, 0.80) : 1;
  }
}

// 鍵だけ。ワスレの光輪から飛んでくる
export function flyKey(id) { const g = new THREE.Group(), k = crestOf(id), m = new THREE.MeshBasicMaterial({ color: 0xffd86a, toneMapped: false }), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 10), m), a = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.07, 0.07), m), b = a.clone(); k.scale.setScalar(1.25); rod.position.y = -0.42; a.position.set(0.1, -0.58, 0); b.position.set(0.1, -0.7, 0); g.add(k, rod, a, b); return g; }

// ランクの印。六つ輪にちなんだ、角の丸い六角の札
const RANK = { E: ['#9a94ad', '#c4bfd3'], D: ['#3f9d5c', '#7ed08e'], C: ['#2f7fd0', '#79b9f2'], B: ['#8a4fc8', '#bf92ee'], A: ['#e0492f', '#ff8f68'], S: ['#e9a400', '#ffe27a'], SS: ['#d3246e', '#ffd84a'] };
export function rankSvg(r) {
  const [c, l] = RANK[r];
  return `<svg class="rank" viewBox="0 0 44 48" role="img" aria-label="ランク${r}"><path d="M22 4 39 13.500V34.500L22 44 5 34.500V13.500z" fill="${c}" stroke="#2a1626" stroke-width="7" stroke-linejoin="round"/><path d="M22 4 39 13.500V34.500L22 44 5 34.500V13.500z" fill="${c}" stroke="${l}" stroke-width="2.500" stroke-linejoin="round"/><path d="M22 7 36.500 15v6C28 17 16 17 7.500 21v-6z" fill="${l}" opacity=".55"/><text x="22" y="33.500" text-anchor="middle" font-family="Mawari" font-weight="900" font-size="${r.length > 1 ? 22 : 28}" ${r.length > 1 ? 'textLength="29" lengthAdjust="spacingAndGlyphs"' : ''} fill="#fff" stroke="#2a1626" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${r}</text></svg>`;
}
