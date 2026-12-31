"""大将の遺跡を三つ作る。古い石造り: 欠けた柱・くずれた門・石だたみ・こけ・つた。
原点は石だたみの上の面のまん中。南（-y）が入り口、北（+y）に大きな石のしるし。
glow_ のつく部品は、大将がめざめると光る線"""
import numpy as np
import bmesh
from mathutils import Vector

R = 7.0                                                    # 石だたみの半径。src/ruins.js と同じ


def setup(ns):
    global C, asset, limb
    C, asset, limb = ns["C"], ns["asset"], ns["limb"]
    global ST, DARK, MOSS, IVY, VOID, GLOW
    ST = [C(h) for h in ("d8cfb8", "c9bfa6", "bdb29a", "cfc3a4", "b3a88f")]
    DARK, MOSS, IVY, VOID, GLOW = C("8d8371"), (C("8fbf5a"), C("6fa64a")), (C("4f9a48"), C("74b852")), C("3a3344"), C("ffffff")
    for f in (ruin_sky, ruin_sun, ruin_gear, glow_sky, glow_sun, glow_gear, chunk):
        asset(f)


def stone(a, g, size, loc, rot=(0, 0, 0), bevel=.13, jit=1.0, col=None, **k):
    """角のまるい、少しゆがんだ切り石"""
    rot = [r + g.normal() * 1.3 * jit for r in rot]
    a.box(size, ST[g.integers(5)] if col is None else col, loc, rot, min(bevel, min(size) * .3), seg=3, **k)


def moss(a, g, p, r, n=3):
    for i in range(n):
        q = np.array(p) + [g.normal() * r * .5, g.normal() * r * .5, 0]
        a.blob(r * g.uniform(.5, .8), MOSS[i % 2], q, (1.15, 1, .22), .22, 2, int(g.integers(999)), line=.5)


def ivy(a, g, pts, n=9, s=.17):
    """たれさがる、つた"""
    limb(a, pts, .045, .02, C("6d5a3a"), 10, 6, line=.4)
    P = np.array(pts, float)
    for i in range(n):
        t = (i + .5) / n * (len(P) - 1)
        k = int(t)
        q = P[k] + (P[min(k + 1, len(P) - 1)] - P[k]) * (t - k) + g.normal(size=3) * [.10, .05, .06]
        a.blob(s * g.uniform(.8, 1.25), IVY[i % 2], q, (1, .55, .9), .2, 2, int(g.integers(999)), line=.6)


def floor(a, g):
    """二段の土台と、輪にならべた石だたみ。ところどころ欠けて、草が出る"""
    a.cyl(R + 1.5, R + 1.4, .9, ST[4], (0, 0, -1.12), n=64, bevel=.09)
    a.cyl(R + .72, R + .66, .5, ST[2], (0, 0, -.5), n=64, bevel=.08)
    a.cyl(R, R, .3, DARK, (0, 0, -.34), n=64)
    for r0, r1, n in ((2.55, 3.95, 12), (3.98, 5.45, 18), (5.48, R + .05, 24)):
        o = g.uniform(0, 1)
        for i in range(n):
            if g.random() < .07:
                moss(a, g, ((r0 + r1) / 2 * np.cos((i + o + .5) / n * 6.2832), (r0 + r1) / 2 * np.sin((i + o + .5) / n * 6.2832), -.03), .5, 3)
                continue
            t0, t1, e = (i + o) / n * 2 * np.pi, (i + 1 + o) / n * 2 * np.pi, .045
            bm = bmesh.new()
            m = 5
            pts = [(r1 * np.cos(t), r1 * np.sin(t)) for t in np.linspace(t0 + e / r1, t1 - e / r1, m)] + [(r0 * np.cos(t), r0 * np.sin(t)) for t in np.linspace(t1 - e / r0, t0 + e / r0, m)]
            f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
            f.normal_update()
            ex = bmesh.ops.extrude_face_region(bm, geom=[f])
            for v in ex["geom"]:
                if isinstance(v, bmesh.types.BMVert):
                    v.co.z = -.22
            top = [e_ for e_ in bm.edges if all(v.co.z == 0 for v in e_.verts)]
            bmesh.ops.bevel(bm, geom=top, offset=.05, segments=2, affect="EDGES", profile=.5, clamp_overlap=True)
            a.add(bm, ST[g.integers(5)], (0, 0, g.uniform(-.02, .015)), angle=50, line=.35)
    a.cyl(2.5, 2.46, .3, ST[0], (0, 0, -.3), n=48, bevel=.05)
    for i in range(9):
        t = g.uniform(0, 6.28)
        moss(a, g, ((R + .3) * np.cos(t), (R + .3) * np.sin(t), -.04), .42, 3)


