"""宵あかり島: 夜の海にうかぶ、遊び場の島。python world_build.py public/models/yoi.glb yoi
前は -Y。glow_ のつく部品は光る所（窓・ちょうちん・縁の灯り）で、JSで色をつける"""
import bmesh
import numpy as np


def setup(ns):
    global C, asset, limb
    asset, limb = ns["asset"], ns["limb"]
    C = lambda h: np.array(ns["C"](h), float)
    global VER, VERD, TILE, TILE2, GOLD, GOLDD, INK, CREAM, WOOD, WOODD, NAVY, PLUM, WHITE, RED, STONE
    VER, VERD, TILE, TILE2 = C("d8402c"), C("8f2230"), C("254a66"), C("35688a")
    GOLD, GOLDD, INK, CREAM = C("f5bd3c"), C("b5762a"), C("241636"), C("fff0d0")
    WOOD, WOODD, NAVY, PLUM, WHITE, RED, STONE = C("a8693c"), C("6b3d2c"), C("2b2a63"), C("6c4196"), C("ffffff"), C("e2483a"), C("8d88ab")
    for f in (yo_palace, glow_palace, yo_gate, glow_gate, yo_lamp, glow_lamp, yo_rail, yo_slot, glow_slot, yo_wheel, glow_wheel, yo_disc, yo_cards, glow_cards, yo_bank, glow_bank,
              yo_pond, glow_pond, yo_race, glow_race, yo_big, glow_big, yo_pine, yo_rock, yo_fox, yo_boat, glow_boat):
        asset(f)


def roof(a, w, d, h, z, y=0., over=.9, up=.42, col=None, ridge=.42, n=9, th=.16):
    """そりのある瓦屋根。角が上へはねる。w,d=軒の半分の幅。瓦の列は色の帯で見せる"""
    col = TILE if col is None else col
    W, D = w + over, d + over
    per = []
    for sx, sy, ax in ((0, -1, 0), (1, 0, 1), (0, 1, 0), (-1, 0, 1)):
        for i in range(24):
            u = -1 + 2 * i / 24
            per.append((u, -1.) if (sx, sy) == (0, -1) else (1., u) if (sx, sy) == (1, 0) else (-u, 1.) if (sx, sy) == (0, 1) else (-1., -u))
    per = np.array(per)
    bm = bmesh.new()
    rows = []
    for i in range(n):
        t = i / (n - 1)
        kx, ky = 1 - t * (1 - ridge), 1 - t * .97
        lift = up * (np.abs(per[:, 0]) * np.abs(per[:, 1])) ** 5 * (1 - t) ** 2
        zz = z + h * (t ** 1.45) + lift
        rows.append([bm.verts.new((p[0] * W * kx, y + p[1] * D * ky, q)) for p, q in zip(per, zz)])
    low = [bm.verts.new((v.co.x * .985, y + (v.co.y - y) * .985, v.co.z - th)) for v in rows[0]]
    inn = [bm.verts.new((v.co.x * .55, y + (v.co.y - y) * .55, z - th * .3)) for v in rows[0]]
    m = len(per)
    for r0, r1 in [*zip(rows, rows[1:]), (low, rows[0]), (inn, low)]:
        for j in range(m):
            bm.faces.new((r0[j], r0[(j + 1) % m], r1[(j + 1) % m], r1[j]))
    bm.faces.new(rows[-1])
    def paint(P):
        X, Y = P[:, 0], P[:, 1] - y
        front = np.abs(Y) / D > np.abs(X) / W * .98 - .0
        s = np.where(front, X, Y)
        q = np.where((np.floor(s / .30).astype(int) % 2 == 0)[:, None], col, TILE2 if col is TILE else col * 1.35)
        edge = (P[:, 2] < z + h * .035 + up * .9 * (np.abs(X / W) * np.abs(Y / D)) ** 5)[:, None]
        return np.where(edge, GOLD, q)
    a.add(bm, paint, angle=50)
    a.box((W * 2 * ridge + .5, .34, .34), GOLD, (0, y, z + h + .10), (0, 0, 0), .10)
    for s in (-1, 1):                                                 # 棟の飾り
        limb(a, [(s * W * ridge, y, z + h + .15), (s * (W * ridge + .45), y, z + h + .35), (s * (W * ridge + .55), y, z + h + .95)], .20, .05, GOLD, 8, 10)


def posts(a, xs, y, z0, h, r=.16, col=None):
    for x in xs:
        a.cyl(r, r, h, VER if col is None else col, (x, y, z0), n=16, bevel=.02)
        a.cyl(r * 1.35, r * 1.35, .22, GOLD, (x, y, z0), n=16, bevel=.04)
        a.box((r * 4.2, r * 2.4, .18), GOLD, (x, y, z0 + h - .10), (0, 0, 0), .04)


def rail(a, w, y, z, n):
    for q in (.30, .62):
        a.box((w * 2, .10, .10), VER, (0, y, z + q), (0, 0, 0), .03, line=.8)
    for x in np.linspace(-w, w, n):
        a.box((.12, .14, .80), VER, (x, y, z + .38), (0, 0, 0), .03, line=.8)
        a.blob(.12, GOLD, (x, y, z + .86), (1, 1, 1.2), 0, 2, line=.7)


def lantern(a, x, y, z, r=.30, h=.62, col=None, line=.9):
    a.cyl(r * .55, r * .55, .08, INK, (x, y, z + h / 2 - .02), n=16, bevel=.02, line=line)
    a.cyl(r * .55, r * .55, .08, INK, (x, y, z - h / 2 - .06), n=16, bevel=.02, line=line)
    a.cyl(.02, .02, .30, INK, (x, y, z + h / 2), n=6, line=.5)
    limb(a, [(x, y, z - h / 2 - .05), (x, y, z - h / 2 - .32)], .04, .07, GOLD, 5, 8, line=.6)


