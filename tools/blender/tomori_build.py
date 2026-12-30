"""相棒トモリの見本。部品を溶かし合わせて1つのなめらかな体にし、色の境目は面を切って描く。
youkai_build.py から呼ばれる。返すもの: {部品名: [(P, T, 色, 線の太さ)]}。前 -Y、上 +Z"""
import numpy as np
from mathutils.bvhtree import BVHTree

from chara_build import bl_apply, bl_mesh
from chara_parts import INK, ball, hexc, tri
from geo import A, nrm, path, spline, sweep

SKIN, DEEP, FIRE, CORE = hexc("f4793b"), hexc("d94a2b"), hexc("ee5a2c"), hexc("ffd04a")
MILK, SOOT = hexc("fff0cf"), hexc("5a3048")


def tube(pts, r, n=12, m=12, flat=1.0, out=(0, -1, 0)):
    k = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r) if len(r) < 4 else spline(np.linspace(0, 1, len(r)), r, np.linspace(0, 1, n))
    return tri(sweep(path(pts, n), out, np.maximum(k, .004), np.maximum(k * flat, .004), m))


def melt(parts, voxel, smooth, faces):
    """重なった部品をひとつの面にまとめ、継ぎ目をなじませてから、指定の面数まで減らす"""
    P = np.vstack([p for p, _ in parts])
    o = np.cumsum([0] + [len(p) for p, _ in parts])[:-1]
    T = np.vstack([t + k for (_, t), k in zip(parts, o)])
    P, T = bl_apply(bl_mesh(P, T), ("REMESH", {"mode": "VOXEL", "voxel_size": voxel}), ("SMOOTH", {"factor": .5, "iterations": smooth}))
    return bl_apply(bl_mesh(P, T), ("DECIMATE", {"ratio": min(1, faces / len(T))}))


def cut(P, T, f):
    """f=0 の線で面を切り分け、色の境目をなめらかな線にする。(内側の面, 外側の面)"""
    v = f(P)
    v = np.where(np.abs(v) < 1e-5, 1e-5, v)
    P, inn, out, memo = list(P), [], [], {}

    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in memo:
            memo[k] = len(P)
            t = v[a] / (v[a] - v[b])
            P.append(P[a] * (1 - t) + P[b] * t)
        return memo[k]
    for t in T:
        s = v[t] < 0
        if s.all() or not s.any():
            (inn if s.all() else out).append(t)
            continue
        i = int(np.argmax(s)) if s.sum() == 1 else int(np.argmin(s))      # ひとつだけ反対側にある頂点
        a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
        ab, ac = mid(a, b), mid(a, c)
        one, two = (inn, out) if s.sum() == 1 else (out, inn)
        one.append([a, ab, ac])
        two += [[ab, b, c], [ab, c, ac]]
    return A(P), A(inn).reshape(-1, 3).astype(int), A(out).reshape(-1, 3).astype(int)


def decal(bvh, c, outline, lift, col, face=-1, rings=3):
    """体の丸みに沿って貼る絵（目・口・印）"""
    o = A(outline)
    if ((o[:, 0] - o[:, 0].mean()) * (np.roll(o[:, 1], -1) - np.roll(o[:, 1], 1))).sum() > 0:         # 時計回りにそろえる
        o = o[::-1]
    mid0 = o.mean(0)
    n = len(o)
    Q = [mid0] + [mid0 + (p - mid0) * k for k in np.linspace(0, 1, rings + 1)[1:] for p in o]
    P = []
    for x, z in Q:
        h = bvh.ray_cast((c[0] + x, face * 2, c[1] + z), (0, -face, 0))
        P.append((c[0] + x, (h[0][1] if h[0] is not None else 0) + face * lift, c[1] + z))
    T = [[0, 1 + (i + 1) % n, 1 + i] for i in range(n)]
    for k in range(rings - 1):
        a, b = 1 + k * n, 1 + (k + 1) * n
        for i in range(n):
            j = (i + 1) % n
            T += [[a + i, a + j, b + j], [a + i, b + j, b + i]]
    T = A(T)
    return A(P), T if face < 0 else T[:, ::-1], col, 0


