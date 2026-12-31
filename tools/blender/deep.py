"""あわいの大空洞: 地の底の、六角の石柱の国。python world_build.py public/models/deep.glb deep
glow_ のつく部品は、光る所（金の継ぎ目・季節の灯り）。dp_mouth だけは野に置くので world.glb に入る"""
import numpy as np


def setup(ns):
    global C, asset, limb
    asset, limb = ns["asset"], ns["limb"]
    C = lambda h: np.array(ns["C"](h), float)
    global ROCK, TOP, GOLD, SEAM, MOSS
    ROCK = [C(h) for h in ("4c5068", "5a5e76", "42465e", "666a80", "525670")]
    TOP = [C(h) for h in ("8d90a8", "9da0b4", "7f839c")]
    GOLD, SEAM, MOSS = C("f0b93a"), C("ffffff"), (C("5f9a58"), C("7fb86a"))
    for f in (dp_hex, dp_cliff, dp_low, dp_hang, dp_tree, dp_arch, dp_haru, dp_natsu, dp_aki, dp_fuyu, glow_cliff, glow_gem, glow_arch):
        asset(f)
    for f in (dp_mouth, glow_mouth):
        f.__module__ = "world"
        asset(f)


def col(a, g, x, y, r, z0, z1, rot=(0, 0, 0), moss=0., line=1.0, bevel=.10):
    """六角の石柱1本。上の面は明るく"""
    c, t = ROCK[g.integers(5)], TOP[g.integers(3)] if g.random() > moss else MOSS[g.integers(2)]
    h = z1 - z0
    n = np.array([0, 0, 1.])
    top = max(z0, z1) if h > 0 else z0
    def paint(P):
        q = np.tile(c, (len(P), 1))
        q *= (.62 + .38 * np.clip((P[:, 2:3] - min(z0, z1)) / max(abs(h), .1), 0, 1)) if h > 0 else (.70 + .30 * np.clip((top - P[:, 2:3]) / max(abs(h), .1), 0, 1))
        return np.where(P[:, 2:3] > z1 - .02, t, q) if h > 0 else np.where(P[:, 2:3] < z1 + .02, t * .9, q)
    a.cyl(r, r * .985, abs(h), paint, (x, y, min(z0, z1)), rot, n=6, bevel=min(bevel, r * .16), line=line)


def lattice(w, d, r):
    s = r * np.sqrt(3) * 1.012
    out = []
    for j in range(-9, 10):
        for i in range(-12, 13):
            x, y = (i + .5 * (j % 2)) * s, j * r * 1.5 * 1.012
            if (x / w) ** 2 + (y / d) ** 2 <= 1:
                out.append((x, y))
    return out


def dp_hex(a):
    """床の石柱。JSで何百本もならべる。上の面が高さ0"""
    a.cyl(.945, .925, 3.2, lambda P: np.where(P[:, 2:3] > -.02, C("ffffff"), C("ffffff") * (.42 + .30 * np.clip((P[:, 2:3] + 3.2) / 3.2, 0, 1))), (0, 0, -3.2), n=6, bevel=.085, line=.8)


def cliff(a, seed, w, d, r, lo, hi, base=-7.0):
    g = np.random.default_rng(seed)
    for x, y in lattice(w, d, r):
        k = np.exp(-(x / w / .55) ** 2) * .75 + .25 * (.5 + .5 * y / d)
        col(a, g, x, y, r, base, lo + (hi - lo) * k + g.normal() * .42, moss=.22, line=1.1)


def dp_cliff(a):
    cliff(a, 3, 3.9, 2.2, .82, 3.5, 11.0)


def dp_low(a):
    cliff(a, 8, 2.1, 1.7, .62, .25, 2.3, -4.0)


def dp_hang(a):
    """天井からさがる石柱。先ほど細く長い"""
    g = np.random.default_rng(12)
    for x, y in lattice(3.4, 2.6, .80):
        k = np.exp(-((x / 3.4) ** 2 + (y / 2.6) ** 2) * 1.7)
        col(a, g, x, y, .80, 0, -(2.2 + 8.5 * k + g.normal() * .5), line=1.1)


def dp_tree(a):
    """さかさに はえた木。天井に根をはり、下へ葉をひろげる"""
    B = C("6d5140")
    limb(a, [(0, 0, 0), (.25, .1, -1.6), (-.1, 0, -3.1), (.1, -.05, -4.3)], .46, .22, B, 14, 12)
    for t, l in ((.3, 1.5), (1.6, 1.7), (2.9, 1.4), (4.2, 1.6), (5.3, 1.5)):
        limb(a, [(np.cos(t) * .2, np.sin(t) * .2, -.25), (np.cos(t) * l * .6, np.sin(t) * l * .6, -.55), (np.cos(t) * l, np.sin(t) * l, .15)], .20, .06, B, 8, 8)
    for i, (x, y, z, r) in enumerate(((0, 0, -5.2, 1.6), (1.35, .3, -4.4, 1.05), (-1.3, -.2, -4.5, 1.1), (.3, -1.2, -4.3, .95), (-.2, 1.2, -4.4, .95), (.1, 0, -6.3, .95))):
        a.blob(r, C("4f8f78"), (x, y, z), (1.08, 1.08, .74), .16, 3, 20 + i, C("3a6f66"))
    for i in range(7):
        t = i * 2.4
        a.blob(.13, GOLD, (np.cos(t) * 1.3, np.sin(t) * 1.3, -5.5 - .5 * (i % 3)), (1, 1, 1.2), 0, 2, i, line=.7)


