"""くろがね村: さびに のまれた、鍵打ちの村。python world_build.py public/models/kuro.glb kuro
前は -Y。ここでは さびる前の色で作る。さびは、ゲームの中の材質（src/kuroview.js）が上から重ねる。
glow_ のつく部品は光る所（窓・灯り・炉の火）。村の色がもどると、灯がともる"""
import bmesh
import numpy as np


def setup(ns):
    global C, asset, limb
    asset, limb = ns["asset"], ns["limb"]
    C = lambda h: np.array(ns["C"](h), float)
    global WALL, WOOD, WOODD, IRON, IROND, TILE, TILE2, GOLD, STONE, STONED, INK, WHITE, RED, TEAL, LEAF, LEAF2, MOSS, ICE, CLAY, STRAW
    WALL, WOOD, WOODD = C("f6e7c6"), C("b07a46"), C("6e4630")
    IRON, IROND, TILE, TILE2 = C("56607e"), C("343a56"), C("38507c"), C("48679a")
    GOLD, STONE, STONED, INK, WHITE = C("f2b93c"), C("a7a6b8"), C("7d7b92"), C("241a30"), C("fffaf0")
    RED, TEAL, LEAF, LEAF2, MOSS, ICE, CLAY, STRAW = C("d8482f"), C("2f9a90"), C("3f9a48"), C("7cc94e"), C("6cae50"), C("bfe6fb"), C("c98258"), C("e0bd6c")
    for f in (kr_house_a, glow_house_a, kr_house_b, glow_house_b, kr_house_c, glow_house_c, kr_ice, kr_yagura, kr_hansho, kr_forge, glow_forge, kr_wheel, kr_stone, glow_stone, kr_gate,
              kr_well, kr_anvil, kr_keys, kr_tree, kr_leaf, kr_fence, kr_lamp, glow_lamp, kr_boat, kr_vane, kr_cart, kr_kite):
        asset(f)


def sheet(a, fn, nu, nv, col, angle=50, line=1., th=.14):
    """fn(u,v)=面の点。厚みをつけて、裏もふさぐ"""
    bm = bmesh.new()
    g = [[bm.verts.new(fn(u, v)) for u in np.linspace(0, 1, nu)] for v in np.linspace(0, 1, nv)]
    k = [[bm.verts.new((q.co.x, q.co.y, q.co.z - th)) for q in r] for r in g]
    for m, flip in ((g, 0), (k, 1)):
        for r, q in zip(m, m[1:]):
            for j in range(nu - 1):
                f = (r[j], r[j + 1], q[j + 1], q[j])
                bm.faces.new(f[::-1] if flip else f)
    rim = [(0, j) for j in range(nu)] + [(i, nu - 1) for i in range(1, nv)] + [(nv - 1, j) for j in range(nu - 2, -1, -1)] + [(i, 0) for i in range(nv - 2, 0, -1)]
    for (i, j), (p, q) in zip(rim, rim[1:] + rim[:1]):
        bm.faces.new((g[i][j], k[i][j], k[p][q], g[p][q]))
    a.add(bm, col, angle=angle, line=line)


def gable(a, w, d, h, z, x=0., y=0., over=.55, sag=.18, col=None, cap=None, turn=False):
    """切妻の鉄瓦屋根。丸瓦の畝が実際にふくらむ。むねは すこし反る。w,d=軒の半分、むねは x の向き"""
    col = TILE if col is None else col
    W, D = w + over, d + over
    n = max(8, int(W * 2 / .34))
    def side(s):
        def f(u, v):
            X = (u * 2 - 1) * W
            t = v
            Z = z - .10 + (h + .10) * (t - sag * np.sin(np.pi * t)) + .20 * (abs(X) / W) ** 3 + .055 * abs(np.cos(np.pi * u * n)) ** .6
            Y = s * D * (1 - t)
            return (x + X, y + Y, Z) if not turn else (x + Y, y + X, Z)
        return f
    def paint(P):
        q = (P[:, 0] - x) if not turn else (P[:, 1] - y)
        k = np.floor((q / W + 1) / 2 * n + .5).astype(int) % 2
        e = np.abs((P[:, 1] - y) if not turn else (P[:, 0] - x)) / D
        row = (np.floor(e * 7).astype(int) % 2)[:, None] * .10
        c = np.where((k == 0)[:, None], col, TILE2 if col is TILE else col * 1.25) * (1 - row)
        return np.where((e > .95)[:, None], IROND, c)
    for s in (-1, 1):
        sheet(a, side(s), n * 3 + 1, 7, paint, angle=60)
    L = (W * 2 + .1, .34, .30) if not turn else (.34, W * 2 + .1, .30)
    a.box(L, IROND, (x, y, z + h + .16), (0, 0, 0), .10)
    for s in (-1, 1):                                                 # 鬼瓦。まるい鍵あなの紋
        p = (x + s * (W - .02), y, z + h + .34) if not turn else (x, y + s * (W - .02), z + h + .34)
        r = (0, 90, 0) if not turn else (90, 0, 0)
        a.cyl(.27, .27, .18, IRON, (p[0] - (.09 if not turn else 0), p[1] + (.09 if turn else 0), p[2]), r, n=20, bevel=.04)
        a.cyl(.11, .11, .24, GOLD if cap is None else cap, (p[0] - (.12 if not turn else 0), p[1] + (.12 if turn else 0), p[2]), r, n=14, bevel=.02)


