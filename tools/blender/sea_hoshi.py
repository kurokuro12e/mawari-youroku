"""ほしふり台: 雲の上の、天文台と 星の庭。python world_build.py public/models/sea_hoshi.glb sea_hoshi"""
import numpy as np

import world_build_ref as ref
from sea_kit import arch_door, key, lathe, porthole, rope, sheet, stones


def setup(ns):
    global C, limb, WALL, WALL2, ROOF, ROOF2, STONE, STONE2, STONE3, GOLD, GOLD2, WOOD, WOODD, MILK, VIO, TEAL, PINK, STAR, INK
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    WALL, WALL2, ROOF, ROOF2 = C("f2ecff"), C("cfc4f0"), C("3a44a8"), C("5a4ac8")
    STONE, STONE2, STONE3, GOLD, GOLD2 = C("8f8cc8"), C("7572b4"), C("aaa8dc"), C("f4bf3c"), C("d8922a")
    WOOD, WOODD, MILK, VIO, TEAL, PINK, STAR, INK = C("8a5a78"), C("4a3568"), C("fff6e4"), C("9a7af0"), C("58d0e8"), C("ff9ac8"), C("ffe27a"), C("221a3c")
    for f in (hs_house, hsl_house, hs_great, hsl_great, hs_gring, hs_scope, hs_lamp, hsl_lamp, hs_tree, hsl_tree, hs_crystal, hsl_crystal, hs_dial, hs_gate, hsl_gate, hs_bench, hs_star, hsl_star, hs_cave, hsl_cave, hs_float, hsl_float):
        ns["asset"](f)


def star(a, x, y, z, r, col, deg=(0, 0, 0), th=.2, line=.8, k=.48, n=5):
    """板の星。前は -y"""
    a.poly([(r * (1 if i % 2 == 0 else k) * np.sin(i * np.pi / n), r * (1 if i % 2 == 0 else k) * np.cos(i * np.pi / n)) for i in range(2 * n)], th, col, (x, y, z), deg, bevel=min(.05, r * .12), line=line)


def dome(a, r, h, z, col, gap=None, n=48, m=14, th=.16, line=1.):
    """まるい屋根。gap=(まん中の向き, 幅) で、さけ目をあける"""
    if gap:
        c, w = gap
        f = lambda u, v: (r * np.cos(c + w / 2 / max(.16, np.cos(v * 1.5)) * 1 + u * (2 * np.pi - w / max(.16, np.cos(v * 1.5)))) * np.cos(v * 1.45), r * np.sin(c + w / 2 / max(.16, np.cos(v * 1.5)) + u * (2 * np.pi - w / max(.16, np.cos(v * 1.5)))) * np.cos(v * 1.45), z + h * np.sin(v * 1.45))
        sheet(a, f, n, m, col, angle=60, th=th, line=line)
    else:
        lathe(a, [(r * np.cos(v), z + h * np.sin(v)) for v in np.linspace(0, 1.52, m)], col, n=n, angle=60, line=line)


def hs_house(a):
    """まるい屋根に 星をのせた家"""
    lathe(a, [(2.75, 0), (2.75, .5), (2.55, .62)], stones(STONE, STONE2, STONE3, .32, .8), n=40)
    lathe(a, [(2.35, .55), (2.42, 1.6), (2.36, 2.9)], lambda P: np.where(P[:, 2:3] < .95, WALL2, WALL), n=44)
    for i in range(8):
        t = i / 8 * 6.283 + .39
        a.box((.20, .26, 2.3), WOODD, (2.40 * np.sin(t), -2.40 * np.cos(t), 1.75), (0, 0, np.degrees(t)), bevel=.04, line=.7)
    lathe(a, [(2.95, 2.78), (3.0, 2.92), (2.88, 3.08)], GOLD, n=44)
    sec = lambda P: np.where(np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 8) > 0, ROOF, ROOF2)
    lathe(a, [(2.82 * np.cos(v) ** .85 + .02, 3.02 + 2.35 * np.sin(v)) for v in np.linspace(0, 1.5, 14)], sec, n=64, angle=60)
    lathe(a, [(.34, 5.25), (.30, 5.5), (.12, 5.62), (.10, 6.0)], GOLD, n=20)
    star(a, 0, 0, 6.45, .62, STAR, th=.24, line=1.)
    arch_door(a, 0, -2.42, .55, 1.25, 1.95, C("e0587a"), WOODD, GOLD)
    for s in (-1, 1):
        t = s * .92
        porthole(a, 2.46 * np.sin(t), -2.46 * np.cos(t), 1.95, .48, GOLD, np.degrees(t))
    a.box((1.7, .9, .24), STONE3, (0, -2.95, .12), bevel=.07)
    for x, c in ((-1.5, PINK), (1.5, TEAL)):                                     # 玄関の 星の花
        a.cyl(.30, .24, .42, C("c86a5a"), (x, -2.85, 0), n=14, bevel=.04, line=.8)
        for i in range(5):
            t = i * 1.257
            star(a, x + .20 * np.cos(t), -2.85 + .20 * np.sin(t), .62 + .1 * (i % 2), .17, c if i % 2 else STAR, (0, 0, 20 * i), .07, .6)


