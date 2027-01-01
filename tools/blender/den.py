"""大将の すみか（雲の上・日輪の中・歯車の底）と、ほむら谷の地下洞くつの部品。python world_build.py public/models/den.glb den
den_ は 直径14mほどの舞台。原点は床の上の面のまん中、南（-y）が 来る道、北（+y）に 玉座。dng_ と glowden_ は光る所。形はすべてオリジナル"""
import bmesh
import numpy as np
from dungeon import boulder
from ruins import band, cog, spin
from town import lathe

R = 7.0


def setup(ns):
    global C, limb
    C = lambda h: np.array(ns["C"](h), float)
    limb = ns["limb"]
    global GOLD, GOLDD, GOLDL, CL, CLS, CLD, RED, REDD, EMB, EMBL, FEA, IRON, IROND, IRONL, INK, BAS, BASD, BASL, LAVA, LAVAL, WOOD, WOODD
    GOLD, GOLDD, GOLDL = C("f4bc3e"), C("c48a26"), C("ffe28a")
    CL, CLS, CLD = C("fff8ea"), C("ffe6b8"), C("e8c9a8")
    RED, REDD, EMB, EMBL = C("d8452c"), C("962a2c"), C("ff8a2a"), C("ffd65a")
    FEA = (C("e2472c"), C("ff8a32"), C("ffc84a"), C("c8324a"))
    IRON, IROND, IRONL, INK = C("56607e"), C("343a56"), C("8894b6"), C("1e1a2c")
    BAS, BASD, BASL, LAVA, LAVAL = C("5a4656"), C("3e303e"), C("7a6272"), C("ff6a1e"), C("ffc24a")
    WOOD, WOODD = C("8a4e36"), C("5e3230")
    for f in (den_sky, glowden_sky, den_sun, glowden_sun, den_gear, glowden_gear, dm_kumo, dng_kumo, dm_tama, dng_tama, dm_hane, dng_hane, dm_su, dng_su, dm_wa, dng_wa, dm_tetsu, dng_tetsu,
              dm_yougan, dng_yougan, dm_hashira, dng_hashira, dn_geyser, dng_geyser):
        ns["asset"](f)


def puff(a, x, y, z, r, seed, col=None, sq=(1, 1, .8)):
    """もくもくの雲。下ほど 影の色"""
    c = CL if col is None else col
    a.blob(r, lambda P: CLD + (c - CLD) * np.clip((P[:, 2:3] - z + r * .55) / (r * .9), 0, 1), (x, y, z), sq, .10, 3, seed, line=.8)


def disc(a, r, col, z=0., h=.3, n=72, bevel=.08):
    a.cyl(r, r, h, col, (0, 0, z - h), n=n, bevel=bevel)


def ringtiles(a, rows, cols, z=0., gap=.05):
    for r0, r1, n, o in rows:
        for i in range(n):
            t0, t1 = (i + o) / n * 2 * np.pi + gap / r1, (i + 1 + o) / n * 2 * np.pi - gap / r1
            p = [(r1 * np.cos(t), r1 * np.sin(t)) for t in np.linspace(t0, t1, 6)] + [(r0 * np.cos(t), r0 * np.sin(t)) for t in np.linspace(t1, t0, 6)]
            bm = bmesh.new()
            f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in p])
            e = bmesh.ops.extrude_face_region(bm, geom=[f])["geom"]
            for v in e:
                if isinstance(v, bmesh.types.BMVert):
                    v.co.z += .10
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            a.add(bm, cols[i % len(cols)], (0, 0, z - .10), bevel=.03, seg=2, line=.5)


