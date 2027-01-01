"""野で出会う妖7系統（作者が採用した系統の絵の感じを、なめらかな立体に）
風: カゼコウモリ→オオダコバット / 電気: デンチウナギ→ボルトデンデン / 食べもの: カレバク→マハラバク / 氷: カキグマ→コオリヤマ
進化なし: ドングリン（木）、コゼニガニ（金）、カギッチョ（ふしぎ）"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import FIRE, brush, drum, fire, glare, grade, grin, limb, shell, spot, toes, warp
from geo import A, nrm, sm
from starters_build import bv
from yo_parts import WHITE, around, coil, drop, round_eyes, splash, trace, turn, waves
from youkai_kit import stroke, FINE, soft, FINER, cheek, decal, gem, melt, orb, oval, out, paint, tube

RED, GOLD, BRASS, WOOD, CREAM, PINK = hexc("e0402e"), hexc("ffc93c"), hexc("d9a040"), hexc("a8703e"), hexc("fff0d2"), hexc("ff9a92")
STEEL, DARK, MOUTH = hexc("b4bccb"), hexc("3a3444"), hexc("8c2a33")


# ---- 共通の部品
def lathe(prof, c=(0, 0, 0), n=48, depth=1., k=0, wave=None):
    """ろくろ: [(半径, 高さ)] を回した形。k を入れると、かどをならして細かくする。wave(角度, 高さ) で半径を波うたせる"""
    q = A(prof, float)
    if k:
        u = np.linspace(0, 1, k)
        q = np.c_[[np.interp(u, np.linspace(0, 1, len(q)), q[:, i]) for i in (0, 1)]].T
        for _ in range(2):
            q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    f = (lambda z: 1) if wave is None else (lambda z: wave(a, z))
    return out(*tri([np.c_[c[0] + r * f(z) * np.sin(a), c[1] - r * f(z) * np.cos(a) * depth, np.full(n, c[2] + z)] for r, z in q]))


def spike(a, b, r, col, line=.9, bend=(0, 0, 0), flat=1., out_=(0, -1, 0), tip=.004, n=12, m=14, tone=.2):
    """角・牙・とげ: 根元からなめらかに細くなる"""
    a, b = A(a, float), A(b, float)
    return gem(out(*tube([a, (a + b) / 2 + A(bend), b], [r, r * .68, tip], n=n, m=m, flat=flat, out=out_, exact=True)), col, line, tone)


def bolt(c, s, col=hexc("ffe14a"), a=0., y=0.):
    """いなずま"""
    q = A([(.16, 1), (-.22, .18), (.20, .10), (-.16, -1)]) * s
    u = np.linspace(0, 1, 5)[:-1]
    P = np.vstack([q[i] + (q[i + 1] - q[i]) * u[:, None] for i in range(3)] + [q[3:]])
    P = np.c_[P[:, 0] * np.cos(a) - P[:, 1] * np.sin(a), 0 * P[:, 0], P[:, 0] * np.sin(a) + P[:, 1] * np.cos(a)] + A([c[0], y, c[1]])
    return [gem(tube(P, [s * .10, s * .20, s * .17, s * .02], n=26, m=10, exact=True, flat=.55), col, .8, .12)]


def web(C, E, bow, col, th=.008, zones=(), line=1.0):
    """つばさの膜: ふちの点 E（x,z の輪）と、まん中 C から。bow(x, z) で奥ゆき"""
    E, C = A(E, float), A(C, float)
    def ring(r, s):
        q = C + (E - C) * r
        return np.c_[q[:, 0], bow(q[:, 0], q[:, 1]) + s * th * (1 if r < .97 else .3), q[:, 1]]
    R = [.03, .25, .5, .75, .92, 1.]
    P, T = out(*tri([ring(r, -1) for r in R] + [ring(r, 1) for r in R[::-1]]))
    return paint(P, T, col, list(zones), line, .16)


def scallop(F, k=.16, n=9, c=(0, 0)):
    """指先と指先の間を、内がわへ弧にする"""
    F, E = A(F, float), []
    u = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(len(F) - 1):
        a, b = F[i], F[i + 1]
        m = (a + b) / 2
        m = m + (A(c) - m) * k * 2
        E.append((1 - u) ** 2 * a + 2 * u * (1 - u) * m + u ** 2 * b)
    return np.vstack(E)


def batwing(s, sh, wr, tips, low, bow, col, bone, r, zones=(), k=.16):
    """こうもりの翼。sh: 肩, wr: 手首, tips: 指先（上から）, low: 体のわき"""
    m = lambda q: (q[0] * s, q[1])
    c = A([m(wr), m(low), m(tips[1])]).mean(0)
    top = np.linspace(m(sh), m(wr), 7, endpoint=False)
    lead = np.linspace(m(wr), m(tips[0]), 8, endpoint=False)
    E = np.vstack([top, lead, scallop([m(t) for t in tips] + [m(low)], k, 9, c), np.linspace(m(low), m(sh), 5, endpoint=False)])
    R = web(c, E, bow, col, zones=zones)
    p = lambda q: A([q[0], bow(A([q[0]]), A([q[1]]))[0], q[1]])
    line_ = lambda a, b: [p(A(a) + (A(b) - A(a)) * u) for u in np.linspace(0, 1, 6)]
    R += [gem(tube(line_(m(sh), m(wr)), [r * 1.25, r * 1.05, r * 1.15], n=10, m=10, exact=True), bone, .9)] + [gem(tube(line_(m(wr), m(t)), [r, r * .72, r * .30], n=12, m=9, exact=True), bone, .8) for t in tips]
    R += [gem(orb(p(m(wr)), (r * 1.4,) * 3, 9, 12), bone, .6), spike(p(m(wr)), p(m((wr[0] * 1.01, wr[1] + r * 5))), r * .9, CREAM, .8)]
    return R


def mouth(b, z, w, h, tongue=hexc("ff8886"), teeth=0., x=0.):
    """にっこり開いた口"""
    u = np.linspace(-1, 1, 41)
    top = lambda q: w * .22 * np.abs(q) ** 2
    R = [decal(b, (x, z), np.vstack([np.c_[u * w, top(u)], np.c_[u * w, top(u) - h * (1 - np.abs(u) ** 2.4) ** .75][::-1][1:-1]]), .006, MOUTH, rings=5), decal(b, (x, z - h * .72), oval(w * .52, h * .26, 24), .010, tongue, rings=2)]
    R.append(brush(b, (x, z), [(-w * 1.05, top(1.05)), (-w * .4, top(.4)), (w * .4, top(.4)), (w * 1.05, top(1.05))], [.003, .0055, .0055, .003], .010, INK, 25))
    if teeth:
        for s in (1, -1):
            R.append(decal(b, (x + s * w * .55, z + top(.55)), A([(-teeth * .55, .001), (0, .002), (teeth * .55, .001), (teeth * .25, -teeth * .9), (0, -teeth * 1.4), (-teeth * .25, -teeth * .9)]), .012, WHITE, rings=2))
    return R


def smile(b, z, w, up=.012, x=0.):
    return [brush(b, (x, z), [(-w, up), (-w * .5, -.003), (0, -.007), (w * .5, -.003), (w, up)], [.003, .0052, .0056, .0052, .003], .008, INK, 33)]


def along(q, rad, n=160):
    """管にそった場所しらべ: 点 → (道のり 0〜1, 道の中心からのずれ / 太さ)"""
    from geo import path
    C = path(q, n)
    r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rad)), rad)

    def f(p):
        i = np.argmin(((p[:, None] - C[None]) ** 2).sum(2), 1)
        g = np.gradient(C, axis=0)[i]                                # いちばん近い点の前後にもずらして、色の境目をなめらかに
        L = np.linalg.norm(g, axis=1)[:, None]
        k = np.clip(((p - C[i]) * g).sum(1)[:, None] / L ** 2, -.5, .5)
        return (i + k[:, 0]) / (n - 1), (p - C[i] - g * k) / r[i][:, None]
    return C, r, f


def steam(c, r, col=hexc("ffffff"), s=1):
    c = A(c, float)
    P, T = melt([orb(c, (r, r * .7, r * .85), 12, 18), orb(c + [r * .8 * s, 0, r * .25], (r * .7, r * .55, r * .65), 10, 16), orb(c + [r * .1 * s, 0, r * .75], (r * .72, r * .55, r * .66), 10, 16)] + limb([c + [0, 0, -r * .5], c + [-r * .4 * s, 0, -r * 1.3], c + [r * .1 * s, 0, -r * 2.1]], [r * .5, r * .32, r * .07], 12, 12), r * .12, 6, 520, 10)
    return paint(P, T, col, [], .8, .08)


def leaf(a, b, w, col, vein, up=(0, -.5, 1)):
    a, b = A(a, float), A(b, float)
    P, T = out(*tube([a, a + (b - a) * .35 + [0, 0, .012], a + (b - a) * .7 + [0, 0, .010], b], [w * .25, w, w * .82, .004], n=18, m=18, flat=.24, out=up, exact=True))
    d = nrm(b - a)
    side = nrm(np.cross(d, A(up, float)))
    return paint(P, T, col, [(lambda p: np.abs((p - a) @ side) - w * .07, vein)], .95, .14)


# ---- 風: たことこうもり
def kite(c, r, tilt, cols, wood, tail=(), face=True):
    """六色だこ。ひし形の布に、竹の骨。c はまん中"""
    c = A(c, float)
    k = A([(0, 1.12), (.86, .18), (0, -1.12), (-.86, .18)]) * r
    u = np.linspace(0, 1, 10, endpoint=False)[:, None]
    E = np.vstack([k[i] + (k[(i + 1) % 4] - k[i]) * u + ((k[i] + k[(i + 1) % 4]) * -.10) * (u * (1 - u)) * 2 for i in range(4)])
    bow = lambda x, z: .30 * np.abs(x) ** 2 / r - .02
    zn = [(lambda p: np.hypot(p[:, 0], p[:, 2] - .02 * r) - r * .30, cols[4]), (lambda p: np.maximum(p[:, 0], .18 * r - p[:, 2]), cols[0]), (lambda p: np.maximum(-p[:, 0], .18 * r - p[:, 2]), cols[1]), (lambda p: np.maximum(p[:, 0], p[:, 2] - .18 * r), cols[2])]
    R = web((0, 0), E, bow, cols[3], .006, zn, 1.1)
    b = bv(np.vstack([q[0] for q in R[:1]]), R[0][1])
    for q in ([(0, 1.18), (0, -1.18)], [(-.92, .18), (.92, .18)]):
        v = np.linspace(q[0], q[1], 14) * r
        for d in (-.012, .012):
            R.append(gem(tube(np.c_[v[:, 0], bow(v[:, 0], v[:, 1]) + d, v[:, 1]], [r * .030, r * .030], n=14, m=8, exact=True), wood, .7))
    if face:                                                            # まん中の、うずの目玉
        a = np.linspace(0, 5 * np.pi, 46)
        for d in (-1, 1):
            q = np.linspace(.03, .22, 46) * r
            R.append(gem(tube(np.c_[q * np.cos(a), bow(q * np.cos(a), 0) + d * .009, q * np.sin(a) + .02 * r], [r * .018, r * .022, r * .018], n=46, m=6, exact=True), cols[5], 0))
    for x0, z0, x1, z1, col in tail:                                      # しっぽのリボン
        v = np.linspace(0, 1, 26)
        R.append(gem(tube(np.c_[x0 + (x1 - x0) * v + .10 * r * np.sin(8 * v) * v, .02 + .05 * r * np.cos(7 * v) * v, z0 + (z1 - z0) * v], [r * .075, r * .085, r * .080, r * .03], n=26, m=10, exact=True, flat=.22), col, .8))
    R = turn(R, A([0, 0, 0]), 0, tilt[0]) if tilt[0] else R
    R = turn(R, A([0, 0, 0]), 1, tilt[1])
    return [(A(q[0]) + c, *q[1:]) for q in R]


KITE = (hexc("e8483a"), hexc("ffcf52"), hexc("3f7fd0"), hexc("fff3dc"), hexc("fff3dc"), hexc("e8483a"))


def kazekomori():
    FUR, WING, BONE = hexc("65548e"), hexc("8a58cc"), hexc("4a3a70")
    FINER[0] = True
    c = A([0, 0, .330])
    S = [orb(c, (.172, .155, .162), 22, 32), orb(c + [0, .010, -.090], (.125, .115, .110), 16, 24)]
    for s in (1, -1):
        S += [tube([c + [.080 * s, .010, .115], c + [.125 * s, .005, .200], c + [.165 * s, .005, .300]], [.062, .058, .008], n=18, m=18, flat=.55, out=(.2 * s, -1, 0))]
        S += limb([c + [.062 * s, -.01, -.150], c + [(.078 if s > 0 else .070) * s, -.045, -.205]], [.040, .030], 10, 14)
        for d in (-.018, .018):                                          # 足の指
            S += limb([c + [(.074 * s) + d * .6, -.045, -.205], c + [(.074 * s) + d * 1.3, -.088, -.220]], [.020, .013], 8, 12)
        for dz, l in ((-.030, .050), (.018, .042)):                      # ほほの毛
            S += limb([c + [.140 * s, -.010, dz], c + [(.165 + l * .5) * s, -.004, dz - .006], c + [(.165 + l) * s, .004, dz + .018]], [.036, .022, .005], 12, 12)
    for x, l, k in ((0, .088, .040), (-.030, .060, .028), (.034, .056, .028)):      # 前がみ
        S += limb([c + [x, -.045, .145], c + [x * 1.5 + .004, -.090, .190], c + [x * 2.4 + .034, -.075, .165 + l]], [k, k * .66, .006], 12, 12)
    P, T = melt(S, .0068, 7, 4600, 14)
    b = bv(P, T)
    main = paint(P, T, FUR, [(lambda p: np.where((p[:, 1] < .004) & (p[:, 2] > c[2] + .155), np.abs(np.abs(p[:, 0]) - .095 - .30 * (p[:, 2] - .455)) - .020 + .10 * np.maximum(0, p[:, 2] - .55), 1.), PINK), (lambda p: np.where(p[:, 1] < 0, (p[:, 0] / .090) ** 2 + ((p[:, 2] - .205) / .070) ** 2 - 1, 1.), hexc("d8c8f0"))], 1.1, .14)
    # むなもとの、ふわふわの毛
    fl = []
    for x, z, l in ((0, .205, .066), (-.036, .212, .052), (.036, .212, .052), (-.068, .226, .036), (.068, .226, .036)):
        fl += limb([(x * .85, -.108, z + .006), (x, -.142, z - l * .45), (x * 1.12, -.138, z - l)], [.027, .021, .005], 12, 14)
    P, T = melt(fl, .0052, 6, 1100, 12)
    main += [grade(g, lambda p: (hexc("f2eaff"), .6 * sm(.205, .150, p[:, 2]))) for g in paint(P, T, hexc("bda6e6"), [], .9)]
    for s in (1, -1):                                                    # 小さなつめ
        main += [spike(c + [.074 * s + d * 1.3, -.094, -.221], c + [.074 * s + d * 1.5, -.122, -.232], .0085, CREAM, .6) for d in (-.018, .018)]
    main += [cheek(b, (.112 * s, .288), oval(.026, .016), PINK) for s in (1, -1)] + mouth(b, .288, .046, .044, teeth=.018)
    eye, shut = round_eyes(b, .068, .352, .043, .050, hexc("e8a020"), hexc("fff08a"), hexc("4a2418"))
    # 手を広げたような羽。ふちは こい色、内がわは夕やけ色
    bow = lambda x, z: .02 + .34 * np.abs(x) ** 2
    wv = lambda p: .016 * np.sin(7 * np.arctan2(p[:, 2] - .340, np.abs(p[:, 0]) - .22))
    dist = lambda p: np.hypot((np.abs(p[:, 0]) - .290) / 1.16, (p[:, 2] - .385) / .94)
    zone = [(lambda p: dist(p) - .128 - wv(p), hexc("f08ab8")), (lambda p: dist(p) - .146 - wv(p), hexc("ffe6f2"))]
    for s in (1, -1):
        main += batwing(s, (.120, .360), (.300, .545), [(.600, .560), (.575, .345), (.455, .205), (.290, .165)], (.110, .245), bow, WING, BONE, .0155, zone, .17)
    # たこ: 足もとの糸でつながって、頭の上にうかぶ
    kc = (.020, .130, .960)
    fl = kite(kc, .280, (-.10, -.20), KITE, WOOD, [(-.01, -.30, -.34, -.50, RED), (.01, -.30, .16, -.62, hexc("3f7fd0"))])
    fl += [gem(tube([(.03, .11, .93), (.20, .10, .66), (.17, .05, .42), (.060, -.03, .150)], [.0035, .0035], n=30, m=6, exact=True), hexc("f4ead8"), .5)]
    FINER[0] = False
    return {"kazekomori": main, "kazekomori@eye": eye, "kazekomori@shut": shut, "kazekomori@float": fl}


def kazekomori2():
    FUR, WING, BONE, VIO = hexc("3a3350"), hexc("7a48b8"), hexc("2a2440"), hexc("b48af0")
    FINER[0] = True
    c = A([0, 0, 1.000])
    # 体: むなもとの毛がさかだつ
    S = [orb((0, .010, .760), (.170, .145, .190), 20, 30), orb((0, .010, .580), (.110, .100, .110), 14, 22)]
    for s in (1, -1):
        S += [tube([(.060 * s, 0, .560), (.095 * s, -.03, .450), (.085 * s, -.05, .360)], [.062, .046, .032], n=14, m=16)]
    P, T = melt(S, .0082, 8, 2600, 14)
    main = paint(P, T, FUR, [], 1.1, .16)
    fl = []
    for x, z, l in ((0, .860, .17), (-.075, .880, .14), (.075, .880, .14), (-.135, .910, .11), (.135, .910, .11), (0, .760, .12)):
        fl += limb([(x * .8, -.085, z), (x, -.150, z - l * .5), (x * 1.05, -.145, z - l)], [.062, .044, .007], 12, 14)
    P, T = melt(fl, .0070, 6, 1300, 12)
    main += [grade(g, lambda p: (hexc("d8c4ff"), .7 * sm(.88, .68, p[:, 2]))) for g in paint(P, T, VIO, [], 1.0)]
    for s in (1, -1):
        for d in (-.032, 0, .032):
            main.append(spike((.085 * s + d, -.055, .365), (.085 * s + d * 1.7, -.105, .285), .017, GOLD))
    # 頭: 大きな耳、とがったほほの毛
    S = [orb(c, (.190, .170, .165), 22, 32), orb(c + [0, -.090, -.050], (.110, .095, .080), 16, 22)]
    for s in (1, -1):
        S += [tube([c + [.090 * s, .015, .110], c + [.165 * s, .015, .260], c + [.215 * s, .035, .440]], [.080, .078, .007], n=24, m=20, flat=.55, out=(.25 * s, -1, 0))]
        for dz, l in ((-.03, .12), (-.09, .10), (.03, .10)):
            S += limb([c + [.140 * s, -.01, dz], c + [(.180 + l * .5) * s, .01, dz - .02], c + [(.180 + l) * s, .02, dz + .01]], [.056, .032, .006], 12, 12)
    for x, l in ((0, .15), (-.045, .10), (.045, .10)):
        S += limb([c + [x, -.06, .140], c + [x * 1.4, -.09, .190], c + [x * 2.2 + .02, -.05, .150 + l]], [.044, .030, .006], 12, 12)
    P, T = melt(S, .0074, 7, 6200, 16)
    b = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where((p[:, 1] < .022) & (p[:, 2] > 1.17), np.abs(np.abs(p[:, 0]) - .115 - .29 * (p[:, 2] - 1.12)) - .034 + .13 * np.maximum(0, p[:, 2] - 1.24), 1.), hexc("c86ad0"))], 1.1, .16)
    for s in (1, -1):
        k = lambda *q: [(x * s, z) for x, z in q]
        main += [brush(b, (.082 * s, 1.030), k((-.050, -.030), (-.01, .010), (.045, .040), (.095, .060)), [.004, .024, .026, .003], .004, VIO, 27)]
    main += grin(b, .952, .092, .074, .022, .06) + [decal(b, (0, .992), oval(.020, .012), .008, hexc("e08ad8"), rings=2)]
    eye, shut = glare(b, .080, 1.022, .052, .042, .008, .52, hexc("ffd21e"), hexc("fffba8"))
    # たこの布をはったような、大きな翼
    bow = lambda x, z: .05 + .16 * np.abs(x) ** 2
    stripe = lambda s: [(lambda p: (.330 - .05 * np.sin(6 * np.arctan2(p[:, 2] - .95, np.abs(p[:, 0]) - .2)) - np.hypot(np.abs(p[:, 0]) - .42, p[:, 2] - 1.02)), hexc("e0463c")), (lambda p: (.290 - .05 * np.sin(6 * np.arctan2(p[:, 2] - .95, np.abs(p[:, 0]) - .2)) - np.hypot(np.abs(p[:, 0]) - .42, p[:, 2] - 1.02)), hexc("fff0d2"))]
    for s in (1, -1):
        main += batwing(s, (.150, .860), (.430, 1.240), [(.940, 1.330), (.960, .930), (.760, .640), (.460, .520)], (.130, .640), bow, WING, WOOD, .022, stripe(s), .15)
    main += [((A(q[0]) + [0, 0, 0]), *q[1:]) for q in kite((0, .185, .800), .185, (0, 0), KITE, WOOD)]      # 背中のたこ
    # 長いリボンの尾と、つむじ風
    tail = []
    for x, dx, l, col in ((-.05, -.30, .56, RED), (.05, .28, .60, hexc("36a0a8")), (0, .02, .46, GOLD)):
        v = np.linspace(0, 1, 34)
        tail.append(gem(tube(np.c_[x + dx * v + .06 * np.sin(8 * v) * v, .13 + .10 * v + .03 * np.cos(9 * v), .560 - l * v ** .9 + .05 * np.sin(5 * v) * v], [.026, .034, .034, .030, .008], n=34, m=12, exact=True, flat=.20), col, .9))
    wind = []
    AIR = (hexc("bfe6f4"), hexc("e4f8ff"), WHITE)
    for ox, oz, r, d in ((-.60, .36, .15, 1), (.62, .42, .17, -1), (.52, 1.60, .11, -1), (-.50, 1.62, .12, 1)):
        a = np.linspace(-.4, 4.6, 18)
        q = np.c_[ox + d * r * np.linspace(1.7, .32, 18) * np.cos(a), np.full(18, .06), oz + r * np.linspace(1.0, .30, 18) * np.sin(a)]
        wind.append(gem(tube(q, [.004, .026, .024, .018, .006], n=40, m=10, exact=True, flat=.55), AIR[0], .6, .10))
    FINER[0] = False
    return {"kazekomori2": main, "kazekomori2@eye": eye, "kazekomori2@shut": shut, "kazekomori2@aura": tail, "kazekomori2@float": wind}


# ---- 電気: 電池とうなぎ
def plug(o, d, col, k=1., up=(0, 0, 1)):
    """さしこみプラグ"""
    o, d = A(o, float), nrm(A(d, float))
    s = nrm(np.cross(d, A(up, float)))
    R = [gem(tube([o, o + d * .045 * k, o + d * .075 * k], [.030 * k, .044 * k, .040 * k], n=10, m=16, exact=True), col, .9)]
    return R + [gem(tube([o + d * .070 * k + s * j * .020 * k, o + d * .125 * k + s * j * .020 * k], [.0085 * k, .0085 * k], n=5, m=8, exact=True), GOLD, .7) for j in (1, -1)]


def denchi():
    BODY, BELLY = hexc("5b7fb4"), hexc("e6eef2")
    FINER[0] = True
    # まん中の電池に、くるりと巻きつく
    main = [gem(lathe([(.02, .012), (.112, .012), (.122, .022), (.122, .355), (.112, .365), (.02, .365)], (0, .03, 0), 40), DARK, 1.1, .2)]
    main += [gem(lathe([(.10, .262), (.1245, .264), (.1245, .356), (.114, .3675), (.02, .3675)], (0, .03, 0), 40), GOLD, 1.0, .2), drum((0, .03, .388), .042, .026, STEEL, .9)]
    a = np.linspace(0, 1, 13)
    th = -1.0 + a * 8.38
    q = np.c_[.200 * np.sin(th), .03 - .200 * np.cos(th), .075 + .23 * a]
    tail = [(-.150, -.235, .125), (-.265, -.215, .115), (-.330, -.150, .200), (-.345, -.120, .290)][::-1]
    end = q[-1]
    neck = [end + [-.03, -.02, .06], (.075, -.060, .480), (0, -.075, .570)]
    pts = np.vstack([tail[:3], q, neck])
    rad = [.030, .042, .056, .070, .076, .078, .080, .080, .080]
    C, r, f = along(pts, rad)
    P, T = melt([tube(pts, rad, n=80, m=20, exact=True), orb((0, -.088, .640), (.152, .146, .128), 24, 34), orb((0, -.165, .596), (.122, .112, .078), 20, 28), *[orb((.098 * k, -.075, .604), (.066, .080, .070), 14, 20) for k in (1, -1)]], .0068, 7, 7600, 14)
    b = bv(P, T)

    def under(p):
        u, d = f(p)
        k = sm(.70, .90, u)
        low = .42 + d[:, 2] * (1 - k) + d[:, 1] * k - .12 * k
        return np.where(p[:, 2] > .545, np.where(p[:, 1] < -.05, p[:, 2] - .592 - .05 * np.cos(9 * p[:, 0]), 1.), low)
    BACK_, SPARK, FIN = hexc("2f4f86"), hexc("ffd62e"), hexc("ffb52a")

    body = paint(P, T, BODY, [(under, BELLY)], 1.1, .20)

    def dark(p):
        u, d = f(p)
        head = sm(.70, .775, p[:, 2]) * (p[:, 2] > .52)
        coil_ = sm(.35, .95, d[:, 2]) * (p[:, 2] < .50) * (u < .86)
        return BACK_, .85 * np.clip(head + coil_, 0, 1)
    main += [grade(body[0], lambda p: (hexc("b9cfe0"), .55 * sm(.10, .0, p[:, 2]))), grade(body[1], dark)]
    for a0, a1 in ((.15, .335), (.375, .56), (.60, .79)):              # 体を走る、くっきりした いなずま
        us, kn = np.linspace(a0, a1, 64), 11
        hgt = np.interp(us, np.linspace(a0, a1, kn), [(.10 if i % 2 else .62) for i in range(kn)])
        o, d_ = [], []
        for u, h in zip(us, hgt):
            c = A([np.interp(u * (len(C) - 1), np.arange(len(C)), C[:, e]) for e in range(3)])
            v = nrm(A([c[0], c[1] - .03, 0])) * np.cos(h) + A([0, 0, np.sin(h)])
            o.append(c + v * .078 * 1.7); d_.append(-v)
        main += trace(b, A(o), A(d_), [.002, .0085, .0095, .0085, .002], SPARK, .003)
    for u in np.linspace(.30, .93, 15):                               # 腹のうろこの、横のすじ
        k = u * (len(C) - 1)
        c, d = C[int(k)], nrm(C[min(int(k) + 2, len(C) - 1)] - C[int(k) - 2])
        q = r[int(k)]
        rad_ = nrm(A([c[0], c[1] - .03, 0]))
        side = rad_
        up = A([0, 0, 1.]) if u < .80 else A([0, 1., 0])
        o = A([c + (side * np.cos(v) + np.cross(d, side) * np.sin(v)) * q * 1.8 for v in np.linspace(-1.2, 1.2, 24)]) if u < .80 else A([c + (A([np.sin(v), -np.cos(v), 0])) * q * 1.8 for v in np.linspace(-1.0, 1.0, 24)])
        o = o[(np.abs((o - c) @ up) < q * 9)]
        keep = under((o - c) * .55 + c) < -.05
        if keep.sum() > 6:
            main += trace(b, o[keep], c - o[keep], [.0008, .0030, .0032, .0030, .0008], hexc("a9bfd2"), .002)
    main += [cheek(b, (.106 * s, .604), oval(.024, .015), PINK) for s in (1, -1)] + mouth(b, .598, .054, .044, teeth=.017)
    eye, shut = round_eyes(b, .084, .668, .040, .048, hexc("4a78c8"), hexc("b4e4ff"), hexc("1c2444"))
    # 頭から背へつながる、いなずま形のたてがみ。ほほの横に、ひれ
    for y, z, h, l in ((-.130, .742, .095, .010), (-.075, .752, .135, .040), (-.012, .735, .125, .075), (.045, .690, .105, .095), (.070, .625, .085, .100)):
        main.append(spike((0, y, z - .02), (0, y + l, z + h * .80), .036, SPARK, .95, (0, -.012, .012), .34, (1, 0, 0)))
    for s in (1, -1):
        root = A([.142 * s, -.050, .612])
        for tip, w in (((.262, .035, .722), .030), ((.285, .030, .640), .032), ((.255, .020, .562), .027)):
            main.append(spike(root + [0, .010, (tip[2] - .640) * .22], (tip[0] * s, tip[1], tip[2]), w, FIN, .9, (0, -.012, .010), .32, (0, -1, 0)))
        main.append(gem(orb(root + [.008 * s, -.004, 0], (.030, .034, .044), 12, 18), BACK_, .85, .24))
        main.append(gem(tube([(.078 * s, -.252, .584), (.118 * s, -.282, .556), (.168 * s, -.262, .560), (.196 * s, -.226, .590)], [.0068, .0062, .0045, .002], n=22, m=10, exact=True), SPARK, .7, .24))      # ひげ
    # とぐろの背びれ
    for u in np.linspace(.16, .80, 11):
        k = int(u * (len(C) - 1))
        d = nrm(C[k + 2] - C[k - 2])
        o = nrm(A([C[k][0], C[k][1] - .03, 0])) * .55 + A([0, 0, .85])
        main.append(spike(C[k] + nrm(o) * r[k] * .80, C[k] + nrm(o) * (r[k] + .062) - d * .044, .026, FIN, .85, (0, 0, .004), .40, tuple(np.cross(d, o))))
    main += plug((-.345, -.118, .285), (-.1, .1, 1), DARK, 1.05, (0, 1, 0))
    vb = bv(*[main[0][0], main[0][1]])
    B = A([(.012, .055), (-.030, -.006), (-.004, -.004), (-.014, -.055), (.030, .012), (.004, .010)])
    main += [decal(vb, (0, .150), B * 1.1, .004, GOLD, 1, 2)]
    fl = bolt((.330, .830), .080, a=-.35) + bolt((.420, .480), .060, a=-.7) + bolt((-.340, .800), .070, a=.4)
    FINER[0] = False
    return {"denchi": main, "denchi@eye": eye, "denchi@shut": shut, "denchi@float": fl}


def denchi2():
    BODY, BELLY, MANE = hexc("2f5a9c"), hexc("f4e2a8"), hexc("ffcf2e")
    FINER[0] = True
    # とぐろから身をうねらせ、首を大きくしならせて、上からおそいかかる構え
    th = np.linspace(-.7, 2.30 * np.pi, 15)
    R0 = np.linspace(.47, .33, 15)
    q = np.c_[R0 * np.sin(th), .10 - R0 * np.cos(th) * .84, .130 + .12 * np.linspace(0, 1, 15) ** 1.5]
    pts = np.vstack([[(-.700, .060, .900), (-.790, .010, .720), (-.735, -.070, .500), (-.560, -.180, .270)], q,
                     [(.225, .235, .420), (.030, .220, .560), (-.110, .060, .690), (-.080, -.085, .860), (.080, -.105, 1.020), (.255, -.030, 1.160), (.360, .070, 1.330), (.310, .130, 1.510), (.150, .110, 1.620), (-.010, -.030, 1.600), (-.100, -.170, 1.500)]])
    rad = [.014, .044, .078, .108, .126, .138, .146, .150, .154, .158, .166, .182, .184, .164, .150, .142, .136, .134]
    C, r, f = along(pts, rad, 260)
    P, T = melt([tube(pts, rad, n=170, m=26, exact=True)], .0100, 5, 9000, 16)
    D = nrm(np.gradient(C, axis=0))
    # 背の向き: とぐろでは内がわの上、首ではしなりの外がわ。腹はその反対で、前からも見える
    ro = np.c_[C[:, 0], C[:, 1] - .10, 0 * C[:, 0]]
    u_ = np.linspace(0, 1, 260)
    un = np.argmin(((C[None] - pts[[18, 20, 22, 24, 26, 28]][:, None]) ** 2).sum(2), 1) / 259.
    K = [nrm(A(v, float)) for v in ((-.3, .1, 1), (.0, .7, .7), (-.25, 1, .1), (.45, .9, -.35), (.95, .55, .05), (.25, .5, 1))]
    Bn = np.c_[[np.interp(u_, un, [k[a] for k in K]) for a in range(3)]].T
    k = sm(un[0] - .05, un[0] + .04, u_)[:, None]
    B = nrm(nrm(A([0, 0, 1.]) * .85 - nrm(ro) * .50) * (1 - k) + Bn * k)
    B = nrm(B - D * (B * D).sum(1, keepdims=True))

    def under(p):
        u, d = f(p)
        return .42 + (d * B[np.round(u * 259).astype(int)]).sum(1)
    band = lambda p: np.where(under(p) < .02, np.abs(np.sin(f(p)[0] * 110)) - .13, 1.)
    main = paint(P, T, BODY, [(band, hexc("d2b066")), (under, BELLY)], 1.1, .17)
    # 背びれ: 金のとげが、尾から頭まで。首にむけて大きく
    for i in range(20, 246, 9):
        k = .100 + .085 * float(sm(.35, .85, i / 259.)) - .05 * float(sm(.12, .04, i / 259.))
        o = C[i] + B[i] * r[i] * .80
        main.append(spike(o, o + B[i] * k - D[i] * k * .75, .052, MANE, .9, flat=.34, out_=nrm(np.cross(D[i], B[i])), n=9, m=10, bend=B[i] * .012))
    # 体をはしる、いなずまの光
    bb = bv(P, T)
    side = np.cross(D, B)
    for g in (1, -1):
        for a, e in ((34, 92), (100, 150), (196, 246)):
            i = np.arange(a, e)
            t = (i - a) / 9.
            w = g * (1.18 + .26 * (np.abs((t % 1) - .5) * 4 - 1))
            v = B[i] * np.cos(w)[:, None] + side[i] * np.sin(w)[:, None]
            main += trace(bb, C[i] + v * (r[i] * 1.5)[:, None], -v, [.003, .0085, .0085, .003], hexc("ffe95a"), .004)
    # 胸の電池よろい: 角の丸い箱に、金の帯と端子
    P, T = orb((0, 0, 0), (1, 1, 1), 40, 56)
    P = np.sign(P) * np.abs(P) ** .52 * A([.205, .098, .150])
    ar = paint(*out(P, T), STEEL, [(lambda p: .044 - np.abs(p[:, 2] - .084), hexc("f2b92e"))], 1.1, .2)
    pb = bv(P, T)
    ar += [decal(pb, (0, -.030), A([(.030, .092), (-.064, -.010), (-.008, -.005), (-.030, -.092), (.064, .018), (.008, .013)]), .006, hexc("ffe24a"), rings=3)]
    ar += [gem(orb((.115 * g, 0, .155), (.040, .040, .032), 12, 18), hexc("c9ced8"), .9) for g in (1, -1)] + [gem(orb((.168 * g, -.082, z), (.017, .012, .017), 8, 12), hexc("6d7688"), .7) for g in (1, -1) for z in (.084, -.100)]
    ar = [(q[0] + A([0, -.150, 0]), *q[1:]) for q in ar]
    ar += [gem(tube([(.200 * np.sin(v), .205 * -np.cos(v), z) for v in np.linspace(0, 2 * np.pi, 38)], [.024, .024], n=38, m=10, exact=True), hexc("6d7688"), .9) for z in (.075, -.080)]
    ar = turn(turn(ar, A([0, 0, 0]), 0, .22), A([0, 0, 0]), 1, .30)
    main += [(q[0] + A([-.066, -.060, .860]), *q[1:]) for q in ar]
    for w, d in (([(-.250, -.200, .860), (-.420, -.300, .700), (-.590, -.310, .800), (-.640, -.300, 1.000)], (-.30, -.15, 1)), ([(.110, -.200, .820), (.290, -.330, .660), (.470, -.330, .720), (.560, -.310, .900)], (.35, -.15, 1))):
        main += [gem(tube(w, [.021, .021], n=30, m=12, exact=True), DARK, .9)] + plug(w[-1], d, DARK, 1.6, (0, 1, 0)) + [gem(orb(w[0], (.040, .036, .040), 10, 14), DARK, .8)]
    neck, main = main, []
    # 頭: 竜の顔
    up_ = [orb((0, -.030, 1.425), (.165, .155, .135), 22, 30), tube([(0, -.090, 1.365), (0, -.230, 1.358), (0, -.330, 1.350)], [.112, .088, .066], n=20, m=22, flat=.66, out=(0, 0, 1)), orb((0, -.335, 1.356), (.068, .045, .046), 12, 18)]
    for s in (1, -1):
        up_ += [orb((.045 * s, -.345, 1.385), (.027, .026, .022), 10, 14)]
        up_ += limb([(.105 * s, .000, 1.370), (.190 * s, .050, 1.360), (.270 * s, .110, 1.385)], [.060, .040, .008], 14, 12) + limb([(.105 * s, .010, 1.320), (.180 * s, .060, 1.285), (.240 * s, .110, 1.280)], [.052, .034, .008], 14, 12)
    P, T = melt(up_, .0074, 6, 4600, 16)
    b = bv(P, T)
    main += paint(P, T, BODY, [], 1.1, .17)
    P, T = melt([tube([(0, -.020, 1.300), (0, -.160, 1.240), (0, -.270, 1.205)], [.092, .078, .050], n=18, m=20, flat=.55, out=(0, 0, 1)), orb((0, -.272, 1.205), (.054, .036, .028), 10, 16)], .0072, 5, 1400, 14)
    main += paint(P, T, BODY, [(lambda p: p[:, 2] - 1.205 - .28 * (p[:, 1] + .27), BELLY)], 1.1, .16)
    main += [gem(tube([(0, -.030, 1.330), (0, -.160, 1.288), (0, -.275, 1.262)], [.076, .066, .030], n=14, m=16, flat=.42, out=(0, 0, 1)), MOUTH, 0), gem(tube([(0, -.06, 1.300), (0, -.17, 1.272), (0, -.255, 1.255)], [.040, .038, .020], n=12, m=12, flat=.45, out=(0, 0, 1)), hexc("ff7d7a"), .5)]
    for s in (1, -1):
        for y, x, l in ((-.345, .036, .055), (-.290, .064, .036), (-.235, .078, .030)):
            main.append(spike((x * s, y, 1.330), (x * s, y - .006, 1.330 - l), .0125, WHITE, .7, n=7, m=9))
        for y, x, l in ((-.280, .034, .042), (-.225, .056, .030)):
            main.append(spike((x * s, y, 1.222 + (y + .28) * -.45), (x * s, y, 1.222 + l + (y + .28) * -.45), .011, WHITE, .7, n=7, m=9))
        # 角と、いなずまのたてがみ
        main.append(gem(out(*tube([(.075 * s, .010, 1.480), (.120 * s, .070, 1.585), (.190 * s, .110, 1.660), (.215 * s, .080, 1.790)], [.036, .032, .025, .004], n=26, m=14, exact=True)), MANE, 1.0))
        for a0, b0, w in (((.095, .06, 1.44), (.225, .230, 1.570), .046), ((.110, .06, 1.36), (.285, .225, 1.440), .046), ((.090, .08, 1.28), (.225, .240, 1.260), .042)):
            main.append(spike(A(a0) * [s, 1, 1], A(b0) * [s, 1, 1], w, MANE, flat=.5, bend=(.02 * s, 0, .02)))
        main.append(gem(tube([(.055 * s, -.330, 1.350), (.150 * s, -.380, 1.330), (.230 * s, -.340, 1.400), (.290 * s, -.330, 1.370)], [.013, .011, .008, .003], n=26, m=8, exact=True), MANE, .7))      # ひげ
        main.append(brush(b, (.088 * s, 1.490), [(-.050 * s, -.024), (.0, .008), (.062 * s, .034)], [.004, .019, .003], .008, MANE, 23))
    main += [spike((0, .02 + .05 * i, 1.500 - .02 * i), (0, .10 + .07 * i, 1.640 - .05 * i), .042, MANE, flat=.4, out_=(1, 0, 0)) for i in range(3)]
    eye, shut = glare(b, .082, 1.452, .046, .037, .006, .50, hexc("ffe21e"), hexc("ffffc0"))
    # 頭を大きくし、少し横から見おろす向きで、しなった首の先へ
    o = A([0, 0, 1.400])
    pose = lambda R: [((q[0] - o) * 1.34 + [-.135, -.235, 1.470], *q[1:]) for q in turn(turn(R, o, 0, .20), o, 2, -.30)]
    main, eye, shut = neck + pose(main), pose(eye), pose(shut)
    fl = []
    for x, z, k, a in ((-.560, 1.420, .170, .5), (.640, 1.560, .190, -.45), (.760, 1.130, .125, -.8), (-.470, 1.830, .110, .3), (.780, .480, .130, -.5)):
        fl += bolt((x, z), k, a=a)
    # 尾の先の、ぱちぱち
    n = 9
    t = np.linspace(0, 2 * np.pi, n * 4, endpoint=False)
    k = .068 + .062 * np.abs(((t * n / 2 / np.pi) % 1) - .5) * 2
    star = [np.c_[-.690 + k * v * np.sin(t), np.full(len(t), .060 + y), .955 + k * v * np.cos(t)] for v, y in ((.1, -.046), (.6, -.034), (1, 0), (.6, .034), (.1, .046))]
    fl += [gem(out(*tri(star)), hexc("ffe86a"), .8, .06)]
    FINER[0] = False
    return {"denchi2": main, "denchi2@eye": eye, "denchi2@shut": shut, "denchi2@float": fl}


# ---- 食べもの: カレーとばく
CURRY, CURRY2 = hexc("b8641e"), hexc("e09a34")


def carrot(c, r, col, a=0.):
    P, T = orb((0, 0, 0), (r, r * .85, r * .62), 10, 16)
    return [(A(q[0]) + A(c), *q[1:]) for q in turn([gem((P, T), col, .8, .16)], A([0, 0, 0]), 1, a)]


def karebaku():
    """なべを背負った、ばくの子: 肩と腰はどっしり、ひざはきゅっと。鼻で おたまを持つ"""
    SKIN, PALE, HOOF, BACK_ = hexc("8c7884"), hexc("f4ece6"), hexc("453640"), hexc("5f4d60")
    FINER[0] = True
    S = [orb((0, .150, .310), (.208, .250, .178), 26, 36), orb((0, -.055, .330), (.180, .180, .172), 24, 34), orb((0, .06, .235), (.170, .230, .120), 20, 28)]
    S += [orb((0, -.205, .352), (.146, .142, .132), 24, 32), orb((0, -.262, .305), (.112, .098, .086), 20, 28)]
    S += [tube([(0, -.300, .315), (0, -.392, .272), (.006, -.446, .212), (.030, -.492, .194), (.064, -.528, .226), (.080, -.532, .276)], [.092, .070, .053, .046, .043, .037], n=34, m=22, exact=True), orb((.080, -.530, .280), (.041, .039, .030), 12, 18)]
    for s in (1, -1):
        for y, w in ((-.090, .100), (.265, .108)):
            S += [orb((.112 * s, y + .010, .225), (w * .92, w * 1.12, .125), 18, 26), tube([(.122 * s, y + .004, .200), (.131 * s, y - .006, .110), (.133 * s, y - .016, .050)], [.080, .056, .062], n=18, m=22, exact=True), orb((.134 * s, y - .028, .034), (.074, .080, .036), 14, 24)]
        S += [tube([(.088 * s, -.150, .440), (.126 * s, -.136, .512), (.140 * s, -.128, .562)], [.050, .050, .020], n=14, m=18, flat=.50, out=(0, -1, 0))]
    S += limb([(0, .385, .345), (0, .428, .325), (.012, .452, .282)], [.036, .025, .017], 12, 14)
    P, T = melt(S, .0072, 7, 8200, 14)
    b = bv(P, T)
    saddle = lambda p: np.maximum(.020 - p[:, 1] + .012 * np.sin(20 * p[:, 2]), p[:, 1] - .270 + .018 * np.sin(18 * p[:, 2] + 1))
    ears = lambda p: np.where((p[:, 1] < -.128) & (p[:, 2] > .470), np.maximum(np.abs(np.abs(p[:, 0]) - .124 - (p[:, 2] - .51) * .2) - .024, p[:, 2] - .545), 1.)
    body = paint(P, T, SKIN, [(saddle, PALE), (ears, PINK)], 1.1, .17)
    main = [grade(q, lambda p: (BACK_, .62 * np.maximum(sm(.36, .47, p[:, 2]) * (p[:, 1] < -.04) * sm(.55, .47, p[:, 2]), sm(.13, .03, p[:, 2])))) for q in body]
    for s in (1, -1):                                                   # 足の指: まるい つめが3つ
        for y in (-.118, .237):
            main += [gem(orb((s * .134 + dx, y - .064 + abs(dx) * .32, .026), (.0225, .022, .022), 10, 14), HOOF, .7, .30) for dx in (-.042, 0, .042)]
    for k, (z, y) in enumerate(((.262, -.408), (.232, -.440), (.208, -.476))):   # 鼻のしわ
        o = A([[.10 * np.sin(v), y - .02 - .10 * np.cos(v) * .6, z + .10 * np.cos(v) * .8] for v in np.linspace(-1.25, 1.25, 26)])
        main += trace(b, o, A([0, y, z]) - o, [.001, .0032, .0034, .0032, .001], BACK_, .002)
    main += [cheek(b, (.100 * s, .322), oval(.024, .015), PINK) for s in (1, -1)]
    main += [gem(orb((.080 + .015 * s, -.546, .303), (.0085, .0075, .006), 8, 12), HOOF, 0, .1) for s in (1, -1)]
    for x, h, y in ((-.026, .060, -.200), (.012, .078, -.180), (.040, .052, -.160)):                   # あたまの毛
        main.append(spike((x * .6, y + .01, .462), (x * 1.5, y + .055, .474 + h), .021, BACK_, .85, (0, .012, .012)))
    main.append(gem(orb((.012, .456, .276), (.024, .022, .032), 10, 14), BACK_, .8))                      # しっぽの房
    eye, shut = round_eyes(b, .083, .380, .036, .044, hexc("a8682e"), hexc("ffd48a"), hexc("30181c"))
    # 背中のカレーなべ: 銀のわく、ふちからたれるカレー、ふた
    c = (0, .125, .462)
    main += [gem(lathe([(.06, .0), (.170, .004), (.196, .030), (.202, .100), (.198, .128)], c, 48, 1.05), CURRY, 1.0, .20)]
    cb = bv(main[-1][0], main[-1][1])
    for z, r, w in ((.004, .176, .018), (.128, .206, .017)):
        main.append(gem(tube([(r * np.sin(v), c[1] - r * 1.05 * np.cos(v), c[2] + z) for v in np.linspace(0, 2 * np.pi, 48)], [w, w], n=48, m=12, exact=True), STEEL, .9, .34))
    for i, (a, z, r, col) in enumerate(((-.62, .058, .029, "f08a34"), (.30, .050, .032, "f6d27a"), (1.3, .070, .029, "f08a34"), (2.3, .056, .032, "f6d27a"), (3.3, .070, .030, "f08a34"), (4.4, .055, .031, "f6d27a"), (5.1, .080, .019, "7cb84a"), (1.85, .088, .018, "7cb84a"), (-.14, .088, .017, "7cb84a"))):
        d = A([np.sin(a), -np.cos(a) * 1.05, 0])
        main.append(gem(orb(A(c) + d * .194 + [0, 0, z], (r, r * .85, r * .8), 10, 16), hexc(col), .5, .16))
    ROUX = hexc("9c4a1c")
    for a, l, w in ((-.95, .085, .021), (-.36, .060, .017), (.72, .100, .023), (1.75, .070, .019), (2.8, .090, .022), (4.0, .064, .018)):       # ふきこぼれ
        d = A([np.sin(a), -np.cos(a) * 1.05, 0])
        q = [A(c) + d * .200 + [0, 0, .150], A(c) + d * .226 + [0, 0, .132], A(c) + d * .222 + [0, 0, .100], A(c) + d * .214 + [0, 0, .130 - l]]
        main += [gem(tube(q, [w * .9, w, w * .72, w * .80], n=18, m=14, exact=True, flat=.62, out=tuple(d)), ROUX, .8, .30), gem(orb(q[-1], (w * .92, w * .92, w * 1.05), 10, 14), ROUX, .8, .30)]
    main += [gem(lathe([(.196, .140), (.216, .146), (.214, .158), (.187, .194), (.120, .224), (.02, .234)], c, 48, 1.05, 22), hexc("d4dbe6"), 1.05, .34), gem(ringp(c, .150, .208, .0052), hexc("8b93a6"), 0, .2), drum((0, c[1], c[2] + .248), .020, .018, DARK, .7), gem(orb((0, c[1], c[2] + .280), (.040, .040, .024), 12, 20), DARK, .9, .34)]
    for s in (1, -1):                                                   # 取っ手
        main.append(gem(tube([(.200 * s, .060, .577), (.262 * s, .070, .592), (.262 * s, .180, .592), (.200 * s, .190, .577)], [.0150, .0150], n=20, m=12, exact=True), DARK, .8, .34))
    # なべをくくる、赤いふろしき。胸の前で結ぶ
    RED2 = hexc("d8402e")
    main.append(gem(tube([(.216 * np.sin(v), .120, .308 + .196 * np.cos(v)) for v in np.linspace(0, 2 * np.pi, 48)], [.021, .021], n=48, m=12, exact=True, flat=.8), RED2, .9, .24))
    for s in (1, -1):
        q = []                                                          # 肩から胸へ、体の丸みに沿わせる
        for u in np.linspace(0, 1, 22):
            w = A([np.interp(u, [0, .45, 1], [.200, .245, .020]) * s, np.interp(u, [0, .45, .75, 1], [.045, -.070, -.170, -.215]), np.interp(u, [0, .45, 1], [.490, .330, .205])])
            m = A([0, w[1] * .55, .320])
            h = b.ray_cast(tuple(m + (w - m) * 3), tuple(nrm(m - w)))
            q.append(A(h[0]) + nrm(w - m) * .010 if h[0] is not None else w)
        q = A(q)
        for _ in range(3):
            q[1:-1] = (q[:-2] + q[1:-1] * 2 + q[2:]) / 4
        main.append(gem(tube(q, [.020, .023, .017], n=30, m=12, exact=True), RED2, .9, .24))
        main.append(gem(out(*tube([(.008 * s, -.196, .192), (.050 * s, -.226, .206), (.086 * s, -.222, .180)], [.012, .030, .006], n=14, m=14, exact=True, flat=.45)), RED2, .85, .24))
        main.append(gem(out(*tube([(.006 * s, -.198, .186), (.028 * s, -.222, .146), (.040 * s, -.218, .106)], [.012, .024, .005], n=14, m=14, exact=True, flat=.40)), RED2, .85, .24))
    main.append(gem(orb((0, -.204, .192), (.024, .022, .022), 10, 16), hexc("b52a20"), .85, .24))
    # おたま: 鼻の先で、ひょいと
    WOODY = hexc("a8703e")
    main += [gem(tube([(.010, -.540, .160), (.090, -.574, .280), (.200, -.580, .420), (.246, -.576, .490)], [.0125, .0125, .0115, .010], n=24, m=12, exact=True), STEEL, .85, .36), gem(tube([(-.026, -.526, .116), (.014, -.542, .170)], [.0165, .0150], n=8, m=14, exact=True), WOODY, .85, .2)]
    main += [gem((A(q[0]) + A([.262, -.576, .522]), q[1]), col, l, tn) for q, col, l, tn in ((lathe([(.02, -.044), (.042, -.032), (.058, -.006), (.062, .014), (.056, .014), (.050, .002), (.02, .004)], (0, 0, 0), 32, 1., 20), STEEL, .9, .36), (lathe([(.02, .012), (.050, .010), (.055, .004), (.030, -.004)], (0, 0, 0), 28, 1.), CURRY, .3, .24))]
    main.append(gem(orb((.246, -.592, .538), (.017, .016, .014), 9, 12), hexc("f08a34"), .5, .16))
    fl = steam((-.150, .10, .880), .042, s=1) + steam((.140, .14, .940), .034, s=-1)
    FINER[0] = False
    return {"karebaku": main, "karebaku@eye": eye, "karebaku@shut": shut, "karebaku@float": fl}


def ringp(c, r, z, w):
    return tube([(r * np.sin(v), c[1] - r * 1.05 * np.cos(v), c[2] + z) for v in np.linspace(0, 2 * np.pi, 48)], [w, w], n=48, m=8, exact=True)


def karebaku2():
    SKIN, PALE, POT, ROBE = hexc("86707e"), hexc("f4e8dc"), hexc("44414f"), hexc("b8324a")
    FINER[0] = True
    main = []
    # 大なべ: 三本足、金のふち、取っ手
    pc = (0, -.080, 0)
    P, T = lathe([(.05, .110), (.200, .118), (.330, .170), (.410, .270), (.425, .380), (.395, .480), (.385, .510), (.425, .530), (.430, .552), (.400, .562), (.365, .545), (.360, .500)], pc, 72, 1., 46)
    pb = bv(P, T)
    main += paint(P, T, POT, [(lambda p: .518 - p[:, 2], GOLD)], 1.15, .22)
    main += [spot(pb, (-.225, .400), .034, .070, hexc("8a88a0"), .005, -.15), spot(pb, (-.270, .285), .014, .022, hexc("8a88a0"), .005, -.3)]
    main += coil(pb, (0, .330), .075, GOLD, .0085, 2.2) + coil(pb, (.185, .345), .044, GOLD, .0060, 1.8) + coil(pb, (-.185, .345), .044, GOLD, .0060, 1.8)
    w = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    main += [gem(out(*tri([np.c_[pc[0] + r * np.sin(w), pc[1] - r * np.cos(w), np.full(72, .512) + z + .006 * np.sin(3 * w + r * 20) * (r > .05)] for r, z in ((.38, -.010), (.36, .008), (.27, .012), (.15, .010), (.02, .012))])), CURRY, 0, .06)]
    for i in range(11):
        a, r = i * 2.4 + .3, .20 + .11 * (i % 3) / 2
        main += carrot((r * np.sin(a), pc[1] - r * np.cos(a), .528), .040 + .010 * (i % 2), hexc(("f08a34", "f6d27a", "7cb84a", "c65a3a")[i % 4]), .4 * np.sin(i))
    for a in (-.75, .75, np.pi):
        d = A([np.sin(a), -np.cos(a), 0])
        main.append(gem(tube([A(pc) + d * .285 + [0, 0, .175], A(pc) + d * .330 + [0, 0, .080], A(pc) + d * .345 + [0, 0, .018]], [.052, .040, .046], n=12, m=16), GOLD, 1.0))
    for s in (1, -1):
        main.append(gem(tube([(.395 * s, -.17, .440), (.505 * s, -.17, .470), (.515 * s, -.05, .480), (.400 * s, -.03, .450)], [.027, .026, .026, .027], n=22, m=14, exact=True), GOLD, 1.0))
    # 体: なべの中から、どんと立つ
    P, T = melt([orb((0, .020, .640), (.280, .235, .200), 24, 34), orb((0, .020, .820), (.225, .180, .140), 18, 28)], .0092, 6, 2400, 14)
    main += paint(P, T, SKIN, [(lambda p: np.where(p[:, 1] < 0, (p[:, 0] / .180) ** 2 + ((p[:, 2] - .640) / .190) ** 2 - 1, 1.), PALE)])
    # 上着と、ひるがえるマント
    lo = [.62, .72, .86]
    P, T = shell([.960, .800, .560], [.150, .262, .316], lo, [2 * np.pi - v for v in lo], .026, .86, (0, .020), 54, 22)
    a = lambda p: np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .020) / .86))
    main += paint(P, T, ROBE, [(lambda p: (a(p) - np.interp(p[:, 2], [.560, .800, .960], lo[::-1])) * .25 - .032, GOLD)], 1.1, .15)
    z4, l4 = [.930, .720, .400, .080], [1.95, 1.80, 1.72, 1.66]
    P, T = shell(z4, [.200, .325, .450, .560], l4, [2 * np.pi - v for v in l4], .024, .92, (0, .030), 60, 30)
    cb = bv(P, T)
    rad = lambda p: np.hypot(p[:, 0], (p[:, 1] - .030) / .92)
    a = lambda p: np.abs(np.arctan2(p[:, 0], -(p[:, 1] - .030) / .92))
    cape = paint(P, T, hexc("9a2646"), [(lambda p: np.minimum((a(p) - np.interp(p[:, 2], z4[::-1], l4[::-1])) * rad(p) - .036, p[:, 2] - .115), GOLD)], 1.1, .15)
    cape += coil(cb, (0, .560), .105, GOLD, .0100, 2.4, 1) + coil(cb, (.200, .360), .060, GOLD, .0070, 1.9, 1) + coil(cb, (-.200, .360), .060, GOLD, .0070, 1.9, 1)
    flow = lambda p: p + np.c_[.020 * np.sin(5 * np.arctan2(p[:, 0], -p[:, 1])) * sm(.7, .1, p[:, 2]), .060 * sm(.7, .1, p[:, 2]), .030 * np.sin(4 * np.arctan2(p[:, 0], -p[:, 1])) * sm(.5, .1, p[:, 2])]
    main += warp(cape, flow)
    # 両手をひろげる
    for s in (1, -1):
        q = [(.200 * s, .010, .860), (.330 * s, -.030, .820), (.440 * s, -.075, .900), (.480 * s, -.100, 1.010)]
        h = A(q[-1])
        S = [tube(q, [.090, .078, .062, .050], n=22, m=18), orb(h + [0, 0, .030], (.062, .050, .060), 12, 18)]
        for i, (dx, dz) in enumerate(((-.075, .085), (-.028, .118), (.026, .118), (.074, .085))):
            S += limb([h + [dx * .5, 0, .055], h + [dx * .85, -.01, .02 + dz * .8], h + [dx * 1.05, -.015, .02 + dz]], [.026, .023, .021], 10, 12)
        P, T = melt(S, .0074, 6, 2000, 14)
        main += paint(P, T, SKIN, [], 1.05)
        for k in (-.030, -.066):
            v = np.linspace(0, 2 * np.pi, 24)
            main.append(gem(tube(np.c_[h[0] + .062 * np.cos(v) - k * -.30 * s, h[1] + .060 * np.sin(v) - k * .2, h[2] + k + .010 * np.cos(v) * s], [.0125, .0125], n=24, m=8, exact=True), GOLD, .8))
    v = np.linspace(-1.35, 1.35, 9)
    main += [gem(orb((.185 * np.sin(q), .02 - .205 * np.cos(q), .905 - .085 * np.cos(q)), (.026, .022, .026), 10, 14), GOLD if i % 2 == 0 else hexc("36b0a0"), .8) for i, q in enumerate(v)] + [gem(orb((0, -.215, .775), (.040, .024, .046), 12, 18), RED, .9)]
    # 頭: 笑う、ばくの王さま
    c = A([0, -.020, 1.120])
    S = [orb(c, (.205, .185, .180), 24, 34), orb(c + [0, -.080, -.050], (.170, .140, .120), 18, 28), tube([c + [0, -.150, -.050], c + [0, -.265, -.075], c + [0, -.352, -.050], c + [0, -.376, .012]], [.056, .053, .046, .041], n=24, m=20)]
    for s in (1, -1):
        S += [tube([c + [.160 * s, .010, .060], c + [.245 * s, .010, .095], c + [.295 * s, .005, .100]], [.056, .062, .024], n=14, m=18, flat=.50, out=(0, -1, 0))]
    P, T = melt(S, .0080, 7, 6000, 16)
    b = bv(P, T)
    face = bv(*melt(S[:2] + S[3:], .0080, 7, 6000, 16))                    # 口は鼻にかからないよう、鼻のない顔に沿わせる
    main += paint(P, T, SKIN, [(lambda p: np.where((p[:, 1] < -.015) & (np.abs(p[:, 0]) > .195), np.hypot((np.abs(p[:, 0]) - .255) * .8, p[:, 2] - 1.215) - .034, 1.), PINK)], 1.1, .16)
    main += [cheek(b, (.152 * s, 1.082), oval(.034, .021), hexc("ffb347")) for s in (1, -1)] + mouth(face, 1.030, .100, .080, teeth=.024)
    for s in (1, -1):
        main += [brush(b, (.118 * s, 1.216), [(-.050 * s, -.014), (0, .010), (.054 * s, .012)], [.004, .013, .003], .006, hexc("4a3844"), 21)]
    eye, shut = glare(b, .116, 1.156, .049, .044, .014, .30, hexc("e8862e"), hexc("ffe08a"))
    # ターバンと宝石と羽
    P, T = melt([orb((0, .000, 1.285), (.200, .185, .078), 18, 30), orb((0, .010, 1.360), (.150, .140, .090), 16, 26), orb((0, .015, 1.430), (.070, .066, .056), 12, 18)], .0078, 3, 2300, 12)
    tb = bv(P, T)
    main += paint(P, T, hexc("ffd34e"), [], 1.1, .17)
    for k in (-1, 1):
        for d in (.0, .055, .110):
            v = np.linspace(-1.0, 1.0, 24)
            O = np.c_[.20 * v, np.full(24, -2.), 1.275 + d + .055 * k * v + .02 * (1 - v * v)]
            main += trace(tb, O, np.tile([0, 1., 0], (24, 1)), [.0045, .006, .0045], hexc("c88a22"), .0035) + trace(tb, O * [1, -1, 1], np.tile([0, -1., 0], (24, 1)), [.0045, .006, .0045], hexc("c88a22"), .0035)
    main += [gem(orb((0, -.186, 1.315), (.046, .026, .050), 14, 20), GOLD, .9), gem(orb((0, -.204, 1.315), (.031, .020, .035), 12, 18), hexc("7a4ad8"), .6), gem(orb((-.010, -.222, 1.328), (.008, .004, .009), 6, 10), WHITE, 0)]
    main += [gem(out(*tube([(0, -.175, 1.360), (.010, -.190, 1.440), (.035, -.170, 1.520), (.085, -.150, 1.560)], [.014, .040, .038, .006], n=20, m=16, flat=.28, exact=True)), hexc("36b0a0"), .95)]
    # 火と、うかぶナン・とうがらし・湯気
    flame = []
    for x, h in ((-.270, .150), (0, .190), (.270, .150), (-.140, .120), (.140, .120)):
        flame += fire((x, -.290 - .06 * (x == 0), .035), h, .048, [(.2, 0, 1, .2, .7), (-.6, 0, .62, -.3, .45)], faces=480, waves=3, voxel=.0085)
    fl = []
    P, T = out(*tube([(-.430, .02, 1.420), (-.350, .0, 1.500), (-.240, .0, 1.560), (-.170, .01, 1.575), (-.130, .02, 1.578)], [.012, .080, .068, .034, .004], n=20, m=20, flat=.30, exact=True))
    nb = bv(P, T)
    fl += paint(P, T, hexc("f6d9a0"), [], 1.0, .14) + [spot(nb, (x, z), r, r * .7, hexc("d09a54"), .004) for x, z, r in ((-.360, 1.480, .016), (-.290, 1.540, .013), (-.315, 1.500, .009), (-.230, 1.550, .012))]
    for x, z, a, s in ((-.545, 1.260, .3, 1), (.560, 1.300, -.3, -1), (.310, 1.560, -.9, -1)):
        o = A([x, 0, z])
        ch = [gem(out(*tube([(0, 0, .055), (.010 * s, 0, .0), (.0, 0, -.055), (-.040 * s, 0, -.095)], [.030, .032, .022, .004], n=18, m=14, exact=True)), RED, .9, .2), gem(tube([(0, 0, .050), (0, 0, .070), (.014 * s, 0, .100)], [.022, .012, .009], n=8, m=10, exact=True), hexc("5fae3a"), .7)]
        fl += [(A(q[0]) + o, *q[1:]) for q in turn(ch, A([0, 0, 0]), 1, a)]
    fl += steam((-.460, -.10, .700), .058, s=-1) + steam((.470, -.10, .690), .058, s=1)
    FINER[0] = False
    return {"karebaku2": main, "karebaku2@eye": eye, "karebaku2@shut": shut, "karebaku2@flame": flame, "karebaku2@float": fl}


# ---- 木: どんぐりと、たぬき
def dongurin():
    NUT, NUT2, CAPC, LEAF, FUR = hexc("c98344"), hexc("eec07e"), hexc("8a5a34"), hexc("62b844"), hexc("7a5034")
    FINER[0] = True
    P, T = lathe([(.01, .075), (.050, .082), (.120, .115), (.215, .200), (.270, .330), (.282, .450), (.270, .560), (.230, .650), (.10, .690)], (0, 0, 0), 84, .96, 44)
    FINE.append((P, (P, T, soft(P, T, 8), bv(P, T))))
    b = bv(P, T)
    main = paint(P, T, NUT, [(lambda p: np.where(p[:, 1] < 0, (p[:, 0] / .190) ** 2 + ((p[:, 2] - .395) / .135) ** 2 - 1, 1.), NUT2)], 1.1, .16)
    main += [decal(b, (.098 * s, .428), oval(.070, .058) @ A([[np.cos(.3 * s), -np.sin(.3 * s)], [np.sin(.3 * s), np.cos(.3 * s)]]), .003, FUR, rings=4) for s in (1, -1)]      # たぬきの目のまわり
    main += [cheek(b, (.165 * s, .356), oval(.030, .019), PINK) for s in (1, -1)] + mouth(b, .362, .046, .046) + [decal(b, (0, .392), oval(.014, .010, 20), .007, hexc("4a2a1c"), rings=2)]
    eye, shut = round_eyes(b, .094, .428, .042, .049, hexc("c0762a"), hexc("ffd98a"), hexc("3a1c14"))
    # 帽子: うろこもよう
    P, T = lathe([(.24, .545), (.300, .548), (.330, .570), (.334, .600), (.312, .668), (.250, .740), (.150, .790), (.04, .806)], (0, 0, 0), 84, .97, 34)
    hb = bv(P, T)
    main += paint(P, T, CAPC, [], 1.15, .18)
    n = 14
    for d in (1, -1):
        for i in range(n):
            v = np.linspace(0, 1, 26)
            a = 2 * np.pi * i / n + d * v * 1.35
            z = .575 + .205 * np.sin(v * np.pi / 2)
            D = np.c_[np.sin(a), -np.cos(a), 0 * a]
            k = np.c_[D[:, 0] * .9, D[:, 1] * .9, z + .22 * v ** 2]
            main += trace(hb, k, nrm(A([0, 0, .60]) - k + np.c_[0 * v, 0 * v, .0 * v]), [.0042, .0046, .0034], hexc("5e3a22"), .0022)
    main += [gem(tube([(0, 0, .790), (.006, 0, .850), (.030, -.004, .905)], [.030, .022, .026], n=12, m=14, exact=True), hexc("6e4628"), .95)]
    main += leaf((.02, -.03, .800), (-.250, -.170, .770), .072, LEAF, hexc("a4e070"), (-.1, -.55, 1)) + leaf((.03, -.02, .805), (.190, -.150, .800), .050, hexc("7cc84e"), hexc("b8ec86"), (.1, -.5, 1))
    # 丸いたぬき耳、手足、しましまのしっぽ
    for s in (1, -1):
        P, T = orb((.238 * s, .010, .775), (.064, .036, .064), 14, 20)
        main += paint(P, T, FUR, [(lambda p, s=s: np.where(p[:, 1] < 0, np.hypot(p[:, 0] - .240 * s, p[:, 2] - .782) - .034, 1.), NUT2)], 1.0)
        P, T = melt([tube([(.110 * s, 0, .140), (.118 * s, -.010, .060)], [.054, .046], n=10, m=16), orb((.122 * s, -.040, .036), (.056, .078, .036), 12, 18)], .0076, 5, 900, 12)
        main += paint(P, T, FUR, [], 1.0) + toes((.122 * s, -.114, .036), .034)
    for s, q in ((-1, [(-.255, -.02, .370), (-.330, -.05, .345), (-.385, -.075, .385)]), (1, [(.255, -.02, .370), (.330, -.06, .365), (.370, -.11, .425)])):
        main += [gem(g, FUR, 1.0) for g in limb(q, [.042, .040, .044], 14, 16)]
    q = [(.02, .220, .200), (.05, .330, .190), (.075, .400, .270), (.055, .400, .390)]
    P, T = out(*tube(q, [.045, .080, .100, .092, .055, .006], n=34, m=24, exact=True))
    _, _, f = along(q, [.05, .09, .1, .02])
    main += paint(P, T, hexc("b07848"), [(lambda p: np.cos(f(p)[0] * 17) * -1 - .10, FUR)], 1.1, .16)
    # 小枝のつえ
    main += [gem(tube([(.350, -.135, .200), (.372, -.135, .430), (.405, -.130, .640), (.400, -.13, .720)], [.016, .017, .014, .010], n=18, m=10, exact=True), hexc("7a4e2c"), .9), gem(tube([(.392, -.13, .560), (.440, -.13, .640), (.480, -.13, .670)], [.012, .010, .007], n=10, m=8, exact=True), hexc("7a4e2c"), .8)]
    main += leaf((.400, -.13, .715), (.350, -.15, .800), .030, LEAF, hexc("a4e070"), (0, -1, .2)) + leaf((.478, -.13, .668), (.560, -.15, .700), .028, LEAF, hexc("a4e070"), (0, -1, .3)) + leaf((.400, -.13, .690), (.460, -.15, .760), .026, hexc("7cc84e"), hexc("b8ec86"), (0, -1, .3))
    fl = []
    for x, z, a in ((-.400, .690, .5), (.430, .300 + .58, -.4)):
        fl += leaf((x, 0, z), (x + .09 * np.cos(a), -.02, z + .09 * np.sin(a)), .030, hexc("e89a3a"), hexc("ffd070"), (0, -1, .3))
    FINER[0] = False
    return {"dongurin": main, "dongurin@eye": eye, "dongurin@shut": shut, "dongurin@float": fl}


# ---- 金: 小銭と、かに
def kozenigani():
    CRAB, CRAB2, COPPER, RIM, DEEP = hexc("ee5a3c"), hexc("ffb08a"), hexc("c88444"), hexc("e8ac60"), hexc("8a5226")
    FINER[0] = True
    c, R, d = A([0, 0, .470]), .330, .078
    # 銭: まるい板。まん中に四角い窓
    hx, hz = .150, .092
    n = 96
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    sq = lambda g: np.c_[(hx + g) * np.sign(np.sin(a)) * np.minimum(1, np.abs(np.sin(a)) * 1.32) ** .8, (hz + g) * np.sign(np.cos(a)) * np.minimum(1, np.abs(np.cos(a)) * 1.32) ** .8]
    ci = lambda r: np.c_[r * np.sin(a), r * np.cos(a)]
    ring = lambda q, y: np.c_[c[0] + q[:, 0], np.full(n, y), c[2] + q[:, 1]]
    mixq = lambda k: sq(.030) * (1 - k) + ci(R - .040) * k
    side = lambda s: [ring(sq(0), -.4 * d * s), ring(sq(.004), -d * 1.10 * s), ring(sq(.024), -d * 1.10 * s), ring(sq(.030), -d * .92 * s), ring(mixq(.33), -d * .92 * s), ring(mixq(.66), -d * .92 * s), ring(ci(R - .040), -d * .92 * s), ring(ci(R - .034), -d * 1.12 * s), ring(ci(R - .010), -d * 1.12 * s), ring(ci(R), -d * .92 * s)]
    G = side(1) + side(-1)[::-1]
    P, T = tri(G, cap=False)
    m = np.linalg.norm(P[T].mean(1) - c, axis=1)
    k = np.argmax(m)
    fn = np.cross(P[T[k, 1]] - P[T[k, 0]], P[T[k, 2]] - P[T[k, 0]])
    T = T if fn @ (P[T[k]].mean(0) - c) > 0 else T[:, ::-1]
    r = lambda p: np.hypot(p[:, 0], p[:, 2] - c[2])
    fr = lambda p: np.maximum(np.abs(p[:, 0]) / (hx + .027), np.abs(p[:, 2] - c[2]) / (hz + .027))
    main = paint(P, T, COPPER, [(lambda p: R - .037 - r(p), RIM), (lambda p: fr(p) - 1, RIM)], 1.15, .20)
    cb = bv(P, T)
    # 銭のもよう: 上下に波、左右に花
    for f in (-1, 1):
        for z in (.225, -.225):
            main += coil(cb, (0, c[2] + z), .050, DEEP, .0068, 1.9, f)
            for s in (1, -1):
                x = np.linspace(.062, .135, 14)
                main += trace(cb, np.c_[x * s, np.full(14, 2. * f), c[2] + z * (1 - .9 * (x - .05)) + .010 * np.sin(60 * x)], np.tile([0, -f, 0.], (14, 1)), [.004, .0062, .004], DEEP, .003)
        for s in (1, -1):
            for q in range(5):
                v = q * 2 * np.pi / 5
                main.append(decal(cb, (.232 * s + .024 * np.sin(v), c[2] + .024 * np.cos(v)), oval(.0125, .0125, 16), .003, DEEP, f, 2))
    # かに: 銭の中から顔を出す
    P, T = melt([orb((0, .005, .470), (.215, .100, .140), 20, 32), orb((0, .02, .300), (.170, .070, .120), 16, 26)], .0084, 4, 2000, 12)
    P[:, 1] = np.clip(P[:, 1], -.060, .060)
    b = bv(P, T)
    main += paint(P, T, CRAB, [], .6)
    main += [cheek(b, (.118 * s, .438), oval(.022, .014), hexc("ff9a80")) for s in (1, -1)] + smile(b, .432, .036, .010)
    eye, shut = round_eyes(b, .066, .486, .045, .054, hexc("5a3a34"), hexc("c89a88"), hexc("1e1418"))
    # はさみ
    fl = []
    for s in (1, -1):
        q = [(.300 * s, .0, .430), (.430 * s, -.020, .400), (.480 * s, -.030, .520)]
        main += [gem(g, CRAB, 1.0) for g in limb(q, [.042, .040, .046], 18, 16)]
        o = A([.490 * s, -.035, .610])
        P, T = melt([orb(o, (.082, .060, .085), 16, 22), tube([o + [.050 * s, 0, .030], o + [.085 * s, 0, .120], o + [.035 * s, 0, .195]], [.052, .046, .010], n=18, m=16), tube([o + [-.040 * s, 0, .040], o + [-.070 * s, 0, .110], o + [-.040 * s, 0, .165]], [.038, .032, .009], n=16, m=14)], .0072, 5, 1700, 14)
        main += paint(P, T, CRAB, [(lambda p, o=o: p[:, 2] * -1 + o[2] + .125, CRAB2)], 1.1, .17)
        for i, (y, z1) in enumerate(((-.040, .0), (.010, .0), (.055, .0))):       # 足
            x = .250 + .020 * i
            main += [gem(tube([(.215 * s, y, .300 - .03 * i), ((x + .130) * s, y * 1.8, .300 - .045 * i), ((x + .175 - .05 * (2 - i)) * s, y * 2.4, .100), ((x + .150 - .07 * (2 - i)) * s, y * 2.6, .006)], [.034, .032, .024, .006], n=24, m=12, exact=True), CRAB, .95)]
    # 右のはさみに、金貨
    P, T = lathe([(.01, -.016), (.074, -.016), (.084, -.008), (.084, .008), (.074, .016), (.01, .016)], (0, 0, 0), 36)
    rr = lambda p: np.hypot(p[:, 0], p[:, 1])
    sqr = lambda p: np.maximum(np.abs(p[:, 0]), np.abs(p[:, 1]))
    coin = turn(paint(P, T, hexc("d98a12"), [(lambda p: sqr(p) - .0185, hexc("7a4410")), (lambda p: sqr(p) - .0285, hexc("d98a12")), (lambda p: rr(p) - .062, hexc("f7c02c")), (lambda p: rr(p) - .068, hexc("a8660c"))], 1.0, .26), A([0, 0, 0]), 0, np.pi / 2)
    main += [(A(q[0]) + [.495, -.040, .815], *q[1:]) for q in coin]
    for x, z, k in ((.640, .860, .026), (.370, .905, .020), (-.560, .900, .022)):         # きらめき
        t = np.linspace(0, 2 * np.pi, 32, endpoint=False)
        w = k * (.28 + .72 * np.abs(np.cos(2 * t)) ** 3)
        fl.append(gem(out(*tri([np.c_[x + w * v * np.sin(t), np.full(32, y), z + w * v * np.cos(t)] for v, y in ((.05, -.010), (1, 0), (.05, .010))])), hexc("fff2a0"), .5, 0))
    FINER[0] = False
    return {"kozenigani": main, "kozenigani@eye": eye, "kozenigani@shut": shut, "kozenigani@float": fl}


# ---- 氷: かき氷と、しろくま
ICE, ICE2, ICE3, SYRUP = hexc("bfe8fa"), hexc("e8f9ff"), hexc("7cc4ea"), hexc("ff4f78")


def shaved(c, k=1., spoon=1):
    """ガラスの器に、いちごのかき氷"""
    c = A(c, float)
    sc = lambda prof: [(r * k, z * k) for r, z in prof]
    P, T = lathe(sc([(.02, 0), (.078, .002), (.082, .014), (.048, .030), (.055, .042), (.128, .060), (.165, .100), (.184, .160), (.176, .166), (.158, .140), (.05, .120)]), c, 60, 1., 34, lambda a, z: 1 + .030 * np.cos(10 * a) * (z > .07 * k))
    R = [grade(g, lambda p: (WHITE, .7 * sm(c[2] + .10 * k, c[2] + .16 * k, p[:, 2]))) for g in paint(P, T, hexc("bdeafc"), [], 1.1, .10)]
    S = [orb(c + A([0, 0, .175]) * k, (.158 * k, .158 * k, .075 * k), 16, 26), orb(c + A([0, 0, .240]) * k, (.115 * k, .115 * k, .080 * k), 14, 24), orb(c + A([0, 0, .305]) * k, (.062 * k, .062 * k, .050 * k), 12, 18)]
    S += [orb(c + A([.118 * np.sin(a), -.118 * np.cos(a), .195 + .012 * np.sin(3 * a)]) * k, (.044 * k,) * 3, 9, 14) for a in np.arange(9) * 2 * np.pi / 9 + .2]
    P, T = melt(S, .0080 * k, 4, 1900, 12)
    R += paint(P, T, hexc("f8fdff"), [(lambda p: c[2] + (.232 + .030 * np.sin(6 * np.arctan2(p[:, 1] - c[1], p[:, 0] - c[0]))) * k - p[:, 2], SYRUP)], 1.05, .10)
    b = bv(P, T)
    R += [spot(b, (c[0] - .040 * k, c[2] + .298 * k), .020 * k, .011 * k, hexc("ffd0dc"), .004, .5)]
    if spoon:
        o, e = c + A([.080, .02, .200]) * k, c + A([.215, .02, .385]) * k
        R += [gem(tube([o, (o + e) / 2, e], [.0095 * k, .0095 * k, .013 * k], n=10, m=9, exact=True), STEEL, .8), gem(orb(e, (.021 * k, .012 * k, .024 * k), 8, 12), STEEL, .7)]
    return R


def crystal(a, b, r, col=ICE3, line=.9):
    """氷の柱: 六角のおもかげを残し、角は丸く、先はとがる"""
    a, b = A(a, float), A(b, float)
    d = nrm(b - a)
    s = nrm(np.cross(d, [.31, .87, .2]))
    e = np.cross(d, s)
    t = np.linspace(0, 2 * np.pi, 30, endpoint=False)
    w = (1 + .085 * np.cos(6 * t))[:, None]
    L = np.linalg.norm(b - a)
    G = [a + d * L * u + (s * np.cos(t)[:, None] + e * np.sin(t)[:, None]) * w * r * k for u, k in ((0, .80), (.25, .96), (.50, 1), (.62, .97), (.72, .78), (.86, .42), (.96, .12), (1, .02))]
    g = gem(out(*tri(G)), col, line, .22)
    return grade(g, lambda p: (WHITE, .85 * sm(.45, 1., (p - a) @ d / L)))


def kakiguma():
    FUR, SHADE, PAD = hexc("f6fbff"), hexc("d4e8f6"), hexc("8fb4cc")
    ICY, BLUE = hexc("a4d4f2"), hexc("2f6fc4")
    FINER[0] = True
    cool = lambda g, lo, hi, k=.75: grade(g, lambda p: (ICY, k * sm(hi, lo, p[:, 2])))           # 下と先のほうほど、氷の青に
    S = [orb((0, .020, .230), (.205, .180, .200), 22, 32), orb((0, .010, .160), (.225, .195, .140), 20, 30)]
    P, T = melt(S, .0084, 6, 2300, 14)
    main = paint(P, T, FUR, [(lambda p: np.where(p[:, 1] < 0, (p[:, 0] / .125) ** 2 + ((p[:, 2] - .215) / .120) ** 2 - 1, 1.), WHITE)], 1.1, .13)
    main = [cool(g, .02, .20) for g in main]
    b0 = bv(P, T)
    u = np.linspace(0, 1, 18)
    bib = np.vstack([np.c_[-.080 - .052 * sm(0, .8, u), .118 - .215 * u], np.c_[np.linspace(-.132, .132, 34), -.097 - .022 * np.abs(np.sin(np.linspace(0, 4 * np.pi, 34)))], np.c_[.132 - .052 * sm(.2, 1, u), -.097 + .215 * u]])      # かき氷やさんの前かけ
    main += [decal(b0, (0, .245), bib * [1.07, 1.05], .012, hexc("f8fbff"), rings=7), decal(b0, (0, .245), bib, .016, BLUE, rings=7)]
    wv = np.linspace(-.120, .120, 40)
    main += [decal(b0, (0, .245), np.vstack([np.c_[wv, -.052 + .012 * np.sin(wv * 78)], np.c_[wv[::-1], -.074 + .012 * np.sin(wv[::-1] * 78)]]), .020, hexc("ffffff"), rings=2)]
    main += [decal(b0, (0, .288), oval(.047, .047, 40), .020, hexc("e8384a"), rings=3)]
    for k in range(3):                                                  # 赤い丸の中に、雪のしるし
        v = k * np.pi / 3
        main.append(decal(b0, (0, .288), stroke([(-.030 * np.sin(v), -.030 * np.cos(v)), (0, 0), (.030 * np.sin(v), .030 * np.cos(v))], [.0045, .0055, .0045]), .024, WHITE, rings=1))
    for s in (1, -1):                                                   # 肩から生えはじめた、小さな氷
        main += [crystal((.150 * s, .075, .330), (.262 * s, .120, .470), .034), crystal((.165 * s, .100, .270), (.292 * s, .160, .352), .028), crystal((.085 * s, .150, .330), (.128 * s, .240, .440), .027)]
    for s in (1, -1):
        P, T = melt([tube([(.110 * s, -.080, .090), (.185 * s, -.190, .085)], [.082, .072], n=12, m=18), orb((.195 * s, -.225, .092), (.076, .050, .086), 16, 22)], .0076, 5, 1500, 12)
        ft = bv(P, T)
        main += [cool(g, .02, .19) for g in paint(P, T, FUR, [], 1.0)] + [spike(((.197 + x) * s, -.262, .150 + y), ((.197 + x * 1.25) * s, -.300, .176 + y), .0125, ICY, .8) for x, y in ((-.044, .0), (0, .016), (.044, .0))] + [decal(ft, (.197 * s, .076), oval(.036, .030, 28), .004, PAD, rings=3)] + [decal(ft, ((.197 + x) * s, z), oval(.0125, .0145, 16), .004, PAD, rings=2) for x, z in ((-.040, .122), (-.002, .142), (.036, .124))]
        P, T = melt(limb([(.170 * s, -.030, .330), (.205 * s, -.110, .240), (.150 * s, -.180, .190)], [.062, .060, .054], 16, 16), .0074, 5, 900, 12)
        main += [cool(g, .15, .27) for g in paint(P, T, FUR, [], 1.0)] + [spike(((.150 + x) * s, -.222, .176), ((.140 + x * 1.2) * s, -.262, .146), .0125, ICY, .8) for x in (-.030, 0, .030)]
    main += [gem(orb((0, .215, .150), (.052, .046, .050), 12, 18), FUR, 1.0)]
    # 頭
    c = A([0, -.010, .520])
    S = [orb(c, (.225, .200, .185), 24, 34), orb(c + [0, -.030, -.055], (.232, .195, .125), 20, 32), orb(c + [0, -.170, -.055], (.078, .062, .054), 14, 20)]
    S += [orb(c + [.165 * s, .020, .150], (.062, .042, .060), 14, 20) for s in (1, -1)]
    P, T = melt(S, .0078, 7, 5200, 14)
    b = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: np.where((p[:, 1] < .0) & (p[:, 2] > .62), np.hypot(np.abs(p[:, 0]) - .172, p[:, 2] - .672) - .030, 1.), hexc("ffc0cc"))], 1.1, .12)
    main += [cheek(b, (.158 * s, .455), oval(.032, .020), hexc("ffb0b8")) for s in (1, -1)] + [decal(b, (0, .492), oval(.026, .018, 28), .007, hexc("34405c"), rings=3), decal(b, (-.007, .498), oval(.008, .004, 14), .010, WHITE, rings=1)] + smile(b, .448, .034, .012)
    eye, shut = round_eyes(b, .094, .532, .037, .045, hexc("4a78b0"), hexc("b8e8ff"), hexc("1c2844"))
    main += shaved((0, .010, .672), .98)
    fl = []
    for x, z, k in ((-.350, .720, .030), (.360, .640, .034), (.330, .930, .022), (-.310, .980, .022)):       # 雪のつぶ
        for a in range(3):
            v = a * np.pi / 3
            fl.append(gem(tube([(x - k * np.cos(v), 0, z - k * np.sin(v)), (x + k * np.cos(v), 0, z + k * np.sin(v))], [k * .20, k * .20], n=6, m=8, exact=True), ICE2, .6, 0))
    FINER[0] = False
    return {"kakiguma": main, "kakiguma@eye": eye, "kakiguma@shut": shut, "kakiguma@float": fl}


def kakiguma2():
    FUR, SHADE = hexc("eef8ff"), hexc("a9daf4")
    cool = lambda gs, lo_=.0, hi=.0: gs
    FINER[0] = True
    main = []
    # 足: 氷の柱のような太い足
    for s in (1, -1):
        P, T = melt([tube([(.165 * s, .010, .400), (.215 * s, -.005, .230), (.225 * s, -.010, .080)], [.170, .142, .122], n=20, m=24), orb((.230 * s, -.075, .062), (.135, .165, .064), 16, 26)], .0100, 8, 2200, 14)
        main += [grade(g, lambda p: (SHADE, .75 * sm(.34, .05, p[:, 2]))) for g in paint(P, T, FUR, [], 1.1, .14)]
        main += [spike((x * s, -.215, .055), (x * s * 1.02, -.275, .022), .026, hexc("6fb4dc"), .9) for x in (.165, .230, .295)]
    # 胴: どっしり、胸の毛が逆立つ
    S = [orb((0, .020, .760), (.360, .255, .250), 26, 38), orb((0, .020, .520), (.300, .235, .220), 22, 34), orb((0, .060, .900), (.290, .220, .170), 20, 30)]
    P, T = melt(S, .0108, 8, 3000, 14)
    main += [grade(g, lambda p: (SHADE, .55 * sm(.60, .35, p[:, 2]))) for g in paint(P, T, FUR, [], 1.1, .14)]
    fl = []
    for x, z, l in ((0, .900, .27), (-.095, .930, .24), (.095, .930, .24), (-.190, .960, .20), (.190, .960, .20), (-.050, .800, .20), (.050, .800, .20), (0, .700, .17), (-.130, .800, .16), (.130, .800, .16)):
        y = -.165 + .9 * x * x
        fl += limb([(x * .85, y, z), (x, y - .085, z - l * .5), (x * 1.05, y - .070, z - l)], [.080, .056, .008], 14, 14)
    P, T = melt(fl, .0085, 6, 2600, 14)
    main += [grade(g, lambda p: (hexc("9fd6f4"), .85 * sm(.86, .54, p[:, 2]))) for g in paint(P, T, hexc("f8fdff"), [], 1.05, .12)]
    # 腕: 氷をまとった、大きなこぶし
    for s in (1, -1):
        q = [(.310 * s, .020, .920), (.470 * s, .000, .760), (.520 * s, -.060, .560), (.490 * s, -.140, .400)]
        P, T = melt([tube(q, [.165, .150, .145, .130], n=26, m=24), orb((.485 * s, -.150, .365), (.142, .130, .118), 18, 26)], .0098, 7, 3000, 14)
        main += [grade(g, lambda p: (SHADE, .80 * sm(.66, .36, p[:, 2]))) for g in paint(P, T, FUR, [], 1.1, .15)]
        main += [spike(((.485 + dx) * s, -.245, .330), ((.485 + dx * 1.1) * s, -.320, .262), .028, hexc("6fb4dc"), .9) for dx in (-.090, -.030, .032, .092)]
        for a, b_, r in (((.500, -.02, .620), (.690, .02, .760), .062), ((.560, -.04, .520), (.740, -.02, .580), .050)):       # ひじの氷
            main.append(crystal(A(a) * [s, 1, 1], A(b_) * [s, 1, 1], r))
        for a, b_, r in (((.300, .040, .960), (.520, .080, 1.290), .098), ((.380, .030, .920), (.680, .060, 1.120), .086), ((.240, .100, .980), (.330, .200, 1.300), .074), ((.420, .020, .860), (.690, .00, .930), .062)):      # 肩の氷山
            main.append(crystal(A(a) * [s, 1, 1], A(b_) * [s, 1, 1], r))
    for a, b_, r in (((0, .200, .860), (0, .390, 1.170), .095), ((-.130, .220, .760), (-.220, .420, .980), .078), ((.130, .220, .760), (.220, .420, .980), .078), ((0, .230, .620), (0, .420, .760), .074)):      # 背中
        main.append(crystal(a, b_, r))
    # 頭
    c = A([0, -.090, 1.150])
    S = [orb(c, (.190, .180, .165), 22, 32), orb(c + [0, -.030, -.060], (.185, .165, .105), 18, 28), tube([c + [0, -.120, -.025], c + [0, -.215, -.045]], [.090, .070], n=12, m=20), orb(c + [0, -.222, -.045], (.068, .040, .052), 12, 18)]
    for s in (1, -1):
        S += [orb(c + [.140 * s, .030, .135], (.056, .038, .056), 14, 20)]
        for dz, l in ((-.02, .10), (-.08, .11), (-.13, .09)):
            S += limb([c + [.140 * s, -.01, dz], c + [(.165 + l * .5) * s, .0, dz - .035], c + [(.165 + l) * s, .01, dz - .045]], [.058, .036, .007], 12, 12)
    P, T = melt(S, .0078, 7, 6000, 16)
    b = bv(P, T)
    main += paint(P, T, hexc("f8fdff"), [(lambda p: np.where((p[:, 1] < -.05) & (p[:, 2] > 1.24), np.hypot(np.abs(p[:, 0]) - .146, p[:, 2] - 1.287) - .028, 1.), hexc("8fcdf0"))], 1.1, .14)
    for s in (1, -1):
        k = lambda *q: [(x * s, z) for x, z in q]
        main += [brush(b, (.084 * s, 1.186), k((-.050, -.022), (-.01, .008), (.040, .030), (.085, .044)), [.004, .017, .017, .003], .005, hexc("5aa8dc"), 25), brush(b, (.138 * s, 1.100), k((-.020, .010), (.030, -.010)), [.003, .008, .002], .004, hexc("8fcdf0"), 12)]
    main += [decal(b, (0, 1.128), oval(.032, .021, 28), .007, hexc("26365c"), rings=3), decal(b, (-.009, 1.135), oval(.009, .005, 14), .010, WHITE, rings=1)]
    main += [brush(b, (0, 1.064), [(-.056, -.006), (-.02, .004), (.02, .004), (.062, .010)], [.003, .006, .006, .003], .008, INK, 25)] + [decal(b, (x, 1.064), A([(-.010, .002), (0, .004), (.010, .002), (.003, .024), (-.003, .024)]), .010, WHITE, rings=1) for x in (-.038, .040)]
    eye, shut = glare(b, .082, 1.160, .044, .034, .006, .46, hexc("38a8f0"), hexc("d0fbff"))
    main += shaved((0, -.060, 1.290), .92)
    # のぼり旗: 背中に二本
    for s in (1, -1):
        o, e = A([.170 * s, .210, .900]), A([.420 * s, .260, 1.620])
        main += [gem(tube([o, e], [.0125, .0125], n=10, m=9, exact=True), WOOD, .8), gem(orb(e, (.020, .020, .020), 8, 12), GOLD, .7)]
        t = np.linspace(0, 1, 20)
        d = e - o
        G = []
        for u in t:
            h = .125 * (1 - .62 * u)
            m = e - d * .115 + A([.300 * u * s, .012 * np.sin(6 * u), .030 * np.sin(5 * u) - .02 * u])
            n_ = nrm(d) * h
            G.append(np.vstack([m + n_ * v + [0, -.006, 0] for v in np.linspace(1, -1, 9)] + [m + n_ * v + [0, .006, 0] for v in np.linspace(-1, 1, 9)]))
        P, T = out(*tri(G))
        main += paint(P, T, hexc("f8fdff"), [(lambda p, e=e, s=s: .10 - np.abs(np.sin((p[:, 0] - e[0]) * s * 21 + .55)) * .3 if False else -np.sin((p[:, 0] - e[0]) * 26 * s + .2), hexc("3f9fe0"))], 1.0, .12)
    fz = []
    for x, y, z, r in ((-.740, 0, 1.300, .042), (.780, 0, 1.350, .036), (.800, .05, .340, .040), (-.800, .05, .300, .034)):
        fz.append(crystal((x, y, z - r * 1.5), (x + .01, y, z + r * 1.8), r))
        fz.append(crystal((x, y, z - r * 1.3), (x - .01, y, z - r * 2.8), r * .85))
    FINER[0] = False
    return {"kakiguma2": main, "kakiguma2@eye": eye, "kakiguma2@shut": shut, "kakiguma2@float": fz}


# ---- ふしぎ: かぎと、カメレオン
def kagitcho():
    SKIN, BELLY, SPOT, DEEP = hexc("6cc450"), hexc("d8f0a0"), hexc("3a94c8"), hexc("3e8a3a")
    FINER[0] = True
    c = A([0, -.050, .580])
    # 体と、とさかの頭
    S = [orb((0, .040, .300), (.140, .150, .170), 20, 28), orb((0, .010, .420), (.105, .110, .100), 16, 22)]
    for s in (1, -1):
        S += [tube([(.090 * s, .040, .230), (.190 * s, -.020, .200), (.180 * s, -.010, .070)], [.072, .058, .036], n=18, m=16)]
        for d in ((.060, -.085), (.105, -.025)):
            S += limb([(.180 * s, -.010, .042), ((.180 + d[0] * .5) * s, -.010 + d[1], .030), ((.180 + d[0]) * s, -.020 + d[1] * 1.5, .026)], [.032, .024, .022], 10, 12)
    P, T = melt(S, .0076, 7, 3600, 14)
    main = paint(P, T, SKIN, [(lambda p: np.where(p[:, 1] < .0, (p[:, 0] / .088) ** 2 + ((p[:, 2] - .300) / .140) ** 2 - 1, 1.), BELLY)], 1.1, .16)
    bb = bv(P, T)
    main += [spot(bb, (x, z), r, r * .8, SPOT, .004) for x, z, r in ((-.118, .370, .013), (.120, .350, .016), (.124, .250, .012), (-.128, .260, .015))]
    S = [orb(c, (.170, .165, .128), 22, 32), orb(c + [0, -.080, -.040], (.150, .120, .085), 18, 28), tube([c + [0, .020, .080], c + [0, .070, .180], c + [0, .150, .260]], [.120, .080, .014], n=20, m=20, flat=1.35, out=(0, -1, 0))]
    S += [orb(c + [.140 * s, -.060, .040], (.082, .085, .086), 18, 24) for s in (1, -1)]
    P, T = melt(S, .0076, 6, 4600, 16)
    b = bv(P, T)
    main += paint(P, T, SKIN, [(lambda p: np.where(p[:, 1] < -.05, p[:, 2] - .520 + .10 * np.abs(p[:, 0]), 1.), BELLY)], 1.1, .16)
    main += [spot(b, (x, z), r, r * .8, col, .005) for x, z, r, col in ((0, .705, .017, SPOT), (-.040, .745, .012, SPOT), (.038, .752, .011, SPOT), (.010, .660, .010, DEEP), (-.030, .672, .008, DEEP))]
    main += [cheek(b, (.112 * s, .514), oval(.024, .014), hexc("ffb06a")) for s in (1, -1)] + [brush(b, (0, .520), [(-.105, .030), (-.055, -.004), (0, -.010), (.055, -.004), (.112, .038)], [.003, .0055, .006, .0055, .003], .006, INK, 41)] + [decal(b, (.018 * s, .562), oval(.0055, .0045, 12), .005, DEEP, rings=1) for s in (1, -1)]
    # 目: ぎょろりと飛び出す
    eye, shut = [], []
    for s in (1, -1):
        o = c + [.152 * s, -.092, .042]
        P, T = orb(o, (.066, .066, .068), 20, 28)
        e = bv(P, T)
        eye += [gem((P, T), hexc("ffd84a"), 1.0, .14), decal(e, (o[0] - .012 * s, o[2]), oval(.034, .040), .003, INK, rings=3), decal(e, (o[0] - .012 * s, o[2] - .016), oval(.022, .016, 24), .006, hexc("9a5a1e"), rings=2), decal(e, (o[0] - .022 * s, o[2] + .015), oval(.011, .012, 18), .008, WHITE, rings=1)]
        shut += [gem((P, T), SKIN, 1.0, .14), brush(e, (o[0], o[2]), [(-.045, .006), (0, -.010), (.045, .006)], [.004, .008, .004], .004, INK, 21)]
        main.append(gem(tube([o + [.070 * np.sin(v) * .98, .022, .072 * np.cos(v)] for v in np.linspace(0, 2 * np.pi, 34)], [.018, .018], n=34, m=10, exact=True), DEEP, .8))
    # うずまきの尾
    a = np.linspace(0, 3.6 * np.pi, 34)
    r = np.linspace(.135, .018, 34)
    o = A([-.300, .190, .260])
    sp = np.c_[o[0] - r * np.sin(a - .2), np.full(34, o[1]), o[2] - r * np.cos(a - .2)]
    pts = np.vstack([[(0, .150, .250), (-.120, .200, .150), (-.200, .195, .122)], sp[1::3]])
    P, T = out(*tube(pts, [.075, .058, .050, .046, .040, .032, .022, .012], n=70, m=16, exact=True))
    _, _, f = along(pts, [.06, .05, .04, .03], 120)
    main += paint(P, T, SKIN, [(lambda p: np.cos(f(p)[0] * 40) * -1 + .55, hexc("a8e070"))], 1.05, .15)
    # 背中の大きな金の鍵
    k0, k1 = A([-.060, .215, .200]), A([.330, .215, .740])
    d = nrm(k1 - k0)
    n_ = A([d[2], 0, -d[0]])
    main += [gem(tube([k0, k1], [.030, .030], n=12, m=14, exact=True), GOLD, 1.0, .2)] + [gem(tube([k1 + d * t, k1 + d * (t + .032)], [.044, .044], n=5, m=16, exact=True), BRASS, .9) for t in (-.060, .010)]
    for v in (0, 2 * np.pi / 3, -2 * np.pi / 3):
        q = k1 + d * .115 + (d * np.cos(v) + n_ * np.sin(v)) * .070
        main.append(gem(tube([q + (d * np.cos(w) + n_ * np.sin(w)) * .058 for w in np.linspace(0, 2 * np.pi, 34)], [.023, .023], n=34, m=12, exact=True), GOLD, 1.0, .2))
    for t, l in ((.050, .090), (.115, .065)):
        main.append(gem(tube([k0 + d * t, k0 + d * t - n_ * l * -1], [.022, .022], n=6, m=12, exact=True), GOLD, .9, .2))
    main += [gem(tube([(.105 * np.sin(v) * 1.35, .040 - .150 * np.cos(v) * 1.02, .330 + .10 * np.sin(v)) for v in np.linspace(0, 2 * np.pi, 40)], [.0125, .0125], n=40, m=9, exact=True), hexc("8a5a34"), .8)]      # たすき
    # 手に南京錠
    L = A([0, -.235, .235])
    P, T = melt([orb(L + [x, 0, z], (.036, .034, .036), 12, 16) for x in (-.050, .050) for z in (-.040, .040)] + [orb(L, (.080, .034, .070), 14, 20)], .0070, 6, 900, 10)
    lb = bv(P, T)
    main += paint(P, T, GOLD, [], 1.1, .2) + [decal(lb, (L[0], L[2] + .008), oval(.018, .018, 24), .004, INK, rings=2), decal(lb, (L[0], L[2] - .022), A([(-.007, .022), (.007, .022), (.013, -.020), (-.013, -.020)]), .004, INK, rings=1)]
    main += [gem(tube([(L[0] + .048 * np.cos(v), L[1], L[2] + .070 + .062 * np.sin(v)) for v in np.linspace(-.25, np.pi + .25, 22)], [.0135, .0135], n=22, m=10, exact=True), STEEL, .9)]
    for s in (1, -1):
        P, T = melt([tube([(.095 * s, -.010, .400), (.165 * s, -.110, .340), (.105 * s, -.225, .290)], [.050, .040, .032], n=18, m=14)] + [g for dz in (.028, -.022) for g in limb([(.105 * s, -.225, .285 + dz), (.070 * s, -.268, .285 + dz * 1.3)], [.022, .018], 8, 10)], .0070, 5, 1000, 12)
        main += paint(P, T, SKIN, [], 1.0)
    FINER[0] = False
    return {"kagitcho": main, "kagitcho@eye": eye, "kagitcho@shut": shut}
