// 約束の鍵。頭の形・歯・色が仲間ごとに違う。同じ形から、操作盤の絵と3Dの扉の飾りを作る
import * as THREE from 'three';
import { toonMaterial, addOutline } from './toon.js';
import { KEYS } from './data.js';

const polar = (f, n = 72) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = f(a); return [Math.sin(a) * r, Math.cos(a) * r]; });
const D = Math.PI / 180, near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const peak = (a, at, w, h) => h * Math.max(0, 1 - near(a, at * D) / (w * D));
// 頭の輪郭。a=0 が上、時計回り
const BOW = {
  chochiko: polar((a) => 0.86 + peak(a, 0, 30, 0.42) + peak(a, 52, 24, 0.28) + peak(a, -52, 24, 0.28)),                 // 炎
  haniusa: polar((a) => 0.90 / Math.cos(((a + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6)),                            // 甲ら
  kasakura: polar((a) => 0.90 + peak(a, 0, 62, 0.40) ** 1.5),                                                          // しずく
  kazekomori: polar((a) => 0.74 + peak(a, 0, 44, 0.46) + peak(a, 180, 44, 0.30) + peak(a, 90, 44, 0.30) + peak(a, -90, 44, 0.30)),   // たこ
  denchi: polar((a) => 0.84 + 0.34 * (((a * 3.5 / Math.PI) % 1 + 1) % 1), 84),                                          // いなずま
  karebaku: polar((a) => 0.92 + peak(a, 72, 20, 0.36) + peak(a, -72, 20, 0.36) + peak(a, 0, 18, 0.24)),                 // なべ
  kakiguma: polar((a) => 0.92 + peak(a, 40, 30, 0.42) ** 0.8 + peak(a, -40, 30, 0.42) ** 0.8),                          // くまの耳
  dongurin: polar((a) => 0.90 + peak(a, 0, 14, 0.36) + 0.14 * Math.max(0, Math.cos(a)) + peak(a, 180, 50, 0.24) ** 1.3), // どんぐり
  kozenigani: polar((a) => 0.90 + peak(a, 52, 16, 0.44) + peak(a, -52, 16, 0.44) + peak(a, 122, 12, 0.22) + peak(a, -122, 12, 0.22)), // かに
  kagitcho: polar((a) => 0.72 + 0.42 * Math.abs(Math.cos(a * 1.5)) ** 0.6),                                             // 三つ葉の古鍵
  gouga: polar((a) => 0.84 + peak(a, 62, 22, 0.50) + peak(a, -62, 22, 0.50) + peak(a, 0, 16, 0.22)),                      // 牙
  suiryu: polar((a) => 0.88 + peak(a, 0, 26, 0.18) + 0.12 * Math.cos(a * 5) + peak(a, 180, 40, 0.18)),                   // 波と皿
  rengesou: polar((a) => 0.70 + 0.48 * Math.abs(Math.cos(a * 4)) ** 0.8, 96),                                           // 蓮の花
  tenshou: polar((a) => 0.80 + peak(a, 0, 20, 0.30) + peak(a, 34, 16, 0.50) + peak(a, -34, 16, 0.50) + 0.10 * Math.max(0, Math.cos(a * 6 + Math.PI))),   // 羽かざりの冠
  shamo: polar((a) => 0.82 + peak(a, 0, 14, 0.42) + peak(a, 26, 13, 0.32) + peak(a, -26, 13, 0.32) + peak(a, 180, 26, 0.20)),       // とさか
  sagi: polar((a) => 0.80 + peak(a, 0, 40, 0.42) ** 1.2 + peak(a, 118, 26, 0.26) + peak(a, -118, 26, 0.26)),                    // しずくと波
  raizuku: polar((a) => 0.88 + peak(a, 38, 15, 0.52) + peak(a, -38, 15, 0.52) + peak(a, 180, 18, 0.16)),                        // 耳羽
  fubuki: polar((a) => 0.62 + 0.52 * Math.abs(Math.cos(a * 3)) ** 2.4, 108),                                                    // 雪の結晶
  yata: polar((a) => 0.86 + 0.22 * Math.max(0, Math.cos(a * 8)) ** 2, 128),                                                     // 日輪
  hizan: polar((a) => 0.80 + peak(a, 0, 9, 0.62) + peak(a, 52, 9, 0.60) + peak(a, -52, 9, 0.60) + peak(a, 100, 9, 0.40) + peak(a, -100, 9, 0.40)),   // 刃の羽
  koga: polar((a) => 0.88 + peak(a, 32, 13, 0.52) + peak(a, -32, 13, 0.52) + peak(a, 146, 12, 0.26) + peak(a, -146, 12, 0.26)),   // 耳と牙
  itoguri: polar((a) => 0.74 + [28, 66, 112, 152].reduce((t, q) => t + peak(a, q, 8, 0.50) + peak(a, -q, 8, 0.50), 0)),   // 八本足
  hizuchi: polar((a) => 0.98 + 0.05 * Math.cos(8 * a) + peak(a, 12, 9, 0.46)),   // まるい玉と導火線
  quadra: polar((a) => 0.80 + peak(a, 24, 9, 0.74) + peak(a, -24, 9, 0.74) + peak(a, 0, 7, 0.36) + peak(a, 90, 12, 0.34) + peak(a, -90, 12, 0.34) + peak(a, 180, 14, 0.40)),   // 前立と刃
  houou: polar((a) => 0.76 + peak(a, 0, 15, 0.50) + peak(a, 30, 14, 0.42) + peak(a, -30, 14, 0.42) + peak(a, 62, 14, 0.34) + peak(a, -62, 14, 0.34)),   // 五つの冠羽
};
const TEETH = { shamo: [[-1, 16], [-11, 24], [-23, 14]], sagi: [[-1, 24], [-15, 16]], raizuku: [[-1, 20], [-10, 12], [-20, 24]], fubuki: [[-1, 14], [-11, 20], [-22, 26]], yata: [[-1, 24], [-11, 16], [-22, 24]], hizan: [[-1, 26], [-10, 14], [-20, 26]], koga: [[-1, 20], [-11, 26], [-22, 16]], itoguri: [[-1, 14], [-10, 22], [-19, 14], [-28, 22]], hizuchi: [[-1, 24], [-20, 24]], quadra: [[-1, 28], [-11, 16], [-21, 28], [-31, 28]], houou: [[-1, 28], [-11, 20], [-21, 28], [-31, 18]],  gouga: [[-1, 22], [-11, 14], [-21, 22], [-31, 14]], suiryu: [[-1, 14], [-14, 24]], rengesou: [[-1, 20], [-12, 14], [-26, 20]], tenshou: [[-1, 26], [-12, 26], [-24, 16]], kazekomori: [[-1, 20], [-11, 12], [-21, 20]], denchi: [[-1, 22], [-12, 22]], karebaku: [[-1, 14], [-12, 20], [-24, 14]], kakiguma: [[-3, 20], [-22, 20]], dongurin: [[-1, 16], [-20, 20]], kozenigani: [[-1, 20], [-10, 20], [-24, 12]], kagitcho: [[-1, 24], [-14, 14], [-26, 24]], chochiko: [[-1, 14], [-13, 20]], haniusa: [[-1, 18], [-13, 18], [-25, 12]], kasakura: [[-4, 20]] };

// 歯が上、頭が下（輪に通すと外向きに開く向き）。頭の中心は (40,118)、全体は 80×160
export function keySvg(id, short = false) {
  const y0 = short ? 48 : 8, hh = 94 - y0;
  const c = KEYS[id].color, p = BOW[id].map(([x, y]) => `${(40 + x * 33).toFixed(1)},${(118 + y * 33).toFixed(1)}`).join(' ');
  const t = TEETH[id].map(([y, w]) => `<rect x="44" y="${y0 + 6 - y * (short ? 0.8 : 1)}" width="${w}" height="8" rx="2.5"/>`).join('');
  return `<svg viewBox="0 0 80 160" aria-hidden="true"><g fill="${c}" stroke="#2a1626" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${t}<rect x="34" y="${y0}" width="13" height="${hh}" rx="5"/><polygon points="${p}"/></g><g fill="${c}">${t}<rect x="34" y="${y0}" width="13" height="${hh}" rx="5"/></g><path d="M37.5 ${y0 + 6}V84" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="118" r="16" fill="#2a1626"/><circle cx="40" cy="118" r="11" fill="#fff6e0"/></svg>`;
}

const ink = 1.9;
function solid(shape, depth, mat, bevel = 0.018) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 });
  const m = new THREE.Mesh(g, mat); addOutline(m, ink); return m;
}
const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - w); s.absarc(0, h - w, w, 0, Math.PI, false); s.lineTo(-w, 0); return s; };
const wood = toonMaterial({ color: 0x8b5433 }), glow = new THREE.MeshBasicMaterial({ color: 0xfff3b8 });