# ---- 雲の上の天の庭: 白と金の雲の舞台に、うずまく雲の玉座
def den_sky(a):
    disc(a, R, C("f2dcb0"), -.10, .5)
    a.tube(R - .05, .24, GOLD, (0, 0, -.16), n=96, m=12)
    ringtiles(a, ((2.5, 4.0, 10, 0), (4.05, 5.5, 14, .5), (5.55, R - .25, 20, 0)), (C("fff2d4"), C("f8e2b4"), C("ffeccc")))
    disc(a, 2.42, C("fff6e0"), 0, .16)
    g = np.random.default_rng(5)
    for i in range(26):                                                       # ふちの雲。南は あけておく
        t = -np.pi / 2 + .42 + (2 * np.pi - .84) * i / 25
        r = .95 + .35 * g.random() + .55 * max(0, np.sin(t))
        puff(a, (R + .55) * np.cos(t), (R + .55) * np.sin(t), -.35 + .22 * max(0, np.sin(t)), r, i)
    for s in (-1, 1):                                                         # 玉座の雲。うずを つみあげる
        for cx, cy, cz, r, k in ((1.5, 6.3, 1.0, 1.45, 0), (3.5, 5.7, .8, 1.25, 1), (2.9, 6.5, 2.7, 1.25, 2), (1.3, 6.9, 3.6, 1.35, 3), (4.9, 4.5, .5, .9, 4), (2.1, 7.1, 5.0, .95, 5)):
            a.cyl(r, r * .96, .9, (CL, CLS)[k % 2], (s * cx, cy + .45, cz), (90, 0, 0), n=48, bevel=.22, seg=4)
            band(a, spin(s * cx, cz, r * .82, .06, 1.6, 1.1, 50, cy - .50, s), .10 + .03 * r, (GOLD, GOLDL)[k % 2], line=.7)
    a.cyl(1.75, 1.75, .6, GOLD, (0, 7.2, 5.3), (90, 0, 0), n=72, bevel=.16, seg=4)                # 日と月を あわせた金の輪
    a.cyl(1.35, 1.35, .7, C("fff4d0"), (0, 7.15, 5.3), (90, 0, 0), n=64, bevel=.10)
    for i in range(9):
        t = np.pi * (.02 + .96 * i / 8)
        limb(a, [(1.9 * np.cos(t), 6.9, 5.3 + 1.9 * np.sin(t)), (2.5 * np.cos(t), 6.9, 5.3 + 2.5 * np.sin(t)), ((2.95 + .35 * (i % 2)) * np.cos(t), 6.9, 5.3 + (2.95 + .35 * (i % 2)) * np.sin(t))], .15, .03, GOLD, 10, 10)
    for x, y in ((-5.3, 1.6), (5.3, 1.6), (-4.6, -3.6), (4.6, -3.6)):          # 雲柱。金の帯
        lathe(a, [(.62, 0), (.66, .12), (.48, .30), (.40, .6), (.36, 1.8), (.40, 3.0), (.52, 3.2), (.62, 3.3), (.58, 3.46), (.2, 3.5)], C("fff0d0"), (x, y, -.02), n=32)
        for z in (.66, 1.8, 2.92):
            a.tube(.41, .07, GOLD, (x, y, z), n=32, m=8, line=.6)
        puff(a, x, y, 3.85, .58, int(abs(x * 9 + y)), sq=(1.1, 1.1, .7))


def glowden_sky(a):
    band(a, spin(0, 5.3, 1.1, .08, 2.2, .4, 70, 6.72), .10, GOLDL, 8, 0)
    F = lambda P: np.c_[P[:, 0], P[:, 2], np.full(len(P), .03)]
    for i in range(3):
        t = 2 * np.pi * i / 3 + .5
        band(a, F(spin(1.15 * np.cos(t), 1.15 * np.sin(t), .95, .1, 1.35, t + 2.4, 44)), .08, GOLD, 6, 0, .4, (0, 0, 1))
    a.tube(2.30, .05, GOLD, (0, 0, .02), n=72, m=6, line=0)


# ---- 日輪の巣: 炎の羽を あみこんだ巣と、燃える日輪
def feather(a, p, d, l, w, col, tip, line=.9, tilt=0.):
    """1枚の羽。p=根もと d=向き(角度,xz面) """
    k = np.linspace(0, 1, 9)
    prof = w * np.sin(np.pi * np.clip(k * .86 + .07, 0, 1)) ** .75
    L = [(-q, v * l) for q, v in zip(prof, k)] + [(0, l * 1.06)] + [(q, v * l) for q, v in zip(prof[::-1], k[::-1])]
    a.poly(L, .16, lambda P, p=np.array(p): col + (tip - col) * np.clip(np.linalg.norm(P - p, axis=1)[:, None] / l, 0, 1) ** 1.6, p, (tilt, d, 0), .05, line=line)
    c, s = np.cos(np.radians(d)), np.sin(np.radians(d))
    limb(a, [(p[0], p[1] - .11, p[2]), (p[0] + s * l * .5, p[1] - .12, p[2] + c * l * .5), (p[0] + s * l * .93, p[1] - .10, p[2] + c * l * .93)], .05, .015, GOLDL, 8, 6, line=0)