def glow_lantern(a, x, y, z, r=.30, h=.62, col=None):
    for i in range(4):                                                # ふくらんだ紙の段
        t0, t1 = -1 + .5 * i, -.5 + .5 * i
        q0, q1 = r * np.sqrt(1 - .62 * t0 * t0), r * np.sqrt(1 - .62 * t1 * t1)
        a.cyl(q0, q1, h / 4, (WHITE if col is None else col) * (.88 + .12 * (i % 2)), (x, y, z + t0 * h / 2), n=14, line=0)


# ---- 御殿（奥。3段のやぐら）
def yo_palace(a):
    a.box((19, 8.4, .8), STONE, (0, 0, .4), (0, 0, 0), .12)
    a.box((18, 7.6, .35), GOLD, (0, 0, .95), (0, 0, 0), .10)
    for k in range(4):                                                # 正面の段
        a.box((7.2, .55, .28), STONE * (1.12 - .05 * k), (0, -6.0 + .50 * k, .14 + .24 * k), (0, 0, 0), .05)
    a.box((15.6, 5.6, 4.4), CREAM, (0, .2, 3.3), (0, 0, 0), .10)
    posts(a, np.linspace(-8, 8, 7), -3.35, 1.1, 4.2, .24)
    a.box((16.8, .42, .52), VERD, (0, -3.35, 5.15), (0, 0, 0), .08)
    for x in np.linspace(-6.9, 6.9, 6):                               # 欄間
        a.tube(.34, .06, GOLD, (x, -3.60, 5.12), (90, 0, 0), n=24, m=8, line=.6)
    for x in (-6.6, -4.0, 4.0, 6.6):
        for q in (-.8, 0, .8):
            a.box((.10, .16, 2.5), VERD, (x + q, -2.68, 3.1), (0, 0, 0), .02, line=.7)
        for q in (2.3, 3.1, 3.9):
            a.box((1.9, .14, .10), VERD, (x, -2.68, q), (0, 0, 0), .02, line=.7)
    roof(a, 8.6, 3.7, 2.1, 5.5, over=1.5, up=.9)
    a.box((10.6, 3.8, 2.9), CREAM, (0, .3, 8.3), (0, 0, 0), .10)
    posts(a, np.linspace(-5.2, 5.2, 5), -1.95, 7.0, 2.9, .19)
    rail(a, 5.7, -2.6, 7.0, 13)
    a.box((11.8, 1.6, .20), VERD, (0, -2.0, 6.95), (0, 0, 0), .05)
    roof(a, 5.7, 2.4, 1.7, 9.8, over=1.2, up=.75)
    a.box((6.0, 2.6, 2.3), CREAM, (0, .3, 12.4), (0, 0, 0), .10)
    posts(a, np.linspace(-2.9, 2.9, 3), -1.2, 11.3, 2.4, .16)
    rail(a, 3.3, -1.7, 11.3, 9)
    a.box((6.8, 1.1, .18), VERD, (0, -1.25, 11.25), (0, 0, 0), .05)
    roof(a, 3.4, 1.7, 2.1, 13.6, over=1.05, up=.75, ridge=.30)
    # 大きな きつね面の紋（二段目の前）
    a.cyl(1.55, 1.55, .22, GOLD, (0, -3.0, 9.0), (90, 0, 0), n=48, bevel=.07)
    a.cyl(1.32, 1.32, .12, NAVY, (0, -3.20, 9.0), (90, 0, 0), n=48, bevel=.03, line=.7)
    mask(a, 0, -3.36, 8.93, 1.0)
    # 景品やぐらの帳場
    a.box((7.4, 1.1, 1.15), VERD, (0, -5.0, 1.58), (0, 0, 0), .08)
    a.box((7.8, 1.4, .16), GOLD, (0, -5.0, 2.22), (0, 0, 0), .05)
    for i, x in enumerate(np.linspace(-3, 3, 5)):
        a.tube(.26, .055, GOLD, (x, -5.58, 1.6), (90, 0, 0), n=24, m=8, line=.6)
    for s in (-1, 1):
        a.cyl(.15, .15, 3.2, VER, (s * 3.6, -5.3, .9), n=14, bevel=.02)
    noren(a, 3.6, -5.3, 4.1, .72, PLUM, 7)
    prizes(a)


def mask(a, x, y, z, k):
    """きつね面: 白い面・赤いくま取り・とがった耳"""
    f = [(0, -.78), (.20, -.62), (.40, -.22), (.62, .10), (.60, .42), (.72, 1.02), (.34, .74), (0, .66)]
    pts = [(x + p * k, z + q * k) for p, q in f] + [(x - p * k, z + q * k) for p, q in f[-2:0:-1]]
    a.poly(pts, .16 * k, C("fffaf0"), (0, y, 0), bevel=.05 * k)
    for s in (-1, 1):
        e = lambda q, c, d, l=.5: a.poly([(x + s * u * k, z + v * k) for u, v in (q if s > 0 else q[::-1])], .05 * k, c, (0, y - d * k, 0), bevel=.012 * k, line=l)
        e([(.44, .58), (.64, .88), (.60, .52)], RED, .09)
        e([(.12, .02), (.30, .06), (.50, .24), (.28, .20)], INK, .10)
        e([(.16, .22), (.34, .30), (.50, .42), (.30, .40)], RED, .09)
        e([(.24, -.24), (.42, -.12), (.46, -.02), (.28, -.14)], RED, .09)
    a.blob(.10 * k, INK, (x, y - .12 * k, z - .60 * k), (1, .7, .7), 0, 2, line=.4)
    a.tube(.11 * k, .032 * k, GOLD, (x, y - .10 * k, z + .46 * k), (90, 0, 0), n=20, m=6, line=.4)
    a.box((.05 * k, .05 * k, .20 * k), GOLD, (x, y - .10 * k, z + .26 * k), (0, 0, 0), .01, line=.4)


