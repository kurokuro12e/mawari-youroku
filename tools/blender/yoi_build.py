"""宵ぎつね カケガネ(kakegane): 宵あかり島の あるじ。骨組み(bones.py)に合わせて肉をつける。前 -Y、上 +Z
白い面の下から、金の目がのぞく。右手に化かし札、左手に大きな掛けがねの輪。九本の尾は、先が夕やけの色に光る"""
import numpy as np

from bones import RIG
from chara_parts import INK, hexc, tri
from chochi_build import glare, grade
from geo import A, nrm, path, sm
from kikai_build import tassel, twist
from starters_build import bv
from tsui_build import J, brush, lock, ringaround, sheet
from youkai_kit import FINER, decal, gem, melt, orb, out, oval, paint, tube
from yo_parts import trace

FUR, DEEP, CREAM, GOLD = hexc("3a2468"), hexc("1a1038"), hexc("f6e2bc"), hexc("f7b92c")
RED, WHITE, SUN, HOT = hexc("d8281e"), hexc("fffaf0"), hexc("ff6a1e"), hexc("ffd458")
COAT, COAT2, LINING, SASH = hexc("b4182a"), hexc("5a0c2a"), hexc("241a5a"), hexc("fff0d0")
HAK, HAK2 = hexc("26307e"), hexc("0e1238")
K = "kakegane"


def limb(q, r, col, tip=None, k=(.5, 1.), n=22, m=18, line=1.):
    g = gem(out(*tube(q, r, n=n, m=m, exact=True)), col, line, .26)
    if tip is None:
        return g
    a, b = A(q[0], float), A(q[-1], float)
    return grade(g, lambda p: (tip, sm(*k, (p - a) @ (b - a) / ((b - a) @ (b - a)))))


def tail(i, q):
    """尾 1本: ふくらんで、先は炎のように とがる。毛のたばを重ねる"""
    Q = path(q, 40)
    D = nrm(np.gradient(Q, axis=0))
    rad = [.026, .044, .078, .104, .100, .064, .003]
    R = [gem(out(*tube(q, rad, n=34, m=22, flat=.86, exact=True)), FUR, 1., .30)]
    dye = lambda p: np.clip(((p[:, None] - Q[None]) ** 2).sum(-1).argmin(1) / 39, 0, 1)
    def fire(g):
        k = dye(g[0])
        g = grade(g, lambda p: (SUN, sm(.50, .70, k)))
        return grade(g, lambda p: (HOT, sm(.74, .97, k)))
    side = nrm(np.cross(D, [0, 1., 0]))
    for j, t in enumerate((.40, .50, .60, .69, .78)):                 # わきへはねる毛: 先へむかって流れる
        n = int(t * 39)
        r = np.interp(t, np.linspace(0, 1, 7), rad)
        for s in (-1, 1):
            a = Q[n] + side[n] * s * r * .50 - D[n] * r * .3
            R.append(lock(a, a + D[n] * (.17 + .03 * (j % 2)) + side[n] * s * r * (1.05 + .25 * (j % 2)), r * .50, FUR, FUR, side[n] * s * r * .22, .62, (0, -1, 0), 9, 8, .85))
    for t, l in ((.52, .20), (.66, .20)):                              # 背の毛（うしろから見える面）
        n = int(t * 39)
        r = np.interp(t, np.linspace(0, 1, 7), rad)
        a = Q[n] + A([0, r * .55, 0])
        R.append(lock(a, a + D[n] * l + A([0, r * .62, 0]), r * .55, FUR, FUR, A([0, r * .2, 0]), .5, (0, 1, 0), 9, 8, .8))
    return [fire(g) for g in R]


