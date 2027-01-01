// 章ごとの島を縦画面で撮って確かめる。node tools/sea.mjs 出力の頭 幅 高さ 倍率 島のid 撮る所…
// 撮る所: x,z,向き,名前[,上下]／map 地図／master 輪守との出会いから戦い・しるしまで。DIST=ビルド先
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, w = 390, h = 844, sc = 1, id = 'kaze', ...spots] = process.argv.slice(2);
const port = 7800 + (process.pid % 700), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 500))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 600))); p.setDefaultTimeout(40000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', String(m).slice(0, 900)); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}-${n}.png` });
const tap = () => G(() => { const t = document.getElementById('talk'); if (!t.hidden) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
const until = async (f, n = 300) => { for (let i = 0; i < n; i++) { if (await G(f)) return true; await tap(); await idle(70); } return false; };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
await begin(p, 'chochiko', 'c6-end');
await G(() => { const s = game.s; s.clock = 90; s.party.form = { chochiko: 2, haniusa: 2, kakiguma: 1, karebaku: 1, kazekomori: 1, denchi: 1 }; game.setLv(30); game.foes.calm(1e9); game.quiet(); game.refresh(); });
const t0 = Date.now(); await G(async (id) => { await game.openSea(id); const q = game.sea.at(id, 0, 53); game.go(q.x, q.z, Math.PI); }, id); console.log('島の用意', Date.now() - t0, 'ms'); await idle(1500);
for (const q of spots) {
  if (q === 'map') { await p.locator('#mapbox').click(); await idle(700); await shot('map'); await p.locator('#mapx').click(); await idle(200); continue; }
  if (q === 'master') {
    const m = await G((id) => { const m = game.sea.MASTERS.find((x) => x.land === id); game.go(m.x, m.z + 1.6, Math.PI); return { id: m.id, name: m.name, gold: game.s.gold, mark: m.mark }; }, id); await idle(900); await p.locator('#act').click(); await idle(900); await shot('master-talk');
    ok(await until(() => [...document.querySelectorAll('#sheet button')].some((b) => /勝負する！/.test(b.textContent))), '勝負するか えらべる'); await shot('master-ask'); await p.locator('#sheet button').filter({ hasText: /勝負する！/ }).click();
    ok(await until(() => game.mode === 'battle' && !!game.view.b, 600), '勝負がはじまる'); await idle(2600); await shot('master-fight'); ok(await G(() => game.view.b.foes.length === 6 && !!game.view.b.ring), '6体の輪'); await G(() => { const b = game.view.b; for (let n = 0; n < 9 && !b.result; n++) for (const f of b.foes) if (f.hp > 0) { f.away = false; b.hit(f, 1e7, b.allies[0]); } if (!b.result) b.end('win'); });
    let got = false; for (let i = 0; i < 500 && !got; i++) { got = await G((mk) => !document.getElementById('keyget').hidden && !!document.querySelector('#keyget .wmark') && document.getElementById('talk').textContent.includes(mk), m.mark); if (!got) { await tap(); await p.keyboard.press('Enter'); await idle(80); } } ok(got, `「${m.mark}」をもらう`); await idle(700); await shot('master-mark');
    ok(await until(() => game.mode === 'walk'), 'もどる'); ok(await G((m) => game.s.masters[m.id] === 1 && game.s.gold >= m.gold, m), '勝った数が のこる'); continue;
  }
  // talk:id その人の前に立って話す
  if (q.startsWith('talk:')) { const n = q.slice(5), d = await G((n) => { const o = game.npcs.find((o) => o.d.id === n); if (!o) return null; const { x, z } = o.d, r = o.d.rot; game.go(x + Math.sin(r) * 1.5, z + Math.cos(r) * 1.5, r + Math.PI); return o.d.name; }, n); ok(d, `${d} がいる`); await idle(900); await p.locator('#act').click(); await idle(1100); ok(await G((d) => document.getElementById('talk').textContent.includes(d.replace(/^.*の/, '')) || !document.getElementById('talk').hidden, d), `${d} と話せる`); await shot(n); ok(await until(() => game.mode === 'walk'), '話しおわる'); continue; }
  // new: 土地の妖を仲間にした隊と、一覧・鍵／wild:番号 野での姿／fight:番号 その妖との戦い
  if (q === 'new') {
    await G(() => { const s = game.s, L = ['kakashimaru', 'momoguruma', 'kamaimori', 'yuokegame', 'kamakurashi', 'andokojo']; s.party.order = L; s.party.hp = Object.fromEntries(L.map((k) => [k, 1])); s.party.form = {}; s.partner = L[0]; game.setLv(30); game.refresh(); }); await idle(300);
    await p.locator('#menu').click(); await idle(2200); await shot('new-team'); for (const [t, n] of [['いちらん', 'list'], ['かぎ', 'keys']]) { await p.getByRole('button', { name: t, exact: true }).click(); await idle(1300); await shot('new-' + n); } await p.getByRole('button', { name: 'とじる', exact: true }).last().click(); await idle(400); ok(await until(() => game.mode === 'walk'), '隊と一覧'); continue;
  }
  if (/^(wild|fight):/.test(q)) {
    const [how, i] = q.split(':'), r = await G(({ id, i, how }) => { const f = game.foes.list.find((f) => f.d.id === id + i); if (!f) return null; const c = game.sea.at(id, 0, 0), a = Math.atan2(c.x - f.p.x, c.z - f.p.z); game.go(f.p.x + Math.sin(a) * 3.4, f.p.z + Math.cos(a) * 3.4, a + Math.PI); game.cam.yaw = a; if (how === 'fight') game.fight(f, false); return f.d.foes; }, { id, i, how }); ok(r, `${how} ${i}: ${r}`);
    if (how === 'wild') { await idle(4200); await shot(q.replace(':', '')); continue; }
    ok(await until(() => game.mode === 'battle' && game.view.time > 2.6, 600), '戦いに入る'); ok(await G(() => game.view.st.foes.every((y) => y.body && y.id === y.want)), '敵の姿がそろう'); await shot(q.replace(':', '')); await G(() => { const a = game.view.b.front[0]; a.gauge = 100; }); await G(() => game.view.b.end('flee')); ok(await until(() => game.mode === 'walk', 400), 'もどる'); continue;
  }
  const [x, z, r, n, tilt = 0] = q.split(','); await G(({ id, x, z, r, tilt }) => { const q = game.sea.at(id, x, z); game.go(q.x, q.z, r); game.cam.yaw = r - Math.PI; game.cam.tilt = tilt; }, { id, x: +x, z: +z, r: +r, tilt: +tilt }); await idle(1300); await shot(n);
}
ok(!errs.length, errs.length ? errs.join('\n') : 'エラーなし'); await br.close(); await server.close();
