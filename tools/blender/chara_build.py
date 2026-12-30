"""VRoid Studioの土台（作者のVRM）から、ゲーム用の人型キャラを作る。
使い方: python chara_build.py 土台.vrm 出力フォルダ [名前...]
土台から使うもの: 顔・耳・首・手の形と骨の考え方。髪・服・装備・目の絵はここで作る。"""
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from chara_face import draw_face  # noqa: E402
from chara_parts import CAST, make_parts  # noqa: E402
from geo import A, nrm, sm  # noqa: E402
from glb import Glb, Writer, to_y, to_z  # noqa: E402

# ---------------------------------------------------------------- 骨（約4.3頭身に組み直した位置）
J = {
    "Hips": (None, (0, 0, .720)), "Spine": ("Hips", (0, 0, .775)), "Spine1": ("Spine", (0, 0, .850)), "Spine2": ("Spine1", (0, 0, .925)),
    "Neck": ("Spine2", (0, .012, 1.055)), "Head": ("Neck", (0, .012, 1.150)),
    "Keys": ("Hips", (.086, -.100, .752)),          # 腰の鍵束。歩くと揺れる
}
for s, n in ((1, "Left"), (-1, "Right")):
    J.update({f"{n}Shoulder": ("Spine2", (.022 * s, .010, 1.010)), f"{n}Arm": (f"{n}Shoulder", (.104 * s, .010, 1.000)),
              f"{n}ForeArm": (f"{n}Arm", (.262 * s, .010, 1.000)), f"{n}Hand": (f"{n}ForeArm", (.418 * s, .010, 1.000)),
              f"{n}UpLeg": ("Hips", (.058 * s, 0, .690)), f"{n}Leg": (f"{n}UpLeg", (.060 * s, .004, .395)),
              f"{n}Foot": (f"{n}Leg", (.062 * s, .014, .085)), f"{n}ToeBase": (f"{n}Foot", (.064 * s, -.075, .028))})
NAMES = list(J)
IDX = {n: i for i, n in enumerate(NAMES)}
POS = {n: A(p, float) for n, (_, p) in J.items()}
HEAD_K = A([1.16, 1.16, 1.16])           # 顔がつぶれないよう、縦・横・奥行きは必ず同じ倍率にする
HAND_K = 1.12


