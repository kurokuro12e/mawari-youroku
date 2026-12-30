"""火の相棒の3段階: チョウチコ（白い提灯のひとつ目）→ バケチョウ（狐の提灯頭・炎の羽織）→ ダイカエン（炎のたてがみの狐の武人）
作者の絵の感じを、なめらかな丸い立体にする。前 -Y、上 +Z。角度は 0 が正面、+x がわへ回る"""
import numpy as np

from chara_parts import INK, hexc, tri
from geo import A, nrm, path, sm, spline
from starters_build import GOLD, IVORY, bv
from youkai_kit import FINER, cheek, decal, gem, melt, orb, oval, out, paint, skin, tube

ORANGE, SOCK, CAP, LINE = hexc("f8952f"), hexc("a8402a"), hexc("4a3836"), hexc("b98a55")
FIRE = (hexc("f0502a"), hexc("ff9130"), hexc("ffdf5a"))
RED, TRIM = hexc("c8372f"), hexc("f2b93c")
MOUTH, TONGUE = hexc("8c2a33"), hexc("ff8886")


# ---- 部品の作り方
def limb(pts, r, n=16, m=16, **k):
    """先の丸い、ふっくらした管"""
    return [tube(pts, r, n=n, m=m, **k), orb(pts[-1], (r[-1],) * 3, 10, 14)]


def barrel(c, r, h, p=3.0, q=.40, depth=.95, n=84, m=96, puff=.004, folds=8, bump=None):
    """提灯。骨と骨の間の紙が、ほんの少しふくらむ。bump=(出っぱり, 高さ, 横幅, 縦幅) で鼻先"""
    Z, W = np.meshgrid(np.sin(np.linspace(-1, 1, n) * np.pi / 2), np.linspace(0, 2 * np.pi, m, endpoint=False), indexing="ij")
    R = r * (1 - q * np.abs(Z) ** p) + puff * -np.cos((Z + 1) * np.pi * folds) * sm(.6, 1.3, np.abs(np.arctan2(np.sin(W), np.cos(W))))
    H = c[2] + h * Z
    x, y = R * np.sin(W), -R * np.cos(W) * depth
    if bump:
        d, sz, sx, sh = bump
        y = y - d * np.exp(-(x / sx) ** 2 - ((H - sz) / sh) ** 2) * (y < 0)
    return out(*tri(np.stack([c[0] + x, c[1] + y, H], 2)))


def drum(c, r, h, col, line=1.0, e=.35, n=44):
    """角の丸い、短い筒（提灯のふた）"""
    t = np.linspace(-np.pi / 2, np.pi / 2, 14)
    f = lambda v: np.sign(v) * np.abs(v) ** e
    w = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return gem(tri([[(c[0] + r * f(np.cos(a)) * np.sin(b), c[1] - r * f(np.cos(a)) * np.cos(b), c[2] + h * f(np.sin(a))) for b in w] for a in t]), col, line)


def ringz(z, r, w=.011, n=52, m=10):
    """角の見えない金の輪"""
    return tri([[((r + w * np.cos(b)) * np.cos(a), (r + w * np.cos(b)) * np.sin(a), z + w * np.sin(b)) for b in np.linspace(0, 2 * np.pi, m, endpoint=False)] for a in np.linspace(0, 2 * np.pi, n + 1)], cap=False)


def shell(z, r, lo, hi, th, depth=1.0, c=(0, 0), m=40, k=26):
    """布や板: 高さごとの半径と、開き始め・終わりの角度から、厚みのある面を作る"""
    u = np.linspace(0, 1, k)
    f = lambda v: np.interp(u, np.linspace(0, 1, len(v)), v) if len(v) < 3 else np.polyval(np.polyfit(np.linspace(0, 1, len(v)), v, len(v) - 1), u)
    z, r, lo, hi = f(z), f(r), f(lo), f(hi)
    G = []
    for zz, rr, a, b in zip(z, r, lo, hi):
        w = np.linspace(a, b, m)
        e = th * np.sqrt(np.clip(1 - np.abs(np.linspace(-1, 1, m)) ** 8, .02, 1)) / 2           # はしは丸く
        o = lambda q, d: np.c_[c[0] + (rr + d) * np.sin(q), c[1] - (rr + d) * np.cos(q) * depth, np.full(m, zz)]
        G.append(np.vstack([o(w, e), o(w, -e)[::-1]]))
    P, T = tri(G, cap=False)
    M, last = 2 * m, (k - 1) * 2 * m
    for j in range(m - 1):
        T = np.vstack([T, [[j + 1, j, M - 1 - j], [j + 1, M - 1 - j, M - 2 - j]], [[last + j, last + j + 1, last + M - 1 - j], [last + j + 1, last + M - 2 - j, last + M - 1 - j]]])
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    side = P[T].mean(1)
    j = m // 2 + (k // 2) * M                                          # 外がわの真ん中の面で、表うらを決める
    q = np.argmin(np.linalg.norm(side - P[j], axis=1))
    return P, T if n[q] @ (P[j] - P[j + M - 1 - 2 * (m // 2)]) > 0 else T[:, ::-1]


def ang(p):
    return np.arctan2(p[:, 0], -p[:, 1])


def seg(p, a, b, ra, rb):
    """点から線分までの距離から、太さを引いたもの（塗り分け用）"""
    a, b = A(a), A(b)
    t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1) - (ra + (rb - ra) * t)


def mir(p):
    return np.c_[np.abs(p[:, 0]), p[:, 1:]]


def grade(chunk, f):
    """色に、なめらかなうつり変わりを足す。f(位置) → (色, 強さ)"""
    P, T, C, *r = chunk
    col, k = f(P)
    return (P, T, C * (1 - k[:, None]) + col * k[:, None], *r)


def rib(b, O, D, w, col, lift=.0022):
    """提灯の骨: 面に光を当てて沿わせた、細い線"""
    P, N = [], []
    for o, d in zip(O, D):
        h = b.ray_cast(tuple(o), tuple(d))
        if h[0] is not None:
            P.append(A(h[0])); N.append(-A(d))
    if len(P) < 3:
        return []
    P, N = A(P), nrm(A(N))
    s = nrm(np.cross(np.gradient(P, axis=0), N))
    k = w * np.minimum(1, np.minimum(np.arange(len(P)), np.arange(len(P))[::-1]) / 2.5 + .1)[:, None]
    n = len(P)
    Q = np.vstack([P + s * k, P + N * lift, P - s * k]) + np.tile(N, (3, 1)) * .0012
    T = A([t for i in range(n - 1) for a, c in ((0, n), (n, 2 * n)) for t in ([a + i, a + i + 1, c + i + 1], [a + i, c + i + 1, c + i])])
    f = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]])
    if (f * np.tile(N, (3, 1))[T[:, 0]]).sum() < 0:
        T = T[:, ::-1]
    return [(Q, T, col, 0, skin(Q))]


