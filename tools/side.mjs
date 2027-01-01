// 寄り道の物語と、本編のさびた妖の確認。node tools/side.mjs 出力 tale|sabi [幅 高さ 倍率 どれ]
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'shots', part = 'tale', w = 390, h = 844, sc = 1, id = part === 'tale' ? 'tenshou' : '2'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const port = 7900 + (process.pid % 800), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(30000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/side-${id}-${n}.png` }), idle = (ms) => p.waitForTimeout(ms), btn = (n) => p.getByRole('button', { name: n });
const said = [], snaps = new Set(); const tap = () => G(() => { const t = document.getElementById('talk'); if (t.hidden) return null; t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return t.textContent; });
const next = async () => { let t = await G(() => !document.getElementById('talk').hidden); if (t && wants.some(([k]) => !snaps.has(k))) { await idle(120); t = await tap(); } else if (t) t = await G(() => document.getElementById('talk').textContent); if (t) { if (said.at(-1) !== t) said.push(t); for (const [k, re] of wants) if (!snaps.has(k) && re.test(t)) { snaps.add(k); await idle(500); await shot(k); } await G(() => { const t = document.getElementById('talk'); for (let i = 0; i < 2; i++) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); } await idle(60); };
let wants = []; const until = async (f, a, n = 300) => { for (let i = 0; i < n; i++) { if (await G(f, a)) return true; await next(); } return false; };
const walking = () => game.mode === 'walk' && !document.getElementById('chapend'), ended = () => !!document.getElementById('chapend'), stage = (n) => until((n) => game.mode === 'walk' && !document.getElementById('chapend') && Object.values(game.s.side).some((q) => q.n === n), n);
const at = (last, lv, x, z) => G(([last, lv, x, z]) => { const s = game.s; s.quest.orbs = { step: 2, got: ['hana', 'mori', 'tou'], claimed: true }; s.quest.nushi = { step: 2, claimed: true }; s.story = { last, won: 3, lost: 0 }; s.party.met = {}; s.party.form = { chochiko: lv >= 30 ? 2 : 1, kakiguma: 1, karebaku: 1, kazekomori: 1, denchi: 1 }; game.setLv(lv); game.foes.calm(1e9); game.quiet(); game.go(x, z); }, [last, lv, x, z]);
const fightWin = async () => { ok(await until(() => game.mode === 'battle' && !!game.view.b), '勝負がはじまる'); await idle(1500); await shot('fight'); await G(() => { const b = game.view.b; for (let n = 0; n < 9 && !b.result; n++) for (const f of b.foes) if (!f.away && f.hp > 0) { b.hit(f, 1e7, b.allies[0]); } }); for (let i = 0; i < 300; i++) { if (await G(() => game.mode !== 'battle')) break; if (i === 4) await G(() => { const b = game.view.b; if (b && !b.result) b.end?.('win'); }); await next(); await p.keyboard.press('Enter'); await idle(80); } };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
await begin(p, 'chochiko', null);
if (part === 'sabi') {
  const [last, lv, isle] = { 2: ['c2-c', 12], 3: ['c3-c', 18, true], 4: ['c4-d', 24] }[id]; if (isle) await G(() => game.openIsle()); await at(last, lv, 0, 12);
  const q = await G(() => game.story.current(game.s)); await G((q) => game.go(q.x + 1.5, q.z + 7.5, Math.PI), q); await idle(1800); await shot('field'); ok(q.kind === 'boss', 'さびた妖が待っている ' + await p.locator('#goal').innerText());
  await G((q) => game.go(q.x, q.z + 3.4, Math.PI), q); ok(await until(() => !!document.querySelector('#sheet .choices button')), '近づくと、たしかめる'); await shot('ask'); await btn('行く！').click(); await fightWin(); ok(await until(ended), '勝つと、章のおわりの幕'); await idle(900); await shot('end'); await p.locator('#chapend').click(); ok(await until(walking), '次の章へ ' + await G(() => game.s.story.last));
} else {
  const T = await G((id) => { const t = game.side.TALES.find((t) => t.id === id), n = game.npcs.find((n) => n.d.id === t.who).d, u = game.legends.find((l) => l.id === id); return { who: t.who, x: n.x + Math.sin(n.rot || 0) * 1.5, z: n.z + Math.cos(n.rot || 0) * 1.5 - 1.6, ch: t.ch, need: u.need }; }, id), wake = { tenshou: 13, houou: 19, quadra: 26 }[id];
  if (id === 'houou') await G(() => game.openIsle()); await at(`c${T.ch}-a`, wake, T.x, T.z + 1.6); wants = [['start', /旅を|五羽で|からくり師/]]; await idle(700); await p.locator('#act').click();
  ok(await stage(1), '里の人から話を聞くと、はじまる'); await idle(700); await shot('card');
  await G((k) => { game.s.party.hp[k] = 1; game.s.party.xp[k] = 1e4; }, T.need[0]); wants = [['memory', /：|ごめん|ひとくち|のぼれ|この子を|桃を食った/]]; ok(await until((k) => game.s.side && Object.values(game.s.side).some((q) => q.told.includes(k)) && game.mode === 'walk', T.need[0]), '仲間が、思い出を語る');
  await p.locator('#menu').click(); await btn('やくそく').click(); await p.locator('.mseg button', { hasText: '寄り道' }).click(); await idle(500); await G(() => document.querySelector('.card.side')?.scrollIntoView()); await idle(200); await shot('menu'); await btn('とじる').first().click().catch(() => p.keyboard.press('Escape')); await until(walking);
  await G((l) => { for (const k of l) { game.s.party.hp[k] = 1; game.s.party.xp[k] = 1e4; } }, T.need.slice(1)); wants = [['past', /のぼっていく|長い夜の|帰れん/], ['wake', /めざめた/]]; ok(await stage(3), 'ぜんぶ聞くと、遺跡がめざめる');
  wants = [['meet', /勝負だ|とめるんだ/]]; await G((id) => { const f = game.foes.list.find((f) => f.d.kind === id); game.foes.calm(0); game.go(f.p.x, f.p.z + 4.5, Math.PI); game.fight(f); }, id); await fightWin(); wants = [['after', /わすれてた|きこえました|つながった/]]; ok(await stage(5), '勝つと、なかなおりの場面');
  wants = [['end', /桃|きこえる|ひとりに しないで/]]; await G((id) => { game.s.party.hp[id] = 1; game.s.party.xp[id] = 1; }, id); ok(await until(ended), '仲間になると、むすびの幕'); await idle(900); await shot('fin'); await p.locator('#chapend').click(); ok(await stage(7), 'おしまい');
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3).join(' / ')); await br.close(); server.httpServer.close(); process.exit();
