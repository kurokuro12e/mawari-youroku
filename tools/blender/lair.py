"""野の強い妖の「ねぐら」。からくり四機が、草の上に ぽつんと立たないように。正面は -y。python world_build.py public/models/lair.glb lair"""
import bmesh
import numpy as np
from den import disc, ringtiles
from dungeon import boulder
from ruins import cog
from town import lathe


def setup(ns):
    global C, limb
    C = lambda h: np.array(ns["C"](h), float)
    limb = ns["limb"]
    global GOLD, IRON, IROND, IRONL, STONE, STONED, STONEL, RED, CREAM, WOOD, WOODD, EMB, EMBL, STEEL, STEELL
    GOLD, IRON, IROND, IRONL = C("f0b43c"), C("56607e"), C("343a56"), C("8894b6")
    STONE, STONED, STONEL = C("a8a2b4"), C("7a7490"), C("cfc9d6")
    RED, CREAM, WOOD, WOODD = C("d8452c"), C("fff4dc"), C("8a4e36"), C("5e3230")
    EMB, EMBL, STEEL, STEELL = C("ff8a2a"), C("ffd65a"), C("93a4c8"), C("eef4ff")
    for f in (lr_hizan, lr_koga, lr_itoguri, lr_hizuchi, glow_hizuchi):
        ns["asset"](f)


def floor(a, r, cols, rim):
    """石だたみ。地面の うねりに そわせるので、うすく、下に 根を のばす"""
    disc(a, r, rim, .02, .6, 72, .05)
    ringtiles(a, ((r * .36, r * .66, 10, 0), (r * .68, r - .16, 16, .5)), cols, .10)
    disc(a, r * .34, cols[0], .10, .2, 48, .05)


def arc(n, r, lo=18, hi=162):
    for i in range(n):
        t = np.radians(lo + (hi - lo) * i / (n - 1))
        yield i, r * np.cos(t), r * np.sin(t), t


def sword(a, x, y, h, lean, turn, w=.30, col=None):
    """地に つきたった 大太刀。ひし形の断面で、先へ 細く そる"""
    bm, rows = bmesh.new(), []
    c, s = np.cos(turn), np.sin(turn)
    for u in np.linspace(0, 1, 18):
        z = -.5 + (h + .5) * u
        k = w * (1 if u < .82 else max(.03, (1 - u) / .18) ** .75)
        o = .34 * h * .35 * u ** 2
        q = [(-k * .5, 0), (-k * .05, .055), (k * .5, 0), (-k * .05, -.055)]
        rows.append([bm.verts.new((x + lean[0] * u * h + (o + p) * c - d * s, y + lean[1] * u * h + (o + p) * s + d * c, z)) for p, d in q])
    for p, q in zip(rows, rows[1:]):
        for i in range(4):
            bm.faces.new((p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]))
    bm.faces.new(rows[0])
    bm.faces.new(rows[-1])
    a.add(bm, lambda P: STEEL + (STEELL - STEEL) * np.clip(P[:, 2:3] / h, 0, 1), angle=30, line=.9)
    a.cyl(w * .62, w * .62, .10, GOLD, (x, y, .42), (0, 0, 0), n=20, bevel=.03)


def lr_hizan(a):
    """刃の丘: 切れ目の入った 岩と、おうぎに ならぶ 大太刀"""
    floor(a, 3.3, (C("b4bccf"), C("9aa4bc"), C("c6cddc")), STONED)
    for i, x, y, t in arc(7, 3.7):
        u = np.sin(t)
        sword(a, x, y, 2.3 + 2.4 * u ** 2, (.16 * np.cos(t), .07), 0 if x < 0 else np.pi, .36 + .12 * u)
        boulder(a, (STONE, STONED, STONEL)[i % 3], (x * 1.03, y * 1.03, .05), (.72, .62, .55 + .2 * u), 30 + i)
        if i in (1, 5):                                                       # 赤い さげお
            s = np.sign(x)
            limb(a, [(x, y - .24, .5), (x + s * .3, y - .4, .9), (x + s * .75, y - .45, .5), (x + s * .9, y - .5, -.02)], .07, .045, RED, 16, 8, .6)
    for s in (-1, 1):                                                         # まっぷたつの 岩
        boulder(a, STONEL, (s * 3.15, -1.3, .12), (.62, .55, .62), 50 + s)
        a.box((.05, 1.0, 1.1), STONED, (s * 3.15, -1.35, .3), (0, s * 14, 0), bevel=.01, line=0)


