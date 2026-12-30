"""髪・服・装備の形と、登場人物の設定。1つの人型の土台に着せる。
前 -Y、上 +Z、本人の左 +X。すべてオリジナルのデザイン。"""
import numpy as np

from geo import A, axis_loft, nrm, path, rings_z, sm, spline, sweep


def hexc(h):
    h = h.lstrip("#")
    return A([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


INK = hexc("2a1626")
GOLD, GOLD_D = hexc("f2b638"), hexc("c97f22")
CREAM, NAVY, RED = hexc("fbeed0"), hexc("34407c"), hexc("e0483a")
BROWN, BROWN_L, TEAL = hexc("8b5433"), hexc("d59a58"), hexc("3fa9a6")

HC = A([0, .006, 1.280])                       # 頭の中心と半径
HR = A([.132, .138, .143])


def tri(grid, closed=True, cap=True):
    """格子 → 頂点と三角形。端は中心で閉じる"""
    g = np.asarray(grid, float)
    n, m = g.shape[:2]
    P = g.reshape(-1, 3)
    T = []
    for i in range(n - 1):
        for j in range(m if closed else m - 1):
            k = (j + 1) % m
            a, b, c, d = i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j
            T += [[a, b, c], [a, c, d]]
    if cap and closed:
        P = np.vstack([P, g[0].mean(0), g[-1].mean(0)])
        e = len(P) - 2
        for j in range(m):
            k = (j + 1) % m
            T += [[k, j, e], [(n - 1) * m + j, (n - 1) * m + k, e + 1]]
    return P, A(T)


def part(grid, tag, col, line=1.0, closed=True, cap=True, sub=0):
    P, T = tri(grid, closed, cap)
    g = np.shape(grid)
    return dict(P=P, T=T, tag=tag, col=col, line=line, sub=sub, quads=(g[0] - 1) * (g[1] if closed else g[1] - 1))


def ball(c, r, tag, col, line=.6, n=6, m=10):
    k = np.linspace(.0, np.pi, n + 1)
    r = np.broadcast_to(np.asarray(r, float), 3)
    g = [[np.asarray(c) + r * [np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)] for b in np.linspace(0, 2 * np.pi, m, endpoint=False)] for a in np.clip(k, .02, np.pi - .02)]
    return part(g, tag, col, line)


# ---------------------------------------------------------------- 髪: 大きくまとまった房
def sph(az, el, r=1.0):
    """az: 0=正面、90=本人の左。el: 上向きの角度"""
    a, e = np.radians(az), np.radians(el)
    return HC + HR * r * A([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)])


def tuft(root, tip, w, col, bulge=1.17, rr=.93, mid=None, thick=.56, n=10):
    """房1つ。根元が太く、ふくらんでから鋭くとがる。真ん中に稜線を立ててセル影の面を割る"""
    p0 = sph(*root, rr)
    p2 = sph(tip[0], tip[1], tip[2])
    m = mid or ((root[0] * .55 + tip[0] * .45), (root[1] * .55 + tip[1] * .45))
    q = path([p0, sph(*m, bulge), p2], n)
    t = np.linspace(0, 1, n)
    prof = spline([0, .20, .42, .70, 1], [.72, .98, 1.0, .62, .012], t)
    out = nrm(q - HC)

    def sect(th):
        a, h = np.cos(th), np.sin(th)
        return a, np.where(h > 0, h * (1 - .28 * np.abs(a)), h * .55)
    g = sweep(q, out, w * prof, w * thick * prof, 8, sect)

    lit = np.minimum(col * 1.20 + .05, 1)

    def paint(P):                                            # 房ごとに、稜線の片側へ明るい面を入れる
        i = np.argmin(np.linalg.norm(P[:, None] - q[None], axis=2), 1)
        side = np.einsum("ij,ij->i", P - q[i], np.cross(np.gradient(q, axis=0), out)[i])
        up = np.einsum("ij,ij->i", P - q[i], out[i])
        s = i / (n - 1)
        return np.where(((s > .30) & (s < .74) & (side > 0) & (up > 0))[:, None], lit, col)
    return part(g, "hair", paint, 1.25)


