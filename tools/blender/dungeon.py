"""島ごとのダンジョンの部品。python world_build.py public/models/dungeon.glb dungeon
前は -Y。1マス＝3m。dn_ は どのダンジョンでも使う仕掛け、dm_ は坑道の かざり、dng_ は光る所"""
import bmesh
import numpy as np


def setup(ns):
    global C, asset, limb
    asset, limb = ns["asset"], ns["limb"]
    C = lambda h: np.array(ns["C"](h), float)
    global WOOD, WOODD, WOODL, IRON, IROND, IRONL, GOLD, GOLDD, ST, STD, RED, INK, ICE, ICED, WHITE, COAL, RUST, ROPE
    WOOD, WOODD, WOODL = C("a06a3c"), C("6a4128"), C("c48d54")
    IRON, IROND, IRONL = C("56607e"), C("333a56"), C("7f8cae")
    GOLD, GOLDD, ST, STD = C("f4b93a"), C("c98a24"), (C("a9a3b4"), C("9892a6"), C("b9b3c0"), C("8c869c")), C("5f5a72")
    RED, INK, ICE, ICED, WHITE, COAL, RUST, ROPE = C("dd4a34"), C("241a30"), C("c4ecff"), C("6fb6e8"), C("f6fdff"), C("3d3a4a"), C("b65a2c"), C("d9b676")
    for f in (dn_gate, dn_jamb, dn_leaf, dn_lock, dn_icewall, dn_plate, dn_rock, dn_brazier, dng_coal, dn_lever, dn_stick, dn_chest, dn_lid, dn_sign, dn_bell, dn_down, dn_up, dng_up, dn_lift,
              dm_cart, dm_rail, dm_curve, dm_trestle, dm_plank, dm_frame, dng_frame, dm_lantern, dng_lantern, dm_ore, dng_ore, dm_ice, dng_ice, dm_icicle, dm_stalag, dm_barrel, dm_crates, dm_pick, dm_rubble):
        asset(f)


