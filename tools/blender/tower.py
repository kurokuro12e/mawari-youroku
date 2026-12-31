"""六灯の塔の中と頂上。世界の座標は z=-y。原点は床の上の面のまん中、南（-y）が下り口、北（+y）がのぼり階段。
shell_ は内がわの面だけを残す（手前の壁ごしに、中が見える）。glow_ は光る所"""
import numpy as np
import bmesh
from mathutils import Vector

import ruins
from ruins import band, cog, ivy, moss, spin, stone

R, ROOF = 15.0, 13.2                                       # src/tower.js と同じ


def setup(ns):
    global C, asset, limb, ST, DARK, WARM, WOOD, IRON, GOLD, TEAL, GLOW, VOID, WATER, RED, CREAM
    C, asset, limb = ns["C"], ns["asset"], ns["limb"]
    ST = [C(h) for h in ("d6d0e2", "c6c0d8", "bab3cf", "ccc6da", "aea7c6")]
    DARK, WARM, WOOD, IRON, GOLD, TEAL = C("6e678c"), C("e6d3b0"), C("9a6238"), C("5d5878"), C("f2b638"), C("35a29a")
    GLOW, VOID, WATER, RED, CREAM = C("ffffff"), C("2c2744"), C("6fd4f2"), C("d8492f"), C("fbeed0")
    for f in (tw_floor, shell_room, tw_wall, tw_pillar, tw_lamp, glow_flame, tw_arch, tw_door, tw_stair, tw_chest, tw_lid, tw_spring, tw_lift, tw_lever, tw_vent, tw_isle, tw_hub, tw_bridge, tw_roof, tw_down, glow_roof):
        asset(f)


def ring_floor(a, g, r0, r1, step, big=1.75, z=0.0, flat=False):
    """輪にならべた石だたみ。角を丸め、目地をあける"""
    r = r0
    while r < r1 - .1:
        q = min(r1, r + step)
        n = max(6, round(2 * np.pi * (r + q) / 2 / big))
        o = g.uniform(0, 1)
        for i in range(n):
            t0, t1, e = (i + o) / n * 2 * np.pi, (i + 1 + o) / n * 2 * np.pi, .035
            bm = bmesh.new()
            m = 5
            pts = [((q - e) * np.cos(t), (q - e) * np.sin(t)) for t in np.linspace(t0 + e / q, t1 - e / q, m)] + [((r + e) * np.cos(t), (r + e) * np.sin(t)) for t in np.linspace(t1 - e / r, t0 + e / r, m)]
            f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
            f.normal_update()
            ex = bmesh.ops.extrude_face_region(bm, geom=[f])
            for v in ex["geom"]:
                if isinstance(v, bmesh.types.BMVert):
                    v.co.z = -.16
            bmesh.ops.bevel(bm, geom=[k for k in bm.edges if all(v.co.z == 0 for v in k.verts)], offset=.045, segments=2, affect="EDGES", profile=.5, clamp_overlap=True)
            a.add(bm, ST[g.integers(5)], (0, 0, z + (0 if flat else g.uniform(-.012, .008))), angle=50, line=0)
        r = q


def tw_floor(a):
    g = np.random.default_rng(4)
    a.cyl(R + .5, R + .5, .3, DARK, (0, 0, -.42), n=72, line=0)
    ring_floor(a, g, 2.3, R + .3, 1.59)
    a.cyl(2.27, 2.23, .2, ST[0], (0, 0, -.2), n=48, bevel=.04, line=0)
    a.tube(1.75, .07, GOLD, (0, 0, -.02), n=56, m=8, line=0)
    for i in range(6):                                      # まん中の、六つ灯りの紋
        t = np.radians(60 * i + 30)
        a.cyl(.30, .28, .06, GOLD, (1.12 * np.cos(t), 1.12 * np.sin(t), -.04), n=24, bevel=.02, line=0)


