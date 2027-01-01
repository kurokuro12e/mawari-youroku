"""鍵を盗み、島の扉を閉じてまわる「サビ団」。体と顔は主人公と同じ土台で、形はすべてオリジナル。
おそろいは、赤さび色の肩布・緑青（ろくしょう）のふち・南京錠の形の帽子・かんぬきで ふさいだ鍵穴のマーク（sabimark.py）。幹部の名は みな、戸をとざす道具から
  ネジマ（ねじ）… からくり好きの女の子。歯車めがねと、背中の ねじ回し
  クサリナ（くさり）… 鎖をまとった、しずかな歌い手
  カンヌキ（かんぬき）… 大きな体に、太い鉄の棒
  トザシ（とざし）… 首領。半分だけの錠前の面と、先のない古い鍵の杖"""
import chara_parts as cp
import chara_master as cm
import sabimark
from chara_master import face
from chara_parts import *  # noqa: F401,F403

RUST, RUST_D, PATINA, PATINA_L = hexc("b5512e"), hexc("6e2f2a"), hexc("3f9c8a"), hexc("8fdcc4")
IRON, IRON_L, DARK, BRASS = hexc("6a6f86"), hexc("aab2c6"), hexc("2a2438"), hexc("e0a83c")


def frame(n):
    n = nrm(A(n, float))
    s = nrm(np.cross(n, [0, 0, 1]))
    return n, s, np.cross(s, n)


def plate(c, pts, tag, col, n, d0=-.006, d1=.008, line=.8):
    """板。pts は (横, 縦)"""
    n, s, u = frame(n)
    c = A(c, float)
    return part([[c + n * d + q * k * s + w * k * u for q, w in pts] for d, k in ((d0, .96), (d0 + .002, 1), (d1 - .003, 1), (d1, .93))], tag, col, line)


def disc(r, m=20, k=1.):
    return [(r * np.sin(t), r * k * np.cos(t)) for t in np.linspace(0, 2 * np.pi, m, endpoint=False)]


def emblem(c, r, tag, n=(0, -1, 0), back=.0):
    """サビ団のマーク（sabimark.py）。back: 曲がった布から うかないよう、うしろへ のばす厚み"""
    n = nrm(A(n, float))
    c = A(c, float)
    h = max(.0028, r * .05)
    return [plate(c + n * h * k, [(-x * r, y * r) for x, y in P], tag, hexc(col), n, -.004 - (back if k in (0, 3, 5, 6) else 0), .006 if k == 0 else .005, .7 if k in (0, 3) else .15) for P, col, k in sabimark.SHAPES]


def lockcap(col, rim, z=1.366, k=1., tilt=-.16):
    """南京錠の形の帽子。まるい胴と、てっぺんの弓形の鉄"""
    t = np.linspace(0, 2 * np.pi, 44, endpoint=False)
    R = lambda r, h: np.stack([r * 1.02 * np.sin(t), -r * 1.06 * np.cos(t), np.full(44, h)], 1) * [k, k, 1]
    P = [part([R(r, h) for r, h in ((.150, .0), (.172, .002), (.178, .020), (.180, .060), (.176, .100), (.164, .128), (.140, .142), (.080, .148), (.010, .149))], "head", col, 1.1),
         part([R(r, h) for r, h in ((.160, -.014), (.186, -.012), (.190, .004), (.188, .026), (.172, .030))], "head", rim, .9)]
    for s in (1, -1):
        P.append(part(axis_loft([.094 * s * k, 0, 0], [0, 0, 1], [1, 0, 0], [.126, .130, .158, .164], A([.022, .030, .029, .020]), A([.022, .030, .029, .020]), 14), "head", rim, .7))
    a = np.linspace(0, np.pi, 17)
    q = A([(.094 * k * np.cos(v), 0, .196 + .078 * np.sin(v)) for v in a])
    q = np.vstack([[.094 * k, 0, .140], q, [-.094 * k, 0, .140]])
    P.append(part(sweep(q, [0, 1, 0], .0175, .0175, 12), "head", IRON_L, .9))
    P += emblem((0, -.188 * k, .078), .062, "head", (0, -1, .06), .014)
    c, w = np.cos(tilt), np.sin(tilt)
    M = A([[1, 0, 0], [0, c, -w], [0, w, c]])
    for p in P:
        p["P"] = p["P"] @ M.T + [0, .012, z]
    return P


