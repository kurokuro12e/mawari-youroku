"""仲間の妖と野の妖（仮の姿。見本の承認後にデザインを詰める）。骨は入れず、動きはプログラムで付ける。
python youkai_build.py 出力.glb   前 -Y、上 +Z、高さは約1"""
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from chara_build import bl_apply, bl_mesh, lin, vnormals  # noqa: E402
from chara_parts import CREAM, GOLD, INK, NAVY, RED, TEAL, ball, hexc, part  # noqa: E402
from geo import A, axis_loft, nrm, path, spline, sweep  # noqa: E402
from glb import Writer  # noqa: E402
from tomori_build import tomori  # noqa: E402

WHITE = hexc("fffdf6")


def body(prof, col, m=20, sq=1.0, tag="b", line=1.1):
    """高さと半径の並びから、なめらかな胴を回して作る"""
    z, r = A(prof).T
    zz = np.linspace(z[0], z[-1], 18)
    rr = np.maximum(spline(z, r, zz), .003)
    return part(axis_loft([0, 0, 0], [0, 0, 1], [1, 0, 0], zz, rr, rr * sq, m), tag, col, line)


def horn(pts, w, col, thick=.7, out=(0, -1, 0), n=8, m=8, base=.9, line=1.0):
    t = np.linspace(0, 1, n)
    k = w * spline([0, .35, .7, 1], [base, 1, .62, .03], t)
    return part(sweep(path(pts, n), out, k, k * thick, m), "b", col, line)


def eyes(x, y, z, r=.075, iris=NAVY, sleepy=0, angry=0, tall=1.35):
    """白目・黒目・光を、薄い円盤で重ねる"""
    P = []
    for s in (1, -1):
        def disc(dx, dz, a, b, d, col, line=0):
            n = nrm(A([s * x * .55, -1, .05]))
            c = A([s * x + dx, y, z + dz]) + n * d
            k = A([-.012, .0, .006, .008])
            return part(axis_loft(c, n, [1, 0, 0], k, a * A([1, 1, .75, .05]), b * A([1, 1, .75, .05]), 16), "b", col, line)
        P += [disc(0, 0, r, r * tall * (1 - .45 * sleepy), .0, WHITE, .8), disc(-s * r * .12, -.004, r * .60, r * tall * .70 * (1 - .4 * sleepy), .010, iris), disc(-s * r * .12, -.004, r * .36, r * tall * .44 * (1 - .4 * sleepy), .016, INK),
              disc(-r * .32, r * .45 * (1 - sleepy), r * .22, r * .30, .022, WHITE)]
        if angry:
            q = path([(s * (x - r * 1.05), y - .035, z + r * tall * .72), (s * x, y - .045, z + r * tall * 1.02), (s * (x + r * 1.2), y - .012, z + r * tall * 1.30)], 6)
            P.append(part(sweep(q, [0, -1, 0], r * .26 * A([.7, 1, 1, .9, .6, .1]), .014, 6), "b", INK, 0))
    return P


def mouth(y, z, w=.07, up=.025, col=INK):
    q = path([(-w, y + .012, z + up), (0, y, z), (w, y + .012, z + up)], 8)
    return part(sweep(q, [0, -1, 0], .011 * A([.4, .9, 1, 1, 1, 1, .9, .4]), .008, 6), "b", col, 0)


def feet(x, y, col, r=.10):
    return [ball((s * x, y, r * .55), (r, r * 1.35, r * .62), "b", col, .9, 7, 12) for s in (1, -1)]


def dotema():
    """ドテマ: 土手の石がめ。背中にこけと若木。味方の盾"""
    P = [body([(.08, .22), (.16, .40), (.34, .46), (.54, .38), (.68, .20), (.73, .03)], hexc("a7a2b8"), sq=.92), body([(.42, .43), (.54, .40), (.70, .23), (.76, .03)], hexc("6cc24f"), sq=.93)]
    P.append(body([(.07, .34), (.12, .44), (.20, .47), (.26, .44)], hexc("7f7a96"), sq=.93, line=.9))
    P += [ball((0, -.44, .30), (.24, .20, .21), "b", hexc("e8c48c"), 1.1, 9, 16)] + eyes(.095, -.625, .345, .050, hexc("5b4630"), sleepy=.5) + [mouth(-.652, .235, .06, .012)]
    P += [ball((s * .33, y, .10), (.12, .13, .12), "b", hexc("e8c48c"), .9, 7, 12) for s in (1, -1) for y in (-.24, .22)]
    P += [horn([(.06, .05, .70), (.07, .05, .86), (.06, .05, .96)], .032, hexc("96603c"), 1), ball((.06, .05, 1.02), (.15, .14, .12), "b", hexc("8adb58"), 1, 8, 14)]
    for a in (-60, 0, 60, 120, 240):
        t = np.radians(a)
        P.append(ball((.36 * np.sin(t), .33 * np.cos(t), .47), (.085, .085, .05), "b", hexc("8adb58"), .5, 5, 10))
    return P


