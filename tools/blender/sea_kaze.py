"""かざおり島: 砂あらしの砂漠に、風車と たこ、カウボーイの町。python world_build.py public/models/sea_kaze.glb sea_kaze"""
import numpy as np

import world_build_ref as ref
from sea_kit import arch_door, cloth, glass, key, lathe, porthole, rope, sheet, stones


def setup(ns):
    global C, limb, WALL, WALL2, ROOF, ROOF2, THATCH, THATCH2, WOOD, WOODD, STONE, STONE2, STONE3, GOLD, RED, CREAM, TEAL, YEL, LEAF, LEAF2, LEAF3, TRUNK, INK
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    WALL, WALL2, ROOF, ROOF2 = C("f4cf98"), C("dca468"), C("2f86a8"), C("46a4c2")
    THATCH, THATCH2, WOOD, WOODD = C("d9b262"), C("c0924a"), C("b87d48"), C("7a4e32")
    STONE, STONE2, STONE3, GOLD = C("d98a5c"), C("bd6c46"), C("eeb07c"), C("f2b93c")
    RED, CREAM, TEAL, YEL, INK = C("e0533a"), C("fff6e2"), C("2f9fb0"), C("f6c84a"), C("2a1f34")
    LEAF, LEAF2, LEAF3, TRUNK = C("3f9f58"), C("2c7f4c"), C("7cc862"), C("8a5a3a")
    global PLANK, PLANK2, BRICK, BRICK2, SAND, BONE, HAY, STEEL, SKIN1, SKIN2, MANE
    PLANK, PLANK2, BRICK, BRICK2, SAND, BONE, HAY, STEEL, SKIN1, SKIN2, MANE = C("c98a50"), C("b07440"), C("c8603c"), C("e08a54"), C("f2cc8c"), C("fff2d8"), C("f0c048"), C("9aa4b8"), C("a85a34"), C("e8b478"), C("4a2c2c")
    for f in (kz_mill, kz_sail, kz_great, kzl_great, kz_gsail, kz_house, kzl_house, kz_office, kzl_office, kz_hut, kzl_hut, kz_pin, kz_pinv, kz_rack, kz_reel, kz_bench, kz_cairn, kz_tree, kz_kite1, kz_kite2, kz_kite3, kz_gate, kz_sock,
              kz_butte, kz_arch, kz_cactus, kz_dry, kz_wagon, kz_barrel, kz_hitch, kz_hay, kz_skull, kz_fence, kz_weed, kz_horse, kz_hlegf, kz_hlegb, kz_htail, kz_cave, kz_palm, kz_ruin):
        ns["asset"](f)


def tower(a, r0, r1, h, n=36):
    lathe(a, [(r0 + .25, 0), (r0 + .25, .55), (r0, .75), (r0 * .93 + r1 * .07, h * .25), ((r0 + r1) / 2 - .05, h * .55), (r1, h)], lambda P: np.where(P[:, 2:3] < h * .30 + .18 * np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 5), stones(STONE, STONE2, STONE3, h * .075, h * .15)(P), WALL), n=n, wob=.012)


# ---- 風車。壁は下が石積み、上は しっくい。屋根は青い瓦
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


def kz_sock(a):
    """吹き流し。棒の先で 風になびく"""
    a.tube(.32, .05, WOODD, (0, 0, 0), (0, 90, 0), n=16, m=6)
    def f(u, v):
        t, r = v * 2 * np.pi, .32 * (1 - .45 * u)
        return (u * 2.6, r * np.cos(t) + .10 * np.sin(u * 7), r * np.sin(t) - .35 * u * u)
    sheet(a, f, 14, 13, lambda P: np.where(np.floor(P[:, 0:1] * 2.3) % 2 < 1, RED, CREAM), angle=80, th=.012)


# ---- 西の町。板をはった正面に、ひさしと 木の歩道
def planks(c1, c2, w=.34, axis=0):
    return lambda P: np.where(np.floor((P[:, axis:axis + 1] + (P[:, 1:2] if axis == 0 else 0)) / w) % 2 < 1, c1, c2)


def board(a, pts, y, th, c1, c2, n=10):
    """たての板を ならべた壁。pts=[(x, 高さ)] の山形にそう"""
    X = [p[0] for p in pts]
    xs = np.linspace(X[0], X[-1], n + 1)
    for i in range(n):
        u, v = xs[i], xs[i + 1]
        h = lambda x: np.interp(x, X, [p[1] for p in pts])
        a.poly([(u + .012, 0), (v - .012, 0), (v - .012, h(v - .02)), (u + .012, h(u + .02))], th, c1 if i % 2 else c2, (0, y, .28), bevel=.02, line=.7)


