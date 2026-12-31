"""土用の主 コウテンジシ(kouten): 夏と冬の あいだを受けもつ、大地の獅子。骨組み(bones.py)に合わせて肉をつける。前 -Y、上 +Z
体のひびは金で継いである。たてがみは立ち岩の冠、背には古木。大地の姿(kouten2)では、古木に四つの季節が いちどに咲く"""
import numpy as np

import tsui_build as T_
from bones import RIG  # noqa: F401
from chara_parts import INK, hexc, tri
from chochi_build import glare, grade
from geo import A, nrm, path, sm
from starters_build import bv
from tsui_build import J, blade, brush, coat, lock, puppet, ringaround, tube_grid  # noqa: F401
from youkai_kit import FINER, decal, gem, melt, orb, out, oval, paint, tube

EARTH = dict(BODY=hexc("4e3222"), DEEP=hexc("20120e"), SUN=hexc("8a5428"), COL=[hexc(x) for x in ("4c4f5a", "5e6068", "3e404c", "6a6a72", "464650")], CAP=hexc("9d9ca4"), STONE=hexc("d8c298"), STAIN=hexc("6a4226"), GOLD=hexc("ffc03a"), LIT=hexc("fff0a8"), RIM=hexc("7a3f10"), MANE=hexc("a85e16"), TIP=hexc("ffc65a"),
             ROCK=[hexc(c) for c in ("4a3226", "7a5434", "5c4030", "a87c4a", "6a4a34", "c49a62", "7c5a3c")], MOSS=hexc("5f9a3c"), MOSS2=hexc("8fc24e"), JADE=hexc("2fbf8a"), EYE=hexc("28e0a0"), CLAW=hexc("e8d8b0"), MASK=hexc("8a5a30"))
HOLY = dict(COL=[hexc(x) for x in ("1c2a30", "24383c", "16222a", "2c4644", "1a2e34")], CAP=hexc("3fd8a0"), STONE=hexc("2a3c3e"), STAIN=hexc("0c1418"), BODY=hexc("1f2a2c"), DEEP=hexc("0c1216"), SUN=hexc("3c5a50"), GOLD=hexc("ffc42e"), LIT=hexc("fffbd8"), RIM=hexc("8a4a08"), MANE=hexc("e08a10"), TIP=hexc("fff0a0"),
            ROCK=[hexc(c) for c in ("14322e", "1f5c4e", "17443c", "2f8f74", "1a5044", "58c8a0", "24705c")], MOSS=hexc("48c878"), MOSS2=hexc("c8ff9a"), JADE=hexc("3affb0"), EYE=hexc("ffd23a"), CLAW=hexc("ffd86a"), MASK=hexc("2f4a44"))


def stone(a, b, r, rock, tip, m=7, turn=0., seed=0, flat=.72, out_=(0, -1, 0), n=11, seam=None):
    """立ち岩: 地層のしまがある、面のたった岩。先は苔か金"""
    a, b = A(a, float), A(b, float)
    rnd = np.random.default_rng(seed + 11)
    ax = nrm(b - a)
    v = nrm(A(out_, float) - ax * (A(out_, float) @ ax))
    u = np.cross(ax, v)
    t = np.linspace(0, 2 * np.pi, m, endpoint=False) + turn + rnd.uniform(-.12, .12, m)
    ks = np.linspace(0, 1, n)
    w = np.interp(ks, [0, .1, .35, .62, .84, 1], [.74, .92, 1., .88, .58, .10])
    lean = rnd.uniform(-.10, .10)
    g = []
    for i, k in enumerate(ks):
        j = 1 + rnd.uniform(-.035, .035)
        g.append([a + (b - a) * k + (u * (np.cos(q) * w[i] * j + lean * k * k) + v * np.sin(q) * w[i] * flat * j) * r for q in t])
    P, T = out(*tri(g))
    P2, T2 = P[T].reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3)
    nn = nrm(np.cross(P2[T2[:, 1]] - P2[T2[:, 0]], P2[T2[:, 2]] - P2[T2[:, 0]]))
    N = nrm(np.repeat(nn, 3, 0) * .62 + nrm(P2 - a - ((P2 - a) @ ax)[:, None] * ax) * .38)
    f = (P2 - a) @ (b - a) / ((b - a) @ (b - a))
    fc = np.repeat(f[T2].mean(1), 3)
    band = np.clip((fc * (n - 1)).astype(int) + seed, 0, None) % len(rock)
    lit = np.repeat(np.clip(.5 + .5 * nn @ nrm(A([-.35, -.55, .75])), 0, 1), 3)[:, None]
    C = A(rock)[band] * (.60 + .55 * lit)
    s = sm(.62, .96, f)[:, None]
    C = np.clip(C * (1 - s * .85) + A(tip) * (.8 + .3 * lit) * s * .85, 0, 1)
    R = [(P2, T2, C, .95, N)]
    if seam is not None:                                              # 金で継いだ、ひび
        z = [a + (b - a) * k + u * r * x + v * r * flat * .93 * np.interp(k, ks, w) for k, x in ((.06, .30), (.22, -.12), (.38, .22), (.55, -.10), (.70, .08))]
        R.append(gem(out(*tube(z, [.007, .011, .010, .008, .002], n=22, m=7, exact=True)), seam, .25, 0))
    return R