def lr_koga(a):
    """鉄牙の門: 大きな あごの形の 鉄の門と、くさり"""
    floor(a, 3.3, (C("7c86a4"), C("69728f"), C("8c96b4")), IROND)
    for s in (-1, 1):
        a.box((1.1, 1.1, 1.3), IROND, (s * 3.0, 2.3, .25), bevel=.12)
        a.box((1.28, 1.28, .18), GOLD, (s * 3.0, 2.3, .92), bevel=.06)
        limb(a, [(s * 3.0, 2.3, .8), (s * 3.35, 2.4, 2.4), (s * 2.5, 2.45, 4.0), (s * .9, 2.45, 4.75), (0, 2.45, 4.85)], .46, .40, IRON, 30, 16)      # 上あご
        for k, (x, z, l) in enumerate(((2.55, 3.55, 1.15), (1.75, 4.15, 1.0), (1.0, 4.45, .8), (.35, 4.6, .65))):                                 # 上の牙
            limb(a, [(s * x, 2.2, z), (s * x * .97, 2.0, z - l * .55), (s * x * .90, 2.0, z - l)], .24 - .02 * k, .02, lambda P: C("d8dcec") + (CREAM - C("d8dcec")) * np.clip((P[:, 2:3] - 2.6) / 2, 0, 1), 12, 12, .8)
        for x, l in ((2.1, 1.1), (1.35, .8)):                                                                                                   # 下の牙
            limb(a, [(s * x, 2.6, -.2), (s * x * 1.02, 2.5, l * .6), (s * x * .95, 2.35, l)], .27, .02, CREAM, 12, 12, .8)
        limb(a, [(s * 1.5, 2.6, 4.5), (s * 2.2, 2.9, 5.3), (s * 2.2, 3.0, 6.1)], .46, .03, IRON, 16, 14)                                         # 耳
        a.blob(.24, C("ffcf4a"), (s * 1.15, 2.02, 5.05), (1.3, .6, .8), 0, 3, 2, line=.8)
        P = np.array([(s * 3.35, 1.7, .9), (s * 3.75, .6, .25), (s * 3.6, -.8, .16), (s * 3.0, -1.9, .16)])                                       # くさり
        t, n = np.linspace(0, 1, 4), 15
        q = np.stack([np.polyval(np.polyfit(t, P[:, i], 3), np.linspace(0, 1, n)) for i in range(3)], 1)
        for i in range(n):
            a.tube(.17, .05, IRONL, q[i], (90 * (i % 2), 0, 20 * i), n=18, m=8, line=.6)
        cog(a, .62, .46, .16, 10, GOLD, (s * 3.0, 1.68, .25), (90, 0, 0)) if False else a.cyl(.34, .34, .12, GOLD, (s * 3.0, 1.70, .28), (90, 0, 0), n=24, bevel=.04)
    for i in range(9):
        t = np.radians(25 + 130 * i / 8)
        a.cyl(.09, .09, .08, GOLD, (3.05 * np.cos(t), 3.05 * np.sin(t), .10), n=12, bevel=.02, line=.5)


def lr_itoguri(a):
    """糸の巣: 糸巻きの柱に はった、大きな あや糸の網"""
    floor(a, 3.3, (C("c7b6d6"), C("b09ec6"), C("d6c8e2")), C("6c5a86"))
    TH = (C("e84a5a"), C("f4b83a"), C("4aa8e0"), C("8a5ad0"), C("48b87a"))
    top = []
    for i, x, y, t in arc(6, 3.75, 4, 176):
        h = 2.5 + 2.2 * np.sin(t)
        a.cyl(.15, .12, h + .6, WOODD, (x, y, -.5), n=16, bevel=.02)
        lathe(a, [(.10, 0), (.50, 0), (.52, .10), (.34, .18), (.30, .30)], WOOD, (x, y, h * .34), n=28)
        lathe(a, [(.32, 0), (.42, .22), (.44, .5), (.42, .78), (.32, 1.0)], TH[i % 5], (x, y, h * .34 + .2), n=32)                                # 糸巻き
        for k in range(5):
            a.tube(.43, .035, TH[i % 5] * .84, (x, y, h * .34 + .36 + .17 * k), n=32, m=6, line=0)
        lathe(a, [(.30, 0), (.34, .1), (.52, .18), (.50, .28), (.10, .28)], WOOD, (x, y, h * .34 + 1.14), n=28)
        a.blob(.20, GOLD, (x, y, h + .12), (1, 1, 1), 0, 3, i, line=.8)
        top.append(np.array([x, y, h]))
    S_, c = C("f4f0ff"), np.array([0, 3.55, 2.35])                            # 網
    ray = top + [np.array([x * .98, y, .2]) for x, y in ((3.2, 2.0), (1.2, 3.5), (-1.2, 3.5), (-3.2, 2.0))]
    ray.sort(key=lambda p: np.arctan2(p[2] - c[2], p[0]))
    for p in ray:
        limb(a, [c, (c + p) / 2 + (0, 0, -.06), p], .032, .032, S_, 8, 6, 0)
    for k, r in enumerate((.18, .34, .50, .66, .82)):
        for p, q in zip(ray, ray[1:] + ray[:1]):
            u, v = c + (p - c) * r, c + (q - c) * r
            limb(a, [u, (u + v) / 2 * .97 + c * .03, v], .026, .026, TH[k % 5] if k % 2 else S_, 7, 5, 0)
    for s, k in ((-1, 0), (1, 2)):                                            # ころがる 糸玉
        a.blob(.44, TH[k], (s * 3.1, -1.2, .40), (1, 1, 1), 0, 3, 2)
        for r in range(4):
            a.tube(.445, .03, TH[k] * .84, (s * 3.1, -1.2, .40), (40 * r, 55 * r, 0), n=32, m=6, line=0)