def shell_room(a):
    """丸い部屋の壁。石積み・柱・細窓・帯。外むきの面は、あとで落とす"""
    g = np.random.default_rng(11)
    H, h = 6.6, .94
    for k in range(7):
        n = 36
        for i in range(n):
            t = 2 * np.pi * (i + .5 * (k % 2)) / n
            if abs(np.sin(t)) > .985 and k < 4:             # 南北の口
                continue
            w = 2 * (R + .1) * np.tan(np.pi / n) - .03
            a.box((w, .7, h - .03), ST[g.integers(5)], ((R + .28) * np.cos(t), (R + .28) * np.sin(t), h * (k + .5)), (0, 0, np.degrees(t) + 90), .06, seg=2, line=0)
    for i in range(12):                                     # 張り出した柱と、間の細窓
        t = 2 * np.pi * (i + .5) / 12
        x, y = np.cos(t), np.sin(t)
        for z0, d, r in ((0, .5, .62), (.5, H - 1.2, .45), (H - .7, .6, .68)):
            a.cyl(r, r if r < .5 else r * .92, d, ST[(i + int(r * 9)) % 5], ((R - .1) * x, (R - .1) * y, z0), n=20, bevel=.07, line=0)
    for i in range(12):
        t = 2 * np.pi * i / 12
        if abs(np.sin(t)) > .95:
            continue
        x, y, q = np.cos(t), np.sin(t), np.degrees(t) + 90
        pts = [(-.42, 0), (.42, 0)] + [(.42 * np.cos(b), 1.5 + .42 * np.sin(b)) for b in np.linspace(0, np.pi, 12)]
        a.poly([(1.35 * u, 1.18 * v - .15) for u, v in pts], .22, WARM, ((R - .14) * x, (R - .14) * y, 2.5), (0, 0, q), .05, line=0)
        a.poly(pts, .16, C("8fc6ee"), ((R - .25) * x, (R - .25) * y, 2.5), (0, 0, q), .02, line=0)
        a.box((.07, .1, 1.9), ST[4], ((R - .34) * x, (R - .34) * y, 3.42), (0, 0, q), .02, line=0)
        a.box((.84, .1, .07), ST[4], ((R - .34) * x, (R - .34) * y, 3.5), (0, 0, q), .02, line=0)
    a.tube(R - .05, .20, WARM, (0, 0, H - .05), n=96, m=10, line=0)
    a.tube(R - .02, .15, TEAL, (0, 0, .32), n=96, m=8, line=0)
    v = np.vstack(a.obs).reshape(-1, 3, a.obs[0].shape[1])
    c = v[:, :, :3].mean(1)
    nrm = np.cross(v[:, 1, :3] - v[:, 0, :3], v[:, 2, :3] - v[:, 0, :3])
    nrm /= np.linalg.norm(nrm, axis=1)[:, None] + 1e-9
    out = (nrm[:, :2] * c[:, :2]).sum(1) / (np.linalg.norm(c[:, :2], axis=1) + 1e-9)
    keep = (out < .12) & ~((nrm[:, 2] < -.5)) & ~((nrm[:, 2] > .5) & (c[:, 2] < H - .4))
    a.obs = [v[keep].reshape(-1, v.shape[2])]


def tw_wall(a):
    """低い仕切り壁の、ひと区切り（長さ2）"""
    g = np.random.default_rng(6)
    for k, (h, n) in enumerate(((.42, 2), (.40, 3))):
        for i in range(n):
            w = 2 / n
            stone(a, g, (w - .02, .78, h - .015), (-1 + w * (i + .5), 0, .02 + .42 * k + h / 2), jit=.35, bevel=.07, col=ST[(i * 2 + k * 3) % 5])
    a.box((2.02, .92, .24), WARM, (0, 0, .95), bevel=.08, seg=3)
    a.box((1.98, .30, .05), TEAL, (0, 0, 1.075), bevel=.02, line=0)


