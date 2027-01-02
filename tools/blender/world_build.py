"""町と草原の建物・小物を作る。python world_build.py 出力.glb [ruins|tower|home|deep|yoi]（ruins は遺跡だけ、tower は六灯の塔の中だけ、home は家の中だけ）
1つの部品＝1メッシュ（頂点の色つき）。角は必ず丸め、単純な形とはっきりした色分けにする。"""
import json
import sys
from pathlib import Path

import bpy  # isort: skip（bmesh より先に読む必要がある）
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
from glb import Writer  # noqa: E402


def C(h):
    c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255
    return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))


WALL, WALL2, BEAM, STONE, STONE_D = C("fff0cf"), C("f7d9a6"), C("8a5636"), C("c9c6d6"), C("a19db8")
RED, TEAL, PLUM, GOLD, WOOD, WOOD_D = C("e2573f"), C("35a29a"), C("7d62b8"), C("f2b638"), C("b97a45"), C("8a5636")
LEAF, LEAF2, LEAF3, TRUNK, GLASS, CREAM = C("58bf4a"), C("3fa552"), C("86d455"), C("96603c"), C("ffdf7a"), C("fbeed0")
RNG = np.random.default_rng(6)


class Asm:
    """部品を足していく入れ物"""

    def __init__(self, name):
        self.name, self.obs = name, []

    def add(self, bm, col, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, seg=2, line=1.0, angle=40):
        me = bpy.data.meshes.new("p")
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=.5, clamp_overlap=True)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.transform(Matrix.Translation(loc) @ Euler([np.radians(a) for a in rot]).to_matrix().to_4x4())
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=np.radians(angle))
        n = len(me.loops)
        vi, co, nr = np.empty(n, int), np.empty(len(me.vertices) * 3), np.empty(n * 3)
        me.loops.foreach_get("vertex_index", vi)
        me.vertices.foreach_get("co", co)
        me.corner_normals.foreach_get("vector", nr)
        P, N = co.reshape(-1, 3)[vi], nr.reshape(-1, 3)
        c = col(P.reshape(-1, 3, 3).mean(1)).repeat(3, 0) if callable(col) else np.tile(col, (n, 1))
        self.obs.append(np.c_[P, N, c, np.full(n, line)])
        bpy.data.meshes.remove(me)
        return self

    def box(self, size, col, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.04, taper=1.0, **k):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = taper if v.co.z > 0 else 1
            v.co = Vector((v.co.x * size[0] * t, v.co.y * size[1] * t, v.co.z * size[2]))
        return self.add(bm, col, loc, rot, min(bevel, min(size) * .45), **k)

    def cyl(self, r0, r1, h, col, loc=(0, 0, 0), rot=(0, 0, 0), n=12, bevel=.0, **k):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r0, radius2=max(r1, .001), depth=h)
        if bevel:
            es = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
            bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=2, affect="EDGES", profile=.5, clamp_overlap=True)
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, h / 2))      # 底を原点にしてから回す
        return self.add(bm, col, loc, rot, 0, **k)

    def poly(self, pts, depth, col, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.04, **k):
        """x-z の輪郭を y 方向へ押し出す"""
        bm = bmesh.new()
        f = bm.faces.new([bm.verts.new((x, -depth / 2, z)) for x, z in pts])
        r = bmesh.ops.extrude_face_region(bm, geom=[f])
        for v in r["geom"]:
            if isinstance(v, bmesh.types.BMVert):
                v.co.y = depth / 2
        return self.add(bm, col, loc, rot, bevel, **k)

    def blob(self, r, col, loc=(0, 0, 0), sq=(1, 1, 1), bump=.10, sub=3, seed=0, top=None, line=1.0):
        """丸い葉のかたまり"""
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        g = np.random.default_rng(seed)
        d = g.normal(size=(9, 3))
        d /= np.linalg.norm(d, axis=1)[:, None]
        for v in bm.verts:
            n = np.array(v.co)
            k = 1 + bump * np.max(np.clip(d @ n, 0, 1) ** 6) - bump * .5
            v.co = Vector(n * k * r * np.array(sq))
        c = col if top is None else (lambda P: np.where((P[:, 2:3] > loc[2] + r * sq[2] * .38), top, col))
        return self.add(bm, c, loc, angle=180, line=line)

    def tube(self, R, r, col, loc=(0, 0, 0), rot=(0, 0, 0), n=28, m=8, arc=360, **k):
        bm = bmesh.new()
        full = arc == 360
        rows = [[bm.verts.new(((R + r * np.cos(b)) * np.cos(a), (R + r * np.cos(b)) * np.sin(a), r * np.sin(b))) for b in np.linspace(0, 2 * np.pi, m, endpoint=False)]
                for a in np.linspace(0, np.radians(arc), n, endpoint=not full)]
        for i in range(n if full else n - 1):
            for j in range(m):
                a, b = rows[i], rows[(i + 1) % n]
                bm.faces.new((a[j], b[j], b[(j + 1) % m], a[(j + 1) % m]))
        return self.add(bm, col, loc, rot, angle=60, **k)

    def out(self):
        v = np.vstack(self.obs)
        u, inv = np.unique(np.round(v, 4), axis=0, return_inverse=True)
        return u[:, :3], u[:, 3:6], u[:, 6:], inv.reshape(-1, 3)


ASSETS = {}


def asset(f):
    ASSETS[f.__name__] = f
    return f


# ---------------------------------------------------------------- 家
def house(a, w, d, h, roof, rh=1.5, base=True, wall=WALL, eave=.42):
    """前は -y。ふっくらした切妻屋根（中央がたわみ、軒先がはね上がる）"""
    if base:
        a.box((w + .24, d + .24, .5), STONE, (0, 0, .22), bevel=.08)
    a.box((w, d, h), wall, (0, 0, h / 2 + .3), bevel=.07)
    a.poly([(-w / 2, 0), (w / 2, 0), (0, rh * .93)], d * .98, wall, (0, 0, h + .28), bevel=.02)
    top, half, t = h + .30, w / 2 + eave, .20
    prof = [(half, -.30), (half * .74, .10), (half * .40, rh * .55), (0, rh)]
    out_ = [(-x, z) for x, z in prof] + [(x, z) for x, z in prof[::-1][1:]]
    low = [(x, z - t) for x, z in out_[::-1]]
    a.poly(out_ + low, d + eave * 1.7, roof, (0, 0, top + .08), bevel=.05, seg=1)
    a.cyl(.11, .11, d + eave * 1.9, GOLD, (0, (d + eave * 1.9) / 2, top + rh + .10), (90, 0, 0), n=8, bevel=.03)
    for s in (1, -1):
        for y in (-d / 2 - .02, d / 2 + .02):
            a.box((.16, .12, h), BEAM, (s * (w / 2 - .06), y, h / 2 + .3), bevel=.03, line=.8)
    a.box((w, .12, .16), BEAM, (0, -d / 2 - .03, h + .22), bevel=.03, line=.8)




