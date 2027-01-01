"""かざおり島: 風車と たこの島。python world_build.py public/models/sea_kaze.glb sea_kaze"""
import numpy as np

import world_build_ref as ref
from sea_kit import arch_door, cloth, glass, key, lathe, porthole, rope, sheet, stones


def setup(ns):
    global C, limb, WALL, WALL2, ROOF, ROOF2, THATCH, THATCH2, WOOD, WOODD, STONE, STONE2, STONE3, GOLD, RED, CREAM, TEAL, YEL, LEAF, LEAF2, LEAF3, TRUNK, INK
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    WALL, WALL2, ROOF, ROOF2 = C("fbf3e0"), C("ead9b8"), C("2f86a8"), C("46a4c2")
    THATCH, THATCH2, WOOD, WOODD = C("d9b262"), C("c0924a"), C("b87d48"), C("7a4e32")
    STONE, STONE2, STONE3, GOLD = C("cfc8c0"), C("b4aca8"), C("e2dcd2"), C("f2b93c")
    RED, CREAM, TEAL, YEL, INK = C("e0533a"), C("fff6e2"), C("2f9fb0"), C("f6c84a"), C("2a1f34")
    LEAF, LEAF2, LEAF3, TRUNK = C("3f9f58"), C("2f8350"), C("78c860"), C("8a5a3a")
    for f in (kz_mill, kzl_mill, kz_sail, kz_great, kzl_great, kz_gsail, kz_house, kzl_house, kz_hut, kzl_hut, kz_pin, kz_pinv, kz_rack, kz_reel, kz_bench, kz_cairn, kz_tree, kz_kite1, kz_kite2, kz_kite3, kz_gate, kz_sock):
        ns["asset"](f)


def thatch(P):
    k = np.floor(P[:, 2:3] * 3.2 + .35 * np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 14))
    return np.where(k % 2 < 1, THATCH, THATCH2)


def tower(a, r0, r1, h, n=36):
    lathe(a, [(r0 + .25, 0), (r0 + .25, .55), (r0, .75), (r0 * .93 + r1 * .07, h * .25), ((r0 + r1) / 2 - .05, h * .55), (r1, h)], lambda P: np.where(P[:, 2:3] < h * .30 + .18 * np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 5), stones(STONE, STONE2, STONE3, h * .075, h * .15)(P), WALL), n=n, wob=.012)


# ---- 風車。壁は下が石積み、上は しっくい。屋根は青い瓦
def kz_mill(a):
    tower(a, 2.15, 1.45, 6.2)
    lathe(a, [(1.85, 0), (1.98, .12), (1.72, .55), (1.1, 1.35), (.42, 2.0), (.06, 2.25)], lambda P: np.where(np.floor(P[:, 2:3] * 3.4) % 2 < 1, ROOF, ROOF2), (0, 0, 6.15), n=32)
    a.blob(.20, GOLD, (0, 0, 8.5), bump=0)
    a.cyl(.24, .24, 1.5, WOODD, (0, -1.1, 6.75), (90, 0, 0), n=14, bevel=.03)
    arch_door(a, 0, -2.10, .1, 1.05, 1.9, TEAL, WOODD, GOLD)
    a.box((1.7, .6, .2), STONE, (0, -2.5, .1), (0, 0, 0), .06)
    porthole(a, 0, -1.86, 3.5, .40, WOODD)
    for d in (62, -62, 180):
        t = np.radians(d - 90)
        porthole(a, 1.74 * np.cos(t), 1.74 * np.sin(t), 4.3, .32, WOODD, d)
    lathe(a, [(2.02, 0), (2.14, .05), (2.14, .18), (1.96, .22)], WOOD, (0, 0, 2.3), n=32)
    for i in range(3):
        a.cyl(.26, .30, .55, THATCH, (1.9 + .1 * i, -1.3 + i * .55, 0), (0, 0, 0), n=12, bevel=.1)


def kzl_mill(a):
    glass(a, 0, -1.83, 3.5, .36)
    for d in (62, -62, 180):
        t = np.radians(d - 90)
        glass(a, 1.72 * np.cos(t), 1.72 * np.sin(t), 4.3, .29, d)


