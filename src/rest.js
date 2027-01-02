// しばらく 行っていない島の、GPU側の メモリ（形と絵）を 手放す。もとのデータは そのままなので、つぎに行った時は ひとりでに もどる
const MAPS = ['map', 'alphaMap', 'gradientMap', 'normalMap', 'emissiveMap'], WAIT = 45;
const each = (root, f) => root.traverse((o) => { if (o.geometry) f(o.geometry); for (const m of [o.material].flat()) if (m) for (const k of MAPS) if (m[k]) f(m[k]); });
export class Rest {
  constructor(scene) { this.scene = scene; this.since = new Map(); this.t = 0; }
  // groups = 島ごとの まとまり。見えていない時間が 45秒つづいたら、1度だけ手放す。ほかで使っている物は のこす
  tick(dt, groups) {
    if ((this.t += dt) < 3) return 0; const step = this.t; this.t = 0; const go = [];
    for (const g of groups) { if (!g) continue; if (g.visible) { this.since.set(g, 0); continue; } const s = this.since.get(g); if (s === undefined || s < 0) continue; if (s + step < WAIT) this.since.set(g, s + step); else { this.since.set(g, -1); go.push(g); } }
    if (!go.length) return 0; const keep = new Set(), out = new Set(); (function seen(o) { if (!o.visible) return; if (o.geometry) keep.add(o.geometry); for (const m of [o.material].flat()) if (m) for (const k of MAPS) if (m[k]) keep.add(m[k]); for (const c of o.children) seen(c); })(this.scene);
    for (const g of go) each(g, (x) => keep.has(x) || out.add(x)); for (const x of out) x.dispose(); return out.size;
  }
}
