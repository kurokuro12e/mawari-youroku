"""巨大ヌシ ヤマクジラ(iwato): 大地を およぐ、山のような大きさの よろいクジラ。骨組み(bones.py)に合わせて肉をつける。前 -Y、上 +Z
大きな なめらかな かたまりに、あつい よろいの板が のっているだけ。細かい飾りはつけない。仲間にはならない"""
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

from chara_build import bl_apply, bl_mesh, vnormals
from chara_parts import hexc, tri
from geo import A, nrm, path, sm, spline
from youkai_kit import gem, tube

C = dict(IRON=hexc("20418c"), DEEP=hexc("081236"), LITE=hexc("4a7ad0"), EDGE=hexc("c4d6f4"), BELLY=hexc("d3c8ae"), FOLD=hexc("7c6658"), BONE=hexc("f1e6c8"), BONE2=hexc("a98f62"),
         GUM=hexc("7a1c2a"), GUM2=hexc("2a0a16"), FIRE=hexc("ff6a14"), LIT=hexc("ffd45a"), INK=hexc("0a0c1a"))


def mix(a, b, t):
    return a * (1 - t[:, None]) + b * t[:, None]


def near(P, line):
    """折れ線までの近さと、どちら側か"""
    d = np.full(len(P), 9.)
    for a, b in zip(line[:-1], line[1:]):
        a, b = A(a), A(b)
        u = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        d = np.minimum(d, np.linalg.norm(P - a - u[:, None] * (b - a), axis=1))
    return d


def loft(rows, m=220, flat=False):
    """断面を並べて、ひとつの面にする。rows=(中心, 横の向き, 上の向き, 横, 上, 下, 上の角ばり, 下の角ばり)"""
    th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    c, s = np.cos(th), np.sin(th)
    g = []
    for o, u, v, w, a, b, na, nb in rows:
        n = np.where(s > 0, na, nb)
        x = np.sign(c) * np.abs(c) ** (2 / n) * w
        z = np.sign(s) * np.abs(s) ** (2 / n) * np.where(s > 0, a, b)
        g.append(A(o) + x[:, None] * A(u) + z[:, None] * A(v))
    return tri(g)


def carve(P, T, push, look, faces, line=1.7):
    """細かい面に、板の段差をほりこみ、色をつけてから間引く。陰影と色は、間引く前の細かい形から写す"""
    N = vnormals(P, T)
    if (N * (P - P.mean(0))).sum() < 0:
        T = T[:, ::-1]
        N = -N
    Q = P + N * push(P, N)[:, None]
    M = vnormals(Q, T)
    for _ in range(2):
        q = M.copy()
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(q, T[:, a], M[T[:, b]] * .5)
        M = nrm(q)
    # でっぱった角は すり減って明るく、へこみは暗く
    s, k = np.zeros_like(Q), np.zeros(len(Q))
    for a, b in ((0, 1), (1, 2), (2, 0)):
        np.add.at(s, T[:, a], Q[T[:, b]])
        np.add.at(k, T[:, a], 1)
    e = (M * (Q - s / np.maximum(k, 1)[:, None])).sum(1)
    for _ in range(3):
        q, k = e.copy(), np.ones(len(e))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(q, T[:, a], e[T[:, b]])
            np.add.at(k, T[:, a], 1)
        e = q / k
    col = look(P, Q, M, sm(.0016, .0062, e), sm(-.0010, -.0045, e))
    p, t = bl_apply(bl_mesh(Q, T), ("DECIMATE", {"ratio": min(1, faces / len(T))}))
    kd = KDTree(len(Q))
    for i, q in enumerate(Q):
        kd.insert(q, i)
    kd.balance()
    i = np.array([kd.find(q)[1] for q in p])
    return p, t, np.clip(col[i], 0, 1), line, M[i]


def iron(Q, N, worn, dent, lo=0., hi=2.6):
    """青黒い よろいの色: 上を向くほど明るく、下ほど暗い。角だけが すり減って光る"""
    c = np.tile(C["IRON"], (len(Q), 1))
    c = mix(c, C["LITE"], .55 * sm(.15, .95, N[:, 2]) * sm(lo, hi, Q[:, 2]))
    c = mix(c, C["DEEP"], .70 * sm(.25, -.75, N[:, 2]) + .25 * sm(lo + .8, lo, Q[:, 2]))
    c = mix(c, C["DEEP"] * .6, .85 * dent)
    return mix(c, C["EDGE"], .80 * worn)


