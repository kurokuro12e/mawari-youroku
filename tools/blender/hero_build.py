"""主人公を組み立て、質感を焼き、骨と動きを付けて書き出す。

使い方:  python tools/blender/hero_build.py [--size 2048] [--fast]
出力:    public/models/hero.glb, hero_far.glb / tools/blender/out/hero_tpose.fbx と hero_tpose_obj.zip（Mixamoへ渡すTポーズ・骨なし版）
"""
import sys, os, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Matrix, Vector, Quaternion
from geo import *
import hero_shape as H
import hero_paint as PT

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "public", "models")
WORK = os.path.join(ROOT, "work")
FAST = "--fast" in sys.argv
SIZE = int(sys.argv[sys.argv.index("--size") + 1]) if "--size" in sys.argv else (1024 if FAST else 2048)
for d in (OUT, WORK, os.path.join(HERE, "out")):
    os.makedirs(d, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection
B = "mixamorig:"

# ------------------------------------------------------------ 骨
def arm_at(s, t):
    o, d = H.arm_frame(s)
    return o + d * t


BONES = {}
def bone(n, h, t, par=None):
    BONES[n] = (np.asarray(h, float), np.asarray(t, float), par)


bone("Hips", [0, .005, .235], [0, .005, .280])
bone("Spine", [0, .005, .280], [0, .005, .325], "Hips")
bone("Spine1", [0, .005, .325], [0, .006, .372], "Spine")
bone("Spine2", [0, .006, .372], [0, .008, .448], "Spine1")
bone("Neck", [0, .008, .448], [0, .008, .510], "Spine2")
bone("Head", [0, .008, .510], [0, .008, .936], "Neck")
for s, n in ((1, "Left"), (-1, "Right")):
    x = s * H.LEG_X
    bone(n + "Shoulder", [s * .022, .006, .430], arm_at(s, 0), "Spine2")
    bone(n + "Arm", arm_at(s, 0), arm_at(s, .095), n + "Shoulder")
    bone(n + "ForeArm", arm_at(s, .095), arm_at(s, H.HAND_T), n + "Arm")
    bone(n + "Hand", arm_at(s, H.HAND_T), arm_at(s, H.HAND_T + .080), n + "ForeArm")
    bone(n + "UpLeg", [x * .95, .003, .228], [x, -.002, .152], "Hips")
    bone(n + "Leg", [x, -.002, .152], [x, .010, .052], n + "UpLeg")
    bone(n + "Foot", [x, .010, .052], [x * 1.12, -.070, .018], n + "Leg")
    bone(n + "ToeBase", [x * 1.12, -.070, .018], [x * 1.22, -.130, .016], n + "Foot")


def bone_tag(n):
    if n in ("Head",):
        return "head"
    s = "1" if n.startswith("Left") else "-1"
    if n.endswith(("Arm", "Hand")):
        return "arm" + s
    if n.endswith(("UpLeg", "Leg")):
        return "leg" + s
    if n.endswith(("Foot", "ToeBase")):
        return "foot" + s
    return ""


for n, (h, t, par) in list(BONES.items()):
    h2, t2 = H.warp(bone_tag(n), h), H.warp(bone_tag(n), t)
    if n == "Neck":
        t2 = H.warp("head", t)
    if n.endswith("Shoulder"):
        t2 = H.warp("arm1" if n.startswith("Left") else "arm-1", t)
    if n.endswith("Hand"):
        t2 = H.warp("hand1" if n.startswith("Left") else "hand-1", t)
    if n.endswith("Leg") and "Up" not in n:
        t2 = H.warp("foot1" if n.startswith("Left") else "foot-1", t)
    BONES[n] = (h2, t2, par)


def weights(tag, p):
    """部品の種類と位置から骨の重みを決める（自動計算の混線を避ける）。"""
    x, y, z = p.T
    one = np.ones(len(p))
    def spine(z):
        c = [.255, .302, .348, .395]
        a, b, d = sm(c[0], c[1], z), sm(c[1], c[2], z), sm(c[2], c[3], z)
        return {"Hips": 1 - a, "Spine": a - a * b, "Spine1": a * b * (1 - d), "Spine2": a * b * d}
    if tag == "head":
        return {"Head": one}
    if tag == "neck":
        t = sm(.448, .495, z)
        return {"Neck": 1 - t, "Head": t}
    if tag == "chest":
        return {"Spine2": .8 * one, "Neck": .2 * one}
    if tag in ("hips", "pouch", "buckle"):
        return {"Hips": .6 * one, "Spine": .4 * one}
    if tag == "staff":
        return {"RightHand": one}
    if tag == "back":
        return {"Spine2": .5 * one, "Spine1": .5 * one}
    if tag == "pauldron":
        return {"LeftShoulder": .45 * one, "LeftArm": .55 * one}
    if tag in ("tunic", "strap"):
        w = spine(z)
        k = sm(.285, .195, z) * .72
        l = sm(-.06, .06, x)
        w = {n: v * (1 - k) for n, v in w.items()}
        w["LeftUpLeg"], w["RightUpLeg"] = k * l, k * (1 - l)
        a = sm(.090, .130, np.abs(x)) * sm(.35, .41, z) * .45
        w = {n: v * (1 - a) for n, v in w.items()}
        w["LeftShoulder"], w["RightShoulder"] = a * (x > 0), a * (x < 0)
        return w
    s = 1 if tag.endswith("1") and not tag.endswith("-1") else -1
    n = "Left" if s > 0 else "Right"
    o, d = H.arm_frame(s)
    t = (p - o) @ d
    if tag.startswith("arm"):
        a = sm(-.025, .030, t)
        f = sm(.070, .120, t)
        return {n + "Shoulder": 1 - a, n + "Arm": a * (1 - f), n + "ForeArm": a * f}
    if tag.startswith("hand"):
        a, f = sm(H.HAND_T - .012, H.HAND_T + .016, t), sm(.070, .120, t)
        return {n + "Arm": 1 - f, n + "ForeArm": f * (1 - a), n + "Hand": f * a}
    if tag.startswith("leg"):
        a, k = sm(.250, .195, z), sm(.172, .138, z)
        return {"Hips": 1 - a, n + "UpLeg": a * (1 - k), n + "Leg": a * k}
    if tag.startswith("shin"):
        a = sm(.070, .045, z)
        return {n + "Leg": 1 - a, n + "Foot": a}
    if tag.startswith("foot"):
        a = sm(-.050, -.095, y)
        return {n + "Foot": 1 - a, n + "ToeBase": a}
    raise ValueError(tag)


# ------------------------------------------------------------ メッシュ化
def raw_mesh(name, part):
    v = part.grid.reshape(-1, 3)
    F = part.faces()
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], [f[0] for f in F])
    uv = me.uv_layers.new(name="UVMap")
    uv.data.foreach_set("uv", np.array([c for f in F for c in f[1]], float).ravel())
    return me


