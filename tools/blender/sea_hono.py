"""ほむら谷: 溶岩の湖に うかぶ、風鈴づくりの谷。python world_build.py public/models/sea_hono.glb sea_hono"""
import numpy as np

import world_build_ref as ref
from sea_kit import arch_door, glass, key, lathe, rope, sheet, stones


def setup(ns):
    global C, limb, WALL, WALL2, ROOF, ROOF2, WOOD, WOODD, STONE, STONE2, STONE3, GOLD, BRICK, BRICK2, BRICK3, CREAM, INK, LEAF, LEAF2, LEAF3, TRUNK, WATER, GL
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    WALL, WALL2, ROOF, ROOF2 = C("fff0d8"), C("ecd0a4"), C("b8402c"), C("d65a3a")
    WOOD, WOODD = C("9a5c3a"), C("5a3430")
    STONE, STONE2, STONE3, GOLD = C("6e6474"), C("584e60"), C("877c8c"), C("f2b93c")
    BRICK, BRICK2, BRICK3, CREAM, INK = C("c8694a"), C("b05238"), C("de8a62"), C("fff6e2"), C("2a1f34")
    LEAF, LEAF2, LEAF3, TRUNK, WATER = C("e8642c"), C("c8442a"), C("ffa83c"), C("4a3236"), C("58c8c8")
    GL = [C("ff8a7a"), C("7ad0f0"), C("ffd86a"), C("a8e08a"), C("c8a4f4")]
    for f in (hn_house, hnl_house, hn_bath, hn_kiln, hnl_kiln, hn_rack, hn_bell, hn_lamp, hnl_lamp, hn_tree, hn_spike, hn_bridge, hn_vent, hnl_vent, hn_gate, hn_crate, hn_horn, hn_mouth, hnl_mouth, hn_ruin, hn_torii, hn_home, hnl_home):
        ns["asset"](f)


def gable(a, w, d, z, h, x=0, y=0, deg=0, c1=None, c2=None):
    """そりのある 切妻の屋根。w,d=半分の幅と奥行き"""
    c1, c2 = (ROOF if c1 is None else c1), (ROOF2 if c2 is None else c2)
    k, s0 = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    def at(px, py, pz):
        return (x + px * k - py * s0, y + px * s0 + py * k, pz)
    for s in (-1, 1):
        sheet(a, lambda u, v: at((u - .5) * 2 * w, s * v * d, z + h * (1 - v) ** 1.45 + .22 * abs(2 * u - 1) ** 3), 28, 10, lambda P: np.where(np.floor(((P[:, 0:1] - x) * k + (P[:, 1:2] - y) * s0) * 2.6) % 2 < 1, c1, c2), angle=60, th=.16)
    p, q = at(-w * 1.02, 0, z + h + .30), at(w * 1.02, 0, z + h + .30)
    limb(a, [p, at(-w * .5, 0, z + h + .12), at(0, 0, z + h + .06), at(w * .5, 0, z + h + .12), q], .17, .17, WOODD, n=12, m=10)
    for e in (p, q):
        a.blob(.24, GOLD, e, bump=0, sub=2, line=.7)


def hn_house(a):
    """湯けむりの里の家。黒い石の土台に、朱の屋根"""
    a.box((6.3, 4.3, .8), lambda P: stones(STONE, STONE2, STONE3, .4, .7)(P), (0, 0, .3), bevel=.12)
    a.box((5.6, 3.7, 2.7), WALL, (0, 0, 1.95), bevel=.10)
    for x in (-2.75, -.95, .95, 2.75):
        a.box((.22, 3.86, 2.7), WOODD, (x, 0, 1.95), bevel=.04, line=.7)
    for z in (.85, 2.15, 3.2):
        a.box((5.74, 3.82, .17), WOODD, (0, 0, z), bevel=.04, line=.6)
    gable(a, 3.75, 2.95, 3.1, 2.0)
    for s in (-1, 1):                                                          # 妻のかべ
        a.poly([(-1.8, 0), (0, 1.45), (1.8, 0)], .16, WALL2, (s * 2.72, 0, 3.15), (0, 0, 90), bevel=.02, line=.5)
    arch_door(a, 0, -1.92, .7, 1.25, 2.0, C("3a6a7a"), WOODD, GOLD)
    for s in (-1, 1):
        a.box((1.3, .18, 1.0), WOODD, (s * 1.85, -1.88, 1.62), bevel=.05)
    a.box((1.8, .9, .3), STONE3, (0, -2.5, .15), bevel=.07)
    a.cyl(.36, .42, 1.9, BRICK, (1.9, .9, 4.0), n=18, bevel=.05)
    a.cyl(.50, .50, .22, BRICK2, (1.9, .9, 5.8), n=18, bevel=.05)
    for s in (-1, 1):                                                          # のれん
        for i in range(2):
            sheet(a, lambda u, v: ((s * .34) + (u - .5) * .58, -2.16 - .10 * np.sin(v * 2), 2.66 - v * .62), 4, 5, (ROOF2, CREAM)[(s > 0)], angle=70, th=.03, line=.6) if i == 0 else None