def chain(q, tag, r=.017, col=IRON_L, w=.0052):
    """くさり。輪を たがいちがいに つなぐ"""
    q = path(q, 60)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    n = max(2, int(d[-1] / (r * 1.42)))
    P = []
    for i, v in enumerate(np.linspace(0, d[-1], n)):
        c = A([np.interp(v, d, q[:, j]) for j in range(3)])
        e = A([np.interp(min(v + .004, d[-1]), d, q[:, j]) - np.interp(max(v - .004, 0), d, q[:, j]) for j in range(3)])
        e = nrm(e)
        g = nrm(np.cross(e, [.3, 1, .2]))
        g = np.cross(e, g) if i % 2 else g
        t = np.linspace(0, 2 * np.pi, 13)
        P.append(part(sweep(c + r * np.cos(t)[:, None] * e + r * .62 * np.sin(t)[:, None] * g, np.cross(e, g), w, w, 6), tag, col, .5, cap=False))
    return P


def capelet(col, rim, zs=(.858, .864, .905, .955, 1.000, 1.030, 1.048), rx=(.172, .182, .172, .152, .122, .094, .076), ry=(.140, .148, .140, .124, .100, .078, .062), worn=True):
    """肩布。すそは、さびて くずれたように ふぞろい"""
    m = 48
    g = A(rings_z(A(zs), A(rx), A(ry), A(ry), m, cy=.012, p=2.1))
    t = np.linspace(0, 2 * np.pi, m, endpoint=False)
    if worn:
        e = .016 * np.sin(5 * t + 1) + .010 * np.sin(11 * t) - .006
        for i, k in enumerate((1, 1, .55, .15)):
            g[i, :, 2] += e * k
    return [part(g, "chest", col, 1.05, cap=False), ring(1.050, .080, .068, .026, .018, "chest", rim, 30)]


def cog(c, r, tag, col, n, teeth=8):
    pts = []
    for i in range(teeth * 4):
        a = 2 * np.pi * (i + .5) / (teeth * 4)
        k = r if i % 4 < 2 else r * .78
        pts.append((k * np.sin(a), k * np.cos(a)))
    return plate(c, pts, tag, col, n, -.008, .008)