def pillar(a, g, x, y, h, top=True):
    """胴をつみ重ねた石の柱。h が低いものは、折れたあと"""
    solid(a, x, y, .72)
    a.box((1.35, 1.35, .42), ST[1], (x, y, .20), (0, 0, g.uniform(-6, 6)), .1, seg=3)
    a.cyl(.60, .56, .22, ST[3], (x, y, .40), n=24, bevel=.07)
    z, i = .60, 0
    while z < h - .3:
        d = min(1.05, h - z)
        dx, dy = g.normal(size=2) * .025
        a.cyl(.50 - .012 * i, .485 - .012 * i, d, ST[(i * 2 + int(x * 3)) % 5], (x + dx, y + dy, z), (g.normal() * .8, g.normal() * .8, 0), n=24, bevel=.055)
        z += d
        i += 1
    if top:
        a.cyl(.50, .70, .34, ST[0], (x, y, z - .02), n=24, bevel=.06)
        a.box((1.5, 1.5, .36), ST[1], (x, y, z + .48), (0, 0, g.uniform(-5, 5)), .1, seg=3)
        moss(a, g, (x, y, z + .67), .5, 3)
        ivy(a, g, [(x + .5, y - .62, z + .6), (x + .55, y - .72, z - .3), (x + .4, y - .60, z - 1.3), (x + .5, y - .56, z - 2.1)], 9)
    else:
        a.blob(.46, ST[2], (x, y, z - .05), (1, 1, .5), .5, 3, int(g.integers(999)))
        moss(a, g, (x + .1, y, z + .12), .3, 2)


def fallen(a, g, x, y, r):
    """たおれた柱"""
    c, s = np.cos(np.radians(r)), np.sin(np.radians(r))
    for d in (.2, .9, 1.6, 2.3, 3.0, 3.4):
        solid(a, x + c * d, y + s * d, .46)
    for i, d in enumerate((0, 1.15, 2.42)):
        a.cyl(.47, .46, 1.05, ST[(i + 1) % 5], (x + c * d, y + s * d, -.62 + .44), (0, 90, r + g.normal() * 5), n=24, bevel=.06)
    moss(a, g, (x + c, y + s, .28), .4, 3)


def gate(a, g, y=-R - 1.9, w=2.5, h=3.5):
    """入り口の石の門。右の肩がくずれている"""
    for s in (-1, 1):
        z = -.95
        while z < h - .2:
            d = g.uniform(.66, .86)
            stone(a, g, (1.05, 1.15, d - .03), (s * w + g.normal() * .02, y, z + d / 2), jit=.7)
            z += d
    for q in ((-w, y, .75), (w, y, .75), (w + 1.5, y - .8, .6), (w + .7, y - 1.7, .5)):
        solid(a, *q)
    n = 9
    for i in range(n):
        if i in (6, 7):
            continue
        t = np.pi * (i + .5) / n
        stone(a, g, (.98, 1.1, .92), (-(w - .02) * np.cos(t), y, h + (w - .1) * np.sin(t)), (0, np.degrees(t) - 90, 0), .13, .5, ST[(i * 2) % 5])
    stone(a, g, (.95, 1.0, .8), (w + 1.5, y - .8, -.55), (14, 20, 30))
    stone(a, g, (.8, .9, .7), (w + .7, y - 1.7, -.62), (0, 9, 64))
    moss(a, g, (-w, y, h + .62), .5, 4)
    moss(a, g, (w, y, h + .05), .5, 3)
    ivy(a, g, [(-w - .3, y - .6, h + .9), (-w - .2, y - .68, h - .3), (-w - .35, y - .64, h - 1.6), (-w - .15, y - .62, h - 2.6)], 13, .2)
    ivy(a, g, [(-w + 1.0, y - .55, h + 1.7), (-w + 1.05, y - .62, h + .6), (-w + 1.0, y - .6, h - .2)], 7, .17)