def ribs(b, c, h, zs, turns, col, w=.0030, gap=0, top=.93, low=-.93):
    """横の骨 zs（-1〜1）と、縦の骨 turns（角度）。gap は正面をあける角度"""
    R = []
    for z in zs:
        a = np.linspace(gap, 2 * np.pi - gap, 84)
        g = z if np.ndim(z) else (z, 0)
        d = np.c_[np.sin(a), -np.cos(a), 0 * a]
        R += rib(b, A([c[0], c[1], c[2] + h * g[0]]) + d * .7, -d, w, col)
    for a in turns:
        z = np.linspace(low, top, 40)
        d = np.tile([np.sin(a), -np.cos(a), 0], (40, 1))
        R += rib(b, np.c_[np.full(40, c[0]), np.full(40, c[1]), c[2] + h * z] + d * .7, -d, w, col)
    return R


def brush(b, c, pts, w, lift, col, n=33):
    """面に沿う筆の線。帯で作るので、曲がっていても形がくずれない"""
    u = np.linspace(0, 1, n)
    q = path([(x, 0, z) for x, z in pts], n)[:, [0, 2]]
    d = nrm(np.gradient(q, axis=0))
    k = spline(np.linspace(0, 1, len(w)), w, u)[:, None] * np.sqrt(np.clip(1 - np.abs(2 * u - 1) ** 14, .03, 1))[:, None]
    s = np.c_[-d[:, 1], d[:, 0]] * k
    P = []
    for x, z in np.vstack([q + s, q, q - s]) + A(c):
        for _ in range(40):                                             # 面の外へ出たら、まん中へ寄せて、ふちに沿わせる
            h = b.ray_cast((x, -2, z), (0, 1, 0))
            if h[0] is not None:
                break
            x, z = c[0] + (x - c[0]) * .96, c[1] + (z - c[1]) * .96
        P.append((x, h[0][1] - lift, z))
    T = A([t for i in range(n - 1) for a, e in ((0, n), (n, 2 * n)) for t in ([a + i, e + i + 1, a + i + 1], [a + i, e + i, e + i + 1])])
    P = A(P)
    f = np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]])
    return P, T if f[1] < 0 else T[:, ::-1], col, 0


def place(chunks, o, k, d):
    """o を中心に k 倍し、d だけ動かす"""
    return [((A(q[0]) - o) * k + o + d, *q[1:]) for q in chunks]


def warp(chunks, f):
    """塗ったあとの形を、f(位置) で動かす"""
    return [(f(A(q[0]).copy()), *q[1:]) for q in chunks]


def lean(o, a, b=0.):
    """o を根元に、横へ a、奥へ b だけかたむける（先は上へ反りかえる）"""
    def f(p):
        q = p - o
        k = np.clip(q[:, 2], 0, None)
        return p + np.c_[a * (k - .42 * k ** 2), b * k, 0 * k]
    return f


def lift_legs(d, a=.04, b=.17):
    """足をすらりと長く: a〜b の高さを d だけのばし、上はそのまま持ち上げる"""
    return lambda p: p + np.c_[0 * p[:, :2], d * sm(a, b, p[:, 2])]


def glare(b, x, z, a, h, cap, slope, iris, glow):
    """つり上がった、強い目。ひとみは縦長で、下から灯りがさす"""
    t = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    eye, shut = [], []
    for s in (1, -1):
        lid = lambda g, ox=0., s=s: np.c_[g * a * np.sin(t), np.minimum(g * h * np.cos(t), cap + (g - 1) * h + slope * s * (g * a * np.sin(t) + ox))]
        c = (x * s, z)
        i = (c[0] - a * .16 * s, c[1] - h * .10)
        disc = lambda rx, rz: np.c_[rx * np.sin(t), np.minimum(rz * np.cos(t), cap + h * .06 + slope * s * (rx * np.sin(t) - a * .16 * s))]
        eye += [decal(b, c, lid(1.20), .006, INK), decal(b, (c[0], c[1] - h * .03), lid(1.0), .009, hexc("fffdf6")), decal(b, i, disc(a * .56, h * .76), .012, hexc("5a1f1a"), rings=3), decal(b, i, disc(a * .47, h * .66), .014, iris, rings=3),
                decal(b, (i[0], i[1] - h * .36), oval(a * .32, h * .22, 24), .016, glow, rings=2), decal(b, i, oval(a * .15, h * .50, 24), .018, INK, rings=2), decal(b, (i[0] - a * .20, i[1] + h * .22), oval(a * .13, h * .14, 16), .021, hexc("ffffff"), rings=1)]
        q = [(-a * 1.22 * s, cap - slope * a * 1.15), (0, cap + h * .10), (a * 1.30 * s, cap + slope * a * 1.35)]
        eye.append(brush(b, c, q, [h * .10, h * .22, h * .05], .016, INK, 25))                        # 上まぶたの太い線
        shut.append(brush(b, c, [(-a * s, -h * .2), (0, -h * .32), (a * 1.1 * s, h * .15)], [.004, .009, .004], .010, INK, 25))
    return eye, shut


