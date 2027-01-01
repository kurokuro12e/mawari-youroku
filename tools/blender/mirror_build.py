"""鏡の湖と 青い花の わすれな野にすむ妖: わすれ物をとどける りす（ワスレリス→オモイダスケ）と、水かがみの しか（カガミジカ→ミカガミオウ）。オリジナル"""
import numpy as np

from chara_parts import INK, hexc, tri
from chochi_build import brush, glare, grade, limb, shell
from evo_build import bow_, claws, rod
from geo import A, nrm, path, sm
from land_build import box
from star_build import star3
from starters_build import bv
from wild_build import GOLD, along, lathe, spike
from yo_parts import WHITE, round_eyes, trace, turn
from youkai_kit import FINER, cheek, decal, gem, melt, orb, out, oval, paint, tube

SKY, SKY2, DEEP, CORAL, LEAF = hexc("5aa8ff"), hexc("a8dcff"), hexc("2f5fd0"), hexc("ff6f7c"), hexc("4cc07a")
YEL = hexc("ffd84a")


def petals(r, n=90):
    """五まいの まるい花びらの輪郭"""
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    k = r * (.46 + .54 * np.abs(np.cos(2.5 * t)) ** .62)
    return np.c_[k * np.sin(t), k * np.cos(t)]


def bloom(o, r, n=(0, -1, 0), col=SKY, rot=0., line=.8, tone=.16):
    """わすれな草の花: 青い五まいの花びら、白い輪、黄いろの しん"""
    n = nrm(A(n, float))
    s = nrm(np.cross(n, [0, 0, 1.])) if abs(n[2]) < .95 else A([1., 0, 0])
    u = np.cross(s, n)
    u = u if u[2] >= 0 else -u
    c, e = np.cos(rot), np.sin(rot)
    s, u = s * c + u * e, u * c - s * e
    o = A(o, float)
    Q = petals(r)
    G = [o + Q[:, :1] * q * s + Q[:, 1:] * q * u + n * d * r for q, d in ((.05, -.16), (.60, -.18), (.94, -.06), (1, .06), (.93, .20), (.62, .25), (.30, .14), (.04, .12))]
    res = [gem(out(*tri(G)), col, line, tone)]
    for k, d, cc, m in ((.34, .22, WHITE, 24), (.21, .31, YEL, 20)):
        t = np.linspace(0, 2 * np.pi, m, endpoint=False)
        G = [o + r * (k * q * (np.sin(t)[:, None] * s + np.cos(t)[:, None] * u) + n * (d * .5 + h)) for q, h in ((.05, 0), (1, 0), (.95, d * .38), (.55, d * .54), (.05, d * .58))]
        res.append(gem(out(*tri(G)), cc, 0, .10))
    return res


def on(b, p, lift=.0):
    """体の面の、p にいちばん近い点と むき"""
    q, n, _, _ = b.find_nearest(tuple(A(p, float)))
    q, n = A(q), A(n)
    n = n if (A(p) - q) @ n >= 0 else -n
    return q + n * lift, n


def garden(b, q, r, rad, spots, cols=(SKY, SKY2, hexc("7c8cff"))):
    """しっぽの道 q にそって、花を さかせる。spots=[(道のり, まわりの角度, 大きさ)]"""
    C = path([A(v, float) for v in q], 100)
    g = np.gradient(C, axis=0)
    res = []
    for i, (u, a, k) in enumerate(spots):
        j = int(u * 99)
        t = nrm(g[j])
        s = nrm(np.cross(t, [0, 1., 0]) + 1e-6)
        f = np.cross(s, t)
        f = f if f[1] < 0 else -f
        d = s * np.sin(a) + f * np.cos(a)
        o, n = on(b, C[j] + d * np.interp(u, np.linspace(0, 1, len(r)), r) * 1.6, .004)
        res += bloom(o, rad * k, nrm(n + d * .5), cols[i % len(cols)], i * 1.3)
    return res


