"""五彩の島: そめいろ村と、五彩の大水門の部品。python world_build.py public/models/goshiki.glb goshiki
gs_ は村、dw_ は水門の中、dwl_ は光る所（同じ場所に重ねる）。前は -Y。布と水の色を主役にして、かべは白、木は こげ茶にそろえる"""
import numpy as np

import world_build_ref as ref
from sea_kit import arch_door, cloth, glass, key, lathe, rope, sheet, stones


def setup(ns):
    global C, limb, WALL, WALL2, AI, AI2, TILE, TILE2, WOOD, WOODD, WOODL, ST, ST2, ST3, GOLD, GOLDD, CREAM, INK, RED, YEL, BLUE, GREEN, PURP, LACQ, AQUA, LEAF, LEAF2, PINK, IRON
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    WALL, WALL2, AI, AI2 = C("fdf6e6"), C("ecdfc4"), C("2f5f9e"), C("214878")
    TILE, TILE2 = C("3d78b4"), C("5596cc")
    WOOD, WOODD, WOODL = C("a8693c"), C("653c2a"), C("cd9458")
    ST, ST2, ST3 = C("9fb0bc"), C("8698a8"), C("bccad2")
    GOLD, GOLDD, CREAM, INK = C("f6bd3c"), C("cb8b26"), C("fff7e4"), C("222038")
    RED, YEL, BLUE, GREEN, PURP, LACQ = C("e4503c"), C("f8c63a"), C("3a86dc"), C("52b45c"), C("8a5cc4"), C("cf3c2e")
    AQUA, LEAF, LEAF2, PINK, IRON = C("6fe0ee"), C("3f9e58"), C("6cc46c"), C("f79ab8"), C("4c5a78")
    for f in (gs_house, gsl_house, gs_work, gsl_work, gs_gate, gs_rack, gs_rack2, gs_vat_r, gs_vat_y, gs_vat_b, gs_bridge, gs_plank, gs_banner, gs_stall, gs_lamp, gsl_lamp, gs_herb_r, gs_herb_y, gs_herb_b,
              dw_raft, dw_raft2, dw_base, dw_m0, dw_m1, dw_m2, dw_hand0, dw_hand1, dw_hand2, dw_mill, dw_millbox, dw_lily, dw_reed, dw_urn, dw_lamp, dwl_lamp, dw_spout, dw_gauge, dw_big, dw_bigdoor, dw_shell, dw_barrel):
        ns["asset"](f)


def roof(a, w, d, z, h, c1, c2, x=0, y=0, n=2.4):
    """そりのある 切妻。瓦の すじ いり"""
    for s in (-1, 1):
        sheet(a, lambda u, v: (x + (u - .5) * 2 * w, y + s * v * d, z + h * (1 - v) ** 1.4 + .26 * abs(2 * u - 1) ** 3 + .05 * np.cos((u - .5) * 2 * w * n * 2 * np.pi) * (v > .02)), 72, 10, lambda P: np.where(np.cos(P[:, 0:1] * n * 2 * np.pi) < -.25, c1, c2), angle=70, th=.15)
    p, q = (x - w * 1.02, y, z + h + .30), (x + w * 1.02, y, z + h + .30)
    limb(a, [p, (x - w * .5, y, z + h + .12), (x, y, z + h + .07), (x + w * .5, y, z + h + .12), q], .18, .18, AI2, n=14, m=12)
    for e in (p, q):
        a.blob(.25, GOLD, e, bump=0, sub=3, line=.7)


def noren(a, x, y, z, w, h, cols, k=4):
    """のれん。1枚ずつ 色がちがう"""
    a.cyl(.045, .045, w + .3, WOODD, (x - w / 2 - .15, y, z), (0, 90, 0), n=10)
    for i in range(k):
        c = cols[i % len(cols)]
        sheet(a, lambda u, v, i=i: (x - w / 2 + w / k * (i + .04 + .92 * u), y - .03 - .07 * np.sin(v * 2.4 + i), z - v * h), 5, 7, c, angle=70, th=.03, line=.6)
        sheet(a, lambda u, v, i=i: (x - w / 2 + w / k * (i + .04 + .92 * u), y - .045 - .07 * np.sin((.80 + v * .08) * 2.4 + i), z + .005 - (.80 + v * .08) * h), 5, 2, CREAM, angle=70, th=.045, line=0)