def tsuyuha():
    """ツユハ: 葉のかさをかぶった露の精。いやし役"""
    P = [body([(.09, .08), (.16, .21), (.32, .29), (.48, .26), (.62, .15), (.70, .04)], hexc("7fdcea")), body([(.12, .08), (.17, .15), (.27, .19), (.36, .15), (.42, .03)], hexc("d9f8fb"), line=0)]
    P[-1]["P"] = P[-1]["P"] + A([0, -.112, 0])
    for k in range(5):
        t = np.radians(72 * k + 36)
        d = A([np.sin(t), -np.cos(t), 0])
        g = sweep(path([(0, 0, .72), d * .20 + A([0, 0, .74]), d * .43 + A([0, 0, .58])], 9), [0, 0, 1], .16 * A([.3, .6, .85, 1, 1, .9, .7, .4, .03]), .022, 8)
        P.append(part(g, "b", hexc("57b84a") if k % 2 else hexc("74cf55"), 1))
    P += [horn([(0, 0, .72), (.03, 0, .84), (.12, -.02, .92)], .030, hexc("3f9a45"), 1), ball((.14, -.02, .93), .055, "b", hexc("c6f5ff"), .8, 7, 12)]
    return P + eyes(.100, -.272, .42, .058, hexc("1f6f92")) + [mouth(-.305, .295, .045, .020)] + feet(.10, -.03, hexc("4cb6cf"), .075) + [horn([(s * .25, 0, .36), (s * .36, -.05, .33), (s * .42, -.08, .25)], .045, hexc("7fdcea")) for s in (1, -1)]


def kazane():
    """カザネ: 風を切る丸鳥。いちばん足が速い"""
    P = [body([(.12, .06), (.18, .20), (.34, .30), (.52, .28), (.68, .19), (.78, .05)], hexc("7a63c4")), body([(.14, .06), (.20, .16), (.32, .22), (.44, .18), (.50, .03)], hexc("f3e6ff"), line=0)]
    P[-1]["P"] = P[-1]["P"] + A([0, -.108, 0])
    for s in (1, -1):
        for i, (dx, dz, w) in enumerate(((.42, .30, .085), (.46, .10, .085), (.36, -.06, .075))):
            P.append(horn([(s * .24, .04, .44), (s * (.24 + dx * .55), .07, .46 + dz * .6), (s * (.24 + dx), .10, .44 + dz)], w, hexc("5b46a4") if i % 2 else hexc("9a84e0"), .35, (0, 1, .1)))
    for a, h in ((-.10, .98), (.02, 1.08), (.14, .96)):
        P.append(horn([(a * .4, .02, .72), (a * .8, .04, .86), (a * 1.5, .10, h)], .055, TEAL if h > 1 else hexc("9a84e0"), .5))
    P += [horn([(0, -.29, .43), (0, -.37, .42), (0, -.45, .37)], .060, GOLD, .8, (0, 0, 1))] + eyes(.115, -.262, .52, .060, hexc("3a2b74"), angry=1)
    return P + [horn([(dx * .3, .22, .30), (dx * .8, .42, .44), (dx * 1.5, .52, .74)], .085, TEAL if dx == 0 else hexc("9a84e0"), .35, (0, 1, 0)) for dx in (-.16, 0, .16)] + feet(.10, -.05, GOLD, .065)


