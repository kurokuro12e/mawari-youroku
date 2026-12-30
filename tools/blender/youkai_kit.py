"""妖を作る道具。部品を溶かし合わせて1つの体にし、面で立体感を見せ、色の境目は面を切って描く。前 -Y、上 +Z"""
import numpy as np
from mathutils.bvhtree import BVHTree

from chara_build import bl_apply, bl_mesh, vnormals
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




def flat(P, T, col, line=1.1, tone=.17, whole=None):
    """面で見せる: 三角ごとに向きと明るさを持たせる。whole=切り分ける前の三角（ならした向きのもと）"""
    n = vnormals(P, T if whole is None else whole)
    Q = P[T]
    f = nrm(np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]))
    k = f @ nrm(A([-.45, -.35, .82]))
    c = np.asarray(col)[None] * (1 + tone * k)[:, None]
    c = c * (1 - .5 * tone) + .5 * tone * np.where(k[:, None] > 0, A([1, .95, .75]), A([.35, .15, .55]))     # 明るい面は黄み、暗い面は紫みへ
    N = nrm(n[T] * .55 + f[:, None] * .45)
    return Q.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3), np.repeat(np.clip(c, 0, 1), 3, 0), line, N.reshape(-1, 3)


def out(P, T):
    """面を外向きにそろえる"""
    Q = P[T] - P.mean(0)
    return (P, T if np.einsum("ij,ij->i", Q[:, 0], np.cross(Q[:, 1], Q[:, 2])).sum() > 0 else T[:, ::-1])


def gem(pt, col, line=1.0, tone=.20):
    return flat(*out(*pt), col, line, tone)


def orb(c, r, n=7, m=10):
    q = ball(c, r, "", SKIN, n=n, m=m)
    return q["P"], q["T"]


def ring(c, r, w, h, axis=(0, 0, 1), n=16, m=6, ry=None):
    """金の輪"""
    z = nrm(A(axis))
    x = nrm(np.cross([0, 1, 0], z)) if abs(z[1]) < .9 else A([1., 0, 0])
    y = np.cross(z, x)
    g = [[A(c) + (x * np.cos(a) * (r + w * np.cos(b)) + y * np.sin(a) * ((ry or r) + w * np.cos(b))) + z * h * np.sin(b) for b in np.linspace(0, 2 * np.pi, m, endpoint=False)] for a in np.linspace(0, 2 * np.pi, n + 1)]
    return tri(g, cap=False)


def paint(P, T, base, zones, line=1.1, tone=.17):
    """zones: [(関数, 色)]。順に面を切り分けて塗る"""
    P0, rest, res = P, T, []
    for f, col in zones:
        P, a, rest = cut(P, rest, f)
        res.append((a, col))
    res.append((rest, base))
    whole = np.vstack([t for t, _ in res])
    return [flat(P, t, c, line, tone, whole) for t, c in res if len(t)]


def eyes(bvh, x, z, a, b, iris, glow, lid=0.0, brow=None, tilt=0.0, dark=SOOT):
    """大きな目。開いた目・閉じた目を返す"""
    eye, shut = [], []
    for s in (1, -1):
        c = (x * s, z)
        d = -a * .13 * s
        cutz = lambda o: np.c_[o[:, 0], np.minimum(o[:, 1], b * (1 - lid * 1.1) + s * o[:, 0] * tilt)]
        eye += [decal(bvh, c, cutz(oval(a, b, top=1.05)), .005, INK), decal(bvh, (c[0], c[1] - .003), cutz(oval(a * .86, b * .87) - [0, b * .02]), .008, hexc("fffdf6")),
                decal(bvh, (c[0] + d, c[1] - b * .06), cutz(oval(a * .68, b * .75)), .011, dark), decal(bvh, (c[0] + d, c[1] - b * .34), oval(a * .52, b * .40), .014, iris),
                decal(bvh, (c[0] + d, c[1] - b * .52), oval(a * .34, b * .17), .017, glow), decal(bvh, (c[0] + d, c[1] - b * .02), oval(a * .32, b * .36), .019, INK),
                decal(bvh, (c[0] + d - a * .24, c[1] + b * .30), oval(a * .26, b * .25), .023, hexc("ffffff")), decal(bvh, (c[0] + d + a * .30, c[1] - b * .30), oval(a * .11, b * .11), .023, hexc("ffffff"))]
        shut.append(decal(bvh, c, stroke([(-a * .9, .004), (0, -a * .36), (a * .9, .004)], [.005, .012, .005]), .006, INK, rings=1))
        for e in (eye, shut):
            if brow:
                (bz, bw, up, col) = brow
                e.append(decal(bvh, (c[0], bz), stroke([(-bw * s, -up), (0, up * .6), (bw * s, up * .3)], [.009, .015, .005]), .006, col, rings=1))
    return eye, shut


def smile(bvh, z, w, up, tongue=hexc("b8323c")):
    q = np.linspace(0, np.pi, 14)
    return [decal(bvh, (0, z), stroke([(-w, up), (-w * .42, -.002), (w * .42, -.002), (w, up)], [.004, .0085, .0085, .004]), .006, INK, rings=1),
            decal(bvh, (0, z - .005), np.c_[w * .50 * np.cos(q), -w * .52 * np.sin(q)], .005, tongue, rings=2)]
