// 妖の見た目と動き。骨は使わず、跳ねる・伸び縮みする・傾く動きで見せる
// モデルは1体・1段階ごとに別のファイル。使うときに読み、使わなくなったら手放す
import * as THREE from 'three';
import { toonMaterial, addOutline, unpack } from './toon.js';
import { UNITS } from './data.js';
import { Aura } from './aura.js';

const mat = toonMaterial({ vertexColors: true, gloss: 0.95 });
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
  const g = base[key]?.geometry || base[key]; if (!g || !jobs[key]?.done) return null; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return { h: b.max.y + 1.5 * (FLY[key.replace(/\d$/, '')] || 0), w: Math.max(b.max.x, -b.min.x) };
}
function build(id) {
  let m;
  if (base[id]?.isMesh) m = base[id];
  else if (base[id]) {
    const g = base[id], c = g.attributes.color; m = new THREE.Mesh(g, mat);
    addOutline(m, 2.3, c && ((i) => c.getW(i))); base[id] = m;
  } else { m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14).translate(0, 0.44, 0), toonMaterial({ color: 0xb8a8d8 })); m.userData.own = true; addOutline(m, 2.3); base[id] = m; }
  m.castShadow = true;   // 自分の影で顔が暗くならないよう、影は受けない
  return m.clone();
}
const PARTS = ['eye', 'shut', 'flame', 'flame2', 'flame3', 'aura', 'sac', 'float'], FLY = { kazekomori: 0.20, tenshou: 0.10 }, AURA = new Set(['tenshou']);
export class Youkai {
  // awake=false なら、wake() するまでモデルを読まない（遠くの妖や、隊にいない妖）
  constructor(name, form = 0, awake = true) {
    this.name = name; this.obj = new THREE.Group(); this.form = form; this.body = null; this.fires = [];
    this.blink = 1 + Math.random() * 3; this.t = Math.random() * 6; this.lunge = this.shake = this.fall = this.pop = 0; this.move = 0; this.down = false; this.float = FLY[this.name] || 0;
    if (awake) this.wake();
  }
  get want() { return faceKey(this.name, this.form); }
  wake() { if (!live.has(this)) { live.add(this); this.dress(); } return this; }
  sleep() { live.delete(this); this.aur?.dispose(); this.aur = null; if (this.body) this.obj.remove(this.body); this.body = this.id = null; this.fires = []; return this; }
  // 進化の段階ごとの姿に作りかえる。まだ読んでいなければ、届くまでは前の姿のまま
  setForm(n) { if (this.form !== n) { this.form = n; if (live.has(this)) this.dress(); } return this; }
  // 部品: 目・閉じた目・炎・大ぶくろ・まわりにうかぶ物
  dress() {
    const id = this.want; if (this.id === id && !lost.has(id)) return;
    if (!jobs[id]?.done && !lost.has(id)) { ready([id]); return; }
    this.id = id; if (this.body) this.obj.remove(this.body); this.body = build(id); this.obj.add(this.body); this.fires = []; this.aur?.dispose(); this.aur = AURA.has(id) && base[id] && !this.plain ? new Aura() : null; if (this.aur) this.obj.add(this.aur.obj);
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
    b.rotation.set(l * 0.35 - this.shake * 0.25, 0, this.fall * 1.35 + (this.move > 0.1 ? Math.sin(this.t * 0.5) * 0.08 : 0));
  }
}
