// サビ団の人と、置いていった物を、ゲーム本体につなぐ。だれが どこに立つかは sabidan.js。g=本体の道具
import * as THREE from 'three';
import * as St from './story.js';
import { CLEAN, castOf, personOf } from './sabidan.js';
import { Youkai } from './youkai.js';
import { addOutline, toonMaterial } from './toon.js';
import { clockwork } from './folkview.js';

const SEE = 85, SIZE = { sd_lock: 1.15, sd_flag: 0.26, sd_crate: 0.75, sd_mute: 0.95 };
export function gangPlay(g) {
  let now = null, busy = null, parts = null, mat = null, t = 0; const S = () => g.s(), hero = () => g.hero();
  const read = () => (parts ??= g.glb('gang').then((m) => { const a = {}; m.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); return a; }).catch(() => { parts = null; return {}; }));
  const want = () => { const s = S(); if (!s?.partner || g.away()) return null; const c = castOf(St.current(s), St.reformed(s)); return c && Math.hypot(c.x - hero().p.x, c.z - hero().p.z) < SEE ? c : null; };
  function drop() { if (!now) return; g.leave(now.men); for (const o of now.set) g.scene.remove(o); for (const n of now.beasts) { g.scene.remove(n.obj); n.y.sleep(); } for (const [n, x, z, rot] of now.lent) { Object.assign(n.d, { x, z, rot }); n.obj.position.set(x, g.heightAt(x, z), z); } now = null; }
  // 島の人は、場面のあいだだけ その場所へ歩いて来ている。妖は「名前:姿」
  function gather(c, me) {
    for (const w of c.who) { const y = g.heightAt(w.x, w.z), n = personOf(w.id) ? null : g.folk(w.id); if (n) { me.lent.push([n, n.d.x, n.d.z, n.d.rot]); Object.assign(n.d, { x: w.x, z: w.z, rot: w.rot }); n.obj.position.set(w.x, y, w.z); } else if (w.id.includes(':')) { const [k, f] = w.id.split(':'), q = new Youkai(k, +f, false); q.obj.scale.setScalar(1.2); q.obj.position.set(w.x, y, w.z); g.scene.add(q.obj); q.wake(); me.beasts.push({ y: q, obj: q.obj, d: { ...w }, rot: w.rot }); } }
  }
  // 風馬。体・足・しっぽを 組み立てる
  function steed() { const o = new THREE.Group(), p = g.parts(), add = (k, x, y, z) => { if (!p[k]) return; const m = new THREE.Mesh(p[k], mat); m.position.set(x, y, z); m.castShadow = true; addOutline(m, 1.8, (i) => p[k].attributes.color.getW(i)); o.add(m); }; add('kz_horse', 0, 0, 0); for (const [k, x, z] of [['kz_hlegf', 0.18, 0.5], ['kz_hlegf', -0.18, 0.5], ['kz_hlegb', 0.2, -0.52], ['kz_hlegb', -0.2, -0.52]]) add(k, x, 1.16, z); add('kz_htail', 0, 1.42, -0.8); o.scale.setScalar(1.12); return o; }
  async function open(c) {
    drop(); const me = { c, men: [], set: [], lent: [], beasts: [], steeds: [] }, [a] = await Promise.all([read(), g.settlers(c.who.filter((w) => personOf(w.id)).map((w) => ({ id: w.id, name: personOf(w.id).name, model: personOf(w.id).twin ? St.CAST[St.lookOf(S())].model : personOf(w.id).model, ice: personOf(w.id).twin, metal: personOf(w.id).metal, dye: w.clean ? { ...personOf(w.id).dye, ...CLEAN } : personOf(w.id).dye, x: w.x, z: w.z, rot: w.rot, stay: true, gang: !c.step?.cast, guest: !!c.step?.cast, words: w.lines })), me.men)]);
    mat ??= toonMaterial({ vertexColors: true });
    gather(c, me); { const k = me.men.find((n) => personOf(n.d.id)?.metal); if (k) me.wind = clockwork(k.obj, g.parts(), mat); }
    for (const p of c.props) { if (p.part === 'kz_steed') { const o = steed(); o.position.set(p.x, g.heightAt(p.x, p.z), p.z); o.rotation.y = p.rot; g.scene.add(o); me.set.push(o); me.steeds.push(o); continue; } const geo = a[p.part], o = new THREE.Mesh(geo || new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), geo ? mat : toonMaterial({ color: 0xa8482c })); o.position.set(p.x, g.heightAt(p.x, p.z), p.z); o.rotation.y = p.rot; o.castShadow = o.receiveShadow = true; if (geo) addOutline(o, 2, (i) => geo.attributes.color.getW(i)); o.name = p.part; g.scene.add(o); me.set.push(o); }
    me.all = [...me.men, ...me.lent.map(([n]) => n), ...me.beasts]; now = me;
  }
  const sync = () => { if (busy) return busy; const c = want(); if ((c?.key ?? null) === (now?.c.key ?? null)) return null; if (!c) { drop(); return null; } busy = open(c).finally(() => { busy = null; }); return busy; };
  // 人や物に めりこまない
  function push() { if (!now) return; const p = hero().p, out = (x, z, r) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + 0.36; if (d < m) { p.x = x + (dx / d || 0) * m; p.z = z + (dz / d || 1) * m; } }; for (const n of now.all) out(n.d.x, n.d.z, n.y ? 0.9 : 0.34); for (const q of now.c.props) out(q.x, q.z, SIZE[q.part] || (q.part === 'kz_steed' ? 0.8 : 0.5)); }
  function tick(dt, walk) { now?.wind?.(dt); for (const n of now?.beasts || []) { n.obj.rotation.y = n.rot; n.y.update(dt); } if (!walk) return; t += dt; if (t > 0.4) { t = 0; sync(); } push(); }
  // 勝負のあと。団員は走って、幹部は歩いて 去っていく
  async function flee(run) {
    if (!now) return; const men = now.men, h = hero().p; g.hush(true); const go = men.map((n, i) => { const a = Math.atan2(n.d.x - h.x, n.d.z - h.z) + (men.length > 1 ? (i - (men.length - 1) / 2) * 0.35 : 0.2); n.busy = true; n.play(run ? 'run' : 'walk'); return [n, a]; });
    for (let i = 0; i < 40; i++) { await g.wait(33); for (const [n, a] of go) { const v = (run ? 5.2 : 2.1) / 30; n.d.x += Math.sin(a) * v; n.d.z += Math.cos(a) * v; n.rot = a; n.obj.rotation.y = a; n.obj.position.set(n.d.x, Math.max(g.heightAt(n.d.x, n.d.z), n.obj.position.y - 0.05), n.d.z); } }
    await g.blink(() => drop()); g.hush(false);
  }
  // 鏡の中へ きえる（こだまの氷穴の影）
  async function melt() { if (!now) return; g.hush(true); await g.blink(() => drop()); g.hush(false); }
  return { tick, flee, melt, sync, drop, get now() { return now; }, lead: (q) => now?.men.find((n) => n.d.id === q.lead), ready: async (q) => { for (let i = 0; i < 60 && now?.c.key !== q.id; i++) { await sync(); await g.wait(60); } } };
}
