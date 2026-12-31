"""対の主: 夏の エンテンカブト(enten) と 冬の トウテンギュウ(touten)。骨組み(bones.py)に合わせて肉をつける。前 -Y、上 +Z
木の人形（puppet）で動きを確かめてから、形と質感を作る"""
import numpy as np

from bones import RIG
from chara_parts import INK, hexc, tri
from chochi_build import brush as front, glare, grade
from geo import A, nrm, path, sm, spline
from kikai_build import disc, put, shide, tassel, twist
from starters_build import bv
from wild_build import lathe, spike
from yo_parts import WHITE, trace
from youkai_kit import FINER, decal, gem, melt, orb, out, oval, paint, soft, shade, tube

GOLD, BRASS, EMBER, HOT, CORE = hexc("f5b52e"), hexc("b0702a"), hexc("e8401a"), hexc("ff8420"), hexc("ffe27a")
LACQ, DARK, WINE = hexc("a81418"), hexc("260b16"), hexc("5c0c1a")


def brush(b, c, pts, w, lift, col, n=33, face=-1):
    """正面(-1)か うしろ(1)の面に沿う筆の線"""
    if face < 0:
        return front(b, c, pts, w, lift, col, n)
    q = path([(x + c[0], 0, z + c[1]) for x, z in pts], n)
    return trace(b, [(x, 2., z) for x, _, z in q], [(0, -1., 0)] * n, w, col, lift, .3)[0]


def J(k, name):
    """骨の関節を、Blenderの向きで（右 X、前 -Y、上 Z）"""
    return [A([p[0], -p[2], p[1]]) for p in RIG[k][name][1:]]


def puppet(k, R, extra=()):
    """骨にそって太さだけをつけた、木の人形。動きの確認に使う"""
    S = []
    for n in RIG[k]:
        r = next((v for p, v in R.items() if n.startswith(p)), None)
        if r:
            S.append(tube(J(k, n), r, n=20, m=18))
            S += [orb(p, (q,) * 3, 10, 14) for p, q in zip(J(k, n), np.interp(np.linspace(0, 1, len(J(k, n))), np.linspace(0, 1, len(r)), r))]
    P, T = melt([*S, *extra], .016, 4, 7000, 10)
    b = bv(P, T)
    return paint(P, T, hexc("d8a868"), [], 1.1, .2), b


def sheet(S, n, m, th):
    """面 S(u, v) を、厚みのある板にする。(点, 三角形)。ふちは丸くうすく"""
    U, V = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, m), indexing="ij")
    P = S(U.ravel(), V.ravel()).reshape(n, m, 3)
    N = nrm(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)))
    k = (th * np.sqrt(np.clip(1 - V ** 8, 0, 1)) * np.sqrt(np.clip(1 - (2 * U - 1) ** 10, 0, 1)))[..., None]
    a, b = P + N * k, P - N * k
    return out(*tri(np.concatenate([a, b[:, ::-1]], 1)))


def art(S, side, lines, lift=.010):
    """面 S にそう、先のほそい線。lines: [((u,v) の並び, 太さの並び, 色)]"""
    R = []
    for q, w, col in lines:
        n = max(5, len(q) * 4)
        t = np.linspace(0, 1, n)
        q = spline(np.linspace(0, 1, len(q)), A(q, float), t) if len(q) > 2 else A(q[0]) + (A(q[1]) - A(q[0])) * t[:, None]
        if q[:, 0].min() < .02 or q[:, 0].max() > .985 or abs(q[:, 1]).max() > .93:
            continue
        P = S(q[:, 0], q[:, 1])
        e = 1e-3
        N = nrm(np.cross(S(q[:, 0] + e, q[:, 1]) - P, S(q[:, 0], q[:, 1] + e) - P)) * side
        D = nrm(np.gradient(P, axis=0))
        B = np.cross(N, D)
        k = np.interp(t, np.linspace(0, 1, len(w)), w)[:, None]
        G = np.stack([P + B * k + N * lift * .6, P + N * lift, P - B * k + N * lift * .6], 1)
        V, T = tri(G, closed=False, cap=False)
        f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        if (f * np.repeat(N, 3, 0)[T[:, 0]]).sum() < 0:
            T = T[:, ::-1]
        R.append((V, T, col, 0, np.repeat(N, 3, 0)))
    return R


def burst(c, r, n, cols, asp, w=.0085, turn=0.):
    """打ち上げ花火: まん中から広がる すじと、先の火のつぶ。asp=面の横幅と長さの比"""
    L = []
    for i in range(n):
        a = 2 * np.pi * i / n + turn
        d = A([np.cos(a), np.sin(a) * asp])
        k = 1 if i % 2 == 0 else .72
        c0 = A(c, float)
        L.append(([c0 + d * r * .16, c0 + d * r * .55 * k, c0 + d * r * .92 * k + A([.012, 0]) * k], [w * .35, w, w * .5], cols[0]))
        L.append(([c0 + d * r * 1.02 * k, c0 + d * r * 1.13 * k], [w * 1.5, w * 1.5], cols[1]))
        L.append(([c0 + d * r * .05, c0 + d * r * .30], [w * .3, w * .8], cols[2]))
    return L


def glowline(b, pts, w, face=-1):
    """熱で光る割れ目: 赤いふちの中に、橙と白い芯"""
    return [brush(b, (0, 0), pts, [w * .3, w, w * .7, w * .2], .0035, EMBER, 15, face), brush(b, (0, 0), pts, [w * .1, w * .62, w * .4, w * .1], .0060, HOT, 15, face), brush(b, (0, 0), pts, [w * .02, w * .26, w * .16, w * .02], .0085, CORE, 15, face)]


def fire(col, z0, z1):
    return lambda p: (col, sm(z0, z1, p[:, 2]))


def blade(a, b, w, th, up, col, cv=.35, n=18, m=14, base=.55, line=1.05, tone=.36):
    """刃のような よろい板: 根もとから張りだし、先へとがる。up の向きに峰が立つ"""
    a, b, up = A(a, float), A(b, float), A(up, float)
    L = np.linalg.norm(b - a)
    ax = (b - a) / L
    up = nrm(up - ax * (up @ ax))
    sd = np.cross(ax, up)
    u = np.linspace(0, 1, n)
    k = np.interp(u, [0, .05, .12, .35, .65, .88, 1], [.04, base * .72, base * .55 + .42, 1., .82, .42, .03])
    t = np.linspace(0, 2 * np.pi, m, endpoint=False)
    c = a + ax * (u * L)[:, None] + up * (np.sin(np.pi * u) * cv * w)[:, None]
    e = lambda v, q: np.sign(v) * np.abs(v) ** q
    g = c[:, None] + up * (k[:, None] * w * e(np.sin(t), 1.35)[None])[..., None] + sd * (k[:, None] * th * e(np.cos(t), 1.1)[None])[..., None]
    return paint(*out(*tri(g)), col, [], line, tone)


def leg(q, r, claw=1.0):
    """よろいの足: うすい刃の板をかさねた もも と すね。関節のすき間が熱く光る"""
    a, b, c, d = map(A, q)
    R = []
    lift = nrm(np.cross(np.cross(nrm(c - b), [0, 0, 1.]), nrm(c - b)))
    for p0, p1, r0 in ((a, b, .60), (b, c, .50), (c, d, .36)):               # しん（暗い肉）
        R.append(gem(out(*tube([p0, (p0 + p1) / 2, p1], [r * r0, r * r0 * .86, r * r0 * .74], n=9, m=14, exact=True)), DARK, 1.0, .3))
    for p, k in ((b, .64), (c, .50)):
        R.append(gem(orb(p, (r * k,) * 3, 12, 18), HOT, .8, .25))
    zz = A([0, 0, 1.])
    dye = lambda p0, p1: lambda p: (DARK, .75 * sm(.35, 1.05, (p - p0) @ (p1 - p0) / ((p1 - p0) @ (p1 - p0))))
    fw = nrm(A([a[0] * .2, 0, 0]) + 1e-9)
    up1 = nrm(np.cross(np.cross(nrm(b - a), zz), nrm(b - a)))
    R += [grade(g, dye(a, b)) for g in blade(a + (b - a) * .02 + up1 * r * .12, b + (b - a) * .20 + up1 * r * .55, r * .98, r * .80, up1, LACQ, .30)]
    R += [grade(g, dye(b, c)) for g in blade(b + lift * r * .42 - (c - b) * .16, c + (c - b) * .06 + lift * r * .34, r * .86, r * .70, lift, LACQ, .42)]
    for t, k in ((.18, 1.), (.46, .9), (.72, .72)):                           # すねの、のこぎり刃
        p = b + (c - b) * t + lift * r * .72
        R += blade(p, p + lift * r * 1.15 * k + (c - b) / np.linalg.norm(c - b) * r * .75 * k, r * .30, r * .16, nrm(c - b), GOLD, .1, 10, 10, .9, .85)
    for p, ax, k in ((b, b - a, .53), (c, c - b, .44)):
        R.append(ringaround(p - nrm(ax) * r * .30, ax, r * k, r * .15, GOLD))
    ax = nrm(d - c)
    R += blade(c + lift * r * .22, d - ax * r * .1 + lift * r * .15, r * .50, r * .44, lift, WINE, .3)
    f = nrm(A([ax[0], ax[1], 0]) + 1e-6)
    sd = np.cross(f, zz)
    for s in (-1, 1):                                                 # 二本の大きな かぎ爪
        o = d + sd * s * r * .16 + zz * r * .12
        R.append(gem(out(*tube([o, o + (f * .75 + sd * s * .42) * r * claw + zz * r * .42, o + (f * 1.55 + sd * s * .62) * r * claw - zz * r * .22], [r * .26, r * .22, .003], n=14, m=12, exact=True)), hexc("e9a03a"), .95, .42))
    return R