def hnl_house(a):
    for s in (-1, 1):
        for i in (-1, 0, 1):
            a.box((.34, .06, .84), C("ffd890"), (s * 1.85 + i * .40, -1.99, 1.62), line=0)


def hn_bath(a):
    """岩にかこまれた湯"""
    a.cyl(2.5, 2.5, .24, WATER, (0, 0, .10), n=40, line=0)
    a.cyl(2.0, 2.0, .05, C("8ae4dc"), (-.2, .1, .33), n=36, line=0)
    for i in range(15):
        t = i / 15 * 6.283
        r = .50 + .20 * np.sin(i * 2.7)
        a.blob(r, (STONE, STONE3, STONE2)[i % 3], (2.75 * np.cos(t), 2.75 * np.sin(t), .22), (1.1, 1, .85), .16, 3, i + 2, top=C("a89cac"))
    a.box((.16, .16, 2.9), WOODD, (-2.5, 1.9, 1.4), bevel=.03)
    a.box((.16, .16, 2.9), WOODD, (2.5, 1.9, 1.4), bevel=.03)
    gable(a, 3.1, 1.1, 2.75, .75, 0, 1.9)
    limb(a, [(-3.3, .2, .8), (-2.7, .1, .9), (-2.1, 0, .72)], .14, .14, C("8ab05a"), n=8, m=10)
    a.cyl(.34, .28, .42, WOOD, (1.3, -2.9, .34), n=16, bevel=.04)
    a.tube(.33, .03, GOLD, (1.3, -2.9, .62), n=16, m=6, line=.4)


def brick(P):
    k = np.floor(P[:, 2:3] / .44)
    t = np.arctan2(P[:, 1:2], P[:, 0:1]) * 7 + k * .5
    s = np.sin(np.floor(t) * 12.9898 + k * 78.233) * 43758.5
    s = s - np.floor(s)
    return np.where(s < .38, BRICK2, np.where(s < .8, BRICK, BRICK3))