def body(a, w, d, h, x=0., y=0., z=.35, wall=None):
    """石の土台・しっくいの壁・黒い柱と はり"""
    wall = WALL if wall is None else wall
    a.box((w * 2 + .5, d * 2 + .5, .9), lambda P: np.where(((np.floor(P[:, 2:3] * 3) + np.floor((P[:, 0:1] + P[:, 1:2]) * 1.4)) % 2) < 1, STONE, STONED), (x, y, z - .45), (0, 0, 0), .09)
    a.box((w * 2, d * 2, h), wall, (x, y, z + h / 2), (0, 0, 0), .05)
    for sx in (-1, 1):
        for sy in (-1, 1):
            a.box((.26, .26, h), WOODD, (x + sx * w, y + sy * d, z + h / 2), (0, 0, 0), .05)
    for zz in (.14, h * .52, h - .12):
        for sy in (-1, 1):
            a.box((w * 2, .12, .17), WOODD, (x, y + sy * (d + .01), z + zz), (0, 0, 0), .03, line=.7)
        for sx in (-1, 1):
            a.box((.12, d * 2, .17), WOODD, (x + sx * (w + .01), y, z + zz), (0, 0, 0), .03, line=.7)


def ends(a, w, d, h, z, x=0., y=0., turn=False, col=None):
    """切妻の三角の壁"""
    c = WALL if col is None else col
    for s in (-1, 1):
        if not turn:
            a.poly([(-d, 0), (d, 0), (0, h - .1)], .16, c, (x + s * (w - .09), y, z), (0, 0, 90), .02)
            a.box((.14, .2, h - .3), WOODD, (x + s * (w + .01), y, z + (h - .3) / 2), (0, 0, 0), .03, line=.7)
        else:
            a.poly([(-d, 0), (d, 0), (0, h - .1)], .16, c, (x, y + s * (w - .09), z), (0, 0, 0), .02)
            a.box((.2, .14, h - .3), WOODD, (x, y + s * (w + .01), z + (h - .3) / 2), (0, 0, 0), .03, line=.7)


def win(a, x, y, z, w=.9, h=.8, s=1):
    a.box((w + .22, .16, h + .22), WOODD, (x, y, z), (0, 0, 0), .04, line=.8)
    for q in (-w / 4, w / 4):
        a.box((.06, .20, h), WOOD, (x + q, y - .03 * s, z), (0, 0, 0), .015, line=.5)
    a.box((w, .20, .06), WOOD, (x, y - .03 * s, z), (0, 0, 0), .015, line=.5)
    a.box((w + .5, .34, .09), IRON, (x, y - .10 * s, z + h / 2 + .20), (14 * s, 0, 0), .03, line=.8)


def gwin(a, x, y, z, w=.9, h=.8, s=1):
    a.box((w, .05, h), WHITE, (x, y - .075 * s, z), (0, 0, 0), .0, line=0)


def slide(a, x, y, z=.35, w=1.3, h=1.75, col=None):
    a.box((w + .3, .18, h + .16), WOODD, (x, y, z + h / 2 + .04), (0, 0, 0), .04)
    a.box((w, .20, h), WOOD, (x, y - .02, z + h / 2), (0, 0, 0), .03)
    for q in np.linspace(-w / 2 + .14, w / 2 - .14, 6):
        a.box((.05, .24, h * .62), WOODD, (x + q, y - .03, z + h * .62), (0, 0, 0), .01, line=.4)
    a.box((.06, .25, h), INK, (x, y - .02, z + h / 2), (0, 0, 0), .01, line=.4)
    c = TEAL if col is None else col                                  # のれん。鍵あなの もん
    for i in range(4):
        X = x + (i - 1.5) * w / 4
        sheet(a, lambda u, v, X=X: (X + (u - .5) * w / 4 * .94, y - .20 - .05 * np.sin(u * 3.1 + v * 2), z + h + .08 - v * .62), 5, 6, lambda P: np.where((np.hypot(P[:, 0:1] - x, P[:, 2:3] - (z + h - .2)) < .17), WHITE, c), th=.03, line=.7)


def step(a, x, y, w=1.7):
    a.box((w, .55, .34), STONE, (x, y, .17), (0, 0, 0), .07)
    a.box((w + .3, .45, .17), STONED, (x, y - .45, .085), (0, 0, 0), .06)


def key(a, x, y, z, s=1., col=None, flat=True, deg=0.):
    """大きな鍵のかざり。x-z の面に立つ。上が輪、下が歯"""
    c = GOLD if col is None else col
    big = s > .7
    a.tube(.34 * s, .095 * s, c, (x, y, z), (90, 0, 0), n=28 if big else 16, m=10 if big else 6)
    a.cyl(.085 * s, .075 * s, 1.15 * s, c, (x, y, z - .40 * s), (180, 0, 0), n=12 if big else 8, bevel=.01 if big else 0)
    for q, w in ((-1.18, .36), (-1.42, .46)):
        a.box((w * s, .13 * s, .15 * s), c, (x + w * s / 2, y, z + q * s), (0, 0, 0), .03 * s if big else 0)