def body(a, w, d, h, z=.45):
    a.box((w + .7, d + .7, z + .3), stones(ST, ST2, ST3, .4, .8), (0, 0, z / 2 - .15), bevel=.12, seg=3)
    a.box((w, d, h), lambda P: np.where(P[:, 2:3] < z + h * .34, AI, np.where(P[:, 2:3] < z + h * .36, WOODD, WALL)), (0, 0, z + h / 2), bevel=.10, seg=3)
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2):
            a.cyl(.15, .14, h + .1, WOODD, (x, y, z - .05), n=14, line=.7)
    for s in (-1, 1):                                                          # 妻のかべと 家の紋（しずく）
        a.poly([(-d / 2, 0), (0, 1.55), (d / 2, 0)], .16, WALL2, (s * (w / 2 - .05), 0, z + h - .02), (0, 0, 90), bevel=.02, line=.5)
        a.cyl(.30, .30, .1, GOLD, (s * (w / 2 + .05), 0, z + h + .55), (0, 90 * s, 0), n=24, bevel=.03, line=.6)


def lattice(a, x, y, z, w, h):
    a.box((w + .2, .16, h + .2), WOODD, (x, y, z), bevel=.04)
    for i in range(5):
        a.box((.055, .22, h), WOODL, (x - w / 2 + w * (i + .5) / 5, y, z), bevel=.015, line=.4)


def gs_house(a):
    """そめいろ村の家。白かべに 藍のこし板、軒に 色とりどりの のれん"""
    body(a, 5.4, 3.7, 2.7)
    roof(a, 3.5, 2.75, 3.0, 1.9, TILE, TILE2)
    arch_door(a, .9, -1.9, .45, 1.25, 2.0, WOOD, WOODD, GOLD)
    noren(a, .9, -2.22, 2.72, 1.7, .85, (RED, YEL, GREEN, BLUE, PURP), 5)
    lattice(a, -1.45, -1.9, 1.95, 1.35, 1.0)
    a.box((1.7, .9, .3), ST3, (.9, -2.5, .15), bevel=.08, seg=3)
    a.cyl(.07, .07, 5.6, WOODL, (-2.8, -2.55, 2.72), (0, 90, 0), n=12)
    for i, c in enumerate((RED, PURP, YEL)):                                   # まどの下の 花ばち
        x = -1.9 + .46 * i
        lathe(a, [(.13, 0), (.19, .24), (.17, .26)], AI, (x, -2.14, 1.16), n=18, line=.6)
        a.blob(.17, LEAF, (x, -2.14, 1.47), bump=.15, sub=2, line=.5)
        for k in range(3):
            a.blob(.07, c, (x - .09 + .09 * k, -2.24, 1.55 + .05 * (k % 2)), bump=0, sub=2, line=.4)


def gsl_house(a):
    for i in range(5):
        glass(a, -1.45 - .54 + .27 * i, -2.0, 1.95, .09, col=C("ffe9a0"))


def gs_work(a):
    """染め場。前が ひらいた 大きな作業場。屋根の上に 染めた布が なびく"""
    a.box((8.6, 5.4, .5), stones(ST, ST2, ST3, .4, .9), (0, 0, .1), bevel=.12, seg=3)
    a.box((8.0, .3, 3.0), WALL, (0, 2.2, 1.8), bevel=.06)
    for s in (-1, 1):
        a.box((.3, 2.2, 3.0), lambda P: np.where(P[:, 2:3] < 1.4, AI, WALL), (s * 3.9, 1.2, 1.8), bevel=.06)
    for x in (-3.9, -1.3, 1.3, 3.9):
        a.cyl(.19, .17, 3.2, WOODD, (x, -2.1, .3), n=16)
        limb(a, [(x, -2.1, 2.7), (x, -2.35, 3.05), (x, -2.75, 3.3)], .11, .09, WOOD, n=6, m=8, line=.6)
    a.box((8.4, .26, .28), WOOD, (0, -2.1, 3.4), bevel=.06)
    roof(a, 4.9, 3.5, 3.4, 2.1, TILE, TILE2)
    noren(a, 0, -2.3, 3.2, 2.3, .95, (AI, AI2), 4)
    a.cyl(.42, .42, .1, CREAM, (0, -2.62, 3.95), (90, 0, 0), n=32, bevel=.03)
    for i, c in enumerate((RED, YEL, GREEN, BLUE, PURP)):                       # 五色の しずくの看板
        q = np.pi * .5 + i * 2 * np.pi / 5
        a.blob(.12, c, (.22 * np.cos(q), -2.72, 3.95 + .22 * np.sin(q)), (1, .5, 1), bump=0, sub=3, line=.5)
    for i, (x, c) in enumerate(((-2.7, RED), (-.9, YEL), (.9, BLUE), (2.7, PURP))):   # おくの かめ
        lathe(a, [(.40, 0), (.62, .3), (.66, .7), (.52, .98), (.56, 1.06)], WOODL, (x, .9, .35), n=28)
        a.cyl(.50, .50, .03, c, (x, .9, 1.405), n=28, line=0)
    for i, c in enumerate((RED, YEL, GREEN, BLUE, PURP, PINK)):                 # かべに たたんだ布
        a.box((.95, .42, .20), c, (-2.9 + 1.16 * i, 1.85, 2.2 + .0 * i), bevel=.07, seg=3, line=.7)
        a.box((.90, .42, .18), CREAM if i % 2 else c * .8, (-2.9 + 1.16 * i, 1.85, 2.41), bevel=.07, seg=3, line=.7)
    a.box((7.2, .6, .12), WOOD, (0, 1.85, 2.04), bevel=.03)


