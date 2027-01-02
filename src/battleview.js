// 戦闘の画面。上=妖と前衛の後ろ姿、下=回す輪。決まりごとは battle.js にあり、ここは見せ方と指の操作だけ
import { GRADES } from './honki.js';
import * as THREE from 'three';
import { toonLights, toonMaterial, addOutline } from './toon.js';
import { modelKey, Youkai, extent, faceAt, faceKey } from './youkai.js';
import { BELLY, FRONT, HEAD, kitOf } from './battle.js';
import { Fx } from './fx.js';
import { CircleView, keyOf } from './circleview.js';
import { BANG, HIT } from './motions.js';
import { byKind, healText, isFood, kind, BIGS, FOES, ITEMS, UNITS, KEYS } from './data.js';
import { FOOD_ART, ITEM_ART } from './foods.js';
import { Arena, LIGHT, HIGH, SEASONAL } from './arena.js';
import { Fall, seasonUniforms } from './weather.js';
import { flyKey, keySvg, rankSvg, Door } from './keys.js';
import { lvOf } from './rules.js';
import { twin } from './team.js';
import { sfx, music } from './audio.js'; import { seKey, seNeed, seHas, sePlay, seFollow, seCut, seBusy } from './wazase.js';
import { Lesson } from './lesson.js';
import { CUE, showRate } from './cine.js';
import { WazaStage, effectOf } from './wazabg.js';
import { speedOf, nextSpeed, paceOf } from './pace.js';
import { run as act, pick, HINTS, limitOf, WAZA_ACTS, SEAL_ACTS } from './acts.js';
import { $ } from './ui.js';
import { whom } from './whom.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const ang = (slot) => (-150 + slot * 60) * Math.PI / 180;
export const WAZA = { one: 'ねらった敵に\n大きなダメージ', all: '敵ぜんぶに\nダメージ', heal: 'みんなのHPを\nかいふく', shield: 'みんなの\nダメージをへらす', cheer: 'みんなを\n強くする' };
const HEART = '<svg viewBox="0 0 24 24" class="heart"><path d="M12 21C2 14 2 4.500 7.500 4.500c2.500 0 4 1.700 4.500 3 .5-1.300 2-3 4.500-3C22 4.500 22 14 12 21z" fill="#ff5a78" stroke="#2a1626" stroke-width="2.400" stroke-linejoin="round"/></svg>';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const cls = (e, k, v) => { if (e.classList.contains(k) !== v) e.classList.toggle(k, v); };
const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// 相棒の姿ごとの見せ方。face: 顔の絵の [高さ, 近さ]
const LOOK = {
  iwato: { face: [[1.95, 6.9]] },
  chochiko: { face: [[0.56, 3.0], [0.86, 2.6], [1.26, 2.35]] },
  haniusa: { face: [[0.54, 2.9], [0.86, 2.7], [1.24, 2.5]] },
  kasakura: { face: [[0.56, 3.0], [0.86, 2.9], [1.18, 2.6]] },
  kazekomori: { face: [[0.48, 3.0], [1.04, 2.9]] },
  denchi: { face: [[0.60, 2.4], [1.44, 3.1]] },
  karebaku: { face: [[0.40, 2.1], [1.14, 3.0]] },
  kakiguma: { face: [[0.62, 3.0], [1.20, 2.9]] },
  dongurin: { face: [[0.52, 2.9], [1.18, 2.9]] },
  kozenigani: { face: [[0.50, 2.7], [0.7, 3.3]] },
  kagitcho: { face: [[0.58, 2.6], [1.13, 2.6]] }, kakashimaru: { face: [[0.84, 2.3], [1.16, 2.9]] }, momoguruma: { face: [[0.70, 2.5], [1.06, 2.9]] }, yuokegame: { face: [[0.46, 2.6], [0.84, 2.9]] }, kamaimori: { face: [[0.44, 2.4], [1.06, 2.9]] }, kamakurashi: { face: [[0.36, 2.5], [1.0, 2.9]] }, andokojo: { face: [[0.74, 2.5], [1.17, 2.4]] }, yozorayagi: { face: [[0.76, 2.5], [1.245, 2.6]] }, hoshimoguri: { face: [[0.58, 2.6], [1.10, 2.7]] },
  gouga: { face: [[0.54, 2.9]] },
  suiryu: { face: [[0.62, 2.7]] },
  rengesou: { face: [[0.98, 2.7]] },
  tenshou: { face: [[1.21, 1.75]] },
  shamo: { face: [[1.50, 2.0]] },
  sagi: { face: [[1.44, 1.9]] },
  raizuku: { face: [[0.96, 2.3]] },
  fubuki: { face: [[0.98, 2.0]] },
  yata: { face: [[1.17, 1.9]] },
  kakegane: { face: [[1.42, 2.1]] }, hizan: { face: [[1.12, 1.7]] }, koga: { face: [[0.98, 1.9]] }, itoguri: { face: [[0.70, 1.9]] }, hizuchi: { face: [[0.80, 2.3]] }, quadra: { face: [[1.36, 2.1]] }, wasure2: { face: [[1.50, 1.9]] }, wasurete: { face: [[0.80, 1.8]] }, wasure: { face: [[1.50, 1.9]] },
  houou: { face: [[1.72, 1.9]] },
  enten: { face: [[1.30, 4.6], [1.42, 5.0]] },
  touten: { face: [[1.05, 4.8], [1.12, 5.2]] }, kouten: { face: [[1.72, 4.9], [1.72, 5.4]] },
};
const PEAK = byKind({ enten: ['hot', 0xffb02a], touten: ['ice', 0x9fe4ff], kouten: ['earth', 0xffd23a] });     // 特別な姿の、演出の色
// 前衛の大きさ。体の高さと幅から決め、SやSSの大きな姿でも、敵や顔をかくさない
// 敵の名札が かさならないよう、左から順に すきまをあけ、画面の中に おさめる
export function apart(l, width, gap = 4, edge = 6) {
  l.sort((a, b) => a.x - b.x); let x = edge; for (const q of l) { q.x = Math.max(q.x, x + q.h); x = q.x + q.h + gap; }
  x = width - edge; for (const q of [...l].reverse()) { q.x = Math.min(q.x, x - q.h); x = q.x - q.h - gap; } return l;
}
export function fit(id, form, rank) { const e = extent(faceKey(id, form)), big = ['A', 'S', 'SS'].includes(rank); return e ? Math.min((rank === 'SS' ? 1.34 : big ? 1.06 : 0.78) / e.h, (rank === 'SS' ? 0.80 : big ? 0.64 : 0.48) / e.w, 0.95) : 0.5; }
const tone = new THREE.Color();
export class Stage {
  constructor(parts, wmat) {
    const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color(0x9fdcf7); s.fog = new THREE.Fog(0xb4e4f2, 24, 60);
    this.cam = new THREE.PerspectiveCamera(36, 1, 0.2, 120);
    const { key, hemi } = toonLights(s, 1024); this.lights = [key, hemi]; this.parts = parts; this.wmat = wmat; this.plain = new THREE.Group(); s.add(this.plain); key.position.set(-6, 13, 9); key.target.position.set(0, 0, 0);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34 }); key.shadow.camera.updateProjectionMatrix();
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#78d457'; g.fillRect(0, 0, 1024, 1024);
    let q = 7; const r = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 150; i++) { g.fillStyle = ['#6cc94e', '#8ae062', '#9be86c'][i % 3]; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 14 + r() * 38, 8 + r() * 18, 0, 0, 7); g.fill(); }
    // 地面にも六つ玉の輪。味方はこの上を回る
    g.translate(512, 512 + 512 * 2.75 / 22); g.lineWidth = 15; g.strokeStyle = '#e2c58c'; g.beginPath(); g.arc(0, 0, 512 * 1.75 / 22, 0, 7); g.stroke();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(22, 48).rotateX(-Math.PI / 2), toonMaterial({ map: tex })); floor.receiveShadow = true; this.plain.add(floor);
    const put = (name, list) => { const geo = parts[name]; if (!geo) return; for (const [x, z, k] of list) { const m = new THREE.Mesh(geo, wmat); m.position.set(x, 0, z); m.scale.setScalar(k); m.rotation.y = x; const a = geo.attributes.color; addOutline(m, 1.8, a && ((i) => a.getW(i))); this.plain.add(m); } };
    const ring = []; for (let i = 0; i < 15; i++) { const a = -Math.PI * (0.12 + 0.76 * i / 14); ring.push([Math.cos(a) * (13 + (i % 2) * 2), Math.sin(a) * (11 + (i % 3)), 1.1 + (i % 3) * 0.15]); }
    put('tree', ring.filter((_, i) => i % 3)); put('tree2', ring.filter((_, i) => !(i % 3))); put('bush', [[-5.4, -5, 1], [5.8, -5.6, 1.2]]); put('rock', [[4.9, -3.2, 0.9]]);
    put('flower_r', [[-4.6, -2, 1.4], [3.9, -1.2, 1.3], [-3.6, -4.8, 1.3]]); put('grass', [[-3.2, 0.2, 1.4], [3.2, 0.9, 1.4], [-1.9, -5, 1.4], [2.2, -4.6, 1.4], [0.3, 0.1, 1.2]]);
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe2573f, transparent: true, opacity: 0.9 })); this.mark.position.y = 0.03; this.mark.visible = false; s.add(this.mark);
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a0a24, transparent: true, depthWrite: false })); this.shade.visible = false; s.add(this.shade);   // 巨大ヌシの手の影
    this.allies = {}; for (const id of Object.keys(UNITS)) { const y = new Youkai(id, 0, false); y.plain = true; y.obj.scale.setScalar(0.95); y.obj.visible = false; s.add(y.obj); this.allies[id] = y; }
    this.doors = {}; for (const id of Object.keys(UNITS)) { this.doors[id] = new Door(id); s.add(this.doors[id].obj); }
    this.foes = []; this.kick = 0; this.fx = new Fx(s); this.fall = new Fall(s, 200, [17, 10, 15]); this.waza = new WazaStage(this); this.mood = null; this.moodK = 0;
  }
  // 同じ妖の2体目からは、出番がきた時に、もう1つずつ作る
  seat(id) { if (this.allies[id]) return; const y = this.allies[id] = new Youkai(id, 0, false); y.plain = true; y.obj.scale.setScalar(0.95); y.obj.visible = false; this.scene.add(y.obj); this.doors[id] = new Door(id); this.scene.add(this.doors[id].obj); }
  // 戦闘の舞台に切りかえる。null で、ふだんの舞台へもどす。同じ場所で続けて戦う時は、作ったものを使い回す
  setArena(theme) {
    if (theme && this.arena?.theme !== theme) { this.arena?.dispose(); this.arena = new Arena(theme, this.parts, this.wmat); this.scene.add(this.arena.obj); }
    this.theme = theme; this.mood = null; this.moodK = 0; this.season();
    this.plain.visible = !theme; if (this.arena) this.arena.obj.visible = !!theme;
    const [a, b, c, d] = LIGHT[theme || 'field'], [key, hemi] = this.lights; key.color.set(a); key.intensity = b; hemi.color.set(c); hemi.intensity = d;
    const o = theme && !['tower', 'deep', 'yoi', ...HIGH].includes(theme) ? this.air : null, back = this.arena?.own[0]; if (back) back.material.color.set(o ? o.tint : 0xffffff);      // 外の戦いは、時刻の色にそまる
    if (o?.n) { const n = o.n * 0.75; key.color.lerp(tone.set(o.key), n); key.intensity += (o.k * 1.2 - b) * n; hemi.color.lerp(tone.set(o.hemi), n); hemi.intensity += (o.h * 1.15 - d) * n; }
  }
  // 舞台の季節。mood: 大暑・大寒の姿でいる間だけ、空と ふる物が変わる
  season() {
    const u = seasonUniforms.uSe.value, a = this.fall.u.uAm.value, q = SEASONAL[this.theme], k = this.moodK, hot = this.mood === 'enten'; u.set(...(q || [0, 0, 0, 0])); this.fall.u.uEdge.value = q ? q[2] : 0; a.set(q ? q[0] * 0.8 : 0, q ? q[1] * 0.8 : 0, 0, 0);
    if (this.mood === 'kouten') { a.set(0, 0, k * 0.7, 0); this.fall.u.uEdge.value = 0; u.set(0, 0, 0, k); } else if (this.mood) { a.set(hot ? k : 0, hot ? 0 : k, 0, 0); this.fall.u.uEdge.value = hot ? 999 : -999; u.set(hot ? k : 0, hot ? 0 : k, hot ? 999 : -999, 0); }
  }
  moodTick(dt) {
    const on = this.mood && !this.ebb; if (this.mood) { const was = this.moodK; this.moodK = Math.min(1, Math.max(0, was + (on ? dt * 1.6 : -dt * 1.1))); this.season(); const b = this.arena?.own[0], c = this.mood === 'enten' ? 0xffa060 : this.mood === 'kouten' ? 0xffe08a : 0x9cc8ff, [key, hemi] = this.lights; if (b) { this.back0 ??= b.material.color.clone(); b.material.color.copy(this.back0).lerp(tone.set(c), this.moodK * 0.62); } this.key0 ??= [key.color.clone(), hemi.color.clone()]; key.color.copy(this.key0[0]).lerp(tone.set(c), this.moodK * 0.35); hemi.color.copy(this.key0[1]).lerp(tone.set(c), this.moodK * 0.35); if (!on && !this.moodK) { this.mood = this.back0 = this.key0 = null; this.season(); } }
    this.fall.update(dt, this.fall.at ??= new THREE.Vector3(0, 3.6, 0.5), this.cam, this.cam.userData.h || 600);
  }
  setMood(id) { if (id) { if (this.mood !== id) { if (this.back0) this.arena.own[0].material.color.copy(this.back0); if (this.key0) { this.lights[0].color.copy(this.key0[0]); this.lights[1].color.copy(this.key0[1]); } this.back0 = this.key0 = null; this.mood = id; this.moodK = 0; } this.ebb = false; } else this.ebb = true; }
  // 顔の絵を3Dの姿から撮る。ゲーム中には使わず、tools/faces.mjs が前もって撮って public/faces に置く（先に ready で読んでおく）
  faces(renderer, boy, girl) {
    const out = {}, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
    toonLights(sc).key.position.set(-1.6, 2.6, 5); renderer.setPixelRatio(1); renderer.setSize(192, 192, false);
    const col = { attack: 0xffc9a8, guard: 0xcfcbe2, heal: 0xc4f0d0, cheer: 0xffe9a0 };
    const forms = Object.entries(UNITS).flatMap(([id, u]) => [...(u.evo || []), ...(u.peak ? [1] : [])].map((_, i) => [id, i + 1]));
    const foes = Object.keys(FOES).filter((k) => !UNITS[k] && !FOES[k].of);
    for (const [id, form] of [...Object.keys(UNITS).map((k) => [k, 0]), ...forms, ...foes.map((k) => [k, 0])]) {
      const y0 = new Youkai(id, form), o = y0.obj; sc.background = new THREE.Color(UNITS[id] ? col[UNITS[id].role] : 0xf2b3a4); sc.add(o);
      const [y, d] = LOOK[id]?.face[form] || (id === 'kazenushi' ? [1.12, 2.9] : [0.56, 2.9]);
      cam.position.set(-d * 0.28, y + 0.12, d * 0.96); cam.lookAt(0, y, 0); renderer.render(sc, cam);
      const c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(renderer.domElement, 0, 0, 192, 192); out[faceKey(id, form)] = c.toDataURL();
      sc.remove(o); y0.sleep();
    }
    for (const [k, hero] of [['hero', boy], ['heroine', girl]]) if (hero) {                                                  // 日記えらびに出す主人公の顔
      const o = hero.obj, from = o.parent, at = o.position.clone(), rot = o.rotation.y, vis = o.visible; o.visible = true; sc.add(o); o.position.set(0, 0, 0); o.rotation.y = 0; sc.background = new THREE.Color(0xa9dcf5); cam.position.set(-0.32, 1.32, 1.22); cam.lookAt(0, 1.27, 0); renderer.render(sc, cam);
      const c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(renderer.domElement, 0, 0, 192, 192); out[k] = c.toDataURL(); from.add(o); o.position.copy(at); o.rotation.y = rot; o.visible = vis;
    }
    renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); return out;
  }
}

