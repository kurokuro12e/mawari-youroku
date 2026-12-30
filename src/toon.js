// セル影と太い輪郭線。全キャラ・全建物で同じ見せ方にする
import * as THREE from 'three';

// 影と明るいの2段。境目はぼかさない
const ramp = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0, 255, 255, 255, 255]), 8, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

export const INK = 0x2a1626;
export const outlineUniforms = { uRes: { value: new THREE.Vector2(390, 464) }, uInk: { value: 1 } };

export function toonMaterial(opts = {}) {
  return new THREE.MeshToonMaterial({ gradientMap: ramp, ...opts });
}

const cache = new Map();
export function outlineMaterial(px = 2, { color = INK, skinned = false, instanced = false } = {}) {
  const key = [px, color, skinned, instanced].join();
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, outlineUniforms, { uPx: { value: px } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aLine; uniform vec2 uRes; uniform float uPx; uniform float uInk;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec3 ln = aLine.xyz;
        #ifdef USE_SKINNING
          ln = (skinMatrix * vec4(ln, 0.0)).xyz;
        #endif
        #ifdef USE_INSTANCING
          ln = mat3(instanceMatrix) * ln;
        #endif
        vec3 vn = normalize(normalMatrix * ln);
        vec2 dir = (projectionMatrix * vec4(vn, 0.0)).xy;
        // 遠いほど細くして、小さく映っても線でつぶれないようにする
        float w = uPx * uInk * aLine.w * clamp(9.0 / gl_Position.w, 0.30, 1.6) * uRes.y / 464.0;
        gl_Position.xy += dir / max(length(dir), 1e-4) * w * 2.0 / uRes * gl_Position.w;
        gl_Position.z += 0.00012 * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => 'line';
  cache.set(key, m);
  return m;
}

// 同じ位置の頂点の法線をならして、角で線が切れないようにする
export function addLineAttribute(geo, widthOf) {
  if (geo.attributes.aLine) return geo;
  const p = geo.attributes.position, n = geo.attributes.normal, sum = new Map(), keys = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
    keys.push(k);
    const v = sum.get(k) || sum.set(k, [0, 0, 0]).get(k);
    v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i);
  }
  const a = new Float32Array(p.count * 4);
  keys.forEach((k, i) => {
    const v = sum.get(k), l = Math.hypot(...v);
    if (l < 0.05) a.set([n.getX(i), n.getY(i), n.getZ(i)], i * 4);
    else a.set([v[0] / l, v[1] / l, v[2] / l], i * 4);
    a[i * 4 + 3] = widthOf ? widthOf(i) : 1;
  });
  geo.setAttribute('aLine', new THREE.BufferAttribute(a, 4));
  return geo;
}

export function addOutline(mesh, px, widthOf) {
  addLineAttribute(mesh.geometry, widthOf);
  let o;
  if (mesh.isSkinnedMesh) {
    o = new THREE.SkinnedMesh(mesh.geometry, outlineMaterial(px, { skinned: true }));
    o.bind(mesh.skeleton, mesh.bindMatrix);
  } else if (mesh.isInstancedMesh) {
    o = new THREE.InstancedMesh(mesh.geometry, outlineMaterial(px, { instanced: true }), mesh.count);
    o.instanceMatrix = mesh.instanceMatrix;
  } else o = new THREE.Mesh(mesh.geometry, outlineMaterial(px));
  o.name = 'line';
  o.frustumCulled = mesh.frustumCulled;
  mesh.add(o);
  return o;
}

export function toonLights(scene, shadowSize = 1024) {
  const hemi = new THREE.HemisphereLight(0xdfe6ff, 0xc9b4d8, 1.75);
  const key = new THREE.DirectionalLight(0xfff3dc, 2.1);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.normalBias = 0.02;
  key.shadow.bias = -0.0006;
  scene.add(hemi, key, key.target);
  return { hemi, key };
}
