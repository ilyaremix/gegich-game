"""Этап 9.2: FBX Microsoft Rocketbox -> glb (Blender как модуль Python, pip install bpy).

/tmp/bpyenv/bin/python tools/assets/people/rb_export.py -- <файл.fbx> <выход.glb> [доля LOD0] [доля LOD1]
Кости 3ds Max Biped («Bip01 L UpperArm») переименовываются в имена Mixamo («LeftArm») - дальше их пересаживает
на скелет игры tools/assets/chars/mixamo.py (класс Mix). Сетка - треугольники; кроме полной сетки - упрощённые копии
для толпы (Decimate, веса костей сохраняются): меши lod0/lod1. Текстуры здесь не нужны (их собирает rocketbox.py).
"""
import sys
import bpy

a = sys.argv[sys.argv.index('--') + 1:]
src, dst = a[0], a[1]
lods = [float(x) for x in a[2:]]

REN = {'Pelvis': 'Hips', 'Spine': 'Spine', 'Spine1': 'Spine1', 'Spine2': 'Spine2', 'Neck': 'Neck', 'Head': 'Head'}
for S, s in (('L', 'Left'), ('R', 'Right')):
    REN.update({f'{S} Clavicle': f'{s}Shoulder', f'{S} UpperArm': f'{s}Arm', f'{S} Forearm': f'{s}ForeArm', f'{S} Hand': f'{s}Hand',
                f'{S} Thigh': f'{s}UpLeg', f'{S} Calf': f'{s}Leg', f'{S} Foot': f'{s}Foot', f'{S} Toe0': f'{s}ToeBase'})
    for k, F in enumerate(('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')):
        REN[f'{S} Finger{k}'] = f'{s}Hand{F}1'; REN[f'{S} Finger{k}1'] = f'{s}Hand{F}2'; REN[f'{S} Finger{k}2'] = f'{s}Hand{F}3'

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for b in arm.data.bones:
    k = b.name.replace('Bip01 ', '', 1)
    if k in REN: b.name = REN[k]
mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
mesh.name = 'body'
bpy.context.view_layer.objects.active = mesh
mod = mesh.modifiers.new('tri', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=mod.name)
for i, r in enumerate(lods):
    c = mesh.copy(); c.data = mesh.data.copy(); c.name = f'lod{i}'; bpy.context.collection.objects.link(c)
    bpy.context.view_layer.objects.active = c
    d = c.modifiers.new('dec', 'DECIMATE'); d.ratio = r; d.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=d.name)
    print('lod', i, len(c.data.polygons), 'треугольников')
print('full', len(mesh.data.polygons), 'треугольников')
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_skins=True, export_animations=False, export_morph=False,
                          export_image_format='NONE', export_yup=True, export_apply=False)
