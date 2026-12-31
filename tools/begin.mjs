// 確認用の始まり方。六体そろえた状態から始める（長老から相棒を選ぶ、本来の流れは tools/starters.mjs で確かめる）
export async function begin(p, id = 'chochiko') {
  await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.getByRole('button', { name: '男の子' }).click(); await p.getByRole('button', { name: 'この子にする' }).click(); await p.getByRole('button', { name: 'この名前でいく' }).click(); await p.waitForFunction(() => game.mode === 'walk');
  await p.evaluate((id) => { const s = game.s; s.partner = id; s.party.order = ['kakiguma', id, 'karebaku', 'kazekomori', 'dongurin', 'denchi']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); for (const l of game.legends) for (const k of [l.id, ...l.need]) s.party.met[k] = 99; }, id);   // レジェンドの確認は、つぎの1勝で仲間になる所から（確率の確認は tools/again.mjs と test）
}
