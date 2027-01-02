// 五彩の島の見た目。はじめて船で渡る時に作る。地形と場所は isle.js
import * as THREE from 'three';
import { rng, ground, streamDist } from './land.js';
import { BELL, IG, ISLE_WATER, LANDS, YASHIRO, ISLE_PIER, ISLE_PATHS, OX, isleCoast, isleGrid, isleWoods, landOf } from './isle.js';
import { paintIsland } from './mapart.js';
import * as GS from './goshiki.js';
import { Village } from './goshikiview.js';
import { survey, blots, roads, smooth } from './world.js';
import { toonMaterial } from './toon.js';

const curves = smooth(ISLE_PATHS), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), near = (x, z) => { let d = 1e9; for (const c of curves) for (const p of c) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
function paint() {
  const k = 11, c = document.createElement('canvas'); c.width = c.height = IG.w * k; const g = c.getContext('2d'), r = rng(21), X = (x) => (x - IG.x0) * k, Z = (z) => (z - IG.z0) * k;
  g.fillStyle = '#84dc5e'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = true;
  blots(g, r, c.width, c.height, k, 420, '#74cf50', 1.2, 3.8); blots(g, r, c.width, c.height, k, 380, '#98e86c', 0.8, 2.6);
  // 五つの色の土地。まだらを入れて、のっぺりさせない
  g.drawImage(survey(0.4, (x, z) => { const q = landOf(x, z), n = 0.5 + 0.5 * Math.sin(x * 0.7 + 2 * Math.sin(z * 0.31)) * Math.cos(z * 0.6 + 1.7 * Math.sin(x * 0.23)); return [...mix(q.l.col, q.l.dark, sm(0.5, 0.62, n) * 0.42), q.t * 255]; }, IG), 0, 0, c.width, c.height);
  for (let i = 0; i < 2600; i++) { const x = IG.x0 + r() * IG.w, z = IG.z0 + r() * IG.h, q = landOf(x, z); if (q.t < 0.6) continue; const v = r() < 0.5 ? q.l.dark : mix(q.l.col, [255, 255, 255], 0.45), s = (0.10 + r() * 0.28) * k; g.fillStyle = `rgb(${v.map(Math.round)})`; g.beginPath(); g.ellipse(X(x), Z(z), s * 1.5, s, r() * 3, 0, 7); g.fill(); }
  g.drawImage(survey(0.4, (x, z, h) => { const e = isleCoast(x, z), beach = e < 13 ? 0.30 : 0.04, t = sm(beach, beach - 0.22, h); return [...(h < ISLE_WATER ? mix([226, 208, 150], [120, 172, 180], sm(0, 1.2, ISLE_WATER - h)) : [246, 230, 180]), t * 255]; }, IG), 0, 0, c.width, c.height);
  roads(g, r, X, Z, k, curves, 'rgba(120,84,58,.5)');
  // やしろの石だたみ: 五つの色の輪
  const cx = X(YASHIRO.x), cy = Z(YASHIRO.z); g.fillStyle = '#8f88a8'; g.beginPath(); g.arc(cx, cy, 6.3 * k, 0, 7); g.fill();
  for (let ring = 0; ring < 6; ring++) { const r0 = (0.3 + ring) * k, r1 = r0 + 0.9 * k, n = 5 * (1 + ring); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = a + Math.PI * 2 / n - 0.07 * k / Math.max(r0, 10); g.fillStyle = ring === 4 ? LANDS[Math.floor(i / 5)].badge : ['#ece7f2', '#dcd6e6', '#f4f0f8'][(i * 7 + ring) % 3]; g.beginPath(); g.arc(cx, cy, r1, a, b); g.arc(cx, cy, r0, b, a, true); g.fill(); } }
  return c;
}
const LEAVES = ['fire', 'gold', 'snow', 'dusk', 'teal'], BLADES = ['#d0602e', '#cf9c1e', '#a9c4e6', '#5a429c', '#2a9a94'];
// 地図の そめいろ村: 水路・橋・家・大水門
function townMap(g, X, Z, k) {
  g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[5.2, '#2a2048'], [4.2, '#dfe6ea'], [2.6, '#3f9be8']]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); GS.CANAL.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Z(z))); g.stroke(); }
  const box = (o, w, d, c, f) => { g.save(); g.translate(X(o.x), Z(o.z)); g.rotate(-o.rot); g.fillStyle = '#2a2048'; g.beginPath(); g.roundRect((-w / 2 - 0.4) * k, (-d / 2 - 0.4) * k, (w + 0.8) * k, (d + 0.8) * k, 0.9 * k); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2 * k, -d / 2 * k, w * k, d * k, 0.6 * k); g.fill(); f?.(); g.restore(); };
  for (const b of GS.BRIDGES) box(b, b.w * 2, b.l * 2, '#d8863c');
  for (const [id, x, z, rot] of GS.HOUSES) { const gate = id === 'gs_gate', w = gate ? 11 : id === 'gs_work' ? 9 : 6.6, d = gate ? 5 : id === 'gs_work' ? 6 : 5; box({ x: OX + x, z, rot }, w, d, gate ? '#aebcc8' : '#5596cc', () => { g.fillStyle = gate ? '#cf3c2e' : '#3d78b4'; g.fillRect(-w / 2 * k, -0.35 * k, w * k, 0.7 * k); if (gate) { g.fillStyle = '#f6bd3c'; g.beginPath(); g.arc(0, 0, 1.5 * k, 0, 7); g.fill(); } }); }
}
const paintMap = () => paintIsland({
  G: IG, coast: isleCoast, ground, water: ISLE_WATER, curves, keep: [{ ...YASHIRO, r: 13 }, ...LANDS.map((l) => ({ x: l.x, z: l.z, r: 8 })), { ...GS.VILLAGE, r: 17 }, { ...GS.GATE, r: 8 }],
  tint: (x, z) => { const q = landOf(x, z); return mix([164, 222, 104], q.l.col, q.t); }, high: (x, z) => { const q = landOf(x, z); return mix([226, 192, 112], q.l.dark, q.t); }, blade: (x, z) => { const q = landOf(x, z); return q.t > 0.5 ? BLADES[q.k] : '#4c9c40'; },
  wood: (x, z, t) => { const q = landOf(x, z); return q.t > 0.6 ? (t < [0.30, 0.20, 0.32, 0.80, 0.24][q.k] ? LEAVES[q.k] : null) : t < 0.05 ? 'round' : null; },
  extra(g, X, Z, k) {
    const x = X(YASHIRO.x), z = Z(YASHIRO.z); g.fillStyle = '#7d768f'; g.beginPath(); g.arc(x, z, 10 * k, 0, 7); g.fill(); g.fillStyle = '#ded7e6'; g.beginPath(); g.arc(x, z, 9.2 * k, 0, 7); g.fill(); g.lineCap = 'butt'; g.lineWidth = 1.5 * k; LANDS.forEach((l, i) => { const a = Math.atan2(l.z - YASHIRO.z, l.x - YASHIRO.x); g.strokeStyle = l.badge; g.beginPath(); g.arc(x, z, 7.4 * k, a - 0.56, a + 0.56); g.stroke(); }); g.lineCap = 'round';
    townMap(g, X, Z, k);
    g.fillStyle = '#6b4226'; g.fillRect(X(ISLE_PIER.x - 1.7), Z(ISLE_PIER.z0), 3.4 * k, (ISLE_PIER.z1 - ISLE_PIER.z0) * k); g.fillStyle = '#c98a4a'; g.fillRect(X(ISLE_PIER.x - 1.2), Z(ISLE_PIER.z0), 2.4 * k, (ISLE_PIER.z1 - ISLE_PIER.z0 - 0.4) * k);
  },
});
// 葉のみどりを、その土地の色にぬりかえた部品
function dye(geo, a, b) {
  if (!geo) return null; const g = geo.clone(), c = geo.attributes.color, n = c.count, out = new Float32Array(n * 4), A = new THREE.Color(a), B = new THREE.Color(b), q = new THREE.Color();
  for (let i = 0; i < n; i++) { const x = c.getX(i), y = c.getY(i), z = c.getZ(i), green = y > x * 1.12 && y > z; if (green) { const v = Math.min(1, Math.max(0, (y - 0.24) / 0.45)); q.copy(A).lerp(B, v); out.set([q.r, q.g, q.b, c.getW(i)], i * 4); } else out.set([x, y, z, c.getW(i)], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 4)); return g;
}
export class Isle {
  constructor(world) {
    this.w = world; this.map = paintMap(); this.t = 0; const grid = isleGrid(), { NX, NZ } = grid, a = world.a, mat = world.grassy(world.tex(paint()), IG), patch = world.relief(IG, grid);
    for (let j = 0; j < NZ - 1; j += 28) for (let i = 0; i < NX - 1; i += 28) patch(i, Math.min(NX - 1, i + 28), j, Math.min(NZ - 1, j + 28), mat, (x, z) => [(x - IG.x0) / IG.w, 1 - (z - IG.z0) / IG.h]);
    world.sea(IG, grid, [OX - 420, OX + 420, -420, 420]); world.dock(ISLE_PIER);
    const hill = new THREE.SphereGeometry(1, 24, 12, 0, 6.3, 0, 1.6);
    for (const [x, z, s, h, col] of [[-240, -160, 80, 32, 0x86c6c4], [60, -290, 90, 36, 0x7cc2b8], [260, -80, 70, 28, 0x86c6c4], [230, 170, 70, 26, 0x7cc2b8], [-60, 290, 110, 40, 0x86c6c4], [-270, 90, 70, 28, 0x7cc2b8]]) { const m = new THREE.Mesh(hill, new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.set(OX + x, -2, z); m.scale.set(s, h, s * 0.6); world.scene.add(m); }
    // 遺跡のまわりの、五つの鳥の灯り（遺跡そのものは ruinview.js）
    this.lamps = LANDS.map((l, i) => { const f = (36 + 72 * i) * Math.PI / 180, x = YASHIRO.x + Math.sin(f) * 11.4, z = YASHIRO.z + Math.cos(f) * 11.4; world.one('lantern', x, z, { round: 0.3, s: 1.25, r: f }); const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 20), toonMaterial({ color: l.badge, gloss: 0.95 })); m.position.set(x, ground(x, z) + 3.0, z); world.scene.add(m); return { m, y: m.position.y, l, f }; });
    this.hall(world); this.town = new Village(world);
    const r = rng(31), free = (x, z, m) => ground(x, z) > 0.0 && isleCoast(x, z) > 8 && near(x, z) > m && !GS.near(x, z) && Math.hypot(x - YASHIRO.x, z - YASHIRO.z) > 14 && Math.hypot(x - BELL.x, z - BELL.z) > 6 && Math.hypot(x - BELL.down.x, z - BELL.down.z) > 3 && LANDS.every((l) => Math.hypot(x - l.x, z - l.z) > 7.5) && !(Math.abs(x - OX) < 5 && z > 48);
    LANDS.forEach((l, k) => {                                    // 色ごとに、木・しげみ・草・岩
      const T = [[], []], bush = [], gr = [], rock = [], roomy = (x, z, d) => [...T[0], ...T[1]].every((o) => (o.x - x) ** 2 + (o.z - z) ** 2 > d * d), g = (n) => dye(a[n], l.leaf, l.leaf2), dg = (n) => dye(a[n], l.grass, l.leaf2);
      for (let i = 0; i < 2600; i++) {
        const f = r() * 6.283, d = Math.sqrt(r()) * 34, x = l.x + Math.cos(f) * d, z = l.z + Math.sin(f) * d, q = landOf(x, z), v = r(); if (q.k !== k || q.t < 0.55 || ground(x, z) < 0) continue;
        if (v < 0.30) { if (r() < isleWoods(x, z) * 1.8 && free(x, z, 3) && roomy(x, z, 3.6)) T[r() < 0.4 ? 1 : 0].push({ x, z, s: 1 + r() * 0.6, r: r() * 6 }); } else if (v < 0.34) { if (free(x, z, 2.2)) bush.push({ x, z, s: 0.9 + r() * 0.6, r: r() * 6 }); } else if (v < 0.355) { if (free(x, z, 2.4)) rock.push({ x, z, s: 0.8 + r() * 1.3, r: r() * 6 }); } else if (v < 0.85 && near(x, z) > 1.6 && Math.hypot(x - YASHIRO.x, z - YASHIRO.z) > 9.2 && !GS.near(x, z)) gr.push({ x, z, s: 1 + r(), r: r() * 6 });
      }
      ['tree', 'tree2'].forEach((n, i) => this.put(T[i], [[g(n), 22, 2, true], [g(n + '_mid'), 62], [g(n + '_far'), 215]], (o) => world.rounds.push({ x: o.x, z: o.z, r: 0.34 * o.s })));
      this.put(bush, [[g('bush'), 26, 2, true], [g('bush'), 70]]); this.put(gr, [[dg('grass'), 36]]); this.put(rock, [[a.rock, 26, 2, true], [a.rock, 80]], (o) => world.rounds.push({ x: o.x, z: o.z, r: 0.6 * o.s }));
    });
    // 土地ごとの大岩
    for (const [i, x, z, s, q] of [[0, 9, 4, 1.5, 0], [0, -8, 7, 1.1, 2], [1, 9, -6, 1.6, 1], [2, -10, -3, 2.0, 0.5], [2, 9, -7, 2.5, 3], [3, 9, -7, 1.3, 2.2], [4, 13, 9, 1.0, 1]]) world.one('boulder', LANDS[i].x + x, LANDS[i].z + z, { round: 1.12 * s, s, r: q, line: 2.4 });
  }
  // 鐘つき堂。鐘と つき木は、つり元を中心に ゆれる
  hall(w) {
    const r = Math.PI / 2, y = ground(BELL.x, BELL.z) - 0.05, d = BELL.down; w.one('bellhall', BELL.x, BELL.z, { r, y, box: [4.4, 4.4, 5.2], line: 2 }); w.boxes.push({ x: BELL.x + 2.4, z: BELL.z, w: 0.7, d: 1.6, h: 0.4 });
    if (!w.a.bell) return; this.bell = w.one('bell', BELL.x, BELL.z, { r, y: y + 3.42, line: 2 }); this.beat = w.one('striker', BELL.x + 1.46, BELL.z, { r, y: y + 3.62, line: 1.6 }); this.bell.rotation.order = this.beat.rotation.order = 'YXZ';
    const g = w.a.bell.clone(), c = g.attributes.color, P = g.attributes.position, out = new Float32Array(c.count * 4), q = new THREE.Color(), a = new THREE.Color('#8a4630'), b = new THREE.Color('#4a3440'), e = new THREE.Color('#c2703a');   // さび色。金は のこさない
    for (let i = 0; i < c.count; i++) { const x = P.getX(i), v = P.getY(i), z = P.getZ(i), n = 0.5 + 0.5 * Math.sin(x * 9 + 3 * Math.sin(v * 7)) * Math.cos(z * 8 + 2 * Math.sin(x * 11)), m = 0.5 + 0.5 * Math.sin(v * 17 + x * 13) * Math.sin(z * 15); q.copy(a).lerp(b, sm(0.45, 0.8, n)).lerp(e, sm(0.72, 0.95, m) * 0.8).multiplyScalar(0.62 + 0.5 * Math.min(1, c.getX(i) * 1.5)); out.set([q.r, q.g, q.b, c.getW(i)], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(out, 4)); w.a.bell_rust = g; this.fallen = w.one('bell_rust', d.x, d.z, { y: ground(d.x, d.z) + 0.5, line: 2 }); this.fallen.rotation.set(0.35, 0.6, 1.36, 'YXZ'); this.hole = { x: d.x + 0.6, z: d.z - 0.3, r: 1.0 };
    this.rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, depthWrite: false })); m.position.set(BELL.x, y + 2.3, BELL.z); m.visible = false; w.scene.add(m); return m; }); this.swing = 99;
  }
  // 染め草。物語で さがしている間だけ はえている
  herbs(list) { for (const g of list) if (g.part && !(this.herb ??= {})[g.id]) this.herb[g.id] = this.w.one(g.part, g.x, g.z, { line: 1.8, s: 1.25, round: 0.01 }); for (const [k, m] of Object.entries(this.herb || {})) m.visible = list.some((g) => g.part && g.id === k); }
  // on=堂に かかっている。さびに のまれている間は、草地に ころがる
  hang(on) { if (!this.bell) return; this.bell.visible = on; this.fallen.visible = !on; const l = this.w.rounds, i = l.indexOf(this.hole); if (!on && i < 0) l.push(this.hole); else if (on && i >= 0) l.splice(i, 1); }
  // 鐘をつく。hit=つき木が とどいた時
  ring(hit) { if (!this.bell || this.swing < 1.2) return false; this.swing = 0; this.hit = hit; return true; }
  toll(dt) {
    if (!this.bell || this.swing > 12) return; const t = this.swing += dt, H = 0.62, k = t - H; if (k >= 0 && this.hit) { this.hit(); this.hit = null; }
    this.beat.rotation.x = k < 0 ? (t < 0.42 ? -0.42 * Math.sin(t / 0.42 * 1.571) : -0.42 + 0.665 * ((t - 0.42) / 0.2) ** 2) : 0.245 * Math.exp(-k * 0.9) * Math.cos(k * 2.6);
    this.bell.rotation.x = k < 0 ? 0 : 0.075 * Math.exp(-k * 0.55) * Math.sin(k * 3.1);
    this.rings.forEach((m, i) => { const u = (k - i * 0.34) / 2.2; m.visible = u > 0 && u < 1 && this.bell.visible; if (m.visible) { m.scale.set(0.7 + 8 * u, 1 + u, 0.7 + 8 * u); m.material.opacity = 0.75 * (1 - u) ** 1.6; } });
  }
  put(list, lods, solid) { if (!list.length) return; for (const o of list) { o.y = ground(o.x, o.z); solid?.(o); } this.w.scatter(list, lods.map(([geo, far, line = 0, shadow = false]) => ({ geo, far, line, shadow }))); }
  // 仲間にした鳥の灯りは、明るくうかぶ
  light(have) { for (const q of this.lamps) { const on = q.l.bird in have; q.on = on; q.m.material.color.set(on ? q.l.badge : 0x8d8a9c); q.m.material.emissive?.set(on ? q.l.badge : 0); if (q.m.material.emissive) q.m.material.emissiveIntensity = 0.35; } }
  update(dt) { this.t += dt; this.toll(dt); this.town.update(dt); for (const q of this.lamps) q.m.position.y = q.y + (q.on ? 0.35 + 0.16 * Math.sin(this.t * 2 + q.f) : 0); }
}