SOLID = {}


def solid(a, x, y, r):
    """当たりの丸。ゲームの座標（z = -y）で書き出す"""
    SOLID.setdefault(a.name[5:], []).append([round(float(x), 2), round(float(-y), 2), round(float(r), 2)])


def rubble(a, g, n, r0, r1, skip=.5):
    for i in range(n):
        t = g.uniform(0, 6.283)
        if abs(np.sin((t + np.pi / 2) / 2)) < skip * .5:       # 入り口の前はあける
            continue
        r, s = g.uniform(r0, r1), g.uniform(.4, .85)
        solid(a, r * np.cos(t), r * np.sin(t), s * .55)
        stone(a, g, (s, s * g.uniform(.7, 1.2), s * .8), (r * np.cos(t), r * np.sin(t), -.62), (g.uniform(-20, 20), g.uniform(-20, 20), g.uniform(0, 90)))


def spin(cx, cz, r0, r1, turns, t0, n=40, y=0, sx=1):
    t = np.linspace(0, 1, n)
    k = r0 + (r1 - r0) * t
    b = t0 + t * turns * 2 * np.pi
    return np.c_[cx + sx * k * np.cos(b), np.full(n, y), cz + k * np.sin(b)]


def band(a, P, r, col, m=8, line=1.0, flat=1.0, up=(0, 1, 0), ends=.35):
    """点の列にそった、なめらかなうねの帯。両はしは細く"""
    P = np.array(P, float)
    n = len(P)
    d = np.gradient(P, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    up = np.array(up, float)
    bm, rows = bmesh.new(), []
    for i in range(n):
        x = np.cross(d[i], up)
        x /= np.linalg.norm(x) + 1e-9
        k = r * (ends + (1 - ends) * np.sqrt(max(0, np.sin(np.pi * (.06 + .88 * i / (n - 1))))))
        rows.append([bm.verts.new(P[i] + k * (np.cos(b) * x + flat * np.sin(b) * up)) for b in np.linspace(0, 2 * np.pi, m, endpoint=False)])
    for i in range(n - 1):
        for j in range(m):
            bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % m], rows[i][(j + 1) % m]))
    bm.faces.new(rows[-1])
    bm.faces.new(rows[0][::-1])
    a.add(bm, col, angle=80, line=line)


# ---- 雲居の遺跡: 大きな石の月と、うずまく雲
SKY = 5.6


def ruin_sky(a):
    g = np.random.default_rng(3)
    floor(a, g)
    gate(a, g)
    for x, y, h, t in ((-4.6, -4.3, 4.6, True), (4.6, -4.3, 2.3, False), (-6.2, .3, 3.2, False), (6.2, .3, 4.6, True), (5.0, 4.0, 1.5, False)):
        pillar(a, g, x, y, h, t)
    fallen(a, g, -8.8, 3.4, 58)
    y = SKY
    a.cyl(3.35, 3.35, .8, ST[1], (0, y + .4, 4.15), (90, 0, 0), n=72, bevel=.14)              # 月
    a.tube(3.05, .20, ST[3], (0, y - .42, 4.15), (90, 0, 0), n=72, m=10)
    a.cyl(2.72, 2.72, .14, ST[0], (0, y - .36, 4.15), (90, 0, 0), n=64, bevel=.05)
    for s in (-1, 1):                                       # 両わきの雲。うずの石をつみ重ねる
        for cx, cz, r, k in ((2.7, .95, 1.25, 0), (4.35, .55, .95, 1), (1.15, .62, .92, 2), (3.5, 2.05, .85, 3)):
            a.cyl(r, r * .97, .95 - .1 * k, ST[(k + 1) % 5], (s * cx, y - .05 - .04 * k, cz), (90, 0, 0), n=40, bevel=.16)
            band(a, spin(s * cx, cz, r * .80, .08, 1.55, 1.2, 44, y - 1.02 + .06 * k, s), .12, ST[0 if k % 2 else 3], line=.7)
    moss(a, g, (-1.2, y + .1, 7.35), .5, 3)
    moss(a, g, (3.6, y - .3, 2.85), .45, 3)
    ivy(a, g, [(2.0, y - .5, 6.75), (2.35, y - .62, 5.7), (2.2, y - .6, 4.6), (2.45, y - .6, 3.7)], 13, .19)
    stone(a, g, (4.4, 1.7, .5), (0, y + .1, .16), jit=0, col=ST[4])
    rubble(a, g, 16, 9.2, 11.2)


