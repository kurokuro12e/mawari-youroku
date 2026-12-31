// セル影と太い輪郭線。全キャラ・全建物で同じ見せ方にする
import * as THREE from 'three';

// 影と明るいの2段。境目はぼかさない
const ramp = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0, 255, 255, 255, 255]), 8, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

export const INK = 0x2a1626;
export const outlineUniforms = { uRes: { value: new THREE.Vector2(390, 464) }, uInk: { value: 1 } };

// gloss: 艶の強さ。丸い照り返しと、ふちの光を足す。地面など絵をはった面には出さない
// lacquer: 漆ぬり・鋼の照り。空のうつりこみの帯と、するどい光の点を重ねる
export function toonMaterial({ gloss, lacquer = 0, ...opts } = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, ...opts }), k = gloss ?? (opts.map ? 0 : 0.4);
  if (k) m.onBeforeCompile = (s) => {
    s.uniforms.uGloss = { value: k }; s.uniforms.uLac = { value: lacquer };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGloss, uLac;').replace('#include <opaque_fragment>', `
      #if NUM_DIR_LIGHTS > 0
      { vec3 gv = normalize(vViewPosition), gh = normalize(normalize(directionalLights[0].direction * 0.8 + vec3(0.0, 0.25, 0.0)) + gv); float gn = max(dot(normal, gh), 0.0), gr = 1.0 - max(dot(normal, gv), 0.0);
        float gs = smoothstep(0.962, 0.985, gn) * 0.62 + pow(gn, 14.0) * 0.20 + smoothstep(0.55, 0.95, gr) * max(normal.y * 0.6 + 0.4, 0.0) * 0.26;
        outgoingLight += mix(vec3(1.0), diffuseColor.rgb, 0.3) * gs * uGloss;
        if (uLac > 0.0) { vec3 lr = reflect(-gv, normal); float up = lr.y + lr.x * 0.10, sky = smoothstep(0.30, 0.36, up) * smoothstep(0.86, 0.52, up), low = smoothstep(-0.30, -0.42, up) * smoothstep(-0.85, -0.55, up);
          vec3 tint = mix(vec3(0.80, 0.89, 1.0), diffuseColor.rgb * 2.2 + 0.05, 0.42);
          outgoingLight += uLac * (tint * (sky * 0.30 + low * 0.07 + pow(gr, 3.0) * 0.22) + vec3(1.0) * smoothstep(0.990, 0.995, gn) * 0.75); } }
      #endif
      #include <opaque_fragment>`);
  };
  return m;
}

