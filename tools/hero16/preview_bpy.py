"""Быстрый снимок .glb в Blender (Workbench, текстуры): blender -b -P preview_bpy.py -- in.glb out.png [углы через запятую]"""
import sys, math
import bpy
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
src, out = a[0], a[1]
angs = [float(x) for x in (a[2].split(',') if len(a) > 2 else ['0', '90', '180'])]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'TEXTURE'
sc.render.resolution_x = 420; sc.render.resolution_y = 760
meshes = [o for o in sc.objects if o.type == 'MESH']
lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
dg = bpy.context.evaluated_depsgraph_get()
for o in meshes:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c); lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
ctr = (lo + hi) / 2; H = hi.z - lo.z
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 85
import os
from PIL import Image
ims = []
for i, ang in enumerate(angs):
    r = math.radians(ang); d = H * 2.9
    cam.location = ctr + Vector((math.sin(r) * d, -math.cos(r) * d, 0))
    cam.rotation_euler = (math.pi / 2, 0, r)
    p = f'/tmp/_pv{i}.png'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); ims.append(Image.open(p))
W = sum(im.width for im in ims); out_im = Image.new('RGB', (W, ims[0].height))
x = 0
for im in ims: out_im.paste(im, (x, 0)); x += im.width
out_im.save(out)
