"""しろあかり峰: 雲の海の上の、かまくらと 大行灯の峰。python world_build.py public/models/sea_yuki.glb sea_yuki"""
import numpy as np

import world_build_ref as ref
from sea_hono import gable
from sea_kit import arch_door, key, lathe, rope, sheet, stones


def setup(ns):
    global C, limb, WALL, WALL2, WOOD, WOODD, SNOW, SNOW2, ICE, ICE2, ICE3, STONE, STONE2, STONE3, GOLD, CREAM, RED, LEAF, LEAF2, TRUNK, INK, BLUE
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    WALL, WALL2, WOOD, WOODD = C("f4e6d0"), C("d8c4a8"), C("96684a"), C("5c4440")
    SNOW, SNOW2, ICE, ICE2, ICE3 = C("ffffff"), C("d4e4f8"), C("a8dcf8"), C("78b8ec"), C("dff6ff")
    STONE, STONE2, STONE3, GOLD, CREAM = C("9aa4c0"), C("7f8aaa"), C("b8c0d8"), C("f2b93c"), C("fff6e2")
    RED, LEAF, LEAF2, TRUNK, INK, BLUE = C("d8503c"), C("2f7a68"), C("3f9a80"), C("6a4c44"), C("2a1f34"), C("3f68a8")
    for f in (yk_house, ykl_house, yk_kama, ykl_kama, yk_great, ykl_great, yk_lamp, ykl_lamp, yk_andon, ykl_andon, yk_tree, yk_ice, yk_man, yk_sled, yk_gate, yk_cave, yk_pillar):
        ns["asset"](f)


def top(c, z):
    """上のほうだけ 雪をかぶった色"""
    return lambda P: np.where(P[:, 2:3] > z + .06 * np.sin(P[:, 0:1] * 7) + .06 * np.cos(P[:, 1:2] * 6), SNOW, c)


def yk_house(a):
    """雪の重みにたえる、急な屋根の家"""
    a.box((6.0, 4.4, .7), lambda P: stones(STONE, STONE2, STONE3, .4, .7)(P), (0, 0, .25), bevel=.1)
    a.box((5.3, 3.7, 2.3), WALL, (0, 0, 1.7), bevel=.08)
    for x in (-2.6, -.95, .95, 2.6):
        a.box((.22, 3.86, 2.3), WOODD, (x, 0, 1.7), bevel=.04, line=.7)
    for z in (.75, 2.75):
        a.box((5.44, 3.82, .18), WOODD, (0, 0, z), bevel=.04, line=.6)
    for s in (-1, 1):                                                          # かやぶきの 急な屋根と、つもった雪
        sheet(a, lambda u, v: ((u - .5) * 6.6, s * v * 2.9, 2.55 + 3.5 * (1 - v) ** 1.12), 16, 10, C("a88458"), angle=60, th=.30)
        sheet(a, lambda u, v: ((u - .5) * 6.9, s * (v * .86 + .0) * 2.9, 2.95 + 3.5 * (1 - v * .86) ** 1.12 + .07 * np.sin(u * 17 + s) * v), 22, 10, lambda P: np.where(P[:, 2:3] > 3.5, SNOW, SNOW2), angle=70, th=.34)
        a.poly([(-1.9, 0), (0, 3.0), (1.9, 0)], .18, WALL2, (s * 2.62, 0, 2.75), (0, 0, 90), bevel=.02, line=.5)
        a.box((.2, .9, .8), WOODD, (s * 2.72, 0, 3.75), bevel=.03, line=.6)
    limb(a, [(-3.6, 0, 6.62), (0, 0, 6.52), (3.6, 0, 6.62)], .30, .30, SNOW, n=16, m=12)
    for i in range(13):                                                        # つらら
        x = -3.1 + i * .52
        h = .35 + .28 * abs(np.sin(i * 2.3))
        a.cyl(.02, .09, h, ICE, (x, -2.82, 2.52 - h), n=8, line=.5)
    arch_door(a, 0, -1.92, .55, 1.2, 1.9, BLUE, WOODD, GOLD)
    for s in (-1, 1):
        a.box((1.25, .18, .95), WOODD, (s * 1.78, -1.88, 1.6), bevel=.05)
    a.box((1.7, .9, .26), top(STONE, .16), (0, -2.5, .13), bevel=.07)


def ykl_house(a):
    for s in (-1, 1):
        for i in (-1, 0, 1):
            a.box((.32, .06, .78), C("ffdc8a"), (s * 1.78 + i * .38, -1.99, 1.6), line=0)
        a.box((.06, .74, .62), C("ffdc8a"), (s * 2.84, 0, 3.75), line=0)