def hn_kiln(a):
    """谷のおくの、風鈴の大窯。まるい れんがの窯に、高い えんとつ"""
    lathe(a, [(6.3, 0), (6.3, .7), (5.9, .9)], stones(STONE, STONE2, STONE3, .45, 1.1), n=56)
    lathe(a, [(5.4, .8), (5.6, 2.0), (5.5, 3.6), (4.9, 5.4), (3.8, 6.9), (2.4, 7.9), (1.7, 8.3)], brick, n=72, wob=.008)
    for r, z in ((5.68, 1.5), (5.50, 4.1), (4.1, 6.6)):
        a.tube(r, .17, STONE2, (0, 0, z), n=64, m=10)
    lathe(a, [(1.9, 8.1), (1.5, 9.2), (1.25, 12.2), (1.12, 15.2), (1.45, 15.5), (1.45, 16.1), (1.0, 16.15)], brick, n=40)
    for z in (9.6, 12.3):
        a.tube(1.47 if z < 10 else 1.30, .11, GOLD, (0, 0, z), n=36, m=8)
    t = np.linspace(0, np.pi, 15)                                              # 火の口
    for k, c, y, th in ((.62, STONE3, -5.35, 1.3), (.30, STONE2, -5.55, 1.2)):
        r = 1.6 + k
        a.poly([(-r, 0)] + [(-r * np.cos(q), 2.1 + r * np.sin(q)) for q in t] + [(r, 0)], th, c, (0, y, .7), bevel=.08)
    a.poly([(-1.5, 0)] + [(-1.5 * np.cos(q), 2.1 + 1.5 * np.sin(q)) for q in t] + [(1.5, 0)], .2, C("3a1414"), (0, -6.18, .72), line=0)
    for s in (-1, 1):                                                          # わきの小さな窯と ふいご
        lathe(a, [(2.1, 0), (2.2, 1.0), (1.9, 2.3), (1.1, 3.2), (.5, 3.5)], brick, (s * 6.1, -2.6, .2), n=40)
        a.tube(2.16, .10, STONE2, (s * 6.1, -2.6, 1.2), n=36, m=8)
        a.cyl(.34, .34, 1.9, BRICK2, (s * 6.1, -2.3, 3.4), n=18, bevel=.05)
        a.cyl(.48, .48, .2, STONE2, (s * 6.1, -2.3, 5.2), n=18, bevel=.05)
        a.cyl(.72, .72, .25, STONE2, (s * 6.1, -4.72, 1.35), (90, 0, 0), n=22, bevel=.05)
    for i in range(3):
        a.box((4.8 - i * .5, 1.0, .25), (STONE3, STONE, STONE3)[i], (0, -7.9 + i * .55, .12 + i * .25), bevel=.06)
    key(a, 0, -5.75, 5.7, 1.25)
    for i in range(12):                                                         # 窯をかざる、ガラスの玉
        q = np.pi * (1.5 + (i - 5.5) * .11)
        a.blob(.24, GL[i % 5], (5.62 * np.cos(q), 5.62 * np.sin(q), 4.62 + .1 * np.sin(i)), bump=0, sub=3, line=.6)


def hnl_kiln(a):
    t = np.linspace(0, np.pi, 15)
    a.poly([(-1.28, 0)] + [(-1.28 * np.cos(q), 1.75 + 1.28 * np.sin(q)) for q in t] + [(1.28, 0)], .1, C("ff8a2a"), (0, -6.32, .9), line=0)
    a.poly([(-.86, 0)] + [(-.86 * np.cos(q), 1.2 + .86 * np.sin(q)) for q in t] + [(.86, 0)], .1, C("ffd85a"), (0, -6.42, .9), line=0)
    for s in (-1, 1):
        a.cyl(.50, .50, .1, C("ffa83a"), (s * 6.1, -4.98, 1.35), (90, 0, 0), n=18, line=0)


def hn_rack(a):
    """風鈴の棚。風鈴は 別に つるす"""
    for s in (-1, 1):
        limb(a, [(s * 1.9, 0, 0), (s * 1.86, 0, 1.4), (s * 1.9, 0, 2.9)], .12, .10, WOODD, n=8, m=10)
        a.blob(.17, GOLD, (s * 1.9, 0, 3.0), bump=0, sub=2, line=.6)
        a.box((.5, .8, .18), STONE2, (s * 1.9, 0, .08), bevel=.05)
    for z in (1.55, 2.65):
        a.cyl(.075, .075, 4.1, WOOD, (-2.05, 0, z), (0, 90, 0), n=10, bevel=.02)
    gable(a, 2.35, .62, 2.9, .42)


def hn_bell(a):
    """ガラスの風鈴。上の ひもが原点"""
    a.cyl(.012, .012, .16, INK, (0, 0, -.16), n=6, line=0)
    def c(P):
        t = np.arctan2(P[:, 1:2], P[:, 0:1])
        return np.where(np.abs(P[:, 2:3] + .36 + .03 * np.sin(t * 5)) < .035, CREAM, C("8adcf0"))
    lathe(a, [(.03, -.14), (.13, -.17), (.20, -.26), (.215, -.36), (.18, -.45), (.165, -.46)], c, n=24, line=.8)
    a.cyl(.01, .01, .34, INK, (0, 0, -.74), n=6, line=0)
    a.box((.15, .02, .34), CREAM, (0, 0, -.90), bevel=.01, line=.6)
    a.box((.15, .024, .07), ROOF2, (0, 0, -.80), line=0)