# ---- 家
def kr_house_a(a):
    w, d, h = 2.7, 2.1, 2.3
    body(a, w, d, h); ends(a, w, d, 1.9, .35 + h); gable(a, w, d, 1.9, .35 + h)
    slide(a, -.9, -d - .03); step(a, -.9, -d - .5); win(a, 1.35, -d - .03, 1.75, 1.3, .85)
    for s in (-1, 1):
        win(a, s * .8, d + .03, 1.75, .9, .8, -1)
    a.box((.75, .75, 1.5), CLAY, (1.5, .7, 4.35), (0, 0, 0), .07); a.box((.95, .95, .22), IROND, (1.5, .7, 5.1), (0, 0, 0), .05)        # えんとつ
    a.box((1.15, .5, .36), WOOD, (1.35, -d - .42, .30), (0, 0, 0), .05)                # 植木の箱と つみまき
    for i in range(5):
        a.blob(.19, LEAF2 if i % 2 else LEAF, (.95 + i * .2, -d - .42, .58), (1, 1, .9), .1, 2, i)
    for j in range(3):
        for i in range(4 - j):
            a.cyl(.15, .15, .95, WOOD, (w + .42 + j * .02, -1.1 + i * .32 + j * .16, .16 + j * .27), (0, 0, 0) if 0 else (90, 0, 0), n=12, bevel=.02)


def glow_house_a(a):
    gwin(a, 1.35, -2.13, 1.75, 1.3, .85)
    for s in (-1, 1):
        gwin(a, s * .8, 2.13, 1.75, .9, .8, -1)


def kr_house_b(a):
    """仕事場。前がひらいて、鍵の見本が ずらりと かかる"""
    w, d, h = 3.1, 2.2, 2.5
    body(a, w, d, h); ends(a, w, d, 2.1, .35 + h); gable(a, w, d, 2.1, .35 + h)
    a.box((3.5, .3, 2.0), INK, (-.75, -d + .06, 1.38), (0, 0, 0), .03)                 # 仕事場の口
    for x in (-2.5, 1.0):
        a.box((.2, .36, 2.1), WOODD, (x, -d - .02, 1.4), (0, 0, 0), .03)
    a.box((3.9, .5, .2), WOOD, (-.75, -d - .1, .5), (0, 0, 0), .04); a.box((3.9, .4, .18), WOODD, (-.75, -d - .05, 2.45), (0, 0, 0), .04)
    for i in range(6):
        key(a, -2.15 + i * .56, -d - .18, 2.0, .44, [GOLD, IRON, CLAY][i % 3])
    sheet(a, lambda u, v: (-2.75 + u * 4.0, -d - .15 - 1.25 * v, 2.95 - .42 * v + .05 * np.cos(u * 40)), 41, 5, lambda P: np.where((np.floor((P[:, 0:1] + 2.75) / .5) % 2) < 1, RED, WHITE), th=.05)
    for x in (-2.6, 1.1):
        a.cyl(.06, .06, 2.5, WOODD, (x, -d - 1.3, 0), n=10)
    win(a, 2.1, -d - .03, 1.75, .95, .9)
    a.box((.16, .16, 1.5), WOODD, (w + .3, -d + .1, 3.0), (0, 90, 0), .03); a.box((.14, 1.0, 1.3), WOOD, (w + .78, -d + .1, 2.25), (0, 0, 0), .05)   # 看板
    key(a, w + .90, -d + .1, 2.55, .62)
    for s in (-1, 1):
        win(a, s * 1.2, d + .03, 1.8, 1, .8, -1)


def glow_house_b(a):
    gwin(a, 2.1, -2.23, 1.75, .95, .9)
    for s in (-1, 1):
        gwin(a, s * 1.2, 2.23, 1.8, 1, .8, -1)


def kr_house_c(a):
    """二階だて。下に石のかべ、上に縁がわ"""
    w, d, h = 2.3, 2.1, 2.1
    a.box((w * 2 + .3, d * 2 + .3, h + .35), lambda P: np.where(((np.floor(P[:, 2:3] * 2.2) + np.floor((P[:, 0:1] + P[:, 1:2]) * 1.1 + .5 * (np.floor(P[:, 2:3] * 2.2) % 2))) % 2) < 1, STONE, STONED), (0, 0, (h + .35) / 2), (0, 0, 0), .08)
    body(a, w + .15, d + .1, 1.9, z=.35 + h + .1)
    z = .35 + h + .1 + 1.9
    ends(a, d + .1, w + .15, 2.0, z, turn=True); gable(a, d + .1, w + .15, 2.0, z, turn=True)
    sheet(a, lambda u, v: (-w - .5 + u * (w * 2 + 1.0), -d - .1 - .95 * v, h + .52 - .38 * v + .05 * abs(np.cos(np.pi * u * 15))), 61, 5, lambda P: np.where((P[:, 1:2] < -d - .98), IROND, TILE), th=.10)
    slide(a, .7, -d - .18, .0, 1.35, 1.75, RED); win(a, -1.15, -d - .18, 1.35, .8, .7)
    win(a, -1.0, -d - .13, h + 1.55, 1.1, .9); win(a, 1.0, -d - .13, h + 1.55, 1.1, .9)
    for x in np.linspace(-w - .1, w + .1, 9):
        a.box((.08, .08, .55), WOODD, (x, -d - .50, h + .78), (0, 0, 0), .02, line=.6)
    a.box((w * 2 + .5, .10, .10), WOODD, (0, -d - .50, h + 1.08), (0, 0, 0), .02, line=.7)
    win(a, 0, d + .12, h + 1.5, 1.1, .85, -1); a.cyl(.3, .26, .5, CLAY, (-1.9, -d - .55, 0), n=18, bevel=.05); a.blob(.36, LEAF, (-1.9, -d - .55, .78), (1, 1, 1.1), .2, 2, 4, LEAF2)