def door(a, x, y, col, w=.86, h=1.55):
    a.box((w + .22, .14, h + .14), BEAM, (x, y, h / 2 + .32), bevel=.04)
    a.box((w, .16, h), col, (x, y - .03, h / 2 + .30), bevel=.05)
    a.cyl(.05, .05, .08, GOLD, (x + w * .32, y - .14, h * .5 + .28), n=8, line=.6)
    a.box((w + .5, .5, .16), STONE, (x, y - .30, .12), bevel=.05)


def window(a, x, y, z, s=.66, sill=True, col=None):
    a.box((s + .18, .12, s + .18), col or BEAM, (x, y, z), bevel=.04, line=.8)
    a.box((s, .14, s), GLASS, (x, y - .02, z), bevel=.03, line=.5)
    a.box((.07, .17, s), BEAM, (x, y - .02, z), bevel=.02, line=.4)
    a.box((s, .17, .07), BEAM, (x, y - .02, z), bevel=.02, line=.4)
    if sill:
        a.box((s + .26, .26, .18), WOOD, (x, y - .12, z - s / 2 - .16), bevel=.04, line=.8)
        for k in (-1, 0, 1):
            a.blob(.13, RED if k else GOLD, (x + k * .23, y - .16, z - s / 2 - .02), sub=2, bump=0, line=.6)


@asset
def house_a(a):
    house(a, 3.6, 3.2, 1.9, TEAL)
    door(a, -.8, -1.62, C("c86a3c"))
    window(a, .85, -1.62, 1.45)
    a.cyl(.24, .24, .06, GLASS, (0, -1.62, 2.75), (90, 0, 0), n=14)
    a.box((.55, .55, 1.2), STONE, (1.1, .7, 3.5), bevel=.06)
    a.box((.70, .70, .18), STONE_D, (1.1, .7, 4.1), bevel=.05)


@asset
def house_b(a):
    house(a, 3.2, 3.6, 2.1, PLUM, 1.7, wall=WALL2)
    door(a, .65, -1.82, C("4f8f6a"))
    window(a, -.75, -1.82, 1.55)
    a.cyl(.32, .32, .7, WOOD, (-1.95, -1.2, 0), n=12, bevel=.05)
    a.tube(.325, .035, WOOD_D, (-1.95, -1.2, .2), n=14, m=6, line=.5)
    a.tube(.325, .035, WOOD_D, (-1.95, -1.2, .52), n=14, m=6, line=.5)


@asset
def inn(a):
    """宿屋: 二階建て。月と寝床の看板"""
    house(a, 5.4, 4.0, 3.9, RED, 2.0, eave=.5)
    a.box((5.55, .16, .2), BEAM, (0, -2.03, 2.25), bevel=.03, line=.8)
    door(a, 0, -2.02, C("a8643a"), 1.15, 1.7)
    for x in (-1.75, 1.75):
        window(a, x, -2.02, 1.35)
        window(a, x, -2.02, 3.25, sill=False)
    window(a, 0, -2.02, 3.25, sill=False)
    a.poly([(-1.1, 0), (1.1, 0), (.85, .55), (-.85, .55)], .95, RED, (0, -2.45, 2.12), (-14, 0, 0), .05)
    a.box((.12, 1.0, .12), BEAM, (2.25, -2.5, 2.75), bevel=.02)
    a.cyl(.52, .52, .14, CREAM, (2.18, -2.72, 2.10), (90, 0, 90), n=20, bevel=.03)
    for s in (1, -1):                                              # 三日月
        th = np.linspace(-2.2, 2.2, 14)
        pts = [(.34 * np.cos(t + np.pi), .34 * np.sin(t + np.pi)) for t in th] + [(.24 * np.cos(t + np.pi) + .15, .27 * np.sin(t + np.pi)) for t in th[::-1][1:-1]]
        a.poly(pts, .05, GOLD, (2.25 + s * .09, -2.72, 2.10), (0, 0, 90), .0, line=.5)


@asset
def shop(a):
    """道具屋: 縞の日よけと品物台"""
    house(a, 4.6, 3.6, 2.2, C("4b7fc4"), 1.7)
    door(a, 1.35, -1.82, C("a8643a"))
    window(a, -.7, -1.82, 1.6, .9, sill=False)
    for i in range(8):
        x = -1.75 + i * .42
        a.box((.42, 1.35, .07), RED if i % 2 else CREAM, (x + .02, -2.35, 2.28), (24, 0, 0), .02, line=.6)
    for x in (-1.9, 1.35 - .15 - 1.0 + .4):
        a.box((.10, .10, 1.9), WOOD_D, (x, -2.92, .95), bevel=.02)
    a.box((3.1, .8, .16), WOOD, (-.45, -2.55, .86), bevel=.04)
    a.box((2.9, .6, .8), WOOD_D, (-.45, -2.55, .42), bevel=.04)
    for i, c in enumerate((RED, C("58bf4a"), GOLD, C("5aa7e0"), PLUM)):  # びん
        x = -1.65 + i * .56
        a.cyl(.13, .13, .22, c, (x, -2.60, .94), n=10, bevel=.05, line=.7)
        a.cyl(.055, .055, .10, CREAM, (x, -2.60, 1.16), n=8, line=.5)


