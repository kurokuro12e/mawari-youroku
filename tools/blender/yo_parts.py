"""水と土の相棒（カサクラ・ハニウサの各3段階）で使う部品: 傘、波もよう、うずまき、水しぶき、よろい、腕、提灯。前 -Y、上 +Z"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import barrel, brush, drum, grade, limb, ribs, shell, spot
from geo import A, nrm, path, sm, spline
from starters_build import bv
from youkai_kit import cheek, decal, gem, melt, orb, oval, out, paint, skin, tube

WHITE = hexc("ffffff")


def trace(b, O, D, w, col, lift=.003, cut_=.12):
    """どの向きの面にも沿う細い帯（波や紋の線）。w は太さの並び。面から外れたところは描かない"""
    P, N, U = [], [], []
    n = len(O)
    for i, (o, d) in enumerate(zip(O, D)):
        h = b.ray_cast(tuple(o), tuple(d))
        if h[0] is not None and (not P or np.linalg.norm(A(h[0]) - P[-1]) < cut_):
            P.append(A(h[0])); N.append(A(h[1]) if A(h[1]) @ A(d) < 0 else -A(h[1])); U.append(i / (n - 1))
    if len(P) < 4:
        return []
    P, N, U = A(P), nrm(A(N)), A(U)
    for _ in range(3):
        N[1:-1] = nrm(N[:-2] + N[1:-1] * 2 + N[2:])
    s = nrm(np.cross(np.gradient(P, axis=0), N))
    m = len(P)
    k = (spline(np.linspace(0, 1, len(w)), w, U) * np.minimum(1, np.minimum(np.arange(m), np.arange(m)[::-1]) / 2 + .2))[:, None]
    Q = np.vstack([P + s * k, P + N * .0015, P - s * k]) + np.tile(N, (3, 1)) * lift
    T = A([t for i in range(m - 1) for a, c in ((0, m), (m, 2 * m)) for t in ([a + i, a + i + 1, c + i + 1], [a + i, c + i + 1, c + i])])
    f = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]])
    if (f * np.tile(N, (3, 1))[T[:, 0]]).sum() < 0:
        T = T[:, ::-1]
    return [(Q, T, col, 0, np.tile(N, (3, 1)))]


def wave_lines(tail=2.4):
    """波がしら: 左から寄せて、くるりと巻く。[(u, v), 太さ] の線を3本"""
    a = np.linspace(-np.pi / 2, -np.pi / 2 + 3.1 * np.pi, 46)
    r = np.linspace(1, .16, 46)
    lead = lambda k: np.c_[np.linspace(-tail, -.12, 14), -k + .34 * np.sin(np.linspace(-tail, -.12, 14) * 1.35) * np.linspace(1, 0, 14)]
    one = np.vstack([lead(1.0), np.c_[r * np.cos(a), r * np.sin(a)]])
    b = np.linspace(-np.pi / 2, .62 * np.pi, 24)
    two = np.vstack([lead(1.36), np.c_[1.36 * np.cos(b), 1.36 * np.sin(b)]])
    return [(one, [.3, 1, 1, .8, .5]), (two, [.2, .7, .8, .3])]


def waves(b, spots, rays, col, w=.0052, lift=.003):
    """spots: [(位置u, 位置v, 大きさ, 向き±1)]。rays(u, v) が面へ当てる光（始点, 向き）を返す"""
    R = []
    for u, v, s, d in spots:
        for q, k in wave_lines():
            O, D = rays(u + d * s * q[:, 0], v + s * q[:, 1])
            R += trace(b, O, D, A(k) * w, col, lift)
    return R


def around(c, depth=1.0):
    """たて軸のまわりの面（着物など）への光: u は横の長さ、v は高さ"""
    def f(u, v, r=.25):
        a = u / r
        d = np.c_[np.sin(a), -np.cos(a) * depth, 0 * a]
        return np.c_[c[0] + d[:, 0], c[1] + d[:, 1], v], -d
    return f


def coil(b, c, r, col, w=.0050, turns=2.2, face=-1, lift=.003, n=52, start=.10):
    """うずまき紋（正面 face=-1 / うしろ 1）"""
    a = np.linspace(0, turns * 2 * np.pi, n)
    k = r * np.linspace(start, 1, n)
    O = np.c_[c[0] + k * np.cos(a), np.full(n, 2. * face), c[1] + k * np.sin(a)]
    return trace(b, O, np.tile([0, -face, 0], (n, 1)), [w, w, w, w * .8], col, lift, r)


def turn(chunks, o, ax, a):
    """o を中心に、軸 ax（0,1,2）で a だけ回す。向きもいっしょに回す"""
    c, s = np.cos(a), np.sin(a)
    i, j = [(1, 2), (2, 0), (0, 1)][ax]
    M = np.eye(3)
    M[i, i] = M[j, j] = c
    M[i, j], M[j, i] = -s, s
    return [((A(q[0]) - o) @ M.T + o, *q[1:4], *([q[4] @ M.T] if len(q) > 4 else [])) for q in chunks]


def kasa(c, r, h, top, under, wood, line, n=14, zones=(), art=None, curve=1.22, cap=None, tip=.075):
    """番傘の頭: なだらかな円すい、骨の線、ふちから出た竹の先、てっぺんの頭ろくろ。c はふちの高さの中心"""
    c = A(c, float)
    m = n * 6
    w = np.linspace(0, 2 * np.pi, m, endpoint=False)
    rim = 1 + .020 * np.cos(n * w)
    row = lambda u, dz: np.c_[c[0] + r * u * rim * np.sin(w), c[1] - r * u * rim * np.cos(w), c[2] + h * (1 - u ** curve) - .012 * u ** 6 * (1 - np.cos(n * w)) + dz]
    U = np.linspace(.03, 1, 24)
    P, T = out(*tri([row(u, 0) for u in U] + [row(1.006, -.007)] + [row(u, -.014) for u in U[::-3]]))
    b = bv(P, T)
    R = paint(P, T, top, list(zones), 1.1, .12)
    R.append(gem(tri([row(u, -.017) for u in np.linspace(.10, .975, 9)] + [row(u, -.024) for u in np.linspace(.975, .10, 9)]), under, 0, .10))
    for k in range(n):
        a = 2 * np.pi * k / n
        d = A([np.sin(a), -np.cos(a), 0])
        u = np.linspace(.12, .985, 24) * r
        R += trace(b, c + d * u[:, None] + [0, 0, h + 1], np.tile([0, 0, -1.], (24, 1)), [.0024, .0024, .0024], line, .0016)
        e = c + d * r * 1.0 + [0, 0, -.004]
        s = nrm(d * r * curve * .8 + A([0, 0, -h]))
        R.append(gem(tube([e - s * .030, e + s * .022, e + s * tip], [.0085, .0090, .0085], n=6, m=9), wood, .7))
    if art:
        R += art(b)
    cap = wood if cap is None else cap
    t = np.linspace(0, 2 * np.pi, 60, endpoint=False)
    f = lambda q, z, k: np.c_[c[0] + q * (1 + k * np.cos(7 * t)) * np.sin(t), c[1] - q * (1 + k * np.cos(7 * t)) * np.cos(t), np.full(60, c[2] + h + z)]
    k = r * .20
    zz = lambda u: -h * (u * .2) ** curve
    R.append(gem(tri([f(k * .2, .016, 0), f(k * .6, zz(.6) + .017, .05), f(k, zz(1) + .013, .13), f(k * 1.02, zz(1) + .004, .13), f(k * .5, zz(.5) - .004, .05)]), cap, .9))
    R += [drum(c + [0, 0, h + .036], k * .52, .034, cap, 1.0, .35, 32)]
    return R, b


def cone_rays(c, a0=0.):
    """傘の上への光: u は横の長さ、v は軸からの距離（外向き）"""
    def f(u, v):
        a = a0 + u / np.maximum(v, .06)
        return np.c_[c[0] + v * np.sin(a), c[1] - v * np.cos(a), np.full(len(a), c[2] + 1.)], np.tile([0, 0, -1.], (len(a), 1))
    return f


def splash(paths, cols, voxel=.0085, faces=2200, smooth=10, line=1.0, stripes=(7, 16), extra=(), tone=.10, zones=None):
    """水のうねり: 先がしずくのように丸い流れ。cols=(もと, 明るいすじ, 白いきらめき)。paths: [(点, 太さ)]"""
    S = list(extra)
    for q, r in paths:
        S += limb(q, r, 24, 16)
    P, T = melt(S, voxel, smooth, faces, 12)
    c = P.mean(0)
    k, z = stripes
    flow = lambda p: np.cos(k * np.arctan2(p[:, 1] - c[1], p[:, 0] - c[0]) + z * p[:, 2] + 5 * p[:, 0])
    return paint(P, T, cols[0], zones or [(lambda p: .93 - flow(p), cols[2]), (lambda p: .30 - flow(p), cols[1])], line, tone)


def drop(c, r, col, hi, long=2.2, line=.9, tilt=0.):
    """しずく。long=1 なら、まんまるの泡"""
    a = np.linspace(0, np.pi, 18)
    w = np.linspace(0, 2 * np.pi, 22, endpoint=False)
    z = -np.cos(a)
    q = np.sin(a) * np.where(z > 0, (1 - z) ** (.55 * (long > 1.2)), 1)
    g = [[(r * k * np.cos(v), r * k * np.sin(v), r * (h if h < 0 else h * long)) for v in w] for k, h in zip(q, z)]
    P, T = out(*tri(g))
    R = [gem((P + A(c), T), col, line, .22), gem(orb(A(c) + [-r * .36, -r * .82, r * .12], (r * .20, r * .10, r * .26), 8, 14), hi, 0, 0)]
    return turn(R, A(c), 1, tilt) if tilt else R


def round_eyes(b, x, z, a, h, iris, glow, dark):
    """まんまるの、うるんだ大きな目"""
    eye, shut = [], []
    for s in (1, -1):
        c = (x * s, z)
        i = (c[0] - a * .10 * s, c[1] - h * .03)
        eye += [decal(b, c, oval(a, h), .005, INK), decal(b, (c[0], c[1] - h * .02), oval(a * .87, h * .88), .008, hexc("fffdf6")), decal(b, i, oval(a * .70, h * .76), .011, dark), decal(b, (i[0], i[1] - h * .32), oval(a * .52, h * .36, 28), .014, iris, rings=2),
                decal(b, (i[0], i[1] - h * .50), oval(a * .32, h * .15, 20), .017, glow, rings=1), decal(b, (i[0] - a * .24, i[1] + h * .30), oval(a * .24, h * .23, 22), .020, WHITE, rings=1), decal(b, (i[0] + a * .28, i[1] - h * .22), oval(a * .10, h * .10, 14), .020, WHITE, rings=1)]
        shut.append(brush(b, c, [(-a * .9, .004), (-a * .4, -h * .20), (0, -h * .27), (a * .4, -h * .20), (a * .9, .004)], [.004, .009, .010, .009, .004], .008, INK, 33))
    return eye, shut


def plate(z, r, a0, w, col, trim, depth=.86, c=(0, .010), th=.024, edge=.020, line=1.1, m=18, k=14, studs=None, rows=(), rowcol=None, point=0.):
    """よろいの板1枚: 角度 a0 を中心に、横幅 w。ふちどりと、段の線、びょう"""
    P, T = shell(z, r, [a0 - w * .92, a0 - w], [a0 + w * .92, a0 + w], th, depth, c, m, k)
    low, high = min(z), max(z)
    at = lambda p: np.arctan2(p[:, 0] - c[0], -(p[:, 1] - c[1]) / depth)
    off = lambda p: np.abs(np.arctan2(np.sin(at(p) - a0), np.cos(at(p) - a0)))
    rad = lambda p: np.hypot(p[:, 0] - c[0], (p[:, 1] - c[1]) / depth)
    R = paint(P, T, col, [(lambda p: np.minimum((w * .97 - off(p)) * rad(p) - edge, p[:, 2] - low - edge * 1.1), trim)], line, .14)
    zz, rr = np.interp(np.linspace(0, 1, 20), np.linspace(0, 1, len(z)), z), np.interp(np.linspace(0, 1, 20), np.linspace(0, 1, len(r)), r)
    at_z = lambda q: np.interp(q, zz[::-1], rr[::-1])
    for q in rows:
        t = np.linspace(a0 - w * .80, a0 + w * .80, 12)
        g = at_z(q) + th * .56
        R.append(gem(tube(np.c_[c[0] + g * np.sin(t), c[1] - g * np.cos(t) * depth, np.full(12, q)], [.0035, .0045, .0035], n=12, m=6, exact=True), rowcol, 0))
    if studs is not None:
        for t in (-.62, .62):
            for q in (low + (high - low) * .30, low + (high - low) * .66):
                g = at_z(q) + th * .5
                R.append(gem(orb((c[0] + g * np.sin(a0 + w * t), c[1] - g * np.cos(a0 + w * t) * depth, q), (.0105, .0105, .0105), 7, 10), studs, .5))
    if point:                                                             # 下のはしを、まんなかだけとがらせる
        R = [(A(q[0]) - np.c_[0 * q[0][:, :2], point * np.clip(1 - off(A(q[0])) / w, 0, 1) * sm(high, low, A(q[0])[:, 2])], *q[1:]) for q in R]
    return R


def pauldron(s, c, r, col, trim, n=3, drop_=.052, rowline=None, art=None):
    """肩よろい: 重なる丸い板を n 枚"""
    R = []
    for k in range(n)[::-1]:
        x, y, z = c[0] + .018 * k, c[1], c[2] - drop_ * k
        q = (r[0] * (1 + .05 * k), r[1] * (1 + .03 * k), r[2])
        P, T = melt([orb((x * s, y, z), q, 18, 28)], .0080, 4, 900, 12)
        tilt = lambda p, x=x, z=z: p[:, 2] - z + .60 * (np.abs(p[:, 0]) - x)
        R += paint(P, T, col, [(lambda p, tilt=tilt: tilt(p) + r[2] * .16, trim)], 1.0, .14)
        if art and k == 0:
            R += art(bv(P, T), x * s, z)
    return R


def sleeve(q, r, hand, hr, cols, cuff, grip=False, wave=7, amp=.008, up=None):
    """腕と、にぎった手。cols=(腕, 手)。cuff は手首からの塗り分けの長さ"""
    hand = A(hand, float)
    P, T = melt([tube(q, r, n=20, m=18), orb(hand, hr, 14, 20)], .0078, 7, 1700, 14)
    w = lambda p: np.linalg.norm(p - hand, axis=1) - cuff - amp * np.cos(wave * np.arctan2(p[:, 0] - hand[0], p[:, 2] - hand[2]))
    R = paint(P, T, cols[0], [(w, cols[1])])
    k = hr[0] / .080
    if grip:                                                              # 棒をにぎる: 指は横むき、上から4本
        for i in range(4):
            R.append(gem(orb(hand + A([.006, -.058, .040 - .027 * i]) * k, (.044 * k, .024 * k, .0165 * k), 9, 14), cols[1], .75))
    else:
        for i in range(4):
            R.append(gem(orb(hand + A([(i - 1.5) * .034, -.064, .011 - .004 * abs(i - 1.5)]) * k, (.0195 * k, .025 * k, .034 * k), 10, 14), cols[1], .75))
        g = np.sign(hand[0])
        R.append(gem(limb([hand + A([-.052 * g, -.050, -.034]) * k, hand + A([-.005 * g, -.094, -.036]) * k], [.020 * k, .019 * k])[0], cols[1], .7))
    return R


def chochin(x, z, cols, y=0., r=.074, h=.092):
    """うかぶ提灯。cols=(紙, 灯り, 骨, ふた)"""
    P, T = melt([barrel((x, y, z), r, h, 3.4, .40, 1, 44, 40, .0015, 6)], .0070, 3, 900, 12)
    R = [grade(g, lambda p: (cols[1], .85 * np.exp(-((p[:, 2] - z) / .045) ** 2))) for g in paint(P, T, cols[0], [], 1.0, .08)]
    R += ribs(bv(P, T), (x, y, z), h, (-.55, 0, .55), (.55, -.55, 1.6, -1.6, 2.6, -2.6), cols[2], .0022, 0, .9, -.9)
    R += [drum((x, y, z + s * (h + .004)), .046, .012, cols[3], 1, .35, 24) for s in (1, -1)]
    a = np.linspace(-.2, np.pi + .2, 14)
    return R + [gem(tube(np.c_[x + .030 * np.cos(a), 0 * a + y, z + h + .020 + .034 * np.sin(a)], [.0045, .0045], n=14, m=7, exact=True), cols[3], .5)]


def outline_mark(kind, r, n=96):
    """相棒の鍵の頭とおなじ形: しずく / 甲ら（六角）"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    if kind == "drop":
        near = np.abs(np.arctan2(np.sin(a), np.cos(a)))
        f = .84 + .62 * np.maximum(0, 1 - near / 1.15) ** 2.2
    else:
        f = .95 / np.cos(((a + np.pi / 6) % (np.pi / 3)) - np.pi / 6) ** .8
    return np.c_[np.sin(a), np.cos(a)] * (f * r)[:, None]


def badge(b, x, z, r, ring, base, mark, core, kind, face=1):
    """うしろ姿の紋"""
    return [decal(b, (x, z), oval(r, r, 40), .006, ring, face, 5), decal(b, (x, z), oval(r * .88, r * .88, 40), .010, base, face, 5),
            decal(b, (x, z - (r * .08 if kind == "drop" else 0)), outline_mark(kind, r * .56), .014, mark, face, 4), decal(b, (x, z - (r * .14 if kind == "drop" else 0)), outline_mark(kind, r * .28), .018, core, face, 2)]