def glow_house_c(a):
    gwin(a, -1.15, -2.28, 1.35, .8, .7)
    for x in (-1.0, 1.0):
        gwin(a, x, -2.23, 3.65, 1.1, .9)
    gwin(a, 0, 2.22, 3.6, 1.1, .85, -1)


# ---- 氷室。土をかぶせた石の蔵。冬の氷を、夏まで守る
def kr_ice(a):
    a.blob(4.1, MOSS, (0, 1.0, -.1), (1.12, 1.0, .88), .10, 4, 5, C("a4d86a"))
    for i, (x, y, r) in enumerate(((-3.6, -1.6, .8), (3.7, -1.4, .9), (-4.4, .6, .7), (4.5, .8, .65), (-2.6, -2.6, .55), (2.7, -2.7, .6))):
        a.blob(r, STONE, (x, y, .15), (1.1, 1, .85), .25, 2, i, C("c8c8d6"))
    a.box((3.5, 2.4, 3.1), STONED, (0, -2.0, 1.5), (0, 0, 0), .10)
    for i in range(7):                                                # 石組みの入り口（アーチ）
        t = np.pi * (i + .5) / 7
        a.box((.72, 1.0, .62), STONE, (np.cos(t) * 1.45, -3.05, 1.55 + np.sin(t) * 1.25), (0, -np.degrees(t) + 90, 0), .08)
    for s in (-1, 1):
        for j in range(3):
            a.box((.72, 1.0, .56), STONE if j % 2 else C("bab9ca"), (s * 1.48, -3.05, .28 + j * .56), (0, 0, 0), .08)
    a.poly([(-1.05, 0), (1.05, 0), (1.05, 1.6), (.75, 2.25), (0, 2.55), (-.75, 2.25), (-1.05, 1.6)], .24, WOOD, (0, -3.12, 0), (0, 0, 0), .04)
    for z in (.55, 1.6):
        a.box((2.05, .34, .17), IRON, (0, -3.12, z), (0, 0, 0), .03)
    a.cyl(.26, .26, .2, GOLD, (.0, -3.24, 1.12), (90, 0, 0), n=20, bevel=.03); a.cyl(.07, .07, .26, INK, (0, -3.24, 1.16), (90, 0, 0), n=10); a.box((.07, .27, .18), INK, (0, -3.36, 1.05), (0, 0, 0), .01, line=0)
    for i in range(8):                                                # つらら と、戸のすきまの つめたい氷
        x = -1.4 + i * .4
        a.cyl(.085, .005, .42 + .22 * ((i * 7) % 3), ICE, (x, -3.60, 2.72 + .18 * np.cos(x)), (180, 0, 0), n=10, line=.7)
    gable(a, 1.9, 1.0, .8, 3.1, y=-2.9, over=.35, sag=.1)
    for i, (x, y, r, s) in enumerate(((-2.2, -3.7, .42, 1.3), (-2.6, -3.2, .3, 1.7), (2.3, -3.8, .5, 1.0), (2.8, -3.3, .34, 1.5))):
        a.box((r * 1.6, r * 1.4, r * 1.5 * s), ICE, (x, y, r * .7 * s), (4 * i, 6, 20 * i), .07, taper=.86)
    for s in (-1, 1):                                                 # 氷の結晶の しるし
        for k in range(3):
            a.box((.09, .08, .78), WHITE, (s * 2.35, -2.45, 2.15), (0, 60 * k, 0), .02, line=.5)


# ---- 火の見やぐら と 半鐘
def kr_yagura(a):
    for sx in (-1, 1):
        for sy in (-1, 1):
            limb(a, [(sx * 1.75, sy * 1.75, -.3), (sx * 1.32, sy * 1.32, 3.6), (sx * 1.0, sy * 1.0, 7.4)], .21, .15, WOODD, 8, 12)
            a.box((.8, .8, .5), STONE, (sx * 1.75, sy * 1.75, .1), (0, 0, 0), .09)
    for z, r in ((1.9, 1.56), (3.9, 1.32), (5.7, 1.14)):
        for s in (-1, 1):
            a.box((r * 2 + .5, .17, .22), WOOD, (0, s * r, z), (0, 0, 0), .04); a.box((.17, r * 2 + .5, .22), WOOD, (s * r, 0, z), (0, 0, 0), .04)
    for z0, z1, r0, r1 in ((.4, 1.9, 1.7, 1.56), (1.9, 3.9, 1.56, 1.32), (3.9, 5.7, 1.32, 1.14)):  # すじかい
        for s in (-1, 1):
            for k in (-1, 1):
                limb(a, [(k * r0, s * r0, z0), (-k * r1, s * r1, z1)], .07, .07, WOOD, 2, 8, line=.7)
                limb(a, [(s * r0, k * r0, z0), (s * r1, -k * r1, z1)], .07, .07, WOOD, 2, 8, line=.7)
    a.box((3.5, 3.5, .24), WOOD, (0, 0, 7.35), (0, 0, 0), .05)
    for s in (-1, 1):
        a.box((3.5, .11, .11), RED, (0, s * 1.68, 8.15), (0, 0, 0), .03); a.box((.11, 3.5, .11), RED, (s * 1.68, 0, 8.15), (0, 0, 0), .03)
        for x in np.linspace(-1.68, 1.68, 6):
            a.box((.10, .10, .75), RED, (x, s * 1.68, 7.8), (0, 0, 0), .02, line=.7); a.box((.10, .10, .75), RED, (s * 1.68, x, 7.8), (0, 0, 0), .02, line=.7)
    for sx in (-1, 1):
        for sy in (-1, 1):
            a.cyl(.11, .11, 2.5, WOODD, (sx * 1.3, sy * 1.3, 7.4), n=12)
    gable(a, 1.45, 1.45, 1.25, 9.75, over=.7, sag=.14); ends(a, 1.35, 1.45, 1.25, 9.75, col=RED)
    for s in (-1, 1):                                                 # はしご（前）
        limb(a, [(s * .38, -2.75, 0), (s * .33, -1.75, 7.6)], .07, .06, WOOD, 4, 8)
    for i in range(15):
        t = (i + .6) / 15.5
        a.cyl(.045, .045, .74, WOOD, (-.37, -2.75 + t, t * 7.6), (0, 90, 0), n=8, line=.6)


