"""里のみなみ通り（お金で育つ通り）の建物と、めぐり手の家の家具。python world_build.py public/models/town.glb town
前は -Y。tw_ は通り、mk_ は家具"""
import bmesh
import numpy as np


def setup(ns):
    global C, asset, limb, house, door, window, keysign
    asset, limb, house, door, window = (ns[k] for k in ("asset", "limb", "house", "door", "window"))
    C = lambda h: np.array(ns["C"](h), float)
    global WOOD, WOODD, WOODL, GOLD, GOLDD, GOLDL, ST, STD, RED, INK, CREAM, WHITE, TEAL, PLUM, BLUE, LEAF, LEAFL, SOIL, WATER, GLASS, NAVY, PINK
    WOOD, WOODD, WOODL = C("b97a45"), C("7d4b30"), C("d9a264")
    GOLD, GOLDD, GOLDL = C("f6be3a"), C("c98a24"), C("ffe28a")
    ST, STD = (C("c9c6d6"), C("b9b5ca"), C("d6d3e0"), C("aeaac2")), C("8f8ba6")
    RED, INK, CREAM, WHITE, TEAL, PLUM, BLUE = C("e2573f"), C("33223c"), C("fbeed0"), C("fffdf6"), C("35a29a"), C("7d62b8"), C("3f74cf")
    LEAF, LEAFL, SOIL, WATER, GLASS, NAVY, PINK = C("4fb04a"), C("8ad65c"), C("8a5a3a"), C("6fd0ea"), C("ffdf7a"), C("2f3f7e"), C("f58fb0")

    def keysign(a, x, y, z, s, col=None, t=.10, hole=True):
        """鍵の形（丸い頭と歯）"""
        col = GOLD if col is None else col
        a.tube(.24 * s, .075 * s, col, (x, y, z + .28 * s), (90, 0, 0), n=32, m=10, line=.7)
        a.box((.13 * s, t, .72 * s), col, (x, y, z - .30 * s), bevel=.03, line=.7)
        for k, w in ((.0, .26), (.2, .20)):
            a.box((w * s, t, .11 * s), col, (x + (w / 2 + .03) * s, y, z - (.60 - k) * s), bevel=.02, line=.6)
    globals()["keysign"] = keysign
    for f in (tw_lot, tw_pave, tw_lamp, tw_house, tw_bath, tw_field, tw_crop, tw_market, tw_cat, tw_yagura,
              mk_sofa, mk_horn, mk_tank, mk_fish, mk_plush, mk_scope, mk_clock, mk_rack, mk_gold, mk_nook):
        asset(f)


def lathe(a, prof, col, loc=(0, 0, 0), rot=(0, 0, 0), n=32, line=1., angle=50):
    """輪郭 [(半径, 高さ)] を ぐるりと回した形"""
    bm = bmesh.new()
    rows = [[bm.verts.new((max(r, .002) * np.cos(t), max(r, .002) * np.sin(t), z)) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)] for r, z in prof]
    for p, q in zip(rows, rows[1:]):
        for j in range(n):
            bm.faces.new((p[j], p[(j + 1) % n], q[(j + 1) % n], q[j]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    a.add(bm, col, loc, rot, angle=angle, line=line)


def awning(a, w, y0, z0, depth, c1, c2, n=8):
    """ふくらんだ縞の日よけ。前のふちは丸い波"""
    k = w / n
    for i in range(n):
        x, col = -w / 2 + k * (i + .5), c1 if i % 2 else c2
        bm = bmesh.new()
        rows = []
        for t in np.linspace(0, 1, 8):
            y, z = y0 - depth * t, z0 - .62 * t ** 1.8
            rows.append([bm.verts.new((x + s * k / 2, y, z + d)) for s, d in ((-1, 0), (0, .04), (1, 0), (1, -.05), (-1, -.05))])
        for p, q in zip(rows, rows[1:]):
            for j in range(5):
                bm.faces.new((p[j], p[(j + 1) % 5], q[(j + 1) % 5], q[j]))
        bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1])
        a.add(bm, col, angle=50, line=.8)
        a.cyl(k / 2, k / 2, .05, col, (x, y0 - depth + .02, z0 - .64), (90, 0, 0), n=20, bevel=.012, line=.7)


# ---------------------------------------------------------------- 通り
def tw_lot(a):
    """まだ何もない空き地。杭となわ、立て札"""
    P = [(-1.9, -1.4), (1.9, -1.4), (1.9, 1.4), (-1.9, 1.4)]
    for x, y in P:
        a.cyl(.10, .08, .86, WOOD, (x, y, 0), n=12, bevel=.03)
        a.tube(.10, .035, CREAM, (x, y, .62), n=16, m=6, line=.5)
    for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]):
        limb(a, [(x0, y0, .64), ((x0 + x1) / 2, (y0 + y1) / 2, .46), (x1, y1, .64)], .032, .032, CREAM, n=12, m=6, line=.6)
    a.cyl(.07, .06, 1.25, WOODD, (0, -1.1, 0), n=10)
    a.box((1.25, .12, .72), WOODL, (0, -1.18, 1.22), bevel=.05, seg=3)
    a.box((1.08, .05, .55), CREAM, (0, -1.245, 1.22), bevel=.03)
    a.poly([(-.26, 0), (.26, 0), (.26, .18), (0, .38), (-.26, .18)], .04, RED, (-.02, -1.285, 1.05), bevel=.01, line=.5)     # 家のしるし
    for i, (x, y) in enumerate(((-.9, .3), (.7, .6), (-.2, .9))):
        a.blob(.16 + .04 * i, ST[i], (x, y, .05), (1.2, 1, .7), seed=i, line=.7)


