"""かざおり島に やってくる カウボーイたち。体と顔は主人公と同じ土台。つばの広い帽子、首の布、革のベスト、投げなわ、長ぐつ。
武器は持たせない（投げなわだけ）。形はすべてオリジナルで、胸の星の中は この里の鍵"""
import chara_parts as cp
from chara_girl import coat
from chara_master import face, locks
from chara_parts import *  # noqa: F401,F403

LEATHER, LEATHER2, BRASS, ROPE = hexc("8a4f2e"), hexc("5f3524"), hexc("f2b93c"), hexc("f0dcae")


def hat(col, band, z=1.372, k=1., tilt=-.10):
    """つばの 両わきが そりあがった帽子。てっぺんは まん中が へこむ"""
    t = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    R = lambda r, h: np.stack([r * 1.0 * np.sin(t), -r * 1.06 * np.cos(t), np.full(48, h)], 1) * [k, k, 1]
    curl = lambda r: .105 * (np.abs(np.sin(t)) ** 2.6) * ((r - .150) / .150) ** 1.5 - .018 * np.cos(t) ** 2 * ((r - .15) / .15)
    G = []
    for r, h in ((.140, -.004), (.170, -.004), (.215, -.004), (.262, -.004), (.300, -.003), (.308, .004), (.300, .012), (.262, .012), (.215, .012), (.170, .012), (.140, .014)):
        g = R(r, h)
        g[:, 2] += curl(max(r, .150)) * (r > .15)
        G.append(g)
    P = [part(G, "head", col, 1.1)]
    G = []
    for r, h in ((.163, .000), (.165, .020), (.161, .060), (.152, .105), (.142, .140), (.126, .162), (.100, .172), (.060, .176), (.010, .176)):
        g = R(r, h)
        y = g[:, 1] / .17
        g[:, 2] += (h > .10) * ((h - .10) / .076) * (.016 * np.abs(g[:, 0]) / .1 - .040 * np.exp(-(g[:, 0] / .040) ** 2) + .020 * (y < 0) * 0)
        g[:, 0] *= 1 - .22 * (h / .176) ** 3 * (g[:, 1] < 0)                       # 前を つまんだ形
        G.append(g)
    P.append(part(G, "head", col, 1.1))
    P.append(part([R(r, h) for r, h in ((.160, .012), (.172, .014), (.171, .044), (.158, .046))], "head", band, .9))
    a, c = tilt, np.cos(tilt)
    M = A([[1, 0, 0], [0, c, -np.sin(a)], [0, np.sin(a), c]])
    for p in P:
        p["P"] = p["P"] @ M.T + [0, .012, z]
    return P


def star(c, r, tag, col, n=(0, -1, 0)):
    """保安官の星。先に 小さな玉"""
    n = nrm(A(n, float))
    s = nrm(np.cross(n, [0, 0, 1]))
    u = np.cross(s, n)
    c = A(c, float)
    P = []
    Q = [(r * (1 if i % 2 == 0 else .46) * np.sin(i * np.pi / 5), r * (1 if i % 2 == 0 else .46) * np.cos(i * np.pi / 5)) for i in range(10)]
    P.append(part([[c + n * d + q * k * s + w * k * u for q, w in Q] for d, k in ((-.004, .9), (.002, 1), (.008, .9), (.012, .35))], tag, col, .8))
    for i in range(5):
        t = i * 2 * np.pi / 5
        P.append(ball(c + n * .004 + r * (np.sin(t) * s + np.cos(t) * u), r * .15, tag, col, .5, 6, 8))
    return P


def coil(c, R, tag="belt"):
    """腰に さげた 投げなわの輪"""
    P = []
    for i, (r, d) in enumerate(((R, 0), (R * .93, .014), (R * 1.03, -.012))):
        t = np.linspace(0, 2 * np.pi, 37)
        P.append(part(sweep(A(c) + np.stack([d + .010 * np.sin(2 * t + i), r * np.cos(t), r * 1.12 * np.sin(t)], 1), [1, 0, 0], .0095, .0095, 8), tag, ROPE, .8, cap=False))
    P.append(ball(A(c) + [0, 0, R * 1.10], (.022, .022, .018), tag, LEATHER2, .7, 8, 10))
    return P


