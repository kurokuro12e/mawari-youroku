// 最初の相棒を選ぶ場面。戦闘の草原を借りて、石の台に3体を並べる。選ばれた子が前へ出てくる
import * as THREE from 'three';
import { toonMaterial, addOutline } from './toon.js';
import { Youkai, extent, faceKey } from './youkai.js';
import { byKind, UNITS } from './data.js';

export class Pick {
  constructor(stage, ids) {
    this.st = stage; this.sel = null; this.t = 0; this.all = new THREE.Group(); stage.scene.add(this.all);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.2, 120); this.cam.position.set(0, 2.05, 8.2); this.cam.lookAt(0, 0.42, 0);
    const stone = toonMaterial({ color: 0xb9b2d6 }), gold = toonMaterial({ color: 0xffc02e });
    this.list = ids.map((id, i) => {
      const g = new THREE.Group(), y = new Youkai(id);
      for (const [r, h, z, m] of [[0.60, 0.16, 0.08, stone], [0.50, 0.07, 0.19, gold]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, h, 12), m); c.position.y = z; c.castShadow = c.receiveShadow = true; addOutline(c, 2); g.add(c); }
      y.obj.position.y = 0.225; g.add(y.obj); this.all.add(g); g.position.set((i - 1) * 1.22, 0, 0.2); g.scale.setScalar(0.92); return { id, i, g, y };
    });
  }
  resize(a) { this.cam.aspect = a; this.cam.updateProjectionMatrix(); }
  select(id) { this.sel = id; this.list.find((o) => o.id === id).y.cheer(); }
  cheer() { this.list.find((o) => o.id === this.sel).y.cheer(); }
  tick(dt) {
    this.t += dt; const n = this.list.length, k = this.list.findIndex((o) => o.id === this.sel), e = Math.min(1, dt * 7);
    for (const o of this.list) {
      const d = k < 0 ? 0 : ((o.i - k + n + 1) % n) - 1, on = d === 0 && k >= 0, x = k < 0 ? (o.i - 1) * 1.22 : d * 1.30, z = k < 0 ? 0.2 : on ? 1.6 : -1.1, s = k < 0 ? 0.92 : on ? 1.32 : 0.86;
      o.g.position.x += (x - o.g.position.x) * e; o.g.position.z += (z - o.g.position.z) * e; o.g.scale.setScalar(o.g.scale.x + (s - o.g.scale.x) * e);
      o.y.obj.rotation.y = -o.g.position.x * 0.16 + (on ? Math.sin(this.t * 0.8) * 0.28 : 0); o.y.update(dt);
    }
  }
  close() { this.list.forEach((o) => o.y.sleep()); this.st.scene.remove(this.all); }
}