def column(a, b, r, col, cap, turn=0., slant=(0, 0, 0)):
    """柱状節理の石柱: 六角の柱。頭は平らで、かどが少し欠けている"""
    a, b = A(a, float), A(b, float)
    ax = nrm(b - a)
    u = nrm(np.cross(ax, [.13, .29, 1.] if abs(ax[2]) < .95 else [1., .2, 0]))
    v = np.cross(ax, u)
    L = np.linalg.norm(b - a)
    t = np.linspace(0, 2 * np.pi, 6, endpoint=False) + turn
    top = nrm(ax + A(slant))
    ring = lambda k, w: [a + ax * L * k + (u * np.cos(q) + v * np.sin(q)) * r * w - (ax * (((u * np.cos(q) + v * np.sin(q)) @ top) / (ax @ top)) * r * w if k > .5 else 0) for q in t]
    P, T = out(*tri([ring(0, .96), ring(max(.55, 1 - r * .30 / L), 1.), ring(1., .82), ring(1.001, .30)]))
    P2, T2 = P[T].reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3)
    n = nrm(np.cross(P2[T2[:, 1]] - P2[T2[:, 0]], P2[T2[:, 2]] - P2[T2[:, 0]]))
    k = np.repeat(np.clip(n @ top, 0, 1), 3)[:, None]
    lit = np.repeat(np.clip(.5 + .5 * n @ nrm(A([-.45, -.45, .75])), 0, 1), 3)[:, None]
    f = np.clip((P2 - a) @ ax / L, 0, 1)[:, None]
    C = A(col) * (.45 + .75 * lit) * (.62 + .46 * f)
    C = np.clip(C * (1 - sm(.55, .85, k)) + A(cap) * (.72 + .36 * lit) * sm(.55, .85, k), 0, 1)
    return P2, T2, C, .85, nrm(np.repeat(n, 3, 0) * .86 + nrm(P2 - a - ((P2 - a) @ ax)[:, None] * ax + ax * .2) * .14)


def cliff(o, d, R_, L, c, seed=0, r=.058, drop=.62, spread=.16, squash=1., gold=2, up=None):
    """石柱のかたまり: まん中ほど高い断崖。柱のあいだから、金がのぞく"""
    rnd = np.random.default_rng(seed + 5)
    o, d = A(o, float), nrm(A(d, float))
    e = nrm(np.cross(d, up if up is not None else [0, 1., .1]))
    h = np.cross(d, e)
    G = []
    N = int(np.ceil(R_ / (r * 1.74))) + 1
    for i in range(-N, N + 1):
        for j in range(-N, N + 1):
            x, y = r * 1.76 * (i + j * .5), r * 1.53 * j
            q = np.hypot(x, y / squash) / R_
            if q > 1:
                continue
            l = L * (1 - drop * q ** 1.4) * rnd.uniform(.80, 1.08)
            s = o + e * x + h * y
            ax = nrm(d + (e * x + h * y) / R_ * spread)
            moss = rnd.uniform() < .34
            G.append(column(s - ax * .05, s + ax * l, r, c["COL"][rnd.integers(5)], c["MOSS"] if moss else c["CAP"], rnd.uniform(-.1, .1), (e * rnd.uniform(-.35, .35) + h * rnd.uniform(-.35, .35))))
            if gold and (i + 2 * j) % (gold + 1) == 0:                # 柱のすき間に、光る金
                g = s + e * r * .90 + h * r * .52
                G.append(gem(out(*tube([g, g + ax * l * .45, g + ax * l * .82], [r * .13, r * .15, r * .03], n=5, m=6, exact=True)), c["GOLD"], .15, 0))
    return G


def crack(b, pts, w, c, face=-1):
    """金継ぎ: 濃いふち、金、白い芯。体から外れる点は、内がわへ寄せる"""
    y = 2. if face > 0 else -2.
    c0 = np.mean([p for p in pts], 0)
    for _ in range(12):
        q = path([(x, 0, z) for x, z in pts], 33)
        if all(b.ray_cast((x, y, z), (0, -y, 0))[0] is not None for x, _y, z in q):
            break
        pts = [tuple(A(p) + (c0 - A(p)) * .12) for p in pts]
    else:
        return []
    return [brush(b, (0, 0), pts, [w * .4, w, w * .75, w * .2], .0030, c["RIM"], 17, face), brush(b, (0, 0), pts, [w * .2, w * .68, w * .48, w * .1], .0065, c["GOLD"], 17, face), brush(b, (0, 0), pts, [w * .02, w * .24, w * .16, w * .02], .0095, c["LIT"], 17, face)]