def den_sun(a):
    disc(a, R, C("a04a34"), -.10, .5)
    ringtiles(a, ((2.5, 4.0, 12, 0), (4.05, 5.5, 18, .5), (5.55, R - .25, 24, 0)), (C("e08a4e"), C("d0743e"), C("eda05e")))
    disc(a, 2.42, C("f2b468"), 0, .16)
    g = np.random.default_rng(9)
    for i in range(64):                                                       # 巣のふち。枝を ななめに 組む。南は あける
        t = -np.pi / 2 + .40 + (2 * np.pi - .80) * (i + .5) / 64
        q, b = R + .15 + .55 * g.random(), .12 + .30 * g.random()
        h = (.15 + .35 * (i % 3)) * (1 + .5 * max(0, np.sin(t)))
        p = lambda u, e: (q * np.cos(t + u), q * np.sin(t + u), e)
        limb(a, [p(-.17, h - b), p(0, h + .12), p(.17, h + b)], .15, .09, (WOOD, WOODD, C("b06a3c"))[i % 3], 8, 8, line=.7)
    for i in range(18):
        t = -np.pi / 2 + .55 + (2 * np.pi - 1.1) * i / 17
        feather(a, ((R + .35) * np.cos(t), (R + .35) * np.sin(t), .3), 52 * np.cos(t), 1.5 + .5 * max(0, np.sin(t)), .27, FEA[i % 4], FEA[(i + 2) % 3], .7)
    y = 6.6
    a.tube(2.55, .34, GOLD, (0, y, 3.9), (90, 0, 0), n=96, m=14)                 # 日輪
    a.tube(2.05, .16, RED, (0, y - .1, 3.9), (90, 0, 0), n=80, m=10)
    for i in range(20):                                                       # ゆれる炎の すじ
        t = 2 * np.pi * i / 20
        l, w = (1.55, .42) if i % 2 == 0 else (.95, .34)
        k = np.linspace(0, 1, 10)
        off = .22 * np.sin(k * 4.2)
        c, s = np.cos(t), np.sin(t)
        P = [((2.75 + l * v) * c - o * s, y, 3.9 + (2.75 + l * v) * s + o * c) for v, o in zip(k, off)]
        limb(a, P, w * .55, .02, lambda Q: FEA[1] + (FEA[2] - FEA[1]) * np.clip((np.hypot(Q[:, 0:1], Q[:, 2:3] - 3.9) - 2.7) / 1.5, 0, 1), 18, 10)
    for s in (-1, 1):                                                         # 大きな つばさの壁
        for i in range(7):
            feather(a, (s * (2.3 + .12 * i), y + .5 - .09 * i, 1.1 + .10 * i), s * (88 - 12 * i), 4.6 - .30 * i, .50, FEA[(i + 3) % 4], FEA[2 if i % 2 else 1])
    for x, yy in ((-5.3, 1.4), (5.3, 1.4), (-4.5, -3.7), (4.5, -3.7)):          # 火の皿
        lathe(a, [(.50, 0), (.54, .12), (.26, .30), (.20, .8), (.26, 1.1), (.72, 1.36), (.80, 1.52), (.70, 1.56), (.5, 1.42)], GOLD, (x, yy, 0), n=36)
        a.tube(.25, .07, RED, (x, yy, .74), n=28, m=8, line=.6)


def glowden_sun(a):
    a.cyl(1.92, 1.92, .10, EMBL, (0, 6.75, 3.9), (90, 0, 0), n=72, line=0)
    for x, y in ((-5.3, 1.4), (5.3, 1.4), (-4.5, -3.7), (4.5, -3.7)):
        for i, (dx, h, r) in enumerate(((0, 1.25, .36), (.26, .8, .24), (-.25, .9, .25))):
            limb(a, [(x + dx, y, 1.45), (x + dx * 1.3, y, 1.45 + h * .4), (x + dx * .8 + .06, y, 1.45 + h)], r, .02, (EMBL, EMB, EMB)[i], 12, 10, line=0)
    for i in range(12):
        t = 2 * np.pi * i / 12
        r = np.linspace(1.2, 2.25 if i % 2 == 0 else 1.8, 16)
        k = t + .2 * np.sin((r - 1.2) * 5.4)
        band(a, np.c_[r * np.cos(k), r * np.sin(k), np.full(16, .03)], .085, EMBL, 6, 0, .4, (0, 0, 1))
    a.tube(1.02, .07, EMBL, (0, 0, .02), n=48, m=6, line=0)


