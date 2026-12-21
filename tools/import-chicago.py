"""Reproject the Grant Park street course and nearby OSM features into Rainline metres.

python3 tools/import-chicago.py /path/to/cache
The resulting map extract is independently downloadable under ODbL 1.0.
"""
import json
import math
from pathlib import Path
import sys
import urllib.request

root = Path(__file__).resolve().parents[1]
cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True, parents=True)
nodes, ways = {}, {}


def read(name, query):
    file = cache / (name + '.json')
    if not file.exists():
        url = 'https://api.openstreetmap.org/api/0.6/' + query
        req = urllib.request.Request(url, headers={'User-Agent': 'Rainline/1.0 (github.com/nbonamy/3d-race)'})
        with urllib.request.urlopen(req, timeout=60) as response:
            file.write_bytes(response.read())
    objects = json.loads(file.read_text())['elements']
    for o in objects:
        if o['type'] == 'node':
            nodes[o['id']] = (o['lon'], o['lat'])
        elif o['type'] == 'way':
            ways[o['id']] = o
    return objects


relation = 16546690
read('full', f'relation/{relation}/full.json')
start = 740237201  # Columbus opposite Buckingham Fountain
lon, lat = nodes[start]


def local(node):
    x, y = nodes[node]
    return complex((x - lon) * 82980, (lat - y) * 111080)


# OSM models the intersections as shared points. Keep the two separate
# visits to Balbo, and fit tangent arcs to the closed-off race lanes.
# Leave Lake Shore's sweep and the Congress Plaza arc on their surveyed path.
anchors = [
    start, 4334645291, 4334645088, 33718415, 4334632936, 4334632937, 12472733134,
    10220109724, 10220109725, 10220109726, 10220109727, 9191875129, 27447111,
    10220109729, 10220109730, 272199192, 27447113, 10220109731, 27447114, 10220109733,
    4334660272, 27447115, 704695529, 4334657992, 272206538, 10220109744, 4334660271,
    5826802990, 6061506190, 4334645086, 33718415, 4334632935, 13184632241,
    5826802994, 272208405, 4334645290, 2787305569, 5813152360, 5869436800,
    10220109768, 10220109769, 258024595, 10220109772, 10220109773, 258024597,
    2787305648, 27440242, 7152028335, 258024599, 12756590976, 740237257,
    27440241, 10220109782, 27440234, 10220109790, 10220109791, 27440218,
    10220109802, 4335578848, 33718417, 4334645297, 740237208,
]
radii = {33718415: 22, 12472733134: 20, 704695529: 24, 272206538: 17,
         272208405: 16, 2787305569: 29, 27440234: 23, 27440218: 16, 33718417: 20}
points, turns = [], []


def append(p):
    if points:
        a = points[-1]
        count = math.ceil(abs(p - a) / 18)
        points.extend(a + (p - a) * j / count for j in range(1, count))
    points.append(p)


for i, node in enumerate(anchors):
    p = local(node)
    if node not in radii:
        append(p)
        if node in (272199192, 7152028335):
            turns.append(len(points) - 1)
        continue
    a, b = p - local(anchors[i-1]), local(anchors[i+1]) - p
    a, b = a / abs(a), b / abs(b)
    rot = b / a
    angle = math.atan2(rot.imag, rot.real)
    r = radii[node]
    entry = p - a * (r * math.tan(abs(angle) / 2))
    center = entry + 1j * math.copysign(r, angle) * a
    for j in range(9):
        theta = angle * j / 8
        append(center + (entry - center) * complex(math.cos(theta), math.sin(theta)))
        if j == 4:
            turns.append(len(points) - 1)
append(points[0])
dist = [0]
for a, b in zip(points, points[1:]):
    dist.append(dist[-1] + abs(b-a))
scale = 3541 / dist[-1]  # 2.2 miles, same normalization for the scenery
stations = [round(dist[i] * scale) for i in turns]
layout = dict(origin=[lon, lat], points=[[round(p.real, 2), round(p.imag, 2)] for p in points[:-1]],
              turns=stations)
print('Scale', scale, 'turns', stations)

for region, bounds in [('blocks', '-87.625,41.866,-87.615,41.879'),
                       ('west', '-87.632,41.866,-87.625,41.880'),
                       ('north', '-87.628,41.879,-87.616,41.888'),
                       ('loop', '-87.632,41.880,-87.628,41.888'),
                       ('river', '-87.630,41.888,-87.616,41.895'),
                       ('shore', '-87.616,41.884,-87.612,41.894'),
                       ('south', '-87.627,41.861,-87.615,41.866')]:
    read(region, 'map.json?bbox=' + bounds)


def bounds(way):
    pts = [local(n) * scale for n in ways[way]['nodes']]
    xs, zs = [p.real for p in pts], [p.imag for p in pts]
    return [round(v, 1) for v in ((min(xs) + max(xs))/2, (min(zs) + max(zs))/2,
                                  max(xs) - min(xs), max(zs) - min(zs))]


# Retain the block faces on Michigan and the taller buildings behind them.
# Model small setbacks, hotel crowns and the distinctive skyline separately.
heights = {147077307: 49, 145203365: 90, 151479984: 223, 147077313: 46,
           226830184: 129, 147217807: 34, 145204660: 33, 124873917: 73,
           95486960: 226, 95486962: 262, 147478372: 250, 464802811: 363,
           143274999: 143, 127107034: 183, 124865485: 183, 147078399: 91,
           148544831: 135, 95486950: 115, 235391301: 141, 285867424: 160,
           150407241: 141, 188171430: 113, 723250168: 121, 723250169: 156}
buildings = []
for i in sorted(ways):
    t = ways[i].get('tags', {})
    if 'building' not in t:
        continue
    x, z, w, d = bounds(i)
    if min(w, d) < 9 or max(w, d) > 168:
        continue
    h = heights.get(i)
    if h is None:
        try:
            h = round(float(t.get('height', '0').removesuffix('m')) or float(t.get('building:levels', 0)) * 3.65)
        except ValueError:
            continue
    front = -411 < x < -326 and -450 < z < 955
    if not (front and h >= 24 or h >= 67 and -1370 < z < 1320 or h >= 110 and -1930 < z <= -1370):
        continue
    buildings.append({'id': i, 'bounds': [x, z, w, d], 'height': h})

# The two quays flank Queen's Landing. Continue the lake east beyond the camera.
shore = [[650, -2300], [622, -980], [385, -956], [325, -930]]
for way, indices in [(762636118, [0, 8, 20, 30]), (762636097, [30, 25, 21, 12, 5, 0]),
                     (766499162, [7, 16, 25, 31, 38, 46, 57, 65, 75])]:
    for j in indices:
        p = local(ways[way]['nodes'][j]) * scale
        shore.append([round(p.real, 1), round(p.imag, 1)])
shore.extend([[740, 2500], [2650, 2500], [2650, -2300]])
extract = dict(credit='© OpenStreetMap contributors', license='https://opendatacommons.org/licenses/odbl/1-0/',
               source=f'https://www.openstreetmap.org/relation/{relation}', **layout,
               buildings=buildings, water=[dict(points=shore)], fountain=bounds(561821879),
               riders=[bounds(i)[:2] for i in [210671749, 210671755]])
for dest, data in [('src/circuits/layouts', layout), ('public/maps', extract)]:
    (root / dest / 'chicago.json').write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False) + '\n')
print(len(buildings), 'buildings, fountain', extract['fountain'], 'shoreline', shore)