def wear(c):
    o = c["wear"]
    shirt, vest, rim, pants, ban = (hexc(q) for q in o["cols"])
    P = [torso(shirt, .742, .97, 1.02)]
    if not o.get("poncho"):
        P += coat([.765, .771, .81, .875, .940, .995, 1.020, 1.034], [.112, .120, .118, .116, .120, .110, .090, .072], [.090, .098, .096, .094, .094, .086, .073, .059], vest, rim, gap=3)
        for s in (1, -1):                                                            # 胸ポケット
            P.append(part([[(.062 * s + .020 * k * np.sign(np.cos(a)) * abs(np.cos(a)) ** .4, -.088 + .010 * abs(s) - d, .880 + .018 * k * np.sign(np.sin(a)) * abs(np.sin(a)) ** .4) for a in np.linspace(0, 2 * np.pi, 20, endpoint=False)] for d, k in ((0, .95), (.007, 1), (.011, .9), (.012, .2))], "chest", shirt * .93, .7))
    else:                                                                            # 風よけの ポンチョ
        zs = A([.560, .566, .64, .74, .84, .93, .99, 1.022, 1.046])
        col = bands((.606, rim), (.640, vest), (.662, hexc(o["poncho"])), (.720, vest), (.738, rim), (2, vest))
        v = np.linspace(0, 1, 44)
        up = lambda q: np.interp(v, np.linspace(0, 1, 9), q)
        rx, ry = up([.214, .224, .206, .186, .166, .146, .118, .094, .072]), up([.172, .180, .168, .152, .136, .118, .096, .076, .058])
        g = rings_z(up(zs), rx, ry, ry, 40, cy=.010, p=2.1)
        t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
        q = A(g)
        for i in range(len(q)):
            q[i, :, 2] += .045 * np.cos(2 * t) * (1 - v[i]) ** 2
        Z = up(zs)

        def dye(p):                                                                  # そりの分を もどして、しまを まっすぐ 布にそわせる
            h = p[:, 2].copy()
            for _ in range(4):
                h = p[:, 2] - .045 * np.cos(2 * np.arctan2(p[:, 1] - .010, p[:, 0])) * (1 - np.interp(h, Z, v)) ** 2
            return col(np.c_[p[:, :2], h])
        P.append(part(q, "chest", dye, 1.1, cap=False))
    k = np.linspace(0, 1, 9)                                                         # 首の布: 前に 三角
    P.append(ring(1.046, .076, .068, .048, .026, "chest", ban, 30))
    P.append(part([[(x * (1 - v) * .082, -.072 - .030 * np.sin(v * np.pi * .7) - d, 1.050 - .125 * v) for x in np.linspace(-1, 1, 9)] + [(x * (1 - v) * .082, -.066 - .030 * np.sin(v * np.pi * .7), 1.050 - .125 * v) for x in np.linspace(1, -1, 9)] for v, d in zip(np.linspace(0, .97, 9), [.010] * 9)], "chest", ban, 1.))
    for s in (1, -1):
        P.append(part(sweep(path([(.016 * s, .078, 1.046), (.040 * s, .112, 1.030), (.058 * s, .130, .985)], 8), [0, 1, 0], .018, .007, 8), "chest", ban, .8))
    # 太い革ベルトと、大きな留め金
    P += [ring(.752, .104, .084, .036, .016, "belt", LEATHER, 30), part([[(.036 * m * np.sign(np.cos(a)) * abs(np.cos(a)) ** .5, -.092 - d, .770 + .026 * m * np.sign(np.sin(a)) * abs(np.sin(a)) ** .5) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False)] for d, m in ((0, .9), (.008, 1), (.016, .88), (.019, .3))], "belt", BRASS, .8)]
    P += coil((-.128, .006, .665), .076)
    for s in (1, -1):
        P += [*sleeve(s, shirt, o.get("sleeve", .340), .054, .056, rim), arm(s, c["skin"], .30)]
        if o.get("glove", 1):
            P += bracer(s, LEATHER, BRASS)
        z = A([.190, .30, .42, .55, .66, .735])                                      # ジーンズ
        P.append(part(axis_loft([.064 * s, .004, 0], [0, 0, 1], [1, 0, 0], z, A([.048, .050, .054, .061, .066, .058]), A([.050, .053, .057, .064, .070, .061]), 20), f"leg{s}", pants))
        if o.get("chaps"):                                                           # 革の前あてと ふさ
            zz = np.linspace(.215, .700, 9)
            q = []
            for h in zz:
                r = np.interp(h, [.19, .42, .735], [.064, .068, .074])
                a = np.linspace(-1.9, 1.5, 15) if s > 0 else np.linspace(-1.5, 1.9, 15)
                q.append([(.064 * s + r * np.sin(v), .004 - r * np.cos(v), h) for v in a] + [(.064 * s + (r - .012) * np.sin(v), .004 - (r - .012) * np.cos(v), h) for v in a[::-1]])
            P.append(part(q, f"leg{s}", hexc(o["chaps"]), 1.))
            for i in range(8):
                h = .25 + i * .052
                P.append(part(sweep(path([(.134 * s, .0, h + .02), (.160 * s, .006, h + .006), (.172 * s, .010, h - .022)], 6), [0, -1, 0], .0085, .004, 6), f"leg{s}", rim, .6))
        P += boot(s, hexc(o["boot"]), rim, LEATHER2, .270)
        P += star((.064 * s, .082, .070), .026, f"leg{s}", BRASS, (0, 1, 0))         # 拍車は 小さな星
    if o.get("badge"):
        P += star((.064, -.103, .945), .034, "chest", BRASS, (.25, -1, .1))
    P += hat(hexc(o["hat"]), hexc(o["hatband"]), tilt=o.get("tilt", -.08))
    if o.get("feather"):
        q = [A([.150, .06, 1.395]), A([.205, .10, 1.480]), A([.215, .15, 1.585])]
        r = A([.006, .022, .026, .022, .004])
        P.append(part(sweep(path(q, 14), [1, 0, 0], .004 + .022 * np.sin(np.linspace(.1, np.pi, 14)) ** .7, .006, 8), "head", hexc(o["feather"]), .9))
    if c.get("long"):
        P += locks(c["hair_col"], c["long"])
    if o.get("braid"):                                                               # 前へ たらした 二つの三つ編み
        for s in (1, -1):
            for i in range(8):
                v = i / 7
                P.append(ball((s * (.138 + .020 * np.sin(v * 3)), -.020 - .060 * v, 1.215 - .285 * v), (.034 - .010 * v, .030 - .008 * v, .030), "head" if v < .3 else "chest", c["hair_col"], .9, 8, 12))
            P.append(ball((s * .140, -.082, .925), (.028, .026, .016), "chest", ban, .8, 8, 12))
            P.append(ball((s * .140, -.086, .888), (.020, .018, .032), "chest", c["hair_col"], .8, 8, 12))
    return P


