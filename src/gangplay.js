// サビ団の人と、置いていった物を、ゲーム本体につなぐ。だれが どこに立つかは sabidan.js。g=本体の道具
import * as THREE from 'three';
import * as St from './story.js';
import { CLEAN, GANG, castOf } from './sabidan.js';
import { addOutline, toonMaterial } from './toon.js';

const SEE = 85, SIZE = { sd_lock: 1.15, sd_flag: 0.26, sd_crate: 0.75, sd_mute: 0.95 };
export function gangPlay(g) {
  let now = null, busy = null, parts = null, mat = null, t = 0; const S = () => g.s(), hero = () => g.hero();
  const read = () => (parts ??= g.glb('gang').then((m) => { const a = {}; m.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); return a; }).catch(() => { parts = null; return {}; }));
  const want = () => { const s = S(); if (!s?.partner || g.away()) return null; const c = castOf(St.current(s), St.reformed(s)); return c && Math.hypot(c.x - hero().p.x, c.z - hero().p.z) < SEE ? c : null; };
  function drop() { if (!now) return; g.leave(now.men); for (const o of now.set) g.scene.remove(o); now = null; }
  async function open(c) {
    drop(); const me = { c, men: [], set: [] }, [a] = await Promise.all([read(), g.settlers(c.who.map((w) => ({ id: w.id, name: GANG[w.id].name, model: GANG[w.id].model, dye: w.clean ? { ...GANG[w.id].dye, ...CLEAN } : GANG[w.id].dye, x: w.x, z: w.z, rot: w.rot, stay: true, gang: true, words: w.lines })), me.men)]);
    mat ??= toonMaterial({ vertexColors: true });
    for (const p of c.props) { const geo = a[p.part], o = new THREE.Mesh(geo || new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), geo ? mat : toonMaterial({ color: 0xa8482c })); o.position.set(p.x, g.heightAt(p.x, p.z), p.z); o.rotation.y = p.rot; o.castShadow = o.receiveShadow = true; if (geo) addOutline(o, 2, (i) => geo.attributes.color.getW(i)); o.name = p.part; g.scene.add(o); me.set.push(o); }
    now = me;
  }
  const sync = () => { if (busy) return busy; const c = want(); if ((c?.key ?? null) === (now?.c.key ?? null)) return null; if (!c) { drop(); return null; } busy = open(c).finally(() => { busy = null; }); return busy; };
  // 人や物に めりこまない
  function push() { if (!now) return; const p = hero().p, out = (x, z, r) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + 0.36; if (d < m) { p.x = x + (dx / d || 0) * m; p.z = z + (dz / d || 1) * m; } }; for (const n of now.men) out(n.d.x, n.d.z, 0.34); for (const q of now.c.props) out(q.x, q.z, SIZE[q.part] || 0.5); }
  function tick(dt, walk) { if (!walk) return; t += dt; if (t > 0.4) { t = 0; sync(); } push(); }
  // 勝負のあと。団員は走って、幹部は歩いて 去っていく
  async function flee(run) {
    if (!now) return; const men = now.men, h = hero().p; g.hush(true); const go = men.map((n, i) => { const a = Math.atan2(n.d.x - h.x, n.d.z - h.z) + (men.length > 1 ? (i - (men.length - 1) / 2) * 0.35 : 0.2); n.busy = true; n.play(run ? 'run' : 'walk'); return [n, a]; });
    for (let i = 0; i < 40; i++) { await g.wait(33); for (const [n, a] of go) { const v = (run ? 5.2 : 2.1) / 30; n.d.x += Math.sin(a) * v; n.d.z += Math.cos(a) * v; n.rot = a; n.obj.rotation.y = a; n.obj.position.set(n.d.x, Math.max(g.heightAt(n.d.x, n.d.z), n.obj.position.y - 0.05), n.d.z); } }
    await g.blink(() => drop()); g.hush(false);
  }
  return { tick, flee, sync, drop, get now() { return now; }, lead: (q) => now?.men.find((n) => n.d.id === q.lead), ready: async (q) => { for (let i = 0; i < 60 && now?.c.key !== q.id; i++) { await sync(); await g.wait(60); } } };
}