def tw_pillar(a):
    a.box((1.5, 1.5, .34), ST[1], (0, 0, .17), bevel=.09, seg=3)
    a.cyl(.66, .56, .24, WARM, (0, 0, .34), n=28, bevel=.08)
    for i in range(3):
        a.cyl(.50 - .012 * i, .485 - .012 * i, .74, ST[(i * 2) % 5], (0, 0, .58 + .74 * i), n=28, bevel=.05)
    a.tube(.50, .07, GOLD, (0, 0, 1.32), n=32, m=8)
    a.cyl(.50, .70, .28, WARM, (0, 0, 2.80), n=28, bevel=.06)
    a.box((1.45, 1.45, .30), ST[0], (0, 0, 3.22), bevel=.09, seg=3)


def tw_lamp(a):
    """人の背より高い、石と金の灯り台"""
    a.cyl(.62, .54, .22, ST[1], (0, 0, 0), n=28, bevel=.07)
    a.cyl(.40, .22, .34, WARM, (0, 0, .22), n=24, bevel=.05)
    a.cyl(.17, .14, .70, TEAL, (0, 0, .54), n=20, bevel=.03)
    a.tube(.17, .055, GOLD, (0, 0, .86), n=24, m=8)
    a.cyl(.16, .56, .30, WARM, (0, 0, 1.22), n=28, bevel=.05)
    a.tube(.54, .065, GOLD, (0, 0, 1.52), n=36, m=8)
    a.cyl(.47, .47, .04, VOID, (0, 0, 1.49), n=28, line=0)
    for i in range(6):
        t = np.radians(60 * i)
        limb(a, [(.54 * np.cos(t), .54 * np.sin(t), 1.5), (.66 * np.cos(t), .66 * np.sin(t), 1.72), (.52 * np.cos(t), .52 * np.sin(t), 1.95)], .05, .025, GOLD, 10, 8, line=.8)


def flame(a, r, h, z, col, seed=0):
    bm = bmesh.new()
    rows = []
    for v in np.linspace(0, 1, 18):
        k = r * np.sin(np.pi * v ** .62) ** .8 * (1 - .15 * v) + .002
        dx = .16 * r * np.sin(v * 4 + seed) * v
        rows.append([bm.verts.new((dx + k * np.cos(b), k * np.sin(b), z + h * v)) for b in np.linspace(0, 2 * np.pi, 20, endpoint=False)])
    for p, q in zip(rows, rows[1:]):
        for j in range(20):
            bm.faces.new((p[j], p[(j + 1) % 20], q[(j + 1) % 20], q[j]))
    a.add(bm, col, angle=180, line=0)


def glow_flame(a):
    flame(a, .36, 1.05, 1.5, C("ff8a1e"))
    flame(a, .25, .74, 1.52, C("ffd84a"), 1)
    flame(a, .14, .42, 1.54, C("fffbe0"), 2)


def tw_arch(a):
    """階段の口の、石のアーチ。柱は左右、上に六つ灯りの紋"""
    g = np.random.default_rng(9)
    for s in (-1, 1):
        for k in range(4):
            stone(a, g, (.78, .95, .68), (s * 1.72, 0, .35 + .70 * k), jit=.4, col=ST[(k * 2 + (s > 0)) % 5])
    for i in range(9):
        t = np.pi * (i + .5) / 9
        stone(a, g, (.68, .95, .74), (-1.72 * np.cos(t), 0, 2.8 + 1.62 * np.sin(t)), (0, np.degrees(t) - 90, 0), .1, .3, WARM if i % 2 == 0 else ST[1])
    a.cyl(.44, .44, .2, GOLD, (0, -.42, 4.50), (90, 0, 0), n=32, bevel=.05)
    for i in range(6):
        t = np.radians(60 * i)
        a.blob(.09, RED, (.26 * np.cos(t), -.64, 4.50 + .26 * np.sin(t)), sub=2, bump=0, line=.4)


