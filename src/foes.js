// 野を歩く妖。見えている相手に触れると戦闘。背後から触れると先手
import { Youkai } from './youkai.js';
import { SPAWNS } from './data.js';
import { heightAt } from './world.js';

const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Foes {
  constructor(scene, world) {
    this.world = world;
    this.list = SPAWNS.map((d) => { const y = new Youkai(d.kind); y.obj.scale.setScalar(d.boss ? 1.75 : 1.15); scene.add(y.obj); return { d, y, p: { x: d.x, z: d.z }, rot: Math.random() * 6, wait: 0, goal: null, dead: 0, calm: 0, alert: false }; });
  }
  open(f) { return !f.d.boss || !!this.boss; }                 // ヌシは、引き受けている間だけ現れる
  beaten(f) { f.dead = 75; f.y.obj.visible = false; }
  calm(sec) { for (const f of this.list) f.calm = Math.max(f.calm, sec); }
  // 触れたら { foe, first } を返す
  update(dt, hero, active) {
    let hit = null;
    for (const f of this.list) {
      if (!this.open(f)) { f.y.obj.visible = false; continue; }
      const dx = hero.x - f.p.x, dz = hero.z - f.p.z, d = Math.hypot(dx, dz);
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0 && d < 16) f.dead = 3; if (f.dead > 0) continue; f.p = { x: f.d.x, z: f.d.z }; }   // 目の前では現れない
      f.calm = Math.max(0, f.calm - dt);
      const seen = d < (f.d.boss ? 60 : 34); f.y.obj.visible = seen; if (!seen) continue;
      let sp = 0, to = null;
      const home = Math.hypot(f.p.x - f.d.x, f.p.z - f.d.z), front = Math.abs(ang(Math.atan2(dx, dz) - f.rot)) < 1.25;
      const was = f.alert;
      if (f.d.boss) { if (d < 14) f.rot += ang(Math.atan2(dx, dz) - f.rot) * Math.min(1, dt * 3); if (active && d < 2.3 && !f.calm && !hit) hit = { foe: f, first: false }; } else if (active) {
        if (f.d.move !== 'roam' && !f.calm && d < (f.alert ? 9 : 6.2) && home < 11 && (f.alert || front || d < 2.2)) f.alert = true; else f.alert = false;
        if (f.alert && !was) f.y.cheer();
        if (f.alert) { const k = f.d.move === 'chase' ? 1 : -1; to = Math.atan2(dx * k, dz * k); sp = f.d.move === 'chase' ? 4.0 : 4.3; } else {
          f.wait -= dt;
          if (f.wait <= 0) { f.wait = 2 + Math.random() * 3; f.goal = Math.random() < 0.35 ? null : home > 4 ? { x: f.d.x, z: f.d.z } : { x: f.d.x + (Math.random() - 0.5) * 8, z: f.d.z + (Math.random() - 0.5) * 8 }; }
          if (f.goal) { const gx = f.goal.x - f.p.x, gz = f.goal.z - f.p.z; if (Math.hypot(gx, gz) > 0.4) { to = Math.atan2(gx, gz); sp = 1.3; } }
        }
        if (to !== null) { f.rot += ang(to - f.rot) * Math.min(1, dt * (f.alert ? 8 : 3)); f.p.x += Math.sin(f.rot) * sp * dt; f.p.z += Math.cos(f.rot) * sp * dt; this.world.resolve(f.p, 0.45); }
        if (d < 1.0 && !f.calm && !hit) hit = { foe: f, first: !f.alert && !front };
      }
      f.y.move = sp > 2 ? 1 : sp ? 0.5 : 0; f.y.obj.position.set(f.p.x, heightAt(f.p.x, f.p.z), f.p.z); f.y.obj.rotation.y = f.rot; f.y.update(dt);
    }
    return hit;
  }
}

// 主人公のうしろを一列でついてくる仲間
export class Train {
  constructor(scene) { this.scene = scene; this.trail = []; this.list = []; this.key = ''; }
  set(ids) { if (this.key === ids.join()) return; this.key = ids.join(); this.list.forEach((y) => this.scene.remove(y.obj)); this.list = ids.map((id) => { const y = new Youkai(id); y.obj.scale.setScalar(0.72); this.scene.add(y.obj); y.fresh = true; return y; }); }
  reset(p, rot) { this.trail = []; for (let i = 0; i < 80; i++) this.trail.push({ x: p.x - Math.sin(rot) * i * 0.12, z: p.z - Math.cos(rot) * i * 0.12 }); this.list.forEach((y) => (y.fresh = true)); }
  show(v) { for (const y of this.list) y.obj.visible = v; }
  update(dt, p) {
    const h = this.trail[0]; if (!h) return;
    if (Math.hypot(p.x - h.x, p.z - h.z) > 0.12) { this.trail.unshift({ x: p.x, z: p.z }); this.trail.length = Math.min(this.trail.length, 80); }
    this.list.forEach((y, i) => {
      const t = this.trail[Math.min(this.trail.length - 1, 12 + i * 7)], o = y.obj.position, dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz), k = y.fresh ? 1 : Math.min(1, dt * 9);
      o.x += dx * k; o.z += dz * k; o.y = heightAt(o.x, o.z); y.move = d > 0.09 && !y.fresh ? 1 : 0;
      if (d > 0.05 || y.fresh) y.obj.rotation.y += ang(Math.atan2(p.x - o.x, p.z - o.z) - y.obj.rotation.y) * k; y.fresh = false; y.update(dt);
    });
  }
}