def glow_sky(a):
    y = SKY - .56
    band(a, spin(0, 4.15, 2.2, .15, 2.4, .4, 90, y), .12, GLOW, 8, 0)
    for s in (-1, 1):
        band(a, spin(s * 1.35, 2.75, .62, .1, 1.3, 1.0, 36, y - .02, s), .075, GLOW, 6, 0)
    F = lambda P: np.c_[P[:, 0], P[:, 2], np.full(len(P), .02)]
    for i in range(3):                                      # 足もとの、三つどもえの雲
        t = 2 * np.pi * i / 3 + .5
        band(a, F(spin(1.12 * np.cos(t), 1.12 * np.sin(t), .95, .1, 1.35, t + 2.4, 44)), .085, GLOW, 6, 0, .4, (0, 0, 1))
    a.tube(2.32, .055, GLOW, (0, 0, .0), n=64, m=6, line=0)


# ---- 日輪の遺跡: くぐれる石の太陽と、つばさの壁
SUN = 5.2


def ruin_sun(a):
    g = np.random.default_rng(8)
    floor(a, g)
    gate(a, g)
    for x, y, h, t in ((-6.0, -1.9, 4.4, True), (6.0, -1.9, 4.4, True), (-3.7, -5.1, 1.7, False), (3.7, -5.1, 2.7, False)):
        pillar(a, g, x, y, h, t)
    y, cz, n = SUN, 3.75, 16
    for i in range(n):
        t = 2 * np.pi * (i + .5) / n - np.pi / 2
        stone(a, g, (1.14, 1.05, 1.02), (2.75 * np.cos(t), y, cz + 2.75 * np.sin(t)), (0, -np.degrees(t) - 90, 0), .14, .4, ST[(i * 2) % 5])
    a.tube(3.34, .15, ST[3], (0, y, cz), (90, 0, 0), n=64, m=10)
    for i in range(13):                                     # 光のすじ。二本は折れている
        t = np.pi * (-.12 + 1.24 * i / 12)
        l = (1.75 if i % 2 == 0 else 1.15) * (.42 if i in (3, 10) else 1)
        c, s = np.cos(t), np.sin(t)
        w = .42
        tip = .10 if l > 1 else .30
        a.poly([(-w, 0), (w, 0), (tip + (0 if l > 1 else .06), l), (-tip, l * (1 if l > 1 else .82))], .5, ST[(i + 1) % 5], (3.42 * c, y, cz + 3.42 * s), (0, 90 - np.degrees(t), 0), .09, line=1)
    for s in (-1, 1):                                       # つばさ: 羽の形の石板を、扇にかさねる
        for i in range(6):
            t = np.radians(14 + 15 * i)
            l, w = 3.5 - .30 * i, .52
            pts = [(-w * .55, 0), (w * .55, 0), (w, l * .55), (w * .8, l * .86), (0, l), (-w * .8, l * .86), (-w, l * .55)]
            a.poly(pts, .34, ST[(i * 2 + 1) % 5], (s * 3.3, y + .35 - .10 * i, .35 + .12 * i), (0, s * (90 - np.degrees(t)), 0), .10)
        a.cyl(.78, .72, .7, ST[3], (s * 3.35, y - .05, .55), (90, 0, 0), n=32, bevel=.12)
        solid(a, s * 2.2, y - 2.3, .85)
        a.cyl(.34, .55, .55, ST[2], (s * 2.2, y - 2.3, .0), n=24, bevel=.06)                   # 火の皿
        a.cyl(.62, .85, .42, ST[0], (s * 2.2, y - 2.3, .52), n=32, bevel=.08)
    moss(a, g, (-1.0, y, 7.05), .4, 3)
    moss(a, g, (4.6, y + .1, 1.7), .4, 3)
    ivy(a, g, [(-2.6, y - .6, 5.4), (-3.0, y - .7, 4.4), (-2.8, y - .66, 3.2), (-3.05, y - .66, 2.4)], 13, .19)
    fallen(a, g, 8.4, 2.6, 106)
    rubble(a, g, 14, 9.2, 11.0)