def front(a, w, d, h, wall, trim, top):
    """胴・ひさし・正面のかざり板"""
    a.box((w + .5, d + 1.9, .28), WOOD, (0, -.62, .14), bevel=.04)                    # 木の歩道
    for i in range(int((w + .4) / .5)):
        a.box((.46, 1.5, .05), PLANK if i % 2 else PLANK2, (-w / 2 + .05 + i * .5, -d / 2 - .78, .30), bevel=.01, line=.4)
    a.box((w, d, h), planks(*wall), (0, 0, .28 + h / 2), bevel=.05)
    for i in range(int(d / .34)):                                                     # 横と うしろの板
        for s in (-1, 1):
            a.box((.07, .325, h - .06), wall[i % 2], (s * (w / 2 + .02), -d / 2 + .22 + i * (d - .1) / int(d / .34), .28 + h / 2), bevel=.012, line=.6)
    for i in range(int(w / .36)):
        a.box((.345, .07, h - .06), wall[i % 2], (-w / 2 + .20 + i * w / int(w / .36), d / 2 + .02, .28 + h / 2), bevel=.012, line=.6)
    sash_win(a, -w * .2, d / 2 + .10, 1.65)
    a.box((w + .5, d + .35, .16), WOODD, (0, .12, h + .32), (-5, 0, 0), bevel=.04)
    board(a, top, -d / 2 - .12, .16, *wall, n=12)
    for p, q in zip(top, top[1:]):                                                    # 上のふち
        limb(a, [(p[0], -d / 2 - .14, p[1] + .30), (q[0], -d / 2 - .14, q[1] + .30)], .11, .11, trim, n=3, m=8, line=.8)
    a.box((w + .8, 1.55, .12), planks(trim, CREAM, .52), (0, -d / 2 - .80, 2.75), (10, 0, 0), bevel=.03)
    for s in (-1, 1):
        for x in (s * (w / 2 + .12), s * w * .22):
            limb(a, [(x, -d / 2 - 1.36, .28), (x, -d / 2 - 1.36, 1.5), (x, -d / 2 - 1.36, 2.60)], .085, .085, WOODD, n=5, m=10, line=.9)
            a.box((.24, .24, .16), trim, (x, -d / 2 - 1.36, .40), bevel=.03, line=.6)
        limb(a, [(s * (w / 2 + .12), -d / 2 - 1.36, 1.0), (s * w * .22, -d / 2 - 1.36, 1.0)], .05, .05, WOODD, n=3, m=8, line=.7)


def sash_win(a, x, y, z, w=.9, h=1.05):
    a.box((w + .22, .14, h + .22), WOODD, (x, y, z), bevel=.03, line=.8)
    a.box((.07, .18, h), CREAM, (x, y - .04, z), bevel=.0, line=.3)
    a.box((w, .18, .07), CREAM, (x, y - .04, z), bevel=.0, line=.3)
    a.box((w + .36, .26, .09), WOOD, (x, y - .05, z - h / 2 - .12), bevel=.02, line=.6)


def kz_house(a):
    """酒場。じゃなくて、ジュースと 豆のスープの店（スイングドア）"""
    w, d, h = 5.2, 3.5, 3.1
    front(a, w, d, h, (C("d8553c"), C("c24632")), C("fff0d0"), [(-2.6, 3.6), (-2.6, 4.3), (-1.5, 4.3), (-1.0, 5.2), (1.0, 5.2), (1.5, 4.3), (2.6, 4.3), (2.6, 3.6)])
    y = -d / 2 - .12
    a.box((1.5, .16, 2.05), INK, (0, y - .04, 1.32), bevel=.02, line=.7)
    for s in (-1, 1):                                                                  # スイングドア
        a.poly([(0, 0), (.64, 0), (.64, .95), (.32, 1.08), (0, .82)], .08, C("f2b93c"), (s * .68, y - .26, .72), (0, 0, s * 14 + (180 if s > 0 else 0)), bevel=.02, line=.9)
        sash_win(a, s * 1.72, y - .06, 1.62)
    a.box((2.5, .14, .72), CREAM, (0, y - .12, 4.22), bevel=.05)
    lathe(a, [(.20, 0), (.24, .05), (.24, .42), (.20, .46)], C("2f9fb0"), (-.1, y - .24, 3.98), n=16)   # 看板の ジョッキ
    a.tube(.13, .035, C("2f9fb0"), (.20, y - .24, 4.20), (90, 0, 0), n=16, m=7, line=.6)
    for i, x in enumerate((-.24, -.08, .06)):
        a.blob(.11, CREAM, (x, y - .24, 4.46 + .03 * (i % 2)), bump=.0, sub=2, line=.5)
    for s in (-1, 1):
        for i in range(3):
            a.blob(.09, RED if i % 2 else YEL, (s * (.72 + i * .2), y - .22, 4.22), bump=0, sub=2, line=.4)
    a.cyl(.26, .30, .62, WOOD, (2.15, -d / 2 - .55, .30), n=14, bevel=.05)
    a.cyl(.26, .30, .62, WOOD, (-2.2, -d / 2 - .50, .30), n=14, bevel=.05)
    a.cyl(.16, .14, 1.3, C("6a6478"), (1.6, .9, 3.4), n=12, bevel=.03)                 # えんとつ
    lathe(a, [(.28, 0), (.24, .12), (.05, .26)], C("6a6478"), (1.6, .9, 4.72), n=14)


def kzl_house(a):
    y = -3.5 / 2 - .12
    for s in (-1, 1):
        a.box((.86, .10, 1.0), C("ffdc8a"), (s * 1.72, y - .09, 1.62), line=0)
    a.box((1.3, .04, .8), C("ffb85a"), (0, y - .14, 1.88), line=0)