def cap(col, front=52, side=8, back=-34, grow=1.05):
    """地肌をおおう髪。正面は生え際の高さで切る"""
    m, n = 28, 8
    az = np.linspace(0, 360, m, endpoint=False)
    f = np.abs((az + 180) % 360 - 180)
    lo = np.interp(f, [0, 45, 75, 100, 135, 180], [front, front - 6, side + 14, side - 12, back, back])
    g = [[sph(a, l + (89 - l) * t, grow) for a, l in zip(az, lo)] for t in np.linspace(0, 1, n)]
    return part(g, "hair", col, .9, cap=False)


HAIR = {
    # 主人公: 右から左へ流れるギザギザの前髪、後ろへはねる大房。左の頭頂に一本だけ大きく折れた房
    "hero": dict(front=50, t=[
        ((-34, 64), (-66, 12, 1.34), .058), ((-8, 66), (-36, 2, 1.30), .060), ((10, 64), (-5, 10, 1.30), .054), ((28, 64), (25, -3, 1.30), .062), ((48, 60), (60, 10, 1.36), .054),
        ((-72, 46), (-84, -24, 1.22), .050), ((70, 46), (80, -28, 1.22), .050),
        ((-84, 44), (-104, 18, 1.95), .076), ((84, 44), (106, 12, 1.92), .076), ((-104, 16), (-122, -16, 1.72), .070), ((104, 16), (126, -20, 1.70), .070),
        ((-40, 76), (-84, 52, 1.98), .080), ((46, 74), (92, 42, 2.00), .080), ((10, 74), (40, 74, 1.86), .072),
        ((-140, 72), (-138, 50, 2.05), .086), ((140, 70), (146, 34, 2.05), .086), ((180, 50), (184, 18, 1.95), .086),
        ((-146, 30), (-146, 2, 1.86), .080), ((146, 24), (148, -10, 1.76), .080), ((180, 10), (178, -34, 1.52), .074), ((-152, 0), (-150, -46, 1.40), .062), ((152, 0), (150, -48, 1.40), .062)]),
    # 店の人: 後ろで結んだ髪
    "inn": dict(front=40, t=[((-16, 60), (-52, 6, 1.12), .050), ((14, 62), (34, 8, 1.13), .058), ((44, 52), (66, -8, 1.13), .046), ((-54, 48), (-78, -30, 1.12), .040), ((76, 38), (82, -34, 1.12), .040),
                              ((180, 74), (180, 60, 1.55), .080), ((180, 50), (165, -4, 1.62), .070), ((180, 50), (195, -8, 1.60), .070), ((180, 48), (180, -26, 1.55), .064)]),
    "merchant": dict(front=60, t=[((-80, 20), (-96, -22, 1.20), .040), ((80, 20), (96, -22, 1.20), .040), ((-125, 10), (-128, -34, 1.24), .048), ((125, 10), (128, -34, 1.24), .048), ((180, 5), (180, -44, 1.24), .054)]),
    "elder": dict(front=66, t=[((-78, 30), (-104, -16, 1.42), .050), ((78, 30), (104, -16, 1.42), .050), ((-105, 16), (-122, -40, 1.40), .052), ((105, 16), (122, -40, 1.40), .052), ((-145, 10), (-148, -50, 1.36), .054), ((145, 10), (148, -50, 1.36), .054), ((180, 10), (180, -56, 1.36), .056)]),
    "child": dict(front=44, t=[((-24, 62), (-44, 4, 1.14), .050), ((0, 64), (-12, -2, 1.15), .050), ((24, 62), (20, 4, 1.15), .050), ((46, 56), (52, 0, 1.13), .044), ((-66, 46), (-78, -20, 1.14), .042), ((70, 46), (78, -20, 1.14), .042),
                                ((-92, 40), (-104, 44, 1.85), .060), ((-92, 36), (-108, 6, 1.80), .058), ((92, 40), (104, 44, 1.85), .060), ((92, 36), (108, 6, 1.80), .058), ((180, 30), (180, -38, 1.20), .070), ((-140, 20), (-142, -34, 1.20), .056), ((140, 20), (142, -34, 1.20), .056)]),
}


def hair(kind, col):
    h = HAIR[kind]
    return [cap(col, h["front"]), *[tuft(r, t, w, col) for r, t, w in h["t"]]]


