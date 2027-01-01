"""できた .glb に骨と、骨への結びつき（重み）を入れる。python rig.py フォルダ [名前...]
重みは、体の中を通る道のりで決める（腕が胴のすぐ横にあっても、胴の骨には引かれない）。もう骨が入っているファイルも、入れ直せる"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from bones import APART, COARSE, FAN, HARD, PART, PROP, RIG, STAY  # noqa: E402
from glb import SPAN, Glb, Writer, to_z  # noqa: E402

H = .025                                                         # 体をうめる升目の大きさ
STIFF = ("arm", "leg", "f", "b", "c", "head", "ear", "hat", "tool")


def chains(k, wings=()):
    """[(名前, 親の番号, はじめ, おわり)]。0番は動きの土台"""
    J, at = [("root", -1, np.zeros(3), np.zeros(3))], {"root": 0}
    for n, (par, *q) in [*RIG[k].items(), *wings]:
        p, _, i = par.partition(".")
        par = at["root"] if p == "root" else at[p + i] if i else at[p]
        for i, (a, b) in enumerate(zip(q, q[1:])):
            J.append((f"{n}{i}", par, np.array(a, float), np.array(b, float)))
            par = at[f"{n}{i}"] = at[n] = len(J) - 1
    return J, at


def solve(P, T, J):
    """升目で体をうめ、骨ごとの道のりを出す → 頂点ごとの重み(頂点数×骨)"""
    lo = P.min(0) - 3 * H
    n = np.ceil((P.max(0) + 3 * H - lo) / H).astype(int) + 1
    S = np.zeros(n, bool)
    A, B, C = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    r = max(2, int(np.ceil(max(np.linalg.norm(B - A, axis=1).max(), np.linalg.norm(C - A, axis=1).max()) / H * 1.5)))
    g = [(i / r, j / r) for i in range(r + 1) for j in range(r + 1 - i)]
    for u, v in g:                                                # 面が通る升目
        S[tuple(((A + (B - A) * u + (C - A) * v - lo) / H + .5).astype(int).T)] = True
    out = np.zeros(n, bool)
    out[0, 0, 0] = True
    while True:                                                   # 外がわを満たし、残りが体の中
        q = out.copy()
        for ax in range(3):
            a, b = [slice(None)] * 3, [slice(None)] * 3
            a[ax], b[ax] = slice(1, None), slice(None, -1)
            q[tuple(a)] |= q[tuple(b)]
            q[tuple(b)] |= q[tuple(a)]
        q &= ~S
        if (q == out).all():
            break
        out = q
    hit = np.zeros(n, int)                                        # 見えない面は省いてあり、穴があく。6方向のうち5方向を面に囲まれた所も、体の中とする
    for ax in range(3):
        hit += np.maximum.accumulate(S, ax)
        hit += np.flip(np.maximum.accumulate(np.flip(S, ax), ax), ax)
    S = ~out | (hit >= 5)
    depth, e = np.zeros(n), S.copy()
    while e.any():                                                # 表面からの深さ＝その場所の太さ
        depth[e] += H
        for ax in range(3):
            e = e & np.roll(e, 1, ax) & np.roll(e, -1, ax)
    X = np.argwhere(S)
    ix = np.full(n, -1)
    ix[tuple(X.T)] = np.arange(len(X))
    off = [(i, j, k) for i in (-1, 0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1) if (i, j, k) != (0, 0, 0)]
    NB = [(ix[tuple((X + o).T)], H * np.linalg.norm(o)) for o in off]
    D = np.full((len(X) + 1, len(J)), 9., np.float32)
    W3 = X * H + lo
    deep = lambda p: depth[tuple(X[np.linalg.norm(W3 - p, axis=1).argmin()])]
    lim = {}                                                      # 手足は、先のほうの太さまでしか受けもたない（つけ根で胴を取らないように）
    for name, _, a, c in J[1:]:
        g = name.rstrip("0123456789") if not name.startswith(("tn", "tl", "nt", "c")) else name[:-1]
        lim[name] = g
    tip = {}
    for name, _, a, c in J[1:]:
        if not name.startswith(("sp", "neck", "head", "base", "hat")):
            tip[lim[name]] = min(tip.get(lim[name], 9), max(H, deep((a + c) / 2) if name.endswith("0") and lim[name] + "1" not in lim else deep(c)))
    for b, (name, _, a, c) in enumerate(J[1:], 1):
        for u in np.linspace(0, 1, max(3, int(np.linalg.norm(c - a) / H * 1.5))):
            d = np.linalg.norm(W3 - (a + (c - a) * u), axis=1)
            i = d.argmin()
            D[i, b] = min(D[i, b], d[i] - .9 * min(depth[tuple(X[i])], tip.get(lim[name], 9)))
    while True:
        q = D.copy()
        for i, w in NB:
            np.minimum(q[:-1], D[i] + w, out=q[:-1])
        if np.allclose(q, D, atol=1e-5):
            break
        D = q
    D = D[:-1]
    far = D[:, 1:].min(1) > 5                                      # どの骨ともつながらない島は、近くの体にならう
    if far.any():
        ok = np.flatnonzero(~far)
        import bpy  # noqa: F401
        from mathutils.kdtree import KDTree
        near = KDTree(len(ok))
        for j, i in enumerate(ok):
            near.insert(W3[i], j)
        near.balance()
        for i in np.flatnonzero(far):
            D[i] = D[ok[near.find(W3[i])[1]]]
    f = (P - lo) / H                                               # 升目の角ばりが出ないよう、まわり8つをならす
    o = np.floor(f).astype(int)
    f -= o
    V, s = np.zeros((len(P), len(J))), np.zeros(len(P))
    for c in np.ndindex(2, 2, 2):
        i = ix[tuple((o + c).T)]
        w = np.prod(np.where(c, f, 1 - f), axis=1) * (i >= 0) + 1e-9 * (i >= 0)
        V += D[i] * w[:, None]
        s += w
    V /= np.maximum(s, 1e-12)[:, None]
    V[:, 0] = 99
    sig = np.array([.05 if j[0].startswith(STIFF) else .085 for j in J])
    W = np.exp(-((V - V.min(1, keepdims=True)) / sig) ** 2)
    return W / W.sum(1, keepdims=True)


def parts(P, T):
    """つながった部品の番号（同じ場所の頂点は同じとみる）"""
    _, w = np.unique(np.round(P * 5e3).astype(int), axis=0, return_inverse=True)
    w = w.reshape(-1)
    L, t = np.arange(w.max() + 1), w[T]
    while True:
        m = L[t].min(1)
        q = L.copy()
        for i in range(3):
            np.minimum.at(q, t[:, i], m)
        q = q[q]
        if (q == L).all():
            return np.unique(L[w], return_inverse=True)[1].reshape(-1), t, w
        L = q


def pack(W):
    i = np.argsort(-W, axis=1)[:, :4]
    w = np.take_along_axis(W, i, 1)
    w /= w.sum(1, keepdims=True)
    q = np.floor(w * 255 + .5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    i[q == 0] = 0
    return i.astype(np.uint8), q.astype(np.uint8)


def wing(P, s):
    """翼の骨。根元から羽先へ、4本"""
    lo = (P[:, 0] * s).min()
    o = P[P[:, 0] * s < lo + .07].mean(0)
    r = np.linalg.norm(P[:, :2] - o[:2], axis=1)
    rs = [0, *(r.max() * np.array([.22, .45, .70, .97]))]
    q = [o]
    for a in rs[1:]:
        q.append(P[abs(r - a) < r.max() * .06].mean(0))
    return o, r, rs, q


def eyes(p, tr):
    """目玉（白目・ひとみ・光）を、片目ずつにまとめる"""
    l, _, _ = parts(p, tr)
    box = [[p[l == i].min(0), p[l == i].max(0), [i]] for i in range(l.max() + 1)]
    while True:
        hit = next(((a, b) for a in range(len(box)) for b in range(a) if (box[a][0] <= box[b][1] + .004).all() and (box[b][0] <= box[a][1] + .004).all()), None)
        if not hit:
            break
        a = box.pop(hit[0])
        b = box[hit[1]]
        box[hit[1]] = [np.minimum(a[0], b[0]), np.maximum(a[1], b[1]), a[2] + b[2]]
    return [(p[np.isin(l, q)], q) for _, _, q in box]


def rig(path, show=None):
    import bpy  # noqa: F401  mathutils を使えるようにする
    from mathutils.kdtree import KDTree
    global H
    k = Path(path).stem
    H = .025 * COARSE.get(k, 1)
    g = Glb(path)
    M = {}
    span = next((n["scale"][0] for n in g.j["nodes"] if "mesh" in n and "scale" in n), SPAN)
    for m in g.j["meshes"]:
        a = m["primitives"][0]
        at = a["attributes"]
        M[m["name"]] = (g.acc(at["POSITION"])[:, :3] / 32767 * span, g.acc(at["NORMAL"])[:, :3] / 32767, g.acc(at["COLOR_0"]) / 255, g.acc(a["indices"]).reshape(-1, 3).astype(int))
    P, _, _, T = M[k]
    ws = {s: wing(M[f"{k}@wing{s}"][0], d) for s, d in (("L", 1), ("R", -1)) if f"{k}@wing{s}" in M}
    J, at = chains(k, [(f"wing{s}", ("sp", *w[3])) for s, w in ws.items()])
    body = [j for j in J if not (ws and j[0].startswith("wing"))]
    W = np.zeros((len(P), len(J)))
    W[:, :len(body)] = solve(P, T, body)
    L, t, wl = parts(P, T)
    n = L.max() + 1
    lo, hi = np.full((n, 3), 9.), np.full((n, 3), -9.)
    np.minimum.at(lo, L, P)
    np.maximum.at(hi, L, P)
    size = np.linalg.norm(hi - lo, axis=1)
    mean = np.zeros((n, len(J)))
    np.add.at(mean, L, W)
    mean /= mean.sum(1, keepdims=True)
    if k in APART:                                                  # 手と足が すぐ近くにある体: 部品ごとに、受けもつ手足を1本にかぎる
        group = np.array([next((i for i, q in enumerate(APART[k][0], 1) if j[0].startswith(q)), 0) for j in J])
        seg = np.stack([np.linalg.norm(P - ja - np.clip(((P - ja) @ (jb - ja)) / max((jb - ja) @ (jb - ja), 1e-9), 0, 1)[:, None] * (jb - ja), axis=1) for _, _, ja, jb in J], 1)
        for q in range(n):
            s = np.array([mean[q][group == i].sum() for i in range(len(APART[k][0]) + 1)])
            i = APART[k][1]((lo[q] + hi[q]) / 2) or s.argmax()
            if not i:
                continue
            v, keep = np.flatnonzero(L == q), (group == i) | (group == 0)
            W[np.ix_(v, ~keep)] = 0
            bad = v[W[v].sum(1) < .35]
            d = np.where(group == i, seg[bad], 9.)
            W[bad] = np.exp(-((d - d.min(1, keepdims=True)) / .07) ** 2)
            W[v] /= W[v].sum(1, keepdims=True)
            mean[q] = W[v].mean(0)
    small = size < .13                                            # 爪・飾りなどの小さな部品は、形をくずさない
    W[small[L]] = mean[L][small[L]]
    if k in HARD:
        h = size < HARD[k]
        one = np.eye(len(J))[mean.argmax(1)]
        W[h[L]] = one[L][h[L]]
    big = ~small[L] if k not in HARD else size[L] >= HARD[k]
    for _ in range(6):                                            # つなぎ目を、となりの頂点とならす
        s, c = np.zeros((wl.max() + 1, len(J))), np.zeros(wl.max() + 1)
        for i in range(3):
            for j in range(3):
                np.add.at(s, t[:, i], W[T[:, j]])
                np.add.at(c, t[:, i], 1)
        s /= np.maximum(c, 1)[:, None]
        W[big] = .5 * W[big] + .5 * s[wl][big]
    for b, a, c in PROP.get(k, []):
        q = ((lo > np.array(a)) & (hi < np.array(c))).all(1)[L]
        b = b.replace(".", "")
        W[q] = np.eye(len(J))[at[b]]
        print("  小道具", b, "部品", len(np.unique(L[q])), "頂点", int(q.sum()))
    for b, a, c in STAY.get(k, []):                                 # 目のまわりなど、頂点の場所で、ひとつの骨だけに まかせる（まわりへ なだらかに）
        a, c = np.array(a), np.array(c)
        u = np.clip(1 - np.linalg.norm(np.maximum(np.maximum(a - P, P - c), 0), axis=1) / .12, 0, 1)[:, None]
        u[np.array([J[i][0].startswith('jaw') for i in np.array([W[L == q].mean(0).argmax() for q in range(n)])])[L]] = 0      # あごの部品（きば）は、あごと動く
        W[:] = W * (1 - u) + np.eye(len(J))[at[b]] * u
    if k in FAN:                                                    # 重なりあう尾: 部品ごとに、いちばん近い1本の骨だけで曲げる
        pre, reach, box = FAN[k]
        ds = np.full((len(P), len(J)), 9.)
        for i, (jn, _, ja, jb) in enumerate(J):
            if jn.startswith(pre):
                u = np.clip(((P - ja) @ (jb - ja)) / max((jb - ja) @ (jb - ja), 1e-9), 0, 1)
                ds[:, i] = np.linalg.norm(P - ja - u[:, None] * (jb - ja), axis=1)
        names = sorted({j[0][:-1] for j in J if j[0].startswith(pre)})
        for q in range(n):
            v = np.flatnonzero(L == q)
            if not box((lo[q] + hi[q]) / 2):
                continue
            cost = {m: np.sort(ds[v][:, [i for i, j in enumerate(J) if j[0][:-1] == m]].min(1))[:max(3, len(v) // 3)].mean() for m in names}
            m = min(cost, key=cost.get)
            if cost[m] > reach:
                continue
            d = np.where([j[0][:-1] == m for j in J], ds[v], 9.)
            z = np.exp(-((d - d.min(1, keepdims=True)) / .09) ** 2)
            W[v] = z / z.sum(1, keepdims=True)
    kd = KDTree(len(P))
    for i, p in enumerate(P):
        kd.insert(p, i)
    kd.balance()
    for q, vs in eyes(*(M[f"{k}@eye"][i] for i in (0, 3))) if f"{k}@eye" in M else []:      # 目: 目玉と、まわりの肌を、ひとつのかたまりで動かす。うつむいても、ふちが欠けない
        nr_ = np.array([kd.find(x)[1] for x in q])
        one = W[nr_].mean(0)
        e = KDTree(len(q))
        for i, x in enumerate(q):
            e.insert(x, i)
        e.balance()
        r = (q.max(0) - q.min(0)).max() / 2
        on = np.flatnonzero(np.isin(L, np.unique(L[nr_])) & (np.abs(P - q.mean(0)).max(1) < r * 3))
        u = np.clip(1.35 - np.array([e.find(x)[2] for x in P[on]]) / (r * .9), 0, 1)
        u = (u * u * (3 - 2 * u))[:, None]
        W[on] = W[on] * (1 - u) + one * u
    W[W < .02] = 0
    W /= W.sum(1, keepdims=True)
    w = Writer()
    mat = w.material("toon", pbrMetallicRoughness={"metallicFactor": 0, "roughnessFactor": 1})
    for i, (nm, par, a, _) in enumerate(J):
        w.node(name=nm, translation=[round(float(x), 5) for x in (a - J[par][2] if par >= 0 else a)])
        if par >= 0:
            w.j["nodes"][par].setdefault("children", []).append(i)
    w.j["scenes"][0]["nodes"].append(0)
    ibm = np.tile(np.diag([SPAN, SPAN, SPAN, 1.]).T, (len(J), 1, 1))   # 位置は1/SPANで書いてあるので、ここでもどす
    for i, j in enumerate(J):
        ibm[i][3, :3] = -j[2]
    w.j["skins"] = [{"joints": list(range(len(J))), "skeleton": 0, "inverseBindMatrices": w.acc(ibm.reshape(-1, 16).astype(np.float32), "MAT4")}]
    res = {}
    for name, (p, nr, c, tr) in M.items():
        part = name.partition("@")[2]
        kw, v = {}, None
        if part == "":
            v = W
        elif part.startswith("wing"):
            _, r, rs, _ = ws[part[4]]
            v = np.zeros((len(p), len(J)))
            i0, z = at[part + "0"], np.array(rs[1:4])
            u = np.clip((r[:, None] - z) / (z * .55) + .5, 0, 1)
            u = u * u * (3 - 2 * u)
            v[:, i0] = 1 - u[:, 0]
            for i in range(3):
                v[:, i0 + i + 1] = u[:, i] - (u[:, i + 1] if i < 2 else 0)
        elif part in ("eye", "shut") or part == "aura":
            v = W[[kd.find(q)[1] for q in p]]
            if part == "aura":                                     # 部品ごとに、近い骨へまるごと
                l, _, _ = parts(p, tr)
                s = np.zeros((l.max() + 1, len(J)))
                np.add.at(s, l, v)
                v = (s / s.sum(1, keepdims=True))[l]
        else:                                                      # 炎やうかぶ物は、いちばん近い骨の子にする
            q = p[p[:, 1] < p[:, 1].min() + .05].mean(0)
            b = W[[i for _, i, _ in kd.find_n(q, 30)]].sum(0).argmax() if part not in ("float",) else 0
            res[name] = b
        to = PART.get(k, {}).get(part)
        if isinstance(to, str):
            v, res[name] = None, at[to]
        elif to:
            d = np.full((len(p), len(J)), 9.)
            for i, (jn, _, ja, jb) in enumerate(J):
                if jn.startswith(to):
                    u = np.clip(((p - ja) @ (jb - ja)) / max((jb - ja) @ (jb - ja), 1e-9), 0, 1)
                    d[:, i] = np.linalg.norm(p - ja - u[:, None] * (jb - ja), axis=1)
            v = np.exp(-((d - d.min(1, keepdims=True)) / .09) ** 2)
            v /= v.sum(1, keepdims=True)
            res.pop(name, None)
        if v is not None:
            kw = dict(zip(("joints", "weights"), pack(v)))
        w.j["meshes"].append({"name": name, "primitives": [w.prim(to_z(p), to_z(nr), tr, mat, c, small=True, **kw)]})
        w.j["scenes"][0]["nodes"].append(w.node(name=name, mesh=len(w.j["meshes"]) - 1, scale=[SPAN] * 3, **({"skin": 0} if v is not None else {"extras": {"bone": J[res[name]][0]}})))
    w.save(path)
    print(k, "骨", len(J), " ".join(f"{n.split('@')[1]}→{J[b][0]}" for n, b in res.items()), "使われない骨:", [j[0] for i, j in enumerate(J) if i and W[:, i].max() < .5 and not (ws and j[0].startswith("wing"))])
    return P, T, W, J


if __name__ == "__main__":
    d = Path(sys.argv[1])
    for f in sorted(d.glob("*.glb")):
        if len(sys.argv) < 3 or f.stem in sys.argv[2:]:
            rig(str(f))