def gsl_work(a):
    for x in (-2.6, 2.6):
        a.blob(.17, C("fff0a8"), (x, -2.1, 2.85), (1, 1, 1.2), bump=0, sub=3, line=0)


def handwheel(a, r, col, loc, rot=(90, 0, 0), th=.10, spokes=6):
    loc = np.array(loc, float)
    a.tube(r, th, col, loc, rot, n=44, m=12)
    a.cyl(r * .2, r * .2, th * 3, GOLD, loc + (0, th * 1.5, 0), rot, n=24, bevel=.03)
    for i in range(spokes):
        q = i * 2 * np.pi / spokes
        p = np.array((np.cos(q), 0, np.sin(q)))
        limb(a, [loc + p * r * .15, loc + p * r * .6, loc + p * r], th * .62, th * .62, col, n=6, m=8, line=.6)
        a.blob(th * 1.45, GOLD, loc + p * r * 1.02, bump=0, sub=2, line=.6)


def gs_gate(a):
    """五彩の大水門。左が 水の出口（水路のはじまり）、右が 中へ入る戸。まるい やねの塔に、大きな輪"""
    sc = stones(ST, ST2, ST3, .55, 1.15)
    a.box((10.4, 4.0, 4.6), sc, (0, .9, 2.1), bevel=.25, seg=4)
    a.box((10.9, 4.5, .4), ST3, (0, .9, 4.5), bevel=.12, seg=3)
    t = np.linspace(0, np.pi, 17)
    def arch(x, r, h, y, th, c):
        a.poly([(-r, -.6)] + [(-r * np.cos(q), h + r * np.sin(q)) for q in t] + [(r, -.6)], th, c, (x, y, 0), bevel=.06)
    arch(-2.0, 1.95, 1.5, -1.0, .6, ST3); arch(-2.0, 1.6, 1.5, -1.05, .7, INK)                  # 水の出口
    for i in range(6):
        a.cyl(.07, .07, 2.9, IRON, (-3.25 + .5 * i, -1.36, -.3), n=10, line=.6)
    a.box((3.1, .14, .16), GOLDD, (-2.0, -1.4, 1.5), bevel=.04)
    arch(2.8, 1.5, 1.35, -1.0, .6, GOLDD)
    arch_door(a, 2.8, -1.25, .1, 2.3, 2.55, LACQ, WOODD, GOLD)
    for s in (-1, 1):
        a.cyl(.34, .30, .12, (RED, BLUE)[s > 0], (2.8 + s * .52, -1.42, 1.5), (90, 0, 0), n=24, bevel=.03)
    for i, c in enumerate((RED, YEL, GREEN, BLUE, PURP)):                       # 五色の 玉かざり
        a.blob(.24, c, (-3.9 + .95 * i * 2, -1.28, 3.85), (1, .7, 1), bump=0, sub=3)
    # まん中の塔と、水門をうごかす 大きな輪
    a.box((4.6, 3.6, 2.6), lambda P: np.where(P[:, 2:3] < 5.6, AI, WALL), (0, .9, 5.9), bevel=.12, seg=3)
    for s in (-1, 1):
        a.cyl(.2, .2, 2.7, WOODD, (s * 2.3, -.9, 4.6), n=14)
    roof(a, 3.3, 2.9, 7.1, 1.8, TILE, TILE2, 0, .9)
    handwheel(a, 1.15, LACQ, (0, -1.2, 5.95), th=.13, spokes=8)
    for s in (-1, 1):                                                          # 両わきの 門柱
        lathe(a, [(.95, -.5), (.95, .3), (.78, .5), (.72, 4.9), (.92, 5.1), (.92, 5.4), (.5, 5.75), (.12, 6.15)], sc, (s * 5.2, -.7, 0), n=30)
        a.blob(.30, GOLD, (s * 5.2, -.7, 6.3), bump=0, sub=3)


