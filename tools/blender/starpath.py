"""ほしふり台のダンジョン「星の迷い路」の部品。python world_build.py public/models/starpath.glb starpath
ds_ は 形、dsl_は光る所（同じ場所に重ねる）。橋の板は 1マス(3m)ぶんで、たて(y)に のびる"""
import numpy as np

import world_build_ref as ref
from sea_hoshi import star
from sea_kit import lathe, rope, stones


def setup(ns):
    global C, limb, ST, ST2, ST3, GOLD, GOLDD, INK, NIGHT, NIGHT2, VIO, VIO2, PALE, STAR, MILK, WOOD, WOODD, SILV, SILV2, TEAL, RED, BRASS, WHITE2
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    ST, ST2, ST3, GOLD, GOLDD, INK = C("7f7cc0"), C("6663a8"), C("a3a0dc"), C("f6c243"), C("cf8f2a"), C("221a3c")
    NIGHT, NIGHT2, VIO, VIO2, PALE, STAR = C("3a3f9e"), C("5560c8"), C("9a7af0"), C("7458d6"), C("d9ccff"), C("ffe27a")
    MILK, WOOD, WOODD, SILV, SILV2, TEAL, RED, BRASS = C("fff6e4"), C("a06a52"), C("5e3a4a"), C("dfe6fa"), C("a9b4dc"), C("58d0e8"), C("e4533a"), C("d9a247")
    WHITE2 = C("ffffff")
    for f in (ds_tile, dsl_tile, ds_twin, dsl_twin, ds_node, dsl_node, ds_lamp, dsl_lamp, ds_star, dsl_star, ds_crystal, ds_cloud, ds_bench, dsl_bench, ds_gear, ds_key, ds_head, dsl_head):
        ns["asset"](f)


FLAT = (-90, 0, 0)


def plank(a, lo, hi, rim):
    """まるみのある 夜空の板。ふちは 金（銀）"""
    a.box((2.36, 2.90, .20), lambda P: lo + (hi - lo) * np.clip(.5 + P[:, 1:2] / 3, 0, 1), (0, 0, -.12), bevel=.09)
    for s in (-1, 1):
        limb(a, [(s * 1.20, y, .0) for y in np.linspace(-1.43, 1.43, 3)], .085, .085, rim, n=10, m=10, line=.9)
        for y in (-1.38, 1.38):
            a.blob(.135, rim, (s * 1.20, y, .02), bump=0, sub=3, line=.8)


def ds_tile(a):
    """星の橋の 板"""
    plank(a, NIGHT, NIGHT2, GOLD)
    star(a, 0, 0, .0, .74, GOLDD, FLAT, .06, .7)


def dsl_tile(a):
    star(a, 0, 0, .035, .58, STAR, FLAT, .04, 0)
    for x, y, r in ((-.72, .92, .10), (.70, .70, .07), (.62, -.98, .11), (-.66, -.74, .07)):
        star(a, x, y, -.0, r, C("fff6c8"), FLAT, .05, 0)


def ds_twin(a):
    """ふたごの橋の 板。銀のふちに、星が ふたつ"""
    plank(a, VIO2, VIO, SILV)
    for y in (-.66, .66):
        star(a, 0, y, .0, .56, SILV2, FLAT, .06, .7)


def dsl_twin(a):
    for y in (-.66, .66):
        star(a, 0, y, .035, .43, C("f4f8ff"), FLAT, .04, 0)


def ds_node(a):
    """島の まん中の、星の しるし"""
    a.tube(1.05, .055, GOLD, (0, 0, .02), n=52, m=10, line=.7)
    star(a, 0, 0, .01, .92, NIGHT2, FLAT, .05, .7, .42, 8)
    a.cyl(.26, .24, .05, GOLD, (0, 0, .01), n=28, bevel=.015, line=.6)


def dsl_node(a):
    star(a, 0, 0, .065, .20, C("fff6c8"), FLAT, .02, 0)


