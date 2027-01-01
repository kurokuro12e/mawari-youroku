// 妖の骨。モデルに入っている骨（tools/blender/bones.py）を1体ずつ複製し、姿勢の表・歩き・息づかい・ゆれから、関節の角度を決める
import * as THREE from 'three';

// 読みこんだモデルから、骨の名前・親・場所をとり出す
export function boneDef(skinned) {
  const bs = skinned.skeleton.bones; bs[0].updateMatrixWorld(true);
  return bs.map((b) => ({ name: b.name, par: bs.indexOf(b.parent), pos: b.position.clone(), at: new THREE.Vector3().setFromMatrixPosition(b.matrixWorld) }));
}
const V = new THREE.Vector3(), F = new THREE.Vector3(), Q = new THREE.Quaternion(), LIMB = /^(arm|leg|[fb])([LR])$|^c([LR])(\d)$/;
const SOFT = { tail: [1, 0.16], mast: [0.22, 0.05], tl: [1, 0.13], nt: [0.42, 0.075], tn: [0.8, 0.10], ear: [0.7, 0.035], hair: [0.9, 0.05], cape: [1, 0.05], beard: [0.8, 0.06], trunk: [0.6, 0.10], kite: [0.6, 0.08], hat: [0.18, 0.012], hem: [0.7, 0.05], fu: [1.6, 0.10], ab: [0.22, 0.02] };   // ゆれやすさ、ふだんのゆれ幅
export class Bones {
  constructor(def) {
    this.def = def; this.list = def.map((d) => { const b = new THREE.Bone(); b.name = d.name; b.position.copy(d.pos); return b; }); def.forEach((d, i) => { if (d.par >= 0) this.list[d.par].add(this.list[i]); });
    this.root = this.list[0]; this.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.list, def.map((d) => new THREE.Matrix4().makeTranslation(-d.at.x, -d.at.y, -d.at.z)));
    const c = {}; def.forEach((d, i) => { if (i) { const n = d.name.slice(0, -1); (c[n] ||= []).push(this.list[i]); } }); this.c = c;
    this.trunk = [...(c.sp || []), ...(c.neck || []), ...(c.head || [])]; this.beast = !!c.fL && !!c.bL && !c.base; this.giant = !!c.jaw; this.legs = []; this.soft = [];
    for (const [n, ch] of Object.entries(c)) {
      const m = n.match(LIMB); if (m && !n.startsWith('arm')) this.legs.push({ ch, r: (m[2] || m[3]) === 'R', ph: m[1] === 'b' ? 1 : m[4] ? +m[4] % 2 : 0, many: !!m[4] });
      const k = Object.keys(SOFT).find((s) => n.startsWith(s)); if (!k) continue; const a = def[this.list.indexOf(ch[0])], z = def[this.list.indexOf(ch.at(-1))], dir = new THREE.Vector3();
      if (ch.length > 1) dir.subVectors(z.at, a.at).normalize(); else dir.set(...({ tail: [0, 0.2, -1], cape: [0, -1, 0], hem: [0, -1, 0], fu: [0, -1, 0] }[k] || [0, 1, 0])).normalize();
      this.soft.push({ ch, k: SOFT[k][0], idle: SOFT[k][1], dir, up: dir.y > 0.5, at: a.at, ph: this.soft.length * 1.7, wx: 0, wy: 0, wz: 0, vx: 0, vy: 0, vz: 0, last: null });
    }
    this.wings = [['L', 1], ['R', -1]].filter(([s]) => c['wing' + s]).map(([s, k]) => { const ch = c['wing' + s], o = def[this.list.indexOf(ch[0])].at; return { ch, k, r: ch.map((b) => { const p = def[this.list.indexOf(b)].at; return Math.hypot(p.x - o.x, p.y - o.y); }) }; });
  }
  // 糸車。ふだんはゆっくり、歩く時と腕をふる時は速く回る
  roll(z, o) { const { wheel: w } = this.c, at = (b) => this.def[this.list.indexOf(b)].at; this.axis ||= at(w[1]).clone().sub(at(w[0])).normalize(); this.spin = (this.spin || 0) + Math.min(0.05, o.dt) * (0.9 + (o.move ? 2.6 : 0) + 7 * Math.min(1.6, Math.abs(z.aR || 0) + Math.abs(z.aL || 0))) * (1 - o.fall); w[0].quaternion.setFromAxisAngle(this.axis, this.spin); }
  bone(name) { return this.list.find((b) => b.name === name) || this.root; }
  // z=姿勢の表の値, o={ t:時計, dt, move:歩いているか, fall:倒れ具合, air:うき具合, hurt, beat:羽ばたきの時計, flap:[ふれ幅,かたむき], body:体, still:ゆれを計らない }
  pose(z, o) {
    const { c } = this, a = 1 - o.fall, s = Math.sin(o.t), idle = Math.sin(o.t * 0.5), go = o.move ? 1 : 0;
    for (const b of this.list) b.rotation.set(0, 0, 0);
    // 背・首・頭: ねじり・おじぎ・しなりを分けあう。四つ足は、首と頭で受けもつ
    const T = this.trunk, n = T.length || 1, br = 0.022 * a * (1 + go), be = (z.be || 0) * 1.15 - 0.55 * o.hurt, sp = c.sp?.length || 0;
    T.forEach((b, i) => {
      const f = this.beast ? (i < sp ? 0.25 / sp : 0.75 / Math.max(1, n - sp)) : 1 / n, top = i === n - 1;
      b.rotation.x = be * f + br * Math.sin(o.t - i * 0.6) * (top ? -1.4 : 1) + o.fall * 0.25 / n + (go && !this.beast ? 0.10 / n : 0);
      b.rotation.y = (z.tw || 0) * 1.15 * f + (0.02 * idle + (top ? 0.05 * Math.sin(o.t * 0.23) : 0)) * a - (go ? 0.10 * s / n : 0); b.rotation.z = -((z.si || 0) * f + 0.018 * Math.sin(o.t * 0.5 + 1 - i * 0.5) * a);
    });
    if (z.re && T.length) T.at(-1).position.z = this.def[this.list.indexOf(T.at(-1))].pos.z + z.re; else if (T.length) T.at(-1).position.z = this.def[this.list.indexOf(T.at(-1))].pos.z;
    // 腕: 肩でふり、ひじと手首が少しおくれてついてくる
    for (const [d, k] of [['R', -1], ['L', 1]]) {
      const ch = c['arm' + d]; if (!ch) continue; const up = z['a' + d] || 0, out = z['o' + d] || 0, wr = z['w' + d] || 0;
      ch.forEach((b, j) => { const w = j ? 0.24 : 0.86; b.rotation.x = -up * w + (j === ch.length - 1 ? wr : 0) + a * 0.045 * Math.sin(o.t - 0.8 - j * 0.9 + (k > 0 ? 0.5 : 0)) + (go && !j && this.legs.length ? 0.45 * s * k : 0) + (j && go ? -0.16 : 0); b.rotation.y = -k * (z.fo || 0) * (j ? z.fe || 1 : 1); b.rotation.z = k * (out * (j ? 0.18 : 0.8) + (j ? 0 : 0.02 * s * a) - (j ? 0 : 0.12 * o.fall)); });
    }
    if (c.wheel) this.roll(z, o);
    if (c.tool) c.tool[0].rotation.set(-(z.aL || 0) * 0.9, 0, 0.03 * s * a);
    // 足: 歩く時はかわるがわる、宙にいる間はひざをたたむ
    for (const l of this.legs) {
      const w = Math.sin(o.t + (l.r ? Math.PI : 0) + l.ph * Math.PI) * go, k = z['k' + (l.r ? 'R' : 'L')] || 0, [h, kn, ft] = l.ch, air = Math.min(1, o.air) * (l.many ? 0.35 : 1);
      if (this.giant) { this.stride(l, o, z, go); continue; }
      if (l.many) { h.rotation.set(-0.25 * w, 0.3 * w * (l.r ? -1 : 1), (l.r ? 1 : -1) * -0.35 * air); kn.rotation.z = (l.r ? 1 : -1) * 0.5 * air; continue; }
      h.rotation.x = -0.55 * w - 0.55 * air - k - 0.3 * o.fall; if (kn) kn.rotation.x = 0.45 * Math.max(0, w) + 0.8 * air + k * 0.25 + 0.4 * o.fall; if (ft) ft.rotation.x = -0.25 * air - 0.2 * Math.max(0, w) - k * 0.2;
    }
    if (this.giant) this.bulk(z, o, a, go);
    if (c.legC) { c.legC[0].rotation.x = -0.12 * s * a - (z.kC || 0); c.legC[1].rotation.x = -0.10 * Math.sin(o.t - 0.8) * a; }
    // 翼: 根元から羽先へ、波がおくれて伝わる
    for (const w of this.wings) {
      const [amp, tilt] = o.flap, A = (r) => amp * Math.sin(o.beat - r * 1.5) + tilt, Z = (r) => amp * 0.34 * Math.cos(o.beat - r * 1.5); let p = 0, q = 0;
      w.ch.forEach((b, j) => { const r = w.r[j] + 0.08, g = 0.72 + 0.28 * Math.min(1, r), x = A(r) * g, y = Z(r); b.rotation.z = w.k * (x - p); b.rotation.y = -w.k * (y - q); p = x; q = y; });
    }
    this.sway(o, a);
  }
  // 巨体の足どり。1歩ごとに、足を地面につけたまま うしろへ送り(6割5分)、ひざをたたんで前へ運ぶ
  stride(l, o, z, go) {
    const T2 = Math.PI * 2, [h, kn, ft] = l.ch, n = l.ch[0].name[0], six = n === 'c', back = n === 'b' || l.ch[0].name[2] === '1', off = six ? (l.r !== back ? 0.5 : 0) : (back ? 0 : 0.25) + (l.r ? 0.5 : 0);
    const u = (((o.t / T2 + off) % 1) + 1) % 1, D = 0.65, on = u < D, v = on ? u / D : (u - D) / (1 - D), sw = (on ? 1 - 2 * v : -Math.cos(v * Math.PI)) * go, li = (on ? 0 : Math.sin(v * Math.PI)) * go, k = z['k' + (l.r ? 'R' : 'L')] || 0, air = Math.min(1, o.air), side = l.r ? -1 : 1;
    if (six) { h.rotation.set(0.10 * li, side * -0.30 * sw, side * (0.34 * li + 0.20 * air + 0.9 * (back ? 0 : k))); kn.rotation.set(0, 0, side * (-0.26 * li + 0.35 * air)); if (ft) ft.rotation.set(0, 0, side * (-0.30 * li - 0.2 * air)); return; }
    const f = back ? 1 : -1; h.rotation.x = -0.36 * sw - 0.42 * li * (back ? 0.8 : 1) - (back ? 0.2 : 0.9) * k - 0.3 * air - 0.35 * o.fall; h.rotation.z = side * -0.05 * li;
    kn.rotation.x = (back ? 0.7 : 1.05) * li + 0.16 * Math.max(0, -sw) * f + (back ? 0.1 : 1.2) * k + 0.5 * air + 0.4 * o.fall; if (ft) ft.rotation.x = (back ? -0.5 : 0.7) * li + 0.20 * sw + 0.2 * k;
  }
  // 巨体の重み: 踏んだ足のほうへ肩と腰がしずみ、頭はおくれてつりあいをとる。ja=口をあける hd=頭をさげる el=よろい羽をひらく
  bulk(z, o, a, go) {
    const { c } = this, s = Math.sin(o.t), q = Math.sin(o.t * 2 + 0.6), sp = c.sp, ro = 0.075 * s * go, hd = z.hd || 0, br = Math.sin(o.t * 0.9) * a;
    sp[0].rotation.z += ro; sp[0].rotation.y += 0.06 * Math.cos(o.t) * go; sp.at(-1).rotation.z -= ro * 1.6; sp.at(-1).rotation.x += 0.03 * q * go; const ch = [...(c.neck || []), ...c.head]; ch.forEach((b, i) => { b.rotation.x += (0.05 * Math.sin(o.t * 2 - 0.5 - i * 0.6) * go + 0.022 * br) + hd / ch.length; b.rotation.z += ro * 0.6 / ch.length; b.rotation.y += 0.05 * Math.cos(o.t - 0.7) * go / ch.length; });
    c.jaw[0].rotation.x = 0.42 * (z.ja || 0) + 0.035 * (0.5 + 0.5 * br) + 0.25 * o.fall;
    for (const [d, k] of [['L', 1], ['R', -1]]) { const e = c['el' + d]; if (!e) continue; const op = (z.el || 0) + 0.05 * br + 0.05 * s * go - 0.7 * o.fall; e[0].rotation.set(-0.16 * op, k * -0.22 * op, k * (0.62 * op + 0.03 * Math.sin(o.t * 0.5))); if (e[1]) e[1].rotation.set(0, 0, k * 0.22 * op); }
  }
  // しっぽ・耳・布など: 体の動きにおくれてなびく、ばねの動き
  sway(o, a) {
    const dt = Math.min(0.05, o.dt), n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; if (o.body) { o.body.updateMatrix(); Q.copy(o.body.quaternion).invert(); }
    for (const s of this.soft) {
      V.copy(s.at).applyMatrix4(o.body.matrix); if (!s.last) s.last = V.clone(); F.subVectors(V, s.last); s.last.copy(V); if (dt > 0) F.divideScalar(-dt); F.applyQuaternion(Q); const l = F.length(); if (l > 5) F.multiplyScalar(5 / l); if (F.length() < 0.02) F.set(0, 0, 0);
      const g = 0.26 * s.k, tx = (s.dir.y * F.z - s.dir.z * F.y) * g, ty = (s.dir.z * F.x - s.dir.x * F.z) * g, tz = (s.dir.x * F.y - s.dir.y * F.x) * g;
      for (let i = 0; i < n; i++) { s.vx += ((tx - s.wx) * 130 - s.vx * 11) * h; s.vy += ((ty - s.wy) * 130 - s.vy * 11) * h; s.vz += ((tz - s.wz) * 130 - s.vz * 11) * h; s.wx += s.vx * h; s.wy += s.vy * h; s.wz += s.vz * h; }
      const N = s.ch.length, m = o.move ? 1.7 : 1; s.ch.forEach((b, j) => {
        const f = (0.55 + 0.45 * j) / N * 1.3, w = s.idle * a * m, q = Math.sin(o.t * 0.62 + s.ph - j * 0.8), e = Math.cos(o.t * 0.47 + s.ph - j * 0.8);
        b.rotation.set(s.wx * f + w * e * 0.7 + (s.up ? 0 : -0.1 * o.fall), s.wy * f + (s.up ? 0 : w * q * 0.6), s.wz * f + w * q);
      });
    }
  }
  dispose() { this.skeleton.dispose(); }
}
