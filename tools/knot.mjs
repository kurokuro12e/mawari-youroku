// むすび扉の物語を通す。本島の扉 → くぐる → 物語の場面 → 主との戦い → 帰りの扉。node tools/knot.mjs 出力の頭 幅 高さ 倍率 土地のid
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, w = 390, h = 844, sc = 1, id = 'hono'] = process.argv.slice(2), FLOW = { hono: { last: 'n-c', lv: 30, go: 'n-d', boss: 'n-e', skip: 'g5-t' }, yuki: { last: 'n-e', lv: 33, go: 'n-f', boss: 'n-g', skip: 'g5-b' }, hoshi: { last: 'c5-a', lv: 40, go: 'c5-p' } }[id];
const port = 8600 + (process.pid % 600), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 500))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 600))); p.setDefaultTimeout(40000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', String(m).slice(0, 500)); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), idle = (ms) => p.waitForTimeout(ms), shot = (n) => p.screenshot({ path: `${out}-${n}.png` });
const tap = () => G(() => { const t = document.getElementById('talk'); if (!t.hidden) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }), until = async (f, n = 500, a) => { for (let i = 0; i < n; i++) { if (await G(f, a)) return true; await tap(); await idle(60); } return false; };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
await begin(p, 'chochiko', FLOW.last);
await G((f) => { const s = game.s; s.clock = 90; s.party.form = { chochiko: 2, haniusa: 2, kakiguma: 1, karebaku: 1, kazekomori: 1, denchi: 1 }; game.setLv(f.lv); game.foes.calm(1e9); game.quiet(); game.refresh(); }, FLOW); await idle(1200);
const g = await G((id) => { const g = game.sea.GATES.find((q) => q.id === id), q = game.sea.front(id); game.go(q.x + Math.sin(g.rot) * 3.2, q.z + Math.cos(g.rot) * 3.2, g.rot + Math.PI); game.cam.yaw = g.rot; return q; }, id); await idle(1500); await shot('field');
await G((q) => game.go(q.x, q.z, q.rot + Math.PI), g); await idle(900); ok(await G(() => document.getElementById('act').textContent === '扉を くぐる'), '扉の前で ボタンが かわる'); await p.locator('#act').click();
ok(await until((id) => game.mode === 'walk' && game.sea.landAt(game.hero.p.x)?.id === id, 600, id), 'くぐると、むこうの土地'); await idle(900); await shot('arrive');
const near = async (k) => G((k) => { const q = game.story.stars(game.s)[0]; game.go(q.x, q.z + 2.6, Math.PI); return [q.x, q.z, game.s.story.last]; }, k);
await near(); await idle(400); await G(() => { const q = game.story.stars(game.s)[0]; game.go(q.x, q.z, Math.PI); }); ok(await until(() => !document.getElementById('talk').hidden, 200), '物語の場面が はじまる'); await idle(500); await shot('scene'); ok(await until((k) => game.s.story.last === k && game.mode === 'walk', 600, FLOW.go), `${FLOW.go} が すすむ`);
if (FLOW.boss) {
if (FLOW.skip) { await G(async (k) => { game.s.story.last = k; game.refresh(); const q = game.story.stars(game.s)[0]; if (game.dun.onDun(q.x)) await game.climb({ x: q.x, z: q.z + 12, rot: Math.PI }); }, FLOW.skip); await idle(600); }   // サビ団との勝負は gang.mjs で見る
await G(() => { const q = game.story.stars(game.s)[0]; game.go(q.x, q.z + 9, Math.PI); }); await idle(1600); await shot('lord'); await G(() => { const q = game.story.stars(game.s)[0]; game.go(q.x, q.z + 1, Math.PI); });
ok(await until(() => [...document.querySelectorAll('#sheet button')].length > 1, 300), '主に いどむか えらべる'); await shot('ask'); await p.locator('#sheet button').first().click(); ok(await until(() => game.mode === 'battle' && !!game.view.b, 600), '戦いがはじまる'); await idle(2200); await shot('fight');
await G(() => { const b = game.view.b; for (let n = 0; n < 9 && !b.result; n++) for (const f of b.foes) if (f.hp > 0) { f.away = false; b.hit(f, 1e7, b.allies[0]); } if (!b.result) b.end('win'); }); let won = false; for (let i = 0; i < 600 && !won; i++) { won = await G((k) => game.s.story.last === k && game.mode === 'walk', FLOW.boss); if (!won) { await tap(); await p.keyboard.press('Enter'); await idle(70); } } ok(won, `${FLOW.boss} を しずめる`);
}
await G((id) => { const l = game.sea.LANDS[id]; game.go(l.x, 54.6, 0); game.cam.yaw = Math.PI; }, id); await idle(900); await p.locator('#act').click(); ok(await until(() => game.mode === 'walk' && game.hero.p.x > -300, 400), '帰りの扉で 本島へ'); await idle(900); await shot('back'); ok(await G((q) => Math.hypot(game.hero.p.x - q.x, game.hero.p.z - q.z) < 2, g), '扉の前に もどる');
ok(!errs.length, errs.length ? errs.join('\n') : 'エラーなし'); await br.close(); await server.close();