def blades(a, n, L, w, cols, r=.30):
    """羽根。木の骨組みに、ふくらんだ布"""
    a.cyl(r, r * .8, .34, WOODD, (0, .17, 0), (90, 0, 0), n=18, bevel=.05)
    a.blob(r * .62, GOLD, (0, -.22, 0), bump=0, sub=2)
    for i in range(n):
        t = 2 * np.pi * i / n
        R = lambda x, y, z: (x * np.cos(t) - z * np.sin(t), y, x * np.sin(t) + z * np.cos(t))
        limb(a, [R(0, 0, 0), R(L * .5, 0, 0), R(L, 0, 0)], r * .30, r * .17, WOODD, n=6, m=8, line=.8)
        for q in np.linspace(.22, .98, 6):
            limb(a, [R(L * q, .01, 0), R(L * q, .0, w * .5), R(L * q, .01, w)], r * .11, r * .09, WOOD, n=4, m=6, line=.5)
        c = cols[i % len(cols)]
        sheet(a, lambda u, v: R(L * (.20 + .80 * u), -.07 - .22 * w * np.sin(np.pi * v) * (.5 + .5 * np.sin(np.pi * u)), w * (.04 + v * .94)), 12, 7, lambda P, c=c: np.where((np.floor(np.hypot(P[:, 0:1], P[:, 2:3]) / L * 5) % 2) < 1, c, CREAM), angle=70, th=.035, line=.9)


def kz_sail(a):
    blades(a, 4, 3.3, .95, (RED, TEAL))


# ---- てっぺんの大風車。三つの段のある塔、外をまわる木の回廊、大きな鍵あなの窓
def kz_great(a):
    lathe(a, [(5.2, 0), (5.2, .5), (4.9, .7), (4.7, .9), (4.55, 1.4)], stones(STONE, STONE2, STONE3, .45, 1.1), n=48)
    tower(a, 4.35, 2.45, 12.5, 48)
    lathe(a, [(2.9, 0), (3.15, .15), (2.95, .6), (2.2, 1.9), (1.25, 3.1), (.45, 3.9), (.08, 4.25)], lambda P: np.where(np.floor(P[:, 2:3] * 2.3) % 2 < 1, ROOF, ROOF2), (0, 0, 12.4), n=48)
    key(a, 0, 0, 17.9, .95)
    a.cyl(.42, .42, 2.4, WOODD, (0, -1.9, 13.2), (90, 0, 0), n=20, bevel=.05)
    for z, r in ((5.2, 3.62), (9.3, 2.98)):                           # 回廊
        lathe(a, [(r - .1, 0), (r + .85, .04), (r + .85, .22), (r - .1, .26)], WOOD, (0, 0, z), n=40)
        for t in np.linspace(0, 2 * np.pi, 18, endpoint=False):
            x, y = (r + .72) * np.cos(t), (r + .72) * np.sin(t)
            a.box((.10, .10, .85), WOODD, (x, y, z + .62), (0, 0, np.degrees(t)), .02, line=.6)
            a.box((.12, .9, .12), WOODD, ((r + .3) * np.cos(t), (r + .3) * np.sin(t), z - .22), (0, 0, np.degrees(t) + 90), .02, line=.5)
        a.tube(r + .72, .055, WOODD, (0, 0, z + 1.05), n=40, m=6, line=.7)
    for s in (-1, 1):                                                 # よこの石の踏み台
        lathe(a, [(1.9, 0), (1.9, .9), (1.7, 1.1)], stones(STONE, STONE2, STONE3, .4, .8), (s * 3.6, -2.2, 0), n=24)
        limb(a, [(s * 3.6, -2.2, 1), (s * 3.6, -2.2, 3), (s * 3.62, -2.2, 5.0)], .11, .07, WOODD, n=6)
        cloth(a, (s * 3.6, -2.2, 4.9), (s * 2.0, -.15, -.25), (0, 0, -1.1), lambda P: np.where(np.floor(np.abs(P[:, 0:1]) * 2.2) % 2 < 1, RED, CREAM), .16)
    arch_door(a, 0, -4.35, .2, 1.9, 3.3, TEAL, WOODD, GOLD)
    a.box((3.4, 1.2, .28), STONE, (0, -5.1, .14), (0, 0, 0), .08)
    a.box((2.8, .8, .28), STONE3, (0, -4.9, .36), (0, 0, 0), .08)
    a.cyl(.78, .78, .30, WOODD, (0, -3.02, 7.9), (90, 0, 0), n=28, bevel=.05)       # 鍵あなの大窓
    for d in (55, -55, 125, -125):
        t = np.radians(d - 90)
        porthole(a, 3.42 * np.cos(t), 3.42 * np.sin(t), 6.9, .5, WOODD, d)
        porthole(a, 2.80 * np.cos(t), 2.80 * np.sin(t), 11.0, .42, WOODD, d)


