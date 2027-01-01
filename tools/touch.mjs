// 指（タッチ）で輪をなぞる確認と、クアドラに負けて再戦した時の曲の確認。node tools/touch.mjs 出力 ring|song [1ファイル版のパス]
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, part = 'ring', file, id = 'quadra'] = process.argv.slice(2), port = 9200 + (process.pid % 500);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = file ? null : await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files'] });
const cx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await cx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 700))); p.setDefaultTimeout(60000);
const G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), cdp = await cx.newCDPSession(p);
await p.goto(file ? 'file://' + file : `http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices'))); await begin(p); await G(() => { const q = game.renderer, d = q.render.bind(q); let n = 0; q.render = (...a) => { if (window.__draw || n++ % 12 === 0) d(...a); }; }); await G(() => game.foes.calm(1e9));
const T = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 1]) => ({ x, y, id })) });
const press = () => G(() => { document.getElementById('result')?.dispatchEvent(new Event('pointerdown', { bubbles: true })); if (!document.getElementById('talk').hidden) document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); });
const over = async () => { for (let i = 0; i < 300 && await G(() => game.mode !== 'walk'); i++) { await press(); await idle(90); } };
if (part === 'ring') {
  const start = async () => { await G(() => { game.go(9, -24); game.fight({ d: { foes: ['kakiguma'] }, p: {}, y: { obj: {} } }, false); }); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 1.8); await G(() => { const f = game.view.b.foes[0]; f.hp = f.max = 1e6; f.stun = 1e6; game.view.b.allies.forEach((x) => { x.act = 1e6; }); }); };
  await start(); const c = await G(() => { const v = game.view, r = v.root.getBoundingClientRect(); return { x: r.left + v.cx, y: r.top + v.cy, R: v.R }; }), rot = () => G(() => game.view.b.rot), pt = (a, k = 1, id = 1) => [c.x + Math.cos(a * Math.PI / 180) * c.R * k, c.y + Math.sin(a * Math.PI / 180) * c.R * k, id];
  const swipe = async (a0, a1, k = 1, id = 1) => { await T('touchStart', pt(a0, k, id)); for (let i = 1; i <= 14; i++) await T('touchMove', pt(a0 + (a1 - a0) * i / 14, k, id)); await idle(120); await T('touchEnd'); await idle(350); };
  const turns = async (m, a0 = -90, a1 = 30, k = 1) => { const r = await rot(); await swipe(a0, a1, k); const n = await rot() - r; ok(Math.abs(n) >= 1, `${m}（${n}つ）`); };
  await turns('指でなぞると、輪が回る'); await turns('逆にも回る', 30, -90); await turns('輪のふちからでも回る', -150, -40, 1.42); await turns('まん中からでも回る', -90, 60, 0.4);
  for (const [i, a] of [-90, -30, 30, 90, 150, 210].entries()) await turns(`枠${i + 1}の上から`, a, a + 100);
  const r1 = await rot(); await T('touchStart', pt(200, 1, 1)); await T('touchStart', pt(200, 1, 1), pt(-90, 1, 2)); for (let i = 1; i <= 14; i++) await T('touchMove', pt(200, 1, 1), pt(-90 + i * 9, 1, 2)); await idle(120); await T('touchEnd', pt(200, 1, 1)); await T('touchEnd'); await idle(300); ok(await rot() !== r1, 'ほかの指が画面にのっていても、あとからなぞった指で回る');
  // 指をのせたまま戦いが終わっても、次の戦いで回せる
  await T('touchStart', pt(-90)); for (let i = 1; i <= 6; i++) await T('touchMove', pt(-90 + i * 8)); await G(() => { const b = game.view.b; b.hit(b.foes[0], 1e7, b.allies[0], true); }); await over(); await T('touchEnd'); await idle(400);
  await start(); await turns('なぞったまま戦いが終わっても、次の戦いで回せる'); await turns('そのあとも回せる', 30, -90);
  await T('touchStart', pt(-90)); await G(() => { const b = game.view.b; b.hit(b.foes[0], 1e7, b.allies[0], true); }); await over(); await T('touchEnd'); await start(); await turns('指をのせたまま終わっても、次の戦いで回せる');
  await T('touchStart', pt(-90)); await T('touchMove', pt(-70)); await T('touchCancel'); await turns('電話などで指が取り消されても、また回せる');
  await p.screenshot({ path: `${out}/touch-ring.png` });
} else {
  const song = () => G(() => { const m = game.musicState(); return m.now + '/' + m.playing; });
  await G((id) => { const s = game.s, n = game.legends.find((q) => q.id === id).need; s.party.order = [...n, 'chochiko', 'haniusa'].slice(0, 6); s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); game.setLv(5); s.wins = 3; }, id); if (id === 'houou') await G(() => game.openIsle()); await idle(300);
  for (let n = 1; n <= 3; n++) {
    await G(async (k) => { await game.climb(game.dun.enter(game.dun.denOf(k).id, 0)); game.foes.calm(0); }, id); await G((id) => { const f = game.foes.list.find((q) => q.d.kind === id && q.d.lord); game.foes.waiting = game.foes.lords = [id]; f.calm = 0; game.go(f.d.x, f.d.z + 6); game.fight(f, false); }, id);
    for (let i = 0; i < 400 && await G(() => game.mode !== 'battle'); i++) { await press(); await G(() => [...document.querySelectorAll('.choices button')].find((b) => /^(いどむ$|いつもどおり)/.test(b.textContent))?.click()); await idle(70); }
    await p.waitForFunction(() => game.view.time > 2.2); await p.waitForFunction((id) => game.musicState().now === id, id, { timeout: 15000 }).catch(() => {}); ok(await song() === id + '/started', `${n}回目の戦いで、${id}の曲が鳴る ` + await song());
    await G(() => { const b = game.view.b; for (const a of b.allies) if (!a.empty) b.hurt(a, 1e7); }); await over(); await p.waitForFunction(() => ['town', 'field'].includes(game.musicState().now), null, { timeout: 15000 }).catch(() => {}); ok(/^(town|field)\/started/.test(await song()), '負けて入り口にもどると、歩く曲が鳴る ' + await song()); await idle(2200);
  }
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3)); await br.close(); await srv?.close();