def rinne():
    """リンネ: 鈴の妖。音で味方をはげます"""
    P = [body([(.12, .34), (.155, .385), (.21, .375), (.30, .325), (.48, .29), (.64, .22), (.74, .10), (.78, .02)], GOLD), body([(.17, .388), (.20, .392), (.235, .378)], RED, line=.6), ball((0, 0, .09), .10, "b", hexc("c97f22"), .9, 7, 12)]
    P.append(part(sweep(A([[.09 * np.cos(t), 0, .84 + .09 * np.sin(t)] for t in np.linspace(0, 2 * np.pi, 21)]), [0, 1, 0], .028, .028, 8), "b", hexc("c97f22"), 1, cap=False))
    for s in (1, -1):
        P += [horn([(0, -.03, .80), (s * .18, -.05, .95), (s * .34, -.02, .84)], .085, RED, .45), horn([(0, -.03, .79), (s * .13, -.06, .70), (s * .24, -.10, .56)], .050, hexc("c93c34"), .4)]
        P.append(horn([(s * .30, 0, .40), (s * .42, -.04, .44), (s * .48, -.08, .55)], .05, hexc("f7cf6a")))
    return P + [ball((0, -.03, .80), .055, "b", CREAM, .8, 7, 12)] + eyes(.105, -.285, .47, .060, hexc("7a4a1c")) + [mouth(-.325, .345, .055, .025)]


def kinoko():
    """ハラペコダケ: 野をうろうろする、腹ぺこのきのこ"""
    P = [body([(.05, .17), (.12, .23), (.28, .23), (.50, .19), (.66, .16)], hexc("f6dfb4")), body([(.56, .10), (.57, .40), (.64, .45), (.76, .41), (.92, .26), (1.02, .06), (1.03, .01)], hexc("d8478a"), m=24)]
    for a, z, r in ((20, .70, .10), (95, .66, .12), (165, .72, .09), (235, .65, .12), (310, .70, .11), (0, .90, .10)):
        t = np.radians(a)
        R = {.90: 0}.get(z, .375 - (z - .64) * .7)
        P.append(ball((R * np.sin(t), -R * np.cos(t), z + .12), (r, r, r * .55), "b", CREAM, .5, 6, 12))
    P += eyes(.088, -.236, .400, .054, hexc("6a2b4c"), angry=1)
    P += [ball((0, -.228, .22), (.085, .035, .055), "b", hexc("7a1f38"), .6, 6, 12)] + [horn([(s * .05, -.262, .265), (s * .05, -.268, .24), (s * .05, -.262, .205)], .020, WHITE, .6, line=.4) for s in (1, -1)]
    return P + feet(.12, -.05, hexc("d9b27a"), .08) + [horn([(s * .20, 0, .30), (s * .32, -.05, .26), (s * .38, -.12, .32)], .05, hexc("f6dfb4")) for s in (1, -1)]


def togemari():
    """トゲマリ: 近づくと転がって追ってくる、怒りんぼのいが"""
    P = [ball((0, 0, .42), .33, "b", hexc("7f9a3a"), 1, 12, 18)]
    n = 38
    for i in range(n):
        z = 1 - 2 * (i + .5) / n
        a = i * 2.39996
        d = A([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z])
        if d[1] < -.55 and abs(d[0]) < .62 and -.62 < d[2] < .5:
            continue
        o = A([0, 0, .42])
        P.append(horn([o + d * .29, o + d * .40, o + d * .54], .062, hexc("a4c24a") if i % 3 else hexc("5f7a2c"), 1, A([.3, .2, 1]), 5, 6, line=.9))
    P.append(ball((0, -.17, .40), (.225, .20, .215), "b", hexc("b9713c"), .9, 10, 18))
    return P + eyes(.090, -.352, .45, .056, hexc("8a1f1f"), angry=1) + [mouth(-.372, .325, .075, -.028)] + feet(.13, -.08, hexc("8a5230"), .075)


def fuwagumo():
    """フワグモ: 見つかると逃げる、気弱な雲"""
    P = [ball(c, r, "b", hexc(k), 1.1, 10, 16) for c, r, k in (((0, 0, .52), (.36, .30, .28), "f4f1ff"), ((.27, .02, .44), (.23, .22, .19), "e4def8"), ((-.27, .02, .44), (.23, .22, .19), "e4def8"), ((.13, .02, .72), (.21, .20, .19), "f4f1ff"), ((-.15, .03, .69), (.18, .18, .17), "f4f1ff"))]
    P += eyes(.105, -.282, .55, .058, hexc("5a62b8"), sleepy=.25) + [part(sweep(A([[.035 * np.cos(t), -.312, .415 + .026 * np.sin(t)] for t in np.linspace(0, 2 * np.pi, 15)]), [0, -1, 0], .010, .008, 6), "b", INK, 0, cap=False)]
    for x, h in ((-.2, .10), (0, .05), (.2, .11)):
        P.append(horn([(x, 0, .30), (x + .02, 0, .30 - h), (x - .02, 0, .22 - h)], .035, hexc("8fc6f4"), 1, line=.8))
    return P + [horn([(.10, 0, .86), (.12, 0, .96), (.24, -.02, 1.00)], .05, hexc("f4f1ff"), 1)]


