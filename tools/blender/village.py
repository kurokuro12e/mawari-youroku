"""里のにぎわい: 屋台・花屋・旗かざり・長いす・花だん・物干し・鍵屋・荷車・掲示板。world_build.py から読まれる"""
import numpy as np
import bmesh

KEYCOL = ("e2573f", "f2b638", "35a29a", "7d62b8", "fbeed0")


def setup(g):
    C, asset, house, door, window, Asm = (g[k] for k in ("C", "asset", "house", "door", "window", "Asm"))
    WALL, WALL2, BEAM, STONE, STONE_D, RED, TEAL, PLUM, GOLD, WOOD, WOOD_D, LEAF, LEAF2, LEAF3, GLASS, CREAM = (g[k] for k in ("WALL", "WALL2", "BEAM", "STONE", "STONE_D", "RED", "TEAL", "PLUM", "GOLD", "WOOD", "WOOD_D", "LEAF", "LEAF2", "LEAF3", "GLASS", "CREAM"))
    cols = [C(h) for h in KEYCOL]

    def keysign(a, x, y, z, s, col=GOLD, t=.10):
        """鍵のしるし（丸い頭と歯）"""
        a.tube(.24 * s, .075 * s, col, (x, y, z + .28 * s), (90, 0, 0), n=22, m=8, line=.7)
        a.box((.13 * s, t, .72 * s), col, (x, y, z - .30 * s), bevel=.03, line=.7)
        for k, w in ((.0, .26), (.2, .20)):
            a.box((w * s, t, .11 * s), col, (x + (w / 2 + .03) * s, y, z - (.60 - k) * s), bevel=.02, line=.6)

    def awning(a, w, y0, z0, depth, c1, c2, n=8):
        """ふくらんだ縞の日よけ。前のふちは丸い波形"""
        k = w / n
        for i in range(n):
            x, col = -w / 2 + k * (i + .5), c1 if i % 2 else c2
            bm = bmesh.new()
            rows = []
            for t in np.linspace(0, 1, 7):
                y, z = y0 - depth * t, z0 - .62 * t ** 1.8
                rows.append([bm.verts.new((x + s * k / 2, y, z + d)) for s, d in ((-1, 0), (0, .035), (1, 0), (1, -.05), (-1, -.05))])
            for p, q in zip(rows, rows[1:]):
                for j in range(5):
                    bm.faces.new((p[j], p[(j + 1) % 5], q[(j + 1) % 5], q[j]))
            bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1])
            a.add(bm, col, angle=50, line=.8)
            a.cyl(k / 2, k / 2, .05, col, (x, y0 - depth + .02, z0 - .64), (90, 0, 0), n=16, bevel=.012, line=.7)

    def counter(a, w):
        for x in (-w / 2 + .08, w / 2 - .08):
            a.box((.11, .11, 2.35), WOOD_D, (x, -.62, 1.18), bevel=.025)
            a.box((.11, .11, 2.75), WOOD_D, (x, .62, 1.38), bevel=.025)
        a.box((w, .95, .72), WOOD, (0, -.18, .40), bevel=.05)
        for i in range(5):
            a.box((.05, .03, .62), WOOD_D, (-w / 2 + w * (i + .5) / 5, -.665, .40), bevel=.01, line=.4)
        a.box((w + .2, 1.12, .12), CREAM, (0, -.20, .80), bevel=.04)

    @asset
    def stall_apple(a):
        """りんごあめの屋台"""
        counter(a, 2.6)
        awning(a, 2.9, .72, 2.86, 1.75, RED, CREAM)
        a.box((2.3, .10, .52), CREAM, (0, -1.02, 2.62), (-8, 0, 0), .05)
        for i in range(3):                                         # 看板のりんごあめ
            a.blob(.15, RED, (-.62 + i * .62, -1.12, 2.68), bump=0, sub=2, line=.6)
            a.box((.045, .05, .22), WOOD_D, (-.62 + i * .62, -1.10, 2.47), bevel=.01, line=.4)
        for j, y in enumerate((-.52, -.24, .04)):                  # 台にならぶ飴
            for i in range(7):
                x = -.98 + i * .325 + (j % 2) * .06
                a.cyl(.014, .014, .20, CREAM, (x, y, .84 + j * .05), n=6, line=.2)
                a.blob(.092, C("e23b32") if (i + j) % 4 else C("ffb02e"), (x, y, 1.08 + j * .06), bump=0, sub=2, line=.5)
        a.cyl(.20, .17, .34, C("5d5a7e"), (.95, .38, .86), n=14, bevel=.03)

    @asset
    def stall_flower(a):
        """花屋の屋台"""
        counter(a, 2.4)
        awning(a, 2.7, .72, 2.86, 1.7, C("f39ab4"), CREAM)
        rng = np.random.default_rng(3)
        pots = [(-.85, -.42), (-.28, -.50), (.30, -.44), (.86, -.50), (-.55, .02), (.05, .04), (.62, .0)]
        fc = [C("f0705f"), C("ffd04a"), C("c9a4f0"), C("fffaf0"), C("ff9ec4")]
        for i, (x, y) in enumerate(pots):
            a.cyl(.13, .17, .22, (C("d9803a"), TEAL, CREAM)[i % 3], (x, y, .85), n=14, bevel=.02, line=.7)
            a.blob(.19, LEAF2, (x, y, 1.13), (1, 1, .8), .1, 2, i, LEAF, line=.6)
            for k in range(5):
                t = 2 * np.pi * k / 5 + i
                a.blob(.075, fc[i % 5], (x + .13 * np.cos(t), y + .13 * np.sin(t), 1.24 + rng.uniform(-.03, .06)), bump=0, sub=1, line=.4)
        for x, c in ((-1.62, C("ff9ec4")), (1.62, C("ffd04a"))):    # 足もとの桶
            a.cyl(.26, .30, .40, WOOD, (x, -.55, 0), n=14, bevel=.03)
            a.tube(.285, .03, WOOD_D, (x, -.55, .22), n=18, m=6, line=.4)
            a.blob(.30, LEAF2, (x, -.55, .55), (1, 1, .7), .1, 2, 5, LEAF)
            for k in range(7):
                t = 2 * np.pi * k / 7
                a.blob(.095, c, (x + .20 * np.cos(t), -.55 + .20 * np.sin(t), .74 + .05 * (k % 2)), bump=0, sub=1, line=.4)

    @asset
    def mast(a):
        """旗かざりの柱。てっぺんに金の鍵"""
        a.cyl(.20, .17, .22, STONE, (0, 0, 0), n=14, bevel=.04)
        a.cyl(.075, .055, 3.75, WOOD_D, (0, 0, .15), n=12)
        a.blob(.12, GOLD, (0, 0, 3.94), bump=0, sub=2, line=.7)
        keysign(a, 0, 0, 4.55, .62)
        for i, c in enumerate((RED, CREAM)):                        # 縦のぼり
            a.box((.44, .035, .68), c, (.30, 0, 2.95 - i * .66), bevel=.012, line=.7)
        a.box((.56, .05, .05), WOOD_D, (.27, 0, 3.32), bevel=.015, line=.6)

    @asset
    def bunting(a):
        """柱から柱へ わたす旗。長さ 6.28"""
        L, z0, sag = 6.28, 3.62, .62
        f = lambda t: z0 - sag * (1 - (2 * t - 1) ** 2)
        for i in range(16):
            t0, t1 = i / 16, (i + 1) / 16
            x0, x1, a0, a1 = (t0 - .5) * L, (t1 - .5) * L, f(t0), f(t1)
            a.box((np.hypot(x1 - x0, a1 - a0) + .01, .03, .03), C("6b4a3a"), ((x0 + x1) / 2, 0, (a0 + a1) / 2), (0, -np.degrees(np.arctan2(a1 - a0, x1 - x0)), 0), .008, line=.4)
        n = 11
        for i in range(n):
            t = (i + .5) / n
            x, z, c = (t - .5) * L, f(t), cols[i % 5]
            a.poly([(-.19, 0), (.19, 0), (.15, -.24), (0, -.42), (-.15, -.24)], .035, c, (x, 0, z - .01), (6 * np.sin(i * 2.1), 0, 0), .01, line=.7)

    @asset
    def bench(a):
        for x in (-.68, .68):
            a.box((.12, .46, .42), STONE_D, (x, 0, .21), bevel=.04)
            a.box((.09, .09, .62), WOOD_D, (x, .24, .72), (-10, 0, 0), .02, line=.7)
        for y in (-.14, .12):
            a.box((1.75, .23, .08), WOOD, (0, y, .46), bevel=.03)
        for z in (.70, .92):
            a.box((1.75, .06, .16), WOOD, (0, .20 + (z - .7) * .18 + .04, z), (-10, 0, 0), .025)

    @asset
    def flowerbed(a):
        """れんがで囲んだ花だん 2.2m"""
        for i in range(9):
            a.box((.25, .16, .20), C("cf7f58") if i % 2 else C("e09a6c"), (-1.04 + i * .26, -.42, .09), bevel=.035, line=.6)
            a.box((.25, .16, .20), C("e09a6c") if i % 2 else C("cf7f58"), (-1.04 + i * .26, .42, .09), bevel=.035, line=.6)
        for s in (-1, 1):
            a.box((.16, .75, .20), C("cf7f58"), (s * 1.16, 0, .09), bevel=.035, line=.6)
        a.box((2.2, .78, .14), C("8a5a3c"), (0, 0, .07), bevel=.02, line=0)
        fc = [C("f0705f"), C("ffd04a"), C("ff9ec4"), C("fffaf0"), C("c9a4f0")]
        for i in range(8):
            for j in range(2):
                x, y = -.95 + i * .27 + .08 * j, -.17 + .34 * j
                a.blob(.14, LEAF2, (x, y, .22), (1, 1, .8), .1, 1, i + j, LEAF, line=.4)
                a.blob(.095, fc[(i + 2 * j) % 5], (x, y - .02, .36 + .05 * ((i + j) % 2)), (1, 1, .7), 0, 2, line=.5)
                a.blob(.04, GOLD if (i + 2 * j) % 5 != 1 else WOOD_D, (x, y - .05, .42 + .05 * ((i + j) % 2)), bump=0, sub=1, line=.2)

    @asset
    def laundry(a):
        for x in (-1.5, 1.5):
            a.cyl(.06, .05, 1.95, WOOD_D, (x, 0, 0), n=10)
            a.box((.50, .07, .07), WOOD_D, (x, 0, 1.82), (0, 0, 90), .02, line=.6)
        a.cyl(.03, .03, 3.2, WOOD, (-1.6, 0, 1.90), (0, 90, 0), n=8, line=.6)
        for x, w, h, c in ((-.95, .62, .92, CREAM), (-.22, .52, .60, C("4b9fd4")), (.42, .52, .74, C("f3a34a")), (1.05, .50, .62, C("f39ab4"))):
            bm = bmesh.new()
            r = [[bm.verts.new((x - w / 2 + w * u, .06 * np.sin(v * 5 + u * 6) * v + o, 1.90 - h * v)) for u in np.linspace(0, 1, 7)] for v in np.linspace(0, 1, 7) for o in (.0,)]
            k = [[bm.verts.new((q.co.x, q.co.y + .03, q.co.z)) for q in row] for row in r]
            for m, fl in ((r, 0), (k, 1)):
                for p, q in zip(m, m[1:]):
                    for j in range(6):
                        fc = (p[j], q[j], q[j + 1], p[j + 1])
                        bm.faces.new(fc[::-1] if fl else fc)
            for j in range(6):
                bm.faces.new((r[-1][j], k[-1][j], k[-1][j + 1], r[-1][j + 1]))
                bm.faces.new((r[0][j + 1], k[0][j + 1], k[0][j], r[0][j]))
                for s in (0, 6):
                    bm.faces.new((r[j][s], k[j][s], k[j + 1][s], r[j + 1][s]) if s else (r[j + 1][s], k[j + 1][s], k[j][s], r[j][s]))
            a.add(bm, c, angle=70, line=.8)
        a.cyl(.26, .32, .30, WOOD, (.2, -.55, 0), n=14, bevel=.03)

    @asset
    def cart(a):
        """やさいをつんだ荷車"""
        a.box((1.5, .95, .10), WOOD, (0, 0, .62), bevel=.03)
        for y in (-.47, .47):
            a.box((1.55, .07, .28), WOOD_D, (0, y, .78), bevel=.025)
        for x in (-.75, .75):
            a.box((.07, .95, .28), WOOD_D, (x, 0, .78), bevel=.025)
        for y in (-.56, .56):
            a.tube(.42, .055, WOOD_D, (-.15, y, .44), (90, 0, 0), n=26, m=8)
            for t in (0, 60, 120):
                a.box((.78, .05, .06), WOOD, (-.15, y, .44), (0, t, 0), .015, line=.5)
            a.blob(.09, GOLD, (-.15, y, .44), bump=0, sub=2, line=.5)
            a.box((1.1, .07, .07), WOOD_D, (1.2, y * .7, .60), (0, 6, 0), .02, line=.6)
        rng = np.random.default_rng(8)
        for i in range(15):
            x, y = -.55 + .27 * (i % 5), -.28 + .28 * (i // 5)
            c = (C("ff8a3a"), C("e8503c"), C("8ed058"), C("f6d25a"))[i % 4]
            a.blob(.17, c, (x, y, .86 + rng.uniform(0, .08)), (1, 1, .86), .04, 2, i, line=.6)
            a.cyl(.02, .015, .08, LEAF2, (x, y, 1.0), n=6, line=.2)

    @asset
    def board(a):
        """里の掲示板"""
        for x in (-.72, .72):
            a.box((.12, .12, 1.75), WOOD_D, (x, 0, .87), bevel=.03)
        a.box((1.5, .10, .95), WOOD, (0, 0, 1.15), bevel=.03)
        a.poly([(-1.0, 0), (0, .34), (1.0, 0), (1.0, -.12), (0, .20), (-1.0, -.12)], .55, RED, (0, 0, 1.80), bevel=.03)
        for x, z, w, h, c, t in ((-.42, 1.26, .42, .50, CREAM, 3), (.12, 1.18, .40, .56, C("ffe9a8"), -4), (.52, 1.30, .28, .34, C("cfeee2"), 5), (-.42, .85, .34, .22, C("ffd3d8"), -3)):
            a.box((w, .03, h), c, (x, -.065, z), (0, t, 0), .008, line=.4)
            a.blob(.03, RED, (x, -.09, z + h * .4), bump=0, sub=1, line=.2)
            for k in range(3 if h > .3 else 1):
                a.box((w * .66, .012, .025), C("8f7f8a"), (x, -.085, z + h * .16 - k * .10), (0, t, 0), 0, line=0)

    @asset
    def keysmith(a):
        """鍵屋: 大きな鍵の看板"""
        house(a, 3.8, 3.4, 2.2, C("e08a2e"), 1.8, wall=WALL2)
        door(a, -.95, -1.72, C("7d4f9e"), .95, 1.6)
        window(a, .85, -1.72, 1.55, .78)
        a.cyl(.62, .62, .12, C("5b3a72"), (0, -1.70, 3.05), (90, 0, 0), n=26, bevel=.03)
        keysign(a, -.04, -1.86, 3.08, .74)
        a.box((.55, .55, 1.3), STONE, (1.2, .6, 3.7), bevel=.06)
        a.box((.70, .70, .18), STONE_D, (1.2, .6, 4.35), bevel=.05)
        for i, c in enumerate((TEAL, RED, PLUM)):                    # 軒にさがる鍵
            a.cyl(.012, .012, .34, BEAM, (.3 + i * .55, -2.05, 2.16), n=6, line=.2)
            keysign(a, .3 + i * .55, -2.05, 1.98, .34, c, .06)
