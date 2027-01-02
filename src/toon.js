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

// 割れた玄武岩。大きなむら・こまかい粒・細いひびを、場所から計算して重ねる（金や火の色には かけない）。面ごとに空がうつり、固く見える
const ROCK = `varying vec3 vRock;
  float kh(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float kn(vec3 x) { vec3 i = floor(x), w = fract(x); w = w * w * (3.0 - 2.0 * w); return mix(mix(mix(kh(i), kh(i + vec3(1,0,0)), w.x), mix(kh(i + vec3(0,1,0)), kh(i + vec3(1,1,0)), w.x), w.y), mix(mix(kh(i + vec3(0,0,1)), kh(i + vec3(1,0,1)), w.x), mix(kh(i + vec3(0,1,1)), kh(i + vec3(1,1,1)), w.x), w.y), w.z); }`;
function stone(m, span) {
  const f = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    f(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvRock = position * ${span.toFixed(3)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ROCK}`).replace('#include <color_fragment>', `#include <color_fragment>
      { float on = smoothstep(0.0, 0.02, diffuseColor.b - diffuseColor.r), a = kn(vRock * 1.1 + 4.0), g = kn(vRock * vec3(5.0, 19.0, 5.0) + 2.0), w = kn(vRock * 2.3 + 20.0);
        float line = abs(kn(vRock * vec3(1.5, 3.4, 1.9) + 11.0) - 0.5), cut = (1.0 - smoothstep(0.0025, 0.007, line)) * smoothstep(0.62, 0.72, w);
        vec3 c = diffuseColor.rgb * (0.80 + 0.40 * a) * (0.90 + 0.20 * g); c = mix(c, c * 1.5 + vec3(0.10, 0.13, 0.18), cut * 0.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, c, on); }`);
  };
}
export function stoneMaterial(span) { const m = toonMaterial({ vertexColors: true, gloss: 0.55, lacquer: 0.55 }); stone(m, span); m.customProgramCacheKey = () => 'stone' + span; return m; }

// 部位ごとに色をかえられる素材。part[骨の番号]=部位（0〜2、なければ-1）、tint[部位]=色と こさ
export function partMaterial(part, tint, rock = 0) {
  const m = rock ? stoneMaterial(rock) : toonMaterial({ vertexColors: true, gloss: 0.95 }), f = m.onBeforeCompile, w = [0, 1, 2].map((k) => part.map((p, i) => (p === k ? `step(abs(i - ${i}.0), 0.5)` : '')).filter(Boolean).join(' + ') || '0.0');
  m.onBeforeCompile = (s) => {
    f(s); s.uniforms.uTint = { value: tint };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vPart;\nvec3 partOf(float i) { return vec3(${w.join(', ')}); }`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = partOf(skinIndex.x) * skinWeight.x + partOf(skinIndex.y) * skinWeight.y + partOf(skinIndex.z) * skinWeight.z + partOf(skinIndex.w) * skinWeight.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPart;\nuniform vec4 uTint[3];').replace('#include <color_fragment>', '#include <color_fragment>\nfor (int i = 0; i < 3; i++) diffuseColor.rgb = mix(diffuseColor.rgb, uTint[i].rgb * (0.45 + 0.75 * dot(diffuseColor.rgb, vec3(0.33))), uTint[i].a * vPart[i]);');
  };
  m.customProgramCacheKey = () => 'part' + rock + part.join(); return m;
}

