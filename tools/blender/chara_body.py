"""人物の顔・耳・首・手。すべてここの数値から作るオリジナルの形で、外から持ってきたモデルは使わない。
前 -Y、上 +Z、本人の左 +X。"""
import bpy
import numpy as np

from geo import A, path, sm, spline

# 頭の設計: 高さごとの 半分の幅・前・後ろ
Z = [1.092, 1.098, 1.110, 1.128, 1.150, 1.178, 1.210, 1.250, 1.295, 1.335, 1.368, 1.388, 1.396]
HW = [.014, .032, .052, .070, .085, .098, .107, .112, .112, .101, .076, .042, .010]
FR = [-.074, -.086, -.094, -.097, -.099, -.102, -.105, -.108, -.106, -.093, -.066, -.032, -.004]
BK = [-.050, -.034, -.012, .014, .044, .080, .106, .120, .122, .110, .082, .046, .016]


def grid_mesh(g):
    """輪を重ねた格子 → 閉じた面"""
    n, m = g.shape[:2]
    P = np.vstack([g.reshape(-1, 3), g[0].mean(0), g[-1].mean(0)])
    T, e = [], n * m
    for i in range(n - 1):
        for j in range(m):
            k = (j + 1) % m
            a, b, c, d = i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j
            T += [[a, b, c], [a, c, d]]
    for j in range(m):
        k = (j + 1) % m
        T += [[k, j, e], [(n - 1) * m + j, (n - 1) * m + k, e + 1]]
    T = A(T)
    q = P - P.mean(0)
    if np.einsum("ij,ij->i", q[T[:, 0]], np.cross(q[T[:, 1]], q[T[:, 2]])).sum() < 0:
        T = T[:, ::-1]
    return P, T


def join(*ms):
    o, P, T = 0, [], []
    for p, t in ms:
        P.append(p); T.append(t + o); o += len(p)
    return np.vstack(P), np.vstack(T)


# 主人公2人の頭の形。あごまでを短くし、男の子はあごの線を出し、女の子はほおを丸く あご先を小さくする
HEADS = {
    "boy": dict(Z=[1.103, 1.108, 1.118, 1.133, 1.153, 1.178, 1.210, *Z[7:]], HW=[.018, .037, .057, .075, .090, .101, .108, .112, .112, .101, .076, .042, .010], nose=(1.172, 1.0)),
    "girl": dict(Z=[1.108, 1.112, 1.121, 1.135, 1.154, 1.178, 1.210, *Z[7:]], HW=[.011, .024, .042, .064, .088, .105, .112, .113, .112, .101, .076, .042, .010], nose=(1.167, .62)),
}


def head(n, m, kind=None):
    k = HEADS.get(kind, {})
    Z, HW, (nz, nk) = k.get("Z", globals()["Z"]), k.get("HW", globals()["HW"]), k.get("nose", (1.184, 1.0))
    # 上下の端を細かく、正面を細かく分ける
    t = (1 - np.cos(np.linspace(.03, np.pi - .03, n))) / 2
    z = Z[0] + (Z[-1] - Z[0]) * t
    hw, fr, bk = (np.asarray(spline(Z, v, z)) for v in (HW, FR, BK))
    a = np.linspace(0, 2 * np.pi, m, endpoint=False)
    a = a - .30 * np.sin(a)                                        # 0 = 正面
    c, s = np.cos(a), np.sin(a)
    mid = fr + (bk - fr) * .52
    g = np.zeros((n, m, 3))
    for i in range(n):
        front = c > 0
        x = np.sign(s) * np.abs(s) ** np.where(front, .86, 1.0) * hw[i]            # 正面はすこし平らに、ほおは丸く
        y = np.where(front, mid[i] - (mid[i] - fr[i]) * np.abs(c) ** .92, mid[i] + (bk[i] - mid[i]) * np.abs(c))
        g[i] = np.stack([x, y, np.full(m, z[i])], 1)
    P, T = grid_mesh(g)
    x, y, zz = P.T
    f = sm(-.04, -.08, y)
    nose = np.exp(-(x / .0135) ** 2) * np.where(zz > nz, np.exp(-((zz - nz) / .027) ** 2), np.exp(-((zz - nz) / .0125) ** 2))
    eye = np.exp(-((np.abs(x) - .052) / .030) ** 2 - ((zz - 1.225) / .028) ** 2)
    cheek = np.exp(-((np.abs(x) - .058) / .030) ** 2 - ((zz - 1.165) / .026) ** 2)
    P[:, 1] = y + f * (-.0185 * nk * nose + .0045 * eye - .0035 * cheek)
    return P, T


