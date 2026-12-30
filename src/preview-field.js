// 距離感を見るための仮の草原。本番の地形・建物はこの後の段階で作る。
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const rand = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

function groundTexture() {
  const N = 2048, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#7cc653'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 1500; i++) {
    const x = rand() * N, y = rand() * N, r = 20 + rand() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const col = rand() < 0.5 ? '150,214,92' : '92,176,72';
    gr.addColorStop(0, `rgba(${col},.30)`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const road = (w, col) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
    for (let y = 0; y <= N; y += 8) g.lineTo(N / 2 + pathX((y / N - 0.5) * 40) / 40 * N + (w > 82 ? Math.sin(y * 0.03) * 4 : 0), y);
    g.stroke();
  };
  road(98, '#a9c25a'); road(84, '#e2c186'); road(56, '#edd29c');
  for (let i = 0; i < 26000; i++) {
    const x = rand() * N, y = rand() * N;
    if (Math.abs(x / N * 40 - 20 - pathX((y / N - 0.5) * 40)) < 0.95) continue;
    g.strokeStyle = rand() < 0.5 ? 'rgba(64,146,58,.55)' : 'rgba(190,232,112,.55)';
    g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 5, y - 4 - rand() * 6); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const pathX = (z) => Math.sin(z * 0.28) * 0.9 * Math.min(1, Math.abs(z) / 4);

// 丸い樹冠: 細かい球を波で崩し、下を濃く塗る
function treeGeo() {
  const base = new THREE.IcosahedronGeometry(1, 20);
  base.deleteAttribute('normal'); base.deleteAttribute('uv');
  const g = mergeVertices(base), p = g.attributes.position, col = [];
  const v = new THREE.Vector3(), a = new THREE.Color('#3f9a45'), b = new THREE.Color('#a5dc5c'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const w = Math.sin(v.x * 6 + 1) * Math.sin(v.y * 5.4 + 2) * Math.sin(v.z * 6.3);
    v.multiplyScalar(1 + 0.11 * w);
    p.setXYZ(i, v.x, v.y * 0.92, v.z);
    c.copy(a).lerp(b, THREE.MathUtils.smoothstep(v.y + w * 0.35, -0.7, 0.95)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function buildField() {
  const G = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
  const ground = add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std({ map: groundTexture() }), 0, 0, 0);
  ground.castShadow = false;
  const crown = treeGeo(), leaf = std({ vertexColors: true }), bark = std({ color: '#9a6538' });
  const trunk = new THREE.LatheGeometry([[0.24, 0], [0.16, 0.12], [0.12, 0.4], [0.13, 0.9]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
  for (const [x, z, s] of [[-2.7, -2.6, 1], [2.9, -3.8, 1.15], [-3.9, -6, 1.3], [4.6, -7.5, 1.25], [-2.6, -9.5, 1.1], [3.0, -11.5, 1.2], [-6, -11, 1.5], [6.5, -12, 1.5]]) {
    const t = add(trunk, bark, x, 0, z); t.scale.setScalar(s);
    const c = add(crown, leaf, x, 1.5 * s, z); c.scale.setScalar(0.88 * s); c.rotation.y = x * 7;
  }
  const wood = std({ color: '#c08a52' });
  const post = new THREE.CapsuleGeometry(0.05, 0.42, 6, 16), rail = new THREE.CapsuleGeometry(0.032, 0.72, 6, 12).rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    add(post, wood, 1.35 + i * 0.78, 0.24, -1.35);
    if (i < 5) for (const y of [0.2, 0.38]) add(rail, wood, 1.74 + i * 0.78, y, -1.35);
  }
  // 花畑
  const petal = new THREE.SphereGeometry(0.026, 12, 8).scale(1, 0.45, 1), heart = new THREE.SphereGeometry(0.018, 10, 8);
  const cols = ['#ffffff', '#ffd34d', '#ff8fa8'].map((c) => std({ color: c })), yolk = std({ color: '#f2a72c' });
  for (let i = 0; i < 46; i++) {
    const x = -1.1 - rand() * 1.5, z = 1.2 - rand() * 2.4, m = cols[(rand() * 3) | 0], f = new THREE.Group();
    for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(petal, m); p.position.set(Math.cos(k * 1.257) * 0.034, 0.10, Math.sin(k * 1.257) * 0.034); p.castShadow = true; f.add(p); }
    const h = new THREE.Mesh(heart, yolk); h.position.y = 0.11; f.add(h); f.position.set(x, 0, z); f.rotation.y = rand() * 6; G.add(f);
  }
  return G;
}
