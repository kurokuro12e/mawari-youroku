"""ワスレ（さいごの敵）: 名前をわすれられた、鐘の形の妖。
白い仮面のひび、夜のようなすそ、割れた輪、さびた鍵のすだれ。こわいけれど、さびしそうに見せる。前 -Y、上 +Z"""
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


def wasure():
    FINER[0] = True
    main, fl = [], []
    # ---- 鐘の形の衣。すそは夜の海のように波うち、ひだが深い
    fold = lambda a, z: 1 + .085 * sm(.95, .10, z) * np.cos(9 * a + .6) + .035 * sm(.6, .0, z) * np.cos(17 * a)
    prof = [(.03, 1.30), (.13, 1.285), (.215, 1.20), (.270, 1.06), (.310, .88), (.360, .68), (.440, .47), (.545, .30), (.640, .205), (.655, .165), (.590, .175), (.35, .24), (.02, .27)]
    P, T = lathe(prof, n=150, depth=.86, k=74, wave=fold)
    b = bv(P, T)
    ang = lambda p: np.arctan2(p[:, 0], -p[:, 1])
    robe = paint(P, T, NIGHT, [(lambda p: p[:, 2] - .262 - .030 * np.cos(9 * ang(p) + .6), HEM), (lambda p: p[:, 2] - .300 - .030 * np.cos(9 * ang(p) + .6), OLD)], 1.2, .22)
    main += [grade(g, lambda p: (DUSK, .85 * sm(.45, 1.15, p[:, 2]))) if i == len(robe) - 1 else g for i, g in enumerate(robe)]
    # えり: 月の色の二重のえりと、ほつれた肩かけ
    cape = lambda a, z: 1 + .10 * sm(1.16, .86, z) * np.cos(7 * a) ** 2
    P, T = lathe([(.150, 1.300), (.215, 1.262), (.295, 1.150), (.372, 1.010), (.418, .895), (.408, .880), (.330, .985), (.20, 1.16)], n=130, depth=.88, k=46, wave=cape)
    main += [grade(g, lambda p: (NIGHT, .55 * sm(1.0, 1.25, p[:, 2]))) if i else g for i, g in enumerate(paint(P, T, hexc("6a4cb8"), [(lambda p: p[:, 2] - .912 - .02 * np.cos(14 * ang(p)), OLD)], 1.1, .2))]
    b = bv(P, T)
    # ---- 胸の鍵穴。青い光がもれている
    main += [decal(b, (0, 1.095), keyhole(.074), .012, OLD), decal(b, (0, 1.093), keyhole(.058), .018, hexc("123a78")), decal(b, (0, 1.093), keyhole(.044), .023, GLOW), decal(b, (0, 1.090), keyhole(.024), .028, CORE)]
    for i, (r, z, col) in enumerate(((.205, 1.262, MOON), (.172, 1.302, PALE))):
        main.append(gem(ring((0, -.010, z), r, .026, .030, (0, -.20, 1), 54, 10, r * .92), col, 1.0))
    # ---- 長いそでと、白い手
    for s in (1, -1):
        q = [A(p) * [s, 1, 1] for p in ((.235, .0, 1.115), (.420, -.035, 1.060), (.590, -.110, .930), (.700, -.190, .800))]
        P, T = melt([tube(q, [.100, .098, .128, .165], n=34, m=34, flat=.80, out=(.2 * s, -.7, 1))], .0095, 6, 2600, 12)
        d = q[3] - q[2]
        d /= np.linalg.norm(d)
        main += [grade(g, lambda p: (DUSK, .7 * sm(.35, .0, np.abs(p[:, 0]) - .2))) if i == 2 else g for i, g in enumerate(paint(P, T, NIGHT, [(lambda p: (q[3] - p) @ d - .004, HEM), (lambda p: (q[3] - p) @ d - .040, OLD)], 1.1, .22))]
        for o, l in ((-.10, .26), (0, .34), (.09, .24)):                         # そで口から たれる、ほつれた布
            r = q[3] + A([o * .7, .055, -.060])
            main += [gem(tube([r, r + A([.03 * s, .03, -l * .5]), r + A([-.02 * s, .05, -l])], [.050, .038, .004], n=20, m=14, flat=.28), DUSK, .9)]
        main += hand(s, q[3] + d * .03, d * [1, 1, .72] + A([.0, -.42, .10]), 1.05)
    # ---- 頭: 夜の色の ずきんと、白い丸い仮面
    c = A([0, -.030, 1.500])
    S = [orb(c + [0, .035, .015], (.262, .235, .270), 30, 44), tube([c + [0, .05, .20], c + [.02, .10, .35], c + [.12, .17, .44], c + [.235, .20, .385]], [.150, .092, .050, .010], n=30, m=26), tube([c + [0, .06, -.12], (0, .03, 1.27)], [.180, .150], n=10, m=26)]
    P, T = melt(S, .0088, 9, 5200, 14)
    main += [grade(g, lambda p: (DUSK, .8 * sm(1.45, 1.95, p[:, 2]))) for g in paint(P, T, NIGHT, [], 1.2, .22)]
    main.append(gem(orb(c + [.245, .20, .375], (.030, .030, .030), 14, 20), OLD, .8))
    P, T = out(*orb(c + [0, -.105, -.004], (.222, .165, .232), 44, 64))
    P = A(P, float)
    b = bv(P, T)
    main += [grade(g, lambda p: (PALE, .75 * sm(.10, .24, np.hypot(p[:, 0], p[:, 2] - c[2])))) for g in paint(P, T, MOON, [], 1.1, .13)]
    main.append(gem(ring(c + [0, -.085, -.004], .226, .017, .020, (0, 1, 0), 64, 10, .236), OLD, .9))
    # 仮面のひび（右のひたいから目へ）と、ほおの しずくの印
    for q, w in ((((.135, .185), (.100, .140), (.118, .100), (.088, .062)), .0062), (((.110, .118), (.150, .098), (.175, .108)), .0045), (((.100, .140), (.062, .150), (.045, .172)), .0042)):
        main.append(brush(b, (0, c[2]), list(q), [w * .4, w, w * .8, w * .3], .003, CRACK, 24))
    # ---- 目: 左右の鍵穴。ふしめがちで、さびしい
    eye, shut = [], []
    for s in (1, -1):
        e = (.088 * s, c[2] - .002)
        k = lambda r: keyhole(r) @ A([[np.cos(.20 * s), -np.sin(.20 * s)], [np.sin(.20 * s), np.cos(.20 * s)]])
        eye += [decal(b, e, k(.0400), .006, hexc("1a0f38")), decal(b, (e[0], e[1] - .002), k(.0290), .010, hexc("2f7fd0")), decal(b, (e[0], e[1] - .004), k(.0200), .013, GLOW), decal(b, (e[0] - .006, e[1] + .010), oval(.0085, .0095), .016, CORE)]
        shut.append(brush(b, e, [(-.046, .004), (-.018, -.020), (.018, -.020), (.046, .004)], [.004, .009, .009, .004], .008, hexc("1a0f38"), 24))
        main.append(brush(b, (e[0], e[1] + .062), [(-.044 * s, .022), (0, .012), (.046 * s, -.014)], [.003, .010, .010, .003], .005, CRACK, 24))      # 八の字のまゆ
        main += [decal(b, (.093 * s, c[2] - .128), np.c_[oval(.014, .020)[:, 0] * np.clip(1 - 26 * np.maximum(oval(.014, .020)[:, 1], 0), .12, 1), oval(.014, .026)[:, 1]], .005, TEAR)]
    main.append(brush(b, (0, c[2] - .148), [(-.026, -.008), (0, .004), (.026, -.008)], [.003, .0065, .003], .005, CRACK, 20))                               # 小さな口
    # ---- 背中の、割れた大きな輪。六つ輪の かたわれ
    o, R = A([0, .275, 1.36]), .60
    for a0, a1 in ((14, 70), (80, 148), (160, 214), (232, 292), (304, 362)):
        t = np.radians(np.linspace(a0, a1, 30))
        j = 1 + .012 * np.sin(a0)
        q = np.c_[o[0] + R * j * np.sin(t), np.full(30, o[1]), o[2] + R * j * np.cos(t)]
        main.append(grade(gem(tube(q, [.016, .040, .042, .040, .016], n=30, m=14, exact=True), OLD, 1.0), lambda p: (RUST, .85 * (.5 + .5 * np.sin(23 * p[:, 0] + 17 * p[:, 2])))))
    for i, a in enumerate((42, 114, 187, 262, 333)):
        t = np.radians(a)
        p = o + A([R * np.sin(t), -.012, R * np.cos(t)])
        main += [gem(orb(p, (.062, .050, .062), 16, 24), RUST2, .9), gem(orb(p + [0, -.034, 0], (.036, .024, .036), 12, 18), GLOW if i == 1 else hexc("3a3158"), .5)]
    # ---- 腰まわりに、さびた鍵の すだれ
    for i in range(11):
        a = np.radians(-150 + 30 * i)
        r = .415 + .018 * (i % 2)
        x, y, z = r * np.sin(a), -r * .86 * np.cos(a), .70 - .055 * (i % 2)
        if abs(x) < .06 and y < 0:
            continue
        main += [gem(tube([(x * .82, y * .82, .800), (x * .97, y * .97, z + .06), (x, y, z + .02)], [.007, .007, .007], n=10, m=8), OLD, .6)] + oldkey((x * 1.05, y * 1.05, z - .01), .175 + .02 * (i % 3), a + .3 * (-1) ** i, RUST if i % 3 else hexc("8a6a3a"))
    # ---- まわりを ただよう、名前の消えた鍵と 青い灯
    for x, y, z, l, a in ((-.74, -.05, 1.62, .24, .5), (.80, .05, 1.50, .22, -.4), (-.86, .10, .62, .20, .2), (.88, -.02, .50, .21, -.7)):
        fl += oldkey((x, y, z), l, a, hexc("241a3e"))
    for x, y, z, r in ((-.60, -.12, 1.90, .034), (.58, .0, 1.92, .028), (-.93, .0, 1.18, .030), (.98, .02, .98, .034)):
        fl += [gem(orb((x, y, z), (r, r, r * 1.35), 14, 20), GLOW, .4), gem(orb((x, y - r * .7, z - r * .2), (r * .5, r * .5, r * .7), 10, 14), CORE, 0)]
    FINER[0] = False
    return {"wasure": main, "wasure@eye": eye, "wasure@shut": shut, "wasure@float": fl}