def letter(c, w, h, k=1., seal=CORAL, col=hexc("fff8e8")):
    """花の封をした 手紙。前は -y"""
    c = A(c, float)
    res = box(c, (w, .020 * k, h), col, 1., .14)
    y = -.024 * k
    for s in (1, -1):
        res += rod([c + [s * w * .94, y, h * .90], c + [s * w * .45, y, h * .30], c + [s * w * .05, y, -h * .06]], [.0052 * k] * 3, hexc("c8a888"), 0, 8, 7)
        res += rod([c + [s * w * .92, y, -h * .88], c + [s * w * .36, y, -h * .10]], [.0040 * k] * 2, hexc("dcc4a4"), 0, 6, 7)
    return res + bloom(c + [0, y - .006, -h * .04], h * .42, (0, -1, 0), seal, .2, .8)


# ---- わすれ物を とどける、小さな りす
def wasureris():
    FUR, FUR2, CREAM, DARK = hexc("d9692e"), hexc("f08a3c"), hexc("fff0d4"), hexc("7a3426")
    FINER[0] = True
    # 体: まるい おしりと、もちっとした足
    S = [orb((0, .050, .270), (.195, .180, .215), 26, 38), orb((0, .010, .420), (.150, .140, .120), 18, 28)]
    for s in (1, -1):
        S += [orb((.130 * s, .030, .165), (.105, .140, .125), 18, 26), orb((.130 * s, -.105, .050), (.070, .120, .046), 14, 22)]
    P, T = melt(S, .0088, 7, 4800, 14)
    b = bv(P, T)
    main = paint(P, T, FUR, [(lambda p: np.where(p[:, 1] < .0, (p[:, 0] / .120) ** 2 + ((p[:, 2] - .290) / .165) ** 2 - 1, 1.), CREAM), (lambda p: p[:, 2] - .058 + .25 * (p[:, 1] + .12), DARK)], 1.15, .22)
    # 大きな頭: ほおぶくろが ぱんぱん
    h = A([0, -.045, .655])
    S = [orb(h, (.215, .190, .180), 28, 40), orb(h + [0, -.085, -.050], (.160, .120, .100), 20, 30), orb(h + [0, -.165, -.040], (.060, .050, .042), 14, 20), orb(h + [0, .03, .10], (.170, .150, .110), 20, 28)]
    for s in (1, -1):
        S += [orb(h + [.130 * s, -.075, -.070], (.105, .105, .095), 18, 26), tube([h + [.110 * s, .020, .110], h + [.155 * s, .025, .210], h + [.172 * s, .030, .290]], [.070, .058, .012], n=18, m=22, flat=.55)]
        S += limb([h + [.168 * s, .030, .240], h + [.190 * s, .035, .320], h + [.225 * s, .040, .375]], [.030, .022, .004], 14, 12)      # 耳の 先の毛
    P, T = melt(S, .0080, 7, 6400, 16)
    f = bv(P, T)
    main += paint(P, T, FUR, [(lambda p: h[2] + .262 - p[:, 2], DARK),
                              (lambda p: np.where((p[:, 1] < .020) & (p[:, 2] > h[2] + .120), np.abs(np.abs(p[:, 0]) - .118 - .30 * (p[:, 2] - h[2] - .12)) - .030 + .12 * (p[:, 2] - h[2] - .12), 1.), hexc("ffb09a")),
                              (lambda p: np.where(p[:, 1] < -.05, np.minimum((np.abs(p[:, 0]) - .100) ** 2 / .0100 + (p[:, 2] - h[2] + .078) ** 2 / .0068, (p[:, 0] / .075) ** 2 + ((p[:, 2] - h[2] + .030) / .075) ** 2) - 1, 1.), CREAM),
                              (lambda p: np.where((p[:, 1] < .10) & (p[:, 2] > h[2] + .03), np.abs(p[:, 0]) - .020 - .12 * (p[:, 2] - h[2] - .03), 1.), DARK)], 1.15, .20)
    main += [cheek(f, (.150 * s, h[2] - .060), oval(.034, .023), hexc("ff8f80")) for s in (1, -1)]
    main += [decal(f, (0, h[2] - .024), oval(.022, .015, 26), .010, hexc("5a2430"), rings=3)]
    main += [brush(f, (.017 * s, h[2] - .060), [(-.017 * s, .014), (-.010 * s, -.002), (.008 * s, -.007), (.030 * s, .008)], [.003, .0050, .0052, .003], .008, INK, 21) for s in (1, -1)]
    main += [decal(f, (x, h[2] - .076), A([(-.009, .010), (.009, .010), (.008, -.012), (-.008, -.012)]), .009, WHITE, rings=2) for x in (-.0095, .0095)]
    eye, shut = round_eyes(f, .088, h[2] + .040, .045, .055, hexc("3a78e8"), hexc("b8f0ff"), hexc("1a2048"))
    main += [brush(f, (.086 * s, h[2] + .112), [(-.022, .0), (0, .008), (.022, .001)], [.004, .009, .004], .005, DARK, 13) for s in (1, -1)]
    # しっぽ: わすれな草の 大きな花たば。S の字に まきあがる
    q = [(.02, .180, .160), (.09, .370, .220), (.150, .430, .480), (.150, .400, .760), (.190, .290, .985), (.310, .300, 1.070), (.385, .360, .985)]
    r = [.070, .125, .185, .205, .175, .115, .030]
    S = [tube(q, r, n=46, m=30, out=(0, 1, .2))]
    C = path([A(v, float) for v in q], 100)
    for i in range(20):                                                 # 毛の ふさ
        u = .16 + .74 * i / 19
        j = int(u * 99)
        t = nrm(C[min(99, j + 2)] - C[j - 2])
        a = i * 2.39996
        d = nrm(A([np.cos(a), np.sin(a), 0]) - t * (A([np.cos(a), np.sin(a), 0]) @ t))
        k = np.interp(u, np.linspace(0, 1, len(r)), r)
        o = C[j] + d * k * .80
        S += limb([o, o + d * k * .34 + t * k * .42, o + d * k * .44 + t * k * .95], [k * .40, k * .28, .006], 12, 12)
    P, T = melt(S, .0100, 5, 6400, 14)
    tb = bv(P, T)
    _, _, fa = along(q, r)
    main += [grade(g, lambda p: (SKY2, .55 * sm(.60, .95, fa(p)[0]))) for g in paint(P, T, SKY, [(lambda p: fa(p)[0] - .20 - .025 * np.sin(np.arctan2(p[:, 0] - .1, p[:, 1] - .38) * 6), FUR), (lambda p: np.abs(fa(p)[0] - .30 - .020 * np.sin(p[:, 0] * 40)) - .045, DEEP)], 1.2, .24)]
    main += garden(tb, q, r, .066, [(.40, .5, .95), (.47, -.9, 1.15), (.53, .2, 1.1), (.58, 1.3, .9), (.62, -.5, 1.0), (.68, .7, 1.25), (.71, -1.5, .9), (.76, -.3, 1.05), (.81, 1.2, 1.0), (.50, 3.0, 1.1), (.64, 2.5, 1.1), (.66, -2.4, 1.0), (.78, 2.9, 1.0), (.42, -2.2, .9), (.88, .2, .8)])
    # うで と 手紙
    for s in (1, -1):
        P, T = melt([tube([(.125 * s, -.030, .430), (.200 * s, -.110, .345), (.140 * s, -.205, .310)], [.050, .046, .042], n=18, m=20), orb((.128 * s, -.222, .308), (.042, .036, .044), 14, 20)] + [x for dz in (.024, 0, -.024) for x in limb([(.126 * s, -.235, .308 + dz), (.108 * s, -.262, .308 + dz), (.082 * s, -.262, .308 + dz)], [.018, .018, .013], 10, 10)], .0062, 5, 1300, 12)
        main += paint(P, T, FUR, [(lambda p: p[:, 1] + .190, DARK)], 1.05, .2)
    main += turn(letter((0, -.238, .300), .122, .080, 1.), A([0, -.238, .300]), 1, .10)
    # ななめがけの ひも と、わすれ物の かばん（ボタンの ふた）
    v = np.linspace(0, 2 * np.pi, 46)
    P, T = out(*tube([(.168 * np.sin(a), .010 - .160 * np.cos(a), .395 + .115 * np.sin(a)) for a in v], [.013, .013], n=60, m=10, flat=1.5, exact=True))
    main += [gem((P, T), hexc("3a58b8"), .8)]
    main += turn(box((-.212, .020, .250), (.050, .090, .075), hexc("3a66d8"), 1.05, .30) + box((-.222, .020, .288), (.052, .098, .040), hexc("2c4cae"), .9, .30) + [gem(orb((-.282, .020, .262), (.014, .026, .026), 12, 18), YEL, .8)], A([-.212, .020, .250]), 1, .15)
    # 耳もとの 花
    o, n = on(f, h + A([-.155, -.140, .165]), .010)
    main += bloom(o, .070, nrm(n + A([0, -.8, .1])), SKY, .3, .95) + rod([o + [-.03, .02, -.02], o + [-.085, .01, -.045], o + [-.120, .01, -.020]], [.010, .020, .003], LEAF, .8, 10, 10, flat=.5)
    fl = [x for p, k, c, t in (((-.330, -.06, .760), .038, SKY2, .2), ((-.395, .02, .530), .028, SKY, .6), ((.440, -.10, .700), .030, hexc("8c9cff"), .1), ((-.250, .05, 1.030), .026, SKY, .9)) for x in bloom(p, k, (.1, -1, .2), c, t, .7)]
    FINER[0] = False
    return {"wasureris": main, "wasureris@eye": eye, "wasureris@shut": shut, "wasureris@float": fl}