def ds_lamp(a):
    """星を つるした 道の灯り"""
    lathe(a, [(.34, 0), (.36, .12), (.22, .24), (.12, .36)], stones(ST2, ST, ST3, .18, .26), n=24)
    limb(a, [(0, 0, .3), (.02, 0, 1.2), (.10, 0, 1.9), (.36, 0, 2.22), (.64, 0, 2.12), (.70, 0, 1.92)], .075, .05, GOLDD, n=14, m=22)
    rope(a, (.70, 0, 1.94), (.70, 0, 1.74), .018, GOLD)
    a.blob(.07, GOLD, (.70, 0, 1.93), bump=0, sub=3, line=.6)


def dsl_lamp(a):
    star(a, .70, 0, 1.50, .30, C("ffe48a"), th=.18, line=0)


def ds_star(a):
    """おちてきた 星。岩に ささっている"""
    for x, y, r, s in ((0, 0, .58, 1), (.52, -.10, .36, 2), (-.48, -.16, .34, 3), (.06, -.50, .28, 4)):
        a.blob(r, lambda P: np.where(P[:, 2:3] > .30, ST3, ST), (x, y, .06), (1.1, 1., .62), .09, 3, s, line=.9)
    star(a, .05, -.04, .92, .66, GOLDD, (6, 14, 8), .30, 1.)


def dsl_star(a):
    star(a, .05, -.04, .92, .54, STAR, (6, 14, 8), .36, 0)


def ds_crystal(a):
    """夜の色の 水晶"""
    g = np.random.default_rng(9)
    for i in range(7):
        t = 2 * np.pi * i / 7 + g.uniform(-.3, .3)
        k = .62 * np.sqrt(g.uniform(.1, 1)) if i else 0
        h, r = g.uniform(.8, 2.0) * (1 - .6 * k), g.uniform(.16, .25)
        c = (VIO, NIGHT2, PALE)[i % 3]
        rx, ry = 26 * k * np.sin(t), 26 * k * np.cos(t)
        v = np.array([np.sin(np.radians(ry)), -np.sin(np.radians(rx)), 1.])
        v /= np.linalg.norm(v)
        p = np.array([k * np.cos(t), k * np.sin(t), -.05])
        a.cyl(r, r * .9, h, lambda P, c=c, h=h: c * .7 + c * .3 * np.clip(P[:, 2:3] / h, 0, 1), tuple(p), (rx, ry, 0), n=6, bevel=.03)
        a.cyl(r * .9, .01, h * .28, PALE, tuple(p + v * h), (rx, ry, 0), n=6, line=.8)


def ds_cloud(a):
    """床に たまった 星雲"""
    for i, (x, y, r) in enumerate(((0, 0, .66), (.62, -.10, .48), (-.60, -.04, .50), (.20, -.46, .38), (-.24, -.42, .34))):
        a.blob(r, C("b9a8f4"), (x, y, .10 + .06 * (i % 2)), (1.1, 1., .62), .04, 4, i, top=C("e4d8ff"))
    star(a, .34, -.50, .52, .15, STAR, (-20, 0, 12), .08, .7)


def cog(r, n, k=.16):
    p = []
    for i in range(n):
        for u, q in ((0, 1), (.20, 1), (.30, 1 + k), (.60, 1 + k), (.70, 1)):
            t = (i + u) / n * 2 * np.pi
            p.append((r * q * np.cos(t), r * q * np.sin(t)))
    return p


def ds_gear(a):
    """しごと場の 大歯車。原点は まん中。ゲームの中で まわす"""
    a.poly(cog(1.5, 18, .13), .18, lambda P: np.where(np.hypot(P[:, 0:1], P[:, 2:3]) > 1.22, BRASS, GOLDD), bevel=.03)
    a.tube(1.18, .06, GOLD, (0, -.10, 0), (90, 0, 0), n=56, m=10, line=.6)
    for i in range(6):
        t = i * np.pi / 3
        a.cyl(.27, .27, .06, INK, (.72 * np.cos(t), -.08, .72 * np.sin(t)), (90, 0, 0), n=24, line=.5)
    a.cyl(.30, .26, .16, GOLD, (0, -.08, 0), (90, 0, 0), n=28, bevel=.03, line=.8)