def yk_kama(a):
    """かまくら。中に 灯りと、むかいあわせの ざぶとん"""
    n = 40
    sheet(a, lambda u, v: ((2.7 - .12 * np.sin(u * 19)) * np.cos(np.pi * (-.5 + .155 + u * (2 - .31))) * np.cos(v * 1.5), (2.7 - .1 * np.cos(u * 13)) * np.sin(np.pi * (-.5 + .155 + u * (2 - .31))) * np.cos(v * 1.5), 2.75 * np.sin(v * 1.5)), n, 14, lambda P: np.where(P[:, 2:3] > 1.1 + .2 * np.sin(P[:, 0:1] * 3), SNOW, SNOW2), angle=80, th=.34)
    t = np.linspace(0, np.pi, 13)
    r = 1.12
    limb(a, [(-r, -2.55, 0)] + [(-r * np.cos(q), -2.5 + .25 * np.sin(q), .75 + r * np.sin(q)) for q in t] + [(r, -2.55, 0)], .27, .27, SNOW, n=34, m=12)
    a.cyl(1.9, 1.9, .10, C("c8d8f0"), (0, 0, .0), n=30, line=0)
    for s, c in ((-1, C("3f68a8")), (1, C("d8503c"))):
        a.blob(.42, c, (s * .85, -.3, .18), (1, 1, .34), bump=0, sub=3, line=.7)
    a.box((.7, .5, .30), WOOD, (0, .1, .25), bevel=.04, line=.7)
    a.blob(.34, SNOW, (0, -.1, 2.95), (1.3, 1.2, .6), .05, 3, 2)


def ykl_kama(a):
    a.cyl(.20, .16, .40, C("ffd06a"), (0, .1, .42), n=14, line=0)
    a.poly([(-.95, 0)] + [(-.95 * np.cos(q), .8 + .95 * np.sin(q)) for q in np.linspace(0, np.pi, 13)] + [(.95, 0)], .04, C("f0a860"), (0, 1.9, .08), line=0)


def yk_great(a):
    """大あかり堂。氷の柱にささえられた、山のような行灯"""
    for i, (r, h) in enumerate(((7.4, .55), (6.6, .55), (5.8, .55))):
        lathe(a, [(r, i * .5), (r, i * .5 + h * .8), (r - .12, i * .5 + h)], lambda P, z=i * .5 + h * .86: np.where(P[:, 2:3] > z, SNOW, stones(STONE, STONE2, STONE3, .3, .9)(P)), n=48)
    for s in (-1, 1):                                                          # 四すみの 太い柱
        for q in (-1, 1):
            limb(a, [(s * 3.3, q * 3.3, 1.4), (s * 3.2, q * 3.2, 5.5), (s * 2.9, q * 2.9, 10.4)], .42, .34, C("7a3a3c"), n=12, m=14)
            a.cyl(.62, .56, .6, GOLD, (s * 3.3, q * 3.3, 1.4), n=18, bevel=.06)
    for z, w in ((2.6, 6.9), (5.3, 6.65), (8.0, 6.35), (10.3, 6.1)):           # わく
        for s in (-1, 1):
            a.box((w + .7, .34, .36), C("7a3a3c"), (0, s * w / 2, z), bevel=.06)
            a.box((.34, w + .7, .36), C("7a3a3c"), (s * w / 2, 0, z), bevel=.06)
    for s in (-1, 1):                                                          # 細い さん
        for x in (-1.5, 0, 1.5):
            a.box((.14, .14, 7.6), C("7a3a3c"), (x, s * 3.12, 6.4), (s * 2.0, 0, 0), .03, line=.6)
            a.box((.14, .14, 7.6), C("7a3a3c"), (s * 3.12, x, 6.4), (0, -s * 2.0, 0), .03, line=.6)
    for k, (w, z, h) in enumerate(((5.3, 10.5, 2.5), (3.4, 12.9, 1.9))):       # そりのある屋根に、雪
        for c, up, d in ((BLUE, 0, .26), (None, .30, .30)):
            for j in range(4):
                q = j * np.pi / 2
                cs, sn = np.cos(q), np.sin(q)
                def f(u, v, w=w, z=z, h=h, up=up):
                    e = w * (1 - v * .72) * (1 if up == 0 else .985)
                    x, y = (u - .5) * 2 * e, -e
                    zz = z + up + h * v ** 1.35 + .75 * abs(2 * u - 1) ** 3 * (1 - v) ** 2
                    return (x * cs - y * sn, x * sn + y * cs, zz)
                sheet(a, f, 20, 9, BLUE if c is not None else (lambda P: np.where(np.sin(P[:, 0:1] * 2.1) * np.cos(P[:, 1:2] * 1.9) > -.55, SNOW, SNOW2)), angle=60, th=d)
    a.box((2.2, 2.2, 1.0), C("7a3a3c"), (0, 0, 12.7), bevel=.05)
    lathe(a, [(.55, 14.6), (.5, 15.0), (.22, 15.2), (.20, 15.7), (.42, 16.0), (.34, 16.4), (.05, 16.9)], GOLD, n=24)
    g = np.random.default_rng(3)
    for i in range(18):                                                        # まわりに はえた 氷の柱
        t = i / 18 * 6.283
        if abs(np.sin(t) + 1) < .18:
            continue
        r = 6.9 + g.uniform(-.3, .5)
        h = g.uniform(1.2, 3.8)
        x, y = r * np.cos(t), r * np.sin(t)
        a.cyl(.42, .30, h, (ICE, ICE2, ICE3)[i % 3], (x, y, .1), (g.uniform(-9, 9), g.uniform(-9, 9), 0), n=6, bevel=.03)
        a.cyl(.30, .02, .6, ICE3, (x, y, h + .05), n=6, line=.6)
    for i in range(3):
        a.box((4.6 - i * .3, 1.0, .34), top(STONE3, .2 + i * .36), (0, -7.6 + i * .7, .17 + i * .36), bevel=.06)
    key(a, 0, -3.75, 9.0, 1.3)
    rope(a, (-3.2, -3.7, 10.1), (3.2, -3.7, 10.1), .17, CREAM, .6, line=.8)


