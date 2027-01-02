"""かざおり島のダンジョン「風穴」の部品。python world_build.py public/models/windcave.glb wind
dk_ は 形、dkl_ は光る所（同じ場所に重ねる）。前は -Y。向きを かえる物（矢・ふき流し・帆）は 前を むいて作る"""
import numpy as np

import world_build_ref as ref
from sea_kit import cloth, lathe, rope, sheet, stones


def setup(ns):
    global C, limb, WOOD, WOODD, WOODL, ST, ST2, ST3, GOLD, GOLDD, CREAM, INK, RED, YEL, TEAL, TEAL2, MINT, IRON, IROND
    C = lambda h: np.array(ns["C"](h), float)
    limb = ref.limb = ns["limb"]
    WOOD, WOODD, WOODL = C("b0713f"), C("6e432b"), C("d49c5e")
    ST, ST2, ST3 = C("d98e62"), C("bd6f49"), C("f0b684")
    GOLD, GOLDD, CREAM, INK = C("f6bd3c"), C("c98726"), C("fff5dc"), C("2a1f34")
    RED, YEL, TEAL, TEAL2, MINT = C("e4533a"), C("f8c63a"), C("2fa3b4"), C("1f7488"), C("a8f4ea")
    IRON, IROND = C("667090"), C("3c4460")
    for f in (dk_vane, dk_arrow, dkl_vane, dk_pad, dkl_pad, dk_wheel, dk_sail, dk_pole, dk_sock, dk_lamp, dkl_lamp, dk_pipes, dk_pot, dk_arch, dk_door, dk_leaf, dk_lock):
        ns["asset"](f)


def ring(a, r, t, col, z, n=48):
    a.tube(r, t, col, (0, 0, z), (0, 0, 0), n=n, m=10)


def dk_vane(a):
    """風見の台。石の台に、四つの向きの しるし"""
    lathe(a, [(.74, 0), (.76, .18), (.62, .28), (.50, .42), (.44, .86), (.56, .98), (.56, 1.10)], stones(ST, ST2, ST3, .30, .42), n=36)
    ring(a, .53, .055, GOLD, 1.10)
    a.cyl(.06, .05, 1.02, GOLDD, (0, 0, 1.08), n=16, bevel=.01)
    for i, c in enumerate((TEAL, RED, YEL, CREAM)):
        q = i * np.pi / 2
        x, y = np.sin(q), np.cos(q)
        limb(a, [(.08 * x, .08 * y, 1.44), (.30 * x, .30 * y, 1.44), (.52 * x, .52 * y, 1.44)], .032, .026, GOLDD, n=8, m=6, line=.6)
        a.blob(.115, c, (.60 * x, .60 * y, 1.44), bump=0, sub=3, line=.8)


def dk_arrow(a):
    """風見の 矢と、つばさ。前へ 風がふく。原点は じくの 上"""
    limb(a, [(0, .82, 0), (0, 0, .02), (0, -.86, 0)], .052, .052, GOLD, n=12, m=12)
    a.cyl(.25, .0, .46, RED, (0, -.80, 0), (90, 0, 0), n=28, bevel=.02)
    for s, c in ((-1, TEAL), (1, TEAL)):
        sheet(a, lambda u, v, s=s: (s * (.03 + .46 * v * (1 - .35 * u)), .34 + .58 * u + .16 * v, .03 + .10 * np.sin(np.pi * v) + .04 * v), 10, 8, lambda P, c=c: np.where(np.abs(P[:, 0:1]) > .30, CREAM, c), angle=70, th=.035, line=.9)
    sheet(a, lambda u, v: (.02 * np.sin(u * 3), .38 + .56 * u + .14 * v, .04 + .50 * v * (1 - .25 * u)), 10, 8, lambda P: np.where(P[:, 2:3] > .34, CREAM, RED), angle=70, th=.035, line=.9)
    a.blob(.13, GOLDD, (0, 0, .02), bump=0, sub=3)
    a.blob(.07, CREAM, (0, 0, .16), bump=0, sub=2, line=.6)


def dkl_vane(a):
    ring(a, .60, .028, MINT, .30)


def dk_pad(a):
    """舞い台。まるい石の台に、風の うず"""
    lathe(a, [(1.26, 0), (1.28, .07), (1.18, .13), (1.10, .13)], stones(ST2, ST, ST3, .5, .5), n=52)
    lathe(a, [(1.10, .11), (1.08, .15), (.0001, .15)], CREAM, n=48, line=.5)
    ring(a, 1.11, .035, GOLDD, .145)
    for k in range(3):
        q = np.linspace(0, 2.5, 12)
        r = .94 - .32 * q
        limb(a, [(r[i] * np.cos(q[i] + k * 2.094), r[i] * np.sin(q[i] + k * 2.094), .158) for i in range(12)], .060, .015, TEAL, n=8, m=24, line=0)
    a.cyl(.13, .13, .04, GOLD, (0, 0, .15), n=24, bevel=.01, line=.6)


