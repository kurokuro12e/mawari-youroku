"""主人公 第2版の形。前は -Y、上は +Z。左右対称の部品は s=+1(本人の左)/-1。

約4.1頭身の細身。髪は少ない数の大きな房で作る。
背中の丸い金属盤『回り盤』が、後ろ姿の目印。
"""
import numpy as np
from geo import *

# ------------------------------------------------------------ 頭
HZ = [0.500, 0.504, 0.516, 0.538, 0.572, 0.618, 0.670, 0.726, 0.782, 0.834, 0.880, 0.914, 0.931, 0.936]
HX = [0.004, 0.034, 0.066, 0.102, 0.147, 0.187, 0.210, 0.219, 0.209, 0.188, 0.150, 0.097, 0.047, 0.004]
HF = [0.004, 0.062, 0.108, 0.143, 0.166, 0.179, 0.184, 0.186, 0.181, 0.165, 0.133, 0.086, 0.042, 0.004]
HB = [0.004, 0.044, 0.086, 0.126, 0.160, 0.185, 0.198, 0.202, 0.196, 0.177, 0.141, 0.091, 0.044, 0.004]
_k = np.arange(len(HZ))
EYE_X, EYE_Z = .080, .645
CEN = A([0, .005, .722])


def head_pt(az, z, off=0.0):
    az, z = np.broadcast_arrays(np.asarray(az, float), np.asarray(z, float))
    rx, rf, rb = (spline(HZ, q, z) for q in (HX, HF, HB))
    s, c = np.sin(az), np.cos(az)
    p = np.stack([rx * s, -np.where(c > 0, rf, rb) * c, z], -1)
    n = nrm((p - CEN) / A([.220, .195, .217]) ** 2)
    return p + n * np.asarray(off)[..., None], n


def hp(az, z, off):
    return head_pt(np.radians(az), z, off)[0]


