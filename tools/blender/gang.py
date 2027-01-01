"""サビ団が 置いていく物。python world_build.py public/models/gang.glb gang。前は -Y。形はすべてオリジナル
しるしは、かんぬきで ふさいだ鍵穴（sabimark.py）。赤さびと 緑青（ろくしょう）の2色"""
import numpy as np
import sabimark as sm
from town import lathe


def setup(ns):
    global C, limb, RUST, RUSTD, RUSTL, PAT, PATL, IRON, IRONL, INK, BRASS, WOOD, WOODD, CREAM, GLOW
    C = lambda h: np.array(ns["C"](h), float)
    limb = ns["limb"]
    RUST, RUSTD, RUSTL, PAT, PATL = C("b5512e"), C("7a342a"), C("d9783f"), C("3f9c8a"), C("8fdcc4")
    IRON, IRONL, INK, BRASS, WOOD, WOODD, CREAM, GLOW = C("6a6f86"), C("a6aec4"), C("2a2438"), C("e0a83c"), C("a8703f"), C("704630"), C("fbeed0"), C("ffb04a")
    for f in (sd_lock, sd_flag, sd_crate, sd_mute):
        ns["asset"](f)


def mark(a, x, y, z, r):
    """サビ団のマーク（sabimark.py）。-Y を向く"""
    d = .03 + r * .05
    for P, col, k in sm.SHAPES:
        a.poly([(px * r, py * r) for px, py in P], d, C(col), (x, y - k * d * .42, z), bevel=0, line=.8 if k in (0, 3) else .15)