def hsl_house(a):
    for s in (-1, 1):
        t = s * .92
        a.cyl(.47, .47, .08, C("ffdc8a"), (2.42 * np.sin(t), -2.42 * np.cos(t), 1.95), (90, 0, np.degrees(t)), n=20, line=0)


def hs_great(a):
    """天文台。われた まる屋根から、大きな望遠鏡が 空をむく"""
    for i, r in enumerate((7.6, 6.9, 6.2)):
        lathe(a, [(r, i * .45), (r, i * .45 + .36), (r - .12, i * .45 + .45)], lambda P, z=i * .45 + .34: np.where(P[:, 2:3] > z, STONE3, stones(STONE, STONE2, STONE3, .3, 1.)(P)), n=56)
    lathe(a, [(5.3, 1.3), (5.15, 1.9), (5.0, 4.2), (5.05, 6.6)], lambda P: np.where(P[:, 2:3] < 2.1, WALL2, np.where(np.abs(P[:, 2:3] - 4.35) < .22, ROOF2, WALL)), n=64)
    for i in range(12):
        t = (i + .5) / 12 * 6.283
        limb(a, [(5.35 * np.sin(t), -5.35 * np.cos(t), 1.3), (5.25 * np.sin(t), -5.25 * np.cos(t), 4.0), (5.30 * np.sin(t), -5.30 * np.cos(t), 6.6)], .24, .22, MILK, n=8, m=12, line=.9)
        a.cyl(.36, .32, .34, GOLD, (5.35 * np.sin(t), -5.35 * np.cos(t), 1.3), n=14, bevel=.05, line=.7)
        star(a, 5.52 * np.sin(t), -5.52 * np.cos(t), 6.05, .42, STAR, (0, 0, np.degrees(t)), .14, .7)
    lathe(a, [(5.55, 6.5), (5.75, 6.7), (5.75, 7.0), (5.5, 7.15)], GOLD, n=64)
    rib = lambda P: np.where(np.abs(np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 9)) < .10, GOLD, np.where(P[:, 2:3] < 9.6, ROOF, ROOF2))
    dome(a, 5.35, 4.9, 7.0, rib, (-np.pi / 2, .62), 72, 18, .24)
    for s in (-1, 1):                                                          # さけ目の 金のふち
        v = np.linspace(0, 1.42, 12)
        limb(a, [(s * (1.72 - .25 * q), -np.sqrt(max(.05, (5.42 * np.cos(q)) ** 2 - 1.6 ** 2)) if 5.42 * np.cos(q) > 1.75 else -.35, 7.0 + 4.95 * np.sin(q)) for q in v], .17, .15, GOLD, n=26, m=10, line=.8)
    o, d = np.array([0, -.6, 7.9]), np.array([0, -.66, .75])                     # 望遠鏡
    for u0, u1, r, col in ((-1.0, 2.6, .78, C("8a3a5c")), (2.4, 5.4, 1.0, C("8a3a5c")), (5.2, 7.7, 1.25, C("8a3a5c"))):
        limb(a, [tuple(o + d * (u0 + (u1 - u0) * t)) for t in (0, .5, 1)], r, r, col, n=8, m=28)
    for u, r in ((-.9, .95), (2.5, 1.12), (5.3, 1.37), (7.6, 1.45)):
        limb(a, [tuple(o + d * (u - .18)), tuple(o + d * (u + .18))], r, r, GOLD, n=4, m=28, line=.9)
    for s in (-1, 1):
        a.cyl(.5, .5, .5, GOLD, (s * 1.1, -2.2, 9.2), (0, 90, 0), n=18, bevel=.05)
    for i in range(4):
        a.box((3.6 - i * .2, 1.0, .30), STONE3, (0, -7.9 + i * .62, .15 + i * .34), bevel=.06)
    arch_door(a, 0, -5.12, 1.3, 1.9, 3.0, ROOF, GOLD, STAR)
    for s in (-1, 1):
        t = s * .62
        porthole(a, 5.18 * np.sin(t), -5.18 * np.cos(t), 3.1, .72, GOLD, np.degrees(t))
    key(a, 0, -5.45, 5.35, 1.0)
    for s in (-1, 1):                                                          # わきの 小さな塔
        lathe(a, [(1.5, 0), (1.5, .8), (1.25, 1.0), (1.15, 4.6), (1.45, 4.8), (1.45, 5.1)], lambda P: np.where(P[:, 2:3] > 4.55, GOLD, np.where(P[:, 2:3] < .9, STONE2, WALL)), (s * 6.6, -1.2, 0), n=28)
        lathe(a, [(1.35, 5.05), (1.25, 5.7), (.85, 6.5), (.35, 7.2), (.06, 7.9)], ROOF2, (s * 6.6, -1.2, 0), n=28)
        star(a, s * 6.6, -1.2, 8.25, .45, STAR, th=.18)