# ---------------------------------------------------------------- 服
def bands(*b, axis=2):
    """高さで色を分ける。(上限, 色) を下から"""
    def f(P):
        c = np.tile(b[-1][1], (len(P), 1)).astype(float)
        for z, col in reversed(b[:-1]):
            c[P[:, axis] < z] = col
        return c
    return f


def torso(col, hem=.600, w=1.0, flare=1.0, m=24, n=14):
    """体に沿う上着。すその高さとふくらみを変えて使い回す"""
    zs = np.linspace(hem, 1.045, n)
    k = [.35, .55, .69, .775, .86, .945, 1.000, 1.030, 1.045]
    rx = spline(k, A([.150 * flare, .132 * flare, .108, .083, .088, .101, .092, .062, .046]), zs) * w
    ry = spline(k, A([.125 * flare, .108 * flare, .086, .066, .068, .074, .068, .052, .043]), zs) * w
    return part(rings_z(zs, rx, ry, ry * .98, m, cy=.006, p=2.25), "body" if hem > .5 else "skirt", col, sub=0)


def sleeve(s, col, x1=.215, r0=.052, r1=.050, cuff=None):
    x = np.linspace(.070, x1, 6)
    r = np.linspace(r0, r1, 6) * A([.72, 1, 1.06, 1.04, 1.02, 1.0])
    P = [part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], x, r, r * 1.02, 14), f"arm{s}", col)]
    if cuff is not None:
        P.append(part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], [x1 - .012, x1 - .010, x1 + .010, x1 + .012], A([.9, 1.13, 1.13, .9]) * r1, A([.9, 1.13, 1.13, .9]) * r1, 14), f"arm{s}", cuff, .8))
    return P


def arm(s, col, x0=.19, x1=.425, r=(.036, .031, .028)):
    x = np.linspace(x0, x1, 7)
    rr = np.interp(x, [.19, .30, .43], r)
    return part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], x, rr, rr, 10), f"arm{s}", col, .8)


def bracer(s, col, rim, x0=.310, x1=.425):
    o = lambda x, r, c, l=.9: part(axis_loft([0, .010, 1.000], [s, 0, 0], [0, 1, 0], x, r, r, 12), f"arm{s}", c, l)
    return [o([x0, x0 + .003, x1 - .003, x1], A([.034, .043, .036, .030]), col),
            o([x0 - .008, x0 - .006, x0 + .012, x0 + .014], A([.038, .048, .048, .038]), rim, .7), o([x1 - .012, x1 - .010, x1 + .004, x1 + .006], A([.030, .041, .041, .030]), rim, .7)]


def leg(s, col, top=.735, bot=.20, r=(.060, .047, .036)):
    z = np.linspace(bot, top, 10)
    rr = np.interp(z, [.18, .40, .70], r[::-1])
    y = np.interp(z, [.1, .4, .7], [.012, .002, .002])
    return part(axis_loft([.060 * s, 0, 0], [0, 0, 1], [1, 0, 0], z, rr, rr * 1.06, 12, off=np.c_[0 * z, y, 0 * z]), f"leg{s}", col)


def boot(s, col, fold, sole, high=.300):
    """すねまでの長靴。つま先を大きく丸くする"""
    x = .063 * s
    z = np.linspace(.055, high, 6)
    r = np.interp(z, [.055, .14, .30], [.040, .038, .049])
    P = [part(axis_loft([x, .012, 0], [0, 0, 1], [1, 0, 0], z, r, r * 1.05, 14), f"leg{s}", col),
         part(axis_loft([x, .012, 0], [0, 0, 1], [1, 0, 0], [high - .058, high - .052, high - .015, high + .012, high + .006], A([.047, .058, .062, .061, .044]), A([.049, .061, .065, .064, .046]), 14), f"leg{s}", fold)]
    y = np.linspace(.062, -.150, 9)
    w = np.interp(y[::-1], [-.150, -.142, -.115, -.070, -.01, .045, .062], [.010, .034, .054, .056, .044, .040, .014])[::-1]
    h = np.interp(y[::-1], [-.150, -.142, -.115, -.070, -.01, .045, .062], [.012, .034, .052, .062, .078, .074, .030])[::-1]
    th = np.linspace(0, 2 * np.pi, 14, endpoint=False)
    cx = x + s * .010 * sm(0, -.12, y)
    g = np.stack([np.c_[cx[i] + w[i] * np.cos(th), np.full(14, y[i]), np.maximum(.034 + np.where(np.sin(th) > 0, h[i] - .020, .030) * np.sin(th), .012)] for i in range(9)])
    P.append(part(g, f"foot{s}", col))
    g2 = np.stack([np.c_[cx[i] + (w[i] + .005) * np.cos(th), np.full(14, y[i] * 1.03), .012 + .012 * np.sin(th)] for i in range(9)])
    P.append(part(g2, f"foot{s}", sole, .7))
    return P


