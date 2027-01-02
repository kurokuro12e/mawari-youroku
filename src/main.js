import './mochi.js';
import { ruinNear, ruinOf } from './ruins.js';
import { Ruins } from './ruinview.js';
import { openingHtml } from './opening.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { toonLights, toonMaterial, outlineUniforms, heroCut } from './toon.js';
import { dressCharacter } from './chara.js';
import { World, heightAt, areaName, wet, inTown } from './world.js';
import { Input } from './input.js';
import { NPCS, QUEST, NUSHI, TITANS, talk } from './data.js';
import { ready, missing, loaded, setFetcher, allKeys, modelKey, trim, Youkai } from './youkai.js';
import { Foes } from './foes.js';
import { podium, Winners } from './winners.js';
import { Pick, Show } from './pick.js';
import { plate } from './team.js';
import { Battle, kitOf } from './battle.js';
import * as Rank from './rank.js';
import { STYLE } from './circle.js';
import { Stage, BattleView } from './battleview.js';
import { BUDDY, PRACTICE, pending } from './lesson.js';
import { kinOf, nth, wildLv, FOES, UNITS, ITEMS, KEYS, STARTERS, SPAWNS, LEGENDS, SEASON, legendOf } from './data.js';
import { Giants, VIEWS, snowmen } from './giants.js';
import { Weather, seasonUniforms } from './weather.js';
import { keySvg } from './keys.js';
import * as R from './rules.js';
import * as St from './story.js';
import * as Side from './side.js';
import { HONKI_SAY, honkiLv } from './honki.js';
import { dragLook, drawMap, markAt, openLook, spotOf, zoomLook } from './minimap.js';
import { GLINTS, lit, pickGlint } from './glints.js';
import { MARKS, PIERS } from './land.js';
import * as Y from './yoigame.js';
import { covered, furl, unroll } from './emaki.js';
import { Yoi } from './yoiview.js';
import * as K from './kuro.js';
import { Kuro } from './kuroview.js';
import * as SL from './sea.js';
import { Sea, knotDoor } from './seaview.js';
import { markSvg } from './marks.js';
import * as DN from './dun.js';
import { dunPlay } from './dunplay.js';
import { gangPlay } from './gangplay.js';
import { GANG, shortOf } from './sabidan.js';
import { sabiSvg } from './sabimark.js';
import { open as playYoi } from './yoiui.js';
import { atBell, BELL, onIsle } from './isle.js';
import * as GS from './goshiki.js';
import { dyeing } from './dyeui.js';
import { Isle } from './isleview.js';
import * as O from './omens.js';
import * as W from './tower.js';
import * as D from './day.js';
import { Tower } from './towerview.js';
import { Omens } from './omenview.js';
import { themeOf } from './arena.js';
import * as Warp from './warp.js';
import { mapSheet, warpSheet } from './warpui.js';
import * as Pins from './pins.js';
import { SPOTS, REACH, FEEL, hides, whoAt, leave, SeekView } from './seek.js';
import * as H from './homes.js';
import * as U from './deep.js';
import { Deep, WAKE } from './deepview.js';
import { Homes } from './homeview.js';
import * as M from './money.js';
import * as Mui from './moneyui.js';
import { Street } from './townview.js';
import { FOLKS, gift, isFolk, linesOf, petLine } from './folks.js';
import { Guests, hearts, redye, stroll } from './folkview.js';
import { requestOf, stateOf, take, tally, deliver, progress } from './requests.js';
import { Saver } from './save.js';
import { Link } from './link.js';
import { Coop } from './coop.js';
import { Duel, teamOf } from './versus.js';
import * as VS from './vsview.js';
import * as MV from './mateview.js';
import { dec7 } from './b7.js';
import * as WS from './wazase.js'; import { startAudio, setVolume, sfx, music, musicState, pauseAudio, wake, readySong, dropSong, fieldMusic, preload } from './audio.js';
import * as ui from './ui.js';
import * as loading from './loading.js';

const { $ } = ui;
let store; try { store = localStorage; } catch { store = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } }; }
const saver = new Saver(store);
const cast = {}, FAR = 1e5, rivalSpot = { x: FAR, z: FAR, r: 0.34 };          // 主人公の2人。えらばなかったほうがライバル
let s = R.newState(), mode = 'load', near = null, areaNow = '', world, hero, input, foes, stage, view, pick, show, omens, won = null;
const npcs = [], spare = [], ALL = [...NPCS, ...FOLKS, ...H.FAMILY]; let pals = null, puffs = [];

// ---- 画面
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fdcf7);
scene.fog = new THREE.Fog(0xb4e4f2, 70, 300);
const cam = new THREE.PerspectiveCamera(39, 1, 0.3, 460);
const { key, hemi } = toonLights(scene, 1024);
Object.assign(key.shadow.camera, { left: -13, right: 13, top: 15, bottom: -11, near: 1, far: 50 });
key.shadow.camera.updateProjectionMatrix();
function resize() {
  const b = $('top').getBoundingClientRect(); if (!b.height) return;   // 姿を出さないメニューの間は、上の画面がない
  renderer.setSize(b.width, b.height, false);
  cam.aspect = b.width / b.height; cam.updateProjectionMatrix();
  if (pick) pick.resize(cam.aspect); if (show) {                                                    // 名札の下から、いちばん下の札（または話の枠）の上までを、姿の場所にする
    const u = document.querySelectorAll('#unit > *'), up = u[0]?.getBoundingClientRect().bottom ?? b.top, lo = u[1]?.getBoundingClientRect().top ?? b.bottom - 150;
    show.resize(cam.aspect, (up - b.top) / b.height, (b.bottom - lo) / b.height);
  }
  if (won?.box) { const q = won.box.getBoundingClientRect(); won.resize(cam.aspect, (q.top - b.top) / b.height, (b.bottom - q.bottom) / b.height); }
  if (stage) { stage.cam.aspect = cam.aspect; stage.cam.updateProjectionMatrix(); view.resize(); }
  outlineUniforms.uRes.value.set(b.width, b.height); renderer.getDrawingBufferSize(heroCut.uFB.value);
}
addEventListener('resize', resize);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ui.toast('画面の表示が止まりました。ページを読み込み直してください', true); });

// ---- 読み込み。1つ失敗しても遊べるようにし、そのことは画面に出す
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), failed = [];
// 1ファイル版（tools/single.mjs）では、モデルがページの中に圧縮して入っている
const unpack = async (e, keep) => { const b = dec7(e.textContent); if (!keep) e.remove(); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
let done = 0;
const total = 3 + ALL.filter((n, i) => n.dye || ALL.findIndex((o) => !o.dye && o.model === n.model) === i).length;
async function load(name, keep) {
  try { return await glb(name, keep || name === 'hero' || name === 'heroine'); } catch { failed.push(name); return null; } finally { loading.paint(++done / total); }
}
const glb = (name, keep) => { const box = document.getElementById(`glb-${name}`); return box ? unpack(box, keep).then((b) => loader.parseAsync(b, '')) : loader.loadAsync(`models/${name}.glb`); };
setFetcher((name) => glb(name, true));                         // 妖は手放してまた読むことがあるので、1ファイル版でも元を残す
// 顔の絵は小さな画像（tools/faces.mjs が3Dから撮ったもの）。画面に出たときに初めて読まれる
for (const k of [...allKeys(), 'hero', 'heroine', ...SL.MASTERS.map((m) => m.model), ...Object.values(GANG).map((m) => m.model), ...Warp.LANDS.map((l) => `map-${l.id}`), ...M.WORKS.map((w) => `tw-${w.id}`), ...M.FURN.map((f) => f.part.replace('_', '-')), ...M.ROOMS.map((r) => r.id.replace('_', '-')), ...LEGENDS.flatMap((l) => [l.id, ...l.need]).concat(SEASON.need).map((k) => `shade-${k}`)]) ui.art.faces[k] = document.getElementById(`face-${k}`)?.textContent.trim() || `faces/${k}.webp`;
// 妖がそろうまで待つ。すぐ終わるなら画面は出さない。読めなければ、もう一度ためせる
async function call(keys) {
  const list = [...new Set(keys)]; let n = 0, up = false;
  const t = setTimeout(() => { up = true; loading.open(); loading.paint(n / list.length); }, 180);
  for (;;) {
    await ready(list, () => { n++; if (up) loading.paint(n / list.length); });
    if (!missing(list).length) break;
    clearTimeout(t); if (!up) { up = true; loading.open(); }
    await loading.retry(); n = 0; loading.paint(0);
  }
  clearTimeout(t); if (up) { await wait(220); loading.close(); }
}
const keysAt = (p, r = 56) => SPAWNS.filter((d) => !d.boss && Math.hypot(d.x - p.x, d.z - p.z) < r).map((d) => modelKey(d.kind));
const teamKeys = (st) => st.party.order.filter(Boolean).flatMap((id) => { const p = UNITS[id].peak; return [modelKey(id, R.formOf(st, id)), ...(p && R.count(st, p.by) ? [modelKey(id, 1)] : [])]; });
const tidy = () => trim(teamKeys(s));                          // 使っていない妖を手放す（隊の子は残す）

class Person {
  constructor(gltf, clips, color) {
    this.obj = new THREE.Group();
    if (gltf) {
      this.obj.add(dressCharacter(gltf.scene));
      this.face = gltf.scene.userData.face;
      this.mixer = new THREE.AnimationMixer(gltf.scene); this.acts = {};
      for (const c of clips) this.acts[c.name] = this.mixer.clipAction(c);
    } else { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.8, 6, 14), toonMaterial({ color })); m.position.y = 0.68; m.castShadow = true; this.obj.add(m); }
    this.blink = 1 + Math.random() * 3; this.mood = 0; this.clips = clips; scene.add(this.obj);
  }
  play(n, fade = 0.18) { if (this.now === n || !this.acts?.[n]) return; const a = this.acts[n].reset().play(); if (this.now) a.crossFadeFrom(this.acts[this.now], fade); else a.time = Math.random() * 2; this.now = n; }
  // のり帆の にぎりを、両手で つかむ（とんでいる間だけ。歩きの動きの上から、うでだけ 上へ のばす）
  grip() {
    for (const [k, x] of [['Left', 0.34], ['Right', -0.34]]) for (const n of ['Arm', 'ForeArm']) { const b = this.obj.getObjectByName(`mixamorig${k}${n}`); if (!b) continue; b.parent.updateWorldMatrix(true, false); const q = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), d = new THREE.Vector3(n === 'Arm' ? x : x * 0.2, 1, 0.12).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rot || 0).applyQuaternion(q); b.quaternion.setFromUnitVectors(new THREE.Vector3(Math.sign(x), 0, 0), d); }
  }
  update(dt) {
    this.mixer?.update(dt); if (this.hang) this.grip(); this.blink -= dt;
    this.face?.(this.mood || (this.blink < 0 ? 1 : 0));
    if (this.blink < -0.12) this.blink = 2 + Math.random() * 3;
  }
}
const turn = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

async function boot() {
  resize(); new ResizeObserver(() => resize()).observe($('top')); loading.open(true);
  const models = [...new Set(ALL.map((n) => (n.dye ? n.model + ' ' : n.model)))];              // 色ちがいの人は、同じモデルをもう一度読む
  const [w, h, h2, ...rest] = await Promise.all([load('world'), load('hero'), load('heroine'), ...models.map((n) => load(n.trim(), true))]);
  const parts = {};
  w?.scene.traverse((o) => { if (o.isMesh) parts[o.name] = o.geometry; });
  await document.fonts?.ready;
  world = new World(scene, parts); world.seas = {}; world.eye = cam; world.street = new Street(world);
  const clips = h?.animations || [];
  cast.boy = new Person(h, clips, 0x2f9a90); cast.girl = new Person(h2, h2?.animations || clips, 0xe8455c); cast.girl.play('idle'); cast.girl.obj.visible = false; hero = cast.boy;
  hero.p = { x: 0, z: 0 }; hero.rot = Math.PI; hero.speed = 0;
  for (const n of ALL) {
    const m = rest[models.indexOf(n.dye ? n.model + ' ' : n.model)]; if (n.dye && m) redye(m.scene, n.dye); const p = new Person(m, clips, 0x6c5aa8);
    p.d = n; p.rot = n.rot; p.obj.position.set(n.x, heightAt(n.x, n.z) + (n.up || 0), n.z); p.obj.rotation.y = n.rot; p.play('idle'); npcs.push(p);
    if (!n.route) world.rounds.push({ x: n.x, z: n.z, r: 0.34 });
  }
  world.rounds.push(rivalSpot); pals = new Guests(scene, world);
  let stones = null; world.ruins = new Ruins(world, () => (stones ??= glb('ruins').then((g) => { const o = {}; g.scene.traverse((q) => { if (q.isMesh) o[q.name] = q.geometry; }); return o; }).catch(() => { ui.toast('遺跡の絵を読み込めませんでした。かんたんな形で表示しています', true); return {}; })));
  omens = new Omens(world, ui.art.faces['shade-tenshou']);
  foes = new Foes(scene, world); foes.tip = () => { s.napTip = true; ui.toast('ねている妖は、そっと近づくと 先手をとれる。走ると起きてしまう'); };
  stage = new Stage(parts, world.mat); hero.play('idle'); hero.update(0); view = new BattleView(stage, ui.art.faces); resize();
  input = new Input($('stick'), document.querySelector('.stick-knob'), canvas, $('dash'));
  if (failed.length) ui.toast(`一部の絵を読み込めませんでした（${failed.join('・')}）。かんたんな形で表示しています`, true);
  loading.close();
  place(R.START); title();
  let last = performance.now(), half = false, had = '';
  renderer.setAnimationLoop((t) => { const dt = Math.min(0.05, (t - last) / 1000), jump = snap; last = t; tick(dt); const calm = mode === 'walk' || (mode === 'battle' && !won); renderer.shadowMap.autoUpdate = !calm; if (calm) renderer.shadowMap.needsUpdate = jump || had !== mode || !(half = !half); had = calm ? mode : '';      // 歩いている間と戦いの影は、1枚おきに作りなおす（その分を、地面の細かさに使う）
    if (document.body.classList.contains('flat') || $('play').classList.contains('big')) return;   // 大きい地図は全画面なので、うしろの景色は描かない
     covered() ? 0 : won ? renderer.render(won.scene, won.cam) : mode === 'pick' ? renderer.render(stage.scene, pick.cam) : show ? renderer.render(stage.scene, show.cam) : mode === 'battle' && view.b ? renderer.render(stage.scene, stage.cam) : renderer.render(scene, cam); });
  Object.assign(window, { game: { se: { has: WS.seHas, state: WS.seState, need: WS.seNeed, now: WS.seNow, loaded: () => WS.seNow().filter(WS.seHas).length }, setVolume, refresh, gang, gangTalk, money: M, mineSet, needTown, duel: (id) => { const q = id === 'free' ? St.again(s) : St.STEPS.find((x) => x.id === id); return duel(q, St.levelOf(s, q), rival.d.name); }, get hero() { return hero; }, get deep() { return world.deep; }, openDeep, openIsle, openYoi, yoi: Y, kuro: K, openKuro, dun: DN, get cave() { return cave; }, sea: SL, openSea, get world() { return world; }, book: () => Y.book(s), foxComes, cam: camState, weather, giants, npcs, homes: H, get pals() { return pals; }, assist, get coop() { return coop; }, get bout() { return bout; }, get link() { return link; }, get mate() { return mate; }, spot: (x, z) => spotOf($('map'), x, z), day: D, tower: W, climb, openTower, touch, omens, omen: O, sign(k) { signT = 1e9; const q = O.sign(s, O.lords.indexOf(k), onIsle(hero.p.x)); omens.fire(q.kind, hero.p, camState.yaw); ui.toast(q.text, 'omen'); }, quiet() { signT = 1e9; }, get signs() { return signs; }, hurry() { signT = 0; }, marks: MARKS, legends: LEGENDS, units: UNITS, spots: SPOTS, stateOf: (id) => stateOf(s, id), get seek() { return seek; }, setLv: (n, id) => R.setLv(s, n, id), lvOf: (id) => R.lvOf(s, id), wet, music, musicState, foes, view, stage, fight, get s() { return s; }, get mode() { return mode; }, get show() { return show; }, get hero() { return hero; }, get rival() { return rival; }, story: St, side: Side, world, npcs, camState, renderer, openIsle, sail, go(x, z, rot = Math.PI) { place({ x, z, rot }); snap = true; }, loaded, faces: async () => { await ready(allKeys()); return stage.faces(renderer, cast.boy, cast.girl); }, ready: true } });
}

function place(p) {
  const q = world.resolve({ x: p.x, z: p.z }); hero.p = q; hero.rot = p.rot ?? Math.PI; snap = true;
  hero.obj.position.set(q.x, heightAt(q.x, q.z), q.z); hero.obj.rotation.y = hero.rot;
}

// ---- はじまりの画面
$('opening').innerHTML = openingHtml; $('ver').textContent = __BUILT__;
const opening = (on) => { $('opening').hidden = !on; document.body.classList.toggle('opening', on); };
async function title() {
  mode = 'title'; hero.play('idle'); opening(true);
  let all = saver.all(); const r = all[0], last = () => all.filter((d) => d.data).sort((a, b) => b.at - a.at)[0];
  if (last()) ready([...teamKeys(last().data), ...keysAt(last().data.pos)]);   // はじまりの画面を見ている間に、つづきの分を読んでおく
  if (r.blocked) ui.toast('この端末では記録を残せません（保存がブロックされています）', true);
  else for (const d of all) if (d.broken) ui.toast(`日記${d.n}が、こわれていま${d.data ? 'した。ひかえから復旧しました' : 'す。読みこめませんでした'}`, true);
  // メインテーマ。スマホは、画面にふれるまで音を出せないので、ふれてもらってから始める
  preload('main'); setVolume(last()?.data.sound ?? 0.8); music('main'); await ui.tapStart(startAudio);
  for (;;) {
    const c = await ui.choose('', last() ? [['つづきから', 'load', true], ['はじめから', 'new']] : [['冒険をはじめる', 'new', true]]);
    startAudio();
    let n = 1;
    if (last()) {                                                 // 日記を選ぶ。上に中身、下に1・2・3
      opening(false); const fresh = c === 'new'; n = await ui.diarySheet(all, fresh ? (all.find((d) => !d.data && !d.broken) || last()).n : last().n, fresh, areaName); opening(true);
      if (!n) continue;
      if (!fresh) { saver.slot = n; s = all[n - 1].data; break; }
      if (all[n - 1].data && !(await ui.choose(`日記${n}の記録を消して、はじめからにしますか？`, [['やめておく', false, true], ['はじめからにする', true]]))) continue;
    }
    const look = await chooseLook(); if (!look) continue; const name = await ui.nameSheet(St.CAST[look].name); if (name === null) { lookDone(); continue; }
    saver.slot = n; s = R.newState(); s.name = name; s.look = look; break;
  }
  lookDone(); become(St.lookOf(s)); await call([...teamKeys(s), ...keysAt(s.pos)]);
  s.seen ??= []; s.picked ??= {}; s.req ??= {}; s.hunt ??= {}; O.fix(s); W.fix(s); St.fix(s); Rank.fix(s); St.settle(s); Side.fix(s, (id) => St.woke(s, id)); chapNow = 0; D.fixDay(s); part = null; signT = 40; ui.art.slot = saver.slot; opening(false); ui.closeSheet(); setVolume(s.sound);
  if (onIsle(s.pos.x)) await openIsle(); if (W.onTower(s.pos.x)) await openTower(); if (H.onHome(s.pos.x)) await openHomes(); if (U.onDeep(s.pos.x)) await openDeep(); if (Y.onYoi(s.pos.x)) await openYoi(); if (K.onKuro(s.pos.x)) await openKuro(); if (SL.onSea(s.pos.x)) await openSea(SL.landAt(s.pos.x).id); if (DN.onDun(s.pos.x)) await openDun(s.pos); kuroSet(true);
  mineSet(); if (M.built(s, 'street')) needTown(); world.street.set(s); place(s.pos); foes.calm(3); world.setOrbs(s.quest.orbs, QUEST.orbs); glow(); refresh(); mode = 'walk'; areaNow = '';
}

// ---- 主人公をえらぶ。広場に2人がならび、えらんだ子が 前へ出る
let looking = null;
async function chooseLook() {
  opening(false); looking = { pick: null }; snap = true; for (const [k, x] of [['boy', -0.62], ['girl', 0.62]]) { const o = cast[k].obj; o.visible = true; o.position.set(x, heightAt(x, 8.4), 8.4); o.rotation.y = -x * 0.25; cast[k].mood = 0; cast[k].play('idle'); }
  const id = await ui.lookSheet(St.CAST, (k) => { looking.pick = k; for (const q of ['boy', 'girl']) { cast[q].mood = q === k ? 2 : 0; cast[q].play(q === k ? 'cheer' : 'idle'); } setTimeout(() => { if (looking?.pick === k) cast[k].play('idle'); }, 1100); }); if (!id) { lookDone(); opening(true); } return id;
}
function lookDone() { looking = null; for (const k of ['boy', 'girl']) { cast[k].mood = 0; cast[k].obj.visible = false; } }
// えらんだ子が主人公に、もうひとりがライバルになる
let rival = null;
function become(k) {
  const o = cast[k], r = cast[k === 'girl' ? 'boy' : 'girl']; if (hero !== o) { Object.assign(o, { p: hero.p, rot: hero.rot, speed: 0 }); hero = o; } hero.play('idle'); hero.obj.visible = true; const i = npcs.indexOf(rival); if (i >= 0) npcs.splice(i, 1);
  rival = r; rival.d = { id: 'rival', name: St.CAST[k === 'girl' ? 'boy' : 'girl'].name, x: FAR, z: FAR, rot: 0 }; rival.rot = 0; rival.play('idle'); rival.obj.visible = false; npcs.push(rival);
}
// ライバルを、いま待っている所に立たせる
function seat() {
  if (!rival?.d) return; const q = St.stand(s), x = q ? q.x : FAR, z = q ? q.z : FAR; if (rival.d.x === x && rival.d.z === z) return; if (rival.busy) return;
  Object.assign(rival.d, { x, z, rot: 0 }); Object.assign(rivalSpot, { x, z }); world.hash = null; if (q) rival.obj.position.set(x, heightAt(x, z), z);
}

