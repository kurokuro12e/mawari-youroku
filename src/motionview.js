// 妖の動きをコマ送りで並べて見る（開発用）。motion.html?ids=shamo,koga&kind=attack|waza&n=8&yaw=-0.9
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toonLights, outlineUniforms } from './toon.js';
import { Youkai, ready, setFetcher, faceKey, extent } from './youkai.js';

const q = new URLSearchParams(location.search), ids = q.get('ids').split(','), n = +(q.get('n') || 1), kind = q.get('kind'), W = +(q.get('w') || 170), H = +(q.get('h') || 170), cols = +(q.get('cols') || n), rows = Math.ceil(ids.length * n / cols);
const loader = new GLTFLoader(); setFetcher((k) => loader.loadAsync(`models/${k}.glb`));
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * cols, H * rows); r.shadowMap.enabled = true; r.autoClear = false; r.setScissorTest(true); document.body.append(r.domElement); outlineUniforms.uRes.value.set(W, H);
const sc = new THREE.Scene(); sc.background = new THREE.Color(0xe4e2ee); const { key } = toonLights(sc, 1024); key.position.set(-4, 7, 6); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 20 });
const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 48).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xcfccde })); floor.receiveShadow = true; sc.add(floor);
if (q.has('grid')) { const v = []; for (let i = -8; i <= 8; i++) v.push(i / 4, 0, 1, i / 4, 2.5, 1); for (let i = 0; i <= 10; i++) v.push(-2, i / 4, 1, 2, i / 4, 1); const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), new THREE.LineBasicMaterial({ color: 0xff00aa, depthTest: false, transparent: true, opacity: 0.6 })); l.position.z = -1; l.renderOrder = 9; sc.add(l); }
const cam = new THREE.PerspectiveCamera(20, W / H, 0.05, 100), turns = q.get('yaws')?.split(',').map(Number), sizes = [];            // yaws=-0.5,0.9,… と書くと、1つごとに向きを変える
for (const [i, s] of ids.entries()) {
  const m = s.match(/^(\D+)(\d?)$/), id = m[1], form = m[2] ? m[2] - 1 : 0; await ready([faceKey(id, form)]); const e = extent(faceKey(id, form)); sizes.push(`${s} ${e.h.toFixed(2)} ${e.w.toFixed(2)}`);
  const yaw = turns?.[i % turns.length] ?? +(q.get('yaw') || -0.9);
  for (let k = 0; k < n; k++) {
    const y = new Youkai(id, form, false); y.plain = true; y.wake(); y.t = 0; y.obj.rotation.y = yaw; sc.add(y.obj); y.goal = new THREE.Vector3(0, 0, +(q.get('goal') || 2.2)); if (kind) y[kind](); if (q.has('move')) y.move = 1; const T = kind ? (y.length?.() || 0.4) : q.has('move') ? +(q.get('span') || 0.571) : 0, stop = n > 1 ? T * (k + 0.5) / n : 0; for (let t = 0; t < stop; t += 1 / 120) y.update(1 / 120); if (!kind) y.update(0.001);
    if (q.has('bones') && y.rig) { const h = new THREE.SkeletonHelper(y.rig.root); h.material.depthTest = false; h.material.vertexColors = false; h.material.color.set(0x00e5ff); h.renderOrder = 9; y.obj.updateMatrixWorld(true); h.updateMatrixWorld(true); sc.add(h); y.bonesView = h; }
    const wide = q.has('fit') ? Math.max(e.h, e.w * 2) * 1.2 : kind ? Math.max(e.h, e.w * 2) * 1.35 + 0.5 : Math.max(e.h, e.w * 2) * 1.12, d = wide / 2 / Math.tan(Math.PI / 18), c = kind ? 0.55 : 0; cam.position.set(-Math.sin(-yaw) * c * -1 * 0 + (kind ? Math.sin(yaw) * c : 0), wide * 0.5 + d * 0.12, d); cam.lookAt(cam.position.x, wide * 0.46, 0);
    const a = i * n + k, x = (a % cols) * W, z = (rows - 1 - Math.floor(a / cols)) * H; r.setViewport(x, z, W, H); r.setScissor(x, z, W, H); r.clear(); r.render(sc, cam); sc.remove(y.obj); if (y.bonesView) sc.remove(y.bonesView); y.sleep();
  }
}
window.info = sizes; window.ready = true;