# ---- 歯車の底: 鉄の舞台と、まわりつづける大歯車、くさり
def links(a, P, r=.20, w=.06, col=None):
    P = np.array(P, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    n = int(d[-1] / (r * 1.5))
    for i, v in enumerate(np.linspace(0, d[-1], n + 1)):
        c = [np.interp(v, d, P[:, j]) for j in range(3)]
        e = [np.interp(min(v + .05, d[-1]), d, P[:, j]) - np.interp(max(v - .05, 0), d, P[:, j]) for j in range(3)]
        a.tube(r, w, IRONL if col is None else col, c, (90 if i % 2 else 0, -np.degrees(np.arctan2(e[2], np.hypot(e[0], e[1]))), np.degrees(np.arctan2(e[1], e[0]))), n=16, m=7, line=.6)


def den_gear(a):
    cog(a, R - .1, .55, 28, IROND, (0, 0, -.38), (0, 0, 6), .55)                  # 舞台そのものが 歯車
    ringtiles(a, ((2.5, 4.0, 8, 0), (4.05, 5.5, 16, .5), (5.55, R - .35, 24, 0)), (C("6c7694"), C("5c6684"), C("7a84a2")))
    disc(a, 2.42, C("8490b0"), 0, .16)
    for i in range(32):
        t = 2 * np.pi * (i + .5) / 32
        a.blob(.085, GOLD, (4.03 * np.cos(t), 4.03 * np.sin(t), .0), (1, 1, .5), 0, 2, line=.4)
    y = 6.8
    cog(a, 3.5, .9, 16, IRON, (0, y, 3.3), (90, 5, 0), .68, (), 2.25)
    a.tube(2.9, .15, GOLD, (0, y - .48, 3.3), (90, 0, 0), n=80, m=10)
    a.cyl(2.3, 2.3, .6, IROND, (0, y + .3, 3.3), (90, 0, 0), n=64, bevel=.08)
    a.tube(1.55, .17, IRONL, (0, y - .36, 3.3), (90, 0, 0), n=56, m=10)
    for i in range(12):
        t = 2 * np.pi * i / 12
        a.blob(.13, GOLD, (1.94 * np.cos(t), y - .36, 3.3 + 1.94 * np.sin(t)), bump=0, sub=2, line=.6)
    for x, z, r, n, c, hy in ((-4.5, 1.5, 1.75, 12, GOLDD, .3), (4.6, 2.0, 2.0, 13, IRONL, .1), (-4.1, 5.2, 1.35, 10, IRONL, .5), (4.0, 5.9, 1.45, 10, GOLDD, .6)):
        cog(a, r, .5, n, c, (x, y - .5 + hy, z), (90, 9 * r, 0), .40, (), r * .42)
        a.cyl(r * .30, r * .30, .8, IROND, (x, y - .15 + hy, z), (90, 0, 0), n=28, bevel=.06)
        a.tube(r * .70, .07, INK, (x, y - .78 + hy, z), (90, 0, 0), n=44, m=8, line=.4)
    for x, yy in ((-5.5, 1.6), (5.5, 1.6), (-4.7, -3.6), (4.7, -3.6)):            # 鉄の柱と くさり
        lathe(a, [(.66, 0), (.66, .22), (.44, .34), (.36, .5), (.36, 3.6), (.50, 3.74), (.56, 4.0), (.30, 4.12)], IRON, (x, yy, 0), n=28)
        for z in (.9, 2.1, 3.2):
            a.tube(.38, .07, GOLDD, (x, yy, z), n=28, m=8, line=.6)
    for s in (-1, 1):
        links(a, [(s * 5.4, 1.9, 3.7), (s * 4.6, 3.6, 2.5), (s * 3.2, 5.6, 2.9), (s * 2.3, 6.3, 4.2)])
        links(a, [(s * 5.5, 1.3, 3.5), (s * 5.6, -1.0, 2.2), (s * 4.8, -3.3, 3.5)])


def glowden_gear(a):
    y = 6.3
    c = C("ff4a3a")
    a.cyl(.62, .62, .12, c, (0, y + .1, 3.65), (90, 0, 0), n=40, line=0)            # 鍵穴の形の 赤い炉
    a.poly([(-.28, 0), (.28, 0), (.56, -1.45), (-.56, -1.45)], .12, c, (0, y + .04, 3.55), bevel=.02, line=0)
    a.tube(1.18, .05, c, (0, y + .1, 3.3), (90, 0, 0), n=56, m=6, line=0)
    a.tube(2.30, .06, c, (0, 0, .02), n=72, m=6, line=0)
    for i in range(12):
        t = 2 * np.pi * i / 12
        band(a, [(q * np.cos(t), q * np.sin(t), .03) for q in np.linspace(1.35, 2.15, 6)], .07, c, 6, 0, .4, (0, 0, 1), .8)
    a.tube(1.2, .06, c, (0, 0, .02), n=48, m=6, line=0)


# ---- かざり
def dm_kumo(a):
    for i, (x, y, z, r) in enumerate(((0, 0, .35, .62), (.68, .1, .22, .44), (-.66, .05, .25, .46), (.25, -.35, .12, .36), (.05, .15, .86, .42))):
        puff(a, x, y, z, r, 30 + i, sq=(1, 1, .85))
    band(a, spin(0, .42, .36, .04, 1.4, 1.1, 30, -.60), .055, GOLD, line=.5)


def dng_kumo(a):
    a.blob(.10, GOLDL, (.55, -.35, 1.05), bump=0, sub=2, line=0)
    a.blob(.07, GOLDL, (-.5, -.3, 1.25), bump=0, sub=2, line=0)


def dm_tama(a):
    """金の宝珠を のせた 雲の台"""
    puff(a, 0, 0, .1, .55, 41, sq=(1.2, 1.1, .5))
    lathe(a, [(.40, .2), (.44, .32), (.22, .46), (.18, .7), (.34, .86), (.36, .94), (.2, .95)], GOLD, n=28)


def dng_tama(a):
    a.blob(.30, GOLDL, (0, 0, 1.18), (1, 1, 1.08), 0, 3, line=0)
    limb(a, [(0, 0, 1.4), (.02, 0, 1.56), (0, 0, 1.74)], .12, .01, GOLDL, 8, 8, line=0)


def dm_hane(a):
    for i, (x, d, l) in enumerate(((-.35, -24, 1.5), (0, 2, 2.1), (.38, 26, 1.6), (.16, 44, 1.1), (-.2, -44, 1.1))):
        feather(a, (x, .06 * i, 0), d, l, .25, FEA[i % 4], FEA[2 if i != 2 else 1], .7)
    boulder(a, C("a8553a"), (0, -.12, .12), (.62, .40, .26), 3, 2, line=.7)


def dng_hane(a):
    a.blob(.10, EMBL, (.3, -.45, .30), bump=0, sub=2, line=0)


def dm_su(a):
    """枝を組んだ 小さな巣と、火の たまご"""
    for i in range(22):
        t = 2 * np.pi * i / 22
        p = lambda u, r, z: (r * np.cos(t + u), r * np.sin(t + u), z)
        limb(a, [p(-.45, .62, .12 + .10 * (i % 3)), p(0, .74, .22 + .10 * (i % 3)), p(.45, .62, .18 + .10 * (i % 3))], .075, .045, (WOOD, WOODD, C("b06a3c"))[i % 3], 7, 7, line=.6)


def dng_su(a):
    for x, y, r in ((-.2, .05, .30), (.24, -.05, .27), (.02, .28, .25)):
        a.blob(r, lambda P: EMB + (EMBL - EMB) * np.clip((P[:, 2:3] - .15) / .6, 0, 1), (x, y, .36), (1, 1, 1.28), 0, 3, line=0)


def dm_wa(a):
    cog(a, .86, .26, 11, IRON, (-.2, .25, .85), (74, 10, 12), .24, (), .34)
    cog(a, .58, .24, 9, GOLDD, (.62, -.2, .14), (4, 6, 0), .18, (), .22)
    cog(a, .42, .20, 8, IRONL, (-.55, -.45, .12), (-6, 4, 0), .15, (), .16)


def dng_wa(a):
    a.blob(.11, C("ff5a3a"), (.62, -.2, .32), bump=0, sub=2, line=0)


def dm_tetsu(a):
    """たおれた からくりの よろい。鉄の箱と かぶと"""
    a.box((.95, .7, .55), IROND, (0, 0, .27), (0, 0, 12), .10, seg=3)
    a.box((1.0, .75, .14), GOLDD, (0, 0, .42), (0, 0, 12), .04)
    a.blob(.36, IRON, (.05, -.05, .72), (1, 1, .8), 0, 3)
    a.tube(.35, .05, GOLD, (.05, -.05, .66), n=28, m=8, line=.6)
    for s in (-1, 1):
        limb(a, [(.05 + s * .28, -.15, .85), (.05 + s * .55, -.2, 1.12), (.05 + s * .52, -.2, 1.42)], .07, .01, GOLDL, 10, 8)
    links(a, [(-.5, -.5, .08), (0, -.62, .06), (.7, -.45, .08)], .12, .035)


def dng_tetsu(a):
    a.blob(.075, C("ff4a3a"), (.05, -.385, .70), (1, .5, 1), 0, 2, line=0)


def dm_yougan(a):
    boulder(a, BAS, (0, 0, .45), (1.0, .85, .78), 11)
    boulder(a, BASD, (.80, -.2, .24), (.50, .44, .38), 12)
    boulder(a, BASL, (-.74, -.3, .22), (.44, .42, .34), 13)


def dng_yougan(a):
    """岩の われ目の 溶岩"""
    for P, r in (([(-.55, -.78, .30), (-.25, -.84, .55), (.05, -.80, .70), (.30, -.78, 1.0)], .060), ([(.05, -.80, .70), (.12, -.86, .42), (.02, -.88, .14)], .050), ([(.62, -.64, .28), (.84, -.66, .36), (1.05, -.58, .24)], .045)):
        limb(a, P, r, r * .4, lambda Q: LAVA + (LAVAL - LAVA) * np.clip(Q[:, 2:3], 0, 1), 14, 7, line=0)


def dm_hashira(a):
    """六角の 岩の柱が ならぶ"""
    g = np.random.default_rng(6)
    for x, y, h in ((0, 0, 2.3), (.46, .22, 1.7), (-.46, .20, 1.9), (.22, -.40, 1.2), (-.26, -.42, .9), (.70, -.20, .8), (-.74, -.18, .62), (0, .48, 2.7)):
        c = (BAS, BASD, BASL)[int(g.integers(3))]
        a.cyl(.27, .28, h, lambda P, c=c, h=h: c * (.72 + .36 * np.clip(P[:, 2:3] / h, 0, 1)), (x, y, 0), (0, 0, g.uniform(-5, 5)), n=6, bevel=.045)


def dng_hashira(a):
    for x, y in ((.24, .0), (-.22, -.1), (.47, -.28), (-.5, -.22)):
        a.blob(.13, LAVA, (x, y - .16, .06), (1.3, 1, .6), 0, 2, line=0)


def dn_geyser(a):
    """湯けむりの ふき出す穴。ふちは つみ重なった石灰の皿"""
    lathe(a, [(1.28, 0), (1.22, .10), (1.05, .14), (1.0, .24), (.82, .27), (.76, .38), (.56, .40), (.50, .30), (.46, .05)], lambda P: C("d8a078") + (C("fff0d8") - C("d8a078")) * np.clip(P[:, 2:3] / .38, 0, 1), n=40, line=.9)
    for i in range(7):
        t = 2 * np.pi * i / 7 + .3
        a.blob(.15 + .05 * (i % 3), C("e8b890"), (1.22 * np.cos(t), 1.22 * np.sin(t), .05), (1, 1, .6), .1, 2, i, line=.5)


def dng_geyser(a):
    a.cyl(.50, .50, .04, C("8ff0ff"), (0, 0, .24), n=32, line=0)