def kr_hansho(a):
    """半鐘。つり元が原点"""
    bm = bmesh.new()
    rz = [(0, .0), (.20, -.02), (.40, -.10), (.47, -.28), (.49, -.60), (.52, -.92), (.60, -1.10), (.60, -1.20), (.50, -1.20), (.46, -.95)]
    rows = [[bm.verts.new((r * np.cos(t), r * np.sin(t), z - .24)) for t in np.linspace(0, 2 * np.pi, 32, endpoint=False)] for r, z in rz[1:]]
    for p, q in zip(rows, rows[1:]):
        for j in range(32):
            bm.faces.new((p[j], p[(j + 1) % 32], q[(j + 1) % 32], q[j]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1])
    a.add(bm, lambda P: np.where((np.abs(P[:, 2:3] + .62) < .05) | (np.abs(P[:, 2:3] + 1.22) < .06), C("fff0a0"), GOLD), angle=60)
    for i in range(12):
        t = i * np.pi / 6
        a.blob(.05, GOLD, (.48 * np.cos(t), .48 * np.sin(t), -.46), (1, 1, 1), 0, 2, line=.5)
    a.tube(.12, .05, IROND, (0, 0, -.12), (90, 0, 0), n=18, m=8)


# ---- たたら場。村の いちばん奥の、大きな炉
def kr_forge(a):
    w, d, h = 6.2, 3.6, 3.3
    a.box((w * 2 + 1.2, d * 2 + 1.2, .8), lambda P: np.where(((np.floor(P[:, 2:3] * 3) + np.floor((P[:, 0:1] + P[:, 1:2]) * .9)) % 2) < 1, STONE, STONED), (0, 0, .1), (0, 0, 0), .12)
    body(a, w, d, h, z=.5, wall=C("efe0c4")); z = .5 + h
    gable(a, w, d, 2.5, z, over=.9); ends(a, w, d, 2.5, z)
    gable(a, 2.6, 1.3, 1.1, z + 2.6, over=.4, sag=.1); a.box((5.0, 2.3, 1.2), WOODD, (0, 0, z + 2.2), (0, 0, 0), .05)            # けむり出しの 小屋根
    for x in np.linspace(-2.2, 2.2, 9):
        a.box((.12, 2.42, .7), WOOD, (x, 0, z + 2.45), (0, 0, 0), .02, line=.6)
    # 炉の口。鍵あなの形にひらく
    a.box((5.4, .9, 3.9), lambda P: np.where(((np.floor(P[:, 2:3] * 1.9) + np.floor(P[:, 0:1] * 1.1 + .5 * (np.floor(P[:, 2:3] * 1.9) % 2))) % 2) < 1, C("6f6c86"), C("5d5a76")), (0, -d - .05, 2.1), (0, 0, 0), .12)
    a.tube(1.02, .22, IRON, (0, -d - .52, 2.55), (90, 0, 0), n=36, m=10); a.poly([(-.62, 0), (.62, 0), (.40, 1.9), (-.40, 1.9)], .3, IRON, (0, -d - .46, .25), (0, 0, 0), .05)
    a.cyl(.90, .90, .14, INK, (0, -d - .43, 2.55), (90, 0, 0), n=32); a.poly([(-.44, 0), (.44, 0), (.27, 1.9), (-.27, 1.9)], .12, INK, (0, -d - .62, .35), (0, 0, 0), .0)
    a.box((3.6, 1.5, .3), STONE, (0, -d - .9, .35), (0, 0, 0), .08); a.box((4.2, 2.3, .22), STONED, (0, -d - 1.1, .1), (0, 0, 0), .07)
    for s in (-1, 1):                                                 # 太い煙突と、ふいごの 箱
        a.cyl(1.05, .72, 6.9, lambda P: np.where(((np.floor(P[:, 2:3] * 2.1) + np.floor(np.arctan2(P[:, 1:2] - .8, P[:, 0:1] - s * 4.2) * 2.6)) % 2) < 1, CLAY, C("b06a46")), (s * 4.2, .8, 3.2), n=28, bevel=.05)
        for zz in (6.9, 9.4):
            a.tube(.92 - .06 * (zz - 6.9) / 2.5, .11, IRON, (s * 4.2, .8, zz), n=28, m=8)
        a.cyl(.92, .92, .4, IROND, (s * 4.2, .8, 9.95), n=28, bevel=.08)
        a.box((1.5, 1.7, 1.2), WOOD, (s * 3.9, -d - .95, .9), (0, 0, 0), .07); a.cyl(.07, .07, 1.5, IRON, (s * 3.9, -d - 1.7, 1.2), (90, 0, 0), n=10); a.box((.7, .12, .14), WOODD, (s * 3.9, -d - 3.1, 1.2), (0, 0, 0), .03)
        for q in (-.4, .4):
            a.box((1.56, .12, 1.26), IRON, (s * 3.9, -d - .95 + q, .9), (0, 0, 0), .02, line=.6)
        win(a, s * 4.9, -d - .03, 2.5, 1.2, 1.0)
    key(a, 0, -d - 1.0, 5.15, 1.25)                                   # 村のしるし。大きな金の鍵
    for s in (-1, 1):
        limb(a, [(s * 1.5, -d - .3, 4.5), (s * .9, -d - .9, 5.0), (s * .45, -d - 1.0, 5.15)], .09, .07, IRON, 6, 8)