def hsl_great(a):
    for s in (-1, 1):
        t = s * .62
        a.cyl(.70, .70, .10, C("ffdc8a"), (5.10 * np.sin(t), -5.10 * np.cos(t), 3.1), (90, 0, np.degrees(t)), n=24, line=0)
        a.box((.5, .1, .9), C("ffdc8a"), (s * 6.6, -2.42, 2.9), line=0)
    e = np.array([0, -.6, 7.9]) + np.array([0, -.66, .75]) * 7.82
    a.cyl(1.2, 1.2, .06, C("b8f4ff"), tuple(e), (41.3, 0, 0), n=32, line=0)
    a.cyl(4.6, 4.6, .1, C("7a6ae0"), (0, 0, 7.1), n=40, line=0)


def hs_gring(a):
    """天文台の まわりを まわる、大きな星の輪（中心が原点。たて軸でまわる）"""
    a.tube(8.6, .20, GOLD, (0, 0, 0), n=96, m=12)
    a.tube(8.1, .08, GOLD2, (0, 0, 0), n=96, m=8, line=.6)
    for i in range(12):
        t = i / 12 * 6.283
        c = (STAR, TEAL, PINK, VIO)[i % 4]
        star(a, 8.6 * np.sin(t), -8.6 * np.cos(t), .02, .85 if i % 3 == 0 else .5, STAR if i % 3 == 0 else c, (0, 0, np.degrees(t)), .22)


def hs_scope(a):
    """庭の 小さな望遠鏡"""
    for i in range(3):
        t = i * 2.094 + .5
        limb(a, [(.62 * np.cos(t), .62 * np.sin(t), 0), (.06 * np.cos(t), .06 * np.sin(t), 1.25)], .06, .05, WOODD, n=5, m=8, line=.7)
    a.blob(.16, GOLD, (0, 0, 1.3), bump=0, sub=2, line=.8)
    o, d = np.array([0, .5, 1.1]), np.array([0, -.80, .60])
    limb(a, [tuple(o), tuple(o + d * .9)], .13, .13, C("8a3a5c"), n=4, m=16)
    limb(a, [tuple(o + d * .85), tuple(o + d * 1.65)], .19, .19, C("8a3a5c"), n=4, m=18)
    for u, r in ((0, .16), (.88, .22), (1.63, .25)):
        limb(a, [tuple(o + d * (u - .05)), tuple(o + d * (u + .05))], r, r, GOLD, n=3, m=18, line=.8)