def mirror(o, R, n=(0, -1, 0), moon=True, rim=GOLD, k=1.):
    """水かがみ: 空と雲と月をうつす まるい鏡。金のふち"""
    n = nrm(A(n, float))
    s = nrm(np.cross(n, [0, 0, 1.]))
    u = np.cross(s, n)
    u = u if u[2] >= 0 else -u
    o = A(o, float)
    L = lambda p: (((p - o) @ s) / R, ((p - o) @ u) / R)
    t = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    G = [o + R * (q * (np.sin(t)[:, None] * s + np.cos(t)[:, None] * u) + n * d) for q, d in ((.03, -.10), (.50, -.12), (.97, -.06), (1, .0), (.97, .05), (.80, .085), (.60, .105), (.40, .118), (.20, .125), (.03, .127))]
    P, T = out(*tri(G, sub=0) if False else tri(G))
    cl = lambda x, y, cx, cy, w: ((x - cx) / w) ** 2 + ((y - cy) / (w * .36)) ** 2 - 1
    zones = [(lambda p: np.minimum.reduce([cl(*L(p), -.35, -.34, .40), cl(*L(p), -.10, -.26, .26), cl(*L(p), .42, .02, .32), cl(*L(p), .58, .09, .20)]), hexc("ffffff"))]
    if moon:
        zones.insert(0, (lambda p: np.maximum(np.hypot(L(p)[0] + .10, L(p)[1] - .38) - .30, .27 - np.hypot(L(p)[0] - .04, L(p)[1] - .46)), hexc("fff2a8")))
    zones.append((lambda p: L(p)[1] + .46 + .05 * np.sin(L(p)[0] * 9), hexc("2aa8c8")))
    res = [grade(g, lambda p: (hexc("e8fbff"), .50 * sm(.35, -.55, L(p)[1]))) for g in paint(P, T, hexc("3f8cf0"), zones, 0, .06)]
    for r, w, c in ((1.02, .085, rim), (.90, .022, hexc("fff0b0"))):
        v = np.linspace(0, 2 * np.pi, 81)
        res.append(gem(out(*tube([o + R * (r * (np.sin(a) * s + np.cos(a) * u) + n * .045) for a in v], [w * R * k] * 2, n=92, m=14, exact=True)), c, .95 if w > .05 else 0, .26))
    return res