def glow_forge(a):
    a.cyl(.84, .84, .06, WHITE, (0, -4.09, 2.55), (90, 0, 0), n=32, line=0); a.poly([(-.40, 0), (.40, 0), (.24, 1.9), (-.24, 1.9)], .04, WHITE, (0, -4.30, .38), (0, 0, 0), 0, line=0)
    for s in (-1, 1):
        gwin(a, s * 4.9, -3.63, 2.5, 1.2, 1.0)


def kr_wheel(a):
    """たたら場の水車。まん中が原点、じくは x"""
    for x in (-.55, .55):
        a.tube(2.1, .13, WOOD, (x, 0, 0), (0, 90, 0), n=44, m=8); a.tube(1.25, .09, WOOD, (x, 0, 0), (0, 90, 0), n=36, m=8)
        for i in range(8):
            t = i * np.pi / 4
            limb(a, [(x, 0, 0), (x, 2.1 * np.cos(t), 2.1 * np.sin(t))], .09, .08, WOODD, 2, 8, line=.7)
    for i in range(16):
        t = i * np.pi / 8
        a.box((1.3, .09, .62), WOOD, (0, 2.05 * np.cos(t), 2.05 * np.sin(t)), (np.degrees(t) - 90, 0, 0), .02, line=.7)
    a.cyl(.22, .22, 2.0, IRON, (-1.0, 0, 0), (0, 90, 0), n=16, bevel=.04)


# ---- 石碑・門・井戸・金床・鍵すだれ
def kr_stone(a):
    for r, z, h in ((2.5, 0, .3), (2.0, .3, .3), (1.5, .6, .28)):
        a.cyl(r, r - .06, h, STONE if r != 2.0 else STONED, (0, 0, z), n=8, bevel=.06)
    a.poly([(-.95, 0), (.95, 0), (1.05, 2.3), (.74, 3.25), (.0, 3.7), (-.72, 3.3), (-1.0, 2.3)], .72, STONE, (0, 0, .85), (0, 0, 0), .14)
    a.tube(.43, .08, IROND, (0, -.37, 3.25), (90, 0, 0), n=30, m=8); a.box((.15, .12, 1.45), IROND, (0, -.37, 2.1), (0, 0, 0), .03)
    for z, w in ((1.52, .44), (1.82, .34)):
        a.box((w, .12, .14), IROND, (w / 2, -.37, z), (0, 0, 0), .03)
    for s in (-1, 1):                                                 # ふたつの名前が刻まれた 札
        a.box((.30, .10, 1.1), STONED, (s * .66, -.36, 1.8), (0, 0, 0), .03)
        for k in range(4):
            a.box((.17, .05, .05), INK, (s * .66, -.43, 2.2 - k * .25), (0, 8 * s * (-1) ** k, 0), .01, line=0)
    for i, (x, y) in enumerate(((-1.7, -1.3), (1.8, -1.0), (-1.5, 1.5), (1.4, 1.6))):
        a.blob(.3, MOSS, (x, y, .36), (1.2, 1, .6), .2, 2, i)


def glow_stone(a):
    a.tube(.43, .05, WHITE, (0, -.43, 3.25), (90, 0, 0), n=30, m=8, line=0); a.box((.08, .04, 1.4), WHITE, (0, -.44, 2.1), (0, 0, 0), 0, line=0)
    for z, w in ((1.52, .40), (1.82, .30)):
        a.box((w, .04, .07), WHITE, (w / 2, -.44, z), (0, 0, 0), 0, line=0)


def kr_gate(a):
    """村の門。柱は鍵のじく、笠木の上に 大きな鍵の輪"""
    for s in (-1, 1):
        a.box((1.3, 1.3, .8), STONE, (s * 3.0, 0, .2), (0, 0, 0), .12); a.cyl(.36, .31, 5.4, IRON, (s * 3.0, 0, .4), n=24, bevel=.05)
        for z in (1.1, 3.0, 4.7):
            a.tube(.37, .08, GOLD, (s * 3.0, 0, z), n=24, m=8)
        for q, w in ((.95, .7), (1.45, .5)):
            a.box((w, .34, .26), IRON, (s * (3.0 + w / 2 + .25), 0, q + .9), (0, 0, 0), .05)
    sheet(a, lambda u, v: ((u * 2 - 1) * 4.5, (v - .5) * 1.0, 5.75 + .55 * abs(u * 2 - 1) ** 2.4 + .12 * np.sin(np.pi * v)), 33, 7, IROND, th=.36)
    a.box((7.0, .34, .40), WOODD, (0, 0, 4.85), (0, 0, 0), .06)
    a.box((2.6, .3, 1.0), WOOD, (0, -.12, 5.25), (0, 0, 0), .06); a.tube(.74, .17, GOLD, (0, 0, 7.05), (90, 0, 0), n=36, m=12); a.cyl(.25, .25, .34, RED, (0, .17, 7.05), (90, 0, 0), n=20, bevel=.05)
    for i in range(7):                                                # つるした鍵。風で鳴るはずの 鍵すだれ
        x = -2.1 + i * .7
        a.cyl(.018, .018, .30 + .14 * (i % 2), INK, (x, 0, 4.68), (180, 0, 0), n=6, line=.4); key(a, x, 0, 4.18 - .14 * (i % 2), .40, [GOLD, IRON, CLAY][i % 3])


