"""章ごとに わたる島（sea_*.py）で、ともに使う形づくりの道具。まわして作る形・布・板・丸い戸口など。
部品の名前は 島ごとの頭文字ではじまり、gl_ のつく部品は光る所。前は -Y"""
import bmesh
import numpy as np

from kuro import key, sheet  # noqa: F401


def lathe(a, prof, col, loc=(0, 0, 0), n=32, angle=50, line=1., wob=0., seed=0, sq=(1, 1)):
    """輪郭 [(半径, 高さ)] を まわした形。wob=手づくりの ゆがみ。下と上はふさぐ"""
    bm = bmesh.new()
    g = np.random.default_rng(seed)
    ph = g.uniform(0, 6.3, 3)
    rows = []
    for r, z in prof:
        row = []
        for t in np.linspace(0, 2 * np.pi, n, endpoint=False):
            k = r * (1 + wob * (np.sin(2 * t + ph[0] + z) * .5 + np.sin(3 * t + ph[1] - z * .7) * .5))
            row.append(bm.verts.new((k * np.cos(t) * sq[0], k * np.sin(t) * sq[1], z)))
        rows.append(row)
    for p, q in zip(rows, rows[1:]):
        for j in range(n):
            bm.faces.new((p[j], p[(j + 1) % n], q[(j + 1) % n], q[j]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    c = col if not callable(col) else (lambda P: col(P - np.array(loc)))
    return a.add(bm, c, loc, angle=angle, line=line)


def stones(c1, c2, c3, h=.42, w=.9):
    """丸い壁の石積みの色わけ"""
    def f(P):
        k = np.floor(P[:, 2:3] / h)
        t = np.arctan2(P[:, 1:2], P[:, 0:1]) * np.hypot(P[:, 0:1], P[:, 1:2]) / w + k * .5
        s = np.sin(np.floor(t) * 12.9898 + k * 78.233) * 43758.5
        s = s - np.floor(s)
        return np.where(s < .4, c1, np.where(s < .75, c2, c3))
    return f


def cloth(a, p, u, v, col, wave=.12, n=(10, 8), th=.03, line=.8):
    """p から u,v の向きへ ひろがる布。風でたわむ"""
    p, u, v = (np.array(q, float) for q in (p, u, v))
    w = np.cross(u, v)
    w /= np.linalg.norm(w)
    c = col if callable(col) else (lambda P: np.tile(col, (len(P), 1)))
    sheet(a, lambda s, t: tuple(p + u * s + v * t + w * wave * np.sin(s * 5 + t * 2.5) * (.3 + t)), *n, c, angle=70, th=th, line=line)


def arch_door(a, x, y, z, w, h, col, frame, knob):
    """上が丸い戸。前は -y"""
    t = np.linspace(0, np.pi, 11)
    def shape(k):
        r = w / 2 + k
        return [(-r, 0)] + [(-r * np.cos(q), h - w / 2 + r * np.sin(q)) for q in t] + [(r, 0)]
    a.poly(shape(.17), .22, frame, (x, y, z), bevel=.03)
    a.poly(shape(0), .30, col, (x, y, z), bevel=.02, line=.7)
    for q in np.linspace(-w / 2, w / 2, 5)[1:-1]:
        a.box((.04, .33, h * .80), np.asarray(col) * .6, (x + q, y, z + h * .42), (0, 0, 0), .01, line=.4)
    a.cyl(.07, .07, .10, knob, (x + w * .3, y - .15, z + h * .45), (90, 0, 0), n=10, bevel=.02, line=.6)


def porthole(a, x, y, z, r, frame, deg=0.):
    """丸窓のわく。deg=壁の向き"""
    a.tube(r, r * .24, frame, (x, y, z), (90, 0, deg), n=20, m=8)
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    a.box((r * 2, .07, .06), frame, (x, y, z), (0, 0, deg), .015, line=.5)
    a.box((.06, .07, r * 2), frame, (x, y, z), (0, 0, deg), .015, line=.5)
    return c, s


def glass(a, x, y, z, r, deg=0., col=(1, 1, 1)):
    a.cyl(r, r, .05, np.array(col, float), (x, y, z), (90, 0, deg), n=18, line=0)


def rope(a, p, q, r, col, sag=.0, n=10, line=.5):
    p, q = np.array(p, float), np.array(q, float)
    pts = [p + (q - p) * t - np.array([0, 0, sag * np.sin(np.pi * t)]) for t in np.linspace(0, 1, 5)]
    from world_build_ref import limb
    limb(a, pts, r, r, col, n=n, m=6, line=line)