def kazenushi():
    """大風のヌシ（第一章のボス・仮の姿）: 風をためこむ大きなふくろの妖"""
    P = [body([(.05, .20), (.10, .36), (.28, .47), (.50, .46), (.70, .32), (.80, .20), (.84, .17)], hexc("5f7fc4"), m=26), body([(.80, .16), (.82, .235), (.87, .235), (.89, .16)], hexc("f2b638"), line=.9)]
    for a, h, w in ((-.16, 1.10, .09), (0, 1.26, .11), (.17, 1.08, .09)):
        P.append(horn([(a * .5, 0, .86), (a * 1.1, .02, (h + .86) / 2), (a * 1.6 + .10, .02, h)], w, hexc("dbe8ff"), .6))
    P += eyes(.150, -.425, .600, .070, hexc("8a1f1f"), angry=1) + [ball((0, -.452, .365), (.175, .050, .105), "b", hexc("4a1f3a"), .9, 10, 24), ball((0, -.476, .320), (.105, .040, .050), "b", hexc("d8566a"), 0, 8, 18)]
    for s in (1, -1):
        P.append(horn([(s * .40, 0, .46), (s * .62, -.05, .56), (s * .70, -.10, .38), (s * .56, -.14, .30)], .095, hexc("7f9de0"), .8, n=12))
        P += [horn([(s * .30, .10, .80), (s * .52, .14, .92), (s * .60, .12, 1.06)], .07, hexc("f2b638"), .5)]
    return P + feet(.20, -.06, hexc("3f558f"), .13)


CAST = [tomori, dotema, tsuyuha, kazane, rinne, kinoko, togemari, fuwagumo, kazenushi]


def main(path_):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    w = Writer()
    mat = w.material("toon", pbrMetallicRoughness={"metallicFactor": 0, "roughnessFactor": 1})
    def add(name, chunks):
        PP, NN, TT, CC, o = [], [], [], [], 0
        for P, N, T, col, line in chunks:
            if not len(T):
                continue
            PP.append(P); NN.append(N); TT.append(T + o); CC.append(np.tile([*lin(col), line], (len(P), 1)))
            o += len(P)
        P, N, T, C = map(np.vstack, (PP, NN, TT, CC))
        u, inv = np.unique(T, return_inverse=True)                      # 使っていない頂点を捨てる
        w.j["meshes"].append({"name": name, "primitives": [w.prim(P[u], N[u], inv.reshape(-1, 3), mat, C[u])]})
        w.j["scenes"][0]["nodes"].append(w.node(name=name, mesh=len(w.j["meshes"]) - 1))
        print(name, "三角形", len(T), "高さ", round(P[u][:, 2].max(), 2))
    for f in CAST:
        got = f()
        if isinstance(got, dict):                                        # 見本の作り方: 色ごとの面が、もとの丸みの陰影を分け合う
            for name, ps in got.items():
                full = {}
                for P, T, *_ in ps:
                    full.setdefault(id(P), (P, []))[1].append(T)
                N = {}
                for k, (P, t) in full.items():                               # 影の境目がなめらかになるよう、面の向きを周りとならす
                    t = np.vstack(t)
                    n = vnormals(P, t)
                    for _ in range(10 if len(P) > 700 else 0):
                        m = n.copy()
                        for a, b in ((0, 1), (1, 2), (2, 0)):
                            np.add.at(m, t[:, a], n[t[:, b]])
                            np.add.at(m, t[:, b], n[t[:, a]])
                        n = m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
                    N[k] = n
                add(name, [(P, N[id(P)], T, col, line) for P, T, col, line in ps])
            continue
        out = []
        for p in got:
            P, T = p["P"], p["T"]
            if len(T) > 130 and p["line"] > .75:                         # 大きい部品だけ、丸みを残して間引く
                P, T = bl_apply(bl_mesh(P, T), ("DECIMATE", {"ratio": .5}))
            if np.einsum("ij,ij->i", P[T[:, 0]] - P.mean(0), np.cross(P[T[:, 1]] - P.mean(0), P[T[:, 2]] - P.mean(0))).sum() < 0:
                T = T[:, ::-1]
            out.append((P, vnormals(P, T), T, p["col"], p["line"]))
        add(f.__name__, out)
    w.save(path_)


if __name__ == "__main__":
    main(sys.argv[1])