def noren(a, w, y, z, h, col, n):
    a.cyl(.07, .07, w * 2 + .5, GOLD, (-w - .25, y, z), (0, 90, 0), n=12, bevel=.02)
    for i in range(n):
        x = -w + (i + .5) * 2 * w / n
        a.box((2 * w / n * .93, .06, h), col, (x, y - .03, z - h / 2), (0, 0, 0), .02, line=.6)
        a.box((2 * w / n * .93, .075, h * .14), GOLD, (x, y - .03, z - h * .90), (0, 0, 0), .02, line=.4)
        a.cyl(h * .21, h * .21, .03, CREAM, (x, y - .075, z - h * .45), (90, 0, 0), n=28, bevel=.01, line=.4)


def prizes(a):
    for i, (x, c) in enumerate(((-2.6, RED), (-1.7, NAVY), (1.6, PLUM), (2.6, RED))):   # つつみ
        s = .52 + .08 * (i % 2)
        a.box((s, s, s), c, (x, -5.0, 2.30 + s / 2), (0, 0, 12 * i), .05)
        a.box((s * 1.03, .10, s * 1.03), GOLD, (x, -5.0, 2.30 + s / 2), (0, 0, 12 * i), .02, line=.4)
        a.box((.10, s * 1.03, s * 1.03), GOLD, (x, -5.0, 2.30 + s / 2), (0, 0, 12 * i), .02, line=.4)
        for q in (-1, 1):
            a.blob(.13, GOLD, (x + q * .12, -5.0, 2.36 + s), (1.2, .6, .7), 0, 2, line=.5)
    a.cyl(.42, .34, .14, GOLD, (0, -5.0, 2.30), n=30, bevel=.03)      # まん中に、面の台
    mask(a, 0, -5.05, 3.0, .62)


def glow_palace(a):
    for x in (-6.6, -4.0, 4.0, 6.6):
        a.box((1.9, .06, 2.5), WHITE, (x, -2.62, 3.1), (0, 0, 0), .01, line=0)
    a.box((5.0, .06, 3.2), WHITE * .92, (0, -2.62, 2.8), (0, 0, 0), .01, line=0)
    for x in (-3.9, -1.9, 1.9, 3.9):
        a.box((1.5, .06, 1.7), WHITE, (x, -1.62, 8.3), (0, 0, 0), .01, line=0)
    for x in (-1.45, 1.45):
        a.box((1.9, .06, 1.4), WHITE, (x, -1.02, 12.4), (0, 0, 0), .01, line=0)
    for x in np.linspace(-8.6, 8.6, 9):
        glow_lantern(a, x, -4.55, 4.75, .27, .56)
    for x in np.linspace(-5.8, 5.8, 7):
        glow_lantern(a, x, -3.2, 9.25, .20, .42)
    a.tube(1.44, .045, WHITE, (0, -3.16, 9.0), (90, 0, 0), n=56, m=6, line=0)


# ---- 門・灯り・手すり
def yo_gate(a):
    for s in (-1, 1):
        a.cyl(.36, .30, 5.6, VER, (s * 3.5, 0, 0), (0, -s * 1.5, 0), n=22, bevel=.03)
        a.cyl(.50, .46, .60, INK, (s * 3.5, 0, 0), n=22, bevel=.06)
        a.tube(.36, .06, GOLD, (s * 3.47, 0, 1.0), n=26, m=8, line=.6)
    a.box((8.4, .42, .46), VER, (0, 0, 4.25), (0, 0, 0), .08)
    bm = [(-5.0, 5.95), (-4.7, 6.15), (-2.5, 5.75), (0, 5.62), (2.5, 5.75), (4.7, 6.15), (5.0, 5.95), (4.6, 5.45), (2.4, 5.12), (0, 5.02), (-2.4, 5.12), (-4.6, 5.45)]
    a.poly(bm[::-1], .62, lambda P: np.where(P[:, 2:3] > 5.50 + .022 * P[:, 0:1] ** 2, INK, VER), bevel=.05)
    a.box((2.3, .30, 1.25), INK, (0, -.10, 4.72), (0, 0, 0), .06)
    a.box((2.05, .10, 1.02), NAVY, (0, -.26, 4.72), (0, 0, 0), .03, line=.6)
    mask(a, 0, -.36, 4.62, .50)
    rope = [(-3.1, -.3, 3.95), (-1.6, -.36, 3.45), (0, -.38, 3.28), (1.6, -.36, 3.45), (3.1, -.3, 3.95)]
    limb(a, rope, .12, .12, C("f0d9a0"), 26, 10)
    for x, z in ((-2.3, 3.62), (2.3, 3.62), (-.9, 3.33), (.9, 3.33)):
        lantern(a, x, -.36, z - .62, .28, .56)


def glow_gate(a):
    for x, z in ((-2.3, 3.62), (2.3, 3.62), (-.9, 3.33), (.9, 3.33)):
        glow_lantern(a, x, -.36, z - .62, .28, .56)


def yo_lamp(a):
    """灯りの柱。まがった腕に、ちょうちんが2つ"""
    a.cyl(.26, .20, .34, INK, (0, 0, 0), n=18, bevel=.05)
    a.cyl(.10, .08, 3.3, VER, (0, 0, .2), n=14, bevel=.02)
    a.tube(.11, .035, GOLD, (0, 0, 1.0), n=18, m=6, line=.6)
    a.tube(.11, .035, GOLD, (0, 0, 2.7), n=18, m=6, line=.6)
    for s in (-1, 1):
        limb(a, [(0, 0, 3.15), (s * .35, 0, 3.55), (s * .75, 0, 3.45), (s * .78, 0, 3.22)], .065, .04, GOLD, 12, 8, line=.8)
        lantern(a, s * .78, 0, 2.72, .27, .56)
    a.blob(.16, GOLD, (0, 0, 3.62), (1, 1, 1.3), 0, 2)


