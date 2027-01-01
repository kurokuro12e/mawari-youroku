"""巨影 イワトザシ(iwato): 島の岩戸をとじたまま ねむり、山になった巨人。骨組み(bones.py)に合わせて肉をつける。前 -Y、上 +Z
割れた玄武岩の、平らな面と するどい角だけで組む。岩は1つずつ1本の骨につき、動いても曲がらない。仲間にはならない"""
import bmesh
import bpy  # noqa: F401
import numpy as np
from mathutils import Vector

from chara_parts import hexc
from geo import A, nrm, sm
from tsui_build import J
from youkai_kit import gem, orb, out, tube

C = dict(ROCK=hexc("3f4f7a"), DEEP=hexc("0c1029"), LITE=hexc("8397c6"), EDGE=hexc("cfdcf2"), MOSS=hexc("3f7d3a"), MOSS2=hexc("7fb84a"),
         RED=hexc("7c1a18"), FIRE=hexc("ff5a14"), LIT=hexc("ffd45a"), KIN=hexc("f5b432"), KIN2=hexc("8a4d0c"), SOOT=hexc("0b0c18"))


def solid(pts):
    """点をつつむ、いちばん小さな多面体"""
    b = bmesh.new()
    for p in pts:
        b.verts.new(Vector([float(x) for x in p]))
    r = bmesh.ops.convex_hull(b, input=list(b.verts))
    bmesh.ops.delete(b, geom=[g for g in {*r["geom_interior"], *r["geom_unused"]} if isinstance(g, bmesh.types.BMVert) and g.is_valid], context="VERTS")
    return b


def split(b, c, d):
    """平らに割る。c=通る所 d=捨てる側"""
    bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], plane_co=Vector([float(x) for x in c]), plane_no=Vector([float(x) for x in d]), clear_outer=True, dist=1e-5)
    e = [x for x in b.edges if x.is_boundary]
    if e:
        bmesh.ops.holes_fill(b, edges=e, sides=0)


def finish(b, bevel, look, line=1.7):
    """角を面取りして、面ごとの色をつける。大きな面は まっ平ら、ふちだけが光る"""
    bmesh.ops.remove_doubles(b, verts=list(b.verts), dist=bevel * .9)
    bmesh.ops.dissolve_limit(b, angle_limit=.035, verts=list(b.verts), edges=list(b.edges))
    bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    tag = b.faces.layers.int.new("rock")
    for i, f in enumerate(b.faces):
        f[tag] = i + 1
    base = {f[tag]: (A(f.normal), A(f.calc_center_median())) for f in b.faces}
    r = bmesh.ops.bevel(b, geom=list(b.edges), offset=bevel, offset_type="OFFSET", segments=2, profile=.5, affect="EDGES", clamp_overlap=True, material=-1)
    edge = {f for f in r["faces"]}
    bmesh.ops.triangulate(b, faces=list(b.faces))
    b.verts.index_update()
    b.normal_update()
    P = A([v.co[:] for v in b.verts])
    N, K, own = np.zeros((len(P), 3)), np.zeros(len(P)), np.zeros(len(P), int)
    T = []
    for f in b.faces:
        a = f.calc_area()
        n = A(f.normal)
        t = [v.index for v in f.verts]
        T.append(t)
        for i in t:
            N[i] += n * a                                            # 大きな面の向きが勝つ → 面は まっ平ら
            if a > K[i]:
                K[i], own[i] = a, f[tag]
    N = nrm(N)
    T = np.array(T)
    flat = np.array([base.get(o, (N[i], P[i]))[0] for i, o in enumerate(own)])
    worn = sm(.985, .90, (N * flat).sum(1))                          # 面から外れた向き = 角
    b.free()
    return P, T, look(P, N, worn), line, N