// ---- 物語
let chapNow = 0, storyT = 0;
const lead = () => { mode = 'talk'; $('chapcard').className = ''; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true; $('play').classList.remove('big'); };
const unlead = () => { ui.talkEnd(); focus = null; $('menu').disabled = false; input.enabled = true; mode = 'walk'; };
const turnMaki = async (m, i) => { const q = m.find(([k]) => k === i); if (q) { sfx(q[1].startsWith('dark') ? 'omen' : 'door'); await unroll($('top'), q[1]); } };
// 絵巻の場面のはじめと おわり。まん中では、readOut が絵をめくる
async function makiOn(maki, ready) { $('fade').className = 'on quick'; await wait(260); if (ready) ready(); for (const n of npcs) if (n.tag) n.tag.visible = false; document.body.classList.add('cine', 'scene'); resize(); $('fade').className = 'quick'; await turnMaki(maki, 0); }
async function makiOff() { ui.talkEnd(); $('fade').className = 'on quick'; await wait(260); furl(); document.body.classList.remove('cine', 'scene'); snap = true; resize(); badge(); $('fade').className = 'quick'; }
const readOut = async (l, on, maki) => { let i = 0; for (const [w, x] of l) { if (maki && i) await turnMaki(maki, i); await on?.[i]?.(); i++; await ui.say(w, x); } };
// 場面を見せて、ごほうびをわたし、次へ。n=話し相手
async function tell(q, lines, n) {
  lead(); ui.gangClean(q.id === 'g8-a'); if (n) { n.busy = true; n.play('talk'); focus = n; badge(); } if (q.heal) { R.healParty(s); sfx('heal'); }
  const maki = q.maki && lines === q.lines ? q.maki : null; if (maki) await makiOn(maki, n?.d.kuro && (() => { place({ x: n.d.x - 0.5, z: n.d.z + 1.6, rot: Math.PI }); n.rot = n.d.rot; shotOf = pairView(n.d.x, n.d.z, 7.2, 0.2); snap = true; }));
  const cut = SCENES[q.scene] && (q.kind !== 'boss' || lines === q.win) ? SCENES[q.scene] : null; if (cut) await openScene(q);
  if (q.kind === 'go') sfx('quest'); if (q.cast) { await gang.ready(q);  } if (q.gang || (q.cast && q.kind === 'go')) { shotOf = gangView(q); snap = true; } await readOut(St.read(s, lines), cut?.line || kuroLines(q, lines) || flowLines(q, lines) || lateLines(q), maki); if (q.ask && lines === q.lines) { await dyeing({ sheet: ui.sheet, sfx }, q.ask, async () => { await ui.say(n.d.name, q.ask.miss); ui.talkEnd(); }); ui.closeSheet(); await readOut(St.read(s, q.after)); } if (maki) { if (n?.d.kuro) shotOf = null; await makiOff(); } const r = St.finish(s, q.id); if (q.lamp) sfx('orb'); if (cut) await closeScene(); deepSet(); kuroSet(); if (kuroLines(q, lines)) { $('fade').className = 'on quick'; await wait(260); reunite(q, true); $('fade').className = 'quick'; } if (n) { n.play('idle'); }
  if (r.ok) {
    const got = [r.gold && `${r.gold}ゴールド`, r.gift && `${ITEMS[r.gift[0]].name}×${r.gift[1]}`].filter(Boolean); if (got.length) { sfx('clear'); await ui.say('', `${got.join('、')}を もらった！`); }
    if (q.end) { ui.talkEnd(); sfx('clear'); const c = St.CHAPTERS[q.end - 1]; await ui.chapterEnd(St.chapterName(c.n), c.title, q.next ? St.read(s, ['|' + q.next])[0][1] : null, q.clear); }
  }
  if (n) n.busy = false; if (n === rival && !St.stand(s)?.step && !St.cleared(s) || (n === rival && St.stand(s)?.step !== q)) { $('fade').className = 'on quick'; await wait(260); seat(); $('fade').className = 'quick'; }
  if (q.gang && !q.word) { shotOf = null; snap = true; } if (q.cast || q.props) { ui.talkEnd(); $('fade').className = 'on quick'; await wait(260); shotOf = null; snap = true; await gang.sync(); $('fade').className = 'quick'; } unlead(); badge(); refresh(); save(true);
  if (q.word) { ui.chapterCard('あずかった ことば', `「${q.word}」`); sfx('orb'); }
}
// あとから あらわれる人（ユキハ）。その せりふで、白い光の中から
const lateLines = (q) => (!q.late ? null : { [q.late[0]]: async () => { white(); sfx('clear'); await wait(160); const n = gang.now?.all.find((m) => m.d.id === q.late[1]); if (n) n.shown = true; } });
// ライバルに話しかける（近づくと、むこうから声をかけてくる）
const duel = (m, lv, name) => fight({ d: { kind: m.foes[0], foes: m.foes, lv, rival: name, gain: 0.6, tough: m.tough, ring: { name, style: m.style }, look: { face: ui.art.faces[St.rivalOf(s).model], color: 0xff8a3c }, song: 'rival' }, p: { ...hero.p }, y: { obj: {} } }, false);
async function rivalTalk() {
  const at = St.stand(s), q = at?.step, free = !q; if (!at || mode !== 'walk') return; if (q?.kind === 'meet') { await tell(q, q.lines, rival); return; }
  const m = free ? St.again(s) : q, lv = St.levelOf(s, m), name = rival.d.name; lead(); rival.busy = true; rival.play('talk'); focus = rival; badge(); if (!free) sfx('meet'); readySong('rival');
  await readOut(free ? [[name, 'また、勝負する？ こんどこそ、負けないからね！']] : St.intro(s, q)); if (!free) s.story.met = q.id; ui.sheet();
  const go = R.teamSize(s) && await ui.choose(`${name}との勝負（相手は レベル${lv}）`, [['勝負する！', true, true], ['したくしてくる', false]]); ui.closeSheet(); rival.play('idle');
  if (!go) { await ui.say(name, 'じゃあ、待ってる。にげたら、ゆるさないよ！'); rival.busy = false; unlead(); save(); dropSong('rival'); return; }
  rival.busy = false; unlead(); save(true); const r = await duel(m, lv, name);
  if (r === 'lose') s.story.lost++; if (r !== 'win') return;
  if (!free) { await tell(q, q.win, rival); return; } lead(); focus = rival; s.gold += lv * 15; await ui.say(name, 'くうっ、やっぱり強い！ ……でも、たのしかった！'); await ui.say('', `${lv * 15}ゴールドをもらった！`); unlead(); refresh(); save(true);
}
// サビ団。島ごとに いすわって、扉を閉じている（sabidan.js）
const gang = gangPlay({ folk: (id) => npcs.find((n) => n.d.id === id && !n.d.guest), parts: () => stage.parts, s: () => s, hero: () => hero, scene, glb: (...a) => glb(...a), wait: (ms) => wait(ms), heightAt, settlers: (l, e) => settlers(l, e), away: () => mode === 'title' || !!looking, hush: (on) => (on ? lead() : unlead()), leave: (l) => { for (const n of l) { const i = npcs.indexOf(n); if (i >= 0) npcs.splice(i, 1); scene.remove(n.obj); n.tag?.removeFromParent(); } }, blink: async (f) => { $('fade').className = 'on quick'; await wait(260); f(); $('fade').className = 'quick'; } });
// 話す間は、主人公の肩ごしに 相手の顔を見せる。人数が多いほど引く
// ならんだ人が 画面のはばに入る所まで下がり、あいだに物のない むきを選ぶ
const gangView = (q) => {
  const m = gang.now?.all; if (!m?.length || gang.now.c.key !== q.id) return null; const at = [...m.map((n) => [n.d.x, n.d.z, n.y ? 1.25 : 0.5]), ...(gang.now.steeds || []).map((o) => [o.position.x, o.position.z, 1.3])], x = at.reduce((a, n) => a + n[0], 0) / at.length, z = at.reduce((a, n) => a + n[1], 0) / at.length, a = Math.atan2(hero.p.x - x, hero.p.z - z), y = heightAt(x, z), wide = Math.tan(cam.fov * Math.PI / 360) * Math.min(cam.aspect, innerWidth / innerHeight);
  const see = [0.34, -0.34, 0.7, -0.7, 0.05, 1.1, -1.1].map((k) => { const X = Math.sin(a + k), Z = Math.cos(a + k), far = Math.min(11.5, Math.max(4.3 + (m.length - 1) * 0.6, ...at.map(([px, pz, r]) => (Math.abs((px - x) * Z - (pz - z) * X) + r) / wide + (px - x) * X + (pz - z) * Z))), e = [x + X * far, 0, z + Z * far]; e[1] = Math.max(y + 1.9 + (far - 4.3) * 0.16, heightAt(e[0], e[2]) + 1.1); return e; });
  const hid = (e) => at.reduce((c, [px, pz]) => c + (world.blocked(px, y + 1, pz, ...e) || (SL.onSea(px) && SL.hides(px, y + 1, pz, ...e)) || (K.onKuro(px) && K.hides(px, y + 1, pz, ...e)) ? 1 : 0), 0), e0 = see.reduce((b, e) => { const n = hid(e); return n < b[0] ? [n, e] : b; }, [99, see[0]])[1];
  for (const n of m) n.rot = Math.atan2(hero.p.x - n.d.x, hero.p.z - n.d.z); return { t: 0, view: (l, e) => { for (const n of m) if (n.tag) n.tag.visible = false; l.set(x, y + 0.62, z); e.set(...e0); } };
};
async function gangTalk() {
  const q = St.current(s); if (q?.kind !== 'gang' || mode !== 'walk') return; ui.gangClean(false); lead(); await gang.ready(q); const n = gang.lead(q), who = GANG[q.lead], name = shortOf(q.lead), lv = St.levelOf(s, q), chief = q.gang.length === 1 || q.lead === 'nejima', song = chief ? 'master' : undefined;
  if (n) { n.busy = true; n.play('talk'); focus = n; } shotOf = gangView(q); snap = true; badge(); sfx('meet'); if (song) readySong(song); if (s.story.met !== q.id) await ui.gangCard(); await readOut(St.intro(s, q)); s.story.met = q.id; ui.sheet();
  const go = R.teamSize(s) && await ui.choose(`${name}との勝負（相手は レベル${lv}）`, [['勝負する！', true, true], ['したくしてくる', false]]); ui.closeSheet(); n?.play('idle'); if (n) n.busy = false; shotOf = null; snap = true; unlead(); badge(); save(true); if (!go) { if (song) dropSong(song); return; }
  await call(q.foes.map((k) => modelKey(k))); const r = await fight({ d: { kind: q.foes[0], foes: q.foes, lv, rival: name, gain: 0.6, tough: q.tough, ring: { name, style: q.style }, look: { face: ui.art.faces[who.model], color: who.color }, song }, p: { ...hero.p }, y: { obj: {} } }, false); if (r !== 'win') return;
  await gang.ready(q); await tell(q, q.win, gang.lead(q)); await gang.flee(!chief); refresh(); save(true); if (q.on && St.current(s)?.kind === 'boss') { await finale(St.current(s)); }
}
// 物語の さがしもの。好きな順に見つける。ぜんぶ そろうと、場面が進む
async function found(o) {
  const q = St.current(s); lead(); hero.rot = Math.atan2(o.x - hero.p.x, o.z - hero.p.z); sfx('orb'); for (const [w, t] of St.read(s, o.lines)) await ui.say(w, t); const r = St.pick(s, o.id); unlead(); glow(); refresh(); save(true); if (!r) return;
  if (r.done) await tell(q, q.lines); else ui.toast(`${q.what}　${r.n}／${r.all}`);
}
// 物語のヌシは、野に立って待っている（さびた妖）
let rusty = null, freed = null;                                       // freed: いま さびが落ちた妖
function rustTick(dt) {
  const q = St.current(s), id = q?.kind === 'boss' && FOES[q.boss].rust ? q.boss : null;
  if (rusty && rusty.id !== id) { world.scene.remove(rusty.y.obj); rusty.y.sleep(); rusty = null; }
  if (rusty && freed === id) { const { x, y, z } = rusty.y.obj.position, o = new Youkai(id, 0, false); o.obj.scale.setScalar(1.45); o.obj.position.set(x, y, z); world.scene.remove(rusty.y.obj); rusty.y.sleep(); world.scene.add(o.obj); o.wake(); o.cheer(); rusty.y = o; freed = null; }
  if (id && !rusty) { const y = new Youkai(id, 0, false).rust(); y.obj.scale.setScalar(1.7); y.obj.position.set(q.x, heightAt(q.x, q.z), q.z); world.scene.add(y.obj); rusty = { id, y }; }
  if (!rusty) return; const o = rusty.y.obj, d = Math.hypot(o.position.x - hero.p.x, o.position.z - hero.p.z); if (d > 60) { rusty.y.sleep(); return; } rusty.y.wake(); o.rotation.y = Math.atan2(hero.p.x - o.position.x, hero.p.z - o.position.z); rusty.y.update(dt);
}
// 季節の主と、島の天気
const weather = new Weather(scene), giants = new Giants(scene, (p) => { const d = Math.hypot(p.x - hero.p.x, p.z - hero.p.z); if (d > 48) return; quake = Math.max(quake, 0.2 * (1 - d / 60)); weather.flash = 1; if (mode === 'walk' || mode === 'talk') sfx('smash'); });
let snowy = null, quake = 0, skyWas = null, skyNow = null;                      // skyNow: 場面の間だけ、天気を決めておく
const outdoors = () => mode === 'title' ? false : !H.indoors(hero.p.x);
function seasonTick(dt) {
  const w = mode === 'title' ? null : skyNow || St.climate(s); if (s !== skyWas) { skyWas = s; weather.set(w || { heat: 0, cold: 0, storm: 0, spring: 0 }); } quake = Math.max(0, quake - dt * 0.35);
  const deco = !!w && w.heat + w.cold > 0; if (deco && !snowy && world) { snowy = snowmen(world.mat); scene.add(snowy); } if (snowy) snowy.visible = deco;
  weather.update(dt, w || {}, hero.p, cam, renderer.domElement.height, outdoors()); if (mode !== 'title') giants.update(dt, s.partner && (outdoors() || SL.onSea(hero.p.x) || DN.onDun(hero.p.x)) ? St.current(s) : null, hero.p);
}
// 場面ごとの、しかけ。line: せりふの番号が来た時にすること
const white = () => { const f = $('fade'); f.classList.add('white', 'on'); setTimeout(() => { f.className = 'quick white'; setTimeout(() => f.classList.remove('white'), 420); }, 150); };
const SCENES = {
  wake: { need: ['kouten'], view: 'wake', line: { 1: () => { sfx('omen'); quake = 0.05; }, 2: () => { sfx('smash'); quake = 0.25; }, 3: () => { white(); world.deep?.wake(); sfx('warn'); quake = 0.4; } } },
  rise: { need: ['enten', 'touten', 'kouten', 'enten2', 'touten2'], view: 'rise', stand: 'rise', form: 1, line: { 2: () => { sfx('omen'); quake = 0.3; }, 3: () => { giants.up = giants.t; sfx('smash'); quake = 0.55; }, 4: () => { white(); skyNow = { heat: 0.35, cold: 0.35, storm: 0, spring: 0 }; sfx('clear'); } } },
  omen: { need: ['enten', 'touten'], view: 'omen', stand: 'shade', line: { 3: () => { giants.seen = [giants.t, 1e9]; sfx('omen'); quake = 0.12; }, 4: () => { giants.seen[1] = giants.t; sfx('omen'); quake = 0.12; } } },
  clash: { need: ['enten', 'touten', 'enten2', 'touten2'], view: 'clash', stand: 'duel', line: { 3: () => { white(); giants.form = 1; sfx('smash'); quake = 0.35; } } },
  haru: { need: ['enten', 'touten', 'kouten'], view: 'haru', stand: 'calm', sky: { heat: 0.5, cold: 0.5, storm: 0.2, spring: 0 }, line: { 8: () => { white(); skyNow = { heat: 0, cold: 0, storm: 0, spring: 1 }; sfx('clear'); } } },
};
async function openScene(q) {
  const c = SCENES[q.scene]; $('fade').className = 'on quick'; await wait(260); giants.shot = null; giants.form = c.form || 0; await call(c.need); giants.seen = null; giants.up = null; giants.shot = c.stand; giants.key = null; skyNow = c.sky || null; if (c.sky) weather.set(c.sky);
  shotOf = { t: 0, view: VIEWS[c.view] || WAKE }; snap = true; for (const n of npcs) if (n.tag) n.tag.visible = false; document.body.classList.add('cine', 'scene'); resize(); await wait(60); $('fade').className = 'quick'; await wait(350);
}
async function closeScene() { $('fade').className = 'on quick'; await wait(260); shotOf = null; giants.shot = null; giants.seen = null; skyNow = null; snap = true; document.body.classList.remove('cine', 'scene'); resize(); badge(); $('fade').className = 'quick'; }
const THEME = { natsu: 'firecave', enten: 'summer', fuyu: 'winter', touten: 'winter', taisho: 'clash', awai: 'deep', kouten: 'deep', sabi2: 'icecave', sabi3: 'shore' };
// 物語のヌシとの戦い
async function finale(q) {
  lead(); readySong('boss'); await call([modelKey(q.boss)]); if (q.boss === 'taisho') { giants.form = 1; await call(['enten2', 'touten2', 'kouten']); } if (['sabi3', 'sabi4'].includes(q.boss)) await openKuro(); sfx('warn'); await readOut(St.intro(s, q)); s.story.met = q.id; ui.sheet();
  const go = await ui.choose(`「${FOES[q.boss].name}」${q.ask || 'に、声をとどけますか？'}（相手は レベル${FOES[q.boss].lv}）`, [['行く！', true, true], ['ひきかえす', false]]); ui.closeSheet(); unlead(); if (!go) { const a = Math.atan2(hero.p.x - q.x, hero.p.z - q.z); place(q.boss === 'wasure' ? { ...W.at(4, 0, 8), rot: 0 } : { x: q.x + Math.sin(a) * 7, z: q.z + Math.cos(a) * 7, rot: a }); return; }
  R.healParty(s); save(true); const r = await fight({ d: { kind: q.boss, foes: [q.boss], last: true, boss: undefined, song: 'boss' }, theme: THEME[q.boss], p: { ...hero.p }, y: { obj: {} } }, false); if (r === 'win') { if (FOES[q.boss].rust) { freed = q.boss; reunite(q); } await tell(q, q.win); }
}
// ---- 寄り道の物語。仲間が思い出を語る・遺跡がめざめる・なかなおり・むすび
function sideStory() {
  if (St.current(s)?.kind === 'auto') return false; const n = JSON.stringify(s.side), d = Side.due(s); if (!d) { if (n !== JSON.stringify(s.side)) { refresh(); save(true); } return false; }
  if (d.kind === 'wake') { refresh(); save(true); awaken(d.t.id); return true; } memory(d); return true;
}
async function memory(d) {
  const L = legendOf(d.t.id), all = d.kind !== 'each', who = all ? [L.id, ...L.need] : [d.who];      // なかなおりと むすびは、みんなで
  await cineOn(); await call(who.map((k) => modelKey(k, R.formOf(s, k)))); present(who[0]); $('unit').hidden = true; if (all) show.band(who, who.map((k) => R.formOf(s, k))); music('town'); document.body.classList.add('memory'); ui.sheet(); $('fade').className = 'quick'; sfx('quest');
  if (d.kind === 'each') { rack({ need: L.need.filter((k) => k in s.party.hp) }, true); await ui.say('', `「${KEYS[d.who].name}」が、あたたかく光った。……むかしの思い出が、聞こえてくる。`); rack({ need: [] }, false); }
  const said = St.read(s, d.lines); for (let i = 0; i < said.length; i++) { show.say(d.lines[i].split('|')[0]); await ui.say(...said[i]); }
  const r = Side.finish(s, d);
  if (d.kind === 'each') { sfx('orb'); await ui.say('', `寄り道「${d.t.title}」　思い出 ${d.n}／${d.all}${d.n === d.all ? '　ぜんぶ そろった！' : ''}`); }
  if (d.kind === 'after') { sfx('clear'); await ui.say('', `${UNITS[d.t.id].name}と、心が近づいた。もういちど戦えば、仲間になってくれるかもしれない。`); }
  if (r.gold) { sfx('clear'); await ui.say('', `${r.gold}ゴールド、${ITEMS[r.gift[0]].name}×${r.gift[1]}を もらった！`); ui.talkEnd(); await ui.chapterEnd('寄り道の物語', d.t.title, St.read(s, ['|' + d.t.sum])[0][1]); }
  await cineOff(); document.body.classList.remove('memory'); save(true);
  if (d.kind === 'each' && d.n === d.all) { lead(); await makiOn(d.t.past); await readOut(St.read(s, d.t.gather), null, d.t.past); await makiOff(); unlead(); refresh(); }      // ぜんぶそろうと、五百年前の夜が見える
  note([]);
}
async function sideTalk(t, n) {
  lead(); n.busy = true; n.play('talk'); focus = n; badge(); await makiOn(t.maki); await readOut(St.read(s, t.start), null, t.maki); await makiOff(); Side.start(s, t.id); n.play('idle'); n.busy = false; unlead(); refresh(); save(true); ui.chapterCard('寄り道', t.title); sfx('quest'); badge();
}
// 歩いている間、つぎの場面を見はる
function story(dt) {
  if ((storyT += dt) < 0.25) return false; storyT = 0; if (!s.partner) return false; if (St.settle(s)) { refresh(); save(true); }
  const n = St.chapter(s), q = St.current(s); if (n !== chapNow) { const fresh = s.story.card !== n; chapNow = n; s.story.card = n; if (fresh) { ui.chapterCard(St.chapterName(n), St.CHAPTERS[n - 1].title); sfx('quest'); } seat(); badge(); }
  if (sideStory()) return true;
  if (!q) return false; const d = q.x === undefined ? 99 : Math.hypot(q.x - hero.p.x, q.z - hero.p.z);
  if (q.kind === 'auto' && q.ok(s)) { tell(q, q.lines); return true; }
  if (q.warp && U.onDeep(hero.p.x)) { sfx('smash'); climb(q.warp); return true; }
  if (q.kind === 'go') { if (d < 4) { tell(q, q.lines, q.id === 'c2-p' ? villagers.find((n) => n.d.id === 'suzu') : undefined); return true; } }   // 村の門では、スズが むかえる
  if (q.kind === 'boss' && d < 4.4) { finale(q); return true; }
  if (q.kind === 'gang' && s.story.met !== q.id && d < 4.4) { gangTalk(); return true; }
  if ((q.kind === 'meet' || (q.kind === 'rival' && s.story.met !== q.id)) && d < (q.kind === 'meet' ? 2.2 : 3.4)) { rivalTalk(); return true; }
  return false;
}

// ---- 最初の相棒を3体から選ぶ
async function starter() {
  $('fade').className = 'on quick'; await wait(260); ui.talkEnd(); $('area').hidden = true; await call(Object.keys(STARTERS).map((k) => modelKey(k)));
  pick = new Pick(stage, Object.keys(STARTERS)); pick.resize(cam.aspect); mode = 'pick'; $('fade').className = 'quick';
  const h = Object.assign(document.createElement('div'), { id: 'pickhead', textContent: 'さいしょの相棒を、えらぼう' }); $('top').append(h);
  let id;
  for (;;) {
    id = await ui.starterSheet((k) => pick.select(k)); pick.select(id);
    if (await ui.choose(`${UNITS[id].name}を、さいしょの相棒にしますか？`, [['いっしょに行く', true, true], ['もうすこし見る', false]])) break;
  }
  h.remove(); ui.sheet(); pick.cheer(); const g = $('keyget'); g.innerHTML = keySvg(id); g.hidden = false; sfx('clear');
  await ui.say('', `約束の証に「${KEYS[id].name}」をもらった！`); g.hidden = true;
  await ui.say(UNITS[id].name, KEYS[id].promise.slice(1, -1)); await ui.say('', '輪に、はじめての鍵を通した。');
  ui.talkEnd(); $('fade').className = 'on quick'; await wait(260); pick.close(); pick = null; mode = 'talk'; snap = true; ui.closeSheet(); $('area').hidden = false; $('fade').className = 'quick'; return id;
}