// 仲間の扉。せり上がる → 鍵が回る → ひらく → 消える
export class Door {
  constructor(id) {
    const o = (this.obj = new THREE.Group()), col = toonMaterial({ color: new THREE.Color(KEYS[id].color) });
    const f = arch(0.62, 1.62); f.holes.push(arch(0.47, 1.44)); o.add(solid(f, 0.16, col));
    this.light = new THREE.Mesh(new THREE.ShapeGeometry(arch(0.47, 1.44), 14), glow); this.light.position.z = 0.02; o.add(this.light);
    this.leaf = new THREE.Group(); this.leaf.position.set(-0.46, 0, 0.10); o.add(this.leaf);
    const leaf = solid(arch(0.45, 1.41), 0.05, wood, 0.012); leaf.position.x = 0.46; this.leaf.add(leaf);
    const bow = new THREE.Shape(BOW[id].map(([x, y]) => new THREE.Vector2(x * 0.17, -y * 0.17)));
    const crest = solid(bow, 0.03, col, 0.01); crest.position.set(0.46, 0.98, 0.07); this.leaf.add(crest);
    this.key = new THREE.Group(); this.key.position.set(0.68, 0.60, 0.12); this.leaf.add(this.key);
    const k = solid(bow, 0.04, col, 0.012); k.scale.setScalar(0.85); k.position.z = 0.22; const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10).rotateX(Math.PI / 2), col); rod.position.z = 0.11; this.key.add(k, rod);
    o.traverse((m) => { if (m.isMesh && m.name !== 'line' && m !== this.light) m.castShadow = true; }); this.stop();
  }
  start(delay, time) { this.on = true; this.u = 0; this.wait = delay; this.time = time; this.rung = false; this.obj.visible = false; }
  stop() { this.on = false; this.u = 0; this.obj.visible = false; }
  // 仲間がどれだけ出てきたか 0〜1 を返す
  update(dt, x, z) {
    if (this.wait > 0) { this.wait -= dt; return 0; }
    this.u = Math.min(1, this.u + dt / this.time); const s = (a, b) => { const t = Math.min(1, Math.max(0, (this.u - a) / (b - a))); return t * t * (3 - 2 * t); };
    const up = s(0, 0.16) * (1 - s(0.86, 1)); this.obj.visible = up > 0.01; this.obj.position.set(x, 0, z); this.obj.scale.set(0.9 * (0.6 + 0.4 * up), 0.9 * up + 0.001, 0.9);
    this.key.rotation.z = -Math.PI / 2 * s(0.16, 0.38); this.leaf.rotation.y = -1.9 * s(0.38, 0.58);
    if (this.u >= 1) this.stop();
    return this.on ? s(0.48, 0.80) : 1;
  }
}

