"""しろあかり峰のダンジョン「こだまの氷穴」の部品。python world_build.py public/models/echocave.glb echo
dh_ は 形、dhl_ は光る所（同じ場所に重ねる）。前は -Y。ラッパ・鏡は 前を むいて作り、ゲームの中で向きを かえる"""
import numpy as np

import world_build_ref as ref
from sea_kit import lathe, rope, stones


def setup(ns):
    global C, limb, ICE, ICE2, ICE3, DEEP, SNOW, WHITE, ST, ST2, ST3, GOLD, GOLDD, CREAM, INK, RED, WOOD, WOODD
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    ICE, ICE2, ICE3, DEEP = C("8fd0f6"), C("5aa4e4"), C("d2f2ff"), C("2f5ca8")
    SNOW, WHITE = C("f2f8ff"), C("ffffff")
    ST, ST2, ST3 = C("8b9cc4"), C("7284b0"), C("a9b9da")
    GOLD, GOLDD, CREAM, INK = C("f6bd3c"), C("c98726"), C("fff2d6"), C("2a1f34")
    RED, WOOD, WOODD = C("e4533a"), C("b0713f"), C("6e432b")
    for f in (dh_horn, dh_base, dh_mirror, dhl_mirror, dh_post, dh_bell, dhl_bell, dh_pillar, dh_lamp, dhl_lamp, dh_ice, dh_crystal, dhl_crystal, dh_snow, dh_oomirror, dhl_oomirror, dh_coil):
        ns["asset"](f)


def frost(lo, hi, h, z0=0.):
    """下は こく、上へ 明るく"""
    return lambda P: lo + (hi - lo) * np.clip((P[:, 2:3] - z0) / h, 0, 1) ** .8


def drift(a, x, y, r, s, sq=(1.2, 1.1, .42)):
    a.blob(r, SNOW, (x, y, .02), sq, .05, 3, s, top=SNOW)


