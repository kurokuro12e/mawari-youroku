"""水の相棒の3段階: カサクラ（番傘のくらげ）→ バケカサ（波もようの傘と羽織、水の筆）→ アマノカイオウ（たこひげの水の大将）
作者の絵の感じを、なめらかな丸い立体にする"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import brush, drum, glare, grade, grin, lift_legs, limb, ringz, shell, spot, toes, warp
from geo import A, nrm, sm
from starters_build import bv
from yo_parts import WHITE, around, badge, chochin, cone_rays, drop, kasa, outline_mark, pauldron, plate, round_eyes, sleeve, splash, trace, turn, waves
from youkai_kit import FINER, cheek, decal, gem, melt, orb, oval, out, paint, tube

SKIN, PALE, DEEP = hexc("9adcf6"), hexc("d6f5ff"), hexc("5fb4e4")
BLUE, NAVY, SKY = hexc("3a7fc4"), hexc("27437f"), hexc("7cc4ec")
WATER = (hexc("4aa8e8"), hexc("8bd6f8"), hexc("effcff"))
WOOD, BARK, GOLD, CAP = hexc("c08a4a"), hexc("8c5c38"), hexc("eab84a"), hexc("3a4058")
BLUSH = hexc("ff9f98")


def shine(b, *q):
    """つるんとした照り"""
    return [spot(b, (x, z), a, h, WHITE, .005, t) for x, z, a, h, t in q]


# ---- 1段階目
def kasakura():
    FINER[0] = True
    # 足: くるんと丸まる
    S = []
    for i in range(9):
        a = 2 * np.pi * (i + .5) / 9
        d = A([np.sin(a), -np.cos(a), 0])
        side = A([np.cos(a), np.sin(a), 0]) * (1 if np.sin(a) >= 0 else -1) * .018
        k = 1 + .16 * np.cos(i * 2.3)
        S += limb([d * .105 + [0, 0, .300], d * .150 * k + [0, 0, .200] + side, d * .185 * k + [0, 0, .110], d * .225 * k + [0, 0, .050], d * .285 * k + [0, 0, .036] - side * .5, d * .325 * k + [0, 0, .072] - side, d * .315 * k + [0, 0, .112] - side], [.044, .037, .032, .030, .028, .025, .021], 30, 14)
    P, T = melt(S, .0074, 7, 6200, 14)
    main = [grade(g, lambda p: (PALE, .75 * sm(.17, .05, p[:, 2]))) for g in paint(P, T, SKIN, [], 1.0)]
    # 体: つるんとしたかさ。すそはひらひら
    t = np.linspace(0, 2 * np.pi, 110, endpoint=False)
    prof = [(.10, .700), (.170, .672), (.222, .610), (.250, .530), (.252, .450), (.236, .380), (.214, .335), (.226, .300), (.252, .268), (.248, .256), (.200, .272), (.12, .300)]
    u = np.linspace(0, 1, 60)
    pr = np.c_[[np.interp(u, np.linspace(0, 1, len(prof)), [q[k] for q in prof]) for k in (0, 1)]].T
    for _ in range(3):
        pr[1:-1] = (pr[:-2] + 2 * pr[1:-1] + pr[2:]) / 4
    P, T = out(*tri([np.c_[r * (1 + .055 * np.cos(11 * t) * sm(.345, .265, z)) * np.sin(t), -r * (1 + .055 * np.cos(11 * t) * sm(.345, .265, z)) * np.cos(t) * .96, np.full(110, z)] for r, z in pr]))
    b = bv(P, T)
    main += [grade(g, lambda p: (PALE, .60 * sm(.36, .24, p[:, 2]) + .35 * np.exp(-((p[:, 2] - .44) / .07) ** 2))) for g in paint(P, T, SKIN, [], 1.1, .12)]
    main += [cheek(b, (.168 * s, .392), oval(.032, .020), BLUSH) for s in (1, -1)] + shine(b, (-.120, .560, .030, .017, .5), (-.168, .515, .011, .010, 0))
    main += [brush(b, (0, .402), [(-.042, .012), (-.022, -.004), (0, -.009), (.022, -.004), (.042, .012)], [.003, .0055, .006, .0055, .003], .008, INK, 33)]
    eye, shut = round_eyes(b, .108, .462, .054, .064, hexc("2f7fd0"), hexc("9be8ff"), hexc("1c2f5e"))
    # 番傘
    art = lambda q: badge(q, 0, .735, .078, BLUE, WHITE, hexc("3aa0e0"), PALE, "drop")
    top, _ = kasa((0, 0, .600), .430, .270, hexc("8ed3f2"), hexc("4b8fcb"), WOOD, hexc("4d86b4"), 14, [(lambda p: p[:, 2] - .632, hexc("66b6e4"))], art)
    main += turn(top, A([0, 0, .62]), 1, .05)
    fl = drop((.300, -.05, .905), .036, WATER[1], WHITE, 2.5) + drop((-.385, -.06, .300), .025, WATER[1], WHITE, 2.2, .9, -.9) + drop((.400, -.06, .360), .026, WATER[1], WHITE, 2.2, .9, .9) + drop((.425, -.04, .265), .017, WATER[1], WHITE, 2.0, .9, .8)
    FINER[0] = False
    up = lambda v: warp(v, lambda p: p + A([0, 0, .015]))
    return {"kasakura": up(main), "kasakura@eye": up(eye), "kasakura@shut": up(shut), "kasakura@float": up(fl)}


# ---- 2段階目
def kasakura2():
    FINER[0] = True
    main = []
    # 足と水かき。ひざを上げて、とびはねる
    for s, hip, knee, ank, toe in ((1, (.075, .0, .300), (.098, -.010, .190), (.105, .010, .070), (.115, -.115, .022)), (-1, (-.075, .0, .300), (-.150, -.070, .235), (-.150, -.020, .130), (-.170, -.145, .085))):
        P, T = melt([tube([hip, knee, ank], [.048, .037, .031], n=18, m=16), orb(ank, (.036, .036, .034), 12, 16)], .0074, 6, 900, 12)
        main += paint(P, T, SKIN, [], 1.0)
        a0, t0 = A(ank), A(toe)
        f = nrm(t0 - a0)
        side = nrm(np.cross(f, [0, 0, 1]))
        web = []
        for k, l in ((-1, .92), (0, 1.12), (1, .92)):
            web += limb([a0, a0 + (t0 - a0) * .5 * l + side * .030 * k, a0 + (t0 - a0) * l + side * .078 * k + [0, 0, .004]], [.030, .024, .018], 14, 12)
        web += [orb(a0 + (t0 - a0) * .72, (.080, .072, .016), 10, 20)]
        P, T = melt(web, .0070, 5, 900, 12)
        main += [grade(g, lambda p, a0=a0: (PALE, .7 * sm(.05, .13, np.linalg.norm(p - a0, axis=1)))) for g in paint(P, T, SKIN, [], 1.0)]
    # 体: 水の衣。すそがひらひら
    t = np.linspace(0, 2 * np.pi, 100, endpoint=False)
    g = []
    for r, z in zip(np.interp(np.linspace(0, 1, 30), [0, .3, .7, 1], [.105, .135, .172, .232]), np.linspace(.590, .262, 30)):
        k = 1 + .085 * np.cos(9 * t) * sm(.44, .27, z)
        g.append(np.c_[r * k * np.sin(t), -r * k * np.cos(t) * .86, z + .012 * np.cos(9 * t) * sm(.36, .262, z)])
    g += [q * [.96, .96, 1] + [0, 0, .010] for q in g[:-12:-2]]
    P, T = out(*tri(g))
    main += [grade(q, lambda p: (WHITE, .65 * sm(.38, .25, p[:, 2]))) for q in paint(P, T, hexc("a8e4fa"), [], 1.0, .14)]
    # 羽織: 波もよう、金のひも。すそは風にひるがえる
    coat = len(main)
    z0, z1 = .600, .270
    lo = [.46, .66, .92]
    P, T = shell([z0, .455, z1], [.130, .200, .300], lo, [2 * np.pi - v for v in lo], .024, .88, (0, .012), 60, 28)
    b = bv(P, T)
    a = lambda p: np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .012) / .88))
    foam = lambda k, h, n, o=0: lambda p: p[:, 2] - z1 - k - h * np.sin(n * np.arctan2(p[:, 0], -p[:, 1]) + o + 20 * p[:, 2])
    main += paint(P, T, BLUE, [(foam(.014, .004, 6), WHITE), (foam(.080, .022, 5), SKY), (foam(.094, .022, 5), WHITE)], 1.1, .12)
    main += waves(b, [(-.42, .400, .040, 1), (.42, .400, .040, -1), (.72, .435, .036, -1), (-.72, .435, .036, 1), (1.05, .395, .040, -1), (-1.05, .395, .040, 1), (0 + np.pi * .25, .500, .034, 1)], around((0, .012)), WHITE, .0052)
    P, T = shell([.560, .610, .640], [.140, .186, .205], [.42, .58, .74], [2 * np.pi - v for v in (.42, .58, .74)], .026, .92, (0, .008), 46, 10)
    main += paint(P, T, hexc("316fb2"), [(lambda p: .626 - p[:, 2], SKY)], 1.0)

    def wind(p):
        k = np.clip((.58 - p[:, 2]) / .30, 0, 1) ** 1.6
        q = np.arctan2(p[:, 0], -p[:, 1])
        return p + np.c_[.060 * k + .016 * k * np.sin(4 * q), .075 * k + .018 * k * np.cos(5 * q), .040 * k * np.sin(3 * q + 2.2)]
    main[coat:] = warp(main[coat:], wind)
    for s in (1, -1):                                                   # ちょう結び
        main.append(gem(tube([(0, -.176, .560), (.040 * s, -.188, .590), (.074 * s, -.182, .576), (.050 * s, -.188, .552), (0, -.178, .558)], [.010, .010, .010, .010, .010], n=18, m=10, exact=True), GOLD, .8))
        main.append(gem(limb([(0, -.178, .556), (.022 * s, -.190, .520), (.034 * s, -.190, .478)], [.009, .009, .011])[0], GOLD, .8))
    main.append(gem(orb((0, -.186, .560), (.019, .016, .018), 10, 16), GOLD, .8))
    # 腕: 左手に水の筆、右手はひろげる
    hand = A([-.345, -.110, .560])
    P, T = melt([tube([(-.110, 0, .540), (-.205, -.030, .505), (-.290, -.080, .510), hand], [.044, .044, .040, .038], n=20, m=16), orb(hand, (.050, .046, .050), 12, 18)], .0074, 6, 1200, 12)
    main += paint(P, T, SKIN, [], 1.0)
    main += [gem(orb(hand + [.004, -.040, .024 - .024 * i], (.032, .018, .0135), 9, 14), SKIN, .7) for i in range(3)]
    tip = A([.375, -.060, .545])
    P, T = melt([tube([(.110, 0, .540), (.210, -.020, .515), (.300, -.045, .520), tip], [.044, .042, .036, .036], n=20, m=16)] + [q for d in ((.055, -.010, .045), (.072, -.012, .008), (.052, -.010, -.030), (.012, -.030, .052)) for q in limb([tip, tip + A(d) * .6, tip + A(d)], [.026, .018, .0155], 10, 12)], .0070, 5, 1300, 12)
    main += paint(P, T, SKIN, [], 1.0)
    up = nrm(A([-.20, -.02, 1.]))
    main += [gem(tube([hand - up * .170, hand, hand + up * .200], [.020, .020, .022], n=8, m=14), BARK, 1.0), gem(tube([hand + up * .180, hand + up * .222], [.026, .025], n=7, m=14), WOOD, .8)]
    top = hand + up * .222
    jet = splash([([top - up * .02, top + up * .10, top + up * .21 + [.03, 0, 0], top + up * .33 + [.075, 0, 0]], [.026, .046, .040, .017]), ([top + up * .06, top + up * .15 + [-.035, 0, 0], top + up * .24 + [-.075, 0, 0]], [.030, .026, .016]),
                  ([top + up * .08, top + up * .15 + [.050, 0, 0], top + up * .20 + [.110, 0, 0]], [.028, .024, .015]), ([top + up * .16, top + up * .27 + [-.005, 0, 0], top + up * .38 + [-.045, 0, 0]], [.030, .024, .014])], WATER, .0072, 1900, 6)
    # 頭
    c = A([0, 0, .800])
    P, T = melt([orb(c, (.262, .235, .212), 26, 36), orb(c + [0, 0, -.075], (.270, .238, .142), 22, 34)], .0080, 8, 5200, 14)
    b = bv(P, T)
    main += [grade(g, lambda p: (PALE, .55 * np.exp(-((p[:, 2] - .74) / .085) ** 2))) for g in paint(P, T, SKIN, [], 1.1, .12)]
    main += [cheek(b, (.188 * s, .728), oval(.034, .021), BLUSH) for s in (1, -1)] + shine(b, (-.195, .850, .022, .013, .7), (.212, .700, .010, .015, 0))
    main += grin(b, .706, .088, .072, .010, .10)
    main += [brush(b, (.112 * s, .862), [(-.050 * s, -.018), (-.010 * s, .002), (.050 * s, .018)], [.004, .012, .003], .006, BLUE, 25) for s in (1, -1)]
    eye, shut = glare(b, .116, .786, .058, .054, .026, .30, hexc("2f8fe4"), hexc("a8f0ff"))
    # 波の番傘。少しかたむけてかぶる
    kc = A([0, .005, .905])
    r = .500

    def art(q):
        R = waves(q, [(.02, .330, .058, 1), (.40, .370, .046, 1), (-.42, .360, .050, 1)], cone_rays(kc, 0), WHITE, .0066) + waves(q, [(.38, .350, .052, 1), (-.36, .350, .052, 1)], cone_rays(kc, np.pi), WHITE, .0066)
        return R + badge(q, 0, 1.055, .082, NAVY, WHITE, BLUE, SKY, "drop")
    az = lambda p: np.arctan2(p[:, 0] - kc[0], -(p[:, 1] - kc[1]))
    rr = lambda p: np.hypot(p[:, 0] - kc[0], p[:, 1] - kc[1])
    head, _ = kasa(kc, r, .300, hexc("3d86cc"), hexc("2d5fa4"), WOOD, NAVY, 14, [(lambda p: r * .985 - rr(p), PALE), (lambda p: r * .845 + .018 * np.sin(8 * az(p)) - rr(p), SKY)], art, cap=CAP)
    main += turn(head, kc, 1, .20)
    fl = drop((.440, -.05, 1.020), .050, WATER[1], WHITE, 1.0) + drop((.490, -.05, .900), .021, WATER[1], WHITE, 1.0) + drop((-.480, -.04, .350), .040, WATER[1], WHITE, 2.0, .9, .4) + drop((.490, -.06, .300), .032, WATER[1], WHITE, 2.2, .9, -.6) + drop((-.440, -.04, .235), .016, WATER[1], WHITE, 1.0)
    FINER[0] = False
    return {"kasakura2": main, "kasakura2@eye": eye, "kasakura2@shut": shut, "kasakura2@flame": jet, "kasakura2@float": fl}


# ---- 3段階目
def kasakura3():
    HAKAMA, LIGHT, SASH = hexc("2c5a78"), hexc("8fd6ee"), hexc("f1f6ff")
    FINER[0] = True
    main = []
    # 足: 草履、すね当て、波もようの袴
    for s in (1, -1):
        P, T = out(*tri([[(.225 * s + .070 * k * np.sin(a), -.055 - .128 * k * np.cos(a), z) for a in np.linspace(0, 2 * np.pi, 40, endpoint=False)] for k, z in ((.6, .002), (.98, .004), (1.02, .014), (1., .026), (.6, .028))]))
        main += paint(P, T, BARK, [(lambda p: .017 - p[:, 2], WOOD)], 1.0)
        P, T = melt([orb((.225 * s, -.060, .062), (.056, .096, .038), 14, 20), tube([(.215 * s, .010, .220), (.220 * s, .004, .080)], [.052, .046])], .0076, 6, 900, 12)
        main += paint(P, T, SKIN, [], 1.0)
        main += [gem(tube([(.225 * s, -.140, .070), ((.225 + .036 * k) * s, -.095, .098), ((.225 + .054 * k) * s, -.040, .060)], [.0095, .0100, .0095], n=12, m=9), NAVY, .6) for k in (1, -1)]
        P, T = shell([.262, .190, .100], [.074, .070, .058], [0, 0], [2 * np.pi, 2 * np.pi], .020, 1.0, (.217 * s, .006), 32, 10)
        main += paint(P, T, NAVY, [(lambda p: np.minimum(.244 - p[:, 2], p[:, 2] - .118), GOLD)], 1.0)
        P, T = melt([tube([(.075 * s, .010, .540), (.150 * s, .000, .430), (.205 * s, -.005, .335), (.216 * s, .000, .262)], [.120, .142, .136, .082], n=22, m=22)], .0088, 9, 2100, 14)
        b = bv(P, T)
        main += paint(P, T, HAKAMA, [(lambda p: p[:, 2] - .308 - .014 * np.sin(5 * np.arctan2(p[:, 1], np.abs(p[:, 0]) - .2)), LIGHT)])
        main += waves(b, [(0, .352, .026, s)], around((.205 * s, 0)), LIGHT, .0044)
    # 胴: 水色の着物
    P, T = melt([orb((0, .010, .800), (.225, .145, .165), 20, 28), orb((0, .010, .620), (.165, .125, .130), 16, 24), tube([(0, .010, .85), (0, .0, 1.02)], [.140, .095])], .0088, 10, 2300, 14)
    b = bv(P, T)
    main += paint(P, T, hexc("6cc0e6"), [(lambda p: np.where(p[:, 1] < 0, np.abs(p[:, 0]) - .012 - .42 * (p[:, 2] - .74), 1.), PALE)])
    main += waves(b, [(-.110, .755, .032, 1), (.115, .730, .032, -1)], around((0, .01)), WHITE, .0046)
    # 陣羽織: 長いすそがひるがえる。白いふち、波もよう
    coat = len(main)
    z0, z1 = .985, .300
    lo4, z4 = [.86, .74, .80, .98], [z0, .86, .62, z1]
    P, T = shell(z4, [.135, .238, .235, .370], lo4, [2 * np.pi - v for v in lo4], .026, .80, (0, .014), 58, 28)
    b = bv(P, T)
    a = lambda p: np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .014) / .80))
    rad = lambda p: np.hypot(p[:, 0], (p[:, 1] - .014) / .80)
    edge = lambda p: np.minimum((a(p) - np.interp(p[:, 2], z4[::-1], lo4[::-1])) * rad(p) - .030, p[:, 2] - z1 - .024)
    foam = lambda k, h, n: lambda p: p[:, 2] - z1 - k - h * np.sin(n * np.arctan2(p[:, 0], -p[:, 1]) + 9 * p[:, 2])
    main += paint(P, T, hexc("2f69b4"), [(edge, SASH), (foam(.150, .030, 5), SKY), (foam(.166, .030, 5), WHITE)], 1.1, .13)
    ray = around((0, .014))
    main += waves(b, [(q * .25, z, k, d) for q, z, k, d in ((1.35, .56, .044, -1), (-1.35, .56, .044, 1), (2.1, .53, .050, -1), (-2.1, .53, .050, 1), (2.75, .60, .042, -1), (-2.75, .60, .042, 1))], ray, WHITE, .0060)
    main += badge(b, 0, .800, .092, GOLD, WHITE, BLUE, SKY, "drop")

    def wind(p):
        k = np.clip((.60 - p[:, 2]) / .30, 0, 1) ** 1.6
        q = np.arctan2(p[:, 0], -p[:, 1])
        return p + np.c_[.055 * k * np.sign(p[:, 0]) + .030 * k + .020 * k * np.sin(4 * q), .070 * k + .022 * k * np.cos(5 * q), .035 * k * np.sin(3 * q + .8)]
    main[coat:] = warp(main[coat:], wind)
    # 帯と、紺糸の草ずり
    for i in range(5):
        q = (i - 2) * .60
        main += plate([.590, .490, .380 - (.02 if i == 2 else 0)], [.176, .222, .262], q, .285, NAVY, GOLD, rows=(.535, .485, .435), rowcol=hexc("5f86c8"), edge=.015)
    P, T = shell([.645, .605, .565], [.176, .188, .184], [0, 0], [2 * np.pi, 2 * np.pi], .032, .80, (0, .010), 48, 9)
    main += paint(P, T, SASH, [], 1.0)
    for s in (1, -1):
        main += [gem(tube([(0, -.160, .606), (.050 * s, -.176, .634), (.088 * s, -.166, .612), (.050 * s, -.172, .588), (0, -.160, .602)], [.016, .017, .017, .016, .015], n=18, m=10, exact=True), SASH, .8),
                 gem(tube([(0, -.164, .600), (.030 * s, -.190, .540), (.046 * s, -.215, .470)], [.015, .020, .023], n=12, m=12, flat=.45), SASH, .8)]
    main.append(gem(orb((0, -.176, .607), (.026, .020, .025), 12, 16), SASH, .8))
    # 腕: 左手に水の杖、右手は腰。大きなそで
    hand = A([-.400, -.170, .800])
    for q, w, grip in (([(-.205, .005, .905), (-.310, -.005, .800), (-.380, -.080, .735), hand + [0, .02, -.01]], hand, True), ([(.205, .005, .905), (.330, .020, .800), (.395, -.010, .690), (.345, -.120, .640)], A([.340, -.135, .635]), False)):
        s = np.sign(w[0])
        P, T = melt([tube(q[:3], [.092, .108, .128], n=22, m=22), orb(A(q[2]) + [0, 0, -.050], (.088, .098, .100), 14, 20)], .0088, 8, 1700, 14)      # そで
        b = bv(P, T)
        e = A(q[2])
        main += paint(P, T, hexc("2f69b4"), [(lambda p, e=e: .118 - np.linalg.norm((p - e - [0, 0, -.03]) * [1, 1, .9], axis=1) - .0, hexc("3b7fc8")), (lambda p, e=e: p[:, 2] - e[2] + .118 + .010 * np.sin(6 * np.arctan2(p[:, 1] - e[1], p[:, 0] - e[0])), WHITE)])
        main += waves(b, [(0, e[2] - .045, .030, s)], around((e[0], e[1])), WHITE, .0048)
        main += sleeve([A(q[2]) + [0, 0, -.01], (A(q[2]) + w) / 2 + [0, -.005, -.012], w], [.062, .056, .050], w, (.072, .067, .066), (NAVY, SKIN), .088, grip, 3, .0)
        main.append(gem(tube([w + nrm(A(q[2]) - w) * .080 + [.054 * np.cos(v), 0, .054 * np.sin(v)] for v in np.linspace(0, 2 * np.pi, 22)], [.009, .009], n=20, m=8), GOLD, .6))
    for s in (1, -1):
        main += pauldron(s, (.262, .005, .918), (.118, .118, .062), NAVY, GOLD, 3, .056)
    # 水の杖: ねじれた木の先に、うず
    lo_, hi_ = A([-.330, -.215, .012]), A([-.462, -.185, 1.300])
    v = np.linspace(0, 1, 26)[:, None]
    main.append(gem(tube(lo_ + (hi_ - lo_) * v + np.c_[.006 * np.sin(v * 9), 0 * v, 0 * v], [.021, .020, .021, .026], n=26, m=14, exact=True), WOOD, 1.0))
    tw = np.linspace(0, 1, 40)
    ax = lo_ + (hi_ - lo_) * (.80 + .20 * tw)[:, None]
    main += [gem(tube(ax + np.c_[.024 * np.cos(tw * 13 + o), .024 * np.sin(tw * 13 + o), 0 * tw], [.012, .013, .010], n=40, m=9, exact=True), BARK, .6) for o in (0, np.pi)]
    a = np.linspace(-1.9, 6.4, 30)
    k = np.linspace(.160, .030, 30)
    c = hi_ + [.0, 0, .150]
    sp = np.c_[c[0] + k * np.cos(a), np.full(30, c[1]), c[2] + k * np.sin(a)]
    staff = splash([(sp[::3], np.linspace(.046, .017, 10)), ([hi_ + [0, 0, -.03], hi_ + [.02, 0, .01], sp[0]], [.020, .036, .044]), ([c + [.110, 0, .110], c + [.090, 0, .200], c + [.150, 0, .285]], [.050, .038, .016]), ([c + [0, 0, .155], c + [-.045, 0, .240], c + [-.010, 0, .330]], [.052, .038, .016]),
                    ([c + [-.120, 0, .060], c + [-.190, 0, .110], c + [-.190, 0, .200]], [.050, .036, .016])], WATER, .0078, 2600, 7)
    x = np.linspace(0, 1, 30)
    staff += splash([((lo_ + (hi_ - lo_) * (.74 + .26 * x)[:, None] + np.c_[.046 * np.cos(9 * x), .046 * np.sin(9 * x), 0 * x])[::3], [.010, .016, .018, .018, .020, .020, .022, .022, .022, .022])], WATER, .0066, 900, 4, .9)
    # 頭: たこひげ、流れる髪
    S = [orb((0, .005, 1.155), (.172, .160, .165), 24, 32), orb((0, -.020, 1.090), (.158, .150, .115), 20, 28)]
    beard = []
    for i, (x0, l, cx) in enumerate(((-.128, .20, -.085), (-.085, .29, -.050), (-.042, .33, .034), (.004, .27, -.026), (.046, .34, .038), (.090, .28, .052), (.130, .20, .085))):
        y0 = -.118 + .9 * x0 * x0
        beard += limb([(x0, y0 + .02, 1.075), (x0 * 1.10, y0 - .045, 1.010), (x0 * 1.25 + cx * .1, y0 - .060, 1.030 - l * .62), (x0 * 1.35 + cx * .55, y0 - .070, 1.045 - l), (x0 * 1.35 + cx * 1.05, y0 - .085, 1.075 - l)], [.040, .040, .030, .022, .015], 24, 14)
    hair = []
    for s in (1, -1):
        for y0, z0_, far, dz, r0 in ((.030, 1.110, .330, .060, .036), (.070, 1.070, .390, -.060, .034), (.090, 1.030, .310, -.170, .032), (.0, 1.060, .250, -.130, .030)):
            hair += limb([(.120 * s, y0, z0_), (.215 * s, y0 + .010, z0_ - .050), (far * .82 * s, y0 + .030, z0_ + dz * .35 - .045), (far * s, y0 + .025, z0_ + dz), ((far - .030) * s, y0 + .010, z0_ + dz + .060)], [r0, r0, r0 * .82, r0 * .60, .013], 24, 14)
    P, T = melt(S + beard + hair, .0072, 6, 10500, 14)
    b = bv(P, T)
    main += [grade(g, lambda p: (PALE, .75 * np.maximum(sm(.98, .80, p[:, 2]) * (np.abs(p[:, 0]) < .30), sm(.20, .34, np.abs(p[:, 0]))))) for g in paint(P, T, SKIN, [], 1.1, .14)]
    for i, (x, z) in enumerate(((-.098, .965), (-.040, .930), (.052, .945), (.112, .965), (-.052, .845), (.060, .850), (.000, .905))):      # ひげの照り
        main += shine(b, (x, z, .0075, .016, .1))
    main += [brush(b, (0, 1.066), [(-.050, .010), (-.020, -.006), (.012, -.006), (.056, .020)], [.003, .0055, .0055, .003], .008, INK, 29)]
    for s in (1, -1):                                                   # 白い太いまゆ、目もとの藍
        main += [brush(b, (.080 * s, 1.128), [(-.050 * s, -.020), (0, .008), (.075 * s, .040)], [.003, .026, .003], .003, hexc("3a78c0"), 27)]
        P, T = melt(limb([(.026 * s, -.158, 1.156), (.070 * s, -.160, 1.180), (.122 * s, -.128, 1.212), (.170 * s, -.090, 1.262)], [.017, .024, .020, .005], 18, 14), .0062, 4, 520, 10)
        main += paint(P, T, WHITE, [], .9)
    main += [decal(b, (0, 1.200), outline_mark("drop", .030), .008, NAVY, rings=2), decal(b, (0, 1.199), outline_mark("drop", .022), .012, hexc("37c2f0"), rings=2), decal(b, (-.005, 1.204), oval(.005, .007, 14), .016, WHITE, rings=1)]
    eye, shut = glare(b, .078, 1.118, .042, .032, .010, .46, hexc("35b4f0"), hexc("c8fbff"))
    # 波の大傘
    kc = A([0, .005, 1.262])
    r = .440

    def art(q):
        R = waves(q, [(.02, .290, .052, 1), (.34, .320, .042, 1), (-.36, .315, .044, 1)], cone_rays(kc, 0), WHITE, .0062) + waves(q, [(.20, .305, .050, 1), (-.26, .305, .050, 1)], cone_rays(kc, np.pi), WHITE, .0062)
        return R
    az = lambda p: np.arctan2(p[:, 0] - kc[0], -(p[:, 1] - kc[1]))
    rr = lambda p: np.hypot(p[:, 0] - kc[0], p[:, 1] - kc[1])
    head, _ = kasa(kc, r, .245, hexc("2f6cb8"), hexc("244a8c"), WOOD, hexc("1f3568"), 16, [(lambda p: r * .985 - rr(p), GOLD), (lambda p: r * .850 + .016 * np.sin(8 * az(p)) - rr(p), SKY)], art, cap=CAP)
    main += turn(head, kc, 1, .06)
    # うしろの大波: 輪をえがいて、しぶきがはねる
    a = np.radians(np.linspace(-62, 176, 26))
    R0 = np.linspace(.70, .66, 26)
    ctr = A([.055, .300, 1.02])
    q = np.c_[ctr[0] + R0 * np.cos(a), np.full(26, ctr[1]), ctr[2] + R0 * np.sin(a) * 1.02]
    th = np.interp(np.linspace(0, 1, 9), [0, .25, .55, .85, 1], [.030, .120, .105, .070, .022])
    far = lambda p: np.hypot(p[:, 0] - ctr[0], (p[:, 2] - ctr[2]) / 1.02)
    arc = lambda p: np.arctan2(p[:, 2] - ctr[2], p[:, 0] - ctr[0])
    foam_ = []
    for d, l, bend in ((20, .13, .9), (58, .16, .9), (98, .17, .9), (138, .15, .9), (-20, .11, .8)):
        g, h = np.radians(d), np.radians(d + 26 * bend)
        e = lambda k, v: ctr + A([(k) * np.cos(v), 0, k * np.sin(v) * 1.02])
        foam_.append(([e(.70, g), e(.70 + l * .75, g + .06), e(.70 + l * 1.15, h)], [.088, .056, .020]))
    for d in (80, 150):
        g = np.radians(d)
        foam_.append(([ctr + A([.66 * np.cos(g), 0, .66 * np.sin(g)]), ctr + A([.56 * np.cos(g + .10), 0, .56 * np.sin(g + .10)]), ctr + A([.50 * np.cos(g + .26), 0, .50 * np.sin(g + .26)])], [.070, .042, .016]))
    wave = splash([(q[::3], th)] + foam_, WATER, .0115, 4200, 12, 1.0, zones=[(lambda p: .815 + .016 * np.sin(17 * arc(p)) - far(p), WATER[2]), (lambda p: .745 + .016 * np.sin(13 * arc(p) + 1) - far(p), WATER[1]), (lambda p: np.abs(far(p) - .655 - .02 * np.sin(5 * arc(p))) - .013, WATER[1])])
    # 足もとの水: うずと、はねる波
    t = np.linspace(0, 2 * np.pi, 90, endpoint=False)
    pool = lambda k, z: np.c_[k * .50 * (1 + .05 * np.sin(5 * t) + .03 * np.sin(9 * t + 1)) * np.cos(t), k * .40 * (1 + .05 * np.sin(5 * t)) * np.sin(t) + .02, np.full(90, z)]
    P, T = out(*tri([pool(k, z) for k, z in ((.02, .012), (.35, .012), (.6, .012), (.8, .013), (.95, .010), (1., .001))]))
    foot = paint(P, T, WATER[0], [(lambda p: np.cos(26 * np.hypot(p[:, 0] / .50, (p[:, 1] - .02) / .40) + 2 * np.arctan2(p[:, 1], p[:, 0])) * -1 + .55, WATER[1])], .8, .05)
    for s in (1, -1):
        foot += splash([([(.300 * s, .10, .010), (.455 * s, .06, .060), (.545 * s, .02, .190), (.500 * s, .0, .310), (.425 * s, -.01, .290)], [.050, .062, .054, .034, .015]), ([(.430 * s, .10, .040), (.590 * s, .07, .120), (.640 * s, .05, .235)], [.045, .034, .014]), ([(.300 * s, -.18, .010), (.420 * s, -.20, .050), (.480 * s, -.20, .135)], [.040, .032, .014]),
                        ([(.350 * s, .22, .010), (.480 * s, .24, .080), (.500 * s, .24, .190)], [.045, .034, .014])], WATER, .0088, 1500, 6)
    fl = []
    for x, z in ((.560, 1.180), (.640, .800)):
        fl += chochin(x, z, (hexc("8fdcfa"), hexc("e6fcff"), hexc("4b9cd0"), CAP), .02)
    for x, y, z, k, l in ((-.600, .1, 1.700, .024, 1), (-.700, 0, 1.380, .020, 1), (-.230, .2, 1.690, .026, 2), (.700, .2, 1.560, .028, 2.2), (.800, .1, 1.050, .020, 1), (-.640, 0, .520, .024, 2), (.760, .1, .480, .018, 1)):
        fl += drop((x, y, z), k, WATER[1], WHITE, l)
    FINER[0] = False
    return {"kasakura3": main, "kasakura3@eye": eye, "kasakura3@shut": shut, "kasakura3@flame": staff, "kasakura3@aura": wave + foot, "kasakura3@float": fl}
