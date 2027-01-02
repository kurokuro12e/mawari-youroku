// 人型キャラの見た目（セル影・輪郭線・表情の切り替え）
import * as THREE from 'three';
import { toonMaterial, addOutline, roomy } from './toon.js';

const q = new URLSearchParams(location.search), shared = toonMaterial({ vertexColors: true, ...(q.has('shot') && /^(quadra|hizan|koga|itoguri|hizuchi)$/.test(q.get('only')) ? { gloss: 1.1, lacquer: q.get('only') === 'quadra' ? 1 : 0.7 } : {}) });

// 髪・服は頂点の色、顔は絵。色の4番目の値を線の太さに使う
export function dressCharacter(root, { px = 2.3, shadow = true } = {}) {
  let paint;
  const bodies = [];
  root.traverse((o) => o.isMesh && bodies.push(o));
  for (const o of bodies) {
    if (o.isSkinnedMesh) roomy(o); else o.frustumCulled = false;
    if (o.name === 'facepaint') {
      const map = o.material.map.clone();
      map.repeat.set(1, 1);
      map.anisotropy = 4;
      o.material = new THREE.MeshBasicMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
      o.renderOrder = 2;
      paint = map;
      continue;
    }
    const c = o.geometry.attributes.color;
    o.material = shared;
    o.castShadow = shadow;
    o.receiveShadow = true;
    addOutline(o, px, c && ((i) => c.getW(i)));
  }
  root.userData.face = (k) => paint?.offset.set((k % 2) * 0.5, (k >> 1) * 0.5);   // 0通常 1まばたき 2笑い 3おどろき
  return root;
}