// 隊編成の上画面: 選んだ妖を1体、石の台の上に大きく見せる
const SIZE = byKind({ chochiko: [0.80, 0.50], haniusa: [0.86, 0.50], kasakura: [0.86, 0.50],  kazekomori: [0.72, 0.5], denchi: [0.98, 0.5], karebaku: [0.94, 0.5], kakiguma: [0.80, 0.5], dongurin: [0.92, 0.5], kozenigani: [0.86, 0.5], kagitcho: [0.88, 0.5], gouga: [0.86, 0.5], suiryu: [0.86, 0.5], rengesou: [0.80, 0.5], tenshou: [0.80, 0.5], shamo: [0.82, 0.5], sagi: [0.78, 0.5], raizuku: [0.86, 0.5], fubuki: [0.84, 0.5], yata: [0.84, 0.5], houou: [0.62, 0.5], hizan: [0.90, 0.5], koga: [0.92, 0.5], itoguri: [0.98, 0.5], hizuchi: [0.92, 0.5], quadra: [0.74, 0.5], kakashimaru: [0.78, 0.5], momoguruma: [0.76, 0.5], yuokegame: [0.90, 0.5], kamaimori: [0.90, 0.5], kamakurashi: [0.86, 0.5], andokojo: [0.80, 0.5], yozorayagi: [0.80, 0.5], hoshimoguri: [0.88, 0.5], kakegane: [0.80, 0.5] });
export class Show {
  constructor(stage) {
    this.st = stage; this.t = 0; this.pop = 0; this.root = new THREE.Group(); this.list = {};
    this.hid = [...Object.values(stage.allies).map((y) => y.obj), ...Object.values(stage.doors).map((d) => d.obj), ...stage.foes.map((f) => f.obj || f.y?.obj), stage.mark].filter((o) => o?.visible); this.hid.forEach((o) => { o.visible = false; });
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.2, 120); this.frame(false);
    for (const [r, h, y, c] of [[1.02, 0.18, 0.09, 0xb9b2d6], [0.86, 0.07, 0.21, 0xffc02e], [0.78, 0.04, 0.26, 0xf3ecff]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, h, 36), toonMaterial({ color: c })); m.position.y = y; m.castShadow = m.receiveShadow = true; addOutline(m, 2); this.root.add(m); }
    this.root.position.y = -0.10; stage.scene.add(this.root);
  }
  // みんなで ならぶ場面。大将は台の上、組の子は その前に。ids=[大将, 組の子…]
  band(ids, forms = []) {
    const n = ids.length - 1, at = { 3: [[-1.25, 0.9], [1.25, 0.9], [0, 2.3]], 4: [[-1.45, 0.5], [1.45, 0.5], [-0.72, 2.1], [0.72, 2.1]], 5: [[-1.5, 0.1], [1.5, 0.1], [-1.05, 1.7], [1.05, 1.7], [0, 2.9]] }[n]; if (!at || this.pals) return;
    this.pals = ids.slice(1).map((id, i) => { const y = new Youkai(id, forms[i + 1] || 0); y.obj.scale.setScalar(1.36 * SIZE[id][0] * 0.74); y.obj.position.set(at[i][0], -0.02, at[i][1]); y.turn = -at[i][0] * 0.28; this.root.add(y.obj); return { id, y }; }); this.frame(...this.at);
  }
  say(id) { const p = this.pals?.find((q) => q.id === id); (p?.y || (id === this.id && this.list[id]))?.cheer?.(); }
  // 名札と札の間に、台から頭の先までが入るように引く。体の大きさから決めるので、どの妖も同じ決まりで収まる
  frame(list, form = 0) {
    this.at = [list, form]; const k = this.id ? 1.36 * SIZE[this.id][0] : 1.1, e = (this.id && extent(faceKey(this.id, form))) || { h: [0.95, 1.4, 1.8][form], w: 0.6 };
    this.fit = !!this.id && !!extent(faceKey(this.id, form)); const lo = -0.22, hi = 0.20 + e.h * k, wide = Math.max(1.12, e.w * k + 0.10), t = Math.tan(THREE.MathUtils.degToRad(15)), a = this.cam.aspect;
    const d = Math.max((hi - lo) * 1.10 / (2 * t), wide / (t * a)) + 0.35, y = (hi + lo) / 2;
    if (this.pals) { const D = Math.max(d * 1.12, 2.25 / (t * a) + 1.4); this.cam.position.set(0, 1.0 + D * 0.34, D); this.cam.lookAt(0, 0.62, 0.7); return; }
    this.cam.position.set(0, y + d * 0.115, d); this.cam.lookAt(0, y, 0);
  }
  // top・low: 上の札と下のページに隠れる分（高さに対する割合）。残りの見える所のまんなかに置く
  resize(a, top = 0, low = 0) { const h = 1 - top - low; if (top > 0) this.cam.setViewOffset(a / h, 1, 0, -top / h, a / h, 1 / h); else { this.cam.clearViewOffset(); this.cam.aspect = a; this.cam.updateProjectionMatrix(); } this.frame(...this.at); }
  select(id, form = 0, ghost = null) {                                // ghost: 正体のわからない影で見せる
    this.list[id]?.setForm(form); if (id === this.id) return;
    this.id = id; this.pop = 0;
    if (!this.list[id]) { const y = new Youkai(id); y.obj.position.y = 0.28; y.obj.scale.setScalar(1.36 * SIZE[id][0]); this.root.add(y.obj); if (ghost) { y.plain = true; y.shade(ghost.rim, ghost.eye); } this.list[id] = y.setForm(form); }
    for (const [k, y] of Object.entries(this.list)) { y.obj.visible = k === id; k === id ? y.wake() : y.sleep(); }
    this.list[id].cheer();
  }
  hide(on) { this.list[this.id].obj.scale.setScalar(on ? 0.0001 : 1.36 * SIZE[this.id][0]); }   // 解放の前は、台だけを見せる
  // 進化: 光の姿になってふるえ、狐火の玉が集まり、はじけて新しい姿に
  // bang: はじける瞬間に呼ぶ（全画面の光）
  evolve(form, bang) {
    const y = this.list[this.id], lit = new THREE.MeshBasicMaterial({ color: 0xfffbe0 }), keep = []; y.obj.traverse((m) => { if (m.isMesh && m.name !== 'line') { keep.push([m, m.material]); m.material = lit; } });
    const wisp = UNITS[this.id].wisp.map((c) => new THREE.MeshBasicMaterial({ color: c })), geo = new THREE.SphereGeometry(0.055, 12, 10), g = new THREE.Group(); for (let i = 0; i < 18; i++) g.add(new THREE.Mesh(geo, wisp[i % 3])); this.root.add(g);
    return new Promise((done) => { this.evo = { t: 0, g, y, end: () => { bang?.(); y.setForm(form); y.cheer(); keep.forEach(([m, k]) => { m.material = k; }); }, off: () => { this.root.remove(g); geo.dispose(); [lit, ...wisp].forEach((m) => m.dispose()); done(); } }; });
  }
  glow(dt) {
    const e = this.evo, T = 2.4; e.t += dt; const u = Math.min(1, e.t / T), v = Math.max(0, (e.t - T) / 0.7);
    if (u >= 1 && e.end) { e.end(); e.end = null; }
    e.g.children.forEach((m, i) => { const a = i * 2.399 + e.t * (2 + 5 * u), r = v ? 0.3 + 2.2 * v : 1.35 - 1.0 * u, h = v ? 0.8 + (i % 5 - 1.5) * 0.4 * v : 0.35 + (i % 6) * 0.2; m.position.set(Math.cos(a) * r, h, Math.sin(a) * r); m.scale.setScalar(v ? 1.7 * (1 - Math.min(1, v)) + 0.001 : 0.5 + 1.1 * u); });
    e.y.obj.position.x = v ? 0 : Math.sin(e.t * 34) * 0.025 * u; if (v >= 1) { this.evo = null; e.off(); }
  }
  tick(dt) {
    if (this.evo) this.glow(dt);
    const y = this.list[this.id]; if (!y) return; if (!this.fit) this.frame(...this.at);
    this.t += dt; this.pop = Math.min(1, this.pop + dt * 5); const k = 1 - (1 - this.pop) ** 3;
    y.obj.rotation.y = Math.sin(this.t * 0.7) * 0.42 - 0.12; y.update(dt); for (const p of this.pals || []) { p.y.obj.rotation.y = p.y.turn + Math.sin(this.t * 0.8 + p.y.turn * 9) * 0.12; p.y.update(dt); } this.root.scale.setScalar(0.86 + 0.14 * k);
  }
  // ふれると、攻撃と必殺技をかわるがわる見せる
  act() { const y = this.list[this.id]; if (!y || y.mo || this.evo || y.sh) return null; y.goal.set(0, 0, 0.35); const k = (this.turnNo = !this.turnNo) ? 'attack' : 'waza'; y.play(k); return k; }
  close() { for (const p of this.pals || []) p.y.sleep(); Object.values(this.list).forEach((y) => { y.mo = null; y.sleep(); }); this.st.scene.remove(this.root); this.hid.forEach((o) => { o.visible = true; }); }
}