def hn_lamp(a):
    """火のともる 石灯ろう"""
    lathe(a, [(.50, 0), (.50, .22), (.30, .34), (.20, .6), (.20, 1.15), (.42, 1.35), (.46, 1.5)], stones(STONE, STONE2, STONE3, .3, .4), n=20)
    for i in range(4):
        q = i * np.pi / 2 + .785
        a.box((.10, .10, .55), STONE2, (.32 * np.cos(q), .32 * np.sin(q), 1.75), (0, 0, 45), .02, line=.6)
    lathe(a, [(.72, 2.0), (.66, 2.12), (.30, 2.36), (.10, 2.52), (.12, 2.66), (.03, 2.76)], STONE3, n=24)


def hnl_lamp(a):
    lathe(a, [(.22, 1.5), (.27, 1.66), (.20, 1.86), (.06, 2.02)], lambda P: np.where(P[:, 2:3] < 1.72, C("ffe070"), C("ff9a3a")), n=14, line=0)


def hn_tree(a):
    """火の色の葉をつけた木"""
    limb(a, [(0, 0, 0), (.12, 0, .9), (-.12, .05, 1.8), (.1, 0, 2.7)], .30, .13, TRUNK, n=14, m=12)
    for p, q in (((-.05, 0, 1.5), (-.95, -.1, 2.4)), ((.0, 0, 1.8), (.95, .15, 2.6)), ((0, 0, 2.0), (.1, -.7, 2.8))):
        limb(a, [p, (np.array(p) + q) / 2 + (0, 0, -.08), q], .12, .06, TRUNK, n=6, m=8, line=.7)
    for i, (x, y, z, r) in enumerate(((0, .1, 3.4, 1.05), (-1.05, -.05, 2.75, .82), (1.05, .15, 2.95, .86), (.1, -.72, 3.0, .74), (-.45, .2, 4.05, .74), (.5, 0, 4.1, .66))):
        a.blob(r, LEAF if i % 2 else LEAF2, (x, y, z), (1.05, .98, .86), .20, 3, i + 3, top=LEAF3)


def hn_spike(a):
    """六角の 柱のような岩"""
    g = np.random.default_rng(4)
    for i, (x, y, h) in enumerate(((0, 0, 3.6), (.82, .12, 2.7), (-.80, .18, 2.9), (.38, -.70, 2.0), (-.44, -.68, 1.5), (.45, .74, 3.1), (-.40, .80, 2.2), (1.24, -.55, 1.2), (-1.25, -.45, 1.1), (1.62, .35, .8), (-1.6, .5, .9))):
        t = g.uniform(-3, 3, 2)
        a.cyl(.50, .46, h, (STONE, STONE2, STONE3)[i % 3], (x, y, -.3), (t[0], t[1], 0), n=6, bevel=.07)
        a.cyl(.40, .36, .07, C("a094a4"), (x + np.sin(np.radians(t[1])) * h, y - np.sin(np.radians(t[0])) * h, h - .32), (t[0], t[1], 0), n=6, line=0)


def hn_bridge(a):
    """溶岩の川をわたる石橋。y 方向 7m。上の面が z=0（まん中は すこし高い）"""
    def top(y):
        return .30 * np.cos(y / 3.6 * np.pi / 2)
    for i in range(9):
        y = -3.2 + i * .8
        a.box((3.0, .78, .42), (STONE3, STONE, STONE3)[i % 3], (0, y, top(y) - .21), (-np.degrees(.30 * np.pi / 7.2 * np.sin(y / 3.6 * np.pi / 2)), 0, 0), .05)
    for s in (-1, 1):
        limb(a, [(s * 1.55, y, top(y) + .62) for y in np.linspace(-3.4, 3.4, 7)], .11, .11, C("c8402c"), n=18, m=10)
        for y in (-3.3, -1.1, 1.1, 3.3):
            a.cyl(.13, .13, .82, C("c8402c"), (s * 1.55, y, top(y) - .1), n=12, bevel=.03)
            a.blob(.17, GOLD, (s * 1.55, y, top(y) + .82), bump=0, sub=2, line=.6)


def hn_vent(a):
    """湯けむりの ふき出す、小さな岩の山"""
    lathe(a, [(1.25, -.2), (1.05, .25), (.72, .62), (.46, .88), (.36, .92), (.28, .72)], lambda P: np.where(np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 5 + P[:, 2:3] * 4) > .2, STONE, np.where(P[:, 2:3] > .7, C("e8c060"), STONE2)), n=28, wob=.10, seed=3)