def kz_office(a):
    """保安官の家。星の中に、鍵"""
    w, d, h = 5.0, 3.4, 2.9
    front(a, w, d, h, (C("3f86a8"), C("35769a")), C("f2b93c"), [(-2.5, 3.9), (-1.7, 3.9), (0, 5.0), (1.7, 3.9), (2.5, 3.9)])
    y = -d / 2 - .12
    arch_door(a, -.9, y - .06, .28, 1.05, 1.85, C("8a4a2c"), WOODD, GOLD)
    sash_win(a, 1.2, y - .06, 1.62, 1.3, 1.0)
    for i in range(4):                                                                 # 鉄ごうし
        a.cyl(.035, .035, 1.05, STEEL, (.72 + i * .32, y - .20, 1.10), n=8, line=.5)
    r = .78
    a.poly([(r * (1 if i % 2 == 0 else .46) * np.sin(i * np.pi / 5), r * (1 if i % 2 == 0 else .46) * np.cos(i * np.pi / 5)) for i in range(10)], .18, GOLD, (0, y - .18, 3.98), bevel=.05)
    for i in range(5):
        t = i * 2 * np.pi / 5
        a.blob(.10, GOLD, (r * np.sin(t), y - .20, 3.98 + r * np.cos(t)), bump=0, sub=2, line=.7)
    key(a, 0, y - .34, 3.98, .36)
    a.box((1.2, .5, .46), WOOD, (-2.0 + .1, -d / 2 - .62, .52), bevel=.04)             # 長いす
    a.box((.7, .05, .9), CREAM, (-1.95, y - .08, 1.9), (0, 4, 0), bevel=.01, line=.7)    # お知らせの紙
    a.box((.44, .07, .34), C("e0907a"), (-1.95, y - .10, 1.98), (0, 4, 0), line=.3)


def kzl_office(a):
    a.box((1.24, .06, .95), C("ffdc8a"), (1.2, -3.4 / 2 - .20, 1.62), line=0)


def kz_hut(a):
    """日干しれんがの家。かどが まるい"""
    a.box((3.9, 3.3, 2.5), lambda P: np.where(P[:, 2:3] < .45 + .10 * np.sin(P[:, 0:1] * 4), C("d48a54"), WALL), (0, 0, 1.25), bevel=.34)
    a.box((3.5, 2.9, .34), C("e8b47a"), (0, 0, 2.52), bevel=.15)
    a.box((2.2, 2.0, 1.25), WALL, (.55, .35, 3.1), bevel=.28)
    a.box((1.9, 1.7, .26), C("e8b47a"), (.55, .35, 3.74), bevel=.12)
    for i in range(5):                                                                 # 屋根から つき出た丸太
        a.cyl(.11, .11, .55, WOODD, (-1.5 + i * .75, -1.50, 2.12), (90, 0, 0), n=12, bevel=.02, line=.8)
    arch_door(a, -.55, -1.70, .05, 1.0, 1.7, C("2f9fb0"), WOODD, GOLD)
    sash_win(a, 1.0, -1.66, 1.35, .62, .66)
    limb(a, [(-1.75, .9, 0), (-1.75, .9, 1.8), (-1.75, .9, 3.7)], .06, .06, WOODD, n=5, m=8)      # はしご
    limb(a, [(-1.75, 1.4, 0), (-1.75, 1.4, 1.8), (-1.75, 1.4, 3.7)], .06, .06, WOODD, n=5, m=8)
    for i in range(7):
        limb(a, [(-1.75, .9, .4 + i * .5), (-1.75, 1.4, .4 + i * .5)], .04, .04, WOOD, n=3, m=6, line=.5)
    for i in range(6):                                                                 # つるした とうがらし
        a.blob(.10, RED, (.30 + .04 * (-1) ** i, -1.76, 2.02 - i * .13), (.8, .8, 1.5), 0, 2, i, line=.5)
    lathe(a, [(.24, 0), (.36, .22), (.30, .50), (.20, .60), (.24, .68)], C("c8603c"), (1.45, -2.05, 0), n=18)
    cloth(a, (.0, -.72, 3.55), (1.1, 0, 0), (0, -.06, -.8), lambda P: np.where(np.floor(P[:, 2:3] * 7) % 3 < 1, RED, np.where(np.floor(P[:, 2:3] * 7) % 3 < 2, YEL, C("2f9fb0"))), .05)


def kzl_hut(a):
    a.box((.60, .10, .62), C("ffdc8a"), (1.0, -1.69, 1.35), line=0)


# ---- 風車ポンプ。やぐらの上で、たくさんの羽が まわる
def kz_mill(a):
    r0, r1, H = 1.75, .42, 6.6
    P = lambda i, z: ((r0 + (r1 - r0) * z / H) * (1, -1, -1, 1)[i % 4], (r0 + (r1 - r0) * z / H) * (1, 1, -1, -1)[i % 4], z)
    for i in range(4):
        limb(a, [P(i, 0), P(i, H / 2), P(i, H)], .15, .11, WOODD, n=8, m=8)
        a.box((.55, .55, .34), stones(STONE, STONE2, STONE3, .2, .4), (P(i, 0)[0], P(i, 0)[1], .12), bevel=.06)
        for z0, z1 in ((.5, 2.5), (2.5, 4.4), (4.4, 6.0)):
            limb(a, [P(i, z0), P(i + 1, z1)], .055, .055, WOOD, n=4, m=6, line=.6)
            limb(a, [P(i + 1, z0), P(i, z1)], .055, .055, WOOD, n=4, m=6, line=.6)
            limb(a, [P(i, z1), P(i + 1, z1)], .07, .07, WOODD, n=3, m=6, line=.7)
    a.box((1.7, 1.7, .14), WOOD, (0, 0, 6.0), bevel=.03)
    a.box((.55, 1.5, .5), C("d8553c"), (0, -.1, 6.78), bevel=.10)
    a.cyl(.15, .15, 1.6, STEEL, (0, -.9, 6.75), (90, 0, 0), n=12, bevel=.02)
    limb(a, [(0, .6, 6.8), (0, 1.6, 6.85), (0, 2.4, 6.9)], .06, .05, STEEL, n=4, m=8)
    a.poly([(-.9, -.35), (.35, -.75), (.55, .0), (.35, .75), (-.9, .35)], .07, C("2f9fb0"), (0, 3.0, 6.95), (0, 0, 90), bevel=.02)      # 風むきの尾
    a.poly([(-.5, -.12), (.3, -.30), (.3, .30), (-.5, .12)], .10, CREAM, (0, 3.0, 6.95), (0, 0, 90), bevel=.01, line=.5)
    a.cyl(.05, .05, 6.4, STEEL, (0, 0, 0), n=8, line=.6)
    lathe(a, [(1.0, 0), (1.06, .05), (1.06, 1.05), (1.0, 1.1), (.90, 1.02)], planks(PLANK, PLANK2, .22), (1.95, -1.55, 0), n=32)      # 水おけ
    for z in (.25, .85):
        a.tube(1.07, .045, STEEL, (1.95, -1.55, z), n=32, m=6, line=.5)
    a.cyl(.92, .92, .05, C("58c8e0"), (1.95, -1.55, .92), n=28, line=0)
    limb(a, [(0, 0, .9), (.8, -.7, 1.3), (1.5, -1.2, 1.45), (1.7, -1.35, 1.25)], .07, .07, STEEL, n=10, m=8, line=.7)