def ring(z, rx, ry, h, t, tag, col, m=24, cy=.006, line=.9, tilt=0):
    """体に巻く帯・えり"""
    k = np.linspace(0, 2 * np.pi, 9)
    e = lambda v: np.sign(v) * np.abs(v) ** .6
    th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    g = np.stack([np.c_[(rx + t * e(np.cos(a))) * np.sin(th), cy + (ry + t * e(np.cos(a))) * np.cos(th), z + h * e(np.sin(a)) + tilt * np.cos(th)] for a in k])
    return part(g, tag, col, line, cap=False)


def lappet(p0, p1, out, w, col, tip, tag, thick=.010, line=.9):
    """鎧の下がり（フリンジ）1枚。先が三角で、先だけ色を変える"""
    p0, p1, out = A(p0), A(p1), A(out)
    q = path([p0, (p0 + p1) / 2 + out * .012, p1], 7)
    t = np.linspace(0, 1, 7)
    g = sweep(q, out, w * np.interp(t, [0, .1, .72, 1], [.8, .94, 1, .05]), thick * np.interp(t, [0, .8, 1], [1, 1, .4]), 6)
    L = np.linalg.norm(p1 - p0)
    return part(g, tag, lambda P: np.where((np.linalg.norm(P - p1, axis=1) < L * .42)[:, None], tip, col), line)