def tw_door(a):
    """風の紋がついた、両びらきの戸。上へひらく"""
    pts = [(-1.36, 0), (1.36, 0)] + [(1.36 * np.cos(b), 2.75 + 1.3 * np.sin(b)) for b in np.linspace(0, np.pi, 18)]
    a.poly(pts, .26, WOOD, (0, 0, .02), bevel=.05)
    for x in (-.9, -.45, 0, .45, .9):
        a.box((.045, .05, 3.7 if abs(x) < .5 else 3.3), C("6d4224"), (x, -.14, 1.85 if abs(x) < .5 else 1.65), bevel=.01, line=0)
    for z in (.7, 2.45):
        a.box((2.66, .12, .26), IRON, (0, -.16, z), bevel=.04, line=.8)
        for x in (-1.1, -.55, 0, .55, 1.1):
            a.blob(.07, GOLD, (x, -.24, z), sub=2, bump=0, line=.5)
    a.cyl(.50, .50, .12, IRON, (0, -.12, 1.58), (90, 0, 0), n=36, bevel=.03)
    for i in range(3):
        t = 2 * np.pi * i / 3 + .5
        band(a, spin(.20 * np.cos(t), 1.58 + .20 * np.sin(t), .20, .03, 1.2, t, 26, -.28), .045, GOLD, 8, .5)


def tw_stair(a):
    """北へのぼる石段。おくは暗がり"""
    for i in range(8):
        a.box((2.7, .52, .30 * (i + 1)), ST[(i * 2) % 5], (0, .30 + .46 * i, .15 * (i + 1)), bevel=.05, seg=2, line=.8)
        a.box((2.1, .40, .03), RED, (0, .26 + .46 * i, .30 * (i + 1) + .005), bevel=.01, line=0)
    for s in (-1, 1):
        a.box((.32, 4.0, 4.6), ST[4], (s * 1.5, 2.1, 2.1), bevel=.05, line=0)
    a.box((3.2, .2, 4.8), VOID, (0, 4.1, 2.4), bevel=.02, line=0)


def tw_chest(a):
    a.box((1.0, .68, .46), WOOD, (0, 0, .25), bevel=.07, seg=3)
    for x in (-.40, .40):
        a.box((.12, .74, .50), GOLD, (x, 0, .25), bevel=.03)
    a.box((1.05, .73, .09), GOLD, (0, 0, .47), bevel=.03)
    a.cyl(.13, .13, .08, IRON, (0, -.36, .36), (90, 0, 0), n=20, bevel=.02)


def tw_lid(a):
    """ふた。原点はうしろのちょうつがい"""
    pts = [(.34 * np.cos(b) - .34, .36 * np.sin(b)) for b in np.linspace(0, np.pi, 16)]
    a.poly(pts, 1.0, C("b0753f"), (0, 0, 0), (0, 0, 90), .05)
    for x in (-.40, .40):
        a.poly([(1.08 * (u + .34) - .34, v * 1.1) for u, v in pts], .12, GOLD, (x, 0, 0), (0, 0, 90), .02)
    a.box((.2, .08, .24), GOLD, (0, -.70, .02), bevel=.03)


def tw_spring(a):
    """いやしの水。花の形の水盤"""
    g = np.random.default_rng(2)
    a.cyl(1.62, 1.55, .22, ST[1], (0, 0, 0), n=48, bevel=.08)
    for i in range(12):
        t = 2 * np.pi * i / 12
        stone(a, g, (.76, .42, .46), (1.42 * np.cos(t), 1.42 * np.sin(t), .42), (0, 0, np.degrees(t) + 90), .12, .3, ST[(i * 2) % 5])
    a.cyl(1.24, 1.24, .05, WATER, (0, 0, .50), n=48, line=0)
    for q in (.5, .86):
        a.tube(q, .02, C("d6f6ff"), (0, 0, .55), n=48, m=6, line=0)
    a.cyl(.26, .20, .80, WARM, (0, 0, .4), n=24, bevel=.05)
    a.cyl(.18, .52, .24, WARM, (0, 0, 1.18), n=32, bevel=.05)
    a.cyl(.44, .44, .04, WATER, (0, 0, 1.40), n=32, line=0)
    a.blob(.20, C("c6f2ff"), (0, 0, 1.52), (1, 1, 1.2), bump=0, line=.6)
    for i in range(4):
        t = np.radians(45 + 90 * i)
        moss(a, g, (1.5 * np.cos(t), 1.5 * np.sin(t), .62), .22, 2)