def kz_sail(a):
    a.cyl(.34, .28, .30, C("d8553c"), (0, .12, 0), (90, 0, 0), n=18, bevel=.05)
    a.blob(.18, GOLD, (0, -.22, 0), bump=0, sub=2)
    for r in (1.05, 2.05):
        a.tube(r, .045, STEEL, (0, .03, 0), (90, 0, 0), n=44, m=6, line=.6)
    for i in range(14):
        t = 2 * np.pi * i / 14
        R = lambda x, y, z, t=t: (x * np.cos(t) - z * np.sin(t), y, x * np.sin(t) + z * np.cos(t))
        c = (RED, CREAM)[i % 2]
        sheet(a, lambda u, v: R(.42 + 2.05 * u, -.06 - .22 * v, (v - .5) * (.20 + .62 * u)), 6, 4, c, angle=70, th=.03, line=.8)


# ---- 砂漠の岩と 草木
def strata(k=1.3, s=0.):
    c = (C("c8603c"), C("e08450"), C("b24e34"), C("f0a468"), C("d4703f"))
    def f(P):
        i = np.floor(P[:, 2:3] * k + .22 * np.sin(np.arctan2(P[:, 1:2], P[:, 0:1]) * 3 + s)).astype(int) % 5
        return np.choose(i, [q[None, :] * np.ones((len(P), 1)) for q in c]) if False else np.array(c)[i[:, 0]]
    return f


def rock_tower(a, prof, loc, n=36, seed=0, sq=(1, 1), amp=.09):
    g = np.random.default_rng(seed).uniform(0, 6, 4)
    z = np.array([p[1] for p in prof], float)
    r = np.array([p[0] for p in prof], float)
    Z = np.linspace(z[0], z[-1], 30)
    def f(u, v):
        t, h = u * 2 * np.pi, z[0] + v * (z[-1] - z[0])
        q = np.interp(h, z, r) * (1 + amp * np.sin(3 * t + g[0]) + amp * .7 * np.sin(5 * t + g[1]) + amp * .5 * np.sin(8 * t + g[2] + h * .6)) + .10 * np.sin(h * 5.2 + g[3])
        q = q * (1 if v < .995 else .0) if np.ndim(v) == 0 else np.where(v < .995, q, 0)
        return (loc[0] + sq[0] * q * np.cos(t), loc[1] + sq[1] * q * np.sin(t), loc[2] + h)
    sheet(a, f, n + 1, 30, strata(1.25, seed), angle=42, th=.0, line=1.)


def kz_butte(a):
    """赤い岩の台地の柱"""
    rock_tower(a, [(3.3, -.6), (2.9, .4), (2.3, 1.4), (1.75, 2.4), (1.60, 5.2), (1.85, 5.8), (1.75, 7.3), (1.55, 7.5), (1.55, 7.6)], (0, 0, 0), 40, 2)
    rock_tower(a, [(1.5, -.4), (1.25, .5), (.85, 1.3), (.72, 2.9), (.85, 3.3), (.72, 3.9), (.7, 4.0)], (2.6, -1.3, 0), 28, 5)
    for i, (x, y, r) in enumerate(((-2.7, -1.6, .62), (1.0, -2.9, .5), (-1.3, -2.8, .36))):
        a.blob(r, strata(2.2, i), (x, y, r * .4), (1.2, 1, .8), .15, 2, i)


def kz_arch(a):
    """風が けずった、岩のアーチ"""
    limb(a, [(-3.4, 0, -.4), (-3.1, 0, 1.6), (-2.5, 0, 3.6), (-.9, .1, 5.0), (1.0, 0, 5.05), (2.7, -.1, 3.9), (3.3, 0, 1.8), (3.6, 0, -.4)], 1.25, 1.25, strata(1.5, 1), n=46, m=20)
    rock_tower(a, [(1.9, -.5), (1.6, .5), (1.15, 1.6), (.95, 2.2), (.9, 2.3)], (-3.5, .1, 0), 26, 7)
    rock_tower(a, [(2.1, -.5), (1.7, .5), (1.2, 1.5), (1.0, 2.5), (.9, 2.6)], (3.6, .1, 0), 26, 9)
    a.blob(.8, strata(2., 3), (-.6, .1, 5.9), (1.5, 1.1, .7), .15, 3, 4)
    a.blob(.45, strata(2., 3), (-.5, .1, 6.6), (1.2, 1, .8), .12, 2, 5)


def ribbed(c1, c2, n=9, c=(0, 0)):
    return lambda P: np.where(np.sin(np.arctan2(P[:, 1:2] - c[1], P[:, 0:1] - c[0]) * n) > .55, c2, c1)