def fire(c, h, w, tongues, cols=FIRE, voxel=.0085, faces=2200, k=(.30, .60), waves=5, smooth=12, line=1.1, d=1.0, tone=.08, stem=0.):
    """炎: ふくらんだ根元から、丸い先の舌がのびる。根元は黄、中ほどは橙、先は朱。tongues: [(横, 奥, 高さ, 曲がり, 太さ)]"""
    c = A(c, float)
    S = [orb(c + [0, 0, w * .75], (w, w * .92 * d, w * .95), 14, 20)]
    if stem:                                                            # しなやかな尾: 根元は細く、まんなかがふくらむ
        S = [tube([c, c + [0, 0, h * .10], c + [0, 0, h * .24], c + [0, 0, h * .40]], [w * stem, w * .72, w, w * .80], n=20, m=20)]
    for x, y, t, bend, r in tongues:
        q = [c + A([x * w * .45, y * w * .45, w * .55]), c + A([x * w * .95 - bend * .45 * w, y * w * .9, h * t * .50]), c + A([x * w * 1.0 - bend * .05 * w, y * w, h * t * .78]), c + A([x * w * 1.05 + bend * w, y * w, h * t])]
        S += limb(q, [r * w, r * w * .90, r * w * .48, .060 * w + .003], 18, 14)
    P, T = melt(S, voxel, smooth, faces, 12)
    f = lambda lim: lambda p: p[:, 2] - c[2] - h * lim - h * .055 * np.cos(waves * np.arctan2(p[:, 1] - c[1], p[:, 0] - c[0]) + 1)
    got = paint(P, T, cols[0], [(f(k[0]), cols[2]), (f(k[1]), cols[1])], line, tone)
    return got


def toes(c, w, col=INK, n=2):
    """足先の、指の線"""
    return [gem(tube([(c[0] + (i - (n - 1) / 2) * w, c[1], c[2] + .020), (c[0] + (i - (n - 1) / 2) * w, c[1] - .012, c[2]), (c[0] + (i - (n - 1) / 2) * w, c[1] - .008, c[2] - .022)], [.002, .0042, .002], n=6, m=6), col, 0) for i in range(n)]


def swirl(c, r, col):
    a = np.linspace(0, 3.2 * np.pi, 34)
    q = np.c_[c[0] + r * a / a[-1] * np.cos(a), np.full(34, c[1]), c[2] + r * a / a[-1] * np.sin(a)]
    return gem(tube(q, [.004, .0055, .003], n=30, m=6, exact=True), col, 0)


def spot(b, c, a, h, col, lift=.006, turn=0, **k):
    o = oval(a, h, 26)
    return decal(b, c, o @ A([[np.cos(turn), np.sin(turn)], [-np.sin(turn), np.cos(turn)]]), lift, col, rings=2, **k)