def gs_rack(a, cols=None):
    """物ほし。高い竿から 長い布が 風になびく"""
    cols = cols or (RED, CREAM, YEL, GREEN)
    for s in (-1, 1):
        limb(a, [(s * 2.5, 0, 0), (s * 2.46, 0, 1.9), (s * 2.5, 0, 3.9)], .12, .09, WOODL, n=8, m=12)
        a.box((.55, .55, .3), ST2, (s * 2.5, 0, .1), bevel=.09, seg=3)
        a.blob(.15, GOLD, (s * 2.5, 0, 3.98), bump=0, sub=2, line=.6)
    a.cyl(.07, .07, 5.5, WOODL, (-2.75, 0, 3.66), (0, 90, 0), n=12)
    for i, c in enumerate(cols):
        x = -2.15 + 1.13 * i
        L = (2.9, 2.5, 3.1, 2.7)[i]
        e = CREAM if c is not CREAM else AI
        sheet(a, lambda u, v, x=x, i=i, L=L: (x + .96 * u, -.10 - .16 * np.sin(v * 3.1 + i) * v - .07 * np.sin(u * 5 + v * 2), 3.66 - v * L), 9, 21, c, angle=75, th=.035)
        y = lambda v, i=i: -.10 - .16 * np.sin(v * 3.1 + i) * v
        for v in (.78, .86):
            sheet(a, lambda u, w, x=x, i=i, L=L, v=v: (x + .96 * u, -.10 - .16 * np.sin((v + w * .03) * 3.1 + i) * (v + w * .03) - .07 * np.sin(u * 5 + (v + w * .03) * 2) - .012, 3.665 - (v + w * .03) * L), 9, 2, e, angle=75, th=.05, line=0)
        if i % 2:
            a.tube(.20, .05, e, (x + .48, y(.42) - .05, 3.66 - .42 * L), (90, 0, 0), n=28, m=8, line=0)
        else:
            for k in range(3):
                a.cyl(.10, .10, .09, e, (x + .28 + .2 * k, y(.34 + .07 * (k % 2)) + .02, 3.66 - (.38 + .07 * (k % 2)) * L), (90, 0, 0), n=18, line=0)


def gs_rack2(a):
    gs_rack(a, (BLUE, PURP, CREAM, PINK))


def vat(a, c):
    """染めがめ。ふちに 布が かかる"""
    lathe(a, [(.55, 0), (.86, .28), (.96, .74), (.84, 1.08), (.92, 1.18), (.92, 1.27), (.80, 1.27)], WOODL, n=40)
    for z, q in ((.50, .935), (.86, .955)):
        a.tube(q, .05, CREAM, (0, 0, z), n=40, m=8, line=.6)
    a.cyl(.80, .80, .03, c, (0, 0, 1.255), n=40, line=0)
    a.tube(.42, .025, c * .55 + .45, (0, 0, 1.285), n=30, m=6, line=0)
    sheet(a, lambda u, v: ((u - .5) * .8, -.55 - .42 * np.sin(min(v * 2.2, 1.57)) - .03 * np.sin(u * 7), 1.34 - .95 * max(0, v - .35)), 7, 12, lambda P: np.where(P[:, 2:3] < .86, CREAM, c), angle=75, th=.035, line=.7)


def gs_vat_r(a): vat(a, RED)
def gs_vat_y(a): vat(a, YEL)
def gs_vat_b(a): vat(a, BLUE)


def gs_bridge(a):
    """水路の 太鼓橋。わたる向きは 前後（長さ5.4、はば3.2）。まん中の高さ .42"""
    f = lambda y: .46 * (1 - (y / 2.7) ** 2)
    for i in range(15):
        y = -2.52 + .36 * i
        a.box((3.2, .33, .15), (WOOD, WOODL)[i % 2], (0, y, f(y) - .03), (-np.degrees(np.arctan(-.92 * y / 7.29)) * 1.0, 0, 0), .035, line=.6)
    for s in (-1, 1):
        limb(a, [(s * 1.5, y, f(y) + .82) for y in np.linspace(-2.6, 2.6, 7)], .10, .10, LACQ, n=18, m=10)
        limb(a, [(s * 1.5, y, f(y) - .20) for y in np.linspace(-2.6, 2.6, 7)], .17, .17, WOODD, n=18, m=8)
        for y in (-2.6, -1.3, 0, 1.3, 2.6):
            a.cyl(.10, .10, 1.05, LACQ, (s * 1.5, y, f(y) - .1), n=14, line=.7)
            a.blob(.15, GOLD, (s * 1.5, y, f(y) + 1.02), (1, 1, 1.15), bump=0, sub=2, line=.6)


def gs_plank(a):
    """ほそい 板橋。わたる向きは 前後（長さ5.2、はば1.9）"""
    for i in range(5):
        a.box((.36, 5.2, .13), (WOOD, WOODL)[i % 2], (-.76 + .38 * i, 0, .06), bevel=.03, line=.6)
    for y in (-2.1, 0, 2.1):
        a.box((2.1, .2, .12), WOODD, (0, y, -.06), bevel=.03, line=.6)
    for s in (-1, 1):
        for y in (-2.2, 2.2):
            a.cyl(.10, .09, 1.0, WOODD, (s * .95, y, -.1), n=12, line=.7)
        rope(a, (s * .95, -2.2, .82), (s * .95, 2.2, .82), .035, CREAM, sag=.16)