def fix_normals(ob):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.select_set(False)


def modifier(ob, kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items():
        setattr(m, k, v)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)


def sculpt_hand(parts):
    """手: 重ねた形をボクセルで一体化し、ならしてから面を減らす。"""
    obs = []
    for p in parts:
        ob = bpy.data.objects.new("h", raw_mesh("h", p))
        col.objects.link(ob)
        fix_normals(ob)
        obs.append(ob)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    modifier(ob, "REMESH", mode="VOXEL", voxel_size=.0016)
    modifier(ob, "SMOOTH", factor=.5, iterations=7)
    modifier(ob, "DECIMATE", ratio=820 / max(1, sum(len(f.vertices) - 2 for f in ob.data.polygons)))
    while ob.data.uv_layers:
        ob.data.uv_layers.remove(ob.data.uv_layers[0])
    ob.data.uv_layers.new(name="UVMap")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(75), island_margin=.02)
    bpy.ops.object.mode_set(mode="OBJECT")
    n = len(ob.data.loops)
    a = np.zeros(n * 2)
    ob.data.uv_layers[0].data.foreach_get("uv", a)
    ob.data.uv_layers[0].data.foreach_set("uv", a * .21)
    ob.select_set(False)
    return ob


names, sizes, objs = [], [], []
parts = H.build()
hands = {}
items = []
for p in parts:
    if p.name == "hand":
        hands.setdefault(p.bone, []).append(p)
    else:
        items.append((p.name, p.bone, p))