def flame_soft(r, n=96):
    """ともしびの鍵とおなじ三つ山の火を、丸みのある線で"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    near = lambda k: np.abs(np.arctan2(np.sin(a - k), np.cos(a - k)))
    f = .84 + sum(h * np.exp(-(near(np.radians(c)) / np.radians(w)) ** 2) for c, w, h in ((0, 19, .46), (56, 16, .24), (-56, 16, .24)))
    return np.c_[np.sin(a), np.cos(a)] * (f * r)[:, None]


def crest(b, z, r):
    """うしろの紋: ともしびの鍵とおなじ火"""
    return [decal(b, (0, z), oval(r, r, 40), .006, CAP, 1, 5), decal(b, (0, z), oval(r * .88, r * .88, 40), .010, IVORY, 1, 5),
            decal(b, (0, z - r * .06), flame_soft(r * .60), .014, FIRE[0], 1, 4), decal(b, (0, z - r * .12), flame_soft(r * .30), .018, FIRE[2], 1)]


def nose(b, z, w):
    t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    return [decal(b, (0, z), np.c_[1.30 * np.sin(t), .84 * np.cos(t)] * (w * (1 - .13 * np.cos(3 * t)))[:, None], .008, hexc("4a2a24"), rings=3), decal(b, (-w * .4, z + w * .3), oval(w * .28, w * .15, 14), .011, hexc("ffffff"), rings=1)]


def grin(b, z, w, drop, fang=.016, side=0.):
    """大きくあいた口: 上は狐の口の線、中に舌、丸い牙"""
    u = np.linspace(-1, 1, 41)
    top = lambda x: .20 * w * np.abs(x) ** 2.2 - .13 * w * np.sin(np.pi * np.minimum(1, np.abs(x) * 1.0)) + side * w * x
    low = lambda x: top(x) - drop * (1 - np.abs(x) ** 2.4) ** .75
    M = np.vstack([np.c_[u * w * .86, top(u * .86)], np.c_[u * w * .86, low(u)][::-1][1:-1]])
    t = np.linspace(0, 2 * np.pi, 34, endpoint=False)
    tx, tz = .46 * w * np.sin(t), -drop * .74 + .34 * drop * np.cos(t)
    R = [decal(b, (0, z), M, .006, MOUTH, rings=5), decal(b, (0, z), np.c_[tx, np.maximum(tz + top(tx / w), low(tx / w / .86) + drop * .05)], .009, TONGUE, rings=3)]
    for s in (1, -1):
        x = .50 * s
        R.append(decal(b, (x * w, z + top(x)), A([(-fang * .60, .002), (0, .004), (fang * .60, .002), (fang * .42, -fang * .8), (fang * .12, -fang * 1.5), (-fang * .12, -fang * 1.5), (-fang * .42, -fang * .8)]), .011, hexc("ffffff"), rings=2))
    R.append(brush(b, (0, z), list(zip(u[::4] * w, top(u[::4]))), [.003, .0055, .0060, .0055, .0050, .0055, .0060, .0055, .003], .012, INK, 49))
    return R


def ear(s, a, b, r, tip=.026, out_=.25):
    """狐の耳（右 s=1）。ふくらんだ葉の形"""
    a, b = A(a, float), A(b, float)
    q = [a, a + (b - a) * .30 + [.010, 0, 0], a + (b - a) * .60 + [.014, 0, 0], a + (b - a) * .85 + [.006, 0, 0], b]
    q = [v * [s, 1, 1] for v in q]
    return [tube(q, [r * .72, r, r * .90, r * .58, tip], n=30, m=24, flat=.52, out=(out_ * s, -1, 0)), orb(q[-1], (tip, tip * .6, tip), 12, 16)]


# ---- 1段階目
def chochiko():
    PAPER, TAN, PINK = hexc("f8e4b8"), hexc("eeb066"), hexc("ef9a90")
    FINER[0] = True
    c, h = (0, 0, .465), .325
    # 体: 白い提灯。耳もひとつづき
    S = [barrel(c, .285, h, 3.2, .42)]
    for s in (1, -1):
        S += ear(s, (.150, .030, .700), (.252, .015, .955), .088, .022)
    P, T = melt(S, .0072, 9, 9000, 26)
    b = bv(P, T)
    ears = lambda p: np.minimum(seg(mir(p), (.172, .03, .745), (.252, .015, .97), .100, .12), 1) * 1.
    inner = lambda p: np.where(p[:, 1] < .02, seg(mir(p), (.188, -.02, .782), (.238, -.01, .888), .046, .014), 1.)
    main = paint(P, T, PAPER, [(lambda p: np.where(p[:, 2] > .70, inner(p), 1.), PINK), (lambda p: np.where((p[:, 2] > .60) & (np.abs(p[:, 0]) > .07), ears(p), 1.), TAN)], 1.1, .10)
    main[-1] = grade(main[-1], lambda p: (hexc("ffd27a"), .55 * np.exp(-((p[:, 2] - .30) / .13) ** 2) * sm(-.35, .3, -p[:, 1]) + .32 * sm(.62, .20, p[:, 2])))     # 中の灯りがすける
    main += ribs(b, c, h, (-.78, -.52, -.26, 0, .26, .52, .78), (.62, -.62, 1.35, -1.35, 2.1, -2.1, 2.75, -2.75), LINE, .0026, .0)
    main += [drum((0, 0, .800), .128, .036, CAP), drum((0, 0, .132), .128, .032, CAP), gem(ringz(.786, .142), TRIM, .7), gem(ringz(.146, .142), TRIM, .7)]
    # 手足としっぽ
    for s in (1, -1):
        y = [b.ray_cast((x * s, -2, z), (0, 1, 0))[0][1] for x, z in ((.215, .345), (.180, .285), (.140, .245))]
        P1, T1 = melt(limb([(.200 * s, y[0] + .110, .385), (.226 * s, y[0] + .022, .345), (.186 * s, y[1] - .006, .285), (.146 * s, y[2] - .020, .238)], [.020, .043, .044, .041]), .0070, 7, 760)
        main += paint(P1, T1, TAN, [], 1.0)
        main += toes((.142 * s, y[2] - .054, .226), .026)
        P1, T1 = melt([orb((.112 * s, -.045, .036), (.062, .080, .038), 12, 18), tube([(.108 * s, -.005, .150), (.110 * s, -.012, .060)], [.048, .050])], .0078, 6, 640)
        main += paint(P1, T1, TAN, [], 1.0) + toes((.112 * s, -.118, .036), .034)
    P, T = melt(limb([(.10, .190, .190), (.235, .270, .150), (.345, .270, .205), (.375, .255, .315), (.345, .250, .400), (.385, .245, .455)], [.034, .066, .098, .090, .054, .014]), .0080, 16, 1900, 14)
    main += paint(P, T, TAN, [(lambda p: .300 + .022 * np.cos(5 * np.arctan2(p[:, 1] - .26, p[:, 0] - .355)) - p[:, 2], IVORY)])
    # 顔: 大きなひとつ目、ぺろっと舌
    q = np.linspace(0, np.pi, 26)
    main += [decal(b, (.052, .372), np.vstack([np.c_[.027 * np.cos(q), -.018 - .040 * np.sin(q) ** .75], [[-.025, .002], [0, .010], [.025, .008]]]) @ A([[.97, .24], [-.24, .97]]), .008, hexc("f4727c"), rings=3), decal(b, (.057, .352), oval(.0026, .015, 14), .011, hexc("cc4a5c"), rings=1),
             brush(b, (0, .375), [(-.100, .034), (-.062, .006), (0, -.006), (.060, .006), (.112, .046)], [.003, .0065, .007, .0065, .003], .012, INK, 41)]
    main.append(decal(b, (-.052, .377), A([(-.013, .004), (0, .002), (.013, .000), (.008, -.018), (.002, -.029), (-.002, -.029), (-.008, -.016)]), .010, hexc("ffffff"), rings=2))      # 牙
    for s in (1, -1):                                                   # 朱のくまどり
        main += [brush(b, (.165 * s, .470), [(-.020 * s, -.008), (.014 * s, -.004), (.052 * s, .022)], [.003, .012, .002], .004, hexc("e2492c"), 21), brush(b, (.150 * s, .432), [(-.018 * s, -.004), (.012 * s, -.004), (.046 * s, .012)], [.003, .010, .002], .004, hexc("e2492c"), 21)]
    main += crest(b, .47, .105)
    z, t = .545, np.linspace(0, 2 * np.pi, 88, endpoint=False)
    vee = lambda g, k=0.: np.c_[g * np.sin(t), np.minimum(g * np.cos(t), .050 + (g - .099) + .52 * np.abs(g * np.sin(t)) + k)]                    # 上まぶたは、きりっとしたV
    eye = [decal(b, (0, z), vee(.115), .005, INK, rings=5), decal(b, (0, z - .002), vee(.099), .009, hexc("fffdf6"), rings=5), decal(b, (0, z - .012), np.c_[.064 * np.sin(t), np.minimum(.066 * np.cos(t), .054 + .52 * np.abs(.064 * np.sin(t)))], .013, hexc("5a1f1a"), rings=3),
           decal(b, (0, z - .012), np.c_[.055 * np.sin(t), np.minimum(.057 * np.cos(t), .050 + .52 * np.abs(.055 * np.sin(t)))], .015, hexc("f58a1c"), rings=3), decal(b, (0, z - .042), oval(.038, .021, 28), .017, hexc("ffd95a"), rings=2),
           decal(b, (0, z - .012), oval(.019, .044, 28), .019, INK, rings=2), decal(b, (-.026, z + .012), oval(.017, .017, 24), .023, hexc("ffffff"), rings=1), decal(b, (.027, z - .034), oval(.008, .008, 16), .023, hexc("ffffff"), rings=1),
           brush(b, (0, z), [(-.128, .122), (-.066, .086), (0, .056), (.066, .086), (.128, .122)], [.003, .015, .017, .015, .003], .012, INK, 49)]
    shut = [brush(b, (0, z - .01), [(-.105, .030), (-.05, -.008), (0, -.026), (.05, -.008), (.105, .030)], [.004, .011, .013, .011, .004], .008, INK, 41)]
    # 青い狐火: 頭のたてがみ、しっぽの先、そばにうかぶ玉
    BLUE = (hexc("2f7fe0"), hexc("55bdff"), hexc("dcf7ff"))
    f = fire((.425, -.06, .470), .205, .058, [(0, 0, 1, .5, .70), (-.62, 0, .66, -.3, .46), (.62, .1, .60, .4, .44)], BLUE, .0068, 900, (.27, .52), 4)
    top = fire((0, .0, .800), .330, .092, [(.05, 0, 1, .75, .76), (-.70, 0, .62, -.50, .50), (.80, .05, .56, .60, .46), (.0, .7, .60, .3, .50)], BLUE, .0075, 1700, (.32, .56), 4)
    tip = fire((.372, .248, .385), .250, .078, [(.05, 0, 1, .6, .74), (-.62, 0, .64, -.4, .48), (.72, .1, .58, .6, .46)], BLUE, .0075, 1300, (.28, .54), 4)
    FINER[0] = False
    return {"chochiko": main, "chochiko@eye": eye, "chochiko@shut": shut, "chochiko@flame": top, "chochiko@flame2": tip, "chochiko@float": f}


# ---- 2段階目
def chochiko2():
    FUR = ORANGE
    FINER[0] = True
    main = []
    # 体と足
    S = [orb((0, .015, .250), (.150, .130, .170), 18, 26)]
    for s in (1, -1):
        S += [tube([(.075 * s, .005, .180), (.100 * s, .000, .100), (.104 * s, -.008, .045)], [.076, .064, .056]), orb((.108 * s, -.040, .036), (.064, .088, .038), 12, 18)]
    P, T = melt(S, .0082, 12, 3000, 16)
    main += paint(P, T, FUR, [(lambda p: p[:, 2] - .088 - .010 * np.cos(9 * np.arctan2(p[:, 1], np.abs(p[:, 0]) - .1)), SOCK), (lambda p: np.where(p[:, 1] < -.01, (p[:, 0] / .098) ** 2 + ((p[:, 2] - .270) / .150) ** 2 - 1, 1.), IVORY)])
    for s in (1, -1):
        main += toes((.108 * s, -.122, .036), .036)
    # 腕: 左手に松明、右手はひろげる
    hand = A([-.345, -.105, .385])
    for q, r, w in (([(-.125, 0, .400), (-.215, -.030, .345), (-.300, -.085, .355), hand], [.052, .054, .052, .052], hand), ([(.125, 0, .400), (.215, -.020, .350), (.300, -.045, .300), (.365, -.060, .262)], [.052, .054, .050, .050], A([.365, -.060, .262]))):
        P, T = melt(limb(q, r), .0076, 7, 1200, 12)
        main += paint(P, T, FUR, [(lambda p, w=w: np.linalg.norm(p - w, axis=1) - .088 - .006 * np.cos(8 * np.arctan2(p[:, 1] - w[1], p[:, 2] - w[2])), SOCK)], 1.0)
    for i in range(3):                                                  # 松明をにぎる指
        main.append(gem(orb(hand + [.004 + .006 * i, -.046, .026 - .026 * i], (.034, .020, .015), 9, 14), SOCK, .7))
    up = nrm(A([-.17, -.02, 1.]))
    main.append(gem(tube([hand - up * .150, hand, hand + up * .215], [.0175, .018, .021], n=8, m=14), hexc("8a5a3c"), 1.0))
    top = hand + up * .222
    main += [gem(orb(top, (.034, .034, .030), 10, 16), hexc("c98f58"), 1.0)] + [gem(tube([top + [.034 * np.cos(a), .034 * np.sin(a), z] for a in np.linspace(0, 2 * np.pi, 20)], [.004, .004], n=18, m=6), hexc("8a5a3c"), 0) for z in (-.010, .008)]
    # 炎の羽織: 赤から、すそは灯りの色へ。風でうしろへひるがえる
    coat = len(main)
    z0, z1 = .445, .100
    lo = [.42, .56, .74]
    P, T = shell([z0, .31, z1], [.158, .212, .315], lo, [2 * np.pi - v for v in lo], .024, .92, (0, .012), 56, 26)
    a = lambda p: np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .012) / .92))
    edge = lambda p: np.interp((z0 - p[:, 2]) / (z0 - z1), [0, .5, 1], lo)
    rad = lambda p: np.hypot(p[:, 0], (p[:, 1] - .012) / .92)
    trim = lambda p: np.minimum((a(p) - edge(p)) * rad(p) - .030, p[:, 2] - z1 - .030)
    lick = lambda k, h: lambda p: p[:, 2] - z1 - k - h * np.abs(np.cos(3.5 * (a(p) - .2))) ** 1.6
    main += paint(P, T, hexc("e8522b"), [(trim, CAP), (lick(.045, .060), FIRE[2]), (lick(.072, .105), hexc("ffab38"))], 1.1, .10)
    lo2 = [.50, .62, .78]
    P, T = shell([.425, .490, .560], [.150, .195, .250], lo2, [2 * np.pi - v for v in lo2], .024, .95, (0, .008), 50, 10)      # 立てえり
    main += paint(P, T, hexc("d9452a"), [(lambda p: np.minimum(.540 - p[:, 2], (np.abs(ang(p)) - np.interp(p[:, 2], [.425, .49, .56], lo2)) * .19 - .022), CAP)], 1.0, .10)
    def wind(p):
        k = np.clip((.44 - p[:, 2]) / .34, 0, 1) ** 1.7
        q = np.arctan2(p[:, 0], -p[:, 1])
        return p + np.c_[-.055 * k + .018 * k * np.sin(4 * q), .100 * k + .020 * k * np.cos(5 * q), .040 * k * np.sin(3 * q + .6)]
    main[coat:] = warp(main[coat:], wind)
    main += [gem(tube([(-.098, -.158, .405), (-.050, -.178, .386), (0, -.184, .380), (.050, -.178, .386), (.098, -.158, .405)], [.0085, .0085, .0085], n=16, m=10), TRIM, .8)] + [gem(orb((.102 * s, -.160, .407), (.022, .018, .022), 12, 16), TRIM, .9) for s in (1, -1)]
    # しっぽ: 先は炎
    P, T = melt(limb([(.02, .120, .200), (.130, .290, .130), (.285, .350, .160), (.375, .335, .285), (.372, .315, .410), (.360, .310, .455)], [.046, .086, .134, .142, .100, .070]), .0085, 16, 2300, 14)
    main += paint(P, T, FUR, [(lambda p: .365 + .024 * np.cos(5 * np.arctan2(p[:, 1] - .32, p[:, 0] - .37)) - p[:, 2], IVORY)])
    tail = fire((.362, .312, .410), .400, .120, [(.1, 0, 1, .60, .76), (-.62, 0, .70, -.45, .52), (.80, .1, .62, .60, .48), (0, -.6, .54, -.3, .46)], faces=2300, waves=4)
    # 提灯の頭: 耳とほほの毛もひとつづき
    c, h = (0, 0, .735), .245
    S = [barrel(c, .310, h, 2.5, .47, .92, bump=(.040, .628, .085, .055))]
    tuft = [((.225, -.075, .665), (.345, -.040, .650), .055, .018), ((.205, -.085, .600), (.310, -.050, .562), .052, .018)]
    for s in (1, -1):
        m = A([s, 1, 1])
        S += ear(s, (.135, .035, .865), (.268, .010, 1.205), .100, .020)
        for a0, b0, ra, rb in tuft:
            S += limb([A(a0) * m, (A(a0) + A(b0)) / 2 * m + [0, 0, .006], A(b0) * m], [ra, (ra + rb) / 2 + .006, rb])
    P, T = melt(S, .0074, 9, 12500, 26)
    b = bv(P, T)
    cream = lambda p: np.where(p[:, 1] < -.03, np.minimum.reduce([((np.abs(p[:, 0]) - .135) / .150) ** 2 + ((p[:, 2] - .575) / .098) ** 2 - 1, (p[:, 0] / .085) ** 2 + ((p[:, 2] - .620) / .062) ** 2 - 1, np.where(np.abs(p[:, 0]) > .22, p[:, 2] - .655, 1.)]), 1.)
    inner = lambda p: np.where((p[:, 1] < .012) & (p[:, 2] > .90), seg(mir(p), (.186, -.02, .965), (.246, -.01, 1.110), .052, .013) * 14, 1.)
    main += paint(P, T, FUR, [(cream, IVORY), (inner, IVORY), (lambda p: np.where(np.abs(p[:, 0]) > .17, 1.125 - p[:, 2] + 5 * (np.abs(p[:, 0]) - .245) ** 2, 1.), SOCK)], 1.1, .12)
    main[-1] = grade(main[-1], lambda p: (hexc("ea4a26"), .95 * sm(.76, .95, p[:, 2]) * sm(.31, .20, np.hypot(p[:, 0], p[:, 1] * .9) + .9 * np.maximum(0, p[:, 2] - .96))))
    main += ribs(b, c, h, (.18, .44, .70), (.42, -.42, 1.0, -1.0), hexc("c8622a"), .0028, 0, .86, .16)
    main += ribs(b, c, h, (-.72, -.46, -.20), (), hexc("c8622a"), .0026, 1.55) + ribs(b, c, h, (), (1.65, -1.65, 2.25, -2.25, 2.85, -2.85), hexc("c8622a"), .0028, 0, .86, -.86)
    main += [drum((0, 0, .985), .118, .034, CAP), gem(ringz(.966, .132), TRIM, .7)]
    # 不敵な顔: つり上がった金の目、朱のくまどり、牙の見える笑み
    for s in (1, -1):
        k = lambda *q: [(x * s, z) for x, z in q]
        main += [brush(b, (.135 * s, .728), k((-.080, -.040), (-.030, .016), (.045, .046), (.120, .078)), [.004, .044, .044, .004], .003, hexc("d4331f"), 33), brush(b, (.105 * s, .826), k((-.044, -.026), (-.008, .000), (.034, .018), (.076, .030)), [.005, .018, .015, .003], .006, hexc("fff0d0"), 29)]
    main += nose(b, .664, .021) + grin(b, .622, .094, .064, .021, .16) + [decal(b, (0, .862), flame_soft(.034), .007, TRIM, rings=2)]
    eye, shut = glare(b, .128, .722, .062, .054, .018, .42, hexc("ffb01e"), hexc("fff07a"))
    main += crest(b, .735, .112)
    # 松明の火と、うかぶ狐火
    torch = fire(top - [0, 0, .010], .400, .092, [(0, 0, 1, .55, .74), (-.65, 0, .70, -.45, .50), (.75, .1, .58, .55, .46), (0, -.6, .52, .2, .44)], faces=2000, waves=4)
    mane = fire((0, .005, .985), .350, .098, [(.05, 0, 1, .70, .76), (-.72, 0, .64, -.55, .52), (.82, .05, .58, .65, .48), (0, .7, .66, .35, .52)], faces=1900, waves=4)
    PALE = (hexc("f7a869"), hexc("ffcf95"), hexc("fff0cc"))
    fl = []
    for x, z in ((.440, .770), (-.415, .110)):
        fl += fire((x, -.02, z), .185, .056, [(0, 0, 1, .30, .66), (.5, 0, .55, .2, .42)], PALE, .0075, 700, (.36, .60), 3) + [swirl((x, -.082, z + .044), .026, hexc("f39a5a"))]
    FINER[0] = False
    got = {"chochiko2": main, "chochiko2@eye": eye, "chochiko2@shut": shut, "chochiko2@flame": mane, "chochiko2@flame2": tail, "chochiko2@flame3": torch, "chochiko2@float": fl}
    return {k: warp(v, lift_legs(.070)) for k, v in got.items()}


# ---- 3段階目
def chochiko3():
    FUR, DEEP = hexc("f58a2c"), hexc("a63a26")
    FINER[0] = True
    main = []
    # 足: ふんばる太もも、朱色のすね
    for s in (1, -1):
        P, T = melt([tube([(.085 * s, .010, .500), (.165 * s, -.020, .390), (.205 * s, -.010, .280), (.215 * s, .030, .170), (.235 * s, .020, .070)], [.104, .124, .100, .072, .064], n=22, m=18), orb((.252 * s, -.050, .048), (.084, .126, .050), 14, 20)], .0085, 9, 2100, 14)
        main += paint(P, T, FUR, [(lambda p: p[:, 2] - .225 - .016 * np.cos(7 * np.arctan2(p[:, 1] - .02, np.abs(p[:, 0]) - .21)), DEEP)])
        main += toes((.256 * s, -.172, .046), .048)
    # 胴と、胸の毛
    P, T = melt([orb((0, .010, .720), (.180, .125, .150), 18, 26), orb((0, .010, .580), (.152, .122, .130), 16, 22), tube([(0, .010, .78), (0, .005, .88), (0, -.005, 1.02)], [.125, .098, .092])], .0085, 12, 2200, 14)
    main += paint(P, T, FUR, [(lambda p: np.where(p[:, 1] < .0, np.abs(p[:, 0]) - .085, 1.), IVORY)])
    fluff = [orb((0, -.075, .850), (.092, .060, .075), 12, 18), orb((0, -.090, .795), (.084, .052, .065), 12, 18)]
    for x, z, l in ((-.052, .775, .060), (.052, .775, .060), (0, .745, .085)):
        fluff += limb([(x * .8, -.105, z + .03), (x, -.132, z - l * .45), (x * .9, -.130, z - l)], [.044, .034, .010])
    P, T = melt(fluff, .0068, 7, 1100, 12)
    main += paint(P, T, hexc("fff4dc"), [], 1.0)
    # 赤い装束: 前をあけた胴着に、金のふちと、背中の火の紋
    z0, z1 = .905, .520
    lo = [.80, .52, .34]
    P, T = shell([z0, .80, .66, z1], [.118, .186, .198, .160], [.80, .62, .46, .34], [2 * np.pi - v for v in (.80, .62, .46, .34)], .024, .74, (0, .010), 56, 26)
    a = lambda p: np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .010) / .74))
    rad = lambda p: np.hypot(p[:, 0], (p[:, 1] - .010) / .74)
    main += paint(P, T, RED, [(lambda p: np.minimum((a(p) - np.interp(p[:, 2], [z1, .66, .80, z0], [.34, .46, .62, .80])) * rad(p) - .030, z0 - p[:, 2] - .020), TRIM)], 1.1, .12)
    vb = bv(P, T)
    main += [decal(vb, (0, .775), flame_soft(.084), .004, TRIM, 1, 4), decal(vb, (0, .768), flame_soft(.056), .008, RED, 1, 3), decal(vb, (0, .762), flame_soft(.032), .012, FIRE[2], 1, 2)]
    chest = lambda p: p * np.c_[1 + .24 * np.exp(-((p[:, 2] - .83) / .13) ** 2), 1 + .10 * np.exp(-((p[:, 2] - .83) / .13) ** 2), np.ones(len(p))]
    main = warp(main, chest)                                            # 広い胸と肩
    # 帯と、草ずり
    P, T = shell([.585, .550, .515], [.166, .176, .172], [0, 0], [2 * np.pi, 2 * np.pi], .030, .78, (0, .010), 48, 9)
    main += paint(P, T, TRIM, [], 1.0)
    main += [gem(tube([(.168 * np.sin(q) * 1.10, .010 - .168 * np.cos(q) * .86, .550 + .004 * np.sin(5 * q)) for q in np.linspace(0, 2 * np.pi, 40)], [.0045, .0045], n=40, m=6, exact=True), hexc("c98a26"), 0)]
    for i in range(6):
        c, w = i * np.pi / 3, .44
        P, T = shell([.545, .440, .330 - (.02 if i == 0 else 0)], [.172, .240, .292], [c - w * .92, c - w], [c + w * .92, c + w], .024, .86, (0, .010), 18, 14)
        lowz = P[:, 2].min()
        off = lambda p, c=c: np.abs(np.arctan2(np.sin(np.arctan2(p[:, 0], -(p[:, 1] - .01) / .86) - c), np.cos(np.arctan2(p[:, 0], -(p[:, 1] - .01) / .86) - c)))
        edge = lambda p, lowz=lowz, off=off: np.minimum((w * .97 - off(p)) * np.hypot(p[:, 0], (p[:, 1] - .01) / .86) - .020, p[:, 2] - lowz - .022)
        main += paint(P, T, RED, [(edge, TRIM)], 1.1, .14)
        for z in (.482, .425, .372):                                    # よろいの段
            r = np.interp(z, [.330, .440, .545], [.292, .240, .172]) + .0135
            t = np.linspace(c - w * .80, c + w * .80, 14)
            main.append(gem(tube(np.c_[r * np.sin(t), .010 - r * np.cos(t) * .86, np.full(14, z)], [.0035, .0045, .0035], n=14, m=6, exact=True), hexc("8e2430"), 0))
    # 腕: 片手は前で、片手は腰でこぶし
    for q, w in (([(-.200, .005, .835), (-.315, -.005, .745), (-.385, -.080, .670), (-.375, -.190, .745)], A([-.375, -.205, .760])), ([(.200, .005, .835), (.325, .020, .755), (.400, .000, .645), (.350, -.110, .590)], A([.345, -.125, .585]))):
        S = [tube(q, [.080, .078, .070, .060], n=20, m=18), orb(w, (.080, .075, .073), 14, 20)]
        P, T = melt(S, .0078, 7, 1700, 14)
        el = A(q[2])
        main += paint(P, T, FUR, [(lambda p, w=w: np.linalg.norm(p - w, axis=1) - .135 - .010 * np.cos(7 * np.arctan2(p[:, 0] - w[0], p[:, 2] - w[2])), DEEP)])
        for i in range(4):
            main.append(gem(orb(w + [(i - 1.5) * .034, -.064, .011 - .004 * abs(i - 1.5)], (.0195, .025, .034), 10, 14), DEEP, .75))
        main.append(gem(limb([w + [-.052 * np.sign(w[0]), -.050, -.034], w + [-.005 * np.sign(w[0]), -.094, -.036]], [.020, .019])[0], DEEP, .7))
    sh = []
    for s in (1, -1):                                                   # 肩よろいを2枚重ね、そのうしろから炎
        for k, (x, z, rx, rz) in enumerate(((.285, .800, .118, .070), (.245, .862, .112, .066))):
            P, T = melt([orb((x * s, .005, z), (rx, .112, rz), 18, 26)], .0080, 4, 900, 12)
            tilt = lambda p, x=x, z=z, s=s: p[:, 2] - z + .55 * (np.abs(p[:, 0]) - x)
            main += paint(P, T, RED, [(lambda p, tilt=tilt, rz=rz: tilt(p) + rz * .10, TRIM)], 1.0, .14)
        sh += fire((.262 * s, .070, .840), .400, .088, [(.35 * s, 0, 1, .80 * s, .72), (1.0 * s, 0, .66, .95 * s, .50), (-.45 * s, .3, .62, -.1 * s, .48)], faces=1400, waves=4)
    sh += fire((-.392, -.150, .700), .290, .080, [(-.4, .4, 1, -.55, .66), (.5, .5, .74, .35, .50), (-1.0, .2, .62, -.6, .46)], faces=1000, waves=4) + fire((.372, -.070, .520), .280, .080, [(.6, .5, 1, .60, .66), (-.3, .6, .66, -.2, .50), (1.1, .2, .60, .7, .46)], faces=1000, waves=4)    # 燃えるこぶし
    body = len(main)
    # 頭: 狐。鼻先が前へ出て、ほほの毛がはねる
    S = [orb((0, .010, 1.125), (.205, .180, .172), 22, 30), orb((0, -.060, 1.050), (.150, .150, .105), 18, 26), orb((0, -.170, 1.040), (.082, .100, .062), 16, 22)]
    tuft = [((.150, -.030, 1.070), (.300, .000, 1.075), .066, .013), ((.140, -.040, 1.015), (.262, -.005, .985), .058, .013), ((.150, -.010, 1.120), (.268, .010, 1.155), .056, .013)]
    for s in (1, -1):
        m = A([s, 1, 1])
        S += ear(s, (.112, .030, 1.215), (.246, .030, 1.535), .082, .014)
        for a0, b0, ra, rb in tuft:
            S += limb([A(a0) * m, (A(a0) + A(b0)) / 2 * m + [0, 0, .005], A(b0) * m], [ra, (ra + rb) / 2 + .004, rb])
    P, T = melt(S, .0070, 9, 9500, 24)
    b = bv(P, T)
    cream = lambda p: np.where(p[:, 1] < .0, np.minimum.reduce([(p[:, 0] / .062) ** 2 + ((p[:, 2] - 1.045) / .040) ** 2 - 1, p[:, 2] - 1.028 - .26 * np.maximum(0, np.abs(p[:, 0]) - .03) + 1.2 * np.maximum(0, .0 - p[:, 0] ** 2)]), 1.)
    inner = lambda p: np.where((p[:, 1] < .012) & (p[:, 2] > 1.25), seg(mir(p), (.152, -.02, 1.305), (.218, -.00, 1.450), .043, .010) * 14, 1.)
    main += paint(P, T, FUR, [(cream, IVORY), (inner, IVORY), (lambda p: np.where(np.abs(p[:, 0]) > .13, 1.455 - p[:, 2] + 5 * (np.abs(p[:, 0]) - .220) ** 2, 1.), DEEP)], 1.1, .13)
    # きりっとした顔: 朱のくまどり、白いまゆ
    for s in (1, -1):
        k = lambda *q: [(x * s, z) for x, z in q]
        main += [brush(b, (.098 * s, 1.128), k((-.056, -.026), (-.020, .012), (.030, .034), (.082, .052)), [.004, .034, .036, .004], .004, hexc("d23a26"), 31),
                 brush(b, (.092 * s, 1.206), k((-.046, -.030), (-.012, .000), (.030, .020), (.062, .034)), [.005, .021, .017, .003], .007, hexc("fff0d0"), 31)]
    main += nose(b, 1.070, .021) + grin(b, 1.026, .080, .056, .015, .10)
    main.append(decal(b, (0, 1.236), flame_soft(.030), .008, TRIM, rings=2))
    eye, shut = glare(b, .096, 1.120, .049, .036, .009, .50, hexc("ffc21e"), hexc("fff58a"))
    # 頭は少し大きく。首もとへ寄せる
    big = lambda q: place(q, A([0, 0, .96]), 1.06, A([0, 0, -.018]))
    main[body:], eye, shut = big(main[body:]), big(eye), big(shut)
    # 炎のたてがみ、炎のしっぽ、うかぶ提灯
    mane = big(fire((0, .045, 1.205), .560, .132, [(.05, .1, 1, .80, .80), (-.62, 0, .72, -.55, .56), (.78, 0, .66, .75, .52), (-.05, -.62, .52, -.45, .52), (.1, .85, .78, .55, .64)], faces=2800, k=(.27, .55), waves=4)
               + fire((0, .150, 1.020), .420, .135, [(-.55, .5, 1, -.75, .66), (.55, .5, .92, .75, .66), (0, .9, .80, .2, .60)], faces=1700, k=(-.6, .50), waves=4))
    # 三本の炎の尾: 腰のうしろから、扇のように広がる。まんなかは低くして、背中の紋を見せる
    P, T = melt([orb((0, .150, .500), (.120, .075, .075), 14, 20)], .0085, 6, 500, 12)
    main += paint(P, T, FUR, [])
    tail = []
    for x, h, w, a, b_, sd in ((.085, .900, .178, .74, .30, 1), (-.085, .900, .178, -.74, .30, -1), (0, .300, .100, .04, .70, 1)):
        o = A([x, .185, .470 - .02 * (x == 0)])
        tail += warp(fire(o, h, w, [(.0, 0, 1, .10 * sd, .82), (.75 * sd, 0, .74, .55 * sd, .56), (-.70 * sd, 0, .70, -.50 * sd, .52), (.1, .6, .58, .3 * sd, .46)], voxel=.0100, faces=2500 if x else 1100, k=(.36, .64), waves=4, stem=.42), lean(o, a, b_))
    fl = []
    for x, z in ((-.560, 1.060), (.560, 1.260)):
        L = [barrel((x, 0, z), .074, .092, 3.4, .40, 1, 44, 40, .0015, 6)]
        P, T = melt(L, .0070, 3, 900, 12)
        lb = bv(P, T)
        got = paint(P, T, hexc("ffb347"), [], 1.0, .08)
        fl += [grade(g, lambda p, z=z: (hexc("fff0a8"), .85 * np.exp(-((p[:, 2] - z) / .045) ** 2))) for g in got]
        fl += ribs(lb, (x, 0, z), .092, (-.55, 0, .55), (.55, -.55, 1.6, -1.6, 2.6, -2.6), hexc("d9782e"), .0022, 0, .9, -.9)
        fl += [drum((x, 0, z + .096), .046, .012, CAP, 1, .35, 24), drum((x, 0, z - .096), .046, .012, CAP, 1, .35, 24)]
        fl += fire((x, 0, z + .125), .125, .034, [(0, 0, 1, .35, .70), (-.55, 0, .60, -.2, .42)], voxel=.0055, faces=520, k=(.28, .55), waves=3, line=.9)
    FINER[0] = False
    got = {"chochiko3": main, "chochiko3@eye": eye, "chochiko3@shut": shut, "chochiko3@flame": mane, "chochiko3@flame2": tail, "chochiko3@aura": sh, "chochiko3@float": fl}
    return {k: warp(v, lift_legs(.080, .06, .32)) for k, v in got.items()}
