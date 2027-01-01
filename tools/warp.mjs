// ワープの画面を確かめる。node tools/warp.mjs 出力の頭 幅 高さ 倍率 [pics 土地…]
// pics を付けると、土地の札にする絵を撮って 出力の頭-pic-土地.png に出す（tools/blender は使わない。ゲームの景色そのもの）
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, w = 390, h = 844, sc = 1, pics, ...only] = process.argv.slice(2);
const port = 7800 + (process.pid % 700), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 500))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 600))); p.setDefaultTimeout(40000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', String(m).slice(0, 900)); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}-${n}.png` });
const until = async (f, n = 400, a) => { for (let i = 0; i < n; i++) { if (await G(f, a)) return true; await idle(70); } return false; };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
await begin(p, 'chochiko', 'c6-end'); await G(() => { const s = game.s; s.clock = 90; s.party.form = { chochiko: 2, haniusa: 2, kakiguma: 1, karebaku: 1, kazekomori: 1, denchi: 1 }; game.setLv(30); game.foes.calm(1e9); game.quiet(); game.refresh(); });
if (pics) {                                                      // 札の絵: 道具・人・文字をかくし、遠くを見わたす
  const V = { meguri: [1, 21, 3.14, 0.02], isle: [1000, 33, 3.14, 0.05], yoi: [-2000, 33, 3.14, 0.04], kuro: [-2500, 21, 3.14, 0.03], kaze: [-3499.4, 8, 3.14, 0.0], ...JSON.parse(process.env.VIEWS || '{}') };
  await p.addStyleTag({ content: '#top>*:not(#view){visibility:hidden!important}' });
  for (const k of only.length ? only : Object.keys(V)) { const [x, z, r, tilt] = V[k]; await G(async ([k, x, z, r, tilt]) => { if (k === 'isle') await game.openIsle(); else if (k === 'yoi') await game.openYoi(); else if (k === 'kuro') await game.openKuro(); else if (k !== 'meguri') await game.openSea(k); game.go(x, z, r); game.cam.yaw = r - Math.PI; game.cam.tilt = tilt; game.hero.obj.traverse((o) => { if (o.isMesh) o.layers.disableAll(); }); }, [k, x, z, r, tilt]); await idle(1500); await p.locator('#top').screenshot({ path: `${out}-pic-${k}.png` }); }
  await br.close(); await server.close(); process.exit();
}
const press = async (k) => { await until(() => game.mode === 'walk' && !document.getElementById('warpb').hidden); await p.locator('#warpb').click(); await p.waitForSelector('#warp'); await idle(350); if (k) await shot(k); };
// はじめ: めぐり島だけ
await G(() => { const s = game.s; s.seen = ['port', 'mill']; s.been = []; s.story.last = 'c1-end'; game.refresh(); game.go(22, 30, Math.PI); }); await idle(1200); console.log(await G(() => game.mode)); await shot('field');
const over = await G(() => { const a = document.getElementById('warpb').getBoundingClientRect(), b = document.getElementById('mate').getBoundingClientRect(); return [a.width, a.height, a.top - b.bottom]; }); ok(over[1] >= 44 && over[2] >= 3, `野のボタンの大きさと すきま ${over.map(Math.round)}`);
await press(); let L = await G(() => [...document.querySelectorAll('.wland')].map((c) => c.dataset.land)); ok(L.join() === 'meguri', `はじめは めぐり島だけ ${L}`); await p.locator('.whead button').click(); ok(await until(() => game.mode === 'walk' && !document.getElementById('warp')), 'とじる');
// 物語が すすんだあと
await G(async () => { const s = game.s; s.story.last = 'c6-end'; s.seen = [...new Set(['port', 'mill', 'tree', 'ring', 'lake', 'tower', 'yashiro', 'port2', 'flower'])]; game.yoi.book(s).seen = true; game.refresh(); }); await press('list');
L = await G(() => [...document.querySelectorAll('.wland')].map((c) => c.dataset.land)); ok(['meguri', 'isle', 'yoi', 'kuro', 'kaze'].every((k) => L.includes(k)), `前からの記録でも、行った土地が ならぶ ${L}`);
const go = async (land, i, name) => {
  await G((k) => { const c = document.querySelector(`[data-land=${k}]`); if (!c.classList.contains('on')) c.querySelector('.wtop').click(); }, land); await idle(450); const b = await G(([k, sc]) => [...document.querySelectorAll(`[data-land=${k}] .wstop`)].map((x) => { const r = x.getBoundingClientRect(); return [r.width, r.height, x.scrollWidth > x.clientWidth + 1 ? x.textContent : '']; }), [land]); ok(b.length && b.every(([w, h, t]) => w >= 130 && h >= 50 && !t), `${land} ボタン${b.length}個 ${b.map((r) => r.slice(0, 2).map(Math.round).join('x')).slice(0, 2)} ${b.map((r) => r[2]).join('')}`);
  const wide = await G(() => document.querySelector('.wbody').scrollWidth <= document.querySelector('.wbody').clientWidth + 1); ok(wide, '横に はみ出さない'); if (name) await shot(name); await p.locator(`[data-land=${land}] .wstop`).nth(i).click(); if (name) { await shot(`${name}-fx`); }
  ok(await until(() => game.mode === 'walk' && !document.getElementById('warp') && !document.getElementById('warpfx')), `${land} へ つく`); await idle(900);
};
await go('isle', 0, 'isle'); ok(await G(() => game.hero.p.x > 900), '五彩の島'); await shot('at-isle'); await press(); await go('kuro', 0, 'kuro'); ok(await G(() => game.s.been.includes('kuro:hama')), 'くろがね島の しるし');
await press(); await go('kaze', 0); ok(await G(() => game.sea.onSea(game.hero.p.x)), 'かざおり島'); await G(() => { const q = game.sea.at('kaze', 0, 27); game.go(q.x, q.z, Math.PI); }); await idle(700); ok(await G(() => game.s.been.includes('kaze:sato')), '歩いて行くと、行き先が ふえる'); await press('kaze'); await go('meguri', 0); ok(await G(() => Math.hypot(game.hero.p.x, game.hero.p.z - 9.5) < 2), 'めぐり里へ もどる');
await G(async () => { game.save?.(); dispatchEvent(new Event('pagehide')); }); await idle(300); const been = await G(() => JSON.stringify(Object.entries(localStorage)).includes('kaze:sato')); ok(been, '行った所が 記録に のこる');
await press(); await p.keyboard.press('Escape'); ok(await until(() => game.mode === 'walk'), 'Escで とじる'); ok(!errs.length, errs.length ? errs.join('\n') : 'エラーなし'); await br.close(); await server.close();