def ykl_great(a):
    """障子ごしの あかり"""
    for j in range(4):
        q = j * np.pi / 2
        c, s = np.cos(q), np.sin(q)
        sheet(a, lambda u, v: (((u - .5) * 6.0) * c + (3.02 - v * .20) * s, ((u - .5) * 6.0) * s - (3.02 - v * .20) * c, 2.7 + v * 7.5), 6, 12, lambda P: np.where(P[:, 2:3] < 4.6, C("ffe08a"), np.where(P[:, 2:3] < 7.4, C("ffc868"), C("f8a850"))), angle=70, th=.02, line=0)


def yk_lamp(a):
    """雪玉をつんで、中に火をともす 雪あかり"""
    for k, (n, r, z) in enumerate(((8, .52, .18), (6, .36, .48), (4, .22, .76))):
        for i in range(n):
            if k == 0 and i == 0:
                continue
            t = -np.pi / 2 + i / n * 6.283 + k * .3
            a.blob(.21, SNOW if (i + k) % 3 else SNOW2, (r * np.cos(t), r * np.sin(t), z), bump=.03, sub=2, seed=i, line=.7)
    a.blob(.20, SNOW, (0, 0, 1.02), bump=.03, sub=2, line=.7)


def ykl_lamp(a):
    a.blob(.27, C("ffcf6a"), (0, 0, .34), (1, 1, 1.2), bump=0, sub=2, line=0)


def yk_andon(a):
    """道ばたの 行灯"""
    a.box((.7, .7, .22), top(STONE, .16), (0, 0, .1), bevel=.05)
    a.box((.16, .16, 1.5), C("7a3a3c"), (0, 0, .9), bevel=.03)
    for s in (-1, 1):
        for q in (-1, 1):
            a.box((.07, .07, .92), C("7a3a3c"), (s * .30, q * .30, 2.0), bevel=.01, line=.6)
    for z in (1.58, 2.44):
        a.box((.74, .74, .08), C("7a3a3c"), (0, 0, z), bevel=.02, line=.7)
    lathe(a, [(.66, 2.46), (.62, 2.62), (.36, 2.80), (.05, 2.86)], SNOW, n=20)


def ykl_andon(a):
    a.box((.56, .56, .80), C("ffd888"), (0, 0, 2.0), line=0)


def yk_tree(a):
    """雪をかぶった もみの木"""
    a.cyl(.24, .17, 1.2, TRUNK, (0, 0, 0), n=14)
    for i, (r, z, h) in enumerate(((1.55, .7, 1.7), (1.25, 1.75, 1.6), (.92, 2.8, 1.5), (.55, 3.8, 1.3))):
        def prof(P, z=z, h=h):
            return np.where(P[:, 2:3] > z + h * .34 + .12 * np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 7), SNOW, np.where(P[:, 2:3] > z + .06, LEAF2, LEAF))
        lathe(a, [(r * .55, z), (r, z - .12), (r * .92, z + .14), (r * .5, z + h * .55), (r * .14, z + h * .95), (.03, z + h)], prof, n=30, wob=.07, seed=i)


