// 里の人の歩きと、広場であそぶ妖の動き
import * as THREE from 'three';
import { heightAt } from './land.js';
import { UNITS } from './data.js';
import { Youkai } from './youkai.js';
import { formOf } from './rules.js';
import { guests } from './folks.js';
import { addOutline } from './toon.js';

const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rand = (a, b) => a + Math.random() * (b - a);
// 服と髪の色をかえる。from は、モデルの頂点の色（#6きざみ）
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), rgb = (h) => [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
export function redye(root, map) {
  const l = Object.entries(map).map(([a, b]) => [rgb(a), rgb(b)]);
  root.traverse((o) => {
    const c = o.isMesh && o.geometry.attributes.color; if (!c || c.itemSize < 3) return; const n = c.clone();
    for (let i = 0; i < c.count; i++) for (const [a, b] of l) if (Math.abs(c.getX(i) - a[0]) + Math.abs(c.getY(i) - a[1]) + Math.abs(c.getZ(i) - a[2]) < 0.05) { n.setXYZ(i, ...b); break; }
    o.geometry = o.geometry.clone(); o.geometry.setAttribute('color', n);
  });
}
// 氷の影。もとの明るさを のこして、青い氷の色に そめる
export const METAL = ['4a2410', 'ffdf9a'];   // からくりの 真ちゅう色
// 人の体を からくりにする: 頭を 時計の顔に つけかえ、背中に ぜんまいを つける。返り値は 毎コマ よぶ関数（ぜんまいが まわる）
export function clockwork(root, parts, mat) {
  const bone = (n) => { let b = null; root.traverse((o) => { if (o.isBone && o.name.replace(/[^a-z0-9]/gi, '').endsWith(n)) b ??= o; }); return b; }, head = bone('Head'), neck = bone('Neck'), back = bone('Spine2'), wind = []; root.updateWorldMatrix(true, true); if (!head || !neck || !back) return () => {};
  const inv = root.matrixWorld.clone().invert(), put = (id, to, x, y, z, s, glow) => { const geo = parts[id]; if (!geo) return null; const o = new THREE.Mesh(geo, glow ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) : mat); if (!glow) { o.castShadow = true; addOutline(o, 1.6, (i) => geo.attributes.color.getW(i)); } const m = inv.clone().multiply(to.matrixWorld).invert().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s))); m.decompose(o.position, o.quaternion, o.scale); to.add(o); return o; };
  const h = new THREE.Vector3().setFromMatrixPosition(inv.clone().multiply(head.matrixWorld)); put('ds_head', neck, h.x, h.y - 0.015, h.z + 0.01, 1.0); put('dsl_head', neck, h.x, h.y - 0.015, h.z + 0.01, 1.0, true); const k = put('ds_key', back, 0, h.y - 0.24, h.z - 0.06, 1.25); if (k) wind.push(k);
  return (dt) => { head.scale.setScalar(0.001); for (const o of wind) o.rotateZ(dt * 1.3); };
}
export function icy(root, [dark, light] = ['1c4a9a', 'c8ecff']) { const lo = rgb(dark), hi = rgb(light); root.traverse((o) => { const c = o.isMesh && o.geometry.attributes.color; if (!c) return; const n = c.clone(); for (let i = 0; i < c.count; i++) { const k = Math.min(1, (0.3 * c.getX(i) + 0.59 * c.getY(i) + 0.11 * c.getZ(i)) ** 0.8); n.setXYZ(i, ...lo.map((v, j) => v + (hi[j] - v) * k)); } o.geometry = o.geometry.clone(); o.geometry.setAttribute('color', n); }); }
// 1人分の1こま。p は main.js の Person（p.d に folks.js の決まり）
export function stroll(p, dt, hero, world, night) {
  const d = p.d; p.w ??= { i: 0, wait: rand(0, 3), hail: rand(2, 7) }; const w = p.w, dx = hero.x - d.x, dz = hero.z - d.z, l = Math.hypot(dx, dz);
  p.away = p.unborn || (d.night ? !night : !!(d.home && night)); if (p.busy || p.away) return;
  if (w.hail > 0 && (w.hail -= dt) <= 0) { if (d.call && l < 9 && l > 2) { p.play('call'); w.show = 1.6; } w.hail = rand(5, 10); }
  if (w.show > 0) { if ((w.show -= dt) <= 0) p.play('idle'); return; }
  if (!d.route) { p.play('idle'); p.look = l < 3.2 ? Math.atan2(dx, dz) : null; return; }
  if (w.wait > 0 || l < 1.5) { w.wait -= dt; p.play('idle'); if (l < 3) p.look = Math.atan2(dx, dz); else p.look = null; return; }      // 目の前に来たら、立ち止まって こちらを見る
  const [tx, tz] = d.route[w.i], gx = tx - d.x, gz = tz - d.z, g = Math.hypot(gx, gz); p.look = null;
  if (g < 0.35) { w.i = (w.i + 1) % d.route.length; w.wait = Math.random() < 0.6 ? d.pause * rand(0.5, 1.3) : 0; return; }
  d.rot += ang(Math.atan2(gx, gz) - d.rot) * Math.min(1, dt * 6); d.x += gx / g * d.speed * dt; d.z += gz / g * d.speed * dt;
  const run = d.speed > 2.5; p.play(run ? 'run' : 'walk'); p.acts?.[run ? 'run' : 'walk']?.setEffectiveTimeScale(run ? d.speed / 5.6 : 0.55 + d.speed * 0.3);
}