def gs_banner(a):
    """村の のぼり。五色に そめわけた 長い布"""
    limb(a, [(0, 0, 0), (.03, 0, 2.4), (0, 0, 5.0)], .11, .07, WOODL, n=10, m=12)
    a.box((.6, .6, .3), ST2, (0, 0, .1), bevel=.1, seg=3)
    a.blob(.17, GOLD, (0, 0, 5.1), bump=0, sub=3, line=.6)
    a.cyl(.05, .05, 1.2, WOODL, (-.1, 0, 4.75), (0, 90, 0), n=10)
    pal = (RED, YEL, GREEN, BLUE, PURP)
    sheet(a, lambda u, v: (.10 + .92 * u, -.05 - .14 * np.sin(v * 5 + u * 2) * (.25 + v), 4.72 - 3.7 * v), 8, 31, lambda P: np.choose(np.clip(np.floor((4.72 - P[:, 2]) / .74 - .02).astype(int), 0, 4)[:, None], pal), angle=75, th=.035) if 0 else [sheet(a, lambda u, w, i=i: (.10 + .92 * u, -.05 - .14 * np.sin((i + w) + u * 2) * (.25 + (i + w) / 5), 4.72 - .74 * (i + w)), 8, 8, c, angle=75, th=.035) for i, c in enumerate(pal)]


def gs_stall(a):
    """染めもの屋の 屋台"""
    a.box((3.2, 1.2, .95), lambda P: np.where(P[:, 2:3] < .78, WOOD, WOODL), (0, 0, .5), bevel=.07, seg=3)
    for s in (-1, 1):
        for y in (-.5, .6):
            a.cyl(.08, .08, 2.7, WOODD, (s * 1.5, y, 0), n=12, line=.7)
    pal = (RED, CREAM, YEL, CREAM, BLUE, CREAM, PURP, CREAM)
    for i, c in enumerate(pal):
        sheet(a, lambda u, v, i=i: (((i + u) / 8 - .5) * 3.7, 1.0 - 2.2 * v, 2.95 - .75 * v ** 1.7 + .05 * np.sin(u * np.pi)), 7, 10, c, angle=70, th=.05)
    for i, c in enumerate((RED, GREEN, BLUE, YEL, PURP)):
        a.cyl(.15, .15, .62, c, (-1.15 + .55 * i, -.28, 1.13), (-90, 0, 0), n=18, bevel=.03, line=.7)
        a.cyl(.06, .06, .66, CREAM, (-1.15 + .55 * i, -.30, 1.13), (-90, 0, 0), n=12, line=.4)
    noren(a, 0, -.66, .86, 2.6, .52, (AI, AI2), 4)


def gs_lamp(a):
    """布ばりの 道あかり"""
    lathe(a, [(.36, 0), (.36, .18), (.22, .28), (.13, .5)], stones(ST, ST2, ST3, .2, .3), n=22)
    a.cyl(.09, .08, 1.3, WOODD, (0, 0, .4), n=12)
    lathe(a, [(.30, 1.62), (.34, 1.66), (.34, 1.72)], WOODD, n=24, line=.7)
    lathe(a, [(.52, 2.28), (.40, 2.38), (.14, 2.56), (.05, 2.68)], TILE, n=28)
    for i in range(4):
        q = i * np.pi / 2 + .78
        a.cyl(.03, .03, .6, WOODD, (.31 * np.cos(q), .31 * np.sin(q), 1.7), n=8, line=.5)


def gsl_lamp(a):
    lathe(a, [(.24, 1.72), (.30, 1.9), (.30, 2.1), (.25, 2.28)], C("fff0b0"), n=24, line=0)


def herb(a, c, kind):
    """染め草。光って 見つけやすい"""
    g = np.random.default_rng(kind + 3)
    for i in range(9):
        q, r = i * 2.4, .16 + .22 * g.random()
        h = .75 + .4 * g.random()
        p = np.array((np.cos(q) * r, np.sin(q) * r, 0))
        e = p * 2.1 + (0, 0, h)
        limb(a, [p * .4, p * 1.2 + (0, 0, h * .55), e], .035, .022, LEAF, n=6, m=7, line=.5)
        a.blob(.13, LEAF2, p * 1.9 + (0, 0, h * .5), (1.3, .7, .35), bump=0, sub=2, line=.5)
        if kind == 0:
            for k in range(5):
                u = k * 1.2566
                a.blob(.085, c, e + np.array((np.cos(u) * .1, np.sin(u) * .1, .03)), (1, 1, .6), bump=0, sub=2, line=.5)
            a.blob(.06, YEL, e + (0, 0, .07), bump=0, sub=2, line=.3)
        elif kind == 1:
            for k in range(4):
                a.blob(.12 - .018 * k, c, e + (0, 0, .11 * k), bump=.05, sub=2, line=.5)
        else:
            lathe(a, [(.02, -.14), (.10, -.08), (.12, .06), (.17, .14)], c, e, n=14, line=.6)