def yk_ice(a):
    """氷の結晶の むれ"""
    g = np.random.default_rng(8)
    for i, (x, y, h, r) in enumerate(((0, 0, 3.6, .55), (.72, .1, 2.4, .42), (-.68, .2, 2.7, .44), (.28, -.62, 1.7, .36), (-.42, -.58, 1.4, .32), (.3, .7, 2.0, .36), (1.2, -.3, 1.1, .28), (-1.15, -.2, 1.2, .28))):
        rot = (-y * 15 + g.uniform(-3, 3), x * 15 + g.uniform(-3, 3), 0)
        a.cyl(r, r * .82, h, (ICE, ICE2, ICE3)[i % 3], (x, y, -.3), rot, n=6, bevel=.03)
        d = np.array([np.sin(np.radians(rot[1])), -np.sin(np.radians(rot[0])), 1.]) * h
        a.cyl(r * .82, .02, r * 1.5, ICE3, (x + d[0], y + d[1], h * np.cos(np.radians(max(abs(rot[0]), abs(rot[1])))) - .31), rot, n=6, line=.7)


def yk_man(a):
    """行灯を持った 雪だるま"""
    a.blob(.80, SNOW, (0, 0, .62), bump=.02, sub=3)
    a.blob(.55, SNOW, (0, -.03, 1.66), bump=.02, sub=3)
    for s in (-1, 1):
        a.blob(.06, INK, (s * .19, -.52, 1.78), bump=0, sub=2, line=0)
    a.cyl(.09, .01, .42, C("ff8a2a"), (0, -.50, 1.66), (90, 0, 0), n=12, line=.6)
    a.tube(.44, .12, RED, (0, 0, 1.24), n=26, m=10)
    a.box((.26, .12, .62), RED, (.28, -.56, .96), (10, 0, 8), .04)
    a.cyl(.42, .38, .40, BLUE, (0, .02, 2.06), n=22, bevel=.05)
    limb(a, [(.66, 0, .95), (1.05, -.2, 1.25), (1.25, -.35, 1.5)], .05, .04, TRUNK, n=6, m=6, line=.6)
    limb(a, [(-.66, 0, .95), (-1.05, -.1, 1.2), (-1.3, -.1, 1.6)], .05, .04, TRUNK, n=6, m=6, line=.6)
    a.box((.30, .30, .38), GOLD, (1.28, -.38, 1.14), bevel=.04, line=.7)


def yk_sled(a):
    """まきを積んだ そり"""
    for s in (-1, 1):
        limb(a, [(s * .46, 1.1, .12), (s * .46, -.7, .10), (s * .46, -1.2, .28), (s * .46, -1.32, .62)], .06, .06, WOODD, n=12, m=8)
        for y in (-.5, .7):
            a.box((.08, .08, .34), WOODD, (s * .46, y, .28), bevel=.02, line=.6)
    for i in range(5):
        a.box((1.06, .28, .07), WOOD, (0, -.75 + i * .42, .47), bevel=.02, line=.7)
    for i, (x, z) in enumerate(((-.32, .66), (0, .66), (.32, .66), (-.16, .93), (.16, .93))):
        a.cyl(.15, .15, 1.5, C("a8744c"), (x, .82, z), (90, 0, 0), n=12, bevel=.02, line=.8)
    a.blob(.40, SNOW, (0, .05, 1.07), (1, 1.6, .32), .08, 3, 2, line=.7)


def yk_gate(a):
    """峰の入り口。二本の杉の柱に しめなわ"""
    for s in (-1, 1):
        lathe(a, [(.66, 0), (.66, .4), (.46, .55)], lambda P: np.where(P[:, 2:3] > .42, SNOW, stones(STONE, STONE2, STONE3, .2, .4)(P)), (s * 3.0, 0, 0), n=20)
        limb(a, [(s * 3.0, 0, .3), (s * 2.98, 0, 2.6), (s * 3.0, 0, 5.0)], .30, .25, WOODD, n=10, m=14)
        a.blob(.40, SNOW, (s * 3.0, 0, 5.1), (1, 1, .6), .05, 3, 1)
    a.cyl(.20, .20, 7.4, WOOD, (-3.7, 0, 4.45), (0, 90, 0), n=14, bevel=.03)
    sheet(a, lambda u, v: ((u - .5) * 7.6, .30 * np.cos(v * np.pi), 4.66 + .20 * np.sin(v * np.pi) + .04 * np.sin(u * 20)), 26, 6, SNOW, angle=80, th=.05)
    pts = np.linspace(0, 1, 9)
    limb(a, [(-2.9 + 5.8 * t, -.18, 4.15 - .55 * np.sin(np.pi * t)) for t in pts], .17, .17, lambda P: np.where(np.sin(P[:, 0:1] * 9 + P[:, 2:3] * 9) > 0, C("e8cf8a"), C("cfae62")), n=26, m=12)
    for i, x in enumerate((-1.7, 0, 1.7)):
        z = 4.02 - .55 * np.sin(np.pi * (x + 2.9) / 5.8)
        for k in range(3):
            a.box((.30, .03, .30), CREAM, (x + (-1) ** k * .10, -.2, z - .22 - k * .27), (0, 20 * (-1) ** k, 0), .01, line=.6)
    key(a, 0, -.34, 5.45, .62)


