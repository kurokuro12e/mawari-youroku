// 主人公見本の確認画面。?view=front|side|back|field|walk &far=1（遠景用）&shot=1（撮影用に静止）
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildField } from './preview-field.js';

const q = new URLSearchParams(location.search);
const shot = q.has('shot');
if (shot) document.body.classList.add('shot');
const msg = document.getElementById('msg');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
// 金属の映り込み用。布や肌の明るさは下の3灯で決める
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.42;
const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 200);
const controls = new OrbitControls(camera, renderer.domElement);

const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xe6c8a8, 1.25);
const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
const rim = new THREE.DirectionalLight(0xbfdcff, 1.1);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.normalBias = 0.006;
key.shadow.bias = -0.0004;
key.shadow.radius = 5;
scene.add(hemi, key, key.target, rim, rim.target);

const studio = new THREE.Mesh(
  new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xc9dbe4, roughness: 1 }),
);
studio.receiveShadow = true;
scene.add(studio);
const field = buildField();
scene.add(field);

const hero = new THREE.Group();
scene.add(hero);
let mixer, clips = {}, current;

function play(name) {
  if (!mixer || !clips[name] || current === name) return;
  mixer.stopAllAction();
  mixer.clipAction(clips[name]).play();
  current = name;
}

const VIEWS = { hand: -0.5, front: 0, quarter: -0.62, side: -Math.PI / 2, back: Math.PI, face: -0.12, backq: Math.PI + 0.6 };
function setView(v) {
  const isField = v === 'field' || v === 'walk';
  field.visible = isField;
  studio.visible = !isField;
  scene.background = new THREE.Color(isField ? 0xa9dcf5 : 0xdfe9ee);
  scene.fog = new THREE.Fog(scene.background, isField ? 14 : 8, isField ? 34 : 22);
  const wide = innerWidth / innerHeight;
  if (isField) {
    hero.rotation.y = Math.PI;                      // 後ろ姿を追う
    camera.fov = 38;
    camera.position.set(0.3, 2.75, 5.2);
    controls.target.set(0, 0.85, -1.2);
    key.position.set(-3.5, 6, 3.0); rim.position.set(3, 3, -4);
    setShadow(6);
  } else {
    hero.rotation.y = VIEWS[v] ?? 0;
    camera.fov = 22;
    const face = v === 'face', hand = v === 'hand';      // 寄りの確認用
    const y = face ? 0.885 : hand ? 0.48 : 0.535;
    const need = face ? 0.48 : hand ? 0.62 : 1.18;
    const d = need / 2 / Math.tan(THREE.MathUtils.degToRad(11)) / Math.min(1, wide / 0.8);
    camera.position.set(0, y + d * 0.05, d);
    controls.target.set(0, y, 0);
    key.position.set(-1.6, 2.6, 2.4); rim.position.set(1.8, 1.6, -2.2);
    setShadow(0.9);
  }
  play(v === 'walk' ? 'walk' : 'idle');
  camera.updateProjectionMatrix();
  controls.update();
}
function setShadow(r) {
  const c = key.shadow.camera;
  c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.1; c.far = 20;
  c.updateProjectionMatrix();
}
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const bar = document.getElementById('bar');
for (const [v, label] of [['front', '正面'], ['side', '横'], ['back', '後ろ'], ['field', 'フィールド'], ['walk', '歩く']]) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = () => setView(v);
  bar.append(b);
}

try {
  const gltf = await new GLTFLoader().loadAsync(import.meta.env.DEV && q.has('tpose') ? 'work/tpose_check.glb' : q.has('far') ? 'models/hero_far.glb' : 'models/hero.glb');
  let tris = 0;
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.material.aoMapIntensity = 0.9;
    o.material.map.anisotropy = 8;
    tris += o.geometry.index.count / 3;
  });
  window.heroTris = tris;
  hero.add(gltf.scene);
  mixer = new THREE.AnimationMixer(gltf.scene);
  for (const c of gltf.animations) clips[c.name] = c;
  msg.remove();
} catch (e) {
  msg.textContent = `主人公を読み込めませんでした（${e.message}）`;
  throw e;
}
setView(q.get('view') || 'front');
if (q.has('yaw')) hero.rotation.y = Number(q.get('yaw'));
if (clips[q.get('anim')]) play(q.get('anim'));
mixer.update(Number(q.get('t') || 0));

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  if (!shot) mixer.update(dt);
  controls.update();
  renderer.render(scene, camera);
  window.ready = true;
});
