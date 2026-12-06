"""Этап 16: Гегич из MakeHuman (MPFB2, Blender без экрана) -> промежуточный .glb (скин на скелете game_engine MPFB).

  blender -b -P tools/assets/hero16/mpfb_gegich.py -- <выход.glb> [параметры JSON]

Нужно: расширение MPFB2 установлено в Blender (blender -b --command extension install-file -r user_default -e mpfb.zip),
в его папке данных (~/.config/blender/4.5/extensions/.user/user_default/mpfb/data) - паки MakeHuman CC0: makehuman_system_assets,
shirts01, pants01, bodyparts05 (всё CC0, см. CREDITS.md). Дальше промежуточный .glb пересаживает на скелет игры hero16/build.py.

Что получается: худощавый мужчина ~25 лет (MakeHuman: пол 1, возраст 0,5, мышцы 0,45, вес 0,3), короткая стрижка short02,
брови eyebrow001, белая футболка elvs_crude_t-shirt_male, джинсовые шорты cortu_jeans_shorts (в build.py - чёрные),
кроссовки shoes05, борода wdg_scruffy_beard (в build.py обрезается до бородки). Тело под одеждой удаляется (маски MPFB) -
кожа не пролезает сквозь футболку на сгибах.
"""
import importlib, json, sys, os
import bpy


def imp(pkg, key):
    for m in list(sys.modules):
        if m.endswith(pkg):
            return getattr(importlib.import_module(m), key)
    raise ValueError(pkg)


a = sys.argv[sys.argv.index('--') + 1:]
OUT = a[0]
P = json.loads(a[1]) if len(a) > 1 else {}
HumanService = imp('mpfb.services.humanservice', 'HumanService')
AssetService = imp('mpfb.services.assetservice', 'AssetService')
ExportService = imp('mpfb.services.exportservice', 'ExportService')
ObjectService = imp('mpfb.services.objectservice', 'ObjectService')
TargetService = imp('mpfb.services.targetservice', 'TargetService')
LocationService = imp('mpfb.services.locationservice', 'LocationService')

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

macro = TargetService.get_default_macro_info_dict()
macro.update(gender=1.0, age=P.get('age', 0.5), muscle=P.get('muscle', 0.45), weight=P.get('weight', 0.3),
             proportions=P.get('proportions', 0.7), height=P.get('height', 0.6))
macro['race'] = {'caucasian': 1.0, 'asian': 0.0, 'african': 0.0}
human = HumanService.create_human(macro_detail_dict=macro)
TROOT = LocationService.get_mpfb_data('targets')
for t, w in P.get('targets', {
        'head/head-oval.target.gz': 0.4, 'chin/chin-jutting-incr.target.gz': 0.2, 'neck/neck-scale-horiz-decr.target.gz': 0.25,
        'torso/torso-scale-horiz-decr.target.gz': 0.15}).items():
    p = os.path.join(TROOT, t)
    if os.path.exists(p): TargetService.load_target(human, p, weight=w)
    else: print('нет цели', t)

skin = AssetService.find_asset_absolute_path('young_caucasian_male.mhmat', asset_subdir='skins')
HumanService.set_character_skin(skin, human, skin_type='GAMEENGINE')
HumanService.add_builtin_rig(human, 'game_engine')
ASSETS = [('eyes', 'low-poly.mhclo', 'Eyes'), ('eyebrows', 'eyebrow001.mhclo', 'Eyebrows'), ('eyelashes', 'eyelashes01.mhclo', 'Eyelashes'),
          ('teeth', 'teeth_base.mhclo', 'Teeth'), ('tongue', 'tongue01.mhclo', 'Tongue'), ('hair', 'short02.mhclo', 'Hair'),
          ('clothes', 'elvs_crude_t-shirt_male.mhclo', 'Clothes'), ('clothes', 'cortu_cargo_pants.mhclo', 'Clothes'),
          ('clothes', 'shoes06.mhclo', 'Clothes'), ('clothes', 'wdg_scruffy_beard.mhclo', 'Clothes')]
SUBDIV = ('elvs_crude', 'cortu_cargo')   # ткань гуще: рукава и штанины круглее на сгибах
for sub, f, typ in ASSETS:
    p = AssetService.find_asset_absolute_path(f, asset_subdir=sub)
    if p is None: print('нет ассета', f); continue
    HumanService.add_mhclo_asset(p, human, asset_type=typ, subdiv_levels=1 if f.startswith(SUBDIV) else 0, material_type='GAMEENGINE')
# маски MPFB (тело под одеждой) снимаем: штаны режем в шорты, а скрытое телом решаем сами - лучами (ниже)
for m in list(human.modifiers):
    if m.type == 'MASK' and m.name != 'Hide helpers': human.modifiers.remove(m)

root = ExportService.create_character_copy(human, name_suffix='_x')
bm = ObjectService.find_object_of_type_amongst_nearest_relatives(root, 'Basemesh')
ExportService.bake_modifiers_remove_helpers(bm, bake_masks=True, bake_subdiv=True, remove_helpers=True, also_proxy=True)
keep = {root} | set(ObjectService.get_list_of_children(root))
for o in list(bpy.data.objects):
    if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
parts = {o.name.split('.')[-1].replace('_x', ''): o for o in keep if o.type == 'MESH'}
body = next(o for o in keep if o.type == 'MESH' and o.name.startswith('Human_x'))
rig = next(o for o in keep if o.type == 'ARMATURE')
for o in keep:   # формы (рост, пол, худоба) - в сетку: bmesh ниже и выгрузка берут только базовую форму
    if o.type == 'MESH' and o.data.shape_keys:
        bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
