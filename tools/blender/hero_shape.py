"""主人公の形。前は -Y、上は +Z、身長はおよそ 1.0。左右対称の部品は s=+1/-1。"""
import numpy as np
from geo import *

# ------------------------------------------------------------ 頭
HZ = [0.548, 0.552, 0.566, 0.590, 0.625, 0.670, 0.720, 0.775, 0.830, 0.880, 0.925, 0.958, 0.975, 0.980]
HX = [0.004, 0.052, 0.098, 0.139, 0.171, 0.193, 0.203, 0.205, 0.198, 0.180, 0.144, 0.093, 0.045, 0.004]
HF = [0.004, 0.056, 0.100, 0.132, 0.153, 0.166, 0.172, 0.176, 0.173, 0.158, 0.127, 0.082, 0.040, 0.004]
HB = [0.004, 0.040, 0.078, 0.115, 0.148, 0.173, 0.187, 0.192, 0.186, 0.168, 0.134, 0.086, 0.042, 0.004]
_k = np.arange(len(HZ))


def head_r(z):
    z = np.asarray(z, float)
    return spline(HZ, HX, z), spline(HZ, HF, z), spline(HZ, HB, z)


def head_pt(az, z, off=0.0):
    """az: 0=正面, +で本人の左(+x), pi=後ろ。"""
    az, z = np.broadcast_arrays(np.asarray(az, float), np.asarray(z, float))
    rx, rf, rb = head_r(z)
    s, c = np.sin(az), np.cos(az)
    p = np.stack([rx * s, -np.where(c > 0, rf, rb) * c, z], -1)
    n = nrm((p - A([0, 0, .765])) / A([.205, .185, .215]) ** 2)
    return p + n * np.asarray(off)[..., None], n