const NICK = { dango: 'だんご', imo: '焼きいも', niboshi: 'にぼし', ringo: 'りんご飴', bento: 'ごちそう' };      // せまいボタンに のせる短い名前
const lane = (y) => 2.4 + y * 0.45;                        // 前衛3体は、ほぼ横一列に並ぶ

const UP = new THREE.Vector3(0, 1, 0), TITAN = { size: [2.8, 3.3], z: [-5.2, -4.6], tag: [[0.125, 0.52], [0.84, 0.27], [0.875, 0.52], [0.5, 0.555]] };   // 巨大ヌシの大きさと場所。[ふだん, 身をのりだした時]
export class BattleView {
  constructor(stage, faces) {
    this.st = stage; this.root = $('battle'); this.hud = $('bhud'); this.slots = $('slots'); this.ring = $('ring'); this.faces = faces;
    this.cards = []; this.pts = [0, 1].map(() => { const d = el('div', 'pt'); d.hidden = true; $('point').after(d); return d; }); this.bind();
  }
  start(b, s, api) {
    this.st.setArena(api.theme || 'field'); this.letGo();
    this.b = b; this.s = s; this.api = api; this.vis = b.rot; this.off = this.spin = 0; this.held = false; this.lock = null; this.pause = 0; this.over = false; this.time = 0; this.sure = 0; this.play = 0; this.rate = 1; this.hop = -9; this.stop = null; this.bang = null; this.later = []; this.zoom = 0; this.st.fx.clear(); $('cutin').className = ''; this.unask(); $('bag').hidden = $('quiz').hidden = true;
    seNeed([...b.allies.flatMap((a) => (a.empty ? [] : [seKey(a.id, a.form), a.u.peak && seKey(a.id, 1)])), ...b.foes.map((f) => f.look && seKey(f.look.id, f.look.form))]);
    $('play').hidden = true; this.root.hidden = this.hud.hidden = false; document.body.classList.add('fight'); document.body.classList.toggle('pvp', !!b.vs); $('flee').firstElementChild.textContent = b.vs ? 'こうさん' : 'にげる'; this.speed();
    this.slots.replaceChildren(); this.cards = b.allies.map((a) => {
      if (a.empty) { const e = el('div', 'slot none'); this.slots.append(e); return { e }; }
      const e = el('div', 'slot ' + a.u.role), im = el('img'); im.src = this.faces[faceKey(a.id, a.form)]; im.alt = a.u.name; im.draggable = false;
      const kv = el('div', 'kv'); kv.innerHTML = keySvg(a.id, 'ring'); e.style.setProperty('--key', KEYS[a.id].color); e.append(kv); const g = el('i', 'gauge'), h = el('i', 'mini'), u = el('u'); h.append(u); const tag = el('b', 'tag'); const lv = el('span', 'lvb', 'Lv'); lv.append(el('b', '', String(a.lv ?? lvOf(s, a.id)))); e.append(g, im, h, lv, tag, twin(s, a.id)); this.slots.append(e); return { e, g, u, tag, kv };
    });
    $('fronts').replaceChildren(...FRONT.map(() => { const d = el('div', 'fcard'); d.append(el('b'), el('i')); d.lastChild.append(el('u')); d.append(el('small'), el('span', 'lvb'), el('span', 'rk')); return d; }));
    for (const y of this.st.foes) { this.st.scene.remove(y.obj); y.sleep(); }
    const first = b.foes.filter((f) => f.lord === undefined && f.form === undefined), n = first.length; this.gates = []; this.show = null; this.awe = null; $('form').className = $('peak').className = ''; $('bPeak').hidden = true;
    this.st.foes = b.foes.map((f, i) => { const y = new Youkai(f.look?.id ?? f.id, f.look?.form || 0, false); y.plain = true; if (f.f.rust) y.rust(); y.wake(); y.home = new THREE.Vector3(n > 1 && f.i < n ? (i - (n - 1) / 2) * 2.45 : 0, 0, -2.6); if (f.form !== undefined) y.home.set(0, 0, -2.9); if (f.lord !== undefined) { const w = b.foes[f.lord].waves.find((q) => q.who.includes(i)).who, k = w.indexOf(i), hand = f.id === 'wasurete'; y.home.set(w.length > 1 ? (k ? 1 : -1) * (hand ? 1.72 : 1.62) : 1.32, 0, hand ? -1.1 : f.gate ? -1.2 : -1.0); }
      y.size = f.lord !== undefined ? (f.id === 'wasurete' ? 1.15 : (!f.gate ? 1.32 : b.foes[f.lord].waves.find((q) => q.who.includes(i)).who.length > 1 ? 1.5 : 2.15) / (extent(keyOf(f))?.h || 1.4)) : f.id.startsWith('wasure') ? 1.75 : f.f.season ? (f.f.peak ? 3.15 : 2.95) / (extent(keyOf(f))?.h || 2.5) : f.f.rust && f.f.boss ? 2.9 / (extent(keyOf(f))?.h || 1.5) : f.f.titan ? TITAN.size[0] : f.f.boss ? 4.15 : f.f.rage ? 1.38 : f.f.lord ? 2.75 / (extent(keyOf(f))?.h || 1.8) : f.f.guard ? Math.min(2.2, 2.4 / (extent(keyOf(f))?.h || 1.5)) : b.ring ? 1.95 / Math.max(0.9, (extent(keyOf(f))?.h || 1.3) / 1.35) : n > 1 || UNITS[f.id.slice(0, -1)]?.evo ? Math.max(1.5, Math.min(n > 1 ? 2.0 : 2.4, 2.02 / (faceAt(keyOf(f)) || 0.5))) : 2.4; y.obj.position.copy(y.home); y.obj.rotation.y = -y.home.x * 0.12; y.obj.visible = !f.away; y.up = f.away ? 0 : 1; this.st.scene.add(y.obj); if (f.parts) { y.sky(!!f.f.titan); y.home.z = f.f.titan ? TITAN.z[0] : -5; y.obj.position.copy(y.home); } return y; });
    this.partTags(); this.ringView?.close(); this.ringView = b.ring ? new CircleView(this, api.rival || {}) : null;
    this.aimOff();
    this.hud.classList.toggle('big', b.foes.some((f) => f.f.boss || f.f.lord)); $('pals').hidden = true; this.palKey = '';
    $('foecards').replaceChildren(...b.foes.map((f, i) => { const d = el('button', f.f.boss || f.f.lord ? 'foe boss' : 'foe'); const nm = el('b', '', f.name), lv = el('span', 'lvb', 'Lv'); lv.append(el('b', '', f.lv ? String(f.lv) : '？')); nm.append(lv); if (b.grade !== 'usual') nm.append(el('em', `gtag g-${b.grade}`, GRADES[b.grade].name)); d.append(nm, el('i')); d.lastChild.append(el('u')); d.insertAdjacentHTML('beforeend', rankSvg(f.f.rank)); const fav = b.likes(f); if (fav) { const q = el('span', 'fav'); q.innerHTML = FOOD_ART[fav]; q.title = `大好物は ${ITEMS[fav].name}`; d.append(q); } d.onclick = () => { if (this.giving) return; if (b.aim(i)) { sfx('ok'); this.aimOff(); } }; return d; }));
    for (const a of b.allies) if (!a.empty) this.st.seat(a.id); for (const y of Object.values(this.st.allies)) y.obj.visible = false;
    for (const [id, d] of Object.entries(this.st.doors)) { d.stop(); const k = b.allies.findIndex((a) => a.id === id); if (k >= 0 && b.isFront(b.allies[k])) d.start(0.25 + b.slotOf(k) * 0.22, 1.0); }
    this.front = b.allies.map((a) => b.isFront(a));
    for (const y of Object.values(this.st.allies)) { y.down = false; y.fall = 0; }
    for (const a of b.allies) if (!a.empty) { const y = this.st.allies[a.id].setForm(a.form || 0).wake(); y.size = fit(a.id, y.form, a.u.rank); }
    $('warn').className = ''; $('quiz').hidden = $('bag').hidden = true; this.resize(); this.lesson?.close(); this.force = api.lesson ? null : this.force; this.lesson = api.lesson ? new Lesson(this, b, s.partner) : null;
    return new Promise((r) => (this.done = r));
  }
  resize() {
    if (!this.b) return;
    const r = this.root.getBoundingClientRect(), disc = Math.min(r.height / 2 - 7, r.width * 0.422), size = disc * 0.5; this.size = size;
    this.R = disc * 0.675; this.cx = r.width / 2; this.cy = r.height / 2;
    this.root.style.setProperty('--slot', size + 'px'); this.root.style.setProperty('--rr', disc * 2 + 'px'); this.root.style.setProperty('--hub', this.R * 2 - size - 8 + 'px');
  }
  // 対戦: 相手が わざを かまえている間の お知らせ
  foeCast(wn, f) { const z = f.f.waza, n = `${f.name}の「${z.name}」`; if (wn.className !== 'on k-lock') wn.className = 'on k-lock'; if (wn.dataset.n !== n) { wn.dataset.n = n; wn.children[0].textContent = n; } wn.children[1].textContent = ['one', 'all'].includes(z.kind) ? 'きずついた子は、うしろへ！' : '力を あつめている……'; wn.children[2].firstChild.style.width = '100%'; }
  // 戦いの時間を止めるのは、アイテムの画面だけ。わざは、選ぶ間も打つ間も止めない
  halted() { return !this.b || this.b.result || this.pause || this.cine || this.lesson?.halt || !$('bag').hidden || (this.sel && !this.sel.live); }
  busy() { return !this.b || this.b.result || this.cine || this.b.hold || this.b.done || this.pause || !$('quiz').hidden || !$('bag').hidden; }
  // 指でなぞった分だけ回す。半分をこえたら次の枠へ。前衛が からっぽになる所は通りすぎるだけで、止まらない
  drag(n) {
    this.off += n; const k = Math.sign(this.off) * Math.floor(Math.abs(this.off) + 0.45);
    if (k && this.b.reach(k) === k) { this.b.rotate(k); this.off -= k; navigator.vibrate?.(8); }
  }
  // 指をはなす。v=勢い（枠/秒）
  let(v) {
    this.held = false; this.spin = Math.max(-14, Math.min(14, v)); const to = this.off + Math.max(-2.4, Math.min(2.4, v * 0.15)), k = Math.round(to), n = k && !this.b.result ? this.b.reach(k) : 0;
    if (n && Math.abs(to - n) < Math.abs(to)) { this.b.rotate(n); navigator.vibrate?.(8); } this.off = 0;
  }
  // れんしゅうで、いま押す所では ないボタン
  ban(k) { if (!this.lesson?.bans(k)) return false; this.no('いまは、光っている所を 押してみよう'); return true; }
  cheerOn() { sfx('ready'); }
  turn(n) { if (!this.busy() && this.ban('turn')) return; if (this.busy() || (this.sel && !this.sel.live)) return; this.b.rotate(n); }
  bind() {
    // 輪は指にぴったりついて回る。はじくと勢いで進み、近い枠へ すっと収まる。どこからなぞりはじめてもよい
    let id = null, px = 0, py = 0, sx = 0, sy = 0, tap = null, drag = false, swiped = false, trail = [];
    this.letGo = () => { id = null; drag = swiped = false; };        // 戦いのはじめに、前の戦いの指を忘れる
    const step = (e) => {                                       // 指の動きを、輪の回り（枠の数）にかえる。まん中では、上のふちをなぞったことにする
      const r = this.root.getBoundingClientRect(), dx = e.clientX - px, dy = e.clientY - py, m = this.R * 0.55; let x = (px + e.clientX) / 2 - r.left - this.cx, y = (py + e.clientY) / 2 - r.top - this.cy, d = Math.hypot(x, y); px = e.clientX; py = e.clientY;
      if (d < m) { if (d < m * 0.6) { x = 0; y = -m; } else { x *= m / d; y *= m / d; } d = m; } return (x * dy - y * dx) / (d * d) / (Math.PI / 3);
    };
    const end = (e) => {
      if (e.pointerId !== id) return; id = null; if (!drag) { if (tap !== null && e.type === 'pointerup') this.tapUnit(tap); return; }
      const t = performance.now(), l = trail.filter((q) => t - q[0] < 90), v = l.length > 1 ? l.reduce((a, q) => a + q[1], 0) / Math.max(0.03, (t - l[0][0]) / 1000) : 0; this.let(v);
    };
    this.ring.addEventListener('pointerdown', (e) => {
      if (this.busy() || e.target.closest('#ask')) return; if (this.lesson?.bans('turn') && !this.sel) { if (!e.target.closest('button')) this.ban('turn'); return; } if (id !== null && drag) this.let(0);   // あとからふれた指が、輪を受けつぐ
      if (!e.target.closest('button')) e.preventDefault(); id = e.pointerId; drag = swiped = false; trail = [];
      px = sx = e.clientX; py = sy = e.clientY; const k = this.cards.findIndex((c) => c.e.contains(e.target)); tap = k < 0 ? null : k;
    });
    addEventListener('pointermove', (e) => {                       // 指は、輪の外へ出ても追いかける
      if (e.pointerId !== id) return;
      if (this.busy() || (this.sel && !this.sel.live)) { if (drag) this.let(0); id = null; return; }   // 時間を止めている間は、輪も回せない
      if (!drag) { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 7) return; drag = swiped = this.held = true; tap = null; }
      const n = step(e); trail.push([performance.now(), n]); if (trail.length > 24) trail.shift(); this.drag(n);
    });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, end);
    this.ring.addEventListener('click', (e) => { if (swiped) { swiped = false; e.stopPropagation(); e.preventDefault(); } }, true);   // なぞったあとに、下のボタンを押したことにしない
    $('turnL').onclick = () => this.turn(-1); $('turnR').onclick = () => this.turn(1);
    for (const id of ['top', 'battle']) $(id).addEventListener('pointerdown', () => { if (this.cine && this.cine.t > 0.3 && $('quiz').hidden) this.cine.hurry = true; });      // 見せ場は、ふれると早送り
    $('bWaza').onclick = () => { if (this.busy() || this.sel || this.ban('waza')) return; this.pickWaza(); };
    $('bAim').onclick = () => { if (this.busy() || this.sel || this.ban('aim')) return; if (this.aiming) { sfx('back'); return this.aimOff(); } this.aimOn(); };
    $('bSeal').onclick = () => { if (this.busy() || this.sel || this.ban('seal')) return; const b = this.b, a = b.allies.find((x) => b.sealed(x.i)); if (a) return this.unseal(a); const f = b.allies.find((x) => x.curse); this.no(f ? (b.alone ? 'ひとりの時は、しばらくすると とける' : `${f.u.name}を、うしろへ回してから！`) : 'ふういんされた仲間はいない'); };
    $('bItem').onclick = () => { if (this.busy() || this.sel || this.ban('item')) return; if (this.b.vs) return this.no('対戦では、道具は使えない'); this.bag(); };
    $('bFast').onclick = () => { if (!this.b) return; this.s.fast = nextSpeed(this.s); sfx('ok'); this.speed(); this.say(`はやさ×${speedOf(this.s)}`); };
    // 上の画面の敵に、じかにふれてもねらえる
    $('top').addEventListener('click', (e) => {
      if (this.giving && !$('bag').hidden) { const d = e.target.closest('.foe'), r = this.hud.getBoundingClientRect(); let k = d ? [...$('foecards').children].indexOf(d) : -1, best = 100; if (k < 0) for (const { i } of this.mouths()) { const v = this.fspot(i, 0.5).project(this.st.cam), n = Math.hypot(e.clientX - r.left - (v.x + 1) / 2 * r.width, e.clientY - r.top - (1 - v.y) / 2 * r.height); if (n < best) { best = n; k = i; } } if (k >= 0) this.feed(this.giving, k); return; }
      if (this.busy() || this.sel || (this.b.foes.length < 2 && !this.nushi()) || e.target.closest('button')) return; this.touch(e);
    });
    $('flee').onclick = () => { if (this.busy() || this.sel) return; if (this.lesson) return this.no('れんしゅうだから、にげなくて だいじょうぶ！'); if (this.b.vs) { if (this.time < this.sure) { sfx('back'); this.b.end('flee'); } else { this.sure = this.time + 3; this.no('もう一度おすと、こうさんする'); } return; } if (this.b.time < (this.fleeAt || 0)) return this.no('まだ逃げられない'); if (Math.random() < 0.7) this.b.end('flee'); else { this.fleeAt = this.b.time + 5; this.no('まわりこまれた！'); } };
  }
  speed() { const e = $('bFast'); const n = speedOf(this.s); e.lastChild.textContent = `×${n}`; cls(e, 'on', n > 1); cls(e, 'max', n > 2); e.setAttribute('aria-label', `はやさ ${n}倍`); }
  tapUnit(i) {
    if (this.busy()) return; const a = this.b.allies[i];
    if (this.sel) return this.choice(i);
    if (this.lesson && !this.lesson.over) { const k = this.b.can(i) ? 'waza' : this.b.sealed(i) ? 'seal' : null; if (!k) return this.no(`${a.empty ? 'あいている枠' : a.u.name}`, true); if (this.ban(k)) return; }
    if (a.empty) return this.no('あいている枠。心が通った妖が入る', true);
    if (this.b.can(i)) this.quiz(a);
    else if (this.b.ready(i)) this.no(`${a.u.name}は、前に回すとわざを出せる`);
    else if (this.b.sealed(i)) this.unseal(a);
    else if (a.curse) this.no(this.b.alone ? 'ひとりの時は、しばらくすると とける' : `${a.u.name}は、うしろへ回すと かいふうできる`);
    else this.no(a.down ? `${a.u.name}は、たおれている` : `${a.u.name}（${a.u.roleName}）　わざ ${Math.floor(a.gauge)}%`, true);
  }
  twist(i) { const k = this.cards[i].kv; k.classList.remove('twist'); void k.offsetWidth; k.classList.add('twist'); }
  say(t, bad) { const e = $('btext'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = bad ? 'on bad' : 'on'; }
  no(t, quiet) { if (!quiet) sfx('no'); this.say(t); }

  // ---- ねらう。押すと、ねらえる所に しるしが出る。上の画面の、見えている所にふれて えらぶ。戦いは止まらない
  spots() { const b = this.b, f = this.nushi(); return [...(f ? kitOf(f).parts.map((p, k) => ({ k, part: true, off: b.hidden(f, k), at: () => this.st.foes[f.i].part(k), on: b.foe === f && f.part === k })) : []), ...b.foes.map((q, k) => ({ k, off: false, at: () => this.fspot(k, 0.5), on: b.foe === q, dead: q.hp <= 0 || q === f || q.rear })).filter((q) => !q.dead)]; }
  nushi() { return this.b.foes.find((f) => f.parts && f.hp > 0); }           // 部位のある相手
  aimOn() {
    const b = this.b; if (!b.foe) return; if (!this.nushi() && b.foes.filter((f) => f.hp > 0).length < 2) { sfx('ok'); this.say(`相手は、${b.foe.name}だけ！`); return; }
    this.aiming = true; sfx('ok'); this.root.classList.add('aiming'); this.hud.classList.add('aiming'); $('bAim').firstElementChild.textContent = 'やめる'; $('aims').hidden = false; this.aimTick();
  }
  aimOff() { this.aiming = false; this.root.classList.remove('aiming'); this.hud.classList.remove('aiming'); $('bAim').firstElementChild.textContent = 'ねらう'; $('aims').hidden = true; }
  aimTick() {
    if (!this.aiming) return; if ((this.halted() && !this.lesson?.halt) || this.sel || !this.b.foe) return this.aimOff();
    const l = this.spots(), box = $('aims'), r = this.hud.getBoundingClientRect(); while (box.children.length < l.length + 1) box.append(el('i', 'spot')); while (box.children.length > l.length + 1) box.lastChild.remove();
    l.forEach((q, n) => { const e = box.children[n + 1], v = q.at().project(this.st.cam), c = `spot${q.on ? ' on' : ''}${q.off ? ' off' : ''}`; if (e.className !== c) e.className = c; e.style.transform = `translate(${(v.x + 1) / 2 * r.width}px,${(1 - v.y) / 2 * r.height}px)`; });
  }
  // ふれた所の体を調べて、部位（または相手）をえらぶ。体から すこし外れても、近い所をえらぶ
  touch(e) {
    const b = this.b, r = this.hud.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / r.width * 2 - 1, 1 - y / r.height * 2), this.st.cam);
    const hit = this.st.foes.map((f, i) => ({ i, h: b.foes[i].hp > 0 && !b.foes[i].rear ? f.touch(ray) : null })).filter((q) => q.h).sort((p, q) => p.h.d - q.h.d)[0]; let part = !!hit && !!b.foes[hit.i].parts, k = hit ? (part ? hit.h.k : hit.i) : -1;
    if (part) for (const q of this.spots()) if (!q.part) { const v = q.at().project(this.st.cam); if (Math.hypot(x - (v.x + 1) / 2 * r.width, y - (1 - v.y) / 2 * r.height) < 48) { part = false; k = q.k; } }   // ヌシの手前にいる仲間が先
    if (k < 0) { let best = hit ? 1e9 : this.aiming ? 110 : 80; for (const q of this.spots()) { const v = q.at().project(this.st.cam), d = Math.hypot(x - (v.x + 1) / 2 * r.width, y - (1 - v.y) / 2 * r.height); if (d < best) { best = d; k = q.k; part = !!q.part; } } }
    if (k < 0) { if (this.aiming) { const q = $('aims'); sfx('no'); q.classList.remove('miss'); void q.offsetWidth; q.classList.add('miss'); } return; }
    if (part) this.aimPart(k); else if (b.aim(k)) { sfx('ok'); this.say(`${b.foes[k].name}をねらえ！`); this.aimOff(); }
  }

  // ---- ヌシの部位。名前・傷み具合のふだを、羽と頭のそばに出す。ふれると、そこをねらう
  aimPart(k) {
    const b = this.b, f = this.nushi(); if (!f) return false; const q = kitOf(f); if (b.hidden(f, k)) { this.no(kitOf(f).veiled); return false; }
    if (!b.aimPart(k)) return false; this.aimOff(); sfx('ok'); this.say(k === HEAD ? q.aim.head : k === BELLY ? q.aim[b.swollen(f) ? 'hot' : 'cold'] : q.aim.limb(q.parts[k].name)); return true;
  }
  partTags() {
    const f = this.b.foes[0], box = $('parts'); box.hidden = !f.parts; if (!f.parts) return box.replaceChildren();
    box.replaceChildren(...kitOf(f).parts.map((p, k) => { const d = el('button', 'ptag'); d.append(el('b', '', p.name), el('small')); d.onclick = () => { if (!this.busy() && !this.sel) this.aimPart(k); }; return d; }), el('div', 'aimpt'));
    box.lastChild.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 14V4h10M26 4h10v10M36 26v10H26M14 36H4V26"/><circle cx="20" cy="20" r="4"/></svg>';
  }
  partTick(f, y, dt) {
    const b = this.b, q = y.air, tg = kitOf(f).tag, r = this.hud.getBoundingClientRect(), go = (v, to, s) => v + (to - v) * Math.min(1, dt * s), low = f.stun > 0 && b.wings(f) === 2, v = new THREE.Vector3();
    q.lift = go(q.lift, low || f.hp <= 0 ? 0 : 1, low ? 7 : 2.4); q.fold = go(q.fold, f.veil > 0 ? 1 : 0, 6); if (q.giant) this.loom(f, y, dt, go); else y.obj.position.y = q.lift * 1.15;
    f.parts.forEach((p, k) => {
      const e = $('parts').children[k], hot = (k === BELLY && b.swollen(f)) || f.stuck?.k === k, hid = b.hidden(f, k), rate = p.hp / p.max, st = p.broken > 0 ? 'broken' : hid ? 'hid' : hot ? 'hot' : k !== BELLY && rate < 0.5 ? 'weak' : '', t = q.tint[k]; q.hurt[k] = go(q.hurt[k], p.broken > 0 ? 1 : 0, 6);
      if (k === BELLY) { const c = 0.5 + 0.5 * Math.sin(this.time * 8), m = q.belly, to = p.broken > 0 ? [0.62, 0.42, 0.86] : hot ? [1.3, 0.42 + 0.2 * c, 0.30 + 0.16 * c] : [1, 1, 1]; m.setRGB(go(m.r, to[0], 9), go(m.g, to[1], 9), go(m.b, to[2], 9)); } else if (p.broken > 0) t.set(0.62, 0.30, 0.86, go(t.w, 0.72, 6)); else { const c = 0.5 + 0.5 * Math.sin(this.time * 6); t.set(1.35, 0.30, 0.18, go(t.w, rate < 0.5 ? 0.42 + 0.22 * c : (1 - rate) * 0.5, 8)); }   // 弱るほど赤く、傷つくと紫に
      const on = b.foe === f && f.part === k, c = `ptag p${k} ${st}${on ? ' on' : ''}`; if (e.className !== c) e.className = c;
      const s = st === 'broken' ? (k === HEAD ? tg.dazed : k === BELLY ? tg.torn : tg.hurt) : f.stuck?.k === k ? tg.stuck : hid ? 'かくれた' : st === 'weak' ? 'よわってる' : hot ? 'いまだ！' : k === HEAD ? tg.head : k === BELLY ? tg.belly : tg.limb; if (e.children[1].textContent !== s) e.children[1].textContent = s;
      const x = r.width * (q.giant ? TITAN.tag[k][0] : [0.125, 0.375, 0.875, 0.625][k]), h = r.height * (q.giant ? TITAN.tag[k][1] : 0.655); e.style.transform = `translate(${x}px,${h}px) translate(-50%,-50%)`;
    });
    y.part(f.part, v).project(this.st.cam); $('parts').lastChild.style.transform = `translate(${(v.x + 1) / 2 * r.width}px,${(1 - v.y) / 2 * r.height}px) translate(-50%,-50%)`;
    $('parts').lastChild.hidden = b.foe !== f; cls($('parts'), 'kin', b.kin(f).length > 0); $('parts').hidden = f.hp <= 0;
  }

  // 巨大ヌシのかまえを、戦いの進みに合わせる。大技の前は手をふり上げ、受けとめられた手は地面にめりこむ
  loom(f, y, dt, go) {
    const q = y.air, w = f.wind, to = [0, 0, 0]; if (w && w.t > BANG) { const k = Math.min(1, (w.max - w.t) / 0.9); if (w.kind === 'press') to[w.hand] = k; else if (w.kind === 'sweep') to[w.hand] = -k; }
    for (const k of [0, 2]) { q.raise[k] = go(q.raise[k], to[k], 5); q.sunk[k] = go(q.sunk[k], f.stuck?.k === k && !y.mo ? 1 : 0, 7); } q.open = go(q.open, w?.kind === 'inhale' ? 1 : w?.kind === 'still' ? 0.5 : 0, 5);
    q.near = go(q.near || 0, f.risen ? 1 : 0, 1.6); const n = q.near, e = n * n * (3 - 2 * n), [a, b] = TITAN.size; y.home.z = TITAN.z[0] + (TITAN.z[1] - TITAN.z[0]) * e; y.size = a + (b - a) * e; y.obj.position.set(y.home.x, 0, y.home.z);
    if (w?.kind === 'inhale') this.st.fx.suck?.(y.part(BELLY), dt); else if (w?.kind === 'press') this.st.fx.charge(f.id, y.part(w.hand), dt * 0.6, 1.2);
  }

  // 食べものをあげる相手をえらぶ。敵1体ごとに大きなカード。上の画面の敵に、じかにふれてもよい
  mouths() { return this.b.foes.map((f, i) => ({ f, i })).filter(({ f }) => f.hp > 0 && !f.away && !f.rear).sort((p, q) => this.st.foes[p.i].home.x - this.st.foes[q.i].home.x); }
  place(i) { const l = this.mouths().filter(({ f }) => !f.f.boss && !f.f.lord); return l.length < 2 || !l.some((q) => q.i === i) ? '' : i === l[0].i ? '左の ' : i === l.at(-1).i ? '右の ' : 'まん中の '; }
  // 上の段で食べものを、下の段で相手をえらぶ。食べものをかえると、相手のカードも すぐかわる
  give(id) {
    const g = $('bag'), h = el('div', 'head'), c = el('button', '', 'もどる'), l = el('div', 'mouths'), tray = el('div', 'tray'), b = this.b, who = this.mouths(), have = (k) => this.s.items[k] || 0; this.givenAt = performance.now(); g.classList.add('giving');
    c.onclick = () => { sfx('back'); this.bag(); }; h.append(el('h2', '', 'なにを だれに あげる？'), c); tray.setAttribute('role', 'radiogroup'); tray.setAttribute('aria-label', 'あげる食べもの');
    const foods = Object.keys(ITEMS).filter(isFood).map((k) => {
      const e = el('button', 'fd'), fans = who.filter(({ f }) => b.eats(f) && b.loves(f, k)); e.dataset.food = k; e.setAttribute('role', 'radio'); e.innerHTML = FOOD_ART[k]; e.append(el('b', '', NICK[k]), el('i', '', have(k) ? `×${have(k)}` : 'なし')); e.setAttribute('aria-label', `${ITEMS[k].name} ${have(k)}こ`);
      if (fans.length) { const q = el('span', 'fans'); q.innerHTML = HEART; for (const n of new Set(fans.map(({ f }) => f.id))) { const im = el('img'); im.src = this.faces[modelKey(n)]; im.alt = `${FOES[n].name}の だいこうぶつ`; q.append(im); } e.append(q); }
      e.disabled = !have(k); e.onclick = () => { if (this.giving === k) return; sfx('turn', 1); choose(k); }; tray.append(e); return e;
    });
    const choose = (k) => {
      this.giving = k; for (const e of foods) { const on = e.dataset.food === k; cls(e, 'on', on); e.setAttribute('aria-checked', String(on)); }
      l.replaceChildren(...who.map(({ f, i }) => {
        const fav = b.likes(f), can = b.eats(f), hit = can && fav === k, d = el('button', `mouth${hit ? ' love' : ''}`), im = el('img'), t = el('div', 'mt'), s = el('small'); im.src = this.faces[keyOf(f)]; im.alt = ''; d.dataset.foe = i; t.append(el('b', '', this.place(i) + f.name));
        if (can && fav) { const q = el('span', 'likes'); q.innerHTML = `${HEART}<u>好物</u>${FOOD_ART[fav]}`; q.append(NICK[fav]); q.setAttribute('aria-label', `だいこうぶつは ${ITEMS[fav].name}`); t.append(q); } else { s.textContent = f.love ? 'もう おなかいっぱい' : '食べものには 見むきもしない'; t.append(s); }
        d.append(im, t); if (can) d.append(el('em', '', hit ? 'あげる！' : 'あげる'));
        d.disabled = !can; d.onclick = () => this.feed(this.giving, i); return d;
      }));
    };
    choose(id); g.replaceChildren(h, tray, l); g.hidden = false; sfx('ok'); this.say('あげる相手に ふれよう');
  }
  feed(id, i) {
    if (!this.giving || performance.now() - this.givenAt < 260) return; const b = this.b, f = b.foes[i];        // ひらいた直後の、いきおいあまった2回めの指は数えない
    if (!b.eats(f)) return this.no(f.love ? `${f.name}は、もうおなかいっぱい` : `${f.name}は、見むきもしない`);
    if (!(this.s.items[id] > 0)) return this.no('その食べものは、もう ない'); $('bag').hidden = true; this.giving = null; if (b.feed(id, f)) this.api.spend(id);
  }
  toss(i, food) {
    const e = el('div', 'food'), r = this.hud.getBoundingClientRect(), v = this.fspot(i, 0.55).project(this.st.cam), x = (v.x + 1) / 2 * r.width, y = (1 - v.y) / 2 * r.height; e.innerHTML = FOOD_ART[food]; this.hud.append(e);
    e.animate([{ transform: `translate(${r.width / 2}px,${r.height}px) scale(.7)` }, { transform: `translate(${(x + r.width / 2) / 2}px,${y - 60}px) scale(1.25) rotate(200deg)`, offset: 0.55 }, { transform: `translate(${x}px,${y}px) scale(.55) rotate(360deg)` }], { duration: 520, easing: 'ease-out' }).onfinish = () => e.remove();
  }

  bag() {
    this.giving = null; $('bag').classList.remove('giving'); const love = (k) => this.mouths().filter(({ f }) => this.b.eats(f) && this.b.loves(f, k));
    const g = $('bag'), l = el('div', 'list'), ids = Object.keys(this.s.items).filter((k) => ITEMS[k]?.kind === 'use' || (ITEMS[k]?.kind === 'awake' && this.peaker(k)) || isFood(k)).sort((a, b) => !!love(b).length - !!love(a).length || isFood(a) - isFood(b) || Object.keys(ITEMS).indexOf(a) - Object.keys(ITEMS).indexOf(b)), close = () => { g.hidden = true; };
    const h = el('div', 'head'), c = el('button', '', 'とじる'); c.onclick = () => { sfx('back'); close(); }; h.append(el('h2', '', 'アイテム'), c);
    for (const id of ids) {
      const r = el('div', 'row'), t = el('div', '', `${ITEMS[id].name} ×${this.s.items[id]}`), g = el('div', 'acts'), add = (n, f) => { const b = el('button', '', n); b.disabled = this.b.cool.item > 0; b.onclick = f; g.append(b); };
      const fans = love(id); if (ITEMS[id].heal) t.append(el('small', '', `${ITEMS[id].all ? 'みんな' : '仲間'}のHPを${healText(id)}かいふく${ITEMS[id].wait ? `（つぎまで${ITEMS[id].wait}秒）` : ''}`));
      if (fans.length) { const q = el('small', 'fans'); q.innerHTML = HEART; for (const k of new Set(fans.map(({ f }) => f.id))) { const im = el('img'); im.src = this.faces[modelKey(k)]; im.alt = FOES[k].name; q.append(im); } q.append('だいこうぶつ！'); t.append(q); r.classList.add('love'); } else if (isFood(id) && !ITEMS[id].heal) t.append(el('small', '', '敵にあげる食べもの'));
      if (ITEMS[id].kind === 'awake') { const a = this.peaker(id); t.replaceChildren(ITEMS[id].name, el('small', '', a.peaked ? 'この戦いでは、もう使った' : !this.b.isFront(a) ? `${a.u.name}を前に回すと使える` : `${a.u.name}が「${a.u.peak?.word}」の姿になる（なくならない）`)); add(id === 'andon' ? 'ともす' : 'ならす', () => { $('bag').hidden = true; this.awaken(a); }); g.lastChild.disabled = !this.b.canPeak(a.i); }
      if (ITEMS[id].heal) add('つかう', () => (ITEMS[id].all ? this.pour(id) : this.pickItem(id))); if (!isFood(id) && ITEM_ART[id]) { r.classList.add('foodrow'); r.insertAdjacentHTML('afterbegin', ITEM_ART[id]); } if (isFood(id)) { r.classList.add('foodrow'); r.insertAdjacentHTML('afterbegin', FOOD_ART[id]); add('あげる', () => this.give(id)); const e = g.lastChild; e.className = 'gv'; e.disabled = !this.mouths().some(({ f }) => this.b.eats(f)); }
      r.append(t, g); l.append(r);
    }
    if (!ids.length) l.append(el('div', 'card', '使える道具がない。里の道具屋で買える。'));
    if (this.b.cool.item > 0) l.prepend(el('div', 'card', `つぎの道具まで あと${Math.ceil(this.b.cool.item)}秒`));
    sfx('ok'); g.replaceChildren(h, l); g.hidden = false;
  }

  // 季節の品で、特別な姿に目ざめる
  peaker(id) { return this.b.allies.find((a) => !a.empty && kind(a.id) === ITEMS[id].for && !a.peaked); }
  awaken(a) { if (this.busy() || this.awe || !this.b.awake(a.i)) return; sfx('ready'); }
  peakTick(dt) {
    const b = this.b, st = this.st, w = $('bPeak'), a = !this.awe && !this.sel && !this.over ? b.allies.find((q) => b.canPeak(q.i) && this.s.items[q.u.peak.by]) : null, key = a ? a.id : ''; if (w.hidden !== !a) w.hidden = !a;
    if (w.dataset.id !== key) { w.dataset.id = key; if (a) { w.innerHTML = ITEM_ART[a.u.peak.by] + `<b>${a.u.peak.word}</b>`; w.className = PEAK[a.id][0]; w.setAttribute('aria-label', `${a.u.name}を「${a.u.peak.word}」の姿にする`); w.onclick = () => { const q = b.allies.find((x) => x.id === a.id); this.awaken(q); }; } }
    st.moodTick(dt); const q = this.awe; if (!q) return; const was = q.t; q.t += dt; const at = (t) => was < t && q.t >= t, y = this.body(q.i), p = this.spot(q.i, 0.7); for (const c of $('peak').getAnimations({ subtree: true })) { c.pause(); c.currentTime = Math.min(2890, q.t * 1000); }
    if (q.t < 1.0) { st.fx.charge(q.id, p, dt * 2.4, 1.5); st.kick = Math.max(st.kick, q.t * 0.7); }
    if (at(1.0)) { y.setForm(1); y.size = fit(q.id, 1, 'SS') * 1.12; st.setMood(kind(q.id)); sfx('smash'); st.kick = 2.4; navigator.vibrate?.(50); y.cheer(); st.fx.impact(q.id, p, true); for (const [r, s] of [[2.6, 0.5], [4.4, 0.8]]) st.fx.ring(new THREE.Vector3(p.x, 0.06, p.z), PEAK[q.id][1], r, true, s); this.reface(q.i); }
    if (at(1.35)) y.cheer(); if (q.t > 2.9) { this.awe = null; $('peak').className = ''; this.say(q.say); }
  }
  reface(i) { const a = this.b.allies[i], im = this.cards[i].e.querySelector('img'); im.src = this.faces[faceKey(a.id, a.form)]; cls(this.cards[i].e, 'peak', a.peak > 0); for (const d of $('fronts').children) if (d.dataset.n === a.id) d.dataset.n = ''; }
  // 輪の枠にふれて、1体を選ぶ。選べるのは前の3体。選べない子は灰色にして、理由を枠に出す
  // live=選んでいる間も戦いが進む（輪も回せる）。道具を選ぶ間だけは、これまで通り止まる
  ask(title, hint, back, info, live) {
    const box = $('ask'), x = $('askx'); $('askt').textContent = title; x.textContent = back ? 'もどる' : 'やめる'; box.hidden = false; this.root.classList.add('asking');
    x.onclick = () => { sfx('back'); this.unask(); if (back) back(); };
    this.sel = { info, live }; $('bag').hidden = true; sfx('ok'); this.say(hint);
  }
  unask() { this.sel = null; $('ask').hidden = true; this.root.classList.remove('asking'); for (const c of this.cards) { c.e.removeAttribute('aria-disabled'); cls(c.e, 'can', false); cls(c.e, 'cannot', false); } }
  choice(i) {
    const a = this.b.allies[i]; if (a.empty) return; const q = this.sel.info(a);
    if (!q.on) return this.no(`${a.u.name}：${q.long || q.tag}`);
    this.unask(); q.go();
  }
  pickWaza() {
    const b = this.b, rear = b.allies.find((a) => b.ready(a.i) && !b.isFront(a)), any = b.front.some((a) => b.can(a.i));
    this.ask('だれの\nわざ？', any ? '光っている仲間にふれよう' : rear ? `${rear.u.name}を前に回すと使える` : '光がたまると使える', null, (a) => ({
      on: b.can(a.i), name: a.u.waza.name,
      tag: a.down ? 'ダウン' : a.curse ? 'ふういん' : !b.isFront(a) ? (b.ready(a.i) ? '前へ！' : 'うしろ') : b.can(a.i) ? 'わざOK!' : `あと${Math.ceil(100 - a.gauge)}%`,
      long: a.down ? 'たおれている' : a.curse ? 'かいふうすると使える' : !b.isFront(a) ? '前に回すと使える' : `わざの光が、あと${Math.ceil(100 - a.gauge)}%`, go: () => this.quiz(a),
    }), true);
  }
  // みんなに効く薬
  pour(id) { const b = this.b, hurt = b.allies.filter((a) => !a.empty && !a.down && a.hp < a.max); if (!b.tea(ITEMS[id].heal, ITEMS[id].wait)) { this.no('みんな元気'); return; } $('bag').hidden = true; this.api.spend(id); this.say(`みんなに${ITEMS[id].name}を ふるまった！`); for (const a of hurt) this.act(a.i, 'cheer'); }
  // 回復の道具を、だれに使うか。6体ぜんぶから えらべる（選んでいる間は、戦いが止まる）
  pickItem(id) {
    const b = this.b, v = ITEMS[id].heal, g = $('bag'), all = b.allies.filter((a) => !a.empty).sort((p, q) => b.isFront(q) - b.isFront(p)); sfx('ok');
    g.replaceChildren(whom(all.map((a) => ({ key: a.i, face: this.faces[faceKey(a.id, a.form)], name: a.u.name, hp: a.hp, max: a.max, gain: Math.min(v, a.max - a.hp), tag: a.down ? 'ダウン' : a.hp >= a.max ? 'まんたん' : '' })), {
      art: ITEM_ART[id] || FOOD_ART[id], title: `${ITEMS[id].name} ×${this.s.items[id]}`, sub: all.some((a) => !a.down && a.hp < a.max) ? 'だれに 使う？' : 'みんな元気', back: () => this.bag(),
      tap: (i) => { const a = b.allies[i]; if (!b.item(i, v, ITEMS[id].wait)) return; g.hidden = true; this.api.spend(id); this.say(`${a.u.name}に${ITEMS[id].name}を使った！`); this.act(i, 'cheer'); } }));
  }

  // 必殺技の短い遊び。操作は毎回かわる（acts.js）
  async quiz(a) {
    const b = this.b; if (!b.begin(a.i)) return; this.caster = a.i; const cut = new Promise((r) => { this.stop = r; });   // cut=打つ前に中断
    const q = $('quiz'), w = a.u.waza, kind = this.lastW = this.force?.waza || pick(WAZA_ACTS, this.lastW), box = el('button', 'pad ' + kind); q.hidden = false; sfx('ready'); if (!b.vs && !b.co) { const y = this.body(a.i); setTimeout(() => this.st.waza.ready(y.name, y.form, w.kind), 60); }
    const im = el('img'); im.src = this.faces[faceKey(a.id, a.form)]; im.alt = ''; const top = el('div', 'qhead'); top.append(im, el('b', '', w.name), el('span', '', HINTS.waza[kind]));
    const left = el('i', 'left'); left.append(el('u')); q.replaceChildren(top, box); if (!['time'].includes(kind)) q.append(left); let score = 0, halt; const t0 = this.play;
    await Promise.race([cut, new Promise((r) => { halt = act(kind, box, { clock: () => { const t = this.b === b ? this.play : 1e9; left.firstChild.style.width = Math.max(0, 1 - (t - t0) / limitOf(kind)) * 100 + '%'; return t; }, art: `<img src="${im.src}" alt="">`, sfx, done: (s) => { score = s; r(); } }); })]); halt(); left.remove();
    const fail = () => this.b !== b || !b.casting(a.i);
    if (!fail()) {
      const key = this.seOf(a.i); this.cutin(a, w.name, seHas(key)); this.aimAt(a.i); if (b.vs || b.co) { this.body(a.i).waza(); sePlay(key, CUE.bang - BANG); } else this.stage(a); const hit = new Promise((r) => { this.bang = r; });   // 動きは、出来を見せている間に始まり、決まる瞬間に効き目が出る
      box.classList.add('end'); box.append(el('strong', '', score > 0.92 ? 'さいこう！' : score > 0.6 ? 'いいぞ！' : 'もうすこし')); await Promise.race([cut, wait(420)]); q.hidden = true; await Promise.race([cut, hit]); this.bang = null;
    }
    q.hidden = true; this.stop = null; if (this.b !== b) return;
    if (fail()) { seCut(); if (!b.result) this.no(`${a.u.name}がたおれて、わざが出せなかった`); } else b.waza(a.i, score);
  }

  // 見せ場。戦いを止め、カメラが よって、わざの動きを しっかり見せる（ふたりで遊ぶ時は、相手を待たせないので 止めない）
  seOf(i) { const y = this.body(i); return seKey(y.name, y.form); }      // 技の音の名前（きわみの姿は その姿の音）
  stage(a) { const y = this.body(a.i); sePlay(this.seOf(a.i), 0, showRate(speedOf(this.s), false)); const big = !!this.b.foe?.f.titan; y.show(a.u.waza.kind, big ? 0.3 : 1); this.cine = { i: a.i, y, big, help: !['one', 'all'].includes(a.u.waza.kind), side: y.obj.position.x > 0.3 ? 1 : -1, hurry: false, t: 0 }; document.body.classList.add('wazaon'); $('btext').className = ''; this.letGo(); this.let(0); for (const e of this.hud.querySelectorAll('.num')) e.remove(); this.st.waza.show(y.name, y.form, a.u.waza.kind); this.lens = 1; this.eyeAt = null; const s = el('small', '', effectOf(a.u.waza)); $('cutin').querySelector('small')?.remove(); $('cutin').append(s); }
  // 当たる少し前に、戦闘画面へ もどる。ここから終わりまでも戦いは止まったまま（だれに・どれだけ入ったかを、体力と いっしょに見せる）
  comeBack(q) {
    if (q.back) return; q.back = true; this.lens = 0; this.eyeAt = null; this.zoom = 0; this.st.waza.hide(); for (const y of this.st.foes) if (y.body) y.body.visible = true; document.body.classList.remove('wazaon'); $('cutin').className = '';
    const f = el('i', 'wflash'); f.onanimationend = () => f.remove(); this.hud.append(f); setTimeout(() => f.remove(), 600);
  }
  unstage() { if (!this.cine) return; seCut(); this.comeBack(this.cine); this.cine = null; this.lens = 0; this.eyeAt = null; this.st.waza.hide(); for (const y of this.st.foes) if (y.body) y.body.visible = true; document.body.classList.remove('wazaon'); }
  // カメラ。構えは 正面から近く → 動きは ななめ → 決めわざに入ったら、ふだんの戦闘画面へ（comeBack）
  film(dt) {
    const q = this.cine?.back ? null : this.cine, cam = this.st.cam; this.lens = (this.lens || 0) + ((q ? 1 : 0) - (this.lens || 0)) * Math.min(1, dt * (q ? 9 : 6)); if (!q && this.lens < 0.004) { this.lens = 0; this.eyeAt = null; return; }
    if (q) {
      const o = q.y.obj.position, sz = q.y.size || 1, h = (q.y.tall || 1) * sz, B = q.y.body.position, c = q.y.obj.rotation.y, bx = o.x + (Math.cos(c) * B.x + Math.sin(c) * B.z) * sz, bz = o.z + (Math.cos(c) * B.z - Math.sin(c) * B.x) * sz, by = B.y * sz, t = q.y.mo ? q.y.mo.t : 9, f = this.b.foes.indexOf(this.b.foe), g = this.st.foes[Math.max(0, f)], eye = new THREE.Vector3(), at = new THREE.Vector3();
      if (t < CUE.move) { eye.set(bx + q.side * 0.5, 0.30 + h * 0.10, bz + 2.3 + h * 1.5); at.set(bx, h * 0.66 + by * 0.6, bz); }
      else if (q.help) { eye.set(bx * 0.9 + q.side * 0.4, 0.34 + h * 0.12, bz + 2.9 + h * 1.5); at.set(bx, h * 0.66 + by * 0.7, bz); }
      else { const k = 0.12, z = t < CUE.last ? 3.1 : 2.7; eye.set(bx * 0.75 + q.side * (1.5 + h * 0.4), 0.34 + h * 0.16, bz + z); at.set(bx, h * 0.62 + by * 0.62, bz).lerp(new THREE.Vector3(g?.home.x || 0, 0.95, g?.home.z ?? -2.6), k); }
      if (!this.eyeAt) { this.eyeAt = eye; this.lookTo = at; } else { const e = Math.min(1, dt * (t < CUE.last ? 7 : 9)); this.eyeAt.lerp(eye, e); this.lookTo.lerp(at, e); }
    }
    const e = this.lens * this.lens * (3 - 2 * this.lens), dir = new THREE.Vector3(); cam.getWorldDirection(dir); const far = cam.position.length(), from = dir.multiplyScalar(far).add(cam.position); cam.position.lerp(this.eyeAt, e); const k = this.st.kick * 0.05; cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; cam.lookAt(from.lerp(this.lookTo, e)); if (q) { const o = q.y.obj.position; cam.updateMatrixWorld(); this.st.waza.update(q.y.mo ? q.y.mo.t : CUE.bang + 1, CUE, o.x, o.z); }
  }
  // 専用の景色には、わざを出す子だけを うつす。相手は、戦闘画面へ もどってから
  hideFoes() { for (const y of this.st.foes) if (y.body) y.body.visible = false; }
  // 見せ場の間の できごと。ふみきりの土けむり・風を切る音
  cineTick(dt) {
    const q = this.cine; if (!q) return dt; if (!q.y.mo || q.y.mo.kind !== 'waza' || this.over) { this.unstage(); return dt; } const r = dt * showRate(speedOf(this.s), q.hurry && !q.back) * (q.y.mo.t > CUE.bang && q.y.mo.t < CUE.bang + 0.07 ? 0.3 : 1), was = q.t, on = (t) => was < t && q.t >= t; q.t = q.y.mo.t + r; seFollow(q.t, showRate(speedOf(this.s), q.hurry && !q.back)); if (q.t >= CUE.back) this.comeBack(q); else this.hideFoes();
    const ring = (w, c) => { const o = q.y.obj.position; this.st.fx.ring(new THREE.Vector3(o.x, 0.06, o.z), c, w, true, 0.45); }; if (on(0.36)) { ring(1.1, 0xffffff); this.st.kick = Math.max(this.st.kick, 0.35); } if (on(CUE.move + 0.15)) { if (!seBusy()) sfx('dodge'); ring(1.5, 0xffe2b0); } if (on(CUE.last)) { if (!seBusy()) sfx('ready'); ring(1.3, 0xffffff); } return r;
  }

  // かいふう。その子の約束の鍵を、指でぐるりと回す。右・左・右と3つの錠をはずすと、ふういんがとける。その間も戦いは進む
  unseal(a) {
    const kind = this.lastS = this.force?.seal || pick(SEAL_ACTS, this.lastS); if (kind !== 'turn') return this.unsealBy(a, kind);
    const b = this.b, q = $('quiz'), top = el('div', 'qhead seal'), im = el('img'), pad = el('div', 'pad seal'), dial = el('div', 'dial'), key = el('div', 'kk'), pins = el('div', 'pins'), say = el('em'), x = el('button', '', 'やめる');
    im.src = this.faces[faceKey(a.id, a.form)]; im.alt = ''; top.append(im, el('b', '', 'かいふう'), el('span', '', `${a.u.name}の鍵を回せ！`), x); key.innerHTML = keySvg(a.id);
    dial.innerHTML = '<svg class="way" viewBox="0 0 200 200" aria-hidden="true"><path d="M100 14A86 86 0 0 1 186 100"/><path class="h" d="M170 92h32l-16 24z"/><path d="M100 186A86 86 0 0 1 14 100"/><path class="h" d="M30 108H-2l16-24z"/></svg>'; dial.append(key); pins.append(el('i'), el('i'), el('i')); pad.append(pins, dial, say); q.replaceChildren(top, pad); q.hidden = false; sfx('ready');
    const L = this.lock = { b, a, n: 0, turn: 0, p: 0 }; let id = null, px = 0, py = 0;
    const face = () => { const d = L.n % 2 ? -1 : 1; pad.dataset.way = d > 0 ? 'r' : 'l'; say.textContent = d > 0 ? '右へ回せ！' : '左へ回せ！'; [...pins.children].forEach((e, i) => cls(e, 'on', i < L.n)); }, draw = () => { key.style.transform = `rotate(${L.turn}rad)`; dial.style.setProperty('--p', (L.n % 2 ? -1 : 1) * L.p * 360 + 'deg'); dial.style.setProperty('--q', L.p * 360 + 'deg'); };
    x.onclick = () => { sfx('back'); this.shut(); };
    pad.onpointerdown = (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; px = e.clientX; py = e.clientY; try { pad.setPointerCapture(id); } catch { /* 試験用の指 */ } };
    pad.onpointerup = pad.onpointercancel = (e) => { if (e.pointerId === id) id = null; };
    pad.onpointermove = (e) => {
      if (e.pointerId !== id || this.lock !== L || L.n > 2) return; const r = dial.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, m = r.width * 0.2, dx = e.clientX - px, dy = e.clientY - py; let X = (px + e.clientX) / 2 - cx, Y = (py + e.clientY) / 2 - cy, d = Math.max(1, Math.hypot(X, Y)); px = e.clientX; py = e.clientY;
      if (d < m) { X *= m / d; Y *= m / d; d = m; } const t = (X * dy - Y * dx) / (d * d), way = L.n % 2 ? -1 : 1, was = L.p; L.p = Math.max(0, L.p + t * way / 5.2); if (L.p || was) L.turn += t;   // ひとつの錠は、およそ300度
      if (Math.floor(L.p * 6) > Math.floor(was * 6)) sfx('tick', Math.floor(L.p * 6));
      if (L.p >= 1) { L.n++; L.p = 0; sfx('door'); navigator.vibrate?.(16); pad.classList.remove('clack'); void pad.offsetWidth; pad.classList.add('clack'); if (L.n > 2) { [...pins.children].forEach((e) => cls(e, 'on', true)); draw(); pad.classList.add('end'); pad.append(el('strong', '', 'かいふう！')); b.unseal(a.i); L.done = true; wait(420).then(() => { if (this.lock === L) this.shut(); }); return; } face(); }
      draw();
    };
    face(); draw();
  }
  // 鍵を回すほかの、かいふう。なぞる・こする・押す・はがす。3つの錠は、進むごとに はずれる
  unsealBy(a, kind) {
    const b = this.b, q = $('quiz'), top = el('div', 'qhead seal'), im = el('img'), box = el('div', 'pad seal free ' + kind), pins = el('div', 'pins'), pad = el('div', 'field'), x = el('button', '', 'やめる'), L = this.lock = { b, a, n: 0, p: 0 };
    im.src = this.faces[faceKey(a.id, a.form)]; im.alt = ''; top.append(im, el('b', '', `かいふう（${a.u.name}）`), el('span', '', HINTS.seal[kind]), x); pins.append(el('i'), el('i'), el('i')); box.append(pins, pad); q.replaceChildren(top, box); q.hidden = false; sfx('ready'); x.onclick = () => { sfx('back'); this.shut(); };
    L.halt = act(kind, pad, { seal: true, art: keySvg(a.id), clock: () => this.play, sfx, step: (p) => { L.p = p; const n = Math.min(3, Math.floor(p * 3 + 0.001)); if (n > L.n) { L.n = n; navigator.vibrate?.(16); } [...pins.children].forEach((e, i) => cls(e, 'on', i < L.n)); }, done: () => {
      if (this.lock !== L || !b.sealed(a.i)) return; [...pins.children].forEach((e) => cls(e, 'on', true)); box.classList.add('end'); box.append(el('strong', '', 'かいふう！')); sfx('door'); b.unseal(a.i); L.done = true; wait(420).then(() => { if (this.lock === L) this.shut(); });
    } });
  }
  shut() { this.lock?.halt?.(); this.lock = null; $('quiz').hidden = true; }
  // 回している間に、前へ回された・たおれた・戦いが終わった
  lockTick() { const L = this.lock; if (L.done) return; if (L.b !== this.b || this.b.result) return this.shut(); if (!this.b.sealed(L.a.i)) { this.shut(); this.no(L.a.down ? `${L.a.u.name}がたおれて、かいふうできなかった` : `${L.a.u.name}が前へ出て、かいふうできなかった`); } }

  // 必殺技の名のり。顔と技の名が、画面を横ぎる
  cutin(a, name, quiet) { const e = $('cutin'), im = el('img'); im.src = this.faces[faceKey(a.id, a.form)]; im.alt = ''; e.replaceChildren(im, el('b', '', name)); e.style.setProperty('--key', KEYS[a.id].color); e.className = ''; void e.offsetWidth; e.className = 'on'; if (!quiet) sfx('ready'); }
  // 妖から見た、相手の場所
  aimAt(i, f = this.b.foe) { const y = this.body(i), k = Math.max(0, this.b.foes.indexOf(f)), g = this.st.foes[k]; if (g) this.point(y, g.home.x, g.home.z + 1.05); }
  point(y, x, z) { const o = y.obj; y.goal.set(x - o.position.x, 0, z - o.position.z).applyAxisAngle(UP, -o.rotation.y).divideScalar(Math.max(0.2, y.size || 1)); }
  // 当たる瞬間に合わせて、少しあとに出す
  soon(f, sec = HIT) { this.later.push({ t: this.time + sec, f }); }
  float(p, text, c) {
    const v = p.clone().project(this.st.cam), r = this.hud.getBoundingClientRect(), e = el('span', 'num ' + c, text), big = c.includes('waza'), side = big ? 14 + String(text).length * 19 : 30;      // 大きな数字は、端で切れないように 内がわへ
    e.style.left = Math.min(r.width - side, Math.max(side, (v.x + 1) / 2 * r.width + (big ? 0 : Math.random() - 0.5) * 34)) + 'px'; e.style.top = Math.min(r.height - (big ? 150 : r.height * 0.28), Math.max(60, (1 - v.y) / 2 * r.height)) + 'px';
    this.hud.append(e); setTimeout(() => e.remove(), big ? 1700 : 900); if (big) this.spread();
  }
  // 技の数字が いくつも出る時: 3つからは小さくし、重なるものは 上へずらす
  spread() {
    const L = [...this.hud.querySelectorAll('.num.waza')], many = L.length > 2; for (const e of L) e.classList.toggle('many', many); const done = [];
    for (const e of L) { const x = parseFloat(e.style.left), w = e.textContent.length * (many ? 13 : 18); let y = parseFloat(e.style.top), n = 0; while (n++ < 5 && done.some((q) => Math.abs(q.x - x) < q.w + w - 4 && Math.abs(q.y - y) < (many ? 40 : 54))) y = Math.max(30, y - (many ? 42 : 56)); e.style.top = y + 'px'; done.push({ x, y, w }); }
  }
  body(i) { return this.st.allies[this.b.allies[i].id]; }
  spot(i, h = 1.1) { const o = this.body(i).obj.position; return new THREE.Vector3(o.x, h, o.z); }
  hitAt(e, h) { const y = this.st.foes[e.f]; return y.air && e.k !== undefined ? y.part(e.k) : this.fspot(e.f, h); }   // 当たる所。部位があれば、そこ
  fspot(i, h = 1.0) { const y = this.st.foes[i]; return new THREE.Vector3(y.home.x, h * y.size + (y.air ? y.obj.position.y : 0), y.home.z); }
  act(i, k) { this.body(i)[k](); }
  own(f, kind) { return f.f.titan ? (kind === 'inhale' ? kind : `${kind}${f.hand ?? 0}`) : undefined; }       // 巨大ヌシの、手ごとの動き
  // 大きな手が とどいた所に、土けむりと ひびき
  stomp(e) { const st = this.st, f = this.b.foes[e.f], s = f.hand === 0 ? -1 : 1; if (e.kind === 'press') { const at = new THREE.Vector3(s * 0.7, 0.08, 2.1); st.fx.ring(at, 0xffe2b0, 2.6, true, 0.55); for (const x of [0, 0.9]) st.fx.impact(f.id, new THREE.Vector3(s * (0.3 + x), 0.3, 2.0), true); } else if (e.kind === 'sweep') [-1.3, 0, 1.3].forEach((x, i) => this.soon(() => st.fx.impact(f.id, new THREE.Vector3(-s * x * -1, 0.5, 1.7), true), 0.05 * i)); }
  foeAim(i, a) { const y = this.st.foes[i], o = this.body(a).obj.position; this.bit = i; this.point(y, y.home.x + (o.x - y.home.x) * 0.55, y.home.z + (o.z - y.home.z) * 0.62); }
  events() {
    const b = this.b, st = this.st; this.big = undefined;
    for (const e of b.ev.splice(0)) {
      const fr = e.a !== undefined && b.isFront(b.allies[e.a]);
      if (this.ringView?.event(e)) continue;
      if (e.type === 'rotate') { sfx('turn', e.n); }
      else if (e.type === 'attack') { this.aimAt(e.a, b.foes[e.f]); this.act(e.a, 'attack'); }
      else if (e.type === 'cast') this.act(e.a, 'cheer');
      else if (e.type === 'hit') { const show = () => { const y = st.foes[e.f]; if (!y) return; y.hurt(); this.float(this.hitAt(e, e.waza && !b.foes[e.f].parts ? 0.58 : 0.8), e.dmg, e.waza ? 'big waza' : ''); if (!e.waza || !seBusy()) sfx(e.waza ? 'smash' : 'hit'); st.fx.impact(b.allies[e.a]?.id, this.hitAt(e, 0.5), e.waza); if (b.foes[e.f].f.titan) { if (!e.waza || !seBusy()) sfx('clink', e.waza ? 1 : 0); st.fx.clink(this.hitAt(e, 0.5), e.waza); } if (e.waza) st.kick = 1.1; }; e.waza ? show() : this.soon(show); }
      else if (e.type === 'miss') this.soon(() => { if (!st.foes[e.f]) return; this.float(this.hitAt(e, 0.8), 'はずれ', 'miss'); sfx('dodge'); });
      else if (e.type === 'part') { const y = st.foes[e.f], at = y.part(e.k); if (e.state === 'stuck') { st.kick = 2.2; sfx('beat'); st.fx.ring(at.setY(0.08), 0xffd24a, 2.6, true, 0.6); } else if (e.state === 'break') { sfx('smash'); st.kick = 1.4; st.fx.ring(at, 0xc79bea, 1.6, false, 0.5); y.hurt(); } else if (e.state === 'fall') { st.kick = 2; sfx('beat'); this.soon(() => st.fx.ring(new THREE.Vector3(0, 0.06, y.home.z), 0xffffff, 4.4, true, 0.6), 0.25); } else if (e.state === 'hide') sfx('warn'); else if (e.state === 'heal') sfx('heal'); }
      else if (e.type === 'bite') { this.foeAim(e.f, e.a); st.foes[e.f].attack(); }
      else if (e.type === 'leap') { sfx('dodge'); this.hop = this.time; st.fx.ring(new THREE.Vector3(0, 0.06, 2.2), 0x9fe4ff, 3, true, 0.4); }
      else if (e.type === 'rear') { const y = st.foes[e.f]; this.aimOff(); this.say(`${b.foes[e.f].name}が、身をのりだした！`); this.shout(e.text); sfx('omen'); st.kick = 2.6; y.waza(0); this.soon(() => { st.kick = 2.8; sfx('smash'); st.fx.ring(new THREE.Vector3(0, 0.06, y.home.z + 2), 0xff9a2e, 5, true, 0.8); }, BANG); }
      else if (e.type === 'strike') { const g = b.foes[e.f].f.titan; if (st.foes[e.f].mo?.kind !== 'waza') st.foes[e.f].waza(BANG - 0.05, this.own(b.foes[e.f], e.kind)); if (g) this.stomp(e); st.fx.ring(new THREE.Vector3(0, 0.06, 1.6), 0xffffff, 3.2, true, 0.5); this.big = e.f; st.kick = g ? 2.4 : e.kind === 'gale' ? 1.8 : 1; sfx('smash'); }
      else if (e.type === 'hurt') { const big = this.big, who = (b.foes[big ?? this.bit] || b.foe)?.id; const show = () => { this.act(e.a, 'hurt'); if (fr) { this.float(this.spot(e.a), e.dmg, 'red'); st.fx.impact(who, this.spot(e.a, 0.6), false); } sfx('hurt'); cls(this.cards[e.a].e, 'jolt', true); setTimeout(() => this.cards[e.a]?.e.classList.remove('jolt'), 260); }; big !== undefined ? show() : this.soon(show); }
      else if (e.type === 'heal') { if (fr && this.caster !== undefined && this.shine > this.time) st.fx.bless(b.allies[this.caster].id, this.spot(e.a), 0x7bf08a); if (fr) this.float(this.spot(e.a), '+' + e.v, 'green'); if (!seBusy()) sfx('heal'); }
      else if (e.type === 'wind') { sfx('warn'); st.foes[e.f].cheer(); }
      else if (e.type === 'swap') { sfx('warn'); this.say('印が、うつった！'); }
      else if (e.type === 'phase') { const y = st.foes[e.f]; this.say(e.n === 1 ? `${b.foes[e.f].name}の目つきが かわった！` : `${b.foes[e.f].name}が、力をすべて出してきた！`); y.cheer(); st.kick = 1.5; st.fx.ring(new THREE.Vector3(0, 0.06, -1), 0xffd24a, 4.2, true, 0.7); sfx('warn'); $('foecards').children[e.f].dataset.phase = e.n; }
      else if (e.type === 'call') { const n = b.foes[e.f], y = st.foes[e.f]; this.say(`${n.name}が、仲間をよんだ！${b.kin(n).length ? '　仲間から たおせ！' : ''}`); this.shout(e.text); y.cheer(); sfx('warn'); st.kick = 1.6; e.who.forEach((i, n2) => { if (b.foes[i].gate) this.unlockGate(e.f, i, n2, e.who.length); }); for (const i of e.who) { const k = st.foes[i]; if (b.foes[i].gate) continue; k.obj.visible = true; k.up = 0; k.gone = 0; k.down = false; this.soon(() => { st.fx.ring(new THREE.Vector3(k.home.x, 0.06, k.home.z), 0xffd24a, 1.5, true, 0.6); st.fx.impact(k.name, this.fspot(i, 0.5), true); k.cheer(); }, 0.35); } }
      else if (e.type === 'form') this.reform(e);
      else if (e.type === 'peak') { const a = b.allies[e.a], p = $('peak'); this.aimOff(); this.awe = { t: 0, i: e.a, id: a.id, say: e.say }; p.querySelector('b').textContent = e.word; p.querySelector('span').textContent = a.u.name; p.className = `on ${PEAK[a.id][0]}`; sfx('warn'); }
      else if (e.type === 'unpeak') { const a = b.allies[e.a], y = this.body(e.a); y.setForm(a.form || 0); y.size = fit(a.id, a.form || 0, a.u.rank); this.reface(e.a); const n = b.allies.find((q) => q.peak > 0); st.setMood(n ? kind(n.id) : null); st.fx.ring(new THREE.Vector3(this.spot(e.a).x, 0.06, this.spot(e.a).z), 0xffffff, 1.8, true, 0.5); if (!a.down) this.say(`${a.u.name}は、もとの姿にもどった`); }
      else if (e.type === 'dodge') { this.say(e.text); sfx('dodge'); }
      else if (e.type === 'text') this.say(e.text);
      else if (e.type === 'mate') { const y = st.foes[e.f]; if (y) { y.hurt(); this.float(this.fspot(e.f, 0.95), e.dmg, 'ours'); st.fx.impact(b.allies.find((a) => !a.empty)?.id, this.fspot(e.f, 0.6), false); sfx('hit'); } }
      else if (e.type === 'bench') this.say(`みんな たおれた……。${b.co.name}に、まかせよう！`, true);
      else if (e.type === 'waza') { this.say(e.duo ? `いきぴったり！ 合わせわざ「${e.name}」！` : `${b.allies[e.a].u.name}の「${e.name}」！`); this.api.waza?.(b.allies[e.a]); if (this.body(e.a).mo?.kind !== 'waza') { this.aimAt(e.a); this.body(e.a).waza(BANG - 0.05); sePlay(this.seOf(e.a), CUE.bang - 0.05, 1, 0.9); } if (e.duo) { st.kick = 1.6; if (!seBusy()) sfx('clear'); } this.caster = e.a; this.shine = this.time + 0.3; const u = b.allies[e.a].u.waza.kind; if (u === 'shield' || u === 'cheer') b.front.forEach((q) => !q.empty && !q.down && st.fx.bless(b.allies[e.a].id, this.spot(q.i), u === 'shield' ? 0x8fd0ff : 0xffe04a)); this.twist(e.a); }
      else if (e.type === 'curse') { this.say(`${b.allies[e.a].u.name}が、ふういんされた！`, true); sfx('no'); }
      else if (e.type === 'clean') { this.say(`${b.allies[e.a].u.name}の ふういんがとけた！`); sfx('heal'); this.twist(e.a); if (fr) st.fx.bless(b.allies[e.a].id, this.spot(e.a), 0xd9b8ff); }
      else if (e.type === 'raise') { this.say(`${b.allies[e.a].u.name}が、ふっかつした！`); if (!seBusy()) sfx('clear'); const y = this.body(e.a); y.down = false; y.cheer(); if (fr) { st.fx.bless('houou', this.spot(e.a), 0xffc93a); st.fx.ring(this.spot(e.a, 0.06), 0xff7a2a, 1.8, true, 0.8); this.float(this.spot(e.a, 1.4), 'ふっかつ！', 'green'); } this.twist(e.a); }
      else if (e.type === 'down') { this.say(`${b.allies[e.a].u.name}がたおれた！`, true); sfx('no'); }
      else if (e.type === 'frise') { const y = st.foes[e.f]; this.say(`相手の${b.foes[e.f].name}が、ふっかつした！`, true); sfx('heal'); if (y) this.soon(() => { y.down = false; y.cheer(); }, 0.3); }
      else if (e.type === 'beat') this.soon(() => { if (st.foes[e.f]) st.foes[e.f].down = true; sfx('beat'); });
      else if (e.type === 'feed') { this.toss(e.f, e.food); sfx('ok'); setTimeout(() => { if (!this.b) return; st.foes[e.f]?.cheer(); sfx(e.like ? 'heal' : 'turn'); this.say(e.like ? `${b.foes[e.f].name}の大好物だ！ 夢中で食べている！` : `${b.foes[e.f].name}は、もぐもぐ食べた`); if (e.like) this.float(this.fspot(e.f, 0.9), '♪', 'green'); }, 520); }
      else if (e.type === 'fcast') { this.say(`${b.foes[e.f].name}が、わざの かまえ！`, true); sfx('warn'); st.foes[e.f].cheer(); }
      else if (e.type === 'fwaza') { const f = b.foes[e.f]; this.say(`${f.name}の「${e.name}」！`, e.hard); if (this.caster === undefined || !b.casting(this.caster)) this.cutin(f.look, e.name, seHas(f.look && seKey(f.look.id, f.look.form))); this.foeAim(e.f, b.at(1).empty ? b.front.find((q) => !q.empty)?.i ?? 0 : b.at(1).i); st.foes[e.f].waza(BANG - 0.05); if (seBusy() || !sePlay(f.look && seKey(f.look.id, f.look.form), CUE.bang - 0.05, 1, 0.8)) sfx('smash'); st.kick = e.hard ? 1.4 : 0.5; if (e.hard) this.big = e.f; else st.fx.ring(new THREE.Vector3(st.foes[e.f].home.x, 0.06, st.foes[e.f].home.z), 0xffe04a, 1.6, true, 0.6); }
      else if (e.type === 'waitend') { this.aimOff(); this.unask(); this.say('決着を たしかめています…'); }
      else if (e.type === 'end') this.finish(e.result);
    }
  }
  // ワスレの まわりの鍵が光り、飛んで、扉をあける。中から、強い相手が出てくる
  unlockGate(f, i, n, all) {
    const st = this.st, y = st.foes[f], k = st.foes[i], id = FOES[k.id]?.of || k.id, a = (all > 1 ? (n ? 1 : -1) * 0.75 : 0.0) + 0.0001, from = new THREE.Vector3(y.home.x + Math.sin(a) * 1.5, 1.52 * y.size + Math.cos(a) * 0.62 * y.size, y.home.z + 0.35), door = new Door(id), key = flyKey(id), frame = new THREE.Group();
    frame.add(door.obj); frame.position.set(k.home.x, 0, k.home.z - 0.35); frame.scale.setScalar(all > 1 ? 1.35 : 1.75); key.position.copy(from); key.scale.setScalar(0.01); st.scene.add(frame, key); k.obj.visible = false; k.up = 0; k.gone = 0; k.down = false; this.gates.push({ t: -0.3 * n, i, from, door, key, frame, k });
  }
  gateTick(dt) {
    const st = this.st; this.gates = this.gates.filter((g) => {
      const was = g.t; g.t += dt; const s = (a, b) => { const t = Math.min(1, Math.max(0, (g.t - a) / (b - a))); return t * t * (3 - 2 * t); }, at = (t) => was < t && g.t >= t, dead = this.b.foes[g.i].hp <= 0;
      if (at(0.02)) { sfx('orb'); st.fx.ring(g.from, 0xffd24a, 1.1, false, 0.6); }
      if (g.t < 1.5) {                                          // 光輪で光って大きくなり、弧をえがいて、錠へ
        const k = s(0.55, 1.25); g.key.visible = g.t > 0; g.key.scale.setScalar(0.01 + s(0, 0.4) * 1.25 - k * 0.45); g.key.position.lerpVectors(g.from, new THREE.Vector3(g.k.home.x + 0.2, 0.9, g.k.home.z + 0.2), k); g.key.position.y += Math.sin(k * Math.PI) * 0.7; g.key.rotation.set(0, g.t * 9 * (1 - k), k * 1.57); if (g.t > 0) st.fx.charge('wasure', g.key.position, dt * 0.8, 0.7);
      }
      if (at(0.95)) g.door.start(0, 2.0);
      if (at(1.25)) { sfx('door'); st.kick = 1; } if (g.t > 1.5) g.key.visible = false;
      if (g.t > 0.95) { const u = g.door.on ? g.door.update(dt, 0, 0) : 1; g.k.up = Math.max(g.k.up, u > 0.02 ? 0.25 + 0.75 * u : 0); g.k.obj.visible = u > 0.02; }
      if (at(2.35)) { sfx('smash'); st.kick = 1.8; st.fx.impact(g.k.name, this.fspot(g.i, 0.5), true); st.fx.ring(new THREE.Vector3(g.k.home.x, 0.06, g.k.home.z), 0xffd24a, 1.8, true, 0.6); g.k.cheer(); }
      if (g.t < 3.1 && !(dead && g.t > 1)) return true; g.k.up = 1; g.k.obj.visible = true; this.gateEnd(g); return false;
    });
  }
  gateEnd(g) { g.frame.removeFromParent(); g.key.removeFromParent(); }
  // 敵の よびごえ。上の画面いっぱいに出す
  shout(t) { if (!t) return; const e = $('shout'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on'; }
  // すがたが変わる。闇につつまれ、空が割れ、つぎの姿があらわれる（戦いは、その間 止まっている）
  reform(e) {
    const st = this.st, a = st.foes[e.f], z = st.foes[e.to], el2 = $('form'), b = this.b; this.aimOff(); music(null); sfx('warn'); el2.querySelector('b').textContent = b.foes[e.to].name; el2.className = b.foes[e.f].f.turn ? 'on ice' : 'on'; a.cheer(); this.show = { t: 0, a, z, on: false, turn: b.foes[e.f].f.turn };
    b.foes.forEach((f, i) => { if (f.lord === e.f) st.foes[i].down = true; });
  }
  reformTick(dt) {
    const q = this.show, st = this.st; if (!q) return; q.t += dt; for (const c of $('form').getAnimations({ subtree: true })) { c.pause(); c.currentTime = Math.min(4190, q.t * 1000); }   // 重い端末でも、絵と文字がずれない
    if (q.t < 1.25) { q.a.body.position.x += Math.sin(this.time * 70) * 0.05 * q.t; st.kick = Math.max(st.kick, q.t * 0.8); }
    else if (!q.on) { q.on = true; q.a.obj.visible = false; q.z.obj.visible = true; q.z.up = 1; st.setArena(q.turn?.arena || 'doom'); sfx('smash'); st.kick = 2.4; navigator.vibrate?.(60); q.z.cheer(); music('boss'); }
    if (q.t > 4.2) { this.show = null; $('form').className = ''; this.say(q.turn?.say || 'まもる手を たおして、目をねらえ！'); }
  }
  async finish(r) {
    this.over = true; this.off = 0; this.show = null; $('form').className = ''; music(null); $('warn').className = '';
    if (r === 'win') { sfx('win'); this.b.allies.forEach((a) => a.down || this.act(a.i, 'cheer')); }
    else sfx(r === 'lose' ? 'lose' : 'back');
    if (this.api.words) this.say(this.api.words[r], r === 'lose'); else this.say(r === 'win' ? 'しょうり！' : r === 'lose' ? 'みんな、たおれてしまった…' : 'うまく逃げきった！', r === 'lose'); await wait(r === 'win' ? 900 : 1200); this.done(r);
  }
  close() {
    this.unstage(); this.lens = 0; this.eyeAt = null; this.lesson?.close(); if (this.lesson) this.force = null; this.lesson = null; this.ringView?.close(); this.ringView = null; for (const g of this.gates) this.gateEnd(g); this.gates = []; this.letGo(); this.held = false;
    this.st.setArena(null); this.st.fx.clear(); this.later = []; $('cutin').className = '';
    for (const y of Object.values(this.st.allies)) { y.mo = null; y.sleep(); } for (const y of this.st.foes) { this.st.scene.remove(y.obj); y.sleep(); } this.st.foes = [];
    this.root.hidden = this.hud.hidden = true; document.body.classList.remove('fight', 'pvp'); $('play').hidden = false; this.unask(); for (const e of this.hud.querySelectorAll('.num')) e.remove(); this.b = null; this.fleeAt = 0;
  }

  // ともだちの前衛。顔と体力だけを、左に小さく出す
  pals() {
    const b = this.b, box = $('pals'), u = b.co ? this.api.mates?.() || [] : []; if (box.hidden !== !b.co) box.hidden = !b.co; if (!b.co) return;
    const key = b.co.name + u.map((q) => (q ? q[0] + q[1] : '')).join(); if (key !== this.palKey) { this.palKey = key; box.replaceChildren(el('b', '', b.co.name), ...u.filter(Boolean).map((q) => { const d = el('div', 'pal'), im = el('img'); d.dataset.id = q[0]; im.src = this.faces[faceKey(q[0], q[1])]; im.alt = UNITS[q[0]].name; d.append(im, el('i')); d.lastChild.append(el('u')); return d; })); }
    u.filter(Boolean).forEach((q, i) => { const d = box.children[i + 1]; if (!d) return; d.querySelector('u').style.width = `${q[2] * 100}%`; cls(d, 'down', q[2] <= 0); cls(d, 'full', q[3] >= 1); }); cls(box, 'out', b.co.bench); cls(box, 'now', b.combo > 0);
  }
  mateWaza(m, name) { if (!this.b) return; const d = [...$('pals').children].find((q) => q.dataset.id === m.u); if (d) { d.classList.remove('go'); void d.offsetWidth; d.classList.add('go'); } this.say(`${name}の わざ！ つづけて出すと 合わせわざ！`); sfx('smash'); this.st.kick = 0.8; }

  tick(dt) {
    const b = this.b, st = this.st; if (!b) return; this.time += dt; this.pals(); this.lesson?.tick(dt);
    if (!this.halted() && this.time > 1.7) { this.play += dt; this.rate = paceOf(this.s, b, !$('quiz').hidden); const n = Math.ceil(this.rate); for (let q = 0; q < n && !b.result; q++) b.tick(dt * this.rate / n); }   // 戦いの速さ（pace.js）。play=操作の遊びの時計で、速さをかえても かわらない
    if (this.giving && ($('bag').hidden || b.result)) this.giving = null; if (this.sel && b.result) this.unask(); this.aimTick();
    if (this.stop && !b.casting(this.caster)) this.stop();       // 打つ前にたおれた・戦いが終わった
    this.events(); if (!this.b) return; this.reformTick(dt); this.peakTick(dt); this.gateTick(dt);
    if (this.later.length && !(this.cine && !this.cine.back)) { const now = this.later.filter((q) => q.t <= this.time); if (now.length) { this.later = this.later.filter((q) => q.t > this.time); for (const q of now) q.f(); } }
    const cy = this.awe ? this.body(this.awe.i) : this.caster !== undefined && b.casting(this.caster) ? this.body(this.caster) : null, up = !this.awe && cy?.mo?.kind === 'waza' && !cy.struck; if (cy?.mo && cy.struck && this.bang) this.bang();
    if (up) st.fx.charge(cy.name, this.spot(this.caster, 0.55 + cy.body.position.y * cy.size), dt); st.fx.tick(dt); this.zoom += ((this.awe && this.awe.t < 2.4 ? 3.1 : up ? 1 : 0) - this.zoom) * Math.min(1, dt * 7);
    // 輪: 目標の位置へなめらかに寄せ、離すとぴたりと止まる
    const goal = b.rot + this.off;
    if (this.held) this.vis += (goal - this.vis) * Math.min(1, dt * 45);
    else for (let q = 0, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; q < n; q++) { this.spin += ((goal - this.vis) * 330 - this.spin * 29) * h; this.vis += this.spin * h; }   // ばねで、わずかに行きすぎてから止まる
    if (this.lock) this.lockTick();
    const show = this.cineTick(dt), wind = b.foes.find((f) => f.wind), w = wind?.wind;
    b.allies.forEach((a, i) => {
      const c = this.cards[i], t = ang(i + this.vis), x = Math.cos(t), y = Math.sin(t), front = b.isFront(a);
      c.e.style.transform = `translate(${this.cx + x * this.R - this.size / 2}px,${this.cy + y * this.R - this.size / 2}px)`;
      if (a.empty) return;
      const q = this.sel?.info(a), pos = String(b.slotOf(i)); if (c.e.dataset.pos !== pos) c.e.dataset.pos = pos;
      if (q) { cls(c.e, 'can', q.on); cls(c.e, 'cannot', !q.on); if (c.e.getAttribute('aria-disabled') !== String(!q.on)) c.e.setAttribute('aria-disabled', String(!q.on)); }
      cls(c.e, 'front', front); cls(c.e, 'down', a.down); cls(c.e, 'curse', a.curse); cls(c.e, 'open', a.curse && !front); cls(c.e, 'ready', b.can(i)); cls(c.e, 'full', b.ready(i) && !front); cls(c.e, 'aimed', (w?.kind === 'lock' || w?.kind === 'swap') && w.slot === undefined && w.unit === i); cls(c.e, 'shield', a.shield > 0);
      const g = Math.round(a.down ? 0 : a.gauge); if (c.gv !== g) { c.gv = g; c.g.style.setProperty('--g', g + '%'); }
      const h = Math.round(a.hp / a.max * 100); if (c.hv !== h) { c.hv = h; c.u.style.width = h + '%'; cls(c.u, 'low', h < 35); }
      const tag = q ? q.tag : a.down ? 'ダウン' : a.curse ? (front ? 'ふういん' : 'かいふう！') : b.can(i) ? 'わざOK!' : b.ready(i) ? '前へ！' : ''; if (c.tag.textContent !== tag) c.tag.textContent = tag;
      // 3Dの味方も同じ輪の上を回る。うしろ半分は手前に消える
      const now = b.isFront(a), D = st.doors[a.id];
      if (now !== this.front[i]) { this.front[i] = now; if (now && this.time > 0.1) { D.start(0, 0.62); sfx('door'); } else D.stop(); }
      if (D.on && !D.rung && D.u > 0) { D.rung = true; this.twist(i); if (this.time < 2) sfx('door'); }
      const o = this.body(i).obj, vis = Math.min(1, Math.max(0, (0.12 - y) / 0.42)), L = this.hk || {};
      o.visible = vis > 0.02; o.position.set(x * 1.6, 1.25 * Math.sin(Math.PI * Math.min(1, Math.max(0, (this.time - (this.hop ?? -9)) / 0.75))), lane(y)); o.scale.setScalar(this.body(i).size * vis); o.rotation.y = Math.PI + x * 0.22;
      if (D.on) {                                              // 鍵がひねられ、扉がひらいて、仲間が飛び出す
        const t2 = ang(b.slotOf(i)), dx = Math.cos(t2) * 1.6, dz = lane(Math.sin(t2)), k = D.update(dt, dx, dz - 0.42);
        o.visible = k > 0.02; o.position.set(dx, Math.sin(Math.min(1, k) * Math.PI) * 0.55, dz - 0.5 * (1 - k)); o.scale.setScalar(this.body(i).size * (0.25 + 0.75 * k)); o.rotation.y = Math.PI * k + dx * 0.14;
      }
      if (this.awe?.i === i) { const t = this.awe.t, k = Math.min(1, t / 0.55) * (1 - Math.max(0, Math.min(1, (t - 2.35) / 0.5))), e = k * k * (3 - 2 * k); o.rotation.y = Math.PI * (1 - e) + x * 0.22 * (1 - e) - 0.42 * e; o.position.y = 0.5 * Math.sin(Math.min(1, Math.max(0, (t - 0.6) / 0.6)) * Math.PI); }
      const cq = this.cine, lead = cq?.i === i; if (lead) { if (!cq.back) { const k = this.body(i).ps.face || 0; o.rotation.y = -cq.side * (Math.PI - Math.abs(x) * 0.22) * (1 - k) + cq.side * 0.2 * k; } this.aimAt(i); } else if (cq && !cq.back && this.lens > 0.3) o.visible = false;
      this.body(i).down = a.down; this.body(i).update(lead ? show : dt);
    });
    this.ringView?.tick(dt);
    st.foes.forEach((y, i) => { const f = b.foes[i]; if (f.away || !y.obj.visible) return; if (f.cast && f.hp > 0) st.fx.charge(f.id, this.fspot(i, 0.5), dt, 1.6); if (y.up < 1 && !this.gates.some((g) => g.i === i)) y.up = Math.min(1, y.up + dt * 2.2); if (f.wind && f.wind.t < BANG * this.rate && !y.mo && !this.halted()) { this.foeAim(i, b.at(1).empty ? b.front.find((q) => !q.empty)?.i ?? b.allies.findIndex((q) => !q.empty) : b.at(1).i); y.waza(BANG - f.wind.t / this.rate, this.own(f, f.wind.kind)); } if (f.wind && f.wind.t < 1.6 && f.hp > 0) st.fx.charge(f.id, this.fspot(i, 0.5), dt * 0.7, 1.6); if (y.air) this.partTick(f, y, dt); y.update(this.cine && y.mo?.kind === 'waza' ? 0 : dt); if (f.wind) y.body.position.x += Math.sin(this.time * 40) * 0.025; y.puff = (y.puff || 0) + ((f.wind?.kind === 'gale' ? 1 - f.wind.spun / f.wind.need * 0.7 : f.stun > 0 && f.f.boss ? -0.7 : 0) - (y.puff || 0)) * Math.min(1, dt * 5); y.obj.scale.setScalar(y.size * (1 - (1 - y.up) ** 3) * (f.hp > 0 || !y.down ? 1 : Math.max(0.001, 1 - (y.gone = this.show?.a === y ? 0 : (y.gone || 0) + dt * 1.3)))); });
    st.mark.visible = w?.slot !== undefined; if (st.mark.visible) { const t = ang(w.slot); st.mark.position.set(Math.cos(t) * 1.6, 0.03, lane(Math.sin(t))); st.mark.scale.setScalar(1.1 + 0.15 * Math.sin(this.time * 10)); }
    // 文字
    const wn = $('warn'); if (w) { { const c = `on k-${w.kind}`; if (wn.className !== c) wn.className = c; } const n = `${wind.name}の${BIGS[w.kind].name}`; if (wn.dataset.n !== n) { wn.dataset.n = n; wn.children[0].textContent = n; } wn.children[1].textContent = w.kind === 'fog' ? `輪をまわして、はらえ！ あと${3 - w.spun}回` : w.kind === 'order' ? `輪を ${w.need > 0 ? '右' : '左'}へ、あと${Math.max(0, Math.abs(w.need) - w.spun * Math.sign(w.need))}つ まわせ！` : w.kind === 'doom' ? `わざで、鐘を止めろ！ あと${Math.max(0, w.need - w.spun)}回` : w.kind === 'sweep' ? (w.leapt ? 'とびこえろ！' : w.t <= w.leap ? 'いまだ！ 輪をまわせ！' : w.early ? 'まだ はやい…… 手を よく見ろ！' : BIGS.sweep.hint) : w.kind === 'inhale' ? `${BIGS.inhale.hint}（あと${Math.max(0, w.need - w.spun)}）` : w.kind === 'gale' ? `${BIGS.gale.hint}（あと${Math.max(0, w.need - w.spun)}）` : w.kind === 'charge' ? `${BIGS.charge.hint}（あと${Math.max(0, w.need - w.spun)}）` : w.kind === 'twin' ? (w.left ? BIGS.twin.hint : 'もう1回！ たて役を回せ！') : w.kind === 'lock' && w.slot !== undefined ? '印の場所から、にげろ！' : BIGS[w.kind].hint; wn.children[2].firstChild.style.width = w.t / w.max * 100 + '%'; } else if (b.vs && b.foes.some((f) => f.cast && !f.rear)) this.foeCast(wn, b.foes.find((f) => f.cast && !f.rear)); else wn.className = '';
    const od = $('order'), oc = w?.kind === 'order' ? (w.need > 0 ? 'r' : 'l') : ''; if (od.dataset.w !== oc) { od.dataset.w = oc; od.setAttribute('class', oc); }
    { const sh = st.shade, on = w?.kind === 'press'; sh.visible = on; if (on) { const c = w.slots.map(ang), k = Math.min(1, (w.max - w.t) / w.max * 1.25); sh.position.set((Math.cos(c[0]) + Math.cos(c[1])) * 0.8, 0.035, (lane(Math.sin(c[0])) + lane(Math.sin(c[1]))) / 2 - 0.55); sh.scale.set(0.9 + 0.75 * k, 1, 0.7 + 0.6 * k); sh.material.opacity = 0.25 + 0.45 * k + 0.08 * Math.sin(this.time * 12); } const nw = w?.kind === 'sweep' && !w.leapt && w.t <= w.leap; cls(wn, 'now', !!nw); cls(this.root, 'leap', !!nw); if (w?.slots) w.slots.forEach((q, i) => { const d = this.pts[i], t = ang(q); d.hidden = false; d.style.transform = `translate(${this.cx + Math.cos(t) * this.R}px,${this.cy + Math.sin(t) * this.R}px)`; }); else for (const d of this.pts) d.hidden = true; }
    const pt = $('point'); pt.hidden = w?.slot === undefined; if (w?.slot !== undefined) { const t = ang(w.slot); pt.style.transform = `translate(${this.cx + Math.cos(t) * this.R}px,${this.cy + Math.sin(t) * this.R}px)`; }
    [...$('fronts').children].forEach((d, k) => { const a = b.at(k); cls(d, 'none', !!a.empty); if (a.empty) return; const q = this.sel?.info(a).name || ''; if (d.children[2].textContent !== q) d.children[2].textContent = q; if (d.dataset.n !== a.id) { d.dataset.n = a.id; d.children[0].textContent = a.peak > 0 ? a.u.name.split('・')[0] : a.u.name; cls(d, 'peak', a.peak > 0); d.children[3].replaceChildren('Lv', el('b', '', String(a.lv ?? lvOf(this.s, a.id)))); cls(d.children[0], 'long', a.u.name.length > 7); d.lastChild.innerHTML = rankSvg(a.u.rank); d.style.setProperty('--key', KEYS[a.id].color); } d.children[1].firstChild.style.width = a.hp / a.max * 100 + '%'; cls(d.children[1].firstChild, 'low', a.hp < a.max * 0.35); cls(d, 'down', a.down); });
    const r = this.hud.getBoundingClientRect(), v = new THREE.Vector3();
    const plates = []; $('foecards').classList.toggle('three', b.foes.length > 2 && !b.foes.some((f) => f.f.boss || f.f.lord)); [...$('foecards').children].forEach((d, i) => { const f = b.foes[i]; d.hidden = f.hp <= 0 || !!f.rear; if (d.hidden) return; cls(d, 'ate', !!f.love); cls(d, 'yum', !!this.giving && !f.love && b.loves(f, this).giving); v.copy(this.fspot(i, Math.max(1.16, (st.foes[i].high ??= extent(keyOf(f))?.h || 1) + 0.10))).project(st.cam); if (!f.f.boss && !f.f.lord) plates.push({ d, h: d.halfW ||= d.offsetWidth / 2, x: (v.x + 1) / 2 * r.width, y: b.ring ? (1 - v.copy(this.fspot(i, 0)).project(st.cam).y) / 2 * r.height + 36 : Math.max(122, (1 - v.y) / 2 * r.height) }); d.children[1].firstChild.style[f.f.boss || f.f.lord ? 'height' : 'width'] = f.hp / f.max * 100 + '%'; cls(d, 'aim', b.foes.length > 1 && b.foe === f); });
    apart(plates, r.width); for (const q of plates) q.d.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%)`;
    
    $('bWaza').classList.toggle('glow', b.allies.some((a) => b.can(a.i))); $('bSeal').classList.toggle('glow', b.allies.some((a) => b.sealed(a.i)));
    st.kick = Math.max(0, st.kick - dt * 3); const k = st.kick * 0.09;
    const up2 = b.foes[0].parts ? 1 : 0, fov = up2 ? 48 : 36; if (st.cam.fov !== fov) { st.cam.fov = fov; st.cam.updateProjectionMatrix(); }   // ヌシは大きいので、下から見上げる
    st.cam.position.set(Math.sin(this.time * 0.25) * 0.25 + (Math.random() - 0.5) * k, (up2 ? 3.2 : b.ring ? 4.7 : 3.9) - 0.35 * this.zoom + (Math.random() - 0.5) * k, (b.ring ? 10.2 : 9.6) - 0.9 * this.zoom); if (cy) this.zx = cy.obj.position.x; st.cam.userData.h = r.height * (devicePixelRatio || 1); st.cam.lookAt((this.zx || 0) * 0.3 * Math.min(3, this.zoom) * (this.awe ? 1 : 0.6), up2 ? (st.cam.aspect > 0.9 ? 2.15 : 2.6) + (b.foes[0].f.titan ? 0.25 + (st.foes[0]?.air?.near || 0) * (st.cam.aspect > 0.9 ? 0.95 : 0.7) : 0) : b.ring ? 0.98 : 1.13, 0); this.film(dt);
  }
}