def ring(a, z, r, c, t=.055):
    a.tube(r, t, c, (0, 0, z), (0, 0, 0), n=36, m=8, line=.7)


def pillar(a, seed, leaf, leaf2, extra):
    """四季の柱。段の台・金のたが・灯りの窓・てっぺんの木"""
    g = np.random.default_rng(seed)
    a.cyl(1.75, 1.68, .30, ROCK[1] * 1.1, (0, 0, 0), n=6, bevel=.06)
    a.cyl(1.32, 1.26, .34, ROCK[3] * 1.08, (0, 0, .30), (0, 0, 30), n=6, bevel=.06)
    for i in range(6):
        t = np.radians(60 * i + 30)
        h = 1.4 + .9 * (i % 2) + g.uniform(-.2, .2)
        col(a, g, np.cos(t) * 1.02, np.sin(t) * 1.02, .34, .2, h, line=.8, bevel=.05)
        a.box((.10, .10, .9), GOLD, (np.cos(t + .52) * .90, np.sin(t + .52) * .90, 1.0), (0, 0, np.degrees(t + .52)), .03, line=.6)
    a.cyl(.72, .62, 3.6, lambda P: np.tile(ROCK[1], (len(P), 1)) * (.8 + .30 * np.clip(P[:, 2:3] / 4, 0, 1)), (0, 0, .5), n=6, bevel=.07)
    for z, r in ((1.62, .76), (3.05, .73), (3.95, .70)):
        ring(a, z, r, GOLD)
    a.cyl(.62, 1.05, .34, ROCK[3], (0, 0, 4.02), n=6, bevel=.05)
    ring(a, 4.36, 1.02, GOLD, .07)
    a.box((.50, .12, 1.05), GOLD, (0, -.62, 2.33), (0, 0, 0), .05, line=.8)      # 灯りの窓の わく
    limb(a, [(0, 0, 4.25), (.14, 0, 4.7), (-.08, .05, 5.2)], .20, .11, C("6d4a38"), 8, 10)
    for i, (x, y, z, r) in enumerate(((0, 0, 5.75, .92), (.72, -.1, 5.30, .60), (-.72, 0, 5.36, .62), (.05, -.55, 5.28, .52), (0, .5, 5.4, .52))):
        a.blob(r, leaf, (x, y, z), (1.05, 1.05, .82), .13, 3, seed + i, leaf2)
    extra(a, g)


def petals(c, n, r=.10):
    def f(a, g):
        for i in range(n):
            t, k = i * 2.4, .35 + .65 * ((i * .618) % 1)
            a.blob(r, c, (np.cos(t) * k * 1.5, np.sin(t) * k * 1.5, .36 + .02 * (i % 3)), (1.3, .8, .25), 0, 1, i, line=.3)
    return f


def dp_haru(a):
    pillar(a, 31, C("f79ac0"), C("ffd0e2"), petals(C("ffb8d4"), 16))


def dp_natsu(a):
    def f(a, g):
        for i in range(5):                                            # ひまわりと、つた
            t = i * 1.257 + .3
            x, y = np.cos(t) * 1.45, np.sin(t) * 1.45
            limb(a, [(x, y, .25), (x * 1.03, y * 1.03, .8), (x, y, 1.25 + .2 * (i % 2))], .035, .03, C("4f9a48"), 6, 6, line=.5)
            a.blob(.24, C("ffc62e"), (x, y, 1.32 + .2 * (i % 2)), (1, 1, .5), .3, 2, i, line=.8)
            a.blob(.12, C("7a4422"), (x, y, 1.42 + .2 * (i % 2)), (1, 1, .5), 0, 2, i, line=.4)
    pillar(a, 41, C("3f9c4c"), C("86d060"), f)


def dp_aki(a):
    pillar(a, 51, C("e2571e"), C("ffa62e"), petals(C("f08a2a"), 18, .12))


def dp_fuyu(a):
    def f(a, g):
        for i in range(10):                                           # つららと、つもった雪
            t = i * .628
            a.cyl(.002, .075, .42 + .22 * (i % 3), C("bfe6ff"), (np.cos(t) * .98, np.sin(t) * .98, 3.92 - .22 * (i % 3)), n=8, line=.5)
        for i in range(6):
            t = np.radians(60 * i + 30)
            a.blob(.34, C("f4fbff"), (np.cos(t) * 1.02, np.sin(t) * 1.02, 1.42 + .9 * (i % 2)), (1, 1, .42), .08, 2, i, line=.6)
    pillar(a, 61, C("d4e8fa"), C("ffffff"), f)