def jpos(b): return rig.matrix_world @ rig.data.bones[b].head_local
for k in ('teeth_base', 'tongue01'):   # рот закрыт - зубы и язык не нужны (7 тыс. треугольников)
    if k in parts: bpy.data.objects.remove(parts.pop(k), do_unlink=True)
def edit(o, fn):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); fn(bm, o.matrix_world)
    bm.to_mesh(o.data); bm.free(); o.data.update()
# 1) штаны -> шорты до середины бедра (как у Гегича): срез на CUT доли бедра выше колена
knee = (jpos('calf_l').z + jpos('calf_r').z) / 2; hip = (jpos('thigh_l').z + jpos('thigh_r').z) / 2
zc = knee + P.get('cut', 0.3) * (hip - knee)
def cut(bm, mw):
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all((mw @ v.co).z < zc for v in f.verts)], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
edit(parts['cortu_cargo_pants'], cut)
# ткань гуще (Catmull-Clark до арматуры, веса интерполируются): футболка x1, шорты x2 - рукава и штанины круглые на сгибах
def subdiv(o, lv):
    for m in list(o.modifiers):
        if m.type == 'SUBSURF': o.modifiers.remove(m)
    m = o.modifiers.new('sd', 'SUBSURF'); m.levels = m.render_levels = lv
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.modifier_move_to_index(modifier='sd', index=0); bpy.ops.object.modifier_apply(modifier='sd')
subdiv(parts['elvs_crude_t-shirt_male'], P.get('sd_shirt', 1)); subdiv(parts['cortu_cargo_pants'], P.get('sd_pants', 2))
# 2) бородка: из бороды остаются усы и клин на подбородке (|x| < GOAT), щёки и шея - прочь
head = jpos('head'); GOAT = P.get('goat', 0.032)
def goatee(bm, mw):
    bad = []
    for f in bm.faces:
        c = mw @ f.calc_center_median()
        if abs(c.x - head.x) > GOAT or c.y > head.y - P.get('front', 0.06): bad.append(f)
    bmesh.ops.delete(bm, geom=bad, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
edit(parts['wdg_scruffy_beard'], goatee)
# 3) тело под одеждой: вершина скрыта, если луч по нормали (и чуть в стороны) упирается в ткань ближе HIDE; грань - если скрыты все
dg = bpy.context.evaluated_depsgraph_get()
trees = []
for k in ('elvs_crude_t-shirt_male', 'cortu_cargo_pants', 'shoes06'):
    o = parts[k]; e = o.evaluated_get(dg); m = e.to_mesh()
    trees.append(BVHTree.FromPolygons([o.matrix_world @ v.co for v in m.vertices], [p.vertices[:] for p in m.polygons])); e.to_mesh_clear()
HIDE = P.get('hide', 0.05)
def hidden(bm, mw):
    # вершина тела скрыта, если ближайшая точка ткани ближе HIDE и вершина ВНУТРИ ткани (по нормали ткани), или луч по нормали
    # упирается в ткань ближе HIDE (у шеи и плеч ткань отходит от тела дальше)
    nm = mw.to_3x3().inverted().transposed(); hid = set()
    for v in bm.verts:
        p = mw @ v.co; n = (nm @ v.normal).normalized(); inside = False
        for t in trees:
            loc, nrm, _, d = t.find_nearest(p, 0.03)
            if loc is not None and (p - loc).dot(nrm) < 0.002: inside = True; break
        if not inside:
            inside = all(any(t.ray_cast(p + d * 0.002, d, HIDE)[0] is not None for t in trees)
                         for d in (n, (n + Vector((0, 0, 0.5))).normalized(), (n - Vector((0, 0, 0.5))).normalized()))
        if inside: hid.add(v.index)
    # у краёв ткани (ворот, рукава, низ футболки и шорт) тело оставляем полосой MARGIN: ткань на сгибах отходит - не будет дыр насквозь
    from mathutils.kdtree import KDTree
    edge_pts = []
    for k in ('elvs_crude_t-shirt_male', 'cortu_cargo_pants'):
        o = parts[k]; ob = bmesh.new(); ob.from_mesh(o.data)
        edge_pts += [o.matrix_world @ v.co for v in ob.verts if any(e.is_boundary for e in v.link_edges)]; ob.free()
    kd = KDTree(len(edge_pts))
    for i, q in enumerate(edge_pts): kd.insert(q, i)
    kd.balance()
    MARGIN = P.get('margin', 0.03)
    keep_edge = {i for i in hid if kd.find(mw @ bm.verts[i].co)[2] <= MARGIN}
    hid -= keep_edge
    for i in keep_edge:   # оставленная у края кожа - на 4 мм внутрь: не проступает сквозь ткань на сгибах
        v = bm.verts[i]; v.co -= v.normal * P.get('sink', 0.004)
    bad = [f for f in bm.faces if all(v.index in hid for v in f.verts)]
    print('тело: скрыто', len(hid), 'вершин,', len(bad), 'граней удалено')
    bmesh.ops.delete(bm, geom=bad, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
edit(body, hidden)
keep = {root} | set(ObjectService.get_list_of_children(root))
for o in keep:
    if o.type == 'MESH':
        print('ЧАСТЬ', o.name, len(o.data.vertices), len(o.data.polygons), [m.name for m in o.data.materials])
bpy.ops.object.select_all(action='DESELECT')
for o in keep: o.select_set(True)
bpy.context.view_layer.objects.active = root
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_skins=True, export_animations=False,
                          export_apply=False, export_yup=True, export_image_format='AUTO', export_materials='EXPORT')
print('ГОТОВО', OUT)