def head(m=44):
    t = np.linspace(0, len(HZ) - 1, 30)
    z = spline(_k, HZ, t)
    g = rings_z(z, spline(_k, HX, t), spline(_k, HF, t), spline(_k, HB, t), m, p=2.12)
    x, y, zz = g[..., 0], g[..., 1], g[..., 2]
    fr = sm(0.0, -.10, y)
    for s in (1, -1):
        g[..., 1] += fr * .0085 * gauss(x - s * .083, .05) * gauss(zz - .705, .055)   # 目のくぼみ
        cheek = fr * .007 * gauss(x - s * .105, .05) * gauss(zz - .630, .04)
        g[..., 1] -= cheek
        g[..., 0] += s * cheek * .7
    g[..., 1] -= fr * .0150 * gauss(x, .017) * gauss(zz - .660, .017)                   # 鼻
    g[..., 1] -= fr * .0050 * gauss(x, .035) * gauss(zz - .618, .014)                   # 口もと
    # 顔の正面ほどテクスチャを細かくする
    n = len(z)
    a = np.linspace(-np.pi, np.pi, m + 1)
    u = .2 * a / np.pi * .35 + np.tanh(a * .95) * .36
    v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g[:, m // 2], axis=0), axis=1))]
    vv = v * 2.1
    uv = np.stack([np.repeat((u * 2.0)[None], n, 0), np.repeat(vv[:, None], m + 1, 1)], 2)
    return Part("head", g, uv=uv, bone="head")


def ear(s):
    c = A([s * .197, .012, .690])
    ss = np.linspace(0, np.pi, 8)
    d = nrm([s * .92, .40, .06])
    side = A([0, 0, 1.0])
    r = np.sin(ss) ** .7
    r[0] = r[-1] = .02
    g = axis_loft(c, d, side, -np.cos(ss) * .017, r * .040 * 1.0, r * .027, 12)
    # 外側をくぼませて耳らしく
    rel = g - c
    h = (rel * d).sum(-1)
    q = rel - h[..., None] * d
    dent = sm(.0, .012, h) * np.exp(-(np.linalg.norm(q, axis=-1) / .017) ** 2)
    g -= d * (dent * .017)[..., None]
    return Part("skin", g, bone="head")


def neck():
    z = np.linspace(.49, .585, 5)
    return Part("skin", rings_z(z, np.full(5, .052), np.full(5, .048), np.full(5, .048), 16, cy=.012), bone="neck")


# ------------------------------------------------------------ 髪
def hair_cap():
    """頭に沿う土台。生え際は前だけ高い。"""
    m, n = 32, 11
    az = np.linspace(-np.pi, np.pi, m, endpoint=False)
    low = .655 + .192 * sm(1.42, .85, np.abs(az)) - .035 * sm(1.7, 2.6, np.abs(az))
    g = []
    for t in np.linspace(0, 1, n):
        z = .9797 - (.9797 - low) * t ** 1.65
        off = .020 * np.sin(np.clip(t * 1.0 + .08, 0, 1) * np.pi) ** .6 + .002 if t < 1 else -.004
        p, _ = head_pt(az, z, np.full(m, off))
        g.append(p)
    return Part("hair", g[::-1], bone="head")


CROWN = A([.012, .045, .995])


def lock(points, w, th=.018, n=9, m=8, tip=1.0, root=.45, bone="head", lift=None):
    p = path(points, n)
    t = np.linspace(0, 1, n)
    prof = (root + (1 - root) * sm(0, .42, t)) * (1 - np.clip((t - .42) / .58, 0, 1) ** 1.7 * tip)
    prof = np.maximum(prof, .004)
    prof[0] *= .3
    out = nrm((p - A([0, .005, .765])) / A([1, 1, 1.05]))
    k = np.maximum(th * (.55 + .45 * sm(0, .4, t)) * (1 - np.clip((t - .5) / .5, 0, 1) ** 1.8), .0002)

    def sect(a):                       # 山形で、真ん中に稜のある断面
        c, s = np.cos(a), np.sin(a)
        return c, np.where(s > 0, np.abs(s) ** 1.15, -.55 * np.abs(s)) - .12
    g = sweep(p, out, w * prof, k, m, sect)
    # 房の両ふちを頭の丸みに沿って沈め、隣の房との境目をきれいな谷にする
    e = np.linalg.norm(g - p[:, None] - ((g - p[:, None]) * out[:, None]).sum(-1, keepdims=True) * out[:, None], axis=-1)
    g -= out[:, None] * (3.6 * e**2 + .10 * e)[..., None]
    return Part("hair", g, bone=bone)


def hp(az, z, off):
    return head_pt(np.radians(az), z, off)[0]


def hair():
    P = [hair_cap()]
    rng = np.random.default_rng(7)
    N, M = 20, 10
    # 後ろの長い房: つむじから渦を巻いて流れ、えり足で締まってから外へはねる
    for i, a in enumerate(np.linspace(110, 250, 8)):
        tw, j, o = 30 * sm(95, 165, a), rng.uniform(-1, 1, 4), .007 * (i % 2)
        zt = .585 + .016 * j[0]
        P.append(lock([CROWN + A([0, 0, -.012]), hp(a - tw * 1.5, .957, .020), hp(a - tw * .9, .885, .032 + o),
                       hp(a - tw * .35, .785, .036 + o), hp(a, .690, .030 + o), hp(a + 3, zt + .030, .028 + o),
                       hp(a + 9, zt - .004, .058 + .014 * j[2])], .062 + .004 * j[3], .030, n=N, m=M))
    # 後ろの上に重なる短い房: 段をつけて丸いかぶり物に見せない
    for i, a in enumerate((118, 146, 176, 205, 236)):
        tw, j, o = 34 * sm(100, 175, a), rng.uniform(-1, 1, 3), .010 * (i % 2)
        zt = .715 + .022 * j[0]
        P.append(lock([CROWN + A([0, 0, -.004]), hp(a - tw * 1.5, .960, .030), hp(a - tw * .9, .900, .047 + o),
                       hp(a - tw * .35, .820, .058 + o), hp(a - 2, zt + .035, .056 + o), hp(a + 5, zt - .012, .066 + .006 * j[1])], .064, .030, n=N, m=M))
    # えり足: 内側の短い房
    for i, a in enumerate(np.linspace(118, 242, 6)):
        j = rng.uniform(-1, 1, 3)
        P.append(lock([hp(a - 6, .74, .010), hp(a - 3, .67, .016), hp(a, .605, .018),
                       hp(a + 5, .560 + .008 * j[0], .036 + .008 * j[1])], .046, .016, n=8))
    # 横: 耳の前と耳の上（外へはねる）
    for s in (1, -1):
        P.append(lock([CROWN, hp(s * 60, .945, .022), hp(s * 71, .860, .034), hp(s * 73, .765, .032),
                       hp(s * 69, .680, .024), hp(s * 60, .604, .020)], .050, .026, n=N, m=M))
        P.append(lock([CROWN + A([0, 0, .004]), hp(s * 80, .955, .032), hp(s * 94, .872, .052), hp(s * 98, .775, .052),
                       hp(s * 97, .700, .050), hp(s * 100, .645, .084)], .060, .030, n=N, m=M))
    for s in (1, -1):                      # 耳の前のすき間を埋める内側の房
        P.append(lock([hp(s * 80, .86, .018), hp(s * 84, .78, .022), hp(s * 84, .71, .022), hp(s * 80, .640, .018)], .040, .018, n=9))
    # 前髪: 分け目(本人の左)から大きく流す。1つおきに高さを変えて重なりを見せる
    root = A([.030, .010, .993])
    bangs = [  # 途中の方位, 毛先の方位, 毛先の高さ, 幅
        (50, 57, .705, .050), (31, 42, .752, .046), (13, 24, .770, .040), (-3, -4, .738, .050),
        (-21, -26, .758, .046), (-38, -45, .728, .050), (-54, -62, .700, .046)]
    for k, (a0, a1, zt, w) in enumerate(bangs):
        o = .011 * (k % 2 == 0)
        P.append(lock([root, hp(a0 * .8, .952, .026 + o), hp(a0, .893, .044 + o), hp((a0 + a1) / 2, .830, .044 + o),
                       hp(a1, (zt + .830) / 2 - .004, .034 + o * .7), hp(a1 + (a1 - a0) * .35, zt, .018 + o * .4)], w, .027, n=N, m=M))
    # くせ毛: 前からも横からも渦に見えるよう斜めに立てる
    t = np.linspace(0, 1, 10)
    ang = np.radians(-70 + 350 * t)
    r = .046 * (1 - .66 * t)
    e = nrm(A([-.72, .69, 0]))
    c0 = A([.004, .030, 1.044])
    curl = c0 + (r * np.cos(ang))[:, None] * e + (r * np.sin(ang))[:, None] * A([0, 0, 1.0])
    p = path(np.concatenate([[A([.012, .036, .980])], curl[0:]]), 22)
    q = np.linspace(0, 1, 22)
    wid = .0195 * (1 - .93 * q ** 1.5) + .0004
    P.append(Part("hair", sweep(p, np.cross(e, [0, 0, 1]), wid, wid, 10), bone="head"))
    return P


# ------------------------------------------------------------ 胴と服
def torso():
    z = [.225, .235, .262, .300, .340, .385, .430, .470, .500, .520, .530]
    rx = [.02, .085, .116, .120, .112, .110, .114, .114, .098, .066, .050]
    ry = [.02, .072, .098, .100, .092, .088, .088, .084, .074, .056, .048]
    n = 15
    t = np.linspace(0, len(z) - 1, n)
    k = np.arange(len(z))
    rx, ry, zz = spline(k, rx, t), spline(k, ry, t), spline(k, z, t)
    return Part("shirt", rings_z(zz, rx, ry, ry, 24, cy=np.interp(zz, [.4, .53], [0, .010])), bone="torso")


def skirt():
    """帯の下にのぞく合わせ着のすそ。前で左右が重なる。"""
    z = A([.345, .320, .290, .260, .236, .222, .217, .221, .245, .29])
    rx = A([.108, .116, .126, .135, .142, .146, .1445, .140, .130, .02])
    g = rings_z(z, rx, rx * .86, rx * .84, 40)
    th = np.arctan2(g[..., 0], -g[..., 1])
    w = sm(.33, .22, g[..., 2])
    k = 1 + w * (.022 * np.cos(th * 7 + 1) + .030 * sm(.30, .10, th) * sm(-1.2, -.1, th))
    g[..., 0] *= k
    g[..., 1] *= k
    g[..., 2] += .012 * w * gauss(th - .18, .22)
    return Part("skirt", g[::-1], bone="skirt")


def sash():
    z = A([.318, .314, .322, .334, .350, .366, .378, .386, .382])
    k = A([.92, 1.0, 1.075, 1.09, 1.08, 1.09, 1.075, 1.0, .92])
    return Part("sash", rings_z(z, .119 * k, .101 * k, .099 * k, 28), bone="hips")


def knot():
    c = A([.046, -.112, .350])
    P = []
    P.append(Part("sash", axis_loft(c + A([0, .004, 0]), [.25, -1, 0], [0, 0, 1], np.linspace(-.016, .016, 7),
                                    .021 * A([.05, .8, 1, 1.05, 1, .75, .05]), .018 * A([.05, .8, 1, 1.05, 1, .75, .05]), 10), bone="hips"))
    for s in (1, -1):
        p = path([c, c + A([s * .024, -.010, .014]), c + A([s * .048, -.007, .011]), c + A([s * .058, .001, -.008]),
                  c + A([s * .040, -.002, -.016]), c + A([0, .002, -.004])], 11)
        w = .016 * A([.5, .8, 1, 1.1, 1.15, 1.15, 1.15, 1.1, 1, .8, .5])
        P.append(Part("sash", sweep(p, [0, -1, .15], .0075, w, 8), bone="hips"))
        p = path([c, c + A([s * .012, -.012, -.030]), c + A([s * .020 + .004, -.013, -.062]), c + A([s * .030 + .006, -.018, -.094])], 7)
        w = .016 * A([.6, .85, 1, 1.12, 1.22, 1.3, 1.3])
        g = sweep(p, [0, -1, 0], w, .0055, 8)
        g = np.concatenate([g, (g[-1:] - g[-1:].mean(1, keepdims=True)) * .1 + g[-1:].mean(1, keepdims=True)])
        P.append(Part("sash", g, bone="hips"))
    return P


def haori_f(th, s, off=0.0):
    """羽織の表面。th: 0=正面 +で本人の左、s: 0=首〜1=裾。"""
    th, s = np.broadcast_arrays(np.asarray(th, float), np.asarray(s, float))
    S = [0, .08, .18, .32, .50, .68, .85, 1.0]
    rx = spline(S, [.066, .098, .124, .132, .137, .150, .167, .184], s)
    rb = spline(S, [.060, .080, .096, .106, .112, .124, .141, .158], s)
    rf = spline(S, [.050, .070, .088, .099, .108, .118, .130, .143], s)
    z = spline(S, [.540, .522, .494, .446, .386, .325, .268, .222], s)
    c, q = np.cos(th), np.sin(th)
    fold = s ** 1.8 * (.0085 * np.cos(th * 6 + .6) + .0040 * np.cos(th * 9 + 2.0))
    fold = fold * (1 - .55 * sm(.8, .3, np.abs(th)))
    r = np.where(c > 0, rf, rb)
    p = np.stack([(rx + fold + off) * q, -(r + fold + off) * c + .008 * (1 - s), z - .010 * s * np.cos(th * 2 + .4) * .5], -1)
    return p


def gap(s):
    return spline([0, .1, .3, .55, .8, 1.0], [.62, .60, .46, .40, .46, .56], s)


def haori():
    """表地と裏地を一周でつなげ、すそと首も閉じた厚みのある布にする。"""
    S = np.r_[0, np.linspace(0, 1, 14), 1]
    m = 46
    g = []
    for i, s in enumerate(S):
        end = i in (0, len(S) - 1)
        th = np.linspace(gap(s), 2 * np.pi - gap(s), m)
        g.append(np.concatenate([haori_f(th, s, -.0048 if end else 0), haori_f(th[::-1], s, -.0052 if end else -.010)]))
    return Part("haori", np.asarray(g)[::-1], bone="haori")


def collar():
    """前身ごろの端から首の後ろへ続く、生成りの襟。"""
    s = np.linspace(1.0, .06, 13)
    a = haori_f(gap(s) + .015, s, .006)
    nb = 9
    th = np.linspace(gap(.0) + .12, 2 * np.pi - gap(.0) - .12, nb)
    back = haori_f(th, np.full(nb, .02), .004)
    back[:, 2] += .012 * np.sin(np.linspace(0, np.pi, nb)) + .004
    b = haori_f(2 * np.pi - gap(s[::-1]) - .015, s[::-1], .006)
    raw = np.concatenate([a, back, b])
    p = path(raw, 45)
    out = nrm(p * A([1, 1, 0]) + A([0, -.0, 0]))
    zt = np.clip((p[:, 2] - .50) / .04, 0, 1)
    out = nrm(out + zt[:, None] * A([0, 0, .55]))
    e = np.ones(45)
    e[0] = e[-1] = .15
    e[1] = e[-2] = .96

    def sect(t):
        c, q = np.cos(t), np.sin(t)
        return np.sign(c) * np.abs(c) ** .6, np.sign(q) * np.abs(q) ** .7
    g = sweep(p, out, .0165 * e, .0085 * e, 10, sect)
    return Part("collar", g, bone="haori")


ARM_O = A([.094, .004, .487])
ARM_D = nrm(A([.74, -.03, -.69]))


def arm_frame(s):
    return ARM_O * A([s, 1, 1]), ARM_D * A([s, 1, 1])


def sleeve(s):
    o, d = arm_frame(s)
    L = [-.020, .000, .030, .065, .100, .135, .165, .176, .178, .174, .150, .110, .085]
    ra = [.030, .040, .047, .053, .061, .069, .076, .077, .073, .068, .062, .050, .004]   # 前後
    rb = [.034, .047, .052, .057, .068, .080, .090, .091, .087, .081, .074, .058, .004]   # 上下
    m = 24
    g = axis_loft(o, d, [0, 1, 0], A(L), A(ra), A(rb), m)
    up = nrm(np.cross([0, 1, 0], d)) * -s
    # 袂: 下側だけ長く垂らす。布のしわを軽く入れる
    rel = g - o
    h = (rel * d).sum(-1)
    q = rel - h[..., None] * d
    dn = -(q @ (up * np.sign(up[2]))) / .09
    g += d * (np.clip(-dn, 0, 1) * 0)[..., None]
    g += -(up * np.sign(up[2])) * (sm(.05, .175, h) * sm(0, 1, dn) * .024)[..., None]
    ang = np.arctan2(q @ up, q @ A([0, 1, 0]))
    wr = (.0035 * np.cos(ang * 5 + h * 30) * sm(.03, .15, h) + .0035 * np.sin(h * 130 + 2 * ang) * sm(.0, .03, h) * sm(.13, .08, h))
    wr[9:] = 0
    g += nrm(q) * wr[..., None]
    return Part("sleeve", g, bone=f"arm{s}")


def hand(s):
    """手のひら・4本指・親指。Blender側でボクセル統合して一続きの彫刻にする。"""
    o, d = arm_frame(s)
    fwd = A([0, -1.0, 0])
    fwd = nrm(fwd - fwd @ d * d)
    inn = np.cross(d, fwd) * s           # 体の外側/内側
    if inn[0] * s > 0:
        inn = -inn
    w = o + d * .205
    P = []

    def cap(pts, r, m=12, n=9):
        p = path(pts, n)
        t = np.linspace(0, 1, n)
        k = np.sqrt(np.maximum(1 - np.clip((t - .72) / .28, 0, 1) ** 2, .003))
        k[0] = .05
        return Part("hand", sweep(p, inn, r * k, r * k * .98, m), bone=f"hand{s}")
    L = A([-.120, -.112, -.080, -.040, -.012, .006, .016])
    P.append(Part("hand", axis_loft(w, d, fwd, L, .0268 * A([.02, 1, 1, .97, .88, .84, .02]), .0262 * A([.02, 1, 1, .95, .82, .76, .02]), 18), bone=f"hand{s}"))
    ss = A([-.006, .0, .012, .026, .040, .050, .055])
    P.append(Part("hand", axis_loft(w, d, fwd, ss, .031 * A([.1, .68, .92, 1.05, 1.0, .78, .1]), .0205 * A([.1, .85, 1, 1, .92, .7, .1]), 16), bone=f"hand{s}"))
    for i, (y, l) in enumerate([(.0225, .034), (.0078, .039), (-.0070, .037), (-.0205, .030)]):
        b = w + d * .036 + fwd * y
        P.append(cap([b, b + d * l * .5 + inn * .002, b + d * l * .85 + inn * .010, b + d * l * 1.02 + inn * .021], .0098 if i < 3 else .0088))
    b = w + d * .010 + fwd * .020 + inn * .004
    P.append(cap([b, b + d * .014 + fwd * .015 + inn * .005, b + d * .032 + fwd * .020 + inn * .010], .0108))
    return P


def pants(s):
    k = np.arange(9)
    z = [.285, .262, .232, .200, .168, .140, .122, .114, .118]
    rx = [.040, .058, .068, .073, .073, .066, .052, .042, .030]
    ry = [.060, .076, .080, .080, .077, .069, .055, .044, .032]
    n = 15
    t = np.linspace(0, 8, n)
    zz = spline(k, z, t)
    cx = s * np.interp(zz, [.11, .28], [.066, .056])
    g = rings_z(zz, spline(k, rx, t), spline(k, ry, t), spline(k, ry, t), 26, cx=cx)
    c = np.stack([cx, 0 * cx, zz], 1)[:, None]
    q = g - c
    a = np.arctan2(q[..., 1], q[..., 0])
    amp = .0050 * sm(.26, .15, g[..., 2]) * sm(.112, .13, g[..., 2])
    g += nrm(q * A([1, 1, 0])) * (amp * np.cos(a * 5 + s))[..., None]
    return Part("pants", g[::-1], bone=f"leg{s}")


def shin(s):
    z = np.linspace(.052, .135, 8)
    r = A([.036, .037, .0385, .041, .0435, .045, .044, .040])
    r = r + .0012 * np.cos(np.arange(8) * np.pi)
    return Part("wrap", rings_z(z, r, r * 1.03, r * 1.05, 16, cx=s * .066, cy=.008), bone=f"shin{s}")


def boot(s):
    """かかと→つま先へ断面を並べた丸い足袋ぐつ。"""
    t = [0, .06, .16, .32, .50, .68, .83, .94, 1.0]
    w = spline(t, [.004, .027, .037, .042, .046, .051, .048, .032, .004], np.linspace(0, 1, 17))
    h = spline(t, [.018, .047, .060, .068, .062, .053, .046, .034, .014], np.linspace(0, 1, 17))
    y = .058 - .170 * np.linspace(0, 1, 17)
    y[0] += -.004
    m = 24
    th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    g = np.zeros((17, m, 3))
    for i in range(17):
        c, q = np.cos(th), np.sin(th)
        X = np.sign(c) * np.abs(c) ** .80 * w[i]
        Z = np.where(q > 0, np.abs(q) ** .95 * h[i], -np.abs(q) ** .5 * min(.010, h[i] * .5)) + .010
        g[i, :, 0] = X
        g[i, :, 1] = y[i]
        g[i, :, 2] = Z
    lip = sm(.024, .012, g[..., 2])                      # 底のふち
    g[..., 0] *= 1 + .075 * lip
    split = gauss(g[..., 0] + s * .012, .0065) * sm(-.050, -.085, g[..., 1]) * sm(.022, .042, g[..., 2])   # 足袋の割れ目
    g[..., 2] -= .0025 * split
    a = s * .13
    x, yy = g[..., 0].copy(), g[..., 1].copy()
    g[..., 0] = x * np.cos(a) - yy * np.sin(a) * 1.0 + s * .066
    g[..., 1] = x * np.sin(a) + yy * np.cos(a)
    g = np.concatenate([g[:1].mean(1, keepdims=True) + (g[:1] - g[:1].mean(1, keepdims=True)) * .02, g,
                        g[-1:].mean(1, keepdims=True) + (g[-1:] - g[-1:].mean(1, keepdims=True)) * .02])
    return Part("boot", g, bone=f"foot{s}")


def boot_cuff(s):
    z = A([.050, .048, .058, .070, .078, .076, .066])
    r = A([.034, .043, .048, .049, .046, .041, .036])
    return Part("cord", rings_z(z, r, r, r * 1.02, 16, cx=s * .066, cy=.009), bone=f"foot{s}")


# ------------------------------------------------------------ 巻物
SC = A([.0, .212, .405])
SD = nrm(A([.80, .06, .60]))      # 本人の右腰から左肩へ


def scroll():
    P = []
    side = A([0, 1, 0])
    R = .066
    L = .245
    ss = A([-L + .020, -L + .004, -L, -L + .003, -L + .012, -L + .03, -.13, -.05, .05, .13, L - .03, L - .012, L - .003, L, L - .004, L - .020])
    r = A([.012, .040, .052, .0615, R, R, R, R, R, R, R, R, .0615, .052, .040, .012])
    P.append(Part("scroll", axis_loft(SC, SD, side, ss, r, r, 28), bone="back"))
    for e in (1, -1):              # 軸先（木の丸いつまみ）
        k = np.linspace(0, 1, 10)
        rr = A([.017, .017, .017, .024, .030, .031, .028, .021, .012, .001])
        zz = L - .03 + A([0, .02, .034, .037, .044, .053, .061, .067, .070, .071])
        P.append(Part("knob", axis_loft(SC, SD * e, side, zz, rr, rr, 16), bone="back"))
        q = np.linspace(0, 2 * np.pi, 9)     # 紐の帯
        P.append(Part("cord", axis_loft(SC, SD, side, e * .105 + .013 * np.cos(q + np.pi) * 1.0,
                                        R - .002 + .0085 * np.maximum(np.sin(q) ** 1, -.4) , R - .002 + .0085 * np.maximum(np.sin(q), -.4), 28), bone="back"))
    return P


def strap():
    """巻物を背負うひも。左肩から右腰へ、羽織に沿わせる。"""
    key = [  # (方位, s, 浮かせ量)
        (152, .24, .062), (128, .14, .024), (88, .085, .016), (62, .13, .017), (38, .24, .018), (12, .37, .016), (-14, .50, .016),
        (-42, .60, .015), (-70, .66, .014), (-100, .68, .014), (-128, .66, .014), (-152, .60, .060)]
    a, s, o = A(key).T
    raw = haori_f(np.radians(a), s, o)
    raw[5, 1] -= .002
    p = path(raw, 40)
    out = nrm(p * A([1, 1, 0]) + A([0, 0, 0]))
    top = np.clip((p[:, 2] - .47) / .05, 0, 1)
    out = nrm(out + top[:, None] * A([0, 0, 1.2]))

    def sect(t):
        c, q = np.cos(t), np.sin(t)
        return np.sign(c) * np.abs(c) ** .6, np.sign(q) * np.abs(q) ** .7
    return Part("cord", sweep(p, out, .0135, .0050, 8, sect), bone="strap")


def build():
    P = [head(), ear(1), ear(-1), neck(), torso(), skirt(), sash(), *knot(), haori(), collar(), strap(), *scroll(), *hair()]
    for s in (1, -1):
        P += [sleeve(s), *hand(s), pants(s), shin(s), boot(s), boot_cuff(s)]
    return P