def tw_lift(a):
    """歯車でうごく、のぼり台"""
    cog(a, 1.30, .24, 14, IRON, (0, 0, .02), (0, 0, 0), .20)
    a.cyl(1.12, 1.08, .12, WOOD, (0, 0, .13), n=40, bevel=.04)
    a.tube(1.08, .06, GOLD, (0, 0, .24), n=44, m=8)
    P = [(-.34, -.35), (0, .42), (.34, -.35)]
    band(a, [(x, y, .27) for x, y in P], .09, GOLD, 8, .5, .4, (0, 0, 1), .9)
    for s in (-1, 1):
        a.cyl(.10, .09, 2.5, IRON, (s * 1.02, .52, .1), n=16, bevel=.02)
        a.blob(.15, GOLD, (s * 1.02, .52, 2.66), sub=2, bump=0)
    a.cyl(.07, .07, 2.04, IRON, (-1.02, .52, 2.42), (0, 90, 0), n=14)
    cog(a, .36, .16, 9, GOLD, (0, .52, 2.42), (90, 0, 0), .10)


def tw_lever(a):
    """回り橋の舵。輪をまわす"""
    a.cyl(.36, .28, .16, ST[1], (0, 0, 0), n=24, bevel=.05)
    a.cyl(.13, .11, .80, IRON, (0, 0, .14), n=18, bevel=.03)
    a.tube(.36, .055, GOLD, (0, -.05, 1.04), (68, 0, 0), n=32, m=10)
    for i in range(6):
        t = np.radians(60 * i)
        c, s = np.cos(np.radians(68)), np.sin(np.radians(68))
        limb(a, [(0, -.05, 1.04), (.50 * np.cos(t), -.05 + .50 * np.sin(t) * c, 1.04 + .50 * np.sin(t) * s)], .035, .035, WOOD, 6, 8, line=.7)
    a.blob(.10, RED, (0, -.08, 1.04), sub=2, bump=0, line=.7)


def tw_vent(a):
    """風のふき出し口。西の壁につく。口は +x むき"""
    g = np.random.default_rng(12)
    for i in range(12):
        t = 2 * np.pi * i / 12
        stone(a, g, (.62, .72, .62), (0, 1.32 * np.cos(t), 1.6 + 1.32 * np.sin(t)), (np.degrees(t) - 90, 0, 0), .12, .3, WARM if i % 2 else ST[1])
    a.cyl(1.12, 1.12, .1, VOID, (-.12, 0, 1.6), (0, 90, 0), n=40, line=0)
    for i in range(3):
        t = 2 * np.pi * i / 3
        P = spin(.42 * np.cos(t), 1.6 + .42 * np.sin(t), .46, .06, 1.3, t, 34)
        band(a, np.c_[np.full(len(P), .10), P[:, 0], P[:, 2]], .085, TEAL, 8, .7)


def disc(a, r, seed, edge=True):
    g = np.random.default_rng(seed)
    a.cyl(r + .12, r * .72, 1.5, ST[4], (0, 0, -1.72), (0, 0, 0), n=48, bevel=.08)
    a.cyl(r + .16, r + .12, .3, ST[2], (0, 0, -.40), n=56, bevel=.06)
    ring_floor(a, g, 1.05, r + .1, 1.24, 1.5, 0, True)
    a.cyl(1.03, 1.0, .2, WARM, (0, 0, -.2), n=36, bevel=.03, line=0)
    a.tube(r + .08, .10, GOLD, (0, 0, -.06), n=72, m=8)