# ---------------------------------------------------------------- 主人公の装備
def hero_gear():
    P = []
    # 胸当て: 紺の革に金の縁。中央に六つ玉の輪（6体の輪を表すこの作品の印）
    z = A([.842, .846, .90, .95, .985, 1.000, 1.002])
    rx, ry = A([.086, .099, .110, .116, .112, .100, .085]), A([.066, .080, .088, .090, .084, .076, .062])
    P.append(part(rings_z(z, rx, ry, ry * .95, 24, cy=.006, p=2.3), "chest", NAVY))
    P.append(ring(.846, .094, .075, .010, .009, "chest", GOLD, line=.7))
    P.append(ring(1.000, .094, .070, .009, .010, "chest", GOLD, line=.7))
    c, R = A([0, -.092, .925]), .029
    a = np.linspace(0, 2 * np.pi, 19)
    P.append(part(sweep(c + np.c_[R * np.cos(a), 0 * a, R * np.sin(a)], [0, -1, 0], .0065, .0065, 6), "chest", GOLD, .6, cap=False))
    for i in range(6):
        b = np.radians(90 + 60 * i)
        P.append(ball(c + [R * np.cos(b), -.003, R * np.sin(b)], .0095, "chest", CREAM, .5, 4, 8))
    # 肩: 金の丸い肩当てから、葉の形の下がりが二段に並ぶ
    for s in (1, -1):
        o = A([.112 * s, .010, 1.004])
        for row, (n, r0, r1, w) in enumerate(((6, .030, .092, .021), (5, .020, .066, .021))):
            for i in range(n):
                f = np.radians(np.linspace(-82, 82, n)[i])
                d = A([s * .62 * np.cos(f), np.sin(f), 0])
                d = d / np.linalg.norm(d)
                up = A([0, 0, 1])
                p0, p1 = o + d * r0 + up * (.040 + .010 * row), o + d * (r1 + .012) * [1.15, .92, 1] + up * (-.014 + .026 * row)
                P.append(lappet(p0, p1, nrm(d * .45 + up * .9), w, NAVY if row == 0 else CREAM, GOLD, f"pad{s}", .009, .8))
        k = np.linspace(0, .5 * np.pi, 5)
        P.append(part(axis_loft(o + [0, 0, .036], [s * .22, 0, 1], [1, 0, 0], .030 * np.sin(k), .043 * np.cos(k) + .001, .046 * np.cos(k) + .001, 14), f"pad{s}", GOLD, .9))
    # 腰: 帯と下がり。前は長い前掛け、横と後ろは短い
    P.append(ring(.775, .088, .070, .021, .012, "belt", BROWN))
    k = np.linspace(0, 2 * np.pi, 17)
    P.append(part(sweep(A([0, -.080, .775]) + np.c_[.024 * np.cos(k), 0 * k, .024 * np.sin(k)], [0, -1, 0], .008, .009, 6), "belt", GOLD, .7, cap=False))
    for i in range(11):
        az = np.radians(180 + (i + .5) * 360 / 12) if i != 11 else 0
        if abs(np.degrees(az) % 360 - 0) < 1:
            continue
        d = A([np.sin(az), -np.cos(az), 0])
        r = lambda q: d * A([.094 + q * .058, .074 + q * .056, 0])
        P.append(lappet(r(0) + A([0, .006, .758]), r(1) + A([0, .006, .628]), d, .026, NAVY, GOLD, "skirt", .008, .8))
    q = path([(0, -.090, .762), (0, -.116, .66), (0, -.124, .520)], 7)
    P.append(part(sweep(q, [0, -1, .1], A([.034, .036, .038, .040, .041, .041, .004]), .009, 8), "skirt", lambda V: np.where((V[:, 2] < .572)[:, None], GOLD, CREAM), .9))
    # えり
    P.append(ring(1.050, .050, .046, .020, .014, "chest", CREAM, 18))
    # 背中の小さな翼: 三枚の風切り羽。生成りから青緑へ
    for s in (1, -1):
        b = A([.036 * s, .092, .985])
        for i, (dx, dy, dz, w) in enumerate(((.235, .085, .185, .040), (.255, .080, .055, .040), (.200, .070, -.070, .036))):
            e = b + A([dx * s, dy, dz])
            m_ = b + A([dx * s * .48, dy * .9 + .01, dz * .5 + .050])
            q = path([b, m_, e], 13)
            t = np.linspace(0, 1, 13)
            g = sweep(q, [s * .12, .9, .25 - i * .05], w * spline([0, .25, .68, .90, 1], [.42, .86, 1.08, .70, .04], t), .009 * np.interp(t, [0, 1], [1.3, .7]), 8)
            g = g + A([0, .010 * (2 - i), 0])
            P.append(part(g, f"wing{s}", lambda V, b=b, L=np.linalg.norm(e - b): np.where((np.linalg.norm(V - b, axis=1) > L * .70)[:, None], TEAL, CREAM), .95))
        P.append(ball(b + [.004 * s, .012, .0], (.026, .018, .030), f"wing{s}", GOLD, .7, 5, 10))
    # 頭の後ろ上に浮く、かたむいた輪。六つの玉がめぐる
    c, R = A([0, .060, 1.640]), .105
    ux, uy = A([1, 0, .10]), nrm(A([0, 1, -.42]))
    a = np.linspace(0, 2 * np.pi, 33)
    P.append(part(sweep(c + R * (np.cos(a)[:, None] * ux + np.sin(a)[:, None] * uy), nrm(np.cross(ux, uy)), .0085, .0085, 6), "halo", GOLD, .8, cap=False))
    for i in range(6):
        b = np.radians(30 + 60 * i)
        P.append(ball(c + R * (np.cos(b) * ux + np.sin(b) * uy), .0185, "halo", RED if i % 2 == 0 else CREAM, .7, 5, 10))
    return P