def kzl_great(a):
    a.cyl(.36, .36, .06, CREAM, (0, -3.30, 8.05), (90, 0, 0), n=24, line=0)
    a.poly([(-.20, -.75), (.20, -.75), (.11, 0), (-.11, 0)], .06, CREAM, (0, -3.33, 8.0), bevel=0, line=0)
    for d in (55, -55, 125, -125):
        t = np.radians(d - 90)
        glass(a, 3.40 * np.cos(t), 3.40 * np.sin(t), 6.9, .46, d)
        glass(a, 2.78 * np.cos(t), 2.78 * np.sin(t), 11.0, .38, d)


def kz_gsail(a):
    blades(a, 6, 7.4, 1.9, (RED, TEAL, YEL), .62)


# ---- 家。まるい壁に、縄と石でおさえた わら屋根
def nest(a, r, h, top):
    lathe(a, [(r + .22, 0), (r + .22, .4), (r, .55), (r * 1.02, h * .6), (r * .96, h)], lambda P: np.where(P[:, 2:3] < .6, stones(STONE, STONE2, STONE3, .3, .7)(P), WALL), n=36, wob=.02, seed=3)
    lathe(a, [(r + .55, 0), (r + .68, .06), (r + .62, .34), (r * .86, top * .46), (r * .45, top * .82), (.12, top)], thatch, (0, 0, h - .18), n=40, wob=.02)
    for i in range(8):                                                # おさえの縄と、つり下げた石
        t = 2 * np.pi * i / 8 + .2
        d = np.array([np.cos(t), np.sin(t)])
        limb(a, [(*(d * .2), h + top - .16), (*(d * r * .62), h + top * .74), (*(d * (r + .34)), h + .50), (*(d * (r + .76)), h - .55)], .045, .045, WOODD, n=10, m=6, line=.5)
        a.blob(.19, STONE2, (*(d * (r + .78)), h - .68), (1, 1, .85), .12, 2, i, line=.7)
    a.cyl(.26, .20, .45, WOODD, (0, 0, h + top - .30), n=14, bevel=.05)


def kz_house(a):
    nest(a, 2.5, 2.45, 2.3)
    arch_door(a, -.55, -2.50, .1, 1.05, 1.8, RED, WOODD, GOLD)
    porthole(a, 1.15, -2.24, 1.55, .36, WOODD, 27)
    for d in (100, -100):
        t = np.radians(d - 90)
        porthole(a, 2.50 * np.cos(t), 2.50 * np.sin(t), 1.55, .36, WOODD, d)
    a.box((1.5, .55, .17), STONE, (-.55, -2.95, .08), (0, 0, 0), .06)
    a.box((.9, .45, .34), WOOD, (1.35, -2.72, .18), (0, 0, 24), .04)
    for i in range(4):
        a.blob(.16, RED if i % 2 else YEL, (1.05 + i * .2, -2.86 + i * .09, .45), (1, 1, .9), .12, 2, i, line=.6)


def kzl_house(a):
    glass(a, 1.13, -2.22, 1.55, .32, 27)
    for d in (100, -100):
        t = np.radians(d - 90)
        glass(a, 2.48 * np.cos(t), 2.48 * np.sin(t), 1.55, .32, d)


def kz_hut(a):
    nest(a, 1.95, 2.0, 1.8)
    arch_door(a, 0, -1.95, .1, .95, 1.6, TEAL, WOODD, GOLD)
    for s in (-1, 1):
        porthole(a, s * 1.12, -1.60, 1.4, .27, WOODD, s * 35)
    limb(a, [(1.5, .4, 3.0), (1.5, .4, 4.2), (1.5, .4, 5.2)], .06, .04, WOODD, n=5)


def kzl_hut(a):
    for s in (-1, 1):
        glass(a, s * 1.11, -1.58, 1.4, .24, s * 35)


# ---- 小さな物
def kz_pin(a):
    """風ぐるまの棒"""
    a.cyl(.16, .20, .22, STONE, (0, 0, 0), n=12, bevel=.05)
    a.cyl(.055, .045, 1.95, WOODD, (0, 0, .1), n=8)
    a.cyl(.05, .05, .2, GOLD, (0, .03, 1.95), (90, 0, 0), n=10, line=.5)


def kz_pinv(a):
    a.cyl(.085, .085, .1, GOLD, (0, -.06, 0), (90, 0, 0), n=12, bevel=.02, line=.6)
    for i in range(6):
        t = np.pi / 3 * i
        c = (RED, YEL, TEAL, CREAM, C("8a6ac8"), C("f08ab0"))[i]
        R = lambda x, y, z, t=t: (x * np.cos(t) - z * np.sin(t), y, x * np.sin(t) + z * np.cos(t))
        sheet(a, lambda u, v: R(.05 + .50 * u, -.03 - .15 * np.sin(np.pi * u) * v, (.02 + .30 * np.sin(np.pi * min(1, u * 1.05)) ** .8) * v), 7, 5, c, angle=70, th=.014, line=.6)