Y = [-1.58, -1.45, -1.20, -.90, -.50, 0., .50, 1.0, 1.6, 2.1]
WIDE = lambda y: spline(Y, [.52, .64, .78, .94, 1.11, 1.22, 1.26, 1.16, .88, .60], y)
TOP = lambda y: spline(Y, [1.80, 1.97, 2.15, 2.32, 2.50, 2.62, 2.62, 2.42, 2.0, 1.55], y)
LIP = lambda y: spline([-1.62, -1.2, -.8, -.4, 0.], [1.34, 1.30, 1.20, 1.02, .84], y)
X, Z = A([1., 0, 0]), A([0, 0, 1.])
BANDS = [-.02, .42, .84, 1.24, 1.62, 1.98]                       # よろいの板の、うしろのふち


def trunk():
    rows = []
    def row(y, k=1., w=None):
        r = sm(-.25, .25, y)
        lo = LIP(min(y, 0.)) * (1 - r) + .02 * r
        hi = TOP(y)
        mid = lo + (hi - lo) * .40
        rows.append(((0, y, mid), X, Z, WIDE(y) * k, (hi - mid) * k, (mid - lo) * k, 2.5, 5. - 2. * r))
    for y, k in ((-1.625, .30), (-1.622, .55), (-1.615, .76), (-1.600, .90)):
        rows.append(((0, y, 1.34 + .46 * .40), X, Z, .52 * k, .276 * k, .184 * k, 2.5, 5.))
    for y in np.linspace(-1.58, 2.1, 250):
        row(y)
    P, T = loft(rows, 240)
    at = lambda P: P[:, 1] - .16 * np.abs(P[:, 0]) ** 2 + .10 * sm(1.9, .6, P[:, 2])          # 板のふちは、横へいくほど前へ
    brow = [(s * x, y, z) for s in (1,) for x, y, z in ((.12, -1.60, 1.72), (.46, -1.42, 1.88), (.82, -1.06, 2.08), (1.10, -.50, 2.30))]

    def push(P, N):
        y, d = at(P), np.zeros(len(P))
        up = sm(.35, .75, P[:, 2])
        a = -.60
        for b in BANDS:                                          # 前の板が、うしろの板の上に かぶさる
            d += np.where((y > a) & (y <= b), (.10 if b < 0 else .085) * sm(a - .05, b, y) ** 1.6, 0) * up
            a = b
        R = np.c_[np.abs(P[:, 0]), P[:, 1:]]
        d += .115 * sm(.190, .120, near(R, brow))                # まゆ: 目の上に つき出た ひさし
        d -= .070 * np.exp(-(np.linalg.norm(R - A([.76, -1.10, 1.72]), axis=1) / .18) ** 2)     # 目のくぼみ
        return d

    def look(P, Q, N, worn, dent):
        c = iron(Q, N, worn * sm(.3, .8, Q[:, 2]), dent)
        m = sm(-.55, -.80, N[:, 2]) * sm(-.02, -.12, P[:, 1]) * sm(.10, .02, P[:, 2] - LIP(np.clip(P[:, 1], -1.62, 0)))
        return mix(c, mix(np.tile(C["GUM"], (len(P), 1)), C["GUM2"], sm(-1.3, -.5, P[:, 1])), m)
    return carve(P, T, push, look, 15000), brow