def ear(s, n, m):
    """耳: 前がうすく、後ろへ開いた しずくの形。外側に浅いくぼみ"""
    r = np.sin(np.linspace(.04, np.pi - .04, n))
    d = -np.cos(np.linspace(.04, np.pi - .04, n))                  # -1 = 頭側、1 = 外側
    a = np.linspace(0, 2 * np.pi, m, endpoint=False)
    g = np.zeros((n, m, 3))
    for i in range(n):
        u, v = np.cos(a) * r[i], np.sin(a) * r[i]
        w = 1 + .20 * v                                            # 上が広く、耳たぶは細い
        g[i] = np.stack([d[i] * .011 * np.ones(m), u * .023 * w, v * .036], 1)
    P, T = grid_mesh(g)
    k = np.exp(-(P[:, 1] / .011) ** 2 - ((P[:, 2] - .005) / .019) ** 2) * (P[:, 0] > 0)
    P[:, 0] -= .010 * k
    b, l = np.radians(30), np.radians(-10)                         # 後ろへ開く角度と、後ろへのかたむき
    y, zz = P[:, 1] * np.cos(l) - P[:, 2] * np.sin(l), P[:, 1] * np.sin(l) + P[:, 2] * np.cos(l)
    x, y = P[:, 0] * np.cos(b) + y * np.sin(b), -P[:, 0] * np.sin(b) + y * np.cos(b)
    P = np.stack([s * (x + .113), y + .020, zz + 1.203], 1)
    return P, (T if s > 0 else T[:, ::-1])


def neck(n=9, m=20):
    t = np.linspace(0, 1, n)
    a = np.linspace(0, 2 * np.pi, m, endpoint=False)
    r = np.asarray(spline([0, .35, .75, 1], [.050, .041, .041, .046], t))
    g = np.stack([np.stack([r[i] * np.sin(a), .014 + .020 * t[i] - r[i] * 1.04 * np.cos(a), np.full(m, 1.038 + .135 * t[i])], 1) for i in range(n)])
    return grid_mesh(g)


def tube(pts, rad, m=12, flat=1.0, k=9):
    """点を通る、先の丸い管"""
    q = np.asarray(path([A(p, float) for p in pts], k))
    L = np.linspace(0, 1, k)
    r = np.interp(L, np.linspace(0, 1, len(rad)), rad)
    d = np.gradient(q, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    e0, e1 = q[0] - d[0] * r[0] * .7, q[-1] + d[-1] * r[-1] * .8
    q, r, d = np.vstack([e0, q, e1]), np.r_[r[0] * .55, r, r[-1] * .5], np.vstack([d[0], d, d[-1]])
    a = np.linspace(0, 2 * np.pi, m, endpoint=False)
    sd = np.cross(d, [0, 0, 1.0])
    sd /= np.linalg.norm(sd, axis=1, keepdims=True)
    up = np.cross(sd, d)
    return grid_mesh(q[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * sd[:, None] + flat * np.sin(a)[None, :, None] * up[:, None]))


def hand(s, faces, apply, mesh):
    """手: 手のひらと指を別々に作り、ひとつながりの面にまとめてからならす。指は軽く曲げる"""
    ms = [tube([(.335, .008, 1.000), (.385, .008, 1.000), (.425, .006, .999)], [.024, .022, .023], 16, .84),        # 手首
          tube([(.425, .006, .998), (.448, .003, .997), (.474, .003, .993)], [.025, .031, .031], 18, .56)]          # 手のひら
    for y, ln, r, drop in ((-.0250, .92, .0086, .55), (-.0065, 1.0, .0090, .80), (.0120, .94, .0086, 1.05), (.0290, .78, .0077, 1.30)):
        x0 = .474 - abs(y + .002) * .22
        ms.append(tube([(x0 - .012, y, .995), (x0 + .018 * ln, y * 1.10, .992 - .003 * drop), (x0 + .037 * ln, y * 1.14, .986 - .013 * drop), (x0 + .049 * ln, y * 1.10, .974 - .024 * drop)],
                       [r * 1.06, r * 1.04, r, r * .86], 12, 1.0, 8))
    ms.append(tube([(.428, -.012, .995), (.445, -.034, .991), (.463, -.047, .987), (.480, -.053, .982)], [.0145, .0125, .0108, .0090], 12, 1.0, 8))   # 親指
    P, T = join(*ms)
    P, T = apply(mesh(P, T), ("REMESH", {"mode": "VOXEL", "voxel_size": .0016}), ("SMOOTH", {"factor": .5, "iterations": 5}))
    P, T = apply(mesh(P, T), ("DECIMATE", {"ratio": min(1, faces / len(T))}))
    return (P, T) if s > 0 else (P * [-1, 1, 1], T[:, ::-1])


def body_skin(fine, apply, mesh, kind=None):
    """顔・首・手。[(P, T, tag)]"""
    h = head(46, 56, kind) if fine else head(26, 34)
    e = (12, 22) if fine else (8, 14)
    out = [(*join(h, ear(1, *e), ear(-1, *e)), "face"), (*neck(), "neck")]
    for s in (1, -1):
        out.append((*hand(s, 1300 if fine else 520, apply, mesh), f"hand{s}"))
    return out