# ---- 峰の外まわり。こだまの氷穴の入り口と、風がけずった 氷の柱
def yk_cave(a):
    """氷の結晶が かさなった ほら穴。口の上に、大きな音叉と 鈴"""
    g = np.random.default_rng(5)
    for i in range(15):
        t = np.pi * (-.03 + 1.06 * i / 14)
        r = 2.5 + .25 * (i % 2)
        x, z = r * np.cos(t), .2 + 1.12 * r * np.sin(t)
        h = 1.7 + .9 * abs(np.sin(i * 1.7))
        d = np.degrees(np.pi / 2 - t)
        a.cyl(.52, .40, h, (ICE, ICE2, ICE3)[i % 3], (x, .1 * g.normal(), max(z, .1)), (0, d, 0), n=6, bevel=.05)
        e = np.array([np.sin(np.radians(d)), 0, np.cos(np.radians(d))]) * h
        a.cyl(.40, .03, .75, ICE3, (x + e[0], 0, max(z, .1) + e[2]), (0, d, 0), n=6, line=.8)
    for x, y, z, s in ((-3.4, 1.6, .9, 1.7), (3.5, 1.6, .9, 1.8), (0, 2.4, 2.4, 2.5), (-1.9, 2.0, 2.0, 1.9), (1.9, 2.0, 2.0, 1.9)):
        a.blob(s, SNOW, (x, y, z), (1.1, 1, .95), .06, 3, int(s * 10), top=SNOW)
    a.poly([(1.95 * np.cos(t), 2.5 * np.sin(t)) for t in np.linspace(0, np.pi, 26)], .1, C("16244c"), (0, .35, 0), bevel=0, line=0)
    for i in range(9):                                                         # つらら
        x = -1.6 + .4 * i
        a.cyl(.13, .01, .5 + .35 * abs(np.sin(i * 2.2)), ICE3, (x, -.15, 2.55 * np.sqrt(max(0, 1 - (x / 2.0) ** 2)) + .05), (180, 0, 0), n=8, line=.6)
    for s in (-1, 1):                                                          # 音叉の くい
        limb(a, [(s * 3.2, -1.5, 0), (s * 3.2, -1.5, 1.3)], .10, .10, GOLD, n=4, m=10)
        limb(a, [(s * 3.2 - .34, -1.5, 2.9), (s * 3.2 - .34, -1.5, 1.8), (s * 3.2, -1.5, 1.35), (s * 3.2 + .34, -1.5, 1.8), (s * 3.2 + .34, -1.5, 2.9)], .10, .10, GOLD, n=22, m=10)
        a.cyl(.36, .42, .3, STONE2, (s * 3.2, -1.5, 0), n=16, bevel=.05)


def yk_pillar(a):
    """風がけずった 氷の柱。上に 雪の ぼうし"""
    lathe(a, [(1.5, -.4), (1.35, .4), (.95, 1.3), (.72, 2.6), (.80, 3.6), (1.25, 4.5), (1.35, 4.9), (1.1, 5.2)], lambda P: np.where(np.sin(P[:, 2:3] * 4.2 + np.arctan2(P[:, 1:2], P[:, 0:1]) * 2) > .25, ICE2, np.where(P[:, 2:3] > 2.2, ICE, ICE3)), n=28, wob=.14, seed=3)
    a.blob(1.45, SNOW, (0, 0, 5.15), (1, 1, .42), .05, 3, 2, top=SNOW)
    for i, (x, y, r) in enumerate(((-1.5, -.7, .6), (1.3, -1.0, .5), (.7, 1.3, .55))):
        a.blob(r, SNOW, (x, y, .1), (1.2, 1.1, .6), .05, 3, i, top=SNOW)