def sidecrack(b, s, pts, w, c):
    """横腹の金継ぎ。pts: (奥ゆき y, 高さ z)"""
    q = path([(0, y, z) for y, z in pts], 19)
    H = [b.ray_cast((2. * s, y, z), (-s, 0, 0))[0] for _, y, z in q]
    H = [A(h) for h in H if h is not None]
    if len(H) < 5:
        return []
    k = np.linspace(0, 1, len(H))
    f = lambda m, up: gem(out(*tube([h + A([s * up, 0, 0]) for h in H], list(np.interp(k, [0, .3, .7, 1], [.3, 1, .75, .1]) * w * m), n=len(H), m=8, flat=.5, out=(s, 0, 0), exact=True)), c["RIM"] if m > .9 else c["GOLD"] if m > .4 else c["LIT"], .2, 0)
    return [f(1., -.002), f(.68, .003), f(.26, .008)]


def ear_of_rice(q, r, c, n=9):
    """稲穂: 軸のまわりに、金の粒"""
    Q = path(q, 40)
    R = [gem(out(*tube(q, [r * .30, r * .24, r * .16, r * .05][:len(q)], n=20, m=8, exact=True)), c["MANE"], .7, .2)]
    for i in range(n):
        k = .34 + .64 * i / (n - 1)
        p, d = Q[int(k * 39)], nrm(Q[min(39, int(k * 39) + 1)] - Q[int(k * 39) - 1])
        e = nrm(np.cross(d, [.3, 1., .2]))
        h = np.cross(d, e)
        for j in range(4):
            a = np.pi / 2 * j + i * .78
            v = e * np.cos(a) + h * np.sin(a)
            z = r * (1.05 - .5 * k)
            R.append(grade(gem(out(*tube([p + v * z * .25, p + v * z * .85 + d * z * .75, p + v * z * .75 + d * z * 2.0], [z * .20, z * .52, .003], n=5, m=6, exact=True)), c["GOLD"], .6, .2), lambda p_: (c["LIT"], .8 * sm(.2, 1.1, (p_ - p) @ d / (z * 2)))))
    return R


def bough(q, r, col, dark):
    P, T = out(*tube(q, r, n=26, m=16, exact=True))
    return [grade(g, lambda p: (dark, .65 * np.clip(np.sin(p[:, 2] * 46 + p[:, 0] * 30), 0, 1))) for g in paint(P, T, col, [], 1., .3)]


def cloud(c, r, cols, seed=0, petals=0, pc=None):
    """葉のかたまり: まるい雲。上は明るく、下は濃い"""
    rnd = np.random.default_rng(seed)
    c = A(c, float)
    S = [orb(c, (r, r * .85, r * .62), 18, 26)] + [orb(c + A([np.cos(a) * r * .72, np.sin(a) * r * .55, rnd.uniform(-.10, .24) * r]), (r * .52, r * .48, r * .42), 14, 20) for a in np.linspace(0, 2 * np.pi, 7, endpoint=False) + seed]
    P, T = melt(S, r * .055, 5, 640, 12)
    R = [grade(grade(g, lambda p: (cols[1], sm(c[2] - r * .1, c[2] + r * .55, p[:, 2]))), lambda p: (cols[2], .9 * sm(c[2] - r * .1, c[2] - r * .6, p[:, 2]))) for g in paint(P, T, cols[0], [], 1.1, .22)]
    b = bv(P, T)
    n = petals or 46                                                 # 面に、葉や花びらを重ねる
    for i in range(n):
        z, a = 1 - 1.75 * (i + .5) / n, i * 2.39996
        v = A([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z])
        h, m = b.ray_cast(tuple(c + v * 3), tuple(-v))[:2]
        if h is None:
            continue
        h, m = A(h), nrm(A(m))
        f = nrm(A([v[0], v[1], -.55]) - m * (A([v[0], v[1], -.55]) @ m) * .7)
        col = cols[1] if (i % 3 == 0 or z > .5) else cols[0]
        R.append(grade(gem(out(*tube([h - f * r * .10, h + f * r * .10 + m * r * .09, h + f * r * .30 + m * r * .05], [r * .07, r * .15, .002], n=5, m=5, flat=.35, out=m, exact=True)), col, .55, .2), lambda p: (pc[0] if pc and i % 2 == 0 else cols[1], .7 * sm(.0, r * .3, (p - h) @ f))))
    return R