def tw_pave(a):
    """石だたみ。角の丸い石を ならべる"""
    g = np.random.default_rng(12)
    for j in range(5):
        y, x = -1.2 + .6 * j, -1.55 + (.28 if j % 2 else 0)
        while x < 1.5:
            w = float(g.uniform(.52, .78))
            a.box((w - .07, .53, .16), ST[int(g.integers(4))], (x + w / 2, y, -.015 + g.uniform(0, .012)), (0, 0, g.normal() * 1.2), .06, seg=3, line=.45)
            x += w


def tw_lamp(a):
    """通りのかざり柱。花のかごと、鍵のしるしの旗"""
    lathe(a, [(.24, 0), (.24, .10), (.15, .18), (.085, .30), (.075, 2.5), (.11, 2.56), (.06, 2.66)], WOODD, n=20)
    a.blob(.13, GOLD, (0, 0, 2.74), bump=0, sub=3, line=.7)
    limb(a, [(0, 0, 2.3), (.35, 0, 2.48), (.62, 0, 2.28)], .035, .03, WOODD, n=12, m=8, line=.6)
    lathe(a, [(.05, -.20), (.20, -.12), (.25, .02), (.25, .05)], WOOD, (.62, 0, 1.94), n=20, line=.7)
    for k in range(3):
        t = k * 2.1
        a.cyl(.01, .01, .32, CREAM, (.62 + .2 * np.cos(t), .2 * np.sin(t), 1.98), (0, 0, 0), n=6, line=.2)
    for i in range(9):
        t, r = i * 2.4, .05 + .05 * (i % 4)
        a.blob(.085, (RED, PINK, GOLDL, WHITE)[i % 4], (.62 + r * 1.3 * np.cos(t), r * 1.3 * np.sin(t), 2.05 + .05 * (i % 3)), sub=2, bump=.1, line=.5)
    for i in range(4):
        a.blob(.09, LEAF, (.62 + .2 * np.cos(i * 1.57 + .5), .2 * np.sin(i * 1.57 + .5), 2.0), (1, 1, .7), sub=2, line=.5)
    a.poly([(-.60, .78), (-.06, .78), (-.06, 0), (-.33, .16), (-.60, 0)], .035, BLUE, (0, 0, 1.52), bevel=.01, line=.7)
    a.box((.66, .06, .06), WOODD, (-.30, 0, 2.32), bevel=.02, line=.6)
    keysign(a, -.33, -.035, 1.98, .34, GOLD, .03)


def tw_house(a):
    """めぐり手の家: 青い屋根、鍵の看板、花のテラス"""
    house(a, 4.3, 3.7, 2.2, BLUE, 1.9, eave=.5)
    door(a, 0, -1.87, RED, 1.05, 1.68)
    a.cyl(.15, .15, .05, GOLDL, (0, -1.97, 1.62), (90, 0, 0), n=20, line=.6)
    for x in (-1.45, 1.45):
        window(a, x, -1.87, 1.56, .74)
    a.cyl(.52, .52, .12, NAVY, (0, -1.84, 3.28), (90, 0, 0), n=36, bevel=.03)
    a.tube(.52, .05, GOLD, (0, -1.92, 3.28), (90, 0, 0), n=36, m=8, line=.7)
    keysign(a, -.04, -1.99, 3.32, .64)
    a.poly([(-.95, 0), (.95, 0), (.72, .48), (-.72, .48)], .85, BLUE, (0, -2.28, 2.16), (-15, 0, 0), .05)          # 戸口のひさし
    for s in (-1, 1):
        limb(a, [(s * .74, -1.9, 1.84), (s * .78, -2.2, 1.92), (s * .78, -2.52, 2.16)], .045, .035, WOODD, n=8, m=8, line=.6)
    lathe(a, [(.30, 0), (.27, .75), (.34, .82), (.34, 1.0), (.24, 1.02)], ST[0], (1.25, .55, 3.35), n=20)                      # えんとつ
    for x in (-1.45, 1.45):                                                                                                  # 前の花だん
        a.box((1.25, .52, .34), WOOD, (x, -2.32, .18), bevel=.06, seg=3)
        for i in range(7):
            a.blob(.13 + .02 * (i % 2), (RED, GOLDL, PINK, WHITE)[(i * 3) % 4], (x - .46 + .155 * i, -2.34 + .09 * (-1) ** i, .48 + .05 * (i % 3)), sub=2, bump=.08, line=.5)
        for i in range(5):
            a.blob(.14, LEAF, (x - .42 + .21 * i, -2.30, .37), (1, 1, .8), sub=2, line=.5)
    a.box((.52, .44, .46), RED, (2.45, -1.95, 1.05), bevel=.10, seg=4)                                                       # ゆうびん受け
    a.box((.30, .03, .05), INK, (2.45, -2.175, 1.12), bevel=.01, line=.3)
    a.cyl(.06, .05, .85, WOODD, (2.45, -1.95, 0), n=10)