def card(c, u, v, w, h, mark, k=.006):
    """化かし札: u=横の向き、v=たての向き"""
    c, u, v = A(c), nrm(A(u)), nrm(A(v))
    n = nrm(np.cross(u, v))
    n = n if n[1] < 0 else -n
    def slab(a, b, d0, d1, col, line):
        P = A([c + u * x * a + v * z * b + n * d for d in (d0, d1) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        T = A([[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6], *[t for i in range(4) for t in ([i, i + 4, (i + 1) % 4], [(i + 1) % 4, i + 4, (i + 1) % 4 + 4])]])
        P2 = P[T].reshape(-1, 3)
        P2, T2 = out(P2, np.arange(len(P2)).reshape(-1, 3))
        f = nrm(np.cross(P2[T2[:, 1]] - P2[T2[:, 0]], P2[T2[:, 2]] - P2[T2[:, 0]]))
        return P2, T2, np.tile(col, (len(P2), 1)), line, np.repeat(f, 3, 0)
    R = [slab(w, h, -k, k, RED, .9), slab(w * .80, h * .86, k, k * 1.5, WHITE, 0), slab(w * .80, h * .86, -k * 1.5, -k, GOLD, 0)]
    for q in mark:                                                    # 札の字（読めない しるし）
        R.append(gem(out(*tube([c + u * x * w + v * z * h + n * k * 1.9 for x, z in q], [w * .05, w * .10, w * .04], n=9, m=6, exact=True)), INK, 0, 0))
    return R


SIGNS = [[[(-.4, .5), (0, .62), (.4, .5)], [(0, .6), (0, 0), (.1, -.6)], [(-.45, -.1), (0, 0), (.45, -.15)]], [[(-.3, .55), (.1, .3), (-.2, 0)], [(.35, .4), (.1, -.1), (.3, -.6)], [(-.4, -.3), (0, -.45), (.2, -.4)]]]


def kakegane():
    FINER[0] = True
    R = []
    # ---- 尾（うしろに大きく開く）
    for i in range(9):
        R += tail(i, J(K, f"nt{i}"))
    # ---- 体
    hip, waist, chest = J(K, "sp")
    S = [tube([hip + A([0, 0, -.05]), hip + A([0, 0, .06]), waist, chest, chest + A([0, .01, .16])], [.112, .122, .096, .148, .080], n=26, m=22), orb(chest + A([0, -.03, -.01]), (.150, .118, .135), 16, 22)]
    P, T = melt(S, .0100, 7, 2600, 12)
    R += paint(P, T, FUR, [(lambda p: (p[:, 0] / .082) ** 2 + ((p[:, 2] - 1.06) / .22) ** 2 - 1 + 6 * (p[:, 1] > .0), CREAM)], 1.05, .24)
    for s in (1, -1):                                                 # 足: つま先立ちの、けものの足
        q = J(K, "leg" + ("L" if s > 0 else "R"))
        a, b, c, d = q
        th, sh = nrm(b - a), nrm(c - b)
        Z = [tube([a + A([0, .02, .06]), a + (b - a) * .4 + A([0, .015, 0]), b], [.080, .080, .056], n=16, m=18), tube([b, b + (c - b) * .4, c], [.063, .056, .034], n=14, m=16), tube([c, c + (d - c) * .5, d + A([0, .02, .01])], [.034, .031, .040], n=12, m=14), orb(d + A([0, -.03, .0]), (.056, .082, .040), 12, 18)]
        P, T = melt(Z, .0085, 6, 1900, 10)
        R += [grade(g, lambda p: (DEEP, sm(.36, .14, p[:, 2]))) for g in paint(P, T, FUR, [(lambda p: p[:, 2] - .115 + .014 * np.sin(p[:, 0] * 90), SUN)], 1., .24)]
        # はかま: ひだのある、すその広い形。すねの まん中まで
        m = b + (c - b) * .42 + A([s * .016, .020, 0])
        H = path([a + A([0, 0, .125]), a + A([s * .006, .002, -.02]), a + (b - a) * .62 + A([s * .014, .012, 0]), b + A([s * .016, .030, -.01]), m], 26)
        k = np.linspace(0, 1, 26)
        rr = np.interp(k, [0, .2, .5, .8, 1], [.098, .118, .130, .146, .166])
        th = np.linspace(0, 2 * np.pi, 72, endpoint=False)
        def leg(e, k_=k, H=H, rr=rr):                                 # ひだ: 前は広く折り、すそへ深くなる
            z = 1 + (.012 + .050 * k_[:, None]) * np.abs(np.sin(th * 5.5 + .4)) ** .6 - .03 * k_[:, None]
            return np.stack([H[:, 0:1] + np.cos(th) * (rr[:, None] * z + e), H[:, 1:2] + np.sin(th) * (rr[:, None] * z * .94 + e), H[:, 2:3] + 0 * th], -1)
        g = gem(out(*tri(leg(0.), cap=False)), HAK, 1., .30)
        dig = lambda p: np.abs(np.sin((np.arctan2(p[:, 1] - np.interp(-p[:, 2], -H[:, 2], H[:, 1]), p[:, 0] - np.interp(-p[:, 2], -H[:, 2], H[:, 0]))) * 5.5 + .4))
        R.append(grade(g, lambda p: (HAK2, .85 * sm(.55, .10, dig(p)))))
        G = leg(.0045)
        for r0, w, col in ((25, .0105, GOLD), (22, .0045, GOLD)):
            q = np.vstack([G[r0], G[r0][:1]])
            R.append(gem(out(*tube(q, [w, w], n=110, m=7, exact=True)), col, .3 if r0 == 25 else 0, .2))
        R.append(gem(out(*tri([H[23] + (G[23] - H[23]) * .93, H[23] + (G[23] - H[23]) * .2])), HAK2, 0, .1))
        for k in (-1, 0, 1):
            o = d + A([k * .030, -.095, .004])
            R.append(limb([o, o + A([k * .006, -.032, .010]), o + A([k * .008, -.062, -.020])], [.013, .011, .001], CREAM, n=9, m=9, line=.7))
        R += [ringaround(c + (d - c) * .30, d - c, .040, .012, GOLD), ringaround(c + (d - c) * .48, d - c, .038, .009, RED)]
        for t, l in ((.30, .15), (.62, .13)):                         # 足のうしろの毛
            o = b + (c - b) * t + A([0, .03, 0])
            R.append(lock(o, o + A([s * .012, l * .75, -l * .55]), .032, FUR, DEEP, A([0, .02, .02]), .6, (1, 0, 0), 10, 10, .8))
    # ---- 羽織。前をひらき、すそが風にはねる
    def coat(k, a0=2.62):
        def f(u, v):
            t = v * (a0 - .42 * u) + np.pi / 2                        # うしろ(+Y)が まん中
            r = np.interp(u, [0, .12, .38, .62, 1], [.105, .172, .172, .222, .372]) + k + .016 * np.sin(t * 7 + 1.) * sm(.35, 1, u)
            z = np.interp(u, [0, .12, .38, .62, 1], [1.268, 1.200, .985, .800, .520]) + .070 * sm(.5, 1, u) * np.abs(v) ** 3 - .035 * sm(.6, 1, u) * np.cos(t * 7 + 1.)
            return np.c_[np.cos(t) * r * 1.06, np.sin(t) * r * .90 + .010 + .10 * u * u, z]
        return f
    g = gem(sheet(coat(0.), 34, 96, .0075), COAT, 1.05, .28)
    R.append(grade(g, lambda p: (COAT2, sm(.86, .54, p[:, 2]) * .85)))
    R.append(gem(sheet(coat(-.024), 26, 72, .003), hexc("3a2c8a"), 0, .2))
    f = coat(.0095)
    v = np.linspace(-.985, .985, 110)
    for u, w, col in ((.955, .017, GOLD), (.880, .006, GOLD)):         # すその金のふち
        R.append(gem(out(*tube(f(np.full(110, u), v), [w, w], n=110, m=8, flat=.42, exact=True)), col, .35, .2))
    for s in (-1, 1):                                                 # えり
        uu = np.linspace(.03, .97, 40)
        R.append(gem(out(*tube(f(uu, np.full(40, s * .975)), [.020, .024, .018], n=40, m=9, exact=True)), SASH, .9, .2))
        R.append(gem(out(*tube(f(uu, np.full(40, s * .925)), [.006, .007, .005], n=40, m=7, exact=True)), GOLD, .3, .2))
    e = lambda u, v: f(A([u]), A([v]))[0]
    def on(pts, w, col, m=26):                                        # 羽織の面にそう模様
        q = path([(a_, 0, b_) for a_, b_ in pts], m)
        return gem(out(*tube(f(q[:, 0], q[:, 2]) + 0, w, n=m, m=7, flat=.5, exact=True)), col, .15, .1)
    for v0 in (-.80, -.62, -.42, .42, .62, .80):                      # すその 炎の波
        R.append(on([(.86, v0 - .055), (.76, v0 - .020), (.66, v0 + .010), (.72, v0 + .035), (.80, v0 + .025)], [.010, .014, .010, .007, .003], SUN))
        R.append(on([(.86, v0 + .02), (.79, v0 + .055), (.73, v0 + .070)], [.008, .008, .002], HOT))
    # ---- 帯と、掛けがねの金具
    R.append(gem(out(*tube([(np.cos(a) * .130, np.sin(a) * .112, .888) for a in np.linspace(0, 2 * np.pi, 40)], [.034, .034], n=40, m=10, flat=1.4, out=(0, 0, 1), exact=True)), LINING, .8, .2))
    R += twist([(np.cos(a) * .148, np.sin(a) * .132 - .004, .888) for a in np.linspace(-np.pi / 2 - .2, 1.5 * np.pi + .2, 24)], .014, GOLD, 120, 30, .6)
    R.append(gem(orb((0, -.142, .888), (.058, .020, .058), 14, 26), GOLD, .9, .42))
    R.append(gem(orb((0, -.158, .888), (.040, .014, .040), 12, 22), RED, .5, .35))
    R.append(gem(out(*tube([(-.016, -.176, .912), (.016, -.178, .912), (.016, -.178, .866), (-.010, -.176, .866)], [.008, .008], n=20, m=8, exact=True)), HOT, .4, .3))
    def apron(k):                                                      # 前だれ
        return lambda u, v: np.c_[v * (.066 + .016 * u), -.142 - .075 * np.sin(u * 1.9) - k + .020 * v * v, .872 - .345 * u + .045 * u * np.abs(v)]
    R.append(grade(gem(sheet(apron(0.), 22, 20, .006), COAT, .9, .22), lambda p: (COAT2, .7 * sm(.75, .55, p[:, 2]))))
    ap = apron(.007)
    for v in (-1, 1):
        R.append(gem(out(*tube(ap(np.linspace(.02, .985, 20), np.full(20, v * .95)), [.006, .008], n=20, m=7, exact=True)), GOLD, .2, .2))
    R.append(gem(out(*tube(ap(np.full(20, .985), np.linspace(-.97, .97, 20)), [.009, .009], n=20, m=7, exact=True)), GOLD, .3, .2))
    for q, w in (([(.52, .30), (.44, 0), (.52, -.34), (.66, -.42), (.78, -.20)], [.003, .011, .015, .012, .002]), ([(.58, .30), (.70, .30), (.80, .12)], [.005, .007, .003])):   # 三日月の紋
        qq = path([(a_, 0, b_) for a_, b_ in q], 20)
        R.append(gem(out(*tube(ap(qq[:, 0], qq[:, 2]), w, n=20, m=7, flat=.5, exact=True)), HOT, 0, .1))
    for s, l in ((-1, .17), (1, .12)):
        R += tassel((s * .100, -.120, .848), l, .022, RED)
    # ---- 腕。大きく開いた袖から、手がのぞく
    hands = {}
    for s in (1, -1):
        a, b, c = J(K, "arm" + ("L" if s > 0 else "R"))[:3]
        R.append(limb([a + A([-s * .05, 0, .02]), a + (b - a) * .3 + A([0, 0, .015]), b, b + (c - b) * .46], [.066, .072, .070, .122], COAT, COAT2, (.45, 1.1), 26, 24))
        ax = nrm(c - b)
        o = b + (c - b) * .46
        R.append(ringaround(o, ax, .112, .017, GOLD, 34, 9))
        R.append(ringaround(o - ax * .034, ax, .114, .007, SUN, 34, 7))
        R.append(gem(out(*tube([o - ax * .05, o - ax * .012], [.02, .108], n=6, m=22, exact=True)), LINING, 0, .1))
        P, T = melt([tube([b + (c - b) * .18, b + (c - b) * .7, c], [.046, .040, .036], n=14, m=16), orb(c, (.050, .046, .050), 14, 20)], .0070, 5, 900, 10)
        R += [grade(x, lambda p, c=c: (DEEP, .6 * sm(.12, .02, np.linalg.norm(p - c, axis=1)))) for x in paint(P, T, FUR, [], 1., .24)]
        hands[s] = c
    # 右手: 化かし札を扇にひらく
    c = hands[-1]
    for i, t in enumerate(np.linspace(-1.02, .92, 5)):
        u, v = A([np.cos(t), -.10 * (i - 2), -np.sin(t)]), A([np.sin(t), -.22, np.cos(t)])
        R += card(c + v * .185 + A([0, -.052 - .010 * i, .02]), u, v, .058, .108, SIGNS[i % 2])
    for i in range(4):                                                # 札をはさむ指と、つめ
        o = c + A([-.036 + .022 * i, -.044, .020 + .010 * (i % 2)])
        R.append(limb([o + A([0, .01, -.03]), o + A([0, -.030, -.002]), o + A([0, -.034, .040])], [.016, .016, .011], FUR, DEEP, n=9, m=10, line=.7))
        R.append(limb([o + A([0, -.034, .034]), o + A([0, -.040, .056]), o + A([.002, -.030, .078])], [.010, .007, .001], HOT, n=7, m=8, line=.5))
    # 左手: 掛けがねの大きな輪
    c = hands[1]
    ctr = c + A([.02, -.01, .215])
    ts = np.linspace(-np.pi / 2 + .42, 1.5 * np.pi - .52, 60)
    ring = [ctr + A([np.cos(t) * .205, -.03 * np.sin(t * 2), np.sin(t) * .205]) for t in ts]
    R.append(gem(out(*tube(ring, [.024, .024, .024, .022, .020], n=60, m=12, exact=True)), GOLD, 1., .45))
    R.append(limb([ring[-1], ring[-1] + A([.010, 0, -.055]), ring[-1] + A([.060, -.01, -.100]), ring[-1] + A([.125, -.01, -.085]), ring[-1] + A([.150, -.01, -.030])], [.021, .021, .020, .018, .008], GOLD, HOT, n=22, m=11))
    for t in (.15, .85, 1.57, 2.30, 3.0):
        p = ctr + A([np.cos(t) * .205, 0, np.sin(t) * .205])
        R.append(gem(orb(p, (.034, .034, .034), 12, 18), RED if t == 1.57 else HOT, .7, .35))
    for t, w, l in ((-.10, .9, .16), (3.24, .9, .13), (.42, .8, .11)):  # 輪にさがる、小さな鍵
        p = ctr + A([np.cos(t) * .205, -.012, np.sin(t) * .205])
        R += [ringaround(p + A([0, 0, -.045]), (0, 1, 0), .024 * w, .008, SASH, 20, 7, .6), limb([p + A([0, 0, -.065]), p + A([0, 0, -.065 - l])], [.009, .008], SASH, n=6, m=8, line=.6), limb([p + A([0, 0, -.045 - l]), p + A([.034, 0, -.045 - l])], [.008, .008], SASH, n=5, m=7, line=.6), limb([p + A([0, 0, -.068 - l]), p + A([.028, 0, -.068 - l])], [.008, .008], SASH, n=5, m=7, line=.6)]
    for i in range(4):
        o = c + A([-.034 + .022 * i, -.040, .012])
        R.append(limb([o + A([0, .02, .030]), o + A([0, -.022, .024]), o + A([0, -.026, -.014]), o + A([0, .004, -.022])], [.016, .017, .015, .012], FUR, DEEP, n=11, m=10, line=.7))
    # ---- 首まわりの毛（顔を大きく見せないよう、下へ流す）と、結びひも
    n0 = chest + A([0, -.01, .15])
    for i in range(13):
        t = -np.pi / 2 + (i - 6) * .30
        l = .20 - .012 * abs(i - 6)
        o = n0 + A([np.cos(t) * .070, np.sin(t) * .068, .012])
        R.append(lock(o, o + A([np.cos(t) * .075, np.sin(t) * .085, -l]), .040, CREAM, WHITE if i % 2 else hexc("e8c088"), A([np.cos(t) * .03, np.sin(t) * .04, .02]), .55, (np.cos(t), np.sin(t), 0), 12, 11, .8))
    # ---- 頭
    h0, h1 = J(K, "head")
    HC = h0 + A([0, -.015, .105])
    Z = [tube([chest + A([0, .0, .10]), h0 + A([0, .0, .06])], [.072, .070], n=8, m=16), orb(HC, (.148, .142, .124), 20, 28), orb(HC + A([0, -.07, -.028]), (.112, .11, .078), 18, 24), tube([HC + A([0, -.12, -.030]), HC + A([0, -.21, -.046]), HC + A([0, -.290, -.052])], [.078, .050, .026], n=14, m=18)]
    for s in (1, -1):
        Z.append(orb(HC + A([s * .092, -.035, -.050]), (.056, .070, .048), 12, 18))
    P, T = melt(Z, .0072, 6, 4200, 12)
    head = paint(P, T, FUR, [(lambda p: (p[:, 2] - (HC[2] - .052) - .10 * np.clip(-(p[:, 1] - HC[1] + .12), 0, 1)) + .8 * np.clip(p[:, 1] - HC[1] + .02, 0, 1), CREAM)], 1.05, .24)
    b = bv(P, T)
    for s in (1, -1):
        q = J(K, "ear" + ("L" if s > 0 else "R"))
        e0, e1, e2 = q
        w = A([.55 * s, -.75, 0])
        R.append(limb([e0 + A([-s * .01, .012, -.03]), e0 + (e1 - e0) * .5, e1, e2], [.058, .064, .040, .002], FUR, DEEP, (.4, 1.), 22, 18))
        o = A([s * .010, -.036, 0])
        R.append(gem(out(*tube([e0 + o + A([0, 0, .01]), e0 + (e1 - e0) * .55 + o * 1.15, e1 + o * .7, e2 + (e1 - e2) * .22 + o * .3], [.024, .038, .022, .001], n=16, m=12, flat=.45, exact=True)), SUN, .4, .2))
        for k, l in ((0, .10), (1, .075)):
            R.append(lock(e0 + A([-s * .020 * k + s * .02, -.040, .0]), e0 + A([-s * .006, -.058, l]), .017, CREAM, WHITE, (0, 0, 0), .6, (0, -1, 0), 8, 8, .6))
        for j, (dz, l) in enumerate(((-.030, .125), (-.068, .115), (.010, .10))):    # ほほの毛: 細く、下うしろへ
            o = HC + A([s * .122, -.012 + .012 * j, dz])
            R.append(lock(o, o + A([s * l * .62, .075, -l * .62]), .030, CREAM if j < 2 else FUR, WHITE if j < 2 else DEEP, A([s * .012, 0, .012]), .55, (0, -1, 0), 11, 10, .85))
    # 白い面: ひたいから鼻すじ。体から すこし浮かせた厚い板
    def mask(k):
        def f(u, v):
            w = np.interp(u, [0, .10, .30, .50, .68, .84, 1.], [.052, .112, .150, .143, .096, .055, .030])
            x = v * w
            z = HC[2] + np.interp(u, [0, .10, .30, .50, .68, .84, 1.], [.142, .120, .066, .012, -.020, -.030, -.036]) + .030 * np.abs(v) ** 2 * sm(.55, .15, u)
            y = HC[1] + np.interp(u, [0, .10, .30, .50, .68, .84, 1.], [-.072, -.108, -.142, -.168, -.224, -.272, -.316]) + .062 * np.abs(v) ** 2.2 * np.interp(u, [0, .3, .6, 1], [.8, 1.5, .85, .4]) - k
            hit = [b.ray_cast((float(p), -2., float(q)), (0, 1, 0))[0] for p, q in zip(*np.broadcast_arrays(x, z))]
            y = np.minimum(y, [(h[1] - .012 - k) if h is not None else 9. for h in hit])
            return np.c_[x, y, z]
        return f
    head += [gem(sheet(mask(.0), 44, 48, .009), WHITE, 1.05, .16)]
    mk = mask(.0115)
    def ink(pts, w, col, m=24, k=0.):
        q = path([(a_, 0, b_) for a_, b_ in pts], m)
        return gem(out(*tube(mk(q[:, 0], q[:, 2]) - A([0, k, 0]), w, n=m, m=7, flat=.5, out=(0, -1, 0), exact=True)), col, 0, .05)
    for s in (1, -1):                                                 # 朱のくま取り
        head += [ink([(.16, s * .25), (.20, s * .52), (.17, s * .84)], [.003, .012, .002], RED), ink([(.505, s * .40), (.52, s * .66), (.42, s * .95)], [.002, .011, .002], RED),
                 ink([(.60, s * .55), (.58, s * .78), (.49, s * .97)], [.002, .007, .001], RED), ink([(.74, s * .40), (.79, s * .62), (.86, s * .84)], [.002, .006, .001], RED)]
    head += [ink([(.04, 0), (.13, 0), (.25, 0)], [.002, .013, .002], GOLD), ink([(.12, .20), (.17, .10), (.24, .05)], [.001, .006, .002], GOLD), ink([(.12, -.20), (.17, -.10), (.24, -.05)], [.001, .006, .002], GOLD)]
    head.append(gem(orb(HC + A([0, -.322, -.038]), (.021, .018, .016), 12, 18), INK, .8, .4))
    for s in (1, -1):                                                 # 口のはし: にやり
        q = [HC + A([0, -.306, -.066]), HC + A([s * .030, -.262, -.078]), HC + A([s * .066, -.190, -.072]), HC + A([s * .092, -.140, -.046])]
        H = [b.find_nearest(tuple(p))[0] for p in path(q, 18)]
        head.append(gem(out(*tube([A(h) + nrm(A(h) - HC) * .002 for h in H], [.002, .0055, .0055, .001], n=18, m=7, exact=True)), INK, 0, 0))
        o = A(H[9]) + A([s * .003, -.004, .002])
        head.append(limb([o, o + A([s * .003, -.004, -.016]), o + A([0, 0, -.032])], [.0085, .007, .001], WHITE, n=8, m=9, line=.5))
    # 目: 面の切れ長の穴から、金の目が光る
    M = sheet(mask(.0095), 60, 64, .001)
    mb = bv(*M)
    ez = float(mask(0.)(A([.395]), A([0.]))[0][2])
    eye, shut = glare(mb, .072, ez, .048, .023, .006, .46, hexc("ffb81e"), hexc("fff6b0"))
    # 面の赤い組ひもと、うしろの結び目
    for s in (1, -1):
        p = mask(0.)(A([.30]), A([s * .99]))[0]
        R += twist([p, HC + A([s * .158, .01, .040]), HC + A([s * .10, .125, .035]), HC + A([0, .150, .030])], .0085, RED, 60, 14, .5)
        R += tassel(p + A([s * .012, -.006, -.020]), .125, .015, RED)
        R.append(limb([HC + A([0, .150, .030]), HC + A([s * .060, .20, .075]), HC + A([s * .085, .20, .010]), HC + A([s * .012, .158, .020])], [.010, .013, .013, .008], RED, n=16, m=9, line=.7))
        R.append(limb([HC + A([0, .155, .025]), HC + A([s * .040, .20, -.08]), HC + A([s * .075, .19, -.20])], [.010, .014, .010], RED, n=12, m=9, line=.7))
    for x, l, h in ((0, .30, .17), (.040, .25, .13), (-.040, .25, .13), (.078, .19, .07), (-.078, .19, .07)):   # ひたいの上の毛: 面のうしろから、後ろへ流れる
        o = HC + A([x, -.106 + abs(x) * .4, .112 - abs(x) * .3])
        R.append(lock(o, o + A([x * 1.2, l + .03, h]), .046, FUR, SUN, A([x * .2, -.01, .060]), .62, (0, 0, 1), 14, 11, .85))
    FINER[0] = False
    return {K: R + head, K + "@eye": eye, K + "@shut": shut}
