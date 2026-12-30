"""土の相棒の3段階: ハニウサ（はにわの壺うさぎ）→ ドグウサ（土偶のかぶとと前かけ、円ぴ）→ シンツチオウ（はにわよろいの大将、らせんの槍）
作者の絵の感じを、なめらかな丸い立体にする"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import FIRE, brush, drum, fire, glare, grade, lift_legs, limb, ringz, seg, mir, shell, spot, swirl, toes, warp
from geo import A, nrm, sm
from starters_build import IVORY, bv
from yo_parts import WHITE, around, badge, coil, pauldron, plate, round_eyes, sleeve, trace, turn
from youkai_kit import FINER, cheek, decal, gem, melt, orb, oval, out, paint, tube

CLAY, CLAY2, LINE = hexc("e6a566"), hexc("cd8248"), hexc("8f4f2c")
INNER, PINK, SOIL = hexc("a9673c"), hexc("ee9a86"), hexc("6b4028")
FUR, CREAM, BLUSH = hexc("eab277"), hexc("fff0d2"), hexc("f79a80")
LEAF, LEAF2, IRON = hexc("6cc24f"), hexc("9ae06c"), hexc("9aa3b0")
BRONZE, BRASS = hexc("cc7a42"), hexc("f3c25e")


def rabbit_ear(s, a, b, r, tip=.040, flat=.46, bend=.02):
    """うさぎの耳: 長くふくらんださじの形"""
    a, b = A(a, float), A(b, float)
    q = [(a + (b - a) * k + [bend * np.sin(np.pi * k), 0, 0]) * [s, 1, 1] for k in (0, .28, .58, .84, 1)]
    return [tube(q, [r * .62, r * .92, r, r * .80, tip], n=32, m=24, flat=flat, out=(.18 * s, -1, 0)), orb(q[-1], (tip, tip * flat, tip), 12, 18)]


def rock(c, r, col, seed=0):
    """かどの取れた小石"""
    g = np.random.default_rng(seed)
    P, T = orb((0, 0, 0), (1, 1, 1), 12, 18)
    for _ in range(9):                                                  # 面を軽くそいで、石らしく
        d = nrm(g.normal(size=3))
        P = P - np.maximum(0, P @ d - .74)[:, None] * d * .85
    return [gem((P * r * A([1, .9, 1.1]) + A(c), T), col, .9, .24)]


def puff(c, r, cols, s=1):
    """土けむり: もこもこの丸と、すぼむ尾"""
    c = A(c, float)
    P, T = melt([orb(c, (r, r * .7, r * .9), 14, 20), orb(c + [r * .70 * s, 0, -r * .15], (r * .62, r * .5, r * .60), 12, 18), orb(c + [r * .15 * s, 0, r * .62], (r * .66, r * .5, r * .60), 12, 18)]
                + limb([c + [-r * .3 * s, 0, -r * .4], c + [-r * 1.1 * s, 0, -r * .85], c + [-r * 1.9 * s, 0, -r * .70]], [r * .55, r * .34, r * .07], 14, 12), r * .11, 6, 700, 12)
    b = bv(P, T)
    return paint(P, T, cols[0], [], .9, .10) + coil(b, (c[0] + r * .10 * s, c[2] + r * .12), r * .55, cols[1], .0048, 1.6)


def muzzle(b, z, w, pink, up=.0):
    """うさぎの鼻と、ωの口"""
    t = np.linspace(0, 2 * np.pi, 36, endpoint=False)
    return [decal(b, (0, z), np.c_[1.25 * np.sin(t), .80 * np.cos(t)] * (w * .30 * (1 - .15 * np.cos(3 * t)))[:, None], .008, pink, rings=2),
            brush(b, (0, z - w * .62), [(-w, .010 + up), (-w * .72, -.007), (-w * .34, -.010), (0, .010), (w * .34, -.010), (w * .72, -.007), (w, .010 + up)], [.003, .0055, .0058, .0050, .0058, .0055, .003], .009, INK, 49)]


def band(b, c, z, r, wave, w, col, n=100, gap=None):
    """胴をひとまわりする線。wave(角度) で上下にうねる"""
    a = np.linspace(0, 2 * np.pi, n) if gap is None else np.linspace(gap, 2 * np.pi - gap, n)
    d = np.c_[np.sin(a), -np.cos(a), 0 * a]
    return trace(b, np.c_[c[0] + d[:, 0], c[1] + d[:, 1], z + wave(a)], -d, [w, w, w], col, .0028)


# ---- 1段階目
def haniusa():
    FINER[0] = True
    # 頭: つるんとした、はにわ。てっぺんに穴
    S = [orb((0, 0, .480), (.248, .230, .240), 26, 36), orb((0, 0, .420), (.258, .238, .170), 20, 34)]
    for s in (1, -1):
        S += rabbit_ear(s, (.105, .030, .640), (.232, .030, .985), .076, .050)
    P, T = melt(S, .0074, 9, 7200, 20)
    b = bv(P, T)
    inner = lambda p: np.where((p[:, 1] < .022) & (p[:, 2] > .69), seg(mir(p), (.170, 0, .765), (.222, 0, .930), .036, .034) * 14, 1.)
    main = paint(P, T, CLAY, [(inner, INNER)], 1.1, .14)
    main += [spot(b, (-.085, .640), .030, .016, hexc("fff0cc"), .005, .35)] + [spot(b, (x, z), .0055, .0045, CLAY2, .005) for x, z in ((.150, .600), (.166, .588), (.176, .612), (-.198, .478), (.060, .660))]
    main += [cheek(b, (.176 * s, .418), oval(.034, .022), BLUSH) for s in (1, -1)]
    main += muzzle(b, .432, .040, hexc("7a3f28"))
    eye, shut = round_eyes(b, .112, .486, .047, .056, hexc("8a4f2c"), hexc("e0a060"), hexc("3a1c14"))
    main += [drum((0, .0, .712), .094, .016, CLAY2, .9), gem(orb((0, 0, .724), (.076, .074, .014), 10, 26), SOIL, 0)]
    # 壺: ふちと、赤い線の波もよう
    prof = [(.08, .012), (.165, .016), (.225, .060), (.262, .140), (.276, .225), (.270, .300), (.262, .335), (.284, .346), (.292, .366), (.284, .386), (.255, .390), (.200, .384)]
    u = np.linspace(0, 1, 54)
    pr = np.c_[[np.interp(u, np.linspace(0, 1, len(prof)), [q[k] for q in prof]) for k in (0, 1)]].T
    for _ in range(2):
        pr[1:-1] = (pr[:-2] + 2 * pr[1:-1] + pr[2:]) / 4
    t = np.linspace(0, 2 * np.pi, 84, endpoint=False)
    P, T = out(*tri([np.c_[r * np.sin(t), -r * np.cos(t) * .94, np.full(84, z)] for r, z in pr]))
    vb = bv(P, T)
    main += paint(P, T, hexc("dd9757"), [(lambda p: .337 - p[:, 2], CLAY)], 1.1, .16)
    main += band(vb, (0, 0), .322, .28, lambda a: 0 * a, .0040, LINE) + band(vb, (0, 0), .265, .28, lambda a: .024 * np.cos(9 * a), .0062, LINE, 150) + band(vb, (0, 0), .208, .28, lambda a: 0 * a, .0044, LINE) + band(vb, (0, 0), .190, .28, lambda a: 0 * a, .0030, LINE)
    for i in range(18):                                                 # 波の間の丸
        a = 2 * np.pi * (i + .0) / 18
        z = .252 if i % 2 == 0 else .278
        h = vb.ray_cast((np.sin(a), -np.cos(a), z), (-np.sin(a), np.cos(a), 0))
        main.append(gem(orb(h[0], (.0125, .0125, .0125), 8, 14), LINE, 0))
    main += badge(vb, 0, .262, .080, LINE, IVORY, CLAY2, BRASS, "hex")
    # 手、足のうら、しっぽ
    for s in (1, -1):
        P, T = melt(limb([(.235 * s, -.030, .355), (.310 * s, -.055, .385), (.352 * s, -.070, .425)], [.044, .047, .040]), .0074, 6, 700, 12)
        main += paint(P, T, CLAY, [], 1.0)
        o = A([.150 * s, -.225, .098])
        P, T = melt([orb((0, 0, 0), (.066, .052, .090), 16, 22), orb((0, .050, -.010), (.060, .060, .070), 12, 18)], .0076, 5, 1100, 12)
        foot = paint(P, T, CLAY, [(lambda p: np.where(p[:, 1] < -.01, (p[:, 0] / .036) ** 2 + ((p[:, 2] + .012) / .050) ** 2 - 1, 1.), INNER)], 1.0)
        fb = bv(P, T)
        foot += [brush(fb, (x, .064), [(0, .016), (0, 0), (0, -.014)], [.0026, .0040, .0026], .004, LINE, 12) for x in (-.018, .018)]
        main += turn(turn(foot, A([0, 0, 0]), 1, .16 * s), A([0, 0, 0]), 2, .22 * s) and [((A(q[0]) + o), *q[1:]) for q in turn(turn(foot, A([0, 0, 0]), 1, .16 * s), A([0, 0, 0]), 2, .22 * s)]
    P, T = melt([orb((.085, .275, .130), (.070, .064, .066), 14, 20), orb((.115, .300, .165), (.040, .038, .038), 10, 16), orb((.055, .305, .165), (.038, .038, .036), 10, 16)], .0076, 5, 700, 12)
    main += paint(P, T, CLAY, [], 1.0)
    # 足もとの土くれ
    for x, y, r, k in ((-.385, -.02, .050, 1), (.400, .02, .052, 2), (.330, -.16, .024, 3), (-.330, -.17, .020, 4)):
        main += [((A(q[0]) * [1, 1, .55] + [0, 0, .010]), *q[1:]) for q in rock((x, y, r * .5), r, SOIL if k < 3 else hexc("8a5636"), k)]
    # 芽: ふた葉
    up = [gem(tube([(0, 0, .715), (.004, -.004, .775), (0, 0, .830)], [.013, .011, .010], n=10, m=12), LEAF, .9)]
    for s in (1, -1):
        P, T = out(*tube([(0, 0, .826), (.034 * s, -.004, .858), (.078 * s, -.008, .874), (.122 * s, -.006, .856)], [.010, .036, .040, .005], n=22, m=18, flat=.32, out=(0, -.45, 1)))
        lb = bv(P, T)
        up += paint(P, T, LEAF, [(lambda p: .0042 - np.abs(p[:, 2] - .826 - .62 * np.abs(p[:, 0]) + 3.0 * p[:, 0] ** 2) * -1 - .010, LEAF2)], .95, .16)
    FINER[0] = False
    return {"haniusa": main, "haniusa@eye": eye, "haniusa@shut": shut, "haniusa@flame": up}


def helmet_eyes(b, x, z, a, h):
    return glare(b, x, z, a, h, h * .42, .34, hexc("c9762e"), hexc("ffd98a"))


# ---- 2段階目
def haniusa2():
    FINER[0] = True
    main = []
    # 足: ふんばる太い足に、うずまき
    for s in (1, -1):
        P, T = melt([orb((.115 * s, .000, .225), (.112, .110, .125), 18, 26), tube([(.125 * s, 0, .180), (.142 * s, -.005, .070)], [.084, .058]), orb((.150 * s, -.055, .045), (.070, .112, .046), 14, 22)], .0084, 8, 2300, 14)
        b = bv(P, T)
        main += paint(P, T, FUR, [], 1.05) + toes((.152 * s, -.163, .044), .042) + coil(b, (.168 * s, .220), .038, LINE, .0046, 1.9)
    P, T = melt([orb((0, .010, .400), (.178, .145, .150), 20, 28), orb((0, .010, .285), (.165, .140, .120), 16, 26)], .0086, 8, 1900, 14)
    main += paint(P, T, FUR, [], 1.05)
    P, T = melt([orb((.130, .170, .270), (.060, .058, .056), 14, 20), orb((.160, .195, .300), (.036, .034, .034), 10, 16), orb((.105, .200, .300), (.034, .034, .032), 10, 16)], .0076, 5, 650, 12)
    main += paint(P, T, CREAM, [], 1.0)
    # 土の胸当てと前かけ
    P, T = shell([.520, .420, .325], [.150, .188, .186], [-1.25, -1.45, -1.50], [1.25, 1.45, 1.50], .030, .84, (0, .008), 46, 18)
    b = bv(P, T)
    main += paint(P, T, BRONZE, [(lambda p: np.minimum(.500 - p[:, 2], p[:, 2] - .345), CLAY2)], 1.1, .16) + coil(b, (0, .420), .058, LINE, .0058, 2.6)
    P, T = shell([.520, .420, .325], [.150, .188, .186], [1.25, 1.45, 1.50], [2 * np.pi - v for v in (1.25, 1.45, 1.50)], .024, .84, (0, .010), 40, 16)      # 背中
    b = bv(P, T)
    main += paint(P, T, CLAY2, [], 1.0) + badge(b, 0, .420, .070, LINE, IVORY, BRONZE, BRASS, "hex")
    main += [gem(tube([((.193 * np.sin(v)), .008 - .193 * np.cos(v) * .84, .328) for v in np.linspace(0, 2 * np.pi, 40)], [.013, .013], n=40, m=10, exact=True), LINE, .8)]
    P, T = shell([.322, .260, .195], [.196, .226, .240], [-.74, -.80, -.80], [.74, .80, .80], .026, .84, (0, .004), 32, 16)
    b = bv(P, T)
    main += paint(P, T, BRONZE, [(lambda p: np.minimum(np.minimum(p[:, 2] - .216, .305 - p[:, 2]), .150 - np.abs(p[:, 0])), CLAY2)], 1.05, .16)
    main += coil(b, (0, .258), .026, LINE, .0046, 1.8) + coil(b, (.092, .258), .024, LINE, .0044, 1.7) + coil(b, (-.092, .258), .024, LINE, .0044, 1.7)
    for s in (1, -1):                                                   # つりひもと留め具
        main += [gem(tube([(.095 * s, -.128, .505), (.108 * s, -.095, .565), (.112 * s, .000, .590), (.100 * s, .100, .560), (.090 * s, .130, .505)], [.022, .022, .022], n=20, m=14, flat=.45, out=(0, -1, .3)), CLAY2, .9), gem(orb((.095 * s, -.148, .502), (.027, .018, .027), 12, 18), BRASS, .9)]
    # 腕: 左手に円ぴ、右手はひろげる
    hand = A([-.352, -.120, .545])
    for q, w, grip in (([(-.130, .000, .515), (-.235, -.025, .470), (-.310, -.075, .485), hand], hand, True), ([(.130, .000, .515), (.240, -.010, .475), (.325, -.045, .440), (.375, -.070, .415)], A([.378, -.072, .414]), False)):
        P, T = melt([tube(q, [.066, .062, .056, .054], n=22, m=18), orb(w, (.060, .056, .058), 14, 20)], .0076, 7, 1500, 14)
        b = bv(P, T)
        main += paint(P, T, FUR, [], 1.05) + coil(b, (q[1][0], q[1][2] + .004), .034, LINE, .0046, 1.8)
        s = np.sign(w[0])
        d = nrm(w - A(q[1]))
        for k in (.050, .072):
            main.append(gem(tube([w - d * k + (np.cos(v) * nrm(np.cross(d, [0, 1, 0])) + np.sin(v) * nrm(np.cross(d, np.cross(d, [0, 1, 0])))) * .0575 for v in np.linspace(0, 2 * np.pi, 22)], [.0038, .0038], n=22, m=6, exact=True), LINE, 0))
        main += [gem(orb(w + ([.004, -.046, .026 - .026 * i] if grip else [(.030 - .004 * i) * s, -.040 + .012 * i, .026 - .026 * i]), (.034, .020, .0155), 9, 14), FUR, .7) for i in range(3)]
    up = nrm(A([-.19, -.01, 1.]))
    main.append(gem(tube([hand - up * .240, hand, hand + up * .190], [.018, .018, .021], n=10, m=14), hexc("8c5c38"), 1.0))
    e = hand - up * .250
    main.append(gem(tube([e + up * .030, e + up * -.010 + [-.052, 0, 0], e - up * .075 + [-.050, 0, 0], e - up * .080, e - up * .075 + [.050, 0, 0], e + up * -.010 + [.052, 0, 0], e + up * .030], [.013] * 7, n=34, m=10, exact=True), hexc("a87848"), .9))
    e = hand + up * .180
    main.append(gem(tube([e, e + up * .085], [.029, .024], n=8, m=16), IRON, .9))
    P, T = tube([(0, 0, 0), (0, 0, .040), (0, 0, .110), (0, 0, .190), (0, 0, .262)], [.055, .092, .098, .072, .008], n=30, m=28, flat=.20)
    P = P - np.c_[0 * P[:, 0], .10 * (np.abs(P[:, 0]) / .1) ** 2 * .35, 0 * P[:, 0]]
    P, T = out(P + 0, T)
    head = paint(P, T, IRON, [(lambda p: .182 + .022 * np.sin(38 * p[:, 0]) - p[:, 2], hexc("d3dae4")), (lambda p: np.where(p[:, 1] < 0, np.abs(p[:, 0]) - .0085, 1.) + np.maximum(0, p[:, 2] - .150), hexc("6f7886"))], 1.1, .20)
    main += [(A(q[0]) + e + up * .062, *q[1:]) for q in turn(head, A([0, 0, 0]), 1, -.19)]
    # 頭: 毛のある、うさぎ
    c = A([0, 0, .775])
    S = [orb(c, (.232, .212, .205), 26, 36), orb(c + [0, -.030, -.070], (.222, .200, .130), 20, 32)]
    for s in (1, -1):
        S += limb([c + [.170 * s, -.040, -.070], c + [.245 * s, -.030, -.098]], [.060, .018], 12, 14) + limb([c + [.150 * s, -.040, -.110], c + [.205 * s, -.030, -.158]], [.055, .017], 12, 14)
        S += rabbit_ear(s, (.095, .030, .930), (.212, .035, 1.345), .080, .046)
    P, T = melt(S, .0074, 9, 9500, 22)
    b = bv(P, T)
    inner = lambda p: np.where((p[:, 1] < .028) & (p[:, 2] > .99), seg(mir(p), (.152, 0, 1.085), (.204, 0, 1.285), .038, .030) * 14, 1.)
    face = lambda p: np.where(p[:, 1] < -.02, np.minimum(((np.abs(p[:, 0]) - .100) / .175) ** 2 + ((p[:, 2] - .665) / .078) ** 2, (p[:, 0] / .050) ** 2 + ((p[:, 2] - .745) / .070) ** 2) - 1, 1.)
    main += paint(P, T, FUR, [(face, CREAM), (inner, PINK)], 1.1, .13)
    main += [cheek(b, (.170 * s, .690), oval(.032, .020), BLUSH) for s in (1, -1)] + [spot(b, (.070 * s, .848), .024, .015, CREAM, .006, -.35 * s) for s in (1, -1)]
    # 口: 前歯を見せた、元気な笑み
    u = np.linspace(-1, 1, 41)
    top = lambda x: .012 * np.abs(x) ** 2 - .010 * np.sin(np.pi * np.abs(x))
    main += [decal(b, (0, .668), np.vstack([np.c_[u * .052, top(u)], np.c_[u * .052, top(u) - .062 * (1 - np.abs(u) ** 2.4) ** .75][::-1][1:-1]]), .006, hexc("8c2a33"), rings=5), decal(b, (0, .624), oval(.028, .017, 24), .010, hexc("ff8886"), rings=2),
             decal(b, (0, .668), A([(-.019, .000), (0, .003), (.019, .000), (.018, -.020), (.012, -.025), (.002, -.022), (0, -.018), (-.002, -.022), (-.012, -.025), (-.018, -.020)]), .012, WHITE, rings=2)]
    main += muzzle(b, .708, .066, hexc("e2766c"), .006)
    eye, shut = helmet_eyes(b, .112, .762, .052, .054)
    # かぶと: 鉢、すじ、ふち、しころ
    hc = A([0, .012, .800])
    ph = np.linspace(.0, 1, 26)
    th = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    g = [np.c_[(.272 * np.cos(q)) * np.sin(th), hc[1] - (.262 * np.cos(q)) * np.cos(th), np.full(72, .868 + .172 * np.sin(q))] for q in ph * np.pi / 2 * .985]
    g = [q * [.94, .94, 1] + [0, .0007, -.006] for q in g[:8][::-1]] + g
    P, T = out(*tri(g))
    b = bv(P, T)
    main += paint(P, T, BRONZE, [], 1.1, .17) + coil(b, (0, .925), .034, LINE, .0050, 2.0)
    main += [gem(tube([(.274 * np.sin(v), hc[1] - .264 * np.cos(v), .872) for v in np.linspace(0, 2 * np.pi, 56)], [.0185, .0185], n=56, m=12, exact=True), CLAY2, 1.0)]
    main += [gem(tube([(0, hc[1] - .264 * np.cos(v), .872 + .176 * np.sin(v)) for v in np.linspace(.42, np.pi - .10, 24)], [.020, .024, .020], n=24, m=12, flat=.8), CLAY2, .9)]
    main += [spot(b, (-.130, .985), .030, .014, hexc("ffe2b0"), .005, .5)] + [spot(b, (x, z), .006, .005, LINE, .004) for x, z in ((.120, .960), (.135, .945), (.108, .940), (-.060, 1.010))]
    P, T = shell([.866, .770, .655], [.262, .285, .322], [1.18, 1.22, 1.30], [2 * np.pi - v for v in (1.18, 1.22, 1.30)], .024, .94, (0, .012), 52, 20)
    b = bv(P, T)
    main += paint(P, T, BRONZE, [(lambda p: p[:, 2] - .680, CLAY2)], 1.1, .16)
    main += band(b, (0, .012), .800, .3, lambda a: 0 * a, .0042, LINE, 90, 1.35) + band(b, (0, .012), .735, .3, lambda a: 0 * a, .0042, LINE, 90, 1.38)
    PALE = (hexc("f3c48f"), hexc("ffe0b4"), hexc("fff6de"))
    fl = []
    for x, z in ((.455, .900), (-.440, .180)):
        fl += fire((x, -.02, z), .185, .056, [(0, 0, 1, .30, .66), (.5, 0, .55, .2, .42)], PALE, .0075, 700, (.36, .60), 3) + [swirl((x, -.082, z + .044), .026, hexc("c8854c"))]
    FINER[0] = False
    return {"haniusa2": main, "haniusa2@eye": eye, "haniusa2@shut": shut, "haniusa2@float": fl}


# ---- 3段階目
def haniusa3():
    CLOTH, CAPE, LINING = hexc("4f3a34"), hexc("8a3226"), hexc("e8a838")
    ARMOR, DARK, LINE = hexc("c06a3c"), hexc("7c3c28"), hexc("ffd58c")          # 焼きしめた濃い土に、明るい紋
    FINER[0] = True
    main = []
    # 足: 素足にすね当て、ひざ当て、ふくらんだ袴
    for s in (1, -1):
        P, T = melt([orb((.232 * s, -.055, .048), (.080, .122, .050), 14, 22), tube([(.222 * s, .005, .150), (.225 * s, .000, .060)], [.062, .058])], .0080, 6, 1100, 12)
        main += paint(P, T, FUR, [], 1.0) + toes((.234 * s, -.174, .046), .046)
        P, T = shell([.262, .180, .092], [.086, .086, .078], [0, 0], [2 * np.pi, 2 * np.pi], .024, 1.0, (.220 * s, .004), 34, 12)
        main += paint(P, T, ARMOR, [(lambda p: np.minimum(.244 - p[:, 2], p[:, 2] - .112), DARK)], 1.05)
        P, T = melt([tube([(.080 * s, .010, .560), (.155 * s, .000, .450), (.210 * s, -.010, .345), (.220 * s, .000, .270)], [.118, .138, .124, .080], n=22, m=22)], .0088, 9, 1900, 14)
        main += paint(P, T, CLOTH, [], 1.05)
        P, T = melt([orb((.224 * s, -.092, .290), (.066, .048, .064), 16, 24)], .0078, 3, 700, 12)
        b = bv(P, T)
        main += paint(P, T, ARMOR, [(lambda p, s=s: .040 - np.hypot(p[:, 0] - .224 * s, p[:, 2] - .290) , DARK)], 1.0) + coil(b, (.224 * s, .290), .024, LINE, .0040, 1.6)
    # 胴着と、土の胴よろい（うずまき2つ、腹のアーチ）
    P, T = melt([orb((0, .010, .800), (.225, .145, .160), 20, 28), orb((0, .010, .640), (.165, .125, .130), 16, 24), tube([(0, .010, .86), (0, .0, 1.01)], [.135, .092])], .0088, 10, 2000, 14)
    main += paint(P, T, CLOTH, [], 1.0)
    P, T = shell([.925, .845, .720, .610], [.190, .252, .232, .188], [0, 0], [2 * np.pi, 2 * np.pi], .034, .74, (0, .008), 72, 32)
    b = bv(P, T)
    arch = lambda p: p[:, 2] - .745 + .35 * np.abs(p[:, 0])
    main += paint(P, T, ARMOR, [(lambda p: .903 - p[:, 2], BRASS), (arch, DARK)], 1.1, .17)
    main += coil(b, (.098, .810), .050, LINE, .0060, 2.2) + coil(b, (-.098, .810), .050, LINE, .0060, 2.2)
    main += coil(b, (0, .676), .036, LINE, .0052, 1.9)
    main += trace(b, np.c_[np.zeros(16), np.full(16, -2.), np.linspace(.890, .755, 16)], np.tile([0, 1., 0], (16, 1)), [.004, .004, .004], LINE, .003)
    main += [gem(orb((.150 * s, -.132, .888), (.026, .020, .026), 12, 18), BRASS, .9) for s in (1, -1)]
    # えりまき
    main += [gem(tube([(.128 * np.sin(q), .004 - .118 * np.cos(q), .955 - .020 * np.cos(q)) for q in np.linspace(0, 2 * np.pi, 34)], [.040, .040], n=34, m=16, exact=True), LINING, 1.0)]
    # 帯と草ずり
    main += [gem(tube([(.196 * np.sin(q), .008 - .196 * np.cos(q) * .80, .604) for q in np.linspace(0, 2 * np.pi, 44)], [.024, .024], n=44, m=12, exact=True), hexc("5a3a28"), 1.0)]
    P, T = melt([orb((0, -.170, .604), (.046, .020, .038), 14, 22)], .0070, 2, 500, 10)
    main += paint(P, T, BRASS, [(lambda p: np.maximum(np.abs(p[:, 0]) - .022, np.abs(p[:, 2] - .604) - .016), hexc("8a5a30"))], 1.0)
    for i in range(6):
        c, w = i * np.pi / 3, .45
        main += plate([.585, .480, .372], [.186, .250, .302], c, w, ARMOR, DARK, studs=BRASS, rows=(.520, .462), rowcol=LINE, edge=.018, point=.045 if i == 0 else .020)
    # 肩よろい、腕、こて
    hand = A([-.405, -.180, .800])
    for q, w, grip in (([(-.215, .005, .885), (-.330, -.005, .780), (-.390, -.080, .715), hand + [0, .02, -.015]], hand, True), ([(.215, .005, .885), (.345, .020, .790), (.415, .000, .680), (.355, -.115, .620)], A([.350, -.130, .615]), False)):
        main += sleeve(q, [.082, .080, .070, .060], w, (.078, .073, .071), (CLOTH, FUR), .100, grip, 3, .0)
        d = nrm(w - A(q[2]))
        x1, x2 = nrm(np.cross(d, [0, 1, .2])), nrm(np.cross(d, np.cross(d, [0, 1, .2])))
        for k, r, col in ((np.linspace(-.185, -.075, 8), .076, ARMOR),):
            t = np.linspace(0, 2 * np.pi, 30, endpoint=False)
            m = w + 0 * d
            g = [m + d * e + (np.cos(t)[:, None] * x1 + np.sin(t)[:, None] * x2) * (r + .012 * (e + .185) / .11 + .010) for e in k]
            g += [(q_ - m - d * e) * .84 + m + d * e for q_, e in zip(g[::-1], k[::-1])]
            P, T = out(*tri(g, cap=False))
            main += [gem((P, T), col, 1.05)]
        main += [gem(tube([w + d * e + (np.cos(z) * x1 + np.sin(z) * x2) * r for z in np.linspace(0, 2 * np.pi, 26)], [.0115, .0115], n=26, m=9, exact=True), DARK, .8) for e, r in ((-.185, .087), (-.075, .098))]
    for s in (1, -1):
        main += pauldron(s, (.285, .005, .905), (.135, .125, .070), ARMOR, DARK, 3, .060, art=lambda pb, x, z: coil(pb, (x - .020 * np.sign(x), z + .024), .034, LINE, .0050, 1.8))
    # マント: 大きくひるがえる。うらは山吹
    cape = []
    z5, lo5 = [.965, .800, .500, .160], [1.95, 1.72, 1.55, 1.42]
    P, T = shell(z5, [.150, .275, .330, .440], lo5, [2 * np.pi - v for v in lo5], .024, .86, (0, .020), 60, 34)
    cb = bv(P, T)
    a = lambda p: np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .020) / .86))
    rad = lambda p: np.hypot(p[:, 0], (p[:, 1] - .020) / .86)
    at = lambda p: np.interp(p[:, 2], z5[::-1], [.440, .330, .275, .150])
    cape += paint(P, T, CAPE, [(lambda p: np.minimum((a(p) - np.interp(p[:, 2], z5[::-1], lo5[::-1])) * rad(p) - .034, p[:, 2] - .160 - .032), LINING)], 1.1, .13)
    cape += badge(cb, 0, .700, .110, BRASS, IVORY, ARMOR, BRASS, "hex") + band(cb, (0, .02), .300, .4, lambda q: .024 * np.cos(9 * q), .0062, LINING, 120, 1.75)

    def wind(p):
        k = np.clip((.86 - p[:, 2]) / .70, 0, 1) ** 1.4
        q = np.arctan2(p[:, 0], -p[:, 1])
        return p + np.c_[.110 * k * np.sign(p[:, 0]) * sm(.02, .25, np.abs(p[:, 0])) + .050 * k + .022 * k * np.sin(5 * q), .130 * k + .030 * k * np.cos(6 * q), .050 * k * np.sin(3 * q + .5)]
    main += warp(cape, wind)
    # らせんの槍
    lo_, hi_ = A([-.360, -.230, .110]), A([-.448, -.190, 1.110])
    d = nrm(hi_ - lo_)
    main.append(gem(tube([lo_, (lo_ + hi_) / 2, hi_], [.022, .021, .024], n=16, m=14), hexc("7c5236"), 1.0))
    main += [gem(tube([lo_ + d * k + [.027 * np.cos(v), .027 * np.sin(v), 0] for v in np.linspace(0, 2 * np.pi, 18)], [.007, .007], n=18, m=8, exact=True), DARK, .5) for k in (.02, .042, .064)]
    e = lo_
    main.append(gem(tube([e + d * .020, e + [-.066, 0, -.020], e + [-.070, 0, -.082], e + [0, 0, -.088], e + [.070, 0, -.082], e + [.066, 0, -.020], e + d * .020], [.015] * 7, n=36, m=10, exact=True), ARMOR, .9))
    # 穂先: 円すいに、太いらせん
    h, r = .480, .125
    t = np.linspace(0, 2 * np.pi, 60, endpoint=False)
    cone = lambda u: r * (1 - u) ** .86 + .004
    g = [np.c_[k * np.sin(t), -k * np.cos(t), np.full(60, z)] for k, z in [(.030, -.120), (.040, -.112), (.042, -.050), (.034, -.040), (.090, -.020), (r, -.012), (r + .008, .004)] + [(cone(u), .012 + h * u) for u in np.linspace(0, 1, 26)]]
    P, T = out(*tri(g))
    drill = paint(P, T, hexc("8f5a44"), [(lambda p: p[:, 2] + .032, DARK)], 1.1, .20)
    w = np.linspace(0, 1, 150)
    q = 2 * np.pi * 5.2 * w
    k = np.array([cone(u * .985) for u in w])
    drill.append(gem(tube(np.c_[(k + .004) * np.sin(q), -(k + .004) * np.cos(q), .020 + h * .985 * w], [.0215, .0190, .0150, .0060], n=150, m=10, exact=True, flat=1.0), BRASS, .95))
    drill += [gem(orb((.043 * np.sin(z), -.043 * np.cos(z), -.080), (.011, .011, .011), 7, 10), BRASS, .4) for z in np.arange(6) * np.pi / 3]
    main += [(A(q_[0]) + hi_ + d * .075, *q_[1:]) for q_ in turn(drill, A([0, 0, 0]), 1, -.087)]
    body = len(main)
    # 頭
    c = A([0, 0, 1.130])
    S = [orb(c, (.200, .185, .180), 24, 34), orb(c + [0, -.030, -.062], (.192, .175, .110), 20, 30)]
    for s in (1, -1):
        S += limb([c + [.140 * s, -.040, -.060], c + [.218 * s, -.030, -.082]], [.054, .014], 12, 14) + limb([c + [.120 * s, -.040, -.098], c + [.176 * s, -.030, -.140]], [.050, .014], 12, 14)
        S += rabbit_ear(s, (.090, .030, 1.270), (.235, .045, 1.700), .072, .026, .44, .012)
    P, T = melt(S, .0072, 9, 8800, 22)
    b = bv(P, T)
    inner = lambda p: np.where((p[:, 1] < .038) & (p[:, 2] > 1.33), seg(mir(p), (.150, 0, 1.420), (.218, 0, 1.625), .036, .018) * 14, 1.)
    face = lambda p: np.where(p[:, 1] < -.02, np.minimum(((np.abs(p[:, 0]) - .085) / .150) ** 2 + ((p[:, 2] - 1.040) / .066) ** 2, (p[:, 0] / .040) ** 2 + ((p[:, 2] - 1.110) / .070) ** 2) - 1, 1.)
    main += paint(P, T, FUR, [(face, CREAM), (inner, PINK)], 1.1, .13)
    for s in (1, -1):
        k = lambda *q: [(x * s, z) for x, z in q]
        main += [brush(b, (.094 * s, 1.122), k((-.058, -.030), (-.018, .012), (.034, .034), (.084, .054)), [.004, .028, .030, .004], .003, hexc("b8552c"), 29), brush(b, (.138 * s, 1.052), k((-.020, .004), (.028, .010)), [.003, .003, .0015], .006, LINE, 12), brush(b, (.138 * s, 1.036), k((-.020, .000), (.028, -.003)), [.003, .003, .0015], .006, LINE, 12)]
    main += [decal(b, (.012, 1.046), A([(-.013, .000), (.013, .003), (.012, -.017), (.002, -.019), (0, -.013), (-.003, -.019), (-.012, -.018)]), .007, WHITE, rings=2)] + muzzle(b, 1.084, .054, hexc("c9604e"), .018)
    eye, shut = glare(b, .094, 1.122, .056, .045, .010, .50, hexc("d9822e"), hexc("ffe08a"))
    # かぶと: 鉢、三本のとさか、びょう打ちの帯と宝珠、左右に開くしころ
    th = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    g = [np.c_[(.232 * np.cos(q)) * np.sin(th), .012 - (.222 * np.cos(q)) * np.cos(th), np.full(72, 1.205 + .178 * np.sin(q))] for q in np.linspace(0, 1, 24) * np.pi / 2 * .985]
    g = [q * [.94, .94, 1] + [0, .0007, -.006] for q in g[:8][::-1]] + g
    P, T = out(*tri(g))
    main += paint(P, T, ARMOR, [], 1.1, .17)
    for x, hh, w in ((0, .150, .026), (.062, .105, .021), (-.062, .105, .021)):
        k0 = np.sqrt(1 - (x / .232) ** 2)
        v = np.linspace(.40, np.pi - .30, 26)
        base = np.c_[np.full(26, x), .012 - .222 * k0 * np.cos(v), 1.205 + .178 * k0 * np.sin(v)]
        l = hh * np.sin(np.linspace(0, np.pi, 26)) ** .8 * (1 - .25 * np.linspace(0, 1, 26))
        n0 = np.c_[0 * v, -np.cos(v) * .55, np.sin(v)]
        f = np.linspace(0, np.pi, 11)
        g = [np.vstack([[b0 + n_ * (L * .5 + .010) * (1 - np.cos(z)) / 1. * .5 * 2 + A([w * np.sin(z) * (1 - .55 * (1 - np.cos(z)) / 2), 0, 0]) for z in f], [b0 + n_ * (L * .5 + .010) * (1 - np.cos(z)) + A([-w * np.sin(z) * (1 - .55 * (1 - np.cos(z)) / 2), 0, 0]) for z in f[::-1][1:-1]]]) for b0, n_, L in zip(base, n0, l)]
        main.append(gem(tri(g), CLAY if x else BRASS, 1.0))
    P, T = shell([1.262, 1.222, 1.182], [.232, .243, .240], [0, 0], [2 * np.pi, 2 * np.pi], .034, .956, (0, .012), 60, 10)
    main += paint(P, T, DARK, [], 1.05)
    main += [gem(orb((.262 * np.sin(z), .012 - .262 * .956 * np.cos(z), 1.222), (.0125, .0125, .0125), 8, 12), BRASS, .6) for z in np.arange(1, 12) * np.pi / 6]
    t = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    gemx = lambda r1, r2, y: np.c_[r1 * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** 1.35, np.full(48, y), 1.232 + r2 * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** 1.35]
    main += [gem(out(*tri([gemx(.066, .078, -.225), gemx(.068, .080, -.250), gemx(.060, .072, -.266), gemx(.046, .056, -.268)])), BRASS, 1.0), gem(orb((0, -.262, 1.232), (.036, .020, .043), 14, 22), hexc("ff9a3e"), .7), gem(orb((-.011, -.280, 1.248), (.009, .004, .011), 7, 12), WHITE, 0)]
    for k in (2, 1, 0):
        zt = 1.205 - .062 * k
        P, T = shell([zt, zt - .045, zt - .092], [.246 + .022 * k, .262 + .024 * k, .284 + .026 * k], [.98] * 3, [2 * np.pi - .98] * 3, .022, .95, (0, .012), 60, 10)
        main += paint(P, T, ARMOR, [(lambda p, zt=zt: p[:, 2] - zt + .072, DARK)], 1.0, .15)
    for s in (1, -1):
        P, T = out(*tube([(.040 * s, -.262, 1.228), (.105 * s, -.292, 1.262), (.172 * s, -.290, 1.345), (.196 * s, -.270, 1.440), (.176 * s, -.252, 1.540)], [.026, .040, .036, .024, .003], n=34, m=18, flat=.42, out=(0, -1, 0)))
        main += [gem((P, T), hexc("ffcf4e"), 1.1, .24)]
    big = lambda q: [((A(v[0]) - [0, 0, .97]) * 1.13 + [0, 0, .955], *v[1:]) for v in q]
    main[body:], eye, shut = big(main[body:]), big(eye), big(shut)
    # うかぶ岩と、土けむり
    fl = []
    for i, (x, y, z, r) in enumerate(((.600, .05, .985, .064), (.520, 0, 1.340, .026), (.640, 0, .720, .022), (-.640, .05, .620, .058), (-.620, 0, .960, .022), (.480, .1, 1.560, .020), (-.690, 0, .430, .018))):
        fl += rock((x, y, z), r, hexc("9a6a48") if i % 2 else hexc("b07c54"), i + 5)
    dust = puff((-.500, .02, .120), .085, (hexc("f6e6c8"), hexc("c9a070")), -1) + puff((.560, .02, .110), .085, (hexc("f6e6c8"), hexc("c9a070")), 1) + puff((.610, .08, 1.200), .058, (hexc("f6e6c8"), hexc("c9a070")), 1)
    FINER[0] = False
    return {"haniusa3": main, "haniusa3@eye": eye, "haniusa3@shut": shut, "haniusa3@aura": dust, "haniusa3@float": fl}
