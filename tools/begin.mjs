// 確認用の始まり方。六体そろえた状態から始める（長老から相棒を選ぶ、本来の流れは tools/starters.mjs で確かめる）
export async function begin(p, id = 'chochiko', tale = 'c6-end') {
  await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.getByRole('button', { name: '男の子' }).click(); await p.getByRole('button', { name: 'この子にする' }).click(); await p.getByRole('button', { name: 'この名前でいく' }).click(); await p.waitForFunction(() => game.mode === 'walk');
  await p.evaluate(([id, tale]) => { const s = game.s; s.story = { last: tale === 'c6-end' ? 'e-end' : tale, won: 0, lost: 0 }; s.partner = id; s.party.order = ['kakiguma', id, 'karebaku', 'kazekomori', 'dongurin', 'denchi']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); for (const l of game.legends) for (const k of [l.id, ...l.need]) s.party.met[k] = 99; if (tale === 'c6-end') s.side = Object.fromEntries(game.legends.map((l) => [l.id, { n: 7, told: [...l.need] }])); }, [id, tale]);   // 物語は おえた所から（章ごとの条件は tools/story.mjs と test/story.test.js）   // レジェンドの確認は、つぎの1勝で仲間になる所から（確率の確認は tools/again.mjs と test）
}

// 遺跡がめざめる直前まで、寄り道の物語をもどす。woken で、また おえた所へ（物語そのものの確認は tools/side.mjs）
export const sleepy = (p, id) => p.evaluate((id) => { const s = game.s; s.side[id].n = 2; s.party.met[id] = 0; if (s.fought) delete s.fought[id]; }, id);
export const woken = (p, id) => p.evaluate((id) => { const s = game.s; s.side[id].n = 7; s.party.met[id] = 99; }, id);