// ランクの印。六つ輪にちなんだ、角の丸い六角の札
const RANK = { E: ['#9a94ad', '#c4bfd3'], D: ['#3f9d5c', '#7ed08e'], C: ['#2f7fd0', '#79b9f2'], B: ['#8a4fc8', '#bf92ee'], A: ['#e0492f', '#ff8f68'], S: ['#e9a400', '#ffe27a'], SS: ['#d3246e', '#ffd84a'] };
export function rankSvg(r) {
  const [c, l] = RANK[r];
  return `<svg class="rank" viewBox="0 0 44 48" role="img" aria-label="ランク${r}"><path d="M22 4 39 13.500V34.500L22 44 5 34.500V13.500z" fill="${c}" stroke="#2a1626" stroke-width="7" stroke-linejoin="round"/><path d="M22 4 39 13.500V34.500L22 44 5 34.500V13.500z" fill="${c}" stroke="${l}" stroke-width="2.500" stroke-linejoin="round"/><path d="M22 7 36.500 15v6C28 17 16 17 7.500 21v-6z" fill="${l}" opacity=".55"/><text x="22" y="33.500" text-anchor="middle" font-family="Mawari" font-weight="900" font-size="${r.length > 1 ? 22 : 28}" ${r.length > 1 ? 'textLength="29" lengthAdjust="spacingAndGlyphs"' : ''} fill="#fff" stroke="#2a1626" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${r}</text></svg>`;
}
