"""土地ごとの妖。その場所の暮らしの道具と、生きものが ひとつになった姿（オリジナル）
雪の峰: カマクラシ（かまくら＋あざらし）"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import FIRE, brush, fire, grade, limb, spot, toes
from geo import A, nrm, sm
from starters_build import bv
from wild_build import BRASS, GOLD, RED, STEEL, WOOD, along, crystal, lathe, leaf, mouth, smile, spike, steam, web
from yo_parts import WHITE, coil, drop, round_eyes, trace, turn
from youkai_kit import FINE, FINER, cheek, decal, gem, melt, orb, out, oval, paint, soft, stroke, tube

SNOW, SNOW2, SNOW3 = hexc("fafdff"), hexc("cfe4f8"), hexc("9cc4ea")


def band(b, c, z, a0, a1, w, col, n=60, lift=.003, tall=0.):
    """まるい物のまわりの線: 中心 c へ向けて光を当て、高さ z（はしで +tall）に描く"""
    a = np.linspace(a0, a1, n)
    O = np.c_[c[0] + 2 * np.sin(a), c[1] - 2 * np.cos(a), np.full(n, z) + tall * np.linspace(0, 1, n)]
    return trace(b, O, np.c_[-np.sin(a), np.cos(a), 0 * a], w, col, lift, .3)


# ---- 雪の峰: かまくらと、あざらし
def kamakurashi():
    FUR, BELLY, GREY, WARM, WARM2 = hexc("e6eef8"), hexc("ffffff"), hexc("8fa2c0"), hexc("f29a3c"), hexc("ffd870")
    FINER[0] = True
    c = A([0, .170, 0])
    # かまくら: 雪をかためた まるい家
    R, H = .470, .760
    S = [orb(c + [0, 0, .010], (R, R * .94, H), 34, 48), orb(c + [0, 0, .030], (R + .035, R * .94 + .035, .085), 14, 44)]
    S += [orb(c + [(R + .01) * np.sin(a), -(R * .94 + .01) * np.cos(a), .035], (.085 + .020 * np.sin(5 * a), .080, .062), 10, 16) for a in np.linspace(.75, 2 * np.pi - .75, 13)]
    P, T = melt(S, .0105, 7, 5200, 14)
    P[:, 2] = np.maximum(P[:, 2], .004)
    b = bv(P, T)
    main = [grade(g, lambda p: (SNOW3, .62 * sm(.34, .0, p[:, 2]))) for g in paint(P, T, SNOW, [], 1.15, .14)]
    for z in (.185, .335, .480, .610):                                   # 雪のれんがの つぎ目
        main += band(b, c, z, .92 if z < .55 else .0, 2 * np.pi - (.92 if z < .55 else .0), [.0045, .0060, .0060, .0045], SNOW3)
    for i, (z0, z1) in enumerate(((.070, .185), (.185, .335), (.335, .480), (.480, .610))):
        for a in np.arange(1.0 + .28 * (i % 2), 2 * np.pi - .95, .56):
            v = np.linspace(0, 1, 10)
            O = np.c_[np.full(10, c[0] + 2 * np.sin(a)), np.full(10, c[1] - 2 * np.cos(a)), z0 + (z1 - z0) * v]
            main += trace(b, O, np.tile([-np.sin(a), np.cos(a), 0], (10, 1)), [.0045, .0055, .0045], SNOW3, .003)
    # 入り口: 灯りのもれる まるい口と、雪のふち
    arch = lambda rx, rz, n=46: np.vstack([np.c_[rx * np.cos(np.linspace(np.pi, 0, n)), rz * np.sin(np.linspace(np.pi, 0, n))], [[rx, -.145], [-rx, -.145]]])
    main += [decal(b, (0, .190), arch(.315, .315), .010, WARM, rings=6), decal(b, (0, .190), arch(.265, .265), .014, WARM2, rings=6)]
    t = np.linspace(-.36, np.pi + .36, 23)
    hit = lambda x, z: (lambda h: h[0][1] if h[0] is not None else c[1] - R * .9)(b.ray_cast((x, -2, z), (0, 1, 0)))
    ring = [(.342 * np.cos(q), hit(.342 * np.cos(q), max(.05, .190 + .342 * np.sin(q))) - .006, max(.045, .190 + .342 * np.sin(q))) for q in np.linspace(-.36, np.pi + .36, 41)]
    rim = [tube(ring, [.066] * 9, n=90, m=22)]
    P, T = melt(rim, .0085, 9, 3000, 14)
    main += [grade(g, lambda p: (SNOW2, .6 * sm(.22, .0, p[:, 2]))) for g in paint(P, T, SNOW, [], 1.1, .13)]
    # てっぺんの みかんと、葉
    o = c + [0, 0, H + .045]
    P, T = lathe([(.01, -.052), (.058, -.046), (.084, -.010), (.078, .028), (.045, .050), (.01, .046)], (0, 0, 0), 48, 1., 24)
    mk = (P + o, T)
    main += paint(*mk, hexc("ff9a2a"), [], 1.0, .2) + [spot(bv(*mk), (o[0] - .030, o[2] + .018), .015, .009, hexc("ffd49a"), .004, .5)]
    main += leaf(o + [.004, -.004, .046], o + [.095, -.040, .078], .030, hexc("3fa85a"), hexc("9ce08a"), (.1, -.6, 1)) + [gem(tube([o + [0, 0, .040], o + [-.006, 0, .070]], [.009, .007], n=6, m=9, exact=True), hexc("4a7a3a"), .7)]
    # あざらし
    h = A([0, -.420, .300])
    S = [orb(h, (.212, .185, .178), 26, 36), orb(h + [0, -.040, -.050], (.216, .170, .120), 20, 32), orb((0, -.270, .155), (.195, .200, .140), 20, 30), orb((0, -.100, .150), (.180, .200, .130), 18, 26)]
    S += [orb(h + [.046 * s, -.176, -.052], (.054, .040, .042), 14, 20) for s in (1, -1)]
    P, T = melt(S, .0080, 7, 5600, 16)
    f = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where(p[:, 1] < -.15, (p[:, 0] / .150) ** 2 + ((p[:, 2] - .190) / .125) ** 2 - 1, 1.), BELLY)], 1.1, .13)
    main += [spot(f, (x, h[2] + z), r, r * .72, GREY, .004, a) for x, z, r, a in ((0, .150, .024, 0), (-.058, .134, .017, .4), (.062, .130, .019, -.4), (-.020, .112, .012, 0), (.030, .108, .010, 0))]
    main += [cheek(f, (.140 * s, h[2] - .052), oval(.034, .021), hexc("ffaab4")) for s in (1, -1)]
    main += [decal(f, (0, h[2] - .020), np.c_[.030 * np.sin(np.linspace(0, 2 * np.pi, 40, endpoint=False)), .020 * np.cos(np.linspace(0, 2 * np.pi, 40, endpoint=False)) * (1 + .25 * np.cos(np.linspace(0, 2 * np.pi, 40, endpoint=False)))], .008, hexc("2c3450"), rings=3), decal(f, (-.009, h[2] - .013), oval(.008, .004, 14), .012, WHITE, rings=1)]
    main += [brush(f, (.026 * s, h[2] - .062), [(-.026 * s, .018), (-.020 * s, -.002), (.004 * s, -.012), (.030 * s, .002)], [.003, .0050, .0054, .003], .007, INK, 23) for s in (1, -1)]
    main += [decal(f, (s * x, h[2] - z), oval(.0045, .0045, 10), .006, GREY, rings=1) for s in (1, -1) for x, z in ((.056, .040), (.072, .052), (.058, .062))]
    for s in (1, -1):                                                   # ひげ
        for dz, e in ((.0, .018), (-.016, -.006), (-.030, -.030)):
            main.append(gem(tube([h + [.080 * s, -.196, -.045 + dz], h + [.135 * s, -.200, -.040 + dz + e * .6], h + [.185 * s, -.182, -.046 + dz + e]], [.0042, .0036, .0018], n=10, m=7, exact=True), hexc("6f80a4"), 0))
    eye, shut = round_eyes(f, .094, h[2] + .036, .044, .052, hexc("3f7ac8"), hexc("a8e4ff"), hexc("182244"))
    main += [brush(f, (.088 * s, h[2] + .116), [(-.018, .0), (0, .008), (.018, .002)], [.005, .009, .005], .005, GREY, 13) for s in (1, -1)]
    # 前あし: 雪をぺたん
    for s in (1, -1):
        q = [(.130 * s, -.300, .150), (.245 * s, -.390, .090), (.335 * s, -.470, .040)]
        P, T = melt([tube(q, [.074, .096, .084], n=20, m=22, flat=.40, out=(0, 0, 1))] + [orb(((.300 + i * .040) * s, -.545 + .034 * i, .034), (.036, .058, .024), 10, 16) for i in (-1, 0, 1)], .0075, 6, 1300, 12)
        main += paint(P, T, FUR, [], 1.0, .14)
        main += [gem(tube([((.302 + i * .042) * s, -.592 + .034 * i, .036), ((.305 + i * .044) * s, -.618 + .034 * i, .018)], [.010, .003], n=8, m=9, exact=True), hexc("5f7096"), .5) for i in (-1, 0, 1)]
    # しっぽのひれ: 家のうしろから
    P, T = melt([tube([(0, .520, .110), (0, .660, .085), (0, .740, .100)], [.110, .074, .050], n=16, m=18, flat=.7, out=(0, 0, 1))] + [tube([(0, .730, .098), (.085 * s, .810, .140), (.150 * s, .870, .205)], [.042, .058, .016], n=18, m=16, flat=.45, out=(0, 0, 1)) for s in (1, -1)], .0080, 6, 1300, 12)
    main += paint(P, T, FUR, [], 1.0, .14) + []
    # 首もとの 青い えりまきと、小さな鈴
    a = np.linspace(0, 2 * np.pi, 44)
    sc = [(.196 * np.sin(v), -.320 - .165 * np.cos(v) - .020, .180 + .018 * np.cos(v)) for v in a]
    P, T = out(*tube(sc, [.036, .036], n=52, m=14, exact=True))
    main += paint(P, T, hexc("2f6fd0"), [(lambda p: np.sin(np.arctan2(p[:, 0], -(p[:, 1] + .340)) * 9) - .35, hexc("f4f9ff"))], 1.0, .18)
    for x0, x1, z1 in ((-.070, -.118, .070), (-.050, -.050, .050)):
        main.append(gem(out(*tube([(x0, -.500, .178), ((x0 + x1) / 2, -.540, .125), (x1, -.548, z1)], [.026, .032, .034], n=14, m=14, flat=.34, exact=True)), hexc("2f6fd0"), .95))
    main += [gem(orb((-.060, -.518, .182), (.030, .026, .028), 12, 18), GOLD, .9), gem(orb((-.060, -.543, .176), (.006, .004, .008), 8, 12), INK, 0)]
    # 中で ともる灯り（ゆれる）と、雪のつぶ
    fl = []
    for x, z, k in ((-.500, .520, .032), (.520, .440, .038), (.440, .800, .026), (-.400, .840, .024)):
        for i in range(3):
            v = i * np.pi / 3
            fl.append(gem(tube([(x - k * np.cos(v), 0, z - k * np.sin(v)), (x + k * np.cos(v), 0, z + k * np.sin(v))], [k * .20, k * .20], n=6, m=8, exact=True), hexc("e8f9ff"), .6, 0))
    FINER[0] = False
    return {"kamakurashi": main, "kamakurashi@eye": eye, "kamakurashi@shut": shut, "kamakurashi@float": fl}


def snow_cap(c, rx, ry, h, n=10):
    """屋根や柱に つもった、まるい雪"""
    c = A(c, float)
    S = [orb(c, (rx, ry, h), 14, 30)] + [orb(c + [rx * .93 * np.sin(a), -ry * .93 * np.cos(a), -h * .16], (rx * .20, ry * .20, h * (.50 + .16 * np.sin(3 * a))), 9, 14) for a in np.arange(n) * 2 * np.pi / n]
    P, T = melt(S, .0080, 6, 1500, 12)
    return [grade(g, lambda p: (SNOW2, .7 * sm(c[2] + h * .1, c[2] - h * .5, p[:, 2]))) for g in paint(P, T, SNOW, [], 1.05, .12)]


def box(c, s, col, line=.9, r=.18, rot=0., tone=.18):
    """角のまるい箱"""
    c, s = A(c, float), A(s, float)
    t = np.linspace(0, 2 * np.pi, 56, endpoint=False)
    e = lambda v: np.sign(v) * np.abs(v) ** r
    G = [np.c_[e(np.sin(t)) * s[0] * k, -e(np.cos(t)) * s[1] * k, np.full(56, z * s[2])] for k, z in ((.05, -1), (.90, -1), (.98, -.94), (1, -.84), (1, 0), (1, .84), (.98, .94), (.90, 1), (.05, 1))]
    P, T = out(*tri(G))
    P = P @ A([[np.cos(rot), np.sin(rot), 0], [-np.sin(rot), np.cos(rot), 0], [0, 0, 1]]) + c
    return [gem((P, T), col, line, tone)]


# ---- 雪の峰: 行灯と、おこじょ
def andokojo():
    FUR, CREAM, DARK, LAC, PAPER = hexc("f4f7fd"), hexc("fff6dc"), hexc("3a3f66"), hexc("8c3038"), hexc("ffdc86")
    FINER[0] = True
    # ほそ長い体で、すっくと立つ
    S = [orb((0, .030, .150), (.150, .145, .150), 22, 32), tube([(0, .030, .120), (0, .020, .300), (0, -.010, .470), (0, -.030, .600)], [.140, .130, .104, .096], n=24, m=28)]
    for s in (1, -1):
        S += [orb((.105 * s, -.030, .105), (.082, .100, .100), 16, 22), orb((.118 * s, -.100, .034), (.052, .088, .034), 12, 18)]
    P, T = melt(S, .0080, 7, 3600, 14)
    main = paint(P, T, FUR, [(lambda p: np.where(p[:, 1] < .0, (p[:, 0] / .078) ** 2 + ((p[:, 2] - .330) / .270) ** 2 - 1, 1.), CREAM)], 1.1, .14)
    for s in (1, -1):
        main += toes((.118 * s, -.184, .034), .030)
    # 頭
    h = A([0, -.070, .740])
    S = [orb(h, (.190, .172, .158), 26, 36), orb(h + [0, -.050, -.045], (.172, .150, .104), 20, 30), orb(h + [0, -.172, -.042], (.062, .050, .042), 14, 20)]
    S += [orb(h + [.140 * s, .020, .118], (.062, .036, .062), 14, 22) for s in (1, -1)]
    P, T = melt(S, .0074, 7, 5200, 16)
    b = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where((p[:, 1] < -.055) & (p[:, 2] > h[2] + .05), np.hypot(np.abs(p[:, 0]) - .148, p[:, 2] - h[2] - .128) - .034, 1.), hexc("ffb8c4"))], 1.1, .13)
    main += [cheek(b, (.128 * s, h[2] - .050), oval(.030, .019), hexc("ffa8b4")) for s in (1, -1)]
    main += [decal(b, (0, h[2] - .022), oval(.020, .014, 24), .007, hexc("2c2f4c"), rings=3), decal(b, (-.006, h[2] - .017), oval(.006, .003, 12), .010, WHITE, rings=1)]
    main += [brush(b, (.018 * s, h[2] - .058), [(-.018 * s, .014), (-.012 * s, -.002), (.006 * s, -.008), (.028 * s, .006)], [.003, .0046, .0050, .003], .007, INK, 21) for s in (1, -1)]
    for s in (1, -1):                                                   # ひげと、ほほの毛
        for dz, e in ((.0, .016), (-.016, -.010)):
            main.append(gem(tube([h + [.064 * s, -.196, -.045 + dz], h + [.120 * s, -.190, -.040 + dz + e * .5], h + [.175 * s, -.165, -.044 + dz + e]], [.0036, .0030, .0016], n=10, m=7, exact=True), DARK, 0))
    eye, shut = round_eyes(b, .084, h[2] + .030, .042, .050, hexc("d8862a"), hexc("ffe08a"), hexc("2e1c20"))
    main += [brush(b, (.084 * s, h[2] + .104), [(-.016, .0), (0, .007), (.016, .001)], [.004, .008, .004], .005, DARK, 13) for s in (1, -1)]
    # 赤い ちゃんちゃんこ風の えりと、ひも
    a = np.linspace(0, 2 * np.pi, 40)
    P, T = out(*tube([(.108 * np.sin(v), -.030 - .112 * np.cos(v), .594 - .026 * np.cos(v)) for v in a], [.036, .036], n=48, m=14, exact=True))
    main += paint(P, T, hexc("d83a3a"), [], 1.0, .2)
    for s in (1, -1):
        main.append(gem(out(*tube([(.012 * s, -.172, .552), (.052 * s, -.198, .575), (.078 * s, -.196, .548), (.046 * s, -.198, .534), (.012 * s, -.176, .548)], [.014, .017, .018, .016, .013], n=24, m=12, flat=.6, exact=True)), hexc("d83a3a"), .9))
        main.append(gem(out(*tube([(.010 * s, -.176, .545), (.022 * s, -.176, .490), (.040 * s, -.166, .440)], [.013, .015, .017], n=12, m=12, flat=.45, exact=True)), hexc("d83a3a"), .9))
    main.append(gem(orb((0, -.186, .550), (.022, .020, .020), 12, 18), GOLD, .9))
    # うで: 火のばんの、ひょうし木
    for s in (1, -1):
        q = [(.095 * s, -.030, .500), (.165 * s, -.110, .430), (.095 * s, -.205, .400)]
        P, T = melt(limb(q, [.050, .046, .042], 18, 18), .0070, 5, 800, 12)
        main += paint(P, T, FUR, [(lambda p, s=s: p[:, 1] + .178, DARK)], 1.0, .14)
        main.append(gem(out(*tube([(.056 * s, -.235, .330), (.072 * s, -.240, .410), (.078 * s, -.240, .490)], [.026, .026, .026], n=10, m=16, exact=True)), hexc("c8905a"), .95))
    for z in (.345, .476):
        main += [gem(tube([(x * s * .9, -.236 - .029 * np.cos(v), z + .0) if False else ((.056 + .168 * (z - .330)) * s + .028 * np.sin(v), -.238 - .028 * np.cos(v), z) for v in np.linspace(0, 2 * np.pi, 20)], [.006, .006], n=20, m=8, exact=True), hexc("d83a3a"), .5) for s in (1, -1) for x in (0,)]
    # しっぽ: 黒い先に、行灯をかかげる
    q = [(0, .120, .110), (.100, .260, .100), (.235, .300, .240), (.270, .250, .460), (.222, .195, .680), (.250, .162, .892)]
    P, T = out(*tube(q, [.070, .092, .096, .082, .060, .036], n=46, m=24, exact=True))
    _, _, f = along(q, [.07, .09, .09, .08, .06, .04])
    main += paint(P, T, FUR, [(lambda p: .66 + .030 * np.sin(np.arctan2(p[:, 0] - .24, p[:, 1] - .2) * 6) - f(p)[0], DARK)], 1.1, .15)
    o = A([.250, .160, 1.040])
    P, T = lathe([(.01, -.155), (.052, -.155), (.056, -.140), (.02, -.136)], o, 28)
    main += [gem((P, T), LAC, .9)]
    main += box(o + [0, 0, -.118], (.128, .128, .020), LAC) + box(o + [0, 0, .122], (.128, .128, .020), LAC)
    for s in (1, -1):
        for r in (1, -1):
            main += box(o + [.110 * s, .110 * r, 0], (.014, .014, .122), LAC, .8)
    for s in (1, -1):                                                   # さん
        main += box(o + [0, .108 * s, .008], (.100, .006, .007), LAC, .5) + box(o + [.108 * s, 0, .008], (.006, .100, .007), LAC, .5) + box(o + [0, .108 * s, 0], (.007, .006, .105), LAC, .5) + box(o + [.108 * s, 0, 0], (.006, .007, .105), LAC, .5)
    main += snow_cap(o + [0, 0, .168], .170, .170, .068) + [gem(orb(o + [0, 0, .246], (.022, .022, .026), 10, 16), GOLD, .8)]
    fl = [grade(g, lambda p: (hexc("ffb04a"), .8 * sm(o[2] - .02, o[2] - .12, p[:, 2]))) for g in box(o, (.104, .104, .106), PAPER, 0, .10, 0, .04)]
    FINER[0] = False
    return {"andokojo": main + fl, "andokojo@eye": eye, "andokojo@shut": shut}


# ---- 火の谷: 湯おけと、かめ
def yuokegame():
    SKIN, BELLY, OKE, OKE2, HOOP, YU, YU2 = hexc("6cc08a"), hexc("fff0c4"), hexc("d89a5c"), hexc("b87440"), hexc("f0c04a"), hexc("7fe0e4"), hexc("e4ffff")
    FINER[0] = True
    c = A([0, .100, 0])
    # 湯おけ: 木の板をならべ、たがで しめた こうら
    n = 15
    P, T = lathe([(.05, .150), (.300, .150), (.345, .165), (.400, .300), (.440, .480), (.446, .505), (.430, .515), (.404, .505), (.380, .440), (.05, .430)], c, 120, 1., 54)
    m = lambda p: np.hypot(p[:, 0] - c[0], p[:, 1] - c[1])
    w = lambda p: np.arctan2(p[:, 0] - c[0], -(p[:, 1] - c[1])) * n / 2
    main = paint(P, T, OKE, [(lambda p: np.where((p[:, 2] < .498) & (p[:, 2] > .16) & (m(p) > .33), np.abs(np.sin(w(p))) - .060, 1.), hexc("7a4826"))], 1.15, .20)
    for z, r in ((.235, .380), (.420, .430)):
        P, T = lathe([(r - .03, -.019), (r + .008, -.020), (r + .020, -.010), (r + .020, .010), (r + .008, .020), (r - .03, .019)], c + [0, 0, z], 96, 1., 18)
        main += paint(P, T, HOOP, [], .95, .24)
    # 湯と、ゆず
    P, T = lathe([(.01, .492), (.150, .494), (.300, .490), (.392, .484), (.392, .440), (.01, .440)], c, 72)
    main += paint(P, T, YU, [(lambda p: np.where(p[:, 2] > .46, np.abs(m(p) - .245 - .014 * np.sin(5 * np.arctan2(p[:, 0], p[:, 1] - c[1]))) - .012, 1.), YU2), (lambda p: np.where(p[:, 2] > .46, np.abs(m(p) - .345 - .012 * np.sin(7 * np.arctan2(p[:, 0], p[:, 1] - c[1]))) - .008, 1.), YU2)], .6, .10)
    for x, y, r in ((.215, -.120, .066), (-.200, .140, .060), (.120, .230, .056)):
        o = c + [x, y, .505]
        main += [gem(orb(o, (r, r, r * .88), 16, 24), hexc("ffd23a"), .95, .2), gem(orb(o + [0, 0, r * .86], (r * .20, r * .20, r * .10), 8, 12), hexc("5fa04a"), .5)]
    # こうらの下の、体
    S = [orb((0, .100, .165), (.330, .330, .110), 20, 40), orb((0, -.220, .190), (.150, .150, .110), 16, 24)]
    P, T = melt(S, .0095, 7, 2400, 12)
    main += paint(P, T, SKIN, [(lambda p: p[:, 2] - .120, BELLY)], 1.1, .16)
    for s in (1, -1):
        for y, x, k in ((-.220, .275, 1.), (.360, .275, .95)):
            P, T = melt([tube([(x * .72 * s, y * .75 + .02, .200), (x * 1.12 * s, y, .140), (x * 1.20 * s, y - .025, .050)], [.090 * k, .092 * k, .084 * k], n=16, m=22), orb((x * 1.20 * s, y - .050, .036), (.090 * k, .100 * k, .036), 12, 20)], .0082, 6, 1200, 12)
            main += paint(P, T, SKIN, [], 1.05, .16)
            main += [gem(orb(((x * 1.20 + d) * s, y - .140 * k + .016 * abs(d) * 30, .024), (.018, .020, .018), 8, 12), BELLY, .7) for d in (-.050, 0, .050)]
    main += [spike((0, .400, .150), (.030, .600, .175), .060, SKIN, 1.0, (0, 0, -.02))]
    # 首と頭
    h = A([0, -.440, .440])
    S = [orb(h, (.188, .172, .158), 26, 36), orb(h + [0, -.045, -.045], (.180, .155, .106), 20, 32), tube([(0, -.190, .220), (0, -.310, .270), (0, -.400, .380)], [.105, .098, .104], n=14, m=22)]
    P, T = melt(S, .0078, 7, 5000, 16)
    b = bv(P, T)
    main += paint(P, T, SKIN, [(lambda p: np.where(p[:, 1] < -.47, p[:, 2] - h[2] + .066 + .05 * np.cos(p[:, 0] * 10), 1.), BELLY)], 1.1, .16)
    main += [cheek(b, (.122 * s, h[2] - .042), oval(.032, .021), hexc("ff9a7a")) for s in (1, -1)] + mouth(b, h[2] - .052, .046, .046)
    main += [decal(b, (.014 * s, h[2] - .004), oval(.0050, .0040, 12), .006, hexc("3a6a4c"), rings=1) for s in (1, -1)]
    main += [spot(b, (x, h[2] + z), r, r * .8, hexc("4a9a6c"), .004) for x, z, r in ((-.140, .078, .016), (-.156, .046, .010), (.144, .072, .014), (.160, .046, .009))]
    eye, shut = round_eyes(b, .084, h[2] + .034, .040, .048, hexc("8a5a2a"), hexc("ffd48a"), hexc("2c1a14"))
    # 頭の てぬぐい
    tz = h[2] + .142
    P, T = melt([orb((0, -.440, tz), (.120, .088, .030), 14, 24), orb((-.030, -.446, tz + .030), (.088, .068, .026), 12, 20)], .0070, 5, 1100, 12)
    main += paint(P, T, hexc("ffffff"), [(lambda p: np.abs(p[:, 0] - .070) - .012, hexc("3f86d8")), (lambda p: np.abs(p[:, 0] - .034) - .008, hexc("3f86d8"))], 1.05, .12)
    fl = steam((-.190, .150, .760), .072, s=-1) + steam((.220, .060, .800), .064, s=1) + steam((.020, .280, .880), .054, s=1)
    FINER[0] = False
    return {"yuokegame": main, "yuokegame@eye": eye, "yuokegame@shut": shut, "yuokegame@float": fl}


# ---- 火の谷: 風鈴を焼く窯と、いもり
def kamaimori():
    SKIN, RED_, CLAY, CLAY2, SOOT, HOT, HOT2 = hexc("3a3348"), hexc("f0532c"), hexc("c9784a"), hexc("e0a06c"), hexc("5a3a34"), hexc("ff7a1e"), hexc("ffd84a")
    FINER[0] = True
    # 低くかまえた体。腹は赤い
    S = [orb((0, .240, .250), (.215, .300, .150), 22, 36), orb((0, -.060, .255), (.200, .220, .145), 22, 34), tube([(0, -.160, .270), (0, -.290, .310)], [.140, .130], n=10, m=24)]
    P, T = melt(S, .0090, 8, 3200, 14)
    main = paint(P, T, SKIN, [(lambda p: p[:, 2] - .212 - .022 * np.sin(p[:, 1] * 24), RED_)], 1.15, .24)
    # 足: 外へふんばる
    for s in (1, -1):
        for y, yy, k in ((-.120, -.260, 1.), (.400, .470, 1.)):
            S = [tube([(.150 * s, y, .260), (.330 * s, (y + yy) / 2, .255), (.385 * s, yy, .070)], [.086 * k, .078 * k, .058 * k], n=22, m=20), orb((.392 * s, yy - .020, .036), (.070, .075, .034), 12, 18)]
            for a in (-.65, 0., .65):
                S += limb([(.392 * s, yy - .040, .034), ((.392 + .085 * np.sin(a) + .030) * s, yy - .060 - .075 * np.cos(a), .030)], [.030, .026], 9, 12)
            P, T = melt(S, .0080, 6, 1400, 12)
            main += paint(P, T, SKIN, [(lambda p: p[:, 2] - .062, RED_)], 1.05, .24)
            main += [spike(((.392 + .085 * np.sin(a) + .030) * s, yy - .060 - .090 * np.cos(a), .034), ((.392 + .105 * np.sin(a) + .034) * s, yy - .060 - .140 * np.cos(a), .016), .018, hexc("ffe0a8"), .8) for a in (-.65, 0., .65)]
    # しっぽ: 先が、おき火
    q = [(0, .480, .250), (.060, .700, .200), (.230, .850, .210), (.370, .800, .400), (.330, .690, .580), (.235, .620, .690)]
    P, T = out(*tube(q, [.135, .100, .080, .066, .042, .006], n=44, m=24, exact=True))
    _, _, f = along(q, [.13, .1, .08, .07, .04, .01])
    main += paint(P, T, SKIN, [(lambda p: .84 + .02 * np.sin(np.arctan2(p[:, 0] - .34, p[:, 1] - .74) * 5) - f(p)[0], HOT2), (lambda p: .70 + .025 * np.sin(np.arctan2(p[:, 0] - .36, p[:, 1] - .78) * 5) - f(p)[0], HOT)], 1.1, .22)
    # 頭: ひらたく広い
    h = A([0, -.440, .400])
    S = [orb(h, (.222, .190, .135), 26, 38), orb(h + [0, -.080, -.030], (.226, .165, .090), 22, 36), orb(h + [0, .110, .0], (.160, .130, .120), 16, 24)]
    S += [orb(h + [.130 * s, -.040, .088], (.072, .072, .062), 16, 22) for s in (1, -1)]
    for s in (1, -1):                                                   # えらの かざり
        for z, l, y in ((.060, .135, .060), (.000, .160, .050), (-.060, .125, .040)):
            S += limb([h + [.180 * s, .030, z * .8], h + [(.190 + l * .55) * s, y + .02, z * 1.2 + .020], h + [(.190 + l) * s, y + .060, z * 1.5 + .050]], [.046, .036, .010], 14, 14)
    P, T = melt(S, .0076, 7, 6000, 16)
    b = bv(P, T)
    main += paint(P, T, SKIN, [(lambda p: np.where(np.abs(p[:, 0]) < .235, p[:, 2] - h[2] + .042 + .9 * (p[:, 0]) ** 2, 1.), RED_), (lambda p: .262 + .012 * np.sin(p[:, 2] * 90) - np.abs(p[:, 0]), HOT)], 1.15, .24)
    main += [brush(b, (0, h[2] - .046), [(-.170, .040), (-.090, .0), (0, -.006), (.090, .0), (.170, .040)], [.003, .0070, .0075, .0070, .003], .008, INK, 45)]
    main += [decal(b, (x, h[2] - .046), A([(-.016, .004), (0, .004), (.016, .004), (.005, -.032), (-.005, -.032)]), .012, WHITE, rings=2) for x in (-.088, .088)]
    main += [decal(b, (.030 * s, h[2] + .020), oval(.0075, .0055, 14), .006, INK, rings=1) for s in (1, -1)]
    from chochi_build import glare
    eye, shut = glare(b, .118, h[2] + .086, .052, .040, .012, .36, hexc("ffb020"), hexc("fff2a0"))
    # 背の窯: 土をもりあげ、火の口をあける
    o = A([0, .200, .340])
    P, T = lathe([(.02, -.060), (.240, -.055), (.262, .0), (.258, .090), (.232, .190), (.180, .275), (.120, .325), (.104, .345), (.100, .440), (.118, .450), (.118, .485), (.080, .490), (.066, .470), (.02, .455)], o, 96, 1., 70)
    kb = bv(P, T)
    main += paint(P, T, CLAY, [(lambda p: o[2] + .458 - p[:, 2], SOOT)], 1.15, .24)
    for z, r in ((.020, .262), (.345, .108)):
        P2, T2 = lathe([(r - .03, -.018), (r + .006, -.018), (r + .016, -.008), (r + .016, .008), (r + .006, .018), (r - .03, .018)], o + [0, 0, z], 84, 1., 16)
        main += paint(P2, T2, CLAY2, [], .9, .2)
    for a0, z, l, d in ((1.45, .12, .75, 1), (-1.45, .11, .75, -1), (2.55, .13, .80, 1), (-2.65, .12, .70, 1), (.0, .17, .55, 1)):      # ひびから、火がのぞく
        v = np.linspace(0, 1, 26)
        aa = a0 + d * l * (v - .5)
        O = np.c_[o[0] + 2 * np.sin(aa), o[1] - 2 * np.cos(aa), o[2] + z + np.interp(v, [0, .22, .36, .62, .76, 1], [-.055, .030, -.012, .060, .018, .095])]
        D = np.c_[-np.sin(aa), np.cos(aa), 0 * aa]
        main += trace(kb, O, D, [.003, .0125, .0135, .003], HOT, .003, .3) + trace(kb, O, D, [.001, .0055, .0060, .001], HOT2, .006, .3)
    for s in (1, -1):                                                   # 両わきの 火の口
        gate = np.vstack([np.c_[.070 * np.cos(np.linspace(np.pi, 0, 30)), .075 * np.sin(np.linspace(np.pi, 0, 30))], [[.070, -.055], [-.070, -.055]]])
        for k, col, lf in ((1.30, CLAY2, .012), (1., HOT, .020), (.66, HOT2, .026)):
            g = decal(kb, (0, o[2] + .120), gate * k, lf, col, -1, 5)
            main.append((lambda g: (g[0], *g[1:]))(turn([g], o, 2, .62 * s)[0]))
    fl = fire(o + [0, 0, .455], .300, .078, [(.1, 0, 1, .25, .62), (-.55, .1, .68, -.3, .46), (.6, -.1, .60, .3, .42)], [hexc("ff5a1e"), hexc("ff9a2a"), hexc("ffe060")], faces=900, voxel=.0090)
    FINER[0] = False
    return {"kamaimori": main, "kamaimori@eye": eye, "kamaimori@shut": shut, "kamaimori@flame": fl}


# ---- 風の島: 風車と、ももんが
def vane(o, R, cols, n=4, tilt=.0):
    """かざぐるま。羽は、かどを まん中へ折りこんだ形"""
    o, res = A(o, float), []
    for i in range(n):
        a = i * 2 * np.pi / n
        for k, (sgn, col) in enumerate(((1, cols[i % len(cols)]), (-1, hexc("fff8ea")))):
            u = np.linspace(0, 1, 11)
            G = []
            for q in u:                                                 # 根元から先へ。片がわが ふくらんで手前に折れる
                w0, w1 = a, a + (.78 if sgn > 0 else .40) * (1 - .30 * q)
                v = np.linspace(w0, w1, 9)
                r = R * (.06 + .94 * q) * (1 - .10 * ((v - w0) / (w1 - w0)) ** 2)
                y = -.085 * R / .28 * np.sin(np.linspace(0, np.pi * .9, 9)) * (1 if sgn > 0 else 1.5) * (.25 + .75 * q) - (.0 if sgn > 0 else .012)
                front = np.c_[r * np.sin(v), y - .005, r * np.cos(v)]
                back = np.c_[r * np.sin(v), y + .005, r * np.cos(v)][::-1]
                G.append(np.vstack([front, back]) + o)
            res.append(gem(out(*tri(G)), col, .9, .16))
    res.append(gem(orb(o + [0, -.045, 0], (.030, .022, .030), 12, 18), GOLD, .9))
    return res


def momoguruma():
    FUR, CREAM, DARK, MEM = hexc("a87c58"), hexc("fff2d8"), hexc("6a4632"), hexc("f6d8a8")
    FINER[0] = True
    # ひまく: 両手両足の間を いっぱいに広げる
    hand, foot = (.500, .700), (.330, .225)
    bow = lambda x, z: .050 - .16 * np.abs(x) ** 1.6 + .02 * np.cos(z * 9)
    E = []
    def arc(a, b_, k, n=12):
        a, b_ = A(a, float), A(b_, float)
        u = np.linspace(0, 1, n, endpoint=False)[:, None]
        m = (a + b_) / 2 + (A([0, .47]) - (a + b_) / 2) * k
        return (1 - u) ** 2 * a + 2 * u * (1 - u) * m + u ** 2 * b_
    m_ = lambda q: (-q[0], q[1])
    E = np.vstack([arc((.130, .640), hand, .0, 8), arc(hand, foot, .55, 16), arc(foot, (.100, .215), .1, 6), arc((.100, .215), (-.100, .215), .0, 5), arc((-.100, .215), m_(foot), .1, 6), arc(m_(foot), m_(hand), .55, 16), arc(m_(hand), (-.130, .640), .0, 8), arc((-.130, .640), (.130, .640), .0, 5)])
    main = web((0, .46), E, bow, MEM, .014, [], 1.1)
    # 体
    S = [orb((0, .020, .400), (.170, .150, .215), 24, 34), orb((0, .020, .300), (.175, .150, .150), 20, 30)]
    for s in (1, -1):
        S += limb([(.110 * s, .0, .570), (.300 * s, -.010, .650), (hand[0] * s, -.030, hand[1])], [.060, .050, .046], 18, 16)
        S += limb([(.110 * s, .010, .270), (.230 * s, -.010, .225), (foot[0] * s, -.040, foot[1])], [.066, .054, .050], 16, 16)
    P, T = melt(S, .0080, 7, 4200, 14)
    main += paint(P, T, FUR, [(lambda p: np.where((p[:, 1] < .0), (p[:, 0] / .125) ** 2 + ((p[:, 2] - .370) / .200) ** 2 - 1, 1.), CREAM), (lambda p: .440 - np.abs(p[:, 0]), CREAM)], 1.1, .17)
    for s in (1, -1):
        for i in (-1, 0, 1):
            main += [spike(((hand[0] + .030 + .010 * (i == 0)) * s, -.055, hand[1] + .026 * i), ((hand[0] + .062 + .012 * (i == 0)) * s, -.070, hand[1] + .038 * i + .006), .013, DARK, .7), spike(((foot[0] + .012 + .024 * i) * s, -.085, foot[1] - .026), ((foot[0] + .014 + .032 * i) * s, -.110, foot[1] - .056), .013, DARK, .7)]
    bb = bv(P, T)
    main += coil(bb, (0, .380), .062, hexc("3fb8a8"), .0085, 2.0, -1)      # 腹に、風のうず
    # 頭
    h = A([0, -.080, .690])
    S = [orb(h, (.200, .178, .165), 26, 36), orb(h + [0, -.050, -.050], (.190, .155, .108), 20, 32), orb(h + [0, -.172, -.040], (.056, .044, .038), 14, 20)]
    S += [orb(h + [.142 * s, .020, .130], (.060, .034, .066), 14, 22) for s in (1, -1)]
    P, T = melt(S, .0076, 7, 5200, 16)
    b = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where((p[:, 1] < -.055) & (p[:, 2] > h[2] + .07), np.hypot((np.abs(p[:, 0]) - .150) * 1.1, p[:, 2] - h[2] - .140) - .036, 1.), hexc("ffc0b0")), (lambda p: np.where(p[:, 1] < -.08, np.minimum(np.hypot(np.abs(p[:, 0]) - .080, (p[:, 2] - h[2] - .018) * .9) - .082, p[:, 2] - h[2] + .030), 1.), CREAM)], 1.1, .17)
    main += [cheek(b, (.136 * s, h[2] - .052), oval(.032, .020), hexc("ff9f92")) for s in (1, -1)]
    main += [decal(b, (0, h[2] - .020), oval(.021, .015, 24), .007, hexc("4a2c24"), rings=3), decal(b, (-.006, h[2] - .014), oval(.006, .003, 12), .010, WHITE, rings=1)] + mouth(b, h[2] - .052, .030, .030)
    eye, shut = round_eyes(b, .088, h[2] + .028, .050, .058, hexc("7a4a2a"), hexc("ffd08a"), hexc("1e1214"))
    main += [brush(b, (.0, h[2] + .120), [(-.006, -.050), (0, .0), (.002, .050)], [.006, .014, .005], .004, DARK, 15)]
    # 首の みどりの布
    a = np.linspace(0, 2 * np.pi, 40)
    P, T = out(*tube([(.130 * np.sin(v), -.030 - .128 * np.cos(v), .562 - .030 * np.cos(v)) for v in a], [.036, .036], n=48, m=14, exact=True))
    main += paint(P, T, hexc("2fa890"), [], 1.0, .2)
    for x1, z1 in ((.100, .440), (.040, .420)):
        main.append(gem(out(*tube([(.030, -.170, .540), ((.030 + x1) / 2, -.200, .490), (x1, -.195, z1)], [.024, .030, .030], n=12, m=14, flat=.34, exact=True)), hexc("2fa890"), .9))
    main.append(gem(orb((.028, -.178, .540), (.026, .022, .026), 10, 16), hexc("ffd23a"), .9))
    # しっぽ: 上へのびて、先に かざぐるま
    q = [(0, .110, .270), (0, .270, .240), (0, .360, .420), (0, .330, .700), (0, .270, .920), (0, .235, 1.040)]
    P, T = out(*tube(q, [.080, .110, .118, .100, .072, .040], n=60, m=24, out=(1, 0, 0), exact=True))
    _, _, f = along(q, [.08, .11, .12, .1, .07, .04])
    main += paint(P, T, FUR, [(lambda p: np.cos(f(p)[0] * 26) - .45, DARK)], 1.1, .17)
    main.append(gem(tube([(0, .250, 1.040), (0, .120, 1.050)], [.018, .018], n=8, m=12, exact=True), WOOD, .8))
    from evo2_build import sail
    wheel = sail((0, .110, 1.050), .315, [hexc("ff5a4e"), hexc("ffc83a"), hexc("5cc85a"), hexc("3fb8e8"), hexc("ff8fc0")], 5, 1.06, .34)
    FINER[0] = False
    return {"momoguruma": main, "momoguruma@eye": eye, "momoguruma@shut": shut, "momoguruma@wheel": wheel}


# ---- 風の島: たな田の かかし
def kakashimaru():
    SACK, STRAW, STRAW2, HAT, HATD, CLOTH, CLOTH2, PATCH = hexc("f6e6bc"), hexc("f0c658"), hexc("d89c34"), hexc("e6b85c"), hexc("b8822e"), hexc("3f6fb8"), hexc("7aa4e0"), hexc("e0584a")
    FINER[0] = True
    rng = np.random.default_rng(4)
    def straws(c, d, r, l, k, rr=.013):
        """たばねた わら"""
        d = nrm(A(d, float))
        s = nrm(np.cross(d, [.2, .9, .3]))
        e = np.cross(d, s)
        R = []
        for i in range(k):
            a = i * 2.399
            q = r * ((i + .5) / k) ** .5
            p = A(c) + (s * np.cos(a) + e * np.sin(a)) * q
            g = d + (s * np.cos(a) + e * np.sin(a)) * .55 * q / r
            L = l * rng.uniform(.75, 1.15)
            R.append(gem(tube([p, p + g * L * .5, p + g * L], [rr, rr, rr * .55], n=6, m=7, exact=True), STRAW if i % 3 else STRAW2, .7, .2))
        return R
    # 一本足の竹
    main = [gem(tube([(0, .020, .020), (0, .020, .420)], [.036, .034], n=10, m=18, exact=True), hexc("7ab85a"), 1.0, .2)]
    main += [gem(tube([(0, .020, z - .012), (0, .020, z), (0, .020, z + .012)], [.036, .042, .036], n=6, m=18, exact=True), hexc("5a9440"), .7) for z in (.120, .260)]
    main += [gem(orb((0, .020, .030), (.075, .070, .032), 12, 22), hexc("a87848"), 1.0)]
    # 着物: すそ広がり
    P, T = lathe([(.03, .300), (.205, .296), (.214, .312), (.180, .430), (.150, .560), (.120, .660), (.03, .680)], (0, .010, 0), 96, .84, 46, lambda a, z: 1 + .055 * np.cos(9 * a) * sm(.58, .30, z))
    b = bv(P, T)
    main += paint(P, T, CLOTH, [(lambda p: np.where(p[:, 1] < 0, np.abs(np.abs(p[:, 0]) - .62 * (p[:, 2] - .520)) - .016, 1.) * 1. if False else np.where((p[:, 1] < 0) & (p[:, 2] > .50), np.abs(p[:, 0]) - .42 * (p[:, 2] - .505), 1.), SACK), (lambda p: np.abs(p[:, 2] - .345) - .012, CLOTH2)], 1.1, .18)
    sq = A([(-.040, .040), (-.013, .043), (.013, .040), (.040, .040), (.042, .0), (.040, -.040), (.0, -.042), (-.040, -.040), (-.042, .0)])
    main += [decal(b, (.095, .410), sq, .007, PATCH, rings=3), decal(b, (-.100, .480), sq * .8, .007, hexc("5cb86a"), rings=3)]
    for cx, cz, k in ((.095, .410, 1.), (-.100, .480, .8)):
        for dx, dz in ((-.048, 0), (.048, 0), (0, .048), (0, -.048)):
            main.append(brush(b, (cx + dx * k, cz + dz * k), [(-.012 if dx else 0, 0 if dx else -.012), (0, 0), (.012 if dx else 0, 0 if dx else .012)], [.003, .004, .003], .009, WHITE, 7))
    main += straws((0, .010, .320), (0, 0, -1), .165, .100, 54)
    a = np.linspace(0, 2 * np.pi, 48)                                     # なわの帯
    P, T = lathe([(.110, -.024), (.172, -.022), (.186, 0), (.172, .022), (.110, .024)], (0, .010, .500), 84, .84, 14)
    main += paint(P, T, hexc("d8a24a"), [(lambda p: np.sin(np.arctan2(p[:, 0], -p[:, 1] + .01) * 26 + p[:, 2] * 90) - .45, hexc("a8742c"))], 1.0, .2)
    # 横木と、そで。先から わら
    main += [gem(tube([(-.420, .020, .600), (.420, .020, .600)], [.022, .022], n=10, m=12, exact=True), WOOD, .9)]
    for s in (1, -1):
        # たもと: 下へ ふっくら たれて、口は まるく折り返す
        P, T = melt([tube([(.050 * s, .012, .606), (.190 * s, .006, .604), (.325 * s, -.004, .594)], [.074, .080, .086], n=22, m=26), tube([(.150 * s, .008, .572), (.240 * s, .002, .522), (.312 * s, -.004, .492)], [.050, .066, .070], n=18, m=24, flat=.80, out=(0, 1, 0)), orb((.322 * s, -.004, .540), (.034, .078, .104), 16, 24)], .0078, 7, 2200, 14)
        main += paint(P, T, CLOTH, [(lambda p, s=s: .312 - p[:, 0] * s, CLOTH2)], 1.1, .18)
        main += straws((.335 * s, -.004, .590), (s, -.10, .02), .050, .100, 26)
        # 手くびの赤いひもと、わらを たばねた 親指と三本の指
        main += [gem(out(*tube([(.398 * s, -.012 + .050 * np.cos(v), .590 + .050 * np.sin(v)) for v in np.linspace(0, 2 * np.pi, 30)], [.014, .014], n=40, m=12, exact=True)), PATCH, .9)]
        P, T = melt([orb((.440 * s, -.016, .590), (.056, .046, .054), 14, 20)] + [x for z0, z1, y in ((.030, .070, -.020), (.0, .006, -.030), (-.030, -.056, -.020)) for x in limb([(.440 * s, y, .590 + z0 * .6), (.492 * s, y - .010, .590 + z0 * 1.2), (.536 * s, y - .014, .590 + z1)], [.030, .027, .018], 12, 14)] + limb([(.430 * s, -.030, .620), (.440 * s, -.050, .662), (.424 * s, -.060, .694)], [.028, .024, .016], 10, 14), .0066, 5, 1500, 12)
        main += paint(P, T, STRAW, [(lambda p, s=s: np.abs(np.sin((p[:, 2] + .25 * p[:, 1]) * 210 + 6 * p[:, 0] * s)) - .16, STRAW2)], 1.0, .2)
    # 頭: 布ぶくろ
    h = A([0, -.030, .850])
    S = [orb(h, (.200, .180, .185), 26, 36), orb(h + [0, -.030, -.060], (.190, .165, .125), 20, 32), tube([(0, .0, .640), (0, -.010, .700)], [.100, .090], n=8, m=22)]
    P, T = melt(S, .0078, 7, 4600, 16)
    hb = bv(P, T)
    main += paint(P, T, SACK, [], 1.1, .15)
    main += [cheek(hb, (.128 * s, h[2] - .078), oval(.032, .022), hexc("ff8f7a")) for s in (1, -1)]
    main += [brush(hb, (0, h[2] - .084), [(-.070, .020), (-.035, -.006), (0, -.014), (.035, -.006), (.070, .020)], [.003, .0065, .0070, .0065, .003], .007, INK, 35)]
    main += [brush(hb, (x, h[2] - .084 + z), [(0, -.014), (0, 0), (0, .014)], [.002, .0042, .002], .008, INK, 7) for x, z in ((-.046, .004), (-.016, -.011), (.016, -.011), (.046, .004))]       # ぬい目の口
    main += [brush(hb, (.0, h[2] - .036), [(-.010, .014), (.008, .0), (-.010, -.014)], [.003, .006, .003], .006, hexc("a8742c"), 11)]
    eye, shut = round_eyes(hb, .086, h[2] - .004, .044, .050, hexc("2f8a5a"), hexc("b8f0a0"), hexc("1c2420"))
    main += [brush(hb, (.086 * s, h[2] + .066), [(-.032 * s, -.010), (0, .008), (.034 * s, .002)], [.005, .011, .005], .006, hexc("7a4e24"), 15) for s in (1, -1)]
    P, T = lathe([(.090, -.028), (.128, -.026), (.140, 0), (.128, .026), (.090, .028)], (0, .0, .672), 72, .92, 14)
    main += paint(P, T, PATCH, [(lambda p: np.hypot((np.arctan2(p[:, 0], -p[:, 1]) * 7 / np.pi + 99) % 1 - .5, (p[:, 2] - .672) * 12) - .26, WHITE)], 1.0, .18)
    for x1 in (-.060, .060):
        main.append(gem(out(*tube([(.0, -.124, .670), (x1 * .6, -.160, .640), (x1, -.165, .590)], [.018, .026, .026], n=12, m=12, flat=.36, exact=True)), PATCH, .9))
    # すげ笠と、わらの かみ
    for a0 in (-1.45, -1.1, 1.1, 1.45, 2.2, 2.8, -2.2, -2.8):
        main += straws((.165 * np.sin(a0), -.030 - .150 * np.cos(a0), .930), (np.sin(a0) * .8, -np.cos(a0) * .8, -.9), .030, .110, 6, .014)
    hat = []
    P, T = lathe([(.02, .945), (.190, .940), (.330, .905), (.348, .902), (.352, .914), (.250, .985), (.140, 1.070), (.060, 1.135), (.02, 1.150)], (0, .005, .034), 108, .97, 50, lambda a, z: 1 + .010 * np.cos(36 * a))
    ht = bv(P, T)
    hat += paint(P, T, HAT, [(lambda p: np.where(p[:, 2] > .955, np.abs(np.hypot(p[:, 0], p[:, 1] - .005) - .255) - .006, 1.), HATD), (lambda p: np.where(p[:, 2] > .955, np.abs(np.hypot(p[:, 0], p[:, 1] - .005) - .165) - .006, 1.), HATD)], 1.15, .2)
    for i in range(18):
        an = i * 2 * np.pi / 18
        v = np.linspace(.055, .335, 14)
        O = np.c_[v * np.sin(an), +.005 - v * np.cos(an) * .97, np.full(14, 2.)]
        hat += trace(ht, O, np.tile([0, 0, -1.], (14, 1)), [.0026, .0042, .0036], HATD, .003, .2)
    o = A([.0, .005, 1.184])                                             # てっぺんに、小さな稲穂
    for s, l in ((1, .150), (-1, .120)):
        q = [o + [0, 0, -.01], o + [.030 * s, 0, l * .7], o + [.090 * s, -.01, l], o + [.140 * s, -.02, l * .72]]
        hat.append(gem(tube(q, [.008, .007, .006, .004], n=18, m=8, exact=True), hexc("8ab83a"), .7))
        from geo import path
        C = path(q, 15)[6:]
        hat += [gem(orb(p + [.006 * (-1) ** i, 0, -.010], (.014, .012, .020), 8, 12), hexc("ffd24a"), .6) for i, p in enumerate(C)]
    main += turn(hat, A([0, .0, .96]), 0, -.13)
    FINER[0] = False
    return {"kakashimaru": main, "kakashimaru@eye": eye, "kakashimaru@shut": shut}