def wear(c):
    o = c["wear"]
    P = cm.wear(c)
    for p in P[-len(key_ring()):]:                             # こしの鍵は、盗んだ鍵。さびの色に くすませる
        if not callable(p["col"]):
            p["col"] = A(p["col"], float) * .38 + RUST * .50
    kit = o["kit"]
    rim = hexc(o["cols"][2])
    if kit in ("grunt", "bar"):
        P += capelet(hexc(o["capelet"]), rim)
        P += emblem((0, -.152, .938), .078, "chest", (0, -1, .24), .020)
        if kit == "grunt":                                    # せなかにも 大きく。うしろ姿でも分かる
            P += emblem((0, .168, .925), .098, "chest", (0, 1, .22), .026)
    if kit == "grunt":
        P += lockcap(hexc(o["cap"]), rim)
    if kit == "cog":                                           # 歯車めがね・背中の大ねじ回し・こしの歯車
        for s in (1, -1):
            n = nrm(A([.34 * s, -1, .42]))
            q = A([.062 * s, -.148, 1.385])
            P += [cog(q, .050, "head", BRASS, n, 10), plate(q + n * .008, disc(.033, 20), "head", PATINA_L, n, -.004, .008, .6), plate(q + n * .0155 + A([-.008, 0, .010]), disc(.009, 10), "head", CREAM, n, -.002, .002, .1)]
        P.append(part(axis_loft([0, .010, 1.358], [0, .16, 1], [1, 0, 0], [0, .005, .024, .029], A([.150, .161, .160, .148]), A([.152, .163, .161, .150]), 36), "head", DARK, .8))
        a, b = A([.190, .175, 1.245]), A([-.170, .185, .700])
        d = nrm(b - a)
        P += [part(axis_loft(a, d, [0, 1, 0], [0, .010, .060, .130, .160, .170], A([.020, .036, .040, .036, .026, .016]), A([.020, .036, .040, .036, .026, .016]), 16), "chest", RUST, 1.),
              part(axis_loft(a + d * .166, d, [0, 1, 0], [0, .004, .30, .335, .395, .400], A([.014, .015, .015, .016, .034, .032]), A([.014, .015, .015, .016, .010, .006]), 14), "chest", IRON_L, .9),
              ball(a + d * .168, .026, "chest", BRASS, .7, 8, 14)]
        P.append(part(sweep(path([(.100, -.070, 1.000), (.020, -.112, .930), (-.070, -.100, .850), (-.110, -.030, .790)], 16), [0, -1, .2], .014, .006, 8), "chest", DARK, .7))
        P += [cog((-.100, -.070, .768), .038, "belt", BRASS, (-.8, -1, 0)), cog((-.058, -.100, .742), .027, "belt", PATINA, (-.4, -1, 0), 7)]
        P += emblem((.056, -.120, .922), .060, "chest", (.25, -1, .1), .010)
    if kit == "chain":                                         # 肩から こしへ 鎖の帯。ひたいに 小さな錠
        P += capelet(hexc(o["capelet"]), rim, (.900, .905, .930, .965, 1.000, 1.028, 1.046), (.156, .164, .158, .144, .118, .092, .074), (.126, .132, .128, .116, .096, .076, .060))
        for p, t in (([(.150, -.060, .950), (.060, -.160, .880), (-.060, -.160, .870), (-.150, -.060, .930)], "chest"), ([(.150, -.060, .945), (.050, -.172, .800), (-.070, -.170, .800), (-.150, -.050, .920)], "chest"), ([(.112, -.040, .780), (.060, -.140, .690), (-.030, -.150, .670), (-.108, -.050, .770)], "belt")):
            P += chain(p, t)
        P += [plate((0, -.166, .852), [(-.030, .022), (.030, .022), (.034, -.010), (.022, -.034), (-.022, -.034), (-.034, -.010)][::-1], "chest", BRASS, (0, -1, .1), -.008, .012)]
        P.append(part(sweep([(.022 * np.cos(v), -.166, .872 + .030 * np.sin(v)) for v in np.linspace(0, np.pi, 11)], [0, 1, 0], .0065, .0065, 8), "chest", IRON_L, .6))
        P += emblem((0, -.160, .955), .058, "chest", (0, -1, .45), .014)
        for s in (1, -1):                                      # 耳かざりの鎖
            P += chain([(.146 * s, -.014, 1.245), (.150 * s, -.018, 1.190), (.148 * s, -.022, 1.140)], "head", .011, BRASS, .004)
            P.append(ball((.148 * s, -.022, 1.122), (.014, .014, .018), "head", PATINA_L, .5, 8, 10))
    if kit == "bar":                                           # 背中の かんぬき。両はしに 鉄の金具
        a, b = A([.330, .200, 1.130]), A([-.330, .200, .890])
        d = nrm(b - a)
        L = np.linalg.norm(b - a)
        w = [(.044, .044), (.044, -.044), (-.044, -.044), (-.044, .044)]
        u = nrm(np.cross(d, [0, 1, 0]))
        v = np.cross(u, d)
        box = lambda s0, s1, k, col, line=1.: part([[a + d * h + k * e * (p * u + q * v) for p, q in w] for h, e in ((s0, .9), (s0 + .006, 1), (s1 - .006, 1), (s1, .9))], "chest", col, line)
        P.append(box(0, L, 1, hexc("8a5a3c"), 1.1))
        for h in (.0, .30 * L, .62 * L, L - .07):
            P.append(box(h, h + .07, 1.16, IRON, 1.))
            P.append(ball(a + d * (h + .035) + v * .052, .014, "chest", IRON_L, .5, 6, 10))
            P.append(ball(a + d * (h + .035) - v * .052, .014, "chest", IRON_L, .5, 6, 10))
        for s in (1, -1):                                      # 肩の鉄当てと、うでの輪
            P.append(ball((.160 * s, .004, 1.010), (.066, .066, .052), "chest", IRON, 1., 12, 18))
            for i in range(3):
                t = -.9 + .9 * i
                P.append(ball((.160 * s + .060 * np.sin(t) * s, -.058 * np.cos(t), 1.028), .011, "chest", BRASS, .4, 6, 8))
        P.append(part(axis_loft([0, .010, 1.345], [0, .12, 1], [1, 0, 0], [0, .005, .034, .039], A([.150, .161, .160, .148]), A([.152, .163, .161, .150]), 36), "head", PATINA, .9))
        P += emblem((0, -.166, 1.380), .046, "head", (0, -1, .16), .012)
    if kit == "chief":                                         # 立てえりの長い外とう・半分だけの錠前の面・先のない鍵の杖
        t = np.linspace(-2.45, 2.45, 31)
        G = []
        for r, z, k in ((.088, 1.012, 0), (.102, 1.060, 0), (.126, 1.120, 1), (.140, 1.168, 1.), (.132, 1.170, 1.), (.118, 1.118, 1), (.092, 1.058, 0), (.078, 1.014, 0)):
            G.append([(r * np.sin(v), .016 + r * .94 * np.cos(v), z + .022 * k * np.cos(v * .8) - .010 * k * np.cos(6 * v)) for v in t])
        P.append(part(np.transpose(A(G), (1, 0, 2)), "chest", hexc(o["cape"]), 1.05))
        P += capelet(hexc(o["capelet"]), rim, (.880, .886, .915, .955, .995, 1.020, 1.034), (.176, .186, .178, .158, .128, .102, .086), (.142, .150, .142, .126, .104, .084, .070))
        P += chain([(.120, -.100, .985), (.050, -.150, .930), (-.050, -.150, .930), (-.120, -.100, .985)], "chest", .014, BRASS, .0045)
        P += emblem((0, -.162, .900), .066, "chest", (0, -1, .12), .016)
        # 顔の右半分をかくす、鉄の面。まん中に鍵穴
        az, el = np.linspace(9, 82, 17), np.linspace(-50, 14, 13)
        grid = lambda r: [[HC + (sph(a, e, r) - HC) for a in az[::1]] for e in el]
        fr, bk = grid(1.17), grid(1.10)
        g = [[*f, *b[::-1]] for f, b in zip(fr, bk)]
        P.append(part(g, "head", IRON, 1.))
        q = sph(34, -24, 1.17)
        n = nrm(q - HC)
        P += [plate(q, disc(.030, 20), "head", BRASS, n, -.006, .007, .7), plate(q + n * .006, disc(.0125, 12), "head", DARK, n, -.003, .004, .2), plate(q + n * .006 - A([0, 0, .012]), [(-.004, .006), (.004, .006), (.009, -.014), (-.009, -.014)][::-1], "head", DARK, n, -.003, .004, .2)]
        for a, e in ((17, 7), (74, 7), (74, -42), (17, -43)):
            P.append(ball(sph(a, e, 1.175), .0085, "head", IRON_L, .4, 6, 8))
        P.append(part(sweep(path([sph(80, -8, 1.14), sph(120, 2, 1.17), sph(170, 8, 1.20)], 12), [0, 0, 1], .010, .005, 8), "head", DARK, .6))
        # 杖: 王の扉の番人に つたわる、歯のかけた大鍵。せなかに 負う
        a, b = A([-.215, .195, 1.300]), A([.150, .205, .470])
        d = nrm(b - a)
        P.append(part(axis_loft(a, d, [0, 1, 0], [.05, .055, .80, .86, .865], A([.018, .021, .021, .019, .012]), A([.018, .021, .021, .019, .012]), 14), "chest", BRASS, 1.))
        u = nrm(np.cross(d, [0, 1, 0]))
        k = np.linspace(0, 2 * np.pi, 33)
        P.append(part(sweep(a + .066 * np.cos(k)[:, None] * u + .066 * np.sin(k)[:, None] * d, [0, 1, 0], .018, .018, 12), "chest", BRASS, 1., cap=False))
        P.append(ball(a, .026, "chest", hexc("7fa8ff"), .7, 10, 14))
        for h in (.09, .125):
            P.append(part(axis_loft(a + d * h, d, [0, 1, 0], [0, .003, .015, .018], A([.022, .031, .031, .022]), A([.022, .031, .031, .022]), 14), "chest", RUST, .7))
        P.append(part([[a + d * (.70 + h) + u * (.016 + w_) + A([0, y, 0]) for h, w_ in ((0, 0), (0, .060), (.030, .070), (.050, .040), (.046, 0))] for y in (-.014, -.011, .011, .014)], "chest", RUST, .9))
    # せなか。だれが どちらを向いていても、マークで分かる
    if kit == "cog":
        P += emblem((.040, .150, .790), .078, "belt", (0, 1, -.02), .05)
    if kit == "chain":
        P += emblem((0, .158, .700), .090, "belt", (0, 1, .10), .06)
    if kit == "bar":
        P += emblem((0, .160, .790), .082, "belt", (0, 1, -.02), .05)
    if kit == "chief":
        P += emblem((-.045, .172, .690), .100, "belt", (-.10, 1, .08), .06)
    return P