items += [("hand", k, v) for k, v in hands.items()]

for k, (nm, tag, p) in enumerate(items):
    if isinstance(p, list):
        ob = sculpt_hand(p)
    else:
        ob = bpy.data.objects.new(nm, raw_mesh(nm, p))
        col.objects.link(ob)
        fix_normals(ob)
    me = ob.data
    n = len(me.loops)
    a = np.zeros(n * 2)
    me.uv_layers[0].data.foreach_get("uv", a)
    a = a.reshape(-1, 2)
    a -= a.min(0)
    size = np.maximum(a.max(0), 1e-6)
    if isinstance(p, list) is False and p.name == "head":
        pass
    names.append(nm)
    sizes.append(size)
    me.uv_layers[0].data.foreach_set("uv", a.ravel())
    at = me.attributes.new("info", "FLOAT_COLOR", "CORNER")
    c = np.concatenate([a / size, np.full((n, 1), k / 256), np.ones((n, 1))], 1)
    at.data.foreach_set("color", c.ravel())
    co = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    W = weights(tag, co)
    me.attributes.new("orig", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", co.ravel())
    me.vertices.foreach_set("co", H.warp(tag, co).ravel())
    for b, w in W.items():
        g = ob.vertex_groups.new(name=B + b)
        for i in np.nonzero(w > .004)[0]:
            g.add([int(i)], float(w[i]), "REPLACE")
    if tag in H.PROPS or nm == "feather":           # 巻物とひも: Mixamoへ渡す版からは外す
        ob.vertex_groups.new(name="prop").add(list(range(len(me.vertices))), 1.0, "REPLACE")
    if nm == "head":
        ob.vertex_groups.new(name="keep").add(list(range(len(me.vertices))), 1.0, "REPLACE")
    me.shade_smooth()
    objs.append(ob)

for o in objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
bpy.ops.object.join()
hero = bpy.context.view_layer.objects.active
hero.name = hero.data.name = "Hero"
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, rotate_method="CARDINAL", scale=True, margin_method="FRACTION", margin=.0035, shape_method="AABB")
bpy.ops.object.mode_set(mode="OBJECT")
tri = lambda o: sum(len(f.vertices) - 2 for f in o.data.polygons)
print("近景用 三角形", tri(hero))

# ------------------------------------------------------------ 焼き出し
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
mat = bpy.data.materials.new("HeroMat")
hero.data.materials.clear()
hero.data.materials.append(mat)
hero.data.polygons.foreach_set("material_index", np.zeros(len(hero.data.polygons), int))
mat.use_nodes = True
nt = mat.node_tree


def bake(kind, setup, samples=1):
    nt.nodes.clear()
    img = bpy.data.images.new("bk", SIZE, SIZE, float_buffer=True, alpha=True)
    img.colorspace_settings.name = "Non-Color"
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    setup(out)
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    nt.nodes.active = t
    sc.cycles.samples = samples
    sc.render.bake.margin = 0
    hero.select_set(True)
    bpy.context.view_layer.objects.active = hero
    bpy.ops.object.bake(type=kind)
    a = np.zeros(SIZE * SIZE * 4, np.float32)
    img.pixels.foreach_get(a)
    bpy.data.images.remove(img)
    return a.reshape(SIZE, SIZE, 4)


def emit(f):
    def g(out):
        e = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(f(), e.inputs[0])
        nt.links.new(e.outputs[0], out.inputs[0])
    return g


def n_pos():
    a = nt.nodes.new("ShaderNodeAttribute")           # 比率を整える前の座標
    a.attribute_name = "orig"
    return a.outputs["Vector"]


def n_info():
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_name = "info"
    return a.outputs["Color"]