def ringaround(c, ax, r, w, col, n=26, m=9, line=.8):
    ax = nrm(ax)
    u = nrm(np.cross(ax, [.3, .2, 1.]))
    v = np.cross(ax, u)
    a, b = np.linspace(0, 2 * np.pi, n + 1), np.linspace(0, 2 * np.pi, m, endpoint=False)
    g = [[A(c) + (u * np.cos(i) + v * np.sin(i)) * (r + w * np.cos(j)) + ax * w * 1.1 * np.sin(j) for j in b] for i in a]
    return gem(out(*tri(g, cap=False)), col, line, .4)


def enten(k_=1.):
    FINER[0] = True
    main = []
    # 腹: 重なる節。すき間から熱がもれる
    Q = path(J("enten", "ab"), 40)
    main.append(gem(out(*tube(Q[::6], [.20, .235, .23, .185, .12, .07, .03], n=22, m=26, exact=True)), HOT, .4, .15))
    for i, (t, r) in enumerate(((.07, .262), (.23, .285), (.39, .276), (.55, .246), (.70, .205), (.84, .158), (.96, .105))):
        c = Q[int(t * 39)]
        d = nrm(Q[min(39, int(t * 39) + 2)] - Q[max(0, int(t * 39) - 2)])
        P, T = out(*tube([c - d * .050, c - d * .034, c, c + d * .034, c + d * .046], [r * .80, r * .92, r * .98, r * 1.05, r * .93], n=12, m=36, exact=True))
        main += [grade(g, fire(LACQ, c[2], c[2] + r * 1.1)) for g in paint(P, T, WINE, [(lambda p: .024 - (p - c) @ d, GOLD)], 1.0, .34)]
        u = nrm(np.cross(np.cross(d, [0, 0, 1.]), d))
        if i < 6:
            for x in (-.42, 0, .42):                                  # 背のとげ
                e = nrm(u + A([x * 1.5, 0, 0]))
                main += blade(c + e * r * .92, c + e * r * (1.42 if x == 0 else 1.28) + d * r * .52, r * .20, r * .11, d, HOT if x == 0 else GOLD, .1, 10, 10, .95, .85)
    # 胸: 黒い体に、熱の割れ目
    P, T = melt([orb((0, .16, .70), (.25, .22, .22), 20, 28), orb((0, .02, .94), (.31, .27, .27), 22, 32), orb((0, -.10, 1.16), (.33, .26, .24), 22, 32), orb((0, -.24, 1.20), (.21, .18, .17), 16, 24)], .0120, 8, 3600, 14)
    b = bv(P, T)
    main += [grade(g, fire(WINE, .7, 1.25)) for g in paint(P, T, DARK, [], 1.1, .28)]
    for k, (z, w, h) in enumerate(((1.075, .175, .066), (.955, .165, .062), (.845, .135, .054), (.750, .108, .048), (.660, .082, .042), (.580, .052, .034))):         # 腹がわの よろい板
        o = np.c_[w * np.sign(np.sin(t := np.linspace(0, 2 * np.pi, 56, endpoint=False))) * np.abs(np.sin(t)) ** .7, h * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .7]
        main += [(*decal(b, (0, z), o * 1.10, .012, GOLD, rings=2)[:3], .8), decal(b, (0, z), o * [.97, .90], .019, hexc("f6d9a0"), rings=4), decal(b, (0, z - h * .30), o * [.90, .52], .021, hexc("e3ab62"), rings=2)]
    for s in (1, -1):
        for q, w in (([(.200, 1.05), (.235, .98), (.215, .92), (.250, .84)], .017), ([(.185, .86), (.215, .80), (.190, .74)], .014), ([(.265, 1.12), (.290, 1.05), (.275, 1.0)], .013)):
            main += glowline(b, [(x * s, z) for x, z in q], w)
    # 前胸: 兜の鉢のような、大きなよろい
    P, T = melt([orb((0, .015, 1.330), (.430, .310, .245), 28, 40), orb((0, -.150, 1.330), (.360, .215, .190), 24, 34), *[orb((.330 * s, -.02, 1.255), (.150, .220, .150), 16, 24) for s in (1, -1)]], .0115, 9, 4200, 16)
    b2 = bv(P, T)
    if k_ > 1:                                                         # きわみの姿は、割れ目がさらに走る
        for s in (1, -1):
            for q, w in (([(.02, 1.45), (.10, 1.42), (.09, 1.36), (.16, 1.31)], .020), ([(.235, 1.385), (.30, 1.35), (.28, 1.29), (.35, 1.25)], .022), ([(.13, 1.29), (.21, 1.27), (.24, 1.22)], .016), ([(.02, 1.38), (.05, 1.32), (.02, 1.26)], .016)):
                main += glowline(b2, [(x * s, z) for x, z in q], w) + glowline(b2, [(x * s, z) for x, z in q], w, 1)
    rim = lambda p: 1.205 + .10 * np.abs(p[:, 0]) - .06 * p[:, 1] - p[:, 2]
    main += [grade(grade(g, fire(hexc("cc2420"), 1.40, 1.62)), lambda p: (WINE, .55 * sm(1.30, 1.19, p[:, 2]))) for g in paint(P, T, LACQ, [], 1.2, .34)]
    for s in (1, -1):                                                 # 日の光のように走る、熱の割れ目
        for q, w in (([(.085, 1.530), (.150, 1.480), (.170, 1.420), (.235, 1.385)], .017), ([(.045, 1.475), (.075, 1.430), (.060, 1.395)], .012), ([(.215, 1.500), (.265, 1.455), (.330, 1.440), (.365, 1.385)], .015), ([(.170, 1.420), (.150, 1.365), (.185, 1.325)], .011)):
            main += glowline(b2, [(x * s, z) for x, z in q], w)
        for q, w in (([(.080, 1.520), (.140, 1.450), (.120, 1.380), (.190, 1.300)], .017), ([(.215, 1.480), (.255, 1.400), (.330, 1.350)], .015), ([(.120, 1.380), (.050, 1.330), (.060, 1.270)], .012)):
            main += glowline(b2, [(x * s, z) for x, z in q], w, 1)
        for x, z0, z1 in ((.0, 1.50, 1.24), (.13, 1.50, 1.24), (.255, 1.46, 1.25)):
            main.append(brush(b2, (0, 0), [(x * s * .9, z0), (x * s * 1.18, (z0 + z1) / 2), (x * s * 1.22, z1)], [.004, .013, .005], .009, GOLD, 21, 1))
        for k, (f, l, w) in enumerate(((1.05, .22, .062), (1.50, .30, .078), (1.95, .36, .090), (2.36, .34, .084), (2.80, .28, .070))):       # ふちから張りだす、日輪の刃
            e = A([np.sin(f) * s, -np.cos(f), 0])
            h = b2.ray_cast(tuple(A([0, 0, 1.262]) + e * 2), tuple(-e))[0]
            o = A(h) - e * .05
            tp = o + e * (l + .05) + A([0, 0, .16 + .05 * k])
            main += [grade(g, lambda p: (CORE, .9 * sm(.45, 1., (p - o) @ (tp - o) / ((tp - o) @ (tp - o))))) for g in blade(o, tp, w, .042, A([0, 0, 1.]), EMBER, .5, 16, 12, .9, 1.05, .3)]
    # 前胸のふち: 金の帯
    a = np.linspace(-2.35, 2.35, 70)
    g = []
    for t in a:
        d = A([np.sin(t), -np.cos(t)])
        h = b2.ray_cast((0 + d[0] * 2, .0 + d[1] * 2, 1.232 + .035 * np.cos(t)), (-d[0], -d[1], 0))[0]
        g.append(A(h) if h is not None else A([d[0] * .4, d[1] * .3, 1.232]))
    main.append(gem(out(*tube(A(g)[::3], [.021, .021], n=70, m=10, exact=True)), GOLD, .9, .4))
    # 胸の小さい角（上）
    for q, r in (([(0, -.05, 1.52), (0, -.13, 1.70), (0, -.30, 1.83)], [.105, .072, .040]), ([(0, -.28, 1.815), (.05, -.37, 1.875), (.125, -.44, 1.885)], [.040, .032, .003]), ([(0, -.28, 1.815), (-.05, -.37, 1.875), (-.125, -.44, 1.885)], [.040, .032, .003])):
        main += [grade(g, fire(HOT, 1.66, 1.88)) for g in paint(*out(*tube(q, r, n=20, m=20, exact=True)), LACQ, [], 1.1, .32)]
    body, main = main, []
    # 頭: 黒い顔、つりあがった目、金の眉庇
    c = A([0, -.40, 1.205])
    S = [orb(c, (.205, .185, .165), 26, 36), orb(c + [0, -.075, -.055], (.150, .130, .105), 18, 26), orb(c + [0, .08, .02], (.22, .16, .17), 18, 26)]
    P, T = melt(S, .0085, 7, 4200, 14)
    b3 = bv(P, T)
    main += [grade(g, fire(WINE, 1.18, 1.36)) for g in paint(P, T, hexc("2c0f1c"), [(lambda p: p[:, 2] - (1.120 + .42 * np.abs(p[:, 0]) + .3 * np.maximum(0, p[:, 1] + .50)), LACQ)], 1.15, .30)]
    eye, shut = glare(b3, .094, 1.222, .064, .040, .010, .50, hexc("ff9a14"), hexc("fff3a0"))
    main += glowline(b3, [(-.088, 1.098), (-.045, 1.078), (0, 1.088), (.045, 1.078), (.088, 1.098)], .013)
    for x in (-.060, -.030, 0, .030, .060):                          # 面頬の歯
        main.append(brush(b3, (0, 0), [(x, 1.104), (x * 1.02, 1.072)], [.003, .0035, .001], .011, hexc("2c0f1c"), 9))
    main.append(brush(b3, (0, 0), [(-.175, 1.215), (-.10, 1.166), (0, 1.128), (.10, 1.166), (.175, 1.215)], [.003, .0075, .010, .0075, .003], .009, GOLD, 41))
    main += blade((0, -.585, 1.110), (0, -.612, 1.300), .016, .020, (0, -1, .1), GOLD, .5, 14, 12, .9, .9)      # 鼻すじ
    for s in (1, -1):                                                 # 目の下の くま取り
        main += blade((.012 * s, -.600, 1.232), (.232 * s, -.478, 1.352), .024, .034, (0, -.5, .85), LACQ, .5, 16, 14, .9, 1.05)      # よろいの眉
        main += [brush(b3, (0, 0), [(.055 * s, 1.180), (.105 * s, 1.178), (.165 * s, 1.222)], [.002, .007, .002], .006, HOT, 21)]
        P, T = out(*tube([(.02 * s, -.555, 1.318), (.11 * s, -.560, 1.318), (.215 * s, -.480, 1.350), (.270 * s, -.350, 1.410)], [.020, .036, .040, .006], n=24, m=16, flat=.55, out=(0, -.6, .8), exact=True))   # 眉庇
        main.append(gem((P, T), GOLD, 1.05, .42))
        # 触角: 金の扇（吹き返し）
        r0 = A([.195 * s, -.42, 1.235])
        for k in range(4):
            f = -.25 + .36 * k
            tip = r0 + A([.225 * s * np.cos(f), -.05 + .015 * k, .205 * np.sin(f) + .03])
            main.append(gem(out(*tube([r0, r0 + (tip - r0) * .4 + [0, -.022, .010], r0 + (tip - r0) * .8 + [0, -.014, .006], tip + (tip - r0) * .10], [.012, .027, .035, .005], n=16, m=12, flat=.42, exact=True)), (hexc("ffd766"), GOLD, hexc("f0a02c"), hexc("e07e22"))[k], .85, .35))
        main += [gem(out(*tube([(.050 * s, -.50, 1.090), (.105 * s, -.575, 1.045), (.075 * s, -.640, 1.005)], [.032, .030, .003], n=14, m=14, exact=True)), hexc("f6e3b4"), .95, .22)]     # 大あご
    P, T = melt([orb((0, -.455, 1.055), (.098, .095, .048), 14, 22)], .0070, 4, 900, 10)      # 下あご
    main += paint(P, T, WINE, [], 1.0, .3)
    main.append(gem(orb((0, -.500, 1.083), (.070, .055, .022), 12, 18), HOT, .3, .1))
    # 大角: 根もとから太く、先が二又、さらに二又。先へいくほど熱い
    hot = lambda p: (HOT, sm(1.62, 2.02, p[:, 2]))
    H = [([(0, -.42, 1.30), (0, -.535, 1.48), (0, -.640, 1.72), (0, -.725, 1.93)], [.128, .100, .080, .080])]
    for s in (1, -1):
        H += [([(0, -.70, 1.90), (.095 * s, -.765, 2.015), (.215 * s, -.820, 2.085), (.345 * s, -.850, 2.065)], [.076, .070, .054, .004]), ([(.105 * s, -.765, 2.020), (.165 * s, -.790, 2.150), (.130 * s, -.800, 2.320)], [.062, .046, .003])]
    P, T = melt([tube(q, r, n=26, m=22, exact=True) for q, r in H], .0080, 5, 3600, 12)
    main += [grade(grade(g, hot), lambda p: (CORE, .9 * sm(2.03, 2.22, p[:, 2] + .45 * np.maximum(0, np.abs(p[:, 0]) - .15)))) for g in paint(P, T, LACQ, [], 1.15, .30)]
    b4 = bv(P, T)
    for s in (1, -1):
        for a, bb, r, up in (((.170 * s, -.798, 2.065), (.450 * s, -.868, 2.085), .056, 0), ((.140 * s, -.780, 2.075), (.112 * s, -.820, 2.440), .055, 1)):
            pt = out(*tube([a, (A(a) * 2 + A(bb)) / 3 + [.020 * s * up, 0, -.014 * (1 - up)], (A(a) + A(bb) * 2) / 3 + [.026 * s * up, 0, -.016 * (1 - up)], bb], [r, r * .98, r * .62, .003], n=20, m=20, exact=True))
            main += [grade(grade(g, lambda p: (CORE, sm(.10, .60, (p - A(a)) @ (A(bb) - A(a)) / ((A(bb) - A(a)) @ (A(bb) - A(a)))))), lambda p: (hexc("fff6d0"), sm(.55, 1., (p - A(a)) @ (A(bb) - A(a)) / ((A(bb) - A(a)) @ (A(bb) - A(a)))))) for g in paint(*pt, HOT, [], 1.1, .26)]
    main += glowline(b4, [(.0, 1.90), (.022, 1.83), (-.018, 1.77), (.020, 1.70)], .017) + glowline(b4, [(-.045, 1.86), (-.030, 1.80), (-.052, 1.74)], .011)
    for s in (1, -1):
        main += glowline(b4, [(.045 * s, 1.955), (.110 * s, 2.010), (.190 * s, 2.055), (.265 * s, 2.062)], .015)
        for z, y, x, k in ((1.700, -.625, .078, .8), (1.785, -.655, .074, 1.), (1.870, -.690, .072, 1.15)):                      # 角の横に、返しの刃
            main += blade((x * s * .7, y, z), ((x + .105 * k) * s, y - .02, z + .085 * k), .034 * k, .020 * k, (0, 0, 1), HOT, .2, 12, 12, .95, .95)
    for z, y, r in ((1.60, -.592, .098), (1.66, -.617, .094)):
        main.append(ringaround((0, y, z), (0, -.40, 1), r, .012, GOLD))
    # しめなわと紙垂
    a = np.linspace(0, 2 * np.pi, 40)
    main += twist([A([.148 * np.sin(t), -.462 - .135 * np.cos(t), 1.395 - .045 * np.cos(t)]) for t in a], .030, hexc("f3d58c"), 100, 11, .9)
    # 風鈴: 冬の主からもらった、青いガラス（右の角の先）
    f = A([.425, -.862, 2.03])
    main += [gem(out(*tube([f + [0, 0, .03], f + [0, 0, -.12]], [.0055, .0055], n=6, m=8, exact=True)), hexc("f6e6c4"), .5), gem(out(*lathe([(.004, .0), (.045, -.012), (.072, -.050), (.074, -.090), (.062, -.118), (.052, -.112), (.004, -.03)], f + [0, 0, -.115], 30, 1., 16)), hexc("8fdcf8"), .9, .30),
             gem(orb(f + [.030, -.058, -.165], (.018, .008, .014), 8, 12), hexc("ff5a4a"), 0, .1), gem(orb(f + [-.022, -.062, -.185], (.020, .008, .012), 8, 12), WHITE, 0, .05), gem(out(*tube([f + [0, 0, -.20], f + [0, 0, -.27]], [.004, .004], n=5, m=8, exact=True)), hexc("f6e6c4"), .4)]
    P, T = out(*tri([[f + [x, y, z] for x, y in ((-.028, -.004), (.028, -.004), (.028, .004), (-.028, .004))] for z in (-.26, -.32, -.40)]))
    main.append(gem((P, T), hexc("fff6e2"), .7, .05))
    grow = lambda G: [((g[0] - HO) * 1.22 + HO + A([0, -.045, -.015]), *g[1:]) for g in G]          # 頭は、体に負けない大きさに
    HO = A([0, -.30, 1.24])
    main, eye, shut = body + grow(main), grow(eye), grow(shut)
    # うで（前足）と、ふんばる4本足
    for d in "LR":
        s = 1 if d == "L" else -1
        q = J("enten", "arm" + d)
        main += leg(q, .126, 1.45)
        main += leg(J("enten", f"c{d}0"), .136, 1.1)
        main += leg(J("enten", f"c{d}1"), .142, 1.1)
        for k in range(3):                                          # 肩当て: かさなる三枚。先は熱く光る
            o = A(q[0]) + A([(.015 + .070 * k) * s, .02, .105 - .055 * k])
            tp = o + A([(.30 - .02 * k) * s, -.10 - .02 * k, .055 - .10 * k])
            main += [grade(g, lambda p: (HOT, .95 * sm(.45, 1., (p - o) @ (tp - o) / ((tp - o) @ (tp - o))))) for g in blade(o, tp, .125 - .015 * k, .038, (0, -1, .35), LACQ, .35, 16, 14, .9, 1.05, .34)]
        # よろい羽: ひらいた大きな板。花火の絵
        o, e = A([.150 * s, .130, 1.235]), A([1.10 * s, .330, 2.020])
        ax, L = nrm(e - o), np.linalg.norm(e - o)
        up = nrm(A([-.4 * s, -.22, .92]) - ax * (A([-.4 * s, -.22, .92]) @ ax))
        nn = np.cross(ax, up)
        nn = nn if nn[1] < 0 else -nn                                 # 絵のある面が、前を向く

        def F(u, v, o=o, ax=ax, up=up, nn=nn, L=L):
            w = np.interp(u, np.linspace(0, 1, 11), [.085, .185, .245, .282, .300, .304, .294, .268, .222, .150, .020])
            m = .055 * np.sin(np.pi * u) - .03 * u
            return o + ax * (u * L)[:, None] + up * (v * w + m)[:, None] + nn * (.115 * (1 - v ** 2) * np.sin(np.pi * np.clip(u * .94 + .05, 0, 1)) + .10 * np.sin(np.pi * u))[:, None]
        P, T = sheet(F, 34, 26, .016)
        cn = (P - o) @ ax / L
        main += [grade(grade(g, lambda p: (hexc("e0342a"), .8 * sm(.55, .05, (p - o) @ ax / L))), lambda p: (hexc("4a0e2a"), .85 * sm(.45, 1.0, (p - o) @ ax / L))) for g in paint(P, T, WINE, [], 1.3, .26)]
        fx = 1e-3
        n0 = np.cross(F(A([.5 + fx]), A([0.])) - F(A([.5]), A([0.])), F(A([.5]), A([fx])) - F(A([.5]), A([0.])))[0]
        sd = 1 if n0 @ nn > 0 else -1
        up_ = burst((.46, -.02), .235, 20, (GOLD, hexc("fff0b0"), hexc("ff7a2a")), 3.1, .0095) + burst((.755, .26), .130, 14, (hexc("7fe0f0"), WHITE, hexc("d8fbff")), 3.4, .0072, .2) + burst((.215, .26), .105, 12, (hexc("ff9ab8"), hexc("ffe2ea"), WHITE), 4.4, .0066, .1) + burst((.72, -.45), .090, 12, (HOT, CORE, CORE), 3.4, .0062, .3)
        main += art(F, sd, up_, .024)
        edge = [([(u, .90 * k) for u in np.linspace(.04, .955, 9)], [.010, .013, .010], GOLD) for k in (1, -1)]
        main += art(F, sd, edge, .022) + art(F, -sd, [([(u, v) for u in (.10, .4, .7, .93)], [.004, .016, .005], HOT) for v in (-.45, 0, .45)], .022)
        main.append(gem(orb(o + [.02 * s, -.02, -.01], (.075, .070, .075), 14, 20), HOT, .9, .25))
        main.append(ringaround(o + ax * .06, ax, .078, .016, GOLD))
    # 熱の うす羽: すける膜は使わず、炎の色のうつり変わりと すじで見せる
    wings = []
    for s in (1, -1):
        W = []
        for k, (e, w, y) in enumerate((((1.40 * s * k_, .42, 1.22 + .08 * k_), .185 * k_, .235), ((1.22 * s * k_, .50, .900), .160 * k_, .265), ((.92 * s * k_, .56, .560), .130 * k_, .29))):
            o, e = A([.12 * s, y, 1.10 - .06 * k]), A(e)
            ax, L = nrm(e - o), np.linalg.norm(e - o)
            up = nrm(np.cross(ax, [0, 1., 0])) * -s
            F = lambda u, v, o=o, ax=ax, up=up, L=L, w=w: o + ax * (u * L)[:, None] + up * (v * w * np.interp(u, np.linspace(0, 1, 9), [.16, .46, .72, .90, 1., .98, .84, .55, .05]) + .06 * np.sin(np.pi * u) * L)[:, None] + A([0, 1., 0]) * (-.03 * np.sin(np.pi * u) * (1 - v ** 2))[:, None]
            P, T = sheet(F, 26, 14, .006)
            W += [grade(grade(g, lambda p: (HOT, sm(.15, .60, (p - o) @ ax / L))), lambda p: (CORE, .95 * sm(.55, .98, (p - o) @ ax / L))) for g in paint(P, T, EMBER, [], .9, .10)]
            for sd in (1, -1):
                W += art(F, sd, [([(.05, 0), (.45, v * .55), (.90, v)], [.0095, .0065, .002], hexc("fff0b8")) for v in (-.72, -.36, 0., .36, .72)] + [([(u, -.8), (u + .03, 0), (u, .8)], [.002, .0042, .002], hexc("ffd46a")) for u in (.30, .48, .66)], .0095)
        wings.append(W)
    return {"enten": main, "enten@eye": eye, "enten@shut": shut, "enten@wingL": wings[0], "enten@wingR": wings[1]}