def hs_lamp(a):
    """星をともす 街灯"""
    lathe(a, [(.36, 0), (.36, .18), (.20, .30), (.10, .42)], STONE2, n=18)
    limb(a, [(0, 0, .3), (0, 0, 1.6), (.06, 0, 2.3), (.34, 0, 2.72), (.66, 0, 2.62), (.72, 0, 2.38)], .075, .055, GOLD, n=22, m=10, line=.9)
    rope(a, (.72, 0, 2.4), (.72, 0, 2.2), .02, GOLD)


def hsl_lamp(a):
    star(a, .72, 0, 1.92, .36, C("ffe48a"), th=.22, line=0)


def hs_tree(a):
    """ぎん色の木。まるい葉の雲に、星の実がなる"""
    limb(a, [(0, 0, 0), (.12, 0, .8), (-.06, .05, 1.6), (.05, 0, 2.3)], .26, .15, C("b8a8d8"), n=12, m=14)
    for p in (((-.02, 0, 1.3), (-.5, .1, 1.9), (-.75, .1, 2.35)), ((.04, 0, 1.5), (.5, -.1, 2.0), (.8, -.1, 2.4))):
        limb(a, list(p), .11, .07, C("b8a8d8"), n=8, m=10, line=.8)
    A1, A2, A3 = C("6a7ae8"), C("8a9cf6"), C("5060c8")
    for i, (x, y, z, r) in enumerate(((0, 0, 3.1, 1.05), (-.85, .1, 2.65, .78), (.88, -.05, 2.7, .80), (.10, -.62, 2.6, .74), (-.05, .66, 2.7, .76), (.45, .2, 3.7, .62), (-.42, -.1, 3.65, .60))):
        a.blob(r, lambda P, z=z, r=r: np.where(P[:, 2:3] > z + r * .35, A2, np.where(P[:, 2:3] < z - r * .35, A3, A1)), (x, y, z), (1, 1, .86), .05, 3, i, line=1.)
    for i in range(7):
        t = i * 2.4
        rope(a, (1.15 * np.cos(t), 1.05 * np.sin(t), 2.35 + .25 * (i % 2)), (1.15 * np.cos(t), 1.05 * np.sin(t), 1.95 + .2 * (i % 2)), .015, GOLD, line=.3)


def hsl_tree(a):
    for i in range(7):
        t = i * 2.4
        star(a, 1.15 * np.cos(t), 1.05 * np.sin(t), 1.82 + .2 * (i % 2), .20, C("ffe48a"), (0, 0, 40 * i), .12, 0)


def _cry(a, k, line):
    g = np.random.default_rng(12)
    col = (C("8a6af0"), C("58c8f0"), C("b89aff"), C("ff9ad0"))
    for i, (x, y, h, r) in enumerate(((0, 0, 3.3, .50), (.66, .1, 2.2, .38), (-.62, .15, 2.5, .40), (.25, -.58, 1.6, .33), (-.40, -.52, 1.3, .30), (.28, .62, 1.9, .34), (1.1, -.25, 1.0, .25), (-1.05, -.2, 1.1, .25))):
        rot = (-y * 17 + g.uniform(-3, 3), x * 17 + g.uniform(-3, 3), 0)
        d = np.array([np.sin(np.radians(rot[1])), -np.sin(np.radians(rot[0])), 1.]) * h
        z = h * np.cos(np.radians(max(abs(rot[0]), abs(rot[1])))) - .31
        if k == 0:
            a.cyl(r, r * .80, h, col[i % 4], (x, y, -.3), rot, n=6, bevel=.03, line=line)
        else:
            a.cyl(r * .80, .02, r * 1.7, C("e8f8ff"), (x + d[0], y + d[1], z), rot, n=6, line=0)


def hs_crystal(a):
    """地にささった 星のかけら"""
    _cry(a, 0, 1.)


def hsl_crystal(a):
    _cry(a, 1, 0)


