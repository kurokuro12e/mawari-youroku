"""巨影 イワトザシ(iwato): 島の岩戸をとじたまま ねむり、山になった巨人。骨組み(bones.py)に合わせて肉をつける。前 -Y、上 +Z
体は藍の岩はだ、よろいは城の石垣、口は朱ぬりの門、ひたいは金の錠前。背には松と鳥居が のこっている。仲間にはならない"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import glare, grade
from geo import A, nrm, path, sm
from kouten_build import bough, cloud, crack
from starters_build import bv
from tsui_build import J, blade, brush, ringaround
from youkai_kit import FINER, decal, gem, melt, orb, out, oval, paint, soft, tube

C = dict(BODY=hexc("3b4a7c"), DEEP=hexc("161a38"), SUN=hexc("7288c4"), WALL=[hexc(x) for x in ("aab0bd", "8c94a8", "c9c6bd", "787f96", "b9ab92", "9aa3b4")], MOSS=hexc("6fb03c"), MOSS2=hexc("b4e05a"),
         RED=hexc("e2452a"), RED2=hexc("8c1e16"), GOLD=hexc("ff6a1e"), LIT=hexc("ffe27a"), RIM=hexc("5a1410"), KIN=hexc("ffc23a"), KIN2=hexc("a8620e"), ROPE=hexc("f6e8c6"), ROPE2=hexc("b88f4e"), EYE=hexc("ff9a1e"), HORN=hexc("e9dcc2"), WOOD=hexc("7a5236"))


def super_(c, r, p, n=16, m=24):
    """かどの丸い箱のような玉"""
    P, T = orb((0, 0, 0), (1, 1, 1), n, m)
    P = np.sign(P) * np.abs(P) ** p
    return P * A(r, float) + A(c, float), T


def turn(P, c, ax, k):
    """c を通る ax のまわりに k だけ回す"""
    ax = nrm(A(ax, float))
    q = P - c
    return c + q * np.cos(k) + np.cross(ax, q) * np.sin(k) + np.outer(q @ ax, ax) * (1 - np.cos(k))


def wall(P, T, mask, d, c=C, seed=0, flat=.42, moss=.55, sink=.25):
    """石垣: 面の上に、かどの丸い石を すきまなく組む。上を向いた石には苔"""
    rnd = np.random.default_rng(seed)
    N = soft(P, T, 10)
    u = np.unique(T)
    u = u[mask(P[u], N[u])]
    rnd.shuffle(u)
    got = []
    for gap, size in ((1.06, 1.), (.80, .66), (.58, .44)):            # 大きな石から組み、すきまを小さな石でうめる
        for i in u:
            if all(np.linalg.norm(P[i] - P[j]) > d * (gap * .5 + .53 * z) for j, z in got):
                got.append((i, size))
    R = []
    for i, z in got:
        h, n = P[i], N[i]
        e = nrm(np.cross(n, [.1, .2, 1.]))
        f = np.cross(n, e)
        a, b = d * z * rnd.uniform(.62, .74), d * z * rnd.uniform(.54, .64)
        hi = d * flat * (.55 + .45 * z) * rnd.uniform(.85, 1.15)
        Q, t = super_((0, 0, 0), (1, 1, 1), .58, *((8, 12) if z > .9 else (7, 10) if z > .5 else (6, 8)))
        Q = h + e * Q[:, :1] * a + f * Q[:, 1:2] * b + n * (Q[:, 2:] * hi + hi * (1 - 2 * sink))
        Q = turn(Q, h, n, rnd.uniform(-.22, .22))
        col = c["WALL"][rnd.integers(len(c["WALL"]))] * rnd.uniform(.92, 1.06)
        g = gem((Q, t), col, .8, .34)
        g = grade(g, lambda p: (c["DEEP"], .55 * sm(.25, -.35, (p - h) @ n / hi)))
        if n[2] > .15 and rnd.uniform() < moss + .5 * n[2]:
            k = rnd.uniform(.7, 1.)
            g = grade(g, lambda p: (c["MOSS"] * .6 + c["MOSS2"] * .4, k * sm(-.05, .42, (p[:, 2] - h[2]) / d)))
        R.append(g)
    return R


def bed(G, mask, c=C):
    """石の下地: 暗い土と苔"""
    return [grade(g, lambda p: (c["DEEP"] * .55 + hexc("2c4a2a") * .45, .88 * np.asarray(mask(p), float))) for g in G]


def rope(q, r, c=C, n=46, twist=9, cap=True):
    """しめ縄: 三本よりの縄"""
    Q = path(q, n)
    d = nrm(np.gradient(Q, axis=0))
    R = []
    u = nrm(np.cross(d, [.13, .21, 1.]))
    v = np.cross(d, u)
    for j in range(3):
        a = np.linspace(0, twist * 2 * np.pi / 3, n) + j * 2 * np.pi / 3
        k = np.interp(np.linspace(0, 1, n), [0, .08, .5, .92, 1], [.45, .8, 1., .8, .45]) if cap else np.ones(n)
        g = Q + (u * np.cos(a)[:, None] + v * np.sin(a)[:, None]) * (r * .50 * k)[:, None]
        R.append(grade(gem(out(*tube(list(g), list(r * .62 * k), n=n, m=9, exact=True)), c["ROPE"], .75, .3), lambda p: (c["ROPE2"], .35 + .0 * p[:, 0])))
    return R


def shide(p, h, c=C):
    """紙垂: いなずま形の白い紙"""
    p = A(p, float)
    R = []
    for i, x in enumerate((0, .36, .08, .44)):
        P, T = super_(p + [(x - .2) * h * .55, -.006 * i, -h * (.14 + .25 * i)], (h * .19, .007, h * .15), .25, 8, 12)
        R.append(gem((P, T), hexc("ffffff"), .7, .12))
    return R


def iwato():
    FINER[0] = True
    K = "iwato"
    c = C
    main = []
    earth = lambda G, z0=.9, z1=2.0, w=.55: [grade(grade(g, lambda p: (c["SUN"], w * sm(z0, z1, p[:, 2]))), lambda p: (c["DEEP"], .62 * sm(.85, .25, p[:, 2]))) for g in G]
    # 胴: 大岩のような胸と、もりあがった背
    S = [orb((0, .30, .78), (.64, .56, .58), 28, 38), orb((0, .06, 1.30), (.84, .56, .54), 30, 42), orb((0, .32, 1.66), (.80, .52, .46), 28, 38)] + [orb((.36 * s, -.30, 1.38), (.42, .28, .32), 22, 30) for s in (1, -1)] + [orb((.70 * s, .04, 1.60), (.40, .40, .36), 20, 28) for s in (1, -1)]
    P, T = melt(S, .020, 9, 5600, 14)
    P = np.c_[P[:, :2], np.maximum(P[:, 2], .20)]
    b = bv(P, T)
    top = lambda p: (p[:, 2] > 1.70 - .55 * np.clip(np.abs(p[:, 0]) - .42, 0, 1)) & ((np.abs(p[:, 0]) > .40) | (p[:, 1] > .02))
    back = lambda p: (p[:, 1] > .22) & (p[:, 2] > .50) & ((np.abs(p[:, 0]) > .20 + .10 * np.sin(p[:, 2] * 9)) | (p[:, 2] > 1.5))
    main += bed(earth(paint(P, T, c["BODY"], [], 1.3, .34)), lambda p: top(p) | back(p))
    for q in ([(.02, 1.50), (-.05, 1.34), (.05, 1.18), (-.03, 1.00), (.04, .82)], [(.05, 1.18), (.22, 1.12), (.36, 1.20), (.52, 1.12)], [(-.05, 1.34), (-.24, 1.30), (-.40, 1.38), (-.56, 1.30)], [(-.03, 1.00), (-.20, .94), (-.30, .80), (-.44, .76)], [(.04, .90), (.18, .82), (.24, .66)]):
        main += crack(b, q, .026, c)                                  # 胸のさけ目から、地の火がのぞく
    for q in ([(.02, 1.30), (-.08, 1.12), (.05, .94), (-.04, .74)], [(-.08, 1.12), (-.30, 1.02), (-.42, .86)], [(.05, .94), (.26, .90), (.38, .74)]):
        main += crack(b, q, .024, c, 1)
    main += wall(P, T, lambda p, n: top(p), .165, seed=3)             # 肩と背の石垣
    main += wall(P, T, lambda p, n: back(p) & ~top(p), .185, seed=5)
    # 腕: 地につくほど長く、ひじから先は石垣の柱
    for n_, s in (("armL", 1), ("armR", -1)):
        q = J(K, n_)
        w = (.36, .29, .345, .30)
        P, T = melt([tube(q, w, n=34, m=28, exact=True), orb(q[0], (.40, .40, .42), 20, 28), orb(q[1], (.31,) * 3, 18, 24), orb(q[2] + [0, 0, .05], (.37, .36, .40), 20, 28), orb(q[3] + [0, -.02, .05], (.32, .30, .20), 18, 26)], .0150, 7, 3600, 12)
        P = np.c_[P[:, :2], np.maximum(P[:, 2], .006)]
        bl = bv(P, T)
        ax = nrm(q[3] - q[1])
        lo = lambda p: (p - q[1]) @ ax / np.linalg.norm(q[3] - q[1])
        mid = lambda p: q[1] + ax * ((p - q[1]) @ ax)[:, None]
        fore = lambda p: (lo(p) > .10) & (lo(p) < .74) & ((p - mid(p)) @ A([-s, 0, 0]) < .17)
        cap_ = lambda p: (p[:, 2] > 1.34) & ((p - q[0]) @ A([-s, 0, 0]) < .1)
        main += bed(earth(paint(P, T, c["BODY"], [], 1.2, .34), .4, 1.7, .5), lambda p: fore(p) | cap_(p))
        main += wall(P, T, lambda p, n: fore(p), .160, seed=11 + s)
        main += wall(P, T, lambda p, n: cap_(p), .175, seed=21 + s)      # 肩あて
        x0 = (q[0] + q[1]) / 2
        main += crack(bl, [(x0[0] + .05 * s, 1.34), (x0[0] - .05 * s, 1.24), (x0[0] + .04 * s, 1.14), (x0[0] - .02 * s, 1.04)], .022, c)
        wr = q[2] + (q[3] - q[2]) * .52
        main += [ringaround(wr, ax, .375, .045, c["RED"], 36, 12, 1.), ringaround(wr - ax * .062, ax, .372, .020, c["KIN"], 36, 8, .8), ringaround(wr + ax * .062, ax, .366, .020, c["KIN"], 36, 8, .8)]
        for a in range(10):                                           # 腕輪の金びょう
            u = nrm(np.cross(ax, [.3, .2, 1.]))
            v = np.cross(ax, u)
            main.append(gem(orb(wr + (u * np.cos(a * .628) + v * np.sin(a * .628)) * .42, (.026,) * 3, 8, 12), c["KIN"], .7, .3))
        for d, (dx, l, r) in enumerate(((-.235, .30, .088), (-.080, .40, .098), (.085, .40, .098), (.235, .31, .088))):   # 太い4本の指と、石の爪
            o = q[3] + A([dx, -.13 + abs(dx) * .3, .05])
            tip = o + A([dx * .38, -l, -.075])
            g = out(*melt([tube([o + [0, .10, .04], o + [0, -l * .25, .09], o + [dx * .2, -l * .65, .045], tip], [r * 1.1, r * 1.12, r, r * .82], n=22, m=18, exact=True)], .012, 5, 520, 10))
            g = (np.c_[g[0][:, :2], np.maximum(g[0][:, 2], .004)], g[1])
            main += earth(paint(*g, c["BODY"], [], 1.1, .32), .05, .5, .5)
            main += [grade(gem(super_(o + A([0, -l * .20, .125]), (r * .92, r * .95, r * .55), .62, 11, 16), c["WALL"][d], .8, .34), lambda p: (c["MOSS2"], .55 * sm(.17, .24, p[:, 2]) * (d % 2)))]
            main.append(grade(gem(out(*tube([tip + [0, .06, .035], tip + [dx * .05, -.055, .035], tip + [dx * .10, -.150, -.045]], [r * .70, r * .66, .006], n=14, m=14, flat=.75, exact=True)), c["HORN"], 1., .36), lambda p: (c["WOOD"], .6 * sm(tip[1] - .02, tip[1] + .07, p[:, 1]))))
        o = q[3] + A([-.27 * s, .02, .05])                            # 親指
        P2, T2 = out(*tube([o, o + A([-.10 * s, -.10, .03]), o + A([-.10 * s, -.24, -.03])], [.095, .095, .062], n=16, m=16, exact=True))
        main += earth(paint(np.c_[P2[:, :2], np.maximum(P2[:, 2], .004)], T2, c["BODY"], [], 1.1, .32), .05, .5, .5)
    # 足: 山のすそのように、どっしり
    for n_, s in (("legL", 1), ("legR", -1)):
        q = J(K, n_)
        P, T = melt([tube(q, (.34, .30, .25, .24), n=26, m=24, exact=True), orb(q[0], (.38, .40, .36), 18, 26), orb(q[3] + [0, -.10, .04], (.26, .32, .14), 16, 24)], .016, 7, 1800, 12)
        P = np.c_[P[:, :2], np.maximum(P[:, 2], .006)]
        main += earth(paint(P, T, c["BODY"], [], 1.2, .34), .3, 1.2, .4)
        main += wall(P, T, lambda p, n: (p[:, 2] > .16) & (n[:, 1] < .2) & (n @ A([-s, 0, 0]) < .5) & (p[:, 1] < q[1][1] + .30), .170, seed=31 + s)
        for d in (-1, 0, 1):
            main.append(gem(super_(q[3] + A([d * .15, -.37 + abs(d) * .04, .005]), (.080, .10, .075), .7, 12, 18), c["HORN"] * .92, 1., .34))
    # 背の山: 松と、朱の鳥居
    for s, x, y, z, k in ((1, .52, .40, 2.02, 1.), (-1, -.58, .34, 1.98, .9), (1, .20, .66, 1.98, .74), (-1, -.24, .70, 1.92, .66)):
        r0 = A([x, y, z - .10])
        top = r0 + A([.10 * s, .04, .48 * k])
        main += bough([r0, r0 + A([-.05 * s, 0, .20 * k]), top], [.060 * k, .045 * k, .028 * k], c["WOOD"], c["DEEP"])
        for i, (dx, dz, r) in enumerate(((.0, .10, .24), (.22 * s, -.10, .18), (-.20 * s, -.04, .17))):
            main += cloud(top + A([dx * k, 0, dz * k]), r * k, (hexc("3f9a46"), hexc("a4dc58"), hexc("1f5a34")), i + int(z * 7), 34)
    tz, ty = 1.96, .42
    for s in (1, -1):
        main.append(gem(out(*tube([(.215 * s, ty, tz - .08), (.195 * s, ty, tz + .22), (.180 * s, ty, tz + .46)], [.034, .031, .028], n=12, m=16, exact=True)), c["RED"], .9, .34))
        main.append(gem(super_((.212 * s, ty, tz + .0), (.046, .046, .035), .5, 10, 16), INK, .8, .3))
    main.append(gem(super_((0, ty, tz + .33), (.245, .022, .024), .3, 10, 16), c["RED"], .9, .34))
    for dz, col, w, r in ((.475, c["RED"], .30, .030), (.515, hexc("2a2440"), .335, .024)):
        main.append(gem(out(*tube([(-w, ty, tz + dz + .05), (-w * .5, ty, tz + dz + .004), (0, ty, tz + dz - .006), (w * .5, ty, tz + dz + .004), (w, ty, tz + dz + .05)], [r, r, r, r, r], n=22, m=12, exact=True)), col, .9, .34))
    main.append(gem(super_((0, ty - .01, tz + .40), (.040, .018, .052), .35, 10, 14), c["KIN"], .7, .3))
    # 首と、大きなしめ縄
    P, T = melt([orb((0, -.18, 1.70), (.44, .38, .38), 20, 28), orb((0, -.40, 1.82), (.40, .34, .36), 20, 28)], .0150, 7, 1400, 12)
    main += earth(paint(P, T, c["BODY"], [], 1.1, .32))
    NK = [(np.sin(a) * .66, -.20 - np.cos(a) * .50, 1.50 + .26 * (1 - np.cos(a)) / 2 + .16 * abs(np.sin(a))) for a in np.linspace(-2.3, 2.3, 13)]
    main += rope(NK, .105, n=84, twist=17)
    for i, a in enumerate((-.86, -.36, .36, .86)):
        x, y = np.sin(a) * .66, -.20 - np.cos(a) * .50
        main += shide((x, y - .09, 1.44 + .10 * abs(np.sin(a))), .25 if i in (1, 2) else .21)
    for a in (-.62, 0, .62):                                          # 縄のふさ
        o = A([np.sin(a) * .66, -.24 - np.cos(a) * .50, 1.42])
        main.append(grade(gem(out(*tube([o + [0, 0, .06], o + [0, -.01, -.04], o + [0, -.01, -.20]], [.030, .056, .074], n=12, m=14, exact=True)), c["ROPE"], .8, .3), lambda p: (c["ROPE2"], .7 * sm(o[2] + .02, o[2] - .2, p[:, 2]))))
    body, main = main, []
    # 頭: せり出したひたいの、岩の鬼
    S = [orb((0, -.58, 2.04), (.42, .38, .36), 30, 42), orb((0, -.74, 1.90), (.38, .30, .24), 26, 36), orb((0, -.96, 1.84), (.26, .16, .11), 22, 30)] + [orb((.20 * s, -.88, 2.08), (.19, .14, .085), 18, 26) for s in (1, -1)] + [orb((.32 * s, -.70, 1.80), (.15, .22, .17), 18, 24) for s in (1, -1)]
    P, T = melt(S, .0110, 6, 5200, 14)
    b3 = bv(P, T)
    main += [grade(grade(grade(g, lambda p: (c["SUN"], .5 * sm(1.95, 2.35, p[:, 2]))), lambda p: (c["DEEP"], .85 * np.exp(-((np.abs(p[:, 0]) - .19) / .13) ** 2 - ((p[:, 2] - 1.975) / .06) ** 2))), lambda p: (c["DEEP"], .5 * sm(1.80, 1.66, p[:, 2]))) for g in paint(P, T, c["BODY"] * 1.06, [], 1.3, .36)]
    main += wall(P, T, lambda p, n: (p[:, 2] > 2.16) & (p[:, 1] > -.84) | (p[:, 1] > -.50) & (p[:, 2] > 1.80), .135, seed=41, moss=.7)
    main += wall(P, T, lambda p, n: (np.abs(p[:, 0]) > .30) & (p[:, 2] < 1.90) & (p[:, 1] < -.56), .105, seed=43, moss=.1)   # ほおの石
    eye, shut = glare(b3, .195, 1.980, .128, .066, .010, .50, c["EYE"], hexc("fff3a0"))
    for s in (1, -1):
        for i in range(4):                                            # まゆ: 重なった岩
            k = i / 3
            o = A([(.075 + .30 * k) * s, -1.035 + .13 * k * k * 2.0, 2.068 + .085 * k])
            main.append(grade(gem(super_(o, (.066 + .01 * k, .060, .044 + .008 * k), .6, 11, 16), c["WALL"][(i * 2 + (s > 0)) % 6] * .95, .9, .36), lambda p: (c["MOSS2"], .5 * sm(o[2] + .01, o[2] + .05, p[:, 2]) * (i % 2))))
        main += crack(b3, [(.30 * s, 1.93), (.27 * s, 1.87), (.31 * s, 1.81), (.27 * s, 1.75)], .013, c)
        main += [decal(b3, (.065 * s, 1.872), oval(.030, .020, 20) @ A([[.9, .4 * s], [-.4 * s, .9]]), .010, INK, rings=2)]
        # 角: 城の しゃちのように そりあがる
        h = [(.34 * s, -.56, 2.22), (.56 * s, -.56, 2.32), (.72 * s, -.62, 2.56), (.66 * s, -.72, 2.86)]
        main.append(grade(grade(gem(out(*tube(h, [.120, .112, .078, .006], n=32, m=22, exact=True)), c["HORN"], 1.2, .38), lambda p: (c["WOOD"], .75 * sm(2.44, 2.18, p[:, 2]))), lambda p: (hexc("fffaf0"), .7 * sm(2.55, 2.85, p[:, 2]))))
        H = path(h, 40)
        for k, r in ((7, .122), (13, .114)):
            main.append(ringaround(H[k], H[k + 1] - H[k - 1], r, .018, c["KIN"], 30, 9, .8))
        # きば
        main.append(grade(gem(out(*tube([(.205 * s, -1.010, 1.715), (.245 * s, -1.085, 1.755), (.255 * s, -1.105, 1.900)], [.052, .050, .005], n=18, m=16, exact=True)), hexc("fff8e6"), 1., .3), lambda p: (c["WOOD"], .55 * sm(1.76, 1.70, p[:, 2]))))
    for i in range(6):                                                # 上の歯: ならんだ切り石
        x = (i - 2.5) * .078
        main.append(gem(super_((x, -1.050 + .9 * x * x, 1.755), (.035, .034, .040), .45, 10, 14), hexc("f2ead6"), .8, .3))
    # ひたいの錠前: 金の丸い板に、火のともった鍵穴
    o = A([0, -.985, 2.235])
    f = nrm(A([0, -1., .34]))
    u = A([1., 0, 0])
    v = np.cross(f, u) * -1
    v = v if v[2] > 0 else -v
    disc = lambda r, d, th, p=.5: (lambda Q: (o + u * Q[0][:, :1] * r + v * Q[0][:, 1:2] * r + f * (Q[0][:, 2:] * th + d), Q[1]))(((lambda P_, T_: (np.c_[P_[:, :2], np.sign(P_[:, 2]) * np.abs(P_[:, 2]) ** p], T_))(*orb((0, 0, 0), (1, 1, 1), 18, 40))))
    main += [gem(disc(.205, -.030, .060), c["KIN2"], 1.1, .3), gem(disc(.180, -.004, .052), c["KIN"], .8, .34), gem(disc(.118, .022, .044), c["RED2"], .8, .3)]
    for a in range(8):
        t = a * np.pi / 4 + np.pi / 8
        main.append(gem(orb(o + (u * np.cos(t) + v * np.sin(t)) * .150 + f * .040, (.017,) * 3, 8, 12), c["LIT"], .6, .3))
    pt = lambda x, z, d: o + u * x + v * z + f * d
    main += [gem(orb(pt(0, .028, .058), (.050, .022, .050), 12, 18), c["GOLD"], .5, 0), gem(out(*tube([pt(0, .02, .058), pt(0, -.085, .050)], [.022, .042], n=8, m=14, flat=.5, out=f, exact=True)), c["GOLD"], .5, 0),
             gem(orb(pt(0, .028, .070), (.030, .018, .030), 10, 16), c["LIT"], 0, 0), gem(out(*tube([pt(0, .02, .070), pt(0, -.070, .063)], [.011, .024], n=8, m=12, flat=.5, out=f, exact=True)), c["LIT"], 0, 0)]
    # 口の中: 地の火
    main += [grade(gem(super_((0, -.86, 1.66), (.27, .13, .15), .6, 16, 24), c["GOLD"], .3, .0), lambda p: (c["LIT"], .9 * np.exp(-(p[:, 0] / .15) ** 2 - ((p[:, 2] - 1.66) / .09) ** 2)))]
    # 下あご: 朱ぬりの門。まん中で とじている
    bend = lambda P_: np.c_[P_[:, 0], P_[:, 1] + 1.0 * P_[:, 0] ** 2, P_[:, 2]]
    G = []
    for s in (1, -1):
        Q, t = super_((.135 * s, -1.010, 1.585), (.128, .046, .150), .32, 20, 30)
        G.append(gem((bend(Q), t), c["RED"], 1.1, .34))
        for z in (1.475, 1.690):
            Q, t = super_((.135 * s, -1.030, z), (.134, .048, .022), .32, 12, 26)
            G.append(gem((bend(Q), t), c["KIN"], .8, .34))
        for i in range(3):
            for z in (1.535, 1.635):
                x = (.055 + .078 * i) * s
                G.append(gem(orb((x, -1.062 + x * x, z), (.017, .014, .017), 8, 12), c["KIN"], .6, .3))
        G.append(ringaround((.040 * s, -1.085, 1.570), (0, 1, .12), .030, .0085, c["KIN2"] * .5 + c["KIN"] * .5, 24, 8, .7))
        G.append(gem(super_((.285 * s, -.930, 1.590), (.050, .070, .165), .5, 14, 20), c["WALL"][1], 1., .36))
    P, T = melt([orb((0, -.80, 1.475), (.30, .24, .10), 18, 26), orb((0, -.94, 1.455), (.26, .13, .075), 16, 24)], .011, 5, 1000, 10)
    G += [grade(g, lambda p: (c["DEEP"], .55 * sm(1.52, 1.38, p[:, 2]))) for g in paint(P, T, c["BODY"], [], 1.1, .3)]
    for k in range(9):                                                # あごひげ: 長くたれた苔
        x = (k - 4) * .056
        l = .30 - .035 * abs(k - 4) + .05 * (k % 2)
        a_ = A([x, -.985 + x * x, 1.44])
        G.append(grade(gem(out(*tube([a_, a_ + A([x * .2, -.050, -l * .4]), a_ + A([x * .35, -.010, -l])], [.034, .042, .004], n=14, m=12, exact=True)), c["MOSS"], .9, .3), lambda p: (c["MOSS2"], .8 * sm(1.40, 1.14, p[:, 2]))))
    return {K: body + main + G, f"{K}@eye": eye, f"{K}@shut": shut}