const refresh = () => { St.settle(s); seat(); ui.hud(s, mission()); world.isle?.light(s.party.hp); world.isle?.hang(St.belled(s)); world.tower?.set(s); foes.boss = s.quest.nushi.step >= 1 && !St.roof(s); foes.season = St.calmed(s); foes.late = s.quest.nushi.step >= 2; foes.gate = !!s.tower?.gate; foes.ward = (d) => DN.guarded(s, d); foes.told = !!s.napTip; foes.lords = R.risen(s); foes.waiting = R.waiting(s); lightRuins(); omens.set(s); raiseKnots(); };
let rankT = 0;
// カギマスターランクの昇格。先に記録してから見せるので、とちゅうで とじても ごほうびは なくならない
async function ceremony() {
  const was = Rank.rankOf(s), r = Rank.promote(s); if (!r.ok) return; mode = 'meet'; input.enabled = false; input.reset(); hero.speed = 0; hero.play('cheer'); $('menu').disabled = $('act').disabled = true; save(true); const bag = {}; for (const q of r.got) bag[q.gift[0]] = (bag[q.gift[0]] || 0) + q.gift[1];
  await ui.rankUp(s, r, was, [`${r.gold}ゴールド`, ...Object.entries(bag).map(([k, n]) => `${ITEMS[k].name}×${n}`)].join('、')); hero.play('idle'); refresh(); $('menu').disabled = false; input.enabled = true; mode = 'walk';
}
const lightRuins = (waiting = R.waiting(s)) => world.ruins.state(s.party.hp, waiting, (id) => O.share(s, id), R.risen(s).filter((id) => id in s.party.hp || waiting.includes(id)));
// 頼みごとのある人の頭の上に、印を出す（黄=たのみたい、緑=わたせる、紫=うわさがある）
const TAGS = {};
function tagTex(k) {
  if (TAGS[k]) return TAGS[k]; if (k === 'sabi') { const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), i = new Image(); c.width = c.height = 160; t.colorSpace = THREE.SRGBColorSpace; i.onload = () => { c.getContext('2d').drawImage(i, 2, 5, 156, 150); t.needsUpdate = true; }; i.src = 'data:image/svg+xml,' + encodeURIComponent(sabiSvg()); return (TAGS[k] = t); } const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.lineJoin = 'round'; g.beginPath(); g.moveTo(20, 8); g.arcTo(88, 8, 88, 70, 18); g.arcTo(88, 70, 8, 70, 18); g.lineTo(58, 70); g.lineTo(48, 88); g.lineTo(38, 70); g.arcTo(8, 70, 8, 8, 18); g.arcTo(8, 8, 88, 8, 18); g.closePath();
  g.fillStyle = k === 'new' ? '#ffc93a' : k === 'hint' ? '#a884ff' : '#7be05a'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#2a1626'; g.stroke(); g.beginPath(); g.ellipse(48, 20, 30, 7, 0, 0, 7); g.fillStyle = '#ffffff90'; g.fill(); g.fillStyle = '#2a1626'; g.strokeStyle = '#2a1626';
  if (k === 'hint') { g.fillStyle = '#fff'; g.lineWidth = 5; for (const x of [28, 48, 68]) { g.beginPath(); g.arc(x, 41, 6.5, 0, 7); g.stroke(); g.fill(); } } else if (k === 'new') { g.beginPath(); g.moveTo(41, 20); g.lineTo(55, 20); g.lineTo(52, 46); g.lineTo(44, 46); g.closePath(); g.fill(); g.beginPath(); g.arc(48, 57, 6, 0, 7); g.fill(); } else { g.lineWidth = 9; g.beginPath(); g.arc(48, 39, 17, 0, 7); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (TAGS[k] = t);
}
const tale = (id) => { const q = St.current(s); return !!q && !!s.partner && (id === 'rival' ? q.kind === 'rival' || q.kind === 'meet' : q.kind === 'talk' && q.who === id); };      // 物語の人
function badge() {
  for (const n of npcs) { const q = stateOf(s, n.d.id), k = n.d.gang && !n.d.words && St.current(s)?.kind === 'gang' ? 'sabi' : tale(n.d.id) || (n !== rival && Side.talker(s, n.d.id)) ? 'new' : q === 'new' || q === 'done' ? q : !St.forgot(s) && O.fresh(s, n.d.id) ? 'hint' : null, on = !!k; if (!n.tag) { n.tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); n.tag.scale.setScalar(0.62); n.tag.position.y = 2.0; n.obj.add(n.tag); } n.tag.visible = on && !n.busy; if (k === 'sabi') { n.tag.scale.setScalar(0.74); n.tag.position.y = 2.22; } if (on && n.tag.material.map !== tagTex(k)) { n.tag.material.map = tagTex(k); n.tag.material.needsUpdate = true; } }
}
let saveBad = false, autoT = 0;
function save(backup, loud) {
  s.pos = { x: hero.p.x, z: hero.p.z, rot: hero.rot };
  const r = saver.save(s, backup);
  if (!r.ok && (loud || backup || !saveBad)) ui.toast(r.msg, true);
  else if (r.ok && loud) ui.toast('ここまでを記録しました');
  saveBad = !r.ok; return r.ok;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function result(r, good = 'ok') { sfx(r.ok ? good : 'no'); if (r.msg) ui.toast(r.msg); refresh(); return r.ok; }

// ---- 話す
// 広場であそぶ仲間を なでる。一日に一度、おみやげをくれる
async function pet(n) {
  const u = R.unitOf(s, n.pal); lead(); n.busy = true; focus = n; sfx('ok'); n.y.cheer(); puffs.push(hearts(n.y.obj, n.y.tall + 0.1)); hero.mood = 2; hero.play('talk');
  await ui.say('', `${u.name}を なでた！ ${petLine(n.pal, n.pets++)}`); const g = gift(s, R.add); if (g) { sfx('buy'); n.y.cheer(); await ui.say('', `${u.name}が「${g}」をくれた！ ひろってきてくれたみたい。`); refresh(); save(true); }
  const up = tally(s, 'pet'); hero.mood = 0; hero.play('idle'); n.busy = false; n.wait = 1.5; unlead(); note(up); if (up.length) save(); badge();
}
async function speak(n) {
  if (n.pal) { await pet(n); return; }
  if (n === rival) { await rivalTalk(); return; } if (n.d.master) { await masterTalk(n); return; } if (n.d.gang) { if (!n.d.words) { await gangTalk(); return; } ui.gangClean(true); lead(); n.busy = true; n.play('talk'); focus = n; for (const l of n.d.words) await ui.say(n.d.name, l); n.play('idle'); n.busy = false; unlead(); return; } const now = St.current(s); if (now?.kind === 'talk' && now.who === n.d.id) { await tell(now, now.lines, n); return; }
  const by = Side.talker(s, n.d.id); if (by && stateOf(s, n.d.id) !== 'done') { await sideTalk(by, n); return; }
  mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true;
  const said = !n.d.kuro && !n.d.gs && !n.d.sea && s.quest.nushi.step === 2 && St.chat(s, n.d.id), lost = St.forgot(s); let t = n.d.sea ? { lines: St.read(s, (lost ? LOSTSEA : (n.d.from ? St.done(s, n.d.from) : St.seaDone(s, n.d.sea)) ? n.d.after : n.d.lines).map((l) => '|' + l)).map((l) => l[1]) } : n.d.gs ? { lines: GS.wordsOf(n.d.id, St.someAt(s), lost).map((l) => St.read(s, ['|' + l])[0][1]) } : n.d.kuro ? { lines: K.wordsOf(n.d.id, St.rustOff(s), lost).map((l) => St.read(s, ['|' + l])[0][1]) } : isFolk(n.d.id) ? { lines: linesOf(s, n.d.id, lost, H.onHome(n.d.x)) } : talk(n.d.id, s); if (said) t = { lines: said, open: t.open }; if (n.d.id === 'kikyo' && !lost && K.awake(n.d, St.rustOff(s))) t.open = 'inn'; n.busy = true; badge(); n.play('talk'); focus = n;
  for (const l of t.lines) await ui.say(n.d.name, l);
  if (t.starter || pending(s)) {                                // はじめての仲間を、長老からもらう。つづけて、2体での れんしゅう
    if (t.starter) { result(R.chooseStarter(s, await starter()), 'quest'); save(true); await ui.say(n.d.name, `ふぉっふぉ、${R.unitOf(s, s.partner).name}もうれしそうじゃ。なかよくのう。`); }
    if (pending(s)) await practice(n);
    t = talk(n.d.id, s); for (const l of t.lines) await ui.say(n.d.name, l);
  }
  if (t.ask) {
    ui.sheet(); const yes = await ui.choose(t.ask.text, [[t.ask.yesLabel, true, true], [t.ask.noLabel, false]]); ui.closeSheet();
    if (yes && t.ask.yes === 'accept') { result(R.accept(s), 'quest'); world.setOrbs(s.quest.orbs, QUEST.orbs); save(true); await ui.say(n.d.name, 'ありがたい！ 門を出て、道なりに北へ行くとよい。まずは宿と道具屋で、したくをしていくのじゃぞ。'); } else if (yes && t.ask.yes === 'nushi') { result(R.acceptNushi(s), 'quest'); save(true); await ui.say(n.d.name, 'たのんだぞ。メニューの「へんせい」で、隊の6枠をととのえておくとよい。仲間は三体よりふえておるかの？'); } else for (const l of t.ask.no) await ui.say(n.d.name, l);
  }
  if (t.done === 'claim') {
    const r = R.claim(s);
    if (r.ok) {
      ui.talkEnd(); $('fade').className = 'on'; await wait(650);
      world.setOrbs(s.quest.orbs, QUEST.orbs); place({ x: 0.6, z: 4.6, rot: Math.PI }); focus = null; wheelShot = true; save(true); refresh(); $('fade').className = ''; await wait(500);
      sfx('clear'); hero.play('cheer'); hero.mood = 2;
      await ui.say('', `六つ輪に玉がもどった！ ${r.msg}`);
      if (r.up.length) await ui.say('', `${R.upText(s, r.up)} 力がわいてくる。`);
      hero.mood = 0; hero.play('idle'); wheelShot = false;
    }
  }
  if (!t.ask && !t.done && !t.starter && !lost) { const r = O.rumor(s, n.d.id); if (r) { if (!s.omen.first) { s.omen.first = true; sfx('omen'); } await ui.say(n.d.name, r.text); } await favor(n); }
  ui.talkEnd();
  if (t.open === 'inn') {
    const stay = await ui.choose(ui.innText, [['とまる', 'morning', true], ['夜まで休む', 'night'], ['やめる', false]]); if (stay) {
      const r = R.rest(s); if (r.ok) { s.clock = stay === 'night' ? D.EVENING : D.MORNING; part = null; if (stay !== 'night') dawnAll(); } if (!r.ok) result(r); else { sfx('inn'); $('fade').className = 'on'; await wait(1700); refresh(); const d = O.dream(s); if (d) { save(true); await dreamOf(d); mode = 'talk'; input.enabled = false; $('menu').disabled = true; } else { save(true); $('fade').className = ''; } ui.toast(r.msg); await wait(500); }
    }
    ui.closeSheet();
  }
  if (t.open === 'shop') await shopping('sato'); else if (!t.open && !lost) { const k = M.KEEPERS[n.d.id]; if (k && (!n.d.gs || St.flowing(s)) && (!n.d.kuro || K.awake(n.d, St.rustOff(s)))) await shopping(k); else if (n.d.id === 'smith' && s.partner) await polishing(); else if (n.d.id === 'genza' && s.partner) await building(); }
  n.busy = false; badge(); n.play('idle'); focus = null; $('menu').disabled = false; input.enabled = true; mode = 'walk'; refresh();
}
// 里の人の頼みごと。たのむ→とちゅう→わたす
async function favor(n) {
  const q = requestOf(s, n.d.id), st = stateOf(s, n.d.id); if (!q) return;
  if (st === 'wait') { await ui.say(n.d.name, q.wait); return; }
  if (st === 'new') {
    for (const l of q.ask) await ui.say(n.d.name, l);
    ui.sheet(); const yes = await ui.choose(`やくそく「${q.name}」　${q.goal}`, [['引き受ける', true, true], ['あとで', false]]); ui.closeSheet();
    if (!yes) { await ui.say(n.d.name, 'また、気が向いたらね。'); return; }
    result(take(s, q.id), 'quest'); save(true); if (stateOf(s, n.d.id) !== 'done') { await ui.say(n.d.name, q.wait); return; }
  }
  const r = deliver(s, q.id, R.add); if (!r.ok) return; save(true);
  for (const l of q.done) await ui.say(n.d.name, l);
  sfx('clear'); hero.play('cheer'); hero.mood = 2; refresh(); await ui.say('', `やくそく「${q.name}」をはたした！ ${r.msg}`); hero.mood = 0; hero.play('idle');
}
const note = (l) => { if (l.length) ui.toast(l.map((q) => `${q.name}　${progress(s, q)}／${q.n}`).join('　')); };   // やくそくの進み具合
// ---- めぐり灯で、かくれた妖をさがす
async function hunt(o) {
  const id = whoAt(s, o); mode = 'seek'; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true; $('play').classList.remove('big'); sfx('quest'); call([modelKey(id)]);
  seek = new SeekView($('top'), (...e) => ui.sheet(...e), FOES[id].rank, sfx); const end = await seek.done; seek = null; ui.closeSheet(); $('menu').disabled = false; input.enabled = true; mode = 'walk';
  if (end === 'quit') return; leave(s, o, end === 'found'); spotNow = null; feelT = 9;
  if (end !== 'found') { sfx('no'); ui.toast('けはいが、とおくへ行ってしまった……'); save(); return; }
  const up = tally(s, 'seek'); sfx('dodge'); ui.toast(`「${FOES[id].name}」をみつけた！ 先手をとった！`);
  await fight({ d: { kind: id, foes: [id], found: true }, p: { x: o.x, z: o.z }, y: { obj: {} } }, true); note(up);
}
// ---- 戦う
const shown = new Set();                                          // 大将との出会いは、一度見せたら、次からは「いどみますか？」と聞く
// 戦いの曲。大将3体には、それぞれ専用の曲がある（曲の名前＝大将の名前）
const songOf = (f) => (f.d.song ? f.d.song : f.d.lord ? f.d.kind : f.d.boss || f.d.titan ? 'boss' : 'battle');
// 再戦では、強さをえらぶ。やめる時は null
async function howHard(title, id) { const lv = (g) => (g === 'honki' ? honkiLv(FOES[id].lv, R.teamLv(s)) : FOES[id].lv), g = await ui.grade(title, id, lv, R.honkiWins(s, id)); ui.closeSheet(); ui.talkEnd(); return g; }
// れんしゅうの戦い。ドングリンが仲間にくわわり、2体で たたかい方を おぼえる。とちゅうで閉じても、長老に話せば ここから はじまる
async function practice(n) {
  const pal = R.unitOf(s, s.partner).name, new2 = !(BUDDY in s.party.hp);
  if (new2) {
    await ui.say(n.d.name, 'つぎは、たたかい方じゃが……おや？ なにか、ころがってくるぞ。'); sfx('dodge'); await ui.say('？？？', 'ころころ、ころころ……ぽーん！');
    R.join(s, BUDDY, 1); const g = $('keyget'); await ui.say(UNITS[BUDDY].name, UNITS[BUDDY].friend); g.innerHTML = keySvg(BUDDY); g.hidden = false; sfx('clear'); await ui.say('', `約束の証に「${KEYS[BUDDY].name}」をもらった！`);
    await ui.say(UNITS[BUDDY].name, KEYS[BUDDY].promise.slice(1, -1)); await ui.say('', `${UNITS[BUDDY].name}が 仲間に くわわった！ ${pal}と、これで 二体だ。`); g.hidden = true;
  }
  sfx('meet'); await ui.say(n.d.name, 'むむっ、広場に いたずら妖が 二ひき！ ちょうどよい。わしが おしえるとおりに、たたかってみるのじゃ！'); ui.talkEnd();
  readySong('battle'); $('fade').className = 'on quick'; await wait(260); await call([...teamKeys(s), ...PRACTICE.foes].map((k) => modelKey(k)));
  for (const k of s.party.order) if (k) s.party.hp[k] = 1; if (R.count(s, 'kizu') < 1) R.add(s, 'kizu'); const b = new Battle({ allies: R.battleParty(s), foes: PRACTICE.foes, lv: PRACTICE.lv, team: 1, tough: PRACTICE.tough }); music('battle'); mode = 'battle';
  const end = view.start(b, s, { spend: () => {}, theme: themeOf(areaName(hero.p.x, hero.p.z), false), lesson: true }); $('fade').className = 'quick'; const result = await end;
  const was = s.party.order.map((id) => id && { id, form: R.formOf(s, id), xp: R.xpOf(s, id) }), r = R.finishBattle(s, { result, allies: b.allies, foes: PRACTICE.foes, token: b.token, lv: PRACTICE.lv, help: true }); if (result === 'win') await victory(r, was, b.allies);
  s.lesson = 1; R.healParty(s); ui.talkEnd(); $('fade').className = 'on quick'; await wait(260); view.close(); tidy(); music(null); snap = true; mode = 'talk'; input.enabled = false; $('menu').disabled = $('act').disabled = true; refresh(); save(true); $('fade').className = 'quick'; await wait(200);
  await ui.say(n.d.name, 'みごとじゃ！ その調子、その調子。'); await ui.say(n.d.name, '勝てぬ相手に会うたら、野で 戦って、仲間を 育てるのじゃ。あせらず、一歩ずつな。');
}
async function fight(f, first, wild = false, help = null) {                    // wild: 出会いの演出から、そのまま戦いに入る
  if (mode !== 'walk' || !R.teamSize(s)) return;
  if (f.busy && !help) { await assist(); return; }                // ともだちが戦っている相手にふれたら、いっしょに戦う
  const have = f.d.guard && f.d.kind in s.party.hp;              // もう仲間の子とは、腕だめしになる
  if (!help && f.d.lord && !wild && !have && !shown.has(f.d.kind) && !s.fought?.[f.d.kind]) { shown.add(f.d.kind); await (f.d.rage ? rampage : greet)(f.d.kind); return; }
  const boss = f.d.boss, again = !help && (boss || f.d.guard) && R.rematch(s, f.d.kind) && !(f.d.lord && wild); let grade = help?.grade || 'usual';
  mode = 'meet'; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true; sfx('meet');
  const leg = f.d.guard && f.d.kind;
  if (leg && !wild && !help) { readySong(songOf(f));                                                     // 名所の主。いどむかどうか、先に聞く
    if (have) await ui.say('', `「${UNITS[leg].name}」の まぼろしが、ゆらりと あらわれた。もういちど、力をためせる。`); else await ui.say(UNITS[leg].name, legendOf(leg).meet[leg]); ui.sheet();
    if (again) grade = await howHard(have ? `「${UNITS[leg].name}」の まぼろし` : `${f.d.lord && !f.d.rage ? 'レジェンド' : f.d.rage ? '暴走する' : `ランク${FOES[leg].rank}`}「${UNITS[leg].name}」`, leg);
    const go = again ? !!grade : await ui.choose(have ? `「${UNITS[leg].name}」の まぼろしにいどみますか？（相手は レベル${FOES[leg].lv}）` : f.d.rage ? `暴走する「${UNITS[leg].name}」を、とめますか？（相手は レベル${FOES[leg].lv}）` : `${f.d.lord ? 'レジェンド' : `ランク${FOES[leg].rank}`}「${UNITS[leg].name}」にいどみますか？（相手は レベル${FOES[leg].lv}）`, [['いどむ', true, true], ['ひきかえす', false]]); ui.closeSheet(); ui.talkEnd();
    if (!go) { const a = Math.atan2(hero.p.x - f.p.x, hero.p.z - f.p.z); foes.calm(1); place({ x: f.p.x + Math.sin(a) * 4.5, z: f.p.z + Math.cos(a) * 4.5, rot: a }); $('menu').disabled = false; input.enabled = true; mode = 'walk'; return; }
    save(true);
  }
  const titan = f.d.titan && TITANS[f.d.kind];
  if (titan && !help) {                                            // 巨大ヌシ。大風のヌシをしずめるまでは、ねむったまま
    const back = async () => { foes.calm(1); const a = Math.atan2(hero.p.x - f.p.x, hero.p.z - f.p.z); if (f.woke) { f.woke = false; shotOf = null; snap = true; } else place({ x: hero.p.x + Math.sin(a) * 1.5, z: hero.p.z + Math.cos(a) * 1.5, rot: a + Math.PI }); $('menu').disabled = false; input.enabled = true; mode = 'walk'; };
    if (s.quest.nushi.step < 2) { for (const t of titan.sleep) await ui.say('', t); ui.talkEnd(); return back(); }
    readySong('boss'); const old = R.rematch(s, f.d.kind);
    { $('fade').className = 'on quick'; await wait(260); const sx = Math.sin(f.rot), cz = Math.cos(f.rot), at = (d, q = 0) => [f.p.x + sx * d + cz * q, f.p.z + cz * d - sx * q], [x, z] = at(11.5, 0.9), y = heightAt(f.p.x, f.p.z); place({ x, z, rot: f.rot + Math.PI }); f.woke = true;      // 顔の前へ まわりこみ、見上げる
      shotOf = { t: 0, view: (l, e, t) => { const u = Math.min(1, t / 3), g = u * u * (3 - 2 * u), [ex, ez] = at(21 + 2.5 * g, 2.6); l.set(f.p.x + sx * 3, y + 1.0 + 1.3 * g, f.p.z + cz * 3); e.set(ex, Math.max(y + 2.6, heightAt(ex, ez) + 1.5), ez); } }; snap = true; $('fade').className = 'quick'; }
    if (!old) { sfx('omen'); quake = 0.3; } for (const t of s.titans?.[f.d.kind] ? titan.again : titan.wake) await ui.say('', t); ui.sheet();
    if (old) grade = await howHard(`巨大ヌシ「${titan.name}」`, f.d.kind); const go = old ? !!grade : await ui.choose(`${titan.ask}（相手は レベル${FOES[f.d.kind].lv}）`, [['いどむ', true, true], ['ひきかえす', false]]); ui.closeSheet(); ui.talkEnd(); if (!go) return back();
    sfx('smash'); quake = 0.5; save(true);
  }
  if (boss && !help) {
    readySong('boss'); await ui.say(NUSHI.name, s.quest.nushi.claimed ? 'ゴオオ……。いい風だろう。どれ、もういちど、ちからくらべといくか！' : 'ゴオオ……。この風は、ぜんぶ、おれのものだ……！'); ui.sheet();
    if (again) grade = await howHard(NUSHI.name, 'kazenushi');
    const go = again ? !!grade : await ui.choose(`${NUSHI.name}にいどみますか？`, [['いどむ', true, true], ['ひきかえす', false]]); ui.closeSheet(); ui.talkEnd();
    if (!go) { foes.calm(1); place({ x: NUSHI.x, z: NUSHI.z + 6, rot: 0 }); $('menu').disabled = false; input.enabled = true; mode = 'walk'; return; }
    save(true);
  }
  if (f.d.warden && !help) { for (const t of f.d.say) await ui.say(`${DN.dunOf(f.d.dun).name}の番人`, t); ui.talkEnd(); save(true); }
  if (f.d.keeper && !help) { await ui.say('塔の番人', 'カギッ、カギッ！ ここは、とおさん。上へ行きたくば、力をしめせ！'); ui.talkEnd(); save(true); }
  if (grade === 'honki' && !help) await ui.say(boss ? NUSHI.name : titan ? '' : UNITS[leg].name, HONKI_SAY[f.d.kind]); ui.talkEnd();
  if (boss || leg || titan) { (s.fought ??= {})[f.d.kind] = true; save(true); }
  $('fade').className = 'on quick'; await wait(260); if (titan) { f.woke = false; shotOf = null; snap = true; } await call([...teamKeys(s), ...f.d.foes.flatMap((k) => [k, ...kinOf(k)]).map((k) => modelKey(k))]); if (f.d.lord) await world.ruins.need(ruinOf(f.d.kind), 1);
  const now = help && await coop?.ask(help);
  if (help && !now) { tidy(); now === null && ui.toast('戦いは、もう おわっていた'); $('fade').className = 'quick'; $('menu').disabled = false; input.enabled = true; mode = 'walk'; return; }
  const lv = help ? help.lv : wildLv(f.d), song = help?.song || songOf(f), theme = help?.theme || f.theme || (f.d.titan && 'hill') || (f.d.season && THEME[f.d.kind]) || (SL.onSea(hero.p.x) && SL.landAt(hero.p.x).theme) || (K.onKuro(hero.p.x) && 'kuro') || (DN.onDun(hero.p.x) && DN.themeOf(DN.floorOf(hero.p.x, hero.p.z))) || (f.d.foes[0] === 'wasure' && 'omen') || (W.onTower(hero.p.x) ? (boss ? 'roof' : 'tower') : f.d.lord ? ruinOf(f.d.kind).part : themeOf(areaName(hero.p.x, hero.p.z), boss)); music(song);
  const b = new Battle({ allies: R.battleParty(s), foes: f.d.foes, lv, first, grade, team: help ? help.team : R.teamLv(s), ring: help ? help.st && { style: help.st, name: '相手' } : f.d.ring, tough: (help ? help.tough : f.d.tough) || undefined }), fresh = !s.wins;
  if (help) { if (coop) { coop.began(b, help); b.adopt(now, coop.name); } } else coop?.began(b, { i: foes.list.indexOf(f), x: hero.p.x, z: hero.p.z, kind: f.d.kind, foes: f.d.foes, lv, grade, team: R.teamLv(s), theme, song, ...(f.d.ring ? { st: f.d.ring.style } : {}), ...(f.d.tough ? { tough: f.d.tough } : {}) });
  mode = 'battle'; const end = view.start(b, s, { spend: (id) => R.add(s, id, -1), theme, rival: f.d.look, waza: (a) => coop?.waza(a), mates: () => coop?.units || [] }); $('fade').className = 'quick';
  if (f.d.rival) view.say(`${f.d.rival}が、勝負をしかけてきた！`); else if (b.ring) view.say(STYLE[b.ring.style].say); else if (fresh && !first) view.say('輪をまわして、鍵をえらぼう'); else if (boss || f.d.titan) view.say(kitOf(b.foes[0]).hint);
  const result = await end; coop?.ended(result);
  const was = s.party.order.map((id) => id && { id, form: R.formOf(s, id), xp: R.xpOf(s, id) }), r = R.finishBattle(s, { result, allies: b.allies, foes: f.d.foes, token: b.token, grade, lv, help: !!f.d.aid || !!f.d.ring, gain: f.d.gain, love: f.d.found ? { ...b.love, [f.d.kind]: Math.max(0.5, b.love[f.d.kind] || 0) } : b.love });   // 見つけた妖とは、心が通いやすい
  const moved = result === 'win' && !f.d.aid ? [...new Set(f.d.foes.flatMap((k) => tally(s, 'beat', k)))] : [];
  if (result === 'win' && boss) {
    foes.beaten(f); foes.calm(4); await victory(r, was, b.allies); if (grade === 'honki') await ui.say('', `本気の「${NUSHI.name}」に、うちかった！`); const c = R.claimNushi(s);
    if (!c.ok) await ui.say(NUSHI.name, 'プシュウウ……。はっはっは、いい風だった。また、いつでも来い！');
    else { await ui.say(NUSHI.name, 'プシュウウ……。……ああ、からだが、かるい。'); await ui.say(NUSHI.name, 'ひとりでためこんで、くるしかったんだ。風は、みんなに返すよ。'); }
    if (c.ok) { sfx('clear'); await ui.say('', `大風がやんだ！ ${c.msg}`); if (c.up.length) await ui.say('', R.upText(s, c.up)); }
  } else if (result === 'win' && titan) {                          // 巨大ヌシは仲間にならない。しずまって、また山にもどる
    foes.beaten(f); foes.calm(2); await victory(r, was, b.allies); const c = R.claimTitan(s, f.d.kind); sfx('omen'); for (const t of c.ok ? titan.done : titan.bye) await ui.say('', t);
    if (grade === 'honki') await ui.say('', `本気の「${titan.name}」に、うちかった！`); if (c.ok) { sfx('clear'); await ui.say('', `巨大ヌシを しずめた！ ${c.msg}`); if (c.up.length) await ui.say('', R.upText(s, c.up)); }
  } else if (result === 'win') {
    foes.beaten(f); foes.calm(2);
    if (f.d.keeper) W.fix(s).gate = true; if (f.d.warden) DN.beatWarden(s, f.d);
    await victory(r, was, b.allies);                             // もらったものと成長は、1つの画面でまとめて見せる
    if (grade === 'honki' && leg) await ui.say('', `本気の「${UNITS[leg].name}」に、うちかった！${R.honkiWins(s, leg) === 1 ? '　図鑑に、金のしるしが ついた。' : ''}`);
    if (leg && !r.friend) {                                      // 勝っても、心が通うとはかぎらない。どれくらい近づいたかを、言葉で伝える
      if (have) await ui.say('', `まぼろしは、まんぞくそうに 消えていった。${UNITS[leg].friend ? '（もう1体 仲間になることも、ごくまれにある）' : ''}${ruinNear(f.p.x, f.p.z, 14) ? '遺跡' : 'ここ'}に来れば、また戦える。`);
      else if (St.why(s, leg)) { await ui.say(UNITS[leg].name, legendOf(leg).yet[leg]); await ui.say('', St.why(s, leg)); }
      else { const q = R.chance(leg, (s.party.met[leg] || 0) + 1); await ui.say(UNITS[leg].name, legendOf(leg).yet[leg]); await ui.say('', `${q >= 1 ? 'つぎに勝てば、きっと心が通う！' : q > 0.3 ? '心が、もうすぐ通いそうだ！' : q > 0.17 ? '心が、すこし近づいた気がする。' : 'まだ、心をひらいていないようだ。'}　また戦いに来よう。`); }
    }
    if (f.d.warden) { world.dun?.sync(); sfx('clear'); await ui.say('', f.d.done); }
    if (f.d.keeper) await ui.say('', 'ガコン……！ 頂上への とびらがひらいた！');
    if (r.friend && nth(r.friend) > 1) {                         // 同じ妖が、もう1体
      const k = r.friend, n = R.unitOf(s, k).name, g = $('keyget'), all = R.bodies(s, k).length; if (have) await ui.say('', 'まぼろしが、ゆっくりと すがたを もちはじめた……！');
      g.innerHTML = keySvg(k); g.hidden = false; sfx('clear'); await ui.say('', `なんと、もう1体の「${n}」が 仲間になった！　これで ${all}体だ。`); await ui.say(n, TWIN[UNITS[k].role] || TWIN.attack);
      await ui.say('', `${s.party.order.includes(k) ? '輪のあいた枠に、鍵を通した。' : 'メニューの「へんせい」で、隊に入れられる。'}　おなじ妖は、ふえるほど 仲間になりにくくなる。`); g.hidden = true;
    } else if (r.friend && !f.d.lord) {
      const k = r.friend, g = $('keyget'); await ui.say(R.unitOf(s, k).name, UNITS[k].friend);
      g.innerHTML = keySvg(k); g.hidden = false; sfx('clear'); await ui.say('', `約束の証に「${KEYS[k].name}」をもらった！`);
      await ui.say(R.unitOf(s, k).name, KEYS[k].promise.slice(1, -1)); await ui.say('', s.party.order.includes(k) ? '輪のあいた枠に、鍵を通した。いっしょに戦える！' : 'メニューの「へんせい」で、隊に入れられる。'); g.hidden = true;
    }
  }
  ui.talkEnd(); $('fade').className = 'on quick'; await wait(260); view.close(); tidy();
  const fell = result === 'lose' && DN.floorOf(hero.p.x, hero.p.z); if (fell) { place(DN.enter(fell.d.id, fell.i)); foes.calm(5); ui.toast(`${fell.name}の 入り口まで もどった${r.lost ? `（${r.lost}Gを落とした）` : ''}`, true); }
  else if (result === 'lose') { place({ x: -7.6, z: 0.6, rot: 0.4 }); foes.calm(5); ui.toast(r.lost ? `里へ運ばれた。${r.lost}Gを落としてしまった` : '里へ運ばれた', true); }
  if (result === 'flee') foes.calm(5);
  if (f.d.lord && !have && result !== 'win') ui.toast(`${result === 'lose' ? `${fell ? '入り口まで もどった' : '里へ運ばれた'}${r.lost ? `（${r.lost}Gを落とした）` : ''}。` : ''}${UNITS[f.d.kind].name}は、まだ「${DN.denOf(f.d.kind).name}」にいる`, result === 'lose');
  snap = true; hero.play('idle'); $('menu').disabled = false; input.enabled = true; mode = 'walk'; refresh(); save(true); if (r.friend && nth(r.friend) < 2 && f.d.lord) { await calmed(r.friend); return result; } const st = r.friend && nth(r.friend) < 2 && Side.fix(s)[legendOf(r.friend)?.id]?.n !== 1 && O.stir(s, r.friend); if (st) { await stirred(st); return result; } $('fade').className = 'quick'; note(moved); return result;
}
// ---- ふたりで あそぶ（部屋コードでつなぐ。決まりは coop.js、通信は link.js）
let link = null, coop = null, mate = null, guest = null, linkGo = null, came = null, bout = null, pop = null, vsWake = null, vsEnd = null;
const hold = (on) => { mode = on ? 'talk' : 'walk'; input.enabled = !on; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = on; if (!on) { ui.closeSheet(); $('menu').disabled = false; } };
function chip() { if (!link) MV.chip('ふたりで'); else if (link.state === 'on') MV.chip(coop?.F ? `${coop.name} たたかい中` : coop.name, coop?.F ? 'on hot' : 'on'); else if (link.state === 'wait') MV.chip('つなぎなおし中', 'wait'); else MV.chip(link.host ? `まっています ${link.code}` : 'つないでいます', 'wait'); }
async function makeMate() { if (mate) return; const k = link?.mate?.look === 'girl' ? 'girl' : 'boy', g = await glb(St.CAST[k].model, true).catch(() => null); if (mate) return; if (g && k === St.lookOf(s)) MV.dye(g.scene); mate = new MV.Mate(new Person(g, g?.animations || [], 0xf08a3c)); if (coop) mate.name(coop.name); }
function connect() {
  const L = link = new Link({
    knock(n) { guest = n; sfx('quest'); if (came) came(); else if (mode !== 'walk') ui.toast(`${n}が、部屋に来ました`); },
    message: (m) => coop?.message(m),
    state(st, why) {
      if (link !== L) return; linkGo?.(st);
      if (st === 'on') { if (coop) { coop.back(); bout?.link(true); ui.toast(`${coop.name}と、つながりなおしました`); return; }
        coop = new Coop({ name: L.mate.name, host: L.host, send: (m) => { if (!(m.k === 'p' || m.k === 'w') || !L.busy) L.send(m); }, clock: () => s.clock, setClock: (t) => { s.clock = t % D.LEN; }, arm: () => W.fix(s).arm, setArm: (v) => { W.fix(s).arm = v; }, foes,
          onFight: (F) => { if (mode !== 'walk') return; sfx('meet'); ui.toast(`${coop.name}が「${F.kind === 'kazenushi' ? NUSHI.name : FOES[F.kind].name}」と 戦いはじめた！`); }, onOver() {}, onCall: (n) => { mate?.call(n); sfx('dodge'); if (mode === 'battle') view.say(`${coop.name}「${MV.calls[n]}」`); else if (!mate?.p || Math.hypot(mate.p.x - hero.p.x, mate.p.z - hero.p.z) > 12) ui.toast(`${coop.name}「${MV.calls[n]}」`); },
          onJoined: () => { sfx('quest'); view.say(`${coop.name}が、かけつけた！`); }, onLeft: () => { view.say(`${coop.name}が、戦いから はなれた`, true); }, onWaza: (m) => view.mateWaza(m, coop.name) });
        coop.api.duel = bout = newDuel(L.mate.name, L.host, (m) => L.send(m)); sfx('clear'); makeMate().then(() => mate.name(L.mate.name)); ui.toast(`${L.mate.name}と つながった！ いっしょに あそぼう`);
      } else if (st === 'wait') { coop?.drop(); bout?.link(false); if (bout?.st !== 'fight' && bout?.st !== 'end') ui.toast(`${L.mate.name}と、つなぎなおしています…`, true); }
      else if (st === 'off') { coop?.drop(); bout?.off(); bout = coop = link = guest = null; if (why) ui.toast(why, true); }
    },
  }, s.name, St.lookOf(s)); return L;
}
const opened = () => new Promise((r) => { linkGo = (st) => { linkGo = null; r(st); }; });
async function duoSheet() {
  if (mode !== 'walk') return; sfx('ok'); hold(true); $('play').classList.remove('big'); try { await duoTalk(); } catch (e) { console.error(e); link?.end('ふたりプレイを はじめられませんでした。電波をたしかめてください'); } linkGo = null; if (mode === 'talk') hold(false); chip();
}
const lobby = (code) => Promise.race([MV.room(code), new Promise((r) => { came = () => r('came'); })]).finally(() => { came = null; });      // だれか来たら、コードの画面はすぐ閉じる
async function duoTalk() {
  if (link?.state === 'on' || link?.state === 'wait') {
    const q = await popped(MV.together(link.mate.name, { fight: coop.F, away: link.state !== 'on' })); if (!q || !link) return; if (q[0] === 'vs') return challenge();
    if (q[0] === 'call') { coop.api.send({ k: 'e', n: q[1] }); ui.toast(MV.calls[q[1]]); } else if (q[0] === 'leave') { link?.bye(); ui.toast('部屋を出ました'); } else if (q[0] === 'help') { hold(false); await assist(); } else { hold(false); await visit(); } return;
  }
  if (link) { if (link.host && await lobby(link.code) === 'close') { link?.bye(); } else if (!link?.host) link?.end(); return; }
  const c = await MV.start(); if (!c) return;
  if (c === 'open') { const L = connect(), w = opened(); MV.busy('部屋をつくっています…', () => L.end()); L.open().catch(() => L.end('中継所につながりません。電波をたしかめてください')); if (await w !== 'open') return; if (await lobby(L.code) === 'close') L.bye(); return; }
  const code = await MV.asking(); if (!code) return; const L = connect(), w = opened(); MV.busy('ともだちの返事を まっています…', () => L.end()); L.join(code).catch(() => L.end('中継所につながりません。電波をたしかめてください')); await w;
}
async function welcomeMate() { const n = guest; guest = null; hold(true); const yes = await ui.choose(`${n}が、部屋に来ました。いっしょに遊びますか？`, [['いっしょに遊ぶ', true, true], ['ことわる', false]]); if (link && !link.answer(yes) && yes) ui.toast(`${n}との通信が切れました`, true); hold(false); }
// ともだちの所へ。塔の中は、自分がのぼれる階まで
const reachable = (p) => { if (DN.onDun(p.x)) { const d = DN.floorOf(p.x, p.z).d; return d.legend ? R.risen(s).includes(d.legend) : St.done(s, d.open); } if (!W.onTower(p.x)) return true; if (!W.canEnter(s)) return false; for (let f = 0; f < W.floorAt(p.x, p.z).i; f++) if (!W.open(s, f)) return false; return true; };
async function visit() {
  const p = coop?.p; if (!p) return; if (!reachable(p)) { sfx('no'); ui.toast(`${coop.name}は、まだ自分が行けない所にいる`); return; }
  if (onIsle(p.x)) await openIsle(); await world.ruins.need(p); await climb({ x: p.x + Math.cos(p.r) * 1.2, z: p.z - Math.sin(p.r) * 1.2, rot: p.r });
}
const aidNow = () => !!coop?.F && link?.state === 'on' && Math.hypot(coop.F.x - hero.p.x, coop.F.z - hero.p.z) < 30;      // ともだちが、近くで戦っている
async function assist() {
  const F = coop?.F; if (!F || mode !== 'walk') return; if (!R.teamSize(s)) { ui.toast('まだ仲間がいないので、戦えない'); return; }
  if (!reachable(F)) { sfx('no'); ui.toast(`${coop.name}は、まだ自分が行けない所で戦っている`); return; }
  const f = foes.list[F.i], own = f && foes.open(f) && f.dead <= 0;      // 自分の物語でも会える相手なら、ふつうの勝ち。まだなら、てつだい
  await fight(own ? f : { d: { kind: F.kind, foes: F.foes, aid: true }, p: { x: F.x, z: F.z }, y: { obj: {} } }, false, false, F);
}
// ---- 対戦。もうしこみから、もう一回まで（決まりは versus.js、画面は vsview.js）。お金・けいけん・体力・物語には さわらない
const popped = (p) => Promise.race([p, new Promise((r) => { pop = () => r(null); })]).finally(() => { pop = null; });      // ひらいている間に もうしこまれたら、とじて知らせる
const woke = () => { vsWake?.(); vsWake = null; }, vsWait = () => new Promise((r) => { vsWake = r; });
const newDuel = (name, host, send) => { const d = new Duel({ name, host, send, free: () => (mode === 'walk' && !guest) || !!pop, onAsk() { sfx('meet'); pop?.(); }, onMatch: woke, onTeam: woke, onBegin: woke, onRematch: woke, onOver: woke,
  onCancel(why, st) { if (st === 'asked' && pop) pop(); ui.toast(VS.WHY(name)[why] || VS.WHY(name).stop, why !== 'stop'); woke(); }, onAgain(y) { vsEnd?.other(y); } }); return d; };
async function challenge() {
  const d = bout; if (!d) return; if (!R.teamSize(s)) { sfx('no'); ui.toast('まだ仲間がいないので、対戦できない'); return; }
  const even = await popped(VS.ask(coop.name)); if (even === null || bout !== d || d.st !== 'idle') return; d.ask((e) => teamOf(s, e), even); MV.busy(`${coop.name}の返事を まっています…`, () => { d.stop(); woke(); });
  while (d.st === 'ask') await vsWait(); if (d.st === 'setup') await versus(d);
}
async function challenged() {
  const d = bout; hold(true); try {
    if (!R.teamSize(s)) { d.answer(false, null, 'team'); ui.toast(`${coop.name}が、対戦を もうしこんできた。仲間ができたら、うけて立とう`); return; }
    const yes = await popped(VS.asked(coop.name, d.even)); if (d.st !== 'asked') return; if (d.answer(yes, (e) => teamOf(s, e))) await versus(d);
  } finally { if (mode === 'talk') hold(false); }
}
async function versus(d) {
  const L = link, face = (k) => ui.art.faces[St.CAST[k].model], me = { name: s.name, face: face(St.lookOf(s)) }, you = { name: d.api.name, face: face(L.mate.look === 'girl' ? 'girl' : 'boy') };
  mode = 'versus'; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true; $('mate').hidden = true;
  const live = () => ['setup', 'go'].includes(d.st); let fought = false;
  while (live()) {
    MV.busy('対戦の したくをしています…', () => { d.stop(); woke(); }); while (d.st === 'setup' && !d.theirs) await vsWait(); if (!live()) break;
    await call([...d.mine.filter(Boolean).map((a) => modelKey(a.id, a.form)), ...d.theirs.filter(Boolean).map((q) => modelKey(q[0], q[1]))]); readySong('rival'); d.set(); while (d.st === 'setup') await vsWait(); if (d.st !== 'go') break;
    $('fade').className = 'on quick'; await wait(260); if (d.st !== 'go') { $('fade').className = 'quick'; break; } ui.closeSheet(); fought = true; const b = d.fight(); music('rival'); mode = 'battle';
    const done = view.start(b, s, { spend() {}, theme: d.theme(), rival: { face: you.face, color: 0xff8a3c }, words: { win: 'しょうり！', lose: 'みんな、たおれてしまった…', draw: 'ふたりとも、たおれた！', void: '対戦は、ここまで' } }); $('fade').className = 'quick'; VS.intro(me, you); view.say('いざ、勝負！');
    const r = await done; VS.hold(0); $('fade').className = 'on quick'; await wait(260); mode = 'versus'; const again = new Promise((go) => { vsEnd = VS.end(r, { me, you, b, score: d.score, up: d.st === 'end' && d.up && link === L }, { again: () => d.more(true), close: () => go(d.more(false)), up: () => d.up }); if (d.again) vsEnd.other(true); });
    view.close(); music(null); $('fade').className = 'quick'; let shut = false; again.then(() => { shut = true; woke(); }); while (!shut && !live()) await vsWait(); vsEnd.remove(); vsEnd = null; if (shut) break;
  }
  if (d.st !== 'idle') d.reset(); dropSong('rival'); tidy(); if (fought) foes.calm(4); ui.closeSheet(); snap = true; $('act').disabled = $('menu').disabled = false; input.enabled = true; mode = 'walk'; refresh();
}
$('mate').onclick = duoSheet;
let duoAt = 0;
function duoTick() {
  const now = performance.now(), dt = Math.min(1, (now - duoAt) / 1000); duoAt = now;      // 重い端末でも知らせがおくれないよう、本当の時間で数える
  if (coop && link?.state === 'on') { const run = hero.speed > 4.6; coop.tick(dt, { x: hero.p.x, z: hero.p.z, r: hero.rot, a: mode !== 'walk' || !hero.speed ? 0 : run ? 2 : 1, m: mode === 'walk' ? 0 : mode === 'battle' ? 2 : 1 }, link.busy); }
  if (bout) { bout.tick(dt); VS.hold(mode === 'battle' ? bout.left : 0, bout.api.name, () => bout?.quit()); } if (mode === 'walk' && guest) welcomeMate(); else if (mode === 'walk' && bout?.st === 'asked') challenged(); chip(); $('rankb').hidden = $('warpb').hidden = !s.partner || mode !== 'walk' || $('play').classList.contains('big'); if (!$('warpb').hidden && hero.p && !H.onHome(hero.p.x)) Warp.visit(s, hero.p); $('mate').hidden = mode !== 'walk' || $('play').classList.contains('big');
}
$('top').addEventListener('pointerdown', () => { if (document.body.classList.contains('cine')) ui.talkNext(); });
$('top').addEventListener('click', () => { if (mode !== 'menu' || !show) return; const k = show.act(); if (k) { sfx(k === 'waza' ? 'smash' : 'hit'); if (k === 'waza') ui.toast(`必殺技「${R.unitOf(s, show.id).waza.name}」`); } });
$('talk').addEventListener('pointerdown', (e) => { e.stopPropagation(); ui.talkNext(); });
$('bottom').addEventListener('pointerdown', (e) => { if ((mode === 'battle' || (mode === 'talk' && !$('play').hidden)) && !$('talk').hidden) { e.preventDefault(); ui.talkNext(); } });
// 大きい地図は、指で動かし、「ひろげる」で近くを見る
const inset = (k) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0;     // 画面の切り欠きの分
let drag = null, slid = 0; const label = () => { $('mapz').textContent = $('play').classList.contains('near') ? 'ぜんたい' : 'ひろげる'; };
$('mapbox').addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; slid = 0; });
$('mapbox').addEventListener('pointermove', (e) => { if (!drag || !$('play').classList.contains('near')) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; slid += Math.hypot(dx, dy); drag = { x: e.clientX, y: e.clientY }; dragLook($('map'), hero.p.x, dx, dy); mapT = 1; });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('mapbox').addEventListener(t, () => { drag = null; });
$('mapz').onclick = () => { const on = $('play').classList.toggle('near'); zoomLook(hero.p, on); label(); sfx(on ? 'ok' : 'back'); mapT = 1; };
$('mapbox').onclick = async (e) => {
  if (mode !== 'walk' || (e.clientX && slid > 9)) return; const big = $('play').classList.contains('big'), m = big && e.clientX ? !H.indoors(hero.p.x) && markAt($('map'), e.clientX, e.clientY, hero.p.x) : null;
  if (m) { if (m.id !== 'town' && !s.seen.includes(m.id)) { sfx('no'); ui.toast(O.lords.some((k) => ruinOf(k).id === m.id && O.stage(s, k) < 3) ? '……ここに、なにかいる気がする' : `${m.name}には、まだ行ったことがない`); } else await fly(m); return; }
  if ($('play').classList.contains('big') && e.clientX) return;      // 地図の何もない所にふれても、閉じない
  const on = $('play').classList.toggle('big'); $('play').classList.remove('near'); openLook(inset('--sat'), inset('--sab')); label(); sfx(on ? 'ok' : 'back'); $('mapbox').setAttribute('aria-label', on ? '大きい地図' : '地図を大きくする'); input.reset(); mapT = 1;
};
$('mapx').onclick = () => $('mapbox').click();      // 名所の位置を持たないので、いつでも閉じる
// 五彩の島。はじめて行く時に、島の絵を作る
async function openIsle() {
  if (!world.isle) {
    loading.open(); loading.paint(0.3); const a = {}; try { const g = await glb('goshiki'); g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); } catch { ui.toast('そめいろ村の絵を読み込めませんでした。かんたんな形で表示しています', true); }
    Object.assign(world.a, a); Object.assign(stage.parts, a); loading.paint(0.5); await wait(60); world.isle = new Isle(world); world.at = null; world.hash = null; world.isle.town.flow(St.flowing(s), true); await settlers(GS.PEOPLE); loading.paint(1); await wait(120); loading.close(); glow();
  } world.isle.town.flow(St.flowing(s), true); world.isle.light(s.party.hp); world.isle.hang(St.belled(s)); }