def hs_dial(a):
    """星の暦。三つの輪が まじわる 天球儀"""
    lathe(a, [(1.5, 0), (1.5, .3), (1.25, .42), (.5, .6), (.36, 1.2), (.50, 1.5), (.3, 1.6)], stones(STONE, STONE2, STONE3, .2, .6), n=32)
    for r, e, c in ((1.45, (90, 0, 0), GOLD), (1.38, (90, 0, 90), GOLD), (1.5, (23, 0, 20), GOLD2), (1.32, (62, 30, 0), C("58d0e8"))):
        a.tube(r, .075, c, (0, 0, 3.0), e, n=44, m=8, line=.8)
    a.blob(.44, C("6a5ad8"), (0, 0, 3.0), bump=0, sub=3)
    limb(a, [(0, 0, 1.5), (0, 0, 4.65)], .045, .045, GOLD, n=4, m=8, line=.6)
    star(a, 0, 0, 4.9, .34, STAR, th=.14)
    for i in range(6):
        t = i * 1.047 + .3
        a.blob(.12, (STAR, TEAL, PINK)[i % 3], (1.45 * np.cos(t), 0, 3.0 + 1.45 * np.sin(t)), bump=0, sub=2, line=.6)


def hs_gate(a):
    """三日月の門"""
    t = np.linspace(-.30, np.pi + .05, 22)
    for s in (-1, 1):
        lathe(a, [(.80, 0), (.80, .5), (.58, .7), (.52, 1.1)], stones(STONE, STONE2, STONE3, .25, .5), (s * 3.1, 0, 0), n=22)
    limb(a, [(3.1, 0, .8), (3.15, 0, 2.2)] + [(3.15 * np.cos(q), 0, 2.6 + 2.9 * np.sin(q)) for q in np.linspace(.1, np.pi - .1, 20)] + [(-3.15, 0, 2.2), (-3.1, 0, .8)], .34, .34, GOLD, n=60, m=16)
    q = np.linspace(.35, 2 * np.pi - .35, 11) + .55                              # 上にのる 三日月
    for i in range(10):
        w = lambda u: .07 + .36 * np.sin(np.pi * np.clip(u, 0, 1)) ** .8
        v = np.linspace(q[i], q[i + 1], 4)
        limb(a, [((1.25 - .20 * np.sin((c - q[0]) / (q[-1] - q[0]) * np.pi)) * np.cos(c), 0, 7.0 + (1.25 - .20 * np.sin((c - q[0]) / (q[-1] - q[0]) * np.pi)) * np.sin(c)) for c in v], w(i / 10), w((i + 1) / 10), STAR, n=6, m=16, line=1.)
    star(a, .62, 0, 7.35, .42, GOLD, th=.2)
    for x, l in ((-1.9, 1.0), (-1.0, 1.5), (0, 1.1), (1.0, 1.6), (1.9, .9)):
        z = 2.6 + 2.9 * np.sin(np.arccos(x / 3.15)) - .3
        rope(a, (x, 0, z), (x, 0, z - l), .022, GOLD, line=.4)


def hsl_gate(a):
    for x, l, r in ((-1.9, 1.0, .26), (-1.0, 1.5, .32), (0, 1.1, .38), (1.0, 1.6, .30), (1.9, .9, .26)):
        z = 2.6 + 2.9 * np.sin(np.arccos(x / 3.15)) - .3
        star(a, x, 0, z - l - .28, r, C("ffe48a"), (0, 0, 10 * x), .14, 0)


def hs_bench(a):
    """星をながめる 長いす"""
    for s in (-1, 1):
        limb(a, [(s * .85, -.3, 0), (s * .85, -.25, .48), (s * .85, .3, .48), (s * .85, .55, 1.25)], .07, .06, GOLD, n=14, m=8, line=.8)
        limb(a, [(s * .85, .3, .48), (s * .85, .38, 0)], .06, .06, GOLD, n=4, m=8, line=.7)
    for i in range(3):
        a.box((2.0, .22, .08), WOOD, (0, -.24 + i * .25, .54), bevel=.025, line=.8)
    for i in range(2):
        a.box((2.0, .07, .24), WOOD, (0, .42 + i * .11, .82 + i * .31), (-18, 0, 0), bevel=.025, line=.8)