def tw_bath(a):
    """足湯: 石で組んだ湯ぶねと、かやの屋根"""
    g = np.random.default_rng(5)
    a.cyl(1.52, 1.52, .22, STD, (0, 0, 0), n=40, bevel=.04)
    a.cyl(1.36, 1.36, .10, WATER, (0, 0, .30), n=40, line=.4)
    for i in range(15):
        t = i / 15 * 2 * np.pi
        s = .27 + .05 * g.random()
        a.blob(s, ST[i % 4], (1.48 * np.cos(t), 1.48 * np.sin(t), .28), (1.12, 1.12, .92), seed=i, bump=.14, line=.8)
    for r, z in ((.55, .405), (.95, .402)):
        a.tube(r, .018, WHITE, (.1, -.1, z), n=36, m=6, line=0)
    for s in (-1, 1):
        a.box((.62, 3.0, .13), WOODL, (s * 2.02, 0, .50), bevel=.05, seg=3)
        for y in (-1.1, 1.1):
            a.box((.44, .18, .44), WOODD, (s * 2.02, y, .22), bevel=.04)
    for x in (-2.15, 2.15):
        for y in (-1.62, 1.62):
            a.cyl(.11, .10, 2.55, WOODD, (x, y, 0), n=14, bevel=.02)
    for y in (-1.62, 1.62):
        a.box((4.7, .17, .2), WOOD, (0, y, 2.46), bevel=.05)
    prof = [(2.85, -.35), (2.0, .22), (1.0, .82), (0, 1.25)]
    o = [(-x, z) for x, z in prof] + [(x, z) for x, z in prof[::-1][1:]]
    a.poly(o + [(x, z - .24) for x, z in o[::-1]], 4.3, C("c9924a"), (0, 0, 2.62), bevel=.07, seg=2)
    for y in (-1.4, -.5, .5, 1.4):
        a.poly([(x * 1.01, z + .03) for x, z in o] + [(x, z - .10) for x, z in o[::-1]], .10, C("a8713a"), (0, y, 2.62), bevel=.02, line=.5)
    a.cyl(.15, .15, 4.5, WOODD, (0, 2.25, 3.96), (90, 0, 0), n=14, bevel=.03)
    a.box((1.5, .05, .66), C("3a6fc0"), (0, -1.74, 2.06), bevel=.02, line=.8)                                                # のれん
    for x in (-.25, .25):
        a.box((.03, .06, .5), WHITE, (x, -1.75, 1.98), bevel=.01, line=.2)
    for k in (-1, 0, 1):                                                                                                     # ゆげのしるし
        limb(a, [(k * .16, -1.79, 1.88), (k * .16 + .06, -1.79, 2.0), (k * .16 - .05, -1.79, 2.12), (k * .16 + .03, -1.79, 2.24)], .028, .018, WHITE, n=12, m=6, line=.2)
    lathe(a, [(.16, 0), (.19, .24), (.17, .24), (.15, .06)], WOODL, (1.98, -.5, .57), n=18, line=.6)
    limb(a, [(-2.3, 0, 1.25), (-1.95, 0, 1.28), (-1.35, 0, 1.02)], .10, .09, LEAF, n=10, m=12, line=.8)                      # 竹の湯口
    a.tube(.10, .022, LEAFL, (-1.72, 0, 1.19), (0, 70, 0), n=14, m=6, line=.4)
    limb(a, [(-1.35, 0, 1.0), (-1.16, 0, .9), (-1.08, 0, .42)], .055, .08, WATER, n=12, m=10, line=.4)


def tw_field(a):
    """みのりの畑: うねと木のさく、かかし"""
    a.box((4.7, 3.5, .18), C("a06c44"), (0, 0, .04), bevel=.08, seg=3)
    for i in range(3):
        a.cyl(.36, .36, 4.0, SOIL, (-2.0, -1.05 + 1.05 * i, .06), (0, 90, 0), n=20, bevel=.10)
    for x in (-2.45, 2.45):
        for y in (-1.75, 0, 1.75):
            a.cyl(.085, .07, .82, WOOD, (x, y, 0), n=10, bevel=.02)
        for z in (.34, .62):
            a.box((.07, 3.6, .11), WOODL, (x, 0, z), bevel=.03, line=.7)
    for z in (.34, .62):
        a.box((4.9, .07, .11), WOODL, (0, 1.75, z), bevel=.03, line=.7)
    a.cyl(.05, .05, 1.9, WOODD, (1.85, 1.25, 0), n=10)                                                                       # かかし
    a.cyl(.045, .045, 1.5, WOODD, (1.10, 1.25, 1.30), (0, 90, 0), n=10)
    a.blob(.29, CREAM, (1.85, 1.22, 1.92), bump=0, line=.8)
    lathe(a, [(.50, 0), (.46, .04), (.22, .12), (.18, .36), (.02, .40)], GOLDD, (1.85, 1.22, 2.06), n=24, line=.8)
    a.box((.95, .28, .62), RED, (1.85, 1.24, 1.24), bevel=.10, seg=3, taper=.9)
    for s in (-1, 1):
        a.blob(.035, INK, (1.85 + s * .10, .945, 1.95), bump=0, sub=2, line=0)
    limb(a, [(1.76, .955, 1.83), (1.85, .935, 1.79), (1.94, .955, 1.83)], .014, .014, INK, n=8, m=6, line=0)