def tw_isle(a):
    disc(a, 3.5, 21)


def tw_hub(a):
    disc(a, 3.3, 22)
    cog(a, 2.5, .7, 16, IRON, (0, 0, -2.1), (0, 0, 0), .5)


def tw_bridge(a):
    """回り橋の片うで。まん中から +y へのびる"""
    for i in range(8):
        a.box((2.1, .64, .16), C("b0753f") if i % 2 else WOOD, (0, 3.0 + .68 * i, -.085), bevel=.04, line=.7)
    for s in (-1, 1):
        a.box((.16, 5.6, .30), IRON, (s * .98, 5.4, -.24), bevel=.04)
        a.box((.10, 5.4, .08), GOLD, (s * 1.02, 5.4, .02), bevel=.02, line=.6)
    a.box((.5, 5.4, .4), IRON, (0, 5.3, -.42), bevel=.06, line=.6)


def tw_roof(a):
    """頂上。石だたみのまわりに低い胸壁、六つの灯り台、北に折れた塔のかざり"""
    g = np.random.default_rng(31)
    a.cyl(ROOF + 1.0, ROOF + .3, 1.6, ST[4], (0, 0, -1.9), n=72, bevel=.1)
    a.cyl(ROOF + .9, ROOF + .9, .3, DARK, (0, 0, -.42), n=72, line=0)
    ring_floor(a, g, 2.6, ROOF + .2, 1.55)
    a.cyl(2.57, 2.52, .2, ST[0], (0, 0, -.2), n=56, bevel=.04, line=0)
    n = 40
    for i in range(n):                                      # 胸壁。南の口だけあける。二つ くずれている
        t = 2 * np.pi * (i + .5) / n
        if t % (2 * np.pi) > np.radians(262) and t % (2 * np.pi) < np.radians(278):
            continue
        x, y, q = (ROOF + .42) * np.cos(t), (ROOF + .42) * np.sin(t), np.degrees(t) + 90
        a.box((2.16, .8, .62), ST[g.integers(5)], (x, y, .30), (0, 0, q), .08)
        if i % 2 == 0 and i not in (12, 26):
            a.box((1.3, .84, .56), WARM, (x, y, .86), (0, 0, q), .09)
    for i in range(6):
        t = np.radians(60 * i)
        x, y = 11.4 * np.cos(t), 11.4 * np.sin(t)
        a.cyl(.72, .60, .3, ST[1], (x, y, 0), n=28, bevel=.08)
        a.cyl(.36, .28, 1.9, TEAL, (x, y, .3), n=22, bevel=.05)
        a.tube(.34, .07, GOLD, (x, y, 1.2), n=28, m=8)
        a.cyl(.26, .66, .34, WARM, (x, y, 2.15), n=28, bevel=.05)
        a.tube(.64, .07, GOLD, (x, y, 2.50), n=36, m=8)
    for i, (x, h) in enumerate(((-4.6, 4.4), (4.6, 4.4))):   # 北の、二本柱と風の輪
        a.box((1.7, 1.7, .4), ST[1], (x, 10.2, .2), bevel=.1, seg=3)
        z = .4
        while z < h:
            a.cyl(.62, .60, .98, ST[(i + int(z)) % 5], (x, 10.2, z), n=28, bevel=.06)
            z += 1.0
        a.cyl(.62, .82, .34, WARM, (x, 10.2, z), n=28, bevel=.06)
        a.blob(.52, GOLD, (x, 10.2, z + .72), bump=0)
    a.tube(3.0, .34, ST[0], (0, 10.4, 4.0), (90, 0, 0), n=56, m=12)
    a.tube(3.0, .12, GOLD, (0, 10.05, 4.0), (90, 0, 0), n=72, m=8)
    a.box((3.6, 1.5, .9), ST[2], (0, 10.4, .45), bevel=.12, seg=3)
    for i in range(3):                                      # 輪の中の風のうず
        t = 2 * np.pi * i / 3 + .5
        band(a, spin(1.18 * np.cos(t), 4.0 + 1.18 * np.sin(t), 1.12, .12, 1.5, t, 48, 10.35), .20, TEAL, 10, 1)
    ivy(a, g, [(-4.0, 9.6, 5.0), (-3.95, 9.5, 3.9), (-4.1, 9.52, 2.8), (-3.95, 9.5, 1.9)], 11, .2)
    ivy(a, g, [(2.4, 10.0, 6.0), (2.75, 9.95, 5.1), (2.65, 9.95, 4.2)], 8, .18)