def head(m=48):
    t = np.linspace(0, len(HZ) - 1, 32)
    z = spline(_k, HZ, t)
    g = rings_z(z, spline(_k, HX, t), spline(_k, HF, t), spline(_k, HB, t), m, p=2.15)
    x, y, zz = g[..., 0], g[..., 1], g[..., 2]
    fr = sm(0.0, -.10, y)
    for s in (1, -1):
        g[..., 1] += fr * .0075 * gauss(x - s * EYE_X, .045) * gauss(zz - EYE_Z, .050)
        ck = fr * .0030 * gauss(x - s * .100, .050) * gauss(zz - .578, .036)      # ほお
        g[..., 1] -= ck
        g[..., 0] += s * ck * .8
    g[..., 1] -= fr * .0190 * gauss(x, .0185) * gauss(zz - .603, .017)               # 鼻
    g[..., 1] -= fr * .0060 * gauss(x, .036) * gauss(zz - .560, .014)
    a = np.linspace(-np.pi, np.pi, m + 1)
    u = .07 * a / np.pi + np.tanh(a * .95) * .36
    v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g[:, m // 2], axis=0), axis=1))]
    uv = np.stack([np.repeat((u * 2.0)[None], len(z), 0), np.repeat((v * 2.0)[:, None], m + 1, 1)], 2)
    return Part("head", g, uv=uv, bone="head")


def ear(s):
    c = A([s * .219, .010, .632])
    ss = np.linspace(0, np.pi, 9)
    d = nrm([s * .88, -.38, .08])
    r = np.sin(ss) ** .7
    r[0] = r[-1] = .02
    g = axis_loft(c, d, [0, .25, 1.0], -np.cos(ss) * .017, r * .047, r * .032, 16)
    rel = g - c
    h = (rel * d).sum(-1)
    q = rel - h[..., None] * d
    g -= d * (sm(.0, .012, h) * np.exp(-(np.linalg.norm(q, axis=-1) / .020) ** 2) * .018)[..., None]
    return Part("skin", g, bone="head")


def neck():
    z = np.linspace(.43, .535, 5)
    return Part("skin", rings_z(z, np.full(5, .049), np.full(5, .046), np.full(5, .046), 16, cy=.010), bone="neck")


# ------------------------------------------------------------ 髪（大きな房）
CROWN = A([-.020, .050, .945])


def hair_cap():
    m, n = 36, 12
    az = np.linspace(-np.pi, np.pi, m, endpoint=False)
    low = .640 + .170 * sm(1.35, .80, np.abs(az)) - .108 * sm(1.6, 2.4, np.abs(az))
    g = []
    for t in np.linspace(0, 1, n):
        z = .9357 - (.9357 - low) * t ** 1.65
        off = .020 * np.sin(np.clip(t + .08, 0, 1) * np.pi) ** .6 + .002 if t < 1 else -.004
        g.append(head_pt(az, z, np.full(m, off))[0])
    return Part("hair", g[::-1], bone="head")


def tuft(points, w, th, n=20, m=12, root=.55, peak=.40):
    """根元が太く、反って先がとがる大きな房。中ほどまでは頭に沿い、先は丸い断面になる。"""
    p = path(points, n)
    t = np.linspace(0, 1, n)
    prof = (root + (1 - root) * sm(0, peak, t)) * (1 - np.clip((t - peak) / (1 - peak), 0, 1) ** 1.75)
    prof = np.maximum(prof, .004)
    prof[0] *= .25
    out = nrm((p - CEN) / A([1, 1, 1.05]))
    k = np.maximum(th * (.55 + .45 * sm(0, .35, t)) * (1 - np.clip((t - .45) / .55, 0, 1) ** 1.7), .0002)

    def sect(a):
        c, s = np.cos(a), np.sin(a)
        return c, np.where(s > 0, np.abs(s) ** 1.05, -.60 * np.abs(s)) - .08
    g = sweep(p, out, w * prof, k, m, sect)
    e = np.linalg.norm(g - p[:, None] - ((g - p[:, None]) * out[:, None]).sum(-1, keepdims=True) * out[:, None], axis=-1)
    g -= out[:, None] * ((2.8 * e**2 + .12 * e) * (1 - .75 * sm(.50, .9, t))[:, None])[..., None]
    return Part("hair", g, bone="head")


def hair():
    P = [hair_cap()]
    C = CROWN
    # 後ろ下段: えり足から外へはねる
    for a, zt, o, w in ((116, .560, .080, .070), (143, .528, .080, .070), (178, .512, .078, .072), (212, .524, .082, .070), (244, .558, .080, .070)):
        P.append(tuft([hp(a - 8, .86, .012), hp(a - 5, .770, .026), hp(a - 2, .670, .030), hp(a, zt + .055, .034), hp(a + 5, zt, o)], w, .034, n=15))
    # えり足の内側: 房の間から地肌を見せない
    for a, zt in ((122, .545), (132, .528), (152, .512), (180, .505), (208, .512), (228, .528), (238, .545)):
        P.append(tuft([hp(a - 3, .74, .008), hp(a - 1, .665, .014), hp(a, .590, .016), hp(a + 4, zt, .030)], .050, .022, n=10, m=8))
    # 後ろ上段: つむじから渦を巻き、大きくはね上がる
    for i, (a, zt, o, w) in enumerate(((122, .690, .108, .076), (160, .668, .104, .080), (200, .672, .106, .080), (238, .694, .108, .076))):
        q = 26 * sm(100, 170, a) + 6
        P.append(tuft([C + A([0, 0, -.010]), hp(a - q, .905, .034), hp(a - q * .5, .835, .052 + .008 * (i % 2)), hp(a - 2, .755, .054 + .008 * (i % 2)),
                       hp(a + 5, zt, o)], w, .042))
    # 横: 耳の上から後ろへはねる房と、耳の前の短い房
    for s in (1, -1):
        P.append(tuft([hp(s * 40, .910, .014), hp(s * 66, .870, .036), hp(s * 86, .800, .050), hp(s * 98, .735, .058), hp(s * 107, .690, .104)], .068, .040))
        P.append(tuft([hp(s * 50, .855, .014), hp(s * 64, .790, .026), hp(s * 69, .715, .026), hp(s * 68, .650, .022), hp(s * 62, .585, .026)], .044, .028, n=14))
    # 前髪: 本人の左の分け目から、右へ大きく流す4房＋左へ2房
    R = hp(24, .912, .006)
    for a0, a1, a2, zt, w, o in ((6, -2, -10, .716, .058, .010), (-14, -26, -36, .722, .060, .0), (-34, -48, -58, .706, .056, .012),
                                 (26, 24, 18, .748, .046, .0), (42, 48, 52, .716, .056, .010)):
        P.append(tuft([R, hp(a0, .888, .040 + o), hp((a0 + a1) / 2, .838, .050 + o), hp(a1, .783, .044 + o), hp(a2, zt, .032 + o)], w, .036, n=15))
    # 帽子の中に入る髪をおさえ、布を突き抜けないようにする
    y = np.cross(HAT_N, HAT_X)
    for q in P:
        r = q.grid - HAT_C
        up, a, b = r @ HAT_N, r @ HAT_X, r @ y
        rad = np.maximum(np.hypot(a, b), 1e-6)
        k = sm(-.030, .012, up)
        lim = np.minimum(rad, .205 + .02 * np.tanh(np.maximum(rad - .205, 0) / .02))
        rad2 = rad * (1 - k) + lim * k
        up2 = np.where(up > 0, .040 * np.tanh(np.maximum(up, 0) / .040), up)
        q.grid = HAT_C + (a * rad2 / rad)[..., None] * HAT_X + (b * rad2 / rad)[..., None] * y + up2[..., None] * HAT_N
    return P


# ------------------------------------------------------------ 帽子（斜めにかぶる丸い旅帽と羽根）
HAT_C = A([0, .022, .858])
HAT_N = nrm(A([-.20, .13, 1.0]))          # 本人の左前が上がり、右後ろへ傾く
HAT_X = nrm(np.cross([0, 1, 0], HAT_N))


def hat():
    y = np.cross(HAT_N, HAT_X)
    m = 56
    th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    c, q = np.cos(th), np.sin(th)

    def ring(r, h, sag=0.0, fold=0.0):
        side = .5 + .5 * np.cos(th - np.radians(145))      # 右後ろほど大きくたれる
        rr = r * (1 + sag * (.17 * side - .06 * (1 - side))) + fold * np.cos(th * 9 + 1)
        hh = h - .034 * sag * side + fold * .6 * np.cos(th * 9 + 2)
        return HAT_C + rr[:, None] * (c[:, None] * HAT_X * 1.03 + q[:, None] * y) + hh[:, None] * HAT_N
    prof = [(.205, .012, 0, 0), (.226, .004, 0, 0), (.236, .010, .1, .0), (.254, .022, .5, .0035), (.272, .040, .8, .0030), (.279, .060, 1, .0020),
            (.270, .082, 1, .0012), (.244, .102, .9, .0008), (.198, .119, .7, 0), (.135, .130, .4, 0), (.066, .135, .2, 0), (.002, .136, .1, 0)]
    P = [Part("hat", [ring(*p) for p in prof], bone="head")]
    k = np.linspace(0, 2 * np.pi, 11)                                     # 革の帯
    e = lambda v: np.sign(v) * np.abs(v) ** .6
    P.append(Part("hatband", [ring(.231 + .0075 * e(np.cos(a)), .0005 + .0165 * e(np.sin(a))) for a in k], bone="head"))
    n = nrm(HAT_X * np.cos(np.radians(-42)) + y * np.sin(np.radians(-42)))
    n = nrm(n + HAT_N * .25)
    b = HAT_C + n * .258 - HAT_N * .056                                   # 渦のバッジ
    P.append(Part("badge", axis_loft(b, n, HAT_N, A([-.004, .003, .0075, .0095, .0100]), .025 * A([1, 1, .86, .5, .03]), .025 * A([1, 1, .86, .5, .03]), 24), bone="head"))
    t = np.linspace(0, 1, 15)                                             # 長い羽根
    p = path([b + n * .003, b + A([.022, .030, .085]), b + A([.034, .115, .185]), b + A([.012, .245, .245]), b + A([-.045, .385, .215])], 15)
    w = .040 * np.maximum(sm(0, .30, t) * .9 + .1, .1) * np.maximum(1 - np.clip((t - .55) / .45, 0, 1) ** 1.8, .02)
    P.append(Part("feather", sweep(p, [.72, -.55, .42], w, .0045 * np.maximum(1 - t ** 3, .1), 10), bone="head"))
    return P


# ------------------------------------------------------------ 服
TS = [0, .10, .22, .38, .55, .72, .88, 1.0]


def tunic_f(th, s, off=0.0):
    """上着の表面。th: 0=正面、s: 0=首もと〜1=すそ。"""
    th, s = np.broadcast_arrays(np.asarray(th, float), np.asarray(s, float))
    rx = spline(TS, [.058, .096, .119, .113, .097, .113, .131, .141], s)
    ry = spline(TS, [.052, .074, .090, .092, .083, .094, .108, .119], s)
    z = spline(TS, [.478, .464, .432, .378, .318, .268, .222, .190], s)
    c, q = np.cos(th), np.sin(th)
    f = sm(.60, 1.0, s) * (.0060 * np.cos(th * 6 + .8) + .0030 * np.cos(th * 9 + 2.2))
    return np.stack([(rx + f + off) * q, -(ry + f + off) * c + .006 * (1 - s), z], -1)


def tunic():
    m = 52
    th = np.linspace(np.pi, 3 * np.pi, m, endpoint=False)
    g = [tunic_f(th, s) for s in np.linspace(0, 1, 18)]
    g += [tunic_f(th, 1.0, -.004) - A([0, 0, .005]), tunic_f(th, 1.0, -.011), tunic_f(th, .86, -.012), tunic_f(th, .70, -.03), tunic_f(th, .62, -.105)]
    return Part("tunic", np.asarray(g)[::-1], bone="tunic")


def cowl():
    """首に巻いた厚手の布。髪と上着の間に明るい帯を作る。"""
    q = np.linspace(0, 2 * np.pi, 19)
    m = 64
    th = np.linspace(np.pi, 3 * np.pi, m, endpoint=False)
    g = []
    for k in q:
        r = .083 + .025 * np.cos(k) + .004 * np.cos(th * 5 + 1 + k)
        z = .474 + .021 * np.sin(k) + .012 * np.cos(th) * -1 + .004 * np.cos(th * 3 + 2)
        g.append(np.stack([r * 1.12 * np.sin(th), -r * np.cos(th) + .006, z], -1))
    P = [Part("cowl", g, bone="chest")]
    # 前に垂れる短い端
    p = path([[.018, -.092, .462], [.026, -.114, .430], [.034, -.115, .395], [.044, -.111, .360]], 9)
    w = .023 * A([.7, .85, .95, 1, 1.08, 1.15, 1.22, 1.26, 1.26])
    h = sweep(p, [0, -1, .1], w, .0085, 12)
    h = np.concatenate([h, h[-1:].mean(1, keepdims=True) + (h[-1:] - h[-1:].mean(1, keepdims=True)) * .05])
    P.append(Part("cowl", h, bone="chest"))
    return P


def belt():
    th = np.linspace(np.pi, 3 * np.pi, 44, endpoint=False)
    k = np.linspace(0, 1, 9)
    s = .492 + .092 * A([.02, 0, .06, .3, .5, .7, .94, 1.0, .98])
    o = A([-.004, .006, .0105, .012, .012, .012, .0105, .006, -.004])
    return Part("belt", np.asarray([tunic_f(th, a, b) for a, b in zip(s, o)])[::-1], bone="hips")


def buckle():
    c = A([0, -.103, .322])
    t = np.linspace(0, 2 * np.pi, 33)
    sq = lambda v: np.sign(v) * np.abs(v) ** .55
    p = np.stack([.031 * sq(np.cos(t)), -.006 * np.cos(t) ** 2 * -1, .025 * sq(np.sin(t))], 1) + c
    p[:, 2] = (p[:, 2] - .322) * .86 + .322
    P = [Part("brass", sweep(p, [0, -1, 0], .0058, .0058, 10), bone="buckle")]
    p = path([c + A([-.030, -.002, 0]), c + A([0, -.007, 0]), c + A([.034, -.005, 0])], 7)
    P.append(Part("brass", sweep(p, [0, -1, 0], .0042 * A([.1, 1, 1, 1, 1, .9, .1]), .0042 * A([.1, 1, 1, 1, 1, .9, .1]), 8), bone="buckle"))
    return P


def pouch():
    a = np.radians(-128)
    c = tunic_f(a, .66, .030)
    n = nrm(A([np.sin(a), -np.cos(a), 0]))
    side = np.cross([0, 0, 1], n)
    P = []

    def box(name, z, w, d, off):
        th = np.linspace(0, 2 * np.pi, 24, endpoint=False)
        e = lambda v: np.sign(v) * np.abs(v) ** .55
        g = [c + n * (off + di * e(np.sin(th)))[:, None] + side * (wi * e(np.cos(th)))[:, None] + A([0, 0, zi]) for zi, wi, di in zip(z, w, d)]
        return Part(name, g, bone="pouch")
    P.append(box("leather", [-.045, -.044, -.038, -.020, .010, .030, .036, .037], [.004, .026, .037, .042, .042, .038, .028, .004], [.003, .018, .025, .028, .027, .024, .017, .003], 0))
    P.append(box("flap", [-.012, -.013, -.004, .014, .032, .041, .042], [.034, .040, .0445, .0455, .042, .030, .004], [.024, .030, .0325, .032, .028, .020, .003], .001))
    b = c + n * .032 + A([0, 0, -.004])
    P.append(Part("brass", axis_loft(b, n, [0, 0, 1], A([-.004, .001, .005, .007]), .0085 * A([1, 1, .75, .04]), .0085 * A([1, 1, .75, .04]), 14), bone="pouch"))
    return P


def strap():
    """盤を背負う革帯。左肩から右腰へ。"""
    key = [(172, .42, .010), (160, .28, .011), (132, .155, .014), (98, .118, .015), (66, .17, .013), (38, .25, .012), (10, .335, .011), (-18, .40, .010),
           (-46, .445, .010), (-74, .465, .010), (-104, .455, .011), (-134, .45, .011), (-164, .45, .011)]
    a, s, o = A(key).T
    p = path(tunic_f(np.radians(a), s, o), 44)
    out = nrm(p * A([1, 1, 0]))
    out = nrm(out + np.clip((p[:, 2] - .42) / .05, 0, 1)[:, None] * A([0, 0, 1.0]))

    def sect(t):
        c, q = np.cos(t), np.sin(t)
        return np.sign(c) * np.abs(c) ** .5, np.sign(q) * np.abs(q) ** .7
    return Part("strap", sweep(p, out, .0140, .0050, 12, sect), bone="strap")


# ------------------------------------------------------------ 腕
ARM_O = A([.092, .004, .418])
ARM_D = nrm(A([.74, -.03, -.69]))


def arm_frame(s):
    return ARM_O * A([s, 1, 1]), ARM_D * A([s, 1, 1])


def sleeve(s):
    o, d = arm_frame(s)
    L = A([-.022, -.004, .022, .050, .076, .096, .101, .100, .090, .070])
    ra = A([.024, .040, .049, .052, .057, .061, .060, .055, .050, .004])
    g = axis_loft(o, d, [0, 1, 0], L, ra, ra * 1.04, 26)
    rel = g - o
    h = (rel * d).sum(-1)
    q = rel - h[..., None] * d
    a = np.arctan2(q[..., 2], q[..., 1])
    w = .0028 * np.sin(h * 150 + 2 * a) * sm(.0, .02, h) * sm(.095, .07, h)
    w[7:] = 0
    P = [Part("sleeve", g + nrm(q) * w[..., None], bone=f"arm{s}")]
    # 中に着た明るい布の袖
    L = A([.060, .080, .096, .112, .126, .138, .146])
    r = A([.036, .040, .043, .044, .041, .035, .030])
    P.append(Part("under", axis_loft(o, d, [0, 1, 0], L, r, r, 20), bone=f"arm{s}"))
    return P


def bracer(s):
    """革の腕当て。口が開いた厚い筒。"""
    o, d = arm_frame(s)
    L = A([.140, .128, .122, .124, .134, .152, .172, .186, .190, .186])
    r = A([.034, .041, .045, .0485, .0480, .0430, .0385, .0385, .0365, .030])
    P = [Part("bracer", axis_loft(o, d, [0, 1, 0], L, r, r, 26), bone=f"arm{s}")]
    q = np.linspace(0, 2 * np.pi, 9)
    P.append(Part("brass", axis_loft(o, d, [0, 1, 0], .1765 + .0050 * np.cos(q), .0385 + .0040 * np.sin(q), .0385 + .0040 * np.sin(q), 24), bone=f"arm{s}"))
    return P


HAND_T = .186


def hand(s):
    """大きめの手。指ぬき手袋と指をひと続きに彫る。"""
    o, d = arm_frame(s)
    fwd = A([0, -1.0, 0])
    fwd = nrm(fwd - fwd @ d * d)
    inn = np.cross(d, fwd)
    if inn[0] * s > 0:
        inn = -inn
    w = o + d * HAND_T
    K = 1.30
    P = []

    def cap(pts, r, m=12, n=9):
        t = np.linspace(0, 1, n)
        k = np.sqrt(np.maximum(1 - np.clip((t - .72) / .28, 0, 1) ** 2, .003))
        k[0] = .05
        return Part("hand", sweep(path(pts, n), inn, r * k, r * k, m), bone=f"hand{s}")
    ss = K * A([-.012, -.004, .010, .025, .040, .050, .055])
    P.append(Part("hand", axis_loft(w, d, fwd, ss, K * .031 * A([.02, .85, 1.0, 1.07, 1.0, .78, .02]), K * .0225 * A([.02, 1.0, 1.05, 1, .92, .7, .02]), 18), bone=f"hand{s}"))
    for i, (y, l) in enumerate([(.0225, .031), (.0078, .036), (-.0070, .034), (-.0205, .027)]):
        b = w + (d * .036 + fwd * y) * K
        l *= K
        grip = [b + d * l * .55 + inn * .004, b + d * l * .86 + inn * .020, b + d * l * .66 + inn * .038]
        relax = [b + d * l * .5 + inn * .003, b + d * l * .86 + inn * .012, b + d * l * 1.05 + inn * .026]
        P.append(cap([b, *(grip if s < 0 else relax)], K * (.0102 if i < 3 else .0092)))
    b = w + (d * .010 + fwd * .020 + inn * .004) * K
    P.append(cap([b, b + (d * .014 + fwd * .015 + inn * .005) * K, b + (d * .031 + fwd * .019 + inn * .011) * K], K * .0115))
    return P


def pauldron():
    """左肩だけの金属の肩当て。2枚重ね。"""
    o, d = arm_frame(1)
    u = nrm(np.cross(d, [0, 1, 0]))
    if u[2] < 0:
        u = -u
    P = []
    for name, t, h0, R, H in (("steel", .040, .020, .064, .046), ("steel", .010, .030, .066, .050)):
        c = o + d * t + u * h0
        k = np.linspace(0, 1, 9)
        r = np.r_[R * .86, R * .97, R, R * np.cos(k[1:] * np.pi / 2) ** .8]
        r[-1] = .001
        z = np.r_[.004, -.004, 0, H * np.sin(k[1:] * np.pi / 2)]
        P.append(Part(name, axis_loft(c, u, d, z, r * .86, r * 1.04, 32), bone="pauldron"))
        q = np.linspace(0, 2 * np.pi, 9)
        P.append(Part("brass", axis_loft(c, u, d, .001 + .0045 * np.cos(q), (R + .0045 * np.sin(q)) * .86, (R + .0045 * np.sin(q)) * 1.04, 32), bone="pauldron"))
    c = o + d * .010 + u * (.030 + .048)
    P.append(Part("brass", axis_loft(c, u, d, A([-.004, .001, .006, .009]), .012 * A([1, 1, .75, .04]), .012 * A([1, 1, .75, .04]), 16), bone="pauldron"))
    return P


# ------------------------------------------------------------ 脚
LEG_X = .064


def pants(s):
    k = np.arange(9)
    z = [.262, .242, .216, .190, .166, .146, .128, .116, .118]
    rx = [.024, .044, .054, .060, .060, .052, .047, .043, .034]
    n = 14
    t = np.linspace(0, 8, n)
    zz, r = spline(k, z, t), spline(k, rx, t)
    g = rings_z(zz, r, r * 1.10, r * 1.10, 26, cx=s * LEG_X)
    a = np.arctan2(g[..., 1], g[..., 0] - s * LEG_X)
    q = g - np.stack([0 * zz + s * LEG_X, 0 * zz, zz], 1)[:, None]
    g += nrm(q * A([1, 1, 0])) * (.0040 * sm(.23, .18, g[..., 2]) * sm(.150, .175, g[..., 2]) * np.cos(a * 5 + s))[..., None]
    return Part("pants", g[::-1], bone=f"leg{s}")


def boot(s):
    """大きく丸い革靴。"""
    t = [0, .06, .16, .32, .50, .68, .83, .94, 1.0]
    q = np.linspace(0, 1, 21)
    w = spline(t, [.004, .036, .047, .051, .056, .063, .060, .042, .004], q)
    h = spline(t, [.022, .060, .076, .082, .074, .069, .063, .048, .020], q)
    y = .066 - .205 * q
    m = 28
    th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    c, v = np.cos(th), np.sin(th)
    g = np.zeros((21, m, 3))
    for i in range(21):
        g[i, :, 0] = np.sign(c) * np.abs(c) ** .80 * w[i]
        g[i, :, 1] = y[i]
        g[i, :, 2] = np.where(v > 0, np.abs(v) ** .95 * h[i], -np.abs(v) ** .5 * min(.014, h[i] * .5)) + .014
    lip = sm(.030, .018, g[..., 2])
    g[..., 0] *= 1 + .075 * lip
    g[..., 1] += np.where(g[..., 1] < -.02, -.005, .004) * lip
    a = s * .15
    x, yy = g[..., 0].copy(), g[..., 1].copy()
    g[..., 0] = x * np.cos(a) - yy * np.sin(a) + s * LEG_X
    g[..., 1] = x * np.sin(a) + yy * np.cos(a)
    mid = lambda r: r.mean(1, keepdims=True) + (r - r.mean(1, keepdims=True)) * .02
    g = np.concatenate([mid(g[:1]), g, mid(g[-1:])])
    return Part("boot", g, bone=f"foot{s}")


def boot_shaft(s):
    z = A([.045, .060, .080, .100, .118, .128])
    r = A([.045, .046, .0460, .048, .052, .054])
    P = [Part("shaft", rings_z(z, r, r * 1.04, r * 1.06, 24, cx=s * LEG_X, cy=.008), bone=f"shin{s}")]
    z = A([.110, .101, .098, .101, .112, .128, .140, .145, .142, .132])      # 折り返し
    r = A([.052, .055, .058, .0605, .0625, .0632, .0620, .0595, .0555, .048])
    P.append(Part("cuff", rings_z(z, r, r * 1.04, r * 1.05, 30, cx=s * LEG_X, cy=.008), bone=f"shin{s}"))
    q = np.linspace(0, 2 * np.pi, 9)                                       # 足首の帯と留め具
    r = .0465 + .0050 * np.sin(q)
    P.append(Part("belt", rings_z(.074 + .0050 * np.cos(q), r, r * 1.05, r * 1.07, 26, cx=s * LEG_X, cy=.007), bone=f"shin{s}"))
    n = nrm([s * .75, -.66, 0])
    c = A([s * LEG_X, .007, .074]) + n * .0500
    e = A([-.004, .001, .005, .0065])
    P.append(Part("brass", axis_loft(c, n, [0, 0, 1], e, .0058 * A([1, 1, .8, .04]), .0115 * A([1, 1, .8, .04]), 16), bone=f"shin{s}"))
    return P


# ------------------------------------------------------------ 回り盤（背中の丸い金属盤）
DISC_R = .138
DISC_C = A([0, .130, .352])
DISC_N = nrm(A([0, 1.0, .10]))
DISC_X = A([1.0, 0, 0])
DISC_U = np.cross(DISC_N, DISC_X) * -1


def disc():
    R = DISC_R
    prof = [(.001, -.012), (R * .80, -.010), (R * .97, -.004), (R, .004), (R * .995, .011), (R * .96, .0165), (R * .915, .0165), (R * .885, .011),
            (R * .865, .0065), (R * .80, .0075), (R * .66, .0115), (R * .50, .0150), (R * .355, .0170), (R * .335, .0175), (R * .325, .0225), (R * .30, .0260),
            (R * .24, .0315), (R * .16, .0360), (R * .08, .0380), (.001, .0385)]
    r, h = A(prof).T
    P = [Part("disc", axis_loft(DISC_C, DISC_N, DISC_X, h, r, r, 56), bone="back")]
    for i in range(6):                     # 味方6体を表す6つの鋲
        a = np.radians(90 + 60 * i)
        c = DISC_C + (DISC_X * np.cos(a) + DISC_U * np.sin(a)) * R * .62 + DISC_N * .0120
        e = A([-.003, .001, .004, .0095, .0135, .0150])
        rr = .0165 * A([1.12, 1.15, 1.0, .82, .45, .03])
        P.append(Part("stud", axis_loft(c, DISC_N, DISC_X, e, rr, rr, 18), bone="back"))
    return P


# ------------------------------------------------------------ 全身の比率（第3版: 細身・約4.1頭身）
# 形と描き込みは元の座標で作り、最後にここで部位ごとに細く・長くする。
HEAD_K = A([.520, .540, .560])      # 頭: 横幅だけ少し絞って面長にする
BODY_K = .69                        # 胴の太さ
ARM_L, ARM_R = 1.32, .55            # 腕の長さと太さ
HAND_K = .69
LEG_NX, LEG_K = .042, .56           # 脚の間隔と太さ
FOOT_K = A([.57, .70, .74])
GEAR_K = .64                        # 盤・肩当て・小物入れ
_WZ = ([0, .050, .098, .145, .190, .235, .318, .430, .478, .500, .60],
       [0, .042, .150, .222, .372, .430, .535, .678, .730, .757, .86])


def wz(z):
    return np.interp(z, *_WZ)


def warp(tag, p):
    p = np.asarray(p, float)
    if tag == "staff":
        return p.copy()
    q = p.copy()
    s = -1 if tag.endswith("-1") else 1
    if tag == "head":
        return (p - A([0, .008, .500])) * HEAD_K + A([0, .002, wz(.500)])
    if tag.startswith(("arm", "hand", "pauldron")):
        o, d = arm_frame(s)
        o2 = A([.073 * s, .003, wz(.418) - .005])
        r = p - o
        t = (r @ d)[..., None]
        if tag.startswith("arm"):
            return o2 + d * t * ARM_L + (r - d * t) * ARM_R
        if tag.startswith("hand"):
            return o2 + d * HAND_T * ARM_L + (r - d * HAND_T) * HAND_K
        return o2 + r * GEAR_K * .96
    if tag.startswith(("leg", "shin", "foot")):
        c = A([s * LEG_X, .007, 0])
        n = A([s * LEG_NX, .005, 0])
        if tag.startswith("foot"):
            return (p - c) * FOOT_K + n
        q = (p - c) * A([LEG_K, LEG_K, 1]) + n
        q[..., 2] = wz(p[..., 2])
        return q
    if tag in ("back", "pouch", "buckle"):
        c = {"back": DISC_C, "pouch": tunic_f(np.radians(-128), .66, .030), "buckle": A([0, -.103, .322])}[tag]
        k = BODY_K if tag == "buckle" else GEAR_K
        return (p - c) * k + c * A([BODY_K, BODY_K, 0]) + A([0, 0, wz(c[2])])
    q[..., :2] *= BODY_K
    q[..., 2] = wz(p[..., 2])
    if tag == "tunic":                   # 後ろすそを燕尾に長く割る
        b = np.abs(np.arctan2(p[..., 0], p[..., 1]))
        q[..., 2] -= sm(.325, .236, p[..., 2]) * .105 * sm(1.75, .75, b) * (1 - .92 * np.exp(-(b / .20) ** 2))
    return q


# ------------------------------------------------------------ 輪杖（右手の武器）
HOLD = (-14.0, -8.0, -58.0, -24.0)        # 右腕: 開き(Y), 前(X), ひじ(X), 手首(X) の角度。杖が立つ持ち方


def _rot(ax, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    return A([[1, 0, 0], [0, c, -s], [0, s, c]]) if ax == "x" else A([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def staff():
    """持った姿勢でまっすぐ立つように作り、腕を下ろす前の向きへ戻しておく。"""
    o, d = arm_frame(-1)
    hand0 = warp("hand-1", o + d * (HAND_T + .060))
    fwd = nrm(A([0, -1.0, 0]) + d * d[1])
    inn = np.cross(d, fwd)
    if inn[0] * -1 > 0:
        inn = -inn
    grip = hand0 + inn * .0150 - fwd * .002
    Q = _rot("y", HOLD[0]) @ _rot("x", HOLD[1]) @ _rot("x", HOLD[2]) @ _rot("x", HOLD[3])
    P = []

    def add(name, g):
        P.append(Part(name, grip + np.asarray(g) @ Q, bone="staff"))   # 行ベクトルなので @Q が逆回転
    ax, sd = A([0, 0, 1.0]), A([1.0, 0, 0])
    lo, hi = -.478, .500
    z = np.linspace(lo, hi, 16)
    add("wood", axis_loft([0, 0, 0], ax, sd, z, np.full(16, .0088) + .0012 * np.sin(z * 31), np.full(16, .0088) + .0012 * np.cos(z * 27), 12))
    add("leather", axis_loft([0, 0, 0], ax, sd, [-.062, -.060, -.03, .03, .060, .062], A([.008, .0120, .0122, .0122, .0120, .008]), A([.008, .0120, .0122, .0122, .0120, .008]), 14))
    add("brass", axis_loft([0, 0, 0], ax, sd, lo + A([-.012, -.010, .0, .04, .044]), A([.001, .008, .0125, .0115, .008]), A([.001, .008, .0125, .0115, .008]), 14))
    add("brass", axis_loft([0, 0, 0], ax, sd, hi + A([-.050, -.047, -.036, -.030, -.018, -.006, .002, .006]), A([.008, .0135, .0135, .0115, .0125, .0170, .0150, .004]), A([.008, .0135, .0135, .0115, .0125, .0170, .0150, .004]), 16))
    R = .066
    t = np.linspace(-np.pi / 2, 1.5 * np.pi, 49)
    c = A([0, 0, hi + R])
    ring = c + np.stack([R * np.cos(t), 0 * t, R * np.sin(t)], 1)
    add("brass", sweep(ring, [0, 1, 0], .0072, .0072, 12))
    for i in range(6):                                                    # 輪に並ぶ6つの玉（味方6体）
        a = np.radians(30 + 60 * i)
        k = np.linspace(0, np.pi, 8)
        add("brass", axis_loft(c + R * A([np.cos(a), 0, np.sin(a)]), ax, sd, -.0135 * np.cos(k), .0135 * np.sin(k) + .0003, .0135 * np.sin(k) + .0003, 12))
    k = np.linspace(0, np.pi, 9)                                          # 輪の中に浮く紫の玉
    add("gem", axis_loft(c, ax, sd, -.026 * np.cos(k), .0185 * np.sin(k) + .0004, .0150 * np.sin(k) + .0004, 18))
    add("brass", axis_loft(c, ax, sd, A([-R, -.045, -.024, -.021]), A([.004, .0035, .0075, .002]), A([.004, .0035, .0075, .002]), 10))
    add("brass", axis_loft(c, ax, sd, A([.021, .024, .045, R]), A([.002, .0075, .0035, .004]), A([.002, .0075, .0035, .004]), 10))
    for s in (1, -1):                                                     # 歩くと鳴る小さな輪
        e = c + A([s * R * .80, 0, -R * .60 - .020])
        q = np.linspace(0, 2 * np.pi, 21)
        add("steel", sweep(e + np.stack([.0 * q, .0165 * np.cos(q), .0215 * np.sin(q)], 1), [1, 0, 0], .0033, .0033, 8))
    return P


def build():
    P = [head(), ear(1), ear(-1), neck(), tunic(), *cowl(), belt(), *buckle(), *pouch(), strap(), *pauldron(), *disc(), *hat(), *hair(), *staff()]
    for s in (1, -1):
        P += [*sleeve(s), *bracer(s), *hand(s), pants(s), boot(s), *boot_shaft(s)]
    return P


PROPS = ("back", "strap", "pauldron", "pouch", "staff")     # Mixamoへ渡す版から外す、かたい小道具