def glow_gem(a):
    """窓の中の灯り。白で作り、JSで季節の色をつける"""
    a.cyl(.001, .17, .40, SEAM, (0, -.72, 1.93), n=6, line=0)
    a.cyl(.17, .001, .40, SEAM, (0, -.72, 2.33), n=6, line=0)
    for i in range(6):
        t = np.radians(60 * i)
        a.box((.05, .05, 2.2), SEAM, (np.cos(t) * .705, np.sin(t) * .705, 2.4), (0, 0, np.degrees(t)), .01, line=0)


def seam(a, pts, r):
    limb(a, pts, r, r * .35, SEAM, 10, 6, line=0)


def glow_cliff(a):
    """がけの金継ぎ"""
    g = np.random.default_rng(5)
    for x0, z0, n, y in ((-1.6, 5.5, 6, -2.05), (.9, 8.2, 8, -2.2), (2.3, 3.6, 4, -1.8)):
        x, z, q = x0, z0, []
        for i in range(n):
            q.append((x, y - .02 * i, z))
            x += g.uniform(-.55, .55)
            z -= 1.5
        for p0, p1 in zip(q, q[1:]):
            seam(a, [p0, p1], .06)


def dp_arch(a):
    """祭壇の門。かたむいた大石柱が、ささえ合う"""
    g = np.random.default_rng(77)
    for s in (-1, 1):
        for x, y, r, h, t in ((3.1, 0, .72, 6.4, 7), (4.2, .3, .62, 5.0, 4), (3.7, -.9, .52, 3.4, 5), (4.9, -.4, .50, 2.6, 3), (3.9, 1.1, .55, 4.2, 6)):
            col(a, g, x * s, y, r, -1.5, h, (0, -t * s, 0), moss=.3)
        for z in (1.5, 4.3):
            a.tube(.80, .075, GOLD, (3.1 * s - s * z * .118, 0, z), (0, -7 * s, 0), n=30, m=8, line=.7)
    a.cyl(.62, .56, 7.2, lambda P: np.tile(ROCK[3], (len(P), 1)), (-3.6, 0, 6.35), (0, 90, 0), n=6, bevel=.08)
    rope = [(-2.5, -.75, 5.75), (-1.3, -.85, 5.05), (0, -.88, 4.75), (1.3, -.85, 5.05), (2.5, -.75, 5.75)]
    limb(a, rope, .17, .17, C("e8cf94"), 26, 12)
    for x, z in ((-1.5, 4.95), (-.5, 4.62), (.5, 4.62), (1.5, 4.95)):
        a.cyl(.03, .16, .75, C("e8cf94"), (x, -.86, z - .82), n=12, line=.8)
    a.cyl(.72, .72, .16, GOLD, (0, -.62, 6.35), (90, 0, 0), n=40, bevel=.04)


def glow_arch(a):
    a.tube(.46, .05, SEAM, (0, -.81, 6.35), (90, 0, 0), n=36, m=8, line=0)
    for i in range(4):
        t = np.radians(45 + 90 * i)
        a.blob(.10, SEAM, (np.cos(t) * .24, -.80, 6.35 + np.sin(t) * .24), (1, .5, 1), 0, 2, i, line=0)


def dp_mouth(a):
    """立ち岩のそばに あいた、金のひび。石柱が輪になって せり上がっている"""
    g = np.random.default_rng(21)
    for i in range(17):
        t = i / 17 * 6.283
        if abs(np.sin(t) + 1) < .16:                                  # 南（-y）が入り口
            continue
        r = 2.3 + .35 * np.sin(i * 2.1)
        h = .7 + 2.6 * (.5 + .5 * np.sin(t)) + g.uniform(-.3, .5)
        col(a, g, np.cos(t) * r, np.sin(t) * r * .92, .50, -1., h, (np.sin(t) * -9, np.cos(t) * 9, 0), moss=.45, bevel=.06)
        if i % 2:
            col(a, g, np.cos(t) * (r + .85), np.sin(t) * (r + .85) * .92, .42, -1., h * .55, (np.sin(t) * -13, np.cos(t) * 13, 0), moss=.5, bevel=.05)
    a.cyl(1.95, 1.95, .05, C("2a1c14"), (0, 0, .02), n=40, line=0)
    for k in range(4):                                                # 底へおりる段
        a.box((1.7 - .12 * k, .40, .14), TOP[k % 3] * (1 - .14 * k), (0, -1.45 + .42 * k, .10 - .015 * k), (0, 0, 0), .03, line=.6)


def glow_mouth(a):
    a.cyl(1.15, 1.15, .03, SEAM, (0, .55, .075), n=40, line=0)
    g = np.random.default_rng(9)
    for i in range(7):                                                # 地面を走るひび
        t = -1.57 + (i - 3) * .85
        q, p = [], np.array([np.cos(t) * 1.9, np.sin(t) * 1.8])
        for k in range(5):
            q.append((p[0], p[1], .06))
            p = p + np.array([np.cos(t), np.sin(t)]) * .75 + g.normal(size=2) * .26
        for p0, p1 in zip(q, q[1:]):
            seam(a, [p0, p1], .06)