def dkl_pad(a):
    """とべる時だけ 光る矢じるし（前むき）"""
    for i in range(3):
        y = -.20 - .46 * i
        for s in (-1, 1):
            a.box((.50 - .05 * i, .15, .03), MINT, (s * (.19 - .02 * i), y + .14, .24), (0, 0, s * 42), .01, line=0)


def dk_wheel(a):
    """戸の上の 大きな風ぐるま。原点は じく。前を むく"""
    cols = (RED, YEL, TEAL, CREAM, RED, YEL, TEAL, CREAM)
    for i, c in enumerate(cols):
        t = i * np.pi / 4
        R = lambda x, y, z, t=t: (x * np.cos(t) - z * np.sin(t), y, x * np.sin(t) + z * np.cos(t))
        sheet(a, lambda u, v: R(.10 + .86 * u, -.06 - .24 * np.sin(np.pi * min(1., v * 1.1)) * (.35 + .65 * u), .50 * v * np.sin(np.pi * (.12 + .80 * u))), 12, 9, lambda P, c=c: np.tile(c, (len(P), 1)), angle=75, th=.03, line=.9)
    a.cyl(.15, .15, .26, GOLDD, (0, .04, 0), (90, 0, 0), n=28, bevel=.03)
    a.blob(.11, GOLD, (0, -.24, 0), bump=0, sub=3, line=.8)


def dk_sail(a):
    """のり帆。手で もって ぶら下がる。原点は にぎりの 高さ"""
    sheet(a, lambda u, v: ((u - .5) * 2.9 * (1 - .22 * v), -.62 + 1.30 * v, 1.02 + .46 * np.cos((u - .5) * np.pi) - .16 * v + .10 * np.sin(np.pi * v)), 28, 12,
          lambda P: np.where(np.abs(P[:, 0:1]) < .34, CREAM, np.where(np.abs(P[:, 0:1]) < .82, TEAL, np.where(np.abs(P[:, 0:1]) < 1.2, RED, YEL))), angle=75, th=.045)
    for x in (-1.36, -.68, 0, .68, 1.36):
        z = 1.00 + .46 * np.cos(x / 2.9 * np.pi)
        limb(a, [(x, -.64, z), (x * .90, .0, z + .03), (x * .80, .62, z - .14)], .026, .020, WOODD, n=6, m=8, line=.4)
    limb(a, [(-.52, 0, 0), (0, 0, .02), (.52, 0, 0)], .045, .045, WOOD, n=12, m=10)
    for s in (-1, 1):
        rope(a, (s * .46, 0, .02), (s * 1.20, -.10, 1.08), .018, CREAM, sag=.02, n=6, line=.4)
        rope(a, (s * .30, 0, .02), (s * .40, .30, 1.36), .018, CREAM, sag=.02, n=6, line=.4)
    a.blob(.10, GOLD, (0, -.66, 1.50), bump=0, sub=2, line=.7)


def dk_pole(a):
    """ふき流しの 柱"""
    lathe(a, [(.34, 0), (.34, .16), (.20, .28), (.14, .34)], stones(ST, ST2, ST3, .2, .3), n=24)
    limb(a, [(0, 0, .2), (.02, 0, 1.4), (0, 0, 2.62)], .065, .050, WOODD, n=12, m=10)
    a.blob(.10, GOLD, (0, 0, 2.68), bump=0, sub=3, line=.7)


def dk_sock(a):
    """ふき流し。前へ なびく。原点は 柱の 上"""
    n = 9
    for i in range(n):
        p, q = i / n, (i + 1) / n
        r0, r1 = .25 - .10 * p, .25 - .10 * q
        h = lambda t: -.10 * t - .05 * np.sin(t * 7)
        pts = [(0, -.10 - 1.5 * p, h(p)), (0, -.10 - 1.5 * q, h(q))]
        a.cyl(r0, r1, 1.5 / n + .01, (RED, CREAM, TEAL)[i % 3], pts[0], (90 + np.degrees(np.arctan2(pts[1][2] - pts[0][2], -1.5 / n)) * 0, 0, 0), n=22, line=.7)
    a.tube(.25, .028, GOLDD, (0, -.10, 0), (90, 0, 0), n=26, m=8)


def dk_lamp(a):
    """風よけの ほろが ついた あかり柱"""
    lathe(a, [(.36, 0), (.36, .18), (.20, .32), (.13, 1.42), (.24, 1.58), (.24, 1.66)], stones(ST, ST2, ST3, .34, .36), n=24)
    lathe(a, [(.44, 2.14), (.46, 2.20), (.22, 2.44), (.05, 2.62)], lambda P: np.where(np.cos(np.arctan2(P[:, 1:2], P[:, 0:1]) * 6) > 0, RED, CREAM), n=36)
    for i in range(4):
        q = i * np.pi / 2 + .785
        a.cyl(.022, .022, .52, GOLDD, (.24 * np.cos(q), .24 * np.sin(q), 1.64), n=8, line=.5)


def dkl_lamp(a):
    lathe(a, [(.10, 1.66), (.19, 1.78), (.20, 1.94), (.13, 2.10), (.05, 2.16)], lambda P: np.where(P[:, 2:3] < 1.86, C("ffb84a"), C("fff4c8")), n=22, line=0)