def glow_sun(a):
    y, cz = SUN - .60, 3.75
    a.tube(2.75, .085, GLOW, (0, y, cz), (90, 0, 0), n=72, m=8, line=0)
    for i in range(16):
        t = 2 * np.pi * i / 16
        a.blob(.15, GLOW, (2.75 * np.cos(t), y, cz + 2.75 * np.sin(t)), (1, .5, 1), 0, 2, 1, line=0)
    for s in (-1, 1):
        a.blob(.46, GLOW, (s * 2.2, SUN - 2.3, 1.12), (1, 1, 1.25), .3, 3, 4, line=0)
    a.tube(1.05, .075, GLOW, (0, 0, 0), n=48, m=6, line=0)
    for i in range(10):                                     # 足もとの太陽: ゆらぐ炎の線
        t = 2 * np.pi * i / 10
        r = np.linspace(1.22, 2.25 if i % 2 == 0 else 1.85, 16)
        k = t + .20 * np.sin((r - 1.22) * 5.4)
        band(a, np.c_[r * np.cos(k), r * np.sin(k), np.full(16, .02)], .085, GLOW, 6, 0, .4, (0, 0, 1))


# ---- 歯車の遺跡: 地にうもれた大歯車と、鍵穴のとびら
GEAR = 5.9


def cog(a, R0, w, n, col, loc, rot, tooth=.5, skip=(), hole=None):
    """歯のある石の輪"""
    m = 10
    P = []
    for i in range(n):
        for j in range(m):
            t = 2 * np.pi * (i + j / m) / n
            u = 0 if i in skip else np.clip(1.9 - abs(j / m - .5) * 5.2, 0, 1)
            P.append((R0 + tooth * (u * u * (3 - 2 * u))) * np.array([np.cos(t), np.sin(t)]))
    bm = bmesh.new()
    k = len(P)
    rings = []
    inner = hole or .01
    for r_, z in ((1, w / 2 - .10), (1 - .10 / R0, w / 2), (inner / R0, w / 2), (inner / R0, -w / 2), (1 - .10 / R0, -w / 2), (1, -w / 2 + .10)):
        flat = r_ == inner / R0
        rings.append([bm.verts.new(((inner * p[0] / np.linalg.norm(p)) if flat else p[0] * r_, (inner * p[1] / np.linalg.norm(p)) if flat else p[1] * r_, z)) for p in P])
    for i in range(6):
        A, B = rings[i], rings[(i + 1) % 6]
        for j in range(k):
            bm.faces.new((A[j], A[(j + 1) % k], B[(j + 1) % k], B[j]))
    a.add(bm, col, loc, rot, angle=42)