def lr_hizuchi(a):
    """火花の鍛冶場: 赤れんがの炉と煙突、火薬だるに かなとこ"""
    BR, BRD, BRL = C("c8603c"), C("93402e"), C("e08a5a")
    floor(a, 3.3, (C("a89a94"), C("8f817e"), C("bcaea6")), C("5e5054"))
    lathe(a, [(2.0, -.6), (2.0, .3), (1.92, 1.3), (1.55, 2.2), (.95, 2.9), (.72, 3.2), (.66, 4.9), (.84, 5.0), (.84, 5.3), (.52, 5.3), (.50, 4.6)], lambda P: np.where((np.floor(P[:, 2:3] * 3.4) + np.floor((np.arctan2(P[:, 1:2] - 3.3, P[:, 0:1]) * 5 + np.floor(P[:, 2:3] * 3.4) * .5))) % 3 == 0, BRD, np.where(np.floor(P[:, 2:3] * 3.4) % 2 == 0, BR, BRL)), (0, 3.3, 0), n=56)
    for z, r in ((.32, 2.06), (1.32, 1.96), (3.16, .78)):
        a.tube(r, .09, IROND, (0, 3.3, z), n=56, m=10, line=.7)
    a.tube(.86, .20, IRON, (0, 1.42, .82), (78, 0, 0), n=40, m=12)            # 炉の口
    a.cyl(.80, .80, .10, C("2a1620"), (0, 1.44, .80), (78, 0, 0), n=32, line=0)
    for x, y, k in ((-3.0, 1.9, 1.), (-3.55, .9, .86), (3.05, 1.9, 1.)):      # 火薬だる
        lathe(a, [(.36, -.2), (.44, .05), (.52, .5), (.44, .95), (.38, 1.0), (.0, 1.0)], C("b4472e"), (x, y, 0), n=28, line=.9)
        for z in (.16, .82):
            a.tube(.475, .045, IROND, (x, y, z), n=28, m=8, line=.5)
        limb(a, [(x, y, .98), (x + .06, y, 1.16), (x + .2, y, 1.26)], .035, .03, CREAM, 8, 6, .4)
    a.cyl(.42, .36, .6, WOODD, (3.3, .35, -.1), n=18, bevel=.03)              # かなとこ
    a.box((1.0, .44, .26), IRON, (3.3, .35, .72), bevel=.06)
    a.box((.5, .32, .2), IROND, (3.3, .35, .52), bevel=.04)
    limb(a, [(3.75, .35, .74), (4.05, .35, .76), (4.3, .35, .84)], .15, .02, IRON, 10, 12)
    limb(a, [(3.0, .2, .92), (3.3, -.3, 1.0), (3.5, -.9, .9)], .05, .05, WOOD, 8, 8, .6)
    a.box((.52, .26, .26), IRONL, (3.0, .22, .98), (0, 0, 30), bevel=.05)
    for i in range(6):                                                        # 石炭
        boulder(a, IROND, (-3.1 + .28 * (i % 3), -.7 + .26 * (i // 3), .12 + .1 * (i % 2)), (.22, .2, .18), 70 + i, 2)


def glow_hizuchi(a):
    a.cyl(.70, .62, .10, EMB, (0, 1.36, .78), (78, 0, 0), n=32, line=0)
    a.cyl(.44, .36, .10, EMBL, (0, 1.31, .74), (78, 0, 0), n=32, line=0)
    a.cyl(.48, .48, .06, EMB, (0, 3.3, 5.16), n=24, line=0)