def gs_herb_r(a): herb(a, RED, 0)
def gs_herb_y(a): herb(a, YEL, 1)
def gs_herb_b(a): herb(a, BLUE, 2)


# ---- 水門の中
def raft(a, c, chain):
    """浮き橋。1マス。床の高さが原点。c=しるしの色（高い水の橋は 赤、まん中の水の橋は 黄）"""
    for i in range(7):
        a.box((.41, 2.96, .16), (WOOD, WOODL, WOOD)[i % 3], (-1.23 + .41 * i, 0, -.08), bevel=.04, seg=3, line=.6)
    for y in (-1.05, 1.05):
        a.box((2.96, .24, .14), WOODD, (0, y, .05), bevel=.05, seg=3, line=.6)
        for s in (-1, 1):
            a.blob(.07, GOLD, (s * 1.25, y, .14), bump=0, sub=2, line=.4)
    for s in (-1, 1):                                                          # 両わきの うき
        a.cyl(.32, .32, 2.8, c, (s * 1.28, 1.4, -.38), (90, 0, 0), n=24, bevel=.10)
        for y in (-.9, 0, .9):
            a.tube(.33, .045, CREAM, (s * 1.28, y, -.38), (90, 0, 0), n=24, m=6, line=.5)
    a.cyl(.46, .46, .05, c, (0, 0, .0), n=32, line=.5)
    a.cyl(.30, .30, .07, CREAM, (0, 0, .0), n=32, line=.4)
    if chain:
        for i in range(6):
            a.tube(.11, .035, IRON, (0, 1.3, -.5 - .2 * i), (90, 0, 90 * (i % 2)), n=14, m=6, line=.4)


def dw_raft(a): raft(a, RED, False)
def dw_raft2(a): raft(a, YEL, True)


def dw_base(a):
    """水門の輪の 台。前に 水かさの しるし、上に 輪（べつの部品）"""
    a.box((1.5, 1.1, .26), ST2, (0, 0, .11), bevel=.09, seg=3)
    a.box((1.15, .78, 1.0), stones(ST, ST2, ST3, .34, .6), (0, 0, .7), bevel=.12, seg=3, taper=.9)
    a.box((1.2, .84, .16), GOLDD, (0, 0, 1.24), bevel=.06, seg=3)
    a.cyl(.16, .13, .55, IRON, (0, .05, 1.25), n=18)
    a.box((.86, .10, .66), INK, (0, -.42, .70), (-3, 0, 0), .04)


def mark(a, lv):
    """水かさの しるし。水そうの絵に、水が どこまであるか"""
    c = (C("e8b45a"), C("f6dc4a"), C("4ac0f4"))[lv]
    h = (.10, .28, .50)[lv]
    a.box((.70, .05, .52), CREAM, (0, -.475, .70), (-3, 0, 0), .02, line=.4)
    a.box((.62, .06, h), BLUE, (0, -.50, .70 - .24 + h / 2), (-3, 0, 0), .01, line=.3)
    for i in range(3):
        a.box((.14, .075, .035), c if i == lv else ST2, (.25, -.52, .50 + .19 * i), (-3, 0, 0), .01, line=.3)


def dw_m0(a): mark(a, 0)
def dw_m1(a): mark(a, 1)
def dw_m2(a): mark(a, 2)


def dw_hand0(a): handwheel(a, .62, C("f08a3a"), (0, 0, 0), th=.085)
def dw_hand1(a): handwheel(a, .62, C("f4cc34"), (0, 0, 0), th=.085)
def dw_hand2(a): handwheel(a, .62, C("3a9cf0"), (0, 0, 0), th=.085)


def dw_mill(a):
    """水車。まわる所。じくは よこ（x）、原点は じく"""
    for s in (-1, 1):
        for r in (1.55, .85):
            a.tube(r, .10 if r > 1 else .07, WOOD, (s * .55, 0, 0), (0, 90, 0), n=56, m=10)
        for i in range(8):
            q = i * np.pi / 4
            limb(a, [(s * .55, 0, 0), (s * .55, np.cos(q) * .8, np.sin(q) * .8), (s * .55, np.cos(q) * 1.6, np.sin(q) * 1.6)], .07, .06, WOODL, n=6, m=8, line=.6)
    for i in range(16):
        q = i * np.pi / 8
        a.box((1.2, .46, .07), (WOODL, LACQ)[i % 4 == 0], (0, np.cos(q) * 1.66, np.sin(q) * 1.66), (np.degrees(q), 0, 0), .02, line=.6)
    a.cyl(.17, .17, 2.2, IRON, (-1.1, 0, 0), (0, 90, 0), n=20, bevel=.04)
    for s in (-1, 1):
        a.cyl(.30, .30, .16, GOLD, (s * .62 - .08, 0, 0), (0, 90, 0), n=24, bevel=.04)


