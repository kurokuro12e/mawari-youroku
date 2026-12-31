// 妖の見た目と動き。骨は使わず、跳ねる・伸び縮みする・傾く動きで見せる
// モデルは1体・1段階ごとに別のファイル。使うときに読み、使わなくなったら手放す
import * as THREE from 'three';
import { toonMaterial, addOutline, unpack, bendable, outlineMaterial } from './toon.js';
import { UNITS } from './data.js';
import { Aura, AURAS } from './aura.js';

const mat = toonMaterial({ vertexColors: true, gloss: 0.95 });
// 機械の妖は、漆と鋼の照りを足す
const LACQUER = { quadra: 1, hizan: 0.7, koga: 0.7, itoguri: 0.7, hizuchi: 0.7 }, shiny = {};
const matOf = (id) => (LACQUER[id] ? shiny[id] ??= toonMaterial({ vertexColors: true, gloss: 1.1, lacquer: LACQUER[id] }) : mat);
const base = {}, tmp = new THREE.Vector3(), jobs = {}, live = new Set(), lost = new Set();
let fetcher = null;
export const faceKey = (id, form = 0) => (form ? id + (form + 1) : id);   // 姿の名前（顔の絵とモデルのファイル名）
export const modelKey = (id, form = 0) => faceKey(id, form);
export const allKeys = () => [...new Set(Object.keys(UNITS).flatMap((id) => [0, ...(UNITS[id].evo || []).map((_, i) => i + 1)].map((f) => modelKey(id, f)))), 'kazenushi'];
export function setFetcher(f) { fetcher = f; }                 // f(ファイル名) → gltf。読めなければ失敗を投げる
export const missing = (keys) => keys.filter((k) => lost.has(k));
export const loaded = () => Object.keys(jobs).filter((k) => jobs[k].done);
// そろうまで待つ。すでに読んであればすぐ終わる。読めなかった子は丸い仮の姿で出し、次に呼ばれたとき読み直す
export function ready(keys, step) {
  return Promise.all([...new Set(keys)].map(async (k) => {
    if (!jobs[k]) {
      const j = (jobs[k] = { done: false });
      j.p = fetcher(`youkai/${k}`).then((g) => { drop(k); lost.delete(k); g.scene.traverse((o) => { if (o.isMesh) base[o.name] = unpack(o); }); if (!base[k]) throw new Error('empty'); }).catch(() => { lost.add(k); }).then(() => { j.done = true; if (lost.has(k)) delete jobs[k]; for (const y of live) if (y.want === k) { y.id = null; y.dress(); } });
    }
    await jobs[k].p; step?.();
  }));
}
function drop(k) {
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
  const g = base[key]?.geometry || base[key]; if (!g || !jobs[key]?.done) return null; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; const wing = ['L', 'R'].map((s) => { const m = base[`${key}@wing${s}`], q = m?.geometry || m; if (q && !q.boundingBox) q.computeBoundingBox(); return q?.boundingBox; }).filter(Boolean);
  return { h: Math.max(b.max.y, ...wing.map((q) => q.max.y)) + 1.5 * (FLY[key.replace(/\d$/, '')] || 0), w: Math.max(b.max.x, -b.min.x, ...wing.map((q) => Math.max(q.max.x, -q.min.x))) };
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
const PARTS = ['eye', 'shut', 'flame', 'flame2', 'flame3', 'aura', 'sac', 'float'], FLY = { kazekomori: 0.20, tenshou: 0.10, houou: 0.08, hizan: 0.12 };
// 翼のある妖の羽ばたき: ふれ幅、かたむき（-は下げる）、速さ
const FLAP = { hizan: [0.24, -0.10, 3.4], houou: [0.50, -0.34, 3.6], shamo: [0.13, -0.04, 2.4], sagi: [0.20, -0.12, 2.0], raizuku: [0.17, -0.08, 2.6], fubuki: [0.26, -0.16, 2.8], yata: [0.09, 0.05, 1.8] };
export class Youkai {
  // awake=false なら、wake() するまでモデルを読まない（遠くの妖や、隊にいない妖）
  constructor(name, form = 0, awake = true) {
    this.name = name; this.obj = new THREE.Group(); this.form = form; this.body = null; this.fires = [];
    this.blink = 1 + Math.random() * 3; this.t = Math.random() * 6; this.lunge = this.shake = this.fall = this.pop = 0; this.move = 0; this.down = false; this.float = FLY[this.name] || 0;
    if (awake) this.wake();
  }
  get want() { return faceKey(this.name, this.form); }
  wake() { if (!live.has(this)) { live.add(this); this.dress(); } return this; }
  sleep() { live.delete(this); this.bare(); this.aur?.dispose(); this.aur = null; if (this.body) this.obj.remove(this.body); this.body = this.id = null; this.fires = []; return this; }
  // 進化の段階ごとの姿に作りかえる。まだ読んでいなければ、届くまでは前の姿のまま
  setForm(n) { if (this.form !== n) { this.form = n; if (live.has(this)) this.dress(); } return this; }
  bare() { for (const m of this.wings || []) m.traverse((o) => o.isMesh && o.material.dispose()); this.wings = []; }
  // 翼: 体ごとに自分の材質を持ち、しならせる
  wing(k, s) {
    const m = build(k), g = m.geometry, u = { p: { value: new THREE.Vector3() }, w: { value: new THREE.Vector4(0, 0, 0, s) } }; m.frustumCulled = false;
    if (!g.userData.root) { const p = g.attributes.position, c = new THREE.Vector3(); let n = 0, lo = 9; for (let i = 0; i < p.count; i++) lo = Math.min(lo, p.getX(i) * s); for (let i = 0; i < p.count; i++) if (p.getX(i) * s < lo + 0.07) { c.x += p.getX(i); c.y += p.getY(i); c.z += p.getZ(i); n++; } g.userData.root = c.divideScalar(n); }
    u.p.value.copy(g.userData.root); m.material = bendable(toonMaterial({ vertexColors: true, gloss: 0.95, lacquer: LACQUER[this.name] || 0 }), u); for (const o of m.children) { o.material = bendable(outlineMaterial(2.3, { own: true }), u, false); o.frustumCulled = false; }
    m.userData.u = u; this.wings.push(m); return m;
  }
  // 部品: 目・閉じた目・炎・大ぶくろ・まわりにうかぶ物
  dress() {
    const id = this.want; if (this.id === id && !lost.has(id)) return;
    if (!jobs[id]?.done && !lost.has(id)) { ready([id]); return; }
    this.id = id; if (this.body) this.obj.remove(this.body); this.body = build(id); this.obj.add(this.body); this.fires = []; this.bare(); this.aur?.dispose(); this.aur = AURAS[id] && base[id] && !this.plain ? new Aura(id) : null;
    for (const [k, s] of [['L', 1], ['R', -1]]) if (base[`${id}@wing${k}`]) this.body.add(this.wing(`${id}@wing${k}`, s));
    if (this.aur) this.obj.add(this.aur.obj);
    for (const k of PARTS) {
      this[k === 'float' ? 'around' : k] = null; if (!base[`${id}@${k}`]) continue;
      const p = build(`${id}@${k}`); this.body.add(p); if (k === 'float') this.around = p; else if (!k.startsWith('flame')) this[k] = p;
      else { const g = p.geometry; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()); this.fires.push({ p, root: new THREE.Vector3(c.x, b.min.y, c.z) }); }
    }
  }
  attack() { this.lunge = 1; }
  hurt() { this.shake = 1; }
  cheer() { this.pop = 1; }
  update(dt) {
    this.t += dt * (this.move > 0.1 ? 11 : 3.2);
    for (const [k, v] of [['lunge', 2.8], ['shake', 3.2], ['pop', 2]]) this[k] = Math.max(0, this[k] - dt * v);
    this.fall += ((this.down ? 1 : 0) - this.fall) * Math.min(1, dt * 7);
    if (!this.body) return;                                    // まだ読んでいる途中
    this.aur?.update(dt, (1 + 0.55 * Math.sin(this.lunge * Math.PI) + 0.6 * Math.sin(this.pop * Math.PI) + 0.06 * Math.sin(this.t * 1.3)) * (1 - this.fall));   // 気は、喜ぶ時に噴き上がる。戦闘の前衛（plain）には出さない
    if (this.shut) { if ((this.blink -= dt) < -0.12) this.blink = 2 + Math.random() * 3; const c = this.down || this.blink < 0 || this.shake > 0.3; this.shut.visible = c; this.eye.visible = !c; }
    if (this.wings.length) {                                    // 羽ばたき。攻める時と喜ぶ時は大きく速く、倒れたらたたむ
      const f = FLAP[this.name] || [0.2, 0, 2.4], e = Math.sin(this.lunge * Math.PI) + Math.sin(this.pop * Math.PI); this.beat = (this.beat || 0) + dt * f[2] * (1 + 0.9 * e + (this.move > 0.1 ? 0.8 : 0));
      for (const w of this.wings) { const v = w.userData.u.w.value; v.x = this.beat + 0.25 * Math.sin(this.beat); v.y = f[0] * (1 + 0.5 * e) * (1 - this.fall); v.z = f[1] - 0.7 * this.fall; }
    }
    this.fires.forEach(({ p, root }, i) => {                    // 炎は根元を中心に、ゆらぎながら伸び縮みする
      const w = this.t + i * 1.9, big = 1 + 0.05 * Math.sin(w * 1.7) + 0.22 * Math.sin(this.lunge * Math.PI) + 0.2 * Math.sin(this.pop * Math.PI) - 0.3 * this.fall, side = 1 - (big - 1) * 0.3;
      p.rotation.set(0.04 * Math.sin(w * 1.1), 0, 0.05 * Math.sin(w * 0.9)); p.scale.set(side, big, side); p.position.copy(root).sub(tmp.copy(root).multiply(p.scale).applyEuler(p.rotation));
    });
    if (this.around) { this.around.position.y = 0.035 * Math.sin(this.t * 0.7) + 0.10 * Math.sin(this.pop * Math.PI); this.around.visible = this.fall < 0.6; }   // うかぶ狐火や提灯
    if (this.sac) { const k = 1 + 0.03 * Math.sin(this.t) + 0.55 * (this.puff || 0); this.sac.scale.setScalar(k); this.sac.position.set(0, 0.65 * (1 - k), 0.16 * (1 - k)); }   // 胸の大ぶくろ
    const b = this.body, s = Math.sin(this.t), up = this.move > 0.1 ? Math.abs(s) : 0, l = Math.sin(this.lunge * Math.PI), p = Math.sin(this.pop * Math.PI), a = 1 - this.fall;
    const q = (this.move > 0.1 ? (up - 0.4) * 0.12 : s * 0.035) * a + p * 0.16 - this.shake * 0.18 + l * 0.08 - this.fall * 0.28;
    b.scale.set(1 - q * 0.55, 1 + q, 1 - q * 0.55);
    b.position.set(Math.sin(this.shake * 22) * this.shake * 0.12, up * 0.17 + p * 0.35 + l * 0.25 + this.float * a * (1 + 0.4 * s), l * 0.75);
    if (this.wings.length && this.float) b.position.y += 0.07 * Math.cos(this.beat - 0.4) * a;   // 羽を打ちおろすと、体がうく
    b.rotation.set(l * 0.35 - this.shake * 0.25, 0, this.fall * 1.35 + (this.move > 0.1 ? Math.sin(this.t * 0.5) * 0.08 : 0));
  }
}
