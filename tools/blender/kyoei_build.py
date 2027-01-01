"""巨影 イワトザシ(iwato): 島の岩戸をとじたまま ねむり、山になった巨人。骨組み(bones.py)に合わせて肉をつける。前 -Y、上 +Z
大きな丸い岩だけで作る。山の背・つき出た頭・巨大な両手。飾りは、ひたいの金の錠と、朱の門の口だけ。仲間にはならない"""
import numpy as np

from chara_parts import INK, hexc, tri  # noqa: F401
from chochi_build import glare, grade
from youkai_kit import decal
from geo import A, nrm, sm
from starters_build import bv
from tsui_build import J
from youkai_kit import FINER, gem, melt, orb, out, paint, soft, tube

C = dict(BODY=hexc("3a4f9a"), DEEP=hexc("12173a"), SUN=hexc("7f9be4"), MOSS=hexc("5fae34"), MOSS2=hexc("b6e45c"), MOSS3=hexc("2f6a34"),
         RED=hexc("e2452a"), RED2=hexc("8c1e16"), FIRE=hexc("ff6a1e"), LIT=hexc("ffe27a"), KIN=hexc("ffc23a"), KIN2=hexc("a8620e"), EYE=hexc("ff9a1e"))


def super_(c, r, p, n=16, m=24):
    """かどの丸い箱のような玉"""
    P, T = orb((0, 0, 0), (1, 1, 1), n, m)
    return np.sign(P) * np.abs(P) ** p * A(r, float) + A(c, float), T


def rock(P, T, top, c=C, sun=(.9, 2.3, .55), deep=(.9, .15, .7), thick=.045, line=1.5):
    """なめらかな岩。top(場所, 向き)が正の所に、ふっくらした苔をかぶせる"""
    from mathutils.kdtree import KDTree
    P = np.c_[P[:, :2], np.maximum(P[:, 2], .006)]
    N = soft(P, T, 6)
    m = top(P, N)
    P = P + N * (thick * sm(-.02, .10, m))[:, None]
    kd = KDTree(len(P))
    for i, p in enumerate(P):
        kd.insert(p, i)
    kd.balance()

    def zone(q):
        return -np.array([sum(m[i] / (d + 1e-4) for _, i, d in h) / sum(1 / (d + 1e-4) for _, i, d in h) for h in (kd.find_n(x, 3) for x in q)])
    G = paint(P, T, c["BODY"], [(zone, c["MOSS"])] if (m > 0).any() else [], line, .36)
    R = []
    for i, g in enumerate(G):
        if i == 0 and len(G) > 1:
            R.append(grade(grade(g, lambda p: (c["MOSS2"], .8 * sm(sun[0], sun[1] + .2, p[:, 2]))), lambda p: (c["MOSS3"], .5 * sm(1.2, .5, p[:, 2]))))
        else:
            R.append(grade(grade(g, lambda p: (c["SUN"], sun[2] * sm(sun[0], sun[1], p[:, 2]))), lambda p: (c["DEEP"], deep[2] * sm(deep[0], deep[1], p[:, 2]))))
    return R


def boulder(c, r, seed, cut=.80, k=11, n=30, m=42, s=1, flat=()):
    """丸岩: 玉を、いくつもの広い面で けずる。ふちは、あとで なめらかにする。s=-1 で左右を逆に"""
    rnd = np.random.default_rng(seed)
    P, T = orb((0, 0, 0), (1, 1, 1), n, m)
    D = [nrm(A(d, float)) for d in flat] + [nrm(rnd.normal(size=3)) for _ in range(k)]
    for d in D:
        P = P - np.maximum(P @ d - cut * rnd.uniform(.94, 1.08), 0)[:, None] * d
    if s < 0:
        P, T = P * [-1, 1, 1], T[:, ::-1]
    return P * A(r, float) + A(c, float), T