ICE, FROST, SNOW, NAVY, MID = hexc("7fd0f4"), hexc("d6f4ff"), hexc("f4faff"), hexc("16234e"), hexc("3d63a8")
AGED, LAMP = hexc("c9a24a"), hexc("ffb13a")


def lock(a, b, r, col, tip, bend=(0, 0, 0), flat=.55, out_=(0, -1, 0), n=11, m=10, line=.75):
    """毛のたば: ふっくら始まり、すっと細くとがる"""
    a, b = A(a, float), A(b, float)
    g = gem(out(*tube([a, a + (b - a) * .35 + A(bend) * .8, a + (b - a) * .7 + A(bend), b], [r * .10, r * .98, r * .76, .003], n=n, m=m, flat=flat, out=out_, exact=True)), col, line, .24)
    return grade(g, lambda p: (tip, sm(.25, 1., (p - a) @ (b - a) / ((b - a) @ (b - a)))))


def coat(b, axis, rows, skip=None, seed=3):
    """毛なみ: 体の軸から外へ光を当て、面にそって重ねていく。rows: [(奥ゆき y, 角度の並び, 長さ, 太さ, もと色(高さ), 先の色, 浮き)]。角度 0=上"""
    rnd = np.random.default_rng(seed)
    R = []

    def hit(y, a):
        o = A([0, y, axis])
        d = A([np.sin(a), 0, np.cos(a)])
        h = b.ray_cast(tuple(o + d * 2), tuple(-d))
        return (A(h[0]), nrm(A(h[1]))) if h[0] is not None else (None, None)
    for y, an, l, r, col, tip, up in rows:
        for a in an:
            a = a + rnd.uniform(-.05, .05)
            for s in ((1, -1) if a > .06 else (1,)):
                h, n = hit(y, a * s)
                if h is None or (skip and skip(h)):
                    continue
                k = l * rnd.uniform(.85, 1.2)
                f = nrm(A([.55 * np.sign(h[0]) * np.cos(a), .42 + rnd.uniform(-.12, .16), -np.sin(a) - .25]))      # 流れ: 下へ、すこし後ろへ
                f = nrm(f - n * (f @ n))
                e, m = h + f * k, h + f * k * .5
                q = [h - f * .03 + n * -.012, m + n * (r * .42 + up * .5), e + n * (r * .20 + up)]
                g = gem(out(*tube([q[0], (q[0] + q[1]) / 2 + n * r * .30, q[1], q[2]], [r * .55, r, r * .72, .003], n=9, m=8, flat=.42, out=n, exact=True)), col(h[2]), .55, .22)
                R.append(grade(g, lambda p: (tip(h[2]), .95 * sm(.40, 1., (p - h) @ f / k))))
    return R