def make_parts(c):
    kind = c["outfit"]
    P = hair(c["hair"], c["hair_col"])
    m1, m2, m3 = c["cols"]                              # 主な布・差し色・ズボン
    if kind == "hero":
        P += [torso(bands((.628, CREAM), (2, m1)), .600), *[g for g in hero_gear() if not c.get("plain") or g["tag"].rstrip("-1") not in ("wing", "halo", "pad")]]
        for s in (1, -1):
            P += [*sleeve(s, m1, .222, .050, .052, CREAM), arm(s, c["skin"]), *bracer(s, BROWN, GOLD), leg(s, m3), *boot(s, BROWN, BROWN_L, hexc("4a2c22"))]
    elif kind == "apron":                                # 宿の女将: 長い服と前掛け
        P += [torso(bands((.215, m2), (2, m1)), .175, .97, 1.12, n=18), ring(.775, .085, .068, .018, .012, "belt", m2)]
        q = path([(0, -.084, .770), (0, -.120, .60), (0, -.146, .280)], 9)
        P.append(part(sweep(q, [0, -1, .1], A([.060, .070, .078, .084, .090, .094, .096, .092, .060]), .008, 10), "skirt", CREAM))
        q = path([(0, -.084, .775), (0, -.088, .88), (0, -.078, .960)], 5)
        P.append(part(sweep(q, [0, -1, 0], A([.055, .056, .052, .050, .044]), .008, 8), "chest", CREAM))
        P.append(ring(1.046, .050, .046, .018, .013, "chest", m2, 18))
        for s in (1, -1):
            P += [*sleeve(s, m1, .300, .054, .046, m2), arm(s, c["skin"], .28), *boot(s, BROWN, BROWN, hexc("4a2c22"), .20)]
    elif kind == "merchant":                             # 店主: 胴着・腰巻き・つばのない高い帽子
        P += [torso(bands((.655, m2), (2, m1)), .625, 1.24, 1.05), ring(.785, .134, .108, .024, .014, "belt", BROWN)]
        z = A([.655, .660, .80, .92, 1.000, 1.012])
        vx, vy = A([.128, .146, .124, .134, .118, .10]), A([.10, .118, .100, .104, .090, .074])
        g = rings_z(z, vx, vy, vy, 24, cy=.006, p=2.25)[:, 3:22]
        g2 = np.concatenate([g, (g[:, ::-1] - [0, .006, 0]) * [.95, .92, 1] + [0, .0, 0]], 1)
        P.append(part(g2, "body", c["vest"], cap=False))
        for s in (1, -1):
            P += [*sleeve(s, m1, .330, .058, .050, m2), arm(s, c["skin"], .30), leg(s, m3, r=(.070, .056, .042)), *boot(s, BROWN, BROWN, hexc("4a2c22"), .22)]
        if c.get("hat", True):
            k = A([.0, .012, .05, .10, .14, .158])
            P.append(part(axis_loft([0, .0, 1.372], [.10, .10, 1], [1, 0, 0], k, A([.122, .134, .128, .122, .104, .040]), A([.120, .130, .124, .118, .100, .040]), 20), "head", m2))
            P.append(part(axis_loft([0, .0, 1.362], [.10, .10, 1], [1, 0, 0], [0, .006, .034, .040], A([.128, .142, .142, .130]), A([.124, .138, .138, .126]), 22), "head", c["vest"], .9))
        if c.get("mustache"):
            for s in (1, -1):                                # 口ひげ
                q = path([(.004 * s, -.134, 1.160), (.034 * s, -.140, 1.156), (.066 * s, -.118, 1.172)], 6)
                P.append(part(sweep(q, [0, -1, .2], A([.008, .015, .016, .014, .009, .001]), A([.008, .012, .012, .010, .007, .001]), 8), "head", c["hair_col"], .8))
    elif kind == "elder":                                # 長老: 引きずる長衣と長いひげ、肩の布
        P += [torso(bands((.120, m2), (2, m1)), .070, 1.0, 1.16, n=18), ring(.790, .086, .069, .014, .011, "belt", m2)]
        z = A([.900, .906, .96, 1.010, 1.050, 1.056])
        P.append(part(rings_z(z, A([.128, .142, .134, .108, .062, .05]), A([.092, .106, .100, .082, .056, .045]), A([.092, .106, .100, .082, .056, .045]), 24, cy=.006), "chest", m2))
        q = path([(0, -.095, 1.128), (0, -.138, 1.04), (0, -.118, .900)], 9)
        P.append(part(sweep(q, [0, -1, .1], A([.052, .066, .066, .060, .052, .042, .030, .017, .002]), A([.02, .03, .032, .03, .026, .022, .016, .010, .002]), 10), "head", c["hair_col"]))
        for s in (1, -1):
            P += [*sleeve(s, m1, .380, .054, .066, m2), arm(s, c["skin"], .35), *boot(s, BROWN, BROWN, hexc("4a2c22"), .18)]
            q = path([(.002 * s, -.134, 1.158), (.036 * s, -.146, 1.140), (.060 * s, -.128, 1.080)], 6)
            P.append(part(sweep(q, [0, -1, .1], A([.010, .017, .017, .014, .009, .001]), A([.010, .013, .013, .011, .008, .001]), 8), "head", c["hair_col"], .8))
            q = path([(.024 * s, -.140, 1.262), (.060 * s, -.142, 1.268), (.098 * s, -.112, 1.236)], 6)
            P.append(part(sweep(q, [0, -1, .1], A([.008, .013, .014, .012, .008, .001]), A([.008, .010, .010, .010, .007, .001]), 8), "head", c["hair_col"], .8))
    elif kind == "child":
        P += [torso(bands((.640, m2), (2, m1)), .610, .98, 1.12), ring(.770, .088, .070, .014, .010, "belt", m2), ring(1.046, .054, .050, .022, .016, "chest", m2, 18)]
        for s in (1, -1):
            P += [*sleeve(s, m1, .200, .054, .054, m2), arm(s, c["skin"]), leg(s, c["skin"], .56, .18, (.050, .043, .034)), leg(s, m3, .700, .440, (.052, .060, .058)), *boot(s, BROWN, m2, hexc("4a2c22"), .19)]
            P.append(ball(sph(94 * s, 40, 1.17), .026, "head", c["vest"], .8))
    return P