const boatAt = (p) => PIERS.findIndex((d) => Math.hypot(d.x + 1 - p.x, d.z1 - 2.6 - p.z) < 3.4);
// 渡し舟で、めぐり島と五彩の島を行き来する
async function sail(i) {                                       // i=いまいる島。0=めぐり島 1=五彩の島 2=宵あかり島 3=くろがね島
  mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); $('play').hidden = true; const fog = !St.canSail(s), iron = St.canKuro(s), isles = Object.values(SL.LANDS).filter((l) => !l.gate && St.canSea(s, l.id));
  const list = [i !== 0 && ['めぐり島（めぐり里の港）', 0, true], !fog && i !== 1 && ['五彩の島（五色の鳥がすむ島）', 1, true], iron && i !== 3 && [St.rustOff(s)[2] ? 'くろがね島（鍵打ちの村）' : 'くろがね島（さびに のまれた村）', 3, true], ...isles.filter((l) => l.id !== i).map((l) => [`${l.name}（${l.sub}）`, l.id, true]), i !== 2 && ['宵あかり島（遊び場の島）', 2, true]].filter(Boolean), q = St.stars(s)[0], want = !q ? -1 : SL.onSea(q.x) ? SL.landAt(q.x).id : K.onKuro(q.x) ? 3 : onIsle(q.x) ? 1 : 0;
  if (s.partner && St.goal(s)) { const k = list.findIndex((l) => l[1] === want); if (k >= 0 && want !== i) { const [l] = list.splice(k, 1); list.unshift([`★ ${l[0]}`, ...l.slice(1)]); } }                                        // 物語の行き先を、いちばん上に
  if (fog && i === 0) { $('play').hidden = false; lead(); await ui.say('船頭', '五彩の島は、いまは 海に へんな霧が出ていてね。船を出せるようになったら、門番のダイゴさんに 知らせるよ。'); ui.talkEnd(); $('menu').disabled = false; $('play').hidden = true; }
  const go = await ui.choose('渡し舟で、どこへ行きますか？', [...list, ['やめる', -1]]); ui.closeSheet(); $('play').hidden = false; if (go === -1 || go === false || go === null || go === undefined) { input.enabled = true; mode = 'walk'; return; }
  const p = SL.LANDS[go] ? { ...SL.at(go, SL.START.x, SL.START.z), rot: SL.START.rot } : go === 2 ? { ...Y.at(Y.START.x, Y.START.z), rot: Y.START.rot } : go === 3 ? { ...K.at(K.START.x, K.START.z), rot: K.START.rot } : { x: PIERS[go].x, z: PIERS[go].z1 - 3.5, rot: Math.PI }; areaNow = ''; await climb(p);
  if (go === 2) { if (!Y.book(s).seen) { Y.book(s).seen = true; await touch({ kind: 'tell', lines: ['夜の海に、あかりの島が うかんでいる。', '「宵ふだ屋」で ふだを買って、五つの遊びを たのしもう。ふだは、奥の「景品やぐら」で こうかんできる。'] }); } world.yoi.tint(Y.book(s).lamp); world.yoi.light(!!Y.book(s).lit, true); const w = Y.welcome(s); if (w) { sfx('quest'); await touch({ kind: 'tell', lines: [`桟橋の船頭から、ようこそのしるしに 宵ふだを ${w}枚 もらった！`] }); } save(); }
}
// 見つけた名所へ、ひとっとび
async function fly(m) {
  mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); $('play').hidden = true;
  const go = await ui.choose(`${m.name}へ、とびますか？`, [['とぶ', true, true], ['やめる', false]]); ui.closeSheet(); $('play').hidden = false;
  if (go) { sfx('door'); $('fade').className = 'on quick'; await wait(260); $('play').classList.remove('big', 'near'); const t = m.id === 'town'; await Promise.all([call(keysAt(m)), world.ruins.need(m)]); place(t ? R.START : { x: m.x, z: m.z + ({ tower: 13, lake: 20 }[m.id] || (ruinNear(m.x, m.z, 1) ? 13 : 9)), rot: Math.PI }); foes.calm(3); camState.yaw = camState.tilt = 0; snap = true; $('fade').className = 'quick'; }
  input.enabled = true; mode = 'walk'; if (go) save();
}
// 島をこえて、行ったことのある場所へ
async function warp() {
  if (mode !== 'walk' || $('menu').disabled) return; sfx('ok'); mode = 'menu'; input.enabled = false; input.reset(); hero.play('idle'); $('play').classList.remove('big', 'near');
  const q = await warpSheet(mapInfo()); input.enabled = true; mode = 'walk'; if (q) await leap(q); else save();
}
async function leap(q) { mode = 'talk'; input.enabled = false; await ringOut(); areaNow = ''; const near = q.mark && MARKS.find((m) => m.id === q.id); if (near) await world.ruins.need(near); await climb({ x: q.x, z: q.z, rot: q.rot }); }
// ---- ピンどめした目的地（pins.js）。地図・小さい地図・画面の矢印が、みな これを見る
const whereIs = (id) => { const n = npcs.find((q) => q.d.id === id && !q.away); return n && n.d.x > -2000 ? n.d : null; };
let aimM = null, aimT = 0, aimK = '';
function mission() { const k = `${s.pin}/${s.story?.last}/${mode}`, now = performance.now(); if (!aimM || k !== aimK || now - aimT > 400) { aimM = Pins.pinned(s, hero.p, whereIs); aimT = now; aimK = k; } return aimM; }
const pinTo = (key) => { if (Pins.pin(s, key)) { aimM = null; ui.hud(s, mission(), ''); save(); } };
const mapInfo = () => ({ me: { face: ui.art.faces[St.CAST[St.lookOf(s)].model], x: hero.p.x, z: hero.p.z, on: !W.onTower(hero.p.x) && !U.onDeep(hero.p.x) && !H.onHome(hero.p.x) }, pin: pinTo,
  data: () => { const missions = Pins.list(s, hero.p, whereIs).map((m) => ({ ...m, way: Pins.way(s, hero.p, m.spots[0]) })), m = missions.find((q) => q.key === Pins.keyOf(s)) || missions[0]; return { missions, pin: m.key, lands: Warp.list(s, hero.p, m.spots.slice(0, 1).map(Pins.outside)) }; } });