def ds_bench(a):
    """いちばん おくの、ねじのおじさんの しごと場。まるい星の窓・歯車・作業台"""
    for i, r in enumerate((3.3, 2.9)):
        lathe(a, [(r, i * .18), (r + .04, .10 + i * .18), (r - .10, .19 + i * .18)], stones(ST2, ST, ST3, .3, .8), n=56, sq=(1, .46))
    # まるい 窓の わく
    a.cyl(2.06, 2.06, .30, ST2, (0, .42, 2.75), (90, 0, 0), n=64, bevel=.05)
    a.tube(1.98, .16, GOLD, (0, .22, 2.75), (90, 0, 0), n=64, m=14)
    for i in range(8):
        t = i * np.pi / 4
        star(a, 1.98 * np.cos(t), .06, 2.75 + 1.98 * np.sin(t), .24, STAR if i % 2 else MILK, th=.10, line=.7)
    for s in (-1, 1):                                                          # 左右の 柱と、つるした道具
        limb(a, [(s * 2.55, .30, .30), (s * 2.58, .28, 2.0), (s * 2.40, .28, 3.9)], .17, .13, WOODD, n=14, m=16)
        a.blob(.20, GOLD, (s * 2.38, .28, 4.0), bump=0, sub=3, line=.9)
    limb(a, [(-2.5, .1, 2.15), (-2.1, .0, 2.22), (-1.75, -.04, 2.15)], .05, .05, GOLDD, n=8, m=8, line=.6)
    # 作業台
    a.box((3.1, .92, .16), lambda P: np.where(np.sin(P[:, 1:2] * 16) > -.4, WOOD, WOOD * .86), (0, -.72, 1.12), bevel=.05)
    for x in (-1.35, 1.35):
        for y in (-1.05, -.40):
            a.box((.17, .17, .86), WOODD, (x, y, .66), bevel=.03, line=.8)
    a.box((.95, .74, .42), WOODD, (.82, -.72, .82), bevel=.05, line=.8)
    a.blob(.06, GOLD, (.82, -1.11, .84), bump=0, sub=2, line=.5)
    # 台の上: 小さな歯車・ねじ・ランプ・とんかち・図面
    a.box((.86, .56, .025), MILK, (-.20, -.78, 1.215), (0, 0, 8), .005, line=.6)
    for y in (-.92, -.80, -.68):
        a.box((.56, .02, .01), NIGHT2, (-.20, y, 1.235), (0, 0, 8), 0, line=0)
    for x, z, r, n, c in ((.62, 1.25, .17, 10, GOLD), (.94, 1.25, .12, 9, BRASS), (-.95, 1.25, .14, 9, SILV2)):
        a.poly(cog(r, n, .22), .06, c, (x, -.82, z), FLAT, .008, line=.6)
    lathe(a, [(.20, 1.20), (.20, 1.26), (.06, 1.32), (.05, 1.66), (.05, 1.70)], GOLDD, (-1.25, -.62, 0), n=20, line=.7)
    limb(a, [(-1.25, -.62, 1.68), (-1.18, -.68, 1.86), (-1.02, -.76, 1.90)], .04, .04, GOLDD, n=8, m=10, line=.6)
    lathe(a, [(.05, .12), (.10, .08), (.21, -.10), (.19, -.10)], C("4a9a8c"), (-.98, -.78, 1.90), n=22, line=.7)
    a.cyl(.03, .035, .46, WOODD, (1.18, -.94, 1.26), (0, 78, 20), n=8, line=.5)
    a.box((.10, .24, .10), SILV2, (1.20, -.95, 1.27), (0, 0, 20), .015, line=.6)
    # いす（だれも すわっていない）
    a.cyl(.30, .28, .09, RED, (-.35, -1.72, .58), n=26, bevel=.03, line=.8)
    for i in range(3):
        t = i * 2.094 + .5
        limb(a, [(-.35 + .16 * np.cos(t), -1.72 + .16 * np.sin(t), .58), (-.35 + .27 * np.cos(t), -1.72 + .27 * np.sin(t), .0)], .035, .03, WOODD, n=8, m=6, line=.6)