// さびに のまれた体。もとの模様と陰影を残したまま、赤茶のさびが まだらに広がり、ふちが こげる
let rustMat = null;
export function rustMaterial() {
  if (rustMat) return rustMat; const m = rustMat = toonMaterial({ vertexColors: true, gloss: 0.35 }), f = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    f(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRust;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRust = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRust;
      float rh(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float rn(vec3 x) { vec3 i = floor(x), w = fract(x); w = w * w * (3.0 - 2.0 * w); return mix(mix(mix(rh(i), rh(i + vec3(1,0,0)), w.x), mix(rh(i + vec3(0,1,0)), rh(i + vec3(1,1,0)), w.x), w.y), mix(mix(rh(i + vec3(0,0,1)), rh(i + vec3(1,0,1)), w.x), mix(rh(i + vec3(0,1,1)), rh(i + vec3(1,1,1)), w.x), w.y), w.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float n = rn(vRust * 6.0 + 9.0) * 0.6 + rn(vRust * 14.0 + 3.0) * 0.28 + rn(vRust * 34.0 + 5.0) * 0.12, l = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
        float r = smoothstep(0.36, 0.44, n), pit = smoothstep(0.60, 0.66, n), rim = r * (1.0 - smoothstep(0.44, 0.49, n));
        vec3 dull = mix(vec3(l), diffuseColor.rgb, 0.45) * vec3(0.72, 0.60, 0.52), rust = mix(vec3(0.42, 0.10, 0.025), vec3(0.72, 0.25, 0.05), smoothstep(0.42, 0.62, n)) * (0.72 + 0.5 * l);
        diffuseColor.rgb = mix(mix(mix(dull, rust, r), vec3(0.13, 0.035, 0.02), pit * 0.75), vec3(0.16, 0.04, 0.02), rim * 0.6); }`);
  };
  m.customProgramCacheKey = () => 'rust'; return m;
}

// 正体のわからない影。まっ黒な体に、ふちだけ色の光がまわる
export function shadeMaterial(color, base = 0) {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, color: 0x000000, transparent: true });
  m.onBeforeCompile = (s) => { s.uniforms.uRim = { value: new THREE.Color(color) }; s.uniforms.uBase = { value: new THREE.Color(base) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim, uBase;').replace('#include <opaque_fragment>', 'outgoingLight = uBase + vec3(0.012, 0.008, 0.03) + uRim * pow(1.0 - max(dot(normal, normalize(vViewPosition)), 0.0), 3.2) * 0.85;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'shade'; return m;
}

const cache = new Map();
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
  o.frustumCulled = mesh.frustumCulled; if (mesh.boundingSphere) o.boundingSphere = mesh.boundingSphere;
  mesh.add(o);
  return o;
}

// 骨で動く体を、画面の外にいる時だけ描かない。腕や しっぽが のびても切れないよう、体より ずっと大きい球で しらべる（影は 光から見た 別の判定なので、のこる）
export function roomy(mesh) {
  const g = mesh.geometry; if (!mesh.isSkinnedMesh) return mesh; if (!g.boundingSphere) g.computeBoundingSphere();
  const b = mesh.boundingSphere = g.boundingSphere.clone(); b.radius = b.radius * 2 + 1; mesh.frustumCulled = true; return mesh;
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

// 主人公の手前に立つ建物も、同じように網目に抜く。こちらは面ごとの近さで決める
export function throughWall(m, line) {
  const n = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '';
  n.onBeforeCompile = (s, r) => {
    was?.call(n, s, r); Object.assign(s.uniforms, { uWall: heroCut.uCut, uFB: heroCut.uFB, uHC: heroCut.uHC });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWall; uniform vec2 uFB; uniform vec2 uHC;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec2 q = (gl_FragCoord.xy / uFB - uHC) * vec2(1.0, 0.9); float k = smoothstep(0.42, 0.26, length(q)) * smoothstep(0.9, 1.7, uWall - 1.0 / gl_FragCoord.w);
        ivec2 b = ivec2(gl_FragCoord.xy) & 3; float t = float((b.x * 5 + b.y * 7 + b.x * b.y * 3) & 15) / 16.0; ${line ? 'if (k > 0.03) discard;' : 'if (k * 1.1 > t + 0.03) discard;'} }`);
  };
  n.customProgramCacheKey = () => 'wall' + (line ? 'L' : 'M') + key; return n;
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

// 夜になると、窓や提げ灯りのガラス（この色で塗った所）に火がともる
export const nightUniforms = { uNight: { value: 0 } };
export function litAtNight(m) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    was(s, r); Object.assign(s.uniforms, nightUniforms);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(1.35, 0.86, 0.30), uNight * (1.0 - smoothstep(0.03, 0.09, distance(vColor.rgb, vec3(1.0, 0.737, 0.195)))));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'lit'; return m;
}
// 塔の中で、主人公より手前にある高い物をすかす。uCut = 主人公の x, z と、そこからカメラへの向き
export const cutUniforms = { uCut: { value: new THREE.Vector4(0, 0, 0, 1) } };
export function cutaway(m) {
  const n = m.clone(); n.onBeforeCompile = (s, r) => {
    m.onBeforeCompile(s, r); Object.assign(s.uniforms, cutUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform vec4 uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vWP.y > 1.4 && dot(vWP.xz - uCut.xy, uCut.zw) > 0.9) discard;');
  };
  n.customProgramCacheKey = () => 'cut' + (m.name || '') + m.customProgramCacheKey(); return n;
}