$('goal').onclick = () => { if (mode === 'walk' && !$('menu').disabled) openMenu('ちず'); };
// 行き先の しるし。見えている時は その上に、見えない時は 画面のはしに、向きと きょりを出す
const wayV = new THREE.Vector3(); let wayT = 9, wayO = null, wayS = '';
function wayMark(dt) {
  const e = $('way'), on = mode === 'walk' && !$('play').classList.contains('big') && !seek; if (!on) { e.hidden = true; wayT = 9; return; }
  if ((wayT += dt) > 0.15) { wayT = 0; const l = goals().filter((o) => !o.side); wayO = l.sort((a, b) => Math.hypot(a.x - hero.p.x, a.z - hero.p.z) - Math.hypot(b.x - hero.p.x, b.z - hero.p.z))[0] || null; const m = mission(); ui.hud(s, m, Pins.way(s, hero.p, m.spots[0])); }
  const d = wayO ? Math.hypot(wayO.x - hero.p.x, wayO.z - hero.p.z) : 0; if (!wayO || d < (DN.onDun(wayO.x) && DN.floorOf(wayO.x, wayO.z).d.legend ? 10 : 3.2)) { e.hidden = true; return; } e.hidden = false; const b = $('top').getBoundingClientRect(), W_ = b.width, H_ = b.height;
  wayV.set(wayO.x, heightAt(wayO.x, wayO.z) + (St.current(s)?.gang ? 3.75 : 2.7), wayO.z); const ahead = wayV.clone().applyMatrix4(cam.matrixWorldInverse).z < -0.5; wayV.project(cam); let x = (wayV.x / 2 + 0.5) * W_, y = (0.5 - wayV.y / 2) * H_; const L = 34, T = 150, B = H_ - 90, inside_ = ahead && x > L && x < W_ - L && y > 96 && y < B;
  if (!inside_) { const dx = wayO.x - hero.p.x, dz = wayO.z - hero.p.z, c = Math.cos(camState.yaw), n = Math.sin(camState.yaw), rx = dx * c - dz * n, up = -dx * n - dz * c, a = Math.atan2(rx, up), cx = W_ / 2, cy = (T + B) / 2, k = Math.min((cx - L) / Math.max(1e-3, Math.abs(Math.sin(a))), (B - T) / 2 / Math.max(1e-3, Math.abs(Math.cos(a)))); x = cx + Math.sin(a) * k; y = cy - Math.cos(a) * k; e.style.setProperty('--a', `${a}rad`); }
  if (x > W_ - 84) y = Math.max(y, T - 14); else if (x < 84) y = Math.max(y, 84);      // 上のボタンの下に かくれない
  e.classList.toggle('off', !inside_); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const q = `${Math.round(d)}m`; if (q !== wayS) { wayS = q; e.lastElementChild.textContent = q; }
}
// 鍵の輪が ひろがって、景色がかわる
const ringOut = () => new Promise((r) => { const w = ui.el('div'); w.id = 'warpfx'; w.innerHTML = `<i></i><i></i><i></i><div>${Array.from({ length: 6 }, (_, i) => `<span style="--i:${i}">${keySvg(s.party.order[i] || s.partner || 'chochiko')}</span>`).join('')}</div>`; ($('app') || document.body).append(w); sfx('quest'); setTimeout(r, 620); setTimeout(() => w.remove(), 1500); });
$('warpb').onclick = () => warp();
$('act').onclick = () => { if (mode === 'walk') { if (near) speak(near); else if (tw) touch(tw); else if (spotNow) hunt(spotNow); else if (boatNow >= 0) sail(boatNow); else if (aidNow()) { sfx('ok'); assist(); } } };
// ---- 進化。レベルがとどいた子から、野か里に立っている時に1段ずつ
async function cineOn() {                                      // 進化と解放は全画面で見せる
  mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true; $('play').classList.remove('big');
  $('fade').className = 'on quick'; await wait(260); music(null); document.body.classList.add('cine'); resize();
}
async function cineOff() {
  ui.talkEnd(); $('fade').className = 'on quick'; await wait(260); shotOf = null; $('burst').hidden = true; document.body.classList.remove('cine'); present(null); ui.closeSheet(); resize(); $('menu').disabled = false; input.enabled = true; snap = true; mode = 'walk'; areaNow = ''; refresh(); $('fade').className = 'quick';
}
// 勝った! 画面いっぱいの表彰台で、もらった物と成長を見せる
async function victory(r, was, allies) {
  const top = podium(allies); won = new Winners(top.map((id) => ({ id, form: R.formOf(s, id) }))); $('fade').className = 'on quick'; await wait(140); document.body.classList.add('won');
  const p = ui.resultPanel(s, r, was, top[0], (box) => { won.box = box; resize(); }); $('fade').className = 'quick'; await p; $('fade').className = 'on quick'; await wait(140); won.close(); won = null; document.body.classList.remove('won'); resize(); $('fade').className = 'quick';
}
async function burst(id, form) {
  const bu = $('burst'); bu.style.setProperty('--c', '#' + UNITS[id].wisp[1].toString(16).padStart(6, '0')); bu.className = ''; bu.hidden = false; bu.offsetWidth; bu.className = 'on';
  await show.evolve(form, () => { bu.className = 'bang'; });
}
// ---- 組がそろうと、大将の遺跡がめざめる。鍵が鳴り、遠くの遺跡に光の柱が立つ
const rack = (L, on) => { const g = $('keyget'); if (on) g.innerHTML = L.need.map((k) => keySvg(k)).join(''); g.classList.toggle('three', on); g.classList.toggle('many', on && L.need.length > 3); g.hidden = !on; };
const guestT = {}; let shotOf = null;                                             // いま写している遺跡
async function awaken(id) {
  const L = legendOf(id), u = ruinOf(id); await cineOn(); lightRuins(R.waiting(s).filter((k) => k !== id));
  foes.lords = foes.lords.filter((k) => k !== id); await world.ruins.need(u, 1); shotOf = { u, t: 0 }; snap = true; ui.sheet(); $('fade').className = 'quick'; sfx('quest'); rack(L, true);
  await ui.say('', `${L.need.length > 3 ? L.group : L.need.map((k) => UNITS[k].name).join('・')}がそろった。${L.bells}の鍵が、ひとりでに鳴りはじめた……！`); rack(L, false);
  sfx('warn'); lightRuins(); await ui.say('', L.sky); sfx('clear'); await ui.say('', `「${u.name}」が、めざめた！`); await ui.say('', '石のしるしの まん中に、ふしぎな入り口が ひらいた。……この むこうに、だれかがいる！');
  await cineOff(); note([]);
}
// ---- そろう前の匂わせ。組の子が1体ふえるたびに、遠くの遺跡で なにかが動く
async function stirred(o) {
  const L = legendOf(o.id), u = ruinOf(o.id); await cineOn(); await Promise.all([world.ruins.need(u, 1), call([modelKey(o.id)])]); shotOf = { u, t: 0, low: true }; snap = true; ui.sheet(); $('fade').className = 'quick';
  rack({ need: L.need.filter((k) => k in s.party.hp) }, true); sfx('orb'); await ui.say('', `${o.n > 1 ? `${o.n}本の` : ''}鍵が、かすかにふるえている……。`); rack({ need: [] }, false);
  omens.force = o.id; sfx('omen'); await ui.say('', o.look); if (o.id === 'quadra') sfx('quake'); await ui.say('？？？', o.voice); omens.force = null; sfx('orb');
  await ui.say('', `${L.group}　${o.n}／${o.need}　……のこりが そろう時、なにかが起きる。`); await cineOff(); save(true); note([]);
}
// 宿で見る夢。くらやみの中に、影が立つ
async function dreamOf(d) {
  await cineOn(); document.body.classList.add('dream'); await call([modelKey(d.id)]); present(d.id, false, true); ui.sheet(); $('fade').className = ''; sfx('omen');
  await ui.say('', 'その夜、ふしぎな夢を見た。'); await ui.say('', d.look); await ui.say('？？？', d.voice); ui.talkEnd(); await cineOff(); document.body.classList.remove('dream');
}
// ---- 六灯の塔。はじめて入る時に、中を作る
async function openTower() {
  if (world.tower) { world.tower.set(s); return; }
  loading.open(); loading.paint(0.3); let a = {};
  try { const g = await glb('tower'); g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); } catch { ui.toast('塔の絵を読み込めませんでした。かんたんな形で表示しています', true); }
  Object.assign(world.a, a); loading.paint(0.8); await wait(40); world.tower = new Tower(world, world.a, s); world.tower.snap(); loading.paint(1); await wait(120); loading.close();
}
// 家の中。はじめて入る時に読みこむ
async function openHomes() {
  if (world.homes) return; loading.open(); loading.paint(0.3); const a = { ...(await needTown()) };
  try { const g = await glb('home'); g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); } catch { ui.toast('家の中の絵を読み込めませんでした。かんたんな形で表示しています', true); }
  loading.paint(0.8); await wait(40); world.homes = new Homes(world, a); loading.paint(1); await wait(120); loading.close();
}
// ---- お金で育つ みなみ通りと、めぐり手の家（money.js）。部品は、はじめて いる時に1度だけ読む
let townP = null;
const needTown = () => (townP ??= glb('town').then((g) => { const a = {}; g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); world.street.ready(a, s); return a; }).catch(() => { townP = null; ui.toast('通りの絵を読み込めませんでした。かんたんな形で表示しています', true); world.street.ready({}, s); return {}; }));
// 家の中の並びを、いまの記録に合わせる
function mineSet() { Object.assign(H.MINE, M.interior(s), { off: !M.built(s, 'house') }); world.homes?.renew(H.MINE); }
const dawnAll = () => { s.gift = false; Y.dawn(s); M.dawn(s); world.street.set(s); pals.next(); };
const busyOn = () => { mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true; }, busyOff = () => { $('menu').disabled = false; input.enabled = true; mode = 'walk'; refresh(); };
const shopping = async (id) => { await Mui.shop(s, id, (k, n) => result(R.buy(s, k, id, n), 'buy')); save(); };
const polishing = async () => { await Mui.polish(s, (k) => { const r = M.polish(s, k, R.kindsOf(s)); if (r.ok) { save(true); sfx('orb'); } return result(r, 'buy'); }); };
// 普請: えらぶと画面を閉じて、建つところを見せる
async function building() {
  await needTown(); const id = await Mui.works(s, (k) => { const r = M.build(s, k); if (!r.ok) { result(r); return null; } save(true); return 'close'; }); if (!id) return;
  const w = M.workOf(id), st = id === 'street'; $('fade').className = 'on quick'; await wait(260); $('play').hidden = true; document.body.classList.add('cine'); resize(); hero.obj.visible = false; shotOf = st ? { t: 0, view: (l, e, k) => { const u = Math.min(1, k / 3), q = u * u * (3 - 2 * u); l.set(0.4, 0.6, 23 + q * 8); e.set(5 - q * 3, 9, 36 + q * 9); } } : { t: 0, view: (l, e, k) => { const a = 0.5 - Math.min(1, k / 3) * 0.5; l.set(w.x, 1.5, w.z); e.set(w.x + Math.sin(a) * 11, 6.2, w.z + Math.cos(a) * 12); } }; snap = true; mineSet(); $('fade').className = 'quick'; await wait(500);
  sfx('quake'); world.street.set(s, id); await wait(700); sfx('clear'); await wait(900); await ui.say('棟梁のゲンザ', st ? 'できたぞ！ 石だたみの みなみ通りだ。ここから、どんどん にぎやかに していこう！' : `できたぞ！ 「${w.name}」だ。行って、見てやってくれ！`); ui.talkEnd();
  $('fade').className = 'on quick'; await wait(260); shotOf = null; snap = true; document.body.classList.remove('cine'); resize(); $('play').hidden = false; $('fade').className = 'quick';
}
const SONGS = [['town', 'めぐり里の曲', () => true], ['field', 'そよぎ野の曲', () => true], ['kuro', 'くろがね村の曲', (b) => b('kuro')], ['yoi', '宵あかり島の曲', (b) => b('yoi')], ['kaze', 'かざおり島の曲', (b) => b('kaze')], ['hono', 'ほむら谷の曲', (b) => b('hono')], ['yuki', 'しろあかり峰の曲', (b) => b('yuki')]];
// 通りの物にふれる
async function work(q, say) {
  const { w } = q; hero.rot = Math.atan2(w.x - hero.p.x, w.z - hero.p.z);
  if (q.kind === 'lot') { await say('なわで かこった空き地だ。', `棟梁のゲンザに ${w.price}Gで たのむと、「${w.name}」が建つらしい。`); return; }
  if (w.id === 'bath') { R.healParty(s); sfx('heal'); refresh(); save(true); ui.toast('ぽかぽかの足湯で、みんなの傷がなおった！'); return; }
  if (w.id === 'field') { const g = M.harvest(s); if (!g) { await say('ふかふかの土から、小さな芽が 顔を出している。', 'あしたの朝には、みのりそうだ。'); return; } sfx('buy'); hero.play('cheer'); world.street.set(s); refresh(); save(true); await say(`${Object.entries(g).map(([k, n]) => `${ITEMS[k].name}×${n}`).join('、')}が みのった！`); return; }
  if (w.id === 'market') { busyOn(); sfx('ok'); await shopping('market'); busyOff(); return; }
  if (w.id === 'cat') { const g = M.pat(s); if (!g) { await say('まねき狸の おなかは、つるつるで ひんやりしている。', 'きょうの おこづかいは、もうもらった。またあした なでよう。'); return; } sfx('buy'); refresh(); save(true); await say(`ちゃりーん！ まねき狸の足もとに、${g}ゴールドが おちてきた！`); return; }
  // 花火。明るいうちは、夜まで待つ
  busyOn(); if (D.partOf(s.clock) !== 'night') { const yes = await ui.choose('花火は、夜空でこそ うつくしい。夜まで待って、打ちあげますか？', [['夜まで待つ', true, true], ['やめておく', false]]); ui.closeSheet(); if (!yes) { busyOff(); return; } $('fade').className = 'on'; await wait(900); s.clock = D.EVENING; part = null; }
  $('fade').className = 'on quick'; await wait(260); $('play').hidden = true; document.body.classList.add('cine', 'scene'); resize(); shotOf = { t: 0, view: (l, e, k) => { const u = Math.min(1, k / 2.5), q = u * u * (3 - 2 * u); l.set(1.5, 6 + q * 9, 4); e.set(2, 4.4, 50); } }; snap = true; $('fade').className = 'quick'; await wait(700);
  world.street.fireworks((big) => sfx(big ? 'quake' : 'beat')); for (let i = 0; i < 300 && world.street.fire.busy; i++) await wait(100);
  $('fade').className = 'on quick'; await wait(260); shotOf = null; snap = true; document.body.classList.remove('cine', 'scene'); resize(); $('play').hidden = false; $('fade').className = 'quick'; busyOff(); save(true);
}
// 家の中の物にふれる
async function mine(o, say) {
  const who = R.keysOf(s), pal = s.party.order.filter(Boolean), pick = (l) => l[Math.floor(Math.random() * l.length)];
  if (o.id === 'nook') { busyOn(); sfx('ok'); await Mui.furniture(s, (id) => { const r = M.furnish(s, id); if (result(r, 'buy')) { mineSet(); save(true); } }); busyOff(); return; }
  if (o.id === 'bed' || o.id === 'clock') {
    busyOn(); const bed = o.id === 'bed', c = await ui.choose(bed ? 'じぶんのベッドで 休みますか？ 仲間みんなが元気になり、ここまでを記録します。' : 'からくり時計の針を、どこへ まわしますか？', [[bed ? '朝までねる' : '朝へ', 'day', true], ...(bed ? [] : [['夕方へ', 'dusk']]), [bed ? '夜まで休む' : '夜へ', 'night'], ['やめる', null]]); ui.closeSheet();
    if (c) { $('fade').className = 'on'; sfx(bed ? 'inn' : 'turn'); await wait(bed ? 1700 : 700); if (bed) R.healParty(s); s.clock = c === 'day' ? D.MORNING : c === 'dusk' ? 240 : D.EVENING; part = null; if (bed && c === 'day') dawnAll(); save(true); $('fade').className = ''; ui.toast(bed ? 'ぐっすりねむった！ みんな元気いっぱい！' : { day: '朝に なった', dusk: '夕方に なった', night: '夜に なった' }[c]); } busyOff(); return;
  }
  if (o.id === 'horn') { busyOn(); sfx('ok'); const b = (k) => (s.been || []).some((q) => q.split(':')[0] === k); await Mui.songs(s, SONGS.filter(([, , f]) => f(b)), () => M.mineOf(s).song || 'town', (id) => { s.mine.song = id; sfx('ok'); fieldMusic(id); save(); }); busyOff(); return; }
  sfx('ok');
  if (o.id === 'sofa') { const k = pick(pal.length ? pal : who), u = k && R.unitOf(s, k); await say(u ? `${u.name}が、となりに ちょこんと すわった。${pick(['いっしょに ひなたぼっこを した。', '鍵が ちりんと鳴って、うれしそうだ。', 'うとうと……。ねむってしまったみたい。', 'つぎは どこへ行こう？ そんな顔を している。'])}` : 'ふかふかだ。'); return; }
  if (o.id === 'plush') { hero.play('cheer'); await say('ぎゅーっ！ ……おひさまと、だんごの においがする。'); return; }
  if (o.id === 'tank') { await say(pick(['だいだい色の魚が、ガラスのむこうから こちらを見ている。', '白い魚の背中に、赤い もよう。……ハートに、見えなくもない。', '黄色い魚が、くるりと 宙がえりした！'])); return; }
  if (o.id === 'scope') { const l = [['kuro', '赤いさびの島に、たたら場の けむりが 見える。'], ['isle', '五つの色の森が、海のむこうに うかんでいる。'], ['kaze', '砂あらしの中で、大きな風車が まわっている。'], ['hono', '谷の底が、まっ赤に もえている。'], ['yuki', '雲の上に、白い峰が つきだしている。'], ['hoshi', '空の まんなかを、星がひとつ ながれた。']].filter(([k]) => (s.been || []).some((b) => b.split(':')[0] === k)); await say(l.length ? pick(l)[1] : '海のむこうに、ぼんやりと 島の影が見える。いつか、行ってみたい。'); return; }
  if (o.id === 'rack') { const n = R.kindsOf(s).length, all = Object.keys(KEYS).length, up = Object.values(s.polish || {}).filter((v) => v >= M.POLISH.length).length; await say(`あつめた鍵は、${n}種類。ぜんぶで ${all}種類あるという。${up ? `まばゆく みがきあげた鍵は、${up}本。` : 'みがけば、もっと光りそうだ。'}`); return; }
  if (o.id === 'gold') { hero.play('cheer'); await say('六つの玉が、くるくると 光をなげかける。', 'これだけの ゴールドを、ひとりの子どもが あつめたのだ。……まさに、カギキング！'); }
}
// あわいの大空洞。はじめて おりる時に読みこむ
const deepSet = () => { if (!world?.deep) return; const d = world.deep; d.set(St.pillars(s), St.asleep(s)); if (St.woken(s)) d.wake(); };
async function openDeep() {
  if (!world.deep) {
    loading.open(); loading.paint(0.3); const a = {}; try { const g = await glb('deep'); g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); } catch { ui.toast('大空洞の絵を読み込めませんでした。かんたんな形で表示しています', true); }
    if (St.asleep(s)) await call(['kouten']); loading.paint(0.8); await wait(40); Object.assign(stage.parts, { dp_low: a.dp_low, dp_cliff: a.dp_cliff }); world.deep = new Deep(world, a); loading.paint(1); await wait(120); loading.close();
  }
  if (St.asleep(s)) await call(['kouten']); deepSet();
}
// くろがね村。はじめて船でわたる時に読みこむ
const villagers = [];
async function openKuro() {
  readySong('kuro');
  await call(K.PALS.map((q) => modelKey(q.id, q.form))); if (world.kuro) { kuroSet(!world.kuro.busy); return; }
  loading.open(); loading.paint(0.2); const a = {}; try { const g = await glb('kuro'); g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); } catch { ui.toast('くろがね村の絵を読み込めませんでした。かんたんな形で表示しています', true); }
  loading.paint(0.6); await wait(40); world.kuro = new Kuro(world, a); Object.assign(stage.parts, a, { rust: world.kuro.arena });
  const made = await Promise.all(K.PEOPLE.map((d) => glb(d.model, true).catch(() => null))); K.PEOPLE.forEach((d, i) => { const m = made[i]; if (m && d.dye) redye(m.scene, d.dye); const p = new Person(m, m ? cast.boy.clips : [], 0x6c5aa8); p.d = { ...d }; p.rot = d.rot; p.obj.position.set(d.x, heightAt(d.x, d.z), d.z); p.play('idle'); villagers.push(p); npcs.push(p); });
  kuroSet(true); loading.paint(1); await wait(120); loading.close();
}
// 物語の進みを、村の色・人の名前・野の妖へ うつす
function kuroSet(now) {
  const off = St.rustOff(s); foes.kuro = off.indexOf(false); world.kuro?.set(off, now);
  for (const p of villagers) { const on = K.awake(p.d, off); p.d.name = K.nameOf(K.PEOPLE.find((q) => q.id === p.d.id), off); p.d.stay = on; p.numb = !on; world.kuro.dull(p.obj, !on); }
}
// 主人公と相手を、横から ならべて見る。side=どちら側から low=目の高さ
const pairView = (x, z, far, up, side = 1) => { const a = Math.atan2(x - hero.p.x, z - hero.p.z) + side * 1.25, mx = (x + hero.p.x) / 2, mz = (z + hero.p.z) / 2, y = (heightAt(x, z) + heightAt(hero.p.x, hero.p.z)) / 2; return { t: 0, view: (l, e) => { l.set(mx, y + up, mz); e.set(mx - Math.sin(a) * far, Math.max(y + up + 0.7, heightAt(mx - Math.sin(a) * far, mz - Math.cos(a) * far) + 1.2), mz - Math.cos(a) * far); } }; };
// しずめた妖のそばへ、つながりのある人が かけつけている
function reunite(q, back) { if (!K.onKuro(q.x) && !DN.onDun(q.x)) return; const p = villagers.find((n) => n.d.zone === ['sabi2', 'sabi3', 'sabi4'].indexOf(q.boss)); if (!p) return; const at = back ? K.PEOPLE.find((n) => n.id === p.d.id) : null, a = Math.atan2(hero.p.x - q.x, hero.p.z - q.z), x = at ? at.x : q.x + Math.sin(a + 0.75) * 2.7, z = at ? at.z : q.z + Math.cos(a + 0.75) * 2.7; Object.assign(p.d, { x, z, rot: at ? at.rot : Math.atan2(q.x - x, q.z - z) }); p.rot = p.d.rot; p.obj.position.set(x, heightAt(x, z), z); }
// さびが落ちる場面。その言葉のところで、村を高い所から見わたす
const kuroLines = (q, lines) => {
  const k = ['c2-d', 'c3-d', 'c4-e'].indexOf(q.id); if (k < 0 || lines !== q.win || !world.kuro) return null; const i = lines.findIndex((l) => /もどっていく|落ちていく/.test(l));
  return { [i]: async () => { $('fade').className = 'on quick'; await wait(260); away = K.onKuro(hero.p.x) ? null : 'kuro'; if (k === 1) world.isle?.hang(true); const c = K.LAIRS[k], [dx, dz] = [[1, 0.9], [-1, 0.9], [0.25, 1]][k]; shotOf = { t: 0, view: (l, e, t) => { const u = Math.min(1, t / 5), g = u * u * (3 - 2 * u); e.set(K.KX + c.x + dx * (23 + 15 * g), 19 + 12 * g, c.z + dz * (28 + 13 * g)); l.set(K.KX + c.x * 0.8, 2, c.z + (k === 2 ? 4 : -2)); } }; snap = true; document.body.classList.add('cine', 'scene'); resize(); $('fade').className = 'quick'; await wait(450); sfx('clear'); world.kuro.set(world.kuro.off.map((v, j) => v || j === k)); for (const p of villagers) if (p.d.zone === k) { world.kuro.dull(p.obj, false); p.numb = false; } await wait(1600); },
    [i + 1]: async () => { await wait(900); $('fade').className = 'on quick'; await wait(260); away = null; shotOf = null; snap = true; document.body.classList.remove('cine', 'scene'); resize(); $('fade').className = 'quick'; } };
};
// 大水門から 水が走る場面。水の先頭を、上から 追いかける
const flowLines = (q, lines) => (!q.water || lines !== q.lines || !world.isle ? null : {
  [q.water]: async () => { const at = (u) => GS.CANAL[Math.min(GS.CANAL.length - 1, Math.max(0, Math.round(u * (GS.CANAL.length - 1))))]; shotOf = { t: 0, view: (l, e, t) => { const [x, z] = at(0.04 + 0.5 * Math.min(1, t / 4.6)); l.lerp(new THREE.Vector3(x, 0.6, z), t ? 0.12 : 1); e.set(l.x + 5.5, 11.5, l.z + 10.5); } }; snap = true; for (const n of npcs) if (n.tag) n.tag.visible = false; await wait(350); sfx('quake'); sfx('splash'); world.isle.town.flow(true); setTimeout(() => sfx('clear'), 3300); await wait(1500); },
  [q.water + 2]: async () => { await wait(500); shotOf = null; snap = true; badge(); } });