# 負の値は発光で失われるので、位置は +2 してから焼く
def n_pos2():
    m = nt.nodes.new("ShaderNodeVectorMath")
    m.operation = "ADD"
    m.inputs[1].default_value = (2, 2, 2)
    nt.links.new(n_pos(), m.inputs[0])
    return m.outputs[0]


sc.world = bpy.data.worlds.new("w")
P = bake("EMIT", emit(n_pos2))
I = bake("EMIT", emit(n_info))
sc.world.light_settings.distance = .16
AO = bake("AO", lambda o: nt.links.new(nt.nodes.new("ShaderNodeBsdfDiffuse").outputs[0], o.inputs[0]), 24 if FAST else 32)[..., 0]
mask = P[..., 3] > .5
if not mask.any() or P[..., 0].max() < 1:
    raise SystemExit("焼き出しに失敗")
mask &= P[..., 0] > .5
pos = P[..., :3].astype(float) - 2
pid = np.where(mask, np.round(I[..., 2] * 256), -1).astype(int)

C, Hh, R, M = PT.paint(names, sizes, pid[mask], pos[mask], I[..., :2][mask].astype(float))
base = np.zeros((SIZE, SIZE, 3))
hgt = np.zeros((SIZE, SIZE))
rough = np.full((SIZE, SIZE), .8)
metal = np.zeros((SIZE, SIZE))
base[mask], hgt[mask], rough[mask], metal[mask] = C, Hh, R, M


def grad(axis):
    """同じ部品の中だけで差分を取り、法線の傾きにする。"""
    a, b = np.roll(hgt, -1, axis), np.roll(hgt, 1, axis)
    pa, pb = np.roll(pos, -1, axis), np.roll(pos, 1, axis)
    ok = mask & (np.roll(pid, -1, axis) == pid) & (np.roll(pid, 1, axis) == pid)
    dp = np.linalg.norm(pa - pb, axis=2)
    ok &= dp < .02
    return np.where(ok, (a - b) / np.maximum(dp, 1e-4), 0)


gx, gy = np.clip(grad(1), -1.2, 1.2), np.clip(grad(0), -1.2, 1.2)
N = nrm(np.stack([-gx, -gy, np.ones_like(gx)], 2)) * .5 + .5

# AOをなめらかにし、くぼみをほんのり暖かい影色にする
ao = np.where(mask, AO, 1.0)
w = mask.astype(float)
num, den = ao * w, w.copy()
for ax in (0, 1):
    num = sum(np.roll(num, k, ax) for k in (-1, 0, 1))
    den = sum(np.roll(den, k, ax) for k in (-1, 0, 1))
ao = np.where(mask, num / np.maximum(den, 1e-6), 1)
headmask = np.isin(pid, [k for k, n in enumerate(names) if n == "head"])
occ = (1 - np.clip(ao * 1.10, 0, 1))
occ = np.where(headmask, occ * .55, occ)
tint = np.array([.52, .36, .42])
base = base * (1 - occ[..., None] * .62) + base * tint * occ[..., None] * .62

# 島の外側へ色を伸ばす（つなぎ目の線を防ぐ）
arr = np.concatenate([base, N, ao[..., None], rough[..., None], metal[..., None]], 2)
fill = mask.copy()
for _ in range(10):
    acc, cnt = np.zeros_like(arr), np.zeros(fill.shape)
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
        f = np.roll(fill, sh, ax)
        acc += np.roll(arr, sh, ax) * f[..., None]
        cnt += f
    new = ~fill & (cnt > 0)
    arr[new] = acc[new] / cnt[new][:, None]
    fill |= new
base, N, ao, rough, metal = arr[..., :3], arr[..., 3:6], arr[..., 6], arr[..., 7], arr[..., 8]
base[~fill] = base[mask].mean(0)
N[~fill] = (.5, .5, 1)

from PIL import Image
def save(a, n):
    f = os.path.join(WORK, n)
    Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8)).save(f)
    im = bpy.data.images.load(f)
    im.name = n.split(".")[0]
    return im


ib = save(base, "hero_base.png")
in_ = save(N, "hero_normal.png")
io = save(np.stack([ao, rough, metal], 2), "hero_orm.png")
in_.colorspace_settings.name = io.colorspace_settings.name = "Non-Color"

