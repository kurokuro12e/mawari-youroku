// 図鑑の影の絵を撮る（tools/shades.mjs から使う。ゲームでは読まない）
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LEGENDS, SEASON } from './data.js';
import { LORDS } from './omens.js';
import { Youkai, extent, ready, setFetcher } from './youkai.js';

export async function shades() {
  const l = new GLTFLoader(), n = 336, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), out = {}; r.setSize(n, n, false); r.setClearColor(0, 0); setFetcher((k) => l.loadAsync(`/models/${k}.glb`));
  for (const g of [...LEGENDS, SEASON]) for (const id of [g.id, ...g.need].filter((k) => k !== 'season')) {
    await ready([id]); const y = new Youkai(id, 0, false), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 0.1, 40), e = extent(id), h = Math.max(e.h, e.w * 2) * 0.92, d = h / 2 / Math.tan(THREE.MathUtils.degToRad(11)) + 0.4;
    y.plain = true; y.shade(...(LORDS[g.id] ? [LORDS[g.id].rim, LORDS[g.id].eye] : id === 'enten' ? [0xff7a2a, 0xffd23a] : [0x7fd0ff, 0xdff6ff])); y.wake(); y.t = 0; y.update(0.016); sc.add(y.obj, new THREE.DirectionalLight(0xffffff, 1)); cam.position.set(-d * 0.24, e.h / 2 + d * 0.05, d * 0.97); cam.lookAt(0, e.h / 2, 0); r.render(sc, cam); out[id] = r.domElement.toDataURL(); y.sleep();
  }
  return out;
}