def tw_crop(a):
    """みのった作物（朝に みのる。とると消える）"""
    for i in range(6):                                                                                                       # りんごカブ
        x = -1.7 + .68 * i
        a.blob(.20, RED, (x, -1.05, .47), (1, 1, .92), bump=.03, line=.8)
        for k in (-1, 0, 1):
            limb(a, [(x, -1.05, .62), (x + k * .07, -1.03, .78), (x + k * .18, -1.0, .88)], .03, .045, LEAF, n=8, m=8, line=.5)
    for i in range(5):                                                                                                       # かぼちゃ
        x = -1.55 + .80 * i
        for k in range(7):
            t = k / 7 * 2 * np.pi
            a.blob(.15, C("f08a2c"), (x + .12 * np.cos(t), .12 * np.sin(t), .50), (1, 1, 1.05), bump=0, sub=2, line=.6)
        limb(a, [(x, 0, .62), (x, 0, .72), (x + .07, 0, .78)], .035, .025, LEAF, n=6, m=8, line=.5)
    for i in range(6):                                                                                                       # 青菜
        x = -1.75 + .56 * i
        for k in range(5):
            t = k / 5 * 2 * np.pi
            a.blob(.15, LEAFL if k % 2 else LEAF, (x + .12 * np.cos(t), 1.05 + .12 * np.sin(t), .50), (1, 1, 1.25), sub=2, line=.5)


