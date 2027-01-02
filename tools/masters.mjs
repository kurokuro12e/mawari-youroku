// 船の土地ではない所の輪守（五彩・くろがね・千年樹）との勝負と、しるし一覧。node tools/masters.mjs 出力の頭 幅 高さ 倍率 isle|kuro|meguri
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

await begin(p, 'chochiko', id === 'meguri' ? 'c6-b' : 'c6-end'); await G(() => { const s = game.s; s.clock = 90; s.party.form = { chochiko: 2, haniusa: 2, kakiguma: 1, karebaku: 1, kazekomori: 1, denchi: 1 }; game.setLv(30); game.foes.calm(1e9); game.quiet(); game.refresh(); });
await G(async (id) => { if (id === 'isle') { await game.openIsle(); } if (id === 'kuro') await game.openKuro(); game.refresh(); }, id); await until(() => game.npcs.some((n) => n.d.master)); await idle(1200);
{ const m = await G((id) => { const m = game.sea.MASTERS.find((x) => x.land === id), n = game.npcs.find((q) => q.d.id === m.id), p = { x: m.x, z: m.z }; game.world.resolve(p); return { in: !!n && !n.away, off: Math.hypot(p.x - m.x, p.z - m.z) }; }, id); ok(m.in && m.off < 0.5, `輪守が いる ${JSON.stringify(m)}`); }
{
    const m = await G((id) => { const m = game.sea.MASTERS.find((x) => x.land === id); game.foes.calm(1e9); game.go(m.x + 1.5 * Math.sin(m.rot), m.z + 1.5 * Math.cos(m.rot), m.rot + Math.PI); game.cam.yaw = m.rot; return { id: m.id, name: m.name, gold: game.s.gold, mark: m.mark }; }, id); await idle(900); await p.locator('#act').click(); await idle(900); await shot('master-talk');
    ok(await until(() => [...document.querySelectorAll('#sheet button')].some((b) => /勝負する！/.test(b.textContent))), '勝負するか えらべる'); await shot('master-ask'); await p.locator('#sheet button').filter({ hasText: /勝負する！/ }).click();
    ok(await until(() => game.mode === 'battle' && !!game.view.b, 600), '勝負がはじまる'); await idle(2600); await shot('master-fight'); ok(await G(() => game.view.b.foes.length === 6 && !!game.view.b.ring), '6体の輪'); await G(() => { const b = game.view.b; for (let n = 0; n < 9 && !b.result; n++) for (const f of b.foes) if (f.hp > 0) { f.away = false; b.hit(f, 1e7, b.allies[0]); } if (!b.result) b.end('win'); });
    let got = false; for (let i = 0; i < 500 && !got; i++) { got = await G((mk) => !document.getElementById('keyget').hidden && !!document.querySelector('#keyget .wmark') && document.getElementById('talk').textContent.includes(mk), m.mark); if (!got) { await tap(); await p.keyboard.press('Enter'); await idle(80); } } ok(got, `「${m.mark}」をもらう`); await idle(700); await shot('master-mark');
    ok(await until(() => game.mode === 'walk'), 'もどる'); ok(await G((m) => game.s.masters[m.id] === 1 && game.s.gold >= m.gold, m), '勝った数が のこる');
}
const push = (t) => G((t) => { const b = [...document.querySelectorAll('button')].find((q) => q.textContent.trim().startsWith(t)); b?.click(); return !!b; }, t); await p.locator('#menu').click(); await idle(1500); await push('やくそく'); await idle(700); const go = await push('ランク'); if (go) { await idle(900); await G(() => document.querySelector('.rkmarks')?.scrollIntoView({ block: 'center' })); await idle(300); ok(await G(() => document.querySelectorAll('.rkmarks .got').length === 1 && document.querySelectorAll('.rkmarks svg').length === 7), 'しるし一覧に 1つ'); await shot('marks'); } else ok(false, 'ランクの画面');
ok(!errs.length, errs.length ? errs.join('\n') : 'エラーなし'); await br.close(); await server.close(); process.exit();