def build(c, k_, holy=False):
    FINER[0] = True
    main = []
    earth = lambda G, z0=.75, z1=1.45, w=.62: [grade(grade(g, lambda p: (c["SUN"], w * sm(z0, z1, p[:, 2]))), lambda p: (c["DEEP"], .55 * sm(.95, .55, p[:, 2]))) for g in G]
    # 体: 前へはりだす大きな胸、しまった腰
    S = [orb((0, -.30, 1.16), (.46, .42, .50), 28, 38), orb((0, .06, 1.04), (.42, .44, .40), 24, 34), orb((0, .50, .94), (.37, .36, .37), 24, 32), orb((0, -.46, 1.36), (.38, .32, .36), 22, 30), orb((0, -.20, 1.42), (.34, .34, .24), 18, 26)]
    P, T = melt(S, .0145, 9, 4600, 14)
    b = bv(P, T)
    main += earth(paint(P, T, c["BODY"], [], 1.15, .32))
    for f, L in ((-1, [[(-.02, 1.16), (.05, 1.02), (-.03, .90), (.06, .76)], [(.05, 1.02), (.17, .96), (.22, .84), (.30, .80)], [(-.03, .90), (-.15, .86), (-.19, .74), (-.28, .70)]]), (1, [[(.02, 1.20), (-.06, 1.04), (.04, .90), (-.03, .74)], [(-.06, 1.04), (-.18, .98), (-.24, .86)], [(.04, .90), (.16, .88), (.22, .76)]])):
        for q in L:
            main += crack(b, q, .017, c, f)
    for s in (1, -1):
        for q in ([(-.10, 1.30), (.02, 1.16), (-.04, 1.02), (.10, .86), (.05, .74)], [(.02, 1.16), (.18, 1.18), (.30, 1.06), (.46, 1.10)], [(.10, .86), (.26, .92), (.36, .80), (.52, .86)]):
            main += sidecrack(b, s, q, .017, c)
    # 足: 柱のような前足。すねに岩のよろい、足先は大きな指とかぎ爪
    for n in ("fL", "fR", "bL", "bR"):
        s = 1 if n[1] == "L" else -1
        q = J("kouten", n)
        w = (.235, .165, .135, .150) if n[0] == "f" else (.255, .165, .122, .140)
        P, T = melt([tube(q, w, n=26, m=22, exact=True), orb(q[0], (w[0] * .96, w[0] * 1.22, w[0] * 1.24), 16, 22), orb(q[1], (w[1] * 1.08,) * 3, 14, 20), orb(q[3] + [0, -.05, .02], (.165, .185, .085), 14, 22)], .0105, 7, 2000, 12)
        P = np.c_[P[:, :2], np.maximum(P[:, 2], .004)]
        bl = bv(P, T)
        main += earth(paint(P, T, c["BODY"], [], 1.1, .32), .5, 1.3, .55)
        x0 = q[1][0]
        main += crack(bl, [(x0 + .05 * s, q[1][2] + .26), (x0 - .03 * s, q[1][2] + .14), (x0 + .05 * s, q[1][2] + .03)], .013, c, -1 if n[0] == "f" else 1)
        for d in (-1, 0, 1):                                          # 三本の太い指と、かぎ爪
            o = q[3] + A([d * .100, -.110 + abs(d) * .035, -.005])
            g = out(*orb(o, (.066, .105, .068), 14, 20))
            g = (np.c_[g[0][:, :2], np.maximum(g[0][:, 2], .004)], g[1])
            main += earth(paint(*g, c["BODY"], [], 1., .3), .02, .3, .5)
            main.append(grade(gem(out(*tube([o + [0, -.065, .030], o + [d * .010, -.135, .036], o + [d * .020, -.190, -.040]], [.030, .032, .003], n=14, m=12, exact=True)), c["CLAW"], .9, .35), lambda p: (c["RIM"], .7 * sm(o[1] - .10, o[1] - .05, p[:, 1]))))
        fr = A([0, -1., 0]) if n[0] == "f" else A([0, 1., 0])
        for i in range(26 if n[0] == "b" else 12):                    # ももと肩の毛なみ
            z = q[0][2] + (.24 if n[0] == "b" else .0) - (i // 5) * .115
            a = (-1.15 + (i % 5) * .56 + (i // 5 % 2) * .26) if n[0] == "b" else (-.9 + (i % 5) * .45)
            d = A([s * np.cos(a), np.sin(a), 0])
            h, m = bl.ray_cast(tuple(A([q[0][0], q[0][1], z]) + d * 1.2), tuple(-d))[:2]
            if h is None:
                continue
            h, m = A(h), A(m)
            f = nrm(A([0, .30, -1.]) - m * (A([0, .30, -1.]) @ m))
            main.append(lock(h - f * .05 - m * .012, h + f * .23 + m * .030, .070, c["BODY"] * .8, c["MANE"] * .8 + c["TIP"] * .2, m * .030, .42, tuple(m), 7, 6, .55))
        for i, x in enumerate((-.105, -.035, .035, .105)):             # すねに ならぶ石柱
            p = q[2] + A([x, 0, -.02]) + fr * (w[2] * .92 - abs(x) * .55)
            h_ = q[1] + A([x * 1.25, 0, 0]) + fr * (w[1] * .98 - abs(x) * .45) + [0, 0, (.17, .24, .20, .12)[i if s > 0 else 3 - i]]
            main.append(column(p, h_, .040, c["COL"][i], c["CAP"] if i % 2 else c["MOSS"], .3, (0, fr[1] * .5, 0)))
        main += cliff(q[1] + A([s * w[1] * .55, .02, .02]), (s * .75, .12, .8), .10, .27, c, i, .036, .4, .2, 1., 2)
        for k in range(5):                                            # ひじ・かかとの毛
            x = (k - 2) * .045
            main.append(lock(q[1] + [x, -fr[1] * w[1] * .72, .10 - abs(x)], q[1] + [x * 1.7, -fr[1] * (w[1] + .13), -.20 - .03 * (k % 2)], .050, c["BODY"], c["TIP"], (0, -fr[1] * .05, 0), .55, (0, -fr[1], 0), 9, 8, .6))
        main.append(ringaround(q[2] + [0, .0, -.035], q[3] - q[2] + A([0, 0, -.3]), w[2] * 1.12, .021, c["GOLD"]))
    # 背と肩の岩板: 大地の層が、せり上がって重なる
    for s in (1, -1):
        main += cliff((.36 * s, -.16, 1.34), (.90 * s, -.02, .80 if not holy else .95), .25, .62 if not holy else 1.05, c, 1, .068, .58, .34, 1., 2)      # 肩の断崖
        main += cliff((.40 * s, -.10, 1.16), (1. * s, -.05, .22), .17, .42 if not holy else .66, c, 7, .060, .5, .34)
        main += cliff((.27 * s, .40, 1.14), (.70 * s, .30, .90), .185, .33, c, 2, .050, .55, .30)
    main += cliff((0, .30, 1.30), (0, .25, 1.), .20, .26, c, 3, .052, .4, .3)
    main += cliff((0, .62, 1.12), (0, .65, .85), .18, .28, c, 4, .050, .5, .3)
    lo = lambda z: c["DEEP"] * .35 + c["BODY"] * .65
    rows = [(y, np.linspace(.98, 2.0, 5) - (.09 if i % 2 else 0), .29, .082, lo, lambda z: c["MANE"] * .75 + c["TIP"] * .25, .014) for i, y in enumerate(np.linspace(.74, -.12, 7))]
    main += coat(b, 1.02, rows)                                       # 横腹の毛なみ
    # 胸の、穂の毛。段ごとに流れる
    for row, (z, n, l, r, w0) in enumerate(((1.02, 7, .34, .070, .30), (1.16, 9, .36, .074, .36), (1.30, 11, .36, .076, .42))):
        for k in range(n):
            x = (k - (n - 1) / 2) / ((n - 1) / 2) * w0
            h = b.ray_cast((x, -2., z - .25 * x * x), (0, 1, 0))[0]
            if h is None:
                continue
            h = A(h)
            main.append(lock(h + [0, .03, .06], h + [x * .16, -.050 + .22 * abs(x), -l * (1 - .55 * abs(x) / w0) * (1 + .10 * (k % 2))], r, c["MANE"], c["TIP"], (0, -.045, 0), .52, (0, -1, 0), 9, 8, .7))
    for k in range(17):                                               # お尻の毛
        x, z = ((k % 6) - 2.5 + .5 * (k // 6 % 2)) * .115, 1.10 - (k // 6) * .15
        h = b.ray_cast((x, 2., z), (0, -1, 0))[0]
        if h is not None:
            h = A(h)
            main.append(lock(h + [0, -.03, .05], h + [x * .4, .07, -.27], .078, c["BODY"] * .8, c["MANE"] * .8 + c["TIP"] * .2, (0, .05, 0), .5, (0, 1, 0), 8, 7, .6))
    # 尾: 大きな稲穂
    q = J("kouten", "tail")
    main += earth(paint(*out(*tube(q, [.085, .062, .050, .030], n=24, m=16, exact=True)), c["BODY"], [], .95, .3), .9, 1.6)
    for k in range(3):
        main.append(ringaround(q[1] + (q[2] - q[1]) * (.2 + .22 * k), q[2] - q[1], .066 - .004 * k, .012, c["GOLD"]))
    for k in range(11):
        t = 2 * np.pi * k / 11
        e = A([np.sin(t), np.cos(t) * .8, 0])
        main.append(lock(q[2] + e * .02 + [0, 0, -.02], q[3] + e * .22 + [0, .02, -.05 + .16 * (k % 3) / 2], .066, c["MANE"], c["TIP"], e * .135, .6, e, 12, 10, .75))
    for k in range(5):
        t = 2 * np.pi * k / 5 + .3
        e = A([np.sin(t), np.cos(t), 0])
        main += ear_of_rice([q[2] + e * .03, q[2] + e * .15 + [0, 0, .24], q[3] + e * .17 + [0, 0, .02], q[3] + e * .30 + [0, .02, .14]], .050, c, 6)
    # 背の古木: ねじれた幹と、まるい苔の葉
    tr = J("kouten", "tr")
    wood, wd = hexc("7a5236") if not holy else hexc("8a5a34"), c["DEEP"]
    main += bough([tr[0] - [0, 0, .12], tr[0] + [.05, .02, .16], tr[1] + [.02, 0, .02], tr[2] * .5 + tr[1] * .5 + [.03, 0, 0], tr[2]], [.165, .115, .088, .066, .045], wood, wd)
    for a in range(6):
        t = a * np.pi / 3
        main += bough([tr[0] + [0, 0, .10], tr[0] + [np.sin(t) * .15, np.cos(t) * .15, .02], tr[0] + [np.sin(t) * .27, np.cos(t) * .27, -.12]], [.060, .046, .012], wood, wd)
    arms = [(tr[1] + [0, 0, -.06], (.36, .02, .12), (.56, .06, .30)), (tr[1] + [0, 0, .06], (-.34, .04, .10), (-.58, .02, .26)), (tr[1] + [0, 0, .26], (.20, .14, .16), (.32, .22, .38)), (tr[1] + [0, 0, .30], (-.20, .12, .18), (-.30, .16, .42))]
    for o, d1, d2 in arms:
        main += bough([o, o + A(d1) * .55, o + A(d1) + [0, 0, .02], o + A(d2)], [.052, .040, .032, .018], wood, wd)
    if not holy:
        for i, (o, _, d2) in enumerate(arms):
            main += cloud(o + A(d2) + [0, 0, .03], .25 if i < 2 else .20, (c["MOSS"], c["MOSS2"], hexc("2f5a2a")), i)
        main += cloud(tr[2] + [0, .02, .09], .25, (c["MOSS"], c["MOSS2"], hexc("2f5a2a")), 9)
    body, main = main, []
    # 首と、たてがみ
    P, T = melt([orb((0, -.46, 1.42), (.33, .30, .34), 20, 28), orb((0, -.62, 1.62), (.29, .26, .29), 20, 28)], .0120, 7, 1500, 12)
    main += earth(paint(P, T, c["BODY"], [], 1., .3))
    HC = A([0, -.66, 1.68])
    rnd = np.random.default_rng(4)
    for ring_, (n, r0, l, r, y) in enumerate(((17, .235, .32, .070, -.12), (17, .255, .50, .086, -.02), (15, .260, .66, .094, .10), (13, .25, .74, .100, .22))):   # たてがみ: 顔から後ろへ、そして下へ、重く流れる
        for k in range(n):
            t = 2 * np.pi * (k + .5 * (ring_ % 2)) / n
            e = A([np.sin(t), 0, np.cos(t)])
            low = np.clip(.35 - np.cos(t), 0, 1.35) / 1.35
            o = HC + e * r0 * A([1.0, 1, 1.02]) + [0, y, 0]
            ll = l * rnd.uniform(.82, 1.18) * (.62 + .62 * low)
            f = nrm(e * A([1., 1, 1.]) + A([.22 * np.cos(t * 7 + ring_) * (1 - low), .62 * (1 - low), -1.15 * low * abs(np.sin(t)) - .10]))
            rr_ = r * (.62 + .38 * low)
            ll *= 1 + .35 * (1 - low)
            tip = o + f * ll
            main.append(grade(lock(o - e * .06, tip, rr_, c["MANE"], c["TIP"], e * .075 * (1 + low) + A([0, -.045 * low, .02]), .50, (0, -1, .2), 10, 8, .8), lambda p: (c["DEEP"], .62 * sm(ll * .42, 0, np.linalg.norm(p - o, axis=1)))))
    # 石柱の冠: 後光のように立つ断崖。まん中へ向かって段々に高くなる
    for lay, (n, r0, y0, back, k_, rr) in enumerate(((17, .30, .08, .08, .60, .076), (19, .32, .20, .16, .82, .080), (17, .30, .33, .26, 1.02, .088), (15, .28, .47, .42, .82, .084))):
        for k in range(n):
            u = (k - (n - 1) / 2) / ((n - 1) / 2)
            t = u * 1.80
            e = A([np.sin(t), 0, np.cos(t)])
            pk = .50 + .42 * np.exp(-(t / .62) ** 2) + .14 * np.exp(-((abs(t) - 1.02) / .16) ** 2) + .14 * np.exp(-((abs(t) - 1.62) / .18) ** 2)
            l = pk * k_ * (1.04 if k % 2 == (n // 2) % 2 else .93) * rnd.uniform(.95, 1.05) * 1.06
            o = HC + e * r0 + [0, y0, .02]
            d = nrm(e + A([0, back, 0]))
            main.append(column(o - d * .06, o + d * l, rr, c["COL"][rnd.integers(5)], c["MOSS"] if rnd.uniform() < .18 else c["CAP"], rnd.uniform(-.15, .15) + t, (e[2] * rnd.uniform(-.35, .35), -.45, -e[0] * rnd.uniform(-.35, .35))))
            for sg in (1, -1) if k == n // 2 else (np.sign(u),):       # 柱のすき間の、光る金
                g = o + A([np.cos(t), 0, -np.sin(t)]) * rr * 1.02 * sg + [0, -rr * .70, 0]
                main.append(gem(out(*tube([g, g + d * l * .5, g + d * l * .88], [.020, .021, .004], n=6, m=6, exact=True)), c["GOLD"] * .7 + c["LIT"] * .3, .15, 0))
    # 頭: 石の面をつけた獅子。この顔は作者の承認ずみ（形・目・色を変えない）
    S = [orb((0, -.80, 1.70), (.250, .225, .225), 26, 36), orb((0, -.96, 1.585), (.190, .170, .128), 22, 30), orb((0, -1.055, 1.565), (.120, .092, .098), 18, 26), orb((.118, -1.000, 1.540), (.098, .110, .080), 16, 22), orb((-.118, -1.000, 1.540), (.098, .110, .080), 16, 22), orb((.150, -.930, 1.800), (.110, .080, .058), 14, 20), orb((-.150, -.930, 1.800), (.110, .080, .058), 14, 20), orb((0, -.935, 1.83), (.190, .090, .080), 18, 26), orb((0, -.985, 1.72), (.066, .100, .100), 14, 20)]
    P, T = melt(S, .0085, 6, 5200, 14)
    b3 = bv(P, T)
    main += [grade(grade(g, lambda p: (c["STAIN"], .80 * np.exp(-((np.abs(p[:, 0]) - .125) / .075) ** 2 - ((p[:, 2] - 1.715) / .050) ** 2))), lambda p: (c["STAIN"], .62 * sm(1.60, 1.46, p[:, 2]))) for g in paint(P, T, c["STONE"], [], 1.25, .36)]
    for q in ([(.205, 1.86), (.150, 1.79), (.172, 1.71), (.128, 1.64), (.165, 1.575)], [(.128, 1.64), (.070, 1.625), (.045, 1.60)], [(-.10, 1.895), (-.135, 1.835), (-.19, 1.80)], [(-.20, 1.63), (-.145, 1.60), (-.150, 1.55)]):
        main += crack(b3, q, .0095, c)                                # 面のひびを、金で継いだあと
    eye, shut = glare(b3, .130, 1.716, .070, .036, .006, .62, c["EYE"], hexc("f4fff0"))
    for s in (1, -1):
        main += [brush(b3, (0, 0), [(.055 * s, 1.665), (.120 * s, 1.655), (.205 * s, 1.70)], [.003, .011, .003], .006, c["DEEP"], 21), brush(b3, (0, 0), [(.070 * s, 1.632), (.140 * s, 1.610), (.215 * s, 1.655)], [.001, .004, .001], .004, c["STAIN"], 21)]
        main += blade((.030 * s, -1.040, 1.765), (.310 * s, -.850, 1.905), .056, .050, (0, -.4, .9), c["GOLD"], .35, 18, 14, .85, 1.0, .35)      # 金のまゆ
        main += blade((.050 * s, -1.010, 1.815), (.300 * s, -.820, 2.010), .046, .040, (0, -.4, .9), c["COL"][1], .3, 16, 12, .8, .9, .35)
        main += [decal(b3, (.050 * s, 1.560), oval(.024, .015, 20) @ A([[.9, .4 * s], [-.4 * s, .9]]), .010, INK, rings=2)]
        main.append(brush(b3, (0, 0), [(.004 * s, 1.520), (.045 * s, 1.488), (.110 * s, 1.492), (.165 * s, 1.535)], [.005, .009, .007, .002], .006, INK, 25))
        main.append(gem(out(*tube([(.092 * s, -1.045, 1.470), (.105 * s, -1.095, 1.515), (.112 * s, -1.125, 1.655)], [.034, .031, .003], n=14, m=12, exact=True)), c["CLAW"], .95, .3))    # 下からの牙
        e0, e1 = J("kouten", "earL" if s > 0 else "earR")
        main += [lock(e0, e1 + [.05 * s, 0, .05], .078, c["BODY"], c["MANE"], (0, 0, .02), .45, (0, -1, 0), 12, 14, 1.), lock(e0 + [.015 * s, -.034, 0], e1 + [.03 * s, -.032, .01], .044, c["DEEP"], c["SUN"], (0, 0, .02), .3)]
        for k in range(5):                                            # ほおの毛
            main.append(lock((.195 * s, -.86, 1.64 - .045 * k), ((.36 - .025 * k) * s, -.80 + .012 * k, 1.60 - .10 * k), .040, c["MANE"], c["TIP"], (.03 * s, -.05, 0), .55, (0, -1, 0), 10, 9, .65))
    main.append(gem(out(*orb((0, -1.128, 1.592), (.060, .036, .036), 14, 20)), c["DEEP"], 1., .35))
    # ひたいの紋: ひし形の金に、四つの季節の玉
    dia = A([(0, .088), (.050, 0), (0, -.088), (-.050, 0)])
    dia = np.concatenate([np.linspace(dia[i], dia[(i + 1) % 4], 8, endpoint=False) for i in range(4)])
    ct = (0, 1.822)
    main += [decal(b3, ct, dia * 1.22, .010, c["RIM"], rings=2), decal(b3, ct, dia, .016, c["GOLD"], rings=2), decal(b3, ct, dia * .60, .021, c["JADE"], rings=2)]
    for (x, z), col in zip(((0, .118), (.082, 0), (0, -.118), (-.082, 0)), ("ff9ac0", "4fc86a", "ff6a2a", "eaf6ff")):
        h = b3.ray_cast((x, -2., ct[1] + z), (0, 1, 0))[0]
        if h is not None:
            main.append(gem(orb(A(h) + [0, -.008, 0], (.020, .015, .020), 10, 14), hexc(col), .8, .2))
    # 下あごと、穂のひげ
    P, T = melt([orb((0, -.985, 1.440), (.118, .125, .058), 16, 24), orb((0, -.85, 1.470), (.13, .12, .07), 14, 20)], .0075, 5, 1000, 10)
    main += [grade(g, lambda p: (c["DEEP"], np.full(len(p), .5))) for g in paint(P, T, c["MASK"], [], 1.1, .3)]
    for k in range(7):
        x = (k - 3) * .034
        main.append(lock((x, -1.010 + abs(x) * .5, 1.420), (x * 1.9, -.985 + abs(x) * .8, .97 + abs(k - 3) * .085), .046, c["MANE"], c["TIP"], (x * .4, -.055, 0), .6, (0, -1, 0), 12, 10, .75))
    main.append(ringaround((0, -1.030, 1.262), (0, .1, 1), .070, .017, c["GOLD"]))
    HO = A([0, -.60, 1.50])
    grow = lambda G: [((g[0] - HO) * 1.27 + HO + A([0, -.07, .05]), *g[1:]) for g in G]
    return body, grow(main), grow(eye), grow(shut), arms, tr


def kouten():
    body, head, eye, shut, _, _ = build(EARTH, 1.)
    return {"kouten": body + head, "kouten@eye": eye, "kouten@shut": shut}


def kouten2():
    """大地の姿: 黒曜の体に金が走り、岩の冠は翡翠になる。古木には 春・夏・秋・冬が いちどに咲く"""
    c = HOLY
    body, head, eye, shut, arms, tr = build(c, 1., True)
    m = body + head
    SPR, SUM, AUT, WIN = (hexc("ff9ac4"), hexc("ffdcec"), hexc("d8508c")), (hexc("3fc060"), hexc("b8f070"), hexc("14783c")), (hexc("ff6a1e"), hexc("ffc83a"), hexc("b8241c")), (hexc("cfe8ff"), hexc("ffffff"), hexc("7fb0ec"))
    for i, (cols, x, y, z, r, pc) in enumerate(((SPR, -1.12, .40, 2.28, .34, (hexc("fff4fa"), hexc("ffd84a"))), (SUM, -.62, .46, 2.92, .36, (hexc("fff6a0"), hexc("ff9a2a"))), (AUT, .62, .46, 2.92, .36, (hexc("ffe27a"), hexc("d8301c"))), (WIN, 1.12, .40, 2.28, .34, (hexc("ffffff"), hexc("7fd0ff"))))):
        s = tr[1] + A([0, 0, .12 * (i % 3 != 0)])
        m += bough([s, (s + A([x, y, z])) / 2 + [0, .02, -.03], A([x, y, z]) - [0, 0, .06]], [.066, .048, .026], hexc("8a5a34"), c["DEEP"])
        m += cloud((x, y, z), r, cols, i, 54, pc) + cloud((x * 1.26, y + .06, z - .26), r * .66, cols, i + 5, 34, pc)
    m += cloud(tr[2] + [0, .06, 1.02], .27, (hexc("ffd23a"), hexc("fffbd0"), hexc("e08a1a")), 3)
    m += bough([tr[2] - [0, 0, .05], tr[2] + [0, .04, .5], tr[2] + [0, .06, .92]], [.048, .036, .024], hexc("8a5a34"), c["DEEP"])
    # うしろの輪: うかぶ大地のかけら。四方に、季節の玉
    fl = []
    o = A([0, .98, 2.02])
    fl += [ringaround(o, (0, 1, 0), .98, .026, c["GOLD"], 80, 9, .9), ringaround(o, (0, 1, 0), .84, .011, c["LIT"], 80, 8, .6)]
    for k in range(12):
        t = 2 * np.pi * k / 12
        e = A([np.sin(t), 0, np.cos(t)])
        if k % 3 == 0:
            col = (SUM[0], AUT[0], WIN[0], SPR[0])[k // 3]
            fl += [gem(orb(o + e * 1.02, (.105,) * 3, 16, 22), col, 1., .3), ringaround(o + e * 1.02, (0, 1, 0), .135, .016, c["GOLD"], 30, 8, .8)]
            fl += cliff(o + e * 1.15, e, .10, .34, c, k, .036, .45, .25, 1., 2)
        else:
            fl += cliff(o + e * 1.06, e, .085, .22, c, k, .034, .45, .25, 1., 2)
    return {"kouten2": m, "kouten2@eye": eye, "kouten2@shut": shut, "kouten2@float": fl}