def oval(a, b, n=36, top=1.0):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return np.c_[a * np.sin(t), b * np.cos(t) * np.where(np.cos(t) > 0, top, 1)]


def stroke(pts, w, n=15):
    """筆の線を、閉じた輪郭にする"""
    q = path([(x, 0, z) for x, z in pts], n)[:, [0, 2]]
    d = nrm(np.gradient(q, axis=0))
    nn = np.c_[-d[:, 1], d[:, 0]]
    k = spline(np.linspace(0, 1, len(w)), w, np.linspace(0, 1, n))[:, None]
    return np.vstack([q + nn * k, (q - nn * k)[::-1]])


def flame_mark(r):
    a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    near = lambda k: np.abs(np.arctan2(np.sin(a - k), np.cos(a - k)))
    f = .86 + sum(h * np.maximum(0, 1 - near(np.radians(c)) / np.radians(w)) for c, w, h in ((0, 30, .42), (52, 24, .28), (-52, 24, .28)))
    return np.c_[np.sin(a), np.cos(a)] * (f * r)[:, None]


def tomori():
    # ---- 体: 大きな頭、しずく形の胴、短い手足をひとつにつなぐ
    b = lambda c, r: (lambda q: (q["P"], q["T"]))(ball(c, r, "", SKIN, n=12, m=20))
    S = [b((0, 0, .555), (.300, .262, .238)), b((0, -.030, .475), (.262, .222, .170)), b((0, .006, .245), (.182, .160, .185))]
    for s in (1, -1):
        S += [tube([(.12 * s, 0, .335), (.225 * s, -.028, .270), (.285 * s, -.070, .205)], [.058, .054, .056]), b((.300 * s, -.082, .190), (.068, .066, .064)), b((.262 * s, -.128, .212), (.026, .030, .026)),
              tube([(.080 * s, 0, .19), (.092 * s, -.006, .08)], [.078, .072]), b((.100 * s, -.048, .056), (.082, .118, .056)),
              tube([(.190 * s, .02, .640), (.292 * s, .040, .735), (.352 * s, .050, .835), (.372 * s, .045, .950)], [.080, .084, .058, .010], n=16, flat=.66)]
    S.append(tube([(0, .12, .17), (0, .235, .165), (.030, .290, .240), (.0, .275, .330)], [.060, .058, .040, .006]))          # 火の粉のしっぽ
    P, T = melt(S, .0125, 9, 5000)
    bvh = BVHTree.FromPolygons(P.tolist(), T.tolist())
    # 色分け: すすけた手足の先、乳白のおなか、耳としっぽの先の火
    soot = lambda p: np.minimum(p[:, 2] - .088, .050 - (.78 * np.abs(p[:, 0]) - .63 * p[:, 2]) + 3 * np.maximum(0, p[:, 2] - .36))
    P, t_soot, rest = cut(P, T, soot)
    belly = lambda p: np.where(p[:, 1] < -.02, (p[:, 0] / .128) ** 2 + ((p[:, 2] - .225) / .125) ** 2 - 1, 1.0)
    P, t_milk, rest = cut(P, rest, belly)
    tips = lambda p: np.where((p[:, 1] > .20) & (p[:, 2] < .36), .262 - p[:, 2], np.where(np.abs(p[:, 0]) > .24, .850 - p[:, 2], 1.0))
    P, t_tip, rest = cut(P, rest, tips)
    main = [(P, rest, SKIN, 1.1), (P, t_soot, SOOT, 1.1), (P, t_milk, MILK, 1.1), (P, t_tip, CORE, 1.1)]
    # 背中の印: トモリの鍵と同じ炎の形。後ろ姿でもだれか分かる
    main += [decal(bvh, (0, .500), flame_mark(.128), .004, SOOT, 1), decal(bvh, (0, .500), flame_mark(.106), .008, MILK, 1), decal(bvh, (0, .484), flame_mark(.056), .012, FIRE, 1)]
    # 口とほお
    main += [decal(bvh, (0, .452), stroke([(-.056, .004), (-.022, -.012), (.022, -.012), (.060, .010)], [.004, .008, .008, .004]), .004, INK, rings=1)]
    main += [decal(bvh, (.004, .427), np.c_[.030 * np.cos(np.linspace(0, np.pi, 14)), -.032 * np.sin(np.linspace(0, np.pi, 14)) + .012][::1], .003, hexc("a8322c"), rings=2)]
    main += [decal(bvh, (.172 * s, .468), oval(.036, .020), .003, hexc("ff9a62"), rings=2) for s in (1, -1)]

    # ---- 目。開いた目と閉じた目を別の部品にして、まばたきできるようにする
    eye, shut = [], []
    for s in (1, -1):
        c = (.112 * s, .552)
        eye += [decal(bvh, c, oval(.066, .088, top=1.06), .004, INK), decal(bvh, (c[0], c[1] - .004), oval(.057, .076), .007, hexc("fffdf6")),
                decal(bvh, (c[0] - .010 * s, c[1] - .006), oval(.043, .064), .010, SOOT), decal(bvh, (c[0] - .010 * s, c[1] - .030), oval(.032, .032), .013, hexc("e0632e")),
                decal(bvh, (c[0] - .010 * s, c[1] - .006), oval(.020, .032), .016, INK), decal(bvh, (c[0] - .010 * s - .016, c[1] + .030), oval(.016, .021), .019, hexc("ffffff"))]
        shut.append(decal(bvh, c, stroke([(-.062, .006), (0, -.026), (.062, .006)], [.005, .011, .005]), .005, INK, rings=1))
        for e in (eye, shut):
            e.append(decal(bvh, (c[0], .672), stroke([(-.052 * s, -.012), (.004 * s, .016), (.058 * s, .010)], [.009, .014, .004]), .005, DEEP * .62, rings=1))

    # ---- 頭の炎: 後ろへ立ちのぼり、先がくるりと一回りする。この子だけの大きな特徴
    curl = path([(0, .020, .700), (-.055, .070, .900), (-.030, .085, 1.090), (.090, .070, 1.215), (.205, .040, 1.155), (.195, .015, 1.045), (.110, .005, 1.040)], 26)
    F = [tri(sweep(curl, [0, -1, 0], spline([0, .14, .34, .56, .78, 1], [.150, .176, .142, .094, .056, .006], np.linspace(0, 1, 26)), spline([0, .14, .34, .56, .78, 1], [.150, .150, .115, .078, .048, .006], np.linspace(0, 1, 26)), 14)),
         tube([(.11, .03, .72), (.185, .05, .840), (.170, .055, .960)], [.090, .070, .040, .006]), tube([(-.12, .03, .71), (-.215, .06, .820), (-.235, .06, .950)], [.095, .078, .044, .006]),
         tube([(.02, .13, .70), (.06, .20, .80), (.035, .235, .935)], [.095, .078, .042, .006])]
    P, T = melt(F, .0125, 8, 3000)
    # くるりと巻いた先だけ黄色。炎の流れに沿って、斜めに色が変わる
    fine = path(curl, 200)

    def along(p):
        d = np.linalg.norm(p[:, None] - fine[None], axis=2)
        return d.argmin(1) / 199
    P, t_tip, rest = cut(P, T, lambda p: np.where((p[:, 2] > .97) & (np.abs(along(p) - .57) < .43), .57 - along(p) + .25 * (p[:, 1] - .06), 1.0))
    core = lambda p: np.where(p[:, 1] < .06, ((p[:, 0] + .012 + .16 * (p[:, 2] - .74)) / (.012 + .070 * np.sqrt(np.clip((1.04 - p[:, 2]) / .34, 0, 1)))) ** 2 + np.maximum(0, (p[:, 2] - .98) / .05) - 1, 1.0)
    P, t_core, rest = cut(P, rest, core)
    flame = [(P, rest, FIRE, 1.15), (P, t_tip, CORE, 1.15), (P, t_core, CORE, 1.15)]
    return {"tomori": main, "tomori@eye": eye, "tomori@shut": shut, "tomori@flame": flame}
