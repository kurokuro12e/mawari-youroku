"""焼き出した位置・局所座標・部品番号から、色・凹凸・粗さを描く。"""
import numpy as np
from geo import sm, gauss, nrm, A
import hero_shape as H


def hexc(h):
    return A([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


CLOTH, CLOTH_D, CLOTH_L = hexc("#60449a"), hexc("#392a62"), hexc("#8a6cbc")     # 上着: すみれ色の布
IVORY, IVORY_D = hexc("#fff0d2"), hexc("#d8bd8c")                                # 生成りの厚布
NAVY = hexc("#474a5e")                                                          # ズボン
LEATHER, LEATHER_D, LEATHER_L = hexc("#93552b"), hexc("#4f2a17"), hexc("#c98a50")
STEEL, STEEL_D = hexc("#a3aebb"), hexc("#5d6977")
BRASS, BRASS_D = hexc("#e2a238"), hexc("#9a641f")
SKIN, BLUSH = hexc("#ffdcc0"), hexc("#ff9a7c")
HAIR, HAIR_D, HAIR_L = hexc("#d9621c"), hexc("#8f3413"), hexc("#ffa03c")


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
    """縦長の丸い目。形を単純にし、遠くでも黒目と白目が読めるようにする。"""
    ex, ez = (x - s * H.EYE_X) * s, z - H.EYE_Z
    aa = .0008
    W, HT = .0350, .0370
    # きりっとした目: 上まぶたは外上がりの直線に近く、下は丸い
    top = HT * (.92 + .16 * sm(-.03, .03, ex))
    q = (np.abs(ex / W) ** 2.6 + np.abs(ez / np.where(ez > 0, top, HT)) ** np.where(ez > 0, 3.0, 2.2)) ** (1 / 2.5)
    d = (q - 1) * .035
    inside = seg(d, 0, aa)
    c = mix(hexc("#ffffff"), hexc("#c9c4d8"), sm(.012, .044, ez) * .8)
    ix, iz = ex + .0055, ez + .001
    r = (np.abs(ix / .0225) ** 2.1 + np.abs(iz / .0340) ** 2.1) ** (1 / 2.1)
    iris = mix(hexc("#43c39a"), hexc("#12645f"), sm(-.026, .014, iz))
    iris = mix(iris, hexc("#0b2f38"), sm(.80, .96, r))
    iris = mix(iris, hexc("#0a1d26"), 1 - sm(.50, .60, np.hypot(ix / .0225, (iz - .004) / .0340)))
    iris = mix(iris, hexc("#a8f0c4"), gauss(iz + .0255, .0065) * gauss(ix, .010) * .85)
    c = mix(c, iris, 1 - sm(.97, 1.03, r))
    absx = ix * s
    for hx, hz, hr in ((-.0065, .0155, .0082), (.0080, -.0120, .0035)):
        c = mix(c, np.ones(3), 1 - sm(hr - aa, hr + aa, np.hypot(absx - hx, (iz - hz) * .85)))
    col = mix(np.zeros(x.shape + (3,)) + SKIN, c, inside)
    lw = .0044 + .0036 * sm(-.03, .030, ex)                       # 太い上まぶたの線
    m = seg(np.abs(d - .0015), lw, aa) * sm(.000, .014, ez + .16 * np.maximum(ex, 0))
    col = mix(col, hexc("#3b1a14"), m)
    low = seg(np.abs(d - .0008), .0012, aa) * sm(-.020, -.034, ez)
    col = mix(col, hexc("#a45a40"), low * .8)
    return col, np.clip(inside + m + low, 0, 1)


def paint_head(p, L):
    x, y, z = p.T
    c = np.zeros(p.shape) + SKIN
    f = sm(-.03, -.10, y)
    c = mix(c, hexc("#ffc49c"), sm(.575, .505, z) * .7)
    for s in (1, -1):
        c = mix(c, BLUSH, gauss(x - s * .112, .034) * gauss(z - .582, .022) * f * .34)
    c = mix(c, hexc("#ffb08c"), gauss(x, .017) * gauss(z - .600, .013) * f * .6)
    front = y < -.04
    for s in (1, -1):
        m = front & (x * s > 0)
        ec, ea = eye(x[m], z[m], s)
        c[m] = mix(c[m], ec, ea)
        ex, ez = (x - s * .080) * s, z - .7095                  # 太く、外へ細くなる眉
        on = sm(-.0345, -.0315, ex) * sm(.0395, .034, ex)
        d = np.abs(ez - (0.0010 + .15 * ex - 5.0 * ex ** 2))
        c = mix(c, HAIR_D * .82, seg(d, .0066 * (1 - .60 * sm(-.012, .038, ex))) * on * f)
    # 口: 片方だけ少し上がった笑み
    d = np.abs(z - (.5530 + 10 * x ** 2 + .12 * x))
    c = mix(c, hexc("#8e2f22"), seg(d, .0030 - 3.0 * x ** 2) * seg(np.abs(x), .0205) * f)
    c = mix(c, hexc("#f39a7c"), gauss(x, .012) * gauss(z - .5405, .0030) * f * .6)
    return c, np.zeros(len(p)), np.full(len(p), .50)


def leather(u, v, k, base=None):
    """革: 細かなしぼ、色むら、つや。戻り値 (色, 高さ, 粗さ)。"""
    g = np.abs(noise(u * 210, v * 210, k)) + .6 * np.abs(noise(u * 420, v * 420, k + 2))
    t = fbm(u * 22, v * 22, k + 5)
    c = mix(LEATHER if base is None else base, LEATHER_L, sm(.0, .9, t) * .45)
    c = mix(c, LEATHER_D, sm(.0, -.9, t) * .45) * (.93 + .10 * g)[:, None]
    return c, g * .00050 + t * .0004, .47 + .10 * g


def metal(u, v, k, base):
    """金属: 打ち出しのゆるい凹凸と、細いすり傷。"""
    t = fbm(u * 28, v * 28, k)
    sc = sm(.72, .95, noise(u * 30, v * 700, k + 4))
    return base * (1 + .07 * t + .08 * sc)[:, None], t * .00055, .27 + .10 * np.abs(t) + .08 * sc


def stitch(t, d, w=.0011, pitch=.0095):
    """縫い目（t: 線に沿う長さ、d: 線からの距離）。"""
    return seg(np.abs(d), w) * sm(.16, .24, np.abs((t / pitch) % 1 - .5) * -1 + .5)


def paint(names, sizes, pid, p, L):
    """戻り値: 色(sRGB), 高さ(m), 粗さ, 金属度。"""
    n = len(pid)
    C, Hh, R, M = np.zeros((n, 3)), np.zeros(n), np.full(n, .75), np.zeros(n)
    cap = names.index("hair")
    for k, name in enumerate(names):
        m = pid == k
        if not m.any():
            continue
        q, l = p[m], L[m]
        x, y, z = q.T
        su, sv = sizes[k]
        u, v = l[:, 0] * su, l[:, 1] * sv
        s = 1 if x.mean() > 0 else -1
        r, me = np.full(len(q), .90), np.zeros(len(q))
        o, d = H.arm_frame(s)
        t = (q - o) @ d
        # 布: 織り目とけば。つやなし
        wv = weave(u, v)
        cloth = wv * .00022 + fbm(u * 45, v * 45, k) * .0008
        tone = 1 + .06 * fbm(u * 22, v * 22, k + 3) + .030 * wv
        if name == "head":
            c, h, r = paint_head(q, l)
        elif name == "skin":
            c = mix(np.zeros(q.shape) + SKIN, hexc("#ff9f80"), gauss(np.abs(x) - .232, .012) * .55 * (z > .56))
            c = mix(c, hexc("#eaa07c"), (z < .53) * .6)
            h, r = np.zeros(len(q)), np.full(len(q), .50)
        elif name == "hand":
            lc, lh, lr = leather(q[:, 0] + q[:, 2], q[:, 1], k)
            e = H.HAND_T + .058                                   # ここから先は素肌の指
            g = seg(t - e, 0, .0008)
            c = mix(mix(np.zeros(q.shape) + SKIN, hexc("#ffb090"), sm(e + .012, e + .034, t) * .55), lc, g)
            edge = seg(np.abs(t - e + .0025), .0022)
            c = mix(c, LEATHER_D, edge * .75)
            h, r = lh * g + .0016 * g, np.where(g > .5, lr, .50)
        elif name == "hair":
            st = noise(u * 260, v * 6, k) * .6 + noise(u * 120, v * 4, k + 9) * .8 + noise(u * 50, v * 3, k + 5) * .6
            w = l[:, 1] if k != cap else np.full(len(q), .15)
            c = mix(HAIR_D * 1.08, HAIR, sm(.0, .42, w))
            c = mix(c, HAIR_L, sm(.50, 1.0, w) * .72)
            ridge = gauss((np.abs(l[:, 0] - .0) % 1) - .5, .13) if k != cap else 0
            c = mix(c, HAIR_L, ridge * .30 * sm(.15, .5, w)) * (1 + .085 * st)[:, None]
            h, r = st * .00045, np.full(len(q), .50)
        elif name == "tunic":
            c = mix(CLOTH, CLOTH_L, sm(.30, .19, z) * .12) * tone[:, None]
            a = np.arctan2(x, -y)
            hz = z - .190
            out = l[:, 1] > .285                               # 表だけ模様を付ける
            line = seg(np.abs(hz - .0065), .0065) + seg(np.abs(hz - .0215), .0014)
            N = 22                                              # 山形を並べた、遠くからも読める太い模様
            tri = np.abs(((a / (2 * np.pi) * N) % 1) - .5) * 2     # 0..1
            pat = np.clip(line + seg(hz - (.0245 + .0185 * tri), 0) * (hz > .0205), 0, 1) * out
            front = seg(np.abs(x), .0135) * (y < 0) * (z > .24) * out      # 前立て
            pat = np.maximum(pat, front)
            c = mix(c, IVORY * tone[:, None], pat)
            fe = stitch(z, np.abs(x) - .0100) * (y < 0) * (z > .24)
            c = mix(c, CLOTH_D, fe * .8)
            c[~out] = (CLOTH_D * tone[:, None])[~out]
            seam = seg(np.abs(x), .0009) * (y > 0) * out
            c = mix(c, CLOTH_D, seam * .7)
            h = cloth + pat * .0007 - seam * .0008
        elif name == "sleeve":
            c = CLOTH * tone[:, None]
            out = l[:, 1] < .72
            pat = (seg(np.abs(t - .0905), .0055) + seg(np.abs(t - .0800), .0013)).clip(0, 1) * out
            c = mix(c, IVORY * tone[:, None], pat)
            c[~out] = (CLOTH_D * tone[:, None])[~out]
            h = cloth + pat * .0007
        elif name == "hat":
            rel = q - H.HAT_C
            up = rel @ H.HAT_N
            a = np.arctan2(rel @ np.cross(H.HAT_N, H.HAT_X), rel @ H.HAT_X)
            c = mix(CLOTH_D * 1.18, CLOTH, sm(.01, .10, up)) * tone[:, None]
            fold = np.cos(a * 9 + 1) * sm(.075, .02, up)
            c = c * (1 + .10 * fold)[:, None]
            sm8 = seg(np.abs(((a / (2 * np.pi) * 6) % 1) - .5) * 2 * np.pi / 6 * np.hypot(rel @ H.HAT_X, rel @ np.cross(H.HAT_N, H.HAT_X)), .0013) * (up > .03)
            c = mix(c, CLOTH_D * .8, sm8 * .8)                   # 6枚はぎの縫い目
            h = cloth - .0012 * sm8 + .0010 * fold
        elif name == "feather":
            w = (l[:, 0] * 2) % 1 - .5
            barb = np.sin(2 * np.pi * (l[:, 1] * 34 + np.abs(w) * 5))
            c = mix(IVORY, CLOTH_L, sm(.62, .80, l[:, 1])) * (1 + .06 * barb)[:, None]
            c = mix(c, IVORY_D * .8, seg(np.abs(w), .03, .01) * .8)
            h, r = barb * .0004, np.full(len(q), .8)
        elif name == "wood":
            g = noise(u * 260, v * 12, 3) + .5 * noise(u * 500, v * 20, 5)
            c = LEATHER_D * 1.35 * (1 + .16 * g)[:, None]
            h, r = g * .0004, np.full(len(q), .55)
        elif name == "gem":
            c = mix(hexc("#8d5be0"), hexc("#3a1f7a"), sm(.7, .1, l[:, 1]))
            h, r = np.zeros(len(q)), np.full(len(q), .12)
        elif name in ("cowl", "under"):
            rib = np.sin(2 * np.pi * u / .0115)                  # 厚手の編み地
            kn = rib * (.65 + .35 * np.sin(2 * np.pi * v / .0080 + np.pi * (np.floor(u / .0115) % 2)))
            c = mix(IVORY, IVORY_D, sm(.1, -1.0, kn) * .50) * (1 + .04 * fbm(u * 22, v * 22, k))[:, None]
            h, r = kn * .0011, np.full(len(q), .97)
            if name == "cowl" and su < .2:
                c = mix(c, CLOTH * 1.02, seg(np.abs(z - .372), .0045))
        elif name == "pants":
            c = NAVY * tone[:, None]
            h = cloth * 1.4
            a = np.arctan2(y, (x - s * H.LEG_X) * s)
            sd = np.abs(a) * .065
            c = mix(c, NAVY * .6, seg(sd, .0011))
            c = mix(c, IVORY_D, (stitch(z, sd - .0045)) * .55)
        elif name in ("belt", "strap", "bracer", "leather", "flap", "shaft", "cuff", "hatband"):
            base = {"belt": LEATHER * .80, "strap": LEATHER * .80, "cuff": LEATHER_L * 1.0, "flap": LEATHER * 1.12, "hatband": LEATHER * .95, "bracer": LEATHER * 1.0}.get(name)
            c, h, r = leather(u, v, k, base)
            if name == "belt":
                e = np.minimum(np.abs(l[:, 1] - .27), np.abs(l[:, 1] - .73)) * sv
                st = stitch(u, e) * (sv > .02) * (z > .2)
            elif name == "strap":
                w = (l[:, 0] * 2) % 1
                e = np.minimum(np.abs(w - .22), np.abs(w - .78)) * su / 2
                st = stitch(v, e)
            elif name == "bracer":
                st = stitch(u, t - .1345) + stitch(u, t - .1655)
                h = h - .0009 * seg(np.abs(t - .1385), .0010)
            elif name == "cuff":
                st = stitch(np.arctan2(y, x - s * H.LEG_X) * .068, z - .1085)
            elif name == "hatband":
                st = stitch(u, np.abs((q - H.HAT_C) @ H.HAT_N) - .0105)
            elif name == "flap":
                st = stitch(u, l[:, 1] * sv - .020)
            else:
                st = stitch(z, (x - s * H.LEG_X)) * (y < 0) * 0
            c = mix(c, IVORY_D * 1.05, st * .9)
            h = h + st * .0006
        elif name == "boot":
            c, h, r = leather(q[:, 0], q[:, 1] + q[:, 2], k, LEATHER * .92)
            lx = (x - s * H.LEG_X) * np.cos(s * .15) + y * np.sin(s * .15)
            ly = -(x - s * H.LEG_X) * np.sin(s * .15) + y * np.cos(s * .15)
            sole = seg(z, .0165)
            e = ly + .104 + 7 * lx ** 2                       # つま先の金属当て
            toe = seg(e, 0, .0008) * (z > .0165)
            mc, mh, mr = metal(q[:, 0], q[:, 1], k, STEEL)
            c, h, r, me = mix(c, mc, toe), np.where(toe > .5, mh + .0022, h), np.where(toe > .5, mr, r), (toe > .5) * 1.0
            c = mix(c, LEATHER_D * .7, seg(np.abs(e - .0016), .0012) * (z > .0165) * .9)
            c = mix(c, LEATHER_D * .92, sole)
            r = np.where(sole > .5, .85, r)
            st = stitch(np.arctan2(lx, ly) * .08, z - .0235) * (toe < .5)
            c = mix(c, IVORY_D, st * .85)
            h = h + st * .0006 - .0012 * seg(np.abs(z - .0165), .0012)
            me = np.where(sole > .5, 0, me)
        elif name == "steel":
            c, h, r = metal(q[:, 0] - q[:, 2], q[:, 1], k, STEEL)
            me[:] = 1
        elif name in ("brass", "stud"):
            c, h, r = metal(q[:, 0] + q[:, 2], q[:, 1] + q[:, 2], k, BRASS)
            me[:] = 1
        elif name == "badge":
            y2 = np.cross(H.HAT_N, H.HAT_X)
            cc = q.mean(0)
            e1 = nrm(np.cross(H.HAT_N, nrm(cc - H.HAT_C)))
            c, h, r = metal(q[:, 0], q[:, 2], k, BRASS)
            sw = swirl((q - cc) @ e1, (q - cc) @ H.HAT_N, .019, .0018, 1.8)
            c, h = mix(c, BRASS_D * .7, sw), h - .0012 * sw
            me[:] = 1
        elif name == "disc":
            rel = q - H.DISC_C
            dx, dy = rel @ H.DISC_X, rel @ H.DISC_U
            rr, a = np.hypot(dx, dy), np.arctan2(dy, dx)
            f = rr / H.DISC_R
            c, h, r = metal(dx, dy, k, STEEL)
            back = (rel @ H.DISC_N) < .003
            bc, bh, br = metal(dx + 1, dy, k, BRASS)
            br_m = np.maximum(sm(.872, .880, f), sm(.345, .338, f))
            # 青緑の七宝を流した渦: 6本の腕が回る
            arm = np.abs(((a / (np.pi / 3) + 1.55 * f + .5) % 1) - .5) * (np.pi / 3) * rr
            en = seg(arm, .0088 * sm(.86, .60, f) + .0052) * sm(.365, .372, f) * sm(.850, .843, f)
            c = mix(c, CLOTH_D * 1.12, en)
            groove = seg(np.abs(arm - (.0088 * sm(.86, .60, f) + .0052)), .0012) * sm(.365, .372, f) * sm(.850, .843, f)
            c = mix(c, STEEL_D * .7, groove)
            c, h, r = mix(c, bc, br_m), np.where(br_m > .5, bh, h), np.where(br_m > .5, br, r)
            sw = swirl(dx, dy, .034, .0024, 1.7)
            c = mix(c, BRASS_D * .8, sw)
            h = h - .0014 * sw - .0010 * groove - .0006 * en
            nick = seg(np.abs(((a / (2 * np.pi) * 36) % 1) - .5) * 2 * np.pi * rr / 36, .0013) * sm(.905, .915, f) * sm(.985, .975, f)
            c = mix(c, BRASS_D, nick * .8)
            h = h - .0010 * nick
            me = np.where(en > .5, .15, 1.0)
            r = np.where(en > .5, .30, r)
            c[back] = LEATHER_D
            me[back], r[back] = 0, .7
        else:
            raise ValueError(name)
        C[m], Hh[m], R[m], M[m] = np.clip(c, 0, 1), h, r, me
    return C, Hh, R, M
