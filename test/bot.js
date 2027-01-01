// 強さの確認に使う、人のかわりの操作。予告に skill の割合で気づき、わざ・かいふう・入れかえをする
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export function play(b, seed, skill) {
  const r = rng(seed + 99); let wait = 0;
  for (let t = 0; t < 700 && !b.result; t += 0.05) {
    b.tick(0.05); wait -= 0.05;
    if (!skill || wait > 0) continue;
    wait = 0.55;
    const bring = (a) => { const k = b.slotOf(a.i); b.rotate(k >= 4 ? 1 : -1); };   // わざがたまった仲間を、近い向きで前へ
    const q = b.foe; for (const f of b.foes) if (b.kin(f).length && b.foe.lord === undefined) b.aim(b.kin(f)[0].i);
    if (q?.parts) b.aimPart(b.swollen(q) ? 3 : q.veil > 0 || (q.stun <= 0 && b.wings(q) < 2) ? [0, 2].filter((k) => !q.parts[k].broken).sort((x, y) => q.parts[x].hp - q.parts[y].hp)[0] ?? 1 : 1);   // 羽を先に傷つけ、おちたら頭へ
    const w = b.foes.find((f) => f.wind)?.wind;
    if (w && r() < skill) {
      if (w.kind === 'fog') { b.rotate(1); wait = 0.3; continue; }
      if (w.kind === 'still') { const k = b.allies.findIndex((a) => b.can(a.i)); if (k >= 0) { b.waza(k, 0.4 + r() * 0.5); wait = 3; } continue; }
      if (w.kind === 'lock' || w.kind === 'swap') { const a = b.allies[w.unit]; if (w.slot !== undefined ? b.slotOf(a.i) === w.slot : b.isFront(a)) b.rotate(b.slotOf(w.unit) === 2 ? 1 : -1); continue; }
      if (w.kind === 'order') { b.rotate(Math.sign(w.need)); wait = 0.4; continue; }
      if (w.kind === 'doom') { const j = b.allies.filter((a) => b.ready(a.i)).sort((x, y) => b.isFront(y) - b.isFront(x))[0]; if (j && b.can(j.i)) { b.waza(j.i, 0.4 + r() * 0.5); wait = 2; } else if (j) bring(j); continue; }
      if (w.kind === 'sweep') { if (!w.leapt && w.t <= w.leap) b.rotate(1); wait = 0.2; continue; }
      if (w.kind === 'press') { const g = b.allies.filter((a) => a.u.role === 'guard' && !a.down).map((a) => b.slotOf(a.i)); if (!g.length || g.some((k) => w.slots.includes(k))) { wait = 0.3; continue; } const d = (k) => Math.min(...w.slots.map((q) => (q - k + 6) % 6)), e = (k) => Math.min(...w.slots.map((q) => (k - q + 6) % 6)); b.rotate(Math.min(...g.map(d)) <= Math.min(...g.map(e)) ? 1 : -1); wait = 0.4; continue; }
      if (w.kind === 'inhale' || w.kind === 'gale' || w.kind === 'charge') { const j = b.allies.filter((a) => b.ready(a.i) && a.u.waza.power >= 2).sort((x, y) => b.isFront(y) - b.isFront(x))[0]; if (j && b.can(j.i)) { b.waza(j.i, 0.4 + r() * 0.5); wait = 1.5; } else if (j) bring(j); continue; }
      const near = b.allies.filter((a) => a.u.role === 'guard' && !a.down).map((a) => b.slotOf(a.i)); if (near.includes(w.slot)) continue; const k = near[0] ?? 1; if (k !== w.slot) b.rotate(((w.slot - k + 6) % 6) <= 3 ? 1 : -1); continue;
    }
    const i = b.allies.findIndex((a) => b.can(a.i)); if (i >= 0) { b.waza(i, 0.4 + r() * 0.5); wait = 3; continue; }
    const rear = b.allies.find((a) => b.ready(a.i)); if (rear) { bring(rear); continue; }
    const c = b.allies.find((a) => a.curse && !a.down); if (c && b.unseal(c.i)) { wait = 3.2; continue; }                       // 鍵を回す間
    if (c && b.allies.filter((a) => !a.down).length > 2) { b.rotate(b.slotOf(c.i) === 0 ? -1 : 1); continue; }
    if (b.front.some((a) => a.down || a.hp < a.max * 0.35)) { const v = (k) => { const q = b.allies.filter((a) => (((a.i + b.rot + k) % 6) + 6) % 6 < 3 && !a.down); return q.reduce((t, a) => t + 0.4 + a.hp / a.max, 0); }, k = [0, 1, -1].sort((x, y) => v(y) - v(x))[0]; if (k) b.rotate(k); }   // 元気な子が多い向きへ
  }
  return b;
}