const cache = new Map();
// 翼のしなり。根元 uP を中心に、羽先ほど遅れて大きく動く。u = { p:根元, w:(時刻, ふれ幅, かたむき, 左右) }
const BEND = `uniform vec3 uP; uniform vec4 uW;
mat2 bendM(vec3 q, out float lag) { float r = length(q.xy - uP.xy); lag = uW.x - r * 1.5; float a = uW.w * (uW.y * sin(lag) + uW.z) * smoothstep(0., .30, r) * (.72 + .28 * smoothstep(.3, 1.2, r)); return mat2(cos(a), sin(a), -sin(a), cos(a)); }
vec3 bendP(vec3 q) { float lag; mat2 m = bendM(q, lag); vec2 d = q.xy - uP.xy; return vec3(uP.xy + m * d, q.z + uW.y * .34 * cos(lag) * length(d) * smoothstep(.1, .6, length(d))); }
vec3 bendN(vec3 q, vec3 n) { float lag; mat2 m = bendM(q, lag); return vec3(m * n.xy, n.z); }`;
export function bendable(m, u, normal = true) {
  const before = m.onBeforeCompile, key = normal ? 'bend' : 'bendline';
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); s.uniforms.uP = u.p; s.uniforms.uW = u.w;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = bendP(position);');
    s.vertexShader = normal ? s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = bendN(position, objectNormal);') : s.vertexShader.replace('vec3 ln = aLine.xyz;', 'vec3 ln = bendN(position, aLine.xyz);');
  };
  m.customProgramCacheKey = () => key; return m;
}
// 体の動き。腕（体から離れた所）をふり、胴をねじる・おじぎ・横へしならせる。骨のない模型を、なめらかに曲げる
// a=(腕のはじまり, ぼかし, 下, 上) q=(肩の高さ, 体の高さ, 右ふり, 左ふり) o=(右上げ, 左上げ, ねじり, おじぎ) v=(横しなり, 前のび, 腕のうしろのはし)
const WARP = `uniform vec4 wA, wQ, wO, wV;
mat2 wR(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void warp(inout vec3 p, inout vec3 n) {
  if (wA.x > 0.) { float r = step(p.x, 0.), w = smoothstep(wA.x - wA.y, wA.x + wA.y, abs(p.x)) * smoothstep(wA.z - .08, wA.z + .08, p.y) * (1. - smoothstep(wA.w - .08, wA.w + .08, p.y)) * smoothstep(wV.z - .07, wV.z + .07, p.z); vec2 c = vec2((1. - 2. * r) * (wA.x - wA.y), wQ.x);
    mat2 lift = wR(w * mix(wO.y, -wO.x, r)), swing = wR(-w * mix(wQ.w, wQ.z, r)); p.xy = lift * (p.xy - c) + c; n.xy = lift * n.xy; p.yz = swing * (p.yz - vec2(c.y, 0.)) + vec2(c.y, 0.); n.yz = swing * n.yz; }
  float k = clamp(p.y / wQ.y, 0., 1.3); k = k * k * (3. - 2. * min(k, 1.)); p.z += wV.y * smoothstep(0., .5, p.z);
  mat2 t = wR(-wO.z * k), b = wR(wO.w * k * .8), s = wR(-wV.x * k); p.xz = t * p.xz; n.xz = t * n.xz; p.yz = b * p.yz; n.yz = b * n.yz; p.xy = s * p.xy; n.xy = s * n.xy;
}`;
export function warpable(m, u, wing = false) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(), at = wing ? 'bendP(position)' : 'position';
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); Object.assign(s.uniforms, { wA: u.a, wQ: u.q, wO: u.o, wV: u.v });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + WARP).replace('#include <defaultnormal_vertex>', `{ vec3 wp = ${at}; warp(wp, objectNormal); }\n#include <defaultnormal_vertex>`)
      .replace('#include <project_vertex>', '{ vec3 wn = vec3(0.0); warp(transformed, wn); }\n#include <project_vertex>').replace(/vec3 ln = ([^;]+);/, `vec3 ln = $1; { vec3 wq = ${at}; warp(wq, ln); }`);
  };
  m.customProgramCacheKey = () => 'warp' + (wing ? 'w' : '') + m.type + key; return m;
}
export function outlineMaterial(px = 2, { color = INK, skinned = false, instanced = false, own = false } = {}) {
  const key = [px, color, skinned, instanced].join();
  if (!own && cache.has(key)) return cache.get(key);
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
  if (!own) cache.set(key, m);
  return m;
}

// 16ビットで小さく書いてあるモデルを、ふつうの数にもどす（tools/blender/glb.py の small）
export function unpack(mesh) {
  const g = mesh.geometry, p = g.attributes.position;
  if (p.array instanceof Float32Array) return g;
  for (const k of ['position', 'normal']) {
    const a = g.attributes[k], s = k === 'position' ? mesh.scale.x : 1, f = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) f.set([a.getX(i) * s, a.getY(i) * s, a.getZ(i) * s], i * 3);
    g.setAttribute(k, new THREE.BufferAttribute(f, 3));
  }
  mesh.scale.setScalar(1); g.boundingBox = g.boundingSphere = null; g.computeBoundingSphere();
  return g;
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

// 主人公の手前にかぶさる葉は、網目に抜いて姿を見せる
export const heroCut = { uCut: { value: 0 }, uFB: { value: new THREE.Vector2(780, 928) }, uHC: { value: new THREE.Vector2(0.5, 0.4) } };
export function seeThrough(m, from) {
  const before = from?.onBeforeCompile || m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); Object.assign(s.uniforms, heroCut);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = -(modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0)).z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vC; uniform float uCut; uniform vec2 uFB; uniform vec2 uHC;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float vd = 1.0 / gl_FragCoord.w; vec2 q = (gl_FragCoord.xy / uFB - uHC) * vec2(1.0, 0.9);
        float k = smoothstep(0.66, 0.48, length(q)) * step(vC, uCut + 0.5); k = max(k, smoothstep(3.4, 1.8, vd));
        ivec2 b = ivec2(gl_FragCoord.xy) & 3; float t = float((b.x * 5 + b.y * 7 + b.x * b.y * 3) & 15) / 16.0;
        ${from ? 'if (k > 0.03 || vC < 3.6) discard;' : 'if (k > t + 0.03) discard;'} }`);
  };
  m.customProgramCacheKey = () => 'see' + (from ? 'line' : 'mat');
  return m;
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