# ------------------------------------------------------------ 最終の材質
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
bs = nt.nodes.new("ShaderNodeBsdfPrincipled")
nt.links.new(bs.outputs[0], out.inputs[0])
def tex(im):
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = im
    return t
nt.links.new(tex(ib).outputs[0], bs.inputs["Base Color"])
nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tex(in_).outputs[0], nm.inputs["Color"])
nt.links.new(nm.outputs[0], bs.inputs["Normal"])
sp = nt.nodes.new("ShaderNodeSeparateColor")
nt.links.new(tex(io).outputs[0], sp.inputs[0])
nt.links.new(sp.outputs[1], bs.inputs["Roughness"])
nt.links.new(sp.outputs[2], bs.inputs["Metallic"])
g = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
g.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
gn = nt.nodes.new("ShaderNodeGroup")
gn.node_tree = g
nt.links.new(sp.outputs[0], gn.inputs[0])
for n in ("info", "orig"):
    hero.data.attributes.remove(hero.data.attributes[n])

# 遠景用: 同じテクスチャのまま面だけ減らす
far = hero.copy(); far.data = hero.data.copy(); col.objects.link(far); far.name = "HeroFar"
# 目と口の絵がゆがまないよう、顔の面は減らさない
FAR = int(sys.argv[sys.argv.index("--far") + 1]) if "--far" in sys.argv else 9000
modifier(far, "DECIMATE", ratio=FAR / tri(far), use_collapse_triangulate=True, vertex_group="keep", invert_vertex_group=True)
for o in (hero, far):
    o.vertex_groups.remove(o.vertex_groups["keep"])
print("遠景用 三角形", tri(far))

# ------------------------------------------------------------ 骨組みと動き
ad = bpy.data.armatures.new("Armature")
rig = bpy.data.objects.new("Armature", ad)
col.objects.link(rig)
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for n, (h, t, par) in BONES.items():
    b = ad.edit_bones.new(B + n)
    b.head, b.tail = Vector(h), Vector(t)
    if par:
        b.parent = ad.edit_bones[B + par]
bpy.ops.object.mode_set(mode="OBJECT")
for o in (hero, far):
    o.parent = rig
    m = o.modifiers.new("Armature", "ARMATURE")
    m.object = rig

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
D = math.radians


def key(pose, frame, loc=(0, 0, 0)):
    """pose: 骨名→[(軸, 度)]。軸は立ち姿での世界の向き。"""
    for n in BONES:
        pb = rig.pose.bones[B + n]
        pb.rotation_mode = "QUATERNION"
        q = Quaternion()
        for ax, deg in pose.get(n, []):
            q = Quaternion(ax, D(deg)) @ q
        r = pb.bone.matrix_local.to_quaternion()
        pb.rotation_quaternion = r.inverted() @ q @ r
        pb.keyframe_insert("rotation_quaternion", frame=frame)
    h = rig.pose.bones[B + "Hips"]
    h.location = h.bone.matrix_local.to_3x3().inverted() @ Vector(loc)
    h.keyframe_insert("location", frame=frame)


def action(name, n, f):
    rig.animation_data_create()
    a = bpy.data.actions.new(name)
    rig.animation_data.action = a
    for i in range(n + 1):
        key(*[(lambda r: r[0])(f(2 * math.pi * i / n)), i + 1, f(2 * math.pi * i / n)[1]])
    a.use_fake_user = True
    tr = rig.animation_data.nla_tracks.new()
    tr.name = name
    tr.strips.new(name, 1, a)
    rig.animation_data.action = None