def kr_well(a):
    a.cyl(1.05, 1.0, .95, lambda P: np.where(((np.floor(P[:, 2:3] * 3.2) + np.floor(np.arctan2(P[:, 1:2], P[:, 0:1]) * 2.4)) % 2) < 1, STONE, STONED), (0, 0, 0), n=28, bevel=.05); a.tube(1.0, .13, STONE, (0, 0, .95), n=32, m=10); a.cyl(.84, .84, .05, C("3a6f9c"), (0, 0, .93), n=28, line=0)
    for s in (-1, 1):
        a.box((.2, .2, 2.5), WOODD, (s * 1.1, 0, 1.5), (0, 0, 0), .04)
    a.cyl(.12, .12, 2.5, WOOD, (-1.25, 0, 2.15), (0, 90, 0), n=14, bevel=.02); gable(a, 1.15, .8, .7, 2.75, over=.3, sag=.1); a.cyl(.02, .02, .7, INK, (.3, 0, 2.1), (180, 0, 0), n=6); a.cyl(.19, .23, .34, WOOD, (.3, 0, 1.1), n=16, bevel=.03); a.tube(.22, .03, IRON, (.3, 0, 1.3), n=18, m=6)


def kr_anvil(a):
    a.cyl(.62, .55, .62, WOOD, (0, 0, 0), n=20, bevel=.05); a.tube(.60, .05, IRON, (0, 0, .42), n=24, m=6)
    a.box((.62, .5, .3), IROND, (0, 0, .76), (0, 0, 0), .05, taper=.7); a.box((.42, .36, .28), IRON, (0, 0, 1.0), (0, 0, 0), .04); a.box((1.15, .52, .27), IRON, (.05, 0, 1.25), (0, 0, 0), .05); a.cyl(.22, .03, .62, IRON, (-.5, 0, 1.25), (0, -90, 0), n=16)
    limb(a, [(.15, -.5, 1.55), (.42, .55, 1.50)], .045, .045, WOOD, 2, 8); a.box((.24, .5, .24), IROND, (.15, -.42, 1.53), (0, 0, 14), .04)


def kr_keys(a):
    """鍵かけの たな。名札のついた 鍵が ならぶ"""
    for s in (-1, 1):
        a.box((.18, .18, 2.3), WOODD, (s * 1.5, 0, 1.15), (0, 0, 0), .03); a.box((.3, .9, .16), STONED, (s * 1.5, 0, .05), (0, 0, 0), .04)
    for z in (2.2, 1.25):
        a.box((3.3, .14, .15), WOOD, (0, 0, z), (0, 0, 0), .03)
        for i in range(5):
            x = -1.2 + i * .6
            key(a, x, -.1, z - .28, .40, [IRON, GOLD, CLAY, TEAL, IRON][(i + int(z)) % 5]); a.box((.15, .03, .2), WHITE, (x + .17, -.14, z - .35), (0, 12, 0), .01, line=.5)
    gable(a, 1.6, .35, .35, 2.35, over=.2, sag=.05)


def kr_tree(a):
    limb(a, [(0, 0, -.2), (.15, .05, 1.0), (-.12, 0, 2.1), (.18, .1, 3.3)], .34, .12, WOODD, 12, 12)
    for p in ([(0, 0, 1.5), (.7, .1, 2.2), (1.25, 0, 3.0)], [(-.05, 0, 1.9), (-.7, -.2, 2.6), (-1.15, -.1, 3.4)], [(.05, .05, 2.4), (.15, .7, 3.0), (.1, 1.0, 3.6)], [(0, 0, 2.2), (.1, -.6, 2.8), (.35, -.95, 3.5)], [(1.0, .05, 2.6), (1.5, .3, 2.9)], [(-.9, -.15, 3.0), (-1.5, .1, 3.2)]):
        limb(a, p, .13, .035, WOODD, 8, 8, line=.8)
    for i in range(4):
        t = i * 1.57 + .4
        limb(a, [(0, 0, .25), (.4 * np.cos(t), .4 * np.sin(t), .05), (.75 * np.cos(t), .75 * np.sin(t), -.12)], .17, .05, WOODD, 6, 8)


def kr_leaf(a):
    for i, (x, y, z, r) in enumerate(((.2, .1, 4.0, 1.15), (1.25, 0, 3.35, .85), (-1.2, -.05, 3.7, .9), (.1, .95, 3.75, .8), (.35, -.95, 3.7, .82), (-.45, .2, 4.6, .75))):
        a.blob(r, LEAF, (x, y, z), (1.08, 1.05, .84), .2, 3, i, LEAF2)