const SEATS = [[-3.6, 3.4], [3.3, -3.6], [-3.4, -3.8]];
export class Guests {
  constructor(scene, world) { this.scene = scene; this.world = world; this.list = []; this.key = ''; this.turn = 0; }
  next() { this.turn++; this.key = ''; }
  // だれが来るかを決めなおす。姿がかわらない間は、そのまま
  set(s, on) {
    const ids = on ? guests(s, this.turn) : [], key = ids.map((id) => id + formOf(s, id)).join(); if (key === this.key) return; this.key = key;
    for (const q of this.list) { q.y.sleep(); this.scene.remove(q.y.obj); }
    this.list = ids.map((id, i) => {
      const y = new Youkai(id, formOf(s, id)), size = UNITS[id].legend ? 1.25 : UNITS[id].rank === 'A' ? 1.12 : 1; y.obj.scale.setScalar(size); this.scene.add(y.obj); const [x, z] = SEATS[i];
      return { pal: id, y, obj: y.obj, size, d: { id: `pal-${id}`, name: '', x, z, rot: rand(0, 6) }, rot: rand(0, 6), wait: rand(0, 2), goal: null, hop: rand(2, 6), pets: Math.floor(Math.random() * 2), busy: false, play() {} };
    });
  }
  update(dt, hero, show) {
    for (const q of this.list) {
      q.y.obj.visible = show; if (!show) continue; const d = q.d, dx = hero.x - d.x, dz = hero.z - d.z, l = Math.hypot(dx, dz); let sp = 0;
      if (q.busy || l < 1.7) q.rot += ang(Math.atan2(dx, dz) - q.rot) * Math.min(1, dt * 6);
      else if (q.wait > 0) q.wait -= dt;
      else if (!q.goal) {                                       // 輪のまわりの、つぎの所へ。まん中の輪は通らない
        const a = Math.atan2(d.x, d.z) + rand(-1.1, 1.1), r = rand(3.2, 5.6); q.goal = [Math.sin(a) * r, Math.cos(a) * r]; q.fast = Math.random() < 0.4;
      } else {
        const gx = q.goal[0] - d.x, gz = q.goal[1] - d.z, g = Math.hypot(gx, gz); if (g < 0.3 || (q.long = (q.long || 0) + dt) > 7) { q.goal = null; q.long = 0; q.wait = rand(1.5, 5); if (Math.random() < 0.5) q.y.cheer(); } else {
          sp = q.fast ? 2.6 : 1.2; q.rot += ang(Math.atan2(gx, gz) - q.rot) * Math.min(1, dt * 6); d.x += Math.sin(q.rot) * sp * dt; d.z += Math.cos(q.rot) * sp * dt; this.world.resolve(d, 0.45);
          for (const o of this.list) if (o !== q) { const ox = d.x - o.d.x, oz = d.z - o.d.z, m = Math.hypot(ox, oz) || 1; if (m < 1.2) { d.x += ox / m * (1.2 - m); d.z += oz / m * (1.2 - m); } }
        }
      }
      if ((q.hop -= dt) < 0) { q.hop = rand(4, 9); if (l < 6) q.y.cheer(); }
      q.y.move = sp > 2 ? 1 : sp ? 0.5 : 0; q.y.obj.position.set(d.x, heightAt(d.x, d.z), d.z); q.y.obj.rotation.y = q.rot; q.y.update(dt);
    }
  }
}
// なでた時の ハート
let tex = null;
export function hearts(at, y) {
  tex ??= (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; g.fillStyle = '#ff5f86'; g.strokeStyle = '#2a1626'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(-8, 28, 12, 0, 32, 20); g.bezierCurveTo(52, 0, 72, 28, 32, 56); g.fill(); g.stroke(); g.fillStyle = '#ffffffb0'; g.beginPath(); g.ellipse(21, 21, 6, 4, -0.7, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const l = [-0.35, 0, 0.35].map((x, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); m.position.set(x, y, 0.2); m.renderOrder = 8; m.scale.setScalar(0.01); at.add(m); return { m, x, t: -i * 0.18 }; });
  const tick = (dt) => { let on = false; for (const h of l) { h.t += dt; if (h.t < 1.3) on = true; const k = Math.max(0, h.t / 1.3); h.m.position.set(h.x + 0.07 * Math.sin(k * 9), y + 0.75 * k, 0.2); h.m.scale.setScalar(0.36 * Math.min(1, k * 5)); h.m.material.opacity = Math.min(1, (1 - k) * 3); } if (!on) for (const h of l) { at.remove(h.m); h.m.material.dispose(); } return on; };
  return tick;
}