def idle(t):
    s, c = math.sin(t), math.sin(t - .7)
    p = {"Spine1": [(X, 1.2 * s)], "Spine2": [(X, 1.0 * s)], "Neck": [(X, -1.0 * c)], "Head": [(X, -1.2 * c), (Y, 1.6 * math.sin(t))],
         "LeftArm": [(X, -4), (Y, 23 + 1.2 * c)], "RightArm": [(X, H.HOLD[1]), (Y, H.HOLD[0])], "RightHand": [(X, H.HOLD[3])],
         "LeftFoot": [(Y, 5)], "RightFoot": [(Y, -5)],
         "LeftForeArm": [(X, -14)], "RightForeArm": [(X, H.HOLD[2])],
         "LeftUpLeg": [(X, 1.0 * s), (Y, -5)], "RightUpLeg": [(X, 1.0 * s), (Y, 5)], "LeftLeg": [(X, -1.0 * s)], "RightLeg": [(X, -1.0 * s)]}
    return p, (0, 0, .002 * s - .001)


def walk(t):
    s, c = math.sin(t), math.cos(t)
    up = lambda a: max(0.0, a)
    p = {"Hips": [(Z, 5 * s), (Y, 2.5 * c)], "Spine": [(X, 4)], "Spine2": [(Z, -10 * s)], "Head": [(Z, 5 * s), (X, -3), (Y, -1.5 * c)],
         "LeftUpLeg": [(X, -30 * s)], "RightUpLeg": [(X, 30 * s)],
         "LeftLeg": [(X, 6 + 38 * up(c))], "RightLeg": [(X, 6 + 38 * up(-c))],
         "LeftFoot": [(X, -9 * s + 4)], "RightFoot": [(X, 9 * s + 4)],
         "LeftArm": [(Y, 22), (X, 30 * s)], "RightArm": [(X, H.HOLD[1] - 9 * s), (Y, H.HOLD[0])], "RightHand": [(X, H.HOLD[3])],
         "LeftForeArm": [(X, -24 - 10 * -s)], "RightForeArm": [(X, H.HOLD[2] + 5 * s)]}
    return p, (0, 0, .010 * abs(c) - .004)


def export_tpose():
    """腕を水平に上げて形を確定し、骨・小道具なしの1メッシュで書き出す。"""
    import zipfile, shutil
    key({"LeftShoulder": [(Y, -9)], "RightShoulder": [(Y, 9)], "LeftArm": [(Y, -34)], "RightArm": [(Y, 34)]}, 1)
    rig.animation_data_clear()
    bpy.context.view_layer.update()
    t = hero.copy(); t.data = hero.data.copy(); col.objects.link(t); t.name = t.data.name = "HeroTPose"
    bpy.ops.object.select_all(action="DESELECT")
    t.select_set(True)
    bpy.context.view_layer.objects.active = t
    bpy.ops.object.modifier_apply(modifier="Armature")
    t.parent = None
    t.vertex_groups.active_index = t.vertex_groups["prop"].index
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.vertex_group_select()
    bpy.ops.mesh.delete(type="VERT")
    bpy.ops.object.mode_set(mode="OBJECT")
    t.vertex_groups.clear()
    co = np.zeros(len(t.data.vertices) * 3); t.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    print("Tポーズ 三角形", tri(t), "最小", co.min(0).round(3), "最大", co.max(0).round(3))
    o = os.path.join(HERE, "out")
    bpy.ops.export_scene.fbx(filepath=os.path.join(o, "hero_tpose.fbx"), use_selection=True, object_types={"MESH"},
                             path_mode="COPY", embed_textures=True, bake_anim=False)
    d = os.path.join(WORK, "obj"); shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    bpy.ops.wm.obj_export(filepath=os.path.join(d, "hero_tpose.obj"), export_selected_objects=True, path_mode="COPY",
                          export_triangulated_mesh=True)
    with zipfile.ZipFile(os.path.join(o, "hero_tpose_obj.zip"), "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(os.listdir(d)):
            z.write(os.path.join(d, f), f)
    bpy.data.objects.remove(t)


export_tpose()
for o in (hero, far):
    o.vertex_groups.remove(o.vertex_groups["prop"])
sc.render.fps = 30
action("idle", 72, idle)
action("walk", 22, walk)

for o, f in ((hero, "hero.glb"), (far, "hero_far.glb")):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True); rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f), use_selection=True, export_format="GLB", export_image_format="WEBP",
                              export_image_quality=92, export_animation_mode="NLA_TRACKS", export_yup=True, export_tangents=False)
    print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