def tw_down(a):
    """頂上から南へおりる石段。原点は石だたみのふち、-y へおりる。じゅうたん・金の手すり・下の戸口"""
    g = np.random.default_rng(12)
    n, d, h = 13, .56, .19
    for i in range(n):
        z = -h * (i + 1)
        a.box((3.3, d + .06, 1.5), ST[(i * 2) % 5], (0, -d * (i + .5), z - .75), bevel=.05, seg=2, line=.8)
        a.box((1.9, d - .02, .03), RED, (0, -d * (i + .5), z + .012), bevel=.01, line=0)
        for q in (-1, 1):
            a.box((.07, d - .02, .034), GOLD, (q * .93, -d * (i + .5), z + .014), bevel=.01, line=0)
    for q in (-1, 1):
        for k in range(5):                                  # 段にそって下がる、石の手すり
            y = -.75 - 1.5 * k
            z = -h * (-y / d)
            a.box((.52, 1.46, 2.1), ST[(k + (q > 0)) % 5], (q * 1.9, y, z - .45), bevel=.09, seg=3)
            a.box((.62, 1.50, .2), WARM, (q * 1.9, y, z + .66), bevel=.06, seg=3)
        a.cyl(.36, .30, 1.5, ST[1], (q * 1.95, .1, 0), n=26, bevel=.06)
        a.blob(.36, GOLD, (q * 1.95, .1, 1.76), bump=0)
    y, z = -d * n, -h * n
    a.box((4.6, 2.2, 1.4), ST[2], (0, y - 1.1, z - .72), bevel=.08, seg=3)
    for q in (-1, 1):                                       # 下の戸口
        for k in range(4):
            stone(a, g, (.74, .9, .66), (q * 1.52, y - 1.7, z + .33 + .67 * k), jit=.4, col=ST[(k * 2 + (q > 0)) % 5])
    for i in range(7):
        t = np.pi * (i + .5) / 7
        stone(a, g, (.70, .9, .72), (-1.52 * np.cos(t), y - 1.7, z + 2.7 + 1.35 * np.sin(t)), (0, np.degrees(t) - 90, 0), .1, .3, WARM if i % 2 == 0 else ST[1])
    a.box((2.5, .2, 3.9), VOID, (0, y - 1.9, z + 1.9), bevel=.02, line=0)
    a.cyl(.95, .95, .2, VOID, (0, y - 1.8, z + 3.0), (90, 0, 0), n=32, line=0)


def glow_roof(a):
    for i in range(6):
        t = np.radians(60 * i)
        x, y = 11.4 * np.cos(t), 11.4 * np.sin(t)
        for r, h, c in ((.46, 1.35, "ff8a1e"), (.32, .95, "ffd84a"), (.18, .55, "fffbe0")):
            bm_a = len(a.obs)
            flame(a, r, h, 2.48, C(c), i)
            for k in range(bm_a, len(a.obs)):
                a.obs[k][:, 0] += x
                a.obs[k][:, 1] += y