def hnl_vent(a):
    a.cyl(.27, .27, .04, C("ff9a3a"), (0, 0, .74), n=16, line=0)


def hn_gate(a):
    """里の入り口。朱の門に、風鈴をつるす"""
    for s in (-1, 1):
        lathe(a, [(.62, 0), (.62, .4), (.42, .55)], stones(STONE, STONE2, STONE3, .2, .4), (s * 3.0, 0, 0), n=20)
        limb(a, [(s * 3.0, 0, .3), (s * 2.95, 0, 2.5), (s * 2.9, 0, 4.7)], .25, .20, ROOF, n=10, m=14)
    limb(a, [(-3.9, 0, 5.15), (-2, 0, 4.82), (0, 0, 4.74), (2, 0, 4.82), (3.9, 0, 5.15)], .24, .24, ROOF, n=18, m=12)
    limb(a, [(-3.95, 0, 5.45), (-2, 0, 5.10), (0, 0, 5.02), (2, 0, 5.10), (3.95, 0, 5.45)], .17, .17, INK, n=18, m=10)
    a.cyl(.13, .13, 6.0, ROOF2, (-3.0, 0, 3.75), (0, 90, 0), n=12)
    key(a, 0, -.18, 4.28, .62)


def hn_crate(a):
    """風鈴を はこぶ木箱と、わら"""
    for x, z, r, s in ((-.45, .42, 8, .84), (.5, .40, -14, .80), (0, 1.14, 4, .64)):
        a.box((s, s, s), WOOD, (x, 0, z), (0, 0, r), .05)
        for k in (-1, 1):
            a.box((s + .05, s + .05, .09), WOODD, (x, 0, z + k * s * .36), (0, 0, r), .02, line=.6)
    for i in range(3):
        a.blob(.19, GL[i], (-.2 + i * .2, -.05, 1.52), bump=0, sub=3, line=.6)


def hn_horn(a):
    """大きな かぶと虫の妖が とおった、足あとの石碑"""
    lathe(a, [(1.0, 0), (1.0, .3), (.8, .42)], stones(STONE, STONE2, STONE3, .2, .5), n=24)
    limb(a, [(0, .1, .3), (0, .0, 1.3), (0, -.25, 2.2), (0, -.6, 2.9)], .34, .22, C("7a3a2a"), n=14, m=14)
    for s in (-1, 1):
        limb(a, [(0, -.5, 2.7), (s * .4, -.8, 3.1), (s * .85, -.85, 3.3)], .18, .05, C("7a3a2a"), n=8, m=10)
    a.tube(.37, .06, GOLD, (0, .03, 1.0), n=22, m=8, line=.6)


def hn_mouth(a):
    """大窯の わきの、地下へつづく ほら穴の口。前（-Y）から はいる。中は くらく、おくが赤い"""
    from dungeon import boulder
    g = np.random.default_rng(21)
    for i in range(11):                                                        # 岩を アーチに つむ
        t = np.pi * (-.06 + 1.12 * i / 10)
        x, z = 1.95 * np.cos(t), .25 + 2.35 * np.sin(t)
        boulder(a, (STONE, STONE2, STONE3)[i % 3], (x, .05 * g.normal(), max(z, .3)), (.72, .95, .66), 40 + i)
    for x, y, z, s in ((-2.5, .9, .7, 1.25), (2.5, .9, .7, 1.3), (0, 1.3, 2.3, 1.5), (-1.4, 1.5, 1.6, 1.4), (1.4, 1.5, 1.6, 1.4), (-2.9, -.2, .3, .6), (2.95, -.3, .3, .65)):
        boulder(a, (STONE2, STONE)[int(s * 20) % 2], (x, y, z), (s, s * .9, s * .85), int(70 + x * 7))
    a.poly([(1.5 * np.cos(t), 2.2 * np.sin(t)) for t in np.linspace(0, np.pi, 24)], .1, INK, (0, .55, 0), bevel=0, line=0)
    for i in range(4):
        a.box((2.5 - .18 * i, .44, .12), (STONE3, STONE)[i % 2], (0, -1.05 + .38 * i, .03), bevel=.04, line=.6)
    for s in (-1, 1):                                                          # 注連の くいと、風鈴
        a.cyl(.10, .12, 2.1, WOODD, (s * 2.05, -.95, 0), n=14, bevel=.03)
        a.blob(.15, GOLD, (s * 2.05, -.95, 2.16), bump=0, sub=3, line=.7)
    limb(a, [(-2.05, -.95, 1.9), (-1.0, -.98, 1.62), (0, -.98, 1.55), (1.0, -.98, 1.62), (2.05, -.95, 1.9)], .07, .07, CREAM, 28, 8)
    for x in (-1.1, 0, 1.1):
        a.poly([(-.10, 0), (.10, 0), (.16, -.2), (.02, -.2), (.12, -.44), (-.10, -.24), (0, -.24)], .03, CREAM, (x, -1.05, 1.55), bevel=.004, line=.5)


