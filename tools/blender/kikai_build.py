"""機械の妖（作者が採用したデザインシートの絵を、なめらかな立体に）
クアドラ（機神斬鬼・SS）と、4体そろえる A の仲間: 飛斬（鋼刃鳥）、鋼牙（鉄咬犬）、糸繰（機巧蜘蛛）、火槌（怨砲丸）
装甲は箱にせず、筒を開いたような丸みのある板を重ねる。ふちに金の線、関節に丸い軸。前 -Y、上 +Z"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import brush, fire, grade
from geo import A, nrm, path, sm, spline
from legend_build import ringof
from starters_build import bv
from tensei_build import frame, turn
from wild_build import lathe
from youkai_kit import FINER, decal, gem, melt, orb, oval, out, paint, soft, shade, tube

NAVY, DEEP, STEEL, DARK = hexc("33488e"), hexc("1b2654"), hexc("93a4c4"), hexc("2b2c3e")
NAVY_ = NAVY
GOLD, BRASS, RED, CORD, WHITE = hexc("e9ae34"), hexc("a8752c"), hexc("ff2a1e"), hexc("b8242a"), hexc("fbf8f0")
CURL = [(.1, 0, 1, .5, .7), (-.7, 0, .60, -.3, .45)]


# ---- 機械の部品
def basis(n, up=(0, 0, 1)):
    """n を手前の向き（-Y）にする回転"""
    n = nrm(A(n, float))
    u = A(up, float)
    if abs(n @ nrm(u)) > .95:
        u = A([0, 1., 0])
    x = nrm(np.cross(-n, u))
    z = np.cross(x, -n)
    return np.c_[x, -n, z]


def put(G, n, c, up=(0, 0, 1)):
    """正面向き・原点で作った部品を、n の向きにして c へ置く"""
    M = basis(n, up)
    return [(A(g[0], float) @ M.T + A(c), *g[1:4], *([g[4] @ M.T] if len(g) > 4 else [])) for g in G]


def rod(q, r, col, line=.95, n=22, m=18, tone=.40, flat=1., **k):
    n, m = max(3, round(n * .8)), max(6, round(m * .85))
    return gem(tube(q, r, n=n, m=m, exact=True, flat=flat, **k), col, line, tone)


def disc(r, h, col, hub=None, line=.9, tone=.42):
    """正面向きの丸い軸。ふちの丸い円板と、まん中のねじ"""
    P, T = out(*lathe([(.02 * r, -h), (r * .86, -h), (r, -h * .72), (r, h * .72), (r * .86, h), (.02 * r, h)], (0, 0, 0), 26 if r > .03 else 18, 1., 11 if r > .03 else 8))
    P = A(P)[:, [0, 2, 1]] * [1, -1, 1]
    R = [gem((P, T), col, line, tone)]
    if hub is not None:
        R += [gem(orb((0, -h, 0), (r * .60, h * .55, r * .60), 7, 16), hub, .6, .4), gem(orb((0, -h * 1.42, 0), (r * .26, h * .42, r * .26), 5, 12), col, .5, .4)]
    return R


def bolt(c, n, r, h, col=GOLD, hub=DARK):
    return put(disc(r, h, col, hub), n, c)


def gear(r, teeth, th, col, spokes=4, line=.9, tone=.42, hub=DARK, hole=.60):
    """正面向きの歯車。歯の角は、少し丸い"""
    m = teeth * 6
    a = np.arange(m) / m * 2 * np.pi
    k = np.arange(m) % 6
    s = np.where((k >= 1) & (k <= 2), 1., np.where((k == 0) | (k == 3), .55, 0.))
    ro = r * (.84 + .16 * s)
    row = lambda rr, y: np.c_[rr * np.sin(a), np.full(m, y), rr * np.cos(a)]
    g = [row(np.full(m, r * hole), th * .8), row(np.full(m, r * hole), -th * .8), row(np.full(m, r * (hole + .05)), -th), row(ro * .95, -th), row(ro, -th * .7), row(ro, th * .7), row(ro * .95, th), row(np.full(m, r * (hole + .05)), th), row(np.full(m, r * hole), th * .8)]
    R = [gem(tri(g, cap=False), col, line, tone)]
    for i in range(spokes):
        v = 2 * np.pi * i / spokes + .3
        R.append(rod([(0, 0, 0), (r * (hole + .06) * np.sin(v), 0, r * (hole + .06) * np.cos(v))], [r * .11, r * .13], col, .7, 6, 12))
    return R + disc(r * .26, th * 1.35, col, hub, .7)


def plate(q, r, half, out_, col, th=.012, trim=GOLD, n=20, m=20, line=1., tone=.38, tr=.0062, rivets=0, dark=None):
    """腕やすねをおおう、丸みのある装甲。q=中心の道、r=太さの並び、half=開き（ラジアン、並びでもよい）、out_=外の向き"""
    n, m = max(7, round(n * .62)), max(11, round(m * .66))
    Q = path(q, n)
    D = nrm(np.gradient(Q, axis=0))
    u = np.linspace(0, 1, n)
    I = lambda v: np.full(n, float(v)) if np.ndim(v) == 0 else (np.interp(u, np.linspace(0, 1, len(v)), v) if len(v) < 4 else spline(np.linspace(0, 1, len(v)), v, u))
    rr, hw = I(r), I(half)
    O = nrm(A(out_, float) - (D @ A(out_, float))[:, None] * D)
    E = np.cross(D, O)
    ang = lambda i, h: np.linspace(-h, h, m)[:, None]
    ring = lambda i, k: Q[i] + (rr[i] + k) * (np.cos(ang(i, hw[i])) * O[i] + np.sin(ang(i, hw[i])) * E[i])
    n = len(Q)
    G = [np.vstack([ring(0, th * .5), ring(0, th * .5)[::-1]])]
    for i in range(n):
        e = th * np.sqrt(np.clip(1 - np.abs(np.linspace(-1, 1, m)) ** 10, .04, 1))[:, None]
        lo, hi = ring(i, 0), ring(i, th)
        mid = (lo + hi) / 2
        G.append(np.vstack([mid + (hi - mid) * e / th, (mid + (lo - mid) * e / th)[::-1]]))
    G.append(np.vstack([ring(n - 1, th * .5), ring(n - 1, th * .5)[::-1]]))
    P, T = tri(G, cap=False)
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    j = 2 * (n // 2) * 2 * m + 0
    c = P[T].mean(1)
    k = np.argmin(np.linalg.norm(c - ring(n // 2, th)[m // 2], axis=1))
    T = T if f[k] @ O[n // 2] > 0 else T[:, ::-1]
    g = shade(P, T, soft(P, T), col, line, tone)
    if dark is not None:                                                          # 下へ向かって、色を深く
        g = grade(g, lambda p: (dark, .75 * sm(.35, 1.05, np.clip(((p - Q[0]) @ (Q[-1] - Q[0])) / ((Q[-1] - Q[0]) @ (Q[-1] - Q[0])), 0, 1.2))))
    R = [g]
    if trim is not None:
        L = np.vstack([ring(0, th * .7)[::2], A([ring(i, th * .7)[-1] for i in range(1, n - 1)]), ring(n - 1, th * .7)[::-1][::2], A([ring(i, th * .7)[0] for i in range(n - 2, 0, -1)]), ring(0, th * .7)[:1]])
        R.append(gem(tube(L, [tr, tr], n=46, m=6, exact=True), trim, .55, .42))
    for i in range(rivets):
        a = hw[n // 2] * .72 * (2 * i / max(1, rivets - 1) - 1)
        for w in (int(n * .16), int(n * .84)):
            p = Q[w] + (rr[w] + th) * (np.cos(a) * O[w] + np.sin(a) * E[w])
            R.append(gem(orb(p, (.0085,) * 3, 4, 8), GOLD, .45, .4))
    return R


def ridge(q, r, out_, col=GOLD, w=.013, a=.10, b=.86):
    """装甲のまん中を走る、もり上がった峰と、上下のびょう"""
    Q = path(q, 24)
    D = nrm(np.gradient(Q, axis=0))
    O = nrm(A(out_, float) - (D @ A(out_, float))[:, None] * D)
    rr = np.interp(np.linspace(0, 1, 24), np.linspace(0, 1, len(r)), r) if len(r) < 4 else spline(np.linspace(0, 1, len(r)), r, np.linspace(0, 1, 24))
    L = (Q + O * (rr + .010)[:, None])[int(24 * a):int(24 * b)]
    R = [gem(tube(L[::3], [.002, w, w * 1.15, w * .8, .002], n=20, m=10, exact=True), col, .7, .42)]
    return R + [gem(orb(Q[i] + (O[i] * np.cos(k) + np.cross(D[i], O[i]) * np.sin(k)) * (rr[i] + .012), (.0085,) * 3, 4, 8), GOLD, .45, .4) for i in (5, 18) for k in (-.72, .72)]


def blade(q, w, th, col, edge, side, n=26, line=1., hot=False):
    """刃: 片がわが厚く、もう片がわへ薄くなる。side=刃の向き。w=幅の並び"""
    Q = path(q, n)
    D = nrm(np.gradient(Q, axis=0))
    S = nrm(A(side, float) - (D @ A(side, float))[:, None] * D)
    N = np.cross(D, S)
    u = np.linspace(0, 1, n)
    W = spline(np.linspace(0, 1, len(w)), w, u) if len(w) > 3 else np.interp(u, np.linspace(0, 1, len(w)), w)
    W = np.maximum(W, .002)
    H = th * np.minimum(1, W / max(W) * 1.6)
    G = [np.vstack([q_ + s * k * a + n_ * h * b for a, b in ((-.50, 0), (-.46, .8), (-.30, 1), (.10, .72), (.44, .16), (.50, 0), (.44, -.16), (.10, -.72), (-.30, -1), (-.46, -.8))]) for q_, s, n_, k, h in zip(Q, S, N, W, H)]
    g = gem(tri(G), col, line, .10 if hot else .42)
    f = lambda p: ((p - Q[np.argmin(np.linalg.norm(p[:, None] - Q[None], axis=2), axis=1)]) * S[np.argmin(np.linalg.norm(p[:, None] - Q[None], axis=2), axis=1)]).sum(1) / max(W)
    return grade(g, lambda p: (edge, .95 * sm(.05, .42, f(p))))


def spikeclaw(o, d, up, l, r, col=DEEP, tip=STEEL):
    """とがった鋼の指"""
    o, d, up = A(o, float), nrm(A(d, float)), nrm(A(up, float))
    q = [o, o + d * l * .38 + up * l * .20, o + d * l * .74 + up * l * .06, o + d * l - up * l * .28]
    g = rod(q, [r * .9, r, r * .72, .0015], col, .95, 20, 14, .44)
    return [grade(g, lambda p: (tip, .85 * sm(.55, 1.0, (p - o) @ d / l)))]


def foot(o, d, r, l, n=3, heel=True):
    """かぎ爪の足: くるぶしの軸から、前へ3本、後ろへ1本"""
    o, d = A(o, float), nrm(A([d[0], d[1], 0.], float))
    e = np.cross([0, 0, 1.], d)
    P, T = melt([orb(o + [0, 0, .010], (r * 1.25, r * 1.25, r * 1.05), 16, 22), tube([o - d * r * .6, o + d * r * 1.3], [r * 1.0, r * .95], n=10, m=18)], .0060, 3, 900, 8)
    R = [*paint(P, T, NAVY, [], 1.0, .40)]
    for a in np.linspace(-.62, .62, n):
        v = d * np.cos(a) + e * np.sin(a)
        R += spikeclaw(o + v * r * .9 + [0, 0, -.002], v, (0, 0, 1), l, r * .62)
    if heel:
        R += spikeclaw(o - d * r * .8, -d, (0, 0, 1), l * .62, r * .5)
    return R


def twist(q, r, col, n=110, turns=16, line=.75):
    n = round(n * .72)
    """よった縄: 二本の筋が巻きあう"""
    Q = path(q, n)
    D = nrm(np.gradient(Q, axis=0))
    u = nrm(np.cross(D, [0, .3, 1.]))
    v = np.cross(D, u)
    a = np.linspace(0, turns * 2 * np.pi, n)[:, None]
    return [gem(tube(Q + (u * np.cos(a + p) + v * np.sin(a + p)) * r * .55, [r * .72, r * .72], n=n, m=7, exact=True), col, line, .26) for p in (0, np.pi)]


def shide(o, s, k=1., tilt=0.):
    """紙垂: 白い紙のいなずま折り"""
    o = A(o, float)
    R = []
    x = 0.
    for i in range(4):
        c = o + A([x * k, -.004 * i, -(.022 + .036 * i) * k])
        w, h = .020 * k, .021 * k
        p = lambda a, b, y: c + A([a * w + b * tilt * h, y, b * h + a * s * .30 * h])
        g = [[p(-.96, .96, y), p(.96, .96, y), p(.96, -.96, y), p(-.96, -.96, y)] for y in (.0035, -.0035)]
        R.append(gem(out(*tri(g)), WHITE, .7, .08))
        x += s * .017 * (1 if i % 2 == 0 else -.35) + s * .004
    return R


def tassel(o, l, r, col=CORD):
    """房かざり"""
    o = A(o, float)
    return [gem(orb(o, (r * .9,) * 3, 10, 14), GOLD, .7, .4), gem(lathe([(r * .5, 0), (r * .85, -.12 * l), (r * .95, -.45 * l), (r * 1.25, -l), (r * .3, -l * .97)], o, 22, 1., 14), col, .85, .24)]


# ---- クアドラ
BLACK, BLOOD, GORE = hexc("0c0d16"), hexc("a80a18"), hexc("6a0510")


def dip(chunk, a, b, at=.72, col=BLOOD, seed=0, hz=1.):
    """先のほうを、血にひたしたように染める。さかい目は、たれて波うつ"""
    a, d = A(a, float), A(b, float) - A(a, float)
    s = nrm(np.cross(d, [.3, .5, .8]))
    def f(p):
        u = (p - a) @ d / (d @ d)
        w = (p - a) @ s
        return col, sm(at - .010, at + .010, u + .075 * np.sin(w * 95 * hz + seed) + .045 * np.sin(w * 210 * hz + 2 * seed))
    return grade(chunk, f)


def fuse(chunks, blue, old):
    """青い板を、下へいくほど漆黒にとかす。どの板も、黒と青がまざって見える"""
    R = []
    for q in chunks:
        C = np.broadcast_to(A(q[2], float), (len(q[0]), 3))
        near_ = min(np.abs(C - n).max(1).min() for n in (blue, old))
        if near_ > .02 or len(q[0]) < 60:
            R.append(q)
            continue
        z = q[0][:, 2]
        u = (z - z.min()) / max(np.ptp(z), 1e-6)
        lum = np.clip((C - blue).max(1) * 1.5, 0, .8) * (C[:, 0] < .6) + (C[:, 0] >= .6)     # 刃先の光と金は、のこす
        k = .97 * sm(.92, .34, u) * (1 - lum)
        R.append((q[0], q[1], C * (1 - k[:, None]) + BLACK * k[:, None], *q[3:]))
    return R


def drop(c, r, l):
    """血のしずく: 上が細く、下がまるい"""
    P, T = lathe([(.0005, l), (r * .16, l * .72), (r * .46, l * .38), (r * .86, l * .06), (r, -r * .30), (r * .80, -r * .82), (r * .42, -r * 1.10), (.0005, -r * 1.18)], (0, 0, 0), 26, 1., 20)
    P = A(P) + A(c)
    return [grade(gem((P, T), BLOOD, .8, .62), lambda p: (hexc("e8283a"), .75 * sm(c[2] - r * .2, c[2] + l * .7, p[:, 2]))), gem(orb(A(c) + [-r * .34, -r * .80, r * .05], (r * .20, r * .10, r * .30), 8, 12), hexc("ffd0d0"), 0, .05)]


def quadra():
    OLD = NAVY_
    NAVY, DEEP, STEEL, DARK, EDGE = hexc("1a3a9c"), hexc("0c0e19"), hexc("3a4668"), hexc("101119"), hexc("5f8af0")
    CORD = hexc("8e0c1a")
    FINER[0] = True
    body, main, fl = [], [], []
    # -- 後ろの胴: 背骨のような節が、後ろ足へつづく
    P, T = melt([orb((0, .400, .850), (.150, .260, .120), 24, 34), orb((0, .100, .850), (.150, .150, .120), 20, 30), orb((0, .600, .830), (.130, .110, .105), 18, 26)], .0085, 6, 2600, 12)
    body += paint(P, T, DARK, [], 1.1, .36)
    for i, y in enumerate((.70, .575, .450, .325, .200)):
        body += plate([(0, y + .045, .845), (0, y - .085, .850)], [.128 + .008 * i, .146 + .008 * i, .140 + .008 * i], 1.45, (0, 0, 1), NAVY, .014, GOLD, 12, 30, rivets=3, tr=.0055)
        z = .990 + .007 * i
        body.append(rod([(0, y - .02, z), (0, y + .020, z + .050), (0, y + .075, z + .075)], [.024, .017, .001], BLOOD, .9, 14, 12))
    # -- 腰から胸へ: 前かがみの胴
    P, T = melt([tube([(0, .110, .860), (0, .050, .980), (0, -.030, 1.090)], [.100, .074, .108], n=22, m=28), orb((0, -.050, 1.190), (.215, .165, .150), 22, 34), orb((0, .080, 1.230), (.190, .140, .130), 20, 30), tube([(0, -.100, 1.250), (0, -.215, 1.310)], [.100, .080], n=12, m=22)], .0085, 5, 3000, 12)
    body += paint(P, T, DARK, [], 1.1, .36)
    for i in range(4):                                                           # 腹の、かさなる鋼の板
        z = .915 + .046 * i
        y = .085 - .038 * i
        body += plate([(0, y, z - .026), (0, y - .012, z + .032)], [.098 - .006 * (1.5 - abs(i - 1.5)), .108 - .006 * (1.5 - abs(i - 1.5))], 1.15, (0, -1, .1), DEEP, .010, BRASS, 8, 26, .9, tr=.0040)
    for s in (1, -1):                                                            # 胸の板: 左右に分かれて、大きく張る
        body += plate([(.055 * s, -.040, 1.075), (.075 * s, -.055, 1.165), (.070 * s, -.045, 1.255), (.050 * s, -.040, 1.300)], [.112, .150, .138, .098], [.10, .78, .84, .40], (.42 * s, -1, .10), NAVY, .016, GOLD, 20, 24, dark=DEEP)
        body += plate([(.090 * s, .060, 1.120), (.105 * s, .055, 1.230), (.085 * s, .020, 1.330)], [.128, .150, .110], [.70, .95, .80], (.55 * s, 1, .35), NAVY, .016, GOLD, 18, 24, dark=DEEP)        # 背
    body += bolt((0, -.222, 1.180), (0, -1, .1), .034, .014, GOLD, BLOOD)
    for i, (y, z) in enumerate(((.02, 1.385), (.10, 1.365), (.18, 1.320), (.235, 1.250))):      # 首から背の、しころ状の板
        body += plate([(0, y + .050, z - .045), (0, y - .035, z - .020)], [.105 + .015 * i, .118 + .015 * i], 1.25, (0, .35 + .2 * i, 1), NAVY, .013, GOLD, 9, 26, .95, tr=.0050)
    # -- 刃の翼: 上に長い二枚、下に短い二枚
    for s in (1, -1):
        for a, b, c, w, th in (((.110, .190, 1.330), (.330, .300, 1.560), (.730, .470, 2.070), .094, .015), ((.130, .220, 1.250), (.360, .390, 1.260), (.760, .650, 1.140), .076, .013), ((.120, .210, 1.290), (.310, .400, 1.400), (.660, .740, 1.600), .070, .012)):
            a, b, c = (A(p) * [s, 1, 1] for p in (a, b, c))
            d = nrm(c - a)
            body.append(rod([a - d * .03, a + d * .09], [.030, .024], BRASS, .9, 8, 18))
            body.append(dip(blade([a + d * .05, b, c], [w * .50, w * 1.0, w * .96, w * .62, .002], th, NAVY, EDGE, (.6 * s, .1, -1), 110), a, c, .68, seed=w * 90))
            body[-1] = grade(body[-1], lambda p, a=a, d=d, L=np.linalg.norm(c - a): (BLACK, .95 * sm(.56, .20, ((p - a) @ d) / L)))
            body.append(blade([a + d * .03, a + d * .13, a + d * .24], [w * .9, w * 1.15, w * .70], th * 1.7, STEEL, hexc("d6deee"), (.6 * s, .1, -1), 12, .9))
            body += put(gear(w * .40, 10, .010, BRASS), (.2 * s, -1, .1), a + d * .115 + [0, -.024, 0])
    for s in (1, -1):                                                            # 背の噴射口: 奥が赤く燃える
        o, d = A([.105 * s, .215, 1.130]), nrm(A([.30 * s, 1, -.42]))
        P, T = lathe([(.030, -.05), (.046, -.03), (.050, .03), (.066, .11), (.070, .125), (.060, .125), (.050, .09), (.002, .07)], (0, 0, 0), 26, 1., 18)
        M = np.c_[nrm(np.cross(d, [0, 0, 1.])), np.cross(d, nrm(np.cross(d, [0, 0, 1.]))) * 1, d]
        body.append(grade(gem(out(P @ M.T + o, T), STEEL, .95, .44), lambda p, o=o, d=d: (hexc("d0101e"), 1. * (((p - o) @ d > .062) & (np.linalg.norm((p - o) - ((p - o) @ d)[:, None] * d, axis=1) < .053)))))
        body += [gem(tube([ringp for ringp in (o + d * z + (M[:, 0] * np.cos(v) + M[:, 1] * np.sin(v)) * rr for v in np.linspace(0, 2 * np.pi, 26))], [.0055, .0055], n=40, m=7, exact=True), GOLD, .5, .42) for z, rr in ((.030, .052), (.118, .070))]
    # -- 足: 前の二本は開いてふんばり、後ろの二本は大きくけりだす
    for s in (1, -1):
        for hip, knee, hock, ft, fd, k in (((.115, .030, .840), (.330, -.150, .640), (.375, .020, .330), (.385, -.075, .062), (.30, -1), 1.), ((.105, .580, .830), (.320, .520, .600), (.365, .800, .330), (.385, .730, .060), (.35, -.95), .92)):
            hip, knee, hock, ft = (A(p) * [s, 1, 1] for p in (hip, knee, hock, ft))
            o = nrm(A([.75 * s, -.65, .25]))
            main += [rod([hip, knee], [.064 * k, .040 * k], DARK, 1., 14, 20), rod([knee, hock], [.046 * k, .034 * k], DARK, 1., 14, 18), rod([hock, ft + [0, 0, .02]], [.034 * k, .036 * k], DARK, 1., 12, 18)]
            u = nrm(knee - hip)
            main += ridge([hip + u * .055, hip * .45 + knee * .55, knee + u * .012], [.078 * k, .094 * k, .068 * k, .050 * k], o + A([0, 0, .5]), STEEL, .012)
            main += plate([hip + u * .055, hip * .45 + knee * .55, knee + u * .012], [.078 * k, .094 * k, .068 * k, .050 * k], [.45, 1.45, 1.10, .08], o + A([0, 0, .5]), NAVY, .014, GOLD, 18, 24, dark=DEEP)
            v = nrm(hock - knee)
            main += plate([knee - v * .135 + o * .022, knee + v * .08, hock + v * .02], [.050 * k, .080 * k, .064 * k, .042 * k], [.05, 1.15, 1.30, .30], nrm(A([.35 * s, -1, .15])) if hip[1] < .3 else nrm(A([.8 * s, -.7, .15])), NAVY, .014, GOLD, 20, 24, dark=DEEP)       # すね当て。ひざ上へとがる
            main += ridge([knee - v * .135 + o * .022, knee + v * .08, hock + v * .02], [.050 * k, .080 * k, .064 * k, .042 * k], nrm(A([.35 * s, -1, .15])) if hip[1] < .3 else nrm(A([.8 * s, -.7, .15])), BLOOD, .015, .12, .92)
            main += plate([hock + (ft - hock) * .05, ft + [0, 0, .050]], [.042 * k, .052 * k, .060 * k], [.25, 1.2, 1.4], A([.2 * s, -1, .2]), DEEP, .011, BRASS, 12, 22, .9, tr=.0045)
            for c, r in ((knee, .046), (hock, .038)):
                main += bolt(c + A([.040 * s, 0, 0]) * k, (s, -.25, .1), r * k, .022 * k)
            main.append(rod([knee * .6 + hock * .4 + [.0, .055, 0], hock + [0, .060, .05]], [.011, .011], STEEL, .7, 8, 12))      # 油圧の棒
            main += foot(ft, (fd[0] * s, fd[1]), .038 * k, .195 * k)
            e_ = nrm(A([.55 * s, .75 if hip[1] < .3 else .9, .55]))                    # ひじ・かかとの刃
            main.append(blade([hock - e_ * .01, hock + e_ * .085, hock + e_ * .175 + [0, 0, .035]], [.034, .042, .002], .010, NAVY, EDGE, (0, .3, -1), 14, .95))
    # -- 草ずり: 腰からさがる小札の板
    for a, w, n_ in ((0, .62, 4), (-.95, .42, 3), (.95, .42, 3), (-1.75, .42, 3), (1.75, .42, 3)):
        d = A([np.sin(a), -np.cos(a), 0])
        for i in reversed(range(n_)):
            z = .872 - .058 * i
            c = A([0, .110, z]) + d * (.020 + .020 * i)
            body += plate([c + [0, 0, -.036], c + [0, 0, .034]], [.158 + .010, .150], w, d, NAVY if i < n_ - 1 else DEEP, .011, GOLD if i == n_ - 1 else None, 8, 18, .9, tr=.0055)
            for x in np.linspace(-.7, .7, 5 if a == 0 else 4):                    # 赤いおどし糸
                e = A([np.sin(a + x * w), -np.cos(a + x * w), 0])
                body.append(rod([c + e * .171 + [0, 0, .030], c + e * .176 + [0, 0, .004]], [.0062, .0062], CORD, .45, 3, 6))
    r_ = lambda v: A([.158 * np.sin(v), .105 - .158 * np.cos(v), .912 + .006 * np.sin(3 * v)])      # 赤い組ひもの帯と、花むすび
    body += twist([r_(v) for v in np.linspace(0, 2 * np.pi, 40)], .017, CORD, 90, 15)
    k = A([0, -.072, .905])
    for s in (1, -1):
        for a, l in ((.55, .080), (-.35, .070)):
            d = A([np.cos(a) * s, -.10, np.sin(a)])
            e = A([-np.sin(a) * s, 0, np.cos(a)])
            body.append(rod([k, k + d * l * .6 + e * l * .32, k + d * l, k + d * l * .6 - e * l * .32, k], [.0095, .0095], CORD, .7, 26, 9, .26))
        body.append(rod([k, k + [.022 * s, -.012, -.050], k + [.030 * s, -.004, -.105]], [.0085, .0085], CORD, .7, 12, 9, .26))
        body += tassel(k + [.030 * s, -.004, -.112], .058, .016)
    body.append(gem(orb(k + [0, -.012, 0], (.021, .017, .021), 12, 16), CORD, .8, .3))
    # -- しめ縄: 首もとから胸へたれる。紙垂とお札
    nk = lambda v: A([.205 * np.sin(v), -.085 - .150 * np.cos(v), 1.265 - .075 * np.cos(v)])
    body += twist([nk(v) for v in np.linspace(-2.2, 2.2, 40)], .023, hexc("dcb66a"), 110, 15)
    for v, s in ((-1.05, -1), (-.55, -1), (.10, 1), (1.10, 1)):
        body += shide(nk(v) + [0, -.022, -.018], s, 1.18)
    o = nk(.58) + [0, -.030, -.016]                                                 # お札（印は、読めない図がら）
    g = [[o + A([x * .027, y, -z]) for x, z in ((-1, 0), (1, 0), (1, .125), (-1, .125))] for y in (.003, -.003)]
    pt = out(*tri(g))
    body.append(gem(pt, hexc("fff4d8"), .8, .06))
    pb = bv(*pt)
    body += [brush(pb, (o[0], o[2] - .062), q, [.0022, .0036, .0022], .003, CORD, 17) for q in ([(-.014, .040), (.0, .046), (.014, .040)], [(0, .046), (.002, .020), (0, -.006)], [(-.014, .016), (.0, .010), (.014, .018)], [(-.012, -.014), (.010, -.018), (-.008, -.038), (.014, -.044)])]
    body += tassel(o + [.0, -.006, .006], .046, .012)
    # -- 肩と腕
    arms = {-1: ((-.262, -.040, 1.265), (-.430, -.130, 1.030), (-.400, -.390, .860)), 1: ((.262, -.040, 1.265), (.450, -.060, 1.010), (.400, -.300, .800))}
    for s in (1, -1):
        sh, el, ha = map(A, arms[s])
        main += [gem(orb(sh, (.082, .080, .080), 18, 26), DARK, 1., .38), rod([sh, el], [.056, .044], DARK, 1., 12, 20), rod([el, ha], [.040, .032], DARK, 1., 12, 18)]
        u = nrm(el - sh)
        main += plate([sh + u * .10, el - u * .035], [.070, .074, .062], 1.7, A([s, -.5, .2]), DEEP, .011, None, 10, 22, .9)
        v = nrm(ha - el)
        main += plate([el + v * .005, el + v * .11, ha - v * .015], [.054, .068, .056, .042], [.45, 1.5, 1.5, 1.0], A([s, -.35, .55]), NAVY, .013, GOLD, 18, 24, dark=DEEP)       # こて
        main += ridge([el + v * .005, el + v * .11, ha - v * .015], [.054, .068, .056, .042], A([s, -.35, .55]), STEEL, .012)
        e_ = nrm(el - ha + A([.35 * s, .35, .10]))
        main.append(blade([el - v * .01 + e_ * .02, el + e_ * .10, el + e_ * .21], [.040, .048, .002], .011, NAVY, EDGE, (0, .4, -1), 14, 1.))      # ひじの刃
        main += plate([el - v * .055, el + v * .055], [.040, .064, .050], [.4, 1.1, .8], A([s * .9, .5, .25]), NAVY, .012, GOLD, 12, 18, .9)      # ひじ当て
        main += bolt(el + [.030 * s, -.040, 0], (s * .6, -1, .1), .036, .020)
        main += [gem(tube([ha - v * .018, ha + v * .006], [.046, .046], n=6, m=20, exact=True), GOLD, .8, .42)]
        # 大袖: 肩から外へさがる、五段の小札板
        o_ = nrm(A([.90 * s, -.34, .30]))
        for i in reversed(range(5)):
            c = sh + A([.020 * s, -.004, .060]) + A([.030 * s, -.004, -.058]) * i
            main += plate([c + A([-.006 * s, 0, -.034]) + A([.020 * s, 0, 0]), c + [0, 0, .036]], [.128 + .004 * i, .118 + .004 * i], [.98, .92], o_, NAVY if i < 4 else DEEP, .012, GOLD if i in (0, 4) else None, 9, 26, .95, tr=.0070 if i == 0 else .0055)
            for x in np.linspace(-.78, .78, 7):
                b0 = basis(o_)
                e = nrm(np.cross([0, 0, 1.], o_))
                w = nrm(nrm(o_ * [1, 1, 0]) * np.cos(x) + e * np.sin(x))
                q0 = c + w * (.137 + .004 * i)
                main.append(rod([q0 + [.004 * s, 0, .026], q0 + [.012 * s, 0, -.002]], [.0064, .0064], CORD, .45, 3, 6))
        main += plate([sh + [-.045 * s, .000, .098], sh + [.050 * s, -.010, .112]], [.040, .060, .052], 1.3, (0, -.2, 1), GOLD, .012, None, 10, 20, .9, .42)
        main += twist([sh + [-.06 * s, -.090, .080], sh + [.03 * s, -.115, .060], sh + [.085 * s, -.105, .000]], .010, CORD, 40, 6, .6)
        main += tassel(sh + [.090 * s, -.108, -.012], .075, .017)
        # 手
        d = nrm(A([.05 * s, -.55, -.80])) if s > 0 else nrm(A([-.2, -.75, -.35]))
        P, T = melt([orb(ha + d * .034, (.040, .036, .044), 14, 20)], .0055, 2, 500, 6)
        main += paint(P, T, DEEP, [], .95, .38)
        if s > 0:                                                                # 左手: ひらいた鋼の指
            e = nrm(np.cross(d, [0, 0, 1.]))
            for i, a in enumerate((-.55, -.18, .18, .55)):
                b = ha + d * .058 + e * .020 * (i - 1.5)
                f = nrm(d * np.cos(a) + e * np.sin(a))
                main.append(rod([b, b + f * .040 + [0, -.010, 0]], [.0150, .0135], NAVY, .8, 8, 12))
                main += spikeclaw(b + f * .040 + [0, -.010, 0], nrm(f + A([0, .15, -.3])), (0, -1, .2), .062, .0135)
            main += spikeclaw(ha + d * .030 + [-.034, -.010, 0], nrm(A([-.7, -.45, -.6])), (0, -1, 0), .070, .015)
    # -- 機巧刀: 赤く焼けた一本刀
    h = A([-.415, -.432, .835])
    d = nrm(A([-.50, -.42, -.62]))
    e0 = nrm(np.cross(d, [0, 1., 0]))
    main.append(rod([h - d * .135, h + d * .070], [.0215, .0225], CORD, 1., 14, 16, .26))
    for i in range(6):                                                           # 柄巻き
        c = h - d * (.120 - .033 * i)
        main += [ringof(lambda v, c=c, t=t: c + (e0 * np.cos(v) + np.cross(d, e0) * np.sin(v)) * .0235 + d * .010 * t * np.sin(2 * v), .0042, DARK, 24, 6, .4) for t in (1, -1)]
    main.append(gem(orb(h - d * .140, (.027, .027, .027), 12, 16), GOLD, .8, .42))
    main += put(disc(.062, .010, GOLD, None), d, h + d * .080)
    main.append(rod([h + d * .086, h + d * .120], [.026, .021], BRASS, .8, 6, 16))
    t0, t1 = h + d * .100, h + d * .860
    bow = nrm(np.cross(d, [0, 1., 0])) * -1
    if bow[2] > 0:
        bow = -bow
    q = [t0, t0 * .66 + t1 * .34 + bow * .020, t0 * .33 + t1 * .67 + bow * .018, t1 - bow * .030]
    main.append(blade(q, [.050, .050, .048, .040, .001], .0120, GORE, hexc("e01a2c"), bow, 48, 1., True))
    for u, l, k in ((.16, .040, .8), (.34, .066, 1.), (.47, .036, .7), (.62, .078, 1.1), (.80, .050, .9), (.93, .060, 1.)):       # 刃からたれる血
        b = spline(np.linspace(0, 1, 4), A(q), A([u]))[0] - [0, 0, .016]
        main.append(rod([b + [0, 0, .022], b - [0, 0, l * .45], b - [0, 0, l]], [.0125 * k, .0050 * k, .0062 * k, .0092 * k], BLOOD, .8, 16, 14, .66))
        main.append(gem(orb(b - [0, 0, l + .002], (.0108 * k, .0108 * k, .0125 * k), 12, 16), BLOOD, .8, .66))
    # 鞘: 左の腰から後ろへ
    a, b_, c = A([.150, -.060, .900]), A([.330, .250, .830]), A([.480, .620, .700])
    main.append(rod([a, b_, c], [.031, .031, .029], hexc("22284c"), 1., 36, 18, .5, flat=.72))
    for u, r in ((.0, .037), (.06, .036), (.22, .035), (.955, .034), (.995, .031)):
        Q = path([a, b_, c], 100); i = int(u * 98); f = nrm(Q[i + 1] - Q[i])
        main.append(rod([Q[i] - f * .010, Q[i] + f * .012], [r, r], GOLD if u else BRASS, .8, 6, 18, .42, flat=.8))
    main += twist([a + (c - a) * .16 + [-.03, 0, .035], a + (c - a) * .20 + [.020, 0, .045], a + (c - a) * .24 + [.04, .0, -.02]], .009, CORD, 36, 5, .6)
    main += tassel(a + (c - a) * .20 + [.036, -.020, -.030], .070, .015)
    # -- 頭: 兜。細長く、どの板の先も刃のようにとがる
    c = A([0, -.300, 1.335])
    top, _ = frame(turn(0, .12, .0), c, c + [0, -.050, .040], 1.26)
    B, E, Z = [], [], []
    B.append(gem(orb(c + [0, -.042, -.030], (.090, .110, .118), 22, 34), hexc("07070d"), .6, .1))          # 顔の奥のやみ
    t = np.linspace(0, 2 * np.pi, 84, endpoint=False)
    rows = []
    long_ = lambda th: np.where(np.cos(th) < 0, 1.34, 1.)                                      # うしろへ長い鉢
    for v in np.linspace(.03, np.pi * .54, 18):
        rad = np.sin(v) * (1 + .020 * np.cos(12 * t) * sm(.2, .8, v))
        rows.append(np.c_[c[0] + .108 * rad * np.sin(t), c[1] + .016 - .128 * rad * np.cos(t) * long_(t), c[2] + .016 + .122 * np.cos(v) + .020 * np.maximum(0, -np.cos(t)) * np.sin(v)])
    rows.append(np.c_[c[0] + .094 * np.sin(t), c[1] + .016 - .112 * np.cos(t) * long_(t), np.full(84, c[2] - .002)])
    B.append(grade(gem(out(*tri(rows)), NAVY, 1.05, .50), lambda p: (BLACK, .97 * sm(c[2] + .135, c[2] + .040, p[:, 2]))))
    crest = [c + [0, -.126, .070], c + [0, -.085, .140], c + [0, .030, .165], c + [0, .150, .130], c + [0, .260, .110]]          # 頭のまん中を走る刃
    B.append(blade(crest, [.012, .036, .046, .034, .002], .0095, GOLD, hexc("fff0a0"), (0, .1, 1), 26, 1.))
    for s in (1, -1):
        for a, l in ((.62, .20), (1.15, .24), (1.70, .28)):                                     # 鉢の筋
            q = [(c[0] + s * 1.03 * .108 * np.sin(v) * np.sin(a), c[1] + .016 - 1.03 * .128 * np.sin(v) * np.cos(a) * float(long_(a)), c[2] + .018 + .124 * np.cos(v) + .020 * max(0, -np.cos(a)) * np.sin(v)) for v in np.linspace(.35, np.pi * .50, 8)]
            B.append(rod(q, [.0036, .0036], GOLD, .35, 14, 7))
        # まびさし: V字に下がる、するどい眉の刃
        B.append(blade([c + [-.006 * s, -.176, .000], c + [.058 * s, -.160, .014], c + [.128 * s, -.086, .056], c + [.206 * s, .060, .190]], [.018, .040, .042, .002], .0115, NAVY, EDGE, (0, -.35, -1), 24, 1.1))
        B.append(rod([c + [.004 * s, -.186, .016], c + [.061 * s, -.167, .034], c + [.129 * s, -.091, .077], c + [.204 * s, .058, .197]], [.0046, .0052, .0046, .001], GOLD, .7, 22, 9, .46))
        # しころ: うしろへ流れる三枚の刃
        for k, (z, l, w) in enumerate(((.020, .190, .078), (-.034, .205, .080), (-.090, .185, .074))):
            o = c + A([(.098 + .010 * k) * s, .010, z])
            d = nrm(A([.62 * s, .92, -.16 - .22 * k]))
            B.append(blade([o - d * .035, o + d * l * .45, o + d * l], [w * .75, w, .003], .013, NAVY if k < 2 else DEEP, EDGE, (0, .15, -1), 18, 1.05))
            B.append(rod([o - d * .030 + [.012 * s, -.004, w * .30], o + d * l * .45 + [.012 * s, -.004, w * .34], o + d * l * .92], [.0055, .0055, .001], GOLD, .6, 16, 8, .46))
        B += bolt(c + [.112 * s, -.012, -.010], (s, -.30, .05), .021, .012, GOLD, CORD)
        # 前立: 細くするどい三日月
        q = [c + [.012 * s, -.168, .062], c + [.092 * s, -.176, .092], c + [.178 * s, -.150, .210], c + [.196 * s, -.070, .370], c + [.098 * s, .070, .560]]
        B.append(dip(blade(q, [.012, .027, .032, .023, .001], .0095, GOLD, hexc("fff3b0"), (s, -.1, -.1), 110, 1.1), q[0], q[-1], .74, seed=2 + s, hz=.25))
        # 面頬: 目の下から、あごの先へ切れこむ刃
        B.append(grade(blade([c + [.112 * s, -.030, .046], c + [.092 * s, -.108, -.040], c + [.050 * s, -.158, -.130], c + [.001 * s, -.200, -.228]], [.014, .052, .050, .002], .0130, NAVY, EDGE, (-.8 * s, -.2, .55), 26, 1.1), lambda p: (BLACK, .90 * sm(c[2] - .020, c[2] - .150, p[:, 2]))))
        B.append(rod([c + [.116 * s, -.040, .020], c + [.110 * s, -.102, -.070], c + [.066 * s, -.150, -.158], c + [.002 * s, -.198, -.233]], [.0036, .0048, .0044, .001], GOLD, .7, 22, 9, .46))
        B.append(blade([c + [.100 * s, -.055, -.070], c + [.158 * s, -.010, -.128], c + [.214 * s, .110, -.120]], [.034, .036, .002], .0100, DEEP, EDGE, (0, -.6, -1), 16, 1.))        # ほほから後ろへ流れる刃
        B.append(rod([c + [.066 * s, -.143, -.040], c + [.056 * s, -.166, -.100], c + [.024 * s, -.196, -.182]], [.0012, .0044, .0006], hexc("b80c1c"), .3, 26, 10, .62))      # 目の下から走る、一すじの血
        B += tassel(c + [.124 * s, .030, -.110], .080, .011)
    B.append(blade([c + [0, -.172, -.046], c + [0, -.194, -.090], c + [0, -.182, -.186]], [.006, .015, .001], .009, BLOOD, hexc("ff6a6a"), (0, -1, 0), 16, .9))       # 鼻すじの刃
    B.append(blade([c + [0, -.176, .034], c + [0, -.212, .100], c + [0, -.160, .240]], [.020, .029, .001], .0100, BLOOD, hexc("ff5a5a"), (0, -1, .1), 16, 1.))         # 前立のまん中の刃
    B += put(disc(.024, .011, GOLD, CORD), (0, -1, .1), c + [0, -.190, .054])
    # 赤い一つ目: 眉の刃と面頬のすき間から、切れ長にのぞく
    # 眉の刃の下で、V字につり上がる切れ長の光。まん中に一つの芯
    f = lambda x, y, z: c + [x, -.151 + y, -.034 + z]
    for g_, cols in ((E, (hexc("b4060c"), hexc("ff2a1c"), hexc("fff0dc"))), (Z, (hexc("3c0a12"), hexc("5e1420"), hexc("8a2a30")))):
        for w, dy, col in ((.0165, 0, cols[0]), (.0098, .009, cols[1])):
            for x in (1, -1):
                k = .55 + .45 * w / .0165
                g_.append(gem(tube([f(-.004 * x, -dy, -.001), f(.024 * x * k, .003 - dy, .008 * k), f(.056 * x * k, .024 - dy, .026 * k), f(.092 * x * k, .070 - dy, .058 * k)], [w * .85, w, w * .72, .0004], n=22, m=14, exact=True), col, 0, .04))
        g_.append(gem(orb(f(0, -.014, .001), (.0170, .008, .0082), 16, 28), cols[2], 0, .04))
    B, E, Z = top(B), top(E), top(Z)
    yaw_, _ = frame(turn(-.46), (0, 0, 0), (0, 0, 0))
    head, _ = frame(turn(.30), c, c)                                                # 体はななめ、顔は正面
    main = yaw_(body + main + head(B))
    E, Z = yaw_(head(E)), yaw_(head(Z))
    M = turn(-.46)
    for u, dz, k in ((.34, .165, 1.), (.62, .205, 1.25), (.80, .130, .85), (.95, .150, 1.05)):           # 刀から落ちる、血のしずく
        fl += drop(M @ (t0 * (1 - u) + t1 * u) - [0, 0, dz], .0165 * k, .046 * k)
    main = fuse(main, NAVY, OLD)
    FINER[0] = False
    return {"quadra": main, "quadra@eye": E, "quadra@shut": Z, "quadra@float": fl}


# ---- 4体の仲間
GLOW = (hexc("d80f10"), hexc("ff4a2c"), hexc("fff2d8"))
SMOKE = (hexc("8f95ab"), hexc("c3c8d8"), hexc("eef0f6"))
IRON, IRON_D = hexc("5f7298"), hexc("2f3a5c")


def lamp(c, n, r, up=(0, 0, 1), rim=BRASS, cols=GLOW):
    """光る目: 金のふちと、奥から赤→橙→白。戻り値は（ふち, ひらいた目, とじた目）"""
    R = put([ringof(lambda v: A([r * 1.10 * np.sin(v), 0, r * 1.10 * np.cos(v)]), r * .22, rim, 40, 9, .85, .42)], n, c, up)
    E, Z = [], []
    for g, w in ((E, 1), (Z, 0)):
        for k, (q, y, col) in enumerate(zip((1., .66, .33), (.0, .30, .50), cols)):
            g += put([gem(orb((0, -y * r, 0), (r * q, r * .36, r * q), 9, 20), col if w else hexc(("4a0d16", "6a1620", "a83434")[k]), 0, .04)], n, c, up)
    return R, E, Z


def puff(c, r, seed=0):
    """けむり: まるい玉がかさなった、もくもく"""
    c = A(c, float)
    a = seed * 1.3
    S = [orb(c, (r, r, r), 12, 18), orb(c + A([np.cos(a), .2, .35]) * r * .85, (r * .72,) * 3, 12, 18), orb(c + A([-np.sin(a) - .3, -.2, .55]) * r * .80, (r * .66,) * 3, 12, 18), orb(c + A([.2, 0, 1.1]) * r, (r * .58,) * 3, 12, 18)]
    P, T = melt(S, r * .12, 5, 420, 8)
    return [grade(gem((P, T), SMOKE[1], .85, .2), lambda p: (SMOKE[2], sm(c[2] - r * .3, c[2] + r * 1.1, p[:, 2])))]


def finish(name, main, eye, shut, fl, yaw=0., z=0., wings=None):
    """体をななめに向け、足もとを地面へ"""
    f, _ = frame(turn(yaw), (0, 0, 0), (0, 0, z))
    R = {name: f(main), name + "@eye": f(eye), name + "@shut": f(shut), name + "@float": f(fl)}
    if wings:
        R.update({name + "@wingL": f(wings[0]), name + "@wingR": f(wings[1])})
    return R


def hizan():
    """鋼刃鳥・飛斬: 刃の羽をひるがえし、上から切りこむ"""
    FINER[0] = True
    main, eye, shut, fl = [], [], [], []
    P, T = melt([orb((0, .06, .72), (.165, .215, .180), 24, 32), orb((0, -.07, .80), (.160, .150, .150), 22, 30), tube([(0, -.10, .88), (0, -.165, 1.02)], [.105, .090], n=12, m=24)], .0085, 6, 2200, 12)
    main += [grade(g, lambda p: (IRON_D, .8 * sm(.72, .54, p[:, 2]))) for g in paint(P, T, IRON, [], 1.05, .42)]
    for i, (z, y, r) in enumerate(((.655, .02, .182), (.745, -.05, .178), (.835, -.085, .165))):                              # 胸の、かさなる鋼板
        main += plate([(0, y + .010, z - .062), (0, y - .012, z + .050)], [r - .012, r], 1.25, (0, -1, .1), (hexc("8fa4cc"), hexc("7d93bf"), hexc("6b81ae"))[i], .013, BRASS if i == 2 else None, 16, 32, 1., .44, tr=.0060, rivets=3)
    main += [g for s in (1, -1) for g in bolt((.150 * s, -.045, .845), (s, -.35, .1), .062, .024, BRASS, DARK)]
    main += [ringof(lambda v, z=z, y=y, r=r: A([r * np.sin(v), y - r * np.cos(v), z + .02 * np.cos(v)]), .011, BRASS, 44, 9, .7, .42) for z, y, r in ((.955, -.140, .098), (.988, -.152, .094))]      # 首の輪
    # 頭
    c = A([0, -.200, 1.110])
    B, E, Z = [], [], []
    P, T = melt([orb(c, (.128, .140, .122), 24, 34), orb(c + [0, -.075, -.020], (.082, .080, .070), 18, 24)], .0065, 5, 2200, 10)
    B += paint(P, T, IRON, [], 1.05, .46)
    B += plate([c + [0, .01, .020], c + [0, -.012, .080]], [.140, .112], 1.35, (0, -1, .12), hexc("8fa4cc"), .012, BRASS, 12, 30, 1., .46)                            # ひたいの板
    beak = rod([c + [0, -.110, -.004], c + [0, -.190, .006], c + [0, -.262, -.040], c + [0, -.276, -.110]], [.052, .046, .030, .002], GOLD, 1.1, 30, 24, .46, flat=1.)
    B.append(grade(beak, lambda p: (hexc("fff0a8"), .8 * sm(c[2] - .02, c[2] + .05, p[:, 2]))))
    B.append(rod([c + [0, -.110, -.048], c + [0, -.180, -.068], c + [0, -.222, -.088]], [.036, .026, .003], BRASS, 1., 16, 18))
    for s in (1, -1):
        r, e, z = lamp(c + [.088 * s, -.092, .012], (.72 * s, -.75, .02), .042)
        B += r; E += e; Z += z
        B.append(blade([c + [.045 * s, -.158, .062], c + [.105 * s, -.110, .078], c + [.165 * s, -.010, .115]], [.010, .036, .030, .004], .012, DEEP, STEEL, (0, .1, -1), 14, 1.))      # つり上がった、まゆの刃
    for i, (x, l, a) in enumerate(((0, .235, .70), (.040, .195, .50), (-.040, .195, .50), (.078, .150, .26), (-.078, .150, .26))):                                                 # 冠の刃
        o = c + [x, .045, .100 - abs(x) * .4]
        d = nrm(A([x * 3.2, .62, a]))
        B.append(blade([o - d * .02, o + d * l * .5 + [0, -.012, 0], o + d * l], [.040, .052, .040, .003], .011, (hexc("d8573a"), BRASS)[i % 2] if i else hexc("d8452e"), hexc("ffd98a"), (0, -1, .4), 16, 1.))
    top, _ = frame(turn(-.14, .10, .16), c, c, 1.10)
    main += top(B); eye += top(E); shut += top(Z)
    # 翼: 肩に歯車、刃の羽が扇に
    wings = []
    for s in (1, -1):
        W = []
        a, el, tip = (A(p) * [s, 1, 1] for p in ((.135, .010, .860), (.330, .070, 1.080), (.620, .110, 1.250)))
        if s < 0:
            el, tip = A([-.350, .060, 1.000]), A([-.640, .060, 1.020])
        W += [rod([a, el], [.046, .040], DARK, 1., 12, 18), rod([el, tip], [.040, .022], BRASS, 1., 14, 18)]
        ax = nrm(tip - a)
        dn = nrm(np.cross(ax, [0, 1., 0]) * (1 if np.cross(ax, [0, 1., 0])[2] < 0 else -1))
        for row, (m, l0, l1, w, lift, col, edge) in enumerate(((10, .34, .62, .086, .018, hexc("7389b8"), hexc("eef4ff")), (8, .20, .32, .074, -.010, hexc("93a8d0"), hexc("ffffff")), (6, .11, .17, .062, -.034, BRASS, hexc("ffe6a0")))):
            for i in range(m):
                u = (i + .4) / m
                o = (a * (1 - u / .42) + el * (u / .42)) if u < .42 else (el * (1 - (u - .42) / .58) + tip * ((u - .42) / .58))
                d = nrm(dn * (1.05 - .95 * u ** 1.3) + ax * (.10 + 1.25 * u ** 1.5) + A([0, .10, 0]))
                l = l0 + (l1 - l0) * np.sin(np.pi * min(1, .12 + u * .62))
                p = [o + [0, lift, 0] - d * .02, o + d * l * .5 + [0, lift + .012, 0], o + d * l + [0, lift, 0]]
                W.append(blade(p, [w * .55, w, w * .92, .003], .0085, col, edge, np.cross(d, [0, 1., 0]) * s, 13, .85))
        W += plate([a + ax * .03, el, tip - ax * .06], [.050, .056, .040, .026], 1.5, A([.1 * s, -1, .55]), hexc("6b81ae"), .012, BRASS, 18, 18, 1.)
        W += put(gear(.112, 14, .017, BRASS, 5, 1., .46, hexc("d8452e")), (.12 * s, -1, .15), el + [0, -.075, -.010])
        wings.append(W)
    for i in range(7):                                                                         # 尾: 七枚の刃
        k = i - 3
        d = nrm(A([.30 * k, .95, -.30 + .03 * abs(k)]))
        o = A([.022 * k, .225, .690])
        main.append(blade([o, o + d * .20, o + d * (.46 - .025 * abs(k))], [.040, .078, .072, .004], .010, hexc("7389b8"), hexc("eef4ff"), (1 if k >= 0 else -1, 0, 0), 16, .95))
    main += put(gear(.060, 10, .014, BRASS), (0, .2, 1), (0, .235, .735))
    # 足: 長い金の爪を前へ
    for s in (1, -1):
        hip, kn, an = A([.085 * s, .010, .600]), A([.120 * s, -.070, .480]), A([.120 * s, -.180 - .05 * s, .395])
        main += [rod([hip, kn], [.062, .038], IRON, 1., 12, 20), rod([kn, an], [.026, .024], BRASS, 1., 10, 16)]
        main += plate([hip + [0, 0, .01], kn + [0, 0, .01]], [.074, .052], 1.3, (.3 * s, -1, .2), hexc("8fa4cc"), .011, BRASS, 12, 20)
        main += bolt(kn + [.012 * s, -.006, 0], (s, -.3, 0), .036, .024, BRASS, DARK)
        main.append(gem(orb(an, (.036,) * 3, 12, 18), BRASS, .9, .42))
        for a_ in (-.58, 0, .58):
            v = nrm(A([np.sin(a_), -np.cos(a_), -.10]))
            q = [an, an + v * .070 + [0, 0, .012], an + v * .125 + [0, 0, -.030], an + v * .140 + [0, 0, -.115]]
            main.append(grade(rod(q, [.019, .021, .018, .0015], GOLD, .95, 22, 14, .46), lambda p, an=an: (hexc("fff3c0"), sm(.10, .17, np.linalg.norm(p - an, axis=1)))))
        main.append(rod([an, an + [0, .060, .0], an + [0, .085, -.080]], [.018, .018, .0015], GOLD, .95, 16, 14, .46))
    for p, r_ in (((-.52, -.22, .62), .6), ((.50, -.20, .55), -.5), ((.30, -.30, .36), 1.2)):              # 舞う刃の羽
        d = A([np.cos(r_), 0, np.sin(r_)])
        fl.append(blade([A(p) - d * .055, A(p) + [0, 0, .010], A(p) + d * .055], [.004, .030, .026, .002], .006, STEEL, WHITE, (0, .2, 1), 12, .7))
    tilt, _ = frame(turn(0, .16, -.10), (0, 0, .75), (0, 0, .78))
    FINER[0] = False
    return finish("hizan", tilt(main), tilt(eye), tilt(shut), fl, -.30, 0., [tilt(w) for w in wings])


def koga():
    """鉄咬犬・鋼牙: 前足をのばし、大きなあごでほえかかる"""
    FINER[0] = True
    main, eye, shut, fl = [], [], [], []
    P, T = melt([orb((0, -.150, .640), (.200, .200, .195), 24, 34), tube([(0, -.10, .640), (0, .16, .660), (0, .36, .690)], [.185, .150, .165], n=26, m=32), orb((0, .36, .680), (.165, .150, .165), 20, 30), tube([(0, -.22, .72), (0, -.36, .84)], [.135, .115], n=12, m=26)], .0085, 6, 2600, 12)
    main += [grade(g, lambda p: (IRON_D, .85 * sm(.66, .48, p[:, 2]))) for g in paint(P, T, DARK, [], 1.05, .42)]
    for i, (y, r) in enumerate(((.40, .182), (.27, .172), (.14, .172), (.01, .190), (-.12, .212), (-.25, .205))):      # 背から胴の鉄板
        z = .655 + .02 * (i == 5) + .02 * (i < 2)
        main += plate([(0, y + .085, z), (0, y - .070, z + .004)], [r - .010, r + .004], 1.75, (0, 0, 1), IRON if i % 2 else hexc("6d81aa"), .014, BRASS if i in (1, 4) else None, 14, 36, 1., .44, tr=.0070, rivets=5)
        o = A([0, y, z + r + .008])
        main.append(rod([o - [0, .012, .01], o + [0, .012, .058], o + [0, .040, .105 + .02 * (i > 2)]], [.030, .021, .0015], STEEL, 1., 18, 16, .46))
    main += [ringof(lambda v, k=k: A([(.142 - .006 * k) * np.sin(v), -.285 - .036 * k - .03 * np.cos(v), .765 + .034 * k + (.142 - .006 * k) * np.cos(v)]), .015, BRASS if k % 2 else hexc("9c3a30"), 44, 10, .7, .42) for k in range(4)]
    # 頭: 大きなあご
    c = A([0, -.440, .930])
    B, E, Z = [], [], []
    P, T = melt([orb(c, (.158, .155, .140), 24, 34), tube([c + [0, -.08, -.005], c + [0, -.22, -.020], c + [0, -.315, -.022]], [.104, .086, .074], n=20, m=28, flat=.80), orb(c + [0, .02, -.055], (.165, .120, .085), 18, 26)], .0065, 5, 3000, 10)
    B += [grade(g, lambda p: (IRON_D, .7 * sm(c[2] - .02, c[2] - .12, p[:, 2]))) for g in paint(P, T, IRON, [], 1.1, .46)]
    B += plate([c + [0, .06, .020], c + [0, -.10, .030], c + [0, -.29, .006]], [.146, .112, .076], [1.05, .85, .80], (0, .1, 1), hexc("7d93bf"), .013, BRASS, 22, 26, 1., .46, rivets=2)            # 鼻すじの板
    B += [gem(orb(c + [0, -.368, .018], (.040, .030, .030), 12, 18), INK, .8, .7)]
    jaw, _ = frame(turn(0, .56), c + [0, -.03, -.070], c + [0, -.03, -.075])
    J = []
    P, T = melt([tube([c + [0, .03, -.085], c + [0, -.13, -.105], c + [0, -.285, -.098]], [.108, .082, .066], n=20, m=26, flat=.52)], .0065, 4, 1300, 10)
    J += paint(P, T, IRON, [], 1.1, .44)
    J += plate([c + [0, .03, -.090], c + [0, -.13, -.108], c + [0, -.295, -.098]], [.112, .088, .070], [1.1, 1.05, 1.0], (0, 0, -1), hexc("7d93bf"), .011, BRASS, 16, 24, 1., .44)
    J.append(gem(orb(c + [0, -.13, -.066], (.060, .145, .016), 10, 22), hexc("c43a34"), .5, .3))
    for s in (1, -1):
        for y, l, x in ((-.275, .070, .044), (-.215, .040, .060), (-.160, .046, .068), (-.100, .040, .078)):
            J.append(rod([c + [x * s, y, -.080], c + [x * s * 1.05, y, -.080 + l * .6], c + [x * s * .95, y - .008, -.080 + l]], [.016, .012, .001], WHITE, .75, 10, 10, .2))
        for y, l, x in ((-.300, .090, .050), (-.235, .042, .066), (-.180, .050, .076), (-.125, .042, .084)):
            B.append(rod([c + [x * s, y, -.050], c + [x * s * 1.05, y, -.050 - l * .6], c + [x * s * .95, y - .006, -.050 - l]], [.018, .014, .001], WHITE, .75, 12, 10, .2))
        r, e, z = lamp(c + [.092 * s, -.128, .050], (.62 * s, -.74, .24), .036, rim=INK)
        B += r; E += e; Z += z
        B.append(blade([c + [.030 * s, -.205, .066], c + [.095 * s, -.150, .108], c + [.172 * s, -.040, .150]], [.014, .046, .040, .004], .016, IRON_D, hexc("7d93bf"), (0, -.2, -1), 16, 1.05))
        ear = [c + [.090 * s, .040, .095], c + [.120 * s, .062, .190], c + [.128 * s, .070, .285]]
        B.append(rod(ear, [.062, .044, .002], IRON, 1.05, 20, 20, .46, flat=.55))
        B.append(rod([p + A([.0, -.024, -.012]) for p in ear], [.038, .026, .001], hexc("9c3a30"), .6, 16, 14, .3, flat=.45))
        B += bolt(c + [.150 * s, -.020, -.060], (s, -.15, 0), .052, .024, BRASS, DARK)                       # あごの軸
        for k in range(3):                                                                    # ほほの、とがった板
            o = c + A([.140 * s, .050 + .03 * k, .030 - .060 * k])
            d = nrm(A([.75 * s, .75, .15 - .30 * k]))
            B.append(blade([o - d * .02, o + d * .06, o + d * (.135 - .015 * k)], [.050, .062, .045, .003], .013, IRON, hexc("a9bbdc"), (0, .1, -1), 12, 1.))
    B += jaw(J)
    top, _ = frame(turn(.10, -.02, .07), c, c, 1.14)
    main += top(B); eye += top(E); shut += top(Z)
    # 足
    for s in (1, -1):
        for front in (1, 0):
            if front:
                hip, kn, an, ft = A([.185 * s, -.150, .620]), A([.250 * s, -.090 - .16 * (s > 0), .390]), A([.245 * s, -.230 - .15 * (s > 0), .180]), A([.245 * s, -.265 - .15 * (s > 0), .055])
            else:
                hip, kn, an, ft = A([.160 * s, .370, .640]), A([.225 * s, .270, .420]), A([.225 * s, .480, .210]), A([.225 * s, .440, .055])
            main += [rod([hip, kn], [.082, .052], DARK, 1., 14, 22), rod([kn, an], [.044, .036], DARK, 1., 12, 20), rod([an, ft], [.034, .036], BRASS, 1., 8, 16)]
            u = nrm(kn - hip)
            main += plate([hip - u * .045, hip * .5 + kn * .5, kn - u * .02], [.100, .108, .074], [1.2, 1.4, 1.1], (s, -.35, .3), IRON, .015, BRASS, 18, 24, 1., .44, dark=IRON_D)
            main += plate([kn + (an - kn) * .06, kn * .5 + an * .5, an], [.066, .078, .056], 1.7, (.5 * s, -1, .1), hexc("6d81aa"), .013, BRASS, 16, 24, 1., .44, dark=IRON_D, rivets=2)
            main += bolt(hip + [.075 * s, -.02, .015], (s, -.25, .1), .060, .030, BRASS, DARK)
            for p, r_ in ((kn, .044), (an, .036)):
                main += bolt(p + [.032 * s, 0, 0], (s, -.2, 0), r_, .026, BRASS, DARK)
            P, T = melt([orb(ft + [0, -.020, -.004], (.074, .085, .050), 14, 22)] + [orb(ft + [x, -.088, -.014], (.030, .045, .034), 12, 16) for x in (-.044, 0, .044)], .0060, 3, 900, 8)
            main += paint(P, T, IRON, [], 1., .42)
            for x in (-.044, 0, .044):
                main.append(rod([ft + [x, -.115, -.010], ft + [x, -.150, .000], ft + [x, -.182, -.046]], [.018, .016, .0015], STEEL, .9, 14, 12, .46))
    # しっぽ: けむりをはく煙突
    q = [A([0, .480, .770]), A([0, .560, .860]), A([0, .590, .960]), A([.01, .600, 1.040])]
    main.append(rod(q[:3], [.040, .034, .032], DARK, 1., 16, 18))
    main.append(gem(lathe([(.034, -.02), (.046, 0), (.050, .03), (.064, .12), (.074, .15), (.066, .162), (.050, .15), (.002, .11)], q[2], 28, 1., 20), BRASS, 1., .44))
    main += [ringof(lambda v, z=z, r=r: q[2] + A([r * np.sin(v), r * np.cos(v), z]), .0075, DARK, 36, 8, .6, .4) for z, r in ((.030, .053), (.085, .060))]
    fl += puff(q[2] + [.02, .02, .250], .062, 0) + puff(q[2] + [-.055, .045, .370], .046, 2) + puff(q[2] + [.060, .05, .450], .032, 4)
    FINER[0] = False
    return finish("koga", main, eye, shut, fl, -.62)


def itoguri():
    """機巧蜘蛛・糸繰: 前の二本足をかかげ、赤い砲口をむける"""
    FINER[0] = True
    main, eye, shut, fl = [], [], [], []
    a = A([0, .330, .720])                                                            # まるい腹
    P, T = out(*lathe([(.02, -.265), (.120, -.240), (.205, -.165), (.250, -.040), (.245, .080), (.190, .185), (.100, .245), (.02, .260)], (0, 0, 0), 56, 1., 34))
    M = turn(0, -.55)
    main.append(grade(gem((A(P) @ M.T + a, T), hexc("4a3a5e"), 1.1, .50), lambda p: (hexc("251c38"), .9 * sm(.72, .52, p[:, 2]))))
    for v0 in (-.080, .070):                                                          # 真ちゅうのたが
        rr = .236 if v0 < 0 else .232
        main.append(ringof(lambda v: M @ A([rr * np.sin(v), rr * np.cos(v), v0]) + a, .0150, BRASS, 60, 10, .8, .44))
    for n, r_, t_ in (((0, .05, 1.), .135, 16), ((.86, -.22, .42), .090, 12), ((-.86, -.22, .42), .090, 12), ((.60, .72, .30), .080, 11), ((-.60, .72, .30), .080, 11)):      # 腹の、まわる歯車
        n = nrm(A(n))
        main += put(gear(r_, t_, .018, GOLD, 5, 1., .46, hexc("d8452e")), n, a + n * .252)
        main += put(disc(r_ * .62, .010, hexc("1c1630"), None, .5), n, a + n * .240)
    P, T = melt([orb((0, -.030, .620), (.165, .180, .125), 22, 32), orb((0, .10, .640), (.110, .110, .100), 16, 24)], .0080, 5, 1800, 10)
    main += paint(P, T, DARK, [], 1.05, .42)
    main += plate([(0, .115, .625), (0, -.02, .632), (0, -.155, .620)], [.120, .142, .118], 1.35, (0, 0, 1), BRASS, .016, GOLD, 18, 30, 1., .46, rivets=4)
    # 頭
    c = A([0, -.255, .640])
    B, E, Z = [], [], []
    P, T = melt([orb(c, (.135, .125, .112), 24, 34), orb(c + [0, -.06, -.045], (.090, .080, .060), 16, 24)], .0065, 5, 2000, 10)
    B += paint(P, T, IRON, [], 1.05, .48)
    B += plate([c + [0, .05, .012], c + [0, -.055, .030]], [.120, .108], [1.0, .75], (0, -.25, 1), hexc("8fa4cc"), .012, BRASS, 14, 24, 1., .46)
    for s in (1, -1):
        for p, n, r_ in (((.066, -.100, .018), (.45, -.88, .15), .046), ((.112, -.045, .058), (.80, -.45, .45), .024), ((.034, -.098, .078), (.20, -.85, .55), .020)):
            r, e, z = lamp(c + A(p) * [s, 1, 1], A(n) * [s, 1, 1], r_, rim=BRASS if r_ > .03 else INK)
            B += r; E += e; Z += z
        B.append(rod([c + [.055 * s, -.105, -.065], c + [.085 * s, -.165, -.100], c + [.045 * s, -.185, -.175]], [.026, .023, .0015], STEEL, 1., 20, 16, .48))      # きば
        B.append(rod([c + [.055 * s, -.103, -.063], c + [.075 * s, -.146, -.086]], [.032, .029], BRASS, .8, 6, 16))
    B.append(gem(orb(c + [0, -.122, .066], (.016, .012, .020), 8, 14), GOLD, .6, .5))
    # 砲: あごの下から、赤く光る口
    o, d = c + [0, -.060, -.085], nrm(A([0, -1, -.10]))
    b = basis(d)
    P, T = lathe([(.030, 0), (.040, .02), (.040, .12), (.054, .135), (.056, .185), (.046, .190), (.036, .172), (.002, .165)], (0, 0, 0), 28, 1., 24)
    M = np.c_[b[:, 0], np.cross(d, b[:, 0]), d]
    B.append(gem(out(P @ M.T + o, T), IRON_D, 1., .46))
    B += put([ringof(lambda v: A([.055 * np.sin(v), 0, .055 * np.cos(v)]), .009, BRASS, 34, 8, .7, .44)], d, o + d * .184)
    E += put([gem(orb((0, 0, 0), (.040, .014, .040), 9, 20), GLOW[0], 0, .02), gem(orb((0, -.008, 0), (.022, .014, .022), 9, 16), GLOW[2], 0, 0)], d, o + d * .174)
    Z += put([gem(orb((0, 0, 0), (.040, .014, .040), 9, 20), GLOW[0], 0, .02)], d, o + d * .174)
    top, _ = frame(turn(0, 0), c, c + [0, -.015, .020], 1.12)
    main += top(B); eye += top(E); shut += top(Z)
    # 八本の足: 鋼と真ちゅう。前の二本はかかげる
    for s in (1, -1):
        for i, (ang, reach, kz, tz) in enumerate(((-1.10, .40, 1.030, .800), (-.55, .60, .900, .0), (.12, .66, .930, .0), (.72, .68, .900, .0))):
            v = A([np.cos(ang) * s, np.sin(ang), 0])
            h = A([.100 * s, -.095 + .062 * i, .620])
            kn, an, tp = h + v * reach * .42 + [0, 0, kz - .620], h + v * reach * .82 + [0, 0, .5 * (kz + tz) - .64], h + v * reach * 1.02 + [0, 0, tz - .620]
            if i == 0:                                                               # ふりあげた前足
                an, tp = h + v * reach * .95 + A([0, -.03, .50 if s > 0 else .34]), h + v * reach * .98 + A([-.03 * s, -.30, .40 if s > 0 else .16])
            main += [rod([h, kn], [.034, .030], DARK, 1., 14, 16), rod([kn, an], [.028, .024], DARK, 1., 14, 16)]
            w = nrm(kn - h)
            up_ = nrm(A([v[0] * -.4, v[1] * -.4 - .2, 1.]))
            main += plate([h + w * .05, h * .5 + kn * .5, kn - w * .02], [.042, .050, .040], 1.75, up_, IRON, .011, None, 14, 18, .95, .46)
            w = nrm(an - kn)
            main += plate([kn + w * .035, kn * .5 + an * .5, an - w * .01], [.036, .046, .034], 1.75, v + [0, 0, .5], hexc("8a6a9c") if i % 2 else hexc("6d81aa"), .011, BRASS, 14, 18, .95, .46, tr=.0050)
            for p, r_ in ((h + v * .02, .044), (kn, .044), (an, .036)):
                e_ = nrm(np.cross(v, [0, 0, 1.]))
                main += put(disc(r_, .036, BRASS, DARK), e_ if e_[1] < 0 else -e_, p)
            main.append(grade(rod([an, an * .55 + tp * .45 + v * .022, tp], [.026, .023, .002], BRASS, 1., 22, 14, .46), lambda p, an=an, tp=tp: (hexc("fff0c0"), sm(.45, 1., np.linalg.norm(p - an, axis=1) / np.linalg.norm(tp - an)))))
    FINER[0] = False
    return finish("itoguri", main, eye, shut, fl, -.34)


def hizuchi():
    """怨砲丸・火槌: 導火線に火花をちらし、こぶしをふりあげて走る"""
    FINER[0] = True
    main, eye, shut, fl = [], [], [], []
    c, R0 = A([0, 0, .760]), .360
    P, T = out(*lathe([(.004, -R0), *[(R0 * np.cos(v), R0 * np.sin(v)) for v in np.linspace(-1.45, 1.45, 24)], (.004, R0)], (0, 0, 0), 72, 1., 44))
    main.append(grade(gem((A(P) + c, T), IRON, 1.15, .52), lambda p: (IRON_D, .95 * sm(.86, .48, p[:, 2]))))
    at = lambda az, el, k=1.: c + A([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)]) * R0 * k
    # 鉄板の継ぎ目とびょう
    main.append(ringof(lambda v: at(v, 0, 1.004), .0085, IRON_D, 90, 8, .55, .4))
    for az in (0, np.pi / 2, np.pi, -np.pi / 2):
        main.append(rod([at(az, e, 1.004) for e in np.linspace(-1.35, 1.35, 15)], [.0085, .0085], IRON_D, .55, 44, 9))
        for e in (-.85, -.52, -.22, .22, .52, .85):
            for k in (-1, 1):
                main.append(gem(orb(at(az + k * .13 / np.cos(e), e, 1.005), (.0155,) * 3, 6, 11), STEEL, .6, .5))
    for az, el, r_ in ((.95, .55, .105), (-1.05, -.50, .115), (2.3, .35, .12), (-2.2, -.2, .12)):                      # つぎはぎの真ちゅう板
        n = nrm(at(az, el) - c)
        main += put(disc(r_, .009, BRASS, None, .85), n, at(az, el, .988))
        main += [gem(orb(at(az, el, .99) + basis(n) @ A([np.cos(k) * r_ * .74, -.012, np.sin(k) * r_ * .74]), (.012,) * 3, 5, 10), GOLD, .5, .5) for k in np.arange(6) * np.pi / 3 + .3]
    # 中央のひとつ目
    f = c + A([0, -R0 * .955, .015])
    main += put(disc(.170, .022, BRASS, None, 1.05, .46), (0, -1, 0), f)
    main += [ringof(lambda v, r=r, y=y: f + A([r * np.sin(v), y, r * np.cos(v)]), w, col, 60, 11, .85, .46) for r, y, w, col in ((.158, -.020, .021, GOLD), (.118, -.030, .017, IRON_D))]
    main += [gem(orb(f + [.158 * np.cos(k), -.040, .158 * np.sin(k)], (.013,) * 3, 6, 12), DARK, .5, .5) for k in np.arange(8) * np.pi / 4 + .39]
    hot = (hexc("e2380c"), hexc("ff8a1c"), hexc("ffd65a"), hexc("fffbe6"))
    cool = (hexc("4a1810"), hexc("7a3014"), hexc("a85a24"), hexc("c88a50"))
    for g, col in ((eye, hot), (shut, cool)):
        g += [gem(orb(f + [0, -.022 - y, 0], (r, .024, r), 12, 30), k, 0, .03) for (r, y), k in zip(((.108, 0), (.080, .012), (.050, .020), (.024, .026)), col)]
    for s in (1, -1):                                                                    # おこったまぶた: ななめの鉄板
        main.append(blade([f + [.012 * s, -.066, .058], f + [.075 * s, -.062, .095], f + [.150 * s, -.040, .150]], [.040, .068, .060, .020], .016, IRON_D, BRASS, (0, 0, -1), 14, 1.1))
    # 導火線
    main.append(gem(lathe([(.094, -.03), (.100, 0), (.098, .050), (.078, .062), (.050, .064), (.004, .064)], c + [0, .02, R0 - .015], 36, 1., 20), hexc("a8322c"), 1., .46))
    main.append(ringof(lambda v: c + A([.101 * np.sin(v), .02 + .101 * np.cos(v), R0 + .004]), .010, GOLD, 48, 9, .7, .44))
    q = [c + [0, .02, R0 + .04], c + [.03, .03, R0 + .125], c + [.11, .04, R0 + .175], c + [.190, .03, R0 + .200]]
    main += twist(q, .019, hexc("d9c08c"), 60, 7, .8)
    o = q[-1]
    st = lambda r, n=9: [(r * (1 if i % 2 == 0 else .46) * np.sin(i * np.pi / n), r * (1 if i % 2 == 0 else .46) * np.cos(i * np.pi / n)) for i in range(2 * n)]
    for r, y, col in ((.092, .0, hexc("ff7a1c")), (.062, -.012, hexc("ffd23c")), (.032, -.022, hexc("fffbe0"))):              # 火花
        g = [[o + A([x * k, y + h, z * k]) for x, z in st(r)] for k, h in ((.05, .020), (1, .006), (1, -.006), (.05, -.020))]
        fl.append(gem(out(*tri(g)), col, .9 if r > .09 else 0, .04))
    fl += puff(o + [.080, .03, .130], .052, 1) + puff(o + [.150, .05, .215], .036, 3)
    # 赤い管の手足
    def hose(q, r):
        L = path(q, 60)
        k = 1 + .16 * np.cos(np.linspace(0, 2 * np.pi * 7, 60))
        g = tri(sweep_(L, r * k, 16))
        return gem(g, hexc("c4382e"), 1., .40)

    def sweep_(L, r, m):
        D = nrm(np.gradient(L, axis=0))
        u = nrm(np.cross(D, [.13, .21, .97]))
        w = np.cross(D, u)
        t = np.linspace(0, 2 * np.pi, m, endpoint=False)
        return [p + rr * (np.cos(t)[:, None] * a + np.sin(t)[:, None] * b) for p, a, b, rr in zip(L, u, w, r)]

    def fist(h, d, up):
        d, up = nrm(A(d, float)), nrm(A(up, float))
        e = np.cross(d, up)
        S = [orb(h + d * .030, (.062, .062, .062), 16, 22)] + [tube([h + d * .062 + e * x + up * .030, h + d * .088 + e * x - up * .004, h + d * .062 + e * x - up * .040], [.021, .023, .020], n=10, m=14) for x in (-.044, -.015, .015, .044)] + [tube([h + d * .020 - e * .055, h + d * .074 - e * .048 - up * .030], [.021, .019], n=8, m=14)]
        P, T = melt(S, .0055, 2, 1500, 8)
        return paint(P, T, DARK, [], 1., .44) + [ringof(lambda v: h - d * .022 + (e * np.cos(v) + up * np.sin(v)) * .046, .016, BRASS, 30, 9, .7, .44)]

    for s, sh, el, ha, d, up in ((-1, at(-1.45, .12, .99), A([-.520, -.040, .770]), A([-.500, -.150, 1.010]), (.10, -.25, 1), (0, -1, -.2)), (1, at(1.45, -.05, .99), A([.510, .060, .640]), A([.560, -.080, .470]), (.12, -.70, -.60), (0, -.5, .8))):
        n = nrm(sh - c)
        main += put(disc(.078, .026, BRASS, DARK, 1.), n, sh)
        main.append(hose([sh, el, ha], .040))
        main += fist(ha, d, up)
    for s, kn, an, toe in ((-1, A([-.190, -.200, .330]), A([-.200, -.250, .130]), (-.15, -1, .10)), (1, A([.180, .160, .310]), A([.210, .390, .260]), (.05, -.25, -1))):
        hp = at(s * .55 if s < 0 else 2.4, -1.02, .99)
        n = nrm(hp - c)
        main += put(disc(.076, .026, BRASS, DARK, 1.), n, hp)
        main.append(hose([hp, kn, an], .042))
        toe = nrm(A(toe, float))
        sole = nrm(A([0, 0, -1.]) if s < 0 else A([0, 1., -.25]))
        P, T = melt([orb(an + toe * .010 + sole * .030, (.066,) * 3, 14, 20), tube([an + sole * .050, an + toe * .085 + sole * .058, an + toe * .150 + sole * .054], [.056, .070, .052], n=14, m=20)], .0065, 3, 1100, 8)
        main += paint(P, T, DARK, [], 1.05, .46)
        main.append(ringof(lambda v: an - sole * .012 + A(basis(sole)) @ A([.054 * np.cos(v), 0, .054 * np.sin(v)]), .015, BRASS, 30, 9, .7, .44))
    tilt, _ = frame(turn(0, .13, -.06), (0, 0, .1), (0, 0, .1))
    FINER[0] = False
    return finish("hizuchi", tilt(main), tilt(eye), tilt(shut), tilt(fl), -.30, .0)
