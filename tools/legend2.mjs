// レジェンドのほかの組: 名所で待つ姿、大将の解放、編成画面、戦闘を確かめて撮る。node tools/legend2.mjs 出力先 倍率 大将の名前 field|unlock|team（暴走する大将は、編成と戦闘を team で） [幅 高さ]
import { begin, sleepy, woken } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out, sc = 1, id = 'houou', part = 'unlock', w = 390, h = 844] = process.argv.slice(2), port = 9300 + (process.pid % 700);
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = await preview({ preview: { port }, build: { outDir: process.env.DIST || 'dist' }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => /THREE.*(error|Shader)/i.test(m.text()) && errs.push(m.text().slice(0, 300))); p.setDefaultTimeout(40000);
const G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/${id}-${n}.png` }), idle = (ms) => p.waitForTimeout(ms), line = () => p.locator('#line').textContent();
const tap = () => G(() => { document.getElementById('result')?.dispatchEvent(new Event('pointerdown', { bubbles: true })); if (!document.getElementById('talk').hidden) document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); });
const until = async (re) => { for (let i = 0; i < 300; i++) { if (re.test(await line())) return true; await tap(); await idle(80); } return false; };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.game?.ready && (document.getElementById('tapstart')?.click(), !document.getElementById('tapstart') && !!document.querySelector('#sheet .choices'))); await begin(p); await G(() => game.foes.calm(1e9));
const L = await G((k) => { const l = game.legends.find((q) => q.id === k); return { need: l.need, names: l.need.map((q) => game.units[q].name), name: game.units[k].name }; }, id);
const team = (o, lv) => G(([o, l]) => { const s = game.s; s.party.order = [...o, null, null, null, null, null, null].slice(0, 6); s.party.hp = Object.fromEntries(o.map((k) => [k, 1])); game.setLv(l); s.party.form = {}; s.partner = o[0]; s.wins = 3; }, [o, lv]);
const far = await G((k) => game.foes.list.find((q) => q.d.kind === k && q.d.guard).p.x > 500, L.need.at(-1)); if (far) await G(() => game.openIsle());
if (part === 'field') for (const [i, k] of L.need.entries()) {
  const d = await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k && q.d.guard); f.y.wake(); const a = { x: f.p.x, z: f.p.z + 1.6 }, b = { x: a.x, z: a.z }; game.world.resolve(b); game.go(f.p.x + 1.0, f.p.z + 4.6, Math.PI); game.camState.yaw = 0.2; return Math.hypot(a.x - b.x, a.z - b.z); }, k);
  await p.waitForFunction((k) => game.foes.list.find((f) => f.d.kind === k && f.d.guard).y.body, k); await idle(700); await shot('field-' + k); ok(d < 1.2, `${L.names[i]}のそばまで、歩いて行ける`);
  ok(await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k && q.d.guard), h = game.hero.obj.position; return f.y.obj.visible && Math.hypot(h.x - f.p.x, h.z - f.p.z) < 8; }, k), `${L.names[i]}が待っている`);
} else {
 const rage = await G((k) => !!game.legends.find((l) => l.id === k).rage, id);
 if (part !== 'team') {
  const last = L.need.at(-1), rest = L.need.slice(0, -1); await team(rest, 40);
  await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k && q.d.guard); f.calm = 0; game.go(f.p.x, f.p.z + 1.8); }, last); const go = p.getByRole('button', { name: /^(いどむ|いつもどおり)$/ });
  for (let j = 0; j < 200 && !await go.isVisible(); j++) { await tap(); await idle(80); } await go.click(); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 2.6 && game.view.st.foes[0].eye?.visible); await shot('battle');
  await sleepy(p, id); await G(() => { const b = game.view.b; b.hit(b.foes[0], 1e6, b.allies.find((a) => !a.empty), true); }); ok(await until(/の鍵が、ひとりでに/), '全部そろうと、鍵が鳴る'); await woken(p, id); await idle(600); await shot('unlock-1');
  for (let i = 0; i < 300 && await G(() => game.mode !== 'walk'); i++) { await tap(); await idle(80); } ok(await G((k) => game.foes.waiting.includes(k) && !(k in game.s.party.hp), id), '遺跡で待っている');
  await G(async (k) => { await game.climb(game.dun.enter(game.dun.denOf(k).id, 0)); game.foes.calm(0); }, id); await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k && q.d.lord); f.calm = 0; game.go(f.p.x, f.p.z + 1.9); }, id); await p.waitForFunction(() => game.mode !== 'walk');
  for (let j = 0; j < 100 && await p.locator('#burst').isHidden(); j++) { await tap(); await idle(80); }
  if (await G((k) => !!game.legends.find((l) => l.id === k).rage, id)) {   // 暴走: そのまま戦いになり、負けたら遺跡で待ち、勝つと正気にもどる
    ok(await until(/暴走している/), '大将が、暴走する'); await idle(500); await shot('rage-1'); ok(await G((k) => !(k in game.s.party.hp), id), '勝つまでは、仲間にならない');
    const inBattle = () => p.waitForFunction((k) => game.mode === 'battle' && game.view.b.foes[0].id === k && game.view.time > 2.4 && game.view.st.foes[0].eye?.visible, id), start = async () => { for (let i = 0; i < 300 && await G(() => game.mode !== 'battle'); i++) { if (await go.isVisible()) await go.click(); await tap(); await idle(80); } await inBattle(); };
    await start(); await shot('rage-battle'); ok(await G(() => game.musicState().now === 'quadra'), 'クアドラの曲がながれる'); ok(await G(() => !game.view.st.foes[0].aur), '戦闘中は、オーラなし');
    ok(await G(() => game.s.party.order.filter(Boolean).every((k) => game.s.party.hp[k] === 1)), '傷をいやしてから、始まる');
    await G(() => { const b = game.view.b; for (const a of b.allies) if (!a.empty) b.hurt(a, 1e6); }); for (let i = 0; i < 300 && await G(() => game.mode !== 'walk'); i++) { await tap(); await idle(80); }
    ok(await G((k) => !(k in game.s.party.hp) && game.foes.waiting.includes(k), id), '負けても、暴走はつづく'); await shot('rage-lose'); await G(async (k) => { await game.climb(game.dun.enter(game.dun.denOf(k).id, 0)); game.foes.calm(0); }, id); await G(() => game.foes.calm(1e9));
    await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k); game.go(f.p.x, f.p.z + 4.5); }, id); await p.waitForFunction((k) => game.foes.list.find((f) => f.d.kind === k).y.body, id); await idle(700); await shot('rage-field');
    await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k); f.calm = 0; game.go(f.p.x, f.p.z + 1.8); }, id); await start(); ok(true, '遺跡で、もういちど挑める');
    await G(() => { const b = game.view.b; b.hit(b.foes[0], b.foes[0].max * 0.7, b.allies.find((a) => !a.empty), true); }); await idle(300); await shot('rage-mad'); await G(() => { const b = game.view.b; b.hit(b.foes[0], 1e6, b.allies.find((a) => !a.empty), true); });
    ok(await until(/正気をとりもどした/), '勝つと、正気にもどる'); for (let i = 0; i < 100 && !/解放された/.test(await line()); i++) { await tap(); await idle(80); }
  } else { for (let i = 0; i < 300 && await G(() => game.mode !== 'battle'); i++) { await tap(); await idle(80); } await p.waitForFunction(() => game.view.time > 1); await G(() => { const b = game.view.b; b.hit(b.foes[0], 1e7, b.allies.find((a) => !a.empty), true); }); await until(/解放された/); } await idle(1200); await shot('unlock-2'); await idle(420); await shot('unlock-3');
  ok((await p.locator('#unit').textContent()).includes(L.name) && await p.locator('#unit [aria-label=ランクSS]').count() === 1, '大将の名前と、SSの印'); for (let i = 0; i < 300 && await G(() => game.mode !== 'walk'); i++) { await tap(); await idle(80); }
  ok(await G((k) => k in game.s.party.hp, id), '仲間に入る');
 }
 if (!rage || part === 'team') {
  await team([id, ...L.need].slice(0, 6), 20); await p.locator('#menu').click(); await idle(500);
  for (const k of [id, ...L.need].slice(0, +sc > 1 ? 6 : 2)) { await p.locator(`.tslot[data-id=${k}]`).click(); await p.waitForFunction((k) => game.show.list[k]?.body, k); await idle(900); await shot('team-' + k); if (k === id) ok(await G((k) => !!game.show.list[k].aur, id), '編成画面では、オーラをまとう'); }
  await p.getByRole('button', { name: 'とじる', exact: true }).click(); await p.waitForFunction(() => game.mode === 'walk');
  await G(() => { game.fight({ d: { foes: ['kakiguma'] }, p: {}, y: { obj: {} } }, false); }); await p.waitForFunction(() => game.mode === 'battle'); await G(() => game.view.b.foes.forEach((f) => { f.hp = f.max = 1e9; })); await p.waitForFunction(() => game.view.time > 2.4); await shot('party'); ok(await G((k) => !game.view.st.allies[k].aur, id), '戦闘中は、オーラなし');
 }
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 2)); await br.close(); await srv.close();