def kr_fence(a):
    for x in (-.95, 0, .95):
        a.box((.16, .16, 1.15), IRON, (x, 0, .5), (0, 0, 0), .03); a.blob(.12, GOLD, (x, 0, 1.15), (1, 1, 1.2), 0, 2, line=.7)
    for z in (.42, .85):
        a.box((2.05, .08, .10), IRON, (0, 0, z), (0, 0, 0), .02, line=.8)


def kr_lamp(a):
    a.cyl(.26, .22, .2, STONE, (0, 0, 0), n=16, bevel=.04); a.cyl(.075, .065, 2.5, IRON, (0, 0, .1), n=14); limb(a, [(0, 0, 2.5), (.05, 0, 2.85), (.45, 0, 2.95), (.62, 0, 2.78)], .05, .04, IRON, 8, 8)
    a.cyl(.03, .2, .18, IROND, (.62, 0, 2.55), n=6, bevel=.0) if 0 else a.cyl(.27, .06, .2, IROND, (.62, 0, 2.56), n=12, bevel=.01); a.cyl(.15, .15, .06, IROND, (.62, 0, 2.08), n=12)
    for i in range(4):
        t = i * np.pi / 2 + .4
        a.cyl(.016, .016, .44, IROND, (.62 + .17 * np.cos(t), .17 * np.sin(t), 2.12), n=6, line=.4)


def glow_lamp(a):
    a.cyl(.13, .15, .40, WHITE, (.62, 0, 2.14), n=14, line=0)


def kr_boat(a):
    """浜に うちあげられた、古い荷船"""
    bm = bmesh.new()
    us, vs = np.linspace(-1, 1, 25), np.linspace(-1, 1, 15)
    g = [[bm.verts.new((v * 1.25 * (1 - .72 * abs(u) ** 2.6) * (1 - .0 * v), u * 3.6, .12 + 1.05 * abs(v) ** 2.2 + .62 * abs(u) ** 3)) for v in vs] for u in us]
    for i in range(24):
        for j in range(14):
            bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
    r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in r["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.x *= .9; v.co.z += .10
    a.add(bm, lambda P: np.where((np.floor(P[:, 2:3] * 4.5) % 2) < 1, WOOD, C("99683c")), angle=50)
    for y in (-1.6, 0, 1.6):
        a.box((2.0, .3, .09), WOODD, (0, y, .95), (0, 0, 0), .02)
    a.cyl(.10, .08, 3.4, WOODD, (0, .5, .5), (8, 0, 6), n=12); a.box((1.9, .09, .09), WOODD, (.2, .05, 3.3), (0, 6, 0), .02); sheet(a, lambda u, v: (-.65 + u * 1.7, .0 - .25 * np.sin(u * 3.1) * np.sin(v * 2.6), 3.25 - v * (1.5 + .35 * np.sin(u * 17))), 21, 9, lambda P: np.where((np.floor(P[:, 0:1] * 2.2) % 2) < 1, WHITE, TEAL), th=.03)


def kr_vane(a):
    """風見。鳥のかわりに 鍵がまわる。原点=じくの上"""
    a.tube(.3, .08, GOLD, (-.75, 0, .1), (90, 0, 0), n=26, m=8); a.cyl(.06, .06, 1.5, GOLD, (-.48, 0, .1), (0, 90, 0), n=10)
    for x in (.62, .88):
        a.box((.13, .1, .34), GOLD, (x, 0, -.08), (0, 0, 0), .02)
    a.blob(.11, RED, (0, 0, .1), (1, 1, 1), 0, 2)


def kr_cart(a):
    a.box((1.5, 2.1, .14), WOOD, (0, 0, .78), (0, 0, 0), .03)
    for s in (-1, 1):
        a.box((.09, 2.1, .42), WOODD, (s * .72, 0, 1.05), (0, 0, 0), .02); a.tube(.56, .08, WOODD, (s * .92, .15, .58), (0, 90, 0), n=28, m=8); a.cyl(.13, .13, .2, IRON, (s * .92 - .1, .15, .58), (0, 90, 0), n=12)
        for i in range(4):
            a.box((.07, 1.05, .07), WOOD, (s * .92, .15, .58), (45 * i, 0, 0), .01, line=.6)
        limb(a, [(s * .6, -1.0, .78), (s * .55, -2.2, .55)], .055, .045, WOOD, 2, 8)
    for i, (x, y, z) in enumerate(((-.3, .5, 1.02), (.3, .45, 1.02), (0, .1, 1.05), (-.32, -.35, 1.0), (.34, -.3, 1.02), (0, .35, 1.3))):
        a.blob(.28, IRON if i % 2 else STONED, (x, y, z), (1.1, 1, .8), .3, 2, i)


def kr_kite(a):
    """大だこの骨と、やぶれた紙。たたら場の屋根に ひっかかっている"""
    sheet(a, lambda u, v: ((u - .5) * 1.7 * (1 - .15 * v), -.16 * np.sin(np.pi * u), v * 1.9), 13, 13, lambda P: np.where(np.hypot(P[:, 0:1], P[:, 2:3] - 1.05) < .5, RED, np.where((P[:, 2:3] < .22) | (P[:, 2:3] > 1.68), TEAL, WHITE)), th=.03)
    for p in ([(0, .05, -.1), (0, .05, 2.05)], [(-.9, .05, .55), (.9, .05, 1.45)], [(.9, .05, .55), (-.9, .05, 1.45)]):
        limb(a, p, .035, .035, WOOD, 2, 6, line=.5)