def jaw():
    rows = []
    bot = lambda y: spline([-1.50, -1.35, -1.1, -.7, -.2, .3], [.56, .40, .24, .12, .05, .03], y)
    wide = lambda y: WIDE(y) + .05
    def row(y, k=1.):
        hi, lo = LIP(min(y, 0.)) - .012, bot(y)
        mid = hi - (hi - lo) * .22
        rows.append(((0, y, mid), X, Z, wide(y) * k, (hi - mid) * k, (mid - lo) * k, 6., 2.5))
    for y, k in ((-1.555, .30), (-1.552, .55), (-1.545, .76), (-1.530, .90)):
        rows.append(((0, y, LIP(-1.5) - .012 - .16), X, Z, wide(-1.5) * k, .16 * k, .56 * k, 6., 2.5))
    for y in np.linspace(-1.50, .30, 150):
        row(y)
    P, T = loft(rows, 300)
    rim = lambda P: LIP(np.clip(P[:, 1], -1.62, 0)) - P[:, 2]

    def push(P, N):
        r, side = rim(P), sm(.5, .2, N[:, 2])
        d = .075 * sm(.34, .28, r) * side                        # 口のふちの、あつい板
        g = np.abs(((P[:, 0] * 5.6 + .5) % 1) - .5) * 2          # のどの みぞ
        return d + (.020 * sm(0., .55, g) - .020) * sm(.36, .46, r)

    def look(P, Q, N, worn, dent):
        r = rim(P)
        g = np.abs(((P[:, 0] * 5.6 + .5) % 1) - .5) * 2
        b = mix(np.tile(C["BELLY"], (len(P), 1)), C["FOLD"], .80 * sm(.42, .10, g) + .45 * sm(.7, .05, Q[:, 2]))
        c = mix(iron(Q, N, worn, dent, -.5, 2.), b, sm(.33, .36, r))
        m = sm(.75, .92, N[:, 2]) * sm(.12, .03, r) * sm(.10, .16, wide(np.clip(P[:, 1], -1.5, .3)) - np.abs(P[:, 0]))
        return mix(c, mix(np.tile(C["GUM"] * 1.15, (len(P), 1)), C["GUM2"], sm(-1.3, -.5, P[:, 1])), m)
    return carve(P, T, push, look, 9000)


def limb(pts, wide, thick, out, faces, bands, s=1, pale=True, m=130, n=150, amp=.055):
    """ひれ・尾: 曲線にそった、平たく あつい かたまり"""
    c = path(pts, n)
    t = nrm(np.gradient(c, axis=0))
    k = np.linspace(0, 1, n)
    o = nrm(spline(np.linspace(0, 1, len(out)), A(out), k)) if len(A(out).shape) > 1 else np.tile(A(out), (n, 1))
    o = nrm(o - (o * t).sum(1, keepdims=True) * t)
    u = np.cross(t, o)
    w, h = (spline(np.linspace(0, 1, len(q)), q, k) for q in (wide, thick))
    P, T = loft([(c[i], u[i], o[i], w[i], h[i], h[i] * .8, 2.3, 2.3) for i in range(n)], m)
    i = np.r_[np.repeat(np.arange(n), m), np.zeros(len(P) - n * m, int)]
    i[n * m:] = [0, n - 1][:len(P) - n * m] if len(P) > n * m else []
    K, O = k[i], o[i]

    def push(P, N):
        d, a = np.zeros(len(P)), 0.
        f = sm(-.25, .15, (N * O).sum(1))
        for b in bands:
            d += np.where((K > a) & (K <= b), amp * sm(a, b, K) ** 1.5, 0) * f
            a = b
        return d

    def look(P, Q, N, worn, dent):
        c = iron(Q, N, worn * (1 if pale else sm(.97, .90, K) * sm(.02, .10, K)), dent, -.3, 1.2)
        return mix(c, mix(np.tile(C["BELLY"], (len(P), 1)), C["FOLD"], .5 * sm(.5, 0., Q[:, 2])), sm(-.30, -.55, (N * O).sum(1)) * .9) if pale else c
    g = carve(P, T, push, look, faces)
    if s < 0:
        g = (g[0] * [-1, 1, 1], g[1][:, ::-1], g[2], g[3], g[4] * [-1, 1, 1])
    return g


def blade(root, tip, w, d, s=1, bend=.06, up=1):
    """きば: 骨の色の、あつい くさび"""
    a, b = A(root), A(tip)
    c = path([a, (a + b) / 2 + [0, -bend, 0], b], 18)
    k = np.linspace(0, 1, 18)
    t = nrm(np.gradient(c, axis=0))
    o = nrm(A([0, -1., 0]) - t * (t @ A([0, -1., 0]))[:, None])
    u = np.cross(t, o)
    f = (1 - k ** 1.7) * .97 + .03
    P, T = loft([(c[i], u[i], o[i], w * f[i], d * f[i], d * f[i], 1.6, 2.) for i in range(18)], 24)
    N = vnormals(P, T)
    if (N * (P - P.mean(0))).sum() < 0:
        T, N = T[:, ::-1], -N
    q = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    col = mix(np.tile(C["BONE"], (len(P), 1)), C["BONE2"], .85 * sm(.45, 0., q) + .25 * sm(.1, -.7, N[:, 2]))
    if s < 0:
        P, N, T = P * [-1, 1, 1], N * [-1, 1, 1], T[:, ::-1]
    return P, T, np.clip(col, 0, 1), 1.3, N