def dk_pipes(a):
    """風の石笛。穴に 風が入ると、ほう、と鳴る"""
    for x, y, r, h, s in ((-.46, .05, .25, 1.35, 1), (.02, .12, .31, 2.0, 2), (.50, .02, .23, 1.05, 3), (-.10, -.34, .20, .72, 4)):
        lathe(a, [(r * 1.25, 0), (r * 1.05, h * .2), (r, h * .7), (r * 1.10, h * .95), (r * 1.02, h), (r * .62, h), (r * .58, h - .10)], lambda P, h=h: np.where(np.sin(P[:, 2:3] * 9 + P[:, 0:1] * 2) > .25, ST3, np.where(P[:, 2:3] < h * .4, ST2, ST)), (x, y, 0), n=24, wob=.10, seed=s)
        a.cyl(r * .58, r * .58, .02, INK, (x, y, h - .09), n=20, line=0)
        for k in range(2):
            a.cyl(.075, .075, .05, INK, (x, y - r * .99, h * (.42 + .24 * k)), (90, 0, 0), n=14, line=0)


def dk_pot(a):
    """ことばの つぼ。言えなかった ひとことを 紙に書いて 入れた"""
    lathe(a, [(.22, 0), (.42, .22), (.46, .48), (.30, .78), (.20, .88), (.27, .98), (.20, .98)], lambda P: np.where(np.abs(P[:, 2:3] - .50) < .09, TEAL, np.where(np.abs(P[:, 2:3] - .30) < .03, CREAM, ST2)), n=30)
    for i, (x, y, t) in enumerate(((.02, -.03, 12), (-.07, .05, -18), (.08, .06, 30))):
        a.cyl(.045, .045, .46, CREAM, (x, y, .80), (t * .6, t, 0), n=14, line=.6)
        a.cyl(.050, .050, .05, (RED, YEL, TEAL)[i], (x + .14 * np.sin(np.radians(t)), y, 1.00), (t * .6, t, 0), n=14, line=0)


def dk_arch(a):
    """風に けずられた 岩のアーチ"""
    t = np.linspace(0, np.pi, 11)
    limb(a, [(-1.55 * np.cos(q), .10 * np.sin(q * 3), .1 + 3.3 * np.sin(q) ** .8) for q in t], .44, .40, lambda P: np.where(np.sin(P[:, 2:3] * 6.5 + np.sin(P[:, 0:1] * 2)) > .2, ST3, np.where(np.sin(P[:, 2:3] * 6.5) < -.5, ST2, ST)), n=18, m=34, line=1.2)
    for s in (-1, 1):
        a.blob(.62, ST2, (s * 1.56, 0, .22), sq=(1, .9, .62), bump=.14, sub=3, seed=s + 3)


def dk_door(a):
    """風の大戸の わく。大きな まるい 石の輪"""
    a.tube(3.0, .52, lambda P: np.where(np.sin(np.arctan2(P[:, 2:3] - 3.1, P[:, 0:1]) * 16) > .0, ST, ST3), (0, 0, 3.1), (90, 0, 0), n=80, m=18)
    a.tube(2.62, .12, GOLD, (0, -.44, 3.1), (90, 0, 0), n=72, m=10)
    for i in range(12):
        q = i * np.pi / 6
        a.blob(.20, (TEAL, RED, YEL)[i % 3], (3.0 * np.cos(q), -.50, 3.1 + 3.0 * np.sin(q)), bump=0, sub=3, line=.9)
    for s in (-1, 1):
        a.blob(1.1, ST2, (s * 2.9, .2, .5), sq=(1, .8, 1.), bump=.12, sub=3, seed=s + 8)


def dk_leaf(a):
    """風の戸の 羽。六枚で まん中から ひらく。原点は 輪の まん中、羽は 上むき"""
    n = 12
    sheet(a, lambda u, v: (2.62 * v * np.sin((u - .5) * 1.047), -.02 - .30 * (1 - v), 2.62 * v * np.cos((u - .5) * 1.047)), n, 14, lambda P: np.where(np.hypot(P[:, 0:1], P[:, 2:3]) > 2.2, GOLDD, np.where(np.abs(np.sin(np.hypot(P[:, 0:1], P[:, 2:3]) * 3.4)) < .16, CREAM, np.where(P[:, 0:1] > 0, TEAL, TEAL2))), angle=60, th=.14)
    limb(a, [(0, -.38, .30), (0, -.26, 1.3), (0, -.12, 2.3)], .09, .07, GOLD, n=10, m=8, line=.7)


def dk_lock(a):
    """だんまり錠。風の戸の まん中に ぶら下がる"""
    a.tube(.34, .09, IRON, (0, 0, .42), (90, 0, 0), n=32, m=12)
    a.box((1.10, .42, .90), IROND, (0, 0, -.12), bevel=.14, seg=4)
    a.box((.92, .06, .72), IRON, (0, -.22, -.12), bevel=.02)
    a.cyl(.13, .13, .06, GOLD, (0, -.26, -.02), (90, 0, 0), n=24)
    a.box((.11, .06, .28), GOLD, (0, -.28, -.22), bevel=.01)