@asset
def hall(a):
    """長老の家: 丸い屋根と六つ玉の輪"""
    a.cyl(2.7, 2.7, .5, STONE, (0, 0, 0), n=24, bevel=.08)
    a.cyl(2.35, 2.30, 2.4, WALL, (0, 0, .4), n=24, bevel=.05)
    for i in range(8):
        t = np.radians(22.5 + 45 * i)
        a.box((.18, .18, 2.4), BEAM, (2.34 * np.sin(t), -2.34 * np.cos(t), 1.6), (0, 0, np.degrees(t)), .03, line=.8)
    bm = bmesh.new()
    prof = [(3.05, -.18), (3.02, .02), (2.6, .55), (1.9, 1.35), (1.05, 2.0), (.35, 2.35), (.02, 2.42)]
    rows = [[bm.verts.new((r * np.cos(t), r * np.sin(t), z)) for t in np.linspace(0, 2 * np.pi, 24, endpoint=False)] for r, z in prof]
    for p, q in zip(rows, rows[1:]):
        for j in range(24):
            bm.faces.new((p[j], p[(j + 1) % 24], q[(j + 1) % 24], q[j]))
    bm.faces.new(rows[0][::-1])
    a.add(bm, lambda P: np.where((((np.degrees(np.arctan2(P[:, 1], P[:, 0])) + 360) // 30) % 2 == 0)[:, None], PLUM, C("6a50a4")), (0, 0, 2.85), angle=60)
    a.cyl(.16, .10, .5, GOLD, (0, 0, 5.15), n=10, bevel=.03)
    ring6(a, (0, 0, 6.1), .55, .06, .13)
    door(a, 0, -2.36, C("4f8f6a"), 1.1, 1.7)
    window(a, -1.35, -1.98, 1.6, .5, sill=False)
    window(a, 1.35, -1.98, 1.6, .5, sill=False)


def ring6(a, c, R, r, b, cols=(RED, CREAM), only=None):
    a.tube(R, r, GOLD, c, (90, 0, 0), n=30, line=.8)
    for i in range(6):
        t = np.radians(30 + 60 * i)
        if only is None or i in only:
            a.blob(b, cols[i % 2], (c[0] + R * np.cos(t), c[1], c[2] + R * np.sin(t)), sub=2, bump=0, line=.8)


@asset
def wheel(a):
    """広場の六つ輪。玉が三つ欠けている（クエストで戻す）"""
    a.cyl(1.75, 1.75, .30, STONE, (0, 0, 0), n=28, bevel=.07)
    a.cyl(1.25, 1.20, .32, STONE_D, (0, 0, .28), n=24, bevel=.06)
    for s in (1, -1):
        a.box((.34, .5, 1.5), STONE, (s * .55, 0, 1.2), (0, s * 16, 0), .07, taper=.8)
    a.tube(1.12, .13, GOLD, (0, 0, 2.72), (90, 0, 0), n=36, m=10)
    a.tube(.34, .08, GOLD, (0, 0, 2.72), (90, 0, 0), n=20, m=8)
    for i in range(6):
        t = np.radians(30 + 60 * i)
        a.box((.62, .10, .10), GOLD, (.72 * np.cos(t), 0, 2.72 + .72 * np.sin(t)), (0, -np.degrees(t), 0), .02, line=.7)
        a.tube(.24, .05, GOLD, (1.12 * np.cos(t), 0, 2.72 + 1.12 * np.sin(t)), (90, 0, 0), n=14, m=6, line=.6)
    for i in (0, 2, 4):
        t = np.radians(30 + 60 * i)
        a.blob(.24, CREAM, (1.12 * np.cos(t), 0, 2.72 + 1.12 * np.sin(t)), sub=2, bump=0, line=.8)


@asset
def orb(a):
    a.blob(.24, RED, (0, 0, 0), sub=3, bump=0)
    a.tube(.245, .035, GOLD, (0, 0, 0), (90, 0, 0), n=20, m=6, line=.6)


# ---------------------------------------------------------------- 目印・囲い
@asset
def tower(a):
    """草原の先に見える六灯の塔。中に入れる。大きく見せるので、面をこまかく"""
    g = np.random.default_rng(18)
    a.cyl(3.6, 3.5, .5, STONE_D, (0, 0, 0), n=56, bevel=.10)
    a.cyl(3.25, 3.15, .3, STONE, (0, 0, .48), n=56, bevel=.07)
    for k in range(13):                                     # 石積みの胴。上へ細くなる
        z0, z1 = .76 + .6 * k, .76 + .6 * (k + 1)
        r0, r1 = 2.62 - .056 * k, 2.62 - .056 * (k + 1)
        n = 14
        for i in range(n):
            t = 2 * np.pi * (i + .5 * (k % 2)) / n
            c = [STONE, C("d2cfe0"), C("bfbbd0"), STONE][g.integers(4)]
            a.box((2 * r1 * np.tan(np.pi / n) - .015, .5, z1 - z0 - .02), c, ((r0 - .22) * np.sin(t), -(r0 - .22) * np.cos(t), (z0 + z1) / 2), (0, 0, np.degrees(t)), .045, seg=1, line=.35)
    for z, r in ((3.16, 2.52), (5.56, 2.29)):
        a.tube(r, .15, C("e6d3b0"), (0, 0, z), n=56, m=10)
    a.cyl(2.25, 2.78, .42, STONE_D, (0, 0, 8.4), n=48, bevel=.05)
    a.cyl(2.78, 2.78, .24, C("e6d3b0"), (0, 0, 8.82), n=48, bevel=.07)
    for i in range(6):
        t = np.radians(60 * i)
        x, y = np.sin(t), -np.cos(t)
        a.cyl(.19, .16, 1.5, CREAM, (2.1 * x, 2.1 * y, 9.0), n=20, bevel=.03)
        a.cyl(.10, .24, .18, GOLD, (2.62 * x, 2.62 * y, 9.04), n=18, bevel=.03)
        a.blob(.30, GLASS, (2.62 * x, 2.62 * y, 9.45), (1, 1, 1.15), sub=3, bump=0, line=.7)
    for i in range(7):                                      # そりのある屋根
        r0, r1 = (3.15 * (1 - i / 7) ** 1.25 + .06, 3.15 * (1 - (i + 1) / 7) ** 1.25 + .06)
        a.cyl(r0, r1, .46, TEAL if i % 2 == 0 else C("2c8c86"), (0, 0, 10.45 + .44 * i), n=48, line=.6)
    a.tube(3.13, .12, GOLD, (0, 0, 10.47), n=60, m=10)
    a.tube(.78, .12, GOLD, (0, 0, 14.3), (90, 0, 0), n=40, m=10)
    a.blob(.24, GOLD, (0, 0, 13.45), sub=3, bump=0)
    for i, z in enumerate((2.35, 4.25, 4.9, 6.35, 7.3)):    # 細窓。ぐるりとのぼっていく
        t = np.radians((62, 0, 118, 30, -48)[i])
        r = 2.62 - .093 * (z - .76)
        pts = [(-.24, -.42), (.24, -.42)] + [(.24 * np.cos(b), .24 + .24 * np.sin(b)) for b in np.linspace(0, np.pi, 10)]
        P = lambda d: ((r + d) * np.sin(t), -(r + d) * np.cos(t), z)
        a.poly([(u * 1.45, v * 1.28) for u, v in pts], .16, C("e6d3b0"), P(0), (0, 0, np.degrees(t)), .03, line=.7)
        a.poly(pts, .16, GLASS, P(.04), (0, 0, np.degrees(t)), .02, line=.4)
    # 南の大階段。地面の下から戸口まで、ひとつづき（高さは src/land.js の towerStep と同じ）
    a.box((2.7, 1.0, .50), STONE_D, (0, -3.10, .51), bevel=.05)
    for i in range(14):
        y, top = -3.30 - .245 * (i + .5), .77 - .135 * i
        a.box((2.5, .262, 2.3), [STONE, C("d2cfe0")][i % 2], (0, y, top - 1.15), bevel=.03, line=.8)
        a.box((1.16, .20, .02), RED, (0, y - .012, top + .006), bevel=.006, line=.3)                         # まんなかの赤い敷物
        a.box((1.16, .02, .135), C("b8322c"), (0, y - .134, top - .066), bevel=.004, line=.2)
    a.box((1.16, .62, .02), RED, (0, -3.02, .776), bevel=.006, line=.3)
    for s in (-1, 1):                                       # 両わきの石の手すりと、灯り
        for i in range(7):
            y, top = -3.30 - .49 * (i + .5), .77 - .27 * i
            a.box((.24, .50, 2.6), STONE_D, (s * 1.36, y, top + .16 - 1.3), bevel=.04, line=.8)
            a.box((.32, .52, .09), C("e6d3b0"), (s * 1.36, y, top + .19), (28.9, 0, 0), bevel=.03, line=.7)
        for y, z in ((-3.36, .72), (-6.60, -1.05)):
            a.box((.44, .44, 2.2), STONE, (s * 1.36, y, z - .55), bevel=.05)
            a.box((.54, .54, .12), GOLD, (s * 1.36, y, z + .60), bevel=.04)
            a.blob(.21, GLASS, (s * 1.36, y, z + .88), (1, 1, 1.2), sub=3, bump=0, line=.7)
    for s in (-1, 1):
        a.cyl(.20, .17, 1.75, CREAM, (s * .84, -3.02, .76), n=22, bevel=.04)
        a.cyl(.17, .26, .16, C("e6d3b0"), (s * .84, -3.02, 2.48), n=22, bevel=.03)
        a.blob(.17, GLASS, (s * 1.24, -3.0, 1.75), sub=3, bump=0, line=.6)
    a.poly([(-1.25, 0), (1.25, 0), (.72, .42), (0, .72), (-.72, .42)], 1.15, TEAL, (0, -2.75, 2.64), bevel=.05)
    pts = [(-.60, 0), (.60, 0)] + [(.60 * np.cos(b), 1.15 + .56 * np.sin(b)) for b in np.linspace(0, np.pi, 14)]
    a.poly([(u * 1.18, v * 1.09) for u, v in pts], .6, C("e6d3b0"), (0, -2.5, .76), bevel=.04)
    a.poly(pts, .6, C("ffcf6a"), (0, -2.54, .77), bevel=.01, line=.4)                                        # 中から もれる灯り
    a.poly([(u * .62, v * .80) for u, v in pts], .6, C("fff0b4"), (0, -2.55, .77), bevel=.01, line=0)
    arch = [(-.70, -2.90, .77), (-.70, -2.90, 1.9)] + [(.70 * np.cos(b), -2.90, 1.92 + .66 * np.sin(b)) for b in np.linspace(np.pi, 0, 13)] + [(.70, -2.90, 1.9), (.70, -2.90, .77)]
    for (x0, y0, z0), (x1, y1, z1) in zip(arch[:-1], arch[1:]):
        L = np.hypot(x1 - x0, z1 - z0)
        a.box((.17, .26, L + .05), C("e6d3b0"), ((x0 + x1) / 2, y0, (z0 + z1) / 2), (0, np.degrees(np.arctan2(x1 - x0, z1 - z0)), 0), bevel=.03, line=.5)
    ruins.ivy(a, g, [(-1.9, -1.75, 5.3), (-2.02, -1.72, 4.2), (-1.92, -1.8, 3.0), (-2.05, -1.78, 1.8)], 13, .17)
    ruins.ivy(a, g, [(1.95, -1.2, 7.4), (2.02, -1.2, 6.4), (2.1, -1.15, 5.2)], 9, .15)


DOOR = [(0, 0), (.60, 0)] + [(.60 * np.cos(b), 1.15 + .56 * np.sin(b)) for b in np.linspace(0, np.pi / 2, 8)]


def leaf_door(a, s, at, turn):
    """とびらの片側。s: 右 1・左 -1"""
    c, r = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    P = lambda x, y, z: (at[0] + x * c - y * r, at[1] + x * r + y * c, at[2] + z)
    pts = [(s * (u - .60), v) for u, v in DOOR]
    a.poly(pts if s > 0 else pts[::-1], .10, BEAM, P(0, 0, 0), (0, 0, turn), bevel=.02)
    for z in (.32, .98):
        a.box((.50, .15, .10), GOLD, P(-s * .29, 0, z), (0, 0, turn), .02, line=.5)
    a.blob(.065, GOLD, P(-s * .48, -.09, .72), sub=2, bump=0, line=.5)


@asset
def tower_shut(a):
    """塔の戸口: とじたとびら"""
    for s in (-1, 1):
        leaf_door(a, s, (s * .605, -2.90, .77), 0)


@asset
def tower_open(a):
    """塔の戸口: 外へひらいたとびら"""
    for s in (-1, 1):
        leaf_door(a, s, (s * .62, -2.98, .77), s * 104)


@asset
def gate(a):
    """町の門"""
    for s in (1, -1):
        a.box((1.0, 1.0, 3.0), STONE, (s * 2.4, 0, 1.5), bevel=.09)
        a.box((1.25, 1.25, .3), STONE_D, (s * 2.4, 0, 3.05), bevel=.07)
        a.cyl(.78, .05, .95, RED, (s * 2.4, 0, 3.2), n=10)
    a.box((4.4, .42, .42), WOOD_D, (0, 0, 3.35), bevel=.06)
    a.box((2.2, .16, .85), WOOD, (0, -.14, 2.85), bevel=.05)
    ring6(a, (0, -.26, 2.85), .26, .035, .06)


@asset
def wall(a):
    """石垣 4m分"""
    a.box((4.0, .62, 1.05), STONE, (0, 0, .5), bevel=.07)
    a.box((4.06, .80, .22), STONE_D, (0, 0, 1.08), bevel=.06)
    for x, z, w in ((-1.3, .7, .6), (.2, .35, .7), (1.25, .75, .5), (-.55, .3, .45), (1.5, .28, .4)):
        a.box((w, .68, .22), STONE_D, (x, 0, z), bevel=.04, line=.5)


@asset
def fence(a):
    """木の柵 2.4m分"""
    for x in (-1.2, 0, 1.2):
        a.cyl(.10, .085, .95, WOOD_D, (x, 0, 0), n=8, bevel=.02)
    for z in (.42, .74):
        a.box((2.5, .09, .13), WOOD, (0, 0, z), (0, .8, 0), .03)


@asset
def well(a):
    a.cyl(.85, .80, .75, STONE, (0, 0, 0), n=16, bevel=.06)
    a.cyl(.62, .62, .06, C("3f8fc8"), (0, 0, .72), n=16, line=.4)
    for s in (1, -1):
        a.box((.13, .13, 1.7), WOOD_D, (s * .72, 0, 1.4), bevel=.03)
    a.poly([(-1.15, 0), (0, .7), (1.15, 0), (1.15, -.13), (0, .55), (-1.15, -.13)], 1.35, TEAL, (0, 0, 2.15), bevel=.04)
    a.box((1.4, .10, .10), WOOD, (0, 0, 1.85), bevel=.02)
    a.cyl(.17, .20, .28, WOOD, (0, 0, 1.2), n=10)


@asset
def lantern(a):
    a.cyl(.075, .06, 1.75, WOOD_D, (0, 0, 0), n=8)
    a.box((.55, .08, .08), WOOD_D, (.18, 0, 1.72), bevel=.02)
    a.cyl(.15, .15, .34, GLASS, (.38, 0, 1.26), n=10, bevel=.05)
    a.cyl(.18, .10, .09, RED, (.38, 0, 1.60), n=10)
    a.cyl(.17, .17, .05, RED, (.38, 0, 1.22), n=10)


@asset
def sign(a):
    a.cyl(.08, .07, 1.35, WOOD_D, (0, 0, 0), n=8)
    a.poly([(-.55, -.17), (.42, -.17), (.64, 0), (.42, .17), (-.55, .17)], .10, WOOD, (.05, -.09, 1.12), bevel=.03)
    a.box((.55, .03, .06), CREAM, (-.02, -.16, 1.13), bevel=.01, line=.3)


@asset
def barrel(a):
    a.cyl(.30, .30, .72, WOOD, (0, 0, 0), n=12, bevel=.05)
    for z in (.17, .55):
        a.tube(.305, .035, WOOD_D, (0, 0, z), n=14, m=6, line=.5)


@asset
def bridge(a):
    """小川にかかる太鼓橋。x 方向 3m 幅、y 方向 6m"""
    for i in range(12):
        y = -2.9 + i * .527
        z = .12 + .42 * np.cos(y / 3.1 * np.pi / 2)
        a.box((2.9, .50, .14), WOOD if i % 2 else C("c98a52"), (0, y, z), (-np.degrees(np.arctan(.42 * np.pi / 6.2 * np.sin(y / 3.1 * np.pi / 2))) * 1, 0, 0), .03, line=.7)
    for s in (1, -1):
        for y in (-2.8, -1.4, 0, 1.4, 2.8):
            z = .12 + .42 * np.cos(y / 3.1 * np.pi / 2)
            a.box((.16, .16, .95), RED, (s * 1.45, y, z + .40), bevel=.03)
        for y in (-2.1, -.7, .7, 2.1):
            z0, z1 = [.12 + .42 * np.cos(q / 3.1 * np.pi / 2) for q in (y - .7, y + .7)]
            a.box((.11, 1.46, .11), RED, (s * 1.45, y, (z0 + z1) / 2 + .72), (np.degrees(np.arctan((z1 - z0) / 1.4)), 0, 0), .02)


@asset
def windmill(a):
    a.cyl(1.75, 1.25, 4.2, WALL, (0, 0, 0), n=16, bevel=.06)
    a.cyl(1.9, 1.85, .5, STONE, (0, 0, 0), n=16, bevel=.06)
    a.cyl(1.55, .1, 1.6, RED, (0, 0, 4.15), n=16)
    door(a, 0, -1.68, C("4f8f6a"), .9, 1.5)
    a.box((.6, .3, .6), GLASS, (0, -1.38, 3.0), bevel=.05)


@asset
def sails(a):
    """風車の羽根（回す部分）"""
    a.cyl(.24, .24, .5, WOOD_D, (0, 0, -.25), (0, 0, 0), n=10)
    a.obs[-1][:, [1, 2, 4, 5]] = a.obs[-1][:, [2, 1, 5, 4]]
    a.obs[-1] = a.obs[-1].reshape(-1, 3, 10)[:, ::-1].reshape(-1, 10)
    for i in range(4):
        t = np.radians(90 * i + 20)
        d = np.array([np.cos(t), np.sin(t)])
        a.box((2.7, .10, .12), WOOD_D, (d[0] * 1.35, -.12, d[1] * 1.35), (0, -np.degrees(t), 0), .02)
        n = np.array([-d[1], d[0]])
        c = d * 1.65 + n * .32
        a.box((1.9, .06, .62), CREAM, (c[0], -.12, c[1]), (0, -np.degrees(t), 0), .02)


# ---------------------------------------------------------------- 草木
@asset
def tree(a):
    a.cyl(.24, .15, 1.3, TRUNK, (0, 0, 0), n=10)
    a.blob(1.10, LEAF, (0, 0, 2.05), (1, 1, .92), .12, 3, 1, LEAF3)
    a.blob(.62, LEAF, (.72, -.25, 1.55), (1, 1, .9), .1, 2, 2)
    a.blob(.55, LEAF, (-.70, -.15, 1.62), (1, 1, .9), .1, 2, 3)


@asset
def tree2(a):
    a.cyl(.26, .17, 1.1, TRUNK, (0, 0, 0), n=10)
    for z, r, k in ((1.65, 1.10, 4), (2.55, .82, 5), (3.25, .52, 6)):
        a.blob(r, LEAF2, (0, 0, z), (1, 1, .78), .10, 2 if r < .6 else 3, k, LEAF)


@asset
def bush(a):
    a.blob(.52, LEAF2, (0, 0, .32), (1, 1, .8), .12, 2, 7, LEAF)
    a.blob(.36, LEAF2, (.46, -.08, .24), (1, 1, .8), .12, 2, 8, LEAF)


@asset
def rock(a):
    a.blob(.55, STONE, (0, 0, .25), (1.1, .9, .75), .35, 2, 9, C("e2e0ec"))
    a.blob(.28, STONE_D, (.55, -.2, .12), (1.1, .9, .75), .3, 2, 10)


def petal(a, col, x, y, h, r):
    a.cyl(.016, .016, h, LEAF2, (x, y, 0), n=4, line=0)
    for i in range(5):
        t = 2 * np.pi * i / 5
        a.blob(r * .62, col, (x + r * .72 * np.cos(t), y + r * .72 * np.sin(t), h), (1, 1, .45), 0, 1, line=.5)
    a.blob(r * .5, GOLD, (x, y, h + r * .16), (1, 1, .6), 0, 1, line=.3)


@asset
def flower_r(a):
    petal(a, C("f0705f"), 0, 0, .26, .10)
    petal(a, C("f0705f"), .24, .14, .20, .085)


@asset
def flower_w(a):
    petal(a, C("fffaf0"), 0, 0, .24, .10)
    petal(a, C("c9a4f0"), .22, -.12, .19, .085)


@asset
def grass(a):
    for i, (x, y, t, h) in enumerate(((0, 0, 0, .30), (.09, .03, 24, .24), (-.09, .02, -26, .25), (.03, -.07, 12, .20))):
        bm = bmesh.new()
        v = [bm.verts.new(p) for p in ((-.035, 0, 0), (.035, 0, 0), (0, .012, h))]
        bm.faces.new(v)
        w = [bm.verts.new(p) for p in ((-.035, .001, 0), (.035, .001, 0), (0, .013, h))]
        bm.faces.new(w[::-1])
        a.add(bm, LEAF3 if i % 2 else LEAF, (x, y, 0), (0, t, 0), line=0)


# 遠くの木。近くへ来ると上の細かい木に入れかわる
@asset
def tree_mid(a):
    a.cyl(.22, .15, 1.3, TRUNK, (0, 0, 0), n=6)
    a.blob(1.13, LEAF, (0, 0, 2.05), (1, 1, .92), .12, 2, 1, LEAF3)
    a.blob(.62, LEAF, (.72, -.25, 1.55), (1, 1, .9), .1, 1, 2)
    a.blob(.55, LEAF, (-.70, -.15, 1.62), (1, 1, .9), .1, 1, 3)


@asset
def tree2_mid(a):
    a.cyl(.24, .17, 1.1, TRUNK, (0, 0, 0), n=6)
    for z, r, k in ((1.65, 1.12, 4), (2.55, .84, 5), (3.25, .53, 6)):
        a.blob(r, LEAF2, (0, 0, z), (1, 1, .78), .10, 1 if r < .6 else 2, k, LEAF)


@asset
def tree_far(a):
    a.cyl(.2, .16, 1.3, TRUNK, (0, 0, 0), n=4)
    a.blob(1.24, LEAF, (0, 0, 1.98), (1.12, 1.05, .92), .08, 1, 1, LEAF3)


@asset
def tree2_far(a):
    a.cyl(.2, .17, 1.0, TRUNK, (0, 0, 0), n=4)
    a.blob(1.16, LEAF2, (0, 0, 1.7), (1, 1, .8), .08, 1, 4)
    a.blob(.80, LEAF2, (0, 0, 2.85), (1, 1, .95), .08, 1, 5, LEAF)


# ---------------------------------------------------------------- 遠くから目ざす目印
def limb(a, pts, r0, r1, col, n=12, m=10, line=1.0):
    """なめらかに曲がって細くなる枝や根"""
    pts = np.array(pts, float)
    t = np.linspace(0, 1, len(pts))
    u = np.linspace(0, 1, n)
    c = np.stack([np.polyval(np.polyfit(t, pts[:, i], len(pts) - 1), u) for i in range(3)], 1)
    d = np.gradient(c, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    ref = np.array([.31, .95, .05])
    bm = bmesh.new()
    rows = []
    for i in range(n):
        x = np.cross(d[i], ref)
        x /= np.linalg.norm(x)
        y = np.cross(d[i], x)
        r = r0 + (r1 - r0) * u[i]
        rows.append([bm.verts.new(c[i] + r * (np.cos(b) * x + np.sin(b) * y)) for b in np.linspace(0, 2 * np.pi, m, endpoint=False)])
    for i in range(n - 1):
        for j in range(m):
            bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % m], rows[i][(j + 1) % m]))
    bm.faces.new(rows[-1])
    bm.faces.new(rows[0][::-1])
    return a.add(bm, col, angle=80, line=line)


@asset
def bigtree(a):
    """千年樹。高さ約20m。根もとにしめ縄ふうの輪と灯り"""
    limb(a, [(0, 0, -.6), (.25, .1, 4), (-.2, 0, 8.5), (.1, .1, 13)], 1.75, .8, TRUNK, 14, 16)
    for i in range(7):
        t = 2 * np.pi * i / 7 + .2
        c, s = np.cos(t), np.sin(t)
        limb(a, [(.9 * c, .9 * s, 2.0), (1.8 * c, 1.8 * s, .8), (3.3 * c, 3.3 * s, -.35)], .72, .22, TRUNK, 8, 8)
    for i, (z, l, u) in enumerate(((7.2, 5.2, 3.2), (8.0, 5.0, 3.6), (8.8, 4.8, 3.4), (7.7, 5.0, 3.0), (9.4, 4.0, 3.8))):
        t = 2 * np.pi * i / 5
        c, s = np.cos(t), np.sin(t)
        limb(a, [(.4 * c, .4 * s, z - 1), (l * .5 * c, l * .5 * s, z + u * .35), (l * c, l * s, z + u)], .62, .28, TRUNK, 9, 8)
        a.blob(3.5, LEAF2, (l * 1.02 * c, l * 1.02 * s, z + u + .7), (1.05, 1.05, .74), .16, 3, 20 + i, LEAF)
    a.blob(4.7, LEAF, (0, 0, 15.2), (1.1, 1.1, .78), .16, 4, 31, LEAF3)
    a.blob(3.0, LEAF, (2.6, -2.6, 12.9), (1.1, 1.1, .7), .14, 3, 32, LEAF3)
    a.blob(3.0, LEAF, (-2.9, 1.9, 12.7), (1.1, 1.1, .7), .14, 3, 33, LEAF3)
    a.tube(1.62, .20, CREAM, (.08, .05, 2.75), n=28, m=8)
    a.tube(1.62, .10, RED, (.08, .05, 3.02), n=28, m=6, line=.6)
    for i in range(6):
        t = np.radians(60 * i)
        a.blob(.24, GLASS if i % 2 else RED, (.08 + 1.85 * np.sin(t), .05 - 1.85 * np.cos(t), 2.35), sub=2, bump=0, line=.7)
    for x, y, z, k in ((3.6, -3.2, 9.4, 0), (-4.2, -1.6, 9.1, 1), (.4, -4.9, 10.2, 0), (4.6, 2.2, 9.6, 1), (-2.4, 4.2, 9.2, 0)):
        a.cyl(.035, .035, 1.5, WOOD_D, (x, y, z), n=5, line=.3)
        a.blob(.42, RED if k else GLASS, (x, y, z), (1, 1, 1.15), sub=2, bump=0, line=.8)


@asset
def ringstone(a):
    """見晴らしの丘の石の輪。くぐれる"""
    a.cyl(5.2, 5.0, .35, STONE_D, (0, 0, -.12), n=36, bevel=.08)
    a.cyl(4.2, 4.1, .16, STONE, (0, 0, .2), n=36, bevel=.05)
    bm_n = 12
    for i in range(bm_n):
        t = 2 * np.pi * (i + .5) / bm_n - np.pi / 2
        a.box((1.72, 1.15, 1.25), STONE if i % 2 else C("d9d6e4"), (3.1 * np.cos(t), 0, 3.45 + 3.1 * np.sin(t)), (0, -np.degrees(t) - 90, 0), .16, seg=3)
    a.tube(3.86, .13, GOLD, (0, 0, 3.45), (90, 0, 0), n=44, m=8)
    for i in range(6):
        t = np.radians(60 * i + 30)
        a.blob(.36, RED if i % 2 else CREAM, (3.92 * np.cos(t), 0, 3.45 + 3.92 * np.sin(t)), sub=3, bump=0, line=.8)
    for s in (1, -1):
        a.box((1.5, 1.7, 1.1), STONE_D, (s * 2.35, 0, .6), bevel=.18, seg=3)
        a.box((1.3, .8, .62), STONE, (s * 4.0, -2.0, .4), (0, 0, s * 24), bevel=.16, seg=3)


@asset
def lighthouse(a):
    """みさきの灯台。高さ約14m"""
    a.cyl(3.0, 2.9, .7, STONE_D, (0, 0, -.2), n=28, bevel=.1)
    zs, rs = np.linspace(.4, 9.6, 6), np.linspace(2.05, 1.38, 6)
    for i in range(5):
        a.cyl(rs[i], rs[i + 1], zs[i + 1] - zs[i], CREAM if i % 2 == 0 else TEAL, (0, 0, zs[i]), n=28)
    a.cyl(2.05, 2.05, .32, WOOD, (0, 0, 9.55), n=28, bevel=.07)
    a.tube(1.95, .06, WOOD_D, (0, 0, 10.45), n=28, m=6, line=.6)
    for i in range(10):
        t = 2 * np.pi * i / 10
        a.cyl(.05, .05, .65, WOOD_D, (1.95 * np.cos(t), 1.95 * np.sin(t), 9.82), n=6, line=.5)
    a.cyl(1.05, 1.05, 1.7, GLASS, (0, 0, 9.85), n=20)
    for i in range(6):
        t = 2 * np.pi * i / 6
        a.box((.12, .12, 1.7), WOOD_D, (1.07 * np.cos(t), 1.07 * np.sin(t), 10.7), (0, 0, np.degrees(t)), .03, line=.5)
    a.cyl(1.65, .08, 1.7, RED, (0, 0, 11.5), n=28)
    a.blob(.26, GOLD, (0, 0, 13.25), sub=2, bump=0)
    door(a, 0, -2.02, C("4b7fc4"), 1.0, 1.7)
    for z, r in ((4.2, 1.80), (7.2, 1.58)):
        a.box((.66, .3, .9), GLASS, (0, -r, z), bevel=.07)


@asset
def boulder(a):
    """立ち岩"""
    a.blob(1.0, STONE, (0, 0, 1.5), (1.1, .95, 2.1), .30, 4, 41, C("e2e0ec"))
    a.blob(.75, STONE_D, (1.0, -.35, .7), (1.1, 1, 1.5), .28, 3, 42, STONE)
    a.blob(.6, STONE, (-.95, -.3, .5), (1.1, 1, 1.2), .28, 3, 43, C("e2e0ec"))


@asset
def pier(a):
    """桟橋。y 方向 9m。上の面が z=0"""
    for i in range(18):
        a.box((2.35, .46, .12), WOOD if i % 2 else C("c98a52"), (0, -4.25 + i * .5, -.06), bevel=.03, line=.6)
    for s in (1, -1):
        a.box((.14, 9.0, .16), WOOD_D, (s * 1.0, 0, -.19), bevel=.03, line=.7)
        for y in (-4.3, -1.45, 1.45, 4.3):
            a.cyl(.13, .11, 2.9, WOOD_D, (s * 1.12, y, -2.1), n=12, bevel=.03)
            a.cyl(.15, .15, .10, CREAM, (s * 1.12, y, .56), n=12, bevel=.03, line=.6)


@asset
def boat(a):
    """渡し舟。船体は断面をなめらかにつないだ形、帆は五つの色。へさきが +y"""
    ys = np.linspace(-1.9, 2.25, 30)
    def hull(inner, col, col2, line):
        bm = bmesh.new()
        rows = []
        for y in ys:
            u = (y + 1.9) / 4.15
            w = .86 * np.sqrt(max(0, 1 - (2 * u - .86) ** 2 / 1.32)) * (1 - .22 * u ** 4) - inner
            top = .62 + .52 * max(0, u - .45) ** 2 * 3.0 + .30 * max(0, .25 - u) * 2 - inner * .15
            bot = .0 + .62 * max(0, u - .62) ** 2 * 5 + .20 * max(0, .18 - u) * 4 + inner * 1.2
            bot = min(bot, top - .03)
            rows.append([bm.verts.new((max(w, .012) * np.sin(b) * (1.0 if abs(b) > .9 else .96), y, bot + (top - bot) * (1 - np.cos(b)) ** .9)) for b in np.linspace(-np.pi / 2, np.pi / 2, 19)])
        for p, q in zip(rows, rows[1:]):
            for i in range(18):
                bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]) if inner else (p[i + 1], p[i], q[i], q[i + 1]))
        for r in (rows[0], rows[-1]):
            bm.faces.new(r)
        a.add(bm, lambda P: np.where(P[:, 2:3] > .46 + .30 * np.maximum(0, P[:, 1:2] - .2) ** 2, col2, col), angle=70, line=line)
    hull(0, C("b9683a"), RED, 1.0)
    hull(.07, C("d9a066"), C("d9a066"), .5)
    for y in (-.95, .05, .95):
        a.box((1.36 if y < .9 else 1.12, .26, .07), WOOD, (0, y, .50), bevel=.03, line=.6)
    a.cyl(.075, .055, 3.3, WOOD_D, (0, .42, .10), n=14, bevel=.02)
    a.cyl(.05, .05, 2.2, WOOD_D, (-1.1, .42, 3.12), (0, 90, 0), n=12, bevel=.015)
    a.cyl(.05, .05, 2.0, WOOD_D, (-1.0, .42, 1.18), (0, 90, 0), n=12, bevel=.015)
    cols = [C("e8432f"), C("ffc22a"), C("fbf6ea"), C("6a4cc0"), C("3c8fe6")]
    for i, c in enumerate(cols):                                                  # ふくらんだ帆
        bm = bmesh.new()
        g = [[bm.verts.new((-1.0 + (i + u) * .40, .47 + .42 * np.sin(np.pi * v) * (1 - .45 * abs((i + u) / 2.5 - 1) ** 2), 1.20 + v * 1.92)) for u in np.linspace(0, 1, 6)] for v in np.linspace(0, 1, 16)]
        k = [[bm.verts.new((q.co.x, q.co.y + .025, q.co.z)) for q in r] for r in g]
        for m, flip in ((g, 0), (k, 1)):
            for r, q in zip(m, m[1:]):
                for j in range(5):
                    f = (r[j], r[j + 1], q[j + 1], q[j])
                    bm.faces.new(f[::-1] if flip else f)
        for x, y in zip([g[v][0] for v in range(16)] + g[15][1:] + [g[v][5] for v in range(14, -1, -1)] + g[0][4:0:-1], [g[v][0] for v in range(1, 16)] + g[15][1:] + [g[v][5] for v in range(14, -1, -1)] + g[0][4::-1]):      # ふちを とじて、どちらから見ても 色が見えるように
            m = {q: w for r, s in zip(g, k) for q, w in zip(r, s)}
            bm.faces.new((x, y, m[y], m[x]))
        a.add(bm, c, angle=80, line=.8)
    a.cyl(.14, .14, .30, GLASS, (0, 2.02, 1.36), n=14, bevel=.05)                   # へさきの灯り
    a.cyl(.17, .08, .09, RED, (0, 2.02, 1.66), n=14)
    a.cyl(.035, .035, .55, WOOD_D, (0, 2.02, .86), n=10)
    for s in (1, -1):
        a.tube(.17, .06, CREAM, (s * .84, -.55, .42), (0, 90, 0), n=20, m=8, line=.6)