def spine(a, p, d, l=.16):
    a.cyl(.016, .002, l, CREAM, p, d, n=5, line=0)


def flower(a, x, y, z, k=1., c=None):
    for i in range(6):
        t = i * np.pi / 3
        a.blob(.11 * k, C("ff6a9c") if c is None else c, (x + .12 * k * np.cos(t), y + .12 * k * np.sin(t), z), (1, 1, .7), 0, 2, i, line=.6)
    a.blob(.08 * k, YEL, (x, y, z + .05 * k), bump=0, sub=2, line=.3)


def kz_tree(a):
    """柱サボテン。両うでを あげて、花をのせている"""
    G = ribbed(LEAF, LEAF2)
    limb(a, [(0, 0, -.1), (.04, 0, 1.2), (-.02, 0, 2.6), (0, 0, 3.7)], .46, .40, G, n=22, m=36, line=1.1)
    a.blob(.41, LEAF, (0, 0, 3.72), (1, 1, .8), 0, 3, line=1.1, top=LEAF3)
    for q, tip in (([(.25, 0, 1.45), (.85, 0, 1.50), (1.10, 0, 1.95), (1.10, 0, 2.95)], (1.10, 0, 2.97)), ([(-.25, 0, 2.05), (-.80, .05, 2.05), (-1.02, .05, 2.45), (-1.02, .05, 3.20)], (-1.02, .05, 3.22))):
        limb(a, q, .28, .25, ribbed(LEAF, LEAF2, 7, tip[:2]), n=22, m=28, line=1.05)
        a.blob(.255, LEAF, tip, (1, 1, .8), 0, 3, line=1., top=LEAF3)
        flower(a, tip[0], tip[1], tip[2] + .22, .8)
    flower(a, 0, 0, 4.06, 1.1, C("ffd84a") * .6 + C("ff8a4a") * .4)
    g = np.random.default_rng(3)
    for i in range(34):
        t, z = g.uniform(0, 6.28), g.uniform(.4, 3.6)
        spine(a, (.43 * np.cos(t), .43 * np.sin(t), z), (0, 78, np.degrees(t)), .15)


def kz_cactus(a):
    """うちわサボテンと、玉サボテン"""
    G = C("58b060")
    for i, (x, z, r, t) in enumerate(((0, .48, .50, 0), (-.42, 1.15, .40, -24), (.40, 1.20, .42, 20), (.05, 1.62, .34, 4), (.82, 1.72, .28, 32))):
        a.blob(r, G if i % 2 else LEAF, (x, .04 * i, z), (.86, .30, 1.1), 0, 3, line=1., top=LEAF3)
        g = np.random.default_rng(i)
        for _ in range(7):
            u, v = g.uniform(-.55, .55, 2)
            spine(a, (x + u * r, .04 * i - .24 * r, z + v * r), (90, 0, 0), .11)
    for x, z in ((.05, 2.02), (.98, 2.04), (-.62, 1.58)):
        flower(a, x, .1, z, .72, C("ff8a3a"))
    a.blob(.42, ribbed(LEAF, LEAF2, 11, (1.25, -.5)), (1.25, -.5, .34), (1, 1, .92), 0, 4, line=1.)
    flower(a, 1.25, -.5, .76, .9)


def kz_dry(a):
    """風に まげられた 枯れ木"""
    limb(a, [(0, 0, -.1), (-.10, 0, .9), (.25, .05, 1.8), (.95, .05, 2.5), (1.9, .0, 2.8)], .26, .06, C("c8a888"), n=18, m=10)
    for q, r in (([(.15, .03, 1.6), (-.25, -.1, 2.2), (-.15, -.1, 2.9), (.35, -.1, 3.3)], .12), ([(.7, .05, 2.3), (.9, .3, 3.0), (1.5, .35, 3.4)], .10), ([(1.2, .03, 2.6), (1.6, -.3, 2.4), (2.2, -.4, 2.5)], .07)):
        limb(a, q, r, .025, C("c8a888"), n=12, m=8, line=.9)


# ---- 町の小物
def wheel(a, x, y, z, r, n=10, rz=0):
    a.tube(r, .075, WOODD, (x, y, z), (90, 0, rz), n=32, m=8)
    for i in range(n):
        t = i * 2 * np.pi / n
        c, s = np.cos(np.radians(rz)), np.sin(np.radians(rz))
        limb(a, [(x, y, z), (x + r * np.cos(t) * c, y + r * np.cos(t) * s, z + r * np.sin(t))], .035, .035, WOOD, n=3, m=6, line=.5)
    a.blob(.15, GOLD, (x, y, z), bump=0, sub=2, line=.7)


def kz_wagon(a):
    """ほろ馬車"""
    a.box((3.3, 1.45, .62), planks(PLANK, PLANK2, .3, 2), (0, 0, 1.15), bevel=.05)
    for s in (-1, 1):
        wheel(a, -1.05, s * .92, .82, .82)
        wheel(a, 1.15, s * .92, .66, .66, 8)
    sheet(a, lambda u, v: ((u - .5) * (3.5 + .35 * np.sin(v * np.pi)), -.86 * np.cos(v * np.pi), 1.42 + 1.42 * np.sin(v * np.pi) ** .8 - .06 * np.cos(u * 6 * np.pi) ** 2), 25, 15, lambda P: np.where(np.abs(P[:, 2:3] - 1.62) < .07, RED, CREAM), angle=70, th=.05, line=1.)
    for x in (-1.5, 1.5):
        a.tube(.10, .03, GOLD, (x, -.90, 1.5), (90, 0, 0), n=12, m=6, line=.4)
    a.box((.55, 1.2, .12), WOODD, (1.95, 0, 1.45), bevel=.03)
    limb(a, [(1.6, 0, .75), (2.8, 0, .45), (3.9, 0, .30)], .06, .05, WOODD, n=4, m=8)
    for s in (-1, 1):
        a.cyl(.24, .28, .5, WOOD, (-1.95, s * .38, .85), n=12, bevel=.04, line=.8)