SKIN, SKIN_L = hexc("ffd2ab"), hexc("ffdcbb")
_f = dict(iris=(122, 70, 34), brow=(74, 42, 30), skin_line=(196, 104, 78), skin_edge=(150, 80, 64))
CAST = {
    "hero": dict(outfit="hero", hair="hero", hair_col=hexc("9a5b34"), skin=SKIN, cols=(RED, CREAM, hexc("4a5a9c")), face=dict(_f), anim=True),
    "hero_tpose": dict(outfit="hero", hair="hero", hair_col=hexc("9a5b34"), skin=SKIN, cols=(RED, CREAM, hexc("4a5a9c")), face=dict(_f), plain=True),
    "inn": dict(outfit="apron", hair="inn", hair_col=hexc("d9803a"), skin=SKIN_L, cols=(hexc("3f9a8c"), CREAM, NAVY), scale=.99,
                face=dict(_f, iris=(52, 128, 104), brow=(150, 78, 34), brow_w=.050, tilt=.02, brow_z=.37, soft=1, lash=True, blush=True)),
    "merchant": dict(outfit="merchant", hair="merchant", hair_col=hexc("4d4152"), skin=hexc("eeb387"), cols=(hexc("f1dcae"), hexc("c8493f"), hexc("5d5a7e")), vest=hexc("5b9a4a"), scale=.98, mustache=True,
                     face=dict(_f, iris=(70, 84, 120), brow=(58, 46, 62), brow_w=.090, tilt=.04, eye_h=.215)),
    "elder": dict(outfit="elder", hair="elder", hair_col=hexc("e9e6ee"), skin=hexc("f3c39a"), cols=(hexc("6c5aa8"), hexc("f0c65a"), NAVY), scale=.92,
                  face=dict(_f, iris=(92, 92, 130), brow=(214, 210, 222), brow_w=.02, tilt=0, eye_h=.190, soft=1, wrinkle=True)),
    "child": dict(outfit="child", hair="child", hair_col=hexc("3f4a78"), skin=SKIN_L, cols=(hexc("f3c23c"), hexc("e4675a"), hexc("4d86c4")), vest=hexc("e4675a"), scale=.74,
                  face=dict(_f, iris=(60, 104, 170), brow=(48, 54, 92), brow_w=.055, tilt=.03, brow_z=.38, soft=1, lash=True, blush=True)),
    # 町の人: 同じ土台の色ちがい・髪ちがい
    "guard": dict(outfit="merchant", hair="merchant", hair_col=hexc("6b4a34"), skin=SKIN, cols=(hexc("d8dcea"), hexc("e2a63a"), NAVY), vest=hexc("3f6fb0"), scale=1.0,
                  face=dict(_f, iris=(80, 110, 70), brow=(82, 54, 36), brow_w=.085)),
    "farmer": dict(outfit="apron", hair="inn", hair_col=hexc("7a4a3c"), skin=hexc("f3bf92"), cols=(hexc("c9574c"), hexc("ffe3a0"), NAVY), scale=.97,
                   face=dict(_f, iris=(110, 70, 50), brow=(96, 56, 44), brow_w=.055, tilt=0, brow_z=.39, soft=1, blush=True)),
}