def look(lo, hi, seed=0, moss=None, k=1.):
    """岩の色。下ほど暗く、上を向くほど明るく、面ごとに少しずつちがい、角はすり減って白い"""
    def f(P, N, worn):
        C0 = np.tile(C["ROCK"] * k, (len(P), 1))
        t = np.sin(N @ A([12.9, 78.2, 37.7]) * 9 + seed) * .5 + .5
        C0 *= (.86 + .26 * t)[:, None]
        u = (sm(lo, hi, P[:, 2]) * .30 + sm(.1, .9, N[:, 2]) * .30)[:, None]
        C0 = C0 * (1 - u) + C["LITE"] * u
        d = (.62 * sm(lo + (hi - lo) * .42, lo, P[:, 2]) + .35 * sm(-.2, -.9, N[:, 2]))[:, None]
        C0 = C0 * (1 - d) + C["DEEP"] * d
        if moss is not None:
            m = (sm(.45, .75, N[:, 2]) * sm(moss, moss + .25, P[:, 2]))[:, None]
            C0 = C0 * (1 - m) + (C["MOSS"] * .9 * (1 - t[:, None]) + C["MOSS2"] * t[:, None]) * m
        w = (worn * (.62 * sm(-.55, .35, N[:, 2]) + .10))[:, None]
        return np.clip(C0 * (1 - w) + C["EDGE"] * w, 0, 1)
    return f


def crag(c, r, seed, lo=None, hi=None, n=7, cut=.78, bevel=.030, chips=5, s=1, flat=(), moss=None, k=1., squash=.55):
    """割れ岩: 角ばった かたまりを、大きな平らな面で割り、角を少し欠く。s=-1 で左右を逆に"""
    q = np.random.default_rng(seed)
    b = solid([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)])
    for d in flat:
        d, e = (A(d[:3], float), d[3]) if len(d) > 3 else (A(d, float), cut)
        split(b, nrm(d) * e, nrm(d))
    for _ in range(n):
        d = nrm(q.normal(size=3) * [1, 1, squash + .45])
        split(b, d * cut * q.uniform(.98, 1.22), d)
    for _ in range(chips):                                           # 欠けた角
        v = list(b.verts)[q.integers(len(b.verts))]
        d = nrm(A(v.co[:]) + q.normal(size=3) * .25)
        split(b, A(v.co[:]) - d * q.uniform(.07, .17), d)
    for v in b.verts:
        v.co = Vector((v.co.x * r[0] * s + c[0], v.co.y * r[1] + c[1], v.co.z * r[2] + c[2]))
    return finish(b, bevel, look(c[2] - r[2] if lo is None else lo, c[2] + r[2] if hi is None else hi, seed, moss, k))


def plate(poly, y0, y1, s=1, bevel=.026, lean=0., slim=.82, lk=None, arc=0., line=1.7):
    """図面どおりに切り出した石板。poly=正面から見た形 [x,z]、y0=前 y1=奥。前の面は slim 倍に すぼめる。arc=顔の丸みに沿って奥へ"""
    o = A(poly).mean(0)
    pts = []
    for x, z in poly:
        for y, k in ((y0, slim), (y0 + (y1 - y0) * .35, 1.), (y1, 1.)):
            X, Z = o[0] + (x - o[0]) * k, o[1] + (z - o[1]) * k
            pts.append((X * s, y + lean * (Z - o[1]) + arc * X * X, Z))
    z = A(poly)[:, 1]
    return finish(solid(pts), bevel, lk or look(z.min() - .1, z.max() + .05, x), line)


def ember(c, r, k=1.):
    """岩の すきまの奥の、地の火"""
    P, T = orb((0, 0, 0), (1, 1, 1), 14, 24)
    P = np.sign(P) * np.abs(P) ** .5 * A(r, float) + A(c, float)
    g = gem((P, T), C["FIRE"], 0, 0)
    u = np.exp(-((P[:, 0] - c[0]) / (r[0] * .75)) ** 2 - ((P[:, 2] - c[2]) / (r[2] * .75)) ** 2)[:, None] * k
    return (g[0], g[1], C["FIRE"] * (1 - u) + C["LIT"] * u, 0, *g[4:])


