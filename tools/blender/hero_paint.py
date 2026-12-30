"""焼き出した位置・局所座標・部品番号から、色・凹凸・粗さを描く。"""
import numpy as np
from geo import sm, gauss, nrm, A
import hero_shape as H


def hexc(h):
    return A([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


AI, AI_D, AI_L = hexc("#35579c"), hexc("#263f78"), hexc("#5580c8")
KI, KI_D = hexc("#fff3d8"), hexc("#dcc59a")
KAKI, KAKI_D = hexc("#e8582c"), hexc("#b5391d")
SKIN, BLUSH = hexc("#ffe2cb"), hexc("#ff9a80")
HAIR, HAIR_D, HAIR_L = hexc("#80492c"), hexc("#55301f"), hexc("#bd7a45")
WOOD = hexc("#8a5228")


def _h(i, j, seed):
    v = np.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453
    return v - np.floor(v)


def noise(x, y, seed=0):
    i, j = np.floor(x), np.floor(y)
    f, g = x - i, y - j
    f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    a = _h(i, j, seed) * (1 - f) + _h(i + 1, j, seed) * f
    b = _h(i, j + 1, seed) * (1 - f) + _h(i + 1, j + 1, seed) * f
    return (a * (1 - g) + b * g) * 2 - 1


def fbm(x, y, seed=0, o=3):
    return sum(noise(x * 2**k, y * 2**k, seed + k) / 2**k for k in range(o)) / 1.75


def mix(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return a * (1 - t) + b * t


def seg(d, w, aa=.0009):
    """幅 w の線（d は距離）。"""
    return 1 - sm(w - aa, w + aa, d)


def swirl(x, y, R, w, turns=2.1):
    """まわり紋: 渦の線。"""
    r, a = np.hypot(x, y), np.arctan2(y, x)
    pitch = R / turns
    k = np.round((r / pitch) - a / (2 * np.pi))
    rr = (k + a / (2 * np.pi)) * pitch
    d = np.abs(r - rr)
    return seg(d, w) * (1 - sm(R - w, R + w * .4, r))


def weave(u, v, s=.0058):
    a, b = np.sin(2 * np.pi * u / s), np.sin(2 * np.pi * v / s)
    return a * b


def eye(x, z, s):
    """x,z → (色, 覆い)。s=+1 が本人の左目。"""
    cx, cz = .0815, .697
    ex, ez = (x - s * cx) * s, z - cz            # ex>0 が外側
    col = np.zeros(x.shape + (3,)) + SKIN
    aa = .0008
    # 目の形: 上は広く、下はすぼまる
    W = .0365 * (1 - .10 * sm(.0, -.045, ez))
    top = .0465 + .10 * ex - 5.0 * np.minimum(ex, 0) ** 2
    HH = np.where(ez > 0, top, .0450)
    q = (np.abs(ex / W) ** 2.3 + np.abs(ez / HH) ** 2.3) ** (1 / 2.3)
    d = (q - 1) * .036
    white = mix(hexc("#fffdf6"), hexc("#cdbfd0"), sm(.010, .046, ez) * .85)
    inside = seg(d, 0, aa)
    # 瞳
    ix, iz = ex + .0035, ez + .001
    a, b = .0285, .0425
    r = np.hypot(ix / a, iz / b)
    iris = mix(hexc("#ffbe4a"), hexc("#c25a16"), sm(-.034, .012, iz))
    iris = mix(iris, hexc("#54200f"), sm(-.004, .036, iz))
    iris = mix(iris, hexc("#4a1c10"), sm(.80, .97, r))
    absx = ix * s
    sw = swirl(absx, iz * a / b, .0215, .00125, 1.9)
    iris = mix(iris, hexc("#ffe29a"), sw * .55 * sm(.018, -.018, iz) * sm(.40, .52, r))
    iris = mix(iris, hexc("#2a0f10"), 1 - sm(.36, .45, np.hypot(ix / a, (iz - .003) / b)))
    iris = mix(iris, hexc("#ffd878"), gauss(iz + .030, .009) * gauss(ix, .014) * .75)
    c = mix(white, iris, 1 - sm(.97, 1.02, r))
    for hx, hz, hr in ((-.0095, .0165, .0088), (.0105, -.0150, .0042)):
        c = mix(c, np.ones(3), 1 - sm(hr - aa, hr + aa, np.hypot(absx - hx, (iz - hz) * .88)))
    c = mix(c, c * .62, sm(-.016, -.004, d) * sm(.004, .03, ez) * .8)     # まぶたの影
    col = mix(col, c, inside)
    # 上まつ毛: 外へ向かって太くなる
    lw = .0030 + .0034 * sm(-.03, .034, ex)
    m = seg(np.abs(d - .0012), lw, aa) * sm(-.004, .014, ez + .28 * np.maximum(ex, 0) - .002)
    wing = np.hypot((ex - .0395) * .75, ez - .0175 - (ex - .0395) * .75)
    m = np.maximum(m, seg(wing, .0052, aa))
    col = mix(col, hexc("#3a1a16"), m)
    low = seg(np.abs(d - .0008), .0011, aa) * sm(-.024, -.036, ez) * sm(-.022, .004, ex)
    col = mix(col, hexc("#8a4a38"), low * .85)
    crease = seg(np.abs(d - .0135), .0008, aa) * sm(.018, .036, ez) * sm(-.026, 0, ex) * sm(.034, .026, ex)
    col = mix(col, hexc("#d98d70"), crease * .8)
    cover = np.clip(inside + m + low + crease, 0, 1)
    return col, cover


def paint_head(p, L):
    x, y, z = p.T
    c = np.zeros(p.shape) + SKIN
    f = sm(-.03, -.10, y)
    c = mix(c, hexc("#ffcaa6"), sm(.62, .555, z) * .75)
    for s in (1, -1):
        ch = gauss(x - s * .118, .040) * gauss(z - .632, .027) * f
        c = mix(c, BLUSH, ch * .62)
    c = mix(c, hexc("#ffb193"), gauss(x, .015) * gauss(z - .657, .012) * f * .55)
    h = np.zeros(len(p))
    front = y < -.04
    for s in (1, -1):
        m = front & (x * s > 0)
        ec, ea = eye(x[m], z[m], s)
        c[m] = mix(c[m], ec, ea)
        ex, ez = (x - s * .082) * s, z - .770              # まゆ
        d = np.abs(ez - (.006 - 9 * (ex - .004) ** 2))
        b = seg(d, .0040 * sm(-.034, -.022, ex) * sm(.036, .0, ex) ** .7 + 1e-5) * sm(-.034, -.030, ex) * sm(.036, .031, ex) * f
        c = mix(c, HAIR_D * 1.15, b)
    # 口: 口角の上がった線と、下くちびるの淡い影
    d = np.abs(z - (.6130 + 14 * x ** 2))
    mo = seg(d, .0022 - 2.0 * x ** 2) * seg(np.abs(x), .0215) * f
    c = mix(c, hexc("#a8402f"), mo)
    c = mix(c, hexc("#f7a58a"), gauss(x, .012) * gauss(z - .6035, .0030) * f * .6)
    return c, h, np.full(len(p), .52)


def paint(names, sizes, pid, p, L):
    """戻り値: 色(sRGB), 高さ(m), 粗さ。"""
    n = len(pid)
    C, Hh, R = np.zeros((n, 3)), np.zeros(n), np.full(n, .75)
    for k, name in enumerate(names):
        m = pid == k
        if not m.any():
            continue
        q, l = p[m], L[m]
        x, y, z = q.T
        su, sv = sizes[k]
        u, v = l[:, 0] * su, l[:, 1] * sv
        s = 1 if x.mean() > 0 else -1
        h, r = np.zeros(len(q)), np.full(len(q), .8)
        cloth = weave(u, v) * .00010 + fbm(u * 45, v * 45, k) * .0007
        tone = 1 + .045 * fbm(u * 25, v * 25, k + 3) + .014 * weave(u, v)
        if name == "head":
            c, h, r = paint_head(q, l)
        elif name in ("skin", "hand"):
            c = np.zeros(q.shape) + SKIN
            r[:] = .55
            if name == "hand":
                d = nrm(H.ARM_D * A([s, 1, 1]))
                t = (q - H.ARM_O * A([s, 1, 1])) @ d
                c = mix(c, hexc("#ffb798"), sm(.262, .290, t) * .55)
            else:
                c = mix(c, hexc("#ffb798"), sm(.17, .15, np.abs(x)) * 0 + gauss(np.abs(x) - .213, .012) * .5 * (z > .6))
                c = mix(c, hexc("#f2b08e"), (z > .48) * (z < .56) * (np.abs(x) < .07) * .55)
        elif name == "hair":
            st = noise(u * 420, v * 7, k) * .55 + noise(u * 190, v * 4, k + 9) * .8 + noise(u * 75, v * 3, k + 5) * .6
            t = l[:, 1]
            if k == names.index("hair"):
                t = np.full(len(q), .25)
            c = mix(HAIR_D * 1.25, HAIR, sm(.0, .40, t))
            c = mix(c, HAIR_L, sm(.55, 1.0, t) * .60)
            band = gauss(z - .885 - .010 * noise(u * 60, v * 0, k), .024)         # つやの帯
            c = mix(c, hexc("#d99a5c"), band * .34 * np.clip(1 + st, 0, 1.6))
            c = c * (1 + .13 * st)[:, None]
            h = st * .00042
            r = .50 - .06 * band
        elif name == "haori":
            out = l[:, 0] < .5
            uo = l[:, 0] * 2
            c = mix(AI, AI_L, sm(.50, .25, z) * .10) * tone[:, None]
            rr = np.hypot(x, y)
            # すそ: 二本の線と渦の並び
            hz = l[:, 1] * sv
            W = su / 2
            N = 11
            uu = (uo * N) % 1 - .5
            cell = W / N
            line = seg(np.abs(hz - .017), .0030) + seg(np.abs(hz - .0245), .0011) + seg(np.abs(hz - .078), .0011)
            sw = swirl(uu * cell, hz - .051, .0195, .00205, 2.0)
            pat = np.clip(line + sw, 0, 1) * out
            c = mix(c, KI * tone[:, None], pat)
            h = cloth + pat * .0004
            st = seg(np.abs(uo - .5) * W, .0008) * out                      # 背縫い
            h -= st * .0008
            c = mix(c, AI_D, st * .7)
            c[~out] = (KAKI * .86 * tone[:, None])[~out]
        elif name == "sleeve":
            o, d = H.arm_frame(s)
            t = (q - o) @ d
            inner = l[:, 1] > .60
            c = AI * tone[:, None]
            line = seg(np.abs(t - .160), .0030) + seg(np.abs(t - .1525), .0011)
            pat = np.clip(line, 0, 1) * (~inner)
            c = mix(c, KI * tone[:, None], pat)
            seam = seg(np.abs(t - .012), .0008) * (~inner)
            h = cloth + pat * .0004 - seam * .0008
            c = mix(c, AI_D, seam * .7)
            c[inner] = (KAKI * .86 * tone[:, None])[inner]
        elif name == "collar":
            c = KI * tone[:, None]
            h = cloth + .0006 * seg(np.abs((l[:, 0] % .5) - .25), .16, .02)
        elif name == "shirt":
            c = KI * tone[:, None]
            e = x - (.050 - (.530 - z) * .72)                # 左前の合わせ
            f = y < 0
            ed = seg(np.abs(e + .006), .0055) * f
            c = mix(c, KAKI * tone[:, None], ed)
            sh = sm(.012, .0, e) * (e > 0) * f
            c = mix(c, KI_D, sh * .6)
            e2 = x + (.050 - (.530 - z) * .72)
            ed2 = seg(np.abs(e2 - .006), .0055) * f * (e > 0)
            c = mix(c, KAKI * tone[:, None], ed2)
            h = cloth + .0016 * (e < 0) * f
        elif name == "skirt":
            c = KI * tone[:, None]
            th = np.arctan2(x, -y)
            e = (th - .20) * .13
            c = mix(c, KI_D * .9, sm(.018, 0, e) * (e > 0) * .55)
            c = mix(c, KAKI * tone[:, None], seg(np.abs(e + .0062), .0052) * (l[:, 1] < 1))
            h = cloth + .0016 * (e < 0) * (th > -1.5)
        elif name == "sash":
            c = KAKI * tone[:, None]
            rib = np.sin(z * 2 * np.pi / .0085) if su > .5 else np.sin(l[:, 0] * 2 * np.pi * 5)
            h = cloth * .6 + rib * .0004
            c = c * (1 + .05 * rib)[:, None]
        elif name == "cord":
            tw = np.sin(2 * np.pi * (u / .010 + v / .010))
            c = KAKI * (1 + .06 * tw)[:, None] * (.98 if su < .3 else 1)
            h = tw * .0004
        elif name == "pants":
            c = mix(KI_D * 1.03, KI_D * .90, sm(.24, .12, z)) * tone[:, None]
            a = np.arctan2(y, x - s * .062)
            sm_ = seg(np.abs(np.sin(a / 2 + (0 if s > 0 else np.pi / 2))) * .10, .0009)
            stripe = seg(np.abs((u / .0135) % 1 - .5) * .0135, .0012)
            c = mix(c, KI_D * .74, stripe * .75)
            h = cloth * 1.3 - sm_ * .0008
            c = mix(c, KI_D * .70, sm_ * .7)
        elif name == "wrap":
            a = np.arctan2(y, (x - s * .066) * s)
            w = (z / .020 + a / (2 * np.pi)) % 1
            c = AI_D * 1.18 * tone[:, None] * (1 - .38 * sm(.16, .0, w))[:, None]
            h = cloth + .0022 * w
        elif name == "boot":
            sole = seg(z, .0125)
            c = mix(AI_D * 1.12 * tone[:, None], KI * .93 * tone[:, None], sole)
            lx = (x - s * .066) * np.cos(s * .13) + y * np.sin(s * .13) + s * .012        # 足袋の割れ目
            cut = seg(np.abs(lx), .0016) * sm(-.055, -.075, y) * (sole < .5)
            c = mix(c, AI_D * .45, cut)
            stitch = (1 - cut) * seg(np.abs(z - .0205), .0010) * ((np.arctan2(y, x - s * .066) * 60 / np.pi) % 1 > .38)
            c = mix(c, KI, stitch * .9)
            h = cloth - .0010 * seg(np.abs(z - .0125), .0012) + .0004 * stitch - .0016 * cut
            r = np.where(sole > .5, .85, .62)
        elif name == "knob":
            t = (q - H.SC) @ H.SD
            g = noise(t * 260 + 3 * noise(x * 40, z * 40, 1), l[:, 0] * 9, 2)
            c = WOOD * (1.05 + .16 * g)[:, None]
            c = mix(c, KAKI, seg(np.abs(np.abs(t) - .262), .0045))
            r[:] = .38
        elif name == "scroll":
            rel = q - H.SC
            t = rel @ H.SD
            rad = rel - t[:, None] * H.SD
            rr = np.linalg.norm(rad, axis=1)
            outw = nrm(A([0, 1, 0]) - H.SD[1] * H.SD)
            a = np.arctan2(rad @ np.cross(outw, H.SD), rad @ outw)
            arc = a * .066
            c = KI * (1 + .06 * fbm(t * 40, arc * 40, 1) + .03 * noise(t * 300, arc * 30, 4))[:, None]
            c = mix(c, KI_D, .18 * sm(.0, .6, fbm(t * 14, arc * 14, 8)))
            at = np.abs(t)
            c = mix(c, AI * tone[:, None], seg(np.abs(at - .185), .040))
            c = mix(c, KI, seg(np.abs(at - .160), .0020) + seg(np.abs(at - .213), .0020))
            c = mix(c, KAKI, seg(np.abs(at - .234), .0070))
            back = np.abs(a) < 1.5
            em = swirl(t, arc, .050, .0048, 2.0) * back
            em = np.maximum(em, seg(np.abs(np.hypot(t, arc) - .060), .0024) * back)
            c = mix(c, KAKI, em)
            end = (at > .238) & (rr < .062)                              # 小口: 紙を巻いた渦
            w = (rr / .0075 + np.arctan2(rad @ np.cross(outw, H.SD), rad @ outw) / (2 * np.pi) * np.sign(t)) % 1
            ec = mix(KI, KI_D * .72, sm(.30, .05, np.abs(w - .5)))
            c = np.where(end[:, None], ec, c)
            h = np.where(end, -.0010 * sm(.30, .05, np.abs(w - .5)), .0003 * fbm(t * 90, arc * 90, 2))
            r[:] = .72
        else:
            raise ValueError(name)
        C[m], Hh[m], R[m] = np.clip(c, 0, 1), h, r
    return C, Hh, R
