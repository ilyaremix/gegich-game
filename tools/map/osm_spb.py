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
    }
    for k, q in qs.items():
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
    # --- здания и 3D-части ---
    els = load('b')
    parts, outl = [], []
    for e in els:
        t = e.get('tags', {})
        for p in polys(e):
            if p.is_empty or p.area < 6 or not circle.contains(p.representative_point()): continue
            (parts if 'building:part' in t and 'building' not in t else outl).append((p, t))
    from shapely.strtree import STRtree
    tree = STRtree([p for p, _ in parts]) if parts else None

    def height(t, default_lv):
        h = num(t.get('height')); lv = num(t.get('building:levels'))
        if h is None: h = (lv if lv is not None else default_lv) * 3.4 + 1.0
        mh = num(t.get('min_height'))
        if mh is None:
            ml = num(t.get('building:min_level')); mh = ml * 3.4 if ml is not None else 0.0
        return round(h, 1), round(mh, 1), lv

    ROOF = {'dome': 1, 'onion': 2, 'pyramidal': 3, 'cone': 3, 'gabled': 4, 'hipped': 5, 'round': 1, 'skillion': 0, 'flat': 0}

    def item(p, t, part):
        h, mh, lv = height(t, 5 if not part else 4)
        enc = enc_poly(p, 0.35)
        if not enc or len(enc[0]) < 6: return None
        o = {'p': enc, 'h': h}
        if mh > 0.1: o['m'] = mh
        if lv is not None: o['l'] = int(lv)
        rs = ROOF.get(t.get('roof:shape', ''), 0)
        if rs: o['r'] = rs; o['rh'] = round(num(t.get('roof:height'), 0) or 0, 1)
        for k, kk in (('building:colour', 'c'), ('roof:colour', 'rc'), ('name', 'n')):
            if t.get(k): o[kk] = t[k]
        b = t.get('building') or t.get('building:part')
        if b in ('cathedral', 'church', 'chapel', 'palace', 'train_station', 'government', 'museum', 'civic', 'public', 'theatre'): o['k'] = b
        if t.get('historic') or t.get('amenity') == 'place_of_worship': o['k'] = o.get('k', 'landmark')
        return o

    # контур с 3D-частями: если части закрывают его хотя бы на 60%, стены контура не рисуем (рисуем части);
    # иначе рисуем контур, а части ниже его крыши выбрасываем (купола и башни над крышей - оставляем)
    B, drop = [], set()
    for p, t in outl:
        inside = []
        if tree is not None:
            for idx in tree.query(p):
                if p.contains(parts[idx][0].representative_point()): inside.append(int(idx))
        o = item(p, t, False)
        if not o: continue
        if inside:
            cov = unary_union([parts[i][0] for i in inside]).intersection(p).area / max(1.0, p.area)
            if cov >= 0.6: o['x'] = 1
            else:
                for i in inside:
                    if height(parts[i][1], 4)[0] <= o['h'] + 0.5: drop.add(i)
        B.append(o)
    P = [o for o in (item(p, t, True) for i, (p, t) in enumerate(parts) if i not in drop) if o]

    # --- улицы ---
    CAR = {'motorway': 24, 'trunk': 22, 'primary': 18, 'secondary': 14, 'tertiary': 11, 'unclassified': 8, 'residential': 8,
           'living_street': 6, 'service': 5, 'pedestrian': 7, 'primary_link': 8, 'secondary_link': 7, 'tertiary_link': 7, 'trunk_link': 8}
    roads = []
    squares = []
    for e in load('h'):
        t = e.get('tags', {}); k = t.get('highway')
        if k == 'pedestrian' and t.get('area') == 'yes':
            for p in polys(e):
                p = p.intersection(circle)
                if p.is_empty or p.area < 60: continue
                for g in (list(p.geoms) if isinstance(p, MultiPolygon) else [p]):
                    enc = enc_poly(g, 0.5)
                    if enc: squares.append(enc)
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
        for L in lines:
            if L.geom_type != 'LineString' or L.length < 2: continue
            L = L.simplify(0.4)
            o = {'p': enc_ring(L.coords), 'w': round(w, 1), 'k': k}
            if t.get('bridge') and t.get('bridge') != 'no': o['b'] = 1
            if t.get('oneway') == 'yes': o['o'] = 1
            if t.get('name'): o['n'] = t['name']
            roads.append(o)

    # --- сады, парки, деревья ---
    parks, trees = [], []
    for e in load('p'):
        t = e.get('tags', {})
        if e['type'] == 'node':
            x, z = xy(e['lat'], e['lon'])
            if x * x + z * z < R * R: trees += [qn(x), qn(z)]
            continue
        for p in polys(e):
            p = p.intersection(circle)
            if p.is_empty or p.area < 40: continue
            for g in (list(p.geoms) if isinstance(p, MultiPolygon) else [p]):
                enc = enc_poly(g, 0.6)
                if enc: parks.append(enc)

    out = {
        'v': 1, 'src': '© участники OpenStreetMap (ODbL)', 'center': [LAT0, LON0], 'R': R, 'q': Q,
        'land': [enc_poly(p, 0.5) for p in lands if not p.is_empty],
        'water': [enc_poly(p, 0.5) for p in waters if not p.is_empty],
        'b': B, 'parts': P, 'roads': roads, 'parks': parks, 'sq': squares, 'trees': trees,
    }
    dst = Path(dst); dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print('buildings', len(B), 'with parts', sum(1 for o in B if o.get('x')), 'parts', len(P), 'roads', len(roads), 'parks', len(parks), 'trees', len(trees) // 2, 'squares', len(squares),
          'land', len(out['land']), 'water', len(out['water']), 'size MB', round(dst.stat().st_size / 1e6, 2))


if __name__ == '__main__':
    if sys.argv[1] == 'fetch': fetch(sys.argv[2])
    else: build(sys.argv[2], sys.argv[3])