def crystal(a, b, r, m=6, turn=0., col=ICE, neck=.80):
    """氷の柱: 面のある結晶。先は斜めにとがる"""
    a, b = A(a, float), A(b, float)
    ax = nrm(b - a)
    u = nrm(np.cross(ax, [.21, .35, 1.]))
    v = np.cross(ax, u)
    t = np.linspace(0, 2 * np.pi, m, endpoint=False) + turn
    L = b - a
    g = [[a + L * k + (u * np.cos(i) * w + v * np.sin(i) * w * .8) * r for i in t] for k, w in ((0, .62), (.10, .82), (neck * .9, 1.), (neck, .94), (1., .02))]
    P, T = out(*tri(g))
    P2 = P[T].reshape(-1, 3)                                         # 面ごとに光る、かどの立った氷
    T2 = np.arange(len(P2)).reshape(-1, 3)
    n = nrm(np.cross(P2[T2[:, 1]] - P2[T2[:, 0]], P2[T2[:, 2]] - P2[T2[:, 0]]))
    N = np.repeat(n, 3, 0) * .55 + nrm(P2 - a - ((P2 - a) @ ax)[:, None] * ax) * .45
    k = np.repeat(np.clip(.5 + .5 * n @ nrm(A([-.4, -.5, .75])), 0, 1), 3)[:, None]
    C = A(col) * (.62 + .30 * k) + A(FROST) * .34 * k
    f = sm(.45, 1., (P2 - a) @ L / (L @ L))[:, None]
    C = np.clip(C * (1 - .55 * f) + A(SNOW) * .55 * f, 0, 1)
    return P2, T2, C, .85, nrm(N)