def glow_lamp(a):
    for s in (-1, 1):
        glow_lantern(a, s * .78, 0, 2.72, .27, .56)


def yo_rail(a):
    """ふちの手すり 1つぶん（幅2）"""
    rail(a, 1.0, 0, 0, 3)


# ---- 遊びの店
def booth(a, w, d, h, cloth, cloth2, n=9):
    """屋台の屋根: しまの布と、四本の柱"""
    for x in (-w, w):
        for y in (-d, d):
            a.cyl(.13, .13, h, VER, (x, y, 0), n=14, bevel=.02)
            a.cyl(.20, .20, .26, GOLD, (x, y, 0), n=14, bevel=.04)
    bm = bmesh.new()
    U, V = 2 * n, 7
    g = [[bm.verts.new(((-1 + 2 * i / U) * (w + .5), (-1 + 2 * j / (V - 1)) * (d + .5), h + 1.15 * (1 - abs(-1 + 2 * j / (V - 1))) ** .8 + .10 * abs(-1 + 2 * i / U) ** 3)) for j in range(V)] for i in range(U + 1)]
    for i in range(U):
        for j in range(V - 1):
            bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in r["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.z += .08
    stripe = lambda P: np.where((np.floor((P[:, 0] / (w + .5) + 1) * n).astype(int) % 2 == 0)[:, None], cloth, cloth2)
    a.add(bm, stripe, angle=50)
    for s in (-1, 1):                                                 # ひらひらのふち
        for i in range(2 * n):
            x = (-1 + (i + .5) / n) * (w + .5)
            c = cloth if i // 2 % 1 == 0 and i % 2 == 0 else cloth2
            q = (w + .5) / n * .5
            a.poly([(x - q, h + .12), (x - q, h - .22), (x - q * .5, h - .36), (x + q * .5, h - .36), (x + q, h - .22), (x + q, h + .12)], .05, c, (0, s * (d + .5), 0), bevel=.015, line=.7)
    a.cyl(.09, .09, 2 * w + 1.2, GOLD, (-w - .6, 0, h + 1.20), (0, 90, 0), n=12, bevel=.02)


SYM = ("f5bd3c", "fffaf0", "ffe27a", "f58fb8", "6fc3f0")


def yo_slot(a):
    """鍵そろえ: 三つの大きな出目の台。両わきに きつね"""
    a.box((4.6, 2.4, .35), STONE, (0, 0, .17), (0, 0, 0), .07)
    a.box((4.0, 1.7, 3.9), VER, (0, .1, 2.25), (0, 0, 0), .22)
    a.box((3.5, .20, 1.55), INK, (0, -.80, 2.62), (0, 0, 0), .08)
    for i, x in enumerate((-1.05, 0, 1.05)):                          # 出目
        a.cyl(.80, .80, .88, CREAM, (x - .44, -.45, 2.62), (0, 90, 0), n=40, bevel=.03)
        for q in (-1, 1):
            a.tube(.80, .035, GOLD, (x + q * .46, -.45, 2.62), (0, 90, 0), n=36, m=6, line=.5)
    key(a, -1.05, -1.27, 2.62, .62, GOLD)
    mask(a, 0, -1.28, 2.58, .40)
    key(a, 1.05, -1.27, 2.62, .62, GOLD)
    a.box((3.7, .26, .16), GOLD, (0, -.92, 3.46), (0, 0, 0), .05)
    a.box((3.7, .26, .16), GOLD, (0, -.92, 1.78), (0, 0, 0), .05)
    a.box((3.4, .9, .24), VERD, (0, -1.05, 1.42), (0, 0, 0), .06)
    for x, c in ((-.95, "5cc8f0"), (0, "ffd23a"), (.95, "7fdc6a")):   # とめるボタン
        a.cyl(.24, .24, .14, GOLD, (x, -1.12, 1.52), n=24, bevel=.03)
        a.blob(.20, C(c), (x, -1.12, 1.66), (1, 1, .6), 0, 3, line=.7)
    limb(a, [(2.0, -.2, 1.6), (2.45, -.25, 1.75), (2.55, -.25, 3.0)], .10, .08, GOLD, 10, 10)
    a.blob(.28, RED, (2.55, -.25, 3.18), (1, 1, 1), 0, 3)
    a.poly([(-2.3, 4.15), (-2.0, 4.75), (-1.1, 5.0), (0, 5.55), (1.1, 5.0), (2.0, 4.75), (2.3, 4.15)][::-1], .5, NAVY, (0, .0, 0), bevel=.10)
    a.poly([(-2.05, 4.28), (-1.8, 4.62), (-1.0, 4.84), (0, 5.32), (1.0, 4.84), (1.8, 4.62), (2.05, 4.28)][::-1], .10, GOLD, (0, -.27, 0), bevel=.03, line=.6)
    mask(a, 0, -.38, 4.72, .42)
    for s in (-1, 1):
        limb(a, [(s * 1.95, .3, 4.1), (s * 2.5, .4, 4.7), (s * 2.35, .4, 5.4), (s * 2.75, .4, 5.9)], .26, .05, C("ffd9a0"), 14, 12)   # しっぽの飾り


def key(a, x, y, z, k, c):
    a.tube(.26 * k, .085 * k, c, (x, y, z + .34 * k), (90, 0, 0), n=26, m=8, line=.7)
    a.box((.13 * k, .12 * k, .80 * k), c, (x, y, z - .28 * k), (0, 0, 0), .02, line=.7)
    for q in (-.38, -.60):
        a.box((.26 * k, .12 * k, .11 * k), c, (x + .16 * k, y, z + q * k), (0, 0, 0), .02, line=.7)


def glow_slot(a):
    for i in range(13):                                               # まわりの豆電球
        x = -1.75 + 3.5 * i / 12
        for z in (3.62, 1.62):
            a.blob(.075, WHITE, (x, -.98, z), (1, 1, 1), 0, 1, line=0)
    for z in np.linspace(1.9, 3.3, 6):
        for s in (-1, 1):
            a.blob(.075, WHITE, (s * 1.86, -.86, z), (1, 1, 1), 0, 1, line=0)


def yo_wheel(a):
    """四季ぐるまの台"""
    a.box((4.6, 2.6, .35), STONE, (0, 0, .17), (0, 0, 0), .07)
    for s in (-1, 1):
        limb(a, [(s * 1.9, .5, .3), (s * 1.2, .5, 1.6), (0, .5, 2.95)], .22, .18, VER, 12, 12)
        limb(a, [(s * 1.7, 1.1, .3), (0, .7, 2.95)], .16, .14, VERD, 8, 10)
    a.cyl(.34, .34, .8, GOLD, (0, .9, 2.95), (90, 0, 0), n=24, bevel=.05)
    a.box((3.6, .8, 1.0), NAVY, (0, -.95, .80), (0, 0, 0), .08)
    a.box((3.9, 1.0, .13), GOLD, (0, -.95, 1.34), (0, 0, 0), .04)
    for x, c in zip(np.linspace(-1.4, 1.4, 5), ("f58fb8", "3fae5a", "f7c12e", "ea7a2a", "58a8ec")):
        a.cyl(.25, .25, .07, C(c), (x, -.98, 1.40), n=24, bevel=.02, line=.7)
        a.cyl(.25, .25, .05, C(c), (x, -1.36, .82), (90, 0, 0), n=24, bevel=.015, line=.7)
    a.poly([(-.26, 5.55), (.26, 5.55), (0, 4.95)][::-1], .22, RED, (0, -.10, 0), bevel=.05)     # さす針
    a.cyl(.20, .20, .3, GOLD, (0, .05, 5.55), (90, 0, 0), n=20, bevel=.04)
    limb(a, [(0, .5, 3.0), (0, .55, 4.6), (0, .3, 5.55)], .13, .11, VER, 10, 10)


def glow_wheel(a):
    for i in range(20):
        t = i / 20 * 2 * np.pi
        a.blob(.085, WHITE, (np.cos(t) * 2.24, .02, 2.95 + np.sin(t) * 2.24), (1, 1, 1), 0, 1, line=0)


def yo_disc(a):
    """まわる車。まん中が原点、前は -Y。17のます"""
    cols = [C(c) for c in ("f58fb8", "3fae5a", "ea7a2a", "58a8ec")]
    N = 17
    for i in range(N):
        t0, t1 = [np.pi / 2 - (i + q) / N * 2 * np.pi for q in (-.5, .5)]
        c = GOLD if i == 16 else cols[i % 4]
        ts = np.linspace(t0, t1, 6)
        pts = [(np.cos(t) * 2.02, np.sin(t) * 2.02) for t in ts] + [(np.cos(t) * .55, np.sin(t) * .55) for t in ts[::-1]]
        a.poly(pts, .22, lambda P, c=c: np.where((np.hypot(P[:, 0], P[:, 2]) < 1.15)[:, None], c * .72, c), bevel=.02, line=.6)
        t = (t0 + t1) / 2
        a.blob(.115 if i < 16 else .19, WHITE if i < 16 else RED, (np.cos(t) * 1.62, -.14, np.sin(t) * 1.62), (1, .4, 1), 0, 2, line=.5)
        a.blob(.09, GOLD, (np.cos(t0) * 2.10, -.10, np.sin(t0) * 2.10), (1, 1, 1), 0, 2, line=.5)
    a.tube(2.08, .13, GOLD, (0, 0, 0), (90, 0, 0), n=68, m=10)
    a.cyl(.60, .60, .34, GOLD, (0, .17, 0), (90, 0, 0), n=36, bevel=.06)
    a.cyl(.46, .46, .10, NAVY, (0, -.16, 0), (90, 0, 0), n=36, bevel=.02, line=.6)
    mask(a, 0, -.28, -.02, .34)


def yo_cards(a):
    """めくり札の机と、朱の大傘"""
    a.cyl(1.55, 1.55, .16, C("2f7a5a"), (0, -.1, .95), n=48, bevel=.03)
    a.tube(1.55, .11, GOLD, (0, -.1, 1.03), n=60, m=10)
    a.cyl(.95, .55, .95, VERD, (0, -.1, 0), n=28, bevel=.05)
    for i, (x, y, r, f) in enumerate(((-.62, -.75, 12, 0), (0, -.90, 0, 1), (.62, -.75, -12, 0), (.15, .25, 30, 0), (-.25, .3, -18, 0))):
        card(a, (x, y, 1.15 + .012 * i), (90 if False else 0, 0, r), f)
    a.cyl(.10, .10, 4.4, WOODD, (0, .95, 0), n=14, bevel=.02)
    bm = bmesh.new()                                                  # 大傘
    n = 32
    rows = [[bm.verts.new((np.cos(j / n * 2 * np.pi) * r, .95 + np.sin(j / n * 2 * np.pi) * r, z)) for j in range(n)] for r, z in ((2.75, 3.55), (2.0, 3.92), (1.0, 4.28), (.12, 4.48))]
    und = [bm.verts.new((v.co.x * .97, .95 + (v.co.y - .95) * .97, v.co.z - .07)) for v in rows[0]]
    top = bm.verts.new((0, .95, 4.05))
    for r0, r1 in [*zip(rows, rows[1:]), (und, rows[0])]:
        for j in range(n):
            bm.faces.new((r0[j], r0[(j + 1) % n], r1[(j + 1) % n], r1[j]))
    for j in range(n):
        bm.faces.new((und[(j + 1) % n], und[j], top))
    bm.faces.new(rows[-1])
    a.add(bm, lambda P: np.where(((np.hypot(P[:, 0], P[:, 1] - .95) > 1.55) & (np.hypot(P[:, 0], P[:, 1] - .95) < 2.05))[:, None], CREAM, np.where((P[:, 2] < 3.62)[:, None], GOLD, RED)), angle=60)
    for i in range(16):
        t = i / 16 * 2 * np.pi
        limb(a, [(np.cos(t) * .1, .95 + np.sin(t) * .1, 4.50), (np.cos(t) * 1.0, .95 + np.sin(t) * 1.0, 4.30), (np.cos(t) * 2.8, .95 + np.sin(t) * 2.8, 3.55)], .022, .022, INK, 7, 5, line=.2)
    a.blob(.18, INK, (0, .95, 4.58), (1, 1, 1), 0, 2)
    for s in (-1, 1):
        lantern(a, s * 1.9, .1, 2.95, .27, .56)


def card(a, p, rot, face):
    a.box((.46, .66, .018), CREAM, p, rot, .008, line=.6)
    c = np.array(p) + (0, 0, .011)
    a.box((.36, .55, .006), PLUM if not face else WHITE, tuple(c), rot, .002, line=0)
    a.cyl(.10, .10, .006, GOLD if not face else RED, tuple(c), rot, n=20, line=0)


def glow_cards(a):
    for s in (-1, 1):
        glow_lantern(a, s * 1.9, .1, 2.95, .27, .56)


def yo_bank(a):
    """宵ふだ屋。千両箱と、つまれた ふだ"""
    booth(a, 1.9, 1.1, 2.9, NAVY, GOLD, 7)
    a.box((3.7, .95, 1.10), WOODD, (0, -.75, .55), (0, 0, 0), .06)
    a.box((4.0, 1.15, .13), GOLD, (0, -.75, 1.16), (0, 0, 0), .04)
    a.poly([(-.9, .20), (.9, .20), (.9, .92), (-.9, .92)], .06, CREAM, (0, -1.25, 0), bevel=.02)
    key(a, -.45, -1.31, .60, .42, RED)
    a.cyl(.24, .24, .05, GOLD, (.40, -1.27, .56), (90, 0, 0), n=30, bevel=.01, line=.6)
    a.box((.13, .08, .13), INK, (.40, -1.32, .56), (0, 0, 0), .01, line=.4)
    for i, (x, h) in enumerate(((-1.55, 6), (-1.22, 9), (-.88, 4), (1.1, 7), (1.45, 10))):
        for k in range(h):
            a.box((.27, .40, .042), (RED, NAVY, PLUM)[i % 3] if k % 2 else CREAM, (x + .012 * np.sin(k * 2.1), -.75, 1.25 + .046 * k), (0, 0, 5 * np.sin(k * 1.7)), .008, line=.5)
    a.box((1.0, .62, .55), WOOD, (.1, -.65, 1.50), (0, 0, 0), .05)
    for x in (-.30, .50):
        a.box((.10, .66, .59), INK, (x, -.65, 1.50), (0, 0, 0), .02, line=.5)
    for i in range(14):                                               # 小判
        t = i * 2.4
        a.cyl(.15, .15, .035, GOLD, (.1 + np.cos(t) * .34 * (i % 5) / 4, -.65 + np.sin(t) * .20, 1.79 + .02 * (i % 4)), (8 * np.sin(t), 8 * np.cos(t), 0), n=18, bevel=.01, line=.5)


def glow_bank(a):
    for x in np.linspace(-1.9, 1.9, 5):
        glow_lantern(a, x, -1.62, 2.38, .17, .36)


def flame(a, x, y, z, k, cols):
    """鬼火: しずくの形の火。外から 色がうすくなる"""
    for q, (c, s) in enumerate(zip(cols, (1, .72, .44))):
        limb(a, [(x, y - .10 * k * q, z - .30 * k * s), (x, y - .10 * k * q, z + .02 * k), (x + .05 * k, y - .10 * k * q, z + .40 * k * s), (x - .04 * k, y - .10 * k * q, z + .85 * k * s)], .34 * k * s, .03 * k, c, 12, 14, line=0)


def yo_pond(a):
    """鬼火すくい: 石でかこんだ丸い池と、うしろに網をならべた屋根"""
    a.cyl(1.95, 1.85, .22, STONE, (0, -.35, 0), n=48, bevel=.05)
    g = np.random.default_rng(8)
    for i in range(20):                                               # ふちの丸石
        t = i / 20 * 2 * np.pi
        a.blob(.30, STONE * g.uniform(.80, 1.18), (np.cos(t) * 1.68, -.35 + np.sin(t) * 1.68, .40), (1.05, 1.05, .85), .10, 3, i, STONE * 1.2)
    a.cyl(1.55, 1.55, .10, C("1c3a9a"), (0, -.35, .36), n=48, line=0)
    for x, y, q in ((-.95, -.9, .34), (-.55, -1.25, .24), (1.0, .2, .30)):
        a.cyl(q, q, .03, C("3a9a5c"), (x, y, .47), n=24, bevel=.01, line=.6)
    a.blob(.15, C("ff9ac0"), (-.95, -.9, .58), (1.1, 1.1, .8), 0, 2, line=.6)
    for s in (-1, 1):
        a.cyl(.13, .13, 3.5, VER, (s * 1.95, 1.15, 0), n=14, bevel=.02)
        a.cyl(.20, .20, .26, GOLD, (s * 1.95, 1.15, 0), n=14, bevel=.04)
    a.box((3.9, .16, 1.9), NAVY, (0, 1.30, 2.05), (0, 0, 0), .04)
    a.box((4.0, .22, .14), GOLD, (0, 1.28, 1.08), (0, 0, 0), .03)
    for i, x in enumerate(np.linspace(-1.35, 1.35, 4)):               # かけてある網
        c = (RED, GOLD, C("5cc8f0"), C("f58fb8"))[i]
        a.tube(.30, .05, c, (x, 1.12, 2.35), (90, 0, 0), n=28, m=8, line=.7)
        a.cyl(.28, .28, .02, CREAM, (x, 1.14, 2.35), (90, 0, 0), n=24, line=0)
        a.cyl(.05, .05, .75, c, (x, 1.12, 1.32), n=10, bevel=.01, line=.7)
    roof(a, 1.9, .55, .95, 3.35, y=.95, over=.55, up=.35)
    for s in (-1, 1):
        lantern(a, s * 2.05, .20, 2.95, .27, .56)


def glow_pond(a):
    """光のいろは そのまま使う（灯りの色をかけない）"""
    a.tube(1.05, .035, C("5c8cf0"), (0, -.35, .47), n=40, m=6, line=0)
    a.tube(.55, .03, C("8ab4ff"), (.1, -.3, .47), n=32, m=6, line=0)
    AO, AKA, KIN = [[C(c) for c in q] for q in (("2f7af0", "6fd0ff", "e8fdff"), ("e8452a", "ff9a4a", "fff0c8"), ("f0a020", "ffe06a", "ffffff"))]
    for x, y, z, k, c in ((-.55, -.25, .95, .72, AO), (.62, -.85, .85, .60, AO), (.55, .35, 1.10, .66, AKA), (-.15, .55, 1.45, .58, AO), (-.05, -.95, 1.20, .62, KIN)):
        flame(a, x, y, z, k, c)
    for s in (-1, 1):
        glow_lantern(a, s * 2.05, .20, 2.95, .27, .56, C("8ac8ff"))


def yo_race(a):
    """妖かけっこ: 市松のゴール門と、五色の旗、表彰台"""
    a.box((5.0, 3.0, .22), C("b5744e"), (0, -.1, .11), (0, 0, 0), .06)
    for i in range(6):
        a.box((.06, 2.9, .02), CREAM, (-2.25 + .9 * i, -.1, .23), (0, 0, 0), .004, line=0)
    for s in (-1, 1):
        a.cyl(.20, .17, 4.1, VER, (s * 2.25, .5, .1), n=18, bevel=.03)
        a.cyl(.30, .30, .32, INK, (s * 2.25, .5, .1), n=18, bevel=.05)
        a.blob(.24, GOLD, (s * 2.25, .5, 4.35), (1, 1, 1.1), 0, 3)
    a.box((5.0, .30, 1.00), INK, (0, .5, 3.45), (0, 0, 0), .06)
    for i in range(12):
        for j in range(2):
            if (i + j) % 2 == 0:
                a.box((.395, .05, .42), CREAM, (-2.17 + .395 * i, .33, 3.24 + .42 * j), (0, 0, 0), .004, line=0)
    a.cyl(.72, .72, .16, GOLD, (0, .30, 3.50), (90, 0, 0), n=40, bevel=.05)
    mask(a, 0, .12, 3.46, .48)
    col = [C(c) for c in ("e8553c", "4a8af0", "3fae5a", "f2b02a", "b060e0")]
    for i, x in enumerate((-1.75, -1.15, 0, 1.15, 1.75)):             # 門の上の旗
        a.cyl(.035, .035, 1.15, WOODD, (x, .55, 3.9), n=8, line=.6)
        a.poly([(x, 4.45), (x + .52, 4.74), (x, 5.03)][::-1], .05, col[i], (0, .55, 0), bevel=.01, line=.8)
    for x, h, c in ((0, .95, GOLD), (-.95, .66, C("c8cfe8")), (.95, .46, C("d08a52"))):    # 表彰台
        a.box((.92, .95, h), c, (x, -.55, .22 + h / 2), (0, 0, 0), .07)
        a.cyl(.25, .25, .05, CREAM, (x, -1.04, .22 + h * .55), (90, 0, 0), n=26, bevel=.01, line=.6)
    a.box((.07, .05, .28), RED, (0, -1.08, .75), (0, 0, 0), .01, line=0)
    for q in (-.06, .06):
        a.box((.06, .05, .22), NAVY, (-.95 + q, -1.08, .58), (0, 0, 0), .01, line=0)
    for q in (-.09, 0, .09):
        a.box((.05, .05, .18), NAVY, (.95 + q, -1.08, .47), (0, 0, 0), .01, line=0)
    a.cyl(.16, .10, .10, GOLD, (0, -.55, 1.17), n=20, bevel=.02)      # 優勝の杯
    limb(a, [(0, -.55, 1.27), (0, -.55, 1.42), (0, -.55, 1.75)], .07, .27, GOLD, 10, 18)
    for s in (-1, 1):
        a.tube(.13, .035, GOLD, (s * .28, -.55, 1.62), (90, 0, 0), n=18, m=6, line=.6)
        lantern(a, s * 2.25, -.05, 2.55, .27, .56)


def glow_race(a):
    for s in (-1, 1):
        glow_lantern(a, s * 2.25, -.05, 2.55, .27, .56)


def yo_big(a):
    """島の大提灯のわく。まん中が原点"""
    for s in (-1, 1):
        a.cyl(1.02, 1.02, .24, INK, (0, 0, s * .98 - .12), n=40, bevel=.05)
        a.tube(1.02, .07, GOLD, (0, 0, s * .98), n=44, m=8, line=.8)
    a.cyl(.07, .07, .34, GOLD, (0, 0, 1.0), n=12, bevel=.01)
    limb(a, [(0, 0, -1.1), (0, 0, -1.35), (0, 0, -1.75)], .08, .16, GOLD, 8, 12)


def glow_big(a):
    for i in range(10):
        t0, t1 = -1 + .2 * i, -.8 + .2 * i
        q = lambda t: 1.52 * np.sqrt(1 - .58 * t * t)
        a.cyl(q(t0), q(t1), .186, WHITE * (.84 + .16 * (i % 2)), (0, 0, t0 * .93), n=44, line=0)
    mask(a, 0, -1.50, .02, .80)


# ---- 島の飾り
def yo_pine(a):
    B = C("6d4535")
    limb(a, [(0, 0, -.2), (.35, 0, .9), (-.15, .1, 1.9), (.45, 0, 2.9)], .30, .13, B, 16, 12)
    limb(a, [(.10, .05, 1.4), (-.7, -.1, 1.85), (-1.15, -.1, 1.9)], .13, .06, B, 8, 8)
    for i, (x, y, z, r) in enumerate(((.45, 0, 3.15, .95), (-.35, .1, 2.75, .62), (1.15, -.1, 2.65, .66), (-1.25, -.1, 2.10, .72), (-.75, -.35, 1.98, .45))):
        a.blob(r, C("1f6a5a"), (x, y, z), (1.15, 1.0, .42), .16, 3, 70 + i, C("3a9a74"))


def yo_rock(a):
    g = np.random.default_rng(4)
    for i in range(5):
        a.blob(g.uniform(.8, 1.3), C("5d587e"), (-2 + i * 1.0, g.uniform(-.3, .3), -.6), (1.1, .9, .9), .35, 2, i, C("7d78a0"))


def yo_fox(a):
    """台にすわる、鍵をくわえた石のきつね"""
    S = C("d9d6ea")
    a.box((1.25, 1.5, .9), STONE, (0, 0, .45), (0, 0, 0), .08)
    a.box((1.4, 1.65, .16), STONE * 1.15, (0, 0, .95), (0, 0, 0), .05)
    limb(a, [(0, .42, 1.25), (0, .22, 1.75), (0, -.08, 2.25), (0, -.18, 2.62)], .40, .22, S, 14, 16)
    a.blob(.44, S, (0, .38, 1.38), (.95, 1.0, .85), 0, 3)
    for s in (-1, 1):
        limb(a, [(s * .16, -.16, 2.05), (s * .19, -.36, 1.5), (s * .19, -.42, 1.06)], .13, .10, S, 10, 10)
        a.blob(.13, S, (s * .19, -.50, 1.10), (.9, 1.3, .6), 0, 2)
        a.blob(.24, S, (s * .30, .28, 1.25), (.7, 1.2, 1.0), 0, 2)
        limb(a, [(s * .14, -.12, 2.92), (s * .21, -.08, 3.15), (s * .24, -.05, 3.42)], .13, .015, S, 8, 10)
        a.box((.10, .03, .035), INK, (s * .13, -.475, 2.80), (0, s * -22, s * 22), .01, line=.3)
    a.blob(.29, S, (0, -.22, 2.78), (1.0, 1.05, .92), 0, 3)
    limb(a, [(0, -.38, 2.72), (0, -.62, 2.66), (0, -.76, 2.65)], .15, .055, S, 8, 12)
    a.blob(.05, INK, (0, -.80, 2.68), (1, .8, .8), 0, 1, line=.4)
    limb(a, [(0, .70, 1.25), (.12, 1.02, 1.8), (.05, .85, 2.6), (.18, .98, 3.25)], .20, .03, S, 18, 14)
    limb(a, [(.02, .80, 1.7), (.08, .95, 2.2), (.05, .86, 2.6)], .27, .25, S, 10, 14)
    a.tube(.30, .075, RED, (0, -.12, 2.42), (18, 0, 0), n=26, m=8)
    a.blob(.10, GOLD, (0, -.42, 2.30), (1, 1, 1), 0, 2)
    limb(a, [(-.34, -.68, 2.58), (.22, -.68, 2.58)], .035, .035, GOLD, 5, 8, line=.7)
    a.tube(.11, .032, GOLD, (.34, -.68, 2.58), (90, 0, 0), n=18, m=6, line=.7)
    a.box((.05, .05, .15), GOLD, (-.30, -.68, 2.50), (0, 0, 0), .01, line=.6)


def yo_boat(a):
    """渡しの屋形船"""
    bm = bmesh.new()
    n, m = 17, 9
    g = []
    for i in range(n):
        t = -1 + 2 * i / (n - 1)
        w = 1.35 * (1 - abs(t) ** 2.6) + .04
        z = .35 + .85 * abs(t) ** 2.6
        g.append([bm.verts.new((np.sin(q) * w, t * 4.2, z - np.cos(q) * .85 * (1 - .55 * abs(t) ** 3))) for q in np.linspace(-np.pi / 2, np.pi / 2, m)])
    for i in range(n - 1):
        for j in range(m - 1):
            bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
    r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in r["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.x *= .90
            v.co.z += .10
    a.add(bm, lambda P: np.where(P[:, 2:3] > .22 + .80 * np.abs(P[:, 1:2] / 4.2) ** 2.6, GOLD, VERD), angle=50)
    a.box((2.0, 5.6, .10), WOOD, (0, 0, .30), (0, 0, 0), .02)
    for x in (-.95, .95):
        for y in (-1.7, 0, 1.7):
            a.cyl(.07, .07, 1.7, VER, (x, y, .3), n=10, bevel=.01)
    roof(a, 1.05, 2.0, .65, 2.0, over=.35, up=.28, ridge=.30, th=.08)
    for s in (-1, 1):
        lantern(a, s * 1.15, -2.0, 1.55, .20, .42)
        lantern(a, s * 1.15, 1.0, 1.55, .20, .42)


def glow_boat(a):
    for s in (-1, 1):
        glow_lantern(a, s * 1.15, -2.0, 1.55, .20, .42)
        glow_lantern(a, s * 1.15, 1.0, 1.55, .20, .42)
