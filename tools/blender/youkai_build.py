"""仲間の妖と野の妖を書き出す。形を書き出したあと、rig.py で骨を入れる。
python youkai_build.py 出力フォルダ [名前...]   1体・1段階ごとに 名前.glb を書く（出力が .glb なら1つにまとめる）。前 -Y、上 +Z、高さは約1"""
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).parent))
from chara_build import bl_apply, bl_mesh, lin, vnormals  # noqa: E402
from glb import SPAN, Writer  # noqa: E402
from rig import rig  # noqa: E402
from starters_build import kazenushi
from chochi_build import chochiko, chochiko2, chochiko3  # noqa: E402
from hani_build import haniusa, haniusa2, haniusa3  # noqa: E402
from kasa_build import kasakura, kasakura2, kasakura3  # noqa: E402
from wild_build import (dongurin, denchi, denchi2, kagitcho, kakiguma, kakiguma2, karebaku, karebaku2, kazekomori, kazekomori2,  # noqa: E402
                        kozenigani)
from legend_build import gouga, rengesou, suiryu
from tensei_build import tensei
from houou_build import houou
from kikai_build import hizan, hizuchi, itoguri, koga, quadra
from goshiki_build import fubuki, raizuku, sagi, shamo, yata
from tsui_build import enten, enten2, touten, touten2
from kouten_build import kouten, kouten2
from nushi_build import iwato
from yoi_build import kakegane
from land_build import andokojo, kakashimaru, kamaimori, kamakurashi, momoguruma, yuokegame
from evo_build import andokojo2, kamaimori2, kamakurashi2
from evo2_build import dongurin2, kagitcho2, kakashimaru2, kozenigani2, momoguruma2, yuokegame2
from mirror_build import kagamijika, wasureris
from star_build import hoshimoguri, hoshimoguri2, yozorayagi, yozorayagi2
from wasure_build import wasure, wasure2, wasurete

CAST = [wasureris, kagamijika, yozorayagi, yozorayagi2, hoshimoguri, hoshimoguri2, kakashimaru2, momoguruma2, yuokegame2, dongurin2, kozenigani2, kagitcho2, kamaimori2, kamakurashi2, andokojo2, iwato, kakegane, kamakurashi, andokojo, yuokegame, kamaimori, momoguruma, kakashimaru, chochiko, chochiko2, chochiko3, kasakura, kasakura2, kasakura3, haniusa, haniusa2, haniusa3, kazekomori, kazekomori2, denchi, denchi2, karebaku, karebaku2, dongurin, kozenigani, kakiguma, kakiguma2, kagitcho, gouga, suiryu, rengesou, tensei, shamo, sagi, raizuku, fubuki, yata, houou, hizan, koga, itoguri, hizuchi, quadra, kazenushi, wasure, wasure2, wasurete, enten, enten2, touten, touten2, kouten, kouten2]


MOUTH = {"iwato": ((-1.2, -1.60, .70), (1.2, .10, 1.45))}              # 大きく開く口の場所


def seen(P, N, T):
    """外から見える三角形だけ残す。よろいの下の体など、どの向きから見ても隠れている面は書き出さない（見た目は同じまま、軽くする）"""
    k = np.arange(72) + .5
    z = 1 - k / 72 * 1.55                                                # 真下に近い向きからは見ない
    a = k * np.pi * (3 - 5 ** .5)
    D = np.c_[np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z][np.random.default_rng(1).permutation(72)]
    b = BVHTree.FromPolygons(P.tolist(), T.tolist())
    dirs = [tuple(d) for d in D]
    C = P[T].mean(1)
    cn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    cn /= np.maximum(np.linalg.norm(cn, axis=1, keepdims=True), 1e-12)

    def open_(Q, M):
        F = (M @ D.T) > -.12
        r = np.zeros(len(Q), bool)
        for i, (q, f) in enumerate(zip((Q + M * .0012).tolist(), F)):
            for j in np.flatnonzero(f):
                if b.ray_cast(q, dirs[j])[0] is None:
                    r[i] = True
                    break
        return r
    v = open_(P, N)
    keep = v[T].any(1)
    rest = np.flatnonzero(~keep)
    keep[rest] = open_(C[rest], cn[rest])
    for _ in range(1):                                                   # 念のため、見える面のとなりも1周ぶん残す
        near = np.zeros(len(P), bool)
        near[T[keep]] = True
        keep |= near[T].any(1)
    return T[keep]


def main(path_):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    one = path_.endswith(".glb")
    def fresh():
        w = Writer()
        return w, w.material("toon", pbrMetallicRoughness={"metallicFactor": 0, "roughnessFactor": 1})
    w, mat = fresh()
    def add(name, chunks):
        PP, NN, TT, CC, o = [], [], [], [], 0
        for P, N, T, col, line in chunks:
            if not len(T):
                continue
            PP.append(P); NN.append(N); TT.append(T + o); CC.append(np.c_[np.broadcast_to(lin(np.asarray(col)), (len(P), 3)), np.full(len(P), line)])
            o += len(P)
        if not PP:                                                       # うかぶ小物のない子
            return
        P, N, T, C = map(np.vstack, (PP, NN, TT, CC))
        n0 = len(T)
        if n0 > 1000:
            T0, T = T, seen(P, N, T)
            if name in MOUTH:                                            # 口の中は、あけた時に見えるので残す
                lo, hi = np.array(MOUTH[name])
                M = P[T0].mean(1)
                T = np.unique(np.vstack([T, T0[((M > lo) & (M < hi)).all(1)]]), axis=0)
        u, inv = np.unique(T, return_inverse=True)                      # 使っていない頂点を捨てる
        w.j["meshes"].append({"name": name, "primitives": [w.prim(P[u], N[u], inv.reshape(-1, 3), mat, C[u], small=True)]})
        w.j["scenes"][0]["nodes"].append(w.node(name=name, scale=[SPAN] * 3, mesh=len(w.j["meshes"]) - 1))
        print(name, "三角形", len(T), f"（もと {n0}）", "高さ", round(P[u][:, 2].max(), 2))
    for f in [f for f in CAST if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]]:   # 名前を足すと、その子だけ作る（試し用）
        if not one and w.j["meshes"]:
            w.save(f"{path_}/{last}.glb")
            rig(f"{path_}/{last}.glb")
            w, mat = fresh()
        last = f.__name__
        got = f()
        if isinstance(got, dict):                                        # 見本の作り方: 色ごとの面が、もとの丸みの陰影を分け合う
            for name, ps in got.items():
                full = {}
                for P, T, *_ in (q for q in ps if len(q) == 4):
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
                add(name, [(q[0], q[4] if len(q) > 4 else N[id(q[0])], *q[1:4]) for q in ps])           # 5つ目があれば、面ごとの向き
            continue
        out = []
        for p in got:
            P, T = p["P"], p["T"]
            if len(T) > 900:                                             # 大きい部品だけ、丸みを残して間引く
                P, T = bl_apply(bl_mesh(P, T), ("DECIMATE", {"ratio": .75}))
            if np.einsum("ij,ij->i", P[T[:, 0]] - P.mean(0), np.cross(P[T[:, 1]] - P.mean(0), P[T[:, 2]] - P.mean(0))).sum() < 0:
                T = T[:, ::-1]
            out.append((P, vnormals(P, T), T, p["col"], p["line"]))
        add(f.__name__, out)
    w.save(path_ if one else f"{path_}/{last}.glb")
    if not one:
        rig(f"{path_}/{last}.glb")


if __name__ == "__main__":
    main(sys.argv[1])