def dw_millbox(a):
    """水車をささえる 石の台。じくの高さ 1.25"""
    for s in (-1, 1):
        a.box((.42, 1.1, 2.9), stones(ST, ST2, ST3, .5, .7), (s * 1.0, 0, -.1), bevel=.10, seg=3, taper=.8)
        a.box((.5, .8, .2), GOLDD, (s * 1.0, 0, 1.40), bevel=.05)


def dw_lily(a):
    """ひつじ草。水に うかぶ"""
    for i, (x, y, r, q) in enumerate(((0, 0, .58, .4), (.82, .30, .40, 2.2), (-.52, .74, .36, 4.0))):
        t = np.linspace(q + .28, q + 2 * np.pi - .28, 26)
        a.poly([(0, 0)] + [(r * np.cos(u), r * np.sin(u)) for u in t], .05, (LEAF, LEAF2, LEAF)[i], (x, y, .03), (-90, 0, 0), bevel=.012, line=.6)
    for k, (n, r, z, c) in enumerate(((8, .24, .10, PINK), (6, .15, .18, CREAM))):
        for i in range(n):
            q = i * 2 * np.pi / n + k * .3
            a.blob(.12, c, (np.cos(q) * r, np.sin(q) * r, z), (.9, .9, .8), bump=0, sub=2, line=.5)
    a.blob(.08, YEL, (0, 0, .28), bump=0, sub=2, line=.4)


def dw_reed(a):
    """水ぎわの がま と 草"""
    g = np.random.default_rng(6)
    for i in range(11):
        q, r, h = i * 2.4, .10 + .30 * g.random(), 1.0 + .9 * g.random()
        p = np.array((np.cos(q) * r, np.sin(q) * r, 0))
        e = p * (1.6 + g.random()) + (0, 0, h)
        limb(a, [p, p * 1.2 + (0, 0, h * .5), e], .045, .014 if i % 3 else .03, (LEAF, LEAF2)[i % 2], n=7, m=7, line=.5)
        if i % 3 == 0:
            a.cyl(.075, .075, .34, WOODD, e - (0, 0, .1), n=12, bevel=.035, line=.6)


def dw_urn(a):
    """五色の 水がめ"""
    for x, y, s, c in ((0, 0, 1, BLUE), (.78, -.22, .72, RED), (-.62, -.34, .62, YEL)):
        lathe(a, [(.30 * s, 0), (.52 * s, .30 * s), (.56 * s, .62 * s), (.36 * s, .98 * s), (.30 * s, 1.08 * s), (.38 * s, 1.18 * s), (.28 * s, 1.18 * s)], c, (x, y, 0), n=34)
        a.tube(.555 * s, .05 * s, CREAM, (x, y, .62 * s), n=34, m=8, line=.5)


def dw_lamp(a):
    """水の中でも きえない、ガラスの あかり柱"""
    lathe(a, [(.42, 0), (.42, .2), (.24, .34), (.17, 1.5), (.30, 1.66), (.30, 1.76)], stones(ST, ST2, ST3, .34, .4), n=24)
    lathe(a, [(.30, 2.36), (.34, 2.42), (.20, 2.58), (.05, 2.74)], GOLDD, n=24)
    for i in range(4):
        q = i * np.pi / 2
        a.cyl(.03, .03, .66, GOLDD, (.27 * np.cos(q), .27 * np.sin(q), 1.74), n=8, line=.5)


def dwl_lamp(a):
    lathe(a, [(.14, 1.76), (.25, 1.90), (.27, 2.08), (.20, 2.30), (.08, 2.38)], lambda P: np.where(P[:, 2:3] < 2.0, C("8af4ff"), C("e8ffff")), n=22, line=0)


def dw_spout(a):
    """かべから 水をはく、銅の大きな管"""
    a.cyl(.78, .78, .5, ST3, (0, .55, 1.9), (90, 0, 0), n=32, bevel=.08)
    a.cyl(.58, .58, 1.1, GOLDD, (0, .5, 1.9), (90, 0, 0), n=32, bevel=.05)
    a.tube(.58, .11, GOLD, (0, -.6, 1.9), (90, 0, 0), n=36, m=10)
    a.cyl(.48, .48, .04, INK, (0, -.60, 1.9), (90, 0, 0), n=32, line=0)
    for i in range(8):
        q = i * np.pi / 4
        a.blob(.06, GOLD, (.68 * np.cos(q), .04, 1.9 + .68 * np.sin(q)), bump=0, sub=2, line=.4)


