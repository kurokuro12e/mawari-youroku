"""ワスレ（さいごの敵）: 扉の中に五百年いた、わすれられた神。
第1形態は、目を閉じたまま空から降りてくる神。黒い衣、つめたい白い仮面、鍵が放射にひろがる光輪、六本の白い腕。
第2形態は、仮面が扉のように左右へ割れ、中の大きな目がひらいた姿。光輪の目もすべて開く。
血や傷は出さず、大きさ・静けさ・目で、こわさを出す。前 -Y、上 +Z"""
import numpy as np

from chara_parts import hexc
from chochi_build import brush, grade, limb
from geo import A, sm
from starters_build import bv
from wild_build import lathe
from youkai_kit import FINER, decal, gem, melt, orb, oval, out, paint, ring, tube

NIGHT, DUSK, HEM = hexc("2a1c4e"), hexc("4a3388"), hexc("0f0a22")
MOON, PALE, CRACK = hexc("f6f1ff"), hexc("c9bff0"), hexc("5a4a86")
RUST, RUST2, OLD = hexc("a8512a"), hexc("6e3220"), hexc("c79a4a")
GLOW, CORE, TEAR = hexc("5fd8ff"), hexc("e8fbff"), hexc("7ee6ff")


def keyhole(r):
    """鍵穴の形（丸と、すそのひろがる足）"""
    a = np.linspace(np.radians(152), np.radians(-152), 40)
    q = np.c_[np.sin(a) * r, np.cos(a) * r]
    return np.r_[q[::-1] if q[0, 0] < 0 else q, [(-r * .86, -r * 2.5), (r * .86, -r * 2.5)] if q[-1, 0] < 0 else [(r * .86, -r * 2.5), (-r * .86, -r * 2.5)]]


def oldkey(c, l, turn=0., col=RUST):
    """さびた鍵。c=上の輪の中心、l=長さ"""
    x, y, z = c
    s, k = np.sin(turn), np.cos(turn)
    at = lambda u, v: (x + u * k, y + u * s, z + v)
    n = (-s, k, 0)
    q = [gem(ring(at(0, 0), l * .20, l * .050, l * .060, n, 26, 8), col, .8), gem(tube([at(0, -l * .20), at(0, -l * .60), at(0, -l)], [l * .058, l * .050, l * .056], n=16, m=14), col, .8)]
    for v, w in ((-.72, .22), (-.92, .28)):
        q.append(gem(tube([at(0, l * v), at(l * w * .6, l * v), at(l * w, l * v)], [l * .052, l * .054, l * .046], n=8, m=12), RUST2, .7))
    return q


def hand(s, w, d, k=1.):
    """細く長い、白い手。w=手首、d=指のむき"""
    w, d = A(w, float), A(d, float)
    d /= np.linalg.norm(d)
    side = np.cross(d, [0, -1., 0])
    side /= np.linalg.norm(side)
    S = [tube([w - d * .06, w + d * .03 * k, w + d * .10 * k], [.030, .040, .050], n=14, m=18, flat=.62)]
    for i, (o, l) in enumerate(((-1.35, .17), (-.45, .225), (.45, .235), (1.35, .20))):
        b = w + d * .10 * k + side * o * .030
        S += limb([b, b + d * l * .5 * k + side * o * .022 + A([0, -.022, 0]), b + d * l * k + side * o * .026 + A([0, -.075, -.01])], [.0185, .0150, .0060], 14, 12)
    b = w + d * .045 * k - side * .040 * s
    S += limb([b, b + d * .06 - side * .055 * s + A([0, -.03, 0]), b + d * .12 - side * .060 * s + A([0, -.07, 0])], [.018, .014, .006], 12, 12)
    P, T = melt(S, .0062, 5, 2000, 12)
    return [grade(g, lambda p: (PALE, .75 * sm(.02, .28, ((p - w) @ d)))) for g in paint(P, T, MOON, [], .9, .15)]


INKY, VOID, ABYSS = hexc("17131f"), hexc("050308"), hexc("2a2236")
BONE, BONE2, ASH = hexc("fbf8f0"), hexc("cfc6c4"), hexc("8d8290")
GILD, GILD2, DARKG = hexc("e2b24a"), hexc("9a6420"), hexc("4a3018")
BLOOD, EMBER, HOT, WHITE = hexc("8c0f22"), hexc("e62a2a"), hexc("ffb13a"), hexc("fff6d8")


