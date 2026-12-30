// レジェンド3体との出会い・勝利・大将の解放を通しで確かめ、撮る。node tools/legend.mjs 出力先 [倍率] [組 1か2か3]（同時に走らせられる）
import { begin } from './begin.mjs'; import { createRequire } from 'node:module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), [out = 'docs/screenshots', sc = 1, part = 1] = process.argv.slice(2), port = 5960 + +part;
const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) process.exitCode = 1; }, srv = await preview({ preview: { port }, logLevel: 'error' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +sc }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.setDefaultTimeout(40000);
const G = (f, a) => p.evaluate(f, a), shot = (n) => p.screenshot({ path: `${out}/legend-${n}.png` }), idle = (ms) => p.waitForTimeout(ms), line = () => p.locator('#line').textContent();
const tap = () => G(() => { if (!document.getElementById('talk').hidden) document.getElementById('talk').dispatchEvent(new Event('pointerdown', { bubbles: true })); });
const until = async (re, n = 300) => { for (let i = 0; i < n; i++) { if (re.test(await line())) return true; await tap(); await idle(90); } return false; };
const walk = async () => { for (let i = 0; i < 300 && await G(() => game.mode !== 'walk'); i++) { await tap(); await idle(90); } };
await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.game?.ready'); await begin(p); await G(() => game.foes.calm(1e9));
const team = (order, form, lv) => G(([o, f, l]) => { const s = game.s; s.party.order = o; s.party.hp = Object.fromEntries(o.filter(Boolean).map((k) => [k, 1])); s.party.form = f; s.lv = l; s.partner = o.find(Boolean); s.wins = 3; }, [order, form, lv]);
const spots = { gouga: [53, -120], suiryu: [65.4, 7], rengesou: [-34, -107.5] }, names = { gouga: '剛牙', suiryu: 'スイリュウ', rengesou: 'レンゲソウ' };
if (+part !== 2) {                                              // 1: はじめの2体、3: 3体めと解放
  const last = +part === 3; await team(['haniusa', 'chochiko', 'kasakura', ...(last ? ['gouga', 'suiryu', null] : [null, null, null])], { haniusa: 1, chochiko: 1, kasakura: 1 }, 16); let i = last ? 2 : 0;
  for (const [id, [x, z]] of Object.entries(spots).slice(last ? 2 : 0, last ? 3 : 2)) {
    await G(([x, z]) => { game.go(x + 1.2, z + 5.5, Math.PI); game.camState.yaw = 0.2; }, [x, z]); await p.waitForFunction((k) => game.foes.list.find((f) => f.d.kind === k && f.d.legend).y.body, id); await idle(900);
    ok(await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k && q.d.legend), h = game.hero.obj.position; return f.y.obj.visible && Math.hypot(h.x - f.p.x, h.z - f.p.z) < 8; }, id), `${names[id]}が名所で待っている`); await shot('field-' + id);
    await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k && q.d.legend); f.calm = 0; game.go(f.p.x, f.p.z + 1.8); }, id); await p.waitForFunction(() => game.mode === 'meet'); await p.getByRole('button', { name: 'いどむ', exact: true }).or(p.locator('#talk')).first().waitFor();
    for (let j = 0; j < 60 && !await p.getByRole('button', { name: 'いどむ', exact: true }).isVisible(); j++) { await tap(); await idle(90); }
    if (!i) { await p.getByRole('button', { name: 'ひきかえす', exact: true }).click(); await p.waitForFunction(() => game.mode === 'walk'); ok(await G((k) => !(k in game.s.party.hp), id), 'ひきかえせる'); await G((k) => { const f = game.foes.list.find((q) => q.d.kind === k && q.d.legend); f.calm = 0; game.go(f.p.x, f.p.z + 1.8); }, id); for (let j = 0; j < 90 && !await p.getByRole('button', { name: 'いどむ', exact: true }).isVisible(); j++) { await tap(); await idle(90); } }
    await p.getByRole('button', { name: 'いどむ', exact: true }).click(); await p.waitForFunction(() => game.mode === 'battle' && game.view.time > 2.6 && game.view.st.foes[0].eye?.visible && game.view.st.foes[0].shake < 0.1 && game.view.st.foes[0].lunge < 0.1); await shot('battle-' + id);
    await G(() => { const b = game.view.b; b.hit(b.foes[0], 1e6, b.allies.find((a) => !a.empty), true); }); ok(await until(/約束の証/), `${names[id]}に勝つと、必ず鍵をもらう`); i++;
    if (i < 3) { await walk(); await idle(400); ok(await G((k) => !game.foes.list.find((q) => q.d.kind === k && q.d.legend).y.obj.visible, id), '仲間になったら、名所からいなくなる'); ok(await G(() => !('tenshou' in game.s.party.hp)), `${i}体では、まだ解放されない`); }
  }
  if (last) {
  ok(await until(/三本の鍵/), '3体そろうと、三本の鍵が鳴る'); await idle(700); await shot('unlock-1'); ok(await G(() => { const r = document.getElementById('top').getBoundingClientRect(); return document.body.classList.contains('cine') && r.height >= innerHeight - 1; }), '解放は全画面');
  for (let j = 0; j < 80 && await p.locator('#burst').isHidden(); j++) { await tap(); await idle(90); } await idle(1700); await shot('unlock-2'); await p.waitForFunction(() => /解放された/.test(document.getElementById('line').textContent)); await idle(1500); await shot('unlock-3');
  const u = await p.locator('#unit').textContent(); ok(u.includes('ゴクウテンセイ') && await p.locator('#unit [aria-label=ランクSS]').count() === 1, 'ゴクウテンセイの名前と、SSの印'); await walk();
  ok(await G(() => game.mode === 'walk' && game.s.party.hp.tenshou === 1 && game.s.party.order.every(Boolean)), '仲間に入って、野へもどる（輪が満員なら、ひかえに）'); await idle(600);
  await p.reload(); await p.waitForFunction('window.game?.ready'); await p.getByRole('button', { name: 'つづきから' }).click(); await p.waitForFunction(() => game.mode === 'walk'); ok(await G(() => 'tenshou' in game.s.party.hp), '閉じて開き直しても、仲間のまま'); await idle(1500); ok(await G(() => game.mode === 'walk'), '解放の演出は、くり返さない');
  }
} else {
  await team(['gouga', 'haniusa', null, null, null, null], {}, 8); await p.locator('#menu').click(); await p.getByRole('button', { name: 'いちらん', exact: true }).click(); await G(() => { document.querySelector('.zlist').scrollTop = 1e4; }); await idle(900); await shot('hint');
  ok(/伝説の3体 1／3/.test(await p.locator('.zlist').textContent()) && /かがみ湖/.test(await p.locator('.zlist').textContent()), '一覧に、うわさの場所と集めた数'); ok(await G(() => [...document.querySelectorAll('.zcard.legend small')].every((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= e.closest('.zcard').getBoundingClientRect().right - 4)), '札の文字がはみ出ない');
  await p.getByRole('button', { name: 'とじる', exact: true }).click(); await p.waitForFunction(() => game.mode === 'walk'); await team(['gouga', 'tenshou', 'rengesou', 'suiryu', 'kakiguma', 'denchi'], { kakiguma: 1, denchi: 1 }, 32); await p.locator('#menu').click(); await idle(800);
  for (const id of ['gouga', 'suiryu', 'rengesou', 'tenshou']) { await p.locator(`.tslot[data-id=${id}]`).click(); await p.waitForFunction((k) => game.show.list[k]?.body, id); await idle(1100); await shot('team-' + id); }
  await p.getByRole('button', { name: 'とじる', exact: true }).click(); await p.waitForFunction(() => game.mode === 'walk');
  await G(() => { game.fight({ d: { foes: ['kakiguma'] }, p: {}, y: { obj: {} } }, false); }); await p.waitForFunction(() => game.mode === 'battle'); await G(() => game.view.b.foes.forEach((f) => { f.hp = f.max = 1e9; })); await p.waitForFunction(() => game.view.time > 3); await shot('party'); ok(await G(() => [...document.querySelectorAll('.fcard')].every((e) => { const r = e.getBoundingClientRect(), b = e.querySelector('b'), q = document.createRange(); q.selectNodeContents(b); return r.right <= innerWidth && r.left >= 0 && q.getBoundingClientRect().right <= r.right - 2; })), '前衛3体の名札が、画面と札からはみ出ない'); ok(await G(() => { const v = game.view, st = v.st, top = (o, h) => { const q = o.position.clone(); q.y += h * o.scale.y; q.project(st.cam); return q.y; }; return v.b.front.every((a) => top(st.allies[a.id].obj, 1.7) < top(st.foes[0].obj, 0.35)); }), '前衛3体が、敵の顔をかくさない'); console.log('   描画', await G(() => game.renderer.info.render.triangles), '三角形');
}
ok(!errs.length, 'エラーなし ' + errs.slice(0, 3)); await br.close(); await srv.close();
