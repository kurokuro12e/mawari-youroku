// 野を歩く妖。見えている相手に触れると戦闘。背後から触れると先手。強さは、大きさ・気の色・頭の上の札でわかる
import * as THREE from 'three';
import { Aura } from './aura.js';
import { Youkai } from './youkai.js';
import { FOES, SPAWNS, stir, threat, wildLv } from './data.js';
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
// 気持ちのしるし。！=見つけた、汗=にげる、z=ねている、？=起きかけ
function moodTex(k) {
  return tags[k] ??= (() => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#2a1626';
    const put = (t, x, y, z, col) => { g.font = `900 ${z}px Mawari, sans-serif`; g.lineWidth = z * 0.2; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    if (k === 'z') { put('Z', 34, 112, 46, '#bfe6ff'); put('Z', 66, 78, 56, '#dff3ff'); put('Z', 98, 46, 44, '#fff'); }
    else if (k === 'sweat') for (const [x, y, r] of [[40, 70, 17], [84, 46, 22], [92, 100, 14]]) { g.fillStyle = '#7fd4ff'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y - r * 1.8); g.bezierCurveTo(x + r * 1.5, y, x + r, y + r, x, y + r); g.bezierCurveTo(x - r, y + r, x - r * 1.5, y, x, y - r * 1.8); g.stroke(); g.fill(); }
    else put(k === 'hey' ? '！' : '？', 64, 106, 108, k === 'hey' ? '#ff5a3c' : '#ffd84a');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
}
// 強いほど体が大きい。レベル1で小さめ、つわもので2倍ほど
export const ROCK = 5.2, bulk = (d, lv) => (d.titan ? 3.3 : d.boss ? 2.2 : d.season ? 1.75 : d.guard ? 1.5 : d.keeper || d.warden ? 1.9 : 1.08 + 0.036 * lv);
export class Foes {
  constructor(scene, world) {
    this.world = world;
    this.list = SPAWNS.map((d) => { const y = new Youkai(d.kind, 0, false); if (FOES[d.kind].rust) y.rust(); const lv = wildLv(d) || FOES[d.kind].lv, size = bulk(d, lv); y.obj.scale.setScalar(size); scene.add(y.obj); if (d.boss) y.sky(); if (d.titan) { y.sky(true); y.air.lift = 0; y.air.tint.forEach((t) => (t.w = 0)); } return { d, y, lv, size, k: -1, p: { x: d.x, z: d.z }, rot: Math.random() * 6, wait: 0, goal: null, dead: 0, calm: 0, alert: false, nap: !!d.nap, noise: 0, pals: this.pack(d, lv, scene) }; });
  }
  // いっしょに歩く連れ。戦いに出てくる相手が、そのまま見える
  pack(d, lv, scene) {
    if (d.boss || d.guard || d.keeper || d.warden || d.titan) return [];
    return d.foes.slice(1).map((kind, i) => { const y = new Youkai(kind, 0, false), size = bulk(d, lv) * 0.84; if (FOES[kind].rust) y.rust(); y.obj.scale.setScalar(size); y.obj.visible = false; scene.add(y.obj); return { y, size, side: i ? 1 : -1, p: { x: d.x + (i ? 1.5 : -1.5), z: d.z - 1.2 }, rot: 0 }; });
  }
  // 連れは、先頭のななめうしろへ、すこしおくれてついていく。ふれたら true
  follow(f, dt, hero, active, show) {
    let hit = false; for (const q of f.pals) {
      q.y.obj.visible = show; if (!show) continue; const s = Math.sin(f.rot), c = Math.cos(f.rot), k = 1.05 * f.size, tx = f.p.x - s * k * 0.9 + c * k * q.side, tz = f.p.z - c * k * 0.9 - s * k * q.side, dx = tx - q.p.x, dz = tz - q.p.z, l = Math.hypot(dx, dz);
      if (l > 14) { q.p = { x: tx, z: tz }; this.world.resolve(q.p, 0.4); } let sp = 0;
      if (active && l > (q.go ? 0.25 : 0.9)) { q.go = true; sp = Math.min(5, 1.2 + l * 1.5); q.rot += ang(Math.atan2(dx, dz) - q.rot) * Math.min(1, dt * 8); const v = Math.min(sp * dt, l); q.p.x += dx / l * v; q.p.z += dz / l * v; this.world.resolve(q.p, 0.4); } else { q.go = false; q.rot += ang(f.rot - q.rot) * Math.min(1, dt * 3); }
      q.y.nap = f.nap; q.y.move = sp > 2.6 ? 1 : sp ? 0.5 : 0; q.y.obj.position.set(q.p.x, heightAt(q.p.x, q.p.z), q.p.z); q.y.obj.rotation.y = q.rot; q.y.update(dt);
      if (active && !f.calm && Math.hypot(hero.x - q.p.x, hero.z - q.p.z) < 0.3 + 0.5 * q.size) hit = true;
    }
    return hit;
  }
  // 頭の上の、気持ちのしるし
  feel(f, dt) {
    if (f.d.titan) return;
    f.say = Math.max(0, (f.say || 0) - dt); const k = f.nap ? (f.noise > 0.45 ? 'huh' : 'z') : f.say > 0 ? (f.d.move === 'flee' ? 'sweat' : 'hey') : null, on = !!k && !!f.y.body;
    if (on && !f.mood) { f.mood = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); f.mood.renderOrder = 7; f.y.obj.add(f.mood); }
    if (!f.mood) return; f.mood.visible = on; if (!on) return; if (f.moodK !== k) { f.moodK = k; f.mood.material.map = moodTex(k); f.mood.material.needsUpdate = true; }
    const pop = f.nap ? 1 + 0.1 * Math.sin(this.t * 1.8) : 1 + 0.6 * Math.max(0, f.say - 0.85) / 0.25, z = (f.nap ? 1.05 : 0.83) * pop / f.size; f.mood.scale.set(z, z, 1); f.mood.position.set((f.nap ? 0.85 : 0.75) / f.size, f.y.tall + (f.nap ? 0.62 : 0.34) / f.size + (f.nap ? 0.06 * Math.sin(this.t * 1.8) : 0), 0.1);
  }
  open(f) { if (f.d.warden) return !!this.ward?.(f.d); if (f.d.kuro !== undefined && f.d.kuro !== this.kuro) return false; if (f.d.late && !this.late) return false; if (f.d.season && !this.season) return false; if (f.d.when && f.d.when !== this.when) return false; return f.d.lord ? !!this.lords?.includes(f.d.kind) : f.d.keeper ? !this.gate : !f.d.boss || !!this.boss; }   // 大将は組がそろうと、ヌシは引き受けてから現れる。名所の主もヌシも、何度でも戦える
  beaten(f) { if (f.d.titan) { f.calm = 25; return; } f.dead = f.d.guard || f.d.boss ? 20 : 75; f.y.obj.visible = false; for (const q of f.pals || []) q.y.obj.visible = false; }   // かくれた妖など、野の一覧にいない相手には連れがない
  calm(sec) { for (const f of this.list) f.calm = Math.max(f.calm, sec); }
  // 隊の強さ（mine）とくらべて、気と札をつけかえる
  mark(f, d, dt) {
    const k = Math.max(f.d.lord ? 1 : 0, threat(f.lv, this.mine || 1));
    if (f.k !== k) { f.k = k; f.aura?.dispose(); f.aura = null; if (!f.tag) { f.tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); f.tag.center.set(0.5, 0); f.tag.renderOrder = 6; f.y.obj.add(f.tag); } f.tag.material.map = tagTex(f.lv, k); f.tag.material.needsUpdate = true; }
    if (k && f.y.body && !f.y.aur && !f.aura && !f.d.titan) { f.aura = new Aura('threat' + k); f.aura.obj.scale.setScalar(f.y.tall / 1.5); f.y.obj.add(f.aura.obj); }
    if (f.aura) f.aura.update(dt, 0.9 + (f.alert ? 0.5 : 0) + 0.08 * Math.sin(this.t * 2 + f.d.x));
    const far = k > 1 ? 30 : 15, s = Math.max(1, Math.min(2.1, d / 9)) * 1.15 / f.size; f.tag.visible = d < far && !!f.y.body; f.tag.position.y = f.y.tall + 0.16 + 0.25 / f.size; f.tag.scale.set(1.0 * s, 0.5 * s, 1);
  }
  // 触れたら { foe, first } を返す
  update(dt, hero, active) {
    let hit = null; this.t = (this.t || 0) + dt; const speed = this.at && dt ? Math.min(8, Math.hypot(hero.x - this.at.x, hero.z - this.at.z) / dt) : 0; this.at = { x: hero.x, z: hero.z };
    for (const f of this.list) {
      if (!this.open(f)) { if (!f.d.when || !f.y.obj.visible || Math.hypot(hero.x - f.p.x, hero.z - f.p.z) > 20) { f.y.obj.visible = false; f.y.sleep(); for (const q of f.pals) { q.y.obj.visible = false; q.y.sleep(); } f.aura?.dispose(); f.aura = null; f.p = { x: f.d.x, z: f.d.z }; continue; } }   // 夜の妖は、目の前では消えない
      const dx = hero.x - f.p.x, dz = hero.z - f.p.z, d = Math.hypot(dx, dz);
      if (d < (f.d.boss ? 90 : 56)) f.y.wake(); else if (d > (f.d.boss ? 110 : 72)) { f.y.sleep(); f.aura?.dispose(); f.aura = null; }
      for (const q of f.pals) if (d < 40) q.y.wake(); else if (d > 56) { q.y.sleep(); q.y.obj.visible = false; }   // 見える前に読みはじめ、離れたら手放す
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0 && d < (f.d.guard || f.d.boss ? 6 : 16)) f.dead = 2; if (f.dead > 0) continue; f.p = { x: f.d.x, z: f.d.z }; f.nap = !!f.d.nap; f.noise = 0; }   // 目の前では現れない
      f.calm = Math.max(0, f.calm - dt);
      const seen = d < (f.d.boss ? 60 : f.d.titan ? 54 : 34); f.y.obj.visible = seen; if (!seen) { this.follow(f, dt, hero, false, false); if (f.d.nap && d > 40) { f.nap = true; f.noise = 0; f.p = { x: f.d.x, z: f.d.z }; } continue; }
      let sp = 0, to = null;
      const home = Math.hypot(f.p.x - f.d.x, f.p.z - f.d.z), front = Math.abs(ang(Math.atan2(dx, dz) - f.rot)) < 1.25;
      const was = f.alert; let slept = f.nap;
      if (f.nap && active) { f.noise = stir(f.noise, d, speed, dt); if (f.noise >= 1) { f.nap = false; f.say = 1.1; f.y.cheer(); } if (d < 9 && !this.told) { this.told = true; this.tip?.(); } }
      const net = f.net && this.owns && !this.owns(f) ? f.net : null;
      if (f.busy) { f.alert = false; if (active && d < 2.0 * Math.max(1, f.size * 0.6) && !f.calm && !hit) hit = { foe: f, first: false }; }      // ともだちが戦っている相手
      else if (net && !(f.d.boss || f.d.guard || f.d.keeper || f.d.warden)) {
        const nx = net.x - f.p.x, nz = net.z - f.p.z, k = Math.hypot(nx, nz) > 8 ? 1 : Math.min(1, dt * 6); f.p.x += nx * k; f.p.z += nz * k; f.rot += ang(net.rot - f.rot) * Math.min(1, dt * 8); if (f.alert !== net.alert && net.alert) f.say = 1.1; f.alert = net.alert; f.nap = net.nap; sp = net.sp;
        if (active && d < 0.35 + 0.55 * f.size && !f.calm && !hit) hit = { foe: f, first: slept ? 'nap' : !f.alert && !front };
      } else if (f.d.titan) {                                                // 眠る ヌシ。ぶつかると止まり、ふれると気づく
        f.nap = !f.woke; f.rot = f.d.rot ?? 0.9; f.y.air.lift += ((f.woke ? 1 : 0) - f.y.air.lift) * Math.min(1, dt * 2.5);
        const s = Math.sin(f.rot), c = Math.cos(f.rot), u = Math.max(-6.5, Math.min(2.2, dx * s + dz * c)), ex = dx - u * s, ez = dz - u * c, e = Math.hypot(ex, ez);      // 長い体にそって、ぐるりと歩ける
        if (e < ROCK && e > 0.01) { if (active && !f.calm && !hit) hit = { foe: f, first: false }; hero.x = f.p.x + u * s + ex / e * ROCK; hero.z = f.p.z + u * c + ez / e * ROCK; }
      } else if (f.d.boss || f.d.guard || f.d.keeper || f.d.warden) { if (d < 14) f.rot += ang(Math.atan2(dx, dz) - f.rot) * Math.min(1, dt * 3); if (active && d < 2.3 && !f.calm && !hit) hit = { foe: f, first: false }; } else if (f.nap) { if (active && d < 0.35 + 0.55 * f.size && !f.calm && !hit) hit = { foe: f, first: 'nap' }; } else if (active) {
        if (f.d.move !== 'roam' && !f.calm && d < (f.alert ? 9 : 6.2) && home < 11 && (f.alert || front || d < 2.2)) f.alert = true; else f.alert = false;
        if (f.alert && !was) { f.y.cheer(); f.say = 1.1; }
        if (f.alert) { const k = f.d.move === 'chase' ? 1 : -1; to = Math.atan2(dx * k, dz * k); sp = f.d.move === 'chase' ? 4.0 : 4.3; } else {
          f.wait -= dt;
          if (f.wait <= 0) { f.wait = 2 + Math.random() * 3; f.goal = Math.random() < 0.35 ? null : home > 4 ? { x: f.d.x, z: f.d.z } : { x: f.d.x + (Math.random() - 0.5) * 8, z: f.d.z + (Math.random() - 0.5) * 8 }; }
          if (f.goal) { const gx = f.goal.x - f.p.x, gz = f.goal.z - f.p.z; if (Math.hypot(gx, gz) > 0.4) { to = Math.atan2(gx, gz); sp = 1.3; } }
        }
        if (to !== null) { f.rot += ang(to - f.rot) * Math.min(1, dt * (f.alert ? 8 : 3)); f.p.x += Math.sin(f.rot) * sp * dt; f.p.z += Math.cos(f.rot) * sp * dt; this.world.resolve(f.p, 0.45); }
        if (d < 0.35 + 0.55 * f.size && !f.calm && !hit) hit = { foe: f, first: !f.alert && !front };
      }
      if (this.follow(f, dt, hero, active, d < 30) && !hit) hit = { foe: f, first: slept ? 'nap' : !f.alert && !front }; f.y.nap = f.nap; this.feel(f, dt);
      f.y.move = sp > 2 ? 1 : sp ? 0.5 : 0; f.y.obj.position.set(f.p.x, heightAt(f.p.x, f.p.z) + (f.d.boss ? 0.8 : 0), f.p.z); f.y.obj.rotation.y = f.rot; f.y.update(dt); this.mark(f, d, dt);
    }
    return hit;
  }
}