def small_kite(a, x, y, z, s, c1, c2, deg=0.):
    pts = [(0, 1.0), (.72, .15), (0, -1.0), (-.72, .15)]
    a.poly([(p * s, q * s) for p, q in pts], .05, c1, (x, y, z), (0, 0, deg), .01, line=.8)
    a.poly([(p * s * .55, q * s * .55) for p, q in pts], .08, c2, (x, y, z), (0, 0, deg), .01, line=.5)
    a.box((.03 * s, .10, 1.9 * s), WOODD, (x, y, z), (0, 0, deg), .0, line=.3)


def kz_rack(a):
    """たこを ほす棚"""
    for s in (-1, 1):
        limb(a, [(s * 1.5, 0, 0), (s * 1.46, 0, 1.2), (s * 1.5, 0, 2.3)], .09, .07, WOODD, n=6)
    for z in (1.15, 2.2):
        a.cyl(.06, .06, 3.3, WOOD, (-1.65, 0, z), (0, 90, 0), n=8, line=.7)
    for i, (x, z, c1, c2) in enumerate(((-.98, 1.62, RED, YEL), (0, 1.7, TEAL, CREAM), (.98, 1.60, YEL, RED))):
        small_kite(a, x, -.12, z, .56, c1, c2)
        for k in range(3):
            a.box((.16, .03, .10), (c2, c1, c2)[k], (x + .05 * (-1) ** k, -.12, z - .68 - k * .17), (0, 20 * (-1) ** k, 0), .01, line=.4)


def kz_reel(a):
    """大きな糸まき"""
    for s in (-1, 1):
        a.box((.18, 1.1, .18), WOODD, (s * .78, 0, .09), (0, 0, 0), .03)
        for q in (-1, 1):
            a.box((.13, .13, 1.15), WOODD, (s * .78, q * .26, .58), (q * 22, 0, 0), .03, line=.7)
        a.cyl(.62, .62, .10, WOOD, (s * .56 - .05, 0, 1.05), (0, 90, 0), n=24, bevel=.03)
    lathe_pts = np.linspace(-.5, .5, 14)
    for i, x in enumerate(lathe_pts):
        a.tube(.42 + .03 * np.sin(i * 1.3), .052, CREAM if i % 3 else YEL, (x, 0, 1.05), (0, 90, 0), n=22, m=6, line=.35)
    a.cyl(.09, .09, 2.0, WOODD, (-1.0, 0, 1.05), (0, 90, 0), n=10)
    a.box((.09, .09, .5), WOODD, (1.0, 0, .85), (0, 0, 0), .02)


def kz_bench(a):
    a.box((2.1, .62, .12), WOOD, (0, 0, .52), (0, 0, 0), .04)
    a.box((1.9, .56, .06), RED, (0, 0, .60), (0, 0, 0), .02, line=.6)
    for s in (-1, 1):
        a.box((.16, .5, .48), WOODD, (s * .8, 0, .24), (0, 0, 0), .03)
    a.cyl(.05, .05, 2.5, WOODD, (1.25, .2, 0), n=8)
    lathe(a, [(1.25, 0), (1.2, .06), (.7, .34), (.06, .52)], lambda P: np.where(np.floor(np.arctan2(P[:, 1:2], P[:, 0:1]) / np.pi * 4) % 2 < 1, RED, CREAM), (1.25, .2, 2.35), n=24)


def kz_cairn(a):
    """石をつんだ、輪守の石庭のしるし"""
    for i, (r, z) in enumerate(((.72, .22), (.56, .60), (.42, .92), (.28, 1.18), (.17, 1.38))):
        a.blob(r, (STONE2, STONE, STONE3)[i % 3], (.05 * np.sin(i * 2), .05 * np.cos(i * 3), z), (1, .92, .42), .10, 3, i)
    a.tube(.30, .05, RED, (0, 0, .78), (8, 0, 0), n=20, m=6, line=.5)


