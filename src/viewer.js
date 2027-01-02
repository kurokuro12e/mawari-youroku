// モデルの確認画面。viewer.html?m=models/hero.glb&view=front|side|back|quarter|face &anim=walk&t=0.2
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { toonLights, outlineUniforms, toonMaterial } from './toon.js';
import { dressCharacter } from './chara.js';
import { clockwork, icy, METAL } from './folkview.js';

const q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ antialias: true });
r.setPixelRatio(devicePixelRatio);
r.setSize(innerWidth, innerHeight);
r.shadowMap.enabled = true;
document.body.append(r.domElement);
r.getDrawingBufferSize(outlineUniforms.uRes.value);
outlineUniforms.uInk.value = Number(q.get('ink') || 0.72);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#' + (q.get('bg') || 'e4e2ee'));
const { key } = toonLights(scene, 2048);
key.position.set(-1.8, 3.2, 2.8);
Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.4, bottom: -1, near: 0.1, far: 12 });
const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 48).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xcfccde }));
floor.receiveShadow = true;
scene.add(floor);
const cam = new THREE.PerspectiveCamera(20, innerWidth / innerHeight, 0.05, 100);
const view = q.get('view') || 'front';
const face = view === 'face';
const top = Number(q.get('h') || 1.75);
const y = face ? Number(q.get('fy') || 1.25) : top / 2, need = face ? Number(q.get('fh') || 0.75) : top * 1.12;
const d = need / 2 / Math.tan(THREE.MathUtils.degToRad(10));
cam.position.set(0, y + d * 0.04, d);
const oc = new OrbitControls(cam, r.domElement);
oc.target.set(0, y, 0);
oc.update();

const g = await new GLTFLoader().loadAsync(q.get('m') || 'models/hero.glb');
const raw = q.has('raw');
if (!raw) dressCharacter(g.scene);
if (q.has('metal')) { icy(g.scene, METAL); const a = {}; (await new GLTFLoader().loadAsync('models/starpath.glb')).scene.traverse((o) => { if (o.isMesh) a[o.name] = o.geometry; }); clockwork(g.scene, a, toonMaterial({ vertexColors: true }))(0); }
// 妖の一覧: &row=1 で横に並べる
if (q.has('row')) g.scene.children.filter((o) => !o.name.includes('@')).forEach((o, i) => o.position.set((i % 4 - 1.5) * 1.15, i < 4 ? 1.3 : 0, 0));
// 1体だけ見る: &only=chochiko
if (q.has('only')) for (const o of [...g.scene.children]) if (!o.isBone && o.name.split('@')[0] !== q.get('only') || o.name.endsWith(q.has('blink') ? '@eye' : '@shut')) g.scene.remove(o);
if (q.has('only')) g.scene.traverse((o) => { o.receiveShadow = false; });       // ゲームと同じく、妖は影を受けない
g.scene.rotation.y = q.has('yaw') ? Number(q.get('yaw')) : { front: 0, quarter: -0.6, side: -Math.PI / 2, back: Math.PI, backq: Math.PI + 0.6, face: -0.15 }[view] ?? 0;
scene.add(g.scene);
const mixer = new THREE.AnimationMixer(g.scene);
if (q.has('from')) g.animations = (await new GLTFLoader().loadAsync(q.get('from'))).animations;   // 動きを ほかの人物から借りる
const clip = g.animations.find((c) => c.name === (q.get('anim') || 'idle'));
if (clip) { mixer.clipAction(clip).play(); mixer.update(Number(q.get('t') || 0)); }
// 人物を横に並べる: &with=models/a.glb,models/b.glb（間は &gap=0.8）。&pose={"骨":[x,y,z]} で、立ち方をすこし変える（配列なら人物ごと）
const bend = (o, m) => { for (const [n, r3] of Object.entries(m || {})) { const b = o.getObjectByName('mixamorig' + n) || o.getObjectByName('mixamorig:' + n); if (b) { b.rotation.x += r3[0]; b.rotation.y += r3[1]; b.rotation.z += r3[2]; } } };
const poses = [JSON.parse(q.get('pose') || '[]')].flat(); bend(g.scene, poses[0]);
if (q.has('with')) { const l = q.get('with').split(','), gap = Number(q.get('gap') || 0.8); let i = 1; g.scene.position.x = -gap * l.length / 2; for (const u of l) { const w = await new GLTFLoader().loadAsync(u); dressCharacter(w.scene); const mx = new THREE.AnimationMixer(w.scene), c = w.animations.find((v) => v.name === (q.get('anim') || 'idle')); if (c) { mx.clipAction(c).play(); mx.update(Number(q.get('t') || 0) + i * 0.4); } bend(w.scene, poses[i]); w.scene.rotation.y = g.scene.rotation.y; w.scene.position.x = gap * (i++ - l.length / 2); scene.add(w.scene); } }
let tris = 0;
g.scene.traverse((o) => { if (o.isMesh && o.name !== 'line') tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; });
window.tris = tris;
const clock = new THREE.Clock();
r.setAnimationLoop(() => {
  const dt = clock.getDelta();
  if (!q.has('shot')) mixer.update(dt);
  r.render(scene, cam);
  window.ready = true;
});
