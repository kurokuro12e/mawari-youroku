// 野を歩く妖。見えている相手に触れると戦闘。背後から触れると先手。強さは、大きさ・気の色・頭の上の札でわかる
import * as THREE from 'three';
import { Aura } from './aura.js';
import { Youkai } from './youkai.js';
import { FOES, SPAWNS, threat, wildLv } from './data.js';
import { heightAt } from './world.js';

const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// 頭の上の札。レベルと、危なさ（色と言葉）
const LOOK = [['#fffaf0', '#2a1626', ''], ['#ffd84a', '#2a1626', ''], ['#ff7a2a', '#fff', 'つよい'], ['#b3126a', '#fff', 'きけん']], tags = {};
function tagTex(lv, k) {
  return tags[`${lv}-${k}`] ??= (() => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), [bg, ink, word] = LOOK[k]; c.width = 256; c.height = 128; const h = word ? 112 : 66, y = 124 - h;
    g.lineWidth = 9; g.strokeStyle = '#2a1626'; g.fillStyle = bg; g.beginPath(); g.roundRect(word ? 24 : 50, y - 4, word ? 208 : 156, h, 26); g.fill(); g.stroke(); g.textAlign = 'center'; g.fillStyle = ink; g.lineJoin = 'round';
    const put = (t, size, at) => { g.font = `900 ${size}px Mawari, sans-serif`; if (ink === '#fff') { g.lineWidth = 9; g.strokeText(t, 128, at); } g.fillText(t, 128, at); }; if (word) put(word, 44, y + 42); put(`Lv${lv}`, 50, word ? y + 94 : y + 48);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
}
// 強いほど体が大きい。レベル1で小さめ、つわもので2倍ほど
export const bulk = (d, lv) => (d.boss ? 1.6 : d.guard ? 1.5 : d.keeper ? 1.9 : 1.08 + 0.036 * lv);
export class Foes {
  constructor(scene, world) {
    this.world = world;
    this.list = SPAWNS.map((d) => { const y = new Youkai(d.kind, 0, false); const lv = wildLv(d) || FOES[d.kind].lv, size = bulk(d, lv); y.obj.scale.setScalar(size); scene.add(y.obj); return { d, y, lv, size, k: -1, p: { x: d.x, z: d.z }, rot: Math.random() * 6, wait: 0, goal: null, dead: 0, calm: 0, alert: false }; });
  }
  open(f) { return f.d.lord ? !!this.lords?.includes(f.d.kind) : f.d.keeper ? !this.gate : !f.d.boss || !!this.boss; }   // 大将は組がそろうと、ヌシは引き受けてから現れる。名所の主もヌシも、何度でも戦える
  beaten(f) { f.dead = f.d.guard || f.d.boss ? 20 : 75; f.y.obj.visible = false; }
  calm(sec) { for (const f of this.list) f.calm = Math.max(f.calm, sec); }
  // 隊の強さ（mine）とくらべて、気と札をつけかえる
  mark(f, d, dt) {
    const k = Math.max(f.d.lord ? 1 : 0, threat(f.lv, this.mine || 1));
    if (f.k !== k) { f.k = k; f.aura?.dispose(); f.aura = null; if (!f.tag) { f.tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); f.tag.center.set(0.5, 0); f.tag.renderOrder = 6; f.y.obj.add(f.tag); } f.tag.material.map = tagTex(f.lv, k); f.tag.material.needsUpdate = true; }
    if (k && f.y.body && !f.y.aur && !f.aura) { f.aura = new Aura('threat' + k); f.aura.obj.scale.setScalar(f.y.tall / 1.5); f.y.obj.add(f.aura.obj); }
    if (f.aura) f.aura.update(dt, 0.9 + (f.alert ? 0.5 : 0) + 0.08 * Math.sin(this.t * 2 + f.d.x));
    const far = k > 1 ? 30 : 15, s = Math.max(1, Math.min(2.1, d / 9)) * 1.15 / f.size; f.tag.visible = d < far && !!f.y.body; f.tag.position.y = f.y.tall + 0.16 + 0.25 / f.size; f.tag.scale.set(1.0 * s, 0.5 * s, 1);
  }
  // 触れたら { foe, first } を返す
  update(dt, hero, active) {
    let hit = null; this.t = (this.t || 0) + dt;
    for (const f of this.list) {
      if (!this.open(f)) { f.y.obj.visible = false; f.y.sleep(); continue; }
      const dx = hero.x - f.p.x, dz = hero.z - f.p.z, d = Math.hypot(dx, dz);
      if (d < (f.d.boss ? 90 : 56)) f.y.wake(); else if (d > (f.d.boss ? 110 : 72)) { f.y.sleep(); f.aura?.dispose(); f.aura = null; }   // 見える前に読みはじめ、離れたら手放す
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0 && d < (f.d.guard || f.d.boss ? 6 : 16)) f.dead = 2; if (f.dead > 0) continue; f.p = { x: f.d.x, z: f.d.z }; }   // 目の前では現れない
      f.calm = Math.max(0, f.calm - dt);
      const seen = d < (f.d.boss ? 60 : 34); f.y.obj.visible = seen; if (!seen) continue;
      let sp = 0, to = null;
      const home = Math.hypot(f.p.x - f.d.x, f.p.z - f.d.z), front = Math.abs(ang(Math.atan2(dx, dz) - f.rot)) < 1.25;
      const was = f.alert;
      if (f.d.boss || f.d.guard || f.d.keeper) { if (d < 14) f.rot += ang(Math.atan2(dx, dz) - f.rot) * Math.min(1, dt * 3); if (active && d < 2.3 && !f.calm && !hit) hit = { foe: f, first: false }; } else if (active) {
        if (f.d.move !== 'roam' && !f.calm && d < (f.alert ? 9 : 6.2) && home < 11 && (f.alert || front || d < 2.2)) f.alert = true; else f.alert = false;
        if (f.alert && !was) f.y.cheer();
        if (f.alert) { const k = f.d.move === 'chase' ? 1 : -1; to = Math.atan2(dx * k, dz * k); sp = f.d.move === 'chase' ? 4.0 : 4.3; } else {
          f.wait -= dt;
          if (f.wait <= 0) { f.wait = 2 + Math.random() * 3; f.goal = Math.random() < 0.35 ? null : home > 4 ? { x: f.d.x, z: f.d.z } : { x: f.d.x + (Math.random() - 0.5) * 8, z: f.d.z + (Math.random() - 0.5) * 8 }; }
          if (f.goal) { const gx = f.goal.x - f.p.x, gz = f.goal.z - f.p.z; if (Math.hypot(gx, gz) > 0.4) { to = Math.atan2(gx, gz); sp = 1.3; } }
        }
        if (to !== null) { f.rot += ang(to - f.rot) * Math.min(1, dt * (f.alert ? 8 : 3)); f.p.x += Math.sin(f.rot) * sp * dt; f.p.z += Math.cos(f.rot) * sp * dt; this.world.resolve(f.p, 0.45); }
        if (d < 0.35 + 0.55 * f.size && !f.calm && !hit) hit = { foe: f, first: !f.alert && !front };
      }
      f.y.move = sp > 2 ? 1 : sp ? 0.5 : 0; f.y.obj.position.set(f.p.x, heightAt(f.p.x, f.p.z), f.p.z); f.y.obj.rotation.y = f.rot; f.y.update(dt); this.mark(f, d, dt);
    }
    return hit;
  }
}