async function kuroPal(id) {
  const g = world.kuro.pals.find((o) => o.q.id === id), x = K.KX + g.q.x; g.y.cheer(); focus = { obj: g.y.obj, iron: true, d: { x, z: g.q.z } }; hero.rot = Math.atan2(x - hero.p.x, g.q.z - hero.p.z); mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); shotOf = pairView(x, g.q.z, 8.6, 1.5); snap = true;
  for (const l of St.forgot(s) ? ['おまえさん……。どこかで、名前を よんでくれた 気がするんだけどな。'] : g.q.say) await ui.say(g.q.name, l); ui.talkEnd(); focus = null; shotOf = null; snap = true; input.enabled = true; mode = 'walk';
}
// 章ごとの島。はじめて船でわたる時に、その島の物だけ読みこむ
const LOSTSEA = ['おや、旅の人かい。この島は、はじめてかな。', '……へんだな。会ったことが ある気がするのに、名前が 出てこない。'];
const glowTexture = () => (world.glowTex ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), o = q.createRadialGradient(64, 64, 2, 64, 64, 64); o.addColorStop(0, '#ffffffc0'); o.addColorStop(0.4, '#ffffff44'); o.addColorStop(1, '#ffffff00'); q.fillStyle = o; q.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })());
let away = null;                                                                  // 主人公がいない島を 写している間の、その島
const seaNow = () => { const l = mode === 'title' ? null : SL.landAt(hero.p.x); return l && world.seas[l.id]; };
async function settlers(list, ends) { const made = await Promise.all(list.map((d) => glb(d.model, true).catch(() => null))); list.forEach((d, i) => { const m = made[i]; if (m && d.dye) redye(m.scene, d.dye); const p = new Person(m, m ? cast.boy.clips : [], 0x6c5aa8); p.d = { ...d }; p.rot = d.rot; p.obj.position.set(d.x, heightAt(d.x, d.z), d.z); p.obj.rotation.y = d.rot; p.play('idle'); npcs.push(p); ends?.push(p); }); }
// むすび扉。くぐれるようになった扉を、本島の野に立てる
const knotOpen = () => (s.partner ? SL.GATES.filter((g) => St.canSea(s, g.id)) : []);
let knotJob = null; const knots = {};
const knotParts = () => (knotJob ??= glb('sea_door').then((g) => { const o = {}; g.scene.traverse((q) => { if (q.isMesh) o[q.name] = q.geometry; }); world.knot = o; }).catch(() => { knotJob = null; }));
async function raiseKnots() {
  if (!knotOpen().length) return; await knotParts(); const open = knotOpen();
  for (const g of SL.GATES) { const on = open.includes(g), k = knots[g.id]; if (on && !k) { const o = knotDoor(world.knot, glowTexture()); if (!o) continue; o.position.set(g.x, heightAt(g.x, g.z), g.z); o.rotation.y = g.rot; scene.add(o); const r = { x: g.x, z: g.z, r: 1.3 }; world.rounds.push(r); knots[g.id] = { o, r }; } else if (!on && k) { scene.remove(k.o); world.rounds.splice(world.rounds.indexOf(k.r), 1); delete knots[g.id]; } }
}
const knotAt = (p) => { const g = Object.keys(knots).map((id) => SL.GATES.find((q) => q.id === id)).find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 3.2); return g ? { kind: 'knot', id: g.id, text: '扉を くぐる', d: 0.6 } : null; };
async function openSea(id) {
  if (SL.LANDS[id].song) readySong(SL.LANDS[id].song);
  if (world.seas[id]) return; if (SL.LANDS[id].gate) await knotParts(); const l = SL.LANDS[id]; loading.open(); loading.paint(0.15); await wait(40); const a = {};
  try { const g = await glb(`sea_${l.file}`); g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); } catch { ui.toast(`${l.name}の絵を読み込めませんでした。かんたんな形で表示しています`, true); }
  loading.paint(0.55); await wait(40); world.seas[id] = new Sea(world, l, a); Object.assign(stage.parts, a); loading.paint(0.8);
  await settlers([...SL.people(l), ...SL.MASTERS.filter((m) => m.land === id).map((m) => ({ ...m, master: true, stay: true }))]); loading.paint(1); await wait(120); loading.close();
}
// 島の強者、輪守との 6体対6体。勝つと「しるし」がもらえる
async function masterTalk(n) {
  const m = SL.masterOf(n.d.id), old = SL.beaten(s, m.id), lv = SL.rematch(s, m, R.teamLv(s)), say = async (l) => { for (const t of St.read(s, l.map((x) => '|' + x))) await ui.say(m.name, t[1]); };
  lead(); n.busy = true; n.play('talk'); focus = n; badge(); if (St.forgot(s)) { await say([LOSTSEA[1], 'でも、きみの輪の音は いい。……それだけは、わかるよ。']); n.busy = false; n.play('idle'); unlead(); return; } if (!old) sfx('meet'); await say(old ? m.again : m.lines); ui.sheet();
  const go = R.teamSize(s) && await ui.choose(`${m.name}と、6体どうしの勝負（相手は レベル${lv}）`, [['勝負する！', true, true], ['したくしてくる', false]]); ui.closeSheet(); n.play('idle'); if (!go) { n.busy = false; unlead(); return; }
  n.busy = false; unlead(); save(true); readySong('master'); await call(m.foes.map((k) => modelKey(k)));
  const r = await fight({ d: { kind: m.foes[0], foes: m.foes, lv, rival: m.name, gain: 0.6, tough: old ? [0.8, 0.8] : m.tough, ring: { name: m.name, style: m.style }, look: { face: ui.art.faces[m.model], color: m.color }, song: 'master' }, p: { ...hero.p }, y: { obj: {} } }, false);
  if (r === 'lose') { return; } if (r !== 'win') return;
  lead(); n.busy = true; n.play('talk'); focus = n; const got = SL.winMaster(s, m.id); save(true); await say(got.first ? m.win : m.again2 || ['いい輪だった！ また、いつでも おいで。']);
  if (got.first) { const g = $('keyget'); g.innerHTML = markSvg(m.id); g.hidden = false; g.classList.remove('three', 'many'); sfx('clear'); hero.play('cheer'); hero.mood = 2; await ui.say('', `${m.name}から「${m.mark}」と ${got.gold}ゴールドを もらった！`); g.hidden = true; hero.mood = 0; hero.play('idle'); } else { sfx('buy'); await ui.say('', `${got.gold}ゴールドを もらった！`); }
  n.busy = false; n.play('idle'); unlead(); refresh(); save(true);
}
// 宵あかり島。はじめて船でわたる時に読みこむ
async function openYoi() {
  readySong('yoi');
  await call(Y.GUESTS.map(([id]) => modelKey(id)));
  if (world.yoi) return; loading.open(); loading.paint(0.3); const a = {};
  try { const g = await glb('yoi'); g.scene.traverse((q) => { if (q.isMesh) a[q.name] = q.geometry; }); } catch { ui.toast('宵あかり島の絵を読み込めませんでした。かんたんな形で表示しています', true); }
  loading.paint(0.8); await wait(40); world.yoi = new Yoi(world, a); world.yoi.boom = (big) => sfx('boom', big ? 0 : 1); world.yoi.tint(Y.book(s).lamp); world.yoi.light(!!Y.book(s).lit, true); loading.paint(1); await wait(120); loading.close();
}
// 遊びの店。全画面でひらき、とじたら広場へもどる
async function yoiPlay(id) {
  mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); sfx('ok'); const q = Y.SHOPS.find((o) => o.id === id); hero.rot = Math.atan2(Y.YX + q.x - hero.p.x, q.z - hero.p.z);
  const r = await playYoi(id, { s, save, sfx, toast: ui.toast, lamp: () => world.yoi?.tint(Y.book(s).lamp) }); if (r === 'meet') { await foxComes(); return; } refresh(); if (r === 'lit' || r === 'fire') await fireworks(r === 'lit'); input.enabled = true; mode = 'walk';
}
// 花火を見上げる。lit=すべての印が そろい、大提灯に灯がともった時
async function fireworks(lit) {
  $('fade').className = 'on quick'; await wait(260); $('play').hidden = true; document.body.classList.add('cine', 'scene'); resize(); $('fade').className = 'quick'; shotOf = { t: 0, view: (l, e, k) => { const u = Math.min(1, k / 2.5), q = u * u * (3 - 2 * u); l.set(Y.YX, 8 + q * 7, -16); e.set(Y.YX, 5 - q * 2, 15 + q * 6); } }; snap = true; await wait(900);
  if (lit) { world.yoi.light(true); sfx('quest'); ui.toast('島の大提灯に、灯が ともった！'); await wait(1500); } world.yoi.fete(lit ? 15 : 7); for (let i = 0; i < 300 && world.yoi.busy; i++) await wait(100);
  $('fade').className = 'on quick'; await wait(260); shotOf = null; snap = true; document.body.classList.remove('cine', 'scene'); resize(); $('fade').className = 'quick'; if (lit) { await ui.say('景品やぐらの ぬし', '五つの遊びを、ぜんぶ きわめたね。この灯りは、きみのために ともそう。'); await ui.say('', `「${ITEMS.yoiaruji.name}」を うけとった！`); ui.talkEnd(); } $('play').hidden = false; save();
}
// 面のかけらが つながって、カケガネがあらわれる
async function foxComes() {
  const id = 'kakegane'; await cineOn(); await call([modelKey(id)]); stage.setArena('yoi'); present(id); $('unit').hidden = true; show.hide(true); music(null); ui.sheet(); $('fade').className = 'quick'; sfx('omen');
  await ui.say('', '五つのかけらが、すいつくように つながった。白い きつねの面が、ふわりと うきあがる……。'); await ui.say('？？？', 'コン、コン。……この面を なおしたのは、きみかい？'); sfx('quake'); $('fade').className = 'on quick'; await wait(240); show.hide(false); $('fade').className = 'quick'; sfx('clear');
  await ui.say(UNITS[id].name, 'ぼくは カケガネ。扉をとじる「掛けがね」にして、いちど かけたら ひかない、宵の きつねさ。'); await ui.say(UNITS[id].name, UNITS[id].friend);
  const g = $('keyget'); g.innerHTML = keySvg(id); g.hidden = false; sfx('quest'); await ui.say('', `「${KEYS[id].name}」を手に入れた！　${UNITS[id].name}が 仲間になった！`); await ui.say('', KEYS[id].promise); g.hidden = true; ui.talkEnd(); await cineOff(); stage.setArena(null); save(true);
}
// 島のダンジョン。島そのものも読んでおく（物語で、島の景色を写すため）
let liftY = 0; const cave = dunPlay({ s: () => s, hero: () => hero, world: () => world, ui, sfx, wait, glb, loading, parts: (a) => Object.assign(stage.parts, a), add: R.add, climb: (p, up) => climb(p, up), refresh: () => refresh(), save, may: (d) => (d.legend ? R.risen(s).includes(d.legend) : St.done(s, d.open)), won: (d) => !d.legend && St.done(s, d.last), lift: (y) => { liftY = y; }, shot: (o) => { snap = true; shotOf = o && { t: 0, view: (l, e, t) => { l.set(o.x, -0.6, o.z); e.set(o.x + 2.4, 15.5 - Math.min(1.5, t * 0.4), o.z + 10.5); } }; }, heal: () => { R.healParty(s); sfx('heal'); refresh(); save(true); ui.toast('つめたい水で、みんなの傷がなおった！'); }, hush: (on) => { mode = on ? 'talk' : 'walk'; input.enabled = !on; input.reset(); hero.speed = 0; hero.play('idle'); $('act').disabled = $('menu').disabled = on; } });
async function openDun(p) { const d = DN.floorOf(p.x, p.z).d; if (d.land === 'kuro') await openKuro(); else if (SL.LANDS[d.land]) await openSea(d.land); else if (d.land === 'isle') await openIsle(); else if (d.land === 'yoi') await openYoi(); await cave.open(p); }
// 階をうつる。p=行き先
async function climb(p, up) {
  mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); sfx('door'); $('play').classList.remove('big'); $('fade').className = 'on quick'; await wait(260); if (W.onTower(p.x)) await openTower(); if (H.onHome(p.x)) await openHomes(); if (U.onDeep(p.x)) await openDeep(); if (Y.onYoi(p.x)) await openYoi(); if (K.onKuro(p.x)) await openKuro(); if (SL.onSea(p.x)) await openSea(SL.landAt(p.x).id); if (DN.onDun(p.x)) await openDun(p); if (onIsle(p.x)) { await openIsle(); await world.ruins.need(p); } await call(keysAt(p));
  place(p); foes.calm(2.5); camState.yaw = camState.tilt = 0; snap = true; $('fade').className = 'quick'; input.enabled = true; mode = 'walk'; save(up);
}
// 塔の仕掛けにふれる
async function touch(q) {
  const say = async (...l) => { mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); $('act').disabled = $('menu').disabled = true; for (const t of l) await ui.say('', t); ui.talkEnd(); $('menu').disabled = false; input.enabled = true; mode = 'walk'; };
  if (q.kind === 'knot') { const l = SL.landAt(hero.p.x); areaNow = ''; await climb(l ? SL.front(l.id) : { ...SL.at(q.id, SL.START.x, SL.START.z), rot: SL.START.rot }); return; }
  if (q.kind === 'dun' || q.kind === 'dungate') { await cave.touch(q); return; } if (q.kind === 'find') { await found(q.o); return; }
  if (q.kind === 'boat') { await sail(SL.landAt(hero.p.x)?.id ?? (K.onKuro(hero.p.x) ? 3 : 2)); return; }
  if (q.kind === 'searest') { R.healParty(s); sfx('heal'); refresh(); save(true); ui.toast(SL.landAt(hero.p.x).rest.lines); return; } if (q.kind === 'kuropal') { await kuroPal(q.id); return; }
  if (q.kind === 'hansho') { hero.rot = Math.PI / 2; world.kuro.ringBell(() => { sfx('kane'); ui.toast('カーン、カーン……。半鐘の音が、村じゅうに ひびいた。'); }); return; }
  if (q.kind === 'kurowell') { R.healParty(s); sfx('heal'); refresh(); save(true); ui.toast('つめたくて、おいしい水。みんなの傷がなおった！'); return; }
  if (q.kind === 'yoi') { await yoiPlay(q.id); return; } if (q.kind === 'guest') { const l = Y.TALKS[q.id], n = (guestT[q.id] = (guestT[q.id] ?? -1) + 1); const g = world.yoi.pals.find((o, i) => Y.GUESTS[i][0] === q.id).y; g.cheer(); focus = { obj: g.obj, d: { x: g.obj.position.x + Y.YX, z: g.obj.position.z } }; hero.rot = Math.atan2(g.obj.position.x + Y.YX - hero.p.x, g.obj.position.z - hero.p.z); mode = 'talk'; input.enabled = false; input.reset(); hero.play('idle'); await ui.say(UNITS[q.id].name, l[n % l.length]); ui.talkEnd(); focus = null; input.enabled = true; mode = 'walk'; return; } if (q.kind === 'fall') { await climb(U.enter()); return; } if (q.kind === 'rise') { await climb(U.leave()); return; }
  if (q.kind === 'home') { await climb(H.enter(q.h)); return; } if (q.kind === 'leave') { await climb(H.leave(q.h)); return; }
  if (q.kind === 'kane') {
    hero.rot = Math.atan2(BELL.x - hero.p.x, BELL.z - hero.p.z); if (!St.belled(s)) { sfx('no'); await say('鐘をつるす 金具だけが、風に ゆれている。', '……しずかだ。'); return; }
    if (world.isle?.ring(() => { sfx('kane'); ui.toast({ day: 'ゴーン……。音が、海を わたっていく。', dusk: 'ゴーン……。夕やけに とけていく。', night: 'ゴーン……。だれかが 聞いている気がする。', dawn: 'ゴーン……。東の空が、明るくなる。' }[part] || 'ゴーン……。'); })) hero.play('idle'); return;
  }
  if (q.kind === 'work' || q.kind === 'lot') { await work(q, say); return; } if (q.kind === 'look' && q.h.id === 'mine') { hero.rot = q.o.id === 'nook' ? Math.PI / 2 : q.o.id === 'sofa' ? -Math.PI / 2 : Math.PI; await mine(q.o, say); return; }
  if (q.kind === 'tell') { await say(...q.lines); return; }
  if (q.kind === 'knock') { sfx('knock'); await say('コンコン。', q.o.text); return; }
  if (q.kind === 'look') { hero.rot = Math.atan2(H.HX + q.o.x - hero.p.x, q.h.z + q.o.z - 0.7 - hero.p.z); const old = s.homes?.includes(`${q.h.id}-${q.o.id}`); sfx('ok'); await say(...(old ? q.o.text.slice(0, 1) : q.o.text)); const id = H.find(s, q.h, q.o, R.add); if (id) { sfx('buy'); ui.toast(`「${ITEMS[id].name}」を みつけた！`); refresh(); save(true); } return; }
  if (q.kind === 'enter') { if (St.stormy(s) && W.canEnter(s)) { sfx('no'); await say('炎の風と 雪の風が、とびらの前で うずをまいている。', 'ふたつの主を しずめるまで、塔には 入れそうにない。'); return; } if (St.blocks(s) && W.canEnter(s)) { await rivalTalk(); return; } if (!W.canEnter(s)) { sfx('no'); await say('とびらのおくで、風がうなっている。……びくともしない。'); return; } await climb({ ...W.at(0, 0, 11), rot: Math.PI }, true); return; }
  if (q.kind === 'down') { await climb(q.f ? { ...W.at(q.f - 1, 0, -10.9), rot: 0 } : { ...W.GATE, rot: 0 }); return; }
  if (q.kind === 'up') {
    if (W.open(s, q.f)) { await climb({ ...W.at(q.f + 1, 0, q.f === 3 ? 9 : 11), rot: Math.PI }, true); return; }
    sfx('no'); await say(q.f === 3 ? '番人が、とびらの鍵をにぎっている。たおさないと、進めない。' : `とびらは、かたくとじている。この階の灯りを、ぜんぶともそう。（のこり ${W.LAMPS.filter((l) => l.f === q.f && !s.tower.lamps.includes(l.id)).length}つ）`); return;
  }
  if (q.kind === 'lamp') { const r = W.light(s, q.o); if (!r) return; sfx('orb'); hero.rot = Math.atan2(q.o.x + W.TX - hero.p.x, W.FLOORS[q.o.f].z + q.o.z - hero.p.z); ui.toast(`灯りがともった！　${r.n}／${r.all}`); refresh(); save(true); if (r.open) setTimeout(() => { sfx('clear'); ui.toast('のぼり階段の とびらがひらいた！'); }, 1300); return; }
  if (q.kind === 'chest') { const c = W.openChest(s, q.o, R.add); if (!c) return; sfx('buy'); ui.toast(c.gold ? `宝箱から ${c.gold}ゴールド！` : `宝箱から「${ITEMS[c.item].name}」×${c.n}！`); refresh(); save(true); return; }
  if (q.kind === 'lever') { if (world.tower.turning) return; s.tower.arm = (s.tower.arm + 1) % 4; coop?.sendArm(); sfx('quake'); ui.toast(W.joined(s.tower.arm, q.o.i) ? '橋が回って、この島につながった！' : '橋が、ぐるりと回った'); return; }
  if (q.kind === 'spring') { R.healParty(s); sfx('heal'); refresh(); save(true); ui.toast('つめたい水で、みんなの傷がなおった！'); return; }
  if (q.kind === 'lift') { const up = !q.f; s.tower.lift = true; await climb({ ...(up ? W.at(3, 6.0, 7.6) : W.at(0, 6.9, 10.2)), rot: Math.PI }); ui.toast(up ? 'のぼり台で、4かいへ' : 'のぼり台で、1かいへ。これからは、ここから4かいへ のぼれる'); }
}
const towerThings = () => { const f = W.floorAt(hero.p.x, hero.p.z).i, t = s.tower, o = (kind, x, z, off) => ({ kind, off, ...W.at(f, x, z) }); return [...(f < 4 ? [o('up', W.UP.x, W.UP.z, !W.open(s, f))] : []), o('down', 0, f === 4 ? W.EXIT.z : W.DOWN.z), ...W.LAMPS.filter((l) => l.f === f).map((l) => o('lamp', l.x, l.z, !t.lamps.includes(l.id))), ...W.CHESTS.filter((c) => c.f === f && !t.chests.includes(c.id)).map((c) => o('chest', c.x, c.z)), ...(f === 2 ? W.LEVERS.map((l) => o('lever', l.x, l.z)) : []), ...(f === W.SPRING.f ? [o('spring', W.SPRING.x, W.SPRING.z)] : []), ...W.LIFT.filter((l) => l.f === f).map((l) => o('lift', l.x, l.z, !f && !t.lift))]; };
// いまの空・霧・光。塔の中はその階の色、外は時刻の色
const NOON = D.airAt(100); let part = null;
function sky() {
  const inside = mode !== 'title' && ((away !== 'kuro' && DN.onDun(hero.p.x) && world.dun?.f && world.dun.mood()) || W.onTower(hero.p.x) ? world.tower?.mood(hero.p) : H.onHome(hero.p.x) && world.homes?.mood(hero.p) || (U.onDeep(hero.p.x) && world.deep?.mood()) || (Y.onYoi(hero.p.x) && world.yoi?.mood()) || (away !== 'kuro' && seaNow()?.mood()) || ((away === 'kuro' || K.onKuro(hero.p.x)) && world.kuro?.mood())), o = mode === 'title' ? NOON : inside ? { ...NOON, ...inside } : weather.tint(D.airAt(s.clock), shotOf?.view ? look : hero.p);
  scene.background.set(o.sky); scene.fog.color.set(o.fog); scene.fog.near = o.near; scene.fog.far = o.far; key.color.set(o.key); key.intensity = o.k; hemi.color.set(o.hemi); hemi.groundColor.set(o.low); hemi.intensity = o.h; world.air(o, cam.position); stage.air = o;
  if (mode === 'title') return; const was = part; part = D.partOf(s.clock); foes.when = part === 'night' ? 'night' : 'day'; if (was && was !== part && part === 'day') { dawnAll(); if (mode === 'walk' && !inside && s.partner && St.belled(s)) { const near = onIsle(hero.p.x), go = () => { sfx('kane', near ? Math.max(0.4, 1 - Math.hypot(hero.p.x - BELL.x, hero.p.z - BELL.z) / 90) : 0.16); ui.toast(near ? 'ゴーン……。島の、朝の鐘だ。' : '海のむこうから、朝の鐘が きこえる。'); }; if (!near || !world.isle?.ring(go)) go(); } } if (was && was !== part && mode === 'walk' && !inside && D.NEWS[part]) ui.toast(D.NEWS[part]);
}
// 遺跡で大将に会う。力をためすため、その場で ひと勝負になる
async function greet(id) {
  const L = legendOf(id); readySong(songOf({ d: { kind: id, lord: true } })); hero.play('idle'); $('act').disabled = $('menu').disabled = true;
  await cineOn(); await call([modelKey(id)]); present(id); $('unit').hidden = true; show.hide(true); ui.sheet(); $('fade').className = 'quick'; sfx('quest'); rack(L, true);
  await ui.say('', `「${DN.denOf(id).name}」が、ふるえている。${L.bells}の鍵が、かがやきだした……！`); rack(L, false); ui.talkEnd(); sfx('warn');
  show.hide(false); await burst(id, 0); await ui.say('？？？', L.meet[id]); sfx('warn'); await ui.say(UNITS[id].name, L.dare);
  R.healParty(s); rack(L, true); sfx('heal'); await ui.say('', `${L.bells}の鍵が光り、みんなの傷をいやした。さあ、勝負だ！`); rack(L, false);
  await cineOff(); save(true); await fight(foes.list.find((f) => f.d.kind === id), false, true);
}
// 勝って、心が通った時
async function calmed(id) {
  await cineOn(); await call([modelKey(id)]); present(id); $('unit').hidden = true; ui.sheet(); $('fade').className = 'quick'; sfx('quest');
  await ui.say('', legendOf(id).calm); await ui.say('', legendOf(id).rage ? `${UNITS[id].name}は、正気をとりもどした！` : `${UNITS[id].name}が、力をみとめてくれた！`);
  sfx('clear'); $('unit').hidden = false; plate(s, id); $('unit').querySelector('.uword').remove(); await welcome(id);
}
async function welcome(id) {
  await ui.say('', `レジェンド「${UNITS[id].name}」が解放された！`); await ui.say(UNITS[id].name, UNITS[id].friend);
  await ui.say('', `約束の証に「${KEYS[id].name}」をもらった！`); await ui.say(UNITS[id].name, KEYS[id].promise.slice(1, -1));
  await ui.say('', s.party.order.includes(id) ? '輪のあいた枠に、鍵を通した。いっしょに戦える！' : 'メニューの「へんせい」で、隊に入れられる。'); await cineOff();
}
// ---- 歯車の遺跡に近づくと、大将が暴走して おそってくる。鍵の光で隊をいやし、そのまま戦いへ
async function rampage(id) {
  const L = legendOf(id); readySong('quadra'); hero.play('idle'); $('act').disabled = $('menu').disabled = true;
  await cineOn(); await call([modelKey(id)]); present(id); $('unit').hidden = true; show.hide(true); ui.sheet(); $('fade').className = 'quick'; sfx('quest');
  await ui.say('', 'まわりの大歯車が、ギギギ……と はげしく まわりだした！'); await ui.say('', '赤い一つ目が、やみの中で光る……！'); ui.talkEnd(); sfx('warn');
  show.hide(false); await burst(id, 0); document.body.classList.add('rage'); music('quadra');
  await ui.say('？？？', L.meet[id]); sfx('warn'); await ui.say('', `「${UNITS[id].name}」が、暴走している！`);
  R.healParty(s); rack(L, true); sfx('heal'); await ui.say('', `${L.bells}の鍵が光り、みんなの傷をいやした。暴走を、とめるんだ！`); rack(L, false);
  await cineOff(); document.body.classList.remove('rage'); save(true); await fight(foes.list.find((f) => f.d.kind === id), false, true);
}
async function evolve() {
  await cineOn();
  for (let id; (id = R.readyToEvolve(s));) {
    const old = R.unitOf(s, id), n = R.nextForm(s, id), f = R.formOf(s, id); await call([modelKey(id, f), modelKey(id, f + 1)]); present(id); show.frame(false, R.formOf(s, id) + 1); $('unit').querySelector('.uword').remove(); resize(); show.frame(false, f + 1); ui.sheet(); $('fade').className = 'quick'; sfx('quest');
    await ui.say('', `${old.name}${UNITS[id].grow}`); ui.talkEnd(); sfx('warn');
    await burst(id, R.formOf(s, id) + 1); R.evolve(s, id); save(true); sfx('clear'); plate(s, id); $('unit').querySelector('.uword').remove();
    await ui.say('', `${old.name}は「${n.name}」に進化した！`); await ui.say('', `ランクが ${old.rank} から ${n.rank} に上がった！`); if (n.waza) await ui.say('', `わざが「${n.waza.name}」にかわった！`);
  }
  await cineOff();
}
// 隊編成の間だけ、上画面を選んだ妖の姿にかえる
const clearSky = () => seasonUniforms.uSe.value.set(0, 0, 0, 0);          // 舞台で見せる間は、野の雪や日ざしを消す
function present(id, list, ghost) {               // ghost: まだ会っていない大将を、影だけで見せる
  if (id && !show) { clearSky(); show = new Show(stage); } else if (!id && show) { show.close(); show = null; tidy(); }
  const c = document.body.classList; if (c.contains('menu')) c.toggle('flat', !show);
  if (show) { show.select(id, R.formOf(s, id), ghost && O.LORDS[id]); show.frame(list, R.formOf(s, id)); } document.body.classList.toggle('ghost', !!ghost && !!id); if (ghost && !list) plate(s, null); else plate(s, id, list, ghost); resize(); $('area').hidden = !!id;
}
$('rankb').onclick = () => $('menu').disabled || openMenu('やくそく', 'ランク');
$('menu').onclick = () => openMenu();
async function openMenu(first, part) {
  if (mode !== 'walk') return;
  sfx('ok'); mode = 'menu'; input.enabled = false; input.reset(); document.body.classList.add('menu'); $('play').classList.remove('big');
  let out = false, flight = null, done; await new Promise((r) => { done = r; ui.menuSheet(s, (a, x, y, z) => {
    if (a === 'tower') return W.onTower(hero.p.x); if (a === 'map') return mapSheet({ ...mapInfo(), go: (q) => { flight = q; done(); } }); if (a === 'missions') return Pins.list(s, hero.p, whereIs); if (a === 'pin') { pinTo(x); return; }
    if (a === 'show') present(x, y, z); else if (a === 'use') result(R.use(s, x, y)); else if (a === 'place') result(R.placeKey(s, x, y), 'door'); else if (a === 'equip') result(R.equip(s, x)); else if (a === 'save') { sfx('ok'); save(true, true); } else if (a === 'name') { s.name = x; save(); } else if (a === 'leave') { out = true; } else if (a === 'sort') { s.sort = x; } else { s.sound = x; setVolume(x); sfx('ok'); }
  }, r, first, part); });
  document.body.classList.remove('menu', 'flat'); $('mtabs').hidden = true; present(null); ui.closeSheet(); input.enabled = true; mode = 'walk'; save(); if (out) await climb({ ...W.GATE, rot: 0 }); if (flight) await leap(flight);
}
addEventListener('keydown', (e) => { if (['Enter', 'Space'].includes(e.code) && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { if (!ui.talkNext()) $('act').click(); } });
addEventListener('visibilitychange', () => pauseAudio(document.hidden)); addEventListener('pageshow', () => pauseAudio(false)); for (const t of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(t, () => wake(true), true);
for (const t of ['visibilitychange', 'pagehide']) addEventListener(t, () => { if (mode === 'walk' && (document.hidden || t === 'pagehide')) save(); });

// ---- カメラ: 後ろ斜め上から追う。上画面を横になぞると見回せる
const camState = { yaw: 0, tilt: 0, pitch: 0.31, dist: 7.6 };
let snap = true, focus = null, wheelShot = false, titleT = 0;
const mid = new THREE.Vector3(), look = new THREE.Vector3(), eye = new THREE.Vector3(), wantL = new THREE.Vector3(), wantE = new THREE.Vector3();
function camera(dt) {
  const h = hero.obj.position;
  if (looking) { wantL.set(0, 0.86, 8.4); wantE.set(0, 1.25, 12.9); } else if (mode === 'title') {
    titleT += dt; const a = 0.38 * Math.sin(titleT * 0.09);
    wantL.set(0, 4.3, -6); wantE.set(Math.sin(a) * 17, 4.6, 13.5 + Math.cos(a) * 3);
  } else if (shotOf?.view) shotOf.view(wantL, wantE, shotOf.t += dt); else if (shotOf) { const { u } = shotOf, k = Math.min(8, shotOf.t += dt), a = 0.26 - 0.035 * k, far = shotOf.low ? 6.5 : 0, d = 21.5 - 0.25 * k + far; wantL.set(u.x, u.y + 3.6 + 0.14 * k - far * 0.52, u.z - 6); wantE.set(u.x + Math.sin(a) * d, u.y + 9.6 + far, u.z - 6 + Math.cos(a) * d); } else if (wheelShot) { wantL.set(0.4, 0.95, 1); wantE.set(-2.6, 3.0, 13.2); } else {
    camState.yaw -= input.look; camState.tilt = Math.min(0.5, Math.max(-0.3, camState.tilt + input.tilt)); input.look = input.tilt = 0;
    let { pitch } = camState, dist = camState.dist;
    let rise = 0; if (DN.onDun(h.x)) { const f = DN.floorOf(h.x, h.z), k = !f?.cam ? 0 : f.d.air ? 1 : Math.max(0, Math.min(1, (23 - Math.hypot(h.x - f.seat.x, h.z - f.seat.z)) / 5)); pitch = 0.80 + ((f?.cam?.[0] ?? 0.8) - 0.80) * k; dist = 12.6 + ((f?.cam?.[1] ?? 12.6) - 12.6) * k; const u = world.dun?.pull || 0; dist += 6.5 * u; pitch += 0.12 * u; } const inside = W.onTower(h.x), deep = U.onDeep(h.x), yoi = Y.onYoi(h.x), iron = K.onKuro(h.x), isla = SL.landAt(h.x), stone = iron ? K.hides : isla ? SL.hides : null;
    if (H.onHome(h.x)) { camState.yaw = Math.max(-0.3, Math.min(0.3, camState.yaw)); camState.tilt = Math.max(-0.12, Math.min(0.25, camState.tilt)); pitch = 0.52; dist = 10.4; } else if (inside) { const top = W.floorAt(h.x, h.z).i === 4; pitch = top ? 0.36 : 0.60; dist = top ? 9.4 : 9.6; } else if (yoi) { dist = 8.8; pitch = 0.27; } else if (iron || isla) { dist = 9.2; pitch = 0.25 + Math.max(0, heightAt(h.x + Math.sin(camState.yaw) * 7, h.z + Math.cos(camState.yaw) * 7) - h.y) * 0.07; } else if (deep) { dist = 8.4; pitch = 0.24 + Math.max(0, heightAt(h.x + Math.sin(camState.yaw) * 8, h.z + Math.cos(camState.yaw) * 8) - h.y) * 0.085; } else if (!DN.onDun(h.x) && !inTown(h.x, h.z, 1.5)) { const a = 15; rise = Math.min(0.42, Math.max(-0.22, (heightAt(h.x - Math.sin(camState.yaw) * a, h.z - Math.cos(camState.yaw) * a) - h.y) / a)); pitch = 0.19 - rise * 0.55; }
    pitch += camState.tilt; // 野では、遠くの目印が見えるように低くかまえる
    let up = 1.0 + (0.31 - Math.min(0.31, pitch + rise * 0.55)) * 6 + rise * 1.7;
    if (focus) { up = 1.0; dist = 5.4; pitch = 0.27; }
    const at = (p) => [h.x + Math.sin(camState.yaw) * Math.cos(p) * dist, h.y + 1.0 + Math.sin(p) * dist, h.z + Math.cos(camState.yaw) * Math.cos(p) * dist];
    if (stone && !focus) for (let i = 0; i < 9 && stone(h.x, h.y + 1.2, h.z, ...at(pitch)); i++) { dist -= 0.62; pitch += 0.035; }
    if (isla && !focus && SL.hides(h.x, h.y + 1.2, h.z, ...at(pitch))) { dist = 9.2; for (let i = 0; i < 11 && pitch < 1.5 && SL.hides(h.x, h.y + 1.2, h.z, ...at(pitch)); i++) pitch += 0.12; }      // 近づいても かくれる時は、上から見おろす
    if (yoi && !focus) for (let i = 0; i < 9 && Y.hides(h.x, h.z, at(pitch)[0], at(pitch)[2]); i++) { dist -= 0.62; pitch += 0.035; }
    for (let i = 0; i < 6 && pitch < 1.3 && world.blocked(h.x, h.y + 1.2, h.z, ...at(pitch)); i++) pitch += 0.16;
    wantE.set(...at(pitch)); wantE.y = Math.max(wantE.y, heightAt(wantE.x, wantE.z) + 0.8);
    const f = pitch > 0.6 ? 0.4 : 2.3;
    wantL.set(h.x - Math.sin(camState.yaw) * f, h.y + up, h.z - Math.cos(camState.yaw) * f);
    if (focus) {                                               // 二人が並んで見える横から。手前がふさがっていない側を選ぶ
      const o = yoi || isla || focus.iron ? { x: focus.d.x, z: focus.d.z } : focus.obj.position, mx = (h.x + o.x) / 2, mz = (h.z + o.z) / 2, a = Math.atan2(h.x - o.x, h.z - o.z);
      const spots = [0.95, -0.95, 0.5, -0.5].map((k) => [mx + Math.sin(a + k) * 5.3, h.y + 2.0, mz + Math.cos(a + k) * 5.3]);
      const e = spots.find((q) => !world.blocked(mx, h.y + 1.2, mz, ...q) && !(yoi && Y.hides(mx, mz, q[0], q[2])) && !(stone && stone(mx, h.y + 1.2, mz, ...q))) || spots[0];
      wantL.set(mx, h.y + 0.40, mz); wantE.set(...(H.onHome(h.x) ? [mx + (h.x < o.x ? -1.6 : 1.6), h.y + 2.1, mz + 5.2] : e));
    }
  }
  if (H.onHome(h.x) && !focus && !looking && mode !== 'title') { const q = H.homeAt(h.x, h.z), u = (h.x - H.HX) * 0.55, a = camState.yaw, b = 0.5 + camState.tilt; wantL.set(H.HX + u, 0.75, q.z - 0.7 + (h.z - q.z) * 0.3); wantE.set(wantL.x + Math.sin(a) * Math.cos(b) * 10.6, wantL.y + Math.sin(b) * 10.6, wantL.z + Math.cos(a) * Math.cos(b) * 10.6); }
  const k = snap ? 1 : 1 - Math.exp(-dt * 6); snap = false;
  look.lerp(wantL, k); eye.lerp(wantE, k); cam.position.copy(eye); world.tower?.view(h, eye); if (quake > 0.01) { cam.position.x += Math.sin(world.t * 53) * quake; cam.position.y += Math.sin(world.t * 41) * quake * 0.8; } if (omens.shake) { cam.position.x += Math.sin(world.t * 61) * omens.shake; cam.position.y += Math.sin(world.t * 47) * omens.shake * 0.7; } cam.lookAt(look); cam.updateMatrixWorld();
  mid.set(h.x, h.y + 0.75, h.z).project(cam); heroCut.uHC.value.set(mid.x / 2 + 0.5, mid.y / 2 + 0.5);
  const c = mode === 'title' || wheelShot || shotOf ? look : h;
  key.target.position.set(c.x, c.y, c.z - 2); key.position.set(c.x - 9, c.y + 19, c.z + 11);
}

let tw = null, signT = 40, signN = 0, signs = 0;
let boatNow = -1, seek = null, spotNow = null, haze = [], feelT = 9;
let mapT = 0, stepT = 0, shine = [], shineT = 0;
function glow() { const l = GLINTS.filter((g) => lit(s, g)).concat(St.finds(s)); if (l.length !== shine.length || l.some((g, i) => g !== shine[i])) { shine = l; world.setGlints(l); } world.isle?.herbs(l); }
const BLOCKS = [{ x: -10.5, z: -6.6, w: 5.6, d: 4.4, c: '#e2573f' }, { x: 10.8, z: -6, w: 4.8, d: 4, c: '#4b7fc4' }, { x: -11.5, z: 9, r: 2.7, c: '#7d62b8' }, { x: 12, z: 7, w: 3.8, d: 3.4, c: '#35a29a' }, { x: -6, z: -13.6, w: 3.4, d: 3.8, c: '#7d62b8' }, { x: 7.2, z: -13.6, w: 3.8, d: 3.4, c: '#35a29a' }, { x: 14.2, z: -13.2, w: 4, d: 3.6, c: '#e08a2e' }, { x: -14.2, z: -13.2, w: 3.4, d: 3.8, c: '#7d62b8' }, { x: 5.4, z: -8.7, w: 1.6, d: 0.7, c: '#e2573f' }, { x: -6.1, z: -8.8, w: 1.5, d: 0.7, c: '#f39ab4' }, { x: 0, z: 0, r: 1.6, c: '#f2b638' }];
const portTo = (p) => (SL.landAt(p.x)?.gate && !onIsle(hero.p.x) ? SL.front(SL.landAt(p.x).id) : K.onKuro(p.x) || SL.onSea(p.x) ? ((d) => ({ x: d.x, z: d.z1 - 3 }))(PIERS[onIsle(hero.p.x) ? 1 : 0]) : Y.onYoi(p.x) ? { x: PIERS[0].x, z: PIERS[0].z1 - 3 } : U.onDeep(p.x) ? U.HOLE : W.onTower(p.x) ? W.GATE : H.onHome(p.x) ? H.leave(H.homeAt(p.x, p.z)) : onIsle(p.x) === onIsle(hero.p.x) ? p : { x: PIERS[onIsle(hero.p.x) ? 1 : 0].x, z: PIERS[onIsle(hero.p.x) ? 1 : 0].z1 - 3 });
const paintMap = (c, big) => drawMap(c, DN.onDun(hero.p.x) && world.dun?.now ? world.dun.now.map : seaNow() ? seaNow().map : K.onKuro(hero.p.x) && world.kuro ? world.kuro.map : Y.onYoi(hero.p.x) && world.yoi ? world.yoi.map : U.onDeep(hero.p.x) && world.deep ? world.deep.map : H.onHome(hero.p.x) && world.homes ? world.homes.maps[H.homeAt(hero.p.x, hero.p.z).i] : W.onTower(hero.p.x) && world.tower ? world.tower.maps[W.floorAt(hero.p.x, hero.p.z).i] : onIsle(hero.p.x) && world.isle ? world.isle.map : world.map, hero.p, hero.rot, camState.yaw, { season: weather.now, area: areaName(hero.p.x, hero.p.z), face: ui.art.faces[St.CAST[St.lookOf(s)].model], clock: { part: D.partOf(s.clock), at: s.clock / D.LEN }, mate: coop && link?.state === 'on' && coop.p, things: W.onTower(hero.p.x) ? towerThings() : DN.onDun(hero.p.x) && world.dun?.now ? cave.things() : null, spans: W.onTower(hero.p.x) && W.floorAt(hero.p.x, hero.p.z).i === 2 && !world.tower.turning ? W.spans(s).map(([x, z]) => [W.at(2, x * 0.27, z * 0.27), W.at(2, x * 0.71, z * 0.71)]) : [], blocks: BLOCKS, people: npcs.filter((n) => n !== rival && !n.away).map((n) => n.d).concat(pals.list.map((n) => n.d)), foes: foes.list.filter((f) => f.dead <= 0 && foes.open(f)).map((f) => ({ ...f.p, k: f.k })), goals: goals(), seen: s.seen, glints: shine, haze, asks: (id) => stateOf(s, id), doubts: s.partner ? O.doubts(s, SPAWNS) : [], veiled: (id) => !s.seen.includes(id) && O.lords.some((k) => ruinOf(k).id === id && O.stage(s, k) < 3) }, big, world.t);
const TWIN = { attack: '前の子に、負けないからな！', guard: 'ふたりなら、もっと しっかり まもれるね。', heal: 'なかまが ふえると、あったかいね。', cheer: 'わーい！ いっしょに おうえんするよ！' };
const sideGoals = () => (!s.partner || St.forgot(s) || H.indoors(hero.p.x) ? [] : Side.list(s).flatMap((q) => q.at).map((p) => ({ ...portTo(p), side: true })));   // 寄り道の星は、色ちがい
function goals() {                                              // 地図の星: めざめた遺跡と、いまの頼まれごと
  const pin = mission(); if (DN.onDun(hero.p.x)) { const f = DN.floorOf(hero.p.x, hero.p.z); if (f.d.legend) return [foes.lords?.includes(f.d.legend) && !(f.d.legend in s.party.hp) ? DN.markOf(f.d.id) : DN.aim(s, hero.p)]; return [DN.aim(s, hero.p, pin.spots.find((p) => DN.onDun(p.x) && DN.floorOf(p.x, p.z).d === f.d))]; }
  const tale = pin.spots.map((p) => (DN.onDun(p.x) ? { ...DN.floorOf(p.x, p.z).d.out } : p)), home = H.homeAt(hero.p.x, hero.p.z);
  if (home) { const o = tale.find((p) => H.homeAt(p.x, p.z) === home); return o ? [o] : tale.length ? [H.spot(home, 0, 2.95)] : []; }
  { const l = SL.landAt(hero.p.x); if (l) { const o = tale.find((p) => SL.landAt(p.x) === l); return o ? [o] : tale.length ? [SL.at(l.id, 0, 54.5)] : []; } }
  if (K.onKuro(hero.p.x)) { const o = tale.find((p) => K.onKuro(p.x)); return o ? [o] : tale.length ? [K.at(0, 52.5)] : []; }
  if (Y.onYoi(hero.p.x)) return tale.length ? [Y.at(0, 47.5)] : [];
  if (U.onDeep(hero.p.x)) { const o = tale.find((p) => U.onDeep(p.x)); return [o || U.at(U.EXIT.x, U.EXIT.z)]; }
  if (W.onTower(hero.p.x)) { const o = tale.find((p) => W.onTower(p.x)); const i = W.floorAt(hero.p.x, hero.p.z).i; return [o && i === 4 ? o : !o && pin.key !== 'main' ? W.at(i, ...(i ? [W.DOWN.x, W.DOWN.z] : [W.EXIT.x, W.EXIT.z])) : W.aim(s, hero.p)]; }
  const first = tale.map(portTo), more = (pin.key === 'main' ? [] : Pins.mainSpots(s, whereIs).map((p) => ({ ...portTo(p), side: true }))).concat(sideGoals()).filter((o) => !first.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < 1));
  return first.concat(more);
}

function tick(dt) {
  if (mode !== 'title' && mode !== 'load') duoTick();
  if (won) { won.tick(dt); return; }
  if (show) { ui.talkTick(dt); show.tick(dt); return; }
  if (mode === 'pick') { ui.talkTick(dt); pick.tick(dt); return; }
  if (mode === 'battle') { ui.talkTick(dt); view.tick(dt); return; }
  if (seek) seek.tick(dt); if (mode !== 'title' && mode !== 'load') rustTick(dt); seasonTick(dt);
  world.doorway(W.canEnter(s) && !St.blocks(s) && !St.stormy(s)); world.update(dt, cam.position, mode === 'title' ? null : hero.p, look); ui.talkTick(dt);
  sky(); if (world.tower) { const w = world.tower, q = w.update(dt, mode !== 'title' && W.onTower(hero.p.x) ? hero.p : null, mode === 'walk'); if (q === 'blown') { sfx('no'); ui.toast('うわあっ、風にふきとばされた！ 柱のかげで、風をよけよう'); climb({ ...W.at(1, 0, 11), rot: Math.PI }); } else if (w.wind) world.resolve(hero.p); }
  { const l = mode === 'title' || away === 'kuro' ? null : SL.landAt(hero.p.x); for (const v of Object.values(world.seas)) v.update(dt, v.l === l ? hero.p : null, cam); for (const k of Object.values(knots)) { k.o.visible = !l && k.o.clear(cam.position); if (!l) k.o.turn(performance.now() / 1000); } }
  world.kuro?.update(dt, away === 'kuro' ? { x: cam.position.x, z: cam.position.z } : mode !== 'title' && K.onKuro(hero.p.x) ? hero.p : null, cam);
  if (world.dun) { const r = world.dun.update(dt, mode !== 'title' && away !== 'kuro' && DN.onDun(hero.p.x) ? hero.p : null, cam); if (r) { hero.p.x = r.x; hero.p.z = r.z; hero.rot = r.rot; } }
  world.yoi?.update(dt, mode !== 'title' && Y.onYoi(hero.p.x) ? hero.p : null, cam);
  world.deep?.update(dt, mode !== 'title' && U.onDeep(hero.p.x) ? hero.p : null, cam, renderer.domElement.height); if (world.hole) { world.hole.visible = !!s.partner && St.deepOpen(s); if (world.holeGlow) world.holeGlow.material.color.setHex(0xffc83a).multiplyScalar(0.85 + 0.25 * Math.sin(world.t * 1.6)); }
  world.street.update(dt, mode === 'title' ? 1e9 : shotOf ? cam.position.x : hero.p.x, mode === 'title' ? 1e9 : shotOf ? cam.position.z : hero.p.z); gang.tick(dt, mode === 'walk'); world.homes?.update(dt, mode !== 'title' && H.onHome(hero.p.x) ? hero.p : null);
  const gone = omens.update(dt, mode === 'title' ? null : hero.p, mode === 'walk'); if (gone) { sfx('omen'); ui.toast(O.GONE[gone], 'omen'); }
  if (mode === 'walk') {
    s.time += dt; s.clock = (s.clock + dt) % D.LEN;
    const [mx, my] = input.move, m = Math.hypot(mx, my);
    const c = Math.cos(camState.yaw), n = Math.sin(camState.yaw), dx = mx * c + my * n, dz = -mx * n + my * c;
    if (DN.onDun(hero.p.x)) cave.jets(); if (mode !== 'walk') return; if (DN.onDun(hero.p.x) && cave.walk(dt, dx, dz, m)) { hero.speed = 0; hero.play('idle', 0.1); }
    else if (m > 0.05) {
      const w = wet(hero.p.x, hero.p.z), slow = w > 0.12 ? 1 - 0.42 * Math.min(1, w / 0.8) : 1;   // 水の中は少しゆっくり
      hero.speed += ((input.dash ? 7.2 : m > 0.62 ? 3.8 : 2.2) * slow - hero.speed) * Math.min(1, dt * 10);   // ふつうは歩き、ダッシュを押している間だけ走る
      hero.rot = turn(hero.rot, Math.atan2(dx, dz), Math.min(1, dt * 13));
      const v = hero.speed * dt / m; hero.p.x += dx * v; hero.p.z += dz * v; world.resolve(hero.p); if (H.atExit(hero.p) && dz > 0.3) { climb(H.leave(H.homeAt(hero.p.x, hero.p.z))); return; }
      const run = hero.speed > 4.6; hero.play(run ? 'run' : 'walk', 0.14); hero.acts?.[run ? 'run' : 'walk']?.setEffectiveTimeScale(run ? hero.speed / 7.2 : 0.6 + hero.speed * 0.2);
      stepT += dt; if (stepT > (run ? 0.25 : 0.36)) { stepT = 0; sfx('step'); }
    } else { hero.speed = 0; hero.play('idle'); }
    if (R.readyToEvolve(s)) { evolve(); return; } if (!H.onHome(hero.p.x) && story(dt)) return; if ((rankT += dt) > 0.7) { rankT = 0; ui.hud(s, mission()); if (Rank.ready(s)) { ceremony(); return; } }
    if (!s.partner) foes.calm(1);                                // 仲間がいない間は、妖もそっとしておいてくれる
    foes.mine = R.teamLv(s); foes.owns = coop && link?.state === 'on' ? (f) => coop.mine(f, hero.p) : null; const hit = foes.update(dt, hero.p, true); if (hit) { fight(hit.foe, hit.first); return; }
    near = null; let best = 1.9;
    for (const p of [...npcs, ...pals.list]) { if (p.away || p.d.guest || St.rests(s, p.d.id)) continue; const d = Math.hypot(p.d.x - hero.p.x, p.d.z - hero.p.z) + (p.pal ? 0.35 : p.d.call ? -0.85 : tale(p.d.id) ? -0.9 : 0); if (d < best) { best = d; near = p; } }
    if ((feelT += dt) > 0.3) { feelT = 0; const l = s.partner ? SPOTS.filter((o) => hides(s, o) && Math.hypot(o.x - hero.p.x, o.z - hero.p.z) < FEEL * 1.6) : []; if (l.length !== haze.length || l.some((o, i) => o !== haze[i])) { haze = l; world.setHaze(l); } badge(); }
    let sd = 99; spotNow = null; for (const o of haze) { const d = Math.hypot(o.x - hero.p.x, o.z - hero.p.z); if (d < sd) { sd = d; if (d < REACH) spotNow = o; } }
    const hs = St.seek(s, hero.p) || (DN.onDun(hero.p.x) ? DN.reach(s, hero.p) : cave.gate(hero.p)) || (W.onTower(hero.p.x) || DN.onDun(hero.p.x) ? null : SL.onSea(hero.p.x) ? SL.reach(hero.p) : K.onKuro(hero.p.x) ? K.reach(hero.p, St.rustOff(s)) : Y.onYoi(hero.p.x) ? Y.reach(hero.p) : U.reach(hero.p, St.deepIn(s)) || (U.onDeep(hero.p.x) ? null : H.reach(hero.p) || (M.built(s, 'street') ? M.reach(s, hero.p) : null))); if (hs && near && hs.d + 0.3 < best) near = null;
    tw = near ? null : hs || (W.onTower(hero.p.x) ? W.reach(s, hero.p) : Math.hypot(W.GATE.x - hero.p.x, W.GATE.z - hero.p.z) < 1.7 ? { kind: 'enter', text: 'はいる' } : onIsle(hero.p.x) && atBell(hero.p) ? { kind: 'kane', text: St.belled(s) ? '鐘をつく' : 'しらべる' } : knotAt(hero.p));
    boatNow = near || spotNow || tw ? -1 : boatAt(hero.p); const a = $('act'); const aid = aidNow(); a.disabled = !near && !tw && !spotNow && boatNow < 0 && !aid; const t = near ? (near.pal ? 'なでる' : 'はなす') : tw ? tw.text : spotNow ? 'さがす' : boatNow >= 0 ? '船にのる' : aid ? 'かせい' : sd < FEEL ? 'けはい…' : 'しらべる'; if (a.textContent !== t) a.textContent = t;
    a.style.setProperty('--heat', near || tw || sd > FEEL ? '0%' : `${Math.round((1 - Math.max(0, sd - REACH) / (FEEL - REACH)) * 100)}%`);
    for (const o of QUEST.orbs) if (Math.hypot(o.x - hero.p.x, o.z - hero.p.z) < 1.05) { const r = R.pickOrb(s, o.id); if (r.ok) { result(r, 'orb'); world.setOrbs(s.quest.orbs, QUEST.orbs); save(true); } }
    if ((shineT += dt) > 1) { shineT = 0; glow(); }
    for (const o of shine) if (!o.lines && Math.hypot(o.x - hero.p.x, o.z - hero.p.z) < 1.15) { const r = pickGlint(s, o, R.add); if (r) { const up = tally(s, 'glint'); setTimeout(() => note(up), 1300); sfx('buy'); ui.toast(r.gold ? `${r.gold}ゴールドをひろった！` : `${ITEMS[r.item].name}をひろった！`); refresh(); save(); } glow(); break; }
    for (const m of MARKS) if (m.id !== 'town' && !s.seen.includes(m.id) && Math.hypot(m.x - hero.p.x, m.z - hero.p.z) < (m.id === 'lake' ? 22 : 15)) { s.seen.push(m.id); sfx('orb'); const same = MARKS.filter((q) => !!q.isle === !!m.isle && q.id !== 'town'); ui.toast(`名所「${m.name}」をみつけた！　${same.filter((q) => s.seen.includes(q.id)).length}／${same.length}`); save(); }
    const name = areaName(hero.p.x, hero.p.z); if (name !== areaNow) { areaNow = name; ui.area(name); }
    fieldMusic(H.homeAt(hero.p.x, hero.p.z) === H.MINE && M.mineOf(s).song ? M.mineOf(s).song : name === 'めぐり里' || name === 'そめいろ村' || H.onHome(hero.p.x) ? 'town' : W.onTower(hero.p.x) && W.floorAt(hero.p.x, hero.p.z).i === 4 && !s.quest.nushi.claimed ? null : (DN.onDun(hero.p.x) && DN.floorOf(hero.p.x, hero.p.z).d.song) || (K.onKuro(hero.p.x) && 'kuro') || (Y.onYoi(hero.p.x) && 'yoi') || (SL.onSea(hero.p.x) && SL.landAt(hero.p.x).song) || 'field');   // 頂上は、風の音だけ。自分の曲がある土地では、その曲
    if (s.partner && name !== 'めぐり里' && !H.indoors(hero.p.x) && (signT -= dt) < 0) { const q = O.sign(s, signN++, onIsle(hero.p.x)); signT = O.gap(s) + Math.random() * 25; if (q) { signs++; omens.fire(q.kind, hero.p, camState.yaw); sfx(q.kind); ui.toast(q.text, 'omen'); } }   // ときどき、遠くに気配
    autoT += dt; if (autoT > 20) { autoT = 0; tidy(); save(); }
  } else { if (mode !== 'title') foes.update(dt, hero.p, false); if (focus) hero.rot = turn(hero.rot, Math.atan2(focus.d.x - hero.p.x, focus.d.z - hero.p.z), Math.min(1, dt * 9)); }
  const y = heightAt(hero.p.x, hero.p.z) + liftY, o = hero.obj.position;
  if (!looking) o.set(hero.p.x, o.y + (y - o.y) * Math.min(1, dt * 16), hero.p.z); if (!looking) hero.obj.rotation.y = hero.rot; if (looking) { for (const k of ['boy', 'girl']) { const q = cast[k], z = looking.pick === k ? 9.0 : 8.3; q.obj.position.z += (z - q.obj.position.z) * Math.min(1, dt * 6); q.obj.visible = true; q.update(dt); } } else { hero.obj.visible = mode !== 'title'; hero.update(dt); }
  const nearTown = mode !== 'title' && inTown(o.x, o.z, 26); pals.set(s, nearTown && !!s.partner && !H.indoors(o.x)); pals.update(dt, hero.p, inTown(o.x, o.z, 14)); puffs = puffs.filter((f) => f(dt));
  for (const p of npcs) {
    if (p.d.route || p.d.stay) { stroll(p, dt, hero.p, world, part === 'night'); if (p.d.route) p.obj.position.set(p.d.x, heightAt(p.d.x, p.d.z), p.d.z); } else p.look = p !== rival && !p.numb && Math.hypot(p.d.x - o.x, p.d.z - o.z) < 3 ? Math.atan2(o.x - p.d.x, o.z - p.d.z) : null;
    p.obj.visible = !p.away && (p.shown || !St.rests(s, p.d.id)) && Math.hypot(p.d.x - o.x, p.d.z - o.z) < 30; if (!p.obj.visible) continue;
    p.rot = turn(p.rot, p.busy ? Math.atan2(hero.p.x - p.d.x, hero.p.z - p.d.z) : p.look ?? p.d.rot, Math.min(1, dt * 7)); p.obj.rotation.y = p.rot; p.update(dt);
  }
  mate?.update(dt, coop?.p, hero.p, !coop || mode === 'title' || link?.state !== 'on');
  camera(dt); wayMark(dt);
  if ((mapT += dt) > ($('play').classList.contains('big') ? 0.03 : 0.1) && !$('play').hidden) { mapT = 0; paintMap($('map'), $('play').classList.contains('big')); }
}
boot().catch((e) => { $('loading')?.replaceChildren(Object.assign(document.createElement('p'), { textContent: `はじめられませんでした（${e.message}）。読み込み直してください` })); console.error(e); });
