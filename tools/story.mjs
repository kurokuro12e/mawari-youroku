// 物語とライバルの確認。node tools/story.mjs 出力 幅 高さ 倍率 部分（pick rival gate chapter maki1〜maki4 forget roof end after1 after2）
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import { begin } from './begin.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'shots', w = 390, h = 844, sc = 1, part = 'pick'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const port = 7100 + (process.pid % 800), server = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' } });
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await br.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(30000);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/story-${n}.png` }), idle = (ms) => p.waitForTimeout(ms), btn = (n) => p.getByRole('button', { name: n });
const said = []; const next = async () => { const t = await G(() => { const t = document.getElementById('talk'); return t.hidden ? null : t.textContent; }); if (t) { if (said.at(-1) !== t) said.push(t); await G(() => { const t = document.getElementById('talk'); for (let i = 0; i < 2; i++) t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); } await idle(60); };
const until = async (f, a, n = 260) => { for (let i = 0; i < n; i++) { if (await G(f, a)) return true; await next(); } return false; };
const chosen = () => !!document.querySelector('#sheet .choices button'), walking = () => game.mode === 'walk' && !document.getElementById('chapend'), ended = () => !!document.getElementById('chapend');
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices')));
// 物語の途中から。last=おえた場面
const at = (last, lv, x, z) => G(([last, lv, x, z]) => { const s = game.s; s.quest.orbs = { step: 2, got: ['hana', 'mori', 'tou'], claimed: true }; s.quest.nushi = { step: 2, claimed: true }; s.story = { last, won: 3, lost: 0 }; s.party.met = {}; s.party.form = { chochiko: 2, haniusa: 2, kakiguma: 1, karebaku: 1, kazekomori: 1, denchi: 1 }; game.setLv(lv); game.foes.calm(1e9); game.quiet(); game.go(x, z); }, [last, lv, x, z]);
const fightWin = async () => { ok(await until(() => game.mode === 'battle' && !!game.view.b), '勝負がはじまる'); await idle(900); await shot(`${part}-fight`); await G(() => { const b = game.view.b; for (let n = 0; n < 9 && !b.result; n++) for (const f of b.foes) if (!f.away && f.hp > 0) b.hit(f, 1e7, b.allies[0]); if (!b.result) b.end('win'); }); };
const past = async () => { for (let i = 0; i < 400; i++) { const r = await G(() => ({ m: game.mode, e: !!document.getElementById('chapend'), g: !!document.querySelector('.rgot, #result') })); if (r.e) return r; if (r.m !== 'battle') return r; await next(); await p.keyboard.press('Enter'); await idle(80); } };

if (part === 'pick') {
  await btn('冒険をはじめる').click(); await btn('男の子').waitFor(); await idle(700); await shot('pick-0'); ok(await btn('えらんでね').isDisabled(), 'えらぶまでは進めない');
  await btn('男の子').click(); await idle(700); await shot('pick-boy'); await btn('女の子').click(); await idle(700); await shot('pick-girl');
  const over = await G(() => [...document.querySelectorAll('.starter *')].filter((e) => e.getBoundingClientRect().bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 2 && e.clientWidth).map((e) => e.className + e.textContent.slice(0, 9))); ok(!over.length, '画面におさまる ' + over);
  await btn('この子にする').click(); ok(await G(() => document.querySelector('.namebox input').value) === 'ツムギ', '名前のはじめの字は、えらんだ子の名前'); await btn('この名前でいく').click(); await p.waitForFunction(() => game.mode === 'walk'); await idle(900); await shot('girl-town');
  ok(await G(() => game.s.look === 'girl' && game.rival.d.name === 'カナメ' && game.hero !== game.rival && game.hero.obj.visible && !game.rival.obj.visible), '女の子が主人公、男の子がライバル');
  await G(() => { game.go(0.5, -40, 0.6); game.foes.calm(1e9); }); await idle(900); await shot('girl-field'); await p.keyboard.down('ArrowUp'); await p.keyboard.down('Shift'); await idle(700); await shot('girl-run'); await p.keyboard.up('ArrowUp'); await p.keyboard.up('Shift');
}
if (part === 'rival') {
  await begin(p, 'chochiko', null); await G(() => { const s = game.s; s.quest.orbs.step = 1; s.quest.orbs.got = ['hana']; game.setLv(3); game.foes.calm(1e9); game.go(2, -28.4, 0); });
  ok(await p.waitForFunction(() => game.mode === 'talk').then(() => true), '近づくと、むこうから声をかけてくる'); await idle(1300); await shot('rival-meet'); ok(await until(chosen), '勝負の前にたしかめる'); await shot('rival-ask'); await btn('勝負する！').click(); await fightWin(); await past();
  ok(await until(walking), '勝つと話が進む'); const s = await G(() => ({ won: game.s.story.won, last: game.s.story.last, n: Object.keys(game.s.party.hp).length, vis: game.rival.d.x })); ok(s.won === 1 && s.last === 'r1' && s.n === 6 && s.vis > 1e4, `ごほうびは1回、ライバルの妖は仲間にならない ${JSON.stringify(s)}`); ok(said.some((t) => /ツムギ/.test(t)), 'ライバルは女の子');
}
if (part === 'gate') {
  await begin(p, 'chochiko', null);
  // 塔の前では、道をふさぐ。負けたら里へ
  await G(() => { const s = game.s; s.quest.orbs = { step: 2, got: ['hana', 'mori', 'tou'], claimed: true }; s.quest.nushi.step = 1; game.go(4.4, -76.2, Math.PI); }); await idle(700); ok(await until(chosen), '塔の前で、また会う'); await btn('したくしてくる').click(); await until(walking); await G(() => game.go(2, -80.9, Math.PI)); await idle(500); await G(() => { game.touch({ kind: 'enter' }); }); 
  ok(await until(chosen), '塔に入ろうとすると、とめられる'); await btn('勝負する！').click(); await until(() => game.mode === 'battle' && !!game.view.b); await G(() => game.view.b.end('lose')); await past(); await until(walking); ok(await G(() => game.s.story.last !== 'r2' && game.hero.p.z > -10 && game.s.story.lost === 1), '負けると里へ。勝つまで進まない');
}
if (part === 'chapter') {
  await begin(p, 'chochiko', null); await at('c1-c', 14, -3, 9); ok(await until(ended), '第一章のおわりの幕'); await idle(900); await shot('chapter-end'); await p.locator('#chapend').click(); await until(walking); await idle(900); await shot('chapter-card');
  ok(/第二章/.test(await p.locator('#chapcard').innerText()), '第二章のはじまり'); ok(/黒い鍵/.test(await p.locator('#goal').getAttribute('aria-label')), '目的がかわる'); await G(() => game.go(-6, 6.4)); await idle(500); await p.locator('#act').click(); await until(walking); ok(await G(() => game.s.story.last) === 'c2-a', '長老と話すと進む');
  await G(() => { game.s.story.last = 'c2-p'; game.setLv(5); game.go(3, 12); }); await idle(700); ok(await G(() => game.story.current(game.s).id === 'c2-c' || !/レベル/.test(game.story.goal(game.s))), 'レベルの数字は 目的に出ない'); ok(await p.waitForFunction(() => game.story.current(game.s).id !== 'c2-c', null, { timeout: 9000 }).then(() => true, () => false), 'レベル5でも、止められずに進む'); await p.locator('#menu').click(); await btn('やくそく').click(); await idle(400); await shot('menu');
}
// 絵巻の場面。4つに分けて、並べて動かせる
if (/^maki[1-4]$/.test(part)) {
  await begin(p, 'chochiko', null); const all = await G(() => game.story.STEPS.filter((q) => q.maki).map((q) => ({ id: q.id, before: game.story.STEPS[game.story.STEPS.indexOf(q) - 1].id, kind: q.kind, who: q.who, x: q.x, z: q.z, maki: q.maki })));
  for (const q of all.filter((_, i) => i % 4 === part.at(-1) - 1)) {
    await at(q.before, 30, 0, 9); if (q.kind === 'go') await G(([x, z]) => game.go(x, z + 1, 0), [q.x, q.z]); if (q.kind === 'talk') { await G(async (id) => { if (!game.npcs.some((n) => n.d.id === id)) await (/^gs_/.test(id) ? game.openIsle() : game.openSea({ kz: 'kaze', hn: 'hono', hb: 'hono', yk: 'yuki', hs: 'hoshi' }[id.slice(0, 2)])); }, q.who); await G((id) => { const n = game.npcs.find((n) => n.d.id === id).obj.position; game.go(n.x + 0.5, n.z + 1.4, Math.PI); }, q.who); await idle(500); await p.locator('#act').click(); }
    await until(() => !!document.querySelector('#emaki p')); await idle(1500); const c = await G(() => { const e = document.querySelector('#emaki'), t = document.getElementById('talk'); if (!e) return null; const r = t.getBoundingClientRect(), m = document.elementFromPoint(r.x + 30, r.y + r.height / 2); return { talk: !t.hidden && t.contains(m), gap: Math.round(r.top - e.lastElementChild.getBoundingClientRect().bottom) }; }); ok(c?.talk && c.gap >= 0, `${q.id} 絵巻がひらき、せりふが読める ${JSON.stringify(c)}`); await shot('maki-' + q.id);
    ok(await until((id) => game.s.story.last !== id && !document.querySelector('#emaki'), q.before), `${q.id} おわると、とじて進む`); for (let i = 0; i < 60 && !await G(walking); i++) { await G(() => document.getElementById('chapend')?.click()); await next(); }
  }
}
if (part === 'forget') {
  await begin(p, 'haniusa', null); await at('c5-end', 30, 2.2, 4.3); await idle(500); await p.locator('#act').click(); await idle(700); await shot('forget'); await until(walking); ok(await G(() => game.s.story.last) === 'c6-a', '里の人が、わすれている'); await G(() => game.go(-6, 6.4)); await idle(500); await p.locator('#act').click(); await idle(500); await until(walking); ok(said.some((t) => /長老.*だれじゃ|長老.*どなた|長老.*はて/.test(t)), '長老も、わすれている ' + said.slice(-2));
  await G(() => game.go(1.8, 9.2)); await until(() => game.mode === 'talk'); await idle(900); await shot('forget-rival'); await until(walking); ok(await G(() => game.s.story.last) === 'c6-b', 'ライバルだけが、おぼえている');
}
if (part === 'roof') {
  await begin(p, 'chochiko', null); await at('c5-a', 26, 0, 9); await G(() => { game.s.quest.nushi.step = 2; }); await G(() => game.openTower()); await G(() => game.climb({ ...game.tower.at(4, 0, 6), rot: Math.PI })); await idle(900); await idle(1200); await shot('roof'); ok(await G(() => !game.foes.list.find((f) => f.d.boss).y.obj.visible), '頂上では、ヌシは席をはずす');
}
if (part === 'end') {
  await begin(p, 'chochiko', null); await at('r7', 34, 0, 9); await G(() => game.openTower()); await G(() => game.climb({ ...game.tower.at(4, 0, 6), rot: Math.PI })); await idle(700); await G(() => { const q = game.story.current(game.s); game.go(q.x, q.z + 3, Math.PI); }); await idle(500); ok(await until(chosen), 'ワスレとの対面'); await btn('行く！').click(); await until(() => game.mode === 'battle' && !!game.view.b); await idle(1500); await shot('last-fight'); await fightWin(); await past(); ok(await until(ended), '終章の幕'); await idle(1500); await shot('last-end'); await p.locator('#chapend').click(); await until(walking);
  ok(await G(() => game.story.cleared(game.s) && game.story.chapter(game.s) === 8), '物語をおえた'); await G(() => game.go(0.6, 9.6, Math.PI)); await idle(900); await shot('after'); await G(() => game.go(1.8, 8.6, Math.PI)); await idle(400); await p.locator('#act').click(); ok(await until(chosen), 'おえたあとも、ライバルと戦える');
}
// そのあとの物語を、画面をさわって はじめから おわりまで
if (/^after[12]$/.test(part)) {
  await begin(p, 'chochiko', null); const first = part === 'after1'; await at(first ? 'c6-end' : 'e-d', 38, 0, 9); if (!first) await G(() => { for (const l of game.legends) game.s.side[l.id] = { n: 7, told: [...l.need] }; }); await idle(900); if (first) await shot('after-card'); if (first) ok(/そのあとの物語/.test(await p.locator('#chapcard').innerText()), 'そのあとの物語の はじまり');
  const meet = async (id) => { await G((id) => { const n = game.npcs.find((n) => n.d.id === id).obj.position; game.go(n.x + 0.5, n.z + 1.4, Math.PI); }, id); await idle(500); await p.locator('#act').click(); };
  for (let n = 0; n < 12; n++) {
    const q = await G(() => { const q = game.story.current(game.s); return q && { id: q.id, kind: q.kind, who: q.who, x: q.x, z: q.z, goal: game.story.goal(game.s) }; }); if (!q) break;
    if (first && q.kind === 'rival') break; if (q.goal && q.id !== 'e-a') ok((await p.locator('#goal').getAttribute('aria-label')).includes(q.goal), `${q.id} 目的が読める`); await shot(q.id + '-goal');
    if (q.kind === 'talk') await meet(q.who); if (q.kind === 'go') await G(([x, z]) => game.go(x, z + 1, 0), [q.x, q.z]);
    if (q.kind === 'rival') { await G(([x, z]) => game.go(x, z + 2.4, Math.PI), [q.x, q.z]); ok(await until(chosen), `${q.id} 勝負の前にたしかめる`); await btn('勝負する！').click(); await fightWin(); await past(); }
    await idle(700); await shot(q.id); ok(await until((id) => game.s.story.last === id, q.id), `${q.id} 進んだ`); if (q.id === 'e-end') { ok(await until(ended), 'おしまいの幕'); await idle(900); await shot('after-end'); await p.locator('#chapend').click(); } await until(walking);
  }
  if (!first) { ok(await G(() => game.story.over(game.s) && game.s.story.won === 4), 'さいごまで進んだ'); await meet('mio'); await idle(500); await shot('after-mio'); ok(await until(walking), '里の人と話せる'); ok(said.some((t) => /きょうそう/.test(t)), 'おわったあとの、ひとこと');
  await G(() => game.go(1.8, 8.6, Math.PI)); await idle(400); await p.locator('#act').click(); ok(await until(chosen), 'おえたあとも、ライバルと戦える'); }
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3).join(' / ')); await br.close(); server.httpServer.close(); process.exit();
