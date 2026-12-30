"""Mixamoへ渡すTポーズのFBX（骨なし・1メッシュ）。翼・輪・肩の下がりは外してある。
python tpose_export.py hero_tpose.glb 出力.fbx"""
import sys

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[1])
body = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("body"))
mw = body.matrix_world.copy()
body.parent = None
body.modifiers.clear()
body.vertex_groups.clear()
body.matrix_world = mw
for o in list(bpy.data.objects):
    if o != body:
        bpy.data.objects.remove(o)
body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
body.name = "HeroTPose"
bpy.ops.export_scene.fbx(filepath=sys.argv[2], use_selection=True, object_types={"MESH"}, bake_anim=False, colors_type="SRGB")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=sys.argv[2])
for o in bpy.data.objects:
    print("確認", o.type, o.name, [round(v, 3) for v in o.dimensions], "三角形", len(o.data.loop_triangles) or sum(len(p.vertices) - 2 for p in o.data.polygons), "骨の重み", len(o.vertex_groups))