H = cp.HAIR
# 帽子の下から のぞく髪。上には ふくらまない
side_ = [((-70, 40), (-82, -20, 1.16), .044), ((70, 40), (82, -20, 1.16), .044), ((-100, 24), (-108, -26, 1.20), .056), ((100, 24), (108, -26, 1.20), .056)]
H["w_short"] = dict(front=44, t=[((-28, 56), (-52, 10, 1.16), .046), ((-6, 58), (-22, 12, 1.19), .050), ((18, 58), (20, 14, 1.19), .048), ((40, 54), (52, 12, 1.15), .044), *side_, ((180, 30), (180, -28, 1.28), .076), ((-140, 26), (-142, -28, 1.26), .068), ((140, 26), (142, -28, 1.26), .068)])
H["w_girl"] = dict(front=44, t=[((-34, 56), (-60, 4, 1.16), .050), ((-12, 58), (-34, 8, 1.19), .052), ((12, 58), (16, 12, 1.19), .050), ((36, 54), (54, 4, 1.16), .050), *side_, ((180, 30), (180, -34, 1.24), .074), ((-140, 26), (-136, -32, 1.24), .068), ((140, 26), (136, -32, 1.24), .068)])
H["w_wave"] = dict(front=40, t=[((-40, 54), (-58, -6, 1.17), .052), ((-16, 56), (-40, 0, 1.22), .056), ((10, 56), (-6, 4, 1.22), .052), ((34, 54), (50, 4, 1.17), .048), *side_, ((180, 30), (180, -46, 1.42), .080), ((-136, 26), (-142, -44, 1.38), .072), ((136, 26), (142, -44, 1.38), .072)])


def west(nm, hair, hc, f, scale, **w):
    top = {k: w.pop(k) for k in ("long", "mustache") if k in w}
    cp.CAST[nm] = dict(outfit=wear, wear=w, hair=hair, hair_col=hexc(hc), skin=hexc(w.pop("skin", "ffd8b6")), cols=(None, None, None), face=f, head="girl" if f["art"] == "girl" else "boy", fine=True, scale=scale, **top)


# cols= シャツ・ベスト・ふち・ズボン・首の布
west("rio", "w_girl", "f0a63c", face("girl", (52, 150, 130), (16, 74, 74), (190, 255, 220), (170, 96, 34), lash_col=(70, 36, 26), skin_line=(204, 116, 84)), .97, skin="f6c090", cols=("fff3dc", "d8553c", "ffd98a", "3f62a8", "2fa8b0"), boot="a8582e", hat="e9b25c", hatband="d8553c", braid=True, chaps=None, feather="2fa8b0", tilt=-.13)
west("baron", "w_short", "5a3a30", face("boy", (150, 96, 44), (70, 36, 20), (255, 216, 130), (74, 44, 34), skin_line=(176, 94, 62)), 1.06, skin="dfa272", cols=("f4ead2", "3a5a80", "f2c65a", "4a4258", "d8432f"), boot="6e3c26", hat="8a5230", hatband="f2b93c", badge=True, chaps="a86a3c", tilt=-.06)
west("dusty", "w_wave", "c9c2d2", face("boy", (74, 128, 190), (26, 54, 104), (190, 234, 255), (132, 124, 146), skin_line=(182, 100, 70)), 1.01, skin="e2aa7c", cols=("5a4a5c", "b8503a", "f6dca0", "5c4a42", "f2b93c"), poncho="2f93a0", boot="5f3524", hat="4a3a48", hatband="c8a060", glove=1, tilt=.02)