def kz_tree(a):
    """風に なびいた松"""
    limb(a, [(0, 0, 0), (-.15, 0, .9), (.25, .05, 1.9), (1.0, .05, 2.7)], .30, .12, TRUNK, n=14, m=10)
    limb(a, [(.15, .02, 1.7), (-.35, -.1, 2.3), (-.55, -.1, 2.7)], .11, .06, TRUNK, n=6, m=8, line=.7)
    for i, (x, y, z, r, q) in enumerate(((1.25, .05, 3.0, 1.05, .46), (.35, -.35, 2.85, .8, .44), (1.9, .25, 2.55, .72, .42), (-.55, -.1, 2.95, .72, .42), (.75, .25, 3.55, .78, .44))):
        a.blob(r, LEAF if i % 2 else LEAF2, (x, y, z), (1.25, .95, q), .20, 3, i + 4, top=LEAF3 if i in (0, 3, 4) else LEAF)


def kz_kite1(a):
    """大だこ。角だこに 目玉のもよう"""
    sheet(a, lambda u, v: ((u - .5) * 2.5, -.25 * np.sin(np.pi * u), (v - .5) * 3.1), 14, 14, lambda P: np.where(np.hypot(np.abs(P[:, 0:1]) - .58, P[:, 2:3] - .35) < .20, INK, np.where(np.hypot(np.abs(P[:, 0:1]) - .58, P[:, 2:3] - .35) < .44, CREAM, np.where((P[:, 2:3] < -.55) & (P[:, 2:3] > -.95) & (np.abs(P[:, 0:1]) < .75), YEL, RED))), angle=70, th=.04)
    for s in (-1, 1):
        for k in range(5):
            cloth(a, (s * .8 + .1 * np.sin(k), 0, -1.6 - k * .62), (.34, 0, .05), (.1 * (-1) ** k, 0, -.56), (CREAM, RED)[k % 2], .08, (4, 5), line=.6)


def kz_kite2(a):
    """鳥のように 羽をひろげた たこ"""
    for s in (-1, 1):
        sheet(a, lambda u, v: (s * u * 2.6, .5 * u * u - .2, .35 + .55 * np.sin(u * 2.2) - v * (1.15 - .75 * u) - .10 * abs(np.sin(u * 12)) * v), 16, 7, lambda P: np.where(np.abs(P[:, 0:1]) > 1.9, YEL, np.where(np.abs(P[:, 0:1]) > 1.1, CREAM, TEAL)), angle=70, th=.04)
    a.blob(.42, TEAL, (0, -.2, .2), (.7, .7, 1.7), .05)
    cloth(a, (-.3, 0, -.5), (.6, 0, 0), (0, .2, -1.5), (YEL), .15, (5, 8))


def kz_kite3(a):
    """吹き流しのついた ひしだこ"""
    small_kite(a, 0, 0, 0, 1.5, YEL, RED)
    for k in range(7):
        cloth(a, (-.18, 0, -1.5 - k * .55), (.36, 0, .0), (.14 * (-1) ** k, 0, -.5), (RED, CREAM, TEAL)[k % 3], .07, (4, 4), line=.6)


def kz_gate(a):
    """里の入り口。二本の柱に、色の布が わたしてある"""
    for s in (-1, 1):
        lathe(a, [(.48, 0), (.48, .35), (.34, .5)], stones(STONE, STONE2, STONE3, .2, .4), (s * 2.9, 0, 0), n=18)
        limb(a, [(s * 2.9, 0, .3), (s * 2.86, 0, 2.3), (s * 2.9, 0, 4.4)], .17, .12, WOODD, n=8)
        a.blob(.2, GOLD, (s * 2.9, 0, 4.5), bump=0, sub=2)
    rope(a, (-2.9, 0, 4.15), (2.9, 0, 4.15), .045, WOODD, .45)
    for i in range(9):
        x = -2.4 + i * .6
        z = 4.10 - .45 * np.sin(np.pi * (x + 2.9) / 5.8)
        cloth(a, (x - .24, 0, z), (.48, 0, 0), (.05, .22, -.62 - .12 * (i % 2)), (RED, CREAM, TEAL, YEL)[i % 4], .07, (5, 5), line=.7)
    key(a, 0, -.05, 3.25, .55)


def kz_sock(a):
    """吹き流し。棒の先で 風になびく"""
    a.tube(.32, .05, WOODD, (0, 0, 0), (0, 90, 0), n=16, m=6)
    def f(u, v):
        t, r = v * 2 * np.pi, .32 * (1 - .45 * u)
        return (u * 2.6, r * np.cos(t) + .10 * np.sin(u * 7), r * np.sin(t) - .35 * u * u)
    sheet(a, f, 14, 13, lambda P: np.where(np.floor(P[:, 0:1] * 2.3) % 2 < 1, RED, CREAM), angle=80, th=.012)
