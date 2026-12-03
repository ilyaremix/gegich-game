"""Этап 9.8: MetaHuman (FBX из Unreal Engine, выгрузка mh/export.py) -> один glb со скином (Blender как модуль Python).

/tmp/bpyenv/bin/python tools/assets/people/mh_bpy.py -- <папка с FBX> <имя> <выход.glb> [доля LOD0] [доля LOD1]

Что делает:
  1. грузит тело (SKM_<имя>_BodyMesh), голову (SKM_<имя>_FaceMesh), одежду (<имя>_Outfits) и карточки волос (Hair_*, Goatee_*,
     Mustache_* CardsMesh LOD0 - статичные сетки в пространстве персонажа);
  2. веса лицевых суставов (800+ костей головы) переносит на ближайшего предка, который есть в скелете тела (head, neck_02 ...);
     карточки волос - целиком на head;
  3. убирает скрытые и служебные части головы (слюна, хрящи, слёзная плёнка, оболочка глаза, ресницы дальних LOD, головы LOD3/5);
  4. имена материалов -> ключи атласа (head, body, teeth, eye, lashes, shirt, short, hair, goatee, mustache);
  5. кости MetaHuman -> имена Mixamo (дальше их пересаживает на скелет игры rocketbox.rerig): spine_01/03/05 -> Spine/Spine1/Spine2,
     промежуточные (spine_02/04, neck_02, «twist», «corrective», метакарпальные) сливаются с родителем при пересадке;
  6. всё - один меш body (треугольники) + упрощённые копии lod0/lod1 для толпы.
"""
import sys, glob, os
import bpy

a = sys.argv[sys.argv.index('--') + 1:]
src, name, dst = a[0], a[1], a[2]
lods = [float(x) for x in a[3:]] or [0.35, 0.12]

REN = {'pelvis': 'Hips', 'spine_01': 'Spine', 'spine_03': 'Spine1', 'spine_05': 'Spine2', 'neck_01': 'Neck', 'head': 'Head'}
for s, S in (('l', 'Left'), ('r', 'Right')):
    REN.update({f'clavicle_{s}': f'{S}Shoulder', f'upperarm_{s}': f'{S}Arm', f'lowerarm_{s}': f'{S}ForeArm', f'hand_{s}': f'{S}Hand',
                f'thigh_{s}': f'{S}UpLeg', f'calf_{s}': f'{S}Leg', f'foot_{s}': f'{S}Foot', f'ball_{s}': f'{S}ToeBase'})
    for f, F in (('thumb', 'Thumb'), ('index', 'Index'), ('middle', 'Middle'), ('ring', 'Ring'), ('pinky', 'Pinky')):
        for k in (1, 2, 3): REN[f'{f}_0{k}_{s}'] = f'{S}Hand{F}{k}'

MATKEY = [('head', 'head'), ('teeth', 'teeth'), ('eye', 'eye'), ('lashes', 'lashes'),('teeth', 'teeth'), ('eyelashes_shader', 'lashes'), ('mi_face_eyelashes', 'lashes'), ('eyel', 'eye'), ('eyer', 'eye'),
          ('skin_baked_lod1', 'head'), ('head_lod1', 'head'), ('mi_body', 'body'), ('body_shader', 'body'), ('shirt', 'shirt'), ('short', 'short')]
DROP = ('m_hide', 'lacrimal', 'eyeshell', 'eyelasheshilod', 'lod3', 'lod5', 'lod57', 'saliva', 'cartilage')