def hnl_mouth(a):
    a.poly([(1.05 * np.cos(t), 1.5 * np.sin(t)) for t in np.linspace(0, np.pi, 24)], .04, C("c8401e"), (0, .49, 0), bevel=0, line=0)
    a.poly([(.62 * np.cos(t), .85 * np.sin(t)) for t in np.linspace(0, np.pi, 24)], .04, C("ffb04a"), (0, .46, 0), bevel=0, line=0)


# ---- 谷の外まわり。二十年前に もえた「ともしび村」のあと
def hn_ruin(a):
    """焼けのこった家。黒い柱と、くずれた壁。すきまから、あたらしい芽"""
    COAL, COAL2, ASH = C("3a3038"), C("4c3f46"), C("a89a98")
    g = np.random.default_rng(12)
    for i, (x, y) in enumerate(((-2.0, -1.5), (2.0, -1.5), (-2.0, 1.5), (2.0, 1.5), (0, 1.5))):
        h = (2.6, 1.3, 3.1, 2.2, 2.7)[i]
        a.cyl(.19, .15, h, (COAL, COAL2)[i % 2], (x, y, -.1), (g.normal() * 3, g.normal() * 3, 0), n=12, bevel=.05)
    limb(a, [(-2.0, 1.5, 2.95), (-.5, 1.5, 2.75), (1.0, 1.5, 2.4), (2.1, 1.5, 2.1)], .14, .12, COAL, n=8)
    limb(a, [(-2.0, -1.5, 2.4), (-2.05, 0, 2.7), (-2.0, 1.5, 2.95)], .13, .12, COAL2, n=8)
    limb(a, [(2.5, -2.1, .05), (1.0, -.6, .5), (-.6, .7, 1.25)], .14, .10, COAL, n=8)
    for i in range(9):
        k = [3, 4, 3, 2, 3, 2, 1, 1, 1][i]
        for z in range(k):
            a.box((.50, .30, .30), (BRICK2, STONE, ASH)[(i + z) % 3], (-1.75 + .44 * i, 1.72, .15 + .31 * z), (0, 0, g.normal() * 3), .05, line=.6)
    for i in range(7):
        a.blob(.20 + .1 * g.random(), (ASH, STONE, BRICK2)[i % 3], (g.uniform(-1.5, 1.6), g.uniform(-1.2, 1.1), .1), (1.2, 1, .7), .12, 2, i, line=.7)
    for x, y, s in ((-.9, -.4, 1.), (.9, .5, .8), (-1.3, -2.0, .9), (1.6, -2.2, .7)):       # 芽
        limb(a, [(x, y, 0), (x + .02, y, .3 * s), (x, y, .55 * s)], .035, .025, C("5aa84a"), n=6, line=.5)
        for d in (-1, 1):
            a.blob(.16 * s, C("7cc85a"), (x + d * .15 * s, y, .58 * s), (1.2, .8, .4), 0, 2, 1, line=.6)


