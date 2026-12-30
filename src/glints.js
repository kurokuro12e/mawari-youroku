// 野のきらきら。歩いて拾うと、食べものやゴールドになる。拾った所は、あそんだ時間で10分たつとまた光る
import { coast, inTown, onBridge, rng, streamDist, TOWER, wet, woods } from './land.js';

export const BACK = 600;
export const GLINTS = (() => {
  const r = rng(77), out = [];
  for (let k = 0; out.length < 44 && k < 6000; k++) {
    const x = -112 + r() * 224, z = -182 + r() * 226;
    if (coast(x, z) < 5 || inTown(x, z, 3) || wet(x, z) > 0.02 || onBridge(x, z) || streamDist(x, z) < 3.5 || Math.hypot(x - TOWER.x, z - TOWER.z) < 13 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 17)) continue;
    const q = r(), shore = coast(x, z) < 16, wood = woods(x, z) > 0.4;
    out.push({ id: out.length, x, z, item: q < 0.24 ? 'gold' : q < 0.36 ? 'kizu' : shore ? 'niboshi' : wood ? 'imo' : q < 0.7 ? 'ringo' : 'dango' });
  }
  return out;
})();
export const lit = (s, g) => !(s.time < (s.picked?.[g.id] ?? -1));
// 拾う。次に光る時刻を記録に残すので、開き直しても二重には取れない
export function pickGlint(s, g, add) {
  if (!lit(s, g)) return null;
  (s.picked ??= {})[g.id] = s.time + BACK;
  if (g.item === 'gold') { const n = 5 + (g.id * 7) % 11; s.gold += n; return { gold: n }; }
  add(s, g.item); return { item: g.item };
}