def iwato():
    K = "iwato"
    body, _ = trunk()
    tree = BVHTree.FromPolygons(body[0].tolist(), body[1].tolist())

    def hit(x, z, off=0.):                                        # 正面から見た (x, z) の、顔の上の点
        p, n, *_ = tree.ray_cast((x, -5., z), (0, 1, 0))
        return A(p) + A(n) * off, A(n)
    G = [body, jaw()]
    for s in (1, -1):
        G.append(limb([(.92, .10, 1.06), (1.46, -.30, 1.06), (1.62, -1.04, .70), (1.34, -1.84, .18)], [.50, .54, .66, .66, .30], [.40, .36, .30, .24, .12], [(.2, -.2, 1), (.3, -.35, 1), (.3, -.75, .8), (.2, -.8, .9)], 5200, [.34, .56, .78, 1.01], s))
        G.append(blade((.25, -1.52, 1.44), (.23, -1.68, .94), .125, .08, s))
        G.append(blade((.54, -1.46, 1.02), (.56, -1.56, 1.60), .135, .08, s, .08))
    # 尾: 体のうしろから 空へ ふり上げる
    G.append(limb([(0, 1.5, .95), (.20, 2.15, 1.05), (.56, 2.55, 1.85), (.78, 2.62, 3.05), (.84, 2.55, 3.60)], [.95, .66, .44, .30, .34], [.80, .58, .40, .26, .16], (0, 1, .6), 3600, [.25, .42, .58, .74, .9], pale=False))
    for s in (1, -1):
        o = A([.84, 2.52, 3.56])
        G.append(limb([o - [.10 * s, 0, .14], o + [.46 * s, -.06, .22], o + [1.02 * s, -.14, .52], o + [1.44 * s, -.20, 1.10]], [.16, .34, .34, .04], [.15, .12, .08, .03], (0, -1, .15), 1800, [1.01], pale=False))
    # ひたいの古傷: よろいが われて、奥の熱が見えている。ここだけが弱い
    for w, d, col in ((.060, .004, C["INK"]), (.036, .016, C["FIRE"]), (.016, .026, C["LIT"])):
        for q, k in (([(-.20, 2.56), (.04, 2.42), (-.10, 2.28), (.12, 2.13), (.02, 1.96)], 1.), ([(.03, 2.42), (.20, 2.38), (.30, 2.46)], .7), ([(-.09, 2.28), (-.25, 2.20), (-.32, 2.08)], .7)):
            p = [hit(x, z, d)[0] for x, z in q]
            G.append(gem(tube(p, [.004, w * k, w * k * .8, .004], n=14, m=8, flat=.35, out=nrm(hit(*q[1])[1]), exact=True), col, 0, 0))
    # 目: 大きな体に、小さく するどい火
    eye, shut = [], []
    for s in (1, -1):
        L = A([(.60, 1.60), (.73, 1.575), (.90, 1.66), (.99, 1.82), (.87, 1.805), (.72, 1.72)])
        c = L.mean(0)
        for k, d, col in ((1.30, .012, C["INK"]), (1., .024, C["FIRE"]), (.68, .034, C["LIT"]), (.34, .044, hexc("fffbe6"))):
            P = np.array([hit(x * s, z, d)[0] for x, z in [c, *(c + (L - c) * k)]])
            T = np.array([[0, 1 + i, 1 + (i + 1) % 6] for i in range(6)])
            if (np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ A([0, -1, 0])) < 0:
                T = T[:, ::-1]
            eye.append((P, T, np.tile(col, (7, 1)), 0, np.tile(hit(c[0] * s, c[1])[1], (7, 1))))
        P = np.array([hit(x * s, z, .022)[0] for x, z in [(.60, 1.63), (.78, 1.67), (.98, 1.81), (.98, 1.78), (.78, 1.63), (.60, 1.60)]])
        T = np.array([[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4]])
        if (np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ A([0, -1, 0])) < 0:
            T = T[:, ::-1]
        shut.append((P, T, np.tile(C["INK"], (6, 1)), 0, np.tile(hit(c[0] * s, c[1])[1], (6, 1))))
    return {K: G, f"{K}@eye": eye, f"{K}@shut": shut}
