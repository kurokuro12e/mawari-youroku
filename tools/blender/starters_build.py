"""最初に選ぶ相棒3体の見本（進化前）と、章ボス。
小さく丸い体・大きな目・短い手足。金の飾り、小さな角や爪は、進化したときに大きく育つ「芽」として付けておく。
返すもの: {部品名: [面のまとまり]}"""
import numpy as np
from mathutils.bvhtree import BVHTree

from chara_parts import INK, hexc
from geo import A, path, spline, sweep
from chara_parts import tri
from youkai_kit import cheek, decal, eyes, flame_mark, gem, melt, orb, oval, out, paint, ring, smile, stroke, tube

GOLD, IVORY = hexc("ffc02e"), hexc("fff3d6")


def bv(P, T):
    return BVHTree.FromPolygons(P.tolist(), T.tolist())


def claws(c, dx, r, col=IVORY, ln=.05, d=(0, -1, -.25), k=(-1, 0, 1)):
    d = A(d) / np.linalg.norm(d)
    return [gem(tube([A(c) + [dx * i, abs(i) * r * .5, 0], A(c) + [dx * i, abs(i) * r * .5, 0] + d * ln * .6, A(c) + [dx * i, abs(i) * r * .5, -.0] + d * ln], [r, r * .72, .003], n=4, m=6), col, .8) for i in k]


def curl_mark(c, d, q, turns=1.7):
    """巻き毛のうず。丸い毛の表面に沿わせる"""
    x = np.cross([0, 0, 1.], d)
    x = x / np.linalg.norm(x)
    y = np.cross(d, x)
    k = np.linspace(0, 1, 26)
    r, a = q * (.10 + .62 * k), k * turns * 2 * np.pi - 1.2
    p = c + x * (r * np.cos(a))[:, None] + y * (r * np.sin(a))[:, None] + d * (np.sqrt(q * q - r * r) * .97)[:, None]
    return gem(tri(sweep(p, d, .013 * np.minimum(1, (1.05 - k) * 4), .012, 4)), hexc("b9f05a"), 0)


def blade(root, tip, w, cols, bend=(0, 0, 0), cuts=(.42, .74), flat=.22, out_=(0, -1, 0), line=1.0):
    """羽1枚。根元から先へ、3色に塗り分ける"""
    a, b = A(root, float), A(tip, float)
    L = np.linalg.norm(b - a)
    P, T = out(*tube([a, (a + b) / 2 + A(bend), b], [w * .55, w, w * .86, .005], n=7, m=7, flat=flat, out=out_, exact=True))
    k = lambda p: (p - a) @ (b - a) / L / L
    return paint(P, T, cols[0], [(lambda p: cuts[1] - k(p), cols[2]), (lambda p: cuts[0] - k(p), cols[1])], line, .2)