# ---------------------------------------------------------------- 土台の読み込み
def load_base(path):
    g = Glb(path)
    sk = g.j["skins"][0]
    ib = g.acc(sk["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
    names = [g.j["nodes"][i]["name"] for i in sk["joints"]]
    bind = {n: to_z(np.linalg.inv(m)[:3, 3]) for n, m in zip(names, ib)}
    out = {"bind": bind}

    def prim(mesh, k, morph=None):
        p = g.j["meshes"][mesh]["primitives"][k]
        P = to_z(g.acc(p["attributes"]["POSITION"]).astype(float))
        for i, w in (morph or {}).items():
            P = P + w * to_z(g.acc(p["targets"][i]["POSITION"]).astype(float))
        T = g.acc(p["indices"]).reshape(-1, 3).astype(int)
        jn, wt = g.acc(p["attributes"]["JOINTS_0"]).astype(int), g.acc(p["attributes"]["WEIGHTS_0"]).astype(float)
        return P, T, jn, wt, names
    out["face"] = prim(0, 3, {13: 1.0})          # 13 = 目を閉じた形。目は上に描くので穴をふさぐ
    out["body"] = prim(1, 0)
    return out


def head_map(b, p):
    q = POS["Head"] + (p - b["bind"]["J_Bip_C_Head"]) * HEAD_K
    x, y, z = q[..., 0].copy(), q[..., 1], q[..., 2].copy()
    low = sm(1.160, 1.105, z) * sm(.0, -.05, y)
    q[..., 0] = x * (1 + .15 * low + .035 * np.exp(-((z - 1.175) / .030) ** 2) * sm(.02, -.04, y))      # あご先とほおを丸く。顔の縦横比は変えない
    q[..., 1] = y + .016 * sm(1.112, 1.084, z) * sm(-.03, -.07, y)                                      # 横から見たあご先も、角を落として丸く
    q[..., 2] = z + .005 * low * np.exp(-(x / .026) ** 2)                                             # とがったあごの先端だけ引っこめる
    return q


def compact(P, T, *extra):
    u, inv = np.unique(T, return_inverse=True)
    return (P[u], inv.reshape(-1, 3), *[e[u] for e in extra])


def weld(P, T, tol=1e-4):
    k = np.round(P / tol).astype(np.int64)
    _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    T = inv.reshape(-1)[T]
    T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    return P[first], T, first


def vnormals(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    n = np.zeros_like(P)
    for k in range(3):
        np.add.at(n, T[:, k], f)
    return nrm(n)


def bl_mesh(P, T):
    me = bpy.data.meshes.new("m")
    me.from_pydata(P.tolist(), [], T.tolist())
    ob = bpy.data.objects.new("m", me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def bl_apply(ob, *mods):
    """Blenderの細分化・間引きをかけて三角形で返す"""
    for kind, kw in mods:
        m = ob.modifiers.new(kind, kind)
        for k, v in kw.items():
            setattr(m, k, v)
    ob.modifiers.new("tri", "TRIANGULATE")
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    P = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", P)
    T = np.empty(len(me.polygons) * 3, int)
    me.polygons.foreach_get("vertices", T)
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob)
    return P.reshape(-1, 3), T.reshape(-1, 3)


def base_skin(b, fine=False):
    """顔・頭・首・手。[(P, T, tag)]"""
    out = []
    P, T, *_ = b["face"]
    P, T, _ = weld(*compact(P, T))
    P = head_map(b, P)
    if fine:                                                       # 近くで見る顔は間引かず、ほお・あごの線を細かくしてならす
        P, T = bl_apply(bl_mesh(P, T), ("SUBSURF", {"levels": 1, "render_levels": 1}), ("SMOOTH", {"factor": .5, "iterations": 3}))
        P, T = bl_apply(bl_mesh(P, T), ("DECIMATE", {"ratio": min(1, 3400 / len(T)), "use_symmetry": True, "symmetry_axis": "X"}))
    else:
        P, T = bl_apply(bl_mesh(P, T), ("DECIMATE", {"ratio": .42, "use_symmetry": True, "symmetry_axis": "X"}))
    out.append((P, T, "face"))
    P, T, jn, wt, names = b["body"]
    c = P[T].mean(1)
    Q, U, _ = weld(*compact(P, T[(c[:, 2] > 1.195) & (np.abs(c[:, 0]) < .075)]))              # 首と後頭部
    k = sm(1.225, 1.285, Q[:, 2])[:, None]
    neck = POS["Neck"] + (Q - b["bind"]["J_Bip_C_Neck"]) * [.92, .92, 1.0]
    hd = head_map(b, Q)
    c0 = A([0, .0, 1.270])
    hd = c0 + (hd - c0) * (1 - .09 * sm(1.17, 1.24, hd[:, 2:3]))      # 頭の骨は髪の下に収める
    Q2, U2 = bl_apply(bl_mesh(neck * (1 - k) + hd * k, U), ("DECIMATE", {"ratio": .45}))
    out.append((Q2, U2, "neck"))
    # 手: 指を軽く曲げてから、大きめにする
    B = b["bind"]
    for s, side in ((1, "L"), (-1, "R")):
        sel = T[(c[:, 0] * s > .468)]
        Q, U, jj, ww = compact(P, sel, jn, wt)
        acc = np.zeros_like(Q)
        W = np.zeros(len(Q))
        for col in range(4):
            for ji in np.unique(jj[:, col]):
                m = (jj[:, col] == ji) & (ww[:, col] > 0)
                if not m.any():
                    continue
                q, nm = Q[m].copy(), names[ji]
                for f, ang in (("Index", (22, 30, 22)), ("Middle", (28, 36, 26)), ("Ring", (34, 40, 28)), ("Little", (38, 42, 30)), ("Thumb", (0, 14, 16))):
                    if f"J_Bip_{side}_{f}" in nm:
                        for lv in range(int(nm[-1]), 0, -1):       # 先の関節から順に曲げる
                            a = np.radians(ang[lv - 1]) * s
                            o = B[f"J_Bip_{side}_{f}{lv}"]
                            r = q - o
                            q = o + np.stack([r[:, 0] * np.cos(a) + r[:, 2] * np.sin(a), r[:, 1], -r[:, 0] * np.sin(a) + r[:, 2] * np.cos(a)], 1)
                acc[m] += q * ww[m, col:col + 1]
                W[m] += ww[m, col]
        Q = acc / W[:, None]
        Q, U, _ = weld(Q, U)
        Q = POS[("Left" if s > 0 else "Right") + "Hand"] + (Q - B[f"J_Bip_{side}_Hand"]) * HAND_K
        Q, U = bl_apply(bl_mesh(Q, U), ("DECIMATE", {"ratio": .42}))
        out.append((Q, U, f"hand{s}"))
    return out


def cut(P, N, T, v):
    """v=0 の線で面を切り分け、色の境目をなめらかな線にする。(頂点, 法線, 内側の面, 外側の面)"""
    v = np.where(np.abs(v) < 1e-5, 1e-5, v)
    P, N, inn, out, memo = list(P), list(N), [], [], {}

    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in memo:
            memo[k] = len(P)
            t = v[a] / (v[a] - v[b])
            P.append(P[a] * (1 - t) + P[b] * t)
            N.append(nrm(N[a] * (1 - t) + N[b] * t))
        return memo[k]
    for t in T:
        s = v[t] < 0
        if s.all() or not s.any():
            (inn if s.all() else out).append(t)
            continue
        i = int(np.argmax(s)) if s.sum() == 1 else int(np.argmin(s))      # ひとつだけ反対側にある頂点
        a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
        ab, ac = mid(a, b), mid(a, c)
        one, two = (inn, out) if s.sum() == 1 else (out, inn)
        one.append([a, ab, ac])
        two += [[ab, b, c], [ab, c, ac]]
    return A(P), A(N), A(inn).reshape(-1, 3).astype(int), A(out).reshape(-1, 3).astype(int)


# ---------------------------------------------------------------- 骨への重み
def weights(tag, p):
    n = len(p)
    W = np.zeros((n, len(NAMES)))
    one = np.ones(n)

    def add(name, w):
        W[:, IDX[name]] += w

    def chain(names, zs, v, h):
        """v の値に沿って骨をつなぐ。zs は境目"""
        lo = one.copy()
        for a, z in zip(names[1:], zs):
            t = sm(z - h, z + h, v)
            add(names[names.index(a) - 1], lo * (1 - t))
            lo = lo * t
        add(names[-1], lo)
    s = -1 if tag.endswith("-1") else 1
    S, base = ("Left" if s > 0 else "Right"), tag.rstrip("-1")
    if base in ("face", "head", "hair"):
        add("Head", one)
    elif base == "neck":
        chain(["Spine2", "Neck", "Head"], [1.045, 1.115], p[:, 2], .03)
    elif base == "keys":
        add("Keys", one)
    elif base == "hand":
        add(S + "Hand", one)
    elif base == "chest":
        add("Spine2", one)
    elif base == "belt":
        add("Spine", one)
    elif base == "arm":
        x = p[:, 0] * s
        chain([S + "Shoulder", S + "Arm", S + "ForeArm", S + "Hand"], [.098, .262, .418], x, .026)
    elif base == "pad":
        add(S + "Arm", one * .55)
        add(S + "Shoulder", one * .45)
    elif base == "leg":
        chain([S + "Foot", S + "Leg", S + "UpLeg", "Hips"], [.098, .395, .715], p[:, 2], .030)
    elif base == "foot":
        t = sm(-.055, -.090, p[:, 1])
        add(S + "Foot", 1 - t)
        add(S + "ToeBase", t)
    elif base in ("body", "skirt"):
        z = p[:, 2]
        low = sm(.700, .560, z) * .80
        r = sm(-.05, .05, p[:, 0])
        up = one * (1 - low)
        add("LeftUpLeg", low * r)
        add("RightUpLeg", low * (1 - r))
        lo = up
        for a, b_, zz in (("Hips", "Spine", .765), ("Spine", "Spine1", .850), ("Spine1", "Spine2", .925)):
            t = sm(zz - .035, zz + .035, z)
            add(a, lo * (1 - t))
            lo = lo * t
        add("Spine2", lo)
    else:
        raise KeyError(tag)
    o = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, o, 1)
    return o, w / w.sum(1, keepdims=True)


# ---------------------------------------------------------------- 仮の動き（Mixamoの動きが来たら差し替える）
def qx(a, ax):
    a = np.radians(a) / 2
    q = np.zeros((*np.shape(a), 4))
    q[..., "xyz".index(ax)], q[..., 3] = np.sin(a), np.cos(a)
    return q


def qm(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0)
    bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def clips():
    def mk(name, T, n, f):
        t = np.linspace(0, T, n)
        rot, loc = f(2 * np.pi * t / T, t)
        full = {}
        for k, v in rot.items():
            q = np.zeros((n, 4))
            q[:, 3] = 1
            for ax, a in v:
                q = qm(q, qx(np.broadcast_to(a, (n,)).astype(float), ax))
            full[k] = q
        return name, t, full, {k: np.broadcast_to(np.stack([np.broadcast_to(c, (n,)) for c in v], 1), (n, 3)) for k, v in loc.items()}

    def arms(down, swing_l, swing_r, el, er):
        return {"LeftArm": [("x", swing_l), ("y", down)], "RightArm": [("x", swing_r), ("y", -np.asarray(down))],
                "LeftForeArm": [("z", -np.asarray(el))], "RightForeArm": [("z", er)]}
    s, c = np.sin, np.cos

    def idle(p, t):
        r = arms(68 + 1.5 * s(p), 3 * s(p), 3 * s(p), 16 + 2 * s(p), 16 + 2 * s(p))
        r |= {"Spine1": [("x", 1.2 * s(p))], "Head": [("x", -1.2 * s(p - .4)), ("z", 2 * s(p))], "Hips": [("z", 0)],
              "LeftUpLeg": [("y", -4), ("x", 0)], "RightUpLeg": [("y", 4)], "LeftFoot": [("y", 4), ("z", 9)], "RightFoot": [("y", -4), ("z", -9)],
              "Keys": [("x", 2 * s(p))]}
        return r, {"Hips": (0 * p, 0 * p, .003 * s(p) - .003)}

    def gait(A_leg, A_arm, bend, lean, bob, knee, el):
        def f(p, t):
            L, R = s(p), s(p + np.pi)
            kl, kr = knee * np.clip(c(p), 0, 1) ** 1.3 + 6, knee * np.clip(-c(p), 0, 1) ** 1.3 + 6   # 前へ運ぶ脚のひざを曲げる
            r = arms(74 - bend * .12, A_arm * L, A_arm * R, el + 8 * R, el + 8 * L)
            # 脚が前へ出るのは x 軸の負の回転
            hl, hr = -A_leg * L, -A_leg * R
            r |= {"LeftUpLeg": [("x", hl - 6)], "RightUpLeg": [("x", hr - 6)],
                  "LeftLeg": [("x", kl)], "RightLeg": [("x", kr)],
                  "LeftFoot": [("x", -hl * .3 - kl * .2)], "RightFoot": [("x", -hr * .3 - kr * .2)],
                  "Spine": [("x", lean), ("z", -5 * L)], "Spine2": [("z", 9 * L)], "Head": [("x", -lean * .8), ("z", -5 * L)], "Hips": [("z", 5 * L)],
                  "Keys": [("x", -(14 + lean * 2.4) + 7 * s(p - .6)), ("y", 6 * s(2 * p))]}
            return r, {"Hips": (0 * p, 0 * p, bob * np.abs(c(p)) - bob * .7)}
        return f

    def ring(u, keys):                                         # くり返す要の姿勢を、なめらかな曲線でつなぐ
        k, v = np.array([x[0] for x in keys]), np.array([x[1] for x in keys], float)
        k, v = np.r_[k - 1, k, k + 1], np.tile(v, 3)
        m = np.gradient(v, k)
        u = np.mod(u, 1)
        i = np.searchsorted(k, u, "right") - 1
        h = k[i + 1] - k[i]
        x = (u - k[i]) / h
        return (2 * x**3 - 3 * x**2 + 1) * v[i] + (x**3 - 2 * x**2 + x) * h * m[i] + (3 * x**2 - 2 * x**3) * v[i + 1] + (x**3 - x**2) * h * m[i + 1]

    def run(p, t):
        # 走り: 0=着地 .12=ふみこみ .27=つま先でける .27〜.50=両足が宙に浮く。反対の脚は半周ずらす
        THIGH = [(0, 42), (.12, 26), (.27, -36), (.40, -30), (.54, 14), (.70, 64), (.82, 70), (.92, 56)]   # ももを前へ上げる角度
        KNEE = [(0, 22), (.12, 62), (.27, 12), (.40, 78), (.54, 122), (.70, 100), (.82, 62), (.92, 30)]
        FOOT = [(0, -4), (.12, 22), (.27, -36), (.40, -40), (.54, -20), (.74, 4), (.92, 4)]                # 足首。負でつま先をのばす
        ARM = [(0, -40), (.25, 46), (.40, 54), (.60, 8), (.78, -76), (.90, -72)]                          # 同じ側の腕は、脚と逆。正で前
        ELBOW = [(0, 84), (.30, 112), (.60, 92), (.82, 72)]
        u = np.mod(p / (2 * np.pi), 1)
        hip, low, r = 6.0, [], {}
        for side, o in (("Left", 0), ("Right", .5)):
            a, k, f = ring(u + o, THIGH), ring(u + o, KNEE), ring(u + o, FOOT)
            sg = 1 if side == "Left" else -1
            r[side + "UpLeg"], r[side + "Leg"], r[side + "Foot"] = [("x", -a - hip)], [("x", k)], [("x", -f)]
            w = ring(u + o, ARM)
            r[side + "Arm"] = [("z", sg * 10 * s(np.radians(w))), ("x", -w), ("y", sg * (54 + 8 * s(np.radians(w))))]   # 後ろから見ても腕の振りが分かるよう、ひじを外へ開く
            r[side + "ForeArm"] = [("z", -sg * ring(u + o, ELBOW))]
            # 足うらのいちばん低い所（腰から）。かかと・つま先・足首の3点で見る
            th, kn, ft = np.radians(-a), np.radians(-a + k), np.radians(-a + k - f)
            ank = -(POS["LeftUpLeg"][2] - POS["LeftLeg"][2]) * c(th) - (POS["LeftLeg"][2] - POS["LeftFoot"][2]) * c(kn)
            low.append(np.min([ank + y * s(ft) - .097 * c(ft) for y in (.045, -.03, -.105)], 0))
        # 腰の高さ: 着いている間は足うらが地面にふれ、離れたら山なりに跳ぶ
        def ground(v):
            return np.interp(v, u[:-1], -low[0][:-1])
        h, OFF = np.mod(u, .5), .27
        x = np.clip((h - OFF) / (.5 - OFF), 0, 1)
        air = ground(OFF) * (1 - x) + ground(0) * x + 4 * .13 * x * (1 - x)
        z = np.where(h <= OFF, ground(h), air) - POS["LeftUpLeg"][2]
        z = np.convolve(np.r_[z[-4:-1], z, z[1:4]], np.array([1, 2, 3, 4, 3, 2, 1]) / 16, "valid")          # 着地の角をやわらげる
        tw, bob = c(2 * np.pi * (u - .85)), c(4 * np.pi * (u - .12))                                       # 左ももが前の時に +1
        r |= {"Hips": [("x", hip), ("z", -9 * tw), ("y", 3 * s(p))], "Spine": [("x", 8 + 3 * bob), ("z", 8 * tw), ("y", -3 * tw)], "Spine1": [("x", 8), ("z", 11 * tw), ("y", -3 * tw)], "Spine2": [("x", 5), ("z", 11 * tw), ("y", -3 * tw)],
              "Neck": [("x", -5)], "Head": [("x", -13 - 3 * bob), ("z", -20 * tw), ("y", 6 * tw)], "Keys": [("x", -34 + 16 * s(2 * p)), ("y", 9 * s(p))]}
        return r, {"Hips": (0 * p, 0 * p, z)}

    def talk(p, t):
        r, l = idle(p, t)
        r["RightArm"] = [("x", -22 + 6 * s(2 * p)), ("y", -58)]
        r["RightForeArm"] = [("z", 78 + 14 * s(2 * p))]
        r["Head"] = [("x", 4 * s(2 * p)), ("z", 3 * s(p))]
        return r, l

    def cheer(p, t):
        k = np.sin(np.clip(p / 2, 0, np.pi))
        r = arms(68 - 120 * sm(0, .5, k), 0 * p, 0 * p, 20 + 30 * k, 20 + 30 * k)
        r |= {"LeftLeg": [("x", 10 * k)], "RightLeg": [("x", 10 * k)], "Head": [("x", -8 * k)]}
        return r, {"Hips": (0 * p, 0 * p, .10 * np.abs(s(p)))}
    def call(p, t):                                             # 指揮: 右手を前へ突き出し、鍵をひねる
        k = sm(0, .22, t) * (1 - sm(.62, .85, t))
        r, l = idle(0 * p, t)
        r["RightArm"] = [("z", 84 * k), ("y", -(68 - 60 * k))]
        r["RightForeArm"] = [("z", 16 * (1 - k)), ("x", -80 * sm(.26, .48, t) * k)]
        r["Spine1"], r["Head"] = [("z", 10 * k)], [("z", -10 * k), ("x", -3 * k)]
        return r, l
    return [mk("call", .85, 18, call), mk("idle", 3.0, 13, idle), mk("walk", .82, 17, gait(27, 24, 12, 2, .020, 42, 24)), mk("run", .50, 33, run),
            mk("talk", 2.4, 17, talk), mk("cheer", 1.1, 15, cheer)]


# ---------------------------------------------------------------- 組み立て
def lin(c):
    c = np.asarray(c, float)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def build(name, cfg, base, outdir):
    chunks = []                                                    # P, N, T, 色(rgb)+線, tag
    skin = cfg["skin"]
    for P, T, tag in base_skin(base, cfg.get("fine", False)):
        N = vnormals(P, T)
        if tag == "face":                                          # 顔の影をきれいに見せるため、法線をなめらかな丸に寄せる
            c = A([0, .010, POS["Head"][2] + .12])
            k = (sm(-.02, -.075, P[:, 1]) * .82)[:, None]
            k = k * (1 - sm(.62, .92, -N[:, 2:3]) * sm(1.125, 1.100, P[:, 2:3]))                    # あごの下は元の向きのまま。輪郭線がきれいに出る
            lips = (np.abs(P[:, 0]) < .055) & (P[:, 2] > 1.108) & (P[:, 2] < 1.162) & (P[:, 1] < -.05)
            k[lips] = 1                                            # くちびるの凹みに影の線を出さない
            N = nrm(N * (1 - k) + nrm((P - c) * [.9, 1, .16]) * k)   # 口もとが影で黒ずまないよう、下向きを弱める
        w = {"face": 1.15, "neck": .55}.get(tag, .72)
        lw = np.full(len(P), w)
        if tag == "face":                                          # 口の内側の線は出さない（口は絵で描く）
            lw[lips] = 0
            lw[(np.abs(P[:, 0]) < .022) & (np.abs(P[:, 2] - 1.180) < .024) & (P[:, 1] < -.10)] = .25   # 鼻先の線は細く
        chunks.append((P, N, T, np.c_[np.tile(skin, (len(P), 1)), lw], tag))
    face_P, face_T = chunks[0][0], chunks[0][2]
    for part in make_parts(cfg):
        P, T = part["P"], part["T"]
        if part.get("sub"):
            P, T = bl_apply(bl_mesh(P, T), ("SUBSURF", {"levels": part["sub"], "render_levels": part["sub"]}))
        N = part.get("N") if part.get("N") is not None else vnormals(P, T)
        if part.get("round"):                                      # 陰影だけ、大きな丸みに寄せる
            c, k = part["round"]
            m0 = P.mean(0)
            if np.einsum("ij,ij->i", P[T[:, 0]] - m0, np.cross(P[T[:, 1]] - m0, P[T[:, 2]] - m0)).sum() < 0:
                T, N = T[:, ::-1], -N
            N = nrm(N * (1 - k) + nrm(P - c) * k)
        col = part["col"]
        if part.get("split"):                                      # 色の境目で面を切り分ける
            v, col2 = part["split"]
            P, N, t1, t2 = cut(P, N, T, v)
            T = np.vstack([t2, t1 + len(P)])
            col = np.vstack([np.tile(col, (len(P), 1)), np.tile(col2, (len(P), 1))])
            P, N = np.vstack([P, P]), np.vstack([N, N])
            u, inv = np.unique(T, return_inverse=True)
            P, N, col, T = P[u], N[u], col[u], inv.reshape(-1, 3)
        if callable(col):                                          # 色の境目をにじませない: 面ごとに塗り、頂点を分ける
            mid = P[T].mean(1)
            if not part.get("sub"):                                # 四角2枚の三角は同じ色にする
                h = part["quads"]
                mid[0:2 * h:2] = mid[1:2 * h:2] = (mid[0:2 * h:2] + mid[1:2 * h:2]) / 2
            tc = np.round(col(mid), 4)
            key = np.unique(tc, axis=0, return_inverse=True)[1].reshape(-1)
            code = T * 64 + key[:, None]
            u, inv = np.unique(code, return_inverse=True)
            vc = np.zeros((len(u), 3))
            vc[inv.reshape(-1)] = np.repeat(tc, 3, 0)
            P, N, T, col = P[u // 64], N[u // 64], inv.reshape(-1, 3), vc
        col = np.broadcast_to(col, (len(P), 3))
        chunks.append((P, N, T, np.c_[col, np.full(len(P), part.get("line", 1.0))], part["tag"]))

    # 面の向きを外向きにそろえる（閉じた形だけ）
    fixed = []
    for P, N, T, C, tag in chunks:
        a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
        if tag not in ("face", "neck") and not tag.startswith("hand") and np.einsum("ij,ij->i", a - P.mean(0), np.cross(b - P.mean(0), c - P.mean(0))).sum() < 0:
            T, N = T[:, ::-1], -N
        fixed.append((P, N, T, C, tag))
    # まとめて1メッシュに
    o, PP, NN, TT, CC, JJ, WW = 0, [], [], [], [], [], []
    for P, N, T, C, tag in fixed:
        j, w = weights(tag, P)
        PP.append(P); NN.append(N); TT.append(T + o); CC.append(np.c_[lin(C[:, :3]), C[:, 3]]); JJ.append(j); WW.append(w)
        o += len(P)
    P, N, T, C, Jn, W = map(np.vstack, (PP, NN, TT, CC, JJ, WW))
    scale = cfg.get("scale", 1.0)
    drop = np.zeros(len(NAMES))                                    # 首を短く見せる
    drop[IDX["Head"]], drop[IDX["Neck"]] = .024, .006
    P[:, 2] -= (W * drop[Jn]).sum(1)
    pos = {n: POS[n] - [0, 0, drop[IDX[n]]] for n in NAMES}

    # 顔の絵を貼る面: 正面から顔に当てて沿わせる
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons(face_P.tolist(), face_T.tolist())
    half, zc = .125, POS["Head"][2] + .065
    m = 17
    u = np.linspace(-1, 1, m)
    grid, ok = np.zeros((m, m, 3)), np.zeros((m, m), bool)
    for a in range(m):
        for b in range(m):
            x, z = u[b] * half, zc + u[a] * half
            h = bvh.ray_cast((x, -1, z), (0, 1, 0))
            if h[0] is not None and h[0][1] < -.005:
                grid[a, b], ok[a, b] = (x, h[0][1], z), True
    gy = np.where(ok, grid[..., 1], 1.0)                           # くちびるなどの凹みに絵が埋まらないよう、手前の面に合わせる
    pad = np.pad(gy, 1, mode="edge")
    near = np.min([pad[1 + i:m + 1 + i, 1 + j:m + 1 + j] for i, j in ((0, 0), (1, 0), (-1, 0))], 0)
    grid[..., 1] = np.minimum(gy, near + .004) - .0022
    fp, ft, idx = [], [], -np.ones((m, m), int)
    for a in range(m):
        for b in range(m):
            if ok[a, b]:
                idx[a, b] = len(fp)
                fp.append((*grid[a, b], (u[b] + 1) / 4, (1 - u[a]) / 4))
    for a in range(m - 1):
        for b in range(m - 1):
            q = [idx[a, b], idx[a, b + 1], idx[a + 1, b + 1], idx[a + 1, b]]
            if min(q) >= 0:
                ft += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    fp = np.array(fp)
    fp[:, 2] -= drop[IDX["Head"]]

    w = Writer()
    body = w.material("toon", pbrMetallicRoughness={"metallicFactor": 0, "roughnessFactor": 1}, doubleSided=False)
    tex = w.image(draw_face(cfg["face"]))
    fmat = w.material("face", pbrMetallicRoughness={"baseColorTexture": {"index": tex}, "metallicFactor": 0, "roughnessFactor": 1}, alphaMode="BLEND")
    fj = np.zeros((len(fp), 4), int)
    fj[:, 0] = IDX["Head"]
    fw = np.zeros((len(fp), 4))
    fw[:, 0] = 1
    w.j["meshes"] = [{"name": "body", "primitives": [w.prim(P, N, T, body, C, None, Jn, W)]},
                     {"name": "facepaint", "primitives": [w.prim(fp[:, :3], np.tile([0, -1.0, 0], (len(fp), 1)), ft, fmat, None, fp[:, 3:], fj, fw)]}]
    ids = {}
    for n, (par, p) in J.items():
        rel = pos[n] - (pos[par] if par else 0)
        ids[n] = w.node(name="mixamorig:" + n, translation=[float(x) for x in to_y(rel)])
        if par:
            w.j["nodes"][ids[par]].setdefault("children", []).append(ids[n])
    ibm = np.stack([np.eye(4, dtype=np.float32)] * len(NAMES))
    for i, n in enumerate(NAMES):
        ibm[i, :3, 3] = -to_y(pos[n])
    w.j["skins"] = [{"joints": [ids[n] for n in NAMES], "skeleton": ids["Hips"], "inverseBindMatrices": w.acc(ibm.transpose(0, 2, 1).reshape(-1, 16), "MAT4")}]
    n1, n2 = w.node(name="body", mesh=0, skin=0), w.node(name="facepaint", mesh=1, skin=0)
    root = w.node(name=name, children=[ids["Hips"], n1, n2], scale=[scale] * 3)
    w.j["scenes"][0]["nodes"] = [root]
    if cfg.get("anim"):
        for cname, t, rot, loc in clips():
            ti = w.acc(t.astype(np.float32), "SCALAR")
            an = {"name": cname, "samplers": [], "channels": []}
            for n in NAMES:                                          # 全部の骨に鍵を打ち、動きの切り替えで姿勢が残らないようにする
                q = rot.get(n, np.tile([0, 0, 0, 1.0], (len(t), 1)))
                q = np.c_[q[:, 0], q[:, 2], -q[:, 1], q[:, 3]]
                an["samplers"].append({"input": ti, "output": w.acc(q.astype(np.float32), "VEC4"), "interpolation": "LINEAR"})
                an["channels"].append({"sampler": len(an["samplers"]) - 1, "target": {"node": ids[n], "path": "rotation"}})
            for n, v in loc.items():
                an["samplers"].append({"input": ti, "output": w.acc(to_y(v + POS[n]).astype(np.float32), "VEC3"), "interpolation": "LINEAR"})
                an["channels"].append({"sampler": len(an["samplers"]) - 1, "target": {"node": ids[n], "path": "translation"}})
            w.j["animations"].append(an)
    path = Path(outdir) / f"{name}.glb"
    w.save(path)
    print(f"{name}: 三角形 {len(T) + len(ft)}  {path.stat().st_size // 1024}KB  高さ {P[:, 2].max():.2f}")


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = load_base(sys.argv[1])
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for nm in sys.argv[3:] or [n for n in CAST if n != "hero_tpose"]:
        build(nm, CAST[nm], base, out)
