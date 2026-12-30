// 確認用の始まり方。六体そろえた状態から始める（長老から相棒を選ぶ、本来の流れは tools/starters.mjs で確かめる）
export async function begin(p) {
  await p.getByRole('button', { name: '冒険をはじめる' }).click(); await p.waitForFunction(() => game.mode === 'walk');
  await p.evaluate(() => { const s = game.s; s.partner = 'chochiko'; s.party.order = ['togemari', 'chochiko', 'kinoko', 'kazane', 'rinne', 'fuwari']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); });
}