def turn(P, c, roll=0., yaw=0.):
    """c のまわりに、横のかたむき(roll)と左右のひらき(yaw)をつける"""
    P = A(P, float) - c
    a, b = np.radians(roll), np.radians(yaw)
    P = P @ A([[np.cos(b), np.sin(b), 0], [-np.sin(b), np.cos(b), 0], [0, 0, 1]])
    P = P @ A([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    return P + c


def moved(gs, c, off, roll, yaw):
    """できた面（仮面と、その上の絵）を、まとめて動かす"""
    res = []
    for g in gs:
        g = list(g)
        g[0] = turn(g[0], c, roll, yaw) + off
        if len(g) > 4 and g[4] is not None:
            g[4] = turn(g[4], A([0, 0, 0.]), roll, yaw)
        res.append(tuple(g))
    return res


def eyeball(c, r, col=EMBER, wide=1.0):
    """光輪にならぶ目。まるい玉に、まぶたと たての ひとみ"""
    c = A(c, float)
    P, T = out(*orb(c, (r, r * .62, r), 20, 28))
    b = bv(P, T)
    q = [gem((P, T), VOID, .8)]
    lens = np.c_[np.r_[np.linspace(-1, 1, 22), np.linspace(1, -1, 22)[1:-1]] * r * .86, np.r_[np.cos(np.linspace(-np.pi / 2, np.pi / 2, 22)), -np.cos(np.linspace(np.pi / 2, -np.pi / 2, 22))[1:-1]] * r * .56 * wide]
    q += [decal(b, (c[0], c[2]), lens, r * .05, WHITE), decal(b, (c[0], c[2]), oval(r * .40, r * .46 * min(1, wide + .1)), r * .08, col), decal(b, (c[0], c[2]), oval(r * .10, r * .40 * min(1, wide + .1)), r * .11, VOID)]
    return q


def ray(o, a, r0, r1, w, col, tip=None):
    """光輪からのびる、するどい光の矢。根元に ひし形のふくらみ"""
    t = np.radians(a)
    d = A([np.sin(t), 0, np.cos(t)])
    return grade(gem(tube([o + d * r0, o + d * (r0 + (r1 - r0) * .22), o + d * (r0 + (r1 - r0) * .55), o + d * r1], [w * .5, w, w * .52, .002], n=14, m=10, flat=.5, exact=True), col, .8), lambda p: (col if tip is None else tip, .9 * sm(r0 + (r1 - r0) * .35, r1, np.hypot(p[:, 0] - o[0], p[:, 2] - o[2]))))


def longkey(o, a, r0, r1, col):
    """光輪に差しこまれた、巨大な鍵。歯が外を向く"""
    t = np.radians(a)
    d, u, L = A([np.sin(t), 0, np.cos(t)]), A([np.cos(t), 0, -np.sin(t)]), r1 - r0
    q = [gem(tube([o + d * r0, o + d * (r0 + L * .5), o + d * r1], [.017, .015, .018], n=10, m=10, exact=True), col, .8)]
    for v, w in ((.80, .072), (.94, .095)):
        q.append(gem(tube([o + d * (r0 + L * v), o + d * (r0 + L * v) + u * w * .6, o + d * (r0 + L * v) + u * w], [.014, .015, .012], n=6, m=8, exact=True), col, .7))
    return q + [gem(orb(o + d * r1, (.024, .024, .024), 8, 12), col, .6)]


def arm(s, pts, w, col, cuff):
    """腕1本: 夜の布のそでと、骨のように白い長い手"""
    q = [A(p, float) * [s, 1, 1] for p in pts]
    P, T = melt([tube(q[:3], [w, w * .92, w * 1.35], n=30, m=30, flat=.82, out=(.2 * s, -.7, 1))], .0095, 6, 1700, 12)
    d = q[2] - q[1]
    d /= np.linalg.norm(d)
    g = [grade(k, lambda p: (ABYSS, .6 * sm(.45, .1, np.abs(p[:, 0])))) if i == 2 else k for i, k in enumerate(paint(P, T, col, [(lambda p: (q[2] - p) @ d - .010, VOID), (lambda p: (q[2] - p) @ d - .034, cuff)], 1.1, .22))]
    P, T = melt([tube([q[2] - d * .03, (q[2] + q[3]) / 2, q[3]], [w * .42, w * .34, w * .30], n=20, m=18)], .0065, 5, 700, 12)
    g += [gem((P, T), BONE, .9, .15)]
    e = q[3] - q[2]
    return g + hand(s, q[3], e / np.linalg.norm(e), w * 11.5)


def god(awake):
    FINER[0] = True
    main, fl, eye, shut = [], [], [], []
    ROBE, TRIM = (hexc("1c0c14"), EMBER) if awake else (INKY, GILD)
    # ---- 地にとどかない、長い黒い衣。すそは するどく裂け、中は底のない闇
    ang = lambda p: np.arctan2(p[:, 0], -p[:, 1])
    tear = lambda a, z: 1 + .10 * sm(1.0, .15, z) * np.cos(8 * a + .4) + .05 * sm(.7, .0, z) * np.cos(19 * a + 1)
    prof = [(.03, 1.38), (.115, 1.365), (.185, 1.29), (.225, 1.15), (.235, 1.00), (.262, .82), (.330, .60), (.430, .40), (.520, .27), (.535, .23), (.47, .25), (.25, .36), (.02, .40)]
    P, T = lathe(prof, n=160, depth=.84, k=80, wave=tear)
    P = A(P, float)
    low = sm(.52, .20, P[:, 2])
    P[:, 2] -= low * (.13 + .13 * np.cos(8 * ang(P) + .4) + .06 * np.cos(19 * ang(P) + 1))       # 裂けたすそ
    b = bv(P, T)
    fold = lambda p: np.cos(8 * ang(p) + .4)
    robe = paint(P, T, ROBE, [(lambda p: p[:, 2] - (.245 - .20 * (1 + fold(p)) * .5 - .06 * np.cos(19 * ang(p) + 1)), TRIM)], 1.2, .24)
    main += [grade(g, lambda p: ((hexc("5a0f1c") if awake else ABYSS), .9 * sm(.35, 1.0, fold(p)) * sm(1.2, .5, p[:, 2]))) if i == len(robe) - 1 else g for i, g in enumerate(robe)]
    # 前だれ: 金の経文のような帯
    for w, lift, col in ((.080, .012, TRIM), (.066, .018, VOID if awake else hexc("efe4cf"))):
        z = np.linspace(1.16, .40, 26)
        k = w * np.interp(z, [.40, .62, 1.16], [.30, 1.0, .82])
        main.append(decal(b, (0, .78), np.r_[np.c_[-k[::-1], z[::-1] - .78], np.c_[k, z - .78]], lift, col))
    for i, z in enumerate(np.linspace(1.08, .56, 7)):
        main.append(decal(b, (0, z), keyhole(.0190 if i % 2 else .0150), .024, EMBER if awake else INKY))
    # ---- 肩: 鎧のように張りだす、三重の黒い えり
    for k, (r, z, h, col) in enumerate(((.46, 1.20, .15, ROBE), (.37, 1.29, .16, hexc("3a0c18") if awake else ABYSS), (.27, 1.37, .15, ROBE))):
        w = lambda a, zz: 1 + .16 * np.abs(np.cos(3.5 * a)) ** 3
        P, T = lathe([(r * .38, z + h * .62), (r * .70, z + h * .52), (r, z + h * .10), (r * 1.02, z - .012), (r * .84, z + .02), (r * .42, z + h * .34)], n=120, depth=.74, k=34, wave=w)
        main += paint(P, T, col, [(lambda p, z=z: p[:, 2] - z - .018, TRIM)], 1.1, .24)
    # 胸の鍵穴
    ch = A([0, -.235, 1.185])
    P, T = out(*orb(ch, (.088, .050, .105), 20, 30))
    b2 = bv(P, T)
    main += [gem((P, T), TRIM if not awake else DARKG, 1.0), decal(b2, (0, ch[2] + .02), keyhole(.044), .006, VOID), decal(b2, (0, ch[2] + .02), keyhole(.030), .011, HOT if awake else hexc("b9861f")), decal(b2, (0, ch[2] + .02), keyhole(.016), .016, WHITE if awake else HOT)]
    # ---- 六本の腕。上は天をさし、中はひろげ、下は胸の前でまねく
    if awake:
        A3 = [([(.22, .12, 1.28), (.56, .14, 1.50), (.84, .04, 1.84), (.95, -.08, 2.04)], .072), ([(.25, .0, 1.22), (.54, -.08, 1.26), (.80, -.26, 1.20), (.92, -.42, 1.14)], .078), ([(.23, .0, 1.05), (.46, -.14, .90), (.62, -.34, .74), (.66, -.50, .64)], .072)]
    else:
        A3 = [([(.20, .02, 1.32), (.44, .04, 1.52), (.58, .00, 1.80), (.60, -.05, 1.97)], .066), ([(.25, .0, 1.20), (.50, -.04, 1.12), (.74, -.13, 1.00), (.86, -.21, .95)], .076), ([(.21, -.02, 1.06), (.34, -.17, .92), (.24, -.34, .90), (.12, -.40, .96)], .060)]
    for pts, w in A3:
        for s in (1, -1):
            main += arm(s, pts, w, ROBE, TRIM)
    # ---- 首と、闇の頭
    c = A([0, -.040, 1.640])
    P, T = melt([orb(c + [0, .055, .010], (.176, .165, .235), 30, 40), tube([c + [0, .05, -.10], (0, .02, 1.36)], [.075, .10], n=16, m=22)], .0085, 7, 2600, 12)
    main += [gem((P, T), VOID if awake else INKY, 1.1)]
    # 仮面: 面長で、つるりと白い。表情がない
    P, T = out(*orb(c + [0, -.075, -.004], (.172, .128, .246), 56, 72))
    P = A(P, float)
    P[:, 0] *= 1 - .22 * sm(c[2] - .03, c[2] - .25, P[:, 2])                    # あごを細く
    mask = c + [0, -.075, -.004]
    b = bv(P, T)
    face = [grade(g, lambda p: (BONE2, .8 * sm(.09, .19, np.hypot(p[:, 0], (p[:, 2] - c[2]) * .72)))) for g in paint(P, T, BONE, [], 1.1, .12)]
    marks = []
    for s in (1, -1):
        e = (.074 * s, c[2] + .010)
        if not awake:                                                            # とじた目と、あごまで流れる黒いなみだ
            marks += [brush(b, e, [(-.052 * s, .010), (-.018 * s, -.012), (.022 * s, -.010), (.060 * s, .018)], [.003, .010, .011, .003], .006, VOID, 30)]
            for x, l, w in ((-.016, .150, .0075), (.012, .205, .0100), (.036, .110, .0055)):
                marks.append(brush(b, e, [(x * s, -.014), (x * s * .98, -.014 - l * .5), (x * s * .80, -.014 - l)], [w * .5, w, w * .25], .005, VOID, 30))
            marks.append(brush(b, (e[0], e[1] + .072), [(-.040 * s, -.012), (.004 * s, .014), (.058 * s, .010)], [.002, .0055, .002], .005, ASH, 24))
        else:                                                                    # くりぬかれた目の奥に、赤い光
            hole = np.c_[oval(.050, .058)[:, 0], oval(.050, .058)[:, 1] + .30 * s * oval(.050, .058)[:, 0]]
            marks += [decal(b, e, hole, .005, VOID), decal(b, (e[0], e[1] - .004), oval(.0165, .0165), .010, EMBER), decal(b, (e[0], e[1] - .004), oval(.0075, .0075), .014, WHITE)]
            for x, l, w in ((-.022, .150, .011), (.008, .200, .014), (.034, .120, .008)):
                marks.append(brush(b, e, [(x * s, -.040), (x * s * .95, -.040 - l * .5), (x * s * .75, -.040 - l)], [w * .7, w, w * .25], .0045, VOID, 30))
    lips = ((-.034, .004), (0, -.004), (.034, .004)) if not awake else ((-.046, .020), (0, -.010), (.046, .020))
    marks.append(brush(b, (0, c[2] - .152), list(lips), [.002, .0070 if not awake else .012, .002], .005, BLOOD if not awake else VOID, 24))
    # ひたいの、たての目
    f = (0, c[2] + .130)
    lens = lambda a_, b_: np.c_[np.r_[-np.cos(np.linspace(-np.pi / 2, np.pi / 2, 20)), np.cos(np.linspace(np.pi / 2, -np.pi / 2, 20))[1:-1]] * a_, np.r_[np.linspace(-1, 1, 20), np.linspace(1, -1, 20)[1:-1]] * b_]
    if not awake:
        marks += [decal(b, f, lens(.022, .058), .005, GILD), brush(b, f, [(0, .046), (0, 0), (0, -.046)], [.002, .0052, .002], .009, INKY, 20)]
        for q, w in ((((.050, .235), (.036, .190), (.056, .150), (.044, .118)), .0045), (((.056, .150), (.094, .136), (.112, .104)), .0032)):
            marks.append(brush(b, (0, c[2]), list(q), [w * .4, w, w * .8, w * .3], .004, ASH, 24))
        main += face + marks
    else:
        # 仮面が扉のように割れ、中の大きな目がのぞく
        for s in (1, -1):
            half = []
            for g in face + marks:
                Q = A(g[0], float)
                keep = (Q[g[1]].mean(1)[:, 0] * s) > -1e-4
                if not keep.any():
                    continue
                Q[:, 0] = np.where(Q[:, 0] * s < 0.004, .004 * s, Q[:, 0])
                h = list(g)
                h[0], h[1] = Q, g[1][keep]
                if len(g[2]) == len(g[1]) and np.ndim(g[2]) == 2 and len(g[2]) != len(Q):
                    h[2] = g[2][keep]
                half.append(tuple(h))
            main += moved(half, mask + [.0, .10, .20], A([.128 * s, -.035, .012]), 13 * s, 9 * s)
            z = np.linspace(-.215, .225, 9)                                      # 割れ目のふち: 熱で赤く光る
            rim = [turn(mask + A([.006 * s, -.128 * np.sqrt(max(0, 1 - (v / .246) ** 2)) - .004, v]), mask + [.0, .10, .20], 13 * s, 9 * s) + [.128 * s, -.035, .012] for v in z]
            main.append(gem(tube(rim, [.003, .010, .011, .010, .003], n=26, m=8, exact=True), EMBER, .4))
        P, T = out(*orb(c + [0, -.085, .015], (.118, .100, .150), 40, 54))
        b3, o = bv(P, T), (0, c[2] + .015)
        main += [gem((P, T), hexc("2a0208"), .6)]
        eye += [decal(b3, o, lens(.098, .140), .006, WHITE), decal(b3, o, lens(.090, .100)[:, ::1], .010, HOT), decal(b3, o, oval(.062, .078), .015, EMBER), decal(b3, o, oval(.046, .062), .019, BLOOD), decal(b3, o, lens(.014, .072), .024, VOID), decal(b3, (-.030, o[1] + .038), oval(.013, .017), .030, WHITE)]
        shut.append(brush(b3, o, [(0, .130), (0, 0), (0, -.130)], [.004, .016, .004], .010, EMBER, 30))
    # ---- 冠: のびる七本の刃
    for i in range(7):
        a = -54 + 18 * i
        t = np.radians(a)
        r = c + A([.150 * np.sin(t), .055, .10 + .125 * np.cos(t)])
        l = (.24, .30, .38, .52, .38, .30, .24)[i] * (1.18 if awake else 1)
        d = A([np.sin(t * 1.12), .10, np.cos(t * 1.12)])
        main.append(grade(gem(tube([r - d * .05, r + d * l * .25, r + d * l * .6, r + d * l], [.020, .027, .016, .002], n=18, m=12, flat=.55, exact=True), DARKG if awake else GILD, .9), lambda p: ((EMBER if awake else WHITE), .75 * sm(.2, .60, np.hypot(p[:, 0], p[:, 2] - c[2])))))
    main.append(gem(ring(c + [0, .045, .125], .152, .018, .020, (0, .18, 1), 48, 10, .150), DARKG if awake else GILD, .9))
    # ---- 光輪: 太陽のように大きく、鍵と刃が放射にひろがる
    o, R = A([0, .30, 1.62]), .62
    G1, G2 = (DARKG, BLOOD) if awake else (GILD, GILD2)
    main += [gem(ring(o, R, .046, .030, (0, 1, 0), 110, 10, R), G1, 1.0), gem(ring(o, R * .80, .016, .020, (0, 1, 0), 90, 8, R * .80), G2, .8), gem(ring(o, R * 1.13, .012, .016, (0, 1, 0), 110, 8, R * 1.13), G2, .8)]
    for i in range(24):
        a = 15 * i + 7.5
        if 150 < a < 210:
            continue                                                             # 足もとは あける
        if i % 2:
            main += longkey(o + [0, -.01, 0], a, R * 1.02, R * (1.52 if awake else 1.42), G1)
        else:
            main.append(ray(o, a, R * .84, R * (1.78 if i % 4 == 0 else 1.55) * (1.06 if awake else 1), .036, G1, EMBER if awake else WHITE))
    for i in range(10):
        a = 36 * i
        if a == 180:
            continue
        p = o + A([R * np.sin(np.radians(a)), -.030, R * np.cos(np.radians(a))])
        if awake:
            main += eyeball(p, .078, EMBER, .95)
        else:                                                                    # とじた目
            main.append(gem(orb(p, (.062, .046, .062), 16, 22), GILD2, .9))
            b4 = bv(*out(*orb(p, (.062, .046, .062), 16, 22)))
            main.append(brush(b4, (p[0], p[2]), [(-.040, .006), (0, -.014), (.040, .006)], [.002, .007, .002], .005, VOID, 16))
    # ---- まわりにうかぶ、名前の消えた鍵と、黒いかけら
    for x, y, z, l, a in ((-1.02, -.05, .74, .26, .5), (1.04, .0, .66, .24, -.4), (-.64, -.22, .34, .20, .2), (.70, -.20, .30, .21, -.7)):
        fl += oldkey((x, y, z), l, a, BLOOD if awake else hexc("2b2436"))
    for x, y, z, r in ((-.90, -.12, .42, .026), (.90, -.1, .98, .022), (-1.12, .0, 1.10, .024), (.52, -.32, .16, .026), (-.44, -.34, .12, .020)):
        fl += [gem(orb((x, y, z), (r, r, r * 1.5), 12, 16), HOT if awake else GILD, .4)]
    FINER[0] = False
    return main, eye, shut, fl


def wasure():
    m, _, _, f = god(False)
    return {"wasure": m, "wasure@float": f}


def wasure2():
    m, e, s, f = god(True)
    return {"wasure2": m, "wasure2@eye": e, "wasure2@shut": s, "wasure2@float": f}


def wasurete():
    """忘却の手: 床の闇から のびる、大きな白い手。てのひらに目がある"""
    FINER[0] = True
    main, eye, shut = [], [], []
    ang = lambda p: np.arctan2(p[:, 0], -p[:, 1])
    P, T = lathe([(.02, .02), (.36, .0), (.40, .03), (.30, .13), (.215, .26), (.200, .40), (.245, .53), (.225, .545), (.15, .46), (.02, .42)], n=120, depth=.86, k=56, wave=lambda a, z: 1 + .16 * sm(.30, .02, z) * np.cos(7 * a) + .05 * np.cos(11 * a + 1))
    main += paint(P, T, hexc("1c0c14"), [(lambda p: .500 + .012 * np.cos(9 * ang(p)) - p[:, 2], EMBER), (lambda p: p[:, 2] - .050 - .02 * np.cos(7 * ang(p)), BLOOD)][:1], 1.2, .24)
    w = A([0, 0, 0.])
    for g in hand(1, w, (0, -.10, 1), 1.0):
        g = list(g)
        g[0] = A(g[0], float) * 2.75 + [0, 0, .56]
        main.append(tuple(g))
    P, T = out(*orb((0, -.078, .800), (.108, .050, .108), 26, 36))
    b, o = bv(P, T), (0, .800)
    lens = np.c_[np.r_[np.linspace(-1, 1, 22), np.linspace(1, -1, 22)[1:-1]] * .092, np.r_[np.cos(np.linspace(-np.pi / 2, np.pi / 2, 22)), -np.cos(np.linspace(np.pi / 2, -np.pi / 2, 22))[1:-1]] * .064]
    main.append(gem((P, T), VOID, .7))
    eye += [decal(b, o, lens, .005, WHITE), decal(b, o, oval(.043, .050), .009, EMBER), decal(b, o, oval(.030, .036), .012, BLOOD), decal(b, o, oval(.010, .044), .016, VOID), decal(b, (-.018, .822), oval(.009, .011), .020, WHITE)]
    shut.append(brush(b, o, [(-.090, .006), (-.03, -.020), (.03, -.020), (.090, .006)], [.003, .012, .012, .003], .008, EMBER, 26))
    FINER[0] = False
    return {"wasurete": main, "wasurete@eye": eye, "wasurete@shut": shut}