def antler(pts, r, tines, col, tipc, line=1.):
    """えだ角。tines=[(道のり, 先の点, 太さ)]"""
    S = [tube(pts, r, n=34, m=18)]
    C = path([A(v, float) for v in pts], 60)
    for u, e, w in tines:
        a = C[int(u * 59)]
        e = A(e, float)
        S.append(tube([a, a * .5 + e * .5 + A([0, .012, -.02]) * np.linalg.norm(e - a) * 4, e], [w, w * .82, .004], n=18, m=14))
    P, T = melt(S, .0062, 5, 2600, 14)
    return [grade(g, lambda p: (tipc, .9 * sm(pts[0][2] + .10, max(q[2] for q in pts), p[:, 2]))) for g in paint(P, T, col, [], line, .26)]


# ---- 水面に うつる、小さな しか
def kagamijika():
    TEAL, TEAL2, PALE, DEEPT = hexc("1fae b4".replace(" ", "")), hexc("56dccb"), hexc("f2fff4"), hexc("146a86")
    FINER[0] = True
    # すらりとした体
    S = [orb((0, .150, .500), (.150, .250, .150), 24, 36), orb((0, -.040, .520), (.135, .140, .155), 20, 30), orb((0, .320, .510), (.140, .130, .145), 20, 30), tube([(0, -.060, .560), (0, -.150, .680), (0, -.200, .790)], [.115, .084, .082], n=16, m=24)]
    for s in (1, -1):
        S += [tube([(.080 * s, -.070, .470), (.105 * s, -.090, .300), (.100 * s, -.075, .160), (.102 * s, -.095, .050)], [.078, .050, .034, .036], n=26, m=20), tube([(.088 * s, .340, .470), (.112 * s, .330, .300), (.104 * s, .395, .170), (.106 * s, .365, .050)], [.100, .058, .035, .036], n=26, m=20)]
    P, T = melt(S, .0084, 7, 7600, 16)
    b = bv(P, T)
    sp = [(1.15, .590, .030), (1.45, .520, .026), (1.75, .600, .032), (2.1, .540, .028), (2.35, .610, .024), (1.6, .440, .020)]
    main = [grade(g, lambda p: (TEAL2, .75 * sm(.48, .66, p[:, 2]))) for g in paint(P, T, TEAL, [(lambda p: p[:, 2] - .125 - .010 * np.sin(p[:, 0] * 60), DEEPT), (lambda p: np.where(p[:, 1] < .0, (p[:, 0] / .080) ** 2 + ((p[:, 2] - .570) / .165) ** 2 - 1, p[:, 2] - .415 + .8 * np.maximum(0, np.abs(p[:, 0]) - .05)), PALE)], 1.15, .22)]
    for s in (1, -1):                                                    # 背中の 水の輪もよう
        for a, z, r in sp:
            d = A([np.sin(a * s), -np.cos(a * s), 0])
            c = b.ray_cast(tuple(A([0, .150, z]) + d * 2), tuple(-d))
            if c[0] is not None:
                c0, n0 = A(c[0]), A(c[1])
                n0 = n0 if n0 @ d > 0 else -n0
                e = nrm(np.cross(n0, [0, 0, 1.]))
                g = np.cross(e, n0)
                v = np.linspace(0, 2 * np.pi, 30)
                main += trace(b, c0 + n0 * .12 + r * (np.sin(v)[:, None] * e + np.cos(v)[:, None] * g), np.tile(-n0, (30, 1)), [.0062] * 3, PALE, .004)
                main += [gem(orb(c0 + n0 * .001, (r * .34,) * 3, 10, 14), PALE, 0, .1)]
        for y, z in ((-.095, .050), (.365, .050)):                       # 金のひづめ
            x = .102 * s if y < 0 else .106 * s
            for d in (.5, -.5):
                main.append(gem(out(*tube([(x + d * .030, y - .002, .066), (x + d * .036, y - .010, .034), (x + d * .040, y - .016, .004)], [.022, .028, .029], n=10, m=16, exact=True)), YEL, .9, .26))
    P, T = melt([orb((0, .440, .590), (.052, .056, .070), 14, 20), orb((0, .470, .660), (.040, .038, .056), 12, 18), orb((0, .480, .725), (.016, .016, .030), 10, 12)], .0070, 5, 800, 12)
    main += paint(P, T, TEAL2, [(lambda p: p[:, 1] - .462, TEAL), ], 1.05, .18)
    # 頭
    h = A([0, -.255, .900])
    S = [orb(h, (.155, .150, .145), 26, 38), orb(h + [0, -.085, -.045], (.112, .115, .085), 20, 30), orb(h + [0, -.165, -.060], (.066, .058, .050), 16, 22)]
    for s in (1, -1):                                                    # 葉の形の 大きな耳
        S += [tube([h + [.115 * s, .040, .055], h + [.215 * s, .040, .105], h + [.310 * s, .020, .120]], [.040, .066, .010], n=22, m=22, flat=.46, out=(0, -1, .1))]
    P, T = melt(S, .0072, 7, 6000, 16)
    f = bv(P, T)
    main += [grade(g, lambda p: (TEAL2, .6 * sm(h[2] - .02, h[2] + .15, p[:, 2]))) for g in paint(P, T, TEAL, [
        (lambda p: np.where((np.abs(p[:, 0]) > .150) & (p[:, 1] < h[1] + .035), (np.abs(p[:, 0]) - .225) ** 2 / .0036 + (p[:, 2] - h[2] - .104) ** 2 / .0008 - 1, 1.), hexc("ffb0b8")),
        (lambda p: np.where(p[:, 1] < h[1] - .04, np.minimum((p[:, 0] / .088) ** 2 + ((p[:, 2] - h[2] + .078) / .068) ** 2, (np.abs(p[:, 0]) - .072) ** 2 / .0042 + (p[:, 2] - h[2] - .018) ** 2 / .0052) - 1, 1.), PALE)], 1.12, .18)]
    main += [cheek(f, (.106 * s, h[2] - .058), oval(.026, .017), hexc("ff93a0")) for s in (1, -1)]
    main += [decal(f, (0, h[2] - .036), oval(.022, .015, 26), .008, hexc("1c3c5c"), rings=3)]
    main += [brush(f, (.012 * s, h[2] - .076), [(-.012 * s, .010), (-.006 * s, -.001), (.006 * s, -.004), (.022 * s, .006)], [.003, .0044, .0046, .003], .007, INK, 21) for s in (1, -1)]
    eye, shut = round_eyes(f, .078, h[2] + .022, .040, .052, hexc("ff7a5c"), hexc("ffe8a0"), hexc("4a1c30"))
    main += [brush(f, (.082 * s, h[2] + .088), [(-.018, .0), (0, .006), (.018, .001)], [.004, .008, .004], .005, DEEPT, 13) for s in (1, -1)]
    main += [brush(f, (.122 * s, h[2] + .046), [(-.006 * s, .0), (.014 * s, .016), (.026 * s, .018)], [.005, .004, .002], .010, INK, 11) for s in (1, -1)]      # まつげ
    # さんごの 角
    for s in (1, -1):
        q = [h + [.062 * s, .005, .125], h + [.105 * s, .010, .210], h + [.190 * s, .005, .285], h + [.185 * s, -.010, .385]]
        main += antler(q, [.027, .025, .020, .004], [(.42, h + [.060 * s, -.030, .300], .018), (.66, h + [.265 * s, .0, .330], .015)], CORAL, hexc("ffd0a0"))
    # 額の しずく と、胸の 水かがみ
    main += [decal(f, (0, h[2] + .080), A([(0, .036), (.014, .004), (.017, -.010), (.010, -.024), (0, -.028), (-.010, -.024), (-.017, -.010), (-.014, .004)]), .007, hexc("7ae8ff"), rings=2)]
    a = np.linspace(0, 2 * np.pi, 46)
    P, T = out(*tube([(.108 * np.sin(v), -.105 - .100 * np.cos(v), .665 - .050 * np.cos(v)) for v in a], [.016, .016], n=56, m=12, exact=True))
    main += [gem((P, T), hexc("ff5f74"), .9)] + mirror((0, -.228, .575), .074, (0, -1, .05))
    # 空にうかぶ しずく
    fl = [gem(orb(p, (k, k, k * 1.25), 14, 18), c, .8, .24) for p, k, c in (((.330, -.18, .700), .026, hexc("8af0ff")), ((-.345, -.12, .600), .032, hexc("6ad8f8")), ((-.300, .02, 1.150), .022, hexc("c8fbff")), ((.345, .05, 1.060), .020, hexc("8af0ff")))]
    FINER[0] = False
    return {"kagamijika": main, "kagamijika@eye": eye, "kagamijika@shut": shut, "kagamijika@float": fl}