def kazenushi():
    """大風のヌシ（第一章のボス）: 胸の大ぶくろに風をためこむ、嵐の怪鳥。
    広げた翼・金の大角とくちばし・大きな鉤爪で、遠くからでも分かる影にする。姿は承認前"""
    # 嵐の空の色: 深い青と青灰に、白と金を差す（作者の指示・2026-12-30）
    NAVY, DARK, STEEL, SNOW, SKY, WHITE = hexc("2b4a86"), hexc("16264c"), hexc("7d97ba"), hexc("f3f8ff"), hexc("a9dcf2"), hexc("ffffff")
    AMBER, SLATE = hexc("d9921f"), hexc("5d6c86")
    S = [orb((0, .10, .640), (.330, .300, .390), 14, 22), orb((0, -.120, 1.090), (.250, .250, .205), 12, 20), tube([(0, .06, .86), (0, -.05, 1.04)], [.250, .220], n=6, m=16)]
    for s in (1, -1):
        S += [orb((.300 * s, .07, .880), (.190, .180, .190), 10, 16), tube([(.32 * s, .08, .90), (.560 * s, .11, 1.080), (.800 * s, .07, 1.230)], [.150, .115, .100], n=10, m=12), orb((.820 * s, .055, 1.235), (.115, .115, .110), 8, 12),
              orb((.260 * s, .020, .350), (.180, .200, .200), 10, 16), tube([(.280 * s, .0, .26), (.310 * s, .01, .10)], [.095, .080], n=6)]
    P, T = melt(S, .0180, 9, 3400)
    b = bv(P, T)
    main = paint(P, T, NAVY, [
        (lambda p: p[:, 2] - .195, SLATE),
        (lambda p: np.where((p[:, 2] > .98) & (np.abs(p[:, 0]) < .34) & (p[:, 1] < -.10), (p[:, 0] / .225) ** 2 + ((p[:, 2] - 1.110) / .115) ** 2 - 1, 1.), DARK)], 1.2, .2)
    for s in (1, -1):
        # ---- 翼: うしろに長い風切り羽、手前に短いおおい羽
        arm = path([(.34 * s, .12, .88), (.560 * s, .13, 1.080), (.800 * s, .10, 1.230)], 40)
        for t, ang, ln, w in ((1.0, 72, .52, .085), (1.0, 47, .60, .095), (.98, 22, .62, .100), (.92, -2, .60, .100), (.80, -26, .58, .100), (.64, -47, .56, .100), (.46, -64, .52, .095), (.26, -78, .46, .090)):
            r = arm[int(t * 39)] + A([0, .045, 0])
            d = A([np.cos(np.radians(ang)) * s, .10, np.sin(np.radians(ang))])
            main += blade(r, r + d * ln, w, (NAVY, STEEL, SNOW), bend=(0, .03, .03), cuts=(.40, .73), line=1.1)
        for t, ang, ln, w in ((.98, 34, .27, .070), (.92, 4, .29, .075), (.76, -24, .30, .078), (.56, -48, .30, .078), (.34, -68, .28, .075)):
            r = arm[int(t * 39)] - A([0, .030, 0])
            d = A([np.cos(np.radians(ang)) * s, .0, np.sin(np.radians(ang))])
            main += blade(r, r + d * ln, w, (DARK, DARK, GOLD), cuts=(.40, .66), flat=.3)
        # 翼の先の大きな鉤爪と、金の腕輪
        for q, (dx, dz) in enumerate(((.10, .235), (.225, .150), (.235, -.010))):
            c = A([.830 * s, -.030, 1.250])
            main.append(gem(tube([c + [dx * .25 * s, 0, dz * .25], c + [dx * .8 * s, -.075, dz * .75], c + [dx * 1.12 * s, -.155, dz * .62]], [.050, .042, .004], n=6, m=7), IVORY, 1.1))
        main += [gem(ring((.640 * s, .105, 1.135), .122, .030, .050, (.80 * s, -.08, .55), 11, 6), GOLD, 1.1), gem(orb((.625 * s, -.040, 1.120), (.042, .030, .048), 5, 7), SKY, .8)]
        # ---- 肩の金のよろい
        main += [gem(tube([(.17 * s, -.02, .985), (.300 * s, -.020, 1.065), (.440 * s, -.020, 1.040), (.500 * s, -.020, .910)], [.050, .135, .140, .020], n=8, m=8, flat=.45, out=(.3 * s, -.4, 1)), GOLD, 1.1),
                 gem(tube([(.340 * s, -.02, 1.110), (.390 * s, .0, 1.230), (.380 * s, .02, 1.330)], [.048, .036, .004], n=5, m=6), IVORY, 1.0)]
        # ---- 金の大角
        main += [gem(tube([(.140 * s, -.080, 1.225), (.310 * s, -.040, 1.330), (.420 * s, .0, 1.490), (.350 * s, -.040, 1.690)], [.078, .080, .058, .005], n=10, m=8), GOLD, 1.2), gem(ring((.262 * s, -.050, 1.297), .078, .018, .024, (.85 * s, .2, .55), 10, 5), SNOW, .8)]
        # ほほのとげ羽
        main += blade((.190 * s, -.110, 1.060), (.420 * s, .0, 1.120), .060, (STEEL, STEEL, WHITE), cuts=(.3, .62), flat=.4) + blade((.180 * s, -.110, 1.000), (.360 * s, -.02, .960), .050, (STEEL, STEEL, WHITE), cuts=(.3, .62), flat=.4)
        # ---- 足: 金の足輪と、地面をつかむ大きな爪
        main += [gem(ring((.300 * s, .005, .190), .096, .028, .040, (0, 0, 1), 11, 6), GOLD, 1.0)]
        for a in (-34, 0, 34):
            t = np.radians(a)
            f, d = A([.310 * s, .0, .065]), A([np.sin(t), -np.cos(t), 0])
            main += [gem(tube([f, f + d * .13 + [0, 0, .020], f + d * .225], [.066, .064, .050], n=6, m=8), SLATE, 1.0), gem(tube([f + d * .205 + [0, 0, .012], f + d * .300 + [0, 0, .030], f + d * .385 + [0, 0, -.050]], [.050, .044, .004], n=6, m=7), IVORY, 1.1)]
        # もも羽
        for x, y, z in ((.300, -.130, .420), (.400, -.03, .400), (.190, -.150, .390)):
            main += blade((x * s, y, z), (x * 1.08 * s, y - .025, z - .200), .070, (NAVY, STEEL, STEEL), flat=.45)
    # ---- 頭: 大きく開いた鉤のくちばし・牙・にらむ目
    main += [gem(tube([(0, -.270, 1.120), (0, -.430, 1.130), (0, -.570, 1.060), (0, -.590, .915)], [.098, .104, .074, .005], n=10, m=8, flat=.95), GOLD, 1.2),
             gem(tube([(0, -.250, 1.000), (0, -.390, .955), (0, -.485, .945)], [.110, .084, .010], n=6, m=8, flat=.45), AMBER, 1.0), gem(orb((0, -.330, 1.030), (.092, .110, .048), 6, 10), hexc("5a0f2e"), .6)]
    for s in (1, -1):
        for y, z, h in ((-.365, 1.050, .105), (-.465, 1.040, .085)):
            main.append(gem(tube([(.092 * s * (1 if y > -.4 else .78), y, z), (.098 * s * (1 if y > -.4 else .78), y - .010, z - h * .6), (.088 * s * (1 if y > -.4 else .78), y - .005, z - h)], [.026, .020, .003], n=4, m=6), WHITE, .8))
        c = (.158 * s, 1.128)
        o = A([(-.066 * s, -.030), (-.020 * s, -.056), (.044 * s, -.040), (.066 * s, .066), (-.004 * s, .030)]) * 1.22
        main += [decal(b, c, o * 1.28, .010, INK), decal(b, c, o, .014, hexc("fffbe0")), decal(b, (c[0] + .008 * s, c[1] - .012), oval(.021, .038), .019, hexc("f59a00"))]
        main.append(gem(tube([(.050 * s, -.375, 1.172), (.150 * s, -.350, 1.232), (.275 * s, -.240, 1.325)], [.024, .038, .005], n=6, m=6), GOLD, 1.0))
    # ---- 風のとさか: 白から水色へ、後ろに流れる
    for x, z, e, w in ((0, 1.24, (0, .10, 1.74), .085), (.085, 1.23, (.150, .16, 1.62), .075), (-.085, 1.23, (-.150, .16, 1.62), .075), (0, 1.16, (0, .42, 1.52), .095), (.10, 1.12, (.20, .42, 1.34), .085), (-.10, 1.12, (-.20, .42, 1.34), .085)):
        main += blade((x, -.02, z), e, w, (STEEL, SKY, WHITE), cuts=(.30, .66), flat=.5, bend=(0, -.03, .05))
    # ---- 背中のおおい羽
    for x, z, ln in ((-.20, .90, .30), (.20, .90, .30), (0, .93, .36), (-.11, .74, .28), (.11, .74, .28)):
        main += blade((x, .345, z), (x * 1.35, .455, z - ln), .098, (DARK, STEEL, GOLD), cuts=(.45, .74), out_=(0, 1, .2), flat=.3)
    # ---- 首の金輪、尾羽
    main += [gem(ring((0, -.010, .960), .255, .034, .046, (0, -.30, 1), 18, 6, .235), GOLD, 1.0)]
    for a, ln in ((-50, .62), (-25, .72), (0, .78), (25, .72), (50, .62)):
        t = np.radians(a)
        main += blade((np.sin(t) * .08, .32, .50), (np.sin(t) * ln, .62, .50 - np.cos(t) * ln * .52), .105, (NAVY, STEEL, SNOW), out_=(0, .7, .7), bend=(0, .06, .05))
    # ---- 胸の大ぶくろ。吸いこむとふくらむので、別の部品にする
    P, T = out(*orb((0, -.250, .650), (.290, .215, .270), 16, 30))
    sac = paint(P, T, hexc("c4e6f5"), [(lambda p: p[:, 2] - .500 - .35 * np.abs(p[:, 0]), hexc("f4fbff"))], 1.2, .2)
    x, z = A([1., 0, 0]), A([0, 0, 1.])
    k = np.linspace(0, 1, 30)
    r, a = .020 + .125 * k, k * 2.1 * 2 * np.pi - .6
    u, v = r * np.cos(a), .665 + r * np.sin(a)
    y = -.250 - .215 * np.sqrt(np.clip(1 - (u / .290) ** 2 - ((v - .650) / .270) ** 2, 0, 1)) - .002
    sac.append(gem(tri(sweep(np.c_[u, y, v], [0, -1, 0], .020 * np.minimum(1, (1.06 - k) * 4), .014, 6)), hexc("4a86c4"), 0))
    return {"kazenushi": main, "kazenushi@sac": sac}