def iwato():
    FINER[0] = True
    K = "iwato"
    c = C
    wob = lambda p, f=5.: .09 * np.sin(p[:, 0] * f + 1.3) + .06 * np.sin(p[:, 0] * f * 2.1 + p[:, 1] * f) + .05 * np.sin(p[:, 1] * f * 1.7)
    bare = lambda p, n: -np.ones(len(p))
    one = lambda B, vox=.022, it=5, faces=1800, **k: (lambda q: (rock(*q, k.pop("top", bare), **k), q))(melt(B if isinstance(B, list) else [B], vox, it, faces, 6))
    body = []
    # 山: 背の大岩・腹の大岩
    g, (P, T) = one([boulder((0, .46, 2.16), (1.50, .84, 1.50), 7, .84, 13, 44, 60, flat=((0, -1, .1),))], .028, 6, 4200, top=lambda p, n: 1.25 * sm(1.9, 3.2, p[:, 2] + 1.6 * wob(p) + .25 * np.abs(p[:, 0])) - .62 + .35 * sm(.2, .9, p[:, 1]))
    body += g
    g, (P, T) = one([boulder((0, .12, .95), (.98, .70, .74), 12, .86, 9, 34, 48, flat=((0, -1, 0),))], .026, 6, 2600, sun=(.8, 1.8, .4))
    body += g
    # 腕: 肩の岩、ひじ、下へいくほど太い ひじ先の岩、こぶしの岩
    for n_, s in (("armL", 1), ("armR", -1)):
        q = J(K, n_)
        body += one(boulder(q[0] + [0, .04, .10], (.66, .60, .66), 21, .82, 10, s=s), .022, 5, 2000, top=lambda p, n: n[:, 2] - .48 + wob(p, 6.))[0]
        body += one(boulder((q[0] + q[1]) / 2 + [.02 * s, 0, -.10], (.42, .42, .54), 24, .86, 8, 24, 34, s=s), .022, 5, 900, sun=(.9, 2.2, .2), deep=(1.9, .7, .7))[0]
        body += one(boulder((q[1] * .45 + q[2] * .55) + [0, .02, .02], (.56, .56, .70), 27, .83, 10, s=s, flat=((0, -.6, .8),)), .022, 5, 2200, sun=(.5, 1.7, .55), deep=(.9, .25, .6))[0]
        h = q[3]
        F = [boulder(h + [0, .08, .16], (.60, .50, .46), 31, .84, 8, s=s, flat=((0, 0, 1), (0, -1, 0)))]
        body += one(F, .019, 4, 1700, sun=(.1, .7, .6), deep=(.4, 0., .6))[0]
        for i, (dx, l) in enumerate(((-.39, .40), (0, .47), (.39, .40))):       # 太い3本の指は、それぞれ大きな四角い岩
            P, T = super_((0, 0, 0), (.190, .220, .270), .52, 18, 26)
            body += one((P + h + [dx, -l, .06], T), .015, 3, 620, sun=(.02, .42, .6), deep=(.2, -.05, .5))[0]
        P, T = super_((0, 0, 0), (.150, .250, .175), .56, 16, 24)
        body += one((P + h + [-.66 * s, .04, -.06], T), .015, 3, 460, sun=(.02, .4, .5), deep=(.2, -.05, .5))[0]
    for n_, s in (("legL", 1), ("legR", -1)):                         # 足: 山のすそ
        q = J(K, n_)
        body += one(boulder(q[2] + [0, .02, .08], (.42, .46, .42), 35, .84, 8, 26, 36, s=s), .022, 5, 1300, sun=(.4, 1.2, .3), deep=(.8, .1, .6))[0]
    main = []
    # 頭: 大岩がひとつ。ひさしのような まゆの岩の下で、火の目が光る
    g, (P, T) = one([boulder((0, -.52, 1.98), (.74, .60, .58), 41, .85, 9, 38, 52, flat=((0, -1, 0), (0, -.7, .7))), boulder((0, -.46, 1.70), (.66, .42, .26), 43, .86, 6)], .020, 7, 3600, top=lambda p, n: n[:, 2] - .56 + wob(p, 5.5) - .7 * sm(-.70, -.95, p[:, 1]), sun=(1.6, 2.5, .6), deep=(1.9, 1.4, .5))
    b3 = bv(P, T)
    main += [grade(x, lambda p: (c["DEEP"] * .7, .85 * np.exp(-((np.abs(p[:, 0]) - .28) / .26) ** 4 - ((p[:, 2] - 1.87) / .10) ** 2) * (p[:, 1] < -.75))) for x in g]
    for s in (1, -1):                                                 # まゆ: 左右に1つずつの、つり上がった大岩
        Q, t = super_((0, 0, 0), (.345, .17, .125), .36, 20, 34)
        k = .34 * s
        Q = np.c_[Q[:, 0] * np.cos(k) - Q[:, 2] * np.sin(k), Q[:, 1] + .42 * np.maximum(np.abs(Q[:, 0] + .30 * s) - .2, 0) ** 2, Q[:, 0] * np.sin(k) + Q[:, 2] * np.cos(k)]
        h = b3.ray_cast((.30 * s, -3, 2.06), (0, 1, 0))[0]
        main += one((Q + [.325 * s, h[1] - .05, 2.060], t), .013, 2, 900, sun=(1.9, 2.25, .7), deep=(2.05, 1.9, .5))[0]
    _, shut = glare(b3, .290, 1.870, .17, .070, .004, .40, c["EYE"], c["LIT"])
    eye = []
    t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    for s in (1, -1):
        L = lambda g: np.c_[g * .200 * np.sin(t), np.minimum(g * .085 * np.cos(t), -.004 + .36 * s * g * .200 * np.sin(t) + (g - 1) * .05)]
        eye += [decal(b3, (.290 * s, 1.868), L(1.2), .012, hexc("8c1e10")), decal(b3, (.290 * s, 1.868), L(1.), .024, c["FIRE"]), decal(b3, (.283 * s, 1.862), L(.68), .036, c["LIT"]), decal(b3, (.276 * s, 1.858), L(.34), .048, hexc("fffbe6"))]
    # ひたいの錠前: 金の丸い板と、火のともった鍵穴
    h = b3.ray_cast((0, -3, 2.26), (0, 1, 0))[0]
    f = nrm(A([0, -1., .38]))
    o = A(h) + f * .03
    u = A([1., 0, 0])
    v = nrm(np.cross(u, f))
    v = v if v[2] > 0 else -v

    def disc(r, d, th):
        P_, T_ = orb((0, 0, 0), (1, 1, 1), 20, 48)
        return o + u * P_[:, :1] * r + v * P_[:, 1:2] * r + f * (np.sign(P_[:, 2:]) * np.abs(P_[:, 2:]) ** .5 * th + d), T_
    pt = lambda x, z, d: o + u * x + v * z + f * d
    main += [gem(disc(.270, .000, .085), c["KIN2"], 1.3, .3), gem(disc(.235, .040, .070), c["KIN"], .9, .34), gem(disc(.140, .078, .050), c["RED2"], .9, .3)]
    main += [gem(orb(pt(0, .035, .128), (.060, .020, .060), 14, 22), c["FIRE"], .4, 0), gem(out(*tube([pt(0, .02, .126), pt(0, -.095, .118)], [.026, .048], n=8, m=16, flat=.45, out=f, exact=True)), c["FIRE"], .4, 0),
             gem(orb(pt(0, .035, .142), (.036, .016, .036), 12, 18), c["LIT"], 0, 0), gem(out(*tube([pt(0, .02, .140), pt(0, -.080, .132)], [.013, .028], n=8, m=14, flat=.45, out=f, exact=True)), c["LIT"], 0, 0)]
    # 門の わく: 上の はりは頭につき、左右の柱と しきいは下あごにつく
    bend = lambda P_: np.c_[P_[:, 0], P_[:, 1] + .30 * P_[:, 0] ** 2, P_[:, 2]]
    block = lambda c_, r_, p, **k: one((lambda q: (bend(q[0]), q[1]))(super_(c_, r_, p, 22, 36)), .013, 2, 900, **k)[0]
    main += block((0, -.990, 1.712), (.560, .190, .080), .30, sun=(1.60, 1.95, .55), deep=(1.74, 1.60, .5))
    # 口の中: 地の火
    # 上は頭に、下はあごにつく。大きく口をあけると、あいだ全部が火になる
    hot = lambda y, z, ry, rz: grade(gem(super_((0, y, z), (.43, ry, rz), .4, 20, 32), c["FIRE"], 0, .0), lambda p: (c["LIT"], .9 * np.exp(-(p[:, 0] / .28) ** 2 - ((p[:, 2] - z) / (rz * 1.2)) ** 2)))
    main.append(hot(-.66, 1.525, .28, .205))
    # 下あご: 朱ぬりの とびらが2枚。太い金の かんぬき1本で、とじている
    G = one(boulder((0, -.50, 1.24), (.72, .50, .26), 47, .86, 7, 28, 42, flat=((0, 0, -1),)), .019, 5, 1400, sun=(1.3, 1.8, .3), deep=(1.5, 1.1, .6))[0]
    G.append(hot(-.60, 1.49, .30, .085))
    G += block((0, -.960, 1.130), (.600, .190, .085), .32, sun=(1.05, 1.4, .5), deep=(1.16, 1.0, .5))
    for s in (1, -1):
        G += block((.535 * s, -.975, 1.415), (.110, .190, .255), .32, sun=(1.2, 1.7, .5), deep=(1.35, 1.1, .5))
        Q, T = super_((.213 * s, -1.040, 1.425), (.207, .080, .232), .16, 30, 48)
        G.append(grade(gem((bend(Q), T), c["RED"], 1.4, .34), lambda p: (c["RED2"], .75 * sm(1.52, 1.18, p[:, 2]))))
    Q, T = super_((0, -1.135, 1.440), (.300, .055, .058), .22, 20, 44)
    G.append(gem((bend(Q), T), c["KIN"], 1.2, .34))
    o = A([0, -.40, 1.72])
    big = lambda G: [(o + (g[0] - o) * 1.22, *g[1:]) for g in G]
    main, G, eye, shut = big(main), big(G), big(eye), big(shut)
    return {K: body + main + G, f"{K}@eye": eye, f"{K}@shut": shut}
