"""Этап 9.8: выгрузка собранного MetaHuman из Unreal Engine (запускать в консоли редактора UE, строка Cmd):

    py "C:/.../<проект>/mh/ue_mh_export.py"

До этого в MetaHuman Creator (UE 5.6+): пресет -> «Создать каркас только с шарнирами» -> «Загрузить исходные файлы текстуры» (2k) ->
«Сборка»: Assembly «UE Optimized», Quality High, Bake Materials. Имя персонажа - NAME ниже.
Пишет в mh/export: mesh/*.fbx (тело, голова, одежда, карточки волос LOD0-2 и шлемы LOD5), tex/<меш>/*.tga (текстуры материалов),
tex/all/*.tga (все текстуры папки персонажа + атласы карточек бровей и усов из общей папки грумов), log.txt.
Дальше: tga -> png в mh/stage (PIL), и в песочнице tools/assets/people/metahuman.py.
"""
import unreal, os, traceback
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'export')
NAME = 'Gegich'
os.makedirs(os.path.join(ROOT, 'mesh'), exist_ok=True)
log = open(os.path.join(ROOT, 'log.txt'), 'w', encoding='utf-8')
def L(*a):
    log.write(' '.join(str(x) for x in a) + '\n'); log.flush()
reg = unreal.AssetRegistryHelpers.get_asset_registry()
ad = reg.get_assets_by_path('/Game/MetaHumans/' + NAME, recursive=True)
tex_done = set()
def export(obj, fn, exporter=None, opts=None):
    t = unreal.AssetExportTask(); t.object = obj; t.filename = fn; t.automated = True; t.prompt = False; t.replace_identical = True
    if exporter: t.exporter = exporter
    if opts: t.options = opts
    ok = unreal.Exporter.run_asset_export_task(t)
    L('export', ok, fn)
    return ok
fbx = unreal.FbxExportOption(); fbx.collision = False; fbx.level_of_detail = False; fbx.vertex_color = True; fbx.export_morph_targets = False
def mat_textures(m, depth=0):
    out = []
    try:
        if isinstance(m, unreal.MaterialInstance):
            for p in m.get_editor_property('texture_parameter_values'):
                tv = p.get_editor_property('parameter_value')
                if tv: out.append((str(p.get_editor_property('parameter_info').get_editor_property('name')), tv))
            par = m.get_editor_property('parent')
            if par and depth < 4: out += mat_textures(par, depth + 1)
    except Exception as e:
        L('mat err', e)
    return out
def dump_tex(t, sub):
    p = t.get_path_name()
    if p in tex_done: return
    tex_done.add(p)
    d = os.path.join(ROOT, 'tex', sub); os.makedirs(d, exist_ok=True)
    export(t, os.path.join(d, t.get_name() + '.tga'))
for a in ad:
    cls = str(a.asset_class_path.asset_name); pk = str(a.package_name); nm = pk.split('/')[-1]
    try:
        if cls in ('SkeletalMesh', 'StaticMesh'):
            if cls == 'StaticMesh' and not any(nm.endswith(s) for s in ('_LOD0', '_LOD1', '_LOD2', '_LOD5')):
                continue
            o = unreal.load_asset(pk)
            export(o, os.path.join(ROOT, 'mesh', nm + '.fbx'), None, fbx)
            mats = o.get_editor_property('materials') if cls == 'SkeletalMesh' else o.get_editor_property('static_materials')
            for i, sm in enumerate(mats):
                mi = sm.get_editor_property('material_interface')
                L('mat', nm, i, sm.get_editor_property('material_slot_name'), mi.get_path_name() if mi else None)
                if mi:
                    for pn, tv in mat_textures(mi):
                        L('  tex', pn, tv.get_path_name()); dump_tex(tv, nm)
        elif cls == 'Texture2D':
            dump_tex(unreal.load_asset(pk), 'all')
    except Exception:
        L('ERR', pk, traceback.format_exc())
# атласы карточек бровей и усов лежат в общей папке грумов MetaHuman (не в папке персонажа)
B = '/Game/MetaHumans/Common/Optional/Grooms/GroomAssets/'
for p in ('Eyebrows/Eyebrows_M_Dense/Eyebrows_M_Dense_CardsAtlas_Attribute', 'Mustaches/Mustache_M_Curly/Mustache_M_Curly_CardsAtlas_Attribute'):
    o = unreal.load_asset(B + p)
    if o: dump_tex(o, 'all')
L('DONE')
log.close()
print('MHEXPORT done')
