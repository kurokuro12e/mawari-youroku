// 妖の見た目と動き。全員が骨を持ち（bones.js）、体ごと跳ねる・伸び縮みする動きと合わせて見せる
// モデルは1体・1段階ごとに別のファイル。使うときに読み、使わなくなったら手放す
import * as THREE from 'three';
import { stoneMaterial, toonMaterial, partMaterial, shadeMaterial, rustMaterial, addOutline, unpack } from './toon.js';
import { Bones, boneDef } from './bones.js';
import { FOES, kind, UNITS } from './data.js';
import { Aura, AURAS } from './aura.js';
import { BANG, HIT, motionOf, poseAt, spanOf, GIANT } from './motions.js';
import { CUE, cineOf } from './cine.js';

const mat = toonMaterial({ vertexColors: true, gloss: 0.95 });
// 機械の妖は、漆と鋼の照りを足す
const LACQUER = { enten: 0.8, enten2: 0.9, touten: 0.45, touten2: 0.5, kouten: 0.5, kouten2: 0.75, quadra: 1, hizan: 0.7, koga: 0.7, itoguri: 0.7, hizuchi: 0.7, kakegane: 0.14 }, shiny = {};
const ROCK = 2;   // 岩の目の細かさ
const matOf = (id) => (LACQUER[id] ? shiny[id] ??= toonMaterial({ vertexColors: true, gloss: 1.1, lacquer: LACQUER[id] }) : id === 'iwato' ? shiny[id] ??= stoneMaterial(ROCK) : mat);
const base = {}, rigs = {}, tmp = new THREE.Vector3(), turnQ = new THREE.Quaternion(), turnE = new THREE.Euler(), jobs = {}, live = new Set(), lost = new Set();
let fetcher = null;
export const faceKey = (id, form = 0) => (form ? kind(id) + (form + 1) : kind(id));   // 姿の名前（顔の絵とモデルのファイル名）
export const modelKey = (id, form = 0) => (FOES[id]?.of ? faceKey(FOES[id].of, FOES[id].form) : faceKey(id, form));   // さびた妖や、あらぶる主は、もとの妖のモデルを使う
export const allKeys = () => [...new Set(Object.keys(UNITS).flatMap((id) => [0, ...(UNITS[id].evo || []).map((_, i) => i + 1), ...(UNITS[id].peak ? [1] : [])].map((f) => modelKey(id, f)))), 'kazenushi', 'iwato', 'wasure', 'wasure2', 'wasurete'];
export function setFetcher(f) { fetcher = f; }                 // f(ファイル名) → gltf。読めなければ失敗を投げる
export const missing = (keys) => keys.filter((k) => lost.has(k));
export const loaded = () => Object.keys(jobs).filter((k) => jobs[k].done);
// そろうまで待つ。すでに読んであればすぐ終わる。読めなかった子は丸い仮の姿で出し、次に呼ばれたとき読み直す
export function ready(keys, step) {
  return Promise.all([...new Set(keys)].map(async (k) => {
    if (!jobs[k]) {
      const j = (jobs[k] = { done: false });
      j.p = fetcher(`youkai/${k}`).then((g) => { drop(k); lost.delete(k); g.scene.traverse((o) => { if (!o.isMesh) return; if (o.isSkinnedMesh && o.name === k) rigs[k] = boneDef(o); base[o.name] = unpack(o); if (o.userData.bone) base[o.name].userData.bone = o.userData.bone; }); if (!base[k]) throw new Error('empty'); }).catch(() => { lost.add(k); }).then(() => { j.done = true; if (lost.has(k)) delete jobs[k]; for (const y of live) if (y.want === k) { y.id = null; y.dress(); } });
    }
    await jobs[k].p; step?.();
  }));
}
function drop(k) {
  delete rigs[k];
  for (const n of Object.keys(base)) if (n.split('@')[0] === k) { const g = base[n].geometry || base[n]; g.dispose(); if (base[n].isMesh && base[n].userData.own) base[n].material.dispose(); delete base[n]; }
}
// 使っていない子のモデルを手放す。keep: 残しておく姿
export function trim(keep = [], max = 14) {
  const hold = new Set([...keep, ...[...live].map((y) => y.want)]), had = loaded(); let n = had.length;
  for (const k of had) if (n > max && !hold.has(k)) { drop(k); delete jobs[k]; n--; }
  return n;
}
// 姿の大きさ（うかぶ小物はのぞく）。まだ読んでいなければ null
export function extent(key) {
  const g = base[key]?.geometry || base[key]; if (!g || !jobs[key]?.done) return null; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; const wing = ['wingL', 'wingR', 'wheel'].map((s) => { const m = base[`${key}@${s}`], q = m?.geometry || m; if (q && !q.boundingBox) q.computeBoundingBox(); return q?.boundingBox; }).filter(Boolean);
  return { h: Math.max(b.max.y, ...wing.map((q) => q.max.y)) + 1.5 * (FLY[key.replace(/\d$/, '')] || 0), w: Math.max(b.max.x, -b.min.x, ...wing.map((q) => Math.max(q.max.x, -q.min.x))) };
}
// 顔の高さ（頭の骨の少し上）。戦闘で、名札に顔がかくれない大きさを決めるのに使う
export const faceAt = (key) => { const q = rigs[key]?.find((b) => b.name === 'head0'); return q ? q.at.y + 0.17 + 1.5 * (FLY[key.replace(/\d$/, '')] || 0) : 0; };
// 骨のある部品は、その子の骨につないで作る
function skin(id, rig) {
  const g = base[id], c = g.attributes.color, m = new THREE.SkinnedMesh(g, matOf(id.split('@')[0])); m.bind(rig.skeleton, new THREE.Matrix4()); m.frustumCulled = false; addOutline(m, 2.3, (i) => c.getW(i)); m.castShadow = true; return m;
}
function build(id) {
  let m;
  if (base[id]?.isMesh) m = base[id];
  else if (base[id]) {
    const g = base[id], c = g.attributes.color; m = new THREE.Mesh(g, matOf(id.split('@')[0]));
    addOutline(m, 2.3, c && ((i) => c.getW(i))); base[id] = m;
  } else { m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14).translate(0, 0.44, 0), toonMaterial({ color: 0xb8a8d8 })); m.userData.own = true; addOutline(m, 2.3); base[id] = m; }
  m.castShadow = true;   // 自分の影で顔が暗くならないよう、影は受けない
  return m.clone();
}
const PARTS = ['eye', 'shut', 'flame', 'flame2', 'flame3', 'aura', 'sac', 'wheel', 'float'], FLY = { kazekomori: 0.20, tenshou: 0.10, houou: 0.08, hizan: 0.12, momoguruma: 0.14 };
// 翼のある妖の羽ばたき: ふれ幅、かたむき（-は下げる）、速さ
const FLAP = { kazekomori: [0.34, 0.02, 4.6], kazekomori2: [0.24, -0.04, 3.2], hizan: [0.24, -0.10, 3.4], houou: [0.50, -0.34, 3.6], shamo: [0.13, -0.04, 2.4], sagi: [0.20, -0.12, 2.0], raizuku: [0.17, -0.08, 2.6], fubuki: [0.26, -0.16, 2.8], yata: [0.09, 0.05, 1.8], enten: [0.10, 0.02, 9] };
// 背に回る輪（日輪・雪の結晶）: まん中の高さ、おく行き、速さ
const HALO = { enten2: [1.72, -0.74, 0.35], touten2: [1.74, -0.92, -0.25], kouten2: [2.02, -0.98, 0.18] };
const a0 = (fall) => 1 - fall;
export class Youkai {
  // awake=false なら、wake() するまでモデルを読まない（遠くの妖や、隊にいない妖）
  constructor(name, form = 0, awake = true) {
    name = kind(name); const e = FOES[name]; if (e?.of) { name = e.of; form = e.form; }   // 野に出る進化形
    this.name = name; this.obj = new THREE.Group(); this.form = form; this.body = null; this.fires = [];
    this.blink = 1 + Math.random() * 3; this.t = Math.random() * 6; this.shake = this.fall = this.pop = 0; this.move = 0; this.down = false; this.float = FLY[this.name] || 0;
    this.mo = null; this.ps = {}; this.goal = new THREE.Vector3(0, 0, 1.6); this.rig = null;
    if (awake) this.wake();
  }
  // 部位のある相手（ヌシ）。空を飛ぶ姿・頭をかくす羽・傷んだ羽を、戦いの画面から動かす。tint は 左の羽・頭・右の羽（画面で見た向き）、belly は大ぶくろの色
  sky(giant = false) { this.air = { giant, raise: [0, 0, 0], sunk: [0, 0, 0], open: 0, fold: 0, hurt: [0, 0, 0, 0], lift: 1, t: 0, belly: new THREE.Color(1, 1, 1), tint: [0, 1, 2].map(() => new THREE.Vector4(1, 0, 0, 0)) }; if (live.has(this)) { this.id = null; this.dress(); } return this; }
  // 部位の場所（世界の座標）
  part(k, out = new THREE.Vector3()) { if (this.air?.giant) { const g = this.rig?.bone(['armR2', 'head0', 'armL2', 'jaw0'][k]); if (!g || k < 0) return this.obj.getWorldPosition(out); this.obj.updateWorldMatrix(true, true); return g.localToWorld(out.set([0.14, 0, -0.14, 0][k], [-0.20, 0.76, -0.20, 0.10][k], [0.40, 0.98, 0.40, 1.20][k])); } const b = this.rig?.bone(['armR1', 'head0', 'armL1', 'sp1'][k]); if (!b) return this.obj.getWorldPosition(out); this.obj.updateWorldMatrix(true, true); return b.localToWorld(out.set([-0.12, 0, 0.12, 0][k], k === 1 ? 0.12 : 0.05, [0.05, 0.25, 0.05, 0.40][k])); }
  // 画面で ふれた所が、体のどこか。左の羽・頭・右の羽・お腹 = 0〜3、ほかの所は -1、体に当たっていなければ null
  touch(ray) {
    if (!this.body) return null; const ms = []; this.obj.updateWorldMatrix(true, true);
    this.body.traverse((m) => { if (m.isMesh && m.visible && m.name !== 'line') { if (m.isSkinnedMesh) m.boundingSphere = m.boundingBox = null; ms.push(m); } });
    const h = ray.intersectObjects(ms, false)[0]; if (!h) return null; if (!this.rig) return { d: h.distance, k: -1 };
    let o = h.object; while (o && o !== this.sac) o = o.parent; if (o) return { d: h.distance, k: 3 };
    const g = h.object.geometry.attributes, w = g.skinWeight, x = g.skinIndex; if (!w) return { d: h.distance, k: -1 }; let q = 0; for (let i = 1; i < 4; i++) if (w.getComponent(h.face.a, i) > w.getComponent(h.face.a, q)) q = i;
    return { d: h.distance, k: ['armR', 'head', 'armL', ...(this.air?.giant ? ['jaw'] : [])].findIndex((n) => this.rig.list[x.getComponent(h.face.a, q)]?.name.startsWith(n)) };
  }
  get want() { return faceKey(this.name, this.form); }
  wake() { if (!live.has(this)) { live.add(this); this.dress(); } return this; }
  sleep() { live.delete(this); this.bare(); this.aur?.dispose(); this.aur = null; if (this.body) this.obj.remove(this.body); this.body = this.id = null; this.fires = []; return this; }
  // 進化の段階ごとの姿に作りかえる。まだ読んでいなければ、届くまでは前の姿のまま
  setForm(n) { if (this.form !== n) { this.form = n; if (live.has(this)) this.dress(); } return this; }
  bare() { this.rig?.dispose(); this.rig = null; }
  // 部品: 目・閉じた目・炎・大ぶくろ・まわりにうかぶ物
  dress() {
    const id = this.want; if (this.id === id && !lost.has(id)) return;
    if (!jobs[id]?.done && !lost.has(id)) { ready([id]); return; }
    this.id = id; if (this.body) this.obj.remove(this.body); this.bare(); this.rig = rigs[id] ? new Bones(rigs[id]) : null; this.body = this.rig ? skin(id, this.rig) : build(id); if (this.rig) this.body.add(this.rig.root); this.obj.add(this.body); this.fires = []; if (this.air && this.rig) { this.airMat?.dispose(); this.airMat = partMaterial(this.rig.list.map((b) => ['armR', 'head', 'armL'].findIndex((n) => b.name.startsWith(n))), this.air.tint, this.air.giant ? ROCK : 0); this.body.material = this.airMat; } const e = extent(id); this.tall = e ? Math.max(0.6, e.h - 1.5 * (FLY[this.name] || 0)) : 0.9; this.aur?.dispose(); this.aur = AURAS[id] && base[id] && !this.plain ? new Aura(id) : null;
    for (const k of ['L', 'R']) if (base[`${id}@wing${k}`]) this.body.add(skin(`${id}@wing${k}`, this.rig));
    if (this.aur) this.obj.add(this.aur.obj);
    for (const k of PARTS) {
      this[k === 'float' ? 'around' : k] = null; if (!base[`${id}@${k}`]) continue;
      const g0 = base[`${id}@${k}`], bone = (g0.geometry || g0).userData.bone; let p;
      if (this.rig && !bone) { p = skin(`${id}@${k}`, this.rig); this.body.add(p); if (k === 'eye' || k === 'shut') this[k] = p; continue; }
      p = build(`${id}@${k}`); if (k === 'sac' && this.air) { this.sacMat?.dispose(); p.material = this.sacMat = toonMaterial({ vertexColors: true, gloss: 0.95 }); p.material.color = this.air.belly; } if (this.rig) { const b = this.rig.bone(bone), h = new THREE.Group(); h.position.copy(this.rig.def[this.rig.list.indexOf(b)].at).negate(); h.add(p); b.add(h); } else this.body.add(p);
      if (k === 'float') this.around = p; else if (!k.startsWith('flame')) this[k] = p;
      else { const g = p.geometry; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()); this.fires.push({ p, root: new THREE.Vector3(c.x, b.min.y, c.z) }); }
    }
    this.cloak();
  }
  // 正体のわからない影にする。体は黒く、目だけ光る。veil で、体と目のこさを変える
  rust() { this.plain = true; this.sh = { body: rustMaterial(), eye: new THREE.MeshBasicMaterial({ color: 0xffc83a }), rust: true }; this.cloak(); return this; }                 // さびに のまれた姿
  shade(rim, eye, base = 0) { this.sh = { body: shadeMaterial(rim, base), eye: new THREE.MeshBasicMaterial({ color: eye, transparent: true }) }; this.cloak(); }
  unshade() { this.sh = null; this.sleep().wake(); }
  cloak() { if (!this.sh || !this.body) return; this.obj.traverse((m) => { if (m.name === 'line') m.visible = !!this.sh.rust; else if (m.isMesh) { m.material = this.sh.body; m.castShadow = !!this.sh.rust; } }); this.eye?.traverse((m) => { if (m.isMesh && m.name !== 'line') m.material = this.sh.eye; }); }
  veil(body, eye) { this.sh.body.opacity = body; this.sh.eye.opacity = eye; }
  // 攻撃と必殺技。goal=相手の場所（自分から見て）、from=と中から始める時刻
  play(kind, from = 0, own) { if (this.down) return; this.mo = { kind, m: GIANT[own] || motionOf(kind, this.name, this.form), t: from }; }
  attack() { if (this.mo?.kind !== 'waza') this.play('attack'); }
  show(kind, near = 1) { if (this.down) return; this.mo = { kind: 'waza', near, m: cineOf(this.name, this.form, kind), t: 0, bang: CUE.bang }; }      // わざの見せ場（cine.js）
  waza(from, own) { this.play('waza', from, own); }
  length() { return this.mo ? spanOf(this.mo.m, this.mo.kind) : 0; }
  get struck() { return !this.mo || this.mo.t >= (this.mo.bang || (this.mo.kind === 'waza' ? BANG : HIT)); }
  hurt() { this.shake = this.air?.giant ? 0.28 : 1; }   // 巨大ヌシは重いので、ほとんど ゆれない
  cheer() { this.pop = 1; }
  update(dt) {
    this.t += dt * (this.move > 0.1 ? (this.rig?.giant ? 5.2 : 11) : 3.2);
    for (const [k, v] of [['shake', 3.2], ['pop', 2]]) this[k] = Math.max(0, this[k] - dt * v);
    this.fall += ((this.down ? 1 : 0) - this.fall) * Math.min(1, dt * 7);
    if (this.mo && ((this.mo.t += dt) >= this.length() || this.down)) this.mo = null;
    if (!this.body) return;                                    // まだ読んでいる途中
    const mo = this.mo, z = this.ps; let hot = 0; if (mo) { poseAt(mo.m, mo.kind, mo.t, z); const c = mo.bang || (mo.kind === 'waza' ? BANG : HIT); hot = mo.t < c ? mo.t / c : Math.max(0, 1 - (mo.t - c) / (this.length() - c)); } else for (const n in z) z[n] = 0;
    if (this.air?.giant) this.loom(z, dt); else if (this.air) {                                            // 羽ばたいて うかぶ。傷んだ羽は下がり、かくす時は前へたたむ
      const q = this.air, m = 1 - q.fold; q.t += dt * (2.6 + 1.6 * Math.min(1, z.y || 0)); const w = Math.sin(q.t), l = q.lift * a0(this.fall); z.fo = 1.5 * q.fold; z.fe = 1.1; z.re = (z.re || 0) - 0.2 * q.fold; z.y = (z.y || 0) * 0.5 + 0.05 * Math.cos(q.t - 0.4) * l;
      for (const [d, k] of [['R', 0], ['L', 2]]) z['o' + d] = (z['o' + d] || 0) * m + (0.42 * w * l + 0.12) * m * (1 - 0.6 * q.hurt[k]) - 0.75 * q.hurt[k] * m - 0.25 * (1 - q.lift) - 0.5 * q.fold; z.kL = z.kR = -0.35 * l + 0.08 * Math.sin(q.t * 0.5) * l; z.be = (z.be || 0) + 0.12 * l * m + 0.35 * (1 - q.lift);
    }
    this.aur?.update(dt, (1 + 0.55 * hot + 0.6 * Math.sin(this.pop * Math.PI) + 0.06 * Math.sin(this.t * 1.3)) * (1 - this.fall));   // 気は、喜ぶ時に噴き上がる。戦闘の前衛（plain）には出さない
    if (this.shut) { if ((this.blink -= dt) < -0.12) this.blink = 2 + Math.random() * 3; const c = this.down || this.nap || this.blink < 0 || this.shake > 0.3; this.shut.visible = c; this.eye.visible = !c; }
    const f = FLAP[this.name]; let flap = [0, 0];                // 羽ばたき。攻める時と喜ぶ時は大きく速く、倒れたらたたむ
    if (f) { const e = (z.fl || 0) * 1.3 + Math.sin(this.pop * Math.PI); this.beat = (this.beat || 0) + dt * f[2] * (1 + 0.9 * e + (this.move > 0.1 ? 0.8 : 0)); flap = [f[0] * (1 + 0.5 * e) * (1 - this.fall), f[1] - 0.7 * this.fall]; }
    this.fires.forEach(({ p, root }, i) => {                    // 炎は根元を中心に、ゆらぎながら伸び縮みする
      const w = this.t + i * 1.9, big = 1 + 0.05 * Math.sin(w * 1.7) + 0.22 * hot + 0.2 * Math.sin(this.pop * Math.PI) - 0.3 * this.fall, side = 1 - (big - 1) * 0.3;
      p.rotation.set(0.04 * Math.sin(w * 1.1), 0, 0.05 * Math.sin(w * 0.9)); p.scale.set(side, big, side); p.position.copy(root).sub(tmp.copy(root).multiply(p.scale).applyEuler(p.rotation));
    });
    if (this.around) { this.around.position.y = 0.035 * Math.sin(this.t * 0.7) + 0.10 * Math.sin(this.pop * Math.PI); this.around.visible = this.fall < 0.6; const h = HALO[this.id]; if (h) { const a = this.around.rotation.z = (this.halo = (this.halo || 0) + dt * h[2] * (1 + 9 * hot)); this.around.position.x = h[0] * Math.sin(a); this.around.position.y += h[0] * (1 - Math.cos(a)); } }   // うかぶ狐火や提灯
    if (this.sac) { const k = 1 + 0.03 * Math.sin(this.t) + 0.55 * (this.puff || 0); this.sac.scale.setScalar(k); this.sac.position.set(0, 0.65 * (1 - k), 0.16 * (1 - k)); }   // 胸の大ぶくろ
    const b = this.body, s = Math.sin(this.t), up = this.move > 0.1 ? (this.rig?.giant ? 0.16 * (0.5 + 0.5 * Math.sin(this.t * 2)) : Math.abs(s)) : 0, p = Math.sin(this.pop * Math.PI), a = 1 - this.fall;
    const q = (this.move > 0.1 ? (up - 0.4) * 0.12 : s * 0.035) * a + p * 0.16 - this.shake * 0.18 + (z.s || 0) - this.fall * 0.28;
    b.scale.set(1 - q * 0.55, 1 + q, 1 - q * 0.55);
    b.position.set(Math.sin(this.shake * 22) * this.shake * 0.12, up * 0.17 + p * 0.35 + (z.y || 0) + this.float * a * (1 + 0.4 * s), 0);
    if (f && this.float) b.position.y += 0.07 * Math.cos(this.beat - 0.4) * a;   // 羽を打ちおろすと、体がうく
    b.rotation.set(-this.shake * 0.25, 0, this.fall * 1.35 + (this.move > 0.1 ? Math.sin(this.t * 0.5) * 0.08 : 0));
    this.doze = (this.doze || 0) + ((this.nap ? 1 : 0) - (this.doze || 0)) * Math.min(1, dt * 5);
    if (this.doze > 0.01) { const k = this.doze, h = 0.5 + 0.5 * Math.sin(this.t * 0.55); b.scale.set(1 + k * (0.05 + 0.03 * h), 1 - k * (0.13 - 0.06 * h), 1 + k * (0.05 + 0.03 * h)); b.position.y *= 1 - k; b.rotation.z += k * 0.13; b.rotation.x += k * 0.10; }   // ねむる。ゆっくり息をする
    if (mo) this.leap(z);
    this.rig?.pose(z, { t: this.t, dt, move: this.move > 0.1, fall: this.fall, air: this.float ? 0 : (z.y || 0) / 0.35 + p * 0.6 + (this.move > 0.1 ? 0 : up), hurt: this.shake * Math.sin(this.shake * Math.PI), beat: this.beat || 0, flap, body: b });
  }
  // 巨大ヌシのかまえ。raise=ふり上げている手（左右）と なぎはらいの引き、open=口の開き、fold=腕で顔をまもる、lift=0 で ひざをつく、hurt=しびれて だらりとする手
  loom(z, dt) {
    const q = this.air, c = this.mo ? 0 : 1, low = (1 - q.lift) * a0(this.fall); q.t += dt;
    for (const [d, k] of [['R', 0], ['L', 2]]) { const up = Math.max(0, q.raise[k]) * c, out = Math.max(0, -q.raise[k]) * c; z['a' + d] = (z['a' + d] || 0) + 1.12 * up + 0.85 * out + 0.36 * q.sunk[k] + 1.22 * q.fold - 0.28 * q.hurt[k] + 0.10 * low; z['o' + d] = (z['o' + d] || 0) + -0.30 * up + 0.95 * out - 0.42 * q.sunk[k] - 0.98 * q.fold - 0.16 * q.hurt[k] + 0.12 * low; z.tw += (d === 'R' ? 1 : -1) * (0.3 * up + 0.6 * out); z['w' + d] = (z['w' + d] || 0) + 0.75 * q.sunk[k] + 0.25 * q.fold; z.rx += 0.16 * q.sunk[k] - 0.12 * up; z.hd -= 0.25 * q.sunk[k]; }
    { const n = q.near || 0; z.hd += (0.40 + 0.08 * n) * c; z.rx += (0.05 + 0.13 * n) * c; }
    z.ja += 1.6 * q.open * c; z.hd += -0.25 * q.open * c + 0.10 * low + 0.35 * q.fold; z.rx += 0.06 * low; z.s += -0.06 * low + 0.05 * q.open * c; z.y -= 0.16 * low;
  }
  leap(z) {
    const b = this.body; b.position.x += this.goal.x * z.go * (this.mo?.near || 1) + z.x; b.position.z += this.goal.z * z.go * (this.mo?.near || 1); b.rotation.x += z.rx; if (this.rig?.giant && z.rx) b.position.y += Math.abs(Math.sin(z.rx)) * (z.rx < 0 ? 0.52 : 0.30); b.rotation.y += z.ry; b.rotation.z += z.rz;
    if (z.fx || z.fz) { const c = this.tall * 0.45; turnQ.setFromEuler(turnE.set(z.fx, 0, z.fz)); b.quaternion.multiply(turnQ); tmp.set(0, c, 0).applyQuaternion(b.quaternion); b.position.y += c - tmp.y; b.position.x -= tmp.x; b.position.z -= tmp.z; }
  }
}
