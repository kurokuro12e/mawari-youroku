"""家の中: 部屋5つと家具。python world_build.py public/models/home.glb home"""
import numpy as np
import bmesh

W, D, H = 8.4, 6.6, 3.1                                               # 部屋の幅・奥行き・高さ。まん中が原点、手前（-y）は あいている


def setup(g):
    C, asset, window = (g[k] for k in ("C", "asset", "window"))
    BEAM, STONE, STONE_D, RED, TEAL, PLUM, GOLD, WOOD, WOOD_D, LEAF, LEAF2, GLASS, CREAM = (g[k] for k in ("BEAM", "STONE", "STONE_D", "RED", "TEAL", "PLUM", "GOLD", "WOOD", "WOOD_D", "LEAF", "LEAF2", "GLASS", "CREAM"))
    INK = C("4a3440")

    def key(a, x, y, z, s, col=GOLD):
        a.tube(.24 * s, .075 * s, col, (x, y, z + .28 * s), (90, 0, 0), n=18, m=7, line=.6)
        a.box((.13 * s, .05, .72 * s), col, (x, y, z - .30 * s), bevel=.012, line=.6)
        for k, w in ((.0, .26), (.2, .20)):
            a.box((w * s, .05, .11 * s), col, (x + (w / 2 + .03) * s, y, z - (.60 - k) * s), bevel=.01, line=.5)

    def room(name, wall, dado, plank, plank2, rug, rug2, wins):
        def f(a):
            n = 11
            for i in range(n):                                       # 床板
                y = -D / 2 + D * (i + .5) / n
                for j in range(3):
                    w = W / 3
                    a.box((w - .02, D / n - .02, .12), plank if (i + j) % 2 else plank2, (-W / 2 + w * (j + .5) + (.0 if i % 2 else .0), y, -.06), bevel=.015, seg=1, line=0)
            a.box((W + .5, .30, .30), STONE, (0, -D / 2 - .12, -.13), bevel=.05)
            a.box((1.7, .75, .05), C("8a5a3c"), (0, -D / 2 + .42, .02), bevel=.015, line=.7)      # 出口のマット
            a.box((1.45, .52, .06), C("c98a4a"), (0, -D / 2 + .42, .025), bevel=.015, line=.3)
            for s, (sx, sy, x, y, r) in enumerate(((W, .22, 0, D / 2 + .11, 0), (.22, D, -W / 2 - .11, 0, 0), (.22, D, W / 2 + .11, 0, 0))):
                a.box((sx + (.44 if not s else 0), sy + 0, H), wall, (x, y, H / 2), bevel=.03, seg=1)
                k = .035
                a.box((sx if not s else .05, .05 if not s else sy, .92), dado, (x if not s else x - np.sign(x) * .12, y - .12 if not s else y, .46), bevel=.015, seg=1, line=.4)
                a.box((sx if not s else .09, .09 if not s else sy, .09), BEAM, (x if not s else x - np.sign(x) * .13, y - .13 if not s else y, .95), bevel=.02, seg=1, line=.7)
                a.box((sx + .5 if not s else .34, .34 if not s else sy + .1, .16), BEAM, (x, y, H + .05), bevel=.03, seg=1)
            for x in (-W / 2 + .06, W / 2 - .06):
                a.box((.20, .20, H), BEAM, (x, D / 2 - .06, H / 2), bevel=.03, line=.8)
                a.box((.24, .24, H + .1), BEAM, (x * 1.012, -D / 2 + .06, H / 2), bevel=.03, line=.9)
            for x in wins:
                window(a, x, D / 2 - .02, 1.95, .92, sill=False)
                for s in (-1, 1):
                    a.box((.26, .07, 1.25), rug, (x + s * .66, D / 2 - .10, 1.92), (0, s * 3, 0), .03, line=.7)
                a.cyl(.03, .03, 1.75, WOOD_D, (x - .875, D / 2 - .12, 2.58), (0, 90, 0), n=8, line=.6)
            for r, c in ((1.55, rug), (1.36, rug2), (1.12, rug)):
                a.cyl(r, r, .03 + (1.6 - r) * .02, c, (0, -.25, .0), n=48, line=.8 if r > 1.5 else 0)
        f.__name__ = f.__qualname__ = "room_" + name
        asset(f)

    room("inn", C("ffe9c4"), C("e9a860"), C("c98b52"), C("bf8049"), C("d9574a"), C("ffe0a8"), (-1.5, 1.5))
    room("hall", C("e4dcf6"), C("8f78c4"), C("a8764c"), C("9d6c44"), C("6c5aa8"), C("f0c65a"), (0,))
    room("smith", C("f0d8b0"), C("a86a3c"), C("8f8a9c"), C("9b96a8"), C("7d4f9e"), C("f2b638"), (2.4,))
    room("fumi", C("fbe6ea"), C("d98aa4"), C("d0a060"), C("c79556"), C("8a6cb8"), C("f9d9ec"), (-2.2, 1.0))
    room("cook", C("e0f2e2"), C("5fae8a"), C("d49a5c"), C("ca8f52"), C("e2573f"), C("fff0d0"), (1.6,))

    @asset
    def bed(a):
        a.box((1.25, 2.15, .34), WOOD, (0, 0, .24), bevel=.05)
        a.box((1.35, .14, 1.05), WOOD_D, (0, 1.06, .55), bevel=.06)
        a.box((1.35, .14, .62), WOOD_D, (0, -1.06, .34), bevel=.06)
        a.box((1.16, 1.98, .20), CREAM, (0, 0, .50), bevel=.08, seg=3)
        a.box((1.24, 1.38, .22), RED, (0, -.32, .56), bevel=.09, seg=3)
        a.box((1.26, .26, .24), CREAM, (0, .32, .57), bevel=.09, seg=3)
        a.box((.82, .42, .22), C("ffffff"), (0, .74, .68), (8, 0, 0), .09, seg=3)
        for x, y in ((-.3, -.1), (.3, -.35), (-.25, -.7)):
            a.cyl(.10, .10, .02, GOLD, (x, y, .67), n=16, line=.3)

    @asset
    def table(a):
        a.cyl(.78, .78, .10, WOOD, (0, 0, .66), n=32, bevel=.03)
        a.cyl(.16, .11, .62, WOOD_D, (0, 0, .04), n=14)
        a.cyl(.42, .30, .08, WOOD_D, (0, 0, 0), n=20, bevel=.02)
        a.cyl(.20, .25, .10, CREAM, (-.22, -.12, .76), n=18, bevel=.02, line=.6)         # 皿の だんご
        for k in range(3):
            a.blob(.085, C("8fd06a"), (-.30 + k * .08, -.12 + .05 * (k % 2), .90), bump=0, sub=2, line=.4)
        a.cyl(.10, .13, .20, TEAL, (.30, .14, .76), n=16, bevel=.02, line=.7)

    @asset
    def stool(a):
        a.cyl(.27, .27, .09, RED, (0, 0, .40), n=22, bevel=.035)
        for k in range(3):
            t = 2 * np.pi * k / 3
            a.cyl(.045, .04, .42, WOOD_D, (.17 * np.cos(t), .17 * np.sin(t), 0), n=8, line=.7)

    @asset
    def shelf(a):
        """本だな"""
        a.box((1.5, .42, 2.05), WOOD_D, (0, .06, 1.03), bevel=.04)
        cols = (RED, TEAL, GOLD, PLUM, C("4b9fd4"), CREAM, C("e88a3a"))
        for r in range(4):
            z = .12 + r * .48
            a.box((1.34, .10, .42), C("5a3626"), (0, -.12, z + .22), bevel=.01, line=0)
            x, i = -.62, r * 3
            while x < .54:
                w, h = .09 + .035 * ((i * 7) % 3), .28 + .035 * ((i * 5) % 4)
                if (i + r) % 7 == 5:
                    a.blob(.10, cols[i % 7], (x + .10, -.17, z + .12), bump=0, sub=2, line=.5)
                    x += .24
                else:
                    a.box((w, .20, h), cols[(i * 3 + r) % 7], (x + w / 2, -.18, z + h / 2), (0, 7 if i % 5 == 4 else 0, 0), .012, seg=1, line=.5)
                    x += w + .012
                i += 1
        a.box((1.62, .50, .10), WOOD, (0, .04, 2.08), bevel=.03)

    @asset
    def hearth(a):
        """だんろ"""
        a.box((1.75, .62, 1.35), STONE, (0, .05, .68), bevel=.07)
        a.box((1.95, .75, .16), WOOD_D, (0, 0, 1.42), bevel=.05)
        a.box((1.05, .60, 1.7), STONE, (0, .10, 2.25), bevel=.06)
        a.box((1.05, .16, .82), INK, (0, -.24, .46), bevel=.05, line=.6)
        for x in (-.28, .02, .30):
            a.cyl(.075, .075, .55, WOOD, (x - .2, -.42, .14 + .04 * (x > 0)), (0, 90, 14 * x * 10), n=10, bevel=.02, line=.6)
        for x, h, c in ((-.16, .46, C("ff7a2a")), (.14, .38, C("ff7a2a")), (0, .56, GLASS), (-.05, .30, C("fff3b0"))):
            a.cyl(.13, .005, h, c, (x, -.34 - .02 * (h < .4), .18), n=12, line=0)
        for x, z in ((-.7, .3), (.68, .55), (-.66, .95), (.7, 1.12)):
            a.box((.30, .05, .18), STONE_D, (x, -.28, z), bevel=.02, line=.5)
        a.cyl(.13, .16, .26, PLUM, (-.6, -.05, 1.50), n=14, bevel=.02, line=.7)
        key(a, .55, -.12, 1.85, .42)

    @asset
    def counter(a):
        a.box((2.6, .75, .92), WOOD, (0, 0, .46), bevel=.05)
        a.box((2.8, .92, .12), CREAM, (0, 0, .98), bevel=.04)
        for i in range(5):
            a.box((.42, .05, .66), C("c98a50"), (-1.0 + i * .5, -.38, .46), bevel=.02, line=.5)
        a.box((.62, .44, .07), C("fff8e6"), (-.6, -.05, 1.07), (0, 0, 8), .015, line=.6)              # 宿帳
        a.cyl(.05, .13, .06, GOLD, (.55, -.12, 1.04), n=16, line=.6)
        a.blob(.12, GOLD, (.55, -.12, 1.12), (1, 1, .8), 0, 2, line=.6)                               # よびりん
        a.blob(.035, RED, (.55, -.12, 1.23), bump=0, sub=1, line=.4)

    @asset
    def keywall(a):
        """かべいっぱいの鍵"""
        a.box((3.0, .10, 1.75), C("5b3a72"), (0, 0, 1.85), bevel=.04)
        a.box((3.16, .13, .10), GOLD, (0, 0, 2.74), bevel=.03, line=.7)
        a.box((3.16, .13, .10), GOLD, (0, 0, .96), bevel=.03, line=.7)
        cols = (GOLD, C("e8503c"), C("5fd0c0"), C("c9c6d6"), C("f39ab4"), C("8fb8ff"))
        for r in range(2):
            for i in range(6):
                x, z = -1.22 + i * .49, 2.30 - r * .82
                a.cyl(.03, .03, .12, WOOD_D, (x, -.02, z + .30), (90, 0, 0), n=8, line=.3)
                key(a, x, -.12, z, .50 + .06 * ((i + r) % 3), cols[(i + r * 2) % 6])

    @asset
    def anvil(a):
        """かなとこと、つち"""
        a.cyl(.40, .36, .52, WOOD, (0, 0, 0), n=18, bevel=.03)
        a.tube(.385, .035, STONE_D, (0, 0, .34), n=22, m=6, line=.4)
        a.box((.38, .30, .20), INK, (0, 0, .62), bevel=.04)
        a.box((.86, .34, .16), C("6d6a86"), (0, 0, .78), bevel=.04)
        a.cyl(.13, .02, .34, C("6d6a86"), (.42, 0, .78), (0, 90, 0), n=14)
        key(a, -.10, 0, .90, .34, C("ff8a3a"))
        a.box((.09, .62, .08), WOOD, (.18, -.05, .92), (0, 0, 24), .02, line=.6)
        a.box((.26, .16, .17), STONE_D, (.31, -.33, .95), (0, 0, 24), .03, line=.7)

    @asset
    def forge(a):
        """火の炉"""
        a.box((1.7, 1.0, .85), C("b0624a"), (0, 0, .42), bevel=.06)
        for r in range(3):
            for i in range(5):
                a.box((.29, .04, .19), C("c9785a") if (i + r) % 2 else C("9c523e"), (-.66 + i * .33, -.50, .17 + r * .25), bevel=.02, line=.4)
        a.cyl(.42, .48, .16, STONE_D, (0, -.05, .84), n=26, bevel=.03)
        for i in range(9):
            t = i * 2.4
            a.blob(.12, GLASS if i % 3 else C("ff6a2a"), (.24 * np.cos(t) * (i > 0), -.05 + .24 * np.sin(t) * (i > 0), 1.00), bump=.1, sub=1, seed=i, line=.2)
        a.box((1.25, .8, .14), STONE_D, (0, .12, 1.95), bevel=.04)
        a.cyl(.52, .24, .62, STONE_D, (0, .12, 1.98), n=20)
        a.cyl(.22, .22, .7, STONE, (0, .12, 2.5), n=16)
        for x in (-.55, .55):
            a.box((.10, .10, 1.1), INK, (x, .42, 1.38), bevel=.02, line=.7)

    @asset
    def bench2(a):
        """仕事机"""
        a.box((2.0, .82, .11), WOOD, (0, 0, .82), bevel=.03)
        for x in (-.88, .88):
            a.box((.12, .7, .80), WOOD_D, (x, 0, .40), bevel=.03)
        a.box((1.7, .06, .30), WOOD_D, (0, .32, .55), bevel=.02, line=.6)
        for i, c in enumerate((GOLD, TEAL, RED)):
            a.box((.34, .26, .10), C("7a5238"), (-.62 + i * .42, .16, .93), bevel=.02, line=.6)
            a.cyl(.05, .05, .05, c, (-.62 + i * .42, .14, .97), n=10, line=.4)
        a.cyl(.10, .12, .20, CREAM, (.72, .12, .88), n=14, bevel=.02, line=.6)
        for i, c in enumerate((RED, C("4b9fd4"), LEAF2)):
            a.cyl(.018, .018, .36, c, (.68 + i * .04, .12, .98), (6 - 7 * i, 5 * i, 0), n=6, line=.3)
        key(a, .15, -.18, .92, .3, GOLD)

    @asset
    def plant(a):
        a.cyl(.20, .27, .40, C("d9803a"), (0, 0, 0), n=18, bevel=.03)
        a.cyl(.29, .29, .07, C("c46e2c"), (0, 0, .37), n=18, bevel=.02, line=.7)
        a.blob(.36, LEAF2, (0, 0, .78), (1, 1, 1.05), .16, 3, 3, LEAF)
        for i in range(5):
            t = i * 1.26
            a.blob(.07, C("ff9ec4"), (.27 * np.cos(t), .27 * np.sin(t), .84 + .1 * (i % 2)), bump=0, sub=1, line=.4)

    @asset
    def stove(a):
        """かまどと なべ"""
        a.box((1.9, .85, .78), C("e8e2ee"), (0, 0, .39), bevel=.07)
        a.box((2.0, .95, .10), STONE_D, (0, 0, .82), bevel=.03)
        for x in (-.48, .48):
            a.box((.46, .06, .36), INK, (x, -.43, .36), bevel=.05, line=.5)
            a.cyl(.10, .005, .24, C("ff7a2a"), (x, -.45, .22), n=10, line=0)
            a.cyl(.07, .005, .15, GLASS, (x, -.47, .22), n=10, line=0)
        a.cyl(.28, .33, .34, C("c8493f"), (-.48, 0, .87), n=24, bevel=.04)
        a.cyl(.35, .30, .07, C("e2685a"), (-.48, 0, 1.21), n=24, bevel=.02, line=.7)
        a.blob(.06, GOLD, (-.48, 0, 1.31), bump=0, sub=1, line=.5)
        a.cyl(.30, .36, .16, INK, (.48, 0, .87), n=24, bevel=.03)
        for i in range(5):
            t = i * 1.257
            a.blob(.10, RED if i else GOLD, (.48 + .18 * np.cos(t) * (i > 0), .18 * np.sin(t) * (i > 0), 1.05), bump=0, sub=2, line=.5)

    @asset
    def larder(a):
        """びんと おなべの たな"""
        for z in (.55, 1.15, 1.75):
            a.box((1.7, .38, .08), WOOD, (0, 0, z), bevel=.02)
        for x in (-.82, .82):
            a.box((.09, .38, 2.0), WOOD_D, (x, 0, 1.0), bevel=.025)
        cs = (C("e23b32"), C("ffb02e"), C("8ed058"), C("5aa7e0"), PLUM, CREAM)
        for r, z in enumerate((.59, 1.19, 1.79)):
            for i in range(5):
                x = -.62 + i * .31
                if (i + r) % 3 == 0:
                    a.blob(.13, cs[(i + r) % 6], (x, 0, z + .13), (1, 1, .9), .04, 2, i, line=.5)
                else:
                    a.cyl(.10, .10, .22, cs[(i * 2 + r) % 6], (x, 0, z), n=14, bevel=.03, line=.6)
                    a.cyl(.075, .075, .06, WOOD, (x, 0, z + .22), n=12, line=.4)
        a.cyl(.26, .30, .42, WOOD, (-.45, 0, 0), n=14, bevel=.03)
        a.cyl(.26, .30, .42, C("d9b070"), (.35, 0, 0), n=14, bevel=.05)

    @asset
    def toys(a):
        """おもちゃ箱と つみき"""
        a.box((.95, .62, .42), C("4b9fd4"), (0, 0, .21), bevel=.05)
        a.box((1.05, .70, .09), C("fff0d0"), (0, 0, .43), bevel=.03)
        a.blob(.17, RED, (-.25, 0, .60), bump=0, sub=3, line=.7)
        a.tube(.171, .02, CREAM, (-.25, 0, .60), n=20, m=6, line=0)
        a.box((.20, .20, .20), GOLD, (.10, -.05, .57), (0, 0, 20), .03, line=.7)
        a.blob(.12, C("b98a5a"), (.32, .02, .60), bump=0, sub=2, line=.6)                 # くまの ぬいぐるみ
        a.blob(.10, C("c99a68"), (.32, -.02, .77), bump=0, sub=2, line=.6)
        for s in (-1, 1):
            a.blob(.04, C("b98a5a"), (.32 + s * .08, .0, .85), bump=0, sub=1, line=.5)
        for x, y, z, c, r in ((.78, -.25, .10, C("8ed058"), 10), (.80, -.24, .30, C("f39ab4"), -14), (1.05, -.05, .10, C("f2b638"), 30)):
            a.box((.20, .20, .20), c, (x, y, z), (0, 0, r), .025, line=.7)

    @asset
    def orrery(a):
        """六つ輪の ひな形"""
        a.cyl(.52, .42, .16, STONE, (0, 0, 0), n=28, bevel=.04)
        a.cyl(.16, .10, .62, STONE_D, (0, 0, .14), n=16, bevel=.02)
        a.tube(.62, .055, GOLD, (0, 0, 1.42), (90, 0, 0), n=40, m=9)
        a.tube(.22, .04, GOLD, (0, 0, 1.42), (90, 0, 0), n=26, m=8, line=.7)
        for i in range(6):
            t = np.radians(60 * i + 30)
            a.box((.05, .05, .42), GOLD, (.42 * np.cos(t), 0, 1.42 + .42 * np.sin(t)), (0, 90 - np.degrees(t), 0), .012, line=.5)
            a.blob(.115, RED if i % 2 else CREAM, (.62 * np.cos(t), 0, 1.42 + .62 * np.sin(t)), bump=0, sub=2, line=.7)

    @asset
    def lamp(a):
        """つりさげの灯り"""
        a.cyl(.02, .02, .55, BEAM, (0, 0, .42), n=6, line=.4)
        a.cyl(.30, .12, .20, TEAL, (0, 0, .26), n=20, bevel=.03)
        a.blob(.17, GLASS, (0, 0, .20), bump=0, sub=3, line=.5)

    @asset
    def frame(a):
        """絵: 塔と月"""
        a.box((1.05, .08, .80), GOLD, (0, 0, 0), bevel=.03)
        a.box((.90, .06, .65), C("33508f"), (0, -.03, 0), bevel=.01, line=.4)
        a.box((.90, .03, .16), C("4fa25a"), (0, -.065, -.24), bevel=.005, line=0)
        a.box((.13, .03, .36), CREAM, (-.12, -.07, -.03), bevel=.01, line=.4)
        a.cyl(.12, .005, .15, C("35a29a"), (-.12, -.07, .14), n=12, line=.4)
        a.cyl(.09, .09, .03, GLASS, (.25, -.055, .16), (90, 0, 0), n=20, line=0)
