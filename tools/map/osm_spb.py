"""Карта центра Петербурга из OpenStreetMap (этап 2.5).

1) Скачать данные (Overpass, зеркало maps.mail.ru; круг R=1960 м вокруг центра карты):
   python3 -I tools/map/osm_spb.py fetch /tmp/spb
2) Собрать карту игры:
   python3 -I tools/map/osm_spb.py build /tmp/spb game/src/assets/map/spb.json

Данные: © участники OpenStreetMap, лицензия ODbL (https://www.openstreetmap.org/copyright).
Координаты: метры от центра карты, x - на восток, z - на юг (север = -z), реальный масштаб 1:1,
точность 0,25 м (целые числа в четвертях метра). Граница карты - круг радиуса R.
"""
import json, math, sys, urllib.parse, urllib.request
from pathlib import Path

LAT0, LON0, R = 59.94396, 30.34082, 1935.0
KX, KZ = 111320.0 * math.cos(math.radians(LAT0)), 110574.0
Q = 4  # четверти метра


def xy(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def fetch(out):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    ov = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
    a = '(around:1960,%s,%s)' % (LAT0, LON0)
    qs = {
        'b': f'(way["building"]{a};relation["building"]{a};way["building:part"]{a};relation["building:part"]{a};);out geom;',
        'h': f'(way["highway"]{a};);out geom;',
        'w': f'(way[natural=water]{a};relation[natural=water]{a};way[waterway=riverbank]{a};relation[waterway=riverbank]{a};);out geom;',
        'p': f'(way["leisure"~"park|garden"]{a};relation["leisure"~"park|garden"]{a};way["landuse"~"grass|recreation_ground|village_green"]{a};way["natural"~"wood|scrub"]{a};node["natural"="tree"]{a};);out geom;',
        # памятники (статуи, бюсты, вечный огонь), гранитные стенки мемориалов, фонтаны (этап 2.5б)
        'm': f'(nwr["historic"="memorial"]["memorial"~"statue|bust|war_memorial|sculpture|stele|obelisk"]{a};nwr["historic"="monument"]{a};'
             f'way["barrier"="wall"]["area"="yes"]["historic"]{a};nwr["amenity"="fountain"]{a};);out geom;',
    }
    for k, q in qs.items():
        if len(sys.argv) > 3 and k not in sys.argv[3]: continue  # fetch /tmp/spb m - только набор m
        data = urllib.parse.urlencode({'data': '[out:json][timeout:240];' + q}).encode()
        with urllib.request.urlopen(ov, data, timeout=300) as r: (out / f'{k}.json').write_bytes(r.read())
        print(k, 'ok')


def build(src, dst):
    from shapely.geometry import Polygon, MultiPolygon, LineString, Point
    from shapely.ops import unary_union, polygonize, linemerge
    src = Path(src)
    circle = Point(0, 0).buffer(R, 128)
    load = lambda k: json.loads((src / f'{k}.json').read_text())['elements']

    def ring(geom): return [xy(p['lat'], p['lon']) for p in geom]

    def polys(e):
        """Полигоны элемента (way или мультиполигон-relation) с дворами-дырами."""
        if e['type'] == 'way':
            g = e.get('geometry') or []
            if len(g) < 4: return []
            try:
                p = Polygon(ring(g))
                return [p if p.is_valid else p.buffer(0)]
            except Exception: return []
        outer, inner = [], []
        for m in e.get('members', []):
            if m.get('type') != 'way' or not m.get('geometry'): continue
            (inner if m.get('role') == 'inner' else outer).append(LineString(ring(m['geometry'])))
        res = []
        try:
            outs = list(polygonize(linemerge(outer))) if outer else []
            ins = list(polygonize(linemerge(inner))) if inner else []
            for o in outs:
                o = o if o.is_valid else o.buffer(0)
                for i in ins:
                    if o.contains(i.representative_point()): o = o.difference(i)
                res += list(o.geoms) if isinstance(o, MultiPolygon) else [o]
        except Exception: pass
        return res

    def qn(v): return int(round(v * Q))

    def enc_ring(coords, simp=0.0):
        pts = list(coords)
        if len(pts) > 1 and pts[0] == pts[-1]: pts = pts[:-1]
        out = []
        for x, z in pts: out += [qn(x), qn(z)]
        return out

    def enc_poly(p, simp):
        p = p.simplify(simp, preserve_topology=True) if simp else p
        if p.is_empty: return None
        if isinstance(p, MultiPolygon): p = max(p.geoms, key=lambda g: g.area)
        return [enc_ring(p.exterior.coords)] + [enc_ring(i.coords) for i in p.interiors if Polygon(i).area > 12]

    def num(v, d=None):
        try: return float(str(v).replace(',', '.').split()[0].rstrip('m'))
        except Exception: return d

    # --- вода и суша ---
    water = []
    for e in load('w'):
        for p in polys(e): water.append(p)
    W = unary_union(water).intersection(circle)
    land = circle.difference(W).buffer(0)
    lands = list(land.geoms) if isinstance(land, MultiPolygon) else [land]
    waters = list(W.geoms) if isinstance(W, MultiPolygon) else [W]
    from shapely.strtree import STRtree

    # --- улицы (до зданий: нужны, чтобы не опускать «мосты» между домами над проездами) ---
    CAR = {'motorway': 24, 'trunk': 22, 'primary': 18, 'secondary': 14, 'tertiary': 11, 'unclassified': 8, 'residential': 8,
           'living_street': 6, 'service': 5, 'pedestrian': 7, 'primary_link': 8, 'secondary_link': 7, 'tertiary_link': 7, 'trunk_link': 8}
    DRIVE = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street',
             'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link'}
    roads, rgeo, sqp, foot = [], [], [], []
    for e in load('h'):
        t = e.get('tags', {}); k = t.get('highway')
        if k == 'pedestrian' and t.get('area') == 'yes':
            for p in polys(e):
                p = p.intersection(circle)
                if not p.is_empty and p.area >= 60: sqp.append(p)
            continue
        if k in ('footway', 'path', 'cycleway', 'bridleway') and t.get('footway') not in ('sidewalk', 'crossing') and t.get('area') != 'yes':
            g = e.get('geometry') or []
            if len(g) >= 2: foot.append((LineString(ring(g)), 3.0 if k == 'footway' else 2.2))
            continue
        if k not in CAR or t.get('area') == 'yes' or t.get('tunnel') in ('yes', 'building_passage') or t.get('access') in ('private', 'no'): continue
        if k == 'service' and t.get('service') in ('parking_aisle', 'drive-through'): continue
        g = e.get('geometry') or []
        if len(g) < 2: continue
        ln = LineString(ring(g)).intersection(circle)
        if ln.is_empty: continue
        lines = list(ln.geoms) if ln.geom_type.startswith('Multi') else [ln]
        lanes = num(t.get('lanes')); w = num(t.get('width'))
        if w is None: w = max(CAR[k] * (0.65 if t.get('oneway') == 'yes' and not lanes else 1.0), (lanes * 3.4 + 1.5) if lanes else 0)  # одна сторона дороги с разделителем (как Невский у Казанского) - уже
        w = max(4.5, min(30.0, w))
        br = bool(t.get('bridge') and t.get('bridge') != 'no')
        for L in lines:
            if L.geom_type != 'LineString' or L.length < 2: continue
            L = L.simplify(0.4)
            o = {'p': enc_ring(L.coords), 'w': round(w, 1), 'k': k}
            if br: o['b'] = 1
            if t.get('oneway') == 'yes': o['o'] = 1
            if t.get('name'): o['n'] = t['name']
            roads.append(o); rgeo.append((L, w, k, br))

    # --- здания и 3D-части ---
    # памятники-«здания» (колонны, обелиск) из OSM - коробки с окнами; их строит игра (landmarks.js), здесь - только место
    def mon_kind(t):
        n = (t.get('name') or '').lower()
        if t.get('man_made') == 'obelisk' or 'обелиск' in n: return 'obelisk'
        if t.get('man_made') in ('column', 'beacon') or 'колонна' in n: return 'column'
        return None
    els = load('b')
    parts, outl, mons = [], [], []
    for e in els:
        t = e.get('tags', {})
        for p in polys(e):
            if p.is_empty or p.area < 6 or not circle.contains(p.representative_point()): continue
            if 'building' in t and mon_kind(t): mons.append((p, t)); continue
            (parts if 'building:part' in t and 'building' not in t else outl).append((p, t))
    parts = [(p, t) for p, t in parts if not any(m.contains(p.representative_point()) for m, _ in mons)]
    tree = STRtree([p for p, _ in parts]) if parts else None

    def height(t, default_lv):
        h = num(t.get('height')); lv = num(t.get('building:levels'))
        if h is None: h = (lv if lv is not None else default_lv) * 3.4 + 1.0
        mh = num(t.get('min_height'))
        if mh is None:
            ml = num(t.get('building:min_level')); mh = ml * 3.4 if ml is not None else 0.0
        return round(h, 1), round(mh, 1), lv

    ROOF = {'dome': 1, 'onion': 2, 'pyramidal': 3, 'cone': 3, 'gabled': 4, 'hipped': 5, 'round': 1, 'skillion': 0, 'flat': 0}
    REL = ('cathedral', 'church', 'chapel', 'mosque', 'synagogue', 'temple', 'religious', 'monastery', 'shrine')

    def kind(t):
        b = t.get('building') or t.get('building:part')
        if b in REL: return b
        if t.get('amenity') == 'place_of_worship': return {'muslim': 'mosque', 'jewish': 'synagogue'}.get(t.get('religion'), 'church')
        if b in ('palace', 'train_station', 'government', 'museum', 'civic', 'public', 'theatre'): return b
        if t.get('historic'): return 'landmark'
        return None

    def item(p, t, part, hm=None):
        h, mh, lv = height(t, 5 if not part else 4)
        if hm: h, mh = hm
        enc = enc_poly(p, 0.35)
        if not enc or len(enc[0]) < 6: return None
        o = {'p': enc, 'h': h}
        if mh > 0.1: o['m'] = round(mh, 1)
        if lv is not None: o['l'] = int(lv)
        rs = ROOF.get(t.get('roof:shape', ''), 0)
        if rs: o['r'] = rs; o['rh'] = round(num(t.get('roof:height'), 0) or 0, 1)
        for k, kk in (('building:colour', 'c'), ('roof:colour', 'rc'), ('name', 'n')):
            if t.get(k): o[kk] = t[k]
        if t.get('roof:material') == 'gold' and 'rc' not in o: o['rc'] = '#d9ad45'
        kd = kind(t)
        if kd: o['k'] = kd
        return o

    # контур с 3D-частями: если части, стоящие на земле, закрывают его хотя бы на 60%, стены контура не рисуем
    # (рисуем части); иначе рисуем контур, а части ниже его крыши выбрасываем (купола и башни над крышей - оставляем)
    PH = [list(height(t, 4)[:2]) for p, t in parts]
    B, drop, par, outO = [], set(), {}, []
    for oi, (p, t) in enumerate(outl):
        inside = [int(i) for i in tree.query(p) if p.contains(parts[int(i)][0].representative_point())] if tree is not None else []
        o = item(p, t, False); outO.append(o)
        if not o: continue
        for i in inside: par[i] = oi
        if inside:
            ground = [i for i in inside if PH[i][1] < 1.0]
            cov = unary_union([parts[i][0] for i in ground]).intersection(p).area / max(1.0, p.area) if ground else 0.0
            if cov >= 0.6: o['x'] = 1
            else:
                for i in inside:
                    if PH[i][0] <= o['h'] + 0.5: drop.add(i)
        B.append(o)
    # части «в воздухе» (верхний этаж над недорисованным домом) опускаем до опоры; над проездом - оставляем (арка)
    rtree = STRtree([g[0] for g in rgeo])
    for i, (p, t) in enumerate(parts):
        if i in drop or PH[i][1] < 1.0: continue
        sup = 0.0
        for j in tree.query(p):
            j = int(j)
            if j == i or j in drop: continue
            if PH[j][0] <= PH[i][1] + 0.5 and parts[j][0].intersection(p).area > 0.25 * p.area: sup = max(sup, PH[j][0])
        po = outO[par[i]] if i in par else None
        if po and not po.get('x'): sup = max(sup, po['h'])
        if PH[i][1] - sup > 0.8 and not any(rgeo[int(k)][0].intersects(p.buffer(-0.5)) for k in rtree.query(p)): PH[i][1] = sup
    P = []
    for i, (p, t) in enumerate(parts):
        if i in drop: continue
        o = item(p, t, True, PH[i])
        if not o: continue
        po = outO[par[i]] if i in par else None
        if po:
            if po.get('k') in REL and not o.get('k'): o['k'] = po['k']
            if po.get('n'): o['pn'] = po['n']
        P.append(o)
    MON = []
    for p, t in mons:
        c = p.centroid; h, _, _ = height(t, 10)
        MON.append({'n': t.get('name', ''), 'x': round(c.x, 1), 'z': round(c.y, 1), 'h': h, 't': mon_kind(t)})

    # --- сады, парки, деревья ---
    parkp, trees, PK = [], [], []
    for e in load('p'):
        t = e.get('tags', {})
        if e['type'] == 'node':
            x, z = xy(e['lat'], e['lon'])
            if x * x + z * z < R * R: trees += [qn(x), qn(z)]
            continue
        for p in polys(e):
            p = p.intersection(circle)
            if p.is_empty or p.area < 40: continue
            parkp.append(p)
            if t.get('name') and p.area > 2000: PK.append({'n': t['name'], 'x': round(p.centroid.x, 1), 'z': round(p.centroid.y, 1)})

    # --- поверхности (этап 2.5б): проезжая часть - всё, что не тротуар; тротуары и дворы приподняты на бордюр ---
    # Проезжая часть: дороги для машин шириной w, но не ближе 1,8 м к стенам (там тротуар). Тротуар = суша минус проезжая.
    # На тротуаре - газоны садов, дорожки в садах, брусчатка пешеходных улиц и площадей. Дельта-кодирование колец.
    def enc_d(g, simp, minA=2.0):
        g = g.simplify(simp, preserve_topology=True)
        out = []
        for pg in (list(g.geoms) if hasattr(g, 'geoms') else [g]):
            if pg.geom_type != 'Polygon' or pg.is_empty or pg.area < minA: continue
            rings = []
            for r in [pg.exterior] + [it for it in pg.interiors if Polygon(it).area > 1.0]:
                pts = list(r.coords)[:-1]
                if len(pts) < 3: continue
                arr, px, pz = [], 0, 0
                for x, z in pts:
                    ix, iz = qn(x), qn(z); arr += [ix - px, iz - pz]; px, pz = ix, iz
                rings.append(arr)
            if rings: out.append(rings)
        return out
    land_u = unary_union([g.buffer(0) for g in lands])
    bld = unary_union([p.buffer(0) for p, _ in outl])
    rb = unary_union([L.buffer(w / 2, quad_segs=3) for L, w, k, b in rgeo if k in DRIVE])
    brg = unary_union([L.buffer(w / 2 + 0.3, quad_segs=2) for L, w, k, b in rgeo if b and k in DRIVE])
    road = rb.difference(bld.buffer(1.8, quad_segs=2)).intersection(land_u.union(brg)).buffer(-0.35).buffer(0.35)
    walk = land_u.difference(road)
    parks_u = unary_union([g.buffer(0) for g in parkp])
    cob = unary_union([L.buffer(w / 2, quad_segs=2) for L, w, k, b in rgeo if k == 'pedestrian'] + [g.buffer(0) for g in sqp]).intersection(walk)
    fp = [L.buffer(w / 2, quad_segs=2) for L, w in foot if L.intersects(parks_u)]
    pth = unary_union(fp).intersection(parks_u).intersection(walk).difference(cob) if fp else Polygon()
    grs = parks_u.intersection(walk).difference(cob).difference(pth)
    surf = {'wk': enc_d(walk, 0.25), 'gr': enc_d(grs, 0.4), 'ph': enc_d(pth, 0.35), 'cb': enc_d(cob, 0.3)}

    # --- памятники, стенки мемориалов, фонтаны (этап 2.5б) ---
    # st: t - s статуя, b бюст, f вечный огонь, c скульптура; fn: чаши фонтанов (контур) или точки; mw: гранитные стенки
    ST, FN, MW, MP = [], [], [], []
    try: mel = load('m')
    except Exception: mel = []
    monA = unary_union([m.buffer(2) for m, _ in mons]) if mons else Polygon()
    def ctr(e):
        if e['type'] == 'node': return xy(e['lat'], e['lon'])
        g = e.get('geometry') or [q for m in e.get('members', []) for q in (m.get('geometry') or [])]
        pts = ring(g)
        return (sum(x for x, _ in pts) / len(pts), sum(z for _, z in pts) / len(pts)) if pts else None
    for e in mel:
        t = e.get('tags', {}); c = ctr(e)
        if not c or c[0] ** 2 + c[1] ** 2 > (R - 5) ** 2: continue
        pt = Point(c)
        if monA.contains(pt) or W.contains(pt): continue
        if t.get('amenity') == 'fountain':
            if bld.contains(pt): continue
            pp = [q for q in polys(e) if q.area >= 2] if e['type'] != 'node' else []
            if pp:
                for q in pp:
                    enc = enc_poly(q, 0.15)
                    if enc and len(enc[0]) >= 6: FN.append({'p': enc})
            else: FN.append({'x': qn(c[0]), 'z': qn(c[1]), 'r': 2.2})
            continue
        if t.get('barrier') == 'wall' and t.get('area') == 'yes':
            for q in polys(e):
                enc = enc_poly(q, 0.15)
                if enc: MW.append({'p': enc, 'h': num(t.get('height'), 2.6) or 2.6})
            continue
        mk = t.get('memorial'); n = t.get('name', '')
        if e['type'] != 'node' and t.get('historic') == 'memorial' and mk in ('sculpture', 'war_memorial'):
            for q in polys(e):  # площадка мемориала (Марсово поле) - гранитные плиты
                enc = enc_poly(q, 0.2) if q.area >= 150 else None
                if enc: MP.append(enc)
            continue
        k = {'statue': 's', 'bust': 'b'}.get(mk)
        if mk == 'war_memorial' and 'огонь' in n.lower(): k = 'f'
        if mk == 'sculpture' and e['type'] == 'node': k = 'c'
        if not k or (k != 'f' and bld.contains(pt)): continue
        o = {'t': k, 'x': qn(c[0]), 'z': qn(c[1])}
        if n: o['n'] = n
        h = num(t.get('height'))
        if h: o['h'] = h
        ST.append(o)
    # открытые газоны без посадок (Марсово поле - газоны и сирень по краям): деревья не сажаем глубже 14 м от края
    OPEN = {'Марсово поле'}
    OP = []
    for e in load('p'):
        if e['type'] == 'node' or e.get('tags', {}).get('name') not in OPEN: continue
        for q in polys(e):
            q = q.buffer(-14)
            for g in (list(q.geoms) if hasattr(q, 'geoms') else [q]):
                enc = enc_poly(g, 1.0) if not g.is_empty else None
                if enc: OP.append(enc)

    out = {
        'v': 2, 'src': '© участники OpenStreetMap (ODbL)', 'center': [LAT0, LON0], 'R': R, 'q': Q,
        'land': [enc_poly(p, 0.5) for p in lands if not p.is_empty],
        'water': [enc_poly(p, 0.5) for p in waters if not p.is_empty],
        'b': B, 'parts': P, 'roads': roads, 'trees': trees, 'mon': MON, 'pk': PK, 'st': ST, 'fn': FN, 'mw': MW, 'mp': MP, 'op': OP,
    }
    out.update(surf)
    dst = Path(dst); dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print('buildings', len(B), 'with parts', sum(1 for o in B if o.get('x')), 'parts', len(P), 'roads', len(roads), 'trees', len(trees) // 2, 'monuments', len(MON), 'statues', len(ST), 'fountains', len(FN), 'walls', len(MW),
          'walk/grass/paths/cobble', [len(surf[k]) for k in ('wk', 'gr', 'ph', 'cb')], 'size MB', round(dst.stat().st_size / 1e6, 2))


if __name__ == '__main__':
    if sys.argv[1] == 'fetch': fetch(sys.argv[2])
    else: build(sys.argv[2], sys.argv[3])