def dw_gauge(a):
    """水かさの柱。水の中に立つ。上から 青・黄・だいだい の帯が、三つの水かさ。原点は 床の高さ"""
    a.cyl(.26, .22, 5.0, CREAM, (0, 0, -3.6), n=26, bevel=.04)
    for z, c in ((-.22, C("3a9cf0")), (-1.25, C("f4cc34")), (-2.45, C("f08a3a"))):
        a.cyl(.285, .285, .26, c, (0, 0, z - .13), n=26, bevel=.03, line=.7)
    for i in range(12):
        a.box((.16, .06, .035), INK, (0, -.25, .9 - .3 * i), line=0)
    a.cyl(.34, .30, .16, GOLDD, (0, 0, 1.38), n=26, bevel=.04)
    a.blob(.26, C("3a9cf0"), (0, 0, 1.78), (1, 1, 1.25), bump=0, sub=3)


def dw_big(a):
    """大水門の心ぞう部。おくの壁いっぱいの 門わくと、大きな輪"""
    sc = stones(ST, ST2, ST3, .6, 1.2)
    for s in (-1, 1):
        a.box((1.7, 1.7, 6.6), sc, (s * 4.4, 0, 3.2), bevel=.22, seg=4, taper=.9)
        a.box((2.0, 2.0, .5), GOLDD, (s * 4.4, 0, 6.5), bevel=.14, seg=3)
        a.blob(.55, (RED, BLUE)[s > 0], (s * 4.4, 0, 7.2), bump=0, sub=3)
    a.box((8.8, 1.3, 1.3), LACQ, (0, 0, 6.0), bevel=.2, seg=4)
    for i, c in enumerate((RED, YEL, GREEN, BLUE, PURP)):
        a.cyl(.36, .36, .16, GOLD, (-3 + 1.5 * i, -.60, 6.0), (90, 0, 0), n=28, bevel=.04)
        a.blob(.27, c, (-3 + 1.5 * i, -.78, 6.0), (1, .6, 1), bump=0, sub=3, line=.7)
    for s in (-1, 1):
        a.cyl(.16, .16, 5.6, IRON, (s * 2.9, -.55, .2), n=16)
        for k in range(9):
            a.tube(.19, .05, GOLDD, (s * 2.9, -.55, .6 + .6 * k), n=18, m=6, line=.4)


def dw_bigdoor(a):
    """せき止めている 大きな戸。上へ あがる"""
    for i in range(7):
        a.box((1.06, .4, 5.0), (WOOD, WOODL)[i % 2], (-3.18 + 1.06 * i, 0, 2.5), bevel=.08, seg=3)
    for z in (.9, 2.6, 4.3):
        a.box((7.5, .6, .36), IRON, (0, 0, z), bevel=.08, seg=3)
        for i in range(8):
            a.blob(.10, GOLD, (-3.3 + .94 * i, -.32, z), bump=0, sub=2, line=.4)
    a.cyl(1.05, 1.05, .2, CREAM, (0, -.32, 2.6), (90, 0, 0), n=48, bevel=.05)
    a.blob(.52, BLUE, (0, -.48, 2.45), (1, .35, 1), bump=0, sub=3)               # しずくの紋
    a.poly([(-.42, 0), (0, .95), (.42, 0)], .16, BLUE, (0, -.52, 2.68), bevel=.03, line=.7)


def dw_shell(a):
    """貝と 丸い石"""
    for i, (x, y, r, c) in enumerate(((0, 0, .30, PINK), (.46, .14, .20, CREAM), (-.36, .20, .18, YEL))):
        for k in range(7):
            q = -1.1 + 2.2 * k / 6
            limb(a, [(x, y - r * .5, .05), (x + np.sin(q) * r * .6, y + np.cos(q) * r * .4, r * .62), (x + np.sin(q) * r, y + np.cos(q) * r * .8, .08)], r * .17, r * .15, c, n=8, m=8, line=.5)
    for x, y, r in ((.2, -.42, .22), (-.5, -.28, .17), (.72, -.2, .14)):
        a.blob(r, ST, (x, y, r * .5), (1.2, 1, .75), bump=.06, sub=3)


def dw_barrel(a):
    """水に うく たる"""
    a.cyl(.42, .42, 1.1, WOODL, (-.55, 0, .12), (0, 90, 0), n=28, bevel=.06)
    for x in (-.40, 0, .40):
        a.tube(.43, .05, (RED, IRON, RED)[int(x / .4) + 1], (x, 0, .12), (0, 90, 0), n=28, m=8, line=.5)