def imp(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


bpy.ops.wm.read_factory_settings(use_empty=True)
body_objs = imp(os.path.join(src, f'SKM_{name}_BodyMesh.fbx'))
arm = next(o for o in body_objs if o.type == 'ARMATURE'); body = next(o for o in body_objs if o.type == 'MESH')
known = {b.name for b in arm.data.bones}
parts = [body]


def make_shoes(body, top=0.125):
    """кроссовки (в MetaHuman Creator обуви нет): по срезам стопы вдоль её оси строим чистую «трубу» - ширина и высота среза
    по ноге с запасом, нос и пятка скруглены, подошва плоская; верх на щиколотке закрыт (нога уходит в него - как воротник).
    Веса костей - у ближайшей вершины стопы. UV: u - вокруг, v - высота (атлас: подошва внизу)."""
    import bmesh, math
    import numpy as np
    from mathutils import Matrix
    from mathutils.kdtree import KDTree
    mw = body.matrix_world; me = body.data
    Pw = np.array([(mw @ v.co)[:] for v in me.vertices])
    foot = np.where(Pw[:, 2] < top)[0]
    NS, NR = 26, 24
    verts, faces, uvs, src = [], [], [], []
    for side in (1, -1):
        idx = foot[np.sign(Pw[foot, 0]) == side]; F = Pw[idx]
        low = F[F[:, 2] < 0.05][:, :2]; c0 = low.mean(0)
        ev, evec = np.linalg.eigh(np.cov((low - c0).T)); ax = evec[:, 1]
        if np.dot(ax, [0, -1]) < 0: ax = -ax          # нос - вперёд (в FBX MetaHuman вперёд -y)
        lat = np.array([-ax[1], ax[0]])
        t = (F[:, :2] - c0) @ ax; l = (F[:, :2] - c0) @ lat
        t0, t1 = t.min() - 0.012, t.max() + 0.02
        base = len(verts)
        for i in range(NS):
            ti = t0 + (t1 - t0) * i / (NS - 1); sl = np.abs(t - ti) < (t1 - t0) / NS * 1.2
            if sl.sum() < 3: sl = np.abs(t - ti) < (t1 - t0) / NS * 3
            if sl.sum() < 3: sl = np.argsort(np.abs(t - ti))[:6]
            lo, hi = l[sl].min(), l[sl].max(); zt = min(F[sl, 2].max() + 0.012, top)
            f = (ti - t0) / (t1 - t0)
            rnd = math.sqrt(max(0.0, 1 - ((f - 0.8) / 0.2) ** 2)) if f > 0.8 else (math.sqrt(max(0.0, 1 - ((0.07 - f) / 0.07) ** 2)) if f < 0.07 else 1.0)
            rnd = max(rnd, 0.08)
            cl = (lo + hi) / 2; hw = ((hi - lo) / 2 + 0.011) * (0.35 + 0.65 * rnd)
            zt = 0.025 + (zt - 0.025) * (0.55 + 0.45 * rnd) if f > 0.8 else zt
            for j in range(NR):
                th = 2 * math.pi * j / NR; cs, sn = math.cos(th), math.sin(th)
                lx = cl + hw * math.copysign(abs(cs) ** 0.55, cs)
                z = zt * (0.5 + 0.5 * math.copysign(abs(sn) ** 0.55, sn)); z = max(z, 0.0)
                xy = c0 + ax * ti + lat * lx
                verts.append((xy[0], xy[1], z)); uvs.append((j / NR, min(0.98, 0.02 + z / (top + 0.02))))
        for i in range(NS - 1):
            for j in range(NR):
                a_ = base + i * NR + j; b_ = base + i * NR + (j + 1) % NR
                faces.append((a_, b_, b_ + NR, a_ + NR) if side > 0 else (a_, a_ + NR, b_ + NR, b_))
        # торцы
        faces.append(tuple(base + j for j in range(NR)) if side < 0 else tuple(base + j for j in reversed(range(NR))))
        e = base + (NS - 1) * NR
        faces.append(tuple(e + j for j in reversed(range(NR))) if side < 0 else tuple(e + j for j in range(NR)))
    m = bpy.data.meshes.new('shoes'); m.from_pydata(verts, [], faces); m.update()
    m.uv_layers.new(name='UV')
    for poly in m.polygons:
        for li in poly.loop_indices:
            m.uv_layers[0].data[li].uv = uvs[m.loops[li].vertex_index]
    sh = bpy.data.objects.new('shoes', m); bpy.context.collection.objects.link(sh)
    sh.parent = body.parent; sh.matrix_world = Matrix.Identity(4)
    # нормали наружу
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    for poly in m.polygons: poly.use_smooth = True
    # веса - от ближайшей вершины стопы
    kd = KDTree(len(foot))
    for k, vi in enumerate(foot): kd.insert(Pw[vi], vi)
    kd.balance()
    gname = {g.index: g.name for g in body.vertex_groups}; groups = {}
    for v in m.vertices:
        _, vi, _ = kd.find(v.co)
        for g in me.vertices[vi].groups:
            nm = gname[g.group]
            if nm not in groups: groups[nm] = sh.vertex_groups.new(name=nm)
            groups[nm].add([v.index], g.weight, 'REPLACE')
    md = sh.modifiers.new('arm', 'ARMATURE'); md.object = body.parent
    sh.data.materials.append(bpy.data.materials.get('shoe') or bpy.data.materials.new('shoe'))
    # стопа под кроссовком не нужна
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
    for p in me.polygons: p.select = all(Pw[i, 2] < top - 0.015 for i in p.vertices)
    for v in me.vertices: v.select = False
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
    print('кроссовки:', len(m.polygons), 'граней')
    return sh

def attach(objs):
    """меш из другого FBX -> на скелет тела; веса неизвестных костей - ближайшему известному предку (по иерархии своего скелета)"""
    a2 = next((o for o in objs if o.type == 'ARMATURE'), None)
    for o in objs:
        if o.type != 'MESH': continue
        if a2 is not None:
            up = {}
            for b in a2.data.bones:
                p = b
                while p is not None and p.name not in known: p = p.parent
                up[b.name] = p.name if p is not None else 'pelvis'
            vg = {g.index: g.name for g in o.vertex_groups}
            acc = {}
            for v in o.data.vertices:
                for g in v.groups:
                    tgt = up.get(vg[g.group], vg[g.group] if vg[g.group] in known else 'head')
                    acc.setdefault(tgt, {}); acc[tgt][v.index] = acc[tgt].get(v.index, 0) + g.weight
            for g in list(o.vertex_groups): o.vertex_groups.remove(g)
            for gname, d in acc.items():
                g = o.vertex_groups.new(name=gname)
                for vi, w in d.items(): g.add([vi], min(1.0, w), 'REPLACE')
        else:
            g = o.vertex_groups.new(name='head'); g.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')
        mw = o.matrix_world.copy(); o.parent = arm; o.matrix_world = mw
        for m in list(o.modifiers):
            if m.type == 'ARMATURE': o.modifiers.remove(m)
        md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm
        parts.append(o)
    if a2 is not None: bpy.data.objects.remove(a2, do_unlink=True)


face = imp(os.path.join(src, f'SKM_{name}_FaceMesh.fbx'))
# имена слотов головы в FBX из UE не совпадают с секциями LOD0 - порядок секций лица MetaHuman постоянный:
# голова, зубы, слюна, глаз L, глаз R, оболочка глаза, ресницы, слёзный край, хрящ
FACE = ['head', 'teeth', 'm_hide', 'eye', 'eye', 'm_hide', 'lashes', 'm_hide', 'm_hide']
for o in face:
    if o.type == 'MESH':
        for i in range(len(o.data.materials)):
            k = FACE[i] if i < len(FACE) else 'm_hide'
            o.data.materials[i] = bpy.data.materials.get(k) or bpy.data.materials.new(k)
attach(face)
of = os.path.join(src, f'{name}_Outfits.fbx')
if os.path.exists(of):
    attach(imp(of)); outfit = parts[-1]
    # тело под одеждой не нужно (иначе просвечивает в движении): луч от вершины тела по нормали упирается в одежду в 10 см - вершина закрыта
    from mathutils.bvhtree import BVHTree
    import bmesh
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new(); bm.from_mesh(outfit.data); bm.transform(outfit.matrix_world); tree = BVHTree.FromBMesh(bm); bm.free()
    mw = body.matrix_world; nmw = mw.to_3x3().inverted().transposed()
    cov = [False] * len(body.data.vertices)
    for v in body.data.vertices:
        p_ = mw @ v.co; n_ = (nmw @ v.normal).normalized()
        h = tree.ray_cast(p_ - n_ * 0.002, n_, 0.10)
        cov[v.index] = h[0] is not None
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
    for p in body.data.polygons: p.select = all(cov[i] for i in p.vertices)
    for v in body.data.vertices: v.select = False
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
    nb0 = len(body.data.polygons)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
    print('тело под одеждой:', nb0 - len(body.data.polygons), 'граней убрано из', nb0)
parts.append(make_shoes(body))
for pre, key in (('Hair_', 'hair'), ('Goatee_', 'goatee'), ('Mustache_', 'mustache'), ('Eyebrows_', 'brows')):
    for f in sorted(glob.glob(os.path.join(src, pre + '*Card*Mesh_Group0_LOD0.fbx'))):
        objs = imp(f)
        for o in objs:
            if o.type == 'MESH':
                for i, m in enumerate(o.data.materials):
                    mm = bpy.data.materials.new(key); o.data.materials[i] = mm
                # UV: атлас карточек - UVmap_0 (первый слой); второй (карта освещения) не нужен
                while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
        attach(objs)

# материалы -> ключи; скрытое - удалить
for o in parts:
    me = o.data; drop = set()
    for i, m in enumerate(me.materials):
        n = (m.name if m else '').lower()
        if any(d in n for d in DROP): drop.add(i); continue
        if n in ('hair', 'goatee', 'mustache', 'brows', 'shoe'): continue
        k = next((kk for pat, kk in MATKEY if pat in n), None)
        if k is None: print('?? материал', n); drop.add(i); continue
        mm = bpy.data.materials.get(k) or bpy.data.materials.new(k); me.materials[i] = mm
    if drop:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)  # режим правки - только этот объект
        bpy.context.view_layer.objects.active = o
        for p in me.polygons: p.select = p.material_index in drop
        for v in me.vertices: v.select = False
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
    print('часть', o.name, len(me.polygons), 'граней', [m.name for m in me.materials])

# одно имя UV-слоя у всех - иначе при склейке UV разных частей разъедутся по слоям
for o in parts:
    while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
    o.data.uv_layers[0].name = 'UV'
# склейка
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = 'body'
# кости -> имена Mixamo (группы вершин переименовываются вместе с костями)
for b in arm.data.bones:
    if b.name in REN:
        old = b.name; b.name = REN[old]
        g = body.vertex_groups.get(old)
        if g: g.name = REN[old]
mod = body.modifiers.new('tri', 'TRIANGULATE'); bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier=mod.name)
# неиспользуемые материальные слоты
bpy.ops.object.material_slot_remove_unused()
print('full', len(body.data.polygons), 'треугольников', [m.name for m in body.data.materials])
for i, r in enumerate(lods):
    c = body.copy(); c.data = body.data.copy(); c.name = f'lod{i}'; bpy.context.collection.objects.link(c)
    bpy.context.view_layer.objects.active = c
    d = c.modifiers.new('dec', 'DECIMATE'); d.ratio = r; d.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=d.name)
    print('lod', i, len(c.data.polygons), 'треугольников')
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_skins=True, export_animations=False, export_morph=False,
                          export_image_format='NONE', export_yup=True, export_apply=False)