def barrel(a, x, y, z=0, k=1., c=None):
    lathe(a, [(.36 * k, 0), (.46 * k, .30 * k), (.48 * k, .55 * k), (.46 * k, .80 * k), (.36 * k, 1.10 * k), (.30 * k, 1.06 * k)], lambda P: np.where(np.floor(np.arctan2(P[:, 1:2] - y, P[:, 0:1] - x) * 2.9) % 2 < 1, PLANK if c is None else c, PLANK2), (x, y, z), n=28)
    for q in (.18, .92):
        a.tube((.42 if q < .5 else .43) * k, .035 * k, STEEL, (x, y, z + q * k), n=26, m=6, line=.5)


def kz_barrel(a):
    barrel(a, 0, 0)
    barrel(a, .92, .18, 0, .86)
    barrel(a, .42, .05, 1.06, .74)
    a.box((.9, .8, .72), planks(PLANK, PLANK2, .24, 2), (-.98, .1, .36), (0, 0, 12), bevel=.04)
    for i in range(7):
        a.blob(.12, YEL if i % 2 else C("ff8a3a"), (-1.2 + .17 * (i % 4), -.05 + .22 * (i // 4), .76), bump=0, sub=2, line=.5)


def kz_hitch(a):
    """馬を つなぐ柵と、水おけ"""
    for x in (-1.5, 1.5):
        a.cyl(.11, .11, 1.25, WOODD, (x, 0, -.05), n=10, bevel=.03)
    limb(a, [(-1.9, 0, 1.02), (0, 0, 1.0), (1.9, 0, 1.03)], .09, .09, WOOD, n=6, m=10)
    rope(a, (-.6, -.02, 1.0), (-.25, -.08, 1.0), .03, CREAM, .25)
    a.box((1.9, .62, .46), planks(PLANK, PLANK2, .3), (0, .75, .28), bevel=.04)
    a.box((1.66, .42, .06), C("58c8e0"), (0, .75, .49), line=0)


def kz_hay(a):
    for x, y, z, r in ((0, 0, .36, 8), (1.0, .2, .36, -12), (.45, .1, 1.06, 4)):
        a.box((.98, .74, .70), lambda P: np.where(np.sin(P[:, 0:1] * 31 + P[:, 2:3] * 9) > .2, HAY, C("d8a038")), (x, y, z), (0, 0, r), bevel=.09)
        for d in (-.24, .24):
            a.box((.06, .78, .74), RED, (x + d * np.cos(np.radians(r)), y + d * np.sin(np.radians(r)), z), (0, 0, r), bevel=.02, line=.4)


def kz_skull(a):
    """角のある 牛の しるし（古い木の立て札に かけてある）"""
    limb(a, [(0, .1, -.1), (.03, .1, .8), (0, .1, 1.7)], .11, .09, WOODD, n=6, m=10)
    a.box((1.5, .12, .5), planks(PLANK, PLANK2, .5), (.1, .0, 1.0), (0, -5, 0), bevel=.03)
    a.blob(.27, BONE, (0, -.14, 1.66), (1, .62, .9), 0, 3)
    a.blob(.17, BONE, (0, -.18, 1.38), (.85, .7, 1.3), 0, 3)
    for s in (-1, 1):
        a.blob(.075, INK, (s * .12, -.30, 1.66), (1, .5, 1.1), 0, 2, line=0)
        a.blob(.03, INK, (s * .05, -.30, 1.26), (1, .5, 1.3), 0, 2, line=0)
        limb(a, [(s * .2, -.12, 1.76), (s * .55, -.12, 1.82), (s * .78, -.14, 2.10)], .085, .02, C("f0d8a8"), n=12, m=10)


def kz_fence(a):
    for x in (-1.5, 0, 1.5):
        limb(a, [(x, 0, -.1), (x + .03, 0, .6), (x, 0, 1.15)], .10, .09, WOODD, n=5, m=9)
    for z, d in ((.48, .05), (.92, -.04)):
        limb(a, [(-1.75, -.08, z), (0, -.08, z + d), (1.75, -.08, z)], .07, .07, WOOD, n=6, m=8, line=.9)


def kz_weed(a):
    """ころがる 草の玉（中心が原点）"""
    g = np.random.default_rng(4)
    for i in range(20):
        u = g.normal(size=3); u /= np.linalg.norm(u)
        v = np.cross(u, g.normal(size=3)); v /= np.linalg.norm(v)
        r = g.uniform(.36, .50)
        t = np.linspace(0, g.uniform(3.4, 5.6), 12)
        limb(a, [tuple(r * (np.cos(q) * u + np.sin(q) * v) * (1 - .10 * np.sin(3 * q))) for q in t], .030, .018, (C("c89a58"), C("a87840"), C("e0b870"))[i % 3], n=13, m=4, line=.45)


def kz_gate(a):
    """牧場の門。丸太に、鍵の看板と 色の布"""
    for s in (-1, 1):
        lathe(a, [(.62, 0), (.60, .5), (.44, .8)], stones(STONE, STONE2, STONE3, .25, .5), (s * 3.0, 0, 0), n=20)
        limb(a, [(s * 3.0, 0, .3), (s * 2.96, 0, 2.6), (s * 3.0, 0, 5.3)], .22, .19, WOODD, n=8, m=14)
        limb(a, [(s * 2.95, 0, 3.6), (s * 2.1, 0, 4.7)], .10, .10, WOOD, n=4, m=10)
        a.blob(.26, GOLD, (s * 3.0, 0, 5.4), (1, 1, .7), 0, 2)
    limb(a, [(-3.7, 0, 4.72), (0, 0, 4.82), (3.7, 0, 4.72)], .20, .20, WOOD, n=10, m=14)
    a.box((2.9, .16, .95), planks(PLANK, PLANK2, .48), (0, -.12, 3.92), (0, 1.5, 0), bevel=.05)
    for x in (-1.1, 1.1):
        rope(a, (x, -.05, 4.7), (x, -.05, 4.35), .035, CREAM)
    a.blob(.24, BONE, (-.86, -.30, 4.0), (1, .5, .9), 0, 3, line=.8)
    for s in (-1, 1):
        limb(a, [(-.86 + s * .18, -.28, 4.06), (-.86 + s * .44, -.28, 4.12), (-.86 + s * .56, -.28, 4.32)], .06, .015, C("f0d8a8"), n=8, m=8, line=.7)
    key(a, .55, -.28, 3.92, .46)
    for i in range(9):
        x = -2.5 + i * .62
        cloth(a, (x - .22, -.24, 4.66), (.44, 0, 0), (.07, -.10, -.46 - .10 * (i % 2)), (RED, CREAM, TEAL, YEL)[i % 4], .06, (4, 4), line=.6) if abs(x) > 1.6 else None


# ---- 風馬。足と しっぽは 別の部品で、seamove.js が 動かす。前は -y
def kz_horse(a):
    c = lambda P: np.where((P[:, 2:3] < .98) & (np.abs(P[:, 1:2]) < .45), SKIN2, SKIN1)
    a.blob(.40, SKIN1, (0, .42, 1.22), (.92, 1.05, 1.0), 0, 4)
    a.blob(.40, SKIN1, (0, -.38, 1.22), (.90, 1.0, 1.06), 0, 4)
    limb(a, [(0, .5, 1.20), (0, .05, 1.14), (0, -.45, 1.22)], .37, .38, c, n=14, m=24)
    limb(a, [(0, -.50, 1.36), (0, -.78, 1.72), (0, -.90, 2.05)], .27, .17, SKIN1, n=14, m=20)
    limb(a, [(0, -.80, 2.14), (0, -1.06, 1.98), (0, -1.32, 1.76)], .185, .125, lambda P: np.where((np.abs(P[:, 0:1]) < .055) & (P[:, 1:2] < -.9), CREAM, np.where(P[:, 1:2] < -1.24, SKIN2, SKIN1)), n=14, m=20)
    a.blob(.135, SKIN2, (0, -1.35, 1.74), (1, .9, .95), 0, 3)
    for s in (-1, 1):
        limb(a, [(s * .09, -.80, 2.24), (s * .12, -.80, 2.40), (s * .10, -.84, 2.52)], .065, .012, SKIN1, n=8, m=10, line=.9)
        a.blob(.055, INK, (s * .165, -1.00, 2.06), (.6, 1, 1.25), 0, 2, line=0)
        a.blob(.018, CREAM, (s * .195, -1.015, 2.085), bump=0, sub=1, line=0)
        a.blob(.022, INK, (s * .07, -1.46, 1.77), bump=0, sub=1, line=0)
    for i in range(9):                                                                 # たてがみ
        t = i / 8
        y, z = -.88 + .46 * t, 2.30 - .78 * t
        limb(a, [(0, y, z), (.05 * (-1) ** i, y + .16, z + .06), (.09 * (-1) ** i, y + .30, z - .12)], .085, .015, MANE, n=8, m=8, line=.8)
    limb(a, [(0, -.90, 2.30), (0, -1.02, 2.28), (.03, -1.12, 2.14)], .07, .015, MANE, n=8, m=8, line=.7)
    sheet(a, lambda u, v: (.43 * np.sin((v - .5) * 2.5), -.30 + .62 * u, 1.19 + .43 * np.cos((v - .5) * 2.5)), 8, 15, lambda P: np.where(np.floor(P[:, 1:2] * 9) % 3 < 1, RED, np.where(np.floor(P[:, 1:2] * 9) % 3 < 2, C("2f9fb0"), YEL)), angle=70, th=.04, line=.9)
    a.blob(.24, WOODD, (0, .0, 1.64), (.95, 1.15, .40), 0, 3)                           # くら
    limb(a, [(0, -.24, 1.66), (0, -.27, 1.84)], .05, .07, WOOD, n=4, m=10, line=.8)
    for k in (.0, .33):                                                                 # くつわ
        a.tube(.165 - .2 * k * .25, .016, RED, (0, -1.02 - k * .55, 2.0 - k * .42), (48, 0, 0), n=20, m=6, line=.4)


def _leg(a, k):
    limb(a, [(0, 0, .05), (0, .03 * k, -.42), (0, -.03 * k, -.80), (0, 0, -1.02)], .155, .07, lambda P: np.where(P[:, 2:3] < -.72, CREAM, SKIN1), n=16, m=14)
    a.cyl(.10, .085, .14, MANE, (0, -.02, -1.16), n=14, bevel=.02)


def kz_hlegf(a):
    _leg(a, 1)


def kz_hlegb(a):
    a.blob(.20, SKIN1, (0, .02, -.02), (.75, 1, 1.2), 0, 3)
    _leg(a, -1.8)


def kz_htail(a):
    for i in range(5):
        x = (i - 2) * .03
        limb(a, [(0, 0, 0), (x, .22, .02), (x * 2.2, .42, -.28), (x * 3, .46, -.72)], .07, .012, MANE, n=14, m=8, line=.8)


# ---- 島の外まわり（広い砂漠）の目印
def kz_cave(a):
    """風穴の谷の入り口。赤い岩の かべに、うずまきの ほら穴。風の ふきながしと、回る石のわ"""
    for x, h, k in ((-4.3, 1.0, 1), (4.4, .92, 3)):
        rock_tower(a, [(2.7, -.6), (2.5, .6), (2.05, 1.8), (1.85, 3.6), (2.0, 5.4 * h), (1.75, 6.6 * h), (1.3, 7.4 * h), (1.25, 7.5 * h)], (x, .6, 0), 34, k)
    rock_tower(a, [(3.5, -.6), (3.4, 2.0), (3.2, 4.2), (2.9, 5.6), (2.0, 6.3), (1.9, 6.4)], (0, 3.0, 0), 36, 6)
    for i in range(13):                                                        # 口をふちどる 石のわ
        t = np.pi * (-.02 + 1.04 * i / 12)
        x, z = 2.25 * np.cos(t), .2 + 2.75 * np.sin(t)
        a.blob(.55, (STONE, STONE2, STONE3)[i % 3], (x, -.55, max(z, .25)), (1.05, .9, .95), .10, 2, i, line=.9)
    a.poly([(2.0 * np.cos(t), 2.55 * np.sin(t)) for t in np.linspace(0, np.pi, 26)], .1, INK, (0, -.15, .1), bevel=0, line=0)
    q = np.linspace(.4, 9.2, 46)                                              # おくの うずまき
    limb(a, [(.17 * t * np.cos(t), -.28, 1.45 + .17 * t * np.sin(t) * .9) for t in q], .03, .11, C("f6d49a"), n=80, m=6, line=0)
    for s in (-1, 1):
        a.cyl(.12, .15, 4.6, WOODD, (s * 3.0, -2.0, 0), n=14, bevel=.03)
        a.blob(.2, GOLD, (s * 3.0, -2.0, 4.7), bump=0, sub=3, line=.7)
        cloth(a, (s * 3.0, -2.0, 4.4), (s * 1.9, -.2, -.35), (0, 0, -.75), lambda P: np.where(np.floor(np.abs(P[:, 0:1]) * 2.4) % 2 < 1, TEAL, CREAM), .18)
    for i in range(4):
        a.box((3.6 - .25 * i, .5, .14), (STONE3, STONE)[i % 2], (0, -2.3 + .42 * i, .04), bevel=.05, line=.6)


def kz_palm(a):
    """水べの ヤシ。葉は やわらかく たれる"""
    pts = [(0, 0, -.1), (.12, 0, 1.3), (.42, .05, 2.7), (.95, .1, 4.1)]
    limb(a, pts, .27, .17, lambda P: np.where(np.floor(P[:, 2:3] * 3.4) % 2 < 1, TRUNK, WOODD), n=24, m=14)
    for i in range(9):
        t = i / 9 * 2 * np.pi + .2
        u, L = np.array([np.cos(t), np.sin(t)]), 2.1 + .25 * np.sin(i * 2.3)
        def leaf(s, w, u=u, L=L):
            b = .42 * np.sin(np.pi * min(1, s * .93 + .07)) * (w - .5) * 2
            return (.95 + u[0] * L * s - u[1] * b, .1 + u[1] * L * s + u[0] * b, 4.15 + .75 * np.sin(s * 2.1) - 1.75 * s * s - .28 * abs(w - .5) * 2)
        sheet(a, leaf, 9, 4, lambda P: np.where(np.sin(P[:, 0:1] * 7 + P[:, 1:2] * 5) > .1, LEAF, LEAF3), angle=70, th=.03, line=.7)
    for i in range(3):
        a.blob(.17, TRUNK, (.95 + .2 * np.cos(i * 2.1), .1 + .2 * np.sin(i * 2.1), 3.95), bump=0, sub=3, line=.7)


def kz_ruin(a):
    """むかしの 風車のあと。くずれた 丸い石の塔と、砂にささった 羽"""
    g = np.random.default_rng(4)
    for i in range(20):
        t = i / 20 * 2 * np.pi
        for k in range(int(2 + 4.2 * (.5 + .5 * np.sin(t * 1. + .6)) ** 1.3)):
            a.box((.88, .52, .46), (STONE, STONE2, STONE3)[(i * 3 + k) % 3], (2.5 * np.cos(t + k * .15), 2.5 * np.sin(t + k * .15), .2 + .47 * k), (g.normal() * 2, g.normal() * 2, np.degrees(t + k * .15) + 90), .09, line=.7)
    for (x, y, d, w) in ((3.6, -1.6, 32, 0), (-3.0, -2.6, -38, 8)):
        limb(a, [(x, y, -.3), (x + 1.4 * np.sin(np.radians(d)), y, 1.9), (x + 3.0 * np.sin(np.radians(d)), y, 4.0)], .11, .07, WOODD, n=6)
        for q in (.9, 1.7, 2.5, 3.3):
            s = np.sin(np.radians(d)) * q * .8
            a.box((1.1, .06, .08), WOOD, (x + s + .3, y, q), (0, d * .6, 0), .015, line=.5)
        cloth(a, (x + 1.0 * np.sin(np.radians(d)), y - .05, 1.3), (.95, 0, .1), (.6 * np.sin(np.radians(d)), 0, 1.1), RED, .10)