def boulder(a, col, loc, size, seed, sub=3, flat=.55, line=1.):
    """角の丸い、面のある岩"""
    g = np.random.default_rng(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    N = g.normal(size=(13, 3))
    N /= np.linalg.norm(N, axis=1)[:, None]
    D = g.uniform(.70, .92, 13)
    for v in bm.verts:
        n = np.array(v.co)
        k = 1 - np.maximum(0, n @ N.T - D).max() * flat * 2
        v.co = n * k * np.array(size)
    a.add(bm, col, loc, angle=52, line=line)


def dn_gate(a):
    """落とし戸の こうし。下がとがる"""
    for i in range(7):
        x = -1.26 + .42 * i
        a.cyl(.068, .068, 3.0, IRON, (x, 0, .22), n=10)
        a.cyl(.005, .085, .24, IROND, (x, 0, 0), n=10, line=.8)
        a.blob(.10, IRONL, (x, 0, 3.24), sub=2, bump=0, line=.7)
    for z in (.62, 1.62, 2.62):
        a.box((2.86, .17, .17), IROND, (0, 0, z), bevel=.04)
        for i in range(7):
            a.blob(.062, GOLD, (-1.26 + .42 * i, -.10, z), sub=2, bump=0, line=.5)
    a.cyl(.46, .46, .16, GOLDD, (0, -.03, 1.62), (90, 0, 0), n=32, bevel=.04)                   # まん中の鍵あな紋
    a.cyl(.36, .36, .12, GOLD, (0, -.13, 1.62), (90, 0, 0), n=32, bevel=.03)
    a.cyl(.12, .12, .06, INK, (0, -.235, 1.70), (90, 0, 0), n=20)
    a.box((.12, .05, .28), INK, (0, -.245, 1.52), bevel=.01, taper=.6)


def dn_jamb(a):
    """門の石組み。両わきの柱と、まぐさ"""
    g = np.random.default_rng(4)
    for s in (-1, 1):
        for i in range(5):
            w = .62 + .10 * (i % 2)
            a.box((w, .98, .76), ST[int(g.integers(4))], (s * 1.68, 0, .36 + .74 * i), (0, 0, g.normal() * 1.3), .10, seg=3)
    for i in range(5):
        a.box((.86, 1.06, .66), ST[(i * 2) % 4], (-1.72 + .86 * i, 0, 3.86), (0, 0, 0), .09, seg=3)
    a.box((.66, 1.2, .86), GOLDD, (0, 0, 3.92), bevel=.10, seg=3, taper=1.14)
    a.cyl(.19, .19, .08, INK, (0, -.60, 4.0), (90, 0, 0), n=20)


def dn_leaf(a):
    """鍵つき とびらの 片がわ。原点は ちょうつがい（+x へのびる）"""
    for i in range(4):
        a.box((.345, .18, 3.1), (WOOD, WOODL)[i % 2], (.175 + .345 * i, 0, 1.6), bevel=.045, seg=3, line=.7)
    for z in (.55, 1.6, 2.65):
        a.box((1.34, .26, .22), IROND, (.69, 0, z), bevel=.05)
        for i in range(4):
            a.blob(.058, GOLD, (.18 + .34 * i, -.15, z), sub=2, bump=0, line=.5)
    a.tube(.17, .035, GOLD, (1.12, -.20, 1.22), (78, 0, 0), n=26, m=8, line=.7)


def dn_lock(a):
    a.box((.72, .30, .66), GOLD, (0, 0, .33), bevel=.10, seg=4)
    a.tube(.24, .07, IRONL, (0, 0, .64), (90, 0, 0), n=24, m=10, arc=180)
    a.cyl(.10, .10, .05, INK, (0, -.14, .42), (90, 0, 0), n=18)
    a.box((.09, .05, .22), INK, (0, -.165, .28), bevel=.01, taper=.6)


def hexes(a, seed, n, w, d, lo, hi, col, r=.34, tilt=9., tip=.62, line=1.):
    """先のとがった、六角の結晶のむれ"""
    g = np.random.default_rng(seed)
    for i in range(n):
        x, y = g.uniform(-w, w), g.uniform(-d, d)
        k = np.exp(-(x / max(w, .1)) ** 2 * 1.1)
        h, q = lo + (hi - lo) * k * g.uniform(.72, 1), r * g.uniform(.7, 1.15)
        rot = (g.normal() * tilt + y * 10, x / max(w, .1) * tilt * 1.5, g.uniform(0, 60))
        c0 = col[int(g.integers(len(col)))]
        paint = lambda P, c0=c0, h=h: c0 * (.62 + .38 * np.clip(P[:, 2:3] / h, 0, 1)) + WHITE * .16 * np.clip(P[:, 2:3] / h, 0, 1) ** 2
        a.cyl(q * .86, q, h * .72, paint, (x, y, 0), rot, n=6, bevel=.02, line=line)
        from mathutils import Euler, Vector
        e = Euler([np.radians(v) for v in rot]).to_matrix() @ Vector((0, 0, h * .72))
        a.cyl(q, q * .10, h * .28 * (1 + tip * .4), paint, (x + e.x, y + e.y, e.z), rot, n=6, line=line)


def dn_icewall(a):
    """道をふさぐ氷の かべ"""
    hexes(a, 5, 16, 1.35, .42, 1.7, 3.9, (ICE, ICED, C("9ed6f6")), .40, 5)
    hexes(a, 9, 9, 1.5, .7, .6, 1.3, (ICE, C("9ed6f6")), .30, 14)


def dn_plate(a):
    """岩が はまる床板"""
    a.box((2.5, 2.5, .14), STD, (0, 0, .0), bevel=.06)
    a.box((2.1, 2.1, .12), ST[2], (0, 0, .07), bevel=.05)
    for s in (-1, 1):
        a.box((.10, 1.9, .05), GOLD, (s * .92, 0, .135), bevel=.02, line=.5)
        a.box((1.9, .10, .05), GOLD, (0, s * .92, .135), bevel=.02, line=.5)
    a.tube(.48, .055, GOLD, (0, .22, .13), n=36, m=8, line=.5)
    a.box((.16, .95, .06), GOLD, (0, -.55, .135), bevel=.02, line=.5)
    a.box((.34, .13, .06), GOLD, (.2, -.86, .135), bevel=.02, line=.5)


def dn_rock(a):
    """おす岩。角の丸い四角い岩に、鉄の帯"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.06)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=9, use_grid_fill=True)
    g = np.random.default_rng(3)
    F = g.normal(size=(7, 3)) * 1.5
    for v in bm.verts:
        p = np.array(v.co) / 1.03
        q = p / (np.abs(p) ** 7).sum() ** (1 / 7)
        q = q * (1 + .022 * sum(np.sin(f @ p * 1.7 + i) for i, f in enumerate(F)) / 2)
        v.co = q * 1.05
    a.add(bm, lambda P: np.where(P[:, 2:3] > 1.75, ST[2], np.where(P[:, 2:3] < .42, STD, ST[0])), (0, 0, 1.03), angle=60)
    for r in ((0, 0, 0), (0, 0, 90)):
        for s in (-1, 1):
            a.cyl(.47, .47, .10, IROND, (s * 1.0, 0, 1.06) if r[2] else (0, s * 1.0, 1.06), (90, 0, r[2]) if not r[2] else (0, 90, 0), n=32, bevel=.03, line=.8)
    for z in (.30, 1.82):
        a.box((2.19, 2.19, .17), IRON, (0, 0, z), bevel=.07, seg=3)
        for s in (-1, 1):
            for t in (-1, 1):
                a.blob(.085, GOLD, (s * .98, t * 1.08, z), sub=2, bump=0, line=.5)
                a.blob(.085, GOLD, (s * 1.08, t * .98, z), sub=2, bump=0, line=.5)
    for s in (-1, 1):                                                                       # 四つの面に 矢じるしの 石
        a.box((.16, .10, .44), GOLD, (0, s * 1.11, 1.06), bevel=.03, line=.6)
        a.box((.44, .10, .16), GOLD, (0, s * 1.11, 1.06), bevel=.03, line=.6)
        a.box((.10, .16, .44), GOLD, (s * 1.11, 0, 1.06), bevel=.03, line=.6)
        a.box((.10, .44, .16), GOLD, (s * 1.11, 0, 1.06), bevel=.03, line=.6)


def dn_brazier(a):
    """火をともす 鉄の かがり台"""
    a.cyl(.62, .50, .20, ST[0], (0, 0, 0), n=28, bevel=.06)
    a.cyl(.42, .34, .16, ST[2], (0, 0, .19), n=28, bevel=.05)
    a.cyl(.13, .11, .78, IRON, (0, 0, .30), n=16)
    a.tube(.17, .06, GOLD, (0, 0, .72), n=24, m=8, line=.6)
    a.cyl(.22, .60, .40, IROND, (0, 0, 1.02), n=28, bevel=.03)
    a.tube(.60, .07, GOLD, (0, 0, 1.42), n=36, m=10, line=.8)
    for i in range(6):
        t = np.radians(60 * i)
        limb(a, [(.60 * np.cos(t), .60 * np.sin(t), 1.40), (.70 * np.cos(t), .70 * np.sin(t), 1.58), (.60 * np.cos(t), .60 * np.sin(t), 1.74)], .055, .02, IRON, 6, 7, line=.6)
    for i in range(9):
        t = i * 2.4
        a.blob(.17, COAL, (.10 * np.sqrt(i) * 1.25 * np.cos(t), .10 * np.sqrt(i) * 1.25 * np.sin(t), 1.43), (1, 1, .8), .3, 2, i, line=.5)


def dng_coal(a):
    for i in range(10):
        t = i * 2.4 + 1
        a.blob(.115, C("ffb040") if i % 2 else C("ff6a24"), (.12 * np.sqrt(i) * np.cos(t), .12 * np.sqrt(i) * np.sin(t), 1.53), (1, 1, .8), .3, 2, i + 9, line=0)


def dn_lever(a):
    """線路の切りかえ台"""
    a.box((1.15, .74, .24), ST[0], (0, 0, .11), bevel=.07, seg=3)
    a.box((.86, .50, .34), IROND, (0, 0, .34), bevel=.08, seg=3)
    a.cyl(.25, .25, .34, IRON, (0, .17, .52), (90, 0, 0), n=26, bevel=.04)
    a.cyl(.11, .11, .44, GOLD, (0, .22, .52), (90, 0, 0), n=20, bevel=.02)
    for s, c in ((-1, RED), (1, WHITE)):
        a.blob(.09, c, (s * .33, -.25, .46), sub=2, bump=0, line=.6)


def dn_stick(a):
    """てこ。原点は じく"""
    a.cyl(.06, .05, .98, IRONL, (0, 0, .02), n=12)
    a.blob(.17, RED, (0, 0, 1.08), sub=3, bump=0)
    a.cyl(.085, .085, .10, GOLD, (0, 0, .86), n=14, bevel=.02, line=.6)


def dn_chest(a):
    a.box((1.16, .80, .54), WOOD, (0, 0, .29), bevel=.09, seg=3)
    for x in (-.46, .46):
        a.box((.15, .87, .58), GOLD, (x, 0, .29), bevel=.04)
    a.box((1.22, .86, .10), GOLD, (0, 0, .54), bevel=.03)
    a.cyl(.15, .15, .09, IROND, (0, -.42, .42), (90, 0, 0), n=20, bevel=.02)


def dn_lid(a):
    """ふた。原点は うしろのちょうつがい"""
    pts = [(.40 * np.cos(b) - .40, .42 * np.sin(b)) for b in np.linspace(0, np.pi, 18)]
    a.poly(pts, 1.16, C("b0753f"), (0, 0, 0), (0, 0, 90), .05)
    for x in (-.46, .46):
        a.poly([(1.08 * (u + .40) - .40, v * 1.1) for u, v in pts], .15, GOLD, (x, 0, 0), (0, 0, 90), .02)
    a.box((.24, .09, .28), GOLD, (0, -.82, .02), bevel=.03)


def dn_sign(a):
    """しらべる所の 立て札"""
    for s in (-1, 1):
        a.cyl(.075, .065, 1.15, WOODD, (s * .46, .02, 0), (0, s * -2, 0), n=10, bevel=.02)
    for i in range(3):
        a.box((1.34 - .05 * i, .11, .27), (WOODL, WOOD, WOODL)[i], (.02 * (i - 1), -.05, .58 + .27 * i), (0, (i - 1) * 1.2, 0), .035)
    for x, z, w in ((0, .99, .8), (-.1, .85, .6), (.06, .71, .74)):
        a.box((w, .03, .045), INK, (x, -.125, z), bevel=.01, line=0)


def dn_bell(a):
    """岩を もとにもどす 鐘"""
    for s in (-1, 1):
        a.box((.16, .22, 1.75), WOODD, (s * .58, 0, .87), bevel=.04)
    a.box((1.62, .28, .18), WOOD, (0, 0, 1.74), bevel=.05)
    a.cyl(.05, .05, .2, IRON, (0, 0, 1.50), n=10)
    a.cyl(.34, .20, .44, GOLD, (0, 0, 1.00), n=28, bevel=.05)
    a.blob(.20, GOLD, (0, 0, 1.44), (1, 1, .7), 0, 2, line=.8)
    a.tube(.335, .045, GOLDD, (0, 0, 1.02), n=30, m=8, line=.6)
    a.blob(.09, IROND, (0, 0, .95), sub=2, bump=0, line=.6)


def dn_down(a):
    """おくへ下りる石段。前（-Y）から 入る。原点は マスのまん中"""
    for i in range(7):
        a.box((2.3, .46, .30), ST[i % 4], (0, -1.28 + .42 * i, -.13 - .30 * i), bevel=.05, line=.7)
    for s in (-1, 1):
        a.box((.38, 3.0, .74), ST[1], (s * 1.34, .06, .20), bevel=.10, seg=3)
        a.box((.3, 3.0, 2.6), STD, (s * 1.28, .06, -1.35), bevel=.03, line=0)
        a.box((.56, .56, 1.1), ST[2], (s * 1.34, -1.40, .5), bevel=.10, seg=3)
        a.blob(.24, GOLD, (s * 1.34, -1.40, 1.20), (1, 1, 1), 0, 3)
    a.box((3.0, .38, .74), ST[3], (0, 1.50, .20), bevel=.10, seg=3)
    a.box((2.4, .2, 2.6), INK, (0, 1.40, -1.35), bevel=.02, line=0)


def dn_up(a):
    """外へのぼる階段。前（-Y がわ＝おく向き）から のぼる"""
    for i in range(7):
        a.box((2.3, .46, .34 + .30 * i), ST[i % 4], (0, -1.28 + .42 * i, (.34 + .30 * i) / 2 - .05), bevel=.05, line=.7)
    for s in (-1, 1):
        for i in range(3):
            a.box((.46, 1.06, 1.0 + .74 * i), ST[(i + 1) % 4], (s * 1.38, -1.05 + 1.02 * i, .46 + .37 * i), bevel=.10, seg=3)


def dng_up(a):
    a.box((2.2, .06, 1.9), C("fff0c4"), (0, 1.52, 2.95), bevel=.02, line=0)


def dn_lift(a):
    """昇降機のかご"""
    a.box((2.3, 2.3, .20), IROND, (0, 0, .08), bevel=.05)
    for i in range(5):
        a.box((.42, 2.1, .08), (WOOD, WOODL)[i % 2], (-.84 + .42 * i, 0, .20), bevel=.02, line=.6)
    for s in (-1, 1):
        for t in (-1, 1):
            a.box((.14, .14, 2.9), IRON, (s * 1.05, t * 1.05, 1.5), bevel=.03)
        a.box((.10, 2.0, .10), IRON, (s * 1.05, 0, 1.05), bevel=.02, line=.7)
    a.box((2.1, .10, .10), IRON, (0, 1.05, 1.05), bevel=.02, line=.7)
    a.box((2.5, 2.5, .18), IROND, (0, 0, 2.98), bevel=.05)
    a.cyl(.42, .42, .16, GOLD, (-.08, 0, 3.55), (0, 90, 0), n=32, bevel=.03)
    a.cyl(.14, .14, .34, IROND, (-.17, 0, 3.55), (0, 90, 0), n=18)
    for s in (-1, 1):
        a.cyl(.035, .035, 2.4, IRONL, (0, s * .42, 3.5), n=8, line=.6)
    a.tube(.14, .04, GOLD, (0, 0, 3.12), (90, 0, 0), n=20, m=8, line=.6)


# ---------------------------------------------------------------- 坑道の かざり
def dm_cart(a):
    """トロッコ。線路の向き＝Y"""
    L = lambda z: 1.0 + .16 * z
    pts = [(-.66, 0), (.66, 0), (.86, .78), (-.86, .78)]
    a.poly(pts, 1.9, IRON, (0, 0, .48), bevel=.06, seg=3)
    a.box((1.52, 1.66, .06), INK, (0, 0, 1.262), bevel=.01, line=0)
    for s in (-1, 1):
        a.box((.15, 2.14, .13), GOLDD, (s * .86, 0, 1.27), bevel=.04)
        a.box((1.86, .15, .13), GOLDD, (0, s * 1.0, 1.27), bevel=.04)
        for t in (-1, 1):
            a.cyl(.30, .30, .12, IROND, (s * .70 - .06, t * .58, .30), (0, 90, 0), n=28, bevel=.03)
            a.cyl(.13, .13, .17, GOLD, (s * .70 - .085, t * .58, .30), (0, 90, 0), n=18, bevel=.02, line=.6)
            a.box((.11, .07, .74), IROND, (s * .78, t * .5, .86), (0, s * 14.5, 0), .02, line=.6)
        a.cyl(.30, .30, .05, GOLD, (0, s * .99 + (.02 if s < 0 else -.0), .88), (90, 0, 0), n=26, bevel=.01, line=.6)
    a.box((1.24, 2.02, .18), WOODD, (0, 0, .44), bevel=.04)


def dm_rail(a):
    """線路 3m ぶん。向き＝Y"""
    for i in range(4):
        a.box((1.95, .30, .13), (WOODD, WOOD)[i % 2], (0, -1.125 + .75 * i, .02), (0, 0, (i * 37 % 5) - 2), .03, line=.7)
    for s in (-1, 1):
        a.box((.10, 3.02, .13), IRONL, (s * .70, 0, .14), bevel=.02, line=.7)
        a.box((.20, 3.02, .04), IRON, (s * .70, 0, .09), bevel=.01, line=0)


def dm_curve(a):
    """曲がる線路。-Y から入り、+X へ出る"""
    cx, cy = 1.5, -1.5
    for i in range(4):
        t = np.radians(180 - 11.25 - 22.5 * i)
        a.box((1.9, .28, .13), (WOODD, WOOD)[i % 2], (cx + 1.5 * np.cos(t), cy + 1.5 * np.sin(t), .02), (0, 0, np.degrees(t)), .03, line=.7)
    for r in (.80, 2.20):
        n = 12
        for i in range(n):
            t = np.radians(180 - 90 * (i + .5) / n)
            a.box((.10, r * np.pi / 2 / n + .05, .13), IRONL, (cx + r * np.cos(t), cy + r * np.sin(t), .14), (0, 0, np.degrees(t)), .015, line=.7)


def dm_trestle(a):
    """あなの上の線路を ささえる木組み"""
    a.box((2.2, .28, .26), WOOD, (0, 0, -.18), bevel=.04)
    for s in (-1, 1):
        a.box((.24, .24, 7.0), WOODD, (s * .82, 0, -3.6), (0, s * -5, 0), .04)
    for z in (-1.6, -3.4, -5.2):
        a.box((2.3, .16, .2), WOOD, (0, 0, z), bevel=.03, line=.7)
    for s in (-1, 1):
        a.box((.14, .14, 2.3), WOODD, (0, s * .08, -2.5), (0, s * 46, 0), .03, line=.6)


def dm_plank(a):
    for i in range(6):
        a.box((2.6 - .12 * (i * 7 % 3), .44, .12), (WOOD, WOODL, WOODD)[i % 3], (.04 * (i * 5 % 3 - 1), -1.25 + .5 * i, -.04), (0, 0, (i * 13 % 5 - 2) * .8), .03, line=.7)
    for s in (-1, 1):
        a.box((.16, 3.0, .2), WOODD, (s * .95, 0, -.18), bevel=.03)


def dm_frame(a):
    """坑道の支え木。幅3m"""
    for s in (-1, 1):
        a.box((.34, .36, 3.35), WOODD, (s * 1.42, 0, 1.6), (0, s * 3.2, 0), .06, seg=3)
        a.box((.20, .22, 1.15), WOOD, (s * 1.02, 0, 2.86), (0, s * 43, 0), .04)
        a.tube(.235, .05, ROPE, (s * 1.35, 0, 2.62), n=22, m=8, line=.6)
    a.box((3.55, .42, .38), WOOD, (0, 0, 3.36), (0, .8, 0), .07, seg=3)
    a.cyl(.022, .022, .32, IROND, (0, -.06, 2.90), n=8, line=.5)
    lamp(a, 0, -.06, 2.42)


def lamp(a, x, y, z):
    a.cyl(.17, .15, .07, IROND, (x, y, z), n=18, bevel=.02, line=.7)
    a.cyl(.21, .08, .15, IROND, (x, y, z + .37), n=18, bevel=.02, line=.7)
    a.tube(.07, .02, IROND, (x, y, z + .55), (90, 0, 0), n=16, m=6, line=.5)
    for i in range(4):
        t = np.radians(45 + 90 * i)
        a.cyl(.016, .016, .32, IROND, (x + .145 * np.cos(t), y + .145 * np.sin(t), z + .05), n=6, line=.4)


def dng_frame(a):
    a.cyl(.12, .12, .30, C("ffd27a"), (0, -.06, 2.48), n=16, line=0)


def dm_lantern(a):
    """かべぎわの 灯り柱"""
    a.cyl(.26, .20, .20, ST[0], (0, 0, 0), n=18, bevel=.05)
    a.box((.17, .17, 2.3), WOODD, (0, 0, 1.15), bevel=.04)
    a.box((.95, .13, .14), WOOD, (.30, 0, 2.22), bevel=.03)
    limb(a, [(.06, 0, 1.75), (.35, 0, 1.95), (.50, 0, 2.2)], .05, .05, WOOD, 6, 8, line=.7)
    a.cyl(.02, .02, .18, IROND, (.66, 0, 2.02), n=8, line=.4)
    lamp(a, .66, 0, 1.52)


def dng_lantern(a):
    a.cyl(.12, .12, .30, C("ffd27a"), (.66, 0, 1.58), n=16, line=0)


def dm_ore(a):
    boulder(a, C("6d6478"), (0, 0, .42), (1.0, .85, .72), 2)
    boulder(a, C("5c5468"), (.78, -.25, .22), (.48, .44, .36), 6)
    boulder(a, C("7a7086"), (-.72, -.38, .2), (.42, .40, .32), 8)


def dng_ore(a):
    """岩から のぞく、光る鉄の結晶"""
    for x, y, z, r, k in ((.2, -.55, .82, (38, 12, 0), .17), (-.35, -.42, .92, (26, -24, 20), .14), (.45, -.2, 1.02, (12, 26, 0), .15), (-.05, -.28, 1.12, (10, -4, 10), .19), (.78, -.52, .44, (34, 8, 0), .11)):
        a.cyl(k, k * .9, k * 2.0, C("ffc46a"), (x, y, z - k), r, n=6, line=0)
        from mathutils import Euler, Vector
        e = Euler([np.radians(v) for v in r]).to_matrix() @ Vector((0, 0, k * 2.0))
        a.cyl(k * .9, .01, k * 1.3, C("ffe6a8"), (x + e.x, y + e.y, z - k + e.z), r, n=6, line=0)


def dm_ice(a):
    hexes(a, 21, 9, .85, .6, .7, 2.3, (ICE, ICED, C("9ed6f6")), .30, 13)


def dng_ice(a):
    a.cyl(.13, .16, .9, C("dff6ff"), (.15, -.55, 0), (14, 8, 0), n=6, line=0)
    a.cyl(.16, .01, .34, WHITE, (.15 + .125, -.55 - .217, .87), (14, 8, 0), n=6, line=0)


def dm_icicle(a):
    """床から はえた つらら岩"""
    for x, y, h, r in ((0, 0, 2.2, .44), (.62, .2, 1.3, .30), (-.55, .28, 1.0, .28), (.2, -.5, .7, .22)):
        limb(a, [(x, y, -.1), (x + .04, y, h * .5), (x, y, h)], r, .03, lambda P: ICED * .75 + (WHITE - ICED * .75) * np.clip(P[:, 2:3] / 2.0, 0, 1), 14, 12)


def dm_stalag(a):
    for x, y, h, r in ((0, 0, 1.7, .52), (.66, .15, 1.0, .36), (-.58, .22, .78, .34), (.16, -.5, .5, .26)):
        limb(a, [(x, y, -.1), (x + .05, y, h * .5), (x - .02, y, h)], r, .05, lambda P: C("6d6074") * (.72 + .5 * np.clip(P[:, 2:3] / 1.7, 0, 1)), 12, 11)


def dm_barrel(a):
    for x, y, s in ((-.46, 0, 1.0), (.50, .12, .9)):
        for z, r0, r1 in ((0, .36, .44), (.48, .44, .36)):
            a.cyl(r0 * s, r1 * s, .48 * s, WOOD, (x, y, z * s), n=18, line=.8)
        for z in (.16, .80):
            a.tube(.405 * s, .035, IROND, (x, y, z * s), n=26, m=8, line=.6)
        a.cyl(.31 * s, .31 * s, .03, WOODL, (x, y, .955 * s), n=18, line=0)
    for i in range(5):
        t = i * 2.4
        a.blob(.15, (COAL, RUST, IRON)[i % 3], (-.46 + .09 * i ** .5 * np.cos(t), .09 * i ** .5 * np.sin(t), 1.0), (1, 1, .8), .3, 2, i, line=.5)


def dm_crates(a):
    for x, y, z, s, r in ((-.45, .05, 0, .92, 6), (.55, .1, 0, .80, -9), (-.3, .1, .92, .66, 22)):
        a.box((s, s, s), WOODL, (x, y, z + s / 2), (0, 0, r), .03)
        c, q = np.cos(np.radians(r)), np.sin(np.radians(r))
        for u in (-1, 1):
            for v in (-1, 1):
                X, Y = u * s * .48, v * s * .48
                a.box((.11, .11, s * 1.03), WOODD, (x + X * c - Y * q, y + X * q + Y * c, z + s / 2), (0, 0, r), .02, line=.6)
        for zz in (.08, s - .08):
            a.box((s * 1.05, s * 1.05, .10), WOOD, (x, y, z + zz), (0, 0, r), .02, line=.6)


def dm_pick(a):
    """立てかけた つるはしと、すき"""
    limb(a, [(-.35, -.3, 0), (-.18, .05, .8), (0, .35, 1.62)], .05, .05, WOOD, 6, 9)
    limb(a, [(-.58, .30, 1.34), (.0, .36, 1.68), (.56, .34, 1.30)], .035, .035, IRONL, 16, 9)
    a.box((.18, .17, .18), IROND, (0, .35, 1.56), (20, 0, 0), .03)
    limb(a, [(.62, -.2, .3), (.55, .1, .9), (.45, .36, 1.5)], .045, .045, WOODL, 6, 9)
    a.box((.36, .07, .46), IRON, (.65, -.26, .22), (-18, 6, 0), .04)
    a.blob(.20, COAL, (-.05, -.35, .10), (1.3, 1, .7), .3, 2, 3, line=.6)
    a.blob(.14, RUST, (.25, -.45, .07), (1.2, 1, .7), .3, 2, 5, line=.6)


def dm_rubble(a):
    g = np.random.default_rng(12)
    for i in range(7):
        r = g.uniform(.14, .40)
        boulder(a, (C("6d6478"), C("5c5468"), C("7f7590"))[i % 3], (g.uniform(-.9, .9), g.uniform(-.6, .6), r * .5), (r, r * .9, r * .75), 30 + i, 2, line=.8)