def tw_market(a):
    """旅の市: 荷車をひらいた店。めずらしい品がならぶ"""
    a.box((3.3, 1.35, .22), WOOD, (0, 0, .72), bevel=.06, seg=3)
    for i in range(7):
        a.box((.40, .07, .48), (WOODL, WOOD)[i % 2], (-1.38 + .46 * i, -.68, 1.0), bevel=.03, line=.6)
    for s in (-1, 1):                                                                                                        # 車輪
        a.tube(.52, .075, WOODD, (s * 1.18, -.82, .54), (90, 0, 0), n=32, m=10, line=.9)
        a.cyl(.11, .11, .14, GOLD, (s * 1.18, -.76, .54), (90, 0, 0), n=16, bevel=.03, line=.6)
        for k in range(6):
            t = k / 6 * 2 * np.pi
            a.box((.065, .06, .42), WOODL, (s * 1.18 + .27 * np.cos(t), -.82, .54 + .27 * np.sin(t)), (0, 90 - np.degrees(t), 0), .02, line=.5)
    for x in (-1.58, 1.58):
        a.box((.11, .11, 2.1), WOODD, (x, -.60, 1.80), bevel=.03)
        a.box((.11, .11, 2.45), WOODD, (x, .60, 1.95), bevel=.03)
    awning(a, 3.6, .78, 3.16, 1.85, PLUM, CREAM, 9)
    a.box((3.5, 1.1, .10), CREAM, (0, -.05, 1.26), bevel=.04)
    for i in range(6):                                                                                                       # 品物: つぼ・玉・布・くだもの
        x = -1.38 + .55 * i
        if i % 3 == 0:
            lathe(a, [(.10, 0), (.19, .12), (.17, .28), (.08, .36), (.11, .42)], (TEAL, RED)[i // 3], (x, -.18, 1.30), n=20, line=.7)
        elif i % 3 == 1:
            for k in range(3):
                a.cyl(.085, .085, .46, (PINK, GOLD, BLUE)[k], (x - .10 + .10 * k, .05, 1.38 + .13 * (k == 1)), (90, 0, 0), n=14, bevel=.02, line=.6)
        else:
            lathe(a, [(.12, 0), (.24, .10), (.25, .13)], WOODL, (x, -.18, 1.30), n=20, line=.6)
            for k in range(5):
                t = k * 1.26
                a.blob(.09, (GOLD, RED, LEAFL)[k % 3], (x + .11 * np.cos(t), -.18 + .11 * np.sin(t), 1.47), bump=0, sub=2, line=.5)
    a.cyl(.34, .34, .07, GOLD, (0, -1.16, 2.94), (90, 0, 0), n=32, bevel=.02)
    a.cyl(.26, .26, .05, CREAM, (0, -1.22, 2.94), (90, 0, 0), n=32, line=.4)
    keysign(a, -.02, -1.29, 2.95, .34, PLUM, .03)
    for i, (x, y, s) in enumerate(((2.15, -.3, .62), (2.05, .55, .7), (-2.2, .2, .66))):                                     # 積み荷
        a.box((s, s, s), (WOODL, WOOD, WOODL)[i], (x, y, s / 2), (0, 0, 8 * i - 6), .05, seg=3)
        a.box((s * 1.03, s * .16, s * 1.03), WOODD, (x, y, s / 2), (0, 0, 8 * i - 6), .03, line=.5)


def tw_cat(a):
    """金のまねき狸: 大きな鍵をかかえる（オリジナルの福の像）"""
    lathe(a, [(1.0, 0), (1.0, .22), (.86, .30), (.86, .50), (.92, .56)], ST[0], n=36)
    a.tube(.90, .05, GOLDD, (0, 0, .42), n=36, m=8, line=.5)
    z = .55
    a.blob(.74, GOLD, (0, .05, z + .66), (1.0, .92, 1.0), bump=.02, sub=4)
    a.blob(.56, GOLDL, (0, -.25, z + .62), (1.0, .88, 1.05), bump=0, sub=4, line=.5)
    a.blob(.58, GOLD, (0, -.02, z + 1.62), (1.14, .96, .90), bump=.02, sub=4)
    for s in (-1, 1):
        a.blob(.19, GOLD, (s * .42, .02, z + 2.06), (1, .7, 1.1), bump=0, sub=3, line=.8)
        a.blob(.11, GOLDD, (s * .42, -.10, z + 2.05), (1, .5, 1.1), bump=0, sub=3, line=.3)
        a.blob(.20, GOLDD, (s * .25, -.45, z + 1.66), (1.15, .45, .85), bump=0, sub=3, line=.3)
        limb(a, [(s * .33, -.575, z + 1.66), (s * .25, -.60, z + 1.73), (s * .16, -.585, z + 1.67)], .026, .026, INK, n=10, m=8, line=0)
        a.blob(.24, GOLD, (s * .40, -.42, z + .14), (1, 1.25, .72), bump=0, sub=3)
    a.blob(.24, GOLDL, (0, -.50, z + 1.44), (1.15, .6, .75), bump=0, sub=3, line=.5)
    a.blob(.065, INK, (0, -.655, z + 1.50), (1.25, .7, .9), bump=0, sub=2, line=0)
    limb(a, [(-.09, -.635, z + 1.37), (0, -.645, z + 1.33), (.09, -.635, z + 1.37)], .016, .016, INK, n=8, m=6, line=0)
    limb(a, [(.58, -.05, z + 1.10), (.92, -.22, z + 1.36), (.80, -.34, z + 1.90)], .18, .15, GOLD, n=14, m=14)               # まねく手
    a.blob(.19, GOLD, (.79, -.36, z + 1.95), (1, .9, 1.05), bump=0, sub=3, line=.8)
    limb(a, [(-.58, -.05, z + 1.06), (-.74, -.44, z + .84), (-.30, -.70, z + .76)], .18, .15, GOLD, n=14, m=14)              # 鍵をかかえる手
    keysign(a, -.10, -.80, z + .86, 1.15, RED, .13)
    a.tube(.50, .07, RED, (0, -.03, z + 1.20), (8, 0, 0), n=32, m=10, line=.7)
    a.blob(.10, WHITE, (0, -.55, z + 1.13), bump=0, sub=3, line=.6)
    lathe(a, [(.62, 0), (.60, .04), (.30, .14), (.22, .34), (.02, .42)], C("e0743a"), (0, .05, z + 2.08), (-8, 0, 0), n=28)  # 笠
    limb(a, [(0, .6, z + .3), (.35, 1.0, z + .45), (.55, 1.0, z + .95)], .20, .13, GOLDD, n=12, m=12)                        # しっぽ


def tw_yagura(a):
    """花火やぐら: はしごと、大筒が三本"""
    for x in (-1, 1):
        for y in (-1, 1):
            limb(a, [(x * 1.35, y * 1.2, 0), (x * 1.18, y * 1.04, 1.5), (x * 1.02, y * .9, 3.0)], .11, .09, WOODD, n=10, m=10)
    for z, k in ((.9, 1.25), (2.0, 1.12)):
        for s in (-1, 1):
            a.box((2 * k, .10, .12), WOOD, (0, s * k * .89, z), bevel=.03, line=.7)
            a.box((.10, 1.8 * k, .12), WOOD, (s * k, 0, z), bevel=.03, line=.7)
    a.box((2.7, 2.45, .18), WOODL, (0, 0, 3.02), bevel=.06, seg=3)
    for i in range(12):
        t = i / 12 * 4
        k, u = int(t), (t % 1) * 2 - 1
        x, y = ((u * 1.25, -1.13), (1.25, u * 1.13), (-u * 1.25, 1.13), (-1.25, -u * 1.13))[k]
        a.cyl(.05, .05, .55, RED, (x, y, 3.08), n=10, line=.7)
    for s in (-1, 1):
        a.box((2.62, .09, .10), RED, (0, s * 1.13, 3.62), bevel=.03, line=.7)
        a.box((.09, 2.36, .10), RED, (s * 1.25, 0, 3.62), bevel=.03, line=.7)
    for i, (x, c) in enumerate(((-.62, TEAL), (0, NAVY), (.62, RED))):
        h = 1.05 + .28 * (i == 1)
        lathe(a, [(.27, 0), (.25, h * .9), (.30, h * .92), (.30, h), (.20, h), (.19, h * .6)], c, (x, .1, 3.1), (-6, 7 * (i - 1), 0), n=24)
        for z in (.28, .66):
            a.tube(.265, .035, GOLD, (x + .0016 * (i - 1) * z * 70, .1 + z * .10, 3.1 + z), (-6, 7 * (i - 1), 0), n=24, m=8, line=.5)
    for s in (-1, 1):
        a.box((.09, .12, 3.5), WOOD, (s * .32, -1.62, 1.56), (-14, 0, 0), .03, line=.8)
    for k in range(8):
        a.cyl(.04, .04, .64, WOODL, (-.32, -2.0 + .1 * k, .25 + .40 * k), (0, 90, 0), n=8, line=.6)
    a.poly([(-.62, 0), (.62, 0), (.62, .5), (-.62, .5)], .05, CREAM, (0, -1.28, 2.42), bevel=.02, line=.7)
    for k in range(8):                                                                                                       # 花火のしるし
        t = k / 8 * 2 * np.pi
        a.box((.05, .04, .15), (RED, GOLD)[k % 2], (.15 * np.cos(t), -1.32, 2.67 + .15 * np.sin(t)), (0, 90 - np.degrees(t), 0), .01, line=.2)


# ---------------------------------------------------------------- 家具
def mk_sofa(a):
    c, d = C("e8705a"), C("c9523f")
    a.box((2.1, .92, .40), d, (0, 0, .30), bevel=.14, seg=4)
    for x in (-.5, .5):
        a.box((.98, .82, .26), c, (x, -.06, .55), bevel=.12, seg=4)
    a.box((2.0, .34, .80), c, (0, .36, .82), (-9, 0, 0), .15, seg=4)
    for s in (-1, 1):
        a.box((.32, .98, .68), c, (s * 1.02, -.02, .48), bevel=.15, seg=4)
        for y in (-.34, .34):
            a.cyl(.05, .07, .14, WOODD, (s * .92, y, 0), n=10)
    a.box((.46, .20, .46), GOLDL, (-.62, .06, .86), (-16, 12, 0), .10, seg=4)
    a.box((.42, .20, .42), BLUE, (.60, .06, .85), (-16, -10, 0), .10, seg=4)
    for x in (-.5, .5):
        a.blob(.04, GOLD, (x, .135, .95), bump=0, sub=2, line=.4)


def mk_horn(a):
    """ちくおんき。大きな花の形のラッパ"""
    a.box((1.0, .78, .62), WOODD, (0, 0, .33), bevel=.06, seg=3)
    a.box((.84, .05, .44), WOOD, (0, -.39, .33), bevel=.03)
    a.box((.92, .74, .34), WOOD, (0, 0, .82), bevel=.06, seg=3)
    a.cyl(.05, .05, .05, GOLD, (0, -.40, .33), (90, 0, 0), n=12, line=.5)
    a.cyl(.31, .31, .05, INK, (-.04, -.04, 1.0), n=32, line=.5)
    a.cyl(.10, .10, .055, RED, (-.04, -.04, 1.0), n=20, line=.2)
    limb(a, [(.36, .24, 1.0), (.38, .34, 1.34), (.20, .30, 1.56), (-.02, .05, 1.62)], .05, .09, GOLDD, n=18, m=12, line=.8)
    prof = [(.08, 0), (.10, .18), (.17, .36), (.31, .52), (.52, .62), (.55, .63), (.50, .60), (.30, .48), (.15, .32), (.06, .2)]
    bm = bmesh.new()
    n = 48
    rows = []
    for i, (r, z) in enumerate(prof):
        w = np.clip((r - .15) * 2.2, 0, 1)
        rows.append([bm.verts.new((r * (1 + .09 * w * np.cos(8 * t)) * np.cos(t), r * (1 + .09 * w * np.cos(8 * t)) * np.sin(t), z)) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)])
    for p, q in zip(rows, rows[1:]):
        for j in range(n):
            bm.faces.new((p[j], p[(j + 1) % n], q[(j + 1) % n], q[j]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    a.add(bm, GOLD, (0, .05, 1.58), (62, 0, -8), angle=70)
    limb(a, [(.50, 0, .84), (.64, 0, .84), (.64, -.02, .70), (.74, -.04, .70)], .028, .028, GOLDD, n=12, m=8, line=.5)


def mk_tank(a):
    """大きな水そう。水草と岩（魚は mk_fish）"""
    a.box((2.0, .82, .56), WOODD, (0, 0, .30), bevel=.06, seg=3)
    for x in (-.5, .5):
        a.box((.86, .05, .40), WOOD, (x, -.41, .30), bevel=.03, line=.7)
        a.blob(.04, GOLD, (x * .3, -.45, .30), bump=0, sub=2, line=.4)
    a.box((1.9, .74, 1.02), C("58bfe2"), (0, .03, 1.10), bevel=.03, line=.5)
    a.box((1.82, .05, .92), C("9fe6f6"), (0, -.335, 1.10), bevel=.02, line=.2)
    a.box((1.84, .09, .14), C("f2d9a0"), (0, -.34, .68), bevel=.03, line=.2)
    for i, (x, h) in enumerate(((-.76, .55), (-.60, .38), (.70, .62), (.54, .40), (.84, .34))):
        limb(a, [(x, -.37, .70), (x + .07, -.375, .70 + h * .4), (x - .06, -.37, .70 + h * .75), (x + .03, -.37, .70 + h)], .035, .012, (LEAF, LEAFL)[i % 2], n=14, m=8, line=.3)
    for i, (x, r) in enumerate(((-.28, .13), (-.12, .09), (.30, .11))):
        a.blob(r, (ST[0], PINK, ST[3])[i], (x, -.37, .74), (1.1, .5, .9), seed=i, line=.4)
    for z in (.58, 1.64):
        a.box((2.02, .84, .10), GOLDD, (0, 0, z), bevel=.03, line=.8)
    for x in (-.97, .97):
        a.box((.08, .84, 1.0), GOLDD, (x, 0, 1.11), bevel=.02, line=.8)


def mk_fish(a):
    """水そうの魚。前の面のすぐ前を およぐ"""
    for i, (x, z, s, c) in enumerate(((-.34, 1.28, 1, C("ff8a3a")), (.30, 1.05, -1, WHITE), (.02, 1.44, 1, C("ffd24a")))):
        a.blob(.12, c, (x, -.405, z), (1.35, .35, .85), bump=0, sub=3, line=.5)
        a.poly([(0, 0), (-.13 * s, .10), (-.10 * s, 0), (-.13 * s, -.10)][::s], .035, c, (x - .14 * s, -.405, z), bevel=.01, line=.4)
        a.blob(.02, INK, (x + .09 * s, -.452, z + .02), bump=0, sub=2, line=0)
        if c is WHITE:
            a.blob(.06, RED, (x, -.43, z + .04), (1, .35, .8), bump=0, sub=2, line=0)


def mk_plush(a):
    """ひざより大きい、ふかふかの ぬいぐるみ（まる耳のたぬき）"""
    b, l, d = C("c98a5a"), C("fff0d8"), C("7a4a34")
    a.blob(.42, b, (0, .03, .42), (1, .92, 1), bump=.03, sub=4)
    a.blob(.31, l, (0, -.14, .40), (1, .85, 1.05), bump=0, sub=4, line=.4)
    a.blob(.40, b, (0, -.02, 1.04), (1.16, .96, .92), bump=.03, sub=4)
    for s in (-1, 1):
        a.blob(.13, b, (s * .31, 0, 1.36), (1, .7, 1), bump=0, line=.8)
        a.blob(.075, PINK, (s * .31, -.07, 1.36), (1, .6, 1), bump=0, line=.2)
        a.blob(.13, d, (s * .18, -.32, 1.07), (1.1, .45, .95), bump=0, line=.2)
        a.blob(.045, INK, (s * .17, -.385, 1.08), bump=0, sub=2, line=0)
        a.blob(.016, WHITE, (s * .17 + .015, -.425, 1.10), bump=0, sub=2, line=0)
        a.blob(.15, b, (s * .25, -.36, .15), (1, 1.2, .9), bump=0, line=.8)
        a.blob(.085, PINK, (s * .25, -.50, .17), (1, .4, 1), bump=0, line=.2)
        a.blob(.13, b, (s * .42, -.10, .62), (.8, .8, 1.35), bump=0, line=.8)
    a.blob(.15, l, (0, -.36, .96), (1.2, .55, .8), bump=0, line=.4)
    a.blob(.045, INK, (0, -.455, 1.0), (1.3, .7, .9), bump=0, sub=2, line=0)
    a.tube(.29, .055, RED, (0, -.02, .76), (6, 0, 0), n=28, m=8, line=.6)
    for s in (-1, 1):
        a.blob(.10, RED, (s * .10, -.32, .73), (1.2, .5, .85), bump=0, sub=3, line=.5)


def mk_scope(a):
    """望遠鏡。三本足と真ちゅうの筒"""
    for k in range(3):
        t = np.radians(90 + 120 * k)
        limb(a, [(0, 0, 1.02), (.24 * np.cos(t), .24 * np.sin(t), .52), (.48 * np.cos(t), .48 * np.sin(t), 0)], .045, .035, WOODD, n=8, m=8, line=.7)
    a.tube(.25, .025, GOLDD, (0, 0, .52), n=24, m=6, line=.5)
    a.blob(.12, GOLDD, (0, 0, 1.08), bump=0, line=.7)
    r = (-52, 0, 20)
    lathe(a, [(.085, -.62), (.085, -.40), (.115, -.40), (.115, .15), (.15, .15), (.15, .72), (.19, .74), (.19, .86), (.14, .86)], BLUE, (0, 0, 1.20), (52, 0, 18), n=28, angle=40)
    for z, q in ((-.40, .13), (.15, .165), (.74, .20)):
        t = np.radians(52)
        u = np.radians(18)
        d = np.array([np.sin(t) * np.sin(u), -np.sin(t) * np.cos(u), np.cos(t)])
        a.tube(q, .028, GOLD, tuple(np.array([0, 0, 1.20]) + d * z), (52, 0, 18), n=28, m=8, line=.5)


def mk_clock(a):
    """からくり時計。文字ばんは太陽と月"""
    a.box((.92, .50, .22), WOODD, (0, 0, .11), bevel=.05)
    a.box((.78, .42, 1.55), WOOD, (0, 0, .98), bevel=.06, seg=3)
    a.box((.98, .54, .84), WOODD, (0, 0, 1.98), bevel=.08, seg=3)
    a.poly([(-.60, 0), (.60, 0), (.34, .32), (0, .48), (-.34, .32)], .56, RED, (0, 0, 2.36), bevel=.05)
    a.blob(.09, GOLD, (0, 0, 2.90), bump=0, line=.6)
    a.cyl(.33, .33, .05, CREAM, (0, -.27, 1.98), (90, 0, 0), n=36, line=.5)
    a.cyl(.33, .33, .052, NAVY, (0, -.2705, 1.98), (90, 0, 0), n=36, line=0) if False else None
    a.tube(.34, .035, GOLD, (0, -.31, 1.98), (90, 0, 0), n=36, m=8, line=.6)
    for k in range(12):
        t = k / 12 * 2 * np.pi
        a.blob(.02 if k % 3 else .032, INK if k % 3 else RED, (.26 * np.sin(t), -.325, 1.98 + .26 * np.cos(t)), bump=0, sub=2, line=0)
    a.box((.035, .02, .20), INK, (.05, -.335, 2.06), (0, 30, 0), .008, line=0)
    a.box((.03, .02, .25), INK, (-.10, -.345, 2.03), (0, -62, 0), .008, line=0)
    a.box((.50, .04, 1.0), C("5a3424"), (0, -.20, .98), bevel=.03, line=.6)
    a.cyl(.014, .014, .62, GOLD, (.07, -.235, .82), (0, -7, 0), n=8, line=.2)
    a.cyl(.14, .14, .04, GOLD, (.10, -.22, .76), (90, 0, 0), n=28, bevel=.01, line=.5)
    for s in (-1, 1):
        a.blob(.05, GOLDL, (s * .18, -.23, 1.30), (1, .6, 1.6), bump=0, sub=2, line=.3)


def mk_rack(a):
    """鍵かざりの棚。六本の鍵が さがる"""
    a.box((2.1, .34, .18), WOODD, (0, 0, .10), bevel=.05)
    for s in (-1, 1):
        a.box((.16, .26, 2.0), WOOD, (s * .96, 0, 1.06), bevel=.05, seg=3)
        a.blob(.11, GOLD, (s * .96, 0, 2.14), bump=0, line=.6)
    a.box((1.9, .10, 1.7), C("f3dcae"), (0, .06, 1.10), bevel=.03, line=.5)
    for z in (1.92, 1.08):
        a.box((1.86, .20, .12), WOOD, (0, -.04, z), bevel=.04, line=.8)
    for i, c in enumerate((RED, GOLD, TEAL, PLUM, BLUE, PINK)):
        x, z = -.58 + .58 * (i % 3), 1.86 if i < 3 else 1.02
        a.cyl(.02, .02, .12, GOLDD, (x, -.10, z), (90, 0, 0), n=8, line=.4)
        keysign(a, x - .02, -.18, z - .30, .62, c, .06)


def mk_gold(a):
    """黄金の大鍵。台座の上で ひかる"""
    lathe(a, [(.66, 0), (.66, .16), (.52, .22), (.50, .46), (.58, .52), (.58, .62)], PLUM, n=36)
    a.tube(.55, .04, GOLD, (0, 0, .56), n=36, m=8, line=.5)
    a.blob(.40, C("c03a4c"), (0, 0, .66), (1.15, 1.15, .36), bump=.02, line=.7)
    a.cyl(.115, .115, 1.18, GOLD, (0, 0, .74), n=20, bevel=.03)
    for z, w in ((.84, .42), (1.10, .32)):
        a.box((w, .17, .17), GOLD, (w / 2 + .05, 0, z), bevel=.05, seg=3)
    a.tube(.15, .045, GOLDD, (0, 0, 1.56), n=24, m=8, line=.6)
    a.tube(.15, .045, GOLDD, (0, 0, 1.84), n=24, m=8, line=.6)
    a.tube(.40, .105, GOLD, (0, 0, 2.34), (90, 0, 0), n=44, m=14)
    for k in range(6):                                                                                                       # 六つ玉
        t = k / 6 * 2 * np.pi + np.pi / 6
        a.blob(.115, (RED, C("6fd0ea"), LEAFL, PLUM, PINK, WHITE)[k], (.40 * np.cos(t), -.05, 2.34 + .40 * np.sin(t)), bump=0, sub=3, line=.5)
    a.blob(.15, RED, (0, 0, 2.34), (1, .6, 1), bump=0, line=.6)
    for s in (-1, 1):
        limb(a, [(s * .46, 0, 2.02), (s * .78, .05, 2.2), (s * .80, .05, 2.62)], .07, .015, GOLDL, n=14, m=10, line=.6)


def mk_nook(a):
    """木のつくえと、家具の帳面"""
    a.box((1.5, .78, .12), WOODL, (0, 0, .86), bevel=.05, seg=3)
    for x in (-.62, .62):
        for y in (-.28, .28):
            a.cyl(.055, .07, .82, WOODD, (x, y, 0), n=12)
    a.box((.60, .07, .30), WOOD, (.32, -.34, .66), bevel=.03, line=.7)
    a.blob(.035, GOLD, (.32, -.395, .66), bump=0, sub=2, line=.4)
    for s in (-1, 1):
        a.box((.34, .46, .05), WHITE, (-.24 + s * .165, -.06, .955), (0, s * -5, 0), .02, line=.5)
    a.box((.72, .50, .03), RED, (-.24, -.06, .935), bevel=.01, line=.6)
    lathe(a, [(.07, 0), (.10, .05), (.05, .16), (.06, .18)], TEAL, (.46, .12, .92), n=18, line=.6)
    limb(a, [(.46, .12, 1.06), (.52, .10, 1.26), (.64, .04, 1.42)], .012, .035, WHITE, n=10, m=8, line=.5)