def touten():
    FINER[0] = True
    main = []
    rnd = np.random.default_rng(7)
    # 体: 高い肩から、うしろへ下がる。青い夜の毛
    S = [orb((0, -.26, 1.00), (.42, .40, .40), 26, 36), orb((0, .10, .96), (.40, .42, .36), 24, 34), orb((0, .48, .88), (.36, .34, .33), 24, 32), orb((0, -.52, .92), (.30, .26, .28), 20, 28), orb((0, -.24, 1.16), (.30, .28, .24), 18, 26)]
    P, T = melt(S, .0140, 9, 4200, 14)
    b = bv(P, T)
    b_ = bv(*melt([*S, *[orb(J("touten", n)[0], (.215, .235, .235), 16, 22) for n in ("fL", "fR", "bL", "bR")]], .0200, 6, 3000, 8))
    main += [grade(grade(g, lambda p: (MID, .75 * sm(.95, 1.45, p[:, 2]))), lambda p: (FROST, .9 * sm(1.22, 1.50, p[:, 2]))) for g in paint(P, T, NAVY, [], 1.15, .30)]
    # 足: ふとい柱。ひづめは氷
    for n in ("fL", "fR", "bL", "bR"):
        s = 1 if n[1] == "L" else -1
        q = J("touten", n)
        w = (.185, .125, .098, .112) if n[0] == "f" else (.205, .130, .096, .110)
        P, T = melt([tube(q, w, n=24, m=20, exact=True), orb(q[0], (w[0] * 1.02, w[0] * 1.18, w[0] * 1.1), 14, 20), orb(q[1], (w[1] * 1.05,) * 3, 14, 20)], .0100, 6, 1500, 12)
        main += [grade(g, lambda p: (MID, .55 * sm(.35, .8, p[:, 2]))) for g in paint(P, T, NAVY, [], 1.05, .30)]
        f = q[-1]
        for d in (-1, 1):                                              # 二つにわれた、氷のひづめ
            P, T = out(*tube([f + [d * .042, .035, .085], f + [d * .052, -.015, .045], f + [d * .060, -.115, -.030]], [.052, .078, .062], n=12, m=16, flat=.95, out=(0, -.3, 1), exact=True))
            P = np.c_[P[:, :2], np.maximum(P[:, 2], .004)]
            main += [grade(g, lambda p: (SNOW, sm(.10, .0, p[:, 2]))) for g in paint(P, T, ICE, [], 1.0, .30)]
        for k in range(9):                                             # 足首の毛
            t = 2 * np.pi * k / 9 + .2
            e = A([np.sin(t), -np.cos(t), 0])
            main.append(lock(f + e * .070 + [0, .02, .165], f + e * .150 + [0, .02, .035], .040, MID, SNOW, e * .025, .6, e))
        for k, (z, l) in enumerate(((.58, .20), (.46, .17))):         # ひじ・ひざの毛
            c = q[1] + [0, 0, z - .46]
            for t in (-.9, 0, .9) if n[0] == "b" else (2.2, 3.14, 4.05):
                e = A([np.sin(t) * 1., -np.cos(t) * (-1 if n[0] == "b" else 1), 0])
                main.append(lock(c + e * .085, c + e * (.10 + l * .55) + [0, 0, -l * .7], .042, NAVY, ICE, e * .02, .6, e))
        main.append(ringaround(q[2] + (q[1] - q[2]) * .30, q[2] - q[1], w[2] * 1.10, .017, AGED))
    # 首と、胸のたてがみ
    P, T = melt([orb((0, -.52, .96), (.29, .27, .29), 20, 28), orb((0, -.66, .92), (.23, .20, .23), 18, 26)], .0110, 7, 1500, 12)
    main += [grade(g, lambda p: (MID, .8 * sm(.9, 1.2, p[:, 2]))) for g in paint(P, T, NAVY, [], 1.0, .30)]
    # 毛なみ: 夜の青から、先は霜の色。下の段ほど長く、すそは地面ちかくまで流れる
    mix = lambda c0, c1, z0, z1: lambda z: c0 + (c1 - c0) * float(sm(z0, z1, z))
    base, tips = mix(NAVY, MID, .80, 1.30), mix(hexc("5b9bd8"), FROST, .80, 1.20)
    ks = [(y, np.linspace(.0, 1.62, 9)[(i % 2):] - (.09 if i % 2 else 0), .27, .062, base, tips, .012) for i, y in enumerate(np.linspace(.74, -.44, 12))]
    main += coat(b_, .92, ks, lambda h: h[2] > 1.12 and h[1] > -.04 and abs(h[0]) < .30)
    for s in (1, -1):
        for row, (z0, l, r, n) in enumerate(((.80, .54, .062, 12), (.68, .50, .058, 11))):
            for k in range(n):
                y = -.50 + (k + row * .5) * .102
                h = b_.ray_cast((2. * s, y, z0), (-s, 0, 0))[0]
                if h is None:
                    continue
                h = A(h)
                l2 = l * (1 + .16 * np.sin(k * 2.3 + row * 2))
                e = A([h[0] * 1.02 + (.030 + .045 * (1 - row)) * s, y + .07 + .03 * np.sin(k * 1.7), max(.13, z0 - l2)])
                main.append(lock(h + A([-.012 * s, -.01, .05]), e, r, NAVY, ICE, (.046 * s, -.01, 0), .46, (s, 0, 0), 10, 9, .6))
                if row == 1 and k % 2 == 0:
                    main.append(crystal(e + [0, 0, .09], e + [0, 0, -.06], .020, 6, k, ICE, .35))
    for r_, (z0, l) in enumerate(((.82, .34), (.94, .30), (1.05, .28))):   # 腰まわりの毛: うしろへ放射に流れる
        for k in range(13):
            x = (k - 6 + .5 * (r_ % 2)) * .052
            h = b_.ray_cast((x, 2., z0 - 1.2 * x * x), (0, -1, 0))[0]
            if h is not None:
                h = A(h)
                main.append(lock(h + [0, -.02, .05], h + [x * .35, .055 + .02 * r_, -l * (1 + .15 * (k % 2))], .056, (NAVY, hexc("27427c"), MID)[r_], (ICE, FROST, FROST)[r_], (0, .035, 0), .5, (0, 1, 0), 9, 8, .55))
    for k in range(9):                                                  # お尻の毛
        x = (k - 4) * .085
        main.append(lock((x, .70 - abs(x) * .35, .92 - .1 * abs(x)), (x * 1.25, .82 - abs(x) * .35, .36 + .05 * (k % 2)), .064, NAVY, ICE, (0, .055, 0), .5, (0, 1, 0), 10, 9, .6))
    for k in range(10):                                                 # 胸の上の段
        x = (k - 4.5) * .074
        main.append(lock((x, -.70 + .45 * abs(x) ** 1.4, 1.06 - .30 * abs(x)), (x * 1.15, -.80 + .5 * abs(x) ** 1.3, .60 + .06 * (k % 2)), .066, MID, FROST, (0, -.06, 0), .6))
    for k in range(11):                                                 # 胸の前
        x = (k - 5) * .072
        z = 1.00 - .30 * abs(x)
        main.append(lock((x, -.66 + .5 * abs(x) ** 1.4, z - .10), (x * 1.12, -.76 + .55 * abs(x) ** 1.3, .30 + .16 * abs(k - 5) / 5 + .05 * (k % 2)), .070, NAVY if k % 2 else MID, FROST, (0, -.055, 0), .6))
    # 肩の たてがみ: 雪をかぶった、逆立つ毛
    for ring_, (y0, z0, rx, n, l, r, c0) in enumerate(((-.60, 1.10, .345, 17, .30, .058, NAVY), (-.50, 1.215, .315, 15, .33, .060, MID), (-.36, 1.31, .27, 13, .34, .060, hexc("7fb4e6")), (-.22, 1.375, .20, 9, .30, .056, FROST))):
        for k in range(n):
            t = -1.62 + 3.24 * k / (n - 1)
            c = A([np.sin(t) * rx, y0 + .15 * (1 - np.cos(t)), z0 - .30 * (1 - np.cos(t))])
            e = nrm(A([np.sin(t) * 1.05, .10 + .30 * ring_ - .25 * np.cos(t), .62 * np.cos(t) + .16]))
            w = (1.22 if (k + ring_) % 3 == 0 else (.92 if k % 2 else 1.05)) * (1 if ring_ < 1 else 1 - .52 * np.exp(-(t / .50) ** 2))
            main.append(lock(c - e * .05, c + e * l * w, r, c0, SNOW, nrm(A([-e[0] * .2, -.6, .8])) * .040, .50, (e[0] * .3, -.8, .5), 11, 10, .75))
    # 尾
    q = J("touten", "tail")
    main += [grade(g, lambda p: (MID, np.full(len(p), .6))) for g in paint(*out(*tube(q, [.055, .042, .040, .03], n=18, m=14, exact=True)), NAVY, [], .9, .3)]
    for k in range(9):
        t = 2 * np.pi * k / 9
        e = A([np.sin(t), np.cos(t), 0])
        main.append(lock(q[2] + e * .015 + [0, 0, .06], q[3] + e * .095 + [0, .03, -.02 - .05 * (k % 2)], .042, MID, SNOW, e * .055, .7, e))
    # 背中のかまくら: まるい雪の家。灯りがもれる
    C = A([0, .22, 1.420])
    kr = .375
    P, T = melt([orb(C + [0, 0, .035], (kr, kr * .97, .375), 28, 40), orb(C + [0, -.290, .06], (.205, .130, .225), 18, 26), orb(C + [0, .02, -.10], (kr * 1.10, kr * 1.08, .15), 18, 34)], .0110, 6, 3600, 14)
    bk = bv(P, T)
    main += [grade(g, lambda p: (hexc("a9cdf0"), .62 * sm(1.65, 1.34, p[:, 2]))) for g in paint(P, T, SNOW, [], 1.15, .16)]
    main[-1] = grade(main[-1], lambda p: (hexc("ffb060"), .75 * np.exp(-((p[:, 0] / .21) ** 2 + ((p[:, 2] - C[2] - .09) / .22) ** 2)) * sm(-.05, -.2, p[:, 1])))
    t = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    arch = lambda k: np.c_[k * .135 * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .8, k * np.where(np.cos(t) > 0, .142, .120) * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .8]
    ct = (0, C[2] + .105)
    main += [(*decal(bk, ct, arch(1.18), .006, hexc("8fb6e0"), rings=2)[:3], .8), decal(bk, ct, arch(1.0), .012, hexc("c4561a"), rings=3), decal(bk, (0, ct[1] - .012), arch(.80), .016, hexc("ff9a2a"), rings=3), decal(bk, (0, ct[1] - .028), arch(.55), .020, hexc("ffd45a"), rings=2), decal(bk, (0, ct[1] - .040), arch(.30), .024, hexc("fff6cf"), rings=2)]
    for z, w in ((1.465, .0060), (1.585, .0060), (1.705, .0055)):       # 雪のれんがの目地
        for f in (-1, 1):
            for x0, x1 in ((-.34, -.185), (.185, .34)) if f < 0 else ((-.34, .34),):
                k = np.sqrt(max(.05, 1 - ((z - C[2] - .035) / .375) ** 2))
                main.append(brush(bk, (0, 0), [(x0 * k, z), ((x0 + x1) / 2 * k, z), (x1 * k, z)], [w * .4, w, w * .4], .004, hexc("9cc0e6"), 25, f))
    for k in range(13):                                                 # のきの つらら
        u = -1.25 + 2.5 * k / 12
        if abs(u) < .32:
            continue
        o = C + A([np.sin(u) * kr * 1.04, -np.cos(u) * kr * 1.06, -.055])
        main.append(crystal(o + [0, 0, .05], o + [0, 0, -.07 - .06 * (k % 3) / 2], .023, 6, k, ICE, .30))
    for k, (x, y, z, l, r, lx, ly) in enumerate(((0, .640, 1.20, .40, .085, 0, .20), (.17, .56, 1.20, .33, .075, .13, .15), (-.17, .56, 1.20, .33, .075, -.13, .15), (.30, .42, 1.18, .30, .070, .20, .06), (-.30, .42, 1.18, .30, .070, -.20, .06), (.37, .18, 1.16, .24, .060, .20, 0), (-.37, .18, 1.16, .24, .060, -.20, 0), (0, .74, 1.02, .28, .065, 0, .20))):
        main += [crystal((x * 1.1, y, z - .06), (x * 1.1 + lx * 1.4, y + ly * 1.2, z + l * 1.45), r * 1.05, 6, k * .7), crystal((x * 1.1 + .05, y + .02, z - .06), (x * 1.1 + lx * 2.2 + .07, y + ly * 1.7, z + l * .75), r * .62, 6, k * 1.3)]        # 背の氷柱の列
    body, main = main, []
    # 頭: 雪の面をつけた、鬼のような牛の顔
    S = [orb((0, -.74, .92), (.200, .190, .185), 24, 34), orb((0, -.86, .80), (.150, .165, .140), 20, 28), orb((0, -.985, .690), (.138, .115, .108), 20, 28), orb((0, -.80, 1.02), (.185, .125, .085), 16, 24)]
    P, T = melt(S, .0085, 7, 4200, 14)
    b3 = bv(P, T)
    main += [grade(grade(g, lambda p: (FROST, .95 * sm(.90, 1.08, p[:, 2]))), lambda p: (hexc("0f1838"), .5 * sm(.72, .60, p[:, 2]))) for g in paint(P, T, hexc("26407e"), [], 1.15, .30)]
    eye, shut = glare(b3, .122, .905, .058, .038, .006, .62, hexc("2fb8ff"), hexc("d8fbff"))
    for s in (1, -1):
        main += [brush(b3, (0, 0), [(.060 * s, .845), (.115 * s, .838), (.180 * s, .885)], [.003, .010, .003], .006, ICE, 21), brush(b3, (0, 0), [(.050 * s, .800), (.095 * s, .790), (.140 * s, .815)], [.002, .007, .002], .006, SNOW, 19)]
        # 氷の眉
        main += blade((.035 * s, -.930, .955), (.255 * s, -.800, 1.060), .040, .036, (0, -.4, .9), ICE, .3, 14, 12, .8, 1.0, .3)
        # 鼻のあな と 白い息の口
        main += [decal(b3, (.062 * s, .705), oval(.024, .017, 20) @ A([[.9, .35 * s], [-.35 * s, .9]]), .006, INK, rings=2)]
        main.append(gem(out(*tube([(.095 * s, -1.02, .625), (.120 * s, -1.055, .665), (.112 * s, -1.075, .735)], [.024, .021, .003], n=12, m=12, exact=True)), SNOW, .9, .2))      # 下からの牙
        # 耳
        e0, e1 = J("touten", "earL" if s > 0 else "earR")
        main += [lock(e0, e1 + [.10 * s, 0, -.09], .066, MID, FROST, (0, 0, .03), .42, (0, -1, 0), 12, 14, 1.), lock(e0 + [.05 * s, -.030, -.012], e1 + [.05 * s, -.026, -.07], .036, hexc("0f1838"), MID, (0, 0, .02), .3)]
        # 氷の大角: ねじれた段と、結晶の先
        q = [A(v) * [s, 1, 1] for v in ((.12, -.70, 1.02), (.36, -.68, 1.085), (.64, -.72, 1.115), (.86, -.80, 1.255), (.905, -.86, 1.47), (.835, -.90, 1.66))]
        Q = path(q, 64)
        u = np.linspace(0, 1, 64)
        rr = np.interp(u, [0, .15, .5, .8, 1], [.112, .122, .098, .062, .004]) * (1 + .055 * np.sin(u * 2 * np.pi * 9) * (u < .8))
        P, T = out(*tri(tube_grid(Q, rr, 18)))
        main += [grade(grade(g, lambda p: (MID, .75 * sm(.42, .16, np.abs(p[:, 0])))), lambda p: (SNOW, .95 * sm(1.22, 1.60, p[:, 2]))) for g in paint(P, T, ICE, [], 1.15, .30)]
        for t0, l, r in ((.30, .15, .042), (.44, .20, .050), (.58, .23, .052), (.72, .19, .044)):       # 角からはえる氷の刃
            c = Q[int(t0 * 63)]
            main.append(crystal(c + [0, 0, .03], c + A([.05 * s + .10 * s * (t0 - .3), .03, l + .06]), r, 6, t0 * 9))
        main += [ringaround(Q[8], Q[9] - Q[7], .124, .020, AGED), ringaround(Q[13], Q[14] - Q[12], .120, .014, AGED)]
    for k in range(9):                                                  # ひたいの前がみ
        x = (k - 4) * .043
        main.append(lock((x * .8, -.86, 1.07 - .1 * abs(x)), (x * 1.6, -1.005 + .3 * abs(x), .975 + .5 * abs(x) + .025 * (k % 2)), .040, FROST, SNOW, (0, -.070, .035), .6))
    # ひたいの雪の結晶
    for k in range(6):
        t = k * np.pi / 3
        d = A([np.sin(t), np.cos(t)])
        c = A([0, .872])
        main.append(brush(b3, (0, 0), [tuple(c), tuple(c + d * .024), tuple(c + d * .046)], [.004, .005, .002], .010, SNOW, 9))
    # 下あごと、つららのひげ
    P, T = melt([orb((0, -.93, .600), (.112, .115, .062), 14, 22), orb((0, -.82, .640), (.12, .11, .07), 14, 20)], .0075, 5, 900, 10)
    main += paint(P, T, hexc("1b2c5e"), [], 1.0, .3)
    q = J("touten", "beard")
    for k in range(7):
        x = (k - 3) * .030
        main.append(lock((x, -.925 + abs(x) * .4, .575), (x * 1.5, -.925 + abs(x) * .6, .225 + abs(k - 3) * .055), .036, FROST, SNOW, (0, -.035, 0), .7))
    # 鼻輪と しめなわ
    main.append(ringaround((0, -1.092, .632), (0, 1, .15), .050, .011, AGED))
    # 角にさげた灯り（夏の主からもらった、小さな行灯）
    f = A([-1.00, -.86, 1.42])
    main.append(gem(out(*tube([f + [.10, 0, .02], f + [0, 0, -.14]], [.006, .006], n=6, m=8, exact=True)), AGED, .5))
    g = lambda w, z: [f + [x * w, y * w, z] for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    main += [gem(out(*tri([g(.066, -.185), g(.084, -.42)])), hexc("ffcf5e"), .9, .05), gem(out(*tri([g(.034, -.135), g(.110, -.175), g(.100, -.195)])), hexc("4a2030"), .9, .3), gem(out(*tri([g(.095, -.415), g(.095, -.445)])), hexc("4a2030"), .9, .3)]
    main += [gem(orb(f + [0, -.080, -.33], (.030, .012, .042), 10, 14), hexc("fff6cf"), 0, 0)]
    HO = A([0, -.62, .95])
    grow = lambda G: [((g[0] - HO) * 1.14 + HO + A([0, -.03, .03]), *g[1:]) for g in G]
    return {"touten": body + grow(main), "touten@eye": grow(eye), "touten@shut": grow(shut)}


def swap(**k):
    """色の組をいっときだけ入れかえる"""
    old = {n: globals()[n] for n in k}
    globals().update(k)
    return old


def flame(o, tp, w, up, cols, th=.030):
    """炎の刃: もとから先へ、色がうつり変わる"""
    o, tp = A(o, float), A(tp, float)
    f = lambda p: (p - o) @ (tp - o) / ((tp - o) @ (tp - o))
    return [grade(grade(g, lambda p: (cols[1], sm(.10, .55, f(p)))), lambda p: (cols[2], sm(.50, 1., f(p)))) for g in blade(o, tp, w, th, up, cols[0], .4, 16, 12, .9, 1.0, .22)]


def enten2():
    """大暑の姿: 黒曜石の体に白い熱。四本の角と、背に回る日輪"""
    old = swap(LACQ=hexc("2b101c"), WINE=hexc("4a0c18"), DARK=hexc("14070f"), GOLD=hexc("ffca45"), BRASS=hexc("ff7a1c"), HOT=hexc("ff6a14"), EMBER=hexc("ff3a10"), CORE=hexc("fff0a0"))
    R = enten(1.22)
    m, fl = R["enten"], []
    W = hexc("fffbe6")
    for s in (1, -1):                                                 # 横からのびる、くわがたの大角
        q = [(.13 * s, -.60, 1.40), (.46 * s, -.70, 1.46), (.80 * s, -.86, 1.66), (.90 * s, -.98, 2.00), (.70 * s, -1.06, 2.34)]
        Q = path(q, 40)
        P, T = out(*tri(tube_grid(Q, np.interp(np.linspace(0, 1, 40), [0, .2, .6, .85, 1], [.085, .098, .078, .046, .003]), 18)))
        m += [grade(grade(g, lambda p: (HOT, sm(.32, .74, np.abs(p[:, 0])) * sm(1.45, 1.8, p[:, 2]))), lambda p: (CORE, sm(1.85, 2.25, p[:, 2]))) for g in paint(P, T, LACQ, [], 1.15, .30)]
        for t, l in ((.42, .20), (.58, .24), (.74, .20)):
            c = Q[int(t * 39)]
            m += flame(c, c + A([-.10 * s, -.05, l]), .046, (s, 0, 0), (HOT, CORE, W))
        for i in (7, 10):
            m.append(ringaround(Q[i], Q[i + 1] - Q[i - 1], .104, .015, GOLD))
        for d, k in ((f"c{'L' if s > 0 else 'R'}0", 1.), (f"c{'L' if s > 0 else 'R'}1", 1.1), (f"arm{'L' if s > 0 else 'R'}", .8)):     # 足からふき出す炎
            j = J("enten", d)
            for t, l in ((.05, .34), (.38, .26), (.70, .18)):
                c = j[1] + (j[2] - j[1]) * t
                m += flame(c + [0, 0, .04], c + A([.20 * s, .16, .36]) * l / .30 * k, .092 * l / .30, (1, 0, -s * .4), (EMBER, HOT, CORE), .026)
        for k in range(5):                                            # 肩から立つ炎のたてがみ
            o = A([(.16 + .070 * k) * s, .16 + .02 * k, 1.44 - .05 * k])
            m += flame(o, o + A([(.10 + .08 * k) * s, .14, .58 - .07 * k]), .092, (1, 0, 0), (EMBER, HOT, CORE), .030)
    m += flame((0, .20, 1.50), (0, .36, 2.16), .100, (1, 0, 0), (EMBER, HOT, CORE), .034)
    # 日輪
    c = A([0, .74, 1.72])
    ax = A([0, 1., 0])
    for r, w, col in ((.80, .042, GOLD), (.66, .018, CORE), (.92, .016, HOT)):
        fl.append(ringaround(c, ax, r, w, col, 72, 9, .9))
    for i in range(24):
        a = 2 * np.pi * i / 24
        d = A([np.sin(a), 0, np.cos(a)])
        e = A([np.cos(a), 0, -np.sin(a)])
        l = (.50, .20, .32, .20)[i % 4]
        fl += flame(c + d * .84, c + d * (.90 + l) + e * l * .30, (.105, .060, .080, .060)[i % 4], e, (EMBER, HOT, CORE), .026)
        if i % 2 == 0:
            fl.append(gem(orb(c + d * .73 + [0, -.02, 0], (.026,) * 3, 8, 12), W, .5, .05))
    globals().update(old)
    return {"enten2": m, **{k.replace("enten", "enten2"): v for k, v in R.items() if "@" in k}, "enten2@float": fl}


def ribbon(q, w, cols, wave=.0):
    """オーロラの帯: うすい布。横に色が流れる"""
    Q = path(q, 34)
    u = np.linspace(0, 1, 34)
    k = np.interp(u, [0, .1, .6, 1], [.3, .9, 1., .05]) * w
    P, T = out(*tube(Q[::3], list(k[::3]), n=34, m=12, flat=.07, out=(.1, -1., .25), exact=True))
    a, b = Q[0], Q[-1]
    f = lambda p: (p - a) @ (b - a) / ((b - a) @ (b - a))
    return [grade(grade(g, lambda p: (cols[1], sm(.05, .5, f(p)))), lambda p: (cols[2], sm(.45, 1., f(p)))) for g in paint(P, T, cols[0], [], .9, .08)]


def touten2():
    """大寒の姿: 白い霜の毛にオーロラ。二対の角と、背にそびえる氷の社、雪の結晶の輪"""
    AUR, VIO = hexc("58f0c8"), hexc("8a6cf0")
    old = swap(NAVY=hexc("4a5fb0"), MID=hexc("b9d2f8"), FROST=hexc("f0fbff"), ICE=hexc("5cc4f8"), AGED=hexc("e8c860"))
    R = touten()
    m, fl = R["touten"], []
    for s in (1, -1):                                                 # 二対めの角: 前へのびる、するどい角
        q = [(.17 * s, -.80, 1.09), (.36 * s, -.90, 1.30), (.44 * s, -1.02, 1.56), (.34 * s, -1.14, 1.86)]
        Q = path(q, 36)
        u = np.linspace(0, 1, 36)
        P, T = out(*tri(tube_grid(Q, np.interp(u, [0, .2, .6, 1], [.066, .074, .052, .003]), 16)))
        m += [grade(grade(g, lambda p: (VIO, .75 * sm(1.32, 1.08, p[:, 2]))), lambda p: (SNOW, sm(1.45, 1.80, p[:, 2]))) for g in paint(P, T, ICE, [], 1.1, .28)]
        m.append(ringaround(Q[6], Q[7] - Q[5], .080, .013, AGED))
        for k, (x, y, z, l, r, lx, ly) in enumerate(((.33, -.10, 1.16, .62, .080, .34, .02), (.36, .10, 1.10, .50, .072, .46, .10), (.30, .45, 1.20, .80, .094, .40, .24), (.16, .60, 1.20, .92, .100, .20, .34))):     # 背の大氷柱
            m += [crystal((x * s, y, z), ((x + lx) * s, y + ly, z + l), r, 6, k * .6, ICE), crystal(((x + .05) * s, y + .06, z), ((x + lx * 1.5) * s, y + ly * 1.4, z + l * .55), r * .6, 6, k)]
        for k, (y0, z0, x1, y1, z1, w) in enumerate(((.20, 1.32, 1.10, 1.00, 1.90, .170), (.40, 1.20, 1.16, 1.12, 1.34, .160), (.55, 1.05, .92, 1.26, .74, .140))):      # オーロラの羽衣
            m += ribbon([(.30 * s, y0, z0), (.62 * s, y0 + .22, z0 + .16), (.84 * s, y0 + .50, (z0 + z1) / 2 + .04), (x1 * s, y1, z1)], w, (AUR, hexc("5ab8f0"), VIO))
    # 氷の社: かまくらの上に、二層の屋根と相輪
    for z, w, h in ((1.80, .30, .15), (1.99, .215, .14)):
        g = lambda k, zz, up=0.: [(k * np.sign(np.cos(a)) * abs(np.cos(a)) ** .42, .22 + k * np.sign(np.sin(a)) * abs(np.sin(a)) ** .42, zz + up * abs(np.sin(2 * a)) ** 3) for a in np.linspace(0, 2 * np.pi, 48, endpoint=False)]
        m += [gem(out(*tri([g(w * .62, z - .07), g(w * .62, z + .02)])), hexc("ffc860"), .8, .10), *[grade(q, lambda p: (SNOW, sm(z + .02, z + h, p[:, 2]))) for q in paint(*out(*tri([g(w * .5, z), g(w * 1.02, z + .004, .055), g(w * 1.05, z + .022, .062), g(w * .74, z + .060, .022), g(w * .42, z + h)])), ICE, [], 1.05, .28)]]
        for i in range(8):
            a = np.pi / 4 * i + np.pi / 8
            m.append(gem(out(*tube([(w * .66 * np.cos(a), .22 + w * .66 * np.sin(a), z - .08), (w * .66 * np.cos(a), .22 + w * .66 * np.sin(a), z + .02)], [.012, .012], n=4, m=8, exact=True)), hexc("6a5ad0"), .5))
    m.append(crystal((0, .22, 2.08), (0, .22, 2.50), .050, 6, .3, ICE, .45))
    for z, r in ((2.17, .075), (2.23, .062), (2.29, .050)):
        m.append(ringaround((0, .22, z), (0, 0, 1), r, .010, AGED))
    # 雪の結晶の輪
    c = A([0, .92, 1.74])
    ax = A([0, 1., 0])
    for r, w, col in ((.74, .034, ICE), (.60, .016, SNOW)):
        fl.append(ringaround(c, ax, r, w, col, 66, 9, .9))
    for i in range(12):
        a = 2 * np.pi * i / 12
        d, e = A([np.sin(a), 0, np.cos(a)]), A([np.cos(a), 0, -np.sin(a)])
        if i % 2 == 0:
            fl.append(crystal(c + d * .34, c + d * 1.30, .058, 6, 0, ICE, .86))
            for t, l in ((.86, .25), (1.06, .17)):
                for s in (1, -1):
                    fl.append(crystal(c + d * t, c + d * (t + l * .62) + e * s * l, .040, 6, 0, ICE, .7))
        else:
            fl.append(crystal(c + d * .70, c + d * 1.04, .050, 6, 0, hexc("9a8cf4"), .6))
    globals().update(old)
    return {"touten2": m, **{k.replace("touten", "touten2"): v for k, v in R.items() if "@" in k}, "touten2@float": fl}


def tube_grid(Q, r, m):
    from geo import sweep
    return sweep(Q, (0, -.2, 1), r, r, m)