def hn_home(a):
    """たてなおした ともしび村の家。新しい木に、もえのこった 黒い柱を 1本だけ つかう。前に 大きな まるい色ガラス"""
    NEW, NEW2, PALE, SLATE, SLATE2 = C("e2a862"), C("c98a48"), C("fff2dc"), C("5a6488"), C("424a6c")
    a.box((4.9, 3.7, .6), lambda P: stones(STONE, STONE2, STONE3, .4, .6)(P), (0, 0, .2), bevel=.12)
    a.box((4.3, 3.1, 2.5), PALE, (0, 0, 1.65), bevel=.10)
    for x, y in ((-2.1, -1.5), (2.1, -1.5), (2.1, 1.5), (-2.1, 1.5)):
        old = x < 0 and y < 0
        a.cyl(.19, .17, 2.9 if old else 2.6, C("3a3038") if old else NEW2, (x, y, .4), n=16, bevel=.05)
    for z in (.62, 2.78):
        a.box((4.5, 3.28, .18), NEW2, (0, 0, z), bevel=.05, line=.7)
    for s in (-1, 1):                                                          # 屋根。前と うしろへ ながれる
        sheet(a, lambda u, v: ((u - .5) * 6.0, s * v * 2.45, 2.95 + 1.75 * (1 - v) ** 1.3 + .16 * abs(2 * u - 1) ** 3), 26, 10, SLATE, angle=60, th=.17)
        for i in range(7):
            x = -2.7 + .9 * i
            limb(a, [(x, s * v * 2.47, 3.04 + 1.75 * (1 - v) ** 1.3 + .16 * abs(x / 3) ** 3) for v in (.04, .3, .55, .8, 1.)], .055, .055, SLATE2, n=7, line=.5)
        a.poly([(-1.5, 0), (0, 1.55), (1.5, 0)], .14, NEW, (s * 2.12, 0, 2.85), (0, 0, 90), bevel=.02, line=.5)
    limb(a, [(-3.15, 0, 4.98), (-1.5, 0, 4.83), (0, 0, 4.80), (1.5, 0, 4.83), (3.15, 0, 4.98)], .16, .16, NEW2, n=12, m=10)
    for s in (-1, 1):
        a.blob(.21, GOLD, (s * 3.15, 0, 4.98), bump=0, sub=3, line=.7)
    arch_door(a, -1.05, -1.60, .5, .95, 1.75, C("3a7a6a"), NEW2, GOLD)
    a.box((1.2, .6, .22), STONE3, (-1.05, -2.05, .11), bevel=.06)
    a.cyl(.72, .72, .14, NEW2, (.95, -1.46, 1.72), (90, 0, 0), n=44, bevel=.04)
    for t in (0, 60, 120):
        a.box((1.24, .05, .06), NEW2, (.95, -1.66, 1.72), (0, t, 0), .01, line=.4)
    for i, x in enumerate((-.1, .25, 2.0)):                                    # のきの 風鈴
        limb(a, [(x, -2.25, 2.95), (x, -2.25, 2.66)], .012, .012, WOODD, n=4, m=6, line=.3)
        a.blob(.13, GL[i], (x, -2.25, 2.56), (1, 1, .85), 0, 3, line=.6)
        a.box((.10, .015, .22), CREAM, (x, -2.25, 2.28), line=.4)
    a.cyl(.27, .31, 1.3, BRICK, (1.3, .75, 3.8), n=18, bevel=.05)
    a.cyl(.37, .37, .18, BRICK2, (1.3, .75, 5.05), n=18, bevel=.05)


def hnl_home(a):
    a.cyl(.63, .63, .03, C("ffffff"), (.95, -1.615, 1.72), (90, 0, 0), n=44, line=0)
    for s in (-1, 1):
        a.cyl(.34, .34, .03, C("ffffff"), (s * 2.15, 0, 1.85), (0, 90 * s, 0), n=32, line=0)


def hn_torii(a):
    """村の北の門。石の柱に、かんぬき。上に 火よけの鈴"""
    for s in (-1, 1):
        lathe(a, [(.62, -.2), (.62, .35), (.46, .5), (.40, 3.6), (.52, 3.75), (.52, 4.0)], stones(STONE, STONE2, STONE3, .45, .7), (s * 2.5, 0, 0), n=22)
    limb(a, [(-3.4, 0, 4.25), (-1.4, 0, 4.02), (1.4, 0, 4.02), (3.4, 0, 4.25)], .26, .26, WOODD, n=18, m=12)
    limb(a, [(-2.5, 0, 3.2), (2.5, 0, 3.2)], .14, .14, WOOD, n=6, m=10)
    for i, x in enumerate((-1.2, 0, 1.2)):
        a.cyl(.02, .02, .4, CREAM, (x, 0, 2.8), n=6, line=0)
        lathe(a, [(.30, 0), (.32, .1), (.24, .32), (.08, .42)], GL[i], (x, 0, 2.42), n=18, line=.7)