def chain(a, P, r=.15, w=.045, col=None):
    P = np.array(P, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    n = int(d[-1] / (r * 1.5))
    for i, v in enumerate(np.linspace(0, d[-1], n + 1)):
        c = [np.interp(v, d, P[:, j]) for j in range(3)]
        e = [np.interp(min(v + .05, d[-1]), d, P[:, j]) - np.interp(max(v - .05, 0), d, P[:, j]) for j in range(3)]
        yaw, pit = np.degrees(np.arctan2(e[1], e[0])), np.degrees(np.arctan2(e[2], np.hypot(e[0], e[1])))
        a.tube(r, w, IRONL if col is None else col, c, (90 if i % 2 else 0, -pit, yaw), n=18, m=8, line=.5)


def sd_lock(a):
    """道をふさぐ、人のせたけの大きな南京錠と 鎖"""
    for s in (1, -1):
        a.cyl(.20, .17, 1.9, WOODD, (s * 2.1, .1, 0), n=16, bevel=.05)
        a.tube(.19, .05, IRON, (s * 2.1, .1, 1.35), n=24, m=8, line=.6)
        a.blob(.20, RUST, (s * 2.1, .1, 1.94), (1, 1, .8), bump=0, sub=3, line=.7)
        chain(a, [(s * 2.05, 0, 1.45), (s * 1.4, -.02, 1.18), (s * .7, -.02, 1.25)])
        chain(a, [(s * 2.05, 0, .60), (s * 1.4, -.05, .34), (s * .7, -.05, .55)])
    a.box((1.5, .62, 1.28), RUST, (0, 0, .74), bevel=.20, seg=5)
    a.box((1.58, .68, .17), PAT, (0, 0, .28), bevel=.06, seg=3, line=.8)
    a.box((1.58, .68, .17), PAT, (0, 0, 1.20), bevel=.06, seg=3, line=.8)
    for s in (1, -1):
        a.cyl(.17, .17, .16, PAT, (s * .42, 0, 1.36), n=20, bevel=.03, line=.7)
        for z in (.28, 1.20):
            a.blob(.06, BRASS, (s * .62, -.35, z), (1, .6, 1), bump=0, sub=2, line=.5)
    t = np.linspace(0, np.pi, 15)
    limb(a, [(.42, 0, 1.40)] + [(.42 * np.cos(v), 0, 1.78 + .40 * np.sin(v)) for v in t] + [(-.42, 0, 1.40)], .105, .105, IRONL, n=40, m=14)
    mark(a, 0, -.33, .79, .43)
    for x, z, r in ((-.60, .55, .09), (.57, .96, .11), (.50, .50, .07), (-.55, .98, .07)):                # さびの しみ
        a.blob(r, RUSTD, (x, -.305, z), (1, .16, .8), seed=int(abs(x) * 50), line=.15)


def sd_flag(a):
    """なわばりの旗。すそが さびて くずれている"""
    lathe(a, [(.30, 0), (.30, .08), (.20, .16), (.07, .24), (.06, 2.9), (.09, 2.95), (.02, 3.0)], IRON, n=20)
    a.cyl(.05, .05, 1.5, IRON, (-.75, 0, 2.78), (0, 90, 0), n=12, bevel=.02, line=.8)
    limb(a, [(0, 0, 3.0), (0, 0, 3.10)], .03, .03, BRASS, n=4, m=8, line=.5)
    a.tube(.13, .04, BRASS, (0, 0, 3.24), (90, 0, 0), n=24, m=8, line=.7)
    a.poly([(-1.38, 2.70), (-.08, 2.70), (-.08, 1.16), (-.26, 1.02), (-.42, 1.22), (-.60, .92), (-.80, 1.16), (-.98, .98), (-1.16, 1.24), (-1.38, 1.08)], .05, RUST, (0, 0, 0), bevel=.012, line=.9)
    a.box((1.34, .075, .12), PAT, (-.73, 0, 2.63), bevel=.02, line=.6)
    mark(a, -.73, -.03, 1.90, .50)


def rkey(a, x, y, z, s, rot, col):
    a.tube(.16 * s, .05 * s, col, (x, y, z), rot, n=18, m=8, line=.6)
    c, n = np.cos(np.radians(rot[2])), np.sin(np.radians(rot[2]))
    limb(a, [(x + .16 * s * c, y + .16 * s * n, z), (x + .62 * s * c, y + .62 * s * n, z + .03)], .045 * s, .045 * s, col, n=6, m=8, line=.6)
    for k in (.46, .58):
        limb(a, [(x + k * s * c, y + k * s * n, z), (x + k * s * c - .15 * s * n, y + k * s * n + .15 * s * c, z)], .035 * s, .035 * s, col, n=4, m=6, line=.5)


def sd_crate(a):
    """盗んだ鍵が あふれる木箱"""
    for z in (.16, .42, .68):
        for s in (1, -1):
            a.box((1.24, .09, .22), WOOD, (0, s * .44, z), bevel=.03, line=.7)
            a.box((.09, .84, .22), WOOD, (s * .58, 0, z), bevel=.03, line=.7)
    for sx in (1, -1):
        for sy in (1, -1):
            a.box((.15, .15, .86), WOODD, (sx * .58, sy * .44, .43), bevel=.04, line=.8)
    a.box((1.1, .8, .10), WOODD, (0, 0, .07), bevel=.02, line=.5)
    a.blob(.50, RUSTD, (0, 0, .62), (1.05, .76, .42), bump=.1, seed=3, line=.3)
    g = np.random.default_rng(4)
    cols = (RUSTL, BRASS, PAT, IRONL, RUST, C("8a6fb0"), C("d86a6a"))
    for i in range(20):
        x, y = g.uniform(-.40, .40), g.uniform(-.27, .27)
        rkey(a, x, y, .80 + .13 * (1 - (x / .5) ** 2 - (y / .4) ** 2) + .012 * (i % 4), .62, (g.uniform(-18, 18), g.uniform(-18, 18), g.uniform(0, 360)), cols[i % 7])
    for x, y, r in ((.95, -.35, 40), (-.88, -.52, 200), (.25, -.86, 100)):
        rkey(a, x, y, .05, .72, (0, 0, r), cols[int(r) % 7])
    mark(a, 0, -.50, .47, .36)


def sd_mute(a):
    """だんまり錠: 音をすいこむ からくり。らっぱと歯車と、ぐるぐるの ばね"""
    a.box((1.35, .95, .22), WOODD, (0, 0, .13), bevel=.06, seg=3)
    a.box((1.05, .75, .78), BRASS, (0, .02, .62), bevel=.12, seg=4)
    a.box((1.10, .80, .10), RUST, (0, .02, .30), bevel=.03, line=.7)
    a.box((1.10, .80, .10), RUST, (0, .02, .96), bevel=.03, line=.7)
    lathe(a, [(.09, 0), (.11, .24), (.16, .46), (.28, .66), (.50, .82), (.56, .86), (.52, .84), (.27, .64), (.10, .40), (.03, .30)], PAT, (.10, .0, 1.02), (38, 0, 0), n=32)
    for x, z, r, col, k in ((-.30, .66, .25, IRONL, 9), (.06, .52, .17, RUSTL, 7)):
        a.cyl(r * .82, r * .82, .09, col, (x, -.40, z), (90, 0, 0), n=28, bevel=.015, line=.6)
        for i in range(k):
            t = 2 * np.pi * i / k
            a.box((r * .30, .09, r * .30), col, (x + r * .86 * np.cos(t), -.40, z + r * .86 * np.sin(t)), (0, -np.degrees(t), 0), bevel=.012, line=.4)
        a.cyl(r * .28, r * .28, .12, INK, (x, -.41, z), (90, 0, 0), n=16, bevel=.01, line=.3)
    t = np.linspace(0, 9 * np.pi, 90)
    limb(a, [(.66 + .11 * np.cos(v), .05 + .11 * np.sin(v), .28 + .017 * v * 1.3) for v in t], .022, .022, IRONL, n=180, m=6, line=.4)
    a.blob(.15, GLOW, (.66, .05, 1.02), bump=0, sub=3, line=.6)
    lathe(a, [(.13, 0), (.13, .36), (.16, .40), (.16, .46), (.10, .47)], RUSTD, (-.34, .16, .98), n=20, line=.7)
    mark(a, .27, -.40, .76, .25)