def dh_horn(a):
    """おーいラッパ。氷の国の 角ぶえ。口は 前むき"""
    lathe(a, [(.66, 0), (.68, .14), (.54, .24), (.40, .34), (.30, .62), (.34, .74)], stones(ST, ST2, ST3, .22, .36), n=32)
    a.tube(.43, .045, GOLD, (0, 0, .30), n=36, m=10)
    for s in (-1, 1):                                                          # ささえる 二またの うで
        limb(a, [(0, .02, .66), (s * .26, .02, .78), (s * .34, .02, 1.06), (s * .30, .02, 1.22)], .060, .045, GOLD, n=16, m=12)
        a.blob(.075, GOLDD, (s * .30, .02, 1.25), bump=0, sub=3, line=.7)
    # 角の くだ。うしろで まるまり、前へ むかって ひろがる
    t = np.linspace(0, 1, 46)
    ang = (1 - np.clip(t / .62, 0, 1)) * 2 * np.pi * .98
    R = .30 + .10 * np.clip(t / .62, 0, 1)
    y = np.where(t < .62, .44 - R * np.sin(ang) * 1.0, .44 - (t - .62) / .38 * 1.02)
    z = np.where(t < .62, 1.20 + R * (1 - np.cos(ang)), 1.20 + .04 * ((t - .62) / .38) ** 2)
    x = .20 * (1 - np.clip(t / .5, 0, 1)) ** 1.5
    r = .055 + .135 * t ** 1.3 + .02 * (t > .6) * (t - .6)
    k = 20
    from sea_kit import bmesh
    bm = bmesh.new()
    P = np.stack([x, y, z], 1)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    rows = []
    for p, d, q in zip(P, T, r):
        u = np.cross(d, [1., 0, 0])
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        rows.append([bm.verts.new(p + q * (u * np.cos(b) + v * np.sin(b))) for b in np.linspace(0, 2 * np.pi, k, endpoint=False)])
    for p, q in zip(rows, rows[1:]):
        for j in range(k):
            bm.faces.new((p[j], p[(j + 1) % k], q[(j + 1) % k], q[j]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    a.add(bm, lambda Q: CREAM * .80 + (CREAM * 1.0 - CREAM * .80) * (np.sin(Q[:, 1:2] * 26 + Q[:, 2:3] * 9) > -.2), angle=70)
    # ひらいた口（内がわも ある）
    bell = [(.20, .56), (.24, .70), (.33, .84), (.48, .95), (.60, 1.00), (.62, 1.03), (.58, 1.03), (.44, .96), (.28, .84), (.17, .68)]
    bm = bmesh.new()
    n = 40
    rows = [[bm.verts.new((q * np.cos(b), -d, 1.24 + q * np.sin(b))) for b in np.linspace(0, 2 * np.pi, n, endpoint=False)] for q, d in bell]
    for p, q in zip(rows, rows[1:]):
        for j in range(n):
            bm.faces.new((p[j], q[j], q[(j + 1) % n], p[(j + 1) % n]))
    bm.faces.new(rows[-1])
    inner = lambda Q: np.where(np.hypot(Q[:, 0:1], Q[:, 2:3] - 1.24) < .30, INK, CREAM)
    a.add(bm, lambda Q: np.where(np.hypot(Q[:, 0:1], Q[:, 2:3] - 1.24) > .55, GOLD, inner(Q)), angle=70)
    for d, q in ((.50, .215), (.02, .20)):
        a.tube(q, .030, GOLDD, (0, -d, 1.215), (90, 0, 0), n=28, m=8, line=.7)
    rope(a, (.24, .30, 1.60), (.46, .10, 1.02), .020, RED, sag=.05, n=8, line=.5)
    a.blob(.085, RED, (.47, .09, .96), (1, 1, 1.3), 0, 3, line=.7)
    drift(a, -.62, .38, .34, 3)
    drift(a, .66, .30, .28, 5)


def dh_base(a):
    """鏡の 台。まわる石の輪"""
    lathe(a, [(1.04, 0), (1.06, .10), (.96, .18), (.80, .20)], stones(ST2, ST, ST3, .4, .42), n=44)
    lathe(a, [(.78, .16), (.78, .30), (.68, .36), (.30, .38)], ST3, n=40)
    a.tube(.80, .040, GOLD, (0, 0, .24), n=44, m=10)
    for i in range(4):
        q = i * np.pi / 2
        a.blob(.075, GOLDD, (.92 * np.cos(q), .92 * np.sin(q), .19), (1, 1, .6), 0, 3, line=.6)


def facet(cx, rx, rz, z0, n=9, j=.10, seed=1):
    g = np.random.default_rng(seed)
    t = np.linspace(0, 2 * np.pi, n, endpoint=False) + .17
    k = 1 + j * g.uniform(-1, 1, n)
    return [(cx + rx * k[i] * np.cos(t[i]), z0 + rz * k[i] * np.sin(t[i])) for i in range(n)]


def glint(a, cx, y, cz, R, s, bands):
    """鏡に うつりこむ、ななめの 光の帯。円の中に おさまる"""
    d, n = np.array([.55, .835]), np.array([.835, -.55])
    for o, w in bands:
        q = []
        for e, f in ((o * R - w * R, -1), (o * R - w * R, 1), (o * R + w * R, 1), (o * R + w * R, -1)):
            l = np.sqrt(max(0, (R * .88) ** 2 - e * e))
            q.append(tuple(n * e + d * l * f))
        a.poly([(cx + x, cz + z) for x, z in q], .012, WHITE, (0, y, 0), bevel=0, line=0)


def dh_mirror(a):
    """氷の鏡。両面が ぴかぴか。原点は 台のまん中"""
    a.poly(facet(0, .92, 1.02, 1.42, 10, .07, 4), .20, lambda P: np.where(np.abs(P[:, 1:2]) > .085, ICE3, ICE2), bevel=.05)
    for s in (-1, 1):                                                          # 鏡の面。ななめに うつりこみの帯
        a.poly(facet(0, .74, .84, 1.42, 10, .07, 4), .03, lambda P: C("6fb8f2") + (C("c4ecff") - C("6fb8f2")) * np.clip((P[:, 2:3] - .6) / 1.6, 0, 1), (0, s * .112, 0), bevel=.01, line=.5)
        glint(a, 0, s * .128, 1.42, .74, s, ((.20, .17), (-.12, .06), (-.27, .03)))
    for x, z, h, d, q in ((-.84, .42, .95, -16, 0), (.84, .42, 1.05, 15, 1), (-.60, .36, .60, -30, 2), (.62, .36, .55, 32, 0), (0, 2.28, .46, 0, 1), (-.34, 2.22, .34, -18, 2), (.34, 2.22, .36, 18, 2)):
        c = (ICE2, ICE, ICE3)[q]
        v = np.array([np.sin(np.radians(d)), 0, np.cos(np.radians(d))])
        a.cyl(.135, .115, h * .7, frost(c * .86, c, 1.6, .3), (x, 0, z), (0, d, 0), n=6, bevel=.02)
        a.cyl(.115, .012, h * .34, ICE3, tuple(np.array([x, 0, z]) + v * h * .7), (0, d, 0), n=6, line=.7)
    lathe(a, [(.34, .36), (.30, .50), (.22, .56)], GOLDD, n=28)


def dhl_mirror(a):
    for s in (-1, 1):
        for x, z, l in ((-.28, 1.80, .34), (.30, 1.04, .24)):
            a.box((.035, .01, l), WHITE, (x, s * .135, z), (0, 38, 0), .005, line=0)


def dh_post(a):
    """鈴の 柱。うずまきの つるし手"""
    lathe(a, [(.42, 0), (.44, .12), (.32, .22), (.20, .30)], stones(ST, ST2, ST3, .18, .3), n=26)
    limb(a, [(0, 0, .22 + 2.35 * q) for q in np.linspace(0, 1, 3)], .085, .070, WOODD, n=12, m=14)
    limb(a, [(.40 + .40 * np.cos(q), 0, 2.55 + .40 * np.sin(q)) for q in np.linspace(np.pi, 0, 7)], .070, .055, WOODD, n=12, m=22)
    a.blob(.10, GOLD, (.80, 0, 2.52), bump=0, sub=3, line=.7)
    for z in (.62, 1.5, 2.3):
        a.tube(.095, .030, GOLD, (0, 0, z), n=22, m=8, line=.6)
    a.blob(.20, SNOW, (.30, 0, 2.99), (1.7, .9, .42), .04, 3, 2, top=SNOW, line=.8)
    drift(a, -.30, .20, .30, 4)


def dh_bell(a):
    """氷の鈴。原点は つるす所"""
    limb(a, [(0, 0, 0), (0, 0, -.16)], .028, .028, GOLDD, n=8, m=4, line=.5)
    lathe(a, [(.10, -.14), (.16, -.20), (.24, -.34), (.29, -.56), (.40, -.76), (.43, -.82), (.38, -.84), (.27, -.68)][::-1], lambda P: np.where(P[:, 2:3] < -.74, GOLD, np.where(np.abs(P[:, 2:3] + .44) < .035, WHITE, ICE + (ICE3 - ICE) * np.clip((P[:, 2:3] + .8) / .6, 0, 1))), n=34)
    a.blob(.105, GOLD, (0, 0, -.90), bump=0, sub=3, line=.7)
    a.blob(.085, GOLD, (0, 0, -.10), bump=0, sub=3, line=.6)


def dhl_bell(a):
    """鳴った鈴の 光の わ"""
    a.tube(.46, .030, C("fff2a8"), (0, 0, -.80), n=36, m=8, line=0)
    a.blob(.12, C("fff6c8"), (0, 0, -.90), bump=0, sub=3, line=0)


def dh_pillar(a):
    """床から天井へ のびる つららの柱。声を さえぎる"""
    zz = np.linspace(-.1, 3.5, 30)
    rr = np.interp(zz, [-.1, .2, .7, 1.3, 1.9, 2.5, 3.05, 3.5], [1.0, .86, .56, .41, .37, .44, .66, .95]) * (1 + .05 * np.sin(zz * 7))
    lathe(a, list(zip(rr, zz)) + [(.6, 3.62)], lambda P: ICE2 * .8 + (ICE3 - ICE2 * .8) * (.5 + .5 * np.sin(P[:, 2:3] * 1.5 - .9)) ** .9 * (1 - .22 * np.clip(np.sin(3 * np.arctan2(P[:, 1:2], P[:, 0:1]) + P[:, 2:3] * 2), 0, 1)), n=36, wob=.10, seed=4, angle=70)
    for x, y, h, r in ((.80, -.45, 1.0, .24), (-.78, -.38, 1.3, .27), (.35, -.90, .62, .19), (-.30, .88, .9, .24)):
        limb(a, [(x, y, -.1), (x * .97, y * .97, h * .5), (x * .93, y * .93, h)], r, .02, frost(ICE2, ICE3, h), n=14, m=10)


def dh_lamp(a):
    """氷の 行灯。青白い あかり"""
    lathe(a, [(.32, 0), (.32, .12), (.16, .24), (.10, .34), (.09, 1.0), (.20, 1.10), (.26, 1.16)], stones(ST, ST2, ST3, .2, .25), n=24)
    for i in range(6):
        q = i * np.pi / 3
        limb(a, [(.24 * np.cos(q), .24 * np.sin(q), 1.14), (.28 * np.cos(q), .28 * np.sin(q), 1.42), (.20 * np.cos(q), .20 * np.sin(q), 1.72)], .028, .022, GOLDD, n=8, m=8, line=.5)
    lathe(a, [(.34, 1.70), (.24, 1.82), (.10, 1.92), (.03, 2.04)], ICE2, n=6, angle=20)
    a.blob(.21, SNOW, (0, 0, 1.90), (1, 1, .45), .04, 3, 1, top=SNOW, line=.7)


def dhl_lamp(a):
    a.blob(.17, C("d8f6ff"), (0, 0, 1.42), (1, 1, 1.3), 0, 3, line=0)


def cluster(a, seed, n, R, r0, r1, h0, h1, cols, lean=18):
    g = np.random.default_rng(seed)
    for i in range(n):
        t = 2 * np.pi * i / n + g.uniform(-.3, .3)
        k = R * np.sqrt(g.uniform(.05, 1)) if i else 0
        h = g.uniform(h0, h1) * (1 - .45 * k / R)
        r = g.uniform(r0, r1)
        rx, ry = np.radians(lean * k / R * np.array([np.sin(t), np.cos(t)]))
        v = np.array([np.sin(ry), -np.sin(rx), 1.])
        v /= np.linalg.norm(v)
        c = cols[i % len(cols)]
        p = np.array([k * np.cos(t), k * np.sin(t), -.05])
        a.cyl(r, r * .90, h, frost(c * .74, c, h), tuple(p), (np.degrees(rx), np.degrees(ry), 0), n=6, bevel=.03)
        a.cyl(r * .90, .01, h * .26, ICE3, tuple(p + v * h), (np.degrees(rx), np.degrees(ry), 0), n=6, line=.8)


def dh_ice(a):
    cluster(a, 11, 8, .72, .17, .27, .9, 2.1, (ICE, ICE2, ICE3), 20)
    drift(a, .3, -.5, .36, 2)


def dh_crystal(a):
    cluster(a, 23, 6, .58, .15, .23, .7, 1.5, (C("b6a8f6"), C("8f86e8"), ICE), 24)


def dhl_crystal(a):
    for x, y, z, r in ((.12, -.30, .9, .05), (-.28, -.10, .62, .045), (.34, .05, .5, .04)):
        a.blob(r, WHITE, (x, y, z), (1, 1, 2.2), 0, 2, line=0)


def dh_snow(a):
    for x, y, r, s in ((0, 0, .74, 1), (.62, -.18, .46, 2), (-.60, -.10, .52, 3), (.10, -.52, .36, 4)):
        a.blob(r, SNOW, (x, y, .05), (1.15, 1.0, .62), .07, 4, s, top=SNOW)
    limb(a, [(.30, -.1, .3), (.34, -.1, .8), (.30, -.1, 1.15)], .13, .01, frost(ICE2, ICE3, .8, .3), n=12, m=8)


def dh_oomirror(a):
    """おくの間の 大鏡と 大鈴。まるい氷の鏡を、三日月の わくが だいている"""
    for i, r in enumerate((2.9, 2.5)):
        lathe(a, [(r, i * .22), (r + .04, .12 + i * .22), (r - .12, .24 + i * .22)], stones(ST2, ST, ST3, .4, .7), n=56, sq=(1, .42))
    a.cyl(1.98, 1.98, .20, lambda P: np.where(np.hypot(P[:, 0:1], P[:, 2:3] - 2.65) > 1.84, ICE2, ICE3), (0, .10, 2.65), (90, 0, 0), n=64, bevel=.04)
    a.cyl(1.78, 1.78, .03, lambda P: C("5fa8ea") + (C("c8eeff") - C("5fa8ea")) * np.clip((P[:, 2:3] - .9) / 3.5, 0, 1), (0, -.095, 2.65), (90, 0, 0), n=64, line=.6)
    glint(a, 0, -.135, 2.65, 1.78, -1, ((.30, .13), (.05, .05), (-.55, .03)))
    # 三日月の わく
    for s in (-1, 1):
        q = np.linspace(np.pi / 2, np.pi / 2 + s * np.pi * .86, 8)
        limb(a, [(2.14 * np.cos(k), 0, 2.65 + 2.14 * np.sin(k)) for k in q], .12, .26, GOLD, n=14, m=40)
        for k, h in ((.20, .62), (.36, .84), (.52, .60)):
            b = np.pi / 2 + s * np.pi * k
            v = np.array([np.cos(b), 0, np.sin(b)])
            a.cyl(.17, .14, h * .6, ICE, tuple(v * 2.2 + [0, .05, 2.65]), (0, 90 - np.degrees(b), 0), n=6, bevel=.03)
            a.cyl(.14, .01, h * .5, ICE3, tuple(v * (2.2 + h * .6) + [0, .05, 2.65]), (0, 90 - np.degrees(b), 0), n=6, line=.8)
    lathe(a, [(.16, 4.72), (.30, 4.80), (.34, 4.95), (.22, 5.14), (.03, 5.34)], GOLD, n=30)
    a.blob(.42, SNOW, (-.95, .05, 4.62), (1.5, .8, .5), .05, 3, 2, top=SNOW)
    a.blob(.36, SNOW, (1.05, .05, 4.58), (1.5, .8, .5), .05, 3, 3, top=SNOW)
    for s in (-1, 1):
        limb(a, [(s * 2.7, .1, .3), (s * 2.9, .05, 1.6), (s * 3.0, 0, 2.7), (s * 2.5, -.05, 3.2)], .12, .07, WOODD, n=12, m=18)
        a.blob(.10, GOLD, (s * 2.46, -.05, 3.16), bump=0, sub=3, line=.7)
        drift(a, s * 2.6, -.4, .55, 5 + s)


def dhl_oomirror(a):
    a.tube(1.93, .035, C("e8fbff"), (0, -.13, 2.65), (90, 0, 0), n=72, m=8, line=0)


def dh_coil(a):
    """声の わ。口から とんでいく"""
    a.tube(.5, .045, WHITE, (0, 0, 0), (90, 0, 0), n=40, m=10, line=0)
