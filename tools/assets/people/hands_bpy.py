"""Кисть для вида от 1-го лица (этап 9.3): WebXR generic-hand (MIT) -> сглаженная сетка Катмулла-Кларка.

Запуск (Blender как модуль): /tmp/bpyenv/bin/python tools/assets/people/hands_bpy.py <right.glb> <выход.glb> [уровень=2]
Исходник: npm pack @webxr-input-profiles/assets -> package/dist/profiles/generic-hand/right.glb
Дальше сжатие: npx gltfpack -i <выход.glb> -o game/src/assets/chars/hand_r.glb -cc -kn -km
"""
import sys
import bpy

src, out = sys.argv[1], sys.argv[2]
lvl = int(sys.argv[3]) if len(sys.argv) > 3 else 2

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = mesh
for o in bpy.context.scene.objects: o.select_set(o is mesh)

# подразделение первым в стеке (до арматуры), веса костей интерполируются
m = mesh.modifiers.new('sub', 'SUBSURF')
m.levels = lvl; m.render_levels = lvl; m.quality = 4
m.uv_smooth = 'PRESERVE_BOUNDARIES'
bpy.ops.object.modifier_move_to_index(modifier='sub', index=0)
bpy.ops.object.modifier_apply(modifier='sub')
for p in mesh.data.polygons: p.use_smooth = True
# лишние слабые веса (после подразделения их много) - не больше 4 костей на вершину, нормировка
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
mod_tri = mesh.modifiers.new('tri', 'TRIANGULATE')
bpy.ops.object.modifier_move_to_index(modifier='tri', index=0)
bpy.ops.object.modifier_apply(modifier='tri')

print('tris', len(mesh.data.polygons), 'verts', len(mesh.data.vertices))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_skins=True, export_animations=False,
                          export_normals=True, export_texcoords=True, export_materials='NONE', use_selection=False)