CREAM = hexc("fff6e2")
H = cp.HAIR


def sabi(nm, hair, hc, f, scale, **w):
    long = w.pop("long", None)
    skin = hexc(w.pop("skin", "ffd8b6"))
    cp.CAST[nm] = dict(outfit=wear, wear=dict(ring="none", **w), hair=hair, hair_col=hexc(hc), skin=skin, cols=(None, None, None), face=f, head="girl" if f["art"] == "girl" else "boy", fine=True, scale=scale, long=long)


# 布・すそ・ふち・ズボン・下着
GR = dict(kit="grunt", cols=("8f4a36", "5a2c30", "4fae98", "4a4258", "d8cdb8"), capelet="c0592f", cap="a8482c", sash="3a3350", boot="4a3c44", sleeve=.320, hem=.60, puff=.076)
sabi("sabi_a", "w_short", "4a3a3e", face("boy", (150, 104, 60), (70, 40, 26), (240, 200, 130), (64, 46, 46)), 1.0, **GR)
sabi("sabi_b", "w_girl", "7a4a3a", face("girl", (96, 150, 120), (30, 74, 64), (200, 250, 210), (96, 58, 46), lash_col=(58, 34, 36), skin_line=(204, 124, 100)), .97, **GR)
sabi("nejima", "m_fire", "5fc4a4", face("girl", (232, 150, 50), (130, 58, 20), (255, 232, 140), (48, 130, 108), lash_col=(40, 50, 60), skin_line=(210, 128, 108)), .93, skin="ffe0c8", kit="cog", cols=("e0a83c", "a8642a", "fff0d0", "4a5878", "fff6e2"), sash="b5512e", boot="6e4a3a", sleeve=.290, cuff=.060, brace="b5512e", puff=.080, hem=.64)
sabi("kusarina", "m_still", "5a3a6e", face("girl", (176, 96, 190), (70, 30, 96), (250, 200, 255), (74, 46, 92), lash_col=(48, 28, 60), skin_line=(196, 120, 130)), 1.04, skin="f6dccb", long="wide", kit="chain", cols=("6e2f4a", "47203a", "4fae98", "3a2a44", "e8dce8"), capelet="8a3a4a", sash="2f6a66", boot="3a2a44", hem=.40, flare=.030, sleeve=.350, cuff=.076)
sabi("kannuki", "m_iron", "a8442c", face("boy", (90, 130, 150), (34, 54, 76), (190, 230, 240), (120, 50, 36), skin_line=(160, 86, 60)), 1.15, skin="cf9468", kit="bar", cols=("6a5a58", "443a44", "e0a83c", "3a3350", "d8c8b0"), capelet="a84a2e", sash="3f9c8a", boot="4a3c3c", sleeve=.240, cuff=.072, brace="6a6f86", puff=.084)
sabi("tozashi", "m_still", "c9cede", face("boy", (96, 150, 210), (34, 56, 100), (210, 238, 255), (120, 124, 146)), 1.10, skin="f2d6c2", long="one", kit="chief", cols=("3a3f58", "23263a", "b5512e", "2a2438", "d8d2e0"), capelet="6e2f2a", cape="2a2e46", sash="6e2f2a", boot="2a2438", hem=.34, flare=.034, sleeve=.345, cuff=.074)
