"""進化した姿（つづき）: 風の島・火の谷・本島の野の6体。もとの子の持ち物を、大きく りりしく（オリジナル）"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import brush, glare, grade, limb, shell, spot, toes
from evo_build import bow_, claws, rod, scute
from geo import A, nrm, path, sm
from land_build import band, box, vane
from starters_build import bv
from wild_build import BRASS, GOLD, RED, STEEL, WOOD, along, lathe, leaf, mouth, spike, steam, web
from yo_parts import WHITE, coil, trace, turn
from youkai_kit import FINER, cheek, decal, gem, melt, orb, out, oval, paint, tube


def straws(rng, c, d, r, l, k, rr=.014, cols=(hexc("f0c658"), hexc("d89c34")), fan=.55):
    """たばねた わら"""
    d = nrm(A(d, float))
    s = nrm(np.cross(d, [.2, .9, .3]))
    e = np.cross(d, s)
    R = []
    for i in range(k):
        a, q = i * 2.399, r * ((i + .5) / k) ** .5
        p = A(c) + (s * np.cos(a) + e * np.sin(a)) * q
        g = d + (s * np.cos(a) + e * np.sin(a)) * fan * q / r
        L = l * rng.uniform(.75, 1.15)
        R.append(gem(tube([p, p + g * L * .5, p + g * L], [rr, rr, rr * .5], n=5, m=7, exact=True), cols[0] if i % 3 else cols[1], .7, .2))
    return R


def ear_rice(q, k=1.):
    """稲穂"""
    R = [gem(tube(q, [.011 * k, .010 * k, .007 * k, .005 * k], n=18, m=8, exact=True), hexc("8ab83a"), .7)]
    return R + [gem(orb(p + [.011 * k * (-1) ** i, 0, -.006], (.021 * k, .018 * k, .030 * k), 8, 12), hexc("ffd24a"), .6) for i, p in enumerate(path(q, 18)[6:])]


# ---- 風の島: みのりを守る かかしの武者
def kakashimaru2():
    SACK, HAT, HATD, CLOTH, CLOTH2, PLATE = hexc("f6e6bc"), hexc("dca748"), hexc("a8742c"), hexc("2f58a4"), hexc("7aa4e0"), hexc("d8452f")
    FINER[0] = True
    rng = np.random.default_rng(7)
    # 太い竹の一本足と、俵の台
    main = rod([(0, .02, .05), (0, .02, .52)], .056, hexc("7ab85a"), 1., 10, 20)
    for z in (.20, .36):
        main += [gem(tube([(0, .02, z - .016), (0, .02, z), (0, .02, z + .016)], [.056, .066, .056], n=6, m=20, exact=True), hexc("5a9440"), .7)]
    P, T = lathe([(.02, .004), (.150, .006), (.185, .040), (.178, .085), (.130, .110), (.02, .112)], (0, .02, 0), 72, .92, 20)
    main += paint(P, T, hexc("e8c070"), [(lambda p: np.sin(np.arctan2(p[:, 0], p[:, 1]) * 26) - .55, hexc("c08a3c"))], 1., .2)
    P, T = lathe([(.15, -.014), (.190, -.012), (.198, 0), (.190, .012), (.15, .014)], (0, .02, .062), 72, .92, 12)
    main += paint(P, T, PLATE, [], .9)
    # 着物と、胴の よろい
    P, T = lathe([(.03, .400), (.300, .392), (.315, .415), (.265, .560), (.210, .700), (.205, .850), (.175, .960), (.03, .990)], (0, .01, 0), 100, .82, 54, lambda a, z: 1 + .035 * np.cos(10 * a) * sm(.66, .40, z))
    b = bv(P, T)
    main += paint(P, T, CLOTH, [(lambda p: np.where((p[:, 1] < 0) & (p[:, 2] > .80), np.abs(p[:, 0]) - .42 * (p[:, 2] - .800), 1.), SACK), (lambda p: np.abs(p[:, 2] - .462) - .018, CLOTH2)], 1.15, .18)
    main += straws(rng, (0, .01, .42), (0, 0, -1), .235, .13, 62)
    for i, z in enumerate((.60, .665, .73, .795)):                       # 胴: 赤い板を重ねる
        P, T = shell([z + .042, z, z - .036], [.222 - .004 * i, .236 - .006 * i, .240 - .006 * i], [-1.25] * 3, [1.25] * 3, .022, .84, (0, .010), 44, 12)
        main += paint(P, T, PLATE, [(lambda p, z=z: p[:, 2] - z + .022, GOLD)], 1., .2)
    for i, a0 in enumerate((-1.25, -.42, .42, 1.25)):                    # 草ずり
        for j in range(2):
            P, T = shell([.560 - .07 * j, .520 - .07 * j, .480 - .07 * j], [.262 + .030 * j, .290 + .030 * j, .308 + .030 * j], [a0 - .36] * 3, [a0 + .36] * 3, .022, .84, (0, .010), 20, 10)
            main += paint(P, T, PLATE, [(lambda p, j=j: p[:, 2] - .494 + .07 * j, GOLD)], 1., .2)
    P, T = lathe([(.150, -.030), (.238, -.028), (.254, 0), (.238, .028), (.150, .030)], (0, .010, .565), 90, .84, 14)
    main += paint(P, T, hexc("f0d488"), [(lambda p: np.sin(np.arctan2(p[:, 0], -p[:, 1] + .01) * 28 + p[:, 2] * 80) - .35, hexc("b8822e"))], 1., .2)
    main += bow_((0, -.215, .565), .9, hexc("f0d488"), PLATE)
    # みの: せなかへ流れる わら
    for z, r, l, n in ((.95, .215, .36, 26), (.84, .235, .40, 26)):
        for a in np.linspace(1.35, 2 * np.pi - 1.35, n):
            p = A([r * np.sin(a), .010 - r * .84 * np.cos(a), z])
            L = l * rng.uniform(.85, 1.1)
            main.append(gem(out(*tube([p, p + [.05 * np.sin(a), -.05 * np.cos(a), -L * .5], p + [.17 * np.sin(a), -.17 * np.cos(a), -L]], [.026, .024, .007], n=7, m=8, exact=True)), hexc("f0c658") if int(a * 9) % 3 else hexc("d89c34"), .8, .2))
    # うで: 太いそで、わらのこぶし
    for s, q, hand in ((1, [(.130, .012, .880), (.300, -.02, .860), (.440, -.10, .760)], (.30, -.60, -.55)), (-1, [(-.130, .012, .880), (-.310, -.01, .850), (-.450, -.09, .830)], (-.5, -.55, .25))):
        P, T = out(*tube(q, [.100, .120, .150], n=26, m=30, exact=True))
        e = A(q[-1])
        ax = nrm(e - A(q[1]))
        main += paint(P, T, CLOTH, [(lambda p, e=e, ax=ax: -((p - e) @ ax) - .045, CLOTH2)], 1.1, .18)
        main += straws(rng, e - ax * .05, nrm(ax * .8 + A(hand) * .5), .105, .105, 46, .015, fan=.9)      # そで口から ひろがる わら
        d = nrm(ax * .7 + A(hand) * .6)
        w = e + d * .075
        P, T = out(*tube([e - ax * .03, e + d * .012, e + d * .06], [.136, .110, .060], n=10, m=26, exact=True))
        main += paint(P, T, hexc("d89c34"), [], .9)
        main += rod([w - d * .030, w - d * .004], .070, PLATE, .9, 5, 20)                                   # 手首の 赤いひも
        g = w + d * .055
        if s > 0:                                                        # 左手: わらの指を ぐっと ひらく
            H = [orb(g, (.074, .070, .070), 16, 22)]
            n1 = nrm(np.cross(d, [0, .3, 1.]))
            n2 = nrm(np.cross(n1, d))
            for k_, l, u in ((-.95, .130, .10), (-.32, .165, .16), (.30, .160, .16), (1.15, .120, -.25)):
                v = nrm(d + n1 * k_ + n2 * u)
                H += limb([g + v * .03, g + v * (.03 + l * .55), g + v * (.03 + l) + d * .012 + [0, -.022, 0]], [.036, .033, .026], 14, 14)
        else:                                                            # 右手: 槍を にぎりこむ
            o_ = A([-.500, -.190, g[2] + .010])
            H = [orb(g * .55 + o_ * .45 + [0, .020, 0], (.070, .058, .088), 16, 22)]
            for i, dz in enumerate((.072, .024, -.024, -.072)):
                v = np.linspace(-.3, 1.55 * np.pi, 12)
                H += limb([o_ + [-.050 * np.sin(u - .6), .050 * np.cos(u - .6), dz] for u in v], [.029, .030, .029, .026], 26, 12)
        P, T = melt(H, .0062, 3, 2600, 8)
        main += paint(P, T, hexc("f4cc62"), [], 1.05, .22)
        for j in range(5):                                               # 大そで: 板を 五段かさねる
            z = .985 - .052 * j
            r = .132 + .013 * j
            P, T = shell([z + .030, z, z - .036], [r - .012, r, r + .005], [s * (np.pi / 2 - .42) - 1.10] * 3, [s * (np.pi / 2 - .42) + 1.10] * 3, .020, 1.15, (.170 * s + .016 * j * s, -.020), 40, 12)
            main += paint(P, T, PLATE, [(lambda p, z=z: p[:, 2] - z + .020, GOLD)], 1.05, .22)
        P, T = melt([orb((.170 * s, -.005, 1.000), (.128, .140, .038), 16, 30)], .0080, 4, 900, 10)
        main += paint(P, T, CLOTH, [(lambda p: p[:, 2] - .994, GOLD)], 1.05, .2)
    # 手にした 鳴子のやり
    o = A([-.500, -.190, 0])
    main += rod([o + [0, 0, .20], o + [0, 0, .90], o + [0, 0, 1.62]], .020, hexc("7ab85a"), .95, 24, 14)
    for z in (.45, .72, 1.05, 1.32):
        main += rod([o + [0, 0, z - .010], o + [0, 0, z + .010]], .025, hexc("5a9440"), .7, 4, 14)
    Q = A([(0, .0), (.055, .04), (.060, .11), (.030, .20), (0, .30), (-.030, .20), (-.060, .11), (-.055, .04)])
    P, T = out(*tri([np.c_[Q[:, 0] * k, np.full(8, y), Q[:, 1] * (.3 + .7 * k) + (1 - k) * .05] + o + [0, 0, 1.60] for k, y in ((.1, -.020), (.55, -.018), (1, 0), (.55, .018), (.1, .020))]))
    main += paint(P, T, hexc("dfe8f4"), [(lambda p: np.abs(p[:, 0] - o[0]) - .010, GOLD)], 1., .2)
    for s in (1, -1):
        main += box(o + [.070 * s, 0, 1.50], (.040, .012, .055), hexc("e8b860"), .9) + rod([o + [0, 0, 1.55], o + [.070 * s, 0, 1.55]], .008, PLATE, .7, 6, 8)
        main += rod([o + [(.050 + .020 * j) * s, -.020, 1.475] for j in (0, 1, 2)][:2] + [o + [.090 * s, -.020, 1.475]], .010, hexc("a8742c"), .7, 6, 8)
    # 頭
    h = A([0, -.050, 1.150])
    P, T = melt([orb(h, (.225, .205, .200), 28, 38), orb(h + [0, -.030, -.070], (.210, .185, .135), 22, 34), tube([(0, 0, .930), (0, -.01, 1.00)], [.120, .110], n=8, m=22)], .0085, 7, 5000, 16)
    hb = bv(P, T)
    main += paint(P, T, SACK, [], 1.15, .15)
    main += [brush(hb, (0, h[2] - .092), [(-.110, .040), (-.055, -.002), (0, -.014), (.055, -.002), (.110, .040)], [.004, .010, .011, .010, .004], .007, INK, 41)]
    main += [brush(hb, (x, h[2] - .092 + z), [(0, -.022), (0, 0), (0, .022)], [.003, .0062, .003], .009, INK, 9) for x, z in ((-.078, .014), (-.040, -.006), (0, -.014), (.040, -.006), (.078, .014))]
    main += [brush(hb, (0, h[2] - .034), [(-.012, .016), (.010, 0), (-.012, -.016)], [.003, .007, .003], .006, HATD, 11)] + [cheek(hb, (.150 * s, h[2] - .070), oval(.030, .018), hexc("ff8f7a")) for s in (1, -1)]
    eye, shut = glare(hb, .102, h[2] + .012, .064, .054, .018, .34, hexc("22b060"), hexc("c8ffb0"))
    P, T = lathe([(.110, -.036), (.160, -.034), (.176, 0), (.160, .034), (.110, .036)], (0, 0, .965), 76, .94, 14)
    main += paint(P, T, hexc("f4f0e0"), [(lambda p: np.hypot((np.arctan2(p[:, 0], -p[:, 1]) * 8 / np.pi + 99) % 1 - .5, (p[:, 2] - .965) * 10) - .26, CLOTH)], 1., .16)
    for a0 in (-1.5, -1.15, 1.15, 1.5, 2.2, 2.8, -2.2, -2.8):
        main += straws(rng, (.190 * np.sin(a0), -.050 - .170 * np.cos(a0), h[2] + .09), (np.sin(a0) * .9, -np.cos(a0) * .9, -.9), .034, .16, 7, .016)
    # かぶとに なった すげ笠。稲穂の つの
    hat = []
    P, T = lathe([(.02, .020), (.210, .014), (.400, -.040), (.420, -.040), (.424, -.022), (.300, .070), (.190, .165), (.090, .250), (.02, .270)], (0, 0, 0), 110, .97, 52, lambda a, z: 1 + .010 * np.cos(36 * a))
    ht = bv(P, T)
    hat += paint(P, T, HAT, [(lambda p: np.where(p[:, 2] > .03, np.abs(np.hypot(p[:, 0], p[:, 1]) - .215) - .010, 1.), PLATE), (lambda p: np.where(p[:, 2] > -.03, .395 - np.hypot(p[:, 0], p[:, 1]), 1.), PLATE)], 1.2, .2)
    for i in range(20):
        an = i * np.pi / 10
        v = np.linspace(.060, .385, 16)
        hat += trace(ht, np.c_[v * np.sin(an), -v * np.cos(an) * .97, np.full(16, 2.)], np.tile([0, 0, -1.], (16, 1)), [.003, .005, .004], HATD, .003, .2)
    hat += [gem(orb((0, -.265, .125), (.050, .022, .050), 14, 22), GOLD, 1.), gem(orb((0, 0, .285), (.032, .032, .040), 12, 18), GOLD, .9)]
    for s in (1, -1):
        hat += ear_rice([(.020 * s, -.270, .130), (.120 * s, -.285, .270), (.250 * s, -.290, .400), (.400 * s, -.285, .430)], 1.5)
    main += [(A(q[0]) + [0, -.010, h[2] + .105], *q[1:]) for q in turn(hat, A([0, 0, 0]), 0, -.12)]
    # 背の のぼり: 稲のしるし
    fl = []
    for s in (1, -1):
        r0 = A([.170 * s, .250, 0])
        main += rod([r0 + [0, 0, .78], r0 + [.050 * s, .01, 1.20], r0 + [.100 * s, .02, 1.72]], .014, hexc("7ab85a"), .9, 14, 10)
        main += rod([r0 + [.098 * s, .02, 1.70], r0 + [.300 * s, .02, 1.71]], .010, hexc("7ab85a"), .8, 6, 8)
        x0, x1 = .270 * s, .465 * s
        E = np.vstack([np.c_[np.linspace(x0, x1, 8), np.full(8, 1.70)], np.c_[np.full(14, x1), np.linspace(1.67, 1.20, 14)], np.c_[np.linspace(x1, x0 - .04 * s, 8), np.full(8, 1.17)], np.c_[np.linspace(x0 - .045 * s, x0, 14), np.linspace(1.22, 1.68, 14)]])
        cx = (x0 + x1) / 2
        main += web((cx, 1.44), E, lambda x, z: .265 + .022 * np.sin(z * 14 + 1), CLOTH, .014, [(lambda p: p[:, 2] - 1.245, GOLD)], 1.05)
        yy = .265 + .022 * np.sin(1.47 * 14 + 1)
        for d in (-.012, .012):                                          # のぼりの しるし: 輪と稲
            main += rod([(cx + .060 * np.sin(v), yy + d, 1.47 + .060 * np.cos(v)) for v in np.linspace(0, 2 * np.pi, 26)], .009, GOLD, 0, 26, 8)
            main += rod([(cx, yy + d, 1.43), (cx, yy + d, 1.51)], .008, GOLD, 0, 5, 7) + [gem(orb((cx + .020 * q, yy + d, 1.47 + .022 * e), (.011, .008, .014), 8, 12), GOLD, 0) for q in (1, -1) for e in (0, 1)]
    FINER[0] = False
    return {"kakashimaru2": main, "kakashimaru2@eye": eye, "kakashimaru2@shut": shut}


# ---- 風の島: あらしに乗る大ももんが
def momoguruma2():
    FUR, CREAM, DARK, MEM, TEAL = hexc("8f6a5a"), hexc("fff0d4"), hexc("4c3240"), hexc("48c8b4"), hexc("148a88")
    FINER[0] = True
    hand, foot = (.850, .900), (.480, .300)
    bow = lambda x, z: .060 - .17 * np.abs(x) ** 1.5 + .025 * np.cos(z * 7)
    def arc(a, b_, k, n=12):
        a, b_ = A(a, float), A(b_, float)
        u = np.linspace(0, 1, n, endpoint=False)[:, None]
        m = (a + b_) / 2 + (A([0, .66]) - (a + b_) / 2) * k
        return (1 - u) ** 2 * a + 2 * u * (1 - u) * m + u ** 2 * b_
    elb, m_ = (.440, .985), lambda q: (-q[0], q[1])
    tip, tip2 = (.800, .610), (.640, .400)
    half = np.vstack([path([(.150, .860, 0), (.300, .945, 0), (*elb, 0), (.640, .965, 0), (*hand, 0)], 16)[:, :2], arc(hand, tip, .22, 10)[1:], arc(tip, tip2, .22, 9), arc(tip2, foot, .16, 7), arc(foot, (.14, .29), .1, 6), [(.14, .29)]])
    E = np.vstack([half, half[::-1] * [-1, 1]])
    main = [grade(g, lambda p: (TEAL, .75 * sm(.30, .80, np.abs(p[:, 0])))) for g in web((0, .64), E, bow, MEM, .018, [(lambda p: np.abs(p[:, 0]) - .25 + .04 * np.sin(p[:, 2] * 16), CREAM)], 1.2)]
    for s in (1, -1):                                                    # 膜を張る すじ
        for z in (tip, tip2):
            q = np.linspace(elb, z, 9)
            main += rod(np.c_[q[:, 0] * s, bow(q[:, 0], q[:, 1]) - .016, q[:, 1]], [.022, .016, .010, .006], hexc("2aa898"), .7, 18, 10)
    # 体
    S = [orb((0, .020, .560), (.205, .180, .280), 26, 36), orb((0, .020, .400), (.200, .170, .170), 20, 30), orb((0, -.010, .760), (.195, .165, .150), 20, 30)]
    for s in (1, -1):
        S += limb([(.140 * s, 0, .800), (.300 * s, -.030, .925), (elb[0] * s, -.030, elb[1]), (.640 * s, -.060, .965), (hand[0] * s, -.110, hand[1])], [.100, .088, .072, .060, .058], 34, 18) + [orb((hand[0] * s, -.118, hand[1] - .006), (.072, .070, .062), 14, 20), orb((foot[0] * s, -.085, foot[1] - .010), (.074, .080, .066), 14, 20)]
        S += limb([(.130 * s, .010, .370), (.320 * s, -.020, .310), (foot[0] * s, -.060, foot[1])], [.090, .074, .066], 18, 18)
        S += limb([(.420 * s, -.01, .990), (.480 * s, .030, 1.090), (.440 * s, .060, 1.190)], [.056, .036, .005], 14, 12) + limb([(.540 * s, -.02, .985), (.600 * s, .020, 1.050), (.590 * s, .050, 1.120)], [.044, .028, .005], 12, 12)
    P, T = melt(S, .0098, 7, 5000, 14)
    bb = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where(p[:, 1] < 0, (p[:, 0] / .150) ** 2 + ((p[:, 2] - .560) / .280) ** 2 - 1, 1.), CREAM), (lambda p: .740 - np.abs(p[:, 0]), DARK), (lambda p: np.where(p[:, 2] < .42, .400 - np.abs(p[:, 0]), 1.), DARK)], 1.15, .17)
    main += coil(bb, (0, .475), .088, TEAL, .012, 2.2, -1)
    for s in (1, -1):
        for i in (-1, 0, 1):                                             # つかみかかる つめ
            main += [spike((hand[0] * s + .040 * i, -.172, hand[1] + .012), (hand[0] * s + .066 * i, -.245, hand[1] - .070), .024, CREAM, .8, (0, -.018, .014)), spike((foot[0] * s + .040 * i, -.150, foot[1] - .012), (foot[0] * s + .060 * i, -.215, foot[1] - .085), .023, CREAM, .8, (0, -.016, .010))]
        w = A([.700 * s, -.075, .945])                                   # 手首の 金の輪
        d = nrm(A([hand[0] * s, -.040, hand[1]]) - A([.560 * s, -.045, .985]))
        main += [gem(out(*tube([w - d * .024, w, w + d * .024], [.078, .086, .078], n=8, m=22, exact=True)), GOLD, 1.)]
    # 頭: ほおの毛が風になびく
    h = A([0, -.110, 1.010])
    S = [orb(h, (.225, .200, .180), 28, 38), orb(h + [0, -.060, -.055], (.205, .175, .115), 22, 34), orb(h + [0, -.205, -.045], (.066, .052, .044), 14, 20)]
    for s in (1, -1):
        S += limb([h + [.130 * s, .02, .110], h + [.200 * s, .05, .210], h + [.270 * s, .09, .290]], [.072, .060, .010], 16, 18)
        S += limb([h + [.170 * s, -.03, -.030], h + [.250 * s, .0, -.020], h + [.320 * s, .03, .030]], [.070, .046, .008], 14, 14) + limb([h + [.150 * s, -.03, -.085], h + [.225 * s, .0, -.105], h + [.285 * s, .02, -.085]], [.060, .038, .007], 12, 12)
    P, T = melt(S, .0086, 7, 6200, 16)
    b = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where((p[:, 1] < -.05) & (p[:, 2] > h[2] + .10), np.abs(np.abs(p[:, 0]) - .135 - .62 * (p[:, 2] - h[2] - .10)) - .030 + .10 * (p[:, 2] - h[2] - .10), 1.), hexc("ffb8a8")), (lambda p: np.where(p[:, 1] < -.08, np.minimum(np.hypot(np.abs(p[:, 0]) - .090, (p[:, 2] - h[2] - .020) * .95) - .092, p[:, 2] - h[2] + .030), 1.), CREAM)], 1.15, .17)
    main += [decal(b, (0, h[2] - .020), oval(.026, .018, 26), .008, DARK, rings=3), decal(b, (-.008, h[2] - .013), oval(.007, .004, 12), .011, WHITE, rings=1)] + mouth(b, h[2] - .058, .044, .036) + [cheek(b, (.150 * s, h[2] - .056), oval(.032, .018), hexc("ff9f92")) for s in (1, -1)]
    main += [decal(b, (.022 * s, h[2] - .062), A([(-.5, .1), (.5, .1), (.1, -1), (-.1, -1)]) * [.018, .030], .012, WHITE, rings=2) for s in (1, -1)]
    main += [brush(b, (0, h[2] + .120), [(-.006, -.060), (0, 0), (.002, .060)], [.006, .022, .005], .005, TEAL, 17)] + [brush(b, (.054 * s, h[2] + .120), [(-.020 * s, -.030), (0, .004), (.012 * s, .050)], [.004, .013, .004], .005, TEAL, 17) for s in (1, -1)]
    eye, shut = glare(b, .098, h[2] + .036, .058, .052, .018, .28, hexc("18a89a"), hexc("b0fff0"))
    P, T = melt([orb((0, -.150, .720), (.110, .060, .080), 14, 22)] + [g for x, z, l in ((0, .0, .15), (-.055, .02, .12), (.055, .02, .12), (-.100, .05, .09), (.100, .05, .09)) for g in limb([(x, -.165, .740 + z), (x * 1.25, -.205, .700 + z - l * .4), (x * 1.35, -.190, .735 + z - l)], [.046, .036, .006], 12, 12)], .0080, 4, 1500, 12)
    main += paint(P, T, CREAM, [], 1.05, .14)                            # むなげ
    # 首の長い布: うしろへ なびく
    a = np.linspace(0, 2 * np.pi, 42)
    P, T = out(*tube([(.170 * np.sin(v), -.030 - .165 * np.cos(v), .850 - .030 * np.cos(v)) for v in a], [.050, .050], n=50, m=14, exact=True))
    main += paint(P, T, hexc("f0532f"), [], 1.05, .2)
    for s, q in ((1, [(.10, .13, .87), (.28, .32, .98), (.50, .42, 1.13), (.74, .46, 1.18)]), (-1, [(-.10, .13, .87), (-.26, .34, .94), (-.46, .46, 1.05), (-.72, .50, 1.02)])):
        P, T = out(*tube(q, [.040, .075, .085, .050], n=30, m=18, flat=.26, out=(0, -1, 0), exact=True))
        main += paint(P, T, hexc("f0532f"), [(lambda p, s=s: .66 - p[:, 0] * s, hexc("ffd23a"))], 1.05, .2)
    # 大きな しまの尾と、二つの風車
    q = [(0, .140, .380), (0, .360, .320), (0, .500, .560), (0, .450, .960), (0, .370, 1.300), (0, .310, 1.500)]
    P, T = out(*tube(q, [.100, .160, .175, .145, .100, .048], n=64, m=26, out=(1, 0, 0), exact=True))
    _, _, f = along(q, [.1, .16, .17, .14, .1, .05])
    main += paint(P, T, FUR, [(lambda p: np.cos(f(p)[0] * 30) - .35, DARK)], 1.15, .17)
    main += rod([(0, .340, 1.500), (0, .130, 1.520)], .026, WOOD, .9, 8, 12)
    cols = [hexc("ff5a4e"), hexc("ffc83a"), hexc("3fb8e8"), hexc("5cc85a"), hexc("b070f0"), hexc("ff8ab8")]
    wheel = sail((0, .100, 1.520), .460, cols, 6) + sail((0, .030, 1.520), .215, [hexc("48c8b4"), hexc("fff0b8")], 6)
    wheel += rod([(.480 * np.sin(v), .125, 1.520 + .480 * np.cos(v)) for v in np.linspace(0, 2 * np.pi, 72)], .022, GOLD, .9, 72, 12)
    wheel += [gem(orb((.480 * np.sin(v), .105, 1.520 + .480 * np.cos(v)), (.036, .030, .036), 10, 16), hexc("e8404e"), .8) for v in np.linspace(0, 2 * np.pi, 7)[:-1]]
    for i in range(3):
        v = i * np.pi / 3
        wheel += rod([(-.47 * np.sin(v), .145, 1.520 - .47 * np.cos(v)), (.47 * np.sin(v), .145, 1.520 + .47 * np.cos(v))], .010, GOLD, .7, 8, 8)
    FINER[0] = False
    return {"momoguruma2": main, "momoguruma2@eye": eye, "momoguruma2@shut": shut, "momoguruma2@wheel": wheel}


def sail(o, R, cols, n=6, sweep_=.92, pitch=.30, edge=hexc("fff8ea")):
    """風を受ける羽。一枚ずつ、まん中から外へ ひねりながら広がる"""
    o, res = A(o, float), []
    for i in range(n):
        a, G = i * 2 * np.pi / n, []
        v = np.linspace(0, 1, 16)
        for u in np.linspace(0, 1, 22):
            r = R * (.07 + .93 * u)
            w = sweep_ * np.sin(np.pi * (.16 + .62 * u)) ** .8
            q = a + .55 * u ** 1.5 + w * (v - .5)
            rr = r - R * .20 * u * (v - .15) ** 2 * 1.6
            y = -pitch * R * (.25 + .75 * u) * (v - .5) - .10 * R * np.sin(np.pi * v) * u
            f = lambda d: np.c_[rr * np.sin(q), y + d * np.sqrt(np.clip(1 - np.abs(2 * v - 1) ** 6, .05, 1)), rr * np.cos(q)]
            G.append(np.vstack([f(-.009), f(.009)[::-1]]) + o)
        P, T = out(*tri(G))
        rad = lambda p: np.hypot(p[:, 0] - o[0], p[:, 2] - o[2]) / R
        res += paint(P, T, cols[i % len(cols)], [(lambda p: .83 - rad(p), edge), (lambda p: np.abs(rad(p) - .66) - .035, edge)], 1., .17)
    return res + [gem(orb(o + [0, -.040, 0], (.060, .034, .060), 14, 24), GOLD, .9), gem(orb(o + [0, -.072, 0], (.026, .018, .026), 12, 18), hexc("e8404e"), .8)]


# ---- 火の谷: 岩の露天ぶろを しょった大亀
def yuokegame2():
    SKIN, SKIN2, BELLY, ROCK, ROCK2, YU, YU2, TILE = hexc("4fb088"), hexc("2f8068"), hexc("fff0c4"), hexc("7d7a90"), hexc("a8a6ba"), hexc("6fdce6"), hexc("e4ffff"), hexc("d8502f")
    FINER[0] = True
    c = A([0, .200, 0])
    # 体
    P, T = melt([orb((0, .200, .310), (.480, .500, .190), 24, 44), orb((0, -.300, .360), (.230, .230, .180), 18, 28)], .0130, 8, 2800, 12)
    main = paint(P, T, SKIN, [(lambda p: p[:, 2] - .240, BELLY)], 1.15, .17)
    for s in (1, -1):
        for y, x in ((-.180, .440), (.560, .430)):
            P, T = melt([tube([(x * .78 * s, y * .85 + .03, .370), (x * 1.10 * s, y, .260), (x * 1.16 * s, y - .02, .080)], [.150, .150, .135], n=18, m=24), orb((x * 1.16 * s, y - .060, .056), (.145, .165, .056), 14, 24)], .0110, 7, 1700, 12)
            lb = bv(P, T)
            main += [grade(g, lambda p: (SKIN2, .55 * sm(.20, .03, p[:, 2]))) for g in paint(P, T, SKIN, [], 1.1, .17)]
            o_ = A([x * 1.06 * s, y, .26])
            for i, (z, n_) in enumerate(((.415, 3), (.325, 4), (.235, 3))):      # 足の うろこ
                for j in range(n_):
                    a = s * (np.pi / 2 - .62) + (j - (n_ - 1) / 2) * .62
                    k = lb.ray_cast(tuple(o_ + [np.sin(a), -np.cos(a), z - .26]), (-np.sin(a), np.cos(a), 0))[0]
                    if k is not None:
                        nn = A([np.sin(a), -np.cos(a), .25])
                        k = A(k)
                        main.append(gem(out(*tube([k + [0, 0, .050] - nn * .012, k + nn * .010, k - [0, 0, .050] - nn * .004], [.026, .046, .014], n=14, m=18, flat=.42, out=tuple(nn), exact=True)), SKIN2, .85, .22))
            main += claws((x * 1.16 * s, y - .060, .050), .150, 3, .070, .032, BELLY, 1.3)
    main += [spike((0, .660, .270), (.050, .950, .340), .095, SKIN, 1.1, (0, 0, -.03))]
    # こうらの土台: 木の板と たが
    n = 18
    P, T = lathe([(.05, .330), (.470, .320), (.540, .350), (.585, .460), (.600, .560), (.560, .580), (.05, .570)], c, 130, 1., 44)
    w = lambda p: np.arctan2(p[:, 0], -(p[:, 1] - c[1])) * n / 2
    main += paint(P, T, hexc("d89a5c"), [(lambda p: np.where((p[:, 2] < .555) & (p[:, 2] > .34), np.abs(np.sin(w(p))) - .070, 1.), hexc("7a4826"))], 1.15, .2)
    for z, r in ((.400, .552), (.505, .592)):
        P, T = lathe([(r - .03, -.022), (r + .008, -.022), (r + .024, -.011), (r + .024, .011), (r + .008, .022), (r - .03, .022)], c + [0, 0, z], 110, 1., 18)
        main += paint(P, T, GOLD, [], 1., .24)
    # 岩ぶち。大小の石を ぐるりと
    rng = np.random.default_rng(3)
    for i in range(17):
        a = i * 2 * np.pi / 17 + .05
        k = rng.uniform(.085, .125)
        P, T = out(*orb(c + [.505 * np.sin(a), -.505 * np.cos(a), .610 + .2 * (k - .08)], (k * 1.02, k * .95, k * rng.uniform(.70, .95)), 16, 24))
        P = P + .07 * k * np.sin(P * 31 + i * 1.7)[:, [1, 2, 0]]
        main += [grade(g, lambda p: (WHITE, .28 * sm(.62, .72, p[:, 2]))) for g in paint(P, T, ROCK if i % 3 else ROCK2, [], 1.05, .22)]
    m = lambda p: np.hypot(p[:, 0], p[:, 1] - c[1])
    P, T = lathe([(.01, .632), (.200, .634), (.440, .628), (.470, .610), (.470, .560), (.01, .560)], c, 84)
    main += paint(P, T, YU, [(lambda p: np.where(p[:, 2] > .60, np.abs(m(p) - .20 - .018 * np.sin(5 * np.arctan2(p[:, 0], p[:, 1] - c[1]))) - .014, 1.), YU2), (lambda p: np.where(p[:, 2] > .60, np.abs(m(p) - .34 - .016 * np.sin(7 * np.arctan2(p[:, 0], p[:, 1] - c[1]))) - .010, 1.), YU2)], .6, .1)
    for x, y, r in ((.250, -.140, .070), (.130, -.260, .060), (-.120, -.200, .066)):
        o = c + [x, y, .645]
        main += [gem(orb(o, (r, r, r * .88), 16, 24), hexc("ffd23a"), .95, .2), gem(orb(o + [0, 0, r * .86], (r * .2, r * .2, r * .1), 8, 12), hexc("5fa04a"), .5)]
    # 湯口: 竹の といから お湯
    main += rod([c + [-.480, .050, .70], c + [-.480, .050, .98]], .034, hexc("7ab85a"), 1., 8, 16) + rod([c + [-.540, .050, .95], c + [-.290, .020, .880]], .032, hexc("8ac868"), 1., 10, 16)
    main += [gem(out(*tube([c + [-.290, .020, .872], c + [-.235, .012, .800], c + [-.220, .010, .640]], [.024, .028, .050], n=14, m=14, exact=True)), YU2, .7, .1)]
    # あずまや: 朱の柱と、そった屋根
    o = c + [.0, .220, 0]
    for x in (-.290, .290):
        for y in (-.140, .180):
            main += rod([o + [x, y, .60], o + [x, y, 1.15]], .026, TILE, .95, 8, 14)
    G = []
    t = np.linspace(0, 2 * np.pi, 96, endpoint=False)
    sq = 1 / np.maximum(np.abs(np.sin(t)), np.abs(np.cos(t))) ** .88
    for u in np.linspace(0, 1, 12):
        k = 1 - .78 * u
        G.append(np.c_[.450 * k * np.sin(t) * sq, -.330 * k * np.cos(t) * sq, 1.150 + .230 * u ** 1.5 + .090 * (1 - u) ** 3 * np.abs(np.sin(2 * t)) ** 6] + [o[0], o[1] + .02, 0])
    c1 = A([o[0], o[1] + .02, 0])
    G = [(G[0] - c1) * [.5, .5, 1] + c1 - [0, 0, .01], (G[0] - c1) * [.97, .97, 1] + c1 - [0, 0, .040]] + G
    P, T = out(*tri(G))
    main += paint(P, T, hexc("2f4f8a"), [], 1.2, .24)
    rb = bv(P, T)
    for sx, sy, hx, hy in ((1, 0, .45, .33), (-1, 0, .45, .33), (0, 1, .33, .45), (0, -1, .33, .45)):      # 瓦の すじ
        for v in np.linspace(-.86, .86, 11 if sx else 15):
            u = np.linspace(.99, max(.24, abs(v)), 22)
            O = np.c_[c1[0] + (sx * u * .45 if sx else v * u[0] * .45 * np.ones(22)), c1[1] + (sy * u * .33 if sy else v * u[0] * .33 * np.ones(22)), np.full(22, 2.5)]
            main += trace(rb, O, np.tile([0, 0, -1.], (22, 1)), [.0085, .0085, .0075], hexc("7fb0f0"), .006, .2)
    main += rod([c1 + [-.130, 0, 1.385], c1 + [0, 0, 1.375], c1 + [.130, 0, 1.385]], [.040, .036, .040], hexc("38527c"), 1., 10, 14) + [gem(orb(c1 + [.140 * s, 0, 1.395], (.036, .036, .040), 10, 16), GOLD, .9) for s in (1, -1)]
    yb = o[1] - .185                                                     # のれん: 湯けむりのしるし
    for i, x in enumerate((-.180, 0, .180)):
        E = np.vstack([np.c_[np.linspace(x - .084, x + .084, 8), np.full(8, 1.130)], np.c_[np.full(8, x + .084), np.linspace(1.11, .960, 8)], np.c_[np.linspace(x + .084, x - .084, 8), np.full(8, .945)], np.c_[np.full(8, x - .084), np.linspace(.960, 1.11, 8)]])
        main += web((x, 1.04), E, lambda a, z: yb + .010 * np.sin(z * 20), hexc("2f58a4"), .012, [], .9)
        for d in (-.012, .012):
            main += rod([(x + .042 * np.sin(v), yb + .010 * np.sin(1.035 * 20) + d, 1.035 + .042 * np.cos(v)) for v in np.linspace(0, 2 * np.pi, 24)], .009, WHITE, 0, 24, 8)
    # 首と頭
    h = A([0, -.640, .800])
    S = [tube([(0, -.300, .400), (0, -.480, .480), (0, -.590, .680)], [.190, .165, .150], n=20, m=26), orb(h, (.240, .225, .200), 28, 38), orb(h + [0, -.070, -.055], (.230, .200, .130), 22, 34)]
    P, T = melt(S, .0095, 7, 5600, 16)
    b = bv(P, T)
    main += paint(P, T, SKIN, [(lambda p: np.where(p[:, 1] < -.66, p[:, 2] - h[2] + .080 + .05 * np.cos(p[:, 0] * 9), np.where(p[:, 1] < -.44, np.abs(p[:, 0]) - .085 - .2 * (p[:, 2] - .45) if False else np.where(p[:, 2] < h[2] - .14, np.abs(p[:, 0]) - .090, 1.), 1.)), BELLY)], 1.15, .17)
    main += [cheek(b, (.160 * s, h[2] - .050), oval(.040, .024), hexc("ff9a7a")) for s in (1, -1)] + mouth(b, h[2] - .068, .064, .050)
    main += [decal(b, (.018 * s, h[2] - .004), oval(.0065, .005, 12), .006, SKIN2, rings=1) for s in (1, -1)] + [spot(b, (x, h[2] + z), r, r * .8, SKIN2, .004) for x, z, r in ((-.180, .100, .020), (-.200, .056, .013), (.184, .094, .018), (.206, .056, .012))]
    eye, shut = glare(b, .108, h[2] + .046, .056, .050, .020, .16, hexc("c07a22"), hexc("ffe08a"))
    for s in (1, -1):                                                    # 仙人の ひげと、流れる まゆ
        main += rod([h + [.040 * s, -.268, -.038], h + [.120 * s, -.318, -.066], h + [.205 * s, -.310, -.150], h + [.235 * s, -.290, -.285], h + [.280 * s, -.300, -.345]], [.013, .022, .019, .012, .003], WHITE, .9, 30, 14)
        main += rod([h + [.050 * s, -.215, .100], h + [.120 * s, -.215, .135], h + [.200 * s, -.150, .125], h + [.262 * s, -.110, .055], h + [.290 * s, -.110, -.030]], [.018, .030, .026, .017, .003], WHITE, .95, 28, 14)
    S = []
    for x, l, y in ((0, .330, .0), (.040, .270, .012), (-.040, .270, .012), (.076, .200, .030), (-.076, .200, .030)):
        S += limb([h + [x * .8, -.225 + y, -.125], h + [x * 1.25, -.285 + y, -.125 - l * .45], h + [x * 1.1 + .02 * np.sin(x * 50), -.255 + y, -.125 - l]], [.040, .036, .005], 18, 14)
    P, T = melt(S, .0072, 4, 2000, 12)
    main += [grade(g, lambda p: (hexc("b8dcec"), .55 * sm(h[2] - .22, h[2] - .46, p[:, 2]))) for g in paint(P, T, WHITE, [], 1., .14)]
    bb = bv(P, T)
    for x, l in ((-.030, .13), (.030, .13), (0, .19)):
        main += [brush(bb, (x, h[2] - .190), [(0, 0), (.006, -l * .5), (-.002, -l)], [.002, .0055, .001], .004, hexc("93b8cc"), 15)]
    tz = h[2] + .182
    P, T = melt([orb((0, -.640, tz), (.160, .118, .038), 14, 24), orb((-.040, -.646, tz + .040), (.118, .090, .034), 12, 20)], .0085, 5, 1100, 12)
    main += paint(P, T, WHITE, [(lambda p: np.abs(p[:, 0] - .095) - .016, hexc("d8502f")), (lambda p: np.abs(p[:, 0] - .045) - .010, hexc("d8502f"))], 1.05, .12)
    for z in np.linspace(.420, .640, 4):                                  # のどの しわ
        main += [brush(b, (0, z), [(-.072, .006), (0, -.008), (.072, .006)], [.002, .006, .002], .004, hexc("d8a868"), 17)]
    a = np.linspace(0, 2 * np.pi, 46)                                     # 首の しめなわ
    P, T = out(*tube([(.182 * np.sin(v), -.535 - .168 * np.cos(v), .580 - .060 * np.cos(v)) for v in a], [.036, .036], n=54, m=14, exact=True))
    main += paint(P, T, hexc("f0d488"), [(lambda p: np.sin(np.arctan2(p[:, 0], -p[:, 1] - .5) * 18 + p[:, 2] * 60) - .3, hexc("c89a48"))], 1., .2) + [gem(orb((0, -.735, .495), (.046, .042, .050), 14, 20), GOLD, 1.)]
    fl = []
    for x, y, z, k in ((-.330, .02, .90, 1.), (.430, .0, .86, .9), (.130, -.16, .80, .7)):                 # もくもくと のぼる 湯けむり
        q = path([(x, y, z), (x + .050 * k, y, z + .10 * k), (x - .030 * k, y, z + .21 * k), (x + .050 * k, y, z + .33 * k)], 9)
        P, T = melt([orb(p + [.022 * k * np.sin(i * 2.4), 0, 0], (r * k,) * 3, 14, 20) for i, (p, r) in enumerate(zip(q, (.034, .050, .060, .064, .060, .054, .046, .036)))], .0085, 4, 900, 12)
        fl += [grade(g, lambda p, z=z: (hexc("bfeaf2"), .6 * sm(z + .12, z - .02, p[:, 2]))) for g in paint(P, T, WHITE, [], .9, .12)]
    FINER[0] = False
    return {"yuokegame2": main, "yuokegame2@eye": eye, "yuokegame2@shut": shut, "yuokegame2@float": fl}


# ---- 本島の森: どんぐりの笠をかぶった 大だぬき
def dongurin2():
    FUR, NUT, NUT2, CAPC, DARK, LEAF, ORG = hexc("a8703c"), hexc("c98344"), hexc("f6d494"), hexc("7c4e2c"), hexc("553424"), hexc("62b844"), hexc("f0913a")
    FINER[0] = True
    # どんぐりの形の、大きなおなか
    S = [orb((0, .020, .480), (.370, .330, .340), 30, 46), orb((0, .010, .740), (.290, .255, .230), 24, 36)]
    for s in (1, -1):
        S += [tube([(.180 * s, .0, .260), (.200 * s, -.020, .090)], [.125, .105], n=12, m=20), orb((.205 * s, -.080, .056), (.110, .160, .056), 14, 24)]
    P, T = melt(S, .0125, 8, 4600, 14)
    b = bv(P, T)
    main = paint(P, T, FUR, [(lambda p: p[:, 2] - .165 - .016 * np.sin(np.arctan2(p[:, 0] - .2 * np.sign(p[:, 0]), p[:, 1]) * 6), DARK), (lambda p: np.where(p[:, 1] < 0, (p[:, 0] / .270) ** 2 + ((p[:, 2] - .500) / .265) ** 2 - 1, 1.), NUT2)], 1.2, .17)
    main += toes((.205 * 1, -.232, .056), .055) + toes((-.205, -.232, .056), .055) + coil(b, (0, .500), .125, NUT, .015, 2.0, -1)
    # 落ち葉のマント: 段がさね
    rng = np.random.default_rng(5)
    cols = [(hexc("f0913a"), hexc("ffd070")), (hexc("d8502f"), hexc("ffa86a")), (hexc("e8b83a"), hexc("fff0a0")), (hexc("7cb848"), hexc("c8ec86"))]
    for j, (z, r, l, n) in enumerate(((.420, .375, .26, 13), (.570, .370, .26, 13), (.720, .330, .26, 12), (.850, .270, .26, 11))):
        for i, a in enumerate(np.linspace(.95, 2 * np.pi - .95, n)):
            p = A([r * np.sin(a), .020 - r * .90 * np.cos(a), z])
            d = A([np.sin(a), -np.cos(a), 0])
            col = cols[(i * 3 + j * 2 + int(rng.integers(0, 2))) % 4]
            main += leaf(p, p + d * .085 + [0, 0, -l], .085, col[0], col[1], d + [0, 0, .35])
    P, T = lathe([(.170, -.036), (.262, -.034), (.282, 0), (.262, .034), (.170, .036)], (0, .010, .905), 80, .90, 14)
    main += paint(P, T, hexc("d8452f"), [(lambda p: np.abs(p[:, 2] - .905) - .009, GOLD)], 1., .2) + bow_((0, -.245, .895), 1.1, hexc("d8452f"))
    # うで: 腹つづみの手と、つえの手
    for s, q in ((-1, [(-.250, .0, .800), (-.450, -.080, .670), (-.390, -.300, .600)]), (1, [(.250, .0, .800), (.460, -.060, .700), (.500, -.240, .760)])):
        H = []
        if s > 0:                                                        # つえを にぎる指
            o_ = A([.520, -.270, .770])
            for dz in (.066, .0, -.066):
                H += limb([o_ + [-.066 * np.sin(u), .066 * np.cos(u), dz] for u in np.linspace(-.4, 1.5 * np.pi, 12)], [.040, .041, .038, .032], 26, 13)
        else:                                                            # おなかを たたく手
            w = A(q[2])
            for k_, l in ((-.070, .085), (-.022, .105), (.028, .105), (.074, .080)):
                H += limb([w + [.030, -.040, k_], w + [.060, -.050 - l * .4, k_ * 1.15], w + [.110, -.040 - l * .7, k_ * 1.2]], [.042, .038, .030], 14, 13)
        P, T = melt(limb(q, [.118, .102, .090], 24, 20) + H, .0085, 4, 2800, 10)
        e = A(q[1])
        main += paint(P, T, FUR, [(lambda p, e=e: p[:, 1] - e[1] + .050, DARK)], 1.1, .17)
    for s in (1, -1):                                                    # 肩の どんぐりの笠
        o_ = A([.335 * s, -.010, .868])
        P, T = lathe([(.02, .105), (.070, .096), (.120, .060), (.146, .010), (.142, -.018), (.110, -.022), (.02, -.010)], (0, 0, 0), 64, 1., 24)
        K = paint(P, T, CAPC, [(lambda p: p[:, 2] + .006, GOLD)], 1.1, .2)
        kb_ = bv(P, T)
        for d_ in (1, -1):
            for i in range(10):
                v = np.linspace(0, 1, 16)
                a = 2 * np.pi * i / 10 + d_ * v * 1.2
                D = np.c_[np.sin(a) * np.cos(v * 1.25), -np.cos(a) * np.cos(v * 1.25), .05 + np.sin(v * 1.25)]
                K += trace(kb_, D * .6, -nrm(D), [.003, .0042, .003], hexc("4e301e"), .002, .2)
        K += rod([(0, 0, .095), (.006, 0, .135)], [.018, .014], hexc("6e4628"), .9, 6, 10)
        main += [(A(q_[0]) + o_, *q_[1:]) for q_ in turn(K, A([0, 0, 0]), 1, .62 * s)]
    # 木のつえ: 若葉と、どんぐりの鈴
    o = A([.520, -.270, 0])
    main += rod([o + [-.010, 0, .04], o + [.010, 0, .60], o + [-.010, 0, 1.15], o + [.030, 0, 1.50]], [.036, .032, .030, .034], hexc("7a4e2c"), 1., 26, 14)
    main += rod([o + [.020, 0, 1.44], o + [.150, 0, 1.58], o + [.170, 0, 1.72], o + [.070, 0, 1.80], o + [-.030, 0, 1.74], o + [-.010, 0, 1.64]], [.034, .030, .026, .022, .018, .008], hexc("7a4e2c"), 1., 34, 12)
    main += rod([o + [-.005, 0, 1.20], o + [-.110, 0, 1.32], o + [-.130, 0, 1.42]], [.020, .016, .010], hexc("7a4e2c"), .9, 12, 10)
    for a, e in (((.16, 0, 1.70), (.300, -.04, 1.80)), ((.07, 0, 1.80), (.100, -.04, 1.97)), ((-.13, 0, 1.42), (-.260, -.04, 1.50)), ((-.13, 0, 1.42), (-.110, -.04, 1.58)), ((.13, 0, 1.55), (.270, -.04, 1.56))):
        main += leaf(o + A(a), o + A(e), .052, LEAF, hexc("a4e070"), (0, -1, .3))
    g = o + [.070, -.0, 1.56]
    main += rod([g + [0, 0, .20], g + [0, 0, .06]], .007, hexc("d8452f"), .6, 6, 8)
    P, T = lathe([(.004, -.080), (.030, -.055), (.056, .0), (.056, .030), (.02, .040)], g, 40, 1., 18)
    main += paint(P, T, GOLD, [], .95) + [gem(orb(g + [0, 0, .042], (.066, .066, .034), 12, 20), CAPC, .95)]
    # 頭
    h = A([0, -.060, 1.110])
    S = [orb(h, (.270, .235, .210), 28, 40), orb(h + [0, -.060, -.065], (.255, .210, .140), 22, 36), orb(h + [0, -.235, -.055], (.085, .070, .056), 16, 22)]
    for s in (1, -1):
        S += limb([h + [.200 * s, -.02, -.030], h + [.300 * s, .0, -.060], h + [.370 * s, .03, -.030]], [.085, .058, .010], 14, 14) + limb([h + [.170 * s, -.02, -.100], h + [.255 * s, .0, -.150], h + [.310 * s, .02, -.150]], [.075, .048, .009], 12, 12)
    P, T = melt(S, .0095, 7, 6200, 16)
    hb = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where(p[:, 1] < -.10, ((np.abs(p[:, 0]) - .118) * np.cos(.45) - (p[:, 2] - h[2] - .020) * np.sin(.45)) ** 2 / .0086 + ((np.abs(p[:, 0]) - .118) * np.sin(.45) + (p[:, 2] - h[2] - .020) * np.cos(.45)) ** 2 / .0050 - 1, 1.), DARK), (lambda p: np.where(p[:, 1] < -.10, np.minimum(np.hypot(p[:, 0], (p[:, 2] - h[2] + .075) * 1.2) - .135, np.abs(p[:, 0]) - .045), 1.), NUT2)], 1.2, .17)
    main += [decal(hb, (0, h[2] - .030), oval(.036, .024, 30), .009, DARK, rings=3), decal(hb, (-.010, h[2] - .022), oval(.010, .005, 14), .013, WHITE, rings=1)] + mouth(hb, h[2] - .082, .062, .044) + [cheek(hb, (.158 * s, h[2] - .066), oval(.032, .019), hexc("ff9a86")) for s in (1, -1)]
    eye, shut = glare(hb, .114, h[2] + .030, .064, .056, .018, .20, hexc("e8a02a"), hexc("fff0a0"))
    main += [brush(hb, (.108 * s, h[2] + .104), [(-.052 * s, -.012), (0, .012), (.056 * s, .012)], [.008, .022, .006], .008, NUT2, 21) for s in (1, -1)]
    # どんぐりの笠
    hat = []
    P, T = lathe([(.10, .0), (.350, -.022), (.440, -.030), (.462, -.004), (.445, .050), (.370, .145), (.240, .225), (.060, .260)], (0, 0, 0), 110, .96, 40)
    kb = bv(P, T)
    hat += paint(P, T, CAPC, [(lambda p: np.where(p[:, 2] < .016, .405 - np.hypot(p[:, 0], p[:, 1]), 1.), hexc("a8703c"))], 1.2, .18)
    for d in (1, -1):
        for i in range(18):
            v = np.linspace(0, 1, 26)
            a = 2 * np.pi * i / 18 + d * v * 1.25
            D = np.c_[np.sin(a), -np.cos(a), 0 * a]
            k = np.c_[D[:, :2], .030 + .215 * np.sin(v * np.pi / 2) + .26 * v ** 2]
            hat += trace(kb, k, nrm(A([0, 0, .05]) - k), [.005, .006, .004], hexc("4e301e"), .0025)
    hat += rod([(0, 0, .245), (.008, 0, .320), (.050, 0, .390)], [.044, .034, .038], hexc("6e4628"), 1., 12, 14)
    hat += leaf((.03, -.03, .262), (-.330, -.180, .230), .100, LEAF, hexc("a4e070"), (-.1, -.6, 1)) + leaf((.03, -.02, .265), (.270, -.170, .265), .074, hexc("7cc84e"), hexc("b8ec86"), (.1, -.5, 1))
    for s in (1, -1):                                                    # 笠から出た耳
        P, T = out(*orb((.262 * s, -.03, .265), (.092, .046, .100), 14, 22))
        hat += paint(P, T, FUR, [(lambda p, s=s: np.where(p[:, 1] < -.03, np.hypot(p[:, 0] - .266 * s, p[:, 2] - .280) - .052, 1.), NUT2)], 1.05)
    main += [(A(q[0]) + [0, -.045, h[2] + .135], *q[1:]) for q in turn(hat, A([0, 0, 0]), 0, -.10)]
    # 太い しまの尾
    q = [(-.060, .280, .280), (-.200, .520, .230), (-.420, .640, .380), (-.490, .600, .680), (-.430, .540, .920)]
    P, T = out(*tube(q, [.090, .160, .195, .165, .008], n=48, m=28, exact=True))
    _, _, f = along(q, [.1, .16, .19, .16, .01])
    main += paint(P, T, FUR, [(lambda p: np.cos(f(p)[0] * 22) * -1 - .05, DARK)], 1.15, .17)
    fl = []
    for x, z, a, c in ((-.640, 1.300, .5, 0), (.760, 1.050, -.4, 1), (-.720, .800, 1.2, 2), (-.420, 1.620, .1, 2)):
        fl += leaf((x, 0, z), (x + .130 * np.cos(a), -.02, z + .130 * np.sin(a)), .045, *cols[c], (0, -1, .3))
    FINER[0] = False
    return {"dongurin2": main, "dongurin2@eye": eye, "dongurin2@shut": shut, "dongurin2@float": fl}


def oban(k):
    """大判: たて長の金の板（中心は原点、正面は -y）。横すじと、まん中の極印"""
    P, T = lathe([(.01, -.018), (.158, -.018), (.166, -.027), (.184, -.018), (.184, .018), (.166, .027), (.158, .018), (.01, .018)], (0, 0, 0), 88, 1.60, 24)
    t = np.arctan2(P[:, 0], P[:, 1] / 1.6)
    P = P * np.c_[1 + .10 * np.sin(2 * t) ** 2, 1 + .07 * np.sin(2 * t) ** 2, np.ones(len(P))] * k      # 角の張った だ円
    m = lambda p: np.hypot(p[:, 0], p[:, 1] / 1.6) / k
    R = turn(paint(P, T, hexc("e8981a"), [(lambda p: m(p) - .160, hexc("f8b82c"))], 1.05, .30), A([0, 0, 0]), 0, np.pi / 2)
    for y in (-.019, .019):
        for z in (-.215, -.175, -.135, -.095, .095, .135, .175, .215):
            w = .150 * np.sqrt(1 - (z / .262) ** 2)
            R += rod([A([-w, y, z]) * k, A([w, y, z]) * k], .0062 * k, hexc("c8760e"), 0, 5, 7)
        R += rod([A([.056 * np.sin(v), y, .056 * np.cos(v)]) * k for v in np.linspace(0, 2 * np.pi, 30)], .0085 * k, hexc("b0600a"), 0, 30, 8)
        for q0, q1 in (((0, .034), (0, -.034)), ((0, -.030), (.022, -.030)), ((0, -.010), (.018, -.010))):
            R += rod([A([q0[0], y, q0[1]]) * k, A([q1[0], y, q1[1]]) * k], .0085 * k, hexc("b0600a"), 0, 5, 8)
    return R


# ---- 本島の浜: 大判を しょった よろいがに
def kozenigani2():
    CRAB, CRAB2, DEEP = hexc("e04430"), hexc("ffb48c"), hexc("a82a2c")
    FINER[0] = True
    # こうら: 横に広い かぶとの形
    S = [orb((0, .020, .560), (.470, .330, .250), 28, 48), orb((0, -.060, .480), (.430, .300, .190), 24, 44)]
    for s in (1, -1):
        S += limb([(.380 * s, -.020, .640), (.520 * s, -.030, .740), (.600 * s, -.030, .860)], [.110, .070, .010], 16, 16) + limb([(.400 * s, -.020, .540), (.560 * s, -.020, .580), (.650 * s, -.020, .650)], [.100, .056, .009], 14, 14)
    P, T = melt(S, .0120, 7, 6400, 16)
    b = bv(P, T)
    main = paint(P, T, CRAB, [(lambda p: np.where(p[:, 1] < .05, p[:, 2] - .395 - .10 * p[:, 0] ** 2, p[:, 2] - .400), CRAB2), (lambda p: .560 - np.abs(p[:, 0]), CRAB2)], 1.2, .18)
    main += [brush(b, (0, .470), [(-.110, .030), (-.050, -.006), (0, .006), (.050, -.006), (.110, .030)], [.004, .011, .012, .011, .004], .009, INK, 41)] + [cheek(b, (.245 * s, .500), oval(.040, .024), hexc("ff9a80")) for s in (1, -1)]
    main += [decal(b, (x, .458), A([(-.5, .1), (.5, .1), (.1, -1), (-.1, -1)]) * [.030, .042], .013, WHITE, rings=2) for x in (-.060, .060)]
    main += [spot(b, (x, z), r, r * .8, DEEP, .004) for x, z, r in ((-.330, .660, .026), (.335, .655, .024), (-.290, .715, .016), (.295, .712, .018))]
    eye, shut = glare(b, .132, .600, .080, .070, .020, .30, hexc("e88a1e"), hexc("fff0a0"))
    # かぶと: 金のつのと、古い銭
    P, T = shell([.700, .760, .820, .860], [.345, .330, .260, .120], [-1.25, -1.25, -1.3, -1.4], [1.25, 1.25, 1.3, 1.4], .026, .98, (0, .020), 56, 22)
    main += paint(P, T, hexc("3a3050"), [(lambda p: p[:, 2] - .722, GOLD)], 1.1, .22)
    for a in np.linspace(-.95, .95, 6):
        main.append(gem(orb((.322 * np.sin(a), .020 - .330 * np.cos(a), .765), (.015, .015, .015), 8, 12), GOLD, .6))
    for s in (1, -1):
        Q = [(.050 * s, -.320, .790), (.150 * s, -.360, .890), (.270 * s, -.370, 1.040), (.300 * s, -.360, 1.230)]
        P, T = out(*tube(Q, [.040, .054, .046, .006], n=30, m=16, flat=.40, out=(0, -1, 0), exact=True))
        main += paint(P, T, GOLD, [], 1.05, .24)
    c = A([0, -.350, .850])
    a = np.linspace(0, 2 * np.pi, 56, endpoint=False)
    sq = lambda r: np.c_[r * np.sin(a), r * np.cos(a)] / np.maximum(np.abs(np.sin(a)), np.abs(np.cos(a)))[:, None] ** .9
    ci = lambda r: np.c_[r * np.sin(a), r * np.cos(a)]
    rg = lambda q, y: np.c_[c[0] + q[:, 0], np.full(56, c[1] + y), c[2] + q[:, 1]]
    P, T = tri([rg(sq(.030), 0), rg(sq(.034), -.022), rg(ci(.080), -.018), rg(ci(.095), -.024), rg(ci(.106), -.012), rg(ci(.106), .012), rg(ci(.08), .018), rg(sq(.034), .018), rg(sq(.030), 0)], cap=False)
    P, T = (P, T) if np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])[np.argmin(P[T].mean(1)[:, 1]), 1] < 0 else (P, T[:, ::-1])
    main += paint(P, T, hexc("d89a52"), [(lambda p: .078 - np.hypot(p[:, 0], p[:, 2] - c[2]), hexc("f4c478"))], 1.05, .2)
    # 背の大判: 扇のように ひろげる
    for v, k, y in ((-.95, 1.10, .300), (.95, 1.10, .300), (-.48, 1.32, .270), (.48, 1.32, .270), (0, 1.60, .235)):
        G = [(A(g[0]) + [0, 0, .46 * k], *g[1:]) for g in oban(k)]
        main += [(A(g[0]) + [0, y, .640], *g[1:]) for g in turn(turn(G, A([0, 0, 0]), 1, v), A([0, 0, 0]), 0, -.10)]
    P, T = out(*tube([(-.330, .330, .700), (0, .395, .660), (.330, .330, .700)], [.062, .070, .062], n=24, m=18, exact=True))      # 大判を しばる 赤いひも
    main += paint(P, T, hexc("3a3050"), [(lambda p: np.cos(p[:, 0] * 60) - .5, GOLD)], 1., .2)
    # 巨大な はさみ（左右で大きさちがい）
    for s, k in ((1, 1.25), (-1, 1.)):
        q = [(.400 * s, -.080, .470), (.640 * s, -.150, .430), (.720 * s, -.230, .600)]
        P, T = melt(limb(q, [.090, .085, .095], 22, 20), .0100, 5, 1200, 12)
        main += paint(P, T, CRAB, [], 1.1, .18)
        o = A([.745 * s, -.260, .740])
        P, T = melt([orb(o, (.165 * k, .115 * k, .165 * k), 18, 28), tube([o + A([.100 * s, 0, .070]) * k, o + A([.185 * s, -.01, .260]) * k, o + A([.050 * s, -.02, .430]) * k], [.105 * k, .092 * k, .014], n=24, m=20), tube([o + A([-.080 * s, 0, .080]) * k, o + A([-.150 * s, -.01, .220]) * k, o + A([-.060 * s, -.02, .350]) * k], [.078 * k, .066 * k, .012], n=20, m=18)], .0115, 6, 2400, 14)
        main += paint(P, T, CRAB, [(lambda p, o=o, k=k: o[2] + .245 * k - p[:, 2] + .012 * np.sin(p[:, 0] * 60), CRAB2)], 1.15, .18)
        for x0, z0, x1, z1 in ((.085, .170, .030, .185), (.085, .250, .026, .262), (-.060, .150, -.010, .172), (-.064, .225, -.014, .242)):      # はさみの 歯
            main.append(spike(o + A([x0 * s, -.03, z0]) * k, o + A([x1 * s, -.045, z1]) * k, .034 * k, hexc("fff0d0"), .8))
        cb = bv(P, T)
        for z, n_, w_ in ((.075, 3, .078), (-.010, 3, .074), (-.085, 2, .066)):                                      # はさみの よろい板
            for i in range(n_):
                main += scute(cb, (o[0], o[1]), (i - (n_ - 1) / 2) * .62 + .25 * s, o[2] + z * k, w_ * k, .100 * k, [hexc("c03428"), hexc("f0604a")][(i + int(z * 100)) % 2], .1)
        for j, (dx, dz) in enumerate(((.135, -.03), (.175, .09), (.190, .20))):
            p = o + A([dx * s, -.01, dz]) * k
            main.append(spike(p, p + A([.085 * s, 0, .030]) * k, .032 * k, GOLD, .9))
        w = A(q[2])
        main += [gem(out(*tube([w + [0, .010, -.040], w + [.004 * s, -.006, .0], w + [.008 * s, -.015, .040]], [.108, .120, .108], n=8, m=22, exact=True)), GOLD, 1.)]
    # 足: 三対。よろいの節
    for s in (1, -1):
        for i, (x, y) in enumerate(((.470, -.220), (.600, .040), (.540, .300))):
            q = [(.300 * s, y * .6, .440), (x * 1.0 * s, y, .480), (x * 1.22 * s, y * 1.15, .240), (x * 1.20 * s, y * 1.25, .008)]
            main += [gem(out(*tube(q, [.075, .070, .050, .008], n=30, m=16, exact=True)), CRAB, 1.05, .18)]
            lb = bv(*main[-1][:2])
            C = path(q, 30)
            for m_, w_ in ((14, .058), (19, .046)):                      # すねの よろい板
                for a in (-.5, .5):
                    main += scute(lb, (C[m_][0], C[m_][1]), s * (.7 + .3 * i) + a, C[m_][2], w_, .100, hexc("b83028"), .1)
            j = 12
            d = nrm(C[j + 1] - C[j - 1])
            main += [gem(out(*tube([C[j] - d * .030, C[j], C[j] + d * .030], [.070, .084, .070], n=6, m=18, exact=True)), GOLD, .9)]
    fl = []
    for x, z, k in ((.480, 1.450, .050), (-.560, 1.380, .042), (-.960, 1.180, .036), (.120, 1.680, .034)):
        t = np.linspace(0, 2 * np.pi, 32, endpoint=False)
        w = k * (.28 + .72 * np.abs(np.cos(2 * t)) ** 3)
        fl.append(gem(out(*tri([np.c_[x + w * v * np.sin(t), np.full(32, y), z + w * v * np.cos(t)] for v, y in ((.05, -.014), (1, 0), (.05, .014))])), hexc("fff2a0"), .5, 0))
    FINER[0] = False
    return {"kozenigani2": main, "kozenigani2@eye": eye, "kozenigani2@shut": shut, "kozenigani2@float": fl}


def big_key(k0, k1, r, col=GOLD):
    """三つ輪の大鍵。k0: 歯のがわ, k1: 輪のがわ"""
    k0, k1 = A(k0, float), A(k1, float)
    d = nrm(k1 - k0)
    n_ = A([d[2], 0, -d[0]])
    R = rod([k0, k1], r, col, 1., 12, 16)
    for t in (-.10, .02):
        R += rod([k1 + d * t, k1 + d * (t + .034)], r * 1.45, BRASS, .9, 5, 16)
    for v in (0, 2 * np.pi / 3, -2 * np.pi / 3):
        q = k1 + d * r * 3.9 + (d * np.cos(v) + n_ * np.sin(v)) * r * 2.35
        R += rod([q + (d * np.cos(w) + n_ * np.sin(w)) * r * 1.95 for w in np.linspace(0, 2 * np.pi, 34)], r * .76, col, 1., 34, 12)
    R += [gem(orb(k1 + d * r * 3.9 + [0, -r * .5, 0], (r * .9, r * .7, r * .9), 12, 18), hexc("e84a5a"), .8)]
    for t, l in ((r * 1.5, r * 3.6), (r * 3.6, r * 2.5), (r * 5.7, r * 3.3)):
        R += rod([k0 + d * t, k0 + d * t + n_ * l], r * .78, col, .9, 6, 12)
    return R


# ---- 本島の森: 千の鍵をあやつる しのび
def kagitcho2():
    SKIN, BELLY, SPOT, DEEP, SUIT, SUIT2, SCARF = hexc("44b058"), hexc("d8f0a0"), hexc("34b4e0"), hexc("2a7c40"), hexc("2c3060"), hexc("4a5098"), hexc("e8404e")
    FINER[0] = True
    # 立ち姿: 引きしまった体、ふんばった足
    S = [orb((0, .020, .600), (.150, .130, .130), 20, 30), tube([(0, .020, .560), (0, .010, .720), (0, -.010, .880)], [.128, .122, .150], n=18, m=28), orb((0, -.010, .890), (.175, .135, .115), 20, 30)]
    F = []
    for s in (1, -1):
        S += limb([(.090 * s, .010, .580), (.230 * s, -.090, .400), (.215 * s, .060, .200), (.240 * s, .0, .070)], [.105, .092, .064, .052], 30, 20)
        for d in ((.090, -.130), (-.020, -.160), (.100, .070)):
            F += limb([(.240 * s, -.005, .050), ((.240 + d[0] * .6) * s, d[1] * .6, .040), ((.240 + d[0]) * s, d[1], .034)], [.048, .036, .032], 12, 14)
    P, T = melt(S, .0088, 7, 4600, 14)
    b = bv(P, T)
    main = paint(P, T, SUIT, [(lambda p: np.where((p[:, 1] < 0) & (p[:, 2] > .66), np.abs(p[:, 0]) - .45 * (p[:, 2] - .680), 1.), hexc("8a90b8")), (lambda p: p[:, 2] - .190, SKIN), (lambda p: np.abs(p[:, 2] - .215) - .020, SUIT2)], 1.15, .18)
    P, T = melt(F, .0080, 5, 1800, 12)
    main += paint(P, T, SKIN, [], 1.05, .17)
    for s in (1, -1):                                                    # えりの ふち
        for i in range(7):                                               # くさりかたびら
            z0 = .720 + i * .030
            w = .45 * (z0 - .680) * .96
            main += [brush(b, (0, z0), [(-w * s, -.012), (-w * .3 * s, .002), (w * .4 * s, .016), (min(w, .09) * s, .022)], [.002, .0034, .0034, .002], .004, SUIT, 15)]
        main += [brush(b, (0, .690), [(.004 * s, 0), (.055 * s, .110), (.105 * s, .220)], [.008, .012, .008], .006, SUIT2, 21)]
        for z in (.26, .31, .36):                                        # すねの 巻き布
            C = A([(.218 + .03 * (z - .3)) * s, .045 - (z - .24) * .75, z])
            main += [gem(out(*tube([C - [0, 0, .014], C + [0, 0, .014]], [.080 + (z - .26) * .10, .083 + (z - .26) * .10], n=5, m=20, exact=True)), SUIT2, .8)]
    # 帯と、ぶら下げた南京錠・小鍵
    P, T = lathe([(.090, -.034), (.150, -.032), (.162, 0), (.150, .032), (.090, .034)], (0, .015, .640), 72, .90, 14)
    main += paint(P, T, SCARF, [(lambda p: np.abs(p[:, 2] - .640) - .008, GOLD)], 1., .2)
    L = A([-.205, -.165, .545])
    P, T = melt([orb(L + [x, 0, z], (.040, .036, .040), 12, 16) for x in (-.052, .052) for z in (-.042, .042)] + [orb(L, (.085, .036, .074), 14, 20)], .0074, 6, 900, 10)
    lb = bv(P, T)
    main += paint(P, T, GOLD, [], 1.1, .2) + [decal(lb, (L[0], L[2] + .008), oval(.019, .019, 24), .004, INK, rings=2), decal(lb, (L[0], L[2] - .024), A([(-.007, .022), (.007, .022), (.014, -.022), (-.014, -.022)]), .004, INK, rings=1)]
    main += rod([(L[0] + .048 * np.cos(v), L[1] + .01, L[2] + .072 + .050 * np.sin(v)) for v in np.linspace(-.2, np.pi + .2, 20)], .013, STEEL, .9, 20, 10)
    # 頭: とがった とさか、覆面
    c = A([0, -.080, 1.120])
    S = [orb(c, (.205, .195, .150), 24, 36), orb(c + [0, -.095, -.045], (.180, .145, .098), 20, 32), tube([c + [0, .020, .080], c + [0, .100, .230], c + [0, .250, .340], c + [0, .400, .360]], [.140, .096, .052, .010], n=26, m=22, flat=1.25, out=(0, -1, 0))]
    S += [orb(c + [.168 * s, -.070, .044], (.096, .098, .098), 18, 26) for s in (1, -1)]
    P, T = melt(S, .0086, 6, 5600, 16)
    hb = bv(P, T)
    main += paint(P, T, SKIN, [(lambda p: np.where(p[:, 1] < .10, p[:, 2] - c[2] + .030 - .10 * np.abs(p[:, 0]), p[:, 2] - c[2] + .050), SUIT), (lambda p: np.where((p[:, 2] > c[2] + .135), np.sin((p[:, 1] - c[1]) * 20 + (p[:, 2] - c[2]) * 34 - 1.2) + .45 + 22 * np.maximum(0, .030 - np.abs(p[:, 0])), 1.), DEEP)], 1.15, .17)
    for i, (y0, z0, y1, z1) in enumerate(((-.100, .150, -.170, .245), (-.040, .235, -.100, .335), (.050, .300, .010, .405), (.160, .345, .150, .440))):      # とさかの とげ
        main.append(spike(c + [0, y0, z0], c + [0, y1, z1], .046 - i * .006, hexc("ffd23a"), 1., (0, -.012, -.008), .55, (1, 0, 0)))
    for z, w in ((.062, .030), (.062, .020)):                            # 鉢がねの布と、鋼の板
        main += band(hb, c, c[2] + z, .62, 2 * np.pi - .62, [w, w, w], SCARF if w > .025 else hexc("c02840"), 120, .010 if w > .025 else .014)
    pl = A([(x, .050 - .9 * x * x) for x in np.linspace(-.112, .112, 15)] + [(.120, .0)] + [(x, -.046 + .5 * x * x) for x in np.linspace(.108, -.108, 15)] + [(-.120, .0)])
    main += [decal(hb, (0, c[2] + .066), pl * 1.10, .017, GOLD, rings=5), decal(hb, (0, c[2] + .066), pl * .94, .023, STEEL, rings=5), decal(hb, (0, c[2] + .078), oval(.017, .017, 24), .028, INK, rings=2), decal(hb, (0, c[2] + .056), A([(-.007, .018), (.007, .018), (.013, -.020), (-.013, -.020)]), .028, INK, rings=1)]
    main += [decal(hb, (.082 * s, c[2] + .062), oval(.010, .010, 16), .029, GOLD, rings=1) for s in (1, -1)]
    eye, shut = [], []
    for s in (1, -1):                                                    # ぎょろ目。上まぶたで するどく
        o = c + [.190 * s, -.140, .048]
        P, T = out(*orb(o, (.086, .086, .086), 22, 32))
        e = bv(P, T)
        lid = lambda p, o=o, s=s: o[2] + .026 - .42 * (p[:, 0] - o[0]) * -s * -1 - p[:, 2] if False else -(p[:, 2] - o[2] - .020 - .34 * (p[:, 0] - o[0]) * s)
        eye += paint(P, T, hexc("ffd23a"), [(lid, DEEP)], 1., .14)
        x, z = o[0] - .012 * s, o[2] - .014
        eye += [decal(e, (x, z), oval(.050, .054, 40), .003, INK, rings=3), decal(e, (x, z), oval(.043, .047, 40), .006, hexc("f0482a"), rings=3), decal(e, (x, z - .020), oval(.031, .020, 30), .009, hexc("ffb43a"), rings=2), decal(e, (x, z), oval(.0125, .041, 30), .012, INK, rings=3), decal(e, (x - .016, z + .018), oval(.012, .012, 18), .016, WHITE, rings=1), decal(e, (x + .018, z - .022), oval(.0055, .0055, 12), .016, WHITE, rings=1)]
        eye += [brush(e, (o[0], o[2] + .020), [(-.074, -.34 * .074 * s), (0, .0), (.074, .34 * .074 * s)], [.006, .0115, .006], .014, INK, 25)]
        shut += [gem((P, T), SKIN, 1., .14), brush(e, (o[0], o[2]), [(-.050, .006), (0, -.012), (.050, .006)], [.005, .010, .005], .004, INK, 21)]
        main += rod([o + [.090 * np.sin(v), .034, .091 * np.cos(v)] for v in np.linspace(0, 2 * np.pi, 34)], .020, DEEP, .85, 34, 10)
    # 赤い えりまき: うしろへ 二すじ
    a = np.linspace(0, 2 * np.pi, 42)
    P, T = out(*tube([(.150 * np.sin(v), -.030 - .145 * np.cos(v), .985 - .022 * np.cos(v)) for v in a], [.052, .052], n=50, m=14, exact=True))
    main += paint(P, T, SCARF, [], 1.1, .2)
    for q in ([(-.08, .11, 1.00), (-.24, .30, 1.06), (-.46, .44, 1.00), (-.70, .50, 1.10)], [(-.06, .11, .97), (-.20, .32, .92), (-.40, .46, .82), (-.64, .54, .84)]):
        P, T = out(*tube(q, [.040, .066, .074, .046], n=30, m=18, flat=.28, out=(0, -1, 0), exact=True))
        main += paint(P, T, SCARF, [(lambda p: .58 + p[:, 0], GOLD)], 1.05, .2)
    # 背中で まじわる大鍵
    main += big_key((-.300, .215, .420), (.330, .215, 1.300), .036) + big_key((.300, .285, .420), (-.330, .285, 1.300), .036, hexc("d8dcec"))
    # うで: 片手は前へ、片手は小鍵を かまえる
    for s, q in ((1, [(.160, -.010, .900), (.345, -.070, .775), (.300, -.300, .850)]), (-1, [(-.160, -.010, .900), (-.355, -.030, .795), (-.420, -.200, .980)])):
        e, w = A(q[1], float), A(q[2], float)
        d = nrm(w - e)
        side = nrm(np.cross(d, [0, 1., .25]))
        H = [orb(w + d * .020, (.056, .050, .056), 14, 20)]             # 二またに分かれた、木のぼりの手
        for k_, l in ((-.62, .085), (.10, .100), (.80, .078)):
            g_ = nrm(d + side * k_ * s)
            H += limb([w + d * .03, w + d * .03 + g_ * l * .65, w + d * .03 + g_ * l + [0, -.018, -.010]], [.036, .029, .024], 12, 14)
        P, T = melt(H, .0070, 5, 1500, 12)
        main += paint(P, T, SKIN, [], 1.05, .17)
        P, T = melt(limb([q[0], q[1], w - d * .02], [.084, .068, .056], 22, 18), .0078, 5, 1300, 12)
        main += paint(P, T, SUIT, [], 1.1, .18)
        for u, r in ((.30, .066), (.52, .069), (.74, .066)):             # 手甲の 重ね板
            p = e + (w - e) * u
            main += [gem(out(*tube([p - d * .030, p, p + d * .026], [r * .97, r * 1.06, r * 1.10], n=9, m=24, exact=True)), SUIT2, .8, .2), gem(out(*tube([p + d * .020, p + d * .030], [r * 1.13, r * 1.13], n=4, m=24, exact=True)), GOLD, .7)]
        for i in range(3):                                               # 肩当て: 三枚重ね
            o = A([(.205 + i * .050) * s, -.008, .975 - i * .050])
            n_ = nrm(A([.62 * s, 0, .80]))
            G = []
            for u in np.linspace(0, 1, 12):
                r = (.118 + i * .006) * np.sin(u * 1.35) + .004
                v = np.linspace(0, 2 * np.pi, 48, endpoint=False)
                e1 = nrm(np.cross([0, 1, 0], n_))
                G.append(o + n_ * (.062 * np.cos(u * 1.35) - .010) + (e1[None] * np.cos(v)[:, None] * .86 + A([0, 1., 0])[None] * np.sin(v)[:, None] * 1.05) * r)
            G.append(G[-1] * .5 + (o - n_ * .02) * .5)
            P, T = out(*tri(G))
            edge = lambda p, o=o, n_=n_: ((p - o) @ n_) - .019
            main += paint(P, T, [hexc("e8404e"), SUIT2, SUIT][i], [(edge, GOLD)], 1.05, .22)
    g = A([-.400, -.270, 1.020])
    for t in (-.55, 0, .55):                                             # 指のあいだに 三本の鍵
        G = rod([(0, 0, 0), (0, 0, .190)], .012, GOLD, .85, 8, 10) + rod([(0, 0, .175), (.045, 0, .175)], .011, GOLD, .7, 5, 8) + rod([(0, 0, .140), (.036, 0, .140)], .011, GOLD, .7, 5, 8) + rod([(.030 * np.sin(v), 0, -.030 + .030 * np.cos(v)) for v in np.linspace(0, 2 * np.pi, 22)], .010, GOLD, .8, 22, 9)
        main += [(A(k[0]) + g, *k[1:]) for k in turn(G, A([0, 0, 0]), 1, t)]
    # うずまきの尾
    a = np.linspace(0, 3.6 * np.pi, 34)
    r = np.linspace(.200, .026, 34)
    o = A([.440, .300, .360])
    sp = np.c_[o[0] + r * np.sin(a - .2), np.full(34, o[1]), o[2] - r * np.cos(a - .2)]
    pts = np.vstack([[(0, .100, .540), (.120, .270, .300), (.260, .305, .175)], sp[1::3]])
    P, T = out(*tube(pts, [.095, .080, .074, .066, .058, .046, .032, .016], n=76, m=18, exact=True))
    _, _, f = along(pts, [.09, .07, .06, .04], 120)
    main += paint(P, T, SKIN, [(lambda p: np.cos(f(p)[0] * 44) * -1 + .55, hexc("a8e070"))], 1.1, .15)
    FINER[0] = False
    return {"kagitcho2": main, "kagitcho2@eye": eye, "kagitcho2@shut": shut}