import ruins  # noqa: E402

ruins.setup(globals())
import tower as inside  # noqa: E402

inside.setup(globals())
import village  # noqa: E402

village.setup(globals())
import home  # noqa: E402

home.setup(globals())
import deep  # noqa: E402

deep.setup(globals())
import yoi  # noqa: E402

yoi.setup(globals())
import kuro  # noqa: E402

kuro.setup(globals())
import dungeon  # noqa: E402

dungeon.setup(globals())
import gang  # noqa: E402
import town  # noqa: E402

town.setup(globals())
gang.setup(globals())
import den  # noqa: E402

den.setup(globals())
import lair  # noqa: E402

lair.setup(globals())
import goshiki  # noqa: E402

goshiki.setup(globals())
import wind  # noqa: E402

wind.setup(globals())
import echo  # noqa: E402

echo.setup(globals())
import bellhall  # noqa: E402

bellhall.setup(globals())
SEAS = ("sea_kaze", "sea_hono", "sea_yuki", "sea_hoshi")
for m in SEAS:
    __import__(m).setup(globals())
import starpath  # noqa: E402  sea_hoshi の星を 使う

starpath.setup(globals())


def main(path, only=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    w = Writer()
    mat = w.material("toon", pbrMetallicRoughness={"metallicFactor": 0, "roughnessFactor": 1})
    for name, f in ASSETS.items():
        if (f.__module__ if f.__module__ in ("ruins", "tower", "home", "deep", "yoi", "kuro", "dungeon", "town", "gang", "den", "lair", "goshiki", "wind", "echo", "starpath", *SEAS) else None) != only:
            continue
        a = Asm(name)
        f(a)
        P, N, C4, T = a.out()
        w.j["meshes"].append({"name": name, "primitives": [w.prim(P, N, T, mat, C4)]})
        w.j["scenes"][0]["nodes"].append(w.node(name=name, mesh=len(w.j["meshes"]) - 1))
        print(f"{name}: 三角形 {len(T)} 大きさ {np.round(P.max(0) - P.min(0), 1)}")
    w.save(path)
    print(Path(path).stat().st_size // 1024, "KB")


main(*sys.argv[1:])
if sys.argv[2:] == ["ruins"]:
    rows = ",\n".join(f"  {k}: {json.dumps(v)}" for k, v in ruins.SOLID.items())
    (Path(__file__).parents[2] / "src/ruinsolid.js").write_text(f"// tools/blender/ruins.py が書き出す、遺跡の当たり [x, z, 半径]\nexport const SOLID = {{\n{rows},\n}};\n")
