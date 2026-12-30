"""書き出したFBXを読み直し、骨・余分な物がないか確かめて、確認画面用のglbにする。"""
import bpy, os
H = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(H, "out", "hero_tpose.fbx"))
for o in bpy.data.objects:
    print("CHECK", o.type, o.name, [round(v, 3) for v in o.dimensions], "頂点の重み", len(o.vertex_groups), "画像", [i.name for i in bpy.data.images])
bpy.ops.export_scene.gltf(filepath=os.path.join(H, "..", "..", "work", "tpose_check.glb"), export_format="GLB")