def hs_star(a):
    """落ちてきた 大きな星の まわりの、くぼみの石"""
    for i in range(9):
        t = i / 9 * 6.283
        r = 1.15 + .12 * np.sin(i * 2.1)
        a.blob(.34 + .08 * np.sin(i * 3.3), (STONE, STONE2, STONE3)[i % 3], (r * np.cos(t), r * np.sin(t), .08), (1.1, 1, .7), .08, 2, i, line=.8)


def hsl_star(a):
    star(a, 0, 0, .72, .82, C("ffe27a"), (-14, 0, 12), .40, 0)


# ---- 台の外まわり。星の迷い路の入り口と、うかぶ岩
def hs_cave(a):
    """大きな星の わくの門。まん中が 星空に つづいている"""
    lathe(a, [(4.2, -.3), (4.2, .25), (3.9, .4), (3.7, .42)], stones(STONE, STONE2, STONE3, .3, .9), n=44)
    for i in range(10):                                                        # 星の ふち
        t, u = i * np.pi / 5, (i + 1) * np.pi / 5
        r, q = (2.9, 1.55)[i % 2], (1.55, 2.9)[i % 2]
        limb(a, [(r * np.sin(t), 0, 3.25 + r * np.cos(t)), (.5 * (r * np.sin(t) + q * np.sin(u)), 0, 3.25 + .5 * (r * np.cos(t) + q * np.cos(u))), (q * np.sin(u), 0, 3.25 + q * np.cos(u))], .30, .30, (GOLD, GOLD2)[i % 2], n=10, m=12)
        a.blob(.40, GOLD if i % 2 == 0 else STAR, (r * np.sin(t), 0, 3.25 + r * np.cos(t)), bump=0, sub=3, line=.9)
    for s in (-1, 1):
        lathe(a, [(.85, .3), (.85, .7), (.62, .9), (.50, 2.0), (.62, 2.2)], stones(STONE, STONE2, STONE3, .4, .7), (s * 2.0, .1, 0), n=22)
        lathe(a, [(.34, .4), (.30, 1.5), (.42, 1.7), (.05, 2.5)], VIO, (s * 3.3, -1.2, 0), n=6)
    for i in range(3):
        a.box((3.0 - .3 * i, .5, .16), (STONE3, STONE)[i % 2], (0, -3.0 + .5 * i, .30 + .07 * i), bevel=.05, line=.6)


def hsl_cave(a):
    for k, c, y in ((1., "3a2f9a", .04), (.78, "5a4ac8", .0), (.52, "9a8af0", -.04), (.26, "fff6c8", -.08)):
        star(a, 0, y, 3.25, 2.75 * k, C(c), th=.03, line=0, k=.53)


def _float(a, lit):
    if lit:
        for x, y, z, r in ((-.9, -.5, 1.55, .30), (1.2, .4, 1.5, .24)):
            star(a, x, y, z, r, STAR, (-10, 0, 14), .14, 0)
        return
    lathe(a, [(.15, -3.6), (.7, -2.7), (1.35, -1.7), (2.0, -.8), (2.5, -.15), (2.55, .15), (2.2, .42)], lambda P: np.where(P[:, 2:3] > .0, C("5a6ad8"), np.where(np.floor(P[:, 2:3] * 1.9 + np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 3) * .4) % 2 < 1, STONE, STONE2)), n=34, wob=.16, seed=6)
    a.blob(2.1, C("6a7ae8"), (0, 0, .3), (1, 1, .22), .05, 3, 3, top=C("7f92f4"))
    for x, y, h, r in ((.3, .6, 2.2, .34), (.85, .9, 1.4, .26), (-.3, .95, 1.5, .25)):
        a.cyl(r, r * .8, h, VIO, (x, y, .4), (-y * 6, x * 8, 0), n=6, bevel=.03)
        a.cyl(r * .8, .02, r * 1.5, C("c8b4ff"), (x + h * np.sin(np.radians(x * 8)), y + h * np.sin(np.radians(y * 6)), .4 + h * .99), (-y * 6, x * 8, 0), n=6, line=.7)
    for i, (x, y) in enumerate(((-.9, -.5), (1.2, .4))):
        a.blob(.22, STONE3, (x, y, .78), (1, 1, 1.5), .08, 2, i, line=.7)


def hs_float(a):
    _float(a, 0)


def hsl_float(a):
    _float(a, 1)
