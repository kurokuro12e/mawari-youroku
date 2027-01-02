// ダンジョンの中の遊び（岩をおす・氷をすべる・トロッコ・戸と灯り・宝箱・番人）を、ゲーム本体につなぐ。g=本体の道具
import * as D from './dun.js';
import { Dungeon } from './dunview.js';
import { ITEMS } from './data.js';

export function dunPlay(g) {
  let trail = null, busy = false, stars = null, pushT = 0, slide = null, moved = 0, safe = null, den = null, wind = null, ice = null; const S = () => g.s(), hero = () => g.hero(), view = () => g.world().dun;
  const here = () => D.floorOf(hero().p.x, hero().p.z), stOf = (f) => D.fix(S(), f.d.id);
  const say = async (...l) => { g.hush(true); for (const t of l) await g.ui.say('', t); g.ui.talkEnd(); g.hush(false); };
  // 部品を読み、その階を出す
  async function open(p) {
    const w = g.world(), f = D.floorOf(p.x, p.z); slide = null; pushT = 0;
    if (!w.dun) { g.loading.open(); g.loading.paint(0.2); const a = {}; for (const n of ['dungeon', 'tower']) try { const m = await g.glb(n); m.scene.traverse((q) => { if (q.isMesh && (n !== 'tower' || q.name === 'tw_spring')) a[q.name] = q.geometry; }); } catch { g.ui.toast('ダンジョンの絵を読み込めませんでした。かんたんな形で表示しています', true); } g.loading.paint(0.7); await g.wait(40); w.dun = new Dungeon(w, a); g.parts(a); g.loading.paint(1); await g.wait(80); g.loading.close(); }
    if (!den && (f.d.air || f.d.look === 'magma')) { den = {}; g.loading.open(); g.loading.paint(0.4); try { const m = await g.glb('den'); m.scene.traverse((q) => { if (q.isMesh) den[q.name] = q.geometry; }); } catch { den = null; g.ui.toast('ここの絵を読み込めませんでした。かんたんな形で表示しています', true); } Object.assign(w.dun.a, den); g.parts(den || {}); g.loading.paint(1); await g.wait(60); g.loading.close(); }
    if (D.windy(f) && !wind) { wind = {}; g.loading.open(); g.loading.paint(0.4); try { const m = await g.glb('windcave'); m.scene.traverse((q) => { if (q.isMesh) wind[q.name] = q.geometry; }); } catch { wind = null; g.ui.toast('風穴の絵を読み込めませんでした。かんたんな形で表示しています', true); } Object.assign(w.dun.a, wind); g.parts(wind || {}); g.loading.paint(1); await g.wait(60); g.loading.close(); }
    if (D.noisy(f) && !ice) { ice = {}; g.loading.open(); g.loading.paint(0.4); try { const m = await g.glb('echocave'); m.scene.traverse((q) => { if (q.isMesh) ice[q.name] = q.geometry; }); } catch { ice = null; g.ui.toast('氷穴の絵を読み込めませんでした。かんたんな形で表示しています', true); } Object.assign(w.dun.a, ice); g.parts(ice || {}); g.loading.paint(1); await g.wait(60); g.loading.close(); }
    if (D.starry(f) && !stars) { stars = {}; g.loading.open(); g.loading.paint(0.4); try { const m = await g.glb('starpath'); m.scene.traverse((q) => { if (q.isMesh) stars[q.name] = q.geometry; }); } catch { stars = null; g.ui.toast('星の道の絵を読み込めませんでした。かんたんな形で表示しています', true); } Object.assign(w.dun.a, stars); g.parts(stars || {}); g.loading.paint(1); await g.wait(60); g.loading.close(); } trail = null;
    if (D.wet(f)) for (const k in w.a) if (/^dwl?_/.test(k)) w.dun.a[k] = w.a[k];
    w.dun.show(f, S()); w.dun.near(p); const st = stOf(f); if (g.won(f.d)) st.boss = true; if (f.i > st.deep) st.deep = f.i;
  }
  // 島の入り口にいるか。まだ入れない時は、しらべるだけ
  const gate = (p) => { const d = D.duns.find((q) => Math.hypot(q.door.x - p.x, q.door.z - p.z) < 2.9); return d ? { kind: 'dungate', d, d1: 1, text: g.may(d) ? d.go || 'はいる' : 'しらべる' } : null; };
  async function enter(d) {
    if (!g.may(d)) { g.sfx('no'); await say(...d.shut); return; }
    const st = D.fix(S(), d.id); let i = 0; if (d.ride) { g.sfx('orb'); if (!st.flag.seen) { g.sfx('omen'); await say(...d.ride); st.flag.seen = true; } }
    if (st.deep > 0) { g.hush(true); g.ui.sheet(); i = await g.ui.choose(`${d.name}。どこへ 行く？`, [...d.floors.slice(0, st.deep + 1).map((f, k) => [f.name, k, k === st.deep]).reverse(), ['やめる', -1]]); g.ui.closeSheet(); g.hush(false); if (i < 0) return; }
    await g.climb(D.enter(d.id, i), true); if (st.deep === 0 && !S().dunTip) { S().dunTip = true; g.ui.toast('ダンジョンの地図は、左下の地図に ふれると ひらく'); }
  }
  async function touch(q) {
    if (q.kind === 'dungate') return enter(q.d); const { f, o } = q, s = S(), h = hero(), st = stOf(f), face = () => { h.rot = Math.atan2(o.x - h.p.x, o.z - h.p.z); };
    if (o.t === 'up') return g.climb(f.i ? D.spot(f.d.floors[f.i - 1], 'down') : D.leave(f.d.id)); if (o.t === 'lift') return g.climb(D.leave(f.d.id)); if (o.t === 'down') return g.climb(D.enter(f.d.id, f.i + 1), true);
    if (o.t === 'sign' || o.t === 'find') { face(); await say(...o.lines); return; } if (o.t === 'spring') { g.heal(); return; }
    if (o.t === 'reset') { face(); g.sfx('kane', 0.5); st.rocks = undefined; delete st.rocks; view().reset(s); g.ui.toast('鐘の音で、岩が もとの所へ もどった'); return; }
    if (o.t === 'cart') return trolley(f, o); if (o.t === 'pad') return glide(f, o);
    if (o.t === 'horn') return call(f, o);
    face(); const r = D.use(s, f, o, g.add); if (!r) return; view().sync();
    if (r.kind === 'mirror') { g.sfx('mirror'); view().hush(); g.refresh(); g.save(); return; }
    if (r.kind === 'chest') { g.sfx('buy'); if (o.key) { g.sfx('clear'); await say('宝箱から「坑道の鍵」を 見つけた！　鍵のかかった とびらを、1つ あけられる。'.replace('坑道', f.d.keyname || 'とびら')); } else g.ui.toast(o.gold ? `宝箱から ${o.gold}ゴールド！` : `宝箱から「${ITEMS[o.item].name}」×${o.n || 1}！`); }
    if (r.kind === 'plug') { g.sfx('splash'); g.sfx('lever'); g.ui.toast('スポンッ！ 大がめの 水が あふれて、北へ ながれていく……！'); opened(f, o.flag); }
    if (r.kind === 'lever') { g.sfx('lever'); g.ui.toast(o.say?.[+r.on] || (r.on ? 'ガコン！ 赤の線路に つながった' : 'ガコン！ 白の線路に つながった')); }
    if (r.kind === 'tide') return tide(r);
    if (r.kind === 'wind') { g.sfx('lever'); g.sfx('wind', 0.8); view().gust(); g.ui.toast(`びゅうっ！ 風が ${D.WINDNAME[r.to]}へ ふきはじめた`); g.refresh(); g.save(); return; }
    if (r.kind === 'lamp') { g.sfx('orb'); g.ui.toast(`火が ともった！　${r.n}／${r.all}`); if (r.n === r.all) opened(f, o.flag); }
    if (r.kind === 'locked') { g.sfx('no'); await say('大きな錠前が かかっている。……この階の どこかに、鍵が あるはずだ。'); }
    if (r.kind === 'unlock') { g.sfx('door'); g.ui.toast('ガチャリ……！ とびらの鍵が ひらいた！'); }
    g.refresh(); g.save(true);
  }
  // 水かさが かわる。輪をまわす → 水が うごくのを 引いて見せる → 道が かわる
  async function tide(r) {
    const v = view(), up = r.to > r.was; g.hush(true); g.sfx('lever'); v.turn(r.o); await g.wait(420); const f = here(), h = hero().p, mark = { 0: ',', 1: '-', 2: '^' }[r.to], c = f.cells.map((q, i) => (q === mark ? D.posOf(f, i % f.w, Math.floor(i / f.w)) : null)).filter(Boolean).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[1]; if (c) g.shot({ x: c.x * 0.7 + h.x * 0.3, z: c.z * 0.7 + h.z * 0.3 }); g.sfx('quake'); g.sfx('splash'); v.flow(); const n = setInterval(() => g.sfx('splash', 0.5), 800); await g.wait(2900); clearInterval(n); if (r.to === 1) g.sfx('door');
    g.ui.toast(r.to === 2 ? '水が 高くなった！ 赤い橋が うかんだ' : r.to === 0 ? '水が 低くなった！ 川底の道が あらわれた' : up ? '水が ふえた！ 黄色い橋が うかんだ' : '水が へった！ 黄色い橋が あらわれた'); await g.wait(350); g.shot(null); g.hush(false); g.refresh(); g.save(true);
  }
  // ラッパで「おーい」と よぶ。声が はねかえって いくのを、画面が 追いかける
  async function call(f, o) {
    const h = hero(), v = view(), s = S(), was = stOf(f), before = { ...was.flag }, [a, b] = D.WINDS[o.to]; g.hush(true); h.p.x = o.x - a * 1.35; h.p.z = o.z - b * 1.35; h.rot = Math.atan2(a, b); await g.wait(160); const r = D.use(s, f, o, g.add), cam = { x: o.x, z: o.z, far: 1.45 }; g.sfx('horn'); await g.wait(420); g.shot(cam); let n = 0;
    await v.shout(r, cam, { bell: () => g.sfx('rin', n++), turn: () => g.sfx('ping') });
    if (r.open.length) { const d = f.things.find((q) => q.t === 'gate' && q.flag === r.open[0]); await g.wait(250); cam.x = d.x; cam.z = d.z + 1; await g.wait(350); v.sync(); g.sfx('door'); g.sfx('quake'); await g.wait(1150); g.sfx('clear'); g.ui.toast('チリン……！ 鈴の音で、とじた戸が ひらいた！'); await g.wait(500); g.save(true); }
    else { await g.wait(250); const near = r.hits.find((q) => !before[`${f.i}${q.o.flag}`]), all = near && f.things.filter((q) => q.t === 'chime' && q.flag === near.o.flag).length; g.ui.toast(near ? `鈴が ${r.hits.filter((q) => q.o.flag === near.o.flag).length}／${all} 鳴った。ひと声で ぜんぶ 鳴らそう` : r.hits.length ? 'チリン……。この鈴の戸は、もう ひらいている' : r.end === 'gate' ? 'とじた戸に さえぎられて、声が とまった' : r.end === 'stop' ? 'つららの柱に さえぎられて、声が とまった' : '声は だれにも とどかず、きえていった……。鏡の むきを かえてみよう'); }
    g.shot(null); g.hush(false); g.refresh(); g.save();
  }
  const opened = (f, flag) => { view().sync(); setTimeout(() => { g.sfx('clear'); g.ui.toast(f.things.find((o) => o.flag === flag && o.ice) ? '氷のかべが、しゅうっと とけた！' : 'ゴゴゴ……！ とじた戸が ひらいた！'); }, 900); };
  async function trolley(f, o) {
    const h = hero(), v = view(); g.hush(true); g.sfx('ok'); h.p.x = o.x; h.p.z = o.z; g.lift(0.62); await g.wait(250); g.sfx('lever'); const t = setInterval(() => g.sfx('step'), 130); const to = await v.go(o); clearInterval(t); g.sfx('hit'); await g.wait(200);
    const i = [[0, -1], [0, 1], [1, 0], [-1, 0]].find(([a, b]) => D.cellAt(f, to.q + a, to.r + b) === '.' && !f.things.some((q) => q.q === to.q + a && q.r === to.r + b)) || [0, 1]; g.lift(0); h.p.x = to.x + i[0] * 2; h.p.z = to.z + i[1] * 2; h.rot = Math.atan2(...i); g.hush(false); g.save();
  }
  // 舞い台から、のり帆で とぶ
  async function glide(f, o) {
    const h = hero(), v = view(), st = stOf(f), e = D.fly(st, f, o); if (!e) { g.sfx('no'); g.ui.toast(`いまは ${D.WINDNAME[D.windOf(st, f)]}むきの風。ここからは とべない`); return; }
    g.hush(true); h.p.x = o.x; h.p.z = o.z; h.rot = Math.atan2(e.q - o.q, e.r - o.r); g.sfx('door'); g.sfx('wind', 1); await g.wait(180); h.hang = true; await v.glide(o, e, g.lift); h.hang = false; g.lift(0); g.sfx('step'); g.hush(false); g.refresh(); g.save();
  }
  // 歩いている間の しごと。氷の上では true を返し、ふつうの歩きを止める。dx,dz=進みたい向き
  function walk(dt, dx, dz, m) {
    const f = here(), h = hero(); if (!f || !view()) return false; const v = view(), st = stOf(f), rocks = v.now.rocks; if (!st.boss && g.won(f.d)) st.boss = true; if (st.boss && f.flood !== undefined && D.tideOf(st, f) !== f.flood) { st.flag[`${f.i}tide`] = f.flood; g.sfx('quake'); g.sfx('splash'); v.flow(); g.ui.toast('ゴゴゴゴ……！ 大水門が ひらいて、水が かけぬけていく！'); g.save(true); }
    if (D.starry(f)) constellation(f, st, h);
    if (slide && Math.hypot(slide.x - h.p.x, slide.z - h.p.z) > slide.l + 2) slide = null;                                   // べつの所へ うつされた時は、すべるのを やめる
    if (slide) { const ex = slide.x - h.p.x, ez = slide.z - h.p.z, l = Math.hypot(ex, ez), q = Math.min(l, 9.5 * dt); moved += q; if (l < 0.05) { h.p.x = slide.x; h.p.z = slide.z; slide = null; return true; } const side = slide.dq ? 'z' : 'x', fw = slide.dq ? 'x' : 'z', a = slide[side] - h.p[side]; h.p[side] += Math.sign(a) * Math.min(Math.abs(a), 7 * dt); h.p[fw] += Math.sign(slide[fw] - h.p[fw]) * Math.min(Math.abs(slide[fw] - h.p[fw]), q); h.rot = Math.atan2(slide.dq, slide.dr); return true; }
    const [q, r] = D.cellOf(f, h.p.x, h.p.z); if (m < 0.05) { pushT = 0; return D.cellAt(f, q, r) === '_' && false; }
    const a = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
    if (D.cellAt(f, q, r) === '_') { const e = D.slide(st, f, rocks, q, r, ...a); h.rot = Math.atan2(...a); if (e.n) { const p = D.posOf(f, e.q, e.r); slide = { ...p, dq: a[0], dr: a[1], l: Math.hypot(p.x - h.p.x, p.z - h.p.z) }; moved = 0; g.sfx('splash'); } return true; }
    const k = rocks.find((o) => { const p = D.posOf(f, o.q, o.r), u = a[0] ? (p.x - h.p.x) * a[0] : (p.z - h.p.z) * a[1], w = a[0] ? p.z - h.p.z : p.x - h.p.x; return u > 0 && u < 1.68 && Math.abs(w) < 0.95; });
    if (!k) { pushT = 0; return false; } if ((pushT += dt) < 0.3) return false; pushT = -0.55; const t = D.push(st, f, rocks, k, ...a); if (!t) { g.sfx('hit'); return false; }
    g.sfx('quake'); if (t.plate) setTimeout(() => { g.sfx('smash'); if (!t.done) g.ui.toast('ゴトン！ 岩が 床板に はまった'); }, 700); if (t.done) { opened(f, f.things.find((o) => o.t === 'plate' && o.q === k.q && o.r === k.r).flag); g.save(true); } return false;
  }
  // 星の橋を わたる。むこうの島に 足がついたら、うしろの橋が きえる
  function constellation(f, st, h) {
    if (busy || D.tied(st, f)) return; const i = D.spanAt(f, ...D.cellOf(f, h.p.x, h.p.z)), over = () => { const e = D.endNear(f, trail.i, h.p), c = f.spans[trail.i].ends[e], p = D.posOf(f, c.q, c.r); return [e, Math.hypot(p.x - h.p.x, p.z - h.p.z)]; }; if (trail && trail.f !== f) trail = null;
    if (trail && i !== trail.i) { const [e, d] = over(), at = e === trail.from ? null : trail.i; if (at === null) { if (d < 1.4 || i >= 0) trail = null; } else if (i >= 0 || D.isleAt(f, ...D.cellOf(f, h.p.x, h.p.z)) === f.spans[at].ends[e].isle && inside(f, at, e, h.p) > 0.65) { trail = null; step(f, st, at, f.spans[at].ends[e].isle); } }
    if (!trail && i >= 0) trail = { f, i, from: D.endNear(f, i, h.p) };
  }
  // 橋の はしから、島の中へ どれだけ 入ったか
  function inside(f, i, e, p) { const o = f.spans[i].ends[e], c = f.spans[i].cells.find(([q, r]) => Math.abs(q - o.q) + Math.abs(r - o.r) === 1), a = D.posOf(f, o.q, o.r); return (p.x - a.x) * (o.q - c[0]) + (p.z - a.z) * (o.r - c[1]) + D.CELL / 2; }
  async function step(f, st, i, isle) {
    const r = D.cross(st, f, i), v = view(); v.link(i, r.done); g.sfx('rin', Math.min(7, f.spans.reduce((a, s) => a + s.n, 0) - r.left)); g.refresh(); g.save();
    if (r.done) return bond(f); if (D.stranded(st, f, isle)) return carry(f, st); g.ui.toast(r.gone ? `星が ひとつ むすばれた。のこりの橋 ${r.left}` : 'ふたごの星が、ひとつ 光った。あと 1回 わたれる');
  }
  // 星座が むすばれた。引いて ぜんたいを見せ、戸が ひらく
  async function bond(f) {
    busy = true; g.hush(true); const l = f.spans.flatMap((s) => s.ends.map((e) => D.posOf(f, e.q, e.r))), x = l.map((p) => p.x), z = l.map((p) => p.z), d = f.things.find((o) => o.t === 'gate' && o.flag === 'main'), cam = { x: (Math.min(...x) + Math.max(...x)) / 2, z: (Math.min(...z) + Math.max(...z)) / 2 + 3, far: 2.5 }; await g.wait(420); g.shot(cam); g.sfx('orb'); await g.wait(2300); g.sfx('clear'); await g.wait(900); Object.assign(cam, { x: d.x, z: d.z + 1, far: 1 }); await g.wait(350); g.sfx('door'); g.sfx('quake'); await g.wait(1000); g.ui.toast('星座が むすばれた！ とじた戸が ひらいた！'); await g.wait(500); g.shot(null); g.hush(false); busy = false; g.refresh(); g.save(true);
  }
  // もう わたれる橋がない。流れ星が はじめの所へ はこんでくれる
  async function carry(f, st) {
    busy = true; g.hush(true); const h = hero(), v = view(), a = { ...h.p }, e = D.spot(f, 'up'), n0 = (st.flag[`${f.i}miss`] || 0) + 1; g.ui.toast('わたれる橋が もう ない……。流れ星が むかえに 来た！'); g.sfx('ping'); await g.wait(900); g.sfx('door'); h.rot = Math.atan2(e.x - a.x, e.z - a.z); h.hang = true;
    await new Promise((ok) => { let t0 = performance.now(); const T = 900 + Math.hypot(e.x - a.x, e.z - a.z) * 28, fly = () => { const u = Math.min(1, (performance.now() - t0) / T), k = u * u * (3 - 2 * u), y = Math.sin(Math.PI * u) ** 0.8 * 2.6; h.p.x = a.x + (e.x - a.x) * k; h.p.z = a.z + (e.z - a.z) * k; g.lift(y - D.groundY(f, h.p.x, h.p.z)); v.comet(h.p.x, y + 2.15, h.p.z); if (u < 1) { setTimeout(fly, 16); return; } ok(); }; fly(); });
    h.hang = false; g.lift(0); v.comet(); h.rot = e.rot; D.mend(st, f); v.link(-1); g.sfx('rin', 2); await g.wait(500); g.hush(false); busy = false; g.ui.toast(n0 === 2 ? '橋が もとに もどった。地図の星が、つぎの橋を おしえてくれる' : '橋が もとに もどった。わたる順を かえてみよう'); g.refresh(); g.save();
  }
  // ふき出す湯に あたると、さっき立っていた 安全な所へ とばされる（傷は つかない）
  function jets() {
    const f = here(), h = hero(), v = view(), l = f.things.filter((o) => o.t === 'geyser'); if (!l.length) return; const d = l.map((o) => [Math.hypot(o.x - h.p.x, o.z - h.p.z), o]).sort((a, b) => a[0] - b[0])[0]; if (!safe || safe.f !== f || d[0] > 1.75) { safe = { f, x: h.p.x, z: h.p.z, rot: h.rot }; }
    if (d[0] < 1.25 && D.geyserAt(d[1], v.t).k === 'blow') { const a = { ...h.p }, b = safe; g.hush(true); g.sfx('splash'); let n = 0; const fly = () => { n = Math.min(1, n + 1 / 15); h.p.x = a.x + (b.x - a.x) * n; h.p.z = a.z + (b.z - a.z) * n; h.rot += 0.4; g.lift(1.9 * Math.sin(n * Math.PI)); if (n < 1) { setTimeout(fly, 33); return; } g.lift(0); h.rot = b.rot; g.sfx('hit'); g.hush(false); g.ui.toast('あちちっ！ 湯が しずまった すきに、わたろう'); }; fly(); }
  }
  // 地図にのせる しるし
  function things() { const f = here(), st = stOf(f), K = { up: 'up', down: 'down', chest: 'chest', lamp: 'lamp', lever: 'lever', valve: 'lever', plug: 'lever', spring: 'spring', lift: 'lift', cart: 'lift', vane: 'lever', pad: 'pad', mirror: 'mirror', horn: 'horn', chime: 'bell' }; return f.things.filter((o) => K[o.t] && !(o.t === 'chest' && st.got.includes(o.id))).map((o) => ({ kind: K[o.t], x: o.x, z: o.z, off: o.t === 'valve' ? D.tideOf(st, f) === o.to : o.t === 'lamp' ? !st.got.includes(o.id) : o.t === 'pad' ? !D.fly(st, f, o) : o.t === 'chime' ? !D.flagOn(st, f, o.flag) : o.t === 'lift' && !st.boss })); }
  return { open, gate, touch, walk, things, jets, stop() { slide = null; }, get sliding() { return !!slide; } };
}