def dsl_bench(a):
    for k, c, y in ((1., "2c2a86", .24), (.70, "4a48b8", .20), (.40, "7a78e0", .16)):
        a.cyl(1.86 * k, 1.86 * k, .03, C(c), (0, y, 2.75), (90, 0, 0), n=56, line=0)
    for x, z, r in ((-.9, 3.5, .10), (.7, 3.9, .08), (1.2, 2.9, .10), (-1.3, 2.5, .07), (.1, 4.2, .07), (.95, 1.75, .08), (-.75, 1.72, .09)):
        star(a, x, .13, z, r, C("fff6c8"), th=.02, line=0)
    a.blob(.10, C("fff0b0"), (-.98, -.78, 1.80), bump=0, sub=3, line=0)


def ds_key(a):
    """からくりの せなかの ぜんまい。軸は 後ろ(+y)へ のびる"""
    a.cyl(.05, .05, .24, GOLDD, (0, .24, 0), (90, 0, 0), n=14, line=.7)
    for s in (-1, 1):
        a.tube(.125, .042, GOLD, (s * .15, .27, 0), (90, 0, 0), n=28, m=12, line=.8)
    a.blob(.07, GOLD, (0, .27, 0), bump=0, sub=3, line=.6)


def ds_head(a):
    """留守番からくりの 頭。まるい真ちゅうに、時計の文字盤の顔。原点は 首のつけ根、前は -Y"""
    lathe(a, [(.085, -.05), (.09, -.02), (.075, .0), (.085, .025)], GOLDD, n=28, line=.6)
    a.blob(.205, lambda P: np.where(P[:, 2:3] > .30, BRASS * 1.04, BRASS), (0, .01, .20), (1., .94, .96), 0, 5, line=1.)
    a.cyl(.168, .168, .05, GOLDD, (0, -.165, .195), (90, 0, 0), n=52, bevel=.012, line=.8)
    a.cyl(.148, .148, .03, MILK, (0, -.192, .195), (90, 0, 0), n=52, bevel=.006, line=.5)
    for i in range(12):                                                        # 文字盤の きざみ
        t = i * np.pi / 6
        a.box((.010, .006, .024 if i % 3 == 0 else .014), WOODD, (.127 * np.sin(t), -.209, .195 + .127 * np.cos(t)), (0, np.degrees(t), 0), 0, line=0)
    for s in (-1, 1):
        a.cyl(.036, .036, .014, INK, (s * .055, -.212, .222), (90, 0, 0), n=32, bevel=.004, line=.5)       # 目
        a.cyl(.045, .060, .05, GOLD, (s * .205, .01, .20), (0, 90 * s, 0), n=26, bevel=.01, line=.8)        # 耳の ねじ
        a.box((.012, .085, .016), INK, (s * .237, .01, .20), (35, 0, 0), .002, line=0)
        limb(a, [(s * .006, -.216, .150), (s * .040, -.216, .138), (s * .072, -.214, .156)], .0135, .004, WOODD, n=10, m=10, line=.5)   # 針の ひげ
    a.cyl(.011, .011, .012, GOLD, (0, -.214, .155), (90, 0, 0), n=18, line=.4)
    # 主人の 帽子
    a.blob(.212, C("4a5ac0"), (0, .03, .325), (1.02, 1.08, .42), .02, 4, 2, top=C("5f70d6"))
    lathe(a, [(.207, .285), (.212, .300), (.205, .315)], C("32408f"), (0, .012, 0), n=48, line=.6)
    a.blob(.150, C("32408f"), (0, -.170, .298), (1.05, .78, .13), 0, 4, line=.8)
    star(a, 0, -.196, .345, .042, GOLD, (-14, 0, 0), .02, .5)


def dsl_head(a):
    for s in (-1, 1):
        a.cyl(.024, .024, .008, C("ffc84a"), (s * .055, -.2215, .222), (90, 0, 0), n=26, line=0)
        a.blob(.008, WHITE2, (s * .055 + .008, -.227, .231), bump=0, sub=2, line=0)