def iwato():
    K = "iwato"
    body = []
    # 背: 頭のうしろに、かさなる山なみ。まん中がいちばん高く、外へいくほど低い
    body += [crag((0, .60, 2.00), (1.20, .74, 1.30), 3, n=8, moss=2.3, bevel=.045, flat=((0, -1, .25, .8), (.8, 0, .6, .84), (-.8, 0, .6, .88))),
             crag((.10, .74, 2.86), (.70, .52, 1.16), 14, n=5, moss=3.2, bevel=.042, flat=((.72, -.1, .7, .50), (-.80, 0, .6, .56), (0, -1, .35, .66)))]
    for s in (1, -1):
        body.append(crag((.72 * s, .50, 2.66 + .05 * s), (.56, .48, .86), 8 + s, n=4, s=s, moss=2.9, bevel=.036, flat=((.60, -.1, .8, .52), (-.85, 0, .5, .66), (0, -1, .4, .7))))
    # 胴: 胸の2枚の大板と、腹の岩
    body += [crag((0, .10, 1.00), (.86, .62, .74), 21, n=6, bevel=.04, k=.8)]
    for s in (1, -1):
        body.append(crag((.46 * s, -.20, 1.34), (.44, .46, .50), 25 + s, n=5, bevel=.034, s=s, flat=((0, -1, 0, .78), (.5, -.8, 0, .86), (0, -.6, -.8, .8))))
        body.append(crag((.36 * s, -.20, .74), (.33, .42, .28), 29 + s, n=5, bevel=.028, s=s, k=.8, flat=((0, -1, 0, .8),)))
    for n_, s in (("armL", 1), ("armR", -1)):
        q = J(K, n_)
        # 肩: 頭より高く つき出た、くさび形の大岩が2つ
        body.append(crag(q[0] + [.06 * s, .06, .22], (.68, .66, .78), 41, n=6, s=s, moss=2.75, bevel=.042, flat=((.5, -.5, .75, .74), (0, -1, 0, .82), (-.75, 0, .6, .84))))
        body.append(crag(q[0] + [.36 * s, .10, .66], (.40, .46, .62), 44, n=6, s=s, moss=2.95, bevel=.034, flat=((.85, 0, .5, .55), (-.6, 0, .8, .62))))
        body.append(crag((q[0] + q[1]) / 2 + [.02 * s, .02, -.16], (.40, .42, .48), 47, n=5, s=s, bevel=.030, k=.78))
        # ひじ先: 下へいくほど太い、岩の柱。外がわに たての板
        m = q[1] * .42 + q[2] * .58
        body.append(crag(m + [.02 * s, .02, .02], (.55, .56, .66), 51, n=6, s=s, bevel=.040, flat=((0, -.7, .7, .80), (.7, -.7, 0, .86), (-.7, -.7, 0, .9))))
        body.append(crag(m + [.30 * s, -.22, .10], (.30, .40, .56), 55, n=5, s=s, bevel=.032, flat=((.7, -.7, 0, .74), (0, 0, 1, .86))))
        # こぶし: 手の甲と、3つの大きな指の節、おや指
        h = q[3]
        body.append(crag(h + [0, .16, .20], (.58, .46, .42), 61, n=4, s=s, bevel=.036, flat=((0, -.7, .8, .80), (0, 1, .5, .9))))
        for i, (dx, l, w) in enumerate(((-.42, .30, .185), (0, .40, .195), (.42, .30, .185))):
            body.append(crag(h + [dx * s, -l, .07], (w, .31, .34), 65 + i, n=3, s=s, chips=3, bevel=.026, flat=((0, -.8, .6, .84), (0, -.8, -.6, .92))))
        body.append(crag(h + [-.58 * s, -.16, .12], (.15, .30, .17), 71, n=3, s=s, chips=3, bevel=.024, k=.9))
    for n_, s in (("legL", 1), ("legR", -1)):
        q = J(K, n_)
        body.append(crag(q[2] + [-.06 * s, .02, .14], (.62, .52, .50), 81, n=5, s=s, bevel=.036, k=.8, flat=((0, -.8, .6, .8),)))

    # ---- 頭: かぶとのような 一枚岩。深い くぼみの奥で、細い目が燃える
    H = []
    soot = lambda P, N, w: np.tile(C["SOOT"], (len(P), 1))
    H.append(crag((0, -.42, 2.16), (.80, .62, .74), 91, n=4, bevel=.040, moss=None, flat=((0, -.6, .8, .74), (.8, 0, .7, .84), (-.8, 0, .7, .84), (.8, -.7, 0, .96), (-.8, -.7, 0, .96))))
    H.append(plate([(-.74, 1.84), (.74, 1.84), (.78, 2.24), (-.78, 2.24)], -1.07, -.5, bevel=.02, lk=soot, slim=1., arc=.18))      # 目のくぼみ
    for s in (1, -1):
        # まゆ: 外へ はね上がる くさび
        H.append(plate([(.03, 2.06), (.10, 2.30), (.52, 2.52), (1.02, 2.72), (.94, 2.38), (.74, 2.24)], -1.34, -.62, s, bevel=.030, arc=.16, slim=.90))
        # ほお: 目の下から あごへ落ちる よろい板
        H.append(plate([(.30, 1.92), (.84, 2.08), (.92, 1.74), (.80, 1.36), (.60, 1.48), (.56, 1.76)], -1.20, -.45, s, bevel=.028, arc=.16, slim=.88))
        # こめかみから うしろへのびる 角のような岩
        H.append(crag((.80 * s, -.34, 2.34), (.20, .46, .46), 95, n=4, s=s, bevel=.026, flat=((.9, 0, .5, .6),)))
    H.append(plate([(-.13, 2.14), (.13, 2.14), (.17, 1.90), (.30, 1.78), (-.30, 1.78), (-.17, 1.90)], -1.34, -.6, bevel=.024))              # 鼻すじ
    # 上の歯: かみ合う、石のきば
    def fang(x0, x1, z0, z1, tip, s=1, y=-1.20, lk=None):
        return plate([(x0, z0), (x1, z0), (x1 - tip * (x1 - x0), z1), (x0 + tip * (x1 - x0), z1)] if z1 < z0 else [(x0 + tip * (x1 - x0), z1), (x1 - tip * (x1 - x0), z1), (x1, z0), (x0, z0)], y, y + .34, s, bevel=.018, arc=.16, slim=.90, lk=lk)
    bone = lambda P, N, w: np.clip(A(hexc('aab6cc')) * (.62 + .30 * sm(-.5, .6, N[:, 2]))[:, None] * (1 - w[:, None] * .5) + C['EDGE'] * w[:, None] * .5, 0, 1)
    H.append(plate([(-.62, 1.86), (.62, 1.86), (.58, 1.68), (-.58, 1.68)], -1.22, -.5, bevel=.022, arc=.16))
    H.append(fang(-.15, .15, 1.72, 1.34, .30, lk=bone))
    for s in (1, -1):
        H.append(fang(.36, .64, 1.72, 1.34, .32, s, lk=bone))
    H += [ember((0, -.86, 1.55), (.50, .22, .17)), ember((0, -.70, 1.34), (.46, .22, .26), .6)]
    # ひたいの錠: 岩にはめこんだ、金の六角の板
    f = nrm(A([0, -1., .30]))
    o = A([0, -1.27, 2.47])
    u = A([1., 0, 0])
    v = np.cross(u, f)
    v = v if v[2] > 0 else -v

    def boss(r, d0, d1, col, hi, bev, slim=.86):
        b = solid([o + u * np.sin(a) * r * k + v * np.cos(a) * r * k * 1.08 + f * d for a in np.arange(6) * np.pi / 3 for d, k in ((d0, 1.), (d0 + (d1 - d0) * .5, 1.), (d1, slim))])
        return finish(b, bev, lambda P, N, w: np.clip(np.tile(col, (len(P), 1)) * (.80 + .35 * sm(-.3, .8, N[:, 2]))[:, None] * (1 - w[:, None] * .7) + hi * w[:, None] * .7, 0, 1))
    H += [boss(.40, -.34, .03, C["ROCK"] * .62, C["EDGE"], .024), boss(.315, -.02, .11, C["KIN2"], C["KIN"], .018), boss(.262, .05, .165, C["KIN"], hexc("fff0b8"), .018), boss(.150, .12, .190, C["RED"], C["KIN"], .010, .92)]
    pt = lambda x, z, d: o + u * x + v * z + f * d
    for c, k, d in ((C["FIRE"], 1., .186), (C["LIT"], .58, .204)):
        H += [gem(orb(pt(0, .040, d), (.056 * k, .022, .056 * k), 12, 20), c, 0, 0), gem(out(*tube([pt(0, .03, d), pt(0, -.095, d - .004)], [.022 * k, .046 * k], n=6, m=12, flat=.45, out=f, exact=True)), c, 0, 0)]
    # ---- 下あご: 石のとびら。下から せり上がる きばが、上とかみ合う
    G = [crag((0, -.46, 1.20), (.66, .50, .26), 101, n=4, bevel=.030, k=.85),
         plate([(-.66, 1.34), (.66, 1.34), (.56, 1.02), (.30, .88), (-.30, .88), (-.56, 1.02)], -1.24, -.5, bevel=.030, arc=.16, slim=.90), ember((0, -.84, 1.40), (.46, .20, .10))]
    for s in (1, -1):
        G.append(fang(.11, .41, 1.28, 1.66, .30, s, y=-1.18, lk=bone))
        G.append(plate([(.58, 1.42), (.90, 1.52), (.84, 1.14), (.56, .94)], -1.08, -.34, s, bevel=.028, arc=.14))
    # 目: 横に長い、するどい火
    eye, shut = [], []
    for s in (1, -1):
        L = A([(.16, 2.03), (.24, 1.985), (.44, 2.00), (.68, 2.155), (.70, 2.20), (.50, 2.155)])
        c = L.mean(0)
        for k, d, col in ((1.16, 0., hexc("a8240c")), (1., .018, C["FIRE"]), (.70, .036, C["LIT"]), (.40, .050, hexc("fffbe6"))):
            Q = c + (L - c) * [k, k]
            n = 6
            P = np.array([(x * s, -1.105 + .18 * x * x - d, z) for x, z in [c, *Q]])
            T = np.array([[0, 1 + i, 1 + (i + 1) % n] for i in range(n)])
            if (np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ A([0, -1, 0])) < 0:
                T = T[:, ::-1]
            eye.append((P, T, np.tile(col, (len(P), 1)), 0, np.tile(A([0, -1., 0]), (len(P), 1))))
        P = np.array([(x * s, -1.115 + .18 * x * x, z) for x, z in [(.18, 2.02), (.69, 2.17), (.69, 2.14), (.18, 1.99)]])
        T = np.array([[0, 1, 2], [0, 2, 3]])
        T = T if s > 0 else T[:, ::-1]
        if (np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ A([0, -1, 0])) < 0:
            T = T[:, ::-1]
        shut.append((P, T, np.tile(C["FIRE"] * .55, (4, 1)), 0, np.tile(A([0, -1., 0]), (4, 1))))
    o = A([0, -.40, 1.80])                                           # 頭を少し小さく: 肩の岩山が、両がわに見える
    fit = lambda G: [(o + (g[0] - o) * .93, *g[1:]) for g in G]
    H, G, eye, shut = fit(H), fit(G), fit(eye), fit(shut)
    return {K: body + H + G, f"{K}@eye": eye, f"{K}@shut": shut}