def ruin_gear(a):
    g = np.random.default_rng(15)
    floor(a, g)
    gate(a, g)
    for x, y, h, t in ((-5.2, -3.6, 2.6, False), (5.2, -3.6, 4.5, True), (-6.2, .9, 4.5, True), (6.2, 1.2, 1.9, False)):
        pillar(a, g, x, y, h, t)
    y = GEAR
    cog(a, 3.75, 1.0, 14, ST[1], (0, y, 2.7), (90, 7, 0), .72, (4, 5), 2.35)                       # 大歯車
    a.tube(3.15, .16, ST[3], (0, y - .5, 2.7), (90, 0, 0), n=72, m=10)
    a.cyl(2.42, 2.42, .7, ST[2], (0, y + .36, 2.7), (90, 0, 0), n=56, bevel=.08)
    a.tube(1.62, .15, ST[0], (0, y - .36, 2.7), (90, 0, 0), n=48, m=10)
    a.cyl(.62, .62, .12, VOID, (0, y - .30, 3.05), (90, 0, 0), n=36, line=.6)                      # 鍵穴
    a.poly([(-.30, 0), (.30, 0), (.56, -1.35), (-.56, -1.35)], .12, VOID, (0, y - .36, 2.95), bevel=.03, line=.6)
    for i in range(8):
        t = 2 * np.pi * i / 8 + .39
        a.blob(.15, ST[3], (2.02 * np.cos(t), y - .38, 2.7 + 2.02 * np.sin(t)), sub=2, bump=0, line=.6)
    cog(a, 1.55, .62, 10, ST[3], (4.5, y - .9, .95), (74, 0, -24), .42, (3,), .55)                 # よりかかる小歯車
    cog(a, 1.25, .5, 9, ST[0], (-4.3, y - 1.2, .10), (8, -7, 0), .36, (), .42)
    for x, yy, r, q, h in ((-2.9, 3.5, 9, 14, 2.4), (3.0, 3.3, -13, -8, 2.0), (-7.9, -1.6, -11, 20, 2.3), (7.8, -2.2, 14, 4, 2.2)):   # つき立った古い刀
        z0 = -.2 if abs(x) < 6 else -.9
        solid(a, x, yy, .25)
        ax = np.radians(r)
        P = lambda d: (x + np.sin(ax) * d, yy, z0 + np.cos(ax) * d)
        a.poly([(-.13, 0), (.13, 0), (.15, h), (-.11, h)], .09, C("9aa0ae"), (x, yy, z0), (0, r, 0), .03)
        a.cyl(.30, .30, .09, C("a5793c"), P(h), (0, r, 0), n=20, bevel=.02)
        a.cyl(.09, .08, .78, C("7a3140"), P(h + .08), (0, r, 0), n=12, bevel=.02)
    moss(a, g, (-1.6, y, 6.2), .45, 3)
    moss(a, g, (4.4, y - .9, 2.7), .35, 3)
    ivy(a, g, [(-2.6, y - .6, 5.2), (-2.95, y - .72, 4.1), (-2.75, y - .7, 3.0), (-3.0, y - .7, 1.9)], 13, .19)
    rubble(a, g, 18, 9.2, 11.2)


def glow_gear(a):
    y = GEAR - .56
    a.tube(2.78, .07, GLOW, (0, y, 2.7), (90, 0, 0), n=72, m=8, line=0)
    a.tube(.74, .075, GLOW, (0, y + .16, 3.05), (90, 0, 0), n=40, m=8, arc=360, line=0)
    for i in range(8):
        t = 2 * np.pi * i / 8
        band(a, [(q * np.cos(t), y + .16, 2.7 + q * np.sin(t)) for q in np.linspace(1.86, 2.3, 6)], .07, GLOW, 6, 0, ends=.8)
    n = 12                                                  # 足もとの歯車
    P = []
    for i in range(n):
        for u, r in ((0, 1.72), (.28, 1.72), (.36, 2.2), (.64, 2.2), (.72, 1.72)):
            t = 2 * np.pi * (i + u) / n
            P.append((r * np.cos(t), r * np.sin(t), .02))
    P.append(P[0])
    Q = np.vstack([np.linspace(P[i], P[i + 1], 4, endpoint=False) for i in range(len(P) - 1)] + [P[:1]])
    band(a, Q, .07, GLOW, 6, 0, .4, (0, 0, 1), 1)
    a.tube(.58, .07, GLOW, (0, .25, 0), n=36, m=6, line=0)
    band(a, [(x, yy, .02) for x, yy in ((-.2, -.3), (-.36, -1.15), (0, -1.17), (.36, -1.15), (.2, -.3))], .07, GLOW, 6, 0, .4, (0, 0, 1), .9)


def chunk(a):
    """めざめると、うかび上がる石"""
    a.blob(.5, ST[1], (0, 0, 0), (1.15, .95, .8), .42, 3, 77)
    a.blob(.3, ST[3], (.36, .1, .12), (1, 1, .9), .4, 3, 78)
    a.blob(.32, MOSS[0], (-.08, 0, .33), (1.2, 1, .3), .2, 2, 79, line=.6)
